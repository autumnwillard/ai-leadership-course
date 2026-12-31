import { describe, expect, test } from "vitest";
import { week } from "./overlap-model";
import { ALL_PARTS, HOURS, laneFor, LAST, MAX_RULES, NEXT, outcome, sort, START, toggle, type Lane, type PartId, type Rule, type Rules } from "./parcels-model";

const make = (rest: Lane, list: Partial<Record<PartId, Lane>> = {}): Rules => ({ rest, list: Object.entries(list).map(([part, lane]) => ({ part, lane }) as Rule) });
const LANES: Lane[] = ["checks", "ai", "person"];
const RISKY = { pay: "person", codes: "person", settings: "person", records: "person", new: "person" } as const;
const SAFE = { words: "checks", tests: "checks", rename: "checks", update: "ai", looks: "checks", pay: "person" } as const;

describe("parcels: the months", () => {
  test("40 changes each, and two known incidents", () => {
    expect([LAST.length, NEXT.length]).toEqual([40, 40]);
    expect(LAST.filter((c) => c.flaw)).toHaveLength(2);
    expect(sort(LAST, START).hours).toBe(46.25); // the lesson says 46
  });
  test("nothing brand new last month, so a rule about it matches nothing", () => {
    expect(LAST.some((c) => c.place === "new")).toBe(false);
    expect(NEXT.filter((c) => c.place === "new")).toHaveLength(1);
  });
});

describe("parcels: rules", () => {
  const signin = LAST.find((c) => c.name.startsWith("Turn off sign-in"))!;
  test("the stricter rule wins, in either order", () => {
    expect(laneFor(signin, make("ai", { tiny: "checks", settings: "person" }))).toBe("person");
    expect(laneFor(signin, make("ai", { settings: "person", tiny: "checks" }))).toBe("person");
    expect(laneFor(signin, make("ai"))).toBe("ai");
  });
  test("stops at the limit", () => expect(ALL_PARTS.reduce((r, p) => toggle(r, p.id), START).list).toHaveLength(MAX_RULES));
});

describe("parcels: how it ends", () => {
  test("lazy and safest choices lose", () => {
    expect(outcome(make("person")).kind).toBe("slow");
    expect(outcome(make("ai")).kind).toBe("hurt");
    expect(outcome(make("checks")).kind).toBe("hurt");
    // Trusting the author, or the size.
    expect(outcome(make("person", { low: "checks" })).kind).toBe("hurt");
    expect(outcome(make("person", { tiny: "ai" })).kind).toBe("hurt");
    expect(outcome(make("ai", { big: "person" })).kind).toBe("hurt");
    // Only fixing last month's incidents.
    expect(outcome(make("ai", { settings: "person", records: "person" })).kind).toBe("hurt");
  });
  test("two good endings, each with a cost", () => {
    const careful = outcome(make("person", SAFE));
    expect(careful).toMatchObject({ kind: "careful", bad: [], small: [] });
    expect(sort(LAST, make("person", SAFE)).hours).toBeLessThanOrEqual(HOURS);
    expect(careful.hours).toBeGreaterThan(25);
    const light = outcome(make("ai", RISKY));
    expect(light).toMatchObject({ kind: "light", bad: [] });
    expect(light.small).toHaveLength(1);
    expect(light.hours).toBeLessThan(careful.hours - 10);
  });
  test("the cameras get out when nothing covers new places", () => {
    const { bad } = outcome(make("ai", { ...RISKY, new: "ai", signin: "person" }));
    expect(bad.map((c) => c.place)).toEqual(["new"]);
  });
  test("a price typo gets out if words skip the payments rule", () => {
    const rules = make("person", SAFE);
    expect(outcome(toggle(rules, "pay")).bad.map((c) => c.place)).toEqual(["pay"]);
  });

  test("random rules rarely win, and every win has a reason", () => {
    let seed = 7;
    const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    let wins = 0;
    const N = 40_000;
    for (let i = 0; i < N; i++) {
      const pool = [...ALL_PARTS];
      const list: Rule[] = Array.from({ length: rnd(MAX_RULES + 1) }, () => ({ part: pool.splice(rnd(pool.length), 1)[0].id, lane: LANES[rnd(3)] }));
      const rules: Rules = { rest: LANES[rnd(3)], list };
      const o = outcome(rules);
      if (o.kind !== "careful" && o.kind !== "light") continue;
      wins++;
      expect(o.hours).toBeLessThanOrEqual(HOURS);
      // A person always reads the cameras, the price and the wrong codes.
      for (const c of NEXT.filter((x) => x.flaw && !x.flaw.small && !x.flaw.ai)) expect(laneFor(c, rules)).toBe("person");
      expect(rules.rest).not.toBe("checks");
    }
    expect(wins / N).toBeLessThan(0.01);
  });
});

describe("overlap", () => {
  test("only both together clash", () => {
    expect(week({ longer: false, sooner: false }).clash).toBe(0);
    expect(week({ longer: true, sooner: false }).clash).toBe(0);
    expect(week({ longer: false, sooner: true }).clash).toBe(0);
    expect(week({ longer: true, sooner: true }).clash).toBe(2);
  });
});
