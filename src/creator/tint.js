// Colours that can be changed one by one. A palette is a list or an object, also with lists in it; "petals.0" names one colour.
export const lin = (h) => [1, 3, 5].map((i) => { const c = parseInt(h.slice(i, i + 2), 16) / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
export const hex = (c) => `#${c.slice(0, 3).map((v) => Math.round(255 * Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055))).toString(16).padStart(2, '0')).join('')}`;
export const pick = (p, key) => key.split('.').reduce((o, k) => o?.[k], p);
export function tinted(p, inks) {
  if (!inks || !Object.keys(inks).length) return p; const out = structuredClone(p);
  for (const [key, h] of Object.entries(inks)) { const way = key.split('.'), last = way.pop(), o = way.reduce((a, k) => a?.[k], out); if (o && Array.isArray(o[last]) && /^#[0-9a-f]{6}$/i.test(h)) o[last] = lin(h); }
  return out;
}
