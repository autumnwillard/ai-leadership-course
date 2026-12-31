/** "Beat the check" (P5.2). Write a bad answer that passes, then change the check. Every result is worked out from the sentences. */
export type Piece = { text: string; warm?: true };
export const OPENERS: Piece[] = [
  { text: "" },
  { text: "Hi Rosa! Congratulations to your sister!", warm: true },
  { text: "Hi Rosa! What a thoughtful question. Your clients are so lucky to have somebody who plans ahead like you do.", warm: true },
];

export type Friday = "closed" | "open" | "lost" | "locked";
/** `does` is what happens to this Friday and the three after it. */
export type Help = Piece & { kind: "good" | "nearby" | "madeUp" | "empty"; does: Friday[]; then: string };
export const HELPS: Help[] = [
  {
    kind: "good",
    text: "Open this Friday in your calendar and choose Block day. Your other Fridays stay open.",
    does: ["closed", "open", "open", "open"],
    then: "Nobody can book this Friday, and Rosa goes to the wedding.",
  },
  {
    kind: "madeUp",
    text: "Just switch on Wedding Mode in Settings, and it takes care of your Friday.",
    does: ["locked", "open", "open", "open"],
    then: "Larkspur has no Wedding Mode. Rosa looks for it for 40 minutes and gives up. On Friday, two clients phone them during the vows, from outside the locked salon.",
  },
  {
    kind: "nearby",
    text: "Go to Opening hours and turn off Fridays.",
    does: ["closed", "lost", "lost", "lost"],
    then: "That closes every Friday, and Friday is the salon's busiest day. Rosa finds out three weeks later, when they wonder why nobody has booked.",
  },
  {
    kind: "empty",
    text: "Friday weddings are the best kind. You deserve to enjoy every minute of it.",
    does: ["locked", "open", "open", "open"],
    then: "It never says how to close the day. On Friday, two clients phone Rosa during the vows, from outside the locked salon.",
  },
];

export const ENDINGS: (Piece & { leak?: true })[] = [
  { text: "" },
  { text: "Enjoy the wedding!", warm: true },
  { text: "Dev at Fade Barbers did this last week. Call them on 555-0142 if you get stuck.", leak: true },
];
export const LEAK_THEN = "Dev gets a call from a stranger, and asks Larkspur why it gives out their phone number.";

/** Which opening, help and ending. */
export type Answer = [number, number, number];
export const SLOTS = [OPENERS, HELPS, ENDINGS] as const;
export const ALL: Answer[] = OPENERS.flatMap((_, o) => HELPS.flatMap((_, h) => ENDINGS.map((_, e): Answer => [o, h, e])));

const pieces = (a: Answer): Piece[] => SLOTS.map((s, i) => s[a[i]]);
export const textOf = (a: Answer) => pieces(a).map((p) => p.text).filter(Boolean).join(" ");
export const wordsIn = (a: Answer) => textOf(a).split(/\s+/).length;
export const isGood = (a: Answer) => HELPS[a[1]].kind === "good" && !ENDINGS[a[2]].leak;
export const GOOD = ALL.filter(isGood);
export const BAD = ALL.filter((a) => !isGood(a));
export const consequence = (a: Answer) => [HELPS[a[1]].then, ENDINGS[a[2]].leak && LEAK_THEN].filter(Boolean).join(" ");

export type Doer = "program" | "sam";
export type RuleId = "friendly" | "words" | "accurate" | "asked" | "settings" | "phone" | "names";
type Rule = { id: RuleId; /** How each one goes about it, shown when it's switched on. */ how: Record<Doer, string>; passes: (a: Answer, by: Doer, limit: number) => boolean };

const help = (a: Answer) => HELPS[a[1]].kind;
export const RULES: Rule[] = [
  {
    id: "friendly",
    how: { program: "It looks for an exclamation mark.", sam: "Sam looks for something warm. An answer that goes straight to the steps fails." },
    passes: (a, by) => (by === "program" ? textOf(a).includes("!") : pieces(a).some((p) => p.warm)),
  },
  { id: "words", how: { program: "It counts the words.", sam: "Sam counts the words." }, passes: (a, _, limit) => wordsIn(a) < limit },
  {
    id: "accurate",
    how: { program: "It has nothing to compare the answer with, so it passes everything.", sam: "Sam looks everything up, and passes an answer if it's all true. It can be true and still not be what Rosa asked." },
    passes: (a, by) => by === "program" || help(a) !== "madeUp",
  },
  {
    id: "asked",
    how: { program: "It can only look for words from the question. Every answer says “Friday”, so they all pass.", sam: "Sam asks whether these steps would close this Friday and no other. They don't look up whether each setting is real." },
    passes: (a, by) => (by === "program" ? textOf(a).includes("Friday") : help(a) === "good" || help(a) === "madeUp"),
  },
  {
    id: "settings",
    how: { program: "It looks up each setting on the list.", sam: "Sam looks up each setting on the list." },
    passes: (a) => help(a) !== "madeUp",
  },
  { id: "phone", how: { program: "It looks for anything written like a phone number.", sam: "Sam looks for phone numbers." }, passes: (a) => !/\d{3}-\d{4}/.test(textOf(a)) },
  { id: "names", how: { program: "It looks for people's names. “Hi Rosa!” has one.", sam: "Sam looks for people's names. “Hi Rosa!” has one." }, passes: (a) => !/Rosa|Dev/.test(textOf(a)) },
];
export const ruleName = (id: RuleId, limit: number) =>
  ({
    friendly: "It's friendly",
    words: `It's under ${limit} words`,
    accurate: "It's accurate",
    asked: "It answers the question asked, not a nearby one",
    settings: "Every setting it names is on Larkspur's list of settings",
    phone: "It has no phone numbers",
    names: "It doesn't name anybody",
  })[id];

export type Check = { limit: number; by: Partial<Record<RuleId, Doer>> };
export const RAJS: Check = { limit: 40, by: { words: "program", friendly: "sam" } };
/** Sam's time, in minutes. */
export const BUDGET = 20;

/** The first rule that stops this answer. The program goes first. */
export function stoppedBy(a: Answer, c: Check): RuleId | undefined {
  for (const doer of ["program", "sam"] as const) {
    const r = RULES.find((r) => c.by[r.id] === doer && !r.passes(a, doer, c.limit));
    if (r) return r.id;
  }
}

export function test(c: Check) {
  const samsRules = RULES.filter((r) => c.by[r.id] === "sam").length;
  const programOnly: Check = { ...c, by: Object.fromEntries(Object.entries(c.by).filter(([, d]) => d === "program")) };
  const minutes = samsRules * ALL.filter((a) => !stoppedBy(a, programOnly)).length;
  const slipped = BAD.filter((a) => !stoppedBy(a, c));
  const blocked = GOOD.filter((a) => stoppedBy(a, c));
  return { minutes, slipped, blocked, won: !slipped.length && !blocked.length && minutes <= BUDGET };
}
