# Lesson visuals

Read this before adding a figure. The kit is in `components/visuals/`. The model is the flowchart in U1.3 ("Where does this instruction go?").

## What earns a place

A figure shows a **relationship** words are slow at: a flow, a loop, before and after, parts of a whole, a branch, a tradeoff, a quantity. Ask: what will the reader be able to answer from the picture alone?

- **State the point in the title.** "The agent loops until the check passes", not "The agent loop".
- **Put it where it helps.** Right after a toy or exercise, as the rule they just discovered. Or at the start of a hard idea. Never two in a row.
- **Replace, don't repeat.** Cut or shorten the prose, list or table the figure now covers.
- **No decoration.** No generic robot next to a paragraph about robots, no picture that would fit any lesson.
- **Vary the form.** If the last lesson had a flowchart, use a scene, a comparison or a scale here.
- **Interactive when the idea unfolds in time or has a dial.** `HoloSteps` for a process. A toy (docs/LESSON-GUIDE.md) for something to win.

## The look

A hologram from the home brain's world: thin neon lines glowing on near-black, a faint grid, light travelling along links, sometimes a projector disc under an object. Line art, not filled shapes. Lots of dark space. A few big things, not many small ones.

- Colours are roles, set with `data-tone` on a parent: `cyan` the point, `teal` good or done, `azure` structure, `amber` watch out, `red` wrong, `violet` the AI model. Two or three per figure.
- Never colour alone: pair it with a word, an icon or a shape.
- Glow (`hz-g`, `--bloom-s`) only on the lit parts. If everything glows, nothing does. An exactly horizontal or vertical SVG line vanishes under `hz-g` (its filter box has no height), so put it in a group with something else.

## The kit

| Piece | For |
|---|---|
| `HoloFigure title caption` | The frame. Everything goes in one |
| `DecisionFlow` | A yes/no flowchart (registered for MDX, no import) |
| `HoloSteps title steps` | A process the reader steps through. Art lights up by stage with `data-on="2 3"`; add `data-hide` to hide it otherwise |
| `HoloIcon`, `HoloGlyph` | Line-art icons in HTML, or inside an `<svg>`. Add new ones to `icons.tsx` |
| `Projector` | The disc and light cone for an `<svg>` scene |
| `hz-row`, `hz-card` | Boxes with text that sit side by side and stack on a phone |
| `hz-l` `hz-b` `hz-q` `hz-t` `hz-g` | SVG line, box, quiet line, text, glow |
| `hz-run amb`, `hz-float amb` | Moving light on a line, gentle float. Always with `amb`, so Motion off stops them |

One file per module: `components/visuals/u1.tsx` (and `u1.css` if needed, class names starting `hz-u1-`). Import the figure at the top of the lesson's MDX: `import { AgentLoop } from "@/components/visuals/u1";`

## It has to work

- **390px wide:** a figure is about 310px across there and 640px on desktop. Words with more than a label's worth of text go in HTML that reflows. SVG text must render at 13px or more at both sizes: draw for a narrow viewBox (about 340 wide) and cap the width, or build the layout in HTML and use SVG for the art only.
- **Screen readers:** real text where you can. An `<svg>` with meaning gets `role="img"` and an `aria-label` that says what it shows; decorative art gets `aria-hidden="true"`.
- **Motion off:** the still picture tells the whole story. Nothing important is only in the animation.
- **Server components** unless it's interactive.
- **Numbers** follow the same rule as text: sourced, or said to be invented.
