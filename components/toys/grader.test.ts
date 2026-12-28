import { describe, expect, test } from "vitest";
import { badFirst, FAIL, FIRST, grade, LOOK, NEW, score, truth, why, type Rule } from "./grader-model";

const rules: Rule[] = LOOK.flatMap((l) => FAIL.map((f) => ({ look: l.id, fail: f.id })));
const perfect = (set: typeof FIRST) => rules.filter((r) => score(set, r).perfect).map((r) => `${r.look}+${r.fail}`);

describe("grader toy", () => {
  test("the first grader agrees on most answers and misses most of the bad ones", () => {
    const s = score(FIRST);
    expect([s.percent, s.missed.length, s.bad, s.tooStrict.length]).toEqual([75, 2, 3, 0]);
  });
  test("two rules look perfect on the first set, and only one still is on new answers", () => {
    expect(perfect(FIRST)).toEqual(["every+any", "cafe+any"]);
    expect(perfect(NEW)).toEqual(["every+any"]);
  });
  test("the rule written for the first set misses every bad answer in the new one", () => {
    const s = score(NEW, { look: "cafe", fail: "any" });
    expect(s.missed).toHaveLength(s.bad);
  });
  test("a rule that's too strict misses nothing but fails good answers, in both sets", () => {
    for (const set of [FIRST, NEW]) {
      const s = score(set, { look: "every", fail: "strict" });
      expect(s.missed).toHaveLength(0);
      expect(s.tooStrict.length).toBeGreaterThan(1);
    }
  });
  test("every imperfect result gets a reason, and a perfect one gets none", () => {
    for (const set of [FIRST, NEW]) for (const r of rules) expect(why(set, r) === "").toBe(score(set, r).perfect);
  });
  test("every bad new answer says what it does to a visitor", () => {
    for (const a of NEW) expect(!!a.harm).toBe(truth(a) === "fail");
    expect(badFirst(NEW).map(truth).lastIndexOf("fail")).toBe(2);
    expect(grade(FIRST[5])).toBe("fail");
  });
});
