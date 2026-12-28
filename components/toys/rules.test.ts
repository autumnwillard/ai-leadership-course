import { describe, expect, test } from "vitest";
import { DISAGREE, explain, LOOKS, ORDERS, passes, sort, WEEKS, wins, WORST, type Rules } from "./rules-model";

const ALL: Rules[] = [null, ...LOOKS.map((l) => l.id)].flatMap((look) => [null, ...ORDERS.map((o) => o.id)].map((order) => ({ look, order })));
const at = (week: 1 | 2, r: Rules, id: string) => sort(week, r).find((m) => m.id === id)!;

describe("rules toy", () => {
  test("only the rule about harm, with orders shown to a person, works on both weeks", () => {
    expect(ALL.filter(wins)).toEqual([{ look: "ill", order: "flag" }]);
  });
  test("this week alone can't tell a copied rule from a good one", () => {
    expect(ALL.filter((r) => passes(1, r)).map((r) => `${r.look}+${r.order}`)).toEqual(["almonds+flag", "ill+flag", "allergy+flag"]);
  });
  test("a copied rule misses next week, and a broad one floods the pile", () => {
    expect(sort(2, { look: "almonds", order: "flag" }).filter((m) => m.mark === "missed")).toHaveLength(2);
    const broad = sort(2, { look: "food", order: "flag" });
    expect(broad.filter((m) => m.mark === "missed")).toHaveLength(0);
    expect(broad.filter((m) => m.mark === "extra")).toHaveLength(3);
  });
  test("each rule about orders does something different", () => {
    const pile = (order: Rules["order"]) => at(1, { look: "ill", order }, "bread").pile;
    expect([null, ...ORDERS.map((o) => o.id)].map(pile)).toEqual(["none", "none", "reply", null, "today"]);
  });
  test("you disagree with four choices, and one of them is the serious one", () => {
    expect(DISAGREE).toHaveLength(4);
    expect(DISAGREE.filter((m) => !m.cost).map((m) => m.id)).toEqual([WORST]);
  });
  test("every set of rules gets an explanation, and ids are unique", () => {
    for (const r of ALL) for (const w of [1, 2] as const) {
      expect(explain(w, r).length).toBeGreaterThan(40);
      expect(explain(w, r)).not.toContain("undefined");
    }
    const ids = [...WEEKS[1], ...WEEKS[2]].map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
