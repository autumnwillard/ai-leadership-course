import { describe, expect, test } from "vitest";
import { LINES, START, wrongLines, type Level } from "./claims-model";

const LEVELS: Level[] = [0, 1, 2];
const all = LEVELS.flatMap((a) => LEVELS.flatMap((b) => LEVELS.flatMap((c) => LEVELS.map((d) => [a, b, c, d]))));

describe("claims toy", () => {
  test("only one of the 81 versions wins: each line as strong as its evidence", () => {
    expect(all.filter((l) => !wrongLines(l).length)).toEqual([LINES.map((l) => l.fit)]);
  });
  test("no single setting works for every line", () => {
    for (const l of LEVELS) expect(wrongLines([l, l, l, l]).length).toBeGreaterThan(1);
    expect(wrongLines(START)).toHaveLength(3);
  });
  test("you can't win by reading the reactions alone", () => {
    // The weakest wording that everyone still acts on is a guess about money.
    const lowest = LINES.map((l) => l.acts.indexOf(true) as Level);
    expect(wrongLines(lowest).map((w) => w.i)).toEqual([2]);
    // A claim that's too strong always looks fine until it's sent.
    for (const l of LINES) for (const v of LEVELS) if (v > l.fit) expect(l.acts[v]).toBe(true);
  });
  test("believing the agent whenever it backed down loses, and so does never believing it", () => {
    const fit = LINES.map((l) => l.fit);
    const argued = LINES.flatMap((l, i) => (l.chat.length > 1 ? [i] : []));
    expect(argued.filter((i) => fit[i] === 2)).toEqual([1]);
    expect(argued.filter((i) => fit[i] < 2)).toEqual([2, 3]);
  });
  test("every wrong setting has a consequence", () => {
    for (const l of all) for (const w of wrongLines(l)) expect(w.why.length).toBeGreaterThan(40);
  });
});
