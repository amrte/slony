// Elephants from equations: surfaces of sines in space, limbs that are turning polygons, the figures of sound, and solids that fill space.
import { noise } from './relief.js';
import { ALL } from './extras.js';
import { lin, tinted } from './tint.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, L = Object.fromEntries(ALL.map((n, i) => [n, i])), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), fr = (v) => v - Math.floor(v), sin = Math.sin, cos = Math.cos;
const paints = (list) => list.map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, lin(v)])));
/** Slim limbs carry fewer lines, or they would be too fine to print. */
const calm = (n, l, least = 1) => (l.slim ??= l.rad ? [...l.rad].sort((a, b) => a - b)[l.rad.length >> 1] : 1) < 0.1 ? Math.max(least, Math.round(n * 0.6)) : n;
const EYE = [0.012, 0.012, 0.015, 1.5];

// ---- Surfaces that never end ----
/** The equations. Each is 0 on the surface, and the surface cuts space into two halves that never meet. */
export const SURFACES = {
  gyroid: ['Gyroid', (x, y, z) => sin(x) * cos(y) + sin(y) * cos(z) + sin(z) * cos(x)],
  primitive: ['Schwarz P', (x, y, z) => cos(x) + cos(y) + cos(z)],
  diamond: ['Diamond', (x, y, z) => sin(x) * sin(y) * sin(z) + sin(x) * cos(y) * cos(z) + cos(x) * sin(y) * cos(z) + cos(x) * cos(y) * sin(z)],
  neovius: ['Neovius', (x, y, z) => (3 * (cos(x) + cos(y) + cos(z)) + 4 * cos(x) * cos(y) * cos(z)) / 3],
  iwp: ['Wrapped cube', (x, y, z) => (2 * (cos(x) * cos(y) + cos(y) * cos(z) + cos(z) * cos(x)) - (cos(2 * x) + cos(2 * y) + cos(2 * z))) / 2],
  lidinoid: ['Lidinoid', (x, y, z) => sin(2 * x) * cos(y) * sin(z) + sin(2 * y) * cos(z) * sin(x) + sin(2 * z) * cos(x) * sin(y) - cos(2 * x) * cos(2 * y) - cos(2 * y) * cos(2 * z) - cos(2 * z) * cos(2 * x) + 0.3],
};
export const TWO = paints([{ one: '#e9e2d0', two: '#0f6a73', rim: '#d9a13b' }, { one: '#f4efe6', two: '#d1495b', rim: '#2b2d42' }, { one: '#ffd166', two: '#3a2a78', rim: '#f7f3e8' }, { one: '#1c1d22', two: '#c9a45c', rim: '#e8d9b0' }]);
export function minimal(P, at, { size = 0.5, seed = 0, inks, set = {}, draft }) {
  const C = tinted(TWO[seed % 4], inks), f = SURFACES[set.surface ?? 'gyroid'][1], cell = 0.17 + 0.2 * size, k = TAU / cell, thick = 0.017 + 0.03 * (set.wall ?? 0.35), foot = set.foot ?? 0.4, turn = (set.twist ?? 0) * 2.2, solid = (set.solid ?? 'sheet') === 'half', mode = set.skin ?? 'open', edge = 0.012 + 0.016 * (set.rim ?? 0.4);
  let lx = 1e9, ly = 0, lz = 0, lf = 0, lg = 1; const e = 0.02;
  /** How far the surface is: the equation divided by its own steepness. */
  const wave = (x, y, z) => { if (x === lx && y === ly && z === lz) return lf; lx = x; ly = y; lz = z; const a = turn * (y - P.mid[1]), c = cos(a), s = sin(a), u = k * ((x - P.mid[0]) * c - z * s), w = k * ((x - P.mid[0]) * s + z * c), v = k * y, o = f(u, v, w), gx = (f(u + e, v, w) - o) / e, gy = (f(u, v + e, w) - o) / e, gz = (f(u, v, w + e) - o) / e; lg = Math.max(0.55, Math.hypot(gx, gy, gz)); return (lf = o / lg / k); };
  const wall = (x, y, z, d, q) => { const thin = q.limb.sheet ? 1 : ramp(0.2, 0.07, q.R || 0.2); return thick * (1 + 0.9 * thin + 2 * foot * ramp(P.hi[1] * 0.6, 0, y)) + 0.5 * edge * ramp(-0.035, 0, d) + (q.limb.sheet ? 0.012 : 0); };
  /** In an ear the pattern goes straight through, so that its holes are clean. */
  const across = (q, x, y, z) => { if (!q.limb.sheet) return wave(x, y, z); const u = k * q.U, v = k * q.V, w = 0.7, F = SURFACES.gyroid[1], o = F(u, v, w), gu = (F(u + e, v, w) - o) / e, gv = (F(u, v + e, w) - o) / e; return o / Math.max(0.6, Math.hypot(gu, gv)) / k; };
  /** Folds of an ear can stand out so far that they look like the body: they still belong to the ear. */
  const isEar = (l) => Boolean(l.sheet), find = (x, y, z) => { const q = at(x, y, z), o = q.other; if (q.limb.sheet || !o?.sheet || at.between(x, y, z, isEar, 0.34) < 0) return q; const { c, R } = o, w = [x - c[0], y - c[1], z - c[2]]; return { limb: o, other: q.limb, seam: q.seam, R: 0.3, U: w[0] * R[0] + w[1] * R[1] + w[2] * R[2], V: w[0] * R[3] + w[1] * R[4] + w[2] * R[5] }; };
  /** Ears get a hem, or the pattern would leave loose ends at their rim. */
  const hem = (q, x, y, z) => { const { R } = q.limb, l = Math.hypot(q.U, q.V) || 1, a = (q.U / l) * 0.04, b = (q.V / l) * 0.04; return P.value(x + R[0] * a + R[3] * b, y + R[1] * a + R[4] * b, z + R[2] * a + R[5] * b) - 0.017; };
  const closed = (x, y, z) => mode === 'half' && z < 0 ? 1 : mode === 'saddle' ? ramp(0.03, -0.03, y - 0.52 * P.hi[1] - 0.07 * sin(x * 6)) : 0;
  return {
    pad: 0.01,
    value: (x, y, z) => {
      const d = P.value(x, y, z), eye = P.bead(x, y, z); if (d > 0.04) return Math.min(d, eye); const q = find(x, y, z); if (q.limb.tusk) return Math.min(d, eye); const g = across(q, x, y, z), t = wall(x, y, z, d, q); let v = Math.max(d, solid && !q.limb.sheet ? g - t * 0.25 : Math.abs(g) - t / 2);
      // Solid soles, a ring around each eye, and where it is wished a closed skin
      v = Math.min(v, Math.max(d, y - 0.045)); for (const o of P.eyes) v = Math.min(v, Math.max(d, Math.hypot(x - o.c[0], y - o.c[1], z - o.c[2]) - o.r * 1.9)); if (q.limb.sheet) v = Math.min(v, Math.max(d, -hem(q, x, y, z)));
      // Where an ear is grown on, the skin is whole
      if ((q.limb.sheet || q.other?.sheet) && q.seam < 0.2) v = Math.min(v, Math.max(d, -d - 0.045, q.seam * (q.limb.sheet ? 0.6 : 0.35) - 0.034)); const s = closed(x, y, z); if (s > 0) v = Math.min(v, Math.max(d, -d - 0.03, (0.5 - s) * 0.05)); return Math.min(v, eye);
    },
    tint: (x, y, z) => {
      if (P.bead(x, y, z) < 0.004) return EYE; const d = P.value(x, y, z), q = find(x, y, z), g = across(q, x, y, z); if (q.limb.tusk) return [0.86, 0.8, 0.66, 1.4]; if (q.limb.sheet) { if (Math.abs(g) < thick * 0.3 || -hem(q, x, y, z) < 0.004 || q.seam < 0.07) return [...C.rim, 1.36]; } else if (d > -0.0065 || (q.other?.sheet && q.seam < 0.09 && d > -0.03)) return [...C.rim, 1.36]; return [...(g > 0 ? C.one : C.two), 1.3];
    },
  };
}

// ---- Limbs that are turning polygons ----
export const FACETS = paints([{ one: '#d8432f', two: '#f3e7cf', edge: '#1f2a44' }, { one: '#2d5d7b', two: '#8fc1b5', edge: '#f5f0e1' }, { one: '#d8b04a', two: '#6b3f1d', edge: '#fff3cf' }, { one: '#3b3f46', two: '#a9b0b8', edge: '#e07a3f' }]);
export function prisms(P, at, { size = 0.5, seed = 0, inks, set = {} }) {
  const C = tinted(FACETS[seed % 4], inks), m = Math.round(set.corners ?? 7), twist = (set.twist ?? 0.45) * 5, deep = 0.12 + 0.75 * size, form = set.form ?? 'star', back = set.back === 'zigzag', line = 0.03 + 0.09 * (set.line ?? 0.3);
  /** The angle in the turning polygon, and the outline there: 1 at its corners. */
  const sides = (q) => (q.limb.sheet ? m : calm(m, q.limb, 3) * (q.limb.part === L.body ? 3 : q.limb.part === L.head ? 2 : 1));
  const place = (q) => { const S = q.V; let a = q.T * sides(q) + (back ? twist * Math.abs(fr(S * 0.8) - 0.5) * 1.25 : twist * S); if (q.limb.sheet) a = (Math.atan2(q.V, q.U + 0.35) / TAU) * m * 3.2 + (back ? 0.35 * Math.abs(fr(Math.hypot(q.U, q.V) * 5) - 0.5) * twist : twist * 0.55 * Math.hypot(q.U, q.V)); return a; };
  const line2 = (a, n) => { const w = fr(a) - 0.5, p = Math.PI / Math.max(3, n); return form === 'polygon' ? cos(p) / cos(w * 2 * p) : form === 'star' ? 1 - 0.36 * (0.5 - Math.abs(w)) * 2 : form === 'flutes' ? 1 - 0.3 * Math.sqrt(Math.max(0, 1 - 5.6 * w * w)) : 1 - 0.15 * (1 + cos(TAU * w)); };
  // Corners are always at the old skin: everything is taken away, nothing is added
  const depth = (q) => (q.limb.tusk ? 0 : q.limb.sheet ? 0.011 : form === 'polygon' ? Math.min(0.42, q.R || 0.1) * (sides(q) < 5 ? 0.45 : sides(q) < 7 ? 1 : sides(q) < 12 ? 1.7 : 3) : Math.min(0.2, ((q.R || 0.1) * 0.95 * 9) / Math.max(9, sides(q) * 0.8))) * deep;
  return {
    pad: 0.01,
    value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (d > 0.03) return Math.min(d, eye); const q = at(x, y, z), a = place(q), near = P.eyes.reduce((s, o) => Math.min(s, Math.hypot(x - o.c[0], y - o.c[1], z - o.c[2]) - o.r), 9); return Math.min(Math.max(d + depth(q) * (1 - line2(a, sides(q))) * ramp(0, 0.07, q.seam) * ramp(0.005, 0.06, near) * ramp(-0.2, -0.05, d) * 2, d), eye); },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return EYE; const q = at(x, y, z); if (q.limb.tusk) return [0.86, 0.8, 0.66, 1.4]; const a = place(q), w = Math.abs(fr(a) - 0.5) * 2; if (w > 1 - line) return [...C.edge, 1.36]; const odd = ((Math.floor(a) % 2) + 2) % 2; return [...(odd ? C.one : C.two), 1.3]; },
  };
}

// ---- The figures of sound ----
export const SOUND = paints([{ plate: '#16181d', sand: '#e9d7ac', high: '#3a4150' }, { plate: '#7a4a24', sand: '#fff1d6', high: '#a56b38' }, { plate: '#0d3b4a', sand: '#f6c667', high: '#1a6478' }, { plate: '#e8e4da', sand: '#a8322a', high: '#cfc8b8' }]);
export function chladni(P, at, { size = 0.5, seed = 0, inks, set = {} }) {
  const C = tinted(SOUND[seed % 4], inks), n = Math.round(set.first ?? 3), m = Math.round(set.second ?? 5), blend = (set.blend ?? 1) * (Math.PI / 4), A = cos(blend), B = sin(blend), wide = 0.05 + 0.2 * size, swell = 0.034 * (set.swell ?? 0.4), grain = set.grain ?? 0.5, high = 0.006 + 0.014 * (set.heap ?? 0.5);
  /** Two waves that cross on the skin. Where they cancel out, the plate rests and the sand stays. */
  const n0 = n, m0 = m, tone = (q) => { const n = calm(n0, q.limb), m = calm(m0, q.limb), sheet = q.limb.sheet, u = sheet ? q.U * 0.75 : q.T, v = sheet ? q.V * 0.75 : q.V * 0.9 + 0.13 * (q.limb.id ?? 0), a = TAU * u, b = TAU * v; if (n === m) return cos(n * a) * cos(n * b); return A * cos(n * a) * cos(m * b) - B * cos(m * a) * cos(n * b); };
  const sand = (x, y, z, h) => { const w = Math.abs(h), g = noise(x * 95, y * 95, z * 95), far = ramp(wide * 1.25, wide * 0.55, w + 0.05 * grain * g); return clamp(far * (1 - 0.35 * grain * (0.5 + 0.5 * g))); };
  return {
    pad: 0.05,
    value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (d > 0.07) return Math.min(d - 0.05, eye); const q = at(x, y, z); if (q.limb.tusk) return Math.min(d, eye); const h = tone(q), s = ramp(0, 0.05, q.seam) * (q.limb.sheet ? 0.35 : 1), hair = q.limb.sheet ? 1 : ramp(0.025, 0.06, q.R || 0.1), thin = clamp((q.R || 0.1) / 0.16, 0.35, 1); return Math.min(d - swell * thin * s * h * Math.abs(h) ** 0.2 * ramp(-0.2, -0.03, d) * hair - high * sand(x, y, z, h) * (0.45 + 0.55 * s) * hair, eye); },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return EYE; const q = at(x, y, z); if (q.limb.tusk) return [0.86, 0.8, 0.66, 1.4]; const h = tone(q), s = sand(x, y, z, h); if (s > 0.35) return [...mix(C.sand, [0, 0, 0], 0.22 * (0.5 + 0.5 * noise(x * 150, y * 150, z * 150)) * grain), 0]; return [...mix(C.plate, C.high, clamp(Math.abs(h) * 1.1)), seed % 4 === 0 || seed % 4 === 2 ? 0.82 : 1.32]; },
  };
}

// ---- Solids that fill space ----
/** Every kind: the places of the middles, and the directions of the faces with their distance (for cells of size 1). */
const near6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], s3 = 1 / Math.sqrt(3), s2 = Math.SQRT1_2, eight = [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => [a, b, c]))), twelve = [[1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0], [1, 0, 1], [1, 0, -1], [-1, 0, 1], [-1, 0, -1], [0, 1, 1], [0, 1, -1], [0, -1, 1], [0, -1, -1]];
const six = Array.from({ length: 6 }, (_, i) => [cos((i * TAU) / 6), 0, sin((i * TAU) / 6)]);
export const CELLS = {
  octa: { name: 'Truncated octahedra', faces: [...eight.map((n) => ({ n: n.map((v) => v * s3), h: Math.sqrt(3) / 4, to: n.map((v) => v / 2) })), ...near6.map((n) => ({ n, h: 0.5, to: n }))], middle: (p) => { const a = p.map(Math.round), b = p.map((v) => Math.floor(v) + 0.5), far = (q) => q.reduce((s, v, i) => s + (v - p[i]) ** 2, 0); return far(a) < far(b) ? a : b; }, kind: (c) => (fr(c[0]) > 0.25 ? 1 : 0) + (fr(c[1] / 2 + 0.1) > 0.5 ? 1 : 0), tone: (i) => (i > 7 ? 2 : (i ^ (i >> 1) ^ (i >> 2)) & 1) },
  rhombic: { name: 'Rhombic dodecahedra', faces: twelve.map((n) => ({ n: n.map((v) => v * s2), h: Math.SQRT2 / 4, to: n.map((v) => v / 2) })), middle: (p) => { let best = null, d = 9; for (const o of [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]]) { const q = p.map((v, i) => Math.round(v - o[i]) + o[i]), e = q.reduce((s, v, i) => s + (v - p[i]) ** 2, 0); if (e < d) (d = e), (best = q); } return best; }, kind: (c) => (fr(c[0]) > 0.25 ? 1 : 0) + (fr(c[1]) > 0.25 ? 1 : 0), tone: (i) => i >> 2 },
  basalt: { name: 'Six-sided columns', faces: [...six.map((n) => ({ n, h: 0.5, to: n })), { n: [0, 1, 0], h: 0.9, to: [0, 1.8, 0] }, { n: [0, -1, 0], h: 0.9, to: [0, -1.8, 0] }], middle: (p) => { const h = Math.sqrt(3) / 2; let best = null, d = 9; for (const o of [0, 1]) { const j = Math.round((p[2] / h - o) / 2) * 2 + o, i = Math.round(p[0] - o / 2) + o / 2, e = (i - p[0]) ** 2 + (j * h - p[2]) ** 2; if (e < d) (d = e), (best = [i, 0, j * h]); } const lift = fr(best[0] * 0.37 + best[2] * 0.713) * 1.8; best[1] = Math.round((p[1] - lift) / 1.8) * 1.8 + lift; return best; }, kind: (c) => Math.floor(fr(c[0] * 0.618 + c[2] * 0.377) * 3), tone: (i) => (i > 5 ? 1 : i % 2 ? 2 : 0) },
};
export const BRICKS = paints([{ one: '#e8b23a', two: '#d4572a', three: '#7d2b3a', groove: '#2c1520' }, { one: '#8fb8c9', two: '#3f6f8f', three: '#dfe9ea', groove: '#152736' }, { one: '#5d6067', two: '#b7b2a6', three: '#474a51', groove: '#1b1c1f' }, { one: '#f2c6d0', two: '#9ed2c6', three: '#f7ecd0', groove: '#6a5a78' }]);
export function filled(P, at, { size = 0.5, seed = 0, inks, set = {} }) {
  const C = tinted(BRICKS[seed % 4], inks), K = CELLS[set.cell ?? 'rhombic'], a = (0.1 + 0.2 * size) * (set.cell === 'basalt' ? 0.62 : 1), groove = 0.002 + 0.012 * (set.groove ?? 0.3), by = set.by ?? 'face', lean = (set.lean ?? 0.25) * 1.2, full = 0.26 * a * (0.4 + 1.2 * (set.full ?? 0.5)), c0 = cos(lean), s0 = sin(lean), known = new Map();
  const to = (x, y, z) => { const u = x * c0 - y * s0, v = x * s0 + y * c0; return [u / a, v / a, z / a]; }, from = (p) => { const u = p[0] * a, v = p[1] * a; return [u * c0 + v * s0, -u * s0 + v * c0, p[2] * a]; };
  /** Is this cell part of the elephant? Asked once for every cell. */
  const cell = (m) => { const key = m.map((v) => Math.round(v * 200)).join(); let o = known.get(key); if (!o) { const p = from(m), d = P.value(...p), q = at(...p), eye = P.eyes.some((e) => K.middle(to(...e.c)).every((v, i) => Math.abs(v - m[i]) < 1e-6)); o = { in: (q.limb.sheet ? d < full * 0.9 : d < full) || eye, eye, tusk: Boolean(q.limb.tusk), kind: K.kind(m) }; known.set(key, o); } return o; };
  const look = (x, y, z) => { const p = to(x, y, z), m = K.middle(p), own = cell(m), w = p.map((v, i) => v - m[i]); let out = 9, crack = 9, face = 0, k = 0; for (const f of K.faces) { const g = f.h - (w[0] * f.n[0] + w[1] * f.n[1] + w[2] * f.n[2]); if (g < out || g < crack) { const there = cell(K === CELLS.basalt ? K.middle([m[0] + f.to[0], f.to[1] ? m[1] + f.to[1] : p[1], m[2] + f.to[2]]) : m.map((v, i) => v + f.to[i])).in; if (there !== own.in) { if (g < out) (out = g), (face = k); } else crack = Math.min(crack, g); } k++; } return { d: (own.in ? -out : out) * a, crack: crack * a, own, face }; };
  return {
    pad: a * 0.7,
    value: (x, y, z) => { const d = P.value(x, y, z); if (d > a * 1.1) return d - a * 0.9; if (d < -a * 1.5) return d + a; const o = look(x, y, z); return clamp(o.d, -0.06, 0.06) + (o.own.in ? groove * ramp(groove * 1.3, 0, o.crack) * ramp(-0.03, -0.004, o.d) : 0); },
    tint: (x, y, z) => { let o = look(x, y, z); if (!o.own.in) { const n = P.grad?.(x, y, z); if (n) o = look(x - n[0] * 0.012, y - n[1] * 0.012, z - n[2] * 0.012); } if (o.own.eye) return EYE; if (o.crack < groove * 0.55 && o.d > -groove * 2.2 - 0.004) return [...C.groove, 0]; if (o.own.tusk) return [0.86, 0.8, 0.66, 1.35]; return [...[C.one, C.two, C.three][(by === 'face' ? K.tone(o.face) : o.own.kind) % 3], 1.3]; },
  };
}
