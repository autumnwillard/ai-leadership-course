import { describe, expect, it } from "vitest";
import { costOf, ending, GOAL, MINUTES, POTS, roomFor, STATIONS, type Left, type Way } from "./studio-model";

const WAYS: Way[] = ["say", "note", "build"];
const every = WAYS.flatMap((window) => WAYS.flatMap((table) => WAYS.flatMap((glaze) => WAYS.map((kiln): Left => ({ window, table, glaze, kiln })))));
const possible = every.filter((l) => costOf(l) <= MINUTES);
const all = (w: Way): Left => ({ window: w, table: w, glaze: w, kiln: w });

describe("studio", () => {
  it("has 20 pots at risk, and loses them all if you only tell people", () => {
    expect(STATIONS.reduce((n, s) => n + s.pots, 0)).toBe(POTS);
    expect(ending(all("say"))).toMatchObject({ kind: "gone", good: 0, won: false });
  });

  it("can't be won with notes alone", () => expect(ending(all("note"))).toMatchObject({ kind: "kiln", won: false }));

  it("leaves no time for the latch if you build the strongest thing every evening", () => {
    const left: Left = {};
    for (const s of STATIONS) left[s.id] = ([...WAYS].reverse().find((w) => s.ways[w].mins <= roomFor(left, s.id)))!;
    expect(left).toEqual({ window: "build", table: "build", glaze: "build", kiln: "note" });
    expect(ending(left).won).toBe(false);
  });

  it("can't be won by saving everything for the kiln", () => expect(ending({ ...all("say"), kiln: "build" }).won).toBe(false));

  it("can't save every pot, because that takes more time than there is", () => {
    expect(Math.min(...every.filter((l) => ending(l).lost === 0).map(costOf))).toBe(100);
    expect(Math.max(...possible.map((l) => ending(l).good))).toBe(GOAL);
  });

  it("is won only with a latch, something about the glaze, and one of two other things built", () => {
    for (const l of possible) {
      const should = l.kiln === "build" && l.glaze !== "say" && ((l.window === "build" && l.table === "note") || (l.table === "build" && l.window === "note"));
      expect(ending(l).won, JSON.stringify(l)).toBe(should);
    }
  });

  it("has two good endings with different losses", () => {
    expect(ending({ window: "note", table: "build", glaze: "note", kiln: "build" })).toMatchObject({ kind: "bowls", good: 18 });
    expect(ending({ window: "build", table: "note", glaze: "note", kiln: "build" })).toMatchObject({ kind: "plates", good: 18 });
  });

  it("is rarely won by chance", () => expect(possible.filter((l) => ending(l).won).length / possible.length).toBeLessThan(0.08));
});
