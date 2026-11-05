@AGENTS.md

# Working in this repo

Read `SPEC.md`, `docs/TOC.md` (approved outline; don't restructure it) and `docs/DESIGN.md` before changing anything substantial. `README.md` covers running, authoring and checks.

## What the course is
Teaches PMs and EMs to *use* AI, judge it, and lead adoption — not to build models. Applied and judgment-heavy over mechanics; no business fluff. The app never calls a model and stores no API keys: hands-on practice is agent labs run in the learner's own Claude Code or chat. Lessons name model tiers (`content/data/models.yaml`), never specific models. Claims with numbers, dates or product behavior come from `content/data/facts.yaml` (verified, sourced) or get verified against primary sources first; `docs/research/fact-check.md` lists known corrections.

## Next.js 16 patterns that bite here
- `cacheComponents` is on. DB reads go through `ready()` in `lib/progress.ts` (`connection()` + migrations) and must render inside `<Suspense>`. Await `params` inside Suspense too.
- Content loaders are `"use cache"` and server-only. Mutations are server actions in `app/actions.ts` that call `refresh()`.
- Schema change: edit `lib/db/schema.ts`, then `npm run db:generate`. Never edit an existing migration.

## Checks before you call work done
`npm run typecheck`, `npm run lint`, `npm test` (vitest, unit), `npm run test:e2e` (Playwright + axe, WCAG 2.2 AA, both themes). New pages go into the smoke list; new UI gets keyboard and axe coverage. Look at screenshots in both themes for visual work.

## Parallel agents
- Work in a worktree on your own branch; the coordinator merges. Commit with the `Co-Authored-By` trailer.
- Worktrees live **outside** the repo, at `/home/autumn/repos/ai-leadership-course-wt/<name>` (e.g. `git worktree add ../ai-leadership-course-wt/<name> -b <branch>`), never under `.claude/worktrees/` or anywhere else inside the repo. The learner's `next dev` watches the whole repo tree and Turbopack can't exclude a folder, so an `npm ci` or test DB inside the repo stalls their server for up to 30 s at a time (`docs/perf-analysis.md`).
- Only one `next dev` may run per directory. Use the port you were assigned, `PW_PORT=<port> npm run test:e2e` for tests, and kill only processes you started, by PID (never `pkill -f 'next dev'`).
- Tests use `data/test.db`; never touch `data/course.db` (the learner's real progress).
- Stay in your assigned files; keep edits to shared files (`mdx-components.tsx`, `lib/content.ts`, `app/actions.ts`, `smoke.spec.ts`, `globals.css`) minimal.
- Before you report back, stop everything you started in the background (dev servers, test runs, watchers). Never hand back while a background task is still running: it keeps the agent alive after its work is done. The full e2e suite takes ~15 min; run focused specs while iterating and the full suite once at the end, in the foreground.
