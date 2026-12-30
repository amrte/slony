// Balls that leave ever smaller gaps for smaller balls, bamboo woven in three directions, and tiles whose pattern never repeats.
import { noise, hash } from './relief.js';
import { ALL } from './extras.js';
import { lin, tinted } from './tint.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, L = Object.fromEntries(ALL.map((n, i) => [n, i])), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), fr = (v) => v - Math.floor(v), { sin, cos, hypot, abs, PI } = Math;
const paints = (list) => list.map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, lin(v)])));
const EYE = [0.012, 0.012, 0.015, 1.5], IVORY = [0.86, 0.8, 0.66, 1.4];
const slim = (l) => (l.slim ??= l.rad ? [...l.rad].sort((a, b) => a - b)[l.rad.length >> 1] : 1);
const eyeNear = (P, x, y, z) => P.eyes.reduce((s, o) => Math.min(s, hypot(x - o.c[0], y - o.c[1], z - o.c[2]) - o.r), 9);
/** Both conditions at once, with a slightly rounded edge. */
const softmax = (a, b, k = 0.008) => { const h = Math.max(k - abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
const softly = (a, b, k) => { const h = Math.max(k - abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// ---- Balls ----
export const BALLS = paints([{ one: '#d9432f', two: '#f2b632', three: '#1f7f86', four: '#f3ead6' }, { one: '#1c2b4a', two: '#4f86b8', three: '#a9d3e0', four: '#f4f7f6' }, { one: '#7a4a24', two: '#c08a4a', three: '#e6c891', four: '#3a2415' }, { one: '#8a3ffc', two: '#ff6f91', three: '#ffc75f', four: '#f9f871' }]);
/** Always the largest ball that still fits, again and again, down to the smallest one. */
function packed(P, at, most, least) {
  // Ears are too thin for balls, so there the balls may stand out on both sides
  const deep = (x, y, z) => { const d = P.value(x, y, z); return d > 0.06 || d < -0.05 ? d : at(x, y, z).limb.sheet ? d - Math.max(0.03, least * 0.95) : d; };
  const c = 0.024, lo = P.lo.map((v) => v - c), n = P.hi.map((v, i) => Math.ceil((v - lo[i]) / c) + 2), room = new Float32Array(n[0] * n[1] * n[2]), balls = P.eyes.map((e, i) => [...e.c, e.r, i, true]), id = (i, j, k) => i + n[0] * (j + n[1] * k), queue = Array.from({ length: 400 }, () => []), slot = (r) => Math.min(399, Math.floor((r / most) * 399));
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) { const x = lo[0] + i * c, y = lo[1] + j * c, z = lo[2] + k * c, r = Math.min(most, -deep(x, y, z), y, ...P.eyes.map((e) => hypot(x - e.c[0], y - e.c[1], z - e.c[2]) - e.r)); if (r > least * 0.55) { const o = id(i, j, k); room[o] = r; queue[slot(r)].push(o); } }
  const free = (x, y, z, near) => { let r = Math.min(most, -deep(x, y, z), y); for (const b of near) r = Math.min(r, hypot(x - b[0], y - b[1], z - b[2]) - b[3]); return r; };
  for (let s = 399; s >= 0; s--) while (queue[s].length) {
    const o = queue[s].pop(), r0 = room[o]; if (r0 <= least * 0.55) continue; const now = slot(r0); if (now < s) { queue[now].push(o); continue; } const i = o % n[0], j = Math.floor(o / n[0]) % n[1], k = Math.floor(o / (n[0] * n[1])); let p = [lo[0] + i * c, lo[1] + j * c, lo[2] + k * c];
    // From the grid to the best place close by
    const near = balls.filter((b) => abs(b[0] - p[0]) < b[3] + r0 + 0.1 && abs(b[1] - p[1]) < b[3] + r0 + 0.1 && abs(b[2] - p[2]) < b[3] + r0 + 0.1); let r = free(...p, near); for (let step = c * 0.5; step > 0.0015; step *= 0.55) for (let again = 0; again < 3; again++) { let moved = false; for (const [a, d] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const q = [...p]; q[a] += d * step; const e = free(...q, near); if (e > r + 1e-5) (p = q), (r = e), (moved = true); } if (!moved) break; }
    if (r < least) { room[o] = 0; continue; } const b = [...p, r, balls.length]; balls.push(b); const R = r + most; for (let K = Math.max(0, Math.floor((p[2] - R - lo[2]) / c)); K <= Math.min(n[2] - 1, (p[2] + R - lo[2]) / c); K++) for (let J = Math.max(0, Math.floor((p[1] - R - lo[1]) / c)); J <= Math.min(n[1] - 1, (p[1] + R - lo[1]) / c); J++) for (let I = Math.max(0, Math.floor((p[0] - R - lo[0]) / c)); I <= Math.min(n[0] - 1, (p[0] + R - lo[0]) / c); I++) { const q = id(I, J, K); if (room[q] > 0) room[q] = Math.min(room[q], Math.max(0, hypot(lo[0] + I * c - p[0], lo[1] + J * c - p[1], lo[2] + K * c - p[2]) - r)); } if (balls.length > 7000) break;
  }
  // Each eye sits on the ball next to it
  for (const e of balls.filter((b) => b[5])) { let best = 9, on = null; for (const b of balls) { if (b[5]) continue; const d = hypot(b[0] - e[0], b[1] - e[1], b[2] - e[2]) - b[3]; if (d < best) (best = d), (on = b); } if (!on) continue; const v = [e[0] - on[0], e[1] - on[1], e[2] - on[2]], l = hypot(...v) || 1, k = (on[3] + e[3] * 0.45) / l; e[3] *= 1.1; for (const i of [0, 1, 2]) e[i] = on[i] + v[i] * k; }
  return balls;
}
export function balls(P, at, { size = 0.5, seed = 0, inks, set = {}, draft, memo, mm = 0 }) {
  const C = tinted(BALLS[seed % 4], inks), tones = [C.one, C.two, C.three, C.four], most = 0.09 + 0.34 * size, one = P.hi[1] / (mm || 100), least = Math.max(0.6 * one, 0.013 + 0.045 * (set.least ?? 0.25)), melt = 0.003 + 0.03 * (set.melt ?? 0.3), by = set.by ?? 'size', cut = set.cut ?? 'whole', grow = 0.004 + 0.012 * (set.melt ?? 0.3);
  if (draft) return { pad: 0.01, value: P.value, tint: (x, y, z) => (P.bead(x, y, z) < 0.01 ? EYE : [...tones[Math.floor(4 * hash(Math.floor(x * 7), Math.floor(y * 7), Math.floor(z * 7))) & 3], 1.4]) };
  const list = memo(`balls ${most.toFixed(3)} ${least.toFixed(4)}`, () => packed(P, at, most, least)), G = 0.08, key = (i, j, k) => i + 400 + 1000 * (j + 400 + 1000 * (k + 400)), box = new Map(), reach = 0.035;
  for (const b of list) { const R = b[3] + reach, lo = [0, 1, 2].map((i) => Math.floor((b[i] - R) / G)), hi = [0, 1, 2].map((i) => Math.floor((b[i] + R) / G)); for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) { const d = hypot(Math.max(0, abs((i + 0.5) * G - b[0]) - G / 2), Math.max(0, abs((j + 0.5) * G - b[1]) - G / 2), Math.max(0, abs((k + 0.5) * G - b[2]) - G / 2)); if (d > R) continue; const q = key(i, j, k); box.has(q) ? box.get(q).push(b) : box.set(q, [b]); } }
  const steps = [most * 0.62, most * 0.36, most * 0.2], tone = (b) => (by === 'size' ? (b[3] > steps[0] ? 0 : b[3] > steps[1] ? 1 : b[3] > steps[2] ? 2 : 3) : by === 'layers' ? Math.floor(fr(b[1] / P.hi[1] * 1.6 + 0.02) * 4) : Math.floor(hash(b[4], 3) * 4));
  const look = (x, y, z) => { let a = reach, v = reach, own = null; for (const b of box.get(key(Math.floor(x / G), Math.floor(y / G), Math.floor(z / G))) ?? []) { const d = hypot(x - b[0], y - b[1], z - b[2]) - b[3] - grow; if (d < v) (v = d), (own = b); a = softly(a, d, melt); } return [a, own, v]; }, side = cut === 'half' ? (z) => z - 0.02 : null;
  return {
    pad: 0.09,
    value: (x, y, z) => { const d = P.value(x, y, z); if (d > 0.11) return d - 0.09; const t = at(x, y, z).limb.tusk; let v = t ? Math.min(d, look(x, y, z)[0]) : look(x, y, z)[0]; if (side) v = Math.max(v, side(z)); v = Math.min(v, Math.max(d, y - 0.03, side ? side(z) : -9)); return v; },
    tint: (x, y, z) => { if (at(x, y, z).limb.tusk && P.value(x, y, z) > -0.012) return IVORY; const [, b] = look(x, y, z); if (!b) return [...C.one, 1.4]; if (b[5]) return EYE; const c = tones[tone(b) & 3]; return [...(side && z > 0.012 ? c.map((v) => v * (0.72 + 0.28 * cos((hypot(x - b[0], y - b[1]) / b[3]) * 12) ** 2)) : c), 1.42]; },
  };
}

// ---- Bamboo in three directions ----
export const CANES = paints([{ one: '#d9b36c', two: '#b98a45', three: '#e8cf98', rim: '#6b4a22' }, { one: '#8a4b22', two: '#5e2f14', three: '#b87a42', rim: '#2c170b' }, { one: '#7f9a4b', two: '#a9bf6e', three: '#5f7a35', rim: '#33441d' }, { one: '#22252b', two: '#c9402f', three: '#e8dcc0', rim: '#14161a' }]);
export function kagome(P, at, { size = 0.5, seed = 0, inks, set = {}, mm = 0 }) {
  const C = tinted(CANES[seed % 4], inks), n0 = Math.round(13 - 6 * size), wide = 0.22 + 0.3 * (set.wide ?? 0.4), high = 0.004 + 0.016 * (set.high ?? 0.5), one = P.hi[1] / (mm || 100), thick = Math.max(0.58 * one, 0.011), lines = set.lines ?? 0.5, tones = [C.one, C.two, C.three];
  let lx = 1e9, ly = 0, lz = 0, lo = null;
  /** Three sets of strips: one goes round the limb, two climb it to the left and to the right. Each passes over the next one and under the one before. */
  const look = (x, y, z) => {
    if (x === lx && y === ly && z === lz) return lo; lx = x; ly = y; lz = z; const q = at(x, y, z), l = q.limb; if (l.tusk) return (lo = { q, tusk: true }); const sheet = Boolean(l.sheet), n = sheet ? 0 : slim(l) < 0.1 ? 4 : slim(l) > 0.27 ? Math.round(n0 * 1.9) : n0, k = sheet ? 9 - 4 * size : n, u = sheet ? q.U * k : q.T * n, v = (sheet ? q.V * k : q.V * n) * 0.866, scale = sheet ? 1 / k : (TAU * (q.R || 0.1)) / n, a = [v * 1.1547, u + v * 0.57735, u - v * 0.57735]; // the third set never runs through the crossings of the other two: that leaves the six-sided eyes
    const side = [0, 0, 0], h = [0, 0, 0]; for (let i = 0; i < 3; i++) { const w = abs(fr(a[i]) - 0.5), o = (i + 1) % 3, m = (i + 2) % 3; side[i] = (w - wide * 0.5) * scale * 0.866; h[i] = (ramp(0.36, 0.16, abs(fr(a[o]) - 0.5)) - ramp(0.36, 0.16, abs(fr(a[m]) - 0.5))) * high * (sheet ? 0.7 : 1) - 0.003 * clamp(w / (wide * 0.5)) ** 4; }
    return (lo = { q, side, h, sheet, a });
  };
  /** Rims of whole cane: where limbs meet, around the eyes and under the feet. */
  const rim = (o, d, x, y, z) => Math.min(o.sheet ? 9 : o.q.seam - 0.026, eyeNear(P, x, y, z) - 0.024, y - 0.05), hem = (q, x, y, z) => { const { R } = q.limb, l = hypot(q.U, q.V) || 1, a = (q.U / l) * 0.036, b = (q.V / l) * 0.036; return P.value(x + R[0] * a + R[3] * b, y + R[1] * a + R[4] * b, z + R[2] * a + R[5] * b) - 0.016; };
  return {
    pad: 0.04,
    value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (d > 0.06) return Math.min(d - 0.035, eye); if (d < -0.09) return Math.min(-d - 0.05, eye); const o = look(x, y, z); if (o.tusk) return Math.min(d, eye); const shell = (h) => (o.sheet ? d - h - 0.004 : abs(d - h + thick * 0.5) - thick), v = Math.min(...o.side.map((e, i) => softmax(e, shell(o.h[i])))) * 0.8, r = Math.max(rim(o, d, x, y, z), shell(0.006)) * 0.8; let w = Math.min(v, r); if (o.sheet) w = Math.min(w, Math.max(d - 0.006, -hem(o.q, x, y, z)) * 0.8, Math.max(d - 0.004, o.q.seam - 0.05)); return Math.min(w, eye, Math.max(d, y - 0.022)); },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return EYE; const d = P.value(x, y, z), o = look(x, y, z); if (o.tusk) return IVORY; if (rim(o, d, x, y, z) < 0.002 || (o.sheet && (-hem(o.q, x, y, z) < 0.003 || o.q.seam < 0.05))) return [...C.rim, 1.3]; let own = 0, best = 9; o.side.forEach((e, i) => { const v = Math.max(e, o.sheet ? d - o.h[i] : abs(d - o.h[i] + thick * 0.5) - thick); if (v < best) (best = v), (own = i); }); const c = tones[own], w = (fr(o.a[own]) - 0.5) / wide, run = o.a[(own + 1) % 3], grain = noise(w * 26, run * 1.1, own * 7), node = abs(fr(run * 0.31 + 0.37 * own) - 0.5) < 0.018 ? 1 : 0; return [...mix(c.map((v) => v * (0.92 + 0.22 * lines * grain - 0.35 * lines * ramp(0.38, 0.5, abs(w)))), C.rim, node * lines), 1.32]; },
  };
}

// ---- Tiles that never repeat ----
export const RHOMBS = paints([{ fat: '#1f4e79', thin: '#e8c15a', line: '#f6f1e4', arc: '#d9553b' }, { fat: '#c44b2d', thin: '#f0d9b0', line: '#3b1c12', arc: '#2f7f86' }, { fat: '#2f6b4f', thin: '#dfe8c8', line: '#17352a', arc: '#e3a23a' }, { fat: '#f2efe8', thin: '#c9c4ba', line: '#2b2b30', arc: '#7a3f8f' }]);
/** Five sets of parallel lines; wherever two of them cross there is one tile (Nicolaas de Bruijn, 1981). */
function penrose(span) {
  const E = Array.from({ length: 5 }, (_, i) => [cos((TAU * i) / 5), sin((TAU * i) / 5)]), shift = [0.2137, -0.1621, 0.3373, 0.0911, -0.48], tiles = [], N = Math.ceil(span / 2.5) + 2;
  for (let r = 0; r < 5; r++) for (let s = r + 1; s < 5; s++) for (let a = -N; a <= N; a++) for (let b = -N; b <= N; b++) { const D = E[r][0] * E[s][1] - E[r][1] * E[s][0], A = a - shift[r], B = b - shift[s], x = (A * E[s][1] - B * E[r][1]) / D, y = (E[r][0] * B - E[s][0] * A) / D, k = E.map((e, i) => (i === r ? a : i === s ? b : Math.ceil(x * e[0] + y * e[1] + shift[i]))), at = (p, q) => { const m = [...k]; m[r] += p; m[s] += q; return { p: [m.reduce((v, c, i) => v + c * E[i][0], 0), m.reduce((v, c, i) => v + c * E[i][1], 0)], sum: m.reduce((v, c) => v + c, 0) }; }, c = [at(0, 0), at(1, 0), at(1, 1), at(0, 1)], mid = [(c[0].p[0] + c[2].p[0]) / 2, (c[0].p[1] + c[2].p[1]) / 2]; if (hypot(...mid) > span) continue; const fat = s - r === 1 || s - r === 4; tiles.push({ o: c[0].p, u: E[r], v: E[s], D: E[r][0] * E[s][1] - E[r][1] * E[s][0], fat, c, id: tiles.length }); }
  // Every corner has a level from 0 to 3, the same in all tiles that meet there. Circles go around the lowest and the highest ones, so they always close.
  const low = tiles.reduce((m, t) => Math.min(m, ...t.c.map((q) => q.sum)), 1e9); for (const t of tiles) t.ring = t.c.filter((q) => q.sum === low || q.sum === low + 3).map((q) => [...q.p, q.sum === low ? 0.62 : 0.4]);
  const box = new Map(), key = (i, j) => i + 500 + 1000 * (j + 500); for (const t of tiles) { const X = t.c.map((q) => q.p[0]), Y = t.c.map((q) => q.p[1]); for (let i = Math.floor(Math.min(...X)); i <= Math.floor(Math.max(...X)); i++) for (let j = Math.floor(Math.min(...Y)); j <= Math.floor(Math.max(...Y)); j++) { const q = key(i, j); box.has(q) ? box.get(q).push(t) : box.set(q, [t]); } }
  const out = { t: null, a: 0, b: 0, edge: 0, x: 0, y: 0 };
  return (x, y) => { let best = -9; out.t = null; for (const t of box.get(key(Math.floor(x), Math.floor(y))) ?? []) { const X = x - t.o[0], Y = y - t.o[1], a = (X * t.v[1] - Y * t.v[0]) / t.D, b = (t.u[0] * Y - t.u[1] * X) / t.D, m = Math.min(a, b, 1 - a, 1 - b); if (m > best) (best = m), (out.t = t), (out.a = a), (out.b = b); } out.edge = out.t ? best * abs(out.t.D) : 0; out.x = x; out.y = y; return out; };
}
let PLANE = null;
export function tiles(P, at, { size = 0.5, seed = 0, inks, set = {} }) {
  const C = tinted(RHOMBS[seed % 4], inks), find = (PLANE ??= penrose(46)), scale = 17 - 9 * size, joint = 0.02 + 0.09 * (set.joint ?? 0.35), high = 0.022 * (set.high ?? 0.4), arcs = set.arcs ?? 'yes', two = set.relief ?? 'dome', spread = (set.spread ?? 0.3), turn = (set.turn ?? 0) * TAU, ct = cos(turn), st = sin(turn);
  let lx = 1e9, ly = 0, lz = 0, lo = null;
  const look = (x, y, z) => {
    if (x === lx && y === ly && z === lz) return lo; lx = x; ly = y; lz = z; const q = at(x, y, z), l = q.limb; if (l.tusk) return (lo = { q, tusk: true }); const sheet = Boolean(l.sheet), k = sheet ? scale * 0.62 : slim(l) < 0.1 ? scale * 0.5 : slim(l) > 0.27 ? scale * 1.55 : scale, real = sheet ? 1 : TAU * (q.R || 0.1), id = l.id ?? 0, mid = sheet ? 0 : l.full.at(-1) / 2, u0 = (sheet ? q.U : q.T) * k, v0 = (sheet ? q.V : q.V - mid) * k, o = find(u0 * ct - v0 * st + 9 * sin(id * 2.4), u0 * st + v0 * ct + 9 * cos(id * 2.4)), t = o.t; if (!t) return (lo = { q, none: true, sheet });
    let arc = 9; if (arcs === 'yes') for (const [a, b, r] of t.ring) arc = Math.min(arc, abs(hypot(o.x - a, o.y - b) - r));
    return (lo = { q, sheet, fat: t.fat, id: t.id, edge: o.edge, arc, unit: real / k });
  };
  const calm = (o, x, y, z) => ramp(0, 0.05, o.q.seam) * ramp(0.002, 0.035, eyeNear(P, x, y, z)) * (o.sheet ? 0.6 : 1);
  return {
    pad: 0.05,
    value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (d > 0.06 || d < -0.05) return Math.min(d > 0 ? d - 0.035 : d, eye); const o = look(x, y, z); if (o.tusk || o.none) return Math.min(d, eye); const e = o.edge, up = ramp(joint * 0.5, joint * 0.5 + 0.09, e), h = two === 'dome' ? up * (0.55 + 0.45 * ramp(0, 0.45, e)) : two === 'steps' ? up * (o.fat ? 1 : 0.35) : up * (0.25 + 0.75 * hash(o.id, 2)), r = arcs === 'yes' ? 0.35 * ramp(0.09, 0.04, o.arc) * up : 0; return Math.min((d - high * calm(o, x, y, z) * Math.min(1, o.unit * 14) * (h + r)) * 0.8, eye); },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return EYE; const o = look(x, y, z); if (o.tusk) return IVORY; if (o.none || o.edge < joint * 0.5) return [...C.line, 0]; if (o.arc < 0.066) return [...C.arc, 1.42]; const c = o.fat ? C.fat : C.thin; return [...c.map((v) => v * (1 - spread * 0.55 + spread * 1.1 * hash(o.id, 6))), 1.42]; },
  };
}
