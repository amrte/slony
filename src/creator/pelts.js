// The skins of all the animals, plants and houses an elephant can be crossed with.
// h: how far the skin stands out (in units of a 2 m elephant); c: its colour, and how much it shines.
import { noise, rough, cells, near, hash } from './relief.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const hex = (h) => { const v = parseInt(h.slice(1), 16); return [16, 8, 0].map((s) => { const c = ((v >> s) & 255) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dim = (a, k, w = 0) => [a[0] * k, a[1] * k, a[2] * k, w];
const H = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, hex(v)]));
/** Strands that lie backwards and down. */
const strands = (x, y, z, k = 1) => noise((x + y * 0.5) * 9 * k, (y - x * 0.35) * 13 * k + 3, z * 34 * k) * 0.6 + noise((x + y * 0.4) * 17 * k, y * 26 * k, z * 60 * k) * 0.4;
const fur = (long) => (S, T, R, x, y, z) => long * strands(x, y, z);
const coat = (light, dark, belly, o = {}) => { const C = H({ light, dark, belly }); return (S, T, R, x, y, z) => { const k = clamp(0.5 + 0.9 * rough(x * 2.2, y * 2.2, z * 2.2, 3)), low = belly ? ramp(o.at ?? 0.8, (o.at ?? 0.8) - 0.25, y + 0.05 * noise(x * 6, y * 6, z * 6)) * ramp(0.24, 0.1, Math.abs(z)) : 0; return dim(mix(mix(C.dark, C.light, k), C.belly, low * 0.8), 0.93 + 0.22 * strands(x, y, z)); }; };

/** Rows of feathers or scales that overlap like roof tiles: how high, and where on one we are (0 root, 1 rim). */
let along = 0, id = 0;
export function tiles(S, T, R, w, ratio = 0.62) {
  const n = Math.max(6, Math.round((TAU * R) / w)), step = w * ratio, row = Math.floor(S / step);
  let best = 0; along = 1;
  for (const o of [0, 1, 2]) { const k = row - o, u = T * n + (k & 1) * 0.5, c = Math.round(u), a = ((u - c) * TAU * R) / n, b = S - k * step, L = step * 2.3, t = b / L, half = w * 0.6 * Math.sqrt(clamp(1 - t ** 3)) ; if (t >= 0 && t < 1 && Math.abs(a) < half) { const h = (0.35 + 0.65 * t) * (1 - 0.35 * (a / half) ** 2) + 0.25 * (o === 0 ? -0.2 : o === 2 ? 0.0 : 0); if (h > best) (best = h), (along = t), (id = hash(k, c)); } }
  return best;
}
const plumage = (w, high, colours) => ({
  h: (S, T, R, x, y, z) => high * tiles(S, T, R, w) + 0.0012 * Math.sin(T * TAU * R * 260) - high * 0.6,
  c: (S, T, R, x, y, z) => { tiles(S, T, R, w); return colours(along, id, x, y, z, S, T); },
});
const scaly = (w, high, colours) => ({ h: (S, T, R) => high * tiles(S, T, R, w, 0.55) - high * 0.55, c: (S, T, R, x, y, z) => { const v = tiles(S, T, R, w, 0.55); return colours(v, id, x, y, z, S, T); } });

const Z = H({ white: '#efe9dc', black: '#1d1916', cream: '#ead2a0', patch: '#8f5226', patch2: '#b0703a', green: '#5c6a3a', green2: '#394326', mud: '#8a8258', belly: '#c9bf8e', horn: '#6b5230', horn2: '#c79a53', horn3: '#2f2316', brown: '#2b1c16', rust: '#7a4a2c' });

export const PELTS = {
  calfhide: { h: (S, T, R, x, y, z) => 0.004 * noise(x * 22, y * 34, z * 22), c: (S, T, R, x, y, z) => dim(mix(hex('#6f665f'), hex('#a08a80'), clamp(0.5 + rough(x * 5, y * 5, z * 5))), 0.95 + 0.2 * noise(x * 24, y * 40, z * 24), 0.02) },
  mane: { h: (S, T, R, x, y, z) => 0.012 * strands(x, y, z), c: (S, T, R, x, y, z) => dim(mix(hex('#33201a'), hex('#6b3c1c'), clamp(0.5 + strands(x, y, z))), 1) },
  lion: { h: fur(0.004), c: coat('#cf9f5f', '#a8743c', '#ecd9b4', { at: 0.72 }) },
  camel: { h: (S, T, R, x, y, z) => 0.009 * strands(x, y, z, 0.8) + 0.006 * noise(x * 9, y * 9, z * 9), c: coat('#c69a62', '#8f6334', '#d9b988', { at: 0.75 }) },
  kangaroo: { h: fur(0.0045), c: (S, T, R, x, y, z) => { const front = ramp(-0.02, 0.2, x - 0.0 - (1.2 - y) * 0.1) * ramp(0.2, 0.08, Math.abs(z)); return dim(mix(hex('#94603c'), hex('#e3cba6'), front * 0.75), 0.92 + 0.2 * strands(x, y, z) + 0.12 * rough(x * 3, y * 3, z * 3)); } },
  zebra: { h: fur(0.0022), c: (S, T, R, x, y, z) => {
    // Upright bands on the barrel that lean over to the rump and lie across the legs
    const back = ramp(-0.12, -0.62, x), low = ramp(0.78, 0.6, y), a = x * 8.2 + 0.55 * noise(x * 3, y * 4, z * 3), b = (y * 5.4 - x * 3.2) + 0.5 * noise(x * 3, y * 3, 4 + z), c = y * 13 + 0.35 * noise(x * 5, y * 5, z * 5), t = low > 0.5 ? c : back > 0.5 ? b : a, s = Math.sin(t * TAU), edge = low > 0.5 ? 0.0 : 0.05;
    const belly = ramp(0.78, 0.68, y) * ramp(0.12, 0.04, Math.abs(z)) * ramp(0.6, 0.7, y);
    return dim(mix(Z.black, Z.white, Math.max(belly, ramp(-0.16, 0.16, s + edge))), 0.96 + 0.12 * strands(x, y, z));
  } },
  giraffe: { h: fur(0.0025), c: (S, T, R, x, y, z) => { const w = 0.12 * noise(x * 7, y * 7, z * 7), k = y < 0.7 ? 7.2 : 5.2, e = cells(x * k + w, y * k * 0.85 + w, z * k), low = ramp(0.75, 0.2, y); return dim(mix(Z.cream, mix(Z.patch, Z.patch2, hash(Math.round(near()[1] * 1e5)) * 0.8), ramp(0.13, 0.2, e - low * 0.16)), 0.95 + 0.14 * strands(x, y, z)); } },
  croc: { h: (S, T, R, x, y, z) => { const under = Math.abs(T) < 0.15; return under ? 0.004 * Math.sin(S * 90) : 0.016 * tiles(S, T, R, 0.085, 0.8) - 0.009 + 0.002 * noise(x * 40, y * 40, z * 40); }, c: (S, T, R, x, y, z) => { const v = tiles(S, T, R, 0.085, 0.8), low = ramp(0.2, 0.1, Math.abs(T)), band = ramp(0.1, 0.6, Math.sin(S * 11 + noise(x * 4, y * 4, z * 4) * 2)); return dim(mix(mix(Z.green, Z.green2, 0.35 + 0.65 * band), Z.belly, low), 0.55 + 0.55 * v + 0.2 * noise(x * 14, y * 14, z * 14), 0.05); } },
  carapace: { h: (S, T, R, x, y, z) => scute(x, y, z)[0], c: (S, T, R, x, y, z) => scute(x, y, z)[1] },
  leather: { h: (S, T, R, x, y, z) => { const e = cells(x * 17, y * 17, z * 17); return 0.011 * clamp(e * 2.4) - 0.006; }, c: (S, T, R, x, y, z) => { const e = cells(x * 17, y * 17, z * 17); return dim(mix(hex('#4a4230'), hex('#8d8058'), clamp(e * 2.4)), 0.95 + 0.25 * noise(x * 6, y * 6, z * 6), 0.03); } },
  hedgehog: { h: fur(0.007), c: coat('#b99a72', '#7d6144', '#e2cfae', { at: 0.3 }) },
  spiderfur: { h: (S, T, R, x, y, z) => 0.007 * strands(x, y, z, 1.2), c: (S, T, R, x, y, z) => dim(mix(Z.brown, Z.rust, clamp(0.45 + noise(x * 4, y * 4, z * 4) + 0.35 * Math.sin(x * 17))), 0.9 + 0.5 * strands(x, y, z)) },
  snail: { h: (S, T, R, x, y, z) => { const e = cells(x * 15 + y * 3, y * 15, z * 15); return 0.013 * ramp(0, 0.5, e) - 0.007; }, c: (S, T, R, x, y, z) => { const e = cells(x * 15 + y * 3, y * 15, z * 15); return dim(mix(hex('#5d523f'), hex('#ab9b78'), ramp(0, 0.4, e)), 1 + 0.25 * noise(x * 5, y * 5, z * 5), 0.12); } },
};
/** Feathers of the birds: t runs from the root to the rim of a feather, id tells one from the next. */
const C = H({ blue: '#0f45a8', teal: '#0f9aa6', green: '#1c7a52', white: '#f4f1ea', grey: '#cfccc4', o1: '#6b4a2f', o2: '#a88259', o3: '#e6d3b0', pink: '#ec7f86', pink2: '#f8b9b2', e1: '#3c2818', e2: '#6d4a2b', gold: '#c98a2e', red: '#8e2417', black: '#17171c', yel: '#f0b63a', orange: '#e0701a', bee: '#e8b32a' });
Object.assign(PELTS, {
  peacock: plumage(0.075, 0.0095, (t, k, x, y) => dim(mix(mix(C.blue, C.teal, clamp(t * 1.2 - 0.2 + 0.3 * (k - 0.5))), C.green, ramp(0.95, 0.7, y) * 0.7), 0.6 + 0.55 * t, 0.42)),
  swan: plumage(0.085, 0.0085, (t, k) => dim(mix(C.grey, C.white, t), 0.93 + 0.08 * k)),
  owl: plumage(0.085, 0.01, (t, k, x, y, z, S, T) => { const front = ramp(0.05, 0.16, x) ; const bar = Math.sin(t * 13) > 0.2 ? 1 : 0; return dim(mix(mix(C.o1, C.o2, bar * 0.6 + 0.4 * k), mix(C.o3, C.o1, bar * 0.55), front), 0.85 + 0.25 * t); }),
  flamingo: plumage(0.07, 0.0075, (t, k, x, y) => dim(mix(C.pink, C.pink2, clamp(t + 0.3 * (k - 0.5))), 0.95 + 0.08 * t)),
  eagle: plumage(0.085, 0.0105, (t, k, x, y) => dim(mix(mix(C.e1, C.e2, t), C.gold, ramp(1.0, 1.25, y) * 0.7 * t), 0.85 + 0.3 * k)),
  rooster: plumage(0.075, 0.0095, (t, k, x, y) => { const low = ramp(0.8, 0.62, y); return dim(mix(mix(C.red, C.gold, clamp(t * 0.9 - 0.1)), mix(C.black, C.green, t * 0.6), low), 0.8 + 0.3 * t, 0.1 + 0.2 * low); }),
  penguin: { h: (S, T, R, x, y, z) => 0.0022 * noise(x * 40, y * 26, z * 40), c: (S, T, R, x, y, z) => { const r = Math.atan2(Math.abs(z), x + 0.12), front = ramp(1.18, 1.05, r) * ramp(0.42, 0.33, Math.abs(z)), gold = ramp(0.98, 1.12, y) * ramp(1.45, 1.1, r) * ramp(0.55, 0.85, r), k = 1 + 0.12 * noise(x * 40, y * 20, z * 40); return dim(mix(mix(hex('#1b1f27'), hex('#f2efe8'), front), hex('#f0a32a'), gold * 0.9), k); } },
  beefur: { h: (S, T, R, x, y, z) => 0.007 * strands(x, y, z, 1.3), c: (S, T, R, x, y, z) => { const c = x < -0.68 ? C.white : x < -0.5 ? C.black : x < -0.34 ? C.bee : x < 0.0 ? C.black : x > 0.28 || x < 0.06 ? C.bee : C.black; return dim(c, 0.9 + 0.4 * strands(x, y, z)); } },
  abdomen: { h: (S, T, R) => { const w = S / 0.085, t = w - Math.floor(w); return 0.008 * Math.sin(Math.min(1, t * 1.5) * 1.57) - 0.006; }, c: (S) => { const w = S / 0.085, t = w - Math.floor(w); return dim(t < 0.3 ? C.orange : C.black, 1, 0.1); } },
  monarch: {
    // Orange cells between black veins, a black rim with two rows of white dots
    h: (S, T, R, x, y, z) => 0.006 * ramp(0.02, 0.0, wingVein(S, T, R)) - 0.001,
    c: (S, T, R) => { const u = S / R, v = wingVein(S, T, R), rim = ramp(0.8, 0.86, u + 0.03 * Math.sin(T * TAU * 9)), row = u > 0.84 && u < 0.97 ? ((T * TAU * 9 + (u > 0.905 ? 0.5 : 0)) % 1 + 1) % 1 : 9, dot = row < 9 && Math.hypot((row - 0.5) * 0.8, ((u - (u > 0.905 ? 0.935 : 0.873)) / 0.035)) < 0.34; return dot ? dim(C.white, 1) : dim(mix(mix(C.orange, C.yel, ramp(0.7, 0.1, u) * 0.45), C.black, Math.max(rim, ramp(0.021, 0.012, v))), 1); },
  },
});
function wingVein(S, T, R) { const u = S / R, a = T * TAU, q = a * 3.2, m = Math.abs(q - Math.round(q)) / 3.2 * S, cell = Math.abs(u - 0.42 - 0.04 * Math.cos(a * 5)) * R; return u < 0.42 ? Math.min(cell, Math.abs(a - 0.1) * S + 0.004) : Math.min(m, cell); }
/** The plates of a tortoise: rings of growth around a centre, a deep line between them. */
const PLATES = [...[-0.5, -0.17, 0.17, 0.5].map((x) => [x, 0.0]), ...[-0.38, -0.02, 0.35].flatMap((x) => [[x, 0.62], [x, -0.62]]), ...Array.from({ length: 20 }, (_, i) => { const a = ((i + 0.5) / 20) * TAU; return [Math.cos(a) * 1.02, Math.sin(a) * 1.18]; })];
function scute(x, y, z) {
  const u = x / 0.72, r = Math.max(1e-4, Math.hypot(u, z / 0.56)), k = Math.atan2(r, Math.max(0, (y - 0.31) / 0.62)) / 1.571 / r, a = u * k, b = (z / 0.56) * k;
  let d1 = 9, d2 = 9, c = 0;
  PLATES.forEach(([p, q], i) => { const d = Math.hypot(a - p, (b - q) * 0.92); if (d < d1) (d2 = d1), (d1 = d), (c = i); else if (d < d2) d2 = d; });
  const edge = clamp((d2 - d1) / 0.05), g = d1 / 0.24, ring = 0.5 + 0.5 * Math.cos(g * 26), star = 0.5 + 0.5 * Math.cos(Math.atan2(b - PLATES[c][1], a - PLATES[c][0]) * 9 + c);
  return [0.03 * ramp(0, 1, edge) * (1 - 0.35 * clamp(g)) + 0.0035 * ring * edge - 0.022, dim(mix(mix(Z.horn, Z.horn2, clamp(0.25 + 0.6 * star * clamp(g * 1.6) + 0.5 * ramp(0.35, 0.1, g))), Z.horn3, 1 - 0.85 * edge), 0.78 + 0.26 * ring, 0.06)];
}
