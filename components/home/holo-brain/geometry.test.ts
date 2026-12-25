import { describe, expect, test } from "vitest";
import { buildGeometry, highlightMask, HL, placeSlots, type BrainLesson } from "./geometry";

// As many lessons as the real course (84), in 20 made-up modules over 6 blocks.
const SIZES = [3, 5, 5, 4, 4, 4, 5, 4, 4, 4, 4, 5, 4, 4, 4, 4, 4, 4, 4, 5];
const LESSONS: BrainLesson[] = SIZES.flatMap((n, m) =>
  Array.from({ length: n }, (_, i) => ({ key: `m${m}/${i}`, code: `M${m}.${i + 1}`, title: `Lesson ${i + 1}`, lab: i === 2, module: `m${m}`, block: Math.min(5, m >> 2) })),
);
const PARAMS = { seed: 7, points: 4500, intensity: 0.6, gyri: 0.7 };
const dist = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe("holo brain placement", () => {
  const geo = buildGeometry(LESSONS, PARAMS);

  test("there is one slot per lesson: 84", () => {
    expect(LESSONS).toHaveLength(84);
    expect(placeSlots(7, 84).slots).toHaveLength(84);
    expect(geo.anchors.map((a) => a.key)).toEqual(LESSONS.map((l) => l.key));
  });

  test("slots are spread evenly: no two anchors closer than 0.6 × the median spacing", () => {
    let min = Infinity;
    for (let i = 0; i < geo.anchors.length; i++)
      for (let j = i + 1; j < geo.anchors.length; j++) min = Math.min(min, dist(geo.anchors[i], geo.anchors[j]));
    expect(geo.spacing).toBeGreaterThan(0.15);
    expect(min).toBeGreaterThan(0.6 * geo.spacing);
  });

  test("consecutive lessons of a module sit next to each other", () => {
    const gaps: number[] = [];
    for (let k = 1; k < geo.anchors.length; k++) {
      const a = geo.anchors[k - 1], b = geo.anchors[k];
      // Course order crosses the fissure (left → right → cerebellum) at most twice.
      if (a.module === b.module && a.g === b.g) gaps.push(dist(a, b) / geo.spacing);
    }
    expect(gaps.length).toBeGreaterThanOrEqual(LESSONS.length - SIZES.length - 2);
    expect(Math.max(...gaps)).toBeLessThan(2.4); // the arc limit: every such pair gets its arc
    expect(geo.arcMeta).toHaveLength(gaps.length);
  });

  test("is deterministic for a seed, and the seed matters", () => {
    expect(placeSlots(7, 84)).toEqual(placeSlots(7, 84));
    const again = buildGeometry(LESSONS, PARAMS);
    expect(Array.from(again.X)).toEqual(Array.from(geo.X));
    expect(again.anchors.map((a) => [a.x, a.y, a.z])).toEqual(geo.anchors.map((a) => [a.x, a.y, a.z]));
    expect(placeSlots(8, 84).slots.map((s) => s.d)).not.toEqual(placeSlots(7, 84).slots.map((s) => s.d));
  });

  test("the point count follows the intensity scale", () => {
    expect(geo.N).toBe(Math.round(4500 * (0.45 + 0.55 * 0.6)));
  });
});

describe("holo brain highlights", () => {
  const geo = buildGeometry(LESSONS, PARAMS);
  const uniq = (a: Float32Array) => [...new Set(a)].sort();

  test("null lights everything at full strength; dim dims everything gently", () => {
    const all = highlightMask(geo, null);
    expect(uniq(all.points)).toEqual([1]);
    expect(uniq(all.anchors)).toEqual([1]);
    expect(uniq(all.arcs)).toEqual([0]);
    const dim = highlightMask(geo, "dim");
    expect(uniq(dim.points)).toEqual([Math.fround(HL.gentle)]);
    expect(uniq(dim.anchors)).toEqual([Math.fround(HL.gentle)]);
  });

  test("a block lights its anchors, points and arcs and dims the rest", () => {
    const m = highlightMask(geo, { block: 2 });
    geo.anchors.forEach((a, k) => expect(m.anchors[k]).toBe(a.block === 2 ? 1 : Math.fround(HL.dimAnchor)));
    for (let i = 0; i < geo.N; i++) expect(m.points[i] > 1).toBe(geo.BLK[i] === 2);
    geo.arcMeta.forEach((a, k) => expect(m.arcs[k]).toBe(a.block === 2 ? 0 : 1));
  });

  test("a key set lights those lessons and the points nearest them", () => {
    const keys = new Set(LESSONS.filter((l) => l.lab).map((l) => l.key));
    const m = highlightMask(geo, { keys });
    geo.anchors.forEach((a, k) => expect(m.anchors[k] === 1).toBe(keys.has(a.key)));
    let lit = 0;
    for (let i = 0; i < geo.N; i++) {
      const on = geo.NEAR[i] >= 0 && keys.has(geo.anchors[geo.NEAR[i]].key);
      expect(m.points[i] > 1).toBe(on);
      if (on) lit++;
    }
    expect(lit).toBeGreaterThan(0);
    // Arcs light only when both ends are lit; labs are never neighbours here, so none are.
    expect(uniq(m.arcs)).toEqual([1]);
  });

  test("a key set that matches nothing dims gently instead of blacking out", () => {
    const m = highlightMask(geo, { keys: new Set(["nope"]) });
    expect(uniq(m.points)).toEqual([Math.fround(HL.gentle)]);
  });

  test("masks are filled in place when the sizes match", () => {
    const a = highlightMask(geo, null);
    expect(highlightMask(geo, { block: 1 }, a)).toBe(a);
  });
});
