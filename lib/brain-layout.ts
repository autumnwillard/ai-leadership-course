/**
 * The home backdrop: the course as a neural network in the shape of a brain, seen from the
 * left side (frontal lobe on the left, cerebellum bottom right). DESIGN.md §5.3.
 *
 * Pure and deterministic: the same course gives the same picture, so it can be computed on
 * the server (and cached) and shipped as plain SVG coordinates.
 *
 * - Each course block is a brain region: Judge → frontal lobe (decisions), Lead → the motor
 *   strip (turning decisions into action), Use → parietal lobe (hands-on craft), Engineering →
 *   occipital lobe, Product → temporal lobe, Capstones → cerebellum (coordination: it all
 *   comes together).
 * - Each region has "gyri": curved lanes parallel to its outline. A module is a chain of
 *   lesson nodes along one lane, so the structure reads as folds, not a hairball.
 * - Edges are layered: lesson → lesson inside a module, module → module inside a block, and a
 *   few prerequisite tracts between regions (Use → Judge → Lead → Engineering/Product →
 *   Capstones).
 * - The silhouette itself is made of small contour nodes and links (cortex outline, the main
 *   fissures, cerebellar folia, brain stem), drawn as single paths so it costs a few elements.
 */

export type BrainLessonInput = { key: string; lab: boolean };
export type BrainModuleInput = { id: string; code: string; lessons: BrainLessonInput[] };
export type BrainBlockInput = { id: string; title: string; modules: BrainModuleInput[] };

export type RegionId = "frontal" | "motor" | "parietal" | "occipital" | "temporal" | "cerebellum";
type P = [number, number];

export type BrainNode = {
  key: string;
  /** "U1.3" */
  code: string;
  block: string;
  module: string;
  lab: boolean;
  x: number;
  y: number;
};
export type BrainEdge = { a: string; b: string; kind: "chain" | "module" | "tract"; d: string };
export type BrainRegion = {
  block: string;
  title: string;
  region: RegionId;
  /** Label anchor and text-anchor. */
  label: { x: number; y: number; anchor: "start" | "middle" | "end" };
  /** Soft glow ellipse behind the region, for highlights. */
  glow: { cx: number; cy: number; rx: number; ry: number };
};
export type BrainLayout = {
  viewBox: { x: number; y: number; w: number; h: number };
  nodes: BrainNode[];
  edges: BrainEdge[];
  regions: BrainRegion[];
  /** Decorative silhouette: node positions (as a dots path) and the links between them. */
  contourDots: string;
  contourLinks: string;
  /** Fissures and folia: dotted interior lines. */
  sulci: string;
};

/** Which region each block id becomes. Unknown blocks fall back by position. */
const REGION_OF: Record<string, RegionId> = {
  use: "parietal",
  judge: "frontal",
  lead: "motor",
  engineering: "occipital",
  product: "temporal",
  capstone: "cerebellum",
};
const REGION_ORDER: RegionId[] = ["parietal", "frontal", "motor", "occipital", "temporal", "cerebellum"];

// ---------------------------------------------------------------------------------------
// Geometry helpers
// ---------------------------------------------------------------------------------------

const r1 = (n: number) => Math.round(n * 10) / 10;
const dist = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Centripetal-ish Catmull-Rom through `pts`, `k` samples per segment. */
function smooth(pts: P[], closed: boolean, k = 12): P[] {
  const n = pts.length;
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const out: P[] = [];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
    for (let s = 0; s < k; s++) {
      const t = s / k, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

function lengthOf(line: P[]) {
  let L = 0;
  for (let i = 1; i < line.length; i++) L += dist(line[i - 1], line[i]);
  return L;
}

/** The point at distance `d` along a polyline. */
function pointAt(line: P[], d: number): P {
  if (d <= 0) return line[0];
  for (let i = 1; i < line.length; i++) {
    const seg = dist(line[i - 1], line[i]);
    if (d <= seg) {
      const t = seg ? d / seg : 0;
      return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t];
    }
    d -= seg;
  }
  return line[line.length - 1];
}

/** `n` points evenly spaced along a polyline (closed: no duplicate end point). */
function resample(line: P[], n: number, closed = false): P[] {
  const L = lengthOf(line);
  const step = closed ? L / n : L / Math.max(1, n - 1);
  return Array.from({ length: n }, (_, i) => pointAt(line, i * step));
}

function arc(cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 24): P[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)] as P;
  });
}

/** Deterministic PRNG (mulberry32) seeded from a string. */
export function seeded(seed: string) {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const dotsPath = (pts: P[]) => pts.map(([x, y]) => `M${r1(x)} ${r1(y)}h0`).join("");

/** A gentle curve between two points, bowed to one side (for edges). */
function curve(a: P, b: P, bow = 0.12) {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
  return `M${r1(a[0])} ${r1(a[1])}Q${r1(mx - dy * bow)} ${r1(my + dx * bow)} ${r1(b[0])} ${r1(b[1])}`;
}

// ---------------------------------------------------------------------------------------
// The brain (viewBox 0 0 1000 700, facing left)
// ---------------------------------------------------------------------------------------

/** Cerebrum outline anchors, clockwise from the frontal pole's underside. */
const CEREBRUM: P[] = [
  [150, 446], [112, 372], [112, 290], [146, 206], [212, 136], [300, 86], [400, 58], [505, 50], [610, 60],
  [705, 88], [790, 136], [856, 202], [893, 282], [896, 360], [866, 424], [806, 458], [728, 470],
  [668, 488], [598, 530], [512, 552], [430, 548], [362, 522], [318, 482], [300, 446], [262, 452], [204, 458],
];
const CEREBELLUM = { cx: 772, cy: 530, rx: 108, ry: 62 };

/** Gyri lanes per region, outermost first. Each lane is a smooth polyline. */
function lanes(region: RegionId): P[][] {
  switch (region) {
    case "frontal": // concentric to the frontal outline, between the pole and the motor strip
      return [258, 212, 166, 120, 78].map((r, i) => arc(430, 372, r, r * 1.02, 176 - i * 2, 257 - i * 3));
    case "motor": // the precentral strip, running down and forward
      return [smooth([[482, 82], [468, 160], [450, 240], [428, 322]], false, 10)];
    case "parietal": // concentric to the crown
      return [322, 264, 206, 148].map((r, i) => arc(636, 434, r, r * 1.04, 249 - i * 2, 297 + i));
    case "occipital": // concentric to the back of the head
      return [146, 106, 66].map((r) => arc(726, 300, r * 0.92, r * 1.12, -46, 52));
    case "temporal": // along the temporal lobe, under the lateral fissure
      return [
        smooth([[352, 488], [440, 520], [530, 516], [628, 470]], false, 10),
        smooth([[350, 450], [440, 474], [540, 466], [640, 424]], false, 10),
        smooth([[410, 418], [500, 424], [590, 404], [668, 372]], false, 10),
      ];
    case "cerebellum":
      return [arc(CEREBELLUM.cx + 4, CEREBELLUM.cy - 6, 72, 34, 160, 20)];
  }
}

const LABELS: Record<RegionId, BrainRegion["label"]> = {
  frontal: { x: 118, y: 112, anchor: "end" },
  motor: { x: 452, y: 28, anchor: "middle" },
  parietal: { x: 700, y: 46, anchor: "start" },
  occipital: { x: 1010, y: 122, anchor: "end" },
  temporal: { x: 420, y: 600, anchor: "middle" },
  cerebellum: { x: 1010, y: 650, anchor: "end" },
};

/** Lay the course out as a brain. Deterministic for a given course. */
export function layoutBrain(blocks: BrainBlockInput[]): BrainLayout {
  const nodes: BrainNode[] = [];
  const edges: BrainEdge[] = [];
  const regions: BrainRegion[] = [];
  const used = new Set<RegionId>();
  const pos = new Map<string, P>();

  blocks.forEach((block, bi) => {
    const region = REGION_OF[block.id] && !used.has(REGION_OF[block.id]) ? REGION_OF[block.id] : REGION_ORDER.find((r) => !used.has(r));
    if (!region) return; // more than six blocks: the rest aren't drawn (the menu still lists them)
    used.add(region);
    const ls = lanes(region);
    const regionPts: P[] = [];

    block.modules.forEach((mod, mi) => {
      // Spread modules over the lanes; with more modules than lanes, lanes are shared end to end.
      const perLane = Math.ceil(block.modules.length / ls.length);
      const lane = ls[Math.min(ls.length - 1, Math.floor(mi / perLane))];
      const slot = mi % perLane;
      const L = lengthOf(lane);
      const span = L / perLane;
      const n = mod.lessons.length;
      // Fill most of the lane; odd modules run backwards so module → module links stay short.
      const step = n > 1 ? Math.min((span * 0.86) / (n - 1), 78) : 0;
      const mid = span * slot + span / 2;
      const dir = mi % 2 ? -1 : 1;
      const rand = seeded(`${block.id}/${mod.id}`);
      mod.lessons.forEach((lesson, li) => {
        const d = mid + dir * (li - (n - 1) / 2) * step;
        const [x, y] = pointAt(lane, d);
        // Small seeded jitter, perpendicular-ish, so chains look grown rather than ruled.
        const jx = (rand() - 0.5) * 7, jy = (rand() - 0.5) * 7;
        const p: P = [r1(x + jx), r1(y + jy)];
        pos.set(lesson.key, p);
        regionPts.push(p);
        nodes.push({ key: lesson.key, code: `${mod.code}.${li + 1}`, block: block.id, module: mod.id, lab: lesson.lab, x: p[0], y: p[1] });
        if (li > 0) {
          const prev = mod.lessons[li - 1].key;
          edges.push({ a: prev, b: lesson.key, kind: "chain", d: curve(pos.get(prev)!, p, 0.06) });
        }
      });
      if (mi > 0 && mod.lessons.length && block.modules[mi - 1].lessons.length) {
        const prev = block.modules[mi - 1].lessons.at(-1)!.key;
        const first = mod.lessons[0].key;
        edges.push({ a: prev, b: first, kind: "module", d: curve(pos.get(prev)!, pos.get(first)!, 0.18) });
      }
    });

    const xs = regionPts.map((p) => p[0]), ys = regionPts.map((p) => p[1]);
    const bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
    regions.push({
      block: block.id,
      title: block.title,
      region,
      label: LABELS[region],
      glow: { cx: r1((bx0 + bx1) / 2), cy: r1((by0 + by1) / 2), rx: r1((bx1 - bx0) / 2 + 40), ry: r1((by1 - by0) / 2 + 36) },
    });
    void bi;
  });

  // Prerequisite tracts between regions, following the course order (SPEC §3.2).
  // A tract joins the closest pair of lessons in the two regions: a short bridge, not a sweep.
  const nearest = (from: string, to: string): [string, string] | undefined => {
    let best: [string, string] | undefined, bd = Infinity;
    for (const a of nodes) if (a.block === from) for (const b of nodes) if (b.block === to) {
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d < bd) [bd, best] = [d, [a.key, b.key]];
    }
    return best;
  };
  const order = blocks.map((b) => b.id);
  const tracts: [string, string][] = [];
  for (let i = 1; i < order.length; i++) {
    const from = order[i - 1], to = order[i];
    // The two tracks (engineering, product) both follow lead and both lead into the capstones.
    if (from === "engineering" && to === "product") tracts.push(["lead", "product"]);
    else tracts.push([from, to]);
  }
  if (order.includes("engineering") && order.includes("product") && order.includes("capstone")) tracts.push(["engineering", "capstone"]);
  for (const [from, to] of tracts) {
    const pair = nearest(from, to);
    if (pair) edges.push({ a: pair[0], b: pair[1], kind: "tract", d: curve(pos.get(pair[0])!, pos.get(pair[1])!, -0.2) });
  }

  // Silhouette: contour nodes along the cortex, cerebellum and stem, plus fissures.
  const cortexLine = smooth(CEREBRUM, true, 14);
  const cortex = resample(cortexLine, 84, true);
  // The cerebellum's top-left is tucked under the occipital and temporal lobes: draw the rest.
  const cb = resample(arc(CEREBELLUM.cx, CEREBELLUM.cy, CEREBELLUM.rx, CEREBELLUM.ry, -62, 160, 60), 25);
  const stemL = resample([[606, 522], [596, 600], [588, 668]], 6);
  const stemR = resample([[658, 494], [650, 580], [640, 668]], 7);

  const links: P[][] = [];
  const ring = (pts: P[], closed: boolean) => {
    for (let i = 0; i < pts.length - (closed ? 0 : 1); i++) links.push([pts[i], pts[(i + 1) % pts.length]]);
  };
  ring(cortex, true);
  ring(cb, false);
  ring(stemL, false);
  ring(stemR, false);

  const fissures: P[][] = [
    // lateral (Sylvian) fissure: separates the temporal lobe
    smooth([[300, 446], [380, 410], [480, 372], [570, 340], [640, 316]], false, 8),
    // central sulcus: between the motor strip and the parietal lobe
    smooth([[540, 52], [522, 140], [500, 230], [478, 318]], false, 8),
    // parieto-occipital sulcus
    smooth([[800, 142], [780, 230], [756, 322], [742, 372]], false, 8),
    // cerebellar folia
    arc(CEREBELLUM.cx + 4, CEREBELLUM.cy + 4, 92, 46, -40, 170, 16),
    arc(CEREBELLUM.cx + 4, CEREBELLUM.cy + 22, 70, 22, 190, 350, 12),
  ];
  const sulciDots = fissures.flatMap((f) => resample(f, Math.max(4, Math.round(lengthOf(f) / 13))));

  return {
    viewBox: { x: 0, y: 0, w: 1000, h: 700 },
    nodes,
    edges,
    regions,
    contourDots: dotsPath([...cortex, ...cb, ...stemL, ...stemR]),
    contourLinks: links.map(([a, b]) => `M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`).join(""),
    sulci: dotsPath(sulciDots),
  };
}

