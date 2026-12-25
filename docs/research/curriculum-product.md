# Curriculum Research: Product Track (PMs and Product Leaders)

> Status: research draft v2, 2026-11-04. Feeds SPEC.md section 4.
> Sibling doc: `curriculum-engineering.md`. Modules marked **[shared]** should be co-authored with the engineering track.
> **Course direction (from the course owner):** this course is about *using* AI, not *building* AI. Concepts go only as deep as needed to make decisions and talk credibly. The weight is on application: AI in the PM's daily work, choosing tools, judging opportunities and vendors, spotting hype, and leading adoption. "Building AI features" topics (UX, evals, pricing) appear only as the decisions and questions a PM owns. Every module is built around real situations, and exercises are judgment calls, not technical builds.
> Recency rule: sources are from Aug–Nov 2026 unless flagged **[older, still current]** or **[foundational]**. Fast-changing facts are collected in section 6 for re-verification.

---

## 1. Design premises

1. **Judgment over mechanics.** Ng's "product management bottleneck" (restated Apr 2026) says the constraint is now deciding what to build. Cagan ("Predictability vs Outcomes", SVPG, 2026-10-12) says AI has made output abundant and outcomes scarcer. The course trains judgment: what to use, what to build, what to ignore.
2. **The PM's own work is the first application.** Practitioner sources consistently name the highest-value PM uses as research synthesis, data analysis, writing and spec work, and prototyping to learn. Whatnot's CPO (Lenny's Podcast, Aug 2026) argues AI's biggest PM unlock right now is data analysis, more than prototyping. Lenny's productivity survey found AI helps PMs *produce* more than it helps them *think*, which is a gap the course should close.
3. **Agents are the default frame in late 2026.** Menlo Ventures (2026-11-03): 74% of builders use agents. Mollick ("The Dot and the Swarm", 2026-10-01): the human role is moving toward setting goals and judging results. PMs need to know when to delegate to an agent and how to supervise it, in their own work and in their products.
4. **Hype detection is a core skill.** Model names and claims churn monthly, so search results for October 2026 releases conflict with each other. "AI washing" is a recognized buyer problem (2026 buyer guides). Teach a repeatable way to evaluate claims, and keep specific product names in an updatable data file.
5. **Organizational readiness is the real bottleneck.** Anthropic's 2026 State of AI Agents report names integration, data quality, and change management as the top barriers. OpenAI's enterprise report (late 2025) found 1 in 4 enterprise customers hadn't even turned on connectors. Leading adoption is a major module, not an appendix.
6. **Every lesson starts from a situation.** A typical opener: "Your VP forwards a vendor pitch claiming 'autonomous agents that replace your support team.' You have 20 minutes before the call." Concepts are introduced only when the situation needs them.

---

## 2. Proposed module list: Product Track

Estimated total: **about 14.5 hours** (about 12 h core + 2.5 h capstones). About 1.5 h is **[shared]** with engineering. Product and engineering together should land at roughly 20–24 h.

| # | Module | Hours | Theme |
|---|---|---|---|
| P0 | Orientation and diagnostic | 0.25 | shared |
| P1 | Just enough AI to decide and talk credibly | 1.0 | concepts (shared) |
| P2 | Your AI-powered PM week | 2.0 | **using AI daily** |
| P3 | Prototyping to learn | 1.0 | **using AI daily** |
| P4 | Choosing tools, evaluating vendors, spotting hype | 1.25 | **judgment** |
| P5 | Judging AI opportunities, and saying no | 1.25 | **judgment** |
| P6 | Shipping AI features: the decisions a PM owns | 1.5 | building (decision level only) |
| P7 | The money conversation | 0.75 | building (decision level only) |
| P8 | Risk, trust, and regulation for PMs | 0.75 | judgment |
| P9 | Leading AI adoption in the product org | 1.5 | **leadership** |
| P10 | Talking AI strategy, and your changing role | 0.75 | **leadership** |
| C | Capstone scenarios (pick 2 of 5) | 2.5 | judgment scenarios |

About 70% of the time goes to using, judging, and leading; about 30% to building-related decisions.

Each module follows the same format: **Situations** (the real moments it prepares you for) → **Decisions you'll make** → **Just-enough concepts** → **Cases and examples** → **Exercises** (judgment scenarios) → **Assessment**.

---

### P0. Orientation and diagnostic (0.25 h) [shared]

- **Situation:** "You use ChatGPT/Claude most days and know what MCP is, but you're not sure what you're missing."
- **Exercise:** a 10-scenario diagnostic, phrased as "What would you do?" rather than "Define X." Strong answers unlock fast-path badges.
- **Output:** a personal "AI leadership radar" (use, judge, lead, talk) that updates after each module.

### P1. Just enough AI to decide and talk credibly (1.0 h) [shared]

- **Situations**
  - An exec asks, "Why does it make things up, and can't we just turn that off?"
  - An engineer says, "We should fine-tune." A vendor says, "We use RAG and agents."
  - Your team debates whether to wait for the next model release.
- **Decisions you'll make:** Is this limitation fundamental or fixable? Which approach (better instructions and context, connect our data, give it tools, or train a custom model) fits this problem? Is a newer or reasoning model worth the extra cost and wait?
- **Just-enough concepts (one screen each, no math)**
  - *How it works in one picture:* a model predicts likely text from what's in front of it (the context). Consequences: it can be fluent and wrong (hallucination), it varies run to run (non-determinism), and what you give it matters more than how you phrase it (context engineering).
  - *The four levers, from cheapest to most expensive:* give better context and instructions → connect your data (RAG) → give it tools and actions (agents, MCP) → custom-train (fine-tuning, rarely the first move).
  - *Reasoning models:* "think longer" is better for hard, multi-step problems and slower and costlier for everything else (State of AI 2026, 2026-10-08: reasoning makes token price a poor proxy for the cost of an answer).
  - *Agents, MCP, skills, what changed in 2026:* agents are models that take actions in a loop. MCP is the open standard that connects AI tools to your systems, now governed by the Agentic AI Foundation (Linux Foundation, co-founded by Anthropic, Block, OpenAI) and updated in the 2026-07-28 spec for long-running tasks. Skills are packaged know-how an agent loads on demand. For PMs, this explains why your AI tools can now "reach into" Jira, Figma, and Drive.
  - *Multimodal:* AI reads screenshots, recordings, PDFs, and screens. This opens new uses (analyzing session recordings, competitor screenshots).
- **Exercises**
  - *Translate the jargon:* 8 real-sounding quotes from engineers and vendors. Pick the plain-English meaning and the follow-up question you'd ask.
  - *Which lever?* 8 situations ("the bot doesn't know our refund policy", "it needs to file the ticket itself"). Choose a lever and see the reasoning.
  - *Explain it to the CEO:* a 60-second answer to "Why does it hallucinate?", compared against an exemplar.
- **Assessment:** a scenario quiz (no definitions-only questions).

### P2. Your AI-powered PM week (2.0 h): the core application module

Organized as a week in the life. Each lesson pairs a task with an AI workflow, what to delegate vs. keep, and a verification habit.

- **Lesson 1, Monday: research and discovery.**
  - *Situation:* 400 support tickets, 30 NPS comments, and 6 interview transcripts land before planning.
  - *Workflow:* AI synthesis (clustering, themes, quotes with sources), deep-research modes for market and competitor scans with citations, AI-assisted interview guides. Research synthesis is the most consistently cited PM use case in 2026 practitioner guides. Dedicated tools (Dovetail, Kraftful) suit ongoing programs; general assistants suit one-off analysis.
  - *Judgment:* AI finds frequency patterns but misses what *wasn't* said. Check quotes against sources. Don't let synthesis replace talking to customers.
- **Lesson 2, Tuesday: data analysis without waiting for a data scientist.**
  - *Situation:* "Did the onboarding change move week-4 retention?"
  - *Workflow:* ask an analysis agent (notebook or data-tool assistants) for cohort pulls and regressions. Whatnot's CPO describes work that used to take a senior data scientist now done by PMs in a thread (Lenny, Aug 2026).
  - *Judgment:* sanity-check numbers, ask how the AI defined the metric, and know when to escalate to a real analyst (causal claims, board numbers).
- **Lesson 3, Wednesday: writing, specs, and strategy docs.**
  - *Situation:* a PRD due Thursday and a strategy narrative for the quarter.
  - *Workflow:* AI as drafter, critic ("steelman the opposing view", "what would the CFO ask?"), and editor. Keep persistent project context (strategy, personas, past decisions) in Projects/Gems so every draft starts informed. Practitioners call this context engineering and warn that maintaining that context is the hard part.
  - *Judgment:* AI makes documents longer and more confident. Your job is to make them shorter and more true. Sycophancy: models tend to agree with you, so ask for disagreement explicitly.
- **Lesson 4, Thursday: meetings, communication, and stakeholder prep.**
  - *Workflow:* use AI for prep and recap, and spend the saved time live with people (2026 practitioner guidance). Covers summaries with decisions and owners, pre-reads, and translating updates for different audiences.
  - *Judgment:* consent and recording norms, what not to paste into tools (customer PII, unreleased financials), and checking that the recap matches what was decided.
- **Lesson 5, Friday: delegating to agents.**
  - *Situation:* "Every Friday I compile a status report from Jira, Slack, and the analytics dashboard."
  - *Workflow:* desktop/workspace agents (Cowork-style agents, ChatGPT agent modes, MCP connectors to your tools) running multi-step tasks. Personal agents increasingly plan and act from context (Mollick, 2026-10-01).
  - *Judgment:* what's safe to delegate (reversible, checkable, low-stakes), what needs review, and what never to automate (anything that speaks for you externally without review).
- **Cross-cutting habit:** a personal prompt and context library, and a weekly "what did AI do for me, and what did I have to fix?" log.
- **Exercises (judgment scenarios, tool-agnostic)**
  - *Delegate, assist, or do it yourself?* 15 PM tasks sorted, with expert rationale.
  - *Spot the flaw:* 5 AI-generated artifacts (research synthesis, retention analysis, PRD, meeting recap, status report), each with a planted problem (fabricated quote, wrong cohort definition, sycophantic framing, missed decision, stale data). Find it.
  - *Optional real-world task:* do one real task from your week with AI and complete a reflection template (time saved, what you fixed, would you do it again).
- **Assessment:** "Design your AI week": a one-page personal workflow plan with delegate/verify rules.

### P3. Prototyping to learn (1.0 h)

- **Situations**
  - You have an idea the team doesn't get from a doc.
  - A designer is backlogged, and you want customer reactions this week.
  - A PM on your team shipped a vibe-coded prototype to a customer, and now Sales wants it in production.
- **Decisions you'll make:** Prototype or write? What fidelity? Which tool? When does a prototype need to stop being a prototype?
- **Content**
  - Prototype-first communication: a working prototype at 70–80% shows intent better than a document (Aakash Gupta, Jun 2026, citing an OpenAI PM).
  - Cagan, "Build to Learn vs Build to Earn" (SVPG, Apr 2026) **[older, still current]**: prototypes are for discovery. Production is a different bar.
  - Tool landscape, late 2026 (from review roundups; keep in the data file): Lovable (easiest full app for non-coders), Bolt (fastest experiments), v0 (UI screens), Replit (all-in-one), Claude artifacts and chat-built mini-apps (quick interactive mockups), Figma Make and agents that write into Figma (design-system fidelity). Entry plans cost about $20–30/mo.
  - Risk example: reviewers found generated apps with hardcoded API keys. That is why a "prototype-to-production" policy matters.
- **Exercises**
  - *Tool matcher:* 6 goals (clickable flow for a customer interview, data-backed internal tool demo, UI exploration in your design system, etc.) → tool and fidelity.
  - *The prototype escaped:* a branching scenario. A customer loves a vibe-coded prototype, and Sales promised it next month. Decide what you say to Sales, engineering, and the customer.
  - *Optional build:* a 30-minute prototype of one idea in a tool of your choice, plus a reflection. Not graded on code.
- **Assessment:** write a team "prototype policy" (when to prototype, where prototypes can go, the handoff bar).

### P4. Choosing tools, evaluating vendors, and spotting hype (1.25 h)

- **Situations**
  - Your team wants five different AI tools. Security wants one.
  - A vendor claims "autonomous agents that resolve 80% of tickets."
  - A model launch blog says it "beats competitors on every benchmark." Should you switch?
- **Decisions you'll make:** standardize vs. let teams choose, which vendor to shortlist, and whether a launch changes anything for you.
- **Content**
  - *How the market looks (Nov 2026):* frontier competition among Anthropic, OpenAI, and Google (State of AI 2026, 2026-10-08), with Meta entering (TechCrunch, 2026-10-12). Enterprise API spend share is Anthropic 55% / OpenAI 31% / Google 9% (Menlo, 2026-11-03). 81% of enterprises use 3+ model families (a16z, Jan 2026, **[older, still current]**). Lesson: multi-model is normal, and loyalty to one lab is not a strategy.
  - *Tool-selection rubric for PM tools:* data access and connectors (MCP support), security and admin controls (SSO, data retention, training opt-out), fit to real workflows, cost per seat vs. usage caps, and exit cost.
  - *Vendor due-diligence questions (2026 buyer guides):*
    - "What does the AI do that a rule couldn't?"
    - "Show it working on *our* data."
    - "What's the resolution rate, on which population, and what's excluded?"
    - "How much human intervention is involved, and what's the straight-through rate?"
    - "Which model(s) do you use, and what happens if the provider changes price or quality?"
    - "Who is accountable when it's wrong?"
    - "Do you train on our data?"
    - "Do you indemnify for regulatory issues?"
  - *Hype patterns:* benchmark-only claims, demos on cherry-picked inputs, "agentic" as a label for a scripted workflow, ROI numbers without baselines, and AI washing (AI branding on mostly human or rule-based work). Regulators have acted on AI-washing claims (SEC/FTC; verify specifics before citing).
  - *Benchmarks vs. your reality:* public leaderboards compare models in general. Only testing on your own tasks tells you if it works for you (Husain and Shankar, 2026-09-18).
- **Exercises**
  - *Pitch teardown:* read a fictional vendor pitch deck and flag 6 hype signals.
  - *Vendor call simulator:* a branching dialog. Pick questions and see what each answer reveals.
  - *Launch-day triage:* a mock model announcement. Decide whether to ignore it, try it on your top 3 workflows, or switch.
  - *Tool sprawl decision:* five team requests. Approve, consolidate, or deny, with a rationale.
- **Assessment:** a one-page vendor scorecard for a scenario.

### P5. Judging AI opportunities, and saying no (1.25 h)

- **Situations**
  - Leadership: "Every team needs an AI feature this quarter."
  - Your backlog has 12 AI ideas, and you can fund 2.
  - A competitor launched a chat sidebar. Should you?
- **Decisions you'll make:** which ideas to fund, kill, or redirect to non-AI fixes. Copilot (assists a person), agent (acts with oversight), or autopilot/automation (delivers the result)?
- **Content**
  - *Good-opportunity signals:* high-volume and repetitive work, results that are easy to check, tolerance for occasional errors or a human review step, data you already have, and a clear user pain. Menlo (2026-11-03): spend grows fastest where AI "can act, learn from context, and have verifiable results" (coding $34B, up 7.7x; customer success up 4.3x).
  - *Bad-opportunity signals:* zero error tolerance with no reviewer, rules or search would do, no way to know if it worked, cost per use above value, or "because the board asked."
  - *AI-native vs. bolted-on:* the removal test (does the product still work without the AI?) and the chat-sidebar anti-pattern (2026 practitioner heuristic).
  - *Copilot vs. autopilot:* Sequoia's "Services: The New Software" (Mar 2026, **[older, still current]**): autopilots sell the work, not the tool.
  - *Where enterprises report value:* data analysis and reporting (60%), internal process automation (48%); barriers are integration (46%), data quality (42%), and change management (39%) (Anthropic State of AI Agents report, 2026).
  - *Cases:* Intercom Fin and HubSpot's agents priced per resolution or lead (2026), which only works because resolution is verifiable. Asana's human-agent teams (Anthropic customer story, 2026-09-28) show the copilot-to-agent spectrum inside a mature product.
- **Exercises**
  - *Portfolio triage:* 12 idea cards. Place on a value vs. verifiability grid, fund 2, kill 3 with a one-line reason each, and compare to expert placement.
  - *AI or not AI?* a 15-card swipe drill (AI / not AI / AI plus human).
  - *Sidebar debate:* argue for or against matching a competitor's chat sidebar, then see the strongest counter-argument.
- **Assessment:** a one-paragraph opportunity memo with a go/no-go call.

### P6. Shipping AI features: the decisions a PM owns (1.5 h)

No implementation detail. This covers the questions a PM must answer and the artifacts a PM must own.

- **Situations**
  - Engineering asks, "What does good look like?" and you don't have an answer.
  - The demo was great, but beta users say it's "sometimes weird."
  - Legal asks whether the agent can issue refunds by itself.
- **Decisions you'll make**
  1. **How much autonomy:** set by risk and reversibility, not by what the model can do. Ladder: suggest → draft for approval → act with undo → act and report. Start narrow and expand as trust is earned (agentic UX practice, 2026; Smashing Magazine, Feb 2026 **[older]**).
  2. **What the user sees when it's wrong:** sources and citations, "I don't know" answers, easy undo, and a human escalation path.
  3. **What "good enough to launch" means:** you, as the domain owner, define quality with concrete pass/fail examples, not "helpful and accurate." Husain and Shankar (2026-09-18) say the PM or domain expert should own quality calls, read real outputs personally, and not outsource that judgment. Expect evaluation to take a large share of the effort (they report 60–80% of development time). Budget and staff for it.
  4. **How you'll know it's working after launch:** quality signals (complaints, escalations, spot checks) alongside cost, speed, and business outcomes. Engagement can rise while quality falls. A/B tests on AI features need more users and patience because outputs vary (2026 practitioner guidance).
- **The PM's AI feature one-pager** (replaces a long PRD): user problem, autonomy level, 10–20 example inputs with "good" and "bad" outputs, failure behavior, launch quality bar, post-launch signals, and a cost ceiling. "Evals are the new PRD" (Gupta, 2026).
- **Exercises**
  - *Autonomy dial:* 6 agent actions (draft email, send email, refund $20, refund $2,000, delete record, book meeting). Set autonomy, then watch a failure play out.
  - *Read the outputs:* 25 realistic support-bot answers. Mark pass/fail and note why, then see the pattern counts. This shows *why* PMs must read outputs, without the methodology.
  - *Define good:* rewrite "the summary should be accurate and helpful" into 3 yes/no checks.
  - *Launch or not?* a beta-results scenario. Choose ship, ship to a smaller audience, or hold, and defend it.
- **Assessment:** an AI feature one-pager for a given feature.

### P7. The money conversation (0.75 h)

- **Situations**
  - Finance: "Why did our AI bill triple when prices went down?"
  - Sales wants simple seat pricing for the new agent. Heavy users cost 20x light users.
  - "Should we build this ourselves or buy the vendor tool?"
- **Decisions you'll make:** which pricing model, which model tier is worth it, and build vs. buy vs. partner.
- **Content (decision level)**
  - *Why bills rise as prices fall:* the cost to reach a given capability drops fast (about 47%/quarter per Epoch AI, via State of AI 2026), but teams shift to stronger models and agents make many calls per task (Menlo, 2026-11-03). Think in cost per *task*, not price per token.
  - *Model choice is a business trade-off:* best model for hard, high-value tasks; cheaper models for high-volume simple tasks. Ask engineering to prove a cheaper option is good enough on your examples.
  - *Pricing:* seat (simple, misaligned with heavy usage), usage or credits (aligned with cost, harder to forecast), hybrid (the most common 2026 answer; about 65% of SaaS vendors added a meter to seats per Bain, Aug 2026), and outcome-based (about 10% of meters; needs verifiable outcomes, e.g., Intercom Fin per resolution).
  - *Build / buy / partner:* buy for commodity workflows, build where your data and workflow are the differentiator, partner or integrate via MCP for reach. a16z (Jan 2026): "the death of third-party apps is greatly exaggerated."
- **Exercises**
  - *Bill explainer:* a scenario with usage data. Pick the 3 real drivers of a cost spike.
  - *Pricing decision:* a simple slider tool (users, heavy vs. light mix, price per seat or credit) showing margin under each model. Recommend one.
  - *Build/buy/partner call:* 4 scenarios, each with a decision and rationale.
- **Assessment:** a 5-sentence pricing recommendation to the CFO.

### P8. Risk, trust, and regulation for PMs (0.75 h) [security partly shared]

- **Situations**
  - Your team wants an agent that reads customer emails and issues refunds.
  - EU customers ask whether your product is "AI Act compliant."
  - A PM pasted customer data into a personal AI account.
- **Decisions you'll make:** which agent capabilities to restrict, what to disclose to users, what data can go where, and when to call legal.
- **Content**
  - *The one security idea every PM needs:* the "lethal trifecta" (Willison, 2025 **[foundational]**): private data plus untrusted content plus the ability to act externally means a hidden instruction in an email or web page can hijack the agent (prompt injection). There is no reliable filter; limit what the agent can reach. Real incidents: EchoLeak in Microsoft 365 Copilot and an injection chain in Salesforce Agentforce (2025–26 coverage). OWASP's 2026 LLM Top 10 keeps prompt injection #1 and moves "excessive agency" up to #3.
  - *EU AI Act (status Nov 2026):* the Digital Omnibus is in force (from 2026-07-27).
    - **Already live:** bans on certain uses, rules for foundation-model providers, and **transparency duties from 2026-08-02** (tell users they're talking to AI, label synthetic content).
    - **Coming:** 2026-12-02 for watermarking catch-up and new bans on generating non-consensual intimate imagery; **2027-12-02** for high-risk uses (hiring, credit, education, etc.); 2028-08-02 for AI in regulated products.
    - PM takeaway: know whether your feature touches a high-risk area and whether you're the "provider" or "deployer."
  - *US:* no federal AI law. A December 2025 executive order targets state laws but doesn't override them. Colorado replaced its AI Act with a narrower transparency law effective 2027-01-01 (enforcement stayed). Texas TRAIGA has been in force since 2026-01-01. Treat this as volatile and loop in legal.
  - *Data and privacy:* approved tools vs. shadow AI, training opt-outs, retention, and customer data in prompts.
- **Exercises**
  - *Trifecta check:* toggle an agent's capabilities and decide which leg to remove.
  - *Which bucket?* 8 features → AI Act category and what it means for you now.
  - *The paste incident:* a branching scenario on responding to a data-handling mistake on your team.
- **Assessment:** a 5-row risk register for a proposed agent (risk, owner, mitigation).

### P9. Leading AI adoption in the product org (1.5 h)

- **Situations**
  - Half your PMs use AI daily, a third refuse, and a few ship AI prototypes to customers.
  - Leadership tracks "AI usage %" and celebrates it.
  - Your team ships faster, but metrics aren't moving.
  - A senior PM worries AI is coming for their job.
- **Decisions you'll make:** which tools to standardize, what norms and policies to set, how to train, how to measure success, and how to handle fear and resistance.
- **Content**
  - *Readiness is the bottleneck:* 1 in 4 enterprise customers hadn't enabled connectors (OpenAI, late 2025 **[latest edition]**). Top barriers are integration, data quality, and change management (Anthropic, 2026).
  - *What works (Anthropic, "Building AI agents for the enterprise", 2026-04-30 **[older, still current]**):* build compounding institutional knowledge (shared context, skills, templates), train on real workflows rather than generic courses, keep human judgment in the loop, and aim for revenue-generating capabilities, not just cost cuts.
  - *Measure outcomes, not usage:* Cagan's "AI productivity paradox" (SVPG, Jul 2026) and "Predictability vs Outcomes" (2026-10-12). Faster in the wrong direction is not progress.
  - *People:* Lenny's 2026 tech-worker survey shows burnout rising to 55.7% and manager quality as the strongest lever on job satisfaction. Mollick ("The Overhang", 2026-09-18) argues durable human value lies in deep and wide knowledge, taste, and agency, which gives a constructive message for anxious team members.
  - *The adoption playbook:* champions and show-and-tell, a shared prompt and context library, an acceptable-use policy, a prototype-to-production policy (from P3), an approved tool list (rubric from P4), and an outcome-based scorecard.
- **Exercises**
  - *Org diagnosis:* a fictional 40-person product org with survey and usage data. Identify the 3 biggest blockers.
  - *Policy builder:* draft an acceptable-use policy from a palette of clauses. See which risks each clause covers and what it costs in friction.
  - *Hard conversations:* branching dialogs with a resistant senior PM, an over-eager PM shipping prototypes, and an exec obsessed with usage metrics.
  - *Metric swap:* replace 5 vanity AI metrics with outcome metrics.
- **Assessment:** a 90-day adoption plan (one page).

### P10. Talking AI strategy, and your changing role (0.75 h)

- **Situations**
  - The CEO asks, "What's our AI strategy, and what's our moat if models commoditize?"
  - A board member asks, "Why aren't we using agents everywhere?"
  - You're asked in an interview or review, "How has AI changed how you work?"
- **Decisions you'll make:** what to commit to, what to say no to, and how to frame risk without sounding like a blocker.
- **Content**
  - *Strategy narrative structure:* the customer problem, where AI changes the game for *us* (data, workflow, distribution), 2–3 bets with success metrics, what we won't do, risks and how we'll know early.
  - *Moats when models commoditize:* proprietary data and feedback loops, workflow ownership, distribution, trust, and integration depth (MCP/partner ecosystems).
  - *The changing PM role:* Ng's PM bottleneck (Apr 2026); "PMs who build" (Gupta, 2026); Cagan on product creators (SVPG, Aug–Oct 2026); Figma's CEO on blurring product, design, and engineering roles (2026); Mollick's "Conjurer" framing of directing agents (2026-10-01). Common thread: deciding what to build and judging quality are worth more; producing documents is worth less.
- **Exercises**
  - *Exec Q&A simulator:* 6 tough questions, each with 3 answer options and feedback on credibility.
  - *Strategy memo rewrite:* turn a hype-filled AI strategy into a credible one.
- **Assessment:** a one-page AI strategy memo (rubric-scored).

---

## 3. Assessment model

- **No definition-recall questions.** Every check is a situation with a decision.
- **Per lesson:** 3–5 quick scenario checks with instant feedback and expert rationale.
- **Per module:** one scenario quiz (mastery at 80%) plus one practical artifact (memo, policy, scorecard, one-pager) self-scored against a visible rubric and an expert exemplar. LLM feedback on artifacts is a v2 option.
- **Real-work bridges:** optional "try it this week" tasks with a reflection template, tracked as streaks.
- **Spaced review:** glossary flashcards in situational form ("Your vendor says X. What do you ask?").

---

## 4. Capstone scenarios (choose 2; about 1.25 h each)

All are judgment scenarios with documents, data, and stakeholder messages. No building required.

**C1. The vendor bake-off.** Your support org must choose between two AI agent vendors and an "extend our existing helpdesk's AI" option. You get pitch decks, a pilot results sheet (with a hidden flaw: different ticket populations), pricing proposals (per seat vs. per resolution), and a security questionnaire.
*Deliverables:* vendor scorecard, 5 follow-up questions, recommendation memo with pricing analysis and risks.
*Tests:* P4, P5, P7, P8.

**C2. "The board wants AI."** A mid-market HR-tech company's CEO wants an AI strategy in two weeks. There are 12 team ideas, and 2 touch hiring decisions (EU AI Act high-risk, 2027-12-02).
*Deliverables:* triaged portfolio (fund 2, kill 3 with reasons), regulatory flags, and a one-page board memo with what you will *not* do.
*Tests:* P5, P8, P10.

**C3. Rolling out AI across a 40-person product org.** Adoption is uneven, a vibe-coded prototype is in a customer's hands, leadership measures usage %, and two senior PMs are anxious.
*Deliverables:* 90-day adoption plan, acceptable-use and prototype policies, outcome scorecard, and talk tracks for the skeptic and the exec.
*Tests:* P2, P3, P9.

**C4. The AI feature that's "mostly fine."** Six weeks after launching an AI assistant in your product, usage is up, CSAT is flat, enterprise customers complain, and the AI bill is 3x forecast.
*Deliverables:* read 30 sample outputs and name the top 3 problem patterns, decide on autonomy and escalation changes, set a launch-quality bar for v2, explain the cost spike to Finance, and write a 5-line exec update.
*Tests:* P6, P7, P1.

**C5. A week of AI-assisted discovery.** You have an ambiguous problem (churn in a segment), raw tickets, interview transcripts, a usage export, and a competitor's launch. Use AI however you like (or the course's provided outputs) to reach a recommendation. Grading covers your verification and judgment: what you checked, what you rejected, and what you'd validate with customers.
*Deliverables:* insight brief, list of AI outputs you rejected and why, and a prototype-or-not decision.
*Tests:* P2, P3, P5.

---

## 5. Product-oriented glossary (decision level)

Each term is defined by what it means for a PM. Tags show the introducing module.

| Term | What it means for you |
|---|---|
| **LLM** (P1) | The engine behind chat assistants. It predicts likely text from what it's given, so it's fluent, general, and sometimes confidently wrong. |
| **Context / context window** (P1) | What the AI can "see" when it answers. Better context usually beats a better prompt. |
| **Context engineering** (P1, P2) | Deliberately curating the information and instructions the AI works from (e.g., a project with your strategy and personas). The 2026 successor to "prompt engineering." |
| **Hallucination** (P1) | Plausible but false output. Can be reduced (grounding, citations, "I don't know") but not switched off. Always check facts that matter. |
| **Non-determinism** (P1) | The same request can produce different answers. Matters for testing, support, and expectations. |
| **Sycophancy** (P2) | The tendency to agree with and flatter the user. Ask explicitly for criticism. |
| **Grounding / citations** (P1, P6) | Tying answers to real sources so users can verify them. |
| **RAG** (P1) | Connecting AI to your documents or data so answers use your knowledge. Usually the first step past prompting. |
| **Fine-tuning** (P1) | Custom-training a model on your examples. Rarely the first move. Be skeptical when it's proposed early. |
| **Reasoning model** (P1) | A model that "thinks longer." Better on hard problems, slower and pricier on simple ones. |
| **Multimodal** (P1) | Works with images, audio, video, and screens, not just text. |
| **Agent** (P1, P2, P6) | AI that takes multi-step actions toward a goal using tools. Needs clear permissions and supervision. |
| **Multi-agent / swarm** (P1) | Many agents coordinating on a larger job. Humans set direction and judge results. |
| **MCP** (P1, P4) | Open standard for connecting AI tools to your systems (Jira, Figma, Drive). Ask whether a tool supports it. |
| **Connector** (P2, P4) | A built-in link from an AI tool to a data source or app. Often MCP-based. |
| **Skills / plugins** (P1) | Packaged instructions and know-how an agent can load. A way to share team best practices. |
| **Deep research** (P2) | An assistant mode that browses and reads many sources over minutes and returns a cited report. Check the citations. |
| **Copilot** (P5) | AI assists; the person stays in control. |
| **Autopilot** (P5) | AI delivers the finished result; humans supervise. Often priced per outcome. |
| **AI-native vs. bolted-on** (P5) | Whether the product depends on AI at its core or has AI attached on the side (often a chat sidebar). |
| **Human-in-the-loop** (P6) | A person approves before the AI's action takes effect. |
| **Autonomy level** (P6) | How much the AI does on its own. Set by risk and reversibility, expanded as trust grows. |
| **Vibe coding** (P3) | Building software by describing it to AI. Great for prototypes; not production-ready by default. |
| **Prototype-to-production policy** (P3, P9) | Team rules for where AI-built prototypes can go and what they need before real customers use them. |
| **Evals** (P6) | Repeatable checks that your AI feature meets *your* quality bar on *your* examples. The PM defines what "good" means. |
| **Benchmark** (P4) | A public, generic model test. Useful for headlines, weak evidence for your use case. |
| **Quality bar / launch criteria** (P6) | The concrete pass/fail standard the feature must meet before (wider) launch. |
| **LLM-as-judge** (P6) | Using AI to grade AI outputs. Trust it only after it's shown to agree with human experts. |
| **Guardrails** (P6, P8) | Checks that block unsafe or off-policy inputs and outputs. |
| **Cost per task** (P7) | What one completed job costs in AI usage. The number to manage, more useful than price per token. |
| **Model tier / routing** (P7) | Using cheaper models for easy work and top models for hard work. |
| **Frontier model** (P4) | The most capable models from leading labs (Anthropic, OpenAI, Google; Meta entering). |
| **Open-weight model** (P4) | A model you can host yourself. More control, more operational burden. |
| **Seat / usage / hybrid / outcome pricing** (P7) | Per user / per consumption / seats plus a meter (most common in 2026) / per result (needs verifiable outcomes). |
| **Build / buy / partner** (P7) | Make it, license it, or integrate with someone else's. |
| **AI washing** (P4) | Overstating AI capability (or labeling human or rule-based work as AI). Ask for proof on your data. |
| **Straight-through rate** (P4) | Share of work a vendor's AI completes without human handling. Exposes hidden humans. |
| **Prompt injection** (P8) | Hidden instructions in content the AI reads that hijack it. No complete fix exists; limit what the agent can do. |
| **Lethal trifecta** (P8) | Private data plus untrusted content plus external actions in one agent. Remove at least one. |
| **Excessive agency** (P8) | Giving an agent more permissions than the job needs. |
| **Shadow AI** (P9) | Unapproved AI tools used at work. A risk signal and a demand signal. |
| **Acceptable-use policy** (P9) | Rules for which AI tools and data are allowed for which work. |
| **Training opt-out / data retention** (P4, P8) | Whether a vendor learns from or stores your data. A standard procurement question. |
| **EU AI Act** (P8) | EU risk-based AI law. Transparency duties live since 2026-08-02; high-risk duties from 2027-12-02. |
| **Provider vs. deployer** (P8) | Under the AI Act: who builds the AI system vs. who uses it. Determines your obligations. |
| **Data flywheel / moat** (P10) | Usage creates data that improves the product. A key defensibility argument when models commoditize. |
| **AI productivity paradox** (P9) | More output from AI without better outcomes (Cagan). |
| **PM bottleneck** (P10) | When building is cheap, deciding what to build becomes the constraint (Ng). |

---

## 6. Volatile facts register (re-verify before each content refresh)

| Fact | Value used | Source (date) | Confidence |
|---|---|---|---|
| Current model names | Don't hardcode; keep in a `models.json` data file | Aggregators conflict (Oct–Nov 2026) | Low |
| Enterprise API spend share | Anthropic 55 / OpenAI 31 / Google 9 | Menlo Ventures (2026-11-03) | High |
| Cost decline at fixed capability | ~47% per quarter | Epoch AI via State of AI (2026-10-08) | Medium |
| MCP governance / spec | AAIF (Linux Foundation); spec 2026-07-28 | MCP blog and secondary (Aug 2026) | Medium |
| EU AI Act dates | Art. 50 2026-08-02; 2026-12-02; high-risk 2027-12-02 / 2028-08-02 | Gibson Dunn (2026-05-27); Jones Walker, Usercentrics (2026) | Medium-high; verify on EUR-Lex |
| US state law | Colorado SB 26-189 effective 2027-01-01, stayed; TX TRAIGA live | Law-firm blogs (May–Aug 2026) | Medium |
| Pricing adoption | ~65% add meters; ~10% outcome meters | Bain via Revenue Wizards (Aug 2026) | Low-medium |
| Prototyping and PM tool lists | Lovable, Bolt, v0, Replit, Claude, Figma Make; Dovetail, Kraftful, Perplexity | 2026 roundups and vendor guides | Medium; changes quarterly |
| AI-washing enforcement | SEC/FTC actions | Vendor buyer guides (2026) | Low; verify with regulators |

**Recommendation for SPEC.md:** keep volatile facts and tool lists in data files that lessons reference, and show "as of" dates in the UI.

---

## 7. Gaps and open questions

- No primary Reforge material surfaced for Aug–Nov 2026. No 2026 edition of OpenAI's enterprise report was found; the late-2025 one is used and flagged.
- Anthropic's State of AI Agents report: survey late 2025, published in 2026, with inconsistent dates across sources.
- Most "how PMs use AI daily" sources are vendor blogs. P2 should rely on concrete practitioner cases (Lenny's guests, the Whatnot CPO) and the learner's own reflections more than on statistics.
- Coordinate with the engineering track so P1 (concepts), P8 (security), and P9 (adoption) don't duplicate the EM material.

---

## 8. Sources (with dates)

Inside the Aug–Nov 2026 window:
- Menlo Ventures, "2026: The State of Enterprise AI" (2026-11-03): https://menlovc.com/perspective/2026-the-state-of-enterprise-ai/
- Husain and Shankar, "AI Evals: Everything You Need to Know" (2026-09-18): https://hamel.dev/blog/posts/evals-faq/
- Marty Cagan, "Predictability vs Outcomes" (2026-10-12): https://www.svpg.com/predictability-vs-outcomes/
- Marty Cagan, "Experimentation, AI and the Product Model" (2026-10-21): https://www.svpg.com/experimentation-ai-and-the-product-model/
- Marty Cagan, "A Fresh Definition of the Product Role" (Aug–Oct 2026): https://www.svpg.com/a-fresh-definition-of-the-product-role/
- Ethan Mollick, "The Dot and the Swarm" (2026-10-01): https://www.oneusefulthing.org/p/the-dot-and-the-swarm
- Ethan Mollick, "The Overhang" (2026-09-18): https://www.oneusefulthing.org/p/the-overhang
- Ethan Mollick, "30 Months on the Exponential" (2026-10-20): https://www.oneusefulthing.org/p/30-months-on-the-exponential-in-charts
- State of AI Report 2026 (2026-10-08): https://www.stateof.ai/2026-explore/business
- TechCrunch, Meta Muse Wonder (2026-10-12): https://techcrunch.com/2026/10/12/meta-releases-its-first-frontier-model-muse-wonder/
- Lenny Rachitsky, Whatnot CPO episode (Aug 2026): https://x.com/lennysan/status/2084313690648768763
- Anthropic customer stories, Asana human-agent teams (2026-09-28) and Warp (2026-09-29), linked from https://claude.com/blog/building-ai-agents-for-the-enterprise
- MCP roadmap and 2026-07-28 spec: https://blog.modelcontextprotocol.io/posts/mcp-roadmap/ ; https://aws.amazon.com/blogs/machine-learning/how-agentcore-gateway-supports-the-mcp-2026-07-28-spec/
- EU AI Act post-Omnibus: https://www.joneswalker.com/en/insights/blogs/ai-law-blog/yes-august-2-still-matters-the-eu-approved-a-high-risk-ai-delay-but-most-trans.html ; https://usercentrics.com/knowledge-hub/eu-ai-act-high-risk-delay-article-50-transparency-consent/
- Bain pricing data via Revenue Wizards (Aug 2026): https://revenuewizards.com/blog/ai-pricing-models-credit-costs
- OWASP LLM Top 10 2026 coverage: https://hackerdna.com/blog/owasp-llm-top-10
- AI-washing buyer guides (2026): https://www.morphllm.com/ai-washing ; https://www.packagedagile.com/insights/ai-washing-procurement/blog-validation-playbook-v2 ; https://aissist.io/insights/ai-washing-customer-service
- PM daily-use guides (2026, vendor-authored): https://www.prodmgmt.world/blog/ai-for-product-managers ; https://www.explainx.ai/blog/how-product-managers-use-ai-2026-beyond-summaries ; https://cleverx.com/blog/how-ai-is-changing-the-product-manager-role-in-2026/

Older in 2026, still the current reference:
- Gibson Dunn, EU AI Act Omnibus (2026-05-27): https://www.gibsondunn.com/eu-ai-act-omnibus-agreement-postponed-high-risk-deadlines-and-other-key-changes/
- Anthropic, "Building AI agents for the enterprise" (2026-04-30): https://claude.com/blog/building-ai-agents-for-the-enterprise
- Anthropic, 2026 State of AI Agents Report: https://resources.anthropic.com/2026-state-of-ai-agents
- OpenAI, "A practical guide to building agents" (2026-01-15): https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/
- a16z CIO survey (Jan 2026): https://a16z.com/leaders-gainers-and-unexpected-winners-in-the-enterprise-ai-arms-race/
- Sequoia, "Services: The New Software" (Mar 2026), via Forbes: https://www.forbes.com/sites/josipamajic/2026/04/01/sequoia-says-ai-will-kill-software-tools-by-becoming-the-work/
- Andrew Ng, PM bottleneck (Apr 2026): https://x.com/AndrewYNg/status/2043742105852621052
- Aakash Gupta, prototypes over PRDs (Jun 2026): https://x.com/aakashgupta/status/2063145275552829714 ; AI PM crash course: https://www.news.aakashg.com/p/aman-khan-podcast
- Marty Cagan, "Build to Learn vs Build to Earn" (Apr 2026): https://www.svpg.com/build-to-learn-vs-build-to-earn/
- Lenny's Newsletter, "Building AI product sense, part 2" (Feb 2026): https://www.lennysnewsletter.com/p/building-ai-product-sense-part-2 ; AI productivity survey: https://www.lennysnewsletter.com/p/ai-tools-are-overdelivering-results ; 2026 tech-worker survey: https://x.com/lennysan/status/2074520165296078964
- Smashing Magazine, agentic UX patterns (Feb 2026): https://www.smashingmagazine.com/2026/02/designing-agentic-ai-practical-ux-patterns/
- Colorado and US state law: https://www.nortonrosefulbright.com/en/knowledge/publications/18733d31/colorado-enacts-revised-ai-law ; https://www.wittliffcutter.com/news-insights/ai-regulation-texas-colorado-federal-2026
- Vibe-coding roundups (2026): https://zapier.com/blog/best-vibe-coding-tools/ ; https://www.morphllm.com/best-vibe-coding-tools
- Figma, agents on the canvas (2026): https://www.figma.com/blog/the-figma-canvas-is-now-open-to-agents/

Foundational, before 2026:
- Simon Willison, "The lethal trifecta" (2025-06-16).
- OWASP Top 10 for Agentic Applications (Dec 2025).
- OpenAI, "The State of Enterprise AI" (late 2025): https://leaddev.com/ai/openai-report-enterprise-ai-is-still-in-the-early-innings
