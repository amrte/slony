// The joints. Every style builds a straight, standing elephant; this carries its solids to the pose:
// the body tilts and rolls as one, each head turns on its neck, and every leg bends at the knee.
import { add, sub, unit, cross, len, clamp, ramp, curve } from './skeleton.js';
import { CAP, BOX, CYL, GEM } from './solids.js';

const BODY = 0, LEGS = 5, TAIL = 6; // places in PARTS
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

/** The feet of an elephant with a single pair of legs: those that stand, if any do. */
export const standing = (f) => (f[0].length > 2 && f[2].length < 3 ? [f[2], f[3]] : [f[0], f[1]]);

/** Where the straight body and its first head go. `high` is the length of the legs. */
export function joints(p, body, centre, high, one = false) {
  const B = bodyTurn(p), H = headTurn(p);
  // Sitting and lying bodies touch the floor, whatever their size, and sink in a little for a flat place to stand on.
  const low = Math.hypot(B[3] * body.l, B[4] * body.h, B[5] * body.w), C = [body.c[0], p.body.rest ? low * 0.94 : body.c[1] + (p.body.up ?? 0) * (high / 0.73), body.c[2]];
  // With every foot in the air it comes down until something touches the floor.
  const feet = one ? standing(p.legs.feet) : p.legs.feet;
  if (!p.body.rest && feet.every((f) => f.length > 2)) C[1] -= Math.min(C[1] - low, ...feet.map((f, i) => C[1] + turned(B, [(one ? 0 : i < 2 ? 0.58 : -0.59) * body.l, -body.h * 0.5, (i % 2 ? -0.27 : 0.27) * (body.w / 0.5)])[1] + f[2] * (high / 0.73)));
  const put = (q) => add(C, turned(B, sub(q, body.c))), take = (q) => add(body.c, turned(flipped(B), sub(q, C)));
  const heads = (c, turn) => {
    const M = times(B, times(times(round(turn), H), round(-turn))), at = put(c), back = flipped(M);
    return { M, c, put: (q) => add(at, turned(M, sub(q, c))), take: (q) => add(c, turned(back, sub(q, at))) };
  };
  return { B, C, put, take, heads, head: heads(centre, 0) };
}

/** The bent line of one leg, from the sole up to the hip. a is the straight hip; foot is [forward, sideways] on the floor or [forward, sideways, up] seen from the hip. */
export function limb(a, r, joint, offset) {
  const L = a[1], hip = joint.put(a), up = turned(joint.B, [0, 1, 0]), ahead = turned(joint.B, [1, 0, 0]);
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
  P.forEach((_, i) => M.push(times(between(up, unit(sub(P[Math.min(N, i + 1)], P[Math.max(0, i - 1)]))), joint.B)));
  const find = (y) => { const t = clamp(y / L, 0, 1) * N, i = Math.min(N - 1, Math.floor(t)); return { p: add(P[i], sub(P[i + 1], P[i]), t - i), M: M[Math.round(t)] }; };
  return {
    a, L, foot: F, knee, hip, planted: !free,
    put(q) { if (q[1] >= L) return joint.put(q); const { p, M: m } = find(q[1]); return add(p, turned(m, [q[0] - a[0], Math.min(0, q[1]), q[2] - a[2]])); },
    turn: (y) => (y >= L ? joint.B : find(y).M),
  };
}

const rows = (M, R) => [0, 1, 2].flatMap((i) => turned(M, [R[3 * i], R[3 * i + 1], R[3 * i + 2]]));

/** Which way a point of a part goes. With more heads, the nearest one counts. */
function joint(s, part, q) {
  if (part === BODY || part === TAIL) return { put: s.joint.put, M: s.joint.B, take: s.joint.take };
  if (part === LEGS) {
    let best = null, d = 1e9;
    for (const g of s.legLines) { const n = Math.hypot(g.a[0] - q[0], g.a[2] - q[2]); if (n < d) (d = n), (best = g); }
    return best;
  }
  const heads = s.allHeads ?? s.heads;
  if (heads.length < 2) return heads[0].joint;
  let best = heads[0].joint, d = 1e9;
  const near = (p, h) => { const n = len(sub(p, q)); if (n < d) (d = n), (best = h.joint); };
  for (const h of heads) { near(h.c, h); for (const t of h.trunks) for (const p of curve(t.p, 20)[0]) near(p, h); for (const e of h.ears) near(e.c, h); for (const t of h.tusks) t.p.forEach((p) => near(p, h)); }
  return best;
}
export const put = (s, part, q, near = q) => (s.posed ? joint(s, part, near).put(q) : [...q]);
export const take = (s, part, q) => (s.posed ? joint(s, part, q).take(q) : [...q]);

/** Carries solids from the straight elephant to the pose. */
export function place(list, s) {
  if (!s.posed) return list;
  return list.flatMap((p) => {
    if (p.u || p.set || p.part === undefined || p.part > 99) return [p];
    if (p.part !== LEGS) { const j = joint(s, p.part, p.c); return [{ ...p, c: j.put(p.c), ...(p.t === CAP ? { e: j.put(p.e) } : { R: rows(j.M, p.R) }) }]; }
    if (p.t === CAP) {
      const j = joint(s, LEGS, p.c[1] < p.e[1] ? p.c : p.e), n = Math.max(p.c[1], p.e[1]) >= j.L && Math.min(p.c[1], p.e[1]) >= j.L ? 1 : clamp(Math.ceil(Math.abs(p.c[1] - p.e[1]) / (j.L * 0.11)), 1, 12);
      const at = (t) => add(p.c, sub(p.e, p.c), t), top = p.c[1] > p.e[1] ? 0 : n - 1;
      return Array.from({ length: n }, (_, i) => ({ ...p, c: j.put(at(i / n)), e: j.put(at((i + 1) / n)), a: p.a + ((p.b - p.a) * i) / n, b: p.a + ((p.b - p.a) * (i + 1)) / n, k: i === top ? p.k : 0 }));
    }
    const j = joint(s, LEGS, p.c), tall = Math.abs(p.R[4]) > 0.85;
    // Tall blocks and columns are cut into pieces that follow the bend.
    const n = !tall ? 1 : (p.t === BOX || p.t === CYL) && p.b > j.L * 0.14 ? Math.ceil(p.b / (j.L * 0.09)) : p.t === GEM && p.b > j.L * 0.4 ? 2 : 1;
    return Array.from({ length: n }, (_, i) => {
      const c = add(p.c, [p.R[3], p.R[4], p.R[5]], n > 1 ? p.b * ((2 * i + 1) / n - 1) * (p.t === GEM ? 0.9 : 1) : 0), b = n > 1 ? (p.t === GEM ? p.b * 0.68 : (p.b / n) * 1.12) : p.b;
      return { ...p, c: j.put(c), R: rows(j.turn(c[1]), p.R), b };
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
