// The part settings for animals that do not have an elephant's body: length, height, belly, legs, neck, tail.
// One rule says where every point of space goes; each solid follows it, and small things keep their size.
import { add, sub, unit, cross, len, factors } from './skeleton.js';
import { CAP, TOR, CYL, CONE, SHEET, LOFT } from './solids.js';
import { ALL } from './extras.js';
import { fresh } from './fresh.js';

const P = Object.fromEntries(ALL.map((n, i) => [n, i])), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const SMALL = 0.045;

/** What the sliders ask for, compared with an elephant nobody has touched. */
export function wishes(doc) {
  const p = doc.pose, r = fresh().pose, f = factors({ ...doc.look, likeness: 1 }), by = (v, w, k = 1) => clamp((v / w) * k, 0.35, 2.8);
  const w = {
    L: by(p.body.l, r.body.l, f.bodyL), H: by(p.body.h, r.body.h, f.bodyH), W: by(p.body.w, r.body.w, f.bodyW), belly: p.body.belly ?? 0, chest: p.body.chest ?? 0,
    legs: by(p.body.y, r.body.y, f.high), thick: by(p.legs.r, r.legs.r, f.legR), flare: p.legs.flare ?? 0, stance: p.legs.stance ?? 1,
    tail: by(len(p.tail.tip), len(r.tail.tip)), plump: by(p.tail.r, r.tail.r), neck: [p.head.x - r.head.x, p.head.y - r.head.y],
  };
  w.none = [w.L, w.H, w.W, w.legs, w.thick, w.stance, w.plump].every((v) => Math.abs(v - 1) < 0.004) && Math.abs(w.tail - 1) < 0.12 && !w.belly && !w.chest && !w.flare && Math.hypot(...w.neck) < 0.004;
  if (Math.abs(w.tail - 1) < 0.12) w.tail = 1; // poses hold the tail a little differently
  return w;
}

/** The rule for one animal. `solids` are those of its body, `head` is where its head sits. */
export function reshaper(solids, head, w, { limbs = true, tailAt = null } = {}) {
  const lofts = solids.filter((p) => p.t === LOFT && p.part === P.body && !p.tone), fat = (p) => p.nodes.reduce((m, _, i) => Math.max(m, (p.top[i] + p.bot[i]) * p.wide[i]), 0), main = lofts.sort((a, b) => fat(b) - fat(a))[0];
  const big = solids.filter((p) => p.part === P.body && p.a > 0.09 && p.t !== LOFT);
  let c, l, h, wide, upright = false;
  if (main) {
    // The trunk of the body: where it is thick, without neck and tail
    const size = main.nodes.map((_, i) => main.top[i] + main.bot[i]), most = Math.max(...size), at = main.nodes.map((q, i) => [q, i]).filter(([, i]) => size[i] > most * 0.6), xs = at.map(([q]) => q[0]), ys = at.map(([q]) => q[1]);
    upright = Math.max(...ys) - Math.min(...ys) > Math.max(...xs) - Math.min(...xs) + 0.05;
    const mid = [(Math.max(...xs) + Math.min(...xs)) / 2, 0, 0], y1 = Math.max(...at.map(([q, i]) => q[1] + (upright ? 0 : main.top[i]))), y0 = Math.min(...at.map(([q, i]) => q[1] - (upright ? 0 : main.bot[i])));
    // Its height is measured in the middle, where a saddle would lie.
    const m = at.reduce((b, v) => (Math.abs(v[0][0] - mid[0]) < Math.abs(b[0][0] - mid[0]) ? v : b)), up = upright ? y1 : m[0][1] + main.top[m[1]], down = upright ? y0 : m[0][1] - main.bot[m[1]];
    c = [mid[0], (up + down) / 2, 0]; h = (up - down) / 2; wide = Math.max(...at.map(([, i]) => main.wide[i])); l = upright ? Math.max(...at.map(([, i]) => main.top[i])) : (Math.max(...xs) - Math.min(...xs)) / 2 + most * 0.25;
  } else {
    const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const p of big) [p.a, p.b, p.d ?? p.a].forEach((r, i) => { lo[i] = Math.min(lo[i], p.c[i] - r); hi[i] = Math.max(hi[i], p.c[i] + r); });
    c = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, 0]; l = (hi[0] - lo[0]) / 2; h = (hi[1] - lo[1]) / 2; wide = (hi[2] - lo[2]) / 2;
  }
  const under = c[1] - h, stands = limbs && under > 0.05 && solids.some((p) => p.part === P.legs), foot = Math.min(0.1, under * 0.45), tall = stands ? under * w.legs : under, k = stands ? Math.max(0.12, (Math.max(tall, foot * 1.2) - foot) / (under - foot)) : 1;
  // Only legs grow; what hangs below the belly for other reasons moves along with it.
  const Y = (y, leg) => (!leg && stands && y <= under ? Math.max(y * 0.5, y + tall - under) : !stands ? (y <= under ? y : under + (y - under) * w.H) : y <= foot ? y : y <= under ? foot + (y - foot) * k : tall + (y - under) * w.H);
  const body = (q, leg = false) => {
    let [x, y, z] = q;
    if (tailAt !== null && x < c[0] + tailAt) x = c[0] + tailAt + (x - c[0] - tailAt) * w.tail;
    // Belly and chest swell around the middle line of the body
    const on = stands ? ease((y - under + 0.16) / 0.2) : 1;
    // What stands far from the middle line, like a tail or an arm, is left alone.
    if (upright) { const u = (y - c[1]) / (h || 1), close = 1 - ease((Math.hypot(x - c[0], z) / (l || 1) - 1.15) / 1.3), g = 1 + on * close * (0.42 * w.belly * Math.exp(-(((u + 0.25) * 1.9) ** 2)) + 0.24 * w.chest * clamp(u, -1, 1)); x = c[0] + (x - c[0]) * g; z *= g; }
    else { const u = (x - c[0]) / (l || 1), dy = y - c[1], close = 1 - ease((Math.hypot(dy / (h || 1), z / (wide || 1)) - 1.4) / 1.2), g = 1 + on * close * (0.24 * w.chest * clamp(u, -1, 1)), b = 1 + on * close * 0.42 * w.belly * Math.exp(-(((u + 0.08) * 1.7) ** 2)); y = c[1] + dy * g * (dy < 0 ? b : 1 + (b - 1) * 0.2); z *= g * (1 + (b - 1) * 0.8); }
    return [c[0] + (x - c[0]) * w.L, Y(y, leg), z * w.W];
  };
  const there = body(head), shift = [w.neck[0], w.neck[1], 0], far = Math.max(0.5, len(shift) * 1.7);
  let leg = false;
  const F = (q) => { const v = body(q, leg); return add(v, shift, 1 - ease((len(sub(v, there)) - 0.1) / far)); };

  // Legs: everything sits around a bone
  const bones = []; for (const p of solids) if (p.part === P.legs) { if (p.t === LOFT) for (let i = 1; i < p.nodes.length; i++) bones.push([p.nodes[i - 1], p.nodes[i], (p.top[i] + p.wide[i]) / 2]); else if (p.t === CAP && Math.max(p.a, p.b) > 0.019) bones.push([p.c, p.e, p.a]); }
  const nearest = (q) => { let best = 9, at = null, r = 0; for (const [a, b, s] of bones) { const d = sub(b, a), t = clamp(dot(sub(q, a), d) / (dot(d, d) || 1e-9)), e = add(a, d, t), m = len(sub(q, e)); if (m < best) (best = m), (at = e), (r = s); } return { at, r, d: best }; };
  const girth = (y) => w.thick * (1 + 0.45 * w.flare * (1 - clamp(y / (under || 1))) ** 2 - 0.1 * w.flare), aside = (q) => (w.stance === 1 || !stands ? q : [q[0], q[1], q[2] * (1 + (w.stance - 1) * (1 - ease(q[1] / under)))]);
  const legs = Math.abs(w.thick - 1) > 0.004 || w.flare || w.stance !== 1;
  // Tail: grows out of its root
  const tails = solids.filter((p) => p.part === P.tail), ends = (p) => (p.t === LOFT ? p.nodes : p.t === CAP ? [p.c, p.e] : p.t === SHEET ? [p.c, add(p.c, p.R.slice(0, 3), p.a)] : [p.c]); let root = null, tip = null;
  if (tails.length) { const all = tails.flatMap(ends), core = main ? main.nodes : [c]; root = all.reduce((m, q) => { const d = Math.min(...core.map((n) => len(sub(n, q)))); return d < m[1] ? [q, d] : m; }, [all[0], 9])[0]; tip = all.reduce((m, q) => (len(sub(q, root)) > len(sub(m, root)) ? q : m), root); }
  const grown = (q) => { const v = add(root, sub(q, root), w.tail); return [v[0], Math.max(v[1], Math.min(q[1], 0.03)), v[2]]; };

  const before = (p) => {
    if (legs && bones.length && (p.part === P.legs || (p.part === P.hair && p.c[1] < under))) {
      const mine = p.t === LOFT || (p.t === CAP && Math.max(p.a, p.b) > 0.019) || p.part === P.legs;
      if (p.t === LOFT) return { ...p, nodes: p.nodes.map(aside), top: p.top.map((v, i) => v * girth(p.nodes[i][1])), bot: p.bot.map((v, i) => v * girth(p.nodes[i][1])), wide: p.wide.map((v, i) => v * girth(p.nodes[i][1])) };
      if (p.t === CAP && Math.max(p.a, p.b) > 0.019 && p.part === P.legs) { const on = (q) => { const n = nearest(q); return aside(add(n.at, sub(q, n.at), girth(q[1]))); }; return { ...p, c: on(p.c), e: on(p.e), a: p.a * girth(p.c[1]), b: p.b * girth(p.e[1]) }; }
      const n = nearest(p.c); if (!mine && n.d > n.r + 0.07) return p;
      const g = girth(p.c[1]), move = sub(aside(add(n.at, sub(p.c, n.at), g)), p.c), s = p.part === P.legs ? Math.sqrt(g) : 1;
      return { ...p, c: add(p.c, move), ...(p.e ? { e: add(p.e, move) } : {}), ...(p.t === SHEET ? { a: p.a * g, b: p.b * g } : { a: p.a * s, b: p.b * s, ...(p.d ? { d: p.d * s } : {}) }) };
    }
    if (root && p.part === P.tail && (w.tail !== 1 || w.plump !== 1)) {
      const s = w.plump;
      if (p.t === LOFT) return { ...p, nodes: p.nodes.map(grown), top: p.top.map((v) => v * s), bot: p.bot.map((v) => v * s), wide: p.wide.map((v) => v * s) };
      if (p.t === CAP) return { ...p, c: grown(p.c), e: grown(p.e), a: p.a * s, b: p.b * s };
      if (p.t === SHEET) return { ...p, c: grown(p.c), a: p.a * w.tail, b: p.b * w.tail, wide: (p.wide ?? 1) * clamp(s / w.tail, 0.6, 1.7) };
      return { ...p, c: grown(p.c), a: p.a * s, b: p.b * s, ...(p.d ? { d: p.d * s } : {}) };
    }
    return p;
  };
  /** One solid, moved by the rule. */
  const solid = (q) => {
    const p = before(q), e = 0.02;
    leg = p.part === P.legs || p.part === P.feet;
    if (p.part === P.feet && !stands) return { ...p, c: [c[0] + (p.c[0] - c[0]) * Math.max(1, w.L), p.c[1], p.c[2] * Math.max(1, w.W)], ...(p.e ? { e: [c[0] + (p.e[0] - c[0]) * Math.max(1, w.L), p.e[1], p.e[2] * Math.max(1, w.W)] } : {}), ...(p.a > SMALL && p.t !== CAP ? { a: p.a * Math.max(1, w.L), ...(p.d ? { d: p.d * Math.max(1, w.W) } : {}) } : {}) };
    if (p.rigid) { const m = sub(F(p.rigid), p.rigid); return { ...p, c: add(p.c, m), ...(p.e ? { e: add(p.e, m) } : {}) }; }
    if (p.t === LOFT) {
      const nodes = p.nodes.map(F), ups = [], top = [], bot = [], wide2 = [];
      p.nodes.forEach((n, i) => { const g = unit(sub(p.nodes[Math.min(p.nodes.length - 1, i + 1)], p.nodes[Math.max(0, i - 1)])), u = unit(add(p.ups[i], g, -dot(p.ups[i], g))), s = cross(g, u), A = sub(F(add(n, u, p.top[i])), nodes[i]), B = sub(nodes[i], F(add(n, u, -p.bot[i]))), C = sub(F(add(n, s, p.wide[i])), F(add(n, s, -p.wide[i]))); ups.push(unit(add(A, B))); top.push(len(A)); bot.push(len(B)); wide2.push(len(C) / 2); });
      const most = Math.max(...top, ...bot, ...wide2);
      return { ...p, c: nodes[0], nodes, ups, top, bot, wide: wide2, most, reach: Math.max(...nodes.map((n) => len(sub(n, nodes[0])))) + most };
    }
    const J = (v) => sub(F(add(p.c, v, e)), F(add(p.c, v, -e))).map((x) => x / (2 * e));
    if (p.t === CAP) {
      const g = unit(sub(p.e, p.c)), a = Math.abs(g[1]) < 0.9 ? unit(cross(g, [0, 1, 0])) : [1, 0, 0], b = cross(g, a), k2 = Math.max(p.a, p.b) > SMALL ? (len(J(a)) + len(J(b))) / 2 : 1;
      return { ...p, c: F(p.c), e: F(p.e), a: p.a * k2, b: p.b * k2 };
    }
    const R = p.R, x = J(R.slice(0, 3)), y = J(R.slice(3, 6)), z = J(R.slice(6)), X = unit(x), Y1 = unit(add(y, X, -dot(y, X))), Z = cross(X, Y1), sx = len(x), sy = Math.abs(dot(y, Y1)), sz = Math.abs(dot(z, Z)), turned = { c: F(p.c), R: [...X, ...Y1, ...Z] };
    if (p.t === SHEET) return { ...p, ...turned, a: p.a * sx, b: p.b * sx, wide: (p.wide ?? 1) * (sy / sx) };
    if (Math.max(p.a, p.b, p.d ?? 0) < SMALL) return { ...p, ...turned };
    if (p.t === TOR) { const s = (sx + sz) / 2; return { ...p, ...turned, a: p.a * s, b: p.b * (p.b > SMALL ? s : 1) }; }
    if (p.t === CYL || p.t === CONE) return { ...p, ...turned, a: p.a * ((sx + sz) / 2), b: p.b * sy };
    return { ...p, ...turned, a: p.a * sx, b: p.b * sy, ...(p.d !== undefined ? { d: p.d * sz } : {}) };
  };
  const end = (q) => F(root && w.tail !== 1 ? grown(q) : q), mid = body(c);
  /** The way back, for stripes, feathers and scales: they were drawn on the animal as it was. Kept on a coarse grid. */
  const G = 0.09, held = new Map(), corner = (i, j, k) => { const key = i + 512 + 1024 * (j + 512 + 1024 * (k + 512)); let v = held.get(key); if (!v) { const p = [i * G, j * G, k * G]; leg = true; let q = p; for (let t = 0; t < 9; t++) { const e = sub(F(q), p); q = add(q, e, -0.7); if (len(e) < 0.003) break; } held.set(key, (v = q)); } return v; };
  const back = (x, y, z) => { const a = x / G, b = y / G, c2 = z / G, i = Math.floor(a), j = Math.floor(b), k = Math.floor(c2), u = a - i, v = b - j, t = c2 - k; let X = 0, Y2 = 0, Z = 0; for (let n = 0; n < 8; n++) { const p = n & 1, q = (n >> 1) & 1, s = n >> 2, g = (p ? u : 1 - u) * (q ? v : 1 - v) * (s ? t : 1 - t), w2 = corner(i + p, j + q, k + s); X += g * w2[0]; Y2 += g * w2[1]; Z += g * w2[2]; } return [X, Y2, Z]; };
  return {
    solid, head: F(head), stands, back,
    /** Where hats for the back, wings and boots go on this animal. */
    frame: () => {
      leg = false; const O = [c[0], c[1], 0], legSet = solids.filter((p) => p.t === LOFT && p.part === P.legs).map((p) => { const g = solid(p), n = g.nodes.length - 1, low = g.nodes[0][1] < g.nodes[n][1] ? 0 : n, a = g.nodes[n - low], b = g.nodes[low], order = low ? [...g.nodes.keys()].reverse() : [...g.nodes.keys()], line = order.map((i) => ({ q: g.nodes[i], r: Math.max(g.top[i], g.bot[i], g.wide[i]) })).filter((o) => o.q[1] < a[1] * 0.42); return { line, a, b: [b[0], g.wide[low] * 0.55, b[2]], r: (g.top[low] + g.wide[low]) / 2, foot: [0, 0] }; }).filter((g) => g.b[1] < 0.12 && g.a[1] > 0.2 && g.line.length > 2);
      return { core: { c: mid, l: Math.abs(body(add(O, [l, 0, 0]))[0] - body(add(O, [-l, 0, 0]))[0]) / 2, h: Math.abs(body(add(O, [0, h, 0]))[1] - body(add(O, [0, -h, 0]))[1]) / 2, w: body(add(O, [0, 0, wide]))[2] }, legs: legSet, tail: root && len(sub(tip, root)) > 0.05 ? { r: 0.05, p: [end(root), end(add(root, sub(tip, root), 0.6)), end(tip)] } : null };
    },
  };
}
