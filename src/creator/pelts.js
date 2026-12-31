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
  cat: { h: fur(0.0035), c: (S, T, R, x, y, z) => { const w = noise(x * 3, y * 3, z * 3), t = (y < 0.62 ? y * 6.4 : x * 6.6 + 0.12 * Math.sin(y * 14)) + 0.5 * w, v = Math.abs((((t % 1) + 1) % 1) - 0.5) * 2, low = ramp(0.7, 0.55, y) * ramp(0.16, 0.05, Math.abs(z)); return dim(mix(mix(hex('#9a8f80'), hex('#322c27'), 0.85 * ramp(0.56, 0.72, v + 0.12 * noise(x * 12, y * 12, z * 12)) * (1 - low)), hex('#e6ddcd'), 0.6 * low), 0.92 + 0.22 * strands(x, y, z)); } },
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
const W = H({ o1: '#7d2c1c', o2: '#d4774a', o3: '#f0cfa8', w1: '#23323f', w2: '#4d6372', w3: '#dfe2dd', g1: '#e8621a', g2: '#ffb12e', g3: '#fff0d0', s1: '#c87a2a', s2: '#f1c04f', s3: '#6d3a18', c1: '#a62a16', c2: '#e2602c', c3: '#f3d3a6', j1: '#8f6fd0', j2: '#f2a9cf', j3: '#f7e2f0', m1: '#0b6b6b', m2: '#35c0a0', m3: '#b8e08a' });
Object.assign(PELTS, {
  octopus: {
    h: (S, T, R, x, y, z) => { const e = cells(x * 13, y * 13, z * 13); return 0.007 * clamp(e * 2) + 0.011 * clamp(noise(x * 6, y * 6, z * 6) * 2.2 - 0.6) - 0.006; },
    c: (S, T, R, x, y, z) => { const k = clamp(0.5 + 1.4 * rough(x * 2.6, y * 2.6, z * 2.6)), e = cells(x * 13, y * 13, z * 13), w = cells(x * 4.2, y * 4.2, z * 4.2); return dim(mix(mix(W.o1, W.o2, k), W.o3, ramp(0.34, 0.5, w) * 0.4 + 0.25 * ramp(0.35, 0.08, y)), 0.72 + 0.4 * clamp(e * 2.6), 0.14); },
  },
  whale: {
    // Pleats along the throat, barnacles on the skin
    h: (S, T, R, x, y, z) => { const low = ramp(0.26, 0.16, Math.abs(T)) * ramp(0.75, 1.3, S === undefined ? 0 : x + 1.2), a = Math.abs(Math.cos(T * TAU * 21)); cells(x * 5.5, y * 5.5, z * 5.5); const [n, i] = near(), b = n < 0.16 && hash(Math.round(i * 1e6)) > 0.6 ? 0.014 * (1 - (n / 0.16) ** 2) * (n < 0.055 ? 0.35 : 1) : 0; return 0.018 * low * (Math.sqrt(a) - 0.7) + 0.0025 * noise(x * 8, y * 8, z * 8) + b * (1 - low); },
    c: (S, T, R, x, y, z) => { const low = ramp(0.27, 0.15, Math.abs(T) + 0.05 * noise(x * 4, y * 4, z * 4)), a = Math.abs(Math.cos(T * TAU * 21)); cells(x * 5.5, y * 5.5, z * 5.5); const [n, i] = near(), b = n < 0.17 && hash(Math.round(i * 1e6)) > 0.6 ? 0.8 : 0; return dim(mix(mix(mix(W.w1, W.w2, clamp(0.45 + rough(x * 2.4, y * 2.4, z * 2.4))), W.w3, low * (0.45 + 0.5 * a)), W.w3, b * (1 - low)), 1 + 0.12 * noise(x * 18, y * 18, z * 18), 0.3 * (1 - low)); },
  },
  goldfish: scaly(0.1, 0.0125, (v, k, x, y, z) => dim(mix(mix(W.g1, W.g2, clamp(v * 0.9 + 0.25 * (k - 0.5))), W.g3, ramp(0.86, 0.66, y) * 0.7), 0.62 + 0.5 * v, 0.5)),
  seahorse: { h: (S, T, R) => { const w = S / 0.052, t = Math.abs(w - Math.round(w)) * 2; return 0.012 * clamp(1.4 * (1 - t)) - 0.007; }, c: (S, T, R, x, y, z) => { const w = S / 0.052, t = Math.abs(w - Math.round(w)) * 2; cells(x * 9, y * 9, z * 9); return dim(mix(mix(W.s1, W.s2, clamp(1.1 - t)), W.s3, near()[0] < 0.2 ? 0.75 : 0.25 * clamp(rough(x * 5, y * 5, z * 5) + 0.4)), 1, 0.06); } },
  crab: { h: (S, T, R, x, y, z) => { cells(x * 15, y * 15, z * 15); const [n] = near(); return 0.008 * ramp(0.42, 0.1, n) + 0.006 * noise(x * 6, y * 6, z * 6) - 0.004; }, c: (S, T, R, x, y, z) => { cells(x * 15, y * 15, z * 15); const [n] = near(), low = ramp(0.52, 0.44, y) * ramp(0.62, 0.5, Math.abs(z)); return dim(mix(mix(W.c1, W.c2, clamp(0.45 + 1.1 * rough(x * 2.6, y * 2.6, z * 2.6))), W.c3, Math.max(low * 0.85, 0.35 * ramp(0.24, 0.1, n))), 0.95 + 0.2 * noise(x * 9, y * 9, z * 9), 0.22); } },
  jelly: { h: (S, T, R) => 0.007 * Math.cos(T * TAU * 16) * ramp(0.1, 0.5, Math.abs(S)) , c: (S, T, R, x, y, z) => { const m = Math.abs(Math.cos(T * TAU * 8)) ** 8 * ramp(0.95, 1.3, y) + ramp(0.98, 0.88, y) * 0.6; return dim(mix(mix(W.j2, W.j3, ramp(1.0, 1.5, y)), W.j1, clamp(m)), 1.02, 0.32); } },
  jellyarm: { h: (S, T, R, x, y, z) => 0.004 * noise(x * 30, y * 30, z * 30), c: (S, T, R, x, y, z) => dim(mix(W.j3, W.j2, clamp(0.5 + noise(x * 14, y * 14, z * 14))), 1, 0.2) },
  merscale: scaly(0.078, 0.0115, (v, k, x, y, z, S) => dim(mix(mix(W.m1, W.m2, clamp(v)), W.m3, clamp(0.35 * Math.sin(S * 9) + 0.25 * k)), 0.6 + 0.55 * v, 0.6)),
  merskin2: { h: (S, T, R, x, y, z) => 0.0028 * clamp(cells(x * 26, y * 26, z * 26) * 3), c: (S, T, R, x, y, z) => dim(mix(hex('#8a9c98'), hex('#c3cfc6'), clamp(0.5 + rough(x * 4, y * 4, z * 4))), 0.94 + 0.08 * clamp(cells(x * 26, y * 26, z * 26) * 3), 0.02) },
});
const V = H({ g1: '#2f6b34', g2: '#5f9a4a', g3: '#8fbf6a', b1: '#4a3626', b2: '#7d6247', b3: '#a99a80', moss: '#5f7a3c', p1: '#b1480e', p2: '#f08420', p3: '#ffb04a', a1: '#8a5a1e', a2: '#e3a32f', a3: '#6f8a3a', k1: '#e9a81e', k2: '#ffe08a', w1: '#e9dfca', w2: '#cbb894', r1: '#c21a16', r2: '#e2401f', m1: '#4a3423', m2: '#c7a06a', c1: '#e8941a', c2: '#ffc552' });
Object.assign(PELTS, {
  stem: { h: (S, T, R, x, y, z) => 0.0028 * Math.sin(T * TAU * 9) + 0.002 * noise(x * 40, y * 10, z * 40), c: (S, T, R, x, y, z) => dim(mix(V.g1, V.g2, clamp(0.5 + 0.35 * Math.sin(T * TAU * 9) + 0.4 * noise(x * 8, y * 8, z * 8))), 1) },
  cactus: { h: (S, T, R) => { const n = R > 0.15 ? 13 : 9, a = T * n, m = Math.abs(a - Math.round(a)) * 2; return 0.04 * (R > 0.15 ? 1 : 0.6) * (Math.cos(m * 1.4) - 0.55); }, c: (S, T, R, x, y, z) => { const n = R > 0.15 ? 13 : 9, a = T * n, m = Math.abs(a - Math.round(a)) * 2; return dim(mix(mix(V.g3, V.g1, m ** 1.5), V.b3, ramp(0.5, 0.36, y) * 0.5), 0.94 + 0.14 * noise(x * 14, y * 14, z * 14)); } },
  bark: {
    h: (S, T, R, x, y, z) => 0.02 * barkAt(x, y, z) - 0.012,
    c: (S, T, R, x, y, z) => { const b = barkAt(x, y, z), m = ramp(0.02, 0.3, noise(x * 2.4, y * 2.4, z * 2.4)) * ramp(0.75, 0.1, y); return dim(mix(mix(V.b1, V.b2, b), mix(V.b3, V.moss, m), 0.35 * b + 0.45 * m * b), 0.8 + 0.3 * b); },
  },
  pumpkinskin: { h: (S, T, R, x, y, z) => 0.0025 * noise(x * 26, y * 9, z * 26), c: (S, T, R, x, y, z) => { const a = Math.atan2(z, x) * 11, g = Math.abs(Math.cos(a / 2)); return dim(mix(mix(V.p2, V.p1, ramp(0.5, 0.08, g)), V.p3, clamp(0.15 + 0.5 * noise(x * 7, y * 3, z * 7))), 0.95 + 0.12 * noise(x * 30, y * 8, z * 30), 0.1); } },
  pineapple2: { h: (S, T, R) => pine(S, T, R)[0], c: (S, T, R, x, y, z) => { const [, e, m] = pine(S, T, R); return dim(mix(mix(V.a1, V.a2, clamp(e * 1.8)), V.a3, clamp(0.55 - y * 0.35 + 0.4 * noise(x * 4, y * 4, z * 4)) * 0.7), m < 0.18 ? 0.55 : 0.75 + 0.35 * e, 0.04); } },
  sweetcorn: { h: (S, T, R) => grain(S, T, R) * 0.027 - 0.014, c: (S, T, R) => { const n = Math.max(8, 2 * Math.round((TAU * R) / 0.15)), v = grain(S, T, R); return dim(mix(V.k1, V.k2, hash(Math.round(T * n), Math.round(S / 0.06)) * 0.7), 0.5 + 0.55 * v, 0.12); } },
  strawberry2: { h: (S, T, R, x, y, z) => 0.003 * noise(x * 14, y * 14, z * 14), c: (S, T, R, x, y, z) => dim(mix(V.r1, V.r2, clamp(0.4 + 0.6 * noise(x * 5, y * 5, z * 5))), 1 + 0.1 * noise(x * 24, y * 24, z * 24), 0.3) },
  agaricred: { h: (S, T, R, x, y, z) => 0.0015 * noise(x * 12, y * 12, z * 12), c: (S, T, R, x, y, z) => dim(mix(V.r1, V.r2, clamp(0.35 + noise(x * 3, y * 3, z * 3))), 1, 0.32) },
  stem2: { h: (S, T, R, x, y, z) => 0.004 * noise(x * 30, y * 6, z * 30) + 0.003 * noise(x * 60, y * 14, z * 60), c: (S, T, R, x, y, z) => dim(mix(V.w1, V.w2, clamp(0.35 + 0.9 * noise(x * 22, y * 4, z * 22))), 1) },
  morel: { h: (S, T, R, x, y, z) => { const e = cells(x * (y > 0.62 ? 9 : 16), y * (y > 0.62 ? 7 : 13), z * (y > 0.62 ? 9 : 16)); return 0.03 * ramp(0.24, 0.02, e) - 0.018; }, c: (S, T, R, x, y, z) => { const e = cells(x * (y > 0.62 ? 9 : 16), y * (y > 0.62 ? 7 : 13), z * (y > 0.62 ? 9 : 16)); return dim(mix(V.m2, V.m1, ramp(0.05, 0.3, e)), 0.95 + 0.2 * noise(x * 20, y * 20, z * 20)); } },
  chanterelle: { h: (S, T, R, x, y, z) => { const a = Math.atan2(z, x) * 15 + 2 * noise(x * 4, y * 6, z * 4); return 0.008 * Math.sin(a) * ramp(0.1, 0.5, y); }, c: (S, T, R, x, y, z) => { const a = Math.atan2(z, x) * 15 + 2 * noise(x * 4, y * 6, z * 4); return dim(mix(V.c1, V.c2, clamp(0.5 + 0.35 * Math.sin(a) + 0.3 * noise(x * 6, y * 6, z * 6))), 0.92 + 0.12 * Math.sin(a)); } },
});
function barkAt(x, y, z) { const w = noise(x * 5, y * 3, z * 5) * 0.4, a = Math.abs(noise(x * 13 + w * 3, y * 2.4 + w, z * 13)), b = Math.abs(noise(x * 24, y * 5 + 7, z * 24)); return clamp(Math.min(a * 5, 0.35 + b * 5)); }
function pine(S, T, R) { const n = 13, u = T * n, v = S / 0.125, a = u + v / 2 * 1, b = u - v / 2, i = a - Math.floor(a) - 0.5, j = b - Math.floor(b) - 0.5, e = 1 - 2 * Math.max(Math.abs(i), Math.abs(j)), m = Math.hypot(i, j); return [0.045 * Math.min(1, e * 1.5) - 0.024 + (m < 0.16 ? 0.02 * (1 - m / 0.16) : 0), e, m]; }
function grain(S, T, R) { const n = Math.max(8, 2 * Math.round((TAU * R) / 0.15)), u = T * n, v = S / 0.06 + (Math.abs(Math.round(u)) & 1) * 0.5, a = (u - Math.round(u)) * 2, b = (v - Math.round(v)) * 2; return Math.sqrt(Math.max(0, 1 - Math.abs(a) ** 2.6)) * Math.sqrt(Math.max(0, 1 - Math.abs(b) ** 2.6)); }
const M = H({ s1: '#8f887a', s2: '#c2b9a5', gap: '#5d574c', w: '#f2ede2', r: '#c22a1f', b1: '#a34a30', b2: '#c46a45', m: '#d9cbb2', pl: '#efe4cc', st: '#c6ccd1' });
/** Courses of stones along a wall, whichever way it faces: how deep the joint is, and which stone. */
function wall(x, y, z, high, long) { const v = y / high, row = Math.floor(v), u = (Math.abs(x) * 0 + x + z) / long + (row & 1) * 0.5 + hash(row) * 0.2, col = Math.floor(u), e = Math.min(Math.min(v - row, row + 1 - v) * high, Math.min(u - col, col + 1 - u) * long * 0.75); return [ramp(0.002, 0.0085, e), hash(row, col)]; }
Object.assign(PELTS, {
  ashlar: { h: (S, T, R, x, y, z) => 0.008 * wall(x, y, z, 0.072, 0.14)[0] - 0.006 + 0.003 * noise(x * 22, y * 22, z * 22), c: (S, T, R, x, y, z) => { const [j, k] = wall(x, y, z, 0.072, 0.14); return dim(mix(M.gap, mix(M.s1, M.s2, clamp(k * 0.8 + 0.4 * rough(x * 4, y * 4, z * 4))), j), 0.95 + 0.15 * noise(x * 26, y * 26, z * 26), 0.03); } },
  redbrick: { h: (S, T, R, x, y, z) => 0.0055 * wall(x, y, z, 0.043, 0.1)[0] - 0.004, c: (S, T, R, x, y, z) => { const [j, k] = wall(x, y, z, 0.043, 0.1); return dim(mix(M.m, mix(M.b1, M.b2, k), j), 0.95 + 0.12 * noise(x * 18, y * 18, z * 18), 0.03); } },
  brickwall: { h: (S, T, R, x, y, z) => { const a = Math.atan2(z, x) * 0.34; return 0.0055 * wall(a, y, 0, 0.043, 0.1)[0] - 0.004; }, c: (S, T, R, x, y, z) => { const a = Math.atan2(z, x) * 0.34, [j, k] = wall(a, y, 0, 0.043, 0.1); return dim(mix(M.m, mix(M.b1, M.b2, k), j), 0.95 + 0.12 * noise(x * 18, y * 18, z * 18), 0.03); } },
  lightwall: { h: (S, T, R, x, y, z) => 0.002 * noise(x * 16, y * 16, z * 16), c: (S, T, R, x, y, z) => { const band = ((y - 0.12) / 0.235) % 2 >= 1; return dim(band ? M.r : M.w, 0.95 + 0.12 * rough(x * 8, y * 3, z * 8), 0.05); } },
  plaster: { h: (S, T, R, x, y, z) => 0.0015 * noise(x * 24, y * 24, z * 24), c: (S, T, R, x, y, z) => dim(M.pl, 0.96 + 0.1 * rough(x * 7, y * 7, z * 7), 0.03) },
  hull: { h: (S, T, R) => plates(S, T, R)[0], c: (S, T, R, x, y, z) => { const p = plates(S, T, R); return dim(M.st, p[0] < -0.001 ? 0.45 : 0.86 + 0.16 * p[1], 0.8); } },
});
function boiler(S, T, R) {
  const v = S / 0.24, t = v - Math.floor(v), band = t < 0.17, edge = Math.min(Math.abs(t - 0.17), t) * 0.24, n = Math.max(8, Math.round((TAU * R) / 0.055)), u = T * n, a = ((u - Math.round(u)) * TAU * R) / n, b = (t - 0.085) * 0.24, r = Math.hypot(a, b);
  return [band ? 0.006 + (r < 0.012 ? 0.007 * Math.sqrt(1 - (r / 0.012) ** 2) : 0) : edge < 0.006 ? -0.004 : 0, band];
}
function plates(S, T, R) { const v = S / 0.16, row = Math.floor(v), u = T * 10 + (row & 1) * 0.5, col = Math.floor(u), e = Math.min(Math.min(v - row, row + 1 - v) * 0.16, (Math.min(u - col, col + 1 - u) * TAU * R) / 10), t = ((v * 6) % 1 + 1) % 1, r = Math.abs(e - 0.018) < 0.007 && Math.abs(t - 0.5) < 0.22; return [e < 0.0055 ? -0.006 : r ? 0.0055 : 0, hash(row, col)]; }
const N = H({ rose1: '#8f0d22', rose2: '#d31f37', sun1: '#ffc526', sun2: '#c9700e', iron: '#5b4a3e', red: '#a3241c', green: '#1f5a3c', gold: '#e2b13c', night: '#191d25', amber: '#f0a32a' });
Object.assign(PELTS, {
  kangarooface: { h: fur(0.004), c: coat('#b07a50', '#80512f', '#b07a50') },
  // Coats for heads whose body is not an animal, or wears another colour on the head
  rosepetal: { h: (S, T, R, x, y, z) => 0.002 * noise(x * 40, y * 40, z * 40), c: (S, T, R, x, y, z) => dim(mix(N.rose1, N.rose2, clamp(0.5 + 0.9 * rough(x * 4, y * 4, z * 4))), 1) },
  sunskin: { h: (S, T, R, x, y, z) => 0.004 * noise(x * 30, y * 30, z * 30), c: (S, T, R, x, y, z) => { cells(x * 19, y * 19, z * 19); return dim(mix(N.sun1, N.sun2, 0.75 * ramp(0.34, 0.12, near()[0]) + 0.25 * noise(x * 5, y * 5, z * 5)), 1); } },
  penguinhead: { h: (S, T, R, x, y, z) => 0.0022 * noise(x * 40, y * 26, z * 40), c: (S, T, R, x, y, z) => { const patch = ramp(0.14, 0.05, Math.hypot(x + 0.02, (y - 1.3) * 0.8) - 0.02 + 0.02 * noise(x * 9, y * 9, z * 9)); return dim(mix(N.night, N.amber, patch), 1 + 0.12 * noise(x * 40, y * 20, z * 40)); } },
  ironskin: { h: (S, T, R) => plates(S, T, R)[0], c: (S, T, R, x, y, z) => dim(N.iron, plates(S, T, R)[0] < -0.001 ? 0.5 : 0.95 + 0.2 * noise(x * 7, y * 7, z * 7), 0.55) },
  // Boiler plate: broad green sheets between brass bands, a row of rivets on each band
  locoskin: { h: (S, T, R) => boiler(S, T, R)[0], c: (S, T, R, x, y, z) => { const [h, band] = boiler(S, T, R); return dim(band ? N.gold : N.green, (h < -0.001 ? 0.55 : 1) * (0.96 + 0.08 * noise(x * 6, y * 6, z * 6)), band ? 0.85 : 0.4); } },
  lacquerskin: { h: (S, T, R, x, y, z) => 0.0015 * noise(x * 20, y * 20, z * 20), c: (S, T, R, x, y, z) => { const v = Math.abs((((S * 6) % 1) + 1) % 1 - 0.5); return dim(mix(N.red, N.gold, ramp(0.44, 0.47, v) * 0.9), 1, 0.25); } },
});
/** The plates of a tortoise: rings of growth around a centre, a deep line between them. */
const PLATES = [...[-0.5, -0.17, 0.17, 0.5].map((x) => [x, 0.0]), ...[-0.38, -0.02, 0.35].flatMap((x) => [[x, 0.62], [x, -0.62]]), ...Array.from({ length: 20 }, (_, i) => { const a = ((i + 0.5) / 20) * TAU; return [Math.cos(a) * 1.02, Math.sin(a) * 1.18]; })];
function scute(x, y, z) {
  const u = x / 0.72, r = Math.max(1e-4, Math.hypot(u, z / 0.56)), k = Math.atan2(r, Math.max(0, (y - 0.31) / 0.62)) / 1.571 / r, a = u * k, b = (z / 0.56) * k;
  let d1 = 9, d2 = 9, c = 0;
  PLATES.forEach(([p, q], i) => { const d = Math.hypot(a - p, (b - q) * 0.92); if (d < d1) (d2 = d1), (d1 = d), (c = i); else if (d < d2) d2 = d; });
  const edge = clamp((d2 - d1) / 0.05), g = d1 / 0.24, ring = 0.5 + 0.5 * Math.cos(g * 26), star = 0.5 + 0.5 * Math.cos(Math.atan2(b - PLATES[c][1], a - PLATES[c][0]) * 9 + c);
  return [0.03 * ramp(0, 1, edge) * (1 - 0.35 * clamp(g)) + 0.0035 * ring * edge - 0.022, dim(mix(mix(Z.horn, Z.horn2, clamp(0.25 + 0.6 * star * clamp(g * 1.6) + 0.5 * ramp(0.35, 0.1, g))), Z.horn3, 1 - 0.85 * edge), 0.78 + 0.26 * ring, 0.06)];
}

// Dragons: scales that lie like roof tiles, broad plates under the belly, embers between them
const DRAKE = { red: ['#3a060b', '#b3141a', '#e8a33a', '#f6cf77'], green: ['#0c3a26', '#1f8a55', '#c9d36a', '#e6e3a0'], blue: ['#123a5e', '#4aa3d2', '#d6f1f8', '#e9fafc'], black: ['#131116', '#3a353e', '#7a2a18', '#9c5a34'], white: ['#a9a4a6', '#f1ece4', '#e8c9b0', '#fbeedd'], swamp: ['#18260f', '#5c7a26', '#cdbd7a', '#ece2b0'], violet: ['#1c0d33', '#6a3aa8', '#d9a6d8', '#f3d9ef'], copper: ['#3a1609', '#b8622a', '#e9c48a', '#f7e4bd'] };
for (const [id, hues] of Object.entries(DRAKE)) {
  const [deep, bright, belly, rim] = hues.map(hex), fire = hex(id === 'blue' ? '#3fc8ff' : id === 'violet' ? '#ff4fd0' : id === 'swamp' ? '#b6ff2a' : '#ff5a12'), skinny = mix(bright, belly, 0.55), under = (T) => ramp(0.375, 0.4, Math.abs(T)), plate = (S) => { const w = S / 0.066; return w - Math.floor(w); };
  const wing = {
    h: (S, T, R, x, y, z) => 0.0035 * veinNet(S, T, R) - 0.0012,
    c: (S, T, R, x, y, z) => { const u = S / R, v = veinNet(S, T, R); return dim(mix(mix(skinny, bright, ramp(0.05, 0.8, u + 0.1 * noise(x * 5, y * 5, z * 5))), deep, clamp(0.8 * v + 0.55 * ramp(0.75, 1.15, u))), 0.9 + 0.14 * noise(x * 9, y * 9, z * 9), 0.1); },
  };
  const scales = {
    h: (S, T, R) => { const w = clamp(R * 0.52, 0.036, 0.09); return 0.17 * w * tiles(S, T, R, w, 0.6) - 0.1 * w; },
    c: (S, T, R, x, y, z) => { const w = clamp(R * 0.52, 0.036, 0.09), v = tiles(S, T, R, w, 0.6), k = id2(), t = along2(), back = ramp(0.3, 0.05, Math.abs(T)); return dim(mix(mix(bright, deep, clamp(0.1 + 0.75 * back + 0.5 * (k - 0.5))), belly, 0.55 * ramp(0.8, 1, t) * (1 - 0.5 * back)), 0.34 + 0.72 * v, 0.26); },
  };
  PELTS[`drake${id}wing`] = wing;
  // The ears are of the same skin as the wings (they are drawn on a field 0.4 wide)
  PELTS[`drake${id}`] = { h: (S, T, R, ...q) => (R === 0.4 ? wing : scales).h(S, T, R, ...q), c: (S, T, R, ...q) => (R === 0.4 ? wing : scales).c(S, T, R, ...q) };
  PELTS[`drake${id}body`] = {
    h: (S, T, R, ...q) => { const b = under(T), v = scales.h(S, T, R, ...q); return b > 0 ? v + (0.024 * Math.sin(Math.min(1, plate(S) * 1.12) * 2.6) - 0.014 - v) * b : v; },
    c: (S, T, R, x, y, z) => { const b = under(T), out = scales.c(S, T, R, x, y, z); if (b < 0.02) return out; const q = plate(S), seam = ramp(0.2, 0.04, Math.min(q, 1 - q)), hot = seam * ramp(-0.35, 0.15, x), on = dim(mix(belly, rim, q), 0.72 + 0.3 * q, 0.2); if (b > 0.6 && hot > 0.3 && Math.abs(z) < 0.15) return [...mix(on.slice(0, 3), fire, hot), 2 + 0.5 * hot]; return out.map((c, i) => c + (on[i] - c) * b); },
  };
}
function id2() { return id; } function along2() { return along; }
/** Veins that run out from the wrist and split into a net. */
function veinNet(S, T, R) { const a = T * TAU, u = (S / R) * Math.cos(a) - 0.46, v = (S / R) * Math.sin(a) - 0.5, r = Math.hypot(u, v), q = Math.atan2(v, u) * 5.2 + 0.5 * noise(u * 6, v * 6, 3), main = ramp(0.16, 0.02, Math.abs(q - Math.round(q)) * Math.max(0.4, r * 1.3)), e = cells(u * 9 + 0.6 * noise(u * 7, v * 7, 1), v * 9, 0.5); return clamp(0.8 * main * ramp(0.02, 0.12, r) + 0.55 * ramp(0.1, 0.02, e)); }

// The phoenix: every feather is dark at the root and burns at the rim
const PHOENIX = { fire: ['#5e0716', '#d4310f', '#ff8a12', '#ffd23f'], blue: ['#0b1650', '#1d5fe0', '#33c6f4', '#d6fbff'], violet: ['#2a0a4e', '#8a25c9', '#f0469a', '#ffc4e0'], green: ['#07342f', '#0f8a5f', '#5fdc6a', '#f0ff9a'] };
for (const [id, hues] of Object.entries(PHOENIX)) {
  const [deep, mid, warm, light] = hues.map(hex), run = (t) => (t < 0.4 ? mix(deep, mid, t / 0.4) : t < 0.75 ? mix(mid, warm, (t - 0.4) / 0.35) : mix(warm, light, clamp((t - 0.75) / 0.25)));
  PELTS[`phoenix${id}`] = plumage(0.074, 0.0105, (t, k, x, y) => { const v = clamp(0.1 + 0.62 * t + 0.2 * (k - 0.5) + 0.16 * ramp(0.9, 1.4, y)), c = dim(run(v), 0.66 + 0.4 * t, 0.12); return c; });
  // S runs out from the shoulder, or along a plume: there the fire gets brighter
  const burning = (S, T, R, x, y, z) => { const u = clamp(S / R), n = 0.09 * noise(x * 9, y * 9, z * 9), v = clamp(0.06 + 0.95 * u + n), g = ramp(0.42, 0.85, u + n); return g > 0.12 ? [...run(v), 2 + 0.34 * g] : dim(run(v), 0.9 + 0.2 * noise(x * 30, y * 30, z * 30), 0.1); };
  PELTS[`phoenix${id}wing`] = { h: () => 0, c: burning };
}

// A volcano: dark rock with gullies, and lava that finds its way down between the ribs
const LAVA = { red: ['#f02a00', '#ffa61a'], blue: ['#1450f0', '#8fe0ff'], gold: ['#e8860a', '#ffe680'] }, ROCK = H({ dark: '#1b1819', mid: '#3d3634', light: '#6e635c', ash: '#8d8279', rust: '#5a2f22' });
for (const [id, two] of Object.entries(LAVA)) for (let much = 0; much <= 5; much++) {
  const [hot, white] = two.map(hex), count = [0, 3, 5, 7, 9, 12][much];
  /** How near a stream is: 0 on its middle line, 1 on its bank. It winds, and gets broader on its way. */
  const stream = (x, y, z) => { if (!count) return 9; const a = Math.atan2(z, x + 0.14), r = Math.hypot(x + 0.14, z), low = clamp(1.85 - y, 0, 1.4), w = 0.2 * noise(x * 2.1, y * 3.4, z * 2.1) + 0.09 * Math.sin(y * 13 + a * 3), q = ((a + w) / TAU) * count, k = Math.round(q), end = 0.62 + 0.75 * hash(((k % count) + count) % count, 3); if (low > end) return 9; const wide = (0.02 + 0.03 * low) * (1.15 - 0.7 * ramp(end - 0.3, end, low)) * (0.8 + 0.5 * hash(((k % count) + count) % count, 7)); return (Math.abs(q - k) * TAU * r) / count / wide; };
  const rock = (x, y, z) => { const e = cells(x * 11, y * 9, z * 11); return clamp(e * 1.8) * 0.5 + 0.5 * clamp(0.5 + rough(x * 8, y * 6, z * 8, 4)); };
  PELTS[`volcano${id}${much}`] = {
    h: (S, T, R, x, y, z) => { const q = stream(x, y, z), v = 0.03 * rock(x, y, z) - 0.018; return q > 2 ? v : q > 1 ? v * (q - 1) + (0.012 - 0.014 * (q - 1)) * (2 - q) : 0.012 * Math.sqrt(1 - q * q) - 0.006 + 0.005 * noise(x * 26, y * 18, z * 26); },
    c: (S, T, R, x, y, z) => { const q = stream(x, y, z), v = rock(x, y, z), ashes = ramp(1.2, 1.75, y + 0.15 * noise(x * 4, y * 4, z * 4)); if (q < 1.05) { const crust = ramp(0.1, 0.42, noise(x * 15, y * 11, z * 15)) * ramp(0.15, 0.8, q); return crust > 0.6 ? dim(mix(ROCK.dark, hot, 0.25), 1) : [...mix(mix(white, hot, clamp(q * 1.2)), ROCK.dark, crust * 0.7), 2 + 0.27 * (1 - crust)]; } const glow = ramp(2.4, 1.05, q); return dim(mix(mix(mix(ROCK.dark, ROCK.light, v ** 1.5), ROCK.ash, ashes * 0.55 * v), hot, 0.45 * glow), 0.75 + 0.4 * v); },
  };
  // Head and trunk: the same rock, with embers in the deepest cracks
  const seams = (x, y, z) => { const e = cells(x * 7.5, y * 7.5, z * 7.5); return ramp(0.075, 0.02, e) * ramp(-0.15, 0.2, noise(x * 2.6 + 4, y * 2.6, z * 2.6)) * Math.min(1, much / 2); };
  PELTS[`basalt${id}${much}`] = { h: (S, T, R, x, y, z) => 0.012 * rock(x, y, z) - 0.008 - 0.007 * seams(x, y, z), c: (S, T, R, x, y, z) => { const g = seams(x, y, z), v = rock(x, y, z); return g > 0.45 ? [...mix(hot, white, clamp(g - 0.6)), 2 + 0.3 * g] : dim(mix(mix(ROCK.dark, ROCK.light, v ** 1.4), hot, 0.5 * g), 0.85 + 0.4 * v); } };
}
for (const [id, two] of Object.entries(LAVA)) { const hot = hex(two[0]); PELTS[`smoke${id}`] = { h: (S, T, R, x, y, z) => 0.034 * clamp(1 - cells(x * 9, y * 9, z * 9) * 1.6) + 0.012 * rough(x * 9, y * 9, z * 9, 3) - 0.014, c: (S, T, R, x, y, z) => { const up = ramp(0.0, 0.34, S), v = clamp(0.5 + rough(x * 5, y * 5, z * 5, 3)), c = mix(mix(hex('#4c4744'), hex('#c9c4bf'), clamp(0.25 + 0.75 * v * (0.5 + 0.5 * up))), hot, 0.85 * (1 - up)); return up < 0.35 ? [...c, 2 + 0.25 * (1 - up / 0.35)] : dim(c, 1); } }; }
PELTS.columns = { h: (S, T, R, x, y, z) => { const j = y * 7 + 0.7 * hash(Math.round(x * 13.4), Math.round(z * 15.3)) * 7, t = Math.abs(j - Math.round(j)); return -0.004 * ramp(0.05, 0.0, t) + 0.0025 * noise(x * 34, y * 20, z * 34); }, c: (S, T, R, x, y, z) => { const k = hash(Math.round(x * 13.4), Math.round(z * 15.3)); return dim(mix(mix(ROCK.dark, ROCK.light, 0.35 + 0.5 * k), ROCK.rust, 0.35 * ramp(0.1, 0.4, noise(x * 5, y * 5, z * 5))), 0.85 + 0.3 * noise(x * 22, y * 12, z * 22)); } };

// The unicorn: short silky hair; at night the coat is the sky itself
const UNI = { white: ['#dcd7dc', '#fbf8f4', '#f3e6ea'], rose: ['#e39ab0', '#f8cfd6', '#fff0ee'], gold: ['#c9a15a', '#f0dcae', '#fff6e0'], night: ['#0a0f33', '#28307c', '#5a3f9c'] };
for (const [id, hues] of Object.entries(UNI)) { const [deep, main, soft3] = hues.map(hex), star = (x, y, z) => { cells(x * 11, y * 11, z * 11); const [d, i] = near(); return hash(Math.round(i * 1e5)) > 0.35 ? ramp(0.13 + 0.13 * hash(Math.round(i * 1e4)), 0.05, d) : 0; };
  PELTS[`uni${id}`] = { h: (S, T, R, x, y, z) => 0.0024 * strands(x, y, z), c: (S, T, R, x, y, z) => { const k = clamp(0.5 + 0.9 * rough(x * 2.4, y * 2.4, z * 2.4, 3)), base = mix(mix(deep, main, id === 'night' ? k * k : 0.35 + 0.65 * k), soft3, id === 'night' ? ramp(-0.25, 0.55, noise(x * 2 + 3, y * 2, z * 2)) * 0.8 : 0.5 * ramp(0.9, 0.6, y)); if (id === 'night') { const q = star(x, y, z); if (q > 0.35) return [...mix(base, [1, 0.96, 0.82], q), 2 + 0.5 * q]; } return dim(base, 0.94 + 0.1 * strands(x, y, z), 0.12); } }; }
PELTS.cloudwhite = { h: (S, T, R, x, y, z) => 0.022 * clamp(1 - cells(x * 9, y * 9, z * 9) * 1.5) - 0.01, c: (S, T, R, x, y, z) => { const v = clamp(1 - cells(x * 9, y * 9, z * 9) * 1.5); return dim(mix(hex('#b9c9e2'), hex('#ffffff'), clamp(0.3 + 0.5 * v + 1.4 * y)), 1); } };
// The kraken: wet skin with warts and pale rings
const DEEP = { crimson: ['#4a0d14', '#b3352c', '#f0b49a'], abyss: ['#0b1a3a', '#2f5f9e', '#a9d6e6'], moss: ['#0e2b24', '#3d7f62', '#cfe0a6'], pale: ['#8a7f92', '#d9cfd6', '#f7efe8'] };
for (const [id, hues] of Object.entries(DEEP)) { const [deep, main, light] = hues.map(hex); PELTS[`kraken${id}`] = { h: (S, T, R, x, y, z) => { const e = cells(x * 14, y * 14, z * 14); return 0.008 * clamp(e * 2) + 0.012 * clamp(noise(x * 6, y * 6, z * 6) * 2.4 - 0.7) - 0.007; }, c: (S, T, R, x, y, z) => { const e = cells(x * 14, y * 14, z * 14), k = clamp(0.5 + 1.5 * rough(x * 2.6, y * 2.6, z * 2.6)); cells(x * 4.6, y * 4.6, z * 4.6); const [n] = near(), ring = ramp(0.2, 0.25, n) * ramp(0.36, 0.3, n); return dim(mix(mix(deep, main, k), light, 0.55 * ring + 0.2 * ramp(0.4, 0.05, y)), 0.66 + 0.45 * clamp(e * 2.6), 0.3); } }; }
PELTS.seawater = { h: (S, T, R, x, y, z) => 0.008 * Math.sin(x * 21 + 3 * noise(x * 3, 1, z * 3)) + 0.007 * Math.sin(z * 26 + x * 9 + 2 * noise(x * 4, 5, z * 4)), c: (S, T, R, x, y, z) => { const v = 0.5 + 0.25 * Math.sin(x * 21 + 3 * noise(x * 3, 1, z * 3)) + 0.25 * Math.sin(z * 26 + x * 9), up = ramp(0.04, 0.2, y), web = ramp(0.09, 0.0, cells(x * 5 + 0.7 * noise(x * 7, 1, z * 7), y * 3, z * 5 + 0.7 * noise(x * 7, 9, z * 7))) * ramp(-0.05, 0.35, noise(x * 3.1, 2, z * 3.1)); return dim(mix(mix(mix(hex('#062f45'), hex('#12718a'), v), hex('#5fc4c0'), up * 0.8), hex('#eaf6f4'), 0.55 * web + 0.5 * ramp(0.13, 0.22, y) * v), 1, 0.4); } };

// The deep sea: dark warty skin with rows of small lamps
const LAMPS = { teal: '#35e0e6', amber: '#ffb03a', violet: '#c06bff', lime: '#b4f03a' };
for (const [id, l] of Object.entries(LAMPS)) for (let much = 0; much <= 4; much++) { const lamp = hex(l), spot = (S, T, R, x, y, z) => { if (!much) return 0; const a = Math.abs(T) * TAU * R, row = (at, step, r) => { const u = S / step; return ramp(r, r * 0.45, Math.hypot((u - Math.round(u)) * step, a - at * TAU * R)); }; let v = Math.max(row(0.33, 0.095, 0.021), much > 1 ? row(0.24, 0.12, 0.016) : 0, much > 2 ? row(0.41, 0.12, 0.015) : 0); if (much > 3) { cells(x * 12, y * 12, z * 12); v = Math.max(v, ramp(0.13, 0.05, near()[0])); } return v; };
  PELTS[`deep${id}${much}`] = { h: (S, T, R, x, y, z) => 0.011 * clamp(cells(x * 13, y * 13, z * 13) * 2) + 0.014 * clamp(noise(x * 7, y * 7, z * 7) * 2.6 - 0.8) - 0.011 + 0.006 * spot(S, T, R, x, y, z), c: (S, T, R, x, y, z) => { const v = spot(S, T, R, x, y, z), e = clamp(cells(x * 13, y * 13, z * 13) * 2.4), k = clamp(0.5 + 1.2 * rough(x * 3, y * 3, z * 3)); return v > 0.4 ? [...lamp, 2 + 0.6 * v] : dim(mix(mix(hex('#120f16'), hex('#4b3a40'), k * 0.7 + 0.3 * e), lamp, 0.35 * v), 0.6 + 0.55 * e, 0.3); } }; }
for (const [id, l] of Object.entries(LAMPS)) { const lamp = hex(l); PELTS[`fin${id}`] = { h: () => 0, c: (S, T, R, x, y, z) => { const u = S / R, rim = ramp(0.8, 0.97, u + 0.05 * noise(x * 14, y * 14, z * 14)), vein = 0.5 + 0.5 * Math.cos(T * TAU * 15); return rim > 0.35 ? [...mix(hex('#2a1d2e'), lamp, rim), 2 + 0.35 * rim] : dim(mix(hex('#1a1420'), hex('#57404c'), 0.55 * vein + 0.4 * u), 1, 0.25); } }; }
PELTS.smoker = { h: (S, T, R, x, y, z) => 0.026 * clamp(0.5 + rough(x * 9, y * 13, z * 9, 4)) - 0.013, c: (S, T, R, x, y, z) => { const v = clamp(0.5 + rough(x * 9, y * 13, z * 9, 4)), rust = ramp(0.05, 0.35, noise(x * 5, y * 7, z * 5)); return dim(mix(mix(hex('#211d20'), hex('#75695f'), v), hex('#b5702c'), 0.5 * rust), 0.8 + 0.35 * v); } };
// The axolotl: skin one can nearly look through
const AXO = { rose: ['#f0a3a4', '#fbd9d3', '#c9566b'], wild: ['#2b2a20', '#6b6844', '#c8b45c'], gold: ['#e8b64a', '#fbe6a6', '#d98a2c'], blue: ['#4a6fb8', '#b9d2ee', '#27458f'], glow: ['#3fae3a', '#b9f07a', '#1f7a3c'] };
for (const [id, hues] of Object.entries(AXO)) { const [main, pale, dot] = hues.map(hex), shine = id === 'glow'; const c = (thin) => (S, T, R, x, y, z) => { cells(x * 13, y * 13, z * 13); const [n, i] = near(), k = hash(Math.round(i * 1e5)), f = (k > (id === 'wild' ? 0.35 : 0.72) ? ramp(0.24, 0.12, n) : 0) * ramp(0.12, 0.3, y + 0.1), low = ramp(0.26, 0.1, y), col = mix(mix(main, pale, clamp(0.25 + 0.75 * low + 0.5 * noise(x * 3, y * 3, z * 3) + (thin ? 0.45 : 0))), dot, 0.6 * f); return shine ? [...col, 2 + (thin ? 0.3 : 0.16)] : dim(col, 0.97 + 0.1 * noise(x * 20, y * 20, z * 20), 0.32); }; PELTS[`axo${id}`] = { h: (S, T, R, x, y, z) => 0.0025 * noise(x * 24, y * 24, z * 24) + 0.004 * Math.cos((S / 0.075) * TAU) * ramp(0.05, 0.1, Math.abs(y - 0.3)) * (R < 0.3 && R > 0.15 ? 1 : 0), c: c(false) }; PELTS[`axo${id}fin`] = { h: () => 0, c: c(true) }; }
// The chameleon: small round scales, bands across the flank, one pale stripe along it
const CHAM = { jungle: ['#3f8f3a', '#a8cf4a', '#1f5f3a', '#e8efc0'], panther: ['#1f9c8f', '#e8442a', '#2458c8', '#e9f3f0'], sunset: ['#e0672a', '#ffc94a', '#a8264a', '#ffe9c4'], night: ['#2b3f8f', '#7fb2e8', '#1a1f55', '#d9ecff'] };
for (const [id, hues] of Object.entries(CHAM)) { const [main, bright, dark, stripe] = hues.map(hex); const scale = (x, y, z) => cells(x * 27, y * 27, z * 27), h = (S, T, R, x, y, z) => { const e = scale(x, y, z), big = (cells(x * 9, y * 9, z * 9), hash(Math.round(near()[1] * 1e5)) > 0.75 ? ramp(0.2, 0.05, near()[0]) : 0); return 0.0075 * clamp(e * 2.6) + 0.007 * big - 0.007; };
  const paint = (n) => (S, T, R, x, y, z) => { const e = clamp(scale(x, y, z) * 2.6), w = (n ? S * n * 1.05 : (x + y * 0.4) * 5) + 0.35 * noise(x * 4, y * 4, z * 4), t = Math.abs((((w % 1) + 1) % 1) - 0.5) * 2, k = near()[1], a = n ? Math.abs(Math.abs(T) - 0.25) : 1, base = mix(mix(main, bright, ramp(0.55, 0.85, t + 0.25 * noise(x * 11, y * 11, z * 11))), dark, ramp(0.3, 0.08, t) * 0.85), col = mix(base, stripe, ramp(0.05, 0.03, a + 0.012 * noise(x * 14, y * 14, z * 14)) * (R > 0.15 ? 0.85 : 0)); return dim(mix(col, bright, 0.3 * (hash(Math.round(k * 1e5)) - 0.3)), 0.66 + 0.45 * e, 0.12); };
  PELTS[`cham${id}`] = { h, c: paint(0) }; PELTS[`cham${id}eye`] = { h, c: paint(0) }; for (let n = 2; n <= 9; n++) PELTS[`cham${id}b${n}`] = { h, c: paint(n) }; }

// The old giants: pebbled hide with stripes, bony shields, plates full of veins
const pebbles = (x, y, z, k = 15) => clamp(cells(x * k, y * k, z * k) * 2.5), giant = (deep, main, light, band) => (S, T, R, x, y, z) => { const e = pebbles(x, y, z), w = 0.5 + 0.5 * Math.sin(S * band + 2.4 * noise(x * 3, y * 3, z * 3)), up = ramp(0.35, 0.12, Math.abs(T)), low = ramp(0.36, 0.44, Math.abs(T)); return dim(mix(mix(mix(main, light, low * 0.75), deep, ramp(0.45, 0.8, w) * (0.35 + 0.6 * up) * (1 - low)), light, 0.18 * clamp(noise(x * 7, y * 7, z * 7))), 0.6 + 0.5 * e, 0.06); }, knobby = (S, T, R, x, y, z) => 0.0095 * pebbles(x, y, z) + 0.004 * noise(x * 8, y * 8, z * 8) - 0.0065;
const TRICES = { moss: ['#3b4420', '#7d8a4a', '#d6c79a', '#b5512a'], blue: ['#24344a', '#5f7f9c', '#d3dbd8', '#e07a3a'], sand: ['#7a4a26', '#c79a5e', '#f0dfb8', '#a8362a'], red: ['#4a1a14', '#a34a2e', '#e8c79a', '#e0a02e'] };
for (const [id, h4] of Object.entries(TRICES)) { const [deep, main, light, show] = h4.map(hex); PELTS[`trice${id}`] = { h: knobby, c: giant(deep, main, light, 13) };
  for (let much = 0; much <= 4; much++) PELTS[`shield${id}${much}`] = { h: (S, T, R, x, y, z) => 0.7 * knobby(S, T, R, x, y, z) + 0.004 * Math.cos(T * TAU * 9) * ramp(0.2, 0.6, S / R), c: (S, T, R, x, y, z) => { const u = (S / R) * Math.cos(T * TAU), v = Math.abs((S / R) * Math.sin(T * TAU)), q = Math.hypot(u - 0.58, v - 0.33) + 0.012 * noise(x * 14, y * 14, z * 14), k = much / 4, e = pebbles(x, y, z); let c = mix(main, deep, 0.35 * ramp(0.7, 0.98, S / R)); c = mix(c, show, k * ramp(0.27, 0.25, q)); c = mix(c, light, k * ramp(0.2, 0.18, q)); c = mix(c, deep, k * ramp(0.125, 0.105, q)); c = mix(c, show, 0.8 * k * ramp(0.06, 0.03, Math.abs(S / R - 0.9))); return dim(c, 0.66 + 0.42 * e, 0.08); } }; }
const STEGOS = { green: ['#26401c', '#6f8f3c', '#d9d59a', '#e0672a', '#ffc23a'], amber: ['#5a2f0e', '#c98a34', '#f3deb0', '#b3301f', '#ffb52e'], plum: ['#2c1533', '#7f4f8a', '#dcc3d6', '#2fa6a0', '#7ff0e0'], grey: ['#2f3338', '#7f8788', '#d9d8cc', '#c8472e', '#ff8a3a'] };
for (const [id, h5] of Object.entries(STEGOS)) { const [deep, main, light, show, hot] = h5.map(hex); PELTS[`stego${id}`] = { h: knobby, c: giant(deep, main, light, 17) };
  const vein = (S, T, R) => { const a = T * TAU, u = S / R, q = a * 5 + 0.5 * noise(u * 5, a * 3, 2), w = ramp(0.2, 0.04, Math.abs(q - Math.round(q)) * (0.5 + u)), b = ramp(0.12, 0.02, cells(u * 6, a * 5, 1.5)); return clamp(Math.max(w * ramp(0.02, 0.15, u), 0.7 * b)); };
  for (let much = 0; much <= 4; much++) PELTS[`plate${id}${much}`] = { h: (S, T, R) => 0.006 * vein(S, T, R) - 0.002, c: (S, T, R, x, y, z) => { const u = S / R, v = vein(S, T, R), g = much / 4, c = mix(mix(main, show, ramp(0.1, 0.75, u + 0.06 * noise(x * 9, y * 9, z * 9))), deep, 0.4 * v * (1 - g)); return much && u > 0.12 ? [...mix(mix(c, hot, 0.35 * g), hot, g * v), 2 + g * (0.12 + 0.4 * v)] : dim(c, 0.95 + 0.15 * noise(x * 20, y * 20, z * 20), 0.12); } }; }
const PANGOS = { bronze: ['#3a2614', '#8a6238', '#d8b478'], honey: ['#6b3d0e', '#d4943a', '#ffe2a0'], jade: ['#0f3a30', '#3f9478', '#c6ecc4'], steel: ['#23282f', '#76828f', '#dfe7ec'] };
for (const [id, h3] of Object.entries(PANGOS)) { const [deep, main, light] = h3.map(hex), metal = id === 'steel' ? 0.6 : 0.2, grown = (x, y, z) => 0.5 + 0.5 * Math.sin((x * 1.3 + y + z * 0.7) * 95 + 3 * noise(x * 9, y * 9, z * 9)); PELTS[`pango${id}plate`] = { h: () => 0, c: (S, T, R, x, y, z) => { const u = S / R, ringed = 0.5 + 0.5 * Math.cos(u * 46), k = 0.5 + 0.9 * noise(x * 5, y * 5, z * 5), edge = ramp(0.7, 0.95, u); return dim(mix(mix(deep, main, clamp(0.05 + 1.25 * u * u + 0.25 * (k - 0.5))), light, 0.55 * edge + 0.1 * ringed * u), 0.82 + 0.16 * ringed + 0.12 * u, metal); } }; PELTS[`pango${id}`] = { h: (S, T, R) => { const w = clamp(R * 0.6, 0.045, 0.1); return 0.2 * w * tiles(S, T, R, w, 0.62) - 0.11 * w; }, c: (S, T, R, x, y, z) => { const w = clamp(R * 0.6, 0.045, 0.1), v = tiles(S, T, R, w, 0.62); return dim(mix(mix(deep, main, clamp(0.35 + 0.6 * along2())), light, 0.35 * ramp(0.75, 1, along2())), 0.5 + 0.6 * v, metal); } }; }
PELTS.pangoskin = { h: (S, T, R, x, y, z) => 0.006 * pebbles(x, y, z, 24) - 0.004, c: (S, T, R, x, y, z) => dim(mix(hex('#6e5a4c'), hex('#c4a892'), clamp(0.5 + rough(x * 4, y * 4, z * 4))), 0.75 + 0.3 * pebbles(x, y, z, 24), 0.05) };

// Silk in panels with raised seams; the crown and the belt carry gold
const SILK = { royal: ['#16389c', '#2f63d8', '#e8b93a', '#f6e7b4'], stripes: ['#b3201f', '#f4e6cc', '#e0a838', '#f8f0dc'], rainbow: ['#e2352f', '#f2c02c', '#2f9fd8', '#ffffff'], night: ['#0c1440', '#1f2f78', '#c9b8ff', '#fff3c4'] };
for (const [id, h4] of Object.entries(SILK)) { const [a, b, gold, light] = h4.map(hex), rain = ['#e2352f', '#f08a24', '#f2cf2c', '#46a84a', '#2f8fd8', '#6a4ac0'].map(hex), sun = (x, y, z, n) => { const t = Math.atan2(z, x + 0.06), k = (t / TAU) * n, u = k - Math.round(k); return [Math.abs(u) / n * TAU, Math.round(k)]; };
  for (let n = 6; n <= 20; n++) PELTS[`gore${id}${n}`] = { h: (S, T, R, x, y, z) => { const r = Math.hypot(x + 0.06, z), q = (0.5 / n) * TAU - sun(x, y, z, n)[0], puff = Math.cos(Math.min(1.57, sun(x, y, z, n)[0] * n * 0.5)); return 0.022 * puff * Math.min(1, r * 3) - 0.012 + 0.005 * ramp(0.014, 0.004, q * r); }, c: (S, T, R, x, y, z) => { const r = Math.hypot(x + 0.06, z), [u, i] = sun(x, y, z, n), q = (0.5 / n) * TAU - u, k = ((i % n) + n) % n; let c = id === 'rainbow' ? rain[k % 6] : k % 2 ? a : b; const belt = ramp(0.075, 0.068, Math.abs(y - 1.47)), dot = Math.hypot(u * r, y - 1.47), crown = ramp(1.86, 1.9, y + 0.05 * Math.cos(u * n)); if (id === 'night') { cells(x * 9, y * 9, z * 9); const [d, w] = near(); if (hash(Math.round(w * 1e5)) > 0.35 && d < 0.16 && !belt) return [...light, 2 + 0.5 * ramp(0.16, 0.05, d)]; } c = mix(c, mix(a, [0, 0, 0], 0.25), belt * (id === 'stripes' ? 0.9 : 0.75)); c = mix(c, gold, belt * ramp(0.05, 0.042, dot) + ramp(0.012, 0.006, Math.abs(Math.abs(y - 1.47) - 0.066))); c = mix(c, gold, crown * 0.85); return dim(mix(c, gold, 0.85 * ramp(0.011, 0.006, q * r)), 0.96 + 0.08 * noise(x * 16, y * 16, z * 16), 0.34); } };
  PELTS[`silk${id}`] = { h: (S, T, R, x, y, z) => 0.004 * noise(x * 9, y * 9, z * 9), c: (S, T, R, x, y, z) => { const v = 0.5 + 0.5 * Math.sin(Math.atan2(z, x - 0.5) * 12 + y * 3), c = id === 'rainbow' ? rain[Math.floor((((y * 5 + x * 3) % 6) + 6) % 6)] : mix(a, b, ramp(0.35, 0.65, v)); return dim(c, 1, 0.34); } }; }
PELTS.wickerwork = { h: (S, T, R, x, y, z) => 0.009 * Math.sin(Math.atan2(z, x + 0.06) * 28 + Math.round(y / 0.041) * Math.PI) , c: (S, T, R, x, y, z) => { const v = Math.sin(Math.atan2(z, x + 0.06) * 28 + Math.round(y / 0.041) * Math.PI); return dim(mix(hex('#8a5a28'), hex('#dcb26a'), 0.5 + 0.5 * v), 0.9 + 0.2 * noise(x * 40, y * 20, z * 40), 0.05); } };
// Fairground enamel: smooth paint with a scroll of gold; and the tent above it
const FAIR = { classic: ['#a81d24', '#f3e3c3', '#d9a030'], mint: ['#7fc9b0', '#f6c4cc', '#e0b04a'], night: ['#161c4a', '#8fa0d8', '#e6c25a'], candy: ['#f08ab8', '#ffffff', '#6fc3ea'] };
for (const [id, h3] of Object.entries(FAIR)) { const [a, b, gold] = h3.map(hex); const scroll = (x, y, z) => { const t = Math.atan2(z, x + 0.1), w = Math.sin(t * 13 + 1.6 * Math.sin(y * 24)) * Math.sin(y * 27 + 1.4 * Math.sin(t * 13)); return ramp(0.1, 0.03, Math.abs(w - 0.35)); }; PELTS[`enamel${id}`] = { h: (S, T, R, x, y, z) => 0.003 * scroll(x, y, z), c: (S, T, R, x, y, z) => { const g = scroll(x, y, z); return g > 0.5 ? [...gold, 0.9] : dim(mix(a, gold, g), 1, 0.38); } }; PELTS[`tent${id}`] = { h: (S, T, R, x, y, z) => { const t = (Math.atan2(z, x + 0.1) / TAU) * 20; return 0.012 * Math.abs(Math.cos(t * Math.PI)) - 0.008; }, c: (S, T, R, x, y, z) => { const t = (Math.atan2(z, x + 0.1) / TAU) * 20, k = Math.floor(t + 0.5), q = Math.abs(t + 0.5 - Math.round(t + 0.5)); return dim(mix(k & 1 ? a : b, gold, ramp(0.09, 0.05, q)), 1, 0.2); } }; }
// The orchid mantis: a body like porcelain, wings like petals with one great eye
const MANT = { orchid: ['#f7d9e4', '#fff6f4', '#d9518f', '#8fbf5a'], leaf: ['#7fb23c', '#c8e07a', '#3f7a2a', '#f2e27a'], dead: ['#a8703a', '#e0b878', '#5a3018', '#d9943a'], violet: ['#c9b4f0', '#f3ecff', '#6a3ab8', '#8fd0c0'] };
for (const [id, h4] of Object.entries(MANT)) { const [main, pale, deep, spot] = h4.map(hex), vein = (S, T, R) => { const q = T * TAU * 9 + 0.4 * noise(S * 6, T * 20, 1); return ramp(0.16, 0.03, Math.abs(q - Math.round(q)) * (0.4 + S / R)); }; const base = (x, y, z) => mix(mix(main, pale, clamp(0.5 + 1.1 * rough(x * 3, y * 3, z * 3))), deep, 0.35 * ramp(0.12, 0.4, noise(x * 5, y * 5, z * 5)));
  PELTS[`mant${id}`] = { h: (S, T, R, x, y, z) => 0.0035 * noise(x * 20, y * 20, z * 20), c: (S, T, R, x, y, z) => dim(base(x, y, z), 1, 0.22) }; PELTS[`mant${id}belly`] = { h: (S) => { const w = S / 0.085, t = w - Math.floor(w); return 0.011 * Math.sin(Math.min(1, t * 1.3) * 1.57) - 0.008; }, c: (S, T, R, x, y, z) => { const w = S / 0.085, t = w - Math.floor(w); return dim(mix(base(x, y, z), deep, 0.75 * ramp(0.25, 0.05, t)), 1, 0.2); } };
  PELTS[`mant${id}petal`] = { h: () => 0, c: (S, T, R, x, y, z) => dim(base(x, y, z), 1, 0.12) };
  PELTS[`mant${id}wing`] = { h: (S, T, R) => 0.0035 * vein(S, T, R), c: (S, T, R, x, y, z) => { const u = S / R, v = vein(S, T, R); return dim(mix(mix(main, pale, ramp(0.2, 0.9, u)), deep, 0.4 * v + 0.35 * ramp(0.88, 1, u)), 1, 0.15); } };
  PELTS[`mant${id}under`] = { h: (S, T, R) => 0.003 * vein(S, T, R), c: (S, T, R, x, y, z) => { const u = (S / R) * Math.cos(T * TAU), v = (S / R) * Math.sin(T * TAU), q = Math.hypot(u - 0.66, v - 0.04), g = vein(S, T, R); let c = mix(mix(deep, main, ramp(0.05, 0.6, S / R)), deep, 0.35 * g); c = mix(c, hex('#120e1c'), ramp(0.24, 0.22, q)); c = mix(c, spot, ramp(0.19, 0.17, q)); c = mix(c, hex('#120e1c'), ramp(0.11, 0.09, q)); if (q < 0.045) return [1, 1, 1, 2.15]; return dim(c, 1, 0.25); } }; }
