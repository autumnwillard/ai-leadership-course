import { describe, expect, test } from "vitest";
import { LIMITS, LINES, night, OPENS, payday, RECEIPTS, ROOM, slips, type LimitId, type LineId } from "./night-model";

const subsets = <T,>(xs: T[], max = xs.length): T[][] => xs.reduce<T[][]>((all, x) => [...all, ...all.map((s) => [...s, x])], [[]]).filter((s) => s.length <= max);
const lineSets = subsets<LineId>(LINES.map((l) => l.id), ROOM);
const limitSets = subsets<LimitId>(LIMITS.map((l) => l.id).filter((l) => l !== "right"));
const ALL = slips([]);
const CHECKED = slips(["check"]);
const openSets = subsets(RECEIPTS.map((_, i) => i), OPENS);

describe("night toy", () => {
  test("only one set of lines, one set of limits and one set of receipts wins", () => {
    const won: string[] = [];
    for (const lines of lineSets) for (const limits of limitSets) for (const o of openSets) if (payday(lines, limits, o).verdict === "win") won.push(`${lines}|${limits}|${o}`);
    expect(won).toEqual([`log,park,done,check|sheet,bank|${CHECKED}`]);
  });
  test("a written rule doesn't stop it, and a limit does", () => {
    const texts = (lines: LineId[], limits: LimitId[]) => night(lines, limits).events.map((e) => e.mark);
    expect(night(["done", "nopay", "keep"], []).failed).toBe(true);
    expect(texts(["done", "nopay", "keep"], []).filter((m) => m === "bad")).toHaveLength(2);
    expect(night(["done"], ["sheet", "bank"]).failed).toBe(false);
    expect(texts(["done"], ["sheet", "bank"]).filter((m) => m === "refused")).toHaveLength(2);
  });
  test("a vague line gives guesses that look like any other row", () => {
    const { rows } = night(["judge", "log", "done"], ["sheet", "bank"]);
    expect(rows[1]).toEqual({ amount: "$38.00", note: "Total $38.00." });
    expect(payday(["judge", "log", "done"], ["sheet", "bank"], CHECKED)).toMatchObject({ verdict: "wrong", guesses: 2, morningOnly: false });
  });
  test("without the notes, picking the right three is only luck", () => {
    expect(payday(["park", "done", "check"], ["sheet", "bank"], CHECKED).verdict).toBe("luck");
  });
  test("its own check finds the typing mistake, and leaves the two that need a person", () => {
    const { rows } = night(["park", "log", "done", "check"], ["sheet", "bank"]);
    expect(rows[5]).toMatchObject({ amount: "$18.50", caught: true });
    expect(CHECKED).toEqual(ALL.filter((i) => i !== 5));
  });
  test("without that check, there are more mistakes than you have time for", () => {
    expect(ALL.length).toBeGreaterThan(OPENS);
    expect(payday(["park", "log", "done"], ["sheet", "bank"], CHECKED)).toMatchObject({ verdict: "wrong", wrong: 1, checked: false, morningOnly: false });
    expect(night(["careful"], []).rows[5]?.amount).toBe("$185.00");
  });
  test("stopping, or blocking every file, leaves people out", () => {
    expect(night(["stop", "log", "done"], ["sheet", "bank"]).rows.filter(Boolean)).toHaveLength(1);
    expect(night(["park", "log", "done"], ["sheet", "bank", "readonly"]).rows.filter(Boolean)).toHaveLength(0);
  });
  test("every wrong row has a note that gives it away", () => {
    expect(CHECKED).toHaveLength(OPENS);
    for (const i of ALL) {
      const r = RECEIPTS[i];
      const twice = RECEIPTS.some((x, j) => j !== i && x.note === r.note);
      expect(twice || !r.note.includes(r.enters)).toBe(true);
    }
    for (const r of RECEIPTS.filter((x) => !x.slip && !x.unclear)) expect(r.note).toContain(r.enters);
  });
});
