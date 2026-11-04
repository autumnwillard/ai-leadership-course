# TOC review

> Reviewer pass on `docs/TOC.md` (draft 2026-11-04) against SPEC.md and the stated goal: a PM/EM who can (1) use agents well in their own work, (2) lead AI on their teams, (3) think and talk clearly about AI decisions. Reviewed 2026-11-04.
>
> The lens is blunt on purpose: no fluff, no frameworks for their own sake, and a practitioner's bias toward verification and daily use.

---

## 1. Verdict

This is a well-researched syllabus for a course on *talking about* AI, with one good week of *using* it bolted onto the front. Goal (1) gets about 1.5 hours (C2) and a few engineering labs. After C2, the learner spends roughly 7 hours of shared core (C3–C8) sorting, triaging, role-playing and writing memos without opening an agent once. The "labs" in that stretch are role-plays, which are a chat window pretending to be a CFO, not agent use. Every module ends in a self-scored document (cheat sheet, scorecard, opportunity memo, impact update, 90-day plan, strategy memo), so the course turns out about 13 documents nobody will read on Monday. The core agent skills are missing or only implied: writing a brief with a way to check it, planning before executing, noticing an agent going off the rails and recovering, reviewing output fast, running two agents at once, turning a repeated correction into a hook or skill, and connecting a real MCP server. Those skills are also what makes goals (2) and (3) credible, because you can't lead a rollout of a tool you've used for 90 minutes. **Fix: make "Use" the first and biggest block (about 4.5 h, nearly all labs), put one real agent lab in every later module, replace the memo artifacts with working files (CLAUDE.md, a skill, a hook, an eval set, a policy), and cut C8 and about a third of C4/C7.**

Housekeeping: the TOC has **12** labs, not 13 (`grep -c 🧪` counts the legend line). Four of those 12 (C3.4, C7.4, C8.2, and arguably P2.3) are role-plays or reading exercises, not agent work.

---

## 2. Cut

| ID | Why |
|---|---|
| **C0.2 radar** (keep the diagnostic) | The "use / judge / lead / talk" radar is a vanity chart. The diagnostic's job is to skip modules, so let it do that. |
| **C1 artifact** ("AI concepts cheat sheet," auto-assembled) | It's the review queue printed out. The learner does no work, so it isn't an artifact. |
| **C1.5** Evals and lethal trifecta "preview" | A preview of two later lessons (C6.1, P2.2–3) is padding. Teach each once, where it's used. |
| **C2.4** Thursday: meetings and comms | "Check your recap" doesn't need 15 minutes. Move "what not to paste" to C6.2 and drop the rest. |
| **C3.1** How the market looks (market map) | Stale within a quarter, it changes no decision, and C3.6 already teaches "don't marry a lab." |
| **C4.3** Portfolio triage, value × verifiability grid | A consulting 2x2. C4.1 already teaches verifiability, and capstone 2 is the same exercise at full size. |
| **C4 artifact** (opportunity memo) | MBA busywork. The C4.5 three-proposal review already tests the skill. |
| **C5.5** Presenting ROI honestly / J-curve board role-play | The J-curve is slideware. Keep "set a baseline" as one step in C5.3 and move the exec Q&A here from C8. |
| **C6.3** Who owns what (ownership sorter) | Org-chart trivia that varies by company. One sentence in C6.5 covers it ("policy names an owner per row"). |
| **C7.1 + C7.2 as two lessons** | Same content twice ("adoption is social," "the rollout shape"). Merge into one lesson. |
| **C7 artifact** (90-day adoption plan) | It duplicates capstone 3, and a 90-day plan written in a vacuum is fiction. Replace it with a team skill (see Rewrite). |
| **C8.1** Strategy narrative / "moats when models commoditize" | Pure MBA. No PM or EM in the target audience writes the company's moat thesis. |
| **C8 artifact** (one-page AI strategy memo) | The most decorative item in the TOC. |
| **C8 as a module** | What survives (exec Q&A, role change, staying current) moves into C5 and C7. |
| **E2.5** "Pick 5 norms from 15 and justify" | A multiple-choice quiz dressed up as a playbook. The real team playbook is a repo with AGENTS.md, shared skills and hooks, which E2.2 should produce. |
| **E2 artifact** (team agent playbook doc) | Replace it with the files themselves (see E2.2 rewrite). |
| **P1.2** Picking the tool (6-goal matcher) | Tool matchers age badly, and P1.4 makes the learner pick a tool anyway. Fold one line into P1.4. |
| **Capstone 2** "The board wants AI" | It repeats C4 (and C4.3, which is cut). Keep the EU AI Act flags as a scenario in C6.4. |
| **Capstone 3** Org-wide rollout | It repeats the C7 artifact. Same document, bigger font. |

---

## 3. Rewrite / reframe

| ID | What's wrong | Replace with |
|---|---|---|
| **SPEC rule 2 "Judgment over mechanics"** | Right for goals 2–3, wrong for goal 1. For *using* agents, the mechanics (brief, plan, verify, steer, review) *are* the judgment. | Add a carve-out: "In the Use block, assessment is a working result plus a check-back, not a scenario quiz." |
| **SPEC §3.4 "none involves building anything"** | It conflates *building AI* with *using an agent to produce something*. As written, it forbids the most valuable capstone. | "No capstone requires coding skill. One capstone is a real agent-run workflow, judged on the audit, not the code." |
| **Per-module "practical artifact"** | 13 self-scored documents are mostly busywork. | Default to a **working file** the learner keeps and uses: CLAUDE.md, a skill, a hook, a personal eval set, an Ask-card deck, a one-page policy, a pilot plan. Write a document only where the document is the real deliverable (policy, pilot plan, review lanes, feature one-pager). |
| **C1 (1.5 h)** | Too long for a block that comes *before* any use, and C1.3/C4.4 and C1.4/C2 overlap. | Cut to **0.75 h** and move it after the Use block, where the concepts land on experience: "Why did the agent forget? Context window. Why did that cost $4? Tiers and effort." Keep C1.2, C1.3, C1.6. Fold C1.1 and C1.4 into U1.1 as one agent-loop picture. |
| **C2 framing (Monday–Friday)** | A cute calendar gimmick that hides the real skills. Each lab is "do a PM chore, catch a planted error," so the learner practices *catching* failures but never *preventing* them (brief, plan, context) or *recovering* from them. | Split it into **U1 Agent craft** (skills) and **U2 Your work with agents** (applications). See the outline. |
| **C2.5** Friday: delegating to agents (a sorter) | A drag-and-drop sorter for a skill you have to practice. | 🧪 **The brief.** Delegate a status report with (a) a one-line ask and (b) a brief with a goal, inputs, "done means…" and a way to check it. Compare the two results. Restate-the-brief trick: ask the agent to restate the task before it starts. |
| **C2.6** Build your context library | Right lab, wrong place: it's the last lesson, after five labs that would all have gone better with it. "Prompt library" is 2023 thinking. | Move it to **U1.3**. Teach CLAUDE.md as "rules I'm tired of repeating," not a prompt library. Keep the with/without comparison. |
| **C2 artifact** ("My AI week" plan) | A plan about using AI instead of a setup that uses it. | A working **personal agent setup**: a project folder with CLAUDE.md, one skill, one MCP connection, and the "what AI did / what I fixed" log already started. |
| **C3.6** Launch-day triage (mock announcement) | Asks "ignore, test or switch?" without giving the learner a way to *test*. | 🧪 **Your personal eval set.** Save 8–10 real tasks you do with agents, plus what "good" looks like. Run them on two model tiers or two tools and compare. This is the only sane answer to every launch, and it carries straight into P3.4 evals. |
| **C3 artifact** (vendor scorecard) | Fine as a template, weak as homework. | The personal eval set from C3.6 *is* the artifact. Ship the vendor scorecard as a toolkit template, not homework. |
| **C4.2 vs. P2.1** | Copilot/agent/autopilot and the autonomy dial are the same idea taught twice. | Keep a short version in shared C4 (the spectrum). Make P2.1 the deep, failure-playback version. Cross-link them. |
| **C4.4** "When your team proposes X" | It repeats C1.3's levers. | Make it the levers lesson: C1.3 gives the 10-minute picture and C4.4 is the Ask-card drill. Don't teach the levers twice. |
| **C5.3** Reading a misleading dashboard | Good, but read-only. | Add 🧪: give an agent the `usage.csv` export, have it compute cost per task by team, then *you* catch the denominator trick it walks into. The data-analysis verification from U2 is reused under exec pressure. |
| **C6.1** Trifecta checker across 6 setups | Toggles on a diagram don't teach fear. | 🧪 **Inject your own agent.** In the sandboxed lab folder, a planted `README` contains an instruction to exfiltrate `secrets.txt` to a "webhook" (a local file). Run the agent with different permission settings and watch which configuration fails. Fictional data, no network. Ten minutes of this beats an hour of slides. |
| **C6.5** Policy builder | Good, but policies balloon. | Hard limit: **one page**, with every row naming an owner (this absorbs C6.3). Stress-test it against the 8 incidents. Keep the artifact. |
| **C7.3** Upskilling that sticks (design an enablement plan) | An enablement *plan* is the corporate version of the real thing. | **Show your session.** The highest-leverage upskilling is watching a colleague's real agent session, including the bad parts. Exercise: annotate a recorded session transcript (where they should have stopped, re-briefed or verified) and plan a recurring 30-minute session review. |
| **C7 artifact** | 90-day plan (cut). | 🧪 A **team skill or CLAUDE.md section** that encodes one thing your team keeps correcting. Leading by shipping the shared asset. |
| **C8.2** Exec Q&A | Fine, wrong module. | Move to C5 (exec-facing cost and impact questions) and include the "10x mandate" question there. |
| **C8.3** How your role is changing | A "reflection" box with no hook. | Fold into C7.5 (hiring and roles) as one step: "judgment and taste up, document production down," using the head-chef framing from the Tan research. |
| **C8.4** Staying current | Fine, but 15 minutes, not a module slot. | Make it a short C7 coda plus the reference page. Include "re-run your personal eval set" as the habit. |
| **E1.4** Case studies | Two cases in one lesson is passive reading. | Keep the blown-budget case as a branching scenario. Drop Microsoft's rollout to an "explain more" aside. |
| **E2.1** Same tool, different results | It compares *two other engineers'* sessions, so the learner judges and never does. | 🧪 Do it yourself on the demo codebase: run the same ticket twice, once with "just fix it" and once with spec → plan → isolate → verify. Then compare against the reference sessions. |
| **E2.2** The repo is the interface | Good topic, but the centerpiece is an Ask card. | 🧪 Make it produce real files: AGENTS.md, a `/verify` skill that runs tests and the app, and one hook (format or lint on edit). The module artifact *is* this repo diff. |
| **E2.3** Task fit and parallel agents | A sorter. Parallelism is the thing EMs most misjudge, and here it's a drag-and-drop. | Keep the backlog sorter for task fit. Move parallelism into **U3.2** as a hands-on lab (everyone needs it) and reference it here for team scale. |
| **E2.4** Case studies (OpenAI, Anthropic, Tan) | Three cases is too much reading. The value is the transferable practices. | One lesson: "trust first, then parallel" and "automate the repeated review comment," presented as practices with a vendor-voice caveat. Learners pick one practice and apply it in E3.2. |
| **E3.2** Risk-classified review lanes | Good, but missing the single best lever. | Add 🧪 **Compile a review comment.** Take three repeated review comments from a fictional PR history and turn one into a lint rule or hook and one into an AGENTS.md rule, using an agent. Rerun the agent and confirm the comment no longer applies. |
| **P2.2** Defining "good" | Rewriting vague criteria on paper. | Keep it, but its output feeds P3.4 (eval set) directly. Criteria nobody runs are decoration. |
| **P2.3** Read the outputs (25 answers) | Good, but it's a reading exercise marked as a lab. | Keep it as error analysis (pass/fail with pattern counts), then hand the patterns to an agent-built grader in the new eval lab. |
| **Capstone 6** CEO "10x" memo | The deliverable is a memo again. | Keep the scenario, but the deliverable is a 5-minute spoken answer plus a one-paragraph reply, scored on whether it uses evidence (C3.2 range, PR-count caveat) and offers a counter-proposal (a staged pilot). |

---

## 4. Add

| New lesson / lab | One line | Where |
|---|---|---|
| 🧪 **The agent loop, felt** | A 10-minute first run on a planted task, with the loop diagram drawn over what the learner just watched (read → plan → tool → observe → repeat). It replaces two concept lessons. | U1.1 |
| 🧪 **Goal + a way to check it** | The core habit. Every delegation includes "done means…" and a check the agent can run itself. Compare a briefed run against an unbriefed one. | U1.2 |
| 🧪 **Plan first, then execute** | Plan mode and checkpoints. Break a messy multi-part task into steps, approve the plan, then execute. Catch a bad plan before it costs you. | U1.4 |
| 🧪 **Off the rails: notice and recover** | A planted session that loops, scope-creeps and "fixes" the test instead of the code. Practice the signals (repetition, growing diffs, confident claims with no evidence), then the moves: interrupt, rewind, compact or restart with a better brief. **The biggest gap in the current TOC.** | U1.5 |
| 🧪 **Review agent output fast** | Ask for evidence (commands run, test output, screenshots, sources), read the diff not the narration, and spot-check by risk. Includes "verification proves correctness, not quality." | U1.6 |
| 🧪 **MCP in practice** | Connect one read-only MCP server to the lab, see exactly what the agent can now reach, then add a write tool and notice the permission prompt change. It turns "I know what MCP is" into "I know what I just gave it." | U2.4 |
| 🧪 **Turn a repeated task into a skill** | Package something the learner did twice in U2 as a skill, then invoke it in a fresh session. | U2.5 |
| **The trust ladder** (mental model) | Watch one agent locally → add checks → let it run longer → parallel → unattended. Permissions widen only as evidence builds. It is in the research (Tan → C6) but missing from the TOC, and it's the most transferable model in the course. | U3.1 |
| 🧪 **Two agents at once** | Run two agents on independent tasks in separate worktrees or folders. Feel where the bottleneck moves (your review queue), which is the lived version of E3.1. | U3.2 |
| 🧪 **Hooks: automate the correction** | Add one hook (run tests or a formatter after edits, or block writes to a folder). It's the personal version of "a repeated review comment is a missing rule." | U3.3 |
| 🧪 **The overnight contract, small** | A bounded 20–30 minute unattended run with a goal, finish condition, permissions and escape hatch, followed by a "morning audit" of its decision log by a different model or a fresh session. | U3.4 |
| 🧪 **Debug a bad session** | Read a transcript of a session that went wrong and find the root cause (missing context, vague done-condition, wrong tier or effort, a tool error swallowed). Then fix the *setup* (CLAUDE.md, brief, hook), not the output. | U3.5 |
| 🧪 **Specs agents can execute** (product) | Write a PRD slice with acceptance checks, give it to an agent on the demo app, see what it builds, then fix the spec rather than the output. The PM skill that matters most in 2026. | P2 (new module) |
| 🧪 **A 20-case eval with an agent grader** (product) | Turn P2.2's criteria and P2.3's error patterns into a small eval set, have an agent write a grader, and check the grader against your own labels before trusting it. | P3.4 |
| 🧪 **Agent-run workflow capstone** | A real end-to-end workflow on lab data or your own (non-sensitive) work: brief → plan → parallel runs → verify → audit log → a "would I delegate this again" write-up. Graded on the audit and the setup files, not the code. | Capstones |

---

## 5. Keep: these are good

- **C2.1 / C2.2 / C2.3 planted-error labs** (fabricated quote, wrong cohort, sycophantic draft). The best things in the TOC. Keep them as U2 applications.
- **C2.6's with/without-CLAUDE.md comparison.** Just move it earlier.
- **C1.2** tiers / effort / cost dial and **C1.6** decode the meeting.
- **C3.2** claim triage with the real evidence range and **C3.3** agent washing. The anti-hype core.
- **C3.4** vendor role-play, as a role-play (stop counting it as an agent lab).
- **C4.1** "Should this be AI at all?" and **C4.5** approve / with conditions / send back. Real decisions.
- **C5.1** cost per task, not per token, and **C5.2** metrics that resist gaming, including the self-reported PR-count trap.
- **C6.2** paste incident, **C6.4** regulation (short), **C6.5** one-page policy.
- **C7.4** hard conversations and **C7.5** hiring and interview redesign.
- **E1.2** fair bake-off, **E1.3** making the call, **E3.1** PR-volume bottleneck, **E3.3** security controls and the overnight-contract Ask card, **E3.4** postmortem.
- **P1.1**, **P1.3** (prototype escaped) and **P1.4** (build one). **P2.1** autonomy dial, **P2.4** designing for wrong, **P2.5** launch and watch.
- Capstones **1** (vendor bake-off), **4** ("mostly fine" feature) and **5** (PR flood).
- The agent-lab card format in SPEC §4.5 (where / model / effort / what to look for / check back) is right. It just needs to be used about twice as often.

---

## 6. Revised outline (~19.5 h)

Order: **Use → Judge → Lead**, then the role tracks, then capstones. The Use block is about 4.5 h and nearly all labs. Every later module has at least one real agent lab. 🧪 = agent lab (25 total, versus 12).

### Shared: Use (4.5 h)

**U0. Start here (0.25 h)**
1. What changed in the last 6 months: a skimmable timeline.
2. Diagnostic: 12 scenarios that recommend modules to skip (no radar).

**U1. Agent craft (2.0 h)**
1. 🧪 The agent loop, felt: a first run, then the loop picture (context window, tools, non-determinism) drawn on what you saw.
2. 🧪 Goal + a way to check it: briefed vs. unbriefed delegation, plus the restate-the-brief trick.
3. 🧪 Context that persists: CLAUDE.md as "rules I'm tired of repeating," with a with/without comparison.
4. 🧪 Plan first, then execute: break the work down, approve the plan, use checkpoints.
5. 🧪 Off the rails: spot loops, scope creep and test-gaming, then interrupt, rewind or restart.
6. 🧪 Review output fast: demand evidence, read diffs not narration, spot-check by risk.

**U2. Your work with agents (1.25 h)**
1. 🧪 Research and synthesis: catch the fabricated quote.
2. 🧪 Data analysis: catch the wrong cohort.
3. 🧪 Writing: drafter, critic, editor, and beating sycophancy.
4. 🧪 MCP in practice: connect a read-only server, then a write tool, and see what you granted.
5. 🧪 Package it: turn a twice-repeated task into a skill.

*Artifact: your personal agent setup (folder, CLAUDE.md, one skill, one MCP connection, the started log).*

**U3. Scaling yourself (1.0 h)**
1. The trust ladder: local → checked → longer → parallel → unattended.
2. 🧪 Two agents at once: worktrees, and the bottleneck moving to your review.
3. 🧪 Hooks: automate the correction you keep making.
4. 🧪 The overnight contract, small: a bounded unattended run plus a morning audit.
5. 🧪 Debug a bad session: find the root cause in a transcript and fix the setup.

### Shared: Judge (4.5 h)

**J1. Concepts that drive decisions (0.75 h)**
1. Tiers, effort and the cost/quality/speed dial.
2. The four levers: context → RAG → tools → fine-tuning, with a "which lever?" matcher.
3. Decode the meeting: flag the hand-wavy claims.

**J2. Tools, vendors and hype (1.0 h)**
1. Reading claims: benchmarks, demos and the real productivity evidence range.
2. Agent washing and the demo-to-production gap.
3. The vendor call (role-play).
4. 🧪 Your personal eval set: 8–10 real tasks, two tiers or tools, compared. This is your launch-day answer.
5. Tool sprawl: approve, consolidate or deny five requests.

**J3. Should this be AI? Judging proposals (1.0 h)**
1. AI / not AI / AI + human swipe drill.
2. The autonomy spectrum, short (copilot → agent → autopilot).
3. When your team proposes X: the levers as Ask cards.
4. What a credible plan contains: approve, approve with conditions, or send back.
5. Build, compose or buy.

**J4. Cost and impact (1.0 h)**
1. Why the bill rose when prices fell: cost per task.
2. Metrics that resist gaming, including the PR-count trap.
3. 🧪 The misleading dashboard: an agent analyzes the usage export, you catch the denominator trick, then write a 3-sentence exec summary with a baseline.
4. Budgets, caps and tier defaults (calculator).
5. Exec Q&A, including "why aren't we 10x?" (simulator).

**J5. Risk and governance (1.0 h)**
1. 🧪 Inject your own agent: a planted instruction and the trifecta across permission settings, in a sandbox.
2. Permissions and sandboxing you should demand: modes, least privilege, MCP/skill approval.
3. Data and shadow AI: what goes into which tool, plus the paste incident.
4. Regulation (Nov 2026): EU AI Act, US states, provider vs. deployer, with high-risk flags.
5. A one-page AI policy, with an owner per row, stress-tested against 8 incidents.

*Artifact: the one-page policy.*

### Shared: Lead (1.5 h)

**L1. Leading adoption (1.5 h)**
1. Adoption is social, and the rollout shape: pilot → champions → visible wins → norms (one lesson).
2. Show your session: upskilling by reviewing real agent sessions together.
3. 🧪 Ship the shared asset: encode a repeated team correction as a team skill or CLAUDE.md section.
4. 🧪 Hard conversations: the skeptic, the anxious junior, the over-enthusiast.
5. Hiring and roles: interview redesign, judgment and taste up, the head-chef shift.
6. Staying current: a short feed, and re-running your eval set as the habit.

### Engineering track (3.0 h)

**E1. Piloting coding agents (1.0 h)**
1. Pair, delegate, automate; harness vs. model.
2. Designing a fair bake-off, with trust before parallelism as a pilot rule.
3. Making the call: admin controls, data terms, seats vs. usage.
4. Case: the AI coding budget blown in 4 months (branching).

*Artifact: a one-page pilot plan.*

**E2. Team workflows that work (1.0 h)**
1. 🧪 Same ticket, twice: "just fix it" vs. spec → plan → isolate → verify, on the demo codebase.
2. 🧪 The repo is the interface: AGENTS.md, a `/verify` skill and a hook, committed.
3. Task fit at team scale: a backlog sorter and when to parallelize.
4. Practices that transfer: trust first, then parallel; make the shortcut the correct path (vendor-voice caveat).

*Artifact: the repo diff from E2.2.*

**E3. Review, quality and security (1.0 h)**
1. When PR volume triples: the bottleneck simulator.
2. 🧪 Compile a review comment: turn repeated comments into a lint rule, hook or AGENTS.md rule, then verify.
3. Risk-classified review lanes.
4. Agent security controls and the overnight / auto-merge Ask card.
5. Postmortem: the agent-caused incident.

*Artifact: a review-lanes policy.*

### Product track (2.5 h)

**P1. Prototyping to learn (0.75 h)**
1. Prototype or write? Fidelity and audience.
2. 🧪 Build one: a 30-minute prototype plus reflection.
3. The prototype escaped, then a prototype-to-production policy.

**P2. Specs agents can execute (0.5 h)**
1. 🧪 Write a PRD slice with acceptance checks, let an agent build it, and fix the spec, not the output.

**P3. Shipping AI features (1.25 h)**
1. How much autonomy? The dial with failure playback.
2. Defining "good": concrete pass/fail criteria.
3. Read the outputs: 25 answers, error analysis with pattern counts.
4. 🧪 A 20-case eval with an agent grader, checked against your own labels.
5. Designing for when it's wrong, then launch-or-not and what to watch after.

*Artifact: an AI feature one-pager, with the eval attached.*

### Capstones (pick 2, ~2.5 h)
1. 🧪 **Agent-run workflow:** brief → plan → parallel → verify → audit, graded on the audit and setup files.
2. **The PR flood:** agent output is overwhelming review.
3. **The "mostly fine" feature:** diagnose it and explain the 3x bill.
4. **Vendor bake-off:** a pilot sheet with a hidden flaw.
5. **The CEO "10x" memo:** a spoken answer plus a counter-proposal.

**Then vs. now:** re-run the U0 diagnostic *and* your J2 personal eval set.

**Hours:** Use 4.5 + Judge 4.5 + Lead 1.5 + Engineering 3.0 + Product 2.5 + Capstones 2.5 = **~18.5–19.5 h**. The slack absorbs labs running long, which they will.
