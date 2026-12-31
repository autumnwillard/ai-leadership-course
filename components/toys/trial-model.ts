/** "Test the two agents" (E1.1). Design a three-week test, see who wins, then turn over a card to see who's really better. */
export type Jobs = "easy" | "usual" | "all";
export type Who = "pick" | "half" | "swap" | "both";
export type Setup = "asis" | "even";
export type Count = "felt" | "finished" | "lasted";
export type Design = { jobs: Jobs; who: Who; setup: Setup; count: Count };
export type PairId = "first" | "second";
export type Winner = "a" | "b" | "even";

/** Robin's suggestion. */
export const START: Design = { jobs: "easy", who: "pick", setup: "asis", count: "finished" };
/** Each agent gets this many jobs, and has to be this far ahead before you choose it. */
export const EACH = 30;
export const LEAD = 4;
export const NEED = 8;
/** What a team normally does in three weeks: 12 small fixes and 18 bigger changes for each agent. */
export const MIX = { small: 12, big: 18 };

type Rates = { small: number; big: number };
export type Agent = { name: string; finished: Rates; lasted: Rates };
/** `b` is the one that somebody on the team already loves. */
export type Pair = { id: PairId; a: Agent; b: Agent; fan: string; right: Winner };
export const PAIRS: Pair[] = [
  {
    id: "first", fan: "Robin", right: "a",
    a: { name: "Heron", finished: { small: 0.75, big: 0.9 }, lasted: { small: 0.7, big: 0.9 } },
    b: { name: "Magpie", finished: { small: 1, big: 1 }, lasted: { small: 0.9, big: 0.4 } },
  },
  {
    id: "second", fan: "Kim", right: "even",
    a: { name: "Otter", finished: { small: 0.8, big: 0.75 }, lasted: { small: 0.75, big: 0.65 } },
    b: { name: "Finch", finished: { small: 1, big: 1 }, lasted: { small: 0.75, big: 0.65 } },
  },
];
export const pairOf = (id: PairId) => PAIRS.find((p) => p.id === id)!;

/** How far each choice pushes the result toward the favorite, and how much luck it leaves in. */
const PUSH = { pick: 6, asis: 4 };
const LUCK: Record<Who, number> = { pick: 2.4, half: 4.8, swap: 2.4, both: 1 };
/** Ten typical draws from a normal distribution, in a mixed order: one for each try. */
const DRAWS = [1.04, -0.39, 0.13, -1.64, 0.67, -0.13, 1.64, -0.67, 0.39, -1.04];
export const TRIES = DRAWS.length;

const mix = (d: Design) => (d.jobs === "easy" ? { small: EACH, big: 0 } : MIX);
const total = (r: Rates, m: Rates) => r.small * m.small + r.big * m.big;

export type Side = { small: number; big: number; all: number };
/** One try. `lead` is how many jobs the favorite is ahead by, so it's negative when the other one is. */
export type Try = { a: Side; b: Side; lead: number; says: Winner; right: boolean };

/** Shares a score between small fixes and bigger changes. */
function split(all: number, r: Rates, m: Rates): Side {
  const small = Math.max(all - m.big, Math.min(m.small, Math.round((all * r.small * m.small) / total(r, m))));
  return { small, big: all - small, all };
}

export function attempt(pair: Pair, d: Design, n: number): Try {
  const m = mix(d);
  const key = d.count === "finished" ? "finished" : "lasted";
  // How quick it felt has nothing to do with what the agent did.
  const [a0, b0] = d.count === "felt" ? [15, 23] : [total(pair.a[key], m), total(pair.b[key], m)];
  const push = (d.who === "pick" ? PUSH.pick : 0) + (d.setup === "asis" ? PUSH.asis : 0);
  const gap = Math.round(b0 - a0 + push + LUCK[d.who] * DRAWS[n]);
  const b = Math.max(0, Math.min(EACH, Math.round((a0 + b0 + gap) / 2)));
  const a = Math.max(0, Math.min(EACH, b - gap));
  const lead = b - a;
  const says: Winner = lead >= LEAD ? "b" : lead <= -LEAD ? "a" : "even";
  return { a: split(a, pair.a[key], m), b: split(b, pair.b[key], m), lead, says, right: says === pair.right };
}
export const tries = (pair: Pair, d: Design) => DRAWS.map((_, i) => attempt(pair, d, i));
export const rightIn = (pair: Pair, d: Design) => tries(pair, d).filter((t) => t.right).length;

/** Which jobs of the first try still work a week later, whatever you counted. */
export function weekLater(pair: Pair, d: Design) {
  const now = attempt(pair, d, 0);
  const later = attempt(pair, { ...d, count: "lasted" }, 0);
  if (d.count !== "finished") return later;
  const less = (x: Side, y: Side): Side => ({ small: Math.min(x.small, y.small), big: Math.min(x.big, y.big), all: Math.min(x.small, y.small) + Math.min(x.big, y.big) });
  return { ...later, a: less(later.a, now.a), b: less(later.b, now.b) };
}

/** The truth on the card, over the work that the team really does. */
export function truth(pair: Pair) {
  const a = Math.round(total(pair.a.lasted, MIX));
  const b = Math.round(total(pair.b.lasted, MIX));
  return { a, b, lead: b - a };
}

/** Jobs that the team doesn't get done because of the test, out of the usual 60. */
export const COST = { who: { pick: 0, half: 0, swap: 4, both: 30 } as Record<Who, number>, setup: { asis: 0, even: 2 } as Record<Setup, number> };
export const cost = (d: Design) => COST.who[d.who] + COST.setup[d.setup];

export type Flaw = "felt" | "jobs" | "finished" | "pick" | "setup" | "half";
/** What's wrong with the design, worst first. */
export function flaws(d: Design): Flaw[] {
  return [
    d.jobs === "easy" && "jobs",
    d.count === "felt" && "felt",
    d.count === "finished" && "finished",
    d.who === "pick" && "pick",
    d.setup === "asis" && "setup",
    d.who === "half" && "half",
  ].filter((x): x is Flaw => !!x);
}

export type End = "gates" | "wrong" | "cheap" | "sure";
export function ending(d: Design): End {
  if (d.jobs === "all") return "gates";
  if (PAIRS.some((p) => rightIn(p, d) < NEED)) return "wrong";
  return d.who === "both" ? "sure" : "cheap";
}
