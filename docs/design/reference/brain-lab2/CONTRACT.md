# Brain Lab 2: renderer contract

Brain Lab 2 is a playground for picking the *concept* for Starboard's feature visual, the course network on the home page, and then tuning it. Each concept is a different renderer, built on its own idea and its own algorithm, not a reskin of the others. The user rejected v1 (`../brain-lab/index.html`) because it was just knobs on one visual.

Every renderer maps the REAL course onto its picture:
- a lesson is a node or point;
- a module is a group;
- a block is a region or cluster;
- completed lessons are lit;
- the current lesson is the hero (it pulses or flares);
- labs look different from other lessons, by shape and not only colour;
- reviews due are marked in amber.

## Files (all in this folder)
- `course.js` (exists): sets `window.COURSE = [{id,title,modules:[{id,code,title,lessons:[{key,title,lab}]}]}]`. There are 6 blocks: use, judge, lead, engineering, product and capstone. There are 74 lessons. Don't edit it.
- `index.html`: the shell, owned by the shell agent.
- `renderers/<id>.js`: one file per renderer, each owned by whoever builds it. Plain script, no modules, no imports, no external libraries. Wrap everything in an IIFE and touch no globals except calling `BrainLab.register`.

The shell loads, in this order: `course.js`, a tiny inline `window.BrainLab = { register(def){...} }`, then each `renderers/*.js` with `<script src="renderers/<id>.js">`.

## Registration

```js
BrainLab.register({
  id: "filaments",                 // matches the filename
  name: "Filaments",               // short display name
  blurb: "One sentence on the idea.",
  inspiredBy: "ref1",              // which reference image(s)
  tech: "canvas2d",                // "svg" | "canvas2d" | "webgl"
  appCost: "medium",               // "low" (static SVG + CSS) | "medium" (per-frame canvas) | "high" (heavy per-frame)
  controls: [                       // concept-specific only; the shell supplies the shared ones
    { id: "density", label: "Particle density", type: "range", min: 0, max: 1, step: 0.01, default: 0.5 },
    { id: "style", label: "Strand style", type: "select", options: [["dots","Dotted"],["solid","Solid"]], default: "dots" },
    { id: "bokeh", label: "Bokeh", type: "toggle", default: true },
  ],
  presets: [                        // 2-3 named variants of THIS concept: { name, values: {controlId: value} }
    { name: "Calm", values: { density: 0.3 } },
  ],
  mount(host, ctx) {               // host: an empty, position:relative element sized by the shell
    // create your own <canvas> or <svg> inside host, filling it (width/height 100%)
    return {
      update(params, ctx) {},      // params = {controlId: value}; called on any change, including shared ones. Rebuild layout only if needed.
      frame(t, dt) {},             // called every animation frame while ctx.motion is true; t and dt in ms. Do nothing if static.
      resize(w, h) {},             // CSS px; handle devicePixelRatio yourself (cap at 2)
      hit(x, y) { return null },   // optional: CSS px in host -> {lesson key} or null, for the hover tooltip
      destroy() {},                // remove everything you added; cancel nothing global
    };
  },
});
```

## ctx (the shell builds it; the same object shape on every call)

```js
ctx = {
  course: window.COURSE,
  lessons: [{ key, title, lab, code:"U1.3", module, moduleCode, block, blockIndex, moduleIndex, index }], // flattened, course order
  progress: { done: Set<key>, current: key|null, due: Set<key> },
  theme: "night" | "day",
  palette: { bg, bg2, fg, dim, line, lit, now, lab, due, accent }, // hex strings; use ONLY these colours
  glow: 0..2,          // shared bloom/glow multiplier (0 = none; force none in "day")
  intensity: 0..1,     // shared "how busy": scale your particle and edge counts with it
  motion: boolean,     // false = draw one still frame; frame() won't be called
  seed: integer,       // deterministic randomness: use your own seeded PRNG (e.g. mulberry32(seed))
  highlightBlock: blockId | null, // shell hover chips: light that block's region and dim the rest
}
```

## Rules for renderers
- **Reads at a glance.** In the first second it must read as a neural network or brain, and as course progress: lit vs unlit should be obvious.
- **Static when motion is off.** With `ctx.motion` false, draw one complete, good-looking still frame.
- **Smooth.** Hold 60 fps at 1280×800 with intensity 1. Precompute geometry in `update` and keep `frame` cheap. No per-frame DOM rebuilds; canvas, or SVG attributes on a few elements only.
- **Day theme.** In "day", draw ink on paper: no additive blending and no glow. It must still look designed.
- **Deterministic.** The same seed and params give the same layout.
- **Labs** get a different shape. **Due** reviews get amber marks (at most a few). The current lesson gets a clear hero treatment.
- **Fills its host** at any aspect ratio, from 1280×760 down to 360×300. Keep the subject centred, with margins.
- **Clean up.** No console errors. `destroy()` removes everything it added.
