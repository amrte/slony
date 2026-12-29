// The elephant behind every style: a few joints and curves. Units: a standing elephant is about 1.7 tall.
export const PARTS = ['body', 'head', 'trunk', 'ears', 'tusks', 'legs', 'tail'];

export const TRUNKS = {
  down: [[0.22, -0.02, 0], [0.5, -0.22, 0], [0.6, -0.6, 0], [0.64, -0.96, 0], [0.82, -1.13, 0], [0.98, -1.0, 0]],
  up: [[0.22, -0.02, 0], [0.52, -0.14, 0], [0.78, 0.02, 0], [0.88, 0.32, 0], [0.8, 0.62, 0], [0.92, 0.84, 0]],
  forward: [[0.22, -0.02, 0], [0.5, -0.14, 0], [0.8, -0.2, 0], [1.1, -0.18, 0], [1.38, -0.06, 0], [1.56, 0.12, 0]],
  curled: [[0.22, -0.02, 0], [0.5, -0.24, 0], [0.62, -0.62, 0], [0.88, -0.8, 0], [1.04, -0.56, 0], [0.84, -0.46, 0]],
  back: [[0.22, 0.02, 0], [0.5, 0.02, 0], [0.6, 0.34, 0], [0.4, 0.6, 0], [0.06, 0.68, 0], [-0.24, 0.6, 0]],
};

/** What is stored: relative sizes and offsets, so that parts follow when the body changes. */
export const pose = () => ({
  body: { x: 0, y: 1, l: 0.78, h: 0.54, w: 0.5 },
  head: { x: 0.08, y: 0.3, s: 1 },
  trunk: { p: structuredClone(TRUNKS.down), r: [0.2, 0.17, 0.135, 0.11, 0.09, 0.075] },
  ears: { s: 1, spread: 0.95, lift: 0 },
  tusks: { tip: [0.68, -0.34, 0.24], r: 0.055, on: true },
  tail: { tip: [-0.2, -0.5, 0], r: 0.05 },
  legs: { r: 0.17, feet: [[0, 0], [0, 0], [0, 0], [0, 0]] }, // front left, front right, back left, back right
});
const HIPS = [[0.58, 1], [0.58, -1], [-0.59, 1], [-0.59, -1]];

export function random(seed) {
  let h = 1779033703 ^ String(seed).length;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 3432918353), (h = (h << 13) | (h >>> 19));
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const ramp = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
export const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Points along a smooth curve through p, with values r interpolated alongside. */
export function curve(p, n, r) {
  const out = [], radii = [], last = p.length - 1;
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * last, k = Math.min(Math.floor(t), last - 1), f = t - k;
    const q = [p[Math.max(k - 1, 0)], p[k], p[k + 1], p[Math.min(k + 2, last)]];
    out.push([0, 1, 2].map((a) => 0.5 * (2 * q[1][a] + (q[2][a] - q[0][a]) * f + (2 * q[0][a] - 5 * q[1][a] + 4 * q[2][a] - q[3][a]) * f * f + (3 * q[1][a] - q[0][a] - 3 * q[2][a] + q[3][a]) * f ** 3)));
    if (r) radii.push(mix(r[k], r[k + 1], f));
  }
  return [out, radii];
}

/** How the three sliders change the stored pose. Kept as plain factors, so that dragging can undo them. */
export function factors({ likeness: l, exaggerate: e, chance: c, seed }) {
  const next = random(seed);
  const j = (amount) => 1 + (next() * 2 - 1) * amount * c;
  const f = {
    trunk: (1 + 1.0 * e) * j(0.3), trunkR: (1 + 0.25 * e) * j(0.25), ears: (1 + 0.85 * e) * j(0.4), spread: j(0.5),
    bodyL: j(0.25) * (1 - 0.1 * e), bodyH: (1 + 0.3 * e) * j(0.25), bodyW: (1 + 0.35 * e) * j(0.2),
    head: j(0.25) * (1 - 0.12 * e), legR: (1 - 0.25 * e) * j(0.3), high: (1 + 0.12 * e) * j(0.2),
    sway: [next(), next(), next(), next()].map((v) => (v * 2 - 1) * 0.35 * c),
  };
  // Towards the abstract end the signs of an elephant drop out one after another.
  f.tail = ramp(0.6, 0.85, l);
  f.tusks = ramp(0.42, 0.68, l);
  f.eyes = ramp(0.7, 0.85, l);
  f.ears *= mix(0, 1, ramp(0.1, 0.5, l));
  f.pair = mix(0.12, 1, ramp(0.15, 0.55, l)); // legs side by side melt into one
  f.legR *= mix(1.5, 1, ramp(0.1, 0.6, l));
  f.melt = mix(0.62, 0.16, ramp(0, 0.75, l));
  f.hole = 1 - ramp(0.06, 0.24, l);
  return f;
}

/** The pose as it is drawn, in world positions. */
export function derive(doc) {
  const p = doc.pose, f = factors(doc.look);
  const body = { l: p.body.l * f.bodyL, h: p.body.h * f.bodyH, w: p.body.w * f.bodyW };
  body.c = [p.body.x, Math.max(p.body.y * f.high, body.h + 0.12), 0];
  const s = p.head.s * f.head;
  const head = { s, c: [body.c[0] + body.l + p.head.x, body.c[1] + p.head.y, 0] };
  const root = add(head.c, p.trunk.p[0], s);
  const r = p.trunk.r.map((v) => v * f.trunkR * s);
  const trunk = {
    root, r,
    p: p.trunk.p.map((q, i) => {
      const o = add(root, sub(q, p.trunk.p[0]), f.trunk * s);
      if (i > 1) o[2] += f.sway[(i - 2) % 4] * (i / 5);
      if (i && o[1] < r[i] * 0.9) (o[0] += (r[i] * 0.9 - o[1]) * 0.7), (o[1] = r[i] * 0.9); // slide along the floor
      return o;
    }),
  };
  const spread = clamp(p.ears.spread * f.spread, 0.15, 1.9);
  const ears = [1, -1].map((z) => {
    const dir = [-Math.cos(spread), 0, Math.sin(spread) * z];
    const size = p.ears.s * f.ears * s;
    const base = add(head.c, [-0.08, 0.05 + p.ears.lift, 0.24 * z], s);
    return { base, dir, up: [0, 1, 0], n: [Math.sin(spread), 0, Math.cos(spread) * z], s: size, c: add(base, dir, 0.27 * size) };
  });
  const tusks = p.tusks.on && f.tusks > 0.05
    ? [1, -1].map((z) => {
        const a = add(head.c, [0.22, -0.2, 0.15 * z], s);
        const d = p.tusks.tip.map((v, i) => (v - [0.22, -0.2, 0.15][i]) * s * f.tusks * (1 + 0.5 * doc.look.exaggerate));
        const b = [a[0] + d[0], a[1] + d[1], a[2] + d[2] * z];
        return { p: [a, [mix(a[0], b[0], 0.5), Math.min(a[1], b[1]) - 0.03 * s + (b[1] - a[1]) * 0.1, mix(a[2], b[2], 0.6)], b], r: p.tusks.r * s * f.tusks };
      })
    : [];
  const rump = add(body.c, [-body.l * 0.94, body.h * 0.18, 0]);
  const tail = { r: p.tail.r * f.tail, p: [rump, add(rump, [p.tail.tip[0] * 0.9, p.tail.tip[1] * 0.25, p.tail.tip[2] * 0.5]), add(rump, p.tail.tip)] };
  const legs = HIPS.map(([x, z], i) => {
    const hip = [body.c[0] + x * body.l, body.c[1] - body.h * 0.5, 0.27 * z * (body.w / 0.5) * f.pair];
    const foot = p.legs.feet[i];
    const rad = p.legs.r * f.legR;
    return { a: hip, b: [hip[0] + foot[0], rad * 0.55, hip[2] + foot[1] * f.pair], r: rad };
  });
  return { f, body, head, trunk, ears, tusks, tail, legs };
}

/** Moves a chain so that its end reaches the target; pulled past its reach, it grows. */
export function reach(points, target) {
  const p = points.map((q) => [...q]), root = [...p[0]], n = p.length;
  const l = p.slice(1).map((q, i) => len(sub(q, p[i])));
  const total = l.reduce((a, b) => a + b, 0), far = len(sub(target, root));
  if (far >= total * 0.98) {
    let run = 0;
    const d = unit(sub(target, root));
    // Straighten gradually, so that nothing jumps at the limit.
    return p.map((q, i) => { if (i) run += l[i - 1]; return i ? add(root, d, (run / total) * far) : root; });
  }
  for (let k = 0; k < 16; k++) {
    p[n - 1] = [...target];
    for (let i = n - 2; i >= 0; i--) p[i] = add(p[i + 1], unit(sub(p[i], p[i + 1])), l[i]);
    p[0] = [...root];
    for (let i = 1; i < n; i++) p[i] = add(p[i - 1], unit(sub(p[i], p[i - 1])), l[i - 1]);
  }
  return p;
}
