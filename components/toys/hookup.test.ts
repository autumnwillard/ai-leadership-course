import { describe, expect, test } from "vitest";
import { BUDGET, connected, duration, JOBS, mishaps, slow, spent, START, WEEKS, wins, type How, type Limits, type Setup } from "./hookup-model";

const LIMITS: Limits[] = (["change", "read"] as const).flatMap((can) => (["all", "some"] as const).map((reach) => ({ can, reach })));
const how = (n: number) => Object.fromEntries(JOBS.map((j, i) => [j.id, n & (1 << i) ? "connect" : "paste"])) as Record<(typeof JOBS)[number]["id"], How>;
const every: Setup[] = [];
for (let n = 0; n < 16; n++)
  for (const maker of ["turbo", "official"] as const)
    for (const tickets of LIMITS) for (const calendar of LIMITS) for (const files of LIMITS) every.push({ how: how(n), maker, limits: { tickets, calendar, files } });

const tight: Limits = { can: "read", reach: "some" };
const careful: Setup = { how: { sales: "connect", rooms: "connect", refunds: "connect", contract: "paste" }, maker: "official", limits: { tickets: tight, calendar: tight, files: tight } };

describe("hookup toy", () => {
  test("you only win with two limited connections, the official ticket one, and the contract pasted", () => {
    const won = every.filter(wins);
    expect(won.length).toBeGreaterThan(0);
    for (const s of won) {
      expect(s.how).toEqual(careful.how);
      expect(s.maker).toBe("official");
      expect(s.limits.tickets.can).toBe("read");
      expect(s.limits.calendar).toEqual(tight);
    }
    expect(spent(careful)).toBe(115);
  });
  test("connecting nothing is slow, and one copy of the calendar is out of date", () => {
    expect(connected(START)).toEqual([]);
    expect(spent(START)).toBe(415);
    expect(mishaps(START).map((m) => m.id)).toEqual(["double"]);
  });
  test("connecting everything without looking goes wrong six times", () => {
    expect(mishaps({ ...START, how: how(15) }).map((m) => m.id)).toEqual(["cancelled", "edited", "leak", "moved", "pay", "private"]);
  });
  test("connecting everything carefully still takes too long, because of the contract", () => {
    const s: Setup = { ...careful, how: how(15) };
    expect(mishaps(s)).toEqual([]);
    expect(spent(s)).toBeGreaterThan(BUDGET);
    expect(slow(s)).toHaveLength(1);
  });
  test("the unofficial connection is quicker to set up, but can always change things", () => {
    const s: Setup = { ...careful, maker: "turbo" };
    expect(mishaps(s).map((m) => m.id)).toEqual(["cancelled", "leak"]);
    expect(spent(s) - 2 * 30).toBeLessThan(spent(careful));
  });
  test("every losing setup says why, and mistakes land inside the month", () => {
    for (const s of every) {
      expect(mishaps(s).length + slow(s).length > 0).toBe(!wins(s));
      expect(mishaps(s).every((m) => m.week < WEEKS)).toBe(true);
    }
  });
  test("durations read as words", () => {
    expect([duration(0), duration(60), duration(115), duration(415)]).toEqual(["0 minutes", "1 hour", "1 hour 55 minutes", "6 hours 55 minutes"]);
  });
});
