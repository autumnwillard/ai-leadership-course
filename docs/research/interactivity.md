# Research: Making the Course Interactive and Effective

> Status: research input for `SPEC.md` §3 (Learning experience). Compiled 2026-11-04.
> Scope: platform lessons, learning science, interaction patterns for *conceptual and leadership* AI content, assessment, progress tracking, and optional live labs.
> Learner: a PM/EM with mixed background who has used APIs, AI tools, and MCP, is self-taught and feels gaps. Single user, local, ~15–25 hours.

---

## TL;DR

1. **Make every lesson a sequence of small decisions, not a page of prose.** Brilliant and Execute Program interleave short explanations with something to do every minute or two. For this course, "doing" means **predicting, judging, choosing, and tuning**, not coding.
2. **Build retrieval and spacing into the product.** Practice testing and distributed practice are the two strongest techniques in the literature (Dunlosky et al., 2013). Use a single FSRS-scheduled review queue fed by author-written prompts embedded in lessons, the "mnemonic medium" from Quantum Country.
3. **Make scenario judgment the main assessment.** The course is about decisions ("buy a tool or have engineering build it?", "is this output good enough to ship?", "what do I tell the CFO?"), so the main assessment format should be realistic scenarios with consequences and expert rationale. Use multiple choice only as a warm-up.
4. **Center applied practice, not mechanism.** This course is about *using* AI, not building it. The centerpiece interactions are scenario/decision simulators, "which tool or approach fits?" exercises, hands-on workflow labs with real AI tools, judging AI outputs, case studies, and role-play conversations (push back on a vendor, answer an exec). Mechanism visualizers (tokens, temperature, embeddings, RAG internals) are 2–5 minute intuition-builders, used only where they change a decision.
5. **Track mastery per skill, not XP.** Use a Khan-style skill map (Attempted, Familiar, Proficient, Mastered) with decay, plus a "weekly rhythm" indicator instead of a punitive daily streak.
6. **Make live labs opt-in, BYOK, and capped.** Every lab must work offline with recorded outputs. Live mode adds the learner's own key (stored locally), a per-session budget, a pre-flight cost estimate, and small default `max_tokens`.

---

## 1. What successful platforms do (and what learners complain about)

| Platform | What works | Common complaints | Lesson for this course |
|---|---|---|---|
| **Codecademy** | Instant in-browser practice; step-by-step checkpoints; immediate pass/fail. | Shallow or outdated content; "tutorial hell" (learners can follow steps but can't do it alone); little real-world application. Trustpilot complaints are mostly about billing. | Checkpoints are great, but they need **transfer tasks** (open-ended scenarios, capstones) or learners get "I did it but can't do it" syndrome. |
| **Khan Academy** | Mastery system with per-skill levels (Not started, Attempted, Familiar, Proficient, Mastered); levels can **drop**; Course/Mastery Challenges sample across skills to force spaced, mixed review. | Grinding exercises can feel repetitive; mastery levels can feel opaque. | Copy the skill-level model and mixed "challenge" reviews. Show *why* a level changed. |
| **Brilliant** | Problem-first ("discover why before relying on it"); sequenced questions with visual models; minimal hints that keep the learner reasoning. | Some learners want more explanation up front; minimal text frustrates people who like to read first. | Lead with a prediction or question, then explain. Offer an optional "Explain more" expander for readers who want the full prose. |
| **Duolingo** | Very short sessions; streaks and daily goals drive habit; immediate feedback. | Streak anxiety; speed-running easy lessons to protect a streak; gamification judged "superficial"; little real production practice. | Habit cues are useful, but **don't let the streak become the goal**. Adults resent manipulation. Reward meaningful work, not logins. |
| **Execute Program** | ~5-minute lessons; every prompt is executable, so recall and application happen together; built-in spaced repetition; new lessons gated on passing reviews of prerequisites; failed review halves the interval instead of resetting it. | Purely executable prompts struggle with conceptual material (noted by Matuschak). | Use the **review-gates-progress** idea and lenient interval decay. For conceptual content, swap "executable" for "decidable": every prompt must require a judgment or prediction. |
| **DeepLearning.AI short courses** | Fast conceptual overviews (~1 hr); browser notebooks with no setup; taught by practitioners. | Mostly passive (video, then optional notebook "most people don't modify"); "feels like learning" without building ability; learners lost in Jupyter. | Avoid "watch, then optional lab." Make the interactive the **main path**, not an appendix. No notebook UX for this audience. |
| **fast.ai** | "Play the whole game" (Perkins): build something real in lesson 1, then peel back layers. | Some learners struggle without theory first. | Open the course with an end-to-end mini-case (ship an AI feature decision in 20 minutes), then revisit each piece in depth. |
| **Scrimba** | "Scrims": pause a screencast and edit the instructor's code in place. High ratings. | Web-only; most evidence is self-reported. | The equivalent here is **"pause and poke"**: recorded walkthroughs (e.g., an agent working through a task, or an expert using AI on a real PM deliverable) that the learner can pause to make the call at each step. |
| **Exercism** | Learning Mode gates concept exercises; Practice Mode unlocks everything; optional human mentoring. | Mentoring queues; mandatory reviews were dropped in v3 as too much friction. | Provide both a **guided path** (gated) and an **open mode** (all unlocked) for an experienced self-taught learner. Optional live labs can supply AI "mentor" feedback on free-text answers. |
| **Quantum Country** (Matuschak and Nielsen) | Essay with spaced-repetition prompts embedded every few hundred words; prompts are author-written and light (median review ~6 s); prompts follow up by email for weeks. | Requires return visits; works best for declarative knowledge. | Strong fit for **vocabulary** (a stated course goal). Author-written prompts inline, collected into one review queue. Add "application prompts" (apply the idea to a new situation), not only definitions. |
| **Explorable explanations** (Bret Victor, Nicky Case, Transformer Explainer) | Readers manipulate a live model of the idea; attention is guided to specific phenomena. Transformer Explainer (GPT-2 in the browser, temperature slider) reports 490k+ users. | Free-play widgets without a guided question teach little. | Every widget needs a **guided task** ("Find a temperature where the answer changes but stays sensible") and a debrief, not just sliders. |

**Cross-cutting pattern:** platforms people praise all give learners something to do every 1–3 minutes, give immediate feedback, and keep lessons short (5–15 min). Common complaints are passivity, shallowness and no transfer, manipulative gamification, and setup friction.

---

## 2. Learning science: principles and concrete implications

| Principle | Evidence (short) | Implication for this course |
|---|---|---|
| **Retrieval practice** (practice testing) | One of two "high utility" techniques in Dunlosky et al. (2013). Testing *with corrective feedback* gives the best learning. Rereading and highlighting rate low. | Every lesson ends with retrieval (not a summary). Prefer recall formats (type the term, explain in one sentence) over recognition where feasible. Never show a "key takeaways" recap *instead of* a quiz; show it *after*. |
| **Spaced / distributed practice** | Dunlosky's other "high utility" technique; benefits hold over weeks to months. Matuschak reports that a few extra minutes of spaced review can greatly extend retention (preliminary). | One global review queue scheduled with **FSRS** (`ts-fsrs`, MIT, FSRS v6). A daily "Review (n due)" entry point of 5–10 min. Lesson prompts enter the queue automatically. |
| **Interleaving** | Mixed practice beats blocked practice for *discriminating between similar categories* (Rohrer; Carvalho and Goldstone). Learners wrongly believe blocked practice works better. | Highly relevant: this course's key skill is telling apart situations: *off-the-shelf tool vs. vendor vs. custom build vs. human-in-the-loop vs. "don't use AI."* Module quizzes and the review queue should **mix** problem types. Never put all the "vendor evaluation" questions in the vendor lesson only. |
| **Pretesting / errorful generation** | Answering questions *before* study improves learning (d ≈ 0.30 over post-testing in one study), **provided correct answers follow**. Learners don't notice the benefit. | Open lessons with a 1–3 question "What do you think?" prediction (ungraded, no penalty). Reveal and explain. Also helps a mixed-background learner skip what they know. |
| **Worked examples, then fading** | Worked examples beat unguided problem-solving for novices. The benefit **reverses** for experienced learners (expertise reversal effect). Faded examples bridge the two. | For each decision framework (e.g., build-vs-buy, choose a model), show (1) a fully worked case with the expert's reasoning, (2) a partially worked case with gaps for the learner, (3) a solo case. Let learners who ace the pretest **skip** step 1. |
| **Mastery learning** | Feedback-corrective mastery learning yields effect sizes of ~0.5 SD in meta-analyses (Kulik et al. 1986, via Slavin), below Bloom's "1–2 sigma" claim but still large. | Gate module completion on a mastery threshold (e.g., ≥80% on a mixed check *plus* a passed scenario), with a remediation loop pointing to the specific lesson segments missed. Allow unlimited retries with **new** items. |
| **Elaborated feedback** | Feedback that explains *what, how, why* beats right/wrong verification (Shute 2008). Keep it in small pieces so it isn't skipped. | Every item carries: verdict, 1–2 sentence rationale, *why each distractor is tempting*, and a link back to the source segment. |
| **Confidence + hypercorrection** | High-confidence errors are *more* likely to be corrected after feedback (Butterfield and Metcalfe), but can relapse later. | Ask "How sure are you?" (3-point) on key items. Flag **confident-and-wrong** answers as misconceptions, emphasize their feedback, and schedule them for sooner re-review. Also useful for self-calibration, a core leadership skill. |
| **Scenario-based / action mapping** | Cathy Moore: design from *actions people must take*, use realistic decisions, avoid preaching, and show consequences. Practitioner evidence, not RCTs. | Write objectives as actions ("Decide whether a feature needs an eval suite before launch"), then build scenarios around them. Show consequences of choices (cost overrun, hallucination incident, team pushback) before revealing the expert's choice. |
| **Whole game first** | Perkins / fast.ai: do an authentic full version early, then refine parts. | Module 0: a 20-minute end-to-end scenario ("Your CEO wants an AI support bot by Q1") touching every later topic. Revisit at the end as a capstone to show growth. |
| **Gamification (careful)** | Sailer and Homner meta-analysis: small-to-medium positive effects (g ≈ 0.25–0.49), mostly short studies with students. SDT: elements help when they support *competence/autonomy*, can hurt when controlling. | Use feedback-style elements (skill map, progress graphs, mastery badges tied to real competence). Avoid leaderboards (single user anyway) and loss-aversion streak mechanics. |

---

## 3. Interaction pattern catalog (ranked)

**Course direction:** this course teaches **using AI, not building AI**. Learners find most AI material too granular, with too little practical application. Patterns are therefore ranked by **applied, on-the-job value for a PM/EM ÷ build effort**. Applied patterns (decide, choose, use, judge, discuss) come first. Mechanism visualizers come last and stay brief, appearing only where the intuition changes a real decision (e.g., "why is this so expensive?" or "why did it give a different answer this time?").

Effort: **S** ≈ 0.5–2 days, **M** ≈ 3–7 days, **L** ≈ 1–3 weeks (one developer, reusing components). Everything works **offline by default** (precomputed or recorded data). "Live" notes describe the optional real-model upgrade.

### Tier 1: the core of the course (applied)

#### 1. Scenario Decision Simulator ("What should we do here?") — **M** engine, then content per scenario
- **How it works:** A realistic brief (company, team, users, data sensitivity, budget, deadline, risk tolerance). The learner makes 2–5 sequential choices: *use an off-the-shelf AI tool / buy a vendor product / have engineering build a feature / run a pilot first / don't use AI here*. Then follow-ups such as *who owns it, what to measure, what policy is needed, how to roll it out*. Each choice shows a **consequence** screen (cost, quality, risk, team reaction, a "3 months later" event). At the end, compare to an expert path with rationale and an honest "it depends" discussion. Branches can merge to keep authoring manageable (map the tree first).
- **Teaches:** The core outcome: choosing the right approach and knowing when *not* to use AI. Also trade-off reasoning, and vocabulary in context rather than in isolation.
- **Notes:** Author scenarios as data (YAML/MDX: nodes, choices, consequences, rubric tags), so one engine renders all of them, including #4 and #5 below. This is the highest-leverage component in the course.

#### 2. "Which tool or approach fits?" Matcher — **S**
- **How it works:** A situation card ("Summarize 40 customer interviews for a roadmap review", "Let support agents draft replies", "Auto-approve expense reports", "Engineers want an AI coding agent in CI"). The learner picks the fitting **tool category** (general chat assistant, AI built into an existing SaaS tool, coding assistant/agent, meeting/notes AI, specialized vendor, custom build, no AI) and the **usage pattern** (human drafts with AI, AI drafts with human review, fully automated, not appropriate). Variants include drag-to-sort 15–20 cards into bins (naturally **interleaved**) and "pick best and worst."
- **Teaches:** Tool selection and fit, human-in-the-loop judgment, and recognizing poor fits (high-stakes, low-verifiability, regulated).
- **Notes:** Keep it **category-based**, with a separate dated data file of "current example tools" so content survives tool churn.

#### 3. Judge the AI Output (eval bench, practitioner edition) — **M**
- **How it works:** A realistic work task (meeting summary, PRD draft, customer reply, code-review comment, market analysis) and 5–15 AI outputs. Step 1: mark each output *usable as-is / needs edits / unusable*, and tag issues (*hallucinated fact, missing key point, wrong tone, overconfident, leaked sensitive data*). Step 2: compare with expert grades and see agreement and the misses. Step 3: given an overall pass rate and the stakes, decide *ship / ship with review step / don't ship*. Advanced variant: tighten a vague rubric and see grading agreement improve (precomputed).
- **Teaches:** The single most transferable "using AI" skill, which is verifying output. Also what evals are (at the level a leader needs), setting quality bars, and when human review is mandatory.
- **Live:** Generate fresh outputs for the learner's own task, or run their rubric through a judge model.

#### 4. Role-Play Conversations — **M** offline, **M** live
- **How it works:** Short dialogue scenarios with a character: a **vendor** pitching "99% accurate, no hallucinations, plug-and-play"; a **CFO** asking "why did our AI spend triple?"; a **CEO** asking "can we cut support headcount 40% with AI?"; a **skeptical senior engineer** who refuses AI tools; an **eager junior** who pastes customer data into a chatbot; **legal/security** asking about data retention. Offline uses a branching dialogue: pick from 3–4 responses, each scored on accuracy, clarity, and whether it asks the right question, with the character reacting. Live lets the learner type freely to an LLM role-playing the character, followed by rubric-based feedback with quoted evidence.
- **Teaches:** Outcome 1 (informed conversations), vendor due diligence (the questions to ask), managing expectations up and down, and change leadership.
- **Notes:** Ship a "question bank" takeaway per role-play (e.g., "10 questions to ask any AI vendor").

#### 5. Case Studies with Decision Points — **S** per case (reuses #1 engine)
- **How it works:** Based on real, public adoption stories and incidents (e.g., an airline chatbot that promised a refund policy that didn't exist, lawyers filing hallucinated citations, companies reporting measured productivity gains or failed rollouts). The learner plays the PM/EM at 2–4 key moments ("Pre-launch: what do you require?", "Pilot data is mixed: what now?"), then reads what actually happened and the lessons. End with a "what would you do in *your* org" reflection prompt.
- **Teaches:** Risk, governance, rollout, measuring impact, and pattern recognition from real outcomes.
- **Notes:** Cases must be sourced and dated. Prefer recent (Aug–Nov 2026) cases per the SPEC constraint, and keep a few classics.

#### 6. Hands-On Workflow Labs ("Do real work with AI") — **S–M** each
- **How it works:** Guided tasks drawn from a PM/EM's actual week, done with AI: turn messy interview notes into themes, draft and then critique a PRD, write a stakeholder update, triage 30 bug reports, prep a 1:1 or performance-review outline, analyze a CSV of usage metrics, build a reusable prompt/template or custom assistant for a team ritual, or try a coding agent on a small task to understand what engineers experience. Each lab has: (a) the task and materials, (b) a "baseline" attempt, (c) technique cards to try (give context, give examples, ask for structure, ask it to critique itself, break the task into steps), (d) a checklist to judge the result, and (e) a reflection: "time saved? quality? what would you not delegate?"
  - **Offline mode:** the learner chooses which technique to apply and sees **recorded** outputs for each combination, then grades them. It also works as "do this in whatever AI tool you already use, then self-assess with the checklist" (tool-agnostic, zero cost).
  - **Live mode:** runs inside the app against the learner's key, or a local model.
- **Teaches:** Practical fluency, prompting as a work skill (not a parlor trick), where AI saves time vs creates rework, and the empathy to lead teams through the same change.
- **Notes:** This is the closest equivalent to Codecademy's "type the code": the learner actually *uses* AI. Pair every lab with #3-style judging so it never becomes "AI did it, done."

#### 7. Adoption Roadmap Builder — **M**
- **How it works:** Drag initiatives (tool pilot, usage policy, training, champions network, procurement/security review, success metrics, eval process for AI features) into a quarter-by-quarter plan for a fictional org. Simulated events then hit the plan ("security blocks tool X", "pilot shows big gains on one team, none on another", "an engineer ships AI-generated code that causes an incident"). The learner adjusts and gets rubric feedback.
- **Teaches:** Outcome 3, leading adoption: sequencing, change management, policy, and measuring real impact versus activity.

### Tier 2: applied support tools

#### 8. Cost, Value and ROI Calculator — **S**
- **How it works:** A business-level calculator: seats × license cost, or requests/day × cost per request, against hours saved × adoption rate × quality factor, with sensitivity sliders and a "what would have to be true" mode. A short sub-panel shows *why* AI features cost what they do (longer inputs and outputs cost more; bigger models cost more), illustrated by a one-glance token view. Challenge mode: "Make the case for or against this tool to your CFO."
- **Teaches:** Honest business cases, unit economics at a decision level, and order-of-magnitude intuition for budget conversations.
- **Notes:** Keep a **dated pricing data file** and show "as of" in the UI.

#### 9. Prompt and Context Practice (playground) — **S** offline, **M** live
- **How it works:** A work task with a weak starter prompt. The learner toggles techniques (add context, add examples, specify format, assign a role, split into steps) and sees recorded outputs plus a checklist score. Live mode runs their own prompt on a few test inputs.
- **Teaches:** What good instructions look like and when better prompting is the fix versus better tools or data. This overlaps with #6. Use it as a quick drill, and #6 as the full task.

#### 10. Model / Tool Tier Selector — **S**
- **How it works:** A requirements card (sensitive data, needs web access, long documents, speed, budget, must run on-prem) against a table of *tiers and categories* (frontier hosted, fast/cheap hosted, enterprise suites, open-weight/self-hosted). The learner shortlists and justifies.
- **Teaches:** Tool and vendor selection criteria without locking into this month's model names.

#### 11. Agent Oversight Walkthrough — **M**
- **How it works:** Step through a recorded run of an AI agent doing a realistic task (e.g., a coding agent fixing a bug, a research agent compiling a brief, an ops agent using MCP tools). At each step the learner decides "approve / stop / redirect." Failure variants include going off-task, a prompt injection via a fetched page, runaway cost, and a wrong tool. Toggle guardrails (approval required, step limits, tool allowlist) and see outcomes change.
- **Teaches:** Supervising agents, where to put human checkpoints, and the risk vocabulary leaders need. It builds on the learner's MCP familiarity without requiring them to build agents.

#### 12. Quick drills (each **S**)
- **"Explain it to your exec" cards:** write a one-sentence explanation of a term, compare with model answers (self-grade, or LLM-grade in live mode).
- **Hallucination spotter:** highlight unsupported claims in an answer given its sources.
- **Red-flag spotter:** find the 3 problems in a vendor one-pager, an AI usage policy, or an AI feature launch plan.
- **Prompt-injection / data-leak lab:** see (recorded) how a toy assistant can be tricked, and pick the mitigations.

### Tier 3: brief intuition-builders (mechanism, kept short)

Use these as **2–5 minute side-trips** inside applied lessons, never as standalone lessons. Each must end with a one-line "so what for your decisions."

| # | Pattern | Effort | Use it to answer this applied question |
|---|---|---|---|
| 13 | **Sampling / "same prompt, 10 runs" viewer** (recorded runs, optional temperature slider) | S | "Why did it give a different answer this time, and why does that mean we need to test more than once?" |
| 14 | **Token / context window glance** (colored token chunks, a bar filling with instructions + history + documents) | S | "Why is this expensive or slow, and why does it 'forget' things in long chats?" |
| 15 | **RAG failure diagnosis** (simplified: question, retrieved snippets, answer; pick which part went wrong) | M | "The internal-docs bot gave an outdated answer. Is it the model, the documents, or the search?" Avoid building a full pipeline builder, which is engineering-level detail. |
| 16 | **Embedding "meaning map"** (precomputed 2D map of sentences) | S–M | "Why does AI search find things keyword search misses, and vice versa?" |
| 17 | **Transformer internals**: link to the existing Transformer Explainer rather than build | — | Optional depth for the curious; not needed for any outcome. |

**Design rules that apply to every pattern**
- Give each pattern **one guided question** before free play and a **debrief** after ("What you just saw: …").
- Always end with **"what this means for you as a PM/EM"**: a decision, a question to ask, or a habit to adopt.
- Default to **realistic work artifacts** (tickets, PRDs, vendor decks, Slack threads, budgets) over abstract examples.
- Store interactions as **evidence** for the skill map (e.g., completed the vendor role-play is a signal for "evaluate AI vendors").
- Ensure keyboard accessibility and reduced-motion support. Every visualization also needs a text description.

---

## 4. Assessment recommendations

### 4.1 Layers
| Layer | When | Format | Weight toward mastery |
|---|---|---|---|
| **Pretest / prediction** | Start of lesson | 1–3 items, ungraded | None (diagnostic only, may enable "skip worked example") |
| **Inline checks** | Every 1–3 minutes inside a lesson | Single item with instant elaborated feedback | Low |
| **Lesson exit check** | End of lesson (~5 items) | Mixed formats, includes 1 application item | Medium |
| **Spaced reviews** | Daily queue | FSRS cards | Maintains or decays skill level |
| **Module mastery check** | End of module | 10–15 **interleaved** items drawn from a larger pool, plus 1 short scenario | High; gate at ≥80% *and* scenario passed |
| **Capstones** | End of each track / course | Multi-step scenario + written artifact | Highest; required for "Mastered" on leadership skills |

### 4.2 Question types beyond multiple choice
- **Scenario judgment (SJT-style):** "Rank these 4 responses from best to worst" or "pick best *and* worst." Better than single-answer multiple choice for judgment calls where several answers are defensible. Score by distance from expert ranking.
- **Classify / sort:** Drag use cases into *general assistant / built-in SaaS AI / vendor product / custom build / no AI*, or into *AI drafts with human review / fully automated / not appropriate*. Naturally interleaved.
- **Spot the flaw:** A vendor pitch, architecture doc, or eval report with 1–3 planted errors. Click to flag them.
- **Estimate:** "Roughly what will this cost per month?" Score on order-of-magnitude accuracy (within 2× = full credit). Builds numeracy without math anxiety.
- **Predict the output:** "At temperature 0 vs 1, which of these outputs is likely?" or "Will retrieval find the answer with chunk size X?"
- **Fix it:** Edit a rubric, prompt, or rollout plan. Grade by checklist (offline) or LLM rubric (live).
- **Explain-to-exec (free text):** 1–3 sentences. Offline: show a model answer + checklist and **self-assess** against it. Live: LLM grades against a rubric with quoted evidence.
- **Confidence tagging:** On key items, "Sure / Think so / Guessing." Use it for calibration stats and to prioritize misconceptions.
- **Parsons-style ordering:** Order the steps of an AI tool pilot, a vendor evaluation, or an adoption plan.

### 4.3 Capstones (scenario-based, rubric-graded)
Suggested 3–4 capstones mapped to the three outcomes:
1. **"The AI decision memo"** (Outcomes 1–2): given a brief (a team workflow or a product opportunity), produce a one-page memo: approach (tool / vendor / build / no AI), cost and value estimate, how quality will be checked, risks, and "why not X". Built with structured form fields so offline grading works by checklist. Optional live LLM review.
2. **"The eval and launch call"** (Outcome 2): run the eval bench on a dataset, set a threshold, make and defend a ship decision.
3. **"Lead the rollout"** (Outcome 3): build an adoption roadmap, handle 3 simulated stakeholder role-plays (vendor, exec, skeptical engineer), and define success metrics.
4. **"My AI workflow"** (practical, optional): redesign one of the learner's *own* recurring tasks with AI, document the before/after (time, quality, what stays human), and self-assess against the workflow-lab checklist.

Rubric: 4–6 criteria, each with 3 levels (missing / partial / strong) and **exemplar answers** at each level. Show exemplars *after* submission. Self-assessment against the rubric is itself a learning activity. Keep the learner's submissions so they can compare with the Module 0 attempt ("then vs now").

### 4.4 Mastery thresholds
- Use Khan-style levels per skill: **Attempted, Familiar (≥70% on skill items), Proficient (all correct on a mixed check), Mastered (correct on a delayed/spaced check ≥7 days later or capstone).**
- Levels **decay** if spaced reviews are failed (drop one level, never to zero). Use the gentler, halving-style decay like Execute Program.
- Retakes always draw **new items** from the pool. Author ≥3× as many items as a check needs.
- Treat "Mastered" as requiring *delayed* evidence. That is the honest signal of durable learning.

### 4.5 Feedback (every item)
1. Verdict, plus the correct answer.
2. **Why** (1–2 sentences; the principle, not just the fact).
3. **Why the tempting wrong answer is tempting** (misconception-specific feedback for each distractor).
4. "Revisit: [lesson segment link]" for wrong answers.
5. For confident-wrong answers, a highlighted "Common misconception" callout, and schedule the card sooner.
Keep feedback short. Long feedback gets skipped (Shute).

---

## 5. Progress tracking and motivation

### 5.1 What to track (local DB)
- **Content:** lesson segments completed, time on task, widgets completed.
- **Attempts:** every item response (item id, answer, correct, confidence, latency, timestamp), so analytics and re-grading are possible later.
- **Skills:** per-skill level and evidence log (which items/widgets/capstones contributed). Skills come from a curriculum skill graph (each item tags 1–3 skills).
- **Review cards:** FSRS state per card (stability, difficulty, due date, lapses).
- **Calibration:** % correct for each confidence level, shown as "You're overconfident on *evaluation* topics."
- **Artifacts:** capstone submissions, decision memos, notes.
- **Rhythm:** active days per week, minutes per week.

### 5.2 Motivation design for adult professionals
| Mechanic | Recommendation | Why |
|---|---|---|
| **Skill map** (graph or grid of skills colored by level) | **Yes, primary progress view** | Supports competence (SDT); shows *what you can do*, which answers "feels gaps." |
| **Course progress %** | Yes, but secondary | Clear orientation; completion alone is a weak signal. |
| **Mastery % / "Ready for" badges** | Yes, tied to real criteria (e.g., "Ready to run an AI vendor evaluation") | Badges that certify competence support motivation. Arbitrary badges feel childish. |
| **Daily streak** | **No** (or opt-in, off by default) | Duolingo evidence shows streak anxiety and speed-running to protect the streak. Professionals have travel and crunch weeks. |
| **Weekly rhythm goal** (e.g., "3 sessions / week") | Yes, with no-shame misses | Builds habit without loss-aversion pressure. |
| **XP / points** | **No** | Measures activity, not learning. Invites grinding. |
| **Leaderboards** | No (single user) | — |
| **Review queue count** ("12 reviews due, ~6 min") | Yes | A concrete, achievable daily action with real learning value. |
| **"Then vs now"** comparison (Module 0 attempt vs capstone) | Yes | Strong, honest motivation that makes growth visible. |
| **Resume where you left off** + time estimates per lesson | Yes | Reduces friction for busy sessions. |

### 5.3 Pathing
- **Guided mode** (default): prerequisites gate next lessons. A review gate (Execute Program style) is optional.
- **Open mode:** everything unlocked, plus a **placement check** per module. Passing it marks skills Familiar and lets the learner skip. This suits a self-taught learner who already knows APIs and MCP.

---

## 6. Optional live labs: safe design

### 6.1 Principles
- **Offline is the default and must be complete.** Every live lab has a recorded or precomputed equivalent, and live is always an enhancement. The course must never require spending money.
- **BYOK (bring your own key), local only.** The learner pastes their key into Settings. Nothing is ever sent anywhere except the model provider.

### 6.2 Key storage
- Best option: a tiny local backend (if the stack has one, e.g., a Node/Python server bound to `127.0.0.1`) stores the key in the **OS keychain** (e.g., `keytar`-style or `keyring` in Python) or in a `.env`/config file in the user's home directory with `0600` permissions. The browser UI never sees the key and calls the local server, which proxies to the provider.
- Acceptable fallback for a pure-frontend app: store in `localStorage`/IndexedDB and call the provider directly. Anthropic requires the `anthropic-dangerous-direct-browser-access: true` header for browser CORS calls. This is considered acceptable **only** for BYOK, local, single-user tools because the key is visible to browser devtools and any injected script. If this route is chosen: no third-party scripts, a strict CSP, and no analytics.
- Never write the key into progress exports, logs, or the repo (`.gitignore` the config path).
- Provide a "Test key" button (one tiny request) and a "Forget key" button.

### 6.3 Cost guardrails (enforced client- or proxy-side)
1. **Pre-flight estimate** on every live run: "~1,800 input + 300 output tokens ≈ $0.004." Confirm if above a threshold.
2. **Per-session and per-month budget caps** (default e.g. $1/session, $5/month, user-editable). The app tracks spend from returned `usage` token counts × a local pricing table, then blocks and explains when the cap is hit.
3. **Hard `max_tokens` defaults** per lab (e.g., 300–800). **Rate limit** runs (e.g., ≤1 concurrent, ≤N per minute). **Cap batch labs** (e.g., "run eval on 20 samples," not 2,000).
4. **Default to cheaper/smaller model tiers.** Larger tiers require an explicit choice and show a cost multiplier.
5. **Cache identical requests** locally (hash of model+params+prompt) so replays are free and labs are reproducible.
6. **Spend ledger** view: every live call with tokens, cost estimate, and lab.
7. **Recommend provider-side caps too.** For example, Anthropic Console supports monthly organization- and workspace-level spend limits (not per-key). Suggest creating a dedicated "learning" workspace with a low cap and a key scoped to it. Link to provider docs in the setup lesson.

### 6.4 Safety and quality in live labs
- Make live outputs clearly labeled "Live model output (may differ from the lesson's recorded example)."
- Use a provider-agnostic adapter (Anthropic / OpenAI / OpenAI-compatible local endpoint such as Ollama), so a learner with a **local model** can do live labs with no API cost.
- When the LLM grades free-text answers, show the rubric and the quoted evidence, and let the learner dispute (mark "I disagree") so grading isn't a black box. Never let LLM grading alone determine "Mastered." Require auto-graded evidence or self-assessment alongside it.
- Fully local in-browser options (Transformers.js embeddings) give "real" behavior for the brief embedding/search intuition-builders with **no key and no cost**. This is nice to have, not a priority, given the applied focus.

---

## 7. Suggested lesson template (putting it together)

```
1. Hook / pretest (1–2 min)     – predict or decide; no penalty
2. Concept segment (2–4 min)    – short text + diagram; optional 2-min
                                  mechanism side-trip only if it aids a decision
3. Applied interactive (3–8 min) – scenario, tool-fit, judge-the-output,
                                  role-play, or workflow lab; then debrief
4. Worked example → faded (3–5) – skippable if pretest aced
5. Inline check(s) (1–2 min)    – elaborated feedback, confidence tag
6. "So what for PM/EM" (1 min)  – the decision/conversation this enables
7. Exit check (2–3 min)         – mixed, includes 1 application item
8. Prompts added to review queue
Target: 12–20 min per lesson; ~60–90 lessons-equivalents across 15–25 h
including reviews, scenarios, and capstones.
```

**Content format implication (for SPEC §6):** author lessons as MDX, with widgets as components and items, scenarios, and review prompts as structured data (YAML/JSON) with stable IDs and skill tags. Stable IDs keep progress valid when content is edited. Keep pricing/model tables as separate dated data files.

---

## 8. Open questions for the spec
- Is there a local backend (needed for keychain key storage and a safer proxy) or a pure static frontend?
- How many scenarios can realistically be authored? The scenario engine is cheap, but each good scenario is ~0.5–1 day of writing.
- Should free-text answers be LLM-graded by default when a key is present, or always opt-in per item?
- Should the review queue include an optional email/OS notification? Probably not for local-only. A "reviews due" badge on app open is enough.

---

## Sources

**Platforms**
- Execute Program: [Spaced repetition](https://www.executeprogram.com/spaced-repetition), [Why EP](https://www.executeprogram.com/why-ep), [Matuschak's notes on Execute Program](https://notes.andymatuschak.org/Execute_Program), [Execute Program doesn't have non-executable prompts](https://notes.andymatuschak.org/zYCRKm7HujiD6CNtcC9gnmk), [Lessons are quite short](https://notes.andymatuschak.org/zLnMMGiCT6xDjMfMurTzKjs), [Review by Brett Chalupa](https://code.brettchalupa.com/execute-program-review)
- Brilliant: [brilliant.org](https://brilliant.org/), [How Brilliant teaches math](https://brilliant.org/resources/choosing-brilliant/how-brilliant-teaches-math/), [SkillScouter review 2026](https://skillscouter.com/brilliant-review-math-science-coding/)
- Khan Academy: [Mastery levels](https://support.khanacademy.org/hc/tr/articles/5548760867853), [Course and Unit Mastery](https://support.khanacademy.org/hc/en-us/articles/115002552631), [Mastery Challenges](https://support.khanacademy.org/hc/en-us/articles/360037494231)
- Codecademy: [MyEngineeringBuddy review](https://www.myengineeringbuddy.com/blog/codecademy-reviews-alternatives-pricing-offerings/), [Pathrise review](https://www.pathrise.com/guides/a-review-of-codecademy-as-a-tech-educational-tool/), [Trustpilot](https://www.trustpilot.com/review/codecademy.com?page=6), [G2](https://www.g2.com/products/codecademy/reviews?page=7)
- Duolingo: [DEV: Why Duolingo's gamification works and when it doesn't](https://dev.to/pocket_linguist/why-duolingos-gamification-works-and-when-it-doesnt-1d4), [A Losing Streak](https://medium.com/letter-from-taro/a-losing-streak-c72eeedf5c93), [Duolingo retention experiments](https://experiments.lazyweb.com/research/duolingo-retention-experiments), [Isaacson paper](https://tfulib.repo.nii.ac.jp/record/794/files/p87-99%20Jonathan%20Isaacson.pdf)
- DeepLearning.AI: [TinkerLLM short courses review](https://tinkerllm.com/blog/deeplearning-ai-short-courses-review/), [Community: lost with Jupyter Notebooks](https://community.deeplearning.ai/t/extremely-disappointed-in-courses-completely-lost-with-jupyter-notebooks-totally-derailed-in-agentic-ai-course/894247)
- fast.ai / Perkins: [Teaching the whole game](https://notesbylex.com/teaching-the-whole-game), [Rachel Thomas interview](https://sia.hackernoon.com/interview-with-the-co-founder-and-researcher-at-fast-ai-dr-rachel-thomas-b00e1702a28a), [Perkins, Making Learning Whole (Project Zero)](https://pz.harvard.edu/resources/making-learning-whole-how-seven-principles-of-teaching-can-transform-education)
- Scrimba: [Product Hunt reviews](https://www.producthunt.com/products/scrimba/reviews), [G2](https://g2.com/products/scrimba/reviews?page=2)
- Exercism: [Unlocking exercises / Learning Mode](https://exercism.org/docs/building/product/unlocking-exercises), [Independent mode becomes practice mode](https://exercism.io/blog/independent-mode-becomes-practice-mode), [Forum: review feature](https://forum.exercism.org/t/what-about-a-review-feature/5197)
- Quantum Country / mnemonic medium: [Light-weight prompts](https://notes.andymatuschak.org/z7U6zXNGgTz1aEpRDUe6eMxotrhK4tmgprcxh), [Application prompts](https://notes.andymatuschak.org/zJoWJEpRvrjnm2zL3gdxBjg), [Author-provided prompts](https://notes.andymatuschak.org/zJSUEFHrJLVspreiCpnAnKJ), [Exponentials and forgetting](https://notes.andymatuschak.org/z93QR51f6HAUPLVDxE6KT1T)
- Explorables: [Bret Victor, Explorable Explanations](https://worrydream.com/ExplorableExplanations/), [awesome-explorables](https://github.com/blob42/awesome-explorables), [Transformer Explainer (GitHub)](https://github.com/poloclub/transformer-explainer), [Transformer Explainer paper](https://huggingface.co/papers/2408.04619), [CHI '26 version](https://poloclub.github.io/papers/26-chi-transformer-explainer.pdf), [Tiktokenizer (dqbd)](https://www.sourcepulse.org/projects/1845695)

**Learning science**
- Dunlosky et al. 2013, *Improving Students' Learning With Effective Learning Techniques*: [PDF (AFT)](https://es.aft.org/sites/default/files/dunlosky_0.pdf), [APS summary](https://www.psychologicalscience.org/news/releases/which-study-strategies-make-the-grade.html)
- Spaced repetition / FSRS: [ts-fsrs](https://open-spaced-repetition.github.io/ts-fsrs), [npm](https://npmjs.com/package/ts-fsrs), [open-spaced-repetition org](https://github.com/open-spaced-repetition)
- Interleaving: [Carvalho and Goldstone 2013](https://link.springer.com/content/pdf/10.3758/s13421-013-0371-0.pdf), [Memory and Cognition 2020](https://link.springer.com/content/pdf/10.3758/s13421-020-01074-w.pdf), [justinmath summary](https://justinmath.com/cognitive-science-of-learning-interleaving/)
- Worked examples / expertise reversal: [Worked-example effect](https://en.wikipedia.org/wiki/Worked-example_effect), [MIT: worked and faded examples](https://openlearning.mit.edu/mit-faculty/research-based-learning-findings/worked-and-faded-examples), [Kalyuga et al. (expertise reversal)](https://faculty.engineering.asu.edu/mre/wp-content/uploads/sites/31/2020/02/Exp_Rev_LI06.pdf), [Salden et al. 2010](https://link.springer.com/doi/10.1007/s11251-009-9107-8)
- Pretesting: [Pan and Carpenter 2023 review (Ed Psych Review)](https://link.springer.com/10.1007/s10648-023-09814-5), [Pan and Sana 2021 (JEP: Applied)](https://sc-pan.github.io/pdf/PS_2021.pdf)
- Mastery learning: [Bloom 1984](https://www.gwern.net/doc/psychology/1984-bloom.pdf), [Slavin 1987](https://www.gwern.net/doc/psychology/1987-slavin.pdf), [Education Next: Two-sigma tutoring](https://www.educationnext.org/two-sigma-tutoring-separating-science-fiction-from-science/)
- Feedback: [Shute 2008, Focus on Formative Feedback](https://myweb.fsu.edu/vshute/pdf/shute%202008_b.pdf)
- Hypercorrection / confidence: [Butterfield and Metcalfe follow-up (PMC)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3079415), [Butler, Fazio and Marsh 2011 / Memory and Cognition](https://link.springer.com/article/10.3758/s13421-013-0344-3), [Eedi: confidence scores](https://eedi.substack.com/p/how-confidence-scores-can-increase)
- Scenario design: [Cathy Moore, scenario design](https://blog.cathy-moore.com/scenario-design-online-course/), [Cathy Moore, scenario category](https://blog.cathy-moore.com/category/scenario-design/), [USGS action-mapping best practices](https://www.usgs.gov/about/organization/science-support/human-capital/best-practices-designing-a-usgs-ld-product-when)
- Gamification: [Sailer and Homner 2020 meta-analysis](https://link.springer.com/10.1007/s10648-019-09498-w), [Sailer et al. SDT study](https://opus.bibliothek.uni-augsburg.de/opus4/files/109059/109059.pdf)

**Live labs**
- [Simon Willison: Claude API CORS / dangerous-direct-browser-access](https://simonwillison.net/2024/Aug/23/anthropic-dangerous-direct-browser-access)
- [DEV: BYOK browser tool calling the Anthropic API](https://dev.to/sendotltd/calling-the-anthropic-api-directly-from-the-browser-a-150-line-byok-comparison-tool-for-opus--nh)
- [Anthropic API: spend limits](https://platform.claude.com/docs/en/api/ruby/beta/organization/spend_limits.md), [xray.tech: set spend limits in Claude Console](https://www.xray.tech/post/how-to-set-spend-limits-in-claude-console), [Requesty: spend limits per key](https://www.requesty.ai/blog/llm-spend-limits-per-api-key-and-customer)
- [Transformers.js embeddings (LangChain docs)](https://docs.langchain.com/oss/javascript/integrations/embeddings/transformers), [HF forum: JS vs Python embedding differences](https://discuss.huggingface.co/t/different-embeddings-when-using-sentence-transformers-and-transformers-js/73345/5)

> Evidence caveats: platform-specific effectiveness claims (Brilliant, Duolingo, Scrimba) are mostly self-reported or anecdotal. Learning-science claims (retrieval, spacing, interleaving, worked examples, pretesting, feedback) rest on peer-reviewed literature. Scenario-design guidance is practitioner-based. Provider console features and prices change often, so verify before writing the live-lab setup lesson.
