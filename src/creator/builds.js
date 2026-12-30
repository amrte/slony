// Body shapes: all sizes at once. The pose stays as it is.
import { pose, sub, add, len, strideOf } from './skeleton.js';

const NORMAL = { l: 0.78, h: 0.54, w: 0.5, y: 1, belly: 0, chest: 0, head: 1, legs: 0.17, flare: 0, ears: 1, trunk: 1, thick: 1, tusks: 1, bow: 0, tail: 1, fat: 1 };
export const BUILDS = {
  normal: { name: 'Normal' },
  baby: { name: 'Baby', l: 0.58, h: 0.47, w: 0.46, y: 0.74, belly: 0.35, head: 1.22, legs: 0.15, ears: 0.66, trunk: 0.66, thick: 0.9, tusks: 0, tail: 0.7 },
  chubby: { name: 'Chubby', l: 0.8, h: 0.74, w: 0.62, y: 0.98, belly: 0.3, head: 0.95, legs: 0.2, ears: 0.95, trunk: 0.9, thick: 1.15 },
  legs: { name: 'On stilts', l: 0.64, h: 0.4, w: 0.34, y: 2, head: 0.9, legs: 0.085, ears: 1, trunk: 1.7, thick: 0.75, tail: 1.5, fat: 2 },
  ears: { name: 'Huge ears', l: 0.68, h: 0.5, w: 0.46, y: 0.95, head: 1.05, ears: 1.45, trunk: 1.05 },
  long: { name: 'Sausage', l: 1.55, h: 0.42, w: 0.4, y: 0.6, head: 0.84, legs: 0.13, ears: 0.95, trunk: 0.72, thick: 0.85, tail: 1.1, fat: 1.7 },
  trunk: { name: 'Endless trunk', l: 0.7, h: 0.52, w: 0.48, head: 1.05, ears: 0.9, trunk: 2.1, thick: 1.1 },
  mighty: { name: 'Mighty', l: 0.8, h: 0.72, w: 0.58, y: 1.2, chest: 0.7, head: 1.2, legs: 0.2, flare: 0.2, ears: 0.8, trunk: 1.25, thick: 1.15, tusks: 1.9, bow: 0.6 },
  head: { name: 'Big head', l: 0.48, h: 0.4, w: 0.4, y: 0.62, head: 1.55, legs: 0.13, ears: 0.62, trunk: 0.95, thick: 0.9, tail: 0.7 },
};
const long = (p) => p.slice(1).reduce((s, q, i) => s + len(sub(q, p[i])), 0), ROOT = [0.22, -0.2, 0.15];
/** Gives an elephant all these sizes. */
export function sized(d, want) {
  const s = { ...NORMAL, ...want }, p = d.pose, plain = pose(), was = strideOf(p.body, p.body.rest), now = strideOf(s, p.body.rest);
  p.legs.feet = p.legs.feet.map((f) => { const k = f.length > 2 ? 1 : 0; return [(f[0] * now[k]) / was[k], ...f.slice(1)]; });
  Object.assign(p.body, { l: s.l, h: s.h, w: s.w, y: s.y, belly: s.belly, chest: s.chest }); p.head.s = s.head; Object.assign(p.legs, { r: s.legs, flare: s.flare }); p.ears.s = s.ears; p.ears.fat = s.fat;
  const k = (long(plain.trunk.p) * s.trunk) / (long(p.trunk.p) || 1), from = p.trunk.p[0]; p.trunk.p = p.trunk.p.map((q) => add(from, sub(q, from), k)); p.trunk.r = plain.trunk.r.map((r) => r * s.thick);
  p.tusks.on = s.tusks > 0; if (s.tusks) { const g = sub(plain.tusks.tip, ROOT); p.tusks.tip = add(ROOT, g, s.tusks); p.tusks.bow = s.bow; p.tusks.r = plain.tusks.r * (s.tusks > 1.4 ? 1.35 : 1); }
  const t = len(p.tail.tip) || 1; p.tail.tip = p.tail.tip.map((v) => (v / t) * 0.54 * s.tail); return d;
}
/** A mixture of three of them, so far from the last one that it can be seen. */
export function mixed(d, random = Math.random) {
  const keys = Object.keys(BUILDS).filter((k) => k !== 'normal'), was = d.pose, far = (s) => Math.abs(s.l - was.body.l) + Math.abs(s.h - was.body.h) * 1.4 + Math.abs(s.y - was.body.y) * 0.8 + Math.abs(s.head - was.head.s) * 0.7 + Math.abs(s.ears - was.ears.s) * 0.5; let best = null, top = -1;
  for (let i = 0; i < 6; i++) { const three = [0, 1, 2].map(() => ({ ...NORMAL, ...BUILDS[keys[Math.floor(random() * keys.length)]] })), w = [0.62, 0.26, 0.12], s = {}; for (const k of Object.keys(NORMAL)) { const v = three.reduce((a, b, j) => a + b[k] * w[j], 0); s[k] = ['belly', 'chest', 'flare', 'bow'].includes(k) ? v : v * (0.9 + 0.2 * random()); } s.tusks = three[0].tusks ? s.tusks : 0; const f = far(s); if (f > top) (top = f), (best = s); }
  return sized(d, best);
}
