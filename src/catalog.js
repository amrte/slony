// Every elephant in the gallery. Sizes and triangle counts come from models.json (made by `npm run pack`).
// yaw and pitch (radians) set the opening view; paper is the backdrop colour: a light one on which the elephant stands out.
import models from './models.json';
import museum from './museum.json';
import photos from './photos.json';
import scans from './scans.json';
import { factsOf } from './facts.js';

const CC = {
  by: ['CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'],
  'by-sa': ['CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/'],
  cc0: ['CC0', 'https://creativecommons.org/publicdomain/zero/1.0/'],
};

/** Someone else's scan, straightened and repaired for printing here. */
const scan = (author, uid, licence = 'by', digital = false) => ({
  author,
  text: digital ? `Digital sculpture by ${author}, prepared for printing here.` : `3D scan by ${author}, straightened and repaired for printing.`,
  source: 'Original on Sketchfab',
  url: `https://sketchfab.com/3d-models/${uid}`,
  licence: CC[licence][0],
  licenceUrl: CC[licence][1],
});

/** Made here from public-domain museum photographs. */
const fromPhotos = (url) => ({
  author: 'Slony, after a photograph by The Cleveland Museum of Art',
  text: 'Shape made by AI from museum photographs. Sides that the photos do not show are mirrored or guessed.',
  source: 'Object at The Cleveland Museum of Art',
  url,
  licence: CC.cc0[0],
  licenceUrl: CC.cc0[1],
});

const list = [
  {
    id: 'howdah-elephant',
    name: 'Elephant with a howdah',
    origin: 'Carved wood, 25 cm tall',
    story: 'A driver sits under a domed canopy while a big cat rears up under the trunk.',
    paper: '#c3dae4',
    yaw: 0.75,
    credit: scan('Photogrammetry Guy', 'cd62c0f606fc450eb588c9a0e9374b75'),
  },
  {
    id: 'ivory-elephant',
    name: 'Meiji elephant',
    origin: 'Japan, early 1900s. Carved ivory, 5.7 cm tall',
    story: 'It strides with its trunk curled over its head. The original is small enough to hold in one hand.',
    paper: '#f3bfae',
    yaw: 0.1,
    credit: fromPhotos('https://clevelandart.org/art/1945.213'),
  },
  {
    id: 'thai-elephant',
    name: 'Walking elephant',
    origin: 'Thailand. Carved wood, 8 cm tall',
    story: 'The grain of the wood runs round the belly like lines on a map.',
    paper: '#b4dcd8',
    yaw: 2.5,
    credit: scan('Photophobia', '9b11c8e4aa2a488e8cc818374ad4d58e'),
  },
  {
    id: 'gilt-elephant',
    name: 'Caparisoned elephant',
    origin: 'China, Liao dynasty, about 1000. Gilt bronze, 18.5 cm tall',
    story: 'This six-tusked elephant once held the throne of the Bodhisattva Puxian. Dragons fly among clouds on its saddlecloth.',
    paper: '#c3dae4',
    yaw: 0.55,
    material: { metalness: 1, roughness: 0.34 },
    credit: fromPhotos('https://clevelandart.org/art/1980.24'),
  },
  {
    id: 'carved-elephant',
    name: 'Pocket elephant',
    origin: 'Carved figure from a small shop',
    story: 'The whole animal is cut from one rounded block, with legs, ears and tusks drawn in grooves.',
    paper: '#f3bfae',
    yaw: 0.8,
    credit: scan('Manuel Gerhart', 'bbcbc65dabee47d4a183f990e7b6f527'),
  },
  {
    id: 'metal-elephant',
    name: 'Long-legged elephant',
    origin: 'Northern India. Metalwork',
    story: 'Straight legs like table legs, a trunk that almost reaches the ground, and pattern on every surface.',
    paper: '#d2cdea',
    yaw: 0.75,
    material: { metalness: 0.55, roughness: 0.42 },
    credit: scan('matousekfoto', '34426897925b459d827a8eaad0a9dfd6'),
  },
  {
    id: 'mother-and-calves',
    name: 'Mother and calves',
    origin: 'Small painted figurine',
    story: 'Two calves press against their mother while she lifts her trunk.',
    paper: '#f2dfa2',
    yaw: -0.75,
    credit: scan('romullus', '2fda33a373d34940a45dbb637ed23d5b', 'by-sa'),
  },
  {
    id: 'sandstone-elephant',
    name: 'Tra Kieu elephant',
    origin: 'Vietnam, 900 to 950. Sandstone, 58 cm tall',
    story: 'It turns its head to the viewer and swings its trunk across its chest.',
    paper: '#f3cfae',
    yaw: 0.3,
    credit: fromPhotos('https://clevelandart.org/art/1982.10'),
  },
  {
    id: 'elephant-riders',
    name: 'Elephant on elephant',
    origin: 'Toy figure',
    story: 'A young elephant rides on its parent, and both of them raise their trunks.',
    paper: '#e9dcc3',
    yaw: 2.05,
    credit: scan('GoMeasure3D', '79520dd3ff5948b193e2fc8a94df3f1d'),
  },
  {
    id: 'teapot-elephant',
    name: 'Teapot elephant',
    origin: 'Glazed ceramic',
    story: 'The trunk is the spout, and the knob on the lid is a second, tiny teapot.',
    paper: '#f3bfae',
    yaw: 0.6,
    credit: scan('Center Additive Manufacturing', '5f6227f8e1b7404aa248e7932c73d51e'),
  },
  {
    id: 'garden-stool',
    name: 'Garden stool elephant',
    origin: 'Painted ceramic',
    story: 'A decorated elephant with a flat platform on its back.',
    paper: '#edcbd3',
    yaw: 0.4,
    credit: scan('248m', '307d88c88512417c8c973f0529f93bbe'),
  },
  {
    id: 'nigeria-elephant',
    name: 'Elephant with a raised trunk',
    origin: 'Nigeria, about 1950. Jacob and Jean Wine Collection',
    story: 'A smooth, pale elephant caught in mid-step.',
    paper: '#bfdac6',
    yaw: 2.1,
    credit: scan('Connections XR', '96de44a7b0d34b6fa29655298eb835c5'),
  },
  {
    id: 'sitting-elephant',
    name: 'Sitting elephant',
    origin: 'Garden statue',
    story: 'It sits back with its feet up and its trunk curled over its forehead.',
    paper: '#bdcdeb',
    yaw: 0.5,
    credit: scan('Martin.Lee.Younger', 'bc484343162a46698acb77f619b71bfc'),
  },
  {
    id: 'rotunda-elephant',
    name: 'Elephant in the rotunda',
    origin: 'National Museum of Natural History, Washington',
    story: 'The African elephant that stands in the entrance hall of the museum, scanned from 74 photos.',
    paper: '#dad5cb',
    yaw: 0.7,
    credit: scan('Abby Gancz', '26ee59c981964681bf9f4e5eae2a3a26'),
  },
];

const LICENCES = {
  CC0: CC.cc0,
  'Public domain': ['Public domain', 'https://creativecommons.org/publicdomain/mark/1.0/'],
  'CC BY 4.0': CC.by,
  'CC BY-SA 4.0': CC['by-sa'],
};
/** Light backdrops. Each keeps an elephant of its colour family visible; pale ones get blue or lilac. */
const PAPERS = ['#c3dae4', '#f3bfae', '#f2dfa2', '#bfdac6', '#edcbd3', '#d2cdea', '#b4dcd8', '#f3cfae', '#bdcdeb', '#e9dcc3', '#d3dde6', '#dad5cb'];

const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Entries from the museum queue, written by `npm run pack`. */
const fromMuseums = museum.map((m, i) => {
  const [licence, licenceUrl] = LICENCES[m.lic];
  return {
    id: m.id,
    name: m.name,
    origin: capital([[m.place, m.date].filter(Boolean).join(', '), m.mat].filter(Boolean).join('. ')),
    story: m.story ?? '',
    paper: m.paper ?? PAPERS[i % PAPERS.length],
    yaw: m.yaw ?? photos[m.id]?.[0]?.yaw ?? 0.2, // open at the angle of the photo
    pitch: m.pitch,
    material: m.material,
    place: `${m.museum}, ${m.city}`,
    record: m,
    credit: {
      author: m.scan ? (m.author ?? m.museum) : `Slony, after a photograph by ${m.museum}`,
      text: m.scan
        ? `${m.museum}, ${m.city}. 3D scan by ${m.author ?? 'the museum'}, straightened and repaired for printing.`
        : `${m.museum}, ${m.city}. Shape made by AI from the museum's photograph. Sides that the photo does not show are mirrored or guessed.`,
      source: m.scan ? 'Original scan' : 'See the object',
      url: m.url,
      licence,
      licenceUrl,
    },
  };
});

/** Scans that people have put on Sketchfab under a free licence. */
const fromScanners = scans.map((s) => ({ ...s, record: s.facts, credit: scan(s.author, s.uid, s.licence, s.digital) }));

export const elephants = [...list, ...fromMuseums, ...fromScanners].filter((e) => models[e.id]).map((e) => ({ ...e, info: models[e.id], facts: factsOf(e, e.record) }));
