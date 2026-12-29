// Comparing an elephant with the pictures it was made from, and the owner's quality check.
import photos from './photos.json';
import { read, write } from './store.js';

const KEY = 'slony-check';
const $ = (id) => document.getElementById(id);

/** Changes when a model is remade, so that an old "Passed" does not cover a new version. */
const version = (item) => `${item.info.viewTriangles}-${item.info.printTriangles}-${item.info.volume}${item.info.made ? `-${item.info.made}` : ''}`;

export class Check {
  constructor({ elephants, order, stage, open, onLayout, say }) {
    Object.assign(this, { elephants, order, stage, open, onLayout, say });
    // ?check in the address turns the quality check on in this browser, ?check=off turns it off.
    const wish = new URLSearchParams(location.search).get('check');
    if (wish !== null) write(`${KEY}-on`, wish !== 'off');
    this.owner = read(`${KEY}-on`, false);
    this.marks = read(KEY, {});
    document.body.classList.toggle('owner', this.owner);

    $('compare').addEventListener('click', (e) => {
      const button = e.target.closest('button');
      if (button?.dataset.photo) this.pick(+button.dataset.photo);
    });
    $('source').addEventListener('click', () => this.show(true));
    $('compareClose').addEventListener('click', () => this.show(false));
    $('match').addEventListener('click', () => this.turn());
    if (!this.owner) return;
    $('qc').addEventListener('change', (e) => e.target.name === 'verdict' && this.mark({ verdict: e.target.value }));
    $('comment').addEventListener('input', (e) => this.mark({ comment: e.target.value }));
    $('clear').addEventListener('click', () => this.mark(null));
    $('previous').addEventListener('click', () => this.step(-1));
    $('next').addEventListener('click', () => this.step(1));
    $('unchecked').addEventListener('click', () => this.nextUnchecked());
    $('copyCheck').addEventListener('click', () => this.copy());
    $('sendCheck').addEventListener('click', () => this.send());
    this.badges();
  }

  /** Called whenever another elephant is opened. */
  change(item) {
    this.item = item;
    this.list = photos[item.id] ?? [];
    this.scan = !item.credit.text.includes('made by AI');
    const [first] = this.list;
    $('source').hidden = !first;
    if (first) {
      const img = $('source').querySelector('img');
      img.src = item.path + first.file;
      img.width = first.w;
      img.height = first.h;
      const more = this.list.length > 1 ? ` (${this.list.length})` : '';
      $('sourceText').textContent = this.scan ? 'Compare with the original' : `Compare with the photo${more}`;
    }
    this.current = -1;
    if (this.on) this.fill();
  }

  get on() {
    return document.body.classList.contains('comparing');
  }

  show(on) {
    document.body.classList.toggle('comparing', on);
    if (on) this.fill();
    this.onLayout();
    (on ? $('compareClose') : $('source')).focus({ preventScroll: true });
  }

  fill() {
    $('compareName').textContent = this.item.name;
    $('kind').textContent = this.scan
      ? 'This is a 3D scan, so it was not made from this picture. It shows the scan as its author published it.'
      : this.list.length > 1
        ? 'The first photo gave the shape. The others add colour where they fit; what is still hidden is mirrored or guessed.'
        : 'The shape and colours come from this one photo. The hidden side is mirrored, the rest is guessed.';
    $('thumbs').replaceChildren(
      ...(this.list.length > 1 ? this.list : []).map((p, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.photo = i;
        b.setAttribute('aria-label', `Photo ${i + 1}`);
        const img = new Image();
        img.src = this.item.path + p.file;
        img.alt = '';
        b.append(img);
        return b;
      }),
    );
    this.pick(0);
    this.verdict();
  }

  pick(i) {
    const photo = this.list[i];
    if (!photo) return;
    this.current = i;
    const img = $('big');
    img.src = this.item.path + photo.file;
    img.alt = `${this.scan ? 'Original scan' : 'Source photo'} of ${this.item.name}`;
    for (const b of $('thumbs').children) b.setAttribute('aria-pressed', b.dataset.photo === String(i));
    $('match').hidden = photo.yaw === undefined;
    this.turn();
  }

  /** Turn the model to the angle the photo was taken from. */
  turn() {
    const photo = this.list[this.current];
    if (photo?.yaw === undefined) return;
    const { goal, view } = this.stage;
    const round = 2 * Math.PI;
    goal.yaw = view.yaw + ((((photo.yaw - view.yaw) % round) + round * 1.5) % round) - Math.PI; // the short way round
    goal.pitch = photo.pitch;
    goal.zoom = 1;
  }

  // Quality check

  get(item) {
    const mark = this.marks[item.id];
    if (!mark) return {};
    return mark.version === version(item) ? mark : { ...mark, verdict: undefined, old: true };
  }

  mark(change) {
    const { item } = this;
    const next = change === null ? null : { ...this.get(item), ...change, version: version(item), name: item.name };
    if (next && (next.verdict || next.comment?.trim())) {
      delete next.old;
      if (!next.verdict) next.verdict = 'fix'; // a comment alone means something needs work
      this.marks[item.id] = next;
    } else delete this.marks[item.id];
    if (!write(KEY, this.marks)) this.say('This browser does not keep notes. Copy them before you close the page.');
    this.verdict(change?.comment !== undefined);
    this.badges();
  }

  /** Adds marks from a saved file. */
  merge(marks) {
    for (const [id, m] of Object.entries(marks ?? {})) if (typeof m?.version === 'string') this.marks[id] = m;
    write(KEY, this.marks);
    if (this.owner) this.badges();
    if (this.item) this.verdict();
  }

  verdict(typing = false) {
    if (!this.owner) return;
    const mark = this.get(this.item);
    for (const r of document.querySelectorAll('[name=verdict]')) r.checked = r.value === mark.verdict;
    if (!typing) $('comment').value = mark.comment ?? '';
    $('renewed').hidden = !mark.old;
  }

  badges() {
    let passed = 0;
    let fix = 0;
    for (const e of this.elephants) {
      const { verdict } = this.get(e);
      if (verdict === 'pass') passed++;
      if (verdict === 'fix') fix++;
      for (const node of [e.link, e.card]) {
        if (verdict) node.dataset.verdict = verdict;
        else delete node.dataset.verdict;
      }
    }
    const left = this.elephants.length - passed - fix;
    $('score').textContent = `${passed} passed, ${fix} need work, ${left} not checked`;
    $('unchecked').disabled = !left;
    $('copyCheck').disabled = $('sendCheck').disabled = !(passed + fix);
  }

  step(by) {
    const list = this.order(); // as sorted and filtered in the overview
    const at = list.indexOf(this.item);
    this.open(list[at < 0 ? 0 : (at + by + list.length) % list.length]);
  }

  nextUnchecked() {
    const list = this.order();
    const at = list.indexOf(this.item);
    const round = [...list.slice(at + 1), ...list.slice(0, at + 1), ...this.elephants];
    const found = round.find((e) => !this.get(e).verdict);
    if (found) this.open(found);
  }

  report() {
    const all = this.elephants.map((e) => [e, this.get(e)]);
    const fix = all.filter(([, m]) => m.verdict === 'fix');
    const passed = all.filter(([, m]) => m.verdict === 'pass');
    const line = ([e, m]) => `- ${e.name} (${e.id})${m.comment?.trim() ? `: ${m.comment.trim().replace(/\s+/g, ' ')}` : ''}`;
    return [
      `Quality check, ${$('score').textContent}`,
      fix.length ? `\nNeeds work:\n${fix.map(line).join('\n')}` : '',
      passed.length ? `\nPassed:\n${passed.map(line).join('\n')}` : '',
    ].join('\n');
  }

  async copy() {
    try {
      await navigator.clipboard.writeText(this.report());
      $('copyCheck').textContent = 'Copied';
      setTimeout(() => ($('copyCheck').textContent = 'Copy my check'), 1600);
    } catch {
      this.say('Copying was blocked by the browser. Use Send on GitHub.');
    }
  }

  send() {
    // GitHub refuses very long addresses; the passed list is the part that can be left out.
    let body = this.report();
    if (encodeURIComponent(body).length > 7000) body = body.split('\nPassed:')[0].slice(0, 5000);
    const query = new URLSearchParams({ title: `Quality check: ${$('score').textContent}`, body });
    window.open(`https://github.com/amrte/slony/issues/new?${query}`, '_blank', 'noopener');
  }
}
