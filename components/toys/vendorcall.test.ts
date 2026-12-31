import { describe, expect, test } from "vitest";
import { facts, followUps, isOver, left, moodNow, openings, say, threeMonths, TOPICS, topicsLeft, waysTo, type Decision, type MoveId, type Turn } from "./vendorcall-model";

const play = (...moves: MoveId[]) => moves.reduce<Turn[]>(say, []);
const moves = (log: Turn[]) => (log.length ? [...followUps(log), ...topicsLeft(log).flatMap((t) => waysTo(log, t))] : openings()).map((c) => c.id);
const ways = Object.values(TOPICS);
const good = { cases: "cases:1", people: "people:0", data: "data:2", price: "price:1", wrong: "wrong:0", leave: "leave:2" } as const;
const ALL: Decision[] = ["sign", "trial", "walk"];

describe("vendor call", () => {
  test("no decision is always right, and each can be", () => {
    const wins = (d: Decision, ...m: MoveId[]) => threeMonths(play("open:1", ...m), d).good;
    for (const d of ALL) expect(wins(d), d).toBe(false);
    expect(wins("trial", good.cases, good.data)).toBe(true);
    expect(wins("sign", good.cases, good.data)).toBe(false);
    expect(wins("sign", good.cases, good.data, good.price)).toBe(true);
    expect(wins("walk", good.price, good.people)).toBe(true);
    expect(wins("walk", good.cases, good.data)).toBe(false);
    expect(wins("trial", good.price, good.people, good.leave)).toBe(false);
  });

  test("there isn't time to ask everything", () => {
    const log = play("open:1", ...Object.values(good).slice(0, 5));
    expect(left(log)).toBeLessThan(5);
    expect(facts(log).has("leave")).toBe(false);
    expect(waysTo(log, "leave").some((c) => c.id === good.leave)).toBe(false);
  });

  test("a vague question gets a vague answer, and an accusation closes Wren up until you put it right", () => {
    for (const [id, t] of Object.entries(TOPICS))
      t.ways.forEach((l, i) => {
        const log = play("open:1", `${id}:${i}` as MoveId);
        expect(facts(log).size, l.ask).toBe(l.kind === "plain" ? 1 : 0);
        expect(moodNow(log)).toBe(l.kind === "hard" ? 0 : 2);
      });
    const shut = play("open:2", good.data);
    expect(facts(shut).size).toBe(0);
    expect(waysTo(shut, "data").map((c) => c.id)).toContain(good.data);
    expect(facts(say(say(shut, "mend"), good.data)).has("data")).toBe(true);
  });

  test("follow-ups only get the awkward truth from a Wren who has stopped selling", () => {
    const selling = play("open:0", good.cases, "cases+0");
    expect(facts(selling).has("paper")).toBe(false);
    expect(facts(play("open:1", good.cases, "cases+0")).has("paper")).toBe(true);
    expect(facts(play("open:0", good.cases, "mend", "cases+0")).has("paper")).toBe(true);
  });

  test("the call always ends, and choosing at random rarely works out", () => {
    let seed = 7;
    const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    let won = 0;
    for (let i = 0; i < 6000; i++) {
      let log: Turn[] = [];
      while (!isOver(log)) { const m = moves(log); log = say(log, m[rnd(m.length)]); }
      expect(left(log)).toBeGreaterThanOrEqual(0);
      if (threeMonths(log, ALL[rnd(3)]).good) won++;
    }
    expect(won / 6000).toBeLessThan(0.12);
  });

  test("the plain question isn't always in the same place", () => {
    expect(new Set(ways.map((t) => t.ways.findIndex((l) => l.kind === "plain"))).size).toBe(3);
    expect(new Set(ways.map((t) => t.next.findIndex((l) => l.kind === "plain"))).size).toBe(2);
    for (const t of ways) expect(t.next.filter((l) => l.gives)).toHaveLength(1);
  });
});
