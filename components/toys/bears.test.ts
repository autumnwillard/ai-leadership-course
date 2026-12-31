import { describe, expect, it } from "vitest";
import { can, ending, HABITS, loose, news, OPEN, over, run, step, won, type Move, type Shop } from "./bears-model";

const MOVES: Move[] = ["boxes", "looks", "crowd", "night", "odd", "four", "watch", "stand", "mend"];
const ends: { s: Shop; path: Move[] }[] = [];
(function go(s: Shop, path: Move[]) {
  if (over(s)) return void ends.push({ s, path });
  for (const m of MOVES) if (can(s, m)) go(step(s, m), [...path, m]);
})(OPEN, []);
const wins = ends.filter(({ s }) => won(s));
const did = (m: Move) => ({ path }: { path: Move[] }) => path.includes(m);

describe("the toy hospital, over every possible eight weeks", () => {
  it("can be won, but rarely by accident", () => {
    expect(ends.length).toBeGreaterThan(10_000);
    expect(wins.length).toBeGreaterThan(0);
    expect(wins.length / ends.length).toBeLessThan(0.05);
  });

  it("is lost by copying everything, in any order", () => {
    const all = HABITS.map((h) => h.id);
    const copied = ends.filter(({ path }) => all.every((h) => path.includes(h)));
    expect(copied.length).toBeGreaterThan(0);
    expect(copied.some(({ s }) => won(s))).toBe(false);
    // Only the famous habits, without looking underneath.
    expect(ends.filter(({ path }) => path.every((m) => m === "mend" || HABITS.some((h) => h.id === m))).some(({ s }) => won(s))).toBe(false);
  });

  it("is lost by copying nothing, and by building without ever letting go", () => {
    expect(won(run(Array(8).fill("mend")))).toBe(false);
    expect(wins.filter(({ path }) => !path.includes("odd"))).toEqual([]);
    const careful = run(["boxes", "watch", "stand", "stand", "odd", "mend", "mend", "mend"]);
    expect(won(careful)).toBe(false);
    expect(ending(careful).title).toMatch(/kept it safe/);
  });

  it("never lets the two whole habits win that you have no ground for", () => {
    expect(wins.filter(did("looks"))).toEqual([]);
    expect(wins.filter(did("crowd"))).toEqual([]);
  });

  it("needs trust first: watch, then the stand, then fewer looks", () => {
    for (const { path } of wins) {
      expect(path.indexOf("watch")).toBeLessThan(path.indexOf("stand"));
      expect(path.lastIndexOf("stand")).toBeLessThan(path.indexOf("odd"));
    }
  });

  it("has different ways to win, each with its own cost", () => {
    const day = wins.filter((w) => !did("night")(w)), night = wins.filter((w) => !did("four")(w));
    expect(day.length).toBeGreaterThan(5);
    expect(night.length).toBeGreaterThan(5);
    expect(ending(day[0].s).cost).toMatch(/questions/);
    expect(ending(night[0].s).cost).toMatch(/early every day/);
    for (const { s } of wins) expect(ending(s).cost).toBeTruthy();
    // The box that needs nothing can come first or late.
    expect(wins.some(({ path }) => path[0] === "boxes")).toBe(true);
    expect(wins.some(({ path }) => path[0] === "watch")).toBe(true);
  });

  it("explains every ending and every week", () => {
    const titles = new Set(ends.map(({ s }) => ending(s).title));
    expect([...titles].sort()).toEqual([
      "A bear came back", "A music box came back", "Everybody is waiting for you", "Hardly any toys are waiting, and nothing came loose",
      "Thirty more helpers, and no time for them", "You kept it safe, and toys kept waiting", "You were nearly there",
    ]);
    for (const m of MOVES) expect(news(run([m]))).toMatch(/\.$/);
    expect(loose(run(["looks"]))).toBe(true);
  });
});
