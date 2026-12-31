// Wonders of the sky and of old tales: a thundercloud, a planet with rings, the hut on chicken legs.
import { add, sub, unit, cross, random } from './skeleton.js';
import { ell, cap, hoop, upright, axes, cyl } from './styles.js';
import { of, both, tube, loft, lineOf, post } from './nature.js';
import { P, hard, finish } from './beasts.js';
import { wished, flat } from './legends.js';

const Y = [0, 1, 0], Xx = [1, 0, 0], Zz = [0, 0, 1], { sin, cos, PI, min, max, abs, hypot, floor } = Math, TAU = 2 * PI, mixed = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), many = (n, f) => Array.from({ length: n }, (_, i) => f(i)), B = P.body, round = (c) => ({ c, d: Y, u: Xx, v: Zz });
const box = (c, r, part = B, R = [1, 0, 0, 0, 1, 0, 0, 0, 1], q = 0.008) => ({ t: 2, c, R, a: r[0], b: r[1], d: r[2], q, k: 0, part, op: 0 }), cut = (p) => ({ ...p, op: 1 });
const neckTo = (s, from, r) => { const h = s.head.c, S = s.head.s; return loft([[...from, r * 1.1, r * 1.15, r * 1.05], [...mixed(from, h, 0.55), r, r * 1.05, r * 0.95], [h[0] - 0.08 * S, h[1] - 0.01, h[2], 0.28 * S, 0.29 * S, 0.23 * S]], B, 0.05, 12); };

const CLOUD = { colour: { name: 'Sky', pick: { storm: 'Storm', dusk: 'Evening', snow: 'Snow cloud', summer: 'Summer' } }, bolts: { name: 'Lightning', range: [0.3, 1.5, 1, ['Thin', 'Mighty']] }, forks: { name: 'Side branches', range: [0, 5, 2, ['None', 'Many']] }, rain: { name: 'Rain', range: [0, 1, 0.45, ['Dry', 'A downpour']] }, bow: { name: 'Rainbow', pick: { yes: 'Behind it', no: 'None' } } };

/** A flash from a to b: it jumps from side to side, and throws out branches. */
function bolt(a, b, r, seed, forks, part) {
  const next = random(`bolt${seed}`), n = 6, g = unit(sub(b, a)), L = hypot(...sub(b, a)), u = unit(cross(g, abs(g[0]) > 0.9 ? Y : Xx)), v = cross(g, u), p = many(n + 1, (i) => { const q = mixed(a, b, i / n), k = i && i < n ? 0.13 * L : 0, w = (i % 2 ? 1 : -1) * (0.6 + 0.4 * next()); return add(add(q, u, w * k), v, (next() - 0.5) * k * 1.2); }), l = p.slice(1).map((q, i) => cap(p[i], q, r * (1 - 0.35 * (i / n)), r * (1 - 0.35 * ((i + 1) / n)), part));
  for (let f = 0; f < forks; f++) { const i = 1 + (f % (n - 2)), e = (f + seed) % 2 ? 1 : -1, q = add(add(p[i], u, 0.13 * e), g, 0.08), w = add(add(q, u, 0.05 * e), g, 0.13), z = add(add(w, u, 0.08 * e), g, 0.05); l.push(cap(p[i], q, r * 0.55, r * 0.45, part), cap(q, w, r * 0.45, r * 0.35, part), cap(w, z, r * 0.35, max(0.0095, r * 0.2), part)); }
  return l;
}

export const WONDERS = {
  thundercloud: { name: 'Thundercloud', own: CLOUD, limbs: false, head: [0.74, 1.24, 0.82], ears: 0.8, coat: (doc) => `cumulus${wished(doc, 'thundercloud', CLOUD).colour}`, build(s, d, doc) {
    const o = wished(doc, 'thundercloud', CLOUD), X = s.core.c[0], h = s.head.c, coat = `cumulus${o.colour}`, next = random('cloud'), puffs = [], late = [], flash = { storm: 'boltblue', dusk: 'boltgold', snow: 'boltblue', summer: 'boltgold' }[o.colour];
    // Heaps of cloud: a flat dark base, towers on top
    for (let i = 0; i < 74; i++) { const a = i * 2.4, u = Math.sqrt((i + 0.5) / 74), x = cos(a) * u, z = sin(a) * u, top = (1 - u * u) * (0.55 + 0.25 * sin(x * 4 + 1) + 0.12 * next()), y = 1.0 + max(0, top) * (0.35 + 0.65 * ((i * 0.618) % 1)), q = 0.15 + 0.09 * next() - 0.035 * u; puffs.push(ell([X - 0.12 + x * 0.68, y, z * 0.46], [q * 1.15, q * (0.86 + 0.2 * next()), q * 1.05], B, 0.035)); }
    puffs.push(ell([X - 0.12, 1.14, 0], [0.56, 0.24, 0.38], B, 0.05), ell([X + 0.4, 1.18, 0], [0.32, 0.26, 0.26], B, 0.08));
    // Four flashes are its legs
    const r = 0.021 + 0.026 * o.bolts, hit = []; for (const [i, [x, z]] of [[0.32, 0.26], [0.32, -0.26], [-0.52, 0.27], [-0.52, -0.27]].entries()) { const f = [X + x + (i % 2 ? 0.06 : -0.04), 0.012, z * 1.06]; late.push(...of(flash, bolt([X + x, 1.08, z], f, r, i + 3, Math.round(o.forks), P.legs))); hit.push(f); }
    // Where they strike, the ground glows and splashes
    late.push(...of('wetstone', ell([X - 0.1, -0.02, 0], [0.86, 0.055, 0.6], P.feet)), ...of(flash, hit.flatMap((f) => [ell([f[0], 0.022, f[2]], [0.11, 0.02, 0.1], P.feet), ...many(6, (i) => { const a = i * 1.05 + f[0], v = [cos(a), 0, sin(a)]; return tube([[f[0], 0.028, f[2]], add([f[0], 0.028, f[2]], v, 0.1), add([f[0], 0.022, f[2]], unit(add(v, [v[2], 0, -v[0]], 0.7)), 0.19)], [0.02, 0.0155, 0.0088], 6, P.feet); }).flat()])));
    // Rain hangs from the base in strings of drops
    const n = Math.round(34 * o.rain); for (let i = 0; i < n; i++) { const a = i * 2.4 + 0.6, u = Math.sqrt((i + 0.7) / max(1, n)), x = X - 0.12 + cos(a) * u * 0.6, z = sin(a) * u * 0.38, L = 0.22 + 0.5 * next(), m = max(2, floor(L / 0.115)); if (hit.some((f) => hypot(f[0] - x, f[2] - z) < 0.12)) continue; late.push(...of(o.colour === 'snow' ? 'snow' : 'raindrop', cap([x, 1.02, z], [x - 0.02, 1.0 - L, z], 0.0115, 0.0095, P.feet), many(m, (j) => { const y = 0.98 - ((j + 1) / m) * L; return o.colour === 'snow' ? ell([x - 0.01, y, z], [0.028, 0.028, 0.028], P.feet) : loft([[x - 0.012, y - 0.02, z, 0.026, 0.026, 0.026], [x - 0.01, y + 0.012, z, 0.02, 0.02, 0.02], [x - 0.008, y + 0.05, z, 0.01, 0.01, 0.01]], P.feet, 0, 6, Xx); }))); }
    if (o.bow === 'yes') ['maneone', 'manetwo', 'manethree', 'manefour', 'manefive', 'manesix'].forEach((t, k) => { const R = 0.98 - k * 0.052; late.push(...of(t, many(30, (i) => { const p = (j) => { const a = PI * (0.03 + 0.94 * (j / 30)); return [X - 0.14 - cos(a) * R, 0.98 + sin(a) * R * 0.92, -0.16]; }; return cap(p(i), p(i + 1), 0.0285, 0.0285, P.back); }))); });
    const built = finish(s, [{ before: puffs, after: [], post: post(coat, round([X, 1, 0]), 0.3) }], hard(late), { blend: 0.05 }); for (const q of built.late) if (q.tone === 'eyebrown') q.tone = flash; void h; return built;
  } },
};
