// Surfaces from the real world: how high the relief is at a place, and what colour it has there.
// S runs along a limb (or up a wall), T around it from 0 to 1, R is its radius there. x, y, z are in the room.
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
export function height(kind, S, T, R, x, y, z) {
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
    case 'wood': { const a = T * TAU; return -0.004 + 0.005 * Math.sin((Math.cos(a) * 2 + Math.sin(a) * 1.4 + 0.5 * noise(Math.cos(a) * 2, S * 2, Math.sin(a) * 2)) * 9) + 0.003 * noise(Math.cos(a) * 14, S * 5, Math.sin(a) * 14); }
    default: return 0;
  }
}

const hex = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2);
/** Plain materials: colour, and how metallic it shines. */
export const TONES = Object.fromEntries(Object.entries({
  brick: '#8d5140', mortar: '#a59c8e', snake: '#77713f', bark: '#5a4a3b', rope: '#a8905f', jar: '#a06a4c', clay: '#8d5140', wood: '#8a6238', steel: '#aeb4ba', brass: '#c39a45', palm: '#c9b06a', cane: '#8d6a3a', leaf: '#62793f', dark: '#17120e', red: '#8f3029',
  bone: '#e9dfc9', moss: '#5f7432', stone: '#8d8a82', snow: '#f2f4f6', ivory: '#eadfca', glass: '#9cc4cc', gold: '#d7a545', ink: '#1d1b22', mushroom: '#b0714a', cream: '#efe3cd', skin: '#8b8178', ebony: '#16130f', sail: '#efe6d2', wave: '#2c6f86', glow: '#ffd27a', copper: '#b8703f', rug: '#8a3540', velvet: '#7a1f3a', wool: '#d0a13c', denim2: '#33496e', flesh: '#d9a07c', hair: '#4a2c1a', leafbook: '#3e6b52', glassy: '#7fa8b8', pink: '#d08a83', earth: '#3c332d', grey1: '#8a857e', grey2: '#75706b', grey3: '#9d968c', grey4: '#646364', grey5: '#a08778',
}).map(([k, v]) => [k, [...hex(v), { steel: 0.95, brass: 0.9, gold: 1, copper: 0.9, glass: 0.35, glassy: 0.5 }[k] ?? 0]]));
const blend = (a, b, t) => [0, 1, 2, 3].map((i) => a[i] + (b[i] - a[i]) * clamp(t)), dim = (a, k) => [a[0] * k, a[1] * k, a[2] * k, a[3]];

/** The colour of a material at a place. */
export function colour(kind, S, T, R, x, y, z) {
  const c = TONES[kind] ?? TONES.stone;
  switch (kind) {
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
    case 'wood': { const a = T * TAU; return dim(c, 0.82 + 0.3 * Math.sin((Math.cos(a) * 2 + Math.sin(a) * 1.4 + 0.5 * noise(Math.cos(a) * 2, S * 2, Math.sin(a) * 2)) * 9)); }
    case 'steel': return dim(c, 0.85 + 0.35 * rough(x * 20, y * 6, z * 20));
    default: return dim(c, 1 + 0.22 * rough(x * 10, y * 10, z * 10));
  }
}
