// Elephants that are good for something, that move, and that stand on each other.
// Everything is a function of space again: P is a finished elephant (value, tint, core, lines), k is how much one millimetre is.
import { tinted } from './tint.js';
import { curve } from './skeleton.js';
import { noise, rough, hash } from './relief.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const soft = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }, cutOut = (a, b, k = 0.006) => -soft(-a, b, k);
const lin = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const C = Object.fromEntries(Object.entries({ gold: ['#d9a441', 0.85], wood: ['#8a5a30', 0], dark: ['#3a2a20', 0], sea: ['#2a7f9a', 0.3], land: ['#5f8f3a', 0], sand: ['#d8bd8a', 0], snow: ['#f4f4f0', 0], red: ['#b3261e', 0.2], steel: ['#aeb4b8', 0.8], cream: ['#efe6d2', 0.05], ink: ['#1c1a1a', 0.1] }).map(([k, [h, w]]) => [k, [...lin(h), w]]));
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len = (a) => Math.hypot(...a);
const ball = (c, r) => (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r;
const rod = (a, b, r, s = r) => { const d = sub(b, a), l = d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1e-9; return (x, y, z) => { const t = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / l); return Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) - (r + (s - r) * t); }; };
/** A round column between two heights. */
const post = (cx, cz, r, y0, y1, round = 0.008) => (x, y, z) => { const a = Math.hypot(x - cx, z - cz) - r + round, b = Math.max(y0 - y, y - y1) + round; return Math.min(Math.max(a, b), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0)) - round; };
const slab = (c, h, round = 0.006) => (x, y, z) => { const a = Math.abs(x - c[0]) - h[0] + round, b = Math.abs(y - c[1]) - h[1] + round, d = Math.abs(z - c[2]) - h[2] + round; return Math.min(Math.max(a, b, d), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(d, 0)) - round; };
const all = (...f) => (x, y, z) => { let d = 9; for (const g of f) d = Math.min(d, g(x, y, z)); return d; };
/** A tube along a line of points with a radius at each. */
const hose = (p, r) => {
  // Far from the whole tube, and far from single pieces of it, a rough answer is enough.
  const parts = p.slice(1).map((q, i) => rod(p[i], q, r[i], r[i + 1])), most = Math.max(...r), m = p.slice(1).map((q, i) => ({ c: p[i].map((v, a) => (v + q[a]) / 2), h: len(sub(q, p[i])) / 2 + Math.max(r[i], r[i + 1]) })), lo = [0, 1, 2].map((a) => Math.min(...p.map((q) => q[a])) - most), hi = [0, 1, 2].map((a) => Math.max(...p.map((q) => q[a])) + most);
  return (x, y, z) => { const a = Math.max(lo[0] - x, x - hi[0], 0), b = Math.max(lo[1] - y, y - hi[1], 0), c = Math.max(lo[2] - z, z - hi[2], 0), far = Math.hypot(a, b, c); if (far > 0.12) return far; let d = 9; for (let i = 0; i < parts.length; i++) { const g = Math.hypot(x - m[i].c[0], y - m[i].c[1], z - m[i].c[2]) - m[i].h; if (g < d) d = Math.min(d, parts[i](x, y, z)); } return d; };
};
/** The height of the back above a point of the floor. */
const topAt = (P, x, z, from = P.hi[1] + 0.05) => { for (let y = from; y > 0; y -= 0.012) if (P.value(x, y, z) < 0) return y; return 0; };
const box = (P, more = 0.06) => ({ lo: [P.lo[0] - more, 0, P.lo[2] - more], hi: P.hi.map((v) => v + more) });

export const JOBS = { teapot: { name: 'Teapot' }, pot: { name: 'Flowerpot' }, pens: { name: 'Pencil holder' }, bank: { name: 'Money box' }, whistle: { name: 'Whistle' }, chess: { name: 'Chess set' } };
export const MOVES = { links: { name: 'Trunk with real links' }, wheels: { name: 'On turning wheels' }, rocker: { name: 'Rocking elephant' }, marbles: { name: 'Marble run' }, beest: { name: 'Walking machine' } };
export const STACKS = { tower: { name: 'Tower' }, pyramid: { name: 'Pyramid' }, parade: { name: 'Parade' }, world: { name: 'The world on a tortoise' }, bloom: { name: 'Bloom' } };

/** What is hollow: the inside of the body, a wall's thickness below the skin. */
function belly(P, wall, floor = 0.72) {
  const { c, l, h, w } = P.core, m = Math.min(l, h, w);
  return (x, y, z, d) => { const q = P.back([x, y, z]), e = (Math.hypot((q[0] - c[0]) / l, (q[1] - c[1]) / h, (q[2] - c[2]) / w) - 1) * m; return Math.max(d + wall, e - 0.04, c[1] - h * floor - q[1]); };
}
/** Middle of the back, in the world. */
const saddle = (P, along = -0.12) => { const { c, l, h } = P.core, q = P.at([c[0] + l * along, c[1] + h, 0], 0); return [q[0], topAt(P, q[0], q[2]), q[2]]; };
/** The way through the trunk: from the body to beyond its tip. */
function throat(P, share, from = [0.45, 0.1]) {
  const { c, l, h } = P.core, line = P.trunk.p, tip = line.at(-1), before = line.at(-3), g = sub(tip, before), k = 1 / (len(g) || 1), start = [P.at([c[0] + l * from[0], c[1] + h * from[1], 0], 0), P.head];
  const inner = line.map((q) => Math.max(0.018, -P.value(...q) * share)), p = [...start, ...line, add(tip, g, 0.12 * k)], r = [inner[2], inner[2], ...inner, inner.at(-1) * 1.05];
  return { cut: hose(p, r), least: Math.min(...inner.slice(2)) };
}

export function job(P, idea, k, pieces) {
  const { c, l, h, w } = P.core, room = box(P), E = P.value, wall = 0.05;
  const plain = (extra, tone) => (x, y, z) => (extra(x, y, z) < 0.008 ? tone : P.tint(x, y, z));
  if (idea.job === 'chess') return chess(pieces);
  if (idea.job === 'pens') {
    const holes = [-0.62, -0.31, 0, 0.31, 0.58].map((u, i) => { const q = P.at([c[0] + l * u, c[1] + h, 0], 0), t = topAt(P, q[0], q[2]); return rod([q[0], t + 0.25, q[2] + (i % 2 ? 0.06 : -0.06)], [q[0], Math.max(0.1, c[1] - h * 0.45), q[2] + (i % 2 ? 0.02 : -0.02)], 4.4 * k); }), cut = all(...holes);
    return { ...room, value: (x, y, z) => { const d = E(x, y, z); return Math.max(d > 0.1 ? d : cutOut(d, cut(x, y, z), 0.014), -y); }, tint: P.tint };
  }
  if (idea.job === 'pot') {
    const inside = belly(P, wall, 0.7), S = saddle(P, -0.05), open = (x, y, z) => { const q = P.back([x, y, z]); return Math.max((Math.hypot((q[0] - c[0] + l * 0.05) / (l * 0.72), (q[2] - c[2]) / (w * 0.74)) - 1) * w * 0.7, c[1] + h * 0.1 - q[1]); }, drains = all(...[-0.3, 0, 0.3].map((u) => { const q = P.at([c[0] + l * u, c[1] - h * 0.8, 0], 0); return rod([q[0], q[1] - 0.4, q[2]], [q[0], q[1] + 0.35, q[2]], 2.2 * k); })), rim = (d, o) => Math.hypot(Math.max(Math.abs(o - 0.014) - 0.02, 0), Math.max(Math.abs(d + 0.004) - 0.03, 0)) - 0.014;
    return { ...room, value: (x, y, z) => { const d = E(x, y, z), q = P.back([x, y, z]), near = Math.abs(q[0] - c[0]) < l * 1.1; if (!near && d > 0.02) return Math.max(d, -y); const o = open(x, y, z); let v = Math.min(d, c[1] < y ? rim(d, o) : 9); v = cutOut(v, o, 0.012); v = cutOut(v, inside(x, y, z, d), 0.012); return Math.max(cutOut(v, drains(x, y, z), 0.008), -y); }, tint: P.tint };
  }
  if (idea.job === 'bank') {
    const inside = belly(P, wall, 0.86), S = saddle(P, 0), slot = slab([S[0], S[1], S[2]], [14 * k, 0.24, 1.75 * k], 0.004), B = P.at([c[0] - l * 0.05, c[1] - h, 0], 0), R = 11 * k, hole = post(B[0], B[2], R, 0, c[1]), z0 = P.hi[2] + R + 0.16, x0 = B[0], plug = all(post(x0, z0, R + 2.6 * k, 0, 2 * k), post(x0, z0, R - 0.45 * k, 0, 7 * k), slab([x0, 8 * k, z0], [R * 0.6, 2.4 * k, 1.6 * k]));
    return { ...room, hi: [room.hi[0], room.hi[1], z0 + R + 0.12], loose: 2, value: (x, y, z) => { const d = E(x, y, z); let v = d; if (d < 0.12) { v = cutOut(v, inside(x, y, z, d), 0.012); v = cutOut(v, slot(x, y, z), 0.006); v = cutOut(v, hole(x, y, z), 0.006); } return Math.max(Math.min(v, plug(x, y, z)), -y); }, tint: plain(plug, C.gold) };
  }
  if (idea.job === 'whistle') return whistle(P, k, room);
  // The teapot: the trunk pours, a handle at the tail, and a lid with the same elephant as its knob
  const inside = belly(P, wall, 0.78), S = saddle(P, -0.1), pour = throat(P, 0.52), R = Math.min(w * 0.42, 0.2), rim = post(S[0], S[2], R + 0.042, S[1] - 0.16, S[1] + 0.045, 0.014), mouth = post(S[0], S[2], R, c[1], S[1] + 0.4), tail = P.at([c[0] - l * 0.92, c[1] + h * 0.42, 0], 0), low = P.at([c[0] - l * 0.9, c[1] - h * 0.42, 0], 0), H = h * 0.62, handle = hose(curve([add(tail, [0.12, 0, 0]), add(tail, [-0.14, 0.12, 0]), add(tail, [-0.36, -0.06, 0]), add(low, [-0.32, 0.02, 0]), add(low, [0.12, 0.02, 0])], 26)[0], Array.from({ length: 27 }, (_, i) => 0.05 + 0.012 * Math.sin((i / 26) * 3.14)));
  const on = idea.lid === 'on', Y = on ? S[1] + 0.047 : 0.07, X = on ? S[0] : c[0], Z = on ? S[2] : P.hi[2] + R + 0.18, f = 0.3, knob = (x, y, z) => P.value((x - X) / f + P.mid[0], (y - Y - 0.05) / f, (z - Z) / f + P.mid[2]) * f, lid = all(post(X, Z, R + 0.04, Y, Y + 0.05, 0.016), post(X, Z, R - 0.016, Y - 0.07, Y + 0.02));
  return {
    lo: [Math.min(room.lo[0], tail[0] - 0.5), 0, room.lo[2]], hi: [room.hi[0], Math.max(room.hi[1], on ? Y + 0.05 + P.hi[1] * f + 0.04 : 0), Math.max(room.hi[2], Z + R + 0.12)], loose: 2,
    value: (x, y, z) => { const d = E(x, y, z), a = handle(x, y, z), b = rim(x, y, z); let v = soft(Math.min(d, b), a, 0.05); if (v < 0.1) { v = cutOut(v, inside(x, y, z, Math.min(d, a > 0 ? 9 : -0.06)), 0.012); v = cutOut(v, mouth(x, y, z), 0.006); v = cutOut(v, pour.cut(x, y, z), 0.01); } const u = lid(x, y, z); return Math.max(Math.min(v, u < 0.8 ? Math.min(u, knob(x, y, z)) : u), -y); },
    tint: (x, y, z) => { if (Math.hypot(x - X, z - Z) < R + 0.12 && (on ? y > Y + 0.02 : true)) return y > Y + 0.056 ? P.tint((x - X) / f + P.mid[0], (y - Y - 0.05) / f, (z - Z) / f + P.mid[2]) : C.gold; return Math.min(rim(x, y, z), handle(x, y, z) + 0.012) < 0.006 ? C.gold : P.tint(x, y, z); },
  };
}

/** A pipe with a lip under the back. Blow in at the tail; the measures are millimetres, because sound does not scale. */
function whistle(P, k, room) {
  const { c, l } = P.core, S = saddle(P, -0.25), end = P.at([c[0] - l, c[1], 0], 0), y0 = S[1] - 4.2 * k, zc = S[2], W = 6.5 * k, X = S[0], mouthX = end[0] - 13 * k;
  const beak = all(slab([(mouthX + X) / 2, y0 + 0.2 * k, zc], [(X - mouthX) / 2 + 1 * k, 4.2 * k, W + 2.6 * k], 2.2 * k), rod([end[0] + 6 * k, y0 - 3 * k, zc], [end[0] + 0.3, c[1], zc], 5 * k, 0.16)), body = slab([X + 11 * k, y0 - 5 * k, zc], [18 * k, 9.5 * k, W + 3.2 * k], 3 * k);
  const way = slab([(mouthX - 0.1 + X) / 2, y0, zc], [(X - mouthX + 0.1) / 2 + 0.2 * k, 0.85 * k, W], 0.0005), window = slab([X + 2.8 * k, y0 + 12 * k, zc], [2.8 * k, 12.85 * k, W], 0.0005), chamber = slab([X + 12 * k, y0 - 6 * k, zc], [12 * k, 6.1 * k, W], 1.2 * k);
  // The lip: a wedge whose edge meets the middle of the stream of air
  const slope = (x, y, z) => { const u = x - (X + 5.5 * k), a = 0.44; return Math.max(-(y - y0 - 0.25 * k) * Math.cos(a) + u * Math.sin(a), -u, Math.abs(z - zc) - W, u - 0.5); };
  return { lo: [Math.min(room.lo[0], mouthX - 0.06), 0, room.lo[2]], hi: room.hi, value: (x, y, z) => { let v = soft(soft(P.value(x, y, z), beak(x, y, z), 0.03), body(x, y, z), 0.03); if (v < 0.1) for (const f of [way, window, chamber, slope]) v = Math.max(v, -f(x, y, z)); return Math.max(v, -y); }, tint: (x, y, z) => (beak(x, y, z) < 0.004 && P.value(x, y, z) > -0.01 ? C.gold : P.tint(x, y, z)) };
}

/** Six figures. Each stands on a round foot and wears what it is. */
export const RANKS = [['king', 'proud', 1], ['queen', 'dancing', 0.93], ['bishop', 'bowing', 0.84], ['knight', 'rearing', 0.8], ['rook', 'standing', 0.72], ['pawn', 'sitting', 0.58]];
function chess(P) {
  const set = []; let x = 0;
  RANKS.forEach(([rank, , size], i) => {
    const p = P[i], R = 0.52 * (0.62 + 0.38 * size), f = (0.98 * size) / p.hi[1] * 1.35, y0 = 0.2, deep = Math.max(p.hi[0] - p.lo[0], p.hi[2] - p.lo[2]) * f; const fit = Math.min(1, (R * 2.75) / deep) * f, half = Math.max(R, (deep * fit) / f / 2) + 0.05; x += half; const X = x; x += half;
    const h = [X + (p.head[0] - p.mid[0]) * fit, y0 + p.head[1] * fit, (p.head[2] - p.mid[2]) * fit], top = [h[0], y0 + topAt(p, p.head[0] - 0.05, p.head[2]) * fit, h[2]], s = 0.36 * fit;
    const foot = all(post(X, 0, R, 0, 0.09, 0.03), post(X, 0, R * 0.86, 0.06, 0.145, 0.025), post(X, 0, R * 0.92, 0.13, y0 + 0.012, 0.02)), wear = [];
    if (rank === 'king') wear.push(post(top[0], top[2], s * 0.62, top[1] - 0.05, top[1] + s * 0.42, 0.01), ...Array.from({ length: 7 }, (_, j) => { const a = (j / 7) * 6.283; return rod([top[0] + Math.cos(a) * s * 0.55, top[1] + s * 0.36, top[2] + Math.sin(a) * s * 0.55], [top[0] + Math.cos(a) * s * 0.68, top[1] + s * 0.72, top[2] + Math.sin(a) * s * 0.68], 0.022, 0.014); }), rod([top[0], top[1] + s * 0.3, top[2]], [top[0], top[1] + s * 1.25, top[2]], 0.02), rod([top[0], top[1] + s, top[2] - s * 0.24], [top[0], top[1] + s, top[2] + s * 0.24], 0.018));
    if (rank === 'queen') wear.push(post(top[0], top[2], s * 0.5, top[1] - 0.05, top[1] + s * 0.24, 0.01), ...Array.from({ length: 9 }, (_, j) => { const a = (j / 9) * 6.283; return ball([top[0] + Math.cos(a) * s * 0.52, top[1] + s * 0.34, top[2] + Math.sin(a) * s * 0.52], 0.027); }), ball([top[0], top[1] + s * 0.36, top[2]], s * 0.26));
    if (rank === 'bishop') { const o = [top[0], top[1] + s * 0.42, top[2]]; wear.push((a, b, c) => Math.max((Math.hypot((a - o[0]) / (s * 0.42), (b - o[1]) / (s * 0.78), (c - o[2]) / (s * 0.42)) - 1) * s * 0.4, -Math.max(Math.abs(b - o[1] - s * 0.3 - (a - o[0]) * 0.9) - 0.014, -(a - o[0]))), ball([o[0], o[1] + s * 0.8, o[2]], 0.026)); }
    if (rank === 'rook') { const b = topAt(p, p.mid[0], p.mid[2]) * fit + y0, r = 0.2 * fit * 1.25; wear.push((a, q, c) => { const d = Math.hypot(a - X, c) - r, t = Math.atan2(c, a - X), notch = Math.cos(t * 6) > 0.1 && q > b + r * 1.0; return Math.max(d, b - 0.08 - q, q - b - r * (notch ? 1.0 : 1.32), -Math.max(d + 0.045, b + r * 0.45 - q)); }); }
    const dress = wear.length ? all(...wear) : () => 9;
    set.push({ X, half, foot, dress, own: (a, b, c) => p.value((a - X) / fit + p.mid[0], (b - y0) / fit, c / fit + p.mid[2]) * fit, tint: (a, b, c) => p.tint((a - X) / fit + p.mid[0], (b - y0) / fit, c / fit + p.mid[2]) });
  });
  const mid = x / 2, near = (a) => set.reduce((m, q) => (Math.abs(a + mid - q.X) < Math.abs(a + mid - m.X) ? q : m));
  return { lo: [-mid - 0.1, 0, -0.75], hi: [mid + 0.1, 2.1, 0.75], loose: 6, value: (a, b, c) => { const q = near(a), d = q.foot(a + mid, b, c), own = b < 0.16 ? 9 : q.own(a + mid, b, c), wall = Math.abs(a + mid - q.X) - q.half + 0.012; return Math.max(Math.min(d, own, q.dress(a + mid, b, c)), wall, -b); }, tint: (a, b, c) => { const q = near(a); if (q.dress(a + mid, b, c) < 0.008) return C.gold; if (q.foot(a + mid, b, c) < 0.008) return [...C.wood.slice(0, 3).map((v) => v * (0.85 + 0.35 * noise(a * 3, b * 40, c * 3))), 0]; return q.tint(a + mid, b, c); } };
}

export function move(P, idea, k) {
  const room = box(P), E = P.value, { c, l, h, w } = P.core, gap = 0.0145;
  if (idea.way === 'rocker') {
    const up = 0.17, feet = P.feet, z = Math.max(0.16, ...feet.map((f) => Math.abs(f[2] - P.mid[2]))), R = 1.75, cx = P.mid[0], half = Math.max(0.8, (P.hi[0] - P.lo[0]) * 0.42), arc = (x, y, s) => Math.max(Math.abs(Math.hypot(x - cx, y - R) - R + 0.045) - 0.045, Math.abs(x - cx) - half, y - 0.9), curls = [1, -1].map((e) => { const x = cx + e * half, y = R - Math.sqrt(Math.max(0, (R - 0.045) ** 2 - half ** 2)); return [x, y]; });
    const base = (x, y, z1) => { let d = 9; for (const s of [z, -z]) { const q = z1 - P.mid[2] - s, a = Math.hypot(Math.max(arc(x, y), 0), Math.max(Math.abs(q) - 0.045, 0)) - 0.012 + Math.min(Math.max(arc(x, y), Math.abs(q) - 0.045), 0); d = Math.min(d, a); for (const [u, v] of curls) d = Math.min(d, Math.hypot(Math.hypot(x - u, y - v) - 0.03, Math.max(Math.abs(q) - 0.045, 0)) - 0.03); } for (const u of [-0.72, -0.24, 0.24, 0.72]) { const X = u * half, Y = R - Math.sqrt((R - 0.07) ** 2 - X * X); d = Math.min(d, Math.max(Math.hypot(x - cx - X, y - Y) - 0.032, Math.abs(z1 - P.mid[2]) - z)); } return d; }, pads = all(...feet.map((f) => { const y = R - Math.sqrt((R - 0.045) ** 2 - (f[0] - cx) ** 2); return rod([f[0], y, f[2]], [f[0], Math.max(y, f[1] + up + 0.05), f[2]], 0.075, 0.09); }));
    return { lo: [Math.min(room.lo[0], cx - half - 0.12), 0, Math.min(room.lo[2], P.mid[2] - z - 0.12)], hi: [Math.max(room.hi[0], cx + half + 0.12), room.hi[1] + up, Math.max(room.hi[2], P.mid[2] + z + 0.12)], free: true, value: (x, y, z1) => Math.max(soft(E(x, y - up, z1), Math.min(base(x, y, z1), pads(x, y, z1)), 0.02), -y), tint: (x, y, z1) => (Math.min(base(x, y, z1), pads(x, y, z1)) < 0.009 ? [...C.wood.slice(0, 3).map((v) => v * (0.8 + 0.5 * noise(x * 3, y * 30, z1 * 30))), 0] : P.tint(x, y - up, z1)) };
  }
  if (idea.way === 'wheels') {
    const r = 0.2, lift = 0.09, wheels = P.feet.map((f) => { const e = f[2] >= P.mid[2] ? 1 : -1, Y = r, O = [f[0], Y, f[2]], R = Math.max(0.05, -E(f[0], Y + 0.02, f[2])), face = f[2] + e * (R + 0.012), hub = face + e * (gap + 0.045), inn = f[2] + e * R * 0.12; return { O, e, R, face, hub, inn, b: Math.min(0.062, R * 0.55) }; });
    const wheel = (q) => (x, y, z) => { const a = Math.hypot(x - q.O[0], y - q.O[1]), t = Math.atan2(y - q.O[1], x - q.O[0]), disc = Math.max(a - r, Math.abs(z - q.hub) - 0.045), holes = Math.max(Math.abs(a - r * 0.54) - r * 0.17, -Math.cos(t * 5) * 0.06 + 0.012); return Math.max(disc, -holes); }, pin = (q) => all(rod([q.O[0], q.O[1], q.inn], [q.O[0], q.O[1], q.hub], q.b * 0.55), ball([q.O[0], q.O[1], q.inn], q.b));
    // A block of leg around each axle, so that there is enough to hold it
    const blocks = all(...wheels.map((q) => rod([q.O[0], q.O[1], q.O[2]], [q.O[0], q.O[1] + 0.1, q.O[2]], Math.max(q.R, 0.13)))), discs = wheels.map(wheel), pins = wheels.map(pin);
    wheels.forEach((q) => { if (q.R < 0.13) { q.face = q.O[2] + q.e * 0.142; q.hub = q.face + q.e * (gap + 0.045); q.b = 0.062; q.inn = q.O[2]; } });
    const W2 = wheels.map(wheel), P2 = wheels.map(pin), turning = (x, y, z) => { let d = 9; for (let i = 0; i < 4 && i < W2.length; i++) d = Math.min(d, W2[i](x, y, z), P2[i](x, y, z)); return d; };
    const side = Math.max(...wheels.map((q) => Math.abs(q.hub - P.mid[2]))) + 0.1;
    return { lo: [Math.min(room.lo[0], Math.min(...wheels.map((q) => q.O[0])) - r - 0.05), 0, P.mid[2] - Math.max(side, P.mid[2] - room.lo[2])], hi: [Math.max(room.hi[0], Math.max(...wheels.map((q) => q.O[0])) + r + 0.05), room.hi[1], P.mid[2] + Math.max(side, room.hi[2] - P.mid[2])], loose: 1 + wheels.length, free: true, value: (x, y, z) => { let v = Math.max(soft(E(x, y, z), blocks(x, y, z), 0.05), lift - y); for (const q of wheels) if (Math.abs(x - q.O[0]) < r + 0.06 && y < 2 * r + 0.06) { const room2 = Math.max(Math.hypot(x - q.O[0], y - q.O[1]) - r - 0.022, (q.face - z) * q.e); v = Math.max(v, -room2); } const t = turning(x, y, z); return Math.max(Math.min(Math.max(v, -(all(...P2)(x, y, z) - gap)), t), -y); }, tint: (x, y, z) => { const i = W2.findIndex((f) => f(x, y, z) < 0.008); if (i < 0) return P.tint(x, y, z); const a = Math.hypot(x - wheels[i].O[0], y - wheels[i].O[1]); return a > r * 0.8 ? C.ink : a < r * 0.3 ? C.gold : C.red; } };
  }
  if (idea.way === 'marbles') {
    const g = clamp(throat(P, 0.62).least * 0.95, 0.045, 0.085), pour = throat(P, 0.62, [0.4, 0.35]), inside = belly(P, 0.05, 0.86), q0 = P.at([c[0], c[1], 0], 0), Rg = Math.min(l, w) * 0.86 - g - 0.07, top = c[1] + h * 0.5, bottom = c[1] - h * 0.62, turns = Math.max(1, Math.floor((top - bottom) / (g * 2.9))), pitch = (top - bottom) / turns, out = P.at([c[0] - l * 1.25, c[1] - h, 0], 0);
    // A gutter that winds down around a column
    const run = (x, y, z) => { const u = x - q0[0], v = z - q0[2], r = Math.hypot(u, v), a = Math.atan2(v, u) / 6.28318 + 0.5; let d = Math.max(r - 0.05, bottom - 0.12 - y, y - top); for (let i = -1; i <= turns; i++) { const Y = top - pitch * (a + i); if (Y > top + 0.02 || Y < bottom - 0.001) continue; const e = y - Y - g; if (Math.abs(e) > g * 2) continue; const floor = Math.max(Math.abs(r - Rg) - g - 0.024, Math.abs(y - Y) - 0.036 - g * 0.55, -(Math.hypot(r - Rg, e) - g)), web = Math.max(r - Rg, Math.abs(y - Y + 0.0) - 0.022, 0.03 - r); d = Math.min(d, floor, web); } return d; };
    const last = [q0[0] - Rg, bottom + g, q0[2]], exit = hose([last, [q0[0] - Rg - 0.18, bottom + g * 0.72, q0[2]], [out[0] - 0.1, Math.max(g + 0.05, bottom - 0.1), out[2]]], [g, g, g]), lipA = hose([[q0[0] - l * 0.8, bottom + g * 0.75, q0[2]], [out[0] + 0.02, Math.max(g + 0.05, bottom - 0.07), out[2]]], [g + 0.04, g + 0.035]), lip = (x, y, z) => Math.max(lipA(x, y, z), y - Math.max(g + 0.05, bottom - 0.03) - (x - out[0]) * 0.3 - g * 0.4);
    const windows = (x, y, z) => { const q = P.back([x, y, z]); return Math.max((Math.hypot((q[0] - c[0]) / (l * 0.62), (q[1] - c[1]) / (h * 0.66)) - 1) * h * 0.6, w * 0.3 - Math.abs(q[2] - c[2])); };
    return { lo: [Math.min(room.lo[0], out[0] - 0.12), 0, room.lo[2]], hi: room.hi, ball: (g * 2 * 0.86 * 100) / P.hi[1], value: (x, y, z) => { const d = E(x, y, z); let v = d < 0.6 ? Math.min(d, lip(x, y, z)) : d; if (v < 0.1) { const i = inside(x, y, z, d); v = cutOut(v, i, 0.012); if (d < 0.1) v = cutOut(v, windows(x, y, z), 0.01); if (i < 0.03) v = Math.min(v, Math.max(run(x, y, z), d + 0.02)); } if (v < 0.1) { v = cutOut(v, pour.cut(x, y, z), 0.008); v = cutOut(v, exit(x, y, z), 0.008); } return Math.max(v, -y); }, tint: (x, y, z) => { const d = E(x, y, z); return d < -0.035 && run(x, y, z) < 0.012 ? C.gold : d < -0.04 ? C.red : P.tint(x, y, z); } };
  }
  // The trunk in links: each has a ball at its back end that turns in the one before it.
  const line = curve(P.trunk.p, 60)[0], run = [0]; for (let i = 1; i < line.length; i++) run.push(run[i - 1] + len(sub(line[i], line[i - 1])));
  const whole = run.at(-1), at = (s) => { let i = 0; while (i < 59 && run[i + 1] < s) i++; const t = (s - run[i]) / (run[i + 1] - run[i] || 1); return add(line[i], sub(line[i + 1], line[i]), clamp(t)); }, dir = (s) => { const g = sub(at(Math.min(whole, s + 0.03)), at(Math.max(0, s - 0.03))), m = len(g) || 1; return g.map((v) => v / m); }, joints = [];
  // The next cut comes where there is room for the ball
  for (let s = whole * 0.2; s < whole - 0.1; ) { const q = at(s), R = clamp(-E(...q), 0.05, 0.3), b = R * 0.6; if (R < 0.062) break; joints.push({ s, q, g: dir(s), R, b, C: at(s - b * 0.62 - gap) }); s += Math.max(R * 1.75, 0.16) * (0.75 + 0.5 * (1 - (idea.n ?? 0.5))); }
  const hold = joints.map((j) => { const A = j.C, B = add(j.q, j.g, j.R * 0.5); return { ...j, peg: all(ball(A, j.b), rod(A, B, j.b * 0.52)), hole: all(ball(A, j.b + gap), rod(A, add(j.q, j.g, 0.03), j.b * 0.52 + gap, j.b * 0.95 + gap)) }; });
  return { ...room, loose: joints.length + 1, value: (x, y, z) => { let v = E(x, y, z); if (v > 0.15) return Math.max(v, -y); for (const j of hold) { const o = [x - j.q[0], y - j.q[1], z - j.q[2]], far = Math.hypot(...o); if (far > j.R * 2.2 + 0.05) continue; const u = o[0] * j.g[0] + o[1] * j.g[1] + o[2] * j.g[2], r = Math.sqrt(Math.max(0, far * far - u * u)); if (r > j.R * 1.7) continue; const slit = Math.abs(u) - gap * 0.75 - Math.max(0, r - j.b * 0.8) * 0.2; v = Math.max(v, -slit); if (u < gap * 2.5) v = Math.max(v, -j.hole(x, y, z)); v = Math.min(v, j.peg(x, y, z)); } return Math.max(v, -y); }, tint: P.tint };
}

/** Elephants on elephants. Copies of one or two finished ones, each with its place, size and turn. */
/** The golden angle. Leaves, seeds and John Edmark's blooms use it: no two of them ever stand in one line. */
export const GOLDEN = Math.PI * (3 - Math.sqrt(5));
/** Elephants from the middle outwards, each a little larger and one step further in its walk than the one before. */
export const PLATES = [{ plate: [0.02, 0.03, 0.045], rim: C.gold.slice(0, 3), young: [0.66, 0.33, 0.27] }];
export function bloom(maps, idea) {
  const own = idea.set?.bloom ?? {}, K = tinted(PLATES[0], idea.inks?.bloom), n = Math.round(14 + 5.5 * (idea.n ?? 6)), R = 1.5, r0 = 0.32 - 0.24 * (own.grow ?? 0.5), g = Math.log((R * 0.76) / r0) / (n - 1), q = Math.sqrt((5 * g) / 2.3) * 1.12, H = 1.24 * (own.dome ?? 0.5), dome = (r) => 0.09 + H * (1 - Math.min(1, r / R) ** 2) ** 0.9, list = [];
  for (let i = 0; i < n; i++) { const r = r0 * Math.exp(g * i), a = i * GOLDEN, k = q * r, P = maps[i % maps.length], e = 0.02, s = Math.atan2(dome(r + e) - dome(r - e), 2 * e), out = [Math.cos(a), 0, Math.sin(a)], x = [out[0] * Math.cos(s), Math.sin(s), out[2] * Math.cos(s)], y = [-out[0] * Math.sin(s), Math.cos(s), -out[2] * Math.sin(s)], z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; list.push({ P, k, i, c: [out[0] * r - y[0] * 0.035 * k, dome(r) - y[1] * 0.035 * k, out[2] * r - y[2] * 0.035 * k], x, y, z, m: [out[0] * r + y[0] * P.hi[1] * k * 0.5, dome(r) + y[1] * P.hi[1] * k * 0.5, out[2] * r + y[2] * P.hi[1] * k * 0.5], far: k * Math.hypot(P.hi[0] - P.lo[0], P.hi[1], P.hi[2] - P.lo[2]) * 0.53 }); }
  const to = (o, x, y, z) => { const v = [x - o.c[0], y - o.c[1], z - o.c[2]], d = (a) => (v[0] * a[0] + v[1] * a[1] + v[2] * a[2]) / o.k; return [d(o.x) + o.P.mid[0], d(o.y), d(o.z) + o.P.mid[2]]; };
  const hill = (x, y, z) => { const r = Math.hypot(x, z), rim = r - R; return Math.max((y - dome(r)) * 0.72, rim, -y); }, near = (x, y, z) => { let d = 9, own = null; for (const o of list) { const s = Math.hypot(x - o.m[0], y - o.m[1], z - o.m[2]) - o.far; if (s > Math.min(d, 0.08)) continue; const v = o.P.value(...to(o, x, y, z)) * o.k; if (v < d) (d = v), (own = o); } return [d, own]; };
  const top = Math.max(...list.map((o) => o.m[1] + o.far * 0.9)), far = Math.max(R, ...list.slice(-8).map((o) => Math.hypot(o.m[0], o.m[2]) + o.far)) + 0.05;
  return {
    lo: [-far, 0, -far], hi: [far, top, far], free: true,
    value: (x, y, z) => { const h = hill(x, y, z), [d] = near(x, y, z); return Math.max(d < 0.1 && h < 0.1 ? soft(d, h, 0.012) : Math.min(d, h), -y); },
    tint: (x, y, z) => {
      const h = hill(x, y, z), [d, o] = near(x, y, z);
      if (!o || h < d - 0.001) { const r = Math.hypot(x, z), a = Math.atan2(z, x); return r > R - 0.012 && y < 0.1 ? [...K.rim, C.gold[3]] : [...K.plate.map((v) => v * (0.8 + 0.4 * noise(x * 30, y * 30, z * 30))), 0.12]; }
      const q = to(o, x, y, z), c = o.P.tint?.(...q) ?? C.gold, t = o.i / n, young = K.young, w = 1.5 * (own.tint ?? 0.5) * (1 - t) ** 1.3; return [0, 1, 2].map((i) => c[i] * (1 - w) + young[i] * w).concat(c[3] ?? 0);
    },
  };
}
export function stack(P, idea, others) {
  const n = Math.round(idea.n ?? 4), list = [], put = (p, x, y, z, k = 1, a = 0) => list.push({ p, x, y, z, k, c: Math.cos(a), s: Math.sin(a) }), extra = [];
  const rest = (low, up, k2) => { let y = 9; for (const f of up.feet) { const x = (f[0] - up.mid[0]) * k2, z = (f[2] - up.mid[2]) * k2; y = Math.min(y, topAt(low, x + low.mid[0], z + low.mid[2])); } return Math.max(y, topAt(low, ...[low.mid[0], low.mid[2]]) - 0.2); };
  if (idea.form === 'parade') { let x = 0; const wide = P.hi[0] - P.lo[0]; for (let i = 0; i < n; i++) { const k = 1 - (0.62 * i) / Math.max(1, n - 1) * (n > 1 ? 1 : 0); if (i) x -= (wide / 2) * k * 0.93; put(P, x, 0, 0, k); x -= (wide / 2) * k * 0.93; } extra.push({ f: null, x0: x }); }
  else if (idea.form === 'pyramid') { const rows = Math.min(4, Math.max(2, Math.round(1 + n / 2.5))), side = (P.hi[2] - P.lo[2]) * 0.8, k = 0.86, up = rest(P, P, 1); for (let r = 0; r < rows; r++) for (let i = 0; i < rows - r; i++) put(r === rows - 1 ? others.top : P, 0, up * r * 0.94, (i - (rows - r - 1) / 2) * side, 1); }
  else if (idea.form === 'world') {
    const T = others.turtle, kT = 2.1, back = topAt(T, T.mid[0], T.mid[2]) * kT; put(T, 0, 0, 0, kT);
    const kE = 0.62, R = 0.62, spot = (i) => { const b = i * 1.5708 + 0.785; return topAt(T, (Math.cos(b) * R) / kT + T.mid[0], (Math.sin(b) * R * 0.86) / kT + T.mid[2]) * kT; }, ground = Math.max(0.2, Math.min(spot(0), spot(1), spot(2), spot(3)) - 0.04); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785, x = Math.cos(a) * R, z = Math.sin(a) * R * 0.86; put(P, x, ground, z, kE, -a); }
    const floor = Math.min(...list.slice(1).map((q) => q.y)) + P.hi[1] * kE - 0.05, D = 1.42, land = (x, z) => { const m = rough(x * 1.5 + 3, 1, z * 1.5, 4); return m; }, tall = (x, z) => { const r = Math.hypot(x, z) / D, m = land(x, z) + 0.12 - r * r * 0.35; return m > 0 ? 0.03 + m * 0.42 * (1 + 0.6 * Math.max(0, noise(x * 7, 3, z * 7))) : 0.02 + 0.006 * Math.sin(x * 40 + 4 * noise(x * 6, 2, z * 6)); };
    extra.push({ f: (x, y, z) => { const r = Math.hypot(x, z); return Math.max(r - D + 0.03 * Math.max(0, floor - y + 0.05), (y - floor - 0.13 - (r < D ? tall(x, z) : 0)) * 0.6, floor - y + 0.35 * Math.max(0, r - D * 0.75)); }, tint: (x, y, z) => { const t = y - floor - 0.13; if (t < 0.0) return [...C.dark.slice(0, 3).map((v) => v * (1 + 0.6 * noise(x * 6, y * 30, z * 6))), 0]; return land(x, z) + 0.12 - (Math.hypot(x, z) / D) ** 2 * 0.35 > 0 ? (t > 0.17 ? C.snow : t < 0.045 ? C.sand : [...C.land.slice(0, 3).map((v) => v * (0.8 + 0.4 * noise(x * 14, y * 14, z * 14))), 0]) : C.sea; }, lo: [-D, floor, -D], hi: [D, floor + 0.55, D] });
  } else { let y = 0, k = 1, low = null; for (let i = 0; i < n; i++) { const p = i === n - 1 ? others.top : P; if (low) y += rest(low, p, k * 0.76 / k) * k - 0.02 * k, (k *= 0.76); put(p, 0, y, 0, k, i % 2 ? 3.1416 : 0); low = p; } }
  const own = (q, x, y, z) => { const u = (x - q.x) / q.k, v = (z - q.z) / q.k; return [u * q.c + v * q.s + q.p.mid[0], (y - q.y) / q.k, -u * q.s + v * q.c + q.p.mid[2]]; }, lo = [9, 0, 9], hi = [-9, 0, -9];
  for (const q of list) { const X = Math.max(q.p.hi[0] - q.p.lo[0], 0) / 2 * q.k, Z = (q.p.hi[2] - q.p.lo[2]) / 2 * q.k, a = Math.abs(q.c) * X + Math.abs(q.s) * Z, b = Math.abs(q.s) * X + Math.abs(q.c) * Z; lo[0] = Math.min(lo[0], q.x - a); hi[0] = Math.max(hi[0], q.x + a); lo[2] = Math.min(lo[2], q.z - b); hi[2] = Math.max(hi[2], q.z + b); hi[1] = Math.max(hi[1], q.y + q.p.hi[1] * q.k); }
  const more = extra.filter((e) => e.f); for (const e of more) for (const i of [0, 1, 2]) (lo[i] = Math.min(lo[i], e.lo[i])), (hi[i] = Math.max(hi[i], e.hi[i]));
  const strip = idea.form === 'parade' ? slab([(lo[0] + hi[0]) / 2, 0.022, 0], [(hi[0] - lo[0]) / 2 + 0.04, 0.022, 0.3], 0.01) : null;
  if (strip) (lo[0] -= 0.06), (hi[0] += 0.06), (lo[2] = Math.min(lo[2], -0.34)), (hi[2] = Math.max(hi[2], 0.34));
  lo[1] = 0;
  return { lo: lo.map((v, i) => (i === 1 ? 0 : v - 0.04)), hi: hi.map((v) => v + 0.04), value: (x, y, z) => { let d = strip ? strip(x, y, z) : 9; for (const q of list) { if (y < q.y - 0.05) continue; const m = own(q, x, y, z), v = q.p.value(...m) * q.k; d = d < 0.1 && v < 0.1 ? soft(d, v, 0.02) : Math.min(d, v); } for (const e of more) d = Math.min(d, e.f(x, y, z)); return Math.max(d, -y); }, tint: (x, y, z) => { for (const e of more) if (e.f(x, y, z) < 0.012) return e.tint(x, y, z); let best = 9, at = null; for (const q of list) { const m = own(q, x, y, z), v = Math.abs(q.p.value(...m)) * q.k; if (v < best) (best = v), (at = [q, m]); } return strip && strip(x, y, z) < Math.min(best, 0.01) ? C.wood : at[0].p.tint(...at[1]); } };
}
