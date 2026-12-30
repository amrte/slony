// An anatomical model: on one side the skin is taken off, and the ear with it, so that the muscles below can be seen.
// The muscles are laid out in the standing elephant, seen from the side: x forwards, y upwards, in the units of the workshop.
import { noise, rough } from './relief.js';
import { ALL } from './extras.js';
import { tinted } from './tint.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, L = Object.fromEntries(ALL.map((n, i) => [n, i])), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const FLESH = [{ meat: [0.36, 0.06, 0.045], tendon: [0.74, 0.66, 0.52], skin: [0.6, 0.36, 0.3], bone: [0.78, 0.7, 0.55], fat: [0.83, 0.6, 0.4] }];
/** name, course, half widths at the beginning, the middle and the end, fibres across, tendon at the beginning and at the end (share of its length), bulge. Those on top come first. */
const BODY = [
  ['trapezius', [[0.36, 1.72], [0.42, 1.45], [0.45, 1.2]], [0.4, 0.19, 0.035], 34, 0.05, 0.16, 0.02],
  ['brachiocephalicus', [[0.86, 1.36], [0.7, 1.12], [0.55, 0.82]], [0.07, 0.085, 0.045], 12, 0.06, 0.12, 0.026],
  ['sternocephalicus', [[0.9, 1.16], [0.78, 1.02], [0.68, 0.82]], [0.045, 0.06, 0.04], 8, 0.08, 0.12, 0.022],
  ['deltoideus', [[0.42, 1.26], [0.47, 1.06], [0.53, 0.84]], [0.045, 0.085, 0.03], 13, 0.12, 0.14, 0.03],
  ['triceps, lateral head', [[0.44, 0.98], [0.42, 0.82], [0.35, 0.64]], [0.045, 0.082, 0.03], 11, 0.08, 0.2, 0.03],
  ['triceps, long head', [[0.17, 1.26], [0.25, 0.98], [0.33, 0.64]], [0.05, 0.135, 0.035], 18, 0.08, 0.16, 0.036],
  ['infraspinatus', [[0.28, 1.5], [0.36, 1.22], [0.5, 0.96]], [0.07, 0.09, 0.03], 12, 0.05, 0.16, 0.024],
  ['supraspinatus', [[0.52, 1.46], [0.57, 1.2], [0.6, 0.94]], [0.05, 0.07, 0.035], 10, 0.05, 0.14, 0.024],
  ['gluteobiceps', [[-0.55, 1.5], [-0.55, 1.1], [-0.41, 0.66]], [0.07, 0.155, 0.045], 20, 0.1, 0.2, 0.034],
  ['gluteus medius', [[-0.2, 1.52], [-0.34, 1.38], [-0.46, 1.12]], [0.06, 0.13, 0.05], 16, 0.06, 0.12, 0.028],
  ['semitendinosus', [[-0.74, 1.36], [-0.7, 1.05], [-0.54, 0.66]], [0.045, 0.075, 0.035], 10, 0.1, 0.18, 0.028],
  ['semimembranosus', [[-0.82, 1.2], [-0.78, 0.98], [-0.63, 0.68]], [0.04, 0.07, 0.035], 9, 0.1, 0.16, 0.024],
  ['tensor fasciae latae', [[-0.27, 1.32], [-0.29, 1.08], [-0.31, 0.72]], [0.045, 0.08, 0.05], 10, 0.05, 0.42, 0.024],
  ['latissimus dorsi', [[-0.3, 1.56], [-0.02, 1.32], [0.24, 1.0]], [0.3, 0.2, 0.05], 26, 0.22, 0.06, 0.02],
  ...[0, 1, 2, 3, 4, 5].map((i) => [`serratus ventralis ${i + 1}`, [[0.24 - 0.095 * i, 0.69 + 0.028 * i], [0.25 - 0.078 * i, 0.79 + 0.03 * i], [0.27 - 0.055 * i, 0.9 + 0.028 * i]], [0.02, 0.042, 0.03], 6, 0.22, 0.05, 0.022]),
  ['pectoralis', [[0.66, 0.8], [0.45, 0.7], [0.16, 0.655]], [0.05, 0.075, 0.03], 12, 0.05, 0.14, 0.024],
  ['obliquus externus', [[0.12, 1.14], [-0.14, 0.96], [-0.42, 0.72]], [0.2, 0.27, 0.16], 34, 0.04, 0.3, 0.018],
  ['splenius', [[0.9, 1.6], [0.72, 1.46], [0.55, 1.28]], [0.13, 0.13, 0.08], 16, 0.08, 0.1, 0.02],
  ['omotransversarius', [[0.88, 1.36], [0.7, 1.24], [0.5, 1.06]], [0.06, 0.09, 0.05], 10, 0.08, 0.12, 0.02],
  ['gluteus superficialis', [[-0.42, 1.66], [-0.6, 1.5], [-0.76, 1.28]], [0.09, 0.12, 0.05], 14, 0.1, 0.12, 0.022],
  ['quadriceps', [[-0.22, 0.98], [-0.27, 0.82], [-0.33, 0.62]], [0.05, 0.09, 0.05], 11, 0.08, 0.16, 0.024],
  ['longissimus', [[0.1, 1.63], [-0.2, 1.62], [-0.52, 1.6]], [0.05, 0.075, 0.05], 9, 0.08, 0.14, 0.026],
  ['rectus abdominis', [[0.3, 0.6], [0, 0.585], [-0.32, 0.62]], [0.06, 0.09, 0.05], 10, 0.08, 0.1, 0.02],
];
// On the head: forwards and upwards from its middle, in head sizes
const HEAD = [
  ['frontalis', [[0.05, 0.42], [0.16, 0.3], [0.25, 0.16]], [0.12, 0.1, 0.06], 14, 0.12, 0.1, 0.014],
  ['levator proboscidis', [[0.2, 0.2], [0.33, 0.06], [0.5, -0.1]], [0.05, 0.095, 0.08], 14, 0.1, 0.02, 0.024],
  ['nasolabialis', [[0.17, -0.02], [0.3, -0.1], [0.46, -0.24]], [0.03, 0.055, 0.05], 9, 0.12, 0.04, 0.022],
  ['temporalis', [[-0.05, 0.27], [0.03, 0.12], [0.09, -0.05]], [0.15, 0.115, 0.035], 22, 0.03, 0.2, 0.026],
  ['masseter', [[0.13, -0.08], [0.06, -0.2], [-0.04, -0.32]], [0.05, 0.085, 0.055], 13, 0.12, 0.08, 0.03],
  ['auricularis, upper', [[0.0, 0.1], [-0.08, 0.12], [-0.16, 0.14]], [0.03, 0.045, 0.035], 7, 0.05, 0.1, 0.018],
  ['auricularis, lower', [[0.02, -0.08], [-0.07, -0.05], [-0.15, 0.0]], [0.025, 0.04, 0.03], 7, 0.05, 0.1, 0.018],
  ['buccinator', [[0.08, -0.26], [0.2, -0.26], [0.34, -0.27]], [0.04, 0.06, 0.035], 8, 0.06, 0.08, 0.018],
];
const prepared = (list) => list.map(([name, line, w, many, t0, t1, up]) => {
  const n = Math.max(4, many * 0.62);
  // A smooth course through the three places, with even steps
  const p = []; for (let i = 0; i <= 12; i++) { const t = i / 12, a = (1 - t) * (1 - 2 * t), b = 4 * t * (1 - t), c = t * (2 * t - 1); p.push([0, 1].map((k) => line[0][k] * a + line[1][k] * b + line[2][k] * c)); }
  const run = [0]; for (let i = 1; i < p.length; i++) run.push(run[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const most = Math.max(...w) + 0.01; return { name, p, run, long: run.at(-1), w, n, t0, t1, up, lo: [0, 1].map((k) => Math.min(...p.map((q) => q[k])) - most), hi: [0, 1].map((k) => Math.max(...p.map((q) => q[k])) + most), seed: name.length * 1.7 + line[0][0] * 9 };
});
const SETS = [prepared(BODY), prepared(HEAD)], spot = { t: 0, s: 0, m: null, u: 0 };
function lookUp(set, x, y) {
  for (const m of set) {
    if (x < m.lo[0] || y < m.lo[1] || x > m.hi[0] || y > m.hi[1]) continue;
    let best = 1e9, t = 0, s = 0; for (let i = 0; i < m.p.length - 1; i++) { const [ax, ay] = m.p[i], [bx, by] = m.p[i + 1], ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey, raw = ((x - ax) * ex + (y - ay) * ey) / l, h = i === 0 ? Math.min(1, raw) : i === m.p.length - 2 ? Math.max(0, raw) : clamp(raw), dx = x - ax - ex * h, dy = y - ay - ey * h, d = dx * dx + dy * dy; if (d < best) { best = d; t = (m.run[i] + (m.run[i + 1] - m.run[i]) * h) / m.long; s = (ex * dy - ey * dx) / Math.sqrt(l); } }
    if (t < -0.02 || t > 1.02) continue; const T = clamp(t), w = m.w[0] * (1 - T) * (1 - 2 * T) + m.w[1] * 4 * T * (1 - T) + m.w[2] * T * (2 * T - 1), W = Math.max(0.012, w); if (Math.abs(s) > W) continue; spot.m = m; spot.t = T; spot.u = s / W; spot.s = W - Math.abs(s); return spot;
  }
  return null;
}
/** Bundles of fibres: how high, and how light. n fibres lie across, `along` runs with them. */
const fibre = (across, along, seed) => { const a = across + 0.35 * noise(along * 2.2, across * 0.35, seed), c = Math.abs((((a % 1) + 1) % 1) - 0.5) * 2; return [1 - c * c * c, 0.55 + 0.9 * (noise(Math.floor(a) * 3.1 + seed, along * 3.4, seed * 2.3) - 0.5) + 0.35 * (noise(a * 5.5, along * 7, seed + 4) - 0.5)]; };

/** P: with both ears. N: the same elephant with tiny ears, for the side without skin. */
export function anatomy(P, N, at, { size = 0.5, of = null, inks, set = {} }) {
  const { meat: MEAT, tendon: TENDON, skin: FASCIA, bone: BONE, fat: FAT } = tinted(FLESH[0], inks), DARK = MEAT.map((v) => v * 0.45), PALE = MEAT.map((v) => Math.min(1, v * 1.5 + 0.09)), swell = 0.3 + 1.4 * (set.relief ?? 0.5), cords = 2 * (set.tendons ?? 0.5);
  const edge = size > 0.5 ? -(size - 0.5) * 2.4 : (0.5 - size) * 0.7, thick = 0.024, { c, l, h, w } = N.core, H = N.heads[0], out = { up: 0, c: FASCIA, w: 0.3 };
  const rest = (x, y, z) => { const q = N.back([x, y, z]); return [((q[0] - c[0]) / l) * 0.78, ((q[1] - c[1]) / h) * 0.513 + 1.15, ((q[2] - c[2]) / w) * 0.5]; };
  const eyes = P.eyes;
  const give = (up, colour, shine) => { out.up = up; out.c = colour; out.w = shine; return out; };
  const one = (hit) => {
    const { m, t, u } = hit, n = m.n, [f, tone] = fibre(((u + 1) / 2) * n, t * m.long * 9, m.seed), a = cords < 0.05 ? 0 : ramp(m.t0 * 1.15 * cords, m.t0 * 0.45 * cords, t + 0.05 * (noise(u * n * 0.8, m.seed, 1) - 0.5)), b = cords < 0.05 ? 0 : ramp(1 - m.t1 * 1.2 * cords, 1 - m.t1 * 0.45 * cords, t + 0.08 * (noise(u * n * 0.8, m.seed, 7) - 0.5)), sinew = Math.max(a, b), body = Math.sqrt(Math.max(0, 1 - u * u)), belly = 0.35 + 0.65 * Math.sin(Math.PI * clamp(0.12 + 0.76 * t));
    const bars = m.name === 'rectus abdominis' ? ramp(0.045, 0.02, Math.abs((((t * 5) % 1) + 1) % 1 - 0.5) * 0.2) : 0;
    const red = mix(mix(DARK, MEAT, clamp(tone * 1.15)), PALE, clamp(tone - 0.72) * 1.6), col = mix(red.map((v) => v * (0.42 + 0.68 * f) * (0.6 + 0.4 * ramp(0, 0.3, 1 - Math.abs(u)))), TENDON.map((v) => v * (0.72 + 0.3 * f)), Math.max(sinew * 0.92, bars));
    return give(swell * m.up * body * belly * (1 - 0.35 * sinew) + 0.0042 * f * (1 - 0.6 * sinew), col, 1.29 + 0.08 * sinew);
  };
  const flesh = (q, x, y, z) => {
    const part = q.limb.part;
    for (const e of eyes) { const d = Math.hypot(x - e.c[0], y - e.c[1], z - e.c[2]); if (d < e.r * 3) { const [f, tone] = fibre(d / 0.014, Math.atan2(y - e.c[1], x - e.c[0]) * 0.5, 3); return give(0.012 * Math.sin(Math.PI * clamp((d - e.r) / (e.r * 2))) + 0.0022 * f, mix(DARK, MEAT, clamp(tone * 1.2)).map((v) => v * (0.55 + 0.45 * f)), 1.35); } }
    if (part === L.trunk) {
      // Long bundles on top, oblique ones wound around the lower side, and fine rings that hold them
      const T = (((q.T + 0.5) % 1) + 1) % 1 - 0.5, a = Math.abs(T), low = ramp(0.2, 0.24, a), k = 1 - low, bundle = fibre(T * 26, q.S * 8, 5), sash = fibre(q.V * 17 - a * 22, a * 6, 9), ring = Math.abs((((q.S / 0.034) % 1) + 1) % 1 - 0.5) * 2, f = bundle[0] * k + sash[0] * low, tone = bundle[1] * k + sash[1] * low, big = Math.abs((((T * 7 + 0.5) % 1) + 1) % 1 - 0.5) * 2, groove = ramp(0.86, 1, big) * k;
      return give(0.009 * (1 - groove) + 0.0035 * f - 0.002 * ramp(0.8, 1, ring) - 0.006 * ramp(0.02, 0, Math.abs(a - 0.22)), mix(mix(DARK, MEAT, clamp(tone * 1.15)).map((v) => v * (0.5 + 0.5 * f)), TENDON, 0.3 * ramp(0.82, 1, ring) + 0.45 * groove), 1.35);
    }
    if (part === L.tail) { const g = fibre(q.T * 7, q.S * 6, 4); return give(0.004 * g[0], mix(DARK, MEAT, clamp(g[1])), 1.3); }
    const [X, Y] = rest(x, y, z);
    const down = q.limb.long - q.S; if (part === L.legs && down > 0.3 + 0.06 * (noise(q.T * 4, q.limb.id, 5) - 0.5)) {
      // Below the elbow and the knee: slim bellies that end in long tendons
      const s = clamp((down - 0.27) / Math.max(0.1, q.limb.long - 0.42)), n = 7, u = q.T * n + 0.25 * Math.sin(q.S * 5), i = Math.floor(u), v = (u - i) * 2 - 1, end = 0.34 + 0.34 * noise(i * 3.3, q.limb.id, 2), sinew = ramp(end - 0.08, end + 0.14, s), slim = 1 - 0.55 * sinew, inside = Math.abs(v) < slim, [f, tone] = fibre((v + 1) * 2.4, q.S * 9, i + q.limb.id * 7), body = inside ? Math.sqrt(1 - (v / slim) ** 2) : 0;
      if (!inside) return give(-0.004, FASCIA.map((k) => k * 0.62), 1.25); const red = mix(mix(DARK, MEAT, clamp(tone * 1.15)), PALE, clamp(tone - 0.72) * 1.6).map((k) => k * (0.5 + 0.5 * f)); return give((0.024 - 0.008 * sinew) * body + 0.002 * f, mix(red, TENDON.map((k) => k * (0.72 + 0.3 * f)), sinew * 0.95), 1.32);
    }
    if (part === L.head || part === L.ears || (H && X > 0.62 && Math.hypot(x - H.c[0], y - H.c[1]) < 0.4 * H.s)) { const S = H.s, a = ((x - H.c[0]) * H.fwd[0] + (z - H.c[2]) * H.fwd[2]) / S, b = (y - H.c[1]) / S, hit = lookUp(SETS[1], a, b); if (hit) return one(hit); if (part === L.head) { const g = noise(x * 14, y * 14, z * 14); return b > 0.2 ? give(-0.002, BONE.map((k) => k * (0.78 + 0.3 * g)), 1.25) : give(-0.004, FASCIA.map((k) => k * (0.6 + 0.4 * g)), 1.3); } }
    const hit = lookUp(SETS[0], X, Y); if (hit) return one(hit);
    if (of && q.limb.long) {
      // Other animals: where the map of the elephant ends, long muscles run along the body, one beginning beside the end of the other
      const u = q.T * 10 + q.S * 1.1, i = Math.floor(u), v = (u - i) * 2 - 1, span = 0.62, g = q.S / span + noise(i * 2.7, q.limb.id, 4) * 1.5, t = g - Math.floor(g), wide = 0.35 + 0.65 * Math.sin(Math.PI * clamp(0.1 + 0.8 * t)), inside = Math.abs(v) < wide, sinew = Math.max(ramp(0.13, 0.04, t), ramp(0.85, 0.96, t)), [f, tone] = fibre((v + 1) * 2.6, q.S * 9, i * 1.9 + Math.floor(g) * 5);
      if (inside) return give(0.022 * Math.sqrt(1 - (v / wide) ** 2) * (0.4 + 0.6 * wide) + 0.0042 * f, mix(mix(mix(DARK, MEAT, clamp(tone * 1.15)), PALE, clamp(tone - 0.72) * 1.6).map((k) => k * (0.42 + 0.68 * f)), TENDON.map((k) => k * (0.72 + 0.3 * f)), sinew * 0.9), 1.3); return give(-0.003, FASCIA.map((k) => k * 0.7), 1.3);
    }
    // Between the muscles: ribs with thin muscle in between, or a white sheet of connective tissue
    if (X > -0.36 && X < 0.3 && Y > 0.74 && Y < 1.5) { const r = (X + 0.13 * (Y - 1.1) ** 2 - 0.06 * Y) / 0.082, d = Math.abs(r - Math.round(r)) * 0.082, on = ramp(0.03, 0.022, d); const g = fibre(Y * 40 + X * 30, X * 9, 2); return give(0.012 * Math.sqrt(on) - 0.006, mix(mix(DARK, MEAT, clamp(g[1])).map((v) => v * (0.5 + 0.4 * g[0])), BONE.map((v) => v * (0.8 + 0.25 * noise(X * 40, Y * 12, 1))), on), 1.3); }
    const g = noise(x * 9, y * 22, z * 9); return give(-0.003, mix(FASCIA, TENDON, 0.25 + 0.5 * g).map((v) => v * 0.85), 1.35);
  };
  const side = (x, y, z) => { const r = rest(x, y, z); const q = at(x, y, z); return Math.min(r[2] - edge + 0.012 * (noise(x * 5, y * 5, 1) - 0.5), (q.limb.part === L.legs ? q.S : y) - 0.125 - 0.012 * noise(x * 9, z * 9, 3)); };
  return {
    pad: 0.05, free: false,
    value: (x, y, z) => {
      const d = P.value(x, y, z), n = N.value(x, y, z); if (Math.min(d, n) > 0.06) return Math.min(d, n) - 0.04; const s = side(x, y, z); if (s < -0.012) return d; const bead = P.bead(x, y, z);
      const cut = ramp(0, 0.007, s); if (cut <= 0) return d; const q = at(x, y, z); if (q.limb.tusk && n < 0.02) return n; const k = n > -0.09 ? flesh(q, x, y, z).up : 0, m = n + thick - k; return Math.min(d + (m - d) * cut, bead);
    },
    tint: (x, y, z) => {
      const s = side(x, y, z), bead = P.bead(x, y, z); if (s < 0.0005) return P.tint(x, y, z); if (bead < 0.004) return [0.02, 0.012, 0.01, 1.5]; const q = at(x, y, z); if (q.limb.tusk) return [0.8, 0.72, 0.56, 1.35]; if (s < 0.0095) return [...FAT.map((v) => v * (0.8 + 0.3 * noise(x * 60, y * 60, z * 60))), 1.3]; const f = flesh(q, x, y, z); return [...f.c, f.w];
    },
  };
}
