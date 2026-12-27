import { describe, expect, test } from "vitest";
import { BUILDS, CASES, comments, ROWS, standing, TOOLS, type Rough } from "./p34-model";

describe("how rough", () => {
  test("only real words, a grey page and a draft label get all three comments on the question", () => {
    const wins: Rough[] = [];
    for (const words of ["vague", "real"] as const)
      for (const rest of ["finished", "grey"] as const)
        for (const label of ["off", "on"] as const)
          if (comments({ words, rest, label }).every((c) => c.about === "question")) wins.push({ words, rest, label });
    expect(wins).toEqual([{ words: "real", rest: "grey", label: "on" }]);
  });
});

describe("what would answer it", () => {
  test("each way of finding out is right exactly once", () => {
    expect(CASES.map((c) => c.answer).sort()).toEqual(TOOLS.map((t) => t.id).sort());
    for (const c of CASES) expect(c.wrong[c.answer]).toBeUndefined();
  });
});

describe("pin it down", () => {
  test("rows 2 and 3 are the only pair that leaves just the build you meant", () => {
    const pairs = ROWS.flatMap((a) => ROWS.filter((b) => b.id > a.id).map((b) => [a.id, b.id]));
    const wins = pairs.filter((p) => standing(new Set(p)).length === 1);
    expect(wins).toEqual([[2, 3]]);
    expect(standing(new Set([2, 3]))[0].meant).toBe(true);
  });
  test("the easy rows rule nothing out, and no single row is enough", () => {
    expect(standing(new Set([1, 4]))).toHaveLength(BUILDS.length);
    for (const r of ROWS) expect(standing(new Set([r.id])).length).toBeGreaterThan(1);
  });
});
