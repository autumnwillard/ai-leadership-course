import { beforeAll, describe, expect, it } from "vitest";
import { ACTS, allowed, BEGIN, buildsAt, costOf, ending, holds, JOBS, NEED, NOTHING, quiet, REST, SLOTS, spent, turn, under, work, YEARS, type Act, type JobId, type Plan, type State, type Track } from "./trellis-model";

const years = YEARS.map((_, i) => i);
const plansFor = (s: State, may = (t: Track, a: Act) => allowed(t, a)) =>
  JOBS.reduce<Plan[]>((all, j) => all.flatMap((p) => ACTS.filter((a) => may(s.jobs[j.id], a)).map((a) => ({ ...p, [j.id]: a }))).filter((p) => spent(p) <= s.slots), [NOTHING]);
/** Every way the year can go, with states that are the same kept once. */
function play(year: number, may?: (t: Track, a: Act) => boolean) {
  let now = [BEGIN];
  for (let q = 0; q < 4; q++) {
    const seen = new Map<string, State>();
    for (const s of now) for (const p of plansFor(s, may)) {
      const e = turn(work(s, p), year);
      seen.set(JSON.stringify([e.jobs, e.falls, e.slots]), e);
    }
    now = [...seen.values()];
  }
  return now;
}
/** Plays the same idea for a year: an ordered wish list, taken as far as the time goes. */
function lazy(year: number, wish: (t: Track, id: JobId) => Act[]) {
  let s = BEGIN;
  for (let q = 0; q < 4; q++) {
    const plan = { ...NOTHING };
    for (const j of JOBS) {
      const a = wish(s.jobs[j.id], j.id).find((x) => allowed(s.jobs[j.id], x) && spent({ ...plan, [j.id]: x }) <= s.slots);
      if (a) plan[j.id] = a;
    }
    s = turn(work(s, plan), year);
  }
  return ending(s);
}
const UP: Act = { ...REST, move: 1 }, BUILD: Act = { ...REST, build: true }, FIX: Act = { ...REST, fix: true }, BOTH: Act = { ...UP, build: true };
const does = (d: Partial<Plan>): Plan => ({ ...NOTHING, ...d });

describe("trellis", () => {
  let ends: State[][];
  beforeAll(() => { ends = years.map((y) => play(y)); }, 120_000);

  it("has two kinds of good year, whatever changes around you", () => {
    for (const all of ends) {
      const kinds = new Set(all.map(ending).filter((e) => e.won).map((e) => e.kind));
      expect([...kinds].sort()).toEqual(["deep", "wide"]);
    }
  });

  it("can't have both: with a job at the top, at most one other gets past the shared setup", () => {
    for (const s of ends.flat().filter((s) => ending(s).kind === "deep")) expect(JOBS.filter((j) => s.jobs[j.id].stage > 2).length).toBeLessThanOrEqual(2);
  });

  it("never wins by moving up without support every time", () => {
    for (const y of years) {
      expect(lazy(y, () => [UP]).kind).toBe("fell");
      expect(play(y, (t, a) => allowed(t, a) && !a.build && !a.fix).some((s) => ending(s).won)).toBe(false);
    }
  }, 60_000);

  it("saves nothing if you only build", () => {
    for (const y of years) expect(lazy(y, () => [BUILD])).toMatchObject({ kind: "ready", hours: 0, falls: 0 });
  });

  it("isn't won by stopping at shared setups, or by one job alone", () => {
    for (const s of ends.flat()) {
      const e = ending(s), stages = JOBS.map((j) => s.jobs[j.id].stage);
      if (stages.every((x) => x < 3) || stages.filter((x) => x > 1).length < 2) expect(e.won).toBe(false);
    }
  });

  it("never lets who adopts stand higher than a shared setup", () => {
    for (const s of ends.flat()) expect(s.jobs.adopt.stage).toBeLessThanOrEqual(2);
    const s = turn(work(turn(work(BEGIN, does({ adopt: BUILD })), 0), does({ adopt: UP })), 1);
    expect(work(s, does({ adopt: BUILD })).jobs.adopt.rungs[1]).toBe("never");
  });

  it("makes a job without support look good for a quarter, then takes its time from the next one", () => {
    const after = work(BEGIN, does({ pages: UP, emails: UP, vets: UP }));
    expect(after.hours).toEqual([25]);
    expect(quiet(after)).toBe(false);
    const next = turn(after, 0);
    expect(next).toMatchObject({ falls: 3, slots: 1, phase: "plan" });
    expect(next.hours).toEqual([25]);
  });

  it("lets you repair, step back or lose the job that something changed under", () => {
    let s = turn(work(BEGIN, does({ emails: BUILD, pages: BUILD })), 0);
    s = turn(work(s, does({ emails: UP, pages: UP })), 0);
    expect(under(s.jobs.emails)).toBe("cracked");
    expect(allowed(s.jobs.emails, UP)).toBe(false);
    expect(holds(work(s, does({ emails: FIX })).jobs.emails)).toBe(true);
    const back = turn(work(s, does({ emails: { ...REST, move: -1 } })), 0), left = turn(work(s, NOTHING), 0);
    expect([back.jobs.emails.stage, back.falls, back.slots]).toEqual([1, 0, SLOTS]);
    expect([left.jobs.emails.stage, left.falls, left.slots]).toEqual([1, 1, SLOTS - 1]);
  });

  it("only builds the next support, so a check can't come before the shared setup", () => {
    const t = BEGIN.jobs.pages;
    expect(buildsAt(t, 0)).toBe(0);
    expect(buildsAt({ ...t, rungs: ["ok", "none", "none"] }, 0)).toBeNull();
    expect(buildsAt({ ...t, rungs: ["ok", "none", "none"] }, 1)).toBe(1);
    expect(costOf(BOTH)).toBe(2);
  });

  it("wins both ways with a plan that a careful reader would make", () => {
    const run = (plans: Partial<Plan>[], y: number) => ending(plans.reduce((s, p) => turn(work(s, does(p)), y), BEGIN));
    const deep: Partial<Plan>[] = [{ pages: BUILD, emails: BUILD, adopt: BUILD }, { emails: BOTH, pages: UP }, { emails: { move: 1, build: true, fix: true } }, { emails: UP, adopt: UP }];
    const wide: Partial<Plan>[] = [{ pages: BUILD, emails: BUILD, vets: BUILD }, { pages: UP, emails: UP, vets: UP }, { emails: { ...BUILD, fix: true }, pages: BUILD }, { emails: UP, pages: UP }];
    expect(run(deep, 0)).toMatchObject({ kind: "deep", falls: 0 });
    expect(run(wide, 0)).toMatchObject({ kind: "wide", falls: 0 });
    expect(NEED).toBe(55);
  });
});
