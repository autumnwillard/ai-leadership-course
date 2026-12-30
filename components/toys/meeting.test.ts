import { describe, expect, test } from "vitest";
import { LINES, outcome, QUESTIONS, wayOf, worth, type Ask } from "./meeting-model";

const ALL: Ask[] = LINES.flatMap((l, line) => l.ways.map((_, way) => ({ line, way })));
const trios = ALL.flatMap((a, i) => ALL.slice(i + 1).flatMap((b, j) => ALL.slice(i + j + 2).map((c) => [a, b, c])));
const good = (line: number): Ask => ({ line, way: LINES[line].ways.findIndex((w) => w.found) });

describe("meeting toy", () => {
  test("a yes never wins, whatever you asked", () => {
    for (const t of [[], ...trios]) expect(outcome(t, true).win).toBe(false);
  });
  test("a no wins only if you know it's untested and that nobody would notice", () => {
    for (const t of trios) {
      const facts = t.filter((a) => wayOf(a).found).map((a) => a.line);
      expect(outcome(t, false).win).toBe(facts.includes(7) && (facts.includes(2) || facts.includes(3)));
    }
    expect(outcome([], false).win).toBe(false);
  });
  test("picking questions at random rarely wins", () => {
    expect(trios[0]).toHaveLength(QUESTIONS);
    expect(trios.filter((t) => outcome(t, false).win).length / trios.length).toBeLessThan(0.03);
  });
  test("the right line isn't enough if you ask for reassurance", () => {
    const poor = (line: number): Ask => ({ line, way: LINES[line].ways.findIndex((w) => !w.found) });
    expect(outcome([poor(2), poor(3), poor(7)], false).win).toBe(false);
  });
  test("true answers about things that don't matter today don't win", () => {
    expect(outcome([good(1), good(4), good(5)], false).win).toBe(false);
  });
  test("each vague claim has one question that gets a fact, and it isn't always in the same place or the longest", () => {
    const vague = LINES.filter((l) => l.ways.some((w) => w.found));
    expect(vague).toHaveLength(6);
    for (const l of vague) expect(l.ways.filter((w) => w.found)).toHaveLength(1);
    expect(new Set(vague.map((l) => l.ways.findIndex((w) => w.found))).size).toBe(3);
    const longest = vague.filter((l) => { const g = l.ways.find((w) => w.found)!; return l.ways.every((w) => w.ask.length <= g.ask.length); });
    expect(longest.length).toBeLessThanOrEqual(3);
  });
  test("every question is explained afterwards", () => {
    for (const a of ALL) expect(worth(a).text.length).toBeGreaterThan(20);
  });
});
