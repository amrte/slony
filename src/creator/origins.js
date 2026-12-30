// Where an elephant can come from: a word, or a voice.
import { fresh } from './fresh.js';
import { strike, POSES } from './poses.js';
import { STYLES } from './styles.js';
import { STUFF } from './stuff.js';
import { KINDS } from './extras.js';
import { random } from './skeleton.js';

// Words that mean something to an elephant. Each may set a pose, a style, a material, extra parts, a mood.
const D = {
  'monday|понедельник|montag': { pose: 'shy', stuff: 'concrete', say: 'heavy, grey, not awake yet' }, 'tuesday|вторник|dienstag': { pose: 'walking', stuff: 'cardboard', say: 'just getting on with it' }, 'wednesday|среда|mittwoch': { pose: 'handstand', stuff: 'zebra', say: 'turned over in the middle of the week' }, 'thursday|четверг|donnerstag': { pose: 'trumpeting', stuff: 'lightning', say: 'the day of thunder' }, 'friday|пятница|freitag': { pose: 'dancing', stuff: 'candy', more: { hat: 'party' }, say: 'nearly there' }, 'saturday|суббота|samstag': { pose: 'lounging', stuff: 'grass', say: 'lying in the grass' }, 'sunday|воскресенье|sonntag': { pose: 'sleeping', stuff: 'wool', say: 'a jumper and no plans' },
  'grandma|granny|grandmother|бабушка|oma': { pose: 'teddy', stuff: 'wool', more: { eyes: 'glasses', hat: 'bow', held: 'flower' }, belly: 0.8, say: 'knitted, with glasses' }, 'grandpa|grandfather|дедушка|opa': { pose: 'sitting', stuff: 'planks', more: { eyes: 'glasses', held: 'umbrella' }, say: 'old boards and an umbrella' }, 'mother|mama|mum|mom|мама|mutter': { pose: 'waving', stuff: 'velvet', more: { held: 'heart' }, say: 'waving, with a heart' }, 'father|papa|dad|папа|vater': { pose: 'proud', stuff: 'leather', more: { hat: 'top' }, say: 'proud, in leather' }, 'baby|child|ребенок|kind': { pose: 'rolling', stuff: 'rubber', head: 1.5, legs: 0.6, say: 'mostly head' },
  'tax|taxes|bureau|office|налог|steuer|meeting': { pose: 'bowing', style: 'blocks', stuff: 'newspaper', more: { held: 'none' }, say: 'square, made of forms' }, 'work|работа|arbeit|job': { pose: 'marching', style: 'machine', stuff: 'rust', say: 'it never stops' }, 'money|деньги|geld|rich|bank': { pose: 'proud', stuff: 'gold', belly: 1, more: { hat: 'top' }, say: 'solid gold and well fed' }, 'party|birthday|праздник|feier|geburtstag': { pose: 'dancing', style: 'balloon', stuff: 'donut', more: { hat: 'party', held: 'balloon' }, say: 'balloons and icing' }, 'wedding|love|любовь|liebe|hochzeit|heart': { pose: 'reaching', stuff: 'velvet', more: { held: 'heart' }, say: 'holding out its heart' },
  'war|anger|angry|злость|wut|rage': { pose: 'charging', style: 'spikes', stuff: 'lava', more: { hat: 'horns' }, ears: 1.4, say: 'red hot and pointed' }, 'fear|scared|страх|angst': { pose: 'shy', style: 'shatter', stuff: 'frosted', say: 'close to breaking' }, 'sad|sadness|rain|дождь|грусть|regen|trauer': { pose: 'drinking', stuff: 'cobalt', odd: { melt: 0.7 }, more: { held: 'umbrella' }, say: 'running down like rain' }, 'happy|joy|радость|freude|glück': { pose: 'dancing', stuff: 'candy', ears: 1.3, say: 'cannot stand still' }, 'silence|тишина|stille|quiet|peace|мир|friede': { pose: 'lying', style: 'melted', stuff: 'marble', say: 'smooth, with nothing to add' }, 'dream|sleep|сон|traum|schlaf': { pose: 'sleeping', stuff: 'cloud', more: { wings: 'butterfly' }, say: 'light as a cloud' }, 'death|смерть|tod|ghost|halloween': { pose: 'rearing', style: 'bones', stuff: 'neon', say: 'all bones, glowing' }, 'time|время|zeit|clock|old|history': { pose: 'standing', idea: { kind: 'aged', place: 'jungle', years: 0.8 }, say: 'overgrown' },
  'winter|snow|зима|снег|schnee|christmas|рождество|weihnachten': { pose: 'marching', stuff: 'ice', more: { hat: 'antlers' }, say: 'ice and antlers' }, 'summer|sun|лето|солнце|sommer|sonne|beach': { pose: 'shower', stuff: 'watermelon', say: 'under the shower' }, 'spring|весна|frühling|garden|сад|garten|flower|цветок|blume': { pose: 'listening', stuff: 'grass', more: { held: 'flower' }, say: 'daisies all over' }, 'autumn|fall|осень|herbst|forest|лес|wald|tree': { pose: 'grazing', style: 'roots', stuff: 'oak', say: 'grown rather than made' }, 'sea|ocean|море|meer|water|вода|wasser|fish': { pose: 'leaping', idea: { kind: 'aged', place: 'sea', years: 0.6 }, say: 'found on the sea floor' }, 'desert|sand|пустыня|wüste': { pose: 'lying', idea: { kind: 'aged', place: 'desert', years: 0.8 }, say: 'half under the sand' }, 'mountain|stone|гора|камень|berg|stein|rock': { pose: 'standing', style: 'terrace', stuff: 'granite', say: 'in layers, like a mountain' }, 'storm|thunder|гроза|гром|gewitter|electricity': { pose: 'trumpeting', stuff: 'lightning', odd: { twist: 0.4 }, say: 'charged' }, 'fire|огонь|feuer|volcano': { pose: 'rearing', style: 'crystal', stuff: 'lava', say: 'burning' }, 'wind|ветер|air|sky|небо|himmel|cloud': { pose: 'leaping', stuff: 'cloud', odd: { lean: 0.5 }, more: { wings: 'bird' }, say: 'leaning into the wind' },
  'night|ночь|nacht|space|космос|star|звезда|stern|universe': { pose: 'reaching', stuff: 'galaxy', more: { held: 'star' }, say: 'full of stars' }, 'moon|луна|mond': { pose: 'sitting', stuff: 'moon', say: 'cratered, looking up' }, 'king|queen|король|царь|könig|crown': { pose: 'proud', stuff: 'nero', more: { hat: 'crown', back: 'tower' }, say: 'black marble, a crown, a tower' }, 'dragon|дракон|drache|monster': { pose: 'charging', stuff: 'dragon', more: { wings: 'bat', back: 'spikes', feet: 'claws' }, say: 'wings, claws and scales' }, 'dinosaur|динозавр|dinosaurier': { pose: 'trumpeting', stuff: 'terracotta', more: { back: 'plates' }, say: 'plates along its back' }, 'unicorn|единорог|einhorn': { pose: 'dancing', stuff: 'bubble', more: { hat: 'horn' }, say: 'iridescent, with one horn' }, 'mammoth|мамонт|mammut': { pose: 'proud', stuff: 'fur', more: { hair: 'woolly' }, tusks: 1.8, say: 'back from the ice age' }, 'camel|верблюд|kamel': { pose: 'walking', stuff: 'fur', more: { back: 'humps' }, say: 'two humps' }, 'turtle|черепаха|schildkröte|slow|медленно': { pose: 'lying', stuff: 'jade', more: { back: 'shell' }, say: 'in no hurry' }, 'bee|пчела|biene|honey|мед|honig': { pose: 'leaping', stuff: 'amber', more: { wings: 'bee' }, say: 'honey with wings' },
  'computer|компьютер|robot|робот|code|internet|ai|phone': { pose: 'standing', style: 'blocks', stuff: 'circuit', say: 'a circuit on legs' }, 'music|музыка|musik|song|piano': { pose: 'dancing', idea: { kind: 'eaten', thing: 'piano', belly: 'window', s: 1 }, say: 'it swallowed a piano' }, 'home|house|дом|haus|family|семья|familie': { pose: 'standing', idea: { kind: 'eaten', thing: 'house', belly: 'window', s: 1 }, say: 'it carries a house inside' }, 'city|город|stadt|berlin|moscow|москва|london|paris': { pose: 'standing', idea: { kind: 'eaten', thing: 'city', belly: 'window', s: 1 }, say: 'a whole city inside' }, 'travel|journey|путешествие|reise|ship|boat|корабль': { pose: 'walking', idea: { kind: 'eaten', thing: 'ship', belly: 'glass', s: 1 }, stuff: 'glass', say: 'a ship in a bottle, with legs' }, 'book|книга|buch|read|poem|story': { pose: 'sitting', idea: { kind: 'eaten', thing: 'reader', belly: 'window', s: 1 }, say: 'someone is reading in there' },
  'coffee|кофе|kaffee|morning|утро|morgen': { pose: 'stretching', stuff: 'chocolate', say: 'stretching, dark roast' }, 'chocolate|шоколад|schokolade|sweet|cake|торт|kuchen': { pose: 'teddy', stuff: 'chocolate', belly: 1, say: 'please do not lick' }, 'cheese|сыр|käse|mouse|мышь|maus': { pose: 'shy', stuff: 'cheese', ears: 1.5, say: 'full of holes' }, 'beer|пиво|bier|wine|вино|wein|vodka|drunk': { pose: 'tipsy', stuff: 'bottle', odd: { wave: 0.6 }, say: 'not entirely steady' }, 'bread|хлеб|brot|food|еда|hungry': { pose: 'begging', stuff: 'gingerbread', say: 'freshly baked and begging' }, 'football|sport|спорт|футбол|ball|win': { pose: 'marching', stuff: 'leather', more: { held: 'ball' }, say: 'keeps the ball' }, 'circus|цирк|zirkus|clown': { pose: 'handstand', stuff: 'candy', more: { hat: 'party' }, say: 'a handstand for the crowd' }, 'dance|танец|tanz|ballet|балет': { pose: 'ballet', style: 'line', say: 'a single line' }, 'chaos|хаос|crazy|mad|безумие|verrückt|weird': { pose: 'tipsy', style: 'shatter', stuff: 'oil', odd: { trunks: 4, eyes: 7, twist: 0.6 }, say: 'four trunks, seven eyes' }, 'nothing|ничто|nichts|empty|пусто|void|zero': { pose: 'standing', idea: { kind: 'missing', form: 'half' }, say: 'only the hole is left' }, 'elephant|elephants|слон|слоны|elefant|slony|slon': { pose: 'proud', style: 'herd', say: 'elephants all the way down' }, 'many|crowd|people|люди|толпа|menschen': { pose: 'walking', style: 'herd', say: 'a crowd' },
};
const BOOK = Object.entries(D).flatMap(([keys, v]) => keys.split('|').map((k) => [k, v]));
// How a word sounds: round ones become round elephants, sharp ones pointed.
const ROUND = 'boumlnwgdобмлнуювдœüöä', SHARP = 'ktipzxcqsfeйкктипзхцчшщсфеы', ROUNDED = ['balloon', 'pebbles', 'bubbles', 'melted', 'discs', 'clay', 'wire', 'peel'], POINTED = ['crystal', 'spikes', 'shatter', 'facet', 'deco', 'slices', 'cells', 'lattice', 'terrace', 'temple'];

/** The same words always give the same elephant. */
export function fromWords(text) {
  const words = text.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, ' ').split(/\s+/).filter(Boolean), key = words.join(' ') || 'elephant', R = random(`word ${key}`), pick = (a) => a[Math.floor(R() * a.length)], letters = [...key.replace(/ /g, '')];
  const found = words.map((w) => BOOK.find(([k]) => k === w) ?? (w.length > 4 ? BOOK.find(([k]) => k.length > 4 && (w.startsWith(k) || k.startsWith(w))) : null)).filter(Boolean).map(([, v]) => v), round = letters.filter((l) => ROUND.includes(l)).length, sharp = letters.filter((l) => SHARP.includes(l)).length, tone = (round - sharp) / Math.max(1, letters.length), said = [];
  const d = fresh(), known = Object.assign({}, ...[...found].reverse());
  strike(d, known.pose ?? pick(Object.keys(POSES)), R() < 0.5);
  d.style = known.style ?? (known.stuff || known.idea ? 'clay' : pick(tone >= 0 ? ROUNDED : POINTED));
  d.look = { likeness: known.pose ? 1 : 0.7 + 0.3 * R(), exaggerate: Math.min(0.85, Math.max(0, letters.length - 5) * 0.07), chance: known.pose ? 0.08 : 0.3 * R(), seed: Math.floor(R() * 1e6), detail: STYLES[d.style].detail ? 0.25 + 0.6 * R() : 0.5 };
  d.stuff.all = known.stuff ?? (known.idea ? null : pick(Object.keys(STUFF)));
  if (d.stuff.all === null) delete d.stuff.all;
  for (const f of found.slice(1)) if (f.stuff) d.stuff.parts[pick(['trunk', 'ears', 'legs', 'head'])] = f.stuff; // a second meaning goes into a part
  for (const [k, kind] of Object.entries(Object.assign({}, ...found.map((f) => f.more ?? {})))) d.more[k].kind = kind;
  if (!found.length && R() < 0.5) { const k = pick(['hat', 'back', 'held', 'hair', 'wings', 'feet']); d.more[k].kind = pick(Object.keys(KINDS[k]).slice(1)); }
  Object.assign(d.odd, known.odd ?? {});
  if (known.idea) d.idea = structuredClone(known.idea);
  const p = d.pose;
  p.body.belly = known.belly ?? tone * 1.1; p.ears.s *= known.ears ?? 1 + 0.5 * R() * (tone > 0 ? 1 : -0.4); p.head.s *= known.head ?? 1; if (known.legs) p.body.y *= known.legs; if (known.tusks) p.tusks.tip = p.tusks.tip.map((v, i) => [0.22, -0.2, 0.15][i] + (v - [0.22, -0.2, 0.15][i]) * known.tusks);
  p.trunk.p = p.trunk.p.map((q, i) => (i ? q.map((v, a) => p.trunk.p[0][a] + (v - p.trunk.p[0][a]) * Math.min(1.7, 0.75 + letters.length * 0.05)) : q));
  const papers = ['#c3dae4', '#d5dee3', '#f0c9b0', '#bcd8c4', '#e6cfdc', '#c3dae4', '#bcd8c4', '#d5dee3', '#1f4e6e', '#b8462c', '#d6a32b', '#124a4b', '#d9939a', '#4b2847', '#8db4bd', '#7a2422', '#c27c3a', '#27463f', '#cfc3ae'], clays = ['#efe6d8', '#d9c6a5', '#b9764a', '#c8372d', '#e0457b', '#d2a24a', '#5b8f7a', '#2f5d8a', '#8a8f94'];
  d.paper = pick(papers); d.colour = pick(clays); d.name = text.trim().slice(0, 60); d.word = d.name;
  said.push(found.length ? found.map((f) => f.say).join('; ') : tone > 0.12 ? 'a round word, so a round elephant' : tone < -0.12 ? 'a sharp word, so a pointed elephant' : 'neither round nor sharp');
  if (letters.length > 9) said.push('a long word, so a long trunk');
  if (!found.length) said.push(`made of ${STUFF[d.stuff.all].name.toLowerCase()}`);
  const told = said.join(', ');
  return { doc: d, why: `${told[0].toUpperCase()}${told.slice(1)}.` };
}

const N = 64, M = 18;
/** Turns a recording into a picture of its sound: time by pitch, and what it says about the singer. */
export function listen(samples, rate) {
  // Trim the silence at both ends
  const win = 1024; let most = 1e-6; for (let i = 0; i < samples.length; i++) most = Math.max(most, Math.abs(samples[i]));
  let a = 0, b = samples.length - 1; const loud = (i) => { let s = 0; for (let k = 0; k < 256; k++) s += (samples[i + k] ?? 0) ** 2; return Math.sqrt(s / 256) > most * 0.045; };
  while (a < b - win * 2 && !loud(a)) a += 256; while (b > a + win * 2 && !loud(b - 256)) b -= 256;
  const long = (b - a) / rate, grid = new Float32Array(N * M), env = [], notes = [], re = new Float32Array(win), im = new Float32Array(win);
  const fft = () => { for (let i = 1, j = 0; i < win; i++) { let bit = win >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) ([re[i], re[j]] = [re[j], re[i]]), ([im[i], im[j]] = [im[j], im[i]]); } for (let l = 2; l <= win; l <<= 1) { const w = (-2 * Math.PI) / l; for (let i = 0; i < win; i += l) for (let k = 0; k < l / 2; k++) { const c = Math.cos(w * k), s = Math.sin(w * k), x = i + k, y = x + l / 2, r = re[y] * c - im[y] * s, q = re[y] * s + im[y] * c; re[y] = re[x] - r; im[y] = im[x] - q; re[x] += r; im[x] += q; } } };
  for (let t = 0; t < N; t++) {
    const at = Math.floor(a + ((b - a - win) * t) / (N - 1)); let e = 0;
    for (let i = 0; i < win; i++) { const v = samples[at + i] ?? 0; e += v * v; re[i] = v * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / win)); im[i] = 0; }
    fft(); env.push(Math.sqrt(e / win) / most);
    let top = 0, note = 0; for (let k = 2; k < win / 2; k++) { const m = Math.hypot(re[k], im[k]), f = (k * rate) / win; if (m > top && f < 1600) (top = m), (note = f); const band = Math.floor(M * (Math.log2(Math.max(f, 90) / 90) / Math.log2(7000 / 90))); if (band < M) grid[t * M + band] = Math.max(grid[t * M + band], m); }
    notes.push(note);
  }
  let peak = 1e-9; for (const v of grid) peak = Math.max(peak, v);
  const bytes = new Uint8Array(N * M); let sum = 0;
  for (let i = 0; i < bytes.length; i++) { const v = Math.max(0, 1 + Math.log10(grid[i] / peak + 1e-6) / 2.3); bytes[i] = Math.round(255 * v ** 1.4); sum += bytes[i]; }
  const good = notes.filter((_, i) => env[i] > 0.12), pitch = good.sort((x, y) => x - y)[good.length >> 1] ?? 220, first = notes.slice(0, N / 3).reduce((s, v) => s + v, 0), last = notes.slice(-N / 3).reduce((s, v) => s + v, 0);
  let bursts = 0; for (let i = 1; i < N; i++) if (env[i] > 0.3 && env[i - 1] <= 0.3) bursts++;
  return { sound: { n: N, m: M, data: btoa(String.fromCharCode(...bytes)), mean: sum / bytes.length / 255 }, long, pitch, rising: last > first * 1.08 ? 1 : last < first * 0.92 ? -1 : 0, bursts: Math.max(1, bursts), loud: env.reduce((s, v) => s + v, 0) / N };
}
/** Sounds to try without a microphone, made from nothing. */
export const SOUNDS = {
  trumpet: { name: 'An elephant trumpeting', make: (t) => { const f = 340 + 260 * Math.min(1, t * 2.2) - 180 * Math.max(0, t - 1.1), g = Math.min(1, t * 9) * Math.max(0, 1 - Math.max(0, t - 1.2) * 1.4); let s = 0; for (let k = 1; k < 13; k++) s += Math.sin(6.28318 * f * k * t + 2.2 * Math.sin(38 * t)) / k ** 0.75; return s * g * (0.75 + 0.25 * Math.sin(190 * t)); }, long: 1.9 },
  lullaby: { name: 'A lullaby', make: (t) => { const n = [392, 392, 466, 392, 392, 466, 392, 466, 622, 587, 523, 523, 466], i = Math.min(12, Math.floor(t / 0.42)), u = (t / 0.42) % 1; return (Math.sin(6.28318 * n[i] * t) + 0.35 * Math.sin(12.566 * n[i] * t)) * Math.exp(-2.1 * u) * Math.min(1, u * 14); }, long: 5.4 },
  thunder: { name: 'Thunder', make: (t, r) => { const g = Math.exp(-1.1 * t) + 0.7 * Math.exp(-3 * Math.abs(t - 1.1)) + 0.5 * Math.exp(-4 * Math.abs(t - 1.9)); return (r() * 2 - 1) * g * (0.35 + 0.65 * Math.exp(-6 * t)) + Math.sin(6.28 * (52 - 8 * t) * t) * g * 1.6; }, long: 3 },
  heart: { name: 'A heartbeat', make: (t) => { const u = t % 0.85, k = (v) => (v < 0 ? 0 : Math.exp(-22 * v) * Math.sin(6.28318 * 58 * v)); return 2 * k(u) + 1.3 * k(u - 0.24); }, long: 4.2 },
  laugh: { name: 'Laughing', make: (t, r) => { const u = (t * 5.2) % 1, f = 300 - 34 * t; let s = 0; for (let k = 1; k < 9; k++) s += Math.sin(6.28318 * f * k * t) / k; return (s + 0.5 * (r() - 0.5)) * Math.exp(-5 * u) * Math.min(1, u * 20) * Math.exp(-0.35 * t); }, long: 2.6 },
};
export function sample(id) { const { make, long } = SOUNDS[id], rate = 16000, r = random(id), out = new Float32Array(Math.floor(long * rate)); for (let i = 0; i < out.length; i++) out[i] = make(i / rate, r); return listen(out, rate); }

/** The elephant that belongs to a voice. */
export function fromVoice(v, from) {
  const d = { ...fresh(), paper: from?.paper ?? '#c3dae4' }, high = Math.max(0, Math.min(1, Math.log2(v.pitch / 90) / 3.2)), long = Math.min(1, v.long / 5);
  strike(d, v.rising > 0 ? 'trumpeting' : v.rising < 0 ? 'grazing' : v.loud > 0.4 ? 'charging' : v.bursts > 3 ? 'marching' : 'proud');
  d.look.detail = 0;
  const p = d.pose;
  Object.assign(p.body, { l: 0.72 + 0.3 * long, h: 0.62 - 0.16 * high, w: 0.58 - 0.16 * high, belly: 0.5 - high }); p.legs.r = 0.2 - 0.06 * high; p.ears.s = 0.8 + 0.8 * v.loud;
  p.trunk.p = p.trunk.p.map((q, i) => (i ? q.map((x, a) => p.trunk.p[0][a] + (x - p.trunk.p[0][a]) * (0.85 + 0.55 * long)) : q));
  d.idea = { kind: 'sung', sound: v.sound, loud: 0.65 };
  const why = `${high > 0.55 ? 'A high voice, so a slender elephant' : high < 0.3 ? 'A deep voice, so a heavy elephant' : 'A voice in the middle'}, ${v.rising > 0 ? 'rising, so the trunk goes up' : v.rising < 0 ? 'falling, so the trunk goes down' : 'on one level'}, ${v.long.toFixed(1)} seconds long.`;
  return { doc: d, why };
}
