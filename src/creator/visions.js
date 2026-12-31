// What one can dream of: new elephants by theme, relatives of the one just seen, and what to call them.
import { nine, fresh } from './surprise.js';
import { CROSS, FAMILIES } from './crossings.js';
import { byChance } from './legends.js';
import { CRAFTS } from './crafts.js';
import { POSES, strike } from './poses.js';
import { STYLES } from './styles.js';
import { SLUGS, ofDoc, ofGallery, nameOf, sibling, inherit } from './marriage.js';
import { surpriseOutfit } from './wardrobe.js';

export const THEMES = { all: 'Everything', animals: 'Animals', dinos: 'Dinosaurs', legends: 'Legends and wonders', newyear: 'Christmas and New Year', space: 'Space', things: 'Machines, toys and treats', crafts: 'Crafts and patterns', gallery: 'The gallery', mine: 'My elephants' };
const R = Math.random, any = (l) => l[Math.floor(R() * l.length)], ANIMALS = Object.keys(CROSS), KNOWN = Object.keys(CRAFTS).filter((c) => !['popup', 'starlamp', 'puppet'].includes(c)), CALM = Object.keys(POSES).filter((p) => !['rolling', 'handstand', 'ballet', 'leaping', 'sleeping'].includes(p));
const looks = (c) => Math.floor(R() * (CRAFTS[c].looks?.length ?? 4)), posed = (d) => strike({ ...fresh(), ...d }, any(CALM), R() < 0.4);
const animal = (id = any(ANIMALS)) => posed({ style: 'natural', idea: { kind: 'cross', animal: id, d: 0.5, ...(CROSS[id].own ? { own: { [id]: byChance(CROSS[id].own) } } : {}) } }), kin = (family) => animal(any(Object.keys(FAMILIES[family])));
const craft = (c = any(KNOWN), of = R() < 0.4 ? any(ANIMALS) : null) => posed({ idea: { kind: 'craft', craft: c, seed: looks(c), size: +(0.3 + 0.45 * R()).toFixed(2), ...(of ? { of: { kind: 'cross', animal: of, d: 0.5 } } : {}) } });
const free = () => { const d = nine(fresh(), { keep: {}, odds: 0.4, relatives: false, before: [] })[0]; return { ...d, ...(['herd', 'blind'].includes(d.style) ? { style: 'natural' } : {}), idea: null }; };
const plain = () => { const d = posed({ style: 'natural', idea: null }); if (R() < 0.6) d.wear = surpriseOutfit(); return d; };
/** Two scans: one in the skin of the other. A scan and a living one: front and back, or a skin. */
const mated = (d) => { const i = d.idea, recipe = any(i.a.gallery && i.b.gallery ? ['skinA', 'skinB'] : ['front', 'back', 'front', 'back', 'skinA', 'skinB']); return { ...d, idea: { ...i, ...inherit(recipe) } }; };
/** Somebody out of the museum, married to a living one or to another of the museum. */
const museum = () => mated({ ...fresh(), idea: { kind: 'child', a: ofGallery(any(SLUGS)), b: R() < 0.4 ? ofGallery(any(SLUGS)) : ofDoc(R() < 0.6 ? animal() : posed({ style: 'natural', idea: null })), seed: 1 } });
function relative(d) {
  const { idea } = d; if (idea?.kind === 'craft') { const of = idea.of?.animal ?? null; return R() < 0.5 ? craft(idea.craft, any(ANIMALS)) : craft(any(KNOWN.filter((c) => c !== idea.craft && (CRAFTS[c].group ?? '') === (CRAFTS[idea.craft].group ?? ''))) ?? idea.craft, of); }
  if (idea?.kind === 'cross') return R() < 0.55 ? craft(any(KNOWN), idea.animal) : { ...fresh(), idea: { kind: 'child', a: ofDoc(d), b: ofDoc(animal()), ...inherit(any(['front', 'back', 'skinA'])), seed: 1 } };
  if (idea?.kind === 'child') return { ...fresh(), idea: sibling(idea) };
  return nine(d, { keep: {}, odds: 0.3, relatives: true, before: [] })[4];
}
/** One new elephant that differs from those just seen. `mine` are the ones kept in this browser. */
export function imagine(theme, like, before, mine, papers) {
  const sign = (d) => JSON.stringify([d.idea?.kind, d.idea?.animal ?? d.idea?.craft ?? d.style, d.idea?.of?.animal]), known = new Set(before.map(sign)); let d;
  for (let i = 0; i < 12; i++) {
    const x = R(); d = like ? relative(like) : theme === 'mine' && mine.length ? structuredClone(any(mine)) : theme === 'animals' ? (R() < 0.75 ? animal() : craft(any(['fur', 'cat', 'knit', 'gold', 'coral', 'tree']), any(ANIMALS))) : theme === 'dinos' ? kin('The great de-extinction') : theme === 'legends' ? kin('Legends and wonders') : theme === 'newyear' ? kin('For the holidays') : theme === 'space' ? kin('Space and astrophysics') : theme === 'things' ? kin(any(['Machines, toys and keepsakes', 'Machines, toys and keepsakes', 'Machines, toys and keepsakes', 'Good enough to eat', 'For the holidays'])) : theme === 'crafts' ? craft() : theme === 'gallery' ? museum() : x < 0.34 ? animal() : x < 0.7 ? craft() : x < 0.82 ? museum() : x < 0.92 ? plain() : free();
    if (!known.has(sign(d)) || theme === 'mine') break;
  }
  return { ...d, base: false, light: undefined, paper: any(papers) };
}
export function title(d) {
  if (d.name) return d.name; const { idea } = d, of = idea?.of?.animal ? CROSS[idea.of.animal]?.name : '';
  if (idea?.kind === 'craft') return `${CRAFTS[idea.craft].name}${of ? `: ${of.toLowerCase()}` : ''}`; if (idea?.kind === 'cross') return CROSS[idea.animal]?.name ?? 'Elephant';
  if (idea?.kind === 'child') return `${nameOf(idea.a)} and ${nameOf(idea.b).replace(/^[A-Z](?![A-Z])/, (c) => c.toLowerCase())}`; return d.stuff?.all ? 'Elephant' : `${STYLES[d.style]?.name ?? ''} elephant`.trim();
}
