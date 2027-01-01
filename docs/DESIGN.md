# Design System: Starboard HUD

> The authoritative spec for the app's look and behaviour. It replaces "Starboard v1" (2026-11-04). The approved round-5 demo and its build notes are in [`design/reference/`](design/reference/README.md); where they differ from this file, this file wins.
>
> Tokens and utilities live in [`app/globals.css`](../app/globals.css). Shared components live in `components/ui/` and `components/shell/`. Every contrast ratio here was computed with the WCAG 2.x relative-luminance formula ([§2.4](#24-computed-contrast-ratios)), not judged by eye.

## 1. Concept

Starboard is a **sci-fi game main menu** for a course: thin 1px glowing lines, blue/teal/cyan on near-black navy, and a neural network as the backdrop. It is a clean, luminous holographic HUD, not a themed world: no CRT, scanlines, neon-noir or chrome.

**Dark only.** "Night" is the one palette. There is no light theme and no theme toggle.

### 1.1 Principles

1. **Lines, not boxes.** Structure is 1px hairlines, corner ticks and rails. Fills are flat (`--hull`, `--plate`). There are no rounded cards, soft shadows or glass.
2. **Light means live.** Glow, bloom and cyan mark the thing that is live, selected or current. Use at most one focal glow per region.
3. **Reading is sacred.** Lesson prose sits on `--plate` with nothing behind it: no glow, no grid, no motion. Reading comfort outranks spectacle.
4. **Every state is shape plus word.** Colour never carries meaning alone. Done is a filled dot plus "done", a lab is a diamond plus "[T] Terminal", due is a triangle plus "3 due".
5. **Motion is a reward, not a toll.** It runs once and fast, is skippable, and is off under reduced motion or Motion off.
6. **Real data only.** Every number on a screen comes from the learner's progress. No sample values ship.

### 1.2 Do and avoid

| Do | Avoid |
|---|---|
| 1px lines everywhere; `vector-effect: non-scaling-stroke` on SVG rails | Borders thicker than 1px for decoration (data marks are the exception, §3.1) |
| Glow on one live thing per region | Glow on several things in one region, glow behind text |
| Uppercase Jura for menus and panel titles | Uppercase for sentences or body copy |
| Kode Mono for codes, counts and minutes | Mono for sentences ("monospace as a costume") |
| Grid texture inside frames and decorative zones | Grid behind lesson prose, forms or cards with body text |
| Square corners (radius 0–2px) | Rounded cards, pills, glassmorphism, `backdrop-filter` |
| `clip-path` on decorative layers only | `clip-path` on focusable elements (it clips the focus ring) |
| An eyebrow-free heading that is itself the label (`.hud-title`) | A kicker above a heading |

## 2. Colour

### 2.1 The HUD palette

Defined on `:root` in `app/globals.css` §2.1, with `color-scheme: dark`. The root layout also renders `<html class="dark">` and a `color-scheme` meta (`viewport.colorScheme`), so the page is dark before any script runs, with no flash and no theme library.

| Token | Value | Role |
|---|---|---|
| `--void` | `#030a13` | Page ground, near-black navy |
| `--hull` | `#06121f` | Panel fill |
| `--plate` | `#0d1a28` | Reading surface: lesson prose, review card, popovers |
| `--hover` | `#11263a` | Solid hover or pressed surface |
| `--ink` | `#e2eef5` | Prose text |
| `--fg` | `#cfe9f4` | UI text |
| `--dim` | `#8eb3c6` | Secondary text |
| `--cyan` | `#5fe6ff` | Signal: live, current, interactive, focus |
| `--teal` | `#37dcc0` | Done, learned, Mastered |
| `--azure` | `#5aa2ff` | Secondary structure, agent labs, Familiar |
| `--amber` | `#ffb648` | The only warm accent: reviews due, overdue |
| `--red` | `#ff8595` | Errors and wrong answers (always icon plus word) |
| `--violet` | `#b79cff` | Diagrams only ("model") |
| `--edge` | `#2f86a3` | Control boundaries (≥3:1) |
| `--flt` | `#3a7a92` | Future nodes and ticks (≥3:1 on void and hull) |
| `--line` / `--line-2` | cyan at 22% / 10% | Decorative hairlines |
| `--grid` | cyan at 4.5% | Grid texture (frames only) |
| `--micro` | `#8eb3c6` at 55% | Decorative micro-type only, always `aria-hidden` |
| `--glow` / `--glow-2` | cyan at 55% / 22% | Bloom layers |
| `--glow-t` / `--glow-a` | teal / amber at 50% | Teal and amber halos |
| `--sel-fill` | cyan at 8% | Selected or hover fill |
| `--on-cyan` | `#030a13` | Text on a solid `--cyan` fill |
| `--bloom` / `--bloom-s` | `url(#bloom)` / `url(#bloom-s)` | SVG bloom filters (§3.2) |

Tailwind colour utilities exist for the palette: `bg-void`, `bg-hull`, `bg-plate`, `bg-hover`, `text-ink`, `text-dim`, `text-cyan`, `text-teal`, `text-azure`, `text-amber`, `text-red`, `border-edge`, `text-flt`, `border-line`, `border-line-2`, `bg-sel`, `text-on-cyan`.

### 2.2 Semantic aliases (what existing components use)

The Starboard v1 and shadcn names are kept and re-pointed at the palette, so components restyle without renaming. **New code should prefer the palette names**; the aliases exist for compatibility.

| Alias | Points at | Notes |
|---|---|---|
| `--background`, `--surface-0` | `--void` | |
| `--card`, `--surface-1`, `--sidebar` | `--hull` | |
| `--popover`, `--secondary`, `--muted`, `--surface-2` | `--plate` | |
| `--accent`, `--surface-3` | `--hover` | shadcn's `--accent` is the hover surface, not a brand colour |
| `--foreground` | `--ink` | |
| `--fg-secondary`, `--fg-muted`, `--muted-foreground` | `--dim` | |
| `--primary`, `--signal`, `--ring`, `--chart-1` | `--cyan` | `--primary-foreground`, `--signal-foreground` = `--on-cyan` |
| `--ion` | `--azure` | Agent labs |
| `--border`, `--hairline` | `--line` | Decorative; never a control boundary |
| `--input`, `--border-strong` | `--edge` | Control boundaries |
| `--success` / `--warning` / `--danger` / `--info` | teal / amber / red / azure | `*-soft` variants are 10% tints |
| `--mastery-0…4` | dim, dim, azure, cyan, teal | Always with the level bar and word |
| `--where-t` / `--where-c` / `--where-tc` | cyan / azure / fg | Always with `[T]`/`[C]`/`[T/C]`, icon and word |
| `--dx-input/model/tool/context/output/human` | azure / violet / teal / amber / cyan / pink | Diagram strokes, always with a label |

The console island (`.console`: prompt and code blocks) sits on `--console-bg` (`#020810`), a shade below the page ground.

### 2.3 Colour roles

- **Cyan is the only interactive colour.** Links, focus, the selected menu item, the current lesson.
- **Teal means done.** Done lessons, Mastered, completed chains.
- **Amber means "needs you"** and nothing else: reviews due, overdue. Don't use it for decoration or warnings that don't need action.
- **Azure** is secondary structure: decorative rings, prerequisite tracts, agent labs.
- **Red** is for wrong answers and errors only, always with an icon and a word.

### 2.4 Computed contrast ratios

Text needs 4.5:1 (1.4.3); UI boundaries and meaningful graphics need 3:1 (1.4.11). `sel` is `--sel-fill` composited on `--hull`.

| Foreground | on void | on hull | on plate | on hover | on sel |
|---|---|---|---|---|---|
| `--ink` | 16.83 | 15.96 | 14.87 | 13.05 | 13.66 |
| `--fg` | 15.72 | 14.91 | 13.90 | 12.20 | 12.76 |
| `--dim` | 8.91 | 8.45 | 7.87 | 6.91 | 7.23 |
| `--cyan` | 13.48 | 12.79 | 11.92 | 10.46 | 10.95 |
| `--teal` | 11.51 | 10.92 | 10.17 | 8.93 | 9.34 |
| `--azure` | 7.62 | 7.22 | 6.73 | 5.91 | 6.18 |
| `--amber` | 11.39 | 10.80 | 10.07 | 8.84 | 9.25 |
| `--red` | 8.56 | 8.12 | 7.56 | 6.64 | 6.94 |
| `--edge` (non-text) | 4.79 | 4.54 | 4.23 | 3.71 | 3.89 |
| `--flt` (non-text) | 4.14 | 3.93 | 3.66 | 3.21 | 3.36 |

`--on-cyan` on `--cyan`: 13.48. `--micro` on void: 3.34 (decorative only).

To re-check a change, compute `(L1 + 0.05) / (L2 + 0.05)` with sRGB relative luminance, compositing alpha tokens onto their real background first. axe in the e2e suite catches text pairs; non-text pairs need this table.

## 3. Lines, glow and texture

### 3.1 Line weights

- **Lines are 1px everywhere.** In SVG, put `vector-effect: non-scaling-stroke` on rails and edges.
- Data marks are the only exceptions: done ticks 2.4px, the current tick 3px, gauge segments 5px, summary and module rings 7–14px.

### 3.2 Glow recipes

- **SVG bloom** goes on lit marks only (done, current, focused), and on a **group** of lit marks, never a whole SVG. The filters are rendered once in the root layout (`components/ui/svg-defs.tsx`): `#bloom` (1.2 and 5 blur, merged) and `#bloom-s` (2.4 blur, for small marks). Reference them through the variables `filter: var(--bloom)` / `var(--bloom-s)`.
- **CSS glow** is only for live or selected states:
  - selected text: `glow-text` (`text-shadow: 0 0 14px var(--glow), 0 0 2px var(--glow)`);
  - lit edges: `glow-edge` (`box-shadow: 0 0 10px var(--glow)`);
  - corner ticks: `drop-shadow(0 0 3px var(--glow))` (built into `hud-ticks`).

### 3.3 Frames and texture utilities

| Utility / class | What it draws | Rules |
|---|---|---|
| `.hud-panel` | 1px `--line` border on `--hull`, 20px padding | The default container |
| `.hud-title` | Jura 700, 13px, uppercase, 0.14em, cyan | The panel's heading element (h2/h3), not a label above one |
| `hud-ticks` | Four 9px L-shaped cyan corner ticks on `::after` | The one thing to act on in a view. Tune with `--tick-color`, `--tick-size`. Don't use `::after` for anything else on that element |
| `hud-grid` | 32px grid in `--grid` | Frames and decorative zones only |
| `bg-hud-grid` | The same grid with a radial fade | Legacy; prefer `hud-grid` |
| `<HudFrame grid ticks>` | A `--line-2` frame with optional ticks and grid | `components/ui/panel.tsx` |
| `<TickRail lit>` | A ruler rail (ticks every 25, long every 125) with a cyan lit segment | Splits a hero from its deck; `lit` is 0–1 |
| `micro` | Kode Mono 10px, `--micro`, uppercase | Decorative only, always `aria-hidden` |
| `num` | Kode Mono, tabular numerals | Codes, counts, minutes |
| `title-wide` | Saira at 118% width, 300 weight | Screen titles |
| `hud-brackets`, `chamfer*` | Starboard v1 shapes | Legacy: still render, don't use in new work |

## 4. Typography

### 4.1 Families

All are self-hosted Fontsource variable packages (5.3.0), imported once in `app/layout.tsx`. There is no `next/font` and no network fetch.

| Role | Family | Token | Use |
|---|---|---|---|
| Menu, HUD, headings | **Jura** (300–700) | `--font-display`, `font-display` | Menu items 24–31px uppercase at 0.06em (0.09em and 600 when selected). Panel titles 13px uppercase at 0.14em. h1–h3 at 600 |
| Wide display | **Saira** with the `wdth` axis | `--font-wide`, `font-wide` | Brand at `font-stretch: 125%`, 300, tracking 0.32em. Screen titles at 118%, 300, 26–34px. Big readouts (`readout`) at 112% |
| Data | **Kode Mono** (400–600) | `--font-mono`, `font-mono`, `num` | Codes (U2.8), counts (9/84), minutes, intervals. Always tabular. Never sentences |
| Reading and UI copy | **Atkinson Hyperlegible Next** (+ italic) | `--font-sans` | Lesson prose 18px/1.65 (17px under 560px), measure ≤68ch. UI copy 14–16px |
| Code and prompts | **JetBrains Mono** | `--font-code` | `code`, `pre`, `samp`. Prompts are long text and need a code face, not Kode Mono |

### 4.2 Scale and rules

| Token | Size | Use |
|---|---|---|
| `text-label` | 13px / 1.3, 0.14em, 700 | `text-hud` panel titles and section labels |
| `text-caption` | 13px | Metadata only, never paragraphs |
| `text-ui` | 15px | Dense UI, menu status lines |
| `text-body` | 16px | Default UI body |
| `text-prose` | 18px / 1.65 | Lesson prose |
| `text-h3` / `h2` / `h1` | 20 / 26 / 34px | Headings |
| `text-display` | 44px | Rare big readouts |
| `text-menu` | clamp(24px, 2.5vw, 31px) | Game-menu items |

- Anything meaningful is **12.5px or larger**. Micro-type under 12px is decorative and `aria-hidden`.
- `text-hud` is now Jura 700 uppercase (it was mono in v1). `readout` is Saira wide 300.
- The option keys on Check cards ([A]–[D]) use Atkinson bold, not the mono face.
- Use rem sizes so 200% text zoom works.

## 5. Layout and components

### 5.1 App shell: the top bar

`components/shell/site-header.tsx` (server) with two client islands: `crumbs.tsx` and `hud-toggles.tsx`.

- **Order:** brand (`STARBOARD`, Saira 125%, a link home) · a decorative rail · breadcrumbs · Back with an `Esc` hint · the reviews-due chip · Sound / Motion toggles · Settings.
- **Breadcrumbs** (`nav[aria-label=Breadcrumb]`) are derived from the route: `/map` is Missions, `/glossary` Codex, `/labs` Labs, `/review` Review, `/answers` Your answers, `/settings` Settings, `/m/[module]` "U1 Agent craft", and a lesson "U1.5 Title". The last crumb is `aria-current="page"` and truncates with an ellipsis. Separators are CSS with empty alt text (`content: "/" / ""`). A new route gets its crumb in `SECTIONS` in `crumbs.tsx`.
- **Back** goes one level up the crumb trail (not browser history), so it is predictable. **Esc** does the same, unless something else owns the key: a focused input, textarea, select or contenteditable, an open popover or dialog, the boot sequence, or a handler that already called `preventDefault()`. Components that use Esc must call `preventDefault()`. The listener is on `window`, so `document` listeners run first.
- **Reviews due:** an amber `chip chip-due` link to `/review` ("△ 3 due", named "Review: 3 due", so the accessible name contains the visible text (2.5.3)). It's hidden at zero.
- **Toggles** are `aria-pressed` buttons (`.tog`):
  - Sound is off by default and stored in `localStorage["sb-sound"]`.
  - Motion is stored in `localStorage["sb-motion"]` and applied as `html[data-motion="off"]` before first paint by the inline script in `app/layout.tsx` (`PREFS_SCRIPT` in `lib/prefs.ts`). With a system reduced-motion preference, Motion shows off, is `aria-disabled`, and is described as "Off because your system asks for reduced motion".
- **One row from 760px up.** The crumbs give way first: the current page ellipsizes, and under 1088px its ancestors too (full text in `title`). Under 1088px the toggles also drop their switch glyph and show "on" as a solid cyan fill, and under 1024px the rail hides.
- **Small screens:** under 760px the crumbs and Back take a second row (hidden on home) and the Esc hint hides. Under 560px the toggles are icon-only (the word stays as the accessible name) and the due chip shows its icon and count ("Review: 3 due" stays the name).
- **Settings** (`/settings`) hosts the same Sound and Motion as labelled `role="switch"` rows; both share `useHudPrefs()` in `hud-toggles.tsx`, so they stay in sync.
- **"I can't run a terminal"** (`LabsPref`, in Settings and in U0.2's "What you'll need") is stored in `localStorage["sb-labs"]` and applied as `html[data-labs="off"]` by the same script. The server can't know it, so both versions are in the markup, and `.labs-only` / `.nolabs-only` show one. Use those classes for anything that mentions lab time. Labs with a chat version show that one and still count in the times. `LabGate` replaces each of the others with a one-line note and a "Show the lab" button.
- **"In a terminal or an app" / "In a chatbot"** (`LabWhere`, radios at the top of a lab that has an `<InChat>`) is stored in `localStorage["sb-lab-in"]` and applied as `html[data-lab-in="chat"]` by the same script. Both versions are in the markup, and `.in-terminal` / `.in-chat` show one.
- **Skip link** to `#main` is kept, and so is the Settings link.

### 5.2 Home (`/`)

`app/page.tsx` plus `components/home/*`. The data comes from `lib/home.ts` (`getHomeModel`), one read per request over the real progress, mastery, review, diagnostic and glossary data.

**Intro** (`.home-intro`, above the stage): one line on who the course is for and what they'll be able to do, and one on the core path's size and hours and how many lessons are still planned. The numbers are computed. Someone who hasn't chosen a role track is asked there too (`TrackPicker`).

**Weekly job** (`JobStrip`, one `--line` strip between the intro and the stage; rules in `lib/job.ts`). Most days it isn't there. It shows one of two things:

- **The question,** "Did you use AI for “…” this week?" with Yes, Not this week and Change job. It starts three calendar days after they pick or change the job, and comes back a week after each answer, also once the course is finished. Yes counts as activity and offers an optional "What did you have to fix?". Not this week gets a kind reply and a link to U1.2, or to U2.1 once U1.2 is done.
- **The offer** to pick a job, in one line, for someone who has none: learners who started before it existed (marked by migration 0005), or who finished U0.1 without picking. "No thanks" hides it for good, and so does removing the job in Settings.

Each reply replaces the buttons in place and takes the focus.

**Stage** (`.home-stage`, 1280px max, a `--line-2` frame) has three columns: the game menu, the holo brain, and the readout. The brain's canvas runs 4rem under the menu's right edge. From 860 to 1200px the readout moves under the brain so the brain keeps its width. Under 860px it stacks: menu, brain (a square band, at most 26rem tall), legend, readout, deck.

**Game menu** (`GameMenu`, a client island):

- Real links, in this order: **Continue** (or **Start** for a new learner) to the next lesson, **Missions** `/map`, **Labs** `/labs`, **Review** `/review`, **Your answers** `/answers`, **Codex** `/glossary`, **Progress** `#deck` (it scrolls to and focuses the deck until `/progress` exists).
- Each item has a label (Jura, `text-menu`, uppercase) and one status line of real data ("U2.5 Find out what's behind a number · step 2 of 6", "9/34 core lessons · 2 deeper", "3 due" chip). Missions is the only place on home that gives the lesson count.
- **Selection:** hover and focus both select. The bracket (`.gm-sel`) is measured from the item's box and slides with `transform` over 340ms `--ease-hud`. It doesn't animate its first placement. The selected label turns cyan, 600 weight, 0.09em, with `glow-text`.
- **Keys:** ArrowUp and ArrowDown move focus and wrap; Home and End jump. Enter and click **charge** the item, then navigate. Modified clicks (new tab) are left to the browser.
- **Focus indicator:** the standard 2px cyan ring, inset (`outline-offset: -2px`, because the item clips its charge layer), plus an underlined label. Hover can move the bracket elsewhere, so the ring is what marks keyboard focus.
- Selecting an item swaps the **readout** and sets `data-hl` on the brain (`#brain`), which lights a block (§5.3).

**Readout** (`.gm-read`, a `hud-panel`): server-rendered content per command (`components/home/readouts.tsx`), headed by an `h2#gm-read-h`.

- Continue: the lesson code and title, summary, step pips with "Step N of M" and "~X min left" for a started lesson (the step count is the lesson's top-level `<Step>` blocks; time left is pro rata), else the module and minutes; "Agent lab · [T] Terminal"; and a solid Resume/Start/Begin `ChargeLink`. The menu's status line says "step N of M" too.
- Missions: core lessons done per block. Labs: the next lab. Review: due cards with their prompts, or the next due time. Your answers: how many are saved. Codex: the term count. Progress: objectives Proficient+, the quiz, rhythm and the diagnostic result.

**States** (what comes next is decided in `lib/path.ts`, see §5.6):

- **New learner** (nothing opened): "Start", "First mission" U0.2 with Begin, a link to take the diagnostic, empty rings, and "No sessions yet this week".
- **Away** (nothing opened, finished or reviewed for a week or more): "Welcome back", the step they were on by name, or the lesson they finished and the next one, then up to three due cards and a link to Review.
- **Module complete** (the last lesson opened finished the core lessons of its module): "U1 complete · quiz next" (or "next U2.4"), with the quiz or next lesson as the primary action.
- **Choose your track** (the shared lessons are done and no track is chosen): the main action goes to the question in the intro.
- **Course complete** (every core lesson is done): Continue goes to review.
- When the last module opened has unfinished optional lessons, the readout links to them in one line, below the main button.

**Instrument deck** (`InstrumentDeck`, `#deck`, `tabIndex=-1`) shares the stage's frame below a `TickRail` whose lit length is the share of core lessons done.

- Left: the **focus module's** mastery. The focus module is the one of the lesson last opened, or the next module with objectives.
  - A `SummaryRing`: one arc per objective filled to level/4, with "N/M Proficient+" in the centre.
  - One `RingGauge` per objective: four segments, "n/4", the name and the level word.
  - The quiz result.
- Right: the **weekly rhythm**: "3 of 4 active days", the activity count with what it counts, and the `Waveform`. There are no streaks. Use one noun (active days) for the goal everywhere.

### 5.3 The holo brain

`components/home/holo-brain/`: `geometry.ts` and `card-layout.ts` (pure, deterministic, unit-tested), `render.ts` (the canvas2d renderer), `holo-brain.tsx` (the client component) and `lesson-card.tsx` (the card a node opens). Ported from the approved playground renderer, `docs/design/reference/brain-lab2/holo.js`; keep its algorithms and look.

- **Picture:** a rotating point-cloud brain hologram above a projector disc. Canvas2d with a hand-rolled 3D pipeline: a parametric cortex (noise gyri, an open Sylvian fissure), cerebellum and stem; rotation, perspective, and alpha from facing and depth; points batched by colour and alpha level.
- **Settings** (fixed; no on-page controls): 4500 points × the intensity scale (intensity 0.6, so 3510), spin 0.3, tilt 0.2, gyri 0.7, anchor size 1.75, seed 7; scanlines, flicker, projector disc and HUD arcs on. Night only: additive glow throughout.
- **Lessons are anchors**, spread evenly over the visible cortex and the back of the cerebellum, in course order: left hemisphere, then right, then cerebellum. Placement samples candidate points weighted by surface area, then farthest-point seeding, weighted Lloyd relaxation and a repulsion polish give one near-uniform slot per lesson; each part's slots are ordered as a short path (nearest neighbour plus 2-opt), so consecutive lessons sit side by side. Blocks are no longer lobes, so there are no region labels.
- **Marks:**
  - done: a filled `--teal` dot, and the surface points around it light up (with a halo at night);
  - current: a `--cyan` flare with pulse rings and crosshair ticks, and a beam up to a bracketed callout ("NOW ▸ LESSON", the code and title; the code only under 560px);
  - ahead: a hollow ring;
  - lab: a diamond (`--azure` outline when ahead), whatever its state;
  - review due: amber arc brackets around the anchor;
  - module arcs join consecutive lessons of a module on the same part, teal when both ends are done.
- **HUD:** rotating arcs and a tick ring around the brain, and an arc at the lower left that fills with the share of the core path done (no numbers: the menu has them); the projector disc has rings, ticks, a light cone and rising motes.
- **Palette:** read from the CSS tokens with `getComputedStyle`: `--void` ground, `--hull` centre wash, `--fg`, `--dim`, `--edge` for lines and neutral points, `--teal` lit, `--cyan` now, `--azure` labs and accent, `--amber` due. Read once, on mount; there is no day palette.
- **Highlights:** the menu sets `data-hl`; the component maps it to a highlight (a block or a set of lesson keys) and mirrors its name as `data-highlight`. Lit anchors stay bright and their surface points and arcs brighten; the other points, arcs and anchors dim. Each change fades over 300ms (it snaps under reduced motion); the per-point, per-anchor and per-arc dimming is computed once per change (`highlightMask` in `geometry.ts`), and frames only blend two masks.

  | `data-hl` | Lights | `data-highlight` |
  |---|---|---|
  | `continue` | the current lesson's block | the block id |
  | `progress` | the focus module's block | the block id |
  | `missions` | lessons not yet done | `missions` |
  | `labs` | lab lessons | `labs` |
  | `review` | lessons with reviews due | `review` |
  | `answers` | lessons they've written an answer in | `answers` |
  | `codex` | lessons that use glossary terms (`brain.terms`) | `codex` |

  A key set that matches nothing (no reviews due, say) dims the whole brain gently instead (`data-highlight="dim"`), so hover still visibly responds. With no block to light (course done), Continue lights everything (`all`).
- **Interaction:**
  - **Drag** rotates it (pointer only, with a short fling). A press becomes a drag after 5px (10px for touch), and a drag is never a click.
  - **Hover** (mouse): the node gets a cyan ring, a pointer cursor and a tooltip with its code and title, and the spin pauses so it can be clicked.
  - **Click or tap** a node facing the viewer (reach about 31px across for a mouse, 45px for touch; the nearest wins): it locks on and its **lesson card** opens. The lock is four square `--cyan` brackets that close on the node over 260ms, a `--fg` core, and a leader line to the card. Clicking another node swaps the card.
  - **The card** (`.holo-card`): place in the course, Previous/Next/Close, code and title, module, state in words, "Optional" if it's off the core path, minutes, lab tag, "Review due", the summary, and one primary link: Start lesson, Continue lesson or Open again. A lesson that isn't written says so and links to its module instead.
  - While a card is open **the spin stops**; scanlines, disc, motes and HUD arcs carry on. The card stays beside its node, clear of the menu and legend, as you drag, and closes when the node turns to the far side. If the card would cover the "NOW" callout, the callout hides.
  - **Previous/Next** go through the course in order and wrap. The brain turns the lesson to the front over 620ms while the card stays put, so its buttons don't move under the cursor.
  - **Under 860px** the card docks below the brain, over the projector disc, with the line dropping to it.
  - **Close:** the close button, Esc, or a click on empty space.
  - **Motion off:** the lock, the turn and the line snap; each change redraws one still frame.
- **Accessibility:** the wrapper is `role="img"` with an `aria-label`: lessons, done count, the current lesson's code and title, reviews due, "Agent-lab lessons are diamonds". The canvas and tooltip are `aria-hidden`. The menu and readouts carry the same information, and the visible legend (aria-hidden) keys the shapes.
  - The canvas is not a tab stop. **Explore lessons**, a button beside the wrapper that shows only on keyboard focus, opens the card on the current lesson; Previous/Next walk the rest, and a polite live region names each lesson and its state.
  - The card is a non-modal `role="dialog"` named by its heading, outside the `role="img"` element. Focus moves into it when it opens. Closing returns focus to Explore lessons, unless focus has already moved elsewhere on the page.
  - Missions (`/map`) is the full keyboard and screen-reader path to every lesson.
- **Loading:** the server renders the wrapper and a CSS placeholder (the projector-disc rings) at the final size, so nothing shifts. After the boot sequence ends, the component imports `render.ts` and `lesson-card.tsx` (their own chunks, not in the first-paint JS), builds the geometry once (about 30–90ms) and sets `data-ready`. New progress data relights the anchors without a rebuild.
- **Cost:** one canvas at `devicePixelRatio` capped at 2; about 1.5ms per frame at 1280px (p95 under 3ms). The loop runs only while motion is allowed, the tab is visible and the canvas is on screen (IntersectionObserver).

### 5.4 Shared components (`components/ui/`)

| Component | File | Notes |
|---|---|---|
| `buttonClass(variant, size)` / `<Button>` | `button.tsx` | `primary` solid cyan (one per view), `secondary` cyan outline, `ghost` `--edge` outline, `quiet` borderless, `lab` azure. `sm` 36px, `md` 44px, `lg` 52px. Uppercase Jura 700, 0.1em. Disabled swaps to a `--line` outline and `--dim` text, never opacity |
| `<ChargeLink>` | `charge-link.tsx` (client) | A link that runs the charge, then navigates. Use it for a panel's primary action. Supports `#hash` targets |
| `<Panel label meta emphasis as headingLevel>` | `panel.tsx` | A `hud-panel` with a `.hud-title` heading. `emphasis` adds corner ticks |
| `<HudFrame>`, `<TickRail>` | `panel.tsx` | Frames and rails (§3.3) |
| `<RingGauge level name title>` | `instruments.tsx` | One objective: 4 segments plus "n/4", name and level word |
| `<SummaryRing levels value unit label>` | `instruments.tsx` | `role="img"` with `label` |
| `<Waveform days id>` | `instruments.tsx` | Weekly rhythm from `lib/rhythm.ts`. `role="img"` with a per-day sentence |
| `<LevelBar level>` | `instruments.tsx` | Four skewed cells (`.lvl`), aria-hidden; put the word beside it |
| `<Icon name>` | `icon.tsx` | Authored 16px line icons: due, terminal, chat, either, go, back, ok, flag, skip, book, settings |
| `<SvgDefs>` | `svg-defs.tsx` | The bloom filters, once in the layout |
| `.chip`, `.chip-due`, `.chip-signal` | `globals.css` | 1px currentColor chips, Kode Mono 13px, icon plus word |
| `.tog` | `globals.css` | An `aria-pressed` toggle with a switch glyph |

Existing course components (`LabTag`, `LessonStatus`, `MasteryIndicator`, `DiagnosticBadge`) keep their APIs and pick up the palette through the aliases. Phase 2 restyles them.

**The charge** (`lib/charge.ts`): the control's `::before` (a gradient to `--cyan`) scales X from 0 to 1 over 420ms, then the action runs. Under reduced motion or Motion off it fills instantly. `.btn` and `.gm-item` have the layer; add `is-charging` through `charge(el, then)`.

**The weekly job** (`components/course/weekly-job.tsx`): `<WeeklyJob />` is the field with four examples to tap, then the saved job with Change and Remove. `<YourJob>` is the lessons' card: the job and a link to change it in Settings, or the same field when there's none, and always its children below a rule.

### 5.5 Weekly rhythm

`lib/rhythm.ts`. Data is the `activity` table: one row per local day, counting learning actions (steps completed, checks answered, labs reflected on, cards reviewed, and a yes to the weekly question about their job). The goal is `RHYTHM_GOAL = 4` active days.

- **Waveform:** a flat baseline. Each active day gets an ECG-like spike sized by its count, labelled with the count. Quiet past days get a small ripple. The trace and its fill end at today; days still to come are a dashed `--flt` baseline, not recorded zeros. Day labels run Mon–Sun, with today bold cyan and marked by a dashed line.
- **The rider dot follows the trace.** Its CSS `offset-path` is a prefix of the trace's own path data (`--wave-path`, from Monday to today's peak, or today's ripple on a quiet day), so it climbs and drops with each spike. It rides over 85% of a 5s loop, then holds on today. With reduced motion or Motion off it has no animation and rests on today (`offset-distance: 100%`).

### 5.6 Route mapping (phase 2)

Restyle these routes with the components above and the demo parts in `design/reference/`:

| Route | Design | Notes |
|---|---|---|
| `/` | §5.2 | Done in phase 1 |
| `/map` (Missions) | One server-rendered list of plain links; no graphic | It replaced a holo-ring whose rings nobody could read. Progress in words over a `TickRail`; a "Pick up here" strip with the view's one primary button (Start / Continue, or Go to Review when every core lesson is done); jump links to each block with core lessons done/total; a legend for the status glyphs; then every block > module > lesson in course order. A lesson is one link at least 40px tall: glyph, code, title, "Optional" if it's off the core path, lab tag, reading and lab minutes. The current lesson says "Up next" or "In progress" and has `aria-current="step"`. Unwritten lessons are dimmed to `--dim` and say "Coming later" (once at module level when none are written); they are never the current lesson. Keep the perf fix (one progress read, one Suspense, light fallback, CSS glyphs; `docs/perf-analysis.md`). Diagnostic chips from `getDiagnosticResult()` |
| `/m/[module]` | Module header in a `HudFrame`, module rows, objective gauges (`RingGauge`) | Hours and "N/M core lessons done" count the core path; deeper lessons are counted beside it. Rows and objectives taught only in deeper lessons say "Go deeper" |
| `/m/[module]/[lesson]` | `08-lesson.js`, `04-lesson.css` | A HUD frame in the header band (grid texture, ticks) and an "In this lesson" rail that links to every step. Prose on `--plate`, nothing behind it. **The whole lesson is on the page and nothing is gated:** no placeholder lines, no button to get more. Each step fades in the first time it's scrolled to. The current step follows the scroll, and the furthest one is saved, so a return visit offers "Jump back in". The bar sticks to the bottom: pips and step name, **Mark complete** (always available, then "Completed · Undo") and **Next lesson**. A lesson off the core path has an "Optional" chip in its header. Previous and next, by name, close the page; from a core lesson they follow the core path, and from an optional one they go through the module in order. Below them, a closed "5 optional lessons in U2" list links the module's other optional lessons. On the last core lesson it's open and says they can be skipped. From a module's last core lesson on, the quiz is linked as well. An unwritten lesson's page says so in one sentence and links on. Check card: fieldset, [A]–[D] radio labels, a Guess/Unsure/Sure segmented radio group, and feedback as icon plus word plus explanation |
| `/review` | `07-review.js` | Source chip, question, Show answer (charge), then Again/Hard/Good/Easy each with its real next interval, then a queue-clear state |
| `/answers` (Your answers) | The weekly job's log, then one panel per module, in course order, then answers whose lesson is gone | Each answer has its lesson, the prompt as it was, the text on `--plate`, and when it last changed, then Copy, Open in lesson and Delete. Delete asks first, in place, with focus on "Keep it"; Esc keeps it too. The log is compact: date, used AI or not, the job, what they fixed, and Delete. "Copy all as Markdown" sits above the panels and covers both. The empty state says where answers come from and links to the first exercise |
| `/glossary` (Codex), `/labs`, `/m/[module]/quiz`, `/settings` | Panels, lists and chips from §5.4 | Settings also hosts the role track, the weekly job, Sound, Motion and "I can't run a terminal". The quiz asks about the core lessons, and about deeper ones once they're finished. One finished run at 80% is a pass, and a worse retake never undoes it: every quiz status says passed or not, with the best and last scores (`quizStanding` in `lib/quiz.ts`) |

**The core path** (`lib/path.ts`, pure and unit-tested): every written lesson is on it unless module.yaml says `deeper: true` or it's in a role track the learner didn't choose. It decides what comes next, what counts as done, and which quiz questions are asked. Someone who left a deeper lesson unfinished is offered that one first. Nothing is locked or hidden. The rest come last in their module, under an "Optional lessons" heading on the module page and Missions, and carry the word "Optional" (`DeeperTag`) everywhere else, never color alone. `lib/path.test.ts` checks the order.

Keep each screen's existing behaviour, keyboard shortcuts (with the SC 2.1.4 off switch) and test hooks while restyling.

## 6. Motion

### 6.1 Tokens

- **Easing:** `--ease-hud` = `cubic-bezier(.16,1,.3,1)`.
- **Durations:** feedback 120–180ms (`--dur-fast` 140); state changes 200–340ms (`--dur-base` 200, `--dur-slow` 340: the bracket); the charge `--dur-charge` 420ms; a screen transition about 560ms.
- The motion policy zeroes every `--dur-*`.

### 6.2 The charge

See §5.4. It's the shared "select" moment: one authored animation, not scattered effects.

### 6.3 Boot (home only)

`components/home/boot-sequence.tsx`.

- It covers the home stage and deck: a cyan line draws, two micro lines fade in, then the menu, readout and deck rise with a 70ms stagger.
- It runs once per session (`sessionStorage["sb-boot"]`), lasts at most 1.5s, and any key or click skips it (Tab moves to its Skip button). It never runs under reduced motion or Motion off.
- The inline head script adds `html.boot-pending` before first paint, so nothing flashes. CSS ends it by itself even if JS never runs.

### 6.4 Ambient motion

Ambient motion is always the `.amb` class:

- the waveform rider.

The holo brain (§5.3) is the one exception: its canvas loop isn't CSS, so `holo-brain.tsx` follows the same rules in JS. It pauses while the tab is hidden or the canvas is off screen, and stops under reduced motion or Motion off.

It pauses while the tab is hidden (`html.is-hidden`) and stops entirely under reduced motion or Motion off. Don't add ambient loops elsewhere without the `.amb` class.

### 6.5 Sound

`lib/sound.ts`: WebAudio-generated blips, with no files.

- `sfx.tick` plays on selection, `sfx.select` on the charge, `sfx.navigate` on navigation and back, and `sfx.boot` with the boot.
- Sound is off by default. The AudioContext is created only after a user gesture.

### 6.6 Reduced motion

`app/globals.css` §7. Under `prefers-reduced-motion: reduce` **or** `html[data-motion="off"]`:

- there is no boot and no ambient loop;
- every animation and transition collapses to 0.01ms;
- the charge fills instantly;
- the bracket jumps instead of sliding;
- the rider rests at today;
- the holo brain draws one still frame at a 3/4 angle and runs no loop; dragging still turns it.

Colour and opacity changes that carry state stay. JS checks `motionOK()` from `lib/prefs.ts`.

## 7. Accessibility rules (WCAG 2.2 AA)

- **Contrast:** use the pairs in §2.4. axe (wcag2a through wcag22aa) must be clean on every page; the smoke list covers it.
- **Never colour alone.** States are shape plus word: the level bar plus "Familiar"; a diamond plus "[T] Terminal"; a triangle plus "3 due"; a filled node plus the legend.
- **Charts and SVG:** `role="img"` with a text title or label. Interactive SVG groups have visible-text names. Every visual has a list or text twin (the menu and readouts for the brain, gauge words for rings, the per-day sentence for the waveform).
- **Keyboard:**
  - everything is operable;
  - menus use arrows plus Home/End;
  - a ring or graph is one tab stop with arrows inside;
  - Enter goes in and Esc goes out, then back;
  - Esc on an open popover closes only the popover.
- **Focus** is a 2px `--cyan` outline at a 3px offset everywhere (`:focus-visible`). Custom indicators (the menu bracket) must be at least as visible. Headings and regions that take programmatic focus (`tabIndex=-1`) suppress the outline; use `data-focus-quiet` on other elements for that. Never put `clip-path` on focusable elements.
- **Targets:** at least 24×24px (2.5.8); toggles and buttons are 36–44px.
- **Motion:** §6.6. Boot and ambient motion are skippable and off under reduced motion.
- **Text:** meaningful text is ≥12.5px, in rem. Micro-type is `aria-hidden`.
- **No horizontal scroll at 390px** (checked by `home.spec.ts` and `header-nav.spec.ts`).
- **Single-key shortcuts** must be able to be turned off (SC 2.1.4). Arrows, Esc and Enter are not single-character keys.

## 8. Performance rules

`docs/perf-analysis.md` documents the fixes. Don't regress them.

- Prefer server components and CSS. A client island should hold only interaction state: the menu selection, toggles, the boot.
- Draw repeated decorations as single paths. Repeated icons are CSS-mask glyphs (`glyph-*`) or `<Icon>`, not lucide-react, on long lists.
- One progress read per request (`cache()` per request); `getReviewSummary` is shared by the top bar and the page.
- Data that depends only on content is `"use cache"`.
- No new runtime dependencies for visuals: no motion library or WebGL. The holo brain is the only canvas: hand-written canvas2d, loaded lazily, with its geometry built once per data change and a per-frame budget of a few ms (§5.3).

## 9. Files

| File | What |
|---|---|
| `app/globals.css` | Tokens (§2), aliases, utilities (§3), components (`.btn`, `.chip`, `.tog`, `.gauge`, `.wave`, top bar), motion policy (§6.6) |
| `app/layout.tsx` | Fonts, `PREFS_SCRIPT`, `SvgDefs`, skip link, top bar |
| `components/shell/` | `site-header.tsx`, `crumbs.tsx`, `hud-toggles.tsx` |
| `components/ui/` | `button.tsx`, `panel.tsx`, `instruments.tsx`, `icon.tsx`, `svg-defs.tsx`, `charge-link.tsx` |
| `components/home/` | `game-menu.tsx`, `readouts.tsx`, `job-strip.tsx`, `holo-brain/` (§5.3), `instrument-deck.tsx`, `boot-sequence.tsx`, `home.css` |
| `lib/` | `home.ts` (home data), `path.ts` (the core path), `job.ts` (the weekly job), `rhythm.ts`, `prefs.ts`, `sound.ts`, `charge.ts` |
| `docs/design/reference/` | The round-5 demo sources and SPEC-NOTES (reference only) |
