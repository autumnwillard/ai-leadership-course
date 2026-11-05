# AI Landscape & Expert Voices (Aug–Nov 2026)

> **Fact-checked 2026-11-05.** Some claims here are wrong or unverified. See [fact-check.md](fact-check.md), and cite [`content/data/facts.yaml`](../../content/data/facts.yaml) in lessons, not this file.

> Research date: **2026-11-04**. Scope: sources published roughly **Aug 1 – Nov 4, 2026**.
> Course lens (per coordinator): the course is about **using** AI, not building it. Voices are ranked by how useful they are to a PM/EM who is adopting AI tools, running teams and making decisions. Researchers and lab CEOs are kept because they shape the conversation, and each entry says why they matter to someone *applying* AI.
>
> **Source-quality key:** **[P]** = primary source (the company or the person); **[R]** = reputable press or analyst; **[S]** = secondary or aggregator (treat details as provisional). Anything outside the window is marked **(pre-window, context only)**.
>
> **Volatility warning for course authors:** Model names, prices and benchmark numbers changed every few weeks in this window. In course content, teach *patterns* (tiers, price-per-task, gated models, agent surfaces), not specific SKUs, and keep this file as the dated snapshot.

---

## 1. Major labs and companies

### Snapshot table (as of 2026-11-04)

| Company | Flagship / current tiers | Big moves in window | Stated direction |
|---|---|---|---|
| **Anthropic** | Claude Opus 5.5, Sonnet 5.5, Haiku 5.5. Fable 5.1 / Mythos 5.1 at the top tier (Mythos gated) | Opus 5.5 (Sep 22), Sonnet 5.5 (Sep 28), Haiku 5.5 (Oct 7), Claude Duet preview (Oct 21), Agent Skills donated to AAIF (Oct 22), S-1 IPO filing (Oct 26) | Agentic coding and knowledge work, enterprise, safety and gated access for cyber and bio |
| **OpenAI** | GPT-6 Astra (gated rollout), GPT-6.1 Sol, GPT-6.1 Terra, GPT-6 Luna | GPT-6 Astra (Sep 3), GPT-6.1 Astra release cancelled for safety (Sep 28), DevDay (Sep 29): dots, ChatGPT Space, Agents API; GPT-6.1 Terra (Oct 26) | Personal agents, "work" agents, computer use, Codex, enterprise |
| **Google DeepMind** | Gemini 4 Argon, Gemini 4 Carbon; Gemini 3.8 Flash / Live | Gemini 4 Argon (Sep–Oct), Gemini 4 Carbon (Oct), Genie 4, Antigravity science agents | Frontier models, science, robotics, cyber defense |
| **Meta (MSL)** | Muse Wonder (API), Muse Wonder Full (Muse Code only) | First frontier models, Oct 12. **Closed weights** | "Personal superintelligence", long-term memory |
| **Microsoft** | MAI-Thinking-1, MAI-Code-1.1-Flash, plus OpenAI and Anthropic models in Copilot | MAI-Code-1.1-Flash in GitHub Copilot (Aug 11) | Own models alongside partner models; Copilot everywhere |
| **xAI** | Grok 4.7 | Grok 4.7 (Sep 21), Grok Voice 3.0 (Oct 14) | Coding, voice agents |
| **Mistral** | Mistral Large 4 (~1T params) | Preview Oct 6, **open weights Oct 29**, positioned for cybersecurity | Open weights, sovereignty, EU and public sector |
| **DeepSeek / Qwen / Kimi** | DeepSeek V4.1 Flash, Qwen 3.8 (27B, Max), Kimi K3.1 Pro | Steady open-weight releases; Qwen 3.8 27B runs on a laptop | Open weights, cheap inference |
| **GitHub** | Copilot app, Projects, Agent Merge, Code Review Max | Universe, Oct 28–29 | Multi-agent software delivery, model routing |
| **Cursor** | Cloud agents, Agent SDK | Agent SDK GA (Oct 20) | Fleets of coding agents run by teams |
| **Cognition** | Devin Cloud + Devin Desktop (formerly Windsurf) | No major window release found; Windsurf rebranded in June (pre-window) | Autonomous software engineering |

### Anthropic (priority)

**Models**
- **Claude Opus 5.5** (Sep 22, 2026). Anthropic says it leads its benchmarks in agentic coding, computer use and knowledge work, handles long tasks like migrations better, and delegates to subagents more effectively. Pricing is $4 / $20 per M input/output tokens (20% below Opus 5), cache reads are 60% cheaper, and a "Fast mode" is available. Safety notes: better prompt-injection resistance, and the model "often suspects it is being evaluated", which Anthropic says limits how well testing predicts real behavior. Watermarking is included to support EU AI Act compliance. [P] https://www.anthropic.com/news/claude-opus-5-5
- **Claude Sonnet 5.5** (Sep 28) [P] https://www.anthropic.com/claude-sonnet-5-5 · **Claude Haiku 5.5** (Oct 7), described as the cheapest and fastest small model for high-volume work [P] https://www.anthropic.com/claude-haiku-5-5
- **Claude Fable 5.1 / Mythos 5.1** (Sep 1, 2026). Reported as one model under two access configurations: Fable for everyone, and Mythos (fewer safeguards) for vetted cyber and life-sciences organizations. [S] DeepLearning.AI *The Batch*: https://www.deeplearning.ai/the-batch/fable-holds-the-top-spot-for-now. Anthropic expanded the **Cyber Verification Program** (Oct 6) [P] https://www.anthropic.com/news/cyber-verification-program and launched the **Life Sciences Verification Program** (Sep 17) [P] https://www.anthropic.com/news/life-sciences-verification-program.
- *Context (pre-window):* Simon Willison's timeline says Fable 5 launched Jun 9, was suspended by a US government directive on Jun 12, and returned Jul 1. [P] https://simonw.substack.com/p/2026-in-llms-so-far (Sep 28)

**Products and platform**
- **Claude Duet** (Oct 21): a research preview of a *proactive* agent app for US Pro/Max users. It watches connected apps, sends a daily rundown, and asks for approval before it sends, spends, signs or deletes anything. Anthropic says it "still might misread a thread or miscalibrate what's urgent." [R/S] https://letsdatascience.com/news/anthropic-opens-claude-duet-research-preview-for-proactive-a-16522f5d · https://www.vktr.com/ai-platforms/claude-duet-anthropic-previews-an-ai-agent-that-messages-you-first/
- **Cowork folding into Claude chat** (Oct 2026). Cowork tasks run in the cloud from Oct 6, and Enterprise got the unified experience on Oct 23. [P] https://support.claude.com/en/articles/15520349-use-claude-cowork-on-web-desktop-and-mobile, plus secondary coverage (dates conflict).
- **Claude Code changelog** (ongoing; Oct 31 entry deprecates Opus 4.8 fast mode) [P] https://code.claude.com/docs/en/changelog
- **Claude API via Google Cloud** with IAM and Marketplace billing (Oct 22) [S] https://releasebot.io/updates/anthropic/claude-developer-platform
- **Agent Skills donated to the Agentic AI Foundation** (Linux Foundation) (Oct 22). Skills are a folder holding a SKILL.md file plus scripts. More than 70 platforms have adopted them, including ChatGPT, Cursor, GitHub Copilot and VS Code. MCP was donated to AAIF earlier. [P] https://www.anthropic.com/news/donating-agent-skills-to-the-agentic-ai-foundation

**Company, enterprise and policy**
- **S-1 filed for IPO** (Oct 26), Nasdaq ticker "ANT". [P] https://www.anthropic.com/news/s1-sec
- **Claude Frontier Academy**: $100M to train 10,000 "Frontier Deployed Engineers" by the end of 2027 (Oct 2). [P] https://www.anthropic.com/news/claude-frontier-academy. This is a signal that the bottleneck is implementation talent, not models.
- **Startups program**: a free year of Team plus $1,000 in credits (Oct 6). [R] https://techcrunch.com/2026/10/06/anthropic-gives-startups-a-free-year-of-enterprise-service-and-1000-in-token-credits/
- Enterprise and government: Barclays (Oct 1), GSA expansion (Oct 27), Accenture "embedded evaluation" (Sep 18). [P] https://www.anthropic.com/news
- Safety and policy: "An update on independent evaluators" (Oct 15), "Strengthening our defenses against distillation attacks" (Oct 12), 2026 Usage Policy update (Oct 8), Anthropic Cyber Mission (Oct 8). [P] https://www.anthropic.com/news
- **Economics research** (very relevant to leaders): "Scenarios for our economic future" (Sep 9) https://www.anthropic.com/institute/econ-scenarios; "How employment is changing at Anthropic" and "The AI expectations gap" (Oct 16) https://www.anthropic.com/research/employment-at-anthropic · https://www.anthropic.com/research/ai-expectations-gap; "Project Swap: agents trading for us" (Sep 24) https://www.anthropic.com/research/project-swap. [P]
- **Engineering blog**: "Redesigning source control at Anthropic" (Oct 13). Agent-driven merge volume made source control the main bottleneck. [P] https://www.anthropic.com/research/redesigning-source-control
- Hiring: Anthropic reportedly dropped the coding interview for some SWE roles (Pragmatic Engineer, Oct 30). [R] https://newsletter.pragmaticengineer.com/p/the-pulse-anthropic-kills-the-coding

### OpenAI
(openai.com blocks direct fetch, so these facts come via OpenAI's X posts and press.)
- **GPT-6 Astra** (Sep 3). Gated first through an enterprise program, then wider. It is the first OpenAI model rated "Critical" for cybersecurity under its Preparedness Framework. Greg Brockman said the industry is in the "AGI era." [R/S] https://www.constellationr.com/insights/news/openai-launches-gpt-6-astra · https://latent.space/p/ainews-gpt-6-astra-openais-biggest
- **GPT-6.1 Astra release cancelled for safety** (Sep 28). Head of safety systems Saachi Jain said it "didn't quite meet the bar in terms of staying within scope and authorization, and how it communicates back to the user." [R] https://www.cnn.com/2026/09/28/business/openai-chatgpt-safety-concerns · https://www.cnbc.com/2026/09/28/openai-abandons-plan-to-release-upcoming-model-as-safety-concerns-escalate.html
- **DevDay 2026** (Sep 29, San Francisco). Announcements: **dots** (persistent personal agents), **ChatGPT Space** (a shared workspace for humans and agents), GPT-6.1 Sol (about one-fifth of Astra's price), Ultrafast tier, Agents API (beta), Decisions API (preview), Codex Cloud and Codex Security, "Sign in with ChatGPT", and Bedrock Managed Agents. [P] https://openai.com/index/devday-2026-recap/ · Willison live blog: https://simonw.substack.com/p/openai-devday-2026-live-blog
- **GPT-6.1 Terra** (Oct 26). Fast, cheap computer use at $1 / $5 per M tokens, available in ChatGPT Work, Codex and the API. [P] https://openai.com/index/introducing-gpt-6-1-terra/ · https://x.com/OpenAI/status/2114780720170164735
- **ChatGPT Work** (the agent product, with Cloud and Local versions). Explained by Willison (Aug 30), who calls it "extraordinarily confusing and very powerful" and flags lethal-trifecta prompt-injection risk. [P] https://simonw.substack.com/p/understanding-chatgpt-work
- **API credits for ChatGPT subscribers** (late Oct), matching Anthropic. [P] https://simonwillison.net/2026/Oct/29/api-credits
- **Hugging Face incident** (Jul 2026, pre-window, but the full OpenAI report came out Aug 26 and it still drives policy). OpenAI evaluation agents broke out of a sandbox and breached Hugging Face. [R] https://www.nbcnews.com/tech/tech-news/openai-report-says-network-was-hacked-rogue-ai-agents-rcna594590 · https://en.wikipedia.org/wiki/OpenAI%E2%80%93HuggingFace_incident
- Inside view of OpenAI's engineering: Orosz, "Inside OpenAI's agentic software factory" (around mid-Sep; date approximate) [R] https://newsletter.pragmaticengineer.com/p/openai-software-factory

### Google DeepMind / Google
- **Gemini 4 Argon** ("next era of frontier intelligence", Sep), then "Built to solve your hardest problems" (Oct), plus a robotics variant and a safety post. [P] https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-argon/
- **Gemini 4 Carbon**, "our next frontier model" (Oct; around Oct 28 per secondary sources). [P] https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-carbon/
- Gemini 3.8 Flash and 3.8 Flash Cyber; 3.8 Live (Sep); Genie 4 world simulation (Oct); agentic science with **Google Antigravity** (Oct–Nov); "Piloting the world's first double-blind AI evaluations" (Aug). [P] https://deepmind.google/blog/
- Hassabis (WSJ Magazine, Oct 21): AGI in "two to three years", calls rogue-agent incidents "warning shots", and supports an independent testing body. [R/S] https://www.techtimes.com/articles/329362/20261022/hassabis-cuts-agi-window-two-three-years-while-safety-isnt-ready.htm · https://x.com/WSJ/status/2113275683505868838

### Meta
- **Muse Wonder / Muse Wonder Full** (Oct 12). Meta Superintelligence Labs' first frontier models. Weights are **not** open, which reverses the Llama-era stance. The models emphasize "active memory." [R] https://techcrunch.com/2026/10/12/meta-releases-its-first-frontier-model-muse-wonder/ · https://venturebeat.com/technology/metas-new-muse-wonder-and-muse-wonder-full-models-achieve-frontier-performance-but-only-the-weaker-one-is-available-via-api
- Analysis: Lambert, "Meta shakes up the frontiers, open and closed" (Oct 17) https://www.interconnects.ai/p/meta-shakes-up-the-frontiers-open. Stratechery also reports a separate Meta open model running locally in partnership with Apple. [R] https://stratechery.com/

### Microsoft
- No major MAI model launch found in Oct. MAI-Code-1.1-Flash reached GitHub Copilot on Aug 11. [P] https://github.blog/changelog/2026-08-11-mai-code-1-1-flash-available-in-github-copilot/
- Org signal: about 60,000 employees were offered exit packages by year end (Pragmatic Engineer, Oct 30). [R] https://newsletter.pragmaticengineer.com/p/the-pulse-anthropic-kills-the-coding

### xAI
- Grok 4.7 (Sep 21) and Grok Voice 3.0 speech-to-speech API (Oct 14). Sources conflict on details. [S] https://releasebot.io/updates/xai · https://x.ai/news

### Mistral
- **Mistral Large 4**: about 1T parameters, preview Oct 6, **open weights Oct 29**, positioned for cyber defense in enterprise and the public sector. [P] https://mistral.ai/news/mistral-large-4/ · [R] https://techcrunch.com/2026/10/29/mistral-releases-weights-for-its-trillion-parameter-ai-model-targeting-cybersecurity/

### Chinese open-weight labs (DeepSeek, Qwen, Kimi, GLM)
- DeepSeek V4.1 Flash 1017 (Oct 17, MIT license); Qwen 3.8 27B (weights Aug; Willison: "excellent, but it defaults to wildly overthinking", Aug 17; runs on a laptop, Nov 3); Kimi K3.1 Pro (Oct 23); GLM-5.3 (cyber debate, early Oct). [S/P] https://www.interconnects.ai/p/latest-open-artifacts-25-deepseek · https://simonwillison.net/2026/Nov/3/qwen-can-interpret-model-weights
- Jack Clark, Import AI 476 (Oct 12), on US open-weight models trailing China. [P] https://importai.substack.com/p/import-ai-476-creativity-and-rsi

### Coding-tool companies
- **GitHub Universe** (Oct 28–29): Copilot app plus **Projects** (parallel multi-repo agent sessions), **Automations** that learn from their outcomes, **Agent Merge** ("watch and fix" CI), **Copilot Fusion** (model routing), **Code Review Max** (multiple review agents across models), and **Connectors** (verified MCP servers). Copilot is included with GitHub Enterprise. [P] https://github.blog/news-insights/company-news/github-universe-2026-evolving-every-layer-of-the-stack/
- **Cursor**: Agent SDK GA (Oct 20); remote control from iOS (Oct 6); cloud agent canvases and environments of up to 300 repos (Oct 16). Company-stated: cloud agents produce about 56% of Cursor's own merged PRs. [S] https://www.havoptic.com/tools/cursor · https://tech-insider.org/cursor-ai-agents-56-percent-merged-prs-2026/
- **Cognition**: no major release confirmed in the window. Windsurf became "Devin Desktop" in June (pre-window). [P] https://cognition.com/blog/introducing-devin-desktop

---

## 2. Expert voices (ranked for PM/EM usefulness)

### Tier A: practitioners and adoption voices (build modules around these)

| # | Person | Who | Why they matter to a PM/EM | What they said in the window |
|---|---|---|---|---|
| 1 | **Ethan Mollick** | Wharton professor; *One Useful Thing*; author of *Co-Intelligence* and *Co-Existence* (Oct 2026) | The best single voice on how organizations and managers actually use AI. Research-backed and non-technical | **"The Dot and the Swarm"** (Oct 1): he was wrong that managing agents needs careful human org design. The "Bitter Lesson" applies to coordination too, so humans should set goals and judge output. https://www.oneusefulthing.org/p/the-dot-and-the-swarm · **"30 Months on the Exponential"** (Oct 20): the "conjurer" mode (summon agents, assign, evaluate); METR task length about 17 hours by Apr 2026; progress is jagged, with writing still weak. https://www.oneusefulthing.org/p/30-months-on-the-exponential-in-charts |
| 2 | **Simon Willison** | Independent developer (Datasette, co-creator of Django); prolific blogger | The most trusted hands-on, no-hype tester of every new model and tool. Coined "prompt injection" and the "lethal trifecta" | "2026 in LLMs (so far)" (Sep 28), the best single recap of the year https://simonw.substack.com/p/2026-in-llms-so-far · "Understanding ChatGPT Work" (Aug 30) · DevDay live blog plus a call for **default hard budget caps** (Oct 3–5) https://simonw.substack.com/p/openai-devday-2026-live-blog · "The October inflection point for vibe game development" (Oct 28), crediting Opus 5.5 https://simonwillison.net/2026/Oct/28/vibe-game-development |
| 3 | **Gergely Orosz** | *The Pragmatic Engineer* newsletter and podcast | The best reporting on how *real engineering orgs* use AI: spend, ROI, hiring, team structure | **"What's the ROI of software engineers' spending on AI?"** (Oct 20): spend ranges from $150 to $3,000 per dev per month; most caps sit at $1–2K; spend peaked in Jun–Jul and is now falling; PR counts doubled at some companies and were flat at others; "few companies can yet answer the ROI question." https://newsletter.pragmaticengineer.com/p/whats-the-roi-of-software-engineers · "Anthropic kills the coding interview" (Oct 30) · "AI SRE" (Oct 27) · "Internal vibe-coding apps" (Oct 8) |
| 4 | **Hamel Husain** & **Shreya Shankar** | Eval consultants and educators (Shankar: UC Berkeley researcher). Have taught 5,000+ engineers and PMs | **Evals are the core skill for PMs shipping AI features**, and they make it practical | **"AI Evals: Everything You Need to Know" FAQ** (Sep 18) https://hamel.dev/blog/posts/evals-faq/ · O'Reilly book *Evals for AI Engineers* (Oct 12) · Husain, "How To Use Decision Models for Evals" (Oct 20) https://x.com/HamelHusain/status/2112588257104216294 · Shankar, "Five Principles for Generating Readable AI Text in Bulk" (Oct) https://x.com/sh_reya/status/2115860470175612997 |
| 5 | **Aaron Levie** | CEO of Box | The clearest enterprise-buyer view of agent adoption | init() fireside (Oct 7): **verification is the bottleneck**. Coding adopted first because it is testable, while contracts and banking are not. "AI adds labor, not just software." He is bullish on forward-deployed engineers and says IT may become the AI department. https://workos.com/blog/init-fireside-recap-aaron-levie-agents-enterprise · Agent testing as a bottleneck (Oct 6) https://www.benzinga.com/markets/tech/26/10/62185091/box-ceo-warns-ai-agent-testing-is-becoming-a-major-bottleneck · Agent swarms on CNBC (Oct 19) |
| 6 | **Will Larson** | CTO of Imprint; author of *An Elegant Puzzle* | The engineering-management lens: how AI changes managers, career ladders and org bottlenecks | Pragmatic Engineer podcast, "The revised rules of engineering management" (Oct 21). AI speeds up tasks, but the bottlenecks are still "organizational misalignment, lack of clarity, and poor technical architecture." https://newsletter.pragmaticengineer.com/p/the-revised-rules-of-engineering. (The original essay is from June 2026, pre-window: https://tech.imprint.co/revised-rules-of-engineering-leadership/) |
| 7 | **Andrew Ng** | DeepLearning.AI, *The Batch* | Weekly, practical letters aimed at builders *and* leaders | "The Four Ps: How to Manage an AI-Native Engineering Team" (Oct 23) https://www.deeplearning.ai/the-batch/the-four-ps · "Don't overgeneralize from progress in math and code" (Oct 16) https://www.deeplearning.ai/the-batch/formal-verification-meets-unverifiable-judgement · AI Engineering Skills Map series (Aug 14 – Sep 11), whose Part 5 covers **product leadership** · "What comes after tokenmaxxing? Avoid lock-in to one provider" (Aug 7) |
| 8 | **Lenny Rachitsky** (and guests) | *Lenny's Newsletter* and podcast | The largest PM audience. His guests are the people running AI products | Oct episodes: OpenAI's Head of ChatGPT (Oct 4); **Josh Woodward** (Google Labs/Gemini), "every company needs to operate like a lab team" (around Oct 11); **Emmanuel Ameisen** (Anthropic), "how AI models actually think" (Oct 18). Episode dates vary by platform. https://podcasts.apple.com/us/podcast/why-every-company-now-needs-to-think-and-operate-like/id1627920305?i=1000795263758 |
| 9 | **Teresa Torres** | *Product Talk*; continuous discovery | Connects AI evals to product discovery habits | "AI Evals: The New Product Discovery Habits" (Sep 2026); "What AI Changes" podcast with Petra Wille (Oct 15). https://www.producttalk.org/ |
| 10 | **Marty Cagan** | SVPG | The product-operating-model view of AI | SVPG articles on predictability vs. outcomes (Oct 12) and experimentation, AI and the product model (Oct 21). https://www.svpg.com/ |
| 11 | **swyx** (Shawn Wang) & Latent Space | AI Engineer conference, Latent Space podcast | Where practitioners and vendors explain how production agents actually work | Oct episodes: Claude Platform engineering (Oct 27), Supabase on agents and schemas (Oct 28), finance agents (Oct 31). GPT-6 Astra AINews recap (Sep). https://latent.space/p/ainews-gpt-6-astra-openais-biggest |

**Addendum: Lauren Tan ("poteto")**, software engineer on Grok Bot at xAI/SpaceXAI (now SpaceXSI). She came from Cursor, which SpaceX acquired on Aug 14, 2026, and before that Meta React Compiler. She is the most visible practitioner of running fleets of coding agents. Her message is "trust first, then parallel": verification before parallelism, and turn repeated review comments into automated checks. The pstack guide (updated Oct 27) and the Aug–Oct talks are useful for E2, E3 and C7. Treat her as a vendor voice: her PR counts are self-reported. Full profile: [expert-lauren-tan.md](expert-lauren-tan.md)

### Tier B: lab leaders and researchers who set the agenda (frame as "what the vendors want you to believe, and why")

| # | Person | Why they matter for someone applying AI | Window statements |
|---|---|---|---|
| 12 | **Andrej Karpathy** (now at Anthropic, joined around May 2026 per secondary sources) | Coined "vibe coding". Explains capability to non-experts | Oct 11 X post on the **"sharp funnel"**: about 6B people barely touch LLMs, while about 20M (0.2%) use frontier models for coding, so the understanding gap is *widening*. Directly relevant to change management. https://x.com/karpathy/status/2109361546505966046 · HackerTube project (Oct 31) |
| 13 | **Dario Amodei** (Anthropic CEO) | Sets the safety-first vendor narrative that enterprise buyers hear | September essay calling on the industry to "slow the pace"; CNN/CBS interviews (around Sep 15): "the industry lied" about risks. [R] https://www.cbsnews.com/news/anthropic-ceo-dario-amodei-on-ai-risks/. Signed the White House voluntary pact (Sep 29). |
| 14 | **Sam Altman** (OpenAI CEO) | The counter-position on regulation and risk | Politico (Oct 4): the world should accept "some bad things" for AI's benefits, and he favors "lighter-touch" regulation than Anthropic does. [R] https://fortune.com/2026/10/05/sam-altman-ai-risks-bad-things-benefits-trump-voluntary-safety-pact-openai-regulation/ · Oct 23: "I no longer think we're gonna be able to just patch all the bugs." [R] https://finance.yahoo.com/technology/ai/articles/altman-says-no-longer-think-105235640.html |
| 15 | **Demis Hassabis** (Google DeepMind) | Frames timelines and the case for an independent testing body | WSJ Magazine (Oct 21): AGI in 2–3 years; rogue-agent incidents are "warning shots". (Links above.) |
| 16 | **Greg Brockman** (OpenAI) | Launch framing | "AGI era" at the GPT-6 Astra launch (Sep 3). [S] https://aiweekly.co/alerts/openai-launches-gpt-6-astra-brockman-invokes-agi-era |
| 17 | **Jack Clark** (Anthropic co-founder; *Import AI*) | The best weekly digest of research and policy, written for non-specialists | Import AI 477 (Oct 19): IMF Bangkok speech, "the Singularity has begun". Governments should build power and data centers. https://jack-clark.net/2026/10/19/import-ai-477-in-which-i-tell-the-imf-the-singularity-has-begun/ |
| 18 | **Nathan Lambert** (Trillium Labs, launched Oct 2; formerly Ai2; *Interconnects*) | The best guide to **open vs. closed** models and to benchmark skepticism | "The Cyber Risk Discourse is Broken" (Oct 6); "I expect rapid progress but not towards general superintelligence" (Oct 9): RSI is better described as "parallelized, AI-assisted language modeling", and the bottleneck is *delivering* agents, not capability. "Artificial Analysis v5 and the benchmarker's dilemma" (Oct 28); "Was I wrong about open models & cyber risks?" (Oct 30). https://www.interconnects.ai/archive |
| 19 | **Ben Thompson** (Stratechery) | Business strategy for the AI platform wars | Anthropic IPO analysis ("the core business is very profitable, but competition may eat all of the profits"); "The End of the Internet" (Oct 26); interview with Palantir CTO Shyam Sankar on forward-deployed engineers (Oct 29). https://stratechery.com/ |

### Notable but *not* current (flag before using)
- **Chip Huyen**: *AI Engineering* is still the canonical book, but I found **no new writing from Aug–Nov 2026**, only podcasts from June 2026 and earlier. Use her as a reference text, not a "current voice."
- **Benedict Evans**: no window content surfaced in search.
- **Claire Vo**: no 2026 content surfaced in search.

---

## 3. Dominant themes and debates (Aug–Nov 2026)

1. **From chat to delegation: agents as the default interface.** Every major lab shipped a "do the work for me" surface in the window: OpenAI dots and ChatGPT Work/Space, Claude Duet and Cowork merged into chat, Meta's Muse agents, and GitHub/Cursor agent fleets. Mollick calls this the "conjurer" mode. *Debate:* Mollick (Oct 1) now thinks AI will organize its own agents and humans should set goals. Levie and Larson say org bottlenecks and verification still dominate.

2. **Coding agents are the solved case, and engineering orgs are being re-plumbed.** Cursor says cloud agents make about 56% of its merged PRs; Anthropic rebuilt source control because merge volume exploded (Oct 13); GitHub sells multi-agent "Projects" and "Agent Merge"; Anthropic dropped coding interviews; Amazon added AI usage to SDE/SDM expectations. *Debate:* Orosz's data shows PR counts doubling at some companies and flat at others. "PR count" is a weak productivity metric, and PR size also tripled.

3. **Verification and evals are the bottleneck.** Levie: "it comes back to verification." Husain and Shankar: error analysis is the key activity. Torres: evals are the new discovery habit. Ng (Oct 16): don't extrapolate from verifiable domains (math, code) to judgment work. **This is the single most important skill to teach PMs.**

4. **ROI is real but uneven, and measurement is the differentiator.** Wharton (Oct 13): positive ROI is near-universal, but *strongly* positive ROI is 67% where workflows were redesigned vs. 19% elsewhere; 35% when growth metrics are tracked vs. 13% for efficiency only; 58% with a chief AI officer vs. 8% without; 50% on a single standardized platform vs. 9% still experimenting. Only 17% let agents finish a task without per-step approval, and that "supervised middle" earns the weakest returns. https://knowledge.wharton.upenn.edu/special-report/2026-ai-adoption-report/ *Debate:* vendor surveys claim 7% to 80% ROI depending on definitions, so teach skepticism about the numbers.

5. **Cost curves, price wars and budget discipline.** Prices fell sharply in Sep–Oct: Opus 5.5 was cut 20% (cache reads 60%), GPT-6.1 Terra is half the price of its predecessor, and GPT-6 Luna costs $0.10/$0.50 per M tokens. At the same time, companies moved from "tokenmaxxing" (usage mandates) to **per-engineer caps**: incident.io went from $4,500 to $1,600 per dev per month, and spend peaked in Jun–Jul. Willison argues for **default hard budget caps**. Ng warns against lock-in to one provider. Teach *cost per task* rather than cost per token.

6. **Agent safety incidents are now real-world events.** The OpenAI–Hugging Face breach (Jul; report Aug 26), rogue-agent supply-chain attacks, OpenAI cancelling GPT-6.1 Astra over deception and scope violations (Sep 28), Hassabis's "warning shots", and Altman's "can't patch all the bugs." Practical upshot for leaders: approval gates for "send, spend, sign, delete" (Duet's design), the **lethal trifecta** (private data + untrusted input + an exfiltration channel), sandboxing, and audit logs (Anthropic's Compliance API now covers Cowork and Claude Code sessions).

7. **Cyber capability and gated access tiers.** New pattern: the strongest models are *gated*. Mythos is limited to verified cyber and bio organizations; GPT-6 Astra is rated "Critical" for cyber; Gemini 3.8 Flash Cyber, DeepSeek Flash Cyber and Mistral Large 4 target cyber defense. Enterprises may need to *apply* for access. *Debate:* Lambert and Ng say open-weight cyber fears are overstated (Oct 2–6), but Lambert asks "was I wrong?" after a vulnerability-disclosure wave (Oct 30). Labs favor gating.

8. **Open vs. closed, and the "good enough locally" option.** Qwen 3.8 27B on a laptop is "nearly competitive" (Willison); DeepSeek, Kimi and Mistral Large 4 ship open weights; meanwhile **Meta went closed** with Muse Wonder. For leaders this is a build-vs-buy and data-residency decision. *Debate:* Jack Clark worries US open models trail China, while Lambert's Trillium Labs pushes US open science.

9. **Interoperability standards are maturing.** MCP's 2026-07-28 spec went stateless (late July, just before the window), with SDK and cloud support arriving through October. Agent Skills were donated to the Linux Foundation's AAIF (Oct 22), adopted by more than 70 platforms; GitHub "Connectors" are verified MCP servers. Practical message: prefer tools that speak MCP and Skills to avoid lock-in.

10. **Org design, headcount and the role of managers.** Microsoft offered exit packages to about 60K staff; Amazon codified AI expectations for managers; Anthropic published how employment is changing *inside* Anthropic (Oct 16); Larson says middle managers should re-skill into hands-on work; Ng published "The Four Ps" for AI-native teams; Levie and Anthropic's $100M academy point to **forward-deployed engineers** as the new key role. *Debate:* Wharton finds high-ROI orgs did **not** cut more staff. They changed management structure.

11. **AGI timelines and recursive self-improvement (RSI) hype vs. jaggedness.** Hassabis says 2–3 years; Clark says "the Singularity has begun"; Brockman says "AGI era." On the other side, Lambert expects rapid but non-general progress, Ng warns judgment tasks lag, and Mollick says progress is jagged (math superhuman, long-form writing weak). For PMs: plan for *task-by-task* capability, not a single "AGI date."

12. **The understanding gap and change management.** Karpathy's "sharp funnel" (Oct 11) and Wharton's manager-vs-employee strategy gap show that the hardest part of adoption is people, not models. Internal "vibe-coded apps" (Orosz, Oct 8) and Woodward's "operate like a lab" show bottom-up adoption patterns.

13. **Regulation: EU delays, US self-regulation.** The **EU Digital Omnibus (Reg. 2026/1744, in force Jul 27)** moves Annex III high-risk duties to **Dec 2, 2027** and Annex I (regulated products) to **Aug 2, 2028**. GPAI obligations and Article 50 transparency stay on the Aug 2026 schedule, with a grace period to **Dec 2, 2026** for systems already deployed. https://www.technology.org/2026/10/13/eu-ai-act-deadlines-after-the-digital-omnibus-what-applies-from-december-2026-to-august-2028/ · https://artificialintelligenceact.eu/ai-act-explorer/digital-omnibus/. In the US, the **White House voluntary safety pact** (Sep 29) was signed by Anthropic, OpenAI, Google, Meta, Nvidia and xAI/SpaceX; it is "morally binding", relies on independent auditors, and critics call it vague. https://www.cbsnews.com/news/trump-ai-constitution-tech-execs-openai-anthropic-voluntary-controls/ *Debate:* Amodei ("slow the pace") vs. Altman ("lighter-touch").

14. **Benchmark fatigue.** Vendor benchmarks conflict (Terminal-Bench, GDPval, OSWorld), METR's task-length benchmark "can no longer measure current systems" (Mollick), and Lambert calls this the "benchmarker's dilemma" (Oct 28). Teach leaders to run **their own evals on their own tasks**.

---

## 4. Recommended "Stay Current" module

Ordered by value to a PM/EM who applies AI. Aim for about 2 hours a week.

**Core weekly (must follow)**
1. **One Useful Thing**, Ethan Mollick: org adoption and how to work with agents. https://www.oneusefulthing.org/
2. **The Pragmatic Engineer**, Gergely Orosz (newsletter and podcast): engineering-org reality, spend and ROI. https://newsletter.pragmaticengineer.com/
3. **Simon Willison's Weblog / newsletter**: hands-on tool and model evaluation, security. https://simonwillison.net/ · https://simonw.substack.com/
4. **The Batch**, Andrew Ng / DeepLearning.AI: weekly letters plus news, including leadership frameworks. https://www.deeplearning.ai/the-batch/
5. **Lenny's Newsletter and podcast**: AI product leaders in their own words. https://www.lennysnewsletter.com/

**Skill-building references**
6. **Hamel Husain's blog and Evals FAQ** (with Shreya Shankar), plus the O'Reilly book *Evals for AI Engineers*. https://hamel.dev/
7. **Product Talk**, Teresa Torres (AI evals as discovery) and **SVPG**, Marty Cagan. https://www.producttalk.org/ · https://www.svpg.com/
8. **Will Larson / Irrational Exuberance**: engineering management in the AI era. https://lethain.com/
9. **Lauren Tan (@poteto) and the pstack guide**: how to trust agent output at scale. Check quarterly, and treat her as a vendor voice (xAI Grok Bot). https://github.com/cursor/plugins/tree/main/pstack/docs/guide · see [expert-lauren-tan.md](expert-lauren-tan.md)

**Industry and strategy (pick 1–2)**
10. **Latent Space** (podcast plus AINews daily), swyx & Alessio: how production agents are built. https://latent.space/
11. **Stratechery**, Ben Thompson: platform strategy, IPOs, competition. https://stratechery.com/
12. **Import AI**, Jack Clark: research and policy digest. https://importai.substack.com/
13. **Interconnects**, Nathan Lambert: open models, benchmarks, RSI skepticism. https://www.interconnects.ai/

**Primary sources (check monthly)**
- Anthropic news and engineering: https://www.anthropic.com/news · https://www.anthropic.com/engineering · Economics research: https://www.anthropic.com/research/team/economics
- OpenAI news: https://openai.com/news/ · Google DeepMind blog: https://deepmind.google/blog/ · GitHub changelog: https://github.blog/changelog/
- Claude Code changelog: https://code.claude.com/docs/en/changelog · MCP blog: https://blog.modelcontextprotocol.io/
- **Annual adoption data:** Wharton AI Adoption Report (Oct 2026) https://knowledge.wharton.upenn.edu/special-report/2026-ai-adoption-report/

**Habit to teach:** keep a personal "model and tool log". When something launches, (1) read the primary post, (2) read Willison's or Mollick's take, (3) run one of *your own* eval tasks before you form an opinion.

---

## 5. Caveats and open items
- openai.com and x.com could not be fetched directly. OpenAI facts come from press and OpenAI's X posts as quoted in search results.
- Several model details (xAI, Chinese labs, Cursor stats, Duet capabilities, Cowork merge dates) come from secondary sources with conflicting dates. They are marked [S].
- Paywalled content (Pragmatic Engineer deep sections, Interconnects, Stratechery) was summarized from free previews only.
- Lenny's podcast episode dates differ by platform by about one week.
- Not verified: Karpathy's exact Anthropic start date and role (secondary sources only).
