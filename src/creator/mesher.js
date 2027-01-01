// Turns a plan into a closed triangle mesh. Runs in a worker, and in Node for the tests.
import { edgeTable, triTable } from 'three/examples/jsm/objects/MarchingCubes.js';
import { MeshoptSimplifier } from 'meshoptimizer';
import { soft, pack, far, TWIN } from './solids.js';
import { plan, finder } from './plan.js';
import { put, place as posed } from './posing.js';
import { height, colour, TONES } from './relief.js';
import { rule } from './stuff.js';
import { ALL } from './extras.js';
import { missing, aged, eaten, sung } from './remake.js';
import { THINGS } from './things.js';
import './air.js'; // trunks look for room when a pose is taken
import { TWINS, redistance } from './volume.js';
import { child, fromGallery, skinOf, stood, RECIPES } from './family.js';
import { job, move, stack, RANKS, bloom } from './works.js';
import { stride } from './moments.js';
import { beest } from './beest.js';
import { look } from './volume.js';
import { finderOf, figure } from './limbs.js';
import { tailor, outfit, isDressed, room, PLACES } from './wear.js';
import { unfold, pack as pages, print } from './paper.js';
import { craft } from './crafts.js';
import { plan as planned } from './plan.js';
import { CROSS } from './crossings.js';
import { lively } from './alive.js';
import { fresh } from './fresh.js';
import { strike } from './poses.js';
import { FIGURES, silhouette, cushion, twoFaced } from './faces.js';

const B = 4; // space is handled in boxes of 16 and then 4 points a side
const TAU = Math.PI * 2;

// The nearest and second nearest of scattered points, for cells and cracks
let near1 = 0, near2 = 0, cellId = 0;
function scatter(x, y, z) {
  const i0 = Math.floor(x), j0 = Math.floor(y), k0 = Math.floor(z);
  near1 = near2 = 9;
  for (let k = k0 - 1; k <= k0 + 1; k++) for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
    let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16;
    const a = i + (h & 1023) / 1023 - x, b = j + ((h >>> 10) & 1023) / 1023 - y, c = k + ((h >>> 20) & 1023) / 1023 - z, d = a * a + b * b + c * c;
    if (d < near1) (near2 = near1), (near1 = d), (cellId = h);
    else if (d < near2) near2 = d;
  }
  near1 = Math.sqrt(near1); near2 = Math.sqrt(near2);
}
const DEEP = { lattice: 9, slices: 9, core: 0.16, wire: 0.1, peel: 0.18, cells: 0.24, shatter: 0.26, skin: 0.05, relief: 0.06 };
const SLACK = { wire: 1, terrace: 1, blocks: 1.6, shatter: 0.3, skin: 1, relief: 1 };

// Where a point is on a limb: how far along it, and how far around it (0 to 1)
let S = 0, T = 0, R2 = 0;
function place(f, x, y, z) {
  if (f.points) {
    const p = f.points, n = p.length / 3 - 1;
    let best = 1e9, k = 0, u = 0;
    for (let i = 0; i < n; i++) {
      const a = 3 * i, ex = p[a + 3] - p[a], ey = p[a + 4] - p[a + 1], ez = p[a + 5] - p[a + 2], wx = x - p[a], wy = y - p[a + 1], wz = z - p[a + 2];
      let t = (wx * ex + wy * ey + wz * ez) / (ex * ex + ey * ey + ez * ez);
      const h = t < 0 ? 0 : t > 1 ? 1 : t, dx = wx - ex * h, dy = wy - ey * h, dz = wz - ez * h, d = dx * dx + dy * dy + dz * dz;
      if (d < best) (best = d), (k = i), (u = (i === 0 && t < 0) || (i === n - 1 && t > 1) ? t : h);
    }
    const a = 3 * k, ex = p[a + 3] - p[a], ey = p[a + 4] - p[a + 1], l = Math.hypot(ex, ey) || 1, wx = x - p[a], wy = y - p[a + 1];
    S = f.run[k] + (f.run[k + 1] - f.run[k]) * u; R2 = best;
    T = Math.atan2(z - p[a + 2] - (p[a + 5] - p[a + 2]) * Math.min(1, Math.max(0, u)), (wx * ey - wy * ex) / l) / TAU;
    return;
  }
  const X = x - f.c[0], Y = y - f.c[1], Z = z - f.c[2], a = X * f.u[0] + Y * f.u[1] + Z * f.u[2], b = X * f.v[0] + Y * f.v[1] + Z * f.v[2];
  T = Math.atan2(b, a) / TAU;
  S = f.point ? Math.sqrt(a * a + b * b) : X * f.d[0] + Y * f.d[1] + Z * f.d[2];
}
const both = (a, b, k) => -soft(-a, -b, k); // what two shapes share, with a soft edge

/** How thick a limb is where S and T were just measured. */
function fatness(post, d) {
  const { fat, frame } = post;
  if (!Array.isArray(fat)) return fat;
  const u = Math.min(0.97, Math.abs(S) / fat[1]), k = Math.sqrt(1 - u * u), a = T * TAU;
  return Math.max(0.05, k * Math.hypot(fat[0] * Math.cos(a), fat[2] * Math.sin(a)));
}
/** What a style does with the soft shape: rings, slices, holes, cracks. */
function treat(post, d, x, y, z) {
  const w = post.w;
  switch (post.type) {
    case 'core': return d + post.depth;
    // Rings, cracks and holes are only worked out close to the skin.
    case 'wire': { if (d > w * 0.7) return d - w * 0.46; if (d < -w * 0.9) return d + w * 0.16; place(post.frame, x, y, z); const t = S / w + (post.frame.point ? 0 : T), c = (t - Math.floor(t) - 0.5) * w; return soft(Math.sqrt(d * d + c * c) - w * 0.46, d + w * 0.16, 0.012); }
    case 'slices': { if (d > 0.06) return d; place(post.frame, x, y, z); const t = S / w; return both(d, Math.abs(t - Math.floor(t) - 0.5) * w - w * 0.29, 0.012); }
    case 'lattice': { const k = TAU / w, a = x * k, b = y * k, c = z * k; return both(d, Math.abs(Math.sin(a) * Math.cos(b) + Math.sin(b) * Math.cos(c) + Math.sin(c) * Math.cos(a)) / (k * 1.2) - w * 0.13 - Math.max(0, 0.1 - y), 0.02); }
    case 'peel': { const shell = Math.max(d, -(d + 0.075)); if (shell > 0.05) return shell; place(post.frame, x, y, z); const t = S / w + T, c = Math.abs(t - Math.floor(t) - 0.5) * w - w * 0.32; return both(shell, c * 0.8, 0.015); }
    case 'cells': { if (d > 0.06 || d < -0.16) return Math.max(d, -(d + 0.1)); scatter(x / w, y / w, z / w); const e = (near2 - near1) * w * 0.5; return both(Math.max(d, -(d + 0.1)), e - w * 0.125 - Math.max(0, 0.1 - y), 0.022); }
    case 'shatter': { if (d > 0.13 || d < -0.2) return d; scatter(x / w, y / w, z / w); const e = (near2 - near1) * w * 0.5, t = d + (((cellId >>> 5) & 255) / 255 - 0.62) * Math.min(0.075, w * 0.3); return both(t, Math.min(0.015 - e, d + 0.15), 0.012); }
    case 'relief': { if (d > 0.05 || d < -0.06) return d; const q = post.back ? post.back(x, y, z) : null; post.whole ? place(post.frame, ...q) : place(post.frame, x, y, z); return d - (q ? height(post.kind, S, T, fatness(post), q[0], q[1], q[2]) : height(post.kind, S, T, fatness(post), x, y, z)) * (post.gain ?? 1); }
    case 'skin': {
      if (d > 0.05 || d < -0.07) return d;
      // Rings on the trunk, fine creases everywhere else
      let ring = 0;
      for (const f of post.lines) { place(f, x, y, z); const near = 1 - Math.min(1, Math.max(0, (Math.sqrt(R2) / f.fat - 1.1) * 3)); if (near > 0 && S > f.fat * 0.9) ring = Math.max(ring, near * Math.min(1, (S - f.fat * 0.9) * 6) * (0.5 + 0.5 * Math.cos((S / w) * TAU)) ** 3); }
      // Long folds that hang down and wander, crossed by a few faint ones
      const a = x * 15 + 1.9 * Math.sin(y * 5.3 + z * 3) + 1.1 * Math.sin(y * 11 - x * 6) + z * 3, b = y * 13 + 2.2 * Math.sin(x * 5 - z * 4) + 0.9 * Math.sin(x * 12 + y * 4), fold = (1 - Math.abs(Math.sin(a))) ** 2.6 + 0.55 * (1 - Math.abs(Math.sin(b))) ** 2.6;
      return d + post.amp * (ring > 0 ? ring * 0.9 : Math.min(1, fold) * 0.5) * Math.min(1, Math.max(0, y * 7 - 0.6));
    }
    default: return d;
  }
}

/** Values of the whole solid on a grid. Space far from any surface only gets its sign: first in big boxes, then in small ones. */
function sample(job, cell, lo, hi) {
  const { bumps, warp } = job, groups = job.groups.map((g) => ({ before: g.before.map(pack), after: g.after.map(pack), post: g.post })), after = job.after.map(pack), many = groups.length;
  const n = lo.map((v, a) => Math.ceil((hi[a] - v) / cell) + 1);
  const [nx, ny, nz] = n, grid = new Float32Array(nx * ny * nz);
  let stretch = 1, margin = 2.5 * cell;
  const within = (y0, y1) => { if (warp) (stretch = warp.between(y0 - 2 * cell, y1 + 2 * cell)), (margin = 2.5 * cell * stretch); };
  // The bending depends on the height only, so it is worked out once per layer.
  const bend = new Float64Array(ny * 5);
  if (warp) for (let j = 0; j < ny; j++) { const [c, s, x, z] = warp.at(lo[1] + j * cell); bend.set([c, s, x, z, 1 / (c * c + s * s)], j * 5); }
  let A = 0, C = 0; // where the bent point is on the straight elephant
  const straight = (x, y, z) => { if (!warp) { A = x; C = z; return; } const [c, s, sx, sz] = warp.at(y), q = 1 / (c * c + s * s), u = x - sx, w = z - sz; A = (u * c + w * s) * q; C = (-u * s + w * c) * q; };

  const wide = { near: groups.map(() => []), late: groups.map(() => []), last: [] }, slim = { near: groups.map(() => []), late: groups.map(() => []), last: [] };
  let use = slim, raw = 0;
  const join = (list, d, x, y, z, a, c) => {
    for (let i = 0; i < list.length; i++) {
      const p = list[i], s = p.u ? far(p, x, y, z) : far(p, a, y, c);
      if (p.op === 0) d = soft(d, s, p.k); else if (p.op === 1) d = -soft(-d, s, p.k); else d = -soft(-d, -s, p.k);
    }
    return d;
  };
  const group = (g, x, y, z, a, c) => {
    const { post } = groups[g], list = use.near[g];
    // Steps and blocks look up the soft shape at the middle of their step.
    if (post) {
      const w = post.w;
      if (post.type === 'terrace') { y = Math.max(0.01, (Math.floor(y / w) + 0.5) * w); straight(x, y, z); a = A; c = C; }
      else if (post.type === 'blocks') { x = (Math.floor(x / w) + 0.5) * w; y = (Math.floor(y / w) + 0.5) * w; z = (Math.floor(z / w) + 0.5) * w; straight(x, y, z); a = A; c = C; }
    }
    if (!list.length) { raw = 9; return use.late[g].length ? join(use.late[g], 9, x, y, z, a, c) : 9; }
    // Layers are set back a little in turn, so that they show on straight legs too.
    const inset = post?.type === 'terrace' && Math.floor(y / post.w) & 1 ? 0.016 : 0;
    let d = 1e9;
    for (let i = 0; i < list.length; i++) { const p = list[i], s = p.u ? far(p, x, y, z) : far(p, a, y, c), k = p.k; if (k > 0) { const h = k - Math.abs(d - s); d = (d < s ? d : s) - (h > 0 ? (h * h) / (4 * k) : 0); } else if (s < d) d = s; }
    if (bumps && !g) d += bumps * (Math.sin(a * 7.1 + 1.3 * Math.sin(c * 5)) * Math.sin(y * 6.3 + 2) * Math.sin(c * 7.7 + 1) + 0.45 * Math.sin(a * 15 + y * 9) * Math.sin(c * 14 - y * 11));
    d += inset;
    raw = d;
    if (post) d = treat(post, d, a, y, c);
    return use.late[g].length ? join(use.late[g], d, x, y, z, a, c) : d;
  };
  const whole = (x, y, z, a, c) => {
    let d = group(0, x, y, z, a, c);
    for (let g = 1; g < many; g++) d = soft(d, group(g, x, y, z, a, c), 0.03);
    if (use.last.length) d = join(use.last, d, x, y, z, a, c);
    return d > -y ? d : -y; // flat feet
  };

  const kept = groups.map((g) => Math.max(0, ...[...g.after, ...after].map((p) => p.k)));
  /** Which solids matter inside a box, and whether any surface can pass through it. */
  const at = [];
  const look = (from, into, x, y, z, half) => {
    straight(x, y, z);
    const a = A, c = C, floor = Math.abs(y) < half * 1.2;
    let busy = false, buried = false, carved = false;
    const sort = (list, to, extra) => {
      to.length = 0;
      for (let i = 0; i < list.length; i++) {
        const p = list[i], d = p.u ? far(p, x, y, z) : far(p, a, y, c);
        if (p.op === 2 || d < 1.3 * half + p.k + margin + extra) to.push(p);
        if (p.op && d < 1.4 * half + p.k + margin) carved = true;
        if (d < 1.4 * half + p.k + margin && d > -1.4 * half - p.k - margin) busy = true;
      }
    };
    for (let g = 0; g < many; g++) {
      const { post } = groups[g], slack = (SLACK[post?.type] ?? 0) * (post?.w ?? 0) * stretch, list = from.near[g], to = into.near[g];
      let least = 1e9, kmax = 0;
      for (let i = 0; i < list.length; i++) { const p = list[i], d = (at[i] = p.u ? far(p, x, y, z) : far(p, a, y, c)); if (d < least) least = d; if (p.k > kmax) kmax = p.k; }
      // A group that is too far away to touch anything in this box can be left out altogether.
      if (least > 1.45 * half + 1.5 * slack + margin + 1.5 * kmax + kept[g] + bumps * 1.5 + 0.06) { to.length = 0; sort(from.late[g], into.late[g], slack); continue; }
      const reach0 = least + 2.4 * half + 2 * slack;
      // Only a solid that is close enough itself can melt into its neighbours.
      let k = 0;
      for (let i = 0; i < list.length; i++) if (at[i] <= reach0 + kmax && list[i].k > k) k = list[i].k;
      to.length = 0;
      for (let i = 0; i < list.length; i++) if (at[i] <= reach0 + k) to.push(list[i]);
      sort(from.late[g], into.late[g], slack);
      const was = use; use = into; group(g, x, y, z, a, c); use = was;
      const reach = 1.4 * half + bumps * 1.5 + margin + slack, deep = (DEEP[post?.type] ?? 0) * (post?.w ? Math.max(1, stretch) : 1);
      // Deep inside one solid, whatever else is there can no longer be seen.
      if (raw < -reach - deep - 0.03 && !(deep > 1)) buried = true;
      if (raw < reach && (floor || raw > -reach - deep)) busy = true;
    }
    sort(from.last, into.last, 0);
    return busy && !(buried && !carved && !floor);
  };
  const plain = (lists, x, y, z, bx, by, bz, ex, ey, ez) => {
    use = lists; straight(x, y, z);
    const v = whole(x, y, z, A, C) < 0 ? -1 : 1;
    for (let k = bz; k < ez; k++) for (let j = by; j < ey; j++) grid.fill(v, bx + nx * (j + ny * k), ex + nx * (j + ny * k));
  };
  const everything = { near: groups.map((g) => g.before), late: groups.map((g) => g.after), last: after };
  const S = 16, half1 = ((S - 1) / 2) * cell * Math.sqrt(3), half2 = ((B - 1) / 2) * cell * Math.sqrt(3);
  for (let sz = 0; sz < nz; sz += S) for (let sy = 0; sy < ny; sy += S) for (let sx = 0; sx < nx; sx += S) {
    const Ex = Math.min(sx + S, nx), Ey = Math.min(sy + S, ny), Ez = Math.min(sz + S, nz), m = (S - 1) / 2;
    const X = lo[0] + (sx + m) * cell, Y = lo[1] + (sy + m) * cell, Z = lo[2] + (sz + m) * cell;
    within(lo[1] + sy * cell, lo[1] + Ey * cell);
    if (!look(everything, wide, X, Y, Z, half1 * stretch)) { plain(wide, X, Y, Z, sx, sy, sz, Ex, Ey, Ez); continue; }
    for (let bz = sz; bz < Ez; bz += B) for (let by = sy; by < Ey; by += B) for (let bx = sx; bx < Ex; bx += B) {
      const ex = Math.min(bx + B, Ex), ey = Math.min(by + B, Ey), ez = Math.min(bz + B, Ez), h = (B - 1) / 2;
      const x = lo[0] + (bx + h) * cell, y = lo[1] + (by + h) * cell, z = lo[2] + (bz + h) * cell;
      within(lo[1] + by * cell, lo[1] + ey * cell);
      if (!look(wide, slim, x, y, z, half2 * stretch)) { plain(slim, x, y, z, bx, by, bz, ex, ey, ez); continue; }
      use = slim;
      for (let k = bz; k < ez; k++) for (let j = by; j < ey; j++) for (let i = bx, q = bx + nx * (j + ny * k); i < ex; i++, q++) {
        const px = lo[0] + i * cell, py = lo[1] + j * cell, pz = lo[2] + k * cell;
        let a = px, c = pz;
        if (warp) { const w = j * 5, u = px - bend[w + 2], v = pz - bend[w + 3], f = bend[w + 4]; a = (u * bend[w] + v * bend[w + 1]) * f; c = (v * bend[w] - u * bend[w + 1]) * f; }
        const v = whole(px, py, pz, a, c);
        grid[q] = Math.abs(v) < 1e-5 ? 1e-5 : v;
      }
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
    for (const [x, y, z, ...c] of faces) if (!on[q + x + nx * (y + ny * z)]) {
      // Every face is a little cushion, so that single blocks can be told apart.
      const outer = c.map((o) => corner(i + o[0], j + o[1], k + o[2])), rise = 0.075 * size, m = [x, y, z];
      const inner = c.map((o) => { const v = [i, j, k].map((s, a) => lo[a] + (s + (m[a] ? o[a] - 0.5 : (o[a] - 0.5) * 0.8)) * size + m[a] * rise); if (y < 0) v[1] = lo[1] + (j - 0.5) * size; pos.push(...v); return pos.length / 3 - 1; });
      for (let e = 0; e < 4; e++) { const n = (e + 1) % 4; index.push(outer[e], outer[n], inner[n], outer[e], inner[n], inner[e]); }
      index.push(inner[0], inner[1], inner[2], inner[0], inner[2], inner[3]);
    }
  }
  return { position: new Float32Array(pos), index: new Uint32Array(index), grid: null };
}

/** The shortest rods that tie every loose piece to the largest one. */
function links({ position, index }, r) {
  const n = position.length / 3, up = new Uint32Array(n).map((_, i) => i);
  const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let t = 0; t < index.length; t += 3) { const a = root(index[t]); up[root(index[t + 1])] = a; up[root(index[t + 2])] = root(a); }
  const bodies = new Map();
  for (let i = 0; i < n; i++) { const a = root(i); if (!bodies.has(a)) bodies.set(a, []); bodies.get(a).push(i); }
  const [main, ...rest] = [...bodies.values()].sort((a, b) => b.length - a.length), out = [];
  const some = (list, m) => list.filter((_, i) => i % Math.ceil(list.length / m) === 0), at = (i) => [position[3 * i], position[3 * i + 1], position[3 * i + 2]];
  let near = some(main, 3000).map(at);
  for (const list of rest.slice(0, 24)) {
    let best = 1e9, a = null, b = null;
    for (const p of some(list, 400).map(at)) for (const q of near) { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2; if (d < best) (best = d), (a = p), (b = q); }
    // Reach well into both sides.
    const v = [0, 1, 2].map((k) => b[k] - a[k]), l = Math.hypot(...v) || 1, k = 0.09 / l;
    out.push({ c: a.map((x, i) => x - v[i] * k), e: b.map((x, i) => x + v[i] * k), r });
    near = near.concat(some(list, 200).map(at));
  }
  return out;
}

/** Small things that hover beside their elephant, such as a coin over a fold in the rug, get a short thin bridge instead of being swept away. Works in the grid itself, so it costs next to nothing. */
function hold(field, mesh, share = 0.004, far = 0.16) {
  const { position: p, index } = mesh, n = p.length / 3, up = new Uint32Array(n).map((_, i) => i), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let t = 0; t < index.length; t += 3) { const a = root(index[t]); up[root(index[t + 1])] = a; up[root(index[t + 2])] = root(a); }
  const volume = new Map(); for (let t = 0; t < index.length; t += 3) { const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3], r = root(index[t]); volume.set(r, (volume.get(r) ?? 0) + (p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c])) / 6); }
  const most = Math.max(...volume.values(), 0), small = new Map([...volume].filter(([, v]) => v > 1.2e-5 && v <= most * share).sort((a, b) => b[1] - a[1]).slice(0, 40).map(([r, v]) => [r, { v, l: [] }])); if (!small.size) return mesh;
  const rest = []; for (let i = 0; i < n; i++) { const r = root(i), s = small.get(r); if (s) s.l.push(i); else if (volume.get(r) > most * share) rest.push(i); }
  const step = Math.max(1, Math.ceil(rest.length / 60000)), { grid, n: m, lo, cell } = field; let done = false;
  for (const { v, l } of small.values()) {
    const mid = [0, 1, 2].map((k) => l.reduce((s, i) => s + p[3 * i + k], 0) / l.length); let best = far * far, a = -1, b = -1;
    for (let q = 0; q < l.length; q += Math.ceil(l.length / 60)) { const i = 3 * l[q]; for (let w = 0; w < rest.length; w += step) { const j = 3 * rest[w], x = p[i] - p[j], y = p[i + 1] - p[j + 1], z = p[i + 2] - p[j + 2], d = x * x + y * y + z * z; if (d < best) (best = d), (a = i), (b = j); } }
    if (a < 0) continue;
    const near = [0, 1, 2].map((k) => p[a + k]), to = [0, 1, 2].map((k) => p[b + k]), gap = Math.hypot(...to.map((x, k) => x - near[k])), dir = gap > 1e-4 ? to.map((x, k) => x - near[k]) : near.map((x, k) => x - mid[k]), len = Math.hypot(...dir) || 1, from = near.map((x, k) => x - (dir[k] / len) * 1.4 * cell), e = to.map((x, k) => x + (dir[k] / len) * 1.6 * cell), r = Math.max(0.95 * cell, Math.min(0.018, 0.34 * Math.cbrt(v))), s = e.map((x, k) => x - from[k]), ss = s.reduce((t, x) => t + x * x, 0) || 1;
    const i0 = lo.map((x, k) => Math.max(0, Math.floor((Math.min(from[k], e[k]) - 3 * cell - r - x) / cell))), i1 = lo.map((x, k) => Math.min(m[k] - 1, Math.ceil((Math.max(from[k], e[k]) + 3 * cell + r - x) / cell)));
    for (let k = i0[2]; k <= i1[2]; k++) for (let j = i0[1]; j <= i1[1]; j++) for (let i = i0[0]; i <= i1[0]; i++) { const x = lo[0] + i * cell, y = lo[1] + j * cell, z = lo[2] + k * cell, t = Math.max(0, Math.min(1, ((x - from[0]) * s[0] + (y - from[1]) * s[1] + (z - from[2]) * s[2]) / ss)), d = Math.max(Math.hypot(x - from[0] - s[0] * t, y - from[1] - s[1] * t, z - from[2] - s[2] * t) - r, -y), q = i + m[0] * (j + m[1] * k); if (d < grid[q]) grid[q] = Math.abs(d) < 1e-5 ? 1e-5 : d; }
    done = true;
  }
  return done ? wrap(field) : mesh;
}

/** Splits into connected bodies and drops crumbs and closed-in hollows. */
function tidy({ position, normal, index }, share = 0.004, hollow = false) {
  const n = position.length / 3, up = new Uint32Array(n).map((_, i) => i);
  const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let t = 0; t < index.length; t += 3) { const a = root(index[t]); up[root(index[t + 1])] = a; up[root(index[t + 2])] = root(a); }
  const volume = new Map();
  const at = (i) => [position[3 * i], position[3 * i + 1], position[3 * i + 2]];
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [at(index[t]), at(index[t + 1]), at(index[t + 2])], r = root(index[t]);
    volume.set(r, (volume.get(r) ?? 0) + (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6);
  }
  const most = Math.max(...volume.values(), 0), keep = new Set([...volume].filter(([, v]) => (hollow ? Math.abs(v) : v) > most * share).map(([r]) => r)), pieces = [...keep].filter((r) => volume.get(r) > 0).length;
  if (keep.size === volume.size) return { position, normal, index, pieces };
  const id = new Int32Array(n).fill(-1), pos = [], nor = [], out = [];
  for (const i of index) { if (!keep.has(root(i))) continue; if (id[i] < 0) (id[i] = pos.length / 3), pos.push(position[3 * i], position[3 * i + 1], position[3 * i + 2]), normal && nor.push(normal[3 * i], normal[3 * i + 1], normal[3 * i + 2]); out.push(id[i]); }
  return { position: new Float32Array(pos), normal: normal && new Float32Array(nor), index: new Uint32Array(out), pieces };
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

async function facets(mesh, count, stands) {
  await MeshoptSimplifier.ready;
  const want = count * 3;
  if (mesh.index.length <= want) return mesh;
  let spare = null;
  for (const [target, loose] of [[want], [want * 1.35], [want * 1.9], [want, true], [want * 2.6], [want * 1.9, true], [want * 4, true], [want * 7, true]]) {
    const [index] = MeshoptSimplifier.simplify(mesh.index, mesh.position, 3, Math.round(target / 3) * 3, 1);
    const id = new Map(), pos = [], out = new Uint32Array(index.length);
    index.forEach((i, t) => { let k = id.get(i); if (k === undefined) { k = pos.length / 3; id.set(i, k); pos.push(mesh.position[3 * i], mesh.position[3 * i + 1], mesh.position[3 * i + 2]); } out[t] = k; });
    for (let i = 1; i < pos.length; i += 3) if (pos[i] < 0.045) pos[i] = 0; // keep the feet flat
    if (!closed(out, loose)) continue;
    // Few corners can also mean too few feet: then try again with more of them.
    const made = { position: new Float32Array(pos), index: out, pieces: mesh.pieces };
    if (stands(made)) return made;
    spare ??= made;
  }
  return spare ?? mesh;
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

/** Real materials for the screen: every corner takes the colour of the solid it belongs to. */
function tints({ position, normal, index }, job) {
  const n = position.length / 3, out = new Float32Array(n * 4), { warp } = job, list = [];
  for (const g of job.groups) { const cuts = g.after.length ? g.after.map(pack) : null; for (const p of g.before) list.push({ q: pack(p), tone: p.tone, post: p.tone ? undefined : g.post, sharp: p.sharp, cuts }); const body = g.after.length ? g.before.map(pack) : null; for (const p of g.after) list.push({ q: pack(p), tone: p.tone, post: p.tone ? undefined : g.post, sharp: Boolean(p.tone), body }); }
  for (const p of job.after) list.push({ q: pack(p), tone: p.tone, sharp: p.soft ? false : true });
  // Only the solids near a corner are compared, box by box.
  const boxes = new Map(), size = 0.12;
  const at = (X, y, Z) => {
    const [x, , z] = warp ? warp.from([X, y, Z]) : [X, y, Z];
    const a = Math.floor(x / size), b = Math.floor(y / size), c = Math.floor(z / size), key = a + 512 + 1024 * (b + 512 + 1024 * (c + 512));
    let near = boxes.get(key);
    if (!near) { const m = [a, b, c].map((v) => (v + 0.5) * size); const all = list.map((o) => ({ o, d: Math.abs(far(o.q, ...m)) })); near = all.filter((o) => o.d < (o.o.post ? 0.7 : 0.19)).map((o) => o.o); /* nothing near: then whatever has a skin */ if (!near.length) near = all.filter((o) => o.o.post).map((o) => o.o); boxes.set(key, near); }
    let best = 9, own = null, next = 9, other = null;
    const what = (o) => o?.post?.kind ?? o?.tone ?? 'stone', paint = (o) => { if (!o?.post?.frame) return colour(what(o), y, 0, 0.1, x, y, z); const q = o.post.back ? o.post.back(x, y, z) : [x, y, z]; o.post.whole ? place(o.post.frame, ...q) : place(o.post.frame, x, y, z); return colour(what(o), S, T, fatness(o.post), ...q); };
    for (const o of near) {
      const d = o.q.op ? (Math.abs(far(o.q, x, y, z)) < 0.0045 + 0.4 * o.q.k && (!o.body || o.body.some((q) => far(q, x, y, z) < 0.006)) ? 0 : 9) : o.post ? Math.abs(far(o.q, x, y, z)) * 0.55 : Math.abs(far(o.q, x, y, z));
      if (d < best && o.cuts && o.cuts.some((q) => far(q, x, y, z) < -0.015)) continue; // that piece is cut away here
      if (d < best) { if (what(o) !== what(own)) (next = best), (other = own); best = d; own = o; } else if (d < next && what(o) !== what(own)) (next = d), (other = o);
    }
    // Living skins run into each other where two kinds meet.
    if (job.blend && other && next - best < job.blend && !own.sharp && !other.sharp) { const a = paint(own), b = paint(other), t = 0.5 * (1 - (next - best) / job.blend); return [0, 1, 2, 3].map((c) => a[c] + (b[c] - a[c]) * t * t * (3 - 2 * t) * 1.0); }
    return own?.post?.frame ? paint(own) : colour(what(own), y, 0, 0.1, x, y, z);
  };
  for (let i = 0; i < n; i++) out.set(at(position[3 * i], position[3 * i + 1], position[3 * i + 2]), 4 * i);
  // Where two colours meet, a corner takes the average of its surroundings: that turns little stairs into a clean line.
  if (!index || !normal) return out;
  const edge = new Uint8Array(n), first = [0, 1, 2].map((a) => position[3 * index[0] + a] - position[3 * index[1] + a]), step = Math.max(0.004, Math.hypot(...first));
  for (let t = 0; t < index.length; t += 3) { const [a, b, c] = [index[t], index[t + 1], index[t + 2]]; for (const [u, v] of [[a, b], [b, c], [c, a]]) if (Math.abs(out[4 * u] - out[4 * v]) + Math.abs(out[4 * u + 1] - out[4 * v + 1]) + Math.abs(out[4 * u + 2] - out[4 * v + 2]) > 0.07 || (out[4 * u + 3] >= 2) !== (out[4 * v + 3] >= 2)) edge[u] = edge[v] = 1; }
  const soft4 = out.slice(), r = Math.min(step, 0.02) * 0.62;
  for (let i = 0; i < n; i++) {
    if (!edge[i]) continue;
    const q = 3 * i, a = normal[q], b = normal[q + 1], c = normal[q + 2], s = Math.abs(b) < 0.9 ? Math.hypot(a, c) || 1 : Math.hypot(b, c) || 1, u = Math.abs(b) < 0.9 ? [c / s, 0, -a / s] : [0, c / s, -b / s], v = [b * u[2] - c * u[1], c * u[0] - a * u[2], a * u[1] - b * u[0]], sum = [2 * out[4 * i], 2 * out[4 * i + 1], 2 * out[4 * i + 2], 2 * out[4 * i + 3]];
    if (out[4 * i + 3] >= 2) continue; // lights stay lights
    let w = 2;
    for (let k = 0; k < 6; k++) { const g = (k / 6) * TAU, x = Math.cos(g) * r, y = Math.sin(g) * r, m = at(position[q] + u[0] * x + v[0] * y, position[q + 1] + u[1] * x + v[1] * y, position[q + 2] + u[2] * x + v[2] * y); if (m[3] >= 2) continue; for (let j = 0; j < 4; j++) sum[j] += m[j]; w++; }
    for (let j = 0; j < 4; j++) soft4[4 * i + j] = sum[j] / w;
  }
  return soft4;
}

/** How much light reaches each corner: darker between the legs and where parts meet. */
function corners({ position, normal, index }, job) {
  const n = position.length / 3, out = new Float32Array(n).fill(1);
  // Worked out on a rough raster and shared by all corners in the same small box.
  const lo = [job.lo[0] - 0.2, -0.05, job.lo[2] - 0.2], cell = 0.06, size = [0, 1, 2].map((a) => Math.ceil((job.hi[a] + 0.3 - lo[a]) / cell) + 1);
  const rough = new Float32Array(size[0] * size[1] * size[2]).fill(NaN), all = [...job.groups.flatMap((g) => [...g.before, ...g.after]), ...job.after], every = (all.length > 160 ? [...job.parts, ...job.shapes] : all).map(pack), solids = every.filter((p) => p.op === 0), cuts = every.filter((p) => p.op === 1), { warp } = job;
  const value = (i, j, k) => {
    const q = i + size[0] * (j + size[1] * k);
    if (Number.isNaN(rough[q])) {
      const x = lo[0] + i * cell, y = lo[1] + j * cell, z = lo[2] + k * cell;
      let d = 1;
      const w = warp ? warp.from([x, y, z]) : null, at = (p) => (w && !p.u ? far(p, w[0], w[1], w[2]) : far(p, x, y, z));
      for (const p of solids) { const s = at(p); if (s < d) d = s; }
      for (const p of cuts) d = Math.max(d, -at(p));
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

/** Turns any function of space into a mesh. */
function shaped(value, lo, hi, cell) {
  lo = [lo[0], Math.max(lo[1], -1.5 * cell), lo[2]];
  const n = lo.map((v, a) => Math.ceil((hi[a] - v) / cell) + 1), [nx, ny, nz] = n, grid = new Float32Array(nx * ny * nz);
  for (let k = 0, q = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++, q++) { const v = value(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell); grid[q] = Math.abs(v) < 1e-5 ? 1e-5 : v; }
  return { grid, n, lo, cell };
}
/** Which parts run into each other, or lie against each other with less air than asked for? The outer one of each pair. */
function clashes(bodies, lo, hi, c, gap) {
  const n = lo.map((v, a) => Math.ceil((hi[a] - Math.max(a === 1 ? 0.004 : -9, v)) / c) + 1), y0 = Math.max(0.004, lo[1]), own = new Int16Array(n[0] * n[1] * n[2]).fill(-1), hit = new Map(), note = (a, b) => hit.set(Math.max(a, b), (hit.get(Math.max(a, b)) ?? 0) + 1), by = new Map(bodies.map((b) => [b.id, b]));
  for (let k = 0, q = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++, q++) {
    const x = lo[0] + i * c, y = y0 + j * c, z = lo[2] + k * c; for (const b of bodies) if (b.value(x, y, z) < -0.003) { if (own[q] < 0) own[q] = b.id; else { note(own[q], b.id); break; } }
    if (own[q] < 0) continue;
    // One part follows another: how much air is between them?
    for (const [d, s] of [[i, 1], [j, n[0]], [k, n[0] * n[1]]]) { if (!d) continue; const o = own[q - s]; if (o < 0 || o === own[q]) continue; const e = [s === 1 ? c : 0, s === n[0] ? c : 0, s > n[0] ? c : 0], A = by.get(own[q]), B = by.get(o); let air = 0; for (let t = 1; t < 16; t++) { const p = [x - (e[0] * t) / 16, y - (e[1] * t) / 16, z - (e[2] * t) / 16]; if (A.value(...p) >= 0 && B.value(...p) >= 0) air++; } if ((air * c) / 16 < gap * 0.45) note(own[q], o); }
  }
  return [...hit].filter(([, v]) => v > 0).map(([k]) => k);
}
/** Parts that must stay apart, each measured on its own, so that even a hair of air between them is exact. */
function several(bodies, lo, hi, c) {
  lo = [lo[0], Math.max(lo[1], -1.5 * c), lo[2]]; const n = lo.map((v, a) => Math.ceil((hi[a] - v) / c) + 1), step = 4, reach = 0.06, at = (a, i) => lo[a] + i * c;
  // Where is each part? A coarse look first
  const seen = bodies.map((b) => ({ b, lo: [1e9, 1e9, 1e9], hi: [-1, -1, -1] })); for (let k = 0; k < n[2]; k += step) for (let j = 0; j < n[1]; j += step) for (let i = 0; i < n[0]; i += step) for (const o of seen) if (o.b.value(at(0, i), Math.max(0.002, at(1, j)), at(2, k)) < 0.035) [i, j, k].forEach((v, a) => { o.lo[a] = Math.min(o.lo[a], v); o.hi[a] = Math.max(o.hi[a], v); });
  const own = seen.filter((o) => o.hi[0] >= 0); for (const o of own) { o.lo = o.lo.map((v) => Math.max(0, v - step - 1)); o.hi = o.hi.map((v, a) => Math.min(n[a] - 1, v + step + 1)); o.n = o.lo.map((v, a) => o.hi[a] - v + 1); o.grid = new Float32Array(o.n[0] * o.n[1] * o.n[2]).fill(reach); }
  // Then one walk through the room for all of them together
  const grid = new Float32Array(n[0] * n[1] * n[2]); for (let k = 0, q = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) { const row = own.filter((o) => j >= o.lo[1] && j <= o.hi[1] && k >= o.lo[2] && k <= o.hi[2]); for (let i = 0; i < n[0]; i++, q++) { let least = reach; const y = at(1, j); for (const o of row) { if (i < o.lo[0] || i > o.hi[0]) continue; let v = Math.max(o.b.value(at(0, i), y, at(2, k)), -y); if (Math.abs(v) < 1e-5) v = 1e-5; o.grid[i - o.lo[0] + o.n[0] * (j - o.lo[1] + o.n[1] * (k - o.lo[2]))] = v; if (v < least) least = v; } grid[q] = least; } }
  const pos = [], nor = [], idx = [], ranges = []; let pieces = 0;
  for (const o of own) { const m = tidy(wrap({ grid: o.grid, n: o.n, lo: o.lo.map((v, a) => at(a, v)), cell: c }), 0.5), base = pos.length / 3; ranges.push([o.b.id, base, m.position.length / 3]); for (const v of m.position) pos.push(v); for (const v of m.normal ?? []) nor.push(v); for (const i of m.index) idx.push(i + base); pieces += m.pieces; }
  return { field: { grid, n, lo, cell: c }, mesh: { position: new Float32Array(pos), ...(nor.length === pos.length ? { normal: new Float32Array(nor) } : {}), index: new Uint32Array(idx), pieces, ranges } };
}
/** Shade for solids that are only known as values on a grid. */
function gloom({ position, normal }, value) {
  const n = position.length / 3, out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const q = 3 * i;
    let dark = 0;
    for (const [t, w] of [[0.05, 0.5], [0.13, 0.32], [0.28, 0.24]]) dark += w * Math.min(1, Math.max(0, 1 - Math.max(0, value(position[q] + normal[q] * t, position[q + 1] + normal[q + 1] * t, position[q + 2] + normal[q + 2] * t)) / t));
    out[i] = Math.max(0.14, 1 - dark);
  }
  return out;
}
/** Lines that took long to grow: the close-up uses the same ones. */
const garden = new Map(); function grown(key, make) { if (!garden.has(key)) { if (garden.size > 3) garden.delete(garden.keys().next().value); garden.set(key, make()); } return garden.get(key); }
const drawer = new Map(); // outlines that were worked out before
async function kept(key, make) { if (!drawer.has(key)) { if (drawer.size > 26) drawer.delete(drawer.keys().next().value); drawer.set(key, await make()); } return drawer.get(key); }

/** An elephant as a map of distances. Styles that are made of cubes or planes are measured as clay. */
async function volume(doc, cell) {
  return kept(JSON.stringify(['map', { ...doc, idea: 0, stuff: 0, paper: 0, colour: 0, finish: 0, name: 0 }, cell]), async () => {
    const d = { ...doc, idea: null, stuff: null, natural: false, base: false, ...(doc.style === 'blocks' ? { style: 'clay' } : {}) }, m = await build(d, { cell, parts: false, shade: false, keep: true });
    return { map: redistance(m.field), ...m.stats, skeleton: m.job.skeleton, warp: m.job.warp, job: m.job };
  });
}
/** The small elephants that styles are made of: sturdy, so that they can still be printed. */
async function little(pose) {
  const name = `little ${pose}`;
  if (TWINS.has(name)) return;
  const d = strike({ ...fresh(), look: { ...fresh().look, detail: 0 } }, pose), p = d.pose;
  Object.assign(p.body, { l: 0.72, h: 0.56, w: 0.52 }); p.legs.r = 0.2; p.ears.s = 1.12; p.ears.fat = 2.6; p.head.s = 1.08; p.tusks.r = 0.085; p.tail.r = 0.085; p.trunk.r = p.trunk.r.map((r, i) => r * (1.15 + 0.16 * i));
  d.more.eyes = { kind: 'big', s: 1.25, x: 0, y: 0 };
  const m = await build(d, { cell: 0.036, parts: false, shade: false, keep: true }), map = redistance(m.field);
  map.reach = Math.max(...m.stats.hi.map(Math.abs), ...m.stats.lo.map(Math.abs)) * 1.45;
  TWINS.set(name, map);
}
const LITTLE = ['walking', 'trumpeting', 'proud', 'standing', 'listening', 'sitting'];

/** The smaller elephant that was eaten, which has itself eaten a smaller one. */
async function meal() {
  if (TWINS.has('little eaten')) return;
  await little('standing');
  const d = strike({ ...fresh(), idea: { kind: 'eaten', thing: 'last', belly: 'window', s: 1 }, look: { ...fresh().look, detail: 0 } }, 'standing');
  d.pose.ears.fat = 2; d.pose.trunk.r = d.pose.trunk.r.map((r, i) => r * (1 + 0.08 * i)); d.pose.tusks.r = 0.07; d.pose.tail.r = 0.07; d.more.eyes = { kind: 'big', s: 1, x: 0, y: 0 };
  const m = await remade(d, { cell: 0.022, shade: false, keep: true }), map = redistance(m.field);
  map.reach = 4;
  TWINS.set('little eaten', map);
}
const LAST = [{ t: TWIN, twin: 'little standing', c: [-0.04, 0, 0], R: [1, 0, 0, 0, 1, 0, 0, 0, 1], a: 0.4, b: 0.4, d: 0.4, k: 0.004, part: 0, op: 0, tone: 'pink' }];

/** Ideas that make something else of a finished elephant. */
async function remade(doc, { cell = 0.03, mm = 0, shade = true, keep = false, base, size: tall = 100 }) {
  if (WORKS.includes(doc.idea.kind)) return finished(doc, await working(doc, cell > 0.026 ? 0.036 : 0.019, tall, base), { cell, mm, shade, keep });
  if (doc.idea.kind === 'child') return finished(doc, await family(doc, cell > 0.026 ? 0.036 : 0.019, base), { cell, mm, shade, keep });
  if (doc.idea.kind === 'eaten' && (doc.idea.thing ?? 'elephant') === 'elephant') await meal();
  // Thin things would be gone after a few hundred years, so old stone starts out a little stouter.
  const old = doc.idea.kind === 'aged' ? structuredClone(doc) : doc, y = doc.idea.years ?? 0;
  if (old !== doc) (old.pose.ears.fat = 1.5 + 1.6 * y), (old.pose.tusks.r *= 1 + 0.5 * y), (old.pose.tail.r *= 1 + 0.6 * y);
  const rough = cell > 0.03, { map, lo, hi, skeleton: s, warp, job: source } = await volume(old, rough ? 0.036 : Math.max(0.0125, Math.min(0.02, cell)));
  const at = (q, part) => { const w = put(s, part, q); return warp ? warp.to(w) : w; };
  const made = await kept(JSON.stringify(['made', { ...doc, stuff: 0, paper: 0, colour: 0, finish: 0, name: 0 }, rough, cell]), () => {
    const shape = { core: s.core, trunk: s.trunk, head: s.head, tusks: s.tusks, at, back: (w) => { const v = warp ? warp.from(w) : w; return s.posed ? s.joint.take(v) : v; } }, { kind } = doc.idea;
    if (kind === 'missing') return missing(map, { lo, hi }, doc.idea);
    if (kind === 'sung') return sung(map, { lo, hi }, doc.idea, shape);
    if (kind === 'aged') return aged(map, { lo, hi }, doc.idea, doc.look.seed, shape);
    // What was eaten stands on the floor of the belly, as large as there is room for.
    const { c, l, h, w } = s.core, k = (doc.idea.s ?? 1) * Math.min(l * 1.2, (h * 1.24) / 0.7, (w * 1.5) / 0.56), list = doc.idea.thing === 'last' ? LAST : (THINGS[doc.idea.thing] ?? THINGS.elephant).make(), to = (p) => [c[0] + p[0] * k, c[1] - h * 0.6 + p[1] * k, c[2] + p[2] * k];
    const things = list.map((p) => ({ ...p, c: to(p.c), ...(p.e ? { e: to(p.e) } : {}), a: p.a * k, b: p.b * k, ...(p.d !== undefined ? { d: p.d * k } : {}), ...(p.q !== undefined ? { q: p.q * k } : {}), k: (p.k ?? 0) * k, part: 0 }));
    return eaten(map, { lo, hi }, doc.idea, posed(things, { ...s, form: { ...s.form, body: { ...s.form.body, chest: 0, belly: 0 } } }), shape);
  });
  return finished(doc, made, { cell, mm, shade, keep, source });
}
/** Mother or father: one of the workshop, or one of the gallery. */
async function parent(p, cell, base) {
  if (p.gallery) return stood(await fromGallery(p.gallery, base), p.turn ?? 0);
  const doc = p.doc, plain = doc.idea && ['faces', 'child'].includes(doc.idea.kind) && !(doc.idea.kind === 'child' && depth(doc) < 4) ? { ...doc, idea: null } : doc;
  return kept(JSON.stringify(['parent', plain, cell]), async () => {
    const d = { ...plain, base: false, ...(plain.style === 'blocks' && !plain.idea ? { style: 'clay' } : {}) }, m = await solid(d, { cell, parts: partly(d), shade: false, keep: true, base }), f = m.field, map = redistance(f), { lo, hi } = m.stats, n = m.position.length / 3;
    const painted = made({ ...m }, d, cell), tint = painted.tint ?? new Float32Array(4 * n).fill(-1), own = [1, 3, 5].map((i) => { const v = parseInt(d.colour.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), few = Math.max(1, Math.floor(n / 24000)), at = [], col = [];
    for (let i = 0; i < n; i += few) { at.push(m.position[3 * i], m.position[3 * i + 1], m.position[3 * i + 2]); tint[4 * i + 3] < 0 ? col.push(...own, 0) : col.push(tint[4 * i], tint[4 * i + 1], tint[4 * i + 2], tint[4 * i + 3]); }
    return { map, tint: skinOf(at, col), lo, hi };
  }).then((v) => stood(v, p.turn ?? 0));
}
const WORKS = ['job', 'move', 'stack', 'craft'];
/** A finished elephant with everything one needs to know to build on: skin, colours, feet, trunk, belly. */
async function whole(doc, cell, base) {
  const d = { ...doc, base: false, idea: doc.idea?.of ?? null, ...(doc.style === 'blocks' && !doc.idea?.of ? { style: 'clay' } : {}) };
  return kept(JSON.stringify(['whole', d, cell]), async () => {
    const m = await solid(d, { cell, parts: partly(d), shade: false, keep: true, base }), s = m.job.skeleton, { warp } = m.job, map = redistance(m.field), { lo, hi } = m.stats, n = m.position.length / 3, value = (x, y, z) => look(map, x, y, z);
    const painted = made({ ...m }, d, cell).tint ?? new Float32Array(4 * n).fill(-1), own = [1, 3, 5].map((i) => { const v = parseInt(d.colour.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), few = Math.max(1, Math.floor(n / 24000)), dots = [], col = [];
    for (let i = 0; i < n; i += few) { dots.push(m.position[3 * i], m.position[3 * i + 1], m.position[3 * i + 2]); painted[4 * i + 3] < 0 ? col.push(...own, 0) : col.push(painted[4 * i], painted[4 * i + 1], painted[4 * i + 2], painted[4 * i + 3]); }
    const at = (q, part = 0) => { const w = put(s, part, q); return warp ? warp.to(w) : w; }, exact = (w) => { const v = warp ? warp.from(w) : w; return s.posed ? s.joint.take(v) : v; };
    // The way back from the pose is slow, so it is worked out on a coarse grid, and in between by the rule of three.
    const G = 0.06, L = lo.map((v) => v - 0.4), N = hi.map((v, i) => Math.ceil((v + 0.4 - L[i]) / G) + 2), held = new Float32Array(3 * N[0] * N[1] * N[2]).fill(NaN);
    const corner = (i, j, k) => { const o = 3 * (i + N[0] * (j + N[1] * k)); if (Number.isNaN(held[o])) held.set(exact([L[0] + i * G, L[1] + j * G, L[2] + k * G]), o); return o; };
    const back = !warp && !s.posed ? (w) => w : (w) => { const q = [0, 1, 2].map((a) => Math.min(N[a] - 1.001, Math.max(0, (w[a] - L[a]) / G))), i = q[0] | 0, j = q[1] | 0, k = q[2] | 0, u = q[0] - i, v = q[1] - j, t = q[2] - k, out = [0, 0, 0]; for (const [a, b, c, g] of [[0, 0, 0, (1 - u) * (1 - v) * (1 - t)], [1, 0, 0, u * (1 - v) * (1 - t)], [0, 1, 0, (1 - u) * v * (1 - t)], [1, 1, 0, u * v * (1 - t)], [0, 0, 1, (1 - u) * (1 - v) * t], [1, 0, 1, u * (1 - v) * t], [0, 1, 1, (1 - u) * v * t], [1, 1, 1, u * v * t]]) { const o = corner(i + a, j + b, k + c); out[0] += g * held[o]; out[1] += g * held[o + 1]; out[2] += g * held[o + 2]; } return out; };
    // Feet are the places where it touches the floor, whatever it is made of.
    const step = 0.03, nx = Math.ceil((hi[0] - lo[0]) / step), nz = Math.ceil((hi[2] - lo[2]) / step), on = new Uint8Array(nx * nz), feet = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) on[i + nx * j] = value(lo[0] + (i + 0.5) * step, 0.035, lo[2] + (j + 0.5) * step) < 0 ? 1 : 0;
    for (let o = 0; o < on.length; o++) if (on[o] === 1) { const todo = [o]; on[o] = 2; let a = 0, b = 0, k = 0; while (todo.length) { const q = todo.pop(), i = q % nx, j = (q - i) / nx; a += i; b += j; k++; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const I = i + u, J = j + v, t = I + nx * J; if (I >= 0 && J >= 0 && I < nx && J < nz && on[t] === 1) (on[t] = 2), todo.push(t); } } feet.push([lo[0] + (a / k + 0.5) * step, 0.03, lo[2] + (b / k + 0.5) * step, k]); }
    feet.sort((a, b) => b[3] - a[3]);
    const grad = (x, y, z, e = 0.02) => [value(x + e, y, z) - value(x - e, y, z), value(x, y + e, z) - value(x, y - e, z), value(x, y, z + e) - value(x, y, z - e)];
    return { value, grad, tint: skinOf(dots, col), lo, hi, mid: [(lo[0] + hi[0]) / 2, 0, (lo[2] + hi[2]) / 2], core: s.core, at, back, head: at(s.head.c, 1), trunk: { p: s.trunk.p.map((q) => at(q, 2)) }, feet: feet.slice(0, 4).map((f) => f.slice(0, 3)) };
  });
}
async function working(doc, cell, tall, base) {
  if (doc.idea.kind === 'move' && doc.idea.way === 'beest') return beest(doc.idea);
  if (doc.idea.kind === 'craft') {
    // The limbs are those of the lifelike elephant in the same pose, or those of the other animal.
    const of = doc.idea.of ?? null, P = await whole({ ...doc, wear: null, style: 'natural', natural: true, look: { ...doc.look, detail: 0 } }, cell, base), bones = await kept(JSON.stringify(['limbs', { ...doc, colour: 0, paper: 0, name: 0, idea: of }]), () => planned({ ...doc, style: 'natural', base: false, stuff: null, idea: of }));
    const where = finderOf(bones), eyes = where.eyes.slice(0, 12).map((e) => { let c = e.c; for (let i = 0; i < 6; i++) { const n = P.grad(...c, 0.03), l = Math.hypot(...n) || 1, d = P.value(...c); c = c.map((v, k) => v - (n[k] / l) * d); } const n = P.grad(...c, 0.03), l = Math.hypot(...n) || 1, u = n.map((v) => v / l); return { c: c.map((v, k) => v + u[k] * 0.012), n: u, r: Math.min(0.045, Math.max(0.026, e.r * 0.95)) }; });
    const bead = (x, y, z) => { let m = 9; for (const e of eyes) m = Math.min(m, Math.hypot(x - e.c[0], y - e.c[1], z - e.c[2]) - e.r * 0.85); return m; };
    // For the anatomical model: the same elephant once more, with ears so small that they do not hide the shoulder
    const bare = doc.idea.craft === 'anatomy' ? { ...(await whole({ ...doc, style: 'natural', natural: true, look: { ...doc.look, detail: 0 }, pose: { ...doc.pose, ears: { ...doc.pose.ears, s: 0.25 } } }, cell, base)), heads: bones.skeleton.heads } : null;
    // The head by itself: in front, above and to its right side, counted in sizes of the head
    const hs = bones.skeleton, hn = hs.head, hz = cross3(hn.fwd, [0, 1, 0]), face = { into: (x, y, z) => { const p = hs.posed ? hn.joint.take([x, y, z]) : [x, y, z], v = p.map((q, i) => q - hn.c[i]); return [v[0] * hn.fwd[0] + v[1] * hn.fwd[1] + v[2] * hn.fwd[2], v[1], v[0] * hz[0] + v[1] * hz[1] + v[2] * hz[2]].map((q) => q / hn.s); }, out: (q) => { const p = hn.c.map((v, i) => v + hn.s * (q[0] * hn.fwd[i] + (i === 1 ? q[1] : 0) + q[2] * hz[i])); return hs.posed ? hn.joint.put(p) : p; } };
    return Object.assign(craft({ ...P, bare, eyes, bead, face, shell: (c) => tidy(wrap(shaped((x, y, z) => Math.max(P.value(x, y, z), -y), P.lo.map((v) => v - 3 * c), P.hi.map((v) => v + 3 * c), c)), 0.004), sheets: where.list.filter((l) => l.sheet) }, where, { ...doc.idea, draft: cell > 0.026 && !doc.idea.film, mm: tall, memo: (k, f) => grown(JSON.stringify([k, { ...doc, colour: 0, paper: 0, name: 0, idea: of }]), f) }, cell > 0.026 && !doc.idea.film), { bones, skin: P.value, where });
  }
  const { idea } = doc, wide = idea.way === 'marbles' ? structuredClone(doc) : doc, as = (id, d = doc) => strike(structuredClone(d), id), P = await whole((wide !== doc && (wide.pose.trunk.r = wide.pose.trunk.r.map((v) => Math.max(v, 0.15))), wide), cell, base), up = P.trunk.p.at(-1)[1] > P.trunk.p[0][1] + 0.15;
  if (idea.kind === 'job') {
    if (idea.job === 'chess') { const set = []; for (const [, pose] of RANKS) set.push(await whole(as(pose), Math.max(cell, 0.026), base)); return job(P, idea, 0, set); }
    return job(P, idea, P.hi[1] / tall);
  }
  if (idea.kind === 'move') { const Q = idea.way === 'marbles' && !up ? await whole(as('trumpeting', wide), cell, base) : ['wheels', 'rocker'].includes(idea.way) && P.feet.length < 3 ? await whole(as('standing'), cell, base) : P; return move(Q, idea, Q.hi[1] / tall); }
  if (idea.form === 'bloom') { const maps = []; for (let i = 0; i < 12; i++) maps.push(await whole(stride(doc, i / 12, idea.set?.bloom?.swing), Math.max(cell * 1.4, 0.022), base)); return bloom(maps, idea); }
  const bearer = await whole(as('standing'), cell, base);
  return stack(bearer, idea, { top: P, turtle: idea.form === 'world' ? await whole(strike({ ...fresh(), idea: { kind: 'cross', of: { kind: 'cross', animal: 'tortoise', d: 0.5 } } }, 'standing'), cell, base) : null });
}
const depth = (d) => (d?.idea?.kind === 'child' ? 1 + Math.max(depth(d.idea.a?.doc), depth(d.idea.b?.doc)) : 0);
async function family(doc, cell, base) { return child(await parent(doc.idea.a, cell, base), await parent(doc.idea.b, cell, base), doc.idea); }

/** From a function of space to a finished, checked elephant. */
function finished(doc, made, { cell, mm, shade, keep, source }) {
  const c = Math.max(cell, doc.idea.kind === 'move' ? 0.0072 : ['fur', 'cat'].includes(doc.idea.craft) ? 0.0128 : 0.0095) * Math.max(1, (made.hi[0] - made.lo[0]) / 4.2);
  // A joint that would be stuck is worse than none: leave it out
  if (made.bodies && made.again) for (let i = 0; i < 9; i++) { const stuck = clashes(made.bodies, made.lo, made.hi, 0.021, made.puppet[0]?.gap ?? 0.006); if (!stuck.length) break; made = made.again([Math.max(...stuck)]); }
  // Clothes over a craft: they span its gaps and follow whatever stands out
  let dress = null, near = null; if (dressed(doc) && made.skin && !made.bodies) { const plain = made.value, under = made.skin; near = (x, y, z) => Math.min(under(x, y, z), plain(x, y, z)); dress = attire(doc, near, made.where, made.bones.skeleton); if (dress) { const bare = made.value, space = room(doc, made.bones.skeleton); made = { ...made, lo: made.lo.map((v, i) => (i === 1 ? v : Math.min(v - 0.1, ...space.map(([q, r]) => q[i] - r)))), hi: made.hi.map((v, i) => Math.max(v + 0.1, ...space.map(([q, r]) => q[i] + r))), value: (x, y, z) => { const v = bare(x, y, z), at = Math.min(v, made.skin(x, y, z)); return at > dress.pad ? v : Math.max(Math.min(v, dress.over(x, y, z, at)), -y); } }; } }
  const loose = made.bodies && several(made.bodies, made.lo.map((v) => v - 2.5 * c), made.hi.map((v) => v + 3 * c), c);
  let value = made.value, field = loose ? loose.field : shaped(value, made.lo.map((v) => v - 2.5 * c), made.hi.map((v) => v + 3 * c), c), closedIn = doc.idea.kind === 'eaten' && doc.idea.belly === 'glass', mesh = loose ? loose.mesh : tidy(wrap(field), 0.0008, closedIn);
  // Crumbs are left out of a child, each time its surface is made
  const clean = (m) => (doc.idea.kind === 'child' ? tidy(m, 0.03) : m); mesh = clean(mesh);
  if (!mesh.index.length) return { ...mesh, normal: mesh.position, flat: false, stats: null };
  let seen = inspect(mesh, field, mm), laid = false;
  // Things that move or belong together in loose pieces must stay loose.
  const settle = () => { if (made.loose || made.free) (seen.stats.parts = seen.stats.pieces), (seen.stats.loose = made.loose ?? 1), (seen.stats.pieces = 1), (seen.stats.margin = Math.max(0.05, seen.stats.margin)); if (made.ball) seen.stats.ball = made.ball; };
  settle();
  const join = () => {
    for (let round = 0; round < 3 && seen.stats.pieces > 1 && !closedIn; round++) {
      const rods = links(mesh, 0.03).map((q) => pack({ t: 1, c: q.c, e: q.e, a: q.r, b: q.r, k: 0.01, part: 0, op: 0 })), before = value;
      if (!rods.length) break;
      value = (x, y, z) => { let d = before(x, y, z); for (const q of rods) d = soft(d, far(q, x, y, z), 0.01); return Math.max(d, -y); };
      field = shaped(value, field.lo, field.lo.map((v, i) => v + (field.n[i] - 1) * c), c); mesh = clean(tidy(wrap(field), 0.004)); seen = inspect(mesh, field, mm);
    }
  };
  join();
  // Whatever could not be tied on is left out of a child: it must be one piece
  const whole = () => { if (doc.idea.kind === 'child' && seen.stats.pieces > 1) { mesh = tidy(mesh, 0.9999); if (mesh.index.length) seen = inspect(mesh, field, mm); } }; whole();
  if (seen.stats.margin < 0.015 && doc.base !== false && ['eaten', 'sung', 'child', 'job', 'move', 'stack', 'craft'].includes(doc.idea.kind)) {
    // A low plate under the feet and under the middle of its weight
    laid = true;
    const { com } = seen.stats, p = mesh.position; let [x0, x1, z] = [com[0] - 0.3, com[0] + 0.3, Math.abs(com[2]) + 0.26];
    for (let i = 0; i < p.length; i += 3) if (p[i + 1] < 0.03) (x0 = Math.min(x0, p[i] - 0.04)), (x1 = Math.max(x1, p[i] + 0.04)), (z = Math.max(z, Math.abs(p[i + 2]) + 0.04));
    const before = value, mid = (x0 + x1) / 2, wide = (x1 - x0) / 2;
    value = (X, Y, Z) => soft(before(X, Y, Z), Math.max(Math.abs(X - mid) - wide, Math.abs(Z) - z, Y - 0.06, -Y), 0.02);
    const lo = field.lo, hi = lo.map((v, i) => v + (field.n[i] - 1) * c);
    field = shaped(value, [Math.min(lo[0], x0 - 3 * c), lo[1], Math.min(lo[2], -z - 3 * c)], [Math.max(hi[0], x1 + 3 * c), hi[1], Math.max(hi[2], z + 3 * c)], c); mesh = clean(tidy(wrap(field), 0.0008, closedIn)); seen = inspect(mesh, field, mm); join(); whole(); seen.stats.plate = true;
  }
  const out = { position: mesh.position, index: mesh.index, normal: mesh.normal, flat: false, ...seen, part: new Float32Array(mesh.position.length / 3) };
  if (keep) out.field = field;
  if (made.bodies) { out.puppet = { joints: made.puppet, ranges: mesh.ranges }; if (keep === 'test') out.solids = made.bodies; out.stats.joints = made.puppet.length; }
  if (made.wheels) out.wheels = made.wheels; if (made.card) out.card = made.card;
  if (made.lamp) (out.lamp = made.lamp), (out.stats.open = (100 * made.lamp.open) / (made.lamp.tall || 100));
  if (shade) out.shade = gloom(out, value);
  if (partly(doc) && (source || made.bones) && doc.idea.kind !== 'missing') { const ask = finder(source ?? made.bones); for (let i = 0; i < out.part.length; i++) out.part[i] = ask([mesh.position[3 * i], mesh.position[3 * i + 1], mesh.position[3 * i + 2]]).part; }
  if (doc.natural !== false && made.tint) { const { position: p, normal: n } = out; out.tint = new Float32Array((p.length / 3) * 4); const w = 0.4 * c, fine = doc.idea.kind === 'craft', soft = ['fur', 'cat'].includes(doc.idea.craft), plated = laid; for (let i = 0; i < p.length / 3; i++) {
    const x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2], u = [n[3 * i], n[3 * i + 1], n[3 * i + 2]]; let c = fine && plated && y < 0.066 && made.value(x, y, z) > 0.012 ? [0.055, 0.036, 0.024, 1.5] : made.tint(x, y, z, u);
    if (c && fine && !soft) { // thin lines: a colour is what the small patch around this point looks like
      const a = Math.abs(u[1]) < 0.8 ? [u[2], 0, -u[0]] : [0, -u[2], u[1]], l = Math.hypot(...a) || 1, s = a.map((v) => (v / l) * w), t = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]], sum = c.slice();
      for (const [e, f] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const q = made.tint(x + e * s[0] + f * t[0], y + e * s[1] + f * t[1], z + e * s[2] + f * t[2], u); for (let k = 0; k < 4; k++) sum[k] += q[k]; }
      c = sum.map((v) => v / 5);
    }
    if (c && fine && c[3] > 1.6) { (out.glow ??= new Float32Array(p.length / 3))[i] = Math.max(0, c[3] - 2) || (c[3] - 1.6) * 0.5; c = [c[0], c[1], c[2], 1.5]; }
    if (c) { out.tint.set(c, 4 * i); if (doc.idea.kind === 'eaten') out.part[i] = 200; } else out.tint[4 * i + 3] = -1; } }
  if (dress) inked(out, dress, near, c);
  return out;
}

/** From the side an elephant, from the front something else. */
async function faces(doc, { cell = 0.03, mm = 0, shade = true }) {
  const { front = 'cat', carve = 1, bits, points } = doc.idea, rough = cell > 0.03;
  const side = await kept(JSON.stringify(['side', { ...doc, idea: 0, stuff: 0, paper: 0, colour: 0, finish: 0, name: 0 }, rough]), async () => {
    const m = await build({ ...doc, idea: null, natural: false, base: false, stuff: null }, { cell: rough ? 0.034 : 0.022, parts: false, shade: false }), { lo, hi } = m.stats;
    return { f: silhouette(m, 'z', [lo[0] - 0.06, -0.06], [hi[0] + 0.06, hi[1] + 0.06]), lo, hi };
  }), H = side.hi[1];
  const other = await kept(JSON.stringify(['front', front, H.toFixed(2), bits, points, rough]), async () => {
    if (FIGURES[front]?.make) {
      const list = FIGURES[front].make(), m = wrap(sample({ groups: [{ before: list.slice(0, 1), after: list.slice(1) }], after: [], bumps: 0 }, rough ? 0.034 : 0.018, [-1.1, -0.05, -1.1], [1.1, 2, 1.1]));
      let top = 0, wide = 0;
      for (let i = 0; i < m.position.length; i += 3) (top = Math.max(top, m.position[i + 1])), (wide = Math.max(wide, Math.abs(m.position[i + 2])));
      const k = H / top;
      for (let i = 0; i < m.position.length; i++) m.position[i] *= k;
      return { f: silhouette(m, 'x', [-wide * k - 0.06, -0.06], [wide * k + 0.06, H + 0.06]), wide: wide * k };
    }
    let w = 160, h = 160, mask;
    if (bits) (w = bits.w), (h = bits.h), (mask = Uint8Array.from(atob(bits.data), (c) => c.charCodeAt(0)).reduce((m, b, i) => { for (let k = 0; k < 8; k++) if (i * 8 + k < m.length) m[i * 8 + k] = (b >> k) & 1; return m; }, new Uint8Array(w * h)));
    else {
      const p = points ?? [[-1, -1], [1, -1], [0, 1]], x = p.map((q) => q[0]), y = p.map((q) => q[1]), x0 = Math.min(...x), y0 = Math.min(...y), k = (Math.max(...y) - y0) / h;
      w = Math.max(8, Math.ceil((Math.max(...x) - x0) / k)); mask = new Uint8Array(w * h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = x0 + (i + 0.5) * k, Y = y0 + (h - j - 0.5) * k; let odd = false; for (let a = 0, b = p.length - 1; a < p.length; b = a++) if (p[a][1] > Y !== p[b][1] > Y && X < ((p[b][0] - p[a][0]) * (Y - p[a][1])) / (p[b][1] - p[a][1]) + p[a][0]) odd = !odd; mask[i + w * j] = odd ? 1 : 0; }
    }
    return { f: cushion(mask, w, h, H), wide: (w * H) / h / 2 };
  });
  const value = twoFaced(side.f, other.f, carve), c = Math.max(cell, 0.0105);
  const make = (plate) => {
    const at = plate ? (x, y, z) => soft(value(x, y, z), Math.max(Math.abs(x - plate[0]) - plate[1], Math.abs(z) - plate[2], y - 0.06, -y), 0.02) : value;
    const field = shaped(at, [Math.min(side.lo[0], plate ? plate[0] - plate[1] : 9) - 3 * c, -c * 1.5, -Math.max(other.wide, plate ? plate[2] : 0) - 3 * c], [Math.max(side.hi[0], plate ? plate[0] + plate[1] : -9) + 3 * c, H + 3 * c, Math.max(other.wide, plate ? plate[2] : 0) + 3 * c], c), mesh = tidy(wrap(field), 0.002);
    return { mesh, field, at };
  };
  let { mesh, field, at } = make(null);
  if (!mesh.index.length) return { ...mesh, normal: mesh.position, flat: false, stats: null };
  let seen = inspect(mesh, field, mm);
  const tie = () => { // rods between what the outlines have separated
    if (seen.stats.pieces < 2) return;
    const rods = links(mesh, 0.045).map((q) => pack({ t: 1, c: q.c, e: q.e, a: q.r, b: q.r, k: 0.02, part: 0, op: 0 })), before = at;
    at = (x, y, z) => { let d = Math.max(before(x, y, z), -y); for (const q of rods) d = soft(d, far(q, x, y, z), 0.02); return Math.max(d, -y); };
    field = shaped(at, field.lo, field.lo.map((v, i) => v + (field.n[i] - 1) * c), c); mesh = tidy(wrap(field), 0.002); seen = inspect(mesh, field, mm);
  };
  tie();
  if (seen.stats.margin < 0.03 && doc.base !== false) { const { com, lo, hi } = seen.stats, plate = [(lo[0] + hi[0]) / 2 * 0.3 + com[0] * 0.7, Math.max(0.35, (hi[0] - lo[0]) * 0.3), Math.max(0.3, other.wide * 0.8)]; ({ mesh, field, at } = make(plate)); seen = inspect(mesh, field, mm); tie(); seen.stats.plate = true; }
  const out = { position: mesh.position, index: mesh.index, normal: mesh.normal, flat: false, ...seen, part: new Float32Array(mesh.position.length / 3) };
  if (shade) out.shade = gloom(out, at);
  return out;
}

const partly = (doc) => Object.keys(doc.stuff?.parts ?? {}).length > 0;
/** Gives the skin its material: relief that is really there, colours, and one group of triangles for each material. */
function made(out, doc, cell) {
  const { all = null, parts = {} } = doc.stuff ?? {}, ids = [null, ...new Set([all, ...Object.values(parts)].filter(Boolean))];
  if ((ids.length < 2 && !out.tint) || !out.position?.length) return out;
  const { position: P, normal: N, index: I, part, flat } = out, n = P.length / 3, of = new Uint8Array(n), rules = ids.map((id) => id && rule(id, doc.colour, doc.stuff.tune?.[id])), byPart = ALL.map((name) => ids.indexOf(parts[name] || all));
  for (let i = 0; i < n; i++) of[i] = part && part[i] < byPart.length ? byPart[part[i]] : part?.[i] >= 200 ? 0 : Math.max(0, ids.indexOf(all));
  // Where two materials meet, and on the floor, the skin stays where it was.
  const calm = new Float32Array(n).fill(1);
  if (ids.length > 2 || !all) for (let round = 0; round < 2; round++) { const was = calm.slice(); for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t], I[t + 1], I[t + 2]], edge = of[a] !== of[b] || of[b] !== of[c], low = round ? Math.min(was[a], was[b], was[c]) + 0.5 : edge ? 0 : 1; for (const v of [a, b, c]) calm[v] = Math.min(calm[v], low); } }
  const tint = new Float32Array(4 * n), glow = out.glow?.length === n ? out.glow.slice() : new Float32Array(n), e = Math.max(0.0035, cell * 0.45), v = [0, 0, 0];
  if (out.tint) tint.set(out.tint); else tint.fill(-1);
  for (let i = 0; i < n; i++) if (tint[4 * i + 3] >= 2) (glow[i] = tint[4 * i + 3] - 2), (tint[4 * i + 3] = 0);
  const moved = flat ? P : P.slice(), turned = flat ? N : N.slice();
  for (let i = 0; i < n; i++) {
    const f = rules[of[i]];
    if (!f) continue;
    const q = 3 * i, x = P[q], y = P[q + 1], z = P[q + 2], a = N[q], b = N[q + 1], c = N[q + 2];
    v[0] = a; v[1] = b; v[2] = c;
    const mid = f(x, y, z, v), h = mid[4];
    // Two directions along the skin tell how the relief leans there.
    let tx = -c, ty = 0, tz = a; if (Math.abs(b) > 0.9) (tx = 1), (ty = 0), (tz = 0);
    const d = tx * a + ty * b + tz * c; tx -= d * a; ty -= d * b; tz -= d * c; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
    const sx = b * tz - c * ty, sy = c * tx - a * tz, sz = a * ty - b * tx, A = f(x + tx * e, y + ty * e, z + tz * e, v), B = f(x + sx * e, y + sy * e, z + sz * e, v), C = f(x - tx * e, y - ty * e, z - tz * e, v), D = f(x - sx * e, y - sy * e, z - sz * e, v), h1 = (A[4] - h) / e, h2 = (B[4] - h) / e;
    // The colour is the average of five places close together, which keeps thin lines smooth.
    let shine = 0, lit = 0;
    for (const m of [mid, A, B, C, D]) { const w = m === mid ? 0.28 : 0.18; for (let j = 0; j < 3; j++) tint[4 * i + j] = (m === mid ? 0 : tint[4 * i + j]) + w * m[j]; m[3] >= 2 ? (lit += w * (m[3] - 2)) : (shine += w * m[3]); }
    tint[4 * i + 3] = shine; glow[i] = lit;
    if (flat) continue;
    const k = calm[i] * Math.min(1, Math.max(0, (y - 0.006) * 28));
    if (k <= 0) continue;
    const X = a - k * (h1 * tx + h2 * sx), Y = b - k * (h1 * ty + h2 * sy), Z = c - k * (h1 * tz + h2 * sz), L = Math.hypot(X, Y, Z) || 1;
    turned[q] = X / L; turned[q + 1] = Y / L; turned[q + 2] = Z / L;
    moved[q] = x + a * h * k; moved[q + 1] = Math.max(0, y + b * h * k); moved[q + 2] = z + c * h * k;
  }
  // Triangles in order of their material
  const sizes = new Uint32Array(ids.length), next = new Uint32Array(ids.length), index = new Uint32Array(I.length), own = (t) => (of[I[t]] === of[I[t + 1]] ? of[I[t]] : of[I[t + 2]]);
  for (let t = 0; t < I.length; t += 3) sizes[own(t)] += 3;
  for (let k = 1; k < ids.length; k++) next[k] = next[k - 1] + sizes[k - 1];
  const mats = ids.map((id, k) => ({ id, start: next[k], count: sizes[k], shine: doc.stuff?.tune?.[id]?.shine })).filter((m) => m.count);
  for (let t = 0; t < I.length; t += 3) { const k = own(t), at = next[k]; index[at] = I[t]; index[at + 1] = I[t + 1]; index[at + 2] = I[t + 2]; next[k] += 3; }
  return Object.assign(out, { position: moved, normal: turned, index, tint, glow, mats });
}

/** The main entry. `cell` is the fineness; `mm` asks for the print check at that height. */
/** The clothes of an elephant: how thick they lie at a place, and their colour there. */
/** Low poly and blocks would turn clothes into splinters and cubes. */
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dressed = (doc) => isDressed(doc) && !(['facet', 'blocks'].includes(doc.style) && doc.idea?.kind !== 'craft' && doc.idea?.kind !== 'cross');
function attire(doc, d, where, s) {
  const W = tailor(d, where, s), list = outfit(W, doc); if (!list.length) return null; const pad = Math.max(...list.map((g) => g.near)), names = Object.keys(PLACES);
  return { pad, names, over: (x, y, z, at) => { let v = 9; for (const g of list) if (at < g.near) v = Math.min(v, g.f(x, y, z, at)); return v; },
    /** Which piece lies outermost here, if any does. */
    ink: (x, y, z, at, near) => { let v = near, own = null; for (const g of list) if (at < g.near) { const e = g.f(x, y, z, at); if (e < v) (v = e), (own = g); } return own ? { tint: own.paint(x, y, z, at), part: 220 + names.indexOf(own.place) } : null; } };
}
/** Colours the corners that are cloth. Fine patterns are looked at in five places, so that their lines stay clean. */
function inked(out, dress, d, c) {
  const { position: p, normal: n } = out, N = p.length / 3; out.tint ??= new Float32Array(4 * N).fill(-1); out.part ??= new Float32Array(N); const w = 0.36 * c;
  for (let i = 0; i < N; i++) {
    const x = p[3 * i], y = p[3 * i + 1], z = p[3 * i + 2], at = d(x, y, z); if (at > dress.pad) continue; const own = dress.ink(x, y, z, at, Math.min(0.5 * c, Math.max(0.0022, Math.abs(at) * 0.9))); if (!own) continue;
    const u = [n[3 * i], n[3 * i + 1], n[3 * i + 2]], a = Math.abs(u[1]) < 0.8 ? [u[2], 0, -u[0]] : [0, -u[2], u[1]], l = Math.hypot(...a) || 1, s = a.map((v) => (v / l) * w), t = [u[1] * s[2] - u[2] * s[1], u[2] * s[0] - u[0] * s[2], u[0] * s[1] - u[1] * s[0]], sum = [...own.tint]; let k = 1;
    for (const [e, f] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const q = [x + e * s[0] + f * t[0], y + e * s[1] + f * t[1], z + e * s[2] + f * t[2]], b = dress.ink(...q, d(...q), c); if (b && b.part === own.part) { for (let j = 0; j < 4; j++) sum[j] += b.tint[j]; k++; } }
    out.tint.set(sum.map((v) => v / k), 4 * i); out.part[i] = own.part;
  }
}
/** The finished elephant, in its material. */
export async function build(doc, options = {}) { doc = { ...doc, light: undefined }; const out = await solid(doc, options); return options.keep ? out : made(out, doc, options.cell ?? 0.03); }
async function solid(doc, options = {}, help = {}) {
  const { cell = 0.03, mm = 0, shade = true } = options, parts = (options.parts ?? true) || partly(doc);
  if (doc.idea?.kind === 'faces') return faces(doc, options);
  if (['missing', 'aged', 'eaten', 'sung', 'child', ...WORKS].includes(doc.idea?.kind)) return remade(doc, options);
  if (doc.style === 'herd' || Object.values(doc.mix ?? {}).includes('herd')) for (const p of LITTLE) await little(p);
  const job = plan(doc, help);
  let mesh, field, worn = null;
  if (job.voxel) mesh = tidy(cubes(job, job.voxel), 0.05);
  else {
    // An elephant that bending has blown up is measured with a coarser step, as it is shown smaller.
    const c = (job.facets ? Math.max(cell, 0.028) : cell) * Math.max(1, job.hi[1] / 2.5, (job.hi[0] - job.lo[0]) / 5);
    const lo = [job.lo[0] - c * 2.5, -c * 1.5, job.lo[2] - c * 2.5], hi = [job.hi[0] + c * 3, job.hi[1] + c * 3, job.hi[2] + c * 3];
    if (dressed(doc)) for (const a of [0, 1, 2]) (hi[a] += 0.12), a !== 1 && (lo[a] -= 0.12);
    if (dressed(doc)) for (const [q, r] of room(doc, job.skeleton)) for (const a of [0, 1, 2]) (hi[a] = Math.max(hi[a], q[a] + r)), a !== 1 && (lo[a] = Math.min(lo[a], q[a] - r));
    field = sample(job, c, lo, hi);
    if (dressed(doc)) {
      // Cloth is laid over the elephant just as it was measured, so nothing of its skin is lost
      const map = redistance(field), d = (x, y, z) => look(map, x, y, z), s = job.skeleton, bones = job.natural || doc.style === 'natural' || doc.idea ? job : { ...figure(s), warp: job.warp };
      const dress = attire(doc, d, finderOf(bones), s); if (dress) { const { grid, n } = field; for (let k = 0, q = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++, q++) { const at = map.grid?.[q] ?? d(field.lo[0] + i * c, field.lo[1] + j * c, field.lo[2] + k * c); if (at > dress.pad) continue; const x = field.lo[0] + i * c, y = field.lo[1] + j * c, z = field.lo[2] + k * c, v = Math.max(dress.over(x, y, z, at), -y); if (v < grid[q]) grid[q] = Math.abs(v) < 1e-5 ? 1e-5 : v; } worn = { dress, d, c }; }
    }
    const raw = wrap(field); mesh = tidy(doc.idea?.kind === 'cross' && !doc.idea.bones ? hold(field, raw) : raw, help.bones ? 0.03 : 0.004);
    if (job.facets) mesh = await facets(mesh, job.facets, (m) => inspect(m).stats.margin > 0.015);
  }
  const flat = Boolean(job.facets || job.voxel);
  const out = { position: mesh.position, index: mesh.index, flat, normal: (!flat && mesh.normal) || normals(mesh.position, mesh.index) };
  if (!mesh.index.length) return { ...out, stats: null };
  Object.assign(out, inspect(mesh, field, mm));
  if (options.keep) (out.field = field), (out.job = job);
  out.stats.plate = job.plate;
  // Help that nobody has to ask for: join loose pieces, and give a plate to what would tip over.
  const beast = doc.idea?.kind === 'cross' && !doc.idea.bones; // a crossing has another shape than the elephant's bones: it gets short links only
  if (out.stats.pieces > 1 && !job.voxel && !help.bones && !beast) {
    const joined = await solid(doc, options, { ...help, bones: true });
    if (joined.stats?.pieces < out.stats.pieces) return joined;
  }
  if (out.stats.pieces > 1 && !help.links) {
    const joined = await solid(doc, options, { ...help, bones: !job.voxel && !beast, links: links(mesh, Math.max(0.045, (job.voxel ?? 0) * 0.62)) });
    if (joined.stats?.pieces < out.stats.pieces) return joined;
  }
  if (out.stats.margin < 0.015 && !help.com && (doc.base === true || (doc.base === 'auto' && !job.plate))) return solid(doc, options, { ...help, com: out.stats.com });
  if (shade && !flat) out.shade = corners(out, job);
  if (job.natural) out.tint = tints(out, job);
  const clothe = () => worn && inked(out, worn.dress, worn.d, worn.c);
  if (parts) {
    const ask = finder(job);
    // Which part of the elephant each corner belongs to, so that the page knows what you point at.
    out.part = new Float32Array(mesh.position.length / 3);
    for (let i = 0; i < out.part.length; i++) out.part[i] = ask([mesh.position[3 * i], mesh.position[3 * i + 1], mesh.position[3 * i + 2]]).part;
  }
  clothe();
  return out;
}

const KEEP = new Set(['body', 'back', 'wings', 'legs'].map((n) => ALL.indexOf(n)));
/** Who knows which part of an elephant a point belongs to: a question that can be asked, and its eyes. */
async function knower(doc, cell, base) {
  const { idea } = doc, job = !idea || idea.kind === 'cross' ? planned({ ...doc, base: false }) : idea.kind === 'craft' ? planned({ ...doc, style: 'natural', base: false, stuff: null, wear: null, idea: idea.of ?? null }) : null;
  if (job) { const ask = finder(job), h = job.skeleton.heads[0], s = h?.s ?? 0.5, go = (q) => { const v = job.skeleton.posed ? h.joint.put(q) : q; return job.warp ? job.warp.to(v) : v; }, c = h && go(h.c), n = h && go(h.c.map((v, i) => v + h.fwd[i] * 0.3 * s)); const X = ALL.indexOf('wings'), wings = [...job.groups.flatMap((g) => [...g.before, ...g.after]), ...job.after].filter((p) => p.part === X && !p.op).map(pack); return { heads: job.skeleton.heads.length, ahead: h && n.map((v, i) => v - c[i]), label: (x, y, z) => { const r = ask([x, y, z]); if (wings.length && KEEP.has(r.part)) { const q = job.warp ? job.warp.from([x, y, z]) : [x, y, z]; let d = 1e9; for (const p of wings) d = Math.min(d, far(p, ...q)); if (d < 0.03 && d < r.d + 0.02) return X; } return r.part; }, eyes: finderOf(job).eyes }; }
  if (idea.kind !== 'child') return null;
  // A child is known as far as one of its parents is
  const skin = RECIPES[idea.recipe]?.skin, side = { front: ['a', 'b'], back: ['b', 'a'], skinA: ['a', 'a'], skinB: ['b', 'b'] }[idea.recipe]; if (!side) return null; const known = {};
  for (const k of new Set(side)) if (idea[k].doc) { const own = await knower(idea[k].doc, cell, base), { back } = await parent(idea[k], cell, base); if (own) known[k] = { eyes: own.eyes, ahead: idea[k].turn ? null : own.ahead, back, label: (x, y, z) => own.label(...back(x, y, z)) }; }
  const [f, r] = side.map((k) => known[k]); if (!f && !r) return null; return { label: (x, y, z) => (skin || x > -0.25 ? f : r)?.label(x, y, z) ?? 0, eyes: [], ahead: f?.ahead };
}
/** What it takes to move the finished mesh of an elephant. */
export async function enliven(doc, mesh, { cell = 0.02, base } = {}) { const who = await knower({ ...doc, light: undefined }, cell, base).catch(() => null); return lively(mesh, who?.label ?? null, { eyes: who?.eyes ?? [], ahead: who?.ahead, heads: who?.heads, tint: mesh.tint, taut: doc.idea?.kind === 'cross' && !!CROSS[doc.idea.animal]?.taut }); }

/** The point of a triangle that is nearest to p. */
function onFace(p, a, b, c) {
  const s = (u, v) => [u[0] - v[0], u[1] - v[1], u[2] - v[2]], d = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2], at = (v, w) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * v + (c[i] - a[i]) * w), ab = s(b, a), ac = s(c, a), ap = s(p, a), d1 = d(ab, ap), d2 = d(ac, ap); if (d1 <= 0 && d2 <= 0) return at(0, 0);
  const bp = s(p, b), d3 = d(ab, bp), d4 = d(ac, bp); if (d3 >= 0 && d4 <= d3) return at(1, 0); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0);
  const cp = s(p, c), d5 = d(ab, cp), d6 = d(ac, cp); if (d6 >= 0 && d5 <= d6) return at(0, 1); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6));
  const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return at(1 - w, w); } const n = 1 / (va + vb + vc); return at(vb * n, vc * n);
}
/** The elephant in few flat faces, for folding from paper: a mesh to look at, and the pattern itself. */
export async function folded(doc, { count = 180, mm = 200, base, plain = false }) {
  doc = { ...doc, light: undefined };
  const m = await build({ ...doc, base: false, both: false }, { cell: 0.02, parts: false, shade: false, keep: true, base });
  // Everything grows a little: ears and tails must be wide enough to be folded.
  // Wire and splinters need more of it, until they run together.
  let few = null; const map = m.field && redistance(m.field);
  for (const more of map ? [0.03, 0.06, 0.1] : [0]) {
    const c = 0.034, rough = map ? tidy(wrap(shaped((x, y, z) => Math.max(look(map, x, y, z) - more, -y), m.stats.lo.map((v) => v - more - 0.09), m.stats.hi.map((v) => v + more + 0.09), c)), 0.02) : m;
    few = await facets(rough, count, (o) => inspect(o).stats.margin > 0.012); if (few.index.length / 3 < Math.max(700, count * 2.2)) break;
  }
  if (few.index.length / 3 > 1500) throw new Error('too fine for paper');
  const high = few.position.reduce((s, v, i) => (i % 3 === 1 ? Math.max(s, v) : s), 0), k = mm / high;
  const n = m.position.length / 3, own = [1, 3, 5].map((i) => { const v = parseInt(doc.colour.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), col = new Array(4 * n), step = Math.max(1, Math.floor(n / 130000)), dots = [], ink = []; for (let i = 0; i < n; i += step) { dots.push(m.position[3 * i], m.position[3 * i + 1], m.position[3 * i + 2]); m.tint && m.tint[4 * i + 3] >= 0 ? ink.push(m.tint[4 * i], m.tint[4 * i + 1], m.tint[4 * i + 2], 0.02) : ink.push(...own, 0.02); }
  const skin = plain ? null : skinOf(dots, ink), curve = (v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055))), eyes = [];
  // Eyes are drawn anew, round and with a light in them.
  if (!doc.idea || doc.idea.kind === 'cross' || doc.idea.kind === 'craft') for (const e of finderOf(planned({ ...doc, style: 'natural', base: false, stuff: null, idea: doc.idea?.kind === 'craft' ? doc.idea.of ?? null : doc.idea })).eyes.slice(0, 4)) { let near = 1e9, c = null; for (let i = 0; i < few.index.length; i += 3) { const q = onFace(e.c, ...[0, 1, 2].map((j) => few.position.slice(3 * few.index[i + j], 3 * few.index[i + j] + 3))), d = Math.hypot(q[0] - e.c[0], q[1] - e.c[1], q[2] - e.c[2]); if (d < near) (near = d), (c = q); } if (c) eyes.push({ c, r: Math.min(0.05, Math.max(0.034, e.r * 1.15)) }); }
  const paint = (p, N) => { const x = p[0] / k, y = p[1] / k, z = p[2] / k; for (const e of eyes) { const d = Math.hypot(x - e.c[0], y - e.c[1], z - e.c[2]); if (d < e.r) return Math.hypot(x - e.c[0], y - e.c[1] - e.r * 0.35, z - e.c[2]) < e.r * 0.24 ? [1, 1, 1] : [0.012, 0.01, 0.01]; if (d < e.r * 1.28) return [0.62, 0.56, 0.46]; } return (skin && skin(x, y, z, N)) ?? own; };
  const design = unfold({ position: few.position, index: few.index }, k), sheets = pages(design), skins = plain ? null : sheets.map((s) => print(design, s, (p, N) => { const c = paint(p, N); return [curve(c[0]), curve(c[1]), curve(c[2])]; }));
  // To look at: every face cut into small ones, so that they can carry the pattern of the skin
  const S = 7, P = [], N = [], T = [], I = []; design.F.forEach((f, t) => { const [a, b, c] = f.map((i) => few.position.slice(3 * i, 3 * i + 3)), g = P.length / 3, id = []; for (let i = 0; i <= S; i++) for (let j = 0; j <= S - i; j++) { const u = i / S, v = j / S, w = 1 - u - v, p = [0, 1, 2].map((x) => a[x] * w + b[x] * u + c[x] * v); id.push([i, j]); P.push(...p); N.push(...design.normal[t]); T.push(...(plain ? [0.86, 0.84, 0.8] : paint(p.map((x) => x * k), design.normal[t]).slice(0, 3)), 0.02); } const at = (i, j) => g + i * (S + 1) - (i * (i - 1)) / 2 + j; for (let i = 0; i < S; i++) for (let j = 0; j < S - i; j++) { I.push(at(i, j), at(i + 1, j), at(i, j + 1)); if (j < S - i - 1) I.push(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); } });
  const seen = inspect(few); return { position: new Float32Array(P), normal: new Float32Array(N), index: new Uint32Array(I), tint: new Float32Array(T), flat: true, stats: { ...seen.stats, faces: design.F.length, isles: design.isles.length, sheets: sheets.length, loose: design.loose.length }, design: { flat: design.flat, isles: design.isles.map(({ tris, tabs, folds, cuts, marks }) => ({ tris, tabs, folds, cuts, marks })) }, sheets: sheets.map((s) => s.map(({ o, turn, shift }) => ({ o: design.isles.indexOf(o), turn, shift }))), skins };
}
