// Gathers everything a document asks for into one list of solids for the mesher.
import { add, sub, unit, curve, random, bend, derive, only, PARTS } from './skeleton.js';
import { place, placeFrame, put } from './posing.js';
import { extras, ALL } from './extras.js';
import { frames } from './moments.js';
import { CROSS } from './crossings.js';
import { coated } from './nature.js';
import { POSES, strike, bendTrunk } from './poses.js';
import { STYLES, P, clay, bones, ell, box, cap, axes, upright } from './styles.js';
import { ELL, BOX, CYL, TOR, CONE, FLAT, SPRING, BOWL, PYR, GEM, CAP, toAll, size, pack, far } from './solids.js';

export const SHAPES = { ball: 'Ball', box: 'Box', tube: 'Tube', cone: 'Cone', ring: 'Ring', pyramid: 'Pyramid', bowl: 'Bowl', gem: 'Crystal', star: 'Star', heart: 'Heart', moon: 'Moon', gear: 'Gear', spring: 'Spring', drawn: 'Drawn' };
export const FLATS = ['star', 'heart', 'moon', 'gear', 'drawn'];

/** A shape that the user placed, as one or more solids. They stay out of the bending. */
export function solids(shape, index, s, warp) {
  const { kind, p, r = [0, 0, 0], both, rep } = shape;
  const [cx, sx] = [Math.cos(r[0]), Math.sin(r[0])], [cy, sy] = [Math.cos(r[1]), Math.sin(r[1])], [cz, sz] = [Math.cos(r[2]), Math.sin(r[2])];
  // Columns of the Euler XYZ rotation, which three.js uses, become rows here.
  const rows = [[cy * cz, cx * sz + sx * sy * cz, sx * sz - cx * sy * cz], [-cy * sz, cx * cz - sx * sy * sz, sx * cz + cx * sy * sz], [sy, -sx * cy, cx * cy]];
  const one = (c, [X, Y, Z], k = 1) => {
    const base = { c, R: axes(X, Y, Z), k: shape.soft * 0.35, part: 100 + index, u: true, op: { add: 0, cut: 1, keep: 2 }[shape.op] };
    const [a, b, d] = shape.s.map((v) => Math.max(0.02, Math.abs(v) * k)), m = Math.min(a, b, d);
    if (kind === 'ball') return { ...base, t: ELL, a, b, d };
    if (kind === 'box') return { ...base, t: BOX, a, b, d, q: m * 0.12 };
    if (kind === 'tube') return { ...base, t: CYL, a: (a + d) / 2, b, q: m * 0.1 };
    if (kind === 'cone') return { ...base, t: CONE, a: (a + d) / 2, b, d };
    if (kind === 'pyramid') return { ...base, t: PYR, a: (a + d) / 2, b, d };
    if (kind === 'bowl') return { ...base, t: BOWL, a, b, d };
    if (kind === 'gem') return { ...base, t: GEM, a: (a + d) / 2.2, b, d };
    if (kind === 'spring') return { ...base, t: SPRING, a: (a + d) / 2, b, d };
    if (kind === 'ring') return { ...base, t: TOR, a: (a + d) / 2, b: b * 0.35 };
    return { ...base, t: FLAT, kind, a, b, d, points: kind === 'drawn' ? shape.points : undefined, round: kind === 'drawn' && shape.round };
  };
  let list = [[p, rows, 1]];
  if (rep?.n > 1 && rep.how === 'ring') {
    // An oval as long and as wide as the body, so that the shapes sit on it like a garland. The first stays where it was put.
    const { l, w } = s.core, [x0, , z0] = put(s, P.body, s.core.c), u = (p[0] - x0) / l, v = (p[2] - z0) / w, far = Math.hypot(u, v), from = Math.atan2(v, u), out = (a) => Math.atan2(Math.sin(a) / w, Math.cos(a) / l);
    list = Array.from({ length: rep.n }, (_, i) => {
      const a = from + (i / rep.n) * Math.PI * 2, turn = out(a) - out(from), c = Math.cos(turn), q = Math.sin(turn);
      return [[x0 + l * far * Math.cos(a), p[1], z0 + w * far * Math.sin(a)], rows.map((g) => [g[0] * c - g[2] * q, g[1], g[0] * q + g[2] * c]), 1];
    });
  }
  if (rep?.n > 1 && rep.how === 'trunk') {
    list = s.trunks.flatMap((trunk) => { const [c, rr] = curve(trunk.p.map((q) => put(s, P.trunk, q)), 60, trunk.r); return Array.from({ length: rep.n }, (_, i) => { const k = Math.round(4 + (56 * i) / (rep.n - 1)), to = warp?.to ?? ((v) => v), a = to(c[Math.max(0, k - 1)]), b = to(c[Math.min(60, k + 1)]), U = upright(sub(b, a)); const turn = (v) => add(add([U[0] * v[0], U[1] * v[0], U[2] * v[0]], [U[3], U[4], U[5]], v[1]), [U[6], U[7], U[8]], v[2]); return [to(c[k]), rows.map(turn), (rr[k] / trunk.r[1]) * 1.1]; }); });
  }
  const flip = (v) => [v[0], v[1], -v[2]], out = list.map(([c, R, k]) => one(c, R, k));
  if (both && Math.abs(p[2]) > 0.01 && rep?.how !== 'trunk') out.push(...list.map(([c, R, k]) => one(flip(c), R.map(flip), k)));
  return out;
}

/** The feet that stand on the floor, where they really are. */
const feetOf = (s) => (s.posed ? s.legs.map((g, i) => ({ ...g, b: s.legLines[i].foot, planted: s.legLines[i].planted || s.legLines[i].foot[1] < 0.3 })).filter((g) => g.planted) : s.legs);

/** Drips below everything, and puddles where they land. */
function drips(s, amount, seed) {
  const next = random(`${seed}m`), base = place(clay(s, 0.12), s), out = [], n = Math.round(8 + 26 * amount);
  for (let i = 0; i < 400 && out.length < n * 3; i++) {
    const from = base[Math.floor(next() * base.length)];
    if (from.part === P.legs || from.part === P.tusks) continue;
    const c = from.t === CAP ? add(from.c, sub(from.e, from.c), next()) : from.c, w = from.t === CAP ? from.a : from.a * 0.85, z = from.t === CAP ? from.a : from.d * 0.85;
    const q = [c[0] + (next() - 0.5) * 2 * w, 0, c[2] + (next() - 0.5) * 2 * z];
    // Up from the floor to the first skin above it
    let y = 0.02;
    while (y < 3 && toAll(base, [q[0], y, q[2]]) > 0.004) y += 0.03;
    if (y >= 3 || y < 0.12) continue;
    const long = Math.min(y, (0.12 + 0.95 * next() ** 1.7) * amount * 1.2), r = 0.03 + 0.03 * next() * (0.5 + amount);
    const end = y - long;
    out.push({ ...cap([q[0], y + 0.05, q[2]], [q[0], Math.max(0, end), q[2]], r * 1.5, r * 0.62, from.part, 0.11) });
    if (end < 0.04) out.push(ell([q[0], 0, q[2]], [r * (3 + 4 * amount), 0.035 + 0.03 * amount, r * (3 + 3.4 * amount)], from.part, 0.09));
    else out.push(ell([q[0], end, q[2]], [r, r * 1.35, r], from.part, 0.03));
  }
  for (const g of feetOf(s)) out.push(ell([g.b[0], 0, g.b[2]], [g.r * (1 + 1.5 * amount), 0.05 + 0.09 * amount, g.r * (1 + 1.3 * amount)], P.legs, 0.13));
  return out.map((p) => ({ ...p, set: true }));
}

export const warpOf = (s) => bend(s.odd, s.core.c[1] + s.core.h + 0.25);

/** The elephant of a crossing: its head and trunk keep their pose, the rest is the other animal's. */
function crossed(doc) {
  const d = structuredClone(doc), p = d.pose, was = POSES[p.id] ?? {}, r = Math.PI / 180;
  strike(d, 'standing');
  Object.assign(p.body, { arch: 0, curl: 0 });
  Object.assign(p.head, { nod: (was.look ?? 0) * r, turn: Math.max(-55, Math.min(55, was.turn ?? 0)) * r, tilt: (was.tilt ?? 0) * r });
  const kin = CROSS[doc.idea.animal] ?? CROSS.lion;
  d.look = { ...d.look, likeness: 1, exaggerate: 0, chance: 0 };
  if (kin.head) { Object.assign(p.body, { l: 0.5, h: 0.4, w: 0.35, y: 1 }); Object.assign(p.head, { x: kin.head[0] - 0.5, y: kin.head[1] - 1, s: kin.head[2] }); }
  kin.pose?.(p);
  if (was.trunk) bendTrunk(p, was.trunk);
  if (was.ears) p.ears.spread = was.ears[0];
  if (kin.head) p.ears.s *= kin.ears ?? 0.8;
  return d;
}

/** Several moments of one elephant in a single solid, like a photo with a long exposure. */
function moments(doc, help) {
  const all = frames(doc), k = all.length, main = plan({ ...all[k - 1].doc, idea: null }, { ...help, bones: false, links: null }), groups = [], after = [];
  const lo = [1e9, 0, 1e9], hi = [-1e9, 0, -1e9], parts = [];
  all.forEach(({ doc: d, at, turn }, i) => {
    const one = i === k - 1 ? main : plan({ ...d, idea: null, shapes: [], base: false }, help), c = Math.cos(turn), s = Math.sin(turn);
    const back = k > 1 && !['spin', 'nod', 'sweep'].includes(doc.idea.film) ? 1 - 0.62 * (doc.idea.fade ?? 0.5) * (1 - i / (k - 1)) : 1, slim = 0.45 + 0.55 * back;
    const v = (q) => [q[0] * c - q[2] * s, q[1], q[0] * s + q[2] * c], go = (q) => { const w = v([q[0], q[1], q[2] * back]); return [w[0] + at[0], w[1] + at[1], w[2] + at[2]]; };
    // The past is a little slimmer, so that the present stands out.
    const prim = (p) => ({ ...p, ...(back < 1 ? { a: p.a * slim, b: p.t === 4 ? p.b * slim : p.t === 1 ? p.b * slim : p.b, ...(p.d ? { d: p.d * back } : {}) } : {}), c: go(p.c), ...(p.e ? { e: go(p.e) } : {}), ...(p.nodes ? { nodes: p.nodes.map(go), ups: p.ups.map(v) } : {}), ...(p.R ? { R: [0, 3, 6].flatMap((r) => v([p.R[r], p.R[r + 1], p.R[r + 2]])) } : {}) });
    const frame = (f) => f && (f.points ? { ...f, points: Array.from({ length: f.points.length / 3 }, (_, j) => go(f.points.slice(3 * j, 3 * j + 3))).flat() } : { ...f, c: go(f.c), d: v(f.d), u: v(f.u), v: v(f.v) });
    for (const g of one.groups) groups.push({ before: g.before.map(prim), after: g.after.map(prim), post: g.post && { ...g.post, ...(g.post.frame ? { frame: frame(g.post.frame) } : {}), ...(g.post.lines ? { lines: g.post.lines.map((l) => ({ ...l, ...frame(l) })) } : {}) } });
    after.push(...one.after.map(prim));
    parts.push(...one.parts.map(prim));
    for (const x of [one.lo[0], one.hi[0]]) for (const z of [one.lo[2], one.hi[2]]) { const q = go([x, 0, z]); for (const a of [0, 2]) (lo[a] = Math.min(lo[a], q[a])), (hi[a] = Math.max(hi[a], q[a])); }
    hi[1] = Math.max(hi[1], one.hi[1] + at[1]);
  });
  return { ...main, groups, after, parts, lo, hi };
}

export function plan(doc, help = {}) {
  if (doc.idea?.kind === 'moments') return moments(doc, help);
  const cross = doc.idea?.kind === 'cross' ? CROSS[doc.idea.animal] ?? CROSS.lion : null;
  if (cross) doc = { ...crossed(doc), mix: {} };
  const s = derive(doc), style = STYLES[doc.style] ?? STYLES.clay, d = doc.look.detail ?? 0.5, warp = warpOf(s);
  const mix = Object.entries(doc.mix ?? {}).filter(([part, id]) => PARTS.includes(part) && STYLES[id] && id !== doc.style && id !== 'facet');
  const groups = [], rest = PARTS.filter((n) => !mix.some(([part]) => part === n));
  const mark = (built, parts) => built.whole ? built.prims.map((q) => (q.part === undefined ? { ...q, part: undefined } : q)) : built.prims;
  const include = (id, parts, detail) => {
    const built = cross ? coated(cross.build(s, doc.idea.d ?? 0.5, doc), cross.coat, doc.idea.head) : STYLES[id].build(parts.length === PARTS.length ? s : only(s, parts), detail, doc);
    // A solid block needs its own way of drawing when it is only one part among others.
    if (built.groups) {
      // Styles that treat every limb by itself. Rods that hold them together go to all of them.
      built.groups.forEach((g, i) => groups.push({ before: [...g.before], after: [...(g.after ?? []), ...(i ? [] : built.after ?? [])], post: g.post || undefined }));
      if (!built.groups.length) groups.push({ before: [], after: [], post: undefined });
    } else groups.push({ before: mark(built, parts), after: [...(built.after ?? [])], post: id === 'blocks' && !mix.length ? undefined : built.post });
    return built;
  };
  const main = include(doc.style in STYLES ? doc.style : 'clay', rest, d);
  const byStyle = new Map();
  for (const [part, id] of mix) byStyle.set(id, [...(byStyle.get(id) ?? []), part]);
  for (const [id, parts] of byStyle) include(id, parts, 0.45);
  if (mix.length) for (const [part] of mix) {
    // A soft joint, so that a part in another style is never loose.
    if (part === 'head' || part === 'trunk') for (const h of s.heads) groups[0].before.push(part === 'head' ? ell(h.c, [0.2, 0.2, 0.2].map((v) => v * h.s), P.head) : cap(h.c, h.trunks[0].p[1], 0.12 * h.s, 0.09 * h.s, P.trunk));
    if (part === 'legs') for (const g of s.legs) groups[0].before.push(cap(add(g.a, [0, 0.15, 0]), g.a, g.r * 0.6, g.r * 0.5, P.legs));
    if (part === 'body') groups[0].before.push(...s.legs.map((g) => cap(g.a, s.core.c, g.r * 0.5, 0.1, P.body)), ...s.heads.map((h) => cap(s.core.c, h.c, 0.12, 0.12, P.body)));
  }
  // Extra parts: large ones take on the pattern of the style, small ones stay solid.
  const { big, small } = extras(s, doc), fine = ['lattice', 'cells', 'shatter', 'terrace', 'blocks'].includes(groups[0].post?.type) || main.whole || !groups[0].post;
  const late = [...(main.late ?? [])];
  if (main.groups || !fine) late.push(...big, ...small);
  else { groups[0].before.push(...big.filter((q) => !q.op)); late.push(...big.filter((q) => q.op), ...small); }
  if (s.odd.melt > 0.02) { if (main.groups) groups.push({ before: drips(s, s.odd.melt, doc.look.seed), after: [], post: undefined }); else groups[0].before.push(...drips(s, s.odd.melt, doc.look.seed)); }
  const after = [];
  if (main.rock) for (const [c, r] of [[[0.05, 0.2, 0], [0.62, 0.36, 0.5]], [[0.4, 0.1, 0.18], [0.5, 0.22, 0.42]], [[-0.36, 0.1, -0.12], [0.56, 0.24, 0.46]]]) after.push({ ...ell(add([s.joint.C[0], 0, 0], c), r, P.feet, 0.06), tone: 'stone', set: true });
  if (s.f.hole > 0.05 && !['melted', 'stone', 'line', 'bones', 'temple', 'machine'].includes(doc.style) && rest.includes('body')) {
    const { c, l, h, w } = s.core;
    groups[0].after.push({ ...ell(add(c, [-l * 0.1, 0.02, 0]), [l * 0.42 * s.f.hole, h * 0.42 * s.f.hole, w * 4], P.body, 0.12), op: 1 });
  }
  let cuts = false;
  (doc.shapes ?? []).forEach((shape, i) => {
    if (shape.off) return;
    if (shape.op !== 'add') cuts = true;
    (cuts || main.groups ? after : groups[0].before).push(...solids(shape, i, s, warp));
  });
  after.unshift(...late);
  if (help.bones) after.push(...bones(s, 0.05).map((q) => ({ ...q, join: true }))); // rods that join loose pieces
  for (const q of help.links ?? []) after.push({ ...cap(q.c, q.e, q.r, q.r, P.body, 0.02), u: true });

  // From the straight elephant to its pose
  for (const g of groups) {
    const part = g.before[0]?.part;
    if (g.post?.frame && !g.before[0]?.set) g.post = { ...g.post, frame: placeFrame(g.post.frame, s, part) };
    if (g.post?.lines) g.post = { ...g.post, lines: g.post.lines.map((l) => ({ ...l, ...placeFrame(l, s, P.trunk) })) };
    g.before = place(g.before, s); g.after = place(g.after, s);
  }
  after.splice(0, 1e9, ...place(after, s));

  const lo = [1e9, 0, 1e9], hi = [-1e9, 0, -1e9];
  for (const p of [...groups.flatMap((g) => [...g.before, ...g.after]), ...after]) {
    if (p.op) continue;
    const far = size(p);
    for (const [c, r] of p.t === CAP ? [[p.c, p.a], [p.e, p.b]] : [[p.c, far]]) {
      hi[1] = Math.max(hi[1], c[1] + r);
      const bent = warp && !p.u;
      for (const h of bent ? [0, r, -r, r / 2, -r / 2] : [0]) {
        const y = Math.max(0, c[1] + h), q = bent ? warp.to([c[0], y, c[2]]) : c, k = bent ? r * warp.wide(y) : r;
        for (const a of [0, 2]) (lo[a] = Math.min(lo[a], q[a] - k)), (hi[a] = Math.max(hi[a], q[a] + k));
      }
    }
  }
  // Very soft joins swell beyond the solids themselves.
  const swell = Math.max(0, ...groups.flatMap((g) => g.before.map((p) => p.k)), ...after.map((p) => (p.u ? 0 : p.k))) - 0.2;
  if (swell > 0) for (const a of [0, 1, 2]) (hi[a] += swell * 0.6), a !== 1 && (lo[a] -= swell * 0.6);
  const plate = doc.base === true || Boolean(help.com) || Boolean(main.base && doc.base !== false);
  if (plate) {
    // A low plate for elephants that would not stand by themselves.
    const feet = feetOf(s).map((g) => (warp ? warp.to(g.b) : g.b)), mid = help.com?.[0] ?? (lo[0] + hi[0]) / 2;
    const x0 = Math.min(mid - 0.3, ...feet.map((q) => q[0] - 0.2)), x1 = Math.max(mid + 0.3, ...feet.map((q) => q[0] + 0.24)), side = Math.max(0.36, ...feet.map((q) => Math.abs(q[2]) + 0.16), Math.abs(help.com?.[2] ?? 0) + 0.25);
    after.push({ ...box([(x0 + x1) / 2, 0.025, 0], [(x1 - x0) / 2, 0.045, side], 0.03, P.legs), u: true });
    lo[0] = Math.min(lo[0], x0 - 0.1); hi[0] = Math.max(hi[0], x1 + 0.1);
    lo[2] = Math.min(lo[2], -side - 0.1); hi[2] = Math.max(hi[2], side + 0.1);
  }
  const bumps = doc.look.chance > 0.05 && ['facet', 'melted', 'clay'].includes(doc.style) ? doc.look.chance * 0.03 : 0;
  const parts = place([...clay(s, 0.1), ...[...big, ...small].filter((q) => !q.op), ...s.eyes.map((e) => ell(e.c, [e.r * 1.25, e.r * 1.25, e.r * 1.25], ALL.indexOf('eyes')))], s), shapes = [...groups[0].before, ...after].filter((p) => p.part >= 100);
  return { plate, skeleton: s, warp, groups, after, bumps, lo, hi, parts, shapes, blend: main.blend, natural: (cross || style.natural) && doc.natural !== false, facets: cross ? undefined : style.facets?.(d), voxel: cross || mix.length ? undefined : style.voxel?.(d) };
}

/** Tells which part is nearest to a point, and how far it is. Used for pointing. */
export function finder(job) {
  const parts = job.parts.map(pack), shapes = job.shapes.filter((p) => !p.op).map(pack), { warp } = job;
  return (q) => {
    const v = warp ? warp.from(q) : q;
    let best = 1e9, part = 0;
    for (const p of parts) { const d = far(p, v[0], v[1], v[2]); if (d < best) (best = d), (part = p.part); }
    for (const p of shapes) { const d = far(p, q[0], q[1], q[2]); if (d < best) (best = d), (part = p.part); }
    return { d: best / (warp?.stretch ?? 1), part };
  };
}
