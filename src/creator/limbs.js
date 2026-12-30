// Coordinates that run along every limb: how far along, how far around, how thick there, and how near the next limb is.
// Crafts need them, because yarn, willow and wire follow a leg or a trunk and not the axes of the room.
import { sub, add, unit, cross, len } from './skeleton.js';
import { LOFT, CAP, ELL, SHEET, CYL, CONE, pack, far } from './solids.js';
import { ALL } from './extras.js';
import { loft, sheet, tube } from './nature.js';
import { place } from './posing.js';

const P = Object.fromEntries(ALL.map((n, i) => [n, i])), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], TAU = Math.PI * 2;

/** The limbs of a planned animal (after posing). */
export function limbsOf(job) {
  const list = [], all = [...job.groups.flatMap((g) => g.before), ...job.after].filter((p) => !p.op), line = (nodes, ups, rad, part) => {
    if (nodes.length < 2) return;
    const run = [0]; for (let i = 1; i < nodes.length; i++) run.push(run[i - 1] + len(sub(nodes[i], nodes[i - 1])));
    // The same length counted in girths: patterns laid out in it get smaller where the limb gets thinner, and never stretch.
    const full = [0]; for (let i = 1; i < nodes.length; i++) { const a = Math.max(0.03, rad[i - 1]), b = Math.max(0.03, rad[i]); full.push(full[i - 1] + (run[i] - run[i - 1]) / (TAU * ((a + b) / 2))); }
    list.push({ nodes, ups, rad, run, full, part, long: run.at(-1), id: list.length });
  };
  for (const p of all) if (p.t === LOFT && !p.tone) line(p.nodes, p.ups, p.top.map((t, i) => (t + p.bot[i] + 2 * p.wide[i]) / 4), p.part);
  // Tails and other tubes come as many short pieces: join those that follow each other.
  let chain = null; const close = () => { if (chain && chain.n.length > 3) { const ups = chain.n.map((q, i) => { const g = unit(sub(chain.n[Math.min(chain.n.length - 1, i + 1)], chain.n[Math.max(0, i - 1)])), u = Math.abs(g[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; return unit(add(u, g, -dot(u, g))); }); line(chain.n, ups, chain.r, chain.part); } chain = null; };
  for (const p of all) {
    if (p.t !== CAP || p.tone || ![P.tail, P.legs, P.body, P.back].includes(p.part)) { close(); continue; }
    if (chain && p.part === chain.part && len(sub(p.c, chain.n.at(-1))) < 1e-4) chain.n.push(p.e), chain.r.push(p.b); else { close(); chain = { n: [p.c, p.e], r: [p.a, p.b], part: p.part }; }
  }
  close();
  // Heads are round: a short line from the back to the front
  for (const g of job.groups) { const p = g.before[0]; if (p?.t === ELL && p.part === P.head) { const x = p.R.slice(0, 3), n = Array.from({ length: 9 }, (_, i) => add(p.c, x, p.a * (i / 4 - 1) * 1.02)); line(n, n.map(() => p.R.slice(3, 6)), n.map((_, i) => ((p.b + p.d) / 2) * Math.sqrt(Math.max(0.03, 1 - ((i / 4 - 1) * 0.98) ** 2))), P.head); } }
  for (const p of all) if (p.t === SHEET && p.part === P.ears) list.push({ sheet: pack(p), c: p.c, R: p.R, a: p.a, part: P.ears, id: list.length });
  for (const p of all) if (p.t === CAP && p.part === P.tusks) list.push({ tusk: p, part: P.tusks, id: list.length });
  // Towers and their roofs, posts, stems
  for (const p of all) if ((p.t === CYL || p.t === CONE) && p.a > 0.045 && p.b > 0.045) { const v = p.R.slice(3, 6), n = Array.from({ length: 6 }, (_, i) => add(p.c, v, p.b * (i / 2.5 - 1))); line(n, n.map(() => p.R.slice(0, 3)), n.map((_, i) => (p.t === CONE ? Math.max(0.03, (p.a * (5 - i)) / 5) : p.a)), p.part === P.body ? P.back : p.part); }
  if (!list.some((l) => l.part === P.body)) {
    // A house has no spine: it is seen as one thick column.
    const big = all.filter((p) => p.part === P.body && p.a > 0.08 && p.t !== CAP), lo = [9, 9, 9], hi = [-9, -9, -9]; for (const p of big) for (const i of [0, 1, 2]) { const r = [p.a, p.b, p.d ?? p.a][i]; lo[i] = Math.min(lo[i], p.c[i] - r); hi[i] = Math.max(hi[i], p.c[i] + r); }
    if (big.length) { const n = Array.from({ length: 12 }, (_, i) => [(lo[0] + hi[0]) / 2, lo[1] + ((hi[1] - lo[1]) * i) / 11, (lo[2] + hi[2]) / 2]); line(n, n.map(() => [1, 0, 0]), n.map(() => (hi[0] - lo[0] + hi[2] - lo[2]) / 4), P.body); }
  }
  return list;
}

/** Finds the limb a point belongs to. The result is one object that is used again and again. */
export function finderOf(job) {
  const list = limbsOf(job), { warp } = job, boxes = new Map(), size = 0.15, hit = { limb: null, S: 0, T: 0, R: 0, V: 0, seam: 0, other: null };
  const ratio = (l, x, y, z, out) => {
    if (l.sheet) { const d = Math.abs(far(l.sheet, x, y, z)); if (out) { const q = [x - l.c[0], y - l.c[1], z - l.c[2]], u = dot(q, l.R.slice(0, 3)), v = dot(q, l.R.slice(3, 6)); out.S = Math.hypot(u, v); out.T = Math.atan2(v, u) / TAU; out.U = u; out.V = v; out.R = 0.3; } return d / 0.036; }
    if (l.tusk) { const { c, e, a } = l.tusk, d = sub(e, c), w = [x - c[0], y - c[1], z - c[2]], t = Math.min(1, Math.max(0, dot(w, d) / (dot(d, d) || 1e-9))), k = Math.hypot(w[0] - d[0] * t, w[1] - d[1] * t, w[2] - d[2] * t); if (out) (out.S = t), (out.T = 0), (out.R = a); return (k / (a + 0.012)) * 0.8; }
    // This runs millions of times, so the pieces of the limb lie ready as plain numbers
    const N = l.nodes, D = (l.bits ??= Float64Array.from(N.slice(0, -1).flatMap((a, i) => { const e = sub(N[i + 1], a); return [...a, ...e, dot(e, e) || 1e-9]; }))), last = D.length - 7; let best = 1e9, k = 0, t = 0, raw = 0;
    for (let i = 0; i <= last; i += 7) { const ex = D[i + 3], ey = D[i + 4], ez = D[i + 5], wx = x - D[i], wy = y - D[i + 1], wz = z - D[i + 2], q = (wx * ex + wy * ey + wz * ez) / D[i + 6], h = q < 0 ? 0 : q > 1 ? 1 : q, dx = wx - ex * h, dy = wy - ey * h, dz = wz - ez * h, d = dx * dx + dy * dy + dz * dz; if (d < best) (best = d), (k = i), (t = h), (raw = (i === 0 && q < 0) || (i === last && q > 1) ? q : h); }
    k /= 7;
    const r = l.rad[k] + (l.rad[k + 1] - l.rad[k]) * t;
    if (out) {
      const g = unit(sub(N[k + 1], N[k])), step = l.run[k + 1] - l.run[k], o = add(N[k], sub(N[k + 1], N[k]), t), w = [x - o[0], y - o[1], z - o[2]]; let u = l.ups[k].map((v, i) => v + (l.ups[k + 1][i] - v) * t); u = unit(add(u, g, -dot(u, g))); const s = cross(g, u);
      out.S = l.run[k] + step * raw; out.V = l.full[k] + (l.full[k + 1] - l.full[k]) * raw; out.T = Math.atan2(dot(w, s), dot(w, u)) / TAU; out.R = r;
    }
    return Math.sqrt(best) / Math.max(0.02, r);
  };
  const eyes = [...job.groups.flatMap((g) => [...g.before, ...g.after]), ...job.after].filter((p) => p.t === ELL && !p.op && typeof p.tone === 'string' && p.tone.startsWith('eye')).map((p) => ({ c: warp ? warp.to(p.c) : p.c, r: p.a }));
  const close = (X, y, Z) => {
    const [x, , z] = warp ? warp.from([X, y, Z]) : [X, y, Z], c = [Math.floor(x / size), Math.floor(y / size), Math.floor(z / size)], key = c[0] + 512 + 1024 * (c[1] + 512 + 1024 * (c[2] + 512));
    let near = boxes.get(key);
    if (!near) { const m = c.map((v) => (v + 0.5) * size), d = list.map((l) => ratio(l, ...m, null)); near = list.map((l, i) => [l, d[i]]).filter(([l, v]) => v < (l.sheet ? 6 : l.tusk ? 6 : 1.7 + 0.14 / Math.max(0.05, Math.min(...(l.rad ?? [1]))))).map(([l]) => l); if (!near.length) near = [list[d.indexOf(Math.min(...d))]]; boxes.set(key, near); }
    return [x, z, near];
  };
  /** How far a point is on the side of one group of limbs (above 0) or of all the others (below 0). */
  const between = (X, y, Z, mine, thin = 0.72) => { const [x, z, near] = close(X, y, Z); let a = 1e9, b = 1e9, ga = 3, gb = 3; for (const l of near) { const v = ratio(l, x, y, z, null) * (l.sheet ? thin : 1), g = l.sheet ? 20 : l.tusk ? 0.8 / (l.tusk.a + 0.012) : 1 / Math.max(0.05, l.rad[l.rad.length >> 1]); if (mine(l)) { if (v < a) (a = v), (ga = g); } else if (v < b) (b = v), (gb = g); } return a > 1e8 ? -9 : b > 1e8 ? 9 : (b - a) / (ga + gb); };
  return Object.assign((X, y, Z) => {
    const [x, z, near] = close(X, y, Z);
    let best = 1e9, next = 1e9, own = null, other = null;
    for (const l of near) { const v = ratio(l, x, y, z, null) * (l.sheet ? 0.72 : 1); if (v < best) (next = best), (other = own), (best = v), (own = l); else if (v < next) (next = v), (other = l); }
    ratio(own, x, y, z, hit);
    hit.limb = own; hit.other = other; hit.seam = other ? (next - best) * Math.min(hit.R || 0.1, 0.35) : 9;
    return hit;
  }, { list, eyes, between });
}

/** Measurements of an elephant in a style without limbs of its own (balloons, crystals, slices): the skeleton as simple solids. */
export function figure(s) {
  const { c, l, h, w } = s.core, before = (list) => ({ before: place(list, s), after: [] }), b = Array.from({ length: 13 }, (_, i) => { const u = -0.98 + (1.96 * i) / 12, k = Math.sqrt(1 - u * u); return [c[0] + u * l, c[1], c[2], h * k, h * k, w * k]; }), groups = [before([loft(b.reverse(), P.body)])];
  for (const n of s.heads) { groups.push(before([{ t: ELL, c: n.c, R: [...n.fwd, 0, 1, 0, ...cross(n.fwd, [0, 1, 0])], a: 0.38 * n.s, b: 0.36 * n.s, d: 0.35 * n.s, k: 0, part: P.head, op: 0 }]));
    for (const t of n.trunks) groups.push(before([loft(t.p.map((q, i) => [...q, t.r[i], t.r[i], t.r[i]]), P.trunk, 0, 24)]));
    for (const e of n.ears) groups.push(before([{ ...sheet('earAfrican', add(add(e.base, e.dir, -0.05 * e.s), e.up, -0.07 * e.s), e.dir, e.up, 0.82 * e.s, P.ears), R: [...e.dir, ...e.up, ...e.n] }]));
    for (const t of n.tusks) groups.push(before(tube(t.p, [t.r, t.r * 0.8, t.r * 0.45].slice(0, t.p.length), 8, P.tusks))); }
  for (const g of s.legs) groups.push(before([loft([[g.a[0], g.a[1] + 0.12, g.a[2]], [g.a[0], g.a[1] * 0.6, g.a[2]], [g.a[0], g.a[1] * 0.3, g.a[2]], [g.a[0], 0.02, g.a[2]]].map((q) => [...q, g.r * 1.05, g.r * 1.05, g.r * 1.05]), P.legs, 0, 16)]));
  if (s.tail) groups.push(before(tube(s.tail.p, s.tail.r, 10, P.tail))); return { groups, after: [] };
}
