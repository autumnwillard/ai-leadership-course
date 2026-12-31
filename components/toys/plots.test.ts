import { describe, expect, it } from "vitest";
import { canHold, ending, hold, ITEMS, PLANS, START, SURPRISES, type ItemId, type State } from "./plots-model";

const packs = Array.from({ length: 2 ** ITEMS.length }, (_, n) => ITEMS.filter((_, i) => n & (1 << i)).map((i) => i.id)).filter(canHold);
const run = (...p: ItemId[][]) => ending(p.reduce<State>(hold, START));
const all = [...packs.map((p) => [p]), ...packs.flatMap((a) => packs.map((b) => [a, b]))].map((p) => ({ p, e: run(...p) }));
const wins = all.filter((x) => x.e.won);

describe("plots", () => {
  it("has two good endings, and both cost something", () => {
    expect(new Set(wins.map((x) => x.e.kind))).toEqual(new Set(["once", "twice"]));
    for (const { e } of wins) expect(e.reviews === 2 || e.late.length === 1).toBe(true);
  });
  it("is only won with both pages, and the note about what they don't show", () => {
    for (const { p } of wins) for (const need of ["one", "all", "rules"] as const) expect(p.flat()).toContain(need);
  });
  it("is never won with pages that look finished, or by starting with the document", () => {
    for (const { p } of wins) {
      expect(p.flat()).not.toContain("look");
      expect(p[0]).not.toContain("doc");
    }
  });
  it("loses with the document alone, the notes alone, one page, or pages without notes", () => {
    expect(run(["doc"])).toMatchObject({ won: false, kind: "words" });
    expect(run(["why", "out", "rules"])).toMatchObject({ won: false, kind: "words" });
    expect(run(["one", "why", "out", "rules"])).toMatchObject({ won: false, kind: "single" });
    expect(run(["one", "all"])).toMatchObject({ won: false, kind: "rules" });
  });
  it("wins in one review with one thing left out, or in two with nothing left out", () => {
    expect(run(["one", "all", "rules", "why"])).toMatchObject({ won: true, kind: "once", weeks: 5 });
    expect(run(["one", "all", "rules", "out"])).toMatchObject({ won: true, kind: "once", weeks: 5 });
    expect(run(["one", "all", "rules", "why"], ["out"])).toMatchObject({ won: true, kind: "twice", weeks: 5, late: [] });
    expect(run(["one", "all"], ["rules", "why", "out"])).toMatchObject({ won: true, kind: "twice" });
  });
  it("can't fit everything into one review", () => expect(canHold(["one", "all", "rules", "why", "out"])).toBe(false));
  it("shows finished-looking pages again without the finish, but keeps the harm", () => {
    const e = run(["one", "all", "look"], ["one", "all", "rules"]);
    expect(e.late.map((l) => l.title)).toContain("It was announced too early");
    expect(e.late.map((l) => l.title)).not.toContain("Wren could have told you");
  });
  it("gives both plans the same eight weeks, and says when each surprise comes out", () => {
    for (const p of PLANS) expect(p.blocks.reduce((n, b) => n + b[1], 0)).toBe(8);
    for (const s of SURPRISES) expect(s.at[1]).toBeLessThan(s.at[0]);
  });
});
