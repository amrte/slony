// The basic solids and how far a point is from each of them. Negative means inside.
import { TWINS, look } from './volume.js';
export const ELL = 0, CAP = 1, BOX = 2, CYL = 3, TOR = 4, CONE = 5, GEM = 6, FLAT = 7, SPRING = 8, BOWL = 9, PYR = 10, TWIN = 11;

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
export function drawn(points, x, y) {
  let d = 1e9, s = 1;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[i], [bx, by] = points[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay;
    const t = Math.min(Math.max((wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-9), 0), 1), u = wx - ex * t, v = wy - ey * t;
    d = Math.min(d, u * u + v * v);
    const a = y >= ay, b = y < by, c = ex * wy > ey * wx;
    if ((a && b && c) || (!a && !b && !c)) s = -s;
  }
  return s * Math.sqrt(d);
}

export function distance(p, x, y, z) {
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
    const f = Math.abs(w) - p.d, A = e > 0 ? e : 0, B = f > 0 ? f : 0;
    return Math.sqrt(A * A + B * B) + Math.min(Math.max(e, f), 0);
  }
  if (p.t === SPRING) {
    const h = p.b * 0.5, a = Math.atan2(w, u) / (2 * Math.PI), n = v / h - a, k = v - h * (a + Math.round(n));
    return Math.max((Math.hypot(s - p.a, k) - p.a * 0.24) * 0.85, Math.abs(v) - p.b);
  }
  if (p.t === BOWL) {
    const m = Math.min(p.a, p.b, p.d), k = Math.sqrt((u / p.a) ** 2 + (v / p.b) ** 2 + (w / p.d) ** 2), e = (k - 1) * m;
    return Math.max(e, -(e + m * 0.24), v);
  }
  // A pyramid on a square base
  const cos = (2 * p.b) / Math.hypot(p.a, 2 * p.b);
  return Math.max((Math.max(Math.abs(u), Math.abs(w)) - (p.a * (p.b - v)) / (2 * p.b)) * cos, -v - p.b);
}
export const soft = (a, b, k) => { if (k <= 0) return a < b ? a : b; const h = k - Math.abs(a - b); return (a < b ? a : b) - (h > 0 ? (h * h) / (4 * k) : 0); };
export function toAll(list, q) { let d = 1e9; for (const p of list) d = soft(d, distance(p, q[0], q[1], q[2]), p.k); return d; }
export function nearestPart(list, q) { let best = 1e9, part = 0; for (const p of list) { const d = distance(p, q[0], q[1], q[2]); if (d < best) (best = d), (part = p.part); } return part; }
/** How far a solid can reach from its centre. */
export const size = (p) => (p.t === CAP ? 0 : p.t === TWIN ? p.a * (p.map ?? TWINS.get(p.twin))?.reach : p.t === TOR ? p.a + p.b : p.t === SPRING ? Math.hypot(p.a * 1.3, p.b) : p.t === FLAT ? Math.hypot(p.a * 1.3, p.b * 1.3, p.round ? p.a * 1.3 : p.d) : Math.hypot(p.a, p.b, p.d ?? p.a));

/** The same solid with all numbers laid out alike, which the browser reads several times faster. */
export function pack(p) {
  const R = p.R ?? [1, 0, 0, 0, 1, 0, 0, 0, 1], e = p.e ?? p.c, x = e[0] - p.c[0], y = e[1] - p.c[1], z = e[2] - p.c[2];
  const own = p.t === TOR || p.t === CONE || p.t === GEM || p.t === FLAT || p.t === SPRING || p.t === BOWL || p.t === PYR || p.t === TWIN;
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
