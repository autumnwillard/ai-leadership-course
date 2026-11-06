/* Holo brain: a rotating 3D point-cloud brain hologram above a projector disc.
   Canvas2D with a hand-rolled 3D pipeline: parametric cortex/cerebellum/stem,
   rotation matrices, perspective, facing/depth-based alpha, batched draws. */
(function () {
  "use strict";

  var TAU = Math.PI * 2;
  var MONO = '"Kode Mono", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace';
  var LEVELS = 12;          // alpha quantisation for batching
  var GROUPS = 3;           // 0 neutral, 1 lit, 2 scan
  var CAM = 4.2;            // camera distance (world units)
  var CX = 0.335, CY = 0.08; // hemisphere centre offset

  /* ---------- small math ---------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(e0, e1, x) { var t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
  function norm3(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function gauss(r) { var u = r() || 1e-9, v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); }

  function makeNoise(seed) {
    var r = mulberry32((seed ^ 0x9e3779b9) >>> 0), p = new Uint16Array(512), val = new Float32Array(256), i;
    for (i = 0; i < 256; i++) { p[i] = i; val[i] = r(); }
    for (i = 255; i > 0; i--) { var j = (r() * (i + 1)) | 0, t = p[i]; p[i] = p[j]; p[j] = t; }
    for (i = 0; i < 256; i++) p[i + 256] = p[i];
    function h(x, y, z) { return val[p[p[p[x & 255] + (y & 255)] + (z & 255)]]; }
    return function (x, y, z) {
      var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
      var xf = x - xi, yf = y - yi, zf = z - zi;
      var u = xf * xf * (3 - 2 * xf), w = yf * yf * (3 - 2 * yf), q = zf * zf * (3 - 2 * zf);
      var a = h(xi, yi, zi), b = h(xi + 1, yi, zi), c = h(xi, yi + 1, zi), d = h(xi + 1, yi + 1, zi);
      var e = h(xi, yi, zi + 1), f = h(xi + 1, yi, zi + 1), g = h(xi, yi + 1, zi + 1), k = h(xi + 1, yi + 1, zi + 1);
      var x1 = a + (b - a) * u, x2 = c + (d - c) * u, x3 = e + (f - e) * u, x4 = g + (k - g) * u;
      var y1 = x1 + (x2 - x1) * w, y2 = x3 + (x4 - x3) * w;
      return y1 + (y2 - y1) * q;
    };
  }

  function hexRgb(hex) {
    var h = String(hex || "#888").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h.slice(0, 6), 16) || 0;
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgba(hex, a) { var c = hexRgb(hex); return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + clamp(a, 0, 1).toFixed(3) + ")"; }

  /* ---------- anatomy: directions are hemisphere-local (x = lateral, y = up, z = front) ---------- */
  // Anchor groups: left cortex, right cortex, cerebellum. Course order runs L -> R -> CB.
  var REPEL = 1.3, ITER2 = 30; // repulsion radius as a multiple of the Lloyd spacing
  var GROUPS_PART = [{ part: "cx", h: -1 }, { part: "cx", h: 1 }, { part: "cb", h: 0 }];

  /* Builds the brain geometry functions for one noise seed + gyri depth. */
  function makeAnatomy(seed, gyri) {
    var noise = makeNoise(seed);
    function ridge(x, y, z) {
      var f = 6.2;
      var n1 = noise(x * f + 3.1, y * f, z * f);
      var n2 = noise(x * f * 2.05 + 11.7, y * f * 2.05 + 5.3, z * f * 2.05);
      var g = 0.78 * (1 - Math.abs(2 * n1 - 1)) + 0.22 * (1 - Math.abs(2 * n2 - 1));
      return smooth(0.45, 0.95, g); // 0..1, ridge crests near 1
    }
    // Lateral (Sylvian) fissure: distance in direction space on the lateral face.
    function sylvian(dx, dy, dz) {
      var ax = 0.50, ay = -0.30, bx = -0.30, by = 0.22; // (dz, dy) from temporal pole back and up
      var vx = bx - ax, vy = by - ay, wx = dz - ax, wy = dy - ay;
      var t = clamp((wx * vx + wy * vy) / (vx * vx + vy * vy), 0, 1);
      var ex = wx - vx * t, ey = wy - vy * t, d = Math.sqrt(ex * ex + ey * ey);
      return (1 - smooth(0.0, 0.075, d)) * smooth(0.25, 0.55, dx);
    }
    // out: [x,y,z,nx,ny,nz,bright,groove]
    function cortex(h, dx, dy, dz, out) {
      var x, y, z, lat = dx;
      x = lat > 0 ? lat * 0.40 : -Math.pow(-lat, 0.42) * 0.305;
      y = dy > 0 ? dy * 0.56 : dy * 0.25;
      z = dz > 0 ? dz * 0.80 : dz * 0.87;
      var fz = Math.max(0, dz), bz = Math.max(0, -dz);
      x *= 1 - 0.22 * fz * fz * fz - 0.18 * bz * bz * bz;
      if (dy > 0) y *= 1 - 0.10 * fz * fz;
      var tl = Math.exp(-((dz - 0.05) * (dz - 0.05)) / 0.11) * smooth(-0.2, 0.55, lat) * smooth(0.0, 0.6, -dy);
      y -= 0.20 * tl; x += 0.03 * tl;
      if (dy < 0 && dz < -0.25) y *= 1 - 0.55 * smooth(0.25, 0.95, bz);
      if (dy > 0) y *= 1 + 0.06 * smooth(-0.6, 0.0, dz) - 0.06 * smooth(0.2, 0.9, dz);
      var wx = h * (CX + x), wy = CY + y, wz = z;
      var rx = wx - h * CX, ry = wy - CY, rz = wz, rl = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1;
      rx /= rl; ry /= rl; rz /= rl;
      var g = ridge(wx, wy, wz), gr = sylvian(dx, dy, dz);
      var disp = gyri * 0.055 * (g - 0.45) - 0.055 * gr;
      if (lat < -0.35) disp *= 0.4; // medial wall stays flat (the fissure)
      out[0] = wx + rx * disp; out[1] = wy + ry * disp; out[2] = wz + rz * disp;
      out[3] = rx; out[4] = ry; out[5] = rz;
      out[6] = (1 - gyri) * 0.75 + gyri * (0.35 + 0.65 * g);
      out[7] = gr;
    }
    function cerebellum(dx, dy, dz, out) {
      var notch = 1 - 0.10 * Math.exp(-(dx * dx) / 0.015);
      var x = dx * 0.42 * notch, y = dy * (dy > 0 ? 0.17 : 0.21), z = dz * 0.27 * notch;
      var wx = x, wy = -0.27 + y, wz = -0.50 + z;
      var ang = Math.atan2(dy, -dz);
      var f = 0.5 + 0.5 * Math.cos(ang * 22 + dx * 2.0);
      var g = f * f;
      var rl = Math.hypot(x, y, z) || 1;
      var disp = 0.014 * (g - 0.5) * (0.4 + gyri);
      out[0] = wx + x / rl * disp; out[1] = wy + y / rl * disp; out[2] = wz + z / rl * disp;
      out[3] = x / rl; out[4] = y / rl; out[5] = z / rl;
      out[6] = 0.3 + 0.7 * g; out[7] = 0;
    }
    function stem(t, ang, out) {
      var r = 0.075 + 0.055 * Math.exp(-((t - 0.20) * (t - 0.20)) / 0.012) - 0.012 * t;
      var cx = 0, cy = -0.22 - 0.62 * t, cz = -0.27 + 0.09 * t;
      var c = Math.cos(ang), s = Math.sin(ang);
      out[0] = cx + r * c; out[1] = cy; out[2] = cz + r * s;
      out[3] = c; out[4] = 0; out[5] = s;
      var f = 0.5 + 0.5 * Math.cos(ang * 9);
      out[6] = 0.35 + 0.55 * f * (1 - 0.5 * t); out[7] = 0;
    }
    function surface(part, h, d, out) {
      if (part === "cb") cerebellum(d[0], d[1], d[2], out);
      else cortex(h, d[0], d[1], d[2], out);
    }
    return { cortex: cortex, cerebellum: cerebellum, stem: stem, surface: surface, sylvian: sylvian };
  }

  /* ---------- even anchor slots ----------
     1. Sample candidate directions on the visible surface of each hemisphere (no medial wall,
        no underside) and the back of the cerebellum, on the smooth (gyri-free) shell.
     2. Weight each candidate by its surface-area Jacobian, so density is even in WORLD space.
     3. Farthest-point seeding + weighted Lloyd relaxation (centroids snapped to candidates)
        gives K slots with near-uniform world spacing; parts get slots in proportion to area.
     4. Per part, order slots as a short open path (nearest neighbour + 2-opt), so lessons
        assigned in course order land next to each other. */
  function placeSlots(seed, K) {
    var A0 = makeAnatomy(seed, 0), r = mulberry32((seed * 31 + 5) >>> 0);
    var o = new Float64Array(8), o1 = new Float64Array(8), o2 = new Float64Array(8), e = 0.03;
    var cx = [], cy = [], cz = [], cw = [], cd = [], cg = [];
    function add(gi, d) {
      var gp = GROUPS_PART[gi];
      A0.surface(gp.part, gp.h, d, o);
      if (gp.part === "cx") {
        // keep cortex points out of the cerebellum
        var ex = o[0] / 0.47, ey = (o[1] + 0.27) / 0.24, ez = (o[2] + 0.5) / 0.32;
        if (ex * ex + ey * ey + ez * ez < 1) return;
      }
      var ref = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      var t1 = norm3(cross(d, ref)), t2 = cross(d, t1);
      A0.surface(gp.part, gp.h, norm3([d[0] + t1[0] * e, d[1] + t1[1] * e, d[2] + t1[2] * e]), o1);
      A0.surface(gp.part, gp.h, norm3([d[0] + t2[0] * e, d[1] + t2[1] * e, d[2] + t2[2] * e]), o2);
      var c = cross([o1[0] - o[0], o1[1] - o[1], o1[2] - o[2]], [o2[0] - o[0], o2[1] - o[1], o2[2] - o[2]]);
      cx.push(o[0]); cy.push(o[1]); cz.push(o[2]); cw.push(Math.hypot(c[0], c[1], c[2])); cd.push(d); cg.push(gi);
    }
    var nC = 1500, nB = 700, k, d;
    for (var hi = 0; hi < 2; hi++) {
      for (k = 0; k < nC; k++) {
        d = norm3([gauss(r), gauss(r), gauss(r)]);
        if (d[0] < -0.22) continue;                        // medial wall / fissure
        if (d[1] < -0.62 || (d[1] < -0.3 && d[0] < 0.25)) continue; // underside
        add(hi, d);
      }
    }
    for (k = 0; k < nB; k++) {
      d = norm3([gauss(r), gauss(r), gauss(r)]);
      if (d[2] > -0.15 || d[1] > 0.35 || d[1] < -0.8) continue; // only the exposed back of the cerebellum
      add(2, d);
    }
    var M = cx.length, i, j, c2;
    var asg = new Int16Array(M), best = new Float64Array(M);
    // farthest-point seeding (deterministic start: frontmost left-cortex candidate)
    var ctr = [], s0 = 0;
    for (i = 0; i < M; i++) if (cg[i] === 0 && cz[i] > cz[s0]) s0 = i;
    ctr.push(s0);
    for (i = 0; i < M; i++) best[i] = 1e9;
    while (ctr.length < K) {
      var last = ctr[ctr.length - 1], far = 0, fd = -1;
      for (i = 0; i < M; i++) {
        var dx = cx[i] - cx[last], dy = cy[i] - cy[last], dz = cz[i] - cz[last], dd = dx * dx + dy * dy + dz * dz;
        if (dd < best[i]) best[i] = dd;
        if (best[i] > fd) { fd = best[i]; far = i; }
      }
      ctr.push(far);
    }
    // weighted Lloyd relaxation over the candidate set
    var sx = new Float64Array(K), sy = new Float64Array(K), sz = new Float64Array(K), sw = new Float64Array(K);
    for (var it = 0; it < 18; it++) {
      sx.fill(0); sy.fill(0); sz.fill(0); sw.fill(0);
      for (i = 0; i < M; i++) {
        var bj = 0, bd = 1e9;
        for (j = 0; j < K; j++) {
          c2 = ctr[j];
          var ax = cx[i] - cx[c2], ay = cy[i] - cy[c2], az = cz[i] - cz[c2], ad = ax * ax + ay * ay + az * az;
          if (ad < bd) { bd = ad; bj = j; }
        }
        asg[i] = bj; best[i] = bd;
        var w = cw[i];
        sx[bj] += cx[i] * w; sy[bj] += cy[i] * w; sz[bj] += cz[i] * w; sw[bj] += w;
      }
      var moved = false;
      for (j = 0; j < K; j++) {
        if (!sw[j]) continue;
        var mx = sx[j] / sw[j], my = sy[j] / sw[j], mz = sz[j] / sw[j], snap = ctr[j], sd = 1e9;
        for (i = 0; i < M; i++) {
          if (asg[i] !== j) continue;
          var qx = cx[i] - mx, qy = cy[i] - my, qz = cz[i] - mz, qd = qx * qx + qy * qy + qz * qz;
          if (qd < sd) { sd = qd; snap = i; }
        }
        if (snap !== ctr[j]) { ctr[j] = snap; moved = true; }
      }
      if (!moved) break;
    }
    // repulsion polish: push slots apart in world space, then snap back to a candidate of the
    // same part (so a slot never hops the fissure). Evens out what the snapped Lloyd leaves.
    var byGc = [[], [], []];
    for (i = 0; i < M; i++) byGc[cg[i]].push(i);
    function medianNN() {
      var arr = [];
      for (var a = 0; a < K; a++) {
        var m2 = 1e9;
        for (var b2 = 0; b2 < K; b2++) {
          if (b2 === a) continue;
          var vx = cx[ctr[a]] - cx[ctr[b2]], vy = cy[ctr[a]] - cy[ctr[b2]], vz = cz[ctr[a]] - cz[ctr[b2]];
          m2 = Math.min(m2, vx * vx + vy * vy + vz * vz);
        }
        arr.push(Math.sqrt(m2));
      }
      arr.sort(function (u, v) { return u - v; });
      return arr[arr.length >> 1] || 0.25;
    }
    var R0 = REPEL * medianNN();
    var px2 = new Float64Array(K), py2 = new Float64Array(K), pz2 = new Float64Array(K);
    for (it = 0; it < ITER2; it++) {
      for (j = 0; j < K; j++) { c2 = ctr[j]; px2[j] = cx[c2]; py2[j] = cy[c2]; pz2[j] = cz[c2]; }
      for (j = 0; j < K; j++) {
        var fx = 0, fy = 0, fz = 0;
        for (k = 0; k < K; k++) {
          if (k === j) continue;
          var rx = px2[j] - px2[k], ry = py2[j] - py2[k], rz = pz2[j] - pz2[k], rl = Math.sqrt(rx * rx + ry * ry + rz * rz) || 1e-6;
          if (rl >= R0) continue;
          var push = (R0 - rl) / rl;
          fx += rx * push; fy += ry * push; fz += rz * push;
        }
        var tx = px2[j] + 0.35 * fx, ty = py2[j] + 0.35 * fy, tz = pz2[j] + 0.35 * fz;
        var list = byGc[cg[ctr[j]]], sn = ctr[j], snd = 1e9;
        for (var li = 0; li < list.length; li++) {
          var ci = list[li], ux = cx[ci] - tx, uy = cy[ci] - ty, uz = cz[ci] - tz, ud = ux * ux + uy * uy + uz * uz;
          if (ud < snd) { snd = ud; sn = ci; }
        }
        ctr[j] = sn;
      }
    }
    // nearest-neighbour spacing (median), for arc limits and the lit radius
    var spacing = medianNN();

    // order slots per part as a short open path, then concatenate L -> R -> CB
    function dist(a, b) { return Math.hypot(cx[a] - cx[b], cy[a] - cy[b], cz[a] - cz[b]); }
    function path(ids, sx0, sy0, sz0) {
      if (!ids.length) return [];
      var st = 0, sd2 = 1e9;
      ids.forEach(function (id, q) { var v = Math.hypot(cx[id] - sx0, cy[id] - sy0, cz[id] - sz0); if (v < sd2) { sd2 = v; st = q; } });
      var left = ids.slice(), out = [left.splice(st, 1)[0]];
      while (left.length) {
        var cur = out[out.length - 1], bq = 0, bv = 1e9;
        for (var q = 0; q < left.length; q++) { var v2 = dist(cur, left[q]); if (v2 < bv) { bv = v2; bq = q; } }
        out.push(left.splice(bq, 1)[0]);
      }
      var n = out.length, improved = true, pass = 0;
      while (improved && pass++ < 60) {
        improved = false;
        for (var a = 0; a < n - 2; a++) {
          for (var b = a + 2; b < n; b++) {
            var before = dist(out[a], out[a + 1]) + (b + 1 < n ? dist(out[b], out[b + 1]) : 0);
            var after = dist(out[a], out[b]) + (b + 1 < n ? dist(out[a + 1], out[b + 1]) : 0);
            if (after < before - 1e-9) {
              for (var lo = a + 1, hi2 = b; lo < hi2; lo++, hi2--) { var tmp = out[lo]; out[lo] = out[hi2]; out[hi2] = tmp; }
              improved = true;
            }
          }
        }
      }
      return out;
    }
    var byG = [[], [], []];
    ctr.forEach(function (id) { byG[cg[id]].push(id); });
    var pL = path(byG[0], -0.4, 0.3, 0.9);                 // start at the left frontal pole
    var e0 = pL.length ? pL[pL.length - 1] : -1;
    var pR = path(byG[1], e0 >= 0 ? -cx[e0] : 0.4, e0 >= 0 ? cy[e0] : 0.3, e0 >= 0 ? cz[e0] : 0.9); // mirror of where L ended
    var e1 = pR.length ? pR[pR.length - 1] : -1;
    var pB = path(byG[2], e1 >= 0 ? cx[e1] : 0, e1 >= 0 ? cy[e1] : -0.3, e1 >= 0 ? cz[e1] : -0.6);
    var slots = pL.concat(pR, pB).map(function (id) {
      var gp = GROUPS_PART[cg[id]];
      return { d: cd[id], part: gp.part, h: gp.h, g: cg[id] };
    });
    return { slots: slots, spacing: spacing };
  }

  /* ---------- registration ---------- */
  BrainLab.register({
    id: "holo",
    name: "Holo brain",
    blurb: "A rotating point-cloud brain hologram over a projector disc: lessons are anchors spread evenly over the cortex in course order, and your current lesson flares with a callout.",
    inspiredBy: "ref5, ref1",
    tech: "canvas2d",
    appCost: "high",
    controls: [
      { id: "points", label: "Point count", type: "range", min: 1000, max: 6000, step: 250, default: 4500 },
      { id: "spin", label: "Auto-rotate speed", type: "range", min: 0, max: 1, step: 0.01, default: 0.3 },
      { id: "tilt", label: "Tilt", type: "range", min: -0.4, max: 0.8, step: 0.01, default: 0.2 },
      { id: "gyri", label: "Surface noise (gyri)", type: "range", min: 0, max: 1, step: 0.01, default: 0.7 },
      { id: "anchor", label: "Anchor size", type: "range", min: 0.5, max: 3, step: 0.05, default: 1.75 },
      { id: "scanlines", label: "Scanlines + scan sweep", type: "toggle", default: true },
      { id: "flicker", label: "Holographic flicker", type: "toggle", default: true },
      { id: "disc", label: "Projector disc", type: "toggle", default: true },
      { id: "hud", label: "HUD arcs", type: "toggle", default: true },
    ],
    presets: [
      { name: "Hologram", values: { points: 4500, spin: 0.3, tilt: 0.2, gyri: 0.7, anchor: 1.75, scanlines: true, flicker: true, disc: true, hud: true } },
      { name: "Specimen", values: { points: 5500, spin: 0.15, tilt: 0.3, gyri: 0.9, anchor: 1.6, scanlines: false, flicker: false, disc: true, hud: false } },
      { name: "Atlas", values: { points: 3500, spin: 0.12, tilt: 0.42, gyri: 0.55, anchor: 2.35, scanlines: false, flicker: false, disc: false, hud: true } },
    ],

    mount: function (host, ctx0) {
      var cvs = document.createElement("canvas");
      cvs.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y;cursor:grab";
      host.appendChild(cvs);
      var g = cvs.getContext("2d");
      var bgCvs = document.createElement("canvas"), bgG = bgCvs.getContext("2d");
      var scanPat = null;

      var ctx = ctx0, P = {};
      var W = 1, H = 1, DPR = 1, S = 100, OX = 0, OY = 0;
      var geoKey = "", N = 0;
      var X, Y, Z, NX, NY, NZ, B, BLK, LIT, NEAR, NEARD, SX, SY, SZ, KEY, ORD, CNT;
      var anchors = [], arcs = new Float32Array(0), arcMeta = [], motes = [], spacing = 0.25;
      var nowIdx = -1, doneCount = 0, total = 0;
      var STILL_YAW = 0.8;
      var yaw = STILL_YAW, yawVel = 0, pitchOff = 0, autoSpeed = 0;
      var drag = null, lastT = 0, glitchUntil = 0, nextGlitch = 2500, glitchY = 0, glitchH = 0, glitchDX = 0;
      var colors = {};
      var halo = {};

      /* ---------- geometry ---------- */
      function build() {
        var seed = ctx.seed | 0, gy = +P.gyri;
        var inten = ctx.intensity == null ? 1 : ctx.intensity;
        var target = Math.round(clamp(+P.points || 3750, 500, 8000) * (0.45 + 0.55 * inten));
        var A = makeAnatomy(seed, gy), rnd = mulberry32(seed * 7919 + 17);

        N = target;
        X = new Float32Array(N); Y = new Float32Array(N); Z = new Float32Array(N);
        NX = new Float32Array(N); NY = new Float32Array(N); NZ = new Float32Array(N);
        B = new Float32Array(N); BLK = new Int16Array(N); LIT = new Uint8Array(N);
        NEAR = new Int16Array(N); NEARD = new Float32Array(N);
        SX = new Float32Array(N); SY = new Float32Array(N); SZ = new Float32Array(N);
        KEY = new Uint8Array(N); ORD = new Uint32Array(N); CNT = new Uint32Array(GROUPS * LEVELS + 1);

        var o = new Float64Array(8), i = 0, tries = 0;
        var nCx = Math.round(N * 0.80), nCb = Math.round(N * 0.13);
        function put(blk) {
          X[i] = o[0]; Y[i] = o[1]; Z[i] = o[2]; NX[i] = o[3]; NY[i] = o[4]; NZ[i] = o[5];
          B[i] = o[6]; BLK[i] = blk;
          i++;
        }
        // cortex: rejection-sample toward gyral crests, leave the Sylvian fissure open
        while (i < nCx && tries < nCx * 12) {
          tries++;
          var h = rnd() < 0.5 ? -1 : 1;
          var d = norm3([gauss(rnd), gauss(rnd), gauss(rnd)]);
          A.cortex(h, d[0], d[1], d[2], o);
          var keep = (1 - gy) + gy * (0.06 + 0.94 * (o[6] - 0.35) / 0.65);
          keep *= 1 - 0.9 * o[7];
          if (rnd() > keep) continue;
          put(0);
        }
        var cbEnd = i + nCb;
        while (i < cbEnd && i < N) {
          var dc = norm3([gauss(rnd), gauss(rnd), gauss(rnd)]);
          A.cerebellum(dc[0], dc[1], dc[2], o);
          if (rnd() > 0.35 + 0.65 * o[6]) continue;
          put(0);
        }
        var nSurf = i;
        while (i < N) {
          A.stem(Math.pow(rnd(), 0.8), rnd() * TAU, o);
          put(-1);
        }

        /* anchors: even slots over the whole brain, assigned in course order along a short path */
        anchors = []; arcMeta = [];
        var lessons = ctx.lessons, pl = placeSlots(seed, lessons.length), slots = pl.slots;
        spacing = pl.spacing;
        var lift = 0.028;
        lessons.forEach(function (L, k) {
          var sl = slots[k] || slots[slots.length - 1];
          A.surface(sl.part, sl.h, sl.d, o);
          anchors.push({
            key: L.key, code: L.code, title: L.title, lab: !!L.lab, block: L.blockIndex, module: L.module,
            x: o[0] + o[3] * lift, y: o[1] + o[4] * lift, z: o[2] + o[5] * lift,
            nx: o[3], ny: o[4], nz: o[5], d: sl.d, part: sl.part, h: sl.h, g: sl.g,
            done: false, due: false, now: false, sx: 0, sy: 0, sz: 0, f: 0, p: 1,
          });
        });
        // module arcs: consecutive lessons of one module, on the same hemisphere/part, never long jumps
        var arcPts = [], maxArc = spacing * 2.4;
        for (var k = 1; k < anchors.length; k++) {
          var pa = anchors[k - 1], an = anchors[k];
          if (pa.module !== an.module || pa.g !== an.g) continue;
          if (Math.hypot(pa.x - an.x, pa.y - an.y, pa.z - an.z) > maxArc) continue;
          var K = 9, start = arcPts.length / 6;
          for (var s = 0; s <= K; s++) {
            var u = s / K, dl = norm3([pa.d[0] + (an.d[0] - pa.d[0]) * u, pa.d[1] + (an.d[1] - pa.d[1]) * u, pa.d[2] + (an.d[2] - pa.d[2]) * u]);
            A.surface(an.part, an.h, dl, o);
            var lf = 0.02 + 0.03 * Math.sin(Math.PI * u);
            arcPts.push(o[0] + o[3] * lf, o[1] + o[4] * lf, o[2] + o[5] * lf, o[3], o[4], o[5]);
          }
          arcMeta.push({ start: start, count: K + 1, done: false, block: an.block, ia: k - 1, ib: k });
        }
        arcs = new Float32Array(arcPts);
        arcSX = new Float32Array(arcs.length / 6); arcSY = new Float32Array(arcs.length / 6); arcF = new Float32Array(arcs.length / 6);

        // each surface point takes its nearest anchor (block for highlight, distance for lighting)
        for (i = 0; i < N; i++) {
          if (i >= nSurf || !anchors.length) { NEAR[i] = -1; NEARD[i] = 9; continue; }
          var bj = 0, bd = 1e9;
          for (var j = 0; j < anchors.length; j++) {
            var a = anchors[j], dx = X[i] - a.x, dy = Y[i] - a.y, dz = Z[i] - a.z, dd = dx * dx + dy * dy + dz * dz;
            if (dd < bd) { bd = dd; bj = j; }
          }
          NEAR[i] = bj; NEARD[i] = Math.sqrt(bd); BLK[i] = anchors[bj].block;
        }

        // motes rising from the projector
        motes = [];
        var mr = mulberry32(seed + 99);
        var nm = Math.round(26 + 40 * inten);
        for (var q = 0; q < nm; q++) motes.push({ a: mr() * TAU, r: 0.15 + 0.7 * Math.sqrt(mr()), ph: mr(), sp: 0.05 + 0.08 * mr() });
      }
      var arcSX = new Float32Array(0), arcSY = new Float32Array(0), arcF = new Float32Array(0);

      function relight() {
        nowIdx = -1; doneCount = 0; total = anchors.length;
        anchors.forEach(function (a, k) {
          a.done = ctx.progress.done.has(a.key); a.due = ctx.progress.due.has(a.key); a.now = ctx.progress.current === a.key;
          if (a.now) nowIdx = k;
          if (a.done) doneCount++;
        });
        arcMeta.forEach(function (m) { m.done = anchors[m.ia].done && anchors[m.ib].done; });
        var R = Math.min(0.17, spacing * 0.62);
        for (var i = 0; i < N; i++) {
          var n = NEAR[i];
          LIT[i] = n >= 0 && NEARD[i] < R && anchors[n].done ? 1 : 0;
        }
      }

      /* ---------- theme ---------- */
      function night() { return ctx.theme !== "day"; }
      function makeHalo(hex, size) {
        var c = document.createElement("canvas"); c.width = c.height = size;
        var x = c.getContext("2d"), gr = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
        gr.addColorStop(0, rgba(hex, 0.9)); gr.addColorStop(0.18, rgba(hex, 0.35)); gr.addColorStop(0.5, rgba(hex, 0.08)); gr.addColorStop(1, rgba(hex, 0));
        x.fillStyle = gr; x.fillRect(0, 0, size, size); return c;
      }
      function retheme() {
        var p = ctx.palette;
        colors = p;
        halo = { lit: makeHalo(p.lit, 64), now: makeHalo(p.now, 128), due: makeHalo(p.due, 64), accent: makeHalo(p.accent, 64) };
        paintBg();
      }
      function paintBg() {
        bgCvs.width = Math.max(1, Math.round(W * DPR)); bgCvs.height = Math.max(1, Math.round(H * DPR));
        bgG.setTransform(DPR, 0, 0, DPR, 0, 0);
        var p = ctx.palette;
        bgG.fillStyle = p.bg; bgG.fillRect(0, 0, W, H);
        var cy = OY + 0.1 * S;
        var gr = bgG.createRadialGradient(OX, cy, 0, OX, cy, Math.max(W, H) * 0.65);
        gr.addColorStop(0, rgba(p.bg2, night() ? 1 : 0.9)); gr.addColorStop(1, rgba(p.bg2, 0));
        bgG.fillStyle = gr; bgG.fillRect(0, 0, W, H);
        // faint reticle grid
        bgG.strokeStyle = rgba(p.line, night() ? 0.07 : 0.10); bgG.lineWidth = 1;
        var step = Math.max(24, Math.round(S * 0.16));
        bgG.beginPath();
        for (var x = OX % step; x < W; x += step) { bgG.moveTo(Math.round(x) + 0.5, 0); bgG.lineTo(Math.round(x) + 0.5, H); }
        for (var y = OY % step; y < H; y += step) { bgG.moveTo(0, Math.round(y) + 0.5); bgG.lineTo(W, Math.round(y) + 0.5); }
        bgG.stroke();
        var vg = bgG.createRadialGradient(OX, H / 2, Math.min(W, H) * 0.35, OX, H / 2, Math.max(W, H) * 0.8);
        vg.addColorStop(0, rgba(p.bg, 0)); vg.addColorStop(1, rgba(p.bg, night() ? 0.85 : 0.6));
        bgG.fillStyle = vg; bgG.fillRect(0, 0, W, H);
        // scanline pattern
        var pc = document.createElement("canvas"); pc.width = 4; pc.height = Math.max(2, Math.round(3 * DPR));
        var px = pc.getContext("2d");
        px.fillStyle = night() ? rgba(p.bg, 0.3) : rgba(p.fg, 0.03);
        px.fillRect(0, 0, 4, Math.max(1, Math.round(DPR)));
        scanPat = g.createPattern(pc, "repeat");
      }

      /* ---------- layout ---------- */
      function layout() {
        var disc = P.disc !== false;
        S = Math.min(W / 2.3, H / (disc ? 2.75 : 2.45));
        OX = W / 2;
        OY = H / 2 - (disc ? 0.2 : 0.02) * S;
      }

      /* ---------- render ---------- */
      function render(t, live) {
        var p = colors, nt = night(), glow = nt ? (ctx.glow == null ? 1 : ctx.glow) : 0;
        var hb = -1;
        if (ctx.highlightBlock != null) ctx.course.forEach(function (b, k) { if (b.id === ctx.highlightBlock) hb = k; });
        var pitch = (+P.tilt || 0) + pitchOff;
        var cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        var flick = 1;
        if (live && P.flicker) {
          flick = 0.93 + 0.05 * Math.sin(t * 0.013) * Math.sin(t * 0.0071) + 0.02 * Math.sin(t * 0.091);
          if (((t / 97) | 0) % 41 === 0) flick *= 0.72;
        }

        g.setTransform(DPR, 0, 0, DPR, 0, 0);
        g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
        g.drawImage(bgCvs, 0, 0, W, H);

        function proj(x, y, z, out) {
          var x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw;
          var y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
          var k = CAM / (CAM - z2);
          out[0] = OX + x1 * S * k; out[1] = OY - y2 * S * k; out[2] = z2; out[3] = k;
        }
        var tmp = [0, 0, 0, 0];

        // core glow behind the brain
        if (glow > 0) {
          g.globalCompositeOperation = "lighter";
          var cyB = OY + 0.05 * S;
          var gr = g.createRadialGradient(OX, cyB, 0, OX, cyB, S * 1.1);
          gr.addColorStop(0, rgba(p.accent, 0.10 * glow * flick)); gr.addColorStop(0.5, rgba(p.line, 0.05 * glow)); gr.addColorStop(1, rgba(p.line, 0));
          g.fillStyle = gr; g.fillRect(OX - S * 1.2, cyB - S * 1.2, S * 2.4, S * 2.4);
          g.globalCompositeOperation = "source-over";
        }

        if (P.hud) {
          // HUD strokes fade out toward the projector via vertical gradients
          var fadeY = null;
          if (P.disc) { proj(0, -1.02, 0, tmp); fadeY = tmp[1]; }
          drawHud(t, live, nt, flick, fadeY);
        }
        if (P.disc) drawDisc(t, live, nt, glow, flick, proj, tmp);

        /* --- surface points: project + counting sort into colour/alpha batches --- */
        var scanY = 99;
        if (live && P.scanlines) { var ph = (t * 0.00018) % 2; scanY = 0.62 - 1.6 * (ph < 1 ? ph : 2 - ph); }
        var base = clamp(1.9 * Math.sqrt(3750 / Math.max(N, 1)), 1.2, 2.8) * clamp(S / 280, 0.7, 1.4);
        CNT.fill(0);
        var gain = nt ? 1.4 : 1.15;
        var tw = live && P.flicker ? ((t / 60) | 0) : -1;
        for (var i = 0; i < N; i++) {
          var x = X[i], y = Y[i], z = Z[i];
          var x1 = x * cyw + z * syw, z1 = -x * syw + z * cyw;
          var y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
          var k = CAM / (CAM - z2);
          SX[i] = OX + x1 * S * k; SY[i] = OY - y2 * S * k;
          var nz1 = -NX[i] * syw + NZ[i] * cyw, fz = NY[i] * sp + nz1 * cp;
          var afz = fz < 0 ? -fz : fz, fres = 1 - afz; fres *= fres;
          var a = gain * B[i] * (0.18 + 0.62 * fres + 0.38 * smooth(-0.2, 0.9, fz)) * (fz < 0 ? 0.55 + 0.45 * (1 + fz) : 1);
          var grp = 0;
          if (LIT[i]) { grp = 1; a = Math.min(1, a * 1.3 + 0.12); }
          if (hb >= 0 && BLK[i] !== hb) { a *= 0.28; grp = 0; }
          else if (hb >= 0) a = Math.min(1, a * 1.25);
          var dy = y - scanY;
          if (dy < 0.03 && dy > -0.03) { grp = 2; a = Math.min(1, a + 0.45); }
          if (tw >= 0 && ((i * 2654435761 + tw * 40503) >>> 0) % 211 === 0) a = Math.min(1, a + 0.6);
          SZ[i] = base * k * (0.7 + 0.5 * B[i]);
          var lv = (a * LEVELS) | 0; if (lv >= LEVELS) lv = LEVELS - 1;
          var key = grp * LEVELS + lv;
          KEY[i] = key; CNT[key + 1]++;
        }
        for (var c = 1; c <= GROUPS * LEVELS; c++) CNT[c] += CNT[c - 1];
        for (i = 0; i < N; i++) ORD[CNT[KEY[i]]++] = i;
        // CNT[k] now holds end index of bucket k
        g.globalCompositeOperation = nt ? "lighter" : "source-over";
        var gcol = [p.line, p.lit, p.accent];
        var gmul = nt ? [0.95, 1, 1] : [1.25, 0.8, 1];
        var st = 0;
        for (var key2 = 0; key2 < GROUPS * LEVELS; key2++) {
          var en = CNT[key2];
          if (en > st) {
            var grp2 = (key2 / LEVELS) | 0, lv2 = key2 % LEVELS;
            g.fillStyle = gcol[grp2];
            g.globalAlpha = clamp(((lv2 + 0.6) / LEVELS) * gmul[grp2] * flick, 0, 1);
            for (var q = st; q < en; q++) {
              var id = ORD[q], s = SZ[id], hs = s * 0.5;
              g.fillRect(SX[id] - hs, SY[id] - hs, s, s);
            }
          }
          st = en;
        }
        g.globalAlpha = 1;

        /* --- module arcs --- */
        var nA = arcs.length / 6;
        for (i = 0; i < nA; i++) {
          var o6 = i * 6;
          proj(arcs[o6], arcs[o6 + 1], arcs[o6 + 2], tmp);
          arcSX[i] = tmp[0]; arcSY[i] = tmp[1];
          var anz = -arcs[o6 + 3] * syw + arcs[o6 + 5] * cyw;
          arcF[i] = smooth(-0.5, 0.6, arcs[o6 + 4] * sp + anz * cp);
        }
        g.lineCap = "round"; g.lineJoin = "round";
        for (var pass = 0; pass < 2; pass++) {
          for (var lvl = 0; lvl < 3; lvl++) {
            g.beginPath();
            var any = false;
            for (var m = 0; m < arcMeta.length; m++) {
              var md = arcMeta[m];
              if ((md.done ? 1 : 0) !== pass) continue;
              if (hb >= 0 && md.block !== hb && lvl !== 0) continue;
              var mid = md.start + (md.count >> 1);
              var fl = arcF[mid]; var bl = fl < 0.33 ? 0 : fl < 0.66 ? 1 : 2;
              if (hb >= 0 && md.block !== hb) bl = 0;
              if (bl !== lvl) continue;
              any = true;
              g.moveTo(arcSX[md.start], arcSY[md.start]);
              for (var e = 1; e < md.count; e++) g.lineTo(arcSX[md.start + e], arcSY[md.start + e]);
            }
            if (!any) continue;
            var la = [0.18, 0.5, 0.95][lvl];
            if (pass === 1) {
              if (nt && glow > 0) {
                g.globalCompositeOperation = "lighter";
                g.strokeStyle = rgba(p.lit, 0.16 * la * glow * flick); g.lineWidth = 5; g.stroke();
              }
              g.globalCompositeOperation = nt ? "lighter" : "source-over";
              g.strokeStyle = rgba(p.lit, la * 0.95 * flick); g.lineWidth = 1.6;
            } else {
              g.globalCompositeOperation = "source-over";
              g.strokeStyle = rgba(nt ? p.dim : p.line, la * (nt ? 0.5 : 0.7)); g.lineWidth = 1;
            }
            g.stroke();
          }
        }
        g.globalCompositeOperation = "source-over";

        /* --- anchors (depth sorted, 74 of them) --- */
        var asz = +P.anchor || 1.75, sc = clamp(S / 300, 0.75, 1.3);
        for (i = 0; i < anchors.length; i++) {
          var an = anchors[i];
          proj(an.x, an.y, an.z, tmp);
          an.sx = tmp[0]; an.sy = tmp[1]; an.sz = tmp[2]; an.p = tmp[3];
          var nz2 = -an.nx * syw + an.nz * cyw;
          an.f = smooth(-0.45, 0.55, an.ny * sp + nz2 * cp);
        }
        var order = anchors.slice().sort(function (a, b) { return a.sz - b.sz; });
        // halos first (additive)
        if (glow > 0) {
          g.globalCompositeOperation = "lighter";
          for (i = 0; i < order.length; i++) {
            var ah = order[i]; if (!ah.done && !ah.due) continue;
            if (hb >= 0 && ah.block !== hb) continue;
            var hr = (ah.due && !ah.done ? 13 : 16) * asz * sc * ah.p * (0.6 + 0.4 * glow);
            g.globalAlpha = clamp((0.25 + 0.75 * ah.f) * 0.75 * glow * flick, 0, 1);
            g.drawImage(ah.done ? halo.lit : halo.due, ah.sx - hr, ah.sy - hr, hr * 2, hr * 2);
          }
          g.globalAlpha = 1;
          g.globalCompositeOperation = "source-over";
        }
        for (i = 0; i < order.length; i++) {
          var A1 = order[i]; if (A1.now) continue;
          var al = 0.22 + 0.78 * A1.f;
          if (hb >= 0 && A1.block !== hb) al *= 0.3;
          var r = (A1.done ? 3.4 : 2.9) * asz * sc * A1.p;
          g.globalAlpha = al * flick;
          shape(A1.lab, A1.sx, A1.sy, A1.lab ? r * 1.35 : r);
          if (A1.done) {
            g.fillStyle = p.lit; g.fill();
            if (!nt) { g.strokeStyle = p.bg; g.lineWidth = 1; g.stroke(); }
          } else {
            g.fillStyle = p.bg; g.fill();
            g.strokeStyle = A1.lab ? p.lab : (nt ? p.dim : p.line); g.lineWidth = 1.2; g.stroke();
          }
          if (A1.due) {
            g.strokeStyle = p.due; g.lineWidth = 1.5;
            var rr = r + 3.5 * sc;
            g.beginPath();
            g.arc(A1.sx, A1.sy, rr, -2.4, -0.75); g.moveTo(A1.sx + rr * Math.cos(0.75), A1.sy + rr * Math.sin(0.75));
            g.arc(A1.sx, A1.sy, rr, 0.75, 2.4);
            g.stroke();
            g.fillStyle = p.due;
            g.fillRect(A1.sx + rr + 1.5, A1.sy - 1, 2.5, 2);
          }
        }
        g.globalAlpha = 1;

        if (nowIdx >= 0) drawNow(anchors[nowIdx], t, live, nt, glow, asz * sc, flick, hb);

        if (motes.length && P.disc && live) drawMotes(t, nt, proj, tmp, flick);

        /* --- post: scanlines + glitch slice --- */
        if (P.scanlines && scanPat) {
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.fillStyle = scanPat; g.fillRect(0, 0, cvs.width, cvs.height);
          g.setTransform(DPR, 0, 0, DPR, 0, 0);
        }
        if (live && P.flicker) {
          if (t > nextGlitch) {
            glitchUntil = t + 70 + Math.random() * 90;
            nextGlitch = t + 1800 + Math.random() * 3500;
            glitchY = OY - 0.6 * S + Math.random() * 1.2 * S; glitchH = 3 + Math.random() * 14; glitchDX = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 9);
          }
          if (t < glitchUntil) {
            g.setTransform(1, 0, 0, 1, 0, 0);
            var gy0 = Math.round(glitchY * DPR), gh = Math.round(glitchH * DPR);
            if (gy0 > 0 && gy0 + gh < cvs.height) {
              g.globalAlpha = 0.85;
              g.drawImage(cvs, 0, gy0, cvs.width, gh, Math.round(glitchDX * DPR), gy0, cvs.width, gh);
              g.globalAlpha = 1;
            }
            g.setTransform(DPR, 0, 0, DPR, 0, 0);
          }
        }
      }

      function shape(lab, x, y, r) {
        g.beginPath();
        if (lab) { g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); }
        else g.arc(x, y, r, 0, TAU);
      }

      function drawNow(a, t, live, nt, glow, sz, flick, hb) {
        var p = colors;
        var pulse = live ? (t % 1800) / 1800 : 0.35;
        var r = 4.2 * sz * a.p;
        var vis = 0.45 + 0.55 * a.f;
        // beam + label
        var topY = Math.max(16, OY - 0.9 * S);
        var bx = a.sx;
        if (glow > 0) {
          g.globalCompositeOperation = "lighter";
          var lg = g.createLinearGradient(0, a.sy, 0, topY);
          lg.addColorStop(0, rgba(p.now, 0.22 * glow * flick)); lg.addColorStop(1, rgba(p.now, 0));
          g.fillStyle = lg; g.fillRect(bx - 5, topY, 10, a.sy - topY);
          var hr = 34 * sz * a.p * (0.9 + 0.2 * Math.sin(pulse * TAU));
          g.globalAlpha = clamp(glow * 0.9 * vis * flick, 0, 1);
          g.drawImage(halo.now, a.sx - hr, a.sy - hr, hr * 2, hr * 2);
          g.globalAlpha = 1;
          g.globalCompositeOperation = "source-over";
        }
        g.strokeStyle = rgba(p.now, 0.85 * flick); g.lineWidth = 1;
        g.beginPath(); g.moveTo(bx + 0.5, a.sy - r - 3); g.lineTo(bx + 0.5, topY + 8); g.stroke();
        // label
        var small = W < 560;
        var code = a.code || "";
        var title = small ? "" : (a.title.length > 34 ? a.title.slice(0, 33) + "…" : a.title);
        g.font = "600 " + (small ? 11 : 13) + "px " + MONO;
        var cw = g.measureText(code).width;
        g.font = "400 " + 11 + "px " + MONO;
        var tw = title ? g.measureText(title).width + 10 : 0;
        var tag = small ? "" : "NOW";
        var lw = cw + tw + 22, lh = small ? 20 : 24;
        var right = bx + 10 + lw < W - 10;
        var lx = right ? bx + 8 : bx - 8 - lw;
        lx = clamp(lx, 8, W - 8 - lw);
        var ly = topY - lh / 2;
        g.beginPath(); g.moveTo(bx + 0.5, topY + 8); g.lineTo(bx + 0.5, topY); g.lineTo(right ? lx : lx + lw, topY); g.stroke();
        g.fillStyle = rgba(p.bg, nt ? 0.72 : 0.9);
        g.fillRect(lx, ly, lw, lh);
        g.strokeStyle = rgba(p.now, 0.9 * flick);
        // corner brackets
        var cl = 6; g.beginPath();
        g.moveTo(lx, ly + cl); g.lineTo(lx, ly); g.lineTo(lx + cl, ly);
        g.moveTo(lx + lw - cl, ly); g.lineTo(lx + lw, ly); g.lineTo(lx + lw, ly + cl);
        g.moveTo(lx + lw, ly + lh - cl); g.lineTo(lx + lw, ly + lh); g.lineTo(lx + lw - cl, ly + lh);
        g.moveTo(lx + cl, ly + lh); g.lineTo(lx, ly + lh); g.lineTo(lx, ly + lh - cl);
        g.stroke();
        g.textBaseline = "middle";
        g.fillStyle = p.now; g.font = "600 " + (small ? 11 : 13) + "px " + MONO;
        g.fillText(code, lx + 11, ly + lh / 2 + 0.5);
        if (title) { g.fillStyle = p.fg; g.font = "400 11px " + MONO; g.fillText(title, lx + 11 + cw + 10, ly + lh / 2 + 0.5); }
        if (tag) {
          g.fillStyle = rgba(p.now, 0.8); g.font = "500 9px " + MONO;
          g.fillText(tag + " ▸ LESSON", lx, ly - 9);
        }
        // anchor flare
        g.globalAlpha = vis;
        for (var k = 0; k < 2; k++) {
          var pp = (pulse + k * 0.5) % 1;
          g.strokeStyle = rgba(p.now, (1 - pp) * 0.8);
          g.lineWidth = 1.4;
          g.beginPath(); g.arc(a.sx, a.sy, r + 3 + pp * 18 * sz, 0, TAU); g.stroke();
        }
        // crosshair ticks
        var rot = live ? t * 0.0012 : 0.4, cr = r + 7;
        g.strokeStyle = p.now; g.lineWidth = 1.5; g.beginPath();
        for (k = 0; k < 4; k++) {
          var an = rot + k * Math.PI / 2;
          g.moveTo(a.sx + Math.cos(an) * cr, a.sy + Math.sin(an) * cr);
          g.lineTo(a.sx + Math.cos(an) * (cr + 5), a.sy + Math.sin(an) * (cr + 5));
        }
        g.stroke();
        shape(a.lab, a.sx, a.sy, a.lab ? r * 1.3 : r);
        g.fillStyle = p.now; g.fill();
        g.strokeStyle = p.bg; g.lineWidth = 1.2; g.stroke();
        g.globalAlpha = 1;
      }

      function drawHud(t, live, nt, flick, fadeY) {
        var p = colors, cx = OX, cy = OY - 0.05 * S;
        var R = Math.min(S * 1.08, W / 2 - 6, (cy - 4) / 1.12);
        var tt = live ? t : 9000;
        g.lineCap = "butt";
        var add = nt ? "lighter" : "source-over";
        g.globalCompositeOperation = add;
        function ink(col, alpha) {
          if (fadeY == null) return rgba(col, alpha);
          var lg = g.createLinearGradient(0, fadeY - 0.55 * S, 0, fadeY - 0.05 * S);
          lg.addColorStop(0, rgba(col, alpha)); lg.addColorStop(1, rgba(col, 0));
          return lg;
        }
        function arc(r, a0, len, col, alpha, lw) {
          g.strokeStyle = ink(col, alpha * flick); g.lineWidth = lw;
          g.beginPath(); g.arc(cx, cy, r, a0, a0 + len); g.stroke();
        }
        arc(R, tt * 0.00011 - 0.6, 1.5, p.accent, nt ? 0.55 : 0.6, 2);
        arc(R, tt * 0.00011 + 2.6, 0.5, p.accent, nt ? 0.35 : 0.45, 2);
        arc(R * 1.055, -tt * 0.00007 + 1.9, 1.0, p.lab, nt ? 0.45 : 0.5, 1.5);
        arc(R * 1.055, -tt * 0.00007 + 4.2, 0.35, p.due, nt ? 0.4 : 0.45, 1.5);
        arc(R * 0.955, 0, TAU, p.line, nt ? 0.14 : 0.2, 1);
        // tick ring
        g.strokeStyle = ink(p.line, (nt ? 0.5 : 0.55) * flick); g.lineWidth = 1;
        g.beginPath();
        var a0 = tt * 0.00005, nT = 72;
        for (var k = 0; k < nT; k++) {
          var an = a0 + k * TAU / nT; var big = k % 6 === 0;
          var r1 = R * 0.925, r2 = R * (big ? 0.905 : 0.915);
          if (k % 18 > 13) continue;
          g.moveTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); g.lineTo(cx + Math.cos(an) * r2, cy + Math.sin(an) * r2);
        }
        g.stroke();
        // progress arc: done / total, fixed at lower left
        var frac = total ? doneCount / total : 0;
        var ps = Math.PI * 1.06, pl = Math.PI * 0.40;
        arc(R * 1.11, ps, pl, p.line, nt ? 0.25 : 0.3, 3);
        if (frac > 0) arc(R * 1.11, ps, pl * frac, p.lit, nt ? 0.9 : 0.95, 3);
        g.globalCompositeOperation = "source-over";
        var ex = cx + Math.cos(ps) * R * 1.11, ey = cy + Math.sin(ps) * R * 1.11;
        if (W >= 480) {
          g.font = "500 10px " + MONO; g.textBaseline = "middle";
          var txt = doneCount + "/" + total, lab2 = "SYNC " + Math.round(frac * 100) + "%";
          var tw2 = Math.max(g.measureText(txt).width, g.measureText(lab2).width);
          var tx = clamp(ex - tw2 - 12, 6, W - 6);
          g.fillStyle = rgba(p.lit, 0.95); g.fillText(lab2, tx, clamp(ey + 2, 10, H - 10));
          g.fillStyle = rgba(p.dim, 0.9); g.fillText(txt, tx, clamp(ey + 15, 10, H - 10));
        }
      }

      function drawDisc(t, live, nt, glow, flick, proj, tmp) {
        var p = colors, y0 = -1.02, tt = live ? t : 4000;
        g.globalCompositeOperation = nt ? "lighter" : "source-over";
        // light cone
        if (glow > 0) {
          proj(0, y0, 0, tmp); var bx = tmp[0], by = tmp[1];
          proj(0, 0.55, 0, tmp); var topY = tmp[1];
          var lg = g.createLinearGradient(0, by, 0, topY);
          lg.addColorStop(0, rgba(p.accent, 0.05 * glow * flick)); lg.addColorStop(0.5, rgba(p.accent, 0.018 * glow)); lg.addColorStop(1, rgba(p.accent, 0));
          g.fillStyle = lg;
          for (var cpass = 0; cpass < 3; cpass++) {
            var wB = (0.72 - cpass * 0.18) * S, wT = (0.95 - cpass * 0.25) * S;
            g.beginPath();
            g.moveTo(bx - wB, by); g.lineTo(bx - wT, topY); g.lineTo(bx + wT, topY); g.lineTo(bx + wB, by); g.closePath(); g.fill();
          }
          // disc glow ellipse
          g.save(); g.translate(bx, by); g.scale(1, Math.max(0.12, Math.abs(Math.sin((+P.tilt || 0) + pitchOff)) + 0.12));
          var rg = g.createRadialGradient(0, 0, 0, 0, 0, S * 0.8);
          rg.addColorStop(0, rgba(p.accent, 0.35 * glow * flick)); rg.addColorStop(0.6, rgba(p.accent, 0.08 * glow)); rg.addColorStop(1, rgba(p.accent, 0));
          g.fillStyle = rg; g.beginPath(); g.arc(0, 0, S * 0.8, 0, TAU); g.fill();
          g.restore();
        }
        var rings = [0.30, 0.50, 0.70, 0.78];
        for (var ri = 0; ri < rings.length; ri++) {
          var rr = rings[ri], segs = 72;
          g.beginPath();
          for (var s = 0; s <= segs; s++) {
            var an = s / segs * TAU;
            proj(Math.cos(an) * rr, y0, Math.sin(an) * rr, tmp);
            if (s === 0) g.moveTo(tmp[0], tmp[1]); else g.lineTo(tmp[0], tmp[1]);
          }
          g.strokeStyle = rgba(ri === 3 ? p.accent : p.line, (nt ? [0.5, 0.4, 0.6, 0.75] : [0.45, 0.35, 0.55, 0.7])[ri] * flick);
          g.lineWidth = ri === 3 ? 1.6 : 1; g.stroke();
        }
        // rotating tick marks + segment arcs on the outer ring
        g.beginPath();
        var rot = tt * 0.00025;
        for (var k = 0; k < 60; k++) {
          var a = rot + k * TAU / 60;
          var r1 = 0.70, r2 = k % 5 === 0 ? 0.62 : 0.67;
          proj(Math.cos(a) * r1, y0, Math.sin(a) * r1, tmp); g.moveTo(tmp[0], tmp[1]);
          proj(Math.cos(a) * r2, y0, Math.sin(a) * r2, tmp); g.lineTo(tmp[0], tmp[1]);
        }
        g.strokeStyle = rgba(p.line, (nt ? 0.7 : 0.6) * flick); g.lineWidth = 1; g.stroke();
        g.beginPath();
        for (var q = 0; q < 3; q++) {
          var b0 = -rot * 1.6 + q * TAU / 3;
          for (s = 0; s <= 16; s++) {
            var an2 = b0 + s / 16 * 1.1;
            proj(Math.cos(an2) * 0.4, y0, Math.sin(an2) * 0.4, tmp);
            if (s === 0) g.moveTo(tmp[0], tmp[1]); else g.lineTo(tmp[0], tmp[1]);
          }
        }
        g.strokeStyle = rgba(p.accent, (nt ? 0.75 : 0.7) * flick); g.lineWidth = 2.2; g.stroke();
        g.globalCompositeOperation = "source-over";
      }

      function drawMotes(t, nt, proj, tmp, flick) {
        var p = colors;
        g.globalCompositeOperation = nt ? "lighter" : "source-over";
        g.fillStyle = p.accent;
        for (var i = 0; i < motes.length; i++) {
          var m = motes[i], u = (m.ph + t * 0.0001 * m.sp * 10) % 1;
          var y = -1.0 + u * 1.7, rr = m.r * 0.85 * (1 - 0.15 * u);
          proj(Math.cos(m.a + u * 0.6) * rr, y, Math.sin(m.a + u * 0.6) * rr, tmp);
          g.globalAlpha = clamp(Math.sin(u * Math.PI) * (nt ? 0.7 : 0.45) * flick, 0, 1);
          var s = 1.6 * tmp[3];
          g.fillRect(tmp[0] - s / 2, tmp[1] - s / 2, s, s);
        }
        g.globalAlpha = 1;
        g.globalCompositeOperation = "source-over";
      }

      /* ---------- interaction ---------- */
      function onDown(e) {
        drag = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
        yawVel = 0;
        try { cvs.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        cvs.style.cursor = "grabbing";
      }
      function onMove(e) {
        if (!drag || e.pointerId !== drag.id) return;
        var now = performance.now(), dt = Math.max(8, now - drag.t);
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        var dYaw = dx * 0.008;
        yaw += dYaw;
        yawVel = yawVel * 0.5 + (dYaw / dt * 1000) * 0.5;
        pitchOff = clamp(pitchOff + dy * 0.004, -0.6, 0.6);
        drag.x = e.clientX; drag.y = e.clientY; drag.t = now;
        if (!ctx.motion) render(0, false);
      }
      function onUp(e) {
        if (!drag) return;
        try { cvs.releasePointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        if (performance.now() - drag.t > 100) yawVel = 0; // released while still: no fling
        drag = null; cvs.style.cursor = "grab";
      }
      cvs.addEventListener("pointerdown", onDown);
      cvs.addEventListener("pointermove", onMove);
      cvs.addEventListener("pointerup", onUp);
      cvs.addEventListener("pointercancel", onUp);

      function sizeTo(w, h) {
        W = Math.max(1, w); H = Math.max(1, h);
        DPR = Math.min(2, window.devicePixelRatio || 1);
        cvs.width = Math.round(W * DPR); cvs.height = Math.round(H * DPR);
        layout(); paintBg();
      }

      var api = {
        update: function (params, c) {
          if (c) ctx = c;
          P = Object.assign({}, params || {});
          ["points", "spin", "tilt", "gyri", "anchor"].forEach(function (k) {
            if (P[k] == null) P[k] = { points: 4500, spin: 0.3, tilt: 0.2, gyri: 0.7, anchor: 1.75 }[k];
          });
          ["scanlines", "flicker", "disc", "hud"].forEach(function (k) { if (P[k] == null) P[k] = true; });
          var gk = [ctx.seed, P.points, P.gyri, ctx.intensity, ctx.lessons.length].join("|");
          if (gk !== geoKey) {
            geoKey = gk; build();
          }
          autoSpeed = (+P.spin) * 0.9;
          retheme(); layout(); paintBg(); relight();
          if (!ctx.motion) { yaw = STILL_YAW; render(0, false); }
        },
        frame: function (t, dt) {
          dt = Math.min(dt || 16, 64);
          lastT = t;
          if (!drag) {
            yawVel += (autoSpeed - yawVel) * (1 - Math.exp(-dt / 900));
            yaw += yawVel * dt / 1000;
            pitchOff *= Math.exp(-dt / 2500);
          }
          render(t, true);
        },
        resize: function (w, h) { sizeTo(w, h); if (!ctx.motion) render(0, false); },
        hit: function (x, y) {
          var best = null, bd = 1e9;
          for (var i = 0; i < anchors.length; i++) {
            var a = anchors[i]; if (a.f < 0.3) continue;
            var dx = a.sx - x, dy = a.sy - y, d = dx * dx + dy * dy;
            var r = 9 * (+P.anchor || 1.75);
            if (d < r * r && d < bd) { bd = d; best = a; }
          }
          return best ? { key: best.key } : null;
        },
        destroy: function () {
          cvs.removeEventListener("pointerdown", onDown);
          cvs.removeEventListener("pointermove", onMove);
          cvs.removeEventListener("pointerup", onUp);
          cvs.removeEventListener("pointercancel", onUp);
          if (cvs.parentNode) cvs.parentNode.removeChild(cvs);
          anchors = []; X = Y = Z = null;
        },
      };
      var r0 = host.getBoundingClientRect();
      sizeTo(r0.width || host.clientWidth || 640, r0.height || host.clientHeight || 400);
      return api;
    },
  });
})();
