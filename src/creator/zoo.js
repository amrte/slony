// All creatures on one page: the newest first, then family by family, with a field to search in.
import { FAMILIES } from './crossings.js';
const NEWEST = ['jukebox', 'hippocampus', 'starmole', 'honeyhive', 'betta', 'basilisk', 'mantaray', 'leshy', 'concavenator', 'garden', 'snowglobe', 'cerberus', 'nyctosaurus', 'kosmoceratops', 'longisquama', 'anomalocaris', 'paradise', 'secretarybird', 'narwhal', 'woollyrhino', 'observatory', 'yeti', 'toucan', 'typewriter', 'deinocheirus', 'mandarinfish', 'sewingmachine', 'lanterndragon', 'hallucigenia', 'samovar', 'peacockspider', 'ichthyosaur', 'armadillo'];
export const COUNT = Object.values(FAMILIES).reduce((n, l) => n + Object.keys(l).length, 0);
/** Fills the page and calls back with the creature that was chosen. */
export function zoo($, el, chosen) {
  const all = Object.assign({}, ...Object.values(FAMILIES)), groups = { Newest: Object.fromEntries(NEWEST.filter((k) => all[k]).map((k) => [k, all[k]])), ...FAMILIES }, box = $('zooAll'), field = $('zooFind'), family = $('zooFamily'); let made = false;
  const sift = () => { const words = field.value.trim().toLowerCase().split(/\s+/).filter(Boolean); let any = 0; for (const s of box.children) { let n = 0; const mine = family.value ? s.dataset.family === family.value : !(words.length && s.dataset.family === 'Newest'); for (const b of s.querySelectorAll('button')) { const ok = mine && words.every((w) => `${b.title} ${s.dataset.family}`.toLowerCase().includes(w)); b.hidden = !ok; n += ok; } s.hidden = !n; any += n; } $('zooNone').hidden = any > 0; };
  const make = () => { made = true; family.append(new Option('All families', ''), ...Object.keys(groups).map((f) => new Option(f, f)));
    box.append(...Object.entries(groups).map(([name, list]) => { const s = el('section', {}, el('h3', { textContent: name }), el('div', { className: 'tiles zoo' }, ...Object.entries(list).map(([id, c]) => { const b = el('button', { type: 'button', title: c.name }, el('img', { src: `${import.meta.env.BASE_URL}kinds/cross-${id}.webp`, alt: '', loading: 'lazy', width: 200, height: 175 }), el('span', { textContent: c.name })); b.dataset.zoo = id; b.addEventListener('click', () => { $('zoo').close(); chosen(id); }); return b; }))); s.dataset.family = name; return s; }));
    field.addEventListener('input', sift); family.addEventListener('change', () => { sift(); $('zoo').scrollTop = 0; }); $('zooShut').addEventListener('click', () => $('zoo').close()); };
  return () => { if (!made) make(); if (!$('zoo').open) $('zoo').showModal(); $('zooShut').focus({ preventScroll: true }); };
}
