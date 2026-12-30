// The joints. Every style builds a straight, standing elephant; this carries its solids to the pose:
// the body tilts and rolls as one, each head turns on its neck, and every leg bends at the knee.
import { add, sub, unit, cross, len, clamp, ramp, curve } from './skeleton.js';
import { ELL, CAP, BOX, CYL, GEM, LOFT } from './solids.js';

const BODY = 0, HEAD = 1, EARS = 3, LEGS = 5, TAIL = 6, FEET = 9, WINGS = 11, BACK = 12, HELD = 14; // places in ALL (extras.js)
const ON_BODY = [BODY, TAIL, WINGS, BACK], ON_LEGS = [LEGS, FEET], ON_HEAD = [HEAD, 7, 8, 10, 13];
const times = (A, B) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => A[3 * r] * B[c] + A[3 * r + 1] * B[3 + c] + A[3 * r + 2] * B[6 + c]));
export const turned = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
export const flipped = (M) => [M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]];
const nose = (a) => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1]; // up and down
const round = (a) => [Math.cos(a), 0, -Math.sin(a), 0, 1, 0, Math.sin(a), 0, Math.cos(a)]; // left and right
const over = (a) => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)]; // onto a side
/** The smallest turn that brings direction a to direction b. */
function between(a, b) {
  const v = cross(a, b), c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  if (c < -0.9999) return [1, 0, 0, 0, -1, 0, 0, 0, -1];
  const k = 1 / (1 + c), [x, y, z] = v;
  return [c + x * x * k, x * y * k - z, x * z * k + y, x * y * k + z, c + y * y * k, y * z * k - x, x * z * k - y, y * z * k + x, c + z * z * k];
}

export const bodyTurn = (p) => times(nose(p.body.pitch ?? 0), over(p.body.roll ?? 0));
export const headTurn = (p) => times(times(round(p.head.turn ?? 0), nose(p.head.nod ?? 0)), over(p.head.tilt ?? 0));
export const isPosed = (p) => Boolean(p.body.pitch || p.body.roll || p.body.up || p.body.rest || p.head.nod || p.head.turn || p.head.tilt || p.legs.feet.some((f) => f[0] || f[1] || f.length > 2));
/** Forms that are not posture: a belly, a long face, drooping ears. They use the same machinery. */
export const isShaped = (p) => Boolean(p.body.arch || p.body.curl || p.body.chest || p.body.belly || (p.head.long ?? 1) !== 1 || (p.head.wide ?? 1) !== 1 || (p.ears.tall ?? 1) !== 1 || (p.ears.wide ?? 1) !== 1 || p.ears.droop || p.legs.flare);

/** The feet of an elephant with a single pair of legs: those that stand, if any do. */
export const standing = (f) => (f[0].length > 2 && f[2].length < 3 ? [f[2], f[3]] : [f[0], f[1]]);

/** The bent back: the body's middle line curves, and everything on it goes along. */
function spine(p, body) {
  const A = (p.body.arch ?? 0) * 0.4, K = (p.body.curl ?? 0) * 0.62, { c, l } = body;
  if (!A && !K) return { to: (q) => q, from: (q) => q, turn: () => null };
  const of = (q) => { const u = (q[0] - c[0]) / l, v = clamp(u, -1.15, 1.15), t = unit([1, -2 * A * v, 2 * K * v]); return { u, v, t }; };
  const turn = (q) => between([1, 0, 0], of(q).t);
  const to = (q) => { const { u, v, t } = of(q), k = 1 - 0.16 * (Math.abs(A) + Math.abs(K)) * v * v, line = [c[0] + v * l * k, c[1] - A * v * v * l, c[2] + K * v * v * l]; return add(add(line, t, (u - v) * l), turned(between([1, 0, 0], t), [0, q[1] - c[1], q[2] - c[2]])); };
  const from = (w) => { let q = [...w]; for (let i = 0; i < 14; i++) q = add(q, sub(w, to(q)), 0.8); return q; };
  return { to, from, turn };
}

/** Where the straight body and its first head go. `high` is the length of the legs. */
export function joints(p, body, centre, high, one = false) {
  const B = bodyTurn(p), H = headTurn(p);
  // Sitting and lying bodies touch the floor, whatever their size, and sink in a little for a flat place to stand on.
  const bow = spine(p, body), bent = p.body.arch || p.body.curl, belly = 1 + 0.4 * Math.max(0, p.body.belly ?? 0);
  let low = Math.hypot(B[3] * body.l, B[4] * body.h * belly, B[5] * body.w);
  if (bent) { low = -1e9; for (let i = -9; i <= 9; i++) { const u = i / 9.5, q = [body.c[0] + u * body.l, body.c[1], body.c[2]], M = times(B, bow.turn(q)), k = Math.sqrt(1 - u * u); low = Math.max(low, -turned(B, sub(bow.to(q), body.c))[1] + Math.hypot(M[4] * body.h * belly, M[5] * body.w) * k); } }
  const C = [body.c[0], p.body.rest ? low * 0.94 : body.c[1] + (p.body.up ?? 0) * (high / 0.73), body.c[2]];
  // With every foot in the air it comes down until something touches the floor.
  const feet = one ? standing(p.legs.feet) : p.legs.feet;
  if (!p.body.rest && feet.every((f) => f.length > 2)) C[1] -= Math.min(C[1] - low, ...feet.map((f, i) => C[1] + turned(B, [(one ? 0 : i < 2 ? 0.58 : -0.59) * body.l, -body.h * 0.5, (i % 2 ? -0.27 : 0.27) * (body.w / 0.5)])[1] + f[2] * (high / 0.73)));
  const put = (q) => add(C, turned(B, sub(bow.to(q), body.c))), take = (q) => bow.from(add(body.c, turned(flipped(B), sub(q, C))));
  const at = (q) => { const m = bow.turn(q); return m ? times(B, m) : B; };
  const heads = (c, turn) => {
    const M = times(at(c), times(times(round(turn), H), round(-turn))), back = flipped(M);
    // A head does not spin on the spot: the neck swings along and carries it to the side, free of the shoulder
    const T = p.head.turn ?? 0, reach = 0.46 * (body.l / 0.78), far = reach + 0.16 * (1 - Math.cos(T)), swing = [Math.cos(T * 0.55) * far - reach, 0, Math.sin(T * 0.55) * far], place = T ? add(put(c), turned(times(at(c), round(turn)), swing)) : put(c);
    return { M, c, put: (q) => add(place, turned(M, sub(q, c))), take: (q) => add(c, turned(back, sub(q, place))) };
  };
  return { B, C, put, take, at, heads, head: heads(centre, 0) };
}

/** The bent line of one leg, from the sole up to the hip. a is the straight hip; foot is [forward, sideways] on the floor or [forward, sideways, up] seen from the hip. */
export function limb(a, r, joint, offset, flare = 0) {
  const L = a[1], hip = joint.put(a), Q = joint.at(a), up = turned(Q, [0, 1, 0]), ahead = turned(Q, [1, 0, 0]);
  // Thicker below and thinner above, or the other way around
  const thick = (y) => (flare ? 1 + flare * (flare > 0 ? 0.75 : 0.5) * (1 - 2 * clamp(y / L, 0, 1)) : 1);
  const free = offset.length > 2, k = L / 0.73;
  let F = free ? add(hip, [offset[0] * k, offset[2] * k, offset[1] * k]) : [hip[0] + offset[0], 0, hip[2] + offset[1]];
  if (free) F[1] = Math.max(F[1], 0);
  hip[1] = Math.max(hip[1], r * 0.8);
  const bend = (to) => {
    const v = sub(to, hip), far = len(v), d = unit(v), out = Math.sqrt(Math.max(0, (L / 2) ** 2 - (far / 2) ** 2));
    let side = add(ahead, d, -(ahead[0] * d[0] + ahead[1] * d[1] + ahead[2] * d[2]));
    if (len(side) < 0.15) side = add(side, [0, 1, 0], 0.4);
    const knee = add(add(hip, v, 0.5), unit(side), out);
    knee[1] = Math.max(knee[1], r * 0.85);
    return knee;
  };
  let knee = bend(F), shin = unit(sub(knee, F));
  // A foot on the floor stands flat, unless the leg lies down.
  const flat = F[1] < 0.03 ? ramp(0.35, 0.7, shin[1]) : 0;
  F[1] = Math.max(F[1], (1 - flat) * r * 0.95);
  knee = bend(F);
  shin = unit(add(unit(sub(knee, F)).map((v) => v * (1 - flat)), [0, 1, 0], flat));
  const ankle = add(F, shin, 0.15 * L), [line] = curve([F, ankle, knee, hip], 30), n = line.length - 1, marks = [0, 0.15, 0.52, 1], P = [], M = [];
  const N = 32;
  for (let i = 0; i <= N; i++) {
    const y = i / N, j = y < marks[1] ? 0 : y < marks[2] ? 1 : 2, t = ((j + (y - marks[j]) / (marks[j + 1] - marks[j])) / 3) * n, q = Math.min(n - 1, Math.floor(t));
    P.push(add(line[q], sub(line[q + 1], line[q]), t - q));
  }
  P.forEach((_, i) => M.push(times(between(up, unit(sub(P[Math.min(N, i + 1)], P[Math.max(0, i - 1)]))), Q)));
  const find = (y) => { const t = clamp(y / L, 0, 1) * N, i = Math.min(N - 1, Math.floor(t)); return { p: add(P[i], sub(P[i + 1], P[i]), t - i), M: M[Math.round(t)] }; };
  return {
    a, L, foot: F, knee, hip, planted: !free,
    put(q) { if (q[1] >= L) return joint.put(q); const { p, M: m } = find(q[1]); return add(p, turned(m, [(q[0] - a[0]) * thick(q[1]), Math.min(0, q[1]), (q[2] - a[2]) * thick(q[1])])); },
    turn: (y) => (y >= L ? Q : find(y).M), thick,
  };
}

const rows = (M, R) => [0, 1, 2].flatMap((i) => turned(M, [R[3 * i], R[3 * i + 1], R[3 * i + 2]]));

/** Which way a point of a part goes: `put` for points, `M` for directions, `size` for how much each axis grows. */
function joint(s, part, q) {
  if (ON_LEGS.includes(part)) {
    let best = null, d = 1e9;
    for (const g of s.legLines) { const n = Math.hypot(g.a[0] - q[0], g.a[2] - q[2]); if (n < d) (d = n), (best = g); }
    return best;
  }
  if (ON_BODY.includes(part)) {
    const J = s.joint, { chest = 0, belly = 0 } = s.form.body;
    if ((!chest && !belly) || part === TAIL) return { put: J.put, M: J.at(q), take: J.take };
    // Heavier in front or behind, and a belly that hangs or is drawn in
    const { c, l, h } = s.core, grow = (x) => { const u = clamp((x - c[0]) / l, -1, 1), a = 1 + 0.34 * chest * u, b = belly * (1 - u * u); return { y: a * (1 + 0.26 * b), z: a * (1 + 0.2 * b), down: 0.16 * b * h }; }, g = grow(q[0]);
    return { M: J.at(q), take: J.take, axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], size: [1, g.y, g.z], put: (p) => { const k = grow(p[0]); return J.put([p[0], c[1] + (p[1] - c[1]) * k.y - k.down, c[2] + (p[2] - c[2]) * k.z]); } };
  }
  const heads = s.allHeads ?? s.heads;
  let own = heads[0], d = 1e9;
  if (heads.length > 1) {
    const near = (p, h) => { const n = len(sub(p, q)); if (n < d) (d = n), (own = h); };
    for (const h of heads) { near(h.c, h); for (const t of h.trunks) for (const p of curve(t.p, 20)[0]) near(p, h); for (const e of h.ears) near(e.c, h); for (const t of h.tusks) t.p.forEach((p) => near(p, h)); }
  }
  const J = own.joint, { long = 1, wide = 1 } = s.form.head;
  if (part === EARS && own.ears.length && (s.form.ears.droop || (s.form.ears.tall ?? 1) !== 1 || (s.form.ears.wide ?? 1) !== 1)) {
    const e = own.ears.reduce((a, b) => (len(sub(b.c, q)) < len(sub(a.c, q)) ? b : a)), f = earForm(e, s.form.ears);
    return { put: (p) => J.put(f.to(p)), take: (p) => f.from(J.take(p)), M: times(J.M, f.M), axes: [e.dir, e.up, e.n], size: [s.form.ears.wide ?? 1, s.form.ears.tall ?? 1, 1] };
  }
  if (ON_HEAD.includes(part) && (long !== 1 || wide !== 1)) {
    const x = own.fwd, z = cross(x, [0, 1, 0]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    return { M: J.M, take: J.take, axes: [x, [0, 1, 0], z], size: [long, 1, wide], put: (p) => { const v = sub(p, own.c); return J.put(add(add(p, x, dot(v, x) * (long - 1)), z, dot(v, z) * (wide - 1))); } };
  }
  return J;
}
/** Tall, wide and drooping ears, around the place where the ear starts. */
export function earForm(e, { tall = 1, wide = 1, droop = 0 }) {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], c = Math.cos(droop), t = Math.sin(droop), { dir, up, n } = e;
  // Turning in the plane of the ear, so that its tip goes down
  const M = [0, 1, 2].flatMap((r) => [0, 1, 2].map((k) => c * (dir[r] * dir[k] + up[r] * up[k]) + t * (dir[k] * -up[r] + up[k] * dir[r]) + n[r] * n[k])), back = flipped(M);
  const grow = (v, a, b) => { const x = dot(v, dir), y = dot(v, up); return x > 0 ? add(add(v, dir, x * (a - 1)), up, y * (b - 1)) : v; };
  return { M, to: (p) => { const v = sub(p, e.base); return dot(v, dir) > -0.02 ? add(e.base, turned(M, grow(v, wide, tall))) : p; }, from: (p) => add(e.base, grow(turned(back, sub(p, e.base)), 1 / wide, 1 / tall)) };
}
/** A solid's own three sizes after its part has grown. */
function sized(p, j) {
  if (!j.size) return p;
  const k = [0, 1, 2].map((r) => { const v = [p.R[3 * r], p.R[3 * r + 1], p.R[3 * r + 2]]; return Math.hypot(...j.axes.map((a, i) => (a[0] * v[0] + a[1] * v[1] + a[2] * v[2]) * j.size[i])); });
  if (p.t === 12 || p.t === 13) return p;
  if (p.t === 11) return { ...p, a: p.a * Math.cbrt(k[0] * k[1] * k[2]) };
  return p.t === ELL || p.t === BOX ? { ...p, a: p.a * k[0], b: p.b * k[1], d: p.d * k[2] } : { ...p, a: p.a * Math.sqrt(k[0] * k[2]), b: p.t === 4 ? p.b : p.b * k[1], ...(p.d !== undefined ? { d: p.d * (p.t === 7 ? 1 : k[2]) } : {}) };
}
const mean = (j) => (j.size ? (j.size[0] + j.size[1] + j.size[2]) / 3 : 1);
/** Long solids of the body in pieces, so that they can follow a bent back or a belly. */
function pieces(p, s) {
  const { arch, curl, chest, belly } = s.form.body, { l } = s.core;
  if (p.op || !(arch || curl || chest || belly)) return [p];
  if (p.t === ELL && Math.abs(p.R[0]) > 0.9 && p.a > 0.5 * l) {
    const n = 33, x = [p.R[0], p.R[1], p.R[2]];
    return Array.from({ length: n }, (_, i) => { const u = -0.76 + (1.52 * i) / (n - 1), k = Math.sqrt(1 - u * u * 0.96); return { ...p, c: add(p.c, x, u * p.a), a: p.a * 0.27, b: p.b * k, d: p.d * k, k: i ? 0.004 : p.k }; });
  }
  const row = p.t === BOX ? 0 : p.t === CYL ? 1 : -1, half = row ? p.b : p.a;
  if (row < 0 || Math.abs(p.R[3 * row]) < 0.9 || half < 0.3 * l) return [p];
  const n = Math.ceil(half / (0.13 * l)), x = [0, 1, 2].map((i) => p.R[3 * row + i]);
  return Array.from({ length: n }, (_, i) => ({ ...p, c: add(p.c, x, half * ((2 * i + 1) / n - 1)), [row ? 'b' : 'a']: (half / n) * 1.25 }));
}
export const put = (s, part, q, near = q) => (s.posed ? joint(s, part, near).put(q) : [...q]);
export const take = (s, part, q) => (s.posed ? joint(s, part, q).take(q) : [...q]);

/** Carries solids from the straight elephant to the pose. */
export function place(list, s) {
  if (!s.posed) return list;
  return list.flatMap((p) => {
    if (p.u || p.set || p.part === undefined || p.part > 99) return [p];
    if (p.t === LOFT) { // the middle line goes point by point, so it bends with the back or the knee
      const g = p.nodes.map((q, i) => { const j = joint(s, p.part, ON_LEGS.includes(p.part) ? p.nodes.reduce((a, b) => (a[1] < b[1] ? a : b)) : q); return [j.put(q), turned(j.turn ? j.turn(q[1]) : j.M, p.ups[i])]; }), nodes = g.map((q) => q[0]);
      return [{ ...p, c: nodes[0], nodes, ups: g.map((q) => q[1]), reach: Math.max(...nodes.map((q) => len(sub(q, nodes[0])))) + p.most }];
    }
    if (p.part === BODY && p.t !== CAP) return pieces(p, s).map((q) => { const j = joint(s, BODY, q.c); return { ...sized(q, j), c: j.put(q.c), R: rows(j.M, q.R) }; });
    if (!ON_LEGS.includes(p.part)) {
      const j = joint(s, p.part, p.c);
      if (p.t !== CAP) return [{ ...sized(p, j), c: j.put(p.c), R: rows(j.M, p.R) }];
      const J = ON_BODY.includes(p.part) ? joint(s, p.part, p.e) : j;
      return [{ ...p, c: j.put(p.c), e: J.put(p.e), a: p.a * mean(j), b: p.b * mean(J) }];
    }
    if (p.t === CAP) {
      const j = joint(s, LEGS, p.c[1] < p.e[1] ? p.c : p.e), n = Math.max(p.c[1], p.e[1]) >= j.L && Math.min(p.c[1], p.e[1]) >= j.L ? 1 : clamp(Math.ceil(Math.abs(p.c[1] - p.e[1]) / (j.L * 0.11)), 1, 12);
      const at = (t) => add(p.c, sub(p.e, p.c), t), top = p.c[1] > p.e[1] ? 0 : n - 1;
      return Array.from({ length: n }, (_, i) => ({ ...p, c: j.put(at(i / n)), e: j.put(at((i + 1) / n)), a: (p.a + ((p.b - p.a) * i) / n) * j.thick(at(i / n)[1]), b: (p.a + ((p.b - p.a) * (i + 1)) / n) * j.thick(at((i + 1) / n)[1]), k: i === top ? p.k : 0 }));
    }
    const j = joint(s, LEGS, p.c), tall = Math.abs(p.R[4]) > 0.85;
    // Tall blocks and columns are cut into pieces that follow the bend.
    const n = !tall ? 1 : (p.t === BOX || p.t === CYL) && p.b > j.L * 0.14 ? Math.ceil(p.b / (j.L * 0.09)) : p.t === GEM && p.b > j.L * 0.4 ? 2 : 1;
    return Array.from({ length: n }, (_, i) => {
      const c = add(p.c, [p.R[3], p.R[4], p.R[5]], n > 1 ? p.b * ((2 * i + 1) / n - 1) * (p.t === GEM ? 0.9 : 1) : 0), b = n > 1 ? (p.t === GEM ? p.b * 0.68 : (p.b / n) * 1.12) : p.b;
      const k = j.thick(c[1]);
      return { ...p, c: j.put(c), R: rows(j.turn(c[1]), p.R), ...(k === 1 ? {} : { a: p.a * k, d: p.d && p.d * k }), b: tall || k === 1 ? b : b * Math.sqrt(k) };
    });
  });
}

/** The same for the lines and axes that rings, peel and skin run around. */
export function placeFrame(f, s, part) {
  if (!s.posed || !f) return f;
  let points = f.points;
  if (!points && part === LEGS) points = Array.from({ length: 17 }, (_, i) => [f.c[0], (s.legLines[0].L * i) / 16, f.c[2]]).flat();
  if (points) {
    const q = [], run = [0], j = joint(s, part, points.slice(0, 3));
    for (let i = 0; i < points.length; i += 3) q.push(j.put(points.slice(i, i + 3)));
    for (let i = 1; i < q.length; i++) run.push(run[i - 1] + len(sub(q[i], q[i - 1])));
    return { ...f, points: q.flat(), run };
  }
  const j = joint(s, part, f.c);
  return { ...f, c: j.put(f.c), d: turned(j.M, f.d), u: turned(j.M, f.u), v: turned(j.M, f.v) };
}
