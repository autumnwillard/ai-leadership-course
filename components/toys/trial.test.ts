import { describe, expect, it } from "vitest";
import { attempt, cost, EACH, ending, flaws, NEED, PAIRS, rightIn, START, tries, truth, weekLater, type Design } from "./trial-model";

const all: Design[] = (["easy", "usual", "all"] as const).flatMap((jobs) =>
  (["pick", "half", "swap", "both"] as const).flatMap((who) =>
    (["asis", "even"] as const).flatMap((setup) => (["felt", "finished", "lasted"] as const).map((count) => ({ jobs, who, setup, count }))),
  ),
);
const [first, second] = PAIRS;
const fair = { jobs: "usual", setup: "even", count: "lasted" } as const;

describe("test the two agents", () => {
  it("has exactly two good designs, and they cost different things", () => {
    const good = all.filter((d) => ["cheap", "sure"].includes(ending(d)));
    expect(good).toEqual([{ ...fair, who: "swap" }, { ...fair, who: "both" }]);
    expect(good.map(cost)).toEqual([6, 32]);
    expect(good.map((d) => [rightIn(first, d), rightIn(second, d)])).toEqual([[9, 8], [10, 10]]);
  });

  it("Robin's test picks the wrong agent every time, by a lot", () => {
    for (const t of tries(first, START)) {
      expect(t.says).toBe("b");
      expect(t.lead).toBeGreaterThanOrEqual(10);
    }
    expect(rightIn(second, START)).toBe(0);
  });

  it("testing everything stops the gates, however careful the rest is", () =>
    expect(all.filter((d) => d.jobs === "all").every((d) => ending(d) === "gates")).toBe(true));

  it("halving the team isn't biased, but luck decides too often", () => {
    const d = { ...fair, who: "half" } as const;
    expect(flaws(d)).toEqual(["half"]);
    expect([rightIn(first, d), rightIn(second, d)]).toEqual([7, 6]);
    expect(new Set(tries(second, d).map((t) => t.says)).size).toBe(3); // the same test gives all three answers
  });

  it("names a flaw exactly when a design without the gate code fails", () => {
    for (const d of all.filter((x) => x.jobs === "usual" || x.jobs === "easy")) expect(flaws(d).length > 0).toBe(ending(d) === "wrong");
  });

  it("one flaw is enough to spoil a fair test", () => {
    for (const change of [{ jobs: "easy" }, { count: "felt" }, { count: "finished" }, { who: "pick" }, { setup: "asis" }] as Partial<Design>[])
      expect(Math.min(...PAIRS.map((p) => rightIn(p, { ...fair, who: "swap", ...change } as Design))), JSON.stringify(change)).toBeLessThan(NEED);
  });

  it("keeps every count possible", () => {
    for (const p of PAIRS)
      for (const d of all) {
        const cap = d.jobs === "easy" ? [30, 0] : [12, 18];
        for (const t of [...tries(p, d), weekLater(p, d)])
          for (const s of [t.a, t.b]) {
            expect(s.small + s.big).toBe(s.all);
            expect(s.small).toBeGreaterThanOrEqual(0);
            expect(s.big).toBeGreaterThanOrEqual(0);
            expect(s.small).toBeLessThanOrEqual(cap[0]);
            expect(s.big).toBeLessThanOrEqual(cap[1]);
          }
        const now = attempt(p, d, 0);
        if (d.count === "finished") expect(weekLater(p, d).b.all).toBeLessThanOrEqual(now.b.all);
      }
    expect(EACH).toBe(30);
  });

  it("has a card with a clear winner, and one without", () => {
    expect(truth(first)).toEqual({ a: 25, b: 18, lead: -7 });
    expect(truth(second)).toEqual({ a: 21, b: 21, lead: 0 });
  });
});
