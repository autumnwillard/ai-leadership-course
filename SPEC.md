# AI Leadership Course — Spec

> Status: **Draft v2** (2026-11-04). Synthesized from the research in [`docs/research/`](docs/research/). Decisions are recorded in §10.

## 1. Purpose

An interactive, local-first course on AI for product managers and engineering managers.

**Core principle: this course is about *using* AI, including to build things with it, not about *building* AI models.** Concepts are taught only as deeply as needed to make decisions and talk credibly. Most of the time goes to application: hands-on agent use first, then judgment, then leadership. We avoid the over-detailed, low-application style common in developer-focused AI material.

### Outcomes (by the end, the learner can…)
1. Use AI agents well in their own work: briefing, context, planning, verification, recovery, and scaling to parallel and unattended runs.
2. Hold informed conversations about AI with engineers, executives and vendors.
3. Choose the right AI approach or tool for a given situation, and know when *not* to use AI.
4. Lead AI adoption and implementation across product and engineering teams.

### Design rules (apply to every module)
1. **Situation first.** Every module and lesson opens with a real moment, such as "A vendor demo claims…", "Your staff engineer proposes…" or "Finance flags the AI bill…". Concepts appear only when the situation needs them.
2. **Judgment over mechanics, except where the mechanics are the skill.** Assessments are decisions, not definitions, and there is no definition-recall quiz anywhere. The exception is the Use block (U1–U3): briefing an agent, `CLAUDE.md`, plan-first, hooks, worktrees and reviewing diffs are taught hands-on, because doing them *is* the skill.
3. **"When your team proposes X, ask…" cards** replace "how to build X" lessons. Each card has five parts: what X is in one sentence, when it's right, the red flags, and 4–6 questions to ask.
4. **Use before judge before lead.** Learners use agents hands-on before judging AI decisions, and judge before leading others. Every module after the Use block contains at least one real agent lab.
5. **Volatile facts live in data, not prose.** Model names, prices, stats and regulatory dates go in `content/data/*.yaml`, are referenced from lessons, and are re-verified on each content refresh.
6. **No fluff artifacts.** Artifacts are things the learner keeps and uses: a personal agent setup, a skill, a repo diff, an eval set, or a policy. A document appears only where the document is the real deliverable (policy, pilot plan, review lanes, feature one-pager).

## 2. Audience
- **Learner:** a PM or EM who wants to lead both product and engineering teams.
- **Background:** mixed. They know some technical terms, have worked with APIs, know what MCP is and have used AI tools, but learned as needed and on their own, so there are gaps. Likely gaps are a coherent mental model, judging a technical proposal without building it, productivity evidence, the agent security model, cost mechanics and leading adoption.
- **Usage:** one learner per copy, on localhost.
- **Size:** the app adds it up from the lessons that are written, reading and labs apart, and shows it on home and the map.

## 3. Curriculum

**The lesson-level outline is [`docs/TOC.md`](docs/TOC.md), and it is authoritative.** The research tracks ([`curriculum-engineering.md`](docs/research/curriculum-engineering.md), [`curriculum-product.md`](docs/research/curriculum-product.md)) were merged, then restructured after a practitioner review ([`docs/reviews/toc-review.md`](docs/reviews/toc-review.md)). The review cut business fluff and moved hands-on agent use to the front. The outline plans about 31 h with 34 agent labs once everything is written.

### 3.1 Structure
| Block | Modules | Hours | Focus |
|---|---|---|---|
| **Use** | U0 Start here · U1 Agent craft · U2 Your work with agents · U3 Scaling yourself · U4 Build with AI | 14.1 | Nearly all agent labs. Briefing, context, planning, recovery, review, MCP, skills, parallel and unattended runs, debugging sessions. |
| **Judge** | J1 Concepts · J2 Tools, vendors and hype · J3 Should this be AI? · J4 Cost and impact · J5 What can go wrong with agents | 4.65 | Decisions, with one real lab per module (personal eval set, dashboard analysis, prompt-injection sandbox). |
| **Lead** | L1 Put AI to work at a larger scale | 2.1 | Where AI should change the work, bottlenecks, shared setups, agents that run agents, AI factories, stages, and what the team looks like. |
| **Engineering** | E1 Piloting coding agents · E2 Team workflows · E3 Review, quality and security | 3.9 | Pilots, repo-as-interface, compiling review comments into rules, review lanes. |
| **Product** | P1 How AI is changing product management · P2 AI in your product process · P3 Prototyping · P4 Specs agents can execute · P5 Developing AI features | 6.45 | The changing role, internal processes, planning with prototypes, executable specs, autonomy, evals with an agent grader, cost per use. |
| **Capstones** | Pick 2 of 4 | 2.5 | Any two complete the course. Includes an agent-run workflow capstone, graded on the audit and setup files rather than the code. |

### 3.2 Course order
U0 → U1 → U2 → U3 → U4 → J1–J5 → L1 → E1–E3 and P1–P5 (any order) → capstones. Nothing is locked: a guided path is recommended, and the diagnostic can mark modules as "likely known."

### 3.3 Capstones
Capstones are judgment scenarios with documents, data and stakeholder messages. One capstone is an agent-run workflow, graded on the learner's brief, verification and audit rather than on the code. "Then vs. now" re-runs the U0 diagnostic and the J2 eval set.

### 3.4 Reference content
- **Glossary.** About 90 terms in plain English, merged from both tracks. Each term notes its decision relevance and appears as a hover popover in lessons.
- **"Stay current" module.** Core weekly sources and experts from [`landscape-and-experts.md`](docs/research/landscape-and-experts.md).
- **Toolkit.** The learner's artifacts plus templates: the vendor questions, pilot plan, policy skeleton, review lanes, feature one-pager and eval-set starter.

### 3.5 Currency and fact-checking
- Content reflects Aug–Dec 2026. Each fact in `content/data/` carries `source`, `date` and `confidence: primary | press | secondary`.
- **Before lesson copy is written, a verification pass covers every `secondary` claim.** The research flagged several: OpenAI facts from press coverage only, GitHub Octoverse figures, the OWASP 2026 list, the EU AI Act Omnibus dates and the Forrester stats.
- A `npm run facts:stale` script lists facts older than N days.

## 4. Learning experience

Detail: [`interactivity.md`](docs/research/interactivity.md).

### 4.1 Lesson shape (5–15 min)
1. Situation hook + an ungraded **predict** question.
2. Short explanation steps on one scrolling page, with an interaction every 1–3 minutes.
3. Interactive centerpiece (see 4.2).
4. 3–5 scenario checks with instant feedback. Feedback explains why each tempting wrong answer is wrong.
5. "Ask" card and review prompts added to the review queue.
6. Optional "try it this week" real-work task with a reflection note.

An optional "Explain more" expander is available for readers who want the full prose.

### 4.2 Interaction patterns (v1 set, by priority)
| Pattern | Effort | Notes |
|---|---|---|
| **Agent labs** | S–M each | Hands-on work in Claude Code or chat from in-app instructions (see 4.5). Most of the Use block, and at least one per later module. This is the most important format. |
| **Scenario decision simulator** | M (engine) | Branching decisions with consequences and expert rationale. It also powers case studies and capstones. This is the most important piece of in-app engineering. |
| "Which tool or approach fits?" matcher | S | Drag situations onto approaches or tools |
| Judge the AI output | M | Review real outputs, then make a ship/don't-ship call with reasons |
| Role-play conversations | M | Vendor, CFO, skeptical engineer. Scripted branches in-app, plus an optional agent-lab prompt to role-play in chat. |
| Cost / value / ROI calculator | S | Sliders for volume, model tier and price → cost per task and ROI |
| Intuition visuals (context window, tiers, agent loop) | S each | 2–5 minutes each, and only where they change a decision |

### 4.3 Assessments
- **Per lesson:** scenario checks.
- **Per module:** scenario quiz (mastery at 80%). Where the TOC lists an artifact, it's a kept working file (setup folder, skill, repo diff, eval set, policy), self-scored against a visible rubric and an exemplar.
- **Agent labs:** check-back questions count toward mastery. In the Use block, the lab itself (e.g., "did your hook fire?") is the assessment.
- **Question types:** best/worst ranking, sort and categorize, spot the flaw, estimate, choose and justify, explain it to an exec.
- **Confidence rating** on answers. Confident wrong answers get scheduled for earlier review.
- **Capstones:** rubric-graded, with an expert exemplar. Agent-assisted feedback may come later.

### 4.4 Progress and motivation
- **Per-objective mastery:** Not started → Attempted → Familiar → Proficient → Mastered (Khan-style). Mastered requires a correct answer on a later spaced check, and levels decay.
- **Skill map** visualization, a **weekly rhythm** goal, and time spent. A day counts as active when the learner does something in a lesson, lab or review, or says they used AI for their weekly job.
- **The weekly job:** in U0.1 the learner picks one job they do every week. Later lessons give them something to do with it (`<YourJob>`), and home asks once a week whether they used AI for it and what they had to fix. "Not this week" is a fine answer. Home asks from three days after they pick it, then a week after each answer, also once the course is finished.
- **No** XP, leaderboards or punitive daily streaks.
- **Review queue:** a single FSRS-scheduled queue (ts-fsrs) fed by in-lesson prompts and "Ask" cards in situational form. A "reviews due" badge appears on the dashboard.
- **Export/import** of progress as JSON.

### 4.5 Agent labs ("Try it with an agent")
The app never calls an AI model and stores no API keys. Hands-on practice happens in the learner's own AI tools. The app gives precise instructions, then brings the learner back to reflect and self-check.

**Default tool:** Claude Code. Labs stay model-flexible. Each one is labelled for any agent or for Claude Code, and the second kind says what carries over (`agent` and `elsewhere` in `module.yaml`).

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
- **Dashboard (`/`):** continue, the weekly question about their job, reviews due, weekly rhythm, skill-map summary.
- **Course map (`/map`):** modules and tracks, mastery per module.
- **Lesson (`/m/[module]/[lesson]`):** steps on one scrolling page, nothing gated, with Mark complete and Next always in a sticky bar.
- **Quiz:** module scenario quiz and results.
- **Review (`/review`):** the flashcard queue.
- **Your answers (`/answers`):** the log of their weekly job, and everything the learner wrote in lessons, by module, to copy, open in its lesson or delete.
- **Glossary**, **Progress** and **Settings** (track, weekly job, sound, motion, export/import).
- **Labs index (`/labs`):** all agent labs, filterable by where (chat/terminal), model tier and effort.

**Principles:**
- Calm, readable typography on a single dark theme.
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
| Styling / UI | Tailwind CSS v4, shadcn/ui, lucide-react |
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

**DB tables (sketch):** `lesson_progress`, `attempts`, `mastery`, `cards`, `review_log`, `activity`, `settings`, `lab_reflections`, `written_answers`, `job_checkins`.

## 7. Build plan (phases)
1. **Skeleton:** scaffold the app, theme, content loader, `LessonShell` with `Step`/`Check`, and one sample lesson.
2. **Progress:** SQLite schema, lesson progress, dashboard, course map.
3. **Assessment:** scenario simulator engine, module quiz, mastery calculation.
4. **Review:** FSRS queue, card sync from content.
5. **Reference:** glossary popovers, search, toolkit pages.
6. **Visual kit:** FlowDiagram, Mermaid, calculator and chart widgets, Predict.
7. **Agent labs:** `<AgentLab>` component, `labs/` sample-data folders, check-back reflections, labs index.
8. **Content:** fact verification pass, then author modules in course order. U0–U1 and their `labs/` folders come first to validate the format, then the rest.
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
2. **Content authoring:** Claude drafts all content from the research. The course owner approves only the overall structure (the lesson-level table of contents in [`docs/TOC.md`](docs/TOC.md)), not individual lessons.
3. **Tracks (updated 2026-12-31):** everyone takes the shared lessons and two capstones. The learner then chooses the engineering track, the product track, or both. Only what they chose counts toward their core path, and the other track stays open as optional lessons. They're asked in U0.2 and on home, and can change it in Settings. Until they choose, neither track is counted, and choosing is the next step after the shared lessons.
4. **Product track (2026-12-24):** expanded from three modules to five, adding how AI is changing product management (P1) and AI in the team's own process (P2). Prototyping, specs and AI features moved to P3, P4 and P5. Older research and review docs use the earlier numbers.
5. **Model names:** lessons refer to model *tiers* generically ("frontier", "fast/cheap"). Specific names come from `content/data/models.yaml` after verification.
