// A paper pattern: a mesh of flat triangles is opened along its edges until every piece lies flat on a sheet.
// Lengths are millimetres from here on.
import { hash } from './relief.js';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(...a);
/** What fits on A4 and on US Letter alike. */
export const SHEET = { w: 186, h: 250 };
/** From the drawing of a piece to its place on the sheet. It is turned over once, because we print on the outside. */
export const placed = (turn, [x, y]) => { const c = Math.cos(turn), s = Math.sin(turn); return (p) => [x - p[0] * c + p[1] * s, y + p[0] * s + p[1] * c]; };

/** Do two convex shapes in the plane overlap by more than a hair? */
function overlap(p, q, hair = 0.05) {
  for (const [a, b] of [[p, q], [q, p]]) for (let i = 0; i < a.length; i++) {
    const u = a[i], v = a[(i + 1) % a.length], l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, n = [(v[1] - u[1]) / l, (u[0] - v[0]) / l]; let lo = 1e9, hi = -1e9, m = 1e9, M = -1e9;
    for (const c of a) { const d = c[0] * n[0] + c[1] * n[1]; lo = Math.min(lo, d); hi = Math.max(hi, d); } for (const c of b) { const d = c[0] * n[0] + c[1] * n[1]; m = Math.min(m, d); M = Math.max(M, d); }
    if (hi - hair < m || M - hair < lo) return false;
  }
  return true;
}
const spin = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return [p[0] * c - p[1] * s, p[0] * s + p[1] * c]; };
const bounds = (list, a = 0) => { let x = 1e9, y = 1e9, X = -1e9, Y = -1e9; for (const q of list) { const [u, v] = spin(q, a); x = Math.min(x, u); y = Math.min(y, v); X = Math.max(X, u); Y = Math.max(Y, v); } return [x, y, X, Y]; };
const fits = (list, more) => { for (let i = 0; i < 12; i++) { const [x, y, X, Y] = bounds(list, (i * Math.PI) / 12), w = X - x + more, h = Y - y + more; if ((w < SHEET.w && h < SHEET.h) || (h < SHEET.w && w < SHEET.h)) return true; } return false; };

export function unfold({ position, index }, mm) {
  const V = Array.from({ length: position.length / 3 }, (_, i) => [position[3 * i] * mm, position[3 * i + 1] * mm, position[3 * i + 2] * mm]), n = index.length / 3, F = Array.from({ length: n }, (_, t) => [index[3 * t], index[3 * t + 1], index[3 * t + 2]]), at = new Map(), edges = [];
  // Two faces to every edge; where four meet, they are taken in pairs.
  F.forEach((f, t) => f.forEach((a, e) => { const b = f[(e + 1) % 3], k = a < b ? `${a},${b}` : `${b},${a}`, l = at.get(k) ?? []; at.set(k, l); l.push([t, e]); }));
  const normal = F.map((f) => { const c = cross(sub(V[f[1]], V[f[0]]), sub(V[f[2]], V[f[0]])), l = len(c) || 1; return c.map((v) => v / l); }), area = F.map((f) => len(cross(sub(V[f[1]], V[f[0]]), sub(V[f[2]], V[f[0]]))) / 2), on = F.map(() => [null, null, null]);
  for (const l of at.values()) for (let i = 0; i + 1 < l.length; i += 2) { const [[a, x], [b, y]] = [l[i], l[i + 1]], u = V[F[a][x]], v = V[F[a][(x + 1) % 3]], far = V[F[b][(y + 2) % 3]], bend = Math.acos(Math.min(1, Math.max(-1, dot(normal[a], normal[b])))) * Math.sign(-dot(sub(far, u), normal[a]) || 1), e = { a, x, b, y, long: len(sub(v, u)), bend }; edges.push(e); on[a][x] = e; on[b][y] = e; }
  /** The triangle t laid down so that its edge e lies on p–q. */
  const lay = (t, e, p, q) => { const f = F[t], a = V[f[e]], b = V[f[(e + 1) % 3]], c = V[f[(e + 2) % 3]], l = len(sub(b, a)) || 1, u = sub(b, a).map((v) => v / l), w = sub(c, a), x = dot(w, u), y = Math.sqrt(Math.max(0, dot(w, w) - x * x)), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], out = []; out[e] = p; out[(e + 1) % 3] = q; out[(e + 2) % 3] = [p[0] + d[0] * x - d[1] * y, p[1] + d[1] * x + d[0] * y]; return out; };
  let best = null;
  for (let run = 0; run < 60; run++) {
    const flat = new Array(n).fill(null), home = new Int32Array(n).fill(-1), isles = [], joined = new Set(), order = F.map((_, t) => t).sort((a, b) => area[b] * (0.7 + 0.6 * hash(b, run)) - area[a] * (0.7 + 0.6 * hash(a, run))), far = 0.2 + 1.6 * hash(run, 1), gentle = 14 * hash(run, 2);
    for (const seed of order) {
      if (home[seed] >= 0) continue;
      const id = isles.length, isle = { tris: [seed], pts: [] }; home[seed] = id; const f = F[seed]; flat[seed] = lay(seed, 0, [0, 0], [len(sub(V[f[1]], V[f[0]])), 0]); isle.pts.push(...flat[seed]); isles.push(isle);
      const edge = []; const open = (t) => on[t].forEach((e, i) => { if (e) { const o = e.a === t ? [e.b, e.y] : [e.a, e.x]; if (home[o[0]] < 0) edge.push({ t, i, o, e }); } }); open(seed);
      while (edge.length) {
        // Long folds first, close to the middle, so that pieces become compact
        const mid = isle.pts.reduce((s, p) => [s[0] + p[0] / isle.pts.length, s[1] + p[1] / isle.pts.length], [0, 0]); let k = -1, top = -1e9; edge.forEach((q, j) => { if (home[q.o[0]] >= 0) return; const A = flat[q.t][q.i], B = flat[q.t][(q.i + 1) % 3], s = q.e.long - far * Math.hypot((A[0] + B[0]) / 2 - mid[0], (A[1] + B[1]) / 2 - mid[1]) - gentle * Math.abs(q.e.bend) + 6 * hash(q.o[0], run, 3); if (s > top) (top = s), (k = j); });
        if (k < 0) break; const [q] = edge.splice(k, 1), T = lay(q.o[0], q.o[1], flat[q.t][(q.i + 1) % 3], flat[q.t][q.i]); if (isle.tris.some((t) => overlap(T, flat[t])) || !fits([...isle.pts, ...T], 20)) continue;
        flat[q.o[0]] = T; home[q.o[0]] = id; isle.tris.push(q.o[0]); isle.pts.push(...T); joined.add(q.e); open(q.o[0]);
      }
    }
    const small = isles.filter((i) => i.tris.length < 3).length, score = isles.length + 1.5 * small; if (!best || score < best.score) best = { score, flat, home, isles, joined };
  }
  const { flat, home, isles, joined } = best; isles.forEach((o) => { o.tabs = []; o.marks = []; o.folds = []; o.cuts = []; });
  let number = 0; const loose = [];
  for (const e of edges.sort((p, q) => home[p.a] - home[q.a])) {
    const side = (t, i) => [flat[t][i], flat[t][(i + 1) % 3]];
    if (joined.has(e)) { if (Math.abs(e.bend) > 0.035) isles[home[e.a]].folds.push({ l: side(e.a, e.x), up: e.bend > 0 }); continue; }
    const id = ++number, two = [[e.a, e.x], [e.b, e.y]].map(([t, i]) => ({ o: isles[home[t]], t, l: side(t, i) })); let tab = null;
    for (const [high, lean, part = 0] of [[6.5, 0.9], [5, 0.75], [3.6, 0.6], [5, 0.7, 0.16], [2.6, 0.45], [4, 0.6, 0.26], [2.8, 0.5, 0.3], [2, 0.4, 0.36]]) { for (const s of hash(id, 4) > 0.5 ? two : [...two].reverse()) { const [p, q] = s.l, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], out = [u[1], -u[0]], h = Math.min(high, l * 0.62), c = Math.min(h * lean, l * 0.42), g = part * l, on2 = (t, d) => [p[0] + u[0] * t + out[0] * d, p[1] + u[1] * t + out[1] * d], poly = [on2(g, 0), on2(g + c * (1 - part), h), on2(l - g - c * (1 - part), h), on2(l - g, 0)]; if (s.o.tris.some((t) => t !== s.t && overlap(poly, flat[t], 0.12)) || s.o.tabs.some((k) => overlap(poly, k.poly, 0.12))) continue; tab = { s, poly, h, u, out, l }; break; } if (tab) break; }
    for (const s of two) { const [p, q] = s.l, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], out = [u[1], -u[0]], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], own = tab?.s === s, d = own ? tab.h * 0.45 : -Math.min(2.4, l * 0.3); if (own) { s.o.tabs.push({ poly: tab.poly }); s.o.folds.push({ l: [tab.poly[0], tab.poly[3]], up: true, tab: true }); s.o.cuts.push([p, tab.poly[0]], [tab.poly[3], q]); } else s.o.cuts.push(s.l); s.o.marks.push({ id, at: [m[0] + out[0] * d, m[1] + out[1] * d], turn: Math.atan2(u[1], u[0]), size: Math.min(2.1, l * 0.4), own }); }
    if (!tab) loose.push(id);
  }
  return { V, F, flat, normal, isles, loose, edges: number };
}

/** Lays the pieces out on as few sheets as they need. */
export function pack({ isles, flat }) {
  const G = 2, W = Math.floor(SHEET.w / G), H = Math.floor(SHEET.h / G), sheets = [], size = (o) => { const [x, y, X, Y] = bounds([...o.pts, ...o.tabs.flatMap((t) => t.poly)], o.way ?? 0); return (X - x) * (Y - y); };
  for (const o of isles) { let low = 1e9; for (let i = 0; i < 36; i++) { const a = (i * Math.PI) / 36, [x, y, X, Y] = bounds([...o.pts, ...o.tabs.flatMap((t) => t.poly)], a), s = (X - x) * (Y - y); if (s < low && Math.min(X - x, Y - y) <= W * G - 4 && Math.max(X - x, Y - y) <= H * G - 4) (low = s), (o.way = a); } o.way ??= 0; }
  for (const o of [...isles].sort((a, b) => size(b) - size(a))) {
    const all = [...o.pts, ...o.tabs.flatMap((t) => t.poly)], tries = [0, 1, 2, 3].map((r) => { const a = o.way + (r * Math.PI) / 2, [x, y, X, Y] = bounds(all, a), w = Math.ceil((X - x) / G) + 2, h = Math.ceil((Y - y) / G) + 2, mask = new Uint8Array(w * h), shapes = [...o.tris.map((t) => flat[t]), ...o.tabs.map((t) => t.poly)].map((s) => s.map((p) => { const q = spin(p, a); return [q[0] - x + G, q[1] - y + G]; }));
      for (const s of shapes) { const [x0, y0, x1, y1] = bounds(s); for (let j = Math.max(0, Math.floor(y0 / G) - 1); j <= Math.min(h - 1, Math.floor(y1 / G) + 1); j++) for (let i = Math.max(0, Math.floor(x0 / G) - 1); i <= Math.min(w - 1, Math.floor(x1 / G) + 1); i++) if (!mask[i + w * j] && overlap(s, [[i * G - 0.8, j * G - 0.8], [(i + 1) * G + 0.8, j * G - 0.8], [(i + 1) * G + 0.8, (j + 1) * G + 0.8], [i * G - 0.8, (j + 1) * G + 0.8]], 0)) mask[i + w * j] = 1; }
      const cellsOn = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (mask[i + w * j]) cellsOn.push([i, j]); return { a, x, y, w, h, cellsOn }; }).filter((t) => t.w <= W && t.h <= H);
    if (!tries.length) throw new Error('too large for the paper');
    let put = null; for (let s = 0; !put; s++) { const page = (sheets[s] ??= { taken: new Uint8Array(W * H), list: [] }); for (const t of tries) for (let j = 0; j <= H - t.h && (!put || j + t.h < put.end); j++) for (let i = 0; i <= W - t.w; i++) if (t.cellsOn.every(([p, q]) => !page.taken[i + p + W * (j + q)])) { put = { t, i, j, page, end: j + t.h }; break; } }
    const { t, i, j, page } = put; for (const [p, q] of t.cellsOn) page.taken[i + p + W * (j + q)] = 1; const shift = [SHEET.w - (i * G + G - t.x), j * G + G - t.y]; page.list.push({ o, shift, turn: t.a, to: placed(t.a, shift) });
  }
  return sheets.map((s) => s.list);
}

/** The skin, printed on the pieces and a little over their edges. `colour(point, normal)` gives sRGB from 0 to 255. */
export function print(plan, list, colour, dots = 5) {
  const w = Math.round(SHEET.w * dots), h = Math.round(SHEET.h * dots), out = new Uint8Array(w * h * 3).fill(255), done = new Uint8Array(w * h);
  for (const over of [0, 0.9]) for (const { o, to } of list) for (const t of o.tris) {
    const [A, B, C] = plan.flat[t].map(to), P = plan.F[t].map((i) => plan.V[i]), N = plan.normal[t], [x0, y0, x1, y1] = bounds([A, B, C]), D = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (Math.abs(D) < 1e-6) continue;
    for (let j = Math.max(0, Math.floor((y0 - over) * dots)); j <= Math.min(h - 1, Math.ceil((y1 + over) * dots)); j++) for (let i = Math.max(0, Math.floor((x0 - over) * dots)); i <= Math.min(w - 1, Math.ceil((x1 + over) * dots)); i++) {
      const k = i + w * j; if (done[k]) continue; const x = (i + 0.5) / dots, y = (j + 0.5) / dots; let b = ((x - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (y - A[1])) / D, c = ((B[0] - A[0]) * (y - A[1]) - (x - A[0]) * (B[1] - A[1])) / D, a = 1 - b - c;
      if (a < -1e-6 || b < -1e-6 || c < -1e-6) { if (!over) continue; a = Math.max(0, a); b = Math.max(0, b); c = Math.max(0, c); const s = a + b + c; a /= s; b /= s; c /= s; if (Math.hypot(A[0] * a + B[0] * b + C[0] * c - x, A[1] * a + B[1] * b + C[1] * c - y) > over) continue; }
      const q = colour([0, 1, 2].map((m) => P[0][m] * a + P[1][m] * b + P[2][m] * c), N); out[3 * k] = q[0]; out[3 * k + 1] = q[1]; out[3 * k + 2] = q[2]; done[k] = 1;
    }
  }
  return { w, h, rgb: out };
}

/* ---------- The file ---------- */
const squeeze = async (bytes) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
const plain = (t) => t.normalize('NFKD').replace(/[^\x20-\x7e]/g, '').replace(/([\\()])/g, '\\$1');
/** `sheets`: what pack gives; `skins`: pictures from print, or nothing; `cover`: a JPEG {bytes, w, h} for the first page. */
export async function toPDF(plan, sheets, { skins = null, cover = null, name = 'Elephant', high = 0 } = {}) {
  const K = 72 / 25.4, PW = 210, PH = 297, mx = (PW - SHEET.w) / 2, my = (PH - SHEET.h) / 2, objs = [], add = (head, body) => { objs.push([head, body]); return objs.length; }, n2 = (v) => (Math.round(v * 100) / 100).toString(), text = new TextEncoder(), pages = [];
  const font = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'), root = objs.length + 1; objs.push(null); const page = (stream, pics) => pages.push([stream, pics]);
  if (cover) { const id = add(`<< /Type /XObject /Subtype /Image /Width ${cover.w} /Height ${cover.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${cover.bytes.length} >>`, cover.bytes); page(`q ${n2(PW * K)} 0 0 ${n2(PH * K)} 0 0 cm /I Do Q`, id); }
  const shine = (s, p) => { if (!skins) return 255; const k = skins[s], i = Math.min(k.w - 1, Math.max(0, Math.round((p[0] / SHEET.w) * k.w))), j = Math.min(k.h - 1, Math.max(0, Math.round((p[1] / SHEET.h) * k.h))), v = 3 * (i + k.w * j); return k.rgb[v] * 0.3 + k.rgb[v + 1] * 0.59 + k.rgb[v + 2] * 0.11; };
  for (let s = 0; s < sheets.length; s++) {
    const out = ['q', '1 J 1 j'], X = (p) => `${n2((p[0] + mx) * K)} ${n2((PH - my - p[1]) * K)}`, line = (l) => out.push(`${X(l[0])} m ${l.slice(1).map((p) => `${X(p)} l`).join(' ')} S`); let id = null;
    if (skins) { const k = skins[s], z = await squeeze(k.rgb); id = add(`<< /Type /XObject /Subtype /Image /Width ${k.w} /Height ${k.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /FlateDecode /Length ${z.length} >>`, z); out.push(`q ${n2(SHEET.w * K)} 0 0 ${n2(SHEET.h * K)} ${n2(mx * K)} ${n2(my * K)} cm /I Do Q`); }
    for (const { o, to } of sheets[s]) {
      out.push('0.93 0.93 0.93 rg 0 0 0 RG 0.6 w []0 d'); for (const t of o.tabs) { const p = t.poly.map(to); out.push(`${X(p[0])} m ${p.slice(1).map((q) => `${X(q)} l`).join(' ')} f`); line(p); }
      for (const c of o.cuts) line(c.map(to));
      out.push('0.5 w'); for (const f of o.folds) { const m = to([(f.l[0][0] + f.l[1][0]) / 2, (f.l[0][1] + f.l[1][1]) / 2]); out.push(f.tab ? '0.3 0.3 0.3 RG' : shine(s, m) < 125 ? '0.86 0.86 0.86 RG' : '0.22 0.22 0.22 RG', f.up ? '[5 2.5]0 d' : '[7 2 1 2]0 d'); line(f.l.map(to)); }
      out.push('[]0 d');
    }
    for (const { o, to, turn } of sheets[s]) for (const m of o.marks) {
      const p = to(m.at), h = m.size, t = String(m.id), w = t.length * 0.556 * h; let a = Math.PI - m.turn - turn; if (Math.cos(a) < -0.01) a += Math.PI; const c = Math.cos(a), sn = Math.sin(a), q = [p[0] - (c * w) / 2 - sn * h * 0.36, p[1] - (sn * w) / 2 + c * h * 0.36];
      const dark = !m.own && shine(s, p) < 125;
      out.push(`${dark ? '0.85 0.85 0.85' : '0.2 0.2 0.2'} rg BT /F ${n2(h * K)} Tf ${n2(c)} ${n2(-sn)} ${n2(sn)} ${n2(c)} ${n2((q[0] + mx) * K)} ${n2((PH - my - q[1]) * K)} Tm (${t}) Tj ET`);
    }
    out.push('0.35 0.35 0.35 rg 0.35 0.35 0.35 RG 0.6 w', `BT /F 8 Tf ${n2(mx * K)} ${n2((PH - my + 5) * K)} Td (${plain(`${plain(name).trim() || 'Elephant'}, ${high} mm. Sheet ${s + 1} of ${sheets.length}. Print at 100 %, not "fit to page".`)}) Tj ET`, `${n2((PW - mx - 50) * K)} ${n2((PH - my + 5) * K)} m ${n2((PW - mx) * K)} ${n2((PH - my + 5) * K)} l S`, ...[0, 50].map((v) => `${n2((PW - mx - v) * K)} ${n2((PH - my + 4) * K)} m ${n2((PW - mx - v) * K)} ${n2((PH - my + 6) * K)} l S`), `BT /F 7 Tf ${n2((PW - mx - 31) * K)} ${n2((PH - my + 6.3) * K)} Td (50 mm) Tj ET`, 'Q'); page(out.join('\n'), id);
  }
  const kids = []; for (const [stream, pic] of pages) { const z = await squeeze(text.encode(stream)), c = add(`<< /Length ${z.length} /Filter /FlateDecode >>`, z); kids.push(add(`<< /Type /Page /Parent ${root} 0 R /MediaBox [0 0 ${n2(PW * K)} ${n2(PH * K)}] /Contents ${c} 0 R /Resources << /Font << /F ${font} 0 R >>${pic ? ` /XObject << /I ${pic} 0 R >>` : ''} >> >>`)); }
  objs[root - 1] = [`<< /Type /Pages /Count ${kids.length} /Kids [${kids.map((k) => `${k} 0 R`).join(' ')}] >>`]; const cat = add(`<< /Type /Catalog /Pages ${root} 0 R >>`), parts = [text.encode('%PDF-1.5\n%\u00e2\u00e3\n')], where = []; let size = parts[0].length; const push = (b) => { parts.push(b); size += b.length; };
  objs.forEach(([head, body], i) => { where.push(size); push(text.encode(`${i + 1} 0 obj\n${head}\n`)); if (body) (push(text.encode('stream\n')), push(body), push(text.encode('\nendstream\n'))); push(text.encode('endobj\n')); });
  const start = size; push(text.encode(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${where.map((w) => `${String(w).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root ${cat} 0 R >>\nstartxref\n${start}\n%%EOF\n`)); return new Blob(parts, { type: 'application/pdf' });
}
