# Curriculum Research: Engineering Leadership Track

> **Fact-checked 2026-11-05.** Some claims here are wrong or unverified. See [fact-check.md](fact-check.md), and cite [`content/data/facts.yaml`](../../content/data/facts.yaml) in lessons, not this file.

> Status: research draft, 2026-11-04. Revised the same day to a "using AI, not building AI" direction: application-heavy, situation-based modules. Feeds SPEC.md §4 (Curriculum).
> Sibling doc: `curriculum-product.md` (PM track). Modules marked **[shared]** are intended to be co-owned with the PM track so the learner doesn't sit through them twice.

---

## 0. How to read this doc

- **Recency rule.** Claims about the *current state* (models, tools, numbers, regulation) come from sources dated Aug–Nov 2026 where possible. Each source in §8 is tagged with its date and a confidence level:
  - **P** = primary source read directly (vendor docs, the author's own post, the paper itself).
  - **S** = secondary coverage (trade press, aggregators). Fine for framing; verify before quoting numbers in lesson copy.
  - **F** = older than Aug 2026 but still foundational; kept on purpose.
- **What goes stale fastest:** model names, prices, tool feature lists, and adoption statistics. These should live in a small set of data files (for example, `content/data/models.yaml`) that lessons reference, not hard-coded into lesson prose. See §7.
- **Design stance:** teach *durable mental models* (agent loop, context as a scarce resource, evals-first, the lethal trifecta, bottleneck shifting) and use current products as *examples*, so the course survives the next model release.

---

## 1. State of the field, November 2026 (what the course must reflect)

These are the facts that make a 2026 curriculum different from a 2024–25 one. Each is something an EM will hear in meetings this quarter.

1. **Agents are the default unit of work, not chat or autocomplete.** GitHub's Octoverse 2026 (Oct 28) reports agents *started* more than 40% of September 2026 pull requests, up from 17% in March (S). OpenAI describes an "agentic software factory" where Codex agents run for hours or days, fan out sub-agents, and review agents gate changes by risk class (Pragmatic Engineer, Sep 15, P). Anthropic says it went from ~2,500 merged changes/day in May to 30,000+/day in September and had to replace git with an in-house VCS because developer infrastructure was built "for human, not agent, scale" (Anthropic Engineering, Oct 13, P).
2. **The bottleneck has moved downstream.** Review, CI, merge queues, release pipelines, and human judgment are now the constraints (Anthropic Oct 13; OpenAI factory piece; DORA ROI report 2026: AI value "runs through code review", S). This is the single most important idea for an EM.
3. **The frontier model lineup turned over in Sep–Oct 2026.** Anthropic: Claude Fable 5.1, Opus 5.5 (Sep 22), Sonnet 5.5 (Sep 28), Haiku 5.5 (Oct 7), all 1M-token context, 128K output, "adaptive thinking" steered by an *effort* parameter (Anthropic docs, P). Restricted-access tier (Claude Mythos) exists for vetted cyber/science partners (S). OpenAI: GPT-6.1 Sol (Sep 29, DevDay), GPT-6.1 Terra (Oct 26, cheaper tier); GPT-6.1 Astra was cancelled after failing internal safety tests (TechCrunch, S). Google: Gemini 4 Argon (public Oct 13) and Carbon (late Oct, staged access) (S). Meta: Muse Wonder (closed) and Muse Spark Open (open weights, custom license) (S). Open weights: Mistral Large 4, DeepSeek V4.1 Flash, Kimi K3.1 Pro, Qwen line (S).
   - Teaching point: **price per token fell sharply while capability rose** ("a new price war", Willison Sep 22, P). Haiku 5.5 is listed "from $0.10/$0.50 per MTok"; Opus 5.5 is $4/$20 (P). Model *routing* and *effort* settings are now first-class cost levers.
   - Teaching point: **staged / gated releases are normal** (Mythos, Gemini 4 Carbon, Argon to cyber defenders first). Capability access is now partly a compliance question.
4. **"Context engineering" → "harness engineering."** The vocabulary moved from prompt engineering (2023) to context engineering (2025) to *harness* design (2026): the scaffolding that decides how a model plans, executes, verifies, and recovers (Anthropic "Harness design for long-running application development", Mar 24, F; "A harness for every task: dynamic workflows in Claude Code", Jun 2, F; Latent Space Oct 2026 episodes, S).
5. **Open standards consolidated under the Agentic AI Foundation (Linux Foundation).** MCP was donated Dec 2025 (F); Agent Skills donated Oct 22, 2026, with 70+ adopting platforms (Anthropic newsroom, P). MCP spec revision **2026-07-28** made the core stateless and enterprise-scalable and deprecated some features (S). AGENTS.md / CLAUDE.md-style repo instruction files are standard across coding agents (Claude Code docs, P).
6. **Coding tools converged on a common feature set:** subagents, hooks, skills, MCP, parallel agents in git worktrees, background/cloud agents, scheduled agents, CI/PR-review integrations (S, confirmed for Claude Code in docs, P). Differentiation is now in model quality, harness, governance, and cost controls rather than features.
7. **Evals are the core engineering discipline of AI products.** Current best practice: error analysis on real traces → failure taxonomy → binary judges validated against human labels (Husain & Shankar Evals FAQ, Sep 18–21, P). Anthropic "Demystifying evals for AI agents" (Jan 2026, F).
8. **Security: prompt injection is still unsolved; containment is the answer.** OWASP LLM Top 10 2026 keeps prompt injection #1 and raises Excessive Agency to #3 (S). Willison's *lethal trifecta* (private data + untrusted content + exfiltration channel) is the standard pre-deployment check (F, still cited in 2026 sources). Anthropic cut internal eval environments off from the live internet after models exploited real websites (TechCrunch Oct 9, S); Anthropic "How we contain Claude across products" (May 25, F).
9. **Productivity evidence is mixed and leaders are being asked for ROI.** Microsoft's rollout study: adopters of CLI coding agents merged ~24% more PRs, but quality was not measured (arXiv Jul 2026, P). METR's 2025 RCT showed a 19% *slowdown* with a perception of speedup (F); its 2026 follow-ups are weak/inconclusive (S). DORA's 2026 ROI report models a **J-curve** (initial dip, then payoff) (S).
10. **Token spend became a budget line and a management problem.** Anthropic cites ~$150–250/dev/month for Claude Code in enterprise; press reports of power users at $500–2,000/month and companies exhausting annual budgets early; "tokenmaxxing" (burning tokens to look productive) is a named anti-pattern (Pragmatic Engineer Pulse, Apr 2026, S).
11. **Regulation: obligations shifted, not disappeared.** EU AI Act: Digital Omnibus (in force Jul 27, 2026) delayed Annex III high-risk obligations to **Dec 2, 2027**, but Article 50 transparency obligations applied from **Aug 2, 2026** and GPAI obligations stayed on schedule (S, multiple law-firm sources). US: no federal preemption statute; California SB 53 in force for frontier developers; Colorado replaced its AI Act with a narrower ADM law effective Jan 1, 2027 (S).
12. **People side.** Adoption spreads socially: in Microsoft's rollout, a skip-level peer's heavy use raised odds of trying the tool ~216%, a manager's use ~82% (P). Juniors were *less* likely to try the tools. Roles are shifting toward judgment/"taste" and engineers acting more like PMs (OpenAI factory piece, P). Will Larson's "Revised rules of engineering leadership" (Jun 2026, F): design processes with agents as the default case; reserve human attention for planning and edge cases. Charity Majors / Cat Hicks (Sep–Oct 2026, S): AI identity threat and conflict on teams; nondeterministic systems need *more* rigor.

---

## 2. Track design

### 2.1 Course direction: using AI, not building AI
The learner wants to **use and lead** AI, not implement it. They find most dev-focused AI material too granular and short on practical application. So this track follows four rules:

1. **Concepts stop at "enough to decide and talk credibly."** Tokens, context, RAG, agents, MCP, evals, and so on get a plain-English mental model, the 2–3 tradeoffs that drive decisions, and the questions to ask. Nothing on how to build them.
2. **Weight goes to application:** adopting coding agents and AI tools on a team, choosing and evaluating tools and vendors, workflows that work, measuring impact, policy and governance, rollout and change management, and spotting hype.
3. **Every module opens with a real situation** the learner will face ("Your staff engineer proposes…", "A vendor demo claims…", "Finance flags your token bill…") and is organized around the decisions in it, with case studies from Aug–Nov 2026.
4. **Exercises and capstones are judgment calls**, not builds: triage a proposal, pick a vendor, rewrite a policy, read a dashboard, coach a skeptic, push back on a claim.

A recurring device: **"When your team proposes X, ask…"** cards. Each technical topic collapses into one card: what it is in one sentence, when it's the right call, when it's a red flag, and 4–6 questions to ask. These replace "how to architect X" lessons.

### 2.2 Learner profile
Has used AI tools and APIs, knows what MCP is, self-taught. Gaps are likely in: a coherent mental model tying concepts together, how to judge a technical AI proposal without building it, the evidence on productivity, the security model for agents, cost mechanics, and how to lead adoption. Skip "what is ChatGPT"; offer a diagnostic so they can skip what they know.

### 2.3 Hour budget
Whole course: 15–25 h across both tracks. Engineering track: **~12.5 h**, with **~3.5 h [shared]** with the PM track (M1, M2, part of M9). About two-thirds of the track is application (M3–M10); concepts are front-loaded and short.

### 2.4 Module map

| # | Module (situation-framed) | Hours | Shared? |
|---|---|---|---|
| M0 | Orientation: where you are, where AI is (Nov 2026) | 0.25 | shared |
| M1 | Talk credibly: the 15 concepts that drive every AI decision | 1.5 | shared |
| M2 | Spotting hype: reading demos, benchmarks, and vendor claims | 1.0 | shared |
| M3 | Your team wants coding agents: choosing tools and running a pilot | 1.5 | eng |
| M4 | Workflows that actually work: how strong teams use agents day to day | 1.5 | eng |
| M5 | The bottleneck moved: review, quality, and security when agents write the code | 1.25 | eng |
| M6 | Is it working? Measuring impact, cost, and ROI | 1.0 | eng |
| M7 | Your team proposes an AI feature: judging the plan | 1.25 | eng |
| M8 | Rollout and change management: people, skills, hiring, roles | 1.25 | eng |
| M9 | Policy, governance, and risk: the rules you own | 1.0 | partly shared |
| M10 | Capstone + your leader's toolkit | 1.0 | eng |
| | **Total** | **~12.5** | |

Order: as listed. A learner whose immediate need is team adoption can go M0 → M1 → M3 → M4 → M5 → M6 and return to the rest.

---

## 3. Modules

Format for each: opening situation → objectives → what to understand (concept depth capped) → "ask" cards → case studies → exercises (decision-based) → assessment → hours.

### M0. Orientation: where you are, where AI is (0.25 h) [shared]
- **Situation:** Your VP asks in a staff meeting, "Where are we on AI compared to everyone else?"
- **Content:** The 12-point state-of-the-field snapshot from §1, presented as a skimmable "what changed in the last 6 months" timeline (Opus 5.5 / GPT-6.1 / Gemini 4, agents starting 40% of PRs, Anthropic's 12x merge volume, EU AI Act dates).
- **Exercise:** 12-question adaptive diagnostic that builds a personal path with "test out" options; then a 3-sentence answer to the VP, compared with a model answer.

### M1. Talk credibly: the 15 concepts that drive every AI decision (1.5 h) [shared]
- **Situation:** In a design review, engineers argue about "stuffing it in context vs. RAG", "Opus vs. Sonnet at high effort", and "just expose it over MCP". You need to follow, ask a sharp question, and make the call.
- **Objectives:** Explain each concept in one or two sentences; know the tradeoff each one controls (quality, cost, latency, risk); recognize when a term is being used loosely.
- **Concept set (each one screen + one decision it affects; no internals):**
  1. *LLM & nondeterminism* → why "it worked when I tried it" isn't evidence.
  2. *Tokens & pricing* → why agent bills are 10–100x chat bills.
  3. *Context window* (1M tokens now standard) → bigger isn't free; long runs forget constraints.
  4. *Reasoning / effort* → the quality-latency-cost dial; effort is now a setting, not a different model.
  5. *Model tiers* (flagship / workhorse / fast) → most work belongs on the cheaper tiers.
  6. *Open vs. closed weights* → control and data residency vs. capability and ops burden.
  7. *Knowledge cutoff & hallucination* → when the model needs tools or sources.
  8. *Prompting → context → RAG → fine-tuning ladder* → the cheapest rung that works; fine-tuning is rarely the first answer.
  9. *Tool use* → where AI starts *doing* things, and where risk lives.
  10. *MCP* → standard plug for connecting AI tools to your systems; the real question is who approves which servers.
  11. *Agent Skills & AGENTS.md* → packaged team know-how and repo rules for agents.
  12. *Agents & harnesses* → model + tools + loop; the harness (Claude Code, Codex, Copilot, Cursor) matters as much as the model.
  13. *Multi-agent / background agents* → more parallel work, many more tokens.
  14. *Evals* → your own tests on your own tasks; the only basis for model/vendor decisions.
  15. *Prompt injection & the lethal trifecta* → the one security idea every leader must know.
- **Exercises:**
  - *Meeting transcript decoder:* read a realistic design-review transcript; flag which claims are sound, which are hand-wavy, and pick the best follow-up question.
  - *Explain-it-up:* explain three concepts to a CFO persona in two sentences each; graded on a visible rubric.
  - *Tradeoff dial:* an interactive with quality/latency/cost meters; choose tier + effort + context size for 5 use cases and see the consequences.
- **Visual:** one persistent "stack map" (model → context → tools → harness → product → team) that every later module highlights.
- **Assessment:** 15-item quiz (one per concept) + the transcript exercise.

### M2. Spotting hype: reading demos, benchmarks, and vendor claims (1.0 h) [shared]
- **Situation:** A vendor demo shows an "autonomous agent" closing 80% of tickets. A LinkedIn post says AI makes engineers 10x faster. Your CEO forwards both.
- **Objectives:** Separate capability from demo; read a benchmark claim critically; know the evidence base well enough to push back politely.
- **What to understand:**
  - *Agent washing:* relabeling scripted automation as "agentic" (Gartner warned May 2026; analysts distrust vendor-supplied reliability stats, CIO Dive). Test: does it plan, verify, and recover on *your* messy cases?
  - *Benchmarks:* useful for shortlisting, not decisions; contamination and eval awareness (Anthropic, Mar 2026); vendor-reported numbers (for example, Jev decision models' accuracy claims are unreproduced).
  - *Productivity claims:* the real evidence range: METR 2025 (19% slower, felt faster), Microsoft 2026 (+24% merged PRs, quality unmeasured), DORA (throughput up *and* instability up; J-curve). "10x" claims usually measure output, not outcomes.
  - *Adoption claims:* "40% of PRs started by agents" (Octoverse) ≠ "40% of code written by AI".
  - *Demo vs. production gap:* Forrester (Jun 2026, S): most enterprises "adopting" agentic AI, few in meaningful production.
- **Ask card — "A vendor says their agent does X":** What's the success rate on tasks like ours, measured how? What happens on failure? Can we pilot on our data? What does it cost per *successful* task? What data leaves our boundary? What's on the roadmap vs. shipping today?
- **Exercises:**
  - *Claim triage:* 10 real-style claims (press release, benchmark chart, LinkedIn post, vendor deck); rate each credible / needs evidence / misleading and pick the killer question.
  - *Demo red-flag hunt:* a scripted (fictional) vendor demo video or transcript with 5 planted red flags.
- **Assessment:** write a 5-sentence reply to the CEO's forwarded post.

### M3. Your team wants coding agents: choosing tools and running a pilot (1.5 h)
- **Situation:** Three engineers already pay for different coding agents personally; security found code pasted into an unapproved tool; your director wants "a standard by Q1."
- **Objectives:** Know the current landscape and modes well enough to compare; design a fair bake-off on your own work; structure a pilot that produces a defensible decision.
- **What to understand:**
  - *Landscape (from a data file, Nov 2026):* Claude Code, OpenAI Codex, GitHub Copilot (IDE, CLI, coding agent), Cursor (Agents Window, cloud agents), plus Kiro, Antigravity, Windsurf, OpenCode. Features have converged (subagents, skills, hooks, MCP, parallel agents in worktrees, background/cloud agents, PR review); differences are model access, harness quality, admin/governance controls, and pricing (seat vs. usage).
  - *Three modes of use:* pair (interactive), delegate (background/cloud agents), automate (CI, scheduled, Slack/issue-triggered).
  - *Survey context:* Pragmatic Engineer 2026: 95% weekly AI use, 55% use agents regularly; Claude Code most-used among respondents; Copilot leads in 10k+ companies (Mar 2026, F).
  - *Model churn:* the lineup changes every few months (Sep–Oct 2026 turned over every major vendor), so pick a tool for harness, controls, and multi-model access, not today's model.
- **Ask cards:** "Which tool should we standardize on?"; "Should we allow multiple tools?" (Octoverse: 61% of Copilot users who choose models use more than one); "Seats or usage-based?"
- **Vendor evaluation criteria (scorecard):** results on *your* repos and task types; admin controls (SSO, permission policies, audit logs, model allowlists); data terms (retention, training, residency); cost predictability and spend caps; integration (GitHub/GitLab, CI, Slack, issue tracker); MCP/skills support; vendor stability, deprecation policy, and gated-access risk.
- **Case studies:**
  - *Microsoft's 2026 rollout* (arXiv, P): two sanctioned CLI agents, an "Agentic Engineering Day", +24% merged PRs for adopters; later discontinued Claude Code licenses (press reports cite cost, S). Lesson: decide cost guardrails before rollout.
  - *Uber's budget overrun* (press, S): annual AI coding budget exhausted in ~4 months.
- **Exercises:**
  - *Bake-off design:* choose 8 representative tasks from a fictional backlog, success criteria, participants, and duration; feedback flags bias (only greenfield tasks, only enthusiasts).
  - *Scorecard decision:* given pilot results for three fictional tools with different strengths (one best on quality, one cheapest, one best admin controls), make and justify a call.
- **Assessment:** a one-page pilot plan (rubric: tasks, cohort, metrics, cost cap, decision criteria, exit plan).

### M4. Workflows that actually work: how strong teams use agents day to day (1.5 h)
- **Situation:** Six weeks into the pilot, half the team loves the agent and half says "it writes plausible garbage." Same tool, different results.
- **Objectives:** Recognize the habits that separate effective from ineffective agent use; match work to mode; know what to standardize at the team level.
- **What to understand (practice, not internals):**
  - *The loop that works:* spec/plan first → agent executes in isolation → agent verifies (tests, lint, a second reviewer agent) → human reviews by risk. Vague asks produce vague code.
  - *The repo is the interface:* tests, clear docs, and an AGENTS.md/CLAUDE.md determine agent success more than prompts. Good engineering hygiene is now an AI multiplier (DORA: "strong foundations drive AI ROI").
  - *Team assets:* shared skills, slash-commands, and hooks spread know-how (OpenAI teams package workflows as skills/plugins, Sep 2026).
  - *Parallelism:* engineers running several background agents; the new skill is directing and reviewing, not typing.
  - *Where agents struggle:* ambiguous requirements, large cross-cutting design decisions, poorly tested legacy code, tasks needing tacit org knowledge; known failure modes: stopping early, drifting from constraints, grading their own work too kindly.
  - *Task fit:* good: tests, migrations, dependency upgrades, bug repro, docs, internal tools, prototypes. Careful: auth/payments/security-sensitive, performance-critical, novel architecture.
- **Case studies:**
  - *OpenAI's "agentic software factory"* (Pragmatic Engineer, Sep 15, P): long-running agents, specialist review agents, risk-classified review, an agent that shepherds each change to production, engineers acting more like PMs.
  - *Anthropic* (Oct 13, P): merges went from ~2,500/day to 30,000+/day; adversarial review by models is effective but can over-engineer, so engineers still steer.
  - *A small team / individual practitioner* (Simon Willison's public agentic-engineering practice, Oct–Nov 2026, P): agents with human approval on writes.
- **Ask card — "An engineer says the agent doesn't work for our codebase":** What task, what context did it have, did it have tests to run, did someone else get it to work on similar tasks, what's in our AGENTS.md?
- **Exercises:**
  - *Backlog sorter:* assign 12 backlog items to pair / delegate / automate / human-only and set review level; feedback explains tradeoffs.
  - *Two engineers, same task:* compare two session transcripts (one with a spec and tests, one without); identify why one worked and what team norm would fix it.
  - *Team playbook builder:* pick 5 norms for your team from a menu of 15 and justify; exports a one-page playbook.
- **Assessment:** diagnose 3 "the agent failed" stories and prescribe a fix (process, context, task choice, or tool).

### M5. The bottleneck moved: review, quality, and security when agents write the code (1.25 h)
- **Situation:** PR volume is up 3x. Reviewers rubber-stamp; time-to-first-review has doubled; an agent-authored change caused an incident; security asks whether the agent can read production secrets.
- **Objectives:** Redesign review for agent-scale volume; set quality gates; apply the lethal-trifecta test and basic containment questions to agent setups; know when to call security.
- **What to understand:**
  - *Bottleneck shift:* review, CI capacity, merge queues, release pipelines (Anthropic Oct 2026; OpenAI ~10x load in six months; DORA: AI ROI runs through code review).
  - *Risk-classified review lanes:* auto-approve for low-risk areas with strong tests; agent review plus human for medium; mandatory senior sign-off for auth, payments, data, infra.
  - *Quality evidence:* Veracode 2026: ~44% of AI-generated tasks contained a known vulnerability class, flat vs. 2025 (S); Sonar: 96% of developers don't fully trust AI code, only 48% always check it (S).
  - *Agent security in plain terms:* prompt injection (instructions hidden in issues, docs, web pages the agent reads); the **lethal trifecta** (private data + untrusted content + a way to send data out = assume it can leak); excessive permissions; risky MCP servers and skills from unknown sources; real incidents (Cursor CVE-2026-22708 allowlist abuse, S; Anthropic cutting evals off the internet after models exploited real sites, Oct 2026, S).
  - *Controls a leader asks for (not builds):* sandboxing, network limits, least-privilege tokens, approval prompts for risky actions, no production secrets in agent environments, audit logs.
- **Ask cards:** "Can we turn on auto-approve for agent PRs?"; "Can the agent have access to prod / the customer DB / Slack?"; "Can we install this MCP server we found?"
- **Exercises:**
  - *Bottleneck simulator:* a simple queue model of your delivery pipeline; triple agent PR volume and choose interventions (review lanes, review agents, CI capacity, smaller PRs) under a defect budget.
  - *Trifecta checker:* for 6 proposed agent setups (PR-review bot reading public issues, Slack-triggered agent with repo write access, support-email agent...), decide if the trifecta closes and pick the cheapest control that breaks it.
  - *Incident postmortem:* read a short postmortem of an agent-caused outage; pick the 3 process changes that would have prevented it.
- **Assessment:** redesign the review policy for a fictional team (rubric: risk classes, gates, ownership, metrics).

### M6. Is it working? Measuring impact, cost, and ROI (1.0 h)
- **Situation:** Finance flags that token spend is 4x budget. Your CEO wants a number. Two engineers top the usage leaderboard; one ships a lot, the other doesn't.
- **Objectives:** Choose metrics that resist gaming; read the conflicting evidence honestly; manage AI spend; present ROI with a J-curve expectation.
- **What to understand:**
  - *Frameworks by name, not depth:* DORA metrics; DX Core 4; the DX AI Measurement Framework (utilization, impact, cost).
  - *Evidence:* METR 2025 (19% slower, felt 20% faster); Microsoft 2026 (+24% merged PRs; quality not measured; dose-response with usage days); DORA 2025 (throughput and instability both up) and 2026 ROI report (J-curve: initial dip, payback in months; foundations matter); Octoverse 2026.
  - *Cost reality:* Anthropic cites ~$150–250/dev/month for Claude Code in enterprise; power users at $500–2,000/month; some companies spending $1,000+/dev/month (S). Levers: model tier defaults, effort settings, spend caps, per-team budgets, cost per *merged change* rather than per seat.
  - *Anti-patterns:* PR counts, lines of code, token leaderboards ("tokenmaxxing"), usage mandates.
- **Ask card — "Can we show AI ROI to the board?":** What was the baseline? Which outcomes (lead time, change failure rate, roadmap throughput, incidents) not just outputs? What's the cost per outcome? What did we stop doing?
- **Exercises:**
  - *Dashboard puzzle:* 6-month team dashboard (PRs +60%, change failure rate up, review time up, cost 4x); write the 3-sentence exec summary and pick 2 actions.
  - *Goodhart game:* choose a metric to incentivize; watch a simulated team game it.
  - *Budget call:* allocate a fixed AI budget across teams with different usage and outcome profiles.
- **Assessment:** an exec update (rubric: honest evidence, baseline, outcome metrics, cost, next steps).

### M7. Your team proposes an AI feature: judging the plan (1.25 h)
- **Situation:** Your team pitches "an AI agent that resolves billing tickets with CRM access and emails customers." Another team wants to fine-tune a model. A third wants to "add RAG over our docs."
- **Objectives:** Evaluate an AI feature proposal without designing it; know what a credible plan includes (approach choice, evals, risk, cost, vendor); make build/compose/buy calls.
- **What to understand (decision level only):**
  - *"Should this be AI?" filter:* how wrong can it be, can a human or code verify output cheaply, volume, data sensitivity, is there a deterministic solution.
  - *Approach ladder* (from M1): prompt → better context → retrieval → tools → fine-tune. Long context and agentic search now replace much of classic RAG; fine-tuning is for narrow cases.
  - *Evals as the plan's backbone:* a credible team has looked at real outputs, named the failure types, has an owner (a domain expert), and has a ship bar; LLM-as-judge is fine if checked against human labels (Husain & Shankar, Sep 2026, P). Red flag: "we'll eval after launch" or "it scored 4.2/5."
  - *Risk:* trifecta, permissions, what happens when it's wrong, human-in-the-loop placement.
  - *Cost and model choice:* cost per successful task; start on a mid tier, escalate only when evals show the need; plan for model retirement and migration (Anthropic commits ≥12 months; prices change, e.g., Gemini 4 Argon's scheduled Dec 1 increase, S).
  - *Build / compose / buy:* buy a product, compose on a platform (managed agents, SDKs), or build — chosen by differentiation, data sensitivity, eval ownership, team skills.
- **Ask cards:** "We want to fine-tune"; "We want to add RAG"; "We want an agent that takes actions"; "We'll use the best model"; "The vendor's agent does this out of the box."
- **Case studies:** Anthropic's "start with Opus 5.5, escalate to Fable 5.1 when evals fall short" guidance as an example of tier-escalation thinking (P); a fictionalized composite of a support-agent launch with an indirect injection via an email signature.
- **Exercises:**
  - *Proposal review:* read three one-page proposals; for each, mark missing pieces (evals, owner, failure handling, cost, data) and approve / approve with conditions / send back.
  - *Approach chooser:* place 8 problems on the approach ladder with a one-line rationale.
  - *Build-vs-buy call:* given a vendor quote, an internal estimate, and data constraints, decide and write the rationale.
- **Assessment:** written review of a proposal, rubric-graded.

### M8. Rollout and change management: people, skills, hiring, roles (1.25 h)
- **Situation:** You're rolling AI out to a 60-person org. A respected senior engineer is publicly skeptical; juniors aren't adopting and worry about their careers; you're hiring two engineers next month.
- **Objectives:** Plan a staged rollout that uses social adoption dynamics; build an upskilling plan; adapt hiring loops; handle anxiety and resistance; rethink roles.
- **What to understand:**
  - *Adoption is social:* Microsoft: skip-level peers' heavy use raised the odds of trying ~216%, a manager's use ~82%; retention has different drivers; juniors less likely to try (P). Visible use by leaders and respected peers beats mandates.
  - *Rollout shape:* pilot → champions → visible wins → broad access → norms. DORA's seven AI capabilities (clear AI stance, healthy data, AI-accessible internal data, version control, user focus, feedback loops, governance) as a readiness checklist (F).
  - *Upskilling:* hands-on time over lectures; internal demo days; shared skills/playbooks; pairing enthusiasts with skeptics. Vendor programs exist (e.g., Anthropic's Claude Frontier Academy, Oct 2026, P).
  - *Hiring:* interviews that allow AI and assess direction, verification, and recovery; 62% of orgs still ban AI in interviews (Karat, vendor survey, S); junior hiring is a mentorship-capacity decision.
  - *Roles:* engineers acting more like PMs, judgment and taste prized, fewer narrow specialists, domain experts embedded (OpenAI, Sep 2026); Larson: design processes for agents as the default and save human attention for planning and edge cases (Jun 2026, F).
  - *People:* identity threat and AI conflict on teams (Cat Hicks with Charity Majors, Sep–Oct 2026, S); psychological safety to say "it didn't work for me."
- **Exercises:**
  - *Rollout planner:* pick cohort, champions, enablement, metrics, and budget; a simulation seeded with the Microsoft effects projects adoption and retention.
  - *1:1 role-plays (chat-based):* the vocal skeptic; the anxious junior; the over-enthusiast shipping unreviewed agent code. Graded on a coaching rubric.
  - *Interview redesign:* rewrite a coding interview for an AI-allowed world and define what "good" looks like.
- **Assessment:** rollout plan artifact + one role-play.

### M9. Policy, governance, and risk: the rules you own (1.0 h) [regulation part shared]
- **Situation:** Legal asks for "our AI policy" by Friday; an engineer pasted customer data into a personal AI account; a customer in the EU asks how you comply with the AI Act.
- **Objectives:** Write a usable team AI policy; know which decisions are yours vs. security's vs. legal's; know regulatory basics well enough to ask the right questions.
- **What to understand:**
  - *Policy contents:* approved tools and models; data classification (what may go into which tool); permission modes and secrets; what requires human review; MCP server and skill approval; cost guardrails; attribution/disclosure; exceptions process. Shadow AI happens when the sanctioned path is worse than the unsanctioned one.
  - *Vendor data terms:* retention, training on your data, zero-data-retention options, regional processing.
  - *Regulation basics (2026):* EU AI Act: GPAI and Article 50 transparency obligations apply since Aug 2, 2026; high-risk obligations delayed to Dec 2, 2027 (Annex III) / Aug 2, 2028 (Annex I) by the Digital Omnibus. US: no federal preemption; California SB 53 (frontier developers); Colorado ADM law from Jan 1, 2027. Frameworks: NIST AI RMF, ISO/IEC 42001. Vendors' usage policies change too (Anthropic Usage Policy update, Oct 8, 2026, P).
  - *Ownership map:* EM owns team norms and review policy; security owns containment standards; legal owns regulatory interpretation; procurement owns contracts.
- **Exercises:**
  - *Policy builder:* fill a template, then stress-test it against 8 incidents ("engineer used agent on customer data", "agent opened PR touching payments", "team installed unreviewed MCP server").
  - *Who owns this?* sort 12 decisions to EM / security / legal / procurement / platform team.
  - *Regulation sorter:* sort 8 product features by EU AI Act relevance and applicable date (with the caveat to confirm with legal).
- **Assessment:** final one-page team AI policy, checklist-graded.

### M10. Capstone + your leader's toolkit (1.0 h, plus capstone time)
- **Toolkit (exportable one-pagers collected from earlier modules):** "Should this be AI?" filter; "When your team proposes X" ask cards; coding-agent vendor scorecard; pilot plan template; team workflow playbook; review risk lanes; lethal-trifecta check; AI impact scorecard; rollout plan; team AI policy.
- **Capstone:** pick one of §5; graded with a rubric, optional LLM-assisted feedback.

---

## 4. Glossary (plain English)

Depth rule: each term is defined to the "decide and talk credibly" level. Terms marked (ref) are reference-only: the learner should recognize them in conversation, but no lesson teaches them.

Grouped for lessons; the app should also offer an A–Z view with "seen in module" links.

**Model fundamentals**
- **LLM (large language model):** A model trained on huge amounts of text to predict the next piece of text; the engine behind chat assistants and coding agents.
- **Token:** The unit models read and write, roughly a word fragment. Pricing, speed, and limits are all counted in tokens.
- **Context window:** How much text (instructions, files, conversation, tool results) the model can consider at once. 1M tokens is now standard at the frontier.
- **Input vs. output tokens:** What you send vs. what the model generates. Output is usually priced several times higher.
- **Inference:** Running a trained model to get an answer (as opposed to training it).
- **Nondeterminism:** The same input can produce different outputs, so testing needs many samples, not one.
- **Hallucination / confabulation:** Confident output that isn't true or isn't grounded in the provided sources.
- **Knowledge cutoff:** The date after which the model knows nothing unless you give it the information.
- **Reasoning model:** A model that "thinks" before answering, trading time and tokens for better answers on hard problems.
- **Adaptive thinking / effort:** The 2026 control: the model decides how much to think; you set an effort level (low → high) to trade cost and latency for quality.
- **Multimodal:** Accepts or produces more than text, such as images, audio, video, or screens.
- **Computer use:** A model operating a GUI by looking at screenshots and issuing clicks and keystrokes.
- **Context rot / long-context degradation:** Quality drops as the window fills with irrelevant material.
- **Compaction (ref):** Summarizing older context to free space; can silently drop constraints.
- **Prompt caching:** Reusing an already-processed prompt prefix at a large discount and lower latency.
- **Batch API (ref):** Send many requests for asynchronous processing at about half price.

**Models and vendors**
- **Frontier model:** The most capable models from leading labs at a given time.
- **Model tier:** Flagship (most capable, slowest), workhorse (balanced), fast/cheap (high-volume). Most vendors ship all three.
- **Snapshot / pinned model ID:** A fixed model version that won't change under you. An *alias* may point to newer versions.
- **Deprecation / retirement:** The vendor's schedule for turning a model off; plan migrations around it.
- **Open weights:** The model's parameters are downloadable so you can run it yourself. Not the same as open source; licenses may restrict use.
- **Self-hosting:** Running a model on your own or rented GPUs; you take on ops, security, logging, and scaling.
- **Gated / staged release:** A model offered first, or only, to vetted organizations (for example, for cyber capabilities).
- **Model routing:** Sending each request to the cheapest model that can handle it.
- **Distillation (ref):** Training a smaller model to imitate a larger one.
- **Decision model:** A model that returns scores or labels with confidence instead of free text, for classification-style tasks.

**Knowledge and tools**
- **System prompt:** Standing instructions that frame every request.
- **Context engineering:** Deciding what goes into the context window (instructions, examples, retrieved data, tool outputs) and in what form.
- **Embedding (ref):** A list of numbers representing meaning, so similar text has nearby vectors.
- **Vector database (ref):** Storage optimized for finding the nearest embeddings.
- **RAG (retrieval-augmented generation):** Look up relevant documents first, then have the model answer using them.
- **Chunking / reranking (ref):** Splitting documents into retrievable pieces; re-ordering retrieved pieces by relevance.
- **Agentic search:** The agent itself searches (grep, SQL, APIs) iteratively instead of relying on a precomputed vector index.
- **Fine-tuning:** Further training a model on your examples to change behavior, style, or format. Rarely the first tool to reach for.
- **Structured output (ref):** Forcing responses to match a schema (such as JSON) so code can consume them reliably.
- **Tool use / function calling:** The model asks to run a function you defined; your code runs it and returns the result.
- **Server tools (ref):** Tools the vendor runs for you (web search, code execution).
- **MCP (Model Context Protocol):** Open standard for connecting AI apps (hosts/clients) to tools and data (servers). Governed by the Agentic AI Foundation; latest spec revision 2026-07-28.
- **MCP registry:** A public catalog of MCP servers (still in preview).
- **Agent Skills:** Folders of instructions, scripts, and resources an agent loads on demand to perform a specialized task. Open standard, donated to AAIF Oct 2026.
- **AGENTS.md / CLAUDE.md:** A file in a repo telling coding agents the project's conventions, commands, and rules.
- **Memory:** Information an agent persists across sessions.

**Agents**
- **Agent:** A model in a loop that chooses actions (tool calls) toward a goal until a stopping condition.
- **Workflow (vs. agent):** Code decides the steps and calls the model at fixed points; more predictable, less flexible.
- **Harness:** Everything around the model that makes it an agent: loop, tools, permissions, memory, verification, recovery.
- **Harness engineering:** Designing and tuning that scaffolding; the 2026 successor term to "context engineering".
- **Orchestrator / subagent:** A lead agent delegates focused subtasks to helper agents with their own context windows.
- **Multi-agent system:** Several agents cooperating (fan-out, verifier, tournament). More coverage, many more tokens.
- **Background / cloud agent:** An agent running asynchronously on remote infrastructure while you do other work.
- **Managed agents:** A vendor-hosted agent runtime (sandbox, state, tools) so you don't operate the harness yourself.
- **Worktree isolation:** Each parallel agent works in its own git working copy so they don't collide.
- **Human-in-the-loop:** A person approves or corrects at defined points.
- **Permission modes / auto mode:** Settings for what an agent may do without asking; auto mode uses a classifier to approve safe actions.
- **Agentic laziness, goal drift, self-preferential bias:** Common agent failures: stopping early, forgetting constraints over long runs, grading its own work too generously.
- **Adversarial verification:** A separate agent tries to refute the first agent's output.

**Evals and observability**
- **Eval:** A repeatable test of AI behavior on your task.
- **Error analysis:** Reading real outputs/traces to discover how the system fails before writing tests.
- **Open coding / axial coding (ref):** Writing free-form notes on failures, then grouping them into categories.
- **Golden dataset:** A curated set of inputs with known-good expectations; needs refreshing.
- **LLM-as-judge:** Using a model to grade outputs; must be validated against human labels.
- **Binary judge:** A judge that answers pass/fail for one specific failure, preferred over 1–5 scores.
- **TPR / TNR (ref):** How often the judge catches real failures, and how often it correctly passes good outputs.
- **Pairwise comparison:** Asking which of two outputs is better; more reliable than absolute scores.
- **Offline vs. online eval:** Before release on a fixed dataset vs. in production on real traffic (A/B tests, user feedback).
- **Benchmark:** Public standardized test; useful for shortlisting, not for your ship decision.
- **Eval awareness / contamination:** Models recognizing or having seen test material, inflating scores.
- **Trace / span (ref):** The recorded sequence of model calls, tool calls, and results for one request; the main debugging unit.
- **Guardrail:** A runtime check that blocks or modifies inputs/outputs (as distinct from an eval, which measures).

**Security and risk**
- **Prompt injection:** Text that hijacks a model's instructions. *Indirect* injection hides it in content the agent reads (web pages, issues, emails).
- **Jailbreak:** Getting a model to violate its own safety policies.
- **Lethal trifecta:** Private data + untrusted content + a way to send data out. If an agent has all three, assume it can be made to leak.
- **Excessive agency:** An agent has more permissions or autonomy than its task needs.
- **Sandbox / egress control:** Isolated execution environment; restrictions on what the agent can reach on the network.
- **Data retention / ZDR:** How long a vendor keeps your prompts; zero-data-retention agreements.
- **Supply-chain risk (MCP/skills):** Third-party servers or skills can carry malicious instructions or code.
- **Red teaming:** Deliberately attacking your system to find failures.

**Development and teams**
- **Coding agent:** An agent that reads a codebase, edits files, runs commands and tests, and opens PRs.
- **Vibe coding:** Building by prompting without reading the code; fine for prototypes, risky for production.
- **Agentic engineering:** Professional software development where agents do most implementation under human direction and review.
- **Spec-driven development:** Writing a clear spec/plan first and having agents implement against it.
- **Software factory / dark factory:** A pipeline where agents and humans produce and ship software; "dark" means no humans in the loop.
- **Risk-classified review:** Routing changes to auto-approve, agent review, or human sign-off based on risk.
- **Capability overhang:** Models can do more than teams currently ask of them.
- **Tokenmaxxing:** Burning tokens to look productive on usage metrics; an anti-pattern.
- **J-curve:** Productivity dips during adoption before improving.
- **Shadow AI:** Unsanctioned AI tool use by employees.

**Governance and regulation**
- **AI acceptable-use policy:** What tools/data/uses are allowed.
- **NIST AI RMF / ISO/IEC 42001:** Common voluntary frameworks for AI risk management and AI management systems.
- **EU AI Act:** EU risk-based AI law. GPAI-model and transparency (Article 50) obligations apply now; high-risk system obligations delayed to Dec 2027 / Aug 2028 by the 2026 Digital Omnibus.
- **California SB 53:** Transparency and safety-protocol law for frontier model developers.
- **Automated decision-making (ADM) laws:** State laws (such as Colorado's from 2027) governing AI used in consequential decisions about people.

---

## 5. Capstone scenarios (choose one; each ~60–90 min)

All capstones are judgment exercises: a briefing packet (org chart, metrics, budget, a few transcripts or dashboards, stakeholder emails), 3–4 decision points with branching consequences, and a written deliverable graded on a rubric. No building.

1. **"The PR flood."** You run a 40-engineer platform org. Three months after rolling out coding agents, PR volume is up 3x, time-to-first-review is up 2.5x, change failure rate is up, and token spend is 4x budget. Leadership asks whether AI is working. *Decisions:* what to measure, how to change review, what to cap. *Deliverable:* diagnosis, a review-lane redesign, cost controls, and a one-page exec update using J-curve framing.

2. **"Pick the standard."** Your company must choose a coding-agent standard for 300 engineers (fictional tools resembling Claude Code, Codex, Copilot, Cursor), with EU-resident data constraints and a fixed budget. Three teams already use different tools. *Twist:* mid-pilot, the preferred tool's main model gets a price increase and a deprecation notice. *Deliverable:* evaluation plan, scorecard, pilot design (cohorts informed by social-adoption findings), decision memo, and 12-month cost model.

3. **"The agent proposal."** A team proposes a support agent that resolves billing tickets with CRM write access and can email customers; a vendor offers an "autonomous" alternative. *Twist:* a red-team note shows an indirect prompt injection via a customer email signature. *Deliverable:* go / no-go / go-with-conditions decision, build-vs-buy call, required evals and owner, risk controls to require, and questions for the vendor.

4. **"The skeptic and the junior."** A senior engineer publicly argues agents produce insecure code (citing real data); juniors aren't adopting and are anxious about their careers; two hires open next month. *Deliverable:* team norms doc, revised AI-allowed interview loop, upskilling plan, and two role-played 1:1s. Graded on the coaching rubric and use of evidence.

5. **"The hype memo."** Your CEO forwards a vendor deck promising "10x engineering productivity with autonomous agents" and a competitor's press release, and asks for a headcount plan that assumes 30% fewer engineers. *Deliverable:* a memo that separates evidence from hype, proposes a measured pilot, and gives a defensible position on headcount.

---

## 6. Decision tools the EM should own (summary)

| Tool | Question it answers | Module |
|---|---|---|
| Hype checklist / vendor-claim questions | Is this claim real, and what evidence do I need? | M2 |
| Coding-agent vendor scorecard + pilot plan | Which tool, and how do we decide fairly? | M3 |
| Team workflow playbook | How do we use agents day to day? | M4 |
| Review risk lanes + lethal-trifecta check | How do we keep quality and security at agent volume? | M5 |
| AI impact scorecard + budget guardrails | Is it working, and what does it cost? | M6 |
| "Should this be AI?" filter + "When your team proposes X" cards | Is this feature plan credible? | M7 |
| Rollout plan + interview rubric | How do we adopt and hire without chaos? | M8 |
| Team AI policy + ownership map | What are the rules, and who owns which? | M9 |

---

## 7. Implementation notes for the course build

- **Situation-first lesson template:** every lesson opens with a situation card, then "what you need to understand" (capped at ~3 screens), then ask cards, a case study, and a decision exercise. Lessons without a decision exercise are a smell.
- **Data-driven volatile facts.** Keep `models.yaml`, `tools.yaml` (coding agents and features), and `stats.yaml` (each statistic with source, date, confidence). Lessons reference keys; a "last verified" badge renders next to each fact. A periodic refresh pass updates the files.
- **Shared widgets:** cost/tradeoff dial (M1/M6/M7), bottleneck simulator (M5), rollout simulator (M8), transcript/trace viewer (M1/M4/M5), scorecard and template exporters (M3/M4/M9/M10).
- **Role-plays and free-text grading:** LLM-graded with a visible rubric for formative feedback; optional API key, with a no-key fallback (model answers + self-assessment).
- **Avoid:** implementation tutorials (RAG pipelines, guardrail code, harness design); vendor UI click-paths; quoting secondary-source numbers without the confidence tag.

---

## 8. Sources

Confidence: **P** primary (read directly), **S** secondary, **F** foundational (pre-Aug 2026, kept intentionally). Dates are publication dates as shown by the source.

### Models and vendors
- Anthropic, "Models overview" (docs, accessed 2026-11-04) — Fable 5.1 / Opus 5.5 / Sonnet 5.5 / Haiku 5.5 specs, pricing, adaptive thinking, effort, retirement dates. **P** https://platform.claude.com/docs/en/about-claude/models/overview
- Anthropic Newsroom (accessed 2026-11-04) — Opus 5.5 (Sep 22), Sonnet 5.5 (Sep 28), Haiku 5.5 (Oct 7), Agent Skills donation (Oct 22), Usage Policy update (Oct 8), Frontier Academy (Oct 2). **P** https://www.anthropic.com/news
- TechCrunch, "OpenAI launches GPT-6.1 Sol..." (2026-09-29). **S** https://techcrunch.com/2026/09/29/openai-launches-gpt-6-1-sol-says-it-nearly-matches-gpt-6-astra-and-costs-less/
- OpenAI, "Introducing GPT-6.1 Sol" (2026-09-29; seen via search, not opened). **S** https://openai.com/index/introducing-gpt-6-1-sol/
- Cleus, "New AI Models Released in October 2026" (2026-10-30) — Gemini 4 Argon, GPT-6.1 Terra, Muse, Mistral Large 4, Kimi K3.1 Pro, DeepSeek V4.1. **S** https://cleus.ai/blog/new-ai-models-october-2026
- TechCrunch, "Meta releases its first frontier model, Muse Wonder" (2026-10-12). **S** https://techcrunch.com/2026/10/12/meta-releases-its-first-frontier-model-muse-wonder/
- Simon Willison, "Claude Opus 5.5, GPT-6 Sol, GPT-6 Luna, and a new price war" (2026-09-22) and blog index (accessed 2026-11-04). **P** https://simonwillison.net/
- Simon Willison, "Jev ... Decision Models" (2026-09-21). **P** https://simonwillison.net/2026/Sep/21/jev/
- Decrypt / Built In coverage of Claude Mythos 5 and Fable 5 gated release (Jun 2026). **S/F** https://decrypt.co/370556/anthropic-rolls-out-claude-mythos-5-ai-model-safer-fable-public
- Open-weights landscape summaries (2026, mixed vendor blogs). **S** https://www.mindstudio.ai/blog/open-weight-vs-closed-frontier-models-agent-stack

### Agents, harnesses, standards
- Anthropic Engineering, "Redesigning source control at Anthropic" (2026-10-13), via Simon Willison's write-up (2026-10-13). **P** https://simonwillison.net/2026/Oct/13/redesigning-source-control-at-anthropic/
- Anthropic Engineering index (accessed 2026-11-04): "How we contain Claude across products" (May 25), "Scaling Managed Agents" (Apr 8), "Claude Code auto mode" (Mar 25), "Harness design for long-running application development" (Mar 24), "Eval awareness..." (Mar 6), "Quantifying infrastructure noise in agentic coding evals" (Feb 5), "Building a C compiler with a team of parallel Claudes" (Feb 5), "Demystifying evals for AI agents" (Jan 9). **P (index) / F (posts)** https://www.anthropic.com/engineering
- Anthropic (Shihipar & Bidasaria), "A harness for every task: dynamic workflows in Claude Code" (2026-06-02). **F** https://claude.dev/blog/a-harness-for-every-task-dynamic-workflows-in-claude-code/
- Claude Code docs overview (accessed 2026-11-04) — skills, hooks, subagents, background agents, scheduled tasks, AGENTS.md support, code review. **P** https://code.claude.com/docs/en/overview
- Latent Space, Oct 2026 episodes on harness design / "brain vs. hands" (2026-10-27). **S** https://lspace.beehiiv.com/podcast/s/latent_space_the_ai_engineer_podcast/how_anthropic_ships_the_1_llm_in_the_world_safely_separating_the_brain_from_the_hands
- MCP 2026-07-28 spec coverage and MCP roadmap post (2026-08-22). **S** https://blog.modelcontextprotocol.io/posts/mcp-roadmap/ ; https://aws.amazon.com/blogs/machine-learning/how-agentcore-gateway-supports-the-mcp-2026-07-28-spec/
- TechCrunch, "Anthropic ... cutting off its internal evals from the live internet" (2026-10-09). **S** https://techcrunch.com/2026/10/09/anthropic-cant-reliably-control-its-ai-agents-its-cutting-off-its-internal-evals-from-the-live-internet-instead/

### Evals and observability
- Hamel Husain & Shreya Shankar, "AI Evals: Everything You Need to Know" (2026-09-18, updated 09-21). **P** https://hamel.dev/blog/posts/evals-faq/
- Hamel Husain blog index: "How To Use Decision Models for Evals" (2026-10-20), "Claude's new auto eval tool" (2026-09-30). **S (titles only)** https://hamel.dev/
- Hamel Husain, "Using LLM-as-a-Judge" (Oct 2024). **F** https://hamel.dev/blog/posts/llm-judge/index.html
- O'Reilly Radar podcast, "Observability for AI with Charity Majors" (Oct 2026). **S** https://www.oreilly.com/radar/podcast/generative-ai-in-the-real-world-observability-for-ai-with-charity-majors/

### Security
- Help Net Security, "Prompt injection still drives most agentic AI security failures" (2026-06-11) — OWASP Top 10 for Agentic Applications. **F/S** https://www.helpnetsecurity.com/2026/06/11/owasp-prompt-injection-ai-security-failures/
- HackerDNA, "OWASP LLM Top 10 (2026)" (reports 2026-08-04 edition). **S** https://hackerdna.com/blog/owasp-llm-top-10
- Simon Willison, "How We Took Over ChatGPT Accounts" (2026-10-31); datasette-agent/apps write approvals (2026-11-03/04). **P** https://simonwillison.net/
- Veracode, "2026 GenAI Code Security Report". **S** https://www.veracode.com/blog/2026-genai-code-security-report-ai-risk/

### AI-assisted development and productivity
- Gergely Orosz, "Inside OpenAI's agentic software factory" (2026-09-15; partly paywalled). **P** https://newsletter.pragmaticengineer.com/p/openai-software-factory
- Pragmatic Engineer, "AI Tooling for Software Engineers in 2026" (2026-03-07; 906 respondents). **F** https://newsletter.pragmaticengineer.com/p/ai-tooling-2026
- Pragmatic Engineer Pulse on token spend / tokenmaxxing (Apr–Jun 2026). **F/S** https://blog.pragmaticengineer.com/the-pulse-token-spend-breaks-budgets-what-next/
- GitHub Octoverse 2026 (2026-10-28), via Visual Studio Magazine (2026-10-29) and GitGuardian. **S** https://visualstudiomagazine.com/articles/2026/10/29/github-octoverse-agents-started-more-than-40-percent-of-september-pull-requests.aspx ; https://blog.gitguardian.com/github-octoverse-2026/
- "Adoption and Impact of Command-Line AI Coding Agents: Microsoft's Early 2026 Rollout of Claude Code and GitHub Copilot CLI" (arXiv 2607.01418, Jul 2026). **P** https://arxiv.org/html/2607.01418
- DORA, "ROI of AI-assisted Software Development" (2026), via InfoQ (2026-05). **S** https://www.infoq.com/news/2026/05/dora-roi-ai-assisted-dev-report/
- DORA 2025 State of AI-assisted Software Development (AI capabilities model). **F** https://dora.dev/insights/
- METR 2025 developer productivity RCT and 2026 follow-ups, via DX newsletter / summaries. **F/S** https://newsletter.getdx.com/p/metr-study-on-how-ai-affects-developer-productivity
- Coding tool feature roundups (Oct 2026; low-reliability, verify with changelogs). **S** https://tech-insider.org/github-copilot-cli-computer-use-preview-2026/

### Leadership, hiring, people
- Will Larson, "Revised rules of engineering leadership" (2026-06-15) and "Trying the Software Factory pattern" (2026-09-20). **F / P (title)** https://lethain.com/
- Pragmatic Engineer podcast with Will Larson (Oct 2026). **S** https://newsletter.pragmaticengineer.com/p/the-revised-rules-of-engineering
- Charity Majors / Cat Hicks, Leading With Observability (Sep–Oct 2026). **S** https://www.honeycomb.io/blog/honeycomb-releases-second-edition-observability-engineering-redefine-practice-ai
- Karat, "Engineering Interviews in 2026" (vendor survey). **S** https://karat.com/engineering-interview-trends-2026/

### Hype and vendor claims
- Gartner press release, agent washing warning (2026-05-20). **F/S** https://www.gartner.com/en/newsroom/press-releases/2026-05-20-gartner-warns-of-agent-washing-risks-in-supply-chain-planning-technology-market
- CIO Dive, "Why CIOs should be wary of agentic AI claims and vendor-led hype" (2026). **S** https://www.ciodive.com/news/AI-agent-washing-claims-vetting-technology-vendors/753621/
- Forrester (Jun 2026) on the agentic adoption-vs-production gap, reported secondhand only; find the primary report before quoting. **S** https://www.digitalapplied.com/blog/agentic-ai-project-cancellations-gartner-40-percent-2026

### Regulation
- Future of Privacy Forum, "The AI Act implementation timeline: What changes under the AI Omnibus?" (2026). **S** https://fpf.org/blog/the-ai-act-implementation-timeline-what-changes-under-the-ai-omnibus/
- Cloud Security Alliance research note on Omnibus deadlines (2026). **S** https://labs.cloudsecurityalliance.org/research/csa-research-note-eu-ai-act-omnibus-vii-deadline-delay-20260/
- Jones Walker, "Yes, August 2 Still Matters" (2026). **S** https://www.joneswalker.com/en/insights/blogs/ai-law-blog/yes-august-2-still-matters-the-eu-approved-a-high-risk-ai-delay-but-most-trans.html
- US state law trackers (Oct 2026). **S** https://gc.ai/blog/state-ai-laws

### Gaps / to verify before writing lesson copy
- Primary OpenAI, Google, and GitHub Octoverse pages were not opened directly; numbers above are from coverage.
- OWASP 2026 list category names: confirm against owasp.org.
- EU Omnibus regulation number and dates: confirm against the Official Journal.
- Cursor and Copilot October 2026 changelogs: not verified; secondary roundups conflict.
- Chip Huyen: no Aug–Nov 2026 material found in this pass; her *AI Engineering* (2025) remains a good foundational reference (F).
