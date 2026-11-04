# Design System: Starboard

> **v1, 2026-11-04.** The visual language for the AI Leadership course app. It sits on top of [`SPEC.md`](../SPEC.md) and [`research/ui.md`](research/ui.md) (IA, routes, wireframes, stack) and is meant to be implemented as written.
> Tokens live in [`design-tokens.css`](design-tokens.css), which is a paste-ready Tailwind v4 file. Every contrast ratio in this doc was computed with the WCAG 2.x relative-luminance formula ([Appendix A](#appendix-a-contrast-checker)), not estimated by eye.

---

## 1. Concept and mood

**Starboard** is a calm bridge console for focused learning. Think of the quiet hour on a starship bridge: dark instrument panels, a few precise lights that mean something, readable readouts, and a crew member doing careful work. It is not a battle HUD. The learner spends about 20 hours here in 10–15 minute sessions, so reading comfort outranks spectacle every time.

The sci-fi comes from **structure, not effects**: cut corners, corner brackets, mono HUD labels, a hairline grid in empty space, and a single cyan "signal" color that marks what is live. The lesson text itself looks like a well-set book page that happens to sit inside a console.

### 1.1 Principles

1. **Read first, signal second.** The reading column (lesson prose, check feedback, Ask cards) is a quiet zone. It gets solid surfaces, no grid, no glow and no animation behind text. HUD styling lives in the frame around content, never on top of it.
2. **Glow is information, not decoration.** Only things that are live, focused, current or newly changed may glow. Examples are the running lab, the current step, the recommended next node and a focused control. If everything glows, nothing does. The light theme has no glow at all, only crisp 1px edges.
3. **Frame, don't fill.** Panels are flat surfaces with hairline edges, cut corners and corner brackets. Avoid gradients on surfaces, glassmorphism blur stacks and textured backgrounds.
4. **Every state says it three ways.** Color, plus a shape or icon, plus a text label. Mastery uses pip count, color and a word. Lab tags use `[T]`, color, an icon and a word. Feedback uses an icon, color and "Correct" or "Not quite".
5. **Motion confirms, never performs.** Animation tells you what changed and where to look next, in 200 ms or less for UI and 420 ms for a step reveal. Ambient motion is allowed only in decorative zones and stops completely under reduced motion.

### 1.2 Do and avoid

| Do | Avoid |
|---|---|
| Solid dark navy surfaces (`#0A0F1A` → `#1E2A40`) with a clear lightness step per level | Pure black `#000`, which causes halation with light text and kills depth |
| One accent (cyan **signal**) for "interactive or live", and a second (violet **ion**) reserved for agent labs, chat and the model | Neon rainbow, or a different color for every component |
| Mono uppercase HUD labels for short section names ("CONTINUE", "MISSION PARAMETERS") | Uppercase or mono for sentences, form labels or anything over about 4 words |
| Oxanium display face for headings ≥ 20px and big numeric readouts | Display face for body text, buttons or anything under 20px |
| Cut corners via the `chamfer` utility on panels, cards and primary buttons | `clip-path` directly on a focusable element (it clips the focus ring) |
| Grid backdrop on the dashboard header band, map canvas and empty states | Grid, scanlines, noise or glow behind body copy |
| Corner brackets to mark "this is the thing to act on" | Brackets on every card (then they stop meaning anything) |
| Prompt and code blocks as a dark **console island** in both themes | Light-gray code blocks that look like disabled inputs |

Scanlines, CRT curvature, flicker, chromatic aberration, glitch text and typing effects on lesson content are **out of scope entirely**.

---

## 2. Color

### 2.1 Themes

- **Night bridge (dark) is the primary theme.** It is the design-first theme and the default (`defaultTheme="dark"`). Settings offers *Night bridge*, *Daylight console* and *Match system*.
- **Daylight console (light)** is a full peer, not an afterthought. It uses the same hues, deepened to pass on white. It has no glow, and elevation is shown with soft shadows. Prompt and code blocks stay dark (console islands).
- Switching is handled by `next-themes` with `attribute="class"` (`.dark` on `<html>`) and `disableTransitionOnChange`, so the theme swap doesn't animate.

### 2.2 Neutral and surface tokens

| Token | Role | Dark hex | Dark OKLCH | Light hex | Light OKLCH |
|---|---|---|---|---|---|
| `--background` (`surface-0`) | App canvas | `#0A0F1A` | `oklch(16.9% 0.025 265.2)` | `#F3F6FA` | `oklch(97.2% 0.006 255.5)` |
| `--surface-1` / `--card` | Cards, panels, rails | `#101826` | `oklch(20.9% 0.030 261.2)` | `#FFFFFF` | `oklch(100% 0 0)` |
| `--surface-2` / `--popover` `--muted` `--secondary` | Raised: popovers, wells, secondary buttons | `#162033` | `oklch(24.4% 0.039 262.6)` | `#EAEFF6` | `oklch(95.0% 0.011 256.7)` |
| `--surface-3` / `--accent` (shadcn) | Hover and pressed only | `#1E2A40` | `oklch(28.5% 0.044 262.0)` | `#DFE6F0` | `oklch(92.3% 0.016 257.2)` |
| `--console-bg` | Prompt and code islands | `#070B13` | `oklch(14.9% 0.019 262.4)` | `#0E1626` | `oklch(20.1% 0.034 263.4)` |
| `--border` (`hairline`) | Decorative dividers and panel edges | `#243049` | `oklch(31.1% 0.048 264.2)` | `#D3DBE7` | `oklch(88.9% 0.019 258.4)` |
| `--input` (`border-strong`) | Boundaries of controls (inputs, checkboxes, switch track, outline buttons) | `#6B7B9A` | `oklch(58.2% 0.052 263.5)` | `#6E7B91` | `oklch(58.0% 0.037 261.0)` |
| `--foreground` | Primary text | `#E6EDF7` | `oklch(94.4% 0.015 257.2)` | `#0B1424` | `oklch(19.2% 0.035 261.3)` |
| `--fg-secondary` | Secondary text, HUD labels | `#AAB7CC` | `oklch(77.6% 0.033 260.0)` | `#384861` | `oklch(39.9% 0.047 259.2)` |
| `--fg-muted` / `--muted-foreground` | Metadata, hints, placeholders | `#8D9AB2` | `oklch(68.4% 0.038 262.7)` | `#525F75` | `oklch(48.3% 0.039 260.9)` |

**Rule:** `--border` is decorative and is never the only boundary of an interactive control. Controls use `--input`, which is at least 3:1 on every surface.

### 2.3 Accent, status and focus tokens

| Token | Meaning | Dark | Light | On-color text (dark / light) | Soft tint (dark / light) |
|---|---|---|---|---|---|
| `--signal` = `--primary` | **Accent.** Interactive, current, live. Links, primary buttons, current step, progress fill | `#3DD6E8` `oklch(80.6% 0.125 206.8)` | `#006F82` `oklch(49.9% 0.088 215.0)` | `#04111A` / `#FFFFFF` | `#163341` / `#E6F1F3` |
| `--signal-hover` | Hover on filled signal | `#6BE3F0` | `#005A6A` | same | – |
| `--ion` | **Accent-2.** Agent labs, chat, "the model". Never used for generic UI | `#B79CFF` `oklch(75.5% 0.141 295.4)` | `#5B3FD6` `oklch(49.6% 0.217 283.6)` | `#120A2A` / `#FFFFFF` | `#272A44` / `#EFECFB` |
| `--success` | Correct, saved, done | `#4ADE8B` `oklch(80.2% 0.172 154.6)` | `#137A3B` `oklch(51.0% 0.131 150.5)` | – | `#183434` / `#E7F2EB` |
| `--warning` | Caution, planted trap, stale fact | `#FFA24C` `oklch(79.1% 0.149 60.4)` | `#A34E00` `oklch(52.1% 0.134 52.1)` | – | `#312B2B` / `#F6EDE6` |
| `--danger` = `--destructive` | Incorrect, error, destructive action | `#FF6E7F` `oklch(72.0% 0.177 15.6)` | `#BF1D38` `oklch(52.1% 0.193 19.6)` | `#1A0408` / `#FFFFFF` | `#312432` / `#F9E8EB` |
| `--info` | Neutral notice, tip | `#6AAEFF` `oklch(74.0% 0.137 253.8)` | `#1F5FC4` `oklch(50.5% 0.171 259.6)` | – | `#1D2D44` / `#E9EFF9` |
| `--ring` | Focus ring ("lock-on") | `#7FEBF7` `oklch(88.0% 0.101 204.9)` | `#0A6E9E` `oklch(51.1% 0.111 238.1)` | – | – |

> **Naming trap:** in shadcn/ui, `--accent` is the subtle **hover surface** used by menus and list items. It is not the brand accent. Keep shadcn's meaning (`--accent` = `--surface-3`). The brand accent is `--signal` (mapped to `--primary`), and the second accent is `--ion`.

Soft tints are the base color mixed into `--surface-1` (14% in dark, 10% in light). They are used for badge, callout and selected-row backgrounds. Text on a soft tint is either `--foreground` or the matching base color, and both are verified.

### 2.4 Mastery ladder

Mastery is **never conveyed by color alone**. Each level has a pip count (0–4 of 4 filled), a word, and for Mastered a star glyph.

| Level | Token | Dark | Light | Pips | Glyph | Label |
|---|---|---|---|---|---|---|
| Not started | `--mastery-0` | `#6B7A96` | `#7A879C` | ○○○○ (outlines only) | – | "Not started" |
| Attempted | `--mastery-1` | `#8C9AC2` | `#6070A0` | ●○○○ | – | "Attempted" |
| Familiar | `--mastery-2` | `#5AA9FF` | `#2563D9` | ●●○○ | – | "Familiar" |
| Proficient | `--mastery-3` | `#3DD6E8` | `#00808F` | ●●●○ | – | "Proficient" |
| Mastered | `--mastery-4` | `#FFC94A` | `#8F5A00` | ●●●● | `Star` (filled) | "Mastered" |

The hue climbs from cool slate through blue and cyan to gold, so the order reads even in grayscale because lightness rises in dark mode. Pips are 3:1 or better against `--surface-1` and `--surface-2` in both themes. Only Mastered uses its color as text (on a soft gold chip); the other labels are `--foreground`.

### 2.5 Agent-lab "where" tags

Tags are **categories, not states**, so they are drawn differently from status badges: an outlined, bracketed mono chip, not a filled pill.

| Tag | Token | Dark | Light | Chip text | Icon (lucide) |
|---|---|---|---|---|---|
| `[T]` Terminal | `--where-t` "phosphor" | `#B5E35A` | `#44700A` | `[T] TERMINAL` | `SquareTerminal` |
| `[C]` Chat | `--where-c` (= ion) | `#B79CFF` | `#5B3FD6` | `[C] CHAT` | `MessageSquareText` |
| `[T/C]` Either | `--where-tc` (neutral) | `#AAB7CC` | `#384861` | `[T/C] EITHER` | `ArrowLeftRight` |

The `[T/C]` chip border is split: left half `--where-t`, right half `--where-c` (two `linear-gradient` border-images, or two absolutely positioned 50% spans). This is decorative; the text says "EITHER".

### 2.6 Diagram semantics

These hues follow `ui.md`'s "consistent visual language for AI concepts". They are applied to **node strokes, edge colors and a small icon**. Labels are always text in `--foreground`, and fills stay `--card`.

| Concept | Token | Dark | Light | Icon |
|---|---|---|---|---|
| Prompt / input | `--dx-input` | `#6AAEFF` | `#1F5FC4` | `TextCursorInput` |
| Model | `--dx-model` | `#B79CFF` | `#5B3FD6` | `Cpu` |
| Tool | `--dx-tool` | `#B5E35A` | `#44700A` | `Wrench` |
| Retrieved context | `--dx-context` | `#FFC94A` | `#8F5A00` | `LibraryBig` |
| Output | `--dx-output` | `#3DD6E8` | `#006F82` | `FileDown` |
| Human-in-the-loop | `--dx-human` | `#F59AD3` | `#A3287A` | `User` |

### 2.7 Charts

shadcn `--chart-1..5` are signal, ion, gold, info blue and success green (in that order). Charts must also follow the rules in §9: every series is labeled directly or has a legend with shape markers, and the heatmap has a table alternative.

### 2.8 Computed contrast ratios

Every pair the UI uses is listed below. **All 192 pairs in the generated tables pass WCAG 2.2 AA**: text needs 4.5:1 (SC 1.4.3), and non-text UI such as control boundaries, focus rings, pips and icons needs 3:1 (SC 1.4.11). Large text (≥ 24px, or ≥ 18.66px bold) only needs 3:1, but we hold all text to 4.5:1 so no exception tracking is needed.

#### Night bridge (dark): text pairs (1.4.3, min 4.5:1)

| Foreground | Background | Ratio | Min | Result |
|---|---|---|---|---|
| `--foreground` #E6EDF7 | `--background` #0A0F1A | 16.26:1 | 4.5:1 | Pass |
| `--foreground` #E6EDF7 | `--surface-1 / --card` #101826 | 15.09:1 | 4.5:1 | Pass |
| `--foreground` #E6EDF7 | `--surface-2` #162033 | 13.83:1 | 4.5:1 | Pass |
| `--foreground` #E6EDF7 | `--surface-3 (hover)` #1E2A40 | 12.20:1 | 4.5:1 | Pass |
| `--fg-secondary` #AAB7CC | `--background` #0A0F1A | 9.45:1 | 4.5:1 | Pass |
| `--fg-secondary` #AAB7CC | `--surface-1 / --card` #101826 | 8.77:1 | 4.5:1 | Pass |
| `--fg-secondary` #AAB7CC | `--surface-2` #162033 | 8.04:1 | 4.5:1 | Pass |
| `--fg-secondary` #AAB7CC | `--surface-3 (hover)` #1E2A40 | 7.09:1 | 4.5:1 | Pass |
| `--fg-muted` #8D9AB2 | `--background` #0A0F1A | 6.75:1 | 4.5:1 | Pass |
| `--fg-muted` #8D9AB2 | `--surface-1 / --card` #101826 | 6.27:1 | 4.5:1 | Pass |
| `--fg-muted` #8D9AB2 | `--surface-2` #162033 | 5.74:1 | 4.5:1 | Pass |
| `--fg-muted` #8D9AB2 | `--surface-3 (hover)` #1E2A40 | 5.07:1 | 4.5:1 | Pass |
| `--signal (--primary)` #3DD6E8 | `--background` #0A0F1A | 10.93:1 | 4.5:1 | Pass |
| `--signal (--primary)` #3DD6E8 | `--surface-1 / --card` #101826 | 10.15:1 | 4.5:1 | Pass |
| `--signal (--primary)` #3DD6E8 | `--surface-2` #162033 | 9.30:1 | 4.5:1 | Pass |
| `--signal (--primary)` #3DD6E8 | `--surface-3 (hover)` #1E2A40 | 8.20:1 | 4.5:1 | Pass |
| `--signal-foreground` #04111A | `--signal (--primary)` #3DD6E8 | 10.89:1 | 4.5:1 | Pass |
| `--signal-foreground` #04111A | `--signal-hover` #6BE3F0 | 12.61:1 | 4.5:1 | Pass |
| `--ion` #B79CFF | `--background` #0A0F1A | 8.40:1 | 4.5:1 | Pass |
| `--ion` #B79CFF | `--surface-1 / --card` #101826 | 7.80:1 | 4.5:1 | Pass |
| `--ion` #B79CFF | `--surface-2` #162033 | 7.15:1 | 4.5:1 | Pass |
| `--ion-foreground` #120A2A | `--ion` #B79CFF | 8.36:1 | 4.5:1 | Pass |
| `--ion` #B79CFF | `--ion-soft` #272A44 | 6.14:1 | 4.5:1 | Pass |
| `--success` #4ADE8B | `--surface-1 / --card` #101826 | 10.26:1 | 4.5:1 | Pass |
| `--success` #4ADE8B | `--surface-2` #162033 | 9.40:1 | 4.5:1 | Pass |
| `--success` #4ADE8B | `--success-soft` #183434 | 7.67:1 | 4.5:1 | Pass |
| `--warning` #FFA24C | `--surface-1 / --card` #101826 | 8.91:1 | 4.5:1 | Pass |
| `--warning` #FFA24C | `--surface-2` #162033 | 8.17:1 | 4.5:1 | Pass |
| `--warning` #FFA24C | `--warning-soft` #312B2B | 6.97:1 | 4.5:1 | Pass |
| `--danger` #FF6E7F | `--surface-1 / --card` #101826 | 6.60:1 | 4.5:1 | Pass |
| `--danger` #FF6E7F | `--surface-2` #162033 | 6.04:1 | 4.5:1 | Pass |
| `--danger` #FF6E7F | `--danger-soft` #312432 | 5.45:1 | 4.5:1 | Pass |
| `--info` #6AAEFF | `--surface-1 / --card` #101826 | 7.72:1 | 4.5:1 | Pass |
| `--info` #6AAEFF | `--surface-2` #162033 | 7.07:1 | 4.5:1 | Pass |
| `--info` #6AAEFF | `--info-soft` #1D2D44 | 6.03:1 | 4.5:1 | Pass |
| `--foreground` #E6EDF7 | `--success-soft` #183434 | 11.28:1 | 4.5:1 | Pass |
| `--foreground` #E6EDF7 | `--warning-soft` #312B2B | 11.79:1 | 4.5:1 | Pass |
| `--foreground` #E6EDF7 | `--danger-soft` #312432 | 12.47:1 | 4.5:1 | Pass |
| `--foreground` #E6EDF7 | `--info-soft` #1D2D44 | 11.79:1 | 4.5:1 | Pass |
| `--foreground` #E6EDF7 | `--signal-soft` #163341 | 11.25:1 | 4.5:1 | Pass |
| `--destructive-foreground` #1A0408 | `--destructive` #FF6E7F | 7.31:1 | 4.5:1 | Pass |
| `--where-t` #B5E35A | `--surface-1 / --card` #101826 | 11.94:1 | 4.5:1 | Pass |
| `--where-t` #B5E35A | `--where-t-soft` #27342D | 8.73:1 | 4.5:1 | Pass |
| `--where-c` #B79CFF | `--surface-1 / --card` #101826 | 7.80:1 | 4.5:1 | Pass |
| `--where-c` #B79CFF | `--where-c-soft` #272A44 | 6.14:1 | 4.5:1 | Pass |
| `--where-tc` #AAB7CC | `--surface-1 / --card` #101826 | 8.77:1 | 4.5:1 | Pass |
| `--mastery-4` #FFC94A | `--surface-1 / --card` #101826 | 11.61:1 | 4.5:1 | Pass |
| `--mastery-4` #FFC94A | `--mastery-4-soft` #31312B | 8.54:1 | 4.5:1 | Pass |
| `--signal (--primary)` #3DD6E8 | `--signal-soft` #163341 | 7.56:1 | 4.5:1 | Pass |
| `--fg-secondary` #AAB7CC | `--signal-soft` #163341 | 6.54:1 | 4.5:1 | Pass |
| `--fg-secondary` #AAB7CC | `--ion-soft` #272A44 | 6.90:1 | 4.5:1 | Pass |
| `--foreground` #E6EDF7 | `--ion-soft` #272A44 | 11.87:1 | 4.5:1 | Pass |
| `--fg-secondary` #AAB7CC | `--warning-soft` #312B2B | 6.85:1 | 4.5:1 | Pass |
| `--foreground` #E6EDF7 | `--mastery-4-soft` #31312B | 11.11:1 | 4.5:1 | Pass |
| `--danger` #FF6E7F | `--background` #0A0F1A | 7.11:1 | 4.5:1 | Pass |
| `--success` #4ADE8B | `--background` #0A0F1A | 11.05:1 | 4.5:1 | Pass |
| `--warning` #FFA24C | `--background` #0A0F1A | 9.60:1 | 4.5:1 | Pass |
| `--info` #6AAEFF | `--background` #0A0F1A | 8.31:1 | 4.5:1 | Pass |
| `--where-t` #B5E35A | `--background` #0A0F1A | 12.86:1 | 4.5:1 | Pass |
| `--where-c` #B79CFF | `--background` #0A0F1A | 8.40:1 | 4.5:1 | Pass |
| `--mastery-4` #FFC94A | `--background` #0A0F1A | 12.50:1 | 4.5:1 | Pass |
| `console text` #D8E3F2 | `--console-bg` #070B13 | 15.18:1 | 4.5:1 | Pass |
| `console comment` #8D9AB2 | `--console-bg` #070B13 | 6.94:1 | 4.5:1 | Pass |
| `--mastery-4` #FFC94A | `--surface-2` #162033 | 10.64:1 | 4.5:1 | Pass |
| `--where-t` #B5E35A | `--surface-2` #162033 | 10.94:1 | 4.5:1 | Pass |
| `--dx-human` #F59AD3 | `--surface-1 / --card` #101826 | 8.85:1 | 4.5:1 | Pass |
| `--dx-human` #F59AD3 | `--surface-2` #162033 | 8.11:1 | 4.5:1 | Pass |

#### Night bridge (dark): non-text UI pairs (1.4.11, min 3:1)

| Foreground | Background | Ratio | Min | Result |
|---|---|---|---|---|
| `--input (--border-strong)` #6B7B9A | `--background` #0A0F1A | 4.49:1 | 3:1 | Pass |
| `--input (--border-strong)` #6B7B9A | `--surface-1 / --card` #101826 | 4.17:1 | 3:1 | Pass |
| `--input (--border-strong)` #6B7B9A | `--surface-2` #162033 | 3.82:1 | 3:1 | Pass |
| `--input (--border-strong)` #6B7B9A | `--surface-3 (hover)` #1E2A40 | 3.37:1 | 3:1 | Pass |
| `--ring` #7FEBF7 | `--background` #0A0F1A | 13.80:1 | 3:1 | Pass |
| `--ring` #7FEBF7 | `--surface-1 / --card` #101826 | 12.81:1 | 3:1 | Pass |
| `--ring` #7FEBF7 | `--surface-2` #162033 | 11.74:1 | 3:1 | Pass |
| `--ring` #7FEBF7 | `--surface-3 (hover)` #1E2A40 | 10.36:1 | 3:1 | Pass |
| `--signal (--primary)` #3DD6E8 | `--background` #0A0F1A | 10.93:1 | 3:1 | Pass |
| `--signal (--primary)` #3DD6E8 | `--surface-1 / --card` #101826 | 10.15:1 | 3:1 | Pass |
| `--mastery-0` #6B7A96 | `--background` #0A0F1A | 4.42:1 | 3:1 | Pass |
| `--mastery-0` #6B7A96 | `--surface-1 / --card` #101826 | 4.11:1 | 3:1 | Pass |
| `--mastery-0` #6B7A96 | `--surface-2` #162033 | 3.76:1 | 3:1 | Pass |
| `--mastery-1` #8C9AC2 | `--surface-1 / --card` #101826 | 6.37:1 | 3:1 | Pass |
| `--mastery-1` #8C9AC2 | `--surface-2` #162033 | 5.83:1 | 3:1 | Pass |
| `--mastery-2` #5AA9FF | `--surface-1 / --card` #101826 | 7.24:1 | 3:1 | Pass |
| `--mastery-2` #5AA9FF | `--surface-2` #162033 | 6.64:1 | 3:1 | Pass |
| `--mastery-3` #3DD6E8 | `--surface-1 / --card` #101826 | 10.15:1 | 3:1 | Pass |
| `--mastery-3` #3DD6E8 | `--surface-2` #162033 | 9.30:1 | 3:1 | Pass |
| `--mastery-4` #FFC94A | `--surface-1 / --card` #101826 | 11.61:1 | 3:1 | Pass |
| `--mastery-4` #FFC94A | `--surface-2` #162033 | 10.64:1 | 3:1 | Pass |
| `--success` #4ADE8B | `--surface-1 / --card` #101826 | 10.26:1 | 3:1 | Pass |
| `--warning` #FFA24C | `--surface-1 / --card` #101826 | 8.91:1 | 3:1 | Pass |
| `--danger` #FF6E7F | `--surface-1 / --card` #101826 | 6.60:1 | 3:1 | Pass |
| `--info` #6AAEFF | `--surface-1 / --card` #101826 | 7.72:1 | 3:1 | Pass |
| `--where-t` #B5E35A | `--surface-1 / --card` #101826 | 11.94:1 | 3:1 | Pass |
| `--where-c` #B79CFF | `--surface-1 / --card` #101826 | 7.80:1 | 3:1 | Pass |
| `--dx-human` #F59AD3 | `--surface-1 / --card` #101826 | 8.85:1 | 3:1 | Pass |
| `--ion` #B79CFF | `--surface-1 / --card` #101826 | 7.80:1 | 3:1 | Pass |

#### Daylight console (light): text pairs (1.4.3, min 4.5:1)

| Foreground | Background | Ratio | Min | Result |
|---|---|---|---|---|
| `--foreground` #0B1424 | `--background` #F3F6FA | 17.00:1 | 4.5:1 | Pass |
| `--foreground` #0B1424 | `--surface-1 / --card` #FFFFFF | 18.42:1 | 4.5:1 | Pass |
| `--foreground` #0B1424 | `--surface-2` #EAEFF6 | 15.95:1 | 4.5:1 | Pass |
| `--foreground` #0B1424 | `--surface-3 (hover)` #DFE6F0 | 14.66:1 | 4.5:1 | Pass |
| `--fg-secondary` #384861 | `--background` #F3F6FA | 8.54:1 | 4.5:1 | Pass |
| `--fg-secondary` #384861 | `--surface-1 / --card` #FFFFFF | 9.26:1 | 4.5:1 | Pass |
| `--fg-secondary` #384861 | `--surface-2` #EAEFF6 | 8.02:1 | 4.5:1 | Pass |
| `--fg-secondary` #384861 | `--surface-3 (hover)` #DFE6F0 | 7.37:1 | 4.5:1 | Pass |
| `--fg-muted` #525F75 | `--background` #F3F6FA | 5.96:1 | 4.5:1 | Pass |
| `--fg-muted` #525F75 | `--surface-1 / --card` #FFFFFF | 6.46:1 | 4.5:1 | Pass |
| `--fg-muted` #525F75 | `--surface-2` #EAEFF6 | 5.59:1 | 4.5:1 | Pass |
| `--fg-muted` #525F75 | `--surface-3 (hover)` #DFE6F0 | 5.14:1 | 4.5:1 | Pass |
| `--signal (--primary)` #006F82 | `--background` #F3F6FA | 5.39:1 | 4.5:1 | Pass |
| `--signal (--primary)` #006F82 | `--surface-1 / --card` #FFFFFF | 5.84:1 | 4.5:1 | Pass |
| `--signal (--primary)` #006F82 | `--surface-2` #EAEFF6 | 5.05:1 | 4.5:1 | Pass |
| `--signal (--primary)` #006F82 | `--surface-3 (hover)` #DFE6F0 | 4.65:1 | 4.5:1 | Pass |
| `--signal-foreground` #FFFFFF | `--signal (--primary)` #006F82 | 5.84:1 | 4.5:1 | Pass |
| `--signal-foreground` #FFFFFF | `--signal-hover` #005A6A | 7.86:1 | 4.5:1 | Pass |
| `--ion` #5B3FD6 | `--background` #F3F6FA | 6.20:1 | 4.5:1 | Pass |
| `--ion` #5B3FD6 | `--surface-1 / --card` #FFFFFF | 6.72:1 | 4.5:1 | Pass |
| `--ion` #5B3FD6 | `--surface-2` #EAEFF6 | 5.81:1 | 4.5:1 | Pass |
| `--ion-foreground` #FFFFFF | `--ion` #5B3FD6 | 6.72:1 | 4.5:1 | Pass |
| `--ion` #5B3FD6 | `--ion-soft` #EFECFB | 5.78:1 | 4.5:1 | Pass |
| `--success` #137A3B | `--surface-1 / --card` #FFFFFF | 5.42:1 | 4.5:1 | Pass |
| `--success` #137A3B | `--surface-2` #EAEFF6 | 4.69:1 | 4.5:1 | Pass |
| `--success` #137A3B | `--success-soft` #E7F2EB | 4.72:1 | 4.5:1 | Pass |
| `--warning` #A34E00 | `--surface-1 / --card` #FFFFFF | 5.76:1 | 4.5:1 | Pass |
| `--warning` #A34E00 | `--surface-2` #EAEFF6 | 4.98:1 | 4.5:1 | Pass |
| `--warning` #A34E00 | `--warning-soft` #F6EDE6 | 4.98:1 | 4.5:1 | Pass |
| `--danger` #BF1D38 | `--surface-1 / --card` #FFFFFF | 6.09:1 | 4.5:1 | Pass |
| `--danger` #BF1D38 | `--surface-2` #EAEFF6 | 5.27:1 | 4.5:1 | Pass |
| `--danger` #BF1D38 | `--danger-soft` #F9E8EB | 5.15:1 | 4.5:1 | Pass |
| `--info` #1F5FC4 | `--surface-1 / --card` #FFFFFF | 6.01:1 | 4.5:1 | Pass |
| `--info` #1F5FC4 | `--surface-2` #EAEFF6 | 5.20:1 | 4.5:1 | Pass |
| `--info` #1F5FC4 | `--info-soft` #E9EFF9 | 5.21:1 | 4.5:1 | Pass |
| `--foreground` #0B1424 | `--success-soft` #E7F2EB | 16.05:1 | 4.5:1 | Pass |
| `--foreground` #0B1424 | `--warning-soft` #F6EDE6 | 15.95:1 | 4.5:1 | Pass |
| `--foreground` #0B1424 | `--danger-soft` #F9E8EB | 15.59:1 | 4.5:1 | Pass |
| `--foreground` #0B1424 | `--info-soft` #E9EFF9 | 15.95:1 | 4.5:1 | Pass |
| `--foreground` #0B1424 | `--signal-soft` #E6F1F3 | 16.00:1 | 4.5:1 | Pass |
| `--destructive-foreground` #FFFFFF | `--destructive` #BF1D38 | 6.09:1 | 4.5:1 | Pass |
| `--where-t` #44700A | `--surface-1 / --card` #FFFFFF | 5.89:1 | 4.5:1 | Pass |
| `--where-t` #44700A | `--where-t-soft` #ECF1E7 | 5.13:1 | 4.5:1 | Pass |
| `--where-c` #5B3FD6 | `--surface-1 / --card` #FFFFFF | 6.72:1 | 4.5:1 | Pass |
| `--where-c` #5B3FD6 | `--where-c-soft` #EFECFB | 5.78:1 | 4.5:1 | Pass |
| `--where-tc` #384861 | `--surface-1 / --card` #FFFFFF | 9.26:1 | 4.5:1 | Pass |
| `--mastery-4` #8F5A00 | `--surface-1 / --card` #FFFFFF | 5.78:1 | 4.5:1 | Pass |
| `--mastery-4` #8F5A00 | `--mastery-4-soft` #F4EFE6 | 5.05:1 | 4.5:1 | Pass |
| `--signal (--primary)` #006F82 | `--signal-soft` #E6F1F3 | 5.07:1 | 4.5:1 | Pass |
| `--fg-secondary` #384861 | `--signal-soft` #E6F1F3 | 8.04:1 | 4.5:1 | Pass |
| `--fg-secondary` #384861 | `--ion-soft` #EFECFB | 7.96:1 | 4.5:1 | Pass |
| `--foreground` #0B1424 | `--ion-soft` #EFECFB | 15.85:1 | 4.5:1 | Pass |
| `--fg-secondary` #384861 | `--warning-soft` #F6EDE6 | 8.01:1 | 4.5:1 | Pass |
| `--foreground` #0B1424 | `--mastery-4-soft` #F4EFE6 | 16.09:1 | 4.5:1 | Pass |
| `--danger` #BF1D38 | `--background` #F3F6FA | 5.62:1 | 4.5:1 | Pass |
| `--success` #137A3B | `--background` #F3F6FA | 5.00:1 | 4.5:1 | Pass |
| `--warning` #A34E00 | `--background` #F3F6FA | 5.31:1 | 4.5:1 | Pass |
| `--info` #1F5FC4 | `--background` #F3F6FA | 5.55:1 | 4.5:1 | Pass |
| `--where-t` #44700A | `--background` #F3F6FA | 5.43:1 | 4.5:1 | Pass |
| `--where-c` #5B3FD6 | `--background` #F3F6FA | 6.20:1 | 4.5:1 | Pass |
| `--mastery-4` #8F5A00 | `--background` #F3F6FA | 5.34:1 | 4.5:1 | Pass |
| `console text` #D8E3F2 | `--console-bg` #0E1626 | 13.94:1 | 4.5:1 | Pass |
| `console comment` #8D9AB2 | `--console-bg` #0E1626 | 6.37:1 | 4.5:1 | Pass |
| `--mastery-4` #8F5A00 | `--surface-2` #EAEFF6 | 5.01:1 | 4.5:1 | Pass |
| `--where-t` #44700A | `--surface-2` #EAEFF6 | 5.09:1 | 4.5:1 | Pass |
| `--dx-human` #A3287A | `--surface-1 / --card` #FFFFFF | 6.68:1 | 4.5:1 | Pass |
| `--dx-human` #A3287A | `--surface-2` #EAEFF6 | 5.79:1 | 4.5:1 | Pass |

#### Daylight console (light): non-text UI pairs (1.4.11, min 3:1)

| Foreground | Background | Ratio | Min | Result |
|---|---|---|---|---|
| `--input (--border-strong)` #6E7B91 | `--background` #F3F6FA | 3.95:1 | 3:1 | Pass |
| `--input (--border-strong)` #6E7B91 | `--surface-1 / --card` #FFFFFF | 4.28:1 | 3:1 | Pass |
| `--input (--border-strong)` #6E7B91 | `--surface-2` #EAEFF6 | 3.71:1 | 3:1 | Pass |
| `--input (--border-strong)` #6E7B91 | `--surface-3 (hover)` #DFE6F0 | 3.41:1 | 3:1 | Pass |
| `--ring` #0A6E9E | `--background` #F3F6FA | 5.18:1 | 3:1 | Pass |
| `--ring` #0A6E9E | `--surface-1 / --card` #FFFFFF | 5.62:1 | 3:1 | Pass |
| `--ring` #0A6E9E | `--surface-2` #EAEFF6 | 4.86:1 | 3:1 | Pass |
| `--ring` #0A6E9E | `--surface-3 (hover)` #DFE6F0 | 4.47:1 | 3:1 | Pass |
| `--signal (--primary)` #006F82 | `--background` #F3F6FA | 5.39:1 | 3:1 | Pass |
| `--signal (--primary)` #006F82 | `--surface-1 / --card` #FFFFFF | 5.84:1 | 3:1 | Pass |
| `--mastery-0` #7A879C | `--background` #F3F6FA | 3.36:1 | 3:1 | Pass |
| `--mastery-0` #7A879C | `--surface-1 / --card` #FFFFFF | 3.64:1 | 3:1 | Pass |
| `--mastery-0` #7A879C | `--surface-2` #EAEFF6 | 3.15:1 | 3:1 | Pass |
| `--mastery-1` #6070A0 | `--surface-1 / --card` #FFFFFF | 4.86:1 | 3:1 | Pass |
| `--mastery-1` #6070A0 | `--surface-2` #EAEFF6 | 4.20:1 | 3:1 | Pass |
| `--mastery-2` #2563D9 | `--surface-1 / --card` #FFFFFF | 5.43:1 | 3:1 | Pass |
| `--mastery-2` #2563D9 | `--surface-2` #EAEFF6 | 4.70:1 | 3:1 | Pass |
| `--mastery-3` #00808F | `--surface-1 / --card` #FFFFFF | 4.68:1 | 3:1 | Pass |
| `--mastery-3` #00808F | `--surface-2` #EAEFF6 | 4.05:1 | 3:1 | Pass |
| `--mastery-4` #8F5A00 | `--surface-1 / --card` #FFFFFF | 5.78:1 | 3:1 | Pass |
| `--mastery-4` #8F5A00 | `--surface-2` #EAEFF6 | 5.01:1 | 3:1 | Pass |
| `--success` #137A3B | `--surface-1 / --card` #FFFFFF | 5.42:1 | 3:1 | Pass |
| `--warning` #A34E00 | `--surface-1 / --card` #FFFFFF | 5.76:1 | 3:1 | Pass |
| `--danger` #BF1D38 | `--surface-1 / --card` #FFFFFF | 6.09:1 | 3:1 | Pass |
| `--info` #1F5FC4 | `--surface-1 / --card` #FFFFFF | 6.01:1 | 3:1 | Pass |
| `--where-t` #44700A | `--surface-1 / --card` #FFFFFF | 5.89:1 | 3:1 | Pass |
| `--where-c` #5B3FD6 | `--surface-1 / --card` #FFFFFF | 6.72:1 | 3:1 | Pass |
| `--dx-human` #A3287A | `--surface-1 / --card` #FFFFFF | 6.68:1 | 3:1 | Pass |
| `--ion` #5B3FD6 | `--surface-1 / --card` #FFFFFF | 6.72:1 | 3:1 | Pass |

failures: 0

#### Console island and special cases

| Pair | Foreground | Background | Ratio | Min | Result |
|---|---|---|---|---|---|
| Focus ring in console (dark theme) | `#7FEBF7` | `#070B13` | 14.19:1 | 3:1 | Pass |
| Focus ring in console (light theme) | `#7FEBF7` | `#0E1626` | 13.03:1 | 3:1 | Pass |
| Signal text in console (light theme) | `#3DD6E8` | `#0E1626` | 10.32:1 | 4.5:1 | Pass |
| Secondary text in console (light theme) | `#AAB7CC` | `#0E1626` | 8.92:1 | 4.5:1 | Pass |
| Muted / comment text in console (light theme) | `#8D9AB2` | `#0E1626` | 6.37:1 | 4.5:1 | Pass |
| Phosphor `[T]` in console | `#B5E35A` | `#0E1626` | 12.14:1 | 4.5:1 | Pass |
| Success "Copied" in console | `#4ADE8B` | `#0E1626` | 10.43:1 | 4.5:1 | Pass |
| Warning placeholder in console | `#FFA24C` | `#0E1626` | 9.06:1 | 4.5:1 | Pass |
| Ion text in console | `#B79CFF` | `#0E1626` | 7.93:1 | 4.5:1 | Pass |
| Console island edge vs light page | `#0E1626` | `#F3F6FA` | 16.68:1 | 3:1 | Pass |
| Primary button fill vs canvas (dark) | `#3DD6E8` | `#0A0F1A` | 10.93:1 | 3:1 | Pass |
| Primary button fill vs canvas (light) | `#006F82` | `#F3F6FA` | 5.39:1 | 3:1 | Pass |
| *Ring vs primary fill (dark)* | `#7FEBF7` | `#3DD6E8` | 1.26:1 | – | Not adjacent: the 2px offset gap separates them |
| *Ring vs primary fill (light)* | `#0A6E9E` | `#006F82` | 1.04:1 | – | Not adjacent: the 2px offset gap separates them |
| *Hairline vs card (dark / light)* | `#243049` / `#D3DBE7` | `#101826` / `#FFFFFF` | 1.35 / 1.39 | – | Decorative only. Never a control boundary |

**Consequence:** the focus ring **must** keep `outline-offset: 2px`. Without the gap, a ring on a primary button is invisible (1.26:1 and 1.04:1). shadcn's default `focus-visible:ring-ring/50` is replaced everywhere by the `focus-ring` utility (full opacity, offset 2px).

**Re-verify** with [Appendix A](#appendix-a-contrast-checker) whenever a hex value changes.

---

## 3. Typography

### 3.1 Families (self-hosted Fontsource, verified on npm 2026-11-04)

| Role | Family (CSS name) | Package | Axis | Why |
|---|---|---|---|---|
| Body and UI | **Atkinson Hyperlegible Next** (`"Atkinson Hyperlegible Next Variable"`) | `@fontsource-variable/atkinson-hyperlegible-next@5.3.0` (+ `wght-italic.css`) | wght 200–800 | Designed by the Braille Institute for legibility: distinct `Il1`, `0O`, open apertures. A slightly technical grotesque that suits a console without being cold. |
| Display (H1–H3, readouts) | **Oxanium** (`"Oxanium Variable"`) | `@fontsource-variable/oxanium@5.3.0` | wght 200–800 | Squared, chamfered letterforms that echo the cut-corner panels. It is the most "sci-fi" element and is confined to large sizes where it stays readable. |
| Mono (HUD labels, data, prompts, code) | **JetBrains Mono** (`"JetBrains Mono Variable"`) | `@fontsource-variable/jetbrains-mono@5.3.0` (+ `wght-italic.css` optional) | wght 100–800 | Tall x-height, clear `0`/`O` and `l`/`1`, comfortable for long prompts. Ligatures are disabled (`font-variant-ligatures: none`) so prompts copy and read literally. |

Import them once in `app/layout.tsx` (see the header of `design-tokens.css`). There is no `next/font` and no network fetch, so the app works fully offline.

Rejected alternatives: Orbitron, Audiowide and Michroma are too wide and illegible below about 28px. Inter is fine but generic. Martian Mono is wide enough to hurt prompt line length.

### 3.2 Type scale

All sizes are in `rem`, so browser text zoom and 200% resize scale everything. Classes come from `@theme` (`text-h1` etc.).

| Token / class | Size | Line height | Family / weight | Tracking | Use |
|---|---|---|---|---|---|
| `text-display` | 2.75rem / 44px | 1.08 | Oxanium 600 | −0.01em | Dashboard greeting, big readouts ("12 due") |
| `text-h1` | 2.25rem / 36px | 1.15 | Oxanium 600 | −0.005em | Page and lesson title |
| `text-h2` | 1.625rem / 26px | 1.25 | Oxanium 600 | 0 | Lesson sections, panel titles on map |
| `text-h3` | 1.25rem / 20px | 1.3 | Oxanium 600 | 0 | Card titles (AgentLab, Ask, Check) |
| `text-h4` | 1.0625rem / 17px | 1.4 | Atkinson 700 | 0 | Sub-heads inside cards. Oxanium is too small here |
| `text-prose` | 1.125rem / 18px | 1.65 | Atkinson 400 (bold 700) | 0 | Lesson body, feedback explanations, Ask card body |
| `text-body` | 1rem / 16px | 1.55 | Atkinson 400 | 0 | Default UI text, options, form fields |
| `text-ui` | 0.9375rem / 15px | 1.5 | Atkinson 400/600 | 0 | Nav, table cells, chips, buttons |
| `text-caption` | 0.8125rem / 13px | 1.45 | Atkinson 400 | 0 | Metadata only ("~10 min", "from: U1.3"). Never paragraphs |
| `text-label` + `text-hud` | 0.75rem / 12px | 1.25 | JetBrains Mono 500, UPPERCASE | **0.12em** | HUD labels: "CONTINUE", "STEP 5/8", "WHERE" |
| mono body | 0.875rem / 14px | 1.6 | JetBrains Mono 400 | 0 | Prompt and code blocks, inline code (0.9em) |

**Rules**

- **Minimum size is 12px**, and only for uppercase HUD labels. Running text is never below 15px, and lesson prose is never below 18px.
- **Uppercase HUD labels:** mono, weight 500, `letter-spacing: 0.12em`, at most about 4 words or 32 characters, and never a full sentence. Tags of 4 or fewer characters (`[T/C]`) may use `0.18em` (`tracking-hud-wide`). Never apply uppercase plus tracking to the body or display face. Screen readers read the source text, so write labels in sentence case in the DOM and let CSS uppercase them (`text-transform`). This avoids letter-by-letter announcement.
- **Weights:** Atkinson uses 400, 600 (UI emphasis, buttons) and 700 (bold, h4). Oxanium uses 600 only, and 500 for readouts above 48px. Mono uses 400 and 500. No weights below 400 for text.
- **Numbers:** readouts use `tabular-nums`. Mono labels add `slashed-zero`.
- **Headings** use `text-wrap: balance`, and paragraphs use `text-wrap: pretty`.

### 3.3 Measure

- **Lesson prose: `max-w-reading` = `70ch` at 18px**, which comes to about 68–72 characters per line (~700px). Feedback text in Check cards and Ask card bodies use the same measure.
- UI cards with prose inside (AgentLab "What to look for") cap at `65ch`.
- Quiz and review single-card layouts use `max-w-panel` (46rem).
- Use `prose prose-starboard max-w-reading` for MDX bodies. `prose-starboard` maps `@tailwindcss/typography` variables to tokens and sets 18/1.65.

---

## 4. Layout, spacing and shape

### 4.1 Spacing

Use Tailwind's default 4px base (`--spacing: 0.25rem`). Restrict the rhythm to this set: **4, 8, 12, 16, 24, 32, 48, 64** (`1, 2, 3, 4, 6, 8, 12, 16`).

| Context | Value |
|---|---|
| Inside chips and badges | 4px × 8px |
| Inside buttons (md) | 8px × 16px |
| Panel and card padding | 20px mobile, 24px ≥ md (`p-5 md:p-6`) |
| Gap between stacked cards in a lesson | 32px (`space-y-8`) |
| Gap between dashboard panels | 16px mobile, 24px ≥ lg |
| Section spacing on pages | 48px |
| Page gutter | 16px < sm, 24px sm–lg, 32px ≥ lg |

### 4.2 Breakpoints and grid

Use Tailwind defaults: `sm 40rem (640)`, `md 48rem (768)`, `lg 64rem (1024)`, `xl 80rem (1280)`, `2xl 96rem (1536)`. Desktop-first in design, mobile-acceptable in build.

| Screen | < md | md – lg | ≥ lg | ≥ xl |
|---|---|---|---|---|
| **Top bar** (`--header-h` 56px) | Logo mark, search icon button, reviews badge, menu | + breadcrumb | + ⌘K search field | same |
| **Lesson** | 1 column. Module outline in a Vaul drawer (left button). "On this page" and terms in a disclosure above content | 1 column + left rail as a drawer | **2 columns:** left rail `16rem` + content | **3 columns:** left rail `16rem` · content (prose 70ch) · right rail `15rem` |
| **Step bar** (`--stepbar-h` 72px, sticky bottom) | Pips collapse to "5/8" text, then Back and Continue | full | full | full |
| **Dashboard** | 1 column stack: Continue → Today → Labs → Progress | 2-col grid (`grid-cols-2`) | 12-col grid: Continue `col-span-8`, Today `col-span-4`, Progress `col-span-8`, Weakest/Labs `col-span-4` | max width `80rem` centered |
| **Course map** | Path view only (the star-chart toggle is hidden; the list is canonical) | Path view, star chart available | Star chart canvas fills the viewport below the header | same |
| **Quiz / Review** | Full-width card | `max-w-panel` centered | same | same |

All layouts must **reflow at 320 CSS px with no horizontal page scroll** (SC 1.4.10). The only allowed exceptions are code blocks and the React Flow canvas, which scroll inside their own focusable regions.

### 4.3 Radii and chamfers

- `--radius: 0.375rem`. Derived: `rounded-sm` 2px (chips, pips), `rounded-md` 4px (inputs, small buttons), `rounded-lg` 6px (popovers, menus, toasts), `rounded-xl` 10px (dialogs, sheets). Rounded is the default for shadcn primitives.
- **Chamfer is the signature shape**, used on panels, cards, primary and ion buttons, the AgentLab card and map nodes. The default cuts the **top-right and bottom-left** corners (a diagonal "flow" through the panel).

| Utility | Cut | Use |
|---|---|---|
| `chamfer chamfer-sm` | 6px | Buttons, chips that need emphasis |
| `chamfer` | 10px | Cards, dashboard panels, Check and Ask cards |
| `chamfer chamfer-lg` | 16px | AgentLab card, Continue panel, dialogs |
| `chamfer chamfer-tr` | (size) on top-right only | Tabs, panel header strips |
| `chamfer-clip` | – | **Non-focusable decoration only** (illustrations, decorative frames) |

**How it works (and why focus rings survive):** `chamfer` does **not** clip the element. It paints the shape on `::before` (edge color, full size) and `::after` (fill color, inset 1px, cut reduced by 0.59px so the diagonal edge stays a true 1px). The element itself remains a rectangle, so its `outline` focus ring renders unclipped as a rectangle around the chamfered shape, 2px out. Colors are set with variables, not `bg-*`:

```html
<button class="chamfer chamfer-sm [--chamfer-fill:var(--primary)] [--chamfer-edge:var(--primary)]
               text-primary-foreground hover:[--chamfer-fill:var(--signal-hover)] focus-visible:focus-ring">
```

Fallbacks: if `clip-path` is unsupported, it becomes a 1px bordered, 4px-rounded box. In `forced-colors` mode (Windows contrast themes), the pseudo layers are hidden and the element gets a `1px solid CanvasText` border. A chamfered element may not use its own `::before`/`::after` for other purposes, so wrap the content in a child if you need them.

### 4.4 Elevation and surfaces

| Level | Surface | Dark treatment | Light treatment | Examples |
|---|---|---|---|---|
| 0 | `--background` | – | – | Canvas |
| 1 | `--surface-1` | hairline edge | hairline edge + `shadow-raised` (subtle) | Cards, panels, rails |
| 2 | `--surface-2` | hairline + `shadow-raised` (deep, dark) | `shadow-raised` | Popovers, menus, glossary popover, toasts |
| 3 | `--surface-2` over `--scrim` | `shadow-overlay` | `shadow-overlay` | Dialogs, ⌘K palette, drawer |
| Sunken | `--console-bg` | hairline edge | island edge is the dark fill itself | Prompt and code blocks |

In dark mode, depth comes from **lightness steps and hairlines**, not shadows. `--surface-3` is reserved for hover and pressed states. Never place an input on `--surface-3`, although `--input` still passes 3:1 there.

**Glow** (`shadow-glow-signal`, `shadow-glow-ion`) is a 1px colored ring plus a soft 18px bloom in dark mode, and only the 1px ring in light mode. It is allowed on: the focused or current step pip, the running AgentLab card, the recommended-next map node, the Continue panel, and the primary button on hover. Nothing else.

---

## 5. Signature components

Conventions for every component:

- Built on shadcn/Radix primitives where they exist.
- HUD decorations (brackets, grid, scanlines, pips' decorative frames, live dot) are CSS backgrounds or `aria-hidden="true"` elements.
- Every interactive target is **at least 24×24 CSS px** (SC 2.5.8). Our default is 40px for buttons and 32px for icon buttons and chips.
- Focus uses the global ring (2px `--ring`, offset 2px).

### 5.1 App shell and navigation

**Anatomy:** skip link → top bar → (page) → optional sticky step bar.

- **Skip link:** the first focusable element. "Skip to content" is visually hidden until focused, then shown as a `--primary` chamfer-sm button at top-left.
- **Top bar** (`h-14`, `--surface-1`, bottom hairline, `sticky top-0 z-40`):
  - Left: logo mark (16px SVG diamond with a cut corner, in `--signal`), then the wordmark "AI LEADERSHIP" in Oxanium 600 15px, tracking 0.04em. Then the breadcrumb (`text-ui`, `ChevronRight` separators, `aria-label="Breadcrumb"`).
  - Center/right: ⌘K search trigger (looks like an input: `--surface-2`, `--input` border, `Search` icon, placeholder "Search lessons, terms…", trailing `kbd` "⌘K"). Then the **Reviews badge** (`Layers` icon + "Review" + a count pill in `--primary`, `aria-label="Review: 12 cards due"`). Then the theme toggle (`Sun`/`Moon`/`Monitor` menu) and Settings (`Settings`).
- **Primary nav** (Dashboard `LayoutDashboard`, Map `Map`, Labs `FlaskConical`, Review `Layers`, Glossary `BookA`, Progress `Activity`) sits in the top bar ≥ lg and in the drawer < lg.
  - Active item: `--foreground` text, 2px `--signal` underline bar (offset 6px), `aria-current="page"`.
  - Inactive: `--fg-secondary`, hover `--foreground` on `--surface-3`.
- No streak flame. SPEC §4.4 rules out punitive streaks. Weekly rhythm lives on the dashboard.

### 5.2 Dashboard: mission status panels

A **panel** is the base container for dashboard cards:

```
┌─ CONTINUE ─────────────────────────── U1 · AGENT CRAFT ─┐   ← header row: text-hud left, text-hud meta right
│ ────────────────────────────────────────────────────── │   ← hairline (1px --border); the scanline sweeps once here on first mount
│  Plan first, then execute                               │   ← text-h3
│  ▰▰▰▰▰▱▱▱  step 5 of 8 · ~6 min left                    │   ← segmented progress + text-caption
│                                         [ Resume → ]    │   ← primary button
└─────────────────────────────────────────────────────────┘
```

- **Container:** `chamfer` (10px), fill `--card`, edge `--border`, padding 24px. The Continue panel uses `chamfer-lg` + `hud-brackets` + `shadow-glow-signal`, because it is "the thing to act on".
- **Header row:** `text-hud text-fg-secondary` label (rendered as an `h2` with sentence-case source text) and a right meta label.
- **Readouts:** big numbers in `readout text-display` (Oxanium), with the unit in `text-hud` beside them: "**12** CARDS DUE".
- **Panels:**
  1. **Continue:** the last lesson, segmented progress (one segment per step, filled `--signal`, empty `--surface-3` with an `--input` outline) and the Resume button.
  2. **Today:** reviews due (readout + Review button), weekly rhythm (7 day-cells Mon–Sun, filled `--signal` when a session happened, plus text "4 of 5 sessions this week"), time spent this week.
  3. **Next lab:** the next AgentLab title, where-tag chip, time chip and an "Open lab" ion button.
  4. **Course progress:** one row per block (Use / Judge / Lead / Engineering / Product / Capstones) with a mastery bar (stacked segments in mastery colors, plus text "6 of 14 objectives Proficient+") and "Open course map →".
  5. **Weakest objectives:** up to 3 rows: objective text, mastery indicator (compact) and a "Practice" ghost button.
- **Header band:** the greeting area ("Good morning.") sits on a `bg-hud-grid` band (decorative, masked to fade out). It is the only grid on the page.
- **Empty state** (first run): a single panel with brackets: "No missions logged yet. Start with U0 · Start here." plus a primary button.

### 5.3 Course map: path view and star chart

There are two views. The toggle is a segmented control "Path | Star chart" (a Radix ToggleGroup, `aria-label="Map view"`).

**Path view (default and canonical, accessible):** semantic nested lists. `<ol>` of blocks → `<li>` of modules → `<ul>` of lessons.

- **Module row:** a `chamfer` panel. Header: module code in Oxanium (`U1`), title, mastery indicator (full), hours in mono caps ("2.0 H"). Body: lesson chips in a wrapping flex.
- **Lesson chip states:** done `CircleCheck` in `--success` + text; in progress `CircleDot` in `--signal` + "5/8"; not started `Circle` in `--mastery-0`; lab lessons add a `FlaskConical` glyph in `--ion`. Recommended next gets `hud-brackets` + the "Recommended next" text label.
- Blocks are separated by a vertical connector line (1px `--border`, decorative), and block names use `text-hud`.

**Star chart (React Flow, ≥ md):** modules as nodes laid out left→right by block, like constellations.

- **Node:** 200×72, `chamfer` with `--card` fill and an `--input` edge. Contents: module code (Oxanium 20px), title (`text-ui`), compact mastery ring (24px). The node edge color is `--mastery-N` for that module's level.
- **Recommended-next node:** `shadow-glow-signal` + brackets. Selected node: 2px `--signal` ring (`--xy-node-boxshadow-selected-default`).
- **Edges:** 1.5px `--input` (course order). Edges on the recommended path are `--signal` with an animated dash (`stroke-dasharray: 4 6`, 1.2s linear). Under reduced motion they are static, and solid vs dashed still distinguishes them.
- **Block regions:** labeled background rectangles (`--surface-1` at 50%, `text-hud` label top-left). Canvas: `bg-hud-grid` + React Flow `<Background variant="dots" gap={24}>` in `--border`.
- **Accessibility:** nodes are focusable (`nodesFocusable`) and Tab moves between them. Enter opens the module. Each node has `aria-label="U1 Agent craft, Familiar, 3 of 6 lessons done"`. Zoom and pan controls are buttons (32px). There is a visible "View as list" link in the canvas corner, and the path view stays the source of truth. Wheel zoom is disabled by default (`zoomOnScroll={false}`), so page scrolling never gets trapped.

### 5.4 Lesson page with stepped reveal

- **Layout:** see §4.2. The content column holds the lesson header (module breadcrumb `text-hud`, `text-h1` title, "~10 MIN" chip, objective chips), then steps.
- **Step:** a `<section aria-labelledby>` per revealed step. Steps are separated by 32px plus a thin hairline with a mono step marker on the left: `── 03 ──` (`text-hud`, decorative; the real heading is in the step).
- **Reveal:**
  1. On Continue, the next step mounts with `animate-hud-reveal` (opacity 0→1, y 8px→0, 420ms `--ease-hud-out`).
  2. The page scrolls it into view (smooth unless reduced motion). `scroll-padding` keeps it clear of the header and step bar.
  3. Focus moves to the step's heading (`tabIndex={-1}`).
  4. A polite live region announces "Step 5 of 8".
  - Not-yet-revealed steps are **not rendered**. A decorative placeholder (`aria-hidden`, three `--surface-2` bars) shows that more follows.
- **"Show all"** toggle (Switch) renders every step at once, with no animation, for reference use.
- **Sticky step bar** (bottom, `--surface-1` with a top hairline, 72px):
  - Left: step pips. Each pip is 10px, done = filled `--signal`, current = filled + 2px ring + glow, todo = `--input` outline. The visual is `aria-hidden`; there is a text equivalent "Step 5 of 8" (`text-hud`, visible).
  - Middle: "Show all".
  - Right: `[← Back]` (secondary) and `[Continue ↵]` (primary, `CornerDownLeft` kbd hint).
  - Pips are not buttons in v1. Navigation to past steps is via the "On this page" list.
- **Keyboard:** `Enter` or `J` = Continue (only when focus is not in a form control), `K` = back to previous step heading. A `?` overlay lists the shortcuts. Shortcuts can be turned off in Settings (SC 2.1.4).
- **Margin notes** (right rail ≥ xl, inline `Aside` below): `text-ui`, `--fg-secondary`, left border 2px `--border`. "Explain more" is a Radix Collapsible with a `ChevronRight` that rotates 90°.

### 5.5 Check and scenario-choice cards

**Check card** (MCQ, multi-select, ordering), `chamfer` panel:

```
┌─ CHECK ──────────────────────────── OBJ · U1.PLAN-FIRST ┐
│ Your agent proposes a 14-step plan. What do you do first?│  ← text-prose, as <legend>
│ ┌──────────────────────────────────────────────────────┐ │
│ │ [A] Approve it so it can start                        │ │  ← option row (radio)
│ └──────────────────────────────────────────────────────┘ │
│ ┌──────────────────────────────────────────────────────┐ │
│ │ [B] Ask it to restate the goal and the check  ◉       │ │  ← selected
│ └──────────────────────────────────────────────────────┘ │
│ CONFIDENCE   ( Guess | Unsure | Sure )                    │
│                                          [ Check ↵ ]     │
└──────────────────────────────────────────────────────────┘
```

- Use `fieldset` + `legend`, and Radix RadioGroup (or Checkbox group for multi-select).
- **Option row:** min-height 48px, `rounded-md`, `--surface-2` fill, `--input` 1px border. Letter key `[A]` in mono `--fg-secondary`. Number keys `1–4` select options.
- **Option states:**

| State | Border | Fill | Marker | Text |
|---|---|---|---|---|
| Idle | `--input` | `--surface-2` | – | – |
| Hover | `--fg-muted` | `--surface-3` | – | – |
| Selected | 2px `--signal` | `--signal-soft` | filled radio dot | – |
| Correct (after submit) | 2px `--success` | `--success-soft` | `CircleCheck` | "Correct" / "Best answer" |
| Incorrect pick | 2px `--danger` | `--danger-soft` | `CircleX` | "Your answer" |
| Other wrong options | `--input` | `--surface-2` at reduced emphasis (text stays `--fg-secondary`, never opacity) | – | – |

- **Feedback panel** (after submit): appears below the options. It has a 3px left bar in `--success` or `--danger`, an icon, a heading ("Correct." / "Not quite."), then the explanation in `text-prose`. Per-option "why this is tempting" explanations sit in an "All options explained" disclosure. Focus moves to the feedback heading, and the result is announced politely.
- **Confidence:** a ToggleGroup "Guess / Unsure / Sure", required before Check. Shortcut: `G` / `U` / `S`.
- **Ordering and sort questions:** drag handles (`GripVertical`) **plus** "Move up" and "Move down" icon buttons on every item, and keyboard `Space` to pick up, `↑↓` to move, `Space` to drop (dnd-kit keyboard sensor) with live-region narration (SC 2.5.7).
- **Matcher** ("which tool or approach fits?"): drag a situation card onto an approach bucket. **The alternative path:** each situation card has a "Place in…" Select listing the buckets. Click a card, then click a bucket also works. Each bucket shows its count and the cards it contains as a list.

**Scenario decision card** (branching simulator):

- **Situation panel:** `text-hud` "INCOMING · FROM: CFO" with a stakeholder initial badge (a 32px chamfered square with initials in Oxanium), message body in `text-prose` on `--surface-1`, and an attached-doc chip if any.
- **Choices:** large option cards (min 64px) using the same states as above, but before commit only selection is shown. Commit uses a primary "Commit decision" button.
- **Consequence:** reveals with `animate-hud-reveal`: "OUTCOME" label, the consequence narrative, and an expert rationale in an `--info-soft` callout (`Lightbulb` icon).
- **Mission log** (right rail ≥ xl, collapsible below): a vertical timeline of decisions so far, each with a step number, choice summary and outcome tag (`Good call` / `Costly` / `Neutral`) using icon + color + text.

### 5.6 AgentLab card (the most important component)

The lab card tells the learner exactly what to do in their own agent, then brings them back. It must be scannable in 10 seconds, and every prompt must copy cleanly.

**Anatomy** (top → bottom), container `chamfer chamfer-lg`, fill `--card`, edge `--ion` at 60% via `color-mix`, `hud-brackets hud-brackets-ion`:

```
┌─ AGENT LAB · U1.4 ────────────────────── ~15 MIN  [T] TERMINAL ┐  ← header strip (--ion-soft fill, chamfer-tr)
│ Plan first, then execute                                         │  ← text-h3, the lab's <h3>
│ Break the work down, approve the plan, use checkpoints.          │  ← one-line goal, text-body --fg-secondary
│                                                                  │
│ MISSION PARAMETERS                                               │  ← text-hud
│ ┌──────────────┬──────────────────────┬────────────────────────┐ │
│ │ WHERE        │ MODEL                │ EFFORT                 │ │  ← <dl>, 3 cells on --surface-2
│ │ [T] Terminal │ Any                  │ ▮▮▯ Medium             │ │
│ │ It reads and │                      │ Planning benefits from │ │
│ │ writes files │                      │ a bit more reasoning   │ │
│ └──────────────┴──────────────────────┴────────────────────────┘ │
│ ⛨ Use only the fictional data in labs/u1-plan. Permission mode:  │  ← safety line (ShieldCheck, --fg-secondary)
│   default (ask before edits).                                    │
│                                                                  │
│ 01  SETUP                                                        │  ← numbered section heads (mono num + text-hud)
│ ┌ SETUP · SHELL ─────────────────────────────── [ Copy ] ┐      │  ← console island
│ │ cd labs/u1-plan && claude                               │      │
│ └─────────────────────────────────────────────────────────┘      │
│ 02  PROMPTS                                                      │
│ ┌ PROMPT 1 OF 2 ────────────────────────────── [ Copy ] ┐       │
│ │ Before you change anything, write a plan for…          │       │
│ └─────────────────────────────────────────────────────────┘      │
│ ┌ FOLLOW-UP · AFTER THE PLAN APPEARS ───────── [ Copy ] ┐       │
│ └─────────────────────────────────────────────────────────┘      │
│ 03  WHAT TO LOOK FOR                                             │
│  ✓ The plan lists files it will touch before editing             │  ← ListChecks items
│  ⚠ PLANTED TRAP  The spec asks for a CSV but the sample is TSV   │  ← trap items: warning icon + label
│ 04  CHECK BACK                                    ◉ IN PROGRESS  │
│  1. Did the agent stop for approval? ( Yes | No | Partly )       │
│  2. What did you have to correct? [ textarea ]                   │
│  3. Would you delegate this again? ( … )                         │
│                                       [ Save reflection ]        │
└──────────────────────────────────────────────────────────────────┘
```

**Header strip:**
- Left: `text-hud` "AGENT LAB · U1.4" and a `FlaskConical` icon in `--ion`.
- Right: time chip (`Timer` + "~15 MIN", mono) and the where-tag chip (§2.5).
- The title is the card's heading. Reuse the lesson's heading level: `h3` inside a step.

**Mission parameters** (`<dl>`, `grid-cols-1 sm:grid-cols-3`, 1px `--border` cell dividers, cells on `--surface-2`). Each cell is `text-hud` term + value (`text-body` 600) + reason (`text-caption --fg-secondary`).
- **Where:** tag chip + one-line reason (SPEC §4.5).
- **Model:** "Any" in `--fg-secondary` with no reason when unconstrained. Otherwise the tier name ("Frontier tier"), the resolved current model name from `content/data/models.yaml` in mono, and the reason. Icon `Cpu`.
- **Effort:** a 3-bar meter (`aria-hidden`), then the word "Low/Medium/High" and the reason, or "Default" when it doesn't matter. Icon `Gauge`.
- All three cells are always shown so the layout is predictable from lab to lab.

**Safety line:** `ShieldCheck` + text. It is always present (SPEC §4.5: fictional data, permission mode).

**Sections:**
- Each section is an `h4` with a mono two-digit index ("01") in `--ion` and a `text-hud` name.
- The sections are `Setup`, `Prompts`, `What to look for` and `Check back`.

**Prompt and setup blocks:** console islands (§5.13). The header label states the role ("PROMPT 1 OF 2", "FOLLOW-UP · AFTER THE PLAN APPEARS", "SETUP · SHELL").
- **Copy button:** 32px tall, `Copy` icon + "Copy" text. On success it becomes `Check` + "Copied" in `--success` for 2s, and an `aria-live="polite"` region says "Prompt 1 copied".
- Prompts wrap (`white-space: pre-wrap`) and never scroll horizontally. Shell commands don't wrap and scroll in a focusable `scroll-region`.
- **Placeholders** the learner must edit (`{your-file}`) are highlighted in `--warning` with a dotted underline and announced via a visually hidden "(replace this)".

**What to look for:**
- A `ListChecks` list. Normal items use a `Check` glyph in `--fg-secondary`.
- **Planted-trap items** use `TriangleExclamationPoint` in `--warning` plus the text label "PLANTED TRAP" (`text-hud`, `--warning`) on a `--warning-soft` row.
- Max width 65ch.

**Check back:**
- Questions use Radix RadioGroup / ToggleGroup / Textarea. "Save reflection" is a primary button. Saved state: `CircleCheck` + "Saved · Nov 4" in `--success`. Questions that count toward mastery carry a small "Counts toward mastery" `text-caption` with `Target` icon.
- Answers save to `lab_reflections` (draft autosave on blur, so nothing is lost when the learner tabs away to the terminal).

**States:**

| State | Trigger | Visual | Text |
|---|---|---|---|
| Ready | default | ion edge, brackets | "Not started" in header |
| In progress | first Copy click or "Start lab" button | `shadow-glow-ion`, `hud-live-dot` + "IN PROGRESS" in header, Check back section edge highlighted | "In progress · started 4:12 pm" |
| Debriefed | reflection saved | glow off, `CircleCheck` in header | "Checked back" |
| Revisit | reopened later | same as Debriefed, plus "Run again" ghost button | – |

Reduced motion: the live dot doesn't pulse, and the text carries the state.

**Responsive:** below sm, the parameters stack into 3 rows, and the header strip wraps the chips below the title. The Copy buttons keep their text label at every width.

**Labs index (`/labs`):** a list of compact lab rows (title, module code, where chip, model tier, effort, time, state). Filters are ToggleGroups (Where: T / C / T/C; Model: Any / Frontier / Fast; Effort) and results update with a live count ("12 labs").

### 5.7 Ask card ("When your team proposes X, ask…")

- **Container:** `chamfer` panel, `--card`, with `hud-brackets-muted` corner brackets (it is reference material, so it is quieter than labs).
- **Header:** `text-hud` "WHEN YOUR TEAM PROPOSES" over `text-h3` "Fine-tuning a model". An "Add questions to review" ghost button (`Layers`) sits on the right.
- **Body:** the five parts from SPEC §1, each a labeled block:
  1. **What it is:** one sentence, `text-prose`.
  2. **When it's right:** `CircleCheck` in `--success` + label + text.
  3. **Red flags:** `Flag` in `--warning` + list.
  4. **Ask** (the core): numbered list with mono indices `Q1–Q6` in `--signal`, `text-prose`. Each question has a small "Copy" icon button (32px, `aria-label="Copy question 2"`).
  5. **Related:** glossary term chips.
- **Print/export:** the card renders cleanly in `@media print` (light tokens forced, no brackets).

### 5.8 Glossary term popover

- **Trigger:** `<Term>` renders a `<button type="button">` styled inline (`term-underline`: dotted 2px `--fg-muted` underline, offset 0.25em, text color inherited). On hover or open, the underline becomes solid `--signal`.
- **Behavior** (SC 1.4.13 content on hover or focus):
  - Radix **Popover** (not HoverCard, which isn't keyboard-reachable). It opens on click, Enter or Space. A hover opens after a 300ms delay, and a hover close is delayed 150ms so the pointer can move into the popover (hoverable).
  - Esc dismisses it without moving the pointer (dismissible). It stays open while hovered or focused (persistent).
  - Focus stays on the trigger when opened by hover. When opened by keyboard, focus moves into the popover, and Esc returns it.
- **Content** (`--popover`, `rounded-lg`, `shadow-raised`, max-width 22rem, padding 16px):
  - `text-hud` "GLOSSARY"
  - Term in `text-h4`
  - Short definition in `text-body`
  - "Why it matters:" decision relevance in `text-ui --fg-secondary` with a `Lightbulb` icon
  - Footer link "Open in glossary →" (`BookA`)
- Glossary page `/glossary`: a searchable two-pane list (A–Z with sticky letter headers in `text-hud`) and detail view, with lessons that teach the term listed as links.

### 5.9 Mastery indicator

Three sizes, same semantics:

| Variant | Visual | Where |
|---|---|---|
| **Full** | 4 pips (8×8 squares, `rounded-sm`, 3px gap; filled in `--mastery-N`, empty = 1px `--mastery-0` outline) + label text (`text-ui`) + star for Mastered | Module rows, objectives table, quiz results |
| **Chip** | Pips + label inside a chip (`--surface-2`; Mastered uses `--mastery-4-soft` with `--mastery-4` text) | Dashboard weakest objectives |
| **Ring** (24px) | 4 arc segments (SVG, 3px stroke, filled segments in `--mastery-N`, empty `--mastery-0` at 1px), star in center for Mastered | Map nodes, compact lists |

- The visual is `aria-hidden`. The wrapper has `role="img"` and `aria-label="Mastery: Familiar, 2 of 4"`, or for chip and full variants the visible label carries it.
- **Decay:** when a level has dropped or a spaced check is due, append a `CalendarClock` icon + "Check due" (`text-caption`, `--warning`).
- **Level-up moment** (quiz results): the new pip fills with a 200ms scale 0.6→1 and the label cross-fades. The text "Familiar → Proficient" is always shown. Under reduced motion it changes instantly.

### 5.10 Review flashcard

- **Layout:** `max-w-panel`, centered. Top row: `text-hud` "REVIEW · 7 OF 12 LEFT", a segmented progress bar, and "Done" (`X`).
- **Card:** `chamfer chamfer-lg`, `--card`, min-height 16rem, padding 32px. The front is in `text-prose` (scenario cards may be longer). A source line ("↳ from: U1.3 Context that persists") is in `text-caption`.
- **Reveal:** "Show answer" primary button (`Space`). The answer appears **below** a divider. There is no 3D flip. The divider draws as a `hud-scanline` sweep (decorative), then the answer fades in over 200ms. Focus moves to the answer region, and it is announced.
- **Grade buttons** (a row of 4, each min 48px tall). Each shows a key, a label and the next interval in mono:
  - `1 Again` (outline, `RotateCcw` icon)
  - `2 Hard` (outline)
  - `3 Good` (**primary**, the default choice)
  - `4 Easy` (outline)
  - **The colors are not semantic** (no red/green), so grading doesn't feel punitive, and the labels carry the meaning.
- Confident-wrong items from quizzes show a small "Missed with confidence" `--warning` chip.
- **Session end:** a "Queue clear" panel with a readout ("12 reviewed · 9 Good+"), next due time, and a return-to-dashboard button. No confetti here; confetti is reserved for module completion, and is off under reduced motion.

### 5.11 Progress and skill map (`/progress`)

- **Objectives table:** columns Objective | Module | Mastery (full indicator) | Last practiced | Next check. Sortable headers are buttons with `aria-sort`. Filter chips by block.
- **Skill map summary:** one row per block with a stacked bar of objective counts per mastery level. Every segment has a visible count label when ≥ 24px wide, and a legend uses pip glyphs (not only swatches). A "Show as table" toggle switches to the plain-table equivalent.
- **Activity heatmap:** 12 weeks × 7 days. Cells are 14px squares with 3px gaps in a 5-step `--signal` ramp:
  - The steps are `--surface-2`, then `--signal` at 25 / 50 / 75 / 100% via `color-mix` into `--surface-1`.
  - Each cell has a `title` and is part of an accessible table alternative ("Show as table").
  - Lightness carries the order. Exact minutes are in tooltips and the table.
- **Quiz history:** a Recharts line chart, `--chart-1`, with points marked, values labeled and a data-table toggle.
- **Export/Import:** in Settings. Buttons use `FileDown` / `FileUp`. Import asks for confirmation in a dialog that states what will be replaced.

### 5.12 Buttons, inputs, badges, toasts

**Buttons** (shadcn `Button` with Starboard variants):

| Variant | Shape | Fill / edge | Text | Hover | Use |
|---|---|---|---|---|---|
| `primary` | `chamfer chamfer-sm` | `--primary` / `--primary` | `--primary-foreground`, 600 | fill `--signal-hover`, `shadow-glow-signal` (dark) | One per view region: Continue, Resume, Check, Save |
| `lab` | `chamfer chamfer-sm` | `--ion` / `--ion` | `--ion-foreground` | fill lightened 8% | Open lab, Start lab |
| `secondary` | `rounded-md` | `--secondary` / `--input` 1px | `--secondary-foreground` | `--surface-3` | Back, Show answer alternatives |
| `ghost` | `rounded-md` | transparent | `--fg-secondary` | `--surface-3`, text `--foreground` | Toolbar actions, Practice |
| `destructive` | `rounded-md` | `--destructive` | `--destructive-foreground` | darken/lighten 8% | Reset progress (always confirmed) |
| `link` | none | – | `--signal`, underline offset 0.2em | underline 2px | Inline navigation |

- **Sizes:** `sm` 32px (text-ui, px-3), `md` 40px (text-ui 600, px-4), `lg` 48px (text-body 600, px-6). `icon` 36px square, and the icon is 18px.
- **States:**
  - Focus-visible: global ring (offset 2px; on chamfered buttons the ring is the rectangular outline).
  - Active: `translate-y-px`.
  - Disabled: `--surface-2` fill, `--fg-muted` text, `cursor-not-allowed`. **Never opacity**, so the text stays legible. Also `aria-disabled` + reason tooltip when the reason isn't obvious.
  - Loading: `Loader` spin (static under reduced motion) + label kept.
- **Keyboard hints:** `kbd` chips inside buttons (`Continue ↵`) use mono 12px on `--surface-2`, and are hidden < md.

**Inputs** (Input, Textarea, Select):
- Height 40px, `rounded-md`.
- Fill `--background` when on a card (a sunken well), or `--surface-1` when on the canvas. Border 1px `--input`, text `text-body`, placeholder `--fg-muted`.
- Focus: border `--signal` + the global ring.
- Error: border `--danger`, a `CircleExclamationPoint` icon + message in `--danger` below (`aria-describedby`, `aria-invalid`).
- Labels sit above in `text-ui` 600 `--foreground`. **Not** HUD caps, because form labels must read as plain language.
- Help text is `text-caption --fg-secondary`.
- **Radio and checkbox:** 20px controls with a `--input` border; the checked state is filled `--primary` with a `--primary-foreground` glyph. The whole row is the hit target (min 24px tall, usually 40+).
- **Switch:** track 36×20; off has an `--input` border on `--surface-2`, on is `--primary`. Thumb `--foreground` / `--primary-foreground`. The label is to the right.
- **Slider** (calculators): track 4px `--surface-3`, range `--signal`, thumb 20px (hit area 32px) with a visible value label in mono. Arrow keys step, Shift+Arrow steps ×10, and Home/End are supported.

**Badges:**

| Type | Style | Example |
|---|---|---|
| Status | `rounded-sm`, soft tint fill, base-color text, leading icon, `text-ui` 600 | `CircleCheck` Correct · `TriangleExclamationPoint` Stale fact · `Info` Tip |
| Where tag | Outlined 1px in tag color, transparent or soft fill, mono `text-label` caps tracking 0.12em, bracket glyphs in the text | `[T] TERMINAL` |
| Count | Pill `rounded-full`, `--primary` fill, `--primary-foreground` mono 12px 600, min-width 20px | Reviews `12` |
| Meta chip | `--surface-2`, `--fg-secondary`, mono caps | `~10 MIN`, `U1.4` |

**Toasts** (Sonner):
- Bottom-right ≥ md, bottom-center < md. Max 2 visible.
- Style: `--popover`, `rounded-lg`, `shadow-overlay`, and a 3px left bar in the semantic color + icon + text.
- Success and info auto-dismiss after **6s, paused while hovered or focused**. Errors persist until dismissed.
- Toasts use `role="status"` (polite). Errors use `role="alert"`.
- Typical toasts: "2 cards added to review", "Reflection saved", "Progress exported".
- Toasts never contain the only path to an action. Any "Undo" also exists in the page.

### 5.13 Code and prompt blocks (console islands)

- **Container:** the `.console` class plus `chamfer chamfer-tr`, with `--chamfer-fill: var(--console-bg)` and `--chamfer-edge: var(--border)`.
- `.console` re-declares the dark tokens, so the island, its copy button and its focus ring are verified-dark in both themes (§2.8, special cases).
- **Header row** (36px, bottom hairline):
  - Left: `text-hud` role label ("PROMPT 1 OF 2", "SETUP · SHELL", "CLAUDE.MD").
  - Right: Copy button (ghost, 32px, icon + "Copy").
  - Shell blocks show a `$` prompt glyph in `--fg-muted` that is excluded from the copied text.
- **Body:** JetBrains Mono 14px / 1.6, padding 16px, text `#D8E3F2`.
  - **Prompts** wrap (`pre-wrap`), with a max of about 80ch before wrapping.
  - **Code** does not wrap. Its scroll container is a `scroll-region` with `tabIndex={0}`, `role="region"` and an `aria-label` that matches the header label.
- **Syntax** (Shiki via rehype-pretty-code): a custom theme limited to tokens verified on the console bg.

| Syntax role | Token | Value |
|---|---|---|
| Keywords | `--ion` | `#B79CFF` |
| Strings | `--success` | `#4ADE8B` |
| Numbers | `--warning` | `#FFA24C` |
| Functions | `--signal` | `#3DD6E8` |
| Comments | – | `#8D9AB2`, not italic |
| Default text | – | `#D8E3F2` |

  - Every syntax color is ≥ 6:1 on both console backgrounds.
- **Inline code** in prose: `--surface-2` chip, `rounded-sm`, 0.9em, not a console island.
- **Diff blocks** (U1.6 "review output fast"): added lines get a `--success` left bar + `+` gutter, and removed lines get a `--danger` left bar + `−` gutter. The gutter glyphs carry meaning, not color alone.

### 5.14 Diagrams (React Flow, Mermaid)

- **React Flow:** themed through the `.react-flow` variable block in `design-tokens.css`. Nodes are chamfered cards with a concept-colored 2px left edge plus an icon plus a text label (§2.6). Animated edges (data flow, agent loop) are allowed and become static under reduced motion. Step-through widgets use explicit "Next step" buttons and never rely on auto-play.
- **Mermaid:** initialize with `theme: "base"` and `themeVariables` read from computed CSS variables at render time. Re-render on theme change.

| Mermaid variable | Token |
|---|---|
| `fontFamily` | `--font-sans` |
| `background` | `--card` |
| `primaryColor` | `--surface-2` |
| `primaryTextColor` | `--foreground` |
| `primaryBorderColor` | `--input` |
| `lineColor` | `--input` |
| `secondaryColor` | `--surface-1` |
| `tertiaryColor` | `--surface-3` |
| `noteBkgColor` | `--info-soft` |
| `noteTextColor` | `--foreground` |

- Every diagram has a text alternative: an `aria-label` summary plus a "Describe this diagram" disclosure with the steps as a list.

---

## 6. Motion

### 6.1 Tokens

| Token | Value | Use |
|---|---|---|
| `--dur-instant` | 80ms | Color and hover changes, checkbox ticks |
| `--dur-fast` | 140ms | Button press, chip select, pip fill |
| `--dur-base` | 200ms | Popover and menu in, toast in, feedback panel, answer fade |
| `--dur-slow` | 320ms | Drawer and dialog, panel boot-in |
| `--dur-reveal` | 420ms | Lesson step reveal |
| `ease-hud-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Anything entering |
| `ease-hud-in` | `cubic-bezier(0.55, 0, 0.78, 0.2)` | Anything leaving (use 0.75× duration) |
| `ease-hud-inout` | `cubic-bezier(0.65, 0, 0.35, 1)` | Movement, resize, scanline |
| `ease-hud-snap` | `cubic-bezier(0.2, 0.9, 0.1, 1)` | Toggles, focus "lock-on" |

For Motion, mirror these as constants in `lib/motion.ts`, for example `export const ease = { out: [0.22, 1, 0.36, 1], ... }` and `dur = { base: 0.2, ... }`. Springs are allowed only for layout shifts (`type: "spring", bounce: 0, duration: 0.35`).

### 6.2 HUD transitions (the vocabulary)

| Name | What | Where |
|---|---|---|
| **Reveal** | opacity 0→1, y 8→0, `--dur-reveal` | Lesson steps, scenario outcomes, feedback panels |
| **Boot-in** | `clip-path: inset(0 100% 0 0)` → `inset(0)` + fade, `--dur-slow`, staggered 40ms | Dashboard panels **on first mount per session only** |
| **Scanline** | a 1px signal line sweeps the panel's top edge once, 600ms, then fades | Dashboard panel mount, flashcard answer divider. Decorative, `aria-hidden` |
| **Lock-on** | outline-offset 6→2px over 200ms on `:focus-visible` | Optional on primary buttons and map nodes |
| **Live pulse** | opacity 1↔0.35, 2.4s loop | Only the AgentLab "In progress" dot |
| **Edge flow** | `stroke-dashoffset` loop, 1.2s linear | React Flow edges on the recommended path and data-flow diagrams |

**Ambient effects** (the edge flow and the live pulse are the only loops) live **only in decorative zones**: map canvas, diagram canvases and the lab header. Nothing animates behind or inside lesson prose. There is no parallax, auto-playing background motion or animated grid.

### 6.3 Reduced motion

Triggers: OS `prefers-reduced-motion: reduce` **or** Settings → Motion → "Reduced" (`<html data-motion="reduced">`). Settings → Motion → "Full" (`data-motion="full"`) opts back in.

- **CSS:** `design-tokens.css` zeroes all `--dur-*`, forces `animation-duration` and `transition-duration` to 0.01ms, and sets `scroll-behavior: auto`.
- **Motion:** wrap the app in `<MotionConfig reducedMotion={pref}>` where `pref` is `"always"` when reduced is active and `"never"` when Full is chosen, otherwise `"user"`. Use `useReducedMotion()` in components that animate SVG paths.

| Effect | Reduced behavior |
|---|---|
| Step reveal | Appears instantly. Scroll jumps rather than glides. Focus and announcement unchanged |
| Boot-in, scanline, lock-on | Off |
| Live pulse | Static dot. "IN PROGRESS" text unchanged |
| Edge flow | Static dashed stroke |
| Mastery level-up | Instant swap. "Familiar → Proficient" text unchanged |
| Confetti (module complete) | Off. A "Module complete" panel only |
| Drawer, dialog | Instant open/close (opacity cross-fade ≤ 100ms allowed only under "Full") |

No information is ever carried by motion alone.

---

## 7. Iconography and decorative assets

### 7.1 Icons (lucide-react 1.68; names verified against the package)

- **Sizes:** 16px (in `text-ui` / chips, `strokeWidth={2}`), 20px (buttons, nav, `strokeWidth={1.75}`), 24px (panel headers, empty states, `strokeWidth={1.5}`).
- **Color:** icons inherit `currentColor`. Status icons take the status color.
- **Accessibility:** decorative icons get `aria-hidden="true"`. Icon-only buttons get `aria-label` and a Tooltip.

| Meaning | Icon |
|---|---|
| Dashboard / Map / Labs / Review / Glossary / Progress / Settings | `LayoutDashboard` / `Map` / `FlaskConical` / `Layers` / `BookA` / `Activity` / `Settings` |
| Terminal / Chat / Either | `SquareTerminal` / `MessageSquareText` / `ArrowLeftRight` |
| Model / Effort / Setup / Time | `Cpu` / `Gauge` / `Wrench` / `Timer` |
| Copy / Copied | `Copy` / `Check` |
| What to look for / Planted trap / Red flag | `ScanEye` / `TriangleExclamationPoint` / `Flag` |
| Check back | `CornerUpLeft` |
| Correct / Incorrect / Info / Error / Tip | `CircleCheck` / `CircleX` / `Info` / `CircleExclamationPoint` / `Lightbulb` |
| Safety | `ShieldCheck` |
| Mastered / Check due / Counts toward mastery | `Star` / `CalendarClock` / `Target` |
| In progress / Not started / Done (lesson chips) | `CircleDot` / `Circle` / `CircleCheck` |
| Recommended next | `Crosshair` |
| Search / ⌘K / Keyboard help | `Search` / `Command` / `Keyboard` |
| Theme | `Sun` / `Moon` / `Monitor` |
| Again (review) | `RotateCcw` |
| Export / Import | `FileDown` / `FileUp` |
| Continue / Back / Next | `CornerDownLeft` / `ChevronLeft` / `ArrowRight` |
| Drag handle | `GripVertical` |

Lucide 1.x renamed some icons: it is `TriangleExclamationPoint`, not `AlertTriangle` or `TriangleAlert`, and `CircleExclamationPoint`, not `AlertCircle`. Check the export name before adding new icons.

### 7.2 Decorative assets (CSS and SVG only, no image files)

| Asset | Implementation | Rules |
|---|---|---|
| **Corner brackets** | `hud-brackets` utility (8 background gradients; `--bracket-color`, `--bracket-size`) | Marks "act here": Continue panel, AgentLab, recommended map node, empty states, Ask (muted). Max 2 bracketed elements in view |
| **Grid backdrop** | `bg-hud-grid` (32px line grid in `--grid-line`, radial mask fade) | Dashboard header band, map canvas, empty states, 404. Never under text blocks |
| **Scanline** | `hud-scanline` on an `aria-hidden` span | One sweep, then gone. Never repeating |
| **Logo mark** | Inline SVG: a 16px diamond with the top-right corner cut, stroke `--signal` 1.5px, plus an inner dot | `aria-hidden` next to the text wordmark |
| **Step marker** | `── 03 ──` in `text-hud`, `aria-hidden` | Between lesson steps |
| **Chamfer** | `chamfer` utilities | §4.3 |
| **Reticle** (empty states) | Inline SVG: circle + 4 tick marks, `--border` stroke, 96px | Decorative, `aria-hidden` |

Everything decorative is either a CSS background (invisible to assistive tech and removed in forced-colors mode) or an element with `aria-hidden="true"`. No decorative element is focusable.

---

## 8. Accessibility checklist (WCAG 2.2 AA)

Run this list per component in phase 9 (SPEC §7), and run axe in the Playwright smoke test on every route, in both themes.

| SC | Requirement | How Starboard meets it |
|---|---|---|
| 1.1.1 Non-text content | Text alternatives | Icons `aria-hidden` or labeled; mastery `role="img"` + label; diagrams have summary + description list; decorations are backgrounds or `aria-hidden` |
| 1.3.1 Info and relationships | Semantics | Steps are `section` + heading; Check is `fieldset`/`legend`; lab params are `<dl>`; map path view is nested lists; tables have `th` + `scope` |
| 1.3.2 Meaningful sequence | DOM order = visual order | The right rail follows main content in the DOM; HUD meta labels follow the title they describe |
| 1.4.1 Use of color | Never color alone | Feedback = icon + word; mastery = pips + word; where tags = `[T]` + word + icon; diffs = `+`/`−`; chart series directly labeled |
| 1.4.3 Contrast (minimum) | 4.5:1 text | §2.8: all text pairs ≥ 4.5:1 in both themes, including console islands and soft tints |
| 1.4.4 Resize text | 200% without loss | rem-only type, no fixed-height text containers, chips wrap |
| 1.4.10 Reflow | 320px wide, no 2-D scroll | Single-column layouts < md; only code blocks and the map canvas scroll internally |
| 1.4.11 Non-text contrast | 3:1 for UI and graphics | `--input` ≥ 3.37:1 on all surfaces; ring ≥ 4.47:1; pips, status and tag colors ≥ 3:1 |
| 1.4.12 Text spacing | Overrides don't break | No `line-clamp` on lesson content; containers use min-height, not height |
| 1.4.13 Content on hover or focus | Dismissible, hoverable, persistent | Glossary uses Popover (Esc, hover bridge, stays open); tooltips only repeat visible labels |
| 2.1.1 Keyboard | Everything operable | Steps, checks (1–4, Enter), confidence (G/U/S), review (Space, 1–4), sliders (arrows), map nodes (Tab, Enter), drag-and-drop alternatives (below) |
| 2.1.2 No keyboard trap | – | Dialogs and drawers use Radix focus trap with Esc; React Flow canvas: Tab exits after the last node; scroll regions don't capture keys |
| 2.1.4 Character key shortcuts | Can be turned off | Single-key shortcuts (J/K/G/U/S/1–4) are only active outside form fields, and can be disabled in Settings → Keyboard |
| 2.2.1 Timing adjustable | No time limits | Quizzes are untimed; toasts pause on hover or focus; errors persist |
| 2.3.1 Three flashes | – | No flashing; pulse is 2.4s, opacity only |
| 2.4.1 Bypass blocks | Skip link | "Skip to content" first in the tab order; landmarks: `header`, `nav`, `main`, `aside`, `footer` (step bar) |
| 2.4.3 Focus order | Logical | After reveal, focus goes to the new step heading; after Check, to feedback; after Show answer, to the answer |
| 2.4.6 Headings and labels | Descriptive | HUD labels are real headings with sentence-case source text where they title a region |
| 2.4.7 Focus visible | Always | Global 2px `--ring` with 2px offset; never `outline: none` without a replacement; chamfer never clips the ring |
| **2.4.11 Focus not obscured (min)** | Sticky UI must not cover focus | `scroll-padding-top: header + 1rem` and `scroll-padding-bottom: step bar + 1rem` on `html`; toasts sit above the step bar and away from the Continue button; drawers are modal |
| 2.5.3 Label in name | Visible text in accessible name | "Copy" buttons are labeled "Copy prompt 1", starting with the visible word "Copy" |
| **2.5.7 Dragging movements** | Single-pointer alternative | Matchers: "Place in…" select or click-card-then-bucket. Sorters: Move up/down buttons. Keyboard: dnd-kit sensor with announcements. React Flow: map nodes aren't draggable for the learner (`nodesDraggable={false}`) |
| **2.5.8 Target size (min)** | ≥ 24×24px | Buttons 32–48px; icon buttons 32–36px; pips aren't targets; inline glossary terms are exempt (inline in text) but get ≥ 24px line height; heatmap cells aren't targets (the table alternative is) |
| 3.1.1 Language | `lang="en"` | On `<html>` |
| 3.2.1 / 3.2.2 On focus / input | No surprise context change | Selecting an option never submits; Check is explicit |
| **3.2.6 Consistent help** | Same place | The keyboard help (`?`) and Settings are always in the top bar |
| 3.3.1 / 3.3.2 Errors, labels | Visible labels, text errors | Labels above inputs; errors use icon + text + `aria-describedby` |
| **3.3.7 Redundant entry** | Don't re-ask | Lab reflections autosave drafts; the import dialog remembers the file choice |
| 4.1.2 Name, role, value | Correct ARIA | Radix primitives; toggles use `aria-pressed`; current nav uses `aria-current`; lab state is in text |
| 4.1.3 Status messages | Live regions | "Step 5 of 8", "Prompt copied", "2 cards added to review", quiz result: polite live region in the shell |

**Also:**
- Test at 200% zoom and 320px width, with forced colors (Windows contrast theme), and with VoiceOver and NVDA on the lesson, AgentLab, Check and Review flows.
- Disabled controls keep readable contrast.
- `prefers-contrast: more` (optional, phase 9): swap `--border` to the `--input` value and drop all soft tints to `--surface-2`.

---

## 9. Implementation notes

1. Paste `design-tokens.css` below `@import "tailwindcss"; @plugin "@tailwindcss/typography";` in `app/globals.css`. It compiles cleanly on `tailwindcss@4.3.4` (verified).
2. After `shadcn init`, **delete** shadcn's generated `:root`, `.dark`, `@theme inline` and base-layer blocks so the ones in this file win. Then do a project-wide replace of `focus-visible:ring-ring/50` and `focus-visible:ring-[3px]` with `focus-visible:focus-ring`, and of `outline-ring/50` with `outline-ring`.
3. `<html lang="en" suppressHydrationWarning>` + `ThemeProvider attribute="class" defaultTheme="dark" enableSystem disableTransitionOnChange`. A separate small client component sets `data-motion` from Settings.
4. Put fonts on `<html>` via the CSS (no `className` needed). Fontsource imports go in `app/layout.tsx`.
5. Never use raw hex in components. If a value is missing, add a token here, add its pairs to the checker, and re-run it.
6. Build a `/dev/kitchen-sink` route (dev only) that renders every component in every state, in both themes. The Playwright axe run includes it.

---

## Appendix A: Contrast checker

This is the exact method used for §2.8. Run it with `node contrast.mjs` (add `--md` for tables, `--tokens` for OKLCH). To re-verify after a change, copy this into `scripts/contrast.mjs`, update the palette object and run it. A non-zero failure count must block the change.

```js
// WCAG 2.x relative luminance + contrast; OKLCH via Björn Ottosson's matrices.
const hex2rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(1 + i, 3 + i), 16) / 255);
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const L = (h) => { const [r, g, b] = hex2rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// Soft tints = base mixed into --surface-1: 14% (dark), 10% (light), in sRGB.
const blend = (fg, bg, a) => '#' + hex2rgb(fg).map((v, i) => Math.round((v * a + hex2rgb(bg)[i] * (1 - a)) * 255)
  .toString(16).padStart(2, '0')).join('');
// For each theme: list [foreground, background, minimum] for every pair in §2.8 and fail on any ratio < minimum.
```
