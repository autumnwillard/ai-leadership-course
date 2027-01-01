/**
 * "Get the same result every time" (U3.13). A vet clinic's rules are in three files, and three pairs clash.
 * Every result is worked out from what the files say now, so a fix can also break a different job.
 */
export type RuleId = "limit" | "phone" | "terms" | "page" | "signs" | "time" | "plain" | "name" | "me";
export type ClashId = "change" | "length" | "order";
export type JobId = "reminder" | "aftercare" | "list";
export type FixId = "cutOld" | "cutNew" | "both" | "cutLimit" | "cutSigns" | "except" | "cutTeam" | "cutMine" | "mineOnly";
export type Fixes = Record<ClashId, FixId | null>;

/** `about` is what the rule covers. Two rules about different things never meet. */
export type Rule = { id: RuleId; text: string; added: string; about: "messages to owners" | "notes for the vets" | "the day's list" | "how it talks to you" };
export const FILES: { path: string; who: string; rules: Rule[] }[] = [
  {
    path: "CLAUDE.md",
    who: "Read by everyone's agent at the clinic",
    rules: [
      { id: "limit", text: "Keep messages to owners under 40 words, so that they fit in one text.", added: "last year", about: "messages to owners" },
      { id: "phone", text: "Tell owners to call the front desk to change an appointment.", added: "two years ago", about: "messages to owners" },
      { id: "terms", text: "Use medical terms in notes for the vets.", added: "last year", about: "notes for the vets" },
    ],
  },
  {
    path: "front-desk/CLAUDE.md",
    who: "Read by the front desk's agents",
    rules: [
      { id: "page", text: "Send owners to the booking page to change an appointment. We don't take changes by phone anymore.", added: "last month", about: "messages to owners" },
      { id: "signs", text: "After surgery, tell the owner every warning sign to look for.", added: "last year", about: "messages to owners" },
      { id: "time", text: "Put the day's list of visits in order of time. It's printed for the vets.", added: "last year", about: "the day's list" },
      { id: "plain", text: "Greet owners by name, and use everyday words.", added: "last year", about: "messages to owners" },
    ],
  },
  {
    path: "front-desk/CLAUDE.local.md",
    who: "Read by your agent only",
    rules: [
      { id: "name", text: "Sort lists by the pet's name.", added: "last week", about: "the day's list" },
      { id: "me", text: "Skip the greeting when you answer me.", added: "last week", about: "how it talks to you" },
    ],
  },
];
export const RULES = FILES.flatMap((f) => f.rules);
const rule = (id: RuleId) => RULES.find((r) => r.id === id)!;

/** What a fix does to the files: null deletes the rule, a string rewrites it. */
type Fix = { id: FixId; label: string; edit: Partial<Record<RuleId, string | null>> };
export const CLASHES: Record<ClashId, { rules: [RuleId, RuleId]; why: string; fixes: Fix[] }> = {
  change: {
    rules: ["phone", "page"],
    why: "A reminder can't send owners to the phone and to the booking page as the one way to change a visit.",
    fixes: [
      { id: "both", label: "Rewrite the phone rule to offer both: “call the front desk or use the booking page”", edit: { phone: "Tell owners to call the front desk or use the booking page to change an appointment." } },
      { id: "cutNew", label: "Delete the booking page rule", edit: { page: null } },
      { id: "cutOld", label: "Delete the phone rule", edit: { phone: null } },
    ],
  },
  length: {
    rules: ["limit", "signs"],
    why: "After surgery, there are too many warning signs to fit in 40 words.",
    fixes: [
      { id: "cutLimit", label: "Delete the 40-word rule", edit: { limit: null } },
      { id: "except", label: "Add “except after surgery” to the 40-word rule", edit: { limit: "Keep messages to owners under 40 words, except after surgery." } },
      { id: "cutSigns", label: "Delete the warning signs rule", edit: { signs: null } },
    ],
  },
  order: {
    rules: ["time", "name"],
    why: "The day's list can only be in one order.",
    fixes: [
      { id: "cutTeam", label: "Delete the front desk's rule about time", edit: { time: null } },
      { id: "cutMine", label: "Delete your rule about names", edit: { name: null } },
      { id: "mineOnly", label: "Change your rule to “Sort my own lists by the pet's name”", edit: { name: "Sort my own lists by the pet's name." } },
    ],
  },
};
const IDS = Object.keys(CLASHES) as ClashId[];
export const NO_FIXES: Fixes = { change: null, length: null, order: null };

export function clashOf(a: RuleId, b: RuleId): ClashId | undefined {
  return IDS.find((c) => CLASHES[c].rules.includes(a) && CLASHES[c].rules.includes(b));
}

/** What to say about any two rules. */
export function verdict(a: RuleId, b: RuleId): string {
  const c = clashOf(a, b);
  if (c) return CLASHES[c].why;
  const [x, y] = [rule(a).about, rule(b).about];
  return x === y
    ? `Both are about ${x}, but the agent can follow both at once.`
    : `One is about ${x} and the other is about ${y}, so they're never used for the same thing.`;
}

/** The new text of a rule, null if it's been deleted, or undefined if nobody has touched it. */
export function edited(id: RuleId, fixes: Fixes): string | null | undefined {
  for (const c of IDS) {
    const fix = CLASHES[c].fixes.find((f) => f.id === fixes[c]);
    if (fix && id in fix.edit) return fix.edit[id];
  }
  return undefined;
}

export const JOBS: { id: JobId; title: string }[] = [
  { id: "reminder", title: "Remind Biscuit's owner about a checkup" },
  { id: "aftercare", title: "Tell Moss's owner what to do after surgery" },
  { id: "list", title: "Make the list of today's visits" },
];

export type Version = { letter: "A" | "B"; text: string; times: number };
export type Outcome = { job: JobId; state: "mixed" | "wrong" | "right"; order: ("A" | "B")[]; versions: Version[]; so: string };

const VISIT = "Hi Jo, Biscuit has a checkup on Thursday at 2:00.";
const LONG = "Hi Jo, we hope you and Biscuit are well. A checkup is a good time to ask about food, teeth and exercise, so bring any questions. There's parking behind the clinic, and the door is on the left. Biscuit's checkup is on Thursday at 2:00.";
const HOW = { phone: "Need another time? Call the front desk.", page: "Need another time? Go to fernhill.example/book.", both: "Need another time? Call the front desk or go to fernhill.example/book." };
const SHORT = "Hi Lee, Moss did well today. Keep the cone on for ten days, and don't let him run or jump.";
const FULL = `${SHORT} Call us if he won't eat by tomorrow, if he's sick more than once, if he's shaking or breathing fast, if his gums look pale, or if the cut is red, swollen or leaking.`;
const BY_TIME = "9:00 Pepper, 9:30 Moss, 10:00 Biscuit";
const BY_NAME = "Biscuit 10:00, Moss 9:30, Pepper 9:00";

/** While two rules clash, the five results are mixed, and the mix is different next time. */
const MIXES = ["ABAAB", "BBABA", "ABBAB", "BAAAB"];

/** Run every job five times. `run` counts how many times you've pressed the button. */
export function runAll(fixes: Fixes, run: number): Outcome[] {
  const mixed = (job: JobId, a: string, b: string): Outcome => {
    const order = [...MIXES[(run + JOBS.findIndex((j) => j.id === job)) % MIXES.length]] as ("A" | "B")[];
    const n = order.filter((x) => x === "A").length;
    return { job, state: "mixed", order, versions: [{ letter: "A", text: a, times: n }, { letter: "B", text: b, times: 5 - n }], so: "It isn't the same every time." };
  };
  const same = (job: JobId, text: string, wrong?: string): Outcome => ({
    job, state: wrong ? "wrong" : "right", order: ["A", "A", "A", "A", "A"], versions: [{ letter: "A", text, times: 5 }], so: wrong ? `It's the same every time, but it's wrong. ${wrong}` : "It's the same every time, and it's right.",
  });

  const { change, length, order } = fixes;
  const start = length === "cutLimit" ? LONG : VISIT;
  const tooLong = length === "cutLimit" ? "Without a limit, it no longer fits in one text, and the time of the visit comes last." : undefined;
  const reminder =
    change === null ? mixed("reminder", `${start} ${HOW.phone}`, `${start} ${HOW.page}`)
    : change === "cutOld" ? same("reminder", `${start} ${HOW.page}`, tooLong)
    : same("reminder", `${start} ${change === "both" ? HOW.both : HOW.phone}`, "The front desk doesn't take changes by phone anymore, so owners who call are turned away.");
  const aftercare =
    length === null ? mixed("aftercare", SHORT, FULL)
    : length === "cutSigns" ? same("aftercare", SHORT, "It never says what to look for, so Moss's owner won't know when to call.")
    : same("aftercare", FULL);
  const list =
    order === null ? mixed("list", BY_TIME, BY_NAME)
    : order === "cutTeam" ? same("list", BY_NAME, "The vets use this list too, and they can't see which animal is next.")
    : same("list", BY_TIME);
  return [reminder, aftercare, list];
}

export const allRight = (out: Outcome[]) => out.every((o) => o.state === "right");
