// Breeding: who the parents are, the family tree, and the names of those to be thanked for a scan.
import GALLERY from './gallery.json';
import { STYLES } from './styles.js';
import { CROSS } from './crossings.js';
import { RECIPES } from './family.js';

const TURN = { R: 0, L: Math.PI, F: -Math.PI / 2, B: Math.PI / 2, S: -Math.PI / 4 }, any = (l) => l[Math.floor(Math.random() * l.length)];
export const SLUGS = Object.keys(GALLERY);
export const ofGallery = (slug) => ({ gallery: slug, turn: TURN[GALLERY[slug][1]] ?? 0 });
export const ofDoc = (doc) => ({ doc: structuredClone({ ...doc, base: null }) });
export const thumb = (slug) => `${import.meta.env.BASE_URL}models/${slug}/thumb.webp`;
export const nameOf = (p) => {
  if (p.gallery) return GALLERY[p.gallery]?.[0] ?? 'From the gallery';
  const { doc } = p; return doc.name || (doc.idea?.kind === 'cross' ? CROSS[doc.idea.animal]?.name : doc.idea?.kind === 'child' ? 'Their child' : `${STYLES[doc.style]?.name ?? ''} elephant`);
};
/** A first child: yours, and somebody out of the museum. */
export const wed = (doc) => ({ kind: 'child', a: ofDoc(doc), b: ofGallery(any(SLUGS)), ...inherit('skinA'), seed: 1 });
/** Two scans are too different to be cut in half: one takes the skin of the other. With a living elephant, front and back fit together. */
export const inherit = (recipe) => ({ recipe, t: RECIPES[recipe].t ?? 0.5 });
export const couple = (a, b) => ({ kind: 'child', a, b, ...inherit(a.gallery && b.gallery ? 'skinA' : 'front'), seed: 1 });
export const sibling = (idea) => { const recipe = any(Object.keys(RECIPES).filter((r) => r !== idea.recipe && !['even', 'patches'].includes(r))); return { ...idea, recipe, t: RECIPES[recipe].t ?? +(0.25 + 0.5 * Math.random()).toFixed(2), seed: 1 + Math.floor(Math.random() * 999) }; };
/** Everybody whose scan went into it, however far back. */
export function thanks(doc, list = new Set()) {
  const { idea } = doc ?? {};
  if (idea?.kind === 'child') for (const p of [idea.a, idea.b]) { if (p?.gallery) { const [name, , author, licence] = GALLERY[p.gallery] ?? []; if (author) list.add(`${name}, scan or sculpture by ${author} (${licence})`); } else if (p?.doc) thanks(p.doc, list); }
  return list;
}

/** ui: el, $, read, ask(doc, size) → draws a parent into a canvas. */
export function marriages({ el, $, read, portrait, here }) {
  const face = (p) => { if (p.gallery) return el('img', { src: thumb(p.gallery), alt: '', loading: 'lazy' }); const c = el('canvas', { width: 200, height: 200 }); portrait(p.doc, c); return c; };
  let done = null;
  /** Lets one choose a parent. */
  function ask(who, use) {
    done = use;
    $('parentTitle').textContent = `Choose the ${who}`;
    $('parentFind').value = '';
    const card = (pic, name, make) => { const b = el('button', { type: 'button', className: 'pick' }, pic), li = el('li', {}, b, el('strong', { textContent: name })); b.setAttribute('aria-label', name); b.addEventListener('click', () => { $('parents').close(); done(make()); }); li.dataset.name = name.toLowerCase(); return li; };
    const now = here(); // the one on the table comes first
    $('parentMine').replaceChildren(card(face(ofDoc(now)), now.name || 'The one on the table', () => ofDoc(here())), ...read('slony-made', []).map((m) => card(el('img', { src: m.picture, alt: '' }), m.name, () => ofDoc({ ...m.doc, name: m.name }))));
    $('parentMineTitle').hidden = !$('parentMine').children.length;
    if (!$('parentAll').children.length) $('parentAll').append(...SLUGS.map((s) => card(el('img', { src: thumb(s), alt: '', loading: 'lazy' }), GALLERY[s][0], () => ofGallery(s))));
    find();
    $('parents').showModal();
  }
  const find = () => { const t = $('parentFind').value.trim().toLowerCase(); for (const li of $('parents').querySelectorAll('li')) li.hidden = Boolean(t) && !li.dataset.name.includes(t); };
  $('parentFind').addEventListener('input', find);
  $('parentShut').addEventListener('click', () => $('parents').close());
  $('treeShut').addEventListener('click', () => $('tree').close());
  /** The family tree: the child at the top, its parents below, and theirs. */
  function tree(doc) {
    const branch = (p, who) => { const li = el('li', {}, el('div', { className: 'kin' }, face(p), el('strong', { textContent: nameOf(p) }), el('small', { textContent: who }))), i = p.doc?.idea; if (i?.kind === 'child') li.append(el('ul', {}, branch(i.a, 'Mother'), branch(i.b, 'Father'))); return li; };
    const top = branch({ doc }, 'Child');
    top.querySelector('strong').textContent = doc.name || 'This one';
    $('family').replaceChildren(top);
    $('tree').showModal();
  }
  return { ask, tree, face };
}
