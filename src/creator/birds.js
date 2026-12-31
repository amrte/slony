// Birds and insects with the head of an elephant.
import { add, sub, unit, cross, random } from './skeleton.js';
import { ell, cap, hoop, upright, axes } from './styles.js';
import { of, both, seq, tube, loft, sheet, lineOf, post, skin, eye, on, lock } from './nature.js';
import { P, hard, finish } from './beasts.js';

const Y = [0, 1, 0], mixed = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** A body in feathers: rows run from the tail to the neck, so every feather points backwards. */
export const plumed = (kind, L, more = [], fat = 0.3) => ({ before: [L, ...more.flat(5)], after: [], post: post(kind, lineOf([...L.nodes].reverse().filter((_, i) => i % 3 === 0 || i === L.nodes.length - 1), 50), fat) });
/** One flight feather with its quill. */
export const quill = (q, dir, side, long, wide, tone, part, o = {}) => of(tone, sheet('feather', q, dir, side, long, part, { thick: 0.0125, wide, cup: 0.5, bow: o.bow ?? -0.06, quill: 0.022, ...o })).map((p) => ({ ...p, sharp: true }));
/** A folded wing: rows of covert feathers over long flight feathers. */
function folded(e, a, b, high, tones, { rows = 4, long = 0.42, part = P.wings } = {}) {
  const l = [], back = unit(sub(b, a)), whole = Math.hypot(...sub(b, a)), tip = add(add(add(b, back, long * 0.55), Y, -high * 0.35), [0, 0, 1], -0.05 * e), w = [0.1, -0.12, e];
  l.push(...of(tones[0], ell(add(mixed(a, b, 0.2), [0, 0, 1], 0.01 * e), [0.2 * (long / 0.42), high * 0.72, 0.06], part, 0.05, axes(back, unit(cross(unit(cross(back, Y)), back)), unit(cross(back, Y))))));
  for (let r = rows - 1; r >= 0; r--) { const n = 8 + r * 2; for (let i = 0; i < n; i++) { const t = i / (n - 1), y = 1 - 2 * t, q = add(add(mixed(a, b, 0.02 + 0.17 * r + 0.1 * y * y), Y, high * 0.86 * y), [0, 0, 1], e * (0.05 + 0.013 * (rows - r) - 0.03 * y * y)), to = sub(add(tip, Y, high * 0.35 * y), q), L = Math.min(Math.hypot(...to), whole * (0.34 + 0.16 * r)) * (1 - 0.1 * t), d = unit(to); l.push({ ...quill(q, d, Y, L, 1.2 * Math.min(1.3, 0.3 / L), tones[r] ?? tones.at(-1), part)[0], R: [...d, 0, 1, 0, ...w] }); } }
  return l.map(fix);
}
export const fix = (p) => { if (p.t !== 12) return p; const x = p.R.slice(0, 3); let z = p.R.slice(6); z = unit(add(z, x, -(z[0] * x[0] + z[1] * x[1] + z[2] * x[2]))); return { ...p, R: [...x, ...cross(z, x), ...z] }; };
/** A bird's leg: feathered thigh, scaly shank, three toes forward and one back. */
export function leg(top, knee, foot, r, { tone = 'birdleg', toes = 0.16, web = false, claw = 'hoof' } = {}) {
  const l = [cap(knee, foot, r, r * 0.8, P.legs, 0.01), ell(knee, [r * 1.35, r * 1.35, r * 1.35], P.legs, 0.01)], c = [], y = 0.022;
  for (const a of [0, 0.62, -0.62, 3.14]) { const d = [Math.cos(a), 0, Math.sin(a)], L = toes * (a === 3.14 ? 0.55 : a ? 0.88 : 1), e = [foot[0] + d[0] * L, y, foot[2] + d[2] * L], m = [foot[0] + d[0] * L * 0.5, y + 0.022, foot[2] + d[2] * L * 0.5]; l.push(cap([foot[0], y + 0.02, foot[2]], m, r * 0.95, r * 0.8, P.legs, 0.012), cap(m, e, r * 0.8, r * 0.62, P.legs, 0.012)); c.push(cap(e, [e[0] + d[0] * 0.05, y - 0.006, e[2] + d[2] * 0.05], r * 0.5, r * 0.28, P.legs)); }
  if (web) l.push({ ...sheet('petal', [foot[0] - 0.01, y, foot[2]], [1, 0, 0], [0, 0, 1], toes * 1.02, P.legs, { thick: 0.012, wide: 2.1 }), k: 0.01 });
  const rings = seq(7, (i) => hoop(mixed(knee, foot, (i + 0.7) / 7.6), r * 0.92, 0.0065, P.legs, upright(unit(sub(foot, knee)))));
  return [...of(tone, l, rings), ...hard(of(claw, c))];
}

/** A spread wing with every feather: arm A to B to C, rows of coverts, long feathers that open like fingers. */
export function spreadWing(e, A, B2, C2, k = 1, [arm, one, two, small] = ['eaglebrown', 'eagledark', 'eaglebrown', 'eaglegold']) {
  const l = [], bone = (t) => (t < 0.45 ? mixed(A, B2, t / 0.45) : mixed(B2, C2, (t - 0.45) / 0.55));
  l.push(...of(arm, tube([A, B2, C2], [0.085 * k, 0.055 * k, 0.022 * k], 24, P.wings, 0.05)));
  for (let r = 2; r >= 0; r--) { const n = [15, 17, 19][r]; for (let i = 0; i < n; i++) { const t = i / (n - 1), q = add(bone(0.04 + 0.95 * t), [0.02 - 0.02 * r, 0.055 - 0.03 * r, -0.03 * e], k), a = t < 0.55 ? 0 : ((t - 0.55) / 0.45) ** 1.3, d = unit([-1 + 0.75 * a, -0.22 + 0.62 * a, (0.12 + 1.15 * a) * e]), L = [0.17, 0.32, 0.55 + 0.16 * a][r] * k; l.push(fix({ ...quill(q, d, Y, L, r === 2 ? 0.92 : 1.15, r === 2 ? (i % 2 ? one : two) : r ? two : small, P.wings, { bow: r === 2 ? 0.1 * a : 0 })[0], R: [...d, ...Y, ...unit([0.12, 0.9, -0.55 * e])] })); } }
  // Small feathers lie over the arm itself, like tiles, from the hand to the shoulder.
  for (let r = 0; r < 4; r++) for (let i = 0; i < 26; i++) { const t = 1 - (i + (r % 2) * 0.5) / 26.5, thick = (t < 0.45 ? 0.085 - 0.03 * (t / 0.45) : 0.055 - 0.033 * ((t - 0.45) / 0.55)) * k, g = unit(sub(bone(Math.min(1, t + 0.03)), bone(Math.max(0, t - 0.03)))), out = unit(cross(g, [e, 0, 0])), a = -0.25 + 0.62 * r, n = unit(add(out.map((v) => v * Math.cos(a) * (out[1] < 0 ? -1 : 1)), [1, 0, 0], -Math.sin(a) + 0.55)), q = add(bone(t), n, thick * 0.93), d = unit(add([-1, -0.12, 0.1 * e], n, 0.12)); l.push(fix({ ...quill(q, d, Y, 0.125 * k * (1 - 0.25 * t), 1.5, r % 2 ? small : arm, P.wings)[0], R: [...d, ...Y, ...n] })); }
  return l.map((p) => ({ ...p, sharp: true }));
}
/** The wings of a monarch: two sheets on each side with veins, rim and dots. */
export const monarchWing = (e, root, k = 1) => [['forewing', [0.05, 0.75, e], [1, 0.25, 0.05 * e], 1.0, 1.15, 0.1], ['hindwing', [-0.75, 0.32, 0.85 * e], [0.75, 0.5, 0.5 * e], 0.72, 0.86, 0.08]].map(([leaf, d, side, long, wide, bow]) => { const x = unit(d), y = unit(add(side, x, -(side[0] * x[0] + side[1] * x[1] + side[2] * x[2]))), z = cross(x, y); return { before: [{ ...sheet(leaf, root, x, y, long * k, P.wings, { thick: 0.0145, cup: 0.08, bow: bow * e, wide }), R: [...x, ...y, ...z], set: true, k: 0.02 }], after: [], post: post('monarch', { c: root, d: z, u: x, v: y, point: true, flat: true }, long * k) }; });

export const BIRDS = {
  peacock: { name: 'Peacock', head: [0.42, 1.36, 0.62], ears: 0.62, build(s) {
    const X = s.core.c[0], h = s.head.c, b = [X - 0.42, 0.78, 0], late = [];
    const body = loft([[X - 0.62, 0.76, 0, 0.05, 0.06, 0.06], [X - 0.45, 0.74, 0, 0.17, 0.17, 0.17], [X - 0.15, 0.72, 0, 0.23, 0.25, 0.235], [X + 0.12, 0.78, 0, 0.22, 0.24, 0.205], [X + 0.3, 0.96, 0, 0.13, 0.16, 0.135], [h[0] - 0.06, 1.2, 0, 0.11, 0.11, 0.11], [h[0] - 0.02, h[1] - 0.06, 0, 0.12, 0.12, 0.12]], P.body, 0, 46);
    for (let row = 0; row < 4; row++) { const n = [15, 19, 23, 27][row]; for (let i = 0; i < n; i++) {
      const a = -1.5 + (3.0 * i) / (n - 1) + (row % 2 ? 0.03 : 0), R = 0.6 + 0.3 * row, lean = 0.3 + 0.05 * row, u = unit([-lean, Math.cos(a), Math.sin(a)]), n1 = unit([1, lean * Math.cos(a), lean * Math.sin(a)]), side = unit(cross(n1, u)), tip = add(b, u, R), o = -0.05 * row; if (tip[1] < 0.1) continue;
      const q = add(tip, n1, o), F = axes(u, side, n1), at = (p, z) => add(add(q, u, p), n1, z);
      late.push(...hard([...of('peastem', cap(add(add(b, u, 0.1), n1, o), at(0.06, 0), 0.0135, 0.0095, P.tail)), ...of(i % 2 ? 'peagreen' : 'peafern', sheet('petal', add(add(b, u, R * 0.28), n1, o), u, side, R * 0.72 + 0.13, P.tail, { thick: 0.0125, wide: 0.36, rays: 26, bow: 0 })), ...of('peafern', ell(at(0, 0), [0.118, 0.092, 0.0185], P.tail, 0, F)), ...of('peabronze', ell(at(0.004, 0.0115), [0.09, 0.07, 0.0145], P.tail, 0, F)), ...of('peaturq', ell(at(0.002, 0.018), [0.064, 0.053, 0.0145], P.tail, 0, F)), ...of('peaink', ell(at(-0.006, 0.0245), [0.039, 0.037, 0.0145], P.tail, 0, F))])); } }
    const crest = seq(9, (i) => { const a = (i - 4) * 0.17, q = add(h, [-0.03, 0.14, a * 0.13]), e = add(q, unit([-0.25, 1, a * 1.3]), 0.19); return [...of('peastem', cap(q, e, 0.0095, 0.008, P.hat)), ...of('peaturq', ell(e, [0.012, 0.03, 0.026], P.hat))]; });
    const wings = both((e) => folded(e, [X + 0.16, 0.8, 0.17 * e], [X - 0.55, 0.72, 0.16 * e], 0.15, ['peabar', 'peabar', 'owlbrown', 'owlbrown'], { long: 0.4 })), legs = both((e) => leg(null, [X - 0.02, 0.42, 0.11 * e], [X + 0.05, 0.05, 0.12 * e], 0.026, { toes: 0.17 }));
    const thighs = both((e) => [loft([[X - 0.02, 0.4, 0.11 * e, 0.045, 0.045, 0.04], [X - 0.05, 0.54, 0.115 * e, 0.09, 0.09, 0.075], [X - 0.08, 0.7, 0.1 * e, 0.12, 0.12, 0.09]], P.legs, 0.05, 10, [1, 0, 0])]);
    return finish(s, [plumed('peacock', body, [thighs])], [...late, ...hard(crest), ...hard(wings), ...hard(legs)]);
  } },
  swan: { name: 'Swan', limbs: false, head: [0.72, 1.36, 0.52], ears: 0.6, build(s) {
    const X = s.core.c[0], h = s.head.c, body = loft([[X - 0.86, 0.5, 0, 0.03, 0.03, 0.04], [X - 0.7, 0.42, 0, 0.12, 0.14, 0.15], [X - 0.4, 0.34, 0, 0.21, 0.26, 0.27], [X, 0.33, 0, 0.24, 0.29, 0.31], [X + 0.32, 0.38, 0, 0.21, 0.27, 0.25], [X + 0.54, 0.52, 0, 0.13, 0.18, 0.14], [X + 0.6, 0.74, 0, 0.085, 0.095, 0.085], [X + 0.48, 0.98, 0, 0.075, 0.075, 0.072], [X + 0.48, 1.2, 0, 0.075, 0.075, 0.072], [h[0] - 0.08, h[1] - 0.02, 0, 0.09, 0.09, 0.09]], P.body, 0, 64), late = [];
    // Wings half raised, as a swan carries them when it wants to be seen
    for (const e of [1, -1]) for (let r = 0; r < 4; r++) { const n = 9 + r; for (let i = 0; i < n; i++) { const t = i / (n - 1), q = [X + 0.3 - 0.62 * t * (0.7 + 0.1 * r) - 0.05 * r, 0.42 + 0.17 * Math.sin(t * 2.2 + 0.3) - 0.01 * r, (0.25 + 0.07 * Math.sin(t * 3) + 0.022 * (3 - r)) * e], d = unit([-1, 0.75 - 0.75 * t + 0.06 * r, (0.18 - 0.35 * t) * e]); late.push(fix({ ...quill(q, d, Y, 0.24 + 0.13 * r, 1.15, 'swanwing', P.wings, { bow: 0.12 })[0], R: [...d, ...Y, ...unit([0.1, -0.25, e])] })); } }
    for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.17, d = unit([-1, 0.42, a]); late.push(fix({ ...quill([X - 0.7, 0.47, a * 0.35], d, [0, 0, 1], 0.3, 1.2, 'swanwing', P.tail, { bow: 0.1 })[0], R: [...d, 0, 0, 1, ...Y] })); }
    const sea = of('lake', { ...ell([X - 0.05, -0.02, 0], [1.05, 0.085, 0.62], P.feet, 0.02) }, seq(4, (i) => { const c = 0.42 + 0.17 * i; return seq(40, (j) => { const a = (j / 40) * 6.283, b = ((j + 1) / 40) * 6.283, p = (q) => [X - 0.05 + Math.cos(q) * c * 1.02, 0.072 - 0.0145 * i * i * 0.4, Math.sin(q) * c * 0.61]; return [cap(p(a), p(b), 0.021, 0.021, P.feet, 0.02)]; }); }));
    return finish(s, [plumed('swan', body)], [...hard(late), ...hard(sea)], { blend: 0.09 });
  } },
  owl: { name: 'Owl', head: [0.1, 1.2, 0.86], ears: 0.66, build(s) {
    const X = s.core.c[0], h = s.head.c, body = loft([[X - 0.3, 0.2, 0, 0.1, 0.1, 0.13], [X - 0.2, 0.36, 0, 0.21, 0.23, 0.24], [X - 0.08, 0.62, 0, 0.27, 0.29, 0.32], [X, 0.9, 0, 0.26, 0.26, 0.31], [X + 0.02, 1.04, 0, 0.2, 0.2, 0.25], [X + 0.03, h[1] - 0.06, 0, 0.12, 0.12, 0.16]], P.body, 0, 40, [-1, 0, 0]);
    const wings = both((e) => { const l = []; for (let r = 4; r >= 0; r--) for (let i = 0; i < 6; i++) { const t = i / 5, q = [X + 0.13 - 0.3 * t - 0.012 * r, 0.98 - 0.12 * r - 0.03 * t, (0.29 + 0.012 * (4 - r) - 0.09 * t * t) * e], d = unit(sub([X - 0.27, 0.12 + 0.02 * i, 0.1 * e], q)); l.push(fix({ ...quill(q, d, [1, 0, 0], 0.24 + 0.05 * r, 1.0, (r + i) % 2 ? 'owlbar' : 'owlbrown', P.wings)[0], R: [...d, 1, 0, 0, ...unit([-0.15 - 0.6 * t, 0.12, e])] })); } return l; });
    const tail = seq(7, (i) => { const a = (i - 3) * 0.13, d = unit([-0.55, -1, a]); return [fix({ ...quill([X - 0.24, 0.36, a * 0.5], d, [0, 0, 1], 0.36, 1.2, i % 2 ? 'owlbar' : 'owlbrown', P.tail)[0], R: [...d, 0, 0, 1, -1, 0.5, 0] })]; });
    const branch = of('wood', tube([[X + 0.02, 0.06, -0.72], [X + 0.05, 0.085, -0.3], [X + 0.02, 0.07, 0.1], [X + 0.06, 0.1, 0.45], [X + 0.02, 0.17, 0.78]], [0.045, 0.075, 0.085, 0.07, 0.042], 40, P.feet), tube([[X + 0.06, 0.1, 0.42], [X + 0.24, 0.1, 0.6], [X + 0.42, 0.04, 0.68]], [0.05, 0.038, 0.03], 12, P.feet, 0.03), tube([[X, 0.08, -0.3], [X - 0.2, 0.05, -0.42], [X - 0.42, 0.03, -0.46]], [0.05, 0.036, 0.03], 12, P.feet, 0.03));
    const claws = both((e) => [...of('birdleg', seq(3, (i) => { const z = (0.13 + (i - 1) * 0.055) * e; return [cap([X + 0.0, 0.19, 0.13 * e], [X + 0.12, 0.165, z], 0.034, 0.027, P.legs, 0.015), cap([X + 0.12, 0.165, z], [X + 0.165, 0.09, z], 0.027, 0.02, P.legs, 0.015)]; })), ...hard(of('hoof', seq(3, (i) => { const z = (0.13 + (i - 1) * 0.055) * e; return [cap([X + 0.163, 0.09, z], [X + 0.128, 0.025, z], 0.016, 0.007, P.legs)]; })))]), pants = both((e) => [ell([X - 0.02, 0.28, 0.13 * e], [0.13, 0.13, 0.1], P.legs, 0.06)]);
    return finish(s, [plumed('owl', body, [pants])], [...hard(wings), ...hard(tail), ...hard(branch), ...claws], { blend: 0.16 });
  } },
  flamingo: { name: 'Flamingo', head: [0.62, 1.72, 0.5], ears: 0.62, build(s) {
    const X = s.core.c[0], h = s.head.c, body = loft([[X - 0.62, 1.0, 0, 0.03, 0.03, 0.04], [X - 0.45, 1.04, 0, 0.12, 0.12, 0.13], [X - 0.15, 1.08, 0, 0.19, 0.2, 0.2], [X + 0.12, 1.08, 0, 0.17, 0.19, 0.17], [X + 0.3, 1.12, 0, 0.09, 0.12, 0.09], [X + 0.46, 1.26, 0, 0.058, 0.065, 0.058], [X + 0.38, 1.46, 0, 0.052, 0.052, 0.052], [X + 0.4, 1.66, 0, 0.055, 0.055, 0.055], [h[0] - 0.08, h[1], 0, 0.075, 0.075, 0.075]], P.body, 0, 60);
    const wings = both((e) => folded(e, [X + 0.1, 1.12, 0.15 * e], [X - 0.52, 1.02, 0.12 * e], 0.12, ['flampink', 'flampale', 'flampink', 'ink'], { long: 0.34 }));
    // One leg on the ground, one tucked up, as they sleep and as they show off
    const legs = [...leg(null, [X - 0.1, 0.56, 0.04], [X - 0.02, 0.05, 0.02], 0.023, { tone: 'flamleg', toes: 0.18, web: true }), ...of('flamleg', cap([X - 0.12, 0.94, 0.05], [X - 0.1, 0.56, 0.04], 0.03, 0.023, P.legs), cap([X - 0.08, 0.94, -0.08], [X + 0.2, 0.7, -0.1], 0.03, 0.024, P.legs), ell([X + 0.2, 0.7, -0.1], [0.034, 0.034, 0.034], P.legs), cap([X + 0.2, 0.7, -0.1], [X - 0.22, 0.74, -0.1], 0.022, 0.02, P.legs), cap([X - 0.22, 0.74, -0.1], [X - 0.36, 0.7, -0.1], 0.021, 0.014, P.legs), cap([X - 0.22, 0.74, -0.1], [X - 0.34, 0.68, -0.06], 0.019, 0.013, P.legs))];
    const base = of('lake', ell([X, -0.03, 0], [0.62, 0.075, 0.5], P.feet, 0.01), seq(3, (i) => [hoop([X - 0.02, 0.043 - 0.012 * i, 0.02], 0.14 + 0.13 * i, 0.016, P.feet, upright(Y))]));
    return finish(s, [plumed('flamingo', body, [], 0.2)], [...hard(wings), ...hard(legs), ...hard(base)], { blend: 0.08 });
  } },
  eagle: { name: 'Eagle', head: [0.52, 1.22, 0.66], ears: 0.62, build(s) {
    const X = s.core.c[0], h = s.head.c, late = [], body = loft([[X - 0.62, 0.62, 0, 0.05, 0.06, 0.08], [X - 0.42, 0.7, 0, 0.15, 0.17, 0.18], [X - 0.12, 0.84, 0, 0.21, 0.23, 0.23], [X + 0.14, 0.98, 0, 0.2, 0.22, 0.215], [X + 0.32, 1.1, 0, 0.17, 0.18, 0.17], [h[0] - 0.08, h[1] - 0.02, 0, 0.16, 0.16, 0.155]], P.body, 0, 40);
    for (const e of [1, -1]) late.push(...spreadWing(e, [X + 0.14, 1.08, 0.16 * e], [X + 0.16, 1.4, 0.56 * e], [X + 0.34, 1.62, 1.0 * e]));
    for (let i = 0; i < 11; i++) { const a = (i - 5) * 0.105, d = unit([-1, -0.3, a]); late.push(fix({ ...quill([X - 0.5, 0.67 + 0.004 * Math.abs(i - 5), a * 0.4], d, [0, 0, 1], 0.5, 1.05, i % 2 ? 'cream' : 'swanwing', P.tail)[0], R: [...d, 0, 0, 1, ...Y] })); }
    const rock = [], legs = both((e) => leg(null, [X - 0.06, 0.52, 0.13 * e], [X + 0.02, 0.27, 0.14 * e], 0.036, { toes: 0.17 })).map((p) => p), lift = (p) => ({ ...p, c: add(p.c, Y, p.c[1] < 0.2 ? 0.22 : 0), ...(p.e ? { e: add(p.e, Y, p.e[1] < 0.2 ? 0.22 : 0) } : {}) });
    rock.push(...of('stone', [[0, 0.07, 0, 0.44, 0.17, 0.36], [0.2, 0.03, 0.14, 0.32, 0.12, 0.26], [-0.22, 0.04, -0.12, 0.34, 0.14, 0.26], [0.03, 0.12, 0.05, 0.3, 0.115, 0.3]].map(([a, b, c, ...r]) => ell([X + a, b, c], r, P.feet, 0.05))));
    const thighs = both((e) => [loft([[X - 0.05, 0.46, 0.13 * e, 0.06, 0.06, 0.055], [X - 0.08, 0.6, 0.135 * e, 0.115, 0.12, 0.09], [X - 0.08, 0.76, 0.11 * e, 0.14, 0.14, 0.1]], P.legs, 0.05, 10, [1, 0, 0])]);
    return finish(s, [plumed('eagle', body, [thighs])], [...hard(late), ...hard(legs.map(lift)), ...rock], { blend: 0.1 });
  } },
  rooster: { name: 'Rooster', head: [0.44, 1.28, 0.6], ears: 0.6, build(s) {
    const X = s.core.c[0], h = s.head.c, next = random('cock'), late = [], body = loft([[X - 0.5, 0.92, 0, 0.05, 0.07, 0.07], [X - 0.36, 0.8, 0, 0.17, 0.19, 0.16], [X - 0.08, 0.72, 0, 0.21, 0.26, 0.225], [X + 0.17, 0.78, 0, 0.2, 0.26, 0.2], [X + 0.3, 0.98, 0, 0.15, 0.18, 0.15], [h[0] - 0.07, h[1] - 0.04, 0, 0.13, 0.13, 0.125]], P.body, 0, 40);
    // Sickle feathers of the tail, golden hackles on neck and saddle
    for (let i = 0; i < 26; i++) { const t = (i % 13) / 12, e = i % 2 ? 1 : -1, z = (0.02 + 0.09 * next()) * e, L = 0.5 + 0.42 * Math.sin(1.1 * t + 0.5), a = 0.35 + 1.25 * t, d0 = [-Math.cos(a), Math.sin(a), z * 1.5], q = [X - 0.42 + 0.05 * t, 0.9 + 0.05 * t, z], p = [q, add(q, unit(d0), L * 0.42), add(add(q, unit(d0), L * 0.72), [-0.16 * L, -0.02, z]), add(add(q, unit(d0), L * 0.78), [-0.36 * L, -0.27 * L, z * 1.5])]; const o = 14, T = tube(p, [0.018, 0.04, 0.034, 0.012], o, P.tail, 0.0).map((c) => c); late.push(...of(i % 3 === 0 ? 'cockgreen' : i % 3 === 1 ? 'cockblue' : 'cockblack', T.map((c) => { const g = unit(sub(c.e, c.c)), n = unit(cross(g, [0, 0, 1])); return ell(mixed(c.c, c.e, 0.5), [Math.hypot(...sub(c.e, c.c)) * 0.85, c.a * 1.15, 0.0115], P.tail, 0.004, axes(g, n, unit(cross(g, n)))); }))); }
    for (let i = 0; i < 150; i++) { const u = 0.64 + 0.32 * ((i * 0.618) % 1), o = on(body, u, i * 2.4); late.push(...of(i % 4 ? 'cockgold' : 'cockred', lock(add(o.q, o.n, -0.015), add(add(o.n, o.g, -1.7), Y, -0.3), 0.21, 0.019, P.hair, 0.5))); }
    for (let i = 0; i < 60; i++) { const o = on(body, 0.1 + 0.25 * ((i * 0.618) % 1), (i % 2 ? 1 : -1) * (0.3 + 1.1 * ((i * 0.75) % 1))); late.push(...of(i % 4 ? 'cockgold' : 'cockred', lock(add(o.q, o.n, -0.015), add(add(o.n, o.g, -0.9), Y, -0.8), 0.2, 0.017, P.hair, 0.8))); }
    const comb = of('comb', tube([add(h, [0.13, 0.13, 0]), add(h, [0.02, 0.17, 0]), add(h, [-0.1, 0.13, 0])], 0.028, 10, P.hat, 0.02), seq(5, (i) => { const x = 0.12 - 0.062 * i, k = [0.09, 0.13, 0.15, 0.13, 0.09][i]; return [cap(add(h, [x, 0.145, 0]), add(h, [x - 0.03, 0.15 + k, 0]), 0.03, 0.014, P.hat, 0.02)]; })), wattle = of('comb', both((e) => [ell(add(h, [0.12, -0.27, 0.035 * e]), [0.035, 0.072, 0.02], P.hat, 0.01)]));
    const wings = both((e) => folded(e, [X + 0.14, 0.82, 0.19 * e], [X - 0.42, 0.72, 0.18 * e], 0.13, ['cockred', 'cockred', 'cockgreen', 'eagledark'], { long: 0.32 })), legs = both((e) => [...leg(null, [X - 0.02, 0.4, 0.11 * e], [X + 0.05, 0.05, 0.12 * e], 0.029, { tone: 'beakyellow', toes: 0.18 }), ...hard(of('hoof', cap([X + 0.02, 0.17, 0.1 * e], [X - 0.06, 0.2, 0.09 * e], 0.017, 0.007, P.legs)))]);
    const thighs = both((e) => [loft([[X - 0.01, 0.38, 0.11 * e, 0.045, 0.045, 0.042], [X - 0.04, 0.52, 0.12 * e, 0.095, 0.1, 0.08], [X - 0.05, 0.68, 0.11 * e, 0.13, 0.13, 0.1]], P.legs, 0.05, 10, [1, 0, 0])]);
    return finish(s, [plumed('rooster', body, [thighs])], [...hard(late), ...comb, ...wattle, ...hard(wings), ...hard(legs)], { blend: 0.08 });
  } },
  penguin: { name: 'Penguin', head: [0.1, 1.38, 0.74], ears: 0.6, build(s) {
    const X = s.core.c[0], h = s.head.c, body = loft([[X - 0.2, 0.08, 0, 0.12, 0.17, 0.17], [X - 0.1, 0.24, 0, 0.23, 0.26, 0.27], [X - 0.03, 0.55, 0, 0.27, 0.3, 0.33], [X, 0.86, 0, 0.24, 0.27, 0.3], [X + 0.02, 1.1, 0, 0.18, 0.2, 0.22], [X + 0.04, h[1] - 0.08, 0, 0.13, 0.13, 0.15]], P.body, 0, 40, [-1, 0, 0]);
    const wings = both((e) => [loft([[X + 0.02, 1.03, 0.2 * e, 0.09, 0.09, 0.05], [X, 0.84, 0.35 * e, 0.105, 0.09, 0.035], [X - 0.03, 0.6, 0.45 * e, 0.09, 0.075, 0.026], [X - 0.07, 0.4, 0.5 * e, 0.045, 0.035, 0.018]], P.wings, 0.04, 20, [1, 0, 0])]), tail = loft([[X - 0.44, 0.02, 0, 0.025, 0.02, 0.05], [X - 0.32, 0.09, 0, 0.04, 0.04, 0.085], [X - 0.2, 0.2, 0, 0.08, 0.08, 0.11]], P.tail, 0.04, 10);
    const feet = both((e) => [...of('penguinfoot', ell([X + 0.06, 0.03, 0.15 * e], [0.12, 0.035, 0.075], P.legs, 0.02), [-1, 0, 1].map((i) => cap([X + 0.08, 0.032, (0.15 + 0.03 * i) * e], [X + 0.24, 0.026, (0.155 + 0.068 * i) * e], 0.032, 0.023, P.legs, 0.025)), { ...sheet('petal', [X + 0.05, 0.022, 0.15 * e], [1, 0, 0], [0, 0, 1], 0.19, P.legs, { thick: 0.013, wide: 1.6 }), k: 0.01 }), ...hard(of('hoof', [-1, 0, 1].map((i) => cap([X + 0.245, 0.026, (0.156 + 0.069 * i) * e], [X + 0.29, 0.014, (0.158 + 0.078 * i) * e], 0.0155, 0.007, P.legs))))]);
    return finish(s, [skin('penguin', [body, wings, tail], [X, 0.7, 0], 0.3)], feet, { blend: 0.14 });
  } },
  butterfly: { name: 'Butterfly', head: [0.44, 0.98, 0.5], ears: 0.55, build(s) {
    const X = s.core.c[0], h = s.head.c, abdomen = loft([[X - 0.7, 0.5, 0, 0.03, 0.03, 0.03], [X - 0.55, 0.56, 0, 0.07, 0.07, 0.07], [X - 0.3, 0.68, 0, 0.095, 0.095, 0.095], [X - 0.08, 0.78, 0, 0.075, 0.075, 0.075]], P.body, 0, 26), chest = loft([[X - 0.1, 0.77, 0, 0.08, 0.08, 0.08], [X + 0.06, 0.84, 0, 0.14, 0.13, 0.125], [X + 0.22, 0.91, 0, 0.14, 0.13, 0.12], [h[0] - 0.05, h[1] - 0.01, 0, 0.12, 0.12, 0.11]], P.body, 0.02, 18), wings = [], groups = [];
    for (const e of [1, -1]) {
      const wing = (leaf, q, d, side, long, o, kind) => { const x = unit(d), y = unit(add(side, x, -(side[0] * x[0] + side[1] * x[1] + side[2] * x[2]))), z = cross(x, y); groups.push({ before: [{ ...sheet(leaf, q, x, y, long, P.wings, { thick: 0.0145, ...o }), R: [...x, ...y, ...z] }], after: [], post: post(kind, { c: q, d: z, u: x, v: y, point: true, flat: true }, long) }); };
      wing('forewing', [X + 0.12, 0.92, 0.06 * e], [0.05, 0.75, 1 * e], [1, 0.25, 0.05 * e], 1.2, { cup: 0.08, bow: 0.1 * e, wide: 1.15 }, 'monarch');
      wing('hindwing', [X - 0.0, 0.88, 0.06 * e], [-0.75, 0.32, 0.85 * e], [0.75, 0.5, 0.5 * e], 0.86, { cup: 0.08, bow: 0.08 * e, wide: 0.86 }, 'monarch');
      for (const [i, x] of [0.2, 0.08, -0.04].entries()) wings.push(...of('ink', tube([[X + x, 0.78, 0.08 * e], [X + x + [0.12, 0.02, -0.14][i], 0.55, 0.3 * e], [X + x + [0.14, 0.02, -0.18][i], 0.3, 0.32 * e], [X + x + [0.26, 0.02, -0.32][i], 0.02, 0.42 * e]], [0.024, 0.021, 0.018, 0.016], 16, P.legs)));
      wings.push(...of('ink', tube([add(h, [0.03, 0.12, 0.03 * e]), add(h, [0.12, 0.32, 0.12 * e]), add(h, [0.28, 0.44, 0.22 * e])], 0.0115, 14, P.hat), ell(add(h, [0.295, 0.452, 0.227 * e]), [0.034, 0.022, 0.022], P.hat)));
    }
    return finish(s, [skin('beefur', [chest], [X, 0.85, 0], 0.12), { before: [abdomen], after: [], post: post('abdomen', lineOf(abdomen.nodes.filter((_, i) => i % 3 === 0), 24), 0.09) }, ...groups], wings, { blend: 0.05 });
  } },
  bee: { name: 'Bumblebee', head: [0.56, 0.78, 0.6], ears: 0.55, build(s) {
    const X = s.core.c[0], h = s.head.c, next = random('bee'), abdomen = loft([[X - 0.82, 0.5, 0, 0.03, 0.04, 0.04], [X - 0.68, 0.58, 0, 0.17, 0.17, 0.18], [X - 0.42, 0.68, 0, 0.28, 0.27, 0.3], [X - 0.14, 0.72, 0, 0.23, 0.23, 0.25], [X - 0.02, 0.74, 0, 0.13, 0.13, 0.14]], P.body, 0, 30), chest = loft([[X - 0.06, 0.74, 0, 0.12, 0.12, 0.13], [X + 0.1, 0.78, 0, 0.23, 0.21, 0.23], [X + 0.3, 0.79, 0, 0.21, 0.2, 0.21], [h[0] - 0.07, h[1], 0, 0.15, 0.15, 0.145]], P.body, 0.03, 20), hair = [], wings = [];
    for (let i = 0; i < 420; i++) { const back = i % 5 < 3, L = back ? abdomen : chest, u = 0.05 + 0.88 * ((i * 0.618) % 1), o = on(L, u, i * 2.4), x = (o.q[0] - X) , tone = back ? (x < -0.68 ? 'swanwing' : x < -0.5 ? 'ink' : x < -0.34 ? 'beegold' : 'ink') : x < 0.02 || x > 0.28 ? 'beegold' : 'ink'; hair.push(...of(tone, lock(add(o.q, o.n, -0.02), add(add(o.n, o.g, back ? -0.7 : -0.35), [next() - 0.5, next() - 0.5, next() - 0.5], 0.5), 0.085, 0.0135, P.hair, 0.2, 2))); }
    for (const e of [1, -1]) {
      for (const [q, d, side, long] of [[[X + 0.16, 0.97, 0.12 * e], [-0.75, 0.62, 0.8 * e], [0.8, 0.5, 0.35 * e], 0.86], [[X + 0.04, 0.93, 0.13 * e], [-1, 0.25, 0.75 * e], [0.6, 0.6, 0.5 * e], 0.56]]) { const x = unit(d), y = unit(add(side, x, -(side[0] * x[0] + side[1] * x[1] + side[2] * x[2]))), z = cross(x, y); wings.push(...of('beewing', { ...sheet('beewing', q, x, y, long, P.wings, { thick: 0.0125, wide: 1.45 }), R: [...x, ...y, ...z] }), ...of('ink', [[0.2, 0.24], [0.08, 0.12], [-0.06, -0.06], [-0.19, -0.26]].map(([a, b]) => tube([[0.02, 0.0], [0.42, a * 0.85], [0.86, b * 0.55]].map(([u, v]) => add(add(q, x, u * long), y, v * long * 1.45)), [0.0165, 0.0135, 0.0105], 10, P.wings)))); }
      for (const [i, x] of [0.28, 0.12, -0.04].entries()) wings.push(...of('ink', tube([[X + x, 0.62, 0.14 * e], [X + x + [0.12, 0.0, -0.16][i], 0.6, 0.42 * e], [X + x + [0.16, 0.0, -0.26][i], 0.28, 0.5 * e], [X + x + [0.26, 0.02, -0.4][i], 0.025, 0.56 * e]], [0.042, 0.038, i === 2 ? 0.05 : 0.032, 0.02], 18, P.legs)), ...(i === 2 ? of('beegold', ell([X + x - 0.25, 0.32, 0.505 * e], [0.05, 0.085, 0.04], P.legs)) : []));
      wings.push(...of('ink', tube([add(h, [0.08, 0.1, 0.04 * e]), add(h, [0.16, 0.24, 0.1 * e]), add(h, [0.3, 0.25, 0.15 * e])], 0.0145, 12, P.hat)));
    }
    return finish(s, [skin('beefur', [abdomen, chest], [X, 0.7, 0], 0.25)], [...hard(hair), ...wings], { blend: 0.06 });
  } },
};
