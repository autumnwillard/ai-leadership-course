/**
 * "One sick day" (CAP.4). A physio calls in sick, and twelve patients have to hear about it. Listen, try something out, write
 * the spec, then see what an agent built from it does to a real morning. One clock of six days runs through the first two
 * stages, so what you listen to limits what you can try, and what you never found out can't get into the spec. All invented.
 */

export const DAYS = 6;
/** Minutes on the phone: before anybody built anything, for one call, and for each time that something goes wrong. */
export const BEFORE = { minutes: 75, missed: 3 };
const CALL = 4;
const UPSET = 10;

/** What can make a patient harder to move than the rest. */
export type Hard = "soon" | "wait" | "silent" | "pair";
export type Kind = Hard | "plain";
export const HARD: Record<Hard, { name: string; fact: string }> = {
  soon: { name: "Leaves home soon", fact: "Some patients are about to leave home when the physio calls in sick." },
  wait: { name: "Can't wait", fact: "Some patients have to be seen that same day, by somebody else." },
  silent: { name: "Doesn't answer", fact: "Some patients don't answer the first time, and nobody tries them again." },
  pair: { name: "Has an interpreter", fact: "A patient can have an interpreter booked for the same time." },
};
export const HARDS = Object.keys(HARD) as Hard[];

/** The twelve visits on the day, in order. */
export const VISITS: { at: string; kind: Kind }[] = [
  { at: "8:00", kind: "soon" },
  { at: "9:15", kind: "soon" },
  { at: "9:45", kind: "wait" },
  { at: "10:15", kind: "plain" },
  { at: "10:45", kind: "silent" },
  { at: "11:15", kind: "pair" },
  { at: "11:45", kind: "plain" },
  { at: "1:00", kind: "plain" },
  { at: "1:30", kind: "wait" },
  { at: "2:15", kind: "silent" },
  { at: "3:00", kind: "plain" },
  { at: "3:45", kind: "plain" },
];

export type Dir = "button" | "list" | "link";
export const DIRS: Record<Dir, { name: string; text: string }> = {
  button: { name: "One button", text: "The front desk presses it, and Larkspur gives everybody the next free time and texts it to them." },
  list: { name: "A call list", text: "The front desk still phones everybody. Larkspur shows who to call first, and who has been told." },
  link: { name: "A text with a link", text: "Patients get a text and choose a new time themselves. The front desk phones only the ones who need it." },
};

export type SourceId = "ops" | "survey" | "summary" | "messages" | "desk" | "log" | "patients" | "count";
export type Source = { id: SourceId; who: string; what: string; days: number; says: string[]; learn: Hard[]; idea?: Dir; note: string };
export const SOURCES: Source[] = [
  {
    id: "ops", days: 1, who: "Brightpath's head of operations", what: "Jordan has already set up the call",
    says: ["“I want one button. A physio calls in sick, we press it, and everybody's moved.”"],
    learn: [], note: "They've never had to move a patient themselves, so they can't tell you how it goes. At their 12 clinics, somebody is off sick most weeks.",
  },
  {
    id: "survey", days: 1, who: "A survey of 100 clinic managers", what: "“Would you use automatic rebooking?”",
    says: ["88 of the 100 say they'd use it “often” or “very often”."],
    learn: [], note: "Saying yes cost them nothing, and nobody was asked about a sick day they'd really had.",
  },
  {
    id: "summary", days: 0, who: "An AI summary of 60 messages to Support", what: "It's ready now",
    says: ["“Customers find sick days stressful. They want faster rebooking and clearer texts to patients. Most would welcome automation.”"],
    learn: [], note: "It sounds right, but it doesn't describe a single morning.",
  },
  {
    id: "messages", days: 1, who: "The same 60 messages", what: "You'd read them yourself",
    says: ["Most of them are about how long it takes. Message 47 isn't like the others:", "“We moved the patient, but nobody told the interpreter. They came all the way across town, and we still had to pay $90.”"],
    learn: ["pair"], note: "It happened once in 60 messages, so the summary left it out.",
  },
  {
    id: "desk", days: 1, who: "Rita, who runs the front desk at Quarry Lane Physio", what: "You'd go through their last sick day together",
    says: ["“I start with the people who are about to leave home. And two of them couldn't wait. One was five days out of a knee operation, so our other physio saw them that afternoon.”", "“So everybody knew?” you ask. “Yes, I called everybody.”"],
    learn: ["soon", "wait"], idea: "list", note: "Rita never mentioned wanting a button. What they had was a sheet of paper with names crossed off.",
  },
  {
    id: "log", days: 1, who: "Quarry Lane's phone log for that same day", what: "Every call that Rita made",
    says: ["Rita spent 75 minutes on the phone. Two patients never picked up, nobody tried them again, and both came in for nothing.", "A third came in for nothing too, and the log doesn't show why."],
    learn: ["silent"], idea: "list", note: "Rita did call everybody. That isn't the same as everybody knowing.",
  },
  {
    id: "patients", days: 1, who: "Three patients whose visits were moved", what: "They go to three different clinics",
    says: ["“They gave me Thursday at 10. I work on Thursdays.”"],
    learn: [], idea: "link", note: "All three had to phone back and change the time they'd been given. They'd rather have chosen it themselves.",
  },
  {
    id: "count", days: 1, who: "Theo's count of sick days", what: "Theo looks after the usage data",
    says: ["At three out of four clinics, a morning like this comes about four times a year. At the biggest customers, it's most weeks."],
    learn: [], note: "It tells you how often this happens, but not how bad it is when it does.",
  },
];
const source = (id: SourceId) => SOURCES.find((s) => s.id === id)!;

export type Way = "demo" | "act" | "hand";
export const WAYS: Record<Way, { name: string; text: string; days: number }> = {
  demo: { name: "Show a finished-looking demo", text: "To Brightpath's head of operations and six managers", days: 1 },
  act: { name: "Act out a sick day", text: "Rita uses a rough version, and colleagues play the patients", days: 2 },
  hand: { name: "Do it by hand", text: "A clinic has somebody off sick, and you do the feature's job for them with a spreadsheet", days: 3 },
};

/** `knew` is what you'd found out by then: you can only act out what you already know. */
export type Test = { dir: Dir; way: Way; knew: Hard[] };
export type Rule = Hard | "rest";
export type Spec = Partial<Record<Rule, string>>;
export type Case = { heard: SourceId[]; tests: Test[]; dir: Dir | null; spec: Spec };
export const START: Case = { heard: [], tests: [], dir: null, spec: {} };

export const daysLeft = (c: Case) => DAYS - c.heard.reduce((n, id) => n + source(id).days, 0) - c.tests.reduce((n, t) => n + WAYS[t.way].days, 0);
export const listen = (c: Case, id: SourceId): Case => (c.heard.includes(id) || source(id).days > daysLeft(c) ? c : { ...c, heard: [...c.heard, id] });
export const tryOut = (c: Case, way: Way): Case => (!c.dir || WAYS[way].days > daysLeft(c) ? c : { ...c, tests: [...c.tests, { dir: c.dir, way, knew: known(c) }] });

export const real = (c: Case) => c.tests.filter((t) => t.way !== "demo");
/** What you know can happen. Trying it with a front desk shows some of it, but colleagues playing patients all pick up. */
export function known(c: Case): Hard[] {
  const by = new Set<Hard>(c.heard.flatMap((id) => source(id).learn));
  if (real(c).length) ["soon" as const, "wait" as const].forEach((k) => by.add(k));
  if (c.tests.some((t) => t.way === "hand")) by.add("silent");
  return HARDS.filter((k) => by.has(k));
}
/** What has been tried for the thing you're making now. Acting it out only covers what you knew, and nobody had an interpreter on the real day. */
export function tried(c: Case): Kind[] {
  const by = new Set<Kind>();
  for (const t of real(c).filter((t) => t.dir === c.dir)) {
    (["plain", "soon", "wait"] as const).forEach((k) => by.add(k));
    if (t.way === "hand" || t.knew.includes("silent")) by.add("silent");
    if (t.way === "act" && t.knew.includes("pair")) by.add("pair");
  }
  return [...by];
}
/** What you've heard decides what it occurs to you to make. Jordan brings the button. */
export const ideas = (c: Case): Dir[] => (["button", "list", "link"] as const).filter((d) => d === "button" || c.heard.some((id) => source(id).idea === d));

export const RULES: Record<Rule, { ask: string; options: Record<string, string>; right: string }> = {
  soon: {
    ask: "Who does the front desk phone first?", right: "two",
    options: { hour: "Anybody who's due in the next hour", two: "Anybody who's due in the next two hours", all: "Everybody, to be safe" },
  },
  wait: {
    ask: "What about patients who can't wait?", right: "today",
    options: { ai: "An AI reads the notes on each visit and decides who can't wait", first: "They get the first free time on any day", today: "The front desk marks them, and offers them another physio today" },
  },
  silent: {
    ask: "What if somebody doesn't answer?", right: "desk",
    options: { sent: "Count them as told once they've been called or texted", desk: "After 30 minutes, put them back at the top of the front desk's list", again: "Text them again every ten minutes, until every one of them has answered" },
  },
  pair: {
    ask: "What if there's an interpreter booked too?", right: "desk",
    options: { move: "Move the interpreter to the patient's new time", text: "Ask the patient to tell the interpreter", desk: "Don't move the visit. Show the front desk both bookings" },
  },
  rest: {
    ask: "What if something comes up that this spec doesn't cover?", right: "ask",
    options: { guess: "Do whatever seems sensible, and carry on", ask: "Stop and ask me before building it", list: "Build it, and list the choices you made" },
  },
};
/** The rules you can write: only for what you know about, plus the last one, which anybody can write. */
export const rules = (c: Case): Rule[] => [...known(c), "rest"];

/** What the agent had to work with for each kind. It can only ask about what it can see in the calendar. */
export function basis(c: Case, k: Hard): "written" | "asked" | "guessed" {
  if (c.spec[k] && known(c).includes(k)) return "written";
  return c.spec.rest === "ask" && (k === "wait" || k === "pair") ? "asked" : "guessed";
}

export type Fate = "ok" | "again" | "missed";
export function fates(c: Case): Fate[] {
  const got = (k: Hard) => (basis(c, k) === "written" ? c.spec[k]! : basis(c, k) === "asked" ? RULES[k].right : "");
  const used = tried(c).includes("plain");
  const seen: Partial<Record<Kind, number>> = {};
  return VISITS.map(({ kind }) => {
    const n = (seen[kind] = (seen[kind] ?? 0) + 1);
    if (kind === "plain") return c.dir === "button" ? (n % 2 ? "ok" : "again") : used || n > 2 ? "ok" : "missed";
    const g = got(kind);
    if (g === RULES[kind].right) return "ok";
    // One hour is enough for the 8:00 and not for the 9:15. The AI spots one of the two. One of the two reads a later text.
    if ((g === "hour" || g === "ai" || g === "again") && n === 1) return "ok";
    return "missed";
  });
}

export type Lesson = "discovery" | "test" | "escape" | "spec" | "stop";
export type End = {
  kind: "list" | "link" | "sheet" | "fair" | "early" | "idea" | "clumsy" | "untried" | "nearly" | "missed" | "worse";
  good: boolean; built: boolean; fates: Fate[]; missed: number; minutes: number; promised: boolean; revisit: Lesson[];
};

export function build(c: Case): End {
  const f = fates(c);
  const missed = f.filter((x) => x === "missed").length, again = f.filter((x) => x === "again").length;
  const all = c.dir === "list" || (basis(c, "soon") === "written" && c.spec.soon === "all");
  const calls = all ? VISITS.length : VISITS.filter((v, i) => v.kind !== "plain" && f[i] === "ok").length;
  const untried = c.dir !== "button" && !tried(c).length;
  const kind = missed === 0 ? (c.dir === "button" ? "clumsy" : (c.dir as "list" | "link")) : missed > BEFORE.missed ? "worse" : untried ? "untried" : missed === 1 && c.dir !== "button" ? "nearly" : "missed";
  const promised = c.tests.some((t) => t.way === "demo");
  const wrong = (k: Hard) => VISITS.some((v, i) => v.kind === k && f[i] === "missed");
  const revisit: Lesson[] = [];
  if (HARDS.some((k) => wrong(k) && !known(c).includes(k))) revisit.push("discovery");
  if (untried || c.dir === "button") revisit.push("test");
  if (HARDS.some((k) => wrong(k) && known(c).includes(k)) || (wrong("pair") && c.spec.rest !== "ask")) revisit.push("spec");
  if (promised) revisit.push("escape");
  return { kind, good: kind === "list" || kind === "link", built: true, fates: f, missed, minutes: calls * CALL + (again + missed) * UPSET, promised, revisit };
}

/** Stopping is a good ending when you can say what the problem costs, or when what you did by hand was already enough. */
export function stop(c: Case): End {
  const cost = c.heard.includes("desk") || c.heard.includes("log");
  const kind = c.tests.some((t) => t.way === "hand" && t.dir === "list") ? "sheet" : c.heard.includes("count") && cost ? "fair" : real(c).length ? "idea" : "early";
  const promised = c.tests.some((t) => t.way === "demo");
  const good = kind === "sheet" || kind === "fair";
  return { kind, good, built: false, fates: [], ...BEFORE, promised, revisit: [...(good ? [] : (["stop"] as Lesson[])), ...(kind === "early" ? (["discovery"] as Lesson[]) : []), ...(promised ? (["escape"] as Lesson[]) : [])] };
}

export const LESSONS: Record<Lesson, { name: string; href: string; for: string }> = {
  discovery: { name: "P2.2", href: "/m/p2-ai-in-your-product-process/02-discovery-without-fake-customers", for: "finding out what really happened" },
  test: { name: "P3.2", href: "/m/p3-prototyping-to-learn/01-prototype-or-write", for: "trying something out in a way that can change your mind" },
  escape: { name: "P3.4", href: "/m/p3-prototyping-to-learn/03-the-prototype-escaped", for: "a customer who thinks a demo is a product" },
  spec: { name: "P4.1", href: "/m/p4-specs-agents-can-execute/01-write-a-prd-slice-with-acceptance-checks", for: "rules that an agent can't misread" },
  stop: { name: "P1.4", href: "/m/p1-how-ai-is-changing-product/04-choose-what-to-build", for: "stopping for a reason you can explain" },
};
