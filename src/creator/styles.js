// Styles are ways of building, not filters: each one turns the same skeleton into its own solids.
// A builder may get only some of the parts, because every part can have its own style.
import { add, sub, unit, cross, curve, len, random, clamp, only, PARTS } from './skeleton.js';
import { put } from './posing.js';
import { blind } from './blind.js';
import { lifelike } from './nature.js';
import { TWINS } from './volume.js';
import { ELL, CAP, BOX, CYL, TOR, CONE, GEM, FLAT, SPRING, TWIN, distance, toAll, nearestPart } from './solids.js';

export const P = Object.fromEntries(PARTS.map((n, i) => [n, i]));
const I = [1, 0, 0, 0, 1, 0, 0, 0, 1];
/** Rows are the local axes, so that R times a world offset gives local coordinates. */
export const axes = (x, y, z) => [...x, ...y, ...z];
const side = (d, near) => { const x = unit(d); let z = sub(near, x.map((v) => v * (x[0] * near[0] + x[1] * near[1] + x[2] * near[2]))); if (len(z) < 1e-3) z = Math.abs(x[1]) < 0.9 ? cross(x, [0, 1, 0]) : [1, 0, 0]; return unit(z); };
/** The first axis runs along d. */
export const along = (d, near = [0, 0, 1]) => { const x = unit(d), z = side(d, near); return axes(x, unit(cross(z, x)), z); };
/** The second axis runs along d: for tubes, discs and crystals. */
export const upright = (d, near = [0, 0, 1]) => { const y = unit(d), z = side(d, near); return axes(unit(cross(y, z)), y, z); };

export const ell = (c, r, part, k = 0, R = I) => ({ t: ELL, c, R, a: r[0], b: r[1], d: r[2], k, part, op: 0 });
const ball = (c, r, part, k = 0) => ell(c, [r, r, r], part, k);
export const cap = (a, b, ra, rb, part, k = 0) => ({ t: CAP, c: a, e: b, a: ra, b: rb, k, part, op: 0 });
export const box = (c, h, round, part, k = 0, R = I) => ({ t: BOX, c, R, a: h[0], b: h[1], d: h[2], q: Math.min(round, ...h.map((v) => v * 0.95)), k, part, op: 0 });
export const cyl = (c, r, h, part, R = I, round = 0.018, k = 0) => ({ t: CYL, c, R, a: r, b: h, q: Math.min(round, r * 0.9, h * 0.9), k, part, op: 0 });
export const hoop = (c, r, t, part, R = I) => ({ t: TOR, c, R, a: r, b: t, k: 0, part, op: 0 });
const gem = (c, r, h, part, R) => ({ t: GEM, c, R, a: r, b: h, d: r, k: 0, part, op: 0 });
export const flat = (kind, c, w, h, d, part, R) => ({ t: FLAT, kind, c, R, a: w, b: h, d, k: 0, part, op: 0 });
export const cut = (p) => ({ ...p, op: 1 });
export const tube = (p, r, n, part, k = 0) => { const [c, rr] = curve(p, n, Array.isArray(r) ? r : p.map(() => r)); return c.slice(1).map((q, i) => cap(c[i], q, rr[i], rr[i + 1], part, i ? 0 : k)); };
const mixp = (a, b, t) => add(a, sub(b, a), t);
/** Stations along a curve at a distance that depends on the thickness there. */
function beads(p, r, gap) {
  const [c, rr] = curve(p, 90, r), out = [{ p: c[0], r: rr[0], d: unit(sub(c[1], c[0])) }];
  c.forEach((q, i) => { const last = out.at(-1); if (i && len(sub(q, last.p)) > (last.r + rr[i]) * 0.5 * gap) out.push({ p: q, r: rr[i], d: unit(sub(q, c[i - 1])) }); });
  return out;
}
const seen = (e) => e.s > 0.12;

const of = (tone, list) => list.map((p) => ({ ...p, tone }));
/** An African ear: broad above, drawn out to a point below. */
function ear(e, k) {
  const R = axes(e.dir, e.up, e.n), t = Math.max(0.045, 0.052 * e.s) * (e.fat ?? 1), at = (x, y) => add(add(e.c, e.dir, x * e.s), [0, y * e.s, 0]);
  return EARS[e.shape ?? 'african'].map(([x, y, a, b], i) => ell(at(x, y), [a * e.s, b * e.s, t * (1 - 0.05 * i)], P.ears, i ? 0.1 : k, R));
}
/** Ear shapes as ovals: place, half width, half height. */
export const EARS = {
  african: [[0, 0.07, 0.34, 0.35], [-0.05, -0.17, 0.23, 0.27]], asian: [[-0.03, 0.1, 0.27, 0.22], [-0.06, -0.12, 0.17, 0.24]], round: [[0.02, 0, 0.35, 0.35]],
  leaf: [[0.0, 0.0, 0.3, 0.19], [0.24, 0.02, 0.26, 0.11]], butterfly: [[0.02, 0.2, 0.31, 0.23], [0, -0.2, 0.25, 0.22]], bat: [[-0.04, 0.05, 0.23, 0.26], [0.06, 0.34, 0.1, 0.24]], cat: [[0.0, 0.0, 0.26, 0.2], [-0.02, 0.2, 0.17, 0.2], [-0.05, 0.4, 0.07, 0.16]],
};

// Each limb with its own direction, so that wire, slices and peel can run around it.
const lineOf = (p, r) => { const [c] = curve(p, 16, r), run = [0]; for (let i = 1; i < c.length; i++) run.push(run[i - 1] + len(sub(c[i], c[i - 1]))); return { points: c.flat(), run }; };
const axisOf = (c, d) => { const x = unit(d), u = side(x, [0, 0, 1]); return { c, d: x, u, v: unit(cross(x, u)) }; };
function limbs(s, melt = 0.14) {
  const out = [], one = (part, extra) => only(s, [part], extra);
  if (s.body) out.push({ part: 'body', prims: clay(one('body'), melt), frame: axisOf(s.core.c, [1, 0, 0]) });
  for (const h of s.heads) out.push({ part: 'head', prims: clay({ ...one('head'), heads: [h], eyes: h.eyes }, 0.1), frame: axisOf(h.c, add(h.fwd, [0, -0.35, 0])) });
  for (const t of s.trunks) out.push({ part: 'trunk', prims: tube(t.p, t.r, 28, P.trunk), frame: lineOf(t.p, t.r) });
  for (const g of s.legs) out.push({ part: 'legs', prims: clay({ ...one('legs'), legs: [g] }, 0), frame: axisOf([g.b[0], 0, g.b[2]], sub(g.a, [g.b[0], 0, g.b[2]])) });
  for (const e of s.ears) if (seen(e)) out.push({ part: 'ears', prims: ear(e, 0), frame: { ...axisOf(e.base, e.n), point: true }, ear: e });
  if (s.tail) out.push({ part: 'tail', prims: tube(s.tail.p, s.tail.r, 10, P.tail), frame: lineOf(s.tail.p, [1, 1, 1]) });
  const rest = s.tusks.length ? clay(one('tusks')) : [];
  if (rest.length) out.push({ part: 'tusks', prims: rest });
  return out;
}

/** A rounded edge all the way around each ear, for styles with holes. */
const rims = (s) => s.ears.filter(seen).flatMap((e) => {
  const oval = (x0, y0, a, b, u, v) => { const A = (u / a) ** 2 + (v / b) ** 2, B = (-2 * x0 * u) / a ** 2 - (2 * y0 * v) / b ** 2, C = (x0 / a) ** 2 + (y0 / b) ** 2 - 1, D = B * B - 4 * A * C; return D > 0 ? (-B + Math.sqrt(D)) / (2 * A) : 0; };
  const p = Array.from({ length: 21 }, (_, i) => { const a = (i / 20) * Math.PI * 2, u = Math.cos(a), v = Math.sin(a), r = Math.max(0.1, ...EARS[e.shape ?? 'african'].map((o) => oval(...o, u, v))) * 0.95 * e.s; return add(add(e.c, e.dir, u * r), [0, v * r, 0]); });
  return tube(p, 0.034, 40, P.ears);
});

/** The full, soft elephant. Many styles start from it. */
export function clay(s, melt = s.f.melt) {
  const out = [], { c, l, h, w } = s.core;
  if (s.body) {
    out.push(ell(c, [l, h, w], P.body));
    for (const n of s.allHeads ?? s.heads) { const f = Math.cos(n.turn) < -0.5 ? -1 : 1; out.push(cap(add(c, [l * 0.55 * f, h * 0.25, 0]), add(n.c, n.fwd, -0.12 * n.s), h * 0.62, 0.27 * n.s, P.body, melt)); }
  }
  for (const n of s.heads) out.push(ell(n.c, [0.36 * n.s, 0.37 * n.s, 0.32 * n.s], P.head, melt, axes(n.fwd, [0, 1, 0], cross(n.fwd, [0, 1, 0]))));
  for (const g of s.legs) out.push(cap(g.a, g.b, g.r, g.r * 0.98, P.legs, s.odd.legs > 3 ? Math.min(melt, 0.07) : melt), ell([g.b[0], 0.05, g.b[2]], [g.r * 1.16, 0.1, g.r * 1.16], P.legs, 0.07));
  for (const t of s.trunks) out.push(...tube(t.p, t.r, 28, P.trunk, Math.min(melt, 0.3) * 0.8));
  for (const e of s.ears) if (seen(e)) out.push(...ear(e, Math.min(melt * 0.35, 0.14)));
  for (const t of s.tusks) out.push(...tube(t.p, [t.r, t.r * 0.8, t.r * 0.42], 14, P.tusks, 0.04));
  if (s.tail) out.push(...tube(s.tail.p, [s.tail.r * 1.15, s.tail.r * 0.8, s.tail.r * 0.6], 10, P.tail, 0.08), ell(s.tail.p[2], [s.tail.r * 1.15, s.tail.r * 2, s.tail.r * 1.15], P.tail, 0.05));
  for (const e of s.eyes) out.push(ball(e.c, e.r, P.head, 0.012));
  return out;
}

/** Thin rods through the middle of everything: they hold loose pieces together for printing. */
export function bones(s, r) {
  const { c, l } = s.core, neck = add(c, [l * 0.4, 0.05, 0]), out = [];
  if (s.body) { out.push(cap(add(c, [-l * 0.75, 0, 0]), neck, r, r, P.body)); for (const n of s.allHeads ?? s.heads) out.push(cap(Math.cos(n.turn) < -0.5 ? add(c, [-l * 0.4, 0.05, 0]) : neck, n.c, r, r, P.body)); }
  for (const t of s.trunks) out.push(cap(add(t.p[0], sub(t.p[0], t.p[1]), 0.8), t.p[0], r, r, P.trunk), ...tube(t.p, t.r.map((v) => v * 0.7), 12, P.trunk));
  for (const g of s.legs) out.push(cap([g.a[0] * 0.9 + c[0] * 0.1, c[1], g.a[2] * 0.5], g.b, r, r, P.legs));
  for (const e of s.ears) if (seen(e)) out.push(cap(e.from, e.c, r * 0.8, r * 0.7, P.ears));
  for (const t of s.tusks) out.push(cap(t.from, t.p[0], r * 0.8, t.r, P.tusks), ...tube(t.p, [t.r * 0.8, t.r * 0.7, t.r * 0.4], 5, P.tusks));
  if (s.tail) out.push(cap(c, s.tail.p[0], r, s.tail.r * 0.8, P.tail), ...tube(s.tail.p, s.tail.r * 0.8, 4, P.tail));
  return out;
}

/** Points spread over the surface of a list of solids, with the direction that points outwards. */
function surface(list, count, gap, next, low = 0.12) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], out = [];
  for (const p of list) for (const q of p.t === CAP ? [p.c, p.e] : [p.c]) { const r = p.t === CAP ? Math.max(p.a, p.b) : Math.max(p.a, p.b, p.d ?? 0); for (let a = 0; a < 3; a++) (lo[a] = Math.min(lo[a], q[a] - r)), (hi[a] = Math.max(hi[a], q[a] + r)); }
  // Spots are kept in small boxes, so that only the neighbours are compared. When it is full, stop looking.
  const boxes = new Map(), key = (x, y, z) => x + 512 * (y + 512 * z), at = (q) => q.map((v) => Math.floor(v / gap) + 200);
  const taken = (q) => { const [x, y, z] = at(q); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const o of boxes.get(key(x + a, y + b, z + c)) ?? []) if (len(sub(o, q)) < gap) return true; return false; };
  for (let i = 0, idle = 0; i < count * 60 && out.length < count && idle < 6000; i++, idle++) {
    let q = lo.map((v, a) => v + (hi[a] - v) * next());
    const d = toAll(list, q);
    if (Math.abs(d) > 0.16) continue;
    const e = 0.01, n = unit([0, 1, 2].map((a) => { const o = [0, 0, 0]; o[a] = e; return toAll(list, add(q, o)) - toAll(list, sub(q, o)); }));
    if (len(n) < 0.5) continue; // the middle of something thin: no side is nearer
    q = add(q, n, -d);
    if (q[1] < low || taken(q)) continue;
    const box = key(...at(q));
    boxes.has(box) ? boxes.get(box).push(q) : boxes.set(box, [q]);
    out.push({ q, n });
    idle = 0;
  }
  return out;
}

/** What makes the plain body an elephant's: shoulders, hips, two domes on the head, a lower lip and toes. */
function flesh(s, toes = true) {
  const out = [], { c, l, h, w } = s.core;
  if (s.body) out.push(ell(add(c, [-l * 0.62, h * 0.12, 0]), [l * 0.42, h * 0.86, w * 0.86], P.body, 0.2), ell(add(c, [l * 0.42, h * 0.16, 0]), [l * 0.4, h * 0.9, w * 0.84], P.body, 0.2), ell(add(c, [-l * 0.05, -h * 0.3, 0]), [l * 0.72, h * 0.78, w * 0.8], P.body, 0.2));
  for (const n of s.heads) { const z = cross(n.fwd, [0, 1, 0]), at = (x, y, k) => add(add(add(n.c, n.fwd, x * n.s), [0, y * n.s, 0]), z, k * n.s); for (const k of [1, -1]) out.push(ell(at(-0.02, 0.24, 0.1 * k), [0.17, 0.17, 0.14].map((v) => v * n.s), P.head, 0.1)); out.push(cap(at(0.12, -0.26, 0), at(0.31, -0.4, 0), 0.1 * n.s, 0.05 * n.s, P.head, 0.07)); }
  if (toes && s.feet === 'plain') for (const g of s.legs) for (const a of [-0.75, 0, 0.75]) out.push(ell([g.b[0] + Math.cos(a) * g.r * 1.08, 0.055, g.b[2] + Math.sin(a) * g.r * 1.08], [0.032, 0.05, 0.036], P.legs, 0.012));
  return out;
}
/** A shallow hollow in the front of each ear. */
const dish = (s) => s.ears.filter((e) => seen(e) && ['african', 'round'].includes(e.shape ?? 'african')).map((e) => cut(ell(add(add(e.c, e.n, 0.125 * Math.max(0.8, e.s)), [0, 0.03 * e.s, 0]), [0.25 * e.s, 0.29 * e.s, 0.1 * Math.max(0.8, e.s)], P.ears, 0.04, axes(e.dir, e.up, e.n))));

export const STYLES = {
  clay: { name: 'Clay', detail: ['Smooth', 'Wrinkled'], build: (s, d) => ({ prims: [...clay(s), ...flesh(s)], after: dish(s), post: d > 0.03 ? { type: 'skin', w: 0.085, amp: 0.024 * d, lines: s.trunks.map((t) => ({ ...lineOf(t.p, t.r), fat: Math.max(...t.r) })) } : undefined }) },
  facet: { name: 'Low poly', detail: ['Fewer planes', 'More planes'], facets: (d) => Math.round(84 * 14 ** d), build: (s) => ({ prims: [...clay(s, Math.min(s.f.melt, 0.3)), ...flesh(s, false)] }) },
  deco: {
    name: 'Art Deco', detail: ['Fewer steps', 'More steps'],
    build(s, d) {
      const n = 2 + Math.round(d * 4), out = [], r = 0.022, { c, l, h, w } = s.core;
      const after = [];
      if (s.body) {
        // A stepped roof on a long, streamlined block with three speed lines
        for (let i = 0; i < n; i++) { const t = i / n; out.push(box(add(c, [-l * 0.1 - 0.015 * i, h * (0.02 + t * 0.12), 0]), [l * (0.9 - t * 0.26), h * (0.74 + 0.24 * t), w * (0.86 - t * 0.5)], r, P.body)); }
        for (const y of [-0.12, -0.3, -0.48]) for (const z of [1, -1]) after.push(cut(box([c[0] - l * 0.1, c[1] + y * h, w * 0.87 * z], [l * 1.2, h * 0.035, 0.035], 0.004, P.body)));
        for (const q of s.allHeads ?? s.heads) { const from = add(c, [l * 0.6 * (Math.cos(q.turn) < -0.5 ? -1 : 1), 0, 0]), g = sub(q.c, from); out.push(box(add(from, g, 0.5), [len(g) / 2 + 0.12, 0.27 * q.s, 0.2], r, P.body, 0, along(g))); }
      }
      for (const q of s.heads) { const R = along(add(q.fwd, [0, -0.22, 0])); out.push(box(q.c, [0.32 * q.s, 0.32 * q.s, 0.24 * q.s], r, P.head, 0, R), box(add(q.c, [0, 0.09, 0], q.s), [0.26 * q.s, 0.32 * q.s, 0.16 * q.s], r, P.head, 0, R)); }
      const m = 4 + Math.round(d * 5);
      for (const t of s.trunks) { const [tp, tr] = curve(t.p, m, t.r); for (let i = 0; i < m; i++) { const g = sub(tp[i + 1], tp[i]); out.push(box(add(tp[i], g, 0.5), [len(g) * 0.5 + tr[i] * 0.55, tr[i] * 0.95, tr[i] * 0.95], r, P.trunk, 0, along(g))); } }
      // Ears like a sunburst: rays that step back from the middle one
      for (const e of s.ears) if (seen(e)) { const m = 2 + Math.round(d * 2); for (let i = -m; i <= m; i++) { const a = (i / m) * 1.12, v = add(e.dir.map((x) => x * Math.cos(a)), [0, 1, 0], Math.sin(a)), long = (0.62 - 0.05 * Math.abs(i)) * e.s, u = unit(cross(e.n, v)); out.push(box(add(add(e.base, v, long / 2), e.n, 0.02 * (m - Math.abs(i))), [long / 2, (0.4 * e.s) / m, 0.034], 0.008, P.ears, 0, axes(unit(v), u, e.n))); } out.push(cyl(add(e.base, e.n, 0.02), 0.15 * e.s, 0.05 + 0.02 * m, P.ears, upright(e.n)), cap(e.from, e.base, 0.12, 0.1, P.ears)); }
      for (const g of s.legs) for (let i = 0; i < n; i++) { const t = i / Math.max(1, n - 1), top = mixp(g.b, g.a, 0.25 + 0.75 * t), y = (g.a[1] + 0.08) * (0.3 + 0.7 * t); out.push(box([top[0], y / 2, top[2]], [g.r * (1.16 - 0.4 * t), y / 2, g.r * (1.08 - 0.34 * t)], r, P.legs)); }
      for (const t of s.tusks) out.push(...tube(t.p, [t.r, t.r * 0.8, t.r * 0.42], 4, P.tusks));
      if (s.tail) for (let i = 0; i < 3; i++) out.push(box(mixp(s.tail.p[0], s.tail.p[2], 0.16 + 0.32 * i), [0.055 - 0.008 * i, 0.115, 0.055 - 0.008 * i], 0.01, P.tail, 0, along(sub(s.tail.p[2], s.tail.p[0])).length ? upright(sub(s.tail.p[2], s.tail.p[0])) : I));
      return { prims: out, after };
    },
  },
  stone: {
    name: 'Monolith', detail: ['Sharp', 'Round'],
    build(s, d, doc) {
      const q = 0.02 + 0.2 * d, { c, l, h, w } = s.core, top = c[1] + h * 1.02, out = [], after = [];
      // In a pose the block needs legs of its own
      if (s.body && s.posed) out.push(box(c, [l * 0.92, h * 0.98, w * 0.7], q, P.body));
      else if (s.body) {
        out.push(box([c[0], top / 2, 0], [l * 0.92, top / 2, w * 0.7], q, P.body));
        const [a, , b] = s.corners, gap = Math.max(0.1, (a.b[0] - b.b[0]) / 2 - a.r * 1.4);
        if (s.odd.legs > 1) after.push(cut(box([(a.b[0] + b.b[0]) / 2, -0.1, 0], [gap, c[1] * 0.62, 3], gap * 0.95, P.legs, 0.03)));
      }
      // Square legs, built along the bent line at once
      if (s.posed) for (const g of s.legs) { const n = 26, H = g.a[1] + 0.12, p = Array.from({ length: n + 1 }, (_, i) => put(s, P.legs, [g.a[0], (H * i) / n, g.a[2]])), v = g.r * 1.08; for (let i = 0; i < n; i++) { const e = sub(p[i + 1], p[i]); out.push({ ...box(add(p[i], e, 0.5), [len(e) * 0.5 + (i ? v * 0.2 : 0.01), v, v], Math.min(q, v * 0.7), P.legs, i ? 0.012 : 0, along(e)), set: true }); } }
      else if (!s.body) for (const g of s.legs) out.push(box([(g.a[0] + g.b[0]) / 2, g.a[1] / 2, g.b[2]], [g.r * 1.1, g.a[1] / 2 + 0.1, g.r * 1.1], q, P.legs));
      if (s.posed) for (const n of s.heads) { const R = axes(n.fwd, [0, 1, 0], cross(n.fwd, [0, 1, 0])), from = add(c, [l * 0.5 * (Math.cos(n.turn) < -0.5 ? -1 : 1), h * 0.2, 0]), g = sub(n.c, from); out.push(box(add(n.c, n.fwd, 0.02), [0.33 * n.s, 0.31 * n.s, w * 0.6], q, P.head, 0, R), box(add(from, g, 0.45), [len(g) * 0.55, 0.24 * n.s, w * 0.5], q, P.body, 0, along(g))); }
      else for (const n of s.heads) { const from = [c[0], n.c[1], 0], g = sub(n.c, from); out.push(box(add(from, g, 0.6), [len(g) * 0.45 + 0.24 * n.s, 0.3 * n.s, w * 0.62], q, P.head, 0, along(g))); }
      // A square trunk with the same edges as the block
      for (const t of s.trunks) { const r = Math.max(...t.r) * 0.9, [p, rr] = curve(t.p, 40, t.r.map((v) => (v + r) / 2)); for (let i = 0; i < 40; i++) { const g = sub(p[i + 1], p[i]); out.push(box(add(p[i], g, 0.5), [len(g) * 0.5 + rr[i] * 0.2, rr[i], rr[i]], Math.min(q, rr[i] * 0.7), P.trunk, i ? 0.012 : 0.05, along(g))); } }
      if ((doc.more?.eyes?.kind ?? 'plain') === 'plain') for (const n of s.heads) for (const e of n.eyes) after.push(cut(cyl(add(e.c, n.fwd, -0.13 * n.s), Math.max(0.055, e.r), 0.1, P.head, upright(cross(n.fwd, [0, 1, 0])), 0.004)));
      for (const e of s.ears) if (seen(e)) out.push(cap(e.from, add(e.base, e.dir, 0.05), 0.12, 0.05, P.ears), box(add(e.c, e.dir, 0.03), [0.32 * e.s, 0.37 * e.s, 0.055], Math.min(q, 0.1), P.ears, 0, axes(e.dir, e.up, e.n)));
      return { prims: out, after };
    },
  },
  blocks: { name: 'Blocks', detail: ['Small blocks', 'Big blocks'], voxel: (d) => 0.055 + 0.13 * d * d, build: (s, d) => ({ prims: clay(s, 0.1), post: { type: 'blocks', w: 0.055 + 0.13 * d * d } }) },
  balloon: {
    name: 'Balloon', detail: ['Few bubbles', 'Many bubbles'],
    build(s, d) {
      const k = 0.045, out = [], { c, l, h, w } = s.core, n = 2 + Math.round(d * 3), step = (2 * l) / n;
      if (s.body) { for (let i = 0; i < n; i++) out.push(ell(add(c, [-l + step * (i + 0.5), 0, 0]), [step * 0.66, h * 0.78, w * 0.8], P.body, k)); for (const q of s.allHeads ?? s.heads) out.push(cap(add(c, [l * 0.6 * (Math.cos(q.turn) < -0.5 ? -1 : 1), 0, 0]), q.c, 0.12, 0.12, P.body, k)); }
      for (const q of s.heads) out.push(ell(q.c, [0.31, 0.34, 0.31].map((v) => v * q.s), P.head, k));
      // Bubbles as wide as the trunk, placed so that each one touches the next.
      for (const t of s.trunks) { let from = t.p[0]; for (const b of beads(t.p, t.r, 1.5)) { const r = Math.max(b.r * 1.02, 0.075); out.push(ball(b.p, r, P.trunk, k), cap(from, b.p, r * 0.45, r * 0.45, P.trunk, 0.02)); from = b.p; } }
      for (const g of s.legs) { const m = 2 + Math.round(d * 2), high = g.a[1] + 0.05; for (let i = 0; i < m; i++) { const t = (i + 0.5) / m, q = mixp(g.b, g.a, t); out.push(ell([q[0], high * t, q[2]], [g.r * 1.02, (high / m) * 0.62, g.r * 1.02], P.legs, k)); } out.push(cap(g.a, g.b, g.r * 0.5, g.r * 0.5, P.legs, 0.02)); }
      for (const e of s.ears) if (seen(e)) { const R = axes(e.dir, e.up, e.n); out.push(ell(add(e.c, [0, 0.15 * e.s, 0]), [0.24 * e.s, 0.26 * e.s, 0.13 * e.s], P.ears, k, R), ell(add(e.c, [0, -0.2 * e.s, 0]), [0.18 * e.s, 0.2 * e.s, 0.11 * e.s], P.ears, k, R), cap(e.from, e.c, 0.09, 0.07, P.ears, 0.02)); }
      for (const t of s.tusks) { const g = sub(t.p[2], t.p[0]); out.push(ell(add(t.p[0], g, 0.45), [len(g) * 0.55, 0.07, 0.07], P.tusks, 0.02, along(g))); }
      if (s.tail) out.push(cap(add(c, [-l * 0.8, 0, 0]), s.tail.p[0], 0.06, 0.05, P.tail), ell(s.tail.p[0], [0.12, 0.1, 0.1], P.tail, k), ell(s.tail.p[1], [0.1, 0.11, 0.09], P.tail, k), cap(s.tail.p[0], s.tail.p[1], 0.05, 0.05, P.tail));
      return { prims: out };
    },
  },
  bubbles: {
    name: 'Bubbles', detail: ['Fine foam', 'Big bubbles'],
    build(s, d, doc) {
      const base = clay(s, 0.12), next = random(`${doc.look.seed}b`), top = 0.1 + 0.17 * d, small = 0.034 + 0.02 * d, balls = [], list = base.filter((p) => p.part !== P.tusks);
      if (!list.length) return { prims: base };
      const spots = surface(list, 2600, small * 0.55, next, 0);
      // Big bubbles first, then ever smaller ones into the gaps, until no skin is left.
      for (let r = top; r > small * 0.9; r *= 0.72) for (const { q, n } of spots) {
        const c = add(q, n, -r * 0.45), a = r * (0.86 + 0.28 * next());
        if (c[1] < a * 0.5 || (a > small * 1.7 && toAll(list, add(q, n, -r)) > -r * 0.42)) continue; // too fat for a thin limb
        if (balls.some((b) => len(sub(b.c, c)) < (b.r + a) * 0.8)) continue;
        balls.push({ c, r: a });
        if (balls.length > 900) break;
      }
      return { prims: base, post: { type: 'core', depth: 0.012 }, after: balls.map((b) => ball(b.c, b.r, nearestPart(list, b.c), 0.012)) };
    },
  },
  wire: {
    name: 'Wire wound', detail: ['Thin wire', 'Thick wire'],
    build: (s, d) => ({ groups: limbs(s).map((g) => ({ before: g.prims, post: g.frame && { type: 'wire', w: (0.05 + 0.06 * d) * (g.part === 'tail' || g.part === 'trunk' ? 0.85 : 1), frame: g.frame } })) }),
  },
  slices: {
    name: 'Slices', detail: ['Thin slices', 'Thick slices'],
    build: (s, d) => ({ groups: limbs(s).map((g) => ({ before: g.prims, post: g.frame && g.part !== 'tail' && { type: 'slices', w: (0.075 + 0.11 * d) * (g.part === 'trunk' ? 0.8 : 1), frame: g.frame } })), after: [...bones(s, 0.05), ...s.ears.filter(seen).map((e) => cap(e.from, add(e.base, e.dir, 0.54 * e.s), 0.05, 0.03, P.ears))] }),
  },
  lattice: { name: 'Lattice', detail: ['Small openings', 'Big openings'], build: (s, d) => ({ prims: clay(s, 0.16), post: { type: 'lattice', w: 0.22 + 0.24 * d }, after: [...bones(s, 0.035), ...rims(s)] }) },
  melted: {
    name: 'Soft abstract', detail: ['Small opening', 'Big opening'],
    build(s, d) {
      // Two calm legs, a lean body, ears that flow back like fins
      const calm = { ...s, tusks: [], eyes: [], tail: null, legs: s.legs.map((g) => ({ ...g, a: [g.a[0], g.a[1], g.a[2] * 0.15], b: [g.b[0], g.b[1], g.b[2] * 0.2], r: g.r * 0.92 })), ears: s.ears.map((e) => { const dir = unit([e.dir[0] * 1.5, 0.12, e.dir[2] * 0.7]), k = e.s * 0.86; return { ...e, dir, n: unit(cross(dir, cross(e.n, dir))), s: k, fat: 1.9, c: add(e.base, dir, 0.24 * k) }; }), heads: s.heads.map((n) => ({ ...n, s: n.s * 0.9 })) };
      if (s.body) calm.body = calm.core = { ...s.core, w: s.core.w * 0.74, h: s.core.h * 0.94 };
      const { c, l, h, w } = s.core, size = 0.18 + 0.4 * d;
      return { prims: clay(calm, Math.max(s.f.melt, 0.4)), after: s.body ? [cut(ell(add(c, [-l * 0.12, 0.02, 0]), [l * size * 1.15, h * size, w * 4], P.body, 0.16))] : [] };
    },
  },
  line: {
    name: 'One line', detail: ['Thin line', 'Thick line'],
    build(s, d) {
      const r = 0.035 + 0.05 * d, { c, l, h } = s.core, out = [];
      const T = (p, part) => { for (const q of p) q[1] = Math.max(q[1], r); return tube(p, r, p.length * 7, part); };
      if (!(s.body && s.heads.length && s.trunks.length && s.legs.length)) {
        // A few parts only: each becomes its own loop of line.
        if (s.body) out.push(...T([[-1, 0, 0], [-0.7, 0.8, 0], [0.3, 1, 0], [1, 0.3, 0], [0.5, -0.7, 0], [-0.5, -0.8, 0], [-1, 0, 0]].map((q) => add(c, [q[0] * l, q[1] * h, q[2]])), P.body));
        for (const t of s.trunks) out.push(...T(t.p.map((q) => [...q]), P.trunk));
        for (const g of s.legs) out.push(cap(g.a, [g.b[0], r, g.b[2]], r, r, P.legs));
        for (const n of s.heads) out.push(hoop(n.c, 0.28 * n.s, r, P.head, upright(cross(n.fwd, [0, 1, 0]))), cap(c, n.c, r, r, P.head));
        for (const e of s.ears) if (seen(e)) out.push(hoop(e.c, 0.3 * e.s, r, P.ears, upright(e.n)), cap(e.from, e.base, r, r, P.ears));
        for (const t of s.tusks) out.push(cap(t.from, t.p[0], r, r, P.tusks), ...tube(t.p, r * 0.8, 6, P.tusks));
        if (s.tail) out.push(...tube(s.tail.p, r, 6, P.tail));
        return { prims: out };
      }
      // One closed line: tail, back, ear, head, trunk, mouth, down one front leg and up the other, belly, hind legs.
      const [fl, fr, bl, br] = s.corners, p = [], to = (part, list) => (s.posed ? list.map((q) => put(s, part, q)) : list);
      const step = (a, b) => [[a.a[0], a.a[1] * 0.92, a.a[2]], [a.b[0] - 0.03, 0.2, a.b[2]], [a.b[0] + 0.05, r, a.b[2] * 0.8], [b.b[0] + 0.05, r, b.b[2] * 0.8], [b.b[0] - 0.03, 0.2, b.b[2]], [b.a[0], b.a[1] * 0.92, b.a[2]]];
      const bent = (a, b) => [...[0.92, 0.6, 0.35, 0.12].map((y) => put(s, P.legs, [a.a[0], a.a[1] * y, a.a[2]])), put(s, P.legs, [a.b[0] + 0.05, r, a.b[2] * 0.95]), put(s, P.legs, [b.b[0] + 0.05, r, b.b[2] * 0.95]), ...[0.12, 0.35, 0.6, 0.92].map((y) => put(s, P.legs, [b.a[0], b.a[1] * y, b.a[2]]))];
      const stepped = s.posed ? bent : step;
      const back = [add(c, [-l * 1.0, h * 0.25, 0]), add(c, [-l * 0.62, h * 0.92, 0]), add(c, [0, h * 1.02, 0]), add(c, [l * 0.5, h * 0.86, 0.02])];
      const go = (H) => {
        const hs = H.s, e = H.ears[0], zz = cross(H.fwd, [0, 1, 0]).map((v) => -v), at = (x, y, k) => add(add(add(H.c, H.fwd, x * hs), [0, y * hs, 0]), zz, k * hs), t = H.trunks[0].p, w = [];
        const E = e?.s > 0.2 ? e.s : 0;
        // The ear is a loop that the line draws on its way to the forehead.
        if (E) w.push(at(-0.2, 0.26, 0.1), at(-0.42 * E, 0.2 * E, 0.3), at(-0.6 * E, -0.1 * E, 0.42), at(-0.4 * E, -0.46 * E, 0.42), at(-0.12, -0.28 * E, 0.34), at(-0.04, 0.05, 0.26), at(-0.08, 0.3, 0.1));
        w.push(at(0.06, 0.37, 0), at(0.28, 0.2, -0.02), ...t.slice(1).map((q) => [...q]));
        // Back along the inner side of the trunk
        const inner = t.map((q, i) => { const g = unit(sub(t[Math.min(i + 1, t.length - 1)], t[Math.max(i - 1, 0)])), n = unit(cross(g, zz)); return add(q, n, -Math.max(0.12, H.trunks[0].r[i] * 1.5)); });
        w.push(add(t.at(-1), unit(sub(t.at(-1), t.at(-2))), 0.07), ...inner.slice(2).reverse(), at(0.2, -0.3, 0), at(-0.02, -0.42, 0.04));
        for (const k of H.trunks.slice(1)) out.push(...T(to(P.trunk, k.p.map((q) => [...q])), undefined));
        return s.posed ? w.map((q) => H.joint.put(q)) : w;
      };
      const spine = to(P.body, back), belly = to(P.body, [add(c, [l * 0.2, -h * 0.95, -0.06]), add(c, [-l * 0.3, -h * 0.9, -0.06])]);
      p.push(...spine, ...go(s.heads[0]), ...stepped(fl, fr), ...belly, ...stepped(br, bl), [...spine[0]]);
      for (const H of s.heads.slice(1)) out.push(...T([[...spine[1]], ...go(H), ...to(P.body, [[...c]])], undefined));
      for (const g of s.legs.slice(4)) out.push(cap(add(g.a, [0, 0.1, 0]), [g.b[0], r, g.b[2]], r, r, P.legs));
      return { prims: [...T(p, undefined), ...out], whole: true };
    },
  },

  natural: { name: 'Lifelike', detail: ['Calm skin', 'Old skin'], natural: true, build: lifelike },
  blind: { name: 'The blind men’s', detail: ['Old', 'Older'], natural: true, build: blind },

  herd: {
    name: 'All the way down', natural: true, detail: ['A crowd', 'A few'],
    build(s, d, doc) {
      // Elephants standing on elephants, each looking the way the big one goes
      const base = clay(s, 0.12).filter((p) => p.part !== P.tusks), next = random(`${doc.look.seed}h`), top = 0.1 + 0.12 * d, small = 0.062 + 0.03 * d, list = base.length ? base : clay(s, 0.12), put = [];
      const spots = surface(list, 5200, small * 0.3, next, 0.03), lines = [...s.trunks.map((t) => ({ p: curve(t.p, 24)[0], part: P.trunk })), ...s.legs.map((g) => ({ p: [g.b, g.a], part: P.legs })), ...(s.tail ? [{ p: s.tail.p, part: P.tail }] : [])];
      const flow = (q, part) => { let best = 9, v = [1, 0, 0]; for (const l of lines) if (l.part === part) for (let i = 1; i < l.p.length; i++) { const m = mixp(l.p[i - 1], l.p[i], 0.5), k = len(sub(m, q)); if (k < best) (best = k), (v = sub(l.p[i], l.p[i - 1])); } return part === P.ears ? [q[0] < s.core.c[0] ? -1 : 1, 0.4, 0] : v; };
      for (let a = top; a > small * 0.93; a *= 0.8) for (const { q, n } of spots) {
        const part = nearestPart(list, q), k = a * (0.92 + 0.16 * next());
        // Large ones only where the big elephant is large
        if (k > small * 1.25 && (part === P.tail || part === P.ears || toAll(list, add(q, n, -k * 1.5)) > -k * 0.95)) continue;
        if (put.some((o) => len(sub(o.m, add(q, n, 0.8 * k))) < (o.k + k) * 0.7)) continue;
        put.push({ q, n, k, m: add(q, n, 0.8 * k), part });
        if (put.length > 1100) break;
      }
      const kinds = ['walking', 'trumpeting', 'proud', 'standing', 'listening', 'sitting'];
      return {
        groups: [{ before: of('earth', base.filter((p) => p.part !== P.ears)), after: [], post: { type: 'core', depth: 0.02 } }, ...(base.some((p) => p.part === P.ears) ? [{ before: of('earth', base.filter((p) => p.part === P.ears)), after: [] }] : [])],
        late: put.map(({ q, n, k, part }, i) => { const v = add(flow(q, part), [next() - 0.5, next() - 0.5, next() - 0.5], 0.9), x = side(n, v); return { t: TWIN, twin: `little ${kinds[i % kinds.length]}`, c: add(q, n, -0.1 * k), R: axes(x, n, unit(cross(x, n))), a: k, b: k, d: k, k: 0.006, part, tone: ['grey1', 'grey2', 'grey3', 'grey2', 'grey4', 'grey1', 'grey5'][(i * 5) % 7], op: 0 }; }),
      };
    },
  },

  // The stranger ones

  peel: {
    name: 'Peel', detail: ['Narrow peel', 'Wide peel'],
    build: (s, d) => ({
      groups: limbs(s, 0.18).map((g) => ({
        before: g.prims, post: g.frame && g.part !== 'tail' && { type: 'peel', w: { body: 0.3 + 0.24 * d, head: 0.24 + 0.16 * d, ears: 0.17 + 0.1 * d, trunk: 0.17 + 0.13 * d, legs: 0.22 + 0.16 * d }[g.part], frame: g.frame },
        after: g.part === 'legs' ? [cap([g.frame.c[0], 0.03, g.frame.c[2]], [g.frame.c[0], 0.06, g.frame.c[2]], s.legs[0].r * 0.95, s.legs[0].r * 0.95, P.legs)] : [],
      })), after: bones(s, 0.04),
    }),
  },
  cells: { name: 'Cells', detail: ['Small cells', 'Big cells'], build: (s, d) => ({ prims: clay(s, 0.2), post: { type: 'cells', w: 0.16 + 0.15 * d }, after: [...bones(s, 0.035), ...rims(s)] }) },
  shatter: { name: 'Shattered', detail: ['Splinters', 'Big pieces'], build: (s, d) => ({ prims: clay(s, 0.14), post: { type: 'shatter', w: 0.2 + 0.3 * d }, after: bones(s, 0.05) }) },
  terrace: { name: 'Terraces', detail: ['Many layers', 'Few layers'], build: (s, d) => ({ prims: clay(s, 0.16), post: { type: 'terrace', w: 0.055 + 0.1 * d } }) },
  spikes: {
    name: 'Spikes', detail: ['Short', 'Long'],
    build(s, d, doc) {
      const base = clay(s, 0.16), next = random(`${doc.look.seed}s`), long = 0.09 + 0.3 * d, list = base.filter((p) => p.part !== P.tusks);
      return { prims: base, after: surface(list.length ? list : base, 760, 0.088, next, 0.16).map(({ q, n }) => { const v = add(n, [next() - 0.5, next() - 0.5, next() - 0.5], 0.35), part = nearestPart(base, q), k = part === P.trunk || part === P.legs || part === P.tail ? 0.55 : 1; return cap(add(q, n, -0.035), add(q, unit(v), long * k * (0.65 + 0.35 * next())), 0.034, 0.012, part, 0.022); }) };
    },
  },
  crystal: {
    name: 'Crystals', detail: ['Slim', 'Heavy'],
    build(s, d, doc) {
      const next = random(`${doc.look.seed}c`), out = [], { c, l, h, w } = s.core, fat = 0.6 + 0.8 * d;
      const grow = (from, dir, r, long, part) => out.push(gem(add(from, unit(dir), long * 0.25), r, long, part, upright(dir, [next() - 0.5, next() - 0.5, next() - 0.5])));
      if (s.body) {
        out.push(ell(c, [l * 0.7, h * 0.6, w * 0.6], P.body));
        for (let i = 0; i < 34; i++) { const y = 1 - (2 * (i + 0.5)) / 34, a = i * 2.39996, k = Math.sqrt(1 - y * y), v = [Math.cos(a) * k, y, Math.sin(a) * k]; grow([c[0] + v[0] * l * 0.5, c[1] + v[1] * h * 0.4, c[2] + v[2] * w * 0.4], [v[0] / l + (next() - 0.5) * 0.5, v[1] / h + (next() - 0.5) * 0.5, v[2] / w], (0.1 + 0.09 * next()) * fat, 0.26 + 0.2 * next(), P.body); }
        for (const n of s.allHeads ?? s.heads) out.push(cap(c, n.c, 0.2, 0.18 * n.s, P.body));
      }
      for (const n of s.heads) { out.push(ball(n.c, 0.24 * n.s, P.head)); for (let i = 0; i < 14; i++) { const y = 1 - (2 * (i + 0.5)) / 14, a = i * 2.39996 + 1, k = Math.sqrt(1 - y * y); grow(add(n.c, [Math.cos(a) * k, y, Math.sin(a) * k], 0.12 * n.s), [Math.cos(a) * k, y, Math.sin(a) * k], (0.08 + 0.05 * next()) * fat * n.s, (0.2 + 0.1 * next()) * n.s, P.head); } }
      for (const t of s.trunks) { out.push(...tube(t.p, t.r.map((r) => r * 0.5), 12, P.trunk)); beads(t.p, t.r, 0.95).forEach((b, i) => { const a = i * 2.4, u = side(b.d, [0, 0, 1]), v = cross(b.d, u); grow(add(b.p, b.d, -b.r * 0.6), add(add(b.d, u, Math.cos(a) * 0.55), v, Math.sin(a) * 0.55), b.r * 0.85 * fat, b.r * 2 + 0.05, P.trunk); }); }
      for (const g of s.legs) { const v = sub(g.b, g.a); out.push(gem([(g.a[0] + g.b[0]) / 2, g.a[1] / 2, (g.a[2] + g.b[2]) / 2], g.r * fat, g.a[1] / 2 + 0.3, P.legs, upright(v))); for (let i = 0; i < 3; i++) grow([g.b[0], 0.05, g.b[2]], [next() - 0.5, 0.9, next() - 0.5], g.r * 0.45 * fat, g.r * 1.5, P.legs); }
      for (const e of s.ears) if (seen(e)) for (let i = 0; i < 6; i++) { const a = -1.15 + (2.3 * i) / 5, v = add(e.dir.map((q) => q * Math.cos(a)), [0, 1, 0], Math.sin(a)); out.push(gem(add(e.base, v, 0.28 * e.s), 0.085 * e.s * fat, 0.36 * e.s, P.ears, upright(v, e.n)), cap(e.from, e.base, 0.08, 0.08, P.ears)); }
      for (const t of s.tusks) { const v = sub(t.p[2], t.p[0]); out.push(gem(add(t.p[0], v, 0.4), t.r * 1.1, len(v) * 0.62, P.tusks, upright(v)), cap(t.from, t.p[0], 0.06, t.r * 0.7, P.tusks)); }
      if (s.tail) { const v = sub(s.tail.p[2], s.tail.p[0]); out.push(cap(c, s.tail.p[0], 0.07, 0.05, P.tail), gem(add(s.tail.p[0], v, 0.4), 0.05, len(v) * 0.6, P.tail, upright(v))); }
      return { prims: out };
    },
  },
  pebbles: {
    name: 'Pebbles', detail: ['Flat stones', 'Round stones'],
    build(s, d, doc) {
      const next = random(`${doc.look.seed}p`), out = [], { c, l, h, w } = s.core, thick = 0.42 + 0.4 * d, tilt = (v, k = 0.35) => upright(add(v, [next() - 0.5, next() - 0.5, next() - 0.5], k), [next() - 0.5, 0.2, next() - 0.5]);
      const stone = (p, r, dir, part, flat = thick) => out.push(ell(p, [r * (0.92 + 0.22 * next()), r * flat, r * (0.92 + 0.22 * next())], part, 0.012, tilt(dir)));
      if (s.body) { for (const [x, y, k] of [[-0.5, -0.05, 0.78], [0.08, 0.02, 0.86], [0.6, -0.02, 0.72]]) out.push(ell(add(c, [x * l, y * h, 0]), [l * 0.56 * k * 1.1, h * k, w * k * 1.05], P.body, 0.012, along([1, (next() - 0.5) * 0.5, (next() - 0.5) * 0.3]))); for (const n of s.allHeads ?? s.heads) out.push(cap(c, n.c, 0.16, 0.12, P.body)); }
      for (const n of s.heads) { stone(add(n.c, [0, -0.05, 0]), 0.36 * n.s, [0, 1, 0], P.head, 0.72); stone(add(n.c, [0, 0.27 * n.s, 0]), 0.2 * n.s, [0, 1, 0], P.head); }
      for (const e of s.eyes) out.push(ball(e.c, Math.max(0.055, e.r), P.head, 0.01));
      for (const t of s.trunks) for (const b of beads(t.p, t.r, 1.15 * thick + 0.28)) stone(b.p, b.r * 1.22, b.d, P.trunk);
      for (const g of s.legs) { const m = Math.max(2, Math.round(g.a[1] / (g.r * 2.1 * thick))); for (let i = 0; i < m; i++) { const t = (i + 0.5) / m, q = mixp(g.b, g.a, t); out.push(ell([q[0], (g.a[1] + 0.08) * t, q[2]], [g.r * (1.35 - 0.25 * t), (g.a[1] / m) * 0.62, g.r * (1.35 - 0.25 * t)], P.legs, 0.012, i ? tilt([0, 1, 0], 0.22) : I)); } }
      for (const e of s.ears) if (seen(e)) out.push(ell(e.c, [0.34 * e.s, 0.4 * e.s, 0.09 * e.s], P.ears, 0.012, axes(e.dir, e.up, e.n)), cap(e.from, e.c, 0.09, 0.05, P.ears));
      for (const t of s.tusks) { const v = sub(t.p[2], t.p[0]); out.push(ell(add(t.p[0], v, 0.4), [len(v) * 0.6, t.r * 1.3, t.r], P.tusks, 0, along(v))); }
      if (s.tail) { out.push(cap(c, s.tail.p[0], 0.08, 0.05, P.tail)); for (const b of beads(s.tail.p, s.tail.p.map(() => 0.075), 1.3)) stone(b.p, 0.09, b.d, P.tail, 0.6); }
      return { prims: out };
    },
  },
  discs: {
    name: 'Discs', detail: ['Few discs', 'Many discs'],
    build(s, d) {
      const out = [], { c, l, h, w } = s.core, n = 5 + Math.round(d * 10), rod = 0.055, t = Math.min(0.05, (l / n) * 0.55);
      if (s.body) { for (let i = 0; i < n; i++) { const x = -0.94 + (1.88 * i) / (n - 1), r = Math.sqrt(1 - x * x) * 0.97 + 0.05; out.push({ ...cyl(add(c, [x * l, 0, 0]), ((h + w) / 2) * r, t, P.body, upright([1, 0, 0])) }); } out.push(cap(add(c, [-l, 0, 0]), add(c, [l * 0.95, 0, 0]), rod, rod, P.body)); for (const q of s.allHeads ?? s.heads) out.push(cap(c, q.c, rod, rod, P.body)); }
      for (const q of s.heads) for (let i = 0; i < 5; i++) { const x = -0.8 + 0.4 * i; out.push(cyl(add(q.c, [0, x * 0.34 * q.s, 0]), Math.sqrt(1 - x * x * 0.85) * 0.34 * q.s, 0.034 * q.s, P.head)); if (!i) out.push(cap(add(q.c, [0, -0.3 * q.s, 0]), add(q.c, [0, 0.3 * q.s, 0]), 0.1, 0.1, P.head), cap(q.c, add(q.c, q.fwd, 0.25 * q.s), rod, rod, P.head)); }
      for (const q of s.trunks) { out.push(...tube(q.p, q.r.map((r) => Math.min(rod, r * 0.6)), 14, P.trunk)); for (const b of beads(q.p, q.r.map(() => 0.055), 2 - d * 0.35)) out.push(cyl(b.p, b.t ?? curveAt(q, b.p), 0.028, P.trunk, upright(b.d))); }
      for (const g of s.legs) { const m = Math.max(3, Math.round(g.a[1] * (3 + 5 * d))); out.push(cap(add(g.a, [0, 0.15, 0]), g.b, rod, rod, P.legs)); for (let i = 0; i < m; i++) { const y = i / m, q = mixp(g.b, g.a, y); out.push(cyl([q[0], Math.max(0.03, y * g.a[1]), q[2]], g.r * (1.2 - 0.2 * y), 0.03, P.legs)); } }
      for (const e of s.ears) if (seen(e)) out.push(cyl(e.c, 0.37 * e.s, 0.03, P.ears, upright(e.n)), cyl(add(e.c, e.n, 0.055), 0.24 * e.s, 0.03, P.ears, upright(e.n)), cap(e.from, add(e.c, e.n, 0.04), 0.06, 0.06, P.ears));
      for (const q of s.tusks) out.push(cap(q.from, q.p[0], 0.05, 0.04, P.tusks), ...tube(q.p, [q.r, q.r * 0.8, q.r * 0.42], 6, P.tusks));
      if (s.tail) { out.push(cap(c, s.tail.p[0], rod, 0.04, P.tail), ...tube(s.tail.p, 0.035, 5, P.tail)); for (const b of beads(s.tail.p, s.tail.p.map(() => 0.06), 1.7)) out.push(cyl(b.p, 0.075, 0.022, P.tail, upright(b.d))); }
      return { prims: out };
    },
  },
  bones: {
    name: 'Bones', detail: ['Few ribs', 'Many ribs'],
    build(s, d) {
      const out = [], after = [], { c, l, h, w } = s.core, n = 4 + Math.round(d * 7), back = h * 0.72;
      if (s.body) {
        const spine = [add(c, [-l * 0.98, h * 0.2, 0]), add(c, [-l * 0.5, back, 0]), add(c, [l * 0.2, back * 1.05, 0]), add(c, [l * 0.8, h * 0.55, 0])];
        out.push(...tube(spine, 0.055, 18, P.body)); for (const b of beads(spine, spine.map(() => 0.08), 1.35)) out.push(ell(b.p, [0.075, 0.1, 0.075], P.body, 0.02));
        for (const q of s.allHeads ?? s.heads) out.push(cap(Math.cos(q.turn) < -0.5 ? spine[0] : spine[3], q.c, 0.075, 0.085, P.body));
        const belly = add(c, [0, -h * 0.82, 0]);
        for (let i = 0; i < n; i++) { const x = -0.45 + (1.15 * i) / (n - 1), k = Math.sqrt(1 - x * x * 0.75); for (const z of [1, -1]) out.push(...tube([add(c, [x * l, back * k, 0]), add(c, [x * l + 0.03, h * 0.35, w * 0.85 * k * z]), add(c, [x * l + 0.02, -h * 0.45, w * 0.72 * k * z]), [c[0] + x * l * 0.92, belly[1] + (1 - k) * h, 0.0]], [0.042, 0.04, 0.036, 0.034], 10, P.body)); }
        out.push(cap([c[0] - 0.42 * l, belly[1] + 0.02, 0], [c[0] + 0.62 * l, belly[1] + 0.05, 0], 0.05, 0.05, P.body), ell(add(c, [-l * 0.72, h * 0.15, 0]), [0.17, 0.2, w * 0.62], P.body, 0.05));
      }
      for (const q of s.heads) { const z = cross(q.fwd, [0, 1, 0]), at = (x, y, k) => add(add(add(q.c, q.fwd, x * q.s), [0, y * q.s, 0]), z, k * q.s); out.push(ell(at(-0.02, 0.08, 0), [0.32 * q.s, 0.32 * q.s, 0.27 * q.s], P.head, 0, axes(q.fwd, [0, 1, 0], z)), cap(at(0.1, -0.06, 0), at(0.33, -0.3, 0), 0.17 * q.s, 0.09 * q.s, P.head, 0.08), cap(at(-0.05, -0.26, 0), at(0.3, -0.42, 0), 0.07 * q.s, 0.05 * q.s, P.head, 0.04)); }
      for (const e of s.eyes) after.push(cut(ball(e.c, Math.max(0.05, e.r * 1.5), P.head, 0.02)));
      // The great opening for the trunk, which people once took for the eye of a cyclops
      for (const q of s.heads) after.push(cut(ell(add(add(q.c, q.fwd, 0.3 * q.s), [0, 0.12 * q.s, 0]), [0.09, 0.075, 0.1].map((v) => v * q.s), P.head, 0.03, axes(q.fwd, [0, 1, 0], cross(q.fwd, [0, 1, 0])))));
      for (const t of s.trunks) { out.push(...tube(t.p, t.r.map((r) => r * 0.32), 16, P.trunk)); for (const b of beads(t.p, t.r.map((r) => r * 0.8), 1.25)) out.push(ell(b.p, [b.r * 0.92, b.r * 0.42, b.r * 0.92], P.trunk, 0.012, upright(b.d))); }
      for (const g of s.legs) { const knee = add(mixp(g.a, g.b, 0.52), [g.a[0] > c[0] ? 0.03 : -0.05, 0, 0]), r = Math.max(0.045, g.r * 0.36), top = add(g.a, [0, 0.2, 0]); out.push(cap(top, knee, r * 1.15, r * 0.85, P.legs), cap(knee, [g.b[0], 0.07, g.b[2]], r * 0.85, r, P.legs), ball(top, r * 1.9, P.legs, 0.04), ball(knee, r * 1.75, P.legs, 0.04), ell([g.b[0] + 0.02, 0.05, g.b[2]], [g.r * 0.95, 0.07, g.r * 0.85], P.legs, 0.03), cap(top, [top[0], c[1] + h * 0.4, 0], r, r, P.legs)); }
      for (const e of s.ears) if (seen(e)) { for (let i = 0; i < 4; i++) { const a = -0.95 + (1.9 * i) / 3, v = add(e.dir.map((q) => q * Math.cos(a)), [0, 1, 0], Math.sin(a)); out.push(cap(e.base, add(e.base, v, (0.6 - 0.05 * i) * e.s), 0.034, 0.028, P.ears)); }
        // The rim that the ribs of the ear end in
        const rim = [-0.95, -0.63, -0.32, 0, 0.32, 0.63, 0.95].map((a, i) => add(e.base, add(e.dir.map((q) => q * Math.cos(-a)), [0, 1, 0], Math.sin(-a)), (0.45 + 0.025 * i) * e.s));
        out.push(...tube([e.base, ...rim.reverse(), e.base], 0.032, 34, P.ears), cap(e.from, e.base, 0.06, 0.045, P.ears)); }
      for (const t of s.tusks) out.push(cap(t.from, t.p[0], 0.05, t.r, P.tusks), ...tube(t.p, [t.r, t.r * 0.8, t.r * 0.42], 7, P.tusks));
      if (s.tail) for (const b of (out.push(...tube(s.tail.p, 0.03, 6, P.tail), cap(add(c, [-l * 0.7, h * 0.15, 0]), s.tail.p[0], 0.05, 0.04, P.tail)), beads(s.tail.p, s.tail.p.map(() => 0.05), 1.5))) out.push(ball(b.p, 0.05, P.tail, 0.01));
      return { prims: out, after };
    },
  },
  roots: {
    name: 'Roots', detail: ['Few', 'Many'],
    build(s, d, doc) {
      const next = random(`${doc.look.seed}r`), out = [], { c, l, h, w } = s.core, n = 10 + Math.round(26 * d), j = (k) => (next() - 0.5) * k;
      const inside = (x, k = 0.8) => { const a = next() * 6.283, r = Math.sqrt(1 - x * x) * k; return add(c, [x * l, Math.sin(a) * h * r, Math.cos(a) * w * r]); };
      if (s.body) { out.push(...tube([inside(-0.9, 0.1), [...c], add(c, [l * 0.9, 0.1, 0])], [0.13, 0.17, 0.13], 8, P.body)); for (let i = 0; i < n * 1.4; i++) out.push(...tube([-0.95, -0.55, -0.1, 0.35, 0.75, 0.98].map((x) => inside(x, 0.88 + 0.12 * next())), [0.03, 0.05, 0.055, 0.055, 0.05, 0.03], 14, P.body, 0.02)); for (const q of s.allHeads ?? s.heads) for (let i = 0; i < 5; i++) out.push(...tube([inside(0.2 * Math.cos(q.turn), 0.5), add(mixp(c, q.c, 0.6), [j(0.2), j(0.3), j(0.3)]), add(q.c, [j(0.2), j(0.2), j(0.2)])], [0.06, 0.06, 0.05], 8, P.body)); }
      for (const q of s.heads) { out.push(ball(q.c, 0.17 * q.s, P.head)); for (let i = 0; i < 12; i++) { const a = next() * 6.28, b = next() * 3.14, r = 0.31 * q.s, at = (t) => add(q.c, [Math.cos(a + t) * r, Math.sin(b + t * 1.3) * r, Math.sin(a + t) * r * 0.9]); out.push(...tube([at(0), at(0.9), at(1.8), at(2.7)], 0.042, 10, P.head, 0.02)); } }
      const strands = (p, r, m, part, foot) => { const [q, R] = curve(p, 9, r); for (let i = 0; i < m; i++) { const a0 = (i / m) * 6.283, sp = 2 + next() * 2.5; out.push(...tube(q.map((v, k) => { const R0 = R[k] * 0.62, u = side(sub(q[Math.min(k + 1, 9)], q[Math.max(k - 1, 0)]), [0, 0, 1]), o = unit(cross(unit(sub(q[Math.min(k + 1, 9)], q[Math.max(k - 1, 0)])), u)), a = a0 + (k / 9) * sp; const e = foot && k === 9 ? 2.1 : 1; return add(add(v, u, Math.cos(a) * R0 * e), o, Math.sin(a) * R0 * e); }), R.at(0) * 0.34, 14, part)); } out.push(...tube(p, r.map((v) => v * 0.42), 10, part)); };
      for (const t of s.trunks) strands(t.p, t.r, 4 + Math.round(d * 3), P.trunk);
      for (const g of s.legs) strands([add(g.a, [0, 0.1, 0]), mixp(g.a, g.b, 0.5), [g.b[0], 0.03, g.b[2]]], [g.r, g.r * 0.95, g.r], 4 + Math.round(d * 3), P.legs, true);
      for (const e of s.ears) if (seen(e)) for (let i = 0; i < 9; i++) { const a = -1.2 + (2.4 * i) / 8, v = add(e.dir.map((q) => q * Math.cos(a)), [0, 1, 0], Math.sin(a)), z = (0.5 + 0.12 * next()) * e.s; out.push(...tube([e.from, e.base, add(add(e.base, v, z * 0.5), [j(0.07), j(0.07), j(0.07)]), add(e.base, v, z)], [0.05, 0.045, 0.036, 0.026], 8, P.ears)); }
      for (const t of s.tusks) out.push(cap(t.from, t.p[0], 0.05, 0.04, P.tusks), ...tube(t.p, [t.r, t.r * 0.8, t.r * 0.42], 7, P.tusks));
      if (s.tail) out.push(cap(c, s.tail.p[0], 0.08, 0.05, P.tail), ...tube(s.tail.p, [0.045, 0.035, 0.025], 6, P.tail));
      return { prims: out };
    },
  },
  temple: {
    name: 'Temple', detail: ['Plain', 'Ornate'],
    build(s, d) {
      const out = [], after = [], { c, l, h, w } = s.core, r = 0.012, m = 2 + Math.round(d * 3);
      if (s.body) {
        out.push(box(c, [l * 0.9, h * 0.7, w * 0.78], r, P.body), box(add(c, [0, h * 0.72, 0]), [l * 0.98, 0.045, w * 0.86], r, P.body), box(add(c, [0, -h * 0.72, 0]), [l * 0.98, 0.055, w * 0.88], r, P.body));
        out.push(ell(add(c, [-l * 0.1, h * 0.74, 0]), [l * 0.5, h * 0.62, w * 0.62], P.body), { ...cyl(add(c, [-l * 0.1, h * 0.8, 0]), w * 0.7, 0.05, P.body) }, { t: CONE, c: add(c, [-l * 0.1, h * 1.52, 0]), R: I, a: 0.07, b: 0.16, d: 0.07, k: 0, part: P.body, op: 0 }, ball(add(c, [-l * 0.1, h * 1.36, 0]), 0.075, P.body));
        for (let i = 0; i < m; i++) { const x = c[0] - l * 0.72 + ((1.44 * l) / m) * (i + 0.5), a = (l * 0.46) / m; for (const z of [1, -1]) after.push(cut(box([x, c[1] - h * 0.16, w * 0.78 * z], [a, h * 0.3, 0.13], 0.005, P.body)), cut(cyl([x, c[1] + h * 0.14, w * 0.78 * z], a, 0.13, P.body, upright([0, 0, 1])))); }
        for (const q of s.allHeads ?? s.heads) { const f = add(c, [l * 0.6 * (Math.cos(q.turn) < -0.5 ? -1 : 1), 0, 0]), g = sub(q.c, f); out.push(box(add(f, g, 0.5), [len(g) / 2 + 0.05, 0.2, 0.2], r, P.body, 0, along(g))); }
      }
      for (const q of s.heads) { const z = cross(q.fwd, [0, 1, 0]), R = axes(q.fwd, [0, 1, 0], z); out.push(box(q.c, [0.3 * q.s, 0.26 * q.s, 0.27 * q.s], r, P.head, 0, R), box(add(q.c, [0, 0.27 * q.s, 0]), [0.34 * q.s, 0.035, 0.31 * q.s], r, P.head, 0, R), ell(add(q.c, [0, 0.28 * q.s, 0]), [0.24 * q.s, 0.2 * q.s, 0.24 * q.s], P.head), { t: CONE, c: add(q.c, [0, 0.54 * q.s, 0]), R: I, a: 0.05, b: 0.1, d: 0.05, k: 0, part: P.head, op: 0 }); }
      for (const e of s.eyes) after.push(cut(ball(e.c, Math.max(0.055, e.r * 1.3), P.head)));
      for (const t of s.trunks) { const [q, R] = curve(t.p, 11 + Math.round(d * 7), t.r); q.forEach((v, i) => out.push(box(v, [R[i] * 0.95, Math.max(0.045, R[i] * 0.6), R[i] * 1.15], r, P.trunk))); out.push(...tube(t.p, t.r.map((v) => v * 0.6), 12, P.trunk)); }
      for (const g of s.legs) { const mid = [(g.a[0] + g.b[0]) / 2, g.a[1] / 2, (g.a[2] + g.b[2]) / 2], v = sub(g.a, [g.b[0], 0, g.b[2]]); out.push(cyl(mid, g.r * 0.72, len(v) / 2 + 0.05, P.legs, upright(v)), box([g.b[0], 0.04, g.b[2]], [g.r * 1.2, 0.04, g.r * 1.2], r, P.legs), { ...cyl([g.b[0], 0.1, g.b[2]], g.r * 0.95, 0.035, P.legs) }, box(add(g.a, [0, -0.02, 0]), [g.r * 1.15, 0.05, g.r * 1.15], r, P.legs)); const f = 8; for (let i = 0; i < f; i++) { const a = (i / f) * 6.283, o = [Math.cos(a) * g.r * 0.74, 0, Math.sin(a) * g.r * 0.74]; after.push(cut(cap(add([g.b[0], 0.17, g.b[2]], o), add(add(g.a, [0, -0.1, 0]), o), 0.02, 0.02, P.legs))); } }
      for (const e of s.ears) if (seen(e)) { const R = axes(e.dir, e.up, e.n); out.push(box(add(e.c, [0, -0.08 * e.s, 0]), [0.27 * e.s, 0.28 * e.s, 0.045], r, P.ears, 0, R), cyl(add(e.c, [0, 0.2 * e.s, 0]), 0.27 * e.s, 0.045, P.ears, upright(e.n)), cap(e.from, e.c, 0.09, 0.05, P.ears)); after.push(cut(box(add(e.c, [0, -0.1 * e.s, 0]), [0.15 * e.s, 0.18 * e.s, 0.3], r, P.ears, 0, R)), cut(cyl(add(e.c, [0, 0.08 * e.s, 0]), 0.15 * e.s, 0.3, P.ears, upright(e.n)))); }
      for (const t of s.tusks) out.push(cap(t.from, t.p[0], 0.06, t.r, P.tusks), ...tube(t.p, [t.r, t.r * 0.8, t.r * 0.42], 7, P.tusks));
      if (s.tail) out.push(cap(c, s.tail.p[0], 0.08, 0.05, P.tail), ...tube(s.tail.p, 0.045, 6, P.tail), ball(s.tail.p[2], 0.08, P.tail));
      return { prims: out, after };
    },
  },
  machine: {
    name: 'Machine', detail: ['Simple', 'Full of parts'],
    build(s, d) {
      const out = [], { c, l, h, w } = s.core, r = Math.min(h, w) * 0.92, X = upright([1, 0, 0]), m = 2 + Math.round(d * 4);
      const bolts = (p, R, rr, n, size, part) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, x = [R[0], R[1], R[2]], z = [R[6], R[7], R[8]]; out.push(ball(add(add(p, x, Math.cos(a) * rr), z, Math.sin(a) * rr), size, part)); } };
      if (s.body) {
        out.push(cyl(c, r, l * 0.92, P.body, X, 0.03), ell(add(c, [-l * 0.9, 0, 0]), [0.12, r * 0.92, r * 0.92], P.body));
        for (let i = 0; i <= m; i++) { const p = add(c, [-l * 0.82 + ((1.64 * l) / m) * i, 0, 0]); out.push(cyl(p, r * 1.07, 0.035, P.body, X)); if (d > 0.25) bolts(add(p, [0.045, 0, 0]), X, r * 1.0, 14, 0.026, P.body); }
        out.push(cyl(add(c, [-l * 0.35, r + 0.16, 0]), 0.1, 0.2, P.body), cyl(add(c, [-l * 0.35, r + 0.36, 0]), 0.14, 0.035, P.body), cyl(add(c, [l * 0.25, r + 0.05, 0]), 0.15, 0.09, P.body), ell(add(c, [l * 0.25, r + 0.13, 0]), [0.14, 0.1, 0.14], P.body));
        for (const z of [1, -1]) out.push(flat('gear', add(c, [-l * 0.1, 0, r * 1.02 * z]), h * 0.42, h * 0.42, 0.05, P.body, I), cyl(add(c, [-l * 0.1, 0, r * z]), h * 0.16, 0.1, P.body, upright([0, 0, 1])));
        for (const q of s.allHeads ?? s.heads) { const f = Math.cos(q.turn) < -0.5 ? -1 : 1, a = add(c, [l * 0.7 * f, 0.05, 0]), g = sub(q.c, a); out.push(cap(a, q.c, 0.14, 0.14, P.body), cyl(add(a, g, 0.55), 0.2, 0.03, P.body, upright(g))); }
      }
      for (const q of s.heads) { const z = cross(q.fwd, [0, 1, 0]); out.push(cyl(q.c, 0.3 * q.s, 0.25 * q.s, P.head, upright(z), 0.05), cyl(q.c, 0.18 * q.s, 0.29 * q.s, P.head, upright(z)), box(add(q.c, q.fwd, 0.14 * q.s), [0.19 * q.s, 0.2 * q.s, 0.2 * q.s], 0.02, P.head, 0, axes(q.fwd, [0, 1, 0], z))); }
      for (const e of s.eyes) { const h0 = s.heads.reduce((a, b) => (len(sub(b.c, e.c)) < len(sub(a.c, e.c)) ? b : a)), v = sub(e.c, h0.c); out.push(cyl(add(e.c, unit(v), 0.02), 0.08, 0.05, P.head, upright(v)), hoop(add(e.c, unit(v), 0.07), 0.07, 0.02, P.head, upright(v))); }
      for (const t of s.trunks) { out.push(...tube(t.p, t.r.map((v) => v * 0.7), 16, P.trunk)); const [q, R] = curve(t.p, 60, t.r); let run = 0; q.forEach((v, i) => { if (i) run += len(sub(v, q[i - 1])); if (i === 60 || run > 0.17 - 0.07 * d) { run = 0; const g = sub(q[Math.min(60, i + 1)], q[Math.max(0, i - 1)]); out.push(cyl(v, R[i] * 1.12, i === 60 ? 0.05 : 0.026, P.trunk, upright(g))); } }); }
      for (const g of s.legs) { const v = unit(sub(g.a, [g.b[0], 0.1, g.b[2]])), low = add([g.b[0], 0.12, g.b[2]], v, 0.02), H = len(sub(g.a, low)); out.push(cap(low, add(g.a, v, 0.12), g.r * 0.45, g.r * 0.45, P.legs), cyl(add(low, v, H * 0.68), g.r * 0.95, H * 0.34, P.legs, upright(v), 0.02), cyl(add(low, v, H * 0.36), g.r * 1.08, 0.03, P.legs, upright(v)), cyl([g.b[0], 0.045, g.b[2]], g.r * 1.35, 0.045, P.legs), cyl([g.b[0], 0.12, g.b[2]], g.r * 0.8, 0.05, P.legs)); if (d > 0.4) out.push({ t: SPRING, c: add(low, v, H * 0.16), R: upright(v), a: g.r * 0.62, b: H * 0.2, d: g.r, k: 0, part: P.legs, op: 0 }); }
      for (const e of s.ears) if (seen(e)) { const R = axes(e.dir, e.up, e.n); out.push(flat('gear', e.c, 0.38 * e.s, 0.38 * e.s, 0.045, P.ears, R), cyl(e.c, 0.15 * e.s, 0.08, P.ears, upright(e.n)), cap(e.from, e.c, 0.08, 0.07, P.ears)); for (let i = 0; i < 3; i++) { const a = i * 1.047 + 0.3; out.push(box(e.c, [0.34 * e.s, 0.032, 0.035], 0.01, P.ears, 0, axes(add(e.dir.map((q) => q * Math.cos(a)), e.up, Math.sin(a)), add(e.dir.map((q) => -q * Math.sin(a)), e.up, Math.cos(a)), e.n))); } }
      for (const t of s.tusks) out.push(cap(t.from, t.p[0], 0.06, t.r, P.tusks), ...tube(t.p, t.r * 0.8, 7, P.tusks), cyl(t.p[2], t.r * 1.3, 0.035, P.tusks, upright(sub(t.p[2], t.p[1]))));
      if (s.tail) { const v = sub(s.tail.p[2], s.tail.p[0]); out.push(cap(add(c, [-l * 0.8, 0, 0]), s.tail.p[0], 0.06, 0.05, P.tail), cap(s.tail.p[0], s.tail.p[2], 0.035, 0.035, P.tail), { t: SPRING, c: add(s.tail.p[0], v, 0.5), R: upright(v), a: 0.075, b: len(v) * 0.42, d: 0.1, k: 0, part: P.tail, op: 0 }, ball(s.tail.p[2], 0.07, P.tail)); }
      return { prims: out };
    },
  },
};
/** The thickness of a trunk at a point of its curve. */
function curveAt(t, p) { const [c, r] = curve(t.p, 60, t.r); let best = 0; c.forEach((q, i) => { if (len(sub(q, p)) < len(sub(c[best], p))) best = i; }); return r[best] * 1.08; }
