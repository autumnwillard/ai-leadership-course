import { describe, expect, it } from "vitest";
import { computeMastery, labEvidence, levelCounts, type Evidence } from "./mastery";

const DAY = 24 * 60 * 60 * 1000;
const T0 = new Date("2026-11-01T10:00:00Z");
const at = (days: number) => new Date(T0.getTime() + days * DAY);
const ev = (days: number, correct: boolean, confidence: Evidence["confidence"] = "sure", source: Evidence["source"] = "quiz"): Evidence => ({
  at: at(days),
  correct,
  confidence,
  source,
});

describe("computeMastery", () => {
  it("is Not started with no evidence", () => {
    const m = computeMastery([], T0);
    expect(m.level).toBe(0);
    expect(m.label).toBe("Not started");
    expect(m.checkDue).toBe(false);
  });

  it("is Attempted after a wrong answer", () => {
    expect(computeMastery([ev(0, false)], at(0)).level).toBe(1);
  });

  it("is Familiar after one correct answer (not enough evidence for Proficient)", () => {
    expect(computeMastery([ev(0, true)], at(0)).label).toBe("Familiar");
  });

  it("is Proficient after two correct quiz answers", () => {
    const m = computeMastery([ev(0, true), ev(0, true)], at(0));
    expect(m.label).toBe("Proficient");
    expect(m.firstProficientAt).toEqual(at(0));
  });

  it("doesn't reach Proficient on correct guesses alone", () => {
    const m = computeMastery([ev(0, true, "guess"), ev(0, true, "guess"), ev(0, true, "guess")], at(0));
    expect(m.level).toBe(2);
  });

  it("counts confident-wrong answers against more strongly than guesses", () => {
    const base = [ev(0, true), ev(0, true), ev(0, true), ev(0, true)];
    const guessWrong = computeMastery([...base, ev(0, false, "guess")], at(0));
    const sureWrong = computeMastery([...base, ev(0, false, "sure")], at(0));
    expect(sureWrong.score).toBeLessThan(guessWrong.score);
    expect(guessWrong.level).toBe(3); // 4/5 = 80%
    expect(sureWrong.level).toBe(2); // 4/5.5 ≈ 73%
    expect(sureWrong.confidentMisses).toBe(1);
  });

  it("weights recent answers more than old ones", () => {
    const oldWrongNewRight = computeMastery([ev(0, false), ev(100, true)], at(100));
    const oldRightNewWrong = computeMastery([ev(0, true), ev(100, false)], at(100));
    expect(oldWrongNewRight.score).toBeGreaterThan(oldRightNewWrong.score);
  });

  it("needs a spaced correct answer at least a day after Proficient for Mastered", () => {
    const sameDay = computeMastery([ev(0, true), ev(0, true), ev(0.5, true)], at(0.5));
    expect(sameDay.level).toBe(3);
    const spaced = computeMastery([ev(0, true), ev(0, true), ev(2, true)], at(2));
    expect(spaced.label).toBe("Mastered");
  });

  it("doesn't award Mastered for a spaced guess", () => {
    expect(computeMastery([ev(0, true), ev(0, true), ev(2, true, "guess")], at(2)).level).toBe(3);
  });

  it("flags a spaced check as due once a Proficient objective is a day old", () => {
    const events = [ev(0, true), ev(0, true)];
    expect(computeMastery(events, at(0.5)).checkDue).toBe(false);
    expect(computeMastery(events, at(1.5)).checkDue).toBe(true);
  });

  it("decays over time and reports the drop", () => {
    const events = [ev(0, true), ev(0, true)];
    const later = computeMastery(events, at(40));
    expect(later.level).toBe(2);
    expect(later.peak).toBe(3);
    expect(later.checkDue).toBe(true);
    // It never falls below Attempted once practiced.
    expect(computeMastery(events, at(2000)).level).toBe(1);
  });

  it("decays more slowly after spaced practice", () => {
    const crammed = [ev(0, true), ev(0, true), ev(0, true)];
    const spaced = [ev(0, true), ev(3, true), ev(10, true)];
    const crammedLater = computeMastery(crammed, at(70));
    const spacedLater = computeMastery(spaced, at(80));
    expect(spacedLater.level).toBeGreaterThan(crammedLater.level);
    expect(spacedLater.level).toBe(4);
  });

  it("accepts review answers as spaced evidence", () => {
    const m = computeMastery([ev(0, true), ev(0, true), ev(3, true, "sure", "review")], at(3));
    expect(m.level).toBe(4);
  });

  it("weights lesson checks less than quiz answers", () => {
    const checks = computeMastery([ev(0, true, "sure", "check"), ev(0, true, "sure", "check")], at(0));
    expect(checks.evidence).toBeCloseTo(1.5);
    expect(checks.level).toBe(3);
    expect(computeMastery([ev(0, true, "sure", "check")], at(0)).level).toBe(2);
  });

  it("ignores events in the future", () => {
    expect(computeMastery([ev(5, true)], at(0)).level).toBe(0);
  });
});

describe("labEvidence", () => {
  it("counts only labs that worked", () => {
    expect(labEvidence("worked", T0)).toMatchObject({ correct: true, source: "lab" });
    expect(labEvidence("failed", T0)).toBeNull();
    expect(labEvidence("partly", T0)).toBeNull();
  });
});

describe("levelCounts", () => {
  it("counts levels", () => {
    expect(levelCounts([0, 0, 3, 4])).toEqual({ 0: 2, 1: 0, 2: 0, 3: 1, 4: 1 });
  });
});
