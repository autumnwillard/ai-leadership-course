import { describe, expect, test } from "vitest";
import { BEST, JOBS, LIMIT, jobOf, run, tally, tinySteps, type JobId, type Plan } from "./wholejob-model";

const plans = (id: JobId): Plan[] => {
  const gaps = jobOf(id).parts.length - 1;
  const agent = [false, true].flatMap((ask) => Array.from({ length: 2 ** gaps }, (_, bits) => ({ self: false, ask, stops: Array.from({ length: gaps }, (_, i) => i).filter((i) => bits & (1 << i)) })));
  return [{ self: true, ask: false, stops: [] }, ...agent];
};
const key = (p: Plan) => (p.self ? "self" : [p.ask && "ask", ...p.stops].filter((x) => x !== false).join(",") || "whole");
const best = (id: JobId) => {
  const right = plans(id).map((p) => ({ p, d: run(id, p) })).filter((x) => !x.d.wrong);
  const least = Math.min(...right.map((x) => x.d.mine));
  return { least, ways: right.filter((x) => x.d.mine === least).map((x) => key(x.p)) };
};
const day = (pick: (id: JobId) => Plan) => tally(Object.fromEntries(JOBS.map((j) => [j.id, run(j.id, pick(j.id))])));

describe("whole job toy", () => {
  test("each job has one best plan, and all four are different", () => {
    expect(JOBS.map((j) => [j.id, best(j.id).ways])).toEqual([["guide", ["whole"]], ["studio", ["ask"]], ["emails", ["2"]], ["letter", ["self"]]]);
    for (const j of JOBS) expect(best(j.id).least).toBe(BEST[j.id]);
  });
  test("no single way of working gets through the day", () => {
    const same = (p: Partial<Plan>) => day(() => ({ self: false, ask: false, stops: [], ...p })).won;
    expect(same({})).toBe(false);
    expect(same({ ask: true })).toBe(false);
    expect(same({ self: true })).toBe(false);
    expect(day((id) => tinySteps(jobOf(id))).won).toBe(false);
    expect(day((id) => ({ ...tinySteps(jobOf(id)), ask: true })).won).toBe(false);
  });
  test("tiny steps are safe, and take more than twice as long", () => {
    const d = day((id) => tinySteps(jobOf(id)));
    expect(d.mine).toBeGreaterThan(LIMIT * 2);
    for (const j of JOBS) expect(run(j.id, tinySteps(j)).wrong).toBe(false);
  });
  test("the best plan for each job wins with a little room, but not enough for a real mistake", () => {
    const top: Record<JobId, Plan> = { guide: { self: false, ask: false, stops: [] }, studio: { self: false, ask: true, stops: [] }, emails: { self: false, ask: false, stops: [2] }, letter: { self: true, ask: false, stops: [] } };
    expect(day((id) => top[id])).toEqual({ mine: 90, done: true, won: true });
    expect(day((id) => (id === "studio" ? { self: false, ask: false, stops: [1] } : top[id])).won).toBe(true);
    for (const id of ["studio", "emails", "letter"] as JobId[]) expect(day((x) => (x === id ? top.guide : top[x])).won).toBe(false);
    for (const j of JOBS) expect(day((x) => (x === j.id ? tinySteps(j) : top[x])).won).toBe(false);
  });
  test("emails are only right when you're there just before they go", () => {
    for (const p of plans("emails").filter((x) => !x.self)) expect(run("emails", p).wrong).toBe(!p.stops.includes(2));
  });
  test("the studio question comes up once at most, and is asked whenever you gave it the chance", () => {
    for (const p of plans("studio").filter((x) => !x.self)) {
      expect(run("studio", p).beats.filter((b) => b.question)).toHaveLength(p.ask || p.stops.includes(1) ? 1 : 0);
      expect(run("studio", p).beats.some((b) => b.text.includes("ballet"))).toBe(!p.ask && !p.stops.includes(1));
    }
  });
  test("the clock only moves forward, and your minutes add up", () => {
    for (const j of JOBS)
      for (const p of plans(j.id)) {
        const d = run(j.id, p);
        d.beats.slice(1).forEach((b, i) => expect(b.at).toBeGreaterThanOrEqual(d.beats[i].at + d.beats[i].mine));
        expect(d.beats.reduce((n, b) => n + b.mine, 0)).toBe(d.mine);
        expect(d.beats.at(-1)!.done).toBe(j.id === "emails" && !p.self && p.stops.includes(2) ? 3 : j.parts.length);
      }
  });
});
