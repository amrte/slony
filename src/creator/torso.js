// A whole elephant for things to grow into: rump, belly, chest, a thick neck, four legs and a tail, in one skin.
// The rule: a thing is the elephant's own body. Never a box with a head on a pipe.
import { sub, unit, add } from './skeleton.js';
import { loft, tube, beast, of } from './nature.js';
import { P } from './beasts.js';
import { along, legged } from './dinos.js';

/** Where along the body a given x lies, as a share of its length. */
export const uAt = (L, x) => { const n = L.nodes, m = n.length - 1; if (x <= n[0][0]) return 0; for (let i = 0; i < m; i++) if (n[i][0] <= x && n[i + 1][0] > x) return (i + (x - n[i][0]) / (n[i + 1][0] - n[i][0])) / m; return 1; };
/** A finished scene made smaller about a point, and moved to another. */
export const shrink = (list, k, o, to = o) => list.map((p) => { const m = (q) => q && q.map((v, i) => to[i] + (v - o[i]) * k), z = { ...p, c: m(p.c), a: p.a * k, b: p.b * k }; if (p.e) z.e = m(p.e); if (p.d !== undefined) z.d = p.d * k; if (p.q) z.q = p.q * k; if (p.k) z.k = p.k * k; return z; });
/** fat: how round the belly is; wide: how broad; tall: how high the back; step: stride; tail: false leaves it out. */
export function torso(s, coat, { fat = 1, wide = 1, tall = 0, step = 0.1, leg = 1, tail = true, foot = 'toes', grain = 0.3 } = {}) {
  const X = s.core.c[0], h = s.head.c, S = s.head.s, y = 0.82 + tall, r = (v) => v * fat, w = (v) => v * wide;
  const body = loft([[X - 0.79, y - 0.0, 0, r(0.05), r(0.06), w(0.05)], [X - 0.74, y - 0.03, 0, r(0.14), r(0.19), w(0.15)], [X - 0.6, y - 0.02, 0, r(0.25), r(0.305), w(0.265)], [X - 0.28, y, 0, r(0.31), r(0.36), w(0.33)], [X + 0.08, y + 0.02, 0, r(0.31), r(0.36), w(0.33)], [X + 0.38, y + 0.05, 0, r(0.27), r(0.31), w(0.29)], [h[0] - 0.24 * S, h[1] - 0.06, 0, 0.29 * S, 0.31 * S, 0.27 * S], [h[0] - 0.1 * S, h[1] - 0.02, 0, 0.26 * S, 0.28 * S, 0.23 * S]], P.body, 0, 48);
  const walk = beast(X, { kind: coat, foot, z: [0.215 * wide, 0.215 * wide], step, line: [[-0.5, 0.7, 0.1, 0.1, 0.1], [0, 0.8, 0.1, 0.1, 0.1], [0.4, 0.85, 0.1, 0.1, 0.1]], front: { x: 0.3, st: [[0, 0.76, 0.18, 0.18, 0.15], [0, 0.48, 0.135, 0.135, 0.125], [0, 0.25, 0.118, 0.118, 0.115], [0, 0.11, 0.12, 0.116, 0.118], [0.02, 0.04, 0.135, 0.116, 0.13]].map((q) => [q[0], q[1], ...q.slice(2).map((v) => v * leg)]) }, hind: { x: -0.5, st: [[0, 0.74, 0.2, 0.2, 0.16], [0.04, 0.46, 0.14, 0.14, 0.13], [0, 0.25, 0.118, 0.118, 0.115], [-0.01, 0.11, 0.12, 0.116, 0.118], [0.02, 0.04, 0.135, 0.116, 0.13]].map((q) => [q[0], q[1], ...q.slice(2).map((v) => v * leg)]) } });
  const end = [X - 0.78, y + 0.06, 0], tailing = tail ? tube([add(end, [0.08, 0, 0]), add(end, [-0.08, -0.06, 0.01]), add(end, [-0.13, -0.3, 0.03]), add(end, [-0.08, -0.46, 0.05])], [0.052, 0.038, 0.03, 0.025], 18, P.tail, 0.02) : [];
  void unit; void sub; void of;
  return { X, y, body, end, groups: [{ before: [body, ...tailing], after: [], post: along(body, coat, grain) }, ...legged(walk, coat, 0.14)], late: walk.late };
}
/** A trunk bent along a way in space; the points of the way are spread evenly over it. */
export const shape = (line, way) => { const n = line.length - 1, m = way.length - 1; return line.map((q, i) => { const u = (i / n) * m, k = Math.min(m - 1, Math.floor(u)), t = u - k; return [way[k][0] + (way[k + 1][0] - way[k][0]) * t, way[k][1] + (way[k + 1][1] - way[k][1]) * t, q[2]]; }); };
