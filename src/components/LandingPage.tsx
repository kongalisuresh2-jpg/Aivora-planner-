import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Compass, Layers, ShieldAlert } from 'lucide-react';
import type { ExplanationLanguage } from '../types/aivora';
import { SECTION_EXPLANATIONS, SECTION_TITLES } from '../utils/i18n';
import { AivoraLogo } from './AivoraLogo';
import { SectionExplanation } from './SectionExplanation';
import { ThreeAgentIllustration } from './ThreeAgentIllustration';

interface LandingPageProps {
  language: ExplanationLanguage;
  onStartPlanning: () => void;
  onLoadDemo: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  language,
  onStartPlanning,
  onLoadDemo,
}) => {
  const [imageError, setImageError] = useState(false);

  return (
    <div className="bg-[#121212] text-[#F4F0E8]">
      {/* Hero Section */}
      <section className="mx-auto max-w-[1280px] px-6 pt-16 pb-20 lg:pt-24 lg:pb-28">
        <div className="grid grid-cols-1 items-stretch gap-12 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6">
            <p className="font-mono text-xs tracking-widest text-[#D5B477] uppercase mb-5">
              AIVORA · Multi-Agent Event Architecture
            </p>
            <h1
              className="font-display font-semibold tracking-tight text-[#F4F0E8] text-balance"
              style={{ fontSize: 'clamp(2.5rem, 4.4vw, 4.25rem)', lineHeight: 1.06 }}
            >
              Intelligence Behind Every Event.
            </h1>
            <p className="mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-[#A9A39A]">
              Meet your AI planning team. From strategy to execution, Aivora transforms your
              event idea into an actionable plan.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-6">
              <button
                type="button"
                onClick={onStartPlanning}
                className="inline-flex items-center gap-2.5 rounded-sm bg-[#D5B477] px-7 py-3.5 text-sm font-semibold text-[#121212] hover:bg-[#E2C58E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F0E8]"
              >
                <span>Create an Event</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onLoadDemo}
                className="inline-flex items-center gap-2 text-sm font-medium text-[#F4F0E8] underline decoration-[#77736D] underline-offset-4 hover:text-[#D5B477] hover:decoration-[#D5B477] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Try Aivora Summit Demo
              </button>
            </div>

            <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#262421] pt-6 text-xs text-[#77736D]">
              <span>Structured Strategy</span>
              <span aria-hidden="true">·</span>
              <span>Budget-Capped Execution</span>
              <span aria-hidden="true">·</span>
              <span>Independent Plan Audit</span>
            </div>
          </div>

          <div className="flex items-center lg:col-span-6">
            <ThreeAgentIllustration />
          </div>
        </div>
      </section>

      {/* Architectural Showcase & Platform Explanation */}
      <section className="border-y border-[#24221F] bg-[#161513]">
        <div className="mx-auto max-w-[1280px] px-6 py-20">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="relative h-full min-h-[260px] overflow-hidden rounded-sm border border-[#2A2825] bg-[#121212]">
                {!imageError ? (
                  <img
                    src="/src/assets/images/obsidian_summit_venue_1796789216553.jpg"
                    alt="Minimalist obsidian and champagne gold conference auditorium"
                    referrerPolicy="no-referrer"
                    onError={() => setImageError(true)}
                    className="h-full w-full object-cover opacity-90"
                  />
                ) : (
                  <div className="flex h-full min-h-[260px] flex-col items-center justify-center bg-[#181715] p-8 text-center">
                    <Compass className="h-8 w-8 text-[#D5B477] mb-3" />
                    <p className="font-display text-lg text-[#F4F0E8]">
                      Executive Event Architecture
                    </p>
                  </div>
                )}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121212]/90 via-[#121212]/25 to-transparent" />
                <div className="absolute bottom-6 left-6 right-6">
                  <p className="font-mono text-xs text-[#D5B477]">
                    UNIFIED MULTI-AGENT WORKFLOW
                  </p>
                  <p className="mt-1 font-display text-xl text-[#F4F0E8]">
                    One natural-language brief. Coordinated specialists. Zero blind spots.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-center lg:col-span-5">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F4F0E8] text-balance">
                Why coordinated specialized agents outperform a single prompt.
              </h2>
              <p className="mt-5 text-base leading-relaxed text-[#A9A39A]">
                Generic chatbots generate optimistic checklists with broken math and overlapping
                schedules. AIVORA pairs a central Master Agent with six domain specialists,
                deterministic JavaScript budget calculations, and an independent quality auditor.
              </p>
              <div className="mt-8 space-y-4 border-t border-[#262421] pt-6 text-sm text-[#D8D2C8]">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D5B477]" />
                  <span>Role-aware plans for Organizers, Students, College Management & Sponsors</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D5B477]" />
                  <span>Deterministic backend budget engine with Emergency Reserve protection</span>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D5B477]" />
                  <span>Editable timeline, catering quantities, tasks, and live PDF export</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three Agent Introductions */}
      <section id="agents" className="mx-auto max-w-[1280px] px-6 py-24">
        <div className="max-w-3xl">
          <p className="font-mono text-xs tracking-widest text-[#D5B477] uppercase">
            Meet Your Planning Team
          </p>
          <h2 className="mt-3 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F0E8] text-balance">
            {SECTION_TITLES.landingAgents[language]}
          </h2>
          <SectionExplanation
            text={SECTION_EXPLANATIONS.landingAgents}
            language={language}
            className="mt-4 border-t border-[#262421] pt-4"
          />
        </div>

        <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* Agent 1 */}
          <div className="flex flex-col justify-between rounded-sm border border-[#262421] bg-[#161513] p-8">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[#D5B477]">01 · ORCHESTRATOR</span>
                <Compass className="h-5 w-5 text-[#D5B477]" />
              </div>
              <h3 className="mt-5 font-display text-2xl font-semibold text-[#F4F0E8]">
                Master Agent
              </h3>
              <p className="mt-1 text-sm text-[#77736D]">Central Requirement Architect</p>
              <p className="mt-5 text-sm leading-relaxed text-[#A9A39A]">
                Understands your natural-language brief, identifies missing assumptions, asks smart
                follow-up questions, and aligns every specialist around your role.
              </p>
            </div>
            <div className="mt-8 border-t border-[#262421] pt-4 font-mono text-xs text-[#77736D]">
              Outputs: Strategy · Follow-Ups · Structure
            </div>
          </div>

          {/* Agent 2 */}
          <div className="flex flex-col justify-between rounded-sm border border-[#262421] bg-[#161513] p-8">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[#D5B477]">02 · SIX SPECIALISTS</span>
                <Layers className="h-5 w-5 text-[#D5B477]" />
              </div>
              <h3 className="mt-5 font-display text-2xl font-semibold text-[#F4F0E8]">
                Domain Specialists
              </h3>
              <p className="mt-1 text-sm text-[#77736D]">Budget, Schedule, Food, Venue, Tasks & Risk</p>
              <p className="mt-5 text-sm leading-relaxed text-[#A9A39A]">
                Six dedicated agents calculate guest-scaled menus, venue seating and AV,
                conflict-free timelines, deadline-checked tasks, and exact JS-verified budgets.
              </p>
            </div>
            <div className="mt-8 border-t border-[#262421] pt-4 font-mono text-xs text-[#77736D]">
              Outputs: Budget · Menu · Timeline · Tasks
            </div>
          </div>

          {/* Agent 3 */}
          <div className="flex flex-col justify-between rounded-sm border border-[#262421] bg-[#161513] p-8">
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-[#D5B477]">03 · QUALITY AUDITOR</span>
                <ShieldAlert className="h-5 w-5 text-[#D5B477]" />
              </div>
              <h3 className="mt-5 font-display text-2xl font-semibold text-[#F4F0E8]">
                Cross-Agent Auditor
              </h3>
              <p className="mt-1 text-sm text-[#77736D]">Conflict & Validation Engine</p>
              <p className="mt-5 text-sm leading-relaxed text-[#A9A39A]">
                Checks cross-agent alignment, schedule overlaps, deadline accuracy, and budget math—
                triggering targeted automatic fixes before your plan goes live.
              </p>
            </div>
            <div className="mt-8 border-t border-[#262421] pt-4 font-mono text-xs text-[#77736D]">
              Outputs: Validation Checks · Conflict Fixes
            </div>
          </div>
        </div>
      </section>

      {/* How Aivora Works Section */}
      <section id="workflow" className="border-t border-[#24221F] bg-[#151412]">
        <div className="mx-auto max-w-[1280px] px-6 py-24">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="font-mono text-xs tracking-widest text-[#D5B477] uppercase">
                How Aivora Works
              </p>
              <h2 className="mt-3 font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F4F0E8] text-balance">
                {SECTION_TITLES.landingWorkflow[language]}
              </h2>
              <SectionExplanation
                text={SECTION_EXPLANATIONS.landingWorkflow}
                language={language}
                className="mt-4"
              />
            </div>
            <button
              type="button"
              onClick={onStartPlanning}
              className="inline-flex items-center gap-2 rounded-sm bg-[#D5B477] px-6 py-3 text-sm font-semibold text-[#121212] hover:bg-[#E2C58E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Create an Event</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-14 grid grid-cols-1 gap-px bg-[#262421] border border-[#262421] sm:grid-cols-2 lg:grid-cols-4">
            <div className="bg-[#121212] p-7">
              <span className="font-mono text-xs text-[#D5B477]">01</span>
              <h3 className="mt-4 font-display text-lg font-semibold text-[#F4F0E8]">
                Define Parameters
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#77736D]">
                Enter event category, date, location, expected headcount, total budget, and special
                requirements.
              </p>
            </div>

            <div className="bg-[#121212] p-7">
              <span className="font-mono text-xs text-[#D5B477]">02</span>
              <h3 className="mt-4 font-display text-lg font-semibold text-[#F4F0E8]">
                Watch Collaboration
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#77736D]">
                Monitor Mastermind and Workhorse live in the AI Command Center as strategy turns
                into logistics.
              </p>
            </div>

            <div className="bg-[#121212] p-7">
              <span className="font-mono text-xs text-[#D5B477]">03</span>
              <h3 className="mt-4 font-display text-lg font-semibold text-[#F4F0E8]">
                Inspect Audit Loop
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#77736D]">
                Devil&apos;s Advocate verifies math, timing, and equipment—triggering up to two
                live correction cycles if needed.
              </p>
            </div>

            <div className="bg-[#121212] p-7">
              <span className="font-mono text-xs text-[#D5B477]">04</span>
              <h3 className="mt-4 font-display text-lg font-semibold text-[#F4F0E8]">
                Execute & Export
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#77736D]">
                Track interactive checklists, review budget charts and risks, and export your plan
                as a downloadable PDF.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-[#24221F] bg-[#121212]">
        <div className="mx-auto flex max-w-[1280px] flex-col items-start justify-between gap-4 px-6 py-8 sm:flex-row sm:items-center">
          <div className="flex items-center">
            <AivoraLogo size="sm" showWordmark />
            <span className="mx-3 text-[#3B3731]">|</span>
            <span className="text-xs text-[#77736D]">Intelligence Behind Every Event.</span>
          </div>
          <p className="text-xs text-[#77736D]">
            All generated schedules, budgets, and resource costs are AI planning estimates.
          </p>
        </div>
      </footer>
    </div>
  );
};
