// What the gallery can be sorted and filtered by, read from the museums' own descriptions.
import added from './added.json';

// The first elephants have no museum record.
const BY_HAND = {
  'howdah-elephant': { mat: 'Wood' },
  'ivory-elephant': { place: 'Japan', date: '1900-1912', mat: 'Ivory' },
  'thai-elephant': { place: 'Thailand', mat: 'Wood' },
  'gilt-elephant': { place: 'China', date: 'about 1000', mat: 'Bronze' },
  'metal-elephant': { place: 'India', mat: 'Metal' },
  'sandstone-elephant': { place: 'Vietnam', date: '900-950', mat: 'Sandstone' },
  'elephant-riders': { kind: 'Toys' },
  'teapot-elephant': { mat: 'Ceramic' },
  'garden-stool': { mat: 'Ceramic' },
  'nigeria-elephant': { place: 'Nigeria', date: 'about 1950' },
  'rotunda-elephant': { place: 'Africa', date: '1950-1960', kind: 'Real animals' },
};

const COUNTRIES = [
  ['Asia', { 'Myanmar': /myanmar|burma/, 'Thailand': /thailand/, 'Cambodia': /cambodia|khmer/, 'Vietnam': /vietnam/, 'Laos': /laos/, 'Indonesia': /indonesia|bali\b|\bjava\b/, 'China': /china/, 'Japan': /japan/, 'Pakistan': /pakistan|gandhara/, 'Nepal': /nepal/, 'Tibet': /tibet/, 'India': /india\b|bengal|deccan|orissa/, 'Sri Lanka': /sri lanka|ceylon/, 'Iran': /iran/ }],
  ['Africa', { 'Egypt': /egypt/, 'South Africa': /south africa/, 'Ghana': /ghana/, 'Cameroon': /cameroon/, 'Nigeria': /nigeria/, 'Congo': /[ck]ongo/, 'Tanzania': /tanzania|zanzibar/, 'Africa, country not known': /africa/ }],
  ['Europe', { 'England': /england/, 'Germany': /germany/, 'Netherlands': /netherlands/, 'Estonia': /estonia/, 'Russia': /russia|petersburg/, 'Italy': /italy/, 'France': /france|paris/ }],
  ['America', { 'United States': /united states|usa/, 'Canada': /canada/ }],
];
const MATERIALS = {
  Ceramic: /ceramic|\bclay|terracotta|stoneware|earthenware|porcelain|pottery|qingbai|stonepaste/,
  Metal: /bronze|brass|\biron\b(?!-)|copper|silver|alumin|\bmetal/,
  Stone: /\bstone\b|sandstone|soapstone|jade|nephrite|marble|opal|schist|agate|kosmochlor/,
  'Ivory and bone': /ivory|bone/,
  Wood: /wood/,
  'Paper and fabric': /\bpaper\b|fabric/,
};
const KINDS = [
  ['Ganesha', /ganesha/],
  ['Real animals', /skull|skeleton/],
  ['Money banks', /\bbank\b/],
  ['Netsuke', /netsuke/],
  ['Beads', /\bbead\b/],
  ['Toys', /\btoy|wheels|pull-along|dolls' house|pulling a cart/],
  ['Vessels and burners', /\bjar\b|\bpot\b|teapot|ewer|vessel|\blamp\b|burner|candlestick|candle holder|\bcup\b|\bbox\b|container|bowl|vase|joss|warmer|stool|clock/],
  ['With riders', /rider|riding|riders|seated on an elephant|two figures|two boys|\bboy\b|demons|shiva|\bgod\b|mount of indra|clowns/],
];

/** Roughly the year in which something was made, from texts such as "late 11th-12th century". */
export function yearOf(text = '') {
  const t = text.toLowerCase().replace(/[–—]/g, '-').replace(/,? (with|watch dial).*/, '');
  if (!t) return null;
  if (/ice age/.test(t)) return -20000;
  const before = /b\.?c/.test(t);
  const after = /c\.?e\.?$|a\.d|\bce\b/.test(t.replace(/b\.?c\.?e?\.?/g, ''));
  const centuries = [...t.matchAll(/(\d+)(?:st|nd|rd|th)/g)].map((m) => +m[1]);
  if (centuries.length) {
    if (before && after) return 1; // from the last century BC to the first one after
    const middle = centuries.reduce((a, b) => a + b) / centuries.length;
    const shift = /^late|second half/.test(t) ? 25 : /^early|first half/.test(t) ? -25 : 0;
    return Math.round(before ? -(middle * 100 - 50) : middle * 100 - 50 + (centuries.length > 1 ? 0 : shift));
  }
  // "1800s" is the whole century, "1930s" the decade.
  const years = [...t.matchAll(/(\d{3,4})(s?)/g)].map((m) => +m[1] + (m[2] ? (m[1].endsWith('00') ? 50 : 5) : 0));
  if (years.length) {
    const middle = Math.round(years.reduce((a, b) => a + b) / years.length);
    return before ? -middle : middle;
  }
  if (/song dynasty/.test(t)) return 1120;
  if (/roman/.test(t)) return 150;
  return null;
}

/** The first material that is mentioned is the main one. */
function materialOf(text = '') {
  const t = text.toLowerCase();
  let best = 'Other or not known';
  let at = Infinity;
  for (const [name, pattern] of Object.entries(MATERIALS)) {
    const i = t.search(pattern);
    if (i >= 0 && i < at) [best, at] = [name, i];
  }
  return best;
}

const UNKNOWN = 'Not known';
function countryOf(text = '') {
  const t = text.toLowerCase();
  for (const [area, list] of COUNTRIES) for (const [name, pattern] of Object.entries(list)) if (pattern.test(t)) return { area, country: name };
  return { area: '', country: UNKNOWN };
}

export function factsOf(e, record = {}) {
  const f = { ...record, ...BY_HAND[e.id] };
  return {
    added: Date.parse(added[e.id] ?? '2026-12-28T21:31:59Z'),
    year: yearOf(f.date),
    material: materialOf(f.mat),
    ...countryOf(f.place),
    kind: f.kind ?? KINDS.find(([, p]) => p.test(e.name.toLowerCase()))?.[0] ?? 'Figures',
    source: e.digital ? 'Digital sculptures' : e.credit.text.includes('made by AI') ? 'Made from photos' : '3D scans',
  };
}
