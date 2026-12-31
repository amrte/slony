// Surfaces from the real world: how high the relief is at a place, and what colour it has there.
// S runs along a limb (or up a wall), T around it from 0 to 1, R is its radius there. x, y, z are in the room.
import { STUFF } from './stuff.js';
import { PELTS } from './pelts.js';

const TAU = Math.PI * 2;
export const hash = (i, j = 0, k = 0) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul(k | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ease = (t) => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
/** Smooth noise from -1 to 1. */
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = ease(x - i), v = ease(y - j), w = ease(z - k);
  const at = (a, b, c) => hash(i + a, j + b, k + c), mix = (a, b, t) => a + (b - a) * t;
  return 2 * mix(mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v), mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v), w) - 1;
}
export const rough = (x, y, z, n = 3) => { let s = 0, a = 0.5; for (let i = 0; i < n; i++) (s += a * noise(x, y, z)), (a *= 0.5), (x = x * 2.03 + 11.7), (y = y * 2.03 + 3.1), (z = z * 2.03 + 7.9); return s; };

let N1 = 0, N2 = 0, ID = 0;
/** Distance to the nearest and second nearest of scattered points. */
export function cells(x, y, z) {
  const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z);
  N1 = N2 = 99;
  for (let k = c - 1; k <= c + 1; k++) for (let j = b - 1; j <= b + 1; j++) for (let i = a - 1; i <= a + 1; i++) {
    const h = hash(i, j, k), u = i + h - x, v = j + hash(j, k, i) - y, w = k + hash(k, i, j) - z, d = u * u + v * v + w * w;
    if (d < N1) (N2 = N1), (N1 = d), (ID = h); else if (d < N2) N2 = d;
  }
  N1 = Math.sqrt(N1); N2 = Math.sqrt(N2);
  return N2 - N1;
}
/** Of the last point: distance to its nearest dot, and which dot that is. */
export const near = () => [N1, ID];

/** One brick of a round wall: how far to its edge, and which one it is. */
let brickId = 0;
function brick(S, T, R, high) {
  const row = Math.floor(S / high), n = Math.max(5, Math.round((TAU * R) / (high * 2.35))), t = T * n + (row & 1) * 0.5 + hash(row) * 0.12, col = Math.floor(t);
  brickId = hash(((col % n) + n) % n, row, 5);
  const u = Math.min(t - col, 1 - (t - col)) * ((TAU * R) / n), v = Math.min(S / high - row, 1 - (S / high - row)) * high;
  return Math.min(u, v);
}
/** Diamond scales in staggered rows. Gives the place inside a scale: 0 in the middle, 1 at the edge. */
let scaleId = 0, along = 0;
function scale(S, T, R, w) {
  const n = 2 * Math.max(4, Math.round((TAU * R) / w / 2)), u = T * n, v = (S / w) * 1.25;
  // Two interleaved grids: take the nearer middle.
  let best = 9;
  for (const o of [0, 0.5]) { const a = Math.round(u - o) + o, b = Math.round(v - o) + o, m = Math.abs(u - a) + Math.abs(v - b); if (m < best) (best = m), (along = v - b), (scaleId = hash((((a * 2) % (2 * n)) + 2 * n) % (2 * n), b * 2, 3)); }
  return best * 2 > 1 ? 1 : best * 2;
}

/** Height of the relief above the plain skin, in the units of the elephant. */
/** Long wrinkles of a thick skin, 0 in the crease: two sets that cross. */
function creases(x, y, z) {
  const w = 0.35 * noise(x * 3, y * 3, z * 3), a = Math.abs(noise(x * 7.5 + w * 4, y * 2.6 + 5, z * 7.5)), b = Math.abs(noise(x * 4 + 9, y * 9 + w * 5, z * 4)), c = Math.abs(noise(x * 13, y * 7, z * 13 + 4));
  return Math.min(clamp(a * 7), 0.25 + clamp(b * 8), 0.45 + clamp(c * 6), 1);
}
/** Rings around a trunk: 0 in the fold, none on the underside. */
function folds(S, T, R) {
  const a = T * TAU, w = S * (17 + 9 * S) + 0.9 * noise(Math.cos(a) * 1.3, S * 5, Math.sin(a) * 1.3), i = Math.round(w), t = Math.abs(w - i) * 2, deep = 0.45 + 0.55 * hash(i), under = clamp((0.15 - Math.abs(T)) * 8);
  return 1 - (1 - clamp(t * 2.3)) * deep * (1 - 0.6 * under);
}
/** Blood vessels of an ear, spreading from its root. */
function veins(u, t) {
  const a = t * TAU, line = (k, o, w) => { const q = a * k + o + 0.55 * noise(u * 4.5 + o * 3, a * 2.2, o), m = Math.abs(q - Math.round(q)) / k; return clamp(1 - (m * (0.12 + u)) / w); };
  return Math.max(line(1.35, 0.2, 0.022) * clamp(1.35 - u * 1.2), 0.75 * line(3.1, 0.7, 0.014) * clamp(u * 6 - 1.2), 0.5 * line(6.7, 0.4, 0.009) * clamp(u * 6 - 2.6));
}

/** Two skins in one: 'zebra+trunkskin' is a zebra's coat over the folds of a trunk, '~' lets the coat fade along it. */
const PAIRS = new Map(), pair = (kind) => { let p = PAIRS.get(kind); if (p === undefined) { const m = /^(.+)([+~])(.+)$/.exec(kind); PAIRS.set(kind, (p = m ? { coat: m[1], fade: m[2] === '~', own: m[3], amount: { earskin: 0.28, trunkskin: 0.5, legskin: 0.7 }[m[3]] ?? 0.8 } : null)); } return p; };
const left = (p, S) => (p.fade ? 1 - ease(clamp((S - 0.15) / 0.95)) : 1);

export function height(kind, S, T, R, x, y, z) {
  const two = pair(kind);
  if (two) return height(two.coat, S, T, R, x, y, z) * two.amount * left(two, S) + height(two.own, S, T, R, x, y, z) * (two.fade ? 1 : 0.85);
  const pelt = PELTS[kind];
  if (pelt) return pelt.h ? pelt.h(S, T, R, x, y, z) : 0;
  switch (kind) {
    case 'brick': {
      const e = brick(S, T, R, 0.098), id = brickId, face = rough(x * 16, y * 16, z * 16) * 0.007 - (rough(x * 7 + 5, y * 7, z * 7, 2) > 0.32 ? 0.007 : 0);
      return -0.026 + (0.026 + (id - 0.5) * 0.014 + face) * ease(clamp((e - 0.005) / 0.011));
    }
    case 'snake': {
      const belly = clamp((0.13 - Math.abs(T)) * 14);
      const m = scale(S, T, R, 0.062), h = 0.011 * (1 - m ** 5) - 0.006 * along * (1 - m);
      const p = S / 0.062, q = p - Math.floor(p);
      return belly * 0.011 * (1 - Math.abs(q * 2 - 1) ** 6) + (1 - belly) * h - 0.007;
    }
    case 'bark': {
      const a = T * TAU, f = R * 9, e = cells(Math.cos(a) * f + S * 0.6, S * 2.6 + 0.8 * noise(Math.cos(a) * 2, S * 3, Math.sin(a) * 2), Math.sin(a) * f), plate = clamp(e / 0.34);
      const rows = 0.5 + 0.5 * Math.sin(S * 95 + 6 * noise(Math.cos(a) * 3, S * 9, Math.sin(a) * 3));
      return -0.034 + 0.04 * ease(plate) + 0.004 * rows * plate + 0.009 * rough(Math.cos(a) * 6, S * 14, Math.sin(a) * 6);
    }
    case 'rope': {
      const p = (T + S * 3.1) * 3, q = Math.abs(p - Math.floor(p) - 0.5) * 2;
      return -0.018 + 0.026 * Math.sqrt(Math.max(0, 1 - q * q * 0.95)) + 0.0022 * Math.sin((T * 3 - S * 9) * TAU * 7);
    }
    case 'jar': {
      let h = 0.0035 * Math.sin(S * 150) + 0.004 * rough(x * 9, y * 9, z * 9, 2);
      const zig = Math.abs((T * 18 - Math.floor(T * 18)) * 2 - 1);
      for (const [at, w] of [[0.13, 0.012], [0.2, 0.012]]) h += 0.011 * clamp(1 - Math.abs(S - at) / w) ** 0.5;
      if (S > 0.135 && S < 0.195) h -= 0.011 * clamp(1.2 - Math.abs(S - 0.143 - zig * 0.044) / 0.007);
      if (S < 0.05 && S > -0.12) { const e = cells(Math.cos(T * TAU) * 1.3 + 4, S * 1.6, Math.sin(T * TAU) * 1.3); h -= 0.012 * clamp(1 - e / 0.022) * clamp((0.05 - S) * 20); }
      return h;
    }
    case 'octopus': { const e = cells(x * 13, y * 13, z * 13), big = cells(x * 5, y * 5, z * 5); return 0.007 * clamp(e * 2) + 0.012 * clamp(noise(x * 6, y * 6, z * 6) * 2.2 - 0.7) - 0.004 + 0.004 * clamp(big * 2); }
    case 'slug': { const e = cells(x * 15 + y * 3, y * 15, z * 15); return 0.012 * ease(clamp(e * 2.2)) - 0.006; }
    case 'shell': { const a = Math.atan2(y - 0.86, x), r = Math.hypot(y - 0.86, x); return 0.004 * Math.sin(a * 60 + r * 30) + 0.003 * noise(x * 20, y * 20, z * 20); }
    case 'boa': { const m = scale(S, T, R, 0.075); return 0.008 * (1 - m ** 5) - 0.004; }
    case 'giraffe': { return 0.0035 * noise(x * 55, y * 16, z * 55) + (cells(x * 4.1, y * 4.1, z * 4.1) > 0.13 ? 0.004 : 0); }
    case 'whale': { const low = clamp((0.27 - Math.abs(T)) * 9), a = Math.cos(T * TAU * 34); return low * 0.016 * (Math.sqrt(Math.abs(a)) - 0.6) + 0.0025 * noise(x * 9, y * 9, z * 9) + (cells(x * 5.5, y * 5.5, z * 5.5), N1 < 0.15 && hash(Math.round(ID * 1e6)) > 0.45 ? 0.012 * (1 - (N1 / 0.15) ** 2) * (N1 < 0.05 ? 0.4 : 1) : 0); }
    case 'spider': return 0.006 * noise(x * 50, y * 50, z * 50) + 0.004 * noise(x * 24, y * 24, z * 24);
    case 'feathers': { const u = x * 13, v = y * 11, w = z * 13, row = Math.floor(v), a = Math.atan2(w, u + 0.001) * 6 + (row & 1) * 0.5, m = Math.abs(a - Math.round(a)), t = v - row; return 0.013 * (1 - t) * (1 - (2 * m) ** 3) - 0.004 + 0.002 * Math.sin(a * 60); }
    case 'fish': { const w = 0.085, n = Math.max(5, Math.round((TAU * R) / w)), row = Math.floor(S / (w * 0.6)); let h = 0; for (const o of [0, 1]) { const k = row - o, u = T * n + (k & 1) * 0.5, a = (u - Math.round(u)) * w, b = S - k * w * 0.6 - w * 0.25, r = Math.hypot(a, b) / (w * 0.6); if (r < 1) h = Math.max(h, 0.013 * (1 - r ** 4) * (0.55 + 0.45 * clamp(b / w + 0.5))); } return h - 0.005; }
    case 'wood': { const a = T * TAU; return -0.004 + 0.005 * Math.sin((Math.cos(a) * 2 + Math.sin(a) * 1.4 + 0.5 * noise(Math.cos(a) * 2, S * 2, Math.sin(a) * 2)) * 9) + 0.003 * noise(Math.cos(a) * 14, S * 5, Math.sin(a) * 14); }
    // The skin of an elephant: a net of fine cracks in larger folds, deeper where it bends
    case 'hide': return 0.0028 * clamp(cells(x * 25, y * 25, z * 25) * 3) + 0.0085 * creases(x, y, z) - 0.0105;
    case 'legskin': { const a = T * TAU, X = Math.cos(a) * R, Z = Math.sin(a) * R, k = S / 0.75, bend = Math.exp(-(((k - 0.72) / 0.2) ** 2)) + 0.8 * Math.exp(-(((k - 0.24) / 0.1) ** 2)), w = S * 17 + 1.1 * noise(X * 5, S * 4, Z * 5), t = Math.abs(w - Math.round(w)) * 2; return 0.0028 * clamp(cells(X * 25, S * 25, Z * 25) * 3) + 0.013 * bend * (clamp((1 - t) * 2.6) - 1) + 0.006 * creases(X, S, Z) - 0.0085; }
    case 'trunkskin': return (0.0135 * (folds(S, T, R) - 1) + 0.002 * clamp(cells(Math.cos(T * TAU) * R * 28, S * 28, Math.sin(T * TAU) * R * 28) * 3)) * clamp(R / 0.1, 0.5, 1.2);
    case 'earskin': return 0.0095 * veins(S, T) + 0.0016 * clamp(cells(x * 25, y * 25, z * 25) * 3) + 0.006 * noise(x * 6, y * 6, z * 6) - 0.003;
    case 'needles': { const a = T * 16, m = Math.abs(a - Math.round(a)) * 2; return 0.03 * (1 - m) ** 0.8 - 0.012; }
    case 'pineapple': { const m = scale(S, T, R, 0.15); return 0.03 * (1 - m ** 2) - 0.012 + (m < 0.16 ? 0.012 : 0); }
    case 'pumpkin': { const a = T * 13, m = Math.abs(a - Math.round(a)) * 2; return 0.05 * Math.sqrt(Math.max(0, 1 - m * m * 0.98)) - 0.03; }
    case 'corn': { const n = Math.max(6, Math.round((TAU * R) / 0.075)), u = T * n, v = S / 0.062 + (Math.round(u) & 1) * 0.5, a = (u - Math.round(u)) * 2, b = (v - Math.round(v)) * 2; return 0.024 * Math.sqrt(Math.max(0, 1 - a * a * 0.9)) * Math.sqrt(Math.max(0, 1 - b * b * 0.9)) - 0.012; }
    case 'carrot': { const r = Math.sin(S * 34 + 3 * noise(Math.cos(T * TAU) * 2, S * 3, Math.sin(T * TAU) * 2)); return r > 0.72 ? -0.011 * (r - 0.72) * 3.5 : 0.002 * noise(x * 20, y * 20, z * 20); }
    case 'gills': { const a = T * 46; return 0.018 * (Math.abs(a - Math.round(a)) * 2) - 0.009; }
    case 'stem': { const a = T * TAU; return 0.004 * noise(Math.cos(a) * 9, S * 3, Math.sin(a) * 9); }
    case 'panels': { const v = S / 0.13, n = Math.max(6, Math.round((TAU * R) / 0.2)), u = T * n + (Math.floor(v) & 1) * 0.5, e = Math.min(Math.min(v - Math.floor(v), Math.ceil(v) - v) * 0.13, (Math.min(u - Math.floor(u), Math.ceil(u) - u) * TAU * R) / n), rv = Math.hypot(((u * 5) % 1) - 0.5, 0) < 0.22 && Math.abs(e - 0.018) < 0.006; return e < 0.005 ? -0.007 : rv ? 0.006 : 0; }
    default: { const m = STUFF[kind]?.at; return typeof m === 'function' ? m(x, y, z, [Math.cos(T * TAU) * 0.6, 0.4, 0.7])[4] : 0; }
  }
}

const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
/** Plain materials: colour, and how metallic it shines. */
const HAIRY = new Set(['hair', 'manehair', 'manedark', 'camelhair', 'spiderhair', 'bristle', 'silk', 'wool', 'velvet', 'rug', 'skinlike', 'soil', 'moss', 'thatch', 'stone', 'cliff', 'sand']); // these get a fine grain; everything else is smooth
export const TONES = Object.fromEntries(Object.entries({
  brick: '#8d5140', mortar: '#a59c8e', snake: '#77713f', bark: '#5a4a3b', rope: '#a8905f', jar: '#a06a4c', clay: '#8d5140', wood: '#8a6238', steel: '#aeb4ba', brass: '#c39a45', palm: '#c9b06a', cane: '#8d6a3a', leaf: '#62793f', dark: '#17120e', red: '#8f3029',
  bone: '#e9dfc9', moss: '#5f7432', stone: '#8d8a82', snow: '#f2f4f6', ivory: '#eadfca', glass: '#9cc4cc', gold: '#d7a545', ink: '#1d1b22', mushroom: '#b0714a', cream: '#efe3cd', spark: '#ffffff', bristle: '#2a221d', hoof: '#3a322a', manehair: '#7a4520', manedark: '#33201a', camelhair: '#7f5530', foam: '#eaf3f2', pebble: '#8e8a80', waterweed: '#4c7a3a', fishfin: '#ff9a2e', seafin: '#f0cf7a', seahorn: '#b46a24', coral: '#e2574c', claytooth: '#f3e2c4', sand: '#d8bd8a', jellystring: '#e8b4dc', merfin: '#2aa79a', pearl: '#f4efe6', shellpink: '#e79aa6', soil: '#4a3626', grass: '#5f8f3a', terracotta: '#b5653c', sunyellow: '#ffc31f', sungold: '#e8940f', seedbrown: '#4b2c17', stemgreen: '#55853a', leafgreen: '#3f7f3a', flowerpink: '#f283b1', flowerdeep: '#d43a7d', oakleaf: '#4f7f34', oaklight: '#7ba447', oakdark: '#365f2a', pineleaf: '#5f9450', pinedark: '#3d6f41', husk: '#a9c36a', huskdark: '#7fa04a', silk: '#c98f4e', rosered: '#c5172e', rosedeep: '#8f0f26', rosethorn: '#8d4a3a', white: '#f5f1e8', gillwhite: '#f3ead6', dryleaf: '#a5682f', roofblue: '#3d5a86', roofred: '#b8322a', rooftile: '#3f4d4a', stonelight: '#d8cfba', oakwood: '#6d4423', iron: '#5b4a3e', cliff: '#6f6a62', thatch: '#a9803f', lacquer: '#a3241c', domegreen: '#2f8f57', domeyellow: '#f0b429', domeblue: '#2a62b0', locogreen: '#1f5a3c', locored: '#b3261e', steelgrey: '#aeb4b8', flameorange: '#ff7a1a', scuterim: '#6b4c26', skinlike: '#8a7f73', birdleg: '#8a7456', peafern: '#5a9a3c', peabronze: '#a5702a', peaturq: '#19a9b5', peaink: '#14205e', peabar: '#b59a72', owlbrown: '#7a5535', owlbar: '#c2a076', swanwing: '#f3f0e9', lake: '#2f7f92', flampink: '#ec7f86', flampale: '#f7b3ae', flamleg: '#e06a72', eaglebrown: '#5c3d24', eagledark: '#35241a', eaglegold: '#a3743a', cockgold: '#dd9a32', cockred: '#a23a1a', cockgreen: '#0f5a44', cockblue: '#173f63', cockblack: '#16211f', comb: '#c8201c', beakyellow: '#d9a02c', penguinfoot: '#4a3a34', beegold: '#e8ae22', beewing: '#c9d3d6', spine: '#d8c7a4', spinedark: '#4b392a', spinetip: '#efe6d2', spiderhair: '#5a3a26', boalid: '#6d5230', skin: '#8b8178', octoskin: '#b86a42', snailskin: '#9a8b6d', shelldark: '#7a4a26', whaleskin: '#3a5366', peagreen: '#2f8f5a', peastem: '#8f8a4a', peablue: '#1c5fae', merskin: '#9fb7b0', giraffe: '#b98247', spider: '#4a3022', ebony: '#16130f', sail: '#efe6d2', wave: '#2c6f86', glow: '#ffd27a', copper: '#b8703f', rug: '#8a3540', velvet: '#7a1f3a', wool: '#d0a13c', denim2: '#33496e', flesh: '#d9a07c', hair: '#4a2c1a', leafbook: '#3e6b52', glassy: '#7fa8b8', pink: '#d08a83', earth: '#3c332d', grey1: '#8a857e', grey2: '#75706b', grey3: '#9d968c', grey4: '#646364', grey5: '#a08778',
  drakehorn: '#d9c6a0', drakeeye: '#ffb01e', tadpole: '#2a2426', dewdrop: '#e4f8fb', frogeye: '#ffc62a', frogjeanspad: '#16245a', frogglasspad: '#e4f0a0', frogazurepad: '#0a1028', frogbeepad: '#ffc81a', mothatlasa: '#c4602e', mothatlasb: '#f4dcae', mothatlasc: '#e8b07a', mothatlasd: '#5a2414', mothlunaa: '#c8ecb4', mothlunab: '#f8fce4', mothlunac: '#ffffff', mothlunad: '#8a3f74', mothnighta: '#6a4cb4', mothnightb: '#c8b4f0', mothnightc: '#a890e0', mothnightd: '#1c1238', mothrubya: '#c02a48', mothrubyb: '#ffd2c0', mothrubyc: '#f08a80', mothrubyd: '#3a0a18', barkbrown: '#6a4a30', avocado: '#2f4a1e', avoflesh: '#dfe08a', cactusgreen: '#4a8a4a', slothcinnamona: '#a85a2a', slothcinnamonb: '#cf8a4e', slothasha: '#7a7674', slothashb: '#aaa49e', slothcocoaa: '#52321f', slothcocoab: '#7c5236', slothgreena: '#6a6e36', slothgreenb: '#96a04c', glyproseknob: '#d8a888', glypslateknob: '#c8a24e', glypmossknob: '#a8a85a', glypskyknob: '#a8cfe2', dimopuffinleg: '#3a3e48', dimobrickleg: '#b05a38', dimooliveleg: '#76803c', dimoduskleg: '#5c52a0', talonyellow: '#e8a82a', runeblue: '#5ad0ff', runegreen: '#7aff8a', runefire: '#ff7a1f', griffgolda: '#d89a48', griffgoldb: '#f6dc9a', griffgoldc: '#6a3a14', griffgoldd: '#fff0c4', griffgoldfur: '#c98a3c', griffwhitea: '#ececec', griffwhiteb: '#ffffff', griffwhitec: '#a8b0ba', griffwhited: '#d4e0ec', griffwhitefur: '#e0e0e0', griffdarka: '#6a4030', griffdarkb: '#b87848', griffdarkc: '#1c1412', griffdarkd: '#d88a4a', griffdarkfur: '#4c3026', griffroyala: '#3a62b8', griffroyalb: '#8ab0ec', griffroyalc: '#14225a', griffroyald: '#f0cc62', griffroyalfur: '#2c50a0', irongreen: '#1c3a30', sunbright: '#ffc23a', sunsoft: '#f8b030', saturnring: '#e8cf9a', fossil: '#6a4222', archyblackbluea: '#1c2a48', archyblackblueb: '#4a86c8', archyblackbluec: '#10141f', archyblackblued: '#2a3c66', archyrusta: '#a85428', archyrustb: '#f0d8ac', archyrustc: '#6a2c14', archyrustd: '#cc8a4a', archygreena: '#2f7a44', archygreenb: '#e0c84a', archygreenc: '#17442a', archygreend: '#5aa050', archypinka: '#d8808c', archypinkb: '#ffe4d0', archypinkc: '#a84a62', archypinkd: '#f4a8a4', styrasandb: '#8a5426', styraslateb: '#3a4650', styramossb: '#4a5620', styraplumb: '#4c2852', diploduskb: '#34496a', diploleafb: '#3c5a22', diploclayb: '#7a3a20', diplopearlb: '#6c6c74', mossy2: '#7a7a2a', trumpetred: '#e83a2a', leafykelpa: '#a8b03a', leafykelpb: '#7a6a2a', leafykelpc: '#d8d06a', leafykelpax: '#a8b03a', leafykelpbx: '#7a6a2a', leafykelpcx: '#d8d06a', leafykelpay: '#a8b03a', leafykelpby: '#7a6a2a', leafykelpcy: '#d8d06a', leafykelpring: '#e8c84a', leafyautumna: '#e08a2a', leafyautumnb: '#7a2f14', leafyautumnc: '#f0c04a', leafyautumnax: '#e08a2a', leafyautumnbx: '#7a2f14', leafyautumncx: '#f0c04a', leafyautumnay: '#e08a2a', leafyautumnby: '#7a2f14', leafyautumncy: '#f0c04a', leafyautumnring: '#ffd88a', leafyrosea: '#f08ab4', leafyroseb: '#9a2a6a', leafyrosec: '#ffc4d8', leafyroseax: '#f08ab4', leafyrosebx: '#9a2a6a', leafyrosecx: '#ffc4d8', leafyroseay: '#f08ab4', leafyroseby: '#9a2a6a', leafyrosecy: '#ffc4d8', leafyrosering: '#ffb0f0', leafybluea: '#4ac4d0', leafyblueb: '#1a5a8a', leafybluec: '#a4f0e4', leafyblueax: '#4ac4d0', leafybluebx: '#1a5a8a', leafybluecx: '#a4f0e4', leafyblueay: '#4ac4d0', leafyblueby: '#1a5a8a', leafybluecy: '#a4f0e4', leafybluering: '#6a8aff', lionfreda: '#c0301e', lionfredb: '#fbeee0', lionfblacka: '#1c1c22', lionfblackb: '#f4f0e8', lionforangea: '#f0801f', lionforangeb: '#fff2d8', lionfvioleta: '#7a30a4', lionfvioletb: '#f4e0fa', hummemeralda: '#1fa868', hummemeraldb: '#e0143a', hummemeraldc: '#1f7a5a', hummemeraldd: '#4fc4a4', hummvioleta: '#6a44d8', hummvioletb: '#2ae0d0', hummvioletc: '#2a1a6a', hummvioletd: '#7a8af0', hummfirea: '#f0702a', hummfireb: '#ffd01f', hummfirec: '#b83a14', hummfired: '#f0903a', hummicea: '#4ab0f0', hummiceb: '#f04a9a', hummicec: '#1a4a80', hummiced: '#6ac0e8', canvas: '#efe2c2', inkcloth: '#1c1c22', bonewhite: '#f6f0e2', smokepale: '#d8d8da', copperpipe: '#c4703a', gemred: '#e01838', gemgreen: '#12b070', gemblue: '#1f6af0', gemviolet: '#9a3ae0', rhamstorma: '#47678e', rhamsanda: '#bf9256', rhamgreena: '#38805f', rhampluma: '#7e4a86', archolivekeel: '#b89242', archoliveyoung: '#c8c47a', archslatekeel: '#8298a6', archslateyoung: '#b4c2cc', archrustkeel: '#cc7c40', archrustyoung: '#e0a878', archjadekeel: '#a6c060', archjadeyoung: '#9ad4b4', millirustleg: '#e09a4a', millirustspine: '#f0b45a', millimossleg: '#a8b450', millimossspine: '#d8dc8a', milliwineleg: '#d8788a', milliwinespine: '#f4a0a8', milliinkleg: '#6a90d0', milliinkspine: '#a4c0f0', firgreen: '#1f5a2e', fir2: '#3f8040', starglow: '#ffd84a', coal: '#15151a', carrot: '#ee7a1c', birdgrey: '#8f8a86', waferpale: '#edc98a', gingerskin: '#b06a2c', clothred: '#c4122a', eyering: '#ffb01e', yiembera: '#c4602a', yiemberb: '#5a2410', yiemberc: '#ffd08a', yiemberbone: '#e8b87a', yiemberrod: '#7a2f12', yimotha: '#9a8c80', yimothb: '#4a423c', yimothc: '#efe6d6', yimothbone: '#cdbfae', yimothrod: '#5a5048', yiberrya: '#a83a70', yiberryb: '#4a1438', yiberryc: '#ffc4da', yiberrybone: '#e8a0c0', yiberryrod: '#5a1a44', yiforesta: '#6f8a3e', yiforestb: '#2c4220', yiforestc: '#dce48a', yiforestbone: '#b8c486', yiforestrod: '#33481f', opacoralrim: '#ffd23a', opacoralrima: '#ffd23a', opacoralrimb: '#ffd23a', opacoralgill: '#c2452f', opacoralstalk: '#f28a68', opacoralclaw: '#d8402a', opasearim: '#b8ffd8', opasearima: '#b8ffd8', opasearimb: '#b8ffd8', opaseagill: '#0f6a62', opaseastalk: '#45b8a4', opaseaclaw: '#ff8a4a', opavioletrim: '#ffb0f0', opavioletrima: '#ffb0f0', opavioletrimb: '#ffb0f0', opavioletgill: '#4a2a90', opavioletstalk: '#a078e0', opavioletclaw: '#ffb03a', opaamberrim: '#fff0a0', opaamberrima: '#fff0a0', opaamberrimb: '#fff0a0', opaambergill: '#a85a10', opaamberstalk: '#eaaa44', opaamberclaw: '#c43a1a', carnobulla: '#a43a2a', carnobullb: '#5a1610', carnonighta: '#454a60', carnonightb: '#f0c83a', carnoolivea: '#7c823c', carnooliveb: '#383c18', carnobonea: '#cfba9a', carnoboneb: '#8a7258', delft: '#1f4aa0', jadepale: '#cfe6d2', bamboo: '#c89a4a', silver: '#c4cbd2', teabrown: '#8a4a1a', keywhite: '#fbf8f0', paper: '#fbf6e6', rugred: '#7a1a24', lacquerebonyedge: '#16161a', lacquerivoryedge: '#e8d9b0', lacquerwalnutedge: '#5a3216', lacquercherryedge: '#6a0e14', traptooth: '#dcec9a', trapvein: '#f4a0a0', trapleaf: '#7fb03a', claydish: '#b8623a', slugflameedge: '#ffb03a', slugflamefinger: '#a05ae0', slugflameband: '#e0286a', slugflametip: '#ffae2a', slugflametipa: '#ffae2a', slugflametipb: '#ffae2a', slugoceanedge: '#d8f8ff', slugoceanfinger: '#3f8ae0', slugoceanband: '#12307a', slugoceantip: '#6af0ff', slugoceantipa: '#6af0ff', slugoceantipb: '#6af0ff', sluglemonedge: '#ffe23a', sluglemonfinger: '#ffe04a', sluglemonband: '#1a1a20', sluglemontip: '#fff8c8', sluglemontipa: '#fff8c8', sluglemontipb: '#fff8c8', slugcandyedge: '#fff2f8', slugcandyfinger: '#ff9cc4', slugcandyband: '#f04a8a', slugcandytip: '#ffe04a', slugcandytipa: '#ffe04a', slugcandytipb: '#ffe04a', frilfirea: '#b87040', frilfireb: '#5a2a18', frilfirerib: '#e8b060', frildeserta: '#c09a66', frildesertb: '#6a4c30', frildesertrib: '#f0d8a4', friljadea: '#5a9a64', friljadeb: '#1c4a34', friljaderib: '#b8e0a0', frilnighta: '#5262a0', frilnightb: '#1a2248', frilnightrib: '#a0b0f4', stonegrey: '#8f8a84', megaemeraldb: '#d8f08a', megaemeraldvein: '#0a3a26', megaemeraldleg: '#123a24', megacopperb: '#ffd98a', megacoppervein: '#4a1a0a', megacopperleg: '#3a160a', megaazureb: '#9af2f2', megaazurevein: '#0c2a5a', megaazureleg: '#0e2448', megarubyb: '#ffb48a', megarubyvein: '#4a0c18', megarubyleg: '#3a0a14', pachymossskin: '#76894a', pachymossspike: '#d9a25a', pachybrickskin: '#a4553f', pachybrickspike: '#5fa0a4', pachylilacskin: '#8a83a0', pachylilacspike: '#d06a88', pachygoldskin: '#c4923e', pachygoldspike: '#8a3a28', ovibarna: '#c47038', ovibarnb: '#f4e2bc', ovibarnc: '#7a3218', ovibarnd: '#e8b878', oviteala: '#2a9298', ovitealb: '#dcf2de', ovitealc: '#0f4a58', oviteald: '#5fc4b0', ovimagpiea: '#20242e', ovimagpieb: '#fbf9f4', ovimagpiec: '#12141c', ovimagpied: '#2a5a84', ovisunseta: '#f0703a', ovisunsetb: '#ffe29a', ovisunsetc: '#b02c4a', ovisunsetd: '#ffa03a', dunkironedge: '#98a6b0', dunkbronzeedge: '#e0b468', dunkboneedge: '#7a6446', dunkabyssedge: '#7fb0e0', tupasunsetbone: '#f4d8a8', tupamacawbone: '#2a2a34', tupalagoonbone: '#f2ead0', tupaorchidbone: '#f4d4ec', amargaterraspine: '#6a2a16', amargatealspine: '#1a4a48', amargaplumspine: '#46244c', amargasandspine: '#7a5c34', lampred: '#ff3a2a', lampyellow: '#ffd23a', lampgreen: '#5fe04a', lampblue: '#4ab4ff', eggwhite: '#fbf6ea', yolk: '#f59a1c', chashu: '#a8603a', chashufat: '#e8c0a0', nori: '#16251c', white2: '#fdfaf5', cherryred: '#c4122a', elegrey: '#a7a4a2', elegrey2: '#7f7c7c', saucechoc: '#3a1a0e', saucecara: '#c4701a', saucerasp: '#b8143c', meltstraw: '#f49aaa', meltvani: '#faeac0', meltpist: '#bcd488', meltchoc: '#6a3a28', meltblue: '#a49be0', crack: '#6a4a30', babyeye: '#2a1a12', babylimeskin: '#8fc83a', babylimespike: '#ff8a4a', babyskyskin: '#5fb4e6', babyskyspike: '#ffd24a', babycoralskin: '#f28a6a', babycoralspike: '#5fb8c8', babyvioletskin: '#a57ae0', babyvioletspike: '#8fe06a', dimetclayspine: '#7a3422', dimetolivespine: '#565e2c', dimetbluespine: '#34507a', dimetcreamspine: '#a07c54', woolbrowna: '#4a2c18', woolbrownb: '#7a5230', woolgingera: '#a85424', woolgingerb: '#dc8f4e', woolgreya: '#6a6560', woolgreyb: '#a09a92', woolwhitea: '#ded8ca', woolwhiteb: '#fbf6ea', glacierbluetip: '#d8f2fc', glaciergreentip: '#d2f8ee', glaciercleartip: '#f2fafd', boltblue: '#7fd4ff', boltgold: '#ffd23a', wetstone: '#4a525e', raindrop: '#8fc4ea', ringone: '#c9a56a', ringtwo: '#f0dcae', ringthree: '#a8845a', cometglow: '#8fe4ff', cometice: '#eafcff', shutterblue: '#2f6fa8', brickred: '#9a4632', smokeline: '#c9cdd2', leaflitter: '#b5702a', coralpink: '#f08aa8', coralgold: '#f2b84a', rusty: '#7a4626', starfish: '#f0702a', ivory2: '#1f1a18', carvedwalnutleaf: '#8f5a30', carvedwalnutroof: '#4a2a16', carvedlimeleaf: '#e8cc98', carvedlimeroof: '#b08a55', carvedpaintedleaf: '#4f8f3a', carvedpaintedroof: '#a8322a', carvedblackleaf: '#4a3426', carvedblackroof: '#1c1410', raptbone: '#e9dcc0', seafoam: '#dff2f2', theripandaa: '#f2ede2', theripandab: '#ffffff', theripandac: '#1d1b1e', therimossa: '#66763a', therimossb: '#9db05c', therimossc: '#33421e', therirusta: '#b45a2e', therirustb: '#e89c58', therirustc: '#5a2614', therililaca: '#ae94d0', therililacb: '#e2d2f4', therililacc: '#5a3a8a', eggshell: '#efe6d0', mistwhite: '#eef3f5', rapthawka: '#5a3820', rapthawkb: '#8a5a34', rapthawkc: '#e8d2a8', raptjaya: '#1f3a78', raptjayb: '#2f8fd0', raptjayc: '#f0f4f2', rapttigera: '#d8772a', rapttigerb: '#2a1a14', rapttigerc: '#f6dca8', raptsnowa: '#e8ecf0', raptsnowb: '#aeb8c4', raptsnowc: '#ffffff', paramintfrill: '#d0508a', paraochrefrill: '#c8402a', paralagoonfrill: '#f0a03a', paraberryfrill: '#5a3aa8', rexdown: '#e8d2a2', rexumberdown: '#8a4a24', rexjungledown: '#6f8a2f', rexashdown: '#a8322a', rexsanddown: '#d98a3a', azurebird: '#2f8fd8', ginkgogold: '#f2c22a', fishsilver: '#c9d6dc', spinotealspine: '#2a5a4e', spinoredspine: '#7a2a1c', spinovioletspine: '#4f3a78', spinogoldspine: '#6e5420', microravena: '#1b2f63', microravenb: '#101a3a', microravenc: '#2f5fa8', microravend: '#56b8cf', microemeralda: '#0f5a3c', microemeraldb: '#083022', microemeraldc: '#1f8f5a', microemeraldd: '#9ae86a', microcoppera: '#8a3a18', microcopperb: '#3a140a', microcopperc: '#c4622a', microcopperd: '#ffc070', microvioleta: '#4a2286', microvioletb: '#20103c', microvioletc: '#7a3fc0', microvioletd: '#f08ad0', mint: '#8fd6bd', rosepale: '#f8ccd3', nightblue: '#1c2560', silverpale: '#c9d3ee', candypink: '#f48fbe', candyblue: '#74c8ee', chromium: '#dfe6ea', ponybrown: '#8a5030', ponygrey: '#a7a9ae', ponyblack: '#2a2628', orchidpale: '#fdeef2', orchidpink: '#f2a3c4', orchiddeep: '#c42e78', violetpale: '#efe6ff', violetmid: '#b48af0', violetdeep: '#5a2ab0', bulb1: '#ffd98a', bulb2: '#ffd98a', bulb3: '#ffd98a', bulb4: '#ffd98a', hornbone: '#e6d6b0', tricemossknob: '#b9a76a', triceblueknob: '#9db3c2', tricesandknob: '#e6c98f', triceredknob: '#d98a4a', glowteal: '#4ff0f0', glowamber: '#ffbe4a', glowviolet: '#d08aff', glowlime: '#c4ff4a', deepspine: '#5a4a50', deepskin: '#2c2430', bubble: '#d6eef6', eyegold: '#f2b632', axorosestalk: '#f08a8f', axorosegill: '#d9334f', axowildstalk: '#5a5636', axowildgill: '#8a3a4a', axogoldstalk: '#f0c25a', axogoldgill: '#ee6a4a', axobluestalk: '#7fa0dc', axobluegill: '#e0709a', axoglowstalk: '#7fd84a', axoglowgill: '#f2ff6a', icepale: '#dff6ff', iceblue: '#6fc8ff', poison: '#7fd12a', poisonlight: '#d8ff6a', hornglow: '#fff0c4', hoofgold: '#d9a944', maneone: '#ff5f8a', manetwo: '#ff9a3c', manethree: '#ffd94a', manefour: '#5fd08a', manefive: '#4fa8ff', manesix: '#a86bff', manemint: '#a8f0d8', manesilver: '#d8dde6', manegrey: '#aeb7c6', eyeblue: '#3f8fd8', eyeviolet: '#b07aff', krakencup: '#f0cdbf', sailred: '#b3261e', oakdeck: '#a5763f', drakeswampfin: '#c9d94a', drakevioletfin: '#ff7ad0', drakecopperfin: '#ffb45a', drakegreenfin: '#b8e05a', drakeblackfin: '#ff6a2a', uniwhitew1: '#fbf9f6', uniwhitew2: '#f4eef2', uniwhitew3: '#ffffff', unirosew1: '#fbd3da', unirosew2: '#f3a9ba', unirosew3: '#ffe9e6', unigoldw1: '#f6e3b8', unigoldw2: '#dcb872', unigoldw3: '#fff3d6', uninightw1: '#3a3f94', uninightw2: '#1d2260', uninightw3: '#8f7fe0', lavared: '#ff5a08', lavablue: '#3f9cff', lavagold: '#ffb82e', phoenixfireeye: '#fff2a8', phoenixbluea: '#d6fbff', phoenixblueb: '#33c6f4', phoenixbluec: '#1d5fe0', phoenixblueeye: '#ffffff', phoenixvioleta: '#ffc4e0', phoenixvioletb: '#f0469a', phoenixvioletc: '#a22fe0', phoenixvioleteye: '#fff0c0', phoenixgreena: '#f0ff9a', phoenixgreenb: '#5fdc6a', phoenixgreenc: '#12a56c', phoenixgreeneye: '#ffffff', ember: '#ff4a0a', charcoal: '#1d1816', ash: '#6d6660', flamegold: '#ffc21c', flameorange: '#ff7a0c', flamered: '#ee2f06'
}).map(([k, v]) => [k, [...hex(v), { steel: 0.95, brass: 0.9, gold: 1, copper: 0.9, glass: 0.35, glassy: 0.5, peagreen: 0.45, peablue: 0.45, peafern: 0.4, peabronze: 0.6, peaturq: 0.55, peaink: 0.5, cockgreen: 0.5, cockblue: 0.5, cockblack: 0.4, lake: 0.35, beewing: 0.35, rooftile: 0.1, iron: 0.55, lacquer: 0.2, domegreen: 0.3, domeyellow: 0.3, domeblue: 0.3, locogreen: 0.35, locored: 0.3, steelgrey: 0.85, fishfin: 0.35, jellystring: 0.3, merfin: 0.5, pearl: 0.5, shellpink: 0.25, flamegold: 2.3, flameorange: 2.22, flamered: 2.16, drakeeye: 2.25, tadpole: 0.7, dewdrop: 0.9, frogeye: 0.7, runeblue: 2.4, runegreen: 2.35, runefire: 2.45, irongreen: 0.4, sunbright: 2.42, sunsoft: 2.16, leafykelpax: 2.14, leafykelpcx: 2.14, leafykelpay: 2.38, leafykelpcy: 2.38, leafyautumnax: 2.14, leafyautumncx: 2.14, leafyautumnay: 2.38, leafyautumncy: 2.38, leafyroseax: 2.14, leafyrosecx: 2.14, leafyroseay: 2.38, leafyrosecy: 2.38, leafyblueax: 2.14, leafybluecx: 2.14, leafyblueay: 2.38, leafybluecy: 2.38, hummemeralda: 0.6, hummemeraldb: 0.85, hummemeraldd: 0.5, hummvioleta: 0.6, hummvioletb: 0.85, hummvioletd: 0.5, hummfirea: 0.6, hummfireb: 0.85, hummfired: 0.5, hummicea: 0.6, hummiceb: 0.85, hummiced: 0.5, copperpipe: 0.85, gemred: 2.08, gemgreen: 2.08, gemblue: 2.08, gemviolet: 2.08, starglow: 2.32, coal: 0.5, opacoralrim: 0.4, opacoralrima: 2.16, opacoralrimb: 2.42, opacoralclaw: 0.5, opasearim: 0.4, opasearima: 2.16, opasearimb: 2.42, opaseaclaw: 0.5, opavioletrim: 0.4, opavioletrima: 2.16, opavioletrimb: 2.42, opavioletclaw: 0.5, opaamberrim: 0.4, opaamberrima: 2.16, opaamberrimb: 2.42, opaamberclaw: 0.5, delft: 0.6, silver: 1, teabrown: 0.7, keywhite: 0.6, lacquerebonyedge: 0.9, lacquerivoryedge: 0.6, lacquerwalnutedge: 0.6, lacquercherryedge: 0.8, slugflamefinger: 0.45, slugflametip: 0.4, slugflametipa: 2.16, slugflametipb: 2.42, slugoceanfinger: 0.45, slugoceantip: 0.4, slugoceantipa: 2.16, slugoceantipb: 2.42, sluglemonfinger: 0.45, sluglemontip: 0.4, sluglemontipa: 2.16, sluglemontipb: 2.42, slugcandyfinger: 0.45, slugcandytip: 0.4, slugcandytipa: 2.16, slugcandytipb: 2.42, megaemeraldb: 0.8, megacopperb: 0.8, megaazureb: 0.8, megarubyb: 0.8, dunkironedge: 0.7, dunkbronzeedge: 0.7, dunkabyssedge: 0.7, lampred: 2.3, lampyellow: 2.3, lampgreen: 2.25, lampblue: 2.3, mistwhite: 2.07, cherryred: 0.6, saucechoc: 0.6, saucecara: 0.6, saucerasp: 0.6, yolk: 0.4, babyeye: 0.35, glacierbluetip: 0.5, glaciergreentip: 0.5, glaciercleartip: 0.5, boltblue: 2.5, boltgold: 2.4, cometglow: 2.3, cometice: 2.2, raindrop: 0.4, fishsilver: 0.75, microravena: 0.5, microravenb: 0.5, microravenc: 0.5, microravend: 0.5, microemeralda: 0.5, microemeraldb: 0.5, microemeraldc: 0.5, microemeraldd: 0.5, microcoppera: 0.5, microcopperb: 0.5, microcopperc: 0.5, microcopperd: 0.5, microvioleta: 0.5, microvioletb: 0.5, microvioletc: 0.5, microvioletd: 0.5, chromium: 0.98, bulb1: 2.13, bulb2: 2.26, bulb3: 2.39, bulb4: 2.52, glowteal: 2.5, glowamber: 2.45, glowviolet: 2.45, glowlime: 2.4, bubble: 0.3, axoglowstalk: 2.15, axoglowgill: 2.3, icepale: 2.12, iceblue: 2.25, poison: 2.18, poisonlight: 2.25, hornglow: 2.2, hoofgold: 0.9, eyeviolet: 2.2, lavared: 2.2, lavablue: 2.25, lavagold: 2.2, phoenixfireeye: 2.3, phoenixbluea: 2.22, phoenixblueb: 2.22, phoenixbluec: 2.22, phoenixblueeye: 2.3, phoenixvioleta: 2.22, phoenixvioletb: 2.22, phoenixvioletc: 2.22, phoenixvioleteye: 2.3, phoenixgreena: 2.22, phoenixgreenb: 2.22, phoenixgreenc: 2.22, phoenixgreeneye: 2.3, ember: 2.45, charcoal: 0.02 }[k] ?? (HAIRY.has(k) ? 0 : 0.065)]]));
const blend = (a, b, t) => [0, 1, 2, 3].map((i) => a[i] + (b[i] - a[i]) * clamp(t)), dim = (a, k) => [a[0] * k, a[1] * k, a[2] * k, a[3]];

/** The colour of a material at a place. */
export function colour(kind, S, T, R, x, y, z) {
  const two = pair(kind);
  if (two) {
    const own = colour(two.own, S, T, R, x, y, z), coat = colour(two.coat, S, T, R, x, y, z), light = clamp((own[0] + own[1] + own[2]) / 0.62, 0.5, 1.12), k = left(two, S);
    return [0, 1, 2, 3].map((i) => own[i] + ((i < 3 ? coat[i] * light : coat[3]) - own[i]) * k);
  }
  if (PELTS[kind]) return PELTS[kind].c(S, T, R, x, y, z);
  const c = TONES[kind] ?? TONES.stone;
  if (!TONES[kind] && typeof STUFF[kind]?.at === 'function') { const m = STUFF[kind].at(x, y, z, [Math.cos(T * TAU) * 0.6, 0.4, 0.7]); return [m[0], m[1], m[2], m[3]]; }
  switch (kind) {
    case 'hide': case 'legskin': case 'trunkskin': case 'earskin': case 'lid': {
      // Grey over pink, dust on top, dark in the cracks
      const m = rough(x * 2.1, y * 2.1, z * 2.1, 4), e = clamp(cells(x * 25, y * 25, z * 25) * 3);
      let q = blend(hex('#6b665f').concat(0.02), hex('#8d8479').concat(0.02), 0.5 + 1.2 * m);
      if (kind === 'earskin') { q = blend(q, hex('#a78679').concat(0.02), clamp(0.1 + S * 0.5 + 0.8 * noise(x * 7, y * 7, z * 7) * clamp(S * 1.6 - 0.2))); return dim(q, (0.92 + 0.1 * e) * (1 - 0.2 * veins(S, T))); }
      if (kind === 'trunkskin') { q = blend(q, hex('#b08f82').concat(0.02), clamp((noise(x * 9, y * 9, z * 9) - 0.2) * 3) * 0.4 * clamp(1.2 - S)); return dim(q, (0.52 + 0.5 * folds(S, T, R)) * (0.94 + 0.08 * e)); }
      if (kind === 'lid') return dim(q, 0.72);
      return dim(blend(q, hex('#a98d6c').concat(0.02), clamp((y - 1.15) * 1.4 + 0.5 * noise(x * 3, y * 3, z * 3)) * 0.4), (0.84 + 0.18 * e) * (0.62 + 0.4 * creases(x, y, z)));
    }
    case 'tusk': return blend(hex('#ede0c4').concat(0.18), hex('#a98558').concat(0.1), clamp(0.25 + 0.6 * noise(x * 3, y * 9, z * 9)) * 0.5);
    case 'eyebrown': return dim(hex('#33190b').concat(0.35), 0.8 + 0.6 * Math.abs(noise(x * 90, y * 90, z * 90)));
    case 'nail': return dim(hex('#ab9d88').concat(0.05), 0.85 + 0.25 * noise(x * 40, y * 9, z * 40));
    case 'needles': return dim(blend(hex('#3f7a43').concat(0), hex('#8fbf78').concat(0), clamp((height('needles', S, T, R, x, y, z) + 0.012) / 0.03)), 1 + 0.2 * noise(x * 20, y * 20, z * 20));
    case 'pineapple': { const m = scale(S, T, R, 0.15); return dim(blend(hex('#6b4a1e').concat(0), hex('#e0a93a').concat(0), clamp(1.25 - m)), m < 0.16 ? 0.55 : 1); }
    case 'pumpkin': return dim(blend(hex('#b5500f').concat(0.05), hex('#f08a24').concat(0.05), clamp((height('pumpkin', S, T, R, x, y, z) + 0.03) / 0.05)), 1 + 0.15 * noise(x * 14, y * 14, z * 14));
    case 'corn': return dim(hex(hash(Math.round(T * 40), Math.round(S / 0.062)) > 0.88 ? '#f7e39a' : '#efb92c').concat(0.05), 0.5 + 0.55 * clamp((height('corn', S, T, R, x, y, z) + 0.012) / 0.024));
    case 'carrot': return dim(hex('#e8751f').concat(0), height('carrot', S, T, R, x, y, z) < -0.003 ? 0.7 : 1 + 0.12 * noise(x * 9, y * 9, z * 9));
    case 'agaric': { const e = cells(x * 4.6, y * 4.6, z * 4.6); return e !== undefined && N1 < 0.27 ? hex('#f6efe2').concat(0) : dim(hex('#c4231c').concat(0.12), 1 + 0.2 * noise(x * 5, y * 5, z * 5)); }
    case 'gills': case 'stem': return dim(hex('#efe5d0').concat(0), 0.72 + 0.35 * clamp((height('gills', S, T, R, x, y, z) + 0.009) / 0.018));
    case 'panels': return dim(hex('#b9bfc4').concat(0.85), height('panels', S, T, R, x, y, z) < 0 ? 0.45 : 1 + 0.12 * noise(x * 4, y * 4, z * 4));
    case 'brick': {
      const e = brick(S, T, R, 0.098), id = brickId, one = blend(dim(c, 0.62 + 0.7 * hash(id * 1e6)), id > 0.86 ? hex('#5a3a34').concat(0) : id < 0.1 ? hex('#ab8260').concat(0) : c, 0.45);
      return blend(TONES.mortar, dim(one, 1 + 0.35 * rough(x * 14, y * 14, z * 14)), ease(clamp((e - 0.004) / 0.008)));
    }
    case 'snake': {
      const m = scale(S, T, R, 0.062), side = 0.5 - Math.abs(T), belly = clamp((0.13 - Math.abs(T)) * 14), n = S / 0.34, q = Math.abs(n - Math.floor(n) - 0.5) * 2, dia = q + side * 4.6;
      const back = dia < 0.78 ? hex('#4a2f1c').concat(0) : dia < 1.02 ? hex('#d9c98d').concat(0) : blend(c, hex('#5a5a2c').concat(0), hash(scaleId * 1e6) * 0.6);
      return dim(blend(back, hex('#e4d8ae').concat(0), belly), 1.08 - 0.55 * m ** 6);
    }
    case 'bark': {
      const h = height('bark', S, T, R, x, y, z), lichen = clamp((rough(x * 3.2 + 9, y * 3.2, z * 3.2) - 0.1) * 6) * clamp((h + 0.012) * 90);
      return blend(blend(hex('#241a12').concat(0), dim(c, 1 + 0.4 * rough(x * 8, y * 4, z * 8)), (h + 0.032) / 0.034), blend(TONES.moss, hex('#a3ab88').concat(0), clamp(0.5 + rough(x * 9, y * 9, z * 9) * 2)), lichen * 0.8);
    }
    case 'rope': return dim(c, 0.35 + 0.75 * clamp((height('rope', S, T, R, x, y, z) + 0.018) / 0.026) + 0.12 * Math.sin((T * 3 - S * 9) * TAU * 7));
    case 'jar': {
      const zig = Math.abs((T * 18 - Math.floor(T * 18)) * 2 - 1), dark = (S > 0.118 && S < 0.143) || (S > 0.19 && S < 0.213) || (S > 0.135 && S < 0.195 && Math.abs(S - 0.143 - zig * 0.044) < 0.009);
      const base = dim(blend(c, hex('#7c4a31').concat(0), clamp(0.35 + rough(x * 2.4, y * 2.4, z * 2.4) * 1.4)), 0.95 + 0.25 * rough(x * 18, y * 18, z * 18));
      return dark ? dim(hex('#2c1a14').concat(0), 1) : base;
    }
    case 'octopus': case 'octoskin': { const k = clamp(0.5 + 1.3 * rough(x * 3, y * 3, z * 3)), e = cells(x * 5, y * 5, z * 5), ring = e > 0.3 && e < 0.42; return dim(blend(blend(hex('#8f3b26').concat(0), hex('#d98a5a').concat(0), k), hex('#f2d9b8').concat(0), ring ? 0.35 : 0), 1 + 0.3 * noise(x * 24, y * 24, z * 24)); }
    case 'slug': case 'snailskin': { const e = cells(x * 15 + y * 3, y * 15, z * 15); return dim(blend(hex('#6b5f4a').concat(0.12), hex('#b5a684').concat(0.12), clamp(e * 2.4)), 1 + 0.2 * noise(x * 8, y * 8, z * 8)); }
    case 'shell': { const a = Math.atan2(y - 0.86, x), r = Math.hypot(y - 0.86, x + 0.16), t = 0.5 + 0.5 * Math.sin(Math.log(r + 0.08) * 17 + a * 2.77); return dim(blend(hex('#d9b27c').concat(0.2), hex('#6d3a1c').concat(0.2), ease(clamp(t * 1.7 - 0.35))), 1 + 0.18 * Math.sin(a * 60 + r * 30)); }
    case 'boa': { const n = S / 0.42, q = Math.abs(n - Math.floor(n) - 0.5) * 2, side = 0.5 - Math.abs(T), m = scale(S, T, R, 0.075), d = q + side * 3.4; return dim(d < 0.85 ? hex('#3a2415').concat(0.1) : d < 1.02 ? hex('#e2cf9d').concat(0.1) : blend(hex('#8a6a3c').concat(0.1), hex('#b79a62').concat(0.1), clamp(1 - side * 2.4)), 1.05 - 0.35 * m ** 6); }
    case 'giraffe': { const e = cells(x * 4.1 + 0.15 * noise(x * 9, y * 9, z * 9), y * 4.1, z * 4.1); return dim(blend(hex('#ead2a0').concat(0), hex('#9c5a26').concat(0), ease(clamp((e - 0.1) / 0.05))), 1 + 0.16 * noise(x * 50, y * 14, z * 50)); }
    case 'whale': case 'whaleskin': { const low = clamp((0.8 - y + 0.12 * noise(x * 3, 2, z * 3)) * 6), b = (cells(x * 5.5, y * 5.5, z * 5.5), 1 - ease(clamp((N1 - 0.12) / 0.05))) * (hash(Math.round(ID * 1e6)) > 0.45 ? 0.75 : 0); return dim(blend(blend(hex('#2f4557').concat(0.25), hex('#c9d3d4').concat(0.25), low * 0.85), hex('#e6e2d4').concat(0), b * (1 - low)), 1 + 0.16 * rough(x * 5, y * 5, z * 5)); }
    case 'spider': return dim(blend(hex('#2b1c16').concat(0), hex('#7a4a2c').concat(0), clamp(0.5 + noise(x * 5, y * 5, z * 5) + 0.5 * Math.sin(x * 26))), 1 + 0.35 * noise(x * 40, y * 40, z * 40));
    case 'feathers': case 'peablue': { const k = clamp(0.5 + 0.5 * noise(x * 6, y * 6, z * 6)); return dim(blend(hex('#0d3f9e').concat(0.45), hex('#13a0a8').concat(0.45), k), 1 + 0.3 * noise(x * 30, y * 30, z * 30)); }
    case 'fish': { const k = 0.5 + 0.5 * Math.sin(S * 7 + 2 * noise(x * 3, y * 3, z * 3)), h = height('fish', S, T, R, x, y, z); return dim(blend(hex('#0f7f74').concat(0.55), hex('#6fd0a0').concat(0.55), k), 0.55 + 45 * (h + 0.005)); }
    case 'wood': { const a = T * TAU; return dim(c, 0.82 + 0.3 * Math.sin((Math.cos(a) * 2 + Math.sin(a) * 1.4 + 0.5 * noise(Math.cos(a) * 2, S * 2, Math.sin(a) * 2)) * 9)); }
    case 'steel': return dim(c, 0.85 + 0.35 * rough(x * 20, y * 6, z * 20));
    default: return dim(c, 1 + 0.22 * rough(x * 10, y * 10, z * 10));
  }
}
