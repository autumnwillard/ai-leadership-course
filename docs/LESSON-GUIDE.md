# How lessons should feel

Read this before writing or rebuilding a lesson. The models are U1.3, U3.1 and L1.2.

## The shape

1. **Play first.** Open with a few lines of situation, then something to touch. The explanation comes after, and refers back to what just happened.
2. **Keep the gaps short.** Aim for 100–300 words between things to do.
3. **Give it a goal.** "Can you ship 30 by 5 pm?" beats "Move the sliders." The learner should only be able to win by using the idea.
4. **Vary it.** One lesson can be a single big toy, another a mystery, another a story with choices. Don't give every lesson a predict, a table, three checks and a takeaway box.
5. **Keep only the checks that earn their place.** Two is plenty after a good toy. Cut any check the toy already covers.
6. **Show it.** Every lesson has at least one figure that carries an idea. See [VISUALS.md](VISUALS.md).

## Toys

- **Change something, see something.** The response is immediate and visible, and the reader can replay it as often as they like.
- **Simple shapes over illustration.** Squares, cards and piles.
- **The logic lives in a small model file with tests** (`components/toys/*-model.ts`). Test that the puzzle can be won, and only the way you mean.
- **Say when numbers are invented**, in one short line.
- **Everyone can use it.** Keyboard, touch, a 390px screen, motion off, and never colour alone.

## Analogies

- **One per hard idea**, and stick with it. Start from something everyone knows.
- **One picture at a time.** Don't stack a second image on the first. Test each part: would this make sense said about the real thing? You'd leave notes for a forgetful colleague. You wouldn't clear their desk.
- **Use it the way people talk.** If it breaks somewhere that matters, say so in passing: "Of course, unlike a new hire, it won't pick things up as it goes." One clause or one sentence. No "limits of this analogy" section.
- **Be careful with human ones.** They can make people trust an agent more than they should.

| Idea | We say |
|---|---|
| Briefing an agent | A brilliant new hire who doesn't know how you work |
| Every session starts fresh | The new hire forgets everything overnight |
| Context window | How much they can hold in their head at once |
| `CLAUDE.md`, skill, hook | A note they read every morning, a how-to they look up, a locked door |
| Giving it more freedom | Teaching someone to drive |
| Uneven ability | A jagged wall you can't see |
| Made-up answers | A blurry copy (once, in J1) |

Skip "AI is an intern" and "AI is autocomplete". The first undersells it, and the second doesn't help anyone predict what an agent will do.

## Clarity

Assume the reader opened this lesson on its own, a week after the last one.

- **Say what a thing is before you use it.** That goes for people, files, documents, numbers and product names.
- **No pointing at things the reader can't see.** "The digest", "that rule" and "the check from before" need a few words of context.
- **Say what's going on before asking for a decision.** Who are you, what are you looking at, and why does it matter?
- **Prefer the plain sentence to the clever one.** If a line needs a second read, rewrite it.
- **Explain jargon in passing** the first time: "a pull request (a proposed change to the code)".

## Larkspur

Larkspur is the made-up scheduling company, introduced in U0.4. Keep it thin.

- The **problem** builds over time (the Outlook sync bug). The characters don't need backstories.
- **Every detail affects a decision.** If it's only there for colour, cut it.
- **Every lesson makes sense alone.** Say who someone is the first time they appear: "Gwen, the VP of Product".
- **Use the main five:** Priya (product manager), Marcus (engineering manager), Gwen (VP of Product), Jordan (Sales), Sam (Support).

## Why

- People learn more by doing, even when it feels like less: [Deslauriers et al., 2019](https://pubmed.ncbi.nlm.nih.gov/31484770/).
- In learning games, no story or a light setting beat a moderately evolving story: [Clark et al., 2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC4748544/). Those were student games, so treat it as a caution.
- Interesting but irrelevant details get in the way: [Sundararajan and Adesope, 2020](https://news.wsu.edu/2020/03/19/seductive-details-inhibit-learning/).
- Good analogies start from something familiar and say what matches: [Gray and Holyoak, 2021](https://par.nsf.gov/servlets/purl/10330103).

Judge a lesson by what someone can do afterward, as well as whether they enjoyed it.
