import { describe, expect, test } from "vitest";
import { ANSWERS, FAILS, FIRST, gradedRight, PILES, verdictOf } from "./outputs-model";

describe("outputs toy", () => {
  test("six pass and six fail, in piles of 3, 2 and 1", () => {
    expect(ANSWERS).toHaveLength(12);
    expect(FAILS.map((a) => a.id)).toEqual(["a1", "a3", "a4", "a7", "a9", "a10"]);
    expect(PILES.map((p) => FAILS.filter((a) => a.pile === p.id).length)).toEqual([3, 2, 1]);
  });
  test("passing everything gets half of them right", () => {
    expect(gradedRight(Object.fromEntries(ANSWERS.map((a) => [a.id, "pass"])))).toBe(6);
    expect(gradedRight(Object.fromEntries(ANSWERS.map((a) => [a.id, verdictOf(a)])))).toBe(12);
  });
  test("the first fix is the smallest pile", () => {
    expect(FAILS.filter((a) => a.pile === FIRST)).toHaveLength(1);
  });
});
