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
const PLANET = { colour: { name: 'Planet', pick: { saturn: 'Golden gas giant', earth: 'Blue, with clouds', storm: 'Striped, with a red storm', ice: 'Ice giant', ember: 'Glowing young world' } }, ring: { name: 'Rings', range: [0, 1.3, 1, ['None', 'Wide']] }, tilt: { name: 'Tilt', range: [-0.6, 0.6, 0.32, ['One way', 'The other']] }, moons: { name: 'Moons', range: [0, 7, 3, ['None', 'Seven']] }, comet: { name: 'A comet as tail', range: [0, 1.3, 0.8, ['None', 'Long']] } };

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
  planet: { name: 'Planet', own: PLANET, limbs: false, head: [0.6, 1.16, 0.74], ears: 0.72, coat: (doc) => `globe${wished(doc, 'planet', PLANET).colour}`, build(s, d, doc) {
    const o = wished(doc, 'planet', PLANET), X = s.core.c[0], C = [X - 0.16, 1.12, 0], R = 0.56, coat = `globe${o.colour}`, late = [], groups = [], next = random('planet'), t = o.tilt, N = unit([-sin(t) * 0.35, cos(t), sin(t) * 0.94]), U = unit(cross(N, Zz)), V = cross(U, N), on = (a, r, k = 0) => add(add(add(C, U, cos(a) * r), V, sin(a) * r), N, k);
    groups.push({ before: [ell(C, [R, R * 0.96, R], B)], after: [], post: post(`${coat}ball`, { c: C, d: N, u: U, v: V }, R) }, { before: [neckTo(s, [X + 0.12, 1.12, 0], 0.22)], after: [], post: post(coat, round(C), 0.2) });
    // Rings: flat bands with gaps between them
    if (o.ring > 0.05) { const W = 0.46 * o.ring, bands = [[0.0, 0.3, 'ringone'], [0.35, 0.62, 'ringtwo'], [0.71, 1, 'ringthree']]; for (const [a, b, tone] of bands) { const r0 = R + 0.13 + W * a, r1 = R + 0.13 + W * b, m = max(1, Math.round((r1 - r0) / 0.03)); late.push(...of(o.colour === 'ember' ? { ringone: 'ember', ringtwo: 'charcoal', ringthree: 'flameorange' }[tone] : tone, many(m, (i) => { const r = r0 + ((i + 0.5) / m) * (r1 - r0), k = Math.round(TAU * r / 0.07); return many(k, (j) => cap(on((j / k) * TAU, r), on(((j + 1) / k) * TAU, r), 0.0205, 0.0205, P.back)); }))); }
      late.push(...of('ringtwo', many(6, (i) => cap(on((i / 6) * TAU + 0.35, R * 0.9), on((i / 6) * TAU + 0.35, R + 0.13 + W), 0.0145, 0.0145, P.back)))); }
    // Moons run along on a thin orbit
    const m = Math.round(o.moons), O = R + 0.2 + 0.46 * o.ring + 0.1; if (m) { late.push(...of('brass', many(64, (j) => cap(on((j / 64) * TAU, O), on(((j + 1) / 64) * TAU, O), 0.013, 0.013, P.back)), many(3, (j) => cap(on((j / 3) * TAU + 0.35, o.ring > 0.05 ? R + 0.1 + 0.46 * o.ring : R * 0.9), on((j / 3) * TAU + 0.35, O), 0.013, 0.013, P.back)))); const tones = ['moonstone', 'moonred', 'moonice', 'moongold', 'moonstone', 'moonred', 'moonice']; for (let i = 0; i < m; i++) { const a = 1.9 + i * 2.4 + 0.4 * next(), q = 0.052 + 0.035 * ((i * 0.618) % 1); groups.push({ before: [ell(on(a, O), [q, q, q], P.back)], after: [], post: post(tones[i], round(on(a, O)), 0.1) }); } }
    // A comet is its tail
    if (o.comet > 0.05) { const L = 0.95 * o.comet, a = [X - 0.62, 1.22, 0.05], e = add(a, [-L, 0.34 * L, 0.16 * L]), g = unit(sub(a, e)); late.push(...of('cometglow', loft([[...add(a, g, 0.1), 0.05, 0.05, 0.05], [...mixed(a, e, 0.35), 0.042, 0.042, 0.042], [...mixed(a, e, 0.75), 0.03, 0.03, 0.03], [...e, 0.026, 0.026, 0.026]], P.tail, 0, 16)), ...of('cometice', ell(e, [0.075, 0.07, 0.07], P.tail)), ...of('cometglow', many(5, (i) => { const w = (i / 5) * TAU, v = [0.1 * cos(w), 0.12 * sin(w), 0.12 * cos(w + 1)]; return tube([e, add(add(e, v, 0.7), g, 0.16), add(add(e, v, 0.9), g, 0.38 + 0.1 * next())], [0.034, 0.022, 0.0095], 9, P.tail); }))); }
    // An old brass stand carries it, as in a cabinet of wonders
    const pole = add(C, N, -R * 0.93); late.push(...of('brass', cyl([X - 0.16, 0.03, 0], 0.4, 0.03, P.feet, undefined, 0.012), cyl([X - 0.16, 0.08, 0], 0.3, 0.025, P.feet, undefined, 0.012), loft([[X - 0.16, 0.08, 0, 0.1, 0.1, 0.1], [X - 0.16, 0.16, 0, 0.045, 0.045, 0.045], [X - 0.16, 0.25, 0, 0.068, 0.068, 0.068], [X - 0.16, 0.34, 0, 0.038, 0.038, 0.038], [mixed(pole, [X - 0.16, 0.34, 0], 0.4)[0], 0.46, mixed(pole, [X - 0.16, 0.34, 0], 0.4)[2], 0.045, 0.045, 0.045], [...pole, 0.075, 0.075, 0.075]], P.feet, 0, 24, Xx), many(24, (i) => { const a = (i / 24) * TAU; return cap([X - 0.16 + cos(a) * 0.335, 0.062, sin(a) * 0.335], [X - 0.16 + cos(a) * 0.385, 0.062, sin(a) * 0.385], i % 2 ? 0.0085 : 0.0135, i % 2 ? 0.0085 : 0.0135, P.feet); })), ...of('oakwood', cyl([X - 0.16, 0.012, 0], 0.45, 0.012, P.feet, undefined, 0.006)));
    return finish(s, groups, hard(late), { blend: 0.05 });
  } },
};
