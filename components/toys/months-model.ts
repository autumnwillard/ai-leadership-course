/** U0.2: write a plan in April 2026, then see which lines last until January. */

export type LineId = "model" | "budget" | "access" | "review" | "rules";
export type Plan = Record<LineId, string>;
type Option = { id: string; text: string; days: number };
export type Line = { id: LineId; name: string; ask: string; about: string; options: Option[] };

/** How many days of preparation the team can spare before January. */
export const DAYS = 12;

export const LINES: Line[] = [
  {
    id: "model",
    name: "Model",
    ask: "Which AI should write the replies?",
    about: "The model is the part that reads an email and writes an answer. You pay an AI company, often called a lab, to use one of theirs.",
    options: [
      { id: "scores", text: "The one with the highest published test scores", days: 0 },
      { id: "trained", text: "One that a lab trains on our old emails, so it knows our shops", days: 5 },
      { id: "test", text: "Whichever does best on 10 real emails, which we keep and use again", days: 2 },
    ],
  },
  {
    id: "budget",
    name: "Budget",
    ask: "What will it cost each month?",
    about: "You pay for every email the assistant reads and every reply it writes.",
    options: [
      { id: "dated", text: "Today's price. We check it monthly and set a spending limit", days: 1 },
      { id: "lock", text: "A one-year deal at today's price, so it can't go up", days: 0 },
      { id: "chase", text: "The lowest price around. We switch labs when someone is cheaper", days: 3 },
    ],
  },
  {
    id: "access",
    name: "Access",
    ask: "How will you make sure you can use a model in January?",
    about: "You'll need an account with a lab, unless you run a model yourselves.",
    options: [
      { id: "one", text: "An account with one lab, paid for and approved by IT now", days: 1 },
      { id: "own", text: "A model on our own computers, so nobody can take it away", days: 6 },
      { id: "two", text: "Accounts with two labs, and a test email answered by each", days: 2 },
    ],
  },
  {
    id: "review",
    name: "Review",
    ask: "Who checks the code that AI agents write?",
    about: "Your engineers will use agents to help them build the assistant.",
    options: [
      { id: "same", text: "An engineer reads every change, the way they do now", days: 0 },
      { id: "tests", text: "Automatic tests go first, and engineers set hours aside to read the changes", days: 3 },
      { id: "agent", text: "A second agent checks it all, so engineers can keep building", days: 1 },
    ],
  },
  {
    id: "rules",
    name: "Rules",
    ask: "When do you look up the EU's rules on AI?",
    about: "Some of your shops are in the EU, which has a law about AI. It says what companies have to do, and from when.",
    options: [
      { id: "settled", text: "Now. We read all of them, so it's settled before anyone builds", days: 3 },
      { id: "again", text: "A quick look now, and another in December before anyone builds", days: 2 },
      { id: "later", text: "When there's a working version to compare with them", days: 0 },
    ],
  },
];

/** What an event does to a line, for each option it says something about. */
type Hit = { line: LineId; breaks: Record<string, string>; holds: Record<string, string> };
/** `[words](fact id)` in `text` is a link to that fact's source. */
export type Happening = { date: string; title: string; text: string; hits: Hit[] };

export const SOURCES: Record<string, string> = {
  "fable-5-suspension": "https://simonw.substack.com/p/2026-in-llms-so-far",
  "eu-omnibus-in-force": "https://artificialintelligenceact.eu/ai-act-explorer/digital-omnibus/",
  "eu-gpai-and-transparency": "https://artificialintelligenceact.eu/article/113/",
  "eu-ai-content-marking-deadline": "https://artificialintelligenceact.eu/ai-act-explorer/digital-omnibus/",
  "opus-5-5-launch": "https://www.anthropic.com/news/claude-opus-5-5",
  "gpt-6-sol-luna-price-war": "https://simonw.substack.com/p/2026-in-llms-so-far",
  "gemini-4-argon": "https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-argon/",
  "together-agent-credential-leak": "https://www.together.ai/blog/security-event-prompt-leakage-for-requests-in-june-and-july-of-2026",
  "openai-fine-tuning-shutdown": "https://developers.openai.com/api/docs/deprecations",
  "agents-prs-vs-issues-2026": "https://fion.ac/jellyfish.pdf",
};

export const EVENTS: Happening[] = [
  {
    date: "2026-06-12",
    title: "A top model is taken away for nearly three weeks",
    text: "Anthropic launched it on June 9. Three days later it was [suspended after a US government order](fable-5-suspension), and it came back on July 1.",
    hits: [
      {
        line: "access",
        breaks: { one: "If this happened to the lab you use, you'd have no other model to switch to. Shoppers would wait weeks for a reply." },
        holds: { two: "If this happened to one of your labs, you'd switch to the other.", own: "Your model is on your own computers, so a lab can't take it away." },
      },
    ],
  },
  {
    date: "2026-07-27",
    title: "The EU changes its AI law",
    text: "The [changes took effect on July 27](eu-omnibus-in-force), so notes from before then may be out of date.",
    hits: [
      {
        line: "rules",
        breaks: { settled: "Your notes are from April. The plan calls them settled, so nobody looks again." },
        holds: { again: "You're looking again in December, so you'll see what changed.", later: "You haven't looked anything up yet, so you have no old notes to correct." },
      },
    ],
  },
  {
    date: "2026-08-02",
    title: "EU rules about being open that AI is involved begin",
    text: "The [rules apply from August 2](eu-gpai-and-transparency). New AI products have to mark the content they make as made by AI, and [ones already on sale have until December 2](eu-ai-content-marking-deadline).",
    hits: [
      {
        line: "rules",
        breaks: { later: "Nobody looks up the rules until the assistant works. If its replies need marking, your engineers have to go back and change what they built." },
        holds: { again: "You read about this before anyone builds, so you can plan for marking the replies." },
      },
    ],
  },
  {
    date: "2026-09-22",
    title: "Two labs release cheaper models on the same day",
    text: "Anthropic's [costs 20% less than its last version](opus-5-5-launch). OpenAI's two [reportedly cost half as much](gpt-6-sol-luna-price-war) as its earlier one. Anthropic also says the gap between two models' test scores has become a less reliable guide to how they differ in real use.",
    hits: [
      {
        line: "model",
        breaks: { scores: "The model you picked in April has new rivals, and their scores can't tell you which one is best at answering your shoppers. You have to choose all over again." },
        holds: { test: "You give the new models the same 10 emails and see if one does better.", trained: "You chose yours for your own emails, so new scores don't change much." },
      },
      {
        line: "budget",
        breaks: { lock: "Prices fall, but you've agreed to pay April's price until next spring." },
        holds: { dated: "Your monthly check finds the lower prices, and you update the budget.", chase: "You move to one of the new models and pay less." },
      },
    ],
  },
  {
    date: "2026-10-13",
    title: "Google launches a model at a temporary low price",
    text: "The price is [set to double after November 30](gemini-4-argon).",
    hits: [
      {
        line: "budget",
        breaks: { chase: "It's cheap, so you switch. Your team has only just moved everything over when the price is due to double." },
        holds: { dated: "You write down when the offer ends, so December's price won't surprise you." },
      },
    ],
  },
  {
    date: "2026-11-21",
    title: "A company says its coding agent gave away a secret key",
    text: "The agent put the key in code that anyone could see. An outsider [used it to download samples](together-agent-credential-leak) of what customers had sent to Together AI, which runs AI models for other companies.",
    hits: [
      {
        line: "review",
        breaks: { agent: "If your second agent misses a mistake like this, no person will have looked at the change." },
        holds: { tests: "An engineer still reads the change after the tests, so a person has a chance to spot the key.", same: "An engineer reads every change, so a person has a chance to spot the key." },
      },
    ],
  },
  {
    date: "2026-12-15",
    title: "OpenAI closes its self-serve service for training models",
    text: "Customers used it to train OpenAI's models on their own examples. The models they trained [work only until OpenAI retires](openai-fine-tuning-shutdown) the model they were built on.",
    hits: [
      {
        line: "model",
        breaks: { trained: "If you'd had yours trained there, it would stop working one day, and you couldn't go back to OpenAI's service for a new one." },
        holds: { test: "You didn't have a model specially trained, so you can move to any that does well on your 10 emails." },
      },
    ],
  },
  {
    date: "2026-12-16",
    title: "A study finds that code waits longer for review at companies using agents",
    text: "At companies that took up agents, each worker [proposed 35.7% more code changes](agents-prs-vs-issues-2026), and changes took 56.1% longer to get through review. Other researchers haven't formally reviewed the study yet.",
    hits: [
      {
        line: "review",
        breaks: { same: "If your team is like these, there will be more to read, and you haven't set aside any time for it. Finished work will sit and wait." },
        holds: { tests: "You've set time aside for reading, and the tests catch simple mistakes first." },
      },
    ],
  },
];

export type Effect = { line: LineId; broke: boolean; text: string };

/** What each event does to this plan. A line that has already broken takes no more hits. */
export function play(plan: Plan): Effect[][] {
  const broken = new Set<LineId>();
  return EVENTS.map((e) =>
    e.hits.flatMap((h): Effect[] => {
      if (broken.has(h.line)) return [];
      const choice = plan[h.line];
      const broke = choice in h.breaks;
      if (broke) broken.add(h.line);
      return [{ line: h.line, broke, text: broke ? h.breaks[choice] : h.holds[choice] }];
    }),
  );
}

/** When and why each broken line broke, looking only at the first `shown` events. */
export function breaks(plan: Plan, shown = EVENTS.length) {
  const out: Partial<Record<LineId, { date: string; text: string }>> = {};
  play(plan).slice(0, shown).forEach((fx, i) => fx.forEach((f) => { if (f.broke) out[f.line] = { date: EVENTS[i].date, text: f.text }; }));
  return out;
}

export const optionOf = (line: Line, id?: string) => line.options.find((o) => o.id === id);
export const daysFor = (plan: Partial<Plan>) => LINES.reduce((n, l) => n + (optionOf(l, plan[l.id])?.days ?? 0), 0);
export const wins = (plan: Plan) => !Object.keys(breaks(plan)).length && daysFor(plan) <= DAYS;

/** January, as a number of events shown: all of them, and one more. */
export const JANUARY = EVENTS.length + 1;

/** Let time run until something breaks, or until January. */
export function runOn(plan: Plan, shown: number) {
  const next = play(plan).findIndex((fx, i) => i >= shown && fx.some((f) => f.broke));
  return next < 0 ? JANUARY : next + 1;
}

const NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const say = (date: string) => `${NAMES[+date.slice(5, 7) - 1]} ${+date.slice(8)}`;
export const dayCount = (n: number) => (n === 0 ? "No time" : n === 1 ? "1 day" : `${n} days`);
