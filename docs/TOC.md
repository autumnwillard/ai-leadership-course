# Table of Contents

> **v2, 2026-11-04.** Rebuilt from the practitioner review ([`docs/reviews/toc-review.md`](reviews/toc-review.md)). Once this is approved, Claude drafts all lesson content without further sign-off (SPEC §10).
>
> **2026-12-24:** the product track grew from three modules to five at the course owner's request (SPEC §10). Later the same day: a new L1.2 on company bottlenecks, AI reviewers in E3, ownership and bias in J5, staying sharp in L1, one capstone swapped, and realistic lab times.
>
> **Order:** Use → Judge → Lead, then the two role tracks, then capstones. Nothing is locked.
>
> **Lessons:** 10–15 min each, situation first. In the Use block, the hands-on mechanics *are* the skill. Each module ends with a short scenario quiz (mastery at 80%). Where there's an artifact, it is something you keep and use (a setup folder, a skill, a repo diff, an eval set, or a policy), not a memo written for the course.
>
> 🧪 marks an **agent lab**, where you do it in your own agent with instructions from the app. The tag shows where: **[T]** terminal (Claude Code, in a `labs/` folder), **[C]** chat, **[T/C]** either. Model tier and effort are given on the lab card only when they matter.
>
> **Total ≈ 22.5 h:** Use 5 · Judge 5 · Lead 1.75 · Engineering 3.0 · Product 4.5 · Capstones 2.5 (with slack for labs running long). **28 agent labs.**

---

# Shared: Use (5 h)

### U0. Start here (0.6 h)
1. **What AI is, and what this course is for.** The basics with no background assumed: how today's AI works, chat vs. agent, what it's good and bad at, and where the course takes you.
2. **Does your AI plan still hold?** What changed in the last six months, line by line in a real plan, then a timeline of models, agents, adoption and regulation.
3. **Find out where to start.** The diagnostic: 12 "what would you do?" scenarios. It recommends modules to skip.
4. **Meet Larkspur, the company in the examples.** Try the made-up company's product, hit its bug and meet the people. Five minutes.

### U1. Agent craft (2.0 h)
1. 🧪 [T] **Watch an agent work.** A first real run, then the picture of what happened (context window, tools, non-determinism), drawn on your own session.
2. 🧪 [T] **Tell an agent what you want, and how to check it.** The same task delegated with and without a brief, and the "restate the brief back to me" trick.
3. 🧪 [T] **Stop repeating yourself to an agent.** Sort notes between a prompt, `CLAUDE.md` and a skill, then `CLAUDE.md` as "rules I'm tired of repeating," with outputs compared with and without it.
4. 🧪 [T] **Check the plan before the work starts.** Break the work down, approve the plan, use checkpoints.
5. 🧪 [T] **Step in when an agent goes wrong.** Spot loops, scope creep and test-gaming, then interrupt, rewind or restart.
6. 🧪 [T] **Check an agent's work in ten minutes.** Demand evidence, read diffs rather than narration, spot-check by risk.

### U2. Your work with agents (2 h)
1. 🧪 [T] **Research and synthesis.** Tickets, NPS comments and transcripts → catch the fabricated quote.
2. 🧪 [T] **Data analysis.** A usage export → catch the wrong cohort definition.
3. 🧪 [T/C] **Writing.** The agent as drafter, critic and editor, and how to beat sycophancy.
4. 🧪 [T] **MCP in practice.** Connect a read-only server, then a write tool, and see exactly what you granted.
5. 🧪 [T] **Package it.** Turn a task you've done twice into a skill.
6. 🧪 [T] **Make a skill good.** Descriptions that trigger, what to leave out, testing against no skill, and vetting other people's.
7. 🧪 [T] **Your agent setup.** Your rules, a skill and a connection in one folder for your own work.

*Artifact: your personal agent setup: a folder with a `CLAUDE.md`, one skill, one MCP connection, and a started "what AI did / what I fixed" log.*

### U3. Scaling yourself (1.25 h)
1. **The trust ladder.** Fifty runs, three jobs, one price per mistake → local → checked → longer → parallel → unattended. Trust first, then parallel.
2. 🧪 [T] **Two agents at once.** Separate checkouts, a clash git can't see, and the bottleneck moving to your review.
3. 🧪 [T] **Hooks, and picking the right tool.** What prompts, `CLAUDE.md`, skills, hooks, MCP and subagents are each for, then a rule that holds even when you ask to break it.
4. 🧪 [T] **The overnight contract, small.** A bounded unattended run (goal, finish condition, permissions, escape hatch), then a morning audit.
5. 🧪 [T] **Debug a bad session.** Find the root cause in a transcript and fix the setup, not the output.

---

# Shared: Judge (5 h)

### J1. Concepts that drive decisions (0.75 h)
1. **Tiers, effort and the cost/quality/speed dial.** → tradeoff dial widget.
2. **The four levers.** Context → RAG → tools → fine-tuning → "which lever?" matcher.
3. **Decode the meeting.** Flag the hand-wavy claims in a design-review transcript and pick the best follow-up question.

### J2. Tools, vendors and hype (1.25 h)
1. **Reading claims.** Benchmarks, demos, and the real range of productivity evidence → claim triage.
2. **Agent washing and the demo-to-production gap.** → red-flag hunt in a vendor demo.
3. **The vendor call.** → role-play: push back on a pitch.
4. 🧪 [T] **Your personal eval set.** 8–10 of your real tasks, run on two tiers or tools and compared. This is your launch-day answer to "should we switch?"
5. **Tool sprawl.** Approve, consolidate or deny five team requests.

*Artifact: your eval set, kept and re-run.*

### J3. Should this be AI? Judging proposals (1.0 h)
1. **AI / not AI / AI + human.** → swipe drill.
2. **The autonomy spectrum.** Copilot → agent → autopilot, kept short.
3. **When your team proposes X.** The levers as Ask cards (fine-tune, RAG, "an agent that takes actions," "the best model").
4. **What a credible plan contains.** Review three proposals: approve, approve with conditions, or send back.
5. **Build, compose or buy.** → decide using a vendor quote, an internal estimate and data constraints.

### J4. Cost and impact (1.0 h)
1. **Why the bill rose when prices fell.** Cost per task, not per token → bill explainer.
2. **Metrics that resist gaming.** Outcomes vs. outputs, and the "N PRs a month" trap → Goodhart game.
3. 🧪 [T] **The misleading dashboard.** An agent analyzes the usage export, you catch the denominator trick, then write a 3-sentence exec summary with a baseline.
4. **Budgets, caps and tier defaults.** → cost calculator.
5. **Exec Q&A.** Including "why aren't we 10x?" → simulator.

### J5. Risk and governance (1.0 h)
1. 🧪 [T] **Inject your own agent.** A planted instruction in a sandbox, then the lethal trifecta across permission settings.
2. **Permissions and sandboxing you should demand.** Modes, least privilege, MCP and skill approval.
3. **Data, ownership and shadow AI.** What goes into which tool, and who owns what comes out → the paste incident (branching).
4. **Regulation.** EU AI Act dates, US state laws, provider vs. deployer → flag the high-risk features.
5. **A one-page AI policy.** An owner per row, including who answers for a biased or wrong decision, stress-tested against 8 incidents.

*Artifact: the one-page team AI policy.*

---

# Shared: Lead (1.75 h)

### L1. Leading adoption (1.75 h)
1. **Adoption is social, and the rollout shape.** Peer effects, why mandates fail, pilot → champions → visible wins → norms.
2. **Where it gets stuck next.** Sharing, setup, environments, review, tests: what Shopify, Figma, Stripe, Linear and Anthropic hit, and what they changed → review simulator, then find your team's stuck step.
3. **Show your session.** Upskilling by reviewing real agent sessions together, not with slide decks.
4. 🧪 [T] **Ship the shared asset.** Turn one person's good setup into the team's: what to share, how people join, who prunes it. Includes Figma's PM OS.
5. 🧪 [C] **Hard conversations.** Role-play the skeptic, the anxious junior and the over-enthusiast in chat (scripted in-app version also available).
6. **Hiring, roles and staying sharp.** Interviews for an AI-allowed world, how juniors learn, and keeping people able to judge work they no longer do by hand.
7. **Staying current.** A short feed, with re-running your eval set as the habit.

---

# Engineering track (3.0 h)

### E1. Piloting coding agents (1.0 h)
1. **Pair, delegate, automate.** Harness vs. model → mode matcher.
2. **Designing a fair bake-off.** Trust before parallelism as a pilot rule; feedback flags bias.
3. **Making the call.** Admin controls, data terms, seats vs. usage → scorecard decision.
4. **Case: the budget blown in 4 months.** → branching scenario.

*Artifact: a one-page pilot plan.*

### E2. Team workflows that work (1.0 h)
1. 🧪 [T] **Same ticket, twice.** "Just fix it" vs. spec → plan → isolate → verify, on the demo codebase.
2. 🧪 [T] **The repo is the interface.** Commit an `AGENTS.md`, a `/verify` skill and a hook, and give agents an environment they can't break (Stripe's devboxes).
3. **Task fit at team scale.** Backlog sorter, and when to parallelize.
4. **Practices that transfer.** Trust first, then parallel; make the shortcut the correct path. Includes the Lauren Tan / Grok Bot case, with a vendor-voice caveat.

*Artifact: the repo diff from E2.2.*

### E3. Review, quality and security (1.0 h)
1. **When PR volume triples.** Where the queue moves: review, then tests, then merging. What an AI reviewer catches and misses → bottleneck simulator.
2. 🧪 [T] **Compile a review comment.** For the whole codebase: turn a repeated comment into a lint rule, hook or `AGENTS.md` rule, then verify it fires.
3. **Risk-classified review lanes.** Which changes a person must read, and which an AI reviewer can clear → design lanes for a fictional codebase.
4. **Agent security controls.** Sandboxing, least privilege, secrets → the "can it access prod?" and "can it run overnight or auto-merge?" Ask cards.
5. **Postmortem.** An agent-caused incident → pick the 3 changes that would have prevented it.

*Artifact: a review-lanes policy.*

---

# Product track (4.5 h)

Two different uses of AI, kept apart on purpose: P2 is AI in the team's *own process*, and P5 is AI in the *product customers use*.

### P1. How AI is changing product management (0.75 h)
1. **What AI speeds up, and what it doesn't.** Output is up and outcomes aren't keeping pace → rework one week of a PM's calendar.
2. **Who builds now?** PMs who ship changes with agents → set the lanes before someone needs them.
3. **Whose advice to trust.** Vet voices on AI and product by evidence, date and conflicts of interest.

### P2. AI in your product process (1.0 h)
1. **Pick the process.** Eight internal processes, one slot → choose what to hand over, and to what degree.
2. **Discovery without fake customers.** Where AI helps with interviews, and why synthetic users can't tell you what you don't know.
3. 🧪 [T] **Build the intake loop.** Route a week of messy feedback with an agent, then score it against human labels.
4. **Run it as a team.** Owner, audit and stop rule.

*Artifact: a working intake loop (a skill, routing rules and a weekly audit).*

### P3. Prototyping to learn (0.75 h)
1. **Prototype or write?** Start from the question → decision drill.
2. 🧪 [T/C] **Build one.** A 20-minute prototype that answers one question, plus the reflection. Not graded on code.
3. **The prototype escaped.** Sales promised it to a customer → branching scenario, ending with a prototype-to-production policy.

### P4. Specs agents can execute (0.5 h)
1. 🧪 [T] **Write a PRD slice with acceptance checks.** Let an agent build it, then fix the spec, not the output.

### P5. Developing AI features (1.5 h)
1. **How much autonomy?** Suggest → draft → act with undo → act and report, set by the cost of a mistake.
2. **Defining "good."** Rewrite vague criteria into concrete pass/fail checks, and use code where code can judge.
3. **Read the outputs.** Twelve assistant answers → error analysis with pattern counts.
4. 🧪 [T] **A 20-case eval with an agent grader.** Check the grader against your own labels.
5. **What each use costs.** Cost per task, the heavy user problem, and price, cap or absorb.
6. **When it's wrong, and launch-or-not.** Sources, "I don't know," undo, escalation, then a beta-results decision and what to watch after.

*Artifact: an AI feature one-pager with the eval attached.*

---

# Capstones (pick 2, ~2.5 h)
1. 🧪 [T] **Agent-run workflow.** Brief → plan → parallel → verify → audit. Graded on your audit and setup files, not the code.
2. **The PR flood.** Agent output is overwhelming code review.
3. **The "mostly fine" feature.** Diagnose it and explain the 3x bill.
4. **From problem to spec.** Interviews, a prototype and a spec for one problem, with a stop-or-go decision at each step.
5. **The CEO "10x" memo.** A spoken-style answer plus a counter-proposal.

**Then vs. now:** re-run the U0 diagnostic *and* your J2 eval set, and compare.

## Reference (always available)
- **Glossary:** ~90 terms, with hover popovers.
- **Ask cards:** every "When your team proposes X" card in one place.
- **Labs index:** all 28 agent labs, filterable by where, model tier and effort.
- **Toolkit:** your artifacts and templates.
- **Review queue:** spaced-repetition review.
