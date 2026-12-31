import { describe, expect, it } from "vitest";
import { BUDGET, costOf, ending, GOAL, HOURS, KINDS, laneOf, placeAt, run, START, STATIONS, type Ending, type Kind, type Lane, type Line, type Station } from "./factory-model";

const lane = (...on: Station[]) => Object.fromEntries(STATIONS.map((s) => [s, on.includes(s)])) as Lane;
const mixed = (agents: number, watch: boolean, ...on: Station[]): Line => ({ ...START, agents, watch, mixed: lane(...on) });
const sorted = (agents: number, watch: boolean, wording: Lane, screen: Lane, booking: Lane): Line => ({ ...START, sort: true, agents, watch, lanes: { wording, screen, booking } });

/** Every line you can afford. */
const LANES = Array.from({ length: 16 }, (_, n) => lane(...STATIONS.filter((_, i) => n & (1 << i))));
const every: { line: Line; end: ReturnType<typeof ending> }[] = [];
for (const agents of [1, 2, 3, 4, 5])
  for (const watch of [false, true])
    for (const line of [...LANES.map((l) => ({ ...mixed(agents, watch), mixed: l })), ...LANES.flatMap((w) => LANES.flatMap((s) => LANES.map((b) => sorted(agents, watch, w, s, b))))])
      if (costOf(line) <= BUDGET) every.push({ line, end: ending(line) });
const wins = every.filter((e) => e.end.won);

describe("factory", () => {
  it("lets bad booking changes out if nothing checks them, and more agents make it worse", () => {
    const two = ending(START), five = ending(mixed(5, false));
    expect([two.kind, five.kind]).toEqual(["harm", "harm"]);
    expect(five.harm.length).toBeGreaterThan(two.harm.length);
  });

  it("gets too little done if you read everything, and more agents only add to the pile", () => {
    const three = ending(mixed(3, false, "read")), five = ending(mixed(5, false, "read"));
    expect([three.kind, five.kind]).toEqual(["few", "few"]);
    expect(five.good).toBeLessThanOrEqual(three.good);
    expect(five.waiting).toBeGreaterThan(three.waiting * 2);
    // Every check on everything, for as many agents as you can afford
    for (const { line, end } of every) if (!line.sort && line.mixed.read && line.mixed.plan) expect(end.kind).toBe("few");
  });

  it("can't be won by machines alone, or without sorting", () => {
    expect(wins.length).toBeGreaterThan(20);
    for (const { line } of wins) {
      expect(line.sort).toBe(true);
      expect(line.lanes.booking.read || line.lanes.booking.plan).toBe(true);
      expect(line.lanes.wording.read && line.lanes.screen.read).toBe(false);
    }
    // Watching doesn't save you, because patients have already missed their visits.
    expect(ending(sorted(3, true, lane(), lane(), lane("tests", "review"))).kind).toBe("harm");
    expect(ending(mixed(3, false, "tests", "review")).kind).toBe("harm");
  });

  it("needs both kinds of machine check if you only decide early", () => {
    for (const { line } of wins) if (!line.lanes.booking.read) expect(line.lanes.booking).toEqual(lane("plan", "tests", "review"));
  });

  it("has different good endings, each with something given up", () => {
    const read = ending(sorted(3, true, lane(), lane("tests"), lane("tests", "read")));
    const plan = ending(sorted(4, true, lane(), lane(), lane("plan", "tests", "review")));
    const unwatched = ending(sorted(3, false, lane("tests"), lane("tests", "review"), lane("tests", "read")));
    expect([read.kind, plan.kind, unwatched.kind]).toEqual(["read", "plan", "read"]);
    expect(plan.bookings).toBeGreaterThan(read.bookings);
    expect(plan.undone).toBeGreaterThan(read.undone);
    expect(unwatched.left.length).toBeGreaterThan(0);
    for (const { end } of wins) expect(end.undone + end.left.length).toBeGreaterThan(0);
  });

  it("reaches every ending with a line you can afford", () => {
    expect(new Set(every.map((e) => e.end.kind))).toEqual(new Set<Ending>(["harm", "few", "left", "pile", "plan", "read"]));
    for (const { end } of every) if (end.kind === "pile") expect(end.waiting).toBeGreaterThan(GOAL.waiting);
  });

  it("keeps the log in order, never works you more than you have, and loses nothing", () => {
    for (const { line } of every.filter((_, i) => i % 199 === 0)) {
      const r = run(line);
      expect(r.hours).toBeLessThanOrEqual(HOURS + 0.001);
      expect(r.items).toHaveLength(100);
      for (const i of r.items) {
        expect(placeAt(i, 20)).toBeDefined();
        expect(i.log.map((e) => e.t)).toEqual(i.log.map((e) => e.t).toSorted((a, b) => a - b));
      }
    }
    const count = (k: Kind) => run(START).items.filter((i) => i.kind === k).length;
    expect(KINDS.map(count)).toEqual([50, 30, 20]);
    expect(laneOf(START, "booking")).toBe(START.mixed);
  });
});
