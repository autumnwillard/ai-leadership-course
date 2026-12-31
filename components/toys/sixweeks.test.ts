import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { parse } from "yaml";
import { BEFORE, canLook, EMPTY, GROUPS, HOURS, hoursLeft, LOOKS, missing, sum, takesOut, threeMonths, TICKET_COST, type End, type LookId, type Measure, type Move, type Plan, type When } from "./sixweeks-model";

const facts = parse(readFileSync("content/data/larkspur.yaml", "utf8"));
const MOVES: Move[] = ["keep", "change", "out"];
const plan = (n: Move, small: Move, large: Move, measure: Measure = "howto", when: When = "planned", exit: Plan["exit"] = "notice"): Plan => ({ moves: { new: n, small, large }, measure, when, exit });
const PLANS = MOVES.flatMap((a) => MOVES.flatMap((b) => MOVES.flatMap((c) => (["asked", "liked", "all", "howto"] as const).flatMap((m) => (["planned", "year", "later"] as const).flatMap((w) => (["tonight", "notice"] as const).map((x) => plan(a, b, c, m, w, x)))))));
const saw: LookId[] = ["compare", "cost"];

describe("the numbers", () => {
  test("fit Larkspur's fact sheet", () => {
    expect(sum((g) => g.n) * 2).toBe(facts.customers.total);
    expect(sum((g) => g.cost) * 2).toBe(facts.help_assistant.bill);
    expect(sum((g) => g.without)).toBe(facts.six_weeks.how_to_without);
    expect(sum((g) => g.with)).toBe(facts.six_weeks.how_to_with);
    expect(TICKET_COST).toBe(facts.six_weeks.cost_of_a_ticket);
    // 46% of all tickets are how-to questions, and each half sends half of them.
    expect(Math.round((facts.messages.support_tickets_a_month * 0.46) / 2 / 100) * 100).toBe(BEFORE);
  });
  test("the average is just under the line for removing it, and only new customers changed", () => {
    expect(1 - sum((g) => g.with) / sum((g) => g.without)).toBeCloseTo(0.086, 3);
    for (const g of GROUPS) expect(g.with / g.without < 0.9).toBe(g.id === "new");
  });
});

describe("looking into it", () => {
  test("there isn't time for everything, or for much besides the fair comparison", () => {
    expect(LOOKS.reduce((h, l) => h + l.hours, 0)).toBe(HOURS * 2);
    expect(hoursLeft(["total", "thumbs", "who", "anyway"])).toBe(1);
    expect(canLook(["total", "thumbs", "who", "anyway"], "compare")).toBe(false);
    expect(canLook(["compare"], "compare")).toBe(false);
  });
});

describe("three months later", () => {
  const id = (p: Plan, seen = saw) => threeMonths(p, seen).id;
  test("three good endings, each with its own cost", () => {
    const good = [plan("keep", "out", "out"), plan("keep", "out", "change"), plan("keep", "change", "out")].map((p) => threeMonths(p, saw));
    expect(good.map((e) => e.id)).toEqual(["focus", "rework", "trial"]);
    expect(good.every((e) => e.good)).toBe(true);
    expect(new Set(good.map((e) => e.cost)).size).toBe(3);
    expect(good.map((e) => [e.fewer, e.bill])).toEqual([[144, 1440], [244, 2540], [148, 2340]]);
  });
  test("the bad endings", () => {
    expect(id(plan("keep", "keep", "keep"))).toBe("popular");
    expect(id(plan("out", "out", "out"))).toBe("flat");
    expect(id(plan("out", "keep", "keep"))).toBe("backwards");
    expect(id(plan("keep", "out", "out"), ["total", "thumbs"])).toBe("unproven");
    expect(id(plan("keep", "out", "out", "asked"))).toBe("wrong");
    expect(id(plan("keep", "out", "out", "all"))).toBe("wrong");
    expect(id(plan("keep", "out", "out", "howto", "later"))).toBe("drift");
    expect(id(plan("keep", "keep", "out"))).toBe("costly");
    expect(id(plan("keep", "out", "out", "howto", "planned", "tonight"))).toBe("abrupt");
  });
  test("the same answer for every group never wins, and nor does choosing without the comparison", () => {
    for (const m of MOVES) expect(threeMonths(plan(m, m, m), saw).good).toBe(false);
    expect(id(plan("change", "change", "change"))).toBe("thin");
    expect(PLANS.some((p) => threeMonths(p, ["total", "thumbs", "who", "anyway", "cost"]).good)).toBe(false);
  });
  test("every win keeps it for new customers, stops paying elsewhere, and sets the number and the day", () => {
    const wins = PLANS.filter((p) => threeMonths(p, saw).good);
    expect(wins.length / PLANS.length).toBeLessThan(0.01);
    for (const w of wins) {
      expect(w.moves.new).not.toBe("out");
      expect(w.moves.small).not.toBe("keep");
      expect(w.moves.large).not.toBe("keep");
      expect([w.measure, w.when, w.exit]).toEqual(["howto", "planned", "notice"]);
    }
  });
  test("where it's kept everywhere, all 2,000 customers cost what P5.5 said", () => {
    const e: End = threeMonths(plan("keep", "keep", "keep"), saw);
    expect([e.bill, e.fewer]).toEqual([facts.help_assistant.bill, 144]);
  });
});

test("it says what's still to decide", () => {
  expect(missing(EMPTY)).toBe("Decide what happens for new customers first.");
  const out = { ...EMPTY, moves: { new: "out", small: "out", large: "out" } } as Plan;
  expect(takesOut(out)).toBe(true);
  expect(missing(out)).toBe("Decide how you'll take it out.");
  expect(missing({ ...out, exit: "notice" })).toBeNull();
  expect(missing(plan("keep", "keep", "keep", "howto", "planned", null))).toBeNull();
});
