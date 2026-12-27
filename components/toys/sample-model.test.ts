import { expect, test } from "vitest";
import { READ, WEEKS, log, sampleSolved, week, type Mix } from "./sample-model";

const MIXES: Mix[] = ["random", "risky", "mixed"];

test("every week has 25 items, two wrong, and ten read", () => {
  for (const mix of MIXES)
    for (let n = 1; n <= WEEKS; n++) {
      const w = week(n, mix);
      expect(w).toHaveLength(25);
      expect(w.filter((x) => x.wrong)).toHaveLength(2);
      expect(w.filter((x) => x.read)).toHaveLength(READ);
    }
});

test("only the mix reaches the goal, and only after all ten weeks", () => {
  expect(MIXES.filter((m) => sampleSolved(log(m, WEEKS)))).toEqual(["mixed"]);
  expect(sampleSolved(log("mixed", WEEKS - 1))).toBe(false);
});

test("random misses the risky one in some weeks, and risky-only never sees the ordinary one", () => {
  expect(log("random", WEEKS).filter((w) => w.risky).length).toBeLessThan(WEEKS);
  expect(log("risky", WEEKS).some((w) => w.plain)).toBe(false);
});
