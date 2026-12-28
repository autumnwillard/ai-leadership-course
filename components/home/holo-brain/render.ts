/**
 * Holo brain renderer (DESIGN.md §5.3): canvas2d with a hand-rolled 3D pipeline (rotation,
 * perspective, facing/depth alpha, batched draws). Loaded lazily by `<HoloBrain>`, so none of
 * this is in the page's first-paint JS. Ported from the approved playground renderer
 * (docs/design/reference/brain-lab2/holo.js) with its approved settings as constants.
 */
import {
  buildGeometry,
  clamp,
  highlightMask,
  smooth,
  TAU,
  type Anchor,
  type BrainLesson,
  type Geometry,
  type Highlight,
  type HighlightMask,
} from "./geometry";
import { covers, faceAngles, FACING, leader, LOST, nearestTurn, pickNode, placeCard, type Pt, type Rect, type Side, type Size } from "./card-layout";

export type { Highlight };

export type Palette = { bg: string; bg2: string; fg: string; dim: string; line: string; lit: string; now: string; lab: string; due: string; accent: string };
export type HoloData = { lessons: BrainLesson[]; done: Set<string>; current: string | null; due: Set<string> };
export type HoloView = {
  palette: Palette;
  /** False: one still frame at a 3/4 angle; `frame()` isn't called. Drag still turns it. */
  motion: boolean;
  /** What to light (the rest dims): a block, a set of lesson keys, "dim" for all gently dimmed, or null. */
  highlight: Highlight;
  /** Monospace font stack for the callout and HUD text. */
  mono: string;
};
/** What the canvas tells the component. */
export type HoloEvents = {
  /** A click or tap (never a drag): the node under it, or null for empty space. */
  onPick(a: Anchor | null): void;
  /** The selected node turned to the far side: it is no longer selected. */
  onLost(): void;
  /** Where the floating card goes this frame, in canvas coordinates. */
  onPlace(x: number, y: number): void;
};
/** The open card: its size and the area it may use, or (docked) where the page has put it. */
export type CardBox = { size: Size; area: Rect } | { docked: Rect };
export type HoloApi = {
  setData(d: HoloData): void;
  setView(v: Partial<HoloView>): void;
  frame(t: number, dt: number): void;
  resize(w: number, h: number): void;
  /** The node facing the viewer nearest to (x, y), within reach of a mouse or a finger. */
  hit(x: number, y: number, touch?: boolean): Anchor | null;
  /** Rings a node and holds the brain still under the cursor. */
  hover(key: string | null): void;
  /** Locks on to a node and stops the spin; `face` also turns the brain so it faces the viewer. */
  select(key: string | null, face?: boolean): void;
  /** Tells the renderer about the open card, so it can place it and draw the line to it. */
  setCard(box: CardBox | null): void;
  /** Every node's position on the canvas, and whether it can be picked. */
  nodes(): { key: string; x: number; y: number; front: boolean }[];
  destroy(): void;
};

/** The approved settings (no on-page controls). */
const P = { points: 4500, spin: 0.3, tilt: 0.2, gyri: 0.7, anchor: 1.75, scanlines: true, flicker: true, disc: true, hud: true };
const INTENSITY = 0.6;
const SEED = 7;
const LEVELS = 12; // alpha quantisation for batching
const GROUPS = 3; // 0 neutral, 1 lit, 2 scan
const CAM = 4.2; // camera distance (world units)
const STILL_YAW = 0.8; // the 3/4 angle of the still frame
const FADE = 300; // ms to fade from one highlight to the next
const TURN = 620; // ms to turn a lesson to the front
const LOCK = 260; // ms for the lock-on brackets to close
const SLACK = 28; // px added between a turned node and its card
const FRONT_X = -0.2; // where a lesson turned to the front sits: left of centre, leaving room for its card
const SLOP = { mouse: 5, touch: 10 }; // px a press may wander and still be a click
const ARC_Q = 8; // arc alpha levels, for batching
const ARC_LO = 0.18,
  ARC_HI = 0.95,
  ARC_LA = [ARC_LO, 0.5, ARC_HI]; // arc alpha by facing level

function hexRgb(hex: string) {
  let h = String(hex || "#888").replace("#", "");
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  const n = parseInt(h.slice(0, 6), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgba(hex: string, a: number) {
  const c = hexRgb(hex);
  return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + clamp(a, 0, 1).toFixed(3) + ")";
}

export function mountHolo(host: HTMLElement, data0: HoloData, view0: HoloView, events: HoloEvents): HoloApi {
  const cvs = document.createElement("canvas");
  cvs.setAttribute("aria-hidden", "true");
  cvs.className = "holo-cvs";
  host.appendChild(cvs);
  const g = cvs.getContext("2d")!;
  const bgCvs = document.createElement("canvas"),
    bgG = bgCvs.getContext("2d")!;
  let scanPat: CanvasPattern | null = null;

  let data = data0,
    view = view0;
  let W = 1,
    H = 1,
    DPR = 1,
    S = 100,
    OX = 0,
    OY = 0;
  let geo: Geometry;
  let N = 0;
  let LIT = new Uint8Array(0),
    SX = new Float32Array(0),
    SY = new Float32Array(0),
    SZ = new Float32Array(0),
    KEY = new Uint8Array(0),
    ORD = new Uint32Array(0);
  const CNT = new Uint32Array(GROUPS * LEVELS + 1);
  let arcSX = new Float32Array(0),
    arcSY = new Float32Array(0),
    arcF = new Float32Array(0);
  let nowIdx = -1,
    doneCount = 0,
    total = 0;
  let yaw = STILL_YAW,
    yawVel = 0,
    pitchOff = 0;
  const autoSpeed = P.spin * 0.9;
  /** A press; it only turns the brain (and stops being a click) once `moved` past the slop. */
  let drag: { x: number; y: number; t: number; id: number; moved: boolean; slop: number; touch: boolean } | null = null;
  // Selection: the locked node, the turn that is bringing it to the front, and its card.
  let hovKey: string | null = null,
    selKey: string | null = null,
    selIdx = -1,
    hovIdx = -1,
    lock = 1, // the lock-on brackets' progress
    turn: { yaw0: number; yaw1: number; pitch0: number; pitch1: number; e: number } | null = null,
    faced = false, // turned to the front by `select`, so its card stays put instead of following
    card: CardBox | null = null,
    cardAt: (Pt & { side: Side }) | null = null;
  let glitchUntil = 0,
    nextGlitch = 2500,
    glitchY = 0,
    glitchH = 0,
    glitchDX = 0;
  let colors = view.palette;
  let halo: Record<"lit" | "now" | "due" | "accent", HTMLCanvasElement>;
  // Highlight: the mask faded from and the one faded to, and the fade's progress (1 = done).
  let hlFrom: HighlightMask, hlTo: HighlightMask;
  let hlStart = 0,
    hlE = 1;
  let arcQ = new Uint8Array(0),
    anchorMul = new Float32Array(0);

  /* ---------- geometry ---------- */
  function build() {
    geo = buildGeometry(data.lessons, { seed: SEED, points: P.points, intensity: INTENSITY, gyri: P.gyri });
    N = geo.N;
    LIT = new Uint8Array(N);
    SX = new Float32Array(N);
    SY = new Float32Array(N);
    SZ = new Float32Array(N);
    KEY = new Uint8Array(N);
    ORD = new Uint32Array(N);
    const nA = geo.arcs.length / 6;
    arcSX = new Float32Array(nA);
    arcSY = new Float32Array(nA);
    arcF = new Float32Array(nA);
    arcQ = new Uint8Array(geo.arcMeta.length);
    anchorMul = new Float32Array(geo.anchors.length);
    hlTo = highlightMask(geo, view.highlight);
    hlFrom = highlightMask(geo, view.highlight);
    hlE = 1;
  }

  /** Points `hlTo` at the current highlight; fades from what's on screen unless `fade` is false. */
  function retarget(fade: boolean) {
    if (fade && hlE < 1) {
      // Mid-fade: freeze the blend on screen as the new starting point.
      const e = ease(hlE);
      for (const k of ["points", "anchors", "arcs"] as const) {
        const f = hlFrom[k],
          to = hlTo[k];
        for (let i = 0; i < f.length; i++) f[i] += (to[i] - f[i]) * e;
      }
    } else if (fade) [hlFrom, hlTo] = [hlTo, hlFrom];
    highlightMask(geo, view.highlight, hlTo);
    hlStart = performance.now();
    hlE = fade ? 0 : 1;
  }
  const ease = (e: number) => e * e * (3 - 2 * e);

  function relight() {
    const { anchors, arcMeta, NEAR, NEARD, spacing } = geo;
    nowIdx = -1;
    doneCount = 0;
    total = anchors.length;
    anchors.forEach((a, k) => {
      a.done = data.done.has(a.key);
      a.due = data.due.has(a.key);
      a.now = data.current === a.key;
      if (a.now) nowIdx = k;
      if (a.done) doneCount++;
    });
    findMarked();
    arcMeta.forEach((m) => (m.done = anchors[m.ia].done && anchors[m.ib].done));
    const R = Math.min(0.17, spacing * 0.62);
    for (let i = 0; i < N; i++) {
      const n = NEAR[i];
      LIT[i] = n >= 0 && NEARD[i] < R && anchors[n].done ? 1 : 0;
    }
  }

  /* ---------- palette (night only) ---------- */
  function makeHalo(hex: string, size: number) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    const x = c.getContext("2d")!,
      gr = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gr.addColorStop(0, rgba(hex, 0.9));
    gr.addColorStop(0.18, rgba(hex, 0.35));
    gr.addColorStop(0.5, rgba(hex, 0.08));
    gr.addColorStop(1, rgba(hex, 0));
    x.fillStyle = gr;
    x.fillRect(0, 0, size, size);
    return c;
  }
  function applyPalette() {
    const p = view.palette;
    colors = p;
    halo = { lit: makeHalo(p.lit, 64), now: makeHalo(p.now, 128), due: makeHalo(p.due, 64), accent: makeHalo(p.accent, 64) };
    paintBg();
  }
  function paintBg() {
    bgCvs.width = Math.max(1, Math.round(W * DPR));
    bgCvs.height = Math.max(1, Math.round(H * DPR));
    bgG.setTransform(DPR, 0, 0, DPR, 0, 0);
    const p = view.palette;
    bgG.fillStyle = p.bg;
    bgG.fillRect(0, 0, W, H);
    const cy = OY + 0.1 * S;
    const gr = bgG.createRadialGradient(OX, cy, 0, OX, cy, Math.max(W, H) * 0.65);
    gr.addColorStop(0, rgba(p.bg2, 1));
    gr.addColorStop(1, rgba(p.bg2, 0));
    bgG.fillStyle = gr;
    bgG.fillRect(0, 0, W, H);
    // faint reticle grid
    bgG.strokeStyle = rgba(p.line, 0.07);
    bgG.lineWidth = 1;
    const step = Math.max(24, Math.round(S * 0.16));
    bgG.beginPath();
    for (let x = OX % step; x < W; x += step) {
      bgG.moveTo(Math.round(x) + 0.5, 0);
      bgG.lineTo(Math.round(x) + 0.5, H);
    }
    for (let y = OY % step; y < H; y += step) {
      bgG.moveTo(0, Math.round(y) + 0.5);
      bgG.lineTo(W, Math.round(y) + 0.5);
    }
    bgG.stroke();
    const vg = bgG.createRadialGradient(OX, H / 2, Math.min(W, H) * 0.35, OX, H / 2, Math.max(W, H) * 0.8);
    vg.addColorStop(0, rgba(p.bg, 0));
    vg.addColorStop(1, rgba(p.bg, 0.85));
    bgG.fillStyle = vg;
    bgG.fillRect(0, 0, W, H);
    // scanline pattern
    const pc = document.createElement("canvas");
    pc.width = 4;
    pc.height = Math.max(2, Math.round(3 * DPR));
    const px = pc.getContext("2d")!;
    px.fillStyle = rgba(p.bg, 0.3);
    px.fillRect(0, 0, 4, Math.max(1, Math.round(DPR)));
    scanPat = g.createPattern(pc, "repeat");
  }

  /* ---------- layout ---------- */
  function layout() {
    S = Math.min(W / 2.3, H / (P.disc ? 2.75 : 2.45));
    OX = W / 2;
    OY = H / 2 - (P.disc ? 0.2 : 0.02) * S;
  }

  /* ---------- render ---------- */
  let cyw = 1,
    syw = 0,
    cp = 1,
    sp = 0;
  const tmp = [0, 0, 0, 0];
  function proj(x: number, y: number, z: number, out: number[]) {
    const x1 = x * cyw + z * syw,
      z1 = -x * syw + z * cyw;
    const y2 = y * cp - z1 * sp,
      z2 = y * sp + z1 * cp;
    const k = CAM / (CAM - z2);
    out[0] = OX + x1 * S * k;
    out[1] = OY - y2 * S * k;
    out[2] = z2;
    out[3] = k;
  }

  function aim(y: number, pitch: number) {
    cyw = Math.cos(y);
    syw = Math.sin(y);
    cp = Math.cos(pitch);
    sp = Math.sin(pitch);
  }

  function findMarked() {
    selIdx = selKey ? geo.anchors.findIndex((a) => a.key === selKey) : -1;
    hovIdx = hovKey ? geo.anchors.findIndex((a) => a.key === hovKey) : -1;
  }

  /** Turns the selected node to the front: over TURN ms, or at once when motion is off. */
  function face() {
    const to = faceAngles(geo.anchors[selIdx], card && "docked" in card ? 0 : FRONT_X, P.tilt);
    const yaw1 = nearestTurn(yaw, to.yaw);
    faced = true;
    yawVel = 0;
    if (view.motion) turn = { yaw0: yaw, yaw1, pitch0: pitchOff, pitch1: to.pitch, e: 0 };
    else {
      turn = null;
      yaw = yaw1;
      pitchOff = to.pitch;
    }
    settle();
  }

  /** Places the card for where a turned node will end up, so it (and its buttons) stay put between lessons. */
  function settle() {
    if (!faced || selIdx < 0 || !card || "docked" in card) return;
    const a = geo.anchors[selIdx],
      { size, area } = card;
    aim(turn ? turn.yaw1 : yaw, P.tilt + (turn ? turn.pitch1 : pitchOff));
    proj(a.x, a.y, a.z, tmp);
    const n = { x: tmp[0], y: tmp[1] };
    const stays = cardAt && cardAt.x + size.w <= area.x + area.w && cardAt.y + size.h <= area.y + area.h && !covers({ ...cardAt, ...size }, n);
    // Leave room for the longest card, so a longer summary next doesn't push the buttons up.
    if (stays) return;
    cardAt = placeCard(n, { w: size.w, h: Math.min(area.h, Math.max(size.h, 330)) }, area, cardAt?.side);
    // Stand a little further off if there's room, so the next node can be nearer without moving the card.
    if (cardAt.side === "right") cardAt.x = Math.max(cardAt.x, Math.min(cardAt.x + SLACK, area.x + area.w - size.w));
    if (cardAt.side === "left") cardAt.x = Math.min(cardAt.x, Math.max(cardAt.x - SLACK, area.x));
  }

  /** The card's box this frame: it follows its node, except after a turn. Null until it is measured. */
  function cardRect(): Rect | null {
    if (selIdx < 0 || !card) return null;
    if ("docked" in card) return card.docked;
    const a = geo.anchors[selIdx];
    if (!faced || !cardAt) cardAt = placeCard({ x: a.sx, y: a.sy }, card.size, card.area, cardAt?.side);
    events.onPlace(Math.round(cardAt.x), Math.round(cardAt.y));
    return { x: Math.round(cardAt.x), y: Math.round(cardAt.y), ...card.size };
  }

  function unlock() {
    selKey = null;
    selIdx = -1;
    turn = null;
    faced = false;
    card = null;
    cardAt = null;
  }

  function render(t: number, live: boolean) {
    if (!geo) return;
    const p = colors;
    if (hlE < 1) hlE = live ? clamp((performance.now() - hlStart) / FADE, 0, 1) : 1;
    const he = ease(hlE);
    const PF = hlFrom.points,
      PT = hlTo.points,
      AF = hlFrom.anchors,
      AT = hlTo.anchors,
      RF = hlFrom.arcs,
      RT = hlTo.arcs;
    aim(yaw, P.tilt + pitchOff);
    let flick = 1;
    if (live && P.flicker) {
      flick = 0.93 + 0.05 * Math.sin(t * 0.013) * Math.sin(t * 0.0071) + 0.02 * Math.sin(t * 0.091);
      if (((t / 97) | 0) % 41 === 0) flick *= 0.72;
    }

    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.drawImage(bgCvs, 0, 0, W, H);

    // core glow behind the brain
    g.globalCompositeOperation = "lighter";
    const cyB = OY + 0.05 * S;
    const gr = g.createRadialGradient(OX, cyB, 0, OX, cyB, S * 1.1);
    gr.addColorStop(0, rgba(p.accent, 0.1 * flick));
    gr.addColorStop(0.5, rgba(p.line, 0.05));
    gr.addColorStop(1, rgba(p.line, 0));
    g.fillStyle = gr;
    g.fillRect(OX - S * 1.2, cyB - S * 1.2, S * 2.4, S * 2.4);
    g.globalCompositeOperation = "source-over";

    if (P.hud) {
      // HUD strokes fade out toward the projector via vertical gradients
      let fadeY: number | null = null;
      if (P.disc) {
        proj(0, -1.02, 0, tmp);
        fadeY = tmp[1];
      }
      drawHud(t, live, flick, fadeY);
    }
    if (P.disc) drawDisc(t, live, flick);

    /* --- surface points: project + counting sort into colour/alpha batches --- */
    const { X, Y, Z, NX, NY, NZ, B, anchors, arcs, arcMeta, motes } = geo;
    let scanY = 99;
    if (live && P.scanlines) {
      const ph = (t * 0.00018) % 2;
      scanY = 0.62 - 1.6 * (ph < 1 ? ph : 2 - ph);
    }
    const base = clamp(1.9 * Math.sqrt(3750 / Math.max(N, 1)), 1.2, 2.8) * clamp(S / 280, 0.7, 1.4);
    CNT.fill(0);
    const gain = 1.4;
    const tw = live && P.flicker ? (t / 60) | 0 : -1;
    for (let i = 0; i < N; i++) {
      const x = X[i],
        y = Y[i],
        z = Z[i];
      const x1 = x * cyw + z * syw,
        z1 = -x * syw + z * cyw;
      const y2 = y * cp - z1 * sp,
        z2 = y * sp + z1 * cp;
      const k = CAM / (CAM - z2);
      SX[i] = OX + x1 * S * k;
      SY[i] = OY - y2 * S * k;
      const nz1 = -NX[i] * syw + NZ[i] * cyw,
        fz = NY[i] * sp + nz1 * cp;
      const afz = fz < 0 ? -fz : fz;
      let fres = 1 - afz;
      fres *= fres;
      let a = gain * B[i] * (0.18 + 0.62 * fres + 0.38 * smooth(-0.2, 0.9, fz)) * (fz < 0 ? 0.55 + 0.45 * (1 + fz) : 1);
      let grp = 0;
      if (LIT[i]) {
        grp = 1;
        a = Math.min(1, a * 1.3 + 0.12);
      }
      let hm = PT[i];
      if (he < 1) hm = PF[i] + (hm - PF[i]) * he;
      if (hm < 1) {
        a *= hm;
        if (hm < 0.5) grp = 0; // lit patches outside the highlight go neutral
      } else if (hm > 1) a = Math.min(1, a * hm);
      const dy = y - scanY;
      if (dy < 0.03 && dy > -0.03) {
        grp = 2;
        a = Math.min(1, a + 0.45);
      }
      if (tw >= 0 && ((i * 2654435761 + tw * 40503) >>> 0) % 211 === 0) a = Math.min(1, a + 0.6);
      SZ[i] = base * k * (0.7 + 0.5 * B[i]);
      let lv = (a * LEVELS) | 0;
      if (lv >= LEVELS) lv = LEVELS - 1;
      const key = grp * LEVELS + lv;
      KEY[i] = key;
      CNT[key + 1]++;
    }
    for (let c = 1; c <= GROUPS * LEVELS; c++) CNT[c] += CNT[c - 1];
    for (let i = 0; i < N; i++) ORD[CNT[KEY[i]]++] = i;
    // CNT[k] now holds end index of bucket k
    g.globalCompositeOperation = "lighter";
    const gcol = [p.line, p.lit, p.accent];
    const gmul = [0.95, 1, 1];
    let st = 0;
    for (let key2 = 0; key2 < GROUPS * LEVELS; key2++) {
      const en = CNT[key2];
      if (en > st) {
        const grp2 = (key2 / LEVELS) | 0,
          lv2 = key2 % LEVELS;
        g.fillStyle = gcol[grp2];
        g.globalAlpha = clamp(((lv2 + 0.6) / LEVELS) * gmul[grp2] * flick, 0, 1);
        for (let q = st; q < en; q++) {
          const id = ORD[q],
            s = SZ[id],
            hs = s * 0.5;
          g.fillRect(SX[id] - hs, SY[id] - hs, s, s);
        }
      }
      st = en;
    }
    g.globalAlpha = 1;

    /* --- module arcs --- */
    const nA = arcs.length / 6;
    for (let i = 0; i < nA; i++) {
      const o6 = i * 6;
      proj(arcs[o6], arcs[o6 + 1], arcs[o6 + 2], tmp);
      arcSX[i] = tmp[0];
      arcSY[i] = tmp[1];
      const anz = -arcs[o6 + 3] * syw + arcs[o6 + 5] * cyw;
      arcF[i] = smooth(-0.5, 0.6, arcs[o6 + 4] * sp + anz * cp);
    }
    // Each arc's alpha: its facing level, pulled toward the faintest level as the highlight dims it.
    for (let m = 0; m < arcMeta.length; m++) {
      const md = arcMeta[m],
        fl = arcF[md.start + (md.count >> 1)];
      let d = RT[m];
      if (he < 1) d = RF[m] + (d - RF[m]) * he;
      const la0 = ARC_LA[fl < 0.33 ? 0 : fl < 0.66 ? 1 : 2];
      const la = la0 + (ARC_LO - la0) * d;
      arcQ[m] = Math.round(((la - ARC_LO) / (ARC_HI - ARC_LO)) * (ARC_Q - 1));
    }
    g.lineCap = "round";
    g.lineJoin = "round";
    for (let pass = 0; pass < 2; pass++) {
      for (let q = 0; q < ARC_Q; q++) {
        g.beginPath();
        let any = false;
        for (let m = 0; m < arcMeta.length; m++) {
          const md = arcMeta[m];
          if ((md.done ? 1 : 0) !== pass || arcQ[m] !== q) continue;
          any = true;
          g.moveTo(arcSX[md.start], arcSY[md.start]);
          for (let e = 1; e < md.count; e++) g.lineTo(arcSX[md.start + e], arcSY[md.start + e]);
        }
        if (!any) continue;
        const la = ARC_LO + ((ARC_HI - ARC_LO) * q) / (ARC_Q - 1);
        if (pass === 1) {
          g.globalCompositeOperation = "lighter";
          g.strokeStyle = rgba(p.lit, 0.16 * la * flick);
          g.lineWidth = 5;
          g.stroke();
          g.strokeStyle = rgba(p.lit, la * 0.95 * flick);
          g.lineWidth = 1.6;
        } else {
          g.globalCompositeOperation = "source-over";
          g.strokeStyle = rgba(p.dim, la * 0.5);
          g.lineWidth = 1;
        }
        g.stroke();
      }
    }
    g.globalCompositeOperation = "source-over";

    /* --- anchors (depth sorted, one per lesson) --- */
    const asz = P.anchor,
      sc = clamp(S / 300, 0.75, 1.3);
    for (const an of anchors) {
      proj(an.x, an.y, an.z, tmp);
      an.sx = tmp[0];
      an.sy = tmp[1];
      an.sz = tmp[2];
      an.p = tmp[3];
      const nz2 = -an.nx * syw + an.nz * cyw;
      an.f = smooth(-0.45, 0.55, an.ny * sp + nz2 * cp);
    }
    const AM = anchorMul;
    for (let k = 0; k < anchors.length; k++) AM[k] = he < 1 ? AF[k] + (AT[k] - AF[k]) * he : AT[k];
    if (hovIdx >= 0) AM[hovIdx] = 1;
    if (selIdx >= 0) {
      AM[selIdx] = 1;
      if (!turn && anchors[selIdx].f < LOST) {
        unlock();
        events.onLost();
      }
    }
    const order = anchors.map((_, k) => k).sort((a, b) => anchors[a].sz - anchors[b].sz);
    // halos first (additive); they fade out with the anchor as a highlight dims it
    g.globalCompositeOperation = "lighter";
    for (const k of order) {
      const ah = anchors[k],
        hm = clamp((AM[k] - 0.3) / 0.7, 0, 1);
      if ((!ah.done && !ah.due) || hm <= 0) continue;
      const hr = (ah.due && !ah.done ? 13 : 16) * asz * sc * ah.p;
      g.globalAlpha = clamp((0.25 + 0.75 * ah.f) * 0.75 * hm * flick, 0, 1);
      g.drawImage(ah.done ? halo.lit : halo.due, ah.sx - hr, ah.sy - hr, hr * 2, hr * 2);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    for (const k of order) {
      const A1 = anchors[k];
      if (A1.now) continue;
      const al = (0.22 + 0.78 * A1.f) * AM[k];
      const r = (A1.done ? 3.4 : 2.9) * asz * sc * A1.p;
      g.globalAlpha = al * flick;
      shape(A1.lab, A1.sx, A1.sy, A1.lab ? r * 1.35 : r);
      if (A1.done) {
        g.fillStyle = p.lit;
        g.fill();
      } else {
        g.fillStyle = p.bg;
        g.fill();
        g.strokeStyle = A1.lab ? p.lab : p.dim;
        g.lineWidth = 1.2;
        g.stroke();
      }
      if (A1.due) {
        g.strokeStyle = p.due;
        g.lineWidth = 1.5;
        const rr = r + 3.5 * sc;
        g.beginPath();
        g.arc(A1.sx, A1.sy, rr, -2.4, -0.75);
        g.moveTo(A1.sx + rr * Math.cos(0.75), A1.sy + rr * Math.sin(0.75));
        g.arc(A1.sx, A1.sy, rr, 0.75, 2.4);
        g.stroke();
        g.fillStyle = p.due;
        g.fillRect(A1.sx + rr + 1.5, A1.sy - 1, 2.5, 2);
      }
    }
    g.globalAlpha = 1;

    if (nowIdx >= 0) drawNow(anchors[nowIdx], t, live, asz * sc, flick);
    if (hovIdx >= 0 && hovIdx !== selIdx) drawHover(anchors[hovIdx], asz * sc);
    if (selIdx >= 0) drawLock(anchors[selIdx], live, asz * sc, flick);

    if (motes.length && P.disc && live) drawMotes(t, flick);

    /* --- post: scanlines + glitch slice --- */
    if (P.scanlines && scanPat) {
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = scanPat;
      g.fillRect(0, 0, cvs.width, cvs.height);
      g.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    if (live && P.flicker) {
      if (t > nextGlitch) {
        glitchUntil = t + 70 + Math.random() * 90;
        nextGlitch = t + 1800 + Math.random() * 3500;
        glitchY = OY - 0.6 * S + Math.random() * 1.2 * S;
        glitchH = 3 + Math.random() * 14;
        glitchDX = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 9);
      }
      if (t < glitchUntil) {
        g.setTransform(1, 0, 0, 1, 0, 0);
        const gy0 = Math.round(glitchY * DPR),
          gh = Math.round(glitchH * DPR);
        if (gy0 > 0 && gy0 + gh < cvs.height) {
          g.globalAlpha = 0.85;
          g.drawImage(cvs, 0, gy0, cvs.width, gh, Math.round(glitchDX * DPR), gy0, cvs.width, gh);
          g.globalAlpha = 1;
        }
        g.setTransform(DPR, 0, 0, DPR, 0, 0);
      }
    }
  }

  function shape(lab: boolean, x: number, y: number, r: number) {
    g.beginPath();
    if (lab) {
      g.moveTo(x, y - r);
      g.lineTo(x + r, y);
      g.lineTo(x, y + r);
      g.lineTo(x - r, y);
      g.closePath();
    } else g.arc(x, y, r, 0, TAU);
  }

  /** The node under the cursor: a bright ring and a soft glow. */
  function drawHover(a: Anchor, sz: number) {
    const r = 4 * sz * a.p,
      hr = 22 * sz * a.p;
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = 0.55;
    g.drawImage(halo.now, a.sx - hr, a.sy - hr, hr * 2, hr * 2);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    g.strokeStyle = colors.now;
    g.lineWidth = 1.5;
    shape(a.lab, a.sx, a.sy, a.lab ? r * 1.7 : r * 1.35);
    g.stroke();
  }

  /** The selected node: square brackets that close on it, a white-hot core, and the line to its card. */
  function drawLock(a: Anchor, live: boolean, sz: number, flick: number) {
    const p = colors,
      e = live ? 1 - (1 - lock) ** 3 : 1;
    const r = 4.2 * sz * a.p,
      b = (r + 7) * (1 + 1.1 * (1 - e)),
      cl = b * 0.55;
    const hr = 30 * sz * a.p;
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = 0.85 * flick;
    g.drawImage(halo.now, a.sx - hr, a.sy - hr, hr * 2, hr * 2);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    shape(a.lab, a.sx, a.sy, a.lab ? r * 1.2 : r * 0.9);
    g.fillStyle = p.fg;
    g.fill();
    g.strokeStyle = a.done ? p.lit : p.now;
    g.lineWidth = 2;
    g.stroke();
    g.lineCap = "square";
    g.globalAlpha = e;
    g.strokeStyle = p.now;
    g.beginPath();
    for (const sx of [-1, 1])
      for (const sy of [-1, 1]) {
        g.moveTo(a.sx + sx * b, a.sy + sy * (b - cl));
        g.lineTo(a.sx + sx * b, a.sy + sy * b);
        g.lineTo(a.sx + sx * (b - cl), a.sy + sy * b);
      }
    g.stroke();
    const c = cardRect(),
      line = c && leader({ x: a.sx, y: a.sy }, b + 3, c);
    if (line) {
      g.beginPath();
      g.moveTo(line[0].x, line[0].y);
      g.lineTo(line[1].x, line[1].y);
      g.lineTo(line[2].x, line[2].y);
      g.globalCompositeOperation = "lighter";
      g.lineJoin = "round";
      g.strokeStyle = rgba(p.now, 0.22 * flick);
      g.lineWidth = 6;
      g.stroke();
      g.globalCompositeOperation = "source-over";
      g.strokeStyle = rgba(p.now, 0.95 * flick);
      g.lineWidth = 1.5;
      g.stroke();
      g.fillStyle = p.now;
      g.fillRect(line[0].x - 2, line[0].y - 2, 4, 4);
    }
    g.globalAlpha = 1;
  }

  function drawNow(a: Anchor, t: number, live: boolean, sz: number, flick: number) {
    const p = colors;
    const pulse = live ? (t % 1800) / 1800 : 0.35;
    const r = 4.2 * sz * a.p;
    const vis = 0.45 + 0.55 * a.f;
    if (a.key !== selKey) drawCallout(a, r, flick); // its card says the same
    g.globalCompositeOperation = "lighter";
    const hr = 34 * sz * a.p * (0.9 + 0.2 * Math.sin(pulse * TAU));
    g.globalAlpha = clamp(0.9 * vis * flick, 0, 1);
    g.drawImage(halo.now, a.sx - hr, a.sy - hr, hr * 2, hr * 2);
    g.globalCompositeOperation = "source-over";
    // anchor flare
    g.globalAlpha = vis;
    for (let k = 0; k < 2; k++) {
      const pp = (pulse + k * 0.5) % 1;
      g.strokeStyle = rgba(p.now, (1 - pp) * 0.8);
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(a.sx, a.sy, r + 3 + pp * 18 * sz, 0, TAU);
      g.stroke();
    }
    // crosshair ticks
    const rot = live ? t * 0.0012 : 0.4,
      cr = r + 7;
    g.strokeStyle = p.now;
    g.lineWidth = 1.5;
    g.beginPath();
    for (let k = 0; k < 4; k++) {
      const an = rot + (k * Math.PI) / 2;
      g.moveTo(a.sx + Math.cos(an) * cr, a.sy + Math.sin(an) * cr);
      g.lineTo(a.sx + Math.cos(an) * (cr + 5), a.sy + Math.sin(an) * (cr + 5));
    }
    g.stroke();
    shape(a.lab, a.sx, a.sy, a.lab ? r * 1.3 : r);
    g.fillStyle = p.now;
    g.fill();
    g.strokeStyle = p.bg;
    g.lineWidth = 1.2;
    g.stroke();
    g.globalAlpha = 1;
  }

  /** The beam up from the current lesson and its bracketed label. */
  function drawCallout(a: Anchor, r: number, flick: number) {
    const p = colors,
      MONO = view.mono;
    const topY = Math.max(16, OY - 0.9 * S);
    const bx = a.sx;
    // label
    const small = W < 560;
    const code = a.code || "";
    const title = small ? "" : a.title.length > 34 ? a.title.slice(0, 33) + "…" : a.title;
    g.font = "600 " + (small ? 11 : 13) + "px " + MONO;
    const cw = g.measureText(code).width;
    g.font = "400 11px " + MONO;
    const tw = title ? g.measureText(title).width + 10 : 0;
    const tag = small ? "" : "NOW";
    const lw = cw + tw + 22,
      lh = small ? 20 : 24;
    const right = bx + 10 + lw < W - 10;
    let lx = right ? bx + 8 : bx - 8 - lw;
    lx = clamp(lx, 8, W - 8 - lw);
    const ly = topY - lh / 2;
    // An open card over the label would cut it in half: drop it (the flare still marks the lesson).
    if (selIdx >= 0 && card && "size" in card && cardAt) {
      const c = cardAt,
        z = card.size;
      if (lx < c.x + z.w && lx + lw > c.x && ly - 16 < c.y + z.h && ly + lh > c.y) return;
    }
    g.globalCompositeOperation = "lighter";
    const lg = g.createLinearGradient(0, a.sy, 0, topY);
    lg.addColorStop(0, rgba(p.now, 0.22 * flick));
    lg.addColorStop(1, rgba(p.now, 0));
    g.fillStyle = lg;
    g.fillRect(bx - 5, topY, 10, a.sy - topY);
    g.globalCompositeOperation = "source-over";
    g.strokeStyle = rgba(p.now, 0.85 * flick);
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(bx + 0.5, a.sy - r - 3);
    g.lineTo(bx + 0.5, topY + 8);
    g.stroke();
    g.beginPath();
    g.moveTo(bx + 0.5, topY + 8);
    g.lineTo(bx + 0.5, topY);
    g.lineTo(right ? lx : lx + lw, topY);
    g.stroke();
    g.fillStyle = rgba(p.bg, 0.72);
    g.fillRect(lx, ly, lw, lh);
    g.strokeStyle = rgba(p.now, 0.9 * flick);
    // corner brackets
    const cl = 6;
    g.beginPath();
    g.moveTo(lx, ly + cl);
    g.lineTo(lx, ly);
    g.lineTo(lx + cl, ly);
    g.moveTo(lx + lw - cl, ly);
    g.lineTo(lx + lw, ly);
    g.lineTo(lx + lw, ly + cl);
    g.moveTo(lx + lw, ly + lh - cl);
    g.lineTo(lx + lw, ly + lh);
    g.lineTo(lx + lw - cl, ly + lh);
    g.moveTo(lx + cl, ly + lh);
    g.lineTo(lx, ly + lh);
    g.lineTo(lx, ly + lh - cl);
    g.stroke();
    g.textBaseline = "middle";
    g.fillStyle = p.now;
    g.font = "600 " + (small ? 11 : 13) + "px " + MONO;
    g.fillText(code, lx + 11, ly + lh / 2 + 0.5);
    if (title) {
      g.fillStyle = p.fg;
      g.font = "400 11px " + MONO;
      g.fillText(title, lx + 11 + cw + 10, ly + lh / 2 + 0.5);
    }
    if (tag) {
      g.fillStyle = rgba(p.now, 0.8);
      g.font = "500 9px " + MONO;
      g.fillText(tag + " ▸ LESSON", lx, ly - 9);
    }
  }

  function drawHud(t: number, live: boolean, flick: number, fadeY: number | null) {
    const p = colors,
      cx = OX,
      cy = OY - 0.05 * S,
      MONO = view.mono;
    const R = Math.min(S * 1.08, W / 2 - 6, (cy - 4) / 1.12);
    const tt = live ? t : 9000;
    g.lineCap = "butt";
    g.globalCompositeOperation = "lighter";
    function ink(col: string, alpha: number) {
      if (fadeY == null) return rgba(col, alpha);
      const lg = g.createLinearGradient(0, fadeY - 0.55 * S, 0, fadeY - 0.05 * S);
      lg.addColorStop(0, rgba(col, alpha));
      lg.addColorStop(1, rgba(col, 0));
      return lg;
    }
    function arc(r: number, a0: number, len: number, col: string, alpha: number, lw: number) {
      g.strokeStyle = ink(col, alpha * flick);
      g.lineWidth = lw;
      g.beginPath();
      g.arc(cx, cy, r, a0, a0 + len);
      g.stroke();
    }
    arc(R, tt * 0.00011 - 0.6, 1.5, p.accent, 0.55, 2);
    arc(R, tt * 0.00011 + 2.6, 0.5, p.accent, 0.35, 2);
    arc(R * 1.055, -tt * 0.00007 + 1.9, 1.0, p.lab, 0.45, 1.5);
    arc(R * 1.055, -tt * 0.00007 + 4.2, 0.35, p.due, 0.4, 1.5);
    arc(R * 0.955, 0, TAU, p.line, 0.14, 1);
    // tick ring
    g.strokeStyle = ink(p.line, 0.5 * flick);
    g.lineWidth = 1;
    g.beginPath();
    const a0 = tt * 0.00005,
      nT = 72;
    for (let k = 0; k < nT; k++) {
      const an = a0 + (k * TAU) / nT;
      const big = k % 6 === 0;
      const r1 = R * 0.925,
        r2 = R * (big ? 0.905 : 0.915);
      if (k % 18 > 13) continue;
      g.moveTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1);
      g.lineTo(cx + Math.cos(an) * r2, cy + Math.sin(an) * r2);
    }
    g.stroke();
    // progress arc: done / total, fixed at lower left
    const frac = total ? doneCount / total : 0;
    const ps = Math.PI * 1.06,
      pl = Math.PI * 0.4;
    arc(R * 1.11, ps, pl, p.line, 0.25, 3);
    if (frac > 0) arc(R * 1.11, ps, pl * frac, p.lit, 0.9, 3);
    g.globalCompositeOperation = "source-over";
    const ex = cx + Math.cos(ps) * R * 1.11,
      ey = cy + Math.sin(ps) * R * 1.11;
    if (W >= 480) {
      g.font = "500 10px " + MONO;
      g.textBaseline = "middle";
      const txt = doneCount + "/" + total,
        lab2 = "SYNC " + Math.round(frac * 100) + "%";
      const tw2 = Math.max(g.measureText(txt).width, g.measureText(lab2).width);
      const tx = clamp(ex - tw2 - 12, 6, W - 6);
      g.fillStyle = rgba(p.lit, 0.95);
      g.fillText(lab2, tx, clamp(ey + 2, 10, H - 10));
      g.fillStyle = rgba(p.dim, 0.9);
      g.fillText(txt, tx, clamp(ey + 15, 10, H - 10));
    }
  }

  function drawDisc(t: number, live: boolean, flick: number) {
    const p = colors,
      y0 = -1.02,
      tt = live ? t : 4000;
    g.globalCompositeOperation = "lighter";
    // light cone
    {
      proj(0, y0, 0, tmp);
      const bx = tmp[0],
        by = tmp[1];
      proj(0, 0.55, 0, tmp);
      const topY = tmp[1];
      const lg = g.createLinearGradient(0, by, 0, topY);
      lg.addColorStop(0, rgba(p.accent, 0.05 * flick));
      lg.addColorStop(0.5, rgba(p.accent, 0.018));
      lg.addColorStop(1, rgba(p.accent, 0));
      g.fillStyle = lg;
      for (let cpass = 0; cpass < 3; cpass++) {
        const wB = (0.72 - cpass * 0.18) * S,
          wT = (0.95 - cpass * 0.25) * S;
        g.beginPath();
        g.moveTo(bx - wB, by);
        g.lineTo(bx - wT, topY);
        g.lineTo(bx + wT, topY);
        g.lineTo(bx + wB, by);
        g.closePath();
        g.fill();
      }
      // disc glow ellipse
      g.save();
      g.translate(bx, by);
      g.scale(1, Math.max(0.12, Math.abs(Math.sin(P.tilt + pitchOff)) + 0.12));
      const rg = g.createRadialGradient(0, 0, 0, 0, 0, S * 0.8);
      rg.addColorStop(0, rgba(p.accent, 0.35 * flick));
      rg.addColorStop(0.6, rgba(p.accent, 0.08));
      rg.addColorStop(1, rgba(p.accent, 0));
      g.fillStyle = rg;
      g.beginPath();
      g.arc(0, 0, S * 0.8, 0, TAU);
      g.fill();
      g.restore();
    }
    const rings = [0.3, 0.5, 0.7, 0.78];
    for (let ri = 0; ri < rings.length; ri++) {
      const rr = rings[ri],
        segs = 72;
      g.beginPath();
      for (let s = 0; s <= segs; s++) {
        const an = (s / segs) * TAU;
        proj(Math.cos(an) * rr, y0, Math.sin(an) * rr, tmp);
        if (s === 0) g.moveTo(tmp[0], tmp[1]);
        else g.lineTo(tmp[0], tmp[1]);
      }
      g.strokeStyle = rgba(ri === 3 ? p.accent : p.line, [0.5, 0.4, 0.6, 0.75][ri] * flick);
      g.lineWidth = ri === 3 ? 1.6 : 1;
      g.stroke();
    }
    // rotating tick marks + segment arcs on the outer ring
    g.beginPath();
    const rot = tt * 0.00025;
    for (let k = 0; k < 60; k++) {
      const a = rot + (k * TAU) / 60;
      const r1 = 0.7,
        r2 = k % 5 === 0 ? 0.62 : 0.67;
      proj(Math.cos(a) * r1, y0, Math.sin(a) * r1, tmp);
      g.moveTo(tmp[0], tmp[1]);
      proj(Math.cos(a) * r2, y0, Math.sin(a) * r2, tmp);
      g.lineTo(tmp[0], tmp[1]);
    }
    g.strokeStyle = rgba(p.line, 0.7 * flick);
    g.lineWidth = 1;
    g.stroke();
    g.beginPath();
    for (let q = 0; q < 3; q++) {
      const b0 = -rot * 1.6 + (q * TAU) / 3;
      for (let s = 0; s <= 16; s++) {
        const an2 = b0 + (s / 16) * 1.1;
        proj(Math.cos(an2) * 0.4, y0, Math.sin(an2) * 0.4, tmp);
        if (s === 0) g.moveTo(tmp[0], tmp[1]);
        else g.lineTo(tmp[0], tmp[1]);
      }
    }
    g.strokeStyle = rgba(p.accent, 0.75 * flick);
    g.lineWidth = 2.2;
    g.stroke();
    g.globalCompositeOperation = "source-over";
  }

  function drawMotes(t: number, flick: number) {
    const p = colors,
      motes = geo.motes;
    g.globalCompositeOperation = "lighter";
    g.fillStyle = p.accent;
    for (const m of motes) {
      const u = (m.ph + t * 0.0001 * m.sp * 10) % 1;
      const y = -1.0 + u * 1.7,
        rr = m.r * 0.85 * (1 - 0.15 * u);
      proj(Math.cos(m.a + u * 0.6) * rr, y, Math.sin(m.a + u * 0.6) * rr, tmp);
      g.globalAlpha = clamp(Math.sin(u * Math.PI) * 0.7 * flick, 0, 1);
      const s = 1.6 * tmp[3];
      g.fillRect(tmp[0] - s / 2, tmp[1] - s / 2, s, s);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
  }

  const still = () => {
    if (!view.motion) render(0, false);
  };

  /* ---------- interaction: drag to rotate (pointer only; no keys, no tab stop) ---------- */
  const cursor = () => (cvs.style.cursor = drag?.moved ? "grabbing" : hovIdx >= 0 ? "pointer" : "");
  const at = (e: PointerEvent) => {
    const b = cvs.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  };
  const hit = (x: number, y: number, touch = false) => pickNode(geo.anchors, x, y, (touch ? 13 : 9) * P.anchor);

  function onDown(e: PointerEvent) {
    if (e.button !== 0 || !e.isPrimary) return;
    const touch = e.pointerType !== "mouse";
    drag = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId, moved: false, slop: touch ? SLOP.touch : SLOP.mouse, touch };
    yawVel = 0;
    try {
      cvs.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  }
  function onMove(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return;
    const now = performance.now(),
      dt = Math.max(8, now - drag.t);
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < drag.slop) return;
      drag.moved = true;
      // Turning by hand: the card goes back to following its node.
      turn = null;
      faced = false;
      cursor();
    } else {
      const dYaw = dx * 0.008;
      yaw += dYaw;
      yawVel = yawVel * 0.5 + (dYaw / dt) * 1000 * 0.5;
      pitchOff = clamp(pitchOff + dy * 0.004, -0.6, 0.6);
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.t = now;
    still();
  }
  function onUp(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return;
    try {
      cvs.releasePointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
    if (performance.now() - drag.t > 100) yawVel = 0; // released while still: no fling
    const { moved, touch } = drag;
    drag = null;
    cursor();
    if (moved || e.type === "pointercancel") return;
    const { x, y } = at(e);
    events.onPick(hit(x, y, touch));
  }
  cvs.addEventListener("pointerdown", onDown);
  cvs.addEventListener("pointermove", onMove);
  cvs.addEventListener("pointerup", onUp);
  cvs.addEventListener("pointercancel", onUp);

  function sizeTo(w: number, h: number) {
    W = Math.max(1, w);
    H = Math.max(1, h);
    DPR = Math.min(2, window.devicePixelRatio || 1);
    cvs.width = Math.round(W * DPR);
    cvs.height = Math.round(H * DPR);
    layout();
    paintBg();
  }

  const r0 = host.getBoundingClientRect();
  sizeTo(r0.width || host.clientWidth || 640, r0.height || host.clientHeight || 400);
  build();
  applyPalette();
  relight();
  still();

  return {
    setData(d) {
      const rebuild = d.lessons !== data.lessons;
      data = d;
      if (rebuild) build();
      else retarget(false);
      relight();
      still();
    },
    setView(v) {
      const wasMotion = view.motion;
      const recolor = v.palette && v.palette !== view.palette;
      const relit = "highlight" in v && v.highlight !== view.highlight;
      view = { ...view, ...v };
      if (recolor) applyPalette();
      if (relit) retarget(view.motion);
      if (wasMotion && !view.motion) {
        turn = null;
        if (selIdx >= 0) face();
        else {
          yaw = STILL_YAW;
          pitchOff = 0;
        }
      }
      still();
    },
    frame(t, dt) {
      dt = Math.min(dt || 16, 64);
      if (lock < 1) lock = Math.min(1, lock + dt / LOCK);
      if (turn) {
        turn.e = Math.min(1, turn.e + dt / TURN);
        const e = ease(turn.e);
        yaw = turn.yaw0 + (turn.yaw1 - turn.yaw0) * e;
        pitchOff = turn.pitch0 + (turn.pitch1 - turn.pitch0) * e;
        if (turn.e === 1) turn = null;
      } else if (!drag) {
        // A selected or hovered node stays put; otherwise the brain drifts back to its spin.
        const held = selIdx >= 0 || hovIdx >= 0;
        yawVel += ((held ? 0 : autoSpeed) - yawVel) * (1 - Math.exp(-dt / (selIdx >= 0 ? 200 : held ? 60 : 900)));
        yaw += (yawVel * dt) / 1000;
        if (!held) pitchOff *= Math.exp(-dt / 2500);
      }
      render(t, true);
    },
    resize(w, h) {
      sizeTo(w, h);
      still();
    },
    hit,
    hover(key) {
      if (key === hovKey) return;
      hovKey = key;
      findMarked();
      cursor();
      still();
    },
    select(key, turnToFace = false) {
      if (key === null) unlock();
      else {
        if (key !== selKey) lock = 0;
        selKey = key;
        findMarked();
        if (selIdx < 0) unlock();
        else if (turnToFace) face();
        else {
          turn = null;
          faced = false;
          yawVel = 0;
        }
      }
      still();
    },
    setCard(box) {
      card = box;
      settle();
      if (view.motion) cardRect();
      still();
    },
    nodes: () => geo.anchors.map((a) => ({ key: a.key, x: a.sx, y: a.sy, front: a.f >= FACING })),
    destroy() {
      cvs.removeEventListener("pointerdown", onDown);
      cvs.removeEventListener("pointermove", onMove);
      cvs.removeEventListener("pointerup", onUp);
      cvs.removeEventListener("pointercancel", onUp);
      cvs.remove();
    },
  };
}
