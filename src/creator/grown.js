// More crafts: some are grown by the same rules as in nature, some are made the way a workshop in Agra or New York made them.
import { noise, rough, cells, near as nearest, hash } from './relief.js';
import { ALL } from './extras.js';
import { tinted } from './tint.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, L = Object.fromEntries(ALL.map((n, i) => [n, i]));
const lin = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dim = (a, k, w = 0) => [a[0] * k, a[1] * k, a[2] * k, w], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const softly = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)); return Math.min(a, b) - (h * h) / (4 * k); };
const wall = (P, x, y, z, e) => { const g = P.grad(x, y, z, e), l = Math.hypot(...g) || 1; return g.map((v) => v / l); };
const paint = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v.map(lin) : lin(v)]));

/* ---------- Coral: two substances that spread at different speeds draw these lines by themselves (Turing, 1952) ---------- */
export const REEF = [paint({ top: '#e2875a', rim: '#f3c08c', deep: '#3d6f55' }), paint({ top: '#efe4cc', rim: '#fbf5e6', deep: '#a88a66' }), paint({ top: '#8d63b8', rim: '#cfa6e0', deep: '#2f5d6b' }), paint({ top: '#1a1a1e', rim: '#2c2c33', deep: '#efe8d8' })];
/** The roomiest place inside the body. */
const belly = (P, at) => { let best = [9, [0, 1, 0]]; for (let x = P.lo[0]; x < P.hi[0]; x += 0.05) for (let y = 0.2; y < P.hi[1]; y += 0.05) { const d = P.value(x, y, 0) + 0.02 * Math.abs(x - P.mid[0]); if (d < best[0] && at(x, y, 0).limb.part === L.body) best = [d, [x, y, 0]]; } return best[1]; };
export function coral(P, at, { size = 0.5, seed = 0, inks, set = {} }) {
  const wave = 0.085 + 0.075 * size, g = wave / 5.1, tone = tinted(REEF[seed % 4], inks), bold = 0.3 + 1.4 * (set.high ?? 0.5), ink = seed % 4 === 3, n = P.lo.map((v, i) => Math.ceil((P.hi[i] - v) / g) + 7), lo = P.lo.map((v) => v - 3 * g), id = new Int32Array(n[0] * n[1] * n[2]).fill(-1), spots = [];
  // Only a thin layer around the skin takes part
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) if (Math.abs(P.value(lo[0] + i * g, lo[1] + j * g, lo[2] + k * g)) < 1.95 * g) { id[i + n[0] * (j + n[1] * k)] = spots.length; spots.push(i + n[0] * (j + n[1] * k)); }
  const N = spots.length, side = new Int32Array(6 * N), step = [1, -1, n[0], -n[0], n[0] * n[1], -n[0] * n[1]];
  for (let q = 0; q < N; q++) for (let s = 0; s < 6; s++) { const o = id[spots[q] + step[s]]; side[6 * q + s] = o < 0 ? q : o; }
  let u = new Float32Array(N); for (let q = 0; q < N; q++) u[q] = hash(spots[q], seed, 3) - 0.5;
  const spread = (first, times) => { let a = first, b = new Float32Array(N); for (let t = 0; t < times; t++) { for (let q = 0, s = 0; q < N; q++, s += 6) b[q] = a[q] * 0.5 + (a[side[s]] + a[side[s + 1]] + a[side[s + 2]] + a[side[s + 3]] + a[side[s + 4]] + a[side[s + 5]]) / 12; [a, b] = [b, a]; if (b === first) b = new Float32Array(N); } return a; };
  // What is close helps, what is a little farther away hinders
  for (let round = 0; round < 30; round++) { const a = spread(u, 4), b = spread(a, 12), out = new Float32Array(N); for (let q = 0; q < N; q++) out[q] = a[q] - b[q]; let m = 0, s = 0; for (let q = 0; q < N; q++) m += out[q] / N; for (let q = 0; q < N; q++) s += (out[q] - m) ** 2 / N; s = 1.6 / Math.sqrt(s || 1); for (let q = 0; q < N; q++) out[q] = Math.tanh((out[q] - m) * s); u = out; }
  u = spread(u, 2);
  const read = (x, y, z) => { const X = (x - lo[0]) / g, Y = (y - lo[1]) / g, Z = (z - lo[2]) / g, i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z), a = X - i, b = Y - j, c = Z - k; let s = 0, w = 0; for (let m = 0; m < 8; m++) { const I = i + (m & 1), J = j + ((m >> 1) & 1), K = k + (m >> 2); if (I < 0 || J < 0 || K < 0 || I >= n[0] || J >= n[1] || K >= n[2]) continue; const o = id[I + n[0] * (J + n[1] * K)]; if (o < 0) continue; const v = (m & 1 ? a : 1 - a) * ((m >> 1) & 1 ? b : 1 - b) * (m >> 2 ? c : 1 - c); s += v * u[o]; w += v; } return w > 0.02 ? s / w : 0; };
  const slope = (x, y, z) => { const e = g * 0.8, q = [read(x + e, y, z) - read(x - e, y, z), read(x, y + e, z) - read(x, y - e, z), read(x, y, z + e) - read(x, y, z - e)], l = Math.hypot(...q) || 1; return [q.map((v) => v / l), l]; };
  /** The little walls that stand across the ridges of a brain coral. */
  const teeth = (x, y, z) => { const [q] = slope(x, y, z), f = 1.5 / (wave * 0.17); let s = 0; for (let j = -2; j <= 2; j++) { const t = j * wave * 0.085; s += noise((x + q[0] * t) * f, (y + q[1] * t) * f, (z + q[2] * t) * f); } return s / 5; };
  const plain = (q) => (q.limb.tusk ? 1 : 0), eye = (x, y, z) => { let m = 9; for (const e of P.eyes) m = Math.min(m, Math.hypot(x - e.c[0], y - e.c[1], z - e.c[2]) - e.r * 1.5); return m; };
  return {
    pad: 0.05,
    value: (x, y, z) => {
      const d = P.value(x, y, z); if (Math.abs(d) > 0.08) return d - 0.03; const q = at(x, y, z), bead = P.bead(x, y, z), calm = ramp(-0.01, 0.03, eye(x, y, z)) * (1 - plain(q)) * ramp(0.0, 0.03, y); if (calm <= 0) return Math.min(d, bead);
      const v = read(x, y, z), high = wave * (ink ? 0.09 : 0.3) * bold, top = ramp(-0.75, 0.55, v), groove = ink ? 0 : 0.2 * ramp(0.72, 0.98, v), t = ink ? 0 : (teeth(x, y, z) - 0.5) * 0.72 * (set.teeth ?? 0.5) * (1 - 0.5 * top);
      return Math.min((d - high * calm * (q.limb.sheet ? Math.max(0.04, (top - groove + t) * 0.8) : top - groove + t - 0.35)) * 0.8, bead);
    },
    tint: (x, y, z) => {
      if (P.bead(x, y, z) < 0.004) return [0.012, 0.01, 0.01, 1.5]; const q = at(x, y, z); if (plain(q)) return ink ? dim(tone.deep, 1, 1.5) : [0.72, 0.62, 0.46, 0.08];
      const v = read(x, y, z), t = ramp(-0.35, 0.3, v); if (ink) return dim(mix(tone.deep, tone.top, ramp(-0.12, 0.12, v)), 1, 1.5);
      const c = mix(tone.deep, mix(tone.top, tone.rim, ramp(0.55, 0.95, v)), t); return dim(c, (0.72 + 0.5 * teeth(x, y, z)) * (0.92 + 0.16 * noise(x * 4, y * 4, z * 4)), 0.05);
    },
  };
}

/* ---------- A tree that grows until it fills the elephant ---------- */
export const SEASON = [
  { name: 'spring', leaves: ['#7fa33a', '#a6bf4e', '#5e8a30'], bark: '#5a4633', many: 1 }, { name: 'blossom', leaves: ['#f3c3cf', '#e99bb3', '#fbe6ea'], bark: '#4b3a33', many: 1 },
  { name: 'autumn', leaves: ['#d9772b', '#c2452a', '#e5ab3c'], bark: '#4d3b2c', many: 0.9 }, { name: 'winter', leaves: ['#ffffff'], bark: '#6b5a48', many: 0 }].map((s) => ({ ...s, leaves: s.leaves.map(lin), bark: lin(s.bark) }));
export function tree(P, at, { size = 0.5, seed = 0, inks, set = {} }) {
  const S = { ...tinted(SEASON[seed % 4], inks) }; S.many = set.leaves ?? S.many; const grand = 0.55 + 0.9 * (set.leaf ?? 0.5), rnd = (i, j) => hash(i, j, 31 + 7 * Math.floor(seed / 4)), span = P.hi.map((v, i) => v - P.lo[i]), food = [], step = 0.03;
  // Space that is still free pulls the branches towards it (Runions, Lane and Prusinkiewicz, 2007)
  const put = (v) => food.push({ v, d: 9, n: -1, on: true });
  for (let i = 0; i < 60000 && food.length < 3600; i++) { const v = [0, 1, 2].map((a) => P.lo[a] + rnd(i, a) * span[a]), d = P.value(...v); if (d > -0.012 || d < -0.3 || (d < -0.09 && rnd(i, 4) > 0.22)) continue; put(v); }
  P.sheets.forEach((l, e) => { for (let i = 0; i < 900; i++) { const u = (rnd(i, 41 + e) - 0.5) * 2.5 * l.a, w = (rnd(i, 51 + e) - 0.5) * 2.5 * l.a; let v = null, low = -0.004; for (let t = -0.4; t <= 0.4; t += 0.012) { const c = [0, 1, 2].map((m) => l.c[m] + u * l.R[m] + w * l.R[3 + m] + t * l.a * l.R[6 + m]), d = P.value(...c); if (d < low && d > -0.05) (low = d), (v = c); } if (v) put(v); } });
  for (const e of P.eyes) for (let i = 0; i < 6; i++) put(e.c.map((v, k) => v - e.n[k] * (0.012 + 0.03 * i)));
  const nodes = [], kids = [], up = [], add = (p, from) => { nodes.push(p); up.push(from); kids.push(0); if (from >= 0) kids[from]++; const i = nodes.length - 1; for (const f of food) if (f.on) { const d = Math.hypot(f.v[0] - p[0], f.v[1] - p[1], f.v[2] - p[2]); if (d < f.d && (d < 0.05 || (d < 0.6 && [0.25, 0.5, 0.75].every((t) => P.value(p[0] + (f.v[0] - p[0]) * t, p[1] + (f.v[1] - p[1]) * t, p[2] + (f.v[2] - p[2]) * t) < 0.004)))) (f.d = d), (f.n = i); if (f.d < 0.034) f.on = false; } return i; };
  for (const f of P.feet) for (let i = 0; i < 3; i++) { const a = i * 2.1 + f[0]; add([f[0] + 0.045 * Math.cos(a), 0.012, f[2] + 0.045 * Math.sin(a)], -1); }
  const last = new Map();
  for (let round = 0; round < 260; round++) {
    const pull = new Map(); for (const f of food) if (f.on && f.d < 0.5) { const p = nodes[f.n], q = pull.get(f.n) ?? [0, 0, 0]; for (let a = 0; a < 3; a++) q[a] += (f.v[a] - p[a]) / f.d; pull.set(f.n, q); }
    let grown = 0; for (const [i, q] of pull) { const o = up[i] >= 0 ? nodes[up[i]] : null, w = o ? nodes[i].map((v, a) => (v - o[a]) / step) : [0, 1, 0], v = q.map((x, a) => x / (Math.hypot(...q) || 1) + 0.35 * w[a] + 0.35 * (hash(i, a, 77) - 0.5)), l = Math.hypot(...v) || 1, p = nodes[i].map((x, a) => x + (v[a] / l) * step), was = last.get(i), out = P.value(...p); if (out > -0.012 && out < 0.03) { const n = wall(P, ...p, 0.012); for (let a = 0; a < 3; a++) p[a] -= n[a] * (out + 0.013); } if (P.value(...p) > -0.004 || (was && was.some((r) => Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2]) < step * 0.5))) { for (const f of food) if (f.on && f.n === i && was) { f.stuck = (f.stuck ?? 0) + 1; if (f.stuck > 3) f.on = false; } if (!was) last.set(i, [p]); if (P.value(...p) > -0.004) continue; if (was) continue; } last.set(i, [...(was ?? []), p]); add(p, i); grown++; }
    if (!grown) break;
  }
  // The pipe rule: a branch is as thick as everything that hangs on it needs
  const tip = 0.0078 + 0.003 * size, e = 2.35, flow = new Float64Array(nodes.length); for (let i = nodes.length - 1; i >= 0; i--) { if (!kids[i]) flow[i] = tip ** e; if (up[i] >= 0) flow[up[i]] += flow[i]; }
  const fat = (i) => Math.min(0.085, flow[i] ** (1 / e)) * (0.8 + 0.5 * size), B = 0.055, reach = 0.032, box = new Map(), key = (a, b, c) => a + 512 + 1024 * (b + 512 + 1024 * (c + 512)), into = (o, lo, hi) => { for (let a = Math.floor((lo[0] - reach) / B); a <= Math.floor((hi[0] + reach) / B); a++) for (let b = Math.floor((lo[1] - reach) / B); b <= Math.floor((hi[1] + reach) / B); b++) for (let c = Math.floor((lo[2] - reach) / B); c <= Math.floor((hi[2] + reach) / B); c++) { const k = key(a, b, c); box.has(k) ? box.get(k).push(o) : box.set(k, [o]); } };
  for (let i = 0; i < nodes.length; i++) if (up[i] >= 0) { const a = nodes[up[i]], b = nodes[i], ra = up[up[i]] >= 0 ? Math.min(fat(up[i]), fat(i) * 1.6) : fat(up[i]) * 1.5, rb = fat(i), r = Math.max(ra, rb); into({ a, b, ra, rb }, a.map((v, k) => Math.min(v, b[k]) - r), a.map((v, k) => Math.max(v, b[k]) + r)); }
  // Leaves sit at the ends and look outwards
  for (let i = 0; i < nodes.length; i++) { if (!S.many || flow[i] > tip ** e * 3.2) continue; for (let j = 0; j < 2; j++) { if (rnd(i, 60 + j) > S.many * 0.8 || P.eyes.some((q) => Math.hypot(q.c[0] - nodes[i][0], q.c[1] - nodes[i][1], q.c[2] - nodes[i][2]) < 0.1)) continue; const p = nodes[i], n = wall(P, ...p, 0.03), d = P.value(...p); if (d < -0.085 || at(...p).limb.tusk || (at(...p).limb.part === L.legs && rnd(i, 66) < 0.75)) continue; let t = [rnd(i, 70 + j) - 0.5, rnd(i, 80 + j) - 0.7, rnd(i, 90 + j) - 0.5]; const m = dot(t, n); t = t.map((v, k) => v - m * n[k] + 0.3 * n[k]); const l = Math.hypot(...t) || 1; t = t.map((v) => v / l); let s = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]; const e2 = Math.hypot(...s); if (e2 < 0.3) continue; s = s.map((v) => v / e2); const h = grand * (S.name === 'blossom' ? 0.026 : 0.034) * (0.8 + 0.5 * rnd(i, 95 + j)), c = p.map((v, k) => v + t[k] * h * 0.85 + n[k] * 0.004), q = { leaf: true, c, t, s, n: [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], h, k: Math.floor(rnd(i, 99 + j) * S.leaves.length) }; into(q, c.map((v) => v - h * 1.2), c.map((v) => v + h * 1.2)); } }
  const hit = { d: 9, leaf: null, r: 0 };
  const field = (x, y, z) => {
    let wood = reach, leaf = reach, own = null, r = 0; for (const o of box.get(key(Math.floor(x / B), Math.floor(y / B), Math.floor(z / B))) ?? []) {
      if (o.leaf) { const v = [x - o.c[0], y - o.c[1], z - o.c[2]]; if (dot(v, v) > (o.h * 1.15 + leaf) ** 2) continue; const a = dot(v, o.t) / o.h, b = dot(v, o.s) / o.h, c = dot(v, o.n) - o.h * 0.22 * (b * b - 0.4 * a * a); const w = S.name === 'blossom' ? Math.hypot(a, b) - 0.8 - 0.16 * Math.cos(5 * Math.atan2(b, a)) : Math.max(Math.abs(b) - 0.56 * (1 - a * a) * (1 - 0.25 * a), Math.abs(a) - 1), d = Math.max(w * o.h * 0.75, Math.abs(c) - 0.0058); if (d < leaf) (leaf = d), (own = o); }
      else { const ex = o.b[0] - o.a[0], ey = o.b[1] - o.a[1], ez = o.b[2] - o.a[2], wx = x - o.a[0], wy = y - o.a[1], wz = z - o.a[2], t = clamp((wx * ex + wy * ey + wz * ez) / (ex * ex + ey * ey + ez * ez || 1e-9)), R = o.ra + (o.rb - o.ra) * t, u = wx - ex * t, v = wy - ey * t, w = wz - ez * t, far = u * u + v * v + w * w; if (far > (wood + R + 0.012) ** 2) continue; const d = Math.sqrt(far) - R; if (d < wood) r = R; wood = softly(wood, d, 0.012); }
    }
    hit.d = Math.min(wood, leaf); hit.leaf = leaf < wood ? own : null; hit.r = r; return hit;
  };
  const tusk = (x, y, z) => { const d = P.value(x, y, z); return d < 0.05 && at(x, y, z).limb.tusk ? d : 9; };
  return {
    pad: 0.06,
    value: (x, y, z) => { const out = P.value(x, y, z); if (out > 0.075) return out - 0.04; const h = field(x, y, z), bark = h.leaf || h.d > 0.03 ? 0 : 0.1 * Math.min(0.05, h.r) * (rough(x * 55, y * 22, z * 55) - 0.45) * 2; return Math.min(h.d + bark, P.bead(x, y, z), tusk(x, y, z)); },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return [0.015, 0.01, 0.01, 1.5]; if (tusk(x, y, z) < 0.004) return [0.74, 0.66, 0.5, 0.1]; const h = field(x, y, z); if (h.leaf) { const v = [x - h.leaf.c[0], y - h.leaf.c[1], z - h.leaf.c[2]], b = Math.abs(dot(v, h.leaf.s)) / h.leaf.h, a = dot(v, h.leaf.t) / h.leaf.h; return S.name === 'blossom' ? dim(mix(lin('#c0405f'), S.leaves[h.leaf.k], ramp(0.05, 0.45, Math.hypot(a, b))), 1, 0.05) : dim(S.leaves[h.leaf.k], (b < 0.07 ? 1.25 : 0.85 + 0.25 * noise(x * 40, y * 40, z * 40)), 0.06); } return dim(S.bark, 0.55 + 0.9 * rough(x * 40, y * 16, z * 40), 0.02); },
  };
}

/* ---------- Soapstone from Agra: lace cut out of one stone, with a calf inside ---------- */
export const STONE = [paint({ a: '#d8b98c', b: '#b98a58', vein: '#8a5f3c' }), paint({ a: '#9fb79a', b: '#6f927a', vein: '#cfdcc4' }), paint({ a: '#eeeae2', b: '#dcd6ca', vein: '#b9b2a6' }), paint({ a: '#b9807a', b: '#8f544f', vein: '#e2b9ae' })];
export function lace(P, at, { size = 0.5, seed = 0, inks, set = {} }, tile) {
  const S = tinted(STONE[seed % 4], inks), inlay = (set.flowers ?? (seed % 4 === 2 ? 'inlaid' : 'carved')) === 'inlaid', young = set.calf ?? 0.9, deep = 0.2 + 1.6 * (set.deep ?? 0.5), thick = 0.05, N = Math.round(13 - 6 * size), G = tinted(paint({ ground: '#eeeae2', deep: '#dcd6ca', petals: ['#b3322b', '#d98a2b', '#2f4f9e', '#7a3f8f'], leaf: '#3f7a4a', band: '#22201f' }), inks);
  // The calf stands on the floor of the belly, right under the middle
  const k = 0.42, m = belly(P, at); let floor = m[1]; while (floor > 0.05 && P.value(m[0], floor, m[2]) < -thick * 1.05) floor -= 0.005; let roof = m[1]; while (roof < 3 && P.value(m[0], roof, m[2]) < -thick * 1.2) roof += 0.005;
  const K = Math.max(0.02, Math.min(k, ((roof - floor) * 0.92) / P.hi[1]) * (0.35 + 0.72 * young)), calf = (x, y, z) => { if (young < 0.02) return 0.1; const X = (x - m[0]) / K + P.mid[0], Y = (y - floor + 0.012) / K, Z = (z - m[2]) / K; return X < P.lo[0] - 0.2 || X > P.hi[0] + 0.2 || Y > P.hi[1] + 0.2 || Math.abs(Z) > 1.2 ? 0.1 : Math.max(P.value(X, Math.max(Y, 0.002), Z), -Y - 0.06) * K; };
  const hollow = (d, q) => Math.max(d + thick, q.limb.part === L.body ? 0.055 - q.seam : 0.05);
  /** Hexagons with a small star in every corner between them, cut straight through towards the spine. */
  const holes = (q) => {
    const l = q.limb; if (l.part !== L.body || q.S < 0.03 || q.S > l.long - 0.03) return 9; const s = (TAU * q.R) / N, u = q.T * N, v = (q.V * N) / 0.866, row = Math.round(v); let best = 9; for (const j of [row - 1, row, row + 1]) { const X = u - Math.round(u - (j & 1) * 0.5) - (j & 1) * 0.5, Y = (v - j) * 0.866, r = Math.hypot(X, Y), a = Math.atan2(Y, X); best = Math.min(best, (r - 0.35 - 0.045 * Math.cos(6 * a)) * s); }
    return Math.max(best, 0.075 - q.seam);
  };
  const relief = (q) => { const l = q.limb; if (l.tusk || l.part === L.body) return null; if (l.sheet) { const r = q.S / l.a, A = q.T * 18, w = Math.abs(A - Math.round(A)), t = clamp((r - 0.16) / 0.4); return { wire: Math.min(Math.abs(r - 0.14) * l.a, r > 0.14 && r < 0.58 ? Math.abs(w - 0.42 * Math.sin(Math.PI * clamp(t * 0.9 + 0.05)) ** 0.6) * ((TAU * q.S) / 18) : 9, Math.abs(r - 0.62) * l.a, r > 0.62 ? Math.abs(((q.T * 60) % 1 + 1) % 1 - 0.5) * ((TAU * q.S) / 60) + 0.004 : 9), c: r < 0.14 ? G.petals[1] : r < 0.58 && w < 0.42 * Math.sin(Math.PI * clamp(t * 0.9 + 0.05)) ** 0.6 ? G.petals[0] : G.ground, own: r < 0.58 && w < 0.42 * Math.sin(Math.PI * clamp(t * 0.9 + 0.05)) ** 0.6 }; }
    const n = l.part === L.head ? 4 : l.part === L.legs ? 3 : 3, s = (TAU * q.R) / n, u = q.T * n, v = q.V * n, row = Math.floor(v), x = u + (((row % 2) + 2) % 2) * 0.5, col = Math.floor(x); return tile(x - col - 0.5, v - row - 0.5, s, (((col % n) + n) % n) * 2); };
  return {
    pad: 0.02,
    value: (x, y, z) => {
      const d = P.value(x, y, z); if (d > 0.05) return d; const q = at(x, y, z), bead = P.bead(x, y, z), h = holes(q), cut = d > -thick - 0.02 ? h : 9; let v = d;
      // A raised rim around every opening, and shallow flowers on head, legs and ears
      if (h < 0.05 && h > -0.03) v -= 0.0065 * ramp(0.022, 0.008, Math.abs(h - 0.012)); else { const p = d > -0.03 ? relief(q) : null; if (p && !inlay) v += deep * (0.0085 * ramp(0.012, 0.004, p.wire) - 0.004 * (p.own ? 1 : 0)); }
      const shell = Math.max(v, -hollow(d, q), -cut); return Math.min(shell, Math.max(calf(x, y, z), -9), bead);
    },
    tint: (x, y, z) => {
      if (P.bead(x, y, z) < 0.004) return [0.02, 0.012, 0.01, 1.5];
      const X = x + 0.15 * noise(x * 3, y * 3, z * 3), f = rough(X * 3.1, y * 3.1 + X, z * 3.1), vein = ramp(0.05, 0.0, Math.abs(rough(X * 2.2 + 7, y * 2.2 - X, z * 2.2) - 0.47)), c = mix(mix(S.a, S.b, f), S.vein, 0.5 * vein * (inlay ? 0.6 : 1));
      const d = P.value(x, y, z), p = inlay && d > -0.02 ? relief(at(x, y, z)) : null; if (p && p.own && p.wire > 0.002) return dim(p.c, 0.75 + 0.5 * noise(x * 30, y * 30, z * 30), 1.5);
      if (d < -thick * 0.9 && calf(x, y, z) < 0.004) return dim(mix(inlay ? lin('#c98a5a') : S.vein, S.b, 0.25), 0.95 + 0.2 * f, 1.5); // the calf shows a darker layer of the stone
      return dim(c, d < -0.03 ? 0.9 : 1, 1.5);
    },
  };
}

/* ---------- A lamp from Tiffany: hundreds of pieces of coloured glass, soldered together, lit from inside ---------- */
export const LAMP = [paint({ sky: ['#2f6fa8', '#4f9fc0', '#7fc4c8', '#274f96'], petals: ['#e0508a', '#f0a3c0', '#ffc04a', '#a14fc0'], leaf: '#5aa03f', skin: ['#3f8fb0', '#7fc0a8'] }), paint({ sky: ['#f0b040', '#e8893a', '#f6d27a', '#d9622f'], petals: ['#b0282c', '#e8503a', '#ffe39a', '#8a2f5f'], leaf: '#6f9a3a', skin: ['#f0c060', '#e89a4a'] }), paint({ sky: ['#3f8a5a', '#7fb860', '#b8d070', '#2f6f6a'], petals: ['#f4f0dc', '#e8c0d8', '#ffd060', '#c060a0'], leaf: '#2f7a40', skin: ['#8fc070', '#5fa078'] }), paint({ sky: ['#5a3f8f', '#8a5fb8', '#3f4f9f', '#b88fd0'], petals: ['#9fc4f0', '#e0d0ff', '#ffe08a', '#5f7fe0'], leaf: '#4f9a78', skin: ['#7f6fc0', '#b08fd8'] })];
export function lamp(P, at, { size = 0.5, seed = 0, inks, set = {} }, petal) {
  const C = tinted(LAMP[seed % 4], inks), power = 0.1 + 1.05 * (set.glow ?? 0.5), big = 1.2 - 0.5 * size, out = { lead: 9, c: null, id: 0 }, FL = [[0, 0.3, 0.115], [1.257, 0.3, 0.115], [2.513, 0.3, 0.115], [3.77, 0.3, 0.115], [5.027, 0.3, 0.115]];
  /** Hand-cut background pieces: bent rows of uneven glass. */
  const sky = (u, v, s, n, off) => { const V = v + 0.12 * Math.sin(u * TAU / Math.max(1, n) * 2), row = Math.floor(V), f = V - row, shift = hash(row, off, 3), U = u + shift + 0.18 * Math.sin(TAU * f), col = Math.floor(U), w = U - col, id = hash(((col % n) + n) % n, row, off); return [Math.min(f, 1 - f, w, 1 - w) * s, id]; };
  const pattern = (q) => {
    const l = q.limb; out.c = null; out.lead = 9;
    if (l.sheet) { const a = l.a, r = q.S / a, n = 12, A = q.T * n, w = Math.abs(A - Math.round(A)), sec = Math.round(A), rings = [0.12, 0.3, 0.5, 0.68, 0.84, 1.02, 99], i = rings.findIndex((v) => r < v), r0 = i ? rings[i - 1] : 0, wave = 0.05 * Math.cos(TAU * A); let e = Math.min(Math.abs(r + wave * r - rings[i]), i ? Math.abs(r + wave * r - r0) : 9) * a; if (i > 0) e = Math.min(e, (0.5 - w) * ((TAU * q.S) / n), i > 2 ? w * ((TAU * q.S) / n) : 9); const c = i === 0 ? C.petals[2] : i < 3 ? C.petals[(i + (sec & 1)) % 2] : i === 3 ? C.leaf : C.sky[(i + (((sec % 4) + 4) % 4)) % 4]; out.lead = e; out.c = c; out.id = hash(sec, i, 5); return out; }
    const N = Math.max(2, Math.round((l.part === L.body ? 4.4 : l.part === L.legs ? 2.4 : 3) * big)), s = (TAU * q.R) / N, u = q.T * N, v = q.V * N, row = Math.floor(v), x = u + (((row % 2) + 2) % 2) * 0.5, col = Math.floor(x), X = x - col - 0.5, Y = v - row - 0.5, id = (((col % N) + N) % N) * 7 + row;
    if (l.part !== L.trunk && l.part !== L.tail && !l.tusk) {
      const turn = hash(id, 3) * 0.6, r = Math.hypot(X, Y); if (r < 0.075) { out.lead = (0.075 - r) * s; out.c = C.petals[2]; out.id = 0.5; return out; } out.lead = (r - 0.075) * s;
      for (let j = 0; j < 5; j++) { const d = petal(X, Y, FL[j][0] + turn, 0.34, 0.125); out.lead = Math.min(out.lead, Math.abs(d) * s); if (d < 0) { out.c = C.petals[(id & 1) + (hash(id, j) > 0.8 ? 2 : 0) === 3 ? 3 : id & 1]; out.id = hash(id, j, 9); return out; } }
      for (let j = 0; j < 2; j++) { const d = petal(X, Y, turn + 0.63 + 2.51 * j, 0.52, 0.1, 0, 0); out.lead = Math.min(out.lead, Math.abs(d) * s); if (d < 0) { out.c = C.leaf; out.id = hash(id, j, 19); return out; } }
    }
    const many = N * (l.part === L.trunk ? 2 : 3), [e, g] = sky(q.T * many, q.V * many * 0.8, (TAU * q.R) / many, many, l.id); out.lead = Math.min(out.lead, e); const pal = l.part === L.head || l.part === L.trunk ? C.skin : C.sky; out.c = pal[Math.floor(g * pal.length * 0.999)]; out.id = g; return out;
  };
  const line = 0.0042 + 0.0062 * (set.lead ?? 0.48);
  return {
    pad: 0.02,
    value: (x, y, z) => { const d = P.value(x, y, z), bead = P.bead(x, y, z); if (Math.abs(d) > 0.05) return Math.min(d - 0.006, bead); const q = at(x, y, z); if (q.limb.tusk) return Math.min(d, bead); const w = Math.min(pattern(q).lead, q.seam); return Math.min(d - 0.0085 * Math.sqrt(clamp(1 - (w / (line * 1.25)) ** 2)) - 0.003 * ramp(0.01, 0.03, w) * (0.3 + noise(x * 26, y * 26, z * 26)), bead); },
    tint: (x, y, z) => {
      if (P.bead(x, y, z) < 0.004) return [0.01, 0.01, 0.012, 1.5]; const q = at(x, y, z); if (q.limb.tusk) return [0.95, 0.72, 0.4, 2 + 0.3 * power]; const g = P.grad(x, y, z), l = Math.hypot(...g) || 1, p = pattern(q); if (Math.min(p.lead, q.seam) < line || (y < 0.02 && g[1] / l < -0.4)) return [0.075, 0.062, 0.05, 0.75];
      // Streaks and clouds in the glass, brighter in the middle of the belly where the bulb is
      const streak = 0.72 + 0.5 * noise(x * 9 + p.id * 20, y * 26, z * 9 + p.id * 9) + 0.16 * noise(x * 60, y * 60, z * 60), warm = mix(p.c, [1, 0.86, 0.6], 0.1), far = Math.hypot(x - P.mid[0], y - P.hi[1] * 0.55, z) / 1.3; return dim(warm, streak * (0.85 + 0.3 * p.id), 2 + (0.62 - 0.3 * clamp(far)) * power);
    },
  };
}

/* ---------- Magnetic liquid: it climbs along the lines of the field and freezes into spikes ---------- */
export const OILS = [{ oil: lin('#707276'), eye: lin('#d9623c'), tusk: lin('#bcbcbf') }];
export function ferro(P, at, { size = 0.5, seed = 0, inks, set = {} }) {
  const O = tinted(OILS[0], inks), tall = 0.3 + 1.4 * (set.spikes ?? 0.5), wideness = 0.35 + 1.3 * (set.reach ?? 0.5), gap = 0.085 + 0.06 * size, rnd = (i, j) => hash(i, j, 91 + seed), span = P.hi.map((v, i) => v - P.lo[i]), list = [], B = 0.12, box = new Map(), key = (a, b, c) => a + 512 + 1024 * (b + 512 + 1024 * (c + 512)), of = (v) => key(Math.floor(v[0] / B), Math.floor(v[1] / B), Math.floor(v[2] / B));
  // Two magnets: one in the chest, one in the forehead
  const poles = [[belly(P, at), 1.35], [P.head, 0.75]], force = (v, q) => { let f = 0; for (const [c, k] of poles) f += k / (1 + 3.4 * Math.hypot(v[0] - c[0], v[1] - c[1], v[2] - c[2]) ** 2); const l = q.limb; return clamp((f - 0.24) * 1.45 * wideness) * (l.sheet ? 0.3 : l.tusk ? 0 : l.part === L.legs ? 0.55 * ramp(0.12, 0.5, v[1]) : 1); };
  for (let i = 0; i < 60000; i++) {
    let v = [0, 1, 2].map((a) => P.lo[a] + rnd(i, a) * span[a]), d = P.value(...v); if (Math.abs(d) > 0.05) continue; let n = wall(P, ...v, 0.02); v = v.map((x, a) => x - n[a] * d); d = P.value(...v); v = v.map((x, a) => x - n[a] * d); if (v[1] < 0.05) continue;
    const f = force(v, at(...v)); if (f < 0.04 || P.eyes.some((e) => Math.hypot(e.c[0] - v[0], e.c[1] - v[1], e.c[2] - v[2]) < 0.075)) continue; const a = gap * (0.55 + 0.5 * f), c = v.map((x) => Math.floor(x / B)); let free = true;
    for (let p = -1; p <= 1 && free; p++) for (let q = -1; q <= 1 && free; q++) for (let r = -1; r <= 1 && free; r++) for (const o of box.get(key(c[0] + p, c[1] + q, c[2] + r)) ?? []) if (Math.hypot(o.v[0] - v[0], o.v[1] - v[1], o.v[2] - v[2]) < (o.a + a) * 0.5) { free = false; break; }
    if (!free) continue; n = wall(P, ...v, 0.045); const o = { v, n, a, h: a * (0.35 + 2.3 * f * f) * tall }; list.push(o); const k = of(v); box.has(k) ? box.get(k).push(o) : box.set(k, [o]);
  }
  const wide = new Map(), around = (x, y, z) => { const c = [x, y, z].map((v) => Math.floor(v / B)), k = key(...c); let l = wide.get(k); if (!l) { l = []; for (let p = -2; p <= 2; p++) for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) for (const o of box.get(key(c[0] + p, c[1] + q, c[2] + r)) ?? []) { const m = c.map((v) => (v + 0.5) * B); if (Math.hypot(m[0] - o.v[0], m[1] - o.v[1], m[2] - o.v[2]) < B * 0.87 + o.h + 0.05) l.push(o); } wide.set(k, l); } return l; };
  return {
    pad: 0.16,
    value: (x, y, z) => { const d = P.value(x, y, z), bead = P.bead(x, y, z); if (d > 0.2 || d < -0.05) return Math.min(d, bead); let v = d; for (const o of around(x, y, z)) { const w = [x - o.v[0], y - o.v[1], z - o.v[2]], t = dot(w, o.n), r = Math.sqrt(Math.max(0, dot(w, w) - t * t)); if (t < -0.03 || r > o.a * 0.8) continue; const s = clamp(t / o.h), R = o.a * 0.56 * (1 - s) ** 1.45 + 0.0042 * (1 - s) + 0.002; v = softly(v, t > o.h ? Math.hypot(r, t - o.h) : (r - R) * 0.72, 0.012); } return Math.min(v, bead); },
    tint: (x, y, z) => (P.bead(x, y, z) < 0.004 ? [...O.eye, 1.5] : at(x, y, z).limb.tusk && P.value(x, y, z) < 0.01 ? [...O.tusk, 1] : [...O.oil, 1]),
  };
}
