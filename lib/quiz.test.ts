import { describe, expect, it } from "vitest";
import type { QuizQuestion } from "./content";
import { gradeQuestion, initialRankOrder, summarizeRun } from "./quiz";

const base = { objective: "o1", prompt: "?", explain: "." };
const single: QuizQuestion = {
  ...base,
  id: "s",
  type: "single",
  options: [{ text: "a", correct: false }, { text: "b", correct: true }],
};
const multi: QuizQuestion = {
  ...base,
  id: "m",
  type: "multi",
  options: [{ text: "a", correct: true }, { text: "b", correct: false }, { text: "c", correct: true }],
};
const rank: QuizQuestion = {
  ...base,
  objective: "o2",
  id: "r",
  type: "rank",
  items: [{ text: "best" }, { text: "mid" }, { text: "mid2" }, { text: "worst" }],
};

describe("gradeQuestion", () => {
  it("grades single best answer", () => {
    expect(gradeQuestion(single, 1)).toBe(true);
    expect(gradeQuestion(single, 0)).toBe(false);
    expect(gradeQuestion(single, [1])).toBe(false);
  });

  it("grades select-all-that-apply as an exact set", () => {
    expect(gradeQuestion(multi, [2, 0])).toBe(true);
    expect(gradeQuestion(multi, [0])).toBe(false);
    expect(gradeQuestion(multi, [0, 1, 2])).toBe(false);
  });

  it("grades ranking on best first and worst last", () => {
    expect(gradeQuestion(rank, [0, 2, 1, 3])).toBe(true);
    expect(gradeQuestion(rank, [1, 0, 2, 3])).toBe(false);
    expect(gradeQuestion(rank, [0, 1, 3, 2])).toBe(false);
  });
});

describe("initialRankOrder", () => {
  it("is deterministic, a permutation, and never already correct", () => {
    for (const n of [3, 4, 5, 6]) {
      for (const id of ["a", "b", "u1.q.review-order", "x-y-z", "q7"]) {
        const order = initialRankOrder(id, n);
        expect(order).toEqual(initialRankOrder(id, n));
        expect([...order].sort()).toEqual(Array.from({ length: n }, (_, i) => i));
        expect(gradeQuestion({ ...rank, items: rank.items.slice(0, 1).concat(Array(n - 1).fill({ text: "x" })) }, order)).toBe(false);
      }
    }
  });
});

describe("summarizeRun", () => {
  it("scores the run and breaks it down by objective", () => {
    const s = summarizeRun([single, multi, rank], { s: true, m: false, r: true }, 0.8);
    expect(s).toMatchObject({ correct: 2, total: 3, passed: false });
    expect(s.byObjective).toEqual([
      { objective: "o1", correct: 1, total: 2 },
      { objective: "o2", correct: 1, total: 1 },
    ]);
    expect(summarizeRun([single], { s: true }, 0.8).passed).toBe(true);
  });
});
