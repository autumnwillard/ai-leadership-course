/**
 * "What would you do with each source?" (P1.3). These are real people and a real company, so every fact here is one
 * the lesson already sourced. Where the lesson has no answer to a question, the mark is "unsaid" and the text says so.
 */
export type QuestionId = "done" | "check" | "sell" | "age" | "wrong";
export type VerdictId = "follow" | "care" | "one";
export type Mark = "helps" | "careful" | "unsaid";
export type SourceId = "torres" | "husain" | "cagan" | "anthropic";
/** Text with [words](address) links in it. */
type Fact = { mark: Mark; text: string };
export type Source = {
  id: SourceId;
  name: string;
  who: string;
  facts: Record<QuestionId, Fact>;
  verdict: VerdictId;
  /** The question that settled it. */
  by: QuestionId;
  why: string;
  /** What to say to somebody who chose one of the other verdicts. */
  instead: Partial<Record<VerdictId, string>>;
};
export type Answer = { verdict: VerdictId; by: QuestionId };
export type Answers = Partial<Record<SourceId, Answer>>;

export const QUESTIONS: { id: QuestionId; ask: string }[] = [
  { id: "done", ask: "Have they done it themselves?" },
  { id: "check", ask: "Can you check it?" },
  { id: "sell", ask: "What do they sell?" },
  { id: "age", ask: "How old is it?" },
  { id: "wrong", ask: "Do they say what went wrong?" },
];

export const VERDICTS: { id: VerdictId; name: string; means: string }[] = [
  { id: "follow", name: "Follow them", means: "The team tries what they suggest." },
  { id: "care", name: "Read with care", means: "The team talks about it, but doesn't act on it yet." },
  { id: "one", name: "Use for one thing only", means: "The team relies on them for one subject, and looks elsewhere for the rest." },
];

const UNSAID = "This lesson doesn't say.";

export const SOURCES: Source[] = [
  {
    id: "torres",
    name: "Teresa Torres",
    who: "Teaches product teams how to learn from customers.",
    facts: {
      done: { mark: "helps", text: "Yes. Torres [built and tested an AI coach](https://www.producttalk.org/ai-evals/) that gives people feedback on their customer interviews." },
      check: { mark: "helps", text: "Yes. You can test your own AI the way Torres tested the coach." },
      sell: { mark: "careful", text: "Courses. Torres also [builds the AI for Vistaly](https://www.producttalk.org/vistaly/), a customer research tool." },
      age: { mark: "helps", text: "September 2026." },
      wrong: { mark: "helps", text: "Yes. The first test was too easy, because the interviews were Torres's own, “in exactly the format and style that the Coach expected”. So Torres tested it again on students' interviews." },
    },
    verdict: "follow",
    by: "wrong",
    why: "Torres found a mistake in their own test, said so and fixed it. That takes somebody who has done the work.",
    instead: {
      care: "It's sensible to be careful about the courses. But the team doesn't have to wait. Torres shows what went wrong and how to fix it, and you can try that without buying anything.",
      one: "That's close, because you'd only follow Torres on learning from customers. On that subject, though, the team can start trying the advice.",
    },
  },
  {
    id: "husain",
    name: "Hamel Husain and Shreya Shankar",
    who: "Teach people to test AI features.",
    facts: {
      done: { mark: "unsaid", text: `They both teach it. ${UNSAID.replace("say.", "say what they've built or studied themselves.")}` },
      check: { mark: "helps", text: "Yes. [Their guide](https://hamel.dev/blog/posts/evals-faq/) gives steps: read at least 30 examples of what your AI did, note what's wrong with each one, and only then ask an agent to help you find more." },
      sell: { mark: "careful", text: "A paid course. Husain also [works at OpenAI](https://hamel.dev/)." },
      age: { mark: "helps", text: "September 2026." },
      wrong: { mark: "unsaid", text: UNSAID },
    },
    verdict: "follow",
    by: "check",
    why: "You can try the steps on your own product this week, and see for yourself whether they help.",
    instead: {
      care: "The paid course is a reason to check their steps, and the way to check them is to try them. If the team only talks about the guide, you won't find out whether it works.",
      one: "That's close, because you'd only follow them on testing AI features. On that subject, though, the team can start trying the steps.",
    },
  },
  {
    id: "cagan",
    name: "Marty Cagan",
    who: "Writes about how product teams should work.",
    facts: {
      done: { mark: "unsaid", text: "The article is based on what Cagan has seen in the industry. This lesson doesn't say more about Cagan's own work." },
      check: { mark: "careful", text: "Not this month. [The article](https://www.svpg.com/ai-and-the-future-of-the-product-role/) says there's now less need for PMs whose teams are handed a list of features to build. It doesn't include a study." },
      sell: { mark: "careful", text: "Cagan's company sells coaching and training to product teams." },
      age: { mark: "helps", text: "November 2026." },
      wrong: { mark: "unsaid", text: UNSAID },
    },
    verdict: "care",
    by: "check",
    why: "It's one person's opinion about where the job is going. It may turn out to be right, but the team has no way to test it yet.",
    instead: {
      follow: "Cagan may be right. But it's one person's opinion about where the job is going, and the team would be reorganizing itself around something it can't test yet.",
      one: "The question Cagan raises is a good one to talk about. But this article is a view of the future, so the team can't rely on it yet, even for one subject.",
    },
  },
  {
    id: "anthropic",
    name: "Anthropic",
    who: "Makes Claude, and wrote about how much work agents get done.",
    facts: {
      done: { mark: "helps", text: "For its own products, yes. Nobody knows better how they work." },
      check: { mark: "unsaid", text: "This lesson doesn't say what the article is based on." },
      sell: { mark: "careful", text: "AI agents, which is also what the article is about." },
      age: { mark: "helps", text: "December 2026." },
      wrong: { mark: "helps", text: "Partly. It says that counting messages and new code “[almost certainly overstates how much more productive agents are](https://www.anthropic.com/institute/scaling-agents)”. That makes its own product look less impressive." },
    },
    verdict: "one",
    by: "done",
    why: "It makes these products, so rely on it for how they work. For how much agents would help your team, look for somebody who has measured it and isn't selling them.",
    instead: {
      follow: "Then you'd also be relying on the seller to tell you how much its product will help your team.",
      care: "That's right for how much agents would help your team. But when you need to know how Claude works, the team can go straight to Anthropic.",
    },
  },
];

const verdictName = (id: VerdictId) => VERDICTS.find((v) => v.id === id)!.name.toLowerCase();

/** How the reader's answer compares with the lesson's. */
export function compare(s: Source, a: Answer) {
  const same = a.verdict === s.verdict;
  return {
    same,
    head: same ? `You and this lesson agree: ${verdictName(s.verdict)}` : `You said ${verdictName(a.verdict)}. This lesson says ${verdictName(s.verdict)}`,
    text: same ? s.why : s.instead[a.verdict]!,
  };
}

/** The next source without an answer, going round from this one. */
export function nextOpen(at: number, answers: Answers) {
  for (let i = 1; i <= SOURCES.length; i++) {
    const n = (at + i) % SOURCES.length;
    if (!answers[SOURCES[n].id]) return n;
  }
  return null;
}

export const agreed = (answers: Answers) => SOURCES.filter((s) => answers[s.id]?.verdict === s.verdict).length;

/** Splits "a [b](c) d" into text and links. */
export const pieces = (text: string) =>
  text.split(/(\[[^\]]+\]\([^)]+\))/).filter(Boolean).map((t) => {
    const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(t);
    return m ? { text: m[1], href: m[2] } : { text: t };
  });
