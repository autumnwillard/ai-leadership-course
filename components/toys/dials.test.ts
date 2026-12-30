import { describe, expect, test } from "vitest";
import { BUDGET, costOf, EFFORTS, isFast, isGood, JOBS, keyOf, MODELS, month, rightOf, START, startSettings, startTested, TESTS, total, type Job, type Setting, type Settings, type Tested } from "./dials-model";

const ALL: Setting[] = MODELS.flatMap((_, m) => EFFORTS.map((_, e): Setting => [m, e]));
const everything: Tested = { label: ALL.map(keyOf), help: ALL.map(keyOf), contract: ALL.map(keyOf), summary: ALL.map(keyOf) };
const [label, help, contract, summary] = JOBS;
const BEST: Settings = { label: [0, 0], help: [1, 0], contract: [2, 2], summary: [1, 2] };

/** Every way to set all four jobs that wins when everything has been tested. */
const wins: Settings[] = ALL.flatMap((a) => ALL.flatMap((b) => ALL.flatMap((c) => ALL.map((d) => ({ label: a, help: b, contract: c, summary: d }))))).filter((s) => month(s, everything).won);
const used = (id: keyof Settings) => [...new Set(wins.map((w) => keyOf(w[id])))].sort();
/** How many tests it takes to reach a setting that works, trying them in this order. */
const tries = (j: Job, order: Setting[]) => order.filter((s) => isFast(j, s)).findIndex((s) => isGood(j, s)) + 1;

describe("dials toy", () => {
  test("where the team starts is good, but too slow for live help and far over budget", () => {
    const r = month(startSettings(), startTested());
    expect(r.lines.map((l) => l.ok)).toEqual([true, false, true, true]);
    expect(total(startSettings())).toBeGreaterThan(BUDGET * 9);
  });
  test("the cheapest good settings win, and are the cheapest", () => {
    expect(month(BEST, everything).won).toBe(true);
    for (const j of JOBS) for (const s of ALL) if (isGood(j, s) && isFast(j, s)) expect(costOf(j, s)).toBeGreaterThanOrEqual(costOf(j, BEST[j.id]));
  });
  test("each job wins only with the kind of setting it needs", () => {
    expect(wins.length).toBeLessThan(20);
    expect(used("label").every((k) => k[0] !== "2")).toBe(true); // never the strongest model
    expect(used("help")).toEqual(["10"]); // only one is both fast and right
    expect(used("contract")).toEqual(["22", "23"]); // only the strongest, working hard
    expect(used("summary")).toEqual(["12", "21"]); // more effort on the middle model, or a stronger model
  });
  test("for summaries, more effort on the middle model does as well as moving up, for less", () => {
    expect(rightOf(summary, [1, 2])).toBe(rightOf(summary, [2, 1]));
    expect(costOf(summary, [1, 2])).toBeLessThan(costOf(summary, [2, 1]));
  });
  test("no single setting works for every job", () => {
    for (const s of ALL) expect(month({ label: s, help: s, contract: s, summary: s }, everything).won).toBe(false);
  });
  test("going up or down one step at a time runs out of tests", () => {
    const byCost = (j: Job) => [...ALL].sort((a, b) => costOf(j, a) - costOf(j, b));
    expect(JOBS.reduce((n, j) => n + tries(j, byCost(j)), 0)).toBeGreaterThan(TESTS);
    // From the top, live help alone needs one test, but the others go through every good setting.
    const down = (j: Job) => byCost(j).reverse().filter((s) => isFast(j, s) && costOf(j, s) >= costOf(j, BEST[j.id]) && keyOf(s) !== keyOf(START)).length;
    expect(JOBS.reduce((n, j) => n + down(j), 0)).toBeGreaterThan(TESTS);
  });
  test("a careful player has tests to spare for a few wrong turns", () => {
    // small for labels, small then middle for help, one step down for contracts, middle twice for summaries
    const path: Tested = { label: ["00"], help: ["00", "10"], contract: ["21", "22"], summary: ["11", "12"] };
    expect(Object.values(path).flat().length).toBeLessThanOrEqual(TESTS);
    expect(month(BEST, path).won).toBe(true);
  });
  test("the right settings don't win if you guessed them", () => {
    const r = month(BEST, startTested());
    expect(r.won).toBe(false);
    expect(r.lines[0].text).toContain("hadn't tested");
  });
  test("prices and scores never go down as a dial goes up", () => {
    for (const j of JOBS) for (const [m, e] of ALL) {
      if (m) expect(rightOf(j, [m, e])).toBeGreaterThanOrEqual(rightOf(j, [m - 1, e]));
      if (e) expect(rightOf(j, [m, e])).toBeGreaterThanOrEqual(rightOf(j, [m, e - 1]));
      if (e) expect(costOf(j, [m, e])).toBeGreaterThan(costOf(j, [m, e - 1]));
    }
    expect([label, help, contract, summary].map((j) => costOf(j, START))).toEqual([2400, 4000, 320, 2000]);
  });
});
