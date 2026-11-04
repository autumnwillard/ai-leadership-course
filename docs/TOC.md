# Table of Contents (for approval)

> Draft 2026-11-04. Lesson-level structure for v1. Once this is approved, Claude drafts all lesson content without further sign-off (SPEC §10).
> Each lesson is 10–15 min, opens with a situation, and has its interactive centerpiece shown after the →. Every module ends with a **scenario quiz** (mastery at 80%) and a **practical artifact** you self-score against a rubric and an exemplar.
> 🧪 = includes an **agent lab**: instructions to try it in Claude Code or chat, with where / model / effort stated when it matters.
> Total: ~20 h (shared core ~11 h, engineering ~3.5 h, product ~2.25 h, capstones ~3 h).

---

## Shared core

### C0. Start here (0.25 h)
1. **What changed in the last 6 months.** A skimmable timeline of models, agents, adoption and regulation → interactive timeline.
2. **Diagnostic: what would you do?** 12 scenarios → a personal path with "likely known" modules marked, and your leadership radar (use / judge / lead / talk).

### C1. Talk credibly: the concepts behind every AI decision (1.5 h)
1. **How it works in one picture.** Prediction from context, hallucination, non-determinism → "it worked when I tried it" exercise.
2. **Tokens, tiers and the cost/quality/speed dial.** Model tiers, reasoning effort, context size → tradeoff dial widget.
3. **The four levers.** Better context → connect your data (RAG) → tools and actions → fine-tuning → "which lever?" matcher.
4. **Agents, MCP and Skills.** What an agent is (model + tools + loop), why the harness matters, MCP as the plug, Skills/AGENTS.md as packaged know-how → agent loop diagram.
5. **Evals and the lethal trifecta.** The two ideas every leader must know, previewed here and covered in depth later → trifecta toggle.
6. **Decode the meeting.** A design-review transcript where you flag the hand-wavy claims and pick the best follow-up question → explain-it-to-the-CFO exercise.

*Artifact:* your personal one-page "AI concepts cheat sheet," auto-assembled from the module's Ask cards.

### C2. Your AI-powered work week (1.5 h)
1. 🧪 **Monday: research and synthesis.** Tickets, NPS and transcripts → spot the fabricated quote.
2. 🧪 **Tuesday: data analysis without waiting on a data scientist.** → catch the wrong cohort definition.
3. 🧪 **Wednesday: writing specs, strategy and reviews.** AI as drafter, critic and editor; fighting sycophancy → critique a "too-confident" draft.
4. **Thursday: meetings, comms and stakeholder prep.** What not to paste into tools; checking recaps → find the missed decision.
5. 🧪 **Friday: delegating to agents.** Status reports, connectors, what is safe to hand off → delegate / assist / do-it-yourself sorter.
6. 🧪 **Build your context library.** Persistent project context, prompt library, and a weekly "what AI did / what I fixed" log → agent lab (terminal): set up a project folder with a `CLAUDE.md` and context files, then compare outputs with and without them.

*Artifact:* "My AI week," a one-page personal workflow plan with delegate/verify rules.

### C3. Choosing tools, evaluating vendors, spotting hype (1.5 h)
1. **How the market actually looks.** Multi-model is normal, model churn, why loyalty to one lab isn't a strategy → market map.
2. **Reading claims: benchmarks, demos and productivity stats.** The real evidence range (METR, Microsoft, DORA) → claim triage (credible / needs evidence / misleading).
3. **Agent washing and the demo-to-production gap.** → red-flag hunt in a fictional vendor demo.
4. 🧪 **The vendor call.** Due-diligence questions → role-play: push back on a vendor pitch.
5. **Tool selection and tool sprawl.** Selection rubric, standardize vs. let teams choose → approve / consolidate / deny five requests.
6. **Launch-day triage.** A new model drops. Ignore it, test it, or switch? → mock announcement.

*Artifact:* a vendor scorecard for a given scenario.

### C4. Judging AI opportunities and proposals (1.5 h)
1. **Should this be AI at all?** Verifiability, error tolerance, volume, deterministic alternatives → AI / not AI / AI + human swipe drill.
2. **Copilot vs. agent vs. autopilot.** AI-native vs. bolted-on, and the chat-sidebar anti-pattern → spectrum placement.
3. **Portfolio triage.** 12 ideas, fund 2 → value × verifiability grid.
4. **When your team proposes X.** Ask cards for fine-tuning, RAG, "an agent that takes actions," and "we'll use the best model" → approach chooser.
5. **What a credible plan contains.** Evals with an owner, failure handling, cost, data → review three proposals (approve / with conditions / send back).
6. **Build, compose, or buy.** → decide using a vendor quote, an internal estimate and data constraints.

*Artifact:* an opportunity memo with a go/no-go call.

### C5. Is it working? Cost, ROI and measuring impact (1.25 h)
1. **Why the bill rose when prices fell.** Cost per task, not per token → bill explainer.
2. **Metrics that resist gaming.** Outcomes vs. outputs, DORA / DX, usage-mandate anti-patterns, self-reported "N PRs a month" claims → Goodhart game.
3. **Reading a misleading dashboard.** → write the 3-sentence exec summary.
4. **Budgets and spend controls.** Tier defaults, caps, per-team budgets → cost / value / ROI calculator.
5. **Presenting ROI honestly.** Baselines and the J-curve → board-question role-play.

*Artifact:* an exec impact update.

### C6. Risk, trust, governance and regulation (1.25 h)
1. **Prompt injection and the lethal trifecta in depth.** Real incidents → trifecta checker across 6 agent setups.
2. **Data and shadow AI.** What goes into which tool, vendor data terms → the paste incident (branching).
3. **Who owns what.** You vs. security vs. legal vs. procurement → ownership sorter.
4. **Regulation you need to know (Nov 2026).** EU AI Act dates, US state laws, provider vs. deployer → feature-to-category sorter.
5. **Writing a usable AI policy.** → policy builder stress-tested against 8 incidents.

*Artifact:* a one-page team AI policy.

### C7. Leading adoption (1.5 h)
1. **Adoption is social.** Peer and manager effects, why mandates fail → rollout simulator.
2. **The rollout shape.** Pilot → champions → visible wins → broad access → norms, plus a readiness checklist → org diagnosis.
3. **Upskilling that sticks.** Hands-on time, demo days, shared playbooks → design an enablement plan.
4. 🧪 **Hard conversations.** The skeptic, the anxious junior, the over-enthusiast → three role-plays.
5. **Hiring and roles in an AI-allowed world.** Interview redesign, changing role shapes → rewrite an interview loop.

*Artifact:* a 90-day adoption plan.

### C8. Talking AI strategy, and your changing role (0.75 h)
1. **A credible AI strategy narrative.** Bets, non-bets, moats when models commoditize → rewrite a hype-filled strategy memo.
2. 🧪 **Exec Q&A.** → simulator with 6 tough questions.
3. **How your role is changing.** Judgment and taste up, document production down → reflection.
4. **Staying current.** Who to follow and how to read a launch → build your feed.

*Artifact:* a one-page AI strategy memo.

---

## Engineering track

### E1. Your team wants coding agents: choosing and piloting (1.25 h)
1. **The landscape and the three modes.** Pair, delegate, automate; harness vs. model → mode matcher.
2. **Designing a fair bake-off.** → choose tasks, cohort and criteria; feedback flags bias.
3. **Making the call.** Admin controls, data terms, seats vs. usage → scorecard decision across three tools.
4. **Case studies.** Microsoft's rollout and an AI coding budget blown in 4 months → what would you have done?

*Artifact:* a one-page pilot plan.

### E2. Workflows that actually work (1.25 h)
1. 🧪 **Same tool, different results.** Spec → isolate → verify → review → compare two engineers' sessions.
2. 🧪 **The repo is the interface.** Tests, AGENTS.md, shared skills and hooks → "agent doesn't work for our codebase" Ask card.
3. **Task fit and parallel agents.** → backlog sorter (pair / delegate / automate / human-only).
4. **Case studies: OpenAI, Anthropic, and one practitioner at agent scale.** Includes Lauren Tan (xAI, Grok Bot): "trust first, then parallel," and automating repeated review comments as rules → identify which practices transfer to your team.
5. **Your team playbook.** → pick 5 norms from 15 and justify.

*Artifact:* a team agent playbook.

### E3. The bottleneck moved: review, quality and security (1.0 h)
1. **When PR volume triples.** → bottleneck simulator.
2. **Risk-classified review lanes.** → design lanes for a fictional codebase.
3. **Agent security controls you ask for.** Sandboxing, least privilege, MCP/skill approval, and the "overnight contract" for unattended runs (goal, finish condition, permissions, escape hatch) → "can the agent access prod?" and "can it run overnight or auto-merge?" Ask cards.
4. **Postmortem.** An agent-caused incident → pick the 3 changes that would have prevented it.

*Artifact:* a review policy redesign.

---

## Product track

### P1. Prototyping to learn (1.0 h)
1. **Prototype or write?** Fidelity and audience → decision drill.
2. **Picking the tool.** → tool matcher (6 goals).
3. **The prototype escaped.** Sales promised it to a customer → branching scenario.
4. 🧪 **Build one.** A 30-minute prototype via an agent lab (Claude Code or a chat artifact, your choice) plus reflection. Not graded on code.

*Artifact:* a team prototype-to-production policy.

### P2. Shipping AI features: the decisions a PM owns (1.25 h)
1. **How much autonomy?** Suggest → draft → act with undo → act and report → autonomy dial with failure playback.
2. **Defining "good".** Concrete pass/fail checks, owning quality → rewrite vague criteria.
3. 🧪 **Read the outputs.** 25 support-bot answers → pass/fail with pattern counts.
4. **Designing for when it's wrong.** Sources, "I don't know," undo, escalation → UX critique.
5. **Launch or not, and what to watch after.** → beta-results decision.

*Artifact:* an AI feature one-pager.

---

## Capstones (pick 2–3, ~1–1.25 h each)
1. **Vendor bake-off.** A pilot sheet with a hidden flaw, plus pricing models.
2. **"The board wants AI."** Triage 12 ideas, including regulatory flags.
3. **Org-wide rollout.** A 90-day plan, policies and talk tracks.
4. **The AI feature that's "mostly fine."** Read outputs, diagnose, and explain a 3x bill.
5. **The PR flood.** Agent output is overwhelming code review.
6. **The CEO "10x" memo.** Respond to a hype-driven mandate.

**Then vs. now:** re-attempt your C0 diagnostic and compare.

## Reference (always available)
- **Glossary:** ~90 terms with hover popovers.
- **Ask cards:** every "When your team proposes X" card in one place.
- **Leader's toolkit:** all artifacts and templates, printable.
- **Review queue:** spaced-repetition review.

---

_Lauren Tan research merged into E2.4, E3.3 and C5.2 (see `docs/research/expert-lauren-tan.md`). She is presented as a practitioner and vendor voice, and her numbers are labeled as self-reported._
