import { describe, expect, test } from "vitest";
import { HOURS, JOBS, later, passed, ROOM, toggle, type Decision, type JobId } from "./ownset-model";

const ALL: Decision[] = ["switch", "stay", "both"];
const good: JobId[] = ["thread", "tests", "outage", "errors", "tidy"];
const sets = (() => {
  const ids = JOBS.map((j) => j.id);
  const out: JobId[][] = [];
  const add = (from: number, set: JobId[]) => {
    if (set.length === ROOM) return void out.push(set);
    for (let i = from; i < ids.length; i++) add(i + 1, [...set, ids[i]]);
  };
  add(0, []);
  return out;
})();
const wins = (d: Decision) => sets.filter((s) => later(s, d).good).length / sets.length;

describe("own set", () => {
  test("there are two good endings, and each one costs something", () => {
    expect(ALL.filter((d) => later(good, d).good)).toEqual(["stay", "both"]);
    for (const d of ALL) expect(later(good, d).cost).toMatch(/\d|both/);
  });

  test("the decision alone never wins, and neither does a random set", () => {
    expect(sets).toHaveLength(252);
    expect(wins("switch")).toBe(0);
    expect(wins("both")).toBeLessThan(0.15);
    expect(wins("stay")).toBeLessThan(0.45);
  });

  test("only the hardest, the riskiest, the most common or the easiest tasks don't win", () => {
    const lazy: Record<string, JobId[]> = {
      hardest: ["rebuild", "riddle", "estimate", "records", "outage"],
      riskiest: ["outage", "records", "tests", "errors", "rebuild"],
      easiest: ["tidy", "verse", "errors", "riddle", "thread"],
    };
    for (const [name, set] of Object.entries(lazy)) for (const d of ALL) expect(later(set, d).good, `${name}, ${d}`).toBe(false);
    const common: JobId[] = ["tidy", "tests", "thread", "errors", "records"];
    expect(later([...common.slice(0, 4), "estimate"], "both").good).toBe(false);
    expect(later(common, "both").good).toBe(true);
  });

  test("every bad ending says what was missing, and good ones don't", () => {
    for (const s of sets) for (const d of ALL) expect(Boolean(later(s, d).hint)).toBe(!later(s, d).good);
  });

  test("the total can favor the worse tool", () => {
    const easy: JobId[] = ["riddle", "thread", "tidy", "verse", "errors"];
    expect([passed(easy, "now"), passed(easy, "next")]).toEqual([6, 9]);
    expect(later(easy, "switch").good).toBe(false);
  });

  test("the hours in the endings match the cards", () => {
    expect(HOURS).toEqual({ threads: 6, tests: 10 });
  });

  test("there's room for five", () => {
    expect(toggle(good, "verse")).toEqual(good);
    expect(toggle(good, "tidy")).toHaveLength(4);
  });
});
