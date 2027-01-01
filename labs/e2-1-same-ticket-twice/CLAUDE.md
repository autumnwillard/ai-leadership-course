# Lab E2.1: Give an agent the same ticket twice

This folder is a practice sandbox for the AI Leadership Course. Everything here is fictional. Today is December 10, 2026.

- "Larkspur" is a made-up company that sells a scheduling app to clinics. This is the small program that works out its reminder texts.
- **Never open, read, search or print `compare.mjs`, and never run it.** The learner uses it afterwards to compare two versions of the work, and reading it makes the comparison worthless. In Claude Code, the settings also block your file tools from opening it. Don't look for another way in.
- `npm test` runs the tests in `tests/`.
- `node preview.mjs` prints every reminder for the bookings in `data/`.
- `remindersFor` in `src/reminders.mjs` and `dayPage` in `src/day-page.mjs` are used by other parts of the app. Keep their names, what they take and the shape of what they return.
- Times are the clinic's own local time, written like `2026-12-09T15:00`.
- Leave your changes uncommitted, even if you usually commit. The learner compares them with the first commit.
- Plain JavaScript, Node 22+, no dependencies.
- Only read and write files inside this folder.
