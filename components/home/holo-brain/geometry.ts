/**
 * Holo brain geometry (DESIGN.md §5.3): a parametric point-cloud brain (cortex, cerebellum,
 * stem) and the even anchor slots the lessons sit on, in course order. Pure and deterministic:
 * the same seed and inputs give the same picture. Ported from the approved playground renderer
 * (docs/design/reference/brain-lab2/holo.js); keep the algorithms identical.
 */

export const TAU = Math.PI * 2;
/** Hemisphere centre offset. */
const CX = 0.335,
  CY = 0.08;

/* ---------- small math ---------- */
export type Rng = () => number;
export function mulberry32(a: number): Rng {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export function smooth(e0: number, e1: number, x: number) {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
}
type V3 = [number, number, number];
function norm3(v: V3): V3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function gauss(r: Rng) {
  const u = r() || 1e-9,
    v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
}

function makeNoise(seed: number) {
  const r = mulberry32((seed ^ 0x9e3779b9) >>> 0),
    p = new Uint16Array(512),
    val = new Float32Array(256);
  for (let i = 0; i < 256; i++) {
    p[i] = i;
    val[i] = r();
  }
  for (let i = 255; i > 0; i--) {
    const j = (r() * (i + 1)) | 0,
      t = p[i];
    p[i] = p[j];
    p[j] = t;
  }
  for (let i = 0; i < 256; i++) p[i + 256] = p[i];
  const h = (x: number, y: number, z: number) => val[p[p[p[x & 255] + (y & 255)] + (z & 255)]];
  return (x: number, y: number, z: number) => {
    const xi = Math.floor(x),
      yi = Math.floor(y),
      zi = Math.floor(z);
    const xf = x - xi,
      yf = y - yi,
      zf = z - zi;
    const u = xf * xf * (3 - 2 * xf),
      w = yf * yf * (3 - 2 * yf),
      q = zf * zf * (3 - 2 * zf);
    const a = h(xi, yi, zi),
      b = h(xi + 1, yi, zi),
      c = h(xi, yi + 1, zi),
      d = h(xi + 1, yi + 1, zi);
    const e = h(xi, yi, zi + 1),
      f = h(xi + 1, yi, zi + 1),
      g = h(xi, yi + 1, zi + 1),
      k = h(xi + 1, yi + 1, zi + 1);
    const x1 = a + (b - a) * u,
      x2 = c + (d - c) * u,
      x3 = e + (f - e) * u,
      x4 = g + (k - g) * u;
    const y1 = x1 + (x2 - x1) * w,
      y2 = x3 + (x4 - x3) * w;
    return y1 + (y2 - y1) * q;
  };
}

/* ---------- anatomy: directions are hemisphere-local (x = lateral, y = up, z = front) ---------- */
type Part = "cx" | "cb";
/** Anchor groups: left cortex, right cortex, cerebellum. Course order runs L -> R -> CB. */
const GROUPS_PART: { part: Part; h: number }[] = [
  { part: "cx", h: -1 },
  { part: "cx", h: 1 },
  { part: "cb", h: 0 },
];
/** Repulsion radius as a multiple of the Lloyd spacing, and its iterations. */
const REPEL = 1.3,
  ITER2 = 30;

/** out: [x,y,z,nx,ny,nz,bright,groove] */
type Out = Float64Array;

/** The brain geometry functions for one noise seed and gyri depth. */
export function makeAnatomy(seed: number, gyri: number) {
  const noise = makeNoise(seed);
  function ridge(x: number, y: number, z: number) {
    const f = 6.2;
    const n1 = noise(x * f + 3.1, y * f, z * f);
    const n2 = noise(x * f * 2.05 + 11.7, y * f * 2.05 + 5.3, z * f * 2.05);
    const g = 0.78 * (1 - Math.abs(2 * n1 - 1)) + 0.22 * (1 - Math.abs(2 * n2 - 1));
    return smooth(0.45, 0.95, g); // 0..1, ridge crests near 1
  }
  // Lateral (Sylvian) fissure: distance in direction space on the lateral face.
  function sylvian(dx: number, dy: number, dz: number) {
    const ax = 0.5,
      ay = -0.3,
      bx = -0.3,
      by = 0.22; // (dz, dy) from temporal pole back and up
    const vx = bx - ax,
      vy = by - ay,
      wx = dz - ax,
      wy = dy - ay;
    const t = clamp((wx * vx + wy * vy) / (vx * vx + vy * vy), 0, 1);
    const ex = wx - vx * t,
      ey = wy - vy * t,
      d = Math.sqrt(ex * ex + ey * ey);
    return (1 - smooth(0.0, 0.075, d)) * smooth(0.25, 0.55, dx);
  }
  function cortex(h: number, dx: number, dy: number, dz: number, out: Out) {
    const lat = dx;
    let x = lat > 0 ? lat * 0.4 : -Math.pow(-lat, 0.42) * 0.305;
    let y = dy > 0 ? dy * 0.56 : dy * 0.25;
    const z = dz > 0 ? dz * 0.8 : dz * 0.87;
    const fz = Math.max(0, dz),
      bz = Math.max(0, -dz);
    x *= 1 - 0.22 * fz * fz * fz - 0.18 * bz * bz * bz;
    if (dy > 0) y *= 1 - 0.1 * fz * fz;
    const tl = Math.exp(-((dz - 0.05) * (dz - 0.05)) / 0.11) * smooth(-0.2, 0.55, lat) * smooth(0.0, 0.6, -dy);
    y -= 0.2 * tl;
    x += 0.03 * tl;
    if (dy < 0 && dz < -0.25) y *= 1 - 0.55 * smooth(0.25, 0.95, bz);
    if (dy > 0) y *= 1 + 0.06 * smooth(-0.6, 0.0, dz) - 0.06 * smooth(0.2, 0.9, dz);
    const wx = h * (CX + x),
      wy = CY + y,
      wz = z;
    let rx = wx - h * CX,
      ry = wy - CY,
      rz = wz;
    const rl = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1;
    rx /= rl;
    ry /= rl;
    rz /= rl;
    const g = ridge(wx, wy, wz),
      gr = sylvian(dx, dy, dz);
    let disp = gyri * 0.055 * (g - 0.45) - 0.055 * gr;
    if (lat < -0.35) disp *= 0.4; // medial wall stays flat (the fissure)
    out[0] = wx + rx * disp;
    out[1] = wy + ry * disp;
    out[2] = wz + rz * disp;
    out[3] = rx;
    out[4] = ry;
    out[5] = rz;
    out[6] = (1 - gyri) * 0.75 + gyri * (0.35 + 0.65 * g);
    out[7] = gr;
  }
  function cerebellum(dx: number, dy: number, dz: number, out: Out) {
    const notch = 1 - 0.1 * Math.exp(-(dx * dx) / 0.015);
    const x = dx * 0.42 * notch,
      y = dy * (dy > 0 ? 0.17 : 0.21),
      z = dz * 0.27 * notch;
    const wx = x,
      wy = -0.27 + y,
      wz = -0.5 + z;
    const ang = Math.atan2(dy, -dz);
    const f = 0.5 + 0.5 * Math.cos(ang * 22 + dx * 2.0);
    const g = f * f;
    const rl = Math.hypot(x, y, z) || 1;
    const disp = 0.014 * (g - 0.5) * (0.4 + gyri);
    out[0] = wx + (x / rl) * disp;
    out[1] = wy + (y / rl) * disp;
    out[2] = wz + (z / rl) * disp;
    out[3] = x / rl;
    out[4] = y / rl;
    out[5] = z / rl;
    out[6] = 0.3 + 0.7 * g;
    out[7] = 0;
  }
  function stem(t: number, ang: number, out: Out) {
    const r = 0.075 + 0.055 * Math.exp(-((t - 0.2) * (t - 0.2)) / 0.012) - 0.012 * t;
    const cx = 0,
      cy = -0.22 - 0.62 * t,
      cz = -0.27 + 0.09 * t;
    const c = Math.cos(ang),
      s = Math.sin(ang);
    out[0] = cx + r * c;
    out[1] = cy;
    out[2] = cz + r * s;
    out[3] = c;
    out[4] = 0;
    out[5] = s;
    const f = 0.5 + 0.5 * Math.cos(ang * 9);
    out[6] = 0.35 + 0.55 * f * (1 - 0.5 * t);
    out[7] = 0;
  }
  function surface(part: Part, h: number, d: V3, out: Out) {
    if (part === "cb") cerebellum(d[0], d[1], d[2], out);
    else cortex(h, d[0], d[1], d[2], out);
  }
  return { cortex, cerebellum, stem, surface, sylvian };
}

export type Slot = { d: V3; part: Part; h: number; g: number };

/**
 * Even anchor slots.
 * 1. Sample candidate directions on the visible surface of each hemisphere (no medial wall,
 *    no underside) and the back of the cerebellum, on the smooth (gyri-free) shell.
 * 2. Weight each candidate by its surface-area Jacobian, so density is even in WORLD space.
 * 3. Farthest-point seeding + weighted Lloyd relaxation (centroids snapped to candidates)
 *    gives K slots with near-uniform world spacing; parts get slots in proportion to area.
 * 4. Per part, order slots as a short open path (nearest neighbour + 2-opt), so lessons
 *    assigned in course order land next to each other.
 */
export function placeSlots(seed: number, K: number): { slots: Slot[]; spacing: number } {
  const A0 = makeAnatomy(seed, 0),
    r = mulberry32((seed * 31 + 5) >>> 0);
  const o = new Float64Array(8),
    o1 = new Float64Array(8),
    o2 = new Float64Array(8),
    e = 0.03;
  const cx: number[] = [],
    cy: number[] = [],
    cz: number[] = [],
    cw: number[] = [],
    cd: V3[] = [],
    cg: number[] = [];
  function add(gi: number, d: V3) {
    const gp = GROUPS_PART[gi];
    A0.surface(gp.part, gp.h, d, o);
    if (gp.part === "cx") {
      // keep cortex points out of the cerebellum
      const ex = o[0] / 0.47,
        ey = (o[1] + 0.27) / 0.24,
        ez = (o[2] + 0.5) / 0.32;
      if (ex * ex + ey * ey + ez * ez < 1) return;
    }
    const ref: V3 = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const t1 = norm3(cross(d, ref)),
      t2 = cross(d, t1);
    A0.surface(gp.part, gp.h, norm3([d[0] + t1[0] * e, d[1] + t1[1] * e, d[2] + t1[2] * e]), o1);
    A0.surface(gp.part, gp.h, norm3([d[0] + t2[0] * e, d[1] + t2[1] * e, d[2] + t2[2] * e]), o2);
    const c = cross([o1[0] - o[0], o1[1] - o[1], o1[2] - o[2]], [o2[0] - o[0], o2[1] - o[1], o2[2] - o[2]]);
    cx.push(o[0]);
    cy.push(o[1]);
    cz.push(o[2]);
    cw.push(Math.hypot(c[0], c[1], c[2]));
    cd.push(d);
    cg.push(gi);
  }
  const nC = 1500,
    nB = 700;
  for (let hi = 0; hi < 2; hi++) {
    for (let k = 0; k < nC; k++) {
      const d = norm3([gauss(r), gauss(r), gauss(r)]);
      if (d[0] < -0.22) continue; // medial wall / fissure
      if (d[1] < -0.62 || (d[1] < -0.3 && d[0] < 0.25)) continue; // underside
      add(hi, d);
    }
  }
  for (let k = 0; k < nB; k++) {
    const d = norm3([gauss(r), gauss(r), gauss(r)]);
    if (d[2] > -0.15 || d[1] > 0.35 || d[1] < -0.8) continue; // only the exposed back of the cerebellum
    add(2, d);
  }
  const M = cx.length;
  const asg = new Int16Array(M),
    best = new Float64Array(M);
  // farthest-point seeding (deterministic start: frontmost left-cortex candidate)
  const ctr: number[] = [];
  let s0 = 0;
  for (let i = 0; i < M; i++) if (cg[i] === 0 && cz[i] > cz[s0]) s0 = i;
  ctr.push(s0);
  for (let i = 0; i < M; i++) best[i] = 1e9;
  while (ctr.length < K) {
    const last = ctr[ctr.length - 1];
    let far = 0,
      fd = -1;
    for (let i = 0; i < M; i++) {
      const dx = cx[i] - cx[last],
        dy = cy[i] - cy[last],
        dz = cz[i] - cz[last],
        dd = dx * dx + dy * dy + dz * dz;
      if (dd < best[i]) best[i] = dd;
      if (best[i] > fd) {
        fd = best[i];
        far = i;
      }
    }
    ctr.push(far);
  }
  // weighted Lloyd relaxation over the candidate set
  const sx = new Float64Array(K),
    sy = new Float64Array(K),
    sz = new Float64Array(K),
    sw = new Float64Array(K);
  for (let it = 0; it < 18; it++) {
    sx.fill(0);
    sy.fill(0);
    sz.fill(0);
    sw.fill(0);
    for (let i = 0; i < M; i++) {
      let bj = 0,
        bd = 1e9;
      for (let j = 0; j < K; j++) {
        const c2 = ctr[j];
        const ax = cx[i] - cx[c2],
          ay = cy[i] - cy[c2],
          az = cz[i] - cz[c2],
          ad = ax * ax + ay * ay + az * az;
        if (ad < bd) {
          bd = ad;
          bj = j;
        }
      }
      asg[i] = bj;
      best[i] = bd;
      const w = cw[i];
      sx[bj] += cx[i] * w;
      sy[bj] += cy[i] * w;
      sz[bj] += cz[i] * w;
      sw[bj] += w;
    }
    let moved = false;
    for (let j = 0; j < K; j++) {
      if (!sw[j]) continue;
      const mx = sx[j] / sw[j],
        my = sy[j] / sw[j],
        mz = sz[j] / sw[j];
      let snap = ctr[j],
        sd = 1e9;
      for (let i = 0; i < M; i++) {
        if (asg[i] !== j) continue;
        const qx = cx[i] - mx,
          qy = cy[i] - my,
          qz = cz[i] - mz,
          qd = qx * qx + qy * qy + qz * qz;
        if (qd < sd) {
          sd = qd;
          snap = i;
        }
      }
      if (snap !== ctr[j]) {
        ctr[j] = snap;
        moved = true;
      }
    }
    if (!moved) break;
  }
  // repulsion polish: push slots apart in world space, then snap back to a candidate of the
  // same part (so a slot never hops the fissure). Evens out what the snapped Lloyd leaves.
  const byGc: number[][] = [[], [], []];
  for (let i = 0; i < M; i++) byGc[cg[i]].push(i);
  function medianNN() {
    const arr: number[] = [];
    for (let a = 0; a < K; a++) {
      let m2 = 1e9;
      for (let b2 = 0; b2 < K; b2++) {
        if (b2 === a) continue;
        const vx = cx[ctr[a]] - cx[ctr[b2]],
          vy = cy[ctr[a]] - cy[ctr[b2]],
          vz = cz[ctr[a]] - cz[ctr[b2]];
        m2 = Math.min(m2, vx * vx + vy * vy + vz * vz);
      }
      arr.push(Math.sqrt(m2));
    }
    arr.sort((u, v) => u - v);
    return arr[arr.length >> 1] || 0.25;
  }
  const R0 = REPEL * medianNN();
  const px2 = new Float64Array(K),
    py2 = new Float64Array(K),
    pz2 = new Float64Array(K);
  for (let it = 0; it < ITER2; it++) {
    for (let j = 0; j < K; j++) {
      const c2 = ctr[j];
      px2[j] = cx[c2];
      py2[j] = cy[c2];
      pz2[j] = cz[c2];
    }
    for (let j = 0; j < K; j++) {
      let fx = 0,
        fy = 0,
        fz = 0;
      for (let k = 0; k < K; k++) {
        if (k === j) continue;
        const rx = px2[j] - px2[k],
          ry = py2[j] - py2[k],
          rz = pz2[j] - pz2[k],
          rl = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1e-6;
        if (rl >= R0) continue;
        const push = (R0 - rl) / rl;
        fx += rx * push;
        fy += ry * push;
        fz += rz * push;
      }
      const tx = px2[j] + 0.35 * fx,
        ty = py2[j] + 0.35 * fy,
        tz = pz2[j] + 0.35 * fz;
      const list = byGc[cg[ctr[j]]];
      let sn = ctr[j],
        snd = 1e9;
      for (let li = 0; li < list.length; li++) {
        const ci = list[li],
          ux = cx[ci] - tx,
          uy = cy[ci] - ty,
          uz = cz[ci] - tz,
          ud = ux * ux + uy * uy + uz * uz;
        if (ud < snd) {
          snd = ud;
          sn = ci;
        }
      }
      ctr[j] = sn;
    }
  }
  // nearest-neighbour spacing (median), for arc limits and the lit radius
  const spacing = medianNN();

  // order slots per part as a short open path, then concatenate L -> R -> CB
  const dist = (a: number, b: number) => Math.hypot(cx[a] - cx[b], cy[a] - cy[b], cz[a] - cz[b]);
  function path(ids: number[], sx0: number, sy0: number, sz0: number) {
    if (!ids.length) return [];
    let st = 0,
      sd2 = 1e9;
    ids.forEach((id, q) => {
      const v = Math.hypot(cx[id] - sx0, cy[id] - sy0, cz[id] - sz0);
      if (v < sd2) {
        sd2 = v;
        st = q;
      }
    });
    const left = ids.slice(),
      out = [left.splice(st, 1)[0]];
    while (left.length) {
      const cur = out[out.length - 1];
      let bq = 0,
        bv = 1e9;
      for (let q = 0; q < left.length; q++) {
        const v2 = dist(cur, left[q]);
        if (v2 < bv) {
          bv = v2;
          bq = q;
        }
      }
      out.push(left.splice(bq, 1)[0]);
    }
    const n = out.length;
    let improved = true,
      pass = 0;
    while (improved && pass++ < 60) {
      improved = false;
      for (let a = 0; a < n - 2; a++) {
        for (let b = a + 2; b < n; b++) {
          const before = dist(out[a], out[a + 1]) + (b + 1 < n ? dist(out[b], out[b + 1]) : 0);
          const after = dist(out[a], out[b]) + (b + 1 < n ? dist(out[a + 1], out[b + 1]) : 0);
          if (after < before - 1e-9) {
            for (let lo = a + 1, hi2 = b; lo < hi2; lo++, hi2--) {
              const tmp = out[lo];
              out[lo] = out[hi2];
              out[hi2] = tmp;
            }
            improved = true;
          }
        }
      }
    }
    return out;
  }
  const byG: number[][] = [[], [], []];
  ctr.forEach((id) => byG[cg[id]].push(id));
  const pL = path(byG[0], -0.4, 0.3, 0.9); // start at the left frontal pole
  const e0 = pL.length ? pL[pL.length - 1] : -1;
  const pR = path(byG[1], e0 >= 0 ? -cx[e0] : 0.4, e0 >= 0 ? cy[e0] : 0.3, e0 >= 0 ? cz[e0] : 0.9); // mirror of where L ended
  const e1 = pR.length ? pR[pR.length - 1] : -1;
  const pB = path(byG[2], e1 >= 0 ? cx[e1] : 0, e1 >= 0 ? cy[e1] : -0.3, e1 >= 0 ? cz[e1] : -0.6);
  const slots = pL.concat(pR, pB).map((id) => {
    const gp = GROUPS_PART[cg[id]];
    return { d: cd[id], part: gp.part, h: gp.h, g: cg[id] };
  });
  return { slots, spacing };
}

/** One lesson as the brain needs it, in course order. `block` is the block's index. */
export type BrainLesson = { key: string; code: string; title: string; lab: boolean; module: string; block: number };

export type Anchor = {
  key: string;
  code: string;
  title: string;
  lab: boolean;
  block: number;
  module: string;
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  d: V3;
  part: Part;
  h: number;
  g: number;
  done: boolean;
  due: boolean;
  now: boolean;
  /** Screen x, y and depth, the perspective scale and how much the anchor faces the camera: set per frame. */
  sx: number;
  sy: number;
  sz: number;
  f: number;
  p: number;
};

export type ArcMeta = { start: number; count: number; done: boolean; block: number; ia: number; ib: number };
export type Mote = { a: number; r: number; ph: number; sp: number };

export type Geometry = {
  N: number;
  X: Float32Array;
  Y: Float32Array;
  Z: Float32Array;
  NX: Float32Array;
  NY: Float32Array;
  NZ: Float32Array;
  /** Brightness per point. */
  B: Float32Array;
  /** Block index of each point's nearest anchor (-1 for the stem). */
  BLK: Int16Array;
  /** Nearest anchor and its distance, per point. */
  NEAR: Int16Array;
  NEARD: Float32Array;
  anchors: Anchor[];
  /** Arc polylines: x,y,z,nx,ny,nz per vertex. */
  arcs: Float32Array;
  arcMeta: ArcMeta[];
  motes: Mote[];
  spacing: number;
};

export type GeometryParams = { seed: number; points: number; intensity: number; gyri: number };

/** Builds the point cloud, the lesson anchors, the module arcs and the projector motes. Run once per data change. */
export function buildGeometry(lessons: BrainLesson[], { seed, points, intensity, gyri }: GeometryParams): Geometry {
  seed |= 0;
  const gy = gyri;
  const N = Math.round(clamp(points || 3750, 500, 8000) * (0.45 + 0.55 * intensity));
  const A = makeAnatomy(seed, gy),
    rnd = mulberry32(seed * 7919 + 17);

  const X = new Float32Array(N),
    Y = new Float32Array(N),
    Z = new Float32Array(N);
  const NX = new Float32Array(N),
    NY = new Float32Array(N),
    NZ = new Float32Array(N);
  const B = new Float32Array(N),
    BLK = new Int16Array(N);
  const NEAR = new Int16Array(N),
    NEARD = new Float32Array(N);

  const o = new Float64Array(8);
  let i = 0,
    tries = 0;
  const nCx = Math.round(N * 0.8),
    nCb = Math.round(N * 0.13);
  function put(blk: number) {
    X[i] = o[0];
    Y[i] = o[1];
    Z[i] = o[2];
    NX[i] = o[3];
    NY[i] = o[4];
    NZ[i] = o[5];
    B[i] = o[6];
    BLK[i] = blk;
    i++;
  }
  // cortex: rejection-sample toward gyral crests, leave the Sylvian fissure open
  while (i < nCx && tries < nCx * 12) {
    tries++;
    const h = rnd() < 0.5 ? -1 : 1;
    const d = norm3([gauss(rnd), gauss(rnd), gauss(rnd)]);
    A.cortex(h, d[0], d[1], d[2], o);
    let keep = 1 - gy + gy * (0.06 + (0.94 * (o[6] - 0.35)) / 0.65);
    keep *= 1 - 0.9 * o[7];
    if (rnd() > keep) continue;
    put(0);
  }
  const cbEnd = i + nCb;
  while (i < cbEnd && i < N) {
    const dc = norm3([gauss(rnd), gauss(rnd), gauss(rnd)]);
    A.cerebellum(dc[0], dc[1], dc[2], o);
    if (rnd() > 0.35 + 0.65 * o[6]) continue;
    put(0);
  }
  const nSurf = i;
  while (i < N) {
    A.stem(Math.pow(rnd(), 0.8), rnd() * TAU, o);
    put(-1);
  }

  /* anchors: even slots over the whole brain, assigned in course order along a short path */
  const anchors: Anchor[] = [],
    arcMeta: ArcMeta[] = [];
  const pl = placeSlots(seed, lessons.length),
    slots = pl.slots;
  const spacing = pl.spacing;
  const lift = 0.028;
  lessons.forEach((L, k) => {
    const sl = slots[k] || slots[slots.length - 1];
    A.surface(sl.part, sl.h, sl.d, o);
    anchors.push({
      key: L.key,
      code: L.code,
      title: L.title,
      lab: !!L.lab,
      block: L.block,
      module: L.module,
      x: o[0] + o[3] * lift,
      y: o[1] + o[4] * lift,
      z: o[2] + o[5] * lift,
      nx: o[3],
      ny: o[4],
      nz: o[5],
      d: sl.d,
      part: sl.part,
      h: sl.h,
      g: sl.g,
      done: false,
      due: false,
      now: false,
      sx: 0,
      sy: 0,
      sz: 0,
      f: 0,
      p: 1,
    });
  });
  // module arcs: consecutive lessons of one module, on the same hemisphere/part, never long jumps
  const arcPts: number[] = [],
    maxArc = spacing * 2.4;
  for (let k = 1; k < anchors.length; k++) {
    const pa = anchors[k - 1],
      an = anchors[k];
    if (pa.module !== an.module || pa.g !== an.g) continue;
    if (Math.hypot(pa.x - an.x, pa.y - an.y, pa.z - an.z) > maxArc) continue;
    const KS = 9,
      start = arcPts.length / 6;
    for (let s = 0; s <= KS; s++) {
      const u = s / KS,
        dl = norm3([pa.d[0] + (an.d[0] - pa.d[0]) * u, pa.d[1] + (an.d[1] - pa.d[1]) * u, pa.d[2] + (an.d[2] - pa.d[2]) * u]);
      A.surface(an.part, an.h, dl, o);
      const lf = 0.02 + 0.03 * Math.sin(Math.PI * u);
      arcPts.push(o[0] + o[3] * lf, o[1] + o[4] * lf, o[2] + o[5] * lf, o[3], o[4], o[5]);
    }
    arcMeta.push({ start, count: KS + 1, done: false, block: an.block, ia: k - 1, ib: k });
  }

  // each surface point takes its nearest anchor (block for highlight, distance for lighting)
  for (i = 0; i < N; i++) {
    if (i >= nSurf || !anchors.length) {
      NEAR[i] = -1;
      NEARD[i] = 9;
      continue;
    }
    let bj = 0,
      bd = 1e9;
    for (let j = 0; j < anchors.length; j++) {
      const a = anchors[j],
        dx = X[i] - a.x,
        dy = Y[i] - a.y,
        dz = Z[i] - a.z,
        dd = dx * dx + dy * dy + dz * dz;
      if (dd < bd) {
        bd = dd;
        bj = j;
      }
    }
    NEAR[i] = bj;
    NEARD[i] = Math.sqrt(bd);
    BLK[i] = anchors[bj].block;
  }

  // motes rising from the projector
  const motes: Mote[] = [];
  const mr = mulberry32(seed + 99);
  const nm = Math.round(26 + 40 * intensity);
  for (let q = 0; q < nm; q++) motes.push({ a: mr() * TAU, r: 0.15 + 0.7 * Math.sqrt(mr()), ph: mr(), sp: 0.05 + 0.08 * mr() });

  return { N, X, Y, Z, NX, NY, NZ, B, BLK, NEAR, NEARD, anchors, arcs: new Float32Array(arcPts), arcMeta, motes, spacing };
}

/**
 * What the menu lights: one block, a set of lesson keys, the whole brain gently dimmed
 * ("dim"), or nothing in particular (null: everything at full strength).
 */
export type Highlight = { block: number } | { keys: ReadonlySet<string> } | "dim" | null;

/**
 * A highlight resolved per element, once per change (the renderer blends two of these while it
 * fades). `points`: alpha multiplier per surface point (above 1 brightens). `anchors`: alpha
 * multiplier per anchor. `arcs`: how dimmed each module arc is, 0 (as is) to 1 (faintest).
 */
export type HighlightMask = { points: Float32Array; anchors: Float32Array; arcs: Float32Array };

export const HL = { litGain: 1.25, dimPoint: 0.28, dimAnchor: 0.3, gentle: 0.6 } as const;

export function highlightMask(geo: Geometry, hl: Highlight, out?: HighlightMask): HighlightMask {
  const { N, BLK, NEAR, anchors, arcMeta } = geo;
  const m: HighlightMask =
    out && out.points.length === N && out.anchors.length === anchors.length && out.arcs.length === arcMeta.length
      ? out
      : { points: new Float32Array(N), anchors: new Float32Array(anchors.length), arcs: new Float32Array(arcMeta.length) };

  // Which anchors are lit; null when nothing is singled out.
  let lit: Uint8Array | null = null;
  let gentle = hl === "dim";
  if (hl && hl !== "dim") {
    const on = "block" in hl ? (a: Anchor) => a.block === hl.block : (a: Anchor) => hl.keys.has(a.key);
    lit = Uint8Array.from(anchors, (a) => (on(a) ? 1 : 0));
    if (!lit.includes(1)) gentle = true; // nothing matches: dim gently rather than black out the brain
  }

  if (!lit || gentle) {
    const g = gentle;
    m.points.fill(g ? HL.gentle : 1);
    m.anchors.fill(g ? HL.gentle : 1);
    m.arcs.fill(g ? 0.5 : 0);
    return m;
  }
  const byBlock = hl && hl !== "dim" && "block" in hl ? hl.block : -1;
  for (let i = 0; i < N; i++) {
    const on = byBlock >= 0 ? BLK[i] === byBlock : NEAR[i] >= 0 && lit[NEAR[i]] === 1;
    m.points[i] = on ? HL.litGain : HL.dimPoint;
  }
  for (let k = 0; k < anchors.length; k++) m.anchors[k] = lit[k] ? 1 : HL.dimAnchor;
  arcMeta.forEach((a, k) => (m.arcs[k] = lit[a.ia] && lit[a.ib] ? 0 : 1));
  return m;
}
