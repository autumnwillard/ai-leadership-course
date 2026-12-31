import { describe, expect, it } from "vitest";
import { BLOCKS, BREAKS, DAYS, EMPTY, ending, GOAL, JOBS, lastStart, PEOPLE, run, START, TOTAL, type Ending, type Job, type JobId, type Plan, type Who } from "./fortnight-model";

/** A plan from "record+1 night3": with a person from the first block, an agent alone from the third. */
const plan = (text: string): Plan =>
  text.split(" ").reduce((p, w) => {
    const [, id, both, n] = w.match(/^([a-z]+)(\+?)(\d)$/)!;
    return { ...p, [id]: { who: (both || id === "ask" ? "both" : "agent") as Who, start: Number(n) - 1 } };
  }, EMPTY);
const worst = (p: Plan) => Math.min(...BREAKS.map((b) => run(p, b).score));
const kinds = (p: Plan) => BREAKS.map((b) => ending(p, b).kind);

const DEEP = plan("record+1 ask1 returns2 group+2 receipts4 photos4 spanish2");
const BROAD = plan("record+1 ask1 returns2 receipts2 night2 photos3 battery2 spanish3");

/** The same numbers every time, so a failure can be repeated. */
function dice(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}
type Limit = (j: Job, who: Who, start: number | null) => boolean;
const all: Limit = () => true;
const choices = (j: Job, ok: Limit) => {
  const out: { who: Who; start: number | null }[] = [];
  for (const who of j.id === "ask" ? (["both"] as const) : (["agent", "both"] as const))
    for (let start = -1; start <= lastStart(j); start++) if (ok(j, who, start < 0 ? null : start)) out.push({ who, start: start < 0 ? null : start });
  return out;
};
/** Starts from many random plans, and keeps every change that isn't worse. */
function search(ok: Limit, tries: number, seen?: (p: Plan) => void) {
  const roll = dice(7);
  const pick = <T,>(a: T[]) => a[Math.floor(roll() * a.length)];
  const options = Object.fromEntries(JOBS.map((j) => [j.id, choices(j, ok)])) as Record<JobId, { who: Who; start: number | null }[]>;
  let best = 0;
  for (let k = 0; k < tries; k++) {
    let p = Object.fromEntries(JOBS.map((j) => [j.id, pick(options[j.id])])) as Plan;
    let score = worst(p);
    for (let i = 0; i < 800; i++) {
      const q = { ...p };
      for (let n = roll() < 0.5 ? 1 : 2; n > 0; n--) {
        const { id } = pick(JOBS);
        q[id] = pick(options[id]);
      }
      const next = worst(q);
      if (next < score) continue;
      p = q;
      score = next;
      seen?.(p);
    }
    best = Math.max(best, score);
  }
  return best;
}
const without = (...ids: JobId[]): Limit => (j, _, start) => !ids.includes(j.id) || start === null;

describe("fortnight", () => {
  it("gets nothing to riders if agents start everything on the first day", () => {
    for (const b of BREAKS) {
      const r = run(START, b);
      expect(r.score).toBe(0);
      expect(r.clashes.length).toBeGreaterThan(8);
      expect(ending(START, b, r).kind).toBe("clash");
    }
  });

  it("has two different good endings, whenever the bikes break", () => {
    expect(kinds(DEEP)).toEqual(["deep", "deep", "deep"]);
    expect(kinds(BROAD)).toEqual(["broad", "broad", "broad"]);
    expect(run(BROAD, 1).done.pause ?? run(BROAD, 1).done.group).toBeUndefined();
  });

  it("can never finish everything", () => {
    const best = search(all, 60);
    expect(best).toBeGreaterThanOrEqual(GOAL + 1);
    expect(best).toBeLessThan(TOTAL);
  });

  it.each<[string, Limit]>([
    ["without the unclear job", without("returns")],
    ["without asking what it means", without("ask")],
    ["without the change that others are built on", without("record")],
    ["with only the quick ones", without("returns", "pause", "group")],
    ["without any of the easy ones", without("night", "photos", "battery", "spanish")],
    ["with a person beside every job", (_, who, start) => who === "both" || start === null],
  ])("can't be won %s", (_, ok) => expect(search(ok, 40)).toBeLessThan(GOAL));

  it("only wins if asking and the shared change are done before the work that needs them", () => {
    let wins = 0;
    search(all, 40, (p) => {
      if (worst(p) < GOAL) return;
      wins++;
      for (const b of BREAKS) {
        const r = run(p, b);
        const start = r.bars.findLast((x) => x.job === "returns")!.start;
        expect(r.done.ask!).toBeLessThan(start);
        expect(r.done.record!).toBeLessThan(start);
      }
    });
    expect(wins).toBeGreaterThan(50);
  });

  it("is almost never won by chance", () => {
    const roll = dice(3);
    let wins = 0;
    for (let i = 0; i < 20_000; i++) {
      const p = Object.fromEntries(JOBS.map((j) => { const o = choices(j, all); return [j.id, o[Math.floor(roll() * o.length)]]; })) as Plan;
      if (worst(p) >= GOAL) wins++;
    }
    expect(wins).toBeLessThan(20);
  });

  it("reaches every ending, and tells you when you were lucky", () => {
    const found = new Set<Ending>();
    search(all, 40, (p) => BREAKS.forEach((b) => found.add(ending(p, b).kind)));
    const roll = dice(11);
    for (let i = 0; i < 5000; i++) {
      const p = Object.fromEntries(JOBS.map((j) => { const o = choices(j, (_, w) => w === "agent" || j.id === "ask"); return [j.id, roll() < 0.5 ? { who: "agent", start: null } : o[Math.floor(roll() * o.length)]]; })) as Plan;
      BREAKS.forEach((b) => found.add(ending(p, b).kind));
    }
    expect(found).toEqual(new Set<Ending>(["broad", "deep", "lucky", "old", "vague", "pile", "clash", "guess", "easy", "few"]));
  });

  it("never gives anybody two things to do on one day", () => {
    search(all, 5, (p) => {
      for (const b of BREAKS) {
        const { tasks } = run(p, b);
        const slots = tasks.map((t) => `${t.person}:${t.day}`);
        expect(new Set(slots).size).toBe(slots.length);
        for (const t of tasks) expect(t.person < PEOPLE.length && t.day >= 0 && t.day < BLOCKS * DAYS).toBe(true);
      }
    });
  });

  it("needs a day free for the bikes that break", () => {
    const tight = plan("record+1 ask1 returns2 receipts2 night3 photos4 battery2 spanish3");
    expect(run(tight, 3).score).toBeLessThan(GOAL);
    expect(kinds(tight)).toContain("lucky");
  });

  it("shows the reading while you plan, but not what will go wrong", () => {
    const r = run(START, null, true);
    expect(r.clashes).toEqual([]);
    expect(r.bars.some((b) => b.wrong)).toBe(false);
    expect(r.waiting[1].length).toBeGreaterThan(3);
  });
});
