// A pop-up card. Everything stands parallel to the back leaf and is tied to it with level strips. Together they are parallelograms,
// so the real thing folds flat, and each piece is placed so that nothing sticks out of the closed card.
import { noise, hash } from './relief.js';
import { ALL } from './extras.js';
import { lin, tinted } from './tint.js';

const TAU = Math.PI * 2, L = Object.fromEntries(ALL.map((n, i) => [n, i])), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), { abs, hypot, max, min, sin, cos, sqrt, floor, round, atan2 } = Math;
const papers = (list) => list.map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, lin(v)])));
export const CARDS = papers([
  { card: '#f2e8d3', far: '#c65a2e', near: '#f0a33f', scene: '#6d6430', sky: '#e8743b', words: '#b0301a' },
  { card: '#20355c', far: '#4d6f9f', near: '#f1ead9', scene: '#142340', sky: '#f3d27a', words: '#f3d27a' },
  { card: '#f7f5f0', far: '#e9e5dc', near: '#ffffff', scene: '#efebe2', sky: '#f7f5f0', words: '#b79f74' },
  { card: '#f3cf5b', far: '#2f8f86', near: '#e4572e', scene: '#23645f', sky: '#fff3d1', words: '#7a2348' },
]);
export const BUILDS = { layers: 'Layer upon layer', sheet: 'Cut from one sheet', slots: 'Slotted crosswise' };
export const SCENES = { savanna: 'Grass, tree and sun', night: 'Moon and stars', party: 'Balloons and pennants', none: 'Nothing' };

/* Flat shapes: how far a point is from the outline, below 0 inside */
const disc = (x, y, a, b, r) => hypot(x - a, y - b) - r, bar = (x, y, ax, ay, bx, by, r) => { const ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-9)); return hypot(wx - ex * t, wy - ey * t) - r; };
const oval = (x, y, a, b, rx, ry) => (hypot((x - a) / rx, (y - b) / ry) - 1) * min(rx, ry);
/** An umbrella thorn tree: a trunk that forks, and flat clouds of leaves. */
const acacia = (x, y, h, side) => { const u = x * side; if (hypot(u, y - h * 0.6) > h * 1.5) return h * 0.4; return min(bar(u, y, 0, -0.1, 0.03 * h, 0.42 * h, max(0.034, 0.045 * h)), bar(u, y, 0.03 * h, 0.4 * h, -0.2 * h, 0.74 * h, max(0.024, 0.026 * h)), bar(u, y, 0.03 * h, 0.4 * h, 0.24 * h, 0.8 * h, max(0.024, 0.026 * h)), oval(u, y, -0.2 * h, 0.8 * h, 0.34 * h, max(0.05, 0.075 * h)), oval(u, y, 0.22 * h, 0.89 * h, 0.4 * h, max(0.055, 0.085 * h)), oval(u, y, 0.02 * h, 0.97 * h, 0.2 * h, max(0.04, 0.05 * h))); };
/** Blades of grass side by side on one strip. */
const grass = (x, y, seed, high) => { let d = y - high * 0.16; const w = 0.058, k = floor(x / w); for (let i = k - 2; i <= k + 2; i++) { const c = (i + 0.5 + 0.5 * (hash(i, seed) - 0.5)) * w, h = high * (0.35 + 0.65 * hash(i, seed, 2)) * (0.75 + 0.25 * sin(i * 0.55 + seed)), lean = (hash(i, seed, 3) - 0.5) * 0.22, t = clamp(y / h), m = c + lean * t * t * h * 2.2; d = min(d, max(abs(x - m) - 0.026 * (1 - t) - 0.004, y - h) * 0.92); } return d; };
const star = (x, y, a, b, r) => { const p = x - a, q = y - b, g = atan2(p, q), s = TAU / 5, w = abs(((g / s + 100.5) % 1) - 0.5) * s, d = hypot(p, q), u = d * cos(w), v = d * sin(w), ex = r * 0.4 * cos(s / 2) - r, ey = r * 0.4 * sin(s / 2), l = hypot(ex, ey); return ((u - r) * ey - v * ex) / l; };
const moon = (x, y, a, b, r) => max(disc(x, y, a, b, r), -disc(x, y, a + r * 0.48, b + r * 0.22, r * 0.86));
const hills = (x, y, seed, h) => (y - h * (0.62 + 0.26 * sin(x * 1.9 + seed) + 0.14 * sin(x * 4.3 + seed * 2))) * 0.8;
const balloon = (x, y, a, b, r) => min(oval(x, y, a, b, r * 0.86, r), max(abs(x - a) - 0.05 * r - 0.5 * (b - r * 0.94 - y), b - r * 1.14 - y, y - b + r * 0.9));

/** A grid over the picture plane, read with soft transitions. */
const over = (lo, n, e, g) => (x, y) => { const u = clamp((x - lo[0]) / e, 0, n[0] - 1.001), v = clamp((y - lo[1]) / e, 0, n[1] - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, q = i + n[0] * j; return (g[q] * (1 - a) + g[q + 1] * a) * (1 - b) + (g[q + n[0]] * (1 - a) + g[q + n[0] + 1] * a) * b + max(0, abs(u - (x - lo[0]) / e), abs(v - (y - lo[1]) / e)) * e; };
/** A flat shape drawn once on a fine grid, because drawing every blade of grass at every point takes long. */
const drawn = (f, x0, y0, x1, y1, e = 0.0095) => { const n = [Math.ceil((x1 - x0) / e) + 2, Math.ceil((y1 - y0) / e) + 2], g = new Float32Array(n[0] * n[1]); for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) g[i + n[0] * j] = f(x0 + i * e, y0 + j * e); return over([x0, y0], n, e, g); };
/** The greeting: a black and white picture of the words. */
function lettering(w) {
  if (!w?.data) return null; const raw = Uint8Array.from(atob(w.data), (c) => c.charCodeAt(0)), on = (i, j) => i >= 0 && j >= 0 && i < w.w && j < w.h && (raw[(i + w.w * j) >> 3] >> ((i + w.w * j) & 7)) & 1, E = 12, n = [w.w + 2 * E, w.h + 2 * E], g = new Float32Array(n[0] * n[1]), R = 10;
  for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) { const a = i - E, b = j - E, own = on(a, b); let d = R; for (let q = -R; q <= R; q++) for (let p = -R; p <= R; p++) if (p * p + q * q < d * d && Boolean(on(a + p, b + q)) !== Boolean(own)) d = hypot(p, q); g[i + n[0] * (n[1] - 1 - j)] = own ? 0.5 - d : d - 0.5; }
  return { w: w.w, h: w.h, at: over([-E, -E], n, 1, g) };
}

export function popup(P, at, { size = 0.5, seed = 0, inks, set = {}, draft }) {
  const C = tinted(CARDS[seed % 4], inks), build = BUILDS[set.build] ? set.build : 'layers', scene = SCENES[set.scene] ? set.scene : ['savanna', 'night', 'none', 'party'][seed % 4], t = 0.034 + 0.04 * (set.paper ?? 0.5), rest = { pad: 0.02, value: (x, y, z) => P.value(x, y, z), tint: () => [...C.near, 0] }; if (draft) return rest;
  const words = lettering(set.words), rim = 0.12 + 0.3 * (set.rim ?? 0.35), H = P.hi[1], fibre = (x, y, z) => 0.965 + 0.05 * noise(x * 90, y * 90, z * 90) + 0.03 * noise(x * 14, y * 14, z * 14), eye = P.eyes.find((e) => e.c[2] > 0) ?? P.eyes[0], body = (x, y, z) => P.value(x, max(y, 0.004), z);
  let x0 = P.lo[0] - rim, x1 = P.hi[0] + rim; { const least = 2.3, more = max(0, least - (x1 - x0)) / 2; x0 -= more; x1 += more; }
  if (build === 'slots') return slotted(P, { C, size, scene, t, words, rim, H, x0, x1, fibre, eye, body, seed, set });

  const border = mix(C.card, [0.95, 0.94, 0.9], 0.75);
  /* ---- The elephant seen from the side, slice by slice ---- */
  const e = 0.014, lo = [P.lo[0] - 0.05, -0.02], n = [Math.ceil((P.hi[0] + 0.05 - lo[0]) / e) + 2, Math.ceil((H + 0.05 - lo[1]) / e) + 2], N = n[0] * n[1], count = build === 'sheet' ? 1 : round(set.layers ?? 6), slices = Array.from({ length: count }, () => new Float32Array(N).fill(9));
  const leaves = [...new Set(P.sheets ?? [])].filter((l) => l.part === L.ears && l.R && abs(l.c[2]) > 0.02).sort((a, b) => a.c[2] - b.c[2]), ears = leaves.length === 2 && leaves[0].c[2] < 0 && leaves[1].c[2] > 0 ? leaves : [], lay = set.ears ?? 0.85, isEar = (x, y, z, v, only) => ears.some((l) => (!only || only === l) && z * l.c[2] > 0 && v > -0.09 && hypot(x - l.c[0], y - l.c[1], z - l.c[2]) < 1.7 * l.a) && at(x, y, z).limb.part === L.ears;
  /** Away from the outline the grid gets the plain distance to the nearest paper. */
  const mend = (g) => { const f = new Float32Array(N); for (let q = 0; q < N; q++) f[q] = g[q] < 0 ? 0 : 1e3; const w = n[0], pass = (q, a, b, c, d) => { const v = min(f[a] + 1, f[b] + 1.41, f[c] + 1, f[d] + 1.41); if (v < f[q]) f[q] = v; }; for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < w - 1; i++) pass(i + w * j, i - 1 + w * j, i - 1 + w * (j - 1), i + w * (j - 1), i + 1 + w * (j - 1)); for (let j = n[1] - 2; j > 0; j--) for (let i = w - 2; i > 0; i--) pass(i + w * j, i + 1 + w * j, i + 1 + w * (j + 1), i + w * (j + 1), i - 1 + w * (j + 1)); for (let q = 0; q < N; q++) if (g[q] >= 0) { const d = max(0.55, min(f[q], 40) * 0.95 - 0.5) * e; g[q] = f[q] < 1.5 ? min(max(g[q], 0.0005), d + e * 0.4) : d; } return g; };
  // How wide it is without its ears
  let z0 = P.lo[2], z1 = P.hi[2]; if (ears.length) { let a = 9, b = -9; for (let x = lo[0]; x < P.hi[0]; x += 0.045) for (let y = 0.03; y < H; y += 0.045) for (let z = P.lo[2]; z < P.hi[2]; ) { const v = body(x, y, z); if (v < 0 && (z < a || z > b) && !isEar(x, y, z, v)) (a = min(a, z)), (b = max(b, z)); z += clamp(v, 0.03, 0.3); } z0 = a - 0.02; z1 = b + 0.02; } const thick = (z1 - z0) / count;
  for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) { const x = lo[0] + i * e, y = lo[1] + j * e, q = i + n[0] * j; for (let k = 0; k < count; k++) { const a = z0 + k * thick, b = a + thick; let d = 9; for (let z = a + 0.004; ; ) { const v = body(x, y, z), w = v; if (v < d && !(v < 0.03 && isEar(x, y, z, v))) d = v; if (d < -0.07) break; if (z >= b - 0.004) break; z = min(b - 0.004, z + clamp(w * 0.8, 0.02, 0.4)); } slices[k][q] = d; } }
  // An ear is unfolded around the line where it grows, until it lies as flat as wanted
  const unfolded = ears.map((l) => {
    const N3 = l.R.slice(6, 9), side = Math.sign(l.c[2]); let T = [N3[2], 0, -N3[0]]; const m = hypot(...T) || 1; T = T.map((v) => v / m); if (T[0] < 0) T = T.map((v) => -v); let root = null, best = 1e9; for (let u = -1.3; u <= 1.3; u += 0.1) for (let w = -1.3; w <= 1.3; w += 0.1) { const c = [0, 1, 2].map((i) => l.c[i] + l.a * (u * l.R[i] + w * l.R[3 + i])), v = body(...c); if (v < 0.01 && at(...c).limb.part === L.ears && abs(c[2]) < best) (best = abs(c[2])), (root = c); }
    const turn = Math.atan2(T[2], T[0]) * lay, X = [cos(turn), 0, sin(turn)], Z = [-X[2] * side, 0, X[0] * side], r0 = root ?? l.c, g = new Float32Array(N).fill(9), reach = 0.5 * l.a + 0.12;
    for (let q = 0; q < N; q++) { const dx = lo[0] + (q % n[0]) * e - r0[0], y = lo[1] + floor(q / n[0]) * e; if (hypot(dx, y - l.c[1]) > 2.4 * l.a + 0.1) continue; let d = 9; for (let o = -reach; o <= reach; ) { const c = [r0[0] + X[0] * dx + Z[0] * o, y, r0[2] + X[2] * dx + Z[2] * o], v = body(...c); if (v < 0.03 && isEar(...c, v, l)) d = min(d, v); if (d < -0.03) break; o += clamp(abs(v) * 0.7, 0.012, 0.3); } g[q] = d; } return g;
  });
  if (build === 'sheet') { if (unfolded[1]) mend(unfolded[1]); if (unfolded[1]) for (let q = 0; q < N; q++) slices[0][q] = min(slices[0][q], unfolded[1][q]); } else if (unfolded.length) { slices.unshift(unfolded[0]); slices.push(unfolded[1]); } const total = slices.length; slices.forEach(mend);
  // The search for the ear goes in steps; its outline is smoothed
  const smooth = (g) => { for (let turn = 0; turn < 4; turn++) for (const step of [1, n[0]]) { const old = g.slice(); for (let q = step; q < N - step; q++) if (abs(old[q]) < 0.09) g[q] = (old[q - step] + 2 * old[q] + old[q + step]) / 4; } }; if (unfolded.length && build !== 'sheet') [slices[0], slices[total - 1]].forEach(smooth);
  const flat = slices.map((g) => over(lo, n, e, g)), span = (z1 - z0) * (0.45 + 1.1 * size), gap = total > 1 ? max(t * 1.9, span / count) : 0, first = build === 'sheet' ? 0.3 + 0.75 * size : max(0.26, gap), place = (k) => first + k * gap, tops = slices.map((g) => { let y = 0; for (let j = n[1] - 1; j > 0 && !y; j--) for (let i = 0; i < n[0]; i++) if (g[i + n[0] * j] < 0) { y = lo[1] + j * e; break; } return y; });

  /* ---- Strips: each loose piece of a layer is tied to the layer behind it where both have most paper ---- */
  const strips = [];
  if (total > 1) for (let k = 0; k < total; k++) {
    const g = slices[k], own = new Int32Array(N).fill(-1); let id = 0;
    for (let q0 = 0; q0 < N; q0++) if (g[q0] < 0 && own[q0] < 0) {
      const all = [q0]; own[q0] = id; for (let h = 0; h < all.length; h++) { const q = all[h], i = q % n[0]; for (const [m, ok] of [[q - 1, i > 0], [q + 1, i < n[0] - 1], [q - n[0], q >= n[0]], [q + n[0], q < N - n[0]]]) if (ok && g[m] < 0 && own[m] < 0) { own[m] = id; all.push(m); } } id++;
      let floorY = 9, a = 9, z = -9; for (const q of all) { floorY = min(floorY, lo[1] + floor(q / n[0]) * e); const x = lo[0] + (q % n[0]) * e; a = min(a, x); z = max(z, x); }
      const found = []; const seek = (other, from, to) => { for (let want = z - a > 1 ? 2 : 1; want > 0; want--) { let best = 0.012, at2 = null; for (const q of all) { const w = min(-g[q], other ? -other[q] : 9), x = lo[0] + (q % n[0]) * e, y = lo[1] + floor(q / n[0]) * e, v = min(w, 0.06) + 0.012 * noise(x * 3, y * 3, k) + (y > H * 0.3 ? 0.01 : 0); if (w > 0.012 && v > best && found.every((f) => abs(f.x - x) > (z - a) * 0.42)) (best = v), (at2 = { x, y, r: clamp(w * 0.95, 0.03, 0.1), from, to }); } if (at2) (found.push(at2), strips.push(at2)); } };
      for (let b = k - 1; b >= 0 && !found.length; b--) seek(slices[b], place(b), place(k)); if (!found.length && floorY > 0.03) seek(null, 0, place(k));
    }
  }
  /* ---- One sheet: strips from the highest level stretches of its back to the card ---- */
  const shelf = []; if (build === 'sheet') {
    const top = new Float32Array(n[0]); for (let i = 0; i < n[0]; i++) for (let j = n[1] - 1; j > 0; j--) if (slices[0][i + n[0] * j] < 0) { top[i] = lo[1] + j * e; break; }
    const w = round(0.11 / e); for (let tries = 0; tries < 3; tries++) { let best = 1e9, put = null; for (let i = w; i < n[0] - w; i++) { let a = 9, b = 0; for (let m = -w; m <= w; m++) (a = min(a, top[i + m])), (b = max(b, top[i + m])); const x = lo[0] + i * e, s = (b - a) * 2 + (H - a) * 0.12; if (a > H * 0.4 && s < best && shelf.every((o) => abs(o.x - x) > 0.42)) (best = s), (put = { x, y: a - 0.006, r: w * e }); } if (put && best < 0.35) shelf.push(put); }
  }

  /* ---- One sheet: ear, tusk and legs are cut along their edges, with a little paper left here and there ---- */
  let slit = null; if (build === 'sheet') {
    const limbs = new Map(), who = new Int16Array(N).fill(-1), deep = new Float32Array(N), away = new Float32Array(N).fill(1), R = 4; for (let q = 0; q < N; q++) if (slices[0][q] < -0.004) { const x = lo[0] + (q % n[0]) * e, y = max(0.004, lo[1] + floor(q / n[0]) * e); let z = z1; for (let i = 0; i < 80; i++) { const v = body(x, y, z); if (v < 0.003) break; z -= max(v * 0.85, 0.003); if (z < z0) break; } if (z > z0) { const l = at(x, y, z).limb; if (!limbs.has(l)) limbs.set(l, limbs.size); who[q] = l.part === L.ears ? -1 : limbs.get(l); deep[q] = z; } if (unfolded[1] && unfolded[1][q] < 0) (who[q] = 99), (deep[q] = 9); }
    const seam = new Uint8Array(N); for (let q = n[0]; q < N; q++) for (const m of [q - 1, q - n[0]]) if (who[q] >= 0 && who[m] >= 0 && who[q] !== who[m] && abs(deep[q] - deep[m]) > 0.022) seam[q] = 1;
    for (let q = 0; q < N; q++) if (seam[q]) { const i = q % n[0], j = floor(q / n[0]); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const u = i + a, v = j + b; if (u >= 0 && v >= 0 && u < n[0] && v < n[1]) away[u + n[0] * v] = min(away[u + n[0] * v], hypot(a, b) * e); } }
    for (let turn = 0; turn < 3; turn++) for (const step of [1, n[0]]) { const old = away.slice(); for (let q = step; q < N - step; q++) away[q] = (old[q - step] + 2 * old[q] + old[q + step]) / 4; }
    const far = over(lo, n, e, away); slit = (x, y) => { const d = far(x, y); return d > 0.05 ? -9 : 0.0235 - d - 0.05 * clamp((noise(x * 4.2 + 3, y * 4.2, seed) - 0.22) * 6); };
  }
  /* ---- The card is as large as it must be for all of it to disappear when it closes ---- */
  const sceneTop = 0.4, need = max(...tops.map((y, k) => place(k) + y)), D = max(need, first + H * 0.9) + 0.08 + rim * 0.35, HB = D, W = x1 - x0, mid = (x0 + x1) / 2, theta = ((set.open ?? 90) * Math.PI) / 180, st = sin(theta), ct = cos(theta);
  const word = words && (() => { const k = min(0.52 / words.h, (W - 0.2) / words.w) * (0.5 + 0.5 * (set.big ?? 0.6)), h = words.h * k, w = words.w * k; return { k, h, w, s: D - h - 0.14, x: mid - w / 2, r: min(0.045, 8.5 * k * 0.9), lift: 0.04 }; })(), back = first * 0.45, treeH = min(H * 1.22, D * 0.86 - 0.3, D - back - 0.12), treeX = [min(x0 + 0.62 * treeH, mid), x1 - 0.42], sun = [x1 - 0.52, D - 0.52, 0.27];
  // Rows of grass: tall ones behind, a full row in front, tufts between them
  const last = place(total - 1), lawn = scene === 'savanna' ? [{ h: 0.5, s: min(last + 0.3, D - 0.6), from: x0 + 0.06, to: mid - W * 0.2 }, { h: 0.44, s: min(last + 0.2, D - 0.55), from: x1 - W * 0.3, to: x1 - 0.06 }, { h: 0.4, s: word ? last + 0.24 : (last + D) / 2 + 0.02, from: mid - W * 0.12, to: mid + W * 0.26 }, ...(word ? [] : [{ h: 0.34, s: D - 0.34 - 0.07, from: x0 + 0.05, to: x1 - 0.05 }])] : [];
  const behind = scene === 'savanna' ? (x, y) => acacia(x - treeX[0], y, treeH, 1) : scene === 'night' ? (x, y) => min(hills(x, y, seed + 1, H * 0.34), 9) : null, sky = scene === 'night' ? Array.from({ length: 26 }, (_, i) => [x0 + 0.14 + (W - 0.28) * hash(i, seed, 5), D * (0.3 + 0.64 * hash(i, seed, 6)), 0.045 + 0.065 * hash(i, seed, 7) ** 2]).filter(([x, y, r], i, all) => all.slice(0, i).every((o) => hypot(o[0] - x, o[1] - y) > 0.24) && hypot(x - sun[0] + 0.1, y - sun[1]) > 0.42) : [];
  const airs = scene === 'party' ? [[x0 + 0.38, D * 0.66, 0.25], [x0 + 0.78, D * 0.76, 0.21], [x1 - 0.4, D * 0.72, 0.26], [x1 - 0.82, D * 0.6, 0.18]] : [], pennant = (x, y) => { if (abs(x - mid) > W / 2 - 0.02) return 0.05 + abs(x - mid) - W / 2; const u = (x - mid) / (W / 2), rope = D - 0.12 - 0.16 * (1 - u * u), w = 0.17, k = floor(x / w), c = (k + 0.5) * w, r2 = D - 0.12 - 0.16 * (1 - ((c - mid) / (W / 2)) ** 2), dn = r2 - y; return min(abs(y - rope) - 0.011, max(-dn, abs(x - c) - 0.066 * (1 - dn / 0.17), dn - 0.17) * 0.88); };
  /** What is pasted flat on the back leaf (raised a little), and what is cut out of it. */
  const pasted = scene === 'savanna' ? (x, y) => min(disc(x, y, ...sun), max(abs(((atan2(y - sun[1], x - sun[0]) / TAU) * 16 + 32.5) % 1 - 0.5) * (TAU / 16) * hypot(x - sun[0], y - sun[1]) - 0.02, sun[2] + 0.045 - hypot(x - sun[0], y - sun[1]), hypot(x - sun[0], y - sun[1]) - sun[2] - 0.13)) : scene === 'party' ? (x, y) => min(pennant(x, y), ...airs.map((b) => balloon(x, y, ...b))) : null;
  const strings = airs.length ? (x, y) => min(...airs.map(([a, b, r], i) => max(abs(x - a - 0.03 * sin((b - y) * 7 + i)) - 0.009, y - b + r, b - r - 0.75 - y))) : null;
  const holes = scene === 'night' ? (x, y) => min(moon(x, y, ...sun), ...sky.map((s) => star(x, y, ...s))) : null;
  /** The hole that the elephant leaves in the sheet: its own outline, as far down as it stands out. */
  const own = flat[0], cutE = (x, v) => { let d = own(x, v + first); for (const o of shelf) d = min(d, max(abs(x - o.x) - o.r, v - o.y, o.y - first - v)); return d; };
  const page = (f) => f && drawn(f, x0 - 0.05, -0.06, x1 + 0.05, D + 0.05), behindG = page(behind), pastedG = page(pasted), stringsG = page(strings), holesG = page(holes); lawn.forEach((w, i) => { w.at = drawn((x, y) => max(grass(x, y, seed + i * 7, w.h), w.from - x, x - w.to), w.from - 0.06, -0.06, w.to + 0.06, w.h + 0.06); });
  const edge = 0.05, corner = (x, y, a, b, c, d2) => { const u = abs(x - (a + b) / 2) - (b - a) / 2 + edge, v = abs(y - (c + d2) / 2) - (d2 - c) / 2 + edge; return hypot(max(u, 0), max(v, 0)) + min(max(u, v), 0) - edge; };
  const parts = (x, s, h) => { // s: along the floor from the fold, h: along the back leaf from the floor
    const o = { d: 9, id: 0, k: 0 }, y = h - t, put = (d, id, k = 0) => { if (d < o.d) (o.d = d), (o.id = id), (o.k = k); };
    // The two leaves
    if (h < t + 0.2) { let d = max(corner(x, s, x0, x1, -t, D), h - t); if (build === 'sheet' && s > 0) d = max(d, -cutE(x, -s)); put(d, 1); }
    if (s < 0.2) { let d = max(corner(x, h, x0, x1, 0, HB), s, -t - s); if (build === 'sheet') d = max(d, -cutE(x, y)); if (holes) d = max(d, -holesG(x, h)); put(d, 1); if (pasted) put(max(pastedG(x, h), abs(s - 0.004) - 0.016), 4); if (strings) put(max(stringsG(x, h), abs(s - 0.004) - 0.012), 3); }
    const level = (c, f) => { const a = abs(s - c) - t / 2; return a > 0.3 ? a : max(f, a); };
    // The elephant and its strips
    if (build === 'sheet') { let f = own(x, y); if (abs(s - first) < 0.1) f = max(f, slit(x, y)); for (const q of shelf) if (abs(x - q.x) < q.r + 0.02) f = max(f, y - q.y); put(level(first, f), 2, 1); for (const q of shelf) put(max(abs(x - q.x) - q.r, abs(y - q.y + t / 2) - t / 2, -s - t, s - first - t / 2), 2, 0.5); }
    else { const c = clamp(round((s - first) / gap), 0, total - 1); for (let k = max(0, c - 1); k <= min(total - 1, c + 1); k++) put(level(place(k), flat[k](x, y)), 2, total > 1 ? k / (total - 1) : 1); for (const q of strips) if (s > q.from - 0.08 && s < q.to + 0.08) { const d = max(abs(x - q.x) - q.r, abs(y - q.y) - t / 2, q.from - s - 0.001, s - q.to); put(d, 2, clamp((q.from - first) / max(0.01, gap * (total - 1)))); } }
    // The eye is cut out of the layer it lies in
    if (o.id === 2 && eye) { const near = build === 'sheet' ? 0 : clamp(floor((eye.c[2] - z0) / thick), 0, count - 1) + (total > count ? 1 : 0); if (build === 'sheet' || abs(s - place(near)) < gap * 0.5 || s > place(near)) o.d = max(o.d, eye.r * 1.15 - hypot(x - eye.c[0], y - eye.c[1])); }
    if (behind && abs(s - back) < 0.3) put(level(back, max(behindG(x, y), x0 + 0.05 - x, x - x1 + 0.05)), 3);
    if (scene === 'savanna') { put(max(abs(s - back / 2) - back / 2, abs(x - treeX[0]) - 0.035, abs(y - treeH * 0.55) - t / 2), 3); for (const w of lawn) if (abs(s - w.s) < 0.3) put(level(w.s, w.at(x, y)), 3); }
    if (scene === 'night') for (const a of [0.2, 0.8]) put(max(abs(s - back / 2) - back / 2, abs(x - x0 - W * a) - 0.05, abs(y - H * 0.1) - t / 2), 3);
    if (word && abs(s - word.s) < 0.3) { const f = words.at((x - word.x) / word.k, (y - word.lift) / word.k) * word.k * 0.9; put(level(word.s, min(f - word.r, max(y - word.lift * 1.6, abs(x - word.x - word.w / 2) - word.w / 2))), 7); put(max(f, abs(s - word.s - t * 0.75) - t * 0.55), 5); }
    return o;
  };
  /** The flat sheet with its cuts and folds, for scissors and real paper. v runs up the sheet; the card folds at v = 0. */
  let pattern = null; if (build === 'sheet') {
    const f = (x, v) => { let d = own(x, v + first); for (const o of shelf) { if (abs(x - o.x) < o.r) d = max(d, v + first - o.y); d = min(d, max(abs(x - o.x) - o.r, v - o.y, o.y - first - v)); } return d; }, g = 0.011, nx = Math.ceil((P.hi[0] - P.lo[0] + 0.12) / g), a0 = P.lo[0] - 0.06, v0 = -first - g / 2, ny = Math.ceil((H + first + 0.1) / g), cuts = [], folds = [], c = new Float32Array((nx + 1) * (ny + 1));
    const seg = (field, keep) => { for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) c[i + (nx + 1) * j] = field(a0 + i * g, v0 + j * g); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = i + (nx + 1) * j, k = [[i, j, c[q]], [i + 1, j, c[q + 1]], [i + 1, j + 1, c[q + nx + 2]], [i, j + 1, c[q + nx + 1]]], hit = []; for (let m = 0; m < 4; m++) { const A = k[m], B = k[(m + 1) % 4]; if (A[2] < 0 !== B[2] < 0) { const t = A[2] / (A[2] - B[2]); hit.push([a0 + (A[0] + (B[0] - A[0]) * t) * g, v0 + (A[1] + (B[1] - A[1]) * t) * g]); } } for (let m = 0; m + 1 < hit.length; m += 2) { const [p, r2] = [hit[m], hit[m + 1]]; if (keep((p[0] + r2[0]) / 2, (p[1] + r2[1]) / 2)) cuts.push(p[0], p[1], r2[0], r2[1]); } } };
    const atTop = (x, v) => shelf.some((o) => abs(x - o.x) < o.r - 0.004 && abs(v - o.y) < g * 0.9); seg((x, v) => (v < -first + g ? f(x, -first + g) : f(x, v)), (x, v) => v > -first + g * 0.4 && !atTop(x, v)); seg((x, v) => (own(x, v + first) < -0.004 && v > -first + 0.02 ? -slit(x, v + first) : 0.02), () => true); if (eye) seg((x, v) => hypot(x - eye.c[0], v + first - eye.c[1]) - eye.r * 1.15, () => true);
    // Folds: along the floor under the feet, across the card where nothing is cut, and at both ends of each strip
    const runs = (v, inside, up) => { let from = null; for (let x = x0; x <= x1 + g; x += g) { const on = x <= x1 && inside(x); if (on && from === null) from = x; if (!on && from !== null) { if (x - from > 0.03) folds.push(from, v, x - g, v, up); from = null; } } };
    runs(-first, (x) => f(x, -first + g) < 0, 0); runs(0, (x) => f(x, 0) > 0.004, 0); for (const o of shelf) folds.push(o.x - o.r, o.y, o.x + o.r, o.y, 0, o.x - o.r, o.y - first, o.x + o.r, o.y - first, 1); pattern = { cuts, folds, box: [x0, -D, x1, D] };
  }
  const shift = (z0 + z1) / 2 - place((total - 1) / 2), away = min(0, HB * ct), unfold = (y, z) => { const h = y / st; return [z - shift - h * ct, h]; };
  const colour = (o, x, s, h) => { const f = fibre(x, h, s); if (o.id === 1) { return C.card.map((v) => v * f); } if (o.id === 2) return mix(C.far, C.near, o.k ** 0.9).map((v) => v * f); return [0, 0, 0, C.scene, C.sky, C.words, 0, border][o.id].map((v) => v * f); };
  return {
    pad: 0.02, card: { sin: st, cos: ct, pattern }, box: { lo: [x0 - 0.02, 0, shift - t + away * 1 - 0.04], hi: [x1 + 0.02, HB * st + 0.03, shift + max(D, HB * ct + t, D) + 0.03 + max(0, HB * ct)] },
    value: (x, y, z) => { const [s, h] = unfold(y, z); return parts(x, s, h).d * st; },
    tint: (x, y, z) => { const [s, h] = unfold(y, z), o = parts(x, s, h); return [...colour(o, x, s, h), 0]; },
  };
}

/** Two families of slotted sheets, at 45 degrees to the fold: they turn flat together when the card is closed. */
function slotted(P, { C, size, scene, t, words, H, x0, x1, fibre, eye, body, seed, set }) {
  const g = 0.12 + 0.17 * size, R = Math.SQRT1_2, D = H + 0.14, tall = scene === 'savanna' ? [min(D - 0.1, 1.05 * H), 0.72 * H] : scene === 'party' ? [0.95 * H, 0.7 * H] : null; if (tall) (x0 -= scene === 'party' ? 0.62 : 0.5 * tall[0]), (x1 += scene === 'party' ? 0.62 : 0.62 * tall[1]); const mid = (x0 + x1) / 2, W = x1 - x0, zc = (P.lo[2] + P.hi[2]) / 2, line = (v) => abs(v - (Math.floor(v / g) + 0.5) * g) - t / 2, edge = 0.05;
  const word = words && (() => { const k = min(0.52 / words.h, (W - 0.2) / words.w) * (0.5 + 0.5 * (set.big ?? 0.6)); return { k, h: words.h * k, w: words.w * k, s: D - words.h * k - 0.14, r: min(0.045, 8.5 * k * 0.9), lift: 0.04 }; })(), border = mix(C.card, [0.95, 0.94, 0.9], 0.75);
  // Only what stands across the fold rises by itself when such a card is opened
  const stand = scene === 'savanna' ? [[x0 + 0.46 * tall[0] + 0.05, 0, tall[0], 1], [x1 - 0.46 * tall[1] - 0.05, 0, tall[1], -1]] : scene === 'party' ? [[x0 + 0.26, 0, tall[0], 1], [x0 + 0.62, 0, tall[1] * 0.72, 1], [x1 - 0.26, 0, tall[1], 1], [x1 - 0.6, 0, tall[0] * 1.12, 1]] : [];
  const thing = (u, y, h, side) => (scene === 'party' ? min(balloon(u, y, 0, h - 0.24, 0.24), max(abs(u) - 0.022, y - h + 0.42, -y - 0.1)) : acacia(u, y, h, side));
  const sky = scene === 'night' ? Array.from({ length: 60 }, (_, i) => [x0 + 0.13 + (W - 0.26) * hash(i, seed, 5), (hash(i, seed, 6) - 0.5) * 2 * (D - 0.16), 0.035 + 0.05 * hash(i, seed, 7) ** 2]).filter(([x, z, r], i, all) => all.slice(0, i).every((o) => hypot(o[0] - x, o[1] - z) > 0.2) && abs(z) > 0.1 && body(x, 0.02, z + zc) > 0.16 && hypot(x - x1 + 0.42, z + D * 0.68) > 0.45) : [];
  const floorG = scene === 'night' ? drawn((x, z) => min(moon(x, -z, x1 - 0.42, D * 0.68, 0.27), ...sky.map((s) => star(x, z, ...s))), x0 - 0.05, -D - 0.05, x1 + 0.05, D + 0.05) : null; for (const s of stand) s[4] = drawn((u, y) => thing(u, y, s[2], s[3]), -0.7 * s[2], -0.1, 0.7 * s[2], s[2] + 0.12);
  const parts = (x, y0, z0) => {
    const o = { d: 9, id: 0, k: 0 }, y = y0 - t, z = z0 - zc, put = (d, id, k = 0) => { if (d < o.d) (o.d = d), (o.id = id), (o.k = k); };
    if (y0 < t + 0.2) { const u = abs(x - mid) - W / 2 + edge, v = abs(z) - D + edge; let d = max(hypot(max(u, 0), max(v, 0)) + min(max(u, v), 0) - edge, y0 - t, 0.018 - hypot(z, (y0 - t) * 1.4)); if (scene === 'night') d = max(d, -floorG(x, z)); put(d, 1); }
    const b = body(x, y, z0); if (b < 0.3) { const a = line((x - mid + z) * R), c = line((x - mid - z) * R); put(max(b, a), 2, 1); put(max(b, c), 2, 0); if (eye) for (const q of P.eyes) put(hypot(x - q.c[0], y - q.c[1], z0 - q.c[2]) - q.r * 1.45, 6); } else put(b, 2, 1);
    for (const [a, b2, h, , shape] of stand) { const dx = x - a, dz = z - b2; if (hypot(dx, dz) < h) for (const m of [1, -1]) { const u = (dx + m * dz) * R, v = (dx - m * dz) * R; put(max(shape(u, y), abs(v) - t / 2), scene === 'party' ? (m > 0 ? 4 : 5) : 3); } }
    if (word && abs(z - word.s) < 0.3) { const f = words.at((x - mid + word.w / 2) / word.k, (y - word.lift) / word.k) * word.k * 0.9; put(max(min(f - word.r, max(y - word.lift * 1.6, abs(x - mid) - word.w / 2)), abs(z - word.s) - t / 2), 7); put(max(f, abs(z - word.s - t * 0.75) - t * 0.55), 5); }
    return o;
  };
  return { pad: 0.02, box: { lo: [x0 - 0.02, 0, zc - D - 0.02], hi: [x1 + 0.02, max(H + t, ...stand.map((s) => s[2])) + 0.04, zc + D + 0.02] }, value: (x, y, z) => parts(x, y, z).d, tint: (x, y, z) => { const o = parts(x, y, z), f = fibre(x, y, z); if (o.id === 6) return [0.012, 0.012, 0.015, 1.5]; return [...(o.id === 1 ? C.card : o.id === 2 ? (o.k ? C.near : C.far) : [0, 0, 0, C.scene, C.sky, C.words, 0, border][o.id]).map((v) => v * f), 0]; } };
}
