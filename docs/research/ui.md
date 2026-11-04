# Research: UI/UX and Technical Stack

> Status: research notes, 2026-11-04. Package versions were checked against the npm registry (`npm view <pkg> version`) on this date. Pin exact versions at scaffold time and re-check them.

## TL;DR recommendation

**Next.js 16 (App Router), React 19, TypeScript, Tailwind v4 and shadcn/ui (Radix).** Lessons are MDX files in `content/`, compiled by `@next/mdx`. Visuals use Motion, React Flow, D3 (for the math only) and Mermaid (for low-effort diagrams). Progress and spaced repetition live in **SQLite via Drizzle + `@libsql/client`** in a gitignored `data/course.db`. Review scheduling uses **ts-fsrs**. Live labs call a **Route Handler that proxies to Anthropic/OpenAI through the Vercel AI SDK**, so the API key stays on the server. Run it with `npm run dev`. To host it later, point libSQL at Turso and deploy anywhere that runs Node.

The main reason is that the whole app is one React tree. A lesson can act like a stepper (Brilliant / Execute Program style). Its inline checks, widgets and progress all share state with no island boundaries. Claude Code also writes Next + React + Tailwind + shadcn more reliably than any other combination.

---

## 1. Design principles

These are drawn from Codecademy, Khan Academy, Brilliant, Duolingo, Execute Program, Josh Comeau's and Emil Kowalski's course platforms, Distill and explorable explanations (Bret Victor, Nicky Case, Bartosz Ciechanowski, Maggie Appleton).

### Learning-design principles
1. **Short lessons with one big idea each (5–12 minutes).** Execute Program keeps most lessons at about 5 minutes. Khan uses short video plus practice. Target 3–6 lessons per module, with each lesson split into 3–8 *steps*.
2. **Learn by doing, with low-stakes failure.** Brilliant has no passive video; every screen asks for something. Brilliant's VP of Design argues that failure should feel like part of learning, not an error. For a PM/EM audience, "doing" means *decisions* (pick an approach, estimate a cost, triage a failure, rank vendors), not code.
3. **Progressive disclosure, in the Execute Program and Brilliant style.** The lesson reveals the next chunk only after the learner engages (answers a check or presses Continue). Learners can opt out with a "show all" toggle so the lesson still works as a reference.
4. **Predict, then reveal** (Distill: "prompting self-reflection"). Before showing an outcome (for example, what happens to cost when context doubles), ask the learner to guess with a slider or multiple choice. This is the cheapest way to make a visual memorable.
5. **Make systems playful.** Explorable widgets should have 1–3 knobs that move a live visual: temperature to sampling distribution, chunk size to retrieval hits, eval threshold to precision/recall, agent loop step-through. Show several linked representations of one idea (Distill).
6. **Details on demand.** Hover or tap glossary terms (`<Term>`), collapsible "go deeper" asides and margin notes (Distill / Tufte sidenotes) keep the main path short for busy managers.
7. **Spaced retrieval as a first-class feature.** Execute Program and Duolingo build review into the path. Each lesson contributes 2–5 flashcards or recall prompts to a daily review queue scheduled by FSRS. Execute Program notes that conceptual material is hard to make "executable", so use scenario cards ("Your team wants to fine-tune for X. What do you ask first?") as well as definition cards.
8. **Mastery over completion.** Khan's ladder runs Not started → Attempted → Familiar → Proficient → Mastered, and only Proficient and Mastered count toward course mastery. Use a simplified version per *skill/objective* so the dashboard shows what you actually know, not just pages visited.
9. **Guided path, not a locked path.** Duolingo's forced linear path drew heavy backlash. Show a recommended next step on a clear path, but never lock modules. Unlocking is unnecessary for a single self-directed adult.
10. **Light, adult-appropriate motivation.** Show a streak and a weekly-minutes goal quietly. Skip XP, leagues and lives, and save celebration (confetti) for module completion.

### Visual and interaction principles
- **Reading-first typography.** Body text in a measure of about 65–75ch, 18–20px base size, line-height about 1.6. Use a humanist sans for UI (Inter Variable) and optionally a serif for long-form prose (Source Serif 4 Variable). Use a mono font for code and model I/O (JetBrains Mono or Commit Mono). Comeau and Kowalski both use a single strong accent color.
- **Color tokens as CSS variables** (Kowalski's approach with Radix Colors scales). Dark mode then swaps variable values, which avoids sprinkling `dark:` on every class. Tailwind v4 `@theme` maps directly to CSS variables. Default to the system theme with a manual toggle (`next-themes`).
- **A consistent visual language for AI concepts.** Use the same colors and glyphs everywhere: *prompt/input*, *model*, *tool*, *retrieved context*, *output*, *human-in-the-loop*. Diagrams across modules then read as one system, as in 3Blue1Brown's consistent color semantics.
- **Motion with purpose.** Animate state changes, data flow (tokens streaming, an agent loop stepping) and the reveal of new steps. Respect `prefers-reduced-motion` (Motion's `useReducedMotion`) and give every animation a static or step-button fallback.
- **Accessibility baseline (WCAG 2.2 AA).** Use Radix/shadcn primitives for focus management. Every widget must be keyboard-operable (sliders, step buttons), have a text description or `aria-live` summary of what changed, and meet 4.5:1 contrast in both themes. Quiz feedback must not rely on color alone, so pair it with an icon and text. Distill calls accessibility of dynamic content "an open problem", so budget for it per widget.
- **Keyboard-first for one power user.** `⌘K` command palette (cmdk) to jump to any lesson or glossary term. `J`/`K` or `Enter` to advance steps. `1`–`4` to answer multiple choice. `Space` to flip a card and `1`–`4` to grade it (Again/Hard/Good/Easy) in review.
- **Desktop-first, mobile-acceptable.** The learner works on a laptop. Use a three-column lesson layout (nav | content | margin notes) that collapses to one column with a drawer (Vaul) on narrow screens, so hosting later does not need a redesign.

---

## 2. Information architecture

### Routes

| Route | Screen | Purpose |
|---|---|---|
| `/` | **Dashboard** | Continue where you left off, today's review count, streak, mastery summary |
| `/map` | **Course map** | All modules and lessons as a path or graph, with per-lesson status and mastery |
| `/m/[module]` | Module overview | Objectives, lessons, time estimate, module quiz entry, capstone |
| `/m/[module]/[lesson]` | **Lesson** | Stepped MDX lesson with widgets, inline checks and margin notes |
| `/m/[module]/quiz` | **Module quiz** | 8–15 questions, scored, with explanations and mastery update |
| `/m/[module]/capstone` | Scenario capstone | Branching scenario or rubric-graded written answer (optionally LLM-graded) |
| `/review` | **Review (flashcards)** | FSRS daily queue across all lessons |
| `/glossary` · `/glossary/[term]` | Glossary | A–Z with search; each term links back to the lessons that teach it |
| `/progress` | Progress | Mastery by objective, activity heatmap, quiz history, time spent |
| `/labs` · `/labs/[lab]` | Live labs | Optional real-API playgrounds (prompt diff, eval runner, cost estimator) |
| `/settings` | Settings | Theme, motion, daily goal, API keys, model choice, export/reset progress |
| `/api/llm` | (Route Handler) | Server-side proxy to model APIs (streams) |
| `/api/progress/*` | (Route Handlers / Server Actions) | Progress, attempts and review log writes |

Global chrome includes a slim top bar (logo, ⌘K search, review badge with count due, streak, theme toggle, settings). There is no persistent left sidebar except on lesson pages.

### Content model (files)

```
content/
  course.yaml                    # ordered module list, course title
  glossary.yaml                  # term, short def, long def, related, lessons[]
  modules/
    01-foundations/
      module.yaml                # title, summary, objectives[{id, text}], estMinutes
      01-what-is-an-llm.mdx      # frontmatter + body
      02-tokens-and-context.mdx
      quiz.yaml                  # module quiz bank (questions tagged by objective)
      capstone.mdx               # optional scenario
labs/
  prompt-diff.mdx
```

Lesson frontmatter (validated with Zod at load time, so a typo fails loudly in dev):

```yaml
---
title: Tokens and context windows
summary: Why "context" is the budget behind every AI feature.
estMinutes: 10
objectives: [foundations.tokens, foundations.context-cost]
terms: [token, context-window, prompt-caching]
cards:
  - q: Roughly how many tokens is 1,000 English words?
    a: About 1,300–1,500 (≈0.75 words per token).
  - q: Your feature's prompt doubled in length. What two things change?
    a: Cost per call (input tokens) and latency; possibly quality if context gets noisy.
---
```

Lesson body example (the MDX vocabulary that authors use):

```mdx
<Step>
Every model reads text as **<Term id="token">tokens</Term>**…
<TokenizerWidget sample="Ship the AI feature by Friday" />
</Step>

<Step>
<Predict question="If you double the context, what happens to cost?" options={[...]} answer={1} />
<ContextCostChart />
</Step>

<Step>
<Check objective="foundations.context-cost" question="…" options={[...]} answer={2}
  explain="Input tokens are billed per call…" />
<Aside title="Go deeper">Prompt caching discounts repeated prefixes…</Aside>
</Step>
```

Core MDX components to build first: `Step`, `Check` (MCQ / multi-select / ordering), `Predict`, `Term`, `Aside`, `Callout`, `Figure`, `Diagram` (Mermaid string), `FlowDiagram` (React Flow), `Compare` (side-by-side table or toggle), `Scenario` (branching choices), `LiveLab` (calls `/api/llm`), and `KeyTakeaways`.

### Screen wireframes

#### Dashboard (`/`)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ ◆ AI for Leaders          [⌘K Search…]        Review 12 · 🔥 6d · ◐ · ⚙ │
├──────────────────────────────────────────────────────────────────────────┤
│  Good morning.                                                           │
│ ┌────────────────────────────────────────┐ ┌──────────────────────────┐ │
│ │ CONTINUE                               │ │ TODAY                    │ │
│ │ Module 3 · Retrieval & RAG             │ │ ▸ 12 cards due  [Review] │ │
│ │ Lesson 2: Chunking strategies          │ │ ▸ Goal 20 min  ███░ 14m  │ │
│ │ ████████░░░░ step 5 of 8 · ~6 min left │ │ ▸ Streak 6 days          │ │
│ │                        [ Resume → ]    │ └──────────────────────────┘ │
│ └────────────────────────────────────────┘                              │
│                                                                          │
│ COURSE PROGRESS                                      [Open course map →] │
│  1 Foundations      ●●●●●  Mastered                                     │
│  2 Prompting        ●●●●○  Proficient                                   │
│  3 Retrieval & RAG  ●●○○○  In progress                                  │
│  4 Agents & tools   ○○○○○                                               │
│  …                                                                       │
│                                                                          │
│ WEAKEST OBJECTIVES                   ACTIVITY (last 12 weeks)            │
│  · Eval metrics (Familiar) [Practice] ░▒▓█░░▒▓▓█░▒░▒▓█ …                │
│  · Cost modeling (Attempted)[Practice]                                   │
└──────────────────────────────────────────────────────────────────────────┘
```

#### Course map (`/map`)

A vertical path in the Duolingo or Khan unit-list style, with clear status and no locks. A toggle switches to a "concept graph" view (React Flow) that shows prerequisite links between objectives.

```
┌──────────────────────────────────────────────────────────────────────────┐
│ Course map                       [ Path | Concept graph ]   62% mastered │
├──────────────────────────────────────────────────────────────────────────┤
│  ┌─ 1 FOUNDATIONS ───────────────────────────── Mastered ✓ ── 2h ─┐     │
│  │  ✓ What an LLM is   ✓ Tokens & context   ✓ Model landscape    │     │
│  │  ✓ Quiz 92%                                                     │     │
│  └─────────────────────────────────────────────────────────────────┘     │
│        │                                                                 │
│  ┌─ 3 RETRIEVAL & RAG ───────────────────────── In progress ── 2.5h┐     │
│  │  ✓ Why RAG   ◐ Chunking (5/8)   ○ Embeddings   ○ Evaluating RAG│     │
│  │  ○ Quiz      ○ Capstone: "Build vs buy a support bot"          │     │
│  │  Objectives: ▰▰▱▱▱                                              │     │
│  └─────────────────────────────────────────────────────────────────┘     │
│        │                                                                 │
│  ┌─ 4 AGENTS & TOOL USE ───────────────────────── Not started ─ 2h ┐     │
│  │  ○ …                                                            │     │
│  └─────────────────────────────────────────────────────────────────┘     │
│  Legend: ✓ done  ◐ in progress  ○ not started   ★ recommended next      │
└──────────────────────────────────────────────────────────────────────────┘
```

#### Lesson (`/m/[module]/[lesson]`)

A three-column layout: the module outline on the left (collapsible), stepped content in the center, and margin notes, terms and TOC on the right. A sticky footer holds step progress and the Continue button.

```
┌──────────────────────────────────────────────────────────────────────────┐
│ ◆  3 Retrieval & RAG › Chunking strategies        [⌘K]  Review 12  ◐  ⚙ │
├───────────────┬──────────────────────────────────────────┬───────────────┤
│ MODULE 3      │  Chunking strategies          ~10 min    │ ON THIS PAGE  │
│ ✓ Why RAG     │  ────────────────────────────────────    │ · Why chunk   │
│ ◐ Chunking    │  Retrieval only finds what you split     │ · Size/overlap│
│ ○ Embeddings  │  well. A *chunk* is…                     │ · Tradeoffs   │
│ ○ Evaluating  │                                          │               │
│ ○ Quiz        │  ┌──────────────────────────────────┐    │ TERMS         │
│ ○ Capstone    │  │ [INTERACTIVE] Chunk size  ──●──   │    │ chunk         │
│               │  │ overlap ─●─────   query: "refund…"│    │ embedding     │
│               │  │ ▓▓▓▓|▓▓▓▓|▓▓▓▓|▓▓▓  hits: 2/3 ✓  │    │ top-k         │
│               │  └──────────────────────────────────┘    │               │
│               │                                          │ ┊ Margin note:│
│               │  ┌ PREDICT ─────────────────────────┐    │ ┊ most teams  │
│               │  │ Smaller chunks will…             │    │ ┊ start 300–  │
│               │  │ (A) always improve recall        │    │ ┊ 800 tokens  │
│               │  │ (B) improve precision, risk lost │    │               │
│               │  │     context  ← selected          │    │               │
│               │  │ ✓ Right. Here's why…             │    │               │
│               │  └──────────────────────────────────┘    │               │
│               │  ░░░░ (next steps hidden until Continue) │               │
├───────────────┴──────────────────────────────────────────┴───────────────┤
│  ● ● ● ● ◉ ○ ○ ○   step 5/8        [Show all]   [ ← ]   [ Continue ↵ ]   │
└──────────────────────────────────────────────────────────────────────────┘
```

The final step is a "Key takeaways" card listing the N flashcards that were added to review, followed by **Next lesson →**.

#### Quiz (`/m/[module]/quiz`) and Review (`/review`)

The two screens share a focused, single-card layout with no sidebars.

```
QUIZ                                         REVIEW
┌────────────────────────────────────────┐  ┌────────────────────────────────────────┐
│ Module 3 quiz        Q 4 / 12   ✕ Exit │  │ Review · 7 of 12 left          ✕ Done  │
│ ▰▰▰▱▱▱▱▱▱▱▱▱                           │  │ ▰▰▰▰▰▱▱▱▱▱▱▱                           │
│                                        │  │                                        │
│ Scenario: Support wants answers from   │  │  Your feature's prompt doubled in      │
│ 4,000 PDFs updated weekly. Best first  │  │  length. What two things change?       │
│ approach?                              │  │                                        │
│  ○ A  Fine-tune a model on the PDFs    │  │           [ Show answer  ␣ ]           │
│  ● B  RAG over chunked PDFs            │  │ ────────────────────────────────────── │
│  ○ C  Paste all PDFs into the prompt   │  │  Cost per call and latency; quality    │
│  ○ D  Train a custom model             │  │  may drop if context gets noisy.       │
│                                        │  │  ↳ from: Tokens & context (Module 1)   │
│ ✓ Correct. Docs change weekly, so      │  │                                        │
│   retrieval beats retraining… [why ▾]  │  │ [1 Again] [2 Hard] [3 Good] [4 Easy]   │
│                                        │  │  <1m       2d       5d       12d       │
│                       [ Next → ↵ ]     │  └────────────────────────────────────────┘
└────────────────────────────────────────┘
Results: score, per-objective breakdown, mastery changes (Familiar→Proficient),
"review missed questions", missed questions auto-added as cards.
```

The other screens (Glossary, Progress, Labs, Settings) use conventional layouts. Glossary is a searchable two-pane list and detail view. Progress shows an objectives table with mastery chips, an activity heatmap and a quiz-score line chart (Recharts). Labs pair a prompt editor with a streamed output and a token/cost meter.

### Assessment and progress model
- **Objectives** (for example `rag.chunking`) are the unit of mastery. Lessons, checks and quiz questions are tagged with objective ids.
- **Mastery levels** follow a simplified Khan ladder: Not started → Attempted (<70%) → Familiar (≥70%) → Proficient (100% on the module quiz *or* Familiar plus ≥3 successful reviews) → Mastered (Proficient and still correct after ≥14 days, via review or the cumulative challenge). Levels can drop.
- **Inline checks** are formative. They are unlimited, never block progress, and are recorded only as signals.
- **Module quiz** is summative. It draws from a question bank, explains every option, and adds missed items to review.
- **Capstone** is a branching scenario (`<Scenario>`) or a free-text answer graded against a rubric. If an API key is present, an LLM grader with the rubric shown is optional.
- **Review** uses FSRS via ts-fsrs. Cards come from lesson frontmatter `cards`, missed quiz questions and glossary terms (opt-in). Set the default desired retention to 0.9 and cap daily new cards.

---

## 3. Recommended stack

Versions are the current npm `latest` as of 2026-11-04.

| Concern | Choice | Version | Rationale |
|---|---|---|---|
| Runtime | Node (via mise) | 26.x | Already installed. Next 16 requires ≥20.9. |
| Framework | **Next.js** (App Router, Turbopack) | `next@16.4.5` | One React tree, file routing, Route Handlers and Server Actions for the API proxy and DB writes. First-party MDX. Claude Code is most fluent here. Proven for courses (Comeau, Kowalski). |
| UI runtime | React | `react@19.3.1` | |
| Language | TypeScript | `typescript@7.0.2` | TS 7 is the native (Go) compiler. If any tool lags, pin 6.x. |
| Content | **MDX via `@next/mdx`** | `@next/mdx@16.4.5`, `@mdx-js/loader@3.1.1`, `@mdx-js/react@3.1.1`, `@types/mdx@2.0.14` | Official path. Dynamic `import(\`@/content/…/${slug}.mdx\`)` plus `generateStaticParams`. Components are registered globally in `mdx-components.tsx`, so authors write `<Check …/>` with no imports. |
| Frontmatter / index | `gray-matter` + Zod (in `lib/content.ts`), or `remark-frontmatter`/`remark-mdx-frontmatter` for in-module export | `gray-matter@4.0.3`, `zod@4.6.7`, `yaml@2.9.1`, `remark-mdx-frontmatter@6.0.0` | `@next/mdx` has no frontmatter by default. A small server-only loader globs `content/`, parses YAML, validates with Zod and builds the course index, glossary and card list. With **Turbopack, remark/rehype plugins must be given as strings with serializable options**. |
| MDX plugins | `remark-gfm`, `rehype-slug`, `rehype-autolink-headings`, `rehype-pretty-code` (Shiki) | 4.0.1 / 6.0.0 / 7.1.0 / 0.14.6 (`shiki@4.6.0`) | Tables, heading anchors and highlighted code and prompt blocks. |
| Styling | **Tailwind CSS v4** + `@tailwindcss/typography` | `tailwindcss@4.3.4`, `@tailwindcss/postcss@4.3.x`, `@tailwindcss/typography@0.5.20` | CSS-first `@theme` tokens become CSS variables, which keeps dark mode simple. `prose` handles the MDX body. |
| Components | **shadcn/ui** (copy-in components on Radix primitives) | `shadcn@4.23.0` CLI, `radix-ui@1.8.1` | Accessible dialogs, tabs, tooltips, popovers, sliders and radio groups for quizzes. The code is owned in-repo, so Claude can edit it freely. shadcn v4 can also target Base UI (`@base-ui/react@1.9.0`) if preferred. |
| Icons | lucide-react | `1.68.0` | Default shadcn icon set. |
| Theme | next-themes | `0.4.6` | System, light or dark without a flash of the wrong theme. |
| Fonts | Fontsource variable fonts (self-hosted, offline) | `@fontsource-variable/inter@5.3.0`, `@fontsource-variable/source-serif-4@5.3.1` | They work offline on localhost (or use `next/font`). |
| Animation | **Motion** (formerly Framer Motion) | `motion@14.9.1` | Layout and step-reveal animations, springs, `AnimatePresence`, reduced-motion hook. |
| Node/flow diagrams | **React Flow** | `@xyflow/react@12.12.1` | Interactive architecture diagrams (RAG pipeline, agent loop, eval harness) with animated edges, step-through and clickable nodes. Also powers the concept-graph course map. |
| Data-driven visuals | **D3 modules** (scales, shapes, force) rendered by React; Recharts for plain charts | `d3@7.9.2`, `recharts@3.10.1` | Use D3 for math and layout only and let React own the DOM. Recharts covers progress and cost charts quickly. visx (`@visx/visx@4.0.0`) is an alternative. |
| Quick diagrams | Mermaid (client-rendered, theme-aware) | `mermaid@12.3.0` | Authors can write a flowchart or sequence diagram as text in MDX. Best for low-effort static diagrams. Use React Flow when the diagram needs interaction. |
| Hand-drawn style (optional) | roughjs / rough-notation; Excalidraw for authoring | `roughjs@4.6.6`, `@excalidraw/excalidraw@0.18.1` | Draw in Excalidraw and export SVG into `public/diagrams`. Avoid embedding the Excalidraw editor in lessons because it is heavy. |
| Rich animation (optional) | Rive | `@rive-app/react-canvas@4.38.1` | Only if hand-built state-machine animations are wanted later. The authoring cost is high, so skip it for v1. |
| Command palette / drawer / toasts | cmdk, Vaul, Sonner | `1.1.1`, `1.1.2`, `2.0.8` | ⌘K search, mobile nav drawer and "card added to review" toasts. |
| Search | Build-time index with MiniSearch (or Fuse) | `minisearch@7.2.0` | Index lessons and glossary from the content loader. Pagefind (`1.6.0`) is an option if the site goes static. |
| Persistence | **SQLite: Drizzle ORM + `@libsql/client`** | `drizzle-orm@0.45.4`, `drizzle-kit@0.31.11`, `@libsql/client@0.18.0` | Lives in `data/course.db` (gitignored). The data is durable, inspectable and survives browser resets. The same Drizzle code later targets Turso (remote libSQL) for hosting. Writes go through Server Actions and Route Handlers. |
| Spaced repetition | **ts-fsrs** | `ts-fsrs@6.0.0` | Reference TS implementation of FSRS (the Anki default). Store card state plus the review log in SQLite. Re-check the v6 API changes against the docs. |
| Client state | Zustand (only for in-lesson UI state) | `zustand@5.0.16` | Step index, widget state and "show all". Server data comes via RSC and Server Actions. |
| LLM proxy | **Vercel AI SDK** + providers, in a Route Handler | `ai@7.0.162`, `@ai-sdk/anthropic@4.0.96`, `@ai-sdk/openai@4.0.108` | One streaming API across both vendors, plus `useChat`/`useCompletion` hooks for lab UIs. If a vendor-specific feature is needed, use `@anthropic-ai/sdk@1.5.0` or `openai@7.50.0` directly. |
| Testing | Vitest + Playwright | `vitest@5.1.0`, `@playwright/test@1.64.1` | Unit tests for the mastery and FSRS logic. A smoke test renders every MDX lesson so content typos fail CI. |

### Key architectural details

**Content pipeline.**
- `lib/content.ts` (server-only) reads `content/**`, validates it with Zod and caches the result. The course map, dashboard, glossary, search index and card seeding use it.
- `app/m/[module]/[lesson]/page.tsx` dynamically imports the matching `.mdx` file and wraps it in `<LessonShell>`. The shell gathers the `<Step>` children and runs progressive reveal.
- Interactive components are `'use client'`. The MDX page itself stays a Server Component.
- On dev start (or on change), a sync step upserts cards and objectives from content into SQLite, keyed by stable ids, so editing a card's text keeps its review history.

**Persistence schema (sketch).**
- `lesson_progress(lesson_id, status, step, started_at, completed_at, seconds)`
- `attempts(id, item_id, objective_id, source[check|quiz|capstone], correct, answer_json, at)`
- `mastery(objective_id, level, updated_at)`
- `cards(id, source, front, back, fsrs_state_json, due)`
- `review_log(card_id, rating, at, …ts-fsrs log fields)`
- `activity(date, seconds, items)`
- `settings(key, value)`

Settings should include **Export/Import JSON** so the learner can back up and restore progress.

**API key handling.**
- The keys live **only on the server**. Preferred: `.env.local` (`ANTHROPIC_API_KEY`, `OPENAI_API_KEY`), which Next never exposes unless a variable is prefixed `NEXT_PUBLIC_`.
- Alternative for in-app entry: a Settings form posts the key to a Server Action that writes it to the gitignored SQLite `settings` table, or to `data/secrets.json` with mode 600. The UI then shows only `sk-…abcd`.
- `/api/llm` reads the key server-side, enforces an allowlist of models and a max-tokens cap, streams the response back, and logs token usage so the lab can show cost.
- The browser never sees the key. Labs degrade gracefully: with no key, show a recorded or canned response labelled "sample output".
- For hosting later, disable stored keys or put the app behind auth, because a public proxy with your key is an open wallet.

**Hosting later.**
- Swap the libSQL URL to Turso, deploy to Vercel or any Node host, and add simple auth (single-user basic auth or Auth.js).
- If you want a static deploy with no server, the alternative is Dexie (IndexedDB) for progress and no live labs. The persistence layer should sit behind a small `ProgressStore` interface to keep this option open.

---

## 4. Alternatives considered

| Option | Pros | Cons | Verdict |
|---|---|---|---|
| **Astro 7 + React islands + MDX content collections** (`astro@7.4.5`, `@astrojs/mdx@8.1.2`, `@astrojs/react@7.1.2`, `@astrojs/node@11.1.9`) | Best-in-class content authoring: Zod-typed collections, Rust compiler, Vite 8, very fast. Ships near-zero JS for prose. Endpoints with the Node adapter can proxy APIs. Starlight exists for docs. | Each interactive component is an isolated island. React context and state can't span islands, and MDX children passed into an island arrive as static HTML. That makes a Brilliant-style **stepper that controls reveal of MDX content, with checks that update shared progress**, awkward (it needs nanostores plus custom events). App-like screens (review, dashboard, quiz) end up as large `client:only` islands anyway. | **Strong runner-up.** Choose it if lessons are mostly prose with a few widgets. This course is interaction-heavy. |
| **Vite 8 + React + TanStack Router or React Router 8 (framework mode)** (`vite@8.3.5`, `react-router@8.5.1`, `@tanstack/react-start@1.169.4`) | Fast, simple, no RSC mental model. React Router framework mode has loaders and actions and SSR. | A pure SPA needs a separate server for the API proxy and SQLite. MDX collections and frontmatter must be wired by hand. TanStack Start is still evolving quickly (1.16x releases). Less Claude fluency than Next. | Viable. Not much simpler in practice. |
| **SvelteKit 3 + mdsvex** (`@sveltejs/kit@3.1.1`, `svelte@5.57.3`) | Elegant, small bundles, great transitions built in. | Smaller ecosystem for diagrams (no React Flow; Svelte Flow exists). shadcn-svelte lags. MDX equivalent (mdsvex) is less mature. Claude is less fluent. | No. |
| **Docs frameworks** (Fumadocs `fumadocs-core@16.17.10` / `fumadocs-mdx@15.4.10`; Starlight `0.42.9`) | Instant nav, search and MDX for free. | Optimized for reference docs, not stepped lessons, quizzes and dashboards. You end up fighting the layout. | Borrow ideas (Fumadocs' MDX collection loader is a reasonable drop-in if `@next/mdx` frontmatter gets painful). |
| **Content layers**: Velite (`0.4.0`), content-collections (`@content-collections/next@0.2.11`) | Typed collections with Zod for Next. | Extra build step and pre-1.0. MDX is compiled to strings and rendered with a runtime, which complicates imports inside MDX. | Fall back to one of these only if the hand-rolled loader grows. |
| **Persistence: browser IndexedDB (Dexie `4.4.7`)** | Zero server state, works on static hosting. | Lost when browser data is cleared. Invisible to scripts and Claude Code. Per-browser only. Still need a server for the API key. | Keep as a hosting fallback behind `ProgressStore`. |
| **Persistence: better-sqlite3 (`13.0.3`)** | Fastest and synchronous. Drizzle supports it. | Native addon, so prebuilds can lag new Node majors (Node 26), and it gives no path to remote hosting. | Fine locally. libSQL preferred for portability. |
| **Persistence: `node:sqlite`** | Built into Node, no native deps. | Still "Release candidate" (stability 1.2) in Node 26 docs, and no Drizzle driver in drizzle-orm 0.45. | Revisit later. |
| **Persistence: JSON file** | Trivial. | Concurrent writes, no queries, grows messy with review logs. | No. |
| **Diagrams: Excalidraw embedded / Rive / Remotion player** | Beautiful. | Heavy and costly to author. | Use Excalidraw for *authoring* static SVGs only. Rive and Remotion are out of scope for v1. |
| **GSAP (`3.15.1`)** instead of Motion | Excellent timeline control. | Imperative; Motion is more idiomatic in React and Claude-friendly. | Motion, plus a GSAP timeline only if one widget needs it. |

---

## 5. Build order suggestion (for the spec)

1. Scaffold Next 16 + Tailwind v4 + shadcn. Add tokens, fonts and theme.
2. Content loader with Zod schemas, `LessonShell` with `Step` and `Check`, and one sample lesson.
3. SQLite schema, progress writes and the dashboard and course map.
4. Module quiz, mastery calculation and results screen.
5. Review (ts-fsrs) with the card sync from content.
6. Glossary, `Term` popovers and ⌘K search.
7. Visual widget kit: `FlowDiagram`, `Diagram` (Mermaid), slider-driven D3 charts, `Predict`.
8. `/api/llm` proxy, Settings keys and the first live lab.
9. Progress page, export/import and an a11y pass (keyboard, reduced motion, contrast).

---

## 6. Sources

**Learning UX**
- Execute Program spaced repetition: https://www.executeprogram.com/spaced-repetition · FAQ: https://www.executeprogram.com/faq · Why EP: https://www.executeprogram.com/why-ep
- Andy Matuschak's notes on Execute Program: https://notes.andymatuschak.org/Execute_Program · https://notes.andymatuschak.org/zH26uarYCm9y6tqzuxaGUzt
- Khan Academy mastery levels: https://support.khanacademy.org/hc/en-us/articles/115002552631 · https://support.khanacademy.org/hc/tr/articles/5548760867853 · self-paced mastery: https://support.khanacademy.org/hc/da/articles/360007253831-What-is-self-paced-Mastery
- Brilliant design philosophy (VP of Design essay): https://uxdesign.cc/the-key-to-learning-math-and-science-online-is-interactive-play-6ea68ce167fe · learning-interactives role: https://jobs.lever.co/brilliant/9f63e8ed-2f9d-4e28-8a68-6262a0f8f68d
- Duolingo path rationale and backlash: https://blog.duolingo.com/new-duolingo-home-screen-design/ · https://uxdesign.cc/down-the-wrong-path-the-disaster-of-the-latest-duolingo-ui-update-a4cdd1e6ea1c · https://www.nbcnews.com/tech/tech-news/duolingos-update-redesign-luis-von-ahn-interview-rcna44655
- Distill, "Communicating with Interactive Articles": https://distill.pub/2020/communicating-with-interactive-articles/
- Emil Kowalski, "How I built my course platform" (Next.js + MDX + Tailwind + Radix, Comeau-inspired): https://emilkowal.ski/ui/how-i-built-my-course-platform
- Josh Comeau interviews on course building: https://reactiflux.com/transcripts/josh-comeau · https://badass-turbo-2qrf9oi0k-skillrecordings.vercel.app/podcast/course-builders/engaging-learners-with-a-chance-to-struggle-with-josh-w.-comeau
- Explorable explanations exemplars (not fetched; for reference): https://ciechanow.ski · https://maggieappleton.com · https://explorabl.es · https://www.3blue1brown.com

**Stack**
- Next.js MDX guide (Turbopack plugin constraint, dynamic imports, frontmatter): https://nextjs.org/docs/app/guides/mdx
- Next.js 16 overview: https://makerkit.dev/blog/md/tutorials/nextjs-16 · version tracking: https://www.versio.io/de/product-release-end-of-life-eol-vercel-nextjs.html
- Astro 7 release coverage: https://alternativeto.net/news/2026/6/astro-7-0-brings-vite-8-performance-boost-advanced-routing-route-caching-and-ai-features/ · https://astro.build/blog/whats-new-june-2026/ · Astro 6 (live collections lack runtime MDX): https://dev.to/x4nent/astro-6-deep-dive-vite-environment-api-rust-compiler-live-content-collections-and-first-class-bc · content collections: https://docs.astro.build/core-concepts/collections
- Tailwind CSS releases: https://releases.sh/tailwind-css/overview
- ts-fsrs: https://open-spaced-repetition.github.io/ts-fsrs · https://security.snyk.io/package/npm/ts-fsrs
- Node `node:sqlite` stability (RC in v26): https://nodejs.org/download/release/latest-lithium/docs/api/sqlite.html
- Versions: npm registry (`npm view <pkg> version`), queried 2026-11-04.
