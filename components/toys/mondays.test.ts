import { describe, expect, test } from "vitest";
import { LAST, mondays, THINGS, won, write, type ThingId } from "./mondays-model";

const ids = THINGS.map((t) => t.id);
const orders = (n: number, from: ThingId[] = ids): ThingId[][] => (n ? from.flatMap((id) => orders(n - 1, from.filter((x) => x !== id)).map((rest) => [id, ...rest])) : [[]]);

describe("five Mondays", () => {
  test("only the four things that help every week win, in any order", () => {
    const wins = orders(LAST).filter(won);
    expect(new Set(wins.map((w) => [...w].sort().join()))).toEqual(new Set(["example,rule,steps,who"]));
    expect(wins).toHaveLength(24);
  });
  test("each useful thing takes its own fix away for good, and nothing else", () => {
    for (const id of ["who", "steps", "rule", "example"] as const)
      for (let week = 1; week <= LAST; week++) {
        const before = write(week, []).lines.flatMap((l) => l.fix?.id ?? []);
        expect(write(week, [id]).lines.flatMap((l) => l.fix?.id ?? [])).toEqual(before.filter((x) => x !== id));
      }
  });
  test("the writing guide changes nothing, and the parking note adds a mistake every week after the first", () => {
    for (let week = 1; week <= LAST; week++) {
      expect(write(week, ["guide"])).toEqual(write(week, []));
      expect(write(week, ["parking"]).minutes).toBe(write(week, []).minutes + 1);
    }
  });
  test("the log shows one row for every Monday so far", () => {
    expect(mondays([])).toHaveLength(1);
    expect(mondays(["steps", "who", "example", "rule"]).map((m) => m.minutes)).toEqual([22, 11, 6, 2, 0]);
  });
});
