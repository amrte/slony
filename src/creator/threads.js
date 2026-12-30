// Lines that grow on the skin by themselves: one endless thread, and the branches of frost.
import { noise, hash } from './relief.js';
import { ALL } from './extras.js';
import { tinted } from './tint.js';
import { store, scatter } from './pieces.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, L = Object.fromEntries(ALL.map((n, i) => [n, i]));
const lin = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };

/* ---------- One line ---------- */
const CFG = { stretch: 0.25, low: 0.15, rate: 0.05, push: 0.6 };
/** A small ring grows on the skin. Its points keep their distance from each other, and new ones are born where there is room (differential growth). */
export function grow(P, at, gap, seed = 0, most = 9000, rounds = 700) {
  const rest = gap * 0.42, B = gap * 1.02, key = (a, b, c) => a + 512 + 1024 * (b + 512 + 1024 * (c + 512)), free = (v) => v[1] > 0.02 && !at(...v).limb.tusk && P.eyes.every((e) => Math.hypot(...sub(v, e.c)) > e.r + gap * 0.55), fix = (o) => { for (let k = 0; k < 2; k++) { const g = unit(P.grad(...o.p, 0.02)), d = P.value(...o.p); o.n = g; for (let i = 0; i < 3; i++) o.p[i] -= g[i] * d; } };
  const from = scatter(P, 0.3, { seed: seed + 1, keep: (v) => at(...v).limb.part === L.body && v[1] > 0.7 && free(v) })[0] ?? scatter(P, 0.3, { seed: seed + 1 })[0], u = unit(cross(from.n, [0.2, 1, 0.1])), v = cross(from.n, u), ring = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU, r = (rest * 14) / TAU; return { p: from.c.map((x, k) => x + (u[k] * Math.cos(a) + v[k] * Math.sin(a)) * r), n: from.n, f: [0, 0, 0], crowd: 0 }; });
  ring.forEach((o, i) => { o.next = ring[(i + 1) % 14]; o.last = ring[(i + 13) % 14]; fix(o); }); const all = [...ring]; let still = 0, born = 0;
  for (let t = 0; t < rounds && all.length < most && still < 60; t++) {
    const box = new Map(); for (const o of all) { const k = key(Math.floor(o.p[0] / B), Math.floor(o.p[1] / B), Math.floor(o.p[2] / B)), l = box.get(k); o.f[0] = o.f[1] = o.f[2] = 0; o.crowd = 0; o.room = 9; l ? l.push(o) : box.set(k, [o]); }
    for (const o of all) {
      const a = Math.floor(o.p[0] / B), b = Math.floor(o.p[1] / B), c = Math.floor(o.p[2] / B);
      for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (let k = c - 1; k <= c + 1; k++) { const l = box.get(key(i, j, k)); if (l) for (const q of l) { if (q === o || q === o.next || q === o.last) continue; const x = o.p[0] - q.p[0], y = o.p[1] - q.p[1], z = o.p[2] - q.p[2], d = Math.sqrt(x * x + y * y + z * z); 
        // How much room is there up to that piece of the line? All three points must respect it.
        const g = q.next; if (g !== o && g !== o.last) { const ex = g.p[0] - q.p[0], ey = g.p[1] - q.p[1], ez = g.p[2] - q.p[2], s = clamp((x * ex + y * ey + z * ez) / (ex * ex + ey * ey + ez * ez || 1e-9)), m = Math.sqrt((x - ex * s) ** 2 + (y - ey * s) ** 2 + (z - ez * s) ** 2); if (m < o.room) o.room = m; if (m < q.room) q.room = m; if (m < g.room) g.room = m; }
        if (d >= gap || d < 1e-7 || dot(o.n, q.n) < -0.2) continue; const w = ((gap - d) / gap) * CFG.push * gap / d; o.f[0] += x * w; o.f[1] += y * w; o.f[2] += z * w; if (q !== o.next.next && q !== o.last.last) o.crowd += 1 - d / gap; } }
      for (const q of [o.next, o.last]) { const x = q.p[0] - o.p[0], y = q.p[1] - o.p[1], z = q.p[2] - o.p[2], d = Math.hypot(x, y, z) || 1e-6, w = ((d - rest) / d) * 0.32; o.f[0] += x * w; o.f[1] += y * w; o.f[2] += z * w; }
      for (let k = 0; k < 3; k++) o.f[k] += ((o.next.p[k] + o.last.p[k]) / 2 - o.p[k]) * 0.16;
    }
    let fresh = 0;
    for (const o of all) { const step = Math.min(gap * 0.16, o.room * 0.3), l = Math.hypot(...o.f), w = l > step ? step / l : 1, was = [...o.p]; for (let k = 0; k < 3; k++) o.p[k] += o.f[k] * w; if ((t + o.n[0] * 10 | 0) % 3 === 0) fix(o); else { const d = P.value(...o.p); for (let k = 0; k < 3; k++) o.p[k] -= o.n[k] * d; } if (Math.hypot(...sub(o.p, was)) > Math.max(step * 1.25, 0.0004) || !free(o.p)) (o.p = was), (o.crowd += 0.4); }
    for (let i = 0, n = all.length; i < n; i++) { const o = all[i], q = o.next, d = Math.hypot(...sub(q.p, o.p)); if ((d > rest * 1.55 && o.crowd + q.crowd < CFG.stretch) || d > rest * 2.2 || (d > rest * 0.6 && o.crowd + q.crowd < CFG.low && hash(i, t, seed) < CFG.rate)) { const m = { p: o.p.map((x, k) => (x + q.p[k]) / 2), n: o.n, f: [0, 0, 0], crowd: 0, next: q, last: o }; o.next = m; q.last = m; { const was = [...m.p]; fix(m); if (Math.hypot(...sub(m.p, was)) > Math.min(o.room, q.room) * 0.3) m.p = was; } all.push(m); fresh++; } }
    born += fresh; still = fresh ? 0 : still + 1;
  }
  const line = []; let o = all[0]; do { line.push(o); o = o.next; } while (o !== all[0]); return line;
}

export const LINES = [['#e4572e', '#f3a712', '#a8c686', '#2e86ab', '#6d3b9e', '#d1478c'], ['#2f6b2f', '#5f9a3a', '#a9c94f', '#e3e08a', '#7fb04a', '#3f7a35'], ['#f3ead9', '#e9b9a6', '#d9808a', '#a8506f', '#e0a0a0', '#f6dcc8'], ['#14324f', '#1f6f8b', '#4fb0b0', '#c9e4d6', '#5fa8c0', '#1f4a78']].map((p) => p.map(lin));
/** While you still drag, only the body in its colours. */
const sketch = (P, a, b) => ({ pad: 0.03, value: P.value, tint: (x, y, z) => [...mix(a, b, noise(x * 1.6, y * 1.6, z * 1.6)), 1.3] });
export function oneLine(P, at, { size = 0.5, seed = 0, draft = false, inks, set = {}, memo = (k, f) => f() }) {
  const C = tinted(LINES[seed % 4], inks); if (draft) return sketch(P, C[0], C[3]); const gap = 0.078 + 0.05 * size, high = gap * (0.2 + 0.84 * (set.high ?? 0.5)), half = gap * (0.06 + 0.09 * (set.fat ?? 0.5)), curl = 0.4 * (set.ruffle ?? 0.5), raw = memo(['line', gap, Math.floor(seed / 4)], () => { const l = grow(P, at, gap, Math.floor(seed / 4)); return { p: l.map((o) => o.p), n: l.map((o) => o.n) }; }), N = raw.p.length, box = store(gap * 0.6), run = [0]; for (let i = 0; i < N; i++) run.push(run[i] + Math.hypot(...sub(raw.p[(i + 1) % N], raw.p[i])));
  const all = run[N], waves = Math.round(all / (gap * 1.15)); for (let i = 0; i < N; i++) { const a = raw.p[i], b = raw.p[(i + 1) % N], e = sub(b, a), n = unit(raw.n[i].map((v, k) => v + raw.n[(i + 1) % N][k])), m = high + gap * 0.3; box.put({ a, e, l: dot(e, e) || 1e-9, n, s: unit(cross(n, e)), r: run[i], long: run[i + 1] - run[i] }, a.map((v, k) => Math.min(v, b[k]) - m), a.map((v, k) => Math.max(v, b[k]) + m)); }
  const hit = { d: 9, r: 0, up: 0 };
  /** The thread stands on its edge, and its free edge is longer than its foot: so it ruffles. */
  const frill = (x, y, z) => { hit.d = 9; for (const o of box.at(x, y, z)) { const w = [x - o.a[0], y - o.a[1], z - o.a[2]], t = clamp(dot(w, o.e) / o.l), q = [w[0] - o.e[0] * t, w[1] - o.e[1] * t, w[2] - o.e[2] * t], up = dot(q, o.n), r = o.r + o.long * t, h = clamp(up / high, 0, 1.2), bend = Math.sin((r / all) * waves * TAU) * gap * curl * h ** 1.6, side = dot(q, o.s) - bend, rest = Math.sqrt(Math.max(0, dot(q, q) - up * up - dot(q, o.s) ** 2)), over = Math.max(up - high * 0.86, -up - 0.03, 0), d = Math.hypot(side, rest, over) - half * (1.25 - 0.45 * h); if (d < hit.d) (hit.d = d), (hit.r = r), (hit.up = h); } return hit; };
  return {
    pad: high + 0.03,
    value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (d > high + 0.03 || d < -0.05) return Math.min(d, eye); const f = frill(x, y, z).d * 0.8, k = Math.max(0, 0.012 - Math.abs(d - f)); return Math.min(Math.min(d, f) - (k * k) / 0.048, eye); },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return [0.012, 0.01, 0.01, 1.5]; if (at(x, y, z).limb.tusk && P.value(x, y, z) < 0.012) return [0.84, 0.77, 0.62, 1.4]; const h = frill(x, y, z), d = P.value(x, y, z), t = (h.r / all) * 6, i = Math.floor(t) % 6, c = mix(C[i], C[(i + 1) % 6], ramp(0, 1, t - Math.floor(t))), on = h.d < 0.006 && d > 0.004; return on ? [...mix(c.map((v) => v * 0.55), mix(c, [1, 0.97, 0.9], 0.28), h.up), 1.3] : [...c.map((v) => v * 0.3), 1.25]; },
  };
}

/* ---------- Frost on ice ---------- */
export const ICE = [{ deep: '#1f5f8f', pale: '#9fd4ea', frost: '#f6fbff' }, { deep: '#3a3f7f', pale: '#b9b4ea', frost: '#fbf7ff' }, { deep: '#1c6f6a', pale: '#a4e2d2', frost: '#f4fff9' }, { deep: '#7f3a5a', pale: '#f0b9c6', frost: '#fff7f8' }].map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, lin(v)])));
export function frost(P, at, { size = 0.5, seed = 0, draft = false, inks, set = {}, memo = (k, f) => f() }) {
  const C = tinted(ICE[seed % 4], inks), snowy = 2 * (set.snow ?? 0.5), drip = set.icicles ?? 0.5; if (draft) return sketch(P, C.pale, C.deep); const turn = Math.floor(seed / 4), step = 0.021, space = 0.03 + 0.014 * size;
  const made = memo(['frost', size, turn], () => {
    const segs = [], box = store(0.07), place = (p) => { let g = unit(P.grad(...p, 0.02)); for (let k = 0; k < 2; k++) { const d = P.value(...p); p = p.map((v, i) => v - g[i] * d); g = unit(P.grad(...p, 0.02)); } return [p, g]; }, clear = (p) => p[1] > 0.03 && !at(...p).limb.tusk && P.eyes.every((e) => Math.hypot(...sub(p, e.c)) > e.r + 0.02);
    // Every star has six arms; an arm sends out branches at sixty degrees, until it meets another one
    let tips = []; for (const o of scatter(P, 0.34 + 0.2 * size, { seed: turn, keep: clear })) { const u = unit(Math.abs(o.n[1]) < 0.9 ? [-o.n[2], 0, o.n[0]] : [1, 0, 0]), v = cross(o.n, u), s = hash(o.i, 2, turn) * TAU; for (let k = 0; k < 6; k++) { const a = s + (k * TAU) / 6; tips.push({ p: o.c, n: o.n, d: u.map((x, i) => x * Math.cos(a) + v[i] * Math.sin(a)), order: 0, age: 0, left: 26, star: o.i, arm: `${o.i}/${k}`, even: 3 + Math.floor(hash(o.i, 5, turn) * 2) }); } }
    // First all long arms, then the branches: so a star keeps its shape
    let later = []; for (let round = 0; round < 120 && (tips.length || later.length); round++) { if (!tips.length) (tips = later), (later = []); const next = []; for (const t of tips) {
      const [q, n] = place(t.p.map((v, i) => v + t.d[i] * step)); if (!clear(q) || Math.hypot(...sub(q, t.p)) > step * 1.6) continue; const wall = box.at(...q).some((o) => o.id !== t.arm && !(t.age < 2 && o.star === t.star) && dot(o.n, n) > 0 && Math.hypot(q[0] - o.b[0], q[1] - o.b[1], q[2] - o.b[2]) < space * (t.order ? 0.8 : 1)); if (wall) continue;
      const m = dot(t.d, n), d = unit(t.d.map((v, i) => v - m * n[i])), o = { a: t.p, b: q, n, id: t.arm, star: t.star, order: t.order, w: Math.max(0.0035, [0.0115, 0.0085, 0.0062][t.order] * (0.45 + 0.55 * (t.left / [26, 14, 6][t.order]))) }; segs.push(o); box.put(o, q.map((v) => v - 0.05), q.map((v) => v + 0.05));
      const more = { ...t, p: q, n, d, age: t.age + 1, left: t.left - 1 }; if (more.left > 0) next.push(more); if (t.order < 2 && more.age % (t.order ? 2 : t.even) === 0 && more.age > 1) for (const s of [1, -1]) { const side = cross(n, d), long = t.order ? Math.min(6, more.age * 0.7, t.left * 0.7 + 1) : Math.min(13, more.age * 0.8, t.left * 0.55 + 2); if (long >= 1) later.push({ ...more, d: unit(d.map((v, i) => v * 0.5 + side[i] * 0.866 * s)), order: t.order + 1, age: 0, left: Math.ceil(long), arm: `${t.arm}/${more.age}${s}` }); }
    } tips = next; } return segs;
  });
  const near = store(0.05); for (const o of made) { const m = o.w + 0.024; near.put(o, o.a.map((v, k) => Math.min(v, o.b[k]) - m), o.a.map((v, k) => Math.max(v, o.b[k]) + m)); }
  // Icicles where it drips, snow where it lies
  const drops = store(0.1); if (drip > 0.02) for (const o of scatter(P, 0.085, { seed: turn + 9, keep: (v) => { const g = unit(P.grad(...v)); return g[1] < -0.45 && v[1] > 0.42; } })) { if (at(...o.c).limb.tusk) continue; const h = Math.min(o.c[1] - 0.12, (0.05 + 0.2 * hash(o.i, 3, turn) ** 2) * 2 * drip), q = { c: o.c, h, r: 0.012 + 0.055 * h }; drops.put(q, [o.c[0] - 0.04, o.c[1] - h - 0.03, o.c[2] - 0.04], [o.c[0] + 0.04, o.c[1] + 0.04, o.c[2] + 0.04]); }
  const fern = (x, y, z) => { let up = 0; for (const o of near.at(x, y, z)) { const e = sub(o.b, o.a), w = [x - o.a[0], y - o.a[1], z - o.a[2]], t = clamp(dot(w, e) / (dot(e, e) || 1e-9)), q = [w[0] - e[0] * t, w[1] - e[1] * t, w[2] - e[2] * t], h = dot(q, o.n), r = Math.sqrt(Math.max(0, dot(q, q) - h * h)); if (Math.abs(h) < 0.05 && r < o.w) up = Math.max(up, (1 - r / o.w) * o.w * 1.25 + 0.002); } return up; };
  const icicle = (x, y, z) => { let d = 0.05; for (const o of drops.at(x, y, z)) { const t = clamp((o.c[1] + 0.015 - y) / (o.h + 0.015)), r = o.r * (1 - t) ** 0.8 * (1 + 0.12 * Math.sin(t * 26 + o.c[0] * 90)) + 0.003; d = Math.min(d, Math.max(Math.hypot(x - o.c[0], z - o.c[2]) - r, o.c[1] - o.h - y, y - o.c[1] - 0.015)); } return d; };
  const snow = (x, y, z) => { const g = unit(P.grad(x, y, z, 0.035)), q = at(x, y, z); return q.limb.tusk ? 0 : ramp(0.62, 0.88, g[1] + 0.22 * (noise(x * 7, y * 7, z * 7) - 0.5)) * snowy * (0.024 + 0.024 * noise(x * 5, 3, z * 5)) * ramp(0.3, 0.6, y); };
  return {
    pad: 0.07,
    value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z), ice = d < 0.4 ? icicle(x, y, z) : 0.05; if (d > 0.075) return Math.min(d - 0.02, ice, eye); if (d < -0.05) return d; const s = snow(x, y, z), f = d < 0.03 ? fern(x, y, z) * (1 - ramp(0.002, 0.01, s)) : 0, v = (d - s - f) * 0.85, k = Math.max(0, 0.018 - Math.abs(v - ice)); return Math.min(Math.min(v, ice) - (k * k) / 0.072, eye); },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return [0.01, 0.014, 0.025, 1.5]; const d = P.value(x, y, z), s = snow(x, y, z), ice = icicle(x, y, z); if (s > 0.007) return [0.93, 0.95, 0.98, 1.22]; const f = fern(x, y, z), depth = noise(x * 2.2, y * 2.2, z * 2.2), body = mix(C.deep, C.pale, 0.22 + 0.55 * depth + 0.2 * noise(x * 13, y * 13, z * 13)); if (ice < d - 0.002) return [...mix(C.pale, C.frost, 0.35), 1.5]; return f > 0.0012 ? [...mix(C.pale, C.frost, ramp(0.001, 0.006, f)), 1.24] : [...body, 1.5]; },
  };
}
