// What dragging does. Every handle turns a new place in space into numbers of the stored pose.
import { add, sub, len, clamp, reach, derive } from './skeleton.js';

/** The handles of one part, at the places where the part is now. */
export function handles(part, s) {
  const { body, head, trunk } = s;
  if (part === 'trunk') return trunk.p.slice(1).map((p, i) => ({ part, id: i + 1, p, tip: i === trunk.p.length - 2 }));
  if (part === 'ears') return s.head.ears.slice(0, 2).filter((e) => e.s > 0.12).map((e, i) => ({ part, id: i, p: add(e.base, e.dir, 0.6 * e.s) }));
  if (part === 'tusks') return s.head.tusks.slice(0, 2).map((t, i) => ({ part, id: i, p: t.p[2] }));
  if (part === 'tail') return s.tail ? [{ part, id: 0, p: s.tail.p[2] }] : [];
  if (part === 'legs') return s.legs.slice(0, 4).map((l, i) => ({ part, id: i, p: add(l.b, [0, l.r * 0.5, 0]), floor: true }));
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
  const list = handles(part, s);
  return list.reduce((a, b) => (len(sub(b.p, q)) < len(sub(a.p, q)) ? b : a), list[0]);
}

export function drag(start, handle, target) {
  const doc = structuredClone(start), p = doc.pose, s = derive(start), f = s.f;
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
      return add(p.trunk.p[0], sub([q[0], Math.max(q[1], s.trunk.r[j] * 0.9), q[2] - sway], s.trunk.root), 1 / k);
    });
  }
  if (handle.part === 'ears') {
    const e = s.head.ears[handle.id], v = sub(target, e.base), z = handle.id ? -1 : 1;
    p.ears.s = clamp(len([v[0], 0, v[2]]) / 0.6 / Math.max(0.1, f.ears * s.head.s), 0.25, 3);
    p.ears.spread = clamp(Math.atan2(v[2] * z, -v[0]) / f.spread, 0.15, 1.9);
    p.ears.lift = clamp(start.pose.ears.lift + (d[1] / s.head.s) * 0.7, -0.4, 0.5);
  }
  if (handle.part === 'tusks') {
    const a = s.head.tusks[handle.id].p[0], z = handle.id ? -1 : 1, v = sub(target, a), k = s.head.s * f.tusks * (1 + 0.5 * doc.look.exaggerate);
    p.tusks.tip = [0.22 + v[0] / k, -0.2 + v[1] / k, 0.15 + (v[2] * z) / k];
  }
  if (handle.part === 'tail') p.tail.tip = sub([target[0], Math.max(0.05, target[1]), target[2]], s.rump);
  if (handle.part === 'legs') {
    const i = handle.id, foot = start.pose.legs.feet[i], next = [clamp(foot[0] + d[0], -0.9, 0.9), clamp(foot[1] + d[2] / Math.max(0.15, f.pair), -0.7, 0.7)];
    p.legs.feet[i] = next;
    if (doc.both !== false) p.legs.feet[i ^ 1] = [next[0], -next[1]];
  }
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
