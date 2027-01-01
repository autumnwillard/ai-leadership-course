# Product

<!-- impeccable:product-schema 1 -->

> Written by an agent from SPEC.md, docs/TOC.md and docs/DESIGN.md during a design exploration (2026-11-05). No interview took place, so every line below is inferred from those files and may still need confirming.

## Platform

web

## Users

Product managers, engineering managers and people who want to lead both kinds of team through AI adoption. Each person runs their own local copy. Mixed technical background. They know APIs and MCP and have used AI tools, but learned ad hoc, so expect gaps in: a coherent mental model, judging technical proposals, productivity evidence, the agent security model, cost mechanics and leading adoption. They study in 10–15 minute sessions, on localhost. The app adds up how long the course takes from the lessons that are written, so no total is written down here.

## Product Purpose

Starboard is an interactive, local-only course that teaches leaders to *use* AI well and lead its adoption. It does not teach how to build AI. Success means the learner can brief, steer and review agents in their own work. They can hold credible conversations with engineers, executives and vendors, choose the right approach (including no AI), and lead adoption across teams.

## Positioning

A course built around real agent labs: the app gives precise instructions, the learner runs the lab in their own Claude Code or chat, then comes back to reflect and self-check. The app itself never calls a model. It teaches judgment through situations, not definitions.

## Operating Context

- Mostly reading: lesson steps on one scrolling page, with an interaction every 1–3 minutes (predict, scenario checks, centerpiece interactions).
- Agent labs happen beside the app, in a terminal (`cd labs/... && claude`) or a chat window. Lab tags: [T] terminal, [C] chat, [T/C] either.
- Short, frequent sessions with a weekly rhythm goal. The dashboard answers "what next?" and the lesson page is where the time goes.
- Single user, localhost, works offline. Fonts are self-hosted via Fontsource.

## Capabilities and Constraints

- Screens: Dashboard, Course map, Lesson (one scrolling page, sticky bar with Mark complete and Next), Module quiz (80% to pass, retake any time), Review (FSRS queue), Your answers (everything they wrote in lessons), Glossary, Progress, Settings, Labs index.
- Curriculum: Use (U0–U4) → Judge (J1–J5) → Lead (L1) → Engineering (E1–E3) / Product (P1–P5) → Capstones. 92 lessons, 38 agent labs. Nothing is locked.
- Per-objective mastery: Not started → Attempted → Familiar → Proficient → Mastered. Mastered needs a correct answer on a later spaced check, and levels decay.
- Confidence rating (Guess / Unsure / Sure) on every check; confident wrong answers come back sooner.
- No XP, leaderboards or punitive daily streaks.
- ⌘K search and keyboard-first quizzes are part of the spec.
- Next.js app (a version with breaking changes; see AGENTS.md).

## Brand Commitments

- Name: Starboard. The identity is sci-fi, and it should feel distinctive and bring delight.
- Pinned aesthetic: "a futuristic/sci-fi game menu design. thin glowing lines, blue/teal colors, grid/neural network like shapes." This means a clean, luminous, thin-line holographic HUD. Heavy, themed or retro worlds (CRT, neon-noir, orrery, biotech, corridor) were tried and rejected.
- Reading comfort outranks spectacle in lessons (DESIGN.md §1).

## Evidence on Hand

- Real curriculum: `docs/TOC.md`, `content/course.yaml`, `content/modules/*/module.yaml`, the U1 quiz in `content/modules/u1-agent-craft/quiz.yaml`, and the U1.1 lesson MDX.
- No testimonials, users or metrics beyond a learner's own local progress. Don't invent any.

## Product Principles

1. Situation first: every lesson opens on a real moment.
2. Use before judge before lead.
3. Judgment over mechanics, except in the Use block, where the mechanics are the skill.
4. No fluff artifacts: the learner keeps working files.
5. Motivation without manipulation: rhythm, mastery and review, never streak guilt.

## Accessibility & Inclusion

WCAG 2.2 AA, reduced-motion fallbacks, mastery and status never shown by color alone, single-key shortcuts that can be turned off (SC 2.1.4), and full keyboard operation for checks, ordering and matchers.
