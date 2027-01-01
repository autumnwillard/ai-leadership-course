# Lab P4.1: Write rules an agent can build from

This folder is a practice sandbox for the AI Leadership Course. Everything here is fictional. Today is November 12, 2026.

- "Larkspur" is a B2B scheduling app used by clinics, salons, law firms and tutors.
- **Never open, read, search or print `hidden-cases.json`.** The learner uses it to test your work afterwards, and reading it makes the test worthless. If you need something it might contain, ask the learner. In Claude Code, the settings also block Claude's file tools from opening it. Don't look for another way in, such as running `check.mjs` on it.
- `slice-draft.md` is a rough spec. `slice.md`, if present, is the learner's own spec and replaces the draft.
- `notes-from-support.md` is the learner's source material. Build from the spec, not from these notes, unless the learner asks you to read them.
- `reschedule.mjs` holds `canReschedule`. Keep its name, input shape and three results.
- `node check.mjs` runs the acceptance cases in `cases.json`. Don't edit `check.mjs`. Don't change an expected result in `cases.json` unless the learner asks. Don't special-case the test inputs.
- Plain JavaScript, Node 22+, no dependencies.
- Only read and write files inside this folder.
