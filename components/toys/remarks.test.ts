import { describe, expect, it } from "vitest";
import { REAL, REMARKS, tally } from "./remarks-model";

const ALL = Array.from({ length: 2 ** REMARKS.length }, (_, n) => REMARKS.map((_, i) => !!(n & (1 << i))));

describe("ten comments on one small change", () => {
  it("has one comment that matters, past the middle, and one that's wrong", () => {
    expect(REMARKS.filter((r) => r.kind === "real")).toHaveLength(1);
    expect(REMARKS.filter((r) => r.kind === "wrong")).toHaveLength(1);
    expect(REAL).toBeGreaterThan(4);
  });
  it("misses the mistake if you skip them all, and costs over an hour if you fix them all", () => {
    expect(tally(REMARKS.map(() => false))).toMatchObject({ caught: false, minutes: 10 });
    expect(tally(REMARKS.map(() => true))).toMatchObject({ caught: true, minutes: 86 });
  });
  it("has one best set of answers, and most of its time still goes to reading the rest", () => {
    const best = ALL.filter((f) => tally(f).caught && tally(f).minutes <= 20);
    expect(best).toEqual([REMARKS.map((_, i) => i === REAL)]);
    expect(tally(best[0]).wasted).toBe(9);
  });
});
