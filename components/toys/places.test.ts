import { describe, expect, test } from "vitest";
import { headline, JOBS, judge, suits, WAYS, type WayId } from "./places-model";

const all = WAYS.map((w) => w.id);
const sets = Array.from({ length: 7 }, (_, n) => all.filter((_, i) => (n + 1) & (1 << i)));
const job = (id: string) => JOBS.find((j) => j.id === id)!;

describe("places toy", () => {
  test("every job has a good answer, and two of them have more than one", () => {
    expect(JOBS.map((j) => [j.id, suits(j)])).toEqual([
      ["reply", ["chat"]],
      ["match", ["app", "terminal"]],
      ["title", ["chat", "app", "terminal"]],
      ["page", ["app"]],
      ["night", ["terminal"]],
    ]);
  });
  test("giving the same answer every time gets one right at most", () => {
    for (const s of sets) expect(JOBS.filter((j) => judge(j, s).hit).length, s.join()).toBeLessThanOrEqual(1);
  });
  test("only the full set of good answers counts", () => {
    for (const j of JOBS) expect(sets.filter((s) => judge(j, s).hit)).toEqual([suits(j)]);
  });
  test("one good answer out of several isn't called wrong", () => {
    expect(headline(job("match"), ["app"])).toBe("That works, and so does the terminal");
    expect(headline(job("title"), ["chat"])).toBe("That works, and so do the app and the terminal");
    expect(headline(job("match"), ["chat", "app"] as WayId[])).toBe("Not quite: two of them suit this job");
    expect(headline(job("night"), ["terminal"])).toBe("Yes, only one suits this job");
  });
});
