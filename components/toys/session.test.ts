import { describe, expect, test } from "vitest";
import { easeAfter, end, hear, keeps, OPENING_ORDER, SCENES, STOPS, type KeepId, type OpeningId, type Stop } from "./session-model";

const one = SCENES.flatMap((s, scene) => s.asks.map((_, ask): Stop => ({ scene, ask })));
/** Every set of stops, in the order the replay reaches them. */
const plans: Stop[][] = [[], ...one.map((s) => [s]), ...one.flatMap((a) => one.filter((b) => b.scene > a.scene).map((b) => [a, b]))];
const all = OPENING_ORDER.flatMap((o) => plans.flatMap((stops) => keeps(o, stops).map((k) => ({ o, stops, k, end: end(o, stops, k) }))));
const kind = (s: Stop) => SCENES[s.scene].asks[s.ask].kind;
const NOTICED = { scene: 2, ask: 2 };
const NEXT_TIME = { scene: 3, ask: 0 };

describe("session toy", () => {
  test("two different habits make a good meeting, each with its own cost", () => {
    const a = end("mine", [NOTICED], "known");
    const b = end("mine", [NEXT_TIME], "covers");
    expect([a.won, b.won]).toEqual([true, true]);
    expect(a.cost).not.toBe(b.cost);
    expect(keeps("mine", [NOTICED, NEXT_TIME])).toEqual(["careful", "known", "setup", "covers"]);
  });
  test("a good meeting needs a real habit and no grading", () => {
    const won = all.filter((x) => x.end.won);
    expect(won.length).toBeGreaterThan(0);
    for (const x of won) {
      expect(["known", "covers"]).toContain(x.k);
      expect(x.stops.some((s) => kind(s) === "grade")).toBe(false);
    }
    expect(won.length / all.length).toBeLessThan(0.2);
  });
  test("going first with your own mistake gets honest answers right away", () => {
    expect(hear("mine", [NOTICED])[0].guarded).toBe(false);
    for (const o of ["star", "straight"] as OpeningId[]) expect(hear(o, [NOTICED])[0].guarded).toBe(true);
  });
  test("without it, two fair questions still get you there, unless Theo was put on a pedestal", () => {
    expect(end("straight", [NOTICED, NEXT_TIME], "covers").won).toBe(true);
    expect(end("straight", [NOTICED, NEXT_TIME], "covers").hands).toBeLessThan(end("mine", [NEXT_TIME], "covers").hands);
    expect(all.some((x) => x.o === "star" && x.end.won)).toBe(false);
  });
  test("grading Theo costs you, even after a good start", () => {
    expect(easeAfter("mine", [{ scene: 1, ask: 2 }])).toBe(0);
    for (const x of all) if (x.stops.some((s) => kind(s) === "grade")) expect(x.end.hands).toBe(0);
  });
  test("always choosing the same place in the list never works", () => {
    for (const n of [0, 1, 2])
      for (const stops of plans.filter((p) => p.length === STOPS && p.every((s) => s.ask === n))) {
        const o = OPENING_ORDER[n];
        const options = keeps(o, stops);
        expect(end(o, stops, options[Math.min(n, options.length - 1)] as KeepId).won, `${n}`).toBe(false);
      }
  });
  test("Theo's numbers add up", () => {
    expect(212 - 140).toBe(72);
    expect(SCENES[3].lines[1].text).toContain("140 of the 212");
  });
});
