import { describe, expect, test } from "vitest";
import { apply, BUDGET, CASES, daysLeft, EMPTY, FIXES, held, nextMonth, price, type Fix, type Plan } from "./fixes-model";

const ids = FIXES.map((f) => f.id);
const play = (moves: Fix[]) => moves.reduce<Plan>((p, f, i) => apply(p, CASES[i].id, f), EMPTY);
const all = ids.flatMap((a) => ids.flatMap((b) => ids.flatMap((c) => ids.map((d) => [a, b, c, d]))));
const okToday = (id: string) => ids.filter((f) => CASES.find((c) => c.id === id)!.fixes[f].ok);

describe("fixes toy", () => {
  test("only one set of fixes is still right next month", () => {
    expect(all.filter((m) => held(play(m)) === CASES.length)).toEqual([["lookup", "tool", "tell", "lookup"]]);
  });
  test("several fixes look right today and then fail", () => {
    expect(okToday("price")).toEqual(["tell", "lookup", "train"]);
    expect(okToday("reminders")).toEqual(["tool"]);
    expect(okToday("cards")).toEqual(["tell", "train"]);
    expect(okToday("list")).toEqual(["tell", "lookup", "train"]);
    expect(held(play(["tell", "tool", "tell", "tell"]))).toBe(2);
  });
  test("training one answer uses up the time for the others", () => {
    for (const c of CASES) {
      const plan = apply(EMPTY, c.id, "train");
      expect(daysLeft(plan)).toBeLessThan(FIXES.find((f) => f.id === "tool")!.days);
    }
  });
  test("there's time for a cheap mistake, but not for trying everything", () => {
    const won = play(["lookup", "tool", "tell", "lookup"]);
    expect(daysLeft(won)).toBe(5);
    expect(daysLeft(apply(won, "cards", "lookup"))).toBe(1);
    expect(apply(won, "price", "tool")).toBe(won); // can't afford it
    expect(ids.reduce((s, f) => s + price(EMPTY, "price", f), 0)).toBeGreaterThan(BUDGET);
  });
  test("a fix that's paid for is free to go back to", () => {
    const p = apply(apply(EMPTY, "price", "lookup"), "price", "tell");
    expect(price(p, "price", "lookup")).toBe(0);
    const back = apply(p, "price", "lookup");
    expect(back.price.now).toBe("lookup");
    expect(daysLeft(back)).toBe(daysLeft(p));
  });
  test("what's right next month was also right today, and every result has a reason", () => {
    for (const c of CASES) {
      expect(nextMonth(c).holds).toBe(false);
      for (const f of ids) {
        const r = nextMonth(c, f);
        if (r.holds) expect(c.fixes[f].ok).toBe(true);
        expect(r.why.length).toBeGreaterThan(20);
      }
    }
  });
});
