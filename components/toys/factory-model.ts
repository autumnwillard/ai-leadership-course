/** "Build the line" (L1.5). Place stations on a line of agents, run it for a month, and see what gets out and what piles up. */
export type Kind = "wording" | "screen" | "booking";
export type Station = "plan" | "tests" | "review" | "read";
export type Lane = Record<Station, boolean>;
/** Without sorting, everything goes down one line, and `mixed` says what stands on it. */
export type Line = { agents: number; sort: boolean; watch: boolean; mixed: Lane; lanes: Record<Kind, Lane> };

export const KINDS: Kind[] = ["wording", "screen", "booking"];
export const STATIONS: Station[] = ["plan", "tests", "review", "read"];
export const DAYS = 20;
export const HOURS = 24;
export const BUDGET = 2000;
export const MAX_AGENTS = 5;
/** Dollars a month. Tests and reviewing agents are paid for each kind of work they check. */
export const PRICE = { agent: 300, sort: 200, watch: 300, tests: 100, review: 200 };
/** Hours of your time for each piece of work. */
export const TIME: Record<"plan" | "read", Record<Kind, number>> = {
  plan: { wording: 0.5, screen: 0.75, booking: 1 },
  read: { wording: 0.5, screen: 1, booking: 2 },
};
export const GOAL = { good: 40, left: 4, waiting: 3 };

const bare = (): Lane => ({ plan: false, tests: false, review: false, read: false });
export const START: Line = { agents: 2, sort: false, watch: false, mixed: bare(), lanes: { wording: bare(), screen: bare(), booking: bare() } };
export const laneOf = (line: Line, kind: Kind) => (line.sort ? line.lanes[kind] : line.mixed);
export const costOf = (line: Line) =>
  line.agents * PRICE.agent +
  (line.sort ? PRICE.sort : 0) +
  (line.watch ? PRICE.watch : 0) +
  KINDS.reduce((sum, k) => sum + (laneOf(line, k).tests ? PRICE.tests : 0) + (laneOf(line, k).review ? PRICE.review : 0), 0);

/** It breaks when it runs, it goes wrong in a case nobody tested, or it was the wrong thing to build. */
export type Flaw = "breaks" | "corner" | "wrong";
export type At = "todo" | "plan-wait" | "plan" | "build" | "tests" | "review" | "read-wait" | "read" | "out";
/** `flaw` is cleared once something catches it, `had` keeps it, and `harm` marks a bad booking change that customers got. */
export type Item = { id: number; kind: Kind; flaw?: Flaw; had?: Flaw; harm?: boolean; undone?: boolean; log: { t: number; at: At; bad?: boolean }[] };

/** Ten requests arrive every two days: five about wording, three about screens, two about bookings. */
const ORDER: Kind[] = ["wording", "screen", "wording", "booking", "wording", "screen", "wording", "booking", "screen", "wording"];
const PER_DAY = 5;
const ok = undefined;
const FLAWS: Record<Kind, (Flaw | undefined)[]> = {
  wording: [ok, ok, ok, "breaks", ok, ok, ok, "wrong", ok, ok],
  screen: [ok, "breaks", ok, ok, "corner", ok, ok, "wrong", ok],
  booking: [ok, "breaks", ok, "corner", ok, "wrong", ok, ok],
};

export function requests(): Item[] {
  const seen = { wording: 0, screen: 0, booking: 0 };
  return Array.from({ length: PER_DAY * DAYS }, (_, id) => {
    const kind = ORDER[id % ORDER.length];
    const flaw = FLAWS[kind][seen[kind]++ % FLAWS[kind].length];
    return { id, kind, flaw, had: flaw, log: [] };
  });
}

const STEP = 0.05;
const CHECK = 0.15;
/** Days until a bad change is put back, if somebody is watching. */
const UNDO = 1;
export function run(line: Line) {
  const items = requests();
  const todo: Item[] = [], again: Item[] = [], toPlan: Item[] = [], toRead: Item[] = [];
  const agents = Array.from({ length: line.agents }, () => ({ until: 0, item: undefined as Item | undefined }));
  const you = { until: 0, item: undefined as Item | undefined, job: "read" as "plan" | "read", hours: 0 };
  let next = 0;

  const back = (item: Item, t: number) => {
    item.flaw = undefined;
    item.log.push({ t, at: "todo" });
    again.push(item);
  };
  const ship = (item: Item, t: number) => {
    item.log.push({ t, at: "out", bad: !!item.flaw });
    if (!item.flaw) return;
    if (item.kind === "booking") item.harm = true;
    if (!line.watch) return;
    item.undone = true;
    back(item, t + UNDO);
  };
  const check = (item: Item, t: number) => {
    const lane = laneOf(line, item.kind);
    for (const by of ["tests", "review"] as const) {
      if (!lane[by]) continue;
      item.log.push({ t, at: by });
      t += CHECK;
      if (item.flaw === (by === "tests" ? "breaks" : "corner")) return back(item, t);
    }
    if (!lane.read) return ship(item, t);
    item.log.push({ t, at: "read-wait" });
    toRead.push(item);
  };

  /** The first piece that has got here by time t. */
  const take = (from: Item[], t: number) => {
    const i = from.findIndex((item) => item.log.at(-1)!.t <= t);
    return i < 0 ? undefined : from.splice(i, 1)[0];
  };

  for (let n = 0; n <= DAYS / STEP; n++) {
    const t = n * STEP;
    while (next < items.length && next / PER_DAY <= t) {
      const item = items[next++];
      const plan = laneOf(line, item.kind).plan;
      item.log.push({ t, at: plan ? "plan-wait" : "todo" });
      (plan ? toPlan : todo).push(item);
    }
    for (const a of agents)
      if (a.item && a.until <= t) {
        check(a.item, t);
        a.item = undefined;
      }
    if (you.item && you.until <= t) {
      const item = you.item;
      you.item = undefined;
      if (you.job === "plan") {
        if (item.flaw === "wrong") item.flaw = undefined;
        item.log.push({ t, at: "todo" });
        todo.push(item);
      } else if (item.flaw) back(item, t);
      else ship(item, t);
    }
    // You finish what has been built before you plan more.
    const read = you.item ? undefined : take(toRead, t);
    if (!you.item && (read || toPlan.length)) {
      you.job = read ? "read" : "plan";
      you.item = read ?? toPlan.shift()!;
      const hours = TIME[you.job][you.item.kind];
      you.until = t + (hours * DAYS) / HOURS;
      you.hours += Math.min(hours, ((DAYS - t) * HOURS) / DAYS);
      you.item.log.push({ t, at: you.job });
    }
    for (const a of agents)
      if (!a.item) {
        a.item = take(again, t) ?? todo.shift();
        if (!a.item) continue;
        a.until = t + 1;
        a.item.log.push({ t, at: "build" });
      }
  }
  return { items, hours: you.hours };
}

/** Where a piece of work is at time t, or undefined if it hasn't come in yet. */
export const placeAt = (item: Item, t: number) => item.log.findLast((e) => e.t <= t);

export type Ending = "harm" | "few" | "left" | "pile" | "plan" | "read";
export function ending(line: Line, result = run(line)) {
  const { items, hours } = result;
  const at = (i: Item) => placeAt(i, DAYS)?.at;
  const bad = (i: Item) => placeAt(i, DAYS)?.bad;
  const out = items.filter((i) => at(i) === "out");
  const good = out.filter((i) => !bad(i));
  const harm = items.filter((i) => i.harm);
  const left = out.filter((i) => bad(i) && i.kind !== "booking");
  const waiting = items.filter((i) => at(i) === "plan-wait" || at(i) === "read-wait").length;
  const b = laneOf(line, "booking");
  const kind: Ending = harm.length
    ? "harm"
    : good.length < GOAL.good
      ? "few"
      : left.length > GOAL.left
        ? "left"
        : waiting > GOAL.waiting
          ? "pile"
          : b.read
            ? "read"
            : "plan";
  return {
    kind,
    won: kind === "plan" || kind === "read",
    good: good.length,
    bookings: good.filter((i) => i.kind === "booking").length,
    harm,
    left,
    waiting,
    undone: items.filter((i) => i.undone && i.kind !== "booking").length,
    hours,
    cost: costOf(line),
  };
}
