import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import crypto from 'node:crypto';
import type {
  AuditProblem,
  BriefAnalysisResult,
  BudgetCategoryItem,
  BudgetPlan,
  EventInput,
  EventTaskItem,
  FinalValidationReport,
  FoodPlan,
  MasterAgentOutput,
  RiskBackupItem,
  ScheduleItem,
  ScheduleValidation,
  ValidationCheckItem,
  VenueLogisticsPlan,
} from '../src/types/aivora.ts';
import { rebalanceBudgetToFit, recalculateBudgetPlan } from './budgetEngine.ts';
import { normalizeAndValidateSchedule, normalizeAndValidateTasks } from './validators.ts';

const MODEL_NAME = 'gemini-3.1-flash-lite';
const AGENT_TIMEOUT_MS = 22000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add a valid Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => {
      const timer = setTimeout(() => {
        clearTimeout(timer);
        reject(new Error(`${label} timed out after ${Math.round(timeoutMs / 1000)}s.`));
      }, timeoutMs);
    }),
  ]);
}

function isRetryableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes('timed out') ||
    msg.includes('429') ||
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('rate limit') ||
    msg.includes('fetch failed') ||
    msg.includes('econnreset')
  );
}

async function callGeminiWithRetry<T>(
  label: string,
  fn: () => Promise<T>,
  maxAttempts = 3
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await withTimeout(fn(), AGENT_TIMEOUT_MS, label);
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && isRetryableError(err)) {
        const delayMs = 700 * Math.pow(2, attempt - 1);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      break;
    }
  }
  const message = lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(`${label} failed: ${message}`);
}

function safeParseJson<T>(rawText: string | undefined, agentLabel: string): T {
  if (!rawText || !rawText.trim()) {
    throw new Error(`${agentLabel} returned an empty response.`);
  }
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    throw new Error(`${agentLabel} returned malformed JSON that could not be parsed.`);
  }
}

export async function analyzeNaturalLanguageBrief(
  brief: string,
  todayIso: string
): Promise<BriefAnalysisResult> {
  const ai = getAiClient();
  const prompt = `Today is ${todayIso}. Extract event planning parameters from this user description and identify missing details or follow-up questions:
"${brief}"

Supported categories: "Birthday party", "Wedding", "College event", "Corporate event", "Family gathering", "Conference", "College Conference", "Workshop", "College fest", "Custom event".
Supported dietaryPreference: "Vegetarian", "Non-Vegetarian", "Both (Veg & Non-Veg)", "Vegan / Custom".
If a field is not mentioned in the user text, leave it empty/0 and list it in missingInformation and ask 2-4 crisp followUpQuestions.`;

  const raw = await callGeminiWithRetry('Master Brief Analyzer', async () => {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction:
          'You are the AIVORA Master Agent. Parse natural-language event descriptions into structured fields accurately without inventing missing budgets, dates, or cities. Ask concise, practical follow-up questions for missing info.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            eventName: { type: Type.STRING },
            category: { type: Type.STRING },
            date: { type: Type.STRING },
            location: { type: Type.STRING },
            attendees: { type: Type.INTEGER },
            budget: { type: Type.INTEGER },
            dietaryPreference: { type: Type.STRING },
            specialRequirements: { type: Type.STRING },
            missingInformation: { type: Type.ARRAY, items: { type: Type.STRING } },
            followUpQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            masterSummary: { type: Type.STRING },
          },
          required: [
            'eventName',
            'category',
            'location',
            'missingInformation',
            'followUpQuestions',
            'masterSummary',
          ],
        },
      },
    });
    return response.text;
  });

  const parsed = safeParseJson<{
    eventName?: string;
    category?: string;
    date?: string;
    location?: string;
    attendees?: number;
    budget?: number;
    dietaryPreference?: string;
    specialRequirements?: string;
    missingInformation: string[];
    followUpQuestions: string[];
    masterSummary: string;
  }>(raw, 'Master Brief Analyzer');

  return {
    extracted: {
      eventName: parsed.eventName || undefined,
      category: (parsed.category as EventInput['category']) || undefined,
      date: parsed.date && /^\d{4}-\d{2}-\d{2}$/.test(parsed.date) ? parsed.date : undefined,
      location: parsed.location || undefined,
      attendees: parsed.attendees && parsed.attendees > 0 ? parsed.attendees : undefined,
      budget: parsed.budget && parsed.budget >= 1000 ? parsed.budget : undefined,
      dietaryPreference:
        (parsed.dietaryPreference as EventInput['dietaryPreference']) || undefined,
      specialRequirements: parsed.specialRequirements || undefined,
    },
    missingInformation: Array.isArray(parsed.missingInformation) ? parsed.missingInformation : [],
    followUpQuestions: Array.isArray(parsed.followUpQuestions) ? parsed.followUpQuestions : [],
    masterSummary: parsed.masterSummary || 'Brief analyzed.',
  };
}

export async function runMasterAgent(input: EventInput): Promise<MasterAgentOutput> {
  const ai = getAiClient();
  const followUps =
    input.followUpAnswers && input.followUpAnswers.length > 0
      ? `\nFollow-up answers:\n${input.followUpAnswers
          .map((f) => `- Q: ${f.question} | A: ${f.answer}`)
          .join('\n')}`
      : '';

  const prompt = `Event: ${input.eventName} | Category: ${input.category} | User Role: ${input.userRole} | Date: ${input.date} | Location: ${input.location} | Attendees: ${input.attendees} | Budget: ₹${input.budget} | Dietary: ${input.dietaryPreference} | Requirements: ${input.specialRequirements || 'None'}${followUps}
${input.naturalLanguageBrief ? `Original Description: ${input.naturalLanguageBrief}` : ''}`;

  const raw = await callGeminiWithRetry('Master Agent', async () => {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction:
          'You are the MASTER AI AGENT at AIVORA. Write in clear, simple everyday English. Explain WHY each recommendation fits the location, guest count, and budget. Explicitly list any missing or uncertain information (such as exact venue confirmation, indoor/outdoor preference, or speaker status) in missingInformation. Never invent confirmed venue bookings or vendor contracts.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            executiveSummary: { type: Type.STRING },
            rationale: { type: Type.STRING },
            roleGuidance: {
              type: Type.OBJECT,
              properties: {
                roleFocusSummary: { type: Type.STRING },
                keyResponsibilities: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: ['roleFocusSummary', 'keyResponsibilities'],
            },
            eventObjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
            missingInformation: { type: Type.ARRAY, items: { type: Type.STRING } },
            followUpSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            proposedStructure: {
              type: Type.OBJECT,
              properties: {
                format: { type: Type.STRING },
                theme: { type: Type.STRING },
                flowNarrative: { type: Type.STRING },
                targetAudienceProfile: { type: Type.STRING },
              },
              required: ['format', 'theme', 'flowNarrative', 'targetAudienceProfile'],
            },
            majorActivities: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  purpose: { type: Type.STRING },
                  estimatedDurationMinutes: { type: Type.INTEGER },
                },
                required: ['title', 'purpose', 'estimatedDurationMinutes'],
              },
            },
          },
          required: [
            'executiveSummary',
            'rationale',
            'roleGuidance',
            'eventObjectives',
            'missingInformation',
            'followUpSuggestions',
            'proposedStructure',
            'majorActivities',
          ],
        },
      },
    });
    return response.text;
  });

  const parsed = safeParseJson<MasterAgentOutput>(raw, 'Master Agent');
  if (!parsed.executiveSummary || !parsed.roleGuidance || !Array.isArray(parsed.majorActivities)) {
    throw new Error('Master Agent returned incomplete blueprint.');
  }
  return parsed;
}

export async function runBudgetAgent(
  input: EventInput,
  masterOutput: MasterAgentOutput,
  crossAgentContext?: { foodTotal?: number; venueCost?: number; feedback?: string }
): Promise<BudgetPlan> {
  const ai = getAiClient();
  const contextLines = [
    crossAgentContext?.foodTotal
      ? `Food Agent estimated catering cost: ₹${crossAgentContext.foodTotal}`
      : '',
    crossAgentContext?.venueCost
      ? `Venue Agent estimated venue cost: ₹${crossAgentContext.venueCost}`
      : '',
    crossAgentContext?.feedback ? `Correction directive: ${crossAgentContext.feedback}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const prompt = `Allocate ₹${input.budget} INR for ${input.eventName} (${input.category}, ${input.location}, ${input.attendees} attendees, dietary: ${input.dietaryPreference}).
Master Strategy: ${masterOutput.executiveSummary}
${contextLines}
Create 6 practical categories including "Emergency Reserve" (~8-10% of total budget). Sum of estimatedCost must not exceed ₹${input.budget}. If ₹${input.budget} is tight for ${input.attendees} guests, set budgetSufficient=false and provide realistic cost-saving alternatives.`;

  const raw = await callGeminiWithRetry('Budget Agent', async () => {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction:
          'You are the BUDGET AGENT at AIVORA. Allocate realistic INR estimates across event categories, preserve an Emergency Reserve, explain why each allocation fits the city and headcount, and propose practical alternatives if constrained.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            categories: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  category: { type: Type.STRING },
                  estimatedCost: { type: Type.INTEGER },
                  isEmergencyReserve: { type: Type.BOOLEAN },
                  notes: { type: Type.STRING },
                },
                required: ['category', 'estimatedCost', 'isEmergencyReserve', 'notes'],
              },
            },
            budgetSufficient: { type: Type.BOOLEAN },
            budgetAdvisory: { type: Type.STRING },
            alternatives: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['categories', 'budgetSufficient', 'budgetAdvisory', 'alternatives'],
        },
      },
    });
    return response.text;
  });

  const parsed = safeParseJson<{
    categories: Array<{
      category: string;
      estimatedCost: number;
      isEmergencyReserve: boolean;
      notes: string;
    }>;
    budgetSufficient: boolean;
    budgetAdvisory: string;
    alternatives: string[];
  }>(raw, 'Budget Agent');

  // Use deterministic JS Budget Calculation Engine (never trust AI arithmetic!)
  let plan = recalculateBudgetPlan(parsed.categories, input.budget, {
    budgetSufficient: parsed.budgetSufficient,
    budgetAdvisory: parsed.budgetAdvisory,
    alternatives: parsed.alternatives,
  });

  // Never silently exceed user's budget: rebalance if AI sum drifted over
  if (plan.isOverBudget) {
    const rebalanced = rebalanceBudgetToFit(plan.categories, input.budget);
    plan = recalculateBudgetPlan(rebalanced, input.budget, {
      budgetSufficient: false,
      budgetAdvisory:
        parsed.budgetAdvisory ||
        `Initial estimates exceeded ₹${input.budget.toLocaleString('en-IN')} and were scaled proportionally to fit your ceiling.`,
      alternatives: parsed.alternatives,
    });
  }

  return plan;
}

export async function runFoodAgent(
  input: EventInput,
  masterOutput: MasterAgentOutput,
  feedback?: string
): Promise<FoodPlan> {
  const ai = getAiClient();
  const prompt = `Plan catering for ${input.attendees} guests at ${input.eventName} (${input.category}) in ${input.location}.
Dietary Preference: ${input.dietaryPreference}. Total Event Budget: ₹${input.budget}. Special Requirements: ${input.specialRequirements || 'None'}.
Strategy Context: ${masterOutput.proposedStructure.format}
${feedback ? `Correction Directive: ${feedback}` : ''}

Plan 2-3 starters, 2-3 mainCourse items, 1-2 desserts, and 2 beverages with exact quantityForGuests scaled to ${input.attendees} guests (e.g., "${input.attendees} plates" or "${Math.ceil(input.attendees * 0.18)} kg"), realistic per-dish total estimatedCost in INR within the overall ₹${input.budget} budget, and dietaryNotes.`;

  const dishSchema = {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING },
      dietType: { type: Type.STRING },
      quantityForGuests: { type: Type.STRING },
      estimatedCost: { type: Type.INTEGER },
      notes: { type: Type.STRING },
    },
    required: ['name', 'dietType', 'quantityForGuests', 'estimatedCost', 'notes'],
  };

  const raw = await callGeminiWithRetry('Food Agent', async () => {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction:
          'You are the FOOD AGENT at AIVORA. Calculate realistic quantities for the exact guest count, respect vegetarian/non-vegetarian/dietary constraints, estimate INR costs reasonably for the city, and explain your rationale simply.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            rationale: { type: Type.STRING },
            starters: { type: Type.ARRAY, items: dishSchema },
            mainCourse: { type: Type.ARRAY, items: dishSchema },
            desserts: { type: Type.ARRAY, items: dishSchema },
            beverages: { type: Type.ARRAY, items: dishSchema },
            dietaryNotes: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['rationale', 'starters', 'mainCourse', 'desserts', 'beverages', 'dietaryNotes'],
        },
      },
    });
    return response.text;
  });

  const parsed = safeParseJson<Omit<FoodPlan, 'dietaryPreference' | 'guestCount' | 'perPersonEstimatedCost' | 'totalEstimatedFoodCost'>>(
    raw,
    'Food Agent'
  );

  // Deterministic JS summation for food totals
  const allDishes = [
    ...(parsed.starters || []),
    ...(parsed.mainCourse || []),
    ...(parsed.desserts || []),
    ...(parsed.beverages || []),
  ];
  const totalEstimatedFoodCost = allDishes.reduce(
    (sum, d) => sum + Math.max(0, Math.round(Number(d.estimatedCost) || 0)),
    0
  );
  const safeGuests = Math.max(1, input.attendees);
  const perPersonEstimatedCost = Math.round(totalEstimatedFoodCost / safeGuests);

  return {
    dietaryPreference: input.dietaryPreference,
    guestCount: safeGuests,
    perPersonEstimatedCost,
    totalEstimatedFoodCost,
    rationale: parsed.rationale || '',
    starters: parsed.starters || [],
    mainCourse: parsed.mainCourse || [],
    desserts: parsed.desserts || [],
    beverages: parsed.beverages || [],
    dietaryNotes: parsed.dietaryNotes || [],
  };
}

export async function runVenueLogisticsAgent(
  input: EventInput,
  masterOutput: MasterAgentOutput,
  feedback?: string
): Promise<VenueLogisticsPlan> {
  const ai = getAiClient();
  const prompt = `Plan venue & logistics for ${input.eventName} (${input.category}) in ${input.location} for ${input.attendees} attendees, total event budget ₹${input.budget}.
Strategy: ${masterOutput.proposedStructure.format}. Special Requirements: ${input.specialRequirements || 'None'}.
${feedback ? `Correction Directive: ${feedback}` : ''}

Recommend a realistic venue type (never invent specific real-world availability or confirmed bookings), seating layout, transport plan, 5-6 equipment items with INR cost estimates, and alternatives if constraints are tight.`;

  const raw = await callGeminiWithRetry('Venue & Logistics Agent', async () => {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction:
          'You are the VENUE AND LOGISTICS AGENT at AIVORA. Specify practical space, seating, transport, and AV/equipment needs with estimated INR costs. Never invent confirmed venue bookings or specific vendor quotes.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            venueTypeRecommended: { type: Type.STRING },
            venueRationale: { type: Type.STRING },
            estimatedVenueCost: { type: Type.INTEGER },
            capacityRequirements: { type: Type.STRING },
            seatingArrangement: { type: Type.STRING },
            transportPlan: { type: Type.STRING },
            equipmentList: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  quantity: { type: Type.STRING },
                  purpose: { type: Type.STRING },
                  estimatedCost: { type: Type.INTEGER },
                },
                required: ['name', 'quantity', 'purpose', 'estimatedCost'],
              },
            },
            alternativesIfConstrained: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'venueTypeRecommended',
            'venueRationale',
            'estimatedVenueCost',
            'capacityRequirements',
            'seatingArrangement',
            'transportPlan',
            'equipmentList',
            'alternativesIfConstrained',
          ],
        },
      },
    });
    return response.text;
  });

  const parsed = safeParseJson<Omit<VenueLogisticsPlan, 'disclaimer'>>(
    raw,
    'Venue & Logistics Agent'
  );
  return {
    ...parsed,
    estimatedVenueCost: Math.max(0, Math.round(Number(parsed.estimatedVenueCost) || 0)),
    disclaimer:
      'Estimates only. Venue availability, capacity permits, and vendor rates must be verified locally.',
  };
}

export async function runScheduleAgent(
  input: EventInput,
  masterOutput: MasterAgentOutput,
  feedback?: string
): Promise<{ items: ScheduleItem[]; validation: ScheduleValidation }> {
  const ai = getAiClient();
  const prompt = `Build a chronological 24-hour schedule for ${input.eventName} (${input.category}, ${input.attendees} guests).
Activities from Master Agent: ${JSON.stringify(masterOutput.majorActivities)}
${feedback ? `Correction Directive: ${feedback}` : ''}

Include 7-9 non-overlapping slots using 24-hour "HH:MM" times (e.g., "08:00" to "09:00").
Must include at least 1 "Preparation" slot at the start, "Main Event" slots in the middle, and at least 1 "Cleanup" slot at the end. Specify assignedTo (person/team) and dependencies.`;

  const raw = await callGeminiWithRetry('Schedule Agent', async () => {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction:
          'You are the SCHEDULE AGENT at AIVORA. Build a realistic, chronological, non-overlapping event timeline with Preparation, Main Event, and Cleanup phases, clear team assignments, and logical dependencies.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  startTime: { type: Type.STRING },
                  endTime: { type: Type.STRING },
                  activity: { type: Type.STRING },
                  assignedTo: { type: Type.STRING },
                  dependencies: { type: Type.ARRAY, items: { type: Type.STRING } },
                  phase: { type: Type.STRING },
                  description: { type: Type.STRING },
                },
                required: [
                  'startTime',
                  'endTime',
                  'activity',
                  'assignedTo',
                  'dependencies',
                  'phase',
                  'description',
                ],
              },
            },
          },
          required: ['items'],
        },
      },
    });
    return response.text;
  });

  const parsed = safeParseJson<{ items: Array<Partial<ScheduleItem>> }>(raw, 'Schedule Agent');
  return normalizeAndValidateSchedule(parsed.items || []);
}

export async function runTaskManagementAgent(
  input: EventInput,
  masterOutput: MasterAgentOutput,
  feedback?: string
): Promise<EventTaskItem[]> {
  const ai = getAiClient();
  const todayIso = new Date().toISOString().slice(0, 10);
  const prompt = `Create 7-9 actionable tasks for ${input.eventName} (${input.category}) happening on ${input.date} (today is ${todayIso}). User Role: ${input.userRole}.
Objectives: ${masterOutput.eventObjectives.join('; ')}
${feedback ? `Correction Directive: ${feedback}` : ''}

Each task needs title, assignedTo, deadline (YYYY-MM-DD between ${todayIso} and ${input.date}), priority (High/Medium/Low), dependencies, description, and estimatedCost (INR).`;

  const raw = await callGeminiWithRetry('Task Management Agent', async () => {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction:
          'You are the TASK MANAGEMENT AGENT at AIVORA. Break the event into practical tasks with realistic deadlines on or before the event date, clear owners, and simple descriptions.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            tasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  assignedTo: { type: Type.STRING },
                  deadline: { type: Type.STRING },
                  priority: { type: Type.STRING },
                  dependencies: { type: Type.ARRAY, items: { type: Type.STRING } },
                  description: { type: Type.STRING },
                  estimatedCost: { type: Type.INTEGER },
                },
                required: [
                  'title',
                  'assignedTo',
                  'deadline',
                  'priority',
                  'dependencies',
                  'description',
                  'estimatedCost',
                ],
              },
            },
          },
          required: ['tasks'],
        },
      },
    });
    return response.text;
  });

  const parsed = safeParseJson<{ tasks: Array<Partial<EventTaskItem>> }>(
    raw,
    'Task Management Agent'
  );
  return normalizeAndValidateTasks(parsed.tasks || [], input.date);
}

export async function runRiskManagementAgent(
  input: EventInput,
  masterOutput: MasterAgentOutput
): Promise<RiskBackupItem[]> {
  const ai = getAiClient();
  const prompt = `Identify 4-5 realistic event risks and backup plans for ${input.eventName} (${input.category}, ${input.location}, ${input.attendees} guests, budget ₹${input.budget}, role: ${input.userRole}).
Considerations: ${masterOutput.missingInformation.join('; ')}
Cover Schedule, Budget, Food, Venue & Logistics, Safety & Weather, or Role / Approvals.`;

  const raw = await callGeminiWithRetry('Risk Management Agent', async () => {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction:
          'You are the RISK MANAGEMENT AGENT at AIVORA. Identify concrete operational, schedule, weather, food, and budget risks with actionable backup arrangements and contingency notes in simple English.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            risks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  risk: { type: Type.STRING },
                  category: { type: Type.STRING },
                  severity: { type: Type.STRING },
                  backupArrangement: { type: Type.STRING },
                  contingencyNote: { type: Type.STRING },
                },
                required: ['risk', 'category', 'severity', 'backupArrangement', 'contingencyNote'],
              },
            },
          },
          required: ['risks'],
        },
      },
    });
    return response.text;
  });

  const parsed = safeParseJson<{ risks: Array<Omit<RiskBackupItem, 'id'>> }>(
    raw,
    'Risk Management Agent'
  );

  return (parsed.risks || []).map((r) => ({
    id: crypto.randomUUID(),
    risk: r.risk,
    category: (r.category as RiskBackupItem['category']) || 'Schedule',
    severity: r.severity === 'High' || r.severity === 'Medium' || r.severity === 'Low' ? r.severity : 'Medium',
    backupArrangement: r.backupArrangement,
    contingencyNote: r.contingencyNote,
  }));
}

export async function runCrossAgentAuditor(params: {
  input: EventInput;
  masterOutput: MasterAgentOutput;
  budgetPlan: BudgetPlan;
  schedule: ScheduleItem[];
  foodPlan: FoodPlan;
  venuePlan: VenueLogisticsPlan;
  tasks: EventTaskItem[];
  risks: RiskBackupItem[];
  deterministicChecks: ValidationCheckItem[];
  cycle: number;
}): Promise<FinalValidationReport> {
  const ai = getAiClient();
  const {
    input,
    budgetPlan,
    schedule,
    foodPlan,
    venuePlan,
    tasks,
    risks,
    deterministicChecks,
    cycle,
  } = params;

  const failedChecks = deterministicChecks.filter((c) => !c.passed);

  const prompt = `Cross-Agent Conflict & Validation Audit (Cycle #${cycle + 1}) for ${input.eventName} (Max Budget ₹${input.budget}, ${input.attendees} guests, Date ${input.date}).

DETERMINISTIC CHECKS:
${deterministicChecks.map((c) => `- ${c.name}: ${c.passed ? 'PASS' : 'FAIL'} — ${c.details}`).join('\n')}

BUDGET SUMMARY: Total Est ₹${budgetPlan.totalEstimated} (Categories: ${budgetPlan.categories.map((c) => `${c.category}=₹${c.estimatedCost}`).join(', ')})
FOOD AGENT ESTIMATE: ₹${foodPlan.totalEstimatedFoodCost} (${foodPlan.guestCount} guests, ${foodPlan.dietaryPreference})
VENUE AGENT ESTIMATE: ₹${venuePlan.estimatedVenueCost} (${venuePlan.venueTypeRecommended})
SCHEDULE SLOTS: ${schedule.map((s) => `${s.startTime}-${s.endTime} [${s.phase}] ${s.activity}`).join(' | ')}
TASKS COUNT: ${tasks.length}

Audit Rules:
- If ANY deterministic check failed OR Food Agent / Venue Agent estimates exceed Budget Agent's corresponding category allocation by more than 25% (e.g. >1.25x), set auditStatus="NEEDS_REVISION" and identify targetAgent ("BUDGET", "SCHEDULE", "FOOD", "VENUE", or "TASKS").
- Minor variances (<=25%) after the JS Budget Engine allocates within the user's total ceiling are expected and acceptable — if all deterministic checks PASS and variances are <=25%, set auditStatus="PASS" with conflictsDetected=[].
- Write validationSummary in 2 clear sentences.`;

  const raw = await callGeminiWithRetry('Quality Auditor', async () => {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
        systemInstruction:
          'You are the Independent Quality Auditor & Master Conflict Detector at AIVORA. Detect real cross-agent conflicts and deterministic check failures. Never rubber-stamp failed checks.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            auditStatus: { type: Type.STRING },
            conflictsDetected: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  category: { type: Type.STRING },
                  severity: { type: Type.STRING },
                  targetAgent: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  recommendedCorrection: { type: Type.STRING },
                },
                required: [
                  'title',
                  'category',
                  'severity',
                  'targetAgent',
                  'explanation',
                  'recommendedCorrection',
                ],
              },
            },
            validationSummary: { type: Type.STRING },
          },
          required: ['auditStatus', 'conflictsDetected', 'validationSummary'],
        },
      },
    });
    return response.text;
  });

  const parsed = safeParseJson<{
    auditStatus: 'PASS' | 'NEEDS_REVISION';
    conflictsDetected: AuditProblem[];
    validationSummary: string;
  }>(raw, 'Quality Auditor');

  // Never allow PASS if deterministic checks failed
  let finalStatus: 'PASS' | 'NEEDS_REVISION' =
    parsed.auditStatus === 'PASS' && failedChecks.length === 0 ? 'PASS' : 'NEEDS_REVISION';

  const conflicts = Array.isArray(parsed.conflictsDetected) ? [...parsed.conflictsDetected] : [];
  if (failedChecks.length > 0 && conflicts.length === 0) {
    finalStatus = 'NEEDS_REVISION';
    for (const fc of failedChecks) {
      conflicts.push({
        title: fc.name,
        category: fc.name.includes('Schedule')
          ? 'Schedule'
          : fc.name.includes('Budget')
            ? 'Budget'
            : fc.name.includes('Food')
              ? 'Food'
              : 'Tasks',
        severity: 'High',
        targetAgent: fc.name.includes('Schedule')
          ? 'SCHEDULE'
          : fc.name.includes('Food')
            ? 'FOOD'
            : fc.name.includes('Task')
              ? 'TASKS'
              : 'BUDGET',
        explanation: fc.details,
        recommendedCorrection: 'Align output with validation rule and re-verify.',
      });
    }
  }

  return {
    auditStatus: finalStatus,
    checks: deterministicChecks,
    conflictsDetected: conflicts,
    risks,
    validationSummary: parsed.validationSummary,
  };
}
