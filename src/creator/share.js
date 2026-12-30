// An elephant as a link. Everything it is made of is in the link itself: nothing is uploaded and nothing is stored on a server.
// The part after # is not even sent to the server of this page.

/** What a new elephant looked like when links were invented. Links only hold what differs from it, so this must never change:
    if one day more is needed, add a second one under a new number. */
const FIRST = { 1: JSON.parse('{"v":1,"name":"","style":"clay","pose":{"body":{"x":0,"y":1,"l":0.78,"h":0.54,"w":0.5},"head":{"x":0.08,"y":0.3,"s":1},"trunk":{"p":[[0.22,-0.02,0],[0.5,-0.22,0],[0.6,-0.6,0],[0.64,-0.96,0],[0.82,-1.13,0],[0.98,-1,0]],"r":[0.2,0.17,0.135,0.11,0.09,0.075]},"ears":{"s":1,"spread":0.95,"lift":0},"tusks":{"tip":[0.68,-0.34,0.24],"r":0.055,"on":true},"tail":{"tip":[-0.2,-0.5,0],"r":0.05},"legs":{"r":0.17,"feet":[[0,0],[0,0],[0,0],[0,0]]}},"odd":{"trunks":1,"heads":1,"legs":2,"ears":1,"tusks":1,"eyes":2,"twist":0,"lean":0,"wave":0,"taper":0,"melt":0},"more":{"eyes":{"kind":"plain","s":1,"x":0,"y":0},"mouth":{"kind":"plain","s":1,"open":0.5},"feet":{"kind":"plain","s":1,"n":4},"hair":{"kind":"none","s":1},"wings":{"kind":"none","s":1,"up":0.5,"back":0.4},"back":{"kind":"none","s":1,"n":6},"hat":{"kind":"none","s":1},"held":{"kind":"none","s":1}},"mix":{},"stuff":{"all":null,"parts":{}},"both":true,"shapes":[],"base":null,"look":{"likeness":1,"exaggerate":0,"chance":0,"seed":1,"detail":0.5},"paper":"#1f4e6e","colour":"#d9c6a5","finish":"matt"}') };
const MARK = '#e', LONGEST = 6e5, flat = (v) => v !== null && typeof v === 'object' && !Array.isArray(v), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Numbers without the digits that nobody can see. */
const tidy = (v) => (typeof v === 'number' ? +v.toFixed(4) : Array.isArray(v) ? v.map(tidy) : flat(v) ? Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined).map(([k, x]) => [k, tidy(x)])) : v);
/** What is different, and under "-" what is gone. */
export function less(now, was) {
  const out = {}; for (const [k, v] of Object.entries(now)) { if (!(k in was)) out[k] = v; else if (flat(v) && flat(was[k])) { const d = less(v, was[k]); if (Object.keys(d).length) out[k] = d; } else if (!same(v, was[k])) out[k] = v; }
  const gone = Object.keys(was).filter((k) => !(k in now)); if (gone.length) out['-'] = gone; return out;
}
export function more(diff, was) {
  const out = { ...was }; for (const [k, v] of Object.entries(diff)) if (k !== '-') out[k] = flat(v) && flat(was[k]) ? more(v, was[k]) : v;
  for (const k of diff['-'] ?? []) delete out[k]; return out;
}
/** A link can come from anybody. Only plain data of a sensible size gets through. */
export function safe(v, deep = 0) {
  if (deep > 14) throw new Error('too deep'); if (v === null || typeof v === 'boolean') return v; if (typeof v === 'number') { if (!Number.isFinite(v) || Math.abs(v) > 1e13) throw new Error('number'); return v; }
  if (typeof v === 'string') { if (v.length > 2e5) throw new Error('text'); return v; } if (Array.isArray(v)) { if (v.length > 2e4) throw new Error('list'); return v.map((x) => safe(x, deep + 1)); }
  if (!flat(v)) throw new Error('kind'); return Object.fromEntries(Object.entries(v).filter(([k]) => !['__proto__', 'constructor', 'prototype'].includes(k)).map(([k, x]) => [k, safe(x, deep + 1)]));
}
const between = (v, a, b, plain) => (Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : plain);
/** Counts far beyond what the page offers would only make it stand still. */
function bounded(d) {
  const most = { trunks: 7, heads: 3, legs: 7, ears: 5, tusks: 5, eyes: 12 }; for (const [k, n] of Object.entries(most)) if (d.odd && k in d.odd) d.odd[k] = Math.round(between(d.odd[k], 0, n, 1));
  d.name = String(d.name ?? '').slice(0, 60); d.shapes = Array.isArray(d.shapes) ? d.shapes.slice(0, 80) : []; for (const k of ['paper', 'colour']) if (!/^#[0-9a-f]{6}$/i.test(d[k])) d[k] = FIRST[1][k];
  const walk = (o, deep) => { if (!flat(o) || deep > 9) return; for (const k of ['n', 'rows', 'layers', 'circles', 'count']) if (typeof o[k] === 'number') o[k] = between(o[k], 0, 160, 1); if (typeof o.gallery === 'string' && !/^[\w-]{1,80}$/.test(o.gallery)) throw new Error('gallery'); Object.values(o).forEach((x) => walk(x, deep + 1)); }; walk(d.idea, 0); return d;
}

const text64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 8192) s += String.fromCharCode(...bytes.subarray(i, i + 8192)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const bytes64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
/** Reads a stream, but never more than an elephant can need. */
async function all(stream, most = Infinity) { const r = stream.getReader(), parts = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > most) { r.cancel().catch(() => {}); throw new Error('too large'); } parts.push(value); } const out = new Uint8Array(n); let at = 0; for (const p of parts) out.set(p, at), (at += p.length); return out; }
const through = (bytes, kind, most) => all(new Blob([bytes]).stream().pipeThrough(kind), most);

/** The elephant as the end of a link: #e, the number of the first elephant, z for packed or p for plain, and the data. */
export async function toHash(doc) {
  const plain = new TextEncoder().encode(JSON.stringify(less(tidy(doc), FIRST[1]))); if (typeof CompressionStream === 'undefined') return `${MARK}1p${text64(plain)}`;
  const small = await through(plain, new CompressionStream('deflate-raw')); return small.length < plain.length ? `${MARK}1z${text64(small)}` : `${MARK}1p${text64(plain)}`;
}
export const isShared = (hash) => /^#e\d[zp]/.test(hash ?? '');
/** The elephant in a link. Throws when there is none that can be read. */
export async function fromHash(hash) {
  const m = /^#e(\d)([zp])([\w-]+)$/.exec(decodeURIComponent(hash)); if (!m || !FIRST[m[1]] || hash.length > LONGEST) throw new Error('no elephant'); let bytes = bytes64(m[3]); if (m[2] === 'z') bytes = await through(bytes, new DecompressionStream('deflate-raw'), LONGEST);
  return bounded(more(safe(JSON.parse(new TextDecoder().decode(bytes))), structuredClone(FIRST[m[1]])));
}
