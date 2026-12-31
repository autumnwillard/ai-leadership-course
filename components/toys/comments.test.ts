import { describe, expect, it } from "vitest";
import { DAYS, daysFor, LAST_MONTH, nextMonth, START, TOPICS, verdict, type Picks, type TopicId } from "./comments-model";

const every = TOPICS.reduce<Picks[]>((all, t) => all.flatMap((p) => t.options.map((o) => ({ ...p, [t.id]: o.id }))), [START]);
const tally = (topic: TopicId, id: string) => {
  const v = LAST_MONTH.filter((c) => c.topic === topic).map((c) => verdict(c, { ...START, [topic]: id }));
  return { missed: v.filter((x) => x === "missed").length, alarms: v.filter((x) => x === "alarm").length };
};

describe("comments toy", () => {
  it("can be won in exactly three ways, each covering all three costly comments", () => {
    const wins = every.filter((p) => nextMonth(p).win);
    expect(wins.map((p) => `${p.log} ${p.time} ${p.skip} ${p.name} ${p.why}`).sort()).toEqual([
      "exact exact exact lena lena",
      "exact never exact lena lena",
      "never exact exact lena lena",
    ]);
    // Each way costs something different: days, false alarms, or work that's left for Lena.
    expect(wins.map((p) => [daysFor(p), nextMonth(p).alarms, nextMonth(p).unneeded])).toEqual(expect.arrayContaining([[1.5, 3, 1], [3, 1, 0], [3, 2, 1]]));
  });

  it("loses if you leave everything to Lena, or put the widest check on everything", () => {
    expect(nextMonth(START).harms.map((t) => t.id)).toEqual(["log", "time", "skip"]);
    const wide = nextMonth({ log: "wide", time: "wide", skip: "wide", name: "wide", why: "wide" });
    expect(wide.on).toBe(false);
    expect(wide.weeks[0].off).toBeDefined();
    expect(wide.harms.length).toBeGreaterThan(0);
  });

  it("loses if you add a check for a name or a reason to a set that works", () => {
    for (const extra of [{ name: "wide" }, { name: "exact" }, { why: "wide" }, { why: "exact" }])
      expect(nextMonth({ log: "exact", time: "exact", skip: "exact", name: "lena", why: "lena", ...extra } as Picks).on).toBe(false);
  });

  it("doesn't leave enough time to make both mistakes impossible", () => {
    expect(daysFor({ ...START, log: "never", time: "never" })).toBeGreaterThan(DAYS);
  });

  it("shows on last month's changes what's wrong with the poor checks", () => {
    expect(tally("log", "wide")).toEqual({ missed: 1, alarms: 2 });
    expect(tally("log", "exact")).toEqual({ missed: 0, alarms: 0 });
    expect(tally("time", "wide")).toEqual({ missed: 0, alarms: 3 });
    expect(tally("time", "exact")).toEqual({ missed: 1, alarms: 1 });
    expect(tally("skip", "wide")).toEqual({ missed: 0, alarms: 2 });
    expect(tally("name", "exact")).toEqual({ missed: 2, alarms: 2 });
    expect(tally("why", "exact")).toEqual({ missed: 2, alarms: 3 });
  });

  it("keeps a fix in the code working after the checks are switched off", () => {
    const r = nextMonth({ log: "never", time: "wide", skip: "wide", name: "exact", why: "lena" });
    expect(r.on).toBe(false);
    expect(r.harms.map((t) => t.id)).not.toContain("log");
  });
});
