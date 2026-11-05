import { describe, expect, it } from "vitest";
import { layoutBrain, type BrainBlockInput } from "./brain-layout";

// The real course shape (blocks, module sizes) is enough to exercise the layout.
const SIZES: [string, number[]][] = [
  ["use", [2, 6, 5, 5]],
  ["judge", [3, 5, 5, 5, 5]],
  ["lead", [6]],
  ["engineering", [4, 4, 5]],
  ["product", [3, 1, 5]],
  ["capstone", [5]],
];
const course: BrainBlockInput[] = SIZES.map(([id, mods]) => ({
  id,
  title: id,
  modules: mods.map((n, mi) => ({
    id: `${id}-${mi}`,
    code: `${id[0].toUpperCase()}${mi}`,
    lessons: Array.from({ length: n }, (_, li) => ({ key: `${id}-${mi}/${li}`, lab: li % 2 === 0 })),
  })),
}));

describe("layoutBrain", () => {
  const L = layoutBrain(course);

  it("places every lesson exactly once", () => {
    expect(L.nodes).toHaveLength(74);
    expect(new Set(L.nodes.map((n) => n.key)).size).toBe(74);
  });

  it("is deterministic", () => {
    expect(layoutBrain(course)).toEqual(L);
  });

  it("maps each block to its own brain region", () => {
    expect(L.regions.map((r) => [r.block, r.region])).toEqual([
      ["use", "parietal"],
      ["judge", "frontal"],
      ["lead", "motor"],
      ["engineering", "occipital"],
      ["product", "temporal"],
      ["capstone", "cerebellum"],
    ]);
  });

  it("keeps nodes inside the drawing and apart from each other", () => {
    for (const n of L.nodes) {
      expect(n.x).toBeGreaterThan(80);
      expect(n.x).toBeLessThan(920);
      expect(n.y).toBeGreaterThan(40);
      expect(n.y).toBeLessThan(640);
    }
    let min = Infinity;
    for (let i = 0; i < L.nodes.length; i++)
      for (let j = i + 1; j < L.nodes.length; j++)
        min = Math.min(min, Math.hypot(L.nodes[i].x - L.nodes[j].x, L.nodes[i].y - L.nodes[j].y));
    expect(min).toBeGreaterThan(18); // r=6 nodes with room for the lab diamond
  });

  it("draws structured edges: chains, module links and a few tracts", () => {
    const count = (k: string) => L.edges.filter((e) => e.kind === k).length;
    expect(count("chain")).toBe(74 - 17); // one fewer than lessons, per module
    expect(count("module")).toBe(17 - 6); // modules after the first in each block
    expect(count("tract")).toBe(6); // use→judge→lead→eng, lead→product, eng→cap, product→cap
  });

  it("gives the silhouette its own nodes", () => {
    expect(L.contourDots.split("M").length).toBeGreaterThan(100);
  });
});
