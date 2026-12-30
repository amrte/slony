// Crafts of many small pieces: glass lattices like those of radiolarians, beads set into wax, and coils of paper.
import { noise, hash } from './relief.js';
import { ALL } from './extras.js';
import { tinted } from './tint.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, L = Object.fromEntries(ALL.map((n, i) => [n, i]));
const lin = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dim = (a, k, w = 0) => [a[0] * k, a[1] * k, a[2] * k, w], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const softly = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)); return Math.min(a, b) - (h * h) / (4 * k); };
const seg = (p, a, b) => { const e = sub(b, a), w = sub(p, a), t = clamp(dot(w, e) / (dot(e, e) || 1e-9)); return [Math.hypot(w[0] - e[0] * t, w[1] - e[1] * t, w[2] - e[2] * t), t]; };
const outward = (P, v, e = 0.03) => unit(P.grad(...v, e));

/** Things in space that can be asked for by place. */
export function store(size) { const box = new Map(), key = (a, b, c) => a + 512 + 1024 * (b + 512 + 1024 * (c + 512)); return { put(o, lo, hi = lo) { const [a, b] = [lo, hi].map((v) => v.map((x) => Math.floor(x / size))); for (let i = a[0]; i <= b[0]; i++) for (let j = a[1]; j <= b[1]; j++) for (let k = a[2]; k <= b[2]; k++) { const q = key(i, j, k); box.has(q) ? box.get(q).push(o) : box.set(q, [o]); } }, at: (x, y, z) => box.get(key(Math.floor(x / size), Math.floor(y / size), Math.floor(z / size))) ?? [] }; }
/** Dots on the skin (or at a depth below it), as close as `gap` allows and no closer. */
export function scatter(P, gap, { seed = 0, depth = 0, tries = 60000, keep = () => true } = {}) {
  const span = P.hi.map((v, i) => v - P.lo[i]), list = [], most = gap * 1.05, near = store(most);
  for (let i = 0; i < tries; i++) {
    let v = [0, 1, 2].map((a) => P.lo[a] + hash(i, a, 17 + seed) * span[a]), d = P.value(...v) + depth; if (Math.abs(d) > 0.07) continue;
    for (let k = 0; k < 3; k++) { const g = outward(P, v, 0.02); v = v.map((x, a) => x - g[a] * d); d = P.value(...v) + depth; } if (Math.abs(d) > 0.006 || !keep(v)) continue;
    if (near.at(...v).some((o) => Math.hypot(o.c[0] - v[0], o.c[1] - v[1], o.c[2] - v[2]) < gap)) continue; const o = { c: v, n: outward(P, v), i: list.length, r: hash(i, 7, seed) }; list.push(o); near.put(o, v.map((x) => x - gap), v.map((x) => x + gap));
  }
  return list;
}
/** Pushes dots apart, a little at a time, until they lie as evenly as beads in a bowl. */
export function settle(P, list, gap, rounds = 14) {
  for (let t = 0; t < rounds; t++) {
    const near = store(gap); for (const o of list) near.put(o, o.c.map((v) => v - gap), o.c.map((v) => v + gap));
    const moved = list.map((o) => { const f = [0, 0, 0]; for (const p of near.at(...o.c)) if (p !== o) { const w = sub(o.c, p.c), l = Math.hypot(...w) || 1e-4; if (l < gap && dot(o.n, p.n) > 0) for (let k = 0; k < 3; k++) f[k] += (w[k] / l) * (gap - l) * 0.42; } let c = o.c.map((v, k) => v + f[k]); const g = outward(P, c, 0.02), d = P.value(...c); return c.map((v, k) => v - g[k] * d); }); list.forEach((o, i) => { o.c = moved[i]; });
  }
  for (const o of list) o.n = outward(P, o.c); return list;
}
/** Which dot a place belongs to, and how far it is to the border of its field. */
export function fields(list, gap) {
  const reach = gap * 1.9, near = store(gap); for (const o of list) near.put(o, o.c.map((x) => x - reach), o.c.map((x) => x + reach)); const hit = { own: null, d: 9, edge: 9, two: null, three: null };
  return (x, y, z, round = 0) => { const l = near.at(x, y, z); hit.own = null; if (!l.length) return hit; let a = 1e9; for (const o of l) { const d = (x - o.c[0]) ** 2 + (y - o.c[1]) ** 2 + (z - o.c[2]) ** 2; if (d < a) (a = d), (hit.own = o); } const p = hit.own; let e = 9, sum = 0; hit.two = hit.three = null; for (const o of l) if (o !== p) { const w = ((x - o.c[0]) ** 2 + (y - o.c[1]) ** 2 + (z - o.c[2]) ** 2 - a) / (2 * Math.hypot(o.c[0] - p.c[0], o.c[1] - p.c[1], o.c[2] - p.c[2])); if (round) sum += Math.exp(-w / round); if (w < e) (hit.three = hit.two), (hit.two = o), (e = w); } hit.edge = round && sum ? -Math.log(sum) * round : e; hit.d = Math.sqrt(a); return hit; };
}
/** The corners where three fields meet. */
function corners(P, list, gap, depth = 0) { const near = store(gap * 1.2), out = [], done = new Set(); for (const o of list) near.put(o, o.c.map((x) => x - gap * 1.9), o.c.map((x) => x + gap * 1.9)); for (const a of list) { const l = near.at(...a.c).filter((o) => o.i > a.i); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const b = l[i], c = l[j], u = sub(b.c, a.c), v = sub(c.c, a.c), uv = cross(u, v), m = 2 * dot(uv, uv); if (m < 1e-9) continue; const uu = dot(u, u), vv = dot(v, v), t1 = cross(uv, u).map((x) => x * vv), t2 = cross(v, uv).map((x) => x * uu), q = a.c.map((x, k) => x + (t1[k] + t2[k]) / m), r = Math.hypot(...sub(q, a.c)); if (r > gap * 1.15 || near.at(...q).some((o) => o !== a && o !== b && o !== c && Math.hypot(...sub(o.c, q)) < r - 1e-4)) continue; const d = P.value(...q) + depth; if (Math.abs(d) > gap * 0.4) continue; const n = outward(P, q), p = q.map((x, k) => x - n[k] * d), k = p.map((x) => Math.round(x / 0.012)).join(); if (done.has(k)) continue; done.add(k); out.push({ c: p, n, i: out.length }); } } return out; }

/* ---------- Radiolarian: a skeleton of glass, one lattice inside the other (after Haeckel, 1862) ---------- */
export const OPAL = [{ a: '#e9e6dc', b: '#bcd3d6', c: '#e6c9c4' }, { a: '#e8b25c', b: '#c46f2a', c: '#f6dca0' }, { a: '#7fd8e6', b: '#3f7fd0', c: '#b9a4f0', glow: 0.32 }, { a: '#dfe8d2', b: '#8fb89a', c: '#f0e7c0' }].map((o) => ({ ...o, a: lin(o.a), b: lin(o.b), c: lin(o.c) }));
export function radiolarian(P, at, { size = 0.5, seed = 0, inks, set = {} }) {
  const G = { ...tinted(OPAL[seed % 4], inks) }; G.glow = set.glow ?? G.glow ?? 0; const spine = 2 * (set.spines ?? 0.5), turn = Math.floor(seed / 4), gap = 0.088 + 0.07 * size, bar = (0.0135 + 0.006 * size) * (0.6 + 0.8 * (set.bars ?? 0.5)), thick = 0.032, clear = (v, r = 0.05) => P.eyes.every((e) => Math.hypot(...sub(v, e.c)) > e.r + r);
  const outer = scatter(P, gap, { seed: turn }), of = fields(outer, gap), knots = corners(P, outer, gap), deep = 0.17, gap2 = gap * 0.8, inner = scatter(P, gap2, { seed: turn + 50, depth: deep }), of2 = inner.length > 12 && (set.inner ?? 'yes') !== 'no' ? fields(inner, gap2) : null, rods = store(0.08), rod = (a, b, r, s) => { const m = Math.max(r, s) + 0.03; rods.put({ a, b, r, s }, a.map((v, i) => Math.min(v, b[i]) - m), a.map((v, i) => Math.max(v, b[i]) + m)); };
  for (const k of knots) {
    const q = at(...k.c), f = q.limb, r = hash(k.i, 3, turn); if (f.tusk || !clear(k.c, 0.08)) continue; const high = f.sheet ? 0.35 : f.part === L.legs ? 0.4 * ramp(0.12, 0.4, k.c[1]) : f.part === L.trunk ? 0.4 : 1, long = r > 0.8 ? 0.2 + 0.14 * hash(k.i, 5) : 0.045 + 0.05 * hash(k.i, 5);
    if (k.c[1] > 0.07 && spine > 0.04) rod(k.c, k.c.map((v, i) => v + k.n[i] * long * high * spine), r > 0.8 ? 0.017 : 0.0115, 0.0035);
    // Struts carry the inner shell
    if (of2 && r > 0.55) { const e = k.c.map((v, i) => v - k.n[i] * deep), d = P.value(...e); if (d < -deep * 0.8 && d > -deep * 1.25) rod(k.c, e, 0.0105, 0.0085); }
  }
  const sticks = (x, y, z) => { let d = 0.03; for (const o of rods.at(x, y, z)) { const [m, t] = seg([x, y, z], o.a, o.b); d = Math.min(d, m - o.r - (o.s - o.r) * t); } return d; };
  const shell = (d, of, w, x, y, z, t) => { if (Math.abs(d + t / 2) > 0.05) return Math.abs(d + t / 2) - t / 2; const h = of(x, y, z, 0.011); if (!h.own) return 9; const hole = h.edge - w; const s = Math.max(d - 0.004 * ramp(w, 0, h.edge), -d - t); return -softly(-s, -hole * 0.8, 0.014); };
  return {
    pad: 0.34,
    value: (x, y, z) => { const d = P.value(x, y, z); if (d > 0.36) return d - 0.3; const k = sticks(x, y, z), bead = P.bead(x, y, z); if (d > 0.05) return Math.min(k, bead); const q = at(x, y, z); if (q.limb.tusk) return Math.min(d, k, bead); let v = shell(d, of, bar, x, y, z, thick); for (const e of P.eyes) v = Math.min(v, Math.max(Math.abs(Math.hypot(x - e.c[0], y - e.c[1], z - e.c[2]) - e.r * 1.5) - 0.012, Math.abs(d + 0.012) - 0.016)); if (y < 0.03) v = Math.min(v, Math.max(d, 0.02 - 0.05 + y - 0.0)); if (of2 && d < -deep + 0.03 && d > -deep - 0.06) v = Math.min(v, shell(d + deep, of2, bar * 0.72, x, y, z, 0.022)); return Math.min(softly(v, k, 0.012), bead); },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return [0.012, 0.012, 0.02, 1.5]; const d = P.value(x, y, z), t = noise(x * 2.6, y * 2.6, z * 2.6), c = mix(mix(G.a, G.b, ramp(0.35, 0.7, t)), G.c, ramp(0.5, 0.75, noise(x * 3.1 + 9, y * 3.1, z * 3.1)) * 0.7), inside = ramp(-0.05, -0.12, d); return G.glow > 0.02 ? dim(mix(c, G.b, inside), 1, 2 + G.glow * (0.6 + 0.9 * ramp(0.0, 0.12, d) + 0.5 * inside)) : dim(mix(c, G.b, 0.5 * inside), 1.02, 1.5); },
  };
}

const sheetUp = ({ c, R }, v) => (v[0] - c[0]) * R[3] + (v[1] - c[1]) * R[4] + (v[2] - c[2]) * R[5];

/* ---------- Beads, one by one pressed into wax ---------- */
export const BEADS = [['#f4efe2', '#e0332c', '#f7b733', '#1f9ed1', '#15356f', '#ef7d2f', '#2fae66', '#17171b'], ['#101a3c', '#f2f0e6', '#4fc3d9', '#f05d8e', '#ffc94d', '#7a4fc0', '#2f7fd1', '#0b0f22'], ['#1f7a45', '#f2c53d', '#e2492f', '#0f4f38', '#f3ead2', '#f08a3c', '#3fb8a0', '#121a14'], ['#f7d7e2', '#e84f8a', '#fff3f0', '#7fcfd0', '#a45fc0', '#ffb36b', '#6fb7e8', '#5a2350']].map((p) => p.map(lin));
export function beads(P, at, { size = 0.5, seed = 0, of = null, inks, set = {} }) {
  const C = tinted(BEADS[seed % 4], inks), sun = 1.9 - 1.8 * (set.sun ?? 0.5), stars = Math.round(set.points ?? 10), b = 0.034 + 0.02 * size, h = b * 0.866, r = b * 0.51, last = { u: 0, s: 0, side: 9, tone: 0 };
  const star = (x, y, points, w) => { const d = Math.hypot(x, y), a = Math.atan2(y, x); return d / (1 + w * Math.cos(points * a)); };
  /** The colour of a bead: pictures are worked in rings around their middle, as the bead worker lays them. */
  const pick = (l, S, T, R) => {
    if (l.sheet) { const a = l.a, u = S, v = T, d = (star(u - 0.12 * a, v, Math.max(3, stars - 2), 0.16) / b) * (0.4 + 0.6 * sun), i = Math.floor(d); return [2, 2, 1, 1, 0, 3, 3, 4, 0, 5, 1, 2, 0, 3, 6, 6, 4, 0, 1, 5, 2, 0][Math.min(21, Math.max(0, i))]; }
    const girth = TAU * R, row = Math.round(S / h);
    if (l.part === L.trunk) { const k = 8, u = Math.abs((((T * k) % 1) + 1) % 1 - 0.5) * 2, v = ((row / 9) % 1 + 1) % 1, z = Math.abs(v - 0.5) * 2 + u; return [3, 4, 0, 1, 5, 2, 0][Math.min(6, Math.floor(z * 3.4))]; }
    if (l.part === L.legs) { if (row < 3) return 7; if (row < 5) return 2; const k = Math.max(4, Math.round(girth / (b * 9))), z = Math.abs((((T * k) % 1) + 1) % 1 - 0.5) * 9 + row; return [1, 1, 2, 0, 3, 3, 4, 0, 5, 6, 6, 0][((Math.floor(z) % 12) + 12) % 12]; }
    if (l.part === L.tail) return [1, 2, 0, 3][((row % 8) + 8) % 8 >> 1];
    // Suns on both flanks, a snake along the back, waves in between
    const mid = l.long * (l.part === L.head ? 0.5 : 0.42), side = Math.abs(Math.abs(T) - 0.27), x = S - mid, y = side * girth, d = (star(x, (Math.abs(T) - 0.27) * girth, stars, 0.14) / b) * sun, i = Math.floor(d);
    if (i < 11 && l.part === L.body) return [7, 2, 2, 5, 5, 1, 1, 0, 4, 3, 0][i];
    if (Math.abs(T) * girth < b * 2.6 + b * 1.4 * Math.sin(S * 16)) { const m = ((row % 6) + 6) % 6; return m < 3 ? 1 : 2; }
    const wave = row + 2.2 * Math.sin(T * TAU * 5); return [3, 3, 0, 4, 4, 0, 6, 6, 2, 5, 5, 0][((Math.floor(wave) % 12) + 12) % 12];
  };
  // On other animals the beads are laid freely, one beside the other: rows would be stretched there.
  let loose = null; if (of) { loose = store(b); for (const o of settle(P, scatter(P, b * 0.8, { tries: 300000 }), b)) { const q = at(...o.c), l = q.limb; if (l.tusk) continue; o.tone = pick(l, l.sheet ? q.U : q.S, l.sheet ? sheetUp(l, o.c) : q.T, l.sheet ? 0.3 : q.R); loose.put(o, o.c.map((v) => v - b), o.c.map((v) => v + b)); } }
  const bead = (d, q, x, y, z) => {
    if (loose) { let best = 9; for (const o of loose.at(x, y, z)) { const w = [x - o.c[0] - o.n[0] * r * 0.28, y - o.c[1] - o.n[1] * r * 0.28, z - o.c[2] - o.n[2] * r * 0.28], e = Math.hypot(...w) - r; if (e < best) { best = e; const t = dot(w, o.n); last.side = Math.sqrt(Math.max(0, dot(w, w) - t * t)); last.tone = o.tone; last.u = o.i; last.s = 0; last.l = 0; } } return Math.max(best, -(Math.hypot(last.side, (d - r * 1.3) * 0.8) - r * 0.36)); }
    const l = q.limb, flat = l.sheet, n = flat ? 0 : Math.max(5, Math.round((TAU * 1.0 * [0.045, 0.055, 0.068, 0.084, 0.103, 0.127, 0.157, 0.193, 0.238, 0.294, 0.362, 0.446, 0.55, 0.68].reduce((a, v) => (Math.abs(Math.log(v / q.R)) < Math.abs(Math.log(a / q.R)) ? v : a))) / b)), w = flat ? b : (TAU * q.R) / n, U = flat ? q.U / b : q.T * n, V = (flat ? q.V2 : q.S) / h, j0 = Math.round(V); let best = 9;
    for (let j = j0 - 1; j <= j0 + 1; j++) { const o = ((j % 2) + 2) % 2 * 0.5, i = Math.round(U - o) + o, x = (U - i) * w, y = (V - j) * h, m = Math.hypot(x, y), e = Math.hypot(x, y, d - r * 0.28) - r * Math.min(1.05, 0.4 + 0.6 * (w / b)); if (e < best) { best = e; last.side = m; last.u = i; last.s = j; last.tone = flat ? pick(l, i * b, j * h, 0.3) : pick(l, j * h, (((i / n + 0.5) % 1) + 1) % 1 - 0.5, q.R); last.l = l.id; } }
    return Math.max(best, -(Math.hypot(last.side, (d - r * 1.3) * 0.8) - r * 0.36));
  };
  const where = (x, y, z) => { const q = at(x, y, z); if (q.limb.sheet) { const { c, R } = q.limb; q.V2 = (x - c[0]) * R[3] + (y - c[1]) * R[4] + (z - c[2]) * R[5]; } return q; };
  return {
    pad: r * 1.4,
    value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (Math.abs(d) > r * 2) return Math.min(d - r * 0.4, eye); const q = where(x, y, z); if (q.limb.tusk) return Math.min(d, eye); return Math.min(d, bead(d, q, x, y, z), eye); },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return [0.012, 0.01, 0.012, 1.5]; const d = P.value(x, y, z), q = where(x, y, z); if (q.limb.tusk) return [0.82, 0.76, 0.62, 1.4]; const e = bead(d, q, x, y, z); let c = C[last.tone]; for (const o of P.eyes) { const m = Math.hypot(x - o.c[0], y - o.c[1], z - o.c[2]); if (m < o.r + b * 3.6) c = C[m < o.r + b * 1.3 ? 0 : m < o.r + b * 2.4 ? 1 : 2]; } if (e > r * 0.32) return [0.05, 0.03, 0.02, 1.2]; const own = 0.86 + 0.26 * hash(Math.round(last.u * 2), last.s, last.l); return dim(c, own * (last.side < r * 0.3 ? 0.3 : 1), 1.5); },
  };
}

/* ---------- Quilling: strips of paper, rolled up and pinched into shape, standing on their edges ---------- */
export const STRIPS = [['#e2574c', '#f2a65a', '#f6d365', '#59a5a0', '#2f6690', '#f4efe6'], ['#5b3f8c', '#a06cd5', '#e2a9f1', '#4f9dd9', '#f7c8e0', '#fff7ea'], ['#2d6a4f', '#74c69d', '#d8f3dc', '#e9c46a', '#e76f51', '#fbf5e9'], ['#1d1d22', '#6b6b72', '#f4f1ea', '#c8102e', '#e9e4d8', '#ffffff']].map((p) => p.map(lin));
export function quilled(P, at, { size = 0.5, seed = 0, inks, set = {} }) {
  const C = tinted(STRIPS[seed % 4], inks), turn = Math.floor(seed / 4), gap = 0.17 + 0.13 * size, pitch = 0.05 - 0.032 * (set.tight ?? 0.5), half = 0.0068, high = 0.012 + 0.044 * (set.high ?? 0.5), list = scatter(P, gap, { seed: turn, keep: (v) => { const n = outward(P, v); return P.value(...v.map((x, k) => x + n[k] * 0.13)) > 0.1 && P.eyes.every((e) => Math.hypot(...sub(v, e.c)) > e.r + gap * 0.28); } }); // not in a crease, where a coil would find no room
  // An open ring of its own around each eye
  for (const e of P.eyes) list.push({ c: e.c, n: e.n, i: list.length, r: 0.02, eye: true });
  const of = fields(list, gap); for (const o of list) { const u = unit(Math.abs(o.n[1]) < 0.9 ? [-o.n[2], 0, o.n[0]] : [1, 0, 0]); o.u = u; o.v = cross(o.n, u); o.hand = o.r > 0.5 ? 1 : -1; const q = at(...o.c), k = q.limb.sheet ? 1 : q.limb.part === L.trunk ? 2 : q.limb.part === L.legs ? 4 : q.limb.part === L.head ? 3 : 0; o.tone = (k + Math.floor(hash(o.i, 9, turn) * 2.4)) % 5; }
  const out = { d: 9, own: null, t: 0, strip: false };
  const coil = (d, x, y, z) => {
    const h = of(x, y, z); out.own = h.own; if (!h.own) return d; const o = h.own, w = sub([x, y, z], o.c), a = dot(w, o.u), b = dot(w, o.v), R = h.edge + Math.hypot(a, b, Math.max(0, Math.abs(dot(w, o.n)) - 0.05)) * 0.97, turns = Math.max(1.6, R / pitch), th = (Math.atan2(b, a) / TAU) * o.hand, s = (1 - h.edge / Math.max(R, 1e-4)) * turns, k = s - th, i = Math.round(k), line = Math.abs(k - i) * (R / turns), inner = i + th < 0.55 ? 9 : 0; out.t = clamp(s / turns);
    const rim = h.edge, strip = Math.min(line + inner, rim) - half; out.strip = true; return Math.max(strip * 0.85, d - high * (0.82 + 0.18 * Math.sin(o.i * 2.3)), -d - 0.012);
  };
  return {
    pad: high + 0.01,
    value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (d > high + 0.02 || d < -0.05) return Math.min(d - 0.012, eye); const q = at(x, y, z); if (q.limb.tusk) return Math.min(d, eye); return Math.min(d, coil(d, x, y, z), eye); },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return [0.012, 0.01, 0.012, 1.5]; const d = P.value(x, y, z), q = at(x, y, z); if (q.limb.tusk) return [0.85, 0.8, 0.68, 1.22]; const v = coil(d, x, y, z), o = out.own; if (!o) return [0.8, 0.75, 0.65, 0.03]; const c = mix(C[o.tone], C[(o.tone + 1) % 5], ramp(0.75, 0.25, out.t)), top = ramp(0.004, high * 0.75, d); return v < d - 0.002 || d > 0.006 ? dim(c, 0.55 + 0.5 * top + 0.08 * noise(x * 70, y * 70, z * 70), 1.21) : dim(mix(C[o.tone], C[5], 0.25), 0.4, 1.2); },
  };
}
