/** "Check five quotes" (U2.4). Three short interviews you can only read by searching, and a summary with five quotes in it. */
export type Mark = "exact" | "changed" | "missing";
export type Pair = { q: string; a: string };
export type Interview = { who: string; pairs: Pair[] };

export const INTERVIEWS: Interview[] = [
  {
    who: "Dana",
    pairs: [
      { q: "When do you usually come in?", a: "Tuesday evenings, after work. It's the only quiet time I get." },
      { q: "What do you do while you're here?", a: "Mostly I print things. My printer at home died in March." },
      { q: "What would you think of opening on Sundays?", a: "I don't think Sunday opening would help me. That's my day with my family." },
      { q: "What would you change?", a: "The closing time. Even one more hour in the evening would help." },
    ],
  },
  {
    who: "Luis",
    pairs: [
      { q: "How often are you here?", a: "We come every week. My kids pick out five books each." },
      { q: "What about Sundays?", a: "Maybe once in a while. We're usually at my mother's." },
      { q: "What do your kids like best?", a: "The beanbags. Then the books about sharks." },
      { q: "We're planning a book sale. Which day should it be?", a: "Sunday would be perfect. Most people are off work." },
    ],
  },
  {
    who: "Pat",
    pairs: [
      { q: "What brings you here?", a: "The newspapers, and the tax forms in spring." },
      { q: "Why here and not a café?", a: "It's warm, it's quiet, and nobody tries to sell me anything." },
      { q: "Does anything annoy you?", a: "Somebody left the back window open all night once. The atlases got wet." },
      { q: "Would you come on a Sunday?", a: "I doubt it. I have the whole week free." },
    ],
  },
];

export type Quote = {
  who: string;
  text: string;
  truth: Mark;
  /** Parts to tap and search for. */
  chips: string[];
  /** Where the words come from, as "interview.pair". */
  from: string[];
  /** What happens at the meeting if you give it the wrong mark. */
  wrong: Partial<Record<Mark, string>>;
  /** How it reads in the finished summary. */
  after: { text?: string; note: string };
};

export const QUOTES: Quote[] = [
  {
    who: "Pat",
    text: "It's warm, it's quiet, and nobody tries to sell me anything.",
    truth: "exact",
    chips: ["nobody tries", "sell me anything", "quiet"],
    from: ["2.1"],
    wrong: {
      changed: "You told Yara this one had been changed, so Yara left it out. Those were Pat's exact words, and they were the best thing anybody said about the library.",
      missing: "You told Yara nobody said this, so Yara left it out. Those were Pat's exact words, and they were the best thing anybody said about the library.",
    },
    after: { text: "It's warm, it's quiet, and nobody tries to sell me anything.", note: "Word for word" },
  },
  {
    who: "Dana",
    text: "I think Sunday opening would help me.",
    truth: "changed",
    chips: ["I think Sunday", "Sunday opening", "would help me"],
    from: ["0.2"],
    wrong: {
      exact: "Yara reads it out, and Dana stands up. “I said I don't think it would help me.” The summary had dropped the word “don't”.",
      missing: "Yara leaves it out and tells the council that Dana said nothing about Sundays. But Dana did: “I don't think Sunday opening would help me.” The council needed to hear that.",
    },
    after: { text: "I don't think Sunday opening would help me.", note: "Put back to what Dana said" },
  },
  {
    who: "Dana",
    text: "Even one more hour in the evening would help.",
    truth: "exact",
    chips: ["one more hour", "in the evening", "would help"],
    from: ["0.3"],
    wrong: {
      changed: "You told Yara this one had been changed, so Yara left it out. Those were Dana's exact words, and the council never hears that Dana wants a later closing time.",
      missing: "You told Yara nobody said this, so Yara left it out. Those were Dana's exact words, and the council never hears that Dana wants a later closing time.",
    },
    after: { text: "Even one more hour in the evening would help.", note: "Word for word" },
  },
  {
    who: "Luis",
    text: "We come every week. Sunday would be perfect.",
    truth: "changed",
    chips: ["come every week", "would be perfect", "Sunday"],
    from: ["1.0", "1.3"],
    wrong: {
      exact: "Yara reads it out, and Luis looks puzzled. “Sunday would be perfect for the book sale. I wasn't talking about opening hours.” The summary had joined two separate answers together.",
      missing: "You told Yara that Luis never said this. Luis did say both halves, in answer to two different questions. Now Yara can't use the half that was fine, about coming every week.",
    },
    after: { text: "We come every week.", note: "The other half was about a book sale" },
  },
  {
    who: "Pat",
    text: "I'd happily pay more tax to have it open all weekend.",
    truth: "missing",
    chips: ["happily pay", "tax", "open all"],
    from: [],
    wrong: {
      exact: "Yara reads it out, and Pat stands up. “I never said that.” Now the council doubts the other quotes too.",
      changed: "Yara asks you what Pat really said about paying more tax. There's no such line for you to show, because Pat only mentioned picking up tax forms.",
    },
    after: { note: "Taken out, because Pat never said it" },
  },
];

const words = (s: string): string[] => s.toLowerCase().replace(/’/g, "'").match(/[\p{L}\d']+/gu) ?? [];

/** Finds the words next to each other and in order, whatever the capitals and punctuation. */
export function finder(query: string) {
  const w = words(query).map((x) => x.replace(/^'+|'+$/g, "")).filter(Boolean);
  if (w.join("").length < 2) return null;
  return new RegExp(`(?<![\\p{L}\\d'’])(${w.join("[^\\p{L}\\d]+").replace(/'/g, "['’]")})`, "iu");
}

/** More matches than this and the word is too common to be any use. */
export const TOO_MANY = 5;

export function search(query: string) {
  const re = finder(query);
  const hits = re ? INTERVIEWS.flatMap((f, i) => f.pairs.flatMap((p, j) => (re.test(p.q) || re.test(p.a) ? [`${i}.${j}`] : []))) : [];
  return { hits, tooMany: hits.length > TOO_MANY };
}

const COMMON = new Set(["the", "and", "that", "it's", "have", "more", "all", "would"]);
/** A search for a few words from this quote, rather than the whole of it. */
function isPartOf(quote: Quote, query: string) {
  const w = words(query);
  const of = words(quote.text);
  return w.length <= 4 && w.length < of.length && w.some((x) => x.length > 2 && !COMMON.has(x) && of.includes(x));
}

/** What goes wrong at the meeting with this mark and these searches, or null if nothing does. */
export function problem(quote: Quote, mark: Mark, queries: string[]): string | null {
  if (mark !== quote.truth) return quote.wrong[mark]!;
  if (mark === "missing") {
    const tried = new Set(queries.filter((q) => isPartOf(quote, q)).map((q) => words(q).join(" "))).size;
    if (tried >= 2) return null;
    return tried
      ? "Yara asks if you're sure nobody said this. You only searched for one part of it, and that part could be the bit that was changed. Try at least two."
      : "Yara asks if you're sure nobody said this. You haven't searched for any part of it, and one changed word is enough to hide a whole quote.";
  }
  const seen = new Set(queries.flatMap((q) => (search(q).tooMany ? [] : search(q).hits)));
  const found = quote.from.filter((id) => seen.has(id)).length;
  if (found === quote.from.length) return null;
  return found
    ? "Yara asks where both halves of this come from. You've only found one of them."
    : "Yara asks you to show where this is in the interviews. You marked it without finding the line.";
}

export type Marks = Partial<Record<number, Mark>>;
export const problems = (marks: Marks, queries: string[]) =>
  QUOTES.flatMap((q, i) => {
    const mark = marks[i];
    const why = mark && problem(q, mark, queries);
    return why ? [{ i, why }] : [];
  });
