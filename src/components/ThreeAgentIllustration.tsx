import React from 'react';
import { motion } from 'motion/react';

export const ThreeAgentIllustration: React.FC = () => {
  return (
    <div className="relative w-full rounded-sm border border-[#2A2825] bg-[#171614] p-6 sm:p-8">
      <div className="flex items-center justify-between border-b border-[#262421] pb-4 mb-6">
        <span className="font-mono text-xs tracking-wider text-[#77736D]">
          MULTI-AGENT ORCHESTRATION TOPOLOGY
        </span>
        <span className="font-mono text-xs text-[#D5B477]">
          MASTER + 6 SPECIALISTS + AUDITOR
        </span>
      </div>

      {/* Animated SVG architectural diagram */}
      <div className="relative mx-auto w-full max-w-[520px]">
        <svg
          viewBox="0 0 520 340"
          className="w-full h-auto"
          role="img"
          aria-label="Illustration of Master Agent, 6 Specialized Agents, and Quality Auditor collaborating"
        >
          <defs>
            <marker
              id="gold-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#D5B477" />
            </marker>
            <marker
              id="stone-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#77736D" />
            </marker>
          </defs>

          {/* Subtle architectural grid lines */}
          <line x1="20" y1="90" x2="500" y2="90" stroke="#22201D" strokeWidth="1" />
          <line x1="20" y1="230" x2="500" y2="230" stroke="#22201D" strokeWidth="1" />
          <line x1="260" y1="20" x2="260" y2="320" stroke="#22201D" strokeWidth="1" />

          {/* Sequential connection: Mastermind -> Workhorse */}
          <path
            d="M 190 90 L 320 90"
            stroke="#2E2B27"
            strokeWidth="2"
            fill="none"
          />
          <path
            d="M 190 90 L 320 90"
            stroke="#D5B477"
            strokeWidth="2"
            strokeDasharray="6 6"
            className="animate-dash-flow"
            markerEnd="url(#gold-arrow)"
            fill="none"
          />

          {/* Sequential connection: Workhorse -> Devil's Advocate */}
          <path
            d="M 410 140 L 410 195 Q 410 230 375 230 L 348 230"
            stroke="#2E2B27"
            strokeWidth="2"
            fill="none"
          />
          <path
            d="M 410 140 L 410 195 Q 410 230 375 230 L 348 230"
            stroke="#D5B477"
            strokeWidth="2"
            strokeDasharray="6 6"
            className="animate-dash-flow"
            markerEnd="url(#gold-arrow)"
            fill="none"
          />

          {/* Audit feedback correction loop: Devil's Advocate -> Workhorse / Mastermind */}
          <path
            d="M 172 230 L 145 230 Q 110 230 110 195 L 110 148"
            stroke="#2E2B27"
            strokeWidth="1.5"
            fill="none"
          />
          <path
            d="M 172 230 L 145 230 Q 110 230 110 195 L 110 148"
            stroke="#77736D"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            className="animate-dash-flow"
            markerEnd="url(#stone-arrow)"
            fill="none"
          />

          {/* Node 1: Mastermind */}
          <motion.g
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          >
            <rect
              x="30"
              y="40"
              width="160"
              height="100"
              rx="2"
              fill="#121212"
              stroke="#D5B477"
              strokeWidth="1.25"
            />
            <text
              x="46"
              y="66"
              fill="#D5B477"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="1.2"
            >
              MASTER ORCHESTRATOR
            </text>
            <text
              x="46"
              y="90"
              fill="#F4F0E8"
              fontSize="16"
              fontWeight="600"
              fontFamily="Clash Display, sans-serif"
            >
              Master Agent
            </text>
            <text
              x="46"
              y="112"
              fill="#77736D"
              fontSize="11"
              fontFamily="Satoshi, sans-serif"
            >
              Brief &amp; Strategy Lead
            </text>
            <text
              x="46"
              y="128"
              fill="#A9A39A"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              Questions · Structure
            </text>
          </motion.g>

          {/* Node 2: Workhorse */}
          <motion.g
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          >
            <rect
              x="330"
              y="40"
              width="160"
              height="100"
              rx="2"
              fill="#121212"
              stroke="#3B3731"
              strokeWidth="1.25"
            />
            <text
              x="346"
              y="66"
              fill="#D5B477"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="1.2"
            >
              6 DOMAIN AGENTS
            </text>
            <text
              x="346"
              y="90"
              fill="#F4F0E8"
              fontSize="16"
              fontWeight="600"
              fontFamily="Clash Display, sans-serif"
            >
              Specialists
            </text>
            <text
              x="346"
              y="112"
              fill="#77736D"
              fontSize="11"
              fontFamily="Satoshi, sans-serif"
            >
              Budget · Food · Venue
            </text>
            <text
              x="346"
              y="128"
              fill="#A9A39A"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              Schedule · Tasks · Risk
            </text>
          </motion.g>

          {/* Node 3: Devil's Advocate */}
          <motion.g
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          >
            <rect
              x="176"
              y="185"
              width="168"
              height="104"
              rx="2"
              fill="#121212"
              stroke="#D5B477"
              strokeWidth="1.25"
            />
            <text
              x="192"
              y="211"
              fill="#D5B477"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
              letterSpacing="1.2"
            >
              VALIDATION LOOP
            </text>
            <text
              x="192"
              y="235"
              fill="#F4F0E8"
              fontSize="16"
              fontWeight="600"
              fontFamily="Clash Display, sans-serif"
            >
              Quality Auditor
            </text>
            <text
              x="192"
              y="257"
              fill="#77736D"
              fontSize="11"
              fontFamily="Satoshi, sans-serif"
            >
              Conflict &amp; Math Verifier
            </text>
            <text
              x="192"
              y="273"
              fill="#A9A39A"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              PASS / NEEDS_REVISION
            </text>
          </motion.g>

          {/* Labels on connections */}
          <text
            x="255"
            y="78"
            textAnchor="middle"
            fill="#A9A39A"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            Strategy JSON
          </text>
          <text
            x="426"
            y="175"
            fill="#A9A39A"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            Plan
          </text>
          <text
            x="84"
            y="182"
            textAnchor="middle"
            fill="#77736D"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            Revision
          </text>
          <text
            x="260"
            y="322"
            textAnchor="middle"
            fill="#D5B477"
            fontSize="10"
            fontFamily="JetBrains Mono, monospace"
          >
            Approved Plan → Final Executive Dashboard
          </text>
        </svg>
      </div>
    </div>
  );
};
