import { describe, expect, it } from "vitest";
import { CHANGE, GAUGES, watch, WEEKS } from "./drift-model";

describe("drift", () => {
  it("never notices with the two numbers the line reports about itself", () => {
    expect(watch(["tests", "shipped"])).toMatchObject({ week: undefined, bad: 21 });
  });

  it("notices soonest by reading a few, and a week later for free", () => {
    for (const g of GAUGES.filter((g) => g.id !== "friday")) expect(watch(["friday", g.id])).toMatchObject({ week: 6, bad: 3, hours: true });
    expect(watch(["undone", "again"])).toMatchObject({ week: 7, bad: 6, hours: false });
    expect(watch(["tests", "again"]).week).toBe(8);
  });

  it("only calls a week clear when it's above every week before the change", () => {
    for (const g of GAUGES) {
      expect(g.weeks).toHaveLength(WEEKS);
      const usual = Math.max(...g.weeks.slice(0, CHANGE - 1));
      if (g.notice) {
        expect(g.notice).toBeGreaterThanOrEqual(CHANGE);
        expect(g.weeks[g.notice - 1]).toBeGreaterThan(usual * 1.5);
        for (const n of g.weeks.slice(0, g.notice - 1)) expect(n).toBeLessThan(usual * 1.5);
      }
    }
  });
});
