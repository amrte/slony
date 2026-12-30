// The elephant behind every style: a few joints and curves. Units: a standing elephant is about 1.7 tall.
import { joints, limb, isPosed, isShaped, standing } from './posing.js';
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

/** Everything that no real elephant has. */
export const odd = () => ({ trunks: 1, heads: 1, legs: 2, ears: 1, tusks: 1, eyes: 2, twist: 0, lean: 0, wave: 0, taper: 0, melt: 0 });

/** Bends space at each height, so that feet stay on the floor. `to` goes to the bent world, `from` back. */
export function bend(o = {}, high = 1.7) {
  const { twist = 0, lean = 0, wave = 0, taper = 0 } = o;
  if (!twist && !lean && !wave && !taper) return null;
  const at = (y) => {
    const t = clamp(y / high, 0, 2.2), a = twist * 2.6 * t, s = Math.exp(taper * 0.75 * (t - 0.35));
    return [Math.cos(a) * s, Math.sin(a) * s, lean * 0.75 * t * t + wave * 0.2 * Math.sin(y * 5.2), wave * 0.2 * (Math.cos(y * 5.2) - 1)];
  };
  return {
    at,
    // How much the bending can stretch a distance, for skipping empty space safely
    stretch: (1 + Math.abs(twist) * 1.9 + Math.abs(lean) * 1.3 + wave * 1.1) * Math.exp(Math.abs(taper) * 0.7),
    // The same between two heights: the largest stretch of the way back from the bent to the straight elephant
    between(a, b) {
      let most = 1;
      for (const y of [a, (a + b) / 2, b]) {
        const t = clamp(y / high, 0, 2.2), k = 1 / Math.hypot(at(y)[0], at(y)[1]), moved = (Math.abs(lean) * 1.5 * t) / high + wave * 1.04;
        const v = moved * k + 1.55 * Math.hypot((twist * 2.6) / high, (taper * 0.75) / high), T = k * k + v * v + 1;
        most = Math.max(most, Math.sqrt((T + Math.sqrt(Math.max(0, T * T - 4 * k * k))) / 2));
      }
      return most * 1.04;
    },
    wide: (y) => Math.hypot(at(y)[0], at(y)[1]),
    to(p) { const [c, s, x, z] = at(p[1]); return [p[0] * c - p[2] * s + x, p[1], p[0] * s + p[2] * c + z]; },
    from(p) { const [c, s, x, z] = at(p[1]), q = c * c + s * s, u = p[0] - x, w = p[2] - z; return [(u * c + w * s) / q, p[1], (-u * s + w * c) / q]; },
  };
}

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
/** Steps must fit the body: a short one, or one on very long legs, would step on its own feet. For a foot on the floor, and for one in the air; who sits holds up its hands as always. */
export const strideOf = ({ l, y }, rest = false) => [Math.min(1, l / 0.78), rest ? 1 : Math.min(1, l / 0.78 / Math.max(0.6, y))];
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

const spin = (p, c, a) => { const x = p[0] - c[0], z = p[2] - c[2], k = Math.cos(a), s = Math.sin(a); return [c[0] + x * k - z * s, p[1], c[2] + x * s + z * k]; };

/** At least as far open as the shoulder asks for; the slider still counts everywhere. */
const apart = (want, least) => { const k = 0.4, d = want - least; return least + (d > k ? d : d < -4 * k ? 0.01 : k * Math.log(1 + Math.exp(d / k)) * (d > 0 ? 1 - (d / k) * (1 - 1 / Math.log(1 + Math.E)) : 1)); };
/** A trunk never goes through a tusk: it hangs between them and turns aside only below. The tusks give way a little. */
function aside(line, r, tusks, size) {
  const free = tusks.map((t) => { const [p, w] = curve(t.p, 12, [t.r, t.r * 0.8, t.r * 0.45].slice(0, t.p.length)); return { t, p, w }; }), air = 0.022 * size, N = 40, last = line.length - 1; let P = line.map((q) => [...q]); const long = P.slice(1).map((q, i) => len(sub(q, P[i])));
  for (let round = 0; round < 90; round++) {
    const [c, w] = curve(P, N, r), push = P.map(() => [0, 0, 0]); let worst = 0;
    for (const f of free) for (let j = 5; j <= 12; j++) for (let i = 5; i <= N; i++) {
      const a = f.p[j], b = c[i], d = sub(b, a), l = len(d) || 1e-6, deep = w[i] + f.w[j] + air - l; if (deep <= 0) continue; worst = Math.max(worst, deep);
      // Away from the tusk, towards the middle of the face, and down
      const side = Math.sign(a[2]) || 1, n = d.map((v) => v / l), g = [n[0] * 0.5, n[1] * 0.5 - (i > N * 0.3 ? 0.45 : 0.1), n[2] * 0.4 - side * 0.6], m = len(g) || 1, t = (i / N) * last, k = Math.min(last - 1, Math.floor(t)), h = t - k, by = (deep * 0.3) / m;
      for (const [q, part] of [[k, 1 - h], [k + 1, h]]) if (q > 0) for (let x = 0; x < 3; x++) if (Math.abs(g[x] * by * part) > Math.abs(push[q][x])) push[q][x] = g[x] * by * part;
      const tip = f.t.p.at(-1), out = Math.abs(tip[2] - (f.z0 ??= tip[2])); if (out < 0.09 * size) { const o = side * deep * 0.04 * (j / 12); f.t.p[1][2] += o * 0.6; tip[2] += o; f.p.forEach((q, u) => { q[2] += (o * u) / 12; }); }
    }
    if (worst < 0.003) break; P = P.map((q, i) => add(q, push[i])); for (let i = 1; i <= last; i++) { const e = sub(P[i], P[i - 1]); P[i] = add(P[i - 1], e, long[i - 1] / (len(e) || 1)); }
  }
  return P;
}

/** The pose as it is drawn, in straight world positions (before any twisting). */
export function derive(doc) {
  const p = doc.pose, f = factors(doc.look), o = { ...odd(), ...doc.odd }, e = doc.look.exaggerate;
  const body = { l: p.body.l * f.bodyL, h: p.body.h * f.bodyH, w: p.body.w * f.bodyW };
  if (doc.style === 'natural') body.h *= 0.95; // longer in the leg, as elephants are
  body.c = [p.body.x, Math.max(p.body.y * f.high + (doc.style === 'natural' ? 0.15 * f.high : 0), body.h + 0.12), 0];
  const s = p.head.s * f.head;
  const centre = [body.c[0] + body.l + p.head.x, body.c[1] + p.head.y, 0];
  const face = [p.head.long ?? 1, 1, p.head.wide ?? 1], onFace = (v) => v.map((q, i) => q * face[i]);
  const root = add(centre, onFace(p.trunk.p[0]), s), r = p.trunk.r.map((v) => v * f.trunkR * s);
  const posed = isPosed(p) || isShaped(p), high = body.c[1] - body.h * 0.5, joint = joints(p, body, centre, high, o.legs === 1);
  // Trunk, tusks and tail lie on the floor where they would go through it.
  const above = (q, least, j) => { const w = j.put(q); if (w[1] >= least) return q; w[0] += (least - w[1]) * 0.5; w[1] = least; return j.take(w); };
  const line = p.trunk.p.map((q, i) => {
    const a = add(root, sub(q, p.trunk.p[0]), f.trunk * s);
    if (i > 1) a[2] += f.sway[(i - 2) % 4] * (i / 5);
    if (posed) return i ? above(a, r[i] * 0.9, joint.head) : a;
    if (i && a[1] < r[i] * 0.9) (a[0] += (r[i] * 0.9 - a[1]) * 0.7), (a[1] = r[i] * 0.9); // slide along the floor
    return a;
  });
  // More trunks spread like a fan. The first one is the one you drag.
  const fan = [0, 0.85, -0.85, 1.6, -1.6, 2.3, -2.3].slice(0, o.trunks);
  const trunks = fan.map((a, i) => ({ root, r: r.map((v) => v * (i ? 0.88 : 1)), p: line.map((q) => spin(q, root, a)) }));

  const spread = clamp(p.ears.spread * f.spread, 0.15, 1.9), ears = [], tusks = [], eyes = [];
  for (let i = 0; i < o.ears; i++) for (const z of [1, -1]) {
    const want = clamp(spread + z * (p.ears.apart ?? 0) + i * 0.34 * (i % 2 ? 1 : -1), 0.1, 2.3), clear = p.ears.free?.[2 * i + (z < 0 ? 1 : 0)], w = clear ? apart(want, clear[0]) : want, tilt = clear?.[1] ?? 0, size = p.ears.s * f.ears * s * (1 + 0.16 * i);
    const dir = [-Math.cos(w), 0, Math.sin(w) * z], base = add(centre, onFace([-0.08 - 0.13 * i, 0.05 + p.ears.lift + 0.05 * i, 0.24 * z]), s);
    const flat = [Math.sin(w), 0, Math.cos(w) * z], ct = Math.cos(tilt), st = Math.sin(tilt); // its lower end can stand out from the shoulder
    ears.push({ base, dir, want, z, up: [-flat[0] * st, ct, -flat[2] * st], n: [flat[0] * ct, st, flat[2] * ct], s: size, shape: p.ears.shape, fat: p.ears.fat, c: add(base, dir, 0.27 * size) });
  }
  if (p.tusks.on && f.tusks > 0.05) for (let i = 0; i < o.tusks; i++) for (const z of [1, -1]) {
    const from = [0.22 - 0.05 * i, -0.2 + 0.06 * i, 0.15 + 0.045 * i], a = add(centre, onFace([from[0], from[1], from[2] * z]), s), k = s * f.tusks * (1 + 0.5 * e) * (1 - 0.1 * i);
    const d = p.tusks.tip.map((v, n) => (v - [0.22, -0.2, 0.15][n]) * k), b = [a[0] + d[0], a[1] + d[1] + 0.13 * i * s, a[2] + (d[2] + 0.12 * i * s) * z];
    tusks.push({ p: [a, [mix(a[0], b[0], 0.5) + (p.tusks.bow ?? 0) * 0.06 * s, Math.min(a[1], b[1]) - 0.03 * s + (b[1] - a[1]) * 0.1 - (p.tusks.bow ?? 0) * 0.19 * s * Math.max(0.5, len(d)), mix(a[2], b[2], 0.6)], b], r: p.tusks.r * s * f.tusks });
  }
  if (tusks.length && trunks.length) trunks[0].p = aside(trunks[0].p, r, tusks, s);
  const E = { ...{ kind: 'plain', s: 1, x: 0, y: 0 }, ...doc.more?.eyes };
  if (f.eyes > 0.1) for (let i = 0; i < o.eyes; i++) {
    // Two sit where they belong; one looks from the middle; more of them go all around the head.
    const u = o.eyes === 1 ? [0.31, 0.17, 0] : i < 2 ? [0.225, 0.06, i ? -0.225 : 0.225] : (() => { const g = i * 2.4, h = 0.05 + 0.28 * ((i * 0.618) % 1); return [0.2 * Math.cos(g) * 0.9 + 0.08, h, 0.27 * Math.sin(g) * (1 - h)]; })();
    if (E.x || E.y) { const v = add(u, [E.x * 0.2, E.y * 0.2, 0]), k = Math.min(1.6, 0.3 / Math.max(0.05, Math.hypot(v[0] - 0.02, v[1], v[2]))); u.splice(0, 3, v[0], v[1], u[2] ? v[2] * Math.max(1, k) : 0); }
    eyes.push({ c: add(centre, u, s), r: E.s * (o.eyes === 1 ? 0.085 : 0.054) * s * f.eyes });
  }
  // One head looks ahead, a second one back, three stand side by side as on Indra's elephant.
  const turns = o.heads === 2 ? [[0, body.c], [Math.PI, body.c]] : o.heads === 3 ? [[0], [0.95], [-0.95]].map(([a]) => [a, add(body.c, [body.l * 0.45, 0, 0])]) : [[0, body.c]];
  const heads = turns.map(([a, c]) => {
    const t = (q) => (a ? spin(q, c, a) : q), v = (d) => (a ? spin(d, [0, 0, 0], a) : d);
    return {
      s, c: t(centre), turn: a, fwd: v([1, 0, 0]), joint: joint.heads(t(centre), a),
      trunks: trunks.map((k) => ({ ...k, root: t(k.root), p: k.p.map(t) })),
      ears: ears.map((k) => ({ ...k, base: t(k.base), c: t(k.c), dir: v(k.dir), n: v(k.n) })),
      tusks: tusks.map((k) => ({ ...k, p: k.p.map(t) })),
      eyes: eyes.map((k) => ({ ...k, c: t(k.c) })),
    };
  });
  const rump = add(body.c, [-body.l * 0.94, body.h * 0.18, 0]);
  const tail = { r: p.tail.r * f.tail, p: [rump, add(add(rump, [p.tail.tip[0] * 0.9, p.tail.tip[1] * 0.25, p.tail.tip[2] * 0.5]), [-0.55, 0.75, 0], (p.tail.bend ?? 0) * 0.6 * len(p.tail.tip)), add(rump, p.tail.tip)] };
  if (posed) tail.p = tail.p.map((q) => above(q, p.tail.r, joint));
  const rad = p.legs.r * f.legR * (o.legs > 2 ? 2.4 / o.legs : 1), pair = Math.abs(p.body.roll ?? 0) > 0.4 ? 1 : f.pair;
  const leg = (x, z, foot) => { const a = [body.c[0] + x * body.l, body.c[1] - body.h * 0.5, 0.27 * z * (body.w / 0.5) * f.pair * (p.legs.stance ?? 1)]; return { a, b: [a[0], rad * 0.55, a[2]], r: rad, foot: [foot[0], foot[1] * pair, ...foot.slice(2)] }; };
  const F = o.legs === 1 ? [...standing(p.legs.feet), ...p.legs.feet.slice(2)] : p.legs.feet, corners = HIPS.map(([x, z], i) => leg(o.legs === 1 ? 0 : x, z, F[o.legs === 1 ? i % 2 : i]));
  const legs = o.legs === 1 ? corners.slice(0, 2) : [...corners];
  for (let i = 1; i < o.legs - 1; i++) { const t = i / (o.legs - 1); for (const k of [0, 1]) legs.push(leg(mix(0.58, -0.59, t), k ? -1 : 1, [0, 1].map((a) => mix(F[k][a], F[k + 2][a], t)).concat(t < 0.5 ? F[k].slice(2) : F[k + 2].slice(2)))); }
  const [head] = heads, legLines = posed ? legs.map((g) => limb(g.a, rad, joint, g.foot, p.legs.flare)) : [];
  return {
    f, posed, joint, legLines, form: p, feet: doc.more?.feet?.kind ?? 'plain', odd: o, core: body, body, head, trunk: head.trunks[0], heads, tail: f.tail > 0.1 ? tail : null, rump, legs, corners,
    trunks: heads.flatMap((h) => h.trunks), ears: heads.flatMap((h) => h.ears.map((k) => ({ ...k, from: h.c }))), tusks: heads.flatMap((h) => h.tusks.map((k) => ({ ...k, from: h.c }))), eyes: heads.flatMap((h) => h.eyes),
  };
}

/** Only some of the parts, for elephants that mix styles. */
export function only(s, parts) {
  const has = (n) => parts.includes(n);
  return {
    ...s, allHeads: s.allHeads ?? s.heads, body: has('body') ? s.core : null, heads: has('head') ? s.heads : [], eyes: has('head') ? s.eyes : [], trunks: has('trunk') ? s.trunks : [],
    ears: has('ears') ? s.ears : [], tusks: has('tusks') ? s.tusks : [], legs: has('legs') ? s.legs : [], tail: has('tail') ? s.tail : null,
  };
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
