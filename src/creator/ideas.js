// Ideas: other answers to the question what an elephant is. This is the panel; the solids are made elsewhere.
import { FILMS } from './moments.js';
import { FIGURES } from './faces.js';
import { HOLES, PLACES, BELLIES } from './remake.js';
import { THINGS } from './things.js';
import { CROSS, FAMILIES } from './crossings.js';
import { wished, byChance } from './legends.js';
import { HEADS } from './nature.js';
import { FACES } from './skulls.js';
import { RECIPES } from './family.js';
import { nameOf, sibling } from './marriage.js';
import { JOBS, MOVES, STACKS } from './works.js';
import { CRAFTS } from './crafts.js';
import { formulaBox } from './formulabox.js';
import { moves, DIALS, settings, colourOf, nameOf as nameOf2 } from './dials.js';

/** What was looked for in the long lists of pictures. */
const wanted = {};
export const IDEAS = {
  one: { name: 'Just one elephant', tip: 'Choose an idea. Pose, parts and style still work as before.' },
  cross: { name: 'All creatures and things', tip: 'It always has a trunk and big ears. The pose decides where it looks and what the trunk does; below you can give it another head.', start: { animal: 'lion', d: 0.7 } },
  craft: { name: 'Unusual crafts', tip: 'Knitted, woven, mended with gold, grown from crystal. Pose and parts work as before.', start: { craft: 'knit', size: 0.5, seed: 0 }, keeps: true },
  geometry: { name: 'Geometry and waves', tip: 'Elephants made of sines, circles and solids. Pose and parts work as before.', as: 'craft', start: { craft: 'minimal', size: 0.5, seed: 0 }, keeps: true },
  child: { name: 'Breed two elephants', tip: 'Choose two parents: yours, or any of the gallery. Their child can have children too.', start: {} },
  job: { name: 'An elephant with a job', tip: 'Real, hollow, usable things. Made for the size you choose under Print.', start: { job: 'teapot', lid: 'beside' }, keeps: true },
  move: { name: 'It really moves', tip: 'Most of them are printed in one go, already put together. The gaps are part of the model.', start: { way: 'links', n: 0.5 }, keeps: true },
  stack: { name: 'Towers and parades', tip: 'Your elephant, several times. The one on top keeps your pose.', start: { form: 'tower', n: 4 }, keeps: true },
  eaten: { name: 'It ate something', tip: 'The belly is hollow, and you can see what is in it.', start: { thing: 'piano', belly: 'window', s: 1 } },
  aged: { name: 'After a very long time', tip: 'Wind, rain and roots have had their way with it.', start: { place: 'jungle', years: 0.6 } },
  moments: { name: 'All moments at once', tip: 'One elephant at several moments in a single sculpture, like a photo with a long exposure.', start: { film: 'walk', n: 6, way: 1, fade: 0.5 } },
  faces: { name: 'Two faces', tip: 'From the side it is your elephant, from the front something else.', start: { front: 'cat', carve: 1 } },
  missing: { name: 'The missing elephant', tip: 'Everything is there except the elephant. You only see it because it is not there.', start: { form: 'half' } },
  sung: { name: 'A voice', tip: 'Time runs from tail to trunk, high notes on its back, low ones below. For another sound choose “Use my voice”.', hidden: true, start: {} },
};
/** The page of an idea. Some crafts have a page of their own. */
export const kindOf = (idea) => (idea?.kind === 'craft' ? (CRAFTS[idea.craft]?.group ?? 'craft') : idea?.kind);
const names = (list) => Object.fromEntries(Object.entries(list).map(([k, f]) => [k, f.name]));

/** A word as a small black and white picture, letters close together on one bar. */
export function inked(text, h = 110) {
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), font = `900 ${h}px "Rubik Variable", sans-serif`;
  x.font = font;
  c.width = Math.min(h > 60 ? 620 : 900, Math.ceil(x.measureText(text).width) + 40); c.height = h * 2;
  x.font = font; x.textBaseline = 'middle'; x.fillStyle = '#000'; x.letterSpacing = `${h > 60 ? -4 : 1}px`;
  x.fillText(text, 20, h, c.width - 40);
  const { data } = x.getImageData(0, 0, c.width, c.height), on = (i, j) => data[4 * (i + c.width * j) + 3] > 110;
  let [l, r, t, b] = [c.width, 0, c.height, 0];
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) if (on(i, j)) (l = Math.min(l, i)), (r = Math.max(r, i)), (t = Math.min(t, j)), (b = Math.max(b, j));
  if (r <= l) return null;
  const w = r - l + 1, H = b - t + 1, bytes = new Uint8Array(Math.ceil((w * H) / 8));
  for (let j = 0; j < H; j++) for (let i = 0; i < w; i++) if (on(l + i, t + j) || (h > 60 && j > H * 0.93)) { const n = i + w * j; bytes[n >> 3] |= 1 << (n & 7); }
  return { w, h: H, data: btoa(String.fromCharCode(...bytes)) };
}

/** The controls of each idea. `ui` holds the helpers of the page. */
export const ideaTools = ({ el, choice, slider, tick, change, inks, doc, view, draw, theatre, bloom, night, move, reel, flow, leaf, kin, parts }) => {
  const tune = (label, key, min, max, ends, whole) => slider(label, doc().idea[key], min, max, (d, v) => { d.idea[key] = whole ? Math.round(v) : v; }, ends);
  const button = (text, act) => { const b = el('button', { type: 'button', textContent: text }); b.addEventListener('click', act); return b; };
  /** The controls that only one creature has. */
  const ownDials = (id) => { const own = CROSS[id]?.own; if (!own) return []; const now = wished(doc(), id, own), put = (d, k, v) => { ((d.idea.own ??= {})[id] ??= {})[k] = v; }; return [...Object.entries(own).map(([k, v]) => (v.pick ? choice(v.name, v.pick, now[k], (d, q) => put(d, k, q)) : slider(v.name, now[k], v.range[0], v.range[1], (d, q) => put(d, k, q), v.range[3]))), button('Mix it up', () => change((d) => { (d.idea.own ??= {})[id] = byChance(own); }))]; };
  const note = (textContent) => el('p', { className: 'tip', textContent });
  const writing = formulaBox({ el, doc, change });
  /** Words that stand on the front edge of the pop-up card. */
  const greeting = () => {
    const i = el('input', { type: 'text', className: 'word', maxLength: 26, value: doc().idea.set?.popup?.words?.text ?? '', placeholder: 'For example: Happy birthday' }); i.setAttribute('aria-label', 'Your words on the card');
    i.addEventListener('change', () => { const text = i.value.trim(), bits = text && inked(text, 52); change((d) => { const s = ((d.idea.set ??= {}).popup ??= {}); if (bits) s.words = { text, ...bits }; else delete s.words; }); });
    return el('label', { className: 'field' }, el('span', { textContent: 'Your words on the card' }), i);
  };
  /** What was chosen, as one row; the other pictures fold out below it. */
  let unfolded = true;
  const folder = (name, picture, tiles) => { const box = el('details', { className: 'folder', open: unfolded }, el('summary', {}, el('img', { src: `${import.meta.env.BASE_URL}kinds/${picture}.webp`, alt: '', width: 72, height: 63 }), el('b', { textContent: name }), el('span', { textContent: 'Change' })), tiles); box.addEventListener('toggle', () => { unfolded = box.open; }); return box; };
  /** The colours and sliders of one creation, from the table in dials.js. */
  const own = (...between) => {
    const { idea } = doc(), name = nameOf2(idea), D = DIALS[name], now = settings(idea), at = (d, key) => ((d.idea[key] ??= {})[name] ??= {}), changed = Object.keys(idea.inks?.[name] ?? {}).length + Object.keys(idea.set?.[name] ?? {}).length;
    return [...(D.colours ? [inks(Object.entries(D.colours).map(([key, text]) => [text, colourOf(idea, key), (d, v) => { at(d, 'inks')[key] = v; }]))] : []), ...between,
      ...Object.entries(D.picks ?? {}).filter(([, v]) => !v[3] || v[3](idea, now)).map(([key, [text, words]]) => choice(text, words, now[key], (d, v) => { at(d, 'set')[key] = v; })),
      ...Object.entries(D.dials ?? {}).filter(([, v]) => !v[6] || v[6](idea, now)).map(([key, [text, low, high, , ends, whole]]) => { const s = slider(text, now[key], low, high, (d, v) => { at(d, 'set')[key] = whole ? Math.round(v) : v; }, ends); if (key === 'bulb') s.classList.add('indark'); return s; }),
      ...(changed ? [button('Back to how it was', () => change((d) => { if (d.idea.inks) delete d.idea.inks[name]; if (d.idea.set) delete d.idea.set[name]; }))] : [])];
  };
  const pair = (...kids) => el('div', { className: 'row even' }, ...kids);
  /** A choice in pictures, if need be in groups. */
  const pictures = (label, prefix, groups, now, set) => {
    const box = el('div', { className: 'tiles many' });
    box.setAttribute('role', 'radiogroup'); box.setAttribute('aria-label', label);
    for (const [name, list] of Object.entries(groups)) {
      if (name) box.append(el('h3', { textContent: name }));
      box.append(...Object.entries(list).map(([id, text]) => {
        const b = el('button', { type: 'button', title: text }, el('img', { src: `${import.meta.env.BASE_URL}kinds/${prefix}-${id}.webp`, alt: '', loading: 'lazy', width: 200, height: 175 }), el('span', { textContent: text }));
        b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', id === now); b.dataset.pick = id;
        b.addEventListener('click', () => change((d) => set(d, id)));
        return b;
      }));
    }
    return Object.values(groups).reduce((n, l) => n + Object.keys(l).length, 0) > 40 ? sought(box, prefix, Object.keys(groups).filter(Boolean)) : box;
  };
  /** A long list gets a search field and a choice of families above it; both are remembered while one works. */
  const sought = (box, prefix, families) => {
    const now = (wanted[prefix] ??= { text: '', family: '' }), field = el('input', { type: 'search', className: 'word', placeholder: 'Find by name', value: now.text }), family = el('select', { className: 'word' }, new Option(`All ${families.length} families`, ''), ...families.map((f) => new Option(f, f))), none = el('p', { className: 'note', textContent: 'Nothing with that name. Try a shorter word.', hidden: true });
    field.setAttribute('aria-label', 'Find by name'); family.setAttribute('aria-label', 'Family'); family.value = now.family;
    const sift = () => { let head = null, any = 0, all = 0; const words = now.text.trim().toLowerCase().split(/\s+/), close = () => { if (head) head.hidden = !any; }; for (const n of box.children) { if (n.tagName === 'H3') { close(); head = n; any = 0; continue; } const ok = (!now.family || head?.textContent === now.family) && words.every((w) => `${n.title} ${head?.textContent ?? ''}`.toLowerCase().includes(w)); n.hidden = !ok; any += ok; all += ok; } close(); none.hidden = all > 0; };
    field.addEventListener('input', () => { now.text = field.value; sift(); }); family.addEventListener('change', () => { now.family = family.value; sift(); }); sift();
    return el('div', { className: 'sought' }, el('div', { className: 'row even' }, field, family), none, box);
  };
  const tools = {
    moments: () => {
      const { film } = doc().idea, still = ['nod', 'sweep'].includes(film);
      return [
        choice('What happens', names(FILMS), film, (d, v) => { d.idea.film = v; }),
        tune('Moments', 'n', 2, 10, ['Two', 'Ten'], true),
        ...(still ? [] : [tune('Distance', 'way', 0.3, 2, ['Close together', 'Far apart'])]),
        ...(still || film === 'spin' ? [] : [tune('The past', 'fade', 0, 1, ['As clear', 'Fading'])]),
      ];
    },
    missing: () => [choice('What is left', names(HOLES), doc().idea.form, (d, v) => { d.idea.form = v; })],
    aged: () => [choice('Where it stood', names(PLACES), doc().idea.place, (d, v) => { d.idea.place = v; }), tune('Time', 'years', 0, 1, ['Yesterday', '3000 years'])],
    eaten: () => [choice('What it ate', names(THINGS), doc().idea.thing, (d, v) => { d.idea.thing = v; }), choice('The belly', names(BELLIES), doc().idea.belly, (d, v) => { d.idea.belly = v; d.stuff ??= { all: null, parts: {} }; if (v === 'glass') d.stuff.all ??= 'glass'; else if (d.stuff.all === 'glass') d.stuff.all = null; }), tune('How big', 's', 0.5, 1.15, ['A bite', 'Too much'])],
    cross: () => [...ownDials(doc().idea.animal), pictures('Crossed with', 'cross', Object.fromEntries(Object.entries(FAMILIES).map(([n, l]) => [n, names(l)])), doc().idea.animal, (d, v) => { d.idea.animal = v; }), choice('Head', FACES, doc().idea.face ?? 'own', (d, v) => { if (v === 'own') delete d.idea.face; else d.idea.face = v; }), ...(CROSS[doc().idea.animal]?.coat ? [choice('Skin of the head', names(HEADS), doc().idea.head ?? 'same', (d, v) => { d.idea.head = v; })] : []), button('Another one', () => change((d) => { const all = Object.keys(CROSS).filter((k) => k !== d.idea.animal); d.idea.animal = all[Math.floor(Math.random() * all.length)]; })), button('Change its parts', parts), note('Body, legs, neck, trunk, ears, tail, and extra parts such as wings or a hat are under Parts. Or click them on the elephant.'), ...(doc().idea.animal === 'boa' ? [tune('The snake', 'd', 0, 1, ['Closed', 'Open'])] : [])],
    child: () => {
      const { idea } = doc(), parent = (key, who) => { const p = idea[key], b = el('button', { type: 'button' }, kin.face(p), el('span', { textContent: nameOf(p) }), el('small', { textContent: `${who}. Change` })); b.addEventListener('click', () => kin.ask(who.toLowerCase(), (q) => change((d) => { d.idea[key] = q; }))); return b; };
      const round = (key, who) => (idea[key].gallery ? [slider(`Turn the ${who}`, idea[key].turn ?? 0, -Math.PI, Math.PI, (d, v) => { d.idea[key].turn = v; })] : []);
      return [el('div', { className: 'couple' }, parent('a', 'Mother'), parent('b', 'Father')), choice('Who gives what', names(RECIPES), idea.recipe, (d, v) => { d.idea.recipe = v; d.idea.t = RECIPES[v].t ?? 0.5; }), tune('Takes after', 't', 0, 1, ['Its mother', 'Its father']), pair(button('Another child', () => change((d) => { d.idea = sibling(d.idea); })), button('Family tree', () => kin.tree(doc()))), ...round('a', 'mother'), ...round('b', 'father')];
    },
    job: () => {
      const { job } = doc().idea, tell = { teapot: 'The trunk pours. Ordinary printing plastic is not safe for food or hot tea, so keep it for show.', pot: 'Three holes in the belly let the water out.', pens: 'Five holes for pencils up to 8 mm.', bank: 'Coins up to 26 mm go in at the back. The plug for the belly is printed beside it.', whistle: 'Blow in at the tail. Drawn like a recorder, but nobody has printed and blown it yet. Print it 100 mm high or more.', chess: 'King, queen, bishop, knight, rook and pawn. For a whole set print the pawn sixteen times, bishop, knight and rook four times each, king and queen twice.' };
      return [pictures('Its job', 'job', { '': names(JOBS) }, job, (d, v) => { d.idea.job = v; }), ...(job === 'teapot' ? [choice('The lid', { beside: 'Beside it, for printing', on: 'On the pot, to look at' }, doc().idea.lid ?? 'beside', (d, v) => { d.idea.lid = v; })] : []), note(tell[job])];
    },
    geometry: () => tools.craft(),
    craft: () => {
      const { idea } = doc(), { craft, seed = 0 } = idea, c = CRAFTS[craft], n = c.looks?.length ?? 1;
      return [
        folder(c.name, `craft-${craft}`, pictures(c.group ? 'Made from' : 'How it is made', 'craft', { '': names(Object.fromEntries(Object.entries(CRAFTS).filter(([, o]) => o.group === c.group))) }, craft, (d, v) => { unfolded = false; d.idea.craft = v; d.idea.seed = 0; })), note(c.tell), ...(craft === 'formula' ? [writing(), ...(moves(idea) ? flow() : [])] : []), ...(craft === 'starlamp' ? night() : []), ...(craft === 'puppet' ? move() : []), ...(craft === 'fourier' ? reel() : []), ...(craft === 'popup' ? [greeting(), ...(idea.set?.popup?.build === 'slots' ? [] : leaf(idea.set?.popup?.build === 'sheet'))] : []),
        ...(!idea.of || idea.of.kind === 'cross' ? [choice('Body', { '': 'Elephant', ...Object.fromEntries(Object.entries(CROSS).sort((a, b) => (b[0] === 'cat') - (a[0] === 'cat') || a[1].name.localeCompare(b[1].name)).map(([id, k]) => [id, k.name])) }, idea.of?.animal ?? '', (d, v) => { if (v) d.idea.of = { kind: 'cross', animal: v, d: 0.5 }; else delete d.idea.of; })] : []),
        ...(c.looks ? [choice(craft === 'cat' ? 'Cat' : 'Set of colours', Object.fromEntries(c.looks.map((t, i) => [i, t])), String(seed % n), (d, v) => { d.idea.seed = (d.idea.seed ?? 0) - (seed % n) + +v; if (d.idea.inks) delete d.idea.inks[craft]; if (craft === 'cat' && d.idea.set) delete d.idea.set.cat; })] : []),
        ...own(slider('Size', idea.size, 0, 1, (d, v) => { d.idea.size = v; }, c.slide)),
        ...(c.again ? [button(c.again, () => change((d) => { d.idea.seed = (d.idea.seed ?? 0) + n; }))] : []),
      ];
    },
    move: () => {
      const { way } = doc().idea, tell = { links: 'Ball joints inside the trunk. Lay it on its side to print, and make it 120 mm or more.', wheels: 'The axles turn inside the feet. Print it 100 mm or more, and turn the wheels gently loose.', rocker: 'Touch it and it rocks.', beest: 'After the Strandbeests of Theo Jansen. Each leg is eleven bars and one crank, in the lengths he found. On screen it walks; the print is a sculpture in the middle of a step. Print it 150 mm or more. Pose and parts do not change it.', marbles: 'In at the trunk, down the spiral in the belly, out at the back. The report under Print says how large the ball may be.' };
      return [pictures('How it moves', 'move', { '': names(MOVES) }, way, (d, v) => { d.idea.way = v; }), ...(way === 'links' ? [tune('Links', 'n', 0, 1, ['Few', 'Many'])] : way === 'beest' ? [slider('Legs', doc().idea.rows ?? 4, 3, 6, (d, v) => { d.idea.rows = Math.round(v); }, ['6', '12']), ...bloom('Let it walk', 'elephant-walking'), ...own()] : []), note(tell[way])];
    },
    stack: () => [pictures('How they stand', 'stack', { '': names(STACKS) }, doc().idea.form, (d, v) => { d.idea.form = v; }), ...(doc().idea.form === 'world' ? [] : [tune('Elephants', 'n', 2, 8, doc().idea.form === 'bloom' ? ['25', '58'] : ['Two', 'Eight'], true)]), ...(doc().idea.form === 'bloom' ? [...bloom(), ...own(), note('They stand at the golden angle, like the seeds of a sunflower. After every turn of 137.5° each one is where the next one was, one step further and a little older. To see it with a real print, spin it 550 times a minute and film it with 24 pictures a second.')] : [])],
    sung: () => [tune('How loud', 'loud', 0.1, 1, ['Whisper', 'Shout'])],
    faces: () => {
      const { front, text } = doc().idea, extra = [];
      if (front === 'text') {
        const i = el('input', { type: 'text', className: 'word', maxLength: 14, value: text ?? '' });
        i.setAttribute('aria-label', 'The word');
        i.addEventListener('change', () => { const word = i.value.trim() || 'Slony', bits = inked(word); if (bits) change((d) => { d.idea.text = word; d.idea.bits = bits; }); });
        extra.push(i);
      }
      if (front === 'drawn') extra.push(button('Draw it', draw));
      return [
        choice('From the front', names(FIGURES), front, (d, v) => {
          d.idea.front = v;
          delete d.idea.bits;
          if (v === 'text') { d.idea.text ??= 'Slony'; d.idea.bits = inked(d.idea.text); }
          if (v === 'drawn') d.idea.points ??= [[0, -1], [0.9, -0.2], [0.35, 1], [-0.7, 0.75], [-0.3, 0.05], [-0.9, -0.5]];
        }),
        ...extra,
        tune('Relief', 'carve', 0, 1.4, ['Smooth', 'Deep']),
        theatre(),
        pair(button('From the side', () => view([0, 0.06, 1])), button('From the front', () => view([1, 0.06, 0.001]))),
      ];
    },
  };
  return tools;
};
