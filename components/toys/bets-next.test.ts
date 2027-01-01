import { describe, expect, test } from "vitest";
import * as first from "./bets-model";
import * as next from "./bets-next-model";

type Q = string[][];
/** Every quarter you could play. */
function play(options: string[], can: (h: Q, p: string) => boolean, weeks: (m: string[]) => number, from: Q[] = [[]]): Q[] {
  let all = from;
  while (all[0].length < 3)
    all = all.flatMap((h) => {
      const ok = options.filter((p) => can(h, p));
      return Array.from({ length: 2 ** ok.length }, (_, n) => ok.filter((_, i) => (n >> i) & 1)).filter((m) => m.length && weeks(m) <= 4).map((m) => [...h, m]);
    });
  return all;
}
const OPTIONS = next.IDEAS.flatMap((i) => i.options.map((o) => o.pick as string));
const can = (h: Q, p: string) => next.canPick(h as next.History, p as next.Pick);
const end = (h: Q) => next.ending(h as next.History);
const quarters = play(OPTIONS, can, (m) => next.weeks(m as next.Pick[]));
const wins = quarters.filter((h) => next.GOOD.includes(end(h)));

const FIRST = first.IDEAS.flatMap(({ id }) => [`build:${id}`, `small:${id}`]);
const firstCan = (h: Q, p: string) => first.canPick(h as first.History, p as first.Pick);
const firstGood = (h: Q) => first.GOOD.includes(first.ending(h as first.History));
const nextGood = (h: Q) => next.GOOD.includes(end(h));

describe("second quarter", () => {
  test("every ending can happen, and few quarters are good", () => {
    for (const e of Object.keys(next.ENDS)) expect(quarters.some((h) => end(h) === e), e).toBe(true);
    expect(wins.length / quarters.length).toBeLessThan(0.05);
  });
  test("the only good quarters build the small version in April and May, count it, and fix the reminders in June", () => {
    expect(nextGood([["thin:assistant", "small:assistant"], ["thin:assistant", "small:colors"], ["build:reminders"]])).toBe(true);
    for (const h of wins) {
      expect(h[0]).toContain("thin:assistant");
      expect(h[1]).toContain("thin:assistant");
      expect(h[2]).toContain("build:reminders");
      expect(h.flat()).toContain("small:assistant");
      expect(h.flat()).not.toContain("full:assistant");
    }
  });
  test("two customers leave unless the small version is ready by the end of May", () => {
    for (const h of quarters) {
      const text = next.fates(h as next.History)[0].text;
      if (!next.inTime(h as next.History)) expect(text).toContain("$14,400");
      else expect(text).not.toContain("left");
    }
  });
  test("each way of losing has its own ending", () => {
    expect(end([["build:reminders"], ["build:colors"], ["build:colors"]])).toBe("no");
    expect(end([["full:assistant"], ["full:assistant"], ["full:assistant"]])).toBe("everything");
    expect(end([["build:reminders"], ["thin:assistant", "small:assistant"], ["thin:assistant"]])).toBe("late");
    expect(end([["thin:assistant"], ["thin:assistant"], ["build:reminders"]])).toBe("uncounted");
    expect(end([["thin:assistant", "small:assistant"], ["thin:assistant"], ["build:colors"]])).toBe("twice");
    expect(end([["thin:assistant"], ["build:reminders"], ["build:colors"]])).toBe("dropped");
  });
  test("there's always news, and something waited in April", () => {
    for (const h of quarters) {
      for (const n of [1, 2]) expect(next.news(h.slice(0, n) as next.History).length).toBeGreaterThan(0);
      expect(next.waited(h.slice(0, 1) as next.History).length).toBeGreaterThan(0);
      expect(next.fates(h as next.History)).toHaveLength(3);
    }
  });
});

describe("no lazy strategy wins both quarters", () => {
  const firstAll = play(FIRST, firstCan, (m) => first.weeks(m as first.Pick[]));
  const ai = (p: string) => p.endsWith("assistant") && !p.startsWith("small");
  /** Each month, build the first thing on a list that you still can. */
  const inOrder = (order: string[], ok: (h: Q, p: string) => boolean) => {
    const h: Q = [];
    while (h.length < 3) h.push([order.find((p) => ok(h, p))!]);
    return h;
  };

  test("always no to the AI can win the first quarter, and never the second", () => {
    expect(firstAll.some((h) => firstGood(h) && !h.flat().some(ai))).toBe(true);
    expect(quarters.some((h) => nextGood(h) && !h.flat().some(ai))).toBe(false);
  });
  test("always yes to the AI never wins the first quarter, and yes to all of it never wins the second", () => {
    expect(firstAll.some((h) => firstGood(h) && h.flat().some(ai))).toBe(false);
    expect(quarters.some((h) => nextGood(h) && h.flat().includes("full:assistant"))).toBe(false);
  });
  test("building whatever most customers asked for loses both", () => {
    expect(firstGood(inOrder(["build:moves", "build:outlook", "build:assistant", "build:setup"], firstCan))).toBe(false);
    expect(nextGood(inOrder(["build:colors", "thin:assistant", "build:reminders"], can))).toBe(false);
  });
  test("starting with only small steps loses both", () => {
    const small = (h: Q) => h[0].every((p) => p.startsWith("small"));
    expect(firstAll.some((h) => small(h) && h[0].length === 4 && firstGood(h))).toBe(false);
    expect(quarters.some((h) => small(h) && nextGood(h))).toBe(false);
  });
});
