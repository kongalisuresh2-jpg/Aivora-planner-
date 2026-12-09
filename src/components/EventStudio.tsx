import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, History, Loader2, Sparkles, Wand2 } from 'lucide-react';
import type {
  BriefAnalysisResult,
  DietaryPreference,
  EventCategory,
  EventInput,
  ExplanationLanguage,
  UserRole,
} from '../types/aivora';
import {
  LANGUAGE_LABELS,
  ROLE_OPTIONS,
  SECTION_EXPLANATIONS,
  SECTION_TITLES,
} from '../utils/i18n';
import { SectionExplanation } from './SectionExplanation';

const CATEGORIES: EventCategory[] = [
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

const DIETARY_OPTIONS: DietaryPreference[] = [
  'Both (Veg & Non-Veg)',
  'Vegetarian',
  'Non-Vegetarian',
  'Vegan / Custom',
];

export function getDefaultFutureDate(daysAhead = 30): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDemoEventInput(): EventInput {
  return {
    eventName: 'Aivora Innovation Summit',
    category: 'College Conference',
    userRole: 'Event Organizer',
    date: getDefaultFutureDate(30),
    location: 'Hyderabad',
    attendees: 200,
    budget: 150000,
    dietaryPreference: 'Both (Veg & Non-Veg)',
    specialRequirements:
      'Main auditorium keynote stage with AV & wireless mics, two afternoon workshop tracks, lunch and evening refreshments for 200 attendees, and 10 student prototype showcase tables.',
    naturalLanguageBrief:
      'Organize Aivora Innovation Summit, a college conference in Hyderabad for 200 students with ₹1,50,000 budget, veg and non-veg lunch, keynote stage, and 2 workshop tracks.',
  };
}

interface SavedEventSummary {
  sessionId: string;
  eventName: string;
  category: string;
  date: string;
  location: string;
  attendees: number;
  budget: number;
  status: string;
}

interface EventStudioProps {
  language: ExplanationLanguage;
  onChangeLanguage: (lang: ExplanationLanguage) => void;
  initialInput?: EventInput | null;
  isSubmitting: boolean;
  serverError: string | null;
  onSubmit: (input: EventInput) => Promise<void>;
  onOpenSavedSession: (sessionId: string) => void;
}

interface FieldErrors {
  eventName?: string;
  date?: string;
  location?: string;
  attendees?: string;
  budget?: string;
}

export const EventStudio: React.FC<EventStudioProps> = ({
  language,
  onChangeLanguage,
  initialInput,
  isSubmitting,
  serverError,
  onSubmit,
  onOpenSavedSession,
}) => {
  const [naturalLanguageBrief, setNaturalLanguageBrief] = useState(
    initialInput?.naturalLanguageBrief ?? ''
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<BriefAnalysisResult | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [followUpValues, setFollowUpValues] = useState<Record<number, string>>({});

  const [eventName, setEventName] = useState(initialInput?.eventName ?? '');
  const [category, setCategory] = useState<EventCategory>(
    initialInput?.category ?? 'Conference'
  );
  const [userRole, setUserRole] = useState<UserRole>(
    initialInput?.userRole ?? 'Event Organizer'
  );
  const [dietaryPreference, setDietaryPreference] = useState<DietaryPreference>(
    initialInput?.dietaryPreference ?? 'Both (Veg & Non-Veg)'
  );
  const [date, setDate] = useState(initialInput?.date ?? getDefaultFutureDate(30));
  const [location, setLocation] = useState(initialInput?.location ?? '');
  const [attendees, setAttendees] = useState(
    initialInput?.attendees ? String(initialInput.attendees) : ''
  );
  const [budget, setBudget] = useState(
    initialInput?.budget ? String(initialInput.budget) : ''
  );
  const [specialRequirements, setSpecialRequirements] = useState(
    initialInput?.specialRequirements ?? ''
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [savedEvents, setSavedEvents] = useState<SavedEventSummary[]>([]);

  useEffect(() => {
    fetch('/api/sessions')
      .then((r) => r.json())
      .then((data: { sessions?: SavedEventSummary[] }) => {
        if (Array.isArray(data.sessions)) {
          setSavedEvents(data.sessions.slice(0, 5));
        }
      })
      .catch(() => {});
  }, []);

  const selectedRoleInfo = ROLE_OPTIONS.find((r) => r.value === userRole) ?? ROLE_OPTIONS[0];

  const handleAnalyzeBrief = async () => {
    if (naturalLanguageBrief.trim().length < 10) {
      setAnalysisError('Please describe your event in at least 10 characters first.');
      return;
    }
    setIsAnalyzing(true);
    setAnalysisError(null);
    try {
      const res = await fetch('/api/analyze-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brief: naturalLanguageBrief }),
      });
      const data = (await res.json()) as {
        analysis?: BriefAnalysisResult;
        error?: string;
      };
      if (!res.ok || !data.analysis) {
        throw new Error(data.error || 'Could not analyze event description.');
      }
      const { extracted } = data.analysis;
      if (extracted.eventName) setEventName(extracted.eventName);
      if (extracted.category) setCategory(extracted.category);
      if (extracted.date) setDate(extracted.date);
      if (extracted.location) setLocation(extracted.location);
      if (extracted.attendees) setAttendees(String(extracted.attendees));
      if (extracted.budget) setBudget(String(extracted.budget));
      if (extracted.dietaryPreference) setDietaryPreference(extracted.dietaryPreference);
      if (extracted.specialRequirements) setSpecialRequirements(extracted.specialRequirements);
      setAnalysisResult(data.analysis);
      setFollowUpValues({});
      setErrors({});
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Failed to analyze brief.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLoadDemo = () => {
    const demo = getDemoEventInput();
    setNaturalLanguageBrief(demo.naturalLanguageBrief ?? '');
    setEventName(demo.eventName);
    setCategory(demo.category);
    setUserRole(demo.userRole);
    setDietaryPreference(demo.dietaryPreference);
    setDate(demo.date);
    setLocation(demo.location);
    setAttendees(String(demo.attendees));
    setBudget(String(demo.budget));
    setSpecialRequirements(demo.specialRequirements);
    setAnalysisResult(null);
    setErrors({});
  };

  const validate = (): EventInput | null => {
    const nextErrors: FieldErrors = {};
    const trimmedName = eventName.trim();
    const trimmedLocation = location.trim();
    const numAttendees = Number(attendees);
    const numBudget = Number(budget);

    if (trimmedName.length < 3) {
      nextErrors.eventName = 'Enter an event name (at least 3 characters).';
    }
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      nextErrors.date = 'Select a valid event date.';
    } else {
      const chosen = new Date(`${date}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (Number.isNaN(chosen.getTime()) || chosen < today) {
        nextErrors.date = 'Event date must be today or a future date.';
      }
    }
    if (trimmedLocation.length < 2) {
      nextErrors.location = 'Enter the city or venue area.';
    }
    if (!Number.isFinite(numAttendees) || numAttendees < 1 || numAttendees > 100000) {
      nextErrors.attendees = 'Enter a valid attendee count (1 to 100,000).';
    }
    if (!Number.isFinite(numBudget) || numBudget < 1000) {
      nextErrors.budget = 'Enter a realistic total budget of at least ₹1,000.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return null;
    }

    const followUpAnswers = analysisResult?.followUpQuestions
      .map((q, idx) => ({
        question: q,
        answer: (followUpValues[idx] || '').trim(),
      }))
      .filter((item) => item.answer.length > 0);

    return {
      eventName: trimmedName,
      category,
      userRole,
      date,
      location: trimmedLocation,
      attendees: Math.round(numAttendees),
      budget: Math.round(numBudget),
      dietaryPreference,
      specialRequirements: specialRequirements.trim(),
      naturalLanguageBrief: naturalLanguageBrief.trim() || undefined,
      followUpAnswers: followUpAnswers && followUpAnswers.length > 0 ? followUpAnswers : undefined,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const validated = validate();
    if (!validated) return;
    await onSubmit(validated);
  };

  const formattedBudgetHint =
    Number(budget) >= 1000
      ? `₹${Number(budget).toLocaleString('en-IN')}`
      : 'Enter numeric amount in INR';

  return (
    <section className="mx-auto max-w-[1000px] px-6 py-12 sm:py-16">
      <div className="flex flex-col justify-between gap-6 border-b border-[#262421] pb-8 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="font-mono text-xs tracking-widest text-[#D5B477] uppercase">
            Event Creation Studio
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F0E8]">
            {SECTION_TITLES.studio[language]}
          </h1>
          <SectionExplanation
            text={SECTION_EXPLANATIONS.studio}
            language={language}
            className="mt-3"
          />
        </div>

        <button
          type="button"
          onClick={handleLoadDemo}
          disabled={isSubmitting}
          className="inline-flex items-center gap-2 rounded-sm border border-[#3B3731] bg-[#181715] px-4 py-2.5 text-xs font-medium text-[#D5B477] hover:border-[#D5B477] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Load Summit Demo</span>
        </button>
      </div>

      {/* Persisted Recent Plans */}
      {savedEvents.length > 0 && (
        <div className="mt-6 border border-[#262421] bg-[#151412] p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-[#D5B477] mb-3">
            <History className="h-3.5 w-3.5" />
            <span>Saved Event Plans ({savedEvents.length})</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {savedEvents.map((item) => (
              <button
                key={item.sessionId}
                type="button"
                onClick={() => onOpenSavedSession(item.sessionId)}
                className="rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-1.5 text-xs text-[#D8D2C8] hover:border-[#D5B477] hover:text-[#F4F0E8] transition-colors cursor-pointer text-left"
              >
                <span className="font-medium">{item.eventName}</span>
                <span className="text-[#77736D] ml-2 tabular-nums">
                  {item.date} · ₹{item.budget.toLocaleString('en-IN')}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Natural Language Brief + Master Agent Analyzer */}
      <div className="mt-8 rounded-sm border border-[#2E2B27] bg-[#161513] p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#F4F0E8]">
              Describe Your Event in Natural Language
            </h2>
            <p className="mt-1 text-xs text-[#A9A39A]">
              Master Agent will auto-fill details, detect missing info, and suggest follow-up questions.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAnalyzeBrief}
            disabled={isAnalyzing}
            className="inline-flex items-center gap-2 rounded-sm border border-[#D5B477] bg-[#1D1B17] px-4 py-2 text-xs font-semibold text-[#D5B477] hover:bg-[#D5B477] hover:text-[#121212] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            {isAnalyzing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Wand2 className="h-3.5 w-3.5" />
            )}
            <span>{isAnalyzing ? 'Analyzing Brief...' : 'Analyze with Master Agent'}</span>
          </button>
        </div>

        <textarea
          rows={3}
          value={naturalLanguageBrief}
          onChange={(e) => setNaturalLanguageBrief(e.target.value)}
          placeholder='Example: "Plan a 50th wedding anniversary family dinner in Hyderabad for 80 guests on January 25 with ₹1,20,000 budget, vegetarian food, live instrumental music, and photography."'
          className="mt-4 w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-4 py-3 text-sm leading-relaxed text-[#F4F0E8] placeholder-[#615D57] focus:border-[#D5B477] focus:outline-none"
        />

        {analysisError && (
          <p className="mt-2 text-xs text-red-400">{analysisError}</p>
        )}

        {analysisResult && (
          <div className="mt-5 border-t border-[#262421] pt-4 space-y-4">
            <p className="text-xs text-[#D8D2C8]">{analysisResult.masterSummary}</p>

            {analysisResult.missingInformation.length > 0 && (
              <div className="text-xs text-amber-200">
                <strong className="text-[#F4F0E8]">Missing Information Detected:</strong>{' '}
                {analysisResult.missingInformation.join(' · ')}
              </div>
            )}

            {analysisResult.followUpQuestions.length > 0 && (
              <div className="space-y-3">
                <p className="font-mono text-xs uppercase tracking-wider text-[#D5B477]">
                  Optional Follow-Up Questions from Master Agent
                </p>
                {analysisResult.followUpQuestions.map((q, idx) => (
                  <div key={idx}>
                    <label className="block text-xs text-[#D8D2C8] mb-1">{q}</label>
                    <input
                      type="text"
                      value={followUpValues[idx] ?? ''}
                      onChange={(e) =>
                        setFollowUpValues((prev) => ({ ...prev, [idx]: e.target.value }))
                      }
                      placeholder="Your answer (optional)..."
                      className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3 py-2 text-xs text-[#F4F0E8] placeholder-[#615D57] focus:border-[#D5B477] focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {serverError && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 rounded-sm border border-red-500/40 bg-red-950/30 p-4 text-sm text-red-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
          <span>{serverError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-7">
        {/* Row 1: Event Name + Category */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-12">
          <div className="sm:col-span-7">
            <label
              htmlFor="eventName"
              className="block text-xs font-medium uppercase tracking-wider text-[#A9A39A] mb-2"
            >
              Event Name *
            </label>
            <input
              id="eventName"
              type="text"
              value={eventName}
              onChange={(e) => setEventName(e.target.value)}
              placeholder="e.g., Aivora Innovation Summit"
              className="w-full rounded-sm border border-[#2E2B27] bg-[#171614] px-4 py-3 text-sm text-[#F4F0E8] placeholder-[#615D57] focus:border-[#D5B477] focus:outline-none"
            />
            {errors.eventName && (
              <p className="mt-1.5 text-xs text-red-400">{errors.eventName}</p>
            )}
          </div>

          <div className="sm:col-span-5">
            <label
              htmlFor="category"
              className="block text-xs font-medium uppercase tracking-wider text-[#A9A39A] mb-2"
            >
              Event Category *
            </label>
            <select
              id="category"
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
              className="w-full rounded-sm border border-[#2E2B27] bg-[#171614] px-4 py-3 text-sm text-[#F4F0E8] focus:border-[#D5B477] focus:outline-none"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="bg-[#171614] text-[#F4F0E8]">
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Row 2: Your Role + Display Language + Dietary Preference */}
        <div className="rounded-sm border border-[#262421] bg-[#161513] p-5 space-y-4">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div>
              <label
                htmlFor="userRole"
                className="block text-xs font-medium uppercase tracking-wider text-[#D5B477] mb-2"
              >
                Your Role *
              </label>
              <select
                id="userRole"
                value={userRole}
                onChange={(e) => setUserRole(e.target.value as UserRole)}
                className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3.5 py-2.5 text-sm text-[#F4F0E8] focus:border-[#D5B477] focus:outline-none"
              >
                {ROLE_OPTIONS.map((roleOpt) => (
                  <option
                    key={roleOpt.value}
                    value={roleOpt.value}
                    className="bg-[#121212] text-[#F4F0E8]"
                  >
                    {roleOpt.label[language]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="displayLanguage"
                className="block text-xs font-medium uppercase tracking-wider text-[#D5B477] mb-2"
              >
                Display Language *
              </label>
              <select
                id="displayLanguage"
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value as ExplanationLanguage)}
                className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3.5 py-2.5 text-sm text-[#F4F0E8] focus:border-[#D5B477] focus:outline-none"
              >
                {LANGUAGE_LABELS.map((item) => (
                  <option
                    key={item.id}
                    value={item.id}
                    className="bg-[#121212] text-[#F4F0E8]"
                  >
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="dietaryPreference"
                className="block text-xs font-medium uppercase tracking-wider text-[#A9A39A] mb-2"
              >
                Food Preference *
              </label>
              <select
                id="dietaryPreference"
                value={dietaryPreference}
                onChange={(e) => setDietaryPreference(e.target.value as DietaryPreference)}
                className="w-full rounded-sm border border-[#2E2B27] bg-[#121212] px-3.5 py-2.5 text-sm text-[#F4F0E8] focus:border-[#D5B477] focus:outline-none"
              >
                {DIETARY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt} className="bg-[#121212] text-[#F4F0E8]">
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="border-t border-[#22201D] pt-3 text-xs leading-relaxed text-[#A9A39A]">
            <span className="font-medium text-[#F4F0E8] mr-1.5">
              {selectedRoleInfo.label[language]}:
            </span>
            {selectedRoleInfo.hint[language]}
          </p>
        </div>

        {/* Row 3: Date + Location */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label
              htmlFor="eventDate"
              className="block text-xs font-medium uppercase tracking-wider text-[#A9A39A] mb-2"
            >
              Event Date *
            </label>
            <input
              id="eventDate"
              type="date"
              min={getDefaultFutureDate(0)}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-sm border border-[#2E2B27] bg-[#171614] px-4 py-3 text-sm text-[#F4F0E8] tabular-nums focus:border-[#D5B477] focus:outline-none"
            />
            {errors.date && <p className="mt-1.5 text-xs text-red-400">{errors.date}</p>}
          </div>

          <div>
            <label
              htmlFor="location"
              className="block text-xs font-medium uppercase tracking-wider text-[#A9A39A] mb-2"
            >
              Event Location *
            </label>
            <input
              id="location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Hyderabad"
              className="w-full rounded-sm border border-[#2E2B27] bg-[#171614] px-4 py-3 text-sm text-[#F4F0E8] placeholder-[#615D57] focus:border-[#D5B477] focus:outline-none"
            />
            {errors.location && (
              <p className="mt-1.5 text-xs text-red-400">{errors.location}</p>
            )}
          </div>
        </div>

        {/* Row 4: Expected Attendees + Total Budget */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label
              htmlFor="attendees"
              className="block text-xs font-medium uppercase tracking-wider text-[#A9A39A] mb-2"
            >
              Expected Attendees *
            </label>
            <input
              id="attendees"
              type="number"
              min={1}
              max={100000}
              value={attendees}
              onChange={(e) => setAttendees(e.target.value)}
              placeholder="e.g., 200"
              className="w-full rounded-sm border border-[#2E2B27] bg-[#171614] px-4 py-3 text-sm text-[#F4F0E8] placeholder-[#615D57] tabular-nums focus:border-[#D5B477] focus:outline-none"
            />
            {errors.attendees && (
              <p className="mt-1.5 text-xs text-red-400">{errors.attendees}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="budget"
                className="block text-xs font-medium uppercase tracking-wider text-[#A9A39A]"
              >
                Total Budget (₹ INR) *
              </label>
              <span className="font-mono text-xs text-[#D5B477] tabular-nums">
                {formattedBudgetHint}
              </span>
            </div>
            <input
              id="budget"
              type="number"
              min={1000}
              step={500}
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="e.g., 150000"
              className="w-full rounded-sm border border-[#2E2B27] bg-[#171614] px-4 py-3 text-sm text-[#F4F0E8] placeholder-[#615D57] tabular-nums focus:border-[#D5B477] focus:outline-none"
            />
            {errors.budget && <p className="mt-1.5 text-xs text-red-400">{errors.budget}</p>}
          </div>
        </div>

        {/* Row 5: Special Requirements */}
        <div>
          <label
            htmlFor="specialRequirements"
            className="block text-xs font-medium uppercase tracking-wider text-[#A9A39A] mb-2"
          >
            Special Requirements & Dietary Notes
          </label>
          <textarea
            id="specialRequirements"
            rows={3}
            value={specialRequirements}
            onChange={(e) => setSpecialRequirements(e.target.value)}
            placeholder="Stage/AV needs, allergies or Jain/vegan notes, accessibility, transport, or theme ideas..."
            className="w-full rounded-sm border border-[#2E2B27] bg-[#171614] px-4 py-3 text-sm leading-relaxed text-[#F4F0E8] placeholder-[#615D57] focus:border-[#D5B477] focus:outline-none"
          />
        </div>

        <div className="flex flex-col items-start justify-between gap-4 border-t border-[#262421] pt-7 sm:flex-row sm:items-center">
          <p className="text-xs text-[#77736D]">
            All prices are planning estimates. Never treated as confirmed vendor contracts.
          </p>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex items-center gap-2.5 rounded-sm bg-[#D5B477] px-7 py-3.5 text-sm font-semibold text-[#121212] hover:bg-[#E2C58E] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <span>{isSubmitting ? 'Initializing Agents...' : 'Generate Event Plan'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </form>
    </section>
  );
};
