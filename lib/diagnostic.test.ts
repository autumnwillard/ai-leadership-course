import { describe, expect, it } from "vitest";
import { recommendModules, startHere, type DiagnosticAnswer } from "./diagnostic";

const questions = [
  { id: "q1", informs: ["a", "b"] },
  { id: "q2", informs: ["a", "c"] },
  { id: "q3", informs: ["b", "c"] },
  { id: "q4", informs: ["d"] },
];
const order = ["a", "b", "c", "d", "e"];
const right = (confidence: DiagnosticAnswer["confidence"] = "sure"): DiagnosticAnswer => ({ correct: true, confidence });
const wrong = (confidence: DiagnosticAnswer["confidence"] = "unsure"): DiagnosticAnswer => ({ correct: false, confidence });

const rec = (answers: Record<string, DiagnosticAnswer>) =>
  Object.fromEntries(recommendModules(questions, answers, order).map((r) => [r.moduleId, r.recommendation]));

describe("recommendModules", () => {
  it("suggests a skip only with two or more right answers and no guesses", () => {
    expect(rec({ q1: right(), q2: right("unsure"), q3: right(), q4: right() })).toEqual({
      a: "skip",
      b: "skip",
      c: "skip",
      d: "planned", // one question is not enough evidence to skip
    });
    expect(rec({ q1: right("guess"), q2: right(), q3: right() }).a).toBe("planned");
  });

  it("prioritizes a confident miss, or half or more wrong", () => {
    expect(rec({ q1: wrong("sure"), q2: right(), q3: right() })).toMatchObject({ a: "prioritize", b: "prioritize", c: "skip" });
    expect(rec({ q1: wrong(), q2: right(), q3: right() })).toMatchObject({ a: "prioritize", b: "prioritize" });
  });

  it("returns course order and leaves out modules nothing informed", () => {
    const readings = recommendModules(questions, { q3: wrong(), q1: right() }, order);
    expect(readings.map((r) => r.moduleId)).toEqual(["a", "b", "c"]);
    expect(readings.find((r) => r.moduleId === "b")).toMatchObject({ correct: 1, total: 2 });
  });

  it("picks the first module to prioritize as the place to start, else the first planned", () => {
    expect(startHere(recommendModules(questions, { q1: right(), q2: right(), q3: wrong("sure") }, order))).toBe("b");
    expect(startHere(recommendModules(questions, { q1: right(), q2: right(), q3: right(), q4: right() }, order))).toBe("d");
    expect(startHere([])).toBeUndefined();
  });
});
