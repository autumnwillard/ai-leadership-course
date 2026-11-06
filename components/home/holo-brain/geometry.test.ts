import { describe, expect, test } from "vitest";
import { buildGeometry, placeSlots, type BrainLesson } from "./geometry";

// A course shaped like the real one: 74 lessons in 18 modules over 6 blocks.
const SIZES = [2, 5, 5, 4, 4, 4, 5, 4, 4, 4, 4, 5, 4, 4, 4, 4, 4, 4];
const LESSONS: BrainLesson[] = SIZES.flatMap((n, m) =>
  Array.from({ length: n }, (_, i) => ({ key: `m${m}/${i}`, code: `M${m}.${i + 1}`, title: `Lesson ${i + 1}`, lab: i === 2, module: `m${m}`, block: Math.min(5, m >> 2) })),
);
const PARAMS = { seed: 7, points: 4500, intensity: 0.6, gyri: 0.7 };
const dist = (a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

describe("holo brain placement", () => {
  const geo = buildGeometry(LESSONS, PARAMS);

  test("there is one slot per lesson: 74", () => {
    expect(LESSONS).toHaveLength(74);
    expect(placeSlots(7, 74).slots).toHaveLength(74);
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
    expect(placeSlots(7, 74)).toEqual(placeSlots(7, 74));
    const again = buildGeometry(LESSONS, PARAMS);
    expect(Array.from(again.X)).toEqual(Array.from(geo.X));
    expect(again.anchors.map((a) => [a.x, a.y, a.z])).toEqual(geo.anchors.map((a) => [a.x, a.y, a.z]));
    expect(placeSlots(8, 74).slots.map((s) => s.d)).not.toEqual(placeSlots(7, 74).slots.map((s) => s.d));
  });

  test("the point count follows the intensity scale", () => {
    expect(geo.N).toBe(Math.round(4500 * (0.45 + 0.55 * 0.6)));
  });
});
