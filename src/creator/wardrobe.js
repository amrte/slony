// The page on which an elephant gets dressed: where, what, and every colour and measure of it.
import { PLACES, CLOTH, controls } from './wear.js';

const some = (list) => list[Math.floor(Math.random() * list.length)];
/** Sets of colours that go together. */
const SETS = [['#1f3b57', '#f3ead6', '#c8452f'], ['#2f7f86', '#fff1d8', '#e0592a'], ['#6d2e46', '#f2c57c', '#a26769'], ['#1d3b2f', '#e9d8a6', '#bb3e03'], ['#f2a7bb', '#fff5ee', '#7a4e7e'], ['#f4c33b', '#22333b', '#f7f4ea'], ['#2b2b33', '#e63946', '#f1faee'], ['#8ecae6', '#ffffff', '#fb8500'], ['#7b5ea7', '#c9b6e4', '#f9c74f'], ['#40513b', '#edf1d6', '#d6a35c']];
/** What belongs together: one of each list, or nothing. */
const LOOKS = [
  { head: ['top', 'bowler'], glasses: ['monocle', 'round'], neck: ['bow', 'tie'], body: ['vest'] }, { head: ['beanie'], neck: ['scarf'], body: ['sweater'], feet: ['snow', 'wellies'] }, { head: ['cowboy'], neck: ['scarf'], body: ['vest', 'trousers'], feet: ['snow'] }, { head: ['witch'], legs: ['socks', 'stockings'], neck: ['bell'] },
  { head: ['pirate'], glasses: ['patch'], ears: ['hoops'], body: ['sailor'] }, { head: ['sailor'], body: ['sailor'], legs: ['socks'] }, { head: ['crown'], neck: ['ruff', 'pearls'], tusks: ['rings', 'caps'], body: ['blanket'] }, { body: ['blanket'], ears: ['jhumka', 'tassels'], neck: ['garland'], legs: ['bells'], tusks: ['caps'], tail: ['bells'] },
  { body: ['tutu'], feet: ['ballet'], head: ['wreath'], tail: ['bow'] }, { head: ['cap'], glasses: ['sun', 'nerd'], body: ['shirt', 'overalls'], feet: ['sneakers'] }, { head: ['headphones'], glasses: ['heart', 'star', 'sun'], legs: ['warmers'], feet: ['sneakers'] }, { head: ['chef'], neck: ['scarf'], body: ['vest'] }, { head: ['graduate'], glasses: ['round', 'nerd'], neck: ['tie', 'medal'] },
  { head: ['sun', 'boater'], glasses: ['cat', 'heart'], body: ['shirt'], ears: ['flower'] }, { horns: ['reindeer'], neck: ['bell', 'scarf'], legs: ['socks'], body: ['sweater'] }, { horns: ['unicorn'], neck: ['garland'], tail: ['bow'], legs: ['warmers'] }, { head: ['viking'], tusks: ['rings'], body: ['blanket'] }, { horns: ['devil'], body: ['coat'], feet: ['wellies'] }, { body: ['coat'], feet: ['wellies'], head: ['sun', 'sailor'] }, { glasses: ['goggles'], head: ['beanie'], body: ['sweater'], feet: ['snow'], trunk: ['warmer'] }, { feet: ['slippers'], body: ['sweater'], glasses: ['round'] }, { head: ['turban'], ears: ['pearls', 'jhumka'], neck: ['pearls'], legs: ['bells'], trunk: ['rings'] }, { head: ['beret'], body: ['sailor'], neck: ['scarf'] },
];
/** An outfit nobody planned, but one that goes together. */
export function surpriseOutfit() {
  const look = some(LOOKS), inks = some(SETS), wear = {}; for (const [place, kinds] of Object.entries(look)) { const kind = some(kinds), o = { kind }; if (controls(place, kind).pattern && Math.random() < 0.75) { const turn = Math.floor(Math.random() * 3); o.colours = inks.map((_, i) => inks[(i + (Math.random() < 0.7 ? 0 : turn)) % 3]); if (Math.random() < 0.35) o.pattern = some(Object.keys(CLOTH)); } wear[place] = o; } return wear;
}

export function wardrobe({ el, doc, commit, edit, slider, choice, inks, base, root }) {
  let place = 'head'; const pic = (p, k) => `${base}kinds/wear-${p}-${k}.webp`;
  const chips = el('fieldset', { id: 'wearPlaces' }, el('legend', { textContent: 'Where' })), shelf = el('div', { id: 'wearKinds', className: 'tiles' }), tools = el('div', { id: 'wearTools' }), tell = el('p', { className: 'tip', id: 'wearTip', hidden: true }), dress = el('button', { type: 'button', id: 'dressUp', textContent: 'Dress it up' }), strip = el('button', { type: 'button', id: 'undress', textContent: 'Take it all off' }); shelf.setAttribute('role', 'radiogroup');
  root.append(tell, el('div', { className: 'row even' }, dress, strip), chips, shelf, tools);
  dress.addEventListener('click', () => { const wear = surpriseOutfit(); place = Object.keys(wear)[0]; shown = ''; commit(edit((d) => { d.wear = wear; clear(d); })); }); strip.addEventListener('click', () => commit(edit((d) => { delete d.wear; })));
  /** What was there before, from the list of parts, makes room. */
  const clear = (d) => { const w = d.wear ?? {}; if (w.head || w.horns) d.more.hat.kind = 'none'; if (w.glasses && d.more.eyes.kind === 'glasses') d.more.eyes.kind = 'plain'; if (w.feet && d.more.feet.kind === 'boots') d.more.feet.kind = 'plain'; if (w.body && ['saddle', 'tower'].includes(d.more.back.kind)) d.more.back.kind = 'none'; };
  for (const [id, p] of Object.entries(PLACES)) { const i = el('input', { type: 'radio', name: 'wearPlace', value: id }), at = () => { place = id; refresh(); tell2(); }; i.addEventListener('change', at); chips.append(el('label', {}, i, el('span', { textContent: p.name }))); }
  let shown = '';
  const tile = (id, name) => { const b = el('button', { type: 'button', title: name }, ...(id ? [el('img', { src: pic(place, id), alt: '', loading: 'lazy', width: 200, height: 175 })] : [el('i')]), el('span', { textContent: name })); b.setAttribute('role', 'radio'); b.dataset.wear = id; b.addEventListener('click', () => { commit(edit((d) => { d.wear ??= {}; if (id) { const was = d.wear[place]; if (was?.kind !== id) d.wear[place] = { kind: id }; } else delete d.wear[place]; if (!Object.keys(d.wear).length) delete d.wear; clear(d); d.base ??= 'auto'; })); }); return b; };
  const why = () => { const i = doc().idea; if (['blocks', 'facet'].includes(doc().style) && !['craft', 'cross', 'child'].includes(i?.kind)) return 'Blocks and low poly cannot wear clothes: they would fall into cubes and splinters too. Choose another style under Skin.'; if (i?.kind === 'craft' && i.craft === 'puppet') return 'The jointed puppet cannot wear clothes, because its joints would get stuck.'; if (i && !['craft', 'cross'].includes(i.kind)) return 'This kind of elephant cannot wear clothes. An ordinary elephant, a crossing or a craft can.'; return ''; };
  function refresh() {
    const now = doc().wear?.[place], no = why(); tell.hidden = !no; tell.textContent = no; chips.disabled = dress.disabled = Boolean(no); shelf.hidden = tools.hidden = Boolean(no); strip.disabled = !Object.keys(doc().wear ?? {}).length;
    for (const i of chips.querySelectorAll('input')) { i.checked = i.value === place; i.parentElement.classList.toggle('worn', Boolean(doc().wear?.[i.value]?.kind)); }
    if (shown !== place) { shown = place; shelf.setAttribute('aria-label', PLACES[place].name); shelf.replaceChildren(tile('', 'Nothing'), ...Object.entries(PLACES[place].kinds).map(([id, k]) => tile(id, k.name))); shelf.scrollTop = 0; const on = now?.kind && shelf.querySelector(`[data-wear="${now.kind}"]`); if (on) shelf.scrollTop = Math.max(0, on.offsetTop - shelf.offsetTop - 60); }
    for (const b of shelf.children) b.setAttribute('aria-checked', String(b.dataset.wear === (now?.kind ?? '')));
    const D = now && PLACES[place].kinds[now.kind], key = JSON.stringify([place, now?.kind, now?.pattern]); if (!D) { tools.replaceChildren(); tools.dataset.key = ''; return; }
    if (tools.contains(document.activeElement) && document.activeElement.type !== 'button' && tools.dataset.key === key) return; tools.dataset.key = key;
    const C = controls(place, now.kind), at = (d) => d.wear[place];
    tools.replaceChildren(el('h3', { textContent: D.name }), inks(C.colours.map((name, i) => C.pattern && i === 1 && ['plain', 'knit'].includes(now.pattern ?? D.pattern ?? 'plain') ? null : [name, now.colours?.[i] ?? D.colours[i], (d, v) => { at(d).colours = [0, 1, 2].map((j) => (j === i ? v : at(d).colours?.[j] ?? D.colours[j])); }]).filter(Boolean)),
      ...(C.pattern ? [choice('Pattern', Object.fromEntries(Object.entries(CLOTH).map(([id, c]) => [id, c.name])), now.pattern ?? D.pattern ?? 'plain', (d, v) => { at(d).pattern = v; })] : []), ...(C.pattern && (now.pattern ?? D.pattern ?? 'plain') !== 'plain' ? [slider('Size of the pattern', now.grain ?? 0.5, 0, 1, (d, v) => { at(d).grain = v; }, ['Fine', 'Bold'])] : []),
      ...C.dials.map(([k, label, min, max, rest, ends, whole]) => slider(label, now[k] ?? rest, min, max, (d, v) => { at(d)[k] = whole ? Math.round(v) : v; d.base ??= 'auto'; }, ends)), ...(C.sides ? [choice('Which side', { right: 'Right', left: 'Left' }, now.side ?? 'right', (d, v) => { at(d).side = v; })] : []),
      (() => { const b = el('button', { type: 'button', textContent: 'Back to how it was' }); b.addEventListener('click', () => commit(edit((d) => { d.wear[place] = { kind: now.kind }; }))); return b; })());
  }
  /** After the fine surface is there: is everything that was chosen really on it? */
  const missing = el('p', { className: 'tip', id: 'wearMiss', hidden: true }); shelf.after(missing); let lost = [];
  const check = (parts) => { const seen = new Set(); if (parts) for (const v of parts) if (v >= 220) seen.add(v - 220); const all = Object.keys(PLACES); lost = why() ? [] : Object.keys(doc().wear ?? {}).filter((p) => !seen.has(all.indexOf(p))); tell2(); };
  const tell2 = () => { missing.hidden = !lost.includes(place) || !doc().wear?.[place]; missing.textContent = `This elephant has no place for it: ${PLACES[place].name.toLowerCase()} ${['head', 'neck', 'body', 'trunk', 'tail'].includes(place) ? 'is' : 'are'} missing or hidden.`; };
  return { refresh: () => { refresh(); tell2(); }, check, show: (p) => { place = p; refresh(); tell2(); } };
}
