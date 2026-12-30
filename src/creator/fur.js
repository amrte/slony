// Real fur: hundreds of tufts, each a bent cone of hair that follows the body, as hair does. Layers that move with
// their height above the skin give the bend and the curl; a tuft gets thinner towards its tip.
import { noise as wave1, rough as rough1, cells, near as nearest, hash } from './relief.js';
import { ALL } from './extras.js';
import { scatter, store } from './pieces.js';
import { tinted, lin } from './tint.js';

/** Noise from 0 to 1. */
const noise = (x, y, z) => 0.5 + 0.5 * wave1(x, y, z), rough = (x, y, z) => 0.5 + 0.6 * rough1(x, y, z);
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, L = Object.fromEntries(ALL.map((n, i) => [n, i])), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const fur = (name, base, second, third, tip, set) => ({ name, base: lin(base), second: lin(second), third: lin(third), tip: lin(tip), set });
/** Coats to begin with. `set` holds the usual value of every slider. */
export const FURS = [
  fur('Fox', '#c5622a', '#f3e6d2', '#2a1c17', '#e8a25f', { long: 0.45, tuft: 0.4, curl: 0.05, stand: 0.35, mess: 0.3, mane: 0.35, coat: 'belly', scale: 0.5, shine: 'silky' }),
  fur('Highland cow', '#a9582a', '#7a3a1c', '#d68a4a', '#e3a869', { long: 0.95, tuft: 0.42, curl: 0.18, stand: 0.18, mess: 0.4, mane: 0.9, coat: 'plain', scale: 0.5, shine: 'silky' }),
  fur('Snow leopard', '#d9d5cb', '#5a554f', '#f4f2ec', '#ffffff', { long: 0.26, tuft: 0.12, curl: 0, stand: 0.4, mess: 0.25, mane: 0.1, coat: 'rosettes', scale: 0.8, shine: 'dry' }),
  fur('Tiger', '#d9822b', '#1d1614', '#f5ead6', '#eaa659', { long: 0.22, tuft: 0.25, curl: 0, stand: 0.25, mess: 0.15, mane: 0.2, coat: 'stripes', scale: 0.5, shine: 'silky' }),
  fur('Poodle', '#e9a3b8', '#d97f9f', '#f6d3dd', '#f8dde4', { long: 0.36, tuft: 0.8, curl: 0.85, stand: 0.7, mess: 0.2, mane: 0.6, coat: 'plain', scale: 0.5, shine: 'dry' }),
  fur('Panda', '#f3f0e8', '#1b1a1c', '#1b1a1c', '#ffffff', { long: 0.4, tuft: 0.45, curl: 0.08, stand: 0.55, mess: 0.25, mane: 0.1, coat: 'points', scale: 0.5, shine: 'dry' }),
  fur('Calico cat', '#f4eee2', '#d07a34', '#2b221f', '#fff8ec', { long: 0.4, tuft: 0.35, curl: 0.03, stand: 0.3, mess: 0.25, mane: 0.25, coat: 'patches', scale: 0.55, shine: 'silky' }),
  fur('Otter, just out of the water', '#4a3428', '#2c1f19', '#8a6a52', '#6b4e3c', { long: 0.4, tuft: 0.85, curl: 0.02, stand: 0.12, mess: 0.3, mane: 0.1, coat: 'belly', scale: 0.5, shine: 'wet' })];
export function furry(P, at, { size = 0.5, seed = 0, inks, set = {}, draft = false }, own = null) { // own: another animal's coat, eyes and lengths
  const F = FURS[seed % FURS.length], turn = Math.floor(seed / FURS.length), C = own ? { base: own.base, second: own.base, third: own.base, tip: own.tip } : tinted({ base: F.base, second: F.second, third: F.third, tip: F.tip }, inks), g = { ...F.set, ...set };
  const long = 0.018 + 0.33 * g.long ** 1.4, gap = (0.021 + 0.034 * g.tuft) * (0.7 + 0.6 * size) * (own?.gap ?? 1), calm = own?.calm ?? 0, rise = Math.min(0.17, long * (0.3 + 0.62 * g.stand)), slide = long * (1 - 0.8 * g.stand), most = rise * (1 + 0.9 * g.mane) + 0.012, W = { dry: 0.0, silky: 1.2, wet: 1.44 }[g.shine] ?? 0;
  /** The way the hair lies: from the head to the tail, down the legs, along the trunk. */
  const lie = (q, v) => { const l = q.limb; let d; if (l.nodes) { let k = 0, e = 1e9; for (let i = 0; i < l.nodes.length - 1; i++) { const m = l.nodes[i], n = l.nodes[i + 1], a = (m[0] + n[0]) / 2 - v[0], b = (m[1] + n[1]) / 2 - v[1], c = (m[2] + n[2]) / 2 - v[2], s = a * a + b * b + c * c; if (s < e) (e = s), (k = i); } d = unit(sub(l.nodes[k + 1], l.nodes[k])); if (l.part === L.body && d[0] > 0) d = d.map((x) => -x); if (l.part === L.legs && d[1] > 0) d = d.map((x) => -x); if (l.part === L.head) d = [-Math.abs(d[0]), -0.35, d[2]]; } else d = l.R ? [l.R[0] * 0.7 + l.R[3] * -0.3, l.R[1] * 0.7 + l.R[4] * -0.3 - 0.4, l.R[2] * 0.7 + l.R[5] * -0.3] : [-1, 0, 0]; return [d[0], d[1] - 0.15 - 1.5 * g.long ** 2, d[2]]; };
  /** How long it is here: short on the ears, the trunk and around the eyes, long in the mane. */
  const share = (q, x, y, z) => { const p = q.limb.part; if (q.limb.tusk) return 0; let k = p === L.trunk ? 0.5 - 0.34 * clamp(q.S / (q.limb.long || 1)) : p === L.ears ? 0.5 : p === L.head ? 0.62 : p === L.tail ? 0.75 : p === L.legs ? 0.8 : 1; const top = p === L.trunk || p === L.legs ? 0 : ramp(0.05, 0.45, x - P.mid[0]) * ramp(P.hi[1] * 0.42, P.hi[1] * 0.75, y) + (p === L.head ? 0.5 * ramp(P.hi[1] * 0.68, P.hi[1] * 0.86, y) : 0) + (p === L.body ? 0.35 * ramp(0.22, 0.02, Math.abs(z)) * ramp(P.hi[1] * 0.55, P.hi[1] * 0.7, y) : 0); k *= 1 + 0.9 * g.mane * clamp(top); for (const e of P.eyes) { const d = Math.hypot(x - e.c[0], y - e.c[1], z - e.c[2]); k *= ramp(e.r * 0.9, e.r * 3.4, d); } if (own?.share) k = own.share(q, k, x, y, z); return k * ramp(0.0, 0.07, y + 0.012); };
  const reach = 1 + 4.5 * g.long ** 1.3 * (1 - 0.75 * g.curl), apart = gap * Math.sqrt(reach), list = draft ? [] : scatter(P, apart, { seed: turn, tries: Math.round(230000 / Math.sqrt(reach)), keep: (v) => !at(...v).limb.tusk }), box = store(apart), hit = { d: 9, u: 0, own: null, hair: 0 }; for (const o of list) box.put(o, o.c.map((v) => v - apart * 1.35), o.c.map((v) => v + apart * 1.35)); const fine = 62 / (0.6 + 0.8 * size);
  // Which way is out, which way the hair lies, and how long it is: these change slowly, so a coarse grid remembers them.
  const G = 0.045, O = P.lo.map((v) => v - most - 0.1), M = P.hi.map((v, i) => Math.ceil((v + most + 0.1 - O[i]) / G) + 2), known = new Float32Array(7 * M[0] * M[1] * M[2]).fill(NaN), out = new Float64Array(7);
  const learn = (i, j, k) => { const at0 = 7 * (i + M[0] * (j + M[1] * k)); if (known[at0] === known[at0]) return at0; const x = O[0] + i * G, y = O[1] + j * G, z = O[2] + k * G, q = at(x, y, z), n = unit(P.grad(x, y, z, 0.03)), w = lie(q, [x, y, z]), m = dot(w, n), t = unit(w.map((a, b) => a - m * n[b])), s = cross(n, t), a = (noise(x * 4.3 + turn, y * 4.3, z * 4.3) - 0.5) * 3.2 * g.mess, c = Math.cos(a), e = Math.sin(a); for (let b = 0; b < 3; b++) (known[at0 + b] = n[b]), (known[at0 + 3 + b] = t[b] * c + s[b] * e); known[at0 + 6] = share(q, x, y, z); return at0; };
  const ask = (x, y, z) => { const X = (x - O[0]) / G, Y = (y - O[1]) / G, Z = (z - O[2]) / G, i = clamp(Math.floor(X), 0, M[0] - 2), j = clamp(Math.floor(Y), 0, M[1] - 2), k = clamp(Math.floor(Z), 0, M[2] - 2), a = X - i, b = Y - j, c = Z - k; out.fill(0); for (let m = 0; m < 8; m++) { const w = (m & 1 ? a : 1 - a) * (m & 2 ? b : 1 - b) * (m & 4 ? c : 1 - c); if (w < 1e-4) continue; const o = learn(i + (m & 1), j + ((m >> 1) & 1), k + (m >> 2)); for (let e = 0; e < 7; e++) out[e] += w * known[o + e]; } return out; };
  const tuft = (d, x, y, z) => {
    hit.d = 9; hit.own = null; hit.u = 0; const w = ask(x, y, z), k = w[6], H = rise * k; if (k < 0.03 || d > H + 0.004) return hit;
    let nx = w[0], ny = w[1], nz = w[2], l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l; let tx = w[3], ty = w[4], tz = w[5]; l = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= l; ty /= l; tz /= l; const sx = ny * tz - nz * ty, sy = nz * tx - nx * tz, sz = nx * ty - ny * tx, u = clamp(d / H);
    // Back down along the hair to where it grows
    let far = slide * k * u ** 1.25, side = 0; if (g.curl > 0.01) { const wind = u * (0.9 + 1.1 * g.curl) * TAU + 9 * noise(x * 4.3 + turn, y * 4.3, z * 4.3), ring = g.curl * gap * 1.05 * u ** 0.7; far += ring * Math.sin(wind); side = ring * Math.cos(wind); }
    let a = x - nx * d - tx * far - sx * side, b = y - ny * d - ty * far - sy * side, c = z - nz * d - tz * far - sz * side; const off = P.value(a, b, c); a -= nx * off; b -= ny * off; c -= nz * off;
    // The lock it belongs to: locks are long and narrow, so distance counts less along the hair
    let o = null, across = 0, down = 0, A = 1e9; const near = box.at(a, b, c), rr = 1 / (reach * reach); for (const e of near) { const ax = a - e.c[0], ay = b - e.c[1], az = c - e.c[2], ac = ax * sx + ay * sy + az * sz, dn = ax * tx + ay * ty + az * tz, hi = ax * nx + ay * ny + az * nz, m = ac * ac + dn * dn * rr + hi * hi; if (m < A) (A = m), (o = e), (across = ac), (down = dn); }
    if (!o) return hit; A = Math.sqrt(A); const tall = 0.62 + 0.62 * hash(o.i, 3, turn), uu = u / tall; hit.own = o; hit.u = clamp(uu); if (A > gap * 1.45 || uu >= 1) { hit.hair = 0.4; return hit; }
    const wave = across + gap * 0.18 * Math.sin(down * 26 + o.i), hair = noise(wave * fine, down * fine * 0.13 + o.i * 7.3, o.i * 3.1) * 0.6 + noise(wave * fine * 0.45 + 5, down * fine * 0.06, o.i * 5.7) * 0.4, R = gap * (0.78 * (1 - uu) ** 0.75 + 0.05) * (0.42 + 1.12 * hair);
    // A place inside a tuft belongs to one hair from the root to the tip: that gives the fine lines
    hit.hair = 0.45 * hair + 0.55 * noise(wave * fine * 2.1 + 3, down * fine * 0.1, o.i * 4.3); hit.d = (A - R) * 0.5; return hit;
  };
  const coat = own ? own.coat : (v) => {
    const [x, y, z] = v, s = 1.7 - 1.2 * g.scale, q = at(x, y, z), p = q.limb.part;
    if (g.coat === 'belly') { const b = p === L.trunk || p === L.tail ? ramp(0.6, 0.85, q.S / (q.limb.long || 1)) : p === L.legs ? 0 : ramp(0.5, 0.36, y / P.hi[1] + 0.05 * (noise(x * 6, y * 6, z * 6) - 0.5)) * ramp(0.32, 0.5, y / P.hi[1] + 0.2); return p === L.legs ? mix(C.base, C.third, ramp(0.42, 0.2, y / P.hi[1] + 0.06 * noise(x * 9, y * 9, z * 9))) : p === L.ears ? mix(C.base, C.third, ramp(0.24, 0.34, q.S / (q.limb.a || 1) * 0.5)) : mix(C.base, C.second, b); }
    if (g.coat === 'spots') { cells(x * 8 * s, y * 8 * s, z * 8 * s); const [d] = nearest(); return d < 0.42 ? C.second : C.base; }
    if (g.coat === 'rosettes') { cells(x * 5.6 * s, y * 5.6 * s, z * 5.6 * s); const [d, id] = nearest(), w = 0.44 + 0.08 * Math.sin(id * 60), ring = Math.abs(d - w * 0.78), gapIn = noise(x * 17 * s, y * 17 * s, z * 17 * s); return d < w && ring < 0.13 && gapIn > 0.33 ? C.second : d < w * 0.6 ? mix(C.base, C.second, 0.28) : C.base; }
    if (g.coat === 'stripes') { const a = p === L.legs || p === L.trunk || p === L.tail ? q.S * 7 * s : q.limb.nodes ? q.S * 5.2 * s : (x + y * 0.4) * 5.5 * s, w = a + 1.3 * noise(x * 2.4, y * 3.4, z * 2.4) + 0.3 * noise(x * 9, y * 9, z * 9), t = Math.abs((((w % 1) + 1) % 1) - 0.5) * 2, low = ramp(0.42, 0.3, y / P.hi[1]) * (p === L.body ? 1 : 0); return t > 0.58 + 0.34 * low + 0.12 * noise(x * 5, y * 5, z * 5) ? C.second : mix(C.base, C.third, low); }
    if (g.coat === 'patches') { const a = rough(x * 1.9 * s + 3, y * 1.9 * s, z * 1.9 * s), b = rough(x * 2.3 * s + 40, y * 2.3 * s, z * 2.3 * s); return a > 0.52 ? C.second : b > 0.54 ? C.third : C.base; }
    if (g.coat === 'points') { let near = 9; for (const e of P.eyes) near = Math.min(near, Math.hypot(x - e.c[0], y - e.c[1], z - e.c[2])); return p === L.legs || p === L.ears || p === L.tail || near < 0.13 || (p === L.trunk && q.S > 0.7 * (q.limb.long || 1)) || (p === L.body && Math.abs(x - P.mid[0] - 0.33 + 0.05 * noise(x, y * 6, z * 6)) < 0.13) ? C.second : C.base; }
    const m = rough(x * 2.2, y * 2.2, z * 2.2); return mix(mix(C.base, C.second, ramp(0.5, 0.75, m) * 0.6), C.third, ramp(0.46, 0.2, m) * 0.5);
  };
  return {
    pad: most,
    value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (d > most || d < -0.03) return Math.min(d > 0 ? d - most * 0.6 : d, eye); const t = tuft(d, x, y, z), base = d - 0.05 * Math.min(0.06, t.own ? 0.05 : 0); return Math.min(d < 0.004 ? base : 9, Math.max(t.d, -d - 0.02), d, eye); },
    tint: (x, y, z) => {
      if (P.bead(x, y, z) < 0.004) return own ? own.eye(x, y, z) : [0.012, 0.01, 0.01, 1.5]; const d = P.value(x, y, z), q = at(x, y, z); if (q.limb.tusk && d < 0.02) return [0.82, 0.75, 0.6, 1.4]; if (draft) return [...coat([x, y, z]), 0]; const t = tuft(d, x, y, z), c = coat(t.own ? t.own.c : [x, y, z]), light = (t.own ? 0.88 + 0.24 * hash(t.own.i, 5, turn) : 0.8) * (0.5 + 0.36 * calm + (1 - 0.6 * calm) * t.hair), same = 1 - clamp(Math.hypot(...[0, 1, 2].map((i) => Math.sqrt(c[i]) - Math.sqrt(C.base[i]))) * 2.6), tip = mix(c, mix(C.tip, c, 0.35), ramp(0.45, 1, t.u) * (0.08 + 0.67 * same)); // light tips belong to the main colour
      return [...tip.map((v) => v * light * (0.42 + 0.3 * calm + (0.62 - 0.3 * calm) * ramp(0, 0.4, t.own ? t.u : 0.25))), W];
    },
  };
}
