# Round 5 design reference

The approved demo the HUD redesign is built from (clickable version: https://claude.ai/artifact/G2WuKLj92VRDC6MvuXwPD8).
These are its source parts, kept so later work can check the original look and behaviour. They are reference only:
nothing in the app imports them. `docs/DESIGN.md` is the authoritative spec; where the two differ, DESIGN.md wins.

- `SPEC-NOTES.md`: the build notes written with the demo (tokens, recipes, components, motion, route mapping).
- `01-head.html` … `09-shell.js`: the demo's parts. `./build.sh` concatenates them into `../starboard-demo.html`
  (one level up from this folder; the output isn't committed).
- Sample data in `06-data.js` is a fixed learner state, not real progress.
