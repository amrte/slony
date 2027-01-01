// Ready poses, which work in every style. Angles are in degrees and directions are those of the room, so that they can be read:
// x is ahead, y is up, z is towards you. Sizes stay those of the elephant that takes the pose.
import { TRUNKS, pose, sub, add, len, strideOf } from './skeleton.js';
import { bodyTurn, headTurn, turned, flipped } from './posing.js';

const shape = (name) => TRUNKS[name].map((q) => sub(q, TRUNKS[name][0]));
export const CURVES = {
  down: shape('down'), up: shape('up'), forward: shape('forward'), curled: shape('curled'), back: shape('back'),
  high: [[0, 0, 0], [0.28, 0.08, 0], [0.42, 0.42, 0], [0.42, 0.82, 0], [0.4, 1.18, 0], [0.52, 1.44, 0]],
  ground: [[0, 0, 0], [0.3, -0.22, 0], [0.4, -0.62, 0], [0.5, -1.0, 0], [0.78, -1.14, 0], [1.08, -1.14, 0]],
  mouth: [[0, 0, 0], [0.32, -0.16, 0], [0.46, -0.52, 0], [0.34, -0.84, 0], [0.1, -0.78, 0], [0.02, -0.52, 0]],
  sniff: [[0, 0, 0], [0.3, -0.18, 0], [0.42, -0.54, 0], [0.62, -0.72, 0], [0.84, -0.56, 0], [0.86, -0.28, 0]],
  reach: [[0, 0, 0], [0.38, -0.12, 0], [0.64, -0.42, 0], [0.92, -0.56, 0], [1.14, -0.38, 0], [1.14, -0.1, 0]],
  swan: [[0, 0, 0], [0.32, -0.12, 0], [0.5, 0.12, 0], [0.42, 0.44, 0], [0.6, 0.68, 0], [0.86, 0.6, 0]],
  swing: [[0, 0, 0], [0.26, -0.18, 0.08], [0.36, -0.54, 0.26], [0.36, -0.84, 0.5], [0.42, -0.98, 0.8], [0.54, -0.86, 1.04]],
  wave: [[0, 0, 0], [0.28, -0.12, 0.08], [0.46, -0.14, 0.36], [0.5, 0.12, 0.6], [0.44, 0.46, 0.66], [0.6, 0.72, 0.62]],
  rest: [[0, 0, 0], [0.28, -0.12, 0.1], [0.46, -0.3, 0.38], [0.42, -0.42, 0.74], [0.18, -0.44, 1.0], [-0.08, -0.4, 1.02]],
};

// feet: front left, front right, back left, back right. Two numbers stand on the floor below the hip, three hang from it.
// look: how high the head looks, whatever the body does.
export const POSES = {
  standing: { name: 'Standing' },
  walking: { name: 'Walking', curl: 0.12, look: 3, turn: 6, trunk: 'swing', feet: [[0.3, 0], [-0.24, 0, -0.6], [-0.24, 0], [0.26, 0]], tail: [-0.24, -0.45, -0.12] },
  charging: { name: 'Charging', arch: 0.15, pitch: 5, up: 0.04, look: -4, trunk: 'forward', ears: [1.7, 0.02], feet: [[0.52, 0, -0.42], [0.06, 0], [-0.5, 0], [0.3, 0]], tail: [-0.44, 0.22, 0] },
  trumpeting: { name: 'Trumpeting', arch: -0.2, pitch: 7, up: 0.03, look: 28, trunk: 'up', ears: [1.5, 0.05], feet: [[0.34, 0, -0.34], [0.06, 0], [-0.08, 0], [0.14, 0]], tail: [-0.36, 0.12, 0] },
  proud: { name: 'Proud', arch: -0.25, pitch: 8, up: 0.03, look: 20, trunk: 'swan', ears: [1.15, 0.03], feet: [[0.05, 0], [0.05, 0], [-0.18, 0], [-0.18, 0]], tail: [-0.32, -0.2, 0] },
  back: { name: 'Looking back', curl: 0.85, turn: 62, look: 3, tilt: -4, trunk: 'down', ears: [1.45, 0, 0.5], feet: [[0.04, 0.02], [0.12, 0], [-0.02, 0.04], [0.1, 0]], tail: [-0.2, -0.45, 0.14] },
  listening: { name: 'Listening', turn: 30, tilt: 16, look: 8, trunk: 'sniff', ears: [1.8, 0.06], feet: [[0.12, 0], [-0.06, 0], [0, 0], [0.1, 0]] },
  waving: { name: 'Waving hello', turn: 46, look: 10, trunk: 'wave', ears: [1.35, 0.03], feet: [[0.1, 0.05], [-0.05, 0], [-0.08, 0], [0.12, 0]], tail: [-0.3, -0.1, 0.2] },
  grazing: { name: 'Grazing', arch: 0.2, pitch: -7, up: -0.04, look: -22, trunk: 'ground', ears: [0.7, 0], feet: [[0.2, 0], [-0.12, 0], [0.04, 0], [-0.1, 0]] },
  drinking: { name: 'Drinking', look: 14, trunk: 'mouth', ears: [0.75, 0], feet: [[0.08, 0], [0.14, 0], [0, 0], [-0.1, 0]] },
  shower: { name: 'Taking a shower', pitch: 4, look: 22, trunk: 'back', ears: [1.2, 0], feet: [[0.06, 0.04], [-0.1, 0.04], [0, 0.04], [0.1, 0.04]], tail: [-0.3, 0.05, 0.1] },
  shaking: { name: 'Shaking its ears', turn: -24, tilt: -20, look: -4, trunk: 'swing', ears: [1.9, 0.08], feet: [[0.06, 0.12], [0.06, 0.12], [-0.04, 0.12], [-0.04, 0.12]], tail: [-0.34, -0.1, 0.22] },
  shy: { name: 'Shy', arch: 0.5, pitch: -6, up: -0.2, look: -24, turn: -18, trunk: 'mouth', ears: [0.3, 0], feet: [[-0.08, -0.05], [-0.08, -0.05], [0.16, -0.05], [0.16, -0.05]], tail: [0.02, -0.42, 0] },
  stretching: { name: 'Stretching', arch: -0.35, up: -0.16, look: 8, trunk: 'forward', ears: [0.6, 0], feet: [[0.5, 0], [0.42, 0], [-0.5, 0], [-0.42, 0]], tail: [-0.46, 0.06, 0] },
  bowing: { name: 'Bowing', arch: -0.35, pitch: -25, up: -0.24, look: -6, trunk: 'forward', ears: [1.0, 0], feet: [[0.62, 0], [0.62, 0], [-0.04, 0], [-0.04, 0]], tail: [-0.26, 0.42, 0] },
  kneeling: { name: 'Kneeling', pitch: -19, up: -0.19, look: 12, trunk: 'sniff', ears: [1.05, 0], feet: [[-0.44, -0.03], [-0.44, -0.03], [-0.19, 0.07], [-0.19, 0.07]], tail: [-0.24, -0.3, 0] },
  sitting: { name: 'Sitting', arch: 0.35, rest: true, pitch: 58, look: 4, trunk: 'reach', ears: [1.0, 0], feet: [[0.14, -0.03], [0.08, -0.03], [0.24, 0.5], [0.24, 0.5]], tail: [-0.44, 0.0, 0.14] },
  begging: { name: 'Sitting up', arch: 0.25, rest: true, pitch: 66, look: 16, trunk: 'up', ears: [1.3, 0], feet: [[0.5, 0, -0.24], [0.44, 0, -0.4], [0.62, 0.16], [0.62, 0.16]], tail: [-0.5, -0.1, 0] },
  teddy: { name: 'Teddy bear', arch: 0.45, rest: true, pitch: 80, look: 9, tilt: 8, trunk: 'swan', ears: [1.55, 0.04], feet: [[0.42, 0.1, -0.24], [0.42, 0.1, -0.24], [0.7, 0.4], [0.7, 0.4]], tail: [-0.4, -0.1, 0] },
  lounging: { name: 'Lounging', arch: 0.2, curl: 0.35, rest: true, pitch: 24, roll: -30, look: 12, turn: 34, tilt: -8, trunk: 'swan', ears: [1.2, 0], feet: [[0.39, 0.43], [0.33, 0.42], [0.23, 0.56], [0.59, 0.28]], tail: [-0.44, -0.1, 0.1] },
  lying: { name: 'Lying down', rest: true, pitch: 5, look: 8, trunk: 'ground', ears: [0.95, 0], feet: [[0.72, -0.02], [0.64, -0.02], [0.38, 0.24], [0.38, 0.24]], tail: [-0.44, -0.2, 0.16] },
  sleeping: { name: 'Asleep', curl: 0.4, rest: true, roll: -80, trunk: 'rest', ears: [0.4, 0], feet: [[-0.01, 0.62, -0.25], [0.21, 0.7, -0.04], [-0.27, 0.63, -0.36], [0.19, 0.55, -0.06]], tail: [-0.34, -0.2, 0.34] },
  rolling: { name: 'On its back', rest: true, roll: 164, nod: 10, trunk: 'up', ears: [1.1, 0], feet: [[0.22, 0.1, 0.56], [0.06, 0.04, 0.66], [-0.12, 0.1, 0.62], [0.12, 0.04, 0.5]], tail: [-0.44, 0.1, 0.1] },
  rearing: { name: 'Rearing up', pitch: 58, up: 0.2, look: 22, trunk: 'up', ears: [1.45, 0.03], feet: [[0.44, 0, -0.16], [0.34, 0, -0.38], [0.14, 0.04], [0.02, 0.04]], tail: [-0.34, -0.62, 0] },
  reaching: { name: 'Reaching for leaves', arch: -0.3, pitch: 74, up: 0.26, look: 48, trunk: 'high', ears: [0.7, 0], feet: [[0.46, 0.1, -0.12], [0.38, 0.1, -0.32], [0.1, 0.05], [-0.04, 0.05]], tail: [-0.3, -0.66, 0] },
  handstand: { name: 'Handstand', arch: -0.35, pitch: -60, up: 0.2, look: 6, trunk: 'ground', ears: [1.2, 0], feet: [[0.04, 0.05], [-0.06, 0.05], [-0.36, 0, 0.46], [-0.06, 0, 0.6]], tail: [-0.12, 0.5, 0] },
  leaping: { name: 'Leaping', arch: -0.3, pitch: 26, up: 0.24, look: 10, trunk: 'forward', ears: [0.4, 0.04], feet: [[0.6, 0, -0.2], [0.5, 0, -0.38], [-0.46, 0], [-0.34, 0]], tail: [-0.48, 0.2, 0] },
  marching: { name: 'Marching', pitch: 3, look: 14, trunk: 'swan', ears: [1.0, 0], feet: [[0.44, 0, -0.2], [0, 0], [0.04, 0], [-0.3, 0]], tail: [-0.36, 0.1, 0] },
  dancing: { name: 'Dancing', curl: 0.3, pitch: 8, roll: 9, up: 0.04, look: 14, turn: 26, tilt: 14, trunk: 'wave', ears: [1.6, 0.04], feet: [[0.36, 0.22, -0.3], [0.04, 0.1], [0, 0.06], [-0.4, 0.1, -0.44]], tail: [-0.34, 0.3, 0.12] },
  ballet: { name: 'Ballet', pitch: -14, up: 0.05, look: 18, trunk: 'forward', ears: [1.3, 0.02], feet: [[0.06, -0.12], [0.56, 0, -0.1], [-0.68, 0.04, 0.02], [0.08, -0.14]], tail: [-0.36, 0.32, 0] },
  tipsy: { name: 'Tipsy', curl: -0.35, roll: 13, up: -0.05, look: 6, turn: 20, tilt: -28, trunk: 'swing', ears: [0.85, -0.05], feet: [[0.22, 0.3], [-0.16, -0.1], [-0.12, 0.26], [0.18, 0.02]], tail: [-0.3, -0.2, -0.3] },
};

const rad = Math.PI / 180;
const long = (p) => p.slice(1).reduce((n, q, i) => n + len(sub(q, p[i])), 0);
const DOWN = long(CURVES.down);

/** Bends the trunk into one of the curves (or into points of your own), seen from the room. Its length stays. */
export function bendTrunk(p, name) {
  const back = flipped(headTurn(p)), lift = flipped(bodyTurn(p)), from = p.trunk.p[0], c = Array.isArray(name) ? name : CURVES[name], k = long(p.trunk.p) / long(c);
  // A trunk hangs in front of the face: when the head turns, a curve without a side of its own turns along
  const w = c.every((q) => !q[2]) ? (p.head.turn ?? 0) : 0, along = (q) => [q[0] * Math.cos(w), q[1], q[0] * Math.sin(w) + (q[2] ?? 0)];
  p.trunk.p = c.map((q) => add(from, turned(back, turned(lift, along(q))), k));
}

let air = null;
/** air.js tells how much room a trunk has. It needs whole elephants, and those need the poses, so it registers here. */
export const measureAir = (f) => { air = f; };
const PLAIN = pose(), sum = (p) => p.trunk.p.flat().map((v) => v.toFixed(3)).join();
const usual = (p) => ['l', 'h', 'w', 'y'].every((k) => Math.abs(p.body[k] - PLAIN.body[k]) < 0.02) && Math.abs(p.head.s - PLAIN.head.s) < 0.02 && Math.abs(long(p.trunk.p) - DOWN) < 0.05 && !p.body.belly && !p.body.chest;
/** On another body the curve of a pose may end in the chest or in a tusk. Then it opens step by step, only as far as it must. */
function free(d, name) {
  const p = d.pose; bendTrunk(p, name);
  if (air && !usual(p)) {
    let best = [air(d), p.trunk.p];
    search: for (const to of ['reach', 'forward', 'up']) for (const t of [0.15, 0.3, 0.45, 0.6, 0.8, 1]) { if (best[0] >= 0.015) break search; bendTrunk(p, CURVES[name].map((q, i) => q.map((v, a) => v + (CURVES[to][i][a] - v) * t))); const a = air(d); if (a > best[0]) best = [a, p.trunk.p]; }
    p.trunk.p = best[1];
  }
}
/** Where the feet of this pose go on this body. */
function stance(p) {
  const q = POSES[p.id] ?? POSES.standing, { rest, roll = 0, y } = { ...q, y: p.body.y }, step = strideOf(p.body, rest), side = roll ? () => 1 : (i) => (i % 2 ? -1 : 1), far = p.id === 'lying' ? Math.max(0, y - 1.2) : 0;
  // Without a roll, sideways means outwards for both feet of a pair. Very long legs lie stretched out, or they would not fold beside each other.
  return (q.feet ?? pose().legs.feet).map((f, i) => [f[0] * step[f.length > 2 ? 1 : 0] + far * (i < 2 ? 1.15 : -0.14), (f[1] + (i > 1 ? 0.33 * far : 0)) * side(i) || 0, ...f.slice(2)]);
}
const steps = (p) => p.legs.feet.flat().map((v) => v.toFixed(3)).join();
/** The feet again for another body, if nobody moved them by hand; else their steps are only made to fit. */
export function refoot(d, was, now) {
  const p = d.pose, [, flip, , sum4] = p.trunk.auto ?? [];
  if (sum4 !== undefined && sum4 === steps(p) + '' && p.id) { p.legs.feet = stance(p); if (flip) p.legs.feet = [1, 0, 3, 2].map((i) => [p.legs.feet[i][0], -p.legs.feet[i][1] || 0, ...p.legs.feet[i].slice(2)]); p.trunk.auto[3] = steps(p); return; }
  p.legs.feet = p.legs.feet.map((f) => { const k = f.length > 2 ? 1 : 0; return [(f[0] * now[k]) / was[k], ...f.slice(1)]; });
}
/** Is the trunk still as the pose bent it, or did somebody bend it by hand? */
export const untouched = (p) => p.trunk.auto?.[2] === sum(p);
/** Bends it again for another body. */
export function rebend(d) {
  const p = d.pose, [name, flip] = p.trunk.auto; if (!CURVES[name]) return d;
  if (flip) mirror(d); free(d, name); if (flip) mirror(d); p.trunk.auto = [name, flip, sum(p), p.trunk.auto[3]]; return d;
}
/** Gives a stored pose (d.pose) another posture and leaves the sizes alone. `flip` swaps left and right. */
export function strike(d, id, flip = false) {
  const q = POSES[id] ?? POSES.standing, p = d.pose, plain = pose();
  p.id = id;
  const { pitch = 0, roll = 0, up = 0, rest = false, turn = 0, tilt = 0, arch = 0, curl = 0 } = q;
  Object.assign(p.body, { pitch: pitch * rad, roll: roll * rad, up, rest, arch, curl });
  Object.assign(p.head, { nod: (q.nod ?? (q.look ?? 0) - pitch) * rad + Math.atan(0.9 * arch), // a round back also lowers the head
    turn: turn * rad, tilt: tilt * rad });
  p.legs.feet = stance(p);
  p.ears.spread = q.ears?.[0] ?? plain.ears.spread;
  p.ears.lift = q.ears?.[1] ?? 0;
  p.ears.apart = q.ears?.[2] ?? 0; // one ear further open than the other
  p.tail.tip = turned(flipped(bodyTurn(p)), q.tail ?? plain.tail.tip);
  free(d, q.trunk ?? 'down');
  if (flip) mirror(d);
  p.trunk.auto = [q.trunk ?? 'down', flip ? 1 : 0, sum(p), steps(p)];
  d.base = d.base === true ? true : 'auto';
  return d;
}

/** Swaps left and right. */
export function mirror(d) {
  const p = d.pose, f = p.legs.feet, z = (q) => [q[0], q[1], -q[2]];
  for (const [part, k] of [['ears', 'apart'], ['body', 'roll'], ['body', 'curl'], ['head', 'turn'], ['head', 'tilt']]) p[part][k] = -(p[part][k] ?? 0);
  p.legs.feet = [f[1], f[0], f[3], f[2]].map((q) => [q[0], -q[1], ...q.slice(2)]);
  p.trunk.p = p.trunk.p.map(z);
  p.tail.tip = z(p.tail.tip);
  return d;
}

/** The same pose, held a little differently. */
export function vary(d, amount = 1) {
  const p = d.pose, by = (k) => (Math.random() + Math.random() - 1) * k * amount;
  const { body: b, head: h } = p;
  b.arch = Math.max(-1, Math.min(1, (b.arch ?? 0) + by(0.2))); b.curl = Math.max(-1, Math.min(1, (b.curl ?? 0) + by(0.3)));
  if (b.pitch || b.roll) (b.pitch += by(0.16)), (b.roll += by(0.14));
  h.nod = (h.nod ?? 0) + by(0.3); h.turn = (h.turn ?? 0) + by(0.5); h.tilt = (h.tilt ?? 0) + by(0.25);
  p.legs.feet = p.legs.feet.map((f) => [f[0] + by(0.16), f[1] + by(0.08), ...(f.length > 2 ? [f[2] + by(0.14)] : [])]);
  let run = [0, 0, 0];
  p.trunk.p = p.trunk.p.map((q, i) => (i ? ((run = run.map((v) => v + by(0.12))), q.map((v, a) => v + run[a])) : q));
  p.tail.tip = p.tail.tip.map((v) => v + by(0.16));
  p.ears.spread = Math.min(1.9, Math.max(0.2, p.ears.spread + by(0.3)));
  return d;
}
