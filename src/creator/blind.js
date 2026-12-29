// The elephant of the blind men: each of them touched one part and was sure that he knew the whole.
// The trunk is a snake, the legs are trees, the ears are fans, the tusks are spears, the body is a wall,
// the tail is a rope, and the head, in the oldest version of the tale, a jar.
import { add, sub, unit, cross, len, curve, random } from './skeleton.js';
import { P, ell, cap, box, cyl, hoop, tube, axes, upright, along, cut } from './styles.js';
import { BOX, ELL } from './solids.js';

const of = (tone, list) => list.map((p) => ({ ...p, tone }));
const seen = (e) => e.s > 0.12;
const lineOf = (p, n = 22) => { const [c] = curve(p, n), run = [0]; for (let i = 1; i < c.length; i++) run.push(run[i - 1] + len(sub(c[i], c[i - 1]))); return { points: c.flat(), run }; };
const mid = (a, b, t) => add(a, sub(b, a), t);
const post = (kind, frame, fat) => ({ type: 'relief', kind, w: 0.05, frame, fat });

export function blind(s, d, doc) {
  const next = random(`${doc.look.seed}blind`), groups = [], after = [], { c, l, h, w } = s.core, j = (k) => (next() - 0.5) * k;
  if (s.body) {
    // A wall, laid in courses around the body
    const wall = [ell(c, [l * 0.98, h * 0.98, w * 0.98], P.body), ...s.legs.slice(0, 4).map((g) => ell([g.a[0], c[1] - h * 0.42, g.a[2] * 0.9], [g.r * 1.35, h * 0.42, g.r * 1.25], P.body, 0.12))];
    groups.push({ before: wall, post: post('brick', { c, d: [0, 1, 0], u: [1, 0, 0], v: [0, 0, 1] }, [l, h, w]) });
    // A few bricks have worked loose
    for (let i = 0; i < Math.round(20 * d); i++) { const a = next() * 6.283, y = -0.25 + 0.75 * next(), k = Math.sqrt(1 - y * y), v = [Math.cos(a) * k, y, Math.sin(a) * k], q = add(c, [v[0] * l, v[1] * h, v[2] * w]), n = unit([v[0] / l, v[1] / h, v[2] / w]), t = unit(cross([0, 1, 0], n)); after.push({ ...box(add(q, n, 0.012), [0.105, 0.043, 0.05], 0.007, P.body, 0, axes(unit(add(t, n, j(0.5))), unit(cross(n, t)), n)), tone: 'clay' }); }
    for (const q of s.allHeads ?? s.heads) { const f = Math.cos(q.turn) < -0.5 ? -1 : 1, from = add(c, [l * 0.62 * f, h * 0.2, 0]); after.push(...of('jar', [cap(from, q.c, 0.2 * q.s, 0.17 * q.s, P.body)])); }
  }
  for (const n of s.heads) {
    // The jar, with a rim, two bands and a crack
    const S = n.s, up = [0, 1, 0], y = (t) => add(n.c, [0, t * S, 0]);
    groups.push({ before: [ell(y(0), [0.36 * S, 0.33 * S, 0.34 * S], P.head), cap(y(0.2), y(0.36), 0.2 * S, 0.185 * S, P.head, 0.06)], post: post('jar', { c: n.c, d: up, u: n.fwd, v: cross(n.fwd, up) }, [0.36 * S, 0.33 * S, 0.34 * S]), tone: 'jar' });
    after.push(...of('jar', [hoop(y(0.41), 0.205 * S, 0.042 * S, P.head, upright(up))]), { ...cut(cap(y(0.24), y(0.7), 0.125 * S, 0.165 * S, P.head, 0.015)), tone: 'dark' });
    for (const e of n.eyes) { const v = unit(sub(e.c, n.c)); after.push(...of('jar', [hoop(add(e.c, v, 0.012), e.r * 1.25, e.r * 0.42, P.head, upright(v))]), { ...ell(add(e.c, v, -0.01), [e.r, e.r, e.r], P.head), tone: 'ink' }); }
  }
  for (const t of s.trunks) {
    // The snake lies around the jar with its tail and hangs down where the trunk would be
    const head = (s.allHeads ?? s.heads).reduce((a, b) => (len(sub(b.c, t.p[0])) < len(sub(a.c, t.p[0])) ? b : a)), S = head.s, z = cross(head.fwd, [0, 1, 0]), at = (x, y, k) => add(add(add(head.c, head.fwd, x * S), [0, y * S, 0]), z, k * S);
    const tail = s.heads.length ? [at(0.02, 0.4, -0.29), at(-0.24, 0.34, -0.26), at(-0.42, 0.24, 0.02), at(-0.2, 0.17, 0.36), at(0.2, 0.15, 0.34)] : [], p = [...tail, ...(tail.length ? [at(0.4, 0.06, 0.08)] : [t.p[0]]), ...t.p.slice(1)], n = p.length, k = t.r[1] / 0.17;
    const fat = p.map((_, i) => { const u = i / (n - 1); return k * (u < 0.4 ? 0.022 + 0.25 * u : u < 0.88 ? 0.122 + 0.02 * Math.sin((u - 0.4) * 6) : 0.092); });
    const tip = p.at(-1), before = p.at(-2), f = unit(sub(tip, before)), Z = Math.abs(f[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1], side = unit(sub(Z, f.map((v) => v * (f[0] * Z[0] + f[1] * Z[1] + f[2] * Z[2])))), top = unit(cross(side, f)), q = (a, b = 0, e = 0) => add(add(add(tip, f, a * k), top, b * k), side, e * k), F = axes(f, top, side);
    groups.push({ before: [...tube(p, fat, 64, P.trunk), ell(q(0.07, 0.012), [0.155 * k, 0.078 * k, 0.118 * k], P.trunk, 0.05, F), ell(q(0.17, 0.0), [0.1 * k, 0.056 * k, 0.076 * k], P.trunk, 0.05, F)], post: post('snake', lineOf(p, 40), 0.12 * k) });
    for (const e of [1, -1]) after.push({ ...cut(box(q(0.2, -0.018, 0.105 * e), [0.13 * k, 0.0085, 0.055 * k], 0.004, P.trunk, 0, axes(unit(add(f, top, 0.12)), unit(add(top, f, -0.12)), side))), tone: 'ink' });
    for (const e of [1, -1]) {
      after.push({ ...ell(q(0.12, 0.045, 0.088 * e), [0.031 * k, 0.031 * k, 0.031 * k], P.trunk), tone: 'gold' }, { ...ell(q(0.13, 0.05, 0.113 * e), [0.009 * k, 0.026 * k, 0.012 * k], P.trunk, 0, F), tone: 'ink' }, { ...ell(q(0.115, 0.077, 0.082 * e), [0.052 * k, 0.013 * k, 0.026 * k], P.trunk, 0.012, F), tone: 'snake' }, { ...cut(ell(q(0.26, 0.012, 0.03 * e), [0.01, 0.01, 0.01], P.trunk)), tone: 'dark' });
      after.push(...of('red', tube([q(0.25, -0.02, 0.0), q(0.36, -0.03, 0.004 * e), q(0.42, -0.028, 0.03 * e), q(0.48, 0.0, 0.066 * e)], [0.018, 0.017, 0.014, 0.01], 9, P.trunk)));
    }
  }
  for (const g of s.legs) {
    // A tree: flared at the bottom, roots, a stump of a branch, a mushroom
    const r = g.r, top = add(g.a, [0, 0.12, 0]), roots = [], x = g.b[0], z = g.b[2];
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 + j(0.5), k = 0.85 + 0.5 * next(); roots.push(...tube([[x + Math.cos(a) * r * 0.35, 0.3, z + Math.sin(a) * r * 0.35], [x + Math.cos(a) * r * 0.85, 0.12, z + Math.sin(a) * r * 0.85], [x + Math.cos(a + 0.15) * r * 1.35 * k, 0.045, z + Math.sin(a + 0.15) * r * 1.35 * k], [x + Math.cos(a + 0.3) * r * 1.8 * k, 0.005, z + Math.sin(a + 0.3) * r * 1.8 * k]], [r * 0.4, r * 0.36, r * 0.24, r * 0.1], 8, P.legs, 0.05)); }
    groups.push({ before: [cap(top, [x, 0.02, z], r * 0.93, r * 0.98, P.legs), ...roots, ell([x + r * 0.7, g.a[1] * 0.62, z + r * 0.55 * Math.sign(z || 1)], [r * 0.45, r * 0.5, r * 0.45], P.legs, 0.06)], post: post('bark', lineOf([[x, 0, z], mid([x, 0, z], top, 0.5), top], 12), r) });
    const a = (z < 0 ? -1 : 1) * (0.5 + next() * 1.4), o = [Math.cos(a), 0.55, Math.sin(a)], b0 = [x + Math.cos(a) * r * 0.75, g.a[1] * (0.42 + 0.25 * next()), z + Math.sin(a) * r * 0.75], b1 = add(b0, unit(o), 0.17), b2 = add(b1, unit([o[0], 1.1, o[2]]), 0.1);
    after.push(...of('bark', tube([b0, b1, b2], [0.045, 0.034, 0.024], 8, P.legs, 0.03)));
    for (let i = 0; i < Math.round(7 - 5 * d * d); i++) { const q = i * 1.05, v = unit([o[0] * 0.5 + Math.cos(q), 0.35 + 0.7 * next(), o[2] * 0.5 + Math.sin(q)]), n = unit(cross(v, [j(1), 1, j(1)])); after.push({ ...ell(add(b2, v, 0.078), [0.09, 0.015, 0.038], P.legs, 0, axes(v, n, unit(cross(v, n)))), tone: 'leaf' }); }
    const m = a + 2.4; for (const [y, k] of [[0.24, 1], [0.33, 0.7], [0.42, 0.85], [0.16, 0.6]].slice(0, Math.round(4 * d))) after.push({ ...ell([x + Math.cos(m) * r * 1.02, y, z + Math.sin(m) * r * 1.02], [0.075 * k, 0.026 * k, 0.075 * k], P.legs), tone: 'mushroom' }, { ...ell([x + Math.cos(m) * r * 1.0, y - 0.017 * k, z + Math.sin(m) * r * 1.0], [0.062 * k, 0.018 * k, 0.062 * k], P.legs), tone: 'cream' });
  }
  for (const e of s.ears) if (seen(e)) {
    // A pleated palm-leaf fan with a bound edge and a wrapped handle
    const m = 15, long = 0.62 * e.s, dirs = []; for (let i = 0; i <= m; i++) { const a = -1.2 + (2.4 * i) / m; dirs.push(add(e.dir.map((v) => v * Math.cos(a)), e.up, Math.sin(a))); }
    const reach = (i) => long * (0.93 + 0.07 * Math.cos((i / m) * 9)), pleat = [];
    for (let i = 0; i < m; i++) { const u = unit(add(dirs[i], dirs[i + 1])), v = unit(sub(dirs[i + 1], dirs[i])), lean = i % 2 ? 0.55 : -0.55, V = unit(add(v, e.n, lean)), N = unit(cross(u, V)), L = reach(i); for (let k = 0; k < 6; k++) { const r0 = L * (0.12 + 0.147 * (k + 0.5)); pleat.push({ ...box(add(e.base, u, r0), [L * 0.078, r0 * 0.098, 0.0155], 0.004, P.ears, 0, axes(u, V, N)), tone: 'palm' }); } }
    after.push(...pleat, ...of('cane', dirs.flatMap((v, i) => tube([add(e.base, v, 0.05), add(add(e.base, v, reach(i) * 1.015), e.n, i % 2 ? 0.02 : -0.02)], [0.013, 0.0105], 3, P.ears))), ...of('cane', tube(dirs.map((v, i) => add(add(e.base, v, reach(i) * 1.0), e.n, i % 2 ? 0.02 : -0.02)), 0.021, 60, P.ears)), ...of('cane', tube(dirs.map((v) => add(e.base, v, long * 0.46)), 0.0135, 40, P.ears)));
    const back = unit(sub(e.base, e.from)), grip = [e.from, add(e.from, sub(e.base, e.from), 0.5), add(e.base, e.dir, 0.1)];
    after.push(...of('wood', tube(grip, [0.05, 0.05, 0.046], 8, P.ears)), ...of('red', Array.from({ length: 7 }, (_, i) => hoop(add(e.base, e.dir, -0.05 + 0.026 * i), 0.047, 0.0145, P.ears, upright(e.dir)))));
  }
  for (const t of s.tusks) {
    // A spear: ash pole, bound socket, a leaf-shaped blade with a ridge
    const v = unit(sub(t.p[2], t.p[0])), L = len(sub(t.p[2], t.p[0])) * 1.25 + 0.08, r = Math.max(0.026, t.r * 0.62), q = (a) => add(t.p[0], v, a), n = Math.abs(v[1]) > 0.8 ? [0, 0, 1] : [0, 1, 0], fl = unit(cross(v, n)), fn = unit(cross(fl, v)), A = axes(v, fl, fn);
    after.push(...of('wood', [cap(t.from, q(0), r * 1.1, r, P.tusks), cap(q(0), q(L), r, r * 0.92, P.tusks)]), ...of('rope', Array.from({ length: 5 }, (_, i) => hoop(q(L - 0.115 + 0.022 * i), r * 1.12, 0.0125, P.tusks, upright(v)))), ...of('steel', [cap(q(L - 0.01), q(L + 0.09), r * 1.02, r * 0.55, P.tusks), ell(q(L + 0.19), [0.165, 0.064, 0.0145], P.tusks, 0, A), ell(q(L + 0.27), [0.125, 0.036, 0.0125], P.tusks, 0, A), cap(q(L + 0.05), q(L + 0.35), 0.019, 0.008, P.tusks)]));
  }
  if (s.tail) {
    const p = s.tail.p, end = p[2], v = unit(sub(p[2], p[1])), r = Math.max(0.052, s.tail.r * 1.1), F = Math.abs(v[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1];
    groups.push({ before: tube(p, r, 16, P.tail), post: post('rope', lineOf(p, 14), r) });
    after.push(...of('rope', [cap(add(c, [-l * 0.8, h * 0.12, 0]), p[0], 0.06, r * 0.9, P.tail), hoop(add(end, v, -0.01), r * 0.72, r * 0.55, P.tail, upright(unit(add(v, F, 0.5)))), hoop(add(end, v, 0.035), r * 0.66, r * 0.52, P.tail, upright(unit(add(v, F, -0.6))))]));
    for (let i = 0; i < 16; i++) { const a = i * 2.4, k = 0.022 * Math.sqrt(i), o = add([Math.cos(a) * k, 0, 0], F, Math.sin(a) * k); after.push(...of('rope', tube([add(end, v, 0.02), add(add(end, v, 0.09), o, 0.7), add(add(end, v, 0.18 + 0.03 * next()), o, 1.35)], [0.016, 0.0145, 0.011], 5, P.tail))); }
  }
  return { groups, late: after };
}
