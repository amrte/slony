// The table with the elephant on it: light, camera, handles and pictures.
import { LIFE, LIDS, lifeUniforms } from './alive.js';
import { machine, tones } from './beest.js';
import { starlight } from './starlamp.js';
import { drawn } from './solids.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { STUFF } from './stuff.js';
import { ALL } from './extras.js';
import { Light, lightOf } from './light.js';

export const FINISH = { matt: { roughness: 0.82, metalness: 0, clearcoat: 0 }, glaze: { roughness: 0.35, metalness: 0, clearcoat: 0.6 }, metal: { roughness: 0.32, metalness: 1, clearcoat: 0 } };

/** A see-through stand-in for a shape while it is being moved. */
function standIn(shape) {
  const slab = (points) => new THREE.ExtrudeGeometry(new THREE.Shape(points.map((q) => new THREE.Vector2(...q))), { depth: 2, bevelEnabled: false }).translate(0, 0, -1);
  const round = (n, f) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return f(a, i); });
  const kinds = {
    ball: () => new THREE.SphereGeometry(1, 32, 20), box: () => new THREE.BoxGeometry(2, 2, 2), tube: () => new THREE.CylinderGeometry(1, 1, 2, 40), cone: () => new THREE.ConeGeometry(1, 2, 40),
    ring: () => new THREE.TorusGeometry(1, 0.35, 16, 48).rotateX(Math.PI / 2), pyramid: () => new THREE.ConeGeometry(Math.SQRT2, 2, 4).rotateY(Math.PI / 4), bowl: () => new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    gem: () => new THREE.LatheGeometry([[0, -1], [0.9, -0.1], [0.9, 0.1], [0, 1]].map((q) => new THREE.Vector2(...q)), 6),
    spring: () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * Math.PI * 8; return new THREE.Vector3(Math.cos(a), -1 + i / 48, Math.sin(a)); })), 160, 0.24, 8),
    star: () => slab(round(10, (a, i) => { const r = i % 2 ? 0.46 : 1; return [Math.sin(a) * r, Math.cos(a) * r]; })),
    heart: () => slab(round(40, (a) => [Math.sin(a) ** 3 * 0.92, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17])),
    moon: () => slab([...Array.from({ length: 24 }, (_, i) => { const a = 0.85 + (i / 23) * 4.58; return [Math.cos(a), Math.sin(a)]; }), ...Array.from({ length: 14 }, (_, i) => { const a = -2.0 - (i / 13) * 2.28; return [0.5 + 0.82 * Math.cos(a), 0.82 * Math.sin(a)]; })]),
    gear: () => slab(round(88, (a) => { const r = 0.88 + 0.12 * Math.max(-1, Math.min(1, Math.cos(a * 11) * 2.6)); return [Math.cos(a) * r, Math.sin(a) * r]; })),
    drawn: () => (shape.round ? new THREE.LatheGeometry(shape.points.map((q) => new THREE.Vector2(Math.max(0, q[0]), q[1])), 36) : slab(shape.points)),
  };
  return kinds[shape.kind]();
}

export function geometry(mesh) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(mesh.position, 3));
  g.setIndex(new THREE.BufferAttribute(mesh.index, 1));
  const n = mesh.position.length / 3;
  g.setAttribute('part', new THREE.BufferAttribute(mesh.part ?? new Float32Array(n), 1));
  g.setAttribute('thin', new THREE.BufferAttribute(mesh.thin ? Float32Array.from(mesh.thin) : new Float32Array(n), 1));
  g.setAttribute('normal', new THREE.BufferAttribute(mesh.normal, 3));
  g.setAttribute('tint', new THREE.BufferAttribute(mesh.tint ?? new Float32Array(4 * n).fill(-1), 4));
  g.setAttribute('glow', new THREE.BufferAttribute(mesh.glow ?? new Float32Array(n), 1));
  mesh.mats?.forEach((m, i) => g.addGroup(m.start, m.count, i));
  g.setAttribute('shade', new THREE.BufferAttribute(mesh.shade ?? new Float32Array(n).fill(1), 1));
  return g;
}

function floor(scene) {
  const f = new THREE.Mesh(new THREE.CircleGeometry(40, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 1 }));
  f.receiveShadow = true;
  scene.add(f);
  scene.background = new THREE.Color();
  scene.fog = new THREE.Fog(0xffffff, 14, 40);
  return f;
}
/** Living skin gets creases finer than the model itself. */
function alive(view, doc) { const on = doc.natural !== false && (doc.style === 'natural' || doc.idea?.kind === 'cross'); view.uniforms.living.value = on ? 1 : 0; view.micro.set(...(on ? [62, 62, 62, 0.16] : [0, 0, 0, 0])); }
function paint(scene, material, doc, flat) {
  scene.fog.color.set(doc.paper);
  material.color.set(doc.colour);
  Object.assign(material, FINISH[doc.finish] ?? FINISH.matt);
  if (material.flatShading !== flat) (material.flatShading = flat), (material.needsUpdate = true);
}

const EARS = ALL.indexOf('ears');
/** Adds the highlight, the thin places and the soft shade between parts to the standard surface. */
const shader = (uniforms, micro = [0, 0, 0, 0], own = 0) => (s) => {
  if (uniforms.alive) { // in a dream it moves
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${LIFE}`).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 lively = position; live( lively, objectNormal );').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = lively;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${LIDS}`).replace('#include <color_fragment>', '#include <color_fragment>\nbool lid = lidded( vAt );').replace('#include <lights_physical_fragment>', 'if ( lid ) { diffuseColor.rgb = aLid; roughnessFactor = 0.7; metalnessFactor = 0.0; }\n#include <lights_physical_fragment>');
  }
  Object.assign(s.uniforms, uniforms, { micro: { value: Array.isArray(micro) ? new THREE.Vector4(...micro) : micro }, own: { value: own } });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float part; attribute float thin; attribute float shade; attribute vec4 tint; attribute float glow; varying vec4 vTint; varying float vGlow; varying vec3 vAt; varying vec3 vFace; flat varying float vPart; varying float vThin; varying float vShade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPart = part; vThin = thin; vShade = shade; vTint = tint; vGlow = glow; vAt = position; vFace = normal;');
  s.fragmentShader = `#define CLOSED_BODY\n${s.fragmentShader}`
    .replace('#include <common>', '#include <common>\nuniform float hot; uniform float showThin; flat varying float vPart; varying float vThin; varying float vShade; varying vec4 vTint; varying float vGlow; varying vec3 vAt; varying vec3 vFace; uniform vec4 micro; uniform float own; uniform float living; uniform float through;\nfloat h3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }\nfloat n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }\nfloat grain(vec3 p) { if (living < 0.5) return n3(p); if (vTint.w < 0.008) { vec3 q = p / 62.0; return n3(vec3((q.x + q.y * 0.45) * 38.0, (q.y - q.x * 0.35) * 60.0, q.z * 190.0) + p * vec3(1.6, 0.3, 0.6)); } float a = abs(n3(p) - 0.5) * 2.4, b = abs(n3(p * 1.7 + 9.0) - 0.5) * 2.8; return min(1.0, min(a, b) * 1.6); }')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if (micro.w > 0.0 && (living < 0.5 || (vTint.w > -0.5 && vTint.w < 0.06))) { vec3 p = vAt * micro.xyz; float a = grain(p); vec3 g = vec3(grain(p + vec3(0.6, 0, 0)), grain(p + vec3(0, 0.6, 0)), grain(p + vec3(0, 0, 0.6))) - a; g -= vFace * dot(g, vFace); float near = clamp(1.6 - fwidth(p.x + p.y + p.z) * 0.55, 0.0, 1.0); normal = normalize(normal - mat3(viewMatrix) * g * micro.w * 2.2 * near); }`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vTint.rgb * vGlow * 2.6;')
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (vTint.w > -0.5 && own < 0.5) roughnessFactor = vTint.w > 1.0 ? (vTint.w < 1.2 ? mix(0.3, 0.55, vTint.w * 5.0 - 5.0) : mix(0.55, 0.13, clamp((vTint.w - 1.2) / 0.3, 0.0, 1.0))) : mix(0.86, 0.3, clamp(vTint.w, 0.0, 1.0));')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vTint.w > -0.5) metalnessFactor = clamp(vTint.w, 0.0, 1.0) * (1.0 - clamp(vTint.w * 5.0 - 5.0, 0.0, 1.0)); // up to 1 metal, from 1.2 satin, at 1.5 glass')
    .replace('#include <color_fragment>', `#include <color_fragment>
      if (vTint.w > -0.5) { diffuseColor.rgb = vTint.rgb; if (micro.w > 0.0 && living < 0.5) diffuseColor.rgb *= 1.0 + (n3(vAt * micro.xyz * 0.7) - 0.5) * micro.w * 1.4; }
      float lum = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
      diffuseColor.rgb = mix(diffuseColor.rgb, lum > 0.45 ? diffuseColor.rgb * 0.72 : diffuseColor.rgb + 0.16, step(abs(vPart - hot), 0.5));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.32, 0.02), showThin * smoothstep(0.3, 0.9, vThin));`)
    // A low sun shines through thin skin: the far side of an ear glows
    .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
      #if NUM_DIR_LIGHTS > 0
      if (living > 0.5 && abs(vPart - EARS) < 0.5) { float far = smoothstep(0.08, 0.5, -dot(normalize(mat3(viewMatrix) * vFace), directLight.direction)) * through; reflectedLight.directDiffuse += directLight.color * far * (0.35 + 0.65 * vShade) * diffuseColor.rgb * vec3(0.62, 0.17, 0.08); }
      #endif`.replace('EARS', EARS.toFixed(1)))
    .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= vShade; reflectedLight.indirectSpecular *= mix(vShade, 1.0, 0.25); reflectedLight.directDiffuse *= mix(1.0, vShade, 0.35);');
};

/** Fine grain that is only seen from near, by family. */
const GRAIN = { Glass: [0, 0, 0, 0], Metal: [120, 120, 120, 0.05], Wood: [26, 240, 240, 0.34], Stone: [150, 150, 150, 0.2], Ceramic: [60, 60, 60, 0.02], Plastic: [170, 170, 170, 0.04], Soft: [230, 230, 230, 0.55], Food: [130, 130, 130, 0.12], Alive: [210, 90, 210, 0.35], Strange: [90, 90, 90, 0.03] };
const OWN = { silver: [30, 300, 300, 0.12], rust: [170, 170, 170, 0.7], concrete: [180, 180, 180, 0.6], sandstone: [240, 240, 240, 0.7], moon: [200, 200, 200, 0.25], lava: [150, 150, 150, 0.6], terracotta: [200, 200, 200, 0.4], dragon: [120, 120, 120, 0.06], strawberry: [0, 0, 0, 0], watermelon: [90, 90, 90, 0.05], donut: [90, 90, 90, 0.04], candy: [0, 0, 0, 0], brain: [160, 160, 160, 0.25] };
/** One real material for each thing the elephant is made of. */
function dressed(owner, mesh, base) {
  if (!mesh.mats) return base;
  owner.shelf ??= new Map();
  return mesh.mats.map(({ id, shine }) => {
    if (!id) return base;
    const key = shine === undefined ? id : `${id} ${Math.round(shine * 20)}`;
    if (!owner.shelf.has(key)) {
      const { pbr, of } = STUFF[id], m = new THREE.MeshPhysicalMaterial({ ...pbr, ...(pbr.transmission ? {} : {}) });
      m.onBeforeCompile = shader(owner.uniforms, OWN[id] ?? GRAIN[of], 1);
      m.customProgramCacheKey = () => `stuff${m.flatShading}${owner.uniforms.alive ? ' alive' : ''}`;
      if (shine !== undefined) { const s = Math.round(shine * 20) / 20; m.roughness = Math.max(0.02, 0.95 - 0.93 * s); m.clearcoat = Math.max(0, s * 1.6 - 0.6); m.clearcoatRoughness = 0.3 - 0.25 * s; }
      owner.shelf.set(key, m);
    }
    const m = owner.shelf.get(key), flat = Boolean(mesh.flat);
    if (m.flatShading !== flat) (m.flatShading = flat), (m.needsUpdate = true);
    return m;
  });
}

/** A place for one more elephant, with a skin of its own: a dream shows two of them, one turning into the other. */
export function slot(view) {
  const uniforms = { hot: { value: -1 }, showThin: { value: 0 }, living: { value: 0 }, through: view.sun.through }, micro = new THREE.Vector4(), material = new THREE.MeshPhysicalMaterial(); Object.assign(uniforms, lifeUniforms(THREE)); material.onBeforeCompile = shader(uniforms, micro); material.customProgramCacheKey = () => 'alive';
  const shade = new THREE.MeshDepthMaterial(); shade.onBeforeCompile = (s) => { Object.assign(s.uniforms, uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${LIFE}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 none = vec3( 0.0, 1.0, 0.0 ); live( transformed, none );'); };
  const mesh = new THREE.Mesh(geometry({ position: new Float32Array(9), normal: new Float32Array(9), index: new Uint32Array(3) }), material), me = { uniforms, micro, material, mesh, full: false }; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.visible = false; mesh.customDepthMaterial = shade;
  me.put = (m, doc) => { mesh.geometry.dispose(); mesh.geometry = geometry(m); mesh.geometry.setAttribute('sway', new THREE.BufferAttribute(m.sway ?? new Float32Array((4 * m.position.length) / 3), 4)); uniforms.alive.value = 0; mesh.material = dressed(me, m, material); alive(me, doc); micro.w *= 0.4; /* low moonlight makes every grain large */ paint(view.scene, material, doc, Boolean(m.flat)); };
  me.dispose = () => { mesh.geometry.dispose(); material.dispose(); shade.dispose(); for (const m of me.shelf?.values() ?? []) m.dispose(); }; return me;
}

export class View {
  constructor(canvas) {
    this.canvas = canvas;
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true }));
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.shadowMap.enabled = true;
    r.toneMapping = THREE.NeutralToneMapping;
    this.scene = new THREE.Scene();
    this.ground = floor(this.scene);
    this.sun = new Light(r, this.scene, this.ground);
    this.uniforms = { hot: { value: -1 }, showThin: { value: 0 }, living: { value: 0 }, through: this.sun.through };
    this.micro = new THREE.Vector4();
    this.material = new THREE.MeshPhysicalMaterial({ side: THREE.FrontSide });
    this.material.onBeforeCompile = shader(this.uniforms, this.micro);
    // Even the empty first shape says that it has normals: three.js remembers for good what the first drawing looked like
    this.mesh = new THREE.Mesh(geometry({ position: new Float32Array(9), normal: new Float32Array(9), index: new Uint32Array(3) }), this.material);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);

    this.camera = new THREE.PerspectiveCamera(27, 1, 0.1, 80);
    this.camera.position.set(2.9, 2.5, 6.2);
    this.orbit = new OrbitControls(this.camera, canvas);
    Object.assign(this.orbit, { enableDamping: true, dampingFactor: 0.12, minDistance: 2, maxDistance: 16, maxPolarAngle: 1.53, zoomSpeed: 1.6 });
    this.orbit.target.set(0.35, 0.85, 0);
    this.orbit.addEventListener('change', () => this.draw());

    this.knobs = new THREE.Group();
    this.scene.add(this.knobs);
    const dot = document.createElement('canvas');
    dot.width = dot.height = 64;
    const c = dot.getContext('2d');
    c.fillStyle = '#17130f'; c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(32, 32, 21, 0, 7); c.fill();
    this.dot = new THREE.CanvasTexture(dot);

    // The box of tools around a shape: move, turn, size.
    this.ghost = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.2, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
    this.ghost.visible = false;
    this.scene.add(this.ghost);
    this.gizmo = new TransformControls(this.camera, canvas);
    this.gizmo.setSpace('local');
    this.gizmo.size = 0.75;
    this.gizmo.addEventListener('change', () => this.draw());
    this.gizmo.addEventListener('dragging-changed', (e) => (this.orbit.enabled = !e.value));
    this.scene.add(this.gizmo.getHelper());

    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    this.resize();
    const loop = () => { requestAnimationFrame(loop); if (this.painter) return this.painter(); this.above(); this.orbit.update(); if (this.dirty) (this.dirty = false), this.render(); };
    loop();
  }

  async lightFrom(url) {
    const hdr = await new HDRLoader().loadAsync(url);
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    this.hdr = hdr;
    const p = new THREE.PMREMGenerator(this.renderer);
    this.sun.studio = p.fromEquirectangular(hdr).texture;
    p.dispose();
    this.relight();
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const m = this.margins ?? { left: 0, right: 0, bottom: 0 };
    // Keep the elephant in the free space between the panels.
    this.camera.fov = (this.wideOn || 27) * Math.max(1, Math.min(1.7, 1.25 / ((w * (1 - m.left - m.right)) / (h * (1 - m.bottom)))));
    this.camera.setViewOffset(w, h, ((m.right - m.left) * w) / 2, (m.bottom * h) / 2, w, h);
    this.camera.updateProjectionMatrix();
    this.draw();
  }
  /** Turns a new elephant to its good side and steps back until all of it is in the free space. */
  fit({ lo, hi }, dir = this.sun.now?.sky ? [0.44, 0.1, 1] : [0.44, 0.27, 1]) {
    const c = new THREE.Vector3(...lo).add(new THREE.Vector3(...hi)).multiplyScalar(0.5), way = new THREE.Vector3(...dir).normalize(), q = new THREE.Vector3();
    const m = this.margins ?? { left: 0, right: 0, bottom: 0 }, wide = 1 - m.left - m.right, high = 1 - m.bottom;
    let far = 6;
    this.orbit.target.copy(c);
    for (let round = 0; round < 4; round++) {
      this.camera.position.copy(c).addScaledVector(way, far);
      this.camera.lookAt(c);
      this.camera.updateMatrixWorld();
      // Measured from the middle of the free space, not of the window.
      const x0 = m.left - m.right, y0 = m.bottom;
      let most = 0;
      for (let i = 0; i < 8; i++) { q.set(i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]).project(this.camera); most = Math.max(most, Math.abs(q.x - x0) / wide, Math.abs(q.y - y0) / high); }
      far = Math.min(24, Math.max(3, far * (most / 0.8)));
    }
    this.camera.position.copy(c).addScaledVector(way, far);
    this.orbit.maxDistance = Math.max(16, far * 1.6);
    this.orbit.update();
    this.draw();
  }
  setMargins(m) { this.margins = m; this.resize(); }
  draw() { this.dirty = true; }
  render() {
    for (const k of this.knobs.children) k.scale.setScalar(k.position.distanceTo(this.camera.position) * (k.userData.big ? 0.021 : 0.016) * (this.camera.fov / 27));
    this.renderer.render(this.scene, this.camera);
  }

  show(mesh, doc) {
    this.flow(null); cancelAnimationFrame(this.jig); this.still = null; this.puppet = mesh.puppet ?? null; this.wheels = mesh.wheels ?? this.wheels ?? null;
    this.lamp = mesh.lamp ?? null; this.fold(null); this.card = mesh.card ?? null;
    this.mesh.geometry.dispose();
    this.mesh.geometry = geometry(mesh);
    this.mesh.material = dressed(this, mesh, this.material);
    this.flat = mesh.flat;
    this.sun.around3(this.mesh.geometry, mesh.card || mesh.wheels || mesh.puppet ? 1.4 : 1.12);
    this.paint(doc);
  }
  paint(doc) { this.of = doc; alive(this, doc); paint(this.scene, this.material, doc, Boolean(this.flat)); this.relight(); }
  /** Two walls and the dark room bring their own light. */
  relight() { if (!this.of) return; this.sun.set(lightOf(this.playing || this.skyOn ? null : this.of), this.of.paper, this.skyOn ? 0.14 : 1); this.draw(); }
  highlight(part) { if (this.uniforms.hot.value !== part) (this.uniforms.hot.value = part), this.draw(); }
  showThin(on) { this.uniforms.showThin.value = on ? 1 : 0; this.draw(); }

  setKnobs(list) {
    while (this.knobs.children.length > list.length) this.knobs.children.at(-1).removeFromParent();
    list.forEach((h, i) => {
      let k = this.knobs.children[i];
      if (!k) {
        k = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.dot, depthTest: false, toneMapped: false, sizeAttenuation: true }));
        k.renderOrder = 10;
        this.knobs.add(k);
      }
      k.position.set(...h.p);
      k.material.color.set(h.ring ? '#ffc93c' : '#ffffff');
      k.userData = { big: h.tip || h.part !== 'trunk', handle: h };
    });
    this.draw();
  }

  /** Which part of the finished surface is under the mouse, clothes included. */
  partAt(e) {
    const own = this.mesh?.geometry.attributes.part; if (!own) return -1; const b = this.canvas.getBoundingClientRect(), c = new THREE.Raycaster(); c.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1), this.camera);
    const hit = c.intersectObject(this.mesh, false)[0]; return hit ? own.getX(hit.face.a) : -1;
  }

  /** Mouse place to a ray from the eye. */
  ray(e) {
    const b = this.canvas.getBoundingClientRect();
    const v = new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    const c = new THREE.Raycaster();
    c.setFromCamera(v, this.camera);
    return c.ray;
  }
  /** Where a point of the table is on the screen. */
  screen(p) {
    const b = this.canvas.getBoundingClientRect(), v = new THREE.Vector3(...p).project(this.camera);
    return [b.left + ((v.x + 1) / 2) * b.width, b.top + ((1 - v.y) / 2) * b.height];
  }
  plane(p, kind) {
    const look = this.camera.getWorldDirection(new THREE.Vector3());
    const n = kind === 'floor' ? new THREE.Vector3(0, 1, 0) : kind === 'side' && Math.abs(look.z) > 0.42 ? new THREE.Vector3(0, 0, 1) : look.negate();
    return new THREE.Plane().setFromNormalAndCoplanarPoint(n, new THREE.Vector3(...p));
  }

  setShape(shape, mode) {
    if (!shape) { this.gizmo.detach(); this.ghost.visible = false; return this.draw(); }
    const kind = shape.kind + (shape.points ?? '') + shape.round;
    if (this.ghost.userData.kind !== kind) {
      this.ghost.geometry.dispose();
      this.ghost.geometry = standIn(shape);
      this.ghost.userData.kind = kind;
    }
    this.ghost.material.color.set({ add: '#5bd17a', cut: '#ff5a3c', keep: '#4aa8ff' }[shape.op]);
    this.ghost.position.set(...shape.p);
    this.ghost.rotation.set(...(shape.r ?? [0, 0, 0]));
    this.ghost.scale.set(...shape.s);
    this.ghost.visible = true;
    this.gizmo.setMode(mode);
    if (this.gizmo.object !== this.ghost) this.gizmo.attach(this.ghost);
    this.draw();
  }

  face(c) {
    // What is on the screen now, as a square around the elephant
    const { gizmo, knobs, ghost } = this, helper = gizmo.getHelper(), was = [helper.visible, ghost.visible, knobs.visible]; helper.visible = ghost.visible = knobs.visible = false; this.renderer.render(this.scene, this.camera); [helper.visible, ghost.visible, knobs.visible] = was;
    const { width: W, height: H } = this.canvas, m = this.margins ?? { left: 0, right: 0, bottom: 0 }, w = W * (1 - m.left - m.right), h = H * (1 - m.bottom), a = Math.min(w, h); c.getContext('2d').drawImage(this.canvas, W * m.left + (w - a) / 2, (h - a) / 2, a, a, 0, 0, c.width, c.height); this.draw();
  }
  picture(width = 2400) {
    const { gizmo, knobs, ghost } = this, helper = gizmo.getHelper(), was = [helper.visible, ghost.visible, this.uniforms.hot.value, this.uniforms.showThin.value];
    helper.visible = ghost.visible = knobs.visible = false;
    this.uniforms.hot.value = -1; this.uniforms.showThin.value = 0;
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement, ratio = this.renderer.getPixelRatio();
    this.renderer.setPixelRatio(width / w);
    this.renderer.setSize(w, h, false);
    this.renderer.render(this.scene, this.camera);
    return new Promise((done) => this.canvas.toBlob((b) => {
      [helper.visible, ghost.visible, this.uniforms.hot.value, this.uniforms.showThin.value] = was;
      knobs.visible = true;
      this.renderer.setPixelRatio(ratio);
      this.resize();
      done(b);
    }));
  }

  /** Two walls behind the elephant that show its shadow from the side and from the front. */
  theatre(on) {
    this.stage ??= (() => {
      const g = new THREE.Group(), wall = new THREE.MeshStandardMaterial({ roughness: 1 }), dark = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
      const back = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), wall), left = new THREE.Mesh(new THREE.PlaneGeometry(30, 14).rotateY(Math.PI / 2), wall), a = new THREE.Mesh(this.mesh.geometry, dark), b = new THREE.Mesh(this.mesh.geometry, dark);
      a.scale.z = b.scale.x = 0.0001;
      for (const m of [back, left, a, b]) (m.frustumCulled = false), g.add(m);
      this.scene.add(g);
      return { g, wall, dark, back, left, a, b };
    })();
    const { g, wall, dark, back, left, a, b } = this.stage;
    g.visible = this.playing = on; this.relight();
    if (on) {
      a.geometry = b.geometry = this.mesh.geometry;
      this.mesh.geometry.computeBoundingBox();
      const { min, max } = this.mesh.geometry.boundingBox, z = min.z - 1.1, x = min.x - 1.1;
      back.position.set(0, 7, z); left.position.set(x, 7, 0); a.position.z = z + 0.012; b.position.x = x + 0.012;
      wall.color.copy(this.ground.material.color); dark.color.copy(this.ground.material.color).multiplyScalar(0.16);
      this.walls = { lo: [x, 0, z], hi: [max.x, max.y * 1.05, max.z] };
    }
    this.draw();
  }
  /** Turns by the golden angle, twelve times a second: every elephant steps into the place of the next one. */
  /** Plays an elephant that was worked out for several moments, round and round. null: back to standing still. */
  flow(meshes) {
    clearInterval(this.pulse); this.pulse = 0; if (this.moments) for (const g of this.moments) if (g !== this.mesh.geometry) g.dispose(); this.moments = null; this.flowing = Boolean(meshes); if (!meshes) return;
    this.moments = meshes.map((m) => geometry(m)); this.mesh.geometry.dispose(); this.mesh.material = dressed(this, meshes[0], this.material); let i = 0; const next = () => { if (document.hidden) return; this.mesh.geometry = this.moments[i++ % this.moments.length]; this.draw(); }; next(); this.pulse = setInterval(next, 1000 / 10);
  }
  bloom(on) {
    clearInterval(this.beat); this.beat = 0; this.blooming = on;
    if (on) { const step = Math.PI * (3 - Math.sqrt(5)); this.beat = setInterval(() => { if (!document.hidden) (this.mesh.rotation.y = (this.mesh.rotation.y + step) % (Math.PI * 2)), this.draw(); }, 1000 / 12); }
    else this.mesh.rotation.y = 0;
    this.draw();
  }
  /** A dark room around the lamp: every ray through every hole is followed to the wall or the ceiling. */
  sky(on, lamp, { names = true } = {}) {
    if (this.room) (this.scene.remove(this.room), this.room.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }), (this.room = null));
    this.ground.visible = !on; this.skyOn = on ? lamp : null; this.relight(); const wide = on ? 62 : 0; if (this.wideOn !== wide) { this.wideOn = wide; this.resize(); }
    if (!on) return this.draw();
    const S = 7.5, T = 7.2, g = (this.room = new THREE.Group()), box = new THREE.BoxGeometry(2 * S, T, 2 * S).translate(0, T / 2, 0), shade = new Float32Array(box.attributes.position.count * 3); for (let i = 0; i < shade.length; i += 3) { const y = box.attributes.position.getY(i / 3) / T, n = box.attributes.normal.getY(i / 3), k = n ? 0.9 : 1.15 - 0.4 * y; shade.set([0.012 * k, 0.015 * k, 0.032 * k], i); } box.setAttribute('color', new THREE.BufferAttribute(shade, 3)); g.add(new THREE.Mesh(box, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })));
    const from = new THREE.Vector3(...lamp.from), hit = (d) => { const c = [d[0] > 0 ? (S - from.x) / d[0] : (-S - from.x) / d[0], d[1] > 0 ? (T - from.y) / d[1] : -from.y / d[1], d[2] > 0 ? (S - from.z) / d[2] : (-S - from.z) / d[2]].map((v) => (Number.isFinite(v) ? v : 1e9)), t = Math.min(...c), a = c.indexOf(t), n = [0, 0, 0]; n[a] = -Math.sign(d[a]); return { p: new THREE.Vector3(from.x + d[0] * t, from.y + d[1] * t, from.z + d[2] * t).addScaledVector(new THREE.Vector3(...n), 0.012), n: new THREE.Vector3(...n), t }; };
    const soft = document.createElement('canvas'); soft.width = soft.height = 64; { const x = soft.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(0.35, '#bbb'); q.addColorStop(1, '#000'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); } const haze = new THREE.CanvasTexture(soft), glow = (alpha, map = null) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: alpha, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1), light = new THREE.Color(...lamp.light);
    // A light of some width blurs every edge.
    // Every star twice: its bright spot, and the soft edge that a lamp of some width makes
    const n = lamp.stars.length, disc = new THREE.CircleGeometry(1, 24), core = new THREE.InstancedMesh(disc, glow(1), n), halo = new THREE.InstancedMesh(disc, glow(1, haze), n), c = new THREE.Color(); lamp.stars.forEach(([x, y, z, k, mag, bv, first], i) => { const h = hit([x, y, z]), r = k * h.t, b2 = (lamp.bulb / first) * h.t, sharp = Math.max(0.006, r - b2), full = Math.min(1, r / b2) ** 2; Q.setFromUnitVectors(Z, h.n); core.setMatrixAt(i, M.compose(h.p, Q, V.set(sharp, sharp, sharp))); halo.setMatrixAt(i, M.compose(h.p, Q, V.set(r + b2, r + b2, r + b2))); const b = Math.min(1, 0.5 + 0.16 * (4.6 - mag)); c.setRGB(...starlight(bv)).multiply(light.clone().lerp(new THREE.Color(1, 1, 1), 0.72)).multiplyScalar(b); halo.setColorAt(i, c.multiplyScalar(0.12 + 0.88 * full)); core.setColorAt(i, r > b2 ? c.multiplyScalar(0.75) : c.setScalar(0)); }); g.add(core, halo);
    // The lines are slits, so the width of the light blurs them just like the stars, and the gaps between them close
    const bits = []; for (const [a, b, first] of lamp.lines) { const u = hit(a), v = hit(b); if (!u.n.equals(v.n)) continue; const f = Math.min(1, lamp.bulb / first / 0.02), long = 1 + 0.68 * f; bits.push([u.p, v.p, u.n, ((lamp.thin + lamp.bulb) / first) * u.t, Math.min(1, lamp.thin / lamp.bulb) / long, long]); }
    const bar = document.createElement('canvas'); bar.width = 64; bar.height = 1; { const x = bar.getContext('2d'), q = x.createLinearGradient(0, 0, 64, 0); q.addColorStop(0, '#000'); q.addColorStop(0.32, '#aaa'); q.addColorStop(0.5, '#fff'); q.addColorStop(0.68, '#aaa'); q.addColorStop(1, '#000'); x.fillStyle = q; x.fillRect(0, 0, 64, 1); }
    const line = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), glow(0.75, new THREE.CanvasTexture(bar)), bits.length), warm = light.clone().lerp(new THREE.Color(1, 1, 1), 0.4), along = new THREE.Vector3(), across = new THREE.Vector3(); bits.forEach(([a, b, n, half, full, long], i) => { along.copy(b).sub(a); const l = along.length() || 1e-4; along.divideScalar(l); across.crossVectors(along, n).normalize(); Q.setFromRotationMatrix(M.makeBasis(across, along, n)); line.setMatrixAt(i, M.compose(a.clone().add(b).multiplyScalar(0.5), Q, V.set(2 * half, l * long, 1))); line.setColorAt(i, c.copy(warm).multiplyScalar(full)); }); g.add(line);
    if (names) for (const o of lamp.names) { const h = hit(o.d), k = document.createElement('canvas'), x = k.getContext('2d'); k.width = 512; k.height = 72; x.font = '500 38px "Rubik Variable", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#9fb4e6'; x.fillText(o.name, 256, 38); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(k), transparent: true, opacity: 0.75, fog: false, depthWrite: false, depthTest: false })); s.position.copy(h.p).addScaledVector(h.n, 0.05); s.scale.set(2.2, 0.31, 1); g.add(s); }
    // Light also falls out below, between the legs
    const spill = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), glow(0.5, haze)); spill.material.color.copy(light); spill.scale.setScalar(1.5); spill.position.set(from.x, 0.006, from.z); g.add(spill); this.scene.add(g); this.draw();
  }
  /** The turning circles draw the outline before your eyes: each sits on the rim of the one before it. */
  wheel(on, set) {
    cancelAnimationFrame(this.reel); if (this.cogs) (this.scene.remove(this.cogs), this.cogs.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }), (this.cogs = null)); this.cogOf = on ? set : null; if (!on) return this.draw();
    const g = (this.cogs = new THREE.Group()), { list, z } = set, TAU = Math.PI * 2, at = (t) => { const out = [[list[0][1], list[0][2]]]; for (let i = 1; i < list.length; i++) { const [k, a, b] = list[i], c = Math.cos(TAU * k * t), s = Math.sin(TAU * k * t), p = out[i - 1]; out.push([p[0] + a * c - b * s, p[1] + a * s + b * c]); } return out; };
    const plain = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 }), ring = plain('#ffffff', 0.55), arm = plain('#ffffff', 0.95), ink = plain('#ffd34d', 1), rings = [], arms = [], rod = new THREE.CylinderGeometry(1, 1, 1, 8);
    for (let i = 1; i < list.length; i++) { const r = Math.hypot(list[i][1], list[i][2]), o = r > 0.006 ? new THREE.Mesh(new THREE.TorusGeometry(r, 0.0028, 6, 72), ring) : null, q = new THREE.Mesh(rod, arm); if (o) g.add(o); g.add(q); rings.push(o); arms.push(q); }
    class Path extends THREE.Curve { getPoint(t, v = new THREE.Vector3()) { const p = at(t).at(-1); return v.set(p[0], p[1], z); } }
    const steps = 900, line = new THREE.Mesh(new THREE.TubeGeometry(new Path(), steps, 0.0085, 6, true), ink), pen = new THREE.Mesh(new THREE.SphereGeometry(0.02, 16, 12), ink), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(); line.frustumCulled = false; g.add(line, pen); this.scene.add(g); const began = performance.now();
    this.turnTo = (t) => { const p = at(t); for (let i = 1; i < p.length; i++) { rings[i - 1]?.position.set(p[i - 1][0], p[i - 1][1], z); v.set(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], 0); const l = v.length() || 1e-6, a = arms[i - 1]; a.position.set((p[i][0] + p[i - 1][0]) / 2, (p[i][1] + p[i - 1][1]) / 2, z); a.quaternion.setFromUnitVectors(up, v.divideScalar(l)); const w = Math.max(0.0022, 0.006 * Math.min(1, l * 4)); a.scale.set(w, l, w); } pen.position.set(...p.at(-1), z); line.geometry.setDrawRange(0, Math.floor(t * steps) * 36); this.draw(); };
    const loop = () => { if (this.cogs !== g) return; this.turnTo(Math.min(1, (((performance.now() - began) / 1000) % 13) / 11)); this.reel = requestAnimationFrame(loop); }; loop();
  }
  /** The jointed puppet moves: every part turns about its own joint, never further than the socket lets it. */
  /** A pop-up card opens and closes. All of it hangs on parallelograms, so one slant of the whole model is the whole movement. */
  fold(way) {
    cancelAnimationFrame(this.leaf); const mesh = this.mesh; this.folding = null; mesh.matrixAutoUpdate = true; mesh.updateMatrix(); if (!way || !this.card) return this.draw();
    const { sin, cos } = this.card, open = Math.atan2(sin, cos), shut = 0.045, began = performance.now(), soft = (t) => { const v = Math.min(1, Math.max(0, t)); return v * v * v * (v * (6 * v - 15) + 10); }; this.folding = way; mesh.matrixAutoUpdate = false;
    const loop = () => {
      if (this.folding !== way || this.mesh !== mesh) return; const t = (performance.now() - began) / 1000, u = t % 7.2, s = way === 'once' ? 1 - soft((t - 0.25) / 1.9) : u < 3.6 ? soft((u - 1.6) / 2) : 1 - soft((u - 4.2) / 2.2);
      if (way === 'once' && t > 2.3) return this.fold(null); const a = open + (shut - open) * s; mesh.matrix.set(1, 0, 0, 0, 0, Math.sin(a) / sin, 0, 0, 0, (Math.cos(a) - cos) / sin, 1, 0, 0, 0, 0, 1); mesh.matrixWorldNeedsUpdate = true; this.draw(); this.leaf = requestAnimationFrame(loop);
    }; loop();
  }
  dance(on) {
    cancelAnimationFrame(this.jig); const old = this.still; this.still = null; if (old && old.mesh === this.mesh) { old.pos.array.set(old.p); old.nor.array.set(old.n); old.pos.needsUpdate = old.nor.needsUpdate = true; } if (!on || !this.puppet?.ranges) return this.draw();
    const { joints, ranges } = this.puppet, g = this.mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal; if (ranges.reduce((a, r) => a + r[2], 0) !== pos.count) return;
    const p = pos.array.slice(), n = nor.array.slice(), mesh = this.mesh, M = new Map([[0, new THREE.Matrix4()]]), Q = new THREE.Quaternion(), ax = new THREE.Vector3(), T = new THREE.Matrix4(), side = new THREE.Vector3(0, 0, 1), tall = new THREE.Vector3(0, 1, 0), began = performance.now(); this.still = { mesh, pos, nor, p, n };
    const order = new Map(); { const seen = {}; for (const j of joints) order.set(j.id, (seen[j.kind] = (seen[j.kind] ?? -1) + 1)); }
    this.stride2 = (t) => {
      for (const j of joints) {
        const k = order.get(j.id), top = (j.deg * Math.PI) / 180, full = 0.95 * Math.min(1, 0.02 + t * 0.7); let a, b;
        if (j.kind === 'trunk') (a = Math.sin(t * 2.1 - k * 0.55) * 0.85), (b = Math.cos(t * 1.27 - k * 0.4) * 0.5); else if (j.kind === 'neck') (a = Math.sin(t * 1.4) * 0.6), (b = Math.sin(t * 0.83 + 1) * 0.75); else (a = Math.sin(t * 2.6 + (k % 2 ^ (k >> 1) % 2 ? Math.PI : 0)) * (j.kind === 'knee' ? 0.6 : 0.9)), (b = 0);
        const l = Math.hypot(a, b) || 1e-6; ax.copy(side).multiplyScalar(a / l).addScaledVector(j.kind === 'trunk' && Math.abs(j.a[1]) > 0.7 ? new THREE.Vector3(1, 0, 0) : tall, b / l); Q.setFromAxisAngle(ax, Math.min(1, l) * top * full);
        const m = M.get(j.id) ?? new THREE.Matrix4(); m.copy(M.get(j.from)).multiply(T.makeTranslation(...j.c)).multiply(new THREE.Matrix4().makeRotationFromQuaternion(Q)).multiply(T.makeTranslation(-j.c[0], -j.c[1], -j.c[2])); M.set(j.id, m);
      }
      for (const [id, from, count] of ranges) { const e = M.get(id).elements, P = pos.array, N = nor.array; for (let i = 3 * from; i < 3 * (from + count); i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], u = n[i], v = n[i + 1], w = n[i + 2]; P[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; N[i] = e[0] * u + e[4] * v + e[8] * w; N[i + 1] = e[1] * u + e[5] * v + e[9] * w; N[i + 2] = e[2] * u + e[6] * v + e[10] * w; } }
      pos.needsUpdate = nor.needsUpdate = true; this.draw();
    };
    const loop = () => { if (this.still?.mesh !== mesh || this.mesh !== mesh) return; this.stride2((performance.now() - began) / 1000); this.jig = requestAnimationFrame(loop); }; loop();
  }
  /** The walking machine at work: its tubes are moved one by one, by the same rules that built the solid. */
  walk(on, idea = {}) {
    const rows = Math.round(idea.rows ?? 4), set = idea.set?.beest ?? {}, colours = tones(idea.inks?.beest), pace = 1800 / (0.35 + 1.3 * (set.speed ?? 0.5)) ** 1.4;
    cancelAnimationFrame(this.pace); this.walking = on ? JSON.stringify([rows, set, idea.inks?.beest]) : ''; if (this.troupe) (this.scene.remove(this.troupe), this.troupe.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }), (this.troupe = null)); this.mesh.visible = !on; if (!on) return this.draw();
    const first = machine(0, rows, set), g = (this.troupe = new THREE.Group()), n = first.rods.length, dot = new THREE.SphereGeometry(1, 12, 8), tube = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true), kinds = {}, up = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), M = new THREE.Matrix4();
    first.rods.forEach((q, i) => (kinds[q.tone] ??= []).push(i)); const make = (tone, m) => { const t = colours[tone], glass = t[3] > 1.2; return Object.assign(m, { castShadow: true, receiveShadow: true, frustumCulled: false, material: new THREE.MeshStandardMaterial({ color: new THREE.Color(t[0], t[1], t[2]), roughness: glass ? 0.55 - 1.4 * (t[3] - 1.2) : 0.3, metalness: glass ? 0 : t[3], side: THREE.DoubleSide }) }); };
    const sets = Object.entries(kinds).map(([tone, list]) => { const a = make(tone, new THREE.InstancedMesh(tube, null, list.length)), b = make(tone, new THREE.InstancedMesh(dot, null, 2 * list.length)); g.add(a, b); return { list, a, b }; });
    const flat = first.sails.map((s) => { const grid = []; for (let i = 0; i <= 14; i++) for (let j = 0; j <= 18; j++) grid.push([(i / 14) * s.wide, (-0.52 + (j / 18) * 0.9) * (s.wide / 0.7)]); const inside = ([x, y]) => drawn(s.points, x, y) < 0.045, far = grid.map((q) => !inside(q)); grid.forEach((q) => { for (let k = 0; k < 3; k++) { const d = drawn(s.points, ...q); if (d <= 0) break; const e = 0.002, u = drawn(s.points, q[0] + e, q[1]) - d, v = drawn(s.points, q[0], q[1] + e) - d, l = Math.hypot(u, v) || 1; q[0] -= (u / l) * d; q[1] -= (v / l) * d; } }); const tri = []; for (let i = 0; i < 14; i++) for (let j = 0; j < 18; j++) { const a = i * 19 + j, q = [a, a + 19, a + 20, a + 1]; for (const t of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) if (t.every((k) => !far[k])) tri.push(...t); } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * grid.length), 3)); e.setIndex(tri); const m = make('sail', new THREE.Mesh(e)); g.add(m); return { grid, e }; });
    const pose = (angle) => { const { rods, sails } = machine(angle, rows, set); for (const { list, a, b } of sets) { list.forEach((i, k) => { const q = rods[i]; A.set(...q.a); B.set(...q.b); S.subVectors(B, A); const l = S.length() || 1e-6; Q.setFromUnitVectors(up, S.divideScalar(l)); const r = (q.r + q.r2) / 2; a.setMatrixAt(k, M.compose(S.addVectors(A, B).multiplyScalar(0.5), Q, B.set(r, l, r))); A.set(...q.a); b.setMatrixAt(2 * k, M.compose(A, Q, S.setScalar(q.r))); A.set(...q.b); b.setMatrixAt(2 * k + 1, M.compose(A, Q, S.setScalar(q.r2))); }); a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true; } sails.forEach((s, i) => { const { grid, e } = flat[i], p = e.attributes.position; grid.forEach((q, k) => p.setXYZ(k, ...s.on(q))); p.needsUpdate = true; e.computeVertexNormals(); }); };
    this.scene.add(g); this.stride = pose; const began = performance.now(), loop = () => { if (this.troupe !== g) return; pose(0.9 - (performance.now() - began) / pace); this.draw(); this.pace = requestAnimationFrame(loop); }; loop();
  }
  /** Films what is on the screen for some seconds. */
  async film(seconds) {
    const type = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((t) => window.MediaRecorder?.isTypeSupported(t)); if (!type) return null;
    const r = new MediaRecorder(this.canvas.captureStream(24), { mimeType: type, videoBitsPerSecond: 9e6 }), bits = []; r.ondataavailable = (e) => bits.push(e.data);
    const done = new Promise((f) => (r.onstop = f)); r.start(); await new Promise((f) => setTimeout(f, seconds * 1000)); r.stop(); await done;
    return { blob: new Blob(bits, { type }), ending: type.startsWith('video/mp4') ? 'mp4' : 'webm' };
  }
  /** Stands in the room beside the lamp and looks up. */
  under() { this.camera.position.set(4.6, 1.5, 5.4); this.orbit.target.set(-0.6, 2.5, -0.6); this.orbit.update(); this.draw(); }
  /** One may look up at the elephant, but the eye never goes under the floor. */
  above() { const { target: t } = this.orbit, far = this.camera.position.distanceTo(t); this.orbit.maxPolarAngle = Math.PI / 2 + Math.asin(Math.max(-0.99, Math.min(0.99, (t.y - 0.16) / far))); }
  /** From the other side, low above the ground: the elephant stands before the sun. */
  against(stats) {
    const w = this.sun.uniforms.sunWay.value, a = Math.atan2(w.x, w.z) + Math.PI + 0.16, eye = this.sun.now.high < 15 ? 0.5 : 0.2, mid = (stats.lo[1] + stats.hi[1]) / 2; let up = 0;
    for (let i = 0; i < 4; i++) { this.orbit.maxPolarAngle = 2.2; this.fit(stats, [Math.sin(a), up, Math.cos(a)]); up = Math.min(0.1, (eye - mid) / this.camera.position.distanceTo(this.orbit.target)); } this.above();
  }
  /** Looks from one direction, straight or from the corner. */
  from(way, stats) { this.fit(this.playing && way[0] && way[2] > 0.5 ? this.walls : stats, way); }
}

export class Portraits {
  constructor(size = 240) {
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }));
    r.setSize(size, size, false);
    r.shadowMap.enabled = true;
    r.toneMapping = THREE.NeutralToneMapping;
    this.scene = new THREE.Scene();
    this.ground = floor(this.scene);
    this.sun = new Light(r, this.scene, this.ground, 1024);
    this.material = new THREE.MeshPhysicalMaterial();
    this.uniforms = { hot: { value: -1 }, showThin: { value: 0 }, living: { value: 0 }, through: this.sun.through };
    this.micro = new THREE.Vector4();
    this.material.onBeforeCompile = shader(this.uniforms, this.micro);
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.material);
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.scene.add(this.mesh);
    this.camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
  }
  lightFrom(hdr) { const p = new THREE.PMREMGenerator(this.renderer); this.sun.studio = p.fromEquirectangular(hdr).texture; p.dispose(); }
  take(mesh, doc, canvas, from = [0.52, 0.3, 1], close = null) {
    this.mesh.geometry.dispose();
    this.mesh.geometry = geometry(mesh);
    this.mesh.material = dressed(this, mesh, this.material);
    this.sun.around3(this.mesh.geometry); this.sun.set(lightOf(doc), doc.paper); alive(this, doc); paint(this.scene, this.material, doc, Boolean(mesh.flat));
    const box = new THREE.Box3().setFromBufferAttribute(this.mesh.geometry.attributes.position), c = box.getCenter(new THREE.Vector3());
    const way = new THREE.Vector3(...from).normalize(), corner = new THREE.Vector3();
    let far = box.getSize(corner).length() * 2.4;
    // Step back until every corner is in the picture, with some paper around it.
    for (let round = 0; round < 3; round++) {
      this.camera.position.copy(c).addScaledVector(way, far);
      this.camera.lookAt(c);
      this.camera.updateMatrixWorld();
      let most = 0;
      for (let i = 0; i < 8; i++) { corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).project(this.camera); most = Math.max(most, Math.abs(corner.x), Math.abs(corner.y)); }
      far *= most / 0.9;
    }
    if (close) { this.camera.position.set(...close.at).addScaledVector(way, far * close.far); this.camera.lookAt(...close.at); this.camera.updateMatrixWorld(); }
    this.renderer.render(this.scene, this.camera);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(this.renderer.domElement, 0, 0, canvas.width, canvas.height);
  }
}
