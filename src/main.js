import '@fontsource-variable/rubik';
import { elephants } from './catalog.js';
import { Stage, LIGHTS } from './stage.js';
import { lightOf, tidyLight } from './creator/light.js';
import { read, write } from './store.js';
import PARENTS from './creator/gallery.json';
import { Check } from './check.js';
import { Mine } from './mine.js';
import { Browse, date } from './browse.js';
import { grams, dimensions, toSTL, to3MF, save } from './export.js';

const $ = (id) => document.getElementById(id);
const base = import.meta.env.BASE_URL;
for (const e of elephants) e.path = `${base}models/${e.id}/`;

const stage = new Stage($('view'));
window.stage = stage; // used by scripts/shots.mjs
stage.lightFrom(`${base}light/studio.hdr`).catch(() => say('The studio light could not be loaded. Reload the page to try again.'));

let current;

function say(text = '') {
  $('status').textContent = text;
}

/** Black or white, whichever reads better on the backdrop. */
function inkFor(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? '#17130f' : '#ffffff';
}

$('shelf').append(
  ...elephants.map((e) => {
    const a = document.createElement('a');
    a.href = `#${e.id}`;
    a.style.background = e.paper;
    const img = new Image(320, 320);
    img.src = `${e.path}thumb.webp`;
    img.alt = e.name;
    img.loading = 'lazy';
    a.append(img);
    a.title = e.name;
    e.link = a;
    return a;
  }),
);

// The overview: every elephant, with search, sorting and filters.
for (const e of elephants) {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = `#${e.id}`;
  const img = new Image(320, 320);
  img.src = `${e.path}thumb.webp`;
  img.alt = '';
  img.loading = 'lazy';
  img.style.background = e.paper;
  const name = document.createElement('strong');
  name.textContent = e.name;
  const from = document.createElement('span');
  from.textContent = e.origin;
  e.note = document.createElement('span');
  e.note.className = 'note';
  a.append(img, name, from, e.note);
  li.append(a);
  a.addEventListener('click', () => $('hall').close());
  e.card = a;
  e.item = li;
}

const check = new Check({ elephants, order: () => browse.order, stage, say, onLayout: () => (margins(), relight()), open: (e) => (location.hash = e.id) });
const mine = new Mine({ elephants, say });
const browse = new Browse({ elephants, mine, check: () => check });
browse.update();
$('all').addEventListener('click', () => {
  browse.update(); // your marks may have changed
  stage.paused = true;
  $('hall').showModal();
});
$('hall').addEventListener('close', () => {
  stage.paused = false;
  centre('auto');
});
$('shut').addEventListener('click', () => $('hall').close());

// Your marks live in this browser only, so they can be saved to a file and taken to another one.
$('keep').addEventListener('click', () => {
  const list = { slony: 1, saved: new Date().toISOString(), mine: mine.marks, check: check.marks };
  save(new Blob([JSON.stringify(list, null, 1)], { type: 'application/json' }), 'slony-my-list.json');
});
$('bring').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', async () => {
  try {
    const list = JSON.parse(await $('file').files[0].text());
    if (!list.slony) throw new Error('not a saved list');
    mine.merge(list.mine);
    check.merge(list.check);
    browse.update();
    $('found').textContent += '. Your list was added.';
  } catch {
    $('found').textContent = 'This file is not a list saved here. Pick slony-my-list.json.';
  }
  $('file').value = '';
});

/** Bring the open elephant to the middle of the strip. */
function centre(behavior) {
  const shelf = $('shelf');
  if (current?.link.parentNode === shelf) shelf.scrollTo({ left: current.link.offsetLeft - (shelf.clientWidth - current.link.offsetWidth) / 2, behavior });
}

async function open(item) {
  current?.link.removeAttribute('aria-current');
  current = item;
  item.link.setAttribute('aria-current', 'true');
  centre(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');

  document.title = `${item.name} | Slony`;
  $('name').textContent = item.name;
  $('origin').textContent = item.origin;
  // In the workshop it can have children, with an elephant of your own or another one from here
  $('breed').hidden = !Object.hasOwn(PARENTS, item.id);
  $('breed').href = `create.html#breed=${item.id}`;
  $('story').textContent = item.story;
  const credit = $('credit');
  credit.replaceChildren(item.credit.text, ' ');
  if (item.credit.url) credit.append(link(item.credit.source, item.credit.url), ', ');
  credit.append(item.credit.licenceUrl ? link(item.credit.licence, item.credit.licenceUrl) : item.credit.licence, `. Added ${date(item.facts.added)}.`);
  $('view').setAttribute('aria-label', `3D view of ${item.name}`);
  document.querySelector('[name=look][value=colour]').checked = true;
  $('height').max = Math.max(250, item.info.minHeight);
  // Start at 10 cm, or lower if the elephant would then be too long for a home printer.
  const longest = Math.max(...item.info.size);
  $('height').min = Math.min(30, Math.max(5, Math.floor(60 / longest / 5) * 5)); // flat pieces are far wider than high
  $('height').value = Math.max(Math.min(100, Math.floor(200 / longest / 5) * 5), item.info.minHeight);
  measure();
  check.change(item);
  mine.change(item);

  stage.setPaper(item.paper);
  relight();
  say('Loading');
  try {
    const shown = await stage.load(item, (e) => {
      if (current === item && e.total) say(`Loading ${Math.round((e.loaded / e.total) * 100)}%`);
    });
    if (shown) {
      say();
      if (check.on) check.turn();
    }
  } catch (error) {
    console.error(error);
    if (current === item) say('This elephant could not be loaded. Check your connection and pick it again.');
  }
}

function link(text, href) {
  const a = document.createElement('a');
  a.textContent = text;
  a.href = href;
  return a;
}

function measure() {
  const height = +$('height').value;
  const { info } = current;
  const [w, d] = dimensions(info, height);
  $('heightText').textContent = `${height} mm`;
  $('size').textContent = `${w} × ${d} × ${height} mm, about ${Math.max(1, Math.round(grams(info, height)))} g of PLA`;
  $('advice').textContent =
    height < info.minHeight
      ? `Thin parts may break. Print at ${info.minHeight} mm or taller.`
      : Math.max(w, d, height) > 250
        ? 'Longer than most home printers can take (25 cm). Choose a smaller height or cut it in the slicer.'
        : 'The bottom is flat. Use tree supports under overhanging parts.';
}

$('height').addEventListener('input', measure);
$('looks').addEventListener('change', async (e) => {
  const item = current;
  if (e.target.value === 'print') say('Loading print model');
  try {
    await stage.setLook(e.target.value);
  } catch {
    if (current === item) say('The print model could not be loaded. Try again.');
    return;
  }
  if (current === item) say();
});

// The light: daylight in the studio, or outdoors in the morning, the evening or at night. It stays for the next elephants.
let light = tidyLight(read('slony-light', null), LIGHTS);
/** The page around the picture takes the colour behind the elephant. */
function tone() {
  const paper = stage.tone();
  document.documentElement.style.setProperty('--paper', paper);
  document.documentElement.style.setProperty('--ink', inkFor(paper));
}
function relight() {
  // The photo is compared in plain daylight: colours cannot be judged at night.
  const L = lightOf({ light }, LIGHTS);
  stage.setLight(check?.on ? lightOf(null, LIGHTS) : L);
  if (current) tone();
  for (const r of document.querySelectorAll('[name=mood]')) r.checked = r.value === L.mood;
  for (const input of document.querySelectorAll('[data-lamp]')) {
    const value = L[input.dataset.lamp] ?? (input.dataset.lamp === 'ground' ? stage.colour : null);
    input.parentElement.hidden = value === null;
    if (value !== null) input.value = value;
  }
  $('ownLight').hidden = !light || Object.keys(light).every((k) => k === 'mood');
}
function setLight(change) {
  light = tidyLight(change, LIGHTS);
  write('slony-light', light ?? null);
  relight();
}
const part = (tag, props, ...kids) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
};
for (const [id, name] of [['day', 'Day'], ['morning', 'Morning'], ['evening', 'Evening'], ['moon', 'Moon']]) {
  const input = part('input', { type: 'radio', name: 'mood', value: id });
  input.addEventListener('change', () => (setLight({ mood: id }), watch()));
  $('moods').append(part('label', {}, input, part('span', { textContent: name })));
}
$('light').dataset.lamp = 'turn';
for (const [key, label, min, max, ends] of [
  ['high', 'How high it stands', 3, 85, ['On the horizon', 'Overhead']],
  ['soft', 'Edges of the shadow', 0, 1, ['Sharp', 'Soft']],
  ['dark', 'Depth of the shadow', 0, 1, ['Bright', 'Dark']],
  ['strong', 'Strength', 0, 1, ['Weak', 'Strong']],
]) {
  const input = part('input', { type: 'range', min, max, step: (max - min) / 200 });
  input.dataset.lamp = key;
  $('lampDials').append(part('label', { className: 'slide' }, label, input, part('small', {}, ...ends.map((textContent) => part('span', { textContent })))));
}
for (const [key, label] of [['sun', 'Light'], ['sky', 'Sky'], ['ground', 'Ground']]) {
  const input = part('input', { type: 'color' });
  input.dataset.lamp = key;
  $('lampInks').append(part('label', {}, input, label));
}
for (const input of document.querySelectorAll('[data-lamp]')) {
  input.addEventListener('input', () => setLight({ ...light, [input.dataset.lamp]: input.type === 'color' ? input.value : +input.value }));
}
$('against').addEventListener('click', () => setLight({ ...light, ...stage.against() }));
$('ownLight').addEventListener('click', () => setLight({ mood: light?.mood }));
$('lamp').addEventListener('toggle', () => $('lamp').open && watch());
/** On a phone the elephant stays above the buttons while its light is changed, until you scroll on. */
function watch() {
  if (innerWidth >= 900) return;
  document.body.classList.add('lighting');
  scrollBy({ top: $('moods').getBoundingClientRect().top - $('stage').offsetHeight - 14 });
}
addEventListener(
  'scroll',
  () => {
    const seam = $('stage').offsetHeight;
    if ($('lamp').getBoundingClientRect().bottom < seam || $('moods').getBoundingClientRect().top > innerHeight) document.body.classList.remove('lighting');
  },
  { passive: true },
);
relight();

$('picture').addEventListener('click', async () => {
  save(await stage.picture(), `${current.id}.png`);
});
$('print').addEventListener('click', async (e) => {
  const { format } = e.target.dataset;
  if (!format) return;
  const item = current;
  const height = +$('height').value;
  e.target.disabled = true;
  say('Preparing the print file');
  try {
    const { geometry } = await stage.loadPrint(item);
    const blob =
      format === 'stl'
        ? toSTL(geometry, height, item.name)
        : to3MF(geometry, height, { title: item.name, designer: item.credit.author, licence: `${item.credit.licence} ${item.credit.url ?? ''}` });
    save(blob, `${item.id}-${height}mm.${format}`);
    say();
  } catch (error) {
    console.error(error);
    say('The print file could not be made. Try again.');
  }
  e.target.disabled = false;
});
$('print').addEventListener('submit', (e) => e.preventDefault());

// Full screen: nothing but the elephant. Phones that cannot go full screen fill the window instead.
let hint;
function solo(on) {
  if (on === stage.solo) return;
  stage.solo = on;
  document.body.classList.toggle('solo', on);
  clearTimeout(hint);
  if (on) {
    document.documentElement
      .requestFullscreen?.()
      ?.then(() => stage.solo || document.exitFullscreen()) // left again before it was ready
      .catch(() => {});
    say(matchMedia('(pointer: coarse)').matches ? 'Double-tap to leave' : 'Press Esc or double-click to leave');
    hint = setTimeout(say, 2500);
    $('view').focus({ preventScroll: true });
  } else {
    say();
    if (document.fullscreenElement) document.exitFullscreen();
    $('full').focus({ preventScroll: true });
  }
  margins();
}
stage.solo = false;
$('full').addEventListener('click', () => solo(true));
$('view').addEventListener('dblclick', () => stage.solo && solo(false));
document.addEventListener('fullscreenchange', () => !document.fullscreenElement && solo(false));
addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && stage.solo) solo(false);
  // Never take a letter away from someone who is writing.
  const typing = e.isComposing || e.target.closest?.('input, textarea, select, [contenteditable], dialog');
  if (e.key?.toLowerCase() === 'f' && !e.repeat && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) solo(!stage.solo);
});

// Keep the elephant in the free space between the panels.
const wide = matchMedia('(min-width: 900px)');
function margins() {
  const box = $('stage').getBoundingClientRect();
  if (stage.solo) return stage.setMargins({ top: 0.05, bottom: 0.05 });
  if (check.on && wide.matches) {
    return stage.setMargins({ left: ($('compare').offsetWidth + 40) / box.width, right: 0.02, top: 0.05, bottom: ($('strip').offsetHeight + 12) / box.height });
  }
  if (!wide.matches) return stage.setMargins({ top: 0.06, bottom: 0.04 });
  stage.setMargins({
    left: ($('about').offsetWidth + 40) / box.width,
    right: ($('tools').offsetWidth + 24) / box.width,
    top: 0.06,
    bottom: ($('strip').offsetHeight + 12) / box.height,
  });
}
new ResizeObserver(margins).observe($('stage'));

const pick = () => open(elephants.find((e) => `#${e.id}` === location.hash) ?? elephants[0]);
addEventListener('hashchange', pick);
pick();
