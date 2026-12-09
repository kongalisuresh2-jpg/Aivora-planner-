import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  CheckSquare,
  Compass,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Utensils,
  Wallet,
  XCircle,
} from 'lucide-react';
import type {
  AgentKey,
  AgentStatusValue,
  ExplanationLanguage,
  OrchestrationSession,
} from '../types/aivora';
import { SECTION_EXPLANATIONS, SECTION_TITLES } from '../utils/i18n';
import { SectionExplanation } from './SectionExplanation';

interface CommandCenterProps {
  session: OrchestrationSession;
  language: ExplanationLanguage;
  onRetry: () => void;
  onEditDetails: () => void;
  onOpenDashboard: () => void;
  isRetrying: boolean;
}

function getProgressPercent(session: OrchestrationSession): number {
  if (session.status === 'completed') return 100;
  if (session.status === 'idle') return 5;
  const statuses = Object.values(session.statuses);
  const doneCount = statuses.filter(
    (s) => s === 'completed' || s === 'approved'
  ).length;
  const activeCount = statuses.filter((s) => s === 'working' || s === 'auditing').length;
  return Math.min(96, Math.round(((doneCount + activeCount * 0.4) / statuses.length) * 100));
}

function renderStatusLabel(status: AgentStatusValue): {
  text: string;
  toneClass: string;
  icon: React.ReactNode;
} {
  switch (status) {
    case 'working':
      return {
        text: 'Working',
        toneClass: 'text-[#D5B477]',
        icon: <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D5B477]" />,
      };
    case 'auditing':
      return {
        text: 'Auditing',
        toneClass: 'text-[#D5B477]',
        icon: <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D5B477]" />,
      };
    case 'completed':
    case 'approved':
      return {
        text: status === 'approved' ? 'Approved' : 'Completed',
        toneClass: 'text-emerald-400',
        icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />,
      };
    case 'needs_revision':
      return {
        text: 'Needs Revision',
        toneClass: 'text-amber-400',
        icon: <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />,
      };
    case 'failed':
      return {
        text: 'Failed',
        toneClass: 'text-red-400',
        icon: <XCircle className="h-3.5 w-3.5 text-red-400" />,
      };
    default:
      return {
        text: 'Waiting',
        toneClass: 'text-[#77736D]',
        icon: <span className="h-2 w-2 rounded-full bg-[#44403B]" />,
      };
  }
}

const SPECIALIZED_META: Array<{
  key: AgentKey;
  title: string;
  role: string;
  icon: React.ReactNode;
}> = [
  { key: 'budget', title: 'Budget Agent', role: 'JS Math & Reserves', icon: <Wallet className="h-4 w-4 text-[#D5B477]" /> },
  { key: 'schedule', title: 'Schedule Agent', role: 'Chronology & Deps', icon: <CalendarClock className="h-4 w-4 text-[#D5B477]" /> },
  { key: 'food', title: 'Food Agent', role: 'Guest-Scaled Menu', icon: <Utensils className="h-4 w-4 text-[#D5B477]" /> },
  { key: 'venue', title: 'Venue & Logistics', role: 'Space & Equipment', icon: <Building2 className="h-4 w-4 text-[#D5B477]" /> },
  { key: 'tasks', title: 'Task Manager', role: 'Owners & Deadlines', icon: <CheckSquare className="h-4 w-4 text-[#D5B477]" /> },
  { key: 'risk', title: 'Risk Manager', role: 'Backups & Safety', icon: <ShieldAlert className="h-4 w-4 text-[#D5B477]" /> },
];

export const CommandCenter: React.FC<CommandCenterProps> = ({
  session,
  language,
  onRetry,
  onEditDetails,
  onOpenDashboard,
  isRetrying,
}) => {
  const [elapsedSeconds, setElapsedSeconds] = React.useState(0);

  React.useEffect(() => {
    if (session.status !== 'running') return;
    setElapsedSeconds(0);
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [session.status, session.activeAgent, session.correctionCycle]);

  const progress = getProgressPercent(session);
  const masterStatus = renderStatusLabel(session.statuses.master);
  const auditorStatus = renderStatusLabel(session.statuses.auditor);

  const getSpecialistSummary = (key: AgentKey): string => {
    switch (key) {
      case 'budget':
        return session.budgetPlan
          ? `Allocated ₹${session.budgetPlan.totalEstimated.toLocaleString('en-IN')} across ${session.budgetPlan.categories.length} categories (Reserve ₹${session.budgetPlan.emergencyReserveAmount.toLocaleString('en-IN')}).`
          : 'Waiting for food and venue estimates to finalize allocation.';
      case 'schedule':
        return session.schedule.length > 0
          ? `${session.schedule.length} chronological slots (${session.scheduleValidation?.isValid ? 'no overlaps' : 'timing alert'}).`
          : 'Building preparation, event, and cleanup sequence.';
      case 'food':
        return session.foodPlan
          ? `${session.foodPlan.dietaryPreference} menu for ${session.foodPlan.guestCount} guests (est. ₹${session.foodPlan.perPersonEstimatedCost.toLocaleString('en-IN')}/person).`
          : 'Calculating dish quantities for guest count.';
      case 'venue':
        return session.venuePlan
          ? `${session.venuePlan.venueTypeRecommended} · ${session.venuePlan.equipmentList.length} equipment items.`
          : 'Assessing seating, transport, and AV needs.';
      case 'tasks':
        return session.tasks.length > 0
          ? `${session.tasks.length} tasks with deadlines on or before ${session.input.date}.`
          : 'Converting requirements into assigned tasks.';
      case 'risk':
        return session.risks.length > 0
          ? `${session.risks.length} risk scenarios mapped with backup plans.`
          : 'Identifying potential problems and backups.';
      default:
        return '';
    }
  };

  return (
    <section className="mx-auto max-w-[1280px] px-6 py-12">
      {/* Header & Session Metadata */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#262421] pb-6 lg:flex-row lg:items-end">
        <div className="max-w-3xl">
          <p className="font-mono text-xs tracking-widest text-[#D5B477] uppercase">
            {SECTION_TITLES.commandCenter[language]}
          </p>
          <h1 className="mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F0E8]">
            {session.input.eventName}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#A9A39A] tabular-nums">
            <span className="text-[#D5B477] font-medium">Role: {session.input.userRole}</span>
            <span aria-hidden="true">·</span>
            <span>{session.input.category}</span>
            <span aria-hidden="true">·</span>
            <span>{session.input.date}</span>
            <span aria-hidden="true">·</span>
            <span>{session.input.location}</span>
            <span aria-hidden="true">·</span>
            <span>{session.input.attendees.toLocaleString('en-IN')} guests</span>
            <span aria-hidden="true">·</span>
            <span>₹{session.input.budget.toLocaleString('en-IN')} budget</span>
          </div>
          <SectionExplanation
            text={SECTION_EXPLANATIONS.commandCenter}
            language={language}
            className="mt-4"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="rounded-sm border border-[#2A2825] bg-[#161513] px-4 py-2 font-mono text-xs tabular-nums">
            <span className="text-[#77736D]">Correction Cycle: </span>
            <span className="text-[#D5B477]">
              {session.correctionCycle} / {session.maxCorrectionCycles}
            </span>
          </div>

          {session.status === 'completed' && (
            <button
              type="button"
              onClick={onOpenDashboard}
              className="inline-flex items-center gap-2 rounded-sm bg-[#D5B477] px-5 py-2.5 text-sm font-semibold text-[#121212] hover:bg-[#E2C58E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Open Event Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Overall Progress Bar */}
      <div className="mt-6">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="font-mono text-[#A9A39A]">
            {session.status === 'running' && session.activeAgent
              ? `Active: ${session.activeAgent} · ${elapsedSeconds}s`
              : session.status === 'completed'
                ? session.finalAuditOutcome === 'APPROVED'
                  ? 'Orchestration complete · Verified by Quality Auditor'
                  : 'Orchestration complete · Review flagged notes in Validation Report'
                : session.status === 'failed'
                  ? 'Execution paused due to agent error'
                  : 'Preparing agents'}
          </span>
          <span className="font-mono text-[#D5B477] tabular-nums">{progress}%</span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#24221F]">
          <div
            className={`h-full transition-all duration-500 ${
              session.status === 'failed'
                ? 'bg-red-500'
                : session.finalAuditOutcome === 'UNRESOLVED_ISSUES'
                  ? 'bg-amber-400'
                  : 'bg-[#D5B477]'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Error Recovery Banner */}
      {session.status === 'failed' && session.error && (
        <div
          role="alert"
          className="mt-6 flex flex-col justify-between gap-4 rounded-sm border border-red-500/40 bg-red-950/25 p-5 sm:flex-row sm:items-center"
        >
          <div className="flex items-start gap-3">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
            <div>
              <p className="text-sm font-semibold text-red-200">
                {session.error.agent} encountered an error
              </p>
              <p className="mt-1 text-xs text-red-300/90">{session.error.message}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onEditDetails}
              className="rounded-sm border border-[#3B3731] px-4 py-2 text-xs font-medium text-[#F4F0E8] hover:border-[#D5B477] transition-colors cursor-pointer"
            >
              Edit Event Brief
            </button>
            {session.error.retryable && (
              <button
                type="button"
                onClick={onRetry}
                disabled={isRetrying}
                className="inline-flex items-center gap-1.5 rounded-sm bg-[#D5B477] px-4 py-2 text-xs font-semibold text-[#121212] hover:bg-[#E2C58E] transition-colors cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRetrying ? 'animate-spin' : ''}`} />
                <span>{isRetrying ? 'Retrying...' : 'Retry Failed Stage'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Tier 1: Central Master Agent */}
      <div className="mt-8 rounded-sm border border-[#2E2B27] bg-[#161513] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#262421] pb-4">
          <div className="flex items-center gap-3">
            <Compass className="h-5 w-5 text-[#D5B477]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F4F0E8]">
                Central Master AI Agent
              </h2>
              <p className="text-xs text-[#77736D]">
                Analyzes requirements, spots missing info, and coordinates all 6 specialists
              </p>
            </div>
          </div>
          <div className={`flex items-center gap-1.5 text-xs font-medium ${masterStatus.toneClass}`}>
            {masterStatus.icon}
            <span>{masterStatus.text}</span>
          </div>
        </div>
        <div className="mt-4 text-xs sm:text-sm text-[#D8D2C8]">
          {session.masterOutput ? (
            <p>{session.masterOutput.executiveSummary}</p>
          ) : (
            <p className="text-[#77736D]">Aligning event strategy and constraints...</p>
          )}
        </div>
      </div>

      {/* Tier 2: Six Specialized Agents Grid */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SPECIALIZED_META.map((agent) => {
          const st = renderStatusLabel(session.statuses[agent.key]);
          const isActive =
            session.statuses[agent.key] === 'working' ||
            session.statuses[agent.key] === 'auditing';
          return (
            <div
              key={agent.key}
              className={`rounded-sm border p-5 transition-colors ${
                isActive ? 'border-[#D5B477] bg-[#1A1815]' : 'border-[#262421] bg-[#161513]'
              }`}
            >
              <div className="flex items-center justify-between border-b border-[#22201D] pb-3">
                <div className="flex items-center gap-2">
                  {agent.icon}
                  <span className="font-display text-base font-semibold text-[#F4F0E8]">
                    {agent.title}
                  </span>
                </div>
                <div className={`flex items-center gap-1.5 text-xs font-medium ${st.toneClass}`}>
                  {st.icon}
                  <span>{st.text}</span>
                </div>
              </div>
              <p className="mt-2 font-mono text-[11px] text-[#77736D]">{agent.role}</p>
              <p className="mt-2.5 text-xs leading-relaxed text-[#D8D2C8]">
                {getSpecialistSummary(agent.key)}
              </p>
            </div>
          );
        })}
      </div>

      {/* Tier 3: Cross-Agent Conflict & Final Validation Auditor */}
      <div className="mt-6 rounded-sm border border-[#2E2B27] bg-[#161513] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#262421] pb-4">
          <div className="flex items-center gap-3">
            <ShieldAlert className="h-5 w-5 text-[#D5B477]" />
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F4F0E8]">
                Final Quality Auditor & Conflict Detector
              </h2>
              <p className="text-xs text-[#77736D]">
                Verifies budget math, schedule overlaps, food scaling, and task deadlines
              </p>
            </div>
          </div>
          <div className={`flex items-center gap-1.5 text-xs font-medium ${auditorStatus.toneClass}`}>
            {auditorStatus.icon}
            <span>{auditorStatus.text}</span>
          </div>
        </div>
        <div className="mt-4 text-xs sm:text-sm text-[#D8D2C8]">
          {session.validationReport ? (
            <p>{session.validationReport.validationSummary}</p>
          ) : (
            <p className="text-[#77736D]">
              Waiting for all 6 specialized agents to finish before running cross-agent verification.
            </p>
          )}
        </div>
      </div>

      {/* Live Activity Feed & Correction Log */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-sm border border-[#262421] bg-[#141311] p-6 lg:col-span-7">
          <div className="border-b border-[#262421] pb-3 mb-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#F4F0E8]">
                {SECTION_TITLES.commandFeed[language]}
              </h3>
              <span className="font-mono text-xs text-[#77736D] tabular-nums">
                {session.logs.length} events
              </span>
            </div>
            <SectionExplanation
              text={SECTION_EXPLANATIONS.commandFeed}
              language={language}
              className="mt-2"
            />
          </div>

          <div className="max-h-[280px] overflow-y-auto space-y-2.5 pr-1 font-mono text-xs">
            {session.logs.map((entry) => (
              <div
                key={entry.id}
                className="flex items-start gap-3 border-b border-[#1E1C1A] pb-2.5 last:border-b-0"
              >
                <span className="shrink-0 text-[#77736D] tabular-nums">{entry.timestamp}</span>
                <span className="shrink-0 w-24 truncate text-[#D5B477]">{entry.agent}</span>
                <span
                  className={
                    entry.level === 'error'
                      ? 'text-red-300'
                      : entry.level === 'warning'
                        ? 'text-amber-200'
                        : entry.level === 'success'
                          ? 'text-emerald-300'
                          : 'text-[#D8D2C8]'
                  }
                >
                  {entry.message}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-sm border border-[#262421] bg-[#141311] p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#262421] pb-3 mb-4">
            <h3 className="font-display text-base font-semibold text-[#F4F0E8]">
              Conflict & Revision Log
            </h3>
            <span className="font-mono text-xs text-[#D5B477] tabular-nums">
              {session.correctionHistory.length} revision
              {session.correctionHistory.length === 1 ? '' : 's'}
            </span>
          </div>

          {session.correctionHistory.length === 0 ? (
            <p className="text-xs leading-relaxed text-[#77736D]">
              Any cross-agent conflicts or deterministic validation repairs will appear here.
            </p>
          ) : (
            <div className="max-h-[280px] overflow-y-auto space-y-4 pr-1 text-xs">
              {session.correctionHistory.map((rec) => (
                <div key={rec.cycle} className="border-b border-[#262421] pb-3 last:border-b-0">
                  <div className="flex items-center justify-between font-mono text-[#D5B477]">
                    <span>
                      Cycle {rec.cycle} → {rec.targetAgents.join(', ')}
                    </span>
                    <span className="text-[#77736D]">{rec.timestamp}</span>
                  </div>
                  <ul className="mt-2 space-y-1.5 text-[#D8D2C8]">
                    {rec.problemsFound.map((p, idx) => (
                      <li key={idx}>
                        <span className="text-amber-300 font-medium">[{p.severity}]</span>{' '}
                        {p.title}: {p.recommendedCorrection}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
