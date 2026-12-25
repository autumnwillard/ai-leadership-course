# Performance analysis: why the course app feels slow locally

Measured 2026-11-05 on a development machine (22 cores, 30 GB RAM, Linux), Next.js 16.4.5 (Turbopack, `cacheComponents` and `partialPrefetching` on), React 19.3. Measurements came from the developer's running `next dev` on :3000 (read-only), a fresh `next dev` in an agent worktree (:3461), and `next build` + `next start` in the same worktree (:3462). The worktree used a copy of `data/course.db`: 18 cards, 1 attempt and 1 lesson-progress row. All instrumentation was temporary and has been removed. This document is the only change.

## TL;DR

1. **Most of the slowness comes from dev mode, not from the app's data work.** Warm pages take 0.7–4.7 s in `next dev` and 0.2–0.6 s in `next start`. CPU profiles show that dev time goes mostly to React's dev-only debug machinery, which captures owner stacks and source-maps call sites for every server-rendered element. The cost grows with element count. The fix for daily use is to run a production build (`npm run serve`, below). That makes pages 5–10× faster.
2. **`/map` and `/glossary` render far more server elements than they need.** `/map` renders every lesson list twice (a Suspense fallback plus the real list) and sends 17 identical DB queries per request. A 10-line experiment cut `/map` in dev from 4.5 s to 2.6 s and its HTML from 346 KB to 200 KB.
3. **Turbopack in the main repo watches `.claude/worktrees/**`.** Each `npm ci` in an agent worktree (about 870 MB) stalls the developer's dev server with "waiting for the filesystem to settle" for up to 31.5 s. The log has 90 of these messages. The server holds 2.4 GB RSS (4.0 GB peak), against 1.2 GB for a fresh server, and keeps a 275 MB dev cache that needed a 27.8 s compaction. This is what makes cold compiles and HMR slow while agents are working.
4. **Some per-request work is duplicated.** `syncCards` runs 2–4 times per page (header plus page), and the dashboard calls `getReviewSummary` twice. The cost in prod is real but small: 27–50 ms per call.
5. **Machine contention is a minor factor.** Requests are CPU-bound inside the Next process (CPU time per request ≥ wall time). A fresh dev server on the same busy machine matched the developer's warm timings. With no agents running, warm latency would barely change. What would disappear is the compile and HMR stalls.

## 1. Measurements

### 1.1 Server response time per route (ms, first byte / full body)

Runs 2–5 are warm. "Cold" is the first hit after server start.

| Route | Existing dev :3000 (warm, 2.5 h old) | Fresh dev :3461 cold | Fresh dev :3461 warm | Prod :3462 cold | Prod :3462 warm |
|---|---|---|---|---|---|
| `/` | 1 800–3 600 | 30 600 (compile) | 1 600–1 650 | 6 000 | 320–390 |
| `/map` | 4 400–4 650 | 8 000 | 4 300–4 950 | 700 | 370–670 |
| `/review` | 680–850 | 6 600 | 700–810 | 330 | 190–230 |
| `/glossary` | 1 300–2 200 | 4 900 | 1 500–1 800 | 330 | 250–290 |
| `/m/u1-agent-craft` | 1 650–2 180 | 13 400 | 1 170–1 830 | 330 | 210–260 |
| U1 lesson (`01-the-agent-loop-felt`) | 2 150–2 640 | 24 200 | 1 600–2 730 | 1 000 | 250–280 |
| U2 lesson (`03-writing`) | 1 920–2 340 | 2 300 | 1 360–2 210 | 270 | 220–250 |

Next's own request log splits the fresh-dev numbers like this: `next.js` takes 6–20 ms, and **`application-code` takes the rest (0.7–4.9 s)**. The first lesson request also spent 7.2 s in `generate-params`.

### 1.2 Is it CPU, I/O or contention? (CPU time of the server process per request)

| Server | Route | Wall/req | CPU/req | CPU/wall | RSS |
|---|---|---|---|---|---|
| User dev :3000 | `/` | 2 740 | 3 453 | 1.26 | 2 377 MB |
| User dev :3000 | `/map` | 5 033 | 5 350 | 1.06 | 2 444 MB |
| User dev :3000 | `/review` | 907 | 1 290 | 1.42 | 2 445 MB |
| User dev :3000 | `/glossary` | 1 669 | 1 693 | 1.01 | 2 445 MB |
| User dev :3000 | U1 lesson | 2 360 | 2 383 | 1.01 | 2 446 MB |
| Fresh dev :3461 | `/map` | 4 920 | 5 298 | 1.08 | 1 245 MB |
| Prod :3462 | `/` | 349 | 444 | 1.27 | 210 MB |
| Prod :3462 | `/map` | 634 | 798 | 1.26 | 237 MB |
| Prod :3462 | `/review` | 261 | 283 | 1.08 | 236 MB |
| Prod :3462 | `/glossary` | 330 | 324 | 0.98 | 238 MB |
| Prod :3462 | U1 lesson | 335 | 346 | 1.03 | 260 MB |

A CPU/wall ratio of 1.0 or more means the process was never starved of CPU and never waited on I/O. The time is the server's own computation.

### 1.3 Where dev CPU goes (V8 CPU profile of the dev server, 6× `/map` and 6× `/review`)

| Self time | Share | Function (all in `next/dist/compiled/next-server`, i.e. React dev builds) |
|---|---|---|
| 8.6 s | 11.4 % | `collectStackTracePrivate` (owner-stack capture) |
| 7.2 s | 9.5 % | `init` |
| 4.4 s | 5.9 % | `wrapSafe` (module compile, mostly first request) |
| 2.0 s | 2.6 % | `fakeJSXCallSite` |
| 1.8 s | 2.4 % | `jsxDEV` |
| 1.6 + 1.4 + 0.6 s | 4.9 % | `collectStackTrace`, `parseStackTracePrivate`, `parseStackTrace` |
| 1.0 s | 1.3 % | `emitOutlinedDebugModelChunk` |
| 0.85 + 0.63 s | 1.9 % | `lineLengths`, `sourceMapFromFile` (source-map lookups for stacks) |
| 0.3 s | 0.4 % | libsql (all DB work) |
| 0.5 s | 0.6 % | yaml parsing |

By bucket, React and Next server internals take 50 % of CPU and app-code bundles take about 2 %. In the prod profile (60 mixed requests), libsql is about 3 %. The rest is React's prod renderer and module loading, with no single hotspot.

`experimental.reactDebugChannel: false` (undocumented) cut warm dev `/map` from 4.7 s to 3.5 s and `/` from 1.6 s to 1.34 s. It did not change `/review`.

### 1.4 Server work per request (temporary instrumentation)

Isolated cost, measured outside Next (tsx, no `"use cache"`, no contention):

| Operation | Median | p90 |
|---|---|---|
| `getCourse` uncached (18 YAML files + zod) | 112 ms | 178 ms |
| `getAllCards` uncached | 122 ms | 127 ms |
| `getGlossary` uncached (includes the MDX `<Term>` scan) | 274 ms | 349 ms |
| `getFacts` uncached | 110 ms | 118 ms |
| `SELECT * FROM cards` (18 rows) | 7.2 ms | 8.9 ms |
| `SELECT * FROM lesson_progress` | 2.1 ms | 2.4 ms |
| `syncCards` no-op, uncached cards | 126 ms | 134 ms |
| 17× progress-map SELECT in parallel (`/map`'s N+1) | 25.6 ms | 28 ms |
| `computeMastery` for 60 objectives (synthetic 5 000 attempts) | 83 ms | 90 ms |
| Migrations, already applied | 40 ms | |

Inside the servers:

| Probe | Dev :3461 | Prod :3462 |
|---|---|---|
| `"use cache"` loaders | Hit after the first call per process. Misses only in the short-lived `generate-params` worker processes (`getCourse` MISS ≈ 700 ms there, sometimes on a warm lesson request). | Hit after the first request. One `getCourse` MISS of 1 051 ms at cold start, one `getGlossary` MISS. |
| `dbReady()` / migrations | Run once **per route module instance**: 6 times on the first pass over the routes (25–131 ms each), plus once in each worker process. | Once per process (29 ms). |
| Times each page renders per request | 2–3 (prerender/validation passes): e.g. MDX import ×3, `splitSteps` ×3, `syncCards` ×3 on `/review`. | 1 dynamic pass. |
| `syncCards` calls per request | `/` 4–5, `/review` 3, `/map` 2–3, lesson 2 | `/` 2, `/review` 3, `/map` 1 |
| `syncCards` time per call | 40 ms–1 s (inflated by render contention on the event loop) | 27–50 ms |
| `getLessonProgressMap` per `/map` request | 34 calls | 34 calls, 17 SQL |
| SQL per request (count / summed time) | `/map` 34–40 / ~4 s, `/` 23 / 1–1.8 s, `/review` 11 / 0.36 s | `/map` 20 / 300–380 ms, `/` 12 / 100–118 ms, `/review` 11 / 120–170 ms |
| Mastery computation | 0.2–0.9 ms (1 attempt in the log) | 0.13–0.3 ms |
| MDX import (compiled module) | 6 ms warm, 32 ms first | n/a (bundled) |
| `splitSteps` | 15 ms in dev, ×3 per request | small |
| `collectCheckIds` | 1.3 ms | small |
| Glossary `<Term>` scan | 76 ms, only on a cache miss | at build/first miss only |

Summed SQL time overstates the cost, because the queries run concurrently and include event-loop wait. The isolated benchmark gives the real numbers.

### 1.5 Response size (prod HTML)

| Route | HTML | Of which RSC flight data | DOM nodes |
|---|---|---|---|
| `/map` | 402 KB | 263 KB | 1 030 (216 SVGs, 165 lesson links) |
| `/glossary` | 359 KB | 186 KB | 1 826 |
| U1 lesson | 83 KB | | 383 |
| `/` | 53 KB | | 244 |
| `/review` | 33 KB | 17 KB | 117 |

### 1.6 Client side (headless Chromium via Playwright, no throttling, 2 runs each)

| Route | Mode | JS transferred (decoded) | LCP | TBT | Long tasks | Script time |
|---|---|---|---|---|---|---|
| `/` | dev | 3 588 KB / 16 files | 3.8–8.3 s | 1.9–2.2 s | 10 | 1.4 s |
| `/` | prod | 620 KB / 9 | 1.4–1.7 s | 0.59–0.84 s | 2–3 | 0.43 s |
| `/map` | dev | 3 588 KB | 5.3–5.6 s | 2.5 s | 16 | 1.9 s |
| `/map` | prod | 620 KB | 0.80–0.84 s | 0.39–0.40 s | 4–5 | 0.68 s |
| `/review` | dev | 3 685 KB | 1.5–1.7 s | 1.7 s | 11 | 1.4 s |
| `/review` | prod | 487 KB | 1.1 s | 0.51–0.53 s | 2 | 0.44 s |
| `/glossary` | dev | 3 627 KB | 2.1–3.7 s | 3.1–3.2 s | 9–10 | 2.8 s |
| `/glossary` | prod | 620 KB | 0.63–0.68 s | 0.44 s | 3 | 0.55 s |
| U1 lesson | dev | 5 189 KB / 21 | 3.3–3.5 s | 2.3 s | 12–13 | 1.9 s |
| U1 lesson | prod | 620 KB | 1.5–1.6 s | 0.58–0.65 s | 3–5 | 0.53 s |
| U2 lesson | dev | 5 189 KB | 2.8–3.0 s | 2.0 s | 13–14 | 1.7 s |
| U2 lesson | prod | 620 KB | 1.35 s | 0.57 s | 3 | 0.49 s |

INP proxy (synthetic click to next frame): 6–140 ms in prod and 23–1 093 ms in dev (worst on `/map`).

First-load JS from the prod build's script tags (prefetches excluded):

| Route | Raw | gzip |
|---|---|---|
| `/`, `/map`, `/glossary`, `/review` | 577–591 KB | 179–183 KB |
| Lesson pages | 724 KB | 222 KB |

The extra 41 KB gzip (140 KB raw) on lesson pages is **zod**. It reaches the client because `components/lesson/scenario-player.tsx` imports runtime functions from `lib/scenarios.ts`, which imports `z` at module scope. The remaining ~180 KB gzip is the React and Next runtime.

Fonts are fine. All four families are variable, each `@font-face` is split by `unicode-range` so only latin files download, and a page loads 3–4 woff2 files (86–123 KB). The single CSS file is 72 KB.

### 1.7 Build output (`next build`, prod, with other agents' load on the machine)

- Compile 8.5 s (31 s on the first attempt with a cold cache). **TypeScript takes 59–64 s**, which is most of the build. Static generation of 121 pages takes 27 s. Total about 2 min.
- **Every route is ◐ Partial Prerender** (static shell plus streamed dynamic holes): `/`, `/map`, `/review`, `/glossary`, `/labs`, `/settings`, `/m/[module]` (17 paths), `/m/[module]/[lesson]` (≈92 paths), `/m/[module]/quiz`. None are fully dynamic. Revalidate is 15 min, expire 1 y.
- Total client JS is 13 files, 778 KB raw and 239 KB gzip.

### 1.8 Environment

| Item | Value |
|---|---|
| Load average during the session | 2.8–10.3 (1-min), on 22 cores |
| Processes (peak) | 2 `next-server` (user's plus one agent's), 1 Playwright runner, 7–15 headless Chromium processes, Brave pointed at :3000 |
| User's `next-server` | 2.4 GB RSS (VmHWM 4.0 GB), 61 threads, 1 817 s CPU over 2.6 h (≈19 % of a core on average, ~0 % when idle) |
| inotify watches | User's server 3 861; an agent worktree's server 305 |
| Main `.next` | 418 MB (`.next/dev` 368 MB, of which 275 MB is the Turbopack dev cache; also a stale prod build: 41 MB cache + 18 MB server) |
| `data/course.db` | 100 KB, `journal_mode=delete` (no WAL file) |
| `data/test.db` | 76 KB |
| `.claude/worktrees` | 875 MB. `agent-ae453e65e16c98669` (873 MB including its own 194 MB `.next`) is **not** listed by `git worktree list`, so it is an orphan folder once its agent finishes. |
| Other leftovers | `test-results/` 36 KB, `tsconfig.tsbuildinfo` 268 KB. Both are negligible. |

From the developer's dev log (`.next/dev/logs/next-development.log`):

- 90 "Turbopack has seen frequent file updates and is waiting for the filesystem to settle" messages. Every one names a path under `.claude/worktrees/<agent>/node_modules/…` or `.claude/worktrees/<agent>/data/test.db-journal`.
- Individual waits run up to 31.5 s (back-off steps of 0.5/1.5/3.5/7.5/15.5/31.5 s), typically 16–35 s per `npm ci` in a new worktree.
- The first `○ Compiling / ...` at 00:00:11 overlapped five of these episodes. The browser's first client log line came at 06:05.
- One "Finished filesystem cache database compaction in 27.8s".
- Spurious "✓ Compiled in 2.6–6.7 s" rebuilds happened when nothing in the main repo had changed.

Tailwind does **not** scan worktrees. A probe class written into a worktree file never appeared in the developer's CSS, because Tailwind v4's auto-detection honours `.gitignore`, which lists `/.claude/worktrees/`.

## 2. Root causes, ranked by impact

| # | Cause | Evidence | Who pays |
|---|---|---|---|
| 1 | **Dev-mode React Server Components debug overhead** (owner stacks, fake call sites, source-map lookups, debug chunks), multiplied by 2–3 render passes per request under `cacheComponents` dev validation. | Dev 0.7–4.7 s against prod 0.2–0.6 s for the same routes. Over 30 % of dev CPU is in stack-capture functions. CPU/wall ≈ 1. | Every page view in `npm run dev` |
| 2 | **Too many server-rendered elements on `/map` and `/glossary`.** `/map` renders each module's lesson list twice (identical fallback plus real list), puts 17 Suspense boundaries each calling `getLessonProgressMap()` (17 identical queries, N+1), and draws ~216 icon SVGs. `/glossary` sends all 75 full entries (including `long`, related terms and lesson links) as client props, so 186 KB of flight data on top of the HTML. | `/map` 402 KB HTML, 1 030 nodes. The experiment (one query, one Suspense, skeleton fallback) gave dev 4.5 → 2.6 s and HTML 346 → 200 KB. | Mostly dev (cost grows with elements), also prod CPU (`/map` 800 ms CPU per request) and client TBT |
| 3 | **Turbopack watches the agent worktrees inside the repo.** The project root is the repo root (found via `package-lock.json`), and Turbopack has no watch-ignore option. Next 16.4's `watchOptions` only has `pollIntervalMs`, and `turbopack.root` cannot exclude a subfolder. | 90 settle stalls of up to 31.5 s, spurious recompiles, 2.4 GB RSS (4 GB peak) against 1.2 GB fresh, 3 861 inotify watches against 305, a 275 MB dev cache with a 27.8 s compaction. | Cold compiles, HMR and memory while agents install or run tests |
| 4 | **Redundant per-request DB and sync work.** `syncCards` runs inside `getReviewSummary` (header, every page) and again in `getReviewQueue`/`getReviewSummary` on `/` and `/review`, so 2–4× per request. These run concurrently, so two can try to insert the same new cards; `onConflictDoNothing` hides that. | Prod: 27–50 ms per call, 100–380 ms summed SQL per request. Dev: 3× everything. | Every page, both modes (small in prod) |
| 5 | **zod in the lesson client bundle** (via `scenario-player` → `lib/scenarios`). | +140 KB raw / +41 KB gzip on every lesson page. | Lesson page load and hydration |
| 6 | **Dev cold compile of lessons.** `import(\`@/content/modules/${m.id}/${slug}.mdx\`)` makes Turbopack compile every lesson MDX file into one context on the first lesson hit, and `generateStaticParams` runs in a fresh worker in dev. | First lesson request 10.5 s, including 7.2 s in `generate-params`. Later ones sometimes pay 130–190 ms for `generate-params` plus a 700 ms `getCourse` miss in the worker. | First lesson view after each dev restart |
| 7 | **Machine contention.** | Load 3–10 on 22 cores, CPU/wall ≥ 1, and a fresh dev server on the busy machine matched the developer's warm numbers. | Small for warm requests. It adds to compile time and to `next build`'s 60 s TypeScript step. |

### Contention against app code

If no agents were running, warm request latency would stay about the same: an estimated <10 % drop, because the server is CPU-bound in its own process and the machine has spare cores. What would disappear:

- the 16–35 s "settle" stalls;
- the spurious recompiles;
- roughly half of the dev server's 2.4 GB RSS.

Most of the slowness the user sees on warm pages is dev mode combined with page weight. That is app code and tooling, not the other agents.

## 3. Prioritized fix list

| P | Fix | Expected gain | Effort | Risk | Files |
|---|---|---|---|---|---|
| **P0** | **Use a production server for daily learning.** Add `"serve": "next build && next start -p 3000"` (and optionally `"start:prod": "next start -p 3000"` to skip rebuilding when nothing changed). Mention it in README "Running". Keep `npm run dev` for authoring. | 5–10× faster pages (e.g. `/map` 4.5 s → 0.4–0.6 s, lessons 2 s → 0.25 s), LCP 3–8 s → 0.6–1.7 s, RSS 2.4 GB → 0.24 GB, and no watcher at all. | S | Low. Content edits need a rebuild (~2 min, mostly `tsc`; `next build` could skip type checks via `typescript.ignoreBuildErrors` only for this script, but leave it). | `package.json`, `README.md` |
| **P0** | **Move agent worktrees out of the repo directory**, e.g. `~/repos/ai-leadership-course.worktrees/<agent>`, via the coordinator's worktree setup or Claude Code worktree settings/hooks. Turbopack cannot be told to ignore a subfolder. If moving them is impossible, stop running `npm ci` in worktrees while the developer's dev server runs (for example, hard-link or copy `node_modules` from the main repo). | Removes all settle stalls and spurious recompiles. Dev RSS roughly halves. | S–M | Low. CLAUDE.md "Parallel agents" text and any scripts that assume `.claude/worktrees/` need updating. | coordinator config, `CLAUDE.md`, `.gitignore` (keep the entry) |
| **P1** | **`/map`: one progress read, one Suspense, light fallback.** Read `getLessonProgressMap()` once inside a single Suspense around the module grid (or pass a single promise down), and use a cheap skeleton (or the list without status icons) as the fallback instead of a second full `LessonList` per module. Apply the same pattern to `/labs` (its fallback is a full `LabList`) and to the `ObjectiveList` fallback in `/m/[module]`. | Measured on `/map`: dev 4.5 → 2.6 s, HTML −42 %, 17 → 1 queries. Prod `/map` CPU should drop by ~40 %. | S | Low. The static shell then shows a skeleton for lesson lists instead of status-less lists. Check the a11y/e2e smoke for `/map`. | `app/map/page.tsx`, `app/labs/page.tsx`, `app/m/[module]/page.tsx` |
| **P1** | **Deduplicate review work per request and stop re-syncing on every read.** Wrap `getReviewSummary` (and the cards/completed-lessons reads) in React `cache()` so the header and the page share one result per request. Make `syncCards` run once per process per content version: keep a module-level fingerprint of `getAllCards()` output and skip when unchanged, but always re-sync when the `cards` table is empty (DB reset, tests). Run it once, not concurrently. | Prod: −50–100 ms CPU per page on `/` and `/review`, −25 ms elsewhere. Dev: removes 2–3 sync passes per request. Fixes the concurrent-insert race. | S | Medium-low. A DB reset with unchanged content must still sync (handled by the empty-table check). e2e tests reset `data/test.db`, so run the review specs. | `lib/review.ts`, `components/shell/site-header.tsx`, `app/page.tsx`, `app/review/page.tsx` |
| **P1** | **Keep zod out of the client.** Split `lib/scenarios.ts` into `lib/scenarios-core.ts` (types, `replay`, `expertPath`, `scoreRun`, `describeChange`, `initialMeters`; no zod) and keep the schema, `parseScenario` and `validateScenario` in a server-only module. `scenario-player.tsx` imports only the core. | −41 KB gzip (−140 KB raw) and less parse/hydration work on every lesson page. | S | Low. Unit tests in `lib/scenarios.test.ts` need the new import paths. | `lib/scenarios.ts` (split), `components/lesson/scenario-player.tsx`, `lib/scenario-loader.ts`, `lib/scenarios.test.ts` |
| **P2** | **Slim `/glossary` props.** Pass `GlossaryBrowser` only what the list and search need, and render the long text server-side inside each entry (children/slots) instead of duplicating it in client props. Alternatively, render the list on the server and let the client component only filter by toggling `hidden` on ids. | Flight data 186 KB → est. <60 KB, prod HTML 359 KB → est. ~200 KB, dev `/glossary` 1.5 s → est. <1 s, TBT down. | M | Low–medium. Deep-link focus and search behaviour must be kept (glossary e2e covers both). | `app/glossary/page.tsx`, `components/glossary/glossary-browser.tsx` |
| **P2** | **Cheaper status icons.** `LessonStatus` and `LabTag` render a lucide-react icon (inline SVG) per lesson (216 SVGs on `/map`). Use a CSS-drawn marker or one `<symbol>` + `<use>`. | Fewer elements on `/map` and the module pages. Small in prod, noticeable in dev. | S | Low (visual check in both themes). | `components/course/lesson-status.tsx`, `components/course/lab-tag.tsx` |
| **P3** | **Lesson MDX loading in dev.** Replace the template-string `import()` with a generated static map (`content/modules/index.ts`, one `() => import("./u1-…/01-….mdx")` per lesson, generated by a script or checked by a test). Turbopack then only compiles the lesson requested. | First lesson view after a dev restart: est. 10 s → 3–4 s. No prod change. | M | Low. The map must stay in sync with the content (add a unit test). | `app/m/[module]/[lesson]/page.tsx`, new generated index, `scripts/` |
| **P3** | **Optional dev flag:** `experimental: { reactDebugChannel: false }` in `next.config.ts`, perhaps only when an env var is set. | Measured −25 % on heavy dev pages (`/map` 4.7 → 3.5 s). | S | Medium. Undocumented experimental flag, and it weakens dev error/owner-stack info. Try it only if P0/P1 are not enough. | `next.config.ts` |
| **P3** | **Preload the body font** (Atkinson latin normal) or set `font-display: optional` for the display/mono faces. | Smaller LCP jitter on text-heavy pages (prod LCP is already 0.6–1.7 s under load). | S | Low. | `app/layout.tsx` / `globals.css` |

Suggested order: P0 items first, since they are configuration and need no app changes. Then the three P1 items, which are small and independent. P2 and P3 come after.

## 4. Quick wins the user can apply today

1. **Run the course from a production build:** `npm run build && npx next start -p 3000`, or add the `serve` script above. Stop `npm run dev` first; only one server can own port 3000. This is the single biggest improvement: about 5–10× faster pages and one tenth of the memory.
2. **When you do need `next dev`, restart it now and then.** After hours of worktree churn it holds 2.4 GB and replays a 275 MB cache. A restart drops it to ~1.2 GB. If compiles still feel stuck, delete `.next/dev` while the server is stopped.
3. **Avoid starting the dev server while agents are creating worktrees** (their `npm ci` triggers the 16–35 s settle stalls), or move the worktrees out of the repo (P0).
4. **Delete the orphaned worktree folder** `.claude/worktrees/agent-ae453e65e16c98669` (873 MB, not registered with git) once no agent is using it, and remove `.next/cache` + `.next/server` from the main repo if no prod build is in use there (~60 MB).
5. Don't bother with dev-server flags such as `--turbo` (already on) or polling (`watchOptions.pollIntervalMs`, which makes things worse).

## 5. What not to bother with

- **Tailwind source scanning.** Verified: worktrees are not scanned (gitignored), and the CSS is 72 KB.
- **SQLite tuning (WAL, indexes, connection pooling).** The DB is 100 KB, queries take 2–7 ms, and `attempts` already has `(item_id, at)` and `objective_id` indexes. The cost is the number of calls, not the queries (fixed by P1).
- **Mastery-from-the-log.** 0.2–0.9 ms today. Even with a synthetic 5 000-attempt log, all objectives compute in 83 ms. Revisit (incremental or cached mastery) only if a learner's log really grows into the thousands.
- **`"use cache"` loaders.** They hit in both dev and prod. The only misses are the first call per process and the short-lived dev `generate-params` worker.
- **`dbReady()`/migrations.** They run once per process in prod (29 ms). In dev they run once per route module instance, about 30 ms each, only on the first hit.
- **MDX compile, `splitSteps`, `collectCheckIds`, glossary `<Term>` validation.** MDX is compiled at build/HMR time (import 6 ms). `splitSteps` takes 15 ms and `collectCheckIds` 1.3 ms. The term scan (76 ms) runs only on a glossary cache miss.
- **Glossary search over 75 terms.** INP proxy ≈ 9–12 ms. It uses `useDeferredValue` and precomputed haystacks, which is fine.
- **Fontsource imports.** These are 4 variable families with unicode-range subsets, and only latin downloads (3–4 files per page).
- **`motion`.** It is listed in `package.json` but not imported anywhere, so it never ships. You can remove the dependency for tidiness; it has no runtime impact.
- **Popovers and the lesson shell.** Both use the native Popover API and light effects, with no measurable cost.

## 6. After the fixes (branch `perf-fixes`)

Measured 2026-11-05 in a worktree outside the repo (`../ai-leadership-course-wt/perf`), with a copy of `data/course.db`, by the same method as §1.1: a Node `fetch` loop that reads the full body, 6 passes over the routes and then 4 more, against a fresh `next dev` (:3471) and `next build` + `next start` (:3472). "Before" was measured in the same session on the base commit (`75bbc36`), so both columns saw the same machine load (1-min load average 3.8–7). Ranges are warm requests, full body, in ms.

### 6.1 What changed

| §3 item | Done | Notes |
|---|---|---|
| P0 production server | `npm run serve` (`next build && next start -p 3000`); README explains serve against dev, the shared DB and the ~2 min rebuild | `npm start` restarts without rebuilding. |
| P0 worktrees outside the repo | CLAUDE.md "Parallel agents" now requires `../ai-leadership-course-wt/<name>` | Whoever creates the worktrees must follow it; nothing in the repo creates them. |
| P1 `/map` | Lesson lists render once; each module's fallback is one placeholder `div` sized to its list; `getLessonProgressMap` is cached per request (17 queries → 1). `/labs` gets the same placeholder fallback. | The `/m/[module]` objective fallback was left as is: 2–6 rows. |
| P1 review dedupe | `ensureCardsSynced` keeps a per-process fingerprint of the card content plus the `cards` row count and does the full sync only when either changed (content edit, DB reset, e2e `DELETE FROM cards`). Syncs are serialized per process; inserts stay insert-or-ignore on the primary key, so two server instances can't duplicate a card. `getReviewSummary` is cached per request, so the header's due count and the page share one result. | A no-op sync now costs one `count(*)`. |
| P1 zod out of the client | `lib/scenarios-core.ts` (types, validation, replay, scoring; no zod) and `lib/scenarios.ts` (schema, `parseScenario`, re-exports the core, compile-time check that the schema output equals the core types). `scenario-player.tsx` imports the core. No other client component reached zod. | |
| P2 `/glossary` props | The client gets id, term, aliases, category, short, long, related ids (names looked up client-side) and indexes into one shared lesson-link list, instead of full `GlossaryEntry` objects with raw refs next to their resolved forms. | See 6.4 for why the entries are not server-rendered. |
| P2 status icons | `LessonStatus` and `LabTag` draw lucide's shapes with a CSS mask (`glyph` utility in `globals.css`): one empty element instead of an `<svg>` with 1–4 children. Pixel-identical in both themes; `CanvasText` in forced-colors mode. | |
| P3 MDX static import map | Skipped | See 6.4. |
| P3 `reactDebugChannel: false` | Left off | See 6.4. |
| P3 font preload | Skipped | Fontsource files are hashed through the CSS, so a preload needs build-time URL plumbing for a small LCP gain on already-fast prod pages. |

### 6.2 Server response time per route (ms, full body)

| Route | Dev before | Dev after | Prod before | Prod after |
|---|---|---|---|---|
| `/` | 2 370–2 440 | 2 290–2 540 | 230–310 | 190–250 |
| `/map` | 4 660–5 160 | 3 020–3 420 | 470–650 | 250–320 |
| `/review` | 760–980 | 710–890 | 170–210 | 140–200 |
| `/glossary` | 1 390–1 510 | 1 380–1 610 | 250–280 | 210–300 |
| `/m/u1-agent-craft` | 1 280–1 480 | 1 260–1 480 | 210–280 | 190–220 |
| U1 lesson (`01-the-agent-loop-felt`) | 2 230–2 500 | 2 220–2 460 | 240–290 | 210–260 |
| U2 lesson (`03-writing`) | 2 020–2 220 | 2 010–2 620 | 220–240 | 190–260 |
| First lesson after a dev restart (cold, includes compile) | 25 600 | 21 100 | | |

Prod CPU per request (10 sequential requests, `/proc/<pid>/stat`): `/map` 269 ms (was 798 in §1.2), `/` 214, `/review` 157, `/glossary` 192, U1 lesson 289. Prod RSS 0.32–0.35 GB.

**The day-to-day change is `npm run serve`:** every page in 0.15–0.32 s, against 0.7–3.4 s in dev after the fixes.

### 6.3 Payload

| | Before | After |
|---|---|---|
| `/map` prod HTML / RSC flight | 411 KB / 266 KB | 168 KB / 105 KB |
| `/map` dev HTML | 358 KB | 183 KB |
| `/glossary` prod HTML / flight | 359 KB / 185 KB | 303 KB / 130 KB |
| `/glossary` dev HTML / flight | 272 KB / 97 KB | 245 KB / 70 KB |
| Lesson first-load JS (raw / gzip) | 724 KB / 222 KB (§1.6) | 645 KB / 198 KB, no zod |
| Other routes' first-load JS | 577–591 KB / 179–183 KB | unchanged |

### 6.4 Findings and decisions

- **Dev is still bound by React's dev machinery, not app code.** A CPU profile of 11 dev requests to `/` after the fixes: app chunks took under 0.5 s of 37 s; the rest is owner-stack capture, fake JSX call sites, source-map lookups and module loading in `next/dist/compiled`. `/` does very little app work and still takes about 2 s in dev. That is why `/`, `/glossary` and the lessons barely moved in dev while `/map`, which had twice the elements it needed, dropped by a third.
- **`reactDebugChannel` stays off.** It measured −25 % on heavy dev pages (§1.3), but it is undocumented and weakens dev error and owner-stack information, which is what dev mode is for. With `npm run serve` for learning, dev is only for authoring, where 1–3 s per page is tolerable.
- **Lucide icons cost elements, not client boundaries.** Swapping the lucide components for plain inline `<svg>` with the same shapes did not change dev `/map` (3.4 s). Removing the icons entirely gave 2.7 s, and the CSS-mask glyphs gave 3.0–3.1 s.
- **Why `/glossary` still sends the long text to the client.** Anything a server component renders also goes into the RSC payload, and the page's payload is sent twice (the prerendered shell's tree plus the streamed render, a cacheComponents/PPR behaviour of this Next version). Server-rendering the 76 entries would have moved `long`, the related links and the lesson links from compact props into element trees with class names, which is larger than the data. Removing the duplicated fields cut the props from 81 KB to 55 KB per copy. The rest of the gap to the doc's estimate is that double payload.
- **The MDX static import map was not worth it.** Importing one lesson statically (the best case for a generated map) cut the first lesson after a dev restart from 21.6 s to 19.8 s. Most of that request is `generate-params` (7.3 s, a fresh worker loading the course) and compiling the lesson components, which a map does not change. It would add a generated file that must stay in sync with the content.
- The zod split saved 79 KB raw / 24 KB gzip on lesson pages, less than §1.6's 140 / 41 KB estimate. zod is gone from every client chunk; the remaining difference to other routes is the lesson components themselves.

## Appendix: method

- Route timings came from a Node `fetch` loop that reads the full body: 5 runs on :3000 and :3461, 6 on :3462. CPU/wall came from `/proc/<pid>/stat` utime+stime around N sequential requests.
- Server probes were temporary `appendFileSync` timers around libsql `execute`, `migrate`, `syncCards`, `getReviewSummary`, the mastery loop, cache-miss markers inside the `"use cache"` bodies, the MDX import, `splitSteps`, `collectCheckIds`, and the glossary scan. They were removed before commit.
- CPU profiles came from `node --cpu-prof` on `next dev` and `next start`.
- Client metrics came from Playwright Chromium: navigation timing, `largest-contentful-paint` and `longtask` observers (TBT = Σ(longtask − 50 ms)), CDP `Performance.getMetrics`, and response bodies grouped by resource type.
- The watcher evidence comes from the developer's `.next/dev/logs/next-development.log` and the `/proc/<pid>/fdinfo` inotify counts. The Tailwind check used a probe class in a worktree file, compared against the developer's served CSS.
