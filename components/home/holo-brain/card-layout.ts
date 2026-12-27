/**
 * The lesson card's geometry (DESIGN.md §5.3): which node a click picks, how far the brain
 * turns to bring a node to the front, where the card sits beside its node, and the leader line
 * between them. Pure and unit-tested; `render.ts` calls it, so it stays out of first-paint JS.
 */
import { clamp } from "./geometry";

export type Pt = { x: number; y: number };
export type Size = { w: number; h: number };
export type Rect = Pt & Size;
export type Side = "right" | "left" | "below" | "above";

/** How far a node must face the viewer (`Anchor.f`, 0–1) to be picked, and to keep its card. */
export const FACING = 0.45,
  LOST = 0.25;
/** Node to card, leaving room for the lock-on mark and a visible line. */
export const GAP = 44;
/** The node lines up with this much of the card, so the line meets the card's header. */
const DROP = 56,
  HEADER = 22;

/** The nearest node to (x, y) within `r` that faces the viewer. */
export function pickNode<A extends { sx: number; sy: number; f: number }>(anchors: readonly A[], x: number, y: number, r: number): A | null {
  let best: A | null = null,
    bd = r * r;
  for (const a of anchors) {
    if (a.f < FACING) continue;
    const d = (a.sx - x) ** 2 + (a.sy - y) ** 2;
    if (d < bd) {
      bd = d;
      best = a;
    }
  }
  return best;
}

type Placed = { x: number; y: number; z: number; nx: number; ny: number; nz: number };

/**
 * The turn that brings a node to the front: its surface faces the viewer, it sits `tx` world
 * units from the centre line, and the brain tilts no more than it must. `pitch` is an offset
 * from the resting `tilt`.
 */
export function faceAngles(a: Placed, tx: number, tilt: number): { yaw: number; pitch: number } {
  let best = { yaw: 0, pitch: 0 },
    bc = Infinity;
  for (let i = 0; i < 180; i++) {
    const yaw = (i / 180) * Math.PI * 2 - Math.PI,
      c = Math.cos(yaw),
      s = Math.sin(yaw);
    const x = a.x * c + a.z * s,
      nz = -a.nx * s + a.nz * c;
    for (let k = -3; k <= 4; k++) {
      const pitch = k * 0.1;
      const facing = a.ny * Math.sin(tilt + pitch) + nz * Math.cos(tilt + pitch);
      const cost = 2 * (1 - facing) + 4 * (x - tx) ** 2 + 1.5 * pitch * pitch + (facing < 0.2 ? 10 : 0);
      if (cost < bc) {
        bc = cost;
        best = { yaw, pitch };
      }
    }
  }
  return best;
}

/** `to` as the angle nearest `from`, so the brain turns the short way round. */
export const nearestTurn = (from: number, to: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));

/**
 * Where the card goes beside its node, inside `area`: to a side if one has room, else below or
 * above, else wherever it covers least. It keeps its side (`prev`) while that still fits.
 */
export function placeCard(n: Pt, card: Size, area: Rect, prev?: Side): Pt & { side: Side } {
  const right = area.x + area.w,
    bottom = area.y + area.h;
  const fits: Record<Side, boolean> = {
    right: n.x + GAP + card.w <= right,
    left: n.x - GAP - card.w >= area.x,
    below: n.y + GAP + card.h <= bottom,
    above: n.y - GAP - card.h >= area.y,
  };
  const order: Side[] = [...(prev ? [prev] : []), "right", "left", "below", "above"];
  const side = order.find((s) => fits[s]) ?? (n.x < area.x + area.w / 2 ? "right" : "left");
  const across = side === "right" || side === "left";
  const x = side === "right" ? n.x + GAP : side === "left" ? n.x - GAP - card.w : n.x - card.w / 2;
  const y = side === "below" ? n.y + GAP : side === "above" ? n.y - GAP - card.h : n.y - DROP;
  return {
    x: clamp(x, area.x, Math.max(area.x, right - card.w)),
    y: across || !fits[side] ? clamp(y, area.y, Math.max(area.y, bottom - card.h)) : y,
    side,
  };
}

/** Whether a card would sit on (or crowd) a node. */
export const covers = (c: Rect, n: Pt, pad = GAP * 0.6) => n.x > c.x - pad && n.x < c.x + c.w + pad && n.y > c.y - pad && n.y < c.y + c.h + pad;

/** The line from the node's mark (radius `r`) to the card: a slant, then a short stub into its edge. */
export function leader(n: Pt, r: number, c: Rect): [Pt, Pt, Pt] | null {
  if (covers(c, n, r)) return null;
  let elbow: Pt, end: Pt;
  if (n.x < c.x || n.x > c.x + c.w) {
    const dir = n.x < c.x ? 1 : -1;
    end = { x: dir > 0 ? c.x : c.x + c.w, y: c.y + Math.min(HEADER, c.h / 2) };
    elbow = { x: end.x - 12 * dir, y: end.y };
  } else {
    const down = n.y < c.y;
    end = { x: clamp(n.x, c.x + 14, c.x + c.w - 14), y: down ? c.y : c.y + c.h };
    elbow = { x: end.x, y: end.y + (down ? -12 : 12) };
  }
  const d = Math.hypot(elbow.x - n.x, elbow.y - n.y) || 1;
  const k = Math.min(1, r / d);
  return [{ x: n.x + (elbow.x - n.x) * k, y: n.y + (elbow.y - n.y) * k }, elbow, end];
}
