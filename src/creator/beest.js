// A walking machine: an elephant of tubes that walks on the legs of Theo Jansen's Strandbeests.
// Every leg is eleven bars and one crank; the lengths are his "holy numbers".
import { noise } from './relief.js';
import { drawn } from './solids.js';
import { tinted } from './tint.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const HOLY = { a: 38, b: 41.5, c: 39.3, d: 40.1, e: 55.8, f: 39.4, g: 36.7, h: 65.7, i: 49, j: 50, k: 61.9, l: 7.8, m: 15 }, K = 0.0098;
export const TONES = { tube: [0.62, 0.42, 0.13, 1.32], tape: [0.03, 0.03, 0.032, 1.3], steel: [0.55, 0.56, 0.58, 0.9], sail: [0.82, 0.78, 0.68, 1.22], rib: [0.34, 0.2, 0.07, 1.3], bottle: [0.3, 0.55, 0.58, 1.5], tusk: [0.85, 0.8, 0.68, 1.4], black: [0.015, 0.012, 0.012, 1.5] };
/** The point that lies at two distances from two others; `pick` chooses between the two answers. */
function meet(p, q, r, s, pick) { const dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy), t = (r * r - s * s + d * d) / (2 * d), h = Math.sqrt(Math.max(0, r * r - t * t)), x = p[0] + (dx * t) / d, y = p[1] + (dy * t) / d, u = [x - (dy * h) / d, y + (dx * h) / d], v = [x + (dy * h) / d, y - (dx * h) / d]; return pick(u) > pick(v) ? u : v; }
/** All joints of one leg, seen from the side; the axle is at 0, 0. side: 1 in front of it, -1 behind. */
export function leg(angle, side) {
  const H = HOLY, X = [H.m * Math.cos(angle), H.m * Math.sin(angle)], Y = [side * H.a, -H.l], out = (p) => p[0] * side, up = (p) => p[1], down = (p) => -p[1], W = meet(X, Y, H.j, H.b, up), V = meet(W, Y, H.e, H.d, out), U = meet(Y, X, H.c, H.k, down), T = meet(V, U, H.f, H.g, out), S = meet(T, U, H.h, H.i, down);
  return { X, Y, W, V, U, T, S };
}
let depth = 0; for (let i = 0; i < 90; i++) depth = Math.max(depth, -leg((i / 90) * TAU, 1).S[1]);
const AXLE = depth * K + 0.018;
const EAR = [[0, 0.16], [0.12, 0.3], [0.34, 0.36], [0.56, 0.3], [0.68, 0.12], [0.66, -0.12], [0.55, -0.34], [0.38, -0.5], [0.24, -0.46], [0.12, -0.26], [0, -0.12]];

/** The colours of the machine, with their shine. */
export const tones = (inks) => { const t = tinted(TONES, inks); return Object.fromEntries(Object.entries(t).map(([k, v]) => [k, [...v.slice(0, 3), TONES[k][3]]])); };
/** Everything the machine is made of at one moment. angle: of the crank. rows: legs side by side. */
export function machine(angle, rows = 4, set = {}) {
  const big = 0.45 + 1.1 * (set.ears ?? 0.5), reach2 = 0.45 + 1.1 * (set.trunk ?? 0.5), stretch = 0.75 + 0.5 * (set.body ?? 0.5), lift = -0.35 + 1.5 * (set.lift ?? 0.23), high = 0.7 + 0.6 * (set.high ?? 0.5), hx = 0.31 + 0.74 * stretch, edgeOf = EAR.map(([a, b]) => [a * big, b * big]), strong = 0.75 + 0.5 * (set.fat ?? 0.5);
  const rods = [], sails = [], rod = (a, b, r = 0.0165, tone = 'tube', r2 = r) => rods.push({ a, b, r: r * strong, r2: r2 * strong, tone }), ball = (c, r, tone) => rods.push({ a: c, b: add(c, [0, 0.0005, 0]), r, r2: r, tone }), path = (list, r, tone) => { for (let i = 1; i < list.length; i++) rod(list[i - 1], list[i], Array.isArray(r) ? r[i - 1] : r, tone, Array.isArray(r) ? r[i] : r); };
  const wide = 0.2 + 0.055 * rows, at = (p, z) => [p[0] * K, AXLE + p[1] * K, z], z0 = -wide, dz = (2 * wide) / (rows - 1);
  // The crankshaft and the legs. Neighbours are a third of a turn apart, so that always enough feet are on the ground.
  let end = -wide - 0.05; for (let r = 0; r < rows; r++) {
    const z = z0 + dz * r, a = angle + ((r % 3) * TAU) / 3 + (r >= 3 ? TAU / 6 : 0); let X = null;
    for (const side of [1, -1]) {
      const g = leg(a, side); X = g.X; const p = Object.fromEntries(Object.entries(g).map(([k, v]) => [k, at(v, z)]));
      for (const [m, n, t = 0.0165] of [['X', 'W', 0.0135], ['Y', 'W'], ['W', 'V'], ['Y', 'V'], ['Y', 'U'], ['X', 'U', 0.0135], ['V', 'T'], ['U', 'T'], ['T', 'S'], ['U', 'S']]) rod(p[m], p[n], t);
      for (const n of ['W', 'V', 'U', 'T', 'Y']) rod(add(p[n], [0, 0, -0.022]), add(p[n], [0, 0, 0.022]), 0.0235, 'tape');
      path([[-0.055, 0.012], [-0.02, -0.004], [0.02, -0.004], [0.055, 0.012]].map(([x, y]) => add(p.S, [x, y, 0])), 0.021, 'tape');
    }
    const c = at([0, 0], 0), x = at(X, 0); for (const s of [-0.032, 0.032]) rod([c[0], c[1], z + s], [x[0], x[1], z + s], 0.016, 'steel'); rod([x[0], x[1], z - 0.032], [x[0], x[1], z + 0.032], 0.0165, 'steel'); rod([0, AXLE, end], [0, AXLE, z - 0.032], 0.0165, 'steel'); end = z + 0.032;
  }
  rod([0, AXLE, end], [0, AXLE, wide + 0.05], 0.0165, 'steel');
  // The frame: two long tubes carry the fixed pivots, hoops over them make the body
  const base = AXLE - HOLY.l * K, px = HOLY.a * K, edge = wide + 0.05; for (const s of [1, -1]) rod([s * px, base, -edge], [s * px, base, edge], 0.019);
  for (const s of [1, -1]) { rod([-0.72 * stretch, base + 0.1, s * edge * 0.92], [-px, base, s * edge], 0.018); rod([-px, base, s * edge], [px, base, s * edge], 0.019); rod([px, base, s * edge], [0.74 * stretch, base + 0.12, s * edge * 0.85], 0.018); rod([0, base, s * edge], [0, AXLE + 0.01, s * edge], 0.03, 'tape'); }
  const bob = 0.012 * Math.sin(3 * angle), tall = (x) => high * (0.66 + 0.1 * Math.cos((x / stretch + 0.05) * 2.4) + 0.05 * Math.cos((x / stretch - 0.35) * 5)), girth = (x) => edge * (0.62 + 0.42 * Math.sqrt(Math.max(0, 1 - (x / stretch / 0.98) ** 2))), low = (x) => base + 0.13 * (Math.abs(x / stretch) / 0.75) ** 2, hoop = (x, t) => { const a = Math.PI * t, w = girth(x), c = Math.cos(a); return [x, low(x) + (tall(x) - 0.16 * (Math.abs(x / stretch) / 0.8) ** 3) * Math.sin(a) ** 0.82, w * Math.sign(c) * Math.abs(c) ** 0.8]; };
  const xs = [-0.76, -0.55, -0.33, -0.11, 0.11, 0.33, 0.55, 0.74].map((x) => x * stretch), back = -0.76 * stretch, N = 14; for (const x of xs) path(Array.from({ length: N + 1 }, (_, i) => hoop(x, i / N)), 0.0145);
  for (const t of [0, 0.17, 0.335, 0.5, 0.665, 0.83, 1]) path(xs.map((x) => hoop(x, t)), t === 0.5 ? 0.019 : 0.0135); for (const x of xs) for (const t of [0.17, 0.5, 0.83]) ball(hoop(x, t), 0.022, 'tape');
  for (const t of [0.25, 0.75]) path([hoop(back, t), [back - 0.14, hoop(back, t)[1] - 0.06, 0]], 0.0135); rod(hoop(back, 0.5), [back - 0.14, hoop(back, 0.25)[1] - 0.06, 0], 0.0135);
  // Bottles on the back: its stomach, full of pressed air
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) { const x = -0.45 + 0.225 * i, y = low(x) + 0.36, z = s * 0.12; rod([x - 0.06, y, z], [x + 0.05, y, z], 0.052, 'bottle'); rod([x + 0.05, y, z], [x + 0.115, y, z], 0.03, 'bottle', 0.02); rod([x + 0.112, y, z], [x + 0.13, y, z], 0.022, 'tape'); }
  for (const s of [1, -1]) { rod([-0.55, low(-0.55) + 0.305, s * 0.12], [0.33, low(0.33) + 0.3, s * 0.12], 0.014); } for (const x of [-0.55, -0.11, 0.33]) { const a = hoop(x, 0.12); rod([x, low(x) + 0.303, -0.12], [x, low(x) + 0.303, 0.12], 0.0135); for (const s of [1, -1]) rod([x, low(x) + 0.303, s * 0.12], [a[0], a[1], s * a[2]], 0.0135); }
  // Head: hoops again, on a neck of four tubes
  const hc = [hx, base + 0.68 * (0.5 + 0.5 * high) + bob, 0], R = [0.25, 0.29, 0.215], head = (a, b) => [hc[0] + R[0] * Math.cos(b) * Math.cos(a), hc[1] + R[1] * Math.sin(b), hc[2] + R[2] * Math.cos(b) * Math.sin(a)];
  for (let i = 0; i < 4; i++) path(Array.from({ length: 21 }, (_, k) => { const a = (i / 4) * Math.PI, b = (k / 20) * TAU; return [hc[0] + R[0] * Math.cos(b) * Math.cos(a), hc[1] + R[1] * Math.sin(b), R[2] * Math.cos(b) * Math.sin(a)]; }), 0.013); for (const b of [-0.45, 0.4]) path(Array.from({ length: 21 }, (_, k) => head((k / 20) * TAU, b)), 0.013); for (const s of [1, -1]) ball([hc[0], hc[1] + s * R[1], 0], 0.024, 'tape');
  for (const [t, a, b] of [[0.3, 2.45, 0.4], [0.7, -2.45, 0.4], [0.12, 2.3, -0.45], [0.88, -2.3, -0.45]]) rod(hoop(0.74 * stretch, t), head(a, b), 0.0165); for (const s of [1, -1]) { const e = head(s * 0.72, 0.1); ball(e, 0.036, 'black'); rod(e, head(s * 0.785, -0.45), 0.012); }
  // The trunk swings with the crank
  const M = 13, spine = []; let p = [hc[0] + 0.15, hc[1] + 0.02, 0], dir = -0.62; for (let i = 0; i <= M; i++) { spine.push(p); const t = i / M; dir += (i < 4 ? -0.2 : i < 8 ? -0.05 : 0.3) * (1 - lift) + lift * 0.22 + 0.075 * Math.sin(angle - t * 4.5); const s = 0.105 * reach2 * (1 - 0.25 * t), sway = 0.12 * Math.sin(angle * 0.5 - t * 3) * t; p = [p[0] + Math.cos(dir) * s, p[1] + Math.sin(dir) * s, p[2] + sway * s * 4]; }
  const rings = spine.map((q, i) => { const n = unit(sub(spine[Math.min(M, i + 1)], spine[Math.max(0, i - 1)])), u = unit(cross(n, [0, 0, 1])), v = cross(n, u), r = 0.125 * (1 - i / M) ** 0.8 * (i ? 1 : 1.1) + 0.042; return Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * TAU; return add(add(q, u, r * Math.cos(a)), v, r * Math.sin(a)); }); }); rings.forEach((r) => path([...r, r[0]], 0.0115)); for (const k of [0, 2, 4, 6, 8]) { const v = sub(rings[0][k], hc), l = Math.hypot(v[0] / R[0], v[1] / R[1], v[2] / R[2]); rod(rings[0][k], add(hc, v, 1 / l), 0.0125); } for (const k of [0, 2.5, 5, 7.5].map(Math.floor)) path(rings.map((r) => r[k]), 0.0125);
  // Tusks, tail
  for (const s of [1, -1]) { path([[0.13, -0.2, 0.12], [0.23, -0.31, 0.15], [0.35, -0.36, 0.165], [0.47, -0.34, 0.16], [0.56, -0.27, 0.14]].map(([x, y, z]) => [hc[0] + x, hc[1] + y, s * z]), [0.036, 0.034, 0.03, 0.024, 0.015], 'tusk'); rod([hc[0] + 0.13, hc[1] - 0.2, s * 0.12], head(s * 0.75, -0.45), 0.015); }
  { const top = [back - 0.14, hoop(back, 0.25)[1] - 0.06, 0], tail = [top]; for (let i = 1; i <= 7; i++) tail.push(add(tail[i - 1], [-0.045 + 0.012 * i, -0.075, 0.03 * Math.sin(angle * 1.5 - i * 0.6)])); path(tail, 0.0125); for (const [x, z] of [[-0.05, 0], [0.03, 0.03], [0.02, -0.035]]) rod(tail.at(-1), add(tail.at(-1), [x, -0.12, z]), 0.012, 'tape', 0.008); }
  // Ears are sails with battens; they beat slowly
  for (const s of [1, -1]) { const w = 0.62 + 0.3 * Math.sin(angle + (s > 0 ? 0 : 0.5)), u = [-Math.cos(w), 0, s * Math.sin(w)], v = [0, 1, 0], n = cross(u, v), o = [hc[0] - 0.08, hc[1] + 0.05, s * 0.2], belly = 0.07 * Math.cos(angle), on = ([a, b]) => add(add(add(o, u, a), v, b), n, belly * Math.sin(Math.PI * clamp(a / (0.7 * big))) * s); sails.push({ o, u, v, n, belly: belly * s, points: edgeOf, on, wide: 0.7 * big }); const rim = [...edgeOf, edgeOf[0]].flatMap((q, i, l) => (i === l.length - 1 ? [q] : [q, [(q[0] + l[i + 1][0]) / 2, (q[1] + l[i + 1][1]) / 2]])); path(rim.map(on), 0.0125, 'rib'); for (const e of [[0.34, 0.36], [0.68, 0.12], [0.66, -0.12], [0.55, -0.34], [0.38, -0.5]].map(([a, b]) => [a * big, b * big])) path([0, 0.25, 0.5, 0.75, 1].map((t) => on([e[0] * t, 0.02 + (e[1] - 0.02) * t])), 0.0115, 'rib'); rod(on([0, 0.16 * big]), on([0, -0.12 * big]), 0.018, 'tape'); rod(on([0, 0.1]), head(s * 1.9, 0.4), 0.015); rod(on([0, -0.08]), head(s * 1.9, -0.45), 0.015); }
  return { rods, sails };
}

/** The machine as a solid, standing still in the middle of a step. */
export function beest(idea) {
  const own = idea.set?.beest ?? {}, C = tones(idea.inks?.beest), { rods, sails } = machine(0.9 + (idea.phase ?? 0), Math.round(idea.rows ?? 4), own), B = 0.07, reach = 0.032, box = new Map(), key = (a, b, c) => a + 512 + 1024 * (b + 512 + 1024 * (c + 512)), lo = [9, 0, 9], hi = [-9, 0, -9];
  for (const q of rods) { const r = Math.max(q.r, q.r2) + reach, l = [0, 1, 2].map((i) => Math.min(q.a[i], q.b[i]) - r), h = [0, 1, 2].map((i) => Math.max(q.a[i], q.b[i]) + r); for (let i = 0; i < 3; i++) (lo[i] = Math.min(lo[i], l[i])), (hi[i] = Math.max(hi[i], h[i])); for (let a = Math.floor(l[0] / B); a <= Math.floor(h[0] / B); a++) for (let b = Math.floor(l[1] / B); b <= Math.floor(h[1] / B); b++) for (let c = Math.floor(l[2] / B); c <= Math.floor(h[2] / B); c++) { const k = key(a, b, c); box.has(k) ? box.get(k).push(q) : box.set(k, [q]); } }
  const near = (x, y, z) => { let d = reach, own = null; for (const q of box.get(key(Math.floor(x / B), Math.floor(y / B), Math.floor(z / B))) ?? []) { const e = sub(q.b, q.a), w = [x - q.a[0], y - q.a[1], z - q.a[2]], t = clamp((w[0] * e[0] + w[1] * e[1] + w[2] * e[2]) / (e[0] ** 2 + e[1] ** 2 + e[2] ** 2)), v = Math.hypot(w[0] - e[0] * t, w[1] - e[1] * t, w[2] - e[2] * t) - q.r - (q.r2 - q.r) * t; if (v < d) (d = v), (own = q); }
    for (const s of sails) { const w = sub([x, y, z], s.o), a = w[0] * s.u[0] + w[1] * s.u[1] + w[2] * s.u[2], b = w[1]; if (a < -0.05 || a > 1.2 || b > 0.7 || b < -0.95) continue; const c = w[0] * s.n[0] + w[1] * s.n[1] + w[2] * s.n[2] - s.belly * Math.sin(Math.PI * clamp(a / s.wide)), v = Math.max(drawn(s.points, a, b), Math.abs(c) - 0.0085); if (v < d) (d = v), (own = 'sail'); } return [d, own]; };
  lo[1] = 0; return { lo, hi, free: false, value: (x, y, z) => Math.max(near(x, y, z)[0], -y), tint: (x, y, z) => { const [, q] = near(x, y, z), t = C[q === 'sail' ? 'sail' : q?.tone ?? 'tube'], k = 0.88 + 0.24 * noise(x * 14, y * 14, z * 14); return [t[0] * k, t[1] * k, t[2] * k, t[3]]; } };
}
