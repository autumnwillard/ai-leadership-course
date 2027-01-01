# How lessons should feel

Read this before writing or rebuilding a lesson. For the writing, the models are U0.2, U1.1 and P1.1. For the toys, they're U1.5, U3.1 and L1.2.

## What belongs in the course

This is for people who use AI and lead teams that do. It isn't corporate training.

- **If a lesson needs a note about asking a lawyer, or another expert, its topic is too far from the course.** Cut it, or keep the one part a reader can use without that note.
- **Risk means what goes wrong with agents:** too much access, hidden instructions, setups that nobody checked, confident wrong answers, and work that nobody understands. It doesn't mean compliance, incident reports or policies.
- **Lead is for thinking and planning at a larger scale:** where AI should change how work gets done, in what order, and what a team needs for that. It isn't for meeting formats or announcements.

## The shape

1. **Say what we're doing, then do it.** Open with what the reader will do or learn and why it's useful, in a sentence or two. Then get to something they can touch. The explanation comes after, and refers back to what just happened.
2. **Keep the gaps short.** Aim for 100–300 words between things to do. A still figure or an exercise on paper doesn't count as something to do, and neither does a lab, because many readers skip labs.
   - **Early:** the reader has something to play with in the first 300 words or so.
   - **Later:** the second half has something to do as well, and it isn't another quiz question. It can be small, like a switch that changes a figure.
   - **Different from its neighbors:** check which toys the lessons on either side use. We already have plenty where you sort things into groups and press run.
   - **Answers stay hidden:** if you ask the reader to work something out, don't put your answer in plain view under the question.
   - **Writing:** when the skill is writing something (a plan, a reply to a boss), use `<WriteThenCompare id="p1-4.write-no" prompt="…" checklist={["…"]}>`, with your model answer in Markdown between the tags. It stays hidden until the reader compares or chooses to skip. Keep the checklist to three to five things you could tick for any good answer, whatever its wording. What they write is saved on their computer as they type, and listed on the Your answers page with the prompt, so write a prompt that still makes sense there. Give each exercise its own `id` (the lesson's code, then `.write-` and a word or two) and never change it afterwards, because their answer is saved under it. Keep `id` and `prompt` as plain quoted text, before `checklist`.
3. **Give it a goal.** "Can you ship 30 by 5 pm?" beats "Move the sliders." The learner should only be able to win by using the idea.
4. **Vary it.** One lesson can be a single big toy, another a mystery, another a story with choices. Don't give every lesson a predict, a table, three checks and a takeaway box.
5. **Keep only the checks that earn their place.** Two is plenty after a good toy. Cut any check the toy already covers.
6. **Show it.** Every lesson has at least one figure that carries an idea. See [VISUALS.md](VISUALS.md). If a paragraph describes steps in order, a comparison on several points, parts of a whole or something the reader would see on a screen, draw it and cut the text it replaces. Leave stories and arguments as prose.

## Goals

Decide what the reader will be able to do before you write anything. Each lesson has one to three goals in `module.yaml`. They're shown at the top of the lesson and again at the end, where each one links back to the step that practices it.

- **A goal is something you could watch someone do.** "Find a quote the agent made up by searching for it in the original file", not "Understand hallucination". Finish the sentence "After this lesson you can…".
- **Use words a reader knows before the lesson.** They read this first, so no terms the lesson hasn't taught yet.
- **They do each one in the lesson.** `practice` names the step where that happens, in a toy, a lab or a question about a new case. Reading about it doesn't count. If there's no such step, add one or drop the goal.
- **The checks test the goals,** on a different example from the one in the text.
- **If a section doesn't help with any goal, cut it.**

```yaml
goals:
  - text: "Choose whether to interrupt an agent, rewind it or start over, from what it has just done."
    practice: "When \"all checks pass\" isn't good news"   # that step's first ## heading, word for word
```

## Sources

Anything that comes from outside the course gets a link to the page we got it from: facts, numbers, dates, quotes, what a person or company did, how a product behaves, and methods that belong to somebody.

- **Open the page and check it says that.** Use the original where you can: the vendor's docs, the paper, the person's own post. Then add it to `content/data/facts.yaml` with the date you checked it.
- **Link the words that make the claim,** in the text where the claim is.
- **List it in the lesson's `sources`** in `module.yaml`, with what it backs up. That becomes "Where this comes from" at the end of the lesson.
- **Our own advice and made-up examples need no source.** Don't dress up our judgment with a loosely related study.

```yaml
sources:
  - fact: willison-lethal-trifecta      # id in facts.yaml
    for: "The three things that let private data get out"
```

`lib/lesson-sources.test.ts` fails if a lesson links to a page that isn't in its list.

## Toys

- **Everyone gets to practice.** If a goal can only be reached in a lab, add a toy that practices the main part of it, with a different example. Plenty of readers skip labs.
- **Change something, see something.** The response is immediate and visible, and the reader can replay it as often as they like.
- **Simple shapes over illustration.** Squares, cards and piles.
- **The logic lives in a small model file with tests** (`components/toys/*-model.ts`). Test that the puzzle can be won, and only the way you mean.
- **Say when numbers are invented**, in one short line.
- **Everyone can use it.** Keyboard, touch, a 390px screen, motion off, and never colour alone.

## Labs that also work in a chatbot

Many readers can't install anything at work, so give a lab a chat version when its point survives without a terminal. Put `<InChat files={["context.md", "sources/tickets.csv"]}>` last inside the `<AgentLab>`, and set `where: either`, a `whereWhy` that covers both, and `chat: true` in `module.yaml`. U1.1, U1.2, U1.4, U2.4 and P5.4 are good examples.

- **Any chatbot.** Don't count on attachments, web search, a paid plan or running code. Every step has to work by pasting.
- **List only the files it needs**, by their path in the lab's folder. The page shows them to read, copy or download, and nothing else in `labs/` reaches the browser. Use `later={["draft.md"]}` for a file that belongs to a later step. Keep the total under about four pages, and if there's more, choose the part that carries the point and say so.
- **Write its own steps.** A chatbot can't open a folder, run a script or show its steps, so ask what it had in front of it, what it guessed, what only you could tell it, and how you check it. Put today's date in the prompt if the story has one.
- **The reader does the checking.** "I've checked it" from a chatbot shows nothing. Ask for work they can follow, like a sum written out, or have them search the original.
- **Say in a sentence what the terminal version adds.**
- **Run every prompt with the files pasted in**, several times on two tiers, before you keep it.

Everything outside `<InChat>` belongs to the terminal version. Text that both kinds of reader need, like what was wrong with a draft, goes in the lesson after the lab.

## Labs for people with a different agent

Every lab says in `module.yaml` which agents it works in, and the card and `/labs` show it:

- **`agent: any`:** every step works in any agent that opens files and runs commands. Write "your agent" and "start a new conversation in the same folder", and give the Claude Code command as the example. The card adds a setup that copies the folder and saves `CLAUDE.md` as `AGENTS.md`. Try the prompts in a copy with only `AGENTS.md`, and no `.claude/`.
- **`agent: claude`:** the lab is about something Claude Code loads or does, such as skills or hooks. It works in a terminal or in Claude's desktop app.
- **`agent: cli`:** it only works in Claude Code in a terminal, for example because a script runs `claude -p`.

The last two need `elsewhere`, a sentence or two after "If you use a different agent:" on what carries over. Check product details in the maker's own docs. Don't say that a lab works in another product unless somebody ran it there. The names for things in other agents are in `lib/other-agents.ts`.

## Analogies

- **One per hard idea**, and stick with it. Start from something everyone knows.
- **One picture at a time.** Don't stack a second image on the first. Test each part: would this make sense said about the real thing? You'd leave notes for a forgetful colleague. You wouldn't clear their desk.
- **Use it the way people talk.** If it breaks somewhere that matters, say so in passing: "Of course, unlike a new hire, it won't pick things up as it goes." One clause or one sentence. No "limits of this analogy" section.
- **Be careful with human ones.** They can make people trust an agent more than they should.

| Idea | We say |
|---|---|
| Briefing an agent | A brilliant new hire who doesn't know how you work |
| Every session starts fresh | The new hire forgets most of what you said yesterday, so you leave them notes |
| Context window | How much they can hold in their head at once |
| `CLAUDE.md`, skill, hook | A note they read every morning, a how-to they look up, a locked door |
| Giving it more freedom | Teaching someone to drive |
| Uneven ability | No analogy. Ask "did it have what it needed to answer?" |
| Made-up answers | A blurry copy (once, in J1) |

Skip "AI is an intern" and "AI is autocomplete". The first undersells it, and the second doesn't help anyone predict what an agent will do.

## The voice

Write like a patient teacher sitting next to the reader, working through it with them. They're smart, and this is new to them. Read every paragraph out loud. If you wouldn't say it to someone at your desk, rewrite it.

The usual problem in our drafts is **squeezing**: a sentence gets shortened until the step that made it make sense is gone. A longer, plainer paragraph is better than a short one that needs a second read.

- **Set up an example completely.** Before you ask the reader to care or decide, they need to know: who am I, what is my job here, what happened (with a specific example), what goes wrong if nobody fixes it, and what exactly am I being asked? "The team has been busy" fails, because it doesn't say with what, or why that matters. Then use the example again later, so the lesson answers the question it opened with.
- **Do it, then name it.** Describe the thing first and give the term after. "Work piles up waiting for somebody to check it. That's called a review bottleneck."
- **Join the ideas up.** Use "so", "because", "but" and "that's why". Two short sentences side by side leave the reader to guess how they connect.
- **Give an example for every general point,** right next to it.
- **Say who does what.** "Somebody has to read every draft", not "review attention is scarce".
- **Use numbers with their meaning.** Say what was counted in everyday words, then what it does and doesn't tell you.
- **Tell them when something is fine.** If a step looks scary or an odd result is normal, say so.
- **Say what a thing is before you use it.** That goes for people, files, numbers and product names. Assume the reader opened this lesson on its own.
- **Titles and headings say what you'll get.** "Watch an agent work", not "The agent loop, felt".

Cut these when you see them:

| Habit | Example | Instead |
|---|---|---|
| The clever closing line | "The team has been busy. The pull request list proves it." | Say what the team made, what it was meant to change, and that it didn't |
| An idea dressed as an object | "Those are where a definition earns its keep" | "That's when it helps to have agreed what 'good' means" |
| Teasing before the point | "Here's the awkward part." | Say the point |
| A slogan for an explanation | "Context is the whole game" | "It only knows what it has seen" |
| A picture that needs explaining | "What it can do is like a jagged wall you can't see" | Show four real requests and which ones to check |

Based on what the course owner likes in Bring Your Own Laptop (say what you're making, make it together, name it on the way) and on Julia Evans, [Patterns in confusing explanations](https://jvns.ca/blog/confusing-explanations/).

## Larkspur

Larkspur is the made-up scheduling company, introduced in U0.3. Keep it thin.

- The **problem** builds over time (the Outlook sync bug). The characters don't need backstories.
- **Every detail affects a decision.** If it's only there for colour, cut it.
- **Every lesson makes sense alone.** Say who someone is the first time they appear: "Gwen, the VP of Product".
- **Use the main six:** Priya (product manager), Marcus (engineering manager), Dana (designer), Gwen (VP of Product), Jordan (Sales), Sam (Support).
- **Take its numbers, prices, dates and people from** [`content/data/larkspur.yaml`](../content/data/larkspur.yaml), and add new ones there. `lib/larkspur.test.ts` checks the ones that could drift.

## Why

- People learn more by doing, even when it feels like less: [Deslauriers et al., 2019](https://pubmed.ncbi.nlm.nih.gov/31484770/).
- In learning games, no story or a light setting beat a moderately evolving story: [Clark et al., 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4748544/). Those were student games, so treat it as a caution.
- Interesting but irrelevant details get in the way: [Sundararajan and Adesope, 2020](https://news.wsu.edu/2020/03/19/seductive-details-inhibit-learning/).
- Good analogies start from something familiar and say what matches: [Gray and Holyoak, 2021](https://par.nsf.gov/servlets/purl/10330103).

Judge a lesson by what someone can do afterward, as well as whether they enjoyed it.
