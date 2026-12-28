import { describe, expect, test } from "vitest";
import { DRAFT, OFF, play, SPEED, WHEN, WHO, type Off, type Rule, type Speed, type When, type Who } from "./switchoff-model";

const keys = <T extends string>(o: Record<T, string>) => Object.keys(o) as T[];
const ALL: Rule[] = keys<When>(WHEN).flatMap((when) => keys<Who>(WHO).flatMap((who) => keys<Off>(OFF).flatMap((off) => keys<Speed>(SPEED).map((speed) => ({ when, who, off, speed })))));
const good = (when: When, part: Partial<Rule> = {}): Rule => ({ when, who: "sam", off: "part", speed: "day", ...part });

describe("switchoff toy", () => {
  test("no single rule covers both the sudden and the slow failure", () => {
    expect(ALL.filter((r) => play([r]).won)).toEqual([]);
  });
  test("two rules win only if both are clear, same-day and have a named person, and the sudden one leaves how-to answers on", () => {
    const meant = (a: Rule, b: Rule) => a.when === "harm" && a.off === "part" && b.when === "weekly" && [a, b].every((r) => r.speed === "day" && r.who !== "team");
    let wins = 0;
    for (const a of ALL)
      for (const b of ALL) {
        const { won } = play([a, b]);
        if (won !== (meant(a, b) || meant(b, a))) throw new Error(JSON.stringify([a, b, won]));
        if (won) wins++;
      }
    expect(wins).toBe(16); // eight pairs, in either order
  });
  test("a good rule stops the harm after one clinic", () => {
    expect(play([good("harm")]).clinics.at(-1)).toBe(1);
  });
  test("each weak part lets more clinics get hit", () => {
    expect(play([DRAFT]).clinics.at(-1)).toBe(13);
    expect(play([good("vague")]).clinics.at(-1)).toBe(9);
    expect(play([good("harm", { who: "team" })]).clinics.at(-1)).toBe(4);
    expect(play([good("harm", { speed: "soon" })]).clinics.at(-1)).toBe(5);
    expect(play([good("ten")]).clinics.at(-1)).toBe(10);
  });
  test("a thumbs-down rule switches off good answers", () => {
    const run = play([good("thumbs", { off: "all" })]);
    expect(run.clinics.at(-1)).toBe(0);
    expect(run.problems).toHaveLength(1);
    expect(run.problems[0]).toContain("lost help that was working for 8 days");
  });
});
