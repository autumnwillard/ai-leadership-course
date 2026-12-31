import { describe, expect, it } from "vitest";
import { COSTLY, daysIn, ending, eventsIn, PIECES, START, SUMMERS, WEEK, WEEKS, type PieceId, type Way, type Ways } from "./harbor-model";

const all = (way: Way) => Object.fromEntries(PIECES.map((p) => [p.id, way])) as Ways;
const plan = (base: Way, o: Partial<Ways>) => ({ ...all(base), ...o });
const fits = (w: Ways) => WEEKS.every((_, i) => daysIn(i, w) <= WEEK);
const kinds = (w: Ways) => SUMMERS.map((_, s) => ending(s, w).kind);

/** Every plan that fits in the days there are. */
const WAYS: Way[] = ["old", "ship", "learn"];
const possible = PIECES.reduce<Ways[]>((plans, p) => plans.flatMap((w) => WAYS.map((way) => ({ ...w, [p.id]: way }))), [START]).filter(fits);

describe("harbor", () => {
  it("loses every summer if nobody understands anything", () => {
    expect(fits(all("ship"))).toBe(true);
    expect(kinds(all("ship"))).toEqual(["stuck", "stuck", "stuck"]);
  });

  it("can't get enough done if somebody has to understand everything", () => {
    for (const w of possible.filter((w) => PIECES.every((p) => w[p.id] !== "ship"))) expect(kinds(w)).toEqual(["few", "few", "few"]);
  });

  it("can't be won by leaving out everything that could hurt", () => {
    const w = plan("ship", { prices: "old", refunds: "old", seats: "old" });
    expect(kinds(w)).toEqual(["few", "few", "few"]);
  });

  it("has more than one good ending, each with something given up", () => {
    const fast = plan("ship", { prices: "learn", refunds: "learn", seats: "learn" });
    const defended = { ...fast, plan: "learn", chart: "old" } as Ways;
    const kept = { ...fast, prices: "old", map: "learn" } as Ways;
    for (const w of [fast, defended, kept]) expect(fits(w)).toBe(true);
    expect(kinds(fast)).toEqual(["ready", "ready", "ready"]);
    expect(kinds(defended)).toEqual(["ready", "ready", "ready"]);
    expect(kinds(kept)).toEqual(["kept", "kept", "kept"]);
    expect([ending(0, fast).shipped, ending(0, fast).lost]).toEqual([9, 3]);
    expect([ending(0, defended).shipped, ending(0, defended).lost]).toEqual([8, 1]);
  });

  it("wins every summer only if nothing that hurts was shipped without somebody knowing it", () => {
    for (const w of possible) {
      const always = SUMMERS.every((_, s) => ending(s, w).won);
      const safe = COSTLY.every((id) => w[id] !== "ship") && PIECES.filter((p) => w[p.id] !== "old").length >= 7;
      expect(always, JSON.stringify(w)).toBe(safe);
    }
  });

  it("calls it luck when a part that hurts was dark and didn't break", () => {
    const w = plan("ship", { prices: "learn", refunds: "learn" });
    expect(kinds(w)).toEqual(["lucky", "lucky", "stuck"]);
  });

  it("breaks one part that hurts and one that doesn't in every summer", () => {
    for (const s of SUMMERS) {
      expect(s.filter((e) => COSTLY.includes(e.id))).toHaveLength(1);
      expect(s.map((e) => e.days)).toEqual([1, 4, 2]);
    }
    const known = eventsIn(0, all("learn"));
    expect(known.reduce((n, e) => n + e.days, 0)).toBe(0);
    expect(new Set(SUMMERS.flat().map((e): PieceId => e.id)).size).toBeGreaterThan(6);
  });
});
