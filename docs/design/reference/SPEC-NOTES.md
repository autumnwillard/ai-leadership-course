# Starboard HUD: spec notes for the build

Source of truth: the round 5 demo, built from the parts in this folder (`./build.sh`). `docs/DESIGN.md` now supersedes these notes. The user picked:

- the main starboard from A (the game menu over a neural network);
- the breakdowns from B (mastery rings and weekly rhythm);
- the course map from C (the holo-ring).

These notes are what a build agent needs to carry the look into the Next.js app. Read `AGENTS.md` first, because this Next.js version has breaking changes. The tokens below replace the colour and type sections of `docs/DESIGN.md` and `docs/design-tokens.css` once the user approves.

## 1. Tokens

The app is dark-first ("night"). Daylight remaps the same token names.

| Token | Night | Daylight | Role |
|---|---|---|---|
| `--void` | `#030a13` | `#e8f0f4` | Page ground, near-black navy |
| `--hull` | `#06121f` | `#f5f9fb` | Panel fill |
| `--plate` | `#0d1a28` | `#ffffff` | Reading surface (lesson prose, review card) |
| `--ink` | `#e2eef5` | `#0c1d28` | Prose text |
| `--fg` | `#cfe9f4` | `#0f2836` | UI text |
| `--dim` | `#8eb3c6` | `#405f70` | Secondary text |
| `--cyan` | `#5fe6ff` | `#006a85` | Signal: live, current, interactive, focus |
| `--teal` | `#37dcc0` | `#006b58` | Done / learned |
| `--azure` | `#5aa2ff` | `#1d4fc4` | Secondary structure (decorative rings) |
| `--amber` | `#ffb648` | `#8f4700` | The only warm accent: reviews due, overdue |
| `--edge` | `#2f86a3` | `#4f8597` | Control boundaries (meets 3:1) |
| `--flt` | `#3a7a92` | `#658d9c` | Future nodes and ticks (meets 3:1) |
| `--line` / `--line-2` | cyan at 22% / 10% | `#006a85` at 28% / 14% | Decorative hairlines |
| `--grid` | cyan at 4.5% | `#006a85` at 6% | Grid texture (frames only) |
| `--micro` | `#8eb3c6` at 55% | `#405f70` at 78% | Decorative micro-type only, always `aria-hidden` |
| `--glow` / `--glow-2` | cyan at 55% / 22% | transparent | Bloom layers |
| `--sel-fill` | cyan at 8% | `#006a85` at 7% | Selected or hover fill |

These ratios were computed with the WCAG formula:

- Night:
  - ink on plate 14.9;
  - fg on hull 14.9;
  - dim on plate 7.9;
  - cyan on hull 12.8;
  - cyan on the glow halo (`#0f3348`) 9.0;
  - amber on hull 10.8;
  - edge on hull 4.5;
  - flt on hull 3.9.
- Daylight:
  - ink on plate 17.2;
  - dim on hull 6.4;
  - cyan on void 5.4;
  - amber on hull 6.5;
  - edge on hull 3.9;
  - flt on hull 3.0.

In daylight, `--glow*` go transparent and every `filter:url(#bloom)` is removed. Daylight reads as printed ink, not emitted light.

## 2. Line and glow recipe

- **Lines are 1px everywhere.** In SVG, use `vector-effect: non-scaling-stroke` on rails. The only exceptions are data marks: done ticks are 2.4px, the current tick 3px, gauge segments 5px, and the summary and module rings 7–14px.
- **SVG bloom** goes on lit marks only (done, current, focused):
  ```xml
  <filter id="bloom"><feGaussianBlur stdDeviation="1.2" result="b1"/><feGaussianBlur stdDeviation="5" result="b2"/>
  <feMerge><feMergeNode in="b2"/><feMergeNode in="b1"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  ```
  `#bloom-s` is a single 2.4 blur, for small marks. Never apply it to a whole SVG; apply it to groups of lit marks.
- **CSS glow** is used only for live or selected states:
  - selected text: `text-shadow: 0 0 14px var(--glow), 0 0 2px var(--glow)`;
  - lit edges: `box-shadow: 0 0 10px var(--glow)`;
  - corner ticks: `drop-shadow(0 0 3px var(--glow))`.
- **Frames:**
  - Panels are a 1px `--line` border on `--hull`.
  - The `.ticks` utility draws 9px L-shaped corner ticks in `--cyan` with a pseudo-element gradient.
  - The home hero and its instrument deck share one frame, split by a ticked rail.
- **Things to avoid:**
  - glow, grid, scanlines or motion behind any reading text;
  - glassmorphism blur;
  - glow on more than one focal thing per region;
  - `clip-path` on focusable elements, because it clips the focus ring.

## 3. Type

All four families are on both Google Fonts and Fontsource; use the 5.3.0 variable packages.

| Role | Family | Use |
|---|---|---|
| Menu, HUD, headings | **Jura** (300–700) | Menu items 24–31px uppercase at 0.06em, rising to 0.09em plus weight 600 when selected. Panel titles 12.5–13.5px uppercase at 0.12–0.16em. |
| Wide display | **Saira**, wdth axis | Brand at `font-stretch:125%`, weight 300, tracking 0.32em. Screen titles at 118%, weight 300, 26–34px. Ring labels at 112%. |
| Data | **Kode Mono** (400–600) | Codes (U2.3), counts (9/74), minutes, intervals. Always `tabular-nums`. Never for sentences. |
| Reading and UI copy | **Atkinson Hyperlegible Next** | Lesson prose 18px/1.65 (17px under 560px), measure ≤68ch. Step heading 26px/700. UI copy 14–16px. |

Rules:

- Anything meaningful is 12.5px or larger.
- Micro-type below 12px is decorative and `aria-hidden`.
- The option keys on the Check card ([A]–[D]) use Atkinson bold, not the mono face.

## 4. Components (demo part file → future component)

- **Main menu** (`07-home.js`, `.mi`, `.sel`)
  - It's a vertical list of buttons. Each has a label and one status line with real data.
  - The `.sel` bracket is measured from the active item's rect, moved with `transform`, and given `height` via a 340ms `--ease` transition.
  - Hover and focus both select. ArrowUp and ArrowDown move focus.
  - Activating it runs the **charge** (a `::before` gradient that `scaleX`es 0→1 over 420ms), then the action.
  - Selecting an item sets `data-hl` on the network, which lights that item's part of it.
- **Course network** (`.a-net`)
  - Node positions are computed from `course.yaml` (modules on fixed anchors, lessons on a jittered ring around each). Do this once at build time and ship the coordinates.
  - Node states:
    - done: teal filled with bloom;
    - current: cyan, with a lock-on bracket and two pulse rings;
    - ahead: hollow `--flt`;
    - lab: a diamond;
    - review due: an amber triangle.
  - Your route is a dashed cyan edge (it skips U2.2).
  - The network is an `<svg role="img">` with a text summary. The menu holds the same information.
- **Readout panel** (`.a-read`): shows detail for the selected menu item. The review feed lives here, for Review.
- **Instrument deck** (`.deck`)
  - The **summary ring** has six arc segments, one per objective, each filled to `level/4`. The centre reads "N/6 Proficient+", with the U1 quiz below.
  - There are six **objective gauges**, each with four segments plus the value as text ("3/4"), its name and its level word.
  - The **rhythm waveform** has a spike per session day, sized by minutes and labelled with minutes, plus the day labels. Today is bold cyan. Under it: "3 of 4 sessions · 47 min".
  - No streaks.
- **Holo-ring** (`07-map.js`)
  - There are three focus rings, each a single tab stop with roving focus:
    - the outer ring: 74 lesson ticks, with six block arcs as `role="button"` groups;
    - the middle ring: the selected block's modules, arc fill = done ratio;
    - the inner ring: the selected module's lessons, as segments.
  - Arrows move *and* select. Enter goes one ring inward (and from the inner ring into the detail action). Esc goes one ring outward, then back to home.
  - Every ring has a plain list twin: the module list, the block switcher and the lesson list. The ring is never the only path.
  - The active level shows as a readout under the ring ("Blocks › Modules › Lessons", with the current level bold cyan), and the outer rings dim to 40%.
  - Picking from a panel keeps focus on the picked row. Esc from the panels goes to the matching ring.
  - Labs only dims non-lab ticks, lesson segments, list rows and lab-less modules.
  - Under 500px the ring crops its viewBox and keeps its module codes. Below the ring the order is the block and module panel, then the lesson detail.
- **Module row** (`.mbtn`): code, name, done count, mastery (bar plus words), the diagnostic chip, and a lesson pip strip.
- **Diagnostic chip** (`diagChip`). The demo values are samples: Start here on U2 (in progress), Prioritize on J4 and J5, Suggested skip on J1. Start here (flag, cyan text), Prioritize (flag, cyan border), Suggested skip (skip icon, dashed, dim). Each has an icon and a word. Map these onto the existing `components/course/diagnostic-badge.tsx`.
- **Lesson detail**:
  - status icon and word;
  - Review due chip;
  - module, time, agent-lab tag (`[T]`, `[C]` or `[T/C]`, with icon and word) and diagnostic;
  - one primary action: Continue, Review its card, or Start.
- **Lesson page** (`08-lesson.js`, `04-lesson.css`). The lesson title is the screen's `h1`.
  - The HUD frame takes the header band (grid texture, ticks, a step pip row) and a steps rail.
  - The prose sits on `--plate` with no effects behind it.
  - The Check card is a fieldset with radio labels ([A]–[D]) and a Guess/Unsure/Sure segmented radio group.
  - Feedback gives icon plus word plus explanation. If you answered Sure and were wrong, a "comes back sooner" note follows.
  - The step bar is sticky at the bottom: Back, skewed pips, the label, and Continue.
- **Review card** (`07-review.js`): source chip, question, Show answer (charge), then a fieldset of Again, Hard, Good and Easy, each showing its next interval. After the last card, a queue-clear state.
- **Shell** (`09-shell.js`, `03-shell.css`)
  - A sticky top bar holds the brand (a link home), a rail, breadcrumbs, Back with an `Esc` hint, and toggles for Daylight, Sound (off by default) and Motion.
  - The toggles are `aria-pressed` buttons.

## 5. Motion rules

- Easing is `cubic-bezier(.16,1,.3,1)`.
  - Feedback takes 120–180ms.
  - State changes take 200–340ms (the bracket slide is 340ms).
  - The charge takes 420ms.
  - A screen transition takes about 560ms in total.
- **Screen transition:**
  1. The control charges.
  2. A cyan line draws across the viewport (`scaleX`).
  3. The outgoing screen clips to a centre line (`inset(50% 0 50% 0)`, 180ms).
  4. The incoming screen expands from that line (380ms) with a brief `brightness(1.8)` flash.
  5. Focus moves to the new screen's main control. Going back restores focus to the trigger. A breadcrumb click counts as a back move and trims the history stack.
- **Boot:** it covers the whole home stage (hero and deck). At most 1.5s, once per session (sessionStorage), skippable by any key or click, and never under reduced motion. The bar draws, then panels rise and lines draw in with a 60–70ms stagger.
- **Ambient motion**, which is always the `.amb` class:
  - pulse rings on the current node;
  - three particles along your route;
  - a single 1px sweep line across the network every 11s (no band);
  - a slowly turning dashed ring (90s) and a sweep arc on the map;
  - a scan dot on the waveform.
  - All of it pauses when `document.hidden` and stops under reduced motion or Motion off.
- **Reduced motion:** no boot, no ambient loops, no clip or scale transitions (a 140ms opacity fade instead), and the charge becomes an instant fill. Colour and opacity changes that carry state stay.
- **Sound:** WebAudio blips (hover tick, select sweep, navigate). Off by default and only started from the toggle.

## 6. Screens → real routes

| Demo screen | Route | Notes |
|---|---|---|
| Home / Starboard | `/` (`app/page.tsx`). Under 860px the menu comes first, then a 240px network band, the readout and the deck. | The menu maps to: Continue → the current lesson; Missions → `/map`; Labs → `/labs`; Review → `/review`; Codex → `/glossary`; Progress → `/progress` (planned, SPEC §5) or scroll to the deck. The deck is the dashboard's "skill-map summary" and "weekly rhythm". |
| Course map | `/map` (`app/map/page.tsx`) | The holo-ring plus the list twins. Module rows link to `/m/[module]`, and lesson actions to `/m/[module]/[lesson]`. Labs only filters, a preview of `/labs`. Diagnostic chips read from `getDiagnosticResult()`. |
| Lesson | `/m/[module]/[lesson]` | HUD frame in the header, steps rail and step bar. Read mode in the column. |
| Review | `/review` (`app/review/page.tsx`) | FSRS ratings come from ts-fsrs. Show the real next intervals per rating. |
| Glossary, labs, quiz, settings | `/glossary`, `/labs`, `/m/[module]/quiz`, `/settings` | Not in the demo. Use the panel, list and chip language above. Settings holds the Daylight, Sound and Motion toggles and replaces the top-bar trio on small screens if space is tight. |

## 7. Accessibility checklist (already met in the demo)

- WCAG 2.2 AA contrast (ratios in §1). Every state shows as shape plus word, never colour alone.
- Every SVG chart has `role="img"` and a text title, and every interactive SVG group has a visible-text name. Rings have list twins.
- Keyboard:
  - the menu uses arrows;
  - each ring is one tab stop with arrows inside;
  - Enter goes in and Esc goes out, then back;
  - Esc on an open popover closes only the popover.
- Focus is a 2px `--cyan` outline at a 3px offset. Headings that take programmatic focus suppress the outline.
- No horizontal scroll at 390px. Under 700px the ring labels hide and the list twins carry the names.
- axe (wcag2a through wcag22aa) is clean on all four screens at 1280 and 390, night and day.
