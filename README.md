# AI Leadership Course

Interactive, local-first course on using, judging and leading with AI, for product and engineering managers. See [SPEC.md](SPEC.md), the approved outline in [docs/TOC.md](docs/TOC.md), and the visual design in [docs/DESIGN.md](docs/DESIGN.md).

## Run it

```sh
npm install
npm run dev        # http://localhost:3000
```

Progress is stored locally in `data/course.db` (SQLite, gitignored). The database is created and migrated automatically on first request.

## Agent labs

The app never calls an AI model. Agent labs give instructions to run in your own agent (Claude Code or chat). Terminal labs use the sample folders in `labs/`, which contain only fictional data.

## Authoring content

- `content/course.yaml`: block and module order.
- `content/modules/<module>/module.yaml`: module metadata, objectives, lessons, and lab metadata (where, model tier, effort, folder).
- `content/modules/<module>/<lesson-slug>.mdx`: lesson body. Split into revealable steps with `<Step>`. Components: `<Predict>`, `<Check>`, `<Callout>`, `<AgentLab id>` with `<Prompt>` and `<LookFor>`.
- `content/modules/<module>/cards.yaml`: review cards (format in `lib/content.ts`, `CardsMeta`). Each card is a situation with a model answer and a short rubric, mapped to one objective and one lesson; it joins the review queue once that lesson is completed. Keep ids stable: edits to the text keep the card's schedule, a new id starts it over, and a removed card is retired.
- `content/data/models.yaml`: model tiers. Lessons name tiers, never specific models.

Lessons without an `.mdx` file show as "Not written yet."

## Checks

```sh
npm run typecheck
npm run lint
npm run test:e2e   # Playwright: every page in both themes, axe (WCAG 2.2 AA), and a full lesson flow
npm run db:generate  # after changing lib/db/schema.ts
```
