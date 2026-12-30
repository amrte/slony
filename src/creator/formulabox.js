// The field in which a formula is typed, with its graph, some keys that are hard to find on a phone, and examples.
import { read, level, EXAMPLES, START } from './formula.js';
import { settings, colourOf } from './dials.js';

const KEYS = [['x', 'x'], ['y', 'y'], ['z', 'z'], ['t', 't'], ['²', '²'], ['^', '^'], ['( )', '(|)'], ['sin', 'sin(|)'], ['cos', 'cos(|)'], ['√', 'sqrt(|)'], ['| |', 'abs(|)'], ['π', 'π'], ['eˣ', 'e^(|)']];
const some = (list) => list[Math.floor(Math.random() * list.length)], whole = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
/** A formula that nobody has thought of. */
export function guess(way) {
  const k = () => { const n = whole(1, 4); return n === 1 ? '' : n; }, wave = (v) => `${some(['sin', 'cos'])}(${v})`, x = () => `${k()}x`;
  if (way === 'space') return some([() => `${wave(x())} ${wave('y')} + ${wave(`${k()}y`)} ${wave('z')} + ${wave('z')} ${wave('x')}`, () => `${wave('x')} + ${wave('y')} + ${wave('z')} + ${wave(`x+y+z`)}`, () => `${wave('r')} + ${wave(x())}/2`, () => `${wave('x')} ${wave('y')} - ${wave('z')} ${wave(x())}`])();
  if (way === 'relief') return some([() => `${wave(x())} ${wave(`${k()}y`)}`, () => `${wave('x²')} + ${wave('y²')}`, () => `${wave(`x + ${wave('y')}`)}`, () => `${wave(`${whole(3, 9)} atan2(y,x)`)} + ${wave('2 sqrt(x²+y²)')}`, () => `${wave(`xy/${whole(2, 4)}`)} + ${wave('x')}`, () => `|${wave('x')}| - |${wave('y')}|`])();
  return some([() => `${wave('x')} + ${wave(`${whole(2, 7)}x`)}/${whole(2, 4)}`, () => `${wave('x')} ${wave(`${whole(3, 9)}x`)}`, () => `|${wave('x')}| + ${wave(`${whole(2, 5)}x`)}/3`, () => `e^(-x²/${whole(3, 20)}) ${wave(`${whole(2, 6)}x`)}`, () => `${wave(`x²/${whole(2, 9)}`)}`, () => `x ${wave(x())}`, () => `floor(${wave('x')} * ${whole(2, 5)})`, () => `tri(${x()}) + ${wave('x')}`])();
}

export function formulaBox({ el, doc, change }) {
  const field = el('input', { type: 'text', id: 'formula', maxLength: 200, spellcheck: false, autocomplete: 'off', enterKeyHint: 'done' }); field.setAttribute('autocapitalize', 'none'); field.setAttribute('autocorrect', 'off');
  const say = el('p', { className: 'tip formulaSay' }), graph = el('canvas', { className: 'graph' }), keys = el('div', { className: 'keys' }), shelf = el('div', { className: 'chips' }); say.setAttribute('role', 'status'); graph.setAttribute('role', 'img');
  const now = () => ({ ...START, ...settings(doc().idea), text: doc().idea.set?.formula?.text ?? START.text }); let timer = 0;
  const put = (set) => change((d) => { d.idea.set ??= {}; d.idea.set.formula = { ...d.idea.set.formula, ...set }; });
  /** What was typed becomes the elephant as soon as it makes sense. */
  const take = () => { clearTimeout(timer); const text = field.value.trim(); if (!read(text).error && text !== now().text) put({ text }); };
  const css = (c) => `rgb(${c.map((v) => Math.round(255 * Math.min(1, Math.max(0, v)) ** (1 / 2.2))).join()})`, short = (v) => (Math.abs(v) >= 1000 || (v && Math.abs(v) < 0.01) ? v.toExponential(0) : String(+v.toFixed(Math.abs(v) < 10 ? 1 : 0)));
  const draw = () => {
    const s = now(), p = read(field.value), flat = s.way === 'layers' || s.way === 'lathe', W = 288, H = 132, R = Math.min(2, devicePixelRatio || 1), c = graph.getContext('2d'); graph.width = W * R; graph.height = H * R; c.setTransform(R, 0, 0, R, 0, 0); c.fillStyle = '#0d0c0a'; c.fillRect(0, 0, W, H);
    field.setAttribute('aria-invalid', String(Boolean(p.error))); say.textContent = p.error ?? (flat && ['y', 'z', 'r'].some((k) => p.uses.has(k)) ? 'Here only x counts, y and z are 0. For all of them choose “Hills and valleys” or “Everything that solves”.' : ![...p.uses].some((k) => k !== 't') ? 'There is no x in it, so nothing changes along the way.' : ''); say.classList.toggle('wrong', Boolean(p.error)); if (p.error) return;
    const a = (s.shift - 1) * s.zoom, b = (s.shift + 1) * s.zoom, V = level(p.at ? p.at(s.t ?? 0) : p, s.zoom, s.shift, flat, s.t ?? 0), ink = (key) => { const v = colourOf(doc().idea, key); return v; }; if (V.empty) say.textContent = 'In this part of the graph the formula has no value. Move the graph or show more of it.';
    if (flat) {
      const gap = (V.high - V.low) * 0.12, X = (x) => ((x - a) / (b - a)) * W, Y = (y) => H - 8 - ((y - V.low + gap) / (V.high - V.low + 2 * gap)) * (H - 16); c.strokeStyle = '#ffffff2e'; c.lineWidth = 1; c.beginPath(); if (a < 0 && b > 0) c.moveTo(X(0), 0), c.lineTo(X(0), H); if (Y(0) > 0 && Y(0) < H) c.moveTo(0, Y(0)), c.lineTo(W, Y(0)); c.stroke();
      c.strokeStyle = '#ffd34d'; c.lineWidth = 2.2; c.lineJoin = 'round'; c.beginPath(); let last = null; for (let i = 0; i <= W * 2; i++) { const x = a + ((b - a) * i) / (W * 2), y = p.f(x), ok = Number.isFinite(y), py = ok ? Math.max(-40, Math.min(H + 40, Y(y))) : 0; if (!ok) { last = null; continue; } if (last === null || Math.abs(py - last) > H * 0.55) c.moveTo(i / 2, py); else c.lineTo(i / 2, py); last = py; } c.stroke();
      c.fillStyle = '#ffffffb0'; c.font = '11px "Rubik Variable", sans-serif'; c.textBaseline = 'bottom'; c.textAlign = 'left'; c.fillText(short(a), 5, H - 3); c.textAlign = 'right'; c.fillText(`x = ${short(b)}`, W - 5, H - 3); c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText(`up to ${short(V.high)}`, 5, 4);
    } else {
      const q = 2, img = c.createImageData((W / q) | 0, (H / q) | 0), hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), one = hex(ink('one')), two = hex(ink('two')), line = hex(ink('line')); for (let j = 0; j < img.height; j++) for (let i = 0; i < img.width; i++) { const x = a + ((b - a) * i) / img.width, y = ((img.height / 2 - j) / img.width) * (b - a), v = s.way === 'space' ? p.f(x, y, 0) : V.n(x, y, 0), t = s.way === 'space' ? (v > 0 ? 1 : 0) : (v + 1) / 2, w = s.way === 'space' ? p.f(x + (b - a) / img.width, y, 0) > 0 !== v > 0 || p.f(x, y + (b - a) / img.width, 0) > 0 !== v > 0 : false, k = 4 * (i + j * img.width); for (let m = 0; m < 3; m++) img.data[k + m] = w ? line[m] : two[m] + (one[m] - two[m]) * t; img.data[k + 3] = 255; }
      const t = document.createElement('canvas'); t.width = img.width; t.height = img.height; t.getContext('2d').putImageData(img, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(t, 0, 0, W, H);
    }
    graph.setAttribute('aria-label', `Graph of ${field.value}, x from ${short(a)} to ${short(b)}`);
  };
  field.addEventListener('input', () => { draw(); clearTimeout(timer); timer = setTimeout(take, 650); }); field.addEventListener('change', take); field.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') take(); });
  for (const [name, text] of KEYS) { const b = el('button', { type: 'button', textContent: name }); b.setAttribute('aria-label', `Insert ${name}`); b.addEventListener('pointerdown', (e) => e.preventDefault()); b.addEventListener('click', () => { const i = field.selectionStart ?? field.value.length, j = field.selectionEnd ?? i, inside = field.value.slice(i, j), t = text.replace('|', inside); field.value = field.value.slice(0, i) + t + field.value.slice(j); field.focus(); const at = i + (text.includes('|') && !inside ? text.indexOf('|') : t.length); field.setSelectionRange(at, at); field.dispatchEvent(new Event('input')); }); keys.append(b); }
  const box = el('div', { className: 'formula' }, el('label', {}, el('span', { textContent: 'f(x) =' }), field), graph, say, keys, shelf);
  return () => {
    const s = now(), typing = document.activeElement === field, at = [field.selectionStart, field.selectionEnd]; if (!typing) field.value = s.text;
    shelf.replaceChildren(...EXAMPLES[s.way].map(([name, text, zoom]) => { const b = el('button', { type: 'button', textContent: name, title: text }); b.setAttribute('aria-pressed', String(text === s.text)); b.addEventListener('click', () => { field.value = text; put({ text, zoom, way: s.way, shift: 0 }); }); return b; }), (() => { const b = el('button', { type: 'button', textContent: 'Surprise me' }); b.addEventListener('click', () => { const text = guess(s.way); field.value = text; put({ text, way: s.way, shift: 0, zoom: s.way === 'space' ? 20 : s.way === 'relief' ? whole(4, 8) : whole(6, 14) }); }); return b; })());
    draw(); if (typing) requestAnimationFrame(() => { field.focus({ preventScroll: true }); field.setSelectionRange(...at); }); return box;
  };
}
