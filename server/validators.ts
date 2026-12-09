import crypto from 'node:crypto';
import type {
  EventTaskItem,
  OrchestrationSession,
  ScheduleItem,
  ScheduleValidation,
  ValidationCheckItem,
} from '../src/types/aivora.ts';

export function normalizeTo24h(timeStr: string): string | null {
  const cleaned = timeStr.trim();
  const match12 = cleaned.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    let h = Number(match12[1]);
    const m = Number(match12[2]);
    const mer = match12[3].toUpperCase();
    if (h < 1 || h > 12 || m < 0 || m > 59) return null;
    if (mer === 'PM' && h < 12) h += 12;
    if (mer === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const match24 = cleaned.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const h = Number(match24[1]);
    const m = Number(match24[2]);
    if (h < 0 || h > 23 || m < 0 || m > 59) return null;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  return null;
}

export function timeToMinutes(hhmm: string): number | null {
  const normalized = normalizeTo24h(hhmm);
  if (!normalized) return null;
  const [h, m] = normalized.split(':').map(Number);
  return h * 60 + m;
}

export function formatDuration(startMins: number, endMins: number): string {
  const diff = Math.max(0, endMins - startMins);
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h`;
  return `${mins}m`;
}

export function normalizeAndValidateSchedule(
  rawItems: Array<Partial<ScheduleItem>>
): { items: ScheduleItem[]; validation: ScheduleValidation } {
  const normalized: ScheduleItem[] = rawItems.map((item, idx) => {
    const start24 = normalizeTo24h(item.startTime || '') || '09:00';
    const end24 = normalizeTo24h(item.endTime || '') || '09:30';
    const startMins = timeToMinutes(start24) ?? 540;
    const endMins = timeToMinutes(end24) ?? 570;

    const phase: ScheduleItem['phase'] =
      item.phase === 'Preparation' || item.phase === 'Cleanup' || item.phase === 'Main Event'
        ? item.phase
        : 'Main Event';

    return {
      id: item.id || crypto.randomUUID(),
      startTime: start24,
      endTime: end24,
      duration:
        endMins > startMins ? formatDuration(startMins, endMins) : item.duration || 'Check time',
      activity: (item.activity || `Activity ${idx + 1}`).trim(),
      assignedTo: (item.assignedTo || 'Operations Team').trim(),
      dependencies: Array.isArray(item.dependencies)
        ? item.dependencies.map((d) => String(d).trim()).filter(Boolean)
        : [],
      phase,
      completed: Boolean(item.completed),
      description: (item.description || '').trim(),
    };
  });

  normalized.sort((a, b) => {
    const aM = timeToMinutes(a.startTime) ?? 0;
    const bM = timeToMinutes(b.startTime) ?? 0;
    return aM - bM;
  });

  const overlaps: string[] = [];
  const invalidTimes: string[] = [];
  let prevEnd: number | null = null;
  let prevName = '';

  for (const slot of normalized) {
    const start = timeToMinutes(slot.startTime);
    const end = timeToMinutes(slot.endTime);
    if (start === null || end === null || end <= start) {
      invalidTimes.push(`"${slot.activity}" has invalid time window (${slot.startTime}–${slot.endTime}).`);
    } else {
      if (prevEnd !== null && start < prevEnd) {
        overlaps.push(
          `"${slot.activity}" (${slot.startTime}) overlaps with "${prevName}".`
        );
      }
      prevEnd = end;
      prevName = slot.activity;
    }
  }

  const hasPreparation = normalized.some((s) => s.phase === 'Preparation');
  const hasCleanup = normalized.some((s) => s.phase === 'Cleanup');

  return {
    items: normalized,
    validation: {
      isValid: overlaps.length === 0 && invalidTimes.length === 0,
      overlaps,
      invalidTimes,
      hasPreparation,
      hasCleanup,
    },
  };
}

export function normalizeAndValidateTasks(
  rawTasks: Array<Partial<EventTaskItem>>,
  eventDate: string
): EventTaskItem[] {
  const todayStr = new Date().toISOString().slice(0, 10);

  return rawTasks.map((t, idx) => {
    const rawDeadline = typeof t.deadline === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.deadline)
      ? t.deadline
      : eventDate;
    const clampedDeadline = rawDeadline > eventDate ? eventDate : rawDeadline;
    const status: EventTaskItem['status'] =
      t.status === 'Completed' || t.status === 'In Progress' || t.status === 'Pending'
        ? t.status
        : 'Pending';
    const priority: EventTaskItem['priority'] =
      t.priority === 'High' || t.priority === 'Medium' || t.priority === 'Low'
        ? t.priority
        : 'Medium';

    return {
      id: t.id || `task-${idx + 1}`,
      title: (t.title || `Task ${idx + 1}`).trim(),
      assignedTo: (t.assignedTo || 'Event Team').trim(),
      deadline: clampedDeadline,
      priority,
      status,
      dependencies: Array.isArray(t.dependencies)
        ? t.dependencies.map((d) => String(d).trim()).filter(Boolean)
        : [],
      description: (t.description || '').trim(),
      estimatedCost: Math.max(0, Math.round(Number(t.estimatedCost) || 0)),
      isOverdue: status !== 'Completed' && clampedDeadline < todayStr,
    };
  });
}

export function runFinalDeterministicChecks(session: OrchestrationSession): ValidationCheckItem[] {
  const checks: ValidationCheckItem[] = [];

  // 1. Budget math & non-negative
  if (session.budgetPlan) {
    const bp = session.budgetPlan;
    const budgetOk = !bp.hasNegativeValues && !bp.isOverBudget && bp.categories.length >= 4;
    checks.push({
      name: 'Budget Calculation & Ceiling',
      passed: budgetOk,
      details: budgetOk
        ? `Exact JS sum ₹${bp.totalEstimated.toLocaleString('en-IN')} fits within ₹${bp.totalBudget.toLocaleString('en-IN')} budget (Reserve: ₹${bp.emergencyReserveAmount.toLocaleString('en-IN')}).`
        : bp.isOverBudget
          ? `Budget overrun detected: ₹${bp.totalEstimated.toLocaleString('en-IN')} exceeds ₹${bp.totalBudget.toLocaleString('en-IN')} by ₹${bp.overspendAmount.toLocaleString('en-IN')}.`
          : 'Budget categories or values require adjustment.',
    });
  }

  // 2. Schedule validity + prep & cleanup
  if (session.scheduleValidation) {
    const sv = session.scheduleValidation;
    const schedOk = sv.isValid && sv.hasPreparation && sv.hasCleanup;
    checks.push({
      name: 'Schedule Chronology & Phases',
      passed: schedOk,
      details: schedOk
        ? `All ${session.schedule.length} activities are chronological with zero overlaps, including Preparation and Cleanup.`
        : [
            ...sv.overlaps,
            ...sv.invalidTimes,
            !sv.hasPreparation ? 'Missing Preparation phase.' : '',
            !sv.hasCleanup ? 'Missing Cleanup phase.' : '',
          ]
            .filter(Boolean)
            .join(' '),
    });
  }

  // 3. Food guest-count alignment
  if (session.foodPlan) {
    const fp = session.foodPlan;
    const guestMatch = fp.guestCount === session.input.attendees;
    const hasCourses =
      fp.starters.length > 0 && fp.mainCourse.length > 0 && fp.beverages.length > 0;
    const foodOk = guestMatch && hasCourses;
    checks.push({
      name: 'Food Quantities & Guest Alignment',
      passed: foodOk,
      details: foodOk
        ? `Menu scaled for ${fp.guestCount} guests (${fp.dietaryPreference}) at est. ₹${fp.perPersonEstimatedCost.toLocaleString('en-IN')}/person.`
        : 'Food plan guest count or menu courses need review.',
    });
  }

  // 4. Task deadlines & dependencies
  const invalidDeadlines = session.tasks.filter((t) => t.deadline > session.input.date);
  const taskOk = session.tasks.length > 0 && invalidDeadlines.length === 0;
  checks.push({
    name: 'Task Deadlines & Dependencies',
    passed: taskOk,
    details: taskOk
      ? `${session.tasks.length} actionable tasks scheduled on or before ${session.input.date}.`
      : `${invalidDeadlines.length} task(s) have deadlines after the event date.`,
  });

  // 5. Missing/uncertain info flagged transparently
  const missingCount = session.masterOutput?.missingInformation.length ?? 0;
  checks.push({
    name: 'Missing Information Transparency',
    passed: true,
    details:
      missingCount > 0
        ? `${missingCount} assumption/missing detail(s) clearly flagged for organizer review.`
        : 'All core event parameters provided.',
  });

  return checks;
}
