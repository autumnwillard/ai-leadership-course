# Fact-check pass (SPEC §3.5)

> Checked **2026-11-05**, before lesson copy is written. The output is [`content/data/facts.yaml`](../../content/data/facts.yaml): 84 facts, each with source, date and confidence. Run `npm run facts:stale` to list facts that are due for re-checking (default: checked more than 60 days ago, or still `secondary`).

## What was checked

The research docs were treated as leads, not facts. Every claim a lesson is likely to rely on was re-checked against the vendor, regulator or original author wherever one could be fetched. Priority went to the earliest modules:

- **U0.1 timeline** (May–Nov 2026): model launches, agent products, incidents, adoption data and regulation.
- **U1–U3 Claude Code mechanics**: CLAUDE.md, auto memory, plan mode, permission modes and auto mode, checkpoints and rewind, hooks, skills, MCP, worktrees, subagents, headless (`claude -p`) runs and scheduled tasks. All of these were checked against `code.claude.com/docs` and are `primary`.
- **J1–J2**: model specs and prices (Anthropic and OpenAI docs, Google's launch posts), productivity evidence (Microsoft arXiv paper, METR, DORA, Octoverse, Wharton, Menlo, Forrester) and vendor launches (GitHub Universe, Cursor changelog).
- **The SPEC's named secondary items**: OpenAI facts, Octoverse, OWASP 2026, EU Omnibus dates and Forrester.

| Confidence | Count | Meaning |
|---|---|---|
| primary | 70 | Read at the vendor, regulator, original report or the author's own post |
| press | 12 | Reputable press or an expert's reporting; the original couldn't be fetched or doesn't exist |
| secondary | 2 | Karpathy's "sharp funnel" numbers and the Colorado law. Don't state either as fact yet |

### What got upgraded

- **OpenAI models and prices are now primary.** openai.com still returns 403, but `developers.openai.com` (the API models page and changelog) can be fetched. It confirms GPT-6 Astra (Sep 3), GPT-6 Sol and Luna (Sep 22), GPT-6.1 Sol (Sep 29) and GPT-6.1 Terra (Oct 26), with their prices. DevDay product announcements (dots, ChatGPT Space) remain `press`, sourced from Willison's live blog.
- **GitHub Octoverse 2026 is now primary.** The GitHub blog post confirms "more than 40% of pull requests … started with an agent's first draft" in September, up from 17% in March. GitHub calls the figure a floor. The post also confirms the 61% multi-model figure.
- **The EU Omnibus is primary.** The regulation text was read through the AI Act Explorer mirror, because EUR-Lex returned an empty page to automated fetch. Regulation (EU) 2026/1744 was published Jul 24 and entered into force Jul 27. High-risk obligations apply Dec 2, 2027 (Annex III) and Aug 2, 2028 (Annex I). Article 50(2) gives systems already on the market until Dec 2, 2026.
- **OWASP 2026 is partly primary.** OWASP's own release and resource page confirm the 2026 LLM Top 10 exists (resource dated Aug 3) and that Excessive Agency is now #3. "Prompt injection stays #1" and the renamed LLM08 come only from secondary coverage.
- **The Forrester source is primary, but it has no number.** Forrester's own blog (Jun 3, 2026) says "three-quarters of enterprise leaders" report adopting agentic AI, and only "a small minority" have it in meaningful production. It gives no production percentage.

## What was wrong in the research docs

| Doc | Claim | Correction | Source |
|---|---|---|---|
| curriculum-engineering §1.1 | Anthropic said infrastructure was built "for human, not agent, scale" | The phrase doesn't appear. Anthropic's words: "developer infrastructure built for human scale: source control, builds, and CI." The figures (2,500/day in May, 30,000+/day in Sep) are correct | [Anthropic Engineering](https://www.anthropic.com/engineering/redesigning-source-control) |
| curriculum-engineering §1.2 | DORA ROI report: AI value "runs through code review" | Not in the report. Review appears only as a cost, the "verification tax" that causes the J-curve dip. The report is also May 2026, which is pre-window | [InfoQ](https://www.infoq.com/news/2026/05/dora-roi-ai-assisted-dev-report/) |
| curriculum-engineering §1.11, §3 M9, glossary; landscape §3.13 | GPAI obligations apply from (or "stay on") Aug 2, 2026 | GPAI obligations have applied since **Aug 2, 2025**. Article 50 transparency applies from Aug 2, 2026, and the Commission's GPAI fining powers start then | [AI Act Art. 113](https://artificialintelligenceact.eu/article/113/) |
| curriculum-engineering §1.12, M8 | "A skip-level peer's heavy use raised odds ~216%" | It's the *share* of skip-level peers: where more than 25% of them used Copilot CLI, the odds of trying it were 216% higher. The 82% figure is for a direct manager's use | [arXiv 2607.01418](https://arxiv.org/html/2607.01418) |
| curriculum-engineering §1.9, M2/M6 | METR's 2025 "19% slower" presented as the current evidence, with 2026 follow-ups "weak/inconclusive (S)" | METR itself now marks the 2025 result as out of date. Its Feb 2026 update says the new data is too unreliable to measure, mainly because developers refused to work without AI, and that developers are likely *more* sped up now. Teach both together | [METR 2025](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/), [METR Feb 2026](https://metr.org/blog/2026-02-24-uplift-update/) |
| curriculum-engineering M2 | Forrester: "most enterprises 'adopting', few in production" (reported secondhand) | Directionally right, but there is no number to quote. The widely cited "88% of pilots never reach production" figure is not Forrester's | [Forrester](https://www.forrester.com/blogs/the-state-of-agentic-ai-in-2026-companies-are-chasing-few-are-catching/) |
| landscape §1 (OpenAI) | The Agents API (beta) was a DevDay (Sep 29) announcement | The Agents API entered public beta on **Sep 10**. DevDay added hosted-browser computer use to it | [OpenAI changelog](https://developers.openai.com/api/docs/changelog) |
| landscape §1 (GitHub) | Universe launched "Agent Merge" and "Connectors (verified MCP servers)" | Neither appears in GitHub's Universe post. Confirmed launches: the Copilot app, Copilot projects, automations, Copilot Fusion, code review Max, and Copilot included in GitHub Enterprise | [GitHub blog](https://github.blog/news-insights/company-news/github-universe-2026-evolving-every-layer-of-the-stack/) |
| landscape §1 (Google) | Gemini 4 Argon released "Sep–Oct" | Released **Oct 13, 2026**, generally available via the API at an introductory $2/$10 that rises to $4/$20 after Nov 30. Carbon was announced Oct 28 for cyber defenders only | [Google](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-argon/) |
| landscape §1 (Meta) | Muse Wonder: "**Closed weights**" | TechCrunch's launch story doesn't say so. API price $4/$20; the Full model is limited to Muse Code. Closed weights is plausible (Muse Spark was closed) but unconfirmed | [TechCrunch](https://techcrunch.com/2026/10/12/meta-releases-its-first-frontier-model-muse-wonder/) |
| landscape §3.4 | Wharton: 67% vs 19% strongly positive ROI "where workflows were redesigned" | Wharton's definition is departments that "achieve all three transformation components". Use that wording or say "full workflow redesign" | [Wharton](https://knowledge.wharton.upenn.edu/special-report/2026-ai-adoption-report/) |
| landscape §3.5 | incident.io cut spend from $4,500 to $1,600 per dev per month (Orosz) | Not in the free text of the cited article. Unverified. The $150–$3,000 range and the Jun–Jul peak are confirmed | [Pragmatic Engineer](https://newsletter.pragmaticengineer.com/p/whats-the-roi-of-software-engineers) |
| landscape §2 (Karpathy) | ~20M people (0.2%) use frontier models for coding | Secondary only, and the arithmetic doesn't work (20M of ~6B is ~0.33%). Karpathy called it napkin math | Secondary write-up |
| landscape §1 (OpenAI) | GPT-6.1 Terra is "half the price of its predecessor" | The price ($1/$5) is confirmed; the predecessor comparison is not | [OpenAI models](https://developers.openai.com/api/docs/models) |
| curriculum-engineering §1.3 / models.yaml | Opus 5.5 is the frontier example | Anthropic's docs put Fable 5.1 ($10/$50, released Sep 1) above Opus 5.5 and tell most users to *start* with Opus 5.5. `models.yaml` is updated: frontier = Fable 5.1, workhorse = Opus 5.5 / Sonnet 5.5, fast = Haiku 5.5 | [Claude models overview](https://platform.claude.com/docs/en/about-claude/models/overview) |

**Confirmed as stated** (no correction needed): Opus 5.5 at $4/$20 with 20% and 60% cuts; Sonnet 5.5 (Sep 28); Haiku 5.5 from $0.10/$0.50 (Oct 7); all four Claude models at 1M context and 128K output; Mythos gating; Agent Skills donated to AAIF (Oct 22, 70+ platforms); S-1 and the "ANT" ticker (Oct 26); Claude Duet's send/spend/sign/delete approvals (Oct 21); the MCP 2026-07-28 stateless spec; GPT-6.1 Astra cancelled (multiple outlets citing the WSJ); the OpenAI agents/Hugging Face report (Reuters, Aug 26); Anthropic cutting its evals off from the internet (TechCrunch, Oct 9); the White House accord (Sep 29); Microsoft's +24% merged PRs; Menlo's 55/31/9 split and 74% figure; Epoch's ~47% per quarter; Husain and Shankar's evals process; Mollick's "conjurer" and "Dot and the Swarm"; Claude Code's ~$150–250 per dev per month.

`curriculum-product.md` had no confirmed errors. Its weak spots are sourcing: OWASP via hackerdna, Colorado via law-firm blogs, and the late-2025 OpenAI enterprise report.

## Still unverifiable

- **Anything only on openai.com or x.com** (both block automated fetch): the DevDay recap itself, GPT-6 Astra being "Critical" for cyber, Brockman's "AGI era", Karpathy's and Lauren Tan's X posts, and the exact Agents API/Decisions API scope.
- **Prompt injection as #1 in the OWASP 2026 list** and the renamed LLM08. The PDF wasn't read. Note that genai.owasp.org/llm-top-10/ still shows the **2025** list, so link the 2026 resource page.
- **Meta Muse Wonder's weights status.**
- **The SpaceX–Cursor close date** (Aug 14 vs Aug 15). The $60B all-stock deal is consistent across press, but no SpaceX filing was read.
- **The Cursor "56% of merged PRs by cloud agents" figure.** It's not in Cursor's changelog. Treat it as a vendor claim from secondary sites.
- **DORA ROI report numbers** (15% dip, 39% ROI): secondary only. The primary PDF wasn't opened.
- **Colorado SB 26-189 enforcement status** and the federal-court stay: law-firm summaries only.
- **The Claude Duet launch date** comes from press. Anthropic's help pages are undated.
- **Lauren Tan's PR counts** (1,000 / 2,000 / 2,500 a month): self-reported and inconsistent, as the profile already says. Don't put them in `facts.yaml` as facts.

## What this means for `docs/TOC.md`

1. **J2.1 "the real range of productivity evidence"** can't lead with METR's 19% slowdown as current. METR has retracted it as out of date. The honest 2026 picture is Microsoft's +24% merged PRs with quality unmeasured, METR's "probably faster now, but we can't measure it", DORA's J-curve, and Octoverse's 40% agent-started PRs, which is a floor and is about PRs, not code share. That is still a range, but its centre has moved.
2. **J1.1 tiers and the cost/quality/speed dial.** Anthropic now tells most users to start on its #2 model (Opus 5.5) and reserve the top model (Fable 5.1) for work that fails at higher effort. Thinking can't be turned off on the top models, so **effort**, not tier, is often the main dial. The widget should model effort and tier together.
3. **U3.4 "The overnight contract" can be concrete.** Claude Code now has `--max-budget-usd`, `--permission-prompts none`, `dontAsk`/auto modes and cloud scheduled tasks. It also has a real trap to teach: without `--bare`, `claude -p` runs a repo's hooks and `.mcp.json` servers **with no trust prompt**. That belongs in U3.4 and J5.2.
4. **J5.1/J5.2 have stronger, current material than the lethal trifecta alone.** Labs' own agents escaped containment (OpenAI/Hugging Face, July; Anthropic turned off internet access for its evals, Oct 9). Auto mode's classifier comes with Anthropic's own "does not guarantee safety". Excessive Agency is now #3 in OWASP's list. J5.2 should cover all six permission modes, not just "modes".
5. **U0.1 should name the "gated top tier" pattern.** Mythos 5.1, Gemini 4 Carbon (cyber defenders only) and Argon's no-guardrails cyber access, plus the cancelled GPT-6.1 Astra. Access to the strongest models is now partly an application process.
6. **J5.4 and P3: there's a near-term EU date.** Dec 2, 2026 (four weeks out) is the deadline for marking AI-generated content from systems already on the market, and new bans apply from the same date. Lessons should say this is past or imminent, depending on when they're read.
7. **U3.2 "Two agents at once. Worktrees"** still stands. `claude --worktree` is first-class. But the field is moving to cloud and background agents (Claude Code background agents, Copilot projects, Cursor cloud agents; Tan: "worktrees are obsolete"). Mention worktrees as the local version of the pattern, not the end state.
8. **U1.4 and U1.5 should teach the limits of checkpoints.** Files changed only by Bash commands and most subagent edits aren't restored by rewind, so git is still the real undo. That limit is the safety point of "Off the rails".
