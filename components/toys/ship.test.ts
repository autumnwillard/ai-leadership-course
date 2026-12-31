import { describe, expect, test } from "vitest";
import { allUnits, DAY, hours, timeFor, unitsOf, week, type Lane, type Lanes } from "./ship-model";

const LANES: Lane[] = [1, 2, 3];
/** Every way to cut and sort the five pull requests. */
const plays = [[], [3], [4], [3, 4]].flatMap((cuts) => {
  const units = allUnits(cuts);
  let all: Lanes[] = [{}];
  for (const u of units) all = all.flatMap((l) => LANES.map((x) => ({ ...l, [u.id]: x })));
  return all.map((lanes) => ({ cuts, lanes, ...week(units, lanes) }));
});
const wins = plays.filter((p) => p.win);

describe("ship toy", () => {
  test("the lesson's own answer wins, with time to spare", () => {
    const own = wins.find((p) => !p.cuts.includes(3) && p.lanes.typo === 1 && p.lanes.filter === 2 && p.lanes["move+color"] === 2 && p.lanes.link === 1);
    expect(own?.time).toBe(26);
    expect(own?.stricter).toBe(false);
  });
  test("every win cuts the trial from the link and keeps what can't be undone in lane 3", () => {
    expect(wins.length).toBeGreaterThan(1);
    for (const { cuts, lanes } of wins) {
      expect(cuts).toContain(4);
      expect([lanes.trial, lanes.notes]).toEqual([3, 3]);
      expect(lanes.filter).toBeGreaterThan(1);
      expect(lanes["move+color"] ?? lanes.move).toBeGreaterThan(1);
      expect(lanes.typo).toBeLessThan(3);
      expect(lanes.link).toBeLessThan(3);
    }
  });
  test("no week has more than two of the same problem, which is all the result line can say", () => {
    for (const p of plays) expect(Math.max(p.stuck, p.waits)).toBeLessThanOrEqual(2);
    for (const p of plays) expect(p.lasting).toBeLessThanOrEqual(2);
  });
  test("one lane for everything never wins", () => {
    for (const p of plays) if (new Set(Object.values(p.lanes)).size === 1) expect(p.win).toBe(false);
  });
  test("one choice that's a lane stricter still wins", () => {
    const own: Lanes = { typo: 1, filter: 2, notes: 3, "move+color": 2, link: 1, trial: 3 };
    for (const id of ["typo", "filter", "move+color", "link"]) expect(week(allUnits([4]), { ...own, [id]: own[id]! + 1 } as Lanes)).toMatchObject({ win: true, stricter: true });
  });
  test("the strictest lane for everything runs over Lena's day", () => {
    const units = allUnits([]);
    expect(timeFor(units, Object.fromEntries(units.map((u) => [u.id, 3])))).toBeGreaterThan(DAY);
  });
  test("cutting makes one unit per change, and hours read naturally", () => {
    expect(unitsOf(["link", "trial"], true).map((u) => u.id)).toEqual(["link", "trial"]);
    expect([0, 1, 4, 5, 26].map(hours)).toEqual(["0 hours", "¼ hour", "1 hour", "1¼ hours", "6½ hours"]);
  });
});
