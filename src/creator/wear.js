// The wardrobe. Clothes are not copied from a size chart: cloth is a layer over the finished elephant, whatever it is made of and
// however it stands, and hats measure the head first. Everything keeps a colour and a pattern of its own.
import { noise, hash } from './relief.js';
import { ALL } from './extras.js';
import { lin } from './tint.js';
import { drawn } from './solids.js';

const TAU = Math.PI * 2, L = Object.fromEntries(ALL.map((n, i) => [n, i])), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), fr = (v) => v - Math.floor(v);
const len = (a) => Math.hypot(a[0], a[1], a[2]), sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const soft = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }, edge = (a, b, k) => -soft(-a, -b, k);

// ---- Cloth ----
/** Patterns of cloth, on a surface with u around and v along, both in girths. Each gives the share of the second and of the third colour, and a height. */
export const CLOTH = {
  plain: { name: 'Plain', at: (u, v) => [0, 0, 0.0008 * Math.sin(u * 190) * Math.sin(v * 190)] },
  stripes: { name: 'Stripes', at: (u, v, k) => [fr(v * 9 * k) < 0.5 ? 1 : 0, 0, 0] },
  along: { name: 'Stripes along', at: (u, v, k) => [fr(u * Math.round(12 * k)) < 0.5 ? 1 : 0, 0, 0] },
  dots: { name: 'Dots', at: (u, v, k) => { const n = Math.round(10 * k), a = u * n, b = v * n * 1.15, r = Math.floor(b), x = fr(a + (r & 1) * 0.5) - 0.5, y = fr(b) - 0.5; return [Math.hypot(x, y) < 0.27 ? 1 : 0, 0, 0]; } },
  checks: { name: 'Gingham', at: (u, v, k) => { const n = Math.round(12 * k), a = fr(u * n) < 0.5 ? 1 : 0, b = fr(v * n) < 0.5 ? 1 : 0; return [(a + b) / 2, 0, 0]; } },
  tartan: { name: 'Tartan', at: (u, v, k) => { const n = Math.round(5 * k), a = fr(u * n), b = fr(v * n), s = (t) => (t < 0.42 ? 1 : 0), l = (t) => (Math.abs(t - 0.71) < 0.028 ? 1 : 0); return [(s(a) + s(b)) * 0.42, Math.max(l(a), l(b)), 0]; } },
  stars: { name: 'Stars', at: (u, v, k) => { const n = Math.round(7 * k), a = u * n, b = v * n, r = Math.floor(b), x = fr(a + (r & 1) * 0.5) - 0.5, y = fr(b) - 0.5, g = Math.atan2(x, y), R = Math.hypot(x, y), t = Math.abs(fr((g / TAU) * 5 + 0.5) - 0.5) * 2; return [R < 0.13 + 0.2 * t ** 1.6 ? 1 : 0, 0, 0]; } },
  flowers: { name: 'Flowers', at: (u, v, k) => { const n = Math.round(6 * k), a = u * n, b = v * n, r = Math.floor(b), i = Math.floor(a + (r & 1) * 0.5), x = fr(a + (r & 1) * 0.5) - 0.5, y = fr(b) - 0.5, g = Math.atan2(y, x) + hash(i, r) * 6, R = Math.hypot(x, y) / (0.32 + 0.1 * hash(r, i)); return [R < 0.62 + 0.38 * Math.abs(Math.cos(g * 2.5)) && R > 0.3 ? 1 : 0, R <= 0.3 ? 1 : 0, 0]; } },
  knit: { name: 'Knitted', at: (u, v, k) => { const n = Math.round(34 * k), a = u * n, b = v * n * 1.25, x = Math.abs(fr(a) - 0.5), y = fr(b + x * 1.1), h = Math.sin(Math.PI * y) * Math.sin(Math.PI * Math.min(1, x * 2 + 0.12)); return [0, 0, 0.007 * h]; } },
  nordic: { name: 'Nordic', at: (u, v, k) => { const n = Math.round(48 * k), a = Math.floor(u * n), b = Math.floor(v * n * 1.1), row = ((b % 16) + 16) % 16, c = ((a % 12) + 12) % 12, m = Math.min(c, 12 - c), y = Math.abs(row - 7.5) - 0.5; let on = 0; if (row === 0) on = a & 1 ? 0 : 1; else if (row === 15) on = 2; else if (y < 6) on = (y < 1 && m > 1) || (m + y > 5 && m + y < 7.5 && m > 1) || Math.abs(m - y) < 0.6 ? 1 : 0; const x = Math.abs(fr(u * n) - 0.5), h = Math.sin(Math.PI * fr(v * n * 1.1 + x)) * Math.min(1, x * 3 + 0.2); return [on === 1 ? 1 : 0, on === 2 ? 1 : 0, 0.0055 * h]; } },
  denim: { name: 'Denim', at: (u, v) => { const t = Math.sin((u * 1.0 + v) * 620); const n = noise(u * 30, v * 30, 3); return [clamp(0.3 + 0.24 * t + 0.16 * n), 0, 0.0016 * t]; } },
  zigzag: { name: 'Zigzag', at: (u, v, k) => { const n = Math.round(9 * k), t = fr(v * 8 * k + 0.9 * Math.abs(fr(u * n) - 0.5) * 2); return [t < 0.33 ? 1 : 0, t > 0.33 && t < 0.5 ? 1 : 0, 0]; } },
  scales: { name: 'Sequins', at: (u, v, k) => { const n = Math.round(30 * k); let best = 9, id = 0; for (let j = 0; j < 2; j++) { const r = Math.floor(v * n * 1.5) - j, x = fr(u * n + (r & 1) * 0.5) - 0.5, y = v * n * 1.5 - r - 0.55, d = Math.hypot(x, y * 0.8); if (d < 0.62) { best = d; id = hash(Math.floor(u * n + (r & 1) * 0.5), r); break; } } return [id * 0.7, 0, 0.004 * (0.6 - Math.min(0.6, best))]; } },
};
/** Colour of a place on cloth. feel: 1.05 wool and cotton, 1.3 satin, 1.5 rubber and lacquer, 0.9 metal. */
const FEEL = { knit: 0, nordic: 0, scales: 0.85 };
export function cloth(o, C, u, v, feel = 0) { const c = CLOTH[o.pattern] ?? CLOTH.plain, [a, b, h] = c.at(u, v, 0.45 + 1.1 * (1 - (o.grain ?? 0.5))); const base = mix(mix(C[0], C[1], a), C[2], b), dark = 1 - 14 * Math.max(0, 0.004 - h) * (FEEL[o.pattern] === 0 ? 1.6 : 0); return { tint: [...base.map((x) => x * clamp(dark, 0.55, 1)), FEEL[o.pattern] ?? feel], h }; }

/** What an elephant of this shape offers to a tailor. d: distance to its skin. at: its limbs. s: its skeleton. */
export function tailor(d, at, s) {
  const list = at.list, body = list.filter((l) => l.part === L.body && l.nodes).sort((a, b) => b.long - a.long)[0], legs = list.filter((l) => l.part === L.legs && l.nodes && l.long > 0.18), trunk = list.filter((l) => l.part === L.trunk && l.nodes).sort((a, b) => b.long - a.long)[0], tail = list.filter((l) => l.part === L.tail && l.nodes).sort((a, b) => b.long - a.long)[0], head = s.head, S = head.s, J = head.joint, F = head.fwd, Z = cross(F, [0, 1, 0]);
  // From the room into the head: x to the front, y up, z to its right side; and back again
  const take = s.posed ? (p) => J.take(p) : (p) => p, put = s.posed ? (p) => J.put(p) : (p) => p, into = (x, y, z) => { const v = sub(take([x, y, z]), head.c); return [dot(v, F) / S, v[1] / S, dot(v, Z) / S]; }, out = (q) => put(add(add(add(head.c, F, q[0] * S), [0, 1, 0], q[1] * S), Z, q[2] * S));
  const front = body ? (Math.hypot(...sub(body.nodes[0], head.joint.put(head.c))) < Math.hypot(...sub(body.nodes.at(-1), head.joint.put(head.c))) ? 1 : -1) : 1;
  /** 0 at the shoulders, 1 at the rump. */
  const along = (q) => (front > 0 ? q.S / q.limb.long : 1 - q.S / q.limb.long), top = (l) => !l?.nodes || l.nodes[0][1] >= l.nodes.at(-1)[1];
  for (const l of legs) l.fore = body ? (() => { const r = top(l) ? l.nodes[0] : l.nodes.at(-1), c = body.nodes[body.nodes.length >> 1], h = front > 0 ? body.nodes[0] : body.nodes.at(-1); return dot(sub(r, c), sub(h, c)) > 0; })() : true;
  /** How far down a leg, in lengths, from the hip. */
  const down = (q) => (!q.limb?.nodes ? 0 : top(q.limb) ? q.S : q.limb.long - q.S);
  const heady = (l) => [L.head, L.ears, L.tusks, L.trunk].includes(l.part), ear = (l) => l.part === L.ears;
  return { d, at, s, S, body, legs, trunk, tail, head, into, out, along, down, front, top, leggy: (q, x, y, z) => beside(q.limb, x, y, z).far < Math.max(2 * (q.R || 0.1), (q.R || 0.1) + 0.16), heady: (x, y, z) => at.between(x, y, z, heady), eary: (x, y, z) => at.between(x, y, z, ear, 1.3), legSet: new Set(legs) };
}

/** A layer of cloth: where mask is below 0, as thick as asked for, with a hem at its edge. */
function layer(W, { mask, thick = 0.02, hem = 0.035, rise = 0.007, near = 0.07, paint, height = null }) {
  return { near, f: (x, y, z, d) => { if (d > near) return d - thick; const q = W.at(x, y, z), m = mask(q, x, y, z); if (m > 0.03) return Math.max(m, d - thick); const h = height ? height(q, x, y, z) : 0; return edge(d - thick - h - (hem ? rise * ramp(-hem - 0.004, -hem + 0.002, m) : 0), m, 0.008); }, paint: (x, y, z) => paint(W.at(x, y, z), x, y, z, mask(W.at(x, y, z), x, y, z)) };
}
/** A place seen from one limb, whichever limb is nearest: how far along, round it, and from its middle line. */
export function beside(l, x, y, z) {
  let best = 1e9, k = 0, t = 0; const N = l.nodes; for (let i = 0; i < N.length - 1; i++) { const a = N[i], b = N[i + 1], e = sub(b, a), w = [x - a[0], y - a[1], z - a[2]], h = clamp(dot(w, e) / (dot(e, e) || 1e-9)), d = len(sub(w, [e[0] * h, e[1] * h, e[2] * h])); if (d < best) (best = d), (k = i), (t = h); }
  const g = unit(sub(N[k + 1], N[k])), o = add(N[k], sub(N[k + 1], N[k]), t), w = [x - o[0], y - o[1], z - o[2]]; let u = l.ups[k]; u = unit(add(u, g, -dot(u, g))); const v = cross(g, u); return { S: l.run[k] + (l.run[k + 1] - l.run[k]) * t + (k === 0 && t === 0 ? dot(w, g) : k === N.length - 2 && t === 1 ? dot(w, g) : 0), T: Math.atan2(dot(w, v), dot(w, u)) / TAU, far: best, R: l.rad[k] + (l.rad[k + 1] - l.rad[k]) * t };
}
export const colours = (o, plain) => plain.map((c, i) => lin(o.colours?.[i] ?? c));

/** Clothes for the body. */
const BODY = {
  sweater: { name: 'Sweater', colours: ['#b8322a', '#f3ead6', '#1f3b57'], words: ['Wool', 'Pattern', 'Cuffs'], pattern: 'nordic', dials: { long: ['Length', 0.3, 1, 0.66], sleeve: ['Sleeves', 0.05, 0.95, 0.5] } },
  shirt: { name: 'T-shirt', colours: ['#f4c33b', '#ffffff', '#e8a51e'], words: ['Cloth', 'Pattern', 'Hem'], pattern: 'plain', dials: { long: ['Length', 0.3, 1, 0.6], sleeve: ['Sleeves', 0.05, 0.9, 0.24] } },
  sailor: { name: 'Sailor shirt', colours: ['#f7f4ea', '#23365e', '#23365e'], words: ['Cloth', 'Stripes', 'Cuffs'], pattern: 'stripes', dials: { long: ['Length', 0.3, 1, 0.62], sleeve: ['Sleeves', 0.05, 0.95, 0.42] } },
  vest: { name: 'Waistcoat', colours: ['#5d2436', '#c9a455', '#e8cf8a'], words: ['Cloth', 'Pattern', 'Buttons'], pattern: 'tartan', open: true, dials: { long: ['Length', 0.3, 0.95, 0.55] } },
  coat: { name: 'Raincoat', colours: ['#f2b705', '#ffd84d', '#2b2b2b'], words: ['Coat', 'Pattern', 'Buttons'], pattern: 'plain', feel: 1.5, open: true, dials: { long: ['Length', 0.4, 1, 0.92], sleeve: ['Sleeves', 0.05, 0.9, 0.55] } },
  blanket: { name: 'Festive blanket', colours: ['#a3162e', '#e7b63c', '#1c6b60'], words: ['Velvet', 'Gold', 'Second cloth'], pattern: 'flowers', dials: { long: ['Length', 0.3, 1, 0.92], hang: ['Hangs down', 0.2, 1, 0.74] } },
  trousers: { name: 'Trousers', colours: ['#2f4f86', '#6c8fc7', '#c98a3c'], words: ['Cloth', 'Pattern', 'Seams'], pattern: 'denim', rear: true, dials: { long: ['Waist', 0.15, 0.7, 0.42], sleeve: ['Legs', 0.1, 0.97, 0.8] } },
  overalls: { name: 'Dungarees', colours: ['#3f6aa8', '#7fa3d6', '#d9b04a'], words: ['Cloth', 'Pattern', 'Buttons'], pattern: 'denim', rear: true, straps: true, dials: { long: ['Bib', 0.3, 0.9, 0.62], sleeve: ['Legs', 0.1, 0.97, 0.7] } },
  tutu: { name: 'Tutu', colours: ['#f3a6c1', '#ffd9e6', '#d4668f'], words: ['Tulle', 'Second layer', 'Waistband'], pattern: 'plain', dials: { wide: ['Width', 0.1, 1, 0.5], place: ['Waist', 0.2, 0.8, 0.52] } },
};
function dressBody(W, o, kind) {
  const D = BODY[kind], C = colours(o, D.colours), v = (k) => o[k] ?? D.dials[k]?.[3], p = { ...o, pattern: o.pattern ?? D.pattern }, feel = D.feel, { body } = W; if (!body) return [];
  const t = 0.016 + 0.024 * (o.thick ?? 0.4), cy = (y) => y, mid = body.nodes[body.nodes.length >> 1];
  /** Around the body: 0 at the back line, half a turn at the belly. */
  const belly = (q) => Math.abs(Math.abs(q.T) - 0.5) * TAU * q.R;
  if (kind === 'tutu') {
    // Three tiers of tulle stand out from the waist. How thick the belly is there is measured first, so that no tier climbs down a leg.
    const at = v('place'), wide = 0.12 + 0.3 * v('wide'), N = 3, S0 = (W.front > 0 ? at : 1 - at) * body.long, n0 = body.nodes, k0 = clamp(Math.round((S0 / body.long) * (n0.length - 1)), 1, n0.length - 2), c0 = n0[k0], g0 = unit(sub(n0[k0 + 1], n0[k0 - 1])), M = 48, ring = Array(M).fill(0), up0 = unit(add([0, 1, 0], g0, -g0[1])), sd = cross(g0, up0);
    for (let i = 0; i < M; i++) { const a = (i / M) * TAU, q = add(up0.map((h) => h * Math.cos(a)), sd, Math.sin(a)); let r = 0.05; while (r < 0.9 && W.d(...add(c0, q, r)) < 0) r += 0.01; ring[i] = r; } const even = ring.map((_, i) => { let m = 0; for (let j = -2; j <= 2; j++) m += ring[(i + j + M) % M]; return m / 5; });
    const seen = (x, y, z) => { const w = sub([x, y, z], c0), a = dot(w, up0), b = dot(w, sd), T = Math.atan2(b, a), h = ((T / TAU + 1) % 1) * M, i = Math.floor(h), r = even[i % M] + (even[(i + 1) % M] - even[i % M]) * (h - i); return { e: dot(w, g0) * W.front, T, r, d: Math.hypot(a, b) - r, low: (1 - Math.cos(T)) / 2 }; }, reach = (b, i) => wide * (1 - 0.16 * i) * (1 - 0.35 * b.low);
    const folds = 13, sheetAt = (b, i) => { const h = 0.05 * ramp(0, 0.16, b.d), u = b.T * folds + i * 1.6, steep = Math.hypot(1, (h * folds * Math.cos(u)) / Math.max(0.15, b.r + b.d), 0.3); return Math.abs(b.e - (i - 1) * (0.014 + 0.4 * b.d) - 0.05 * b.d - h * Math.sin(u)) / steep; };
    return [{ near: wide + 0.12, f: (x, y, z, d) => { const b = seen(x, y, z); if (Math.abs(b.e) > 0.42 || b.d > wide + 0.05 || b.d < -0.12) return 0.05; if (W.eary(x, y, z) > -0.015 || W.heady(x, y, z) > -0.01) return 0.05; let m = Math.max(Math.abs(b.e) - 0.036, d - 0.026); for (let i = 0; i < N; i++) m = Math.min(m, Math.max(sheetAt(b, i) - 0.0125, b.d - reach(b, i)) * 0.85); return m; },
      paint: (x, y, z, d) => { const b = seen(x, y, z); if (d < 0.03 && Math.abs(b.e) < 0.039) return [...C[2], 1.38]; let k = 0, m = 9; for (let i = 0; i < N; i++) { const a = sheetAt(b, i); if (a < m) (m = a), (k = i); } return [...(b.d > reach(b, k) - 0.016 ? C[2] : mix(C[0], C[1], k === 1 ? 0.85 : 0.15 + 0.3 * clamp(b.d / wide))), 1.2]; } }];
  }
  if (kind === 'blanket') {
    const long = v('long'), hang = v('hang'), from = 0.2, side = (q) => Math.abs(q.T) * 2; // 0 back line, 1 belly
    const mask = (q, x, y, z) => { if (q.limb !== body) return W.legSet.has(q.limb) && W.down(q) < 0.12 ? 0.02 : 0.08; const a = W.along(q), e = q.limb.long, R = q.R * Math.PI; return Math.max((from - a) * e, (a - from - long * 0.75) * e, (side(q) - hang * 0.78) * R, W.heady(x, y, z) + 0.03); };
    const main = layer(W, { mask, thick: t + 0.006, hem: 0.05, rise: 0.006, paint: (q, x, y, z, m) => { if (m > -0.014 || (m < -0.044 && m > -0.056)) return [...C[1], 0.9]; if (m > -0.05) { const g = fr(((Math.abs(m) + q.S * 0 + q.V) * 9)); return [...(fr(q.V * 14 + q.T * 14) < 0.5 ? C[2] : C[1]), 0]; } const c = cloth(p, C, q.T * 2, q.V * 2, 0); return c.tint; } });
    // Tassels along the lower edge
    const tassel = { near: 0.09, f: (x, y, z, d) => { if (d > 0.08 || d < -0.02) return 0.05; const q = W.at(x, y, z); if (q.limb !== body && !W.legSet.has(q.limb)) return 0.05; const qb = q.limb === body ? q : null; if (!qb) return 0.05; const a = W.along(q), low = (side(q) - hang * 0.78) * q.R * Math.PI; if (a < from + 0.01 || a > from + long * 0.75 - 0.01 || low < -0.02 || low > 0.09) return 0.05; const n = 22, g = (fr((a - from) * n) - 0.5) * (q.limb.long / n), r = 0.011 + 0.007 * ramp(0.02, 0.06, low); return Math.max(Math.hypot(g, d - 0.018) - (low < 0.022 ? 0.016 : r), low - 0.075) * 0.85; }, paint: () => [...C[1], 0.9] };
    return [main, tassel];
  }
  const sew = (q) => { const k = q.limb === body ? 2 : 1; return cloth(p, C, q.T * k, q.V * k, feel); }, rear = D.rear, long = v('long'), sleeve = v('sleeve') ?? 0;
  // Sleeves and trouser legs only go on limbs that start at the body, not on toes
  const rooted = new Set(W.legs.filter((l) => { const p = W.top(l) ? l.nodes[0] : l.nodes.at(-1), b = beside(body, ...p); return b.far < b.R * 1.5 + 0.06; }));
  const mask = (q, x, y, z) => {
    if (q.limb === body) { const b = beside(body, x, y, z); if (b.far > b.R * 1.7 + 0.1) return 0.08; const a = rear ? 1 - W.along(q) : W.along(q); return Math.max((a - long) * q.limb.long, W.heady(x, y, z) + 0.012, W.eary(x, y, z) + 0.02); }
    if (rooted.has(q.limb)) { if (!W.leggy(q, x, y, z)) return 0.08; if (q.limb.fore === !rear || (rear && long > 0.62)) { const r = q.limb.fore === !rear ? sleeve : -1; if (r < 0) return W.down(q) < 0.1 * q.limb.long ? 0.02 : 0.06; return Math.max((W.down(q) - r * q.limb.long), W.eary(x, y, z) + 0.02); } return W.down(q) < q.limb.long * 0.2 && !rear && long > 0.75 ? (W.down(q) - 0.02) : 0.05; }
    if (q.limb.part === L.tail) return W.d(x, y, z) < 0.04 && q.S < 0.06 && (rear || long > 0.95) ? -0.02 : 0.06; return 0.08;
  };
  const buttons = (q) => { const s = belly(q), a = W.along(q), n = 5, i = Math.round(clamp(((a - 0.12) / Math.max(0.1, long - 0.2)) * n - 0.5, 0, n - 1)), at = 0.12 + ((i + 0.5) / n) * Math.max(0.1, long - 0.2); return Math.hypot(s * Math.sign(fr(q.T) - 0.5), (a - at) * q.limb.long); };
  const wool = ['knit', 'nordic'].includes(p.pattern), list = [layer(W, { mask, thick: t + (wool ? 0.004 : 0), hem: kind === 'sweater' ? 0.055 : 0.026, rise: kind === 'sweater' ? 0.01 : 0.005,
    height: (q) => (q.limb === body && D.open && belly(q) < 0.007 ? -0.012 : sew(q).h),
    paint: (q, x, y, z, m) => {
      const hem = kind === 'sweater' ? 0.055 : D.rear ? 0.03 : 0.022; if (m > -hem) { const rib = Math.abs(Math.sin(q.T * TAU * 26)); if (D.rear) return Math.abs(m + 0.016) < 0.0065 ? [...C[2], 0] : [...sew(q).tint]; return [...C[2].map((c) => c * (kind === 'sweater' ? 0.62 + 0.38 * rib : 1)), feel ?? (kind === 'sweater' ? 0 : 1.12)]; }
      if (D.rear && W.legSet.has(q.limb) && Math.abs(Math.abs(q.T) - 0.25) * TAU * q.R < 0.0085) return [...C[2], 0]; if (D.open && q.limb === body && belly(q) < 0.0075) return [...C[0].map((c) => c * 0.35), 0];
      return sew(q).tint; } })];
  if (D.open) list.push({ near: 0.07, f: (x, y, z, d) => { if (d > 0.07 || d < -0.03) return 0.05; const q = W.at(x, y, z); if (q.limb !== body) return 0.05; return Math.max(buttons(q) - 0.021, d - t - 0.013) * 0.9; }, paint: (x, y, z) => { const q = W.at(x, y, z), b = buttons(q); return b < 0.005 ? [...C[2].map((c) => c * 0.3), 1.2] : [...C[2], 1.42]; } });
  if (D.straps) list.push({ near: 0.07, f: (x, y, z, d) => { if (d > 0.06 || d < -0.03) return 0.05; const q = W.at(x, y, z); if (q.limb !== body) return 0.05; const a = 1 - W.along(q), w = Math.abs(Math.abs(q.T) - 0.11 - 0.05 * clamp((a - long) * 4)) * TAU * q.R; return Math.max(w - 0.04, (long - 0.04 - a) * q.limb.long, W.heady(x, y, z) + 0.02, d - t - 0.006) * 0.9; }, paint: (x, y, z) => { const q = W.at(x, y, z), a = 1 - W.along(q), g = Math.hypot(Math.abs(Math.abs(q.T) - 0.11) * TAU * q.R, (a - long + 0.012) * q.limb.long); return g < 0.022 ? [...C[2], 0.9] : cloth(p, C, q.T, q.V).tint; } });
  return list;
}

/** Everything that is pulled over legs, feet, trunk and tail. */
const LEGS = {
  socks: { name: 'Striped socks', colours: ['#e23e57', '#fff3e2', '#2a3d66'], words: ['Wool', 'Pattern', 'Cuffs'], pattern: 'stripes', from: 0.45, to: 1.2, dials: { high: ['Height', 0.1, 0.9, 0.5] } },
  warmers: { name: 'Leg warmers', colours: ['#7b5ea7', '#c9b6e4', '#5a4183'], words: ['Wool', 'Pattern', 'Cuffs'], pattern: 'knit', dials: { high: ['Height', 0.2, 0.95, 0.62] }, loose: true },
  stockings: { name: 'Stockings', colours: ['#2b2b33', '#e7b94c', '#e7b94c'], words: ['Silk', 'Pattern', 'Garter'], pattern: 'dots', dials: { high: ['Height', 0.2, 0.97, 0.82] }, thin: true },
  bells: { name: 'Anklets with bells', colours: ['#d9a935', '#8f1d2c', '#f2d480'], words: ['Gold', 'Cord', 'Bells'], pattern: 'plain', dials: { high: ['Height', 0.1, 0.8, 0.24] } },
  bandage: { name: 'Bandages', colours: ['#f2ead9', '#e2d5bb', '#c43c3c'], words: ['Linen', 'Edges of the turns', 'Border'], pattern: 'plain', dials: { high: ['Height', 0.15, 0.95, 0.55] } },
};
const FEET = {
  wellies: { name: 'Rubber boots', colours: ['#1f7a4d', '#f4d35e', '#12241b'], words: ['Rubber', 'Rim', 'Sole'], high: 0.42 },
  sneakers: { name: 'Sneakers', colours: ['#d93a3a', '#ffffff', '#f3f3ee'], words: ['Canvas', 'Laces and star', 'Sole'], high: 0.27 },
  snow: { name: 'Snow boots', colours: ['#7a4b2a', '#f3ead9', '#2a1c12'], words: ['Leather', 'Fur', 'Sole'], high: 0.4 },
  ballet: { name: 'Ballet shoes', colours: ['#f0a9bd', '#ffd3df', '#d88aa1'], words: ['Satin', 'Ribbons', 'Sole'], high: 0.14 },
  slippers: { name: 'Fluffy slippers', colours: ['#8ec5e8', '#ffffff', '#5a7fa0'], words: ['Fluff', 'Pompom', 'Sole'], high: 0.17 },
};
const around = (q) => q.T;
function dressLegs(W, o, kind) {
  const D = LEGS[kind], C = colours(o, D.colours), p = { ...o, pattern: o.pattern ?? D.pattern }, high = o.high ?? D.dials.high[3], t = (D.thin ? 0.008 : 0.014) + 0.02 * (o.thick ?? 0.4);
  if (!W.legs.length) return []; const up = (q) => q.limb.long - W.down(q), top = (q) => high * q.limb.long;
  if (kind === 'bells') return [{ near: 0.08, f: (x, y, z, d) => { if (d > 0.08 || d < -0.03) return 0.05; const q = W.at(x, y, z); if (!W.legSet.has(q.limb)) return 0.05; const h = up(q) - top(q) * 0.75; if (Math.abs(h) > 0.12) return 0.05; const cord = Math.min(Math.hypot(h, d - 0.012) - 0.0125, Math.hypot(h - 0.034, d - 0.012) - 0.0125), n = 12, g = (fr(q.T * n) - 0.5) * ((TAU * (q.R + 0.02)) / n), bell = Math.hypot(g, h + 0.03, d - 0.026) - 0.021; return Math.min(cord, bell, Math.max(Math.abs(h - 0.017) - 0.014, d - 0.012)) * 0.88; }, paint: (x, y, z, d) => { const q = W.at(x, y, z), h = up(q) - top(q) * 0.75; return h < -0.014 ? (Math.abs(h + 0.036) < 0.003 ? [0.02, 0.015, 0.01, 1.2] : [...C[2], 0.95]) : Math.abs(h - 0.017) < 0.011 ? [...C[1], 1.05] : [...C[0], 0.95]; } }];
  const mask = (q, x, y, z) => (W.legSet.has(q.limb) && W.leggy(q, x, y, z) ? Math.max(up(q) - top(q), D.loose ? 0.1 * q.limb.long - up(q) : -1, W.eary(x, y, z) + 0.02) : 0.06);
  return [layer(W, { mask, thick: t, hem: kind === 'bandage' ? 0 : 0.045, rise: 0.007, height: (q) => { if (kind === 'bandage') return 0.012 * fr(up(q) * 15 + q.T * 1 + 0.12 * Math.sin(q.T * TAU)); return cloth(p, C, q.T, q.V).h + (D.loose ? 0.011 * Math.sin(up(q) * 74 + 1.3 * Math.sin(q.T * TAU * 2)) : 0); }, paint: (q, x, y, z, m) => { if (kind === 'bandage') { const g = fr(up(q) * 15 + q.T + 0.12 * Math.sin(q.T * TAU)); if (m > -0.02) return [...C[2], 0]; return [...mix(C[0], C[1], g < 0.24 ? 1 : 0.15 * g).map((c) => c * (g < 0.06 ? 0.7 : 1)), 0]; } if (m > -0.045) return [...C[2].map((c) => c * (D.thin ? 1 : 0.62 + 0.38 * Math.abs(Math.sin(q.T * TAU * 14)))), D.thin ? 1.35 : 0]; return cloth(p, C, q.T, q.V, D.thin ? 1.32 : 0).tint; } })];
}
function dressFeet(W, o, kind) {
  const D = FEET[kind], C = colours(o, D.colours), k = 0.7 + 0.6 * (o.size ?? 0.5), high = (o.high ?? D.high); if (!W.legs.length) return []; const up = (q) => q.limb.long - W.down(q), lines = W.legs.map((l) => { const a = l.nodes[W.top(l) ? l.nodes.length - 1 : 0], b = l.nodes[W.top(l) ? l.nodes.length - 2 : 1], g = unit(sub(a, b)); return { l, foot: a, dir: g, r: l.rad[W.top(l) ? l.rad.length - 1 : 0] }; });
  const fw = unit(sub(W.head.joint.put(W.head.c), W.body ? W.body.nodes[W.body.nodes.length >> 1] : [0, 0, 0])), ahead = unit([fw[0], 0, fw[2]]);
  const of = (q) => lines.find((o2) => o2.l === q.limb);
  return [{ near: 0.13 * k + 0.02, f: (x, y, z, d) => {
    if (d > 0.13 * k + 0.02 || d < -0.03) return Math.abs(d) + 0.01; const q = W.at(x, y, z); if (!W.legSet.has(q.limb) || !W.leggy(q, x, y, z)) return 0.06; const h = up(q), H = high * q.limb.long, L2 = of(q), v = sub([x, y, z], L2.foot), side = Math.hypot(v[0], v[2]) || 1, toe = clamp((v[0] * ahead[0] + v[2] * ahead[2]) / side, 0, 1) ** 2 * ramp(H * 0.9, 0, h);
    const flat = L2.dir[1] < -0.8, grow = 0.02 + 0.075 * k * toe * ramp(0.13, 0.03, h) * (flat ? 1 : 0.4) + 0.012 * k; let m = h - H, t = grow; if (kind === 'snow') t += h > H - 0.075 ? 0.024 + 0.012 * noise(x * 60, y * 60, z * 60) : 0.004; if (kind === 'slippers') t += 0.012 + 0.011 * noise(x * 70, y * 70, z * 70); if (kind === 'wellies' && h > H - 0.024) t += 0.008; if (kind === 'ballet') t -= 0.012;
    let g = edge(d - t, m, 0.012); if (kind === 'wellies' || kind === 'snow' || kind === 'sneakers') g = Math.min(g, Math.max(d - t - 0.013, h - 0.036)); if (kind === 'ballet') { const a = fr(q.T * 1 + (h - H) * 7), b = fr(-q.T + (h - H) * 7), w = Math.min(Math.abs(a - 0.5), Math.abs(b - 0.5)) / 7; g = Math.min(g, Math.max(w - 0.011, d - 0.012, h - H - 0.24, -(h - H))); } if (kind === 'slippers') { const c = add(add(L2.foot, ahead, L2.r + 0.055), [0, 1, 0], 0.1); g = Math.min(g, len(sub([x, y, z], c)) - 0.044 - 0.006 * noise(x * 90, y * 90, z * 90)); }
    if (kind === 'sneakers') { const b = Math.abs(q.T) , l = (v[0] * ahead[0] + v[2] * ahead[2]) / side; if (l > 0.86 && h > 0.07 && h < H - 0.03) g = Math.min(g, Math.max(Math.abs(fr(h * 34) - 0.5) / 34 - 0.0055, d - t - 0.009)); } return g; },
  paint: (x, y, z, d) => { const q = W.at(x, y, z), L2 = of(q); if (!L2) return [...C[0], 1.3]; const h = up(q), H = high * q.limb.long, v = sub([x, y, z], L2.foot), side = Math.hypot(v[0], v[2]) || 1, l = (v[0] * ahead[0] + v[2] * ahead[2]) / side;
    if (kind === 'slippers') return h < 0.02 ? [...C[2], 0] : len(sub([x, y, z], add(add(L2.foot, ahead, L2.r + 0.055), [0, 1, 0], 0.1))) < 0.054 ? [...C[1], 0] : [...C[0].map((c) => c * (0.8 + 0.25 * noise(x * 70, y * 70, z * 70))), 0]; if (h < 0.036 && kind !== 'ballet') return [...C[2], kind === 'sneakers' ? 1.35 : 1.4]; if (kind === 'wellies') return h > H - 0.026 ? [...C[1], 1.5] : [...C[0], 1.5]; if (kind === 'snow') return h > H - 0.078 ? [...C[1].map((c) => c * (0.85 + 0.2 * noise(x * 60, y * 60, z * 60))), 0] : Math.abs(fr(h * 20) - 0.5) < 0.1 && l > 0.8 ? [...C[1], 0] : [...C[0], 1.32]; if (kind === 'ballet') return h < 0.024 ? [...C[2], 1.2] : h > H ? [...C[1], 1.4] : [...C[0], 1.42];
    if (l > 0.84 && h > 0.06) return Math.abs(fr(h * 34) - 0.5) < 0.24 ? [...C[1], 0] : [...mix(C[0], [0, 0, 0], 0.15), 0]; const s2 = Math.abs(l), a = Math.abs(h - H * 0.55), g = Math.hypot(a, l * side); if (g < 0.042) { const u = l * side, w = h - H * 0.55, an = Math.atan2(u, w), t = Math.abs(fr((an / TAU) * 5 + 0.5) - 0.5) * 2; return Math.hypot(u, w) < 0.013 + 0.023 * t ** 1.5 ? [...C[0], 0] : [...C[1], 0]; } if (l > 0.6 && h < 0.09) return [...C[1], 1.35]; return [...C[0].map((c) => c * (0.93 + 0.07 * Math.sin(h * 500) * Math.sin(q.T * 700))), 0]; } }];
}
const TRUNK = {
  warmer: { name: 'Trunk warmer', colours: ['#e0742c', '#fff2dc', '#7a2e1d'], words: ['Wool', 'Pattern', 'Cuffs'], pattern: 'stripes', dials: { from: ['Begins', 0.1, 0.7, 0.26], to: ['Ends', 0.4, 0.97, 0.9] } },
  rings: { name: 'Gold rings', colours: ['#e0b13c', '#b3202f', '#1f7f86'], words: ['Gold', 'Ruby', 'Turquoise'], pattern: 'plain', dials: { from: ['Begins', 0.1, 0.7, 0.3], to: ['Ends', 0.4, 0.97, 0.88], n: ['Rings', 1, 14, 6, true] } },
  ribbon: { name: 'Ribbon', colours: ['#d3204f', '#ff8fb0', '#ffd6e2'], words: ['Satin', 'Middle', 'Edges'], pattern: 'plain', dials: { from: ['Begins', 0.1, 0.7, 0.25], to: ['Ends', 0.4, 0.97, 0.85], n: ['Turns', 1, 9, 4, true] } },
};
function dressTrunk(W, o, kind) {
  const D = TRUNK[kind], C = colours(o, D.colours), v = (k) => o[k] ?? D.dials[k]?.[3], p = { ...o, pattern: o.pattern ?? D.pattern }, l = W.trunk; if (!l) return []; const root = l.rad[0] >= l.rad.at(-1), go = (q) => (root ? q.S / l.long : 1 - q.S / l.long), a = v('from'), b = Math.max(a + 0.1, v('to')), t = 0.013 + 0.022 * (o.thick ?? 0.4), clearT = (x, y, z) => W.at.between(x, y, z, (m) => m.part === L.tusks || m.part === L.head) + 0.012;
  if (kind === 'warmer') return [layer(W, { mask: (q, x, y, z) => (q.limb === l ? Math.max((a - go(q)) * l.long, (go(q) - b) * l.long, clearT(x, y, z)) : 0.06), thick: t, hem: 0.045, rise: 0.008, height: (q) => cloth(p, C, q.T, q.V).h + 0.004 * Math.sin(q.S * 95), paint: (q, x, y, z, m) => (m > -0.045 ? [...C[2].map((c) => c * (0.62 + 0.38 * Math.abs(Math.sin(q.T * TAU * 11)))), 0] : cloth(p, C, q.T, q.V).tint) })];
  const n = Math.round(v('n')), at = (q) => { const g = (go(q) - a) / (b - a); if (kind === 'ribbon') { const u = g * n - q.T, e = u - Math.round(u); return { e: (e / n) * (b - a) * l.long, i: Math.round(u), g }; } const i = clamp(Math.round(g * (n - 1 || 1)), 0, n - 1); return { e: (g - i / (n - 1 || 1)) * (b - a) * l.long, i, g }; };
  return [{ near: 0.07, f: (x, y, z, d) => { if (d > 0.07 || d < -0.03) return 0.05; const q = W.at(x, y, z); if (q.limb !== l) return 0.05; const { e, i, g } = at(q); if (kind === 'ribbon') return Math.max(Math.abs(e) - 0.03, d - 0.014 - 0.004 * ramp(0.02, 0.026, Math.abs(e)), (a - go(q)) * l.long, (go(q) - b) * l.long, clearT(x, y, z)) * 0.8; const r = 0.018, band = Math.max(Math.abs(e) - r, d - 0.015), bead = i % 2 ? 9 : Math.hypot((fr(q.T * 9) - 0.5) * ((TAU * q.R) / 9), e, d - 0.016) - 0.019; return Math.max(Math.min(band, Math.hypot(Math.abs(e) - r, d - 0.013) - 0.0075, bead), clearT(x, y, z)) * 0.9; }, paint: (x, y, z, d) => { const q = W.at(x, y, z), { e, i } = at(q); if (kind === 'ribbon') return [...(Math.abs(e) > 0.022 ? C[2] : Math.abs(e) < 0.007 ? C[1] : C[0]), 1.42]; const bead = i % 2 ? 9 : Math.hypot((fr(q.T * 9) - 0.5) * ((TAU * q.R) / 9), e) - 0.0195; return bead < 0 ? [...(Math.floor(q.T * 9) % 2 ? C[1] : C[2]), 1.5] : [...C[0], 0.96]; } }];
}
import { HATS, HORNS, GLASSES, NECK, EARS, TUSKS, TAIL, wearHat, wearHorns, wearGlasses, wearNeck, wearEars, wearTusks, wearTail } from './hats.js';
export const PLACES = {
  head: { name: 'Head', kinds: HATS, make: wearHat }, horns: { name: 'Horns', kinds: HORNS, make: wearHorns }, glasses: { name: 'Eyes', kinds: GLASSES, make: wearGlasses }, neck: { name: 'Neck', kinds: NECK, make: wearNeck },
   body: { name: 'Body', kinds: BODY, make: dressBody }, legs: { name: 'Legs', kinds: LEGS, make: dressLegs }, feet: { name: 'Feet', kinds: FEET, make: dressFeet }, trunk: { name: 'Trunk', kinds: TRUNK, make: dressTrunk },
  ears: { name: 'Ears', kinds: EARS, make: wearEars }, tusks: { name: 'Tusks', kinds: TUSKS, make: wearTusks }, tail: { name: 'Tail', kinds: TAIL, make: wearTail },
};
export const isDressed = (doc) => Object.values(doc.wear ?? {}).some((o) => o?.kind);
/** Everything this elephant wears, as solids with their colours. */
export function outfit(W, doc) { const all = []; for (const [place, o] of Object.entries(doc.wear ?? {})) { const D = PLACES[place]; if (!o?.kind || !D?.kinds[o.kind]) continue; for (const g of D.make(W, o, o.kind)) all.push({ ...g, place }); } return all; }

/** How much more room an elephant needs with what it wears: balls around the places where something stands out. */
export function room(doc, s) {
  const w = doc.wear ?? {}, n = s.head, S = n.s, out = (q) => { const p = add(add(n.c, n.fwd, q[0] * S), [0, 1, 0], q[1] * S); return s.posed ? n.joint.put(p) : p; }, list = [], k = (o) => 0.6 + 0.8 * (o?.size ?? 0.5);
  if (w.head?.kind) list.push([out([-0.04, 0.55]), 0.66 * S * k(w.head)]); if (w.horns?.kind) list.push([out([-0.05, 0.62]), 0.86 * S * k(w.horns)]); if (w.glasses?.kind) list.push([out([0.2, 0.1]), 0.55 * S]); if (w.neck?.kind) list.push([out([-0.25, -0.2]), 0.75 * S]); return list;
}

const DIAL = { size: ['size', 'Size', 0, 1, 0.5, ['Small', 'Large']], tilt: ['tilt', 'Pushed', 0, 1, 0.5, ['Forward', 'Back']], lean: ['lean', 'To one side', 0, 1, 0.5, ['Left', 'Right']], thick: ['thick', 'Thickness', 0, 1, 0.4, ['Thin', 'Thick']] };
/** Everything that can be set for a piece: names of its colours, sliders, whether it has a pattern and whether it can change sides. The page and the tests both read this. */
export function controls(place, kind) {
  const D = PLACES[place].kinds[kind], { size, tilt, lean, thick } = DIAL, wool = (a) => a.includes(kind); let dials = [], pattern = false, sides = false;
  if (place === 'head') (dials = [size, tilt, lean]), (pattern = wool(['party', 'beanie']));
  if (place === 'horns') dials = [size, ...(kind === 'unicorn' ? [] : [['open', 'Apart', 0, 1, 0.5, ['Close', 'Wide']]]), tilt, ['thick', 'Thickness', 0, 1, 0.5, ['Thin', 'Thick']]];
  if (place === 'glasses') (dials = [size, ['front', 'Turned', 0, 1, 0.4, ['To the side', 'To the front']], ['thick', 'Frame', 0, 1, 0.5, ['Fine', 'Heavy']]]), (sides = Boolean(D.one));
  if (place === 'neck') (dials = [size, ['place', 'Place', 0, 1, 0.35, ['At the chin', 'On the chest']], ...(wool(['scarf', 'tie']) ? [['long', 'Length', 0, 1, 0.5, ['Short', 'Long']]] : []), ...(wool(['pearls', 'garland']) ? [['long', 'Rows', 0, 1, kind === 'garland' ? 0 : 0.5, ['One', 'Three']]] : [])]), (pattern = wool(['scarf', 'bow', 'tie']));
  if (['ears', 'tusks', 'tail'].includes(place)) (dials = [size]), (sides = Boolean(D.one));
  if (place === 'body') (dials = [...(kind === 'tutu' ? [] : [thick])]), (pattern = kind !== 'tutu');
  if (place === 'legs') (dials = kind === 'bells' ? [] : [thick]), (pattern = !wool(['bells', 'bandage']));
  if (place === 'feet') dials = [size, ['high', 'Height', 0.1, 0.8, D.high, ['Low', 'High']]];
  if (place === 'trunk') (dials = kind === 'warmer' ? [thick] : []), (pattern = kind === 'warmer');
  const own = Object.entries(D.dials ?? {}).map(([k, [label, min, max, rest, whole]]) => [k, label, min, max, rest, { long: ['Short', 'Long'], sleeve: ['Short', 'Long'], hang: ['Short', 'Long'], high: ['Low', 'High'], wide: ['Narrow', 'Wide'], place: ['Front', 'Back'], from: ['At the top', 'Lower'], to: ['Higher', 'At the tip'], n: [String(min), String(max)] }[k], whole]);
  return { colours: D.words, dials: [...own, ...dials], pattern, sides };
}
/** Only pieces that exist, with colours and numbers in their range: what is worn may come from a link. */
export function tidyWear(wear) {
  if (!wear || typeof wear !== 'object') return undefined; const out = {}; for (const [place, o] of Object.entries(wear)) { if (!Object.hasOwn(PLACES, place) || !o || typeof o.kind !== 'string' || !Object.hasOwn(PLACES[place].kinds, o.kind)) continue; const C = controls(place, o.kind), D = PLACES[place].kinds[o.kind], n = { kind: o.kind };
    if (Array.isArray(o.colours)) n.colours = [0, 1, 2].map((i) => (/^#[0-9a-f]{6}$/i.test(o.colours[i]) ? o.colours[i] : D.colours[i])); if (typeof o.pattern === 'string' && Object.hasOwn(CLOTH, o.pattern)) n.pattern = o.pattern; if (Number.isFinite(o.grain)) n.grain = clamp(o.grain); for (const [k, , min, max] of C.dials) if (Number.isFinite(o[k])) n[k] = clamp(o[k], min, max); if (o.side === 'left') n.side = 'left'; out[place] = n; }
  return Object.keys(out).length ? out : undefined;
}
