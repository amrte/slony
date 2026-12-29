// The two-faced elephant: from the side an elephant, from the front something else.
// Both outlines are pushed through each other. What is left is then modelled: at every height the parts of the
// elephant that lie deeper are set back, and so are those of the other figure, but never where an outline needs them.
import { ell, cap, box, tube, axes, upright, flat, hoop, cut } from './styles.js';
import { unit } from './skeleton.js';

const E = (z, y, x, rz, ry, rx, k = 0.06, a = 0) => ell([x, y, z], [rx, ry, rz], 0, k, axes([1, 0, 0], [0, Math.cos(a), Math.sin(a)], [0, -Math.sin(a), Math.cos(a)]));
const C = (a, b, ra, rb, k = 0.05) => cap([a[2] ?? 0, a[1], a[0]], [b[2] ?? 0, b[1], b[0]], ra, rb, 0, k);
const both = (f) => [1, -1].flatMap(f);
const hole = (p) => ({ ...p, op: 1 });

/** Figures seen from the front: z is sideways, y up, x towards the one who looks. About 1.7 tall. */
export const FIGURES = {
  cat: { name: 'Cat', make: () => [
    E(0, 0.5, 0, 0.4, 0.5, 0.3), E(0, 0.82, 0.02, 0.29, 0.3, 0.24, 0.12), E(0, 1.22, 0.1, 0.33, 0.285, 0.27, 0.05),
    ...both((s) => [C([0.2 * s, 1.36, 0.08], [0.27 * s, 1.66, 0.05], 0.12, 0.018, 0.03), hole(E(0.232 * s, 1.49, 0.2, 0.05, 0.1, 0.07, 0.02, -0.22 * s)), C([0.15 * s, 0.7, 0.2], [0.13 * s, 0.09, 0.3], 0.105, 0.085), E(0.13 * s, 0.075, 0.36, 0.105, 0.075, 0.12, 0.03), E(0.37 * s, 0.2, 0.05, 0.17, 0.2, 0.3), E(0.12 * s, 1.27, 0.33, 0.062, 0.05, 0.035, 0.01, 0.25 * s), hole(E(0.12 * s, 1.27, 0.375, 0.013, 0.045, 0.03, 0.004)), E(0.055 * s, 1.12, 0.36, 0.068, 0.052, 0.05, 0.02), ...[0, 1, 2].map((i) => C([0.07 * s, 1.125 - 0.02 * i, 0.38], [0.25 * s, 1.15 - 0.05 * i, 0.345], 0.014, 0.01, 0)), ...[-0.03, 0.03].map((o) => hole(C([0.13 * s + o, 0.05, 0.48], [0.13 * s + o, 0.1, 0.48], 0.011, 0.011, 0.004)))]),
    E(0, 1.165, 0.4, 0.034, 0.026, 0.03, 0.006), C([0.42, 0.12, -0.1], [0.62, 0.2, -0.05], 0.08, 0.075), C([0.62, 0.2, -0.05], [0.6, 0.5, 0], 0.075, 0.05)] },
  owl: { name: 'Owl', make: () => [
    E(0, 0.75, 0, 0.47, 0.66, 0.36), E(0, 1.28, 0.05, 0.42, 0.32, 0.31, 0.08),
    ...both((s) => [C([0.24 * s, 1.48, 0.08], [0.36 * s, 1.69, 0.06], 0.1, 0.016, 0.04), hole(E(0.17 * s, 1.28, 0.42, 0.155, 0.155, 0.1, 0.02)), hoop([0.33, 1.28, 0.17 * s], 0.145, 0.022, 0, upright([1, 0, 0])), E(0.17 * s, 1.28, 0.33, 0.085, 0.085, 0.06, 0), hole(E(0.17 * s, 1.28, 0.4, 0.036, 0.036, 0.03, 0)), E(0.41 * s, 0.78, 0.05, 0.12, 0.48, 0.28, 0.02, 0.09 * s), ...[-0.07, 0, 0.07].map((o) => C([0.16 * s + o, 0.12, 0.2], [0.16 * s + o * 1.3, 0.035, 0.38], 0.045, 0.028, 0.02))]),
    C([0, 1.26, 0.36], [0, 1.11, 0.42], 0.05, 0.012, 0.02), ...Array.from({ length: 5 }, (_, r) => Array.from({ length: 5 - (r % 2) }, (_, i) => E((i - (4 - (r % 2)) / 2) * 0.125, 0.98 - 0.13 * r, 0.33 - 0.012 * r, 0.058, 0.078, 0.045, 0.004))).flat(), C([-0.52, 0.05, 0], [0.52, 0.05, 0], 0.06, 0.05, 0.02)] },
  rabbit: { name: 'Rabbit', make: () => [
    E(0, 0.42, 0, 0.38, 0.42, 0.32), E(0, 0.98, 0.08, 0.27, 0.25, 0.25, 0.07),
    ...both((s) => [C([0.11 * s, 1.15, 0.04], [0.2 * s, 1.61, 0], 0.075, 0.09, 0.03), hole(C([0.12 * s, 1.24, 0.12], [0.195 * s, 1.58, 0.1], 0.03, 0.045, 0.01)), E(0.21 * s, 0.09, 0.26, 0.135, 0.09, 0.26, 0.04), C([0.13 * s, 0.62, 0.22], [0.09 * s, 0.4, 0.36], 0.08, 0.07), E(0.125 * s, 1.03, 0.3, 0.036, 0.046, 0.03, 0.004), E(0.055 * s, 0.9, 0.33, 0.07, 0.055, 0.045, 0.02)]),
    E(0, 0.95, 0.375, 0.03, 0.022, 0.025, 0.004), E(-0.018, 0.835, 0.35, 0.017, 0.035, 0.018, 0), E(0.018, 0.835, 0.35, 0.017, 0.035, 0.018, 0)] },
  bear: { name: 'Bear', make: () => [
    E(0, 0.6, 0, 0.47, 0.55, 0.38), E(0, 1.28, 0.06, 0.37, 0.33, 0.32, 0.08), E(0, 1.19, 0.33, 0.16, 0.12, 0.13, 0.03), E(0, 1.25, 0.44, 0.06, 0.042, 0.04, 0.005),
    ...both((s) => [E(0.28 * s, 1.55, 0.02, 0.13, 0.14, 0.08, 0.02), hole(E(0.28 * s, 1.55, 0.11, 0.07, 0.075, 0.05, 0.02)), E(0.14 * s, 1.36, 0.34, 0.036, 0.04, 0.03, 0.004), C([0.4 * s, 0.9, 0.05], [0.54 * s, 0.5, 0.2], 0.13, 0.12), E(0.3 * s, 0.18, 0.3, 0.18, 0.18, 0.16, 0.05), hole(hoop([0.47, 0.18, 0.3 * s], 0.1, 0.012, 0, upright([1, 0, 0])))]), hole(C([0, 1.21, 0.46], [0, 1.13, 0.47], 0.008, 0.008, 0.003))] },
  duck: { name: 'Duck', make: () => [E(0, 0.5, 0, 0.5, 0.42, 0.42), E(0, 1.0, 0.1, 0.2, 0.35, 0.2, 0.12), E(0, 1.38, 0.12, 0.26, 0.26, 0.26, 0.05), E(0, 1.31, 0.4, 0.17, 0.045, 0.16, 0.02), E(0, 1.27, 0.38, 0.14, 0.032, 0.13, 0.01), ...both((s) => [E(0.12 * s, 1.45, 0.33, 0.035, 0.04, 0.03, 0.004), E(0.43 * s, 0.55, 0.05, 0.12, 0.28, 0.32, 0.02, 0.25 * s), C([0.16 * s, 0.16, 0.05], [0.18 * s, 0.05, 0.1], 0.05, 0.05), E(0.2 * s, 0.03, 0.2, 0.15, 0.035, 0.17, 0.02)]), C([0, 1.6, 0.05], [0.05, 1.7, 0], 0.05, 0.02, 0.03)] },
  heart: { name: 'Heart', make: () => [{ ...flat('heart', [0, 0.86, 0], 0.84, 0.86, 0.16, 0, axes([0, 0, 1], [0, 1, 0], [1, 0, 0])) }] },
  star: { name: 'Star', make: () => [{ ...flat('star', [0, 0.77, 0], 0.93, 0.93, 0.16, 0, axes([0, 0, 1], [0, 1, 0], [1, 0, 0])) }] },
  person: { name: 'Person', make: () => [E(0, 1.5, 0.02, 0.14, 0.18, 0.16, 0.02), C([0, 1.3, 0], [0, 1.4, 0], 0.075, 0.075, 0.03), E(0, 1.1, 0, 0.23, 0.24, 0.15), E(0, 0.8, 0, 0.18, 0.2, 0.14), ...both((s) => [C([0.21 * s, 1.21, 0], [0.4 * s, 1.0, 0.04], 0.07, 0.055), C([0.4 * s, 1.0, 0.04], [0.24 * s, 0.8, 0.16], 0.055, 0.045, 0.02), C([0.1 * s, 0.75, 0], [0.17 * s, 0.38, 0.03], 0.105, 0.075), C([0.17 * s, 0.38, 0.03], [0.21 * s, 0.07, 0], 0.075, 0.05, 0.02), E(0.22 * s, 0.045, 0.08, 0.065, 0.045, 0.14, 0.02), E(0.055 * s, 1.52, 0.16, 0.022, 0.018, 0.02, 0.004)]), E(0, 1.47, 0.18, 0.02, 0.035, 0.03, 0.01)] },
  text: { name: 'A name or word' },
  drawn: { name: 'My own drawing' },
};

const RES = 0.009;
/** Draws a mesh as a picture seen along one axis: which places it covers and how far it comes out there. */
export function silhouette({ position, index }, side, lo, hi) {
  const [u, w] = side === 'z' ? [0, 2] : [2, 0], nx = Math.ceil((hi[0] - lo[0]) / RES) + 1, ny = Math.ceil((hi[1] - lo[1]) / RES) + 1, deep = new Float32Array(nx * ny).fill(-99);
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => { const i = 3 * index[t + k]; return [(position[i + u] - lo[0]) / RES, (position[i + 1] - lo[1]) / RES, Math.abs(position[i + w])]; });
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(area) < 1e-9) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(a[1], b[1], c[1]))); y <= Math.min(ny - 1, Math.max(a[1], b[1], c[1])); y++) for (let x = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]))); x <= Math.min(nx - 1, Math.max(a[0], b[0], c[0])); x++) {
      const p = ((b[0] - x) * (c[1] - y) - (b[1] - y) * (c[0] - x)) / area, q = ((c[0] - x) * (a[1] - y) - (c[1] - y) * (a[0] - x)) / area, r = 1 - p - q;
      if (p < -1e-6 || q < -1e-6 || r < -1e-6) continue;
      const d = p * a[2] + q * b[2] + r * c[2], i = x + nx * y;
      if (d > deep[i]) deep[i] = d;
    }
  }
  return field(deep, nx, ny, lo);
}

/** Distance to the outline, negative inside, and per row the deepest place. */
function field(deep, nx, ny, lo) {
  const n = nx * ny, inside = new Uint8Array(n);
  for (let i = 0; i < n; i++) inside[i] = deep[i] > -90 ? 1 : 0;
  const far = (want) => { // exact distance to the nearest place of the other kind
    const d = new Float32Array(n), g = new Float32Array(ny), at = new Int32Array(Math.max(nx, ny)), z = new Float32Array(Math.max(nx, ny) + 1), INF = 1e9;
    for (let y = 0; y < ny; y++) { let run = 1e4; for (let x = 0; x < nx; x++) (run = inside[x + nx * y] === want ? 0 : run + 1), (d[x + nx * y] = run); run = 1e4; for (let x = nx - 1; x >= 0; x--) (run = inside[x + nx * y] === want ? 0 : run + 1), (d[x + nx * y] = Math.min(d[x + nx * y], run)); }
    for (let x = 0; x < nx; x++) {
      for (let y = 0; y < ny; y++) g[y] = d[x + nx * y] ** 2;
      let k = 0; at[0] = 0; z[0] = -INF; z[1] = INF;
      for (let q = 1; q < ny; q++) { let s; do { const v = at[k]; s = (g[q] + q * q - g[v] - v * v) / (2 * q - 2 * v); } while (s <= z[k] && --k >= 0); k++; at[k] = q; z[k] = s; z[k + 1] = INF; }
      k = 0; for (let q = 0; q < ny; q++) { while (z[k + 1] < q) k++; d[x + nx * q] = Math.sqrt((q - at[k]) ** 2 + g[at[k]]); }
    }
    return d;
  };
  const out = far(1), inn = far(0), sd = new Float32Array(n);
  for (let i = 0; i < n; i++) sd[i] = (inside[i] ? 0.5 - inn[i] : out[i] - 0.5) * RES;
  const blur = (f, times) => { for (let k = 0; k < times; k++) { const g = f.slice(); for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const i = x + nx * y; f[i] = (4 * g[i] + g[i - 1] + g[i + 1] + g[i - nx] + g[i + nx]) / 8; } } return f; };
  blur(sd, 11);
  // Outside, the depth goes on as at the edge, so that nothing jumps there.
  const D = new Float32Array(n), thick = new Float32Array(ny);
  for (let i = 0; i < n; i++) D[i] = inside[i] ? Math.max(0, deep[i]) : 0;
  blur(D, 3);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const i = x + nx * y; if (inside[i]) thick[y] = Math.max(thick[y], -sd[i]); }
  return { sd, D, inside, thick: slack(thick, Math.min, 9), nx, ny, lo };
}
/** A row of numbers that changes slowly and never crosses the original. */
function slack(r, pick, wide) {
  const n = r.length, g = new Float32Array(n), out = new Float32Array(n);
  for (let y = 0; y < n; y++) { let v = r[y]; for (let k = -wide; k <= wide; k++) v = pick(v, r[Math.max(0, Math.min(n - 1, y + k))]); g[y] = v; }
  for (let y = 0; y < n; y++) { let sum = 0, w = 0; for (let k = -wide; k <= wide; k++) { const q = Math.cos((k / (wide + 1)) * 1.5708); sum += q * g[Math.max(0, Math.min(n - 1, y + k))]; w += q; } out[y] = sum / w; }
  return out;
}
/** How far each place is set back: like the relief on a coin, with the large depths pressed together and the details kept. */
function relief(f, amount) {
  const { D, inside, nx, ny } = f, n = nx * ny, set = new Float32Array(n), W = 9;
  const smooth = (src) => { // average over the inside only
    let a = Float32Array.from(src, (v, i) => (inside[i] ? v : 0)), w = Float32Array.from(inside);
    for (const step of [1, nx]) for (let pass = 0; pass < 2; pass++) { const A = new Float32Array(n), B = new Float32Array(n); for (let i = 0; i < n; i++) for (let k = -W; k <= W; k += 1) { const j = i + k * step; if (j >= 0 && j < n) (A[i] += a[j]), (B[i] += w[j]); } a = A; w = B; }
    return a.map((v, i) => (w[i] > 1e-6 ? v / w[i] : 0));
  };
  const even = smooth(D);
  let top = 0;
  for (let i = 0; i < n; i++) if (inside[i]) top = Math.max(top, D[i]);
  for (let i = 0; i < n; i++) if (inside[i]) { const deep = Math.max(0, top - D[i]), fine = Math.max(-0.07, Math.min(0.07, even[i] - D[i])); set[i] = amount * (0.12 * Math.tanh(deep / 0.36) + 1.0 * fine); }
  // Somewhere in every row the relief must reach the outline of the other side.
  const least = new Float32Array(ny).fill(9);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const i = x + nx * y; if (inside[i]) least[y] = Math.min(least[y], set[i]); }
  let last = 0; for (let y = 0; y < ny; y++) least[y] > 8 ? (least[y] = last) : (last = least[y]);
  const base = slack(least, (a, b) => a, 16);
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const i = x + nx * y; set[i] = inside[i] ? Math.max(-0.035, set[i] - base[y]) : 0; }
  // Outside, it goes on as at the edge.
  for (let pass = 0; pass < 8; pass++) { const g = set.slice(), was = inside; for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const i = x + nx * y; if (!was[i]) set[i] = Math.max(g[i], (g[i - 1] + g[i + 1] + g[i - nx] + g[i + nx]) / 3.2 > 0.2 ? 0.2 : (g[i - 1] + g[i + 1] + g[i - nx] + g[i + nx]) / 4); } }
  return set;
}
/** A flat mask (word or drawing) as if it were a cushion. */
export function cushion(mask, w, h, high) {
  const ny = Math.ceil(high / RES) + 7, k = (high / h), wide = w * k, nx = Math.ceil(wide / RES) + 14, deep = new Float32Array(nx * ny).fill(-99), lo = [-(nx * RES) / 2, -3 * RES];
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const u = Math.floor((x * RES + lo[0] + wide / 2) / k), v = Math.floor(h - (y * RES + lo[1]) / k); if (u >= 0 && v >= 0 && u < w && v < h && mask[u + w * v]) deep[x + nx * y] = 0; }
  const f = field(deep, nx, ny, lo);
  for (let i = 0; i < f.D.length; i++) f.D[i] = Math.sqrt(Math.max(0, Math.min(0.1, -f.sd[i]) * 0.1)) * 1.2;
  return f;
}
const look = (f, name, u, v) => {
  const x = (u - f.lo[0]) / RES, y = (v - f.lo[1]) / RES, i = Math.max(0, Math.min(f.nx - 2, Math.floor(x))), j = Math.max(0, Math.min(f.ny - 2, Math.floor(y))), a = Math.max(0, Math.min(1, x - i)), b = Math.max(0, Math.min(1, y - j)), g = f[name], q = i + f.nx * j;
  return (1 - b) * ((1 - a) * g[q] + a * g[q + 1]) + b * ((1 - a) * g[q + f.nx] + a * g[q + f.nx + 1]);
};
const row = (f, name, v) => { const y = (v - f.lo[1]) / RES, j = Math.max(0, Math.min(f.ny - 2, Math.floor(y))), b = Math.max(0, Math.min(1, y - j)); return (1 - b) * f[name][j] + b * f[name][j + 1]; };

/** The value of the finished solid at a place. A is the elephant from the side, B the figure from the front. */
export function twoFaced(A, B, carve = 1) {
  A.set = relief(A, carve); B.set = relief(B, carve);
  return (x, y, z) => {
    const a = look(A, 'sd', x, y), b = look(B, 'sd', z, y);
    if (a > 0.09 || b > 0.09 || y < -0.05) return Math.max(a, b);
    const ia = Math.min(0.55 * row(B, 'thick', y), look(A, 'set', x, y)), ib = Math.min(0.55 * row(A, 'thick', y), look(B, 'set', z, y));
    const p = a + ib, q = b + ia, h = 0.03 - Math.abs(p - q);
    return Math.max(Math.max(p, q) + (h > 0 ? (h * h) / 0.12 : 0), -y);
  };
}
