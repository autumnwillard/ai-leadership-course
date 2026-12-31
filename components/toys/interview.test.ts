import { describe, expect, test } from "vitest";
import { choices, end, facts, found, step, TURNS, type MoveId, type Turn } from "./interview-model";

const play = (...ids: MoveId[]) =>
  ids.reduce<Turn[]>((log, id) => {
    expect(choices(log).map((c) => c.id)).toContain(id);
    return step(log, id);
  }, []);
const LEADING: MoveId[] = ["confusing", "monday", "reminder", "sure", "change", "misread"];

/** Every conversation there is, with how likely somebody picking at random is to have it. */
const all: { log: Turn[]; p: number }[] = [];
const states: Turn[][] = [];
(function walk(log: Turn[], p: number) {
  if (log.length === TURNS) return void all.push({ log, p });
  states.push(log);
  const next = choices(log);
  for (const c of next) walk(step(log, c.id), p / next.length);
})([], 1);

describe("interview toy", () => {
  test("picking at random rarely finds out why", () => {
    const odds = all.filter((x) => end(x.log).won).reduce((n, x) => n + x.p, 0);
    expect(odds).toBeGreaterThan(0);
    expect(odds).toBeLessThan(0.2);
  });
  test("leading questions never get you anything that happened", () => {
    for (const { log } of all) for (const t of log) if (LEADING.includes(t.move) && t.kind !== "agreed") expect(t.move === "reminder" && found(log)).toBe(true);
    for (const { log } of all) if (log.filter((t) => LEADING.includes(t.move)).length > 2) expect(end(log).won).toBe(false);
  });
  test("following up yesterday's call wins, with a turn or two to spare", () => {
    expect(found(play("last", "said", "stops", "sent"))).toBe(true);
    expect(found(play("confusing", "easier", "last", "said", "sent", "stops"))).toBe(true);
    expect(all.filter((x) => found(x.log.slice(0, 3)))).toEqual([]);
  });
  test("keeping quiet pays off when Nell has more to say, and only then", () => {
    expect(found(play("why", "wait", "said", "wait", "sent"))).toBe(true);
    expect(facts(play("last", "said", "often", "wait")).has("twice")).toBe(true);
    expect(play("confusing", "wait")[1].kind).toBe("nothing");
    expect(play("last", "wait")[1].kind).toBe("nothing");
  });
  test("always choosing the longest, the shortest, or the same place in the list loses", () => {
    const by = (pick: (n: ReturnType<typeof choices>) => MoveId) => {
      let log: Turn[] = [];
      while (log.length < TURNS) log = step(log, pick(choices(log)));
      return end(log).won;
    };
    const size = (n: ReturnType<typeof choices>) => [...n].sort((a, b) => a.text.length - b.text.length);
    expect(by((n) => size(n)[0].id)).toBe(false);
    expect(by((n) => size(n).at(-1)!.id)).toBe(false);
    expect(by((n) => size(n.filter((c) => c.id !== "wait"))[0].id)).toBe(false);
    for (const i of [0, 1, 2, 3]) expect(by((n) => n[Math.min(i, n.length - 1)].id)).toBe(false);
  });
  test("there's always a way to get further until you have both halves", () => {
    for (const log of states) {
      const next = choices(log);
      expect(next.length, log.map((t) => t.move).join()).toBeGreaterThanOrEqual(2);
      expect(new Set(next.map((c) => c.id)).size).toBe(next.length);
      if (!found(log)) expect(next.some((c) => facts(step(log, c.id)).size > facts(log).size)).toBe(true);
    }
  });
  test("nothing you hear says that clients are confused, or what other clinics do", () => {
    for (const { log } of all) {
      const { claims } = end(log);
      expect(claims.filter((c) => /confusing|most clinics|second reminder/.test(c.text)).every((c) => !c.ok)).toBe(true);
      expect(claims.some((c) => c.ok)).toBe(facts(log).has("call"));
    }
  });
});
