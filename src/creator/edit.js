// What dragging does. Every handle turns a new place in space into numbers of the stored pose.
import { add, sub, len, clamp, reach, derive, PARTS } from './skeleton.js';
import { put } from './posing.js';

/** The handles of one part, at the places where the part is now. */
export const handles = (part, s) => straight(part, s).map((h) => ({ ...h, p: put(s, PARTS.indexOf(part), h.p) }));
function straight(part, s) {
  const { body, head, trunk } = s;
  if (part === 'trunk') return [...trunk.p.slice(1).map((p, i) => ({ part, id: i + 1, p, tip: i === trunk.p.length - 2 })), { part, id: 3, ring: true, p: add(trunk.p[3], [0, 0, trunk.r[3]]) }];
  if (part === 'ears') return s.head.ears.slice(0, 2).filter((e) => e.s > 0.12).map((e, i) => ({ part, id: i, p: add(e.base, e.dir, 0.6 * e.s) }));
  if (part === 'tusks') return s.head.tusks.slice(0, 2).map((t, i) => ({ part, id: i, p: t.p[2] }));
  if (part === 'tail') return s.tail ? [{ part, id: 0, p: s.tail.p[2] }] : [];
  // The foot slides over the floor; the dot above it lifts it.
  if (part === 'legs') return s.legs.slice(0, 4).flatMap((l, i) => [{ part, id: i, p: add(l.b, [0, l.r * 0.5, 0]), floor: l.foot.length < 3 }, { part, id: i, p: [l.a[0], l.a[1] * 0.45, l.a[2]], lift: true }]);
  if (part === 'head') return [{ part, id: 'move', p: add(head.c, [0, 0.37 * head.s, 0]) }];
  if (part === 'body')
    return [
      { part, id: 'rump', p: add(body.c, [-body.l, 0, 0]) },
      { part, id: 'back', p: add(body.c, [0, body.h, 0]) },
      { part, id: 'side', p: add(body.c, [0, 0, body.w]) },
      { part, id: 'side', p: add(body.c, [0, 0, -body.w]) },
      { part, id: 'belly', p: add(body.c, [0, -body.h, 0]) },
    ];
  return [];
}

/** The handle of a part that is nearest to where it was touched. */
export function nearest(part, s, q) {
  const list = handles(part, s).filter((h) => !h.ring);
  return list.reduce((a, b) => (len(sub(b.p, q)) < len(sub(a.p, q)) ? b : a), list[0]);
}

export function drag(start, handle, target) {
  const doc = structuredClone(start), p = doc.pose, s = derive(start), f = s.f, { legs: { feet } } = start.pose;
  if (handle.part === 'legs') {
    const i = handle.id, { a, foot } = s.legs[i], hip = s.joint.put(a), k = a[1] / 0.73, pair = Math.max(0.15, Math.abs(p.body.roll ?? 0) > 0.4 ? 1 : f.pair), free = foot.length > 2;
    const lim = (v) => clamp(v, -1.3, 1.3);
    // Where the foot is now, in the room
    const now = free ? add(hip, [foot[0] * k, foot[2] * k, foot[1] * k]) : [hip[0] + foot[0], 0, hip[2] + foot[1]];
    let to = add(now, handle.floor ? [target[0] - handle.p[0], 0, target[2] - handle.p[2]] : sub(target, handle.p));
    const step = () => { const up = handle.floor ? free : to[1] > 0.07; p.legs.feet[i] = up ? [lim((to[0] - hip[0]) / k), lim((to[2] - hip[2]) / k / pair), clamp((to[1] - hip[1]) / k, -1.5, 1.2)] : [lim(to[0] - hip[0]), lim((to[2] - hip[2]) / pair)]; };
    step();
    // The leg bends, so the dot does not go exactly where the foot goes: correct until it is under the hand.
    let best = 1e9, found = p.legs.feet[i];
    for (let n = 0, pull = 0.8; n < 12; n++) {
      const at = handles('legs', derive(doc)).find((h) => h.id === i && Boolean(h.lift) === Boolean(handle.lift)).p, off = sub(target, at), far = handle.floor ? Math.hypot(off[0], off[2]) : len(off);
      if (far < best) (best = far), (found = p.legs.feet[i]);
      else pull *= 0.6; // it went too far: smaller steps
      if (far < 0.01) break;
      to = add(to, handle.floor ? [off[0], 0, off[2]] : off, pull);
      if (!handle.floor) to[1] = Math.max(to[1], 0);
      step();
    }
    p.legs.feet[i] = found;
    // The other foot of the pair makes the same step, from where it stands.
    if (doc.both !== false && !handle.lift) { const o = feet[i ^ 1]; p.legs.feet[i ^ 1] = [lim(o[0] + p.legs.feet[i][0] - feet[i][0]), lim(o[1] - (p.legs.feet[i][1] - feet[i][1])), ...o.slice(2)]; }
    return doc;
  }
  // Everything else is worked out on the straight elephant.
  const inBody = ['body', 'tail', 'head'].includes(handle.part), back = inBody ? s.joint.take : s.head.joint.take;
  handle = { ...handle, p: back(handle.p) };
  target = back(target);
  const d = sub(target, handle.p);
  if (handle.part === 'trunk') {
    const i = handle.id, k = f.trunk * s.head.s;
    let now;
    if (handle.ring) {
      const r = clamp(len(sub(target, s.trunk.p[i])), 0.03, 0.5) / (f.trunkR * s.head.s);
      const by = r / p.trunk.r[i];
      p.trunk.r = p.trunk.r.map((v, j) => clamp(v * (1 + (by - 1) * Math.exp(-(((j - i) / 1.1) ** 2))), 0.03, 0.5));
      return doc;
    }
    if (handle.tip) now = reach(s.trunk.p, target);
    else now = s.trunk.p.map((q, j) => (j ? add(q, d, Math.exp(-(((j - i) / 1.25) ** 2)) * (j === s.trunk.p.length - 1 ? 0.4 : 1)) : q));
    p.trunk.p = now.map((q, j) => {
      if (!j) return p.trunk.p[0];
      const sway = j > 1 ? f.sway[(j - 2) % 4] * (j / 5) : 0;
      return add(p.trunk.p[0], sub([q[0], s.posed ? q[1] : Math.max(q[1], s.trunk.r[j] * 0.9), q[2] - sway], s.trunk.root), 1 / k);
    });
  }
  if (handle.part === 'ears') {
    const e = s.head.ears[handle.id], v = sub(target, e.base), z = handle.id ? -1 : 1;
    p.ears.s = clamp(len([v[0], 0, v[2]]) / 0.6 / Math.max(0.1, f.ears * s.head.s), 0.25, 3);
    p.ears.spread = clamp((Math.atan2(v[2] * z, -v[0]) - z * (p.ears.apart ?? 0)) / f.spread, 0.15, 1.9);
    p.ears.lift = clamp(start.pose.ears.lift + (d[1] / s.head.s) * 0.7, -0.4, 0.5);
  }
  if (handle.part === 'tusks') {
    const a = s.head.tusks[handle.id].p[0], z = handle.id ? -1 : 1, v = sub(target, a), k = s.head.s * f.tusks * (1 + 0.5 * doc.look.exaggerate);
    p.tusks.tip = [0.22 + v[0] / k, -0.2 + v[1] / k, 0.15 + (v[2] * z) / k];
  }
  if (handle.part === 'tail') p.tail.tip = sub(s.posed ? target : [target[0], Math.max(0.05, target[1]), target[2]], s.rump);
  if (handle.part === 'head') {
    p.head.x = clamp(p.head.x + d[0], -0.9, 1.2);
    p.head.y = clamp(p.head.y + d[1], -0.7, 1.4);
  }
  if (handle.part === 'body') {
    const b = p.body;
    if (handle.id === 'rump') { const l = clamp(b.l - d[0] / 2 / f.bodyL, 0.3, 1.9); b.x -= (l - b.l) * f.bodyL; b.l = l; }
    if (handle.id === 'back') b.h = clamp(b.h + (d[1] * 0.8) / f.bodyH, 0.2, 1.3);
    if (handle.id === 'side') b.w = clamp(b.w + (d[2] * Math.sign(handle.p[2])) / f.bodyW, 0.16, 1.3);
    if (handle.id === 'belly') b.y = clamp(b.y + d[1] / f.high, 0.35, 2.2);
  }
  return doc;
}
