import { nameOf, moves } from './dials.js';
import { BUILDS, sized, mixed } from './builds.js';
import { SHOWS } from './shows.js';
import { placed, toPDF } from './paper.js';
import '@fontsource-variable/rubik';
import { grams, toSTL, to3MF, save } from '../export.js';
import { read, write } from '../store.js';
import { PARTS, odd, derive, add, sub, len } from './skeleton.js';
import { put } from './posing.js';
import { STYLES } from './styles.js';
import { KINDS, ALL, EXTRAS, more } from './extras.js';
import { SHAPES, FLATS, plan, freed, finder, warpOf, trunkOf } from './plan.js';
import { handles, nearest, drag } from './edit.js';
import { fresh, another, nine, PAPERS, LIGHT, CLAYS } from './surprise.js';
import { POSES, CURVES, strike, bendTrunk, vary, mirror } from './poses.js';
import { View, Portraits } from './view.js';
import { IDEAS, ideaTools, kindOf, inked } from './ideas.js';
import { toHash, fromHash, isShared } from './share.js';
import { cutout } from './cutout.js';
import { STUFF, KINDS_OF, nature } from './stuff.js';
import { fromWords, fromVoice, sample } from './origins.js';
import { voices } from './voice.js';
import { marriages, wed, couple, ofDoc, ofGallery, SLUGS, thanks } from './marriage.js';
import { CROSS } from './crossings.js';
import { zoo, COUNT } from './zoo.js';
import { wardrobe, surpriseOutfit } from './wardrobe.js';
import { PLACES, isDressed, tidyWear } from './wear.js';
import { MOODS, lightOf, tidyLight } from './light.js';
import { Dream } from './dream.js';
import { imagine, title, THEMES } from './visions.js';
import './air.js';
/** A scene with a wall or a stage in it says from where it wants to be seen; everybody else is seen from the side. */
const bestSide = () => (doc.idea?.kind === 'cross' ? CROSS[doc.idea.animal]?.view : undefined);

const $ = (id) => document.getElementById(id);
const all = (q, root = document) => [...root.querySelectorAll(q)];
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const NAMES = { body: 'Body', head: 'Head', trunk: 'Trunk', ears: 'Ears', tusks: 'Tusks', legs: 'Legs', tail: 'Tail', eyes: 'Eyes', mouth: 'Mouth', feet: 'Feet', hair: 'Hair', wings: 'Wings', back: 'Back', hat: 'Hat', held: 'Holds' };

const view = new View($('view'));
window.maker = { view }; // used by the tests
const portraits = new Portraits();
view.lightFrom(`${import.meta.env.BASE_URL}light/studio.hdr`).then(() => portraits.lightFrom(view.hdr)).catch(() => {});

// The document and its history

const mine = valid(read('slony-draft', null)); // what was on the table here before
if (mine?.paper === '#1f4e6e' && !read('slony-light-look', false)) mine.paper = fresh().paper; // the usual backdrop used to be dark
write('slony-light-look', true);
let guest = isShared(location.hash) ? await fromHash(location.hash).then(valid).catch(() => null) : undefined; // an elephant that came with the link
let doc = guest ?? mine ?? another();
const past = guest && mine ? [JSON.stringify(mine)] : [], future = [];
let settled = JSON.stringify(doc); // the last state that undo knows
let backlit = false; // the next new elephant is shown before the sun
let part = null, chosen = -1, tab = 'pose', stats = null;

function valid(d) {
  try {
    if (d?.v !== 1 || !STYLES[d.style]) return null;
    const out = { ...fresh(), ...d, look: { ...fresh().look, ...d.look }, pose: { ...fresh().pose, ...d.pose }, more: Object.fromEntries(Object.entries(more()).map(([k, v]) => [k, { ...v, ...d.more?.[k] }])), odd: { ...odd(), ...d.odd }, mix: { ...d.mix } };
    out.wear = tidyWear(d.wear); if (!out.wear) delete out.wear;
    out.light = tidyLight(d.light); if (!out.light) delete out.light;
    plan(out); // throws when something essential is missing
    return out;
  } catch {
    return null;
  }
}
/** While dragging: show it, but do not write history yet. */
function change(next) {
  doc = next;
  work.touch();
  knobs();
}
/** A finished step, which undo can take back. */
function commit(next = doc, fit = false) {
  doc = next;
  if (fit) work.fit = true;
  const now = JSON.stringify(doc);
  if (now !== settled) {
    past.push(settled);
    if (past.length > 400) past.shift();
    future.length = 0;
    settled = now;
    if (past.length > 1) setTimeout(() => helped?.());
    if (isShared(location.hash)) history.replaceState(null, '', location.pathname + location.search); // from now on it is another elephant
    write('slony-draft', doc);
  }
  refresh();
}
function travel(from, to) {
  if (!from.length) return;
  to.push(settled);
  settled = from.pop();
  doc = JSON.parse(settled);
  write('slony-draft', doc);
  chosen = Math.min(chosen, doc.shapes.length - 1);
  refresh();
}
/** New elephants stand in the light that is on. */
const sameLight = () => (doc.light ? { light: structuredClone(doc.light) } : {});
const undo = () => travel(past, future), redo = () => travel(future, past);
const edit = (f) => { const next = structuredClone(doc); f(next); return next; };

// The workers: a fast one for drafts while you drag, a patient one for the fine surface

class Lane {
  jobs = new Map();
  n = 0;
  start() {
    this.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    this.worker.onmessage = ({ data }) => { const job = this.jobs.get(data.id); this.jobs.delete(data.id); data.error ? job.bad(new Error(data.error)) : job.good(data); };
  }
  /** With `drop`, the job may be given up when the elephant changes; it then answers null. */
  ask(d, options, drop = false) {
    if (!this.worker) this.start();
    return new Promise((good, bad) => { const id = ++this.n; this.jobs.set(id, { good, bad, drop }); this.worker.postMessage({ id, doc: d, options: { size: +$('height').value, ...options, base: document.baseURI } }); });
  }
  /** Stops work on an elephant that is already out of date, so that the next one need not wait. */
  clear() {
    if (!this.jobs.size || [...this.jobs.values()].some((j) => !j.drop)) return;
    this.worker.terminate();
    this.worker = null;
    for (const j of this.jobs.values()) j.good(null);
    this.jobs.clear();
  }
}
const quick = new Lane(), slow = new Lane();
const work = {
  version: 0, busy: false, cell: 0.05, fit: true,
  touch() {
    this.version++;
    if (isFolded()) folding(false);
    $('finer').hidden = false;
    slow.clear();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.fine(), 260);
    this.draft();
  },
  async draft() {
    if (this.busy) return;
    this.busy = true;
    const v = this.version;
    try {
      const mesh = await quick.ask(doc, { cell: this.cell });
      // As fine as this computer can follow the hand.
      this.cell = Math.min(0.075, Math.max(0.034, this.cell * (mesh.ms > 60 ? 1.08 : mesh.ms < 30 ? 0.95 : 1)));
      if (v >= (this.shown ?? 0) && this.fineAt !== this.version) { this.shown = v; view.show(mesh, doc); play(); quick2(); }
    } finally {
      this.busy = false;
    }
    if (v !== this.version) this.draft();
  },
  /** When you stop to look: once more, as fine as it will be printed. */
  async closeUp(v, ms) {
    if (matchMedia('(pointer: coarse)').matches || ms > 5000 || (flowing && moves(doc.idea))) return void ($('finer').hidden = true);
    await new Promise((f) => setTimeout(f, 900));
    if (v !== this.version || document.hidden) return;
    const mesh = await slow.ask(doc, { cell: STYLES[doc.style].natural || doc.stuff?.all || Object.keys(doc.stuff?.parts ?? {}).length ? 0.0085 : 0.0105, mm: +$('height').value }, true);
    if (v === this.version) $('finer').hidden = true;
    if (!mesh?.stats || v !== this.version || isFolded()) return;
    this.closeAt = v;
    view.show(mesh, doc);
    play();
  },
  async fine() {
    const v = this.version, mesh = await slow.ask(doc, { cell: doc.idea?.kind === 'move' ? 0.0125 : 0.0165, mm: +$('height').value }, true).catch(() => { say('This elephant could not be loaded. Check the connection and try again.'); return null; });
    if (!mesh && v === this.version) $('finer').hidden = true;
    if (!mesh || v !== this.version) return;
    this.fineAt = v;
    if (!mesh.stats) return say('Nothing is left of the elephant. Undo the last step.');
    say();
    stats = mesh.stats; this.shownMesh = mesh;
    view.show(mesh, doc);
    wear.check(isDressed(doc) ? mesh.part : null);
    play();
    if (this.fit) (this.fit = false), backlit ? view.against(stats) : view.fit(stats, bestSide()), (backlit = false);
    report();
    quick2();
    this.closeUp(v, mesh.ms);
  },
};
function say(text = '') { $('status').textContent = text; }

// Every style as a picture

const strip = () => {};
const tiles = Object.entries(STYLES).map(([id, style]) => {
  const b = el('button', { type: 'button', title: style.name }, el('img', { src: `${import.meta.env.BASE_URL}kinds/style-${id}.webp`, alt: '', loading: 'lazy', width: 200, height: 175 }), el('span', { textContent: style.name }));
  b.setAttribute('role', 'radio');
  b.dataset.style = id;
  b.addEventListener('click', () => commit(edit((d) => { d.style = id; d.look.detail = 0.5; d.base = null; })));
  $('styles').append(b);
  return { id, b };
});

// Panels

function slider(label, value, min, max, set, ends) {
  const input = el('input', { type: 'range', min, max, step: (max - min) / 200, value });
  input.addEventListener('input', () => change(edit((d) => set(d, +input.value))));
  input.addEventListener('change', () => commit());
  return el('label', { className: 'slide' }, el('span', { textContent: label }), input, ...(ends ? [el('small', {}, el('i', { textContent: ends[0] }), el('i', { textContent: ends[1] }))] : []));
}
const reachOf = (p) => p.slice(1).reduce((n, q, i) => n + len(sub(q, p[i])), 0);
/** A posed elephant gets a plate by itself when it would fall over. */
const steady = (d) => { d.base ??= 'auto'; };
/** A slider for one number of the pose; `rest` is what it is when nothing was changed. */
const dial = (label, part, key, min, max, rest = 0, ends) => slider(label, doc.pose[part][key] ?? rest, min, max, (d, v) => { d.pose[part][key] = Math.abs(v - rest) < (max - min) * 0.012 ? rest : v; steady(d); }, ends);
/** Colours one beside the other, each with its name. */
const inks = (list) => el('div', { className: 'inks' }, ...list.map(([name, value, set]) => { const i = el('input', { type: 'color', value }); i.addEventListener('input', () => change(edit((d) => set(d, i.value)))); i.addEventListener('change', () => { commit(); refreshIdeas(); }); return el('label', {}, i, el('span', { textContent: name })); }));
const choice = (label, options, value, set) => {
  const pick = el('select', {}, ...Object.entries(options).map(([k, t]) => new Option(t, k, false, k === value)));
  pick.addEventListener('change', () => commit(edit((d) => { set(d, pick.value); steady(d); })));
  return el('label', { className: 'choice' }, label, pick);
};
const tick = (label, value, set) => { const i = el('input', { type: 'checkbox', checked: value }); i.addEventListener('change', () => commit(edit((d) => { set(d, i.checked); steady(d); }))); return el('label', { className: 'tick' }, i, label); };
/** Extra parts: which kind, and the sliders that go with it. */
const extra = (part, label, ...dials) => {
  const m = doc.more[part], none = ['none', 'plain'].includes(m.kind) && part !== 'eyes';
  return [choice(label, KINDS[part], m.kind, (d, v) => { d.more[part].kind = v; }), ...(none ? [] : [['Size', 's', 0.4, 2], ...dials]).map(([name, key, min, max, ends, whole]) => slider(name, m[key], min, max, (d, v) => { d.more[part][key] = whole ? Math.round(v) : v; steady(d); }, ends))];
};
const PANELS = {
  trunk: () => [
    choice('Curve', { '': 'As it is', down: 'Down', up: 'Up', forward: 'Forward', curled: 'Curled', back: 'Over the back', high: 'High up', ground: 'On the ground', mouth: 'To the mouth', sniff: 'Sniffing', reach: 'Reaching out', swan: 'Like a swan', swing: 'Swinging', wave: 'Waving', rest: 'At rest' }, '', (d, v) => CURVES[v] && bendTrunk(d.pose, v)),
    slider('Length', reachOf(doc.pose.trunk.p), 0.5, 4, (d, v) => { const p = d.pose.trunk.p, k = v / reachOf(p); d.pose.trunk.p = p.map((q) => add(p[0], sub(q, p[0]), k)); }),
    slider('Thickness', doc.pose.trunk.r[2], 0.05, 0.36, (d, v) => { const k = v / d.pose.trunk.r[2]; d.pose.trunk.r = d.pose.trunk.r.map((r) => r * k); }),
    slider('Root', doc.pose.trunk.r[0] / doc.pose.trunk.r[2], 0.6, 2.4, (d, v) => { const r = d.pose.trunk.r; r[0] = r[2] * v; r[1] = r[2] * (1 + (v - 1) * 0.5); }, ['Slim', 'Broad']),
    slider('Tip', doc.pose.trunk.r[5] / doc.pose.trunk.r[2], 0.2, 2, (d, v) => { const r = d.pose.trunk.r; for (const i of [3, 4, 5]) r[i] = r[2] * (1 + (v - 1) * ((i - 2) / 3)); }, ['Pointed', 'Wide']),
    choice('End of the trunk', { '': 'As the style has it', plain: 'Two nostrils', finger: 'One finger (Asian)', fingers: 'Two fingers (African)', bell: 'Trumpet' }, doc.pose.trunk.end ?? '', (d, v) => { d.pose.trunk.end = v; }),
  ],
  ears: () => [
    choice('Shape', { african: 'African', asian: 'Asian', round: 'Round', butterfly: 'Butterfly', leaf: 'Leaf', bat: 'Bat', cat: 'Cat' }, doc.pose.ears.shape ?? 'african', (d, v) => { d.pose.ears.shape = v; }),
    slider('Size', doc.pose.ears.s, 0.25, 3, (d, v) => { d.pose.ears.s = v; }),
    dial('Height', 'ears', 'tall', 0.4, 2.2, 1, ['Low', 'Tall']),
    dial('Width', 'ears', 'wide', 0.4, 2.2, 1, ['Narrow', 'Wide']),
    slider('Open', doc.pose.ears.spread, 0.15, 1.9, (d, v) => { d.pose.ears.spread = v; }, ['Folded back', 'Wide open']),
    dial('One further open', 'ears', 'apart', -0.8, 0.8, 0, ['Left ear', 'Right ear']),
    dial('Droop', 'ears', 'droop', -1.3, 1.3, 0, ['Perked up', 'Hanging']),
    slider('Place', doc.pose.ears.lift, -0.4, 0.5, (d, v) => { d.pose.ears.lift = v; }, ['Low', 'High']),
  ],
  tusks: () => [
    tick('With tusks', doc.pose.tusks.on, (d, v) => { d.pose.tusks.on = v; }),
    slider('Length', len(sub(doc.pose.tusks.tip, TUSK)), 0.12, 1.8, (d, v) => { const g = sub(d.pose.tusks.tip, TUSK); d.pose.tusks.tip = add(TUSK, g, v / (len(g) || 1)); }),
    slider('Thickness', doc.pose.tusks.r, 0.03, 0.14, (d, v) => { d.pose.tusks.r = v; }),
    dial('Curve', 'tusks', 'bow', -1, 1, 0, ['Bent down', 'Bent up']),
    slider('Direction', doc.pose.tusks.tip[1], -0.9, 0.6, (d, v) => { d.pose.tusks.tip[1] = v; }, ['Down', 'Up']),
    slider('Spread', doc.pose.tusks.tip[2], -0.1, 0.9, (d, v) => { d.pose.tusks.tip[2] = v; }, ['Crossed', 'Wide']),
  ],
  head: () => [
    slider('Size', doc.pose.head.s, 0.4, 2.2, (d, v) => { d.pose.head.s = v; }),
    dial('Length', 'head', 'long', 0.6, 1.8, 1, ['Short face', 'Long face']),
    dial('Width', 'head', 'wide', 0.6, 1.8, 1, ['Narrow', 'Broad']),
    slider('Neck', doc.pose.head.x, -0.4, 1.1, (d, v) => { d.pose.head.x = v; }, ['Short', 'Long']),
    slider('Height', doc.pose.head.y, -0.7, 1.4, (d, v) => { d.pose.head.y = v; }, ['Low', 'High']),
    dial('Nod', 'head', 'nod', -1.6, 1.6, 0, ['Down', 'Up']),
    dial('Turn', 'head', 'turn', -1.7, 1.7, 0, ['Away', 'Towards you']),
    dial('Tilt', 'head', 'tilt', -1, 1),
  ],
  body: () => [
    slider('Length', doc.pose.body.l, 0.3, 1.9, (d, v) => { d.pose.body.l = v; }),
    slider('Height', doc.pose.body.h, 0.2, 1.3, (d, v) => { d.pose.body.h = v; }),
    slider('Width', doc.pose.body.w, 0.16, 1.3, (d, v) => { d.pose.body.w = v; }),
    dial('Belly', 'body', 'belly', -1, 1, 0, ['Lean', 'Round']),
    dial('Weight', 'body', 'chest', -1, 1, 0, ['Big rump', 'Big chest']),
    dial('Back', 'body', 'arch', -1, 1, 0, ['Hollow', 'Round']),
    dial('Curl', 'body', 'curl', -1, 1, 0, ['Away', 'Towards you']),
    dial('Tilt', 'body', 'pitch', -1.4, 1.5, 0, ['Head down', 'Head up']),
    dial('Roll', 'body', 'roll', -Math.PI, Math.PI),
    tick('Rests on the floor', Boolean(doc.pose.body.rest), (d, v) => { d.pose.body.rest = v; }),
  ],
  legs: () => [
    slider('Length', doc.pose.body.y, 0.35, 2.2, (d, v) => { d.pose.body.y = v; }),
    slider('Thickness', doc.pose.legs.r, 0.06, 0.36, (d, v) => { d.pose.legs.r = v; }),
    dial('Shape', 'legs', 'flare', -1, 1, 0, ['Slim ankles', 'Bell feet']),
    dial('Stance', 'legs', 'stance', 0.4, 2, 1, ['Narrow', 'Wide']),
    (() => { const b = el('button', { type: 'button', textContent: 'Straighten the legs' }); b.addEventListener('click', () => commit(edit((d) => { d.pose.legs.feet = [[0, 0], [0, 0], [0, 0], [0, 0]]; }))); return b; })(),
  ],
  tail: () => [
    slider('Length', len(doc.pose.tail.tip), 0.12, 1.6, (d, v) => { const t = d.pose.tail.tip, k = v / (len(t) || 1); d.pose.tail.tip = t.map((q) => q * k); }),
    slider('Thickness', doc.pose.tail.r, 0.03, 0.14, (d, v) => { d.pose.tail.r = v; }),
    dial('Bend', 'tail', 'bend', -1, 1, 0, ['Inwards', 'Outwards']),
    choice('End of the tail', { '': 'As the style has it', tuft: 'Tuft', ball: 'Ball', heart: 'Heart', star: 'Star', fish: 'Fish tail' }, doc.pose.tail.end ?? '', (d, v) => { d.pose.tail.end = v; }),
    ...(doc.pose.tail.end ? [dial('Size of the end', 'tail', 'big', 0.5, 2.2, 1)] : []),
  ],
  eyes: () => extra('eyes', 'Kind of eyes', ['Place', 'x', -1, 0.6, ['Back', 'Front']], ['Height', 'y', -1, 1, ['Low', 'High']]),
  mouth: () => extra('mouth', 'Mouth', ['How far open', 'open', 0, 1]),
  feet: () => extra('feet', 'Kind of feet', ...(['toes', 'claws'].includes(doc.more.feet.kind) ? [['Number of toes', 'n', 2, 7, null, true]] : [])),
  hair: () => extra('hair', 'Hair'),
  wings: () => extra('wings', 'Wings', ['Raised', 'up', 0, 1, ['Flat', 'Up']], ['Swept', 'back', 0, 1, ['Forward', 'Back']]),
  back: () => extra('back', 'On the back', ...(['plates', 'spikes'].includes(doc.more.back.kind) ? [['Number', 'n', 2, 12, null, true]] : [])),
  hat: () => extra('hat', 'On the head'),
  held: () => extra('held', 'In the trunk'),
};
const TUSK = [0.22, -0.2, 0.15]; // where a tusk starts
/** Puts one part back to what it is in its pose, or takes an extra part away. */
function resetPart(d) {
  if (d.stuff) delete d.stuff.parts[part];
  if (EXTRAS.includes(part)) return (d.more[part] = more()[part]);
  d.pose[part] = strike(fresh(), d.pose.id ?? 'standing').pose[part];
  if (part === 'legs') d.pose.body.y = fresh().pose.body.y;
  delete d.mix[part];
  if (d.stuff) delete d.stuff.parts[part];
}

// Materials, for all of it or for one part

const stuffOf = (d) => (d.stuff ??= { all: null, parts: {} });
const MATTER = Object.fromEntries(KINDS_OF.map((of) => [of, Object.entries(STUFF).filter(([, m]) => m.of === of)]));
function partStuff() {
  const pick = el('select', {}, new Option('Same as the rest', ''), ...Object.entries(MATTER).map(([of, list]) => { const g = el('optgroup', { label: of }); g.append(...list.map(([id, m]) => new Option(m.name, id, false, doc.stuff?.parts?.[part] === id))); return g; }));
  pick.addEventListener('change', () => commit(edit((d) => { const s = stuffOf(d); if (pick.value) s.parts[part] = pick.value; else delete s.parts[part]; })));
  const own2 = doc.stuff?.parts?.[part];
  return [el('label', { className: 'choice' }, `${NAMES[part]} made of`, pick), ...(own2 ? stuffDials(own2) : [])];
}
/** The settings of one material: size, relief, shine and a colour over it. */
function stuffDials(id) {
  const t = doc.stuff?.tune?.[id] ?? {}, set = (key) => (d, v) => { ((stuffOf(d).tune ??= {})[id] ??= {})[key] = v; }, { pattern, relief } = nature(id);
  const { roughness = 0.5 } = STUFF[id].pbr ?? {};
  return [
    ...(pattern ? [slider('Size of the pattern', t.scale ?? 0, -1.2, 1.2, set('scale'), ['Fine', 'Coarse'])] : []), ...(relief ? [slider('Relief', t.high ?? 1, 0, 2.2, set('high'), ['Smooth', 'Deep'])] : []),
    slider('Shine', t.shine ?? clamp1((0.95 - roughness) / 0.93), 0, 1, set('shine'), ['Dull', 'Mirror']),
    inks([['Colour over it', t.colour ?? '#d9423a', (d, v) => { set('colour')(d, v); }]]), ...(t.colour ? [slider('How much of it', t.much ?? 0.7, 0, 1, set('much'), ['None', 'All'])] : []),
    ...(Object.keys(t).length ? [(() => { const b = el('button', { type: 'button', textContent: 'Back to the real material' }); b.addEventListener('click', () => commit(edit((d) => { delete d.stuff.tune[id]; }))); return b; })()] : []),
  ];
}
const clamp1 = (v) => Math.min(1, Math.max(0, v));
const stuffTile = (id, name) => {
  const b = el('button', { type: 'button', title: name }, id ? el('img', { src: `${import.meta.env.BASE_URL}stuff/${id}.webp`, alt: '', loading: 'lazy', width: 160, height: 140 }) : el('i'), el('span', { textContent: name }));
  b.setAttribute('role', 'radio');
  b.dataset.stuff = id;
  b.addEventListener('click', () => commit(edit((d) => { stuffOf(d).all = id || null; })));
  return b;
};
$('stuff').append(stuffTile('', 'Plain colour'), ...Object.entries(MATTER).flatMap(([of, list]) => [el('h3', { textContent: of }), ...list.map(([id, m]) => stuffTile(id, m.name))]));
$('patch').addEventListener('click', () => commit(edit((d) => { const s = stuffOf(d), ids = Object.keys(STUFF), any = () => ids[Math.floor(Math.random() * ids.length)]; s.all = any(); s.parts = Object.fromEntries(ALL.map((p) => [p, any()])); })));
$('unpatch').addEventListener('click', () => commit(edit((d) => { d.stuff = { all: null, parts: {} }; })));

/** Any part can be built in another style than the rest. */
function partStyle() {
  const pick = el('select', {}, new Option('Same as the rest', ''), ...Object.entries(STYLES).filter(([id]) => id !== 'facet' && id !== doc.style).map(([id, s]) => new Option(s.name, id, false, doc.mix[part] === id)));
  pick.addEventListener('change', () => commit(edit((d) => { if (pick.value) d.mix[part] = pick.value; else delete d.mix[part]; })));
  return el('label', { className: 'choice' }, `Style of the ${NAMES[part].toLowerCase()}`, pick);
}

// Weird: more of everything, and bent space

const COUNTS = [['trunks', 'Trunks', 1, 7], ['heads', 'Heads', 1, 3], ['legs', 'Pairs of legs', 1, 7], ['ears', 'Pairs of ears', 0, 5], ['tusks', 'Pairs of tusks', 0, 5], ['eyes', 'Eyes', 0, 12]];
const BENDS = [['twist', 'Twist', -1, ['Left', 'Right']], ['lean', 'Lean', -1, ['Back', 'Forward']], ['wave', 'Wave', 0, ['Calm', 'Seasick']], ['taper', 'Weight', -1, ['Small on top', 'Big on top']], ['melt', 'Melt', 0, ['Solid', 'Puddle']]];
const counters = COUNTS.map(([key, name, min, max]) => {
  const out = el('output'), less = el('button', { type: 'button', textContent: '−' }), more = el('button', { type: 'button', textContent: '+' });
  less.setAttribute('aria-label', `Fewer: ${name}`);
  more.setAttribute('aria-label', `More: ${name}`);
  const step = (by) => commit(edit((d) => { d.odd[key] = Math.min(max, Math.max(min, d.odd[key] + by)); if (key === 'tusks' && by > 0) d.pose.tusks.on = true; }));
  less.addEventListener('click', () => step(-1));
  more.addEventListener('click', () => step(1));
  $('counts').append(el('div', { className: 'count' }, el('span', { textContent: name }), less, out, more));
  return () => { const v = doc.odd[key]; out.textContent = v; less.disabled = v <= min; more.disabled = v >= max; };
});
const benders = BENDS.map(([key, name, min, ends]) => {
  const input = el('input', { type: 'range', min, max: 1, step: 0.01 });
  input.addEventListener('input', () => change(edit((d) => { d.odd[key] = Math.abs(input.value) < 0.03 ? 0 : +input.value; })));
  input.addEventListener('change', () => commit());
  $('bends').append(el('label', { className: 'slide' }, el('span', { textContent: name }), input, el('small', {}, el('i', { textContent: ends[0] }), el('i', { textContent: ends[1] }))));
  return () => { input.value = doc.odd[key]; };
});
$('calm').addEventListener('click', () => commit(edit((d) => { d.odd = odd(); d.mix = {}; })));

// Ideas

let cardPlays = false, cardSeen = false, reeling = true, moving = true, dark = false, labels = true, theatre = false, spinning = !matchMedia('(prefers-reduced-motion: reduce)').matches;
/** A crossing can get a job, too: then the idea keeps in mind what it was. */
const of = (d) => (d.idea?.kind === 'cross' ? structuredClone(d.idea) : d.idea?.of ?? null);
// A formula with time in it: once around in 24 moments, worked out by two helpers and then played in a loop
const MOMENTS = 24, reel2 = { key: '', meshes: null, lanes: [new Lane(), new Lane()], run: 0 };
let flowing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
function flow() {
  const tell = (text) => { const n = document.getElementById('flowSay'); if (n) (n.textContent = text), (n.hidden = !text); };
  if (!flowing || !moves(doc.idea)) { if (view.flowing) view.flow(null), work.shownMesh && view.show(work.shownMesh, doc); reel2.key = ''; reel2.meshes = null; reel2.run++; for (const l of reel2.lanes) l.clear(); return tell(''); }
  const idea = structuredClone(doc.idea); idea.film = true; if (idea.set?.formula) delete idea.set.formula.t; const d = { ...doc, idea, name: '', wear: undefined, base: false }, key = JSON.stringify([d.idea, d.pose, d.look, d.more, d.odd, d.shapes]);
  if (reel2.key === key) { if (reel2.meshes) view.flow(reel2.meshes), tell(''); return; }
  reel2.key = key; reel2.meshes = null; const run = ++reel2.run, got = []; for (const l of reel2.lanes) l.clear(); let next = 0, done = 0; tell('Working out the movement');
  const help = async (lane) => { while (next < MOMENTS && run === reel2.run) { const i = next++, e = structuredClone(d); ((e.idea.set ??= {}).formula ??= {}).t = (i / MOMENTS) * Math.PI * 2; const mesh = await lane.ask(e, { cell: 0.0315, parts: false, shade: false }, true).catch(() => null); if (run !== reel2.run || !mesh?.stats) return; got[i] = mesh; tell(`Working out the movement: ${++done} of ${MOMENTS}`); if (done === MOMENTS) { reel2.meshes = got; view.flow(got); tell(''); } } };
  for (const l of matchMedia('(pointer: coarse)').matches ? reel2.lanes.slice(0, 1) : reel2.lanes) help(l);
}
const play = () => { flow(); const card = doc.idea?.kind === 'craft' && doc.idea.craft === 'popup'; if (!card) (cardSeen = false), view.folding && view.fold(null); else if (view.card) { const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, way = cardPlays ? 'on' : cardSeen || calm ? null : 'once'; cardSeen = true; if (way ? view.folding !== way : view.folding === 'on') view.fold(way); } const on = theatre && doc.idea?.kind === 'faces'; if (on || view.playing) view.theatre(on); const round = spinning && doc.idea?.kind === 'stack' && doc.idea.form === 'bloom'; if (round !== Boolean(view.blooming)) view.bloom(round); const go = spinning && doc.idea?.kind === 'move' && doc.idea.way === 'beest', steps = go ? JSON.stringify([Math.round(doc.idea.rows ?? 4), doc.idea.set?.beest ?? {}, doc.idea.inks?.beest]) : ''; if (steps !== (view.walking ?? '')) view.walk(go, doc.idea ?? {}); const cogs = reeling && doc.idea?.craft === 'fourier' && doc.idea.kind === 'craft' && view.wheels; if (cogs ? view.cogOf !== view.wheels : view.cogs) view.wheel(Boolean(cogs), view.wheels); const jig = moving && doc.idea?.craft === 'puppet' && view.puppet; if (Boolean(jig) !== Boolean(view.still)) view.dance(Boolean(jig)); const night = dark && doc.idea?.craft === 'starlamp' && view.lamp; if (night ? view.skyOn !== view.lamp : view.skyOn) view.sky(Boolean(night), view.lamp, { names: labels }); };
let kindList = true; // the list of all kinds, or the one that was chosen
for (const [id, k] of Object.entries(IDEAS)) {
  const input = el('input', { type: 'radio', name: 'idea', value: id }), pick = () => { theatre = false; kindList = id === 'one'; };
  input.addEventListener('change', () => { pick(); commit(edit((d) => { d.idea = id === 'one' ? null : id === 'child' ? wed(d) : { kind: k.as ?? id, ...structuredClone(k.start), ...(k.keeps && of(d) ? { of: of(d) } : {}) }; if (id !== 'one') steady(d); }), true); });
  input.addEventListener('click', () => { if (id !== 'one' && kindOf(doc.idea) === id) { pick(); refreshIdeas(); } }); // the same kind again: back to its settings
  const label = el('label', {}, input, el('span', {}, el('img', { src: `${import.meta.env.BASE_URL}kinds/kind-${id}.webp`, alt: '', loading: 'lazy', width: 200, height: 175 }), el('b', { textContent: k.name })));
  if (k.hidden) label.dataset.only = id; // only there while the elephant is one
  $('ideaKind').append(label);
}
$('kindBack').addEventListener('click', () => { kindList = true; refreshIdeas(); });
/** Small pictures of parents, one after the other. */
let sitting = Promise.resolve();
const portrait = (d, canvas) => { sitting = sitting.then(async () => { if (!canvas.isConnected) await new Promise((f) => setTimeout(f, 60)); const mesh = await quick.ask({ ...d, base: false }, { cell: 0.05, parts: false }); if (mesh.stats) portraits.take(mesh, d, canvas); }).catch(() => {}); };
const kin = marriages({ el, $, read, portrait, here: () => doc });
/** A tick that starts a movement, and a button that films it. */
const IDEA_FILM = (what, file, is, set) => {
  const i = el('input', { type: 'checkbox', checked: is() }), b = el('button', { type: 'button', textContent: 'Save a film' }); i.addEventListener('change', () => { set(i.checked); play(); });
  b.addEventListener('click', async () => { b.disabled = true; b.textContent = 'Filming'; i.checked = true; set(true); play(); while (moves(doc.idea) && flowing && !view.flowing) await new Promise((f) => setTimeout(f, 200)); const f = await view.film(6).catch(() => null); b.disabled = false; b.textContent = f ? 'Save a film' : 'This browser cannot film'; if (f) { const a = el('a', { href: URL.createObjectURL(f.blob), download: `${file}.${f.ending}` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); } });
  return [el('label', { className: 'tick' }, i, what), b];
};
const IDEA_TOOLS = ideaTools({
  parts: () => choose('body'), kin, inks, el, choice, slider, tick, doc: () => doc, change: (f) => commit(edit(f), true), view: (way) => stats && view.from(way, stats), draw: () => drawing('front'),
  bloom: (what = 'Let it bloom', file = 'elephant-bloom') => IDEA_FILM(what, file, () => spinning, (v) => { spinning = v; }),
  flow: () => { const [t, b] = IDEA_FILM('Let it move', 'elephant-formula', () => flowing, (v) => { flowing = v; }), n = el('p', { className: 'tip', id: 'flowSay', hidden: true }); n.setAttribute('role', 'status'); return [t, n, b]; },
  leaf: (one) => {
    const both = IDEA_FILM('Open and close it', 'elephant-card', () => cardPlays, (v) => { cardPlays = v; }); if (!one) return both; const b = el('button', { type: 'button', textContent: 'Pattern for real paper (PDF)' });
    b.addEventListener('click', async () => { b.disabled = true; for (let i = 0; i < 300 && !(view.card?.pattern && work.fineAt === work.version); i++) await new Promise((f) => setTimeout(f, 100)); b.disabled = false; const p = view.card?.pattern; if (p) save(new Blob([cutout(p, doc.name)], { type: 'application/pdf' }), 'elephant-card.pdf'); });
    return [...both, b, el('p', { className: 'tip', textContent: 'Print it, cut the full lines and fold the others: the elephant stands up out of the same sheet. Trees, sun and words are not in the pattern.' })];
  },
  reel: () => { const i = el('input', { type: 'checkbox', checked: reeling }); i.addEventListener('change', () => { reeling = i.checked; play(); }); return [el('label', { className: 'tick' }, i, 'Show how the circles draw it')]; },
  move: () => { const i = el('input', { type: 'checkbox', checked: moving }); i.addEventListener('change', () => { moving = i.checked; play(); }); return [el('label', { className: 'tick' }, i, 'Show how it moves')]; },
  night: () => {
    const i = el('input', { type: 'checkbox', checked: dark }), n = el('input', { type: 'checkbox', checked: labels }); i.addEventListener('change', () => { dark = i.checked; document.body.classList.toggle('darkroom', dark); play(); if (dark && stats) view.under(); else if (stats) view.fit(stats); }); n.addEventListener('change', () => { labels = n.checked; if (view.skyOn) view.sky(true, view.lamp, { names: labels }); });
    return [el('label', { className: 'tick' }, i, 'Show it in a dark room'), el('label', { className: 'tick indark' }, n, 'With names of the constellations')];
  },
  theatre: () => { const i = el('input', { type: 'checkbox', checked: theatre }); i.addEventListener('change', () => { theatre = i.checked; play(); if (stats) view.from(theatre ? [0.95, 0.42, 1.15] : [0.44, 0.27, 1], stats); }); return el('label', { className: 'tick' }, i, 'Shadows on two walls'); },
});
function refreshIdeas() {
  const kind = kindOf(doc.idea) ?? 'one', list = kindList || kind === 'one';
  for (const r of all('[name=idea]')) r.checked = r.value === kind;
  for (const l of all('#ideaKind [data-only]')) l.hidden = l.dataset.only !== kind;
  $('kindAll').hidden = !list; $('kindOne').hidden = list;
  $('kindName').textContent = IDEAS[kind].name;
  $('ideaTip').textContent = IDEAS[kind].tip;
  const at = $('ideaTools').querySelector('.tiles')?.scrollTop ?? 0, tab2 = $('tools').scrollTop;
  $('ideaTools').replaceChildren(...(IDEA_TOOLS[kind]?.() ?? []));
  const box = $('ideaTools').querySelector('.tiles'); if (box) box.scrollTop = at; $('tools').scrollTop = tab2;
}

for (const p of ALL) {
  const input = el('input', { type: 'radio', name: 'part', value: p });
  input.addEventListener('change', () => choose(p));
  $(EXTRAS.includes(p) ? 'more' : 'partList').append(el('label', {}, input, el('span', { textContent: NAMES[p] })));
}
for (const [id, { name }] of Object.entries(POSES)) {
  const b = el('button', { type: 'button', title: name }, el('img', { src: `${import.meta.env.BASE_URL}poses/${id}.webp`, alt: '', loading: 'lazy', width: 160, height: 140 }), el('span', { textContent: name }));
  b.setAttribute('role', 'radio');
  b.dataset.pose = id;
  b.addEventListener('click', () => commit(edit((d) => strike(d, id)), true));
  $('poses').append(b);
}
$('vary').addEventListener('click', () => commit(edit((d) => { vary(d); steady(d); })));
$('mirrorPose').addEventListener('click', () => commit(edit(mirror)));
function choose(p) {
  part = p;
  if (tab !== 'parts') return open('parts');
  refreshPart();
  knobs();
}
/** What makes no sense on the body of another animal is left out for a crossing. */
const crossing = () => (doc.idea?.kind === 'cross' ? CROSS[doc.idea.animal] : null), FIXED = { body: ['Back', 'Curl', 'Tilt', 'Roll', 'Rests on the floor'], tail: ['Bend'] };
function toolsOf(p) {
  const kin = crossing(), list = PANELS[p]();
  if (!kin?.head) return list;
  const short = kin.name.toLowerCase(), note = (textContent) => [el('p', { className: 'tip', textContent })];
  if (p === 'legs' && kin.limbs === false) return note(`This one has no legs to change (${short}).`);
  if (p === 'tail' && kin.tail === false) return note(`This one has no tail to change (${short}).`);
  return list.filter((e) => e.tagName !== 'BUTTON' && !(FIXED[p] ?? []).some((t) => e.textContent.startsWith(t)));
}
/** Which kinds of elephant can take another body shape, and which can melt. Only what does something is shown. */
const shapes = (d) => !(d.idea?.kind === 'move' && d.idea.way === 'beest'), melts = (d) => shapes(d) && d.idea?.kind !== 'cross' && !d.idea?.of;
const wear = wardrobe({ el, doc: () => doc, commit, edit, slider, choice, inks, base: import.meta.env.BASE_URL, root: $('wear') });
function refreshPart() {
  $('whole').hidden = Boolean(part) || !shapes(doc);
  for (const r of all('[name=part]')) r.checked = r.value === part;
  $('both').parentElement.hidden = part !== 'legs';
  $('partTools').replaceChildren(...(part ? [...toolsOf(part), ...(PARTS.includes(part) && !crossing() ? [partStyle()] : []), ...partStuff(), (() => { const b = el('button', { type: 'button', textContent: EXTRAS.includes(part) ? 'Take it away' : 'Reset this part' }); b.addEventListener('click', () => commit(edit(resetPart))); return b; })()] : [el('p', { className: 'tip', textContent: 'Drag the trunk, an ear or a foot. Drag beside the elephant to turn it.' })]));
}

for (const [kind, name] of Object.entries(SHAPES)) {
  if (kind === 'drawn') continue;
  const b = el('button', { type: 'button', textContent: name });
  b.addEventListener('click', () => addShape(kind));
  $('adders').append(b);
}
$('adders').append((() => { const b = el('button', { type: 'button', className: 'main', textContent: 'Draw your own' }); b.addEventListener('click', drawing); return b; })());
function addShape(kind, more = {}) {
  const s = derive(doc), top = put(s, 0, add(s.core.c, [0, s.core.h + 0.08, 0])), at = warpOf(s)?.to(top) ?? top;
  chosen = doc.shapes.length;
  commit(edit((d) => d.shapes.push({ kind, op: 'add', p: at, r: [0, 0, 0], s: ['ring', 'spring', 'bowl'].includes(kind) ? [0.3, 0.3, 0.3] : FLATS.includes(kind) && !more.round ? [0.3, 0.3, 0.09] : [0.24, 0.24, 0.24], soft: 0.25, both: false, ...more })));
}
function pickShape(i) { chosen = i; refresh(); }
const onShape = (f, done = true) => { const next = edit((d) => f(d.shapes[chosen])); done ? commit(next) : change(next); };
for (const r of all('[name=op]')) r.addEventListener('change', () => onShape((s) => { s.op = r.value; }));
for (const r of all('[name=mode]')) r.addEventListener('change', refreshShapes);
$('soft').addEventListener('input', () => onShape((s) => { s.soft = +$('soft').value; }, false));
$('soft').addEventListener('change', () => commit());
$('mirror').addEventListener('change', () => onShape((s) => { s.both = $('mirror').checked; if (s.both && Math.abs(s.p[2]) < 0.05) s.p[2] = 0.35; }));
$('rep').addEventListener('change', () => onShape((s) => { s.rep = $('rep').value ? { how: $('rep').value, n: s.rep?.n ?? 6 } : null; 
  // Big enough to lie on the body and not inside it
  const now = derive(doc), { l, w } = now.core, c = put(now, 0, now.core.c), x = s.p[0] - c[0], far = Math.hypot(x / l, s.p[2] / w);
  if (s.rep?.how === 'ring' && far < 0.95) { const k = far > 0.05 ? 1 / far : 0, y = Math.min(s.p[1], c[1] + 0.1); s.p = k ? [c[0] + x * k, y, s.p[2] * k] : [c[0], y, w * 1.02]; }
}));
$('repN').addEventListener('input', () => { onShape((s) => { s.rep = { ...s.rep, n: +$('repN').value }; }, false); $('repText').textContent = $('repN').value; });
$('repN').addEventListener('change', () => commit());
$('dropShape').addEventListener('click', () => { const i = chosen; chosen = -1; commit(edit((d) => d.shapes.splice(i, 1))); });
$('copyShape').addEventListener('click', () => { const i = chosen; chosen = doc.shapes.length; commit(edit((d) => { const c = structuredClone(d.shapes[i]); c.p[0] += 0.3; d.shapes.push(c); })); });
view.gizmo.addEventListener('objectChange', () => {
  const g = view.ghost;
  if (chosen < 0) return;
  change(edit((d) => Object.assign(d.shapes[chosen], { p: g.position.toArray(), r: [g.rotation.x, g.rotation.y, g.rotation.z], s: g.scale.toArray().map((v) => Math.min(3, Math.max(0.03, Math.abs(v)))) })));
});
view.gizmo.addEventListener('mouseUp', () => commit());

// Drawing a shape of your own

let ink = [];
const sheet = $('paper').getContext('2d');
function inkUp() {
  const { width: w } = $('paper'), round = $('drawMode').querySelector(':checked').value === 'round';
  $('drawTip').textContent = round ? 'Draw half of a vase to the right of the line. It is turned around that line.' : 'Draw an outline in one go. It closes by itself.';
  sheet.clearRect(0, 0, w, w);
  sheet.strokeStyle = '#17130f55';
  sheet.lineWidth = 3;
  if (round) { sheet.setLineDash([12, 12]); sheet.beginPath(); sheet.moveTo(w / 2, 0); sheet.lineTo(w / 2, w); sheet.stroke(); sheet.setLineDash([]); }
  if (ink.length > 1) {
    sheet.beginPath();
    ink.forEach((q, i) => sheet[i ? 'lineTo' : 'moveTo'](...q));
    if (round) { sheet.lineTo(w / 2, ink.at(-1)[1]); sheet.lineTo(w / 2, ink[0][1]); }
    sheet.closePath();
    sheet.fillStyle = '#b8462c';
    sheet.fill();
    sheet.strokeStyle = '#17130f';
    sheet.lineWidth = 6;
    sheet.stroke();
  }
  $('useDrawing').disabled = ink.length < 8;
}
let drawFor = 'shape';
function drawing(what) { drawFor = what === 'front' ? 'front' : 'shape'; $('drawMode').hidden = drawFor === 'front'; ink = []; inkUp(); $('draw').showModal(); }
const spot = (e) => { const b = $('paper').getBoundingClientRect(), k = $('paper').width / b.width; return [(e.clientX - b.left) * k, (e.clientY - b.top) * k]; };
$('paper').addEventListener('pointerdown', (e) => { $('paper').setPointerCapture(e.pointerId); ink = [spot(e)]; inkUp(); });
$('paper').addEventListener('pointermove', (e) => { if (!e.buttons) return; const q = spot(e), z = ink.at(-1); if (z && Math.hypot(q[0] - z[0], q[1] - z[1]) > 7) ink.push(q), inkUp(); });
for (const r of all('[name=drawMode]')) r.addEventListener('change', inkUp);
$('wipe').addEventListener('click', () => { ink = []; inkUp(); });
$('drawShut').addEventListener('click', () => $('draw').close());
$('useDrawing').addEventListener('click', () => {
  const half = $('paper').width / 2, round = drawFor === 'shape' && $('drawMode').querySelector(':checked').value === 'round';
  let q = ink.map(([x, y]) => [x - half, half - y]);
  if (round) q = [[-1, q[0][1]], ...q.map(([x, y]) => [Math.max(2, x), y]), [-1, q.at(-1)[1]]];
  // At most 70 corners, centred and about one in size
  const step = Math.max(1, q.length / 70), out = [];
  for (let i = 0; i < q.length; i += step) out.push(q[Math.floor(i)]);
  if (round) out.push(q.at(-1));
  const x = out.map((p) => p[0]), y = out.map((p) => p[1]), mx = round ? 0 : (Math.min(...x) + Math.max(...x)) / 2, my = (Math.min(...y) + Math.max(...y)) / 2;
  const k = 1 / Math.max(...out.map((p) => Math.max(Math.abs(p[0] - mx), Math.abs(p[1] - my))));
  $('draw').close();
  if (drawFor === 'front') return commit(edit((d) => { d.idea.points = out.map((p) => [+((p[0] - mx) * k).toFixed(3), +((p[1] - my) * k).toFixed(3)]); }), true);
  addShape('drawn', { points: out.map((p) => [+((p[0] - mx) * k).toFixed(3), +((p[1] - my) * k).toFixed(3)]), round, s: round ? [0.34, 0.34, 0.34] : [0.34, 0.34, 0.09] });
});

function refreshShapes() {
  const word = { add: 'Add', cut: 'Cut', keep: 'Overlap' };
  $('shapes').replaceChildren(...doc.shapes.map((s, i) => {
    const b = el('button', { type: 'button', textContent: `${word[s.op]}: ${SHAPES[s.kind]}` });
    b.setAttribute('aria-pressed', i === chosen);
    b.addEventListener('click', () => pickShape(i === chosen ? -1 : i));
    const eye = el('button', { type: 'button', textContent: s.off ? 'Show' : 'Hide' });
    eye.addEventListener('click', () => commit(edit((d) => { d.shapes[i].off = !s.off; })));
    return el('li', {}, b, eye);
  }));
  const s = tab === 'build' ? doc.shapes[chosen] : null;
  $('shapeTools').hidden = !s;
  if (s) {
    for (const r of all('[name=op]')) r.checked = r.value === s.op;
    $('soft').value = s.soft;
    $('mirror').checked = Boolean(s.both);
    $('rep').value = s.rep?.how ?? '';
    $('repRow').hidden = !s.rep;
    $('repN').value = $('repText').textContent = s.rep?.n ?? 6;
  }
  view.setShape(s, all('[name=mode]').find((r) => r.checked).value);
}

function swatches(box, list, key) {
  for (const c of list) {
    const input = el('input', { type: 'radio', name: key, value: c });
    input.setAttribute('aria-label', c);
    input.addEventListener('change', () => { doc = edit((d) => { d[key] = c; }); view.paint(doc); commit(); strip(); });
    const chip = el('span');
    chip.style.background = c;
    box.append(el('label', {}, input, chip));
  }
}
swatches($('colours'), CLAYS, 'colour');
swatches($('papers'), PAPERS, 'paper');
// The light: a mood, and every part of it by hand. Nothing here needs the elephant to be built again.
const relit = (f) => { doc = edit((d) => { f((d.light ??= {})); d.light = tidyLight(d.light); if (!d.light) delete d.light; }); view.paint(doc); tone(); };
for (const [id, m] of Object.entries(MOODS)) { const i = el('input', { type: 'radio', name: 'mood', value: id }); i.addEventListener('change', () => { const was = lightOf(doc).sky; doc = edit((d) => { d.light = tidyLight({ mood: id }); if (!d.light) delete d.light; }); view.paint(doc); commit(); if (Boolean(was) !== Boolean(m.sky) && stats) view.fit(stats); }); $('moods').append(el('label', {}, i, el('span', { textContent: m.name }))); }
const LAMP = [['turn', 'Where it comes from', -180, 180, ['Behind, by the tail', 'Behind, by the head']], ['high', 'How high it stands', 3, 85, ['On the horizon', 'Overhead']], ['soft', 'Edges of the shadow', 0, 1, ['Sharp', 'Soft']], ['dark', 'Depth of the shadow', 0, 1, ['Bright', 'Dark']], ['strong', 'Strength', 0, 1, ['Weak', 'Strong']]].map(([key, label, a, b, ends]) => { const i = el('input', { type: 'range', min: a, max: b, step: (b - a) / 200 }); i.dataset.lamp = key; i.addEventListener('input', () => relit((l) => { l[key] = +i.value; })); i.addEventListener('change', () => commit()); $('lampDials').append(el('label', { className: 'slide' }, el('span', { textContent: label }), i, el('small', {}, el('i', { textContent: ends[0] }), el('i', { textContent: ends[1] })))); return [key, i]; });
const LAMPS = [['sun', 'Light'], ['sky', 'Sky']].map(([key, name]) => { const i = el('input', { type: 'color' }); i.dataset.lamp = key; i.addEventListener('input', () => relit((l) => { l[key] = i.value; })); i.addEventListener('change', () => commit()); const box = el('label', {}, i, el('span', { textContent: name })); $('lampInks').append(box); return [key, i, box]; });
$('against').addEventListener('click', () => stats && view.against(stats));
$('ownLight').addEventListener('click', () => { doc = edit((d) => { d.light = tidyLight({ mood: lightOf(d).mood }); if (!d.light) delete d.light; }); commit(); });
function refreshLight() { const L = lightOf(doc); for (const r of all('[name=mood]')) r.checked = r.value === L.mood; for (const [key, i] of LAMP) if (document.activeElement !== i || !i.matches(':active')) i.value = L[key]; for (const [key, i, box] of LAMPS) (box.hidden = !L[key]), L[key] && (i.value = L[key]); $('ownLight').hidden = !doc.light || Object.keys(doc.light).every((k) => k === 'mood'); $('papers').querySelector('legend').textContent = L.sky ? 'Ground' : 'Background'; }
/** The page around the picture takes the colour of the sky. */
function tone() { const L = lightOf(doc), p = view.sun.tone(L, doc.paper), dark = [1, 3, 5].reduce((n, i, k) => n + [0.2126, 0.7152, 0.0722][k] * (parseInt(p.slice(i, i + 2), 16) / 255) ** 2.2, 0) <= 0.3; document.documentElement.style.setProperty('--paper', p); document.documentElement.style.setProperty('--ink', dark ? '#ffffff' : '#17130f'); }
for (const r of all('[name=finish]')) r.addEventListener('change', () => { doc = edit((d) => { d.finish = r.value; }); view.paint(doc); commit(); strip(); });

$('exaggerate').addEventListener('input', () => change(edit((d) => { d.look.exaggerate = +$('exaggerate').value; })));
$('melt').addEventListener('input', () => change(edit((d) => { d.look.likeness = 1 - $('melt').value; })));
for (const id of ['exaggerate', 'melt']) $(id).addEventListener('change', () => commit());
for (const [id, b] of Object.entries(BUILDS)) {
  const t = el('button', { type: 'button', title: b.name }, el('img', { src: `${import.meta.env.BASE_URL}kinds/build-${id}.webp`, alt: '', loading: 'lazy', width: 200, height: 175 }), el('span', { textContent: b.name }));
  t.setAttribute('role', 'radio'); t.dataset.build = id; t.addEventListener('click', () => commit(edit((d) => { sized(d, b); d.look.chance = 0; if (id === 'normal') d.look.exaggerate = 0, d.look.likeness = 1; d.pose.build = id; }), true)); $('builds').append(t);
}
$('mixShape').addEventListener('click', () => commit(edit((d) => { mixed(d); d.look.chance = 0; d.pose.build = 'mixed'; }), true));
$('detailRange').addEventListener('input', () => change(edit((d) => { d.look.detail = +$('detailRange').value; })));
$('detailRange').addEventListener('change', () => commit());
$('toColours').addEventListener('click', () => { kindList = false; open('magic'); refreshIdeas(); });
$('natural').addEventListener('change', () => commit(edit((d) => { d.natural = $('natural').checked; })));
$('both').addEventListener('change', () => commit(edit((d) => { d.both = $('both').checked; })));

function open(name) {
  tab = name;
  for (const b of all('[data-tab]')) { b.setAttribute('aria-selected', b.dataset.tab === name); $(b.dataset.tab).hidden = b.dataset.tab !== name; }
  if (name === 'magic') kindList = !doc.idea;
  $('tools').scrollTop = 0;
  if (!wide.matches && scrollY > 0) scrollTo(0, 0);
  view.showThin(name === 'print');
  refresh();
}
for (const b of all('[data-tab]')) b.addEventListener('click', () => open(b.dataset.tab));

// Printing

function report() {
  const mm = +$('height').value;
  $('heightText').textContent = `${mm} mm`;
  if (!stats) return;
  $('base').checked = stats.plate;
  const [x, y, z] = stats.size.map((v) => Math.round(v * mm));
  $('size').textContent = `${x} × ${z} × ${y} mm, about ${Math.round(grams(stats, mm))} g of PLA`;
  const list = [
    [stats.margin > 0.012, 'Stands by itself', 'It would tip over. Move a foot, or stand it on a plate.'],
    [stats.pieces === 1, stats.loose > 1 ? `${stats.loose} parts that belong together` : 'One solid piece', `${stats.pieces} loose pieces. Move them until they touch.`],
    [!(stats.thin > 0.012), 'Thick enough everywhere', 'The orange places are thinner than 1.1 mm. Print it larger or make them thicker.'],
  ];
  if (stats.joints !== undefined) list.push([stats.joints > 0, `${stats.joints} moving ${stats.joints === 1 ? 'joint' : 'joints'}`, 'No joint fits at this size: the limbs are too thin. Print it larger.']);
  if (stats.open) list.push([stats.open > 7, `Opening for the light: ${Math.round((stats.open * mm) / 100)} mm`, 'There is hardly room for a light between the legs. Choose a wider stance or print it larger.']);
  if (stats.ball) list.push([true, `Balls up to ${Math.floor((stats.ball * mm) / 100)} mm run through it`, '']);
  $('checks').replaceChildren(...list.map(([ok, yes, no]) => el('li', { className: ok ? 'good' : 'bad', textContent: ok ? yes : no })));
}
$('height').addEventListener('input', report);
$('height').addEventListener('change', () => work.fine());
$('base').addEventListener('change', () => commit(edit((d) => { d.base = $('base').checked; })));
for (const b of all('[data-format]'))
  b.addEventListener('click', async () => {
    b.disabled = true;
    say('Making a fine version for printing');
    try {
      const mesh = await slow.ask(doc, { cell: doc.idea?.kind === 'move' ? 0.0075 : STYLES[doc.style].natural ? 0.0085 : 0.0095, mm: 0, parts: false });
      const { lo, hi, height } = mesh.stats, p = mesh.position, turned = new Float32Array(p.length);
      // Printers count upwards in z. The file is made for a height of 1 and scaled when it is written.
      for (let i = 0; i < p.length; i += 3) { turned[i] = (p[i] - (lo[0] + hi[0]) / 2) / height; turned[i + 1] = -(p[i + 2] - (lo[2] + hi[2]) / 2) / height; turned[i + 2] = (p[i + 1] - lo[1]) / height; }
      const g = { attributes: { position: { array: turned } }, index: { array: mesh.index } }, mm = +$('height').value, title = doc.name || 'My elephant';
      const file = title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'my-elephant';
      window.maker.printed = { turned, index: mesh.index, stats: mesh.stats };
      save(b.dataset.format === 'stl' ? toSTL(g, mm, title) : to3MF(g, mm, { title, designer: 'Made with Slony', licence: thanks(doc).size ? `Contains ${[...thanks(doc)].join('; ')}` : 'Your own work' }), `${file}-${mm}mm.${b.dataset.format}`);
      say();
    } catch (error) {
      console.error(error);
      say('The file could not be made. Try again.');
    }
    b.disabled = false;
  });
// The same elephant from paper
let folds = null; // the last pattern, and for which elephant it was made
const many = (n, what) => `${n} ${what}${n === 1 ? '' : 's'}`;
const paperKey = () => JSON.stringify([doc, $('planes').value, $('inked').checked, $('paperHigh').value]);
async function pattern() {
  const key = paperKey(); if (folds?.key === key) return folds;
  $('foldSay').textContent = 'Unfolding'; const m = await slow.ask(doc, { paper: { count: +$('planes').value, mm: +$('paperHigh').value, plain: !$('inked').checked } });
  folds = { key, m, list: m.sheets.map((s) => s.map(({ o, turn, shift }) => ({ o: m.design.isles[o], turn, to: placed(turn, shift) }))) };
  $('foldSay').textContent = `${m.stats.faces} faces in ${m.stats.isles} pieces on ${many(m.stats.sheets, 'sheet')}${m.stats.loose ? `. ${many(m.stats.loose, 'very short edge')} without a tab: a drop of glue is enough there` : ''}.${m.stats.margin < 0.012 ? ' It needs something to stand on.' : ''}`;
  return folds;
}
const isFolded = () => $('foldShow').getAttribute('aria-pressed') === 'true';
const folding = (on) => { $('foldShow').setAttribute('aria-pressed', on); $('foldShow').textContent = on ? 'Show the real one' : 'Show it folded'; };
const atWork = async (act) => { for (const id of ['foldShow', 'foldSave']) $(id).disabled = true; try { await act(); } catch (error) { console.error(error); $('foldSay').textContent = /too fine/.test(error.message) ? 'This elephant has too many thin and open parts for paper. Another style will work.' : /too large/.test(error.message) ? 'Some faces are larger than a sheet of paper. Choose more faces or a smaller height.' : 'This did not work. Try another number of faces.'; } for (const id of ['foldShow', 'foldSave']) $(id).disabled = false; };
$('foldShow').addEventListener('click', () => atWork(async () => { if (isFolded()) { folding(false); work.touch(); return; } const v = work.version, s = await pattern(); if (v !== work.version) return; view.show(s.m, doc); folding(true); }));
/** The first sheet: what it will be, and how it is made. */
async function cover({ m, list }) {
  const c = el('canvas', { width: 1240, height: 1754 }), x = c.getContext('2d'), font = getComputedStyle(document.body).fontFamily, title = doc.name || 'My elephant'; x.fillStyle = '#fff'; x.fillRect(0, 0, 1240, 1754);
  view.show(m, doc); const pic = await createImageBitmap(await view.picture()), box = $('stage').getBoundingClientRect(), f = pic.width / box.width, { lo, hi } = m.stats, dots = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => view.screen([i & 1 ? lo[0] : hi[0], i & 2 ? lo[1] : hi[1], i & 4 ? lo[2] : hi[2]])), xs = dots.map((p) => p[0] * f), ys = dots.map((p) => p[1] * f), mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2], w = Math.max((Math.max(...xs) - Math.min(...xs)) * 1.15, ((Math.max(...ys) - Math.min(...ys)) * 1.15 * 1080) / 800), h = (w * 800) / 1080; x.fillStyle = doc.paper; x.fillRect(80, 250, 1080, 800); x.drawImage(pic, mid[0] - w / 2, mid[1] - h / 2, w, h, 80, 250, 1080, 800);
  x.fillStyle = '#17140f'; x.font = `700 72px ${font}`; x.fillText(title, 80, 180, 1080); x.font = `400 30px ${font}`;
  const steps = [`${many(m.stats.sheets, 'sheet')}, ${many(m.stats.isles, 'piece')}, ${m.stats.faces} faces, ${$('paperHigh').value} mm tall`, '', '1.  Print at 100 % on paper of 120 to 160 g. The line on top must be 50 mm long.', '2.  Cut along the solid lines, also into the narrow gaps.', '3.  Score the dashed lines with a ruler and an empty ballpoint pen.', '      Even dashes: fold away from you. Dash and dot: fold towards you.', '4.  Every tab has a number. Glue it behind the edge with the same number.', '5.  Begin with the head, then the body, then the legs. Close the feet last.'];
  steps.forEach((t, i) => x.fillText(t, 80, 1140 + i * 54, 1080)); x.fillStyle = '#6b655c'; x.font = `400 24px ${font}`; x.fillText('Made in the elephant workshop, amrte.github.io/slony', 80, 1680);
  const blob = await new Promise((f) => c.toBlob(f, 'image/jpeg', 0.9)); return { bytes: new Uint8Array(await blob.arrayBuffer()), w: c.width, h: c.height };
}
$('foldSave').addEventListener('click', () => atWork(async () => {
  const s = await pattern(), mm = +$('paperHigh').value, pdf = await toPDF(s.m.design, s.list, { skins: s.m.skins, cover: await cover(s), name: doc.name, high: mm }); folding(true);
  save(pdf, `${(doc.name || 'My elephant').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'my-elephant'}-paper.pdf`);
}));
const planes = () => { $('planesText').textContent = $('planes').value; $('paperText').textContent = `${$('paperHigh').value} mm`; }; for (const id of ['planes', 'paperHigh']) { $(id).addEventListener('input', planes); $(id).addEventListener('change', () => { if (isFolded()) atWork(async () => { const v = work.version, s = await pattern(); if (v === work.version) view.show(s.m, doc); }); }); } planes();
$('picture').addEventListener('click', async () => save(await view.picture(), 'my-elephant.png'));

// Surprises

let drawRun = 0;
async function surprise(relatives = null) {
  const run = ++drawRun, keep = Object.fromEntries(all('.keeps input').map((i) => [i.name, i.checked]));
  $('diceTitle').textContent = relatives ? 'Nine relatives' : 'Nine new elephants';
  if (!$('dice').open) $('dice').showModal();
  const list = nine(relatives ?? doc, { keep, odds: +$('oddness').value, relatives: Boolean(relatives), before: [doc, ...read('slony-made', []).map((m) => m.doc)].slice(0, 40) });
  // Some of them got dressed up
  for (const d of list) { if (relatives ? relatives.wear : Math.random() < 0.3 && !['blocks', 'facet'].includes(d.style) && (!d.idea || ['craft', 'cross'].includes(d.idea.kind)) && d.idea?.craft !== 'puppet') d.wear = relatives ? structuredClone(relatives.wear) : surpriseOutfit(); else delete d.wear; if (d.wear && (d.wear.head || d.wear.horns)) d.more.hat.kind = 'none'; }
  const cards = list.map((d) => {
    const canvas = el('canvas', { width: 400, height: 400 });
    canvas.style.background = d.paper;
    const use = el('button', { type: 'button', className: 'pick' }, canvas);
    use.setAttribute('aria-label', `Use this one: ${STYLES[d.style].name}`);
    use.addEventListener('click', () => { chosen = -1; $('dice').close(); commit({ ...structuredClone(d), both: true, ...sameLight() }, true); });
    const kin = el('button', { type: 'button', textContent: 'Similar' });
    kin.addEventListener('click', () => surprise(d));
    return { d, canvas, li: el('li', { className: 'idea' }, use, kin) };
  });
  $('nine').replaceChildren(...cards.map((c) => c.li));
  last = relatives;
  for (const c of cards) {
    const mesh = await quick.ask(c.d, { cell: c.d.wear ? 0.028 : 0.038, parts: false });
    if (run !== drawRun) return;
    if (mesh.stats) portraits.take(mesh, c.d, c.canvas);
  }
}
let last = null;
$('oddness').addEventListener('change', () => surprise(last));
$('surprise').addEventListener('click', () => surprise());
for (const [id, show] of Object.entries(SHOWS)) {
  const b = el('button', { type: 'button', title: show.name }, el('img', { src: `${import.meta.env.BASE_URL}kinds/show-${id}.webp`, alt: '', loading: 'lazy', width: 200, height: 175 }), el('span', { textContent: show.name }));
  b.dataset.show = id; b.addEventListener('click', () => { chosen = -1; part = null; theatre = false; kindList = false; $('why').hidden = true; backlit = Boolean(show.against); commit(strike({ ...fresh(), paper: doc.paper, ...sameLight(), ...structuredClone(show.doc) }, show.pose), true); });
  $('shows').append(b);
}
// Every creature on one page; also behind create.html#zoo
const openZoo = zoo($, el, (animal, stance) => { chosen = -1; part = null; theatre = false; kindList = false; $('why').hidden = true; commit(strike({ ...fresh(), paper: doc.paper, ...sameLight(), style: 'natural', base: false, idea: { kind: 'cross', animal, d: 0.5 } }, stance), true); open('magic'); });
$('zooOpen').textContent = `All ${COUNT} creatures`; $('zooTitle').textContent = `All ${COUNT} creatures`; $('zooOpen').addEventListener('click', openZoo);
const strolled = () => { if (location.hash !== '#zoo') return; history.replaceState(null, '', location.pathname + location.search); openZoo(); }; addEventListener('hashchange', strolled); setTimeout(strolled, 100);
$('again').addEventListener('click', () => surprise(last));
$('diceShut').addEventListener('click', () => $('dice').close());
$('dice').addEventListener('close', () => drawRun++);

// Keeping

$('title').addEventListener('change', () => commit(edit((d) => { d.name = $('title').value.trim(); })));
$('keep').addEventListener('click', async () => {
  const small = el('canvas', { width: 240, height: 240 });
  const mesh = await slow.ask(doc, { cell: 0.03, parts: false });
  portraits.take(mesh, doc, small);
  const list = read('slony-made', []);
  list.unshift({ id: Date.now().toString(36), when: Date.now(), name: doc.name || `Elephant ${list.length + 1}`, doc, picture: small.toDataURL('image/webp', 0.8) });
  say(write('slony-made', list) ? 'Kept in My elephants' : 'This browser has no room left. Save it to a file in My elephants.');
  setTimeout(say, 3000);
});
// Sharing: the link is the elephant
async function share(d, picture = null) {
  const small = $('shareFace'), link = `${location.origin}${location.pathname}${await toHash(d)}`; $('shareLink').value = link; $('shareName').textContent = d.name ? `Share “${d.name}”` : 'Share this elephant'; $('shareCopy').textContent = 'Copy link'; $('shareSend').hidden = !navigator.share;
  $('shareNote').textContent = link.length > 6000 ? `This elephant carries a lot with it, so its link has ${link.length} letters. Some messengers cut that off. If it does not arrive, send the file from My elephants instead.` : 'The whole elephant is in the link: nothing is uploaded. Whoever opens it gets a copy to play with, yours stays as it is.';
  if (picture) { const i = new Image(); i.onload = () => small.getContext('2d').drawImage(i, 0, 0, small.width, small.height); i.src = picture; } else view.face(small);
  if (!$('share').open) $('share').showModal(); $('shareLink').scrollLeft = 0;
}
$('shareOpen').addEventListener('click', () => share({ ...doc, name: $('title').value.trim() || doc.name }));
$('shareShut').addEventListener('click', () => $('share').close());
$('shareLink').addEventListener('focus', () => $('shareLink').select());
$('shareCopy').addEventListener('click', async () => {
  let ok = true; try { await navigator.clipboard.writeText($('shareLink').value); } catch { $('shareLink').select(); ok = document.execCommand('copy'); }
  $('shareCopy').textContent = ok ? 'Copied' : 'Press Ctrl and C'; setTimeout(() => { $('shareCopy').textContent = 'Copy link'; }, 2500);
});
$('shareSend').addEventListener('click', () => navigator.share({ title: 'An elephant for you', url: $('shareLink').value }).catch(() => {}));
/** Tells who came to visit, or that the link did not arrive whole. */
function greet(d) {
  $('guestSay').textContent = d ? `${d.name ? `“${d.name}”` : 'This elephant'} was shared with you. Change it as you like: the original stays as it is.` : 'This link is damaged, a part of it is missing. Ask for it again, or make an elephant of your own.';
  $('guestKeep').hidden = !d; $('guest').hidden = false;
}
$('guestShut').addEventListener('click', () => { $('guest').hidden = true; });
$('guestKeep').addEventListener('click', () => { $('guest').hidden = true; $('keep').click(); });
if (guest !== undefined) greet(guest);
/** Breeding begins with a mother; then one chooses the father, and sees the child at once. */
function breed(mother) {
  const child = { ...fresh(), paper: doc.paper, ...sameLight(), idea: { ...wed(doc), a: mother } }; kindList = false; part = null; chosen = -1; $('why').hidden = true;
  kin.ask('father', (father) => { child.idea = couple(mother, father); commit(child, true); open('magic'); });
}
$('breed').addEventListener('click', () => kin.ask('mother', (mother) => setTimeout(() => breed(mother))));
// From the gallery: “Breed it with another”
// As a start page for a screen on the wall: create.html#daydream
const slumber = () => { if (!['#dream', '#daydream'].includes(location.hash)) return; const only = location.hash === '#daydream'; if (!only) history.replaceState(null, '', location.pathname + location.search); const go = () => (work.shownMesh ? (dream(), only && screensaver(true)) : setTimeout(go, 200)); go(); };
addEventListener('hashchange', slumber); setTimeout(slumber, 300);
const wooed = () => { const slug = /^#breed=([\w-]{1,80})$/.exec(location.hash)?.[1]; if (!slug) return; history.replaceState(null, '', location.pathname + location.search); if (SLUGS.includes(slug)) breed(ofGallery(slug)); };
addEventListener('hashchange', wooed); setTimeout(wooed, 400);
addEventListener('hashchange', async () => { if (!isShared(location.hash)) return; const d = await fromHash(location.hash).then(valid).catch(() => null); if (d) { const { href } = location; chosen = -1; commit(d, true); history.replaceState(null, '', href); } greet(d); });
function gallery() {
  const list = read('slony-made', []);
  $('made').replaceChildren(...list.map((m) => {
    const img = el('img', { src: m.picture, alt: '' });
    const use = el('button', { type: 'button', className: 'pick' }, img);
    use.setAttribute('aria-label', `Open ${m.name}`);
    use.addEventListener('click', () => { const d = valid(m.doc); if (d) { chosen = -1; $('kept').close(); commit(d, true); } });
    const out = el('button', { type: 'button', textContent: 'File' });
    out.addEventListener('click', () => save(new Blob([JSON.stringify({ slony: 'elephant', ...m.doc, name: m.name }, null, 1)], { type: 'application/json' }), `${m.name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')}.json`));
    const drop = el('button', { type: 'button', textContent: 'Delete' });
    drop.addEventListener('click', () => {
      if (drop.dataset.sure) { write('slony-made', read('slony-made', []).filter((x) => x.id !== m.id)); return gallery(); }
      drop.dataset.sure = 1;
      drop.textContent = 'Really?';
      setTimeout(() => { delete drop.dataset.sure; drop.textContent = 'Delete'; }, 3000);
    });
    const send = el('button', { type: 'button', textContent: 'Share' }); send.addEventListener('click', () => { const d = valid(m.doc); if (d) share({ ...d, name: m.name }, m.picture); });
    return el('li', {}, use, el('strong', { textContent: m.name }), el('div', { className: 'under' }, send, out, drop));
  }));
  $('mineNote').textContent = list.length ? 'Kept in this browser only. Save the ones you love to a file as well.' : 'Nothing here yet. Press Keep to store an elephant here.';
}
$('mineOpen').addEventListener('click', () => { gallery(); $('kept').showModal(); });
$('mineShut').addEventListener('click', () => $('kept').close());
$('load').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', async () => {
  let d = null;
  try { d = valid(JSON.parse(await $('file').files[0].text())); } catch { /* told below */ }
  $('file').value = '';
  if (!d) return ($('mineNote').textContent = 'This file is not an elephant saved here.');
  chosen = -1;
  $('kept').close();
  commit(d, true);
});
// The dream machine: one elephant turns into the next, and each of them stands still long enough to be looked at

let dreaming = null, diary = [];
const wishes = { theme: 'all', sound: false, ...read('slony-dream', {}) }, wish = (key, value) => { wishes[key] = value; write('slony-dream', wishes); };
function dreamSays(state, now) {
  const run = dreaming; if (state !== 'making' && state !== 'ready') document.body.classList.toggle('sharp', state === 'sharp'); if (state === 'sharp') $('dreamName').textContent = title(now.doc);
  const making = run && !run.next && !run.changing; $('dreamSay').textContent = state === 'asleep' ? 'Falling asleep' : state === 'changing' ? 'Changing' : run?.stay ? 'Staying here' : making ? (run.hurry ? 'The next one is almost ready' : 'Dreaming up the next one') : 'The next one is ready';
}
async function dream() {
  if (dreaming || !shapeMesh()) return; if (isFolded()) folding(false); theatre = false; flow(); diary = []; clearTimeout(work.timer); slow.clear(); work.version++; $('finer').hidden = true;
  const mine = () => read('slony-made', []).map((m) => valid(m.doc)).filter(Boolean), at = (a, b, t) => ({ ...fresh(), base: false, paper: b.paper, idea: { kind: 'child', a: ofDoc(a), b: ofDoc(b), t: +t.toFixed(4), recipe: 'even', seed: 1 } });
  $('dream').hidden = false; document.body.classList.add('dreaming'); $('dreamName').textContent = ''; $('dreamTheme').value = wishes.theme; for (const b of ['dreamStay', 'dreamSound', 'dreamLike']) $(b).setAttribute('aria-pressed', 'false');
  dreaming = new Dream({ view, lane: () => new Lane(), imagine: (theme, like, before) => imagine(theme, like, before, mine(), LIGHT), frame: at, title, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, say: (state, now) => (state === 'asleep' ? setTimeout(() => dreaming && dreamSays(state, now)) : dreamSays(state, now)), dreamt: (now, canvas) => { const c = el('canvas', { width: 320, height: 280 }), k = Math.min(canvas.width / 320, canvas.height / 280), w = 320 * k, h = 280 * k; c.getContext('2d').drawImage(canvas, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h, 0, 0, 320, 280); diary.push({ doc: now.doc, name: title(now.doc), picture: c }); if (diary.length > 60) diary.shift(); } }, { doc: structuredClone(doc), mesh: shapeMesh() }, { theme: wishes.theme });
  if (wishes.sound) hear(true); awake(); $('wake').focus({ preventScroll: true });
}
/** The mesh on the table now, as fine as it is. */
const shapeMesh = () => work.shownMesh;
function hear(on) { const s = dreaming?.sound; if (!s) return; if (on && !s.c) { s.start(); s.chord(); } else if (!on) s.stop(); $('dreamSound').setAttribute('aria-pressed', String(on)); }
/** The bar goes away when nobody moves, and comes back at once. */
let quiet;
function awake() { document.body.classList.remove('drowsy'); clearTimeout(quiet); if (dreaming) quiet = setTimeout(() => { if (dreaming && !$('dream').matches(':hover') && !$('dream').contains(document.activeElement?.matches('select') ? document.activeElement : null)) document.body.classList.add('drowsy'); }, 4500); }
for (const e of ['pointermove', 'pointerdown', 'keydown', 'focusin']) addEventListener(e, () => dreaming && awake(), true);
/** Wakes up: with the elephant of this moment, or to the diary of all that were seen. */
function wake(caught) {
  const run = dreaming; if (!run) return; dreaming = null; const d = run.caught; run.wake(); clearTimeout(quiet); $('dream').hidden = true; screensaver(false); document.body.classList.remove('dreaming', 'drowsy', 'sharp');
  if (caught) take(d); else { work.touch(); if (diary.length) remember(); }
}
const take = (d) => { chosen = -1; part = null; theatre = false; const own = d.idea?.kind === 'child' ? 'magic' : tab; commit({ ...(valid(d) ?? d), name: d.name || '', ...sameLight() }, true); open(own); };
function remember() {
  $('diaryList').replaceChildren(...diary.map((v) => { const b = el('button', { type: 'button', className: 'pick' }, v.picture), li = el('li', { className: 'idea' }, b, el('strong', { textContent: v.name })); b.setAttribute('aria-label', `Open ${v.name}`); b.addEventListener('click', () => { $('diary').close(); take(structuredClone(v.doc)); }); return li; })); $('diary').showModal();
}
$('diaryShut').addEventListener('click', () => $('diary').close());
$('dreamTheme').append(...Object.entries(THEMES).map(([k, t]) => new Option(t, k))); $('dreamTheme').addEventListener('change', () => { wish('theme', $('dreamTheme').value); const run = dreaming; if (!run) return; const none = wishes.theme === 'mine' && !read('slony-made', []).length; run.theme = wishes.theme; if (!run.changing) run.like = false, run.prepare(); $('dreamSay').textContent = none ? 'You have kept no elephants yet, so it is everything' : 'Dreaming up the next one'; });
$('sleep').addEventListener('click', dream);
$('dreamStay').addEventListener('click', () => { const run = dreaming; run.stay = !run.stay; $('dreamStay').setAttribute('aria-pressed', String(run.stay)); if (!run.stay && !run.changing) run.began = Math.max(run.began, run.clock - 9); dreamSays('ready', run.now); });
const onward = () => { const run = dreaming; if (!run) return; run.stay = false; $('dreamStay').setAttribute('aria-pressed', 'false'); run.hurry = true; dreamSays('ready', run.now); };
$('dreamNext').addEventListener('click', onward);
$('dreamLike').addEventListener('click', () => { const run = dreaming; if (run.changing) return; run.like = true; run.prepare(); onward(); });
$('dreamSound').addEventListener('click', () => { const on = !dreaming.sound.c; hear(on); wish('sound', on); });
/** A screensaver: the whole screen, nothing on it but the dream, and the display stays awake. A click, a tap or Esc brings the bar back. */
let lamp = null, leftAt = -1e9; // the same Esc must not also end the dream
const onlyDream = () => document.body.classList.contains('screensaver');
async function stayLit() { try { if (onlyDream() && !document.hidden && !lamp) { lamp = await navigator.wakeLock.request('screen'); lamp.addEventListener('release', () => { lamp = null; }); } } catch { /* not every browser can */ } }
function screensaver(on) {
  if (on === onlyDream()) return; document.body.classList.toggle('screensaver', on);
  if (on) { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {}); document.activeElement?.blur(); stayLit(); } else { leftAt = performance.now(); if (document.fullscreenElement) document.exitFullscreen(); lamp?.release(); awake(); }
}
$('dreamFull').addEventListener('click', () => screensaver(true));
document.addEventListener('visibilitychange', stayLit);
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) screensaver(false); });
{ let from = null; addEventListener('pointerdown', (e) => { from = onlyDream() ? [e.clientX, e.clientY] : null; }, true); addEventListener('pointerup', (e) => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 8) screensaver(false); from = null; }, true); }
$('catch').addEventListener('click', () => wake(true));
$('wake').addEventListener('click', () => wake(false));
addEventListener('keydown', (e) => { if (!dreaming || document.querySelector('dialog[open]')) return; const act = { Escape: () => (onlyDream() ? screensaver(false) : performance.now() - leftAt > 700 && wake(false)), ArrowRight: onward }[e.key]; if (act && !e.target.closest?.('select')) { e.preventDefault(); e.stopPropagation(); act(); } }, true);
{ // Turning the head while asleep
  const at = new Map(); let wide2 = 0; const v = $('view');
  addEventListener('pointermove', (e) => { if (!dreaming) return; dreaming.pull = [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2]; const q = at.get(e.pointerId); if (!q) return; const x = e.clientX - q[0], y = e.clientY - q[1]; at.set(e.pointerId, [e.clientX, e.clientY]); if (at.size === 1) dreaming.turn(x, y); else { const [a, b] = [...at.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (wide2) dreaming.closer(wide2 / d); wide2 = d; } });
  v.addEventListener('pointerdown', (e) => { if (dreaming) at.set(e.pointerId, [e.clientX, e.clientY]), (wide2 = 0); }, true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => at.delete(e.pointerId));
  { let from = null; v.addEventListener('pointerdown', (e) => { from = dreaming && !onlyDream() ? [e.clientX, e.clientY] : null; }); v.addEventListener('pointerup', (e) => { if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 8) dreaming?.now.life?.greet(); /* a tap: it greets */ from = null; }); } v.addEventListener('wheel', (e) => { if (dreaming) e.preventDefault(), dreaming.closer(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
}

// From a word or a voice

let whyFor = null;
const born = ({ doc: d, why }) => { chosen = -1; part = null; theatre = false; $('why').textContent = why; whyFor = JSON.stringify(d.pose); $('why').hidden = false; commit({ ...(valid(d) ?? d), ...sameLight() }, true); };
$('say').addEventListener('submit', (e) => { e.preventDefault(); if ($('word').value.trim()) { born(fromWords($('word').value)); $('word').blur(); } });
voices(born);

$('new').addEventListener('click', () => { chosen = -1; part = null; commit(another(doc.pose.id), true); });
$('centre').addEventListener('click', () => stats && view.fit(stats, bestSide()));
$('undo').addEventListener('click', undo);
$('redo').addEventListener('click', redo);
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input:not([type=range],[type=radio],[type=checkbox]), textarea, select, [contenteditable]') || document.querySelector('dialog[open]')) return;
  const key = e.key?.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && key === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
  if ((e.ctrlKey || e.metaKey) && key === 'y') { e.preventDefault(); redo(); }
  if ((key === 'delete' || key === 'backspace') && chosen >= 0 && tab === 'build') { e.preventDefault(); $('dropShape').click(); }
});

// Touching the elephant

let seen = {};
/** Walks along the ray until it meets the elephant, and says which part it is. */
function touch(e) {
  if (seen.doc !== doc) seen = { doc, ask: finder(plan({ ...doc, style: 'clay', mix: {} })) };
  const { origin: o, direction: d } = view.ray(e);
  let t = 1;
  for (let i = 0; i < 140 && t < 24; i++) {
    const q = [o.x + d.x * t, o.y + d.y * t, o.z + d.z * t];
    const { d: best, part: who } = seen.ask(q);
    if (q[1] < -0.05) return null;
    if (best < 0.012) return { q, part: who };
    t += best * 0.85;
  }
  return null;
}
let shownKnobs = [];
const shaping = () => tab !== 'build' && tab !== 'print' && tab !== 'wear';
function knobs() {
  quick2();
  const bend = part === 'trunk' && crossing()?.head;
  if (!shaping() || !part || (doc.idea && !bend)) return view.setKnobs((shownKnobs = []));
  const s = bend ? trunkOf(doc).s : derive(part === 'ears' ? freed(doc) : doc);
  shownKnobs = handles(part, s);
  // Handles sit on the bent elephant; dragging works on the straight one.
  const warp = warpOf(s);
  shownKnobs = shownKnobs.map((h) => ({ ...h, straight: h.p, p: warp ? warp.to(h.p) : h.p }));
  view.setKnobs(shownKnobs);
}
function knobAt(e) {
  const far = e.pointerType === 'touch' ? 30 : 17;
  let best = null, d = far;
  for (const h of shownKnobs) { const [x, y] = view.screen(h.p), l = Math.hypot(x - e.clientX, y - e.clientY); if (l < d) (best = h), (d = l); }
  return best;
}
let held = null;
const canvas = $('view');
// A click on something it wears opens the wardrobe there.
let press = null;
canvas.addEventListener('pointerdown', (e) => { press = !e.button && e.isPrimary && tab !== 'build' && (tab === 'wear' || isDressed(doc)) ? [e.clientX, e.clientY] : null; }, true);
canvas.addEventListener('pointerup', (e) => { if (!press || Math.hypot(e.clientX - press[0], e.clientY - press[1]) > 5) return; press = null; const hit = view.partAt(e), p = Object.keys(PLACES)[hit - 220] ?? (tab === 'wear' ? { eyes: 'glasses', mouth: 'neck', hair: 'head', hat: 'head', back: 'body', wings: 'body' }[ALL[hit]] ?? (PLACES[ALL[hit]] ? ALL[hit] : null) : null); if (p && (tab === 'wear' || doc.wear?.[p])) { part = null; if (tab !== 'wear') open('wear'); wear.show(p); } });
canvas.addEventListener('pointerdown', (e) => {
  if (e.button || !e.isPrimary || (tab === 'build' && view.gizmo.axis)) return;
  if (tab === 'build') {
    const hit = touch(e);
    if (hit?.part >= 100 && hit.part < 220) pickShape(hit.part - 100);
    return;
  }
  const onTrunk = part === 'trunk' && crossing()?.head ? knobAt(e) : null;
  if (doc.idea && !onTrunk) { // these are not shaped by hand, but a click still chooses the part
    const hit = shaping() && crossing() ? touch(e) : null;
    if (hit && hit.part < ALL.length && ALL[hit.part] !== part) choose(ALL[hit.part]);
    return;
  }
  let h = knobAt(e), at = h?.p;
  if (!h) {
    const hit = touch(e);
    if (!hit || hit.part >= 100) return;
    const name = ALL[hit.part];
    if (!shaping()) return;
    if (name !== part) choose(name);
    const s = derive(name === 'ears' ? freed(doc) : doc), warp = warpOf(s);
    h = nearest(name, s, warp ? warp.from(hit.q) : hit.q);
    if (h) h = { ...h, straight: h.p, p: warp ? warp.to(h.p) : h.p };
    at = hit.q;
  }
  if (!h) return;
  e.stopImmediatePropagation();
  view.orbit.enabled = false;
  canvas.setPointerCapture(e.pointerId);
  const plane = view.plane(at, h.floor ? 'floor' : h.part === 'ears' || h.ring || h.id === 'side' ? 'free' : 'side');
  held = { h, plane, start: doc, on: onTrunk ? trunkOf(doc) : null, from: view.ray(e).intersectPlane(plane, view.camera.position.clone()), x: e.clientX, y: e.clientY };
}, true);
let hover = 0;
canvas.addEventListener('pointermove', (e) => {
  if (!held) {
    if (e.pointerType === 'touch' || e.buttons || hover) return;
    hover = requestAnimationFrame(() => {
      hover = 0;
      const k = shaping() && knobAt(e), hit = k || !shaping() || (doc.idea && !crossing()) ? null : touch(e), on = hit && hit.part < ALL.length ? hit.part : -1;
      view.highlight(on);
      canvas.style.cursor = k || on >= 0 ? 'pointer' : '';
      tagAt(e, k ? 'Drag' : on >= 0 ? NAMES[ALL[on]] : '');
    });
    return;
  }
  if (!held.moved && Math.hypot(e.clientX - held.x, e.clientY - held.y) < 4) return;
  held.moved = true;
  tagAt(e, '');
  const now = view.ray(e).intersectPlane(held.plane, view.camera.position.clone());
  if (!now || !held.from) return;
  const { h, from, start, on } = held, warp = warpOf(on?.s ?? derive(start)), to = [h.p[0] + now.x - from.x, h.p[1] + now.y - from.y, h.p[2] + now.z - from.z];
  const next = drag(on?.on ?? start, { ...h, p: h.straight }, warp ? warp.from(to) : to);
  change(on ? on.back(next.pose.trunk) : next);
});
const drop = () => {
  if (!held) return;
  const { moved } = held;
  held = null;
  view.orbit.enabled = true;
  if (moved) commit();
};
canvas.addEventListener('pointerup', drop);
canvas.addEventListener('pointercancel', drop);
canvas.addEventListener('pointerleave', (e) => { tagAt(e, ''); if (!held) view.highlight(-1); });
/** The name of what is under the pointer. */
function tagAt(e, text) {
  $('tag').hidden = !text;
  if (!text) return;
  const b = $('stage').getBoundingClientRect();
  $('tag').textContent = text;
  $('tag').style.transform = `translate(${e.clientX - b.left + 14}px, ${e.clientY - b.top + 16}px)`;
}
let helped = null;
// A line of help, until somebody has touched the elephant once
if (!read('slony-hint', false)) { $('hint').hidden = false; helped = () => { $('hint').hidden = true; write('slony-hint', true); helped = null; }; canvas.addEventListener('pointerdown', () => helped?.()); }

/** The little bar at the chosen part: larger, smaller, done. */
const GROW = {
  body: (d, k) => { const b = d.pose.body; b.l = lim2(b.l * k, 0.3, 1.9); b.h = lim2(b.h * k, 0.2, 1.3); b.w = lim2(b.w * k, 0.16, 1.3); },
  head: (d, k) => { d.pose.head.s = lim2(d.pose.head.s * k, 0.4, 2.2); },
  trunk: (d, k) => { const t = d.pose.trunk, p = t.p; t.p = p.map((q) => add(p[0], sub(q, p[0]), k)); t.r = t.r.map((r) => lim2(r * Math.sqrt(k), 0.03, 0.4)); },
  ears: (d, k) => { d.pose.ears.s = lim2(d.pose.ears.s * k, 0.25, 3); },
  tusks: (d, k) => { const t = d.pose.tusks; t.on = true; t.tip = add(TUSK, sub(t.tip, TUSK), k); t.r = lim2(t.r * Math.sqrt(k), 0.03, 0.14); },
  legs: (d, k) => { d.pose.body.y = lim2(d.pose.body.y * k, 0.35, 2.2); },
  tail: (d, k) => { d.pose.tail.tip = d.pose.tail.tip.map((v) => v * k); },
};
const lim2 = (v, a, b) => Math.min(b, Math.max(a, v));
function grow(k) {
  commit(edit((d) => {
    if (GROW[part]) GROW[part](d, k);
    else { const m = d.more[part], bare = ['none', 'plain'].includes(m.kind); if (bare && k > 1) m.kind = Object.keys(KINDS[part])[1]; else if (!bare) m.s = lim2(m.s * k, 0.4, 2); }
    steady(d);
  }));
}
$('less').addEventListener('click', () => grow(1 / 1.12));
$('greater').addEventListener('click', () => grow(1.12));
$('quickShut').addEventListener('click', () => { part = null; refreshPart(); knobs(); });
function quick2() {
  const g = view.mesh.geometry.attributes, kin = crossing(), show = shaping() && part && (!doc.idea || kin);
  $('quick').hidden = !show;
  if (!show) return;
  $('quickName').textContent = NAMES[part];
  // It sits above the middle of the part, wherever that is on this elephant.
  const id = ALL.indexOf(part), p = g.position?.array, own = g.part?.array; let n = 0, x = 0, y = -9, z = 0;
  if (p && own) for (let i = 0; i < own.length; i += 5) if (own[i] === id) { n++; x += p[3 * i]; z += p[3 * i + 2]; y = Math.max(y, p[3 * i + 1]); }
  const at = view.screen(n ? [x / n, y, z / n] : [0.3, stats?.height ?? 1.9, 0]), b = $('stage').getBoundingClientRect(), box = $('quick'), left = wide.matches ? $('tools').getBoundingClientRect().right - b.left + 12 : 8;
  if (!wide.matches) { box.style.left = `${(b.width - box.offsetWidth) / 2}px`; box.style.top = `${b.height - box.offsetHeight - 8}px`; return; } // on a phone it would lie on the handles
  box.style.left = `${lim2(at[0] - b.left - box.offsetWidth / 2, left, b.width - box.offsetWidth - 8)}px`;
  box.style.top = `${lim2(at[1] - b.top - box.offsetHeight - 18, 64, b.height - box.offsetHeight - 12)}px`;
}
view.orbit.addEventListener('change', () => { if (!$('quick').hidden) quick2(); });

// Everything on the page that shows the document

let drawn = '';
/** What the shape and its colours depend on: light and background can change without building it again. */
const shapeOf = () => JSON.stringify({ ...doc, light: 0, paper: 0, name: 0 });
function refresh() {
  $('undo').disabled = !past.length;
  $('redo').disabled = !future.length;
  $('exaggerate').value = doc.look.exaggerate; $('melt').value = 1 - doc.look.likeness; $('meltRow').hidden = !melts(doc); $('whole').hidden = Boolean(part) || !shapes(doc);
  for (const b of all('#builds button')) b.setAttribute('aria-checked', b.dataset.build === (doc.pose.build ?? 'normal'));
  for (const t of tiles) t.b.setAttribute('aria-checked', t.id === doc.style);
  $('styleBox').hidden = ['cross', 'child', 'craft'].includes(doc.idea?.kind) || Boolean(doc.idea?.of); // there the style changes nothing
  for (const b of all('#stuff button')) b.setAttribute('aria-checked', b.dataset.stuff === (doc.stuff?.all ?? ''));
  const { detail } = STYLES[doc.style];
  $('detail').hidden = !detail;
  if (detail) { $('detail').querySelector('span').textContent = STYLES[doc.style].name; const [a, b] = all('#detail i'); a.textContent = detail[0]; b.textContent = detail[1]; $('detailRange').value = doc.look.detail; }
  $('both').checked = doc.both !== false;
  // Paint is only offered where it can be seen: many elephants bring their own colours.
  const kind2 = doc.idea?.kind, own = nameOf(doc.idea ?? {}), painted = doc.natural === false || !(own === 'beest' || ['craft', 'cross', 'child'].includes(kind2) || STYLES[doc.style].natural);
  $('colours').hidden = $('finish').hidden = !painted; $('ownColour').hidden = painted; $('toColours').hidden = painted || !own;
  $('ownColour').textContent = own ? 'This one has its own colours. You can change each of them.' : 'This one wears the real colours of its animal. Untick “Real materials” to paint it, or choose what it is made of above.';
  const all0 = doc.stuff?.all, open0 = JSON.stringify([all0, Object.keys(doc.stuff?.tune?.[all0] ?? {}).sort()]); if ($('stuffTools').dataset.now !== open0) { $('stuffTools').dataset.now = open0; $('stuffTools').replaceChildren(...(all0 ? stuffDials(all0) : [])); }
  $('naturalRow').hidden = !(doc.idea ? ['missing', 'aged', 'eaten', 'sung', 'cross', 'child', 'job', 'move', 'stack', 'craft'].includes(doc.idea.kind) : STYLES[doc.style].natural);
  $('natural').checked = doc.natural !== false;
  for (const b of all('#poses button')) b.setAttribute('aria-checked', b.dataset.pose === (doc.pose.id ?? 'standing'));
  $('title').value = doc.name;
  for (const [key, value] of [['colour', doc.colour], ['paper', doc.paper], ['finish', doc.finish]]) for (const r of all(`[name=${key}]`)) r.checked = r.value === value;
  refreshLight();
  document.title = `${doc.name || 'Make an elephant'} | Slony`;
  for (const f of [...counters, ...benders]) f();
  if (whyFor && whyFor !== JSON.stringify(doc.pose)) { whyFor = null; $('why').hidden = true; }
  refreshPart();
  wear.refresh();
  $('more').querySelector('[value=hat]').parentElement.hidden = doc.more.hat.kind === 'none' && part !== 'hat'; // hats are in the wardrobe now
  refreshIdeas();
  refreshShapes();
  knobs();
  report();
  view.paint(doc); tone();
  const shape = shapeOf(); if (drawn !== shape) { drawn = shape; work.touch(); }
}

const wide = matchMedia('(min-width: 900px)');
function margins() {
  if (!wide.matches) { $('stage').style.setProperty('--shift', '0px'); return view.setMargins({ left: 0, right: 0, bottom: 0 }); }
  const b = $('stage').getBoundingClientRect();
  view.setMargins({ left: ($('tools').offsetLeft + $('tools').offsetWidth + 8) / b.width, right: 0, bottom: 0 });
  $('stage').style.setProperty('--shift', `${($('tools').offsetLeft + $('tools').offsetWidth) / 2}px`);
}
new ResizeObserver(margins).observe($('stage'));
Object.defineProperties(window.maker, { doc: { get: () => doc, set: (d) => commit(d) }, stats: { get: () => stats }, dreaming: { get: () => dreaming }, diary: { get: () => diary }, work: { value: work } });
// A picture of any document from any side, for reviewing styles.
window.maker.greet = (t) => ({ text: t, ...inked(t, 52) });
window.maker.word = (t) => fromWords(t).doc;
window.maker.voice = (id) => fromVoice(sample(id)).doc;
window.maker.portraits = portraits;
window.maker.turn = (slug) => ofGallery(slug).turn;
window.maker.own = (id) => CROSS[id]?.own ?? {};
window.maker.ask = (d, options) => quick.ask(d, options);
window.maker.pose = (d, id, flip) => strike({ ...fresh(), ...d }, id, flip);
window.maker.snap = async (d, from, size = 512, cell = 0.018, close = null) => { const c = el('canvas', { width: size, height: size }); portraits.renderer.setSize(size, size, false); portraits.take(await quick.ask({ ...fresh(), ...d }, { cell, parts: false }), { ...fresh(), ...d }, c, from, close); return c.toDataURL('image/jpeg', 0.92); };
open(read('slony-seen', false) ? 'magic' : 'start');
write('slony-seen', true);
