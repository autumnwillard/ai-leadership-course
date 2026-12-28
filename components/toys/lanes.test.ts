import { describe, expect, test } from "vitest";
import { assign, broken, closing, DEADLINE, disagree, isClash, JOBS, moveUp, papers, slots, wins, type JobId, type Plan } from "./lanes-model";

const perms = (ids: JobId[]): JobId[][] => (ids.length ? ids.flatMap((x) => perms(ids.filter((y) => y !== x)).map((r) => [x, ...r])) : [[]]);
/** Every way to share out the six jobs and order them. */
const ALL: Plan[] = perms(JOBS.map((j) => j.id)).flatMap((p) => p.map((_, i) => [p.slice(0, i), p.slice(i)] as Plan).concat([[p, []]]));
const GOOD: Plan = [["booths", "map", "parking"], ["raffle", "poster", "letter"]];

describe("lanes toy", () => {
  test("a plan wins exactly when it's on time and keeps the three pairs apart", () => {
    const won = ALL.filter(wins);
    expect(won.length).toBeGreaterThan(0);
    for (const plan of ALL) {
      const s = slots(plan);
      const get = (id: JobId) => s.find((x) => x.id === id)!;
      const apart = (a: JobId, b: JobId) => get(a).end <= get(b).start || get(b).end <= get(a).start;
      const ok = s.every((x) => x.end <= DEADLINE) && get("booths").end <= get("map").start && apart("raffle", "parking") && apart("poster", "letter");
      expect(wins(plan)).toBe(ok);
    }
    expect(won.length / ALL.length).toBeLessThan(0.05);
  });
  test("one agent can't do it all in time", () => {
    expect(ALL.filter(wins).every((p) => p[0].length && p[1].length)).toBe(true);
  });
  test("putting the jobs in as they're listed doesn't win", () => {
    const ids = JOBS.map((j) => j.id);
    const pick = (n: number) => ids.filter((_, i) => i % 2 === n);
    expect(wins([pick(0), pick(1)])).toBe(false);
    expect(wins([ids.slice(0, 3), ids.slice(3)])).toBe(false);
  });
  test("the poster and the letter can disagree with nothing else wrong", () => {
    const clash: Plan = [["booths", "poster", "parking"], ["raffle", "letter", "map"]];
    expect(broken(clash)).toEqual([]);
    expect(disagree(clash)).toBe(true);
    const pairs = papers(clash).poster.flatMap((_, p) => papers(clash).letter.map((_, l) => isClash(clash, p, l)));
    expect(pairs.filter(Boolean)).toHaveLength(1);
  });
  test("whoever starts second uses the time that's already there", () => {
    expect(closing(GOOD)).toEqual({ poster: "4 pm", letter: "4 pm" });
    expect(closing([["booths", "map", "parking"], ["raffle", "letter", "poster"]])).toEqual({ poster: "3 pm", letter: "3 pm" });
  });
  test("the last one to save the web page wins", () => {
    const b = broken([["booths", "map", "raffle"], ["poster", "letter", "parking"]]);
    expect(b.map((x) => [x.id, x.tag])).toEqual([["raffle", "Lost"]]);
  });
  test("jobs can be given, taken back, swapped and moved up", () => {
    let p: Plan = [[], []];
    p = assign(assign(assign(p, "map", 0), "booths", 0), "poster", 1);
    expect(moveUp(p, "booths")[0]).toEqual(["booths", "map"]);
    expect(moveUp(p, "map")[0]).toEqual(["booths", "map"]);
    expect(assign(p, "map", 0)[0]).toEqual(["booths"]);
    expect(assign(p, "map", 1)).toEqual([["booths"], ["poster", "map"]]);
  });
});
