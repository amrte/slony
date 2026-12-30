// Finished elephants to begin with: one tap, and then change whatever you like.
const cross = (animal, d = 0.5) => ({ kind: 'cross', animal, d }), craft = (name, seed = 0, of = null, size = 0.5) => ({ idea: { kind: 'craft', craft: name, seed, size, ...(of ? { of: cross(of) } : {}) } });
export const SHOWS = {
  beads: { name: 'Beaded', doc: craft('beads'), pose: 'standing' },
  giraffe: { name: 'Knitted giraffe', doc: craft('knit', 0, 'giraffe'), pose: 'standing' },
  walker: { name: 'Walking machine', doc: { idea: { kind: 'move', way: 'beest', rows: 4 } }, pose: 'standing' },
  bonsai: { name: 'Blossom peacock', doc: craft('tree', 1, 'peacock'), pose: 'standing' },
  whale: { name: 'Mended whale', doc: craft('gold', 3, 'whale'), pose: 'standing' },
  bloom: { name: 'Bloom', doc: { style: 'natural', idea: { kind: 'stack', form: 'bloom', n: 6 } }, pose: 'standing' },
  anatomy: { name: 'Anatomy', doc: craft('anatomy'), pose: 'standing' },
  mushroom: { name: 'Mushroom lamp', doc: craft('lamp', 0, 'agaric'), pose: 'standing' },
  castle: { name: 'Wicker castle', doc: craft('wicker', 0, 'castle'), pose: 'standing' },
  zebra: { name: 'Zebra', doc: { idea: cross('zebra') }, pose: 'trumpeting' },
  bismuth: { name: 'Bismuth', doc: craft('bismuth', 1), pose: 'standing' },
  marble: { name: 'Marble and calf', doc: craft('lace', 2), pose: 'standing' },
  octopus: { name: 'Deep sea glass', doc: craft('radiolarian', 2, 'octopus'), pose: 'standing' },
  world: { name: 'The world', doc: { idea: { kind: 'stack', form: 'world', n: 4 } }, pose: 'standing' },
  peacock: { name: 'Enamel peacock', doc: craft('enamel', 0, 'peacock'), pose: 'standing' },
  coral: { name: 'Coral', doc: craft('coral'), pose: 'trumpeting' },
  snail: { name: 'Paper snail', doc: craft('quilled', 1, 'snail'), pose: 'standing' },
  sitting: { name: 'Berry wool', doc: craft('knit', 3), pose: 'sitting' },
};
