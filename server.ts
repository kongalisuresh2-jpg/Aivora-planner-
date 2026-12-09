import 'dotenv/config';
import crypto from 'node:crypto';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  ActivityLogEntry,
  AgentStatusesMap,
  DietaryPreference,
  EventCategory,
  EventInput,
  OrchestrationSession,
  UserRole,
} from './src/types/aivora.ts';
import {
  analyzeNaturalLanguageBrief,
  runBudgetAgent,
  runCrossAgentAuditor,
  runFoodAgent,
  runMasterAgent,
  runRiskManagementAgent,
  runScheduleAgent,
  runTaskManagementAgent,
  runVenueLogisticsAgent,
} from './server/agents.ts';
import { rebalanceBudgetToFit, recalculateBudgetPlan } from './server/budgetEngine.ts';
import { SessionStore } from './server/store.ts';
import {
  normalizeAndValidateSchedule,
  normalizeAndValidateTasks,
  runFinalDeterministicChecks,
} from './server/validators.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_CATEGORIES: EventCategory[] = [
  'Birthday party',
  'Wedding',
  'College event',
  'Corporate event',
  'Family gathering',
  'Conference',
  'College Conference',
  'Workshop',
  'College fest',
  'Custom event',
];

const ALLOWED_ROLES: UserRole[] = [
  'Event Organizer',
  'Student',
  'College Management',
  'Sponsor',
  'Faculty Coordinator',
  'Volunteer / Club Lead',
  'Other',
];

const ALLOWED_DIETARY: DietaryPreference[] = [
  'Vegetarian',
  'Non-Vegetarian',
  'Both (Veg & Non-Veg)',
  'Vegan / Custom',
];

const store = new SessionStore();
const activeSubscribers = new Map<string, Set<express.Response>>();
const runningSessions = new Set<string>();

function nowTimeString(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function createInitialStatuses(): AgentStatusesMap {
  return {
    master: 'waiting',
    budget: 'waiting',
    schedule: 'waiting',
    food: 'waiting',
    venue: 'waiting',
    tasks: 'waiting',
    risk: 'waiting',
    auditor: 'waiting',
  };
}

function appendLog(
  session: OrchestrationSession,
  agent: string,
  message: string,
  level: ActivityLogEntry['level'] = 'info'
): ActivityLogEntry {
  const entry: ActivityLogEntry = {
    id: crypto.randomUUID(),
    timestamp: nowTimeString(),
    agent,
    message,
    level,
  };
  session.logs.push(entry);
  return entry;
}

function broadcast(sessionId: string, payload: Record<string, unknown>): void {
  const listeners = activeSubscribers.get(sessionId);
  if (!listeners || listeners.size === 0) return;
  const serialized = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of listeners) {
    try {
      res.write(serialized);
    } catch {
      listeners.delete(res);
    }
  }
}

function emitUpdate(
  session: OrchestrationSession,
  type: 'snapshot' | 'log' | 'complete' | 'error',
  log?: ActivityLogEntry
): void {
  store.set(session);
  broadcast(session.sessionId, {
    type,
    session,
    ...(log ? { log } : {}),
  });
}

function validateEventInput(
  body: unknown
): { valid: true; data: EventInput } | { valid: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Invalid request body.' };
  }
  const raw = body as Record<string, unknown>;
  const eventName = typeof raw.eventName === 'string' ? raw.eventName.trim() : '';
  const rawCategory = typeof raw.category === 'string' ? raw.category.trim() : 'Custom event';
  const category: EventCategory = ALLOWED_CATEGORIES.includes(rawCategory as EventCategory)
    ? (rawCategory as EventCategory)
    : 'Custom event';

  const rawRole = typeof raw.userRole === 'string' ? raw.userRole.trim() : 'Event Organizer';
  const userRole: UserRole = ALLOWED_ROLES.includes(rawRole as UserRole)
    ? (rawRole as UserRole)
    : 'Event Organizer';

  const rawDietary =
    typeof raw.dietaryPreference === 'string' ? raw.dietaryPreference.trim() : 'Both (Veg & Non-Veg)';
  const dietaryPreference: DietaryPreference = ALLOWED_DIETARY.includes(
    rawDietary as DietaryPreference
  )
    ? (rawDietary as DietaryPreference)
    : 'Both (Veg & Non-Veg)';

  const date = typeof raw.date === 'string' ? raw.date.trim() : '';
  const location = typeof raw.location === 'string' ? raw.location.trim() : '';
  const attendees = Number(raw.attendees);
  const budget = Number(raw.budget);
  const specialRequirements =
    typeof raw.specialRequirements === 'string' ? raw.specialRequirements.trim() : '';
  const naturalLanguageBrief =
    typeof raw.naturalLanguageBrief === 'string' ? raw.naturalLanguageBrief.trim() : undefined;
  const followUpAnswers = Array.isArray(raw.followUpAnswers)
    ? (raw.followUpAnswers as Array<{ question: string; answer: string }>).filter(
        (f) => f && typeof f.question === 'string' && typeof f.answer === 'string' && f.answer.trim()
      )
    : undefined;

  if (eventName.length < 3 || eventName.length > 140) {
    return { valid: false, error: 'Event name must be between 3 and 140 characters.' };
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { valid: false, error: 'Please provide a valid event date (YYYY-MM-DD).' };
  }
  const parsedDate = new Date(`${date}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate < today) {
    return { valid: false, error: 'Event date must be today or a future date.' };
  }
  if (location.length < 2 || location.length > 140) {
    return { valid: false, error: 'Event location must be between 2 and 140 characters.' };
  }
  if (!Number.isFinite(attendees) || attendees < 1 || attendees > 100000) {
    return { valid: false, error: 'Expected attendees must be between 1 and 100,000.' };
  }
  if (!Number.isFinite(budget) || budget < 1000 || budget > 1000000000) {
    return { valid: false, error: 'Total budget must be at least ₹1,000.' };
  }

  return {
    valid: true,
    data: {
      eventName,
      category,
      userRole,
      date,
      location,
      attendees: Math.round(attendees),
      budget: Math.round(budget),
      dietaryPreference,
      specialRequirements,
      naturalLanguageBrief,
      followUpAnswers,
    },
  };
}

async function executeOrchestration(session: OrchestrationSession): Promise<void> {
  if (runningSessions.has(session.sessionId)) return;
  runningSessions.add(session.sessionId);
  session.status = 'running';
  session.error = undefined;

  try {
    // 1. MASTER AI AGENT
    if (!session.masterOutput || session.statuses.master === 'failed') {
      session.activeAgent = 'Master Agent';
      session.statuses.master = 'working';
      const log = appendLog(
        session,
        'MASTER',
        'Master Agent is analyzing requirements, checking missing details, and aligning specialists.'
      );
      emitUpdate(session, 'log', log);

      try {
        session.masterOutput = await runMasterAgent(session.input);
        session.statuses.master = 'completed';
        const doneLog = appendLog(
          session,
          'MASTER',
          `Master Agent unified strategy with ${session.masterOutput.majorActivities.length} activities (${session.masterOutput.missingInformation.length} assumption(s) flagged).`,
          'success'
        );
        emitUpdate(session, 'log', doneLog);
      } catch (err) {
        session.statuses.master = 'failed';
        session.status = 'failed';
        session.activeAgent = null;
        const msg = err instanceof Error ? err.message : 'Master Agent failed.';
        session.error = { agent: 'Master Agent', message: msg, retryable: true };
        emitUpdate(session, 'error', appendLog(session, 'MASTER', msg, 'error'));
        return;
      }
    }

    const masterOut = session.masterOutput;

    // 2. SPECIALIZED AGENTS (Food, Venue, Schedule, Tasks, Risk run in parallel -> Budget Agent reconciles with Food & Venue estimates!)
    const needInitialSpecialists =
      !session.foodPlan ||
      !session.venuePlan ||
      session.schedule.length === 0 ||
      session.tasks.length === 0 ||
      session.risks.length === 0 ||
      !session.budgetPlan;

    if (needInitialSpecialists) {
      session.activeAgent = 'Specialized Agents';
      if (!session.foodPlan) session.statuses.food = 'working';
      if (!session.venuePlan) session.statuses.venue = 'working';
      if (session.schedule.length === 0) session.statuses.schedule = 'working';
      if (session.tasks.length === 0) session.statuses.tasks = 'working';
      if (session.risks.length === 0) session.statuses.risk = 'working';
      if (!session.budgetPlan) session.statuses.budget = 'working';

      emitUpdate(
        session,
        'log',
        appendLog(
          session,
          'SYSTEM',
          'Dispatching Food, Venue & Logistics, Schedule, Task, and Risk specialists.'
        )
      );

      const tasksToRun = await Promise.allSettled([
        session.foodPlan
          ? Promise.resolve(session.foodPlan)
          : runFoodAgent(session.input, masterOut).then((res) => {
              session.foodPlan = res;
              session.statuses.food = 'completed';
              emitUpdate(
                session,
                'log',
                appendLog(
                  session,
                  'FOOD',
                  `Food Agent planned ${res.dietaryPreference} menu for ${res.guestCount} guests (est. ₹${res.totalEstimatedFoodCost.toLocaleString('en-IN')}).`,
                  'success'
                )
              );
              return res;
            }),
        session.venuePlan
          ? Promise.resolve(session.venuePlan)
          : runVenueLogisticsAgent(session.input, masterOut).then((res) => {
              session.venuePlan = res;
              session.statuses.venue = 'completed';
              emitUpdate(
                session,
                'log',
                appendLog(
                  session,
                  'VENUE',
                  `Venue & Logistics Agent prepared ${res.equipmentList.length} equipment items and seating plan.`,
                  'success'
                )
              );
              return res;
            }),
        session.schedule.length > 0
          ? Promise.resolve({ items: session.schedule, validation: session.scheduleValidation! })
          : runScheduleAgent(session.input, masterOut).then((res) => {
              session.schedule = res.items;
              session.scheduleValidation = res.validation;
              session.statuses.schedule = 'completed';
              emitUpdate(
                session,
                'log',
                appendLog(
                  session,
                  'SCHEDULE',
                  `Schedule Agent generated ${res.items.length} chronological blocks (${res.validation.isValid ? 'conflict-free' : 'needs timing check'}).`,
                  res.validation.isValid ? 'success' : 'warning'
                )
              );
              return res;
            }),
        session.tasks.length > 0
          ? Promise.resolve(session.tasks)
          : runTaskManagementAgent(session.input, masterOut).then((res) => {
              session.tasks = res;
              session.statuses.tasks = 'completed';
              emitUpdate(
                session,
                'log',
                appendLog(
                  session,
                  'TASKS',
                  `Task Management Agent created ${res.length} deadline-bound tasks.`,
                  'success'
                )
              );
              return res;
            }),
        session.risks.length > 0
          ? Promise.resolve(session.risks)
          : runRiskManagementAgent(session.input, masterOut).then((res) => {
              session.risks = res;
              session.statuses.risk = 'completed';
              emitUpdate(
                session,
                'log',
                appendLog(
                  session,
                  'RISK',
                  `Risk Management Agent mapped ${res.length} risks with backup arrangements.`,
                  'success'
                )
              );
              return res;
            }),
      ]);

      const failedNames: string[] = [];
      const labels = ['Food Agent', 'Venue & Logistics Agent', 'Schedule Agent', 'Task Management Agent', 'Risk Management Agent'];
      const keys = ['food', 'venue', 'schedule', 'tasks', 'risk'] as const;
      tasksToRun.forEach((result, i) => {
        if (result.status === 'rejected') {
          session.statuses[keys[i]] = 'failed';
          failedNames.push(`${labels[i]} (${result.reason instanceof Error ? result.reason.message : 'error'})`);
        }
      });

      if (failedNames.length > 0) {
        session.status = 'failed';
        session.activeAgent = null;
        const msg = failedNames[0];
        session.error = { agent: 'Specialized Agents', message: msg, retryable: true };
        emitUpdate(session, 'error', appendLog(session, 'SYSTEM', msg, 'error'));
        return;
      }

      // Run Budget Agent with actual Food + Venue estimates + deterministic JS Budget Engine
      if (!session.budgetPlan || session.statuses.budget === 'failed') {
        session.activeAgent = 'Budget Agent';
        session.statuses.budget = 'working';
        emitUpdate(
          session,
          'log',
          appendLog(
            session,
            'BUDGET',
            'Budget Agent & JS Calculation Engine allocating categories and Emergency Reserve.'
          )
        );
        try {
          session.budgetPlan = await runBudgetAgent(session.input, masterOut, {
            foodTotal: session.foodPlan?.totalEstimatedFoodCost,
            venueCost: session.venuePlan?.estimatedVenueCost,
          });
          session.statuses.budget = 'completed';
          emitUpdate(
            session,
            'log',
            appendLog(
              session,
              'BUDGET',
              `Budget Engine verified ₹${session.budgetPlan.totalEstimated.toLocaleString('en-IN')} / ₹${session.budgetPlan.totalBudget.toLocaleString('en-IN')} (Reserve: ₹${session.budgetPlan.emergencyReserveAmount.toLocaleString('en-IN')}).`,
              'success'
            )
          );
        } catch (err) {
          session.statuses.budget = 'failed';
          session.status = 'failed';
          session.activeAgent = null;
          const msg = err instanceof Error ? err.message : 'Budget Agent failed.';
          session.error = { agent: 'Budget Agent', message: msg, retryable: true };
          emitUpdate(session, 'error', appendLog(session, 'BUDGET', msg, 'error'));
          return;
        }
      }
    }

    // 3. CROSS-AGENT CONFLICT DETECTION, VALIDATION & CORRECTION LOOP (MAX 2 CYCLES)
    while (true) {
      session.activeAgent = 'Quality Auditor';
      session.statuses.auditor = 'auditing';
      emitUpdate(
        session,
        'log',
        appendLog(
          session,
          'AUDITOR',
          session.correctionCycle === 0
            ? 'Running final deterministic checks and cross-agent conflict audit.'
            : `Re-validating unified plan after revision cycle ${session.correctionCycle}.`
        )
      );

      const deterministicChecks = runFinalDeterministicChecks(session);

      let auditReport;
      try {
        auditReport = await runCrossAgentAuditor({
          input: session.input,
          masterOutput: masterOut,
          budgetPlan: session.budgetPlan!,
          schedule: session.schedule,
          foodPlan: session.foodPlan!,
          venuePlan: session.venuePlan!,
          tasks: session.tasks,
          risks: session.risks,
          deterministicChecks,
          cycle: session.correctionCycle,
        });
        session.validationReport = auditReport;
      } catch (err) {
        session.statuses.auditor = 'failed';
        session.status = 'failed';
        session.activeAgent = null;
        const msg = err instanceof Error ? err.message : 'Quality Auditor failed.';
        session.error = { agent: 'Quality Auditor', message: msg, retryable: true };
        emitUpdate(session, 'error', appendLog(session, 'AUDITOR', msg, 'error'));
        return;
      }

      if (auditReport.auditStatus === 'PASS') {
        session.statuses.auditor = 'approved';
        session.finalAuditOutcome = 'APPROVED';
        session.status = 'completed';
        session.activeAgent = null;
        emitUpdate(
          session,
          'complete',
          appendLog(
            session,
            'AUDITOR',
            'Final validation passed. All specialized agent plans are aligned and conflict-free.',
            'success'
          )
        );
        return;
      }

      session.statuses.auditor = 'needs_revision';
      const firstIssue = auditReport.conflictsDetected[0]?.title || 'Cross-agent mismatch';
      emitUpdate(
        session,
        'log',
        appendLog(
          session,
          'AUDITOR',
          `Validation flagged ${auditReport.conflictsDetected.length} issue(s): ${firstIssue}.`,
          'warning'
        )
      );

      if (session.correctionCycle >= session.maxCorrectionCycles) {
        session.finalAuditOutcome = 'UNRESOLVED_ISSUES';
        session.status = 'completed';
        session.activeAgent = null;
        emitUpdate(
          session,
          'complete',
          appendLog(
            session,
            'SYSTEM',
            `Max ${session.maxCorrectionCycles} correction cycles reached. Remaining checks documented in Final Validation Report.`,
            'warning'
          )
        );
        return;
      }

      // Repair targeted specialized agent(s)
      session.correctionCycle += 1;
      const targets = Array.from(
        new Set(auditReport.conflictsDetected.map((c) => c.targetAgent))
      );
      if (targets.length === 0) targets.push('BUDGET');

      session.correctionHistory.push({
        cycle: session.correctionCycle,
        targetAgents: targets,
        problemsFound: auditReport.conflictsDetected,
        summary: auditReport.validationSummary,
        timestamp: nowTimeString(),
      });

      const directive = auditReport.conflictsDetected
        .map((c) => `${c.title}: ${c.recommendedCorrection}`)
        .join(' | ');

      emitUpdate(
        session,
        'log',
        appendLog(
          session,
          'SYSTEM',
          `Cycle ${session.correctionCycle} of ${session.maxCorrectionCycles}: repairing ${targets.join(', ')}.`,
          'warning'
        )
      );

      const repairJobs: Array<Promise<void>> = [];
      if (targets.includes('SCHEDULE')) {
        session.statuses.schedule = 'working';
        repairJobs.push(
          runScheduleAgent(session.input, masterOut, directive).then((res) => {
            session.schedule = res.items;
            session.scheduleValidation = res.validation;
            session.statuses.schedule = 'completed';
          })
        );
      }
      if (targets.includes('FOOD')) {
        session.statuses.food = 'working';
        repairJobs.push(
          runFoodAgent(session.input, masterOut, directive).then((res) => {
            session.foodPlan = res;
            session.statuses.food = 'completed';
          })
        );
      }
      if (targets.includes('VENUE')) {
        session.statuses.venue = 'working';
        repairJobs.push(
          runVenueLogisticsAgent(session.input, masterOut, directive).then((res) => {
            session.venuePlan = res;
            session.statuses.venue = 'completed';
          })
        );
      }
      if (targets.includes('TASKS')) {
        session.statuses.tasks = 'working';
        repairJobs.push(
          runTaskManagementAgent(session.input, masterOut, directive).then((res) => {
            session.tasks = res;
            session.statuses.tasks = 'completed';
          })
        );
      }

      try {
        await Promise.all(repairJobs);
        if (targets.includes('BUDGET') || targets.includes('FOOD') || targets.includes('VENUE')) {
          session.statuses.budget = 'working';
          session.budgetPlan = await runBudgetAgent(session.input, masterOut, {
            foodTotal: session.foodPlan?.totalEstimatedFoodCost,
            venueCost: session.venuePlan?.estimatedVenueCost,
            feedback: directive,
          });
          session.statuses.budget = 'completed';
        }
      } catch (err) {
        session.status = 'failed';
        session.activeAgent = null;
        const msg = err instanceof Error ? err.message : 'Agent repair failed.';
        session.error = { agent: 'Specialized Agents', message: msg, retryable: true };
        emitUpdate(session, 'error', appendLog(session, 'SYSTEM', msg, 'error'));
        return;
      }
    }
  } finally {
    runningSessions.delete(session.sessionId);
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'aivora-multi-agent-backend' });
  });

  // Analyze natural-language brief & generate follow-up questions
  app.post('/api/analyze-brief', async (req, res) => {
    const brief = typeof req.body?.brief === 'string' ? req.body.brief.trim() : '';
    if (brief.length < 10) {
      res.status(400).json({ error: 'Please enter a short description of your event (at least 10 characters).' });
      return;
    }
    try {
      const todayIso = new Date().toISOString().slice(0, 10);
      const analysis = await analyzeNaturalLanguageBrief(brief, todayIso);
      res.json({ analysis });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Brief analysis failed.';
      res.status(500).json({ error: message });
    }
  });

  // List persisted event sessions
  app.get('/api/sessions', (_req, res) => {
    res.json({ sessions: store.listSummaries() });
  });

  // Create orchestration session
  app.post('/api/sessions', (req, res) => {
    const validation = validateEventInput(req.body);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const now = new Date().toISOString();
    const sessionId = crypto.randomUUID();
    const session: OrchestrationSession = {
      sessionId,
      createdAt: now,
      updatedAt: now,
      input: validation.data,
      status: 'idle',
      activeAgent: null,
      statuses: createInitialStatuses(),
      correctionCycle: 0,
      maxCorrectionCycles: 2,
      masterOutput: null,
      budgetPlan: null,
      schedule: [],
      scheduleValidation: null,
      foodPlan: null,
      venuePlan: null,
      tasks: [],
      risks: [],
      validationReport: null,
      correctionHistory: [],
      logs: [],
      finalAuditOutcome: 'PENDING',
    };

    appendLog(
      session,
      'SYSTEM',
      `Initialized unified planning session for "${validation.data.eventName}" (${validation.data.attendees} guests, ₹${validation.data.budget.toLocaleString('en-IN')}).`
    );

    store.set(session);
    void executeOrchestration(session);
    res.status(201).json({ sessionId, session });
  });

  app.get('/api/sessions/:id', (req, res) => {
    const session = store.get(req.params.id);
    if (!session) {
      res.status(404).json({ error: 'Planning session not found.' });
      return;
    }
    res.json({ session });
  });

  app.get('/api/sessions/:id/stream', (req, res) => {
    const session = store.get(req.params.id);
    if (!session) {
      res.status(404).json({ error: 'Planning session not found.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let listeners = activeSubscribers.get(session.sessionId);
    if (!listeners) {
      listeners = new Set();
      activeSubscribers.set(session.sessionId, listeners);
    }
    listeners.add(res);

    res.write(`data: ${JSON.stringify({ type: 'snapshot', session })}\n\n`);

    req.on('close', () => {
      listeners?.delete(res);
    });

    if (session.status === 'idle') {
      void executeOrchestration(session);
    } else if (session.status === 'completed') {
      res.write(`data: ${JSON.stringify({ type: 'complete', session })}\n\n`);
    } else if (session.status === 'failed') {
      res.write(`data: ${JSON.stringify({ type: 'error', session })}\n\n`);
    }
  });

  app.post('/api/sessions/:id/retry', (req, res) => {
    const session = store.get(req.params.id);
    if (!session) {
      res.status(404).json({ error: 'Planning session not found.' });
      return;
    }
    if (runningSessions.has(session.sessionId)) {
      res.status(409).json({ error: 'Orchestration is already running.' });
      return;
    }

    session.error = undefined;
    session.status = 'running';
    const retryLog = appendLog(session, 'SYSTEM', 'Retrying failed stage from last checkpoint.');
    emitUpdate(session, 'log', retryLog);

    void executeOrchestration(session);
    res.json({ ok: true, session });
  });

  // Regenerate entire plan (e.g. after updating constraints or requesting fresh plan)
  app.post('/api/sessions/:id/regenerate', (req, res) => {
    const session = store.get(req.params.id);
    if (!session) {
      res.status(404).json({ error: 'Planning session not found.' });
      return;
    }
    if (runningSessions.has(session.sessionId)) {
      res.status(409).json({ error: 'Orchestration is already running.' });
      return;
    }

    if (req.body?.specialRequirements !== undefined) {
      session.input.specialRequirements = String(req.body.specialRequirements).trim();
    }
    if (req.body?.budget !== undefined && Number(req.body.budget) >= 1000) {
      session.input.budget = Math.round(Number(req.body.budget));
    }
    if (req.body?.attendees !== undefined && Number(req.body.attendees) >= 1) {
      session.input.attendees = Math.round(Number(req.body.attendees));
    }

    session.status = 'idle';
    session.activeAgent = null;
    session.statuses = createInitialStatuses();
    session.correctionCycle = 0;
    session.masterOutput = null;
    session.budgetPlan = null;
    session.schedule = [];
    session.scheduleValidation = null;
    session.foodPlan = null;
    session.venuePlan = null;
    session.tasks = [];
    session.risks = [];
    session.validationReport = null;
    session.correctionHistory = [];
    session.finalAuditOutcome = 'PENDING';
    session.error = undefined;
    appendLog(session, 'SYSTEM', 'Regenerating unified event plan with updated parameters.');
    store.set(session);

    void executeOrchestration(session);
    res.json({ ok: true, session });
  });

  // Interactive Budget Edits + JS Recalculation Engine
  app.patch('/api/sessions/:id/budget', (req, res) => {
    const session = store.get(req.params.id);
    if (!session || !session.budgetPlan) {
      res.status(404).json({ error: 'Budget plan not found.' });
      return;
    }

    const { categories, rebalance } = req.body as {
      categories?: Array<{
        id?: string;
        category: string;
        estimatedCost: number;
        confirmedCost: number;
        isEmergencyReserve?: boolean;
        notes?: string;
      }>;
      rebalance?: boolean;
    };

    const incoming = Array.isArray(categories) ? categories : session.budgetPlan.categories;
    for (const c of incoming) {
      if (Number(c.estimatedCost) < 0 || Number(c.confirmedCost) < 0) {
        res.status(400).json({ error: 'Negative budget allocations are not allowed.' });
        return;
      }
    }

    let nextPlan = recalculateBudgetPlan(incoming, session.input.budget, {
      alternatives: session.budgetPlan.alternatives,
    });

    if (rebalance) {
      const balanced = rebalanceBudgetToFit(nextPlan.categories, session.input.budget);
      nextPlan = recalculateBudgetPlan(balanced, session.input.budget, {
        budgetSufficient: true,
        budgetAdvisory: `Rebalanced across categories to match ₹${session.input.budget.toLocaleString('en-IN')} cleanly.`,
        alternatives: session.budgetPlan.alternatives,
      });
    }

    session.budgetPlan = nextPlan;
    if (session.validationReport) {
      session.validationReport.checks = runFinalDeterministicChecks(session);
    }
    store.set(session);
    res.json({ session });
  });

  // Interactive Schedule Edits (add, edit, delete, complete) + Overlap validation
  app.patch('/api/sessions/:id/schedule', (req, res) => {
    const session = store.get(req.params.id);
    if (!session) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }
    const items = req.body?.items;
    if (!Array.isArray(items)) {
      res.status(400).json({ error: 'Schedule items array is required.' });
      return;
    }

    const { items: normalized, validation } = normalizeAndValidateSchedule(items);
    session.schedule = normalized;
    session.scheduleValidation = validation;
    if (session.validationReport) {
      session.validationReport.checks = runFinalDeterministicChecks(session);
    }
    store.set(session);
    res.json({ session });
  });

  // Interactive Task Edits (add, toggle status, update) + Deadline validation
  app.patch('/api/sessions/:id/tasks', (req, res) => {
    const session = store.get(req.params.id);
    if (!session) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }
    const tasks = req.body?.tasks;
    if (!Array.isArray(tasks)) {
      res.status(400).json({ error: 'Tasks array is required.' });
      return;
    }

    session.tasks = normalizeAndValidateTasks(tasks, session.input.date);
    if (session.validationReport) {
      session.validationReport.checks = runFinalDeterministicChecks(session);
    }
    store.set(session);
    res.json({ session });
  });

  // Interactive Food Preference Recalculation
  app.patch('/api/sessions/:id/food', async (req, res) => {
    const session = store.get(req.params.id);
    if (!session || !session.masterOutput) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }
    const dietary = req.body?.dietaryPreference as DietaryPreference;
    if (ALLOWED_DIETARY.includes(dietary)) {
      session.input.dietaryPreference = dietary;
    }
    try {
      session.foodPlan = await runFoodAgent(session.input, session.masterOutput);
      if (session.validationReport) {
        session.validationReport.checks = runFinalDeterministicChecks(session);
      }
      store.set(session);
      res.json({ session });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Food recalculation failed.';
      res.status(500).json({ error: msg });
    }
  });

  // Individual agent test endpoint
  app.post('/api/agents/mastermind', async (req, res) => {
    const validation = validateEventInput(req.body);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }
    try {
      const output = await runMasterAgent(validation.data);
      res.json({ output });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Master Agent failed.';
      res.status(500).json({ error: message });
    }
  });

  // Vite middleware in dev; static dist serving in production
  const isProduction = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProduction || !fs.existsSync(distDir)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`AIVORA server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AIVORA server:', err);
  process.exit(1);
});
