// One elephant at several moments. A film is a row of poses; between them every joint is worked out.
import { derive, clamp } from './skeleton.js';
import { strike, bendTrunk } from './poses.js';

/** Poses to pass through, and how far the elephant travels meanwhile. */
export const FILMS = {
  walk: { name: 'Walking by', way: 1.0 },
  rear: { name: 'Rearing up', poses: ['walking', 'charging', 'rearing', 'reaching'], way: 1.5 },
  fall: { name: 'Rears and falls over', poses: ['walking', 'rearing', 'reaching', 'lounging', 'rolling'], way: 3.1 },
  sit: { name: 'Sitting down', poses: ['standing', 'sitting', 'teddy'], way: 0.9 },
  tumble: { name: 'Somersault', poses: ['bowing', 'handstand', 'rolling', 'sitting', 'standing'], way: 3.4 },
  nod: { name: 'Shaking its head', way: 0 },
  sweep: { name: 'One sweep of the trunk', way: 0 },
  spin: { name: 'Turning round', way: 0 },
};

const mix = (a, b, t) => a + (b - a) * t, soft = (t) => t * t * (3 - 2 * t);
/** Free feet hang from the hip, standing ones are on the floor: before mixing, both are seen from the hip. */
function hung(d) {
  const s = derive(d), k = s.corners[0].a[1] / 0.73;
  return d.pose.legs.feet.map((f, i) => { if (f.length > 2) return [...f, 0]; const hip = s.joint.put(s.corners[Math.min(i, s.corners.length - 1)].a); return [f[0] / k, f[1] / k, -hip[1] / k, 1]; });
}
function between(A, B, t) {
  const d = structuredClone(A), a = A.pose, b = B.pose, p = d.pose, m = (x = 0, y = 0) => mix(x, y, t);
  for (const k of ['pitch', 'roll', 'up', 'arch', 'curl']) p.body[k] = m(a.body[k], b.body[k]);
  for (const k of ['nod', 'turn', 'tilt']) p.head[k] = m(a.head[k], b.head[k]);
  p.trunk.p = a.trunk.p.map((q, i) => q.map((v, n) => mix(v, b.trunk.p[i][n], t)));
  p.tail.tip = a.tail.tip.map((v, n) => mix(v, b.tail.tip[n], t));
  p.ears.spread = m(a.ears.spread, b.ears.spread); p.ears.lift = m(a.ears.lift, b.ears.lift);
  // A body that lies down sinks slowly: the height is mixed, not switched.
  const high = (x) => { const s = derive(x); return s.joint.C[1]; }, straight = derive({ ...d, pose: { ...p, body: { ...p.body, rest: false, up: 0 } } }), k = straight.corners[0].a[1] / 0.73;
  p.body.rest = false;
  p.body.up = (mix(high(A), high(B), t) - straight.core.c[1]) / k;
  const fa = hung(A), fb = hung(B);
  p.legs.feet = fa.map((f, i) => { const g = fb[i]; if (f[3] && g[3]) return [mix(a.legs.feet[i][0], b.legs.feet[i][0], t), mix(a.legs.feet[i][1], b.legs.feet[i][1], t)]; return [0, 1, 2].map((n) => mix(f[n], g[n], t)); });
  return d;
}

/** One picture of an endless walk; u runs from 0 to 1 and then starts again. */
export function stride(doc, u, swing = 0.5) {
  const d = strike(structuredClone(doc), 'walking') ?? doc, p = d.pose, at = (ph) => { const v = (((u + ph) % 1) + 1) % 1; return v < 0.72 ? [mix(0.34, -0.34, v / 0.72), 0] : [mix(-0.34, 0.34, soft((v - 0.72) / 0.28)), 0, -0.73 + 0.2 * Math.sin(((v - 0.72) / 0.28) * Math.PI)]; }, g = Math.sin(u * Math.PI * 2), h = Math.cos(u * Math.PI * 2);
  p.legs.feet = [at(0.25), at(0.75), at(0), at(0.5)];
  // The trunk swings from the floor up to the sky once in every round
  const e = structuredClone(d); bendTrunk(p, 'down'); bendTrunk(e.pose, 'up'); const lift = Math.min(1, 2 * swing) * soft(0.5 - 0.5 * h) + Math.max(0, swing - 0.5) * 0.6;
  p.trunk.p = p.trunk.p.map((q, j) => q.map((v, a) => mix(v, e.pose.trunk.p[j][a], lift))); p.head.nod = (p.head.nod ?? 0) + 0.22 * lift - 0.05;
  p.body.curl = 0; p.tail.tip = [-0.24, -0.45, -g * 0.16]; p.ears.spread = 0.75 + 0.45 * lift; p.ears.fat = Math.max(2.4, p.ears.fat ?? 1);
  return d;
}
export function frames(doc) {
  // Only the elephant itself moves; what it wears and its style stay the same.
  const { film = 'walk', n = 5, way = 1 } = doc.idea, F = FILMS[film] ?? FILMS.walk, out = [], put = (d, x, turn = 0, y = 0, z = 0) => out.push({ doc: d, at: [x, y, z], turn });
  const from = structuredClone(doc);
  if (F.poses) {
    const keys = F.poses.map((id) => strike(structuredClone(doc), id));
    for (let i = 0; i < n; i++) { const u = n > 1 ? (i / (n - 1)) * (keys.length - 1) : 0, k = Math.min(keys.length - 2, Math.floor(u)); put(u - k < 0.001 ? keys[k] : u - k > 0.999 ? keys[k + 1] : between(keys[k], keys[k + 1], u - k), F.way * way * (n > 1 ? i / (n - 1) : 0)); }
    return out;
  }
  for (let i = 0; i < n; i++) {
    const d = structuredClone(from), p = d.pose, t = n > 1 ? i / (n - 1) : 0;
    if (film === 'walk') {
      // A slow elephant: the feet of one side follow each other, one at a time in the air
      strike(d, 'walking');
      const at = (ph) => { const u = ((t * 1.6 + ph) % 1 + 1) % 1; return u < 0.72 ? [mix(0.34, -0.34, u / 0.72), 0] : [mix(-0.34, 0.34, soft((u - 0.72) / 0.28)), 0, -0.73 + 0.2 * Math.sin(((u - 0.72) / 0.28) * Math.PI)]; };
      p.legs.feet = [at(0.25), at(0.75), at(0), at(0.5)];
      const g = Math.sin(t * Math.PI * 3.2);
      p.trunk.p = p.trunk.p.map((q, j) => [q[0], q[1], g * 0.13 * j]);
      p.body.curl = 0; p.head.turn = g * 0.08; p.head.nod = 0.07 * Math.cos(t * Math.PI * 6.4); p.tail.tip = [-0.24, -0.45, -g * 0.16];
      put(d, F.way * way * 2.6 * t);
    }
    if (film === 'nod') { p.head.turn = mix(-1.15, 1.15, t); p.head.tilt = 0.25 * Math.sin(t * Math.PI * 2); p.ears.spread = 1.1 + 0.6 * Math.abs(t - 0.5); put(d, 0); }
    if (film === 'sweep') {
      // From the floor over the head to the back
      const c = ['ground', 'down', 'sniff', 'forward', 'up', 'high', 'back'], u = t * (c.length - 1), k = Math.min(c.length - 2, Math.floor(u)), e = structuredClone(d);
      bendTrunk(p, c[k]); bendTrunk(e.pose, c[k + 1]);
      p.trunk.p = p.trunk.p.map((q, j) => q.map((v, a) => mix(v, e.pose.trunk.p[j][a], u - k)));
      p.head.nod = (p.head.nod ?? 0) + mix(-0.12, 0.4, t);
      put(d, 0);
    }
    if (film === 'spin') put(d, 0, (i / n) * Math.PI * 2 * clamp(way, 0.1, 1));
  }
  return out;
}
