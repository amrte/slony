// Two elephants and what becomes of them: shapes merge as maps of distances, colours come from the nearest skin.
import { look, redistance } from './volume.js';
import { noise } from './relief.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const linear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** Who gives what. Each says how much of the father there is at a place: x from the tail (-1) to the brow (1), y from the floor (0) to the top (1). */
export const RECIPES = {
  front: { name: 'Front mother, back father', at: (x) => ramp(0.22, -0.22, x) },
  back: { name: 'Front father, back mother', at: (x) => ramp(-0.22, 0.22, x) },
  skinA: { name: 'Shape of the mother, skin of the father', skin: true, t: 0.92 },
  skinB: { name: 'Shape of the father, skin of the mother', skin: true, t: 0.08 },
  top: { name: 'Top mother, bottom father', at: (x, y) => ramp(0.58, 0.36, y) },
  bottom: { name: 'Top father, bottom mother', at: (x, y) => ramp(0.36, 0.58, y) },
  sides: { name: 'One side of each', at: (x, y, z) => ramp(-0.16, 0.16, z) },
  even: { name: 'Melted into each other', at: () => null },
  patches: { name: 'In patches', at: (x, y, z, s) => ramp(-0.14, 0.14, noise(x * 2.1 + s * 7.3, y * 3.2 + s * 3.1, z * 2.3 + s)) },
};

/** The nearest colour out of many points of a skin. */
export function skinOf(points, colours, size = 0.075) {
  const box = new Map(), key = (a, b, c) => a + 512 + 1024 * (b + 512 + 1024 * (c + 512)), n = points.length / 3, sum = [0, 0, 0, 0];
  for (let i = 0; i < n; i++) { const k = key(Math.floor(points[3 * i] / size), Math.floor(points[3 * i + 1] / size), Math.floor(points[3 * i + 2] / size)); box.has(k) ? box.get(k).push(i) : box.set(k, [i]); for (let j = 0; j < 4; j++) sum[j] += colours[4 * i + j] / n; }
  return (x, y, z) => {
    const a = Math.floor(x / size), b = Math.floor(y / size), c = Math.floor(z / size);
    for (const reach of [1, 2]) {
      // A soft average of the three nearest dots keeps a coarse map from looking like a mosaic.
      const d = [1e9, 1e9, 1e9], at = [-1, -1, -1];
      for (let k = c - reach; k <= c + reach; k++) for (let j = b - reach; j <= b + reach; j++) for (let i = a - reach; i <= a + reach; i++) for (const q of box.get(key(i, j, k)) ?? []) {
        const e = (points[3 * q] - x) ** 2 + (points[3 * q + 1] - y) ** 2 + (points[3 * q + 2] - z) ** 2;
        if (e < d[2]) { const s = e < d[0] ? 0 : e < d[1] ? 1 : 2; for (let m = 2; m > s; m--) (d[m] = d[m - 1]), (at[m] = at[m - 1]); d[s] = e; at[s] = q; }
      }
      if (at[0] < 0) continue;
      let w = 0; const out = [0, 0, 0, 0];
      for (let m = 0; m < 3; m++) if (at[m] >= 0) { const g = 1 / (d[m] + 2e-5); w += g; for (let j = 0; j < 4; j++) out[j] += g * colours[4 * at[m] + j]; }
      return out.map((v) => v / w);
    }
    return sum;
  };
}

const shelf = new Map();
/** An elephant of the gallery: its shape and colours as a small file. */
export function fromGallery(slug, base) {
  if (!/^[a-z0-9-]+$/.test(slug)) throw new Error('No such elephant');
  if (!shelf.has(slug)) shelf.set(slug, (async () => {
    const answer = await fetch(new URL(`shapes/${slug}.shape`, base));
    if (!answer.ok) throw new Error('This elephant could not be loaded');
    return unpack(await new Response(answer.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  })().catch((e) => { shelf.delete(slug); throw e; }));
  return shelf.get(slug);
}
/** The file: how long the head is, the head, distances (12 steps to a cell), then points with colours. */
export function unpack(buffer) {
  const v = new DataView(buffer), l = v.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, l))), size = h.n[0] * h.n[1] * h.n[2], d = new Int8Array(buffer, 4 + l, size), grid = new Float32Array(size), m = Math.floor((buffer.byteLength - 4 - l - size) / 9), points = new Float32Array(3 * m), colours = new Float32Array(4 * m);
  for (let i = 0; i < size; i++) grid[i] = (d[i] / 12) * h.cell;
  // A scan may end in a stick of single dots, left over from its stand: that goes
  { const [nx, ny, nz] = h.n, row = (j) => { const at = []; for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) if (grid[i + nx * (j + ny * k)] < 0) at.push(i + nx * (j + ny * k)); return at; }; let j = ny - 1; const thin = []; while (j > 0) { const at = row(j); if (at.length > 3) break; thin.push(...at); j--; } if (thin.length > 2) for (const o of thin) grid[o] = 0.6 * h.cell; }
  for (let i = 0; i < m; i++) for (let j = 0; j < 3; j++) (points[3 * i + j] = v.getInt16(4 + l + size + 9 * i + 2 * j, true) / 8000), (colours[4 * i + j] = linear(v.getUint8(4 + l + size + 9 * i + 6 + j) / 255));
  return { map: redistance({ grid, n: h.n, lo: h.lo, cell: h.cell }), tint: skinOf(points, colours), lo: h.lo, hi: h.lo.map((q, i) => q + (h.n[i] - 1) * h.cell) };
}
/** Stands a parent in the middle and turns it, so that both look the same way. */
export function stood({ map, tint, lo, hi }, turn = 0, big = 1) {
  const c = Math.cos(turn), s = Math.sin(turn), mx = (lo[0] + hi[0]) / 2, mz = (lo[2] + hi[2]) / 2, hx = (hi[0] - lo[0]) / 2, hz = (hi[2] - lo[2]) / 2, X = (Math.abs(c) * hx + Math.abs(s) * hz) * big, Z = (Math.abs(s) * hx + Math.abs(c) * hz) * big;
  const to = (f, k) => (x, y, z) => f((x * c + z * s) / big + mx, y / big, (-x * s + z * c) / big + mz) * k;
  return { value: to((x, y, z) => look(map, x, y, z), big), tint: (x, y, z) => tint((x * c + z * s) / big + mx, y / big, (-x * s + z * c) / big + mz), X, Z, H: hi[1] * big, back: (x, y, z) => [(x * c + z * s) / big + mx, y / big, (-x * s + z * c) / big + mz] };
}
/** From here straight to the skin of a parent, and the colour there. */
function skinAt(P, x, y, z, tries = 3) { for (let i = 0; i < tries; i++) { const d = P.value(x, y, z), e = 0.02; if (Math.abs(d) < 0.02) break; const g = [P.value(x + e, y, z) - P.value(x - e, y, z), P.value(x, y + e, z) - P.value(x, y - e, z), P.value(x, y, z + e) - P.value(x, y, z - e)], l = Math.hypot(...g) || 1; x -= (g[0] / l) * d; y -= (g[1] / l) * d; z -= (g[2] / l) * d; } return P.tint(x, y, z); }
/** One parent in the skin of the other: what is on the head goes to the head, what is on the legs to the legs. t: how much of that skin. */
function clothed(A, B, t, seed) {
  const kx = B.X / A.X, ky = B.H / A.H, kz = B.Z / A.Z;
  return { value: (x, y, z) => Math.max(A.value(x, y, z), -y), lo: [-A.X, 0, -A.Z], hi: [A.X, A.H, A.Z], tint: (x, y, z) => {
    const n = 0.5 + 0.5 * noise(x * 2.4 + seed * 5.1, y * 2.8, z * 2.4 + seed), w = t > 0.9 ? 1 : clamp((t * 1.2 - 0.1 - n) * 7 + 0.5); if (w < 0.01) return skinAt(A, x, y, z); const b = skinAt(B, x * kx, y * ky, z * kz, 9); if (w > 0.99) return b; const a = skinAt(A, x, y, z); return a.map((v, i) => v + (b[i] - v) * w);
  } };
}
/** The child of two. t is how much it takes after its father. */
export function child(A, B, { t = 0.5, recipe = 'even', seed = 1 }) {
  if (RECIPES[recipe]?.skin) return recipe === 'skinA' ? clothed(A, B, t, seed) : clothed(B, A, 1 - t, seed);
  const X = Math.max(A.X, B.X), Z = Math.max(A.Z, B.Z), H = Math.max(A.H, B.H), half = Math.max(0.4, Math.min(A.X, B.X)), rule = RECIPES[recipe] ?? RECIPES.even, shift = (t - 0.5) * 0.9;
  const share = (x, y, z) => { const w = rule.at(x / half + (recipe === 'front' ? shift : recipe === 'back' ? -shift : 0), y / H + (recipe === 'top' ? -shift * 0.6 : recipe === 'bottom' ? shift * 0.6 : 0), z / half, seed); return w === null ? t : recipe === 'sides' || recipe === 'patches' ? clamp(w + (t - 0.5) * 1.2) : w; };
  // Halfway between two shapes thin things would vanish, so the child is a little plumper there.
  const value = (x, y, z) => { const w = share(x, y, z), a = w > 0.999 ? 0 : A.value(x, y, z), b = w < 0.001 ? 0 : B.value(x, y, z), d = a * (1 - w) + b * w, near = Math.min(w > 0.999 ? 9 : a + w * 0.3, w < 0.001 ? 9 : b + (1 - w) * 0.3); return Math.max(Math.min(d - 0.14 * w * (1 - w), near), -y); };
  const skin = skinAt; // a colour is asked where the parent really has skin
  const tint = (x, y, z) => { const w = share(x, y, z), k = clamp((w - 0.5) * 1.5 + 0.5 + 0.35 * noise(x * 6, y * 6, z * 6) * (1 - Math.abs(2 * w - 1))); if (k < 0.01) return skin(A, x, y, z); if (k > 0.99) return skin(B, x, y, z); const a = skin(A, x, y, z), b = skin(B, x, y, z); return a.map((v, i) => v + (b[i] - v) * k); };
  return { value, tint, lo: [-X, 0, -Z], hi: [X, H, Z] };
}
