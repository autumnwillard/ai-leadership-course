import { describe, expect, it } from "vitest";
import { ARRIVED, average, COUNTS, DECISIONS, GAVE_UP, IN_FRAME, KEPT, LAST_AUGUST, MINUTES, monthOf, NEVER, NOW, OUT_OF, SEAT_YEAR, SENT, timeChart, countChart, verdict, workChart, type Time, type Use, type Work } from "./frame-model";

const uses = (["opened", "seat", "staff"] as const).flatMap((outOf) => (["once", "weekly", "daily"] as const).map((counts): Use => ({ outOf, counts })));
const times = Array.from({ length: ARRIVED + 1 }, (_, start) => (["first", "last"] as const).map((versus): Time => ({ start, versus }))).flat();
const works = (["kept", "tried", "team"] as const).flatMap((who) => (["never", "march"] as const).map((versus): Work => ({ who, versus })));

describe("frame", () => {
  it("starts with the three claims in the lesson, and none of them is fair", () => {
    expect(verdict("use", SENT)).toMatchObject({ headline: "92% use it every week", fair: false });
    expect(verdict("time", SENT)).toMatchObject({ headline: "Time per question fell 40%", fair: false });
    expect(verdict("work", SENT)).toMatchObject({ headline: "People who use it finish twice as much", fair: false });
  });

  it("is only fair about seats when it's out of seats, and not too strict", () => {
    expect(uses.filter((u) => countChart(u).fair)).toEqual([{ outOf: "seat", counts: "once" }, { outOf: "seat", counts: "weekly" }]);
    expect(countChart({ outOf: "seat", counts: "weekly" }).headline).toBe("38% use it every week");
  });

  it("is only fair about work for everybody who tried it, next to themselves in March", () => {
    expect(works.filter((w) => workChart(w).fair)).toEqual([{ who: "tried", versus: "march" }]);
    expect(workChart({ who: "tried", versus: "march" }).headline).toBe("People who tried it finish 12% more");
  });

  it("is fair about time when August is next to a month that's as quiet, after the letters", () => {
    for (const t of times.filter((t) => t.versus === "first")) expect(timeChart(t).fair, monthOf(t.start)).toBe(t.start >= 12 && MINUTES[t.start] <= 23);
    for (const t of times.filter((t) => t.versus === "last")) expect(timeChart(t).fair).toBe(t.start <= LAST_AUGUST);
    expect(monthOf(LAST_AUGUST)).toBe("August last year");
    expect(monthOf(NOW)).toBe("August this year");
    expect(timeChart({ start: LAST_AUGUST, versus: "first" }).headline).toBe("Time per question fell 5%");
  });

  it("isn't fair just because the frame is as wide as it goes", () => {
    for (const counts of ["once", "weekly", "daily"] as const) expect(countChart({ outOf: "staff", counts }).fair).toBe(false);
    expect(timeChart({ start: 0, versus: "first" }).fair).toBe(false);
    for (const versus of ["never", "march"] as const) expect(workChart({ who: "team", versus }).fair).toBe(false);
  });

  it("draws as many people as it says", () => {
    expect([KEPT.length, KEPT.length + GAVE_UP.length, KEPT.length + GAVE_UP.length + NEVER.length]).toEqual(Object.values(IN_FRAME));
    expect([KEPT, GAVE_UP, NEVER].map((g) => [average(g, "march"), average(g, "august")])).toEqual([[8, 10], [5, 4], [5, 5]]);
    expect(COUNTS.once).toBe(OUT_OF.opened);
  });

  it("has two good decisions, each with a cost, and the cautious ones lose", () => {
    expect(DECISIONS.filter((d) => d.good).map((d) => d.id)).toEqual(["fifty", "lot"]);
    for (const d of DECISIONS.filter((d) => d.good)) expect(d.price).toContain("What it cost you");
    const [all, fifty, lot, stop] = DECISIONS;
    expect((all.seats - all.used) * SEAT_YEAR).toBe(25920);
    expect(all.cost - fifty.cost).toBe(25200);
    expect(lot.cost - fifty.cost).toBe(3690);
    expect(fifty.cost - stop.cost).toBe(18000);
  });
});
