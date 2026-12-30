// Figures that repeat themselves: Menger's sponge, cubes that become ever smaller, and Sierpinski's pyramids. The ears are their flat relatives.
import { ALL } from './extras.js';
import { lin, tinted } from './tint.js';

const L = Object.fromEntries(ALL.map((n, i) => [n, i])), { abs, floor, max, min, hypot, round, sqrt } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, fr = (v) => v - floor(v);
const EYE = [0.012, 0.012, 0.015, 1.5], IVORY = [0.86, 0.8, 0.66, 1.4], paints = (list) => list.map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, lin(v)])));
export const DEPTHS = paints([
  { skin: '#1d2b4a', one: '#e9b03d', two: '#e2643c', three: '#a72f49' },
  { skin: '#ead9b8', one: '#b5552f', two: '#dd9a4a', three: '#6d2f27' },
  { skin: '#eef5f6', one: '#3f8fae', two: '#8fd0d6', three: '#1e4a6e' },
  { skin: '#2c2438', one: '#46c6a4', two: '#f2d15c', three: '#ec5f8c' },
]);
export const FORMS = { sponges: 'Built from Menger sponges', stars: 'One sponge cut open: stars', cubes: 'Cubes, ever smaller', pyramids: 'Sierpinski’s pyramids' };

/** How deep a point lies in the holes of one step of the sponge: square tunnels in all three directions. Below 0: in a hole. */
const tunnels = (x, y, z, s, w) => { const h = (w * s) / 2, a = abs(x - round(x / s) * s) - h, b = abs(y - round(y / s) * s) - h, c = abs(z - round(z / s) * s) - h; return min(max(a, b), max(b, c), max(c, a)); };
/** Four families of planes cut space into tetrahedra and octahedra. How far to the nearest tetrahedron, below 0 inside; one family lies level. */
const N1 = [0, -1 / 3, (2 * Math.SQRT2) / 3], N2 = [sqrt(6) / 3, -1 / 3, -Math.SQRT2 / 3], N3 = [-sqrt(6) / 3, -1 / 3, -Math.SQRT2 / 3];
const tetra = (x, y, z, h) => { const a = y / h, b = (y * N1[1] + z * N1[2]) / h, c = (x * N2[0] + y * N2[1] + z * N2[2]) / h, d = (x * N3[0] + y * N3[1] + z * N3[2]) / h, A = fr(a), B = fr(b), C = fr(c), D = fr(d), n = A + B + C + D, lo = min(A, B, C, D), hi = min(1 - A, 1 - B, 1 - C, 1 - D); return (n < 1.5 ? -lo : n > 2.5 ? -hi : min(lo, hi)) * h; };

export function fractal(P, at, { size = 0.5, seed = 0, inks, set = {}, draft }) {
  const C = tinted(DEPTHS[seed % 4], inks), form = FORMS[set.form] ? set.form : 'sponges', times = round(set.times ?? 3), open = set.open ?? 0.5, moved = set.move ?? 0, tones = [C.one, C.two, C.three, C.three, C.three], eyes = (x, y, z) => P.eyes.reduce((s, o) => min(s, hypot(x - o.c[0], y - o.c[1], z - o.c[2]) - o.r), 9);
  if (draft) return { pad: 0.01, value: (x, y, z) => P.value(x, y, z), tint: () => [...C.skin, 1.2] };
  const pyramid = form === 'pyramids', corner = form === 'stars'; if (!pyramid && !corner) return stacked(P, at, { C, form, size, times, open, tones });
  const half = corner || (set.cut === 'half'), S = pyramid ? 0.3 + 0.34 * size : 0.42 + 0.66 * size, w = 0.2 + 0.27 * open, rod = 0.026 - 0.02 * open, steps = []; for (let i = 0, s = S; i < times; i++, s /= pyramid ? 2 : 3) if ((pyramid ? s * 0.55 : s * w) > 0.0145 || !i) steps.push(s);
  const r2 = Math.SQRT1_2, r6 = 1 / sqrt(6), r3 = 1 / sqrt(3), P0 = [P.mid[0], P.hi[1] * 0.52];
  /** Into the space of the figure. On its corner the sponge is cut across its long diagonal, and the holes become stars. */
  const to = (x, y, z) => { if (pyramid) return [x - P0[0] + moved * S, y, z]; const u = x - P0[0] + moved * S * 0.5, v = y - P0[1]; if (!corner) return [u, v, z]; const q = z; return [u * r2 + v * r6 + q * r3, -u * r2 + v * r6 + q * r3, -2 * v * r6 + q * r3]; };
  const hit = { d: 9, step: -1 };
  /** The figure itself, and which of its steps cuts here. `flat`: seen as a pattern on an ear. `fine`: too slim for the large holes. */
  const figure = (x, y, z, fine, whole) => { const p = to(x, y, z); hit.d = -9; hit.step = 0; for (let i = 0; i < steps.length; i++) { const s = steps[i]; let c = pyramid ? tetra(p[0], p[1], p[2], s) - rod : -tunnels(p[0], p[1], p[2], s, w); if (!i || (pyramid && i === 1 && steps.length > 2)) c -= fine * (i ? 0.45 : 1) * s * (pyramid ? 0.62 : 0.4); c -= whole * 0.15; if (c > hit.d) (hit.d = c), (hit.step = i); } return hit; };
  const leaf = (q) => { const U = q.U, V = q.V; hit.d = -9; hit.step = 0; for (let i = 0; i < 3; i++) { if (pyramid) { const s = 0.36 / 2 ** i, a = V / (s * 0.866), b = U / s - 0.5 * a, A = fr(a), B = fr(b), up = A + B < 1, D = up ? -min(A, B, 1 - A - B) : min(1 - A, 1 - B, A + B - 1), c = D * s * 0.7 - rod * 0.75; if (c > hit.d && s > 0.08) (hit.d = c), (hit.step = i); } else { const s = 0.4 / 3 ** i, h = (w * s) / 2, c = -max(abs(U - round(U / s) * s), abs(V - round(V / s) * s)) + h; if (c > hit.d && h > 0.006) (hit.d = c), (hit.step = i); } } return hit; };
  const hem = (q, x, y, z) => { const { R } = q.limb, l = hypot(q.U, q.V) || 1, a = (q.U / l) * 0.04, b = (q.V / l) * 0.04; return P.value(x + R[0] * a + R[3] * b, y + R[1] * a + R[4] * b, z + R[2] * a + R[5] * b) - 0.012; };
  const cut = (x, y, z, q) => (q.limb.sheet ? leaf(q) : figure(x, y, z, q.limb.part === L.body || q.limb.part === L.head ? 0 : ramp(pyramid ? 0.3 : 0.26, pyramid ? 0.2 : 0.14, q.R || 0.2) * ramp(0.01, 0.11, q.seam), q.limb.part === L.body || q.limb.part === L.head ? 0 : ramp(0.085, 0.055, q.R || 0.2)));
  return {
    pad: 0.01,
    value: (x, y, z) => {
      const d = P.value(x, y, z), eye = P.bead(x, y, z); if (d > 0.03) return min(d, eye); const q = at(x, y, z); if (q.limb.tusk) return half ? max(min(d, eye), z) : min(d, eye); let v = max(d, cut(x, y, z, q).d);
      v = min(v, max(d, y - 0.035), max(d, eyes(x, y, z) - 0.035)); if (q.limb.sheet) v = min(v, max(d, -hem(q, x, y, z))); if ((q.limb.sheet || q.other?.sheet) && q.seam < 0.2) v = min(v, max(d, -d - 0.05, q.seam * (q.limb.sheet ? 0.6 : 0.35) - 0.03)); v = min(v, eye); return half ? max(v, z) : v;
    },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return EYE; const d = P.value(x, y, z), q = at(x, y, z); if (q.limb.tusk) return IVORY; if (half && z > -0.004) return [...C.skin, 1.36]; if (d > -0.0045 || y < 0.01) return [...(half ? C.one : C.skin), 1.3]; const o = cut(x, y, z, q); return [...tones[min(o.step, 4)], 1.25]; },
  };
}

/** Cubes as large as fit, then half as large in what is left, and so on to the skin. Each may be a sponge itself. */
function stacked(P, at, { C, form, size, times, open, tones }) {
  // The widest place of the body: at the usual size the largest cube fills it exactly, and its faces lie on both flanks
  let wide = 0, xc = P.mid[0], yc = P.hi[1] * 0.55; for (let x = P.lo[0] + 0.2; x < P.hi[0] - 0.2; x += 0.06) for (let y = 0.2; y < P.hi[1]; y += 0.05) { let z = 0; while (z < 1 && P.value(x, y, z) < 0 && P.value(x, y, -z) < 0) z += 0.015; if (z > wide && !at(x, y, max(0, z - 0.03)).limb.sheet && at(x, y, max(0, z - 0.03)).limb.part === L.body) (wide = z), (xc = x), (yc = y); }
  const plain = form === 'cubes', n = clamp(times + (plain ? 1 : 2), plain ? 2 : 3, 6), s0 = clamp(2 * (wide || 0.36) * (plain ? 0.24 + 0.52 * size : 0.45 + 1.06 * size), 0.2, 1.2), last = s0 / 2 ** (n - 1), x0 = xc - s0 / 2, y0 = Math.floor((yc - s0 / 2) / last + 0.5) * last - Math.ceil(yc / s0 + 1) * s0, z0 = -s0 / 2, sets = Array.from({ length: n }, () => new Map()), key = (a, b, c) => a + 400 + 1000 * (b + 400 + 1000 * (c + 400)), sponge = form === 'sponges', w = 0.2 + 0.27 * open, bevel = plain ? 0.0015 + 0.0115 * open : 0.0025 + 0.003 * open;
  const fill = (k, i, j, l) => { const s = s0 / 2 ** k, c = [x0 + (i + 0.5) * s, y0 + (j + 0.5) * s, z0 + (l + 0.5) * s]; if (c[1] + s / 2 < 0.002) return; const v = P.value(...c); if (v > s * 0.9) return; const end = k === n - 1; if (v < (end ? s * 0.16 : -s * (plain ? 0.2 : k ? 0.24 : 0.3)) && (end || (c[1] - s / 2 > -0.004 && P.eyes.every((o) => max(abs(o.c[0] - c[0]), abs(o.c[1] - c[1]), abs(o.c[2] - c[2])) > s / 2 + o.r)))) { sets[k].set(key(i, j, l), { tusk: end && Boolean(at(...c).limb.tusk) }); return; } if (!end) for (let a = 0; a < 8; a++) fill(k + 1, 2 * i + (a & 1), 2 * j + ((a >> 1) & 1), 2 * l + (a >> 2)); };
  const cells = (a, b, o) => [floor((a - o) / s0), floor((b - o) / s0)], [ia, ib] = cells(P.lo[0], P.hi[0], x0), [ja, jb] = cells(0, P.hi[1], y0), [la, lb] = cells(P.lo[2], P.hi[2], z0); for (let i = ia; i <= ib; i++) for (let j = ja; j <= jb; j++) for (let l = la; l <= lb; l++) fill(0, i, j, l);
  const find = (x, y, z) => { for (let k = 0; k < n; k++) { const s = s0 / 2 ** k, i = floor((x - x0) / s), j = floor((y - y0) / s), l = floor((z - z0) / s), o = sets[k].get(key(i, j, l)); if (o) return { k, s, o, c: [x0 + (i + 0.5) * s, y0 + (j + 0.5) * s, z0 + (l + 0.5) * s] }; } return null; }, repeat = sets.map((_, k) => { let r = 0; for (let h = (s0 / 2 ** k) * w; h > 0.0135 && r < 3; h /= 3) r++; return r; });
  /** Below 0 inside a cube. `crack`: how far the joint to the next cube is. */
  const look = (x, y, z) => {
    const m = find(x, y, z); if (!m) { const g = [(x - x0) / last, (y - y0) / last, (z - z0) / last].map((v) => min(fr(v), 1 - fr(v))); return { d: (min(...g) + 0.02) * last, m: null, crack: 9, step: -1 }; }
    const p = [x - m.c[0], y - m.c[1], z - m.c[2]], g = p.map((v) => m.s / 2 - abs(v)); let out = 9, crack = 9; for (let a = 0; a < 3; a++) { if (g[a] > 0.05) { out = min(out, 0.05); continue; } const q = [x, y, z]; q[a] = m.c[a] + Math.sign(p[a] || 1) * (m.s / 2 + 0.002); find(...q) ? (crack = min(crack, g[a])) : (out = min(out, g[a])); }
    let d = -out, step = -1; if (sponge) for (let i = 0, s = m.s; i < repeat[m.k]; i++, s /= 3) { const c = -tunnels(p[0], p[1], p[2], s, w); if (c > d) (d = c), (step = i); } return { d, m, crack, step };
  };
  const ring = (x, y, z) => P.eyes.reduce((s, o) => min(s, hypot(x - o.c[0], y - o.c[1], z - o.c[2]) - o.r), 9), reach = s0 * 0.58 + 0.03;
  return {
    pad: reach,
    value: (x, y, z) => { const d = P.value(x, y, z), eye = ring(x, y, z) - 0.012; if (d > reach + 0.02) return min(d - reach, eye); const o = look(x, y, z); return min(o.d + (o.m ? bevel * ramp(bevel * 1.4, 0, o.crack) * ramp(-0.03, -0.003, o.d) * 1.6 : 0), eye); },
    tint: (x, y, z) => { if (ring(x, y, z) < 0.016) return EYE; let o = look(x, y, z); if (!o.m) for (const a of [0, 1, 2]) for (const e of [0.012, -0.012]) if (!o.m) { const q = [x, y, z]; q[a] += e; const t = look(...q); if (t.m) o = t; } if (!o.m) return [...C.skin, 1.25]; if (o.m.o.tusk) return IVORY; if (sponge && o.step >= 0) return [...tones[min(2, o.step + min(2, max(0, o.m.k - 1)))], 1.2]; if (o.crack < bevel * 0.7) return [...C.three.map((v) => v * 0.45), 0]; return [...(sponge ? C.skin : [C.one, C.two, C.three, C.skin, C.skin, C.skin][o.m.k + (n < 4 ? 4 - n : 0)]), 1.25]; },
  };
}
