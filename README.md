# AIVORA — Intelligence Behind Every Event

**AIVORA** is a multi-agent AI event planning platform that transforms a natural-language event brief or structured form into a complete, practical, editable, and validated event execution plan.

---

## Simple Explanation

Planning an event usually requires juggling budgets, timelines, food quantities, venue equipment, team tasks, and backup plans across disconnected spreadsheets. **AIVORA** automates that entire workflow using a coordinated team of specialized AI agents backed by deterministic JavaScript math and validation:

1. **Describe or Configure Your Event:** Enter a plain-English description (and let the Master Agent extract details and ask follow-up questions) or fill out the structured Event Studio form.
2. **Watch the Agents Collaborate Live:** Monitor the central **Master Agent**, six domain specialists (**Budget**, **Schedule**, **Food**, **Venue & Logistics**, **Task Management**, and **Risk Management**), and the **Cross-Agent Quality Auditor** in the AI Command Center.
3. **Edit, Track & Export:** Review your unified plan across seven interactive dashboard sections—adjust budget numbers, add or edit schedule slots, switch catering preferences, check off tasks, regenerate with updated constraints, or export a clean PDF summary.
4. **Accessible Language Support:** Every section header and explanation can be toggled between **Simple English**, **తెలుగు (Telugu)**, and **हिन्दी (Hindi)**.

---

## Target Users

AIVORA adapts its strategic guidance, responsibilities, and checklists to the user's specific role and event type.

### Supported Roles

| Role | How AIVORA Helps |
| :--- | :--- |
| **Event Organizer** | End-to-end execution timelines, vendor category budgets, equipment manifests, and risk backups. |
| **Student** | Campus permissions checklists, volunteer coordination, and cost-effective college event planning. |
| **College Management** | Institutional approvals, campus safety contingencies, governance checks, and budget oversight. |
| **Sponsor** | Brand visibility touchpoints, booth/showcase logistics, audience reach context, and ROI alignment. |
| **Faculty Coordinator** | Academic schedule alignment, keynote speaker arrangements, and student team oversight. |
| **Volunteer / Club Lead** | On-ground registration desk flow, stage cues, preparation/cleanup tasks, and clear deadlines. |
| **Other** | General stakeholder view suitable for family hosts, private celebrations, and custom gatherings. |

### Supported Event Categories

- Birthday parties
- Weddings
- College events & fests
- Corporate events
- Family gatherings
- Conferences & workshops
- Custom events

---

## Technical Approach

AIVORA separates frontend presentation from server-side AI orchestration, deterministic math, and persistence.

### 1. Multi-Agent Orchestration Pipeline

- **Central Master Agent (`runMasterAgent` & `analyzeNaturalLanguageBrief`):** Parses natural-language input, detects missing information, generates targeted follow-up questions, defines event objectives, and produces role-specific guidance.
- **Six Specialized Domain Agents:**
  - **Food Agent:** Calculates starter, main course, dessert, and beverage quantities scaled to exact guest count and dietary preference (`Vegetarian`, `Non-Vegetarian`, `Both`, or `Vegan / Custom`).
  - **Venue & Logistics Agent:** Recommends venue format, seating layout, transport plan, AV/equipment manifest, and constrained alternatives (without inventing confirmed real-world bookings).
  - **Schedule Agent:** Builds a chronological 24-hour schedule covering `Preparation`, `Main Event`, and `Cleanup` phases with team assignments and dependencies.
  - **Task Management Agent:** Generates actionable tasks with owners, deadlines bounded on or before the event date, and priority levels.
  - **Risk Management Agent:** Identifies schedule, budget, safety, weather, and approval risks paired with practical backup arrangements.
  - **Budget Agent:** Synthesizes Food, Venue, and event categories into structured cost allocations.
- **Cross-Agent Quality Auditor (`runCrossAgentAuditor`):** Runs deterministic checks alongside LLM cross-verification to catch budget overruns, schedule overlaps, or category mismatches—triggering up to **2 automatic repair cycles** when issues are detected.

### 2. Deterministic Backend Calculation & Validation

AI models never perform final financial arithmetic or schedule verification:

- **JavaScript Budget Engine (`server/budgetEngine.ts`):** Computes exact category percentages, ensures an **Emergency Reserve** allocation, rejects negative numbers, tracks **Estimated vs. Confirmed** expenses separately, detects overruns, and provides one-click budget rebalancing.
- **Schedule & Task Validators (`server/validators.ts`):** Normalizes 24-hour timestamps, sorts chronologically, flags overlapping activities or missing Preparation/Cleanup phases, and flags overdue tasks.

### 3. Real-Time Streaming, Persistence & APIs

- **Server-Sent Events (SSE):** `/api/sessions/:id/stream` pushes live agent status updates, logs, and revision cycles to the Command Center.
- **Interactive Mutation Endpoints:** Live dashboard edits call `PATCH /api/sessions/:id/budget`, `/schedule`, `/tasks`, and `/food`, immediately re-running backend validators and persisting updates.
- **JSON File Persistence (`server/store.ts`):** Sessions are stored in `server/data/sessions.json` so plans can be reopened later from the Event Studio.
- **Server-Side Secret Isolation:** `GEMINI_API_KEY` stays strictly on the Node/Express server via `@google/genai` with structured JSON schemas (`responseSchema`) and retry/timeout handling.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons, Motion, jsPDF
- **Backend:** Node.js, Express, `tsx`
- **AI SDK:** `@google/genai` (server-side structured JSON generation)
- **Design System:** Obsidian Luxe (`#121212` Obsidian Black, `#D5B477` Champagne Gold, `#F4F0E8` Warm Ivory, `#77736D` Stone Grey) with Clash Display, Satoshi, and JetBrains Mono typography

---

## Project Structure

```text
├── index.html                  # Document metadata, fonts, and favicon link
├── public/favicon.svg          # AIVORA Obsidian Luxe brand emblem
├── server.ts                   # Express server, SSE orchestration loop, and REST API routes
├── server/
│   ├── agents.ts               # Master Agent, 6 Specialized Agents, and Cross-Agent Auditor
│   ├── budgetEngine.ts         # Deterministic JS budget math, reserve enforcement, and rebalancing
│   ├── validators.ts           # Schedule overlap, task deadline, and final verification checks
│   ├── store.ts                # File-backed session persistence (server/data/sessions.json)
│   └── data/                   # Runtime persisted event sessions
└── src/
    ├── App.tsx                 # Top-level view state, SSE subscription, and session handlers
    ├── types/aivora.ts         # Shared TypeScript interfaces for agents, plans, and sessions
    ├── utils/
    │   ├── i18n.ts             # Trilingual labels/explanations (English, Telugu, Hindi) & roles
    │   └── pdfExport.ts        # Client-side multi-section PDF export via jsPDF
    └── components/
        ├── AivoraLogo.tsx      # Architectural brand monogram and wordmark component
        ├── Navbar.tsx          # Primary navigation bar
        ├── LanguageBar.tsx     # Global display language selector
        ├── LandingPage.tsx     # Product introduction, workflow overview, and footer
        ├── EventStudio.tsx     # Natural-language brief analyzer, saved plans, and event form
        ├── CommandCenter.tsx   # Live agent orchestration monitor, logs, and revision history
        └── EventDashboard.tsx  # 7-section interactive event workspace & PDF export
```

---

## Local Development

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Create a `.env` file based on `.env.example` and set your Gemini API key:
   ```env
   GEMINI_API_KEY="your_gemini_api_key_here"
   ```

3. **Run the development server (port 3000):**
   ```bash
   npm run dev
   ```

4. **Type-check and build for production:**
   ```bash
   npm run lint
   npm run build
   ```
