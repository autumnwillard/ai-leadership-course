# AI Leadership Course — Spec

> Status: **Draft v1** (2026-11-04). Synthesized from the research in [`docs/research/`](docs/research/). Decisions are recorded in §10.

## 1. Purpose

An interactive, local-first course on AI for product managers and engineering managers.

**Core principle: this course is about *using* AI, not *building* AI.** Concepts are taught only as deeply as needed to make decisions and talk credibly. Most of the time goes to application: real situations, tool choice, adoption, judgment and case studies. We avoid the over-detailed, low-application style common in developer-focused AI material.

### Outcomes (by the end, the learner can…)
1. Hold informed conversations about AI with engineers, executives and vendors.
2. Choose the right AI approach or tool for a given situation, and know when *not* to use AI.
3. Lead AI adoption and implementation across product and engineering teams.

### Design rules (apply to every module)
1. **Situation first.** Every module and lesson opens with a real moment, such as "A vendor demo claims…", "Your staff engineer proposes…" or "Finance flags the AI bill…". Concepts appear only when the situation needs them.
2. **Judgment over mechanics.** Assessments are decisions, not definitions. There is no definition-recall quiz anywhere.
3. **"When your team proposes X, ask…" cards** replace "how to build X" lessons. Each card has five parts: what X is in one sentence, when it's right, the red flags, and 4–6 questions to ask.
4. **Your own work is the first application.** Learners use AI on real PM/EM tasks before judging it on others' work.
5. **Volatile facts live in data, not prose.** Model names, prices, stats and regulatory dates go in `content/data/*.yaml`, are referenced from lessons, and are re-verified on each content refresh.

## 2. Audience
- **Learner:** the author. They have a PM/EM perspective and want to lead both product and engineering teams.
- **Background:** mixed. They know some technical terms, have worked with APIs, know what MCP is and have used AI tools, but learned as needed and on their own, so there are gaps. Likely gaps are a coherent mental model, judging a technical proposal without building it, productivity evidence, the agent security model, cost mechanics and leading adoption.
- **Usage:** single user, localhost.
- **Size:** about 20 hours for v1 (budget 15–25 h), expandable later.

## 3. Curriculum

The engineering and product research produced two tracks of about 12.5 h and 14.5 h, with heavy overlap. They are merged into a **shared core plus two short role tracks**, and the learner takes all of it.

Source detail per module (situations, objectives, exercises, cases): [`curriculum-engineering.md`](docs/research/curriculum-engineering.md) (M#) and [`curriculum-product.md`](docs/research/curriculum-product.md) (P#).

### 3.1 Shared core (~11 h)

| # | Module | Hours | Merged from | Centerpiece interaction |
|---|---|---|---|---|
| C0 | Orientation: where you are, where AI is (Nov 2026) + diagnostic | 0.25 | M0, P0 | Diagnostic that recommends modules to skip |
| C1 | Talk credibly: the ~15 concepts that drive every AI decision | 1.5 | M1, P1 | "Ask" cards + short intuition visuals (context window, model tiers, cost per task) |
| C2 | Your AI-powered work week: research, analysis, writing, meetings, delegating to agents | 1.5 | P2 (+ M4 personal use) | Agent workflow labs (Claude Code / chat) + judge-the-output |
| C3 | Choosing tools, evaluating vendors, spotting hype | 1.5 | M2, P4 | Role-play: push back on a vendor pitch; spot the benchmark trick |
| C4 | Judging AI opportunities and proposals (and saying no) | 1.5 | P5, M7 | Scenario simulator: triage proposals; copilot vs. agent vs. autopilot |
| C5 | Is it working? Cost, ROI and measuring impact | 1.25 | M6, P7 | Cost / value / ROI calculator; read a misleading dashboard |
| C6 | Risk, trust, governance and regulation | 1.25 | M9, P8 | Spot the "lethal trifecta"; rewrite a weak AI policy |
| C7 | Leading adoption: rollout, change management, skeptics, hiring and roles | 1.5 | M8, P9 | Adoption roadmap builder; role-play the skeptic |
| C8 | Talking AI strategy to execs, and how your role is changing | 0.75 | P10 | Explain-it-to-the-CEO exercise |

### 3.2 Engineering track (~3.5 h)

| # | Module | Hours | From |
|---|---|---|---|
| E1 | Your team wants coding agents: choosing tools and running a pilot | 1.25 | M3 |
| E2 | Workflows that actually work: how strong teams use agents day to day | 1.25 | M4 |
| E3 | The bottleneck moved: review, quality and security when agents write the code | 1.0 | M5 |

### 3.3 Product track (~2.25 h)

| # | Module | Hours | From |
|---|---|---|---|
| P1 | Prototyping to learn (and the prototype-to-production policy) | 1.0 | P3 |
| P2 | Shipping AI features: the decisions a PM owns (autonomy, quality bar, evals, post-launch signals) | 1.25 | P6 |

### 3.4 Capstones (~3 h: pick 2–3)
All capstones are judgment scenarios with documents, data and stakeholder messages, and none involves building anything.
- **Vendor bake-off.** A pilot sheet with a hidden flaw, plus pricing models.
- **"The board wants AI."** Triage 12 ideas, including EU AI Act high-risk flags.
- **Org-wide rollout.** A 90-day plan, policies, and talk tracks for skeptics and execs.
- **The AI feature that's "mostly fine".** Read outputs, diagnose the problem, explain the 3x bill.
- **The PR flood.** Agent output is overwhelming code review.
- **The CEO "10x" memo.** Respond to a hype-driven productivity mandate.

Optional "then vs. now": re-attempt the C0 diagnostic scenario at the end and compare.

### 3.5 Course order
C0 → C1 → C2 → (C3–C8 interleaved with E1–E3 and P1–P2) → capstones. Nothing is locked: a guided path is recommended, but every module is open. The diagnostic can mark modules as "likely known."

### 3.6 Reference content
- **Glossary.** About 90 terms in plain English, merged from both tracks. Each term notes its decision relevance and appears as a hover popover in lessons.
- **"Stay current" module.** Core weekly sources and experts from [`landscape-and-experts.md`](docs/research/landscape-and-experts.md).
- **Leader's toolkit.** Downloadable or printable checklists: the tool-selection rubric, vendor questions, pilot plan template, AI policy skeleton and ROI worksheet.

### 3.7 Currency and fact-checking
- Content reflects Aug–Nov 2026. Each fact in `content/data/` carries `source`, `date` and `confidence: primary | press | secondary`.
- **Before lesson copy is written, a verification pass covers every `secondary` claim.** The research flagged several: OpenAI facts from press coverage only, GitHub Octoverse figures, the OWASP 2026 list, the EU AI Act Omnibus dates and the Forrester stats.
- A `npm run facts:stale` script lists facts older than N days.

## 4. Learning experience

Detail: [`interactivity.md`](docs/research/interactivity.md).

### 4.1 Lesson shape (5–15 min)
1. Situation hook + an ungraded **predict** question.
2. Short explanation steps revealed one at a time, with an interaction every 1–3 minutes.
3. Interactive centerpiece (see 4.2).
4. 3–5 scenario checks with instant feedback. Feedback explains why each tempting wrong answer is wrong.
5. "Ask" card and review prompts added to the review queue.
6. Optional "try it this week" real-work task with a reflection note.

An optional "Explain more" expander is available for readers who want the full prose.

### 4.2 Interaction patterns (v1 set, by priority)
| Pattern | Effort | Notes |
|---|---|---|
| **Scenario decision simulator** | M (engine) | Branching decisions with consequences and expert rationale. It also powers case studies and capstones. This is the most important piece to build. |
| "Which tool or approach fits?" matcher | S | Drag situations onto approaches or tools |
| Judge the AI output | M | Review real outputs, then make a ship/don't-ship call with reasons |
| Role-play conversations | M | Vendor, CFO, skeptical engineer. Scripted branches in-app, plus an optional agent-lab prompt to role-play in chat. |
| Agent labs | S–M each | Real PM/EM tasks done in Claude Code or chat from in-app instructions (see 4.5) |
| Cost / value / ROI calculator | S | Sliders for volume, model tier and price → cost per task and ROI |
| Adoption roadmap builder | M | Arrange phases, owners and metrics; compared against a reference plan |
| Intuition visuals (context window, tiers, agent loop) | S each | 2–5 minutes each, and only where they change a decision |

### 4.3 Assessments
- **Per lesson:** scenario checks.
- **Per module:** scenario quiz (mastery at 80%) + one practical artifact (memo, policy, scorecard), self-scored against a visible rubric and an expert exemplar.
- **Question types:** best/worst ranking, sort and categorize, spot the flaw, estimate, choose and justify, explain it to an exec.
- **Confidence rating** on answers. Confident wrong answers get scheduled for earlier review.
- **Capstones:** rubric-graded, with an expert exemplar. Agent-assisted feedback may come later.

### 4.4 Progress and motivation
- **Per-objective mastery:** Not started → Attempted → Familiar → Proficient → Mastered (Khan-style). Mastered requires a correct answer on a later spaced check, and levels decay.
- **Skill map** visualization, a **weekly rhythm** goal, and time spent.
- **No** XP, leaderboards or punitive daily streaks.
- **Review queue:** a single FSRS-scheduled queue (ts-fsrs) fed by in-lesson prompts and "Ask" cards in situational form. A "reviews due" badge appears on the dashboard.
- **Export/import** of progress as JSON.

### 4.5 Agent labs ("Try it with an agent")
The app never calls an AI model and stores no API keys. Hands-on practice happens in the learner's own AI tools. The app gives precise instructions, then brings the learner back to reflect and self-check.

**Default tool:** Claude Code. Labs stay model-flexible and say when another tool would work equally well.

**Each lab is an `<AgentLab>` card with:**
| Field | Purpose |
|---|---|
| **Where** | `chat` (claude.ai / desktop app), `terminal` (Claude Code in a folder), or `either`, with a one-line reason (e.g., "terminal: it needs to read and write the files in the lab folder") |
| **Model** | `any` by default. When a lab needs a particular tier (e.g., "frontier tier: the long, multi-step reasoning is the point"), it says so and why. Tier → current model names resolve from `content/data/models.yaml`. |
| **Effort** | Reasoning/effort level to set (e.g., low / medium / high), and why, when it matters |
| **Setup** | What to open or prepare, e.g., `cd labs/c2-research && claude`, or "start a new chat, attach `tickets.csv`" |
| **Prompt(s)** | Copy-button prompt blocks, including follow-ups |
| **Time** | Expected minutes |
| **What to look for** | What a good result looks like, and the planted traps or failure modes to watch for |
| **Check back** | In-app questions answered after the lab (what happened, what you had to fix, would you delegate this again). Saved to progress, and some count toward mastery. |

**Lab materials:** a `labs/` folder in the repo holds fictional sample data per lab (tickets, transcripts, a usage export, a messy spec, a small demo codebase for engineering labs). Each lab folder can include a `CLAUDE.md` that sets up its scenario.

**Lab types:**
- **Workflow labs:** do a real PM/EM task with an agent (synthesis, analysis, drafting, delegating).
- **Judge-the-agent labs:** run a task, then audit the output against a checklist.
- **Role-play labs:** a prompt that turns a chat into the skeptical CFO, the vendor or the anxious junior. The in-app scripted version stays available as the offline default.
- **Real-work bridges:** "try this on your own work this week" variants.

**Safety notes on every lab:** use the provided fictional data, never paste real customer data, and say which permission modes are appropriate in the terminal.

## 5. UI / UX

Detail, including wireframes: [`ui.md`](docs/research/ui.md).

**Screens:**
- **Dashboard (`/`):** continue, reviews due, weekly rhythm, skill-map summary.
- **Course map (`/map`):** modules and tracks, mastery per module.
- **Lesson (`/m/[module]/[lesson]`):** stepped reveal, sticky progress.
- **Quiz:** module scenario quiz and results.
- **Review (`/review`):** the flashcard queue.
- **Glossary**, **Progress** and **Settings** (theme, export/import).
- **Labs index (`/labs`):** all agent labs, filterable by where (chat/terminal), model tier and effort.

**Principles:**
- Calm, readable typography and light/dark themes.
- Diagrams and visuals wherever they clarify.
- Glossary terms as hover popovers.
- ⌘K search and keyboard-first quizzes.
- WCAG 2.2 AA and reduced-motion fallbacks.

## 6. Technical architecture

Versions as of 2026-11-04; detail in [`ui.md` §3](docs/research/ui.md).

| Concern | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| Content | MDX files in `content/` via `@next/mdx`. Frontmatter is validated with Zod by a server-only loader, and interactive components are registered globally. |
| Styling / UI | Tailwind CSS v4, shadcn/ui, lucide-react, next-themes |
| Visuals | Motion (animation), React Flow (interactive diagrams), D3/Recharts (charts), Mermaid (quick text diagrams) |
| Persistence | SQLite via Drizzle + libSQL (`data/course.db`, gitignored), behind a `ProgressStore` interface |
| Spaced repetition | ts-fsrs |
| Testing | Vitest (mastery and FSRS logic), Playwright smoke test that renders every lesson |
| Run | `npm run dev` |

**Content layout (sketch):**
```
content/
  modules/<module-id>/module.yaml        # title, track, objectives, hours
  modules/<module-id>/<lesson>.mdx
  scenarios/<id>.yaml                   # branching scenario data (simulator engine)
  capstones/<id>/                       # brief, documents, rubric, exemplar
  glossary.yaml
  data/{models,prices,stats,regulation}.yaml   # volatile facts with source/date/confidence
```

**DB tables (sketch):** `lesson_progress`, `attempts`, `mastery`, `cards`, `review_log`, `activity`, `settings`, `lab_reflections`.

## 7. Build plan (phases)
1. **Skeleton:** scaffold the app, theme, content loader, `LessonShell` with `Step`/`Check`, and one sample lesson.
2. **Progress:** SQLite schema, lesson progress, dashboard, course map.
3. **Assessment:** scenario simulator engine, module quiz, mastery calculation.
4. **Review:** FSRS queue, card sync from content.
5. **Reference:** glossary popovers, search, toolkit pages.
6. **Visual kit:** FlowDiagram, Mermaid, calculator and chart widgets, Predict.
7. **Agent labs:** `<AgentLab>` component, `labs/` sample-data folders, check-back reflections, labs index.
8. **Content:** fact verification pass, then author modules in course order. C0–C2 come first to validate the format, then the rest.
9. **Polish:** progress page, export/import, a11y pass.

Phases 1–7 build the platform. Phase 8 is the bulk of the effort: good scenarios take an estimated 0.5–1 day each to write.

## 8. Non-goals (v1)
- Multi-user accounts, hosting, auth, payments.
- Deep ML theory, math, or building AI systems.
- Notifications or email reminders.
- Any in-app model calls, API keys or proxies. Hands-on AI work happens in the learner's own agent (§4.5).

## 9. Future (post-v1)
- Hosting (Turso + auth).
- Optional agent-assisted feedback: a lab prompt that has Claude grade an artifact against its rubric.
- More capstones.
- A content-refresh workflow that re-runs research agents monthly and diffs `content/data/`.

## 10. Decisions (resolved 2026-11-04)
0. **No in-app AI (pivot, 2026-11-04):** the app does not call models or hold API keys. Hands-on practice happens as agent labs: instructions for Claude Code or chat, stating where, model tier and effort when they matter (§4.5).
1. **Capstone and artifact grading:** v1 uses self-scoring against a rubric and an expert exemplar. Agent-assisted feedback (running the rubric through Claude) may come later as a lab.
2. **Content authoring:** Claude drafts all content from the research. The author approves only the overall structure (the lesson-level table of contents in [`docs/TOC.md`](docs/TOC.md)), not individual lessons.
3. **Tracks:** the learner takes both the engineering and product tracks in full (~20 h).
4. **Model names:** lessons refer to model *tiers* generically ("frontier", "fast/cheap"). Specific names come from `content/data/models.yaml` after verification.
