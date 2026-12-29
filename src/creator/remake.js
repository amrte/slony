// Ideas that take a finished elephant and make something else of it: a hole, a ruin.
// Each gives a function of space, its bounds, and the colours of what it is made of.
import { add, sub, unit, cross, len, random, curve, clamp, ramp } from './skeleton.js';
import { ell, cap, box, tube, axes, upright, flat, hoop, cut } from './styles.js';
import { pack, far, soft } from './solids.js';
import { look, worn } from './volume.js';
import { noise, rough, cells, hash, TONES, colour } from './relief.js';

const up = [0, 1, 0], mix = (a, b, t) => a + (b - a) * t;
const tint = (a, b, t) => [0, 1, 2, 3].map((i) => mix(a[i], b[i], clamp(t, 0, 1))), dim = (a, k) => [a[0] * k, a[1] * k, a[2] * k, a[3]];
const both = (a, b, k) => -soft(-a, -b, k);

/** Front and back exchanged */
function flipped({ grid, n: [nx, ny, nz], lo, cell }) {
  const g = new Float32Array(grid.length), l = nx * ny, map = { grid, n: [nx, ny, nz], lo, cell };
  for (let k = 0; k < nz; k++) { const z = -(lo[2] + k * cell); for (let i = 0; i < l; i++) g[i + l * k] = look(map, lo[0] + (i % nx) * cell, lo[1] + ((i / nx) | 0) * cell, z); }
  return g;
}
/** Everything that lies behind is opened towards the front, as in a mould that has to let go of its cast. */
function swept(V) {
  const { grid, n: [nx, ny, nz] } = V, g = grid.slice(), l = nx * ny;
  for (let i = l; i < g.length; i++) g[i] = Math.min(g[i], g[i - l]);
  return { ...V, grid: g };
}
export const HOLES = { half: { name: 'An open block' }, book: { name: 'A mould, opened like a book' }, window: { name: 'A window' }, layers: { name: 'Layers of paper' } };

/** The missing elephant: everything is there except the elephant. */
export function missing(V, { lo, hi }, idea) {
  const m = 0.17, L = lo[0] - m, R = hi[0] + m, H = hi[1] + 2 * m, D = Math.max(-lo[2], hi[2]) + m * 0.9, kind = idea.form ?? 'half', full = (x, y, z) => look(V, x, y - m, z), F = swept(V), E = (x, y, z) => look(F, x, y - m, z);
  const slab = (x, y, z, a, b, c, d, e, f, q = 0.02) => { const u = Math.max(a - x, x - b) + q, v = Math.max(c - y, y - d) + q, w = Math.max(e - z, z - f) + q, A = Math.max(u, 0), B = Math.max(v, 0), C = Math.max(w, 0); return Math.sqrt(A * A + B * B + C * C) + Math.min(Math.max(u, v, w), 0) - q; };
  // Broken stone on the outside, sawn and polished where it was opened
  const raw = (x, y, z) => 0.05 * rough(x * 2.1, y * 2.1, z * 2.1, 4) + 0.012 * Math.max(0, noise(x * 9 + y * 5, y * 7 - x * 3, z * 9)) + 0.004 * noise(x * 40, y * 40, z * 40);
  const stone = (x, y, z, d, open) => (Math.abs(d) < 0.12 ? Math.max(d + (raw(x, y, z) + 0.03) * ramp(0, 0.16, y), open) : Math.max(d, open));
  const paint = (inside) => (x, y, z, n) => {
    const e = inside(x, y, z), sawn = n[2] > 0.93 && Math.abs(z) < 0.02, vein = Math.abs(noise(x * 1.6 + 0.7 * noise(x * 3, y * 3, z * 3), y * 1.6, z * 1.6 + 4)), base = tint([0.56, 0.5, 0.42, 0], [0.38, 0.33, 0.28, 0], 0.5 + rough(x * 2, y * 2, z * 2));
    if (Math.abs(e) < 0.012 && !sawn) return dim([0.42, 0.2, 0.11, 0], 0.85 + 0.3 * rough(x * 8, y * 8, z * 8)); // the hollow, warm inside
    return sawn ? tint(tint([0.8, 0.76, 0.69, 0.12], [0.5, 0.42, 0.36, 0.12], clamp(1 - vein * 30, 0, 1) * 0.55 + 0.25 * (0.5 + rough(x * 1.3 + 2, y * 2.6, z))), base, 0.12) : dim(base, 0.9 + 0.4 * rough(x * 12, y * 12, z * 12));
  };
  if (kind === 'book') {
    // Two halves lie open next to each other; the second is the first turned round the hinge.
    const g = 0.035, W = R - L, B = swept({ ...V, grid: flipped(V) }), I = (x, y, z) => (x < R + g / 2 ? E(x, y, z) : look(B, 2 * R + g - x, y - m, z));
    const hinge = [0.18, 0.5, 0.82].map((t) => pack(cap([R + g / 2, H * t - 0.09, 0], [R + g / 2, H * t + 0.09, 0], 0.045, 0.045, 0)));
    return { lo: [L, 0, -D], hi: [R + g + W, H, 0.06], value: (x, y, z) => { const a = stone(x, y, z, slab(x, y, z, L, R, 0, H, -D, 0.4), z), b = stone(x + 7, y, z, slab(x, y, z, R + g, R + g + W, 0, H, -D, 0.4), z); let d = both(Math.min(a, b), -I(x, y, z), 0.008); for (const h of hinge) d = Math.min(d, far(h, x, y, z)); return Math.max(d, -y); }, tint: (x, y, z, n) => (Math.abs(x - R - g / 2) < 0.05 && z > -0.05 ? dim(TONES.brass, 0.9) : paint(I)(x, y, z, n)) };
  }
  if (kind === 'window') {
    // The outline is pushed through a slab, with the relief of the elephant on the edge of the opening
    const c = 0.011, nx = Math.ceil((R - L) / c) + 1, ny = Math.ceil(H / c) + 1, S = new Float32Array(nx * ny), T = 0.15;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let d = 9; for (let z = lo[2]; z <= hi[2]; z += 0.03) d = Math.min(d, full(L + i * c, j * c, z)); S[i + nx * j] = d; }
    const O = (x, y) => { const a = clamp((x - L) / c, 0, nx - 1.01), b = clamp(y / c, 0, ny - 1.01), i = a | 0, j = b | 0, u = a - i, v = b - j, q = i + nx * j; return (1 - v) * ((1 - u) * S[q] + u * S[q + 1]) + v * ((1 - u) * S[q + nx] + u * S[q + nx + 1]); };
    return { lo: [L, 0, -T], hi: [R, H, T], value: (x, y, z) => { const d = slab(x, y, z, L, R, 0, H, -T, T), e = Math.abs(d) < 0.1 && Math.abs(z) < T * 0.86 && y > 0.03 ? d + raw(x, y, z) + 0.03 : d; return Math.max(both(e, -O(x, y), 0.03), -y); }, tint: (x, y, z, n) => (Math.abs(O(x, y)) < 0.03 && Math.abs(n[2]) < 0.7 ? dim([0.42, 0.2, 0.11, 0], 0.9) : paint(() => 9)(x, y, Math.abs(n[2]) > 0.93 ? 0 : z, [n[0], n[1], Math.abs(n[2])])) };
  }
  if (kind === 'layers') {
    // Sheets behind each other, each with the opening of its own depth
    const n = 11, T = 0.042, gap = (2 * D - T) / (n - 1), post = [L + 0.07, R - 0.07].flatMap((x) => [0.07, H - 0.07].map((y) => [x, y]));
    const sheet = (z) => clamp(Math.round((z + D - T / 2) / gap), 0, n - 1);
    return {
      lo: [L, 0, -D], hi: [R, H, D],
      value: (x, y, z) => { const i = sheet(z), mid = -D + T / 2 + i * gap, d = slab(x, y, z, L, R, 0, H, mid - T / 2, mid + T / 2, 0.006), hole = i ? E(x, y, mid) - 0.012 : 9; let v = both(d, -hole, 0.004); for (const [a, b] of post) v = Math.min(v, Math.max(Math.hypot(x - a, y - b) - 0.032, -D - z, z - D)); if (y < 0.12) v = Math.min(v, slab(x, y, z, L, R, 0, 0.05, -D, D, 0.006)); return Math.max(v, -y); },
      tint: (x, y, z) => { const k = sheet(z) / (n - 1), a = [0.3, 0.035, 0.05, 0], b = [0.85, 0.27, 0.1, 0], c = [0.95, 0.82, 0.62, 0]; return dim(k < 0.5 ? tint(a, b, k * 2) : tint(b, c, k * 2 - 1), 1 + 0.06 * noise(x * 60, y * 60, z * 60)); },
    };
  }
  return { lo: [L, 0, -D], hi: [R, H, 0.05], value: (x, y, z) => { const d = slab(x, y, z, L, R, 0, H, -D, 0.4); return Math.max(both(stone(x, y, z, d, z), -E(x, y, z), 0.008), -y); }, tint: paint(E) };
}

export const PLACES = { jungle: { name: 'Rain forest' }, desert: { name: 'Desert' }, sea: { name: 'Bottom of the sea' }, snow: { name: 'Ice and snow' } };

/** What a very long time does to a stone elephant. */
export function aged(V0, { lo, hi }, idea, seed, shape) {
  const t = clamp(idea.years ?? 0.6, 0, 1), where = idea.place ?? 'jungle', next = random(`${seed}age`), V = worn(V0, Math.round((0.032 / V0.cell) ** 2 * 2 * t * t)), E = (x, y, z) => look(V, x, y, z), list = [];
  const slope = (x, y, z, e = 0.014) => unit([E(x + e, y, z) - E(x - e, y, z), E(x, y + e, z) - E(x, y - e, z), E(x, y, z + e) - E(x, y, z - e)]);
  const put = (tone, ...p) => { for (const q of p.flat()) list.push({ q: pack(q), tone, k: q.k ?? 0 }); };
  /** From a point in the air down to the skin */
  const land = (x, z, from = hi[1] + 0.1) => { let y = from; for (let i = 0; i < 90 && y > 0; i++) { const d = E(x, y, z); if (d < 0.004) return [x, y, z]; y -= Math.max(0.006, d * 0.8); } return [x, 0, z]; };
  const { c, l, h, w } = shape.core, off = shape.at;
  // Pieces that broke away: the end of the trunk, the tip of a tusk, a bite out of an ear
  const lost = [];
  const tip = off(shape.trunk.p.at(-1), 2), ear = shape.head.ears[0], tusk = shape.tusks[1];
  if (t > 0.35 && ear) lost.push([add(off(add(add(ear.c, ear.dir, 0.24 * ear.s), up, 0.2 * ear.s), 3), up, 0.02), 0.16 * ear.s]);
  if (t > 0.55 && tusk) lost.push([off(tusk.p[2], 4), 0.17]);
  if (t > 0.8) lost.push([tip, 0.2]);
  if (t > 0.9 && ear) lost.push([off(add(add(shape.head.ears[1].c, ear.dir, 0.1), up, -0.3 * ear.s), 3), 0.2]);
  // The ground it stands in
  const mid = [(lo[0] + hi[0]) / 2, 0, 0], rx = (hi[0] - lo[0]) / 2 + 0.22, rz = Math.max(hi[2], -lo[2]) + 0.3, deep = { jungle: 0.1, desert: 0.16 + 0.42 * t, sea: 0.14 + 0.16 * t, snow: 0.1 + 0.2 * t }[where];
  const ground = (x, z) => {
    const u = (x - mid[0]) / rx, v = z / rz, r = Math.sqrt(u * u + v * v) + 0.06 * noise(x * 2, 1, z * 2);
    if (r > 1.35) return -1;
    let y = deep * (1 - ramp(0.35, 1.05, r)) + 0.02 * noise(x * 3, 7, z * 3) * (r < 1 ? 1 : 0.3) + 0.045;
    if (where === 'desert') y += 0.013 * Math.sin((x * 1.0 + z * 0.35 + 0.12 * noise(x * 2.5, 3, z * 2.5)) * 42) * ramp(0, 0.12, y) + 0.1 * t * noise(x * 1.1 + 5, 2, z * 1.1);
    if (where === 'sea') y += 0.009 * Math.sin((z * 1.0 + 0.2 * noise(x * 2, 3, z * 2)) * 48);
    return y;
  };
  const rim = (x, z) => (Math.hypot((x - mid[0]) / rx, z / rz) + 0.045 * noise(x * 2, 1, z * 2) - 1) * Math.min(rx, rz) * 0.85;
  if (where === 'jungle') {
    // A tree has taken root on its back; the roots feel their way down over the stone.
    const top = off(add(c, [-l * 0.12, h, 0.02]), 0), seat = land(top[0], top[2]), size = 0.35 + 0.65 * t;
    if (t > 0.12) {
      const p = [add(seat, up, -0.03), add(seat, [0.03, 0.2 * size, 0.02]), add(seat, [-0.03, 0.42 * size, -0.02]), add(seat, [0.04, 0.62 * size, 0.02])];
      put('bark', tube(p, [0.085 * size, 0.062 * size, 0.05 * size, 0.032 * size], 14, 0, 0.02));
      for (let i = 0; i < Math.round(5 + 7 * size); i++) {
        const a = i * 2.4 + next(), y = 0.3 + 0.35 * next(), b0 = add(p[2], up, (y - 0.42) * size), dir = unit([Math.cos(a), 0.55 + 0.5 * next(), Math.sin(a)]), b1 = add(b0, dir, (0.2 + 0.12 * next()) * size);
        put('bark', tube([b0, add(add(b0, dir, 0.1 * size), up, -0.015), b1], [0.026 * size, 0.02 * size, 0.013], 6, 0));
        for (let j = 0; j < 9; j++) { const v = unit([next() - 0.5, next() * 0.9 - 0.2, next() - 0.5]), q = add(b1, v, 0.05 * size), d = unit(add(v, [0, -0.25, 0])), n = unit(cross(d, [0.3, 1, 0.2])); put('leaf', ell(add(q, d, 0.03 * size), [0.062 * size + 0.012, 0.0125, 0.03 * size + 0.006], 0, 0, axes(d, unit(cross(n, d)), n))); }
      }
      for (let r = 0; r < Math.round(4 + 9 * t); r++) {
        // Walk down the surface
        let a = (r / Math.round(4 + 9 * t)) * 6.283 + next() * 0.5, q = add(seat, [Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05]), way = [Math.cos(a), 0, Math.sin(a)];
        const path = [add(seat, up, 0.05)], steps = Math.round(8 + 34 * t * (0.5 + 0.5 * next()));
        for (let i = 0; i < steps; i++) {
          const n = slope(...q), fall = add([0, -1, 0], n, n[1]);
          way = unit(add(add(way.map((v) => v * 0.8), fall, 0.55), [next() - 0.5, 0, next() - 0.5], 0.75)); way = unit(add(way, n, -(way[0] * n[0] + way[1] * n[1] + way[2] * n[2])));
          q = add(q, way, 0.055); q = add(q, slope(...q), -E(...q) + 0.004);
          if (q[1] < 0.03 || E(...q) > 0.03) { path.push([q[0], Math.max(-0.01, q[1]), q[2]]); break; }
          if (i % 2) path.push(q);
        }
        if (path.length > 2) put('bark', tube(path, path.map((_, i) => mix(0.042, 0.0125, i / (path.length - 1)) * (0.55 + 0.6 * size)), path.length * 3, 0, 0.008));
      }
    }
    // Hanging vines, ferns at the feet
    for (let i = 0; i < Math.round(9 * t); i++) { const z = (next() - 0.5) * 1.5 * w, a = land(c[0] + (next() - 0.4) * 1.7 * l, (z < 0 ? -1 : 1) * (0.5 * w + Math.abs(z) * 0.55)), n = slope(...a), long = 0.22 + 0.4 * next(), p = [add(a, n, -0.01), add(add(a, n, 0.035), up, -long * 0.35), add(add(a, n, 0.03), up, -long * 0.7), add(add(a, n, 0.05), up, -long)].map((q) => { const d = E(...q); return d < 0.012 ? add(q, slope(...q), 0.014 - d) : q; }); put('leaf', tube(p, 0.0125, 10, 0)); const [line] = curve(p, 9); line.forEach((q, j) => { const s = j % 2 ? 1 : -1, d = unit([n[2] * s + n[0] * 0.6, -0.5, -n[0] * s + n[2] * 0.6]); put('leaf', ell(add(q, d, 0.028), [0.036, 0.022, 0.0115], 0, 0, axes(d, unit(cross(n, d)), unit(cross(d, unit(cross(n, d))))))); }); }
    for (let i = 0; i < Math.round(5 + 8 * t); i++) { const a = next() * 6.283, k = 0.62 + 0.28 * next(), x = mid[0] + Math.cos(a) * rx * k, z = Math.sin(a) * rz * k, y = ground(x, z); if (E(x, y + 0.08, z) < 0.09) continue; const s = 0.6 + 0.7 * next(); for (let j = 0; j < 7; j++) { const b = j * 0.9 + next() * 0.4, d = [Math.cos(b), 0, Math.sin(b)], p = [[x, y - 0.02, z], [x + d[0] * 0.06 * s, y + 0.1 * s, z + d[2] * 0.06 * s], [x + d[0] * 0.14 * s, y + 0.13 * s, z + d[2] * 0.14 * s], [x + d[0] * 0.21 * s, y + 0.08 * s, z + d[2] * 0.21 * s]]; put('leaf', tube(p, [0.012, 0.0125, 0.0115, 0.01], 8, 0)); const [line] = curve(p, 8); line.slice(2).forEach((q, m) => { for (const e of [1, -1]) { const g = unit([d[2] * e + d[0] * 0.4, -0.12, -d[0] * e + d[2] * 0.4]); put('leaf', ell(add(q, g, 0.024 * s * (1 - m / 9)), [0.034 * s * (1.05 - m / 8) + 0.006, 0.0105, 0.0125], 0, 0, axes(g, up, unit(cross(g, up))))); } }); } }
  }
  if (where === 'desert') for (let i = 0; i < 2; i++) { const a = i ? 2.3 : 5.3, x = mid[0] + Math.cos(a) * rx * 0.78, z = Math.sin(a) * rz * 0.8, y = ground(x, z), s = i ? 0.75 : 1; if (E(x, y + 0.15, z) < 0.1) continue; put('leaf', cap([x, y - 0.03, z], [x, y + 0.34 * s, z], 0.052 * s, 0.05 * s, 0)); for (const [e, b] of [[1, 0.13], [-1, 0.19]]) put('leaf', tube([[x, y + b * s, z], [x + 0.1 * e * s, y + (b + 0.005) * s, z], [x + 0.115 * e * s, y + (b + 0.12) * s, z]], [0.036 * s, 0.036 * s, 0.032 * s], 8, 0, 0.01)); }
  if (where === 'sea') {
    for (let i = 0; i < Math.round(6 + 22 * t); i++) { // corals
      const a = land(mix(lo[0], hi[0], 0.08 + 0.75 * next()), (next() - 0.5) * 1.3 * w), n = slope(...a), s = 0.5 + 0.8 * next(), kind = i % 3;
      if (a[1] < deep) continue;
      if (kind === 0) for (let j = 0; j < 6; j++) { const b = j * 1.05, d = unit(add(n, [Math.cos(b) * 0.8, 0.35, Math.sin(b) * 0.8])), m = add(a, d, 0.08 * s); put('red', tube([add(a, n, -0.02), m, add(m, unit(add(d, up, 0.7)), 0.08 * s)], [0.02, 0.017, 0.0135], 5, 0), cap(m, add(m, unit([d[2], 0.8, -d[0]]), 0.055 * s), 0.0145, 0.0125, 0)); }
      if (kind === 1) { put('cream', ell(add(a, n, 0.02), [0.075 * s, 0.062 * s, 0.075 * s], 0, 0, upright(n))); }
      if (kind === 2) for (let j = 0; j < 5; j++) { const b = j * 1.257 + 0.4, p = add(a, [Math.cos(b) * 0.034 * s, 0, Math.sin(b) * 0.034 * s]); put('gold2', cap(add(p, n, -0.02), add(p, n, (0.05 + 0.05 * next()) * s), 0.021 * s, 0.026 * s, 0)); }
    }
    for (let i = 0; i < Math.round(30 + 90 * t); i++) { const a = off(add(c, [(next() - 0.5) * 2 * l, (next() - 0.5) * 1.8 * h, (next() < 0.5 ? -1 : 1) * w * 1.3]), 0); let q = a; for (let k = 0; k < 14; k++) q = add(q, slope(...q), -0.8 * E(...q)); if (Math.abs(E(...q)) > 0.01 || q[1] < deep) continue; const n = slope(...q), r = 0.014 + 0.014 * next(); list.push({ q: pack(cap(add(q, n, -0.01), add(q, n, r * 1.1), r * 1.25, r * 0.75, 0)), tone: 'bone', k: 0 }, { q: pack({ ...ell(add(q, n, r * 1.9), [r * 0.42, r * 0.8, r * 0.42], 0, 0, upright(n)), op: 1 }), tone: 'dark', k: 0 }); }
    for (const u of [0.32, 0.62]) { const a = land(mix(lo[0], hi[0], u), w * 0.45), n = slope(...a); if (a[1] > deep) put('orange', { ...flat('star', add(a, n, 0.012), 0.11, 0.11, 0.021, 0, axes(unit(cross(n, [0, 0.3, 1])), unit(cross(n, unit(cross(n, [0, 0.3, 1])))), n)) }); }
    for (let i = 0; i < Math.round(4 + 7 * t); i++) { const a = next() * 6.283, x = mid[0] + Math.cos(a) * rx * 0.8, z = Math.sin(a) * rz * 0.82, y = ground(x, z), high = 0.3 + 0.55 * next(); if (E(x, y + 0.2, z) < 0.1) continue; for (let j = 0; j < 3; j++) { const o = j * 0.045 - 0.045, p = [0, 1, 2, 3, 4].map((k) => [x + o + 0.045 * Math.sin(k * 1.7 + a + j), y - 0.02 + (high * k * (1 - 0.15 * j)) / 4, z + o * 0.6 + 0.04 * Math.cos(k * 1.4 + a)]); const [line, rr] = curve(p, 12, [0.022, 0.026, 0.026, 0.02, 0.0125]); line.slice(1).forEach((q, k) => { const m = add(line[k], sub(q, line[k]), 0.5), d = unit(sub(q, line[k])); put('leaf', ell(m, [rr[k] * 1.25, len(sub(q, line[k])) * 0.85, 0.0135], 0, 0, upright(d, [Math.sin(k * 0.5), 0, Math.cos(k * 0.5)]))); }); } }
  }
  const boxes = new Map(), S = 0.16;
  const near = (x, y, z) => { const a = Math.floor(x / S), b = Math.floor(y / S), e = Math.floor(z / S), key = a + 64 + 256 * (b + 64 + 256 * (e + 64)); let g = boxes.get(key); if (!g) { const m = [a, b, e].map((v) => (v + 0.5) * S); g = list.filter((o) => far(o.q, ...m) < S * 0.9 + 0.09); boxes.set(key, g); } return g; };
  const stone = (x, y, z) => {
    let d = E(x, y, z);
    if (d > 0.13 || d < -0.2) return d;
    const wind = where === 'desert' ? 1 : 0.35, rain = where === 'jungle' || where === 'sea' ? 1 : 0.5;
    d += t * (0.034 * Math.max(0, rough(x * 2.4, y * 2.4, z * 2.4) + 0.12) * 2 + 0.013 * rough(x * 13, y * 13, z * 13) + 0.005 * noise(x * 42, y * 42, z * 42));
    d += t * rain * 0.02 * (1 - Math.abs(noise(x * 7, y * 0.9, z * 7))) ** 5 + t * wind * 0.022 * (0.5 + 0.5 * Math.sin((y + 0.05 * noise(x * 2, y * 2, z * 2)) * 52 + 2 * noise(x * 4, y * 3, z * 4))) ** 2;
    const e = cells(x * 1.5 + 3, y * 1.5, z * 1.5);
    d += t * 0.045 * clamp(1 - e / (0.02 + 0.03 * t), 0, 1) * (t > 0.2 ? 1 : 0);
    for (const [q, r] of lost) d = Math.max(d, r - Math.hypot(x - q[0], y - q[1], z - q[2]) - 0.05 * rough(x * 7, y * 7, z * 7));
    return d;
  };
  const cover = (x, y, z) => { // moss, sand or snow on what faces up
    const n = slope(x, y, z);
    if (where === 'jungle') return ramp(0.15, 0.85, n[1] + 0.7 * noise(x * 3.1, y * 3.1, z * 3.1)) * ramp(0.05, 0.7, t) * (0.62 + 0.6 * noise(x * 23, y * 23, z * 23));
    if (where === 'snow') return ramp(0.2, 0.75, n[1]) * (0.3 + 0.7 * t) * 3.2 * (0.9 + 0.2 * noise(x * 6, y * 6, z * 6));
    return ramp(0.55, 0.95, n[1]) * t * (0.7 + 0.5 * noise(x * 9, y * 9, z * 9));
  };
  const icicles = where === 'snow' ? Array.from({ length: Math.round(34 * t) }, () => { const x = mix(lo[0], hi[0], 0.06 + 0.9 * next()), z = (next() - 0.5) * 2 * w * 0.9; let y = deep + 0.06; while (y < hi[1] && E(x, y, z) > 0.005) y += 0.012; const long = 0.08 + 0.2 * next(); return y < hi[1] && y > deep + 0.2 ? { q: pack(cap([x, y + 0.02, z], [x, Math.max(deep, y - long), z], 0.026, 0.007, 0)), tone: 'glass', k: 0.02 } : null; }).filter(Boolean) : [];
  list.push(...icicles);
  const pad = where === 'jungle' && t > 0.12 ? 0.95 * (0.35 + 0.65 * t) : 0.12;
  return {
    lo: [mid[0] - rx * 1.28, 0, -rz * 1.28], hi: [mid[0] + rx * 1.28, Math.max(hi[1] + 0.1, off(add(c, [0, h, 0]), 0)[1] + pad), rz * 1.28],
    value: (x, y, z) => {
      let d = stone(x, y, z);
      if (d < 0.09 && d > -0.05) d -= 0.026 * Math.max(0, cover(x, y, z));
      const g = ground(x, z), e = g > -0.5 ? both((y - g) * 0.72, rim(x, z), 0.05) : 0.4;
      d = soft(d, e, where === 'jungle' ? 0.03 : 0.06);
      for (const o of near(x, y, z)) { const f = far(o.q, x, y, z); d = o.q.op ? Math.max(d, -f) : soft(d, f, o.k); }
      return Math.max(d, -y);
    },
    tint: (x, y, z, n) => {
      let best = 0.012, tone = null;
      for (const o of near(x, y, z)) { const f = Math.abs(far(o.q, x, y, z)); if (f < best) (best = f), (tone = o.tone); }
      const grain = 1 + 0.3 * rough(x * 15, y * 15, z * 15), g = ground(x, z);
      if (tone === 'leaf') return dim(tint(where === 'sea' ? [0.1, 0.22, 0.1, 0] : [0.12, 0.27, 0.06, 0], [0.3, 0.42, 0.1, 0], 0.5 + noise(x * 9, y * 9, z * 9)), grain);
      if (tone === 'gold2') return dim([0.75, 0.48, 0.12, 0], grain);
      if (tone === 'orange') return dim([0.78, 0.26, 0.07, 0], grain);
      if (tone === 'glass') return [0.72, 0.86, 0.95, 0.35];
      if (tone) return dim(TONES[tone], grain * (tone === 'bark' ? 1.1 : 1));
      if (Math.abs(y - g) < 0.03 && stone(x, y, z) > 0.012) return dim({ jungle: [0.16, 0.1, 0.055, 0], desert: [0.72, 0.52, 0.31, 0], sea: [0.62, 0.55, 0.42, 0], snow: [0.86, 0.9, 0.96, 0] }[where], grain);
      const rock = tint({ jungle: [0.33, 0.32, 0.28, 0], desert: [0.55, 0.36, 0.22, 0], sea: [0.28, 0.33, 0.3, 0], snow: [0.36, 0.38, 0.41, 0] }[where], { jungle: [0.17, 0.17, 0.15, 0], desert: [0.42, 0.24, 0.14, 0], sea: [0.14, 0.2, 0.2, 0], snow: [0.22, 0.23, 0.26, 0] }[where], 0.5 + 1.2 * rough(x * 2.2, y * 2.2, z * 2.2));
      const lichen = clamp((rough(x * 5 + 3, y * 5, z * 5) - 0.16) * 9, 0, 1) * t, skin = tint(rock, where === 'desert' ? [0.7, 0.5, 0.3, 0] : [0.55, 0.56, 0.42, 0], lichen * 0.65), k = clamp(cover(x, y, z) * 1.8, 0, 1);
      return dim(tint(skin, { jungle: [0.13, 0.24, 0.045, 0], desert: [0.72, 0.52, 0.31, 0], sea: [0.6, 0.55, 0.42, 0], snow: [0.88, 0.92, 0.97, 0.05] }[where], k), grain);
    },
  };
}

/** A list of solids that is quick to ask, with the nearest one's material. */
function crowd(list, S = 0.13) {
  const all = list.map((p) => ({ q: pack(p), tone: p.tone })), boxes = new Map();
  const near = (x, y, z) => { const a = Math.floor(x / S), b = Math.floor(y / S), c = Math.floor(z / S), key = a + 64 + 256 * (b + 64 + 256 * (c + 64)); let g = boxes.get(key); if (!g) { const m = [a, b, c].map((v) => (v + 0.5) * S); boxes.set(key, (g = all.filter((o) => far(o.q, ...m) < S * 0.87 + 0.08))); } return g; };
  return {
    value: (x, y, z) => { let d = 0.08; for (const { q } of near(x, y, z)) { const f = far(q, x, y, z); d = q.op ? Math.max(d, -f) : soft(d, f, q.k); } return d; },
    tone: (x, y, z) => { let best = 0.02, tone = 'stone'; for (const o of near(x, y, z)) { const f = Math.abs(far(o.q, x, y, z)); if (f < best) (best = f), (tone = o.tone); } return tone; },
  };
}
const material = (tone, x, y, z) => { const c = TONES[tone] ?? TONES.stone; if (tone === 'glow') return [c[0], c[1], c[2], 2.35]; if (tone === 'wave') return tint(dim(c, 0.8), [0.75, 0.88, 0.9, 0.2], clamp(noise(x * 30, y * 40, z * 30) * 2 - 0.5, 0, 1) * 0.6); return dim(c, 1 + (c[3] ? 0.1 : 0.2) * noise(x * 26, y * 26, z * 26) + (tone === 'wood' ? 0.18 * noise(x * 8, y * 90, z * 90) : 0)); };

export const BELLIES = { window: { name: 'A window in its side' }, glass: { name: 'Clear all around' } };
/** It ate something. The belly is hollow and lit from within by what stands in it. */
export function eaten(V, { lo, hi }, idea, things, shape) {
  const { c, l, h, w } = shape.core, shell = 0.048, ground = c[1] - h * 0.6, open = (idea.belly ?? 'window') === 'window', T = crowd(things), m = Math.min(l, h, w), E = (x, y, z) => look(V, x, y, z);
  const ask = (x, y, z) => { const q = shape.back([x, y, z]), a = (q[0] - c[0]) / (l * 0.6), b = (q[1] - c[1] - 0.02) / (h * 0.6); return { q, win: (Math.hypot(a, b) - 1) * h * 0.56, turn: Math.atan2(b, a), inside: (Math.hypot((q[0] - c[0]) / l, (q[1] - c[1]) / h, (q[2] - c[2]) / w) - 0.985) * m }; };
  const ring = (d, win) => Math.hypot(Math.max(Math.abs(win - 0.012) - 0.017, 0), Math.max(Math.abs(d + 0.012) - 0.026, 0)) - 0.011;
  const bolt = (d, win, t) => { const n = 26, a = (t / 6.28318) * n, arc = Math.abs(a - Math.round(a)) / n * 6.283 * h * 0.62; return Math.hypot(win - 0.012, d - 0.022, arc) - 0.0125; };
  const value = (x, y, z) => {
    const d = E(x, y, z);
    if (d > 0.07) return Math.max(d, -y);
    const { q, win, turn, inside } = ask(x, y, z), side = Math.abs(q[2] - c[2]);
    let v = d;
    if (inside < 0.1) {
      const hollow = both(both(d + shell, inside, 0.03), ground - q[1], 0.02);
      v = both(v, -hollow, 0.008);
      if (open && side > w * 0.25) { v = both(v, -win, 0.006); if (Math.abs(d) < 0.09 && Math.abs(win) < 0.09) v = Math.min(v, ring(d, win), bolt(d, win, turn)); }
      if (inside < 0) v = Math.min(v, T.value(x, y, z));
    }
    return Math.max(v, -y);
  };
  return {
    lo: lo.map((v, i) => (i === 1 ? 0 : v - 0.05)), hi: hi.map((v) => v + 0.05), value,
    tint: (x, y, z) => {
      const d = E(x, y, z);
      if (d > 0.05) return null;
      const { q, win, turn, inside } = ask(x, y, z);
      if (inside < 0 && T.value(x, y, z) < 0.009) return material(T.tone(x, y, z), x, y, z);
      if (open && Math.abs(q[2] - c[2]) > w * 0.25 && Math.min(ring(d, win), bolt(d, win, turn)) < 0.006) return dim(TONES.brass, 0.9 + 0.2 * noise(x * 20, y * 20, z * 20));
      if (inside < 0.02 && d < -shell * 0.7) { if (q[1] < ground + 0.012) { const s = q[2] * 13, k = Math.abs(s - Math.round(s)); return dim(tint([0.36, 0.19, 0.085, 0], [0.16, 0.075, 0.035, 0], hash(Math.round(s)) * 0.8), (k > 0.46 ? 0.35 : 1) * (1 + 0.25 * noise(q[0] * 9, 1, q[2] * 90))); } return open ? dim([0.4, 0.085, 0.07, 0], 0.9 + 0.35 * rough(x * 6, y * 6, z * 6)) : null; }
      return null;
    },
  };
}

/** The sound of a voice, wound around the elephant from tail to trunk: time runs along it, high notes on its back, low ones below. */
export function sung(V, { lo, hi }, idea, shape) {
  const path = [shape.at(add(shape.core.c, [-shape.core.l * 0.95, shape.core.h * 0.1, 0]), 0), shape.at(add(shape.core.c, [-shape.core.l * 0.4, 0.03, 0]), 0), shape.at(add(shape.core.c, [shape.core.l * 0.3, 0.05, 0]), 0), shape.at(shape.head.c, 1), ...shape.trunk.p.slice(1).map((q) => shape.at(q, 2))], [line] = curve(path, 72), run = [0];
  for (let i = 1; i < line.length; i++) run.push(run[i - 1] + len(sub(line[i], line[i - 1])));
  const L = run.at(-1), E = (x, y, z) => look(V, x, y, z), { n, m, data, mean = 0.4 } = idea.sound, bytes = typeof data === 'string' ? Uint8Array.from(atob(data), (ch) => ch.charCodeAt(0)) : data, amp = idea.loud ?? 0.6;
  // How thick the elephant is around the path, measured in twelve directions
  const fat = line.map((p, i) => { const g = unit(sub(line[Math.min(line.length - 1, i + 1)], line[Math.max(0, i - 1)])), a = unit(cross(g, [0, 0, 1])), b = cross(g, a), r = []; for (let k = 0; k < 12; k++) { const t = k * 0.5236, v = add(a.map((q) => q * Math.cos(t)), b, Math.sin(t)); let s = 0; while (s < 0.8 && E(p[0] + v[0] * s, p[1] + v[1] * s, p[2] + v[2] * s) < 0) s += 0.02; r.push(s); } r.sort((p1, p2) => p1 - p2); return Math.max(0.05, r[6]); });
  const level = (t, f) => { const x = clamp(t, 0, 1) * (n - 1.001), y = clamp(f, 0, 1) * (m - 1.001), i = x | 0, j = y | 0, u = x - i, v = y - j, g = (a, b) => bytes[a * m + b] / 255; return (1 - u) * ((1 - v) * g(i, j) + v * g(i, j + 1)) + u * ((1 - v) * g(i + 1, j) + v * g(i + 1, j + 1)); };
  const find = (x, y, z) => { let best = 1e9, k = 0, t = 0; for (let i = 0; i < line.length - 1; i++) { const p = line[i], q = line[i + 1], ex = q[0] - p[0], ey = q[1] - p[1], ez = q[2] - p[2], wx = x - p[0], wy = y - p[1], wz = z - p[2], s = clamp((wx * ex + wy * ey + wz * ez) / (ex * ex + ey * ey + ez * ez), 0, 1), d = (wx - ex * s) ** 2 + (wy - ey * s) ** 2 + (wz - ez * s) ** 2; if (d < best) (best = d), (k = i), (t = s); } const p = line[k], q = line[k + 1], R = Math.sqrt(best), g = unit(sub(q, p)), a = unit(cross([0, 0, 1], g)), v = sub([x, y, z], add(p, sub(q, p), t)); return { s: (run[k] + (run[k + 1] - run[k]) * t) / L, R, f: 0.5 + 0.5 * clamp((v[0] * a[0] + v[1] * a[1] + v[2] * a[2]) / (R || 1), -1, 1), r: mix(fat[k], fat[k + 1], t) }; };
  const waves = Math.round(n * 0.75);
  const wave = (x, y, z) => { const { s, R, f, r } = find(x, y, z), on = 1 - ramp(1.12, 1.5, R / r); if (on <= 0) return 0; const v = level(s, f), ring = 0.5 + 0.5 * Math.cos(s * waves * 6.28318); return on * amp * Math.min(0.24, 0.62 * r) * (v * (0.35 + 0.65 * ring) * 1.25 - mean * 0.22) * ramp(0, 0.03, s); };
  return {
    lo: lo.map((v, i) => (i === 1 ? 0 : v - 0.24)), hi: hi.map((v) => v + 0.24),
    value: (x, y, z) => { const d = E(x, y, z); if (d > 0.27 || d < -0.12) return Math.max(d, -y); return Math.max((d - wave(x, y, z)) * 0.8, -y); },
    tint: (x, y, z) => { const { s, f, r, R } = find(x, y, z), v = level(s, f) * (1 - ramp(1.12, 1.55, R / r)), steps = [[0.05, 0.03, 0.2], [0.45, 0.04, 0.35], [0.95, 0.25, 0.1], [1, 0.85, 0.35]], t = clamp(v * 1.15, 0, 0.999) * 3, k = t | 0; return [...[0, 1, 2].map((i) => mix(steps[k][i], steps[k + 1][i], t - k)), 0.12]; },
  };
}
