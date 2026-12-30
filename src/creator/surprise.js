// New elephants by the dozen: from scratch, or as relatives of one you like.
import { pose, odd, derive, PARTS } from './skeleton.js';
import { fresh } from './fresh.js';
export { fresh };
import { put } from './posing.js';
import { POSES, CURVES, strike, bendTrunk, vary } from './poses.js';
import { STYLES, EARS } from './styles.js';
import { KINDS, more } from './extras.js';
import { STUFF } from './stuff.js';

/** Light backdrops first, then the strong ones. */
export const LIGHT = ['#c3dae4', '#d5dee3', '#e9dcc3', '#f0c9b0', '#bcd8c4', '#e6cfdc'];
export const PAPERS = [...LIGHT, '#1f4e6e', '#b8462c', '#d6a32b', '#124a4b', '#d9939a', '#4b2847', '#8db4bd', '#7a2422', '#c27c3a', '#27463f', '#cfc3ae', '#2d5f91'];
export const CLAYS = ['#efe6d8', '#d9c6a5', '#b9764a', '#6f4a2f', '#c8372d', '#e0457b', '#d2a24a', '#5b8f7a', '#2f5d8a', '#8a8f94', '#4a4744', '#17130f'];
const LUCKY = { clay: ['matt', 'glaze'], facet: ['matt'], deco: ['metal', 'matt'], stone: ['matt'], blocks: ['matt', 'glaze'], balloon: ['glaze'], bubbles: ['matt', 'glaze'], wire: ['metal'], slices: ['matt'], lattice: ['matt'], melted: ['metal', 'glaze'], line: ['metal', 'matt'], peel: ['matt', 'glaze'], cells: ['matt'], shatter: ['metal', 'matt'], terrace: ['matt'], spikes: ['matt', 'metal'], crystal: ['glaze'], pebbles: ['matt', 'glaze'], discs: ['metal', 'matt'], bones: ['matt'], roots: ['matt', 'metal'], temple: ['matt'], machine: ['metal'] };
const IDS = Object.keys(STYLES);

const R = Math.random, pick = (a) => a[Math.floor(R() * a.length)];
const wave = (s) => (R() + R() + R() - 1.5) * s; // small steps often, big ones seldom
const lim = (v, a, b) => Math.min(b, Math.max(a, v));
const bright = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return 0.3 * r + 0.6 * g + 0.1 * b; };

/** Good first poses for an empty page. */
const FIRST = ['walking', 'charging', 'trumpeting', 'proud', 'back', 'listening', 'waving', 'shower', 'sitting', 'begging', 'teddy', 'lying', 'rearing', 'marching', 'dancing', 'bowing', 'shaking', 'handstand'];
/** A new elephant, each time in another pose. */
export const another = (not) => strike(fresh(), pick(FIRST.filter((id) => id !== not)), R() < 0.4);


function colours(doc) {
  doc.paper = pick(R() < 0.75 ? LIGHT : PAPERS);
  const far = CLAYS.filter((c) => Math.abs(bright(c) - bright(doc.paper)) > 45);
  doc.colour = pick(far.length ? far : CLAYS);
  doc.finish = pick(LUCKY[doc.style] ?? ['matt']);
}

/** What makes two elephants look alike, as plain numbers. */
function traits(d) {
  const t = d.pose.trunk.p.at(-1), l = d.look;
  const o = { ...odd(), ...d.odd };
  return [IDS.indexOf(d.style) * 9, o.trunks, o.heads * 3, o.legs, o.ears, o.twist * 3, o.lean * 3, o.wave * 2, o.taper * 2, o.melt * 3, Object.keys(d.mix ?? {}).length, l.likeness * 2, l.exaggerate * 1.4, l.chance, t[0], t[1] * 1.5, d.pose.ears.s, d.pose.body.l * 1.5, d.pose.body.h * 2, d.pose.body.y, (d.pose.body.pitch ?? 0) * 4, (d.pose.body.roll ?? 0) * 3, d.pose.body.rest ? 2 : 0, ...Object.values(KINDS).map((k, i) => (Object.keys(k).indexOf(Object.values(d.more ?? more())[i].kind) > 0 ? 1.5 : 0)), (d.pose.head.turn ?? 0) * 1.5, ...(d.pose.id ? [Object.keys(POSES).indexOf(d.pose.id) * 1.3] : [0])];
}
const gap = (a, b) => { const x = traits(a), y = traits(b); return Math.hypot(...x.map((v, i) => v - y[i])); };

/** Other forms and extra parts, now and then. */
function dress(d, w, keep) {
  const p = d.pose, m = (d.more = more()), often = (c) => R() < c * (0.35 + w), some = (k) => (R() * 2 - 1) * k;
  if (!keep.body) Object.assign(p.body, { chest: often(0.4) ? some(0.9) : 0, belly: often(0.45) ? some(1) : 0 }), Object.assign(p.head, { long: often(0.35) ? 0.7 + 0.9 * R() : 1, wide: often(0.35) ? 0.75 + 0.8 * R() : 1 }), Object.assign(p.legs, { flare: often(0.4) ? some(0.9) : 0, stance: often(0.3) ? 0.7 + 0.8 * R() : 1 });
  if (!keep.ears) Object.assign(p.ears, { shape: often(0.7) ? pick(Object.keys(EARS)) : undefined, tall: often(0.35) ? 0.7 + R() : 1, wide: often(0.35) ? 0.7 + R() : 1, droop: often(0.4) ? some(0.9) : 0 });
  p.tusks.bow = often(0.5) ? some(1) : 0;
  p.tail.end = often(0.4) ? pick(['tuft', 'ball', 'heart', 'star', 'fish']) : undefined;
  if (!keep.trunk) p.trunk.end = often(0.4) ? pick(['finger', 'fingers', 'bell', 'plain']) : undefined;
  for (const [k, c] of [['eyes', 0.35], ['mouth', 0.3], ['feet', 0.35], ['hair', 0.22], ['wings', 0.16], ['back', 0.28], ['hat', 0.28], ['held', 0.26]]) if (often(c)) (m[k].kind = pick(Object.keys(KINDS[k]).slice(1))), (m[k].s = 0.75 + 0.7 * R());
  if (m.wings.kind !== 'none') (m.wings.up = R()), (m.wings.back = R() * 0.8);
  m.back.n = 4 + Math.floor(R() * 6);
}

/** Extra parts, bending and mixed styles. w runs from hardly any to all at once. */
function strange(d, w, keep) {
  const o = odd(), often = (p) => R() < p * w * 1.6;
  if (often(0.2)) o.trunks = 1 + Math.ceil(R() * (1 + 3.4 * w));
  if (often(0.14)) o.heads = R() < 0.6 ? 2 : 3;
  if (often(0.24)) o.legs = pick([1, 3, 3, 4, 5, 6]);
  if (often(0.16)) o.ears = pick([2, 2, 3, 4]);
  if (often(0.14)) o.tusks = pick([2, 3, 4]);
  if (often(0.2)) o.eyes = pick([0, 1, 1, 3, 5, 7, 9]);
  const some = (k) => (R() * 2 - 1) * (0.35 + 0.65 * w) * k;
  if (often(0.24)) o.twist = some(0.85);
  if (often(0.2)) o.lean = some(0.9);
  if (often(0.2)) o.wave = R() * w;
  if (often(0.22)) o.taper = some(1);
  if (often(0.2)) o.melt = 0.25 + 0.75 * R() * w;
  d.odd = o;
  if (keep.style) return;
  d.mix = {};
  if (often(0.42)) for (let n = 1 + Math.floor(R() * (1 + 3 * w)); n--; ) d.mix[pick(PARTS)] = pick(IDS.filter((i) => i !== 'facet'));
  if (!keep.body && often(0.3)) {
    // Something it should not have
    const kind = pick(['star', 'heart', 'moon', 'gear', 'spring', 'bowl', 'gem', 'ring', 'cone', 'ball', 'pyramid']), s = derive(d), { l, h, c } = s.core, k = 0.16 + 0.22 * R(), ring = R() < 0.4;
    d.shapes = [{ kind, op: R() < 0.8 || ring ? 'add' : 'cut', p: put(s, 0, ring ? [c[0], c[1], s.core.w * 1.02] : [c[0] + wave(l * 0.8), c[1] + h + k * 0.5, 0]), r: [0, 0, ring ? 0 : wave(0.8)], s: ['ring', 'spring', 'bowl'].includes(kind) ? [k * 1.3, k * 1.3, k * 1.3] : [k, k * (0.8 + R()), k * (['star', 'heart', 'moon', 'gear'].includes(kind) ? 0.35 : 1)], soft: R() * 0.5, both: false, rep: ring ? { how: 'ring', n: 3 + Math.floor(R() * 9) } : null }];
  }
}

function wild(from, keep, w) {
  const d = structuredClone(from), p = d.pose, n = pose();
  if (!keep.style) { d.style = pick(IDS); d.look.detail = R(); d.shapes = keep.body ? d.shapes : []; }
  d.look.seed = Math.floor(R() * 1e6);
  d.look.likeness = R() < 0.65 - 0.3 * w ? 0.75 + 0.25 * R() : R();
  d.look.exaggerate = R() < 0.6 - 0.4 * w ? 0.15 * R() : R() * (0.4 + 0.6 * w);
  d.look.chance = R() < 0.4 ? 0.15 * R() : R() * (0.3 + 0.7 * w);
  d.base = 'auto';
  if (!keep.body) {
    const s = 0.75 + R() * 0.75;
    Object.assign(p.body, { x: 0, y: 0.75 + R() * 0.65, l: 0.55 + R() * 0.45, h: 0.4 + R() * 0.34, w: 0.36 + R() * 0.26 });
    Object.assign(p.head, { x: -0.05 + R() * 0.3, y: 0.1 + R() * 0.5, s });
    p.legs.r = 0.11 + R() * 0.12;
  }
  const ears = { ...p.ears }, trunk = structuredClone(p.trunk);
  if (!keep.trunk) {
    const k = 0.8 + R() * 0.6, fat = 0.75 + R() * 0.6;
    p.trunk.p = n.trunk.p.map((q) => q.map((v) => v * k));
    p.trunk.r = n.trunk.r.map((r) => r * fat);
    p.tusks.on = R() < 0.7;
  }
  if (!keep.pose) {
    strike(d, pick(Object.keys(POSES)), R() < 0.5);
    vary(d, 0.35 + w);
    if (R() < 0.25) bendTrunk(p, pick(Object.keys(CURVES)));
  } else if (!keep.trunk) bendTrunk(p, pick(Object.keys(CURVES)));
  if (keep.trunk) p.trunk = trunk;
  if (keep.ears) p.ears = ears;
  else p.ears.s = 0.6 + R() * 0.9;
  dress(d, w, keep);
  if (!keep.colours) { const ids = Object.keys(STUFF), x = R(); d.stuff = { all: x < 0.42 ? pick(ids) : null, parts: {} }; if (x < 0.1 + 0.12 * w) for (const p of ['trunk', 'ears', 'legs', 'tusks', 'tail', 'head', 'body', 'eyes', 'hat', 'wings', 'back', 'held']) if (R() < 0.6) d.stuff.parts[p] = pick(ids); }
  strange(d, w, keep);
  if (!keep.colours) colours(d);
  return d;
}

function relative(from, keep, step, odds) {
  const d = structuredClone(from), p = d.pose, w = (v, a, b, s) => lim(v + wave(s * step), a, b);
  const l = d.look;
  l.likeness = w(l.likeness, 0, 1, 0.5); l.exaggerate = w(l.exaggerate, 0, 1, 0.5); l.chance = w(l.chance, 0, 1, 0.3);
  if (R() < 0.35) l.seed = Math.floor(R() * 1e6);
  if (!keep.style) { l.detail = w(l.detail ?? 0.5, 0, 1, 0.6); if (R() < 0.12 * step) d.style = pick(IDS); }
  if (!keep.style && R() < 0.3) { const m = (d.more = { ...more(), ...structuredClone(d.more) }), k = pick(Object.keys(KINDS)); m[k].kind = pick(Object.keys(KINDS[k])); }
  const o = (d.odd = { ...odd(), ...d.odd });
  for (const k of ['twist', 'lean', 'taper']) if (o[k] || R() < 0.12 * odds) o[k] = w(o[k], -1, 1, 0.5);
  for (const k of ['wave', 'melt']) if (o[k] || R() < 0.1 * odds) o[k] = w(o[k], 0, 1, 0.5);
  if (R() < 0.3 * odds) { const [k, a, b] = pick([['trunks', 1, 7], ['legs', 1, 7], ['ears', 0, 5], ['tusks', 0, 5], ['eyes', 0, 12], ['heads', 1, 3]]); o[k] = lim(o[k] + (R() < 0.5 ? -1 : 1), a, b); }
  if (!keep.style && R() < 0.35 * odds) { d.mix = { ...d.mix }; const part = pick(PARTS); if (d.mix[part] && R() < 0.4) delete d.mix[part]; else d.mix[part] = pick(IDS.filter((i) => i !== 'facet')); }
  if (!keep.body) {
    const b = p.body;
    b.l = w(b.l, 0.35, 1.5, 0.3); b.h = w(b.h, 0.28, 1, 0.25); b.w = w(b.w, 0.25, 1, 0.2); b.y = w(b.y, 0.5, 1.8, 0.35);
    p.head.x = w(p.head.x, -0.4, 0.8, 0.2); p.head.y = w(p.head.y, -0.4, 1, 0.3); p.head.s = w(p.head.s, 0.5, 1.9, 0.3);
    p.legs.r = w(p.legs.r, 0.08, 0.3, 0.06);
  }
  if (!keep.pose) { const was = structuredClone(p); if (R() < 0.15 * step) strike(d, pick(Object.keys(POSES)), R() < 0.5); else vary(d, 0.4 * step); if (keep.trunk) p.trunk = was.trunk; if (keep.ears) p.ears = was.ears; }
  if (!keep.trunk) { let run = [0, 0, 0]; p.trunk.p = p.trunk.p.map((q, i) => { if (!i) return q; run = run.map((v, a) => v + wave((a === 2 ? 0.1 : 0.2) * step)); return q.map((v, a) => v + run[a]); }); }
  if (!keep.ears) { p.ears.s = w(p.ears.s, 0.3, 2.4, 0.5); p.ears.spread = w(p.ears.spread, 0.2, 1.8, 0.5); }
  if (!keep.colours && R() < 0.3) colours(d);
  if (!keep.colours && R() < 0.25 * step) { const ids = Object.keys(STUFF); d.stuff = { all: d.stuff?.all ?? null, parts: { ...d.stuff?.parts } }; R() < 0.5 ? (d.stuff.all = pick(ids)) : (d.stuff.parts[pick(PARTS)] = pick(ids)); }
  return d;
}

/** Nine that differ from each other and from what was made before. */
export function nine(from, { keep = {}, relatives = false, before = [], odds = 0.5 } = {}) {
  const out = [];
  while (out.length < 9) {
    let best, far = -1;
    for (let i = 0; i < 6; i++) {
      const d = relatives ? relative(from, keep, 0.6 + 0.8 * (out.length / 8), odds) : wild(from, keep, odds);
      const near = Math.min(...[...out, ...before, ...(relatives ? [from] : [])].map((o) => gap(o, d)), 1e9);
      if (near > far) (best = d), (far = near);
      if (relatives) break;
    }
    best.name = '';
    out.push(best);
  }
  return out;
}
