// Elephants after three painters who are long dead. The paint is relief: strokes, gold and lines can be felt.
import { noise, hash } from './relief.js';
import { ALL } from './extras.js';
import { store, scatter, fields } from './pieces.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, L = Object.fromEntries(ALL.map((n, i) => [n, i]));
const lin = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dim = (a, k, w = 0) => [a[0] * k, a[1] * k, a[2] * k, w], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
/** The direction in which a limb runs at this place. */
const along = (q, v) => { const l = q.limb; if (!l.nodes) return l.R ? l.R.slice(3, 6) : [0, 1, 0]; let k = 0, e = 1e9; for (let i = 0; i < l.nodes.length - 1; i++) { const m = l.nodes[i].map((x, j) => (x + l.nodes[i + 1][j]) / 2), d = Math.hypot(...sub(m, v)); if (d < e) (e = d), (k = i); } return unit(sub(l.nodes[k + 1], l.nodes[k])); };

/* ---------- Vincent van Gogh, 1889: the night turns in circles ---------- */
const NIGHT = [
  { deep: ['#16275c', '#1f3f86', '#2b5ba6', '#12204a'], light: ['#6fa3cf', '#9cc4d8', '#3f7fc0'], star: ['#f6d24a', '#fbe79a', '#e8a92e', '#fff6d0'], earth: ['#1d3b3a', '#2f5a3c', '#14262e', '#4a6b33'] },
  { deep: ['#c98a1f', '#dba432', '#b8741a', '#e6b84a'], light: ['#f4dc7a', '#f8e9a8', '#e9c24f'], star: ['#3f6f9f', '#7fb0c8', '#24476e', '#d8ecef'], earth: ['#5b6b2a', '#7f8f3a', '#3f4a20', '#a6a04a'] },
  { deep: ['#5f8fa8', '#7fb0b8', '#4a7a9a', '#8fc0c4'], light: ['#cfe3d4', '#e8f0dc', '#a8d0c4'], star: ['#ffffff', '#f7e3d8', '#f3c8c0', '#fdf6e3'], earth: ['#7a5a3a', '#4f6b4a', '#93764a', '#3f5a44'] }].map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.map(lin)])));
export function vincent(P, at, { size = 0.5, seed = 0 }) {
  const C = NIGHT[seed % 3], turn = Math.floor(seed / 3), long = 0.075 + 0.05 * size, wide = 0.0135 + 0.007 * size, box = store(0.09), clear = (v, r) => P.eyes.every((e) => Math.hypot(...sub(v, e.c)) > e.r + r);
  // Stars and the moon: everything near them turns around them
  const stars = scatter(P, 0.47, { seed: turn + 3, keep: (v) => { const q = at(...v); return !q.limb.tusk && v[1] > 0.55 && q.limb.part !== L.trunk && clear(v, 0.16); } }).map((o) => ({ ...o, r: 0.1 + 0.2 * hash(o.i, 4, turn) ** 1.5, hand: hash(o.i, 6, turn) > 0.5 ? 1 : -1 }));
  for (const e of P.eyes) stars.push({ c: e.c, n: e.n, r: 0.13, hand: 1, i: 99 });
  const strokes = scatter(P, 0.031 + 0.012 * size, { seed: turn, tries: 150000 });
  for (const o of strokes) {
    const q = at(...o.c), l = q.limb; if (l.tusk) continue; let dir = along(q, o.c), near = 9, own = null; const w = noise(o.c[0] * 2.3 + turn, o.c[1] * 2.3, o.c[2] * 2.3) * TAU * 1.1, side = cross(o.n, dir); dir = dir.map((v, i) => v * Math.cos(w) + side[i] * Math.sin(w));
    for (const s of stars) { const d = Math.hypot(...sub(o.c, s.c)); if (d / s.r < near) (near = d / s.r), (own = s); } const pull = ramp(2.4, 1.0, near); if (own && pull > 0) { const around = cross(own.n, sub(o.c, own.c)), a = unit(around).map((v) => v * own.hand); dir = dir.map((v, i) => v * (1 - pull) + a[i] * pull * 1.6); }
    const m = dot(dir, o.n); dir = unit(dir.map((v, i) => v - m * o.n[i])); const s = cross(o.n, dir), h = long * (0.7 + 0.6 * hash(o.i, 2)) * (near < 0.5 ? 0.6 : 1), r = hash(o.i, 8, turn), low = o.c[1] < 0.5 + 0.12 * noise(o.c[0] * 5, 1, o.c[2] * 5) && l.part === L.legs;
    const ring = Math.floor(near * 3.2), pal = near < 0.95 ? (near < 0.42 || ring % 2 ? C.star : [...C.star.slice(0, 2), C.light[0]]) : low ? C.earth : noise(o.c[0] * 3.1, o.c[1] * 3.1 + 5, o.c[2] * 3.1) > 0.56 ? C.light : r > 0.84 ? C.light : C.deep, p = { c: o.c, d: dir, s, n: o.n, h, b: wide * (0.8 + 0.5 * hash(o.i, 5)), up: 0.009 + 0.012 * hash(o.i, 9), bend: (hash(o.i, 11) - 0.5) * 0.5, tone: dim(pal[Math.floor(r * pal.length * 0.999)], 0.88 + 0.24 * hash(o.i, 12)), i: o.i };
    box.put(p, o.c.map((v) => v - h - 0.02), o.c.map((v) => v + h + 0.02));
  }
  // One thick dab in the middle of every star
  for (const s of stars) if (s.i !== 99) for (const k of [0, 1, 2]) { const a = unit(cross(s.n, [0.3, 0.9, 0.2])), b = cross(s.n, a), t = k * 2.1, d = a.map((v, i) => v * Math.cos(t) + b[i] * Math.sin(t)), h = Math.min(0.05, s.r * 0.24); box.put({ c: s.c, d, s: cross(s.n, d), n: s.n, h, b: h * 0.6, up: 0.013 + 0.003 * k, bend: 0.3, tone: dim(C.star[[2, 0, 1][k]], 1), i: s.i + k }, s.c.map((v) => v - 0.07), s.c.map((v) => v + 0.07)); }
  const hit = { up: 0, own: null, mark: 0 };
  const paint = (x, y, z) => {
    hit.up = 0; hit.own = null; for (const o of box.at(x, y, z)) { const w = sub([x, y, z], o.c), a = dot(w, o.d) / o.h; if (a < -1 || a > 1) continue; const t = dot(w, o.n); if (Math.abs(t) > 0.06) continue; const b = (dot(w, o.s) - o.bend * o.h * (a * a - 0.3)) / (o.b * Math.sqrt(1 - Math.abs(a) ** 3.5)); if (b < -1 || b > 1) continue;
      // Thick at the edges and where the brush was lifted, with the marks of its hairs
      const up = o.up * (0.62 + 0.38 * Math.abs(b) ** 2 + 0.28 * ramp(0.5, 0.95, a)) * ramp(1, 0.82, Math.abs(b)) * ramp(1, 0.9, Math.abs(a)) + 0.0026 * Math.sin(b * 10 + o.i + 2 * a) + 0.003 * hash(o.i, 13); if (up > hit.up) (hit.up = up), (hit.own = o), (hit.mark = Math.sin(b * 10 + o.i + 2 * a) * 0.5 + 0.5); } return hit;
  };
  return {
    pad: 0.03,
    value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (Math.abs(d) > 0.05) return Math.min(d - 0.012, eye); const q = at(x, y, z); if (q.limb.tusk) return Math.min(d, eye); return Math.min((d - paint(x, y, z).up) * 0.8, eye); },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return [0.012, 0.012, 0.02, 1.5]; if (at(x, y, z).limb.tusk) return [0.82, 0.74, 0.52, 1.35]; const h = paint(x, y, z); if (!h.own) return dim(C.deep[3], 0.5, 1.35); return dim(h.own.tone, (0.66 + 0.42 * ramp(0.002, 0.018, h.up)) * (0.84 + 0.26 * h.mark), 1.38); },
  };
}

/* ---------- Gustav Klimt, 1907: gold, spirals, eyes and small fields of colour ---------- */
const GOLD = lin('#e2ab3f'), DEEP = lin('#b67d22'), PALE = lin('#f4cf78'), LEAF = [['#1f1b18', '#efe6d0', '#b7332c', '#2f5f8f', '#4f8a5a', '#7a4a86'], ['#1a2430', '#e9efe6', '#1f7a7f', '#d9783a', '#8fb0a0', '#c04a5a'], ['#2a1a16', '#f7ead2', '#d65a7a', '#e8a0a8', '#7f9a4a', '#8a3a2a']].map((p) => p.map(lin));
export function gustav(P, at, { size = 0.5, seed = 0 }) {
  const C = LEAF[seed % 3], turn = Math.floor(seed / 3), gap = 0.15 + 0.1 * size, list = scatter(P, gap, { seed: turn, keep: (v) => { const g = unit(P.grad(...v)); return P.value(...v.map((x, k) => x + g[k] * 0.13)) > 0.1 && P.eyes.every((e) => Math.hypot(...sub(v, e.c)) > e.r + gap * 0.5); } }), of = fields(list, gap);
  for (const o of list) { const u = unit(Math.abs(o.n[1]) < 0.9 ? [-o.n[2], 0, o.n[0]] : [1, 0, 0]); o.u = u; o.v = cross(o.n, u); const l = at(...o.c).limb, r = hash(o.i, 3, turn); o.kind = l.part === L.legs || l.part === L.tail ? (r < 0.75 ? 'bricks' : 'rings') : l.part === L.trunk ? (r < 0.6 ? 'spiral' : 'rings') : l.sheet ? (r < 0.62 ? 'spiral' : r < 0.82 ? 'eye' : 'rings') : r < 0.42 ? 'spiral' : r < 0.62 ? 'rings' : r < 0.8 ? 'eye' : 'bricks'; o.k = Math.floor(hash(o.i, 5, turn) * 4) + 2; o.hand = r * 7 % 1 > 0.5 ? 1 : -1; }
  const out = { up: 0, c: GOLD, w: 0.95 };
  const work = (x, y, z) => {
    const h = of(x, y, z), o = h.own, fine = 0.0011 * noise(x * 90, y * 90, z * 90); out.up = fine; out.c = mix(DEEP, GOLD, 0.45 + 0.55 * noise(x * 11, y * 11, z * 11)); out.w = 0.95; if (!o) return out;
    const give = (up, c, w = 1.42) => { out.up = up; out.c = c; out.w = w; return out; }, w = sub([x, y, z], o.c), a = dot(w, o.u), b = dot(w, o.v), r = Math.hypot(a, b), R = gap * 0.5, edge = h.edge;
    // Between the pictures lies a mosaic of small gold squares and circles
    if (edge < 0.014 || (o.kind !== 'bricks' && r > R * 1.02)) { const s = 0.034, i = Math.floor(a / s), j = Math.floor(b / s), u = (a / s - i - 0.5) * s, v = (b / s - j - 0.5) * s, k = hash(i + 91 * o.i, j, 7), e = k > 0.5 ? Math.hypot(u, v) - 0.011 : Math.max(Math.abs(u), Math.abs(v)) - 0.0115, on = ramp(0.0035, -0.0025, e); if (on <= 0) return out; return k > 0.93 ? give(0.006 * on, C[2 + Math.floor(k * 97) % 4]) : give(0.006 * on + fine, mix(GOLD, PALE, on * hash(i, j, o.i)), 0.95); }
    if (o.kind === 'spiral') { // the tree of life: a raised coil that ends in the middle, on a darker ground
      const turns = 2.7, th = (Math.atan2(b, a) / TAU) * o.hand, k = (r / R) * turns - th, d = Math.abs(k - Math.round(k)) * (R / turns), thick = 0.0075 + 0.006 * (r / R), on = Math.round(k) + th < 0.2 ? ramp(0.02, 0.014, r) : ramp(thick + 0.003, thick - 0.003, d); const g = out.c; return on > 0.5 ? give(0.0135 * on, mix(GOLD, PALE, 0.6), 0.97) : give(0.0135 * on, mix(g, C[0], 0.62), 0.6); }
    if (o.kind === 'rings') { const n = 4, i = Math.floor((r / R) * n), f = (r / R) * n - i, line = Math.min(f, 1 - f) * (R / n); if (line < 0.0042) return give(0.01, mix(GOLD, PALE, 0.4), 0.96); const dots = i === 2 ? Math.abs((((Math.atan2(b, a) / TAU) * 14) % 1 + 1) % 1 - 0.5) < 0.24 : false; return give(0.0045, dots ? C[1] : C[(o.k + i * 2) % 6]); }
    if (o.kind === 'eye') { // an eye in a triangle
      const X = a / R, Y = b / R, tri = Math.max(-Y - 0.62, 0.87 * Math.abs(X) + 0.5 * Y - 0.62), eye = Math.abs(Y + 0.12) - 0.3 * (1 - (X / 0.62) ** 2); if (Math.abs(tri) < 0.055) return give(0.0115, mix(GOLD, PALE, 0.5), 0.96); if (tri > 0) return give(0.003, mix(out.c, C[0], 0.3), 0.8); if (Math.abs(eye) < 0.055 && Math.abs(X) < 0.66) return give(0.01, C[0]); if (eye < 0) { const p = Math.hypot(X, Y + 0.12); return p < 0.1 ? give(0.012, C[0]) : p < 0.23 ? give(0.01, C[o.k]) : give(0.006, C[1]); } const s = Math.floor(Y * 9); return give(0.004, s & 1 ? C[o.k] : mix(GOLD, PALE, 0.3), s & 1 ? 1.42 : 0.95); }
    // Standing rectangles in black, white and silver
    const s = 0.03, t = 0.052, i = Math.floor(a / s), j = Math.floor(b / t + 0.5 * (i & 1)), u = Math.abs(a / s - i - 0.5) * s, v = Math.abs(b / t + 0.5 * (i & 1) - j - 0.5) * t, k = hash(i + 57 * o.i, j, 3), e = Math.max(u - 0.012, v - 0.0225); return e < 0 ? give(0.0085 * ramp(0, -0.003, e) + 0.001, k < 0.34 ? C[0] : k < 0.62 ? C[1] : k < 0.78 ? [0.62, 0.62, 0.64] : k < 0.9 ? mix(GOLD, PALE, 0.4) : C[o.k], k >= 0.62 && k < 0.9 ? 0.95 : 1.42) : out;
  };
  return {
    pad: 0.022,
    value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (Math.abs(d) > 0.045) return Math.min(d - 0.006, eye); const q = at(x, y, z); return Math.min(q.limb.tusk ? d : (d - work(x, y, z).up) * 0.85, eye); },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return [0.012, 0.01, 0.01, 1.5]; if (at(x, y, z).limb.tusk) return [0.84, 0.78, 0.64, 1.4]; for (const e of P.eyes) { const m = Math.hypot(x - e.c[0], y - e.c[1], z - e.c[2]); if (m < e.r * 1.7) return m > e.r * 1.4 ? [...C[0], 1.42] : [...C[1], 1.42]; } const o = work(x, y, z); return [...o.c, o.w]; },
  };
}

/* ---------- Piet Mondrian, 1921: lines, planes, three colours ---------- */
const PLANES = [['#f1ede2', '#d4271f', '#1f4fa0', '#f2c21c', '#e3dfd3', '#17171a'], ['#f1ede2', '#e8743b', '#2f8f83', '#f0c9a0', '#e3dfd3', '#24323a'], ['#1a1a1e', '#d4271f', '#f2c21c', '#e9e6dc', '#26262c', '#f1ede2']].map((p) => p.map(lin));
export function piet(P, at, { size = 0.5, seed = 0 }) {
  const C = PLANES[seed % 3], turn = Math.floor(seed / 3), line = 0.0085 + 0.003 * size, least = 0.12 + 0.11 * size, trees = new Map();
  /** Divides a rectangle again and again, never in the middle. */
  const cut = (w, h, id) => { const out = [], go = (x, y, X, Y, k) => { const a = X - x, b = Y - y, r = hash(k, id, turn + 1); if (Math.max(a, b) < least || (Math.max(a, b) < least * 2.4 && r > 0.72)) return void out.push([x, y, X, Y, r]); const at2 = 0.3 + 0.4 * hash(k, id, turn + 9); if (a > b * (0.8 + 0.5 * hash(k, 3, id))) { const m = x + a * at2; go(x, y, m, Y, 2 * k); go(m, y, X, Y, 2 * k + 1); } else { const m = y + b * at2; go(x, y, X, m, 2 * k); go(x, m, X, Y, 2 * k + 1); } }; go(0, 0, w, h, 1); return out; };
  const field = (q, x, y, z) => {
    const l = q.limb; let u, v, w, h, su = 1, sv = 1; if (l.sheet) { const { c, R, a } = l; w = h = 2.4 * a; u = q.U + w / 2; v = (x - c[0]) * R[3] + (y - c[1]) * R[4] + (z - c[2]) * R[5] + h / 2; } else { const mean = l.rad.reduce((a, b) => a + b, 0) / l.rad.length; w = TAU * mean; h = l.full.at(-1) * w; su = sv = q.R / mean; u = (q.T + 0.5) * w; v = clamp(q.V / l.full.at(-1)) * h; }
    let t = trees.get(l.id); if (!t) trees.set(l.id, (t = cut(w, h, l.id + 3))); for (const r of t) if (u >= r[0] && u <= r[2] && v >= r[1] && v <= r[3]) { const e = Math.min((u - (r[0] || -9)) * su, ((l.sheet ? r[2] : r[2]) - u) * su, (v - (r[1] || -9)) * sv, ((r[3] >= h - 1e-6 ? r[3] + 9 : r[3]) - v) * sv); const k = hash(Math.round(r[4] * 9973), l.id, 5); return [Math.min(e, q.seam), k < 0.44 ? 0 : k < 0.58 ? 1 : k < 0.71 ? 2 : k < 0.84 ? 3 : k < 0.95 ? 4 : 5]; }
    return [0, 5];
  };
  return {
    pad: 0.016,
    value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (Math.abs(d) > 0.035) return Math.min(d - 0.004, eye); const q = at(x, y, z); if (q.limb.tusk) return Math.min(d, eye); const [e] = field(q, x, y, z); return Math.min(d - 0.0085 * ramp(line + 0.002, line - 0.002, e), eye); },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return [0.012, 0.01, 0.01, 1.5]; for (const e of P.eyes) { const m = Math.hypot(x - e.c[0], y - e.c[1], z - e.c[2]); if (m < e.r * 1.9) return m > e.r * 1.55 ? [...C[5], 1.3] : [...lin('#f1ede2'), 1.3]; } const q = at(x, y, z); if (q.limb.tusk) return [0.84, 0.8, 0.7, 1.35]; const [e, k] = field(q, x, y, z); return e < line ? [...(seed % 3 === 2 ? C[5] : lin('#17171a')), 1.3] : dim(C[k], 0.97 + 0.05 * noise(x * 60, y * 9, z * 60), 1.28); },
  };
}
