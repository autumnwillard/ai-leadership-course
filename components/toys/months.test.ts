import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { describe, expect, test } from "vitest";
import { breaks, DAYS, daysFor, EVENTS, JANUARY, LINES, play, runOn, say, SOURCES, wins, type Plan } from "./months-model";

const ALL = LINES.reduce<Partial<Plan>[]>((ps, l) => ps.flatMap((p) => l.options.map((o) => ({ ...p, [l.id]: o.id }))), [{}]) as Plan[];
const BEST: Plan = { model: "test", budget: "dated", access: "two", review: "tests", rules: "again" };
const pick = (by: (o: { days: number }[]) => number) => Object.fromEntries(LINES.map((l) => [l.id, l.options[by(l.options)].id])) as Plan;

describe("months toy", () => {
  test("one plan of the 243 lasts and fits in the days", () => {
    expect(ALL).toHaveLength(243);
    expect(ALL.filter(wins)).toEqual([BEST]);
  });
  test("no simple habit wins: always the quickest, the slowest, or the same place in the list", () => {
    const days = (o: { days: number }[]) => o.map((x) => x.days);
    expect(wins(pick((o) => days(o).indexOf(Math.min(...days(o)))))).toBe(false);
    const slowest = pick((o) => days(o).indexOf(Math.max(...days(o))));
    expect(Object.keys(breaks(slowest)).length).toBeGreaterThan(2);
    expect(daysFor(slowest)).toBeGreaterThan(DAYS);
    for (const i of [0, 1, 2]) expect(wins(pick(() => i))).toBe(false);
  });
  test("a model of your own lasts, but takes more days than the team has", () => {
    const own = { ...BEST, access: "own" };
    expect(breaks(own)).toEqual({});
    expect(daysFor(own)).toBeGreaterThan(DAYS);
  });
  test("every line can break in two ways, or break once and cost too much", () => {
    for (const l of LINES) {
      const losers = l.options.filter((o) => !wins({ ...BEST, [l.id]: o.id }));
      expect(losers).toHaveLength(2);
    }
  });
  test("every effect has something to say, and a line breaks only once", () => {
    for (const p of ALL) {
      const fx = play(p).flat();
      for (const f of fx) expect(f.text?.length).toBeGreaterThan(20);
      const broke = fx.filter((f) => f.broke).map((f) => f.line);
      expect(new Set(broke).size).toBe(broke.length);
    }
  });
  test("time stops at each event that breaks something, then at January", () => {
    expect(runOn(BEST, 0)).toBe(JANUARY);
    const one = { ...BEST, access: "one" };
    expect(runOn(one, 0)).toBe(1);
    expect(runOn(one, 1)).toBe(JANUARY);
  });
  test("events are in order, and dates and links match facts.yaml", () => {
    const facts = parse(readFileSync("content/data/facts.yaml", "utf8")) as { id: string; source: string; date: string; eventDate?: string; confidence: string }[];
    expect(EVENTS.map((e) => e.date)).toEqual(EVENTS.map((e) => e.date).sort());
    const used = EVENTS.flatMap((e) => {
      const ids = [...e.text.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
      expect(ids.length).toBeGreaterThan(0);
      for (const id of ids) {
        const f = facts.find((x) => x.id === id)!;
        expect(SOURCES[id]).toBe(f.source);
        expect(f.confidence).not.toBe("secondary");
        // The suspension came three days after the launch that the fact is dated by.
        // Products already on sale got a later date, which the event gives in its text.
        if (id === "eu-ai-content-marking-deadline") expect(e.text).toContain(say(f.eventDate!));
        else if (id !== "fable-5-suspension") expect(f.eventDate ?? f.date).toBe(e.date);
      }
      return ids;
    });
    expect(used.sort()).toEqual(Object.keys(SOURCES).sort());
  });
});
