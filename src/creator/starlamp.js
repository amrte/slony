// A lamp that shows the real sky. The light stands in the belly; every star of the sky over a place on earth, at a certain
// hour, gets a hole exactly on the straight line from the light to that star. Star positions: d3-celestial, see public/licences.
import SKY from './sky.js';
import { noise } from './relief.js';
import { ALL } from './extras.js';
import { store } from './pieces.js';
import { lin, tinted } from './tint.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, L = Object.fromEntries(ALL.map((n, i) => [n, i])), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
/** Where a star stands: x points south, y up, z west, as one sees it from inside. hour: sidereal time from 0 to 24. */
export function direction(ra, dec, lat, hour) { const H = (hour * 15 - ra) * RAD, d = dec * RAD, p = lat * RAD; return [Math.cos(d) * Math.cos(H) * Math.sin(p) - Math.sin(d) * Math.cos(p), Math.sin(d) * Math.sin(p) + Math.cos(d) * Math.cos(H) * Math.cos(p), Math.cos(d) * Math.sin(H)]; }
/** The colour of a star from its blue-visual index. */
export const starlight = (bv) => (bv < 0 ? [0.68, 0.8, 1] : bv < 0.4 ? [0.88, 0.94, 1] : bv < 0.8 ? [1, 0.97, 0.86] : bv < 1.3 ? [1, 0.84, 0.62] : [1, 0.68, 0.46]);
export const SKINS = [{ body: '#14204a', shade: '#0a1130', line: '#e0b04e', star: '#ffe9b0', glow: '#ffc766' }, { body: '#ece4d2', shade: '#cfc2a8', line: '#8a6a3a', star: '#fff6dc', glow: '#ffd38a' }, { body: '#1d1b1e', shade: '#0c0b0d', line: '#b9c2cc', star: '#ffffff', glow: '#ffe2b8' }, { body: '#3f1d38', shade: '#22101f', line: '#e6a56a', star: '#ffe0c0', glow: '#ff9f6a' }].map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, lin(v)])));

/** Stars and figures above the horizon as directions from the light. */
export function sky({ lat = 50, hour = 5.5, faint = 4.2 }) {
  const stars = SKY.stars.filter((s) => s[2] <= faint).map((s) => ({ d: direction(s[0], s[1], lat, hour), mag: s[2], bv: s[3] })).filter((s) => s.d[1] > 0.06);
  const figures = SKY.figures.map(([name, rank, lines]) => ({ name, rank, lines: lines.map((l) => l.map(([a, b]) => direction(a, b, lat, hour))) })).filter((f) => f.lines.every((l) => l.every((d) => d[1] > 0.08)));
  // The half of the sky that is under our feet
  const below = { stars: SKY.stars.filter((s) => s[2] <= Math.min(4.3, faint)).map((s) => ({ d: direction(s[0], s[1], lat, hour), mag: s[2] })).filter((s) => s.d[1] <= 0.06 && s.d[1] > -0.93), figures: SKY.figures.map(([name, rank, lines]) => ({ rank, lines: lines.map((l) => l.map(([a, b]) => direction(a, b, lat, hour))) })).filter((f) => f.lines.every((l) => l.every((d) => d[1] < 0.06 && d[1] > -0.93))) };
  return { stars, figures, below };
}
export function starlamp(P, at, { size = 0.5, seed = 0, inks, set = {}, draft = false, mm = 0 }) {
  const C = tinted(SKINS[seed % 4], inks), lines = set.lines ?? 'light', wall = 0.026 + 0.03 * (set.wall ?? 0.4), { stars, figures, below } = sky({ lat: set.lat, hour: set.hour, faint: 2.2 + 2.6 * (set.faint ?? 0.6) });
  // The light: in the roomiest place of the body
  let best = 9, O = [0, 1, 0]; for (let x = P.lo[0]; x < P.hi[0]; x += 0.04) for (let y = 0.3; y < P.hi[1]; y += 0.04) { const d = P.value(x, y, 0) + 0.03 * Math.abs(x - P.mid[0]); if (d < best && at(x, y, 0).limb.part === L.body) (best = d), (O = [x, y, 0]); }
  const hollow = (x, y, z, d) => { const q = at(x, y, z); return q.limb.part === L.body ? Math.max(d + wall, 0.03 - q.seam) : Math.max(d + wall, 0.012); };
  /** Follows a ray to the outside: where it leaves the skin for the last time, and how much wall it meets. */
  const out = (d) => { let last = 0, thick = 0, first = 0, start = 0; for (let t = 0.02; t < 3.2; t += 0.012) { const p = O.map((v, i) => v + d[i] * t), v = P.value(...p); if (v < 0) { last = t; if (hollow(...p, v) > -0.004) { thick += 0.012; start ||= t; } } else if (!first) first = t; if (v > 0.6) break; } return { t: last, first: first || last, thick, start: start || Math.max(0.05, last - wall - 0.02) }; };
  const wide = (0.55 + 0.9 * size), holes = [], box = store(0.09), put = (o, r) => { const a = O.map((v, i) => v + o.d[i] * Math.max(0, o.start - 0.03)), b = O.map((v, i) => v + o.d[i] * (o.t + 0.05)); box.put(o, a.map((v, i) => Math.min(v, b[i]) - r - 0.03), a.map((v, i) => Math.max(v, b[i]) + r + 0.03)); };
  for (const s of stars) { const e = out(s.d); if (e.t < 0.1 || e.thick > 0.34) continue; const r = wide * (0.0088 + 0.0165 * clamp((3.6 - s.mag) / 4.6) ** 1.3), k = r / e.first; holes.push({ ...s, ...e, k, r }); put(holes.at(-1), r * 1.4); }
  // The figures: thin slits with bridges between them, or lines cut into the skin
  const slits = store(0.09), names = [], cuts = []; if (lines !== 'none') for (const f of figures) { if (f.rank > (set.figures ?? 0.6) * 3 + 0.4) continue; let mid = [0, 0, 0], n = 0; for (const l of f.lines) for (let i = 0; i < l.length - 1; i++) { const a = l[i], b = l[i + 1], arc = Math.acos(clamp(dot(a, b), -1, 1)), parts = Math.max(1, Math.round(arc / 0.05)); for (let j = 0; j < parts; j++) { const p = (t) => { const v = a.map((x, k) => x * (1 - t) + b[k] * t), q = Math.hypot(...v); return v.map((x) => x / q); }, u = p((j + (lines === 'light' ? 0.2 : 0)) / parts), v = p((j + (lines === 'light' ? 0.8 : 1)) / parts), e = out(p((j + 0.5) / parts)); if (e.t < 0.1 || e.thick > 0.34) continue; const o = { u, v, t: e.t, first: e.first, start: e.start }; cuts.push([u, v, e.first]); const A = O.map((x, k) => x + u[k] * Math.max(0, e.start - 0.03)), B = O.map((x, k) => x + v[k] * (e.t + 0.05)); slits.put(o, A.map((x, k) => Math.min(x, B[k]) - 0.05), A.map((x, k) => Math.max(x, B[k]) + 0.05)); mid = mid.map((x, k) => x + u[k]); n++; } } if (n > 2) { const q = Math.hypot(...mid) || 1; names.push({ name: f.name, d: mid.map((x) => x / q) }); } }
  // The opening is as large as wished, but it stops at the legs
  let room = 0.42; for (let a = 0; a < 40; a++) for (let r2 = 0.05; r2 < room; r2 += 0.01) if (P.value(O[0] + r2 * Math.cos((a / 40) * TAU), P.hi[1] * 0.2, O[2] + r2 * Math.sin((a / 40) * TAU)) < 0.012) { room = r2; break; }
  const unit2 = mm ? mm / P.hi[1] : 60, thin = 0.0056 * (0.7 + 0.6 * size), open = clamp((set.led ?? 25) / 2 / unit2, 0.05, room);
  // Painted on, not pierced: found by direction alone
  const drawn = store(0.12), golden = (set.below ?? 'gold') === 'gold'; if (golden) {
    for (const s of below.stars) drawn.put({ d: s.d, r: wide * (0.007 + 0.013 * clamp((3.8 - s.mag) / 4.6)) }, s.d.map((v) => v - 0.06), s.d.map((v) => v + 0.06));
    for (const f of below.figures) if (f.rank <= (set.figures ?? 0.6) * 3 + 0.4 && lines !== 'none') for (const l of f.lines) for (let i = 0; i < l.length - 1; i++) { const n = Math.max(1, Math.round(Math.acos(clamp(dot(l[i], l[i + 1]), -1, 1)) / 0.1)), p = (t) => { const v = l[i].map((x, k) => x * (1 - t) + l[i + 1][k] * t), q = Math.hypot(...v); return v.map((x) => x / q); }; for (let j = 0; j < n; j++) { const u = p(j / n), v = p((j + 1) / n); drawn.put({ u, v }, u.map((x, k) => Math.min(x, v[k]) - 0.03), u.map((x, k) => Math.max(x, v[k]) + 0.03)); } }
  }
  /** Gold leaf: small stars with eight points, and hair lines between them. */
  const leaf = (x, y, z) => { if (!golden) return false; const w = [x - O[0], y - O[1], z - O[2]], l = Math.hypot(...w) || 1, n = w.map((v) => v / l); for (const o of drawn.at(...n)) { if (o.d) { const e = sub(n, o.d), r = Math.hypot(...e) * l; if (r > o.r * 1.9) continue; const up = [-o.d[0] * o.d[1], 1 - o.d[1] ** 2, -o.d[2] * o.d[1]], q = Math.hypot(...up) || 1, a = Math.acos(clamp(dot(e, up) / q / (Math.hypot(...e) || 1), -1, 1)), ray = Math.abs(Math.cos(2 * a)) ** 5; if (r < o.r * (0.62 + 1.2 * ray)) return true; } else { const e = sub(o.v, o.u), q = sub(n, o.u), t = clamp(dot(q, e) / (dot(e, e) || 1e-9)); if (l * Math.hypot(q[0] - e[0] * t, q[1] - e[1] * t, q[2] - e[2] * t) < 0.0036) return true; } } return false; };
  /** Distance to the nearest hole, measured across the light. */
  const hole = (x, y, z) => { let d = 9, own = null; const w = [x - O[0], y - O[1], z - O[2]], l = Math.hypot(...w); for (const o of box.at(x, y, z)) { const t = dot(w, o.d); if (t < o.start - 0.03 || t > o.t + 0.05) continue; const r = Math.sqrt(Math.max(0, l * l - t * t)) - Math.max(o.k * t, 0.0098); // never too narrow to print close to the light
      if (r < d) (d = r), (own = o); } return [d, own]; };
  const slit = (x, y, z) => { let d = 9; const w = [x - O[0], y - O[1], z - O[2]], l = Math.hypot(...w) || 1, n = w.map((v) => v / l); for (const o of slits.at(x, y, z)) { if (l < o.start - 0.03 || l > o.t + 0.05) continue; const e = sub(o.v, o.u), q = sub(n, o.u), t = clamp(dot(q, e) / (dot(e, e) || 1e-9)); d = Math.min(d, l * Math.hypot(q[0] - e[0] * t, q[1] - e[1] * t, q[2] - e[2] * t)); } return d; };
  const door = (x, y, z) => Math.max(Math.hypot(x - O[0], z - O[2]) - open, y - O[1], at(x, y, z).limb.part === L.legs ? 0.02 : -9);
  return {
    pad: 0.02, lamp: { thin, tall: mm || 100, bulb: (set.bulb ?? 1) / 2 / unit2, from: O, open: Math.round(2 * open * unit2), most: Math.floor(2 * room * unit2), high: P.hi[1], stars: holes.map((o) => [...o.d, o.k, o.mag, o.bv, o.first]), names, lines: lines === 'light' ? cuts : [], light: C.glow },
    value: (x, y, z) => {
      const d = P.value(x, y, z), eye = P.bead(x, y, z); if (d > 0.03) return Math.min(d, eye); let v = d; const s = lines === 'none' ? 9 : slit(x, y, z), [h] = hole(x, y, z);
      if (lines === 'engraved') v += 0.0058 * ramp(thin * 2, thin * 0.8, s); v -= 0.004 * ramp(0.016, 0.004, Math.abs(h - 0.003)); // a small rim around every star
      if (draft) return Math.min(v, eye); const inside = Math.min(hollow(x, y, z, d), 9); v = Math.max(v, -inside, -h, -door(x, y, z)); if (lines === 'light') v = Math.max(v, thin - s); return Math.min(v, eye);
    },
    tint: (x, y, z) => {
      if (P.bead(x, y, z) < 0.004) return [0.7, 0.62, 0.42, 1.5]; const d = P.value(x, y, z), q = at(x, y, z), [h, o] = hole(x, y, z), s = lines === 'none' ? 9 : slit(x, y, z); if (d < -wall * 0.45) return [...C.glow, 2.5]; if (d < -0.007) return [...C.glow, 2.32];
      if (q.limb.tusk) return [...C.line, 0.95]; if (h < 0.0085 && o) return h < 0.0015 ? [...C.star, 2.7] : [...C.line, 0.95]; if (s < thin * 1.75) return lines === 'light' && s < thin * 1.15 ? [...C.star, 2.45] : [...C.line, 0.95];
      if (leaf(x, y, z)) return [...C.line, 0.95];
      const e = 0.5 + 0.5 * noise(x * 2.3, y * 2.3, z * 2.3); return [...mix(C.body, C.shade, 0.2 + 0.8 * e), 1.46];
    },
  };
}
