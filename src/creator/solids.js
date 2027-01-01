// The basic solids and how far a point is from each of them. Negative means inside.
import { TWINS, look } from './volume.js';
export const ELL = 0, CAP = 1, BOX = 2, CYL = 3, TOR = 4, CONE = 5, GEM = 6, FLAT = 7, SPRING = 8, BOWL = 9, PYR = 10, TWIN = 11, SHEET = 12, LOFT = 13;

/** Outlines for flat solids, about 1 in size. Each gives the distance in the plane. */
export const OUTLINES = {
  star(x, y) {
    const k1x = 0.809017, k1y = -0.587785, r = 1, rf = 0.46;
    x = Math.abs(x);
    let t = 2 * Math.max(k1x * x + k1y * y, 0); x -= t * k1x; y -= t * k1y;
    t = 2 * Math.max(-k1x * x + k1y * y, 0); x += t * k1x; y -= t * k1y;
    x = Math.abs(x); y -= r;
    const bx = rf * 0.587785, by = rf * 0.809017 - 1, h = Math.min(Math.max((x * bx + y * by) / (bx * bx + by * by), 0), r);
    return Math.hypot(x - bx * h, y - by * h) * Math.sign(y * bx - x * by);
  },
  heart(x, y) {
    x = Math.abs(x) * 0.62; y = y * 0.62 + 0.55;
    const d = y + x > 1 ? Math.hypot(x - 0.25, y - 0.75) - 0.353553 : Math.sqrt(Math.min(x * x + (y - 1) ** 2, (x - 0.5 * Math.max(x + y, 0)) ** 2 + (y - 0.5 * Math.max(x + y, 0)) ** 2)) * Math.sign(x - y);
    return d / 0.62;
  },
  moon: (x, y) => Math.max(Math.hypot(x, y) - 1, 0.82 - Math.hypot(x - 0.5, y)),
  gear(x, y) { const r = Math.hypot(x, y), a = Math.cos(Math.atan2(y, x) * 11); return Math.max((r - (0.88 + 0.12 * Math.max(-1, Math.min(1, a * 2.6)))) * 0.72, 0.26 - r); },
};
/** An outline made ready once: corner, edge and length of every side in one row of numbers. */
const readied = (points) => { const n = points.length, q = new Float64Array(6 * n); for (let i = 0, j = n - 1; i < n; j = i++) { const ax = points[i][0], ay = points[i][1], by = points[j][1], ex = points[j][0] - ax, ey = by - ay; q.set([ax, ay, by, ex, ey, ex * ex + ey * ey || 1e-9], 6 * i); } return q; };
export function drawn(points, x, y) {
  const q = (points.ready ??= readied(points)), n = q.length;
  let d = 1e9, s = 1;
  for (let i = 0; i < n; i += 6) {
    const ay = q[i + 1], ex = q[i + 3], ey = q[i + 4], wx = x - q[i], wy = y - ay, k = (wx * ex + wy * ey) / q[i + 5], t = k < 0 ? 0 : k > 1 ? 1 : k, u = wx - ex * t, v = wy - ey * t, h = u * u + v * v;
    if (h < d) d = h;
    if (y >= ay === y < q[i + 2] && y >= ay === ex * wy > ey * wx) s = -s;
  }
  return s * Math.sqrt(d);
}

/** Outlines of thin natural things as small maps: u runs from the root (0) to the tip (1), v across. */
export const LEAVES = {
  earAfrican: [[0, 0.44], [0.14, 0.56], [0.38, 0.63], [0.66, 0.6], [0.88, 0.44], [0.99, 0.16], [0.98, -0.14], [0.88, -0.42], [0.7, -0.68], [0.5, -0.9], [0.34, -0.99], [0.22, -0.9], [0.12, -0.64], [0.04, -0.32], [0, 0]],
  earAsian: [[0, 0.36], [0.16, 0.47], [0.42, 0.48], [0.68, 0.36], [0.86, 0.12], [0.84, -0.16], [0.68, -0.42], [0.5, -0.66], [0.36, -0.74], [0.24, -0.62], [0.1, -0.36], [0, -0.1]],
  feather: [[0, 0.02], [0.1, 0.07], [0.3, 0.13], [0.6, 0.15], [0.84, 0.12], [0.96, 0.06], [1, 0], [0.96, -0.06], [0.84, -0.12], [0.6, -0.15], [0.3, -0.13], [0.1, -0.07], [0, -0.02]],
  leaf: [[0, 0.015], [0.12, 0.09], [0.3, 0.19], [0.5, 0.22], [0.7, 0.17], [0.87, 0.08], [1, 0], [0.87, -0.08], [0.7, -0.17], [0.5, -0.22], [0.3, -0.19], [0.12, -0.09], [0, -0.015]],
  petal: [[0, 0.05], [0.2, 0.14], [0.45, 0.24], [0.7, 0.29], [0.9, 0.24], [0.98, 0.12], [1, 0], [0.98, -0.12], [0.9, -0.24], [0.7, -0.29], [0.45, -0.24], [0.2, -0.14], [0, -0.05]],
  round: Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 6.283185; return [0.5 + 0.5 * Math.cos(a), 0.5 * Math.sin(a)]; }),
  fin: [[0, 0.3], [0.2, 0.36], [0.5, 0.4], [0.8, 0.36], [1, 0.2], [0.9, 0.02], [0.72, -0.14], [0.5, -0.26], [0.26, -0.32], [0, -0.3]],
  dorsal: [[0, 0.52], [0.3, 0.3], [0.6, 0.02], [0.86, -0.3], [1, -0.56], [0.8, -0.5], [0.55, -0.44], [0.28, -0.46], [0, -0.5]],
  fluke: [[0, 0.2], [0.24, 0.26], [0.52, 0.22], [0.78, 0.06], [1, -0.24], [0.76, -0.2], [0.5, -0.19], [0.28, -0.24], [0.1, -0.32], [0, -0.3]],
  fan: [[0, 0.06], [0.3, 0.22], [0.62, 0.42], [0.86, 0.5], [1, 0.42], [0.95, 0.2], [0.98, 0], [0.95, -0.2], [1, -0.42], [0.86, -0.5], [0.62, -0.42], [0.3, -0.22], [0, -0.06]],
  wing: [[0, 0.16], [0.18, 0.3], [0.4, 0.33], [0.66, 0.27], [0.88, 0.13], [1, -0.05], [0.86, -0.14], [0.72, -0.24], [0.56, -0.34], [0.38, -0.42], [0.2, -0.42], [0.06, -0.32], [0, -0.14]],
};
LEAVES.earRound = Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 6.283185 + 3.1416, w = 0.012 * Math.cos(a * 5); return [0.47 + (0.5 + w) * Math.cos(a), 0.02 + (0.52 + w) * Math.sin(a)]; });
LEAVES.earLeaf = [[0, 0.16], [0.16, 0.27], [0.38, 0.32], [0.62, 0.27], [0.84, 0.15], [1.08, -0.04], [0.86, -0.16], [0.64, -0.26], [0.4, -0.31], [0.18, -0.26], [0, -0.14]];
LEAVES.earButterfly = [[0, 0.16], [0.12, 0.42], [0.36, 0.68], [0.66, 0.74], [0.88, 0.58], [0.9, 0.34], [0.72, 0.1], [0.58, 0.0], [0.68, -0.14], [0.76, -0.36], [0.66, -0.6], [0.42, -0.7], [0.18, -0.54], [0.04, -0.24]];
LEAVES.earBat = [[0, 0.12], [0.06, 0.4], [0.2, 0.72], [0.4, 0.98], [0.52, 0.8], [0.6, 0.52], [0.66, 0.3], [0.62, 0.08], [0.5, -0.14], [0.32, -0.3], [0.14, -0.32], [0, -0.18]];
LEAVES.earCat = [[-0.02, 0.04], [0.0, 0.34], [0.08, 0.66], [0.2, 0.96], [0.27, 1.02], [0.36, 0.93], [0.52, 0.64], [0.64, 0.32], [0.68, 0.02], [0.6, -0.16], [0.42, -0.24], [0.2, -0.24], [0.04, -0.14]];
LEAVES.forewing = [[0, 0.1], [0.2, 0.17], [0.5, 0.23], [0.8, 0.22], [0.95, 0.13], [1.0, 0.0], [0.94, -0.12], [0.86, -0.22], [0.78, -0.36], [0.66, -0.49], [0.46, -0.54], [0.26, -0.46], [0.1, -0.26], [0, -0.1]];
LEAVES.hindwing = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 6.283185 + 3.1416, k = Math.cos(a), r = 0.5 * (1 + 0.035 * Math.cos(a * 11) * Math.max(0, k + 0.5)); return [0.5 + r * k, r * 0.96 * Math.sin(a) * (0.72 + 0.28 * Math.min(1, (0.5 + 0.5 * k) * 1.6))]; });
LEAVES.beewing = [[0, 0.04], [0.16, 0.1], [0.42, 0.19], [0.7, 0.21], [0.9, 0.14], [1, 0.0], [0.93, -0.14], [0.76, -0.24], [0.54, -0.28], [0.32, -0.21], [0.14, -0.1], [0, -0.04]];
/** Outlines are given by a few points; a smooth line goes through them. */
export const smooth = (p) => (p.length > 27 ? p : p.flatMap((b, i) => { const n = p.length, a = p[(i + n - 1) % n], c = p[(i + 1) % n], d = p[(i + 2) % n]; return [0, 0.25, 0.5, 0.75].map((t) => [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); }));
const MAPS = {}, M = 72;
function outlineMap(name) {
  if (MAPS[name]) return MAPS[name];
  const p = smooth(LEAVES[name]), g = new Float32Array(M * M);
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const u = -0.25 + (1.5 * i) / (M - 1), v = -1.15 + (2.3 * j) / (M - 1); let d = 9, odd = false; for (let a = 0, b = p.length - 1; a < p.length; b = a++) { const ex = p[b][0] - p[a][0], ey = p[b][1] - p[a][1], wx = u - p[a][0], wy = v - p[a][1], t = Math.max(0, Math.min(1, (wx * ex + wy * ey) / (ex * ex + ey * ey || 1))); d = Math.min(d, Math.hypot(wx - ex * t, wy - ey * t)); if (p[a][1] > v !== p[b][1] > v && u < ((p[b][0] - p[a][0]) * (v - p[a][1])) / (p[b][1] - p[a][1]) + p[a][0]) odd = !odd; } g[i + M * j] = odd ? -d : d; }
  return (MAPS[name] = g);
}
/** A thin sheet: how far away it is, with its cup, bow, waves and rays. */
function sheet(p, x, y, z) {
  const X = (x - p.c[0]) / p.a, Y = (y - p.c[1]) / p.a, Z = (z - p.c[2]) / p.a, R = p.R, u = R[0] * X + R[1] * Y + R[2] * Z, v = (R[3] * X + R[4] * Y + R[5] * Z) / (p.wide ?? 1), w = R[6] * X + R[7] * Y + R[8] * Z, g = p.map ?? (p.map = outlineMap(p.leaf));
  const a = Math.max(0, Math.min(M - 1.001, ((u + 0.25) / 1.5) * (M - 1))), b = Math.max(0, Math.min(M - 1.001, ((v + 1.15) / 2.3) * (M - 1))), i = a | 0, j = b | 0, s = a - i, t = b - j, k = i + M * j;
  let d = (1 - t) * ((1 - s) * g[k] + s * g[k + 1]) + t * ((1 - s) * g[k + M] + s * g[k + M + 1]);
  const out = Math.hypot(Math.max(0, -0.25 - u, u - 1.25), Math.max(0, Math.abs(v) - 1.15)); if (out > 0) d = Math.max(d, 0) + out;
  const at = (p.cup ?? 0) * v * v + (p.bow ?? 0) * u * u + (p.wave ?? 0) * Math.sin(v * 9 + u * 4) * Math.max(0, u) * Math.min(1, Math.max(0, d + 0.4) * 2.5), ang = Math.atan2(v, u + 0.12), half = (p.d / p.a) * (0.5 + 0.5 * Math.min(1, Math.max(0, -d) * 7)) * (1 + (p.rays ? 0.55 * Math.cos(ang * p.rays) * Math.min(1, u * 3) : 0)) + (p.quill ? p.quill * Math.max(0, 1 - Math.abs(v) / 0.035) * Math.max(0, 1 - u) : 0), e = Math.abs(w - at) - half;
  return (Math.hypot(Math.max(d * (p.wide ?? 1), 0), Math.max(e, 0)) + Math.min(Math.max(d, e), 0)) * p.a * 0.78;
}
/** A body drawn like an animal: along its middle line it has a back, a belly and a width of its own. */
function loft(p, x, y, z) {
  const { nodes: N } = p, n = N.length - 1;
  let best = 1e9, k = 0, t = 0;
  for (let i = 0; i < n; i++) { const a = N[i], b = N[i + 1], ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], wx = x - a[0], wy = y - a[1], wz = z - a[2]; let s = (wx * ex + wy * ey + wz * ez) / (ex * ex + ey * ey + ez * ez || 1e-9); s = s < 0 ? 0 : s > 1 ? 1 : s; const dx = wx - ex * s, dy = wy - ey * s, dz = wz - ez * s, d = dx * dx + dy * dy + dz * dz; NEAR[i] = d; AT[i] = s; if (d < best) (best = d), (k = i), (t = s); }
  const v = ring(p, k, t, x, y, z);
  // Inside a bend two places of the line can be equally near: there both count, or the skin would tear.
  let next = 1e9, m = -1;
  for (let i = 0; i < n; i++) if ((i < k - 1 || i > k + 1) && NEAR[i] < next && (i === 0 || NEAR[i] <= NEAR[i - 1]) && (i === n - 1 || NEAR[i] <= NEAR[i + 1])) (next = NEAR[i]), (m = i);
  if (m < 0) return v;
  const gap = (Math.sqrt(next) - Math.sqrt(best)) / 0.035;
  return gap >= 1 ? v : v + (ring(p, m, AT[m], x, y, z) - v) * 0.5 * (1 - gap);
}
const NEAR = new Float64Array(256), AT = new Float64Array(256);
function ring(p, k, t, x, y, z) {
  const { nodes: N, ups: U, top, bot, wide } = p;
  const a = N[k], b = N[k + 1], ex = b[0] - a[0], ey = b[1] - a[1], ez = b[2] - a[2], l = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1e-6, gx = ex / l, gy = ey / l, gz = ez / l, vx = x - a[0] - ex * t, vy = y - a[1] - ey * t, vz = z - a[2] - ez * t;
  let ux = U[k][0] + (U[k + 1][0] - U[k][0]) * t, uy = U[k][1] + (U[k + 1][1] - U[k][1]) * t, uz = U[k][2] + (U[k + 1][2] - U[k][2]) * t; const o = ux * gx + uy * gy + uz * gz; ux -= o * gx; uy -= o * gy; uz -= o * gz; const q = Math.sqrt(ux * ux + uy * uy + uz * uz) || 1e-6; ux /= q; uy /= q; uz /= q;
  const sx = gy * uz - gz * uy, sy = gz * ux - gx * uz, sz = gx * uy - gy * ux, v = vx * ux + vy * uy + vz * uz, w = vx * sx + vy * sy + vz * sz, e = vx * gx + vy * gy + vz * gz, mix = (r) => r[k] + (r[k + 1] - r[k]) * t, r1 = Math.max(0.004, v > 0 ? mix(top) : mix(bot)), r2 = Math.max(0.004, mix(wide)), r3 = Math.min(r1, r2);
  const A = v / r1, B = w / r2, C = e / r3, h = Math.sqrt(A * A + B * B + C * C), g = Math.sqrt((A / r1) ** 2 + (B / r2) ** 2 + (C / r3) ** 2);
  return g < 1e-5 ? -r3 : Math.max((h * (h - 1)) / g, -r3) * 0.92;
}
export function distance(p, x, y, z) {
  if (p.t === SHEET) return sheet(p, x, y, z);
  if (p.t === LOFT) return loft(p, x, y, z);
  if (p.t === TWIN) { // a whole elephant, small or large, that was measured before
    const X = (x - p.c[0]) / p.a, Y = (y - p.c[1]) / p.a, Z = (z - p.c[2]) / p.a, R = p.R, m = p.map ?? (p.map = TWINS.get(p.twin));
    return m ? look(m, R[0] * X + R[1] * Y + R[2] * Z, R[3] * X + R[4] * Y + R[5] * Z, R[6] * X + R[7] * Y + R[8] * Z) * p.a : 1e3;
  }
  const X = x - p.c[0], Y = y - p.c[1], Z = z - p.c[2];
  if (p.t === CAP) {
    const dx = p.e[0] - p.c[0], dy = p.e[1] - p.c[1], dz = p.e[2] - p.c[2], q = dx * dx + dy * dy + dz * dz || 1e-9;
    let t = (X * dx + Y * dy + Z * dz) / q;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const u = X - dx * t, v = Y - dy * t, w = Z - dz * t;
    return Math.sqrt(u * u + v * v + w * w) - (p.a + (p.b - p.a) * t);
  }
  const R = p.R, u = R[0] * X + R[1] * Y + R[2] * Z, v = R[3] * X + R[4] * Y + R[5] * Z, w = R[6] * X + R[7] * Y + R[8] * Z;
  if (p.t === ELL) {
    const a = u / p.a, b = v / p.b, c = w / p.d, k = Math.sqrt(a * a + b * b + c * c);
    const aa = a / p.a, bb = b / p.b, cc = c / p.d, g = Math.sqrt(aa * aa + bb * bb + cc * cc);
    if (g < 1e-5) return -Math.min(p.a, p.b, p.d);
    // The usual formula goes far too deep inside thin ears.
    return Math.max((k * (k - 1)) / g, -Math.min(p.a, p.b, p.d));
  }
  if (p.t === BOX) {
    const a = Math.abs(u) - p.a + p.q, b = Math.abs(v) - p.b + p.q, c = Math.abs(w) - p.d + p.q;
    const A = a > 0 ? a : 0, B = b > 0 ? b : 0, C = c > 0 ? c : 0;
    return Math.sqrt(A * A + B * B + C * C) + Math.min(Math.max(a, b, c), 0) - p.q;
  }
  const s = Math.sqrt(u * u + w * w);
  if (p.t === CYL) {
    const a = s - p.a + p.q, b = Math.abs(v) - p.b + p.q, A = a > 0 ? a : 0, B = b > 0 ? b : 0;
    return Math.sqrt(A * A + B * B) + Math.min(Math.max(a, b), 0) - p.q;
  }
  if (p.t === TOR) return Math.hypot(s - p.a, v) - p.b;
  if (p.t === CONE) { const h = p.b, cos = (2 * h) / Math.hypot(p.a, 2 * h); return Math.max((s - (p.a * (h - v)) / (2 * h)) * cos, -v - h); }
  if (p.t === GEM) {
    // Six sides around v, with a point at both ends
    const a = Math.abs(u), c = Math.abs(w), hex = Math.max(a, a * 0.5 + c * 0.866025);
    return Math.max(hex - p.a, (hex + (Math.abs(v) - p.b) * 0.6) * 0.857);
  }
  if (p.t === FLAT) {
    const m = Math.min(p.a, p.b), px = p.round ? s : u;
    const e = (p.points ? drawn(p.points, px / p.a, v / p.b) : OUTLINES[p.kind](px / p.a, v / p.b)) * m;
    if (p.round) return e;
    const q = p.q || 0, g = e + q, f = Math.abs(w) - p.d + q, A = g > 0 ? g : 0, B = f > 0 ? f : 0; // q takes the sharpness off the rim
    return Math.sqrt(A * A + B * B) + Math.min(Math.max(g, f), 0) - q;
  }
  if (p.t === SPRING) {
    const h = p.b * 0.5, a = Math.atan2(w, u) / (2 * Math.PI), n = v / h - a, k = v - h * (a + Math.round(n));
    return Math.max((Math.hypot(s - p.a, k) - p.a * 0.24) * 0.85, Math.abs(v) - p.b);
  }
  if (p.t === BOWL) {
    const m = Math.min(p.a, p.b, p.d), k = Math.sqrt((u / p.a) ** 2 + (v / p.b) ** 2 + (w / p.d) ** 2), e = (k - 1) * m;
    return Math.max(e, -(e + m * 0.24), v);
  }
  if (p.ease) { // a pyramid with soft edges; d is half its other side
    const k = p.ease, c = (2 * p.b) / Math.hypot(p.a, 2 * p.b), m = (p.a * (p.b - v)) / (2 * p.b), W = (w * p.a) / (p.d ?? p.a), e = 0.25 * k * k;
    return -soft(soft(-(Math.sqrt(u * u + e) - m) * c, -(Math.sqrt(W * W + e) - m) * c, k), v + p.b, k);
  }
  // A pyramid on a square base
  const cos = (2 * p.b) / Math.hypot(p.a, 2 * p.b);
  return Math.max((Math.max(Math.abs(u), Math.abs(w)) - (p.a * (p.b - v)) / (2 * p.b)) * cos, -v - p.b);
}
export const soft = (a, b, k) => { if (k <= 0) return a < b ? a : b; const h = k - Math.abs(a - b); return (a < b ? a : b) - (h > 0 ? (h * h) / (4 * k) : 0); };
export function toAll(list, q) { let d = 1e9; for (const p of list) d = soft(d, distance(p, q[0], q[1], q[2]), p.k); return d; }
export function nearestPart(list, q) { let best = 1e9, part = 0; for (const p of list) { const d = distance(p, q[0], q[1], q[2]); if (d < best) (best = d), (part = p.part); } return part; }
/** How far a solid can reach from its centre. */
export const size = (p) => (p.t === CAP ? 0 : p.t === TWIN ? p.a * (p.map ?? TWINS.get(p.twin))?.reach : p.t === SHEET ? p.a * Math.max(1.35, 0.25 + 1.12 * (p.wide ?? 1)) : p.t === LOFT ? p.reach : p.t === TOR ? p.a + p.b : p.t === SPRING ? Math.hypot(p.a * 1.3, p.b) : p.t === FLAT ? Math.hypot(p.a * 1.3, p.b * 1.3, p.round ? p.a * 1.3 : p.d) : Math.hypot(p.a, p.b, p.d ?? p.a));

/** The same solid with all numbers laid out alike, which the browser reads several times faster. */
export function pack(p) {
  const R = p.R ?? [1, 0, 0, 0, 1, 0, 0, 0, 1], e = p.e ?? p.c, x = e[0] - p.c[0], y = e[1] - p.c[1], z = e[2] - p.c[2];
  const own = p.t === TOR || p.t === CONE || p.t === GEM || p.t === FLAT || p.t === SPRING || p.t === BOWL || p.t === PYR || p.t === TWIN || p.t === SHEET || p.t === LOFT;
  return {
    t: own ? 99 : p.t, x: +p.c[0], y: +p.c[1], z: +p.c[2], ex: +x, ey: +y, ez: +z, inv: 1 / (x * x + y * y + z * z || 1e-9),
    a: +p.a, b: +p.b, d: +(p.d ?? 0), q: +(p.q ?? 0), k: +(p.k ?? 0), least: Math.min(p.a, p.b, p.d ?? p.a), ia: 1 / p.a, ib: 1 / p.b, id: 1 / (p.d ?? 1),
    r0: +R[0], r1: +R[1], r2: +R[2], r3: +R[3], r4: +R[4], r5: +R[5], r6: +R[6], r7: +R[7], r8: +R[8],
    op: p.op | 0, u: p.u ? 1 : 0, part: p.part ?? 0, raw: p,
  };
}
export function far(p, x, y, z) {
  const X = x - p.x, Y = y - p.y, Z = z - p.z;
  if (p.t === 1) {
    let t = (X * p.ex + Y * p.ey + Z * p.ez) * p.inv;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const u = X - p.ex * t, v = Y - p.ey * t, w = Z - p.ez * t;
    return Math.sqrt(u * u + v * v + w * w) - (p.a + (p.b - p.a) * t);
  }
  if (p.t === 99) return distance(p.raw, x, y, z);
  const u = p.r0 * X + p.r1 * Y + p.r2 * Z, v = p.r3 * X + p.r4 * Y + p.r5 * Z, w = p.r6 * X + p.r7 * Y + p.r8 * Z;
  if (p.t === 0) {
    const a = u * p.ia, b = v * p.ib, c = w * p.id, k = Math.sqrt(a * a + b * b + c * c), aa = a * p.ia, bb = b * p.ib, cc = c * p.id, g = Math.sqrt(aa * aa + bb * bb + cc * cc);
    if (g < 1e-5) return -p.least;
    const e = (k * (k - 1)) / g;
    return e > -p.least ? e : -p.least;
  }
  if (p.t === 2) {
    const a = Math.abs(u) - p.a + p.q, b = Math.abs(v) - p.b + p.q, c = Math.abs(w) - p.d + p.q, A = a > 0 ? a : 0, B = b > 0 ? b : 0, C = c > 0 ? c : 0, m = a > b ? (a > c ? a : c) : b > c ? b : c;
    return Math.sqrt(A * A + B * B + C * C) + (m < 0 ? m : 0) - p.q;
  }
  const a = Math.sqrt(u * u + w * w) - p.a + p.q, b = Math.abs(v) - p.b + p.q, A = a > 0 ? a : 0, B = b > 0 ? b : 0, m = a > b ? a : b;
  return Math.sqrt(A * A + B * B) + (m < 0 ? m : 0) - p.q;
}
