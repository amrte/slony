// What makes an elephant in a dream alive. There are no bones in it: every point of the skin only knows how far it is, along the skin,
// from where its ear, trunk or tail begins. Whatever touches something else is held there too, so nothing can tear.
import { ALL } from './extras.js';

const P = Object.fromEntries(ALL.map((n, i) => [n, i])), { min, max, abs, hypot, sin, cos, sqrt, PI, random, floor } = Math;
const BODY = 0, HEAD = 1, TRUNK = 2, EAR = 3, TAIL = 4, LEG = 5, WING = 6;
const KIND = new Int8Array(256).fill(BODY); for (const n of ['head', 'tusks', 'eyes', 'mouth', 'hair', 'hat']) KIND[P[n]] = HEAD; KIND[P.trunk] = KIND[P.held] = TRUNK; KIND[P.ears] = EAR; KIND[P.tail] = TAIL; KIND[P.legs] = KIND[P.feet] = LEG; KIND[P.wings] = WING;
const soft = (v) => { const t = min(1, max(0, v)); return t * t * (3 - 2 * t); }, clamp = (v, a, b) => min(b, max(a, v)), unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], minus = (a, b) => a.map((v, i) => v - b[i]);

/** The longest direction of some points (or the shortest one). */
function axis(list, mid, least = false) {
  const m = [0, 0, 0, 0, 0, 0]; for (const p of list) { const [x, y, z] = minus(p, mid); m[0] += x * x; m[1] += x * y; m[2] += x * z; m[3] += y * y; m[4] += y * z; m[5] += z * z; } const t = m[0] + m[3] + m[5] || 1, f = least ? -1 : 1, k = least ? t : 0;
  let v = unit([0.31, 0.83, 0.47]); for (let i = 0; i < 60; i++) v = unit([(k + f * m[0]) * v[0] + f * (m[1] * v[1] + m[2] * v[2]), f * m[1] * v[0] + (k + f * m[3]) * v[1] + f * m[4] * v[2], f * (m[2] * v[0] + m[4] * v[1]) + (k + f * m[5]) * v[2]]); return v;
}

/**
 * mesh: position and index. label(x, y, z): the part of the elephant at a point, or null when nobody knows (a scan from a museum).
 * Gives four numbers for every point: head, trunk (above 0) or tail (below 0), left ear (above 0) or right ear (below 0), belly; and where everything turns.
 */
export function lively({ position: p, index }, label, { eyes = [], ahead = null, heads = 1, tint = null, taut = false } = {}) {
  const N = p.length / 3, sway = new Float32Array(4 * N), at = (i) => [p[3 * i], p[3 * i + 1], p[3 * i + 2]]; let tall = 0; const lo = [9, 9, 9], hi = [-9, -9, -9]; for (let i = 0; i < 3 * N; i++) { const k = i % 3; if (p[i] < lo[k]) lo[k] = p[i]; if (p[i] > hi[k]) hi[k] = p[i]; } tall = hi[1];
  const rig = { tall, core: [(lo[0] + hi[0]) / 2, tall * 0.55, (lo[2] + hi[2]) / 2], ears: [null, null], trunk: null, tail: null, neck: null, crowd: heads > 1, wings: [null, null], eyes: [] };
  if (!label) { for (let i = 0; i < N; i++) sway[4 * i + 3] = soft((p[3 * i + 1] / tall - 0.18) / 0.35); return { sway, rig }; }
  // Points that lie on the same spot are one, so that the way along the skin goes on across a seam
  const own = new Int32Array(N), seen = new Map(); for (let i = 0; i < N; i++) { const k = `${Math.round(p[3 * i] * 4000)},${Math.round(p[3 * i + 1] * 4000)},${Math.round(p[3 * i + 2] * 4000)}`, o = seen.get(k); if (o === undefined) seen.set(k, i), (own[i] = i); else own[i] = o; }
  const count = new Int32Array(N + 1); for (let i = 0; i < index.length; i += 3) for (let j = 0; j < 3; j++) count[own[index[i + j]] + 1] += 2; for (let i = 0; i < N; i++) count[i + 1] += count[i]; const next = new Int32Array(index.length * 2), fill = count.slice(); for (let i = 0; i < index.length; i += 3) for (let j = 0; j < 3; j++) { const a = own[index[i + j]]; next[fill[a]++] = own[index[i + ((j + 1) % 3)]]; next[fill[a]++] = own[index[i + ((j + 2) % 3)]]; }
  const kind = new Int8Array(N).fill(-1); for (let i = 0; i < N; i++) if (own[i] === i) kind[i] = KIND[label(p[3 * i], p[3 * i + 1], p[3 * i + 2])] ?? BODY;
  // Small spots inside another part belong to that part
  { const mark = new Uint8Array(N), least = N * 0.004; for (let s = 0; s < N; s++) { if (own[s] !== s || mark[s]) continue; const k = kind[s], heap = [s], round = new Map(); mark[s] = 1; for (let h = 0; h < heap.length; h++) { const v = heap[h]; for (let e = count[v]; e < count[v + 1]; e++) { const w = next[e]; if (kind[w] === k) { if (!mark[w]) (mark[w] = 1), heap.push(w); } else round.set(kind[w], (round.get(kind[w]) ?? 0) + 1); } } if (heap.length < least && round.size) { const to = [...round].sort((a, b) => b[1] - a[1])[0][0]; for (const v of heap) kind[v] = to; } } }
  /** How far every point of a group is from the nearest one outside of it, along the skin. */
  const depth = (mine) => {
    const d = new Float32Array(N).fill(-1), step = 0.004, row = [[]], push = (v, x) => { const b = floor(x / step); while (row.length <= b) row.push([]); row[b].push(v); }, edge = [];
    for (let v = 0; v < N; v++) if (own[v] === v && mine(kind[v], v)) { d[v] = 1e9; for (let e = count[v]; e < count[v + 1]; e++) if (!mine(kind[next[e]], next[e])) { d[v] = 0; edge.push(v); row[0].push(v); break; } }
    const done = new Uint8Array(N); for (let b = 0; b < row.length; b++) for (let h = 0; h < row[b].length; h++) { const v = row[b][h]; if (done[v]) continue; done[v] = 1; for (let e = count[v]; e < count[v + 1]; e++) { const w = next[e]; if (d[w] < 0 || done[w]) continue; const x = d[v] + hypot(p[3 * v] - p[3 * w], p[3 * v + 1] - p[3 * w + 1], p[3 * v + 2] - p[3 * w + 2]); if (x < d[w]) (d[w] = x), push(w, x); } }
    // Loose pieces (a bead, a glass) move as a whole, like what is nearest to them
    const known = []; for (let v = 0; v < N; v += 1) if (d[v] >= 0 && d[v] < 1e8 && (v % 7 === 0 || d[v] === 0)) known.push(v); const thin = max(1, floor(known.length / 900));
    for (let v = 0; v < N; v++) if (d[v] > 1e8) { const all = [v]; d[v] = -2; const mid = [0, 0, 0]; for (let h = 0; h < all.length; h++) { for (let k = 0; k < 3; k++) mid[k] += p[3 * all[h] + k]; for (let e = count[all[h]]; e < count[all[h] + 1]; e++) if (d[next[e]] > 1e8) (d[next[e]] = -2), all.push(next[e]); } for (let k = 0; k < 3; k++) mid[k] /= all.length; let best = 1e9, x = 0; for (let i = 0; i < known.length; i += thin) { const w = known[i], q = hypot(p[3 * w] - mid[0], p[3 * w + 1] - mid[1], p[3 * w + 2] - mid[2]); if (q < best) (best = q), (x = d[w]); } for (const w of all) d[w] = x; }
    return { d, edge };
  };
  /** Takes the roughness out of the distances. */
  const calm = (d, rounds) => { for (let r = 0; r < rounds; r++) for (let v = 0; v < N; v++) if (d[v] >= 0) { let s = 0, n = 0; for (let e = count[v]; e < count[v + 1]; e++) { s += max(0, d[next[e]]); n++; } if (n) d[v] = (d[v] + s / n) / 2; } return d; };
  const middle = (l) => l.reduce((s, v) => s.map((q, k) => q + p[3 * v + k] / l.length), [0, 0, 0]), beside = (l, k) => l.filter((v) => { for (let e = count[v]; e < count[v + 1]; e++) if (k(kind[next[e]])) return true; return false; }), top = (d) => { const l = []; for (let v = 0; v < N; v += 3) if (d[v] > 0) l.push(d[v]); l.sort((a, b) => a - b); return l[floor(l.length * 0.985)] ?? 0; };
  const heady = (k) => k === HEAD || k === TRUNK || k === EAR, whole = depth(heady), neck = beside(whole.edge, (k) => k === BODY || k === LEG || k === WING); let forward = [1, 0, 0];
  if (neck.length > 8 && whole.edge.length) { const m = middle(neck), c = [0, 0, 0]; let n = 0; for (let v = 0; v < N; v++) if (own[v] === v && kind[v] === HEAD) { for (let k = 0; k < 3; k++) c[k] += p[3 * v + k]; n++; } if (n) { const mid = c.map((v) => v / n), f = ahead ? [...ahead] : minus(mid, m); f[1] = 0; if (hypot(...f) > 0.05) forward = unit(f); /* the neck lies straight behind the head */ const s = cross(forward, [0, 1, 0]), by = dot(minus(mid, m), s); for (const k of [0, 2]) m[k] += s[k] * by; } rig.neck = { at: m, forward }; }
  const side = cross(forward, [0, 1, 0]), head = whole.d;
  // The trunk, with whatever it holds
  const trunk = depth((k) => k === TRUNK), long = top(trunk.d);
  if (long > 0.18) { const root = beside(trunk.edge, (k) => k === HEAD), r = middle(root.length ? root : trunk.edge), pts = []; for (let v = 0; v < N; v += 5) if (trunk.d[v] > 0) pts.push(at(v)); let s = axis(pts, r, true); if (abs(dot(s, side)) < 0.5) s = side; else if (dot(s, side) < 0) s = s.map((v) => -v); rig.trunk = { at: r, side: s, long: max(0.45, long) }; } else trunk.d.fill(-1);
  const tail = depth((k) => k === TAIL), far = top(tail.d); if (far > 0.1) rig.tail = { at: middle(tail.edge), long: max(0.3, far) }; else tail.d.fill(-1);
  // Ears: each turns round the line on which it has grown
  const hub = rig.neck?.at ?? rig.core, ears = [1, -1].map((z, i) => { if (heads > 1 || taut) return null; // sails under load do not flap
    const e = depth((k, v) => k === EAR && z * dot(minus(at(v), hub), side) > 0), size = top(e.d), root = beside(e.edge, (k) => k === HEAD); if (size < 0.1 || root.length < 5) return null; const m = middle(root); let u = axis(root.map(at), m); if (abs(u[1]) < 0.55) u = [0, 1, 0]; if (u[1] < 0) u = u.map((v) => -v);
    // Which way round is outwards and to the front
    let n = 0; const c = [0, 0, 0]; for (let v = 0; v < N; v++) if (e.d[v] > size * 0.4) { for (let k = 0; k < 3; k++) c[k] += p[3 * v + k]; n++; } const r = minus(c.map((v) => v / (n || 1)), m), w = cross(u, r), out = z * dot(r, side), on = dot(r, forward), open = forward.map((v, k) => v * abs(out) - z * side[k] * on); if (dot(w, open) < 0) u = u.map((v) => -v); rig.ears[i] = { at: m, axis: u, long: max(0.26, size) }; return e.d; });
  // Wings beat only when they are spread: one that is folded lies on the body
  const wings = [1, -1].map((z, i) => { const e = depth((k, v) => k === WING && z * dot(minus(at(v), rig.core), side) > 0), size = top(e.d); if (size < 0.2 || e.edge.length < 5) return null; const m = middle(e.edge); let n = 0; const c = [0, 0, 0]; for (let v = 0; v < N; v++) if (e.d[v] > size * 0.5) { for (let k = 0; k < 3; k++) c[k] += p[3 * v + k]; n++; } const r = minus(c.map((v) => v / (n || 1)), m); if (z * dot(r, side) < 0.4 * hypot(...r)) return null; rig.wings[i] = { at: m, long: size }; return e.d; }); if (!wings[0] !== !wings[1]) { wings.fill(null); rig.wings = [null, null]; } // one wing alone never flaps
  const belly = depth((k) => k === BODY).d; let n = 0; const c = [0, 0, 0]; for (let v = 0; v < N; v += 3) if (kind[v] === BODY) { for (let k = 0; k < 3; k++) c[k] += p[3 * v + k]; n++; } if (n) rig.core = c.map((v) => v / n);
  for (const d of [head, trunk.d, tail.d, ears[0], ears[1], wings[0], wings[1], belly]) if (d) calm(d, 7);
  for (let i = 0; i < N; i++) { const v = own[i], o = 4 * i; sway[o] = rig.neck ? soft(head[v] / 0.34) : 0; sway[o + 1] = trunk.d[v] > 0 ? min(1, trunk.d[v] / rig.trunk.long) : tail.d[v] > 0 ? -min(1, tail.d[v] / rig.tail.long) : 0; sway[o + 2] = ears[0]?.[v] > 0 ? min(1, ears[0][v] / rig.ears[0].long) : ears[1]?.[v] > 0 ? -min(1, ears[1][v] / rig.ears[1].long) : 0; const w = wings[0]?.[v] > 0 ? wings[0][v] / rig.wings[0].long : wings[1]?.[v] > 0 ? wings[1][v] / rig.wings[1].long : 0; sway[o + 3] = w > 0 ? -min(1, w) : soft(belly[v] / 0.22); }
  // Eyelids have the colour of the skin around the eye
  for (const e of tint ? eyes.slice(0, 2) : []) { let near = 9, s = [0, 0, 0], k = 0; for (let v = 0; v < N; v++) { const d = hypot(p[3 * v] - e.c[0], p[3 * v + 1] - e.c[1], p[3 * v + 2] - e.c[2]); if (d < near) near = d; if (d > e.r * 1.5 && d < e.r * 2.1 && tint[4 * v + 3] > -0.5) { for (let j = 0; j < 3; j++) s[j] += tint[4 * v + j]; k++; } } if (near < e.r * 1.15 && k > 3) rig.eyes.push({ c: e.c, r: e.r, lid: s.map((v) => (v / k) * 0.86) }); }
  return { sway, rig };
}

/** The numbers the graphics card needs, for one elephant. */
export const lifeUniforms = (THREE) => { const v = (x = 0, y = 0, z = 0, w) => ({ value: w === undefined ? new THREE.Vector3(x, y, z) : new THREE.Vector4(x, y, z, w) }); return { alive: { value: 0 }, aCore: v(), aLean: v(), aNeck: v(), aTurn: v(), aSide: v(0, 0, 1), aEarL: v(), aEarR: v(), aHubL: v(0, 1, 0), aHubR: v(0, 1, 0), aFlap: v(0, 0, 0, 0), aRoot: v(), aBow: v(0, 0, 1), aTrunk: v(0, 0, 0, 0), aRump: v(), aTail: v(0, 0, 0, 0), aEyeL: v(0, 0, 0, 0), aEyeR: v(0, 0, 0, 0), aLid: v(), aBlink: { value: 0 }, aWingL: v(), aWingR: v(), aBeat: v() }; };

/** Moves one point and its normal. */
export const LIFE = `attribute vec4 sway; uniform float alive; uniform vec3 aCore, aLean, aNeck, aTurn, aSide, aEarL, aEarR, aHubL, aHubR, aRoot, aBow, aRump, aWingL, aWingR, aBeat; uniform vec4 aFlap, aTrunk, aTail;
vec3 swing( vec3 v, vec3 k, float a ) { float c = cos( a ), s = sin( a ); return v * c + cross( k, v ) * s + k * dot( k, v ) * ( 1.0 - c ); }
void live( inout vec3 p, inout vec3 n ) {
  if ( alive < 0.001 ) return; float low = min( p.y, 0.004 ), high = p.y / aLean.z;
  if ( sway.w > 0.0 ) p.yz += ( p.yz - aCore.yz ) * aCore.x * sway.w;
  if ( sway.w < 0.0 ) { bool left = dot( p - ( aWingL + aWingR ) * 0.5, aSide ) > 0.0; float s = -sway.w, a = mix( aBeat.x, aBeat.y, s ) * smoothstep( 0.0, 0.4, s ); vec3 h = left ? aWingL : aWingR, k = cross( aSide, vec3( 0.0, 1.0, 0.0 ) ) * ( left ? 1.0 : -1.0 ); p = h + swing( p - h, k, a ); n = swing( n, k, a ); }
  if ( sway.z != 0.0 ) { bool left = sway.z > 0.0; float e = abs( sway.z ), a = ( left ? mix( aFlap.x, aFlap.y, e ) : mix( aFlap.z, aFlap.w, e ) ) * smoothstep( 0.0, 0.62, e ); vec3 h = left ? aEarL : aEarR, k = left ? aHubL : aHubR; p = h + swing( p - h, k, a ); n = swing( n, k, a ); }
  if ( sway.y > 0.0 ) { float s = sway.y, a = aTrunk.x * s * s; p = aRoot + swing( p - aRoot, aBow, a ); n = swing( n, aBow, a ); p += aBow * s * s * ( aTrunk.y + aTrunk.z * sin( aTrunk.w - s * 2.6 ) ); }
  if ( sway.y < 0.0 ) { float s = -sway.y, a = aTail.x * smoothstep( 0.0, 0.5, s ) + aTail.y * s * sin( aTail.z - s * 1.7 ); p = aRump + swing( p - aRump, vec3( 0.0, 1.0, 0.0 ), a ); p.y += aTail.w * s * s; p.z += aTail.y * 0.35 * s * s * sin( aTail.z - s * 1.7 ); n = swing( n, vec3( 0.0, 1.0, 0.0 ), a ); }
  if ( sway.x > 0.0 ) { vec3 q = p - aNeck; q = swing( swing( swing( q, cross( aSide, vec3( 0.0, 1.0, 0.0 ) ), aTurn.z * sway.x ), aSide, aTurn.y * sway.x ), vec3( 0.0, 1.0, 0.0 ), aTurn.x * sway.x ); p = aNeck + q; n = swing( swing( n, aSide, aTurn.y * sway.x ), vec3( 0.0, 1.0, 0.0 ), aTurn.x * sway.x ); }
  p.xz += aLean.xy * smoothstep( 0.02, 0.9, high ); p.y = max( p.y, low );
}`;
export const LIDS = `uniform vec4 aEyeL, aEyeR; uniform vec3 aLid; uniform float aBlink;
bool lidded( vec3 at ) { vec4 e = distance( at, aEyeL.xyz ) < distance( at, aEyeR.xyz ) ? aEyeL : aEyeR; vec3 q = ( at - e.xyz ) / max( e.w, 0.001 ); return aBlink > 0.01 && e.w > 0.0 && length( q ) < 1.32 && q.y > 1.3 - 2.45 * aBlink; }`;

/** Now and then: something that begins by itself, lasts a while and is over. */
class Now { constructor(least, most, first) { this.least = least; this.most = most; this.wait = first ?? this.pick(); this.t = -1; this.long = 1; } pick() { return this.least + (this.most - this.least) * random(); } run(dt, long) { if (this.t >= 0) { this.t += dt; if (this.t > this.long) (this.t = -1), (this.wait = this.pick()); } else if ((this.wait -= dt) < 0) (this.t = 0), (this.long = long()), (this.kick = random()); return this.t < 0 ? 0 : sin((PI * this.t) / this.long) ** 0.7; } }

/** The temperament of one elephant: when it flaps its ears, where it looks, how its trunk swings. */
export class Life {
  constructor(rig, uniforms) {
    this.rig = rig; this.u = uniforms; this.t = random() * 50; this.yaw = 0; this.nod = 0; this.flap = new Now(1.4, 4.2, 0.8 + random()); this.sniff = new Now(3.5, 8, 2 + random() * 3); this.swish = new Now(1.5, 5, 1 + random() * 2); this.blink = new Now(2.2, 6, 1.5 + random() * 2); this.fly = new Now(1.5, 5, 0.8 + random()); this.beat = 1.15; this.apply();
  }
  apply() {
    const { rig, u } = this, set = (k, v) => v && u[k].value.set(...v); set('aNeck', rig.neck?.at); this.f = rig.neck?.forward ?? [1, 0, 0]; this.s = cross(this.f, [0, 1, 0]); set('aSide', this.s); rig.ears.forEach((e, i) => { set(i ? 'aEarR' : 'aEarL', e?.at); set(i ? 'aHubR' : 'aHubL', e?.axis); }); set('aRoot', rig.trunk?.at); set('aBow', rig.trunk?.side); set('aRump', rig.tail?.at); const [wl, wr] = rig.wings; set('aWingL', wl?.at ?? wr?.at); set('aWingR', wr?.at ?? wl?.at); const none = [0, 0, 0, 0], eye = (e) => (e ? [...e.c, e.r] : none); set('aEyeL', eye(rig.eyes[0])); set('aEyeR', eye(rig.eyes[1] ?? rig.eyes[0])); set('aLid', rig.eyes[0]?.lid);
  }
  /** Somebody touched it: it flaps its ears, lifts its trunk and looks. */
  greet() { for (const n of [this.flap, this.sniff]) if (n.t < 0) n.wait = 0; this.meet = 4; }
  /** dt: seconds. k: how much of all this, 0 to 1. eye: where one looks from, seen from the elephant. close: how near one is. */
  step(dt, k, eye, close = 0) {
    const { u, rig } = this, t = (this.t += dt), size = rig.tall / 2; this.meet = max(0, (this.meet ?? 0) - dt); u.alive.value = k > 0.001 ? 1 : 0; if (!u.alive.value) return;
    u.aCore.value.set(0.026 * sin(t * 1.5) * k, rig.core[1], rig.core[2]); u.aLean.value.set(0.022 * sin(t * 0.43) * size * k, 0.034 * sin(t * 0.37 + 1) * size * k, rig.tall);
    // The head turns towards whoever looks at it, though not all the way
    const q = minus(eye, rig.neck?.at ?? [0, 1, 0]), on = dot(q, this.f), by = dot(q, this.s), way = Math.atan2(-by, on), keen = max(close, this.meet > 0 ? 1 : 0), want = abs(way) < 2 ? clamp(way * 0.4, -0.3, 0.3) * (0.35 + 0.65 * keen) : 0, up = clamp((q[1] / (hypot(on, by) || 1)) * 0.3, -0.05, 0.09) * keen, ease = 1 - Math.exp(-dt * 1.5); this.yaw += (want + 0.07 * sin(t * 0.47) - this.yaw) * ease; this.nod += (up + 0.045 * sin(t * 0.61 + 2) - this.nod) * ease; u.aTurn.value.set(this.yaw * k, this.nod * k, 0.018 * sin(t * 0.29) * k);
    // Ears: a few beats, then rest. The rim comes after the root.
    const f = this.flap.run(dt, () => { this.beat = 0.85 + 0.35 * random(); this.wide = 0.36 + 0.18 * random(); return (2 + floor(random() * 3)) / this.beat; }), beat = (late, i) => (f * this.wide * (0.5 - 0.5 * cos(2 * PI * this.beat * (this.flap.t - late))) || 0) + 0.035 * sin(t * 0.8 + i - late * 4); u.aFlap.value.set(...[beat(0.02, 0), beat(0.13, 0), beat(0.05, 0.7), beat(0.16, 0.7)].map((v) => v * k));
    const L = rig.trunk?.long ?? 1, s = this.sniff.run(dt, () => 2.6 + 2 * random()); u.aTrunk.value.set((0.08 * sin(t * 0.62) + 0.34 * s * (0.8 + 0.2 * sin(t * 4))) * k * (rig.crowd ? 0 : 1), 0.09 * L * sin(t * 0.67) * k, 0.075 * L * k, t * 1.15);
    const w = this.swish.run(dt, () => 1.6 + 2 * random()), big = min(1, 0.6 / (rig.tail?.long ?? 1)) ** 1.6; /* a fan of feathers sways, a tuft whips */ u.aTail.value.set(0.05 * sin(t * 0.7) * k * big, (0.09 + 0.42 * w) * k * big, (this.wag = (this.wag ?? 0) + dt * (1.1 + 4.2 * w)), 0.03 * w * k);
    if (rig.wings[0] || rig.wings[1]) { const b = this.fly.run(dt, () => 2.4 + 2.4 * random()), beat = (late) => (0.05 * sin(t * 0.9 - late) + b * 0.42 * sin((this.air ?? 0) - late)) * k; this.air = (this.air ?? 0) + dt * (2 + 5 * b); u.aBeat.value.set(beat(0), beat(0.7), 0); }
    this.blink.run(dt, () => 0.24); u.aBlink.value = this.blink.t < 0 ? 0 : k * sin((PI * this.blink.t) / 0.24);
  }
}
