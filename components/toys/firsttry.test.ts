import { describe, expect, it } from "vitest";
import { GUESSES, look, STEPS, timeOf, TOTAL, type StepId } from "./firsttry-model";

const every = Array.from({ length: 2 ** STEPS.length }, (_, n) => STEPS.filter((_, i) => n & (1 << i)).map((s): StepId => s.id));

describe("first try", () => {
  it("is won by exactly one of the 256 ways to mark it", () => {
    const wins = every.filter((m) => look(m).won);
    expect(wins).toEqual([GUESSES]);
  });
  it("isn't won by marking nothing or everything", () => {
    expect(look([])).toEqual({ found: 0, extra: 0, missed: 3, won: false });
    expect(look(STEPS.map((s) => s.id))).toEqual({ found: 3, extra: 5, missed: 0, won: false });
  });
  it("isn't won by marking the three that took longest", () => {
    const slow = [...STEPS].sort((a, b) => b.secs - a.secs).slice(0, 3).map((s) => s.id);
    expect(look(slow).found).toBe(0);
  });
  it("spent less than 30 seconds of 7 minutes on the guesses, and each needs something different", () => {
    expect(STEPS.filter((s) => s.needs).reduce((n, s) => n + s.secs, 0)).toBe(27);
    expect(TOTAL).toBe(407);
    expect(new Set(STEPS.flatMap((s) => s.needs?.kind ?? [])).size).toBe(3);
    expect([timeOf(20), timeOf(240)]).toEqual(["20 sec", "4 min"]);
  });
});
