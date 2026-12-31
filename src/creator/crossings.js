// Everything an elephant can be crossed with, by family. Each entry gives a place for the head
// (forward, up, size) and a body with real skin, built on the skeleton that already has its pose.
import { BEASTS } from './beasts.js';
import { BIRDS } from './birds.js';
import { SEA } from './sea.js';
import { PLANTS, FUNGI } from './plants.js';
import { PLACES } from './places.js';
import { LEGENDS } from './legends.js';
import { FABLES } from './fables.js';
import { RARITIES } from './rarities.js';
import { ANCIENTS } from './ancients.js';
import { MARVELS, MANTISES } from './marvels.js';
import { DINOS } from './dinos.js';
import { DINOS2 } from './dinos2.js';
import { DINOS3 } from './dinos3.js';
import { CONTRAPTIONS } from './contraptions.js';
import { WONDERS } from './wonders.js';
import { DINOS4 } from './dinos4.js';
import { DINOS5 } from './dinos5.js';
import { DINOS6 } from './dinos6.js';
import { DINOS7 } from './dinos7.js';
import { DINOS8 } from './dinos8.js';
import { DINOS9 } from './dinos9.js';
import { DINOS10 } from './dinos10.js';
import { FESTIVE } from './festive.js';
import { VOYAGES } from './voyages.js';
import { FAIRGROUND } from './fairground.js';
import { MYTHS } from './myths.js';
import { SURPRISES } from './surprises.js';
import { KEEPERS } from './keepers.js';
import { DANCERS } from './dancers.js';
import { PARADE } from './parade.js';
import { NORTHERN } from './northern.js';
import { CURIOS } from './curios.js';
import { MAKERS } from './makers.js';
import { WINTER } from './winter.js';
import { GUARDS } from './guards.js';
import { ODDITIES } from './oddities.js';
import { ODDITIES2 } from './oddities2.js';
import { HOUSEHOLD } from './household.js';
import { TREATS } from './treats.js';
import { KEEPSAKES } from './keepsakes.js';

export const FAMILIES = { 'Legends and wonders': { ...LEGENDS, ...FABLES, ...MYTHS, sphinx: KEEPERS.sphinx, lanterndragon: PARADE.lanterndragon, yeti: CURIOS.yeti, cerberus: GUARDS.cerberus, ...WONDERS, treehouse: KEEPSAKES.treehouse }, 'The great de-extinction': { tyrannosaurus: DINOS.tyrannosaurus, triceratops: ANCIENTS.triceratops, brachiosaurus: DINOS.brachiosaurus, stegosaurus: ANCIENTS.stegosaurus, pteranodon: DINOS.pteranodon, spinosaurus: DINOS.spinosaurus, microraptor: DINOS.microraptor, ankylosaurus: DINOS.ankylosaurus, ...DINOS2, ...DINOS3, ...DINOS4, ...DINOS5, ...DINOS6, ...DINOS7, ...DINOS8, ...DINOS9, ...DINOS10, terrorbird: KEEPERS.terrorbird, ichthyosaur: DANCERS.ichthyosaur, hallucigenia: PARADE.hallucigenia, woollyrhino: NORTHERN.woollyrhino, deinocheirus: MAKERS.deinocheirus, kosmoceratops: WINTER.kosmoceratops, nyctosaurus: WINTER.nyctosaurus, longisquama: GUARDS.longisquama }, 'Real, but hard to believe': { ...RARITIES, ...MANTISES, pangolin: ANCIENTS.pangolin, ...ODDITIES, ...ODDITIES2, moth: SURPRISES.moth, frog: SURPRISES.frog, armadillo: DANCERS.armadillo, peacockspider: DANCERS.peacockspider, narwhal: NORTHERN.narwhal, toucan: CURIOS.toucan, mandarinfish: MAKERS.mandarinfish, secretarybird: GUARDS.secretarybird }, 'Machines, toys and keepsakes': { ...MARVELS, ...CONTRAPTIONS, ...VOYAGES, ...FAIRGROUND, jackbox: SURPRISES.jackbox, rockinghorse: KEEPERS.rockinghorse, samovar: PARADE.samovar, observatory: NORTHERN.observatory, typewriter: CURIOS.typewriter, sewingmachine: MAKERS.sewingmachine, snowglobe: WINTER.snowglobe, robot: KEEPSAKES.robot, pysanka: KEEPSAKES.pysanka, ...HOUSEHOLD }, 'Good enough to eat': TREATS, 'For the holidays': FESTIVE, 'Land animals': BEASTS, 'Birds and insects': BIRDS, 'The sea': SEA, Plants: PLANTS, Mushrooms: FUNGI, 'Built by people': PLACES };
export const CROSS = Object.assign({}, ...Object.values(FAMILIES));
/** The skin that runs on over the head, where it has another name than the animal. */
const COATS = { kangaroo: 'kangarooface', crocodile: 'croc', tortoise: 'leather', spider: 'spiderfur', butterfly: 'beefur', bee: 'beefur', penguin: 'penguinhead', jellyfish: 'jelly', mermaid: 'merskin2', boa: null, sunflower: 'sunskin', oak: 'bark', pumpkin: 'pumpkinskin', pineapple: 'pineapple2', corn: 'sweetcorn', rose: 'rosepetal', strawberry: 'strawberry2', agaric: 'stem2', castle: 'ashlar', eiffel: 'ironskin', lighthouse: 'lightwall', windmill: 'redbrick', pagoda: 'lacquerskin', locomotive: 'locoskin', rocket: 'hull' };
for (const [id, kin] of Object.entries(CROSS)) kin.coat ??= id in COATS ? COATS[id] : id;
for (const id of ['phoenix', 'volcano', 'kraken', 'angler', 'chameleon', 'balloon', 'carousel', 'mantis', 'plesiosaur', 'quetzalcoatlus', 'submarine', 'cuckoo', 'gramophone', 'thundercloud', 'planet', 'hut', 'icemammoth', 'ramen', 'cake', 'sundae', 'pysanka', 'robot', 'treehouse', 'meganeura', 'seaslug', 'flytrap', 'teapot', 'piano', 'opabinia', 'xmastree', 'snowman', 'gingerbread', 'arthropleura', 'pirateship', 'airship', 'chest', 'seadragon', 'lionfish', 'ferriswheel', 'tram', 'orrery', 'griffin', 'golem', 'djinn', 'megatherium', 'moth', 'frog', 'jackbox', 'sphinx', 'rockinghorse', 'ichthyosaur', 'peacockspider', 'lanterndragon', 'hallucigenia', 'samovar', 'woollyrhino', 'observatory', 'yeti', 'typewriter', 'deinocheirus', 'sewingmachine', 'kosmoceratops', 'nyctosaurus', 'snowglobe', 'cerberus', 'longisquama', 'hedgehog', 'snail', 'spider', 'flamingo', 'butterfly', 'bee', 'octopus', 'seahorse', 'crab', 'jellyfish', 'sunflower', 'cactus', 'oak', 'pineapple', 'corn', 'rose', 'agaric', 'morel', 'chanterelle', 'castle', 'eiffel', 'lighthouse', 'windmill', 'pagoda', 'locomotive', 'rocket']) CROSS[id].tail = false;
