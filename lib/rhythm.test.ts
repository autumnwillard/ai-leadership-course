import { describe, expect, it } from "vitest";
import { describeWeek, wave, weekDays } from "./rhythm";

// Thursday 5 Nov 2026, local time.
const THU = new Date(2026, 10, 5, 15, 0);

describe("weekDays", () => {
  it("covers Monday to Sunday of the current week, with today and future days marked", () => {
    const days = weekDays([{ date: "2026-11-02", items: 6 }, { date: "2026-10-30", items: 9 }], THU);
    expect(days.map((d) => d.date)).toEqual(["2026-11-02", "2026-11-03", "2026-11-04", "2026-11-05", "2026-11-06", "2026-11-07", "2026-11-08"]);
    expect(days[0].items).toBe(6); // last week's row is ignored
    expect(days.findIndex((d) => d.today)).toBe(3);
    expect(days.filter((d) => d.future).map((d) => d.label)).toEqual(["Fri", "Sat", "Sun"]);
  });

  it("starts the week on Monday even on a Sunday", () => {
    expect(weekDays([], new Date(2026, 10, 8))[0].date).toBe("2026-11-02");
  });
});

describe("wave", () => {
  const days = weekDays([{ date: "2026-11-02", items: 6 }, { date: "2026-11-03", items: 11 }, { date: "2026-11-05", items: 4 }], THU);
  const w = wave(days);

  it("spikes on active days, higher for more activity", () => {
    expect(w.peaks[0]).not.toBeNull();
    expect(w.peaks[2]).toBeNull();
    expect(w.peaks[1]![1]).toBeLessThan(w.peaks[0]![1]); // y grows downward
  });

  it("is one path the rider can follow, and today sits part-way along it", () => {
    expect(w.d.startsWith("M")).toBe(true);
    expect(w.d.split("L")).toHaveLength(w.points.length);
    expect(w.todayAt).toBeGreaterThan(0.4);
    expect(w.todayAt).toBeLessThan(0.9);
  });

  it("describes the week in words", () => {
    expect(describeWeek(days)).toBe(
      "This week so far. Monday: 6 activities. Tuesday: 11 activities. Wednesday: no session. Thursday (today): 4 activities.",
    );
  });
});
