// A formula that somebody typed becomes an elephant. The text is read by a small parser of its own and never run as code.
import { ALL } from './extras.js';
import { lin, tinted } from './tint.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, L = Object.fromEntries(ALL.map((n, i) => [n, i])), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// ---- Reading ----
const ONE = { sin: Math.sin, cos: Math.cos, tan: Math.tan, cot: (v) => 1 / Math.tan(v), sec: (v) => 1 / Math.cos(v), csc: (v) => 1 / Math.sin(v), asin: Math.asin, acos: Math.acos, atan: Math.atan, arcsin: Math.asin, arccos: Math.acos, arctan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, exp: Math.exp, ln: Math.log, log: Math.log10, lg: Math.log10, sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs, sign: Math.sign, sgn: Math.sign, floor: Math.floor, ceil: Math.ceil, round: Math.round, frac: (v) => v - Math.floor(v), saw: (v) => 2 * (v / TAU - Math.floor(v / TAU + 0.5)), tri: (v) => (2 / Math.PI) * Math.asin(Math.sin(v)), sq: (v) => Math.sign(Math.sin(v)) };
const MORE = { min: Math.min, max: Math.max, mod: (a, b) => a - b * Math.floor(a / b), pow: Math.pow, atan2: Math.atan2 };
const FIXED = { pi: Math.PI, 'π': Math.PI, tau: TAU, e: Math.E, phi: (1 + Math.sqrt(5)) / 2 }, OPEN = ['x', 'y', 'z', 'r', 't'], NAMES = [...Object.keys(ONE), ...Object.keys(MORE), ...Object.keys(FIXED), ...OPEN].sort((a, b) => b.length - a.length);
const SMALL = { '⁰': 0, '¹': 1, '²': 2, '³': 3, '⁴': 4, '⁵': 5, '⁶': 6, '⁷': 7, '⁸': 8, '⁹': 9 };

function words(text) {
  const out = []; let i = 0; while (i < text.length) {
    const c = text[i]; if (/\s/.test(c)) { i++; continue; }
    const num = /^(\d+(\.\d*)?|\.\d+)(e[+-]?\d+(?![a-z(]))?/.exec(text.slice(i)); if (num) { out.push({ n: +num[0], at: i }); i += num[0].length; continue; }
    if (/[a-zπ]/.test(c)) { const w = NAMES.find((n) => text.startsWith(n, i)); if (!w) { const bad = /^[a-z]+/.exec(text.slice(i))[0]; throw new Error(`I do not know “${bad}”. Use x, y, z, t for time, numbers, and functions like sin, cos, sqrt, abs or exp.`); } out.push({ w, at: i }); i += w.length; continue; }
    if ('+-*/^(),|'.includes(c)) { out.push({ s: c, at: i }); i++; continue; }
    throw new Error(`I cannot read the sign “${c}”.`);
  } return out;
}
/** Turns a text such as "f(x) = 2 sin(x)^2" into { f(x, y, z), uses, text }. Throws an Error with a sentence that can be shown. */
export function parse(input) {
  let text = String(input ?? '').toLowerCase().slice(0, 240).replace(/[−–]/g, '-').replace(/[·×⋅]/g, '*').replace(/[÷:]/g, '/').replace(/√/g, 'sqrt').replace(/[[{]/g, '(').replace(/[\]}]/g, ')').replace(/\*\*/g, '^').replace(/(\d),(\d)/g, (m, a, b, i, all) => (/(min|max|mod|pow|atan2)\([^()]*$/.test(all.slice(0, i)) ? m : `${a}.${b}`)).replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => `^${[...m].map((c) => SMALL[c]).join('')}`).trim();
  text = text.replace(/^\s*(f\s*\([xyz,\s]*\)|[fyz])\s*=\s*/, '').replace(/=\s*0\s*$/, ''); if (!text.trim()) throw new Error('Type a formula, for example sin(x).'); if (text.includes('=')) { const [a, b, c] = text.split('='); if (c !== undefined) throw new Error('One “=” is enough.'); text = `(${a})-(${b})`; }
  const list = words(text), uses = new Set(); let i = 0, bars = 0, deep = 0; const see = () => list[i], is = (s) => list[i]?.s === s, wrong = () => new Error(list[i] ? `Something is missing before “${text.slice(list[i].at, list[i].at + 6)}”.` : 'The formula stops too early.'), need = (s) => { if (!is(s)) throw new Error(s === ')' ? 'A closing bracket is missing.' : s === '|' ? 'The second | is missing.' : wrong().message); i++; };
  const starts = () => { const t = see(); return t && (t.n !== undefined || t.w || t.s === '(' || (t.s === '|' && !bars)); };
  const sum = () => { if (++deep > 60) throw new Error('That is nested too deeply.'); let a = product(); while (is('+') || is('-')) { const minus = is('-'); i++; const p = a, q = product(); a = minus ? (v) => p(v) - q(v) : (v) => p(v) + q(v); } deep--; return a; };
  const product = () => { let a = signed(); for (;;) { if (is('*')) { i++; const p = a, q = signed(); a = (v) => p(v) * q(v); } else if (is('/')) { i++; const p = a, q = signed(); a = (v) => p(v) / q(v); } else if (starts()) { const p = a, q = power(); a = (v) => p(v) * q(v); } else return a; } };
  const signed = () => { if (is('-')) { i++; const p = signed(); return (v) => -p(v); } if (is('+')) { i++; return signed(); } return power(); };
  // A power of a negative number has a value only for whole and for odd roots: (-8)^(1/3) is -2
  const lift = (a, b) => { if (a >= 0 || Number.isInteger(b)) return a ** b; const n = Math.round(1 / b); return Math.abs(1 / b - n) < 1e-9 && n % 2 ? -((-a) ** b) : a ** b; };
  const power = () => { const a = atom(); if (!is('^')) return a; i++; const b = signed(); return (v) => lift(a(v), b(v)); };
  const atom = () => {
    const t = see(); if (!t) throw wrong(); if (t.n !== undefined) { i++; return () => t.n; } if (is('(')) { i++; const keep = bars; bars = 0; const a = sum(); need(')'); bars = keep; return a; } if (is('|')) { i++; bars++; const a = sum(); need('|'); bars--; return (v) => Math.abs(a(v)); }
    if (!t.w) throw wrong(); i++; if (OPEN.includes(t.w)) { uses.add(t.w); const k = OPEN.indexOf(t.w); return (v) => v[k]; } if (t.w in FIXED) return () => FIXED[t.w];
    if (t.w in MORE) { need('('); const args = [sum()]; while (is(',')) { i++; args.push(sum()); } need(')'); if (args.length < 2) throw new Error(`${t.w} needs two values, for example ${t.w}(x, 1).`); const g = MORE[t.w]; return (v) => g(...args.map((a) => a(v))); }
    // sin^2(x) is the square of sin(x); "sin x" works without brackets
    let up = null; if (is('^')) { i++; up = see()?.s === '-' ? (i++, ((p) => (v) => -p(v))(atom())) : atom(); } const inner = is('(') || is('|') ? atom() : (() => { if (!starts()) throw new Error(`What should ${t.w} be taken of? For example ${t.w}(x).`); let a = power(); while (starts() && !(see().w in ONE) && !(see().w in MORE)) { const p = a, q = power(); a = (v) => p(v) * q(v); } return a; })(), g = ONE[t.w]; return up ? (v) => lift(g(inner(v)), up(v)) : (v) => g(inner(v));
  };
  const all = sum(); if (i < list.length) throw is(')') ? new Error('There is one closing bracket too many.') : wrong(); const v = [0, 0, 0, 0, 0];
  return { text, uses, /** Sets the time, which goes round from 0 to 2π. */ at(t) { v[4] = t; return this; }, f: (x, y = 0, z = 0) => { v[0] = x; v[1] = y; v[2] = z; v[3] = Math.sqrt(x * x + y * y + z * z); return all(v); } };
}
export const read = (text) => { try { return { ...parse(text), error: null }; } catch (e) { return { error: e.message }; } };

// ---- Ways in which a formula can shape an elephant, with examples to begin with ----
export const WAYS = { layers: 'It is cut into layers along the graph', lathe: 'Trunk, legs and body swell and shrink with it', relief: 'Hills and valleys on its sides', space: 'Everything that solves f = 0' };
export const EXAMPLES = {
  layers: [['Wave', 'sin(x)', 8], ['Square wave', 'sin(x) + sin(3x)/3 + sin(5x)/5', 7], ['Roof', '|x|', 3], ['Parabola', 'x²', 2.5], ['Bell', 'e^(-x²)', 3], ['Echo', 'sin(x)/x', 18], ['Tangent', 'tan(x)', 6], ['Stairs', 'floor(x)', 5], ['Growing wave', 'x sin(x)', 14], ['Travelling wave', 'sin(x - t)', 8], ['Swinging string', 'sin(x) cos(t)', 8]],
  lathe: [['Beads', 'cos(x)', 14], ['Bubbles', '|sin(x)|', 9], ['Fir tree', 'saw(x)', 13], ['Two waves', 'sin(x) + sin(1.6x)', 16], ['Heartbeat', 'sin(x)^9 - sin(x+0.7)^9/2', 9], ['Swallowing', 'e^(3 cos(x - t))', 6], ['Breathing', 'cos(x) sin(t)', 14]],
  relief: [['Rings', 'sin(x²+y²)', 4.4], ['Egg box', 'sin(x) cos(y)', 9], ['Crossing waves', 'sin(xy)', 4.6], ['Pinwheel', 'sin(6 atan2(y,x) + 3 sqrt(x²+y²))', 5], ['Checks', 'sq(x) sq(y)', 9], ['Drop in the water', 'sin(3 sqrt(x²+y²) - t)', 5], ['Turning pinwheel', 'sin(5 atan2(y,x) + 2 sqrt(x²+y²) - t)', 5]],
  space: [['Gyroid', 'sin(x)cos(y) + sin(y)cos(z) + sin(z)cos(x)', 21], ['Cubes', 'cos(x) + cos(y) + cos(z)', 19], ['Shells', 'sin(r)', 22], ['Pillars', 'sin(x) sin(z) + sin(y)/3', 20], ['Waves', 'sin(x) + sin(y+z)', 20], ['Drifting gyroid', 'sin(x-t)cos(y) + sin(y)cos(z) + sin(z)cos(x-t)', 21], ['Growing shells', 'sin(r - t)', 22]],
};
export const INKS = [{ one: '#f2e3c6', two: '#1d6a72', line: '#e2572b' }, { one: '#ffd45c', two: '#c2255c', line: '#fff8e7' }, { one: '#e6ebef', two: '#34507a', line: '#f0a202' }, { one: '#d9b48a', two: '#5a3420', line: '#f5e9d6' }].map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, lin(v)])));
export const START = { text: 'sin(x)', way: 'layers', zoom: 8 };

/** The formula with its values brought to the space from -1 to 1. Rare extremes, as next to a pole, are cut off. */
export function level(p, zoom, shift, flat, now = 0) {
  // A formula with time in it is measured over its whole round, so that nothing jumps while it moves
  const all = [], moves = p.uses.has('t'); for (let i = 0; i < 1400; i++) { if (moves) p.at(((i * 0.5698403) % 1) * TAU); const x = ((i + 0.5) / 700 - 1 + shift) * zoom, y = flat ? 0 : (((i * 0.6180339) % 1) * 2 - 1) * zoom * 0.7, z = flat ? 0 : (((i * 0.7548776) % 1) * 2 - 1) * zoom * 0.35, v = p.f(x, y, z); if (Number.isFinite(v)) all.push(v); }
  if (moves) p.at(now); if (!all.length) return { low: -1, high: 1, empty: true, n: () => 0 }; all.sort((a, b) => a - b); const cut = Math.floor(all.length * 0.03); let low = all[cut], high = all[all.length - 1 - cut]; const full = all.at(-1) - all[0]; if (full < 4 * (high - low)) (low = all[0]), (high = all.at(-1)); if (high - low < 1e-9) (low -= 1), (high += 1); const mid = (low + high) / 2, half = (high - low) / 2;
  return { low, high, n: (x, y = 0, z = 0) => { const v = p.f(x, y, z); return Number.isFinite(v) ? clamp((v - mid) / half, -1, 1) : 0; } };
}

export function formula(P, at, { size = 0.5, seed = 0, inks, set = {} }) {
  const C = tinted(INKS[seed % 4], inks), got = read(set.text ?? START.text), p = (got.error ? parse(START.text) : got).at(set.t ?? 0), way = set.way ?? START.way, zoom = set.zoom ?? START.zoom, shift = set.shift ?? 0, much = set.much ?? 0.5, round = way === 'layers' || way === 'lathe';
  const long = (P.hi[0] - P.lo[0]) / 2, mx = (P.hi[0] + P.lo[0]) / 2, my = P.hi[1] / 2, k = zoom / long, { n } = level(p, zoom, shift, round, set.t ?? 0), EYE = [0.012, 0.012, 0.015, 1.5], IVORY = [0.86, 0.8, 0.66, 1.4], e = 0.012;
  const eyes = (x, y, z) => P.eyes.reduce((s, o) => Math.min(s, Math.hypot(x - o.c[0], y - o.c[1], z - o.c[2]) - o.r), 9);
  // Folds of an ear can stand out so far that they look like the body: they still belong to the ear
  const isEar = (l) => Boolean(l.sheet), ears = (q, x, y, z) => q.limb.sheet || (q.other?.sheet && at.between(x, y, z, isEar, 0.34) > 0);
  /** Bands of colour by height, with fine lines between them. steep: how fast the value changes in space; lines too close to print are left out. */
  const bands = Math.round(3 + 9 * (1 - size)), paint = (v, steep) => { const t = ((v + 1) / 2) * bands * 0.999, i = Math.floor(t), side = Math.round(t), one = 2 / bands / Math.max(0.05, steep); return Math.abs(v) / Math.max(0.05, steep) < 0.0085 || (side > 0 && side < bands && one > 0.034 && Math.abs(t - side) * one < 0.0075) ? [...C.line, 1.32] : [...mix(C.two, C.one, clamp(i / (bands - 1))), 1.3]; };
  if (way === 'layers') {
    const h = 0.045 + 0.1 * size, A = 0.02 + 0.62 * much, step = 0.024, wire = 0.014;
    /** Where a point lies above or below the graph, and how steep the graph is there. */
    const above = (x, y) => { const X = (x - mx) * k + shift * zoom, a = A * n(X), b = A * n(X + e * k); return [y - my - a, 1 / Math.sqrt(1 + ((b - a) / e) ** 2)]; };
    const part = (x, y) => { const [w, c] = above(x, y), t = w / h, i = Math.floor(t); return { odd: ((i % 2) + 2) % 2, edge: Math.min(t - i, i + 1 - t) * h * c, graph: Math.abs(w) * c }; };
    return { pad: 0.03,
      value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (d > 0.04) return Math.min(d, eye); const q = at(x, y, z); if (q.limb.tusk) return Math.min(d, eye); const o = part(x, y), ear = ears(q, x, y, z), thin = ear ? 0.5 : clamp((q.R || 0.1) / 0.12, 0.4, 1), calm = ramp(0.004, 0.05, eyes(x, y, z)), high = ramp(-0.002, 0.007, o.edge); return Math.min(d + (ear ? (o.odd ? 0 : -0.012 * high) : step * thin * calm * (o.odd ? high : 0) * ramp(0.01, 0.05, y)) - 0.02 * thin * calm * ramp(wire, wire * 0.45, o.graph), eye); },
      tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return EYE; if (at(x, y, z).limb.tusk) return IVORY; const o = part(x, y); return o.graph < wire ? [...C.line, 1.4] : [...(o.odd ? C.two : C.one), 1.3]; } };
  }
  if (way === 'lathe') {
    const place = (q) => (q.limb.sheet ? n((Math.hypot(q.U, q.V) / 0.55 - 0.5 + shift) * zoom) : n(((2 * q.S) / q.limb.long - 1 + shift) * zoom));
    return { pad: 0.14,
      value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (d > 0.2) return Math.min(d - 0.14, eye); const q = at(x, y, z); if (q.limb.tusk) return Math.min(d, eye); const v = place(q), R = Math.min(q.R || 0.1, 0.34), bend = ears(q, x, y, z) ? 0.012 * much * (1 + v) : much * R * (v > 0 ? 0.55 : 0.8) * v * ramp(0, 0.09, q.seam) * ramp(0.02, 0.1, eyes(x, y, z)); return Math.min(d - bend, eye); },
      tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return EYE; const q = at(x, y, z); if (q.limb.tusk) return IVORY; const v = place(q), w = q.limb.sheet ? place({ ...q, U: q.U * (1 + e / (Math.hypot(q.U, q.V) || 1)), V: q.V * (1 + e / (Math.hypot(q.U, q.V) || 1)) }) : place({ ...q, S: q.S + e }); return paint(v, Math.abs(w - v) / e); } };
  }
  const X = (x) => (x - mx) * k + shift * zoom, Y = (y) => (y - my) * k, Z = (z) => z * k;
  if (way === 'relief') {
    const hill = (x, y, z) => n(X(x), Y(y), Z(z));
    return { pad: 0.09,
      value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (d > 0.13) return Math.min(d - 0.09, eye); const q = at(x, y, z); if (q.limb.tusk) return Math.min(d, eye); const v = hill(x, y, z), ear = ears(q, x, y, z), thin = clamp((q.R || 0.1) / 0.09, 0.35, 1); return Math.min(d - (ear ? 0.016 * much * (1 + v) : 0.1 * much * thin * (v > 0 ? v : v * (0.35 + 0.65 * ramp(0.08, 0.2, q.R || 0.1)))) * ramp(0.004, 0.08, eyes(x, y, z)) * ramp(-0.25, -0.06, d), eye); },
      tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return EYE; if (at(x, y, z).limb.tusk) return IVORY; const v = hill(x, y, z); return paint(v, Math.hypot(hill(x + e, y, z) - v, hill(x, y + e, z) - v) / e); } };
  }
  // All points where the formula is 0, as a wall, held together by a core
  const wall = 0.018 + 0.05 * size, core = 0.03 + 0.3 * (1 - much), s = 0.02; let lx = 1e9, ly = 0, lz = 0, lg = 0; const g = (x, y, z) => { if (x === lx && y === ly && z === lz) return lg; lx = x; ly = y; lz = z; const a = X(x), b = Y(y), c = Z(z), o = p.f(a, b, c); if (!Number.isFinite(o)) return (lg = 9); const gx = (p.f(a + s, b, c) - o) / s, gy = (p.f(a, b + s, c) - o) / s, gz = (p.f(a, b, c + s) - o) / s, m = Math.hypot(gx, gy, gz); return (lg = Number.isFinite(m) ? clamp(o / Math.max(0.3, m) / k, -9, 9) : 9); };
  return { pad: 0.01,
    value: (x, y, z) => { const d = P.value(x, y, z), eye = P.bead(x, y, z); if (d > 0.04) return Math.min(d, eye); const q = at(x, y, z); if (q.limb.tusk) return Math.min(d, eye); const t = wall * (y < 0.4 * P.hi[1] ? 1.25 : 1), v = Math.min(Math.abs(g(x, y, z)) - t / 2, d + (ears(q, x, y, z) ? 0.004 : Math.min(core, (q.R || 0.1) * (0.7 - 0.25 * much))), y - 0.04, eyes(x, y, z) - 0.02); return Math.min(Math.max(d, v), eye); },
    tint: (x, y, z) => { if (P.bead(x, y, z) < 0.004) return EYE; if (at(x, y, z).limb.tusk) return IVORY; const v = g(x, y, z); return P.value(x, y, z) > -0.0065 && Math.abs(v) < wall * 0.7 ? [...C.line, 1.36] : [...(v > 0 ? C.one : C.two), 1.3]; } };
}
