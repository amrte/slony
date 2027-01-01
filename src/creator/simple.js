// Simple shapes: one plain solid is the whole elephant. A trunk, two ears, two eyes, and that is all.
import { SKULLS, curtain, splinter, petal } from './skulls.js';
import { add, sub, unit, cross, random } from './skeleton.js';
import { ell, cap, hoop, upright, axes, cyl } from './styles.js';
import { of, both, tube, loft, post, on, lock, beast } from './nature.js';
import { P, hard, finish, HORSE } from './beasts.js';
import { lineOf } from './nature.js';
import { wished, flat, flames, onHead, tipOf } from './legends.js';
import { round, along } from './dinos.js';
import { LEAVES, drawn } from './solids.js';
import { put, take } from './posing.js';
import { torso, uAt, shape, shrink } from './torso.js';
import { ferrules, alongTrunk } from './fused.js';
import { band, loop } from './cosmos.js';
import { curve } from './skeleton.js';

const Y = [0, 1, 0], Xx = [1, 0, 0], Zz = [0, 0, 1], { sin, cos, PI, min, max, abs, sqrt, floor, hypot } = Math, TAU = 2 * PI, mixed = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), many = (n, f) => Array.from({ length: n }, (_, i) => f(i)), B = P.body, rnd = (i) => { const v = sin(i * 71.9 + 5.3) * 43758.5; return v - floor(v); }, GROUND = { t: 2, c: [0, -0.5, 0], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], a: 5, b: 0.5, d: 5, q: 0, k: 0, part: P.feet, op: 1 };
const box = (c, r, part = B, R = [1, 0, 0, 0, 1, 0, 0, 0, 1], q = 0.01) => ({ t: 2, c, R, a: r[0], b: r[1], d: r[2], q: min(q, ...r.map((v) => v * 0.9)), k: 0, part, op: 0 });
const TONE = { white: 'White', black: 'Black', red: 'Red', blue: 'Blue', ochre: 'Ochre', green: 'Green' }, SKIN = { matte: 'Like plaster', gloss: 'Polished', groove: 'Fine grooves', hammer: 'Hammered metal' };
const first = (o, k) => ({ [k]: o[k], ...o });
const bare = () => ({ groups: [], late: [] });
const OWN = (tone, trunk = 'down') => ({ trunk: { name: 'Trunk', pick: first({ down: 'Down', up: 'Up', out: 'Straight ahead' }, trunk) }, ears: { name: 'Ears', range: [0.55, 1.35, 1, ['Small', 'Large']] }, tall: { name: 'The shape is', range: [0.65, 1.4, 1, ['Low', 'Tall']] }, legs: { name: 'Legs', range: [0, 0.55, 0.3, ['None', 'Long']] }, tone: { name: 'Colour', pick: first(TONE, tone) }, skin: { name: 'Surface', pick: first(SKIN, 'matte') } });
/** A flat piece with corners pts, in the plane of u and v, its middle at c. */
const flat2 = (pts, c, u, v, d, k, part) => { const m = max(...pts.map(([x, y]) => hypot(x, y))); return { t: 7, points: pts.map(([x, y]) => [x / m, y / m]), c, R: [...u, ...v, ...unit(cross(u, v))], a: m * k, b: m * k, d, k: 0, part, op: 0 }; };
const turned = (pts, k) => { const m = max(...pts.map(([x, y]) => hypot(x, y - 1))); return { t: 7, round: true, points: [[-0.5, pts[0][1] - 1], ...pts.map(([x, y]) => [x, y - 1]), [-0.5, pts.at(-1)[1] - 1]].map(([x, y]) => [x / m, y / m]), c: [0, k, 0], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], a: m * k, b: m * k, d: m * k, k: 0, part: B, op: 0 }; };
const CIRCLE = many(48, (i) => [cos((i / 48) * TAU), sin((i / 48) * TAU)]), SQUARE = [[-0.9, -0.9], [0.9, -0.9], [0.9, 0.9], [-0.9, 0.9]], TRIANGLE = [[-1.05, -0.8], [1.05, -0.8], [0, 1.1]], HALF = [...many(33, (i) => [cos((i / 32) * PI) * 1.1, sin((i / 32) * PI) * 1.1 - 0.5])];
/** Every shape: its solid for a height h, how wide it is at a height (0 to 1), and what its ears look like. K is its size. */
const K = 0.8, SHAPE = {
  cube: { solid: (h) => [box([0, h / 2, 0], [K, h / 2, K], B, undefined, 0.035)], wide: () => 1, ear: SQUARE, es: 0.6, square: true, at: 0.64, eye: 0.68, nose: 0.5 },
  ball: { solid: (h) => [ell([0, h / 2, 0], [K, h / 2, K], B)], wide: (u) => sqrt(max(0, 1 - (2 * u - 1) ** 2)), ear: CIRCLE, es: 0.58, at: 0.6, eye: 0.66, nose: 0.48, stilts: true },
  cylinder: { solid: (h) => [cyl([0, h / 2, 0], K * 0.92, h / 2, B, undefined, 0.03)], wide: () => 0.92, ear: CIRCLE, es: 0.56, at: 0.66, eye: 0.72, nose: 0.55 },
  cone: { solid: (h) => [{ ...turned([[1.12, 0], [0.03, 2]], K), b: turned([[1.12, 0], [0.03, 2]], K).b }], wide: (u) => 1.12 * (1 - u), ear: CIRCLE, es: 0.42, at: 0.42, eye: 0.52, nose: 0.36, lathe: [[1.12, 0], [0.03, 2]] },
  pyramid: { solid: null, wide: (u) => 1.15 * (1 - u), ear: TRIANGLE, es: 0.44, square: true, at: 0.4, eye: 0.5, nose: 0.34 },
  dome: { solid: null, wide: (u) => 1.15 * sqrt(max(0, 1 - u * u)), ear: HALF, es: 0.58, at: 0.52, eye: 0.6, nose: 0.4, low: 0.74 },
};
const simple = (id, name, tone, trunk) => { const key = `simple${id}`, own = OWN(tone, trunk), F = SHAPE[id]; return { [key]: { name, own, limbs: false, tail: false, taut: true, still: true, view: [1, 0.3, 0.9], stance: 'standing', head: [1.0, 1.3, 0.86], ears: 0.5, coat: (doc) => { const o = wished(doc, key, own); return `mono${o.tone}${o.skin}`; }, build(s, d, doc) {
  const o = wished(doc, key, own), coat = `mono${o.tone}${o.skin}`, h = 2 * K * o.tall * (F.low ?? 1), L = o.legs * (F.stilts ? 1.1 : 1), y0 = F.stilts ? L * 0.72 : 0, tint = post(coat, round([0, 1, 0]), 0.3), body = [], cuts = [], more = [], w = (u) => K * F.wide(u);
  // The shape itself
  if (F.solid && !F.lathe) body.push(...F.solid(h).map((p) => ({ ...p, c: add(p.c, [0, y0, 0]) }))); else if (id === 'cone') body.push(...many(1, () => { const p = turned(F.lathe.map(([x, y]) => [x, (y * h) / (2 * K)]), K); return p; })); else if (id === 'dome') body.push(ell([0, 0, 0], [K * 1.15, h, K * 1.15], B));
  else { body.push(box([0, h / 2, 0], [K * 1.15, h / 2, K * 1.15], B, undefined, 0.01)); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = unit([x * h, K * 1.15, z * h]), a = abs(n[1]) < 0.9 ? Y : Xx, v = unit(cross(n, a)), q = unit(cross(n, v)), D = (K * 1.15 * h) / hypot(h, K * 1.15), R = 1.6; cuts.push({ ...box(add([0, 0, 0], n, D + R), [R, R * 1.6, R * 1.6], B, [...n, ...v, ...q], 0.001), op: 1, k: 0.02 }); } }
  // Four legs are what is left when a cross is cut out from below
  if (L > 0.02) { if (F.stilts) for (const x of [1, -1]) for (const z of [1, -1]) more.push(cyl([0.36 * x, (y0 + h * 0.25) / 2, 0.36 * z], 0.2, (y0 + h * 0.25) / 2, P.feet, undefined, 0.02)); else { const g = 0.24, H = min(L, h * 0.42); for (const long of [Zz, Xx]) { if (F.square) cuts.push({ ...box([0, H / 2 - 0.5, 0], long === Zz ? [g, H / 2 + 0.5, 3] : [3, H / 2 + 0.5, g], B, undefined, 0.01), op: 1, k: 0 }); else { const r = min(g, H), y = H - r; cuts.push({ ...cyl([0, y, 0], r, 3, B, upright(long), 0.002), op: 1, k: 0 }, { ...box([0, y / 2 - 0.5, 0], long === Zz ? [r, y / 2 + 0.5, 3] : [3, y / 2 + 0.5, r], B, undefined, 0.002), op: 1, k: 0 }); } } } }
  // A trunk, no more than a bar or a pipe
  const yn = y0 + h * F.nose, xn = w(F.nose), r = F.square ? 0.155 : 0.165, far = 0.36, foot = 0.13 + r * 0.5, way = { down: [[xn - 0.3, yn], [xn + far, yn], [xn + far, foot]], up: [[xn - 0.3, yn], [xn + far, yn], [xn + far, yn + 0.72]], out: [[xn - 0.3, yn], [xn + 0.95, yn]] }[o.trunk].map(([x, y]) => [x, y, 0]); if (F.square) for (let i = 1; i < way.length; i++) { const a = way[i - 1], b = way[i], v = unit(sub(b, a)), l = hypot(...sub(b, a)) / 2; more.push(box(mixed(a, b, 0.5), [abs(v[0]) > 0.5 ? l + r : r, abs(v[0]) > 0.5 ? r : l + r, r], B, undefined, 0.02)); } else { const bend = way.length < 3 ? way : [way[0], ...many(13, (i) => { const a = (i / 12) * (PI / 2), R = 0.24, e = o.trunk === 'down' ? -1 : 1; return [way[1][0] - R + sin(a) * R, way[1][1] + e * (R - cos(a) * R), 0]; }), way[2]]; for (let i = 1; i < bend.length; i++) more.push(cap(bend[i - 1], bend[i], r, r, B)); const e = way.at(-1), v = unit(sub(e, way.at(-2))); cuts.end = { ...box(add(e, v, r + 0.0), v[0] > 0.5 ? [r, 0.4, 0.4] : [0.4, r, 0.4], B, undefined, 0.002), op: 1, k: 0 }; }
  // Two ears in the same shape
  const ye = y0 + h * F.at, we = w(F.at), E = F.es * o.ears * K * 1.15; for (const e of [1, -1]) { const u = unit([-0.5, 0, 0.86 * e]), c = add([0.16, ye, (we - 0.05) * e], u, E * 0.82); more.push(flat2(F.ear, c, u, Y, 0.062, E, B), cap([0.1, ye, (we - 0.16) * e], add([0.16, ye, (we - 0.05) * e], u, E * 0.3), 0.045, 0.03, B)); }
  // And two eyes
  const ey = y0 + h * F.eye, wx = w(F.eye), ez = 0.36 * min(1, wx / K + 0.15), ex = F.square ? wx : sqrt(max(0.01, wx * wx - ez * ez)), eyes = [1, -1].map((e) => (F.square ? { ...box([ex, ey, ez * e], [0.07, 0.06, 0.06], B, undefined, 0.004), op: 1, k: 0 } : { ...ell([ex, ey, ez * e], [0.07, 0.068, 0.068], B), op: 1, k: 0 })), back = w(0.5), yt = y0 + h * 0.46;
  more.push(...(F.square ? [box([-w(0.4) - 0.06, y0 + h * 0.4, 0], [0.12, 0.05, 0.05], B, undefined, 0.01)] : [ell([-w(0.4) - 0.03, y0 + h * 0.4, 0], [0.085, 0.085, 0.085], B)])); void back; void yt;
  return finish(s, [{ before: body, after: [GROUND, ...cuts, ...eyes], post: tint }, { before: more, after: [GROUND, ...(cuts.end ? [cuts.end] : [])], post: tint }], [], { blend: 0.012, face: bare });
} } }; };
export const SIMPLE = { ...simple('cube', 'Simply a cube', 'red', 'down'), ...simple('ball', 'Simply a ball', 'blue', 'up'), ...simple('cone', 'Simply a cone', 'ochre', 'down'), ...simple('cylinder', 'Simply a cylinder', 'green', 'down'), ...simple('pyramid', 'Simply a pyramid', 'white', 'down'), ...simple('dome', 'Simply half a ball', 'red', 'up') };
void lock; void beast; void HORSE; void flames; void axes; void LEAVES; void shape; void shrink; void ferrules; void onHead; void lineOf; void alongTrunk; void along; void flat; void random; void uAt; void band; void curtain; void splinter; void petal; void torso; void hoop; void on; void tube; void loft; void take; void put; void tipOf; void loop; void floor; void sqrt; void abs; void add;
