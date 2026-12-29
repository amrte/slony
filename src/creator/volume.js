// A solid as a map of distances: how far every point of space is from its skin, negative inside.
/** Fills in the distances away from the skin, where the first measuring only noted inside or outside. */
export function redistance({ grid, n, lo, cell }) {
  const [nx, ny, nz] = n, N = nx * ny * nz, most = Math.max(nx, ny, nz), g = new Float32Array(most), at = new Int32Array(most), z = new Float32Array(most + 1);
  const pass = (d, start, step, m) => {
    for (let i = 0; i < m; i++) g[i] = d[start + i * step];
    let k = 0; at[0] = 0; z[0] = -1e9; z[1] = 1e9;
    for (let q = 1; q < m; q++) { let s; do { const v = at[k]; s = (g[q] + q * q - g[v] - v * v) / (2 * (q - v)); } while (s <= z[k] && --k >= 0); k++; at[k] = q; z[k] = s; z[k + 1] = 1e9; }
    k = 0;
    for (let q = 0; q < m; q++) { while (z[k + 1] < q) k++; const v = q - at[k]; d[start + q * step] = v * v + g[at[k]]; }
  };
  const to = (inside) => {
    const d = new Float32Array(N);
    for (let i = 0; i < N; i++) d[i] = grid[i] < 0 === inside ? 0 : 1e6;
    for (let c = 0; c < nz; c++) for (let b = 0; b < ny; b++) pass(d, nx * (b + ny * c), 1, nx);
    for (let c = 0; c < nz; c++) for (let a = 0; a < nx; a++) pass(d, a + nx * ny * c, nx, ny);
    for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) pass(d, a + nx * b, nx * ny, nz);
    return d;
  };
  const out = to(true), inn = to(false), v = new Float32Array(N);
  for (let i = 0; i < N; i++) { const w = grid[i], far = (w < 0 ? 0.5 - Math.sqrt(inn[i]) : Math.sqrt(out[i]) - 0.5) * cell; v[i] = Math.abs(w) < 1.4 * cell && Math.abs(far) < 2 * cell ? w : far; }
  return { grid: v, n, lo, cell };
}
/** The distance at any point; outside the map it goes on growing. */
export function look({ grid, n, lo, cell }, x, y, z) {
  let a = (x - lo[0]) / cell, b = (y - lo[1]) / cell, c = (z - lo[2]) / cell, off = 0;
  const [nx, ny, nz] = n, A = a < 0 ? 0 : a > nx - 1.001 ? nx - 1.001 : a, B = b < 0 ? 0 : b > ny - 1.001 ? ny - 1.001 : b, C = c < 0 ? 0 : c > nz - 1.001 ? nz - 1.001 : c;
  if (A !== a || B !== b || C !== c) off = Math.sqrt((a - A) ** 2 + (b - B) ** 2 + (c - C) ** 2) * cell;
  const i = A | 0, j = B | 0, k = C | 0, u = A - i, v = B - j, w = C - k, q = i + nx * (j + ny * k), l = nx * ny;
  const d = (1 - w) * ((1 - v) * ((1 - u) * grid[q] + u * grid[q + 1]) + v * ((1 - u) * grid[q + nx] + u * grid[q + nx + 1])) + w * ((1 - v) * ((1 - u) * grid[q + l] + u * grid[q + l + 1]) + v * ((1 - u) * grid[q + l + nx] + u * grid[q + l + nx + 1]));
  return off ? Math.max(d, 0) * 0.8 + off * 0.95 : d;
}
/** The same map with softer forms, as if it had been worn for a long time. */
export function worn(vol, times) {
  const { n: [nx, ny, nz] } = vol, l = nx * ny;
  let g = vol.grid;
  for (let t = 0; t < times; t++) for (const s of [1, nx, l]) { const h = new Float32Array(g.length); for (let i = 0; i < g.length; i++) h[i] = 0.5 * g[i] + 0.25 * (g[i - s] ?? g[i]) + 0.25 * (g[i + s] ?? g[i]); g = h; }
  return { ...vol, grid: g };
}
/** Solids that are maps themselves, by name. */
export const TWINS = new Map();
