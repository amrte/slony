// Tools for bodies that look grown, and an elephant that looks alive.
import { add, sub, unit, cross, len, curve, clamp, PARTS } from './skeleton.js';
import { LOFT, SHEET, ELL, CAP, toAll } from './solids.js';

const P = Object.fromEntries(PARTS.map((n, i) => [n, i])), Y = [0, 1, 0];
const ell = (c, r, part, k = 0, R = [1, 0, 0, 0, 1, 0, 0, 0, 1]) => ({ t: ELL, c, R, a: r[0], b: r[1], d: r[2], k, part, op: 0 }), cap = (a, b, ra, rb, part, k = 0) => ({ t: CAP, c: a, e: b, a: ra, b: rb, k, part, op: 0 });
export const of = (tone, ...l) => l.flat(5).map((p) => ({ ...p, tone })), both = (f) => [1, -1].flatMap(f), seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).flat(5);
export const frame = (x, up) => { const X = unit(x), Z = unit(cross(X, up)); return [...X, ...unit(cross(Z, X)), ...Z]; };
export const tube = (p, r, n, part, k = 0) => { const [c, rr] = curve(p, n, Array.isArray(r) ? r : p.map(() => r)); return c.slice(1).map((q, i) => cap(c[i], q, rr[i], rr[i + 1], part, i ? 0 : k)); };

/** A body from stations along it: [x, y, z, above, below, half width]. The line between them is smooth. */
export function loft(stations, part, k = 0, n = 0, up = null) {
  const m = n || stations.length * 5, at = (i) => curve(stations.map((s) => [s[i], s[i + 1] ?? 0, s[i + 2] ?? 0]), m)[0], nodes = at(0), size = at(3).map((q) => q.map((v) => Math.max(0.006, v)));
  const ups = nodes.map((_, i) => { const g = unit(sub(nodes[Math.min(m, i + 1)], nodes[Math.max(0, i - 1)])), u = up ?? (Math.abs(g[1]) > 0.85 ? [g[1] > 0 ? -1 : 1, 0, 0] : Y); return unit(add(u, g, -(u[0] * g[0] + u[1] * g[1] + u[2] * g[2]))); });
  // Along a line that turns from level to upright, up must turn with it and not jump.
  for (let i = 1; i <= m; i++) { const a = ups[i - 1], b = ups[i]; if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < 0.6) { const g = unit(sub(nodes[Math.min(m, i + 1)], nodes[i - 1])); ups[i] = unit(add(a, g, -(a[0] * g[0] + a[1] * g[1] + a[2] * g[2]))); } }
  const top = size.map((s) => s[0]), bot = size.map((s) => s[1]), wide = size.map((s) => s[2]), most = Math.max(...top, ...bot, ...wide);
  return { t: LOFT, c: nodes[0], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], a: 1, b: 1, d: 1, nodes, ups, top, bot, wide, most, reach: Math.max(...nodes.map((q) => len(sub(q, nodes[0])))) + most, k, part, op: 0 };
}
/** A thin curved sheet: leaf names an outline, x where it points, up the side that cups. */
export const sheet = (leaf, c, x, side, long, part, o = {}) => ({ t: SHEET, leaf, c, R: frame(x, side), a: long, b: long, d: o.thick ?? 0.014, wide: o.wide ?? 1, cup: o.cup ?? 0, bow: o.bow ?? 0, wave: o.wave ?? 0, rays: o.rays ?? 0, quill: o.quill ?? 0, k: o.k ?? 0, part, op: 0 });
export const lineOf = (p, n = 40) => { const [c] = curve(p, n), run = [0]; for (let i = 1; i < c.length; i++) run.push(run[i - 1] + len(sub(c[i], c[i - 1]))); return { points: c.flat(), run }; };
export const post = (kind, fr, fat) => ({ type: 'relief', kind, w: 0.05, frame: fr, fat });
export const round = (c, r) => [{ c, d: Y, u: [1, 0, 0], v: [0, 0, 1] }, r];
export const skin = (kind, prims, c, r, after = []) => { const [f, fat] = round(c, r); return { before: prims.flat(5), after, post: post(kind, f, fat) }; };

/** Where a line from the inside comes out through the skin. */
export function surface(list, from, dir, most = 0.9) { const n = unit(dir); let last = 0; for (let t = 0; t < most; t += 0.012) if (toAll(list, add(from, n, t)) < 0) last = t; return add(from, n, last + 0.006); }

/** Eye with lids: dark, wet, set into the head. dir points out of the head, fwd to the front. */
export function eye(c, r, dir, fwd, part, lids = 'lid', iris = 'eyebrown') {
  const n = unit(dir), f = unit(add(fwd, n, -(fwd[0] * n[0] + fwd[1] * n[1] + fwd[2] * n[2]))), u = unit(cross(n, f)), up = u[1] < 0 ? u.map((v) => -v) : u, at = (a, b, d) => add(add(add(c, f, a * r), up, b * r), n, d * r);
  const lid = (h, d0) => [-1.35, -0.8, 0, 0.8, 1.3].map((a) => at(a, h * (1 - (a / 1.4) ** 2), 0.62 + d0 * (1 - (a / 1.45) ** 2)));
  return [...of(iris, ell(at(0, 0, 0.12), [r, r, r], part)), ...of('ink', ell(at(0.06, 0, 0.6), [r * 0.52, r * 0.52, r * 0.52], part)), ...of('spark', ell(at(0.3, 0.32, 0.93), [r * 0.13, r * 0.13, r * 0.13], part)), ...of(lids, tube(lid(0.86, 0.42), r * 0.3, 12, part, 0.006), tube(lid(-0.74, 0.34), r * 0.24, 12, part, 0.006), tube(lid(1.42, 0.12), r * 0.16, 10, part, 0.01))].map((p) => ({ ...p, sharp: p.tone !== lids }));
}

/** The head of a living elephant. Everything hangs on the skeleton, so it takes every pose. */
export function elephantHead(s, { hide = 'hide', neck = [], ears = true, tusks = true, eyes = true, asian = false } = {}) {
  const groups = [], late = [];
  for (const n of s.heads) {
    const S = n.s, z = cross(n.fwd, Y), at = (x, y, k = 0) => add(add(add(n.c, n.fwd, x * S), [0, y * S, 0]), z, k * S), r = (...v) => v.map((q) => q * S), F = [...n.fwd, ...Y, ...z];
    const skull = [
      ell(at(-0.03, 0.09), r(0.285, 0.27, 0.225), P.head, 0, F), ...both((e) => [ell(at(-0.05, 0.25, 0.085 * e), r(0.17, 0.15, 0.125), P.head, 0.07 * S, F)]),
      ell(at(0.17, 0.12), r(0.14, 0.2, 0.14), P.head, 0.1 * S, F), // forehead, running into the trunk
      ...both((e) => [ell(at(0.06, -0.05, 0.17 * e), r(0.19, 0.075, 0.075), P.head, 0.08 * S, F), ell(at(-0.09, -0.12, 0.13 * e), r(0.14, 0.17, 0.1), P.head, 0.09 * S, F)]), // cheekbone and jaw muscle
      cap(at(0.18, 0.05), at(0.31, -0.13), 0.185 * S, 0.17 * S, P.head, 0.09 * S), ...both((e) => [cap(at(0.14, -0.13, 0.115 * e), at(0.3, -0.27, 0.15 * e), 0.092 * S, 0.066 * S, P.head, 0.05 * S)]), // root of the trunk, sheaths of the tusks
      ell(at(-0.05, -0.2), r(0.2, 0.13, 0.15), P.head, 0.07 * S, F),
    ];
    const jaw = [...both((e) => [cap(at(-0.02, -0.22, 0.105 * e), at(0.2, -0.36, 0.03 * e), 0.075 * S, 0.05 * S, P.head, 0.045 * S)]), cap(at(0.17, -0.345), at(0.315, -0.42), 0.056 * S, 0.027 * S, P.head, 0.04 * S)];
    const dents = both((e) => [{ ...ell(at(0.04, 0.12, 0.27 * e), r(0.115, 0.085, 0.07), P.head, 0.075 * S, F), op: 1 }, { ...ell(at(0.21, -0.285, 0.0), r(0.13, 0.017, 0.12), P.head, 0.02 * S, F), op: 1 }, { ...ell(at(-0.21, 0.02, 0.255 * e), r(0.026, 0.045, 0.05), P.head, 0.03 * S, F), op: 1 }]);
    groups.push({ before: [...skull, ...jaw, ...neck.filter((q) => !q.of || q.of === n)], after: dents, post: post(hide, { c: n.c, d: Y, u: n.fwd, v: z }, 0.3 * S) });
  }
  for (const t of s.trunks) {
    // Thick where it grows out of the face, a little flat underneath, two fingers at the end
    const [c, rr] = curve(t.p, 44, t.r), m = c.length - 1, st = c.map((q, i) => { const u = i / m, k = 1 + 0.2 * (1 - u) ** 5 + (u > 0.93 ? (u - 0.93) * 2.2 : 0); return [...q, rr[i] * k * 1.0, rr[i] * k * 0.86, rr[i] * k * (1.02 + 0.06 * (1 - u))]; });
    const tip = c[m], g = unit(sub(tip, c[m - 2])), Z = Math.abs(g[2]) > 0.85 ? [1, 0, 0] : [0, 0, 1], side = unit(sub(Z, g.map((v) => v * (g[0] * Z[0] + g[1] * Z[1] + g[2] * Z[2])))), top = unit(cross(side, g)), R = rr[m], q = (a, b, e = 0) => add(add(add(tip, g, a * R), top, b * R), side, e * R);
    const body = loft(st.filter((_, i) => i % 4 === 0 || i === m), P.trunk, 0.05, 56, null);
    groups.push({ before: [body, cap(q(0.1, 0.72), q(1.15, 0.98), R * 0.5, R * 0.24, P.trunk, 0.02), cap(q(0.1, -0.66), q(0.85, -0.86), R * 0.48, R * 0.3, P.trunk, 0.02)], after: both((e) => [{ ...ell(q(0.75, 0.0, 0.4 * e), [R * 0.62, R * 0.3, R * 0.25], P.trunk, 0.01, [...g, ...top, ...side]), op: 1 }]), post: post('trunkskin', lineOf(t.p, 44), t.r[2]) });
  }
  if (ears) for (const e of s.ears) if (e.s > 0.12) {
    const big = asian || e.shape === 'asian' ? 0.7 : 0.82, cup = 0.2, form = asian && !e.shape ? 'asian' : e.shape ?? 'african', name = { asian: 'earAsian', round: 'earRound', leaf: 'earLeaf', butterfly: 'earButterfly', bat: 'earBat', cat: 'earCat' }[form] ?? 'earAfrican', leaf = { ...sheet(name, add(add(e.base, e.dir, -0.05 * e.s), e.up, -0.07 * e.s), e.dir, e.up, big * e.s, P.ears, { thick: 0.0265 * Math.max(0.85, e.s) * (e.fat ?? 1), cup: -cup, bow: 0.1, wave: 0.022, k: 0.03 }) };
    // The frame of a sheet has its third axis to the side: turned so that the hollow faces forward
    leaf.R = [...e.dir, ...e.up, ...e.n];
    groups.push({ before: [leaf, cap(e.from, add(e.base, e.dir, 0.03), 0.1, 0.06, P.ears, 0.05), ...(form !== 'african' ? [] : tube([[0.02, 0.42], [0.2, 0.55], [0.44, 0.62], [0.7, 0.57]].map(([u, v]) => add(add(add(e.base, e.dir, (u * big - 0.05) * e.s), e.up, (v * big * 0.985 - 0.07) * e.s), e.n, (-cup * v * v + 0.1 * u * u) * big * e.s + 0.01)), [0.03, 0.026, 0.022, 0.013].map((v) => v * e.s), 14, P.ears, 0.02))], after: [], post: post('earskin', { c: e.base, d: e.n, u: e.dir, v: e.up, point: true }, 0.4) });
  }
  // Eyes last: they sit on whatever skin lies outermost there.
  if (eyes) for (const n of s.heads) {
    const S = n.s, z = cross(n.fwd, Y), at = (x, y, k) => add(add(add(n.c, n.fwd, x * S), [0, y * S, 0]), z, k * S), flesh = groups.flatMap((g) => g.before).filter((q) => q.t !== SHEET && q.part !== P.ears);
    for (const e of n.eyes.slice(0, 2)) { const v = sub(e.c, n.c), side = Math.sign(v[0] * z[0] + v[2] * z[2]) || 1, out = unit(add(z.map((q) => q * side), n.fwd, 0.35)), R = 0.036 * S * (e.r / (0.054 * S)); late.push(...eye(add(surface(flesh, at(0.12, 0.045, 0.02 * side), out), out, -0.35 * R), R, out, n.fwd, P.head)); }
    for (const e of n.eyes.slice(2)) late.push(...eye(e.c, e.r * 0.7, sub(e.c, n.c), n.fwd, P.head));
  }
  if (tusks) for (const t of s.tusks) { const [c, r] = curve(t.p, 22, [t.r * 1.05, t.r * 0.9, t.r * 0.3]); late.push(...of('tusk', c.slice(1).map((q, i) => cap(c[i], q, r[i], Math.max(0.008, r[i + 1] * (i > 18 ? 0.8 : 1)), P.tusks))).map((p) => ({ ...p, sharp: true }))); }
  return { groups, late };
}

const OWN = ['hide', 'trunkskin', 'earskin', 'legskin'];
export const HEADS = { same: { name: 'Same as the body' }, fade: { name: 'Fading along the trunk' }, own: { name: "The elephant's own" } };
/** One skin from tail to trunk: whatever was elephant skin takes the coat of the body, folds and veins stay. */
export function coated(built, coat, mode = 'same') {
  if (!coat || mode === 'own') return built;
  const over = (kind) => (mode === 'fade' && kind === 'trunkskin' ? `${coat}~${kind}` : `${coat}+${kind}`);
  const groups = built.groups.map((g) => {
    if (g.post?.kind === 'calfhide') return { ...g, post: { ...g.post, kind: coat } };
    if (!OWN.includes(g.post?.kind)) return g;
    const f = g.post.frame, on = g.before[0]?.part === P.head && !g.before[0].set;
    // Rows of feathers and scales run from the brow back to the neck.
    return { ...g, post: { ...g.post, kind: over(g.post.kind), frame: on && f.u ? lineOf([add(f.c, f.u, 0.36), f.c, add(f.c, f.u, -0.36)], 8) : f } };
  });
  return { ...built, groups, late: built.late.map((p) => (p.tone === 'lid' ? { ...p, tone: over('lid') } : p)) };
}

/** A whole living elephant. */
export function lifelike(s, d, doc) {
  const { c, l, h, w } = s.core, groups = [], late = [], S = (x, t, b, z) => [c[0] + x * l, c[1] + ((t + b) / 2) * h, 0, ((t - b) / 2) * h, ((t - b) / 2) * h, z * w];
  const asian = doc.pose.ears.shape === 'asian';
  if (s.body) {
    // Back line and belly line as in a photograph from the side: high shoulders, a dip, high hips, a falling rump
    const line = asian ? [[-1.04, 0.2, -0.05, 0.3], [-0.93, 0.62, -0.42, 0.64], [-0.7, 0.94, -0.8, 0.88], [-0.35, 1.12, -1.0, 0.98], [0.05, 1.12, -1.1, 1.0], [0.42, 0.98, -0.98, 0.9], [0.72, 0.84, -0.7, 0.74], [0.92, 0.66, -0.36, 0.52]] : [[-1.04, 0.22, -0.06, 0.3], [-0.93, 0.66, -0.42, 0.64], [-0.7, 1.0, -0.8, 0.88], [-0.35, 0.96, -1.0, 0.98], [0.05, 0.9, -1.1, 1.0], [0.42, 1.04, -0.98, 0.9], [0.72, 1.02, -0.7, 0.74], [0.92, 0.84, -0.36, 0.52]];
    const trunk = loft(line.map((q) => S(...q)), P.body, 0, 40);
    const bones = both((e) => [ell(add(c, [-l * 0.68, h * 0.42, w * 0.52 * e]), [l * 0.26, h * 0.42, w * 0.3], P.body, 0.12), ell(add(c, [l * 0.6, h * 0.22, w * 0.56 * e]), [l * 0.17, h * 0.6, w * 0.24], P.body, 0.1)]);
    const ridge = asian ? [] : tube([-0.6, -0.3, 0.0, 0.3, 0.6].map((x) => add(c, [x * l, h * [0.96, 0.9, 0.86, 0.96, 0.98][Math.round((x + 0.6) / 0.3)], 0])), 0.05, 18, P.body, 0.08);
    const necks = (s.allHeads ?? s.heads).map((n) => { const f = Math.cos(n.turn) < -0.5 ? -1 : 1, a = add(c, [l * 0.55 * f, h * 0.2, 0]); return loft([[...a, h * 0.72, h * 0.62, w * 0.6], [...add(a, sub(n.c, a), 0.45), h * 0.52, h * 0.56, w * 0.5], [...add(n.c, n.fwd, -0.12 * n.s), 0.3 * n.s, 0.3 * n.s, 0.235 * n.s]], P.body, 0.12, 14); });
    groups.push({ before: [trunk, ...bones, ...ridge, ...necks, ...s.legs.map((g) => { const front = g.a[0] > c[0]; return ell([g.a[0] - (front ? 0.02 : 0.03), g.a[1] + 0.02, g.a[2] * 0.95], [g.r * (front ? 1.25 : 1.6), 0.3, g.r * 1.12], P.body, 0.14); })], after: [], post: post('hide', { c, d: Y, u: [1, 0, 0], v: [0, 0, 1] }, [l, h, w]) });
  }
  for (const g of s.legs) {
    // Columns with an elbow or a knee, a wrist, and a cushion that spreads under the weight
    const r = g.r, [x, , z] = g.b, H = g.a[1], front = g.a[0] > c[0], st = (y, dx, t, b, q) => [x + dx * r, y * H, z, t * r, b * r, q * r];
    const leg = front ? [st(1.08, 0, 1.16, 1.12, 1.02), st(0.8, -0.04, 1.02, 1.06, 0.95), st(0.6, -0.02, 0.94, 0.98, 0.93), st(0.42, 0.04, 0.95, 0.9, 0.92), st(0.24, 0, 0.9, 0.9, 0.88), st(0.1, 0.02, 1.02, 1.0, 1.0), st(0.02, 0.03, 1.12, 1.06, 1.1)] : [st(1.08, 0.05, 1.3, 1.5, 1.05), st(0.82, 0.1, 1.12, 1.22, 0.96), st(0.62, 0.16, 0.95, 0.98, 0.88), st(0.42, 0.0, 0.84, 0.86, 0.82), st(0.24, -0.1, 0.82, 0.86, 0.82), st(0.1, 0, 0.98, 0.94, 0.96), st(0.02, 0.05, 1.1, 1.0, 1.05)];
    groups.push({ before: [loft(leg.reverse(), P.legs, 0.04, 26, [1, 0, 0]), ell([x + 0.03 * r, 0.03, z], [r * 1.16, 0.045, r * 1.12], P.legs, 0.035)], after: [], post: post('legskin', lineOf([[x, 0, z], [x, H * 0.5, z], [x, H * 1.05, z]], 14), r) });
    for (let i = 0; i < (front ? 5 : 4); i++) { const a = -1.15 + (2.3 * i) / (front ? 4 : 3), n = [Math.cos(a), 0, Math.sin(a)]; late.push(...of('nail', ell([x + 0.03 * r + n[0] * r * 1.07, 0.045, z + n[2] * r * 1.03], [0.016, 0.037, 0.031], P.legs, 0, [...n, ...Y, ...cross(n, Y)])).map((p) => ({ ...p, sharp: true }))); }
  }
  if (s.tail) {
    const [a, b, e] = s.tail.p, g = unit(sub(e, b)), r = s.tail.r;
    groups.push({ before: tube([add(c, [-l * 0.86, h * 0.3, 0]), a, b, e], [r * 1.7, r * 1.25, r * 0.78, r * 0.5], 20, P.tail, 0.05), after: [], post: post('trunkskin', lineOf([a, b, e], 16), r) });
    late.push(...of('bristle', seq(34, (i) => { const q = i * 2.4, k = 0.0075 * Math.sqrt(i), o = [Math.cos(q) * k, 0, Math.sin(q) * k], from = add(add(e, g, -0.1 + 0.004 * i), o, 0.4); return tube([from, add(add(from, g, 0.1), o, 1.3), add(add(from, g, 0.19 + 0.03 * ((i * 7) % 5) / 5), o, 2.0)], [0.0125, 0.0115, 0.0085], 4, P.tail); })));
  }
  const face = elephantHead(s, { asian });
  return { groups: [...groups, ...face.groups].map((g) => ({ ...g, post: { ...g.post, gain: 0.35 + 1.3 * d } })), late: [...late, ...face.late], blend: 0.06 };
}

/** A point on the skin of a loft: u along it, a around it (0 on top, 1.57 to the side). */
export function on(L, u, a) {
  const m = L.nodes.length - 1, f = clamp(u, 0, 1) * m, i = Math.min(m - 1, Math.floor(f)), t = f - i, mix = (r) => r[i] + (r[i + 1] - r[i]) * t, node = add(L.nodes[i], sub(L.nodes[i + 1], L.nodes[i]), t), g = unit(sub(L.nodes[i + 1], L.nodes[i]));
  let up = L.ups[i]; up = unit(add(up, g, -(up[0] * g[0] + up[1] * g[1] + up[2] * g[2])));
  const side = cross(g, up), c = Math.cos(a), s = Math.sin(a), r1 = c > 0 ? mix(L.top) : mix(L.bot), r2 = mix(L.wide);
  return { q: add(add(node, up, r1 * c), side, r2 * s), n: unit(add(up.map((v) => (v * c) / r1), side, s / r2)), g };
}
/** One lock of hair or a bristle: leaves along d and hangs down with its length. */
export const lock = (q, d, long, r, part, droop = 0.4, n = 3) => { const p = [q], v = [...unit(d)]; for (let i = 0; i < n; i++) { p.push(add(p[i], v, long / n)); v[1] -= droop / n; const l = len(v); v[0] /= l; v[1] /= l; v[2] /= l; } return p.slice(1).map((e, i) => cap(p[i], e, r * (1 - (i / n) * 0.75), r * (1 - ((i + 1) / n) * 0.75), part)); };

/** A quadruped from the numbers one reads off a side view. x counts from the middle, y from the floor. */
export function beast(X, { line, front, hind, z = [0.13, 0.13], kind, foot = 'hoof', step = 0.07, bulk = 1 }) {
  const body = loft(line.map(([x, y, t, b, w]) => [X + x, y, 0, t, b, w * bulk]), P.body, 0, 44), legs = [], late = [];
  const leg = (st, x0, zz, e, dx) => {
    const H = st[0][1], p = st.map(([x, y, f, b, w]) => [X + x0 + x + dx * (1 - y / H), y, zz * e * (1 + 0.12 * (1 - y / H)), f, b, w]), end = p.at(-1);
    legs.push(loft(p.reverse(), P.legs, 0.07, 34, [1, 0, 0]));
    const [fx, , fz] = end;
    if (foot === 'hoof') late.push(...of('hoof', loft([[fx + 0.012, 0.0, fz, 0.066, 0.05, 0.058], [fx + 0.002, 0.04, fz, 0.056, 0.048, 0.05], [fx - 0.01, 0.085, fz, 0.04, 0.04, 0.036]], P.legs, 0, 8, [1, 0, 0])).map((q) => ({ ...q, sharp: true })), ...of('ink', cap([fx + 0.084, 0.0, fz], [fx + 0.05, 0.075, fz], 0.0085, 0.006, P.legs)));
    if (foot === 'paw') { for (let i = 0; i < 4; i++) { const w = (i - 1.5) * 0.036, f = fx + 0.075 - Math.abs(i - 1.5) * 0.013; legs.push(ell([f, 0.034, fz + w], [0.042, 0.033, 0.0225], P.legs, 0.012), ell([f - 0.05, 0.05, fz + w * 0.9], [0.05, 0.03, 0.021], P.legs, 0.014)); late.push(...of('hoof', cap([f + 0.034, 0.034, fz + w], [f + 0.056, 0.018, fz + w], 0.0085, 0.0055, P.legs)).map((q) => ({ ...q, sharp: true }))); } legs.push(ell([fx - 0.02, 0.03, fz], [0.075, 0.035, 0.062], P.legs, 0.02)); }
    if (foot === 'toes') { for (const w of [-1, 1]) { legs.push(ell([fx + 0.05, 0.035, fz + w * 0.042], [0.075, 0.038, 0.043], P.legs, 0.016)); late.push(...of('hoof', ell([fx + 0.115, 0.032, fz + w * 0.042], [0.02, 0.02, 0.024], P.legs)).map((q) => ({ ...q, sharp: true }))); } legs.push(ell([fx - 0.01, 0.03, fz], [0.085, 0.034, 0.078], P.legs, 0.02)); }
  };
  for (const e of [1, -1]) { leg(front.st, front.x, z[0], e, step * e); leg(hind.st, hind.x, z[1], e, -step * e); }
  return { body, legs, late, group: { before: [body, ...legs], after: [], post: post(kind, { c: [X, line[2][1], 0], d: Y, u: [1, 0, 0], v: [0, 0, 1] }, 0.3) } };
}
/** Any solid moved and scaled. */
export const moved = (p, g, k) => ({ ...p, c: g(p.c), ...(p.e ? { e: g(p.e) } : {}), a: p.a * k, b: p.b * k, ...(p.d ? { d: p.d * k } : {}), k: p.k * k, ...(p.nodes ? { a: p.a, b: p.b, d: p.d, nodes: p.nodes.map(g), top: p.top.map((v) => v * k), bot: p.bot.map((v) => v * k), wide: p.wide.map((v) => v * k), most: p.most * k, reach: p.reach * k } : {}) });
/** The elephant's head again, small and somewhere else: a calf. */
export function calf(s, to, k, part, o = {}) {
  const c = s.head.c, g = (v) => add(to, sub(v, c), k), t = { heads: s.heads.slice(0, 1).map((h) => ({ ...h, c: g(h.c), s: h.s * k, eyes: h.eyes.map((e) => ({ c: g(e.c), r: e.r * k * 1.25 })) })), trunks: s.trunks.slice(0, 1).map((r) => ({ ...r, p: r.p.map(g), r: r.r.map((v) => v * k) })), ears: s.ears.slice(0, 2).map((e) => ({ ...e, base: g(e.base), from: g(e.from), s: e.s * k })), tusks: [] };
  const h = elephantHead(t, { tusks: false, ...o }), move = (q) => ({ ...q, part });
  return { groups: h.groups.map((a) => ({ ...a, post: { ...a.post, kind: 'calfhide' }, before: a.before.map(move), after: a.after.map(move) })), late: h.late.map(move) };
}
