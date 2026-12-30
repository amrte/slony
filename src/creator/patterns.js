// Three more ways to get from numbers to an elephant: seeds at the golden angle, pictures that seem to swell, and a dome of struts and nodes.
import { noise, hash } from './relief.js';
import { ALL } from './extras.js';
import { lin, tinted } from './tint.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, L = Object.fromEntries(ALL.map((n, i) => [n, i])), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), fr = (v) => v - Math.floor(v), { sin, cos, hypot, abs, PI } = Math;
const paints = (list) => list.map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, lin(v)])));
const EYE = [0.012, 0.012, 0.015, 1.5], IVORY = [0.86, 0.8, 0.66, 1.4];
const slim = (l) => (l.slim ??= l.rad ? [...l.rad].sort((a, b) => a - b)[l.rad.length >> 1] : 1);
const nearEye = (P, x, y, z) => P.eyes.reduce((s, o) => Math.min(s, hypot(x - o.c[0], y - o.c[1], z - o.c[2]) - o.r), 9);

// ---- Seeds at the golden angle ----
export const SEEDS = paints([{ one: '#5a3418', two: '#d99a2b', ground: '#2a1a0d', tip: '#f6d77a' }, { one: '#2f6b4f', two: '#9cc88a', ground: '#16352a', tip: '#e8f1c9' }, { one: '#1f3f74', two: '#e9e4d6', ground: '#0f1f3d', tip: '#e2703a' }, { one: '#8c2f45', two: '#f0b7a4', ground: '#3f1322', tip: '#fff0dc' }]);
/** Seeds wound on a tube: every seed a little further on and turned by the same angle. They form a lattice; its two shortest steps are found once. */
function wound(turn, rise) {
  const all = [[1, 0, 0]]; for (let i = 1; i < 1400; i++) { const v = i * rise, u = i * turn - Math.round(i * turn); all.push([u, v, i]); if (v > 1.6) break; }
  all.sort((a, b) => hypot(a[0], a[1]) - hypot(b[0], b[1])); const a = all[0]; let b = all[1]; for (const q of all.slice(1)) if (abs(a[0] * q[1] - a[1] * q[0]) > 0.6 * rise) { b = q; break; } const D = a[0] * b[1] - a[1] * b[0], out = { d: 0, id: 0, u: 0, v: 0, next: 0 };
  /** The nearest seed: how far, which one, and from it to here. */
  return (u, v) => { const s = Math.round((u * b[1] - v * b[0]) / D), t = Math.round((v * a[0] - u * a[1]) / D); let best = 9, next = 9; for (let i = s - 1; i <= s + 1; i++) for (let j = t - 1; j <= t + 1; j++) { const x = u - i * a[0] - j * b[0], y = v - i * a[1] - j * b[1], d = x * x + y * y; if (d < best) (next = best), (best = d), (out.id = i * a[2] + j * b[2]), (out.u = x), (out.v = y); else if (d < next) next = d; } out.d = Math.sqrt(best); out.next = Math.sqrt(next); return out; };
}
/** Seeds in a round flower: the root of the number is the distance, the angle is always the same step. */
function flower(turn, gap, most = 1.6) {
  const cell = gap * 1.2, at = new Map(), n = Math.ceil((most / gap) ** 2), P = []; for (let i = 0; i < n; i++) { const r = gap * Math.sqrt(i + 0.4), a = i * turn * TAU, p = [r * cos(a), r * sin(a)]; P.push(p); const k = Math.round(p[0] / cell) + 1000 * Math.round(p[1] / cell); at.has(k) ? at.get(k).push(i) : at.set(k, [i]); } const out = { d: 0, id: 0, u: 0, v: 0, next: 0 };
  return (u, v) => { const X = Math.round(u / cell), Y = Math.round(v / cell); let best = 9, next = 9; for (let i = X - 2; i <= X + 2; i++) for (let j = Y - 2; j <= Y + 2; j++) for (const k of at.get(i + 1000 * j) ?? []) { const x = u - P[k][0], y = v - P[k][1], d = x * x + y * y; if (d < best) (next = best), (best = d), (out.id = k), (out.u = x), (out.v = y); else if (d < next) next = d; } out.d = Math.sqrt(best); out.next = Math.sqrt(next); return out; };
}
export function sunflower(P, at, { size = 0.5, seed = 0, inks, set = {} }) {
  const C = tinted(SEEDS[seed % 4], inks), turn = (set.angle ?? 137.508) / 360, gap = 0.032 + 0.05 * size, rise = gap * gap * 0.86, form = set.form ?? 'seeds', arms = Math.round(set.arms ?? 13), high = 0.012 + 0.05 * (set.high ?? 0.5), full = 0.62 + 0.5 * (set.full ?? 0.5), tube = wound(turn, rise), slimmer = wound(turn, rise * 2.4), fatter = wound(turn, rise * 0.42), ear = flower(turn, gap * 0.8);
  let lx = 1e9, ly = 0, lz = 0, lo = null;
  /** The seed over which a point lies: 0 in its middle, 1 at its edge. */
  const look = (x, y, z) => { if (x === lx && y === ly && z === lz) return lo; lx = x; ly = y; lz = z; const q = at(x, y, z), sheet = Boolean(q.limb.sheet), thin = !sheet && slim(q.limb) < 0.1, big = !sheet && slim(q.limb) > 0.27, g = gap * (sheet ? 1.42 : thin ? 1.5 : big ? 0.65 : 1), s = q.limb.tusk ? null : sheet ? ear(q.U, q.V) : (thin ? slimmer : big ? fatter : tube)(q.T, q.V), real = sheet ? 1 : TAU * (q.R || 0.1); return (lo = { q, tusk: Boolean(q.limb.tusk), id: s?.id ?? 0, r: s ? s.d / (0.5 * (s.d + s.next)) : 0, edge: s ? (s.next - s.d) * 0.5 * real : 0, wide: g * real * 0.5, along: s ? s.v / g : 0, u: s ? s.u / g : 0, dist: s ? s.d / g : 0, sheet, out: sheet ? hypot(q.U, q.V) : 0 }); };
  const shape = (o) => { const r = clamp(o.dist * 2 / (0.98 * full)), dome = Math.sqrt(Math.max(0, 1 - r * r)); if (form === 'spines') return Math.max(0, 1 - r) ** 1.5 * 1.7; if (form === 'scales') { const t = clamp(0.5 - o.along * 1.05), w = ramp(0.02, 0.3, o.edge / (o.wide || 1)); return w * (0.25 + 0.95 * t); } if (form === 'holes') return -0.95 * dome; if (form === 'florets') { const a = Math.atan2(o.along, o.u), p = 0.62 + 0.38 * abs(cos(a * 2.5)); return Math.max(0, 1 - (r / p) ** 3) * (0.35 + 0.65 * r) + 0.75 * Math.max(0, 1 - (r / 0.3) ** 2); } return dome; };
  const quiet = (o, x, y, z) => (o.sheet ? 0.55 : 1) * ramp(0, 0.05, o.q.seam) * ramp(0.002, 0.035, nearEye(P, x, y, z));
  return {
    pad: form === 'spines' ? 0.1 : 0.06,
    value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (d > 0.1 || d < -0.09) return Math.min(d > 0 ? d - 0.075 : d, eye); const o = look(x, y, z); if (o.tusk) return Math.min(d, eye); const h = Math.min(high, 1.3 * o.wide) * quiet(o, x, y, z); return Math.min((d - h * shape(o)) * 0.72, eye); },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return EYE; const o = look(x, y, z); if (o.tusk) return IVORY; const k = ((o.id % arms) + arms) % arms, first = k * 2 < arms, r = clamp(o.dist * 2 / (0.98 * full)), s = shape(o), hollow = form === 'holes' ? r < 0.92 : form === 'scales' ? o.edge < 0.07 * o.wide : form === 'florets' ? s < 0.12 : r > 0.97; if (hollow) return [...C.ground, 0]; const own = first ? C.one : C.two, top = form === 'spines' ? ramp(0.45, 0.12, r) : form === 'scales' ? ramp(0.05, 0.42, -o.along) * 0.8 : form === 'florets' ? (r < 0.28 ? 1 : 0) : form === 'holes' ? 0 : ramp(0.42, 0.1, r) * 0.55; return [...mix(own, C.tip, top).map((v) => v * (0.94 + 0.06 * noise(x * 60, y * 60, z * 60))), 1.3]; },
  };
}

// ---- Pictures that seem to swell ----
export const OPTICS = paints([{ one: '#111114', two: '#f7f5ef', three: '#8d9096' }, { one: '#1b2a6b', two: '#f4c430', three: '#e2492f' }, { one: '#0f5c5c', two: '#f6e7cf', three: '#e0604c' }, { one: '#5b1a6e', two: '#f29ac0', three: '#36b6b0' }]);
export function optics(P, at, { size = 0.5, seed = 0, inks, set = {} }) {
  const C = tinted(OPTICS[seed % 4], inks), form = set.form ?? 'checks', n0 = 2 * Math.round(13 - 8 * size), swell = set.swell ?? 0.65, wide = 0.12 + 0.2 * (set.wide ?? 0.5), high = 0.026 * (set.high ?? 0.3), fade = set.fade ?? (seed % 4 ? 0.55 : 0), side = set.lay === 'side', wave = set.wave ?? 0.5, period = 0.5;
  let lx = 1e9, ly = 0, lz = 0, lo = null; const S = 0.36;
  const look = (x, y, z) => {
    if (x === lx && y === ly && z === lz) return lo; lx = x; ly = y; lz = z; const q = at(x, y, z), l = q.limb; if (l.tusk) return (lo = { q, tusk: true }); const sheet = Boolean(l.sheet), n = side || sheet ? n0 : slim(l) < 0.1 ? Math.max(4, 2 * Math.round(n0 * 0.28)) : n0; let u, v, cu, cv, w = wide;
    if (side) { u = (x - P.mid[0]) * S; v = (y - P.hi[1] * 0.5) * S; const g = 2.3 * wide; cu = Math.round(u / g) * g; cv = Math.round(v / g) * g; } else if (sheet) { u = q.U * S; v = q.V * S; cu = cv = 0; } else { const mid = (l.full.at(-1)) / 2; u = q.T; v = q.V - mid; cu = u < 0 ? -0.25 : 0.25; cv = Math.round(v / period) * period; w = Math.min(wide, 0.245); }
    // Inside a circle everything is drawn as on a ball: large in the middle, pressed together at its rim
    const a = u - cu, b = v - cv, r = hypot(a, b), k = r / w; let m = 1, bulge = 0; if (k < 1) { const t = k < 1e-4 ? 2 / PI : ((2 / PI) * Math.asin(k)) / k; m = 1 + (t - 1) * swell * 1.25; bulge = Math.sqrt(1 - k * k); }
    const U = cu + a * m, V = cv + b * m, A = U * n, B = V * n; let c = 0, e = 9;
    if (form === 'checks') { const i = Math.floor(A), j = Math.floor(B); c = (i + j) & 1; e = 0.5 - Math.max(abs(fr(A) - 0.5), abs(fr(B) - 0.5)); }
    else if (form === 'dots') { const d = hypot(fr(A) - 0.5, fr(B) - 0.5), R = 0.3 + 0.13 * bulge * swell; c = d < R ? 1 : 0; e = abs(d - R); }
    else if (form === 'lines') { const t = B * 0.75 + wave * 1.9 * sin(TAU * U * 3 + 1.2 * sin(TAU * V * 1.5)); c = fr(t) < 0.5 ? 1 : 0; e = Math.min(abs(fr(t) - 0.5), fr(t), 1 - fr(t)) * 0.8; }
    else if (form === 'rings') { const t = hypot(a, b) * m * n * 0.9; c = fr(t) < 0.5 ? 1 : 0; e = Math.min(abs(fr(t) - 0.5), fr(t), 1 - fr(t)); }
    else { // cubes: a six-sided net, each cell cut into three rhombs
      const X = A * 0.5, Y = B * 0.5 * (2 / Math.sqrt(3)), j0 = Math.round(Y), i0 = Math.round(X - (j0 & 1) / 2) + (j0 & 1) / 2; let bx = i0, by = j0, bd = 9; for (const J of [j0 - 1, j0, j0 + 1]) for (const O of [0, -1, 1]) { const o = (J & 1) / 2, I = Math.round(X - o) + o + O, d = hypot(X - I, (Y - J) * (Math.sqrt(3) / 2)); if (d < bd) (bd = d), (bx = I), (by = J); }
      const g = Math.atan2(-(Y - by) * (Math.sqrt(3) / 2), X - bx), s = fr(g / TAU + 0.25 / 3 + 1 / 6) * 3; c = Math.floor(s); e = Math.min(fr(s), 1 - fr(s)) * bd * 1.6; }
    const whole = form === 'checks' || form === 'dots', lit = hypot((whole ? (Math.floor(A) + 0.5) / n : U) - cu, (whole ? (Math.floor(B) + 0.5) / n : V) - cv) < w * fade * 1.05;
    return (lo = { q, c, lit, e: (e / n / (m || 1)) * (side || sheet ? 1 / S : TAU * (q.R || 0.1)), bulge: bulge * swell, sheet, thin: !sheet && slim(l) < 0.1, k });
  };
  const calm = (o, x, y, z) => ramp(0, 0.06, o.q.seam) * ramp(0.004, 0.05, nearEye(P, x, y, z));
  return {
    pad: 0.09,
    value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (d > 0.13 || d < -0.12) return Math.min(d > 0 ? d - 0.1 : d, eye); const o = look(x, y, z); if (o.tusk) return Math.min(d, eye); const s = calm(o, x, y, z), up = o.sheet ? 0.02 : Math.min(0.085, 0.3 * (o.q.R || 0.1)), step = form === 'cubes' ? [1, 0.45, 0][o.c] : o.c; return Math.min((d - s * (up * o.bulge * (side ? 0.6 : 1) + high * (o.thin ? 0.5 : o.sheet ? 0.6 : 1) * step * ramp(0, 0.012, o.e))) * 0.85, eye); },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return EYE; const o = look(x, y, z); if (o.tusk) return IVORY; if (form === 'cubes') return [...[C.two, C.three, C.one][o.c], 1.32]; return [...(o.c ? (o.lit ? C.three : C.one) : C.two), 1.32]; },
  };
}

// ---- A dome of struts and nodes ----
export const DOMES = paints([{ strut: '#c9ced4', node: '#e0a030', one: '#2f8fb5', two: '#d8ecf2', three: '#e2572b' }, { strut: '#1e1f24', node: '#e6e2d8', one: '#f2b705', two: '#d9333f', three: '#2553a4' }, { strut: '#c98d4f', node: '#6e4322', one: '#8fbf8a', two: '#eef3df', three: '#3f7a5a' }, { strut: '#f4efe6', node: '#c9405f', one: '#f4a7b9', two: '#fde8d7', three: '#8a5aa8' }]);
/** Spreads points evenly over the skin and joins neighbours: every corner of the fine skin belongs to its nearest point, and where three regions meet there is a triangle. */
function net(mesh, sizeAt, fixed) {
  const p = mesh.position, N = p.length / 3, I = mesh.index, near = Array.from({ length: N }, () => new Map()), size = new Float64Array(N), pt = (i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]]; for (let i = 0; i < N; i++) size[i] = sizeAt(...pt(i));
  for (let t = 0; t < I.length; t += 3) for (const [a, b] of [[I[t], I[t + 1]], [I[t + 1], I[t + 2]], [I[t + 2], I[t]]]) { const d = hypot(p[3 * a] - p[3 * b], p[3 * a + 1] - p[3 * b + 1], p[3 * a + 2] - p[3 * b + 2]) / (0.5 * (size[a] + size[b])); near[a].set(b, d); near[b].set(a, d); } const links = near.map((m) => [...m]);
  const own = new Int32Array(N), far = new Float64Array(N);
  // Shortest ways over the skin, measured in the length that a strut should have there
  const heap = []; const push = (d, i) => { let k = heap.length; heap.push([d, i]); while (k) { const q = (k - 1) >> 1; if (heap[q][0] <= heap[k][0]) break; [heap[q], heap[k]] = [heap[k], heap[q]]; k = q; } }, pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let c = 2 * k + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= heap[k][0]) break; [heap[c], heap[k]] = [heap[k], heap[c]]; k = c; } } return top; };
  const spread = (list) => { while (heap.length) { const [d, i] = pop(); if (d > far[i]) continue; for (const [j, e] of links[i]) if (d + e < far[j] - 1e-12) (far[j] = d + e), (own[j] = own[i]), push(d + e, j); } return list; };
  far.fill(1e9); own.fill(-1); const S = []; const seed = (i) => { own[i] = S.length; far[i] = 0; S.push(i); push(0, i); spread(); };
  for (const f of fixed) { let b = 0, d = 9; for (let i = 0; i < N; i++) { const e = hypot(p[3 * i] - f[0], p[3 * i + 1] - f[1], p[3 * i + 2] - f[2]); if (e < d && far[i] > 0.3) (d = e), (b = i); } seed(b); } const held = S.length; if (!S.length) seed(0);
  for (let k = 0; k < 2600; k++) { let b = -1, d = 0.86; for (let i = 0; i < N; i++) if (far[i] > d && far[i] < 1e8) (d = far[i]), (b = i); if (b < 0) break; seed(b); }
  // Every point moves to the middle of its region, several times
  for (let round = 0; round < 7; round++) { const sum = S.map(() => [0, 0, 0, 0]); for (let i = 0; i < N; i++) { const s = sum[own[i]]; if (!s) continue; const w = 1 / size[i] ** 2; s[0] += w * p[3 * i]; s[1] += w * p[3 * i + 1]; s[2] += w * p[3 * i + 2]; s[3] += w; } const best = S.map(() => [9, 0]); for (let i = 0; i < N; i++) { const s = sum[own[i]]; if (!s) continue; const d = hypot(p[3 * i] - s[0] / s[3], p[3 * i + 1] - s[1] / s[3], p[3 * i + 2] - s[2] / s[3]); if (d < best[own[i]][0]) best[own[i]] = [d, i]; } for (let k = held; k < S.length; k++) if (best[k][0] < 9) S[k] = best[k][1]; far.fill(1e9); S.forEach((i, k) => { own[i] = k; far[i] = 0; push(0, i); }); spread(); }
  const faces = new Map(); for (let t = 0; t < I.length; t += 3) { const f = [own[I[t]], own[I[t + 1]], own[I[t + 2]]]; if (f[0] < 0 || f[0] === f[1] || f[1] === f[2] || f[2] === f[0]) continue; const key = [...f].sort((a, b) => a - b).join(); if (!faces.has(key)) faces.set(key, { f, at: [0, 1, 2].map((k) => (p[3 * I[t] + k] + p[3 * I[t + 1] + k] + p[3 * I[t + 2] + k]) / 3) }); }
  return { nodes: S.map(pt), faces: [...faces.values()], own, held };
}
export function dome(P, at, { size = 0.5, seed = 0, inks, set = {}, draft, memo, mm = 0 }) {
  const C = tinted(DOMES[seed % 4], inks), long = (0.12 + 0.13 * size) * (set.net === 'hexagons' ? 1.3 : 1), one = P.hi[1] / (mm || 100), /* a millimetre of the print */ fat = Math.max(0.8 * one, 0.0125) + 0.015 * (set.fat ?? 0.35), sheet = Math.max(0.0095, 0.75 * one), ball = fat * (1.15 + 1.5 * (set.ball ?? 0.45)), glass = set.glass ?? 0.4, hex = set.net === 'hexagons', both = set.net === 'both';
  if (draft) return { pad: 0.01, value: P.value, tint: (x, y, z) => (P.bead(x, y, z) < 0.01 ? EYE : [...(noise(x * 9, y * 9, z * 9) > 0.1 ? C.one : C.two), 1.3]) };
  const W = memo(`net ${long.toFixed(3)}`, () => {
    const m = P.shell(0.026), thick = (x, y, z) => { const q = at(x, y, z); return q.limb.tusk ? 0.12 : q.limb.sheet ? long * 0.95 : clamp((q.R || 0.1) * 0.95, Math.min(long, 0.075), long); }, n = net(m, thick, P.eyes.map((e) => e.c)), E = new Map(); for (const [k, { f }] of n.faces.entries()) for (const [a, b] of [[f[0], f[1]], [f[1], f[2]], [f[2], f[0]]]) { const key = a < b ? `${a},${b}` : `${b},${a}`; E.has(key) ? E.get(key).f.push(k) : E.set(key, { a, b, f: [k] }); } return { ...n, edges: [...E.values()], m, big: n.nodes.map((c) => clamp(thick(...c) / long, 0.62, 1)), sail: n.nodes.map((c) => Boolean(at(...c).limb.sheet)) };
  });
  // Struts: from node to node, or from the middle of one triangle to the next, which makes six-sided rings
  const middle = W.faces.map(({ f }) => [0, 1, 2].map((k) => (W.nodes[f[0]][k] + W.nodes[f[1]][k] + W.nodes[f[2]][k]) / 3)), rods = [], knots = []; if (!hex) { for (const e of W.edges) rods.push([W.nodes[e.a], W.nodes[e.b], Math.max(0.68 * one, fat * Math.max(0.8, (W.big[e.a] + W.big[e.b]) / 2))]); knots.push(...W.nodes.map((c, i) => [c, ball * W.big[i]])); } if (hex || both) { const r = both ? Math.max(0.68 * one, fat * 0.72) : fat; for (const e of W.edges) if (e.f.length > 1) rods.push([middle[e.f[0]], middle[e.f[1]], r]); knots.push(...middle.map((c, i) => [c, Math.max(r, ball * (both ? 0.66 : 0.74) * W.big[W.faces[i].f[0]])])); }
  const G = 0.07, key = (i, j, k) => i + 400 + 1000 * (j + 400 + 1000 * (k + 400)), boxes = new Map(), put = (i, j, k, o) => { const q = key(i, j, k), b = boxes.get(q); b ? b.push(o) : boxes.set(q, [o]); }, reach = Math.max(fat, ball) + 0.03;
  for (const [a, b, r] of rods) { const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], o = { a, e, l: e[0] ** 2 + e[1] ** 2 + e[2] ** 2 || 1e-9, r, k: 0 }, lo = a.map((v, i) => Math.floor((Math.min(v, b[i]) - reach) / G)), hi = a.map((v, i) => Math.floor((Math.max(v, b[i]) + reach) / G)); for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const c = [(i + 0.5) * G - a[0], (j + 0.5) * G - a[1], (k + 0.5) * G - a[2]], t = clamp((c[0] * e[0] + c[1] * e[1] + c[2] * e[2]) / o.l); if (hypot(c[0] - e[0] * t, c[1] - e[1] * t, c[2] - e[2] * t) < reach + G * 0.87) put(i, j, k, o); } }
  for (const [c, r] of knots) { const o = { a: c, e: [0, 0, 0], l: 1, r, k: 1 }; for (let i = Math.floor((c[0] - reach) / G); i <= Math.floor((c[0] + reach) / G); i++) for (let j = Math.floor((c[1] - reach) / G); j <= Math.floor((c[1] + reach) / G); j++) for (let k = Math.floor((c[2] - reach) / G); k <= Math.floor((c[2] + reach) / G); k++) put(i, j, k, o); }
  const frame = (x, y, z) => { let v = 0.03, kind = -1; for (const o of boxes.get(key(Math.floor(x / G), Math.floor(y / G), Math.floor(z / G))) ?? []) { const a = x - o.a[0], b = y - o.a[1], c = z - o.a[2], t = o.k ? 0 : clamp((a * o.e[0] + b * o.e[1] + c * o.e[2]) / o.l), d = Math.sqrt((a - o.e[0] * t) ** 2 + (b - o.e[1] * t) ** 2 + (c - o.e[2] * t) ** 2) - o.r; if (d < v) (v = d), (kind = o.k); } return [v, kind]; };
  // Panes: each field of the net is one, and some of them have glass
  // A field with six sides is a fan of flat triangles around its middle
  const ring = W.nodes.map(() => [0, 0, 0, 0]); if (hex) W.faces.forEach(({ f }, k) => { for (const i of f) { for (const a of [0, 1, 2]) ring[i][a] += middle[k][a]; ring[i][3]++; } });
  const tris = hex ? W.edges.filter((e) => e.f.length > 1).flatMap((e) => [e.a, e.b].map((k) => ({ own: k, p: [ring[k].slice(0, 3).map((v) => v / ring[k][3]), middle[e.f[0]], middle[e.f[1]]] }))) : W.faces.map(({ f }, k) => ({ own: k, p: f.map((i) => W.nodes[i]) })), g = long * 0.6, spots = new Map();
  for (const t of tris) { const [a, b, c] = t.p, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = hypot(...n) || 1; t.a = a; t.n = n.map((v) => v / l); t.t = [[a, b], [b, c], [c, a]].map(([p, q]) => { const e = q.map((v, i) => v - p[i]), N = t.n, m = [N[1] * e[2] - N[2] * e[1], N[2] * e[0] - N[0] * e[2], N[0] * e[1] - N[1] * e[0]], k = hypot(...m) || 1; return { p, m: m.map((v) => v / k) }; }); const lo = [0, 1, 2].map((i) => Math.floor((Math.min(a[i], b[i], c[i]) - 0.02) / g)), hi = [0, 1, 2].map((i) => Math.floor((Math.max(a[i], b[i], c[i]) + 0.02) / g)); for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const q = key(i, j, k); spots.has(q) ? spots.get(q).push(t) : spots.set(q, [t]); } }
  const pane = (x, y, z) => { let best = 9, id = -1; for (const f of spots.get(key(Math.floor(x / g), Math.floor(y / g), Math.floor(z / g))) ?? []) { let v = abs((x - f.a[0]) * f.n[0] + (y - f.a[1]) * f.n[1] + (z - f.a[2]) * f.n[2]); for (const { p, m } of f.t) v = Math.max(v, -((x - p[0]) * m[0] + (y - p[1]) * m[1] + (z - p[2]) * m[2])); if (v < best) (best = v), (id = f.own); } return [best, id]; };
  const sail = (id) => (hex ? W.sail[id] : W.sail[W.faces[id].f[0]] && W.sail[W.faces[id].f[1]] && W.sail[W.faces[id].f[2]]); // ears are sails: more of them is glass
  const filled = (id) => id >= 0 && ((hex && id < W.held) || hash(id, 5) < (sail(id) ? glass ** 0.3 : glass) * 1.02 - 0.01);
  return {
    pad: 0.05,
    value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (abs(d) > 0.12) return Math.min(abs(d) - 0.08, eye); const q = at(x, y, z); if (q.limb.tusk) return Math.min(d, eye); let [v] = frame(x, y, z); if (glass > 0.01 || hex) { const [e, id] = pane(x, y, z); if (filled(id)) v = Math.min(v, e - sheet); } return Math.min(v, Math.max(d, y - 0.04), eye); },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return EYE; const q = at(x, y, z); if (q.limb.tusk && P.value(x, y, z) > -0.02) return IVORY; const [v, kind] = frame(x, y, z); if (v < 0.0035 && kind >= 0) return kind ? [...C.node, 0.96] : [...C.strut, 0.94]; if (y < 0.043) return [...C.strut, 0.94]; const [, id] = pane(x, y, z); if (!filled(id)) return [...C.strut, 0.94]; return [...[C.one, C.two, C.three][sail(id) && hash(id, 7) < 0.8 ? 0 : Math.min(2, Math.floor(hash(id, 9) * 3))], 1.5]; },
  };
}
