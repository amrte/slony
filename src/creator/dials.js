// What can be set for each craft: its colours one by one, and its own sliders. The page and the tests both read this table.
import { WOOL, WILLOWS, GLAZES, GLASS, SOFT } from './crafts.js';
import { REEF, SEASON, STONE, LAMP, OILS } from './grown.js';
import { OPAL, BEADS, STRIPS } from './pieces.js';
import { NIGHT, LEAF, PLANES, SEA } from './painters.js';
import { LINES, ICE } from './threads.js';
import { FLESH } from './anatomy.js';
import { TONES } from './beest.js';
import { PLATES } from './works.js';
import { hex, pick } from './tint.js';

const list = (...names) => Object.fromEntries(names.map((n, i) => [i, n])), of = (all) => (seed = 0) => all[seed % all.length];
/** colours: key in the palette → its name. dials: name, lowest, highest, usual value (or what it is for this look), what the ends mean. picks: a choice of words. */
export const DIALS = {
  knit: { palette: of(WOOL), colours: list('Main wool', 'Second wool', 'Third wool', 'Fourth wool'), picks: { motif: ['Pattern', { nordic: 'Norwegian', stripes: 'Stripes', plain: 'Plain' }, 'nordic'] }, dials: { fat: ['Yarn', 0, 1, 0.5, ['Thin', 'Fluffy']] } },
  wicker: { palette: of(WILLOWS), colours: { rod: 'Rods', dark: 'Dark rods', peel: 'Pale rods' }, dials: { deep: ['Weave', 0, 1, 0.5, ['Flat', 'Deep']], bands: ['Dark rings', 0, 1, 0.05, ['None', 'Many']] } },
  gold: { palette: of(GLAZES), colours: { thin: 'Glaze', deep: 'Glaze in the hollows', gold: 'Gold', line: 'Fine cracks', paint: 'Painted flowers' }, dials: { width: ['Seams', 0, 1, 0.5, ['Fine', 'Broad']], lost: ['Lost pieces', 0, 7, 2, ['None', 'Seven'], true], paint: ['Painted flowers', 0, 1, (s) => (s % 4 === 3 ? 1 : 0), ['None', 'Strong']] } },
  enamel: { palette: of(GLASS), colours: { ground: 'Ground', deep: 'Shade of the ground', band: 'Bands', leaf: 'Leaves', 'petals.0': 'Petals 1', 'petals.1': 'Petals 2', 'petals.2': 'Petals 3', 'petals.3': 'Petals 4', wire: 'Wire' }, dials: { wire: ['Wire', 0, 1, 0.47, ['Fine', 'Thick']], high: ['Relief', 0, 1, 0.5, ['Low', 'High']] } },
  bismuth: { dials: { hue: ['Turn the colours', 0, 0.9, 0, ['As grown', 'All around']], rich: ['Strength of colour', 0, 1, 0.63, ['Silver', 'Bright']], deep: ['Steps', 0, 1, 0.5, ['Shallow', 'Deep']] } },
  lace: { palette: (s) => ({ ...STONE[s % 4], petals: SOFT.petals, leaf: SOFT.leaf }), colours: { a: 'Stone', b: 'Darker stone', vein: 'Veins and calf', 'petals.0': 'Inlay 1', 'petals.1': 'Inlay 2', 'petals.2': 'Inlay 3', 'petals.3': 'Inlay 4' }, picks: { flowers: ['Flowers', { carved: 'Carved', inlaid: 'Inlaid in colour' }, (s) => (s % 4 === 2 ? 'inlaid' : 'carved')] }, dials: { calf: ['Calf inside', 0, 1, 0.9, ['None', 'Large']], deep: ['Carving', 0, 1, 0.5, ['Shallow', 'Deep'], false, (i, v) => v.flowers === 'carved'] } },
  lamp: { palette: of(LAMP), colours: { 'sky.0': 'Glass 1', 'sky.1': 'Glass 2', 'sky.2': 'Glass 3', 'sky.3': 'Glass 4', 'petals.0': 'Flowers 1', 'petals.1': 'Flowers 2', leaf: 'Leaves', 'skin.0': 'Head and trunk 1', 'skin.1': 'Head and trunk 2' }, dials: { glow: ['Light', 0, 1, 0.5, ['Dim', 'Bright']], lead: ['Lead lines', 0, 1, 0.48, ['Fine', 'Heavy']] } },
  tree: { palette: of(SEASON), colours: { 'leaves.0': 'Leaves 1', 'leaves.1': 'Leaves 2', 'leaves.2': 'Leaves 3', bark: 'Bark' }, dials: { leaves: ['How many leaves', 0, 1, (s) => SEASON[s % 4].many, ['Bare', 'Dense']], leaf: ['Size of the leaves', 0, 1, 0.5, ['Small', 'Large'], false, (i, v) => v.leaves > 0.03] } },
  coral: { palette: of(REEF), colours: { top: 'Ridges', rim: 'Edges', deep: 'Valleys' }, dials: { high: ['Ridges', 0, 1, 0.5, ['Low', 'High']], teeth: ['Fine walls', 0, 1, 0.5, ['Smooth', 'Rough'], false, (i) => i.seed % 4 !== 3] } },
  ferro: { palette: of(OILS), colours: { oil: 'Liquid', eye: 'Eyes', tusk: 'Tusks' }, dials: { spikes: ['Length of the spikes', 0, 1, 0.5, ['Short', 'Long']], reach: ['Strength of the magnets', 0, 1, 0.5, ['Weak', 'Strong']] } },
  beads: { palette: of(BEADS), colours: list('Light', 'Red', 'Yellow', 'Blue', 'Dark blue', 'Orange', 'Green', 'Black'), dials: { sun: ['Size of the suns', 0, 1, 0.5, ['Small', 'Huge']], points: ['Rays', 4, 16, 10, ['4', '16'], true] } },
  quilled: { palette: of(STRIPS), colours: list('Paper 1', 'Paper 2', 'Paper 3', 'Paper 4', 'Paper 5', 'Ground'), dials: { high: ['Width of the strips', 0, 1, 0.5, ['Flat', 'High']], tight: ['Rolled', 0, 1, 0.5, ['Loosely', 'Tightly']] } },
  vincent: { palette: of(NIGHT), colours: { 'deep.0': 'Night 1', 'deep.1': 'Night 2', 'deep.2': 'Night 3', 'light.0': 'Light strokes', 'star.0': 'Stars 1', 'star.1': 'Stars 2', 'star.2': 'Stars 3', 'earth.0': 'Earth 1', 'earth.1': 'Earth 2' }, dials: { stars: ['Stars', 0, 1, 0.5, ['None', 'Many']], fat: ['Paint', 0, 1, 0.5, ['Thin', 'Very thick']] } },
  gustav: { palette: of(LEAF), colours: { 6: 'Gold', 0: 'Black', 1: 'White', 2: 'Colour 1', 3: 'Colour 2', 4: 'Colour 3', 5: 'Colour 4' }, dials: { pictures: ['Mostly', 0, 1, 0.5, ['Spirals', 'Eyes and fields']], high: ['Relief', 0, 1, 0.5, ['Low', 'High']] } },
  piet: { palette: of(PLANES), colours: { 0: 'Main planes', 1: 'Colour 1', 2: 'Colour 2', 3: 'Colour 3', 4: 'Colour 4', 5: 'Colour 5', 6: 'Lines' }, dials: { colour: ['Coloured planes', 0, 1, 0.5, ['None', 'All']], line: ['Lines', 0, 1, 0.5, ['Fine', 'Heavy']] } },
  hokusai: { palette: of(SEA), colours: { deep: 'Deep water', mid: 'Water', pale: 'Pale water', foam: 'Foam', sky: 'Sky', fuji: 'Mountain', ink: 'Outlines' }, dials: { foam: ['Foam', 0, 1, 0.5, ['Little', 'Much']], high: ['Relief', 0, 1, 0.5, ['Low', 'High']] } },
  line: { palette: of(LINES), colours: list('Colour 1', 'Colour 2', 'Colour 3', 'Colour 4', 'Colour 5', 'Colour 6'), dials: { high: ['Height', 0, 1, 0.5, ['Low', 'High']], ruffle: ['Ruffles', 0, 1, 0.5, ['Straight', 'Curly']], fat: ['Thickness', 0, 1, 0.5, ['Thin', 'Thick']] } },
  frost: { palette: of(ICE), colours: { deep: 'Deep ice', pale: 'Pale ice', frost: 'Frost' }, dials: { snow: ['Snow', 0, 1, 0.5, ['None', 'Deep']], icicles: ['Icicles', 0, 1, 0.5, ['None', 'Long']] } },
  radiolarian: { palette: of(OPAL), colours: { a: 'Glass 1', b: 'Glass 2, inside', c: 'Glass 3' }, picks: { inner: ['Inner shell', { yes: 'With', no: 'Without' }, 'yes'] }, dials: { spines: ['Spines', 0, 1, 0.5, ['None', 'Long']], bars: ['Bars', 0, 1, 0.5, ['Fine', 'Strong']], glow: ['Glow', 0, 1, (s) => OPAL[s % 4].glow ?? 0, ['None', 'Bright']] } },
  beest: { palette: () => TONES, colours: { tube: 'Tubes', sail: 'Ears', rib: 'Ribs of the ears', bottle: 'Bottles', tape: 'Joints and feet', steel: 'Crankshaft', tusk: 'Tusks' }, dials: { ears: ['Ears', 0, 1, 0.5, ['Small', 'Huge']], trunk: ['Length of the trunk', 0, 1, 0.5, ['Short', 'Long']], lift: ['Trunk', 0, 1, 0.23, ['Down', 'Up']], body: ['Length of the body', 0, 1, 0.5, ['Short', 'Long']], high: ['Height of the body', 0, 1, 0.5, ['Low', 'High']], fat: ['Tubes', 0, 1, 0.5, ['Thin', 'Thick']], speed: ['Speed on screen', 0, 1, 0.5, ['Slow', 'Fast']] } },
  bloom: { palette: () => PLATES[0], colours: { plate: 'Plate', rim: 'Rim', young: 'Young elephants' }, dials: { grow: ['Growing up', 0, 1, 0.5, ['A little', 'From tiny to large']], dome: ['Hill', 0, 1, 0.5, ['Flat', 'Steep']], swing: ['Swing of the trunk', 0, 1, 0.5, ['None', 'High']], tint: ['Colour of youth', 0, 1, 0.5, ['Off', 'Strong']] } },
  anatomy: { palette: of(FLESH), colours: { meat: 'Muscles', tendon: 'Tendons', skin: 'Tissue between', bone: 'Bones', fat: 'Cut edge of the skin' }, dials: { relief: ['Muscles', 0, 1, 0.5, ['Lean', 'Strong']], tendons: ['Tendons', 0, 1, 0.5, ['Short', 'Long']] } },
};
export const usual = (v, seed = 0) => (typeof v === 'function' ? v(seed) : v);
/** All settings of a craft as they are now. */
export const nameOf = (idea) => (idea.kind === 'craft' ? idea.craft : idea.way === 'beest' ? 'beest' : idea.form === 'bloom' ? 'bloom' : null);
export const settings = (idea) => { const d = DIALS[nameOf(idea)], own = idea.set?.[nameOf(idea)] ?? {}; return Object.fromEntries([...Object.entries(d.dials ?? {}).map(([k, v]) => [k, own[k] ?? usual(v[3], idea.seed)]), ...Object.entries(d.picks ?? {}).map(([k, v]) => [k, own[k] ?? usual(v[2], idea.seed)])]); };
export const colourOf = (idea, key) => idea.inks?.[nameOf(idea)]?.[key] ?? hex(pick(DIALS[nameOf(idea)].palette(idea.seed), key));
