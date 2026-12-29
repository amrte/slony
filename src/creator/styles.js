// Styles are ways of building, not filters: each one turns the same skeleton into its own solids.
import { add, sub, unit, cross, curve, len, random, clamp, ramp, derive, PARTS } from './skeleton.js';

export const ELL = 0, CAP = 1, BOX = 2, CYL = 3, TOR = 4, CONE = 5;
const P = Object.fromEntries(PARTS.map((n, i) => [n, i]));
const I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
/** Rows are the local axes, so that R times a world offset gives local coordinates. */
const axes = (x, y, z) => [...x, ...y, ...z];
const along = (d, up = [0, 0, 1]) => { const x = unit(d); let z = sub(up, x.map((v) => v * (x[0] * up[0] + x[1] * up[1] + x[2] * up[2]))); if (len(z) < 1e-3) z = [0, 1, 0]; z = unit(z); return axes(x, unit(cross(z, x)), z); };

const ell = (c, r, part, k = 0, R = I) => ({ t: ELL, c, R, a: r[0], b: r[1], d: r[2], k, part, op: 0 });
const cap = (a, b, ra, rb, part, k = 0) => ({ t: CAP, c: a, e: b, a: ra, b: rb, k, part, op: 0 });
const box = (c, h, round, part, k = 0, R = I) => ({ t: BOX, c, R, a: h[0], b: h[1], d: h[2], q: Math.min(round, ...h.map((v) => v * 0.95)), k, part, op: 0 });
const tube = (p, r, n, part, k) => { const [c, rr] = curve(p, n, Array.isArray(r) ? r : p.map(() => r)); return c.slice(1).map((q, i) => cap(c[i], q, rr[i], rr[i + 1], part, i ? 0 : k)); };

/** The full, soft elephant. Most styles start from it. */
function clay(s, melt = s.f.melt) {
  const out = [ell(s.body.c, [s.body.l, s.body.h, s.body.w], P.body)];
  const chest = add(s.body.c, [s.body.l * 0.55, s.body.h * 0.25, 0]);
  out.push(cap(chest, add(s.head.c, [-0.12 * s.head.s, -0.02, 0]), s.body.h * 0.62, 0.27 * s.head.s, P.body, melt));
  out.push(ell(s.head.c, [0.36 * s.head.s, 0.37 * s.head.s, 0.32 * s.head.s], P.head, melt));
  for (const l of s.legs) out.push(cap(l.a, l.b, l.r, l.r * 1.05, P.legs, melt));
  out.push(...tube(s.trunk.p, s.trunk.r, 16, P.trunk, Math.min(melt, 0.3) * 0.8));
  for (const e of s.ears) if (e.s > 0.12) out.push(ell(e.c, [0.33 * e.s, 0.42 * e.s, Math.max(0.05, 0.06 * e.s)], P.ears, Math.min(melt * 0.35, 0.14), axes(e.dir, e.up, e.n)));
  for (const t of s.tusks) out.push(...tube(t.p, [t.r, t.r * 0.8, t.r * 0.42], 7, P.tusks, 0.04));
  if (s.f.tail > 0.1) out.push(...tube(s.tail.p, s.tail.r, 6, P.tail, 0.08));
  if (s.f.eyes > 0.1) for (const z of [1, -1]) out.push(ell(add(s.head.c, [0.225, 0.06, 0.225 * z], s.head.s), [0.052, 0.056, 0.052].map((v) => v * s.head.s * s.f.eyes), P.head, 0.012));
  return out;
}
/** Thin rods through the middle of everything: they hold loose pieces together for printing. */
function bones(s, r) {
  const neck = add(s.body.c, [s.body.l * 0.4, 0.05, 0]);
  const out = [cap(add(s.body.c, [-s.body.l * 0.75, 0, 0]), neck, r, r, P.body), cap(neck, s.head.c, r, r, P.body), cap(s.head.c, s.trunk.p[0], r, r, P.head)];
  out.push(...tube(s.trunk.p, s.trunk.r.map((v) => v * 0.7), 12, P.trunk, 0));
  for (const l of s.legs) out.push(cap([l.a[0] * 0.9 + s.body.c[0] * 0.1, s.body.c[1], l.a[2] * 0.5], l.b, r, r, P.legs));
  for (const e of s.ears) if (e.s > 0.12) out.push(cap(s.head.c, e.c, r * 0.8, r * 0.7, P.ears));
  for (const t of s.tusks) out.push(cap(s.head.c, t.p[0], r * 0.8, t.r, P.tusks), ...tube(t.p, [t.r * 0.8, t.r * 0.7, t.r * 0.4], 5, P.tusks, 0));
  if (s.f.tail > 0.1) out.push(cap(s.body.c, s.tail.p[0], r, s.tail.r * 0.8, P.tail), ...tube(s.tail.p, s.tail.r * 0.8, 4, P.tail, 0));
  return out;
}

export const STYLES = {
  clay: { name: 'Smooth clay', build: (s) => ({ prims: clay(s) }) },
  facet: { name: 'Low poly', detail: ['Fewer planes', 'More planes'], facets: (d) => Math.round(70 * 14 ** d), build: (s) => ({ prims: clay(s, Math.min(s.f.melt, 0.3)) }) },
  deco: {
    name: 'Art Deco', detail: ['Fewer steps', 'More steps'],
    build(s, d) {
      const n = 2 + Math.round(d * 4), out = [], r = 0.022, { c, l, h, w } = s.body;
      for (let i = 0; i < n; i++) { const t = i / n; out.push(box(add(c, [-0.02 * i, h * (0.02 + t * 0.12), 0]), [l * (1 - t * 0.28), h * (0.74 + 0.24 * t), w * (0.94 - t * 0.55)], r, P.body)); }
      const hs = s.head.s;
      out.push(box(s.head.c, [0.32 * hs, 0.32 * hs, 0.24 * hs], r, P.head, 0, along([1, -0.22, 0])), box(add(s.head.c, [-0.04, 0.09, 0], hs), [0.24 * hs, 0.32 * hs, 0.16 * hs], r, P.head, 0, along([1, -0.22, 0])));
      out.push(box([(c[0] + l * 0.6 + s.head.c[0]) / 2, (c[1] + s.head.c[1]) / 2, 0], [Math.abs(s.head.c[0] - c[0] - l * 0.6) / 2 + 0.14, 0.3 * hs, 0.2], r, P.body));
      const m = 4 + Math.round(d * 5), [tp, tr] = curve(s.trunk.p, m, s.trunk.r);
      for (let i = 0; i < m; i++) { const g = sub(tp[i + 1], tp[i]); out.push(box(add(tp[i], g, 0.5), [len(g) * 0.5 + tr[i] * 0.55, tr[i] * 0.95, tr[i] * 0.95], r, P.trunk, 0, along(g))); }
      for (const e of s.ears) if (e.s > 0.12) for (let i = 0; i < n; i++) { const t = i / n; out.push(box(add(add(e.c, e.dir, -0.09 * t * e.s), e.n, 0.028 * i * (e.n[2] * e.dir[2] >= 0 ? 1 : 1)), [0.31 * e.s * (1 - t * 0.55), 0.4 * e.s * (1 - t * 0.5), 0.035], 0.012, P.ears, 0, axes(e.dir, e.up, e.n))); }
      for (const g of s.legs) for (let i = 0; i < n; i++) { const t = i / n; const top = [g.b[0] + (g.a[0] - g.b[0]) * (0.25 + 0.75 * t), 0, g.b[2] + (g.a[2] - g.b[2]) * (0.25 + 0.75 * t)]; const y = (g.a[1] + 0.05) * (0.3 + 0.7 * t); out.push(box([top[0], y / 2, top[2]], [g.r * (1.16 - 0.4 * t), y / 2, g.r * (1.08 - 0.34 * t)], r, P.legs)); }
      for (const t of s.tusks) out.push(...tube(t.p, [t.r, t.r * 0.8, t.r * 0.42], 4, P.tusks, 0));
      if (s.f.tail > 0.1) out.push(...tube(s.tail.p, s.tail.r, 3, P.tail, 0));
      return { prims: out };
    },
  },
  stone: {
    name: 'Monolith', detail: ['Sharp', 'Round'],
    build(s, d) {
      const q = 0.02 + 0.2 * d, { c, l, h, w } = s.body, top = c[1] + h * 1.02, out = [];
      out.push(box([c[0], top / 2, 0], [l * 0.92, top / 2, w * 0.7], q, P.body));
      out.push(box([(c[0] + s.head.c[0]) / 2 + 0.1, s.head.c[1], 0], [Math.max(0.2, (s.head.c[0] - c[0]) / 2 + 0.18), 0.3 * s.head.s, w * 0.62], q, P.head));
      const r = Math.max(...s.trunk.r) * 0.85;
      out.push(...tube(s.trunk.p, s.trunk.r.map((v) => (v + r * 2) / 3), 16, P.trunk, 0.05));
      for (const e of s.ears) if (e.s > 0.12) out.push(cap(s.head.c, e.c, 0.1, 0.06, P.ears), box(e.c, [0.31 * e.s, 0.36 * e.s, 0.05], Math.min(q, 0.1), P.ears, 0, axes(e.dir, e.up, e.n)));
      const f = (s.legs[0].a[0] + s.legs[2].a[0]) / 2 + (s.legs[0].b[0] + s.legs[2].b[0] - s.legs[0].a[0] - s.legs[2].a[0]) / 4;
      const gap = Math.max(0.1, (s.legs[0].b[0] - s.legs[2].b[0]) / 2 - s.legs[0].r * 1.4);
      return { prims: out, after: [{ ...box([f, -0.1, 0], [gap, c[1] * 0.62, 3], gap * 0.95, P.legs, 0.03), op: 1 }] };
    },
  },
  blocks: { name: 'Blocks', detail: ['Small blocks', 'Big blocks'], voxel: (d) => 0.055 + 0.13 * d * d, build: (s) => ({ prims: clay(s, 0.1) }) },
  balloon: {
    name: 'Balloon', detail: ['Few bubbles', 'Many bubbles'],
    build(s, d) {
      const k = 0.045, out = [], { c, l, h, w } = s.body, n = 2 + Math.round(d * 3), step = (2 * l) / n;
      for (let i = 0; i < n; i++) out.push(ell(add(c, [-l + step * (i + 0.5), 0, 0]), [step * 0.66, h * 0.78, w * 0.8], P.body, k));
      out.push(ell(s.head.c, [0.31, 0.34, 0.31].map((v) => v * s.head.s), P.head, k), cap(add(c, [l * 0.6, 0, 0]), s.head.c, 0.12, 0.12, P.body, k));
      // Bubbles as wide as the trunk, placed so that each one touches the next.
      const [tp, tr] = curve(s.trunk.p, 60, s.trunk.r);
      let from = tp[0];
      out.push(ell(tp[0], Array(3).fill(tr[0] * 0.95), P.trunk, k));
      tp.forEach((p, i) => { const r = Math.max(tr[i] * 1.02, 0.075); if (len(sub(p, from)) > r * 1.45 || i === tp.length - 1) { out.push(ell(p, [r, r, r], P.trunk, k), cap(from, p, r * 0.45, r * 0.45, P.trunk, 0.02)); from = p; } });
      for (const g of s.legs) { const m = 2 + Math.round(d * 2), high = g.a[1] + 0.05; for (let i = 0; i < m; i++) { const t = (i + 0.5) / m; out.push(ell([g.b[0] + (g.a[0] - g.b[0]) * t, high * t, g.b[2] + (g.a[2] - g.b[2]) * t], [g.r * 1.02, (high / m) * 0.62, g.r * 1.02], P.legs, k)); } out.push(cap(g.a, g.b, g.r * 0.5, g.r * 0.5, P.legs, 0.02)); }
      for (const e of s.ears) if (e.s > 0.12) { const R = axes(e.dir, e.up, e.n); out.push(ell(add(e.c, [0, 0.15 * e.s, 0]), [0.24 * e.s, 0.26 * e.s, 0.13 * e.s], P.ears, k, R), ell(add(e.c, [0, -0.2 * e.s, 0]), [0.18 * e.s, 0.2 * e.s, 0.11 * e.s], P.ears, k, R), cap(s.head.c, e.c, 0.09, 0.07, P.ears, 0.02)); }
      for (const t of s.tusks) { const g = sub(t.p[2], t.p[0]); out.push(ell(add(t.p[0], g, 0.45), [len(g) * 0.55, 0.07 * s.head.s, 0.07 * s.head.s], P.tusks, 0.02, along(g))); }
      if (s.f.tail > 0.1) out.push(cap(add(c, [-l * 0.8, 0, 0]), s.tail.p[0], 0.06, 0.05, P.tail), ell(s.tail.p[0], [0.12, 0.1, 0.1], P.tail, k), ell(s.tail.p[1], [0.1, 0.11, 0.09], P.tail, k), cap(s.tail.p[0], s.tail.p[1], 0.05, 0.05, P.tail));
      return { prims: out };
    },
  },
  bubbles: {
    name: 'Bubbles', detail: ['Fine foam', 'Big bubbles'],
    build(s, d, doc) {
      const base = clay(s, 0.12);
      const next = random(`${doc.look.seed}b`), top = 0.09 + 0.24 * d, small = 0.045 + 0.02 * d, balls = [], cell = new Map();
      const list = base.filter((p) => p.part !== P.tusks);
      const lo = [-1.4, 0, -1.2], hi = [2.8, 2.6, 1.2];
      for (let i = 0; i < 26000 && balls.length < 460; i++) {
        const q = lo.map((v, a) => v + (hi[a] - v) * next());
        const deep = -shapeDistance(list, q);
        if (deep < -0.015 || deep > top * 1.6) continue;
        let r = Math.min(top * (0.55 + 0.45 * next()), Math.max(deep + 0.05, small));
        for (const b of balls) { r = Math.min(r, len(sub(b.c, q)) - b.r * 0.86); if (r < small) break; }
        if (r >= small) balls.push({ c: q, r });
      }
      const part = (q) => nearestPart(list, q);
      return { prims: base, post: { type: 'core', depth: 0.05 }, after: balls.map((b) => ell(b.c, [b.r, b.r, b.r], part(b.c), 0.015)) };
    },
  },
  wire: { name: 'Wire wound', detail: ['Thin wire', 'Thick wire'], build: (s, d) => ({ prims: clay(s, 0.14), post: { type: 'wire', w: 0.05 + 0.06 * d } }) },
  slices: { name: 'Slices', detail: ['Thin slices', 'Thick slices'], build: (s, d) => ({ prims: clay(s, 0.12), post: { type: 'slices', w: 0.075 + 0.11 * d }, after: bones(s, 0.05) }) },
  lattice: { name: 'Lattice', detail: ['Small openings', 'Big openings'], build: (s, d) => ({ prims: clay(s, 0.16), post: { type: 'lattice', w: 0.22 + 0.24 * d }, after: bones(s, 0.035) }) },
  melted: {
    name: 'Soft abstract', detail: ['Small opening', 'Big opening'],
    build(s, d) {
      const calm = { ...s, tusks: [], f: { ...s.f, tail: 0, eyes: 0 }, legs: s.legs.map((g) => ({ ...g, a: [g.a[0], g.a[1], g.a[2] * 0.25], b: [g.b[0], g.b[1], g.b[2] * 0.3], r: g.r * 1.15 })), ears: s.ears.map((e) => ({ ...e, s: e.s * 0.7 })), body: { ...s.body, w: s.body.w * 0.82 } };
      const { c, l, h, w } = s.body, size = 0.18 + 0.4 * d;
      return { prims: clay(calm, Math.max(s.f.melt, 0.42)), after: [{ ...ell(add(c, [-l * 0.12, 0.02, 0]), [l * size * 1.15, h * size, w * 4], P.body, 0.16), op: 1 }] };
    },
  },
  line: {
    name: 'One line', detail: ['Thin line', 'Thick line'],
    build(s, d) {
      const r = 0.035 + 0.05 * d, { c, l, h } = s.body, H = s.head, hs = H.s, [fl, fr, bl] = s.legs, e = s.ears[0], z = 0.1;
      const p = [[bl.b[0], r, z], [bl.a[0] - 0.06, bl.a[1] * 0.75, z], add(c, [-l * 1.02, h * 0.1, 0.03]), add(c, [-l * 0.55, h * 0.95, -0.08]), add(c, [l * 0.25, h * 0.92, -0.04])];
      if (e.s > 0.2) p.push(add(H.c, [-0.3, 0.12, 0.1], hs), add(H.c, [-0.36 * e.s, -0.3 * e.s, 0.36], hs), add(H.c, [-0.05, -0.34 * e.s, 0.4], hs), add(H.c, [0.1, 0.02, 0.26], hs));
      p.push(add(H.c, [-0.04, 0.36, 0.04], hs), add(H.c, [0.24, 0.2, -0.03], hs), ...s.trunk.p.slice(1).map((q) => [...q]));
      const tip = s.trunk.p.at(-1), back = s.trunk.p.at(-2), side = [0, 0, -Math.max(0.09, r * 2.4)];
      p.push(add(add(tip, side, 0.6), sub(tip, back), 0.25), add(back, side), add(s.trunk.p[2], [-0.12, -0.02, -0.16]), add(H.c, [0.05, -0.42, -0.2], hs), [fr.a[0] + 0.02, fr.a[1] * 0.75, -0.22], [fr.b[0], r, -0.22]);
      for (const q of p) q[1] = Math.max(q[1], r);
      return { prims: tube(p, r, p.length * 7, P.body, 0).map((q) => ({ ...q, part: undefined })), base: true, parts: clay(s) };
    },
  },
};

/** Distance to one solid. Positive outside. */
export function distance(p, x, y, z) {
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
  // A cone that stands on its round end, with the point up
  const h = p.b, cos = (2 * h) / Math.hypot(p.a, 2 * h);
  return Math.max((s - (p.a * (h - v)) / (2 * h)) * cos, -v - h);
}
const soft = (a, b, k) => { if (k <= 0) return a < b ? a : b; const h = k - Math.abs(a - b); return (a < b ? a : b) - (h > 0 ? (h * h) / (4 * k) : 0); };
export { soft };
export function shapeDistance(list, q) { let d = 1e9; for (const p of list) d = soft(d, distance(p, q[0], q[1], q[2]), p.k); return d; }
export function nearestPart(list, q) { let best = 1e9, part = 0; for (const p of list) { const d = distance(p, q[0], q[1], q[2]); if (d < best) (best = d), (part = p.part); } return part; }

export const SHAPES = { ball: 'Ball', box: 'Box', tube: 'Tube', cone: 'Cone', ring: 'Ring' };
/** A shape that the user placed, as one or two solids. */
export function solids(shape, index) {
  const { kind, p, s, r = [0, 0, 0], both } = shape;
  const [cx, sx] = [Math.cos(r[0]), Math.sin(r[0])], [cy, sy] = [Math.cos(r[1]), Math.sin(r[1])], [cz, sz] = [Math.cos(r[2]), Math.sin(r[2])];
  // Columns of the Euler XYZ rotation, which three.js uses, become rows here.
  const x = [cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz], y = [-cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz], z = [sy, -sx * cy, cx * cy];
  const one = (c, X, Y, Z) => {
    const base = { c, R: axes(X, Y, Z), k: shape.soft * 0.35, part: 100 + index, op: { add: 0, cut: 1, keep: 2 }[shape.op] };
    const [a, b, d] = s.map((v) => Math.max(0.02, Math.abs(v)));
    if (kind === 'ball') return { ...base, t: ELL, a, b, d };
    if (kind === 'box') return { ...base, t: BOX, a, b, d, q: Math.min(a, b, d) * 0.12 };
    if (kind === 'tube') return { ...base, t: CYL, a: (a + d) / 2, b, q: Math.min(a, b, d) * 0.1 };
    if (kind === 'cone') return { ...base, t: CONE, a: (a + d) / 2, b };
    return { ...base, t: TOR, a: (a + d) / 2, b: b * 0.35 };
  };
  const flip = (v) => [v[0], v[1], -v[2]];
  const list = [one(p, x, y, z)];
  if (both && Math.abs(p[2]) > 0.01) list.push(one(flip(p), flip(x), flip(y), flip(z)));
  return list;
}

/** Everything the mesher needs to know about a document. */
export function plan(doc, help = {}) {
  const s = derive(doc), style = STYLES[doc.style] ?? STYLES.clay, d = doc.look.detail ?? 0.5;
  const built = style.build(s, d, doc);
  const before = [...built.prims], after = [...(built.after ?? [])];
  if (s.f.hole > 0.05 && doc.style !== 'melted' && doc.style !== 'stone' && doc.style !== 'line') {
    const { c, l, h, w } = s.body;
    after.push({ ...ell(add(c, [-l * 0.1, 0.02, 0]), [l * 0.42 * s.f.hole, h * 0.42 * s.f.hole, w * 4], P.body, 0.12), op: 1 });
  }
  let cut = false;
  (doc.shapes ?? []).forEach((shape, i) => {
    if (shape.off) return;
    if (shape.op !== 'add') cut = true;
    (cut ? after : before).push(...solids(shape, i));
  });
  if (help.bones) after.push(...bones(s, 0.05)); // rods that join loose pieces
  const all = [...before, ...after.filter((p) => p.op === 0)];
  const lo = [1e9, 0, 1e9], hi = [-1e9, 0, -1e9];
  for (const p of all) {
    const far = p.t === CAP ? 0 : p.t === TOR ? p.a + p.b : Math.hypot(p.a, p.b, p.d ?? p.a);
    for (const [c, r] of p.t === CAP ? [[p.c, p.a], [p.e, p.b]] : [[p.c, far]]) for (let a = 0; a < 3; a++) (lo[a] = Math.min(lo[a], c[a] - r)), (hi[a] = Math.max(hi[a], c[a] + r));
  }
  if (doc.base === true || help.com || (built.base && doc.base !== false)) {
    // A low plate for elephants that would not stand by themselves.
    const c = [(lo[0] + hi[0]) / 2, 0.02, (lo[2] + hi[2]) / 2], a = Math.max(0.3, (hi[0] - lo[0]) * 0.36), b = Math.max(0.24, (hi[2] - lo[2]) * 0.4);
    const feet = s.legs.map((g) => g.b), mid = help.com?.[0] ?? c[0];
    const x0 = Math.min(mid - 0.3, ...feet.map((q) => q[0] - 0.2)), x1 = Math.max(mid + 0.3, ...feet.map((q) => q[0] + 0.24)), side = Math.max(0.36, b, Math.abs(help.com?.[2] ?? 0) + 0.25);
    after.push(box([(x0 + x1) / 2, 0.025, 0], [Math.max((x1 - x0) / 2, a * 0.5), 0.045, side], 0.03, P.legs));
    lo[0] = Math.min(lo[0], x0 - 0.2, c[0] - a); hi[0] = Math.max(hi[0], x1 + 0.2);
    lo[2] = Math.min(lo[2], -side - 0.1); hi[2] = Math.max(hi[2], side + 0.1);
  }
  const bumps = doc.look.chance > 0.05 && ['clay', 'facet', 'melted'].includes(doc.style) ? doc.look.chance * 0.03 : 0;
  return { plate: doc.base === true || Boolean(help.com) || Boolean(built.base && doc.base !== false), skeleton: s, before, after, post: built.post, bumps, lo, hi, parts: built.parts ?? clay(s, 0.1), facets: style.facets?.(d), voxel: style.voxel?.(d) };
}
