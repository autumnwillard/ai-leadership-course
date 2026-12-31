import { describe, expect, it } from "vitest";
import { GOAL, june, juneText, LINES, MONTHS, spent, START, TODAY, type Plan } from "./redraw-model";

const plan = (o: Partial<Plan>): Plan => ({ ...START, ...o });
/** Every way to give out the months, up to what each job can use. */
const possible = LINES.reduce<Plan[]>((plans, l) => plans.flatMap((p) => Array.from({ length: l.need + 1 }, (_, m) => ({ ...p, [l.id]: m }))), [START]).filter((p) => spent(p) <= MONTHS);

describe("redraw", () => {
  it("starts with 120 pupils waiting, and nothing changes by itself", () => {
    expect(june(START)).toMatchObject({ kind: "none", waiting: TODAY, repairDays: 12, hours: 0 });
  });

  it("is won only by changing repairs or by starting to use the photos, with a person still deciding on charges", () => {
    for (const p of possible) expect(june(p).won, JSON.stringify(p)).toBe((p.repairs === 3 || (p.photos === 3 && p.repairs !== 2)) && p.charges < 2);
  });

  it("can't be won by adding AI to every step you can afford", () => {
    const all = possible.filter((p) => spent(p) > 0 && Object.values(p).every((m) => m <= 1));
    expect(all.length).toBeGreaterThan(50);
    for (const p of all) {
      expect(june(p).kind).toBe("spread");
      expect(june(p).waiting).toBeGreaterThanOrEqual(110);
    }
  });

  it("loses with the loudest request, the best demo, or an agent that decides who pays", () => {
    for (const p of possible.filter((p) => p.repairs < 3 && p.photos < 3)) expect(june(p).waiting).toBeGreaterThan(GOAL);
    expect(june(plan({ calls: 3, report: 2 })).kind).toBe("elsewhere");
    expect(june(plan({ repairs: 3, charges: 2 }))).toMatchObject({ kind: "school", waiting: 50 });
  });

  it("has no plan that does both big changes, so each good ending gives something up", () => {
    expect(possible.some((p) => p.repairs === 3 && p.photos === 3)).toBe(false);
    expect(june(plan({ repairs: 3 }))).toMatchObject({ kind: "quick", waiting: 50, breaking: 70, repairDays: 5 });
    expect(june(plan({ photos: 3 }))).toMatchObject({ kind: "early", waiting: 60, breaking: 35, repairDays: 12 });
  });

  it("makes things worse if repairs are left half finished", () => {
    expect(june(plan({ repairs: 2 })).waiting).toBeGreaterThan(TODAY);
    expect(june(plan({ photos: 3, repairs: 2 })).kind).toBe("half");
  });

  it("gives back more hours in a losing plan than in some winning ones", () => {
    const hours = (p: Partial<Plan>) => june(plan(p)).hours;
    expect(hours({ invoices: 1, calls: 1, repairs: 1, charges: 1, report: 1 })).toBeGreaterThan(hours({ photos: 3 }));
  });

  it("says what happened to every job you spent time on, and to the calls you didn't touch", () => {
    for (const p of possible) for (const l of LINES) if (p[l.id]) expect(juneText(l, june(p))).toBeTruthy();
    expect(juneText(LINES[0], june(plan({ repairs: 3 })))).toContain("fewer schools call");
    expect(juneText(LINES[0], june(START))).toBeNull();
  });
});
