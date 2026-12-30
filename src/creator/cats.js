// Cats. A coat is made as nature makes it: first the kind of tabby, then ginger patches, then the white, which spreads from the paws,
// the belly and the nose upwards. On top of that come the eyes, the nose and the whiskers.
import { noise, rough, cells, near as nearest } from './relief.js';
import { ALL } from './extras.js';
import { tinted, lin } from './tint.js';
import { furry } from './fur.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, L = Object.fromEntries(ALL.map((n, i) => [n, i])), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), fr = (v) => v - Math.floor(v), { sin, cos, hypot, abs } = Math;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); };
const cat = (name, inks, set) => ({ name, ...Object.fromEntries(Object.entries(inks).map(([k, v]) => [k, lin(v)])), set: { long: 0.24, tuft: 0.2, curl: 0, stand: 0.25, mess: 0.2, mane: 0.15, bushy: 0.3, shine: 'silky', tabby: 'mackerel', strong: 0.75, scale: 0.5, ginger: 0, white: 0, socks: 0, bib: 0, blaze: 0, tip2: 0, pupil: 0.3, eyes: 0.5, whiskers: 0.5, rest: 1, lids: 0, mood: 0, brows: 0, hind: 0, throat: 0, ...set } });
const ink = (base, dark, tip, eye = '#c9a227', nose = '#c98a80', o = {}) => ({ base, dark, ginger: '#cf7a35', white: '#f6f2ea', tip, eye, eye2: eye, nose, ...o });
/** Cats to begin with. `set` holds the usual value of every slider. */
export const CATS = [
  cat('Grey tabby', ink('#9a8f80', '#2f2a26', '#cfc6b6', '#9fb04a', '#b5706a'), { white: 0.12 }),
  cat('Ginger tom', ink('#e39a50', '#a3480f', '#f4c48c', '#d39a2c', '#e3a08c'), { tabby: 'classic', white: 0.14, long: 0.26, strong: 1 }),
  cat('In evening dress', ink('#1b1a1c', '#0d0c0e', '#3a383c', '#c8c14a', '#2a2326'), { tabby: 'none', white: 0.24, bib: 0.45, blaze: 0.3, socks: 0.3, long: 0.26 }),
  cat('Calico', ink('#262120', '#141110', '#4a4240', '#b7b23f', '#dd9a92'), { tabby: 'none', ginger: 0.5, white: 0.56, long: 0.34 }),
  cat('Tortoiseshell', ink('#2a201b', '#15100d', '#5a4638', '#c99a2e', '#4a3230', { ginger: '#c06a2a' }), { tabby: 'none', ginger: 0.5, long: 0.36, tuft: 0.25 }),
  cat('Siamese', ink('#e9dcc6', '#3f2c24', '#f7efe0', '#3f8fd6', '#4a3530'), { tabby: 'points', long: 0.16, tuft: 0.12, bushy: 0.05 }),
  cat('British blue', ink('#7f8994', '#5d6670', '#a9b2bb', '#d98a1e', '#5c6067'), { tabby: 'none', long: 0.17, stand: 0.45, tuft: 0.3, mess: 0.08, bushy: 0.5, shine: 'dry' }),
  cat('Bengal', ink('#c98b4a', '#2c1a12', '#e6b679', '#7fae5a', '#a85f4e'), { tabby: 'spotted', strong: 0.95, long: 0.14, tuft: 0.12, scale: 0.6, bushy: 0.1 }),
  cat('Black', ink('#141315', '#070708', '#2e2c31', '#d8b12c', '#1c181a'), { tabby: 'none', long: 0.24 }),
  cat('White, one blue eye', ink('#f3efe7', '#d9d3c8', '#ffffff', '#3f93d8', '#eba9a2', { eye2: '#d9a02a' }), { tabby: 'none', white: 1, long: 0.4 }),
  cat('Norwegian forest cat', ink('#8d6f4f', '#2a1c14', '#c9ab84', '#a7a63c', '#a8695e'), { tabby: 'classic', long: 0.54, tuft: 0.35, mane: 0.7, bushy: 0.75, white: 0.3, mess: 0.25, stand: 0.3 }),
  cat('Silver tabby', ink('#c9cccd', '#26272b', '#f2f4f4', '#6fae5e', '#b06a62'), { strong: 0.95, long: 0.2 }),
];
export const TABBIES = { mackerel: 'Tiger stripes', classic: 'Marbled, with a swirl', spotted: 'Spots', ticked: 'Fine ticking', points: 'Dark face, ears and paws', none: 'One colour' };

export function cats(P, at, idea) {
  const { seed = 0, inks, set = {} } = idea, F = CATS[seed % CATS.length], turn = Math.floor(seed / CATS.length), g = { ...F.set, ...set }, C = tinted(Object.fromEntries(Object.entries(F).filter(([k]) => k !== 'name' && k !== 'set')), inks), face = P.face, H = P.hi[1], o = turn * 17.3;
  const big = 0.95 + 1.05 * g.eyes, eyes = P.eyes.map((e) => ({ ...e, r: e.r * big })), bead = (x, y, z) => { let m = 9; for (const e of eyes) m = Math.min(m, hypot(x - e.c[0], y - e.c[1], z - e.c[2]) - e.r * 0.85); return m; }, up = unit(sub(face.out([0, 1, 0]), face.out([0, 0, 0])));
  const s = 1.75 - 1.3 * g.scale, wild = (x, y, z, k) => rough(x * k + o, y * k + o * 0.7, z * k - o);
  /** Dark lines and spots, from 0 to 1. */
  const marks = (q, p, x, y, z) => {
    if (g.tabby === 'none') return 0; const w = noise(x * 3.1 + o, y * 3.1, z * 3.1), fine = noise(x * 11, y * 11, z * 11 + o), S = q.S, l = q.limb;
    if (g.tabby === 'points') { const [f, u, r] = face.into(x, y, z), n = 0.12 * w + 0.05 * fine; if (p === L.ears || p === L.tail) return 1; if (p === L.trunk) return 1; if (p === L.legs) return ramp(0.46, 0.14, y / H + 0.4 * n * 0.4); if (p === L.head) return ramp(0.4, 0.1, hypot(f - 0.3, (u + 0.05) * 0.9, r * 0.85) + n); return 0.14 * ramp(0.1, 0.4, noise(x, y * 2, z)); }
    const band = (t, thick) => { const v = abs(fr(t) - 0.5) * 2; return ramp(1 - thick, 1 - thick + 0.16, v + 0.16 * fine); };
    if (p === L.legs) return band(S * 5.4 * s + 0.35 * w, 0.36) * ramp(0.03, 0.1, y) * (g.tabby === 'ticked' ? 0.6 : 1);
    if (p === L.tail) return Math.max(band(S * 5 * s + 0.2 * w, 0.44), ramp(0.86, 0.95, S / (l.long || 1)));
    if (p === L.trunk) return band(S * 6.2 * s + 0.25 * w, 0.34) * ramp(0.36, 0.16, abs(q.T)) * ramp(0.04, 0.2, S);
    if (p === L.ears) return 0.35 * ramp(0.1, 0.5, w);
    if (p === L.head) {
      // The letter M over the eyes, the lines from the corner of the eye, and the dark rim around it
      const [f, u, r] = face.into(x, y, z), a = abs(r); let m = 0; if (u > 0.1) { const k = (a + 0.012 * w) / (0.052 + 0.1 * clamp(u - 0.1)); m = Math.max(m, ramp(0.27, 0.17, abs(k - 0.62)), ramp(0.3, 0.18, abs(k - 1.75 - 0.25 * sin(u * 9))), ramp(0.3, 0.2, abs(k - 2.9)), k > 3.4 ? band(f * 6 * s + w * 0.3, 0.4) : 0) * ramp(0.1, 0.15, u); if (u < 0.19 && a < 0.2 && a > 0.03) m = Math.max(m, ramp(0.022, 0.008, abs(u - 0.135 - 0.03 * sin(a * 34)))); }
      if (u < 0.12 && a > 0.12 && f < 0.17) { const v = u + 0.25 * (0.2 - f); m = Math.max(m, ramp(0.02, 0.008, abs(v - 0.03)), ramp(0.022, 0.009, abs(v + 0.075)), ramp(0.02, 0.01, abs(v + 0.17))); } return m;
    }
    // Along the back there is always a line; the belly is spotted
    const a = abs(q.T) * 2, R = q.R || 0.2, round = a * Math.PI * R, spine = ramp(0.05, 0.03, round + 0.02 * w), low = ramp(0.72, 0.9, a); if (g.tabby === 'ticked') return Math.max(spine, 0.12);
    if (g.tabby === 'spotted') { cells((S + 0.3 * w * 0.2) * 5.4 * s + o, round * 8 * s, z > 0 ? 3 : 9); const [d, id] = nearest(), e = 0.36 + 0.09 * sin(id * 50), hole = R > 0.16 && a > 0.2 && a < 0.75 && id % 0.2 > 0.05; return Math.max(spine, d < e && !(hole && d < e * 0.45) ? 1 : hole && d < e * 0.45 ? 0.3 : 0); }
    if (g.tabby === 'classic') { const m = (l.long || 1) * 0.5, X = (S - m * 1.05) * 1.0, Y = round - 0.27 * Math.PI * 2 * R * 0.72, d = hypot(X * 0.85, Y) + 0.035 * w + 0.012 * fine, inside = ramp(0.42, 0.34, abs(X)), ring = band(d * 5.6 * s + 0.5, 0.5), stripe = band(S * 3.6 * s + 0.5 * w + 0.35 * sin(round * 5), 0.46), two = Math.max(ramp(0.028, 0.016, abs(round - 0.105 + 0.02 * w)), spine); return Math.max(two, (round > 0.15 ? 1 : 0) * (ring * inside + stripe * (1 - inside))) * (1 - 0.55 * low); }
    const t = S * 5.6 * s + 0.7 * w + 0.12 * sin(round * 9) + 0.25 * noise(x * 6, y * 6, z * 6 + o); return Math.max(spine, band(t, 0.52 - 0.14 * a) * ramp(0.03, 0.09, round) * (1 - 0.5 * low) * ramp(-0.72, -0.5, noise(x * 5 + 9, y * 7, z * 5)));
  };
  /** When a place turns white: 0 first, 1 last. */
  const order = (q, p, x, y, z) => {
    const n = 0.17 * wild(x, y, z, 1.7) + 0.05 * noise(x * 8, y * 8, z * 8); if (p === L.legs) return 0.05 + 0.62 * clamp(y / (H * 0.42)) + n * 0.7; if (p === L.tail) return 0.93 + n * 0.4; if (p === L.ears) return 0.9 + n * 0.5; if (p === L.trunk) return 0.13 + 0.2 * ramp(0.5, 0.1, abs(q.T)) + 0.06 * (1 - clamp(q.S / (q.limb.long || 1))) + n * 0.6;
    const [f, u, r] = face.into(x, y, z); if (p === L.head || (hypot(f, u, r) < 0.42 && p !== L.body)) return clamp(0.2 + 0.75 * clamp(u + 0.16) + 1.0 * abs(r) * ramp(-0.2, 0.05, u) + 0.55 * ramp(0.22, -0.1, f) * ramp(-0.25, 0.1, u)) + n * 0.8;
    const a = 1 - abs(q.T) * 2; return 0.16 + 0.78 * a - 0.14 * ramp(0.2, 0.5, x - P.mid[0]) + 0.06 * ramp(0.1, -0.5, x - P.mid[0]) + n;
  };
  const front = (q, x, y, z) => { const { c, R } = q.limb; return (x - c[0]) * R[6] + (y - c[1]) * R[7] + (z - c[2]) * R[8]; };
  const coat = ([x, y, z]) => {
    const q = at(x, y, z), p = q.limb.part, S = q.S, l = q.limb.long || 1; if (p === L.trunk && S > 0.965 * l) return C.nose; const pink = p === L.ears && front(q, x, y, z) > 0 ? 0.7 * ramp(0.52, 0.14, hypot(q.U - 0.24 * (q.limb.a || 0.8), q.V * 0.72) / ((q.limb.a || 0.82) / 0.82) + 0.05 * noise(x * 8, y * 8, z * 8)) : 0; if (pink > 0.02) return mix(under(q, p, S, l, x, y, z), C.nose, pink); return under(q, p, S, l, x, y, z);
  };
  const under = (q, p, S, l, x, y, z) => {
    let white = order(q, p, x, y, z) < g.white * 1.12 - 0.035; const edge = 0.035 * noise(x * 9 + o, y * 9, z * 9);
    if (p === L.legs && q.limb.nodes.some((n) => hypot(x - n[0], y - n[1], z - n[2]) < 0.09 + 1.7 * (q.R || 0.1))) { const rear = g.hind > 0.01 && (q.limb.rear ??= (q.limb.nodes[0][1] >= q.limb.nodes.at(-1)[1] ? q.limb.nodes[0] : q.limb.nodes.at(-1))[0] < P.mid[0]), k = g.socks + (rear ? g.hind : 0); if (k > 0.01 && y / H < 0.02 + 0.42 * k + edge) white = true; }
    if (g.throat > 0.01 && (p !== L.body || abs(q.T) > 0.29) && p !== L.ears && p !== L.trunk && p !== L.legs && p !== L.tail) { const [f, u, r] = face.into(x, y, z), drop = -0.36 - 0.02 * g.throat + 0.9 * r * r; if (abs(r) < 0.12 + 0.3 * g.throat && f > -0.35 && abs(u - drop + 0.35 * edge) < (0.05 + 0.17 * g.throat) * (1 - 0.6 * (r / (0.12 + 0.3 * g.throat)) ** 2)) white = true; } if (p === L.tail && g.tip2 > 0.01 && S / l > 1 - 0.75 * g.tip2 + edge) white = true;
    if (g.blaze > 0.01 && (p === L.head || p === L.trunk)) { const [f, u, r] = face.into(x, y, z); if (f > 0.02 && abs(r + 0.02 * noise(y * 5, z * 3, o)) < (0.02 + 0.17 * g.blaze) * (p === L.trunk ? 1 : ramp(0.44, 0.1, u) * 0.8 + 0.2) + edge * 0.5) white = true; }
    if (g.bib > 0.01 && p !== L.ears && p !== L.trunk && p !== L.legs && p !== L.tail) { const [f, u, r] = face.into(x, y, z); if (u < -0.08 && x - P.mid[0] > 0.02 && hypot((f + 0.05) * 0.8, u + 0.5, r * 1.5) < 0.12 + 0.55 * g.bib + edge) white = true; }
    if (white) return C.white;
    const red = g.ginger > 0.005 && 0.5 + 0.5 * clamp(wild(x + 5, y, z, 2.1) * 1.5 + 0.28 * noise(x * 9, y * 9, z * 9), -1, 1) < g.ginger, base = red ? C.ginger : C.base, dark = red ? mix(C.ginger, [0.12, 0.02, 0.005], 0.55) : C.dark, m = marks(q, p, x, y, z) * (red && g.tabby === 'none' ? 0 : 1) * (p === L.head ? 1 : g.rest);
    // Tabbies are paler below, around the eyes and on the chin
    let soft = 0; if (g.tabby !== 'none' && g.tabby !== 'points') { if (p === L.head || p === L.trunk) { const [f, u, r] = face.into(x, y, z); soft = p === L.head ? 0.6 * ramp(-0.12, -0.24, u) : 0.25 * ramp(0.3, 0.46, abs(q.T)); for (const e of eyes) soft = Math.max(soft, 0.65 * ramp(e.r * 2.5, e.r * 1.6, hypot(x - e.c[0], y - e.c[1], z - e.c[2]))); } else if (p === L.body) soft = 0.5 * ramp(0.68, 0.95, abs(q.T) * 2); }
    for (const e of eyes) if (hypot(x - e.c[0], y - e.c[1], z - e.c[2]) < e.r * 1.35 && g.tabby !== 'none') return mix(base, dark, 0.9);
    return mix(mix(base, C.white, soft * 0.75), dark, m * (g.tabby === 'points' ? 1 : 0.15 + 0.85 * g.strong) * (g.strong < 0.01 && g.tabby !== 'points' ? 0 : 1));
  };
  /** The eye: a coloured iris with fine rays, and a pupil that is a slit in the sun and round in the dark. */
  const eye = (x, y, z) => { let b = null, m = 9; eyes.forEach((e, i) => { const d = hypot(x - e.c[0], y - e.c[1], z - e.c[2]) - e.r; if (d < m) (m = d), (b = [e, i]); }); if (!b) return [0.01, 0.01, 0.01, 1.5]; const [e, i] = b, v = unit(sub([x, y, z], e.c)), k = unit(sub(up, e.n.map((q) => q * dot(up, e.n)))), side = cross(e.n, k), a = dot(v, e.n), X = dot(v, side), Y = dot(v, k), r = hypot(X, Y), far = face.into(...e.c)[2] > 0 ? 0 : 1; if (a < 0.12 || r > 0.93) return [0.012, 0.01, 0.01, 1.5]; const w = (0.17 + 0.45 * g.pupil) * Math.sqrt(Math.max(0, 1 - (Y / 0.74) ** 2)); if (abs(X) < w && abs(Y) < 0.74) return [0.006, 0.006, 0.008, 1.5]; const t = Math.atan2(Y, X), c = far ? C.eye2 : C.eye; return [...mix(mix(c, [1, 0.95, 0.6], 0.18 * ramp(0.7, 0.2, r)), [0, 0, 0], 0.55 * ramp(0.7, 0.93, r)).map((q) => q * (1.02 + 0.13 * noise(t * 9, r * 3, i))), 1.5]; };
  /** Eyelids: how far a place on the eye lies above the edge of the upper lid. A grumpy lid comes down towards the nose. */
  const nose = face.out([0.6, 0, 0]), lids = eyes.map((e) => { const k = unit(sub(up, e.n.map((q) => q * dot(up, e.n)))), s = cross(e.n, k), t = dot(sub(nose, e.c), s) > 0 ? 1 : -1; return { e, k, s: s.map((v) => v * t) }; }), lidded = g.lids > 0.01 || abs(g.mood) > 0.01;
  const lid = (x, y, z) => { let v = 9; if (!lidded) return v; for (const { e, k, s } of lids) { const w = sub([x, y, z], e.c), l = hypot(...w), r = e.r * 0.85; if (l > r * 1.7) continue; const Y = dot(w, k) / r, X = dot(w, s) / r, edge = 0.95 - 1.95 * g.lids - 0.55 * g.mood * (X + 0.15), under = -1.02 + 0.62 * g.lids * g.lids; v = Math.min(v, Math.max(l - r * 1.13, (Math.min(edge - Y, Y - under)) * r)); } return v; };
  // Whiskers grow on both cheeks, above the tusks
  const hairs = []; if (g.whiskers > 0.02 && !idea.draft) { const long = 0.12 + 0.62 * g.whiskers, thick = Math.max(0.0105, (0.56 * H) / (idea.mm || 100)); for (const e of [1, -1]) for (let k = 0; k < 4; k++) { const f0 = 0.27 + 0.035 * (k % 2), u0 = -0.055 - 0.042 * k; let r0 = 0.05; while (r0 < 0.5 && P.value(...face.out([f0, u0, e * (r0 + 0.01)])) < 0) r0 += 0.01; const line = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return face.out([f0 + long * t * (0.42 - 0.17 * k) - 0.12 * t * t, u0 + long * (t * (0.24 - 0.17 * k) - 0.3 * t * t), e * (r0 - 0.035 + long * t * 0.92)]); }); hairs.push({ line, thick }); } }
  if (g.brows > 0.02 && !idea.draft) { const long = 0.1 + 0.4 * g.brows, thick = Math.max(0.0095, (0.52 * H) / (idea.mm || 100)); for (const e of [1, -1]) for (let k = 0; k < 2; k++) { const f0 = 0.17 + 0.05 * k, u0 = 0.17; let r0 = 0.05; while (r0 < 0.5 && P.value(...face.out([f0, u0, e * (r0 + 0.01)])) < 0) r0 += 0.01; hairs.push({ thick, line: Array.from({ length: 9 }, (_, i) => { const t = i / 8; return face.out([f0 + long * t * (0.25 - 0.35 * k), u0 + long * (0.95 * t - 0.75 * t * t), e * (r0 - 0.03 + long * t * 0.75)]); }) }); } }
  const whisk = (x, y, z) => { let v = 0.2; for (const { line, thick } of hairs) { const a = line[0], b = line[8]; if (hypot(x - (a[0] + b[0]) / 2, y - (a[1] + b[1]) / 2, z - (a[2] + b[2]) / 2) > hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 0.62 + 0.1) continue; for (let i = 0; i < 8; i++) { const p = line[i], q = line[i + 1], ex = q[0] - p[0], ey = q[1] - p[1], ez = q[2] - p[2], wx = x - p[0], wy = y - p[1], wz = z - p[2], t = clamp((wx * ex + wy * ey + wz * ez) / (ex * ex + ey * ey + ez * ez || 1e-9)), d = hypot(wx - ex * t, wy - ey * t, wz - ez * t) - thick * (1.2 - 0.035 * (i + t)); if (d < v) v = d; } } return v; };
  const made = furry({ ...P, eyes, bead }, at, { ...idea, seed: turn * 8, inks: undefined, set: g }, { base: C.base, tip: C.tip, calm: 1, gap: 0.7, coat, eye, share: (q, k, x, y, z) => (q.limb.part === L.tail ? k * (0.35 + 1.9 * g.bushy) : q.limb.part === L.ears && front(q, x, y, z) > 0 ? k * 0.45 : k * (q.limb.nodes ? clamp(0.35 + (q.R || 0.1) * 3.2, 0.5, 1) : 1)) });
  if (!hairs.length && !lidded) return made; const all = [P.lo, P.hi, ...hairs.flatMap((h) => h.line)], m = made.pad + 0.02, lo = [0, 1, 2].map((i) => (i === 1 ? 0 : Math.min(P.lo[i] - m, ...all.map((p) => p[i] - 0.05)))), hi = [0, 1, 2].map((i) => Math.max(P.hi[i] + m, ...all.map((p) => p[i] + 0.05)));
  return { ...made, box: { lo, hi }, value: (x, y, z) => Math.min(made.value(x, y, z), whisk(x, y, z), lid(x, y, z)), tint: (x, y, z) => (lid(x, y, z) < 0.0035 ? [...(g.tabby === 'none' ? coat([x, y, z]) : mix(C.base, C.dark, 0.35)).map((v) => v * 0.85), 0] : whisk(x, y, z) < 0.004 && P.value(x, y, z) > 0.012 ? [...mix(C.white, [1, 1, 1], 0.3), 1.25] : made.tint(x, y, z)) };
}
