# AI Leadership Course — Spec

> Status: **Draft v0** (2026-11-04). Sections marked _TBD_ will be filled in from the research in `docs/research/`.

## 1. Purpose

An interactive, local-first course on AI for product managers and engineering managers. Focus is high-level implementation, vocabulary, and decision-making — not ML math.

### Outcomes (by the end, the learner can…)
1. Hold informed conversations about AI with engineers, executives, and vendors.
2. Choose the right AI approach/tool for a given problem (and know when *not* to use AI).
3. Lead AI adoption and implementation across product and engineering teams.

## 2. Audience
- Primary: the author (PM / EM perspective), single user, running locally.
- Assumed background: mixed. Knows some technical terms, has worked with APIs, knows what MCP is, and has used AI tools, but learned as needed and on their own, so there are gaps. The course should fill gaps systematically without re-teaching basics at length.
- Size: ~15–25 hours for v1 (8–12 modules), expandable later.

## 3. Learning experience
Inspired by Codecademy, Khan Academy, and similar platforms.
- Short lessons with heavy use of visuals (diagrams, animations, interactive widgets).
- Hands-on interactive exercises: _TBD (see `docs/research/interactivity.md`)_
- Assessments: per-lesson checks, module quizzes, scenario-based capstones. _TBD_
- Labs: simulated/offline by default, plus **optional live labs** that call real models when an API key is configured locally (with cost guardrails).
- Progress tracking: lesson completion, quiz scores, streaks/mastery. Stored locally.

## 4. Curriculum
_TBD — see `docs/research/curriculum-engineering.md` and `docs/research/curriculum-product.md`._
Constraint: content must reflect the current state of AI (sources from roughly Aug–Nov 2026).

## 5. UI / UX
_TBD — see `docs/research/ui.md`._

## 6. Technical architecture
- Runs locally only (no auth, no hosting) for now.
- Stack: _TBD — chosen from research (no prior preference)._
- Persistence: local (e.g., SQLite or browser storage). _TBD_
- Content format: lessons authored as files (e.g., MDX) so content is easy to update. _TBD_

## 7. Non-goals (v1)
- Multi-user accounts, hosting, payments.
- Deep ML theory / math.

## 8. Open questions
_TBD_
