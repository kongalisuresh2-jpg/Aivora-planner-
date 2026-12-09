import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Loader2,
  MapPin,
  Plus,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  Utensils,
  XCircle,
} from 'lucide-react';
import type {
  BudgetCategoryItem,
  DietaryPreference,
  EventTaskItem,
  ExplanationLanguage,
  OrchestrationSession,
  ScheduleItem,
} from '../types/aivora';
import {
  getRoleTrilingualLabel,
  SECTION_EXPLANATIONS,
  SECTION_TITLES,
} from '../utils/i18n';
import { exportSessionToPdf } from '../utils/pdfExport';
import { SectionExplanation } from './SectionExplanation';

interface EventDashboardProps {
  session: OrchestrationSession;
  language: ExplanationLanguage;
  onUpdateSession: (updated: OrchestrationSession) => void;
  onRegenerateSession: (params: {
    budget?: number;
    attendees?: number;
    specialRequirements?: string;
  }) => Promise<void>;
  onInspectCommandCenter: () => void;
  onRestartPlanning: () => void;
}

const CHART_COLORS = [
  '#D5B477',
  '#A88C57',
  '#7D6841',
  '#E5D2AE',
  '#6E6A64',
  '#4F4C47',
  '#9A938A',
];

const DIETARY_OPTIONS: DietaryPreference[] = [
  'Both (Veg & Non-Veg)',
  'Vegetarian',
  'Non-Vegetarian',
  'Vegan / Custom',
];

export const EventDashboard: React.FC<EventDashboardProps> = ({
  session,
  language,
  onUpdateSession,
  onRegenerateSession,
  onInspectCommandCenter,
  onRestartPlanning,
}) => {
  const {
    input,
    masterOutput,
    budgetPlan,
    schedule,
    scheduleValidation,
    foodPlan,
    venuePlan,
    tasks,
    risks,
    validationReport,
  } = session;

  // Export & Regenerate state
  const [exportStatus, setExportStatus] = useState<'idle' | 'done'>('idle');
  const [showRegeneratePanel, setShowRegeneratePanel] = useState(false);
  const [regenBudget, setRegenBudget] = useState(String(input.budget));
  const [regenAttendees, setRegenAttendees] = useState(String(input.attendees));
  const [regenNotes, setRegenNotes] = useState(input.specialRequirements);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenError, setRegenError] = useState<string | null>(null);

  // Budget interactive state
  const [draftCategories, setDraftCategories] = useState<BudgetCategoryItem[]>(
    budgetPlan?.categories ?? []
  );
  const [isSavingBudget, setIsSavingBudget] = useState(false);
  const [budgetError, setBudgetError] = useState<string | null>(null);
  const [budgetSavedFlash, setBudgetSavedFlash] = useState(false);

  // Schedule interactive state
  const [showAddSchedule, setShowAddSchedule] = useState(false);
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [schedStart, setSchedStart] = useState('12:00');
  const [schedEnd, setSchedEnd] = useState('13:00');
  const [schedActivity, setSchedActivity] = useState('');
  const [schedTeam, setSchedTeam] = useState('Logistics Team');
  const [schedPhase, setSchedPhase] = useState<ScheduleItem['phase']>('Main Event');
  const [schedDeps, setSchedDeps] = useState('');
  const [schedDesc, setSchedDesc] = useState('');
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);
  const [scheduleError, setScheduleError] = useState<string | null>(null);

  // Food interactive state
  const [isUpdatingFood, setIsUpdatingFood] = useState(false);
  const [foodError, setFoodError] = useState<string | null>(null);

  // Tasks interactive state
  const [taskFilter, setTaskFilter] = useState<'All' | 'High' | 'Medium' | 'Low' | 'Overdue'>('All');
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskOwner, setNewTaskOwner] = useState('Event Organizer');
  const [newTaskDeadline, setNewTaskDeadline] = useState(input.date);
  const [newTaskPriority, setNewTaskPriority] = useState<EventTaskItem['priority']>('Medium');
  const [newTaskCost, setNewTaskCost] = useState('0');
  const [newTaskDesc, setNewTaskDesc] = useState('');
  const [isSavingTasks, setIsSavingTasks] = useState(false);
  const [taskError, setTaskError] = useState<string | null>(null);

  useEffect(() => {
    setDraftCategories(budgetPlan?.categories ?? []);
  }, [budgetPlan]);

  useEffect(() => {
    setRegenBudget(String(input.budget));
    setRegenAttendees(String(input.attendees));
    setRegenNotes(input.specialRequirements);
    setNewTaskDeadline(input.date);
  }, [input]);

  const filteredTasks = useMemo(() => {
    if (taskFilter === 'All') return tasks;
    if (taskFilter === 'Overdue') return tasks.filter((t) => Boolean(t.isOverdue));
    return tasks.filter((t) => t.priority === taskFilter);
  }, [tasks, taskFilter]);

  if (!masterOutput || !budgetPlan || !foodPlan || !venuePlan || !validationReport) {
    return (
      <section className="mx-auto max-w-[960px] px-6 py-20 text-center">
        <h1 className="font-display text-2xl text-[#F4F0E8]">Event plan is not ready yet</h1>
        <p className="mt-3 text-sm text-[#A9A39A]">
          Return to the AI Command Center to monitor or retry agent execution.
        </p>
        <button
          type="button"
          onClick={onInspectCommandCenter}
          className="mt-6 inline-flex items-center gap-2 rounded-sm bg-[#D5B477] px-5 py-2.5 text-sm font-medium text-[#121212] cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Go to Command Center</span>
        </button>
      </section>
    );
  }

  const completedTaskCount = tasks.filter((t) => t.status === 'Completed').length;
  const overdueTaskCount = tasks.filter((t) => Boolean(t.isOverdue)).length;
  const taskProgressPct =
    tasks.length > 0 ? Math.round((completedTaskCount / tasks.length) * 100) : 0;

  const budgetUtilization = Math.min(
    100,
    Math.round((budgetPlan.totalEstimated / Math.max(1, budgetPlan.totalBudget)) * 100)
  );
  const roleLabels = getRoleTrilingualLabel(input.userRole);

  const handleExportPdf = () => {
    exportSessionToPdf(session);
    setExportStatus('done');
    setTimeout(() => setExportStatus('idle'), 2500);
  };

  const handleRegenerateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsRegenerating(true);
    setRegenError(null);
    try {
      await onRegenerateSession({
        budget: Number(regenBudget) >= 1000 ? Number(regenBudget) : input.budget,
        attendees: Number(regenAttendees) >= 1 ? Number(regenAttendees) : input.attendees,
        specialRequirements: regenNotes,
      });
      setShowRegeneratePanel(false);
    } catch (err) {
      setRegenError(err instanceof Error ? err.message : 'Regeneration failed.');
    } finally {
      setIsRegenerating(false);
    }
  };

  const handleDraftBudgetChange = (
    id: string,
    field: 'estimatedCost' | 'confirmedCost',
    rawVal: string
  ) => {
    const val = rawVal === '' ? 0 : Number(rawVal);
    setDraftCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: Number.isFinite(val) ? val : 0 } : c))
    );
  };

  const saveBudgetToBackend = async (rebalance = false) => {
    setIsSavingBudget(true);
    setBudgetError(null);
    try {
      const res = await fetch(`/api/sessions/${session.sessionId}/budget`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ categories: draftCategories, rebalance }),
      });
      const data = (await res.json()) as { session?: OrchestrationSession; error?: string };
      if (!res.ok || !data.session) {
        throw new Error(data.error || 'Could not update budget.');
      }
      onUpdateSession(data.session);
      setBudgetSavedFlash(true);
      setTimeout(() => setBudgetSavedFlash(false), 2000);
    } catch (err) {
      setBudgetError(err instanceof Error ? err.message : 'Budget update failed.');
    } finally {
      setIsSavingBudget(false);
    }
  };

  const persistSchedule = async (nextItems: ScheduleItem[]) => {
    setIsSavingSchedule(true);
    setScheduleError(null);
    try {
      const res = await fetch(`/api/sessions/${session.sessionId}/schedule`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: nextItems }),
      });
      const data = (await res.json()) as { session?: OrchestrationSession; error?: string };
      if (!res.ok || !data.session) {
        throw new Error(data.error || 'Schedule update failed.');
      }
      onUpdateSession(data.session);
    } catch (err) {
      setScheduleError(err instanceof Error ? err.message : 'Schedule update failed.');
    } finally {
      setIsSavingSchedule(false);
    }
  };

  const handleToggleScheduleComplete = (id: string) => {
    const next = schedule.map((item) =>
      item.id === id ? { ...item, completed: !item.completed } : item
    );
    void persistSchedule(next);
  };

  const handleDeleteScheduleItem = (id: string) => {
    const next = schedule.filter((item) => item.id !== id);
    void persistSchedule(next);
  };

  const openEditSchedule = (item: ScheduleItem) => {
    setEditingScheduleId(item.id);
    setSchedStart(item.startTime);
    setSchedEnd(item.endTime);
    setSchedActivity(item.activity);
    setSchedTeam(item.assignedTo);
    setSchedPhase(item.phase);
    setSchedDeps(item.dependencies.join(', '));
    setSchedDesc(item.description);
    setShowAddSchedule(true);
  };

  const resetScheduleForm = () => {
    setEditingScheduleId(null);
    setSchedStart('12:00');
    setSchedEnd('13:00');
    setSchedActivity('');
    setSchedTeam('Logistics Team');
    setSchedPhase('Main Event');
    setSchedDeps('');
    setSchedDesc('');
    setShowAddSchedule(false);
  };

  const handleSubmitScheduleForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedActivity.trim()) {
      setScheduleError('Please enter an activity name.');
      return;
    }
    const deps = schedDeps
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    let next: ScheduleItem[];
    if (editingScheduleId) {
      next = schedule.map((item) =>
        item.id === editingScheduleId
          ? {
              ...item,
              startTime: schedStart,
              endTime: schedEnd,
              activity: schedActivity.trim(),
              assignedTo: schedTeam.trim() || 'Event Team',
              phase: schedPhase,
              dependencies: deps,
              description: schedDesc.trim() || 'Scheduled session block.',
            }
          : item
      );
    } else {
      next = [
        ...schedule,
        {
          id: `sched-${Date.now()}`,
          startTime: schedStart,
          endTime: schedEnd,
          duration: '',
          activity: schedActivity.trim(),
          assignedTo: schedTeam.trim() || 'Event Team',
          dependencies: deps,
          phase: schedPhase,
          completed: false,
          description: schedDesc.trim() || 'Added custom schedule block.',
        },
      ];
    }

    await persistSchedule(next);
    resetScheduleForm();
  };

  const handleChangeDietary = async (nextDietary: DietaryPreference) => {
    if (isUpdatingFood || nextDietary === foodPlan.dietaryPreference) return;
    setIsUpdatingFood(true);
    setFoodError(null);
    try {
      const res = await fetch(`/api/sessions/${session.sessionId}/food`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dietaryPreference: nextDietary }),
      });
      const data = (await res.json()) as { session?: OrchestrationSession; error?: string };
      if (!res.ok || !data.session) {
        throw new Error(data.error || 'Could not recalculate food plan.');
      }
      onUpdateSession(data.session);
    } catch (err) {
      setFoodError(err instanceof Error ? err.message : 'Food recalculation failed.');
    } finally {
      setIsUpdatingFood(false);
    }
  };

  const persistTasks = async (nextTasks: EventTaskItem[]) => {
    setIsSavingTasks(true);
    setTaskError(null);
    try {
      const res = await fetch(`/api/sessions/${session.sessionId}/tasks`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tasks: nextTasks }),
      });
      const data = (await res.json()) as { session?: OrchestrationSession; error?: string };
      if (!res.ok || !data.session) {
        throw new Error(data.error || 'Task update failed.');
      }
      onUpdateSession(data.session);
    } catch (err) {
      setTaskError(err instanceof Error ? err.message : 'Task update failed.');
    } finally {
      setIsSavingTasks(false);
    }
  };

  const handleToggleTaskDone = (taskId: string) => {
    const next = tasks.map((t) =>
      t.id === taskId
        ? {
            ...t,
            status: t.status === 'Completed' ? ('Pending' as const) : ('Completed' as const),
          }
        : t
    );
    void persistTasks(next);
  };

  const handleDeleteTask = (taskId: string) => {
    const next = tasks.filter((t) => t.id !== taskId);
    void persistTasks(next);
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) {
      setTaskError('Please enter a task title.');
      return;
    }
    const next: EventTaskItem[] = [
      ...tasks,
      {
        id: `task-${Date.now()}`,
        title: newTaskTitle.trim(),
        assignedTo: newTaskOwner.trim() || input.userRole,
        deadline: newTaskDeadline || input.date,
        priority: newTaskPriority,
        status: 'Pending',
        dependencies: [],
        description: newTaskDesc.trim() || 'Organizer-added action item.',
        estimatedCost: Math.max(0, Number(newTaskCost) || 0),
      },
    ];
    await persistTasks(next);
    setNewTaskTitle('');
    setNewTaskCost('0');
    setNewTaskDesc('');
    setShowAddTask(false);
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="mx-auto max-w-[1280px] px-6 py-12 space-y-14">
      {/* Top Action Bar */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#262421] pb-8 lg:flex-row lg:items-end">
        <div>
          <p className="font-mono text-xs tracking-widest text-[#D5B477] uppercase">
            Unified Multi-Agent Event Plan
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F0E8] text-balance">
            {input.eventName}
          </h1>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#A9A39A] tabular-nums">
            <span className="text-[#D5B477] font-medium">Role: {input.userRole}</span>
            <span aria-hidden="true">·</span>
            <span>{input.category}</span>
            <span aria-hidden="true">·</span>
            <span>{input.date}</span>
            <span aria-hidden="true">·</span>
            <span>{input.location}</span>
            <span aria-hidden="true">·</span>
            <span>{input.attendees.toLocaleString('en-IN')} guests</span>
            <span aria-hidden="true">·</span>
            <span>₹{input.budget.toLocaleString('en-IN')} budget</span>
            <span aria-hidden="true">·</span>
            <span>{foodPlan.dietaryPreference}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onInspectCommandCenter}
            className="inline-flex items-center gap-2 rounded-sm border border-[#2E2B27] bg-[#161513] px-3.5 py-2.5 text-xs font-medium text-[#F4F0E8] hover:border-[#D5B477] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>AI Command Center</span>
          </button>

          <button
            type="button"
            onClick={() => setShowRegeneratePanel((v) => !v)}
            className="inline-flex items-center gap-2 rounded-sm border border-[#2E2B27] bg-[#161513] px-3.5 py-2.5 text-xs font-medium text-[#F4F0E8] hover:border-[#D5B477] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#D5B477]" />
            <span>Regenerate Plan</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-2 rounded-sm border border-[#D5B477] bg-[#1A1815] px-3.5 py-2.5 text-xs font-semibold text-[#D5B477] hover:bg-[#D5B477] hover:text-[#121212] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{exportStatus === 'done' ? 'PDF Downloaded' : 'Export PDF'}</span>
          </button>

          <button
            type="button"
            onClick={onRestartPlanning}
            className="inline-flex items-center gap-2 rounded-sm bg-[#D5B477] px-3.5 py-2.5 text-xs font-semibold text-[#121212] hover:bg-[#E2C58E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Plan Another Event</span>
          </button>
        </div>
      </div>

      {/* Inline Regenerate Drawer */}
      {showRegeneratePanel && (
        <form
          onSubmit={handleRegenerateSubmit}
          className="rounded-sm border border-[#D5B477]/50 bg-[#171614] p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-[#F4F0E8]">
                Regenerate Plan with Updated Parameters
              </h2>
              <p className="text-xs text-[#A9A39A] mt-0.5">
                Adjust budget, guest count, or special requirements and run all agents again.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRegeneratePanel(false)}
              className="text-xs text-[#77736D] hover:text-[#F4F0E8] cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#A9A39A] mb-1.5">
                Total Budget (₹)
              </label>
              <input
                type="number"
                min={1000}
                value={regenBudget}
                onChange={(e) => setRegenBudget(e.target.value)}
                className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-2 text-sm text-[#F4F0E8] tabular-nums focus:border-[#D5B477] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#A9A39A] mb-1.5">
                Guest Count
              </label>
              <input
                type="number"
                min={1}
                value={regenAttendees}
                onChange={(e) => setRegenAttendees(e.target.value)}
                className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-2 text-sm text-[#F4F0E8] tabular-nums focus:border-[#D5B477] focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#A9A39A] mb-1.5">
              Updated Requirements
            </label>
            <textarea
              rows={2}
              value={regenNotes}
              onChange={(e) => setRegenNotes(e.target.value)}
              className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-2 text-sm text-[#F4F0E8] focus:border-[#D5B477] focus:outline-none"
            />
          </div>
          {regenError && <p className="text-xs text-red-400">{regenError}</p>}
          <div className="flex justify-end gap-3">
            <button
              type="submit"
              disabled={isRegenerating}
              className="inline-flex items-center gap-2 rounded-sm bg-[#D5B477] px-5 py-2 text-xs font-semibold text-[#121212] hover:bg-[#E2C58E] cursor-pointer disabled:opacity-50"
            >
              {isRegenerating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              <span>{isRegenerating ? 'Restarting Agents...' : 'Run Full Regeneration'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Quick Section Index */}
      <nav
        aria-label="Dashboard sections"
        className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[#22201D] pb-4 text-xs text-[#A9A39A]"
      >
        {[
          { id: 'section-overview', label: 'A. Overview' },
          { id: 'section-budget', label: 'B. Budget Engine' },
          { id: 'section-timeline', label: 'C. Timeline' },
          { id: 'section-food', label: 'D. Food Planner' },
          { id: 'section-venue', label: 'E. Venue & Logistics' },
          { id: 'section-tasks', label: 'F. Task Manager' },
          { id: 'section-risks', label: 'G. Risk & Audit' },
        ].map((nav) => (
          <button
            key={nav.id}
            type="button"
            onClick={() => scrollToSection(nav.id)}
            className="hover:text-[#D5B477] transition-colors cursor-pointer"
          >
            {nav.label}
          </button>
        ))}
      </nav>

      {/* A. Event Overview */}
      <section aria-labelledby="section-overview">
        <div className="mb-6">
          <div className="flex items-baseline justify-between">
            <h2 id="section-overview" className="font-display text-2xl font-semibold text-[#F4F0E8]">
              {SECTION_TITLES.overview[language]}
            </h2>
            <span className="text-xs text-[#77736D]">Central Master AI Agent</span>
          </div>
          <SectionExplanation
            text={SECTION_EXPLANATIONS.overview}
            language={language}
            className="mt-2.5 border-b border-[#22201D] pb-4"
          />
        </div>

        <div className="grid grid-cols-2 gap-px bg-[#262421] border border-[#262421] sm:grid-cols-3 lg:grid-cols-6">
          <div className="bg-[#161513] p-5">
            <span className="block text-xs text-[#77736D]">Event Name</span>
            <span className="mt-1.5 block text-sm font-semibold text-[#F4F0E8] truncate">
              {input.eventName}
            </span>
          </div>
          <div className="bg-[#161513] p-5">
            <span className="block text-xs text-[#77736D]">Category</span>
            <span className="mt-1.5 block text-sm font-semibold text-[#F4F0E8]">
              {input.category}
            </span>
          </div>
          <div className="bg-[#161513] p-5">
            <span className="block text-xs text-[#77736D]">Date</span>
            <span className="mt-1.5 block font-mono text-sm font-medium text-[#F4F0E8] tabular-nums">
              {input.date}
            </span>
          </div>
          <div className="bg-[#161513] p-5">
            <span className="block text-xs text-[#77736D]">Location</span>
            <span className="mt-1.5 block text-sm font-semibold text-[#F4F0E8]">
              {input.location}
            </span>
          </div>
          <div className="bg-[#161513] p-5">
            <span className="block text-xs text-[#77736D]">Guests</span>
            <span className="mt-1.5 block font-mono text-sm font-medium text-[#F4F0E8] tabular-nums">
              {input.attendees.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="bg-[#161513] p-5">
            <span className="block text-xs text-[#77736D]">Target Budget</span>
            <span className="mt-1.5 block font-mono text-sm font-semibold text-[#D5B477] tabular-nums">
              ₹{input.budget.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 border border-[#262421] bg-[#161513] p-6 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-4">
            <div>
              <h3 className="text-xs font-medium uppercase tracking-wider text-[#D5B477]">
                Executive Summary & Architecture
              </h3>
              <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#D8D2C8]">
                {masterOutput.executiveSummary}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[#A9A39A]">
                <strong className="text-[#F4F0E8]">Rationale:</strong> {masterOutput.rationale}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#A9A39A]">
                <strong className="text-[#F4F0E8]">Format & Flow:</strong>{' '}
                {masterOutput.proposedStructure.format} —{' '}
                {masterOutput.proposedStructure.flowNarrative}
              </p>
            </div>

            <div>
              <h4 className="text-xs font-medium uppercase tracking-wider text-[#D5B477]">
                Main Objectives
              </h4>
              <ul className="mt-2 space-y-1.5 text-xs sm:text-sm text-[#D8D2C8]">
                {masterOutput.eventObjectives.map((obj, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs text-[#D5B477] mt-0.5">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>

            {masterOutput.missingInformation.length > 0 && (
              <div className="border-t border-[#262421] pt-4 text-xs text-amber-200">
                <strong className="text-[#F4F0E8] block mb-1">
                  Missing Info / Assumptions to Confirm:
                </strong>
                <p className="leading-relaxed">{masterOutput.missingInformation.join(' · ')}</p>
              </div>
            )}
          </div>

          <div className="border-t border-[#262421] pt-6 lg:col-span-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-[#D5B477]">
              <UserCheck className="h-4 w-4" />
              <span>Your Role Focus · {roleLabels[language]}</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[#D8D2C8]">
              {masterOutput.roleGuidance.roleFocusSummary}
            </p>
            <h4 className="mt-5 text-xs font-medium uppercase tracking-wider text-[#A9A39A]">
              Key Responsibilities for {input.userRole}
            </h4>
            <ul className="mt-2.5 space-y-2 text-xs sm:text-sm text-[#D8D2C8]">
              {masterOutput.roleGuidance.keyResponsibilities.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D5B477]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* B. Budget Breakdown (Interactive JS Engine) */}
      <section aria-labelledby="section-budget">
        <div className="mb-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
            <h2 id="section-budget" className="font-display text-2xl font-semibold text-[#F4F0E8]">
              {SECTION_TITLES.budget[language]}
            </h2>
            <span className="text-xs text-[#77736D]">
              Backend JS Calculation Engine · Edit estimated or confirmed amounts below
            </span>
          </div>
          <SectionExplanation
            text={SECTION_EXPLANATIONS.budget}
            language={language}
            className="mt-2.5 border-b border-[#22201D] pb-4"
          />
        </div>

        {/* 4 Key Budget KPIs */}
        <div className="grid grid-cols-2 gap-px bg-[#262421] border border-[#262421] lg:grid-cols-4">
          <div className="bg-[#161513] p-5">
            <span className="block text-xs text-[#77736D]">Total Target Budget</span>
            <span className="mt-1.5 block font-mono text-xl font-semibold text-[#F4F0E8] tabular-nums">
              ₹{budgetPlan.totalBudget.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="bg-[#161513] p-5">
            <span className="block text-xs text-[#77736D]">Total Estimated</span>
            <span
              className={`mt-1.5 block font-mono text-xl font-semibold tabular-nums ${
                budgetPlan.isOverBudget ? 'text-amber-300' : 'text-[#D5B477]'
              }`}
            >
              ₹{budgetPlan.totalEstimated.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="bg-[#161513] p-5">
            <span className="block text-xs text-[#77736D]">Total Confirmed Expenses</span>
            <span className="mt-1.5 block font-mono text-xl font-semibold text-emerald-400 tabular-nums">
              ₹{budgetPlan.totalConfirmed.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="bg-[#161513] p-5">
            <span className="block text-xs text-[#77736D]">
              {budgetPlan.isOverBudget ? 'Overrun Alert' : 'Emergency Reserve'}
            </span>
            <span
              className={`mt-1.5 block font-mono text-xl font-semibold tabular-nums ${
                budgetPlan.isOverBudget ? 'text-red-400' : 'text-[#F4F0E8]'
              }`}
            >
              {budgetPlan.isOverBudget
                ? `+₹${budgetPlan.overspendAmount.toLocaleString('en-IN')}`
                : `₹${budgetPlan.emergencyReserveAmount.toLocaleString('en-IN')}`}
            </span>
          </div>
        </div>

        {budgetPlan.isOverBudget && (
          <div className="mt-4 flex flex-col justify-between gap-3 rounded-sm border border-amber-500/40 bg-amber-950/20 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5 text-xs text-amber-200">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300 mt-0.5" />
              <span>
                Estimated allocations exceed your target budget by ₹
                {budgetPlan.overspendAmount.toLocaleString('en-IN')}. Rebalance automatically or
                adjust amounts below.
              </span>
            </div>
            <button
              type="button"
              onClick={() => void saveBudgetToBackend(true)}
              disabled={isSavingBudget}
              className="rounded-sm bg-[#D5B477] px-3.5 py-2 text-xs font-semibold text-[#121212] hover:bg-[#E2C58E] whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              Rebalance to Budget
            </button>
          </div>
        )}

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Distribution Chart & Advisory */}
          <div className="border border-[#262421] bg-[#161513] p-6 lg:col-span-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-[#A9A39A]">Budget Allocation Share</span>
                <span className="font-mono text-[#D5B477] tabular-nums">
                  {budgetUtilization}% allocated
                </span>
              </div>
              <div className="flex h-4 w-full overflow-hidden rounded-sm bg-[#24221F]">
                {budgetPlan.categories.map((item, idx) => (
                  <div
                    key={item.id}
                    title={`${item.category}: ${item.percentage}%`}
                    style={{
                      width: `${Math.max(2, item.percentage)}%`,
                      backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
                    }}
                  />
                ))}
              </div>

              <div className="mt-6 space-y-3">
                {budgetPlan.categories.map((item, idx) => {
                  const confirmedPct =
                    item.estimatedCost > 0
                      ? Math.min(100, Math.round((item.confirmedCost / item.estimatedCost) * 100))
                      : 0;
                  return (
                    <div key={item.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-xs"
                            style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                          />
                          <span className="truncate text-[#D8D2C8]">{item.category}</span>
                        </div>
                        <span className="font-mono text-[#A9A39A] tabular-nums shrink-0 ml-2">
                          {item.percentage}%
                        </span>
                      </div>
                      {item.confirmedCost > 0 && (
                        <div className="h-1 w-full bg-[#24221F]">
                          <div
                            className="h-1 bg-emerald-400"
                            style={{ width: `${confirmedPct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 border-t border-[#262421] pt-4 text-xs leading-relaxed text-[#A9A39A] space-y-2">
              <strong className="block text-[#F4F0E8]">Budget Advisory</strong>
              <p>{budgetPlan.budgetAdvisory}</p>
              {budgetPlan.alternatives.length > 0 && (
                <div>
                  <strong className="text-[#D5B477] block mt-2 mb-1">
                    Cost-Saving Alternatives:
                  </strong>
                  <ul className="space-y-1">
                    {budgetPlan.alternatives.map((alt, idx) => (
                      <li key={idx}>· {alt}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>

          {/* Editable Budget Table */}
          <div className="border border-[#262421] bg-[#161513] lg:col-span-7 flex flex-col justify-between">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#262421] text-xs uppercase tracking-wider text-[#77736D]">
                    <th className="px-4 py-3.5 font-medium">Category</th>
                    <th className="px-4 py-3.5 font-medium text-right whitespace-nowrap">
                      Estimated (₹)
                    </th>
                    <th className="px-4 py-3.5 font-medium text-right whitespace-nowrap">
                      Confirmed (₹)
                    </th>
                    <th className="px-4 py-3.5 font-medium text-right whitespace-nowrap">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#22201D]">
                  {draftCategories.map((row) => (
                    <tr key={row.id} className="hover:bg-[#1B1A17] transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-medium text-[#F4F0E8] text-xs sm:text-sm">
                          {row.category}
                          {row.isEmergencyReserve && (
                            <span className="ml-2 font-mono text-[11px] text-[#D5B477]">
                              · Reserve
                            </span>
                          )}
                        </div>
                        {row.notes && (
                          <div className="text-[11px] text-[#77736D] mt-0.5">{row.notes}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <input
                          type="number"
                          min={0}
                          step={500}
                          aria-label={`Estimated cost for ${row.category}`}
                          value={row.estimatedCost}
                          onChange={(e) =>
                            handleDraftBudgetChange(row.id, 'estimatedCost', e.target.value)
                          }
                          className="w-28 rounded-sm border border-[#2E2B27] bg-[#121212] px-2.5 py-1.5 text-right font-mono text-xs text-[#D5B477] tabular-nums focus:border-[#D5B477] focus:outline-none"
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <input
                          type="number"
                          min={0}
                          step={500}
                          aria-label={`Confirmed cost for ${row.category}`}
                          value={row.confirmedCost}
                          onChange={(e) =>
                            handleDraftBudgetChange(row.id, 'confirmedCost', e.target.value)
                          }
                          className="w-28 rounded-sm border border-[#2E2B27] bg-[#121212] px-2.5 py-1.5 text-right font-mono text-xs text-emerald-300 tabular-nums focus:border-[#D5B477] focus:outline-none"
                        />
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs text-[#A9A39A] tabular-nums">
                        {row.percentage}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#262421] bg-[#191815] px-4 py-3.5">
              <div className="text-xs">
                {budgetError ? (
                  <span className="text-red-400">{budgetError}</span>
                ) : budgetSavedFlash ? (
                  <span className="text-emerald-400">Budget recalculated & saved.</span>
                ) : (
                  <span className="text-[#77736D]">
                    Remaining unallocated: ₹{budgetPlan.remainingUnallocated.toLocaleString('en-IN')}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void saveBudgetToBackend(true)}
                  disabled={isSavingBudget}
                  className="rounded-sm border border-[#3B3731] bg-[#121212] px-3 py-1.5 text-xs text-[#D8D2C8] hover:border-[#D5B477] cursor-pointer disabled:opacity-50"
                >
                  Auto-Fit Target
                </button>
                <button
                  type="button"
                  onClick={() => void saveBudgetToBackend(false)}
                  disabled={isSavingBudget}
                  className="rounded-sm bg-[#D5B477] px-3.5 py-1.5 text-xs font-semibold text-[#121212] hover:bg-[#E2C58E] cursor-pointer disabled:opacity-50"
                >
                  {isSavingBudget ? 'Calculating...' : 'Save Budget Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* C. Dynamic Event Timeline */}
      <section aria-labelledby="section-timeline">
        <div className="mb-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 id="section-timeline" className="font-display text-2xl font-semibold text-[#F4F0E8]">
                {SECTION_TITLES.timeline[language]}
              </h2>
              <p className="mt-1 font-mono text-xs text-[#77736D] tabular-nums">
                {schedule.length} scheduled blocks · Preparation, Main Event & Cleanup
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                resetScheduleForm();
                setShowAddSchedule((v) => !v);
              }}
              className="inline-flex items-center gap-2 rounded-sm border border-[#D5B477] bg-[#1A1815] px-3.5 py-2 text-xs font-semibold text-[#D5B477] hover:bg-[#D5B477] hover:text-[#121212] transition-colors self-start cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Activity</span>
            </button>
          </div>
          <SectionExplanation
            text={SECTION_EXPLANATIONS.timeline}
            language={language}
            className="mt-2.5 border-b border-[#22201D] pb-4"
          />
        </div>

        {scheduleValidation && !scheduleValidation.isValid && (
          <div className="mb-4 rounded-sm border border-amber-500/40 bg-amber-950/20 p-4 text-xs text-amber-200 space-y-1">
            <strong className="block text-[#F4F0E8]">Schedule Validation Alert:</strong>
            {scheduleValidation.overlaps.map((o, i) => (
              <p key={i}>· Overlap: {o}</p>
            ))}
            {scheduleValidation.invalidTimes.map((t, i) => (
              <p key={i}>· Invalid window: {t}</p>
            ))}
          </div>
        )}

        {scheduleError && <p className="mb-3 text-xs text-red-400">{scheduleError}</p>}

        {showAddSchedule && (
          <form
            onSubmit={handleSubmitScheduleForm}
            className="mb-6 rounded-sm border border-[#2E2B27] bg-[#161513] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#F4F0E8]">
                {editingScheduleId ? 'Edit Scheduled Activity' : 'Add New Schedule Activity'}
              </h3>
              <button
                type="button"
                onClick={resetScheduleForm}
                className="text-xs text-[#77736D] hover:text-[#F4F0E8] cursor-pointer"
              >
                Cancel
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs text-[#A9A39A] mb-1">Start (24h HH:MM)</label>
                <input
                  type="time"
                  value={schedStart}
                  onChange={(e) => setSchedStart(e.target.value)}
                  className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-2 text-xs text-[#F4F0E8] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A9A39A] mb-1">End (24h HH:MM)</label>
                <input
                  type="time"
                  value={schedEnd}
                  onChange={(e) => setSchedEnd(e.target.value)}
                  className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-2 text-xs text-[#F4F0E8] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A9A39A] mb-1">Phase</label>
                <select
                  value={schedPhase}
                  onChange={(e) => setSchedPhase(e.target.value as ScheduleItem['phase'])}
                  className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-2 text-xs text-[#F4F0E8]"
                >
                  <option value="Preparation">Preparation</option>
                  <option value="Main Event">Main Event</option>
                  <option value="Cleanup">Cleanup</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A9A39A] mb-1">Assigned Team</label>
                <input
                  type="text"
                  value={schedTeam}
                  onChange={(e) => setSchedTeam(e.target.value)}
                  className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-2 text-xs text-[#F4F0E8]"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs text-[#A9A39A] mb-1">Activity Title *</label>
                <input
                  type="text"
                  value={schedActivity}
                  onChange={(e) => setSchedActivity(e.target.value)}
                  placeholder="e.g., Networking Tea Break"
                  className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-2 text-xs text-[#F4F0E8]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A9A39A] mb-1">
                  Dependencies (comma-separated)
                </label>
                <input
                  type="text"
                  value={schedDeps}
                  onChange={(e) => setSchedDeps(e.target.value)}
                  placeholder="e.g., Stage AV Check, Catering Setup"
                  className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-2 text-xs text-[#F4F0E8]"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#A9A39A] mb-1">Description</label>
              <input
                type="text"
                value={schedDesc}
                onChange={(e) => setSchedDesc(e.target.value)}
                placeholder="Brief details for the assigned team..."
                className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-2 text-xs text-[#F4F0E8]"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isSavingSchedule}
                className="rounded-sm bg-[#D5B477] px-4 py-2 text-xs font-semibold text-[#121212] hover:bg-[#E2C58E] cursor-pointer disabled:opacity-50"
              >
                {isSavingSchedule
                  ? 'Validating & Saving...'
                  : editingScheduleId
                    ? 'Save Activity'
                    : 'Add to Schedule'}
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto border border-[#262421] bg-[#161513]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#262421] text-xs uppercase tracking-wider text-[#77736D]">
                <th className="px-4 py-3.5 font-medium w-10">Done</th>
                <th className="px-4 py-3.5 font-medium whitespace-nowrap">Time</th>
                <th className="px-4 py-3.5 font-medium whitespace-nowrap">Phase</th>
                <th className="px-4 py-3.5 font-medium">Activity & Notes</th>
                <th className="px-4 py-3.5 font-medium">Assigned To</th>
                <th className="px-4 py-3.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#22201D]">
              {schedule.map((slot) => (
                <tr key={slot.id} className="hover:bg-[#1B1A17] transition-colors">
                  <td className="px-4 py-4 align-top">
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={slot.completed}
                      aria-label={`Mark ${slot.activity} complete`}
                      onClick={() => handleToggleScheduleComplete(slot.id)}
                      className={`flex h-5 w-5 items-center justify-center rounded-xs border cursor-pointer ${
                        slot.completed
                          ? 'border-[#D5B477] bg-[#D5B477] text-[#121212]'
                          : 'border-[#44403B] bg-[#121212] text-transparent hover:border-[#D5B477]'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </td>
                  <td className="px-4 py-4 align-top font-mono text-xs text-[#D5B477] whitespace-nowrap tabular-nums">
                    <div>
                      {slot.startTime} – {slot.endTime}
                    </div>
                    <div className="text-[#77736D] mt-0.5">{slot.duration}</div>
                  </td>
                  <td className="px-4 py-4 align-top font-mono text-xs text-[#A9A39A] whitespace-nowrap">
                    {slot.phase}
                  </td>
                  <td className="px-4 py-4 align-top min-w-[240px]">
                    <div
                      className={`font-semibold ${
                        slot.completed ? 'line-through text-[#77736D]' : 'text-[#F4F0E8]'
                      }`}
                    >
                      {slot.activity}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#A9A39A]">
                      {slot.description}
                    </p>
                    {slot.dependencies.length > 0 && (
                      <p className="mt-1 font-mono text-[11px] text-[#77736D]">
                        Depends on: {slot.dependencies.join(' · ')}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-4 align-top text-xs text-[#D8D2C8] whitespace-nowrap">
                    {slot.assignedTo}
                  </td>
                  <td className="px-4 py-4 align-top text-right whitespace-nowrap">
                    <button
                      type="button"
                      aria-label={`Edit ${slot.activity}`}
                      onClick={() => openEditSchedule(slot)}
                      className="p-1.5 text-[#A9A39A] hover:text-[#D5B477] cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${slot.activity}`}
                      onClick={() => handleDeleteScheduleItem(slot.id)}
                      className="p-1.5 text-[#A9A39A] hover:text-red-400 cursor-pointer ml-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* D. Food Planner */}
      <section aria-labelledby="section-food">
        <div className="mb-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <Utensils className="h-5 w-5 text-[#D5B477]" />
              <h2 id="section-food" className="font-display text-2xl font-semibold text-[#F4F0E8]">
                {SECTION_TITLES.food[language]}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {DIETARY_OPTIONS.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={isUpdatingFood}
                  onClick={() => void handleChangeDietary(opt)}
                  className={`rounded-xs border px-3 py-1.5 text-xs transition-colors cursor-pointer disabled:opacity-50 ${
                    foodPlan.dietaryPreference === opt
                      ? 'border-[#D5B477] bg-[#D5B477] text-[#121212] font-semibold'
                      : 'border-[#262421] bg-[#161513] text-[#A9A39A] hover:text-[#F4F0E8]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
          <SectionExplanation
            text={SECTION_EXPLANATIONS.food}
            language={language}
            className="mt-2.5 border-b border-[#22201D] pb-4"
          />
        </div>

        {foodError && <p className="mb-3 text-xs text-red-400">{foodError}</p>}

        {isUpdatingFood && (
          <div className="mb-4 flex items-center gap-2 text-xs text-[#D5B477]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>Food Agent is recalculating quantities and costs for new preference...</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-px bg-[#262421] border border-[#262421] sm:grid-cols-3 mb-6">
          <div className="bg-[#161513] p-5">
            <span className="block text-xs text-[#77736D]">Scaled Guest Count</span>
            <span className="mt-1 block font-mono text-lg font-semibold text-[#F4F0E8] tabular-nums">
              {foodPlan.guestCount.toLocaleString('en-IN')} guests · {foodPlan.dietaryPreference}
            </span>
          </div>
          <div className="bg-[#161513] p-5">
            <span className="block text-xs text-[#77736D]">Est. Per-Person Cost</span>
            <span className="mt-1 block font-mono text-lg font-semibold text-[#D5B477] tabular-nums">
              ₹{foodPlan.perPersonEstimatedCost.toLocaleString('en-IN')} / guest
            </span>
          </div>
          <div className="bg-[#161513] p-5">
            <span className="block text-xs text-[#77736D]">Total Est. Catering Cost</span>
            <span className="mt-1 block font-mono text-lg font-semibold text-[#D5B477] tabular-nums">
              ₹{foodPlan.totalEstimatedFoodCost.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        <p className="mb-6 text-xs leading-relaxed text-[#A9A39A]">{foodPlan.rationale}</p>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {[
            { title: 'Starters', items: foodPlan.starters },
            { title: 'Main Course', items: foodPlan.mainCourse },
            { title: 'Desserts', items: foodPlan.desserts },
            { title: 'Beverages', items: foodPlan.beverages },
          ].map((course) => (
            <div key={course.title} className="border border-[#262421] bg-[#161513] p-5">
              <h3 className="font-display text-base font-semibold text-[#F4F0E8] border-b border-[#22201D] pb-3">
                {course.title}
              </h3>
              <ul className="mt-3 divide-y divide-[#22201D]">
                {course.items.map((dish, idx) => (
                  <li key={idx} className="py-3 first:pt-1 last:pb-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-sm font-medium text-[#F4F0E8]">{dish.name}</span>
                        <span className="ml-2 font-mono text-[11px] text-[#D5B477]">
                          · {dish.dietType}
                        </span>
                      </div>
                      <span className="font-mono text-xs text-[#D5B477] tabular-nums shrink-0">
                        Est. ₹{dish.estimatedCost.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-xs text-[#A9A39A]">
                      Quantity: {dish.quantityForGuests}
                    </p>
                    {dish.notes && <p className="mt-0.5 text-xs text-[#77736D]">{dish.notes}</p>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {foodPlan.dietaryNotes.length > 0 && (
          <div className="mt-4 border border-[#262421] bg-[#151412] p-4 text-xs text-[#A9A39A]">
            <strong className="text-[#F4F0E8] mr-2">Dietary Notes:</strong>
            {foodPlan.dietaryNotes.join(' · ')}
          </div>
        )}
      </section>

      {/* E. Venue & Logistics */}
      <section aria-labelledby="section-venue">
        <div className="mb-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-baseline">
            <div className="flex items-center gap-2.5">
              <MapPin className="h-5 w-5 text-[#D5B477]" />
              <h2 id="section-venue" className="font-display text-2xl font-semibold text-[#F4F0E8]">
                {SECTION_TITLES.venue[language]}
              </h2>
            </div>
            <span className="font-mono text-xs text-[#D5B477] tabular-nums">
              Est. Venue Allocation: ₹{venuePlan.estimatedVenueCost.toLocaleString('en-IN')}
            </span>
          </div>
          <SectionExplanation
            text={SECTION_EXPLANATIONS.venue}
            language={language}
            className="mt-2.5 border-b border-[#22201D] pb-4"
          />
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="border border-[#262421] bg-[#161513] p-6 lg:col-span-5 space-y-4">
            <div>
              <span className="font-mono text-xs uppercase text-[#D5B477]">
                Recommended Venue Format
              </span>
              <h3 className="mt-1 font-display text-lg font-semibold text-[#F4F0E8]">
                {venuePlan.venueTypeRecommended}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#A9A39A]">
                {venuePlan.venueRationale}
              </p>
            </div>

            <div className="border-t border-[#22201D] pt-3 space-y-2.5 text-xs">
              <div>
                <strong className="text-[#F4F0E8]">Capacity:</strong>{' '}
                <span className="text-[#A9A39A]">{venuePlan.capacityRequirements}</span>
              </div>
              <div>
                <strong className="text-[#F4F0E8]">Seating Layout:</strong>{' '}
                <span className="text-[#A9A39A]">{venuePlan.seatingArrangement}</span>
              </div>
              <div>
                <strong className="text-[#F4F0E8]">Transport Plan:</strong>{' '}
                <span className="text-[#A9A39A]">{venuePlan.transportPlan}</span>
              </div>
            </div>

            {venuePlan.alternativesIfConstrained.length > 0 && (
              <div className="border-t border-[#22201D] pt-3 text-xs">
                <strong className="text-[#D5B477] block mb-1">Fallback Alternatives:</strong>
                <ul className="space-y-1 text-[#A9A39A]">
                  {venuePlan.alternativesIfConstrained.map((alt, idx) => (
                    <li key={idx}>· {alt}</li>
                  ))}
                </ul>
              </div>
            )}

            <p className="border-t border-[#22201D] pt-3 text-[11px] text-[#77736D]">
              {venuePlan.disclaimer}
            </p>
          </div>

          <div className="overflow-x-auto border border-[#262421] bg-[#161513] lg:col-span-7">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#262421] text-xs uppercase tracking-wider text-[#77736D]">
                  <th className="px-5 py-3.5 font-medium">Equipment / Resource</th>
                  <th className="px-5 py-3.5 font-medium whitespace-nowrap">Quantity</th>
                  <th className="px-5 py-3.5 font-medium">Purpose</th>
                  <th className="px-5 py-3.5 font-medium text-right whitespace-nowrap">
                    Est. Cost
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#22201D]">
                {venuePlan.equipmentList.map((eq, idx) => (
                  <tr key={idx} className="hover:bg-[#1B1A17] transition-colors">
                    <td className="px-5 py-3.5 font-medium text-[#F4F0E8]">{eq.name}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-[#A9A39A] whitespace-nowrap tabular-nums">
                      {eq.quantity}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-[#A9A39A]">{eq.purpose}</td>
                    <td className="px-5 py-3.5 text-right font-mono text-xs text-[#D5B477] whitespace-nowrap tabular-nums">
                      ₹{eq.estimatedCost.toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* F. Task Manager */}
      <section aria-labelledby="section-tasks">
        <div className="mb-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 id="section-tasks" className="font-display text-2xl font-semibold text-[#F4F0E8]">
                {SECTION_TITLES.tasks[language]}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 font-mono text-xs text-[#A9A39A] tabular-nums">
                <span>
                  {completedTaskCount} of {tasks.length} tasks completed ({taskProgressPct}%)
                </span>
                {overdueTaskCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-red-400">{overdueTaskCount} overdue</span>
                  </>
                )}
              </div>
              <div className="mt-2 h-1.5 w-64 max-w-full bg-[#24221F]">
                <div
                  className="h-1.5 bg-[#D5B477] transition-all"
                  style={{ width: `${taskProgressPct}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 self-start">
              <div
                role="group"
                aria-label="Filter tasks"
                className="flex items-center gap-1 rounded-sm border border-[#262421] bg-[#161513] p-1"
              >
                {(['All', 'High', 'Medium', 'Low', 'Overdue'] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setTaskFilter(level)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      taskFilter === level
                        ? 'bg-[#D5B477] text-[#121212]'
                        : 'text-[#A9A39A] hover:text-[#F4F0E8]'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowAddTask((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-sm border border-[#D5B477] bg-[#1A1815] px-3.5 py-2 text-xs font-semibold text-[#D5B477] hover:bg-[#D5B477] hover:text-[#121212] transition-colors cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Task</span>
              </button>
            </div>
          </div>
          <SectionExplanation
            text={SECTION_EXPLANATIONS.tasks}
            language={language}
            className="mt-3 border-b border-[#22201D] pb-4"
          />
        </div>

        {taskError && <p className="mb-3 text-xs text-red-400">{taskError}</p>}

        {showAddTask && (
          <form
            onSubmit={handleAddTask}
            className="mb-5 rounded-sm border border-[#2E2B27] bg-[#161513] p-5 space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#A9A39A] mb-1">Task Title *</label>
                <input
                  type="text"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  placeholder="e.g., Confirm backup mic batteries"
                  className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-2 text-xs text-[#F4F0E8]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A9A39A] mb-1">Assigned To</label>
                <input
                  type="text"
                  value={newTaskOwner}
                  onChange={(e) => setNewTaskOwner(e.target.value)}
                  className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-2 text-xs text-[#F4F0E8]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A9A39A] mb-1">Deadline</label>
                <input
                  type="date"
                  value={newTaskDeadline}
                  onChange={(e) => setNewTaskDeadline(e.target.value)}
                  className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-2 text-xs text-[#F4F0E8] tabular-nums"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs text-[#A9A39A] mb-1">Priority</label>
                <select
                  value={newTaskPriority}
                  onChange={(e) =>
                    setNewTaskPriority(e.target.value as EventTaskItem['priority'])
                  }
                  className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-2 text-xs text-[#F4F0E8]"
                >
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A9A39A] mb-1">Est. Cost (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={newTaskCost}
                  onChange={(e) => setNewTaskCost(e.target.value)}
                  className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-2 text-xs text-[#F4F0E8] tabular-nums"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs text-[#A9A39A] mb-1">Notes</label>
                <input
                  type="text"
                  value={newTaskDesc}
                  onChange={(e) => setNewTaskDesc(e.target.value)}
                  placeholder="Instructions for assignee..."
                  className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-2 text-xs text-[#F4F0E8]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddTask(false)}
                className="px-3 py-1.5 text-xs text-[#77736D] hover:text-[#F4F0E8] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSavingTasks}
                className="rounded-sm bg-[#D5B477] px-4 py-1.5 text-xs font-semibold text-[#121212] hover:bg-[#E2C58E] cursor-pointer disabled:opacity-50"
              >
                {isSavingTasks ? 'Saving...' : 'Create Task'}
              </button>
            </div>
          </form>
        )}

        <div className="divide-y divide-[#22201D] border border-[#262421] bg-[#161513]">
          {filteredTasks.length === 0 ? (
            <div className="px-5 py-8 text-center text-xs text-[#77736D]">
              No tasks match this filter.
            </div>
          ) : (
            filteredTasks.map((task) => {
              const checked = task.status === 'Completed';
              return (
                <div
                  key={task.id}
                  onClick={() => handleToggleTaskDone(task.id)}
                  className="flex cursor-pointer items-start gap-4 px-5 py-4 hover:bg-[#1B1A17] transition-colors"
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    aria-label={`Mark "${task.title}" as ${checked ? 'incomplete' : 'complete'}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleTaskDone(task.id);
                    }}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-xs border transition-colors cursor-pointer ${
                      checked
                        ? 'border-[#D5B477] bg-[#D5B477] text-[#121212]'
                        : 'border-[#44403B] bg-[#121212] text-transparent hover:border-[#D5B477]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`text-sm font-medium ${
                          checked ? 'line-through text-[#77736D]' : 'text-[#F4F0E8]'
                        }`}
                      >
                        {task.title}
                      </span>
                      <div className="flex flex-wrap items-center gap-3 font-mono text-xs tabular-nums">
                        {task.isOverdue && (
                          <span className="inline-flex items-center gap-1 text-red-400 font-semibold">
                            <Clock className="h-3 w-3" />
                            <span>OVERDUE</span>
                          </span>
                        )}
                        <span className="text-[#A9A39A]">Due {task.deadline}</span>
                        <span className="text-[#77736D]">·</span>
                        <span className="text-[#D8D2C8]">{task.assignedTo}</span>
                        <span className="text-[#77736D]">·</span>
                        <span
                          className={
                            task.priority === 'High'
                              ? 'text-amber-300'
                              : task.priority === 'Medium'
                                ? 'text-[#D5B477]'
                                : 'text-[#77736D]'
                          }
                        >
                          {task.priority}
                        </span>
                        <span className="text-[#77736D]">·</span>
                        <span className="text-[#A9A39A]">
                          Est. ₹{task.estimatedCost.toLocaleString('en-IN')}
                        </span>
                        <button
                          type="button"
                          aria-label={`Delete ${task.title}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteTask(task.id);
                          }}
                          className="text-[#77736D] hover:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#A9A39A]">
                      {task.description}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* G. Risk & Backup Plan + Final Validation & AI Audit */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <section aria-labelledby="section-risks" className="lg:col-span-6">
          <div className="mb-6">
            <h2 id="section-risks" className="font-display text-2xl font-semibold text-[#F4F0E8]">
              {SECTION_TITLES.risks[language]}
            </h2>
            <SectionExplanation
              text={SECTION_EXPLANATIONS.risks}
              language={language}
              className="mt-2.5 border-b border-[#22201D] pb-4"
            />
          </div>

          <div className="divide-y divide-[#22201D] border border-[#262421] bg-[#161513]">
            {risks.map((item) => (
              <div key={item.id} className="p-5 space-y-2">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <span className="font-mono text-[11px] uppercase text-[#D5B477]">
                      {item.category}
                    </span>
                    <p className="mt-0.5 text-sm font-semibold text-[#F4F0E8]">{item.risk}</p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 font-mono text-xs shrink-0 ${
                      item.severity === 'High'
                        ? 'text-red-400'
                        : item.severity === 'Medium'
                          ? 'text-amber-300'
                          : 'text-[#A9A39A]'
                    }`}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>{item.severity}</span>
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-[#D8D2C8]">
                  <strong className="text-[#F4F0E8]">Backup Arrangement:</strong>{' '}
                  {item.backupArrangement}
                </p>
                <p className="text-xs leading-relaxed text-[#A9A39A]">
                  <strong className="text-[#D5B477]">Contingency Reserve Note:</strong>{' '}
                  {item.contingencyNote}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="section-audit" className="lg:col-span-6">
          <div className="mb-6">
            <h2 id="section-audit" className="font-display text-2xl font-semibold text-[#F4F0E8]">
              {SECTION_TITLES.audit[language]}
            </h2>
            <SectionExplanation
              text={SECTION_EXPLANATIONS.audit}
              language={language}
              className="mt-2.5 border-b border-[#22201D] pb-4"
            />
          </div>

          <div className="border border-[#262421] bg-[#161513] p-6 space-y-6">
            <div
              className={`flex items-start gap-3 border p-4 rounded-xs ${
                session.finalAuditOutcome === 'APPROVED'
                  ? 'border-emerald-500/30 bg-emerald-950/20'
                  : 'border-amber-500/40 bg-amber-950/20'
              }`}
            >
              {session.finalAuditOutcome === 'APPROVED' ? (
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
              ) : (
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
              )}
              <div>
                <p
                  className={`text-sm font-semibold ${
                    session.finalAuditOutcome === 'APPROVED'
                      ? 'text-emerald-300'
                      : 'text-amber-200'
                  }`}
                >
                  {session.finalAuditOutcome === 'APPROVED'
                    ? 'Final Validation: Passed Cross-Agent Audit'
                    : 'Final Validation: Review Remaining Advisories'}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#D8D2C8]">
                  {validationReport.validationSummary}
                </p>
              </div>
            </div>

            {/* Deterministic Validation Checks */}
            <div>
              <h3 className="font-mono text-xs uppercase tracking-wider text-[#D5B477] mb-3">
                Automated Verification Checks
              </h3>
              <ul className="space-y-2.5">
                {validationReport.checks.map((chk, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs">
                    {chk.passed ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                    ) : (
                      <XCircle className="h-4 w-4 shrink-0 text-amber-300 mt-0.5" />
                    )}
                    <div>
                      <span className="font-medium text-[#F4F0E8]">{chk.name}:</span>{' '}
                      <span className="text-[#A9A39A]">{chk.details}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Correction Cycles */}
            <div className="border-t border-[#262421] pt-4">
              <h3 className="font-mono text-xs uppercase tracking-wider text-[#D5B477] mb-3">
                Cross-Agent Correction Loops ({session.correctionHistory.length})
              </h3>
              {session.correctionHistory.length === 0 ? (
                <p className="text-xs text-[#A9A39A]">
                  Zero repair loops needed — all specialist outputs aligned on the first pass.
                </p>
              ) : (
                <div className="space-y-3">
                  {session.correctionHistory.map((rec) => (
                    <div key={rec.cycle} className="border-t border-[#22201D] pt-2.5 text-xs">
                      <p className="font-mono text-[#F4F0E8]">
                        Cycle {rec.cycle} · Repaired {rec.targetAgents.join(', ')}
                      </p>
                      <ul className="mt-1.5 space-y-1 text-[#A9A39A]">
                        {rec.problemsFound.map((p, idx) => (
                          <li key={idx}>
                            <span className="text-[#D5B477]">{p.title}:</span> {p.explanation}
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
      </div>
    </div>
  );
};
