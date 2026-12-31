import { expect, test } from "vitest";
import { DAYS, READ, day, log, sampleSolved, type Mix } from "./sample-model";

const MIXES: Mix[] = ["random", "risky", "mixed"];

test("every day has 25 items, two wrong, and ten read", () => {
  for (const mix of MIXES)
    for (let n = 1; n <= DAYS; n++) {
      const d = day(n, mix);
      expect(d).toHaveLength(25);
      expect(d.filter((x) => x.wrong)).toHaveLength(2);
      expect(d.filter((x) => x.read)).toHaveLength(READ);
    }
});

test("only the mix reaches the goal, and only after all ten days", () => {
  expect(MIXES.filter((m) => sampleSolved(log(m, DAYS)))).toEqual(["mixed"]);
  expect(sampleSolved(log("mixed", DAYS - 1))).toBe(false);
});

test("random misses the risky one on some days, and risky-only never sees the ordinary one", () => {
  expect(log("random", DAYS).filter((d) => d.risky).length).toBeLessThan(DAYS);
  expect(log("risky", DAYS).some((d) => d.plain)).toBe(false);
});
