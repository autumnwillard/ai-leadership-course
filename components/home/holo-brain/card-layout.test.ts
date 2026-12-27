import { describe, expect, test } from "vitest";
import { covers, faceAngles, FACING, GAP, leader, nearestTurn, pickNode, placeCard } from "./card-layout";
import { buildGeometry, smooth, type BrainLesson } from "./geometry";

const LESSONS: BrainLesson[] = Array.from({ length: 87 }, (_, i) => ({ key: `k${i}`, code: `M.${i}`, title: `Lesson ${i}`, lab: false, module: `m${i >> 2}`, block: 0 }));

describe("picking a node", () => {
  const nodes = [
    { id: "a", sx: 100, sy: 100, f: 1 },
    { id: "b", sx: 116, sy: 100, f: 1 },
    { id: "far", sx: 200, sy: 100, f: FACING - 0.01 },
  ];
  test("the nearest one within reach wins", () => {
    expect(pickNode(nodes, 106, 100, 16)?.id).toBe("a");
    expect(pickNode(nodes, 110, 100, 16)?.id).toBe("b");
    expect(pickNode(nodes, 100, 117, 16)).toBeNull();
  });
  test("nodes on the far side can't be picked", () => expect(pickNode(nodes, 200, 100, 16)).toBeNull());
});

describe("turning a node to the front", () => {
  const { anchors } = buildGeometry(LESSONS, { seed: 7, points: 500, intensity: 0.6, gyri: 0.7 });
  test.each([0, -0.2])("every lesson can face the viewer near the centre line (offset %f)", (tx) => {
    for (const a of anchors) {
      const { yaw, pitch } = faceAngles(a, tx, 0.2);
      const nz = -a.nx * Math.sin(yaw) + a.nz * Math.cos(yaw);
      expect(smooth(-0.45, 0.55, a.ny * Math.sin(0.2 + pitch) + nz * Math.cos(0.2 + pitch)), a.key).toBeGreaterThan(FACING + 0.1);
      expect(Math.abs(a.x * Math.cos(yaw) + a.z * Math.sin(yaw) - tx), a.key).toBeLessThan(0.35);
    }
  });
  test("it takes the short way round", () => {
    expect(nearestTurn(3, -3)).toBeCloseTo(2 * Math.PI - 3);
    expect(nearestTurn(20, 20.5)).toBeCloseTo(20.5);
  });
});

describe("placing the card", () => {
  const area = { x: 60, y: 8, w: 550, h: 520 },
    card = { w: 264, h: 280 };
  test("beside the node, on a side with room, inside the area", () => {
    expect(placeCard({ x: 150, y: 200 }, card, area)).toMatchObject({ side: "right", x: 150 + GAP });
    expect(placeCard({ x: 500, y: 200 }, card, area)).toMatchObject({ side: "left", x: 500 - GAP - 264 });
    expect(placeCard({ x: 340, y: 100 }, card, area).side).toBe("below");
    expect(placeCard({ x: 340, y: 420 }, card, area).side).toBe("above");
    for (let x = 60; x <= 610; x += 25)
      for (let y = 20; y <= 520; y += 25) {
        const p = placeCard({ x, y }, card, area);
        expect(p.x).toBeGreaterThanOrEqual(area.x);
        expect(p.y).toBeGreaterThanOrEqual(area.y);
        expect(p.x + card.w).toBeLessThanOrEqual(area.x + area.w);
        expect(p.y + card.h).toBeLessThanOrEqual(area.y + area.h);
      }
  });
  test("it keeps its side while that still fits", () => {
    const wide = { ...area, w: 900 };
    expect(placeCard({ x: 450, y: 200 }, card, wide).side).toBe("right");
    expect(placeCard({ x: 450, y: 200 }, card, wide, "left").side).toBe("left");
    expect(placeCard({ x: 200, y: 200 }, card, wide, "left").side).toBe("right");
  });
});

describe("the leader line", () => {
  const card = { x: 300, y: 100, w: 264, h: 280 };
  test("runs from the mark's edge to the card's edge", () => {
    const [a, , c] = leader({ x: 200, y: 160 }, 16, card)!;
    expect(Math.hypot(a.x - 200, a.y - 160)).toBeCloseTo(16);
    expect(c).toEqual({ x: 300, y: 122 });
    expect(leader({ x: 650, y: 160 }, 16, card)![2].x).toBe(564);
    expect(leader({ x: 400, y: 40 }, 16, card)![2]).toEqual({ x: 400, y: 100 });
    expect(leader({ x: 400, y: 440 }, 16, card)![2]).toEqual({ x: 400, y: 380 });
  });
  test("there is none when the card covers the node", () => {
    expect(covers(card, { x: 350, y: 200 })).toBe(true);
    expect(leader({ x: 350, y: 200 }, 16, card)).toBeNull();
  });
});
