# Table of Contents

> **v2, 2026-11-04.** Rebuilt from the practitioner review ([`docs/reviews/toc-review.md`](reviews/toc-review.md)). Once this is approved, Claude drafts all lesson content without further sign-off (SPEC §10).
>
> **2026-12-24:** the product track grew from three modules to five at the course owner's request (SPEC §10). Later the same day: a new L1.2 on company bottlenecks, AI reviewers in E3, ownership and bias in J5, staying sharp in L1, one capstone swapped, and realistic lab times.
>
> **2026-12-27:** three lessons on subagents, U3.6 to U3.8, also at the owner's request. Then three on `CLAUDE.md`, U2.8 to U2.10.
>
> **2026-12-28:** three lessons on connecting an agent to tools that other people use, U3.9 to U3.11.
>
> **2026-12-30:** six lessons folded into their neighbors or dropped, after three outside reviews: old J2.1 and J2.2 into the sales call, J3.2 dropped, J4.4 into J4.1, E1.1 into the bake-off, and U2.10 into U2.9. Later lessons in those modules moved up.
>
> Later the same day, at the owner's request: private data, regulation and the one-page policy cut from J5, because they read like compliance training. What not to paste is now a short section in U2.1, unfairness between groups is in P5.3, and J5 has a new lesson on work that nobody understands.
>
> And after that, also with the owner's agreement: the same change across Judge and Lead. L1 is now about planning AI at a larger scale, with new lessons on agents that run other agents and on AI factories. The lessons on starting a rollout, hard conversations, hiring and staying current are gone, along with tool sprawl (J2), executive Q&A (J4) and the "10x" memo capstone.
>
> **2026-12-31:** five lessons that were never written are gone, at the owner's request, because they repeated others or read like corporate training: E1.2 (making the call), E1.3 (the blown budget), J3.2 (when your team proposes X), E3.4 (agent security controls) and E3.5 (postmortem). Any two capstones now complete the course.
>
> Later the same day, at the owner's request: a new P3.1 on planning with a prototype. The other P3 lessons moved up.
>
> Also on 2026-12-31, at the owner's request: a new module, U4, on building with AI. The labs that waited for an agent to make a mistake were changed after we ran them on current agents and the mistakes mostly didn't happen. What's left to teach is giving an agent what only you know, handing over whole jobs, and having it prove the result.
>
> And again on 2026-12-31, at the owner's request, because three reviewers said the course wasn't the way to get somebody started: a new U0.1 on one of the learner's own jobs, one weekly job carried through the lessons and asked about on home, chat versions of four early labs, two everyday lessons in U2 (meetings; email and updates), and the folder lesson made core and moved to the front of U2. The two lessons on `CLAUDE.md` moved to the end of U3. Notes above use the older numbers.
>
> On 2027-01-01, at the owner's request, because learners have different tools: chat versions of four more labs (U1.4, U2.5, J4.3, P5.4), a label on every lab for the agents it works in, a setup for desktop apps and other agents, and a part in U1.1 on chat, desktop apps and the terminal, including what the terminal can do that an app can't, and other windows for agents (VS Code, T3 Code, herdr). U0.2 says why the labs need a paid plan.
>
> **Order:** Use → Judge → Lead, then a role track (Engineering, Product or both, which the learner chooses in U0.2), then capstones. Nothing is locked.
>
> **Lessons:** 10–15 min each, 20–35 with a lab, situation first. Each has one to three goals, shown at the top and again at the end. In the Use block, the hands-on mechanics *are* the skill. Each module ends with a short scenario quiz (mastery at 80%). Where there's an artifact, it is something you keep and use (a setup folder, a skill, a repo diff, an eval set, or a policy), not a memo written for the course.
>
> **2026-12-31:** in U0 to U3, the core lessons now come first and the optional ones last, at the owner's request, so nobody's numbers skip. Notes above use the older numbers.
>
> 🧪 marks an **agent lab**, where you do it in your own agent with instructions from the app. The tag shows where: **[T]** an agent on your computer, usually Claude Code in a terminal (the lab card says if an app or another agent works too), **[C]** chat, **[T/C]** either. Model tier and effort are given on the lab card only when they matter.
>
> ⭐ marks a **core** lesson in the Use block. The other Use lessons are optional. They come last in their module, and the app labels them "Optional". Every lesson in the other blocks is core, except that the role track a learner didn't choose is optional for them.
>
> **Total ≈ 35 h:** Use 15.65 · Judge 4.65 · Lead 2.1 · Engineering 3.9 · Product 6.65 · Capstones 2.5 (with slack for labs running long). **38 agent labs.**

---

# Shared: Use (15.65 h)

### U0. Start here (1 h)
1. ⭐ [C] **Do one of your own jobs.** A real job in any chatbot, in about fifteen minutes: pick one, ask for it, fix what's wrong, and time it. Then choose the weekly job to carry through the course.
2. ⭐ **What AI is, and what this course is for.** The basics with no background assumed: how today's AI works, chat vs. agent, what it's good and bad at, and where the course takes you.
3. ⭐ **Meet Larkspur, the company in the examples.** Try the made-up company's product, hit its bug and meet the people. Five minutes.
4. **Does your AI plan still hold?** What changed in the last six months, line by line in a real plan, then a timeline of models, agents, adoption and regulation.
5. **Find out where to start.** The diagnostic: 12 "what would you do?" scenarios. It recommends up to three modules to start with.

### U1. Agent craft (2.5 h)
1. ⭐ 🧪 [T/C] **Watch an agent work.** Find what an agent guessed, then chat, desktop app or terminal: what each can reach, and why the labs use a terminal. A first real run, twice, then something only you know that changes the list. Then the picture of what happened (context window, tools, non-determinism), drawn on your own session.
2. ⭐ 🧪 [T/C] **Tell an agent what you want, and how to check it.** The same question asked with and without what only you know, plus a check the agent can run itself, including "open it and use it". Restating the brief first is for long or hard-to-redo jobs.
3. ⭐ 🧪 [T] **Answer an agent that stops, or stop it yourself.** Read a good stop and answer it, then interrupt, rewind and restart by changing your own mind. Spot loops, scope creep and test-gaming, and keep the check where the agent can't change it.
4. ⭐ 🧪 [T/C] **Check an agent's work in ten minutes.** Read the risky changes yourself, ask for evidence, have the agent use what it made, and ask what nobody checked.
5. 🧪 [T] **Stop repeating yourself to an agent.** Sort notes between a prompt, `CLAUDE.md` and a skill, then `CLAUDE.md` as "rules I'm tired of repeating," with outputs compared with and without it.
6. 🧪 [T] **Check the plan before the work starts.** Answer the plan's questions with what only you know, choose where the agent stops, and undo a step.

### U2. Your work with agents (3.9 h)
1. ⭐ 🧪 [T/C] **Set up a folder for your own work.** One weekly job of the learner's own. An agent interviews them and writes the files (who it's for, two or three rules, the steps), they add a good example and do the job once for real, and a log shows what to add next. In a chat, it's one saved note.
2. ⭐ **Use AI before and after a meeting.** Get ready for a real meeting, then turn the notes into decisions and actions, and check what nobody actually agreed to.
3. ⭐ **Get help with email and updates.** Answer a long thread, write a hard message and turn rough notes into an update, in the learner's own voice.
4. ⭐ 🧪 [T/C] **Check an agent's summary of customer feedback.** Tickets, NPS comments and transcripts → a summary in minutes, a script that matches the quotes, and the judgment that's left for you.
5. ⭐ 🧪 [T/C] **Find out what's behind a number.** A usage export → the same question with and without a rule that only you know.
6. ⭐ 🧪 [T] **Connect an agent to your files, safely.** Connect a read-only server, then a write tool, and see exactly what you granted.
7. ⭐ 🧪 [T] **Turn a job you repeat into a skill.** Take the corrections you keep making, write them up, and test the result in a new session. Then make one for your own weekly job, from the U2.1 folder and its log.
8. 🧪 [T] **Get honest criticism of your writing.** The agent as drafter, critic and editor, and how to beat sycophancy.
9. 🧪 [T] **Find out if a skill is helping, and fix it.** Descriptions that trigger, what to leave out, testing against no skill, and vetting other people's.

*Artifact: a folder for one weekly job, with its rules, steps, a good example and a started log, and a skill made from it.*

### U3. Scaling yourself (5.5 h)
1. ⭐ **Decide how closely to check an agent.** The trust ladder: fifty runs, three jobs, one price per mistake → watched → checked → filtered by a script → sampled. How many agents to run is a separate question (U3.3).
2. ⭐ 🧪 [T] **Let an agent work while you're away.** A bounded unattended run (goal, finish condition, permissions, escape hatch, a check it runs itself), then a morning audit.
3. 🧪 [T] **Run two agents at the same time.** Separate checkouts, a clash git can't see, and counting the unchecked work instead of the agents.
4. 🧪 [T] **Stop an agent from breaking a rule.** A hook that holds even when you ask to break the rule, which rules need one, then what prompts, `CLAUDE.md`, skills, hooks, MCP and subagents are each for.
5. 🧪 [T] **Find what caused an agent's mistake, and fix it.** Find the root cause in a transcript and fix the setup, not the output. Includes the agent that stalls because an old rule told it to be careful.
6. **Decide when to use a subagent.** What a subagent is, which jobs are worth sending to a new one or to a fork, and what it costs.
7. 🧪 [T] **Tell a subagent what it needs to know.** A subagent starts without your conversation: write its brief, then check its report against what it read.
8. 🧪 [T] **Build a subagent that checks your work.** A reusable, read-only reviewer, tested on work with known mistakes and on work with none.
9. **Decide what to connect an agent to.** Connect or paste, and four things to find out before you sign in: who made it, whose account, what it can change, how to take it away.
10. 🧪 [T] **Let an agent change things in a shared tool.** Turn off the tools it doesn't need, approve a list, try two, then do the rest. Your name is on every change.
11. 🧪 [T] **Check what an agent did in another system.** Compare its report with the tool's own record, and find out whether it saw everything or only the first page.
12. 🧪 [T] **Keep your CLAUDE.md short.** One question for every line, what to delete, reword or move to a skill, and the same job run before and after.
13. 🧪 [T] **Share rules with your team, and fix the ones that clash.** Which file reaches whom, what to do when two rules disagree and neither wins, and how a team agrees on changes.

### U4. Build with AI (2.6 h)
1. ⭐ 🧪 [T] **Make something you'll use.** Turn a job you do by hand into a small working tool: tell the agent what only you know, let it build the whole thing, try it, and change it until it fits.
2. ⭐ 🧪 [T] **Have the agent prove that it works.** A try-out the way a person would use it, cases where you already know the answer, and proof you can check in a few minutes.
3. ⭐ 🧪 [T] **Hand over the whole job.** How much to give an agent in one go, from how long it would take you, how long it takes to check and what can be undone. Settle the open decisions first, then come back to finished work.
4. ⭐ **Go from working to good.** Compare working versions, say what's wrong in a way the agent can use, cut what doesn't help, and know when to stop.
5. ⭐ 🧪 [T] **Put AI inside what you build.** Mark good and bad answers first, then build a step that uses AI and measure it against your marks.

*Artifact: a small tool you built for your own work, with checks that show it does what you meant.*

---

# Shared: Judge (4.65 h)

### J1. Concepts that drive decisions (0.75 h)
1. **Choose a model, and how hard it should think.** Tiers, effort and the cost/quality/speed tradeoff → set both for a team's AI jobs and test them.
2. **Work out why an AI gets it wrong, and fix it.** The four levers: context, RAG, tools, fine-tuning → look at what the AI was given, then pick the fix.
3. **Ask the question that tests a vague claim.** Sit in on a design review, spot the hand-wavy claims and pick the best follow-up questions.

### J2. Tools, vendors and hype (1 h)
1. **Get past the demo on a sales call.** What a benchmark, a demo or the word "agent" tells you, then ask for evidence on cases like yours → a 30-minute call, then sign, try it or say no, and write the terms of a trial.
2. 🧪 [T] **Decide whether to switch AI tools, using your own work.** A personal eval set of 8–10 real tasks → pick five that would show a difference, write what a good answer contains, then run two tiers and judge the answers blind.

*Artifact: your eval set, kept and re-run.*

### J3. Should this be AI? Judging proposals (0.9 h)
1. **Decide if a job needs AI at all.** A program when the rule can be written down, AI for messy words, a person when somebody must stand behind it → take a cheese maker's ordering job apart, then have AI write a program once instead of asking it every time.
2. **Decide whether to approve an AI proposal.** Review one proposal: ask for what's missing, then approve the part the results support.
3. **Decide whether to build it, put it together or buy it.** Agents made the first version cheap, and looking after it still takes people → live for two years with the tools you chose, use a quick version for a week before you buy, then answer a colleague who built one in a weekend.

### J4. Cost and impact (1 h)
1. **Explain why your AI bill went up.** Cost per finished piece of work, with people's time → take a doubled bill apart, choose what to change, set limits that stop accidents, and answer Finance.
2. **Find out if AI is really helping your team.** Outcomes vs. outputs, a baseline, and a pair of numbers that pull against each other → a quarter with the number you picked, then two numbers for your own team, and the result that would change your mind.
3. 🧪 [T/C] **Find what a good-looking chart leaves out.** Out of what, who isn't in it, compared with what, since when → make three true but misleading charts fair to your decision, then have an agent check a summary. It can tell you who might be missing, and only a person can tell you how many.

### J5. What can go wrong with agents (0.9 h)
1. 🧪 [T] **Keep a hidden instruction from leaking your data.** Text from outsiders, private data and a way out → run a guesthouse for a day, then try three settings on a real agent.
2. **Limit what an agent can break.** What it could do, not what it's meant to do; rules, approvals and sandboxes → one bad night with an agent that had too much access.
3. **Notice when nobody understands the work.** Ship a ferry line's app with agents and choose what somebody has to know → then find out if you could explain four rules you just accepted.

---

# Shared: Lead (2.1 h)

### L1. Put AI to work at a larger scale (2.1 h)
1. **Decide where AI should change how work gets done.** Adding AI to a step, or changing the work itself → spend five months of a crew on an instrument rental company's jobs, then plan it for a second department, with reasons for what you leave alone.
2. **Find the step that's holding your team up.** Sharing, setup, environments, review, tests: what Shopify, Figma, Stripe and Anthropic hit, and what they changed → review simulator, then find your team's stuck step.
3. **Turn one good setup into the team's.** Watch one job to find what isn't in the files, then choose how it reaches six teams, who looks after it, who tries a change first and what goes in → six months of a shared setup, then answer a request to add to it.
4. **Decide when agents should run other agents.** One splits the work, others do it, another checks it: when that beats one agent, how a mistake spreads, and what it costs.
5. **Design an AI factory.** What goes in, which steps agents do, what checks the work, where a person decides, and when a factory isn't worth building, with the open argument about factories where nobody reads the work → build a line and run it for a month, then choose what to watch.
6. **Plan the stages to get there.** From people using AI on their own, to shared setups, to agents running work: what has to be true before each move, and why the order matters → a year with four kinds of work and a small crew, then a test for the next step that could say no.
7. **Plan a team where agents do much of the work.** What people do, which work they keep because it builds judgment, how many agents one person can look after, and who joins next → run a team for three winters while its experts retire, then write a two-year plan.

---

# Engineering track (3.9 h)

### E1. Piloting coding agents (0.35 h)
1. **Run a fair test of two coding agents.** Design a three-week test, then turn over a card with the truth: easy jobs, a fan and counting too early pick the wrong agent by a lot. Which jobs to delegate, pair on, automate or keep by hand, and what to do when there's no difference to see.

*Artifact: a one-page pilot plan.*

### E2. Team workflows that work (2.2 h)
1. 🧪 [T] **Give an agent the same ticket twice.** "Just fix it" against four short steps: say what you want, read the plan, give the agent its own copy, look at the proof. Read the questions at the end of its report, and get them answered before the work goes out. Choose which steps every ticket gets and which only some need, then try both on one vague ticket.
2. 🧪 [T] **Put what agents need to know in the code.** Decide what to lock, what one command should check and what to write down, in which order. Watch a new agent work to find what's missing, then give one the same job four times and add a piece after each.
3. **Plan two weeks of work for people and agents.** What goes first, what can run side by side and how much people can read → a two-week board with clashes, waits and a surprise, then two questions that turn a vague request into a job.
4. **Copy habits from a team that's ahead of you.** What a habit stands on: copy it, cut it to size, or build something first → a small toy hospital that borrows from a famous one. What thousands of changes a month count and leave out (Lauren Tan on Grok Bot, who sells what included). Then make the easy way the right one.

*Artifact: the repo diff from E2.2.*

### E3. Review, quality and security (1.35 h)
1. **Keep up when code changes triple.** Where the wait moves: reading, then tests, then merging. What an AI reviewer catches and misses, and the case for fewer changes → four weeks of one team's changes, then ten comments from an AI reviewer.
2. 🧪 [T] **Turn a repeated review comment into a check.** Decide which repeated comments a script could catch, and which to make impossible or leave to a person. Test the check on good and bad changes, run it on everybody's, and tell the team.
3. **Decide which code changes a person has to read.** Write rules that send each change to a person, an AI reviewer or the automatic checks, try them on last month's changes, and find out what slips through.

*Artifact: a review-lanes policy.*

---

# Product track (6.65 h)

Two different uses of AI, kept apart on purpose: P2 is AI in the team's *own process*, and P5 is AI in the *product customers use*.

### P1. How AI is changing product management (1 h)
1. **What AI speeds up, and what it doesn't.** Output is up and outcomes aren't keeping pace → rework one week of a PM's calendar.
2. **Which changes can a PM ship?** Another PM's agent has changed your product's code → decide what can go in, and who has to check it.
3. **Decide whose AI advice to trust.** Compare what four well-known sources say about AI → choose who your team should follow.
4. **Choose what's worth building.** Four good ideas and time for about half of them → plan a quarter and tell Sales no, then plan the next one, when the evidence has changed and waiting is the mistake. Stop something half built.

### P2. AI in your product process (1.25 h)
1. **Choose which job to hand to AI first.** Sort eight of a product team's regular jobs by how much AI should do, and pick a safe one to start with.
2. **Interview real customers with AI's help.** Turn an AI's guesses into questions for real customers, and compare its reading of an interview with your own.
3. 🧪 [T] **Get an agent to sort customer feedback.** Route a week of messy feedback with an agent, then score it against human labels.
4. **Keep checking an agent's work.** Owner, audit and stop rule.

*Artifact: a working intake loop (a skill, routing rules and a weekly audit).*

### P3. Prototyping to learn (1.7 h)
1. **Plan with a prototype instead of a long document.** An agent makes either one in a day, so people's time to look is what's short → choose what six people see in 30 minutes, hold one or two reviews and find out what they'd have told you. Then two ways to plan the same eight weeks, and a long document cut down to one page of notes.
2. **Decide if you need a prototype.** Start from the question → decision drill.
3. 🧪 [T] **Build a prototype and test it on a colleague.** A 20-minute prototype that answers one question, plus the reflection. Not graded on code.
4. **When a customer thinks your prototype is real.** Sales promised it to a customer → branching scenario, then five decisions about a prototype in front of you.
5. **Decide if a design is good enough.** Three working versions of one screen → look at the bad days, pick one, choose what to fix first, and write feedback a designer can use.

### P4. Specs agents can execute (0.7 h)
1. 🧪 [T] **Write rules an agent can build from.** Write down what an agent couldn't guess, build from a vague draft and then from your rules, compare the two, and fix the spec, not the output.

### P5. Developing AI features (2 h)
1. **Decide what an AI feature may do without asking.** Suggest → draft → act with undo → act and report, set by the cost of a mistake.
2. **Define what a good AI answer looks like.** Rewrite vague criteria into concrete pass/fail checks, and use code where code can judge.
3. **Read AI answers and choose what to fix first.** Twelve assistant answers → error analysis with pattern counts, then the same results split by group.
4. 🧪 [T/C] **Check whether an AI can grade answers for you.** Mark 20 answers yourself, count how many bad ones an agent grader misses, then tell it what it couldn't know.
5. **Find out what an AI feature costs you.** Cost per task, the heavy user problem, and price, cap or absorb.
6. **Decide whether an AI feature is ready to launch.** Sources, "I don't know," undo, escalation, then a beta-results decision and what to watch after.
7. **Decide if an AI feature was worth it.** Six weeks after launch: a fair comparison, a flat average that hides one group, then keep, change or take out, with a number and a day to check again.

*Artifact: an AI feature one-pager with the eval attached.*

---

# Capstones (pick 2, ~2.5 h)
1. 🧪 [T] **Run a job with several agents, and check it.** Three agents say that everything is fine → plan an afternoon, decide who waits for whom and who shows proof, then follow the riskiest things through every part. Write a brief, and get a guidebook ready for the printer with real agents.
2. **Three times the code changes, and everybody's waiting.** A company's engineers got agents, and its customers get hardly more → work out why from papers that seem to disagree, back it up, then plan six months and decide whether to go on when the numbers get worse first.
3. **The "mostly fine" feature.** It scores 91% and costs three times the plan → spend a day at an evidence desk, back up what you found, then give the team ten days of work and see the next month.
4. **From problem to spec.** A physio calls in sick and twelve patients have to know → six days to listen, try something out and write a spec, or to stop, then watch one real morning with what the agent built.

**Then vs. now:** re-run the U0 diagnostic *and* your J2 eval set, and compare.

## Reference (always available)
- **Glossary:** ~90 terms, with hover popovers.
- **Ask cards:** every "When your team proposes X" card in one place.
- **Labs index:** all 38 agent labs, filterable by where, model tier and effort.
- **Toolkit:** your artifacts and templates.
- **Review queue:** spaced-repetition review.
