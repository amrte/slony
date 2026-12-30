// An elephant with moving joints that is printed in one go: balls that sit caught in sockets, with a hair of air around them.
// Every movable part is a solid of its own, so the gap can be far thinner than the grid the shape is measured on.
import { noise } from './relief.js';
import { ALL } from './extras.js';
import { lin, tinted } from './tint.js';

const RAD = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), L = Object.fromEntries(ALL.map((n, i) => [n, i])), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** The larger of two, with the edge between them rounded. */
const edge = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
export const PAINTS = [{ body: '#e9dcc0', other: '#c8452f', ring: '#23211f', ball: '#d9a441' }, { body: '#8f979d', other: '#6d757c', ring: '#c58b45', ball: '#3b3f44' }, { body: '#1f5f63', other: '#e6c36a', ring: '#f3ead4', ball: '#b5543a' }, { body: '#f0a9b8', other: '#7fc4c1', ring: '#fff7ea', ball: '#f3cf5c' }].map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, lin(v)])));

/** Where a limb is at a length S along it. */
function along(l, S) { let i = 0; while (i < l.run.length - 2 && l.run[i + 1] < S) i++; const t = clamp((S - l.run[i]) / (l.run[i + 1] - l.run[i] || 1)), c = add(l.nodes[i], sub(l.nodes[i + 1], l.nodes[i]), t), a = l.nodes[Math.max(0, i - 1)], b = l.nodes[Math.min(l.nodes.length - 1, i + 2)]; return { c, a: unit(sub(b, a)), r: l.rad[i] + (l.rad[i + 1] - l.rad[i]) * t }; }

export function puppet(P, at, idea, ban = new Set()) {
  const { seed = 0, inks, set = {}, mm = 0 } = idea;
  const C = tinted(PAINTS[seed % 4], inks), paint = set.paint ?? (seed % 4 === 2 ? 'harlequin' : 'turns'), tin = seed % 4 === 1, scale = (mm || 100) / P.hi[1], gap = (set.gap ?? 0.35) / scale, wall = 1.3 / scale, least = 2 / scale, list = at.list, joints = [], swing = set.swing ?? 16, hold = 0.52 + 0.2 * (set.hold ?? 0.4);
  const ofHead = (l) => l.part === L.head || l.part === L.ears || l.part === L.tusks || l.part === L.trunk;
  const ofEar = (l) => l.part === L.ears || l.part === L.tusks || l.part === L.trunk;
  // The same places are asked about again and again: remember the last answers
  let ex = 1e9, ey = 0, ez = 0, ev = 0, hx = 1e9, hy = 0, hz = 0, hv = 0; const ear = (x, y, z) => { if (x !== ex || y !== ey || z !== ez) { ex = x; ey = y; ez = z; ev = at.between(x, y, z, ofEar, 1.5); } return ev; }, headward = (x, y, z) => { if (x !== hx || y !== hy || z !== hz) { hx = x; hy = y; hz = z; hv = at.between(x, y, z, ofHead); } return hv; };
  /** A joint at c. a points away from the body. Its ball is as thick as the limb allows. */
  const joint = (o) => {
    if (ban.has(o.key)) return null;
    const deg = o.deg ?? swing, m = (o.down ?? o.a[1] < -0.15) ? o.a : o.a.map((v) => -v); let R = -P.value(...o.c); for (const t of [0.35, 0.65]) R = Math.min(R, -P.value(...add(o.c, m, R * t)) + 0.004);
    const Rs = Math.min(R - gap - wall, o.most ?? 9); if (Rs < Math.max(least, 0.4 * R)) return null; // The mouth of the socket is always narrower than the ball, by half a millimetre or more
    const shut = Math.min(0.9, (Rs - 0.27 / scale) / (Rs + gap)), open = Math.min(Math.acos(hold), Math.asin(shut)), neck = Rs * Math.sin(open - gap / Rs - deg * RAD), h = (Rs + gap) * Math.cos(open), mouth = (Rs + gap) * Math.sin(open); if (!(neck > 0.9 / scale)) return null;
    // How far the skin is from the middle, all around: both faces are spheres just outside it
    const u = unit(Math.abs(m[1]) > 0.7 ? [m[1], -m[0], 0] : [m[2], 0, -m[0]]), v = [m[1] * u[2] - m[2] * u[1], m[2] * u[0] - m[0] * u[2], m[0] * u[1] - m[1] * u[0]]; let most = R; for (let i = 0; i < 16; i++) { const w = u.map((x, k) => x * Math.cos(i * 0.3927) + v[k] * Math.sin(i * 0.3927)); let r = R; while (r < R * 2.4 && P.value(...add(o.c, w, r)) < 0 && (o.kind === 'neck' ? ear(...add(o.c, w, r)) < 0 : at(...add(o.c, w, r)).limb === o.limb)) r += 0.008; most = Math.max(most, r); }
    const j = { ...o, m, male: m === o.a, R: most, Rf: most * 1.07 + 0.01, Rs, h, neck, mouth, tan: Math.tan(deg * RAD), deg, id: joints.length + 1 }; // Pressed against something else, a joint could not turn: false means try a little further on
    if (o.limb) for (let i = 0; i < 90; i++) { const y = 1 - (i + 0.5) / 45, k = Math.sqrt(Math.max(0, 1 - y * y)), e = i * 2.39996, w = [k * Math.cos(e), y, k * Math.sin(e)]; if (dot(w, o.a) < -0.1) continue; const p = add(o.c, w, j.Rf * 0.99); if (P.value(...p) < 0.004 && at(...p).limb !== o.limb) return false; }
    joints.push(j); return j;
  };
  const tusks = list.filter((l) => l.tusk), apart = (p, { c, e }) => { const ax = e[0] - c[0], ay = e[1] - c[1], az = e[2] - c[2], x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], t = clamp((x * ax + y * ay + z * az) / (ax * ax + ay * ay + az * az || 1e-9)); return Math.hypot(x - ax * t, y - ay * t, z - az * t); };
  const trunk = list.filter((l) => l.part === L.trunk && l.nodes).sort((a, b) => b.long - a.long)[0], head = list.find((l) => l.part === L.head && l.nodes), spine = list.filter((l) => l.part === L.body && l.nodes).sort((a, b) => b.long - a.long)[0], legs = list.filter((l) => l.part === L.legs && l.nodes && l.long > 0.25);
  // The neck: at its thinnest place between the shoulders and the middle of the head
  let above = 0; if (head && spine && (set.head ?? 'yes') === 'yes') {
    const H = head.nodes[head.nodes.length >> 1], B = [spine.nodes[0], spine.nodes.at(-1)].sort((p, q) => Math.hypot(...sub(p, H)) - Math.hypot(...sub(q, H)))[0], big = -P.value(...H), way = unit(sub(H, spine.nodes[spine.nodes.length >> 1]));
    // The crease between head and body is where the joint opens; the ball lies just behind it
    const front = (t) => add(H, way, -big * t), a = way, down = a[1] < -0.15; let b = null; for (let t = 0.3; t < 2.2 && !b; t += 0.02) { const c = front(t); if (at.between(...c, ofHead) < 0) b = c; }
    if (b) for (const R of [0.24, 0.2, 0.16, 0.12, 0.09]) { const c = add(b, a, (down ? -1 : 1) * hold * (R - gap - wall)); if (-P.value(...c) < R || -P.value(...b) < R * 0.9) continue; above = joint({ c, a, kind: 'neck', key: 'neck', from: 0, deg: Math.min(8, swing * 0.5), most: R - gap - wall })?.id ?? 0; if (above) break; }
  }
  if (trunk) {
    // Its thick end is the root; the first joint sits where the tusks no longer lie against it
    const root = trunk.rad[0] >= trunk.rad.at(-1), asked = Math.round(set.trunk ?? 4), n = asked > 3 ? 14 : asked, spot = (d) => { const q = along(trunk, root ? d : trunk.long - d); return root ? q : { ...q, a: q.a.map((v) => -v) }; }, free = (d) => [0, 0.5, 1].every((k) => { const { c, r } = spot(d + k * spot(d).r); return tusks.every(({ tusk }) => apart(c, tusk) > r * 1.2 + tusk.a + 0.015); });
    let first = trunk.long * 0.2; for (let d = first; d < trunk.long * 0.62; d += 0.02) if (free(d)) { first = d; break; } const last = trunk.long * 0.94; let from = above, next = first, before = null; const pace = asked > 3 ? 0 : (last - first) / Math.max(1, n);
    for (let i = 0; i < n && next < last; i++) { const q = spot(next), down = before ? q.a[1] < (before.j.male ? 0.5 : -0.5) : q.a[1] < -0.15;
      // Where the balls change direction two domes face each other and need more room
      if (before?.j.male && !down && next - before.at < before.j.Rf + q.r * 1.25 + wall) { next += 0.02; i--; continue; }
      const j = joint({ down, c: q.c, a: q.a, kind: 'trunk', key: `trunk${i}`, limb: trunk, S: root ? next : trunk.long - next, up: root ? 1 : -1, from, most: before ? (next - before.at - before.j.Rf - wall) / 1.16 - gap : 9 }); if (j === false) { next += 0.03; i--; continue; } if (!j) break; before = { j, at: next }; from = j.id; next += Math.max(pace, j.Rf + wall + 1.16 * (Math.max(1.1 * least, 0.5 * spot(Math.min(last, next + j.Rf)).r) + gap)); }
  }
  const mode = set.legs ?? 'hip'; if (mode !== 'none') for (const l of legs) {
    const root = l.nodes[0][1] > l.nodes.at(-1)[1], where = (s) => along(l, root ? s : l.long - s), flip = (q) => (root ? q : { ...q, a: q.a.map((v) => -v) });
    // The first place where the leg is alone, with air all around it
    const alone = (s) => { const { c, a, r } = where(s), u = unit(Math.abs(a[1]) > 0.7 ? [a[1], -a[0], 0] : [a[2], 0, -a[0]]), v = [a[1] * u[2] - a[2] * u[1], a[2] * u[0] - a[0] * u[2], a[0] * u[1] - a[1] * u[0]]; for (let i = 0; i < 12; i++) { const p = add(add(c, u, r * 1.45 * Math.cos(i * 0.5236)), v, r * 1.45 * Math.sin(i * 0.5236)); if (P.value(...p) < 0.004) return false; } return true; };
    let s = 0; for (; s < l.long * 0.8 && !(alone(s) && alone(s + where(s).r * 0.3) && [0.7, 1.1].every((k) => { const { c } = where(s - where(s).r * k); return at.between(...c, ofEar) < -0.012 && [-1, 1].every((g) => at.between(c[0], c[1], c[2] + g * where(s).r * 1.1, ofEar) < 0.0); })); s += 0.02); if (s >= l.long * 0.8) continue;
    let j = false; for (; j === false && s < l.long * 0.8; s += 0.03) { const hip = flip(where(s)); if (l.long - s < hip.r * 1.6) break; j = joint({ c: hip.c, a: hip.a, kind: 'hip', key: `hip${l.id}`, limb: l, S: root ? s : l.long - s, up: root ? 1 : -1, from: 0 }); } if (!j) continue; s -= 0.03;
    if (mode === 'knee') { const k = s + (l.long - s) * 0.52; const room = (k - s - j.Rf - wall) / 1.16 - gap; if (room > Math.max(least, 0.4 * where(k).r)) { const q = flip(where(k)); joint({ most: room, c: q.c, a: q.a, kind: 'knee', key: `knee${l.id}`, limb: l, S: root ? k : l.long - k, up: root ? 1 : -1, from: j.id }); } }
  }
  /** On which side of a joint is a point: 1 outside, -1 inside, 0 near enough that the joint itself decides. */
  const side = (j, q, x, y, z) => { const p = q.limb.part; if (j.kind === 'neck') return 0; const near = Math.hypot(x - j.c[0], y - j.c[1], z - j.c[2]) < 1.9 * j.R + 0.02; if (q.limb === j.limb) { const s = (q.S - j.S) * j.up; return near && Math.abs(s) < 2.2 * j.R ? 0 : s > 0 ? 1 : -1; } if (Math.hypot(x - j.c[0], y - j.c[1], z - j.c[2]) < j.Rf && (p === L.body || p === L.head)) return 0; return -1; };
  /** On which side along the limb: in a curl the straight distance would lie. */
  const length = (j, x, y, z, t) => { ask(x, y, z); const q = limb(x, y, z); return q.limb === j.limb ? (q.S - j.S) * j.up * (j.male ? 1 : -1) : t; };
  /** What a joint leaves of one of its two sides. */
  const cut = (j, outer, d, x, y, z) => {
    const w = [x - j.c[0], y - j.c[1], z - j.c[2]], t = dot(w, j.m), r = Math.hypot(...w), rho = Math.sqrt(Math.max(0, r * r - t * t)), neck = j.kind === 'neck', e = neck ? ear(x, y, z) : -9;
    // Above 0: beyond the sphere, on the side of the part that carries the ball
    const beyond = Math.min(r - j.Rf, neck && r > j.Rf - 0.02 ? Math.max(t, -headward(x, y, z)) : neck ? 9 : length(j, x, y, z, t)), female = neck && !j.male ? Math.min(beyond, -e) : beyond;
    if (outer === j.male) { const far2 = neck && r > j.Rf - 0.02 ? Math.min(r - j.Rf, Math.max(t, -headward(x, y, z)) - clamp(r * j.tan, 0, 0.055)) : beyond, face = gap - (neck && !j.male ? Math.min(far2, -e - 0.012) : far2); return Math.min(edge(d, face, 0.014), r - j.Rs, Math.max(rho - j.neck, -t, r - j.Rf - 0.03, d)); }
    // The socket, with a pointed roof so that nothing hangs in the air, and a mouth as wide as the stem swings
    const hole = Math.min(r - j.Rs - gap, w[1] > 0 ? Math.max((Math.hypot(w[0], w[2]) + w[1]) * Math.SQRT1_2 - j.Rs - gap, w[1] - 1.14 * j.Rs - gap) : 9), mouth = t > 0 ? (Math.acos(clamp(t / (r || 1), -1, 1)) - Math.asin(clamp(j.neck / Math.max(r, j.neck), 0, 1)) - j.deg * RAD) * r - gap : 9; return Math.max(edge(d, female, 0.014), -hole, -mouth);
  };
  // All parts ask about the same places: remember the last answer
  let lx = 1e9, ly = 0, lz = 0, ld = 0, le = 0, lq = null; const ask = (x, y, z) => { if (x !== lx || y !== ly || z !== lz) { lx = x; ly = y; lz = z; ld = P.value(x, y, z); le = P.bead(x, y, z); lq = null; } return ld; }, limb = (x, y, z) => (lq ??= { ...at(x, y, z) });
  const kids = (id) => joints.filter((j) => j.from === id), under = new Set(), mark = (id) => { under.add(id); kids(id).forEach((j) => mark(j.id)); }; if (above) mark(above);
  const solid = (id) => { const own = joints[id - 1], down = kids(id); return (x, y, z) => {
    const d = ask(x, y, z), here = Math.min(d, le); if (here > 0.06) return here; const mine = limb(x, y, z); let v = here;
    // The legs stay clear of the ears of a head that turns
    if (own && above && !under.has(id)) { const s = Math.min(-ear(x, y, z), -headward(x, y, z)); if (s < 0.2) v = Math.max(v, gap + 0.012 - s); }
    // Beside a trunk or a leg most places are far from its joints
    if (own) { const s = side(own, mine, x, y, z); if (s < 0) return 0.06; if (!s) v = cut(own, true, v, x, y, z); }
    for (const j of down) { const s = side(j, mine, x, y, z); if (s > 0) return 0.06; if (!s) { const c = cut(j, false, v, x, y, z); v = c; } }
    // Where a trunk or a leg rests against something else there is air between them
    if (own?.limb && mine.limb === own.limb && mine.other && mine.seam < 0.1 && Math.hypot(x - own.c[0], y - own.c[1], z - own.c[2]) > own.Rf) v = Math.max(v, gap * 1.2 - mine.seam / 2);
    // Room beside the tusks
    if (own?.kind === 'trunk') { if (mine.limb.tusk) return 0.06; for (const { tusk } of tusks) v = Math.max(v, tusk.a + 0.01 + gap + own.R * own.tan * 1.7 - apart([x, y, z], tusk)); }
    return v; }; };
  const bodies = [0, ...joints.map((j) => j.id)].map((id) => ({ id, value: solid(id), joint: joints[id - 1] ?? null }));
  const beyond = (j, x, y, z) => { const w = [x - j.c[0], y - j.c[1], z - j.c[2]], r = Math.hypot(...w), b = Math.min(r - j.Rf, j.kind === 'neck' ? (r > j.Rf - 0.02 ? Math.max(dot(w, j.m), -headward(x, y, z)) : 9) : length(j, x, y, z, dot(w, j.m))); return j.kind === 'neck' && !j.male ? Math.min(b, -ear(x, y, z)) : b; };
  const which = (x, y, z) => { const q = { ...at(x, y, z) }; let now = 0; for (let i = 0; i < 20; i++) { const j = kids(now).find((k) => { const s = side(k, q, x, y, z); return s > 0 || (s === 0 && beyond(k, x, y, z) > gap / 2 === k.male); }); if (!j) break; now = j.id; } return now; };
  return {
    pad: 0.01, bodies, again: (ids) => puppet(P, at, idea, new Set([...ban, ...ids.map((id) => joints[id - 1]?.key).filter(Boolean)])), puppet: joints.map(({ id, from, c, a, deg, kind, m, Rs, Rf, h, neck, mouth, male }) => ({ id, from, c, a, deg, kind, m, Rs, Rf, h, neck, mouth, male, gap })),
    value: (x, y, z) => { if (ask(x, y, z) > 0.06) return Math.min(ld, le); let v = 9; for (const b of bodies) v = Math.min(v, b.value(x, y, z)); return v; },
    tint: (x, y, z) => {
      if (P.bead(x, y, z) < 0.004) return [0.012, 0.012, 0.014, 1.5]; const d = P.value(x, y, z), metal = tin ? 0.85 : 1.34, q = at(x, y, z), part = q.limb.part;
      if (d < -0.012 && joints.some((j) => Math.hypot(x - j.c[0], y - j.c[1], z - j.c[2]) < j.Rf * 1.06) && !tusks.some(({ tusk }) => apart([x, y, z], tusk) < tusk.a + 0.07)) return [...C.ball, 0.92]; let near = 9; for (const j of joints) { if (Math.hypot(x - j.c[0], y - j.c[1], z - j.c[2]) > j.R * 2.2) continue; if (side(j, q, x, y, z)) continue; if (j.kind !== 'neck' || ear(x, y, z) < -0.06) near = Math.min(near, Math.abs(beyond(j, x, y, z) - gap / 2)); }
      if (part === L.tusks) return [0.86, 0.8, 0.66, 1.4]; if (near < 0.019) return [...C.ring, metal];
      const n = which(x, y, z), j = joints[n - 1]; let other = false; if (paint === 'turns' && j) { let k = 0; for (let o = j; o; o = joints[o.from - 1]) if (o.kind === j.kind) k++; other = j.kind !== 'neck' && k % 2 === 1; }
      if (paint === 'harlequin' && !q.limb.tusk) { const s = q.limb.sheet ? [q.U * 7, q.V * 7] : [q.T * 8, q.V * 6.4], k = Math.floor(s[0] + s[1]) + Math.floor(s[0] - s[1]); other = ((k % 2) + 2) % 2 === 1; const f = (v) => Math.abs(v - Math.round(v)); if (Math.min(f(s[0] + s[1]), f(s[0] - s[1])) < 0.045) return [...C.ring, metal]; }
      const e = 0.5 + 0.5 * noise(x * 4, y * 4, z * 4); return [...mix(other ? C.other : C.body, [0, 0, 0], 0.1 * e), metal];
    },
  };
}
