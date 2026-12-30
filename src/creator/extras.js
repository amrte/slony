// Parts that not every elephant has. They are built on the straight elephant, like everything else,
// and carried to the pose by the joint of the part they sit on.
import { add, sub, unit, cross, len, random, PARTS } from './skeleton.js';
import { ell, cap, box, cyl, hoop, flat, tube, axes, upright, along, cut } from './styles.js';
import { CONE, TOR, BOWL } from './solids.js';
import { turned, flipped } from './posing.js';

export const EXTRAS = ['eyes', 'mouth', 'feet', 'hair', 'wings', 'back', 'hat', 'held'];
export const ALL = [...PARTS, ...EXTRAS];
const X = Object.fromEntries(ALL.map((n, i) => [n, i]));

/** What can be chosen. The first of each is what an elephant starts with. */
export const KINDS = {
  eyes: { plain: 'As the style has them', big: 'Bulging', hollow: 'Hollow', sleepy: 'Sleepy', glasses: 'With glasses' },
  mouth: { plain: 'Closed', open: 'Open', tongue: 'Tongue out' },
  feet: { plain: 'As the style has them', toes: 'Round toes', claws: 'Claws', boots: 'Boots', wheels: 'Wheels' },
  hair: { none: 'None', tuft: 'Tuft', mohawk: 'Mohawk', fringe: 'Fringe', woolly: 'Woolly mammoth' },
  wings: { none: 'None', bird: 'Bird', bat: 'Bat', butterfly: 'Butterfly', bee: 'Bee' },
  back: { none: 'Bare', hump: 'Camel hump', humps: 'Two humps', plates: 'Dinosaur plates', spikes: 'Row of spikes', shell: 'Turtle shell', saddle: 'Saddle', tower: 'Tower' },
  hat: { none: 'None', party: 'Party hat', top: 'Top hat', crown: 'Crown', fez: 'Fez', bow: 'Bow', horn: 'Unicorn horn', horns: 'Horns', antlers: 'Antlers' },
  held: { none: 'Nothing', ball: 'Ball', flower: 'Flower', star: 'Star', heart: 'Heart', balloon: 'Balloon', umbrella: 'Umbrella', branch: 'Branch' },
};
export const more = () => ({
  eyes: { kind: 'plain', s: 1, x: 0, y: 0 }, mouth: { kind: 'plain', s: 1, open: 0.5 }, feet: { kind: 'plain', s: 1, n: 4 }, hair: { kind: 'none', s: 1 },
  wings: { kind: 'none', s: 1, up: 0.5, back: 0.4 }, back: { kind: 'none', s: 1, n: 6 }, hat: { kind: 'none', s: 1 }, held: { kind: 'none', s: 1 },
});

const cone = (c, r, h, part, R) => ({ t: CONE, c, R, a: r, b: h, d: r, k: 0, part, op: 0 });
const ring = (c, r, t, part, dir) => ({ t: TOR, c, R: upright(dir), a: r, b: t, k: 0, part, op: 0 });

/** big: things large enough for the pattern of the style. small: details that stay solid. */
export function extras(s, doc) {
  const m = { ...more(), ...doc.more }, big = [], small = [], { c, l, h, w } = s.core, next = random(`${doc.look.seed}x`);
  const { eyes, mouth, feet, hair, wings, back, hat, held } = m;
  for (const n of s.heads) {
    const z = cross(n.fwd, [0, 1, 0]), at = (x, y, k = 0) => add(add(add(n.c, n.fwd, x * n.s), [0, y * n.s, 0]), z, k * n.s), S = n.s, F = axes(n.fwd, [0, 1, 0], z);
    if (eyes.kind !== 'plain') for (const e of n.eyes) {
      const v = sub(e.c, n.c), out = unit([v[0] * 0.55, v[1] * 0.4, v[2]]), r = e.r;
      if (eyes.kind === 'big') small.push(ell(add(e.c, out, r * 0.35), [r * 1.6, r * 1.6, r * 1.6], X.eyes), cut(ell(add(e.c, out, r * 1.95), [r * 0.62, r * 0.62, r * 0.62], X.eyes)));
      if (eyes.kind === 'hollow') small.push(cut(ell(add(e.c, out, r * 0.3), [r * 1.5, r * 1.5, r * 1.5], X.eyes, 0.012)));
      if (eyes.kind === 'sleepy') { const u = unit(cross(out, [0, 1, 0])), p = [-1, -0.5, 0, 0.5, 1].map((t) => add(add(add(e.c, u, t * r * 1.5), [0, -r * 0.55 * (1 - t * t) + r * 0.2, 0]), out, r * (1.05 - 0.55 * t * t))); small.push(ell(e.c, [r * 1.35, r * 1.25, r * 1.35], X.eyes, 0.02), ...tube(p, r * 0.34, 10, X.eyes, 0.01)); }
      if (eyes.kind === 'glasses') small.push(ring(add(e.c, out, r * 0.7), r * 2.3, r * 0.42, X.eyes, out), cap(add(e.c, out, r * 0.5), add(e.c, out, -r * 2), r * 0.6, r * 0.6, X.eyes));
    }
    if (eyes.kind === 'glasses' && n.eyes.length > 1) { const [a, b] = n.eyes, r = a.r, q = (e) => add(add(e.c, n.fwd, r * 2.1), [0, r * 0.4, 0]); small.push(...tube([q(a), add(add(add(q(a), sub(q(b), q(a)), 0.5), n.fwd, 0.12 * S), [0, 0.1 * S, 0]), q(b)], r * 0.42, 14, X.eyes)); }
    if (mouth.kind !== 'plain') {
      const o = mouth.open, k = mouth.s, tip = at(0.1 + 0.27 * k, -0.33 - 0.24 * o);
      small.push(cap(at(0, -0.2), tip, 0.13 * S, 0.075 * S * Math.sqrt(k), X.mouth, 0.05), cut(ell(add(at(0.05 + 0.18 * k, -0.24 - 0.08 * o), [0, 0, 0]), [0.17 * S * k, (0.02 + 0.1 * o) * S, 0.085 * S], X.mouth, 0.015, along(add(n.fwd, [0, -0.35 - 0.7 * o, 0])))));
      if (mouth.kind === 'tongue') small.push(...tube([at(0.06, -0.27 - 0.1 * o), at(0.08 + 0.24 * k, -0.27 - 0.2 * o), at(0.14 + 0.3 * k, -0.42 - 0.26 * o), at(0.12 + 0.3 * k, -0.58 - 0.26 * o)], [0.05 * S, 0.055 * S, 0.055 * S, 0.045 * S], 12, X.mouth));
    }
    const top = (x, k = 0) => at(x, 0.35 * Math.sqrt(Math.max(0.05, 1 - (x / 0.38) ** 2 - (k / 0.36) ** 2)), k), H = hair.s;
    if (hair.kind === 'tuft') for (let i = 0; i < 9; i++) { const a = i * 2.4, k = 0.055 * Math.sqrt(i), p = top(Math.cos(a) * k, Math.sin(a) * k); small.push(...tube([add(p, [0, -0.08, 0]), add(p, [Math.cos(a) * 0.04 * i * 0.4, 0.13 * H, Math.sin(a) * 0.04 * i * 0.4]), add(p, [Math.cos(a) * 0.035 * i * H - 0.05, (0.24 - 0.012 * i) * H, Math.sin(a) * 0.035 * i * H])], [0.04, 0.034, 0.02], 6, X.hair)); }
    if (hair.kind === 'mohawk') for (let i = 0; i < 9; i++) { const x = 0.24 - 0.068 * i, p = top(x), d = unit([x * 0.9 - 0.05, 1, 0]), v = add(n.fwd.map((q) => q * d[0]), [0, d[1], 0]); big.push(cap(add(p, v, -0.06), add(p, v, 0.23 * H * Math.sin(0.5 + (i / 8) * 2.1)), 0.05, 0.026, X.hair)); }
    if (hair.kind === 'fringe') for (let i = 0; i < 9; i++) { const k = -0.18 + 0.045 * i, on = (t) => { const a = 1.25 - 1.0 * t * H, R = 0.385 + 0.03 * t; return at(Math.cos(a) * R, Math.sin(a) * R, k * (1 + 0.45 * t)); }; small.push(...tube([on(0), on(0.35), on(0.7), on(1 + 0.12 * (i % 3))], [0.045, 0.045, 0.04, 0.02], 9, X.hair)); }
    if (hat.kind !== 'none') {
      const k = hat.s * S, p = at(-0.03, 0.32), up = [0, 1, 0], U = upright(up), y = (t) => add(p, [0, t * k, 0]);
      if (hat.kind === 'party') big.push(cone(y(0.24), 0.17 * k, 0.28 * k, X.hat, U), ell(y(0.53), [0.06 * k, 0.06 * k, 0.06 * k], X.hat));
      if (hat.kind === 'top') big.push(cyl(y(0.03), 0.31 * k, 0.03 * k, X.hat, U), cyl(y(0.22), 0.19 * k, 0.2 * k, X.hat, U), ring(y(0.09), 0.19 * k, 0.025 * k, X.hat, up));
      if (hat.kind === 'fez') { for (let i = 0; i < 9; i++) big.push(cyl(y(0.02 + 0.032 * i), (0.215 - 0.008 * i) * k, 0.024 * k, X.hat, U, 0.012)); big.push(cap(y(0.26), y(0.34), 0.03 * k, 0.03 * k, X.hat), ...tube([y(0.34), add(y(0.35), [-0.1 * k, 0, 0.1 * k]), add(y(0.28), [-0.15 * k, 0, 0.19 * k]), add(y(0.12), [-0.15 * k, 0, 0.21 * k])], [0.028 * k, 0.026 * k, 0.026 * k, 0.045 * k], 12, X.hat)); }
      if (hat.kind === 'crown') { small.push(cyl(y(0.09), 0.23 * k, 0.09 * k, X.hat, U)); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283, q = add(y(0.16), [Math.cos(a) * 0.2 * k, 0, Math.sin(a) * 0.2 * k]); small.push(cap(q, add(q, [Math.cos(a) * 0.05 * k, 0.17 * k, Math.sin(a) * 0.05 * k]), 0.05 * k, 0.02 * k, X.hat), ell(add(q, [Math.cos(a) * 0.055 * k, 0.19 * k, Math.sin(a) * 0.055 * k]), [0.036 * k, 0.036 * k, 0.036 * k], X.hat)); } small.push(cut(cyl(y(0.24), 0.155 * k, 0.12 * k, X.hat, U))); }
      if (hat.kind === 'bow') { for (const e of [1, -1]) { const v = unit(add(z.map((t) => t * e), [0, 0.3, 0])); big.push(flat('heart', add(y(0.1), v, 0.2 * k), 0.2 * k, 0.21 * k, 0.05 * k, X.hat, axes(unit(cross(v, n.fwd)), v, n.fwd))); } big.push(ell(y(0.09), [0.085 * k, 0.08 * k, 0.08 * k], X.hat, 0.02)); }
      if (hat.kind === 'horn') { const a = at(0.2, 0.24), d = unit(add(n.fwd, [0, 1.1, 0])); big.push(cap(add(a, d, -0.05), add(a, d, 0.55 * k), 0.075 * k, 0.02 * k, X.hat)); for (let i = 1; i < 6; i++) small.push(ring(add(a, d, 0.085 * i * k), (0.075 - 0.0095 * i) * k, 0.018 * k, X.hat, unit(add(d, z, 0.35)))); }
      if (hat.kind === 'horns') for (const e of [1, -1]) big.push(...tube([at(0.02, 0.2, 0.12 * e), at(0.02, 0.2 + 0.16 * hat.s, 0.12 * e + 0.2 * e * hat.s), at(0.06, 0.2 + 0.42 * hat.s, 0.12 * e + 0.2 * e * hat.s), at(0.12, 0.2 + 0.56 * hat.s, 0.12 * e + 0.08 * e * hat.s)], [0.085 * k, 0.075 * k, 0.05 * k, 0.018 * k], 14, X.hat));
      if (hat.kind === 'antlers') for (const e of [1, -1]) { const q = (x, a, b) => at(x, 0.2 + a * hat.s, (0.1 + b * hat.s) * e); big.push(...tube([q(-0.02, 0, 0), q(-0.08, 0.25, 0.12), q(-0.12, 0.5, 0.26), q(0, 0.78, 0.28)], [0.055 * k, 0.048 * k, 0.04 * k, 0.028 * k], 14, X.hat), cap(q(-0.08, 0.25, 0.12), q(0.14, 0.42, 0.1), 0.04 * k, 0.026 * k, X.hat), cap(q(-0.12, 0.5, 0.26), q(-0.2, 0.68, 0.48), 0.036 * k, 0.026 * k, X.hat), cap(q(-0.1, 0.38, 0.19), q(0.06, 0.58, 0.36), 0.036 * k, 0.026 * k, X.hat)); }
    }
  }
  if (feet.kind !== 'plain') for (const g of s.legs) {
    const r = g.r, f = feet.s, [x, , z] = g.b, on = (a, d, y) => [x + Math.cos(a) * d, y, z + Math.sin(a) * d];
    if (feet.kind === 'toes' || feet.kind === 'claws') {
      small.push(ell([x, 0.05, z], [r * 1.15 * f, 0.09, r * 1.15 * f], X.feet, 0.04));
      for (let i = 0; i < feet.n; i++) { const a = feet.n > 1 ? -1.05 + (2.1 * i) / (feet.n - 1) : 0; small.push(feet.kind === 'toes' ? ell(on(a, r * 1.12 * f, 0.055), [0.062 * f, 0.06 * f, 0.062 * f], X.feet, 0.015) : cap(on(a, r * 0.95 * f, 0.075), on(a, r * 1.2 * f + 0.13 * f, 0.03), 0.052 * f, 0.02, X.feet)); }
    }
    if (feet.kind === 'boots' && g.line) { const L = g.line, top = L.at(-1); for (let i = 1; i < L.length; i++) big.push(cap(L[i - 1].q, L[i].q, Math.max(L[i - 1].r, 0.05) * 1.28 * f, Math.max(L[i].r, 0.05) * 1.28 * f, X.feet, 0.01)); big.push(ring(top.q, Math.max(top.r, 0.05) * 1.2 * f, 0.022 * f, X.feet, unit(sub(top.q, L.at(-2).q))), ell([x + r * 0.55 * f, 0.045, z], [r * 1.75 * f, 0.055 * f, r * 1.3 * f], X.feet, 0.03), cyl([x + r * 0.45 * f, 0.014, z], r * 1.55 * f, 0.014, X.feet)); }
    else if (feet.kind === 'boots') big.push(cyl([x, g.a[1] * 0.2, z], r * 1.2 * f, g.a[1] * 0.2, X.feet), ring([x, g.a[1] * 0.4, z], r * 1.17 * f, 0.04 * f, X.feet, [0, 1, 0]), ell([x + r * 0.75 * f, 0.07, z], [r * 1.35 * f, 0.13 * f, r * 1.05 * f], X.feet, 0.05), cyl([x, 0.03, z], r * 1.3 * f, 0.03, X.feet), cyl([x + r * 0.85 * f, 0.03, z], r * 1.2 * f, 0.03, X.feet));
    if (feet.kind === 'wheels') { const R = 0.2 * f, e = z < 0 ? -1 : 1, A = upright([0, 0, 1]); big.push(cyl([x, R, z + e * (r + 0.05)], R, 0.045, X.feet, A), ring([x, R, z + e * (r + 0.05)], R - 0.03, 0.045, X.feet, [0, 0, 1])); small.push(cyl([x, R, z], 0.05, r + 0.13, X.feet, A), cyl([x, R, z + e * (r + 0.1)], 0.075 * f, 0.03, X.feet, A)); }
  }
  if (s.body) {
    const ridge = (u, k = 0) => [c[0] + u * l, c[1] + h * Math.sqrt(Math.max(0.04, 1 - u * u - k * k)), c[2] + k * w], K = back.s;
    if (hair.kind === 'woolly') for (let i = 0; i < 74; i++) { const u = -0.92 + 1.75 * next(), e = i % 2 ? 1 : -1, k = (0.45 + 0.5 * next()) * Math.sqrt(1 - Math.min(0.9, u * u)), p = ridge(u, k * e), low = (0.3 + 0.35 * next()) * hair.s; big.push(...tube([add(p, [0, -0.03, -0.04 * e]), add(p, [-0.02, -low * 0.5, 0.075 * e]), add(p, [-0.05, -low, 0.05 * e])], [0.05, 0.05, 0.022], 5, X.hair)); }
    if (back.kind === 'hump') big.push(ell(ridge(-0.05), [0.34 * K, 0.36 * K, 0.27 * K], X.back, 0.12));
    if (back.kind === 'humps') for (const u of [-0.42, 0.34]) big.push(ell(ridge(u), [0.23 * K, 0.36 * K, 0.21 * K], X.back, 0.1));
    if (back.kind === 'plates' || back.kind === 'spikes') for (let i = 0; i < back.n; i++) {
      const u = back.n > 1 ? -0.82 + (1.5 * i) / (back.n - 1) : 0, p = ridge(u), v = unit([u * 0.5, 1, 0]), k = K * (0.6 + 0.4 * Math.sin(((i + 0.5) / back.n) * Math.PI)), R = axes([v[1], -v[0], 0], v, [0, 0, 1]);
      if (back.kind === 'plates') big.push(box(add(p, v, 0.13 * k), [0.17 * k, 0.17 * k, 0.034], 0.02, X.back, 0, axes(unit(add([R[0], R[1], R[2]], v)), unit(sub(v, [R[0], R[1], R[2]])), [0, 0, 1])), cap(add(p, v, -0.04), add(p, v, 0.2 * k), 0.06 * k, 0.045, X.back));
      else big.push(cap(add(p, v, -0.05), add(p, v, 0.34 * k), 0.085 * Math.sqrt(k), 0.018, X.back));
    }
    if (back.kind === 'shell') { big.push(ell(add(c, [-l * 0.04, h * 0.22, 0]), [l * 0.92, h * (0.8 + 0.25 * K), w * 1.12], X.back, 0.02), { t: TOR, c: add(c, [-l * 0.04, h * 0.2, 0]), R: upright([0, 1, 0]), a: w * 1.02, b: 0.045, k: 0, part: X.back, op: 0 }); for (const [u, k] of [[0, 0], [0.42, 0], [-0.46, 0], [0.2, 0.5], [0.2, -0.5], [-0.26, 0.5], [-0.26, -0.5], [0.58, 0.42], [0.58, -0.42], [-0.62, 0.42], [-0.62, -0.42]]) { const y = Math.sqrt(Math.max(0, 1 - u * u - k * k)), p = add(c, [-l * 0.04 + u * l * 0.92, h * 0.22 + y * h * (0.8 + 0.25 * K), k * w * 1.12]); small.push(ell(p, [0.16, 0.05 * K, 0.16], X.back, 0.02, upright([u / l, y / h, k / w]))); } }
    if (back.kind === 'saddle' || back.kind === 'tower') {
      const n = 13; for (let i = 0; i < n; i++) { const a = -1.25 + (2.5 * i) / (n - 1), v = [0, Math.cos(a), Math.sin(a)], p = add(c, [0.02, v[1] * h, v[2] * w]), o = unit([0, v[1] / h, v[2] / w]); big.push(box(p, [l * 0.4, 0.045, 0.1 * (w / 0.5)], 0.02, X.back, 0, axes([1, 0, 0], o, cross([1, 0, 0], o)))); }
      const y = c[1] + h + 0.03, x = c[0] + 0.02;
      if (back.kind === 'saddle') big.push(ell([x, y + 0.03 * K, 0], [0.3 * K, 0.1 * K, 0.22 * K], X.back, 0.02), ell([x - 0.26 * K, y + 0.12 * K, 0], [0.07 * K, 0.15 * K, 0.19 * K], X.back, 0.05), cap([x + 0.24 * K, y, 0], [x + 0.29 * K, y + 0.19 * K, 0], 0.06 * K, 0.05 * K, X.back, 0.04));
      else {
        const B = (a, b) => big.push(box(a, b, 0.012, X.back)); B([x, y + 0.05 * K, 0], [0.32 * K, 0.06 * K, 0.27 * K]); B([x, y + 0.2 * K, 0], [0.29 * K, 0.12 * K, 0.24 * K]); small.push(cut(box([x, y + 0.27 * K, 0], [0.23 * K, 0.12 * K, 0.18 * K], 0.01, X.back)));
        for (const a of [1, -1]) for (const b of [1, -1]) small.push(cap([x + 0.25 * K * a, y + 0.1 * K, 0.2 * K * b], [x + 0.25 * K * a, y + 0.62 * K, 0.2 * K * b], 0.035 * K, 0.035 * K, X.back));
        B([x, y + 0.63 * K, 0], [0.33 * K, 0.035 * K, 0.28 * K]); big.push({ ...cone([x, y + 0.8 * K, 0], 0.27 * K, 0.17 * K, X.back, upright([0, 1, 0])) }, ell([x, y + 0.98 * K, 0], [0.05 * K, 0.05 * K, 0.05 * K], X.back));
      }
    }
    if (wings.kind !== 'none') for (const e of [1, -1]) {
      const root = add(c, [l * 0.2, h * 0.62, w * 0.6 * e]), k = wings.s, a = wings.up * 1.35, sweep = -0.15 - 1.1 * wings.back, out = unit([sweep, Math.sin(a), Math.cos(a) * e]), aft = unit(sub([-1, 0.12, 0], out.map((v) => v * (-out[0] + 0.12 * out[1])))), n = unit(cross(out, aft));
      const P = (x, y) => add(add(root, out, x * k), aft, y * k), leaf = (x, y, ang, long, wide, t = 0.032) => { const d = add(out.map((v) => v * Math.cos(ang)), aft, Math.sin(ang)); big.push(ell(add(P(x, y), d, long * k * 0.9), [long * k, wide * k, t], X.wings, 0.015, axes(d, unit(cross(n, d)), n))); };
      small.push(cap(add(c, [l * 0.2, h * 0.3, 0]), root, 0.09, 0.075, X.wings, 0.05));
      if (wings.kind === 'bird') { big.push(...tube([P(0, 0), P(0.3, -0.08), P(0.62, 0)], [0.075, 0.07, 0.045], 8, X.wings, 0.03)); for (let i = 0; i < 7; i++) leaf(0.08 * i + 0.05, 0, 1.45 - 0.2 * i, 0.2 + 0.035 * i, 0.075, 0.03 + 0.002 * i); }
      if (wings.kind === 'bat') { const tips = [[0.95, 0.12], [0.78, 0.5], [0.5, 0.68], [0.12, 0.6]]; big.push(...tube([P(0, 0), P(0.22, -0.12), P(0.4, -0.06)], [0.07, 0.06, 0.05], 6, X.wings, 0.03)); tips.forEach(([x, y], i) => { big.push(...tube([P(i === 3 ? 0 : 0.4, i === 3 ? 0 : -0.06), P(x * 0.72, y * 0.62 - 0.03), P(x, y)], [0.042, 0.036, 0.022], 7, X.wings)); if (i) { const [p, q] = tips[i - 1]; for (let j = 0; j < 7; j++) { const t = (j + 0.5) / 7, b = [p + (x - p) * t, q + (y - q) * t], f = 0.8 + 0.7 * (t - 0.5) ** 2; big.push(cap(P(0.3 - 0.1 * i, 0), P(b[0] * f, b[1] * f), 0.04, 0.03, X.wings)); } } }); }
      if (wings.kind === 'butterfly') { leaf(0, 0, 0.12, 0.42, 0.25); leaf(0, 0.02, 1.05, 0.29, 0.21); for (const [x, y, r] of [[0.52, 0.08, 0.1], [0.24, 0.4, 0.075]]) small.push(ring(P(x, y), r * k, 0.03, X.wings, n)); }
      if (wings.kind === 'bee') { leaf(0, 0, 0.2, 0.4, 0.13); leaf(0, 0.02, 0.85, 0.27, 0.1); }
    }
  }
  for (const n of s.heads) for (const t of n.trunks) {
    // Balloons and umbrellas go up, whichever way the trunk points.
    const lift = turned(flipped(n.joint.M), [0.32 * Math.cos(n.turn), 1, 0.32 * Math.sin(n.turn)]), airy = held.kind === 'balloon' || held.kind === 'umbrella';
    const tip = t.p.at(-1), d = airy && !doc.pose.trunk.end ? unit(lift) : unit(sub(tip, t.p.at(-2))), r = t.r.at(-1), zz = Math.abs(d[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1], u = unit(cross(zz, d)), v = unit(cross(d, u)), k = held.s, q = (a, b = 0, e = 0) => add(add(add(tip, d, a), u, b), v, e), D = upright(d, zz), end = doc.pose.trunk.end;
    if (end === 'finger' || end === 'fingers') for (const e of end === 'finger' ? [1] : [1, -1]) small.push(cap(q(-0.02, r * 0.55 * e), q(r * 1.5, r * 1.0 * e), r * 0.62, r * 0.32, X.trunk, 0.02));
    if (end === 'bell') { small.push(cap(q(-0.04), q(r * 1.7), r * 0.9, r * 2.1, X.trunk, 0.03), cut(cap(q(r * 1.6), q(r * 4.2), r * 0.5, r * 2.6, X.trunk, 0.02))); }
    if (end === 'plain') small.push(cut(ell(q(r * 0.95, 0, r * 0.38), [r * 0.26, r * 0.5, r * 0.26], X.trunk, 0.01, D)), cut(ell(q(r * 0.95, 0, -r * 0.38), [r * 0.26, r * 0.5, r * 0.26], X.trunk, 0.01, D)));
    if (held.kind === 'ball') big.push(ell(q(r * 0.7 + 0.2 * k), [0.23 * k, 0.23 * k, 0.23 * k], X.held));
    if (held.kind === 'star' || held.kind === 'heart') big.push(flat(held.kind, q(r * 0.7 + 0.26 * k), 0.27 * k, 0.27 * k, 0.06, X.held, axes(cross(d, v), d, v)), cap(q(-0.03), q(0.2 * k), r * 0.6, r * 0.5, X.held));
    if (held.kind === 'flower') { small.push(cap(q(-0.03), q(0.36 * k), 0.036, 0.034, X.held), ell(q(0.42 * k), [0.085 * k, 0.07 * k, 0.085 * k], X.held, 0, D)); for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283, o = add(u.map((x) => x * Math.cos(a)), v, Math.sin(a)), g = unit(add(o, d, 0.45)); big.push(ell(add(q(0.4 * k), g, 0.15 * k), [0.12 * k, 0.034, 0.07 * k], X.held, 0.01, axes(g, unit(sub(d, g.map((x) => x * (d[0] * g[0] + d[1] * g[1] + d[2] * g[2])))), unit(cross(g, d))))); } small.push(ell(q(0.17 * k, 0.09 * k), [0.12 * k, 0.03, 0.055 * k], X.held, 0.01, along(add(u, d, 0.6)))); }
    if (held.kind === 'balloon') small.push(...tube([q(-0.03), q(0.24 * k, 0.05 * k), q(0.5 * k, -0.04 * k), q(0.74 * k)], 0.03, 14, X.held)), big.push(ell(q(1.0 * k), [0.24 * k, 0.29 * k, 0.24 * k], X.held, 0, D), cone(q(0.71 * k), 0.06 * k, 0.05 * k, X.held, D));
    if (held.kind === 'umbrella') big.push(cap(q(-0.05), q(0.84 * k), 0.036, 0.026, X.held), { t: BOWL, c: q(0.52 * k), R: upright(d.map((x) => -x), zz), a: 0.46 * k, b: 0.3 * k, d: 0.46 * k, k: 0, part: X.held, op: 0 });
    if (held.kind === 'branch') { small.push(...tube([q(-0.05, -0.12 * k), q(0.06, 0), q(0.3 * k, 0.06 * k), q(0.72 * k, 0)], [0.036, 0.04, 0.036, 0.028], 12, X.held)); for (let i = 0; i < 8; i++) { const e = i % 2 ? 1 : -1, g = unit(add(d, u, e * 1.1)), p = q((0.2 + 0.066 * i) * k, 0.03 * k); big.push(ell(add(p, g, 0.12 * k), [0.13 * k, 0.03, 0.056 * k], X.held, 0.008, along(g, v))); } }
  }
  if (s.tail && doc.pose.tail.end) {
    const p = s.tail.p[2], d = unit(sub(p, s.tail.p[1])), k = doc.pose.tail.big ?? 1, end = doc.pose.tail.end, side = Math.abs(d[2]) > 0.8 ? [1, 0, 0] : [0, 0, 1];
    if (end === 'tuft') for (let i = 0; i < 9; i++) { const a = i * 2.4, o = [Math.cos(a) * 0.06 * Math.sqrt(i), 0, Math.sin(a) * 0.06 * Math.sqrt(i)]; small.push(cap(add(p, d, -0.05), add(add(p, d, 0.2 * k), o, k), 0.036, 0.018, X.tail)); }
    if (end === 'ball') small.push(ell(add(p, d, 0.05 * k), [0.12 * k, 0.12 * k, 0.12 * k], X.tail));
    if (end === 'heart' || end === 'star') small.push(flat(end, add(p, d, 0.12 * k), 0.17 * k, 0.17 * k, 0.05, X.tail, axes(cross(d, side), d, side)));
    if (end === 'fish') for (const e of [1, -1]) small.push(ell(add(add(p, d, 0.12 * k), cross(d, side), 0.1 * k * e), [0.19 * k, 0.085 * k, 0.036], X.tail, 0.02, axes(unit(add(d, cross(d, side), 0.75 * e)), unit(cross(side, add(d, cross(d, side), 0.75 * e))), side)));
  }
  return { big, small };
}
