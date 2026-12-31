import { describe, expect, it } from "vitest";
import { ASKED, BEFORE, day, ending, FIXES, GOAL, isAsked, longest, lookAt, WEEKS, type Door, type FixId } from "./doors-model";

const REAL = FIXES.map((f) => f.id).filter((f) => f !== "none");
/** Every choice of fixes for the four weeks, "none" included, in every order. A fix can only be made once. */
function plans(done: FixId[] = []): FixId[][] {
  if (ending(done) !== "going") return [done];
  return [...REAL.filter((f) => !done.includes(f)), "none" as const].flatMap((f) => plans([...done, f]));
}
const ALL = plans();
const won = (p: FixId[]) => ["fewer", "all"].includes(ending(p));

describe("three doors, four weeks", () => {
  it("starts worse than before the agents, with the pile at reading", () => {
    const d = day([]);
    expect(d).toMatchObject({ made: BEFORE.made * 3, out: BEFORE.made, askedOut: 4 });
    expect(d.askedOut).toBeLessThan(BEFORE.asked);
    expect(longest(d)).toBe("read");
  });
  it("moves the pile to the tests, and then to putting changes together", () => {
    expect(longest(day(["ai"]))).toBe("test");
    expect(longest(day(["ai", "flaky"]))).toBe("join");
  });
  it("does nothing for clinics when you fix a door that isn't holding things up", () => {
    for (const f of ["computers", "flaky", "line"] as const) expect(day([f]).askedOut).toBe(4);
    expect(day(["ai", "computers"]).out - day(["ai"]).out).toBeLessThanOrEqual(1);
  });
  it("keeps every change somewhere, and never waits below zero", () => {
    for (const p of ALL) {
      const d = day(p);
      expect(Math.min(...Object.values(d.waiting), d.out)).toBeGreaterThanOrEqual(0);
      expect(d.waiting.read + d.waiting.test + d.waiting.join + d.out).toBe(d.made);
      const marks = Array.from({ length: d.made }, (_, i) => isAsked(d, i));
      expect(marks.filter(Boolean)).toHaveLength(d.asked);
      expect(marks.slice(0, d.out).filter(Boolean)).toHaveLength(d.askedOut);
    }
  });
  it("loses if you do nothing, only add readers, buy your way out, or stop reading", () => {
    expect(ending(["none", "none", "none", "none"])).toBe("stuck");
    expect(ending(["ai", "second", "small", "none"])).toBe("stuck");
    expect(ending(["ai", "second", "computers", "small"])).toBe("stuck");
    expect(ALL.filter((p) => p.includes("skip") && won(p))).toEqual([]);
  });
  it("needs reliable tests and something about reading in every win", () => {
    for (const p of ALL.filter(won)) {
      expect(p).toContain("flaky");
      expect(p.some((f) => ["ai", "second", "small"].includes(f))).toBe(true);
    }
  });
  it("can be won with everything the agents make, or by making less, and mostly isn't by chance", () => {
    const sets = (kind: string) => new Set(ALL.filter((p) => ending(p) === kind).map((p) => [...p].sort().join()));
    expect(sets("all")).toEqual(new Set(["ai,flaky,line,small", "ai,flaky,line,second"]));
    expect(sets("fewer").size).toBeGreaterThan(2);
    expect(Math.min(...ALL.filter(won).map((p) => p.length))).toBe(3);
    // The chance of winning with a random fix each week, from the eight that do something.
    const chance = (done: FixId[]): number => {
      const e = ending(done);
      if (e !== "going") return won(done) ? 1 : 0;
      const left = REAL.filter((f) => !done.includes(f));
      return left.reduce((sum, f) => sum + chance([...done, f]), 0) / left.length;
    };
    expect(chance([])).toBeLessThan(0.25);
  });
  it("shows a waiting change wherever something is waiting", () => {
    for (const p of ALL) for (const door of ["read", "test", "join"] as Door[]) if (day(p).waiting[door]) expect(lookAt(door, p).length).toBeGreaterThan(0);
    expect(GOAL).toBeLessThan(ASKED);
    expect(WEEKS).toBe(4);
  });
});
