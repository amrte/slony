// "With four parameters I can fit an elephant, and with five I can make him wiggle his trunk." (John von Neumann)
// Any closed line is a sum of turning circles. Here every layer of the elephant is drawn with more circles than the one outside it.
import { noise } from './relief.js';
import { lin, tinted } from './tint.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const LAYERS = [{ many: '#f0d9b0', few: '#5a2f1c', side: '#c99a5e', eye: '#1b1310' }, { many: '#fff4d6', few: '#e4572e', side: '#f3a712', eye: '#29335c' }, { many: '#e8f1f2', few: '#13293d', side: '#247ba0', eye: '#0a0f16' }, { many: '#f5efe6', few: '#2b2b2f', side: '#c8b89a', eye: '#b3261e' }].map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, lin(v)])));

/** The elephant of Mayer, Khairy and Howard (2010): four complex numbers, and a fifth for the eye and for the trunk. */
export function neumann(t, wiggle = 0) {
  const x = 50 * Math.sin(t) + 18 * Math.sin(2 * t) + 12 * Math.cos(3 * t) - 14 * Math.cos(5 * t), y = -60 * Math.cos(t) - 30 * Math.sin(t) + 8 * Math.sin(2 * t) - 10 * Math.sin(3 * t);
  // The fifth number bends everything in front of the head round an arc, so that the trunk keeps its thickness
  const far = y - 38, k = (wiggle * 1.6) / 50; if (far <= 0 || Math.abs(k) < 1e-4) return [y, -x]; const a = k * far, h = -x - 4; return [38 + Math.sin(a) / k - h * Math.sin(a), 4 + (1 - Math.cos(a)) / k + h * Math.cos(a)];
}
/** The circles of a closed line: how fast each turns, how large it is and where it begins. The largest first. */
export function circles(line) {
  const n = line.length, out = []; for (let k = -90; k <= 90; k++) { let a = 0, b = 0; for (let i = 0; i < n; i++) { const w = (-TAU * k * i) / n, c = Math.cos(w), s = Math.sin(w); a += line[i][0] * c - line[i][1] * s; b += line[i][0] * s + line[i][1] * c; } out.push([k, a / n, b / n]); }
  const still = out.find((q) => q[0] === 0); return [still, ...out.filter((q) => q !== still).sort((p, q) => Math.hypot(q[1], q[2]) - Math.hypot(p[1], p[2]))];
}
/** The line that the first n circles draw. */
export const drawn = (list, n, steps = 420) => Array.from({ length: steps }, (_, i) => { let x = list[0][1], y = list[0][2]; for (let j = 1; j <= n && j < list.length; j++) { const [k, a, b] = list[j], w = (TAU * k * i) / steps, c = Math.cos(w), s = Math.sin(w); x += a * c - b * s; y += a * s + b * c; } return [x, y]; });

/** The outline of a solid seen from the side, walked round once at an even pace. */
function outline(P) {
  const e = 0.017, lo = [P.lo[0] - 3 * e, -3 * e], n = [Math.ceil((P.hi[0] - lo[0]) / e) + 4, Math.ceil((P.hi[1] - lo[1]) / e) + 4], f = new Float32Array(n[0] * n[1]), dz = 0.035;
  for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) { const x = lo[0] + i * e, y = lo[1] + j * e; let d = 9; if (y >= 0) for (let z = P.lo[2]; z <= P.hi[2]; ) { const v = P.value(x, y, z); d = Math.min(d, v); if (d < -0.03) break; z += Math.max(dz, Math.min(v * 0.7, 0.3)); } else d = -y + 0.001; f[i + n[0] * j] = d; }
  // Marching squares: short pieces with their inside on the left, then tied together
  const next = new Map(), key = (p) => `${Math.round(p[0] * 1e5)},${Math.round(p[1] * 1e5)}`; for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const c = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], v = c.map(([a, b]) => f[a + n[0] * b]), cut = []; for (let k = 0; k < 4; k++) { const a = v[k], b = v[(k + 1) % 4]; if (a < 0 !== b < 0) { const t = a / (a - b), p = c[k], q = c[(k + 1) % 4], flip = p[0] > q[0] || p[1] > q[1], s = flip ? 1 - t : t, P0 = flip ? q : p, Q0 = flip ? p : q; cut.push({ p: [lo[0] + (P0[0] + (Q0[0] - P0[0]) * s) * e, lo[1] + (P0[1] + (Q0[1] - P0[1]) * s) * e], out: a < 0 }); } }
    for (let k = 0; k < cut.length; k++) if (cut[k].out) { const to = cut[(k + 1) % cut.length]; next.set(key(cut[k].p), [cut[k].p, to.p]); }
  }
  let best = []; while (next.size) { const [k0] = next.keys(), loop = []; let k = k0; while (next.has(k)) { const [p, q] = next.get(k); next.delete(k); loop.push(p); k = key(q); } if (loop.length > best.length) best = loop; }
  const run = [0]; for (let i = 0; i < best.length; i++) { const a = best[i], b = best[(i + 1) % best.length]; run.push(run[i] + Math.hypot(a[0] - b[0], a[1] - b[1])); } const all = run.at(-1), out = []; for (let i = 0, k = 0; i < 512; i++) { const s = (all * i) / 512; while (run[k + 1] < s) k++; const a = best[k], b = best[(k + 1) % best.length], t = (s - run[k]) / (run[k + 1] - run[k] || 1); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return out;
}
/** Turned so that it rests on two points of the floor with its weight between them. */
function level2(line) {
  const low = [], sorted = [...line].sort((a, b) => a[0] - b[0]); for (const p of sorted) { while (low.length > 1) { const a = low.at(-2), b = low.at(-1); if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) <= 0) low.pop(); else break; } low.push(p); }
  let area = 0, mx = 0; for (let i = 0; i < line.length; i++) { const a = line[i], b = line[(i + 1) % line.length], c = a[0] * b[1] - b[0] * a[1]; area += c; mx += (a[0] + b[0]) * c; } mx /= 3 * area; const k = Math.max(1, low.findIndex((p) => p[0] > mx)), a = low[k - 1], b = low[k], t = -Math.atan2(b[1] - a[1], b[0] - a[0]); return [Math.cos(t), Math.sin(t)];
}
/** Distance to a closed line, below 0 inside; laid out on a grid once. */
function sheet(line, lo, hi) {
  const e = 0.016, n = [0, 1].map((a) => Math.ceil((hi[a] - lo[a]) / e) + 2), g = new Float32Array(n[0] * n[1]), m = line.length;
  for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) { const x = lo[0] + i * e, y = lo[1] + j * e; let d = 1e9, wind = 0; for (let k = 0; k < m; k++) { const a = line[k], b = line[k + 1 === m ? 0 : k + 1], ex = b[0] - a[0], ey = b[1] - a[1], wx = x - a[0], wy = y - a[1], t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-9)), qx = wx - ex * t, qy = wy - ey * t, q = qx * qx + qy * qy; if (q < d) d = q; if (a[1] <= y !== b[1] <= y) { const s = ex * wy - ey * wx; if (b[1] > a[1] ? s > 0 : s < 0) wind += b[1] > a[1] ? 1 : -1; } } g[i + n[0] * j] = Math.sqrt(d) * (wind ? -1 : 1); }
  return (x, y) => { const u = clamp((x - lo[0]) / e, 0, n[0] - 1.001), v = clamp((y - lo[1]) / e, 0, n[1] - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, q = i + n[0] * j; return (g[q] * (1 - a) + g[q + 1] * a) * (1 - b) + (g[q + n[0]] * (1 - a) + g[q + n[0] + 1] * a) * b; };
}
export function fourier(P, at, { size = 0.5, seed = 0, inks, set = {}, draft }) {
  const C = tinted(LAYERS[seed % 4], inks), own = (set.figure ?? 'own') === 'own', count = Math.round(set.layers ?? 7), most = Math.round(set.circles ?? 40), h = (0.035 + 0.06 * size), shrink = 0.06 + 0.8 * (set.taper ?? 0.6), round = 0.004 + 0.02 * (set.edge ?? 0.3);
  let line, eye; if (own) { line = outline(P); const e = P.eyes[0]; eye = e ? [e.c[0], e.c[1]] : null; } else {
    const free = Array.from({ length: 512 }, (_, i) => neumann((TAU * i) / 512, set.wiggle ?? 0)), [tc, ts] = level2(free), lie = ([x, y]) => [x * tc - y * ts, x * ts + y * tc], raw = free.map(lie), low = Math.min(...raw.map((p) => p[1])) + 3.5, k = 1.75 / (Math.max(...raw.map((p) => p[1])) - low), mid = (Math.min(...raw.map((p) => p[0])) + Math.max(...raw.map((p) => p[0]))) / 2, to = (p) => [(p[0] - mid) * k, (p[1] - low) * k]; line = raw.map(to); eye = to(lie([20, 20])); }
  const list = circles(line), total = own ? most : Math.min(most, 10), c0 = [list[0][1], list[0][2]];
  // In the middle all circles, at the sides only the first two
  const plates = Array.from({ length: count }, (_, i) => { const t = count > 1 ? i / (count - 1) : 0, n = Math.max(2, Math.round(2 * (total / 2) ** ((1 - t) ** 1.15))), s = 1 - shrink * t ** 1.5; return { n, t, s, line: drawn(list, n).map((p) => [c0[0] + (p[0] - c0[0]) * s, c0[1] + (p[1] - c0[1]) * s]) }; });
  const lo = [1e9, -0.02], hi = [-1e9, -1e9]; for (const p of plates) for (const q of p.line) (lo[0] = Math.min(lo[0], q[0])), (hi[0] = Math.max(hi[0], q[0])), (hi[1] = Math.max(hi[1], q[1])); lo[0] -= 0.06; hi[0] += 0.06; hi[1] += 0.06;
  for (const p of plates) p.far = sheet(p.line, lo, hi); const wide = h * (count - 0.5), pierce = (x, y) => (eye ? 0.032 - Math.hypot(x - eye[0], y - eye[1]) : -9);
  // On the outermost plate the machine itself is drawn: its first two circles, their arms and the point that draws
  const last = plates.at(-1), arms = []; { let p = c0; for (const [k, a, b] of list.slice(1, 3)) { const w = TAU * k * 0.11, r = Math.hypot(a, b) * last.s, e = [p[0] + (a * Math.cos(w) - b * Math.sin(w)) * last.s, p[1] + (a * Math.sin(w) + b * Math.cos(w)) * last.s]; arms.push({ p, r, e }); p = e; } }
  const inlay = (x, y) => { let d = 9; for (const { p, r, e } of arms) { d = Math.min(d, Math.abs(Math.hypot(x - p[0], y - p[1]) - r) - 0.0045); const ex = e[0] - p[0], ey = e[1] - p[1], t = clamp(((x - p[0]) * ex + (y - p[1]) * ey) / (ex * ex + ey * ey || 1)); d = Math.min(d, Math.hypot(x - p[0] - ex * t, y - p[1] - ey * t) - 0.0065, Math.hypot(x - e[0], y - e[1]) - 0.017); } return d; };
  /** Which layer: the middle one lies on both sides of 0. */
  const level = (z) => clamp(Math.round(Math.abs(z) / h), 0, count - 1), slab = (i, z) => Math.abs(Math.abs(z) - i * h) - h / 2, soft = (a, b) => { const u = Math.max(a + round, 0), v = Math.max(b + round, 0); return Math.min(Math.max(a, b) + round, 0) + Math.hypot(u, v) - round; };
  return {
    pad: 0.02, box: { lo: [lo[0], 0, -wide - 0.02], hi: [hi[0], hi[1], wide + 0.02] }, wheels: { list: list.slice(0, total + 1), z: wide + 0.05, wiggle: own ? 0 : 1 },
    value: (x, y, z) => { const i = level(z); let v = 9; for (let k = Math.max(0, i - 1); k <= Math.min(count - 1, i + 1); k++) v = Math.min(v, k === i ? soft(plates[k].far(x, y), slab(k, z)) : soft(plates[k].far(x, y), slab(k, z) - (k < i ? 0.0015 : 0.0015))); if (count > 1 && i === count - 1 && v > -0.02) v += 0.0045 * clamp(-inlay(x, y) / 0.003); return Math.max(v, pierce(x, y)); },
    tint: (x, y, z) => {
      const i = level(Math.abs(z) - 0.002), p = plates[i], d = p.far(x, y), grain = 0.5 + 0.5 * noise(x * 3 + i * 7, y * 34, i * 5), base = mix(C.many, C.few, p.t); if (pierce(x, y) > -0.008) return [...C.eye, 1.3];
      if (count > 1 && i === count - 1 && d < -round && inlay(x, y) < 0) return [...C.many, 1.3];
      return [...mix(d > -round * 0.8 ? C.side : base, [0, 0, 0], 0.13 * grain), 1.3];
    },
  };
}
