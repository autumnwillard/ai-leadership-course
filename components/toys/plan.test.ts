import { describe, expect, test } from "vitest";
import { DAYS, FAMILIES, goodTexts, harm, LINES, mistakes, RIGHT, saved, spread, START, textFor, type Plan } from "./plan-model";

const ALL: Plan[] = LINES.reduce<Plan[]>((ps, l) => ps.flatMap((p) => [0, 1, 2].map((v) => ({ ...p, [l.id]: v }))), [START]);

describe("plan toy", () => {
  test("only one of the 729 plans gets every text right", () => {
    expect(ALL).toHaveLength(729);
    expect(ALL.filter((p) => goodTexts(p) === FAMILIES)).toEqual([RIGHT]);
  });
  test("three lines are wrong and three are fine, so neither approving it nor changing everything works", () => {
    expect(LINES.filter((l) => l.right !== 0).map((l) => l.id)).toEqual(["days", "time", "help"]);
    expect(goodTexts(START)).toBe(0);
    for (const l of LINES.filter((x) => x.right === 0)) for (const v of [1, 2]) expect(goodTexts({ ...RIGHT, [l.id]: v })).toBeLessThan(FAMILIES);
  });
  test("each assumption repeats across the families it reaches, and that's what a fix saves", () => {
    expect([spread(START, "days"), spread(START, "time"), spread(START, "help")]).toEqual([4, 8, 12]);
    expect([saved(RIGHT, "days"), saved(RIGHT, "time"), saved(RIGHT, "help")]).toEqual([4, 8, 12]);
    expect(saved(RIGHT, "who")).toBe(0);
  });
  test("every mistake shows up in the text it's blamed on, and can be explained", () => {
    for (const p of ALL)
      for (const d of DAYS)
        for (const id of mistakes(p, d, 0)) {
          expect(harm(p, id).length).toBeGreaterThan(20);
          if (id !== "who") expect(textFor(p, d).some((s) => s.from.includes(id))).toBe(true);
        }
  });
});
