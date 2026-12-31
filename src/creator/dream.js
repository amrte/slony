// The dream machine. While you look at one elephant, the next one is made in full quality and every step between the two is worked out.
// Only then does the first turn into the second. They stand in still water, under the moon.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { MOODS } from './light.js';
import { slot } from './view.js';
import { Life } from './alive.js';

const { PI, sin, cos, min, max, abs, exp, tan, hypot, random } = Math, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), soft = (t) => { const v = clamp(t); return v * v * (3 - 2 * v); }, any = (l) => l[Math.floor(random() * l.length)];
const HOLD = 13, CHANGE = 6.5; // seconds
/** It is always night. One moon stands beside and behind the elephants, so low that the water mirrors it. */
const NIGHT = { ...MOODS.moon, mood: 'dream', turn: 212, high: 9.5, power: 3.9, fill: 3.4, glow: 0.42, low: '#3c5a8c', sky: '#141f3f', mist: [10, 30], stars: 1.2, disc: 0.034 }, FIREFLY = '#d8ff9a', KEYS = [[110, 164.81, 196, 246.94, 329.63], [123.47, 185, 220, 277.18, 329.63], [98, 146.83, 196, 246.94, 293.66], [87.31, 130.81, 174.61, 220, 329.63]];
const mix = (a, b, t) => `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;

const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
/** Draws the dream: the mirror in the water, one or two elephants, a glow around everything bright. */
class Painter {
  constructor(view) {
    this.view = view; const half = { type: THREE.HalfFloatType }; this.a = new THREE.WebGLRenderTarget(4, 4, { ...half, samples: 4 }); this.b = new THREE.WebGLRenderTarget(4, 4, { ...half, samples: 4 }); this.water = new THREE.WebGLRenderTarget(4, 4, { ...half, samples: 2 }); this.glow = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: false }));
    const quad = (uniforms, fragmentShader) => new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader, depthTest: false, depthWrite: false }));
    this.blur = quad({ from: { value: null }, step: { value: new THREE.Vector2() }, cut: { value: 0 } }, 'varying vec2 vUv; uniform sampler2D from; uniform vec2 step; uniform float cut; void main() { vec3 s = vec3( 0.0 ); float n = 0.0; for ( int i = -6; i <= 6; i ++ ) { float w = exp( -float( i * i ) / 14.0 ); vec3 c = min( texture2D( from, vUv + step * float( i ) ).rgb, vec3( 6.0 ) ); if ( cut > 0.0 ) c *= smoothstep( cut, cut + 0.5, max( c.r, max( c.g, c.b ) ) ); s += c * w; n += w; } gl_FragColor = vec4( s / n, 1.0 ); }');
    this.show = quad({ one: { value: null }, two: { value: null }, glow: { value: null }, t: { value: 0 }, haze: { value: 0 }, dim: { value: 1 }, wide: { value: 1 } }, `varying vec2 vUv; uniform sampler2D one, two, glow; uniform float t, haze, dim, wide;
      void main() { vec3 c = texture2D( one, vUv ).rgb; if ( t > 0.0 ) c = mix( c, texture2D( two, vUv ).rgb, t ); vec3 g = texture2D( glow, vUv ).rgb; c = mix( c, g, 0.05 + 0.3 * haze ) + g * ( 0.1 + 0.25 * haze ); vec2 q = ( vUv - 0.5 ) * vec2( min( wide, 1.6 ), 1.0 ); c *= ( 1.0 - 0.26 * smoothstep( 0.35, 1.05, length( q ) ) ) * dim; gl_FragColor = vec4( c, 1.0 );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5 ) / 200.0; }`);
    this.eye = new THREE.PerspectiveCamera(); this.size = new THREE.Vector2(); this.fine = 1;
  }
  fit() { const q = this.view.renderer.getDrawingBufferSize(this.size), k = this.fine; if (this.a.width === Math.round(q.x * k) && this.a.height === Math.round(q.y * k)) return; const w = Math.round(q.x * k), h = Math.round(q.y * k); this.a.setSize(w, h); this.b.setSize(w, h); this.water.setSize(max(2, w >> 1), max(2, h >> 1)); for (const g of this.glow) g.setSize(max(2, w >> 2), max(2, h >> 2)); this.show.material.uniforms.wide.value = w / h; }
  /** The world as the water sees it: from an eye as far below as ours is above. */
  mirror() {
    const { view, eye, water } = this, { camera: c, renderer: r, scene, ground } = view, u = view.sun.uniforms, look = c.getWorldDirection(new THREE.Vector3()), p = c.position; eye.position.set(p.x, -p.y, p.z); eye.up.set(0, -1, 0); eye.lookAt(p.x + look.x, -p.y - look.y, p.z + look.z); eye.fov = min(110, c.fov * 1.35); eye.aspect = c.aspect; eye.near = c.near; eye.far = c.far; eye.updateProjectionMatrix(); eye.updateMatrixWorld();
    u.wetMatrix.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse); ground.visible = false; r.setRenderTarget(water); r.render(scene, eye); ground.visible = true; u.wetMap.value = water.texture;
  }
  draw(slots, t, haze, dim) {
    const { view } = this, { renderer: r, scene, camera } = view, only = (i) => slots.forEach((s, k) => { s.mesh.visible = k === i && s.full; }), S = this.show.material.uniforms, B = this.blur.material.uniforms; this.fit();
    only(t < 0.5 ? 0 : 1); this.mirror(); only(0); r.setRenderTarget(this.a); r.render(scene, camera); if (t > 0) only(1), r.setRenderTarget(this.b), r.render(scene, camera);
    const pass = (from, to, x, y, cut) => { B.from.value = from.texture; B.step.value.set(x / to.width, y / to.height); B.cut.value = cut; r.setRenderTarget(to); this.blur.render(r); }; pass(t < 0.5 ? this.a : this.b, this.glow[0], 1.3, 0, 0.55); pass(this.glow[0], this.glow[1], 0, 1.3, 0); pass(this.glow[1], this.glow[0], 2.6, 0, 0); pass(this.glow[0], this.glow[1], 0, 2.6, 0);
    Object.assign(S.one, { value: this.a.texture }); S.two.value = this.b.texture; S.glow.value = this.glow[1].texture; S.t.value = t; S.haze.value = haze; S.dim.value = dim; r.setRenderTarget(null); this.show.render(r);
  }
  dispose() { for (const t of [this.a, this.b, this.water, ...this.glow]) t.dispose(); this.blur.dispose(); this.show.dispose(); }
}

const POINT = (move) => `attribute vec3 to; attribute vec3 tone; attribute vec3 tone2; attribute float own; uniform float t, clock, tall; varying vec3 vTone; varying float vA; void main() { float a = 0.0; vec3 p; ${move} vec4 v = modelViewMatrix * vec4( p, 1.0 ); vA = a; gl_Position = projectionMatrix * v; gl_PointSize = clamp( tall * ( SMALL + BIG * own ) * projectionMatrix[1][1] / -v.z, 1.0, 40.0 ); }`;
const SPOT = 'varying vec3 vTone; varying float vA; uniform float glow; void main() { float d = length( gl_PointCoord - 0.5 ) * 2.0, k = exp( -d * d * 3.5 ) - 0.03; if ( k * vA < 0.004 ) discard; gl_FragColor = vec4( vTone * glow, k * vA ); }';
const cloud = (n, vertex, glow) => { const g = new THREE.BufferGeometry(); for (const [k, m] of [['position', 3], ['to', 3], ['tone', 3], ['tone2', 3], ['own', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * m), m)); for (let i = 0; i < n; i++) g.attributes.own.array[i] = random(); const [small, big] = n > 1000 ? ['0.013', '0.016'] : ['0.006', '0.009']; const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, clock: { value: 0 }, tall: { value: 800 }, glow: { value: glow } }, vertexShader: vertex.replace('SMALL', small).replace('BIG', big), fragmentShader: SPOT, transparent: true, depthWrite: false })); m.frustumCulled = false; return m; };
/** The skin of the first elephant comes off as dust and settles as the second one. */
const dust = () => cloud(9000, POINT('float s = soften( clamp( t * 2.1 - own * 1.1, 0.0, 1.0 ) ), w = sin( s * 3.14159 ); p = mix( position, to, s ); float q = own * 40.0 + clock * 0.35; p += w * vec3( sin( q + p.y * 2.3 ), 0.35 + 0.5 * sin( q * 1.7 ), cos( q * 1.3 + p.x * 2.1 ) ) * ( 0.1 + 0.34 * own ); p.y = max( p.y, 0.01 ); a = w * 0.95; vTone = mix( tone, tone2, s ) * ( 0.75 + 0.9 * own ) + vec3( 0.1, 0.085, 0.06 ) * w;').replace('void main', 'float soften( float v ) { return v * v * ( 3.0 - 2.0 * v ); } void main'), 1.25);
/** Fireflies in the air. */
const motes = () => cloud(230, POINT('p = position + vec3( sin( clock * 0.13 + own * 50.0 ) * 0.5, sin( clock * 0.21 + own * 90.0 ) * 0.28, cos( clock * 0.11 + own * 70.0 ) * 0.5 ); p.y = max( p.y, 0.03 ); a = tone2.x * mix( 1.0, smoothstep( 0.1, 0.9, sin( clock * ( 0.7 + own ) + own * 300.0 ) ), tone2.y ); vTone = tone;'), 1.6);

/** Slow chords, single notes and the sound of water, made in the browser. */
class Sound {
  start() {
    const c = (this.c = new (window.AudioContext ?? window.webkitAudioContext)()), out = (this.out = c.createGain()), low = c.createBiquadFilter(), echo = c.createDelay(2), back = c.createGain(), wet = c.createGain(); out.gain.value = 0; low.type = 'lowpass'; low.frequency.value = 1500; this.bus = c.createGain(); echo.delayTime.value = 0.62; back.gain.value = 0.46; wet.gain.value = 0.5; this.bus.connect(low); low.connect(out); low.connect(echo); echo.connect(back); back.connect(echo); echo.connect(wet); wet.connect(out); out.connect(c.destination); out.gain.linearRampToValueAtTime(0.5, c.currentTime + 3);
    const n = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = n.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * 0.985 + (random() * 2 - 1) * 0.015; d[i] = v * 5 * min(1, i / 4000, (d.length - i) / 4000); } const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = n; s.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.5; g.gain.value = 0.1; s.connect(f); f.connect(g); g.connect(out); s.start(); this.next = 0;
  }
  tone(f, at, long, loud, type = 'sine', rise = 0.02) { const { c } = this, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(loud, at + rise); g.gain.exponentialRampToValueAtTime(0.0004, at + long); o.connect(g); g.connect(this.bus); o.start(at); o.stop(at + long + 0.1); }
  chord() { if (!this.c) return; const at = this.c.currentTime + 0.05; (this.key = any(KEYS.filter((k) => k !== this.key))).slice(0, 4).forEach((f, i) => { for (const d of [0.997, 1.003]) this.tone((f * d) / (i ? 1 : 2), at + i * 0.5, 15, 0.05, i ? 'sine' : 'triangle', 5); }); }
  run() { if (!this.c) return; const s = this.key ?? KEYS[0], at = this.c.currentTime; for (let i = 0; i < 9; i++) this.tone(s[i % 5] * (i > 4 ? 4 : 2), at + i * 0.42 + random() * 0.1, 3.2, 0.035); }
  breathe() { if (!this.c || this.c.currentTime < this.next) return; const s = this.key ?? KEYS[0]; this.tone(any(s) * any([2, 4]), this.c.currentTime + 0.05, 4, 0.03); this.next = this.c.currentTime + 1.6 + random() * 4; }
  stop() { const { c, out } = this; if (!c) return; this.c = null; out.gain.cancelScheduledValues(c.currentTime); out.gain.setValueAtTime(out.gain.value, c.currentTime); out.gain.linearRampToValueAtTime(0, c.currentTime + 0.8); setTimeout(() => c.close(), 1000); }
}

/**
 * ui: view, lane() a new worker, imagine(theme, like, before) a new elephant, frame(a, b, t) what lies between two, title(doc), say(state), dreamt(doc, picture), calm.
 * start is { doc, mesh }: the elephant one falls asleep with.
 */
export class Dream {
  constructor(ui, start, { theme = 'all' } = {}) {
    Object.assign(this, { ui, theme, view: ui.view, alive: true, clock: 0, seen: [start.doc], stay: false, hurry: false, fade: 0, count: 0 }); const { view } = this;
    this.painter = new Painter(view); this.slots = [slot(view), slot(view)]; for (const s of this.slots) view.scene.add(s.mesh); this.dust = dust(); this.motes = motes(); this.dust.visible = false; view.scene.add(this.dust, this.motes); this.lead = new THREE.DirectionalLight('#ffffff', 0); view.scene.add(this.lead, this.lead.target); this.sound = new Sound(); this.push = [0, 0]; this.pull = [0, 0]; this.az = 0.5; this.drops = [0, 1, 2].map(() => new THREE.Vector3(0, 0, -9));
    this.was = { visible: view.mesh.visible, fov: view.camera.fov, orbit: view.orbit.enabled, near: view.camera.near, knobs: view.knobs.visible, position: view.camera.position.clone(), target: view.orbit.target.clone(), margins: view.margins }; view.mesh.visible = false; view.knobs.visible = false; view.orbit.enabled = false; view.camera.near = 0.05; this.lanes = [ui.lane(), ui.lane()];
    this.now = { ...start, ...this.path() }; this.way = this.onward(this.now); const first = this.now; this.show(0, this.now); this.began = 0; this.lanes[0].ask(start.doc, { of: { position: start.mesh.position, index: start.mesh.index, tint: start.mesh.tint }, live: true }).then((m) => { if (m?.rig && this.alive && this.now === first) (start.mesh = first.mesh = { ...first.mesh, sway: m.sway, rig: m.rig }), !this.changing && (this.show(0, first), this.enliven(first)); }).catch(() => {}); this.prepare(); view.painter = () => this.paint(); this.last = performance.now(); view.sun.coarse = 5; ui.say('asleep', this.now);
  }
  /** Where the eye wanders while it looks at one elephant. */
  path() { return { spin: any([-1, 1]) * lerp(0.045, 0.075, random()), high: lerp(0.35, 1.25, random()), high2: lerp(0.3, 1.3, random()) }; }
  /** How far the eye stands beside the face, and which way it has to go so that it never gets to see the back. */
  aside(n = this.now) { const f = n.mesh.rig?.neck?.forward ?? [1, 0, 0], d = this.az - Math.atan2(f[0], f[2]); return Math.atan2(sin(d), cos(d)); }
  onward(n) { const d = this.aside(n); return d > 0.3 ? -1 : d < -0.3 ? 1 : any([-1, 1]); }
  /** Puts an elephant into one of the two places, on the middle of the water. */
  show(i, d) { const s = this.slots[i]; s.put(d.mesh, d.doc); s.full = true; const { lo, hi } = d.mesh.stats ?? {}; d.mid = d.child ? [0, 0] : [(lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2]; s.mesh.position.set(-d.mid[0], 0, -d.mid[1]); if (lo) (d.wide = hypot(hi[0] - lo[0], hi[2] - lo[2]) / 2), (d.tall = hi[1]), (d.long = (hi[0] - lo[0]) / 2); }

  /** Makes the next elephant and every step on the way to it. */
  async prepare() {
    const from = this.now, id = (this.job = Symbol('dream')), here = () => this.alive && this.job === id, [first, second] = this.lanes; this.next = null; this.steps = []; this.stepsDone = false;
    let doc, mesh = null; for (let i = 0; i < 6 && here() && !mesh; i++) { doc = this.ui.imagine(this.theme, this.like ? this.now.doc : null, this.seen); mesh = await first.ask(doc, { cell: 0.0165, mm: 100, parts: true, live: true }).catch(() => null); if (!mesh?.stats || mesh.stats.pieces > 3) mesh = null; } if (!here() || !mesh) return;
    this.next = { doc, mesh, ...this.path() }; this.ready = this.clock;
    // The steps in between, coarse ones first, so that a slow computer still gets an even row
    const row = []; for (let n = 2; n <= 16; n *= 2) for (let i = 1; i < n; i += 2) row.push(i / n); const t0 = performance.now(); let ms = 400;
    for (const t of row) { if (!here() || this.changing) break; if (this.steps.length >= 7 && performance.now() - t0 + ms > 17000) break; const d = this.ui.frame(from.doc, doc, t), at = performance.now(), m = await second.ask(d, { cell: 0.031, parts: false }).catch(() => null); ms = performance.now() - at; if (!here() || this.changing) break; if (m?.stats) this.steps.push({ t, doc: d, mesh: m, child: true }); if (ms > 6000 && this.steps.length > 2) break; } if (here()) this.stepsDone = true;
  }
  /** From now on it moves. A finer picture of the same elephant goes on with the same movement. */
  enliven(n) { const { rig } = n.mesh, { uniforms } = this.slots[0]; if (!rig) return; if (n.life) Object.assign(n.life, { rig, u: uniforms }), n.life.apply(); else (n.life = new Life(rig, uniforms)), (n.woke = this.clock); }
  /** Before it turns into another one it comes to rest. */
  live(dt, u) {
    const n = this.now, s = this.slots.find((q) => q.mesh.geometry.attributes.position.array === n.mesh.position), k = soft((this.clock - (n.woke ?? 0)) / 2.5) * (this.changing ? 1 - soft(u / 0.2) : 1) * (this.ui.calm ? 0 : 1); if (!n.life || !s) return; if (n.life.u !== s.uniforms) (n.life.u = s.uniforms), n.life.apply();
    const p = this.view.camera.position; n.life.step(dt, k, [p.x + n.mid[0], p.y, p.z + n.mid[1]], this.changing ? 0 : 0.75);
  }
  /** While it stands there: once more, as fine as it can be. */
  async refine() {
    const n = this.now; if (n.fine || (n.mesh.ms ?? 0) > 7000 || !n.fresh) return; n.fine = true; const m = await this.lanes[0].ask(n.doc, { cell: 0.0112, mm: 100, parts: true, live: true }).catch(() => null); if (this.alive && this.now === n && !this.changing && m?.stats) (n.mesh = m), this.show(0, n), this.enliven(n);
  }
  scatter(a, b) {
    const g = this.dust.geometry.attributes, n = g.own.count, fill = (d, at, tone) => { const p = d.mesh.position, c = d.mesh.tint, own = new THREE.Color(d.doc.colour ?? '#ffffff'), m = p.length / 3; for (let i = 0; i < n; i++) { const k = Math.floor(random() * m); at.array.set([p[3 * k] - d.mid[0], p[3 * k + 1], p[3 * k + 2] - d.mid[1]], 3 * i); tone.array.set(c && c[4 * k + 3] > -0.5 ? [c[4 * k], c[4 * k + 1], c[4 * k + 2]] : [own.r, own.g, own.b], 3 * i); } at.needsUpdate = tone.needsUpdate = true; }; fill(a, g.position, g.tone); fill(b, g.to, g.tone2);
  }
  change() {
    const a = this.now, b = this.next; this.way = this.onward(b); const { lo, hi } = b.mesh.stats; b.mid = [(lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2]; b.wide = hypot(hi[0] - lo[0], hi[2] - lo[2]) / 2; b.tall = hi[1]; b.long = (hi[0] - lo[0]) / 2;
    this.row = [{ ...a, t: 0 }, ...this.steps.sort((x, y) => x.t - y.t), { ...b, t: 1 }]; this.at = -1; this.changing = { a, b, from: this.clock, long: CHANGE * (this.ui.calm ? 1.4 : 1) }; this.scatter(a, b); this.dust.visible = !this.ui.calm; this.hurry = false; this.like = false; this.sound.run(); this.ui.say('changing', b);
  }
  settle() {
    const { b } = this.changing; this.changing = null; this.now = { ...b, fresh: true }; this.show(0, this.now); this.enliven(this.now); this.slots[1].full = false; this.dust.visible = false; this.began = this.clock; this.row = null; this.count++; this.seen = [b.doc, ...this.seen].slice(0, 12); this.photo = 0; this.sound.chord(); this.ui.say('sharp', this.now);
    // For a whole night of dreaming: fresh workers now and then, so that nothing piles up
    if (this.count % 12 === 0) { for (const l of this.lanes) l.worker?.terminate(); this.lanes = [this.ui.lane(), this.ui.lane()]; }
    this.refine(); this.prepare();
  }
  /** Which two steps are to be seen now, and how much of the second. */
  step(u) {
    // Quickly through the middle, where the shape is neither the one nor the other
    const v = clamp(u), e = v * v * v * (v * (6 * v - 15) + 10), r = this.row; let i = 0; while (i < r.length - 2 && r[i + 1].t <= e) i++;
    if (i !== this.at) { const fresh = this.at >= 0 && i === this.at + 1; if (fresh) { this.slots.reverse(); this.show(1, r[i + 1]); } else this.show(0, r[i]), this.show(1, r[i + 1]); this.at = i; }
    return soft((e - r[i].t) / (r[i + 1].t - r[i].t || 1));
  }
  eye(dt, u) {
    const { camera } = this.view, n = this.now, m = this.changing?.b ?? n, k = this.changing ? soft(u) : 0, t = this.clock - this.began, of = (key) => lerp(n[key] ?? 1, m[key] ?? 1, k), slow = this.ui.calm ? 0.25 : 1; { // It goes to and fro in front of the elephant. Whoever pushes it behind sees the back for a moment, then it comes round again
      const side = this.aside(m), over = side - clamp(side, -1.05, 1.05); if (abs(side) > 1.05) this.way = -Math.sign(side); this.pace2 = lerp(this.pace2 ?? 0, this.way * abs(lerp(n.spin, m.spin, k)) * slow, 1 - exp(-dt * 0.8)); this.az += dt * (this.pace2 - clamp(over * 0.5, -0.5, 0.5)) + this.push[0] * dt; }
    this.push = this.push.map((v) => v * exp(-dt * 2.2)); this.lift = clamp((this.lift ?? 0) + this.push[1] * dt, -0.6, 1.4);
    const f = tan((camera.fov * PI) / 360), tall = of('tall'), wide = of('wide'), high = clamp(lerp(of('high'), of('high2'), soft(t / 14)) + this.lift, 0.16, 3.4), aim = new THREE.Vector3(0, tall * 0.47, 0), a = this.az + this.pull[0] * 0.14;
    // As far away as it takes to see all of it, the tip of the trunk and the last feather too
    const dots = (n) => { const p = n.mesh.position, m = p.length / 3; return n.dots ??= Array.from({ length: 500 }, (_, i) => { const v = 3 * Math.floor((i / 500) * m); return [p[v] - n.mid[0], p[v + 1], p[v + 2] - n.mid[1]]; }); };
    const fit = (n) => { let D = 1.2; for (let i = 0; i < 2; i++) { const e = [sin(a) * D, high + this.pull[1] * 0.18 - aim.y, cos(a) * D], l = hypot(...e), w = e.map((v) => v / l), side = [cos(a), 0, -sin(a)]; D = 1; for (const q of dots(n)) { const y = q[1] - aim.y, on = q[0] * w[0] + y * w[1] + q[2] * w[2], h = -(q[0] * w[0] + q[2] * w[2]) * w[1] / (hypot(w[0], w[2]) || 1) + y * hypot(w[0], w[2]), b = abs(q[0] * side[0] + q[2] * side[2]); D = max(D, on + (h > 0 ? h / 0.74 : -h / 0.72) / f, on + b / (0.84 * f * camera.aspect)); } } return D * (n.mesh.rig?.wings.some(Boolean) ? 1.14 : 1); }; // room for wings to beat
    const near = max(lerp(fit(n), this.changing ? fit(m) : 0, k) * (this.zoom ?? 1), wide * 0.8 + 0.5);
    camera.position.set(aim.x + sin(a) * near, high + this.pull[1] * 0.18, aim.z + cos(a) * near); camera.lookAt(aim); camera.updateMatrixWorld();
  }
  paint() {
    const { view, painter } = this, { camera, renderer } = view, time = performance.now(), gone = (time - this.last) / 1000, dt = min(0.1, gone); this.last = time; this.clock += min(gone, 0.5); const c = this.clock, u = this.changing ? (c - this.changing.from) / this.changing.long : 0;
    // On slow graphics with fewer points rather than with fewer pictures
    this.pace = lerp(this.pace ?? 0.02, gone, 0.08); if (this.pace > 0.055 && painter.fine > 0.5 && c > 3 && gone < 0.5) (painter.fine = max(0.5, painter.fine - 0.17)), (this.pace = 0.03);
    if (this.changing && u >= 1) return this.settle(), this.paint(); const held = c - this.began, steps = this.steps?.length ?? 0;
    if (!this.changing && this.next && !this.stay && (steps >= 7 || this.stepsDone || c - this.ready > 20) && (held > (this.count ? HOLD : 5) || (this.hurry && held > 1.5))) this.change();
    const t = this.changing ? this.step(clamp((c - this.changing.from) / this.changing.long)) : 0, w = this.changing ? clamp((c - this.changing.from) / this.changing.long) : 0, haze = sin(w * PI) ** 1.5;
    camera.fov = camera.aspect < 0.8 ? 42 : 33; { const { clientWidth: W, clientHeight: H } = view.canvas; camera.setViewOffset(W, H, 0, H * 0.055, W, H); } this.eye(dt, w); this.live(dt, w); const paper = mix(this.now.doc.paper ?? '#c3dae4', this.changing?.b.doc.paper ?? this.now.doc.paper ?? '#c3dae4', w);
    this.fade = min(1, this.fade + dt / 2.5); const U = view.sun.uniforms; view.sun.around3(this.slots[0].mesh.geometry, 1.25, this.slots[0].mesh.position); view.sun.set(NIGHT, paper); U.wet.value = soft(this.fade * 1.2); U.clock.value = c; U.drops.value = this.drops; if (random() < dt * 0.35) { const d = this.drops[(this.drop = ((this.drop ?? 0) + 1) % 3)], r = 0.7 + random() * 1.6, q = random() * 7; d.set(sin(q) * r, cos(q) * r, c); }
    const M = this.motes.geometry.attributes; if (!this.motes.userData.made) { this.motes.userData.made = true; const k = new THREE.Color(FIREFLY); for (let i = 0; i < M.own.count; i++) { const q = random() * 7, r = 0.8 + random() * 3.6; M.position.array.set([sin(q) * r, 0.08 + random() ** 1.6 * 2.6, cos(q) * r], 3 * i); M.tone.array.set([k.r, k.g, k.b], 3 * i); M.tone2.array.set([1, 1, 0], 3 * i); } M.position.needsUpdate = M.tone.needsUpdate = M.tone2.needsUpdate = true; }
    // A quiet light beside the eye, so that one always sees the skin, also against the sun
    const side = this.az + 0.62; this.lead.color.set('#e4eaff'); this.lead.intensity = 3.6 * soft(this.fade); this.lead.position.set(sin(side) * 6, 3.4, cos(side) * 6);
    for (const p of [this.dust, this.motes]) { const m = p.material.uniforms; m.t.value = w; m.clock.value = c; m.tall.value = painter.a.height; } view.sun.dome.visible = true; painter.draw(this.slots, t, haze, soft(this.fade * 1.6)); renderer.setRenderTarget(null); if (this.sound.c) this.sound.breathe();
    // One picture for the diary, when it has just come close
    if (!this.changing && this.count && !this.photo && held > 1.2) (this.photo = 1), this.ui.dreamt(this.now, view.canvas); if (!this.changing && !this.next !== this.waiting) (this.waiting = !this.next), this.ui.say(this.next ? 'ready' : 'making', this.now);
  }
  turn(x, y) { this.push = [clamp(this.push[0] - x * 0.02, -2.2, 2.2), clamp(this.push[1] + y * 0.012, -2, 2)]; }
  closer(k) { this.zoom = clamp((this.zoom ?? 1) * k, 0.55, 1.5); }
  /** What would be caught now. */
  get caught() { const c = this.changing; return c && (this.clock - c.from) / c.long > 0.5 ? c.b.doc : this.now.doc; }
  wake() {
    this.alive = false; const { view } = this; for (const l of this.lanes) l.worker?.terminate(); this.sound.stop(); view.painter = null; view.sun.coarse = 1; view.sun.uniforms.wet.value = 0; for (const s of this.slots) view.scene.remove(s.mesh), s.dispose(); view.scene.remove(this.dust, this.motes, this.lead, this.lead.target); for (const p of [this.dust, this.motes]) p.geometry.dispose(), p.material.dispose(); this.painter.dispose();
    view.mesh.visible = this.was.visible; view.knobs.visible = this.was.knobs; view.orbit.enabled = this.was.orbit; view.camera.near = this.was.near; view.camera.position.copy(this.was.position); view.orbit.target.copy(this.was.target); view.sun.around3(view.mesh.geometry); view.setMargins(this.was.margins); view.relight();
  }
}
