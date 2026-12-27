import { describe, expect, test } from "vitest";
import { judge, MAX_USE, MIN_CAP, MIN_USE, month, NO_CAP, perQuestion, type Tier } from "./cost-model";

describe("cost toy", () => {
  test("matches the lesson's numbers", () => {
    expect([20, 60, 150].map((u) => +perQuestion(u).toFixed(3))).toEqual([0.05, 0.06, 0.1]);
    expect(month(150, "same", NO_CAP).ai).toBeCloseTo(75);
    expect(month(150, "same", NO_CAP).left).toBeCloseTo(-35);
    expect(month(20, "same", NO_CAP).left).toBeCloseTo(35);
    expect(month(150, "mixed", NO_CAP).left).toBeCloseTo(-3.5);
    expect(month(150, "same", 60).left).toBeCloseTo(10);
    expect(month(150, "mixed", 60).ai).toBeCloseTo(17.4);
  });
  test("cost never falls as use rises", () => {
    for (const cap of [MIN_CAP, 60, NO_CAP]) for (let u = MIN_USE + 10; u <= MAX_USE; u += 10) expect(month(u, "same", cap).ai).toBeGreaterThan(month(u - 10, "same", cap).ai);
  });
  test("only the cheaper tier with a loose cap wins", () => {
    const wins: [Tier, number][] = [];
    for (const tier of ["same", "mixed"] as const) for (let cap = MIN_CAP; cap <= NO_CAP; cap += 10) if (judge(tier, cap).won) wins.push([tier, cap]);
    expect(wins).toEqual([["mixed", 120], ["mixed", 130]]);
  });
});
