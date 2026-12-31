// Creatures of legend and wonders of nature with the head of an elephant. Many of them glow by themselves.
// own: the controls of one creature. A pick has names, a range has [name, least, most, usual, ends].
import { add, sub, unit, cross, len, curve, random } from './skeleton.js';
import { ell, cap, hoop, upright, axes, cyl } from './styles.js';
import { LEAVES } from './solids.js';
import { of, both, seq, tube, loft, sheet, lineOf, post, skin, on, beast } from './nature.js';
import { P, hard, finish } from './beasts.js';
import { quill, fix, plumed, leg } from './birds.js';

const Y = [0, 1, 0], { sin, cos, PI, min, max, abs, hypot } = Math, mixed = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** What the controls say, for one creature. */
export const wished = (doc, id, own) => Object.fromEntries(Object.entries(own).map(([k, v]) => [k, doc?.idea?.own?.[id]?.[k] ?? (v.pick ? Object.keys(v.pick)[0] : v.range[2])]));
/** Its controls set by chance: never quite at the ends, so that it stays a good one. */
export const byChance = (own) => Object.fromEntries(Object.entries(own ?? {}).map(([k, v]) => [k, v.pick ? Object.keys(v.pick)[Math.floor(Math.random() * Object.keys(v.pick).length)] : +(v.range[0] + (v.range[1] - v.range[0]) * (0.18 + 0.68 * Math.random())).toFixed(2)]));
/** A sheet that keeps to the frame it is given: x where it points, y across, both made square. */
export const flat = (leaf, c, x, y, long, part, o = {}) => { const X = unit(x), V = unit(add(y, X, -dot(y, X))); return { ...sheet(leaf, c, X, V, long, part, o), R: [...X, ...V, ...cross(X, V)] }; };
/** The frame at the tip of the trunk. */
export const tipOf = (s, t = s.trunk) => { const a = t.p.at(-1), g = unit(sub(a, t.p.at(-2))), z = abs(g[2]) > 0.85 ? [1, 0, 0] : [0, 0, 1], side = unit(add(z, g, -dot(z, g))), up = cross(side, g); return { a, g, side, up: up[1] < 0 ? up.map((v) => -v) : up, r: t.r.at(-1) }; };
/** A place on the head, as the head itself counts: forwards, up, to the side. */
export const onHead = (s, n = s.head) => { const z = cross(n.fwd, Y); return (x, y, k = 0) => add(add(add(n.c, n.fwd, x * n.s), [0, y * n.s, 0]), z, k * n.s); };

// A wing of skin: arm, four long fingers, and the edge that hangs between them
const FINGERS = [[1.06, 0.4], [1.04, -0.12], [0.8, -0.56], [0.46, -0.74]], WRIST = [0.46, 0.5], ELBOW = [0.24, 0.24], HIP = [0.02, -0.62];
LEAVES.drakewing = (() => {
  const l = [[0, 0.1]], arc = (a, b, c, n) => { for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; l.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]); } };
  arc([0, 0.1], ELBOW, [0.1, 0.2], 5); arc(ELBOW, WRIST, [0.33, 0.4], 6); arc(WRIST, FINGERS[0], [0.82, 0.56], 10);
  const inward = (a, b, k) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return m.map((v, i) => v + (WRIST[i] - v) * k); };
  arc(FINGERS[0], FINGERS[1], inward(FINGERS[0], FINGERS[1], 0.42), 9); arc(FINGERS[1], FINGERS[2], inward(FINGERS[1], FINGERS[2], 0.42), 9); arc(FINGERS[2], FINGERS[3], inward(FINGERS[2], FINGERS[3], 0.4), 8); arc(FINGERS[3], HIP, inward(FINGERS[3], HIP, 0.36), 8);
  return l;
})();
LEAVES.thorn = [[0, 0.3], [0.2, 0.25], [0.45, 0.14], [0.75, 0.0], [1, -0.18], [0.78, -0.2], [0.5, -0.24], [0.25, -0.3], [0, -0.36]];
LEAVES.flamefeather = [[0, 0.02], [0.1, 0.06], [0.28, 0.115], [0.5, 0.14], [0.68, 0.12], [0.82, 0.07], [0.93, 0.05], [1.0, 0.075], [0.97, 0.01], [0.9, -0.045], [0.76, -0.1], [0.58, -0.135], [0.36, -0.125], [0.16, -0.075], [0, -0.02]];
LEAVES.spade = [[0, 0.04], [0.12, 0.08], [0.2, 0.3], [0.36, 0.26], [0.6, 0.17], [0.82, 0.07], [1, 0], [0.82, -0.07], [0.6, -0.17], [0.36, -0.26], [0.2, -0.3], [0.12, -0.08], [0, -0.04]];

/** c: the shoulder; out: along the wing; fore: towards the head. */
function drakeWing(e, c, out, fore, k, coat) {
  const w = flat('drakewing', c, out, fore, k, P.wings, { thick: 0.0145, cup: 0.12 * e, bow: -0.16 * e }), R = w.R, at = (u, v, h = 0) => { const q = (0.12 * v * v - 0.16 * u * u) * e + h * e; return add(add(add(c, R.slice(0, 3), u * k), R.slice(3, 6), v * k), R.slice(6), q * k); };
  const line = (l, r, n) => tube(l.map((q) => at(...q)), r, n, P.wings, 0.012), finger = ([u, v], i) => { const m = [(WRIST[0] + u) / 2 + 0.03 * (v - WRIST[1]), (WRIST[1] + v) / 2 + 0.05 * (1 - i * 0.2)]; return line([WRIST, m, [u, v]], [0.026, 0.02, 0.0125].map((r) => r * min(1.1, 0.4 + k * 0.6)), 14); };
  const arm = [...line([[-0.03, -0.02], [0.08, 0.13], ELBOW, [0.36, 0.41], WRIST], [0.085, 0.078, 0.05, 0.05, 0.036].map((r) => r * min(1.15, 0.35 + k * 0.7)), 22), ...FINGERS.flatMap(finger)];
  const claw = hard(of('drakehorn', tube([at(...WRIST), at(WRIST[0] + 0.02, WRIST[1] + 0.09), at(WRIST[0] + 0.09, WRIST[1] + 0.13)], [0.026, 0.018, 0.0085], 8, P.wings), FINGERS.map((f) => cap(at(...f), at(f[0] + (f[0] - WRIST[0]) * 0.07, f[1] + (f[1] - WRIST[1]) * 0.07), 0.013, 0.0075, P.wings))));
  return { skin: { before: [{ ...w, set: true, k: 0.012 }], after: [], post: post(`${coat}wing`, { c, d: R.slice(6), u: R.slice(0, 3), v: R.slice(3, 6), point: true, flat: true }, k) }, arm: { before: arm, after: [], post: post(coat, lineOf([at(0, 0), at(...ELBOW), at(...WRIST), at(...FINGERS[0])], 30), 0.07) }, claw };
}

/** Tongues of flame out of one place: thin at the root, full, then a point that licks upwards. */
export function flames(a, g, up, side, long, r, part, { n = 9, seed = 1, tones = ['flamegold', 'flameorange', 'flamered'], fine = 26 } = {}) {
  const l = [], next = random(`fire${seed}`);
  const tongue = (from, lean, turn, L, w, tone, twist) => { const m = 12, q = Array.from({ length: m + 1 }, (_, i) => { const u = i / m, s = 0.075 * L * sin(u * 6.5 + twist) * u; return add(add(add(from, g, L * u * (1 - 0.12 * u * abs(turn))), up, lean * L * u ** 1.6 + s), side, turn * L * u ** 0.8 * (1 - 0.35 * u) + s * 0.8); }), f = (u) => max(0.0095, w * 1.75 * (u + 0.05) ** 0.45 * (1 - u) ** 1.05); l.push(...of(tone, { ...loft(q.map((v, i) => [...v, f(i / m), f(i / m), f(i / m) * 0.86]), part, 0, fine), k: 0.012 })); };
  tongue(a, 0.1, 0, long, r * 1.25, tones[0], 0); tongue(add(a, up, r * 0.3), 0.32, 0.1, long * 0.78, r * 1.0, tones[0], 2);
  for (let i = 0; i < n; i++) { const w = (i / n) * 2 * PI + next(), c = cos(w), q = sin(w), L = long * (0.42 + 0.5 * next()); tongue(add(add(a, up, r * 0.55 * c), side, r * 0.55 * q), 0.18 + 0.32 * c + 0.2 * next(), 0.42 * q, L, r * (0.55 + 0.35 * next()), tones[1 + (i % 2)], next() * 6); }
  return hard(l);
}

const DRAGON = { colour: { name: 'Scales', pick: { red: 'Red and gold', green: 'Emerald', blue: 'Ice blue', black: 'Black and ember', white: 'Pearl' } }, wings: { name: 'Wings', range: [0.35, 1.25, 1, ['Hatchling', 'Lord of the sky']] }, up: { name: 'Wings raised', range: [0, 1, 0.7, ['Level', 'High']] }, thorns: { name: 'Thorns', range: [0, 2, 1, ['Smooth', 'Bristling']] }, fire: { name: 'Fire from the trunk', range: [0, 1.4, 0.8, ['None', 'A blaze']] } };

const PHOENIX = { colour: { name: 'Fire', pick: { fire: 'Red and gold', blue: 'Blue flame', violet: 'Violet', green: 'Green flame' } }, wings: { name: 'Wings', range: [0.5, 1.25, 1, ['Small', 'Mighty']] }, up: { name: 'Wings raised', range: [0, 1, 0.65, ['Spread', 'High']] }, train: { name: 'Tail feathers', range: [0.35, 1.3, 1, ['Short', 'A long train']] }, nest: { name: 'Burning nest', range: [0, 1, 0.6, ['Embers only', 'Ablaze']] } };
/** A wing of flame feathers: three rows of coverts, then long ones that open like fingers and lick upwards. */
function flameWing(e, A, B, C, k) {
  const bone = (t) => (t < 0.45 ? mixed(A, B, t / 0.45) : mixed(B, C, (t - 0.45) / 0.55)), l = [...tube([A, B, C], [0.082 * k, 0.054 * k, 0.022 * k], 24, P.wings, 0.03)];
  for (let r = 3; r >= 0; r--) { const n = [16, 17, 17, 16][r]; for (let i = 0; i < n; i++) { const t = i / (n - 1), a = t < 0.45 ? 0 : ((t - 0.45) / 0.55) ** 1.15, q = add(bone(0.03 + 0.96 * t), [0.03 - 0.022 * r, 0.05 - 0.026 * r, -0.026 * e], k), d = unit([-1 + 0.9 * a, -0.42 + 1.05 * a, (0.1 + 1.1 * a) * e]), L = [0.15, 0.25, 0.4 + 0.1 * a, 0.64 + 0.36 * a * (1 - 0.45 * a) + 0.05 * (i % 2)][r] * k, long = r > 1; l.push(fix({ ...sheet(long ? 'flamefeather' : 'feather', q, d, Y, L, P.wings, { thick: 0.0125, wide: long ? 0.98 : 1.15, cup: 0.4, bow: long ? 0.1 + 0.16 * a : -0.05, quill: 0.02 }), R: [...d, ...Y, ...unit([0.12, 0.9, -0.55 * e])] })); } }
  return l;
}
/** A long plume that hangs down and lifts its burning end again: a spine, small flames on both sides, an eye at the end. */
function plume(p, r, k, part, seed) {
  const [c, w] = curve(p, 34, r), m = c.length - 1, l = c.slice(1).map((q, i) => cap(c[i], q, w[i], w[i + 1], part, 0.004)), next = random(`plume${seed}`);
  for (let i = 7; i < m; i += 1) { const g = unit(sub(c[min(m, i + 1)], c[i - 1])), z = unit(cross(g, abs(g[1]) > 0.9 ? [1, 0, 0] : Y)), u = i / m, L = k * (0.07 + 0.13 * sin(PI * min(1, u * 0.86 + 0.05))) * (0.85 + 0.3 * next()), e = i % 2 ? 1 : -1, d = unit(add(g, z, 0.62 * e)); l.push(flat('flamefeather', add(c[i], z, 0.004 * e), d, g.map((v) => v * e), L, part, { thick: 0.0125, wide: 1.25, bow: 0.12 })); }
  const g = unit(sub(c[m], c[m - 2])), z = unit(cross(g, Y)); l.push(flat('petal', add(c[m], g, -0.05 * k), g, z, 0.26 * k, part, { thick: 0.015, wide: 0.92, bow: 0.18 }));
  return { list: l, line: lineOf(p, 34), long: lineOf(p, 34).run.at(-1) + 0.2 * k, end: add(c[m], g, 0.09 * k), g, z };
}

const SIX = Array.from({ length: 6 }, (_, i) => [sin((i * PI) / 3), cos((i * PI) / 3)]);
const VOLCANO = { colour: { name: 'Lava', pick: { red: 'Glowing red', blue: 'Blue fire', gold: 'Molten gold' } }, lava: { name: 'Streams of lava', range: [0, 1, 0.6, ['Asleep', 'Overflowing']] }, high: { name: 'How high', range: [0.6, 1.35, 1, ['A hill', 'A giant']] }, smoke: { name: 'Smoke', range: [0, 1.3, 0.8, ['None', 'A great cloud']] }, stones: { name: 'Flying stones', range: [0, 1, 0.5, ['None', 'An eruption']] } };

export const LEGENDS = {
  dragon: { name: 'Dragon', own: DRAGON, head: [0.8, 1.44, 0.6], ears: 0.56, eyes: 1.35, coat: (doc) => `drake${wished(doc, 'dragon', DRAGON).colour}`, pose(p) { p.ears.shape ??= 'bat'; }, build(s, d, doc) {
    const o = wished(doc, 'dragon', DRAGON), X = s.core.c[0], h = s.head.c, coat = `drake${o.colour}`, late = [], bend = (q) => [X + q[0], ...q.slice(1)];
    // From the tip of the tail, that swings round to the side, over the back, up the neck
    const line = [[-0.72, 0.36, 1.06, 0.018, 0.018, 0.016], [-1.0, 0.2, 0.98, 0.036, 0.034, 0.032], [-1.26, 0.13, 0.76, 0.058, 0.052, 0.052], [-1.4, 0.16, 0.44, 0.082, 0.074, 0.074], [-1.3, 0.32, 0.16, 0.108, 0.1, 0.098], [-1.04, 0.58, 0.02, 0.135, 0.135, 0.122], [-0.74, 0.8, 0, 0.165, 0.175, 0.155], [-0.42, 0.87, 0, 0.18, 0.215, 0.185], [-0.1, 0.85, 0, 0.18, 0.225, 0.195], [0.18, 0.89, 0, 0.2, 0.275, 0.21], [0.38, 1.0, 0, 0.19, 0.25, 0.18], [0.52, 1.15, 0, 0.155, 0.18, 0.14]].map(bend);
    const neck = [[X + 0.62, 1.3, 0, 0.135, 0.14, 0.122], [h[0] - 0.08, h[1] - 0.03, 0, 0.15, 0.145, 0.135]], body = loft([...line, ...neck], P.body, 0, 76);
    const LION = { front: { x: 0.36, st: [[0, 0.92, 0.14, 0.15, 0.1], [-0.05, 0.64, 0.105, 0.115, 0.085], [-0.02, 0.44, 0.072, 0.072, 0.066], [0.03, 0.26, 0.06, 0.056, 0.057], [0.04, 0.1, 0.06, 0.05, 0.058], [0.05, 0.03, 0.07, 0.05, 0.064]] }, hind: { x: -0.5, st: [[0.0, 0.9, 0.2, 0.18, 0.125], [0.09, 0.66, 0.18, 0.165, 0.115], [0.1, 0.48, 0.105, 0.11, 0.082], [-0.09, 0.32, 0.054, 0.066, 0.052], [-0.12, 0.23, 0.05, 0.054, 0.049], [-0.07, 0.1, 0.055, 0.047, 0.056], [-0.02, 0.03, 0.07, 0.05, 0.062]] } };
    const walk = beast(X, { kind: coat, foot: 'paw', z: [0.165, 0.16], step: 0.1, line: [[-0.5, 0.85, 0.1, 0.1, 0.1], [0, 0.85, 0.1, 0.1, 0.1], [0.4, 0.9, 0.1, 0.1, 0.1]], ...LION });
    const talons = walk.late.filter((p) => p.part === P.legs && p.e).map((p) => { const n = unit(sub(p.e, p.c)); return tube([add(p.c, n, -0.02), add(add(p.c, n, 0.035), Y, 0.012), add([p.c[0] + n[0] * 0.09, 0.011, p.c[2] + n[2] * 0.09], [0, 0, 0])], [0.018, 0.015, 0.0075], 6, P.legs); }), leg = walk.legs.filter((p) => p.nodes), toes = walk.legs.filter((p) => !p.nodes);
    const legs = leg.map((L) => { const f = L.nodes.reduce((a, b) => (a[1] < b[1] ? a : b)); return { before: [L, ...toes.filter((t) => hypot(t.c[0] - f[0], t.c[2] - f[2]) < 0.2)], after: [], post: post(coat, lineOf([...L.nodes].sort((a, b) => b[1] - a[1]).filter((_, i) => i % 3 === 0), 24), 0.1) }; });
    // Thorns from the neck to the tail: high over the shoulders, small towards both ends
    const thorns = [], count = 31; for (let i = 0; i < count; i++) { const u = 0.985 - (0.93 * i) / (count - 1), q = on(body, u, 0), size = 1.5 * (0.045 + 0.115 * sin(PI * min(1, (1 - u) * 1.55 + 0.1)) ** 1.3 * (u > 0.3 ? 1 : 0.7 + u)) * o.thorns; if (size > 0.022) thorns.push(flat('thorn', add(q.q, q.n, -0.016 - size * 0.04), add(q.n, q.g, -0.62), q.g, size * 1.25, P.back, { thick: 0.017 + size * 0.1, wide: 1.05 })); }
    late.push(...hard(of('drakehorn', thorns)));
    { const q = on(body, 0.004, 0), g = unit(sub(body.nodes[0], body.nodes[3])); late.push(...hard(of('drakehorn', flat('spade', add(body.nodes[0], g, -0.05), add(g, Y, 0.25), [q.g[2], 0.15, -q.g[0]], 0.26 * (0.7 + 0.3 * o.thorns), P.tail, { thick: 0.024, wide: 1.2, quill: 0.03 })))); }
    // Wings
    const groups = [], lift = 0.12 + 1.0 * o.up; for (const e of [1, -1]) { const w = drakeWing(e, [X + 0.17, 1.03, 0.12 * e], [-0.22 - 0.1 * o.up, sin(lift), cos(lift) * e], [1, 0.1, -0.3 * e], 1.24 * o.wings, coat); groups.push(w.arm, w.skin); late.push(...w.claw); }
    const built = finish(s, [{ before: [body], after: [], post: post(`${coat}body`, lineOf([...body.nodes].reverse().filter((_, i) => i % 3 === 0 || i === body.nodes.length - 1), 90), 0.2) }, ...legs, ...groups], [...hard(of('drakehorn', talons)), ...late], { blend: 0.1 });
    for (const q of built.late) if (q.tone === 'eyebrown') q.tone = 'drakeeye';
    // Horns, thorns on the cheeks, and fire: they move with the head
    const at = onHead(s), horn = (l, r) => tube(l.map((q) => at(...q)), r.map((v) => v * s.head.s), 18, P.hat);
    built.late.push(...hard(of('drakehorn', both((e) => [...horn([[0.02, 0.27, 0.13 * e], [-0.16, 0.44, 0.19 * e], [-0.42, 0.52, 0.22 * e], [-0.7, 0.47, 0.2 * e], [-0.9, 0.5, 0.15 * e]], [0.066, 0.058, 0.045, 0.028, 0.01]), ...horn([[0.12, 0.3, 0.09 * e], [0.08, 0.42, 0.12 * e], [-0.04, 0.5, 0.13 * e]], [0.034, 0.025, 0.01]), ...horn([[-0.14, -0.16, 0.2 * e], [-0.28, -0.2, 0.28 * e], [-0.42, -0.18, 0.31 * e]], [0.036, 0.026, 0.01]), ...horn([[-0.04, -0.28, 0.13 * e], [-0.16, -0.38, 0.18 * e], [-0.28, -0.4, 0.19 * e]], [0.032, 0.022, 0.0095])]))));
    if (o.fire > 0.04) { const t = tipOf(s); built.late.push(...flames(add(t.a, t.g, -0.01), t.g, mixed(t.up, Y, 0.5), t.side, 0.24 + 0.42 * o.fire, t.r * (0.72 + 0.38 * o.fire), P.held)); }
    return built;
  } },
  phoenix: { name: 'Phoenix', own: PHOENIX, head: [0.48, 1.5, 0.54], ears: 0.5, eyes: 1.25, coat: (doc) => `phoenix${wished(doc, 'phoenix', PHOENIX).colour}`, build(s, d, doc) {
    const o = wished(doc, 'phoenix', PHOENIX), X = s.core.c[0], h = s.head.c, coat = `phoenix${o.colour}`, tones = o.colour === 'fire' ? ['flamegold', 'flameorange', 'flamered'] : [`${coat}a`, `${coat}b`, `${coat}c`], late = [];
    const body = loft([[X - 0.56, 0.84, 0, 0.055, 0.06, 0.085], [X - 0.4, 0.9, 0, 0.135, 0.15, 0.15], [X - 0.16, 1.0, 0, 0.185, 0.21, 0.2], [X + 0.08, 1.12, 0, 0.18, 0.225, 0.2], [X + 0.25, 1.24, 0, 0.145, 0.175, 0.16], [X + 0.34, 1.37, 0, 0.125, 0.14, 0.13], [h[0] - 0.08, h[1] - 0.03, 0, 0.135, 0.135, 0.125]], P.body, 0, 44);
    const thighs = both((e) => [loft([[X - 0.02, 0.6, 0.12 * e, 0.045, 0.045, 0.042], [X - 0.07, 0.74, 0.125 * e, 0.095, 0.1, 0.078], [X - 0.08, 0.92, 0.1 * e, 0.12, 0.12, 0.09]], P.legs, 0.05, 12, [1, 0, 0])]);
    const groups = [plumed(coat, body, [thighs])], lift = 0.15 + 0.95 * o.up, k = o.wings;
    for (const e of [1, -1]) { const A = [X + 0.12, 1.2, 0.14 * e], B = add(A, [0.0, sin(lift) * 0.44, cos(lift) * 0.44 * e], k), C = add(B, [0.14, sin(lift + 0.12) * 0.5, cos(lift + 0.12) * 0.5 * e], k); groups.push({ before: flameWing(e, A, B, C, k), after: [], post: post(`${coat}wing`, { c: A, d: [0, 0, e], u: [1, 0, 0], v: Y, point: true }, 1.36 * k) }); }
    // The train: seven plumes in a fan that nearly touch the ground and rise again
    for (let i = 0; i < 7; i++) { const a = (i - 3) / 3, L = o.train * (1 - 0.13 * abs(a)), w = 0.34 * a, p = plume([[X - 0.5, 0.88, 0.035 * a], [X - 0.5 - 0.42 * L, 0.98 - 0.02 * abs(a), 0.16 * w + 0.1 * a], [X - 0.5 - 0.86 * L, 0.72 - 0.05 * abs(a), 0.75 * w], [X - 0.5 - 1.16 * L, 0.36 + 0.05 * (i % 2), 1.25 * w], [X - 0.5 - 1.42 * L, 0.26 + 0.12 * (i % 2), 1.7 * w], [X - 0.5 - 1.62 * L, 0.42 + 0.16 * (i % 2), 2.0 * w]], [0.03, 0.026, 0.021, 0.018, 0.0155, 0.013], 0.72 + 0.34 * L, P.tail, i); groups.push({ before: p.list, after: [], post: post(`${coat}wing`, p.line, p.long) }); late.push(...hard(of(`${coat}eye`, ell(add(p.end, cross(p.z, p.g), 0.006), [0.036, 0.022, 0.036], P.tail, 0, axes(p.g, unit(cross(p.z, p.g)), p.z))))); }
    // It stands in what is left of the last one: burnt branches, ashes, embers, and new fire
    const next = random('nest'), nest = []; nest.push(...of('ash', ell([X + 0.02, 0.05, 0], [0.62, 0.12, 0.52], P.feet, 0.05), Array.from({ length: 9 }, (_, i) => ell([X + 0.5 * cos(i * 2.4) * (0.5 + 0.5 * next()), 0.05, 0.42 * sin(i * 2.4)], [0.2, 0.09, 0.17], P.feet, 0.05))));
    const logs = Array.from({ length: 17 }, (_, i) => { const a = i * 2.4 + next(), r = 0.36 + 0.14 * next(), c = [X + cos(a) * r * 0.72, 0.15 + 0.13 * next(), sin(a) * r * 0.62], t = a + 1.2 + 0.9 * next(), L = 0.26 + 0.16 * next(), v = [cos(t) * L, 0.1 * (next() - 0.5), sin(t) * L * 0.9]; return cap(sub(c, v), add(c, v), 0.044 + 0.016 * next(), 0.03 + 0.012 * next(), P.feet, 0.008); }); nest.push(...of('charcoal', logs, cap([X - 0.22, 0.31, -0.3], [X + 0.2, 0.31, 0.32], 0.058, 0.05, P.feet), cap([X - 0.2, 0.2, 0.3], [X + 0.26, 0.24, -0.26], 0.06, 0.05, P.feet), ell([X, 0.2, 0], [0.3, 0.14, 0.27], P.feet, 0.04)));
    nest.push(...hard(of(tones[1] === 'flameorange' ? 'ember' : tones[1], Array.from({ length: 34 }, (_, i) => { const a = i * 2.4, r = 0.18 + 0.4 * ((i * 0.618) % 1); return ell([X + cos(a) * r, 0.13 + 0.1 * (1 - r * 1.6) + 0.03 * next(), sin(a) * r * 0.86], [0.03 + 0.02 * next(), 0.024, 0.03 + 0.014 * next()], P.feet, 0); }))));
    if (o.nest > 0.03) for (let i = 0; i < 11; i++) { const a = i * 2.4 + 0.5, r = 0.5 + 0.06 * next(), hi = o.nest * (0.24 + 0.34 * next()), out = [cos(a), 0, sin(a)]; nest.push(...flames([X + 0.02 + out[0] * r * 0.95, 0.1, out[2] * r * 0.8], Y, out, [-out[2], 0, out[0]], hi, 0.034 + 0.03 * o.nest, P.feet, { n: 3, seed: i, tones, fine: 11 })); }
    const legs = both((e) => leg(null, [X - 0.02, 0.64, 0.12 * e], [X + 0.03, 0.335, 0.125 * e], 0.032, { tone: 'beakyellow', toes: 0.15 })).map((p) => { const up = (q) => (q[1] < 0.1 ? add(q, Y, 0.325) : q); return { ...p, c: up(p.c), ...(p.e ? { e: up(p.e) } : {}) }; });
    const built = finish(s, groups, [...hard(legs), ...nest, ...late], { blend: 0.08 }), at = onHead(s), S = s.head.s;
    for (const q of built.late) if (q.tone === 'eyebrown') q.tone = 'drakeeye';
    // The crest: a crown of small flames that lean back
    for (let i = 0; i < 7; i++) { const a = (i - 3) / 3, L = (0.5 - 0.14 * abs(a)) * S, from = at(-0.02 - 0.03 * abs(a), 0.31 - 0.04 * a * a, 0.075 * a), to = unit(sub(at(-0.5, 0.72 - 0.05 * abs(a), 0.36 * a), from)); built.late.push(...hard(of(tones[i % 3], flat('flamefeather', add(from, to, -0.03), to, sub(at(1, 0.4, 0), at(0, 0, 0)), L * 1.15, P.hat, { thick: 0.016, wide: 1.1, bow: -0.2 })))); }
    return built;
  } },
  volcano: { name: 'Volcano', own: VOLCANO, head: [0.66, 1.08, 0.72], ears: 0.8, eyes: 1.3, coat: (doc) => { const o = wished(doc, 'volcano', VOLCANO); return `basalt${o.colour}${Math.round(o.lava * 5)}`; }, build(s, d, doc) {
    const o = wished(doc, 'volcano', VOLCANO), X = s.core.c[0], h = s.head.c, coat = `volcano${o.colour}${Math.round(o.lava * 5)}`, next = random('volcano'), top = 1.08 + 0.74 * o.high, C = [X - 0.14, 0, 0], late = [];
    // The mountain: a broad foot that hangs between the legs, slopes that get steeper, and a crater
    const slope = [[0.42, 0.34, 0.24], [0.52, 0.62, 0.4], [0.68, 0.76, 0.5], [0.86, 0.74, 0.5], [1.02, 0.6, 0.45]], hill = [...slope, ...[0.25, 0.5, 0.75, 1].map((t) => { const y = 1.02 + (top - 1.02) * t, r = 0.17 + 0.36 * (1 - t) ** 1.35; return [y, r * 1.12, r]; })];
    const mount = loft(hill.map(([y, r, w]) => [C[0] + 0.05 * (1 - min(1, (y - 0.42) / 0.9)), y, 0, r, r, w]), P.body, 0, 40, [1, 0, 0]), neck = loft([[X + 0.2, 0.92, 0, 0.36, 0.34, 0.36], [X + 0.46, 1.02, 0, 0.28, 0.3, 0.27], [h[0] - 0.08, h[1] - 0.02, 0, 0.24, 0.25, 0.21]], P.body, 0.1, 14);
    const ribs = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 2 * PI + 0.3 * next(), r0 = 0.2, r1 = 0.62 + 0.08 * next(); return cap([C[0] + cos(a) * r0, top - 0.16, sin(a) * r0 * 0.9], [C[0] + cos(a) * r1 * 1.05, 0.74 + 0.1 * next(), sin(a) * r1 * 0.72], 0.05, 0.1 + 0.03 * next(), P.body, 0.09); });
    const crater = { ...ell([C[0], top + 0.06, 0], [0.125, 0.17, 0.115], P.body, 0.03), op: 1 };
    // Legs: bundles of six-sided columns of different height
    const groups = [{ before: [mount, neck, ...ribs], after: [crater], post: post(coat, { c: C, d: Y, u: [1, 0, 0], v: [0, 0, 1] }, 0.3) }], G = 0.074;
    for (const [lx, lz, tallest] of [[0.36, 0.27, 1], [0.36, -0.27, 1], [-0.52, 0.28, 0], [-0.52, -0.28, 0]]) { const l = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const px = (i + (j & 1) * 0.5) * G * 1.02, pz = j * G * 0.885, r = hypot(px, pz); if (r > 0.232) continue; const y = r < 0.185 ? 0.72 : 0.07 + 0.4 * next() * (1.25 - r * 3.2) + (next() > 0.75 ? 0.12 : 0), c = [X + lx + px, y / 2, lz + pz]; l.push({ t: 7, points: SIX, c, R: [1, 0, 0, 0, 0, 1, 0, 1, 0], a: G * 0.55, b: G * 0.55, d: y / 2, k: 0, part: P.legs, op: 0 }); } groups.push({ before: l, after: [], post: post('columns', { c: [X + lx, 0, lz], d: Y, u: [1, 0, 0], v: [0, 0, 1] }, 0.2) }); }
    // The lake in the crater, and stones on their way through the air, each on its trail of smoke
    const lit = `lava${o.colour}`; late.push(...hard(of(lit, ell([C[0], top - 0.065, 0], [0.115, 0.03, 0.105], P.back))));
    if (o.smoke > 0.03) { const puffs = [], n = 20, S = o.smoke; for (let i = 0; i < n; i++) { const t = i / (n - 1), y = top - 0.02 + t * 0.62 * (0.45 + 0.55 * S), r = (0.052 + 0.17 * t ** 0.8 * S), x = C[0] - 0.3 * t * t * S, w = i * 2.4; for (let j = 0; j < 2 + 4 * t; j++) { const a = w + j * 1.9, q = r * 0.62 * (j ? 1 : 0); puffs.push(ell([x + cos(a) * q * 1.15, y + (next() - 0.5) * r * 0.5, sin(a) * q], [r * (0.75 + 0.3 * next()), r * (0.62 + 0.25 * next()), r * (0.72 + 0.3 * next())], P.back, 0.012)); } } groups.push({ before: puffs, after: [], post: post(`smoke${o.colour}`, { c: [C[0], top, 0], d: Y, u: [1, 0, 0], v: [0, 0, 1] }, 0.3) }); }
    for (let i = 0; i < Math.round(o.stones * 11); i++) { const a = i * 2.4 + 0.6, L = 0.4 + 0.24 * next(), H2 = 0.02 + 0.3 * next(), p = [[C[0] + cos(a) * 0.06, top - 0.08, sin(a) * 0.06], [C[0] + cos(a) * L * 0.42, top + H2 * 0.72, sin(a) * L * 0.42], [C[0] + cos(a) * L * 0.8, top + H2 * 1.04, sin(a) * L * 0.8], [C[0] + cos(a) * L, top + H2, sin(a) * L]], r = 0.036 + 0.022 * next(), drop = [0, 1, 2, 3].map((j) => ell(add(p[3], [(next() - 0.5) * r, (next() - 0.5) * r, (next() - 0.5) * r]), [r * (0.7 + 0.4 * next()), r * (0.6 + 0.3 * next()), r * (0.7 + 0.4 * next())], P.back, 0.008)); late.push(...of(lit, tube(p, [0.044, 0.024, 0.015, 0.02], 14, P.back, 0.02)), ...of(i % 3 === 1 ? lit : 'charcoal', drop)); }
    const built = finish(s, groups, hard(late), { blend: 0.07 }); for (const q of built.late) if (q.tone === 'eyebrown') q.tone = 'drakeeye'; return built;
  } },
};
