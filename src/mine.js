// The visitor's own list: what they own, want to buy or want to print, and their stars. Kept in this browser.
import { read, write } from './store.js';

const KEY = 'slony-mine';
const $ = (id) => document.getElementById(id);
export const LISTS = { own: 'Own', buy: 'Buy next', print: 'Print' };

export class Mine {
  constructor({ elephants, say }) {
    Object.assign(this, { elephants, say });
    this.marks = clean(read(KEY, {}));
    $('mine').addEventListener('change', (e) => {
      const { name, value, checked } = e.target;
      if (name === 'stars') {
        this.shown = +value;
        this.set({ stars: this.shown });
      } else this.set({ [name]: checked });
    });
    // A second click on the same star takes the rating away.
    $('mine').addEventListener('click', (e) => {
      if (e.target.name !== 'stars') return;
      if (+e.target.value !== this.shown) return;
      this.set({ stars: 0 });
      this.fill();
    });
    for (const e of elephants) this.label(e);
  }

  get(item) {
    return this.marks[item.id] ?? {};
  }

  /** Called whenever another elephant is opened. */
  change(item) {
    this.item = item;
    this.fill();
  }

  fill() {
    const mark = this.get(this.item);
    for (const list of Object.keys(LISTS)) document.querySelector(`#mine [name=${list}]`).checked = Boolean(mark[list]);
    for (const star of document.querySelectorAll('#mine [name=stars]')) star.checked = +star.value === mark.stars;
    this.shown = mark.stars ?? 0;
  }

  set(change) {
    const mark = tidy({ ...this.get(this.item), ...change });
    if (mark) this.marks[this.item.id] = mark;
    else delete this.marks[this.item.id];
    if (!write(KEY, this.marks)) this.say('This browser does not keep your list.');
    this.label(this.item);
  }

  /** The line under an elephant in the overview. */
  label(item) {
    const mark = this.get(item);
    const words = Object.keys(LISTS).filter((k) => mark[k]).map((k) => LISTS[k]);
    const stars = document.createElement('i');
    stars.textContent = '★'.repeat(mark.stars ?? 0);
    stars.setAttribute('role', 'img');
    stars.setAttribute('aria-label', `${mark.stars} of 5 stars`);
    item.note.replaceChildren(...(mark.stars ? [stars, ' '] : []), words.join(', '));
    item.note.hidden = !mark.stars && !words.length;
  }

  /** Adds marks from a saved file; the file wins where both have something. */
  merge(marks) {
    Object.assign(this.marks, clean(marks));
    write(KEY, this.marks);
    for (const e of this.elephants) this.label(e);
    if (this.item) this.fill();
  }
}

function tidy(mark) {
  const out = {};
  for (const k of Object.keys(LISTS)) if (mark?.[k] === true) out[k] = true;
  if (Number.isInteger(mark?.stars) && mark.stars >= 1 && mark.stars <= 5) out.stars = mark.stars;
  return Object.keys(out).length ? out : null;
}
const clean = (marks) =>
  Object.fromEntries(Object.entries(marks && typeof marks === 'object' ? marks : {}).map(([id, m]) => [id, tidy(m)]).filter(([, m]) => m));
