// Is there air around the trunk? Asked when a pose or another body shape is chosen: chest, legs and tusks differ from elephant to elephant.
import { plan } from './plan.js';
import { limbsOf } from './limbs.js';
import { ALL } from './extras.js';
import { fresh } from './fresh.js';
import { measureAir } from './poses.js';

const TRUNK = ALL.indexOf('trunk'), BODY = ALL.indexOf('body'), LEGS = ALL.indexOf('legs');
const spots = (l, k) => l.nodes.slice(0, -1).flatMap((a, i) => Array.from({ length: k }, (_, j) => { const t = j / k, b = l.nodes[i + 1]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, l.rad[i] + (l.rad[i + 1] - l.rad[i]) * t, l.run[i] + (l.run[i + 1] - l.run[i]) * t]; }));
/** The least distance from the trunk to anything it should not touch; below 0 it is inside. Measured on the natural elephant in the same pose. */
export function trunkAir(d) {
  const pose = { ...d.pose, ears: { ...d.pose.ears, free: [[0.8, 0], [0.8, 0]] } }, L = limbsOf(plan({ ...fresh(), pose, style: 'natural', base: false })), T = L.find((l) => l.part === TRUNK && l.nodes);
  if (!T) return 9;
  const t = spots(T, 2), low = t.filter((q) => q[4] > 0.42 * T.long); let least = 9;
  const near = (q, r) => { for (const a of low) least = Math.min(least, Math.hypot(a[0] - q[0], a[1] - q[1], a[2] - q[2]) - a[3] - r); };
  for (const l of L) { if (l.tusk) for (const k of [0, 0.5, 1]) near(l.tusk.c.map((v, i) => v + (l.tusk.e[i] - v) * k), l.tusk.a); else if (l.nodes && (l.part === LEGS || (l.part === BODY && l.rad.some((v) => v > 0.12)))) for (const q of spots(l, 2)) near(q, q[3]); }
  // Itself: only places so far apart along the trunk that they would not touch if it hung straight
  for (const a of t) for (const b of t) if (b[4] - a[4] > 1.7 * (a[3] + b[3]) + 0.06) least = Math.min(least, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - a[3] - b[3]);
  return least;
}
measureAir(trunkAir);
