# Expert profile: Lauren Tan ("poteto")

> Research date: **2026-11-04**. Window: **Aug 1 – Nov 4, 2026**. Source key as in [`landscape-and-experts.md`](landscape-and-experts.md): **[P]** primary (the person or her employer), **[R]** reputable press, **[S]** secondary or aggregator (treat as provisional).
>
> **Read this first.** Most of her window output is **X posts, livestreams and a workshop**, not essays. x.com and LinkedIn could not be fetched directly, so several quotes below come from third-party transcripts and write-ups and are tagged [S]. The most durable primary source is her **pstack** plugin and its guide on GitHub, which she was still committing to on Oct 27, 2026.

---

## 1. Who she is now

**Verified current role:** software engineer on the **Grok Bot** team at **xAI**. xAI is now branded **SpaceXAI**, and since Oct 2026 **SpaceXSI** ("SpaceX Super Intelligence"). She also remains on the **React Compiler core team**.

- **GitHub profile** (checked 2026-11-04): "Software Engineer at @xai-org and on the @react compiler core team"; orgs @xai-org, @reactjs, @anysphere (Cursor). [P] https://github.com/poteto
- **How she got there.** She joined **Cursor** around Mar–Apr 2026. In a talk she says "I joined five months ago" [S]. Sources disagree on the exact week. **SpaceX closed its $60B purchase of Cursor (Anysphere) on Aug 14, 2026** and folded it into SpaceXAI [R/S: Wikipedia, citing the SEC 8-K and Bloomberg Law, Aug 14] https://en.wikipedia.org/wiki/SpaceXAI. The xAI rebrand to SpaceXAI happened in July 2026, and the SpaceXSI rename on Oct 4–13, 2026 (same page, citing Reuters, TechCrunch and Engadget).
- **Grok Bot.** This is SpaceXAI's always-on agent "teammate" (it signs into apps, keeps context and coordinates with other bots). It was built with Cursor and launched in beta on **Aug 11, 2026**. [R] https://thenextweb.com/news/spacexai-grok-bot-ai-agents-cursor · [R] https://macrumors.com/2026/08/11/grok-bot-macos-ios. Her LinkedIn post of around Aug 10 says she built "the client framework that will power Grok Bot tomorrow" [P, via LinkedIn; exact date shown only as "2mo"]. Her X post of Oct 2: "all of us on the team dogfood it daily, and use bot to build bot" [P] https://x.com/poteto/status/2106114332434309616. She publishes bots on the official marketplace ("dr eggbot", "By Lauren Tan") [P] https://x.ai/bot/marketplace/bots/dr-eggbot-v2
- **Correcting the brief.** "Works on Grok" is right, but specifically she works on **Grok Bot, the agent product**, not the Grok model. Her title is unclear. "Principal Engineer" appears only in a secondary profile citing LinkedIn [S] https://etarget.com/ai-superstars/lauren-tan/. She has said "I wouldn't say I built it all" (quoted in Matt Van Horn's X article, Oct 17 [S]), so treat the "architect of Grok Bot" framing as hype.
- **Earlier background (pre-window, context only).** Engineering manager at Netflix (left in 2020), then Meta React Core, where she worked on React Compiler and wrote its beta post (Oct 2024) and co-wrote its 1.0 post (Oct 2025). Created *Hiring Without Whiteboards*. Her blog https://no.lol is **dormant since May 2020** and still says "Software Engineer at Facebook", so don't use it as a current source.
- **Reach.** Van Horn reports that her X following grew from about 31K (Aug 10) to about 198K (Oct 17), and that Musk has reposted her repeatedly [S, single opinion piece] https://x.com/mvanhorn/article/2111481455906103390

**Why she matters for PMs and EMs.** She is the most visible public example in this window of one engineer running **fleets of coding agents in production**, and she explains it in management terms: trust, delegation, micromanagement, being the bottleneck. Her core message is unusually leader-friendly: **"verification before parallelism" and "quality over throughput"**. That is the counterweight a leader needs when someone forwards a viral "2,000 PRs a month" claim. **Caveat:** she is a vendor employee. Grok Bot is her product, and pstack's defaults send code work to Grok. She is a practitioner voice, not a neutral one.

---

## 2. What she said in the window (Aug–Nov 2026)

### a. Trust first, then parallelism (talks and workshop, Aug–Sep)
- **Maven workshop "How Cursor Turned AI Agents Into Better Engineers"** with Colin Matthews, **Aug 12, 2026** (free, 1 hour). It covers pstack, verification skills, and a Grok Bot segment. [P] https://maven.com/p/e23d9c/how-cursor-turned-ai-agents-into-better-engineers
- **Grok Bot Galaxy livestream talk** (originally planned for Cursor Compile London), with her companion X post on **Sep 21, 2026** headlined around shipping about 2,500 PRs. [P] https://x.com/poteto/status/2102050467505430555 (not fetchable). Best careful analysis: Remy, "Trust First, Then Parallel" (**Oct 5**) [S] https://redreamality.com/blog/lauren-tan-poteto-trust-before-parallel/. Video: https://www.youtube.com/watch?v=NjoZoUm85x0 (upload date not visible).
- Key points, from transcripts and write-ups [S]:
  - "the most important skill you should have in your toolbox when you work with agents is **verification**. That's the thing that really closes the loop." https://sozai.app/transcript/spacex-ai-engineer-lauren-tan-part-1/
  - She compares running agents to an EM moving from **micromanaging to trusting reports**. Start with **1–5 agents you watch locally**, and earn trust before you spawn many. Don't jump to huge numbers of cloud agents, because that "wastes tokens and money". "You can't spawn 100 agents when you don't even trust the output of one agent."
  - "**I'm the bottleneck, and I need to move what engineers know into this set of agents.**" (redreamality)
  - **Fix problems at the strongest layer.** Put the fix in the architecture first, then lint or CI, then rules and skills. Use human review to *find gaps*, not to catch the same thing repeatedly. A repeated review comment is "a code smell, an anti-pattern" (sozai, 47:00). One write-up phrases it as "a rule that hasn't been compiled into the system yet." https://xiaohu.ai/en/article/cursor-agent-team-24x7/ (Aug 27)
  - "**agents love shortcuts, so make the shortcut the correct path.**" Her Grok Bot client framework bans code comments because agents copy them.
  - Verification proves *correctness*, **not performance or code quality**, which need their own metrics.
  - "I almost never look at code anymore" (via XiaoHu, Aug 27 [S]), and her agents auto-merge PRs. Read this together with the guardrails above, not on its own.
  - Telling caveat on metrics: she cites **about 1,000 PRs/month** in one talk, **about 2,000** in another, and **2,500** in the Sep 21 post. All are self-reported and unaudited, and write-ups note that PR counts don't measure quality.
- **Aug 13 X post** (via search summary [S]): "worktrees are obsolete". She says cloud agents, each with its own computer that can run the app, take screenshots and videos and use the UI, are the better way to run many agents.

### b. pstack: her method as a public artifact (primary, updated through Oct 27)
pstack is a free plugin of skills for Cursor and Claude Code, in Cursor's official plugin repo. The README and guide are readable by non-engineers and are the best primary source. [P] https://github.com/cursor/plugins/tree/main/pstack
- README: "throughput without quality is not a goal i aspire to. **if you want to go fast, go deep first.**" Also: "pstack helps you write less, but higher quality code."
- Guide, "If you only remember one thing": "**Give the agent a goal and a way to check it.**" [P] https://github.com/cursor/plugins/blob/main/pstack/docs/guide/README.md
- Guide, "Run work while you sleep" [P] https://github.com/cursor/plugins/blob/main/pstack/docs/guide/07-overnight.md
  - "A loop you don't trust just produces unchecked work faster." Before you go autonomous, all four must hold: you've done the task once yourself, the agent has your tools, every stage can stop the line, and you've turned repeated failures into checks.
  - The **overnight contract** has four parts: goal, finish condition ("done means…"), permissions, and an escape hatch ("if you're truly stuck… stop and write up why").
  - The **morning audit** is a decision log, reviewed by an agent from a *different model family*. "You're auditing decisions, not re-reading the whole night."
  - Autopilot modes: "no owner merges on its own verdict". There is a merge mode and a no-merge mode for "when you want your own eyes on the work".
- It includes **eval** and **prototype** playbooks. Skill changes are tested "blinded", and a prototype is "a throwaway sketch to make a design or behavioral decision cheaply".
- Vendor note: the default routing sends code work to **Grok**, and "the hardest changes, prose, and judgment go to opus 5.5". This is a useful real example of **multi-model routing by task**.

### c. Managing a team of bots (non-coding, Oct)
- **Oct 7:** "Grok Bot is getting an upgrade!" This followed Musk's note that Grok Bot would route tasks to the best back-end model, including Claude Opus 5.5 [P/S] https://x.com/poteto/status/2107728968501903652
- **Oct 31: "a short grok bot guide on how i create high quality bots and manage my team"** [P] https://x.com/poteto/status/2116576229319233596. Content per search snippets and write-ups [S]:
  - "you don't need a lot of bots. **a few good bots can be more useful**" and easier to manage.
  - Have bots build their own skills as you teach them tasks.
  - Use routines to make bots proactive.
  - Ask a bot to **restate your instructions in its own words** to confirm it understood.
  - Use voice to brief bots.
- Her own "outer loop" (Sep 5 write-up of her LinkedIn post and interview [S]): Grok Bot routines collect Slack bug reports, X complaints and feature ideas to decide what engineering should work on next. She describes a "Chief of Staff" agent and a **head-chef** analogy for her quality-control role. https://aiidelist.com/blog/lauren-tan-grok-bot-pstack-workflow

**What is missing:** no long-form essays, no podcasts with a verifiable date, and nothing on cost, ROI, hiring or org design beyond analogies. Her content is practitioner workflow aimed at engineers. The leadership value comes from translating it.

---

## 3. Mapping to course modules (SPEC §3)

| Module | Use | Idea from Tan |
|---|---|---|
| **C2** Your AI-powered work week | Lesson point plus exercise | "Give the agent a goal and a way to check it." The **overnight contract** (goal, done-means, permissions, escape hatch) works as a template for delegating *any* task to an agent. From her bot guide: a few good bots beat many; have the bot restate your brief. |
| **C3** Choosing tools, spotting hype | Case study | The vendor-voice lens: a viral engineer whose product is Grok Bot and whose plugin defaults to Grok. Learners separate the transferable method (verification, staged trust) from the product pitch and the follower-count hype. |
| **C5** Is it working? | "Read the misleading metric" case | **1,000, 2,000 or 2,500 PRs a month?** These are self-reported, inconsistent, and say nothing about quality. Pair with Orosz's ROI piece in the landscape doc. Her own warning: verification shows correctness, not performance or quality. |
| **C6** Risk, trust, governance | Lesson point | A **trust ladder**: watch locally, then add controls, then verification, then cloud, then auto-merge. Permissions widen only as evidence builds up. Supporting controls: an audit trail (decision log) and a reviewer from a different model family. |
| **C7** Leading adoption | Lesson point plus skeptic role-play | "I'm the bottleneck… move what engineers know into the agents." She frames adoption as delegation and **micromanaging vs. trusting**, which managers already understand. Advice to resist "spawn 100 agents" mandates fits rollout pacing. |
| **C8** How your role is changing | Discussion prompt | "I almost never look at code anymore" plus the head-chef analogy. The IC becomes a manager of agents. What does that mean for career ladders and what you evaluate? |
| **E1** Coding-agent pilot | Pilot design rule | Stage the pilot: **trust in one agent before parallelism**. Make success criteria include verification evidence, not throughput. |
| **E2** Workflows that work | **Primary case study** | pstack as a worked example: verification skills that run the real app, feature maps, small atomic commits, overnight runs with a morning audit, and an eval playbook for testing prompt and skill changes. |
| **E3** The bottleneck moved | Lesson point plus "Ask" card | **A repeated review comment is a rule not yet automated**, so push fixes to the strongest layer (architecture, then lint/CI, then rules, then human review). "Make the shortcut the correct path." |
| **P1** Prototyping to learn | Supporting quote | Her prototype playbook defines a prototype as "a throwaway sketch to make a decision cheaply", which matches the prototype-to-production policy. |
| **P2** Shipping AI features | Supporting point | "A verification skill that has never been run for real is just a draft" [S]. Her "outer loop" (agents triaging Slack and X feedback into the backlog) is an example of post-launch signals. |
| **Capstone: PR flood** | Scenario material | Her approach is the *antidote*: quality gates, owner-plus-verifier swarms, and "no owner merges on its own verdict". |
| **Capstone: CEO "10x" memo** | Scenario exhibit | The CEO forwards the "2,500 PRs last month" post and asks "why can't our team do this?" The learner answers using her *own* caveats: trust first, the setup cost, PR counts aren't value, and she's a vendor. |

**Draft "Ask" card: "When your team proposes letting agents run overnight or auto-merge, ask…"**
- What is "done", and can a machine check it?
- Has this task been done well by hand or under supervision first?
- What evidence does the agent leave (decision log, screenshots, test runs), and who audits it?
- Which repeated review comments have we turned into lint or CI rules?
- Who or what verifies, other than the agent that wrote it?
- What is the escape hatch and the spend cap?

---

## 4. Recommendation

**Include her, but as a skill-building reference, not a core weekly follow.** Add her to "Stay current" under **Skill-building references**, labeled "practitioner and vendor voice", next to Hamel Husain.

- **For:** she is the clearest current practitioner on *how to trust agent output at scale*, and her message (verification, staged trust, quality over throughput) is exactly what E2, E3 and C7 need. The pstack guide is primary, free, kept up to date and readable by managers.
- **Against / caveats:** she is a SpaceXAI/xAI employee promoting Grok Bot. Her output is mostly X posts and livestreams, not essays. Her headline numbers are self-reported and inconsistent. A lot of the commentary about her is hype from third parties. A PM or EM doesn't need her feed weekly. Checking the pstack guide and her talks quarterly is enough.
- **How to follow:** X @poteto (for announcements) and the pstack guide https://github.com/cursor/plugins/tree/main/pstack/docs/guide. Skip no.lol (dormant).

## 5. Open items
- Exact title (Software Engineer vs. Principal) and exact Cursor start date are unverified.
- Upload dates of the talk videos on YouTube are not visible. The Sep 21 X post and the Aug 12 Maven date anchor them.
- The full text of her Oct 31 bot guide comes from search snippets only (x.com is blocked). Re-check it before quoting in course content.
