// The overview of all elephants: search, sort and filter. The strip at the bottom follows the same order.
import { read, write } from './store.js';
import { LISTS } from './mine.js';

const $ = (id) => document.getElementById(id);
const DAY = 864e5;
const last = (a) => (a === null ? 1 : 0);
const newest = (a, b) => b.facts.added - a.facts.added || a.name.localeCompare(b.name);

const SORTS = {
  added: ['Newest added first', newest],
  first: ['First added first', (a, b) => a.facts.added - b.facts.added || a.name.localeCompare(b.name)],
  name: ['Name, A to Z', (a, b) => a.name.localeCompare(b.name)],
  old: ['Oldest elephant first', (a, b) => last(a.facts.year) - last(b.facts.year) || a.facts.year - b.facts.year || newest(a, b)],
  young: ['Youngest elephant first', (a, b) => last(a.facts.year) - last(b.facts.year) || b.facts.year - a.facts.year || newest(a, b)],
  stars: ['My best rated first', (a, b, my) => (my(b).stars ?? 0) - (my(a).stars ?? 0) || newest(a, b)],
};

export class Browse {
  constructor({ elephants, mine, check }) {
    Object.assign(this, { elephants, mine, check });
    this.order = elephants;
    this.visit();
    this.facets = this.describe();
    for (const e of elephants) e.words = [e.name, e.origin, e.story, e.place, e.credit.text, e.facts.country, e.facts.material, e.facts.kind].join(' ').toLowerCase();

    const saved = read('slony-sort', 'added');
    this.sort = SORTS[saved] ? saved : 'added';
    const sort = this.select('Sort', 'sort');
    sort.append(...Object.entries(SORTS).map(([value, [text]]) => new Option(text, value, false, value === this.sort)));
    sort.addEventListener('change', () => {
      this.sort = sort.value;
      write('slony-sort', this.sort);
      this.update();
    });
    for (const f of this.facets) {
      f.value = '';
      f.node = this.select(f.label, f.id);
      f.node.addEventListener('change', () => {
        f.value = f.node.value;
        this.update();
      });
    }
    $('find').addEventListener('input', () => this.update());
    $('reset').addEventListener('click', () => {
      $('find').value = '';
      for (const f of this.facets) f.value = '';
      this.update();
      $('find').focus();
    });
  }

  select(label, id) {
    const node = document.createElement('select');
    node.id = `by-${id}`;
    node.setAttribute('aria-label', label);
    $('sieve').insertBefore(node, $('reset'));
    return node;
  }

  /** Remembers when this browser was here before, to be able to say what is new. */
  visit() {
    const now = Date.now();
    const seen = read('slony-visit', null);
    this.before = seen ? (now - seen.last > DAY / 48 ? seen.last : seen.before) : null;
    const save = () => write('slony-visit', { last: Date.now(), before: this.before });
    save();
    addEventListener('visibilitychange', () => document.hidden && save());
  }

  describe() {
    const by = (key) => ({
      options: () => [...new Set(this.elephants.map((e) => e.facts[key]))].sort((a, b) => /not known/.test(a) - /not known/.test(b) || a.localeCompare(b)).map((v) => [v, v]),
      test: (e, v) => e.facts[key] === v,
    });
    const midnight = () => new Date().setHours(0, 0, 0, 0);
    const list = [
      {
        id: 'when', label: 'When added', any: 'Added any time',
        options: () => [['visit', 'New since last visit'], ['today', 'Added today'], ['week', 'Added in the last 7 days'], ['month', 'Added in the last 30 days']],
        test: (e, v) => e.facts.added > { visit: this.before ?? Infinity, today: midnight(), week: Date.now() - 7 * DAY, month: Date.now() - 30 * DAY }[v],
      },
      {
        id: 'country', label: 'Country', any: 'Any country',
        options: () => {
          const out = [];
          for (const area of ['Asia', 'Africa', 'Europe', 'America']) {
            const names = [...new Set(this.elephants.filter((e) => e.facts.area === area).map((e) => e.facts.country))].sort();
            if (names.length > 1) out.push([`in ${area}`, `All of ${area}`, area]);
            out.push(...names.map((n) => [n, n, area]));
          }
          return [...out, ['Not known', 'Country not known']];
        },
        test: (e, v) => (v.startsWith('in ') ? `in ${e.facts.area}` === v : e.facts.country === v),
      },
      { id: 'material', label: 'Material', any: 'Any material', ...by('material') },
      { id: 'kind', label: 'Kind', any: 'Any kind', ...by('kind') },
      { id: 'source', label: 'Made from', any: 'Photo, scan or digital', ...by('source') },
      {
        id: 'mine', label: 'My list', any: 'My list: all',
        options: () => [...Object.entries(LISTS), ['none', 'Not on my list']],
        test: (e, v) => (v === 'none' ? !Object.keys(LISTS).some((k) => this.mine.get(e)[k]) : Boolean(this.mine.get(e)[v])),
      },
      {
        id: 'stars', label: 'My rating', any: 'Any rating',
        options: () => [['5', '5 stars'], ['4', '4 stars and up'], ['3', '3 stars and up'], ['low', '1 or 2 stars'], ['none', 'Not rated yet']],
        test: (e, v) => {
          const { stars = 0 } = this.mine.get(e);
          return v === 'none' ? !stars : v === 'low' ? stars > 0 && stars < 3 : stars >= +v;
        },
      },
    ];
    if (this.check().owner)
      list.push({
        id: 'check', label: 'Quality check', any: 'Checked or not',
        options: () => [['open', 'Not checked'], ['fix', 'Needs work'], ['pass', 'Passed'], ['old', 'Remade since my check']],
        test: (e, v) => {
          const mark = this.check().get(e);
          return v === 'open' ? !mark.verdict : v === 'old' ? Boolean(mark.old) : mark.verdict === v;
        },
      });
    return list;
  }

  update() {
    const words = $('find').value.toLowerCase().split(/\s+/).filter(Boolean);
    const searched = this.elephants.filter((e) => words.every((w) => e.words.includes(w)));
    const passes = (e, except) => this.facets.every((f) => f === except || !f.value || f.test(e, f.value));

    // Each choice shows how many elephants it would leave; empty ones stay out of the way.
    for (const f of this.facets) {
      const rest = searched.filter((e) => passes(e, f));
      const groups = new Map();
      f.node.replaceChildren(new Option(f.any, ''));
      for (const [value, text, group] of f.options()) {
        const count = rest.filter((e) => f.test(e, value)).length;
        if (!count && f.value !== value) continue;
        const option = new Option(`${text} (${count})`, value);
        if (!group) f.node.append(option);
        else {
          if (!groups.has(group)) {
            const box = document.createElement('optgroup');
            box.label = group;
            groups.set(group, box);
            f.node.append(box);
          }
          groups.get(group).append(option);
        }
      }
      f.node.value = f.value;
      f.node.classList.toggle('on', Boolean(f.value));
    }

    const [, compare] = SORTS[this.sort];
    const found = searched.filter((e) => passes(e)).sort((a, b) => compare(a, b, (e) => this.mine.get(e)));
    const all = this.elephants.length;
    const sifted = Boolean(words.length || this.facets.some((f) => f.value));
    $('reset').hidden = !sifted;
    $('found').textContent = found.length ? (sifted ? `${found.length} of ${all}` : `${all} elephants`) : 'Nothing matches. Remove a filter or try another word.';
    $('grid').replaceChildren(...this.withHeadings(found));

    this.order = found.length ? found : [...this.elephants].sort((a, b) => compare(a, b, (e) => this.mine.get(e)));
    $('shelf').replaceChildren(...this.order.map((e) => e.link));
    $('all').textContent = sifted && found.length ? `${found.length} of ${all}` : `See all ${all}`;
  }

  /** Sorted by date, elephants that arrived together get a heading. */
  withHeadings(found) {
    if (this.sort !== 'added' && this.sort !== 'first') return found.map((e) => e.item);
    const out = [];
    let before;
    for (const e of found) {
      if (before === undefined || Math.abs(e.facts.added - before) > DAY / 72) {
        const li = document.createElement('li');
        li.className = 'day';
        const h = document.createElement('h3');
        h.textContent = moment(e.facts.added);
        li.append(h);
        out.push(li);
      }
      before = e.facts.added;
      out.push(e.item);
    }
    return out;
  }
}

/** "Today, 16:02" or "28 December, 22:55", in the visitor's own time. */
function moment(time) {
  const d = new Date(time);
  const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(time).setHours(0, 0, 0, 0)) / DAY);
  const day = days === 0 ? 'Today' : days === 1 ? 'Yesterday' : date(time);
  return `Added ${days < 2 ? day.toLowerCase() : day}, ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
}
export function date(time) {
  const d = new Date(time);
  const year = d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year });
}
