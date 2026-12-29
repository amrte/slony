// New elephants by the dozen: from scratch, or as relatives of one you like.
import { pose, TRUNKS } from './skeleton.js';
import { STYLES } from './styles.js';

export const PAPERS = ['#1f4e6e', '#b8462c', '#d6a32b', '#124a4b', '#d9939a', '#4b2847', '#8db4bd', '#7a2422', '#c27c3a', '#27463f', '#cfc3ae', '#2d5f91'];
export const CLAYS = ['#efe6d8', '#d9c6a5', '#b9764a', '#6f4a2f', '#c8372d', '#e0457b', '#d2a24a', '#5b8f7a', '#2f5d8a', '#8a8f94', '#4a4744', '#17130f'];
const LUCKY = { clay: ['matt', 'glaze'], facet: ['matt'], deco: ['metal', 'matt'], stone: ['matt'], blocks: ['matt', 'glaze'], balloon: ['glaze'], bubbles: ['matt', 'glaze'], wire: ['metal'], slices: ['matt'], lattice: ['matt'], melted: ['metal', 'glaze'], line: ['metal', 'matt'] };

const R = Math.random, pick = (a) => a[Math.floor(R() * a.length)];
const wave = (s) => (R() + R() + R() - 1.5) * s; // small steps often, big ones seldom
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const bright = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return 0.3 * r + 0.6 * g + 0.1 * b; };

export function fresh() {
  return {
    v: 1, name: '', style: 'clay', pose: pose(), both: true, shapes: [], base: null,
    look: { likeness: 1, exaggerate: 0, chance: 0, seed: 1, detail: 0.5 },
    paper: '#1f4e6e', colour: '#d9c6a5', finish: 'matt',
  };
}

function colours(doc) {
  doc.paper = pick(PAPERS);
  const far = CLAYS.filter((c) => Math.abs(bright(c) - bright(doc.paper)) > 45);
  doc.colour = pick(far.length ? far : CLAYS);
  doc.finish = pick(LUCKY[doc.style]);
}

/** What makes two elephants look alike, as plain numbers. */
function traits(d) {
  const t = d.pose.trunk.p.at(-1), l = d.look;
  return [Object.keys(STYLES).indexOf(d.style) * 9, l.likeness * 2, l.exaggerate * 1.4, l.chance, t[0], t[1] * 1.5, d.pose.ears.s, d.pose.body.l * 1.5, d.pose.body.h * 2, d.pose.body.y];
}
const gap = (a, b) => { const x = traits(a), y = traits(b); return Math.hypot(...x.map((v, i) => v - y[i])); };

function wild(from, keep) {
  const d = structuredClone(from), p = d.pose, n = pose();
  if (!keep.style) { d.style = pick(Object.keys(STYLES)); d.look.detail = R(); d.shapes = keep.body ? d.shapes : []; }
  d.look.seed = Math.floor(R() * 1e6);
  d.look.likeness = R() < 0.45 ? 0.75 + 0.25 * R() : R();
  d.look.exaggerate = R() < 0.4 ? 0.15 * R() : R();
  d.look.chance = R() < 0.4 ? 0.15 * R() : R() * 0.8;
  d.base = 'auto';
  if (!keep.body) {
    const s = 0.75 + R() * 0.75;
    p.body = { x: 0, y: 0.75 + R() * 0.65, l: 0.55 + R() * 0.45, h: 0.4 + R() * 0.34, w: 0.36 + R() * 0.26 };
    p.head = { x: -0.05 + R() * 0.3, y: 0.1 + R() * 0.5, s };
    const spin = wave(0.25), wide = wave(0.1);
    p.legs = { r: 0.11 + R() * 0.12, feet: n.legs.feet.map((_, i) => [(i < 2 ? 1 : -1) * wave(0.16) + spin * (i % 2 ? 1 : -1) * 0.5, wide * (i % 2 ? -1 : 1)]) };
    p.tail.tip = [-0.12 - R() * 0.3, 0.35 - R() * 0.95, wave(0.25)];
  }
  if (!keep.trunk) {
    const base = pick(Object.values(TRUNKS)), k = 0.85 + R() * 0.5;
    p.trunk.p = base.map((q, i) => (i ? [q[0] * k + wave(0.12), q[1] * k + wave(0.12), wave(0.12) * (i / 5)] : q));
    const fat = 0.75 + R() * 0.6;
    p.trunk.r = n.trunk.r.map((r) => r * fat);
    p.tusks.on = R() < 0.7;
  }
  if (!keep.ears) p.ears = { s: 0.6 + R() * 0.9, spread: 0.4 + R() * 1.1, lift: wave(0.2) };
  if (!keep.colours) colours(d);
  return d;
}

function relative(from, keep, step) {
  const d = structuredClone(from), p = d.pose, w = (v, a, b, s) => lim(v + wave(s * step), a, b);
  const l = d.look;
  l.likeness = w(l.likeness, 0, 1, 0.5); l.exaggerate = w(l.exaggerate, 0, 1, 0.5); l.chance = w(l.chance, 0, 1, 0.3);
  if (R() < 0.35) l.seed = Math.floor(R() * 1e6);
  if (!keep.style) { l.detail = w(l.detail ?? 0.5, 0, 1, 0.6); if (R() < 0.12 * step) d.style = pick(Object.keys(STYLES)); }
  if (!keep.body) {
    const b = p.body;
    b.l = w(b.l, 0.35, 1.5, 0.3); b.h = w(b.h, 0.28, 1, 0.25); b.w = w(b.w, 0.25, 1, 0.2); b.y = w(b.y, 0.5, 1.8, 0.35);
    p.head.x = w(p.head.x, -0.4, 0.8, 0.2); p.head.y = w(p.head.y, -0.4, 1, 0.3); p.head.s = w(p.head.s, 0.5, 1.9, 0.3);
    p.legs.r = w(p.legs.r, 0.08, 0.3, 0.06);
  }
  if (!keep.trunk) { let run = [0, 0, 0]; p.trunk.p = p.trunk.p.map((q, i) => { if (!i) return q; run = run.map((v, a) => v + wave((a === 2 ? 0.1 : 0.2) * step)); return q.map((v, a) => v + run[a]); }); }
  if (!keep.ears) { p.ears.s = w(p.ears.s, 0.3, 2.4, 0.5); p.ears.spread = w(p.ears.spread, 0.2, 1.8, 0.5); }
  if (!keep.colours && R() < 0.3) colours(d);
  return d;
}

/** Nine that differ from each other and from what was made before. */
export function nine(from, { keep = {}, relatives = false, before = [] } = {}) {
  const out = [];
  while (out.length < 9) {
    let best, far = -1;
    for (let i = 0; i < 6; i++) {
      const d = relatives ? relative(from, keep, 0.6 + 0.8 * (out.length / 8)) : wild(from, keep);
      const near = Math.min(...[...out, ...before, ...(relatives ? [from] : [])].map((o) => gap(o, d)), 1e9);
      if (near > far) (best = d), (far = near);
      if (relatives) break;
    }
    best.name = '';
    out.push(best);
  }
  return out;
}
