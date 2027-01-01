import { describe, expect, test } from "vitest";
import { explain, isGood, nextThree, ROUNDS, thisWeek, wins, type Files, type LineId, type RoundId } from "./source-model";

/** Every combination of crossed-out lines and added line. */
function all(round: RoundId): Files[] {
  const ids = [...ROUNDS[round].claude, ...ROUNDS[round].howto].map((l) => l.id);
  const cuts = ids.reduce<LineId[][]>((acc, id) => [...acc, ...acc.map((c) => [...c, id])], [[]]);
  return cuts.flatMap((cut) => [null, ...ROUNDS[round].extras.map((e) => e.id)].map((add) => ({ cut, add })));
}
const pattern = (round: RoundId, f: Files) => nextThree(round, f).map(isGood);

describe("source toy", () => {
  test("round 1 is won only by crossing out the wrong line, and nothing else", () => {
    const won = all(0).filter((f) => wins(0, f));
    expect(won.map((f) => f.cut)).toEqual([["side"], ["side"], ["side"]]);
  });
  test("round 2 is won only by asking for what was missing, with every line kept", () => {
    expect(all(1).filter((f) => wins(1, f))).toEqual([{ cut: [], add: "bring" }]);
  });
  test("a line that contradicts the wrong one works some of the time", () => {
    expect(pattern(0, { cut: [], add: "door" })).toEqual([true, false, true]);
    expect(pattern(0, { cut: [], add: "careful" })).toEqual([false, true, false]);
  });
  test("copying today's answer lasts until the answer changes", () => {
    expect(pattern(1, { cut: [], add: "cap" })).toEqual([true, true, false]);
  });
  test("round 3 is won by taking out the old rule, or by naming the job it doesn't cover", () => {
    const won = all(2).filter((f) => wins(2, f));
    expect(won.filter((f) => f.cut.length)).toHaveLength(4);
    expect(won.filter((f) => f.cut.length).every((f) => f.cut.join() === "ask")).toBe(true);
    expect(won.filter((f) => !f.cut.length)).toEqual([{ cut: [], add: "draft" }]);
  });
  test("a vague line against the old rule works some of the time, and urgency never does", () => {
    expect(pattern(2, { cut: [], add: "bother" })).toEqual([false, true, false]);
    expect(pattern(2, { cut: [], add: "noon" })).toEqual([false, false, false]);
  });
  test("correcting this week's email fixes that one and nothing after it", () => {
    for (const r of [0, 1, 2] as const) {
      expect(isGood(thisWeek(r, false))).toBe(false);
      expect(isGood(thisWeek(r, true))).toBe(true);
      expect(pattern(r, { cut: [], add: null })).toEqual([false, false, false]);
      if (r < 2) expect(explain(r, { cut: [], add: null }, true)).toContain("you can't count on that fix");
    }
  });
  test("crossing out a useful line is named as the reason", () => {
    for (const r of [0, 1] as const)
      for (const id of ["tone", "howto", "facts", "who", "when"] as const) expect(explain(r, { cut: [id], add: null }, false), id).toContain("You crossed out something the agent needed");
    for (const id of ["tone", "howto", "facts", "who", "when", "list"] as const) expect(explain(2, { cut: ["ask", id], add: null }, false), id).toContain("You crossed out something the agent needed");
  });
});
