import { describe, expect, it } from "vitest";
import { BEGIN, ending, HALVES, INSIDE, KEEPER, LIMIT, NEED, next, play, SPREAD, START, TEST, usingIn, type Choices } from "./strands-model";

const every: Choices[] = SPREAD.flatMap((a) => KEEPER.flatMap((b) => TEST.flatMap((c) => INSIDE.map((d) => ({ spread: a.id, keeper: b.id, test: c.id, inside: d.id })))));
const halves = HALVES.map((_, i) => i);
const stay = (c: Choices, half: number) => ending(play(Array(6).fill(c), half));
const kinds = (c: Partial<Choices>) => halves.map((h) => stay({ ...START, ...c }, h).kind);

describe("strands", () => {
  it("wins the same three ways in every half-year if you never change your mind", () => {
    for (const h of halves)
      expect(every.filter((c) => stay(c, h).won).map((c) => Object.values(c).join(" "))).toEqual(["auto two all none", "auto two first most", "auto two first none"]);
  });

  it("loses if nobody decides anything", () => expect(kinds({})).toEqual(["copies", "copies", "copies"]));

  it("loses with the most careful choices, because repairs wait for approval", () => {
    expect(kinds({ spread: "auto", keeper: "two", test: "agree", inside: "most" })).toEqual(["waited", "waited", "waited"]);
    for (const c of every.filter((c) => c.test === "agree")) expect(halves.some((h) => stay(c, h).won)).toBe(false);
  });

  it("has two different good endings, and each gives something up", () => {
    const all: Choices = { spread: "auto", keeper: "two", test: "first", inside: "most" }, small: Choices = { ...all, test: "all", inside: "none" };
    for (const h of halves) {
      const a = play(Array(6).fill(all), h), b = play(Array(6).fill(small), h);
      expect([ending(a).kind, ending(b).kind]).toEqual(["all", "small"]);
      expect(a.spent).toBeGreaterThan(b.spent + 10);
      expect([usingIn(a, "shared").length, usingIn(b, "shared").length]).toEqual([6, 4]);
    }
  });

  it("names the one thing that went wrong", () => {
    const good: Choices = { spread: "auto", keeper: "two", test: "first", inside: "most" };
    expect(kinds({ ...good, test: "all" })).toEqual(["bad", "bad", "bad"]);
    expect(kinds({ ...good, keeper: "one" })).toEqual(["broken", "broken", "broken"]);
    expect(kinds({ ...good, inside: "any" })).toEqual(["long", "long", "long"]);
    expect(kinds({ ...good, spread: "folder" })).toEqual(["folder", "folder", "folder"]);
  });

  it("only wins with a second person before Theo leaves and one version when the tickets move", () => {
    let seed = 7, wins = 0, early = 0;
    const pick = () => every[(seed = (seed * 48271) % 2147483647) % every.length];
    for (let i = 0; i < 20000; i++) {
      const half = i % HALVES.length, plan = Array.from({ length: 6 }, pick);
      // Half of the sample settles down after a while, as people do.
      const settle = i % 2 ? 6 : (seed % 5) + 1;
      const played = plan.map((c, m) => (m < settle ? c : plan[settle]));
      const s = play(played, half), e = ending(s);
      expect(s.month).toBe(6);
      if (!e.won) continue;
      wins++;
      expect(e.net).toBeGreaterThanOrEqual(NEED);
      expect(e.wrong).toBeLessThanOrEqual(LIMIT);
      const h = HALVES[half];
      const second = played[h.leaves - 2]?.keeper === "two" && played[h.leaves - 1].keeper === "two";
      if (!second) early++;
      expect(played[h.moved - 1].spread, JSON.stringify(played)).toBe("auto");
    }
    expect(wins).toBeGreaterThan(5);
    expect(early).toBe(0);
  });

  it("lets you recover from a start with copies", () => {
    const good: Choices = { spread: "auto", keeper: "two", test: "first", inside: "most" };
    expect(ending(play([START, good, good, good, good, good], 0)).won).toBe(true);
  });

  it("always has some news, and never touches the state it was given", () => {
    const frozen = JSON.stringify(BEGIN);
    for (const c of every) for (const h of halves) {
      let s = BEGIN;
      for (let m = 0; m < 6; m++) {
        s = next(s, c, h);
        expect(s.news.length).toBeGreaterThan(0);
      }
    }
    expect(JSON.stringify(BEGIN)).toBe(frozen);
  });
});
