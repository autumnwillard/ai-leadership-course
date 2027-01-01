# AI Leadership Course

Interactive, local-first course on using, judging and leading with AI, for product and engineering managers. See [SPEC.md](SPEC.md), the approved outline in [docs/TOC.md](docs/TOC.md), and the visual design in [docs/DESIGN.md](docs/DESIGN.md).

> All 92 lessons in the outline ([docs/TOC.md](docs/TOC.md)) are written. A lesson that's added to the outline before it's written shows as "Coming later" in the app, which never counts it in your progress.

## Run it

```sh
npm install
npm run serve      # take the course: production build + server, http://localhost:3000
npm run dev        # author content: dev server with hot reload, http://localhost:3000
```

- **`npm run serve`** is for learning. Pages load in about 0.1–0.5 s instead of 1–5 s under `next dev`, and the server uses about a tenth of the memory. It serves what was built: after you change content or code, stop it and run `npm run serve` again. A rebuild takes about 2–2.5 minutes (most of it is the TypeScript check). If nothing changed since the last build, `npm start` restarts the server without rebuilding.
- **`npm run dev`** is for writing lessons and changing the app: edits show up on save, but every page renders several times slower, because React's dev mode does extra debugging work on each request.

Both use port 3000, so run one at a time. They share the same database, so your progress carries across.

Your progress, your weekly job with your answers about it, and what you write in the lessons' writing exercises are stored locally in `data/course.db` (SQLite, gitignored). What you wrote, including your answers about your job, is listed under **Your answers**, where you can copy it all as Markdown or delete it. The database is created and migrated automatically on first request.

## Agent labs

The app never calls an AI model. Agent labs give instructions to run in your own agent (Claude Code or chat). Terminal labs use the sample folders in `labs/`, which contain only fictional data. Each lab's setup command copies its folder to `~/starboard-labs/<folder>` (never overwriting an existing copy) and starts Claude Code there, so the session doesn't load this repo's own `CLAUDE.md`. A few labs also have a chat version, which works in any chatbot: the lesson shows the files it needs, to copy or download. A second "Start over" command replaces the copy with a fresh one.

## Authoring content

- `content/course.yaml`: block and module order.
- `content/modules/<module>/module.yaml`: module metadata, objectives, lessons, and lab metadata (where, which agents it works in, model tier, effort, folder).
- `content/modules/<module>/<lesson-slug>.mdx`: lesson body. Split into steps with `<Step>`. Components: `<Predict>`, `<Check>`, `<Callout>`, `<AgentLab id>` with `<Prompt>` and `<LookFor>`, `<InChat files>` inside it for a chat version (see `docs/LESSON-GUIDE.md`), and `<YourJob>` for something to do with the weekly job the learner picked (`lib/job.ts`).
- `content/modules/<module>/cards.yaml`: review cards (format in `lib/content.ts`, `CardsMeta`). Each card is a situation with a model answer and a short rubric, mapped to one objective and one lesson; it joins the review queue once that lesson is completed. Keep ids stable: edits to the text keep the card's schedule, a new id starts it over, and a removed card is retired.
- `docs/LESSON-GUIDE.md`: how lessons should feel. Read it before writing one. Toys live in `components/toys/`.
- `content/data/models.yaml`: model tiers. Lessons name tiers, never specific models.

Lessons without an `.mdx` file show as "Coming later". Totals and progress count written lessons only.

**The core path.** A lesson with `deeper: true` in `module.yaml` is optional. The app lists it after the core ones as "Optional", leaves it out of progress and of "Next lesson", and asks its quiz questions only after the learner finishes it. If several lessons teach a question's objective, name the right one with `lesson: <slug>` in `quiz.yaml`. The `engineering` and `product` blocks in `course.yaml` are role tracks: the learner chooses one or both, and the other one counts as optional. The choice is saved in the `settings` table under `track`. The rules are in `lib/path.ts`.

## Checks

```sh
npm run typecheck
npm run lint
npm run test:e2e   # Playwright: every page, axe (WCAG 2.2 AA), and a full lesson flow
npm run db:generate  # after changing lib/db/schema.ts
```

## License

[MIT](LICENSE). It covers the app, the lessons and the labs, so you can reuse and adapt them if you keep the copyright and license notice.
