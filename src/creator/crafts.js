// Made by hand: what a knitter, a basket maker, an enameller or a gold lacquer master would do with this elephant.
// P is the finished elephant (value, tint, box, feet, head), at(x, y, z) tells where on which limb a point lies.
import { noise, rough, cells, near, hash } from './relief.js';
import { ALL } from './extras.js';
import { tinted } from './tint.js';
import { anatomy } from './anatomy.js';
import { oneLine, frost } from './threads.js';
import { furry, FURS } from './fur.js';
import { starlamp } from './starlamp.js';
import { puppet } from './puppet.js';
import { fourier } from './fourier.js';
import { formula } from './formula.js';
import { minimal, prisms, chladni, filled } from './geometry.js';
import { inlay } from './inlay.js';
import { popup } from './popup.js';
import { fractal } from './fractal.js';
import { cats, CATS } from './cats.js';
import { balls, kagome, tiles } from './tilings.js';
import { sunflower, optics, dome } from './patterns.js';
import { vincent, gustav, piet, hokusai } from './painters.js';
import { radiolarian, beads, quilled } from './pieces.js';
import { coral, tree, lace, lamp, ferro } from './grown.js';

const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ramp = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, L = Object.fromEntries(ALL.map((n, i) => [n, i]));
const lin = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dim = (a, k, w = 0) => [a[0] * k, a[1] * k, a[2] * k, w];
const seg = (px, py, pz, ax, ay, az, bx, by, bz) => { const ex = bx - ax, ey = by - ay, ez = bz - az, wx = px - ax, wy = py - ay, wz = pz - az, t = clamp((wx * ex + wy * ey + wz * ez) / (ex * ex + ey * ey + ez * ez)); return [Math.hypot(wx - ex * t, wy - ey * t, wz - ez * t), t]; };
/** How many stitches go around: the same over a stretch, and then a few more or fewer, as one increases when knitting. */
const around = (R, w, by = 2) => { const n = (TAU * R) / w, k = Math.round(Math.log(Math.max(n, 6) / 6) / Math.log(1.32)); return Math.max(by, by * Math.round((6 * 1.32 ** k) / by)); };

export const CRAFTS = {
  formula: { group: 'geometry', name: 'Your own formula', slide: ['Fine', 'Broad'], looks: ['Ivory and petrol', 'Yellow and berry', 'Paper and ink', 'Walnut'], tell: 'Type any formula: the elephant follows it. x runs from the tail to the trunk, y from the feet to the head, z from side to side.' },
  fourier: { group: 'geometry', name: 'Turning circles', slide: ['Thin layers', 'Thick layers'], looks: ['Walnut and maple', 'Sunrise', 'Sea', 'Graphite'], tell: '“With four parameters I can fit an elephant, and with five I can make him wiggle his trunk,” said John von Neumann. Every layer is one line drawn by turning circles: two circles outside, all of them in the middle.' },
  minimal: { group: 'geometry', name: 'Endless surface', slide: ['Small cells', 'Large cells'], looks: ['Cream and petrol', 'White and red', 'Yellow and violet', 'Black and gold'], tell: 'One equation of sines and cosines fills the elephant. The surface divides the space into two mazes that never meet: one for each colour. Inside, the waves carry each other; under the belly and the trunk a printer may need supports.' },
  prisms: { group: 'geometry', name: 'Twisted prisms', slide: ['Shallow', 'Deep'], looks: ['Red and ivory', 'Lagoon', 'Brass', 'Steel'], tell: 'Trunk, legs and body become polygons that turn as they go, like the columns of a cathedral.' },
  chladni: { group: 'geometry', name: 'Figures of sound', slide: ['Fine lines', 'Broad lines'], looks: ['Steel plate', 'Violin wood', 'Blue plate', 'Red sand'], tell: 'Sand on a plate that sounds gathers where the plate rests. Ernst Chladni showed it in 1787. Here two waves cross on the skin of the elephant.' },
  filled: { group: 'geometry', name: 'Solids without gaps', slide: ['Small solids', 'Large solids'], looks: ['Garnet', 'Ice', 'Basalt', 'Sherbet'], tell: 'Only few solids fill space without leaving a gap. Bees, bubbles and basalt found them by themselves.' },
  fractal: { group: 'geometry', name: 'Endless cubes and pyramids', slide: ['Small figures', 'Large figures'], looks: ['Night and gold', 'Sandstone', 'Glacier', 'Neon'], tell: 'Every cube has square holes through it, and so has every smaller cube around the holes, and so on for ever. Karl Menger thought of this sponge in 1926. Cut it across its corner and stars appear. The pyramids come from Wacław Sierpiński’s triangle of 1915.' },
  balls: { group: 'geometry', name: 'Balls in balls', slide: ['Small balls', 'Large balls'], looks: ['Circus', 'Sea foam', 'Wood', 'Sweets'], tell: 'First the largest ball that fits, then the largest one for the gaps that are left, and so on, down to the smallest. Cut it open to see how it goes on inside.' },
  tiles: { group: 'geometry', name: 'Tiles that never repeat', slide: ['Small tiles', 'Large tiles'], looks: ['Lisbon', 'Terracotta', 'Moss', 'Marble'], tell: 'Only two kinds of tile cover the skin without a gap, and yet the pattern never repeats. Roger Penrose found it in 1974.' },
  sunflower: { group: 'geometry', name: 'Golden angle', slide: ['Small seeds', 'Large seeds'], looks: ['Sunflower', 'Cactus', 'Porcelain', 'Rose'], tell: 'Every seed is turned by 137.5 degrees against the one before, as in a sunflower. No other angle fills the skin so evenly: move the slider for the angle and watch the spirals fall apart into rows.' },
  optics: { group: 'geometry', name: 'Op art', slide: ['Small fields', 'Large fields'], looks: ['Black and white', 'Blue and yellow', 'Lagoon', 'Violet'], tell: 'Squares, dots and lines that seem to swell, after Victor Vasarely and Bridget Riley. Here the skin really swells with them.' },
  dome: { group: 'geometry', name: 'Geodesic dome', slide: ['Fine net', 'Wide net'], looks: ['Steel and glass', 'Primary colours', 'Wood', 'Candy'], tell: 'A light frame of struts and nodes, like the domes of Buckminster Fuller. Hollow inside, with glass in some of its fields.' },
  cat: { name: 'Cat’s coat', slide: ['Fine', 'Coarse'], looks: CATS.map((f) => f.name), again: 'Other patches', tell: 'Made like the coat of a real cat: a kind of tabby, ginger patches, and white that spreads from the paws and the belly upwards. Change the markings, the eyes and the whiskers until it looks like yours.' },
  fur: { name: 'Real fur', slide: ['Fine', 'Coarse'], looks: FURS.map((f) => f.name), again: 'Brush it differently', tell: 'Every tuft is a bent cone of hair. It lies from the head to the tail and down the legs, as on a living animal.' },
  knit: { name: 'Knitted', slide: ['Fine wool', 'Thick wool'], looks: ['Winter', 'Sheep', 'Harbour', 'Berries'], tell: 'Every stitch is a real loop of yarn, with a Norwegian pattern around the chest.' },
  kagome: { name: 'Bamboo weave', slide: ['Fine weave', 'Wide weave'], looks: ['Fresh bamboo', 'Smoked', 'Green', 'Lacquer'], tell: 'Kagome, the eye of the basket: strips in three directions, each over one and under the other. It holds without glue, leaves six-sided holes, and is hollow inside.' },
  inlay: { name: 'Wood inlay', slide: ['Small pieces', 'Large pieces'], looks: ['Walnut, maple and mahogany', 'Ebony and amber', 'Birch and beech', 'Dyed woods'], tell: 'Marquetry: thin pieces of many woods, cut to fit and glued side by side. The grain of each piece runs its own way.' },
  popup: { name: 'Pop-up card', slide: ['Close together', 'Far out'], looks: ['Evening on the savanna', 'Night', 'White paper', 'Birthday'], tell: 'Open the card and the elephant stands up. Every piece is placed as in a real card: it would fold flat, and nothing would stick out.' },
  wicker: { name: 'Wickerwork', slide: ['Fine rods', 'Thick rods'], tell: 'Willow goes in front of one stake and behind the next, row by row, like in a real basket.' },
  gold: { name: 'Mended with gold', slide: ['A few pieces', 'Many pieces'], looks: ['Celadon', 'Milk', 'Night', 'Cobalt'], again: 'Drop it again', tell: 'Kintsugi: in Japan a broken bowl is mended with gold lacquer, and the scar is the best part of it.' },
  enamel: { name: 'Enamel and gold wire', slide: ['Small flowers', 'Large flowers'], looks: ['Turquoise', 'Midnight', 'Garnet', 'Ivory'], tell: 'Cloisonné: gold wires stand on edge, and coloured glass is melted in between.' },
  lace: { name: 'Lace of stone', slide: ['Fine lace', 'Large openings'], looks: ['Honey', 'Jade', 'Marble with inlay', 'Rose'], tell: 'Stone carvers in Agra cut such elephants from a single piece, and then the calf inside, through the holes.' },
  puppet: { name: 'Jointed puppet', looks: ['Painted wood', 'Tin robot', 'Harlequin', 'Candy'], tell: 'Comes out of the printer in one piece and moves at once: balls sit caught in sockets with a hair of air around them. Move every joint once after printing to free it.' },
  starlamp: { name: 'Starry sky lamp', slide: ['Small stars', 'Large stars'], looks: ['Midnight', 'Ivory', 'Black', 'Plum'], tell: 'Put one bare, tiny LED into the belly in a dark room. The smaller the light, the sharper the stars; a frosted bulb only gives a soft glow. Every hole lies exactly on the line from the light to a real star, so the constellations of your place and hour appear on walls and ceiling.' },
  lamp: { name: 'Stained glass lamp', slide: ['Small pieces', 'Large pieces'], looks: ['Garden', 'Sunset', 'Meadow', 'Wisteria'], tell: 'Pieces of glass, soldered together, with a light in the belly.' },
  tree: { name: 'Grown as a tree', slide: ['Thin branches', 'Strong branches'], looks: ['Spring', 'Blossom', 'Autumn', 'Winter'], again: 'Plant another', tell: 'Four roots grow until they have filled the whole elephant. Every branch looks for free space, like in a real crown.' },
  coral: { name: 'Coral', slide: ['Fine lines', 'Wide lines'], looks: ['Reef', 'Bleached', 'Violet', 'Ink'], again: 'Grow again', tell: 'Nobody drew these lines. Two substances spread at different speeds, and the pattern appears by itself, as Alan Turing found.' },
  ferro: { name: 'Magnetic liquid', slide: ['Fine spikes', 'Large spikes'], again: 'Shake it', tell: 'Oil with iron dust in it. Two magnets, in the chest and in the forehead, pull it into spikes.' },
  beads: { name: 'Beadwork', slide: ['Fine beads', 'Large beads'], looks: ['Sun', 'Night', 'Jungle', 'Sweets'], tell: 'Glass beads, pressed into wax one by one. The Wixárika of Mexico make such animals, with a sun on each flank.' },
  quilled: { name: 'Paper coils', slide: ['Small coils', 'Large coils'], looks: ['Bright', 'Lilac', 'Garden', 'Black and white'], again: 'Roll them again', tell: 'Quilling: strips of paper are rolled up, pinched into shape and glued on, standing on their edges.' },
  vincent: { name: 'After Van Gogh', slide: ['Fine brush', 'Broad brush'], looks: ['Starry night', 'Wheat field', 'Almond blossom'], again: 'Paint it again', tell: 'Thousands of thick strokes of paint. They follow the body and turn around every star, as in the night sky of 1889.' },
  gustav: { name: 'After Klimt', slide: ['Small patterns', 'Large patterns'], looks: ['The kiss', 'Water', 'Garden'], again: 'Gild it again', tell: 'Gold with spirals, eyes in triangles, rings and standing rectangles, as in his golden years around 1907.' },
  hokusai: { name: 'After Hokusai', slide: ['Small waves', 'Large waves'], looks: ['Prussian blue', 'Evening red', 'Sea green'], again: 'Another sea', tell: 'Waves with claws of foam run all over it. The great wave is on the ear, and in its hollow stands Mount Fuji, very small.' },
  piet: { name: 'After Mondrian', slide: ['Many planes', 'Few planes'], looks: ['Three colours', 'Softer', 'On black'], again: 'Divide it again', tell: 'Black lines, white planes, and very little red, blue and yellow. Here they go around an elephant.' },
  line: { name: 'One single line', slide: ['Fine line', 'Coarse line'], looks: ['Rainbow', 'Lettuce', 'Shell', 'Sea'], again: 'Grow it again', tell: 'A small ring grew longer and longer on the skin, and made room for itself. It is still one closed line, from the ears to the feet. Follow the colour once around the elephant.' },
  frost: { name: 'Ice and frost', slide: ['Small stars', 'Large stars'], looks: ['Glacier', 'Evening', 'Lagoon', 'Rose'], again: 'Freeze it again', tell: 'Every star has six arms, and every arm branches at sixty degrees, until it meets the next one. Icicles hang where it drips.' },
  radiolarian: { name: 'Glass from the deep sea', slide: ['Fine lattice', 'Wide lattice'], looks: ['Opal', 'Amber', 'Glowing', 'Sea green'], again: 'Grow again', tell: 'Radiolarians are tiny sea creatures with a skeleton of glass, one lattice inside the other. Ernst Haeckel drew thousands of them.' },
  anatomy: { name: 'Anatomical model', slide: ['A window', 'No skin'], tell: 'On one side the skin is off, and the ear with it. The large muscles lie where an elephant has them, from the trapezius to the bundles of the trunk. It is a sculpture, not a textbook.' },
  bismuth: { name: 'Bismuth crystal', slide: ['Fine crystals', 'Big crystals'], again: 'Grow another', tell: 'This metal grows faster at the edges than in the middle, so every face becomes a staircase. A thin skin of oxide makes the colours.' },
};

/* ---------- Knitting ---------- */
export const WOOL = [['#e9dfcb', '#2b3a55', '#b2362e', '#7f8f86'], ['#c9c2b6', '#5b3f33', '#e8dcc4', '#8c4a3a'], ['#2f5d62', '#efe3c8', '#d98a3a', '#a33b2e'], ['#8e3b46', '#f0e2cf', '#2f3e46', '#d9a441']].map((p) => p.map(lin));
// A Norwegian yoke, row by row; the number is the colour of the yarn. Rows run around the limb.
const NORDIC = ['000000000000', '010000010000', '101000101000', '010111010000', '001121100000', '011222110000', '112222211000', '011222110000', '001121100000', '010111010000', '101000101000', '010000010000', '000000000000', '333333333333', '000000000000', '100100100100', '110110110110', '222222222222', '110110110110', '100100100100', '000000000000', '333333333333', '000000000000', '000010000010'].map((r) => [...r].map(Number));
function knit(P, at, { size = 0.5, seed = 0, inks, set = {} }) {
  const w = 0.062 + 0.04 * size, h = w * 0.68, r = w * (0.2 + 0.07 * (set.fat ?? 0.5)), wool = tinted(WOOL[seed % WOOL.length], inks), motif = set.motif ?? 'nordic';
  let last = { col: 0, row: 0, along: 0, seam: 9, limb: null, z: 0 };
  /** Distance to the yarn. A stitch is a V: two legs that rise outwards, come up in the middle and dive under the next row. */
  const yarn = (d, q) => {
    const l = q.limb; let u, v, n, ww;
    if (l.sheet) { ww = w; u = q.U / w; v = q.V / h; n = 0; } else { n = around(q.R, w, l.part === L.body ? 12 : l.part === L.legs ? 4 : 2); ww = (TAU * q.R) / n; u = q.T * n; v = q.S / h; }
    const c0 = Math.floor(u), r0 = Math.floor(v); let best = 9;
    for (let j = r0 - 1; j <= r0 + 1; j++) for (let i = c0 - 1; i <= c0 + 1; i++) {
      const x = (u - i - 0.5) * ww, y = (v - j - 0.5) * h; if (Math.abs(x) > ww * 0.95) continue;
      const s = x < 0 ? -1 : 1, X = Math.abs(x), k = ww / w;
      // Half a stitch: out of the loop below, over the front, and up into the next one
      const [a, t] = seg(X, y, d, 0.075 * ww, -0.74 * h, -0.5 * r, 0.2 * ww, -0.12 * h, 0.5 * r), [b, t2] = seg(X, y, d, 0.2 * ww, -0.12 * h, 0.5 * r, 0.365 * ww, 0.62 * h, 0.12 * r), e = Math.min(a, b) - r * Math.min(1.04, 0.5 + 0.5 * k);
      if (e < best) { best = e; last.along = (a < b ? t * 0.5 : 0.5 + t2 * 0.5) * s; last.col = n ? ((i % n) + n) % n : i + 400; last.row = j + 400; last.z = d / r; last.edge = e; }
    }
    return best;
  };
  // Buttons are sewn on top of the wool
  const face = P.eyes.map((e) => ({ ...e, r: e.r * 1.12, c: e.c.map((v, i) => v + e.n[i] * (r * 1.25 - 0.004)) })), button = (x, y, z) => { let m = 9; for (const e of face) { const v = [x - e.c[0], y - e.c[1], z - e.c[2]], a = v[0] * e.n[0] + v[1] * e.n[1] + v[2] * e.n[2], b = Math.sqrt(Math.max(0, v[0] ** 2 + v[1] ** 2 + v[2] ** 2 - a * a)), disc = Math.hypot(Math.max(b - e.r, 0), Math.max(Math.abs(a) - 0.012, 0)) - 0.01, rim = Math.hypot(b - e.r * 0.92, a - 0.014) - 0.0105; m = Math.min(m, disc, rim); } return m; };
  const ply = (q, d) => { const s = ramp(0.03, 0.0, q.seam); return d + 0.022 * s; };
  return {
    pad: r * 1.6,
    value: (x, y, z) => {
      const d = P.value(x, y, z); if (d > r * 2.4 || d < -0.05) return d - r * 0.6;
      const q = at(x, y, z), eye = button(x, y, z); if (q.limb.tusk) return Math.min(d, eye);
      const e = ply(q, d); return Math.min(yarn(e, q), e + r * 0.75, eye);
    },
    tint: (x, y, z) => {
      if (button(x, y, z) < 0.006) { let hole = 9; for (const e of face) { const v = [x - e.c[0], y - e.c[1], z - e.c[2]], a = v[0] * e.n[0] + v[1] * e.n[1] + v[2] * e.n[2], p = [v[0] - a * e.n[0], v[1] - a * e.n[1], v[2] - a * e.n[2]], f = Math.hypot(...p); hole = Math.min(hole, Math.abs(f - e.r * 0.32) + Math.abs(Math.sin(2 * Math.atan2(p[1], Math.hypot(p[0], p[2]) * Math.sign(p[0] || 1)))) * e.r * 0.25); } return hole < e0 ? dim(wool[1], 1) : [0.012, 0.011, 0.012, 0.35]; }
      const d = P.value(x, y, z), q = at(x, y, z); if (q.limb.tusk) return [0.78, 0.7, 0.54, 0.08];
      const seam = q.seam, part = q.limb.part, S = q.S, long = q.limb.long ?? 0.6, deep = yarn(ply(q, d), q);
      // The pattern lies like a sweater around the chest and at the ends of legs and trunk; stripes on the ears
      let c = 0; const row = last.row - 400, rows = NORDIC.length, col = last.col;
      if (part === L.body) { const a = Math.round((long * 0.66) / h); if (row >= a - rows && row < a) c = NORDIC[row - a + rows][col % 12]; else if (long > 0.8 && seam > 0.05 && (row + 300) % 7 === 0 && col % 6 === 3) c = 1; } // single stitches only where there is room around them
      else if (part === L.legs) { const g = Math.floor(S / h); c = g < 3 ? 1 : g < 5 ? 2 : g < 6 ? 0 : g < 7 ? 1 : 0; }
      else if (part === L.trunk) { const g = Math.floor((long - S) / h); c = g < 4 ? 1 : g < 6 ? 2 : g < 8 ? 1 : (row + 300) % 9 === 0 ? 3 : 0; }
      else if (part === L.tail) c = (row + 300) % 4 < 2 ? 1 : 0;
      else if (part === L.ears) c = seam > w * 0.9 ? 2 : 0; // the last row before the head is still of the wool of the head
      const yarn3 = wool[c], twist = 0.5 + 0.5 * Math.sin(last.along * TAU * 3.2 + (d / r) * 2.2), fuzz = noise(x * 60, y * 60, z * 60);
      return dim(motif === 'plain' ? wool[part === L.ears || c === 1 && part === L.legs ? 1 : 0] : motif === 'stripes' ? wool[Math.floor((row + 400) / 3) % 4] : yarn3, (deep > r * 0.3 ? 0.3 : 0.5 + 0.5 * ramp(-0.35, 0.95, last.z)) * (0.86 + 0.2 * twist + 0.12 * fuzz) * (0.62 + 0.38 * ramp(0, 0.03, seam)), 0);
    },
  };
}
const e0 = 0.0105;

/* ---------- Wickerwork ---------- */
export const WILLOWS = [{ rod: lin('#ab7a45'), dark: lin('#5d3a20'), peel: lin('#d8b57e') }];
function wicker(P, at, { size = 0.5, inks, set = {} }) {
  const { rod: ROD, dark: DARK, peel: PEEL } = tinted(WILLOWS[0], inks), WILLOW = [1.12, 0.86, 1.32, 0.68].map((k) => ROD.map((v) => v * k)), bands = Math.round(14 - 11 * (set.bands ?? 0.05));
  const h = 0.03 + 0.022 * size, r = h * 0.47, w = h * 2.15, amp = r * (0.35 + 1.2 * (set.deep ?? 0.5)); let last = { rod: 0, stake: false, wave: 0 };
  /** Rods go in front of one stake and behind the next; the row above does the opposite. */
  const weave = (d, q) => {
    const l = q.limb; let n, a, v;
    if (l.sheet) { const ring = Math.max(0.05, q.S); n = 2 * Math.max(6, 2 * Math.round((TAU * 0.3) / w / 2)); a = q.T * n; v = q.S / h; } else { n = around(q.R, w, 4); a = q.T * n; v = q.S / h; }
    const j = Math.round(v), C = l.sheet ? TAU * Math.max(0.06, q.S) : TAU * q.R; let best = 9;
    for (const k of [j - 1, j, j + 1]) { const off = amp * Math.cos(Math.PI * (a + k)), jit = 0.1 * (hash(k, l.id) - 0.5), e = Math.hypot((v - k - jit) * h, d - off) - r * (0.92 + 0.16 * hash(k, l.id, 3)); if (e < best) (best = e), (last.rod = k + 31 * l.id), (last.stake = false), (last.wave = a); }
    const i = Math.round(a), s = Math.hypot(((a - i) / n) * C, d) - r * 0.78; if (s < best) (best = s), (last.stake = true), (last.rod = i);
    return best;
  };
  /** Where two baskets meet they are bound with split cane, wound around and around. */
  const bind = (d, q) => (q.other?.sheet || q.limb.sheet ? 9 : Math.hypot(q.seam * 1.15, d - 0.006) - 0.021 - 0.0035 * Math.cos((q.T * TAU * q.R) / 0.0125 * Math.PI));
  const rim = (q, x, y, z) => (q.limb.sheet ? 0 : 0);
  return {
    pad: r * 2,
    value: (x, y, z) => { const d = P.value(x, y, z); if (d > r * 3.2 || d < -0.06) return d - r * 1.2; const q = at(x, y, z), bead = P.bead(x, y, z); if (q.limb.tusk) return Math.min(d, bead); return Math.min(weave(d, q), bind(d, q), d + r * 1.1, bead); },
    tint: (x, y, z) => {
      if (P.bead(x, y, z) < 0.005) return [0.02, 0.012, 0.008, 0.4];
      const d = P.value(x, y, z), q = at(x, y, z), g = noise(x * 90, y * 24, z * 90) * 0.12; if (q.limb.tusk) return dim(PEEL, 1.05 + g, 0.03);
      const a = weave(d, q), b = bind(d, q); if (b < Math.min(a, d + r) + 0.002) { const t = Math.cos((q.T * TAU * q.R) / 0.0125 * Math.PI); return dim(DARK, 0.85 + 0.35 * t + g, 0.04); }
      if (d + r * 1.1 < a + 0.004) return dim(DARK, 0.35);
      if (last.stake) return dim(DARK, 0.95 + g, 0.03);
      const k = hash(last.rod, 7), band = q.limb.part === L.body || q.limb.part === L.legs || q.limb.part === L.trunk ? Math.floor(q.S / h) % bands : 5, tone = (set.bands ?? 0.05) < 0.01 ? WILLOW[Math.floor(k * 4) % 4] : band === 0 || band === 1 ? DARK : band === 2 ? PEEL : WILLOW[Math.floor(k * 4) % 4];
      return dim(tone, 0.86 + 0.24 * hash(last.rod, 3) + g + 0.1 * Math.cos(Math.PI * last.wave), 0.035);
    },
  };
}


const GOLD = lin('#e0a83c'), GOLD2 = lin('#c98f2c'), GOLD3 = lin('#f3c766');

/* ---------- Kintsugi: broken once, and more beautiful for it ---------- */
export const GLAZES = [
  { name: 'celadon', thin: lin('#c3d3bd'), deep: lin('#6f9383'), line: lin('#8a7f62'), clay: lin('#8d6a4b'), paint: lin('#7a4a2a'), gold: lin('#e6b34c') },
  { name: 'milk', thin: lin('#f1ece0'), deep: lin('#d3c9b4'), line: lin('#8f7e68'), clay: lin('#b08a62'), paint: lin('#7a4a2a'), gold: lin('#e6b34c') },
  { name: 'night', thin: lin('#38424f'), deep: lin('#10141d'), line: lin('#59646f'), clay: lin('#5b4030'), paint: lin('#7a4a2a'), gold: lin('#e6b34c') },
  { name: 'cobalt', thin: lin('#f3f4f1'), deep: lin('#cfd9e2'), line: lin('#b9c4cc'), clay: lin('#c9a67c'), paint: lin('#1d3d94'), gold: lin('#e6b34c') }];
function kintsugi(P, at, { size = 0.5, seed = 0, inks, set = {} }) {
  // It fell on one spot: small pieces there, large ones far away.
  const G = { ...tinted(GLAZES[seed % GLAZES.length], inks) }, AU = G.gold, GOLD2 = AU.map((v) => v * 0.66), GOLD3 = AU.map((v) => Math.min(1, v * 1.28 + 0.03)), painted = set.paint ?? (G.name === 'cobalt' ? 1 : 0), wide = 0.45 + 1.1 * (set.width ?? 0.5), rnd = (i, j) => hash(i, j, seed * 13 + 5), mid = P.at([0.35, 1.0, 0.33], 0), n = Math.round(20 + 34 * size), dots = [], span = P.hi.map((v, i) => v - P.lo[i]);
  for (let i = 0; dots.length < n && i < 4000; i++) {
    const v = [0, 1, 2].map((a) => P.lo[a] + rnd(i, a) * span[a]), d = P.value(...v); if (Math.abs(d) > 0.07) continue;
    const far = Math.hypot(v[0] - mid[0], v[1] - mid[1], v[2] - mid[2]), gap = (0.13 + 0.42 * clamp(far / 1.3)) * (1.15 - 0.4 * size);
    if (dots.every((q) => Math.hypot(q[0] - v[0], q[1] - v[1], q[2] - v[2]) > gap)) dots.push(v);
  }
  // Two pieces were never found; gold took their place.
  const order = dots.map((v, i) => [Math.hypot(v[0] - mid[0], v[1] - mid[1], v[2] - mid[2]), i]).sort((a, b) => a[0] - b[0]), lost = new Set([0, 5, 9, 14, 3, 18, 24].slice(0, Math.round(set.lost ?? 2)).filter((i) => i < order.length).map((i) => order[i][1])), off = dots.map((_, i) => (rnd(i, 9) - 0.5) * 0.013);
  const hit = { edge: 9, id: 0, knot: 9 };
  const shard = (x, y, z) => {
    // Cracks in clay run a little crooked
    const X = x + 0.2 * (noise(x * 2.6 + 3, y * 2.6, z * 2.6) - 0.5) + 0.05 * (noise(x * 7, y * 7, z * 7) - 0.5) + 0.009 * (noise(x * 21, y * 21, z * 21) - 0.5), Y = y + 0.2 * (noise(y * 2.6 + 9, z * 2.6, x * 2.6) - 0.5) + 0.05 * (noise(y * 7 + 9, z * 7, x * 7) - 0.5) + 0.009 * (noise(y * 21, z * 21 + 5, x * 21) - 0.5), Z = z + 0.2 * (noise(z * 2.6, x * 2.6 + 7, y * 2.6) - 0.5) + 0.05 * (noise(z * 7, x * 7 + 7, y * 7) - 0.5) + 0.009 * (noise(z * 21, x * 21, y * 21 + 3) - 0.5);
    let a = 1e9, id = 0; for (let i = 0; i < dots.length; i++) { const q = dots[i], d = (X - q[0]) ** 2 + (Y - q[1]) ** 2 + (Z - q[2]) ** 2; if (d < a) (a = d), (id = i); }
    let e = 9, k = 9; const o = dots[id]; for (let i = 0; i < dots.length; i++) if (i !== id) { const q = dots[i], d = (X - q[0]) ** 2 + (Y - q[1]) ** 2 + (Z - q[2]) ** 2, w = (d - a) / (2 * Math.hypot(q[0] - o[0], q[1] - o[1], q[2] - o[2])); if (w < e) (k = e), (e = w); else if (w < k) k = w; }
    hit.edge = e; hit.id = id; hit.knot = k; return hit;
  };
  const seam = (h, x, y, z) => wide * (0.0095 + 0.006 * noise(x * 11, y * 11, z * 11) + 0.013 * ramp(0.05, 0.0, h.knot));
  const brush = (q) => { // cobalt flowers and bands under the glaze
    const l = q.limb; if (l.tusk) return 0; if (l.sheet) {
      // One large flower that fills the ear, and a border of small waves
      const a = l.a, r = q.S / a, A = q.T * 14, w = ((A - Math.round(A)) / 14) * TAU * q.S, t = clamp((r - 0.14) / 0.42), W = 0.85 * ((TAU * q.S) / 28) * Math.sin(Math.PI * clamp(t * 0.88 + 0.06)) ** 0.6, d = Math.abs(w) - W, inside = r > 0.14 && r < 0.56 && d < 0;
      const line = (e, k = 0.0065) => ramp(k + 0.003, k - 0.003, Math.abs(e)); return clamp(Math.max(line(r * a - 0.14 * a), r > 0.14 && r < 0.565 ? line(d) : 0, inside ? 0.62 * ramp(0.95, 0.1, t) + 0.35 * line(w, 0.004) * ramp(0.8, 0.5, t) : 0, r < 0.1 ? 0.75 : 0, line(r * a - 0.62 * a, 0.005), r > 0.64 ? line((r - 0.72) * a - 0.022 * Math.sin(q.T * TAU * 26), 0.007) : 0));
    }
    const N = l.part === L.body ? 6 : l.part === L.head ? 4 : 3, u = q.T * N, v = q.V * N, row = Math.floor(v), U = (((u + (row & 1) * 0.5) % 1) + 1) % 1 - 0.5, V = v - row - 0.5, ro = Math.hypot(U, V), th = Math.atan2(V, U), petal = 0.27 + 0.07 * Math.cos(6 * th), scale = (TAU * q.R) / N;
    const flower = Math.max(ramp(0.02, 0.006, Math.abs(ro - petal) * scale), ro < petal ? 0.5 * ramp(0.1, 0.3, ro) + 0.55 * ramp(0.7, 0.98, Math.abs(Math.cos(3 * th))) * ramp(0.05, 0.12, ro) * 0.7 : 0, ramp(0.075, 0.055, ro)), vine = ramp(0.016, 0.005, Math.abs(V - 0.13 * Math.sin(TAU * (U + 0.5)) - (V > 0 ? 0.45 : -0.45)) * scale);
    return clamp(Math.max(flower, vine * 0.9));
  };
  return {
    pad: 0.02,
    value: (x, y, z) => {
      const d = P.value(x, y, z); if (Math.abs(d) > 0.09) return d - 0.01;
      const h = shard(x, y, z), bead = P.bead(x, y, z), w = seam(h, x, y, z), skin = lost.has(h.id) ? d - 0.004 - 0.006 * noise(x * 30, y * 30, z * 30) : d + off[h.id] * ramp(0.0, 0.02, h.edge) * ramp(0, 0.1, y) - 0.004 * ramp(0.0, 0.03, h.edge);
      // The gold stands a little proud of the glaze, like a drop that has set
      const rib = Math.hypot(h.edge * 0.8, d + 0.004) - w; return Math.min(Math.max(rib, -9) < skin + 0.008 ? softly(rib, skin, 0.008) : skin, bead);
    },
    tint: (x, y, z) => {
      if (P.bead(x, y, z) < 0.004) return [0.012, 0.01, 0.01, 1.5];
      const h = shard(x, y, z), w = seam(h, x, y, z), q = at(x, y, z), g = P.grad(x, y, z), m = Math.hypot(...g) || 1, u = g.map((v) => v / m), dent = P.value(x + u[0] * 0.05, y + u[1] * 0.05, z + u[2] * 0.05) - 0.05;
      const gild = lost.has(h.id) ? 1 : ramp(w * 0.93 + 0.0045, w * 0.93 - 0.0045, h.edge * 0.8), gold = gild > 0 ? [...mix(GOLD2, GOLD3, 0.35 + 0.65 * noise(x * 34, y * 34, z * 34)), 0.96] : null; if (gild > 0.98) return gold;
      if (y < 0.022 && u[1] < -0.2) return dim(G.clay, 0.9 + 0.2 * noise(x * 60, y * 60, z * 60), 0.02);
      // Glaze runs into the hollows and is thin on the edges
      const pool = clamp(0.35 - dent * 26 + 0.5 * (rough(x * 3, y * 2, z * 3) - 0.45)); let c = mix(G.thin, G.deep, pool);
      const net = cells(x * 15 + 3 * noise(x * 6, y * 6, z * 6), y * 15, z * 15); if (G.name !== 'cobalt') c = mix(c, G.line, 0.42 * ramp(0.085, 0.02, net));
      if (painted > 0) c = mix(c, G.paint, painted * brush(q) * (0.72 + 0.35 * noise(x * 11, y * 11, z * 11)));
      if (q.limb.tusk) c = mix(c, G.thin, 0.8);
      const shell = dim(c, 0.95 + 0.1 * noise(x * 7, y * 7, z * 7), 1.5); return gold ? mix(shell, gold, gild) : shell;
    },
  };
}
const softly = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)); return Math.min(a, b) - (h * h) / (4 * k); };

/* ---------- Cloisonné: gold wire set on edge, and glass melted in between ---------- */
export const GLASS = [
  { ground: '#1b98a5', deep: '#0f6f84', petals: ['#c3262f', '#f0e6cf', '#e8a13a', '#20408f'], leaf: '#2f8a4c', band: '#1c2f77', wire: '#e0a83c' },
  { ground: '#16245f', deep: '#0c1540', petals: ['#e9dfc9', '#d8484a', '#f0b13e', '#3aa3a8'], leaf: '#4a9a58', band: '#8c1d2a', wire: '#e0a83c' },
  { ground: '#8c1c25', deep: '#5f0f18', petals: ['#f3d9a8', '#1f8f93', '#f6f0e2', '#e8a13a'], leaf: '#3c8b57', band: '#16245f', wire: '#e0a83c' },
  { ground: '#efe4cb', deep: '#d9c79f', petals: ['#d2555f', '#7f9fcf', '#e8a13a', '#6b4b95'], leaf: '#5f9a63', band: '#1b7f8f', wire: '#e0a83c' }].map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v.map(lin) : lin(v)])));
/** A petal: pointed at the top, round below. Distance in the units of the tile. */
const petal = (x, y, a, long, wide, cx = 0, cy = 0) => { const c = Math.cos(a), s = Math.sin(a), X = Math.abs((x - cx) * c + (y - cy) * s), Y = ((y - cy) * c - (x - cx) * s) / long; if (Y < 0) return Math.hypot(X, Y * long); const w = wide * Math.sin(Math.PI * clamp(Y) ** 0.8) ** 0.75 * (1 - 0.35 * Y); return Y > 1 ? Math.hypot(X, (Y - 1) * long) : (X - w) * 0.85; };
const LOTUS = [[0, 0.33, 0.105, 0], [0.62, 0.33, 0.1, 1], [-0.62, 0.33, 0.1, 1], [1.22, 0.33, 0.1, 2], [-1.22, 0.33, 0.1, 2], [2.0, 0.25, 0.085, 3], [-2.0, 0.25, 0.085, 3], [Math.PI, 0.2, 0.08, 1]];
function flowers(G) {
  const out = { wire: 9, c: G.ground, k: 1, shade: 0 };
  /** One flower with its tendrils in a tile from -½ to ½. s = how large the tile is. */
  return (x, y, s, id) => {
    let wire = 9, c = null, shade = 0; const flip = id & 1 ? -1 : 1, set = (d, colour, sh) => { if (c === null || d > -9) { if (c === null) wire = Math.min(wire, Math.abs(d)); if (d < 0 && c === null) (c = colour), (shade = sh); } };
    const r = Math.hypot(x, y + 0.02), pod = r - 0.068; set(pod, G.petals[2], 0.4); if (pod < 0 && c) { const g = Math.hypot(x, y + 0.02) - 0.03; wire = Math.min(wire, Math.abs(g)); if (g < 0) (c = G.leaf), (shade = 0.2); }
    for (const [a, l, w, k] of LOTUS) { const d = petal(x, y, a, l * 1.08, w, 0, -0.02); set(d, G.petals[(k + (id >> 1)) % 4], clamp(r / 0.36)); }
    if (c === null) {
      // The scroll: a stem that swings from flower to flower, with curls on both sides
      const X = x * flip, stem = Math.abs(y - 0.02 - 0.3 * Math.sin(TAU * (X * 0.5 + 0.25)) * (Math.abs(X) > 0.0 ? 1 : 1)) * 0.72 - 0.016; if (Math.abs(x) > 0.2 || y > 0.24) set(stem, G.leaf, 0.3);
      for (const [px, py, t, h] of [[0.37, 0.36, 1, 0.105], [-0.37, -0.36, -1, 0.105], [0.36, -0.33, -1, 0.1], [-0.36, 0.33, 1, 0.1]]) { const dx = X - px, dy = y - py, R = Math.hypot(dx, dy), A = Math.atan2(dy, dx) * t; if (R < h) { const turn = R / (h / 2.1) - A / TAU, f = Math.abs(turn - Math.round(turn)) * (h / 2.1); if (R > 0.012) wire = Math.min(wire, f); } }
      for (const [px, py, a] of [[0.5, 0.0, 0.3], [-0.5, 0.0, 2.8]]) set(petal(X, y, a, 0.17, 0.05, px * 0.72, py), G.petals[3], 0.6);
    }
    out.wire = wire * s; out.c = c ?? G.ground; out.shade = shade; out.own = c !== null; return out;
  };
}
function enamel(P, at, { size = 0.5, seed = 0, inks, set = {} }) {
  const G = tinted(GLASS[seed % GLASS.length], inks), GOLD = G.wire, GOLD2 = G.wire.map((v) => v * 0.72), out = { wire: 9, c: G.ground, k: 1, shade: 0 }, one = flowers(G), tile = (...a) => Object.assign(out, one(...a));
  const scales = (u, v, s) => { let row = Math.floor(v * 2), best = null; for (let j = row + 1; j >= row - 1; j--) { const X = u - Math.round(u - (j & 1) * 0.5) - (j & 1) * 0.5, Y = v - j / 2, R = Math.hypot(X, Y); if (R < 0.56) { best = [R, j]; } } const [R, j] = best ?? [0.5, 0], e = Math.min(Math.abs(R - 0.55), Math.abs(R - 0.26)); out.wire = e * s; out.c = R < 0.26 ? [G.petals[1], G.petals[0], G.leaf][((j % 3) + 3) % 3] : [G.ground, G.band][((j % 2) + 2) % 2]; out.shade = R; out.own = R < 0.26; return out; };
  const pattern = (q) => {
    const l = q.limb;
    if (l.sheet) {
      // A great lotus over the whole ear, and a border of clouds
      const a = l.a, r = q.S / a, n = 14, A = q.T * n, w = ((A - Math.round(A)) / n) * TAU * q.S, w2 = ((A + 0.5 - Math.round(A + 0.5)) / n) * TAU * q.S; let e = Math.abs(r - 0.13) * a, c = G.petals[2], sh = 0.4;
      if (r > 0.13) {
        const lobe = (w, r0, r1, k) => { const t = clamp((r - r0) / (r1 - r0)); return r < r0 || r > r1 ? 9 : Math.abs(w) - k * ((TAU * ((r0 + r1) / 2) * a) / n / 2) * Math.sin(Math.PI * clamp(t * 0.86 + 0.1)) ** 0.6; }, d = lobe(w, 0.13, 0.5, 0.94), f = lobe(w2, 0.3, 0.64, 0.94);
        e = Math.min(e, Math.abs(d)); if (d < 0) { const core = Math.abs(w) - 0.02 - 0.03 * clamp(1 - Math.abs(r - 0.3) / 0.14); if (r < 0.42) e = Math.min(e, Math.abs(core), Math.abs(r - 0.42) * a + (core < 0 ? 0 : 9)); c = core < 0 && r < 0.42 ? G.petals[2] : G.petals[0]; sh = clamp((r - 0.13) / 0.37); }
        else { e = Math.min(e, Math.abs(f)); if (f < 0) (c = G.petals[1]), (sh = 0.3); else { c = r < 0.64 ? G.band : G.ground; sh = 0; const m = Math.abs(r - 0.665) * a; e = Math.min(e, m); if (r > 0.665) { const k = scales((q.T * 30), ((r - 0.665) * a) / 0.085, 0.085); e = Math.min(m, k.wire); c = k.c; sh = 0.2; } } }
      }
      out.wire = e; out.c = c; out.shade = sh; return out;
    }
    const big = 1.25 - 0.55 * size, N = Math.max(2, Math.round((l.part === L.body ? 5 : l.part === L.legs ? 2.6 : l.part === L.head ? 4 : 4) * big)), s = (TAU * q.R) / N, u = q.T * N, v = q.V * N;
    if (l.part === L.trunk || l.part === L.tail) return scales(u, v, s);
    const row = Math.floor(v), x = u + (((row % 2) + 2) % 2) * 0.5, col = Math.floor(x); return tile(x - col - 0.5, v - row - 0.5, s, (((col % N) + N) % N) * 2 + (((row % 2) + 2) % 2));
  };
  const line = 0.0036 + 0.0056 * (set.wire ?? 0.47), high = 0.003 + 0.011 * (set.high ?? 0.5), bands = (q) => { const l = q.limb; if (l.sheet || l.tusk) return 9; const S = q.S, near = [q.seam - 0.004]; if (l.part === L.legs) near.push(Math.abs(S - 0.075) - 0.006, Math.abs(S - 0.135) - 0.006); if (l.part === L.trunk) near.push(Math.abs(S - l.long + 0.1) - 0.006); return Math.min(...near); };
  const EYE = (x, y, z) => { let m = [9, 9, 0], o = 9; for (const e of P.eyes) { const v = [x - e.c[0], y - e.c[1], z - e.c[2]], g = Math.hypot(...v); if (g > o || g > e.r * 2.6) continue; o = g; const a = v[0] * e.n[0] + v[1] * e.n[1] + v[2] * e.n[2]; m = [Math.sqrt(Math.max(0, g * g - a * a)), a, e.r]; } return m; };
  return {
    pad: 0.02,
    value: (x, y, z) => {
      const d = P.value(x, y, z); if (Math.abs(d) > 0.05) return d - 0.006; const q = at(x, y, z); if (q.limb.sheet) q.Vv = q.limb.v2 ?? sheetV(q, x, y, z);
      if (q.limb.tusk) return d - 0.004; const w = Math.min(pattern(q).wire - line, bands(q)), [b, , r] = EYE(x, y, z), eye = b < 0.5 ? Math.abs(b - r * 1.5) - 0.011 : 9, up = Math.min(w, eye);
      return d - high * ramp(0.004, -0.0035, up) + 0.0022 * ramp(0.004, 0.022, up) * (0.4 + noise(x * 50, y * 50, z * 50));
    },
    tint: (x, y, z) => {
      const q = at(x, y, z); if (q.limb.sheet) q.Vv = sheetV(q, x, y, z); const gold = dim(mix(GOLD2, GOLD, 0.6 + 0.4 * noise(x * 20, y * 20, z * 20)), 1.05, 0.95); if (q.limb.tusk) return gold;
      const [b, , r] = EYE(x, y, z); if (b < r * 1.5 + 0.012) { if (Math.abs(b - r * 1.5) < 0.011) return gold; if (b < r * 1.5) return b < r * 0.85 ? [0.01, 0.01, 0.014, 1.5] : [0.86, 0.82, 0.72, 1.5]; }
      const g = P.grad(x, y, z), m = Math.hypot(...g) || 1; if (y < 0.02 && g[1] / m < -0.5) return gold;
      const p = pattern(q), c = p.c, sh = p.shade; if (Math.min(p.wire - line, bands(q)) < 0.0012) return gold;
      const low = q.limb.part === L.legs && (q.S < 0.075 || Math.abs(q.S - 0.105) < 0.03) ? (q.S < 0.075 ? G.petals[2] : G.band) : null, base = low ?? c, pit = noise(x * 120, y * 120, z * 120) > 0.86 ? 0.75 : 1;
      return dim(mix(base, p.own ? [0.95, 0.9, 0.8] : G.deep, p.own && !low ? 0.32 * sh * sh : 0.55 * noise(x * 6, y * 6, z * 6)), (0.9 + 0.22 * noise(x * 28, y * 28, z * 28)) * pit, 1.5);
    },
  };
}
const sheetV = (q, x, y, z) => { const { c, R } = q.limb; return (x - c[0]) * R[3] + (y - c[1]) * R[4] + (z - c[2]) * R[5]; };

/* ---------- Bismuth: crystals that grow faster at their edges than in the middle of a face ---------- */
/** Light on a thin skin of oxide: straw, pink, violet, blue, green, and again. */
const FILM = ['#d9b25a', '#d98a4f', '#cf5f86', '#8a55b5', '#3f6fc4', '#2ba3b8', '#46b987', '#a9c95a', '#e0c05e'].map(lin), filmOf = (t) => { const v = ((t % 1) + 1) % 1 * 8, i = Math.floor(v); return mix(FILM[i], FILM[i + 1], v - i); };
function bismuth(P, at, { size = 0.5, seed = 1, set = {} }) {
  const shift = set.hue ?? 0, rich = 0.15 + 1.35 * (set.rich ?? 0.63), film = (t) => { const c = filmOf(t + shift), g = c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15; return c.map((v) => Math.max(0.004, g + (v - g) * rich)); }, sinkage = 0.25 + 0.74 * (set.deep ?? 0.5), k = 0.72 + 0.56 * size, list = [], rnd = (i, j) => hash(i, j, 77 + seed), span = P.hi.map((v, i) => v - P.lo[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const frame = (v, i) => { const q = at(...v), l = q.limb; let e = 1e9, g = [0, 1, 0], u = [1, 0, 0]; if (l.nodes) for (let j = 0; j < l.nodes.length - 1; j++) { const a = l.nodes[j], b = l.nodes[j + 1], d = Math.hypot(v[0] - (a[0] + b[0]) / 2, v[1] - (a[1] + b[1]) / 2, v[2] - (a[2] + b[2]) / 2); if (d < e) { e = d; const s = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1; g = [(b[0] - a[0]) / s, (b[1] - a[1]) / s, (b[2] - a[2]) / s]; u = l.ups[j]; } } else if (l.R) { g = l.R.slice(6, 9); u = l.R.slice(3, 6); }
    const m = dot(u, g); u = u.map((x, j) => x - m * g[j]); const s = Math.hypot(...u) || 1; u = u.map((x) => x / s); const w = [g[1] * u[2] - g[2] * u[1], g[2] * u[0] - g[0] * u[2], g[0] * u[1] - g[1] * u[0]], a = (rnd(i, 5) - 0.5) * 0.5, c = Math.cos(a), n = Math.sin(a); return [g, u.map((x, j) => x * c + w[j] * n), w.map((x, j) => x * c - u[j] * n)]; };
  const boxes = new Map(), B = 0.12, keyOf = (a, b, c) => a + 512 + 1024 * (b + 512 + 1024 * (c + 512));
  const put = (c, h, i, flat = 1, hue = 0) => { const q = { c, h, hs: [h * flat, h, h], R: frame(c, i), id: i, n: Math.max(2, Math.min(5, Math.round(h / 0.03))), hand: rnd(i, 8) > 0.5 ? 1 : -1, hue: hue + 0.22 * rnd(i, 9) }, r = h * 1.75 + 0.02; list.push(q); for (let a = Math.floor((c[0] - r) / B); a <= Math.floor((c[0] + r) / B); a++) for (let b = Math.floor((c[1] - r) / B); b <= Math.floor((c[1] + r) / B); b++) for (let e = Math.floor((c[2] - r) / B); e <= Math.floor((c[2] + r) / B); e++) { const o = keyOf(a, b, e); boxes.has(o) ? boxes.get(o).push(q) : boxes.set(o, [q]); } };
  const near = (x, y, z) => boxes.get(keyOf(Math.floor(x / B), Math.floor(y / B), Math.floor(z / B))) ?? [];
  // Large crystals first, inside; then smaller ones wherever there is still room on the skin
  const TONE = { [L.ears]: 0.02, [L.trunk]: 0.38, [L.legs]: 0.5, [L.head]: 0.3 }, clear = (v, r) => P.eyes.every((e) => Math.hypot(v[0] - e.c[0], v[1] - e.c[1], v[2] - e.c[2]) > r + 0.055);
  // Ears are thin: flat crystals grow side by side on them
  const leaves = [...new Set(P.sheets)];
  leaves.forEach((l, e) => { for (let i = 0; i < 2600; i++) {
    const u = (rnd(i, 41 + e) - 0.5) * 2.5 * l.a, w = (rnd(i, 51 + e) - 0.5) * 2.5 * l.a; let v = null, low = -0.003;
    for (let t = -0.4; t <= 0.4; t += 0.012) { const c = [0, 1, 2].map((m) => l.c[m] + u * l.R[m] + w * l.R[3 + m] + t * l.a * l.R[6 + m]), d = P.value(...c); if (d < low && (low < -0.0031 || Math.abs(t) < 0.4) && d > -0.05) (low = d), (v = c); }
    if (!v || at(...v).limb.part !== L.ears) continue; const H = [0.1, 0.075, 0.052, 0.038][Math.min(3, Math.floor(i / 500))] * k;
    if (!clear(v, H) || near(...v).some((q) => { const o = [v[0] - q.c[0], v[1] - q.c[1], v[2] - q.c[2]]; return Math.max(...q.R.slice(1).map((n) => Math.abs(dot(o, n)))) < q.h * 0.85 + H * 0.5 && Math.abs(dot(o, q.R[0])) < 0.12; })) continue; put(v, H, i + 3 + 5000 * e, 0.42, 0.02);
  } });
  let made = 0; for (const [h, tries, deep] of [[0.2, 1200, 0.8], [0.15, 2500, 0.74], [0.115, 5000, 0.68], [0.088, 9000, 0.55], [0.058, 20000, 0.4], [0.04, 26000, 0.25]]) {
    const H = h * k; for (let i = 0; i < tries; i++) { const v = [0, 1, 2].map((a) => P.lo[a] + rnd(i + made * 7, a + Math.round(h * 1000)) * span[a]), d = P.value(...v); if (d > -H * deep || d < -H * (deep + 0.85) || !clear(v, H)) continue; const part = at(...v).limb.part; if (part === L.ears && h > 0.05) continue; if (near(...v).some((q) => { const w = [v[0] - q.c[0], v[1] - q.c[1], v[2] - q.c[2]]; return Math.max(...q.R.map((e) => Math.abs(dot(w, e)))) < q.h * 0.78 + H * 0.5; })) continue; put(v, H, i + Math.round(h * 1e5), 1, TONE[part] ?? 0.42); }
    made++;
  }
  const hit = { d: 9, step: 0, q: null, face: 0 }, eye = (x, y, z) => { let a = 9, r = 0; for (const e of P.eyes) { const m = Math.hypot(x - e.c[0], y - e.c[1], z - e.c[2]); if (m < a) (a = m), (r = e.r); } return [a, a - r * 1.15]; };
  /** One hopper crystal: a cube whose faces go down in a square spiral staircase. */
  const crystal = (q, x, y, z) => {
    const w = [x - q.c[0], y - q.c[1], z - q.c[2]], p = q.R.map((e) => dot(w, e)), a = p.map((v, j) => Math.abs(v) - q.hs[j]), i = a[0] > a[1] ? (a[0] > a[2] ? 0 : 2) : a[1] > a[2] ? 1 : 2, I = (i + 1) % 3, J = (i + 2) % 3, u = p[I] / q.hs[I], v = p[J] / q.hs[J], m = Math.max(Math.abs(u), Math.abs(v)), side = Math.abs(u) > Math.abs(v) ? (u > 0 ? 0 : 2) : v > 0 ? 1 : 3, along = side === 0 ? v : side === 1 ? -u : side === 2 ? -v : u, turn = q.hand * (side + 0.5 + (0.5 * along) / Math.max(1e-6, m)) / 4;
    const n = i === 0 || q.hs[0] === q.h ? q.n : 1, t = clamp(1 - m) * n, s = Math.max(0, Math.floor(t + (((turn % 1) + 1) % 1) - 0.55)), sink = (s / q.n) * q.hs[i] * sinkage, top = a[i] + sink, edge = Math.max(a[I], a[J]);
    return [edge > 0 ? Math.max(top, edge) : top * 0.8, s, i];
  };
  const field = (x, y, z) => { hit.d = 9; for (const q of near(x, y, z)) { const [d, s, f] = crystal(q, x, y, z); if (d < hit.d) (hit.d = d), (hit.step = s), (hit.q = q), (hit.face = f); } return hit; };
  return {
    pad: 0.1,
    value: (x, y, z) => { const d = P.value(x, y, z); if (d > 0.14) return d - 0.05; if (d < -0.4) return d; const e = eye(x, y, z), core = d + (0.03 + 0.025 * k) * ramp(0.05, 0.09, e[0]); return Math.min(field(x, y, z).d, core, e[1]); },
    tint: (x, y, z) => { if (eye(x, y, z)[1] < 0.004) return [0.012, 0.01, 0.016, 1.5]; const h = field(x, y, z), d = P.value(x, y, z); if (!h.q || d + 0.03 + 0.025 * k < h.d) return dim(film(0.62 + 0.5 * noise(x * 6, y * 6, z * 6)), 0.32, 0.85); const t = h.q.hue + h.step * 0.095 + 0.2 * noise(x * 3.2, y * 3.2, z * 3.2) + 0.05 * h.face; return dim(film(t), 0.92 + 0.12 * noise(x * 40, y * 40, z * 40), 0.92); },
  };
}

export const SOFT = { ground: lin('#eeeae2'), petals: ['#b3322b', '#d98a2b', '#2f4f9e', '#7a3f8f'].map(lin), leaf: lin('#3f7a4a') };
const MAKERS = { fractal, popup, inlay, balls, kagome, tiles, cat: cats, sunflower, optics, dome, formula, fourier, minimal, prisms, chladni, filled, fur: furry, starlamp, puppet, knit, wicker, gold: kintsugi, enamel, bismuth, line: oneLine, frost, coral, tree, vincent, gustav, piet, hokusai, radiolarian, beads, quilled, anatomy: (P, at, idea) => anatomy(P, P.bare, at, idea), lace: (P, at, idea) => lace(P, at, idea, flowers(tinted(SOFT, Object.fromEntries(Object.entries(idea.inks ?? {}).filter(([k]) => k.includes('petals') || k === 'leaf'))))), lamp: (P, at, idea) => lamp(P, at, idea, petal), ferro };
/** `draft`: too coarse for stitches, so only the body in its colours. */
export function craft(P, at, idea, draft) {
  const dressed = (m) => { const pad = m.pad + 0.02; return { lo: m.box && !draft ? m.box.lo : [P.lo[0] - pad, 0, P.lo[2] - pad], hi: m.box && !draft ? m.box.hi : P.hi.map((v) => v + pad), wheels: m.wheels, card: m.card, lamp: m.lamp, bodies: draft ? null : m.bodies, puppet: m.puppet, again: m.again && ((ids) => dressed(m.again(ids))), loose: draft || !m.bodies ? undefined : m.bodies.length, value: draft ? (x, y, z) => Math.max(P.value(x, y, z) - m.pad * 0.3, -y) : (x, y, z) => Math.max(m.value(x, y, z), -y), tint: m.tint }; };
  return dressed((MAKERS[idea.craft] ?? knit)(P, at, { ...idea, draft, set: idea.set?.[idea.craft], inks: idea.inks?.[idea.craft] }));
}
