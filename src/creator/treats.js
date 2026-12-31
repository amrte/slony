// Good enough to eat: a bowl of ramen, a wedding cake, an ice-cream sundae.
import { add, sub, unit, cross, random } from './skeleton.js';
import { ell, cap, hoop, upright, axes, cyl } from './styles.js';
import { of, both, tube, loft, lineOf, post } from './nature.js';
import { P, hard, finish } from './beasts.js';
import { wished, flat } from './legends.js';

const Y = [0, 1, 0], Xx = [1, 0, 0], Zz = [0, 0, 1], { sin, cos, PI, min, max, abs, hypot, floor } = Math, TAU = 2 * PI, mixed = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), many = (n, f) => Array.from({ length: n }, (_, i) => f(i)), B = P.body, round = (c) => ({ c, d: Y, u: Xx, v: Zz }), cut = (p) => ({ ...p, op: 1 });
const box = (c, r, part = B, R = [1, 0, 0, 0, 1, 0, 0, 0, 1], q = 0.008) => ({ t: 2, c, R, a: r[0], b: r[1], d: r[2], q, k: 0, part, op: 0 }), spun = (a) => axes([cos(a), 0, sin(a)], Y, [-sin(a), 0, cos(a)]);
const neckTo = (s, from, r) => { const h = s.head.c, S = s.head.s; return loft([[...from, r * 1.1, r * 1.15, r * 1.05], [...mixed(from, h, 0.55), r, r * 1.05, r * 0.95], [h[0] - 0.08 * S, h[1] - 0.01, h[2], 0.28 * S, 0.29 * S, 0.23 * S]], B, 0.05, 12); };


export const TREATS = {
};
