import { describe, expect, it } from "vitest";
import { BILLS, LINES, MONTHS, page, RENT, repair, ROOM, SAYS, won, type LineId } from "./fridge-model";

const ids = LINES.map((l) => l.id);
const facts = LINES.filter((l) => l.fact).map((l) => l.id);
const sets = Array.from({ length: 2 ** ids.length }, (_, n) => ids.filter((_, i) => n & (1 << i)));
const amounts = (told: LineId[]) => MONTHS.map((m) => page(m, told).rows.map((r) => r.total));

describe("the bills page", () => {
  it("always adds up to the bills, in whole dollars", () => {
    for (const told of sets)
      for (const m of MONTHS) {
        const { rows } = page(m, told);
        expect(rows.reduce((n, r) => n + r.total, 0)).toBe(RENT + BILLS[m].power + BILLS[m].food);
        for (const r of rows) for (const n of [r.rent, r.power, r.food]) expect(Number.isInteger(n)).toBe(true);
      }
  });

  it("is won with the four facts, and nothing else that fits", () => {
    const winners = sets.filter((s) => s.length <= ROOM && won(s, MONTHS));
    expect(winners).toEqual([facts]);
  });

  it("isn't won until both months have been opened", () => expect(won(facts, ["May"])).toBe(false));

  it("looks right in May before June shows what's missing", () => {
    const told: LineId[] = ["room", "food", "bank"];
    expect(page("May", told).right).toBe(true);
    expect(page("June", told).right).toBe(false);
  });

  it("changes nobody's amount when you only tell the agent how to work", () => {
    for (const l of LINES.filter((l) => !l.fact)) expect(amounts([l.id])).toEqual(amounts([]));
  });
});

describe("the repair", () => {
  it("is right both times only if you say what happened, what you wanted and why", () =>
    expect(SAYS.filter((s) => repair("July", s.id).ok && repair("October", s.id).ok).map((s) => s.id)).toEqual(["story"]));
  it("can be right once and wrong the next time", () => expect([repair("July", "number").ok, repair("October", "number").ok]).toEqual([true, false]));
});
