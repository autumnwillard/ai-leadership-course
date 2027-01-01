import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import { parse } from "yaml";
import { addUp, BEFORE, BEST, canLook, CHANGE_COST, CUSTOMER_WORTH, EMPTY, GROUPS, HOURS, hoursLeft, LOOKS, missing, MORE_A_MONTH, SETUP, sum, takesOut, threeMonths, TICKET_COST, UPKEEP, type End, type LookId, type Measure, type Move, type Plan, type When } from "./sixweeks-model";

const facts = parse(readFileSync("content/data/larkspur.yaml", "utf8"));
const MOVES: Move[] = ["keep", "change", "out"];
const plan = (n: Move, small: Move, large: Move, measure: Measure = "howto", when: When = "planned", exit: Plan["exit"] = "notice"): Plan => ({ moves: { new: n, small, large }, measure, when, exit });
const PLANS = MOVES.flatMap((a) => MOVES.flatMap((b) => MOVES.flatMap((c) => (["asked", "liked", "all", "howto"] as const).flatMap((m) => (["planned", "year", "later"] as const).flatMap((w) => (["tonight", "notice"] as const).map((x) => plan(a, b, c, m, w, x)))))));
const saw: LookId[] = ["compare", "setup", "cost"];

describe("the numbers", () => {
  test("fit Larkspur's fact sheet", () => {
    expect(sum((g) => g.n) * 2).toBe(facts.customers.total);
    expect(sum((g) => g.cost) * 2).toBe(facts.help_assistant.bill);
    expect(sum((g) => g.without)).toBe(facts.six_weeks.how_to_without);
    expect(sum((g) => g.with)).toBe(facts.six_weeks.how_to_with);
    expect(TICKET_COST).toBe(facts.six_weeks.cost_of_a_ticket);
    expect(GROUPS[0].n).toBe(facts.six_weeks.new_customers);
    expect(SETUP).toEqual(facts.six_weeks.finished);
    expect([UPKEEP, CHANGE_COST, CUSTOMER_WORTH]).toEqual([facts.six_weeks.upkeep, facts.six_weeks.change, facts.six_weeks.first_year]);
    expect(MORE_A_MONTH).toBe(10);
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
    expect(good.map((e) => [e.sum.fewer, e.sum.bill])).toEqual([[144, 1440], [324, 2540], [144, 1440]]);
  });
  test("the winning sum counts everything, and is ahead by a clear margin after upkeep", () => {
    expect(BEST).toEqual({ fewer: 144, saved: 1728, more: 10, worth: 5760, bill: 1440, upkeep: 3000, total: 3048 });
    expect(threeMonths(plan("keep", "out", "out"), saw).sum).toEqual(BEST);
    for (const w of PLANS.map((p) => threeMonths(p, saw)).filter((e) => e.good)) expect(w.sum.total).toBeGreaterThan(0.5 * (w.sum.bill + w.sum.upkeep));
    // Tickets alone undersell it.
    expect(BEST.saved - BEST.bill - BEST.upkeep).toBe(-2712);
  });
  test("changing it for large customers pays for itself in nine to ten months", () => {
    const months = CHANGE_COST / (threeMonths(plan("keep", "out", "change"), saw).sum.total - BEST.total);
    expect(months).toBeGreaterThan(9);
    expect(months).toBeLessThan(10);
    const large = GROUPS[2];
    expect(1 - large.changed.with / large.without).toBeGreaterThan(0.25);
  });
  test("taking it out with notice is sensible until you've seen who finishes setup, and says what it cost", () => {
    const out = plan("out", "out", "out");
    const e = threeMonths(out, ["compare", "cost"]);
    expect([e.id, e.good, e.fair, e.sum.total]).toEqual(["flat", false, true, 0]);
    for (const said of ["$1,728", "$4,440", "10 fewer", "$5,760"]) expect(e.text).toContain(said);
    expect(e.cost).toContain("$3,048");
    expect(threeMonths(out, saw)).toMatchObject({ id: "gaveup", good: false, fair: false });
    expect(threeMonths({ ...out, exit: "tonight" }, saw).id).toBe("abrupt");
  });
  test("the right customers without the evidence loses to Gwen's sum, whatever you'd change", () => {
    for (const p of PLANS.filter((p) => threeMonths(p, saw).good)) {
      const e = threeMonths(p, ["compare", "cost", "ask"]);
      expect(e.id).toBe("undersold");
      const [saved, costs] = [...e.text.matchAll(/\$([\d,]+) a month in tickets.*?to \$([\d,]+)/g)].flatMap((m) => [m[1], m[2]].map((n) => +n.replace(",", "")));
      expect(saved).toBeLessThan(costs);
    }
  });
  test("no other ending leaves more than the good ones, and doing nothing leaves nothing", () => {
    for (const p of PLANS) {
      const e = threeMonths(p, saw);
      if (!e.good && e.id !== "flat") expect(e.sum.total).toBeLessThan(BEST.total);
    }
    expect(addUp([]).total).toBe(0);
  });
  test("the bad endings", () => {
    expect(id(plan("keep", "keep", "keep"))).toBe("popular");
    expect(id(plan("out", "out", "out"))).toBe("gaveup");
    expect(id(plan("out", "keep", "keep"))).toBe("backwards");
    expect(id(plan("keep", "out", "out"), ["total", "thumbs"])).toBe("unproven");
    expect(id(plan("keep", "out", "out", "asked"))).toBe("wrong");
    expect(id(plan("keep", "out", "out", "all"))).toBe("wrong");
    expect(id(plan("keep", "out", "out", "howto", "later"))).toBe("drift");
    expect(id(plan("keep", "keep", "out"))).toBe("costly");
    expect(threeMonths(plan("keep", "out", "out", "howto", "later"), saw).sum.total).toBeLessThan(0);
    expect(id(plan("keep", "out", "out", "howto", "planned", "tonight"))).toBe("abrupt");
  });
  test("the same answer for every group never wins, and nor does choosing without the comparison", () => {
    for (const m of MOVES) expect(threeMonths(plan(m, m, m), saw).good).toBe(false);
    expect(id(plan("change", "change", "change"))).toBe("thin");
    expect(PLANS.some((p) => threeMonths(p, ["total", "thumbs", "who", "setup", "cost"]).good)).toBe(false);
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
    expect([e.sum.bill, e.sum.fewer, e.sum.total]).toEqual([facts.help_assistant.bill, 144, -24912]);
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
