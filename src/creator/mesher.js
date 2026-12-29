// Turns a plan into a closed triangle mesh. Runs in a worker, and in Node for the tests.
import { edgeTable, triTable } from 'three/examples/jsm/objects/MarchingCubes.js';
import { MeshoptSimplifier } from 'meshoptimizer';
import { plan, distance, soft } from './styles.js';

const B = 8; // the space is handled in blocks of 8 x 8 x 8 points
const TAU = Math.PI * 2;

/** Values of the whole solid on a grid. Blocks far from any surface only get their sign. */
function sample(job, cell, lo, hi) {
  const { before, after, post, bumps } = job;
  const n = lo.map((v, a) => Math.ceil((hi[a] - v) / cell) + 1);
  const [nx, ny, nz] = n, grid = new Float32Array(nx * ny * nz);
  const half = ((B - 1) / 2) * cell * Math.sqrt(3), near = [], late = [];
  const deep = post?.type === 'lattice' ? 9 : post?.type === 'slices' ? 9 : post?.type === 'core' ? 0.16 : post?.type === 'wire' ? 0.1 : 0;
  const kmax = before.reduce((m, p) => Math.max(m, p.k), 0);

  const first = (list, x, y, z) => {
    let d = 1e9;
    for (let i = 0; i < list.length; i++) d = soft(d, distance(list[i], x, y, z), list[i].k);
    if (bumps) d += bumps * (Math.sin(x * 7.1 + 1.3 * Math.sin(z * 5)) * Math.sin(y * 6.3 + 2) * Math.sin(z * 7.7 + 1) + 0.45 * Math.sin(x * 15 + y * 9) * Math.sin(z * 14 - y * 11));
    return d;
  };
  const style = (d, x, y, z) => {
    if (!post) return d;
    const w = post.w;
    if (post.type === 'core') return d + post.depth;
    if (post.type === 'wire') {
      const c = (y / w - Math.floor(y / w) - 0.5) * w; // rings around a solid core, like a wound figure
      return soft(Math.sqrt(d * d + c * c) - w * 0.46, d + w * 0.16, 0.012);
    }
    if (post.type === 'slices') {
      const c = Math.abs(x / w - Math.floor(x / w) - 0.5) * w - w * 0.29;
      return Math.max(d, c);
    }
    const k = TAU / w, a = x * k, b = y * k, c = z * k;
    const g = Math.abs(Math.sin(a) * Math.cos(b) + Math.sin(b) * Math.cos(c) + Math.sin(c) * Math.cos(a)) / (k * 1.2);
    return Math.max(d, g - w * 0.13);
  };
  const second = (list, d, x, y, z) => {
    for (let i = 0; i < list.length; i++) {
      const p = list[i], s = distance(p, x, y, z);
      d = p.op === 0 ? soft(d, s, p.k) : p.op === 1 ? -soft(-d, s, p.k) : -soft(-d, -s, p.k);
    }
    return Math.max(d, -y); // flat feet
  };

  for (let bz = 0; bz < nz; bz += B) for (let by = 0; by < ny; by += B) for (let bx = 0; bx < nx; bx += B) {
    const ex = Math.min(bx + B, nx), ey = Math.min(by + B, ny), ez = Math.min(bz + B, nz);
    const x = lo[0] + (bx + (B - 1) / 2) * cell, y = lo[1] + (by + (B - 1) / 2) * cell, z = lo[2] + (bz + (B - 1) / 2) * cell;
    let least = 1e9;
    const at = before.map((p) => { const d = distance(p, x, y, z); if (d < least) least = d; return d; });
    near.length = 0;
    const span = least + 2.4 * half + kmax;
    for (let i = 0; i < before.length; i++) if (at[i] <= span) near.push(before[i]);
    late.length = 0;
    let edge = false;
    for (const p of after) {
      const d = distance(p, x, y, z);
      if (p.op === 2 || d < 1.3 * half + p.k + 2.5 * cell) late.push(p);
      if (d < 1.4 * half + p.k + 2.5 * cell && d > -1.4 * half - p.k - 2.5 * cell) edge = true;
    }
    const d0 = first(near, x, y, z), reach = 1.4 * half + bumps * 1.5 + 2.5 * cell;
    const floor = Math.abs(y) < half * 1.2;
    if (!edge && !(floor && d0 < reach) && (d0 > reach + (post?.type === 'wire' ? post.w : 0) || d0 < -reach - deep)) {
      const v = second(late, style(d0, x, y, z), x, y, z) < 0 ? -1 : 1;
      for (let k = bz; k < ez; k++) for (let j = by; j < ey; j++) grid.fill(v, bx + nx * (j + ny * k), ex + nx * (j + ny * k));
      continue;
    }
    for (let k = bz; k < ez; k++) for (let j = by; j < ey; j++) for (let i = bx, q = bx + nx * (j + ny * k); i < ex; i++, q++) {
      const px = lo[0] + i * cell, py = lo[1] + j * cell, pz = lo[2] + k * cell;
      const v = second(late, style(first(near, px, py, pz), px, py, pz), px, py, pz);
      grid[q] = Math.abs(v) < 1e-5 ? 1e-5 : v;
    }
  }
  return { grid, n, lo, cell };
}

/** Marching cubes with shared corners, one layer at a time. */
function wrap({ grid, n, lo, cell }) {
  const [nx, ny, nz] = n, layer = nx * ny, pos = [], normal = [], index = [];
  const at = (i, j, k) => grid[(i < 0 ? 0 : i >= nx ? nx - 1 : i) + nx * ((j < 0 ? 0 : j >= ny ? ny - 1 : j) + ny * (k < 0 ? 0 : k >= nz ? nz - 1 : k))];
  let X0 = new Int32Array(layer), Y0 = new Int32Array(layer), X1 = new Int32Array(layer), Y1 = new Int32Array(layer);
  const Z0 = new Int32Array(layer), v = new Int32Array(12);
  const vertex = (i, j, k, axis) => {
    const a = i + nx * (j + ny * k), va = grid[a], vb = grid[a + (axis === 0 ? 1 : axis === 1 ? nx : layer)];
    let t = va / (va - vb);
    t = t < 0.02 ? 0.02 : t > 0.98 ? 0.98 : t; // no needle-thin triangles
    pos.push(lo[0] + (i + (axis === 0 ? t : 0)) * cell, lo[1] + (j + (axis === 1 ? t : 0)) * cell, lo[2] + (k + (axis === 2 ? t : 0)) * cell);
    // The slope of the values gives a much smoother shine than the triangles do.
    const I = i + (axis === 0 ? 1 : 0), J = j + (axis === 1 ? 1 : 0), K = k + (axis === 2 ? 1 : 0), u = 1 - t;
    const x = u * (at(i + 1, j, k) - at(i - 1, j, k)) + t * (at(I + 1, J, K) - at(I - 1, J, K));
    const y = u * (at(i, j + 1, k) - at(i, j - 1, k)) + t * (at(I, J + 1, K) - at(I, J - 1, K));
    const z = u * (at(i, j, k + 1) - at(i, j, k - 1)) + t * (at(I, J, K + 1) - at(I, J, K - 1)), l = Math.hypot(x, y, z) || 1;
    normal.push(x / l, y / l, z / l);
    return pos.length / 3; // counted from 1, so that 0 means "not yet"
  };
  const get = (map, i, j, k, axis, slot) => { const q = i + nx * j; return map[q] || (map[q] = vertex(i, j, k, axis)); };
  for (let k = 0; k < nz - 1; k++) {
    X1.fill(0); Y1.fill(0); Z0.fill(0);
    for (let j = 0; j < ny - 1; j++) for (let i = 0, q = nx * (j + ny * k); i < nx - 1; i++, q++) {
      let c = 0;
      if (grid[q] > 0) c |= 1;
      if (grid[q + 1] > 0) c |= 2;
      if (grid[q + nx] > 0) c |= 8;
      if (grid[q + nx + 1] > 0) c |= 4;
      if (grid[q + layer] > 0) c |= 16;
      if (grid[q + layer + 1] > 0) c |= 32;
      if (grid[q + layer + nx] > 0) c |= 128;
      if (grid[q + layer + nx + 1] > 0) c |= 64;
      const e = edgeTable[c];
      if (!e) continue;
      if (e & 1) v[0] = get(X0, i, j, k, 0);
      if (e & 2) v[1] = get(Y0, i + 1, j, k, 1);
      if (e & 4) v[2] = get(X0, i, j + 1, k, 0);
      if (e & 8) v[3] = get(Y0, i, j, k, 1);
      if (e & 16) v[4] = get(X1, i, j, k + 1, 0);
      if (e & 32) v[5] = get(Y1, i + 1, j, k + 1, 1);
      if (e & 64) v[6] = get(X1, i, j + 1, k + 1, 0);
      if (e & 128) v[7] = get(Y1, i, j, k + 1, 1);
      if (e & 256) v[8] = get(Z0, i, j, k, 2);
      if (e & 512) v[9] = get(Z0, i + 1, j, k, 2);
      if (e & 1024) v[10] = get(Z0, i + 1, j + 1, k, 2);
      if (e & 2048) v[11] = get(Z0, i, j + 1, k, 2);
      for (let t = c * 16; triTable[t] !== -1; t += 3) index.push(v[triTable[t]] - 1, v[triTable[t + 1]] - 1, v[triTable[t + 2]] - 1);
    }
    [X0, X1] = [X1, X0];
    [Y0, Y1] = [Y1, Y0];
  }
  return { position: new Float32Array(pos), normal: new Float32Array(normal), index: new Uint32Array(index) };
}

/** Cubes instead of a smooth surface. */
function cubes(job, size) {
  const lo = [Math.floor(job.lo[0] / size) * size - size * 1.5, -size / 2, Math.floor(job.lo[2] / size) * size - size * 1.5];
  const hi = job.hi.map((v) => v + size * 2);
  const { grid, n } = sample(job, size, lo, hi), [nx, ny, nz] = n;
  const on = new Uint8Array(grid.length);
  for (let i = 0; i < grid.length; i++) on[i] = grid[i] < size * 0.08 ? 1 : 0;
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) on[i + nx * ny * k] = 0; // the row below the floor
  // Two cubes that only share an edge or a corner cannot be printed: fill the step between them.
  const s = [1, nx, nx * ny];
  for (let again = true, round = 0; again && round < 12; round++) {
    again = false;
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const q = i + nx * (j + ny * k);
      if (!on[q]) continue;
      for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) for (const g of [-1, 1]) {
        const x = s[a], y = s[b] * g;
        if (on[q + x + y] && !on[q + x] && !on[q + y]) (on[a === 1 || b !== 1 ? q + x : q + x] = 1), (again = true);
      }
      for (const g of [-1, 1]) for (const h of [-1, 1]) {
        const r = q + s[0] + s[1] * g + s[2] * h;
        if (on[r] && !on[q + s[0]] && !on[q + s[1] * g] && !on[q + s[2] * h] && !on[r - s[0]] && !on[r - s[1] * g] && !on[r - s[2] * h]) (on[q + s[0]] = 1), (on[r - s[2] * h] = 1), (again = true);
      }
    }
  }
  const pos = [], index = [], ids = new Map();
  const corner = (i, j, k) => { const key = i + 2048 * (j + 2048 * k); let id = ids.get(key); if (id === undefined) { id = pos.length / 3; ids.set(key, id); pos.push(lo[0] + (i - 0.5) * size, lo[1] + (j - 0.5) * size, lo[2] + (k - 0.5) * size); } return id; };
  const faces = [[-1, 0, 0, [0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], [1, 0, 0, [1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]], [0, -1, 0, [0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [0, 1, 0, [0, 1, 0], [0, 1, 1], [1, 1, 1], [1, 1, 0]], [0, 0, -1, [0, 0, 0], [0, 1, 0], [1, 1, 0], [1, 0, 0]], [0, 0, 1, [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const q = i + nx * (j + ny * k);
    if (!on[q]) continue;
    for (const [x, y, z, ...c] of faces) if (!on[q + x + nx * (y + ny * z)]) { const [a, b, d, e] = c.map((o) => corner(i + o[0], j + o[1], k + o[2])); index.push(a, b, d, a, d, e); }
  }
  return { position: new Float32Array(pos), index: new Uint32Array(index), grid: null };
}

/** Splits into connected bodies and drops crumbs and closed-in hollows. */
function tidy({ position, normal, index }, share = 0.004) {
  const n = position.length / 3, up = new Uint32Array(n).map((_, i) => i);
  const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let t = 0; t < index.length; t += 3) { const a = root(index[t]); up[root(index[t + 1])] = a; up[root(index[t + 2])] = root(a); }
  const volume = new Map();
  const at = (i) => [position[3 * i], position[3 * i + 1], position[3 * i + 2]];
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [at(index[t]), at(index[t + 1]), at(index[t + 2])], r = root(index[t]);
    volume.set(r, (volume.get(r) ?? 0) + (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6);
  }
  const most = Math.max(...volume.values(), 0), keep = new Set([...volume].filter(([, v]) => v > most * share).map(([r]) => r));
  if (keep.size === volume.size) return { position, normal, index, pieces: keep.size };
  const id = new Int32Array(n).fill(-1), pos = [], nor = [], out = [];
  for (const i of index) { if (!keep.has(root(i))) continue; if (id[i] < 0) (id[i] = pos.length / 3), pos.push(position[3 * i], position[3 * i + 1], position[3 * i + 2]), normal && nor.push(normal[3 * i], normal[3 * i + 1], normal[3 * i + 2]); out.push(id[i]); }
  return { position: new Float32Array(pos), normal: normal && new Float32Array(nor), index: new Uint32Array(out), pieces: keep.size };
}

/** True when every edge belongs to exactly two triangles that run it in opposite directions. */
export function closed(index, loose = false) {
  const seen = new Map();
  for (let t = 0; t < index.length; t += 3) for (let e = 0; e < 3; e++) {
    const a = index[t + e], b = index[t + ((e + 1) % 3)], key = a < b ? a * 4194304 + b : b * 4194304 + a;
    seen.set(key, (seen.get(key) ?? 0) + (a < b ? 1 : 1025));
  }
  // Loose: two pairs of triangles may meet in one edge, which slicers accept.
  for (const v of seen.values()) if (v !== 1026 && !(loose && v % 1026 === 0)) return false;
  return index.length > 0;
}

async function facets(mesh, count) {
  await MeshoptSimplifier.ready;
  const want = count * 3;
  if (mesh.index.length <= want) return mesh;
  for (const [target, loose] of [[want], [want * 1.35], [want * 1.9], [want, true], [want * 2.6], [want * 1.9, true]]) {
    const [index] = MeshoptSimplifier.simplify(mesh.index, mesh.position, 3, Math.round(target / 3) * 3, 1);
    const id = new Map(), pos = [], out = new Uint32Array(index.length);
    index.forEach((i, t) => { let k = id.get(i); if (k === undefined) { k = pos.length / 3; id.set(i, k); pos.push(mesh.position[3 * i], mesh.position[3 * i + 1], mesh.position[3 * i + 2]); } out[t] = k; });
    for (let i = 1; i < pos.length; i += 3) if (pos[i] < 0.045) pos[i] = 0; // keep the feet flat
    if (closed(out, loose)) return { position: new Float32Array(pos), index: out, pieces: mesh.pieces };
  }
  return mesh;
}

/** Volume, balance and thin places, for a print of the given height in millimetres. */
function inspect({ position, index, pieces }, field, mm) {
  let volume = 0, area = 0;
  const com = [0, 0, 0], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < position.length; i++) { const a = i % 3, v = position[i]; if (v < lo[a]) lo[a] = v; if (v > hi[a]) hi[a] = v; }
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t], index[t + 1], index[t + 2]].map((i) => [position[3 * i], position[3 * i + 1], position[3 * i + 2]]);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    area += Math.hypot(...n) / 2;
    const v = (a[0] * n[0] + a[1] * n[1] + a[2] * n[2]) / 6;
    volume += v;
    for (let k = 0; k < 3; k++) com[k] += (v * (a[k] + b[k] + c[k])) / 4;
  }
  for (let k = 0; k < 3; k++) com[k] /= volume || 1;
  const height = hi[1] - lo[1], foot = [];
  for (let i = 0; i < position.length; i += 3) if (position[i + 1] - lo[1] < height * 0.008) foot.push([position[i], position[i + 2]]);
  // How far the weight lies inside the footprint, as a share of the height. Below zero it tips over.
  let margin = -1;
  if (foot.length > 2) {
    foot.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = (list) => { const h = []; for (const p of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
    const hull = [...half(foot), ...half([...foot].reverse())];
    margin = 1e9;
    hull.forEach((a, i) => { const b = hull[(i + 1) % hull.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; margin = Math.min(margin, ((b[0] - a[0]) * (com[2] - a[1]) - (b[1] - a[1]) * (com[0] - a[0])) / l); });
    margin /= height;
  }
  const stats = { volume: volume / height ** 3, area: area / height ** 2, size: hi.map((v, a) => (v - lo[a]) / height), com, height, margin, pieces, lo, hi };
  let thin;
  if (field && mm) {
    const { grid, n, lo: g, cell } = field, [nx, ny] = n, wall = (1.1 / mm) * height;
    const value = (x, y, z) => { const i = Math.round((x - g[0]) / cell), j = Math.round((y - g[1]) / cell), k = Math.round((z - g[2]) / cell); return i < 0 || j < 0 || k < 0 || i >= n[0] || j >= n[1] || k >= n[2] ? 1 : grid[i + nx * (j + ny * k)]; };
    const N = normals(position, index);
    thin = new Uint8Array(position.length / 3);
    let count = 0;
    if (wall > cell * 1.2) for (let i = 0; i < thin.length; i++) for (const t of [0.7, 1]) {
      const s = wall * t + cell * 0.3, q = 3 * i;
      if (position[q + 1] > 0.02 && value(position[q] - N[q] * s, position[q + 1] - N[q + 1] * s, position[q + 2] - N[q + 2] * s) > 0) { thin[i] = 1; count++; break; }
    }
    stats.thin = count / thin.length;
  }
  return { stats, thin };
}

/** How much light reaches each corner: darker between the legs and where parts meet. */
function corners({ position, normal, index }, job) {
  const n = position.length / 3, out = new Float32Array(n).fill(1);
  // Worked out on a rough raster and shared by all corners in the same small box.
  const lo = [job.lo[0] - 0.2, -0.05, job.lo[2] - 0.2], cell = 0.06, size = [0, 1, 2].map((a) => Math.ceil((job.hi[a] + 0.3 - lo[a]) / cell) + 1);
  const rough = new Float32Array(size[0] * size[1] * size[2]).fill(NaN), solids = [...job.before, ...job.after.filter((p) => p.op === 0)], cuts = job.after.filter((p) => p.op === 1);
  const value = (i, j, k) => {
    const q = i + size[0] * (j + size[1] * k);
    if (Number.isNaN(rough[q])) {
      const x = lo[0] + i * cell, y = lo[1] + j * cell, z = lo[2] + k * cell;
      let d = 1;
      for (const p of solids) { const s = distance(p, x, y, z); if (s < d) d = s; }
      for (const p of cuts) d = Math.max(d, -distance(p, x, y, z));
      rough[q] = Math.min(d, y + 0.02);
    }
    return rough[q];
  };
  const smooth = (x, y, z) => {
    const a = (x - lo[0]) / cell, b = (y - lo[1]) / cell, c = (z - lo[2]) / cell, i = Math.floor(a), j = Math.floor(b), k = Math.floor(c);
    if (i < 0 || j < 0 || k < 0 || i >= size[0] - 1 || j >= size[1] - 1 || k >= size[2] - 1) return 1;
    const u = a - i, v = b - j, w = c - k;
    return (1 - w) * ((1 - v) * ((1 - u) * value(i, j, k) + u * value(i + 1, j, k)) + v * ((1 - u) * value(i, j + 1, k) + u * value(i + 1, j + 1, k))) + w * ((1 - v) * ((1 - u) * value(i, j, k + 1) + u * value(i + 1, j, k + 1)) + v * ((1 - u) * value(i, j + 1, k + 1) + u * value(i + 1, j + 1, k + 1)));
  };
  for (let i = 0; i < n; i++) {
    const q = 3 * i;
    let dark = 0;
    for (const [t, w] of [[0.07, 0.5], [0.16, 0.32], [0.34, 0.22]]) dark += w * Math.min(1, Math.max(0, 1 - Math.max(0, smooth(position[q] + normal[q] * t, position[q + 1] + normal[q + 1] * t, position[q + 2] + normal[q + 2] * t)) / t));
    out[i] = Math.max(0.12, 1 - dark);
  }
  return out;
}

export function normals(position, index) {
  const n = new Float32Array(position.length);
  for (let t = 0; t < index.length; t += 3) {
    const a = 3 * index[t], b = 3 * index[t + 1], c = 3 * index[t + 2];
    const ux = position[b] - position[a], uy = position[b + 1] - position[a + 1], uz = position[b + 2] - position[a + 2], vx = position[c] - position[a], vy = position[c + 1] - position[a + 1], vz = position[c + 2] - position[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const q of [a, b, c]) (n[q] += x), (n[q + 1] += y), (n[q + 2] += z);
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  return n;
}

/** The main entry. `cell` is the fineness; `mm` asks for the print check at that height. */
export async function build(doc, options = {}, help = {}) {
  const { cell = 0.03, mm = 0, parts = true, shade = true } = options;
  const job = plan(doc, help);
  let mesh, field;
  if (job.voxel) mesh = tidy(cubes(job, job.voxel), 0.05);
  else {
    const c = job.facets ? Math.max(cell, 0.028) : cell;
    const lo = [job.lo[0] - c * 2.5, -c * 1.5, job.lo[2] - c * 2.5], hi = [job.hi[0] + c * 3, job.hi[1] + c * 3, job.hi[2] + c * 3];
    field = sample(job, c, lo, hi);
    mesh = tidy(wrap(field), help.bones ? 0.03 : 0.004);
    if (job.facets) mesh = await facets(mesh, job.facets);
  }
  const flat = Boolean(job.facets || job.voxel);
  const out = { position: mesh.position, index: mesh.index, flat, normal: (!flat && mesh.normal) || normals(mesh.position, mesh.index) };
  if (!mesh.index.length) return { ...out, stats: null };
  Object.assign(out, inspect(mesh, field, mm));
  out.stats.plate = job.plate;
  // Help that nobody has to ask for: join loose pieces, and give a plate to what would tip over.
  if (out.stats.pieces > 1 && !job.voxel && !help.bones) {
    const joined = await build(doc, options, { ...help, bones: true });
    if (joined.stats?.pieces < out.stats.pieces) return joined;
  }
  if (out.stats.margin < 0.015 && !help.com && (doc.base === true || (doc.base === 'auto' && !job.plate))) return build(doc, options, { ...help, com: out.stats.com });
  if (shade) out.shade = corners(out, job);
  if (parts) {
    // Which part of the elephant each corner belongs to, so that the page knows what you point at.
    const list = [...job.parts, ...[...job.before, ...job.after].filter((p) => p.part >= 100)];
    out.part = new Float32Array(mesh.position.length / 3);
    for (let i = 0; i < out.part.length; i++) {
      let best = 1e9;
      for (const p of list) { let d = distance(p, mesh.position[3 * i], mesh.position[3 * i + 1], mesh.position[3 * i + 2]); if (p.part >= 100) d = Math.abs(d) + 0.01; if (d < best) (best = d), (out.part[i] = p.part); }
    }
  }
  return out;
}
