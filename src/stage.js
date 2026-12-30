// The photo studio: a paper backdrop, one large softbox, a studio environment map and a turntable.
// Or outdoors: the same turntable on open ground under a low sun or the moon (creator/light.js).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { installSoftShadows, setRadius, setUpLamp } from './softshadow.js';
import { Light, MOODS, lightOf } from './creator/light.js';

const SAMPLES = 24; // hidden frames averaged into a finished still
const LIGHT_SIZE = 0.62; // usual softbox radius; the elephant is 1 unit tall
const LIGHT_DISTANCE = 4.6;
const LIGHT_ANGLE = 0.42;
const WALL = 0.34; // extra light on the paper behind the elephant
const FADE = 500; // ms, from the live picture to the finished one

/** The lights of the gallery. By day it is the studio: a large softbox from the left. */
export const LIGHTS = { ...MOODS, day: { ...MOODS.day, turn: -51.566, high: 48.701, soft: 0.5 } };

installSoftShadows();

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

/** Darken only the sky light (not the lamp) with occlusion baked into the model. */
function useBakedOcclusion(material) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float _ao;\nvarying float vBakedAo;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBakedAo = _ao;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vBakedAo;')
      .replace(
        '#include <aomap_fragment>',
        `float bakedAo = clamp(vBakedAo, 0.0, 1.0);
         reflectedLight.indirectDiffuse *= bakedAo;
         float aoNV = saturate(dot(geometryNormal, geometryViewDir));
         reflectedLight.indirectSpecular *= saturate(pow(aoNV + bakedAo, exp2(-16.0 * material.roughness - 1.0)) - 1.0 + bakedAo);`,
      );
  };
  material.customProgramCacheKey = () => 'baked-ao';
}

/** Paper or ground that takes the soft shade baked under the elephant. `wash` lights the paper further out and up the wall, so that it stays bright. */
function shaded(material, uniforms, wash = { value: 0 }) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { wash });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFloor;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFloor = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vFloor;\nuniform sampler2D floorAo;\nuniform float floorSize;\nuniform float floorTurn;\nuniform float wash;',
      )
      .replace(
        '#include <aomap_fragment>',
        `float c = cos(floorTurn), s = sin(floorTurn);
         vec2 q = vec2(c * vFloor.x - s * vFloor.z, s * vFloor.x + c * vFloor.z);
         vec2 fuv = q / (2.0 * floorSize) + 0.5;
         float edge = smoothstep(1.0, 0.8, length(q) / floorSize);
         float sky = mix(1.0, texture2D(floorAo, fuv).r, edge * step(vFloor.y, 0.001));
         reflectedLight.indirectDiffuse *= sky;
         reflectedLight.indirectSpecular *= sky;
         reflectedLight.indirectDiffuse += diffuseColor.rgb * wash * smoothstep(1.1, 4.2, length(vFloor.xz) + 0.6 * vFloor.y);`,
      );
  };
  return material;
}

function studioPaper(uniforms, wash) {
  // Flat floor that curves up into a wall, like a paper roll in a studio.
  const profile = [new THREE.Vector2(0.0001, 0)];
  for (let r = 0.5; r <= 5; r += 0.5) profile.push(new THREE.Vector2(r, 0));
  for (let a = 0; a <= 24; a++) {
    const t = (a / 24) * (Math.PI / 2);
    profile.push(new THREE.Vector2(5 + Math.sin(t) * 4, 4 - Math.cos(t) * 4));
  }
  profile.push(new THREE.Vector2(9, 16));
  const material = shaded(new THREE.MeshStandardMaterial({ roughness: 0.92, side: THREE.DoubleSide }), uniforms, wash);
  const geometry = new THREE.LatheGeometry(profile, 128);
  // The viewer always stands on the +z side. Keep the paper flat there, so that a camera far back
  // and close to the floor does not end up behind the curve.
  const p = geometry.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const front = p.getZ(i) / (Math.hypot(p.getX(i), p.getZ(i)) || 1);
    p.setY(i, p.getY(i) * (1 - THREE.MathUtils.smoothstep(front, 0.2, 0.75)));
  }
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

export class Stage {
  constructor(canvas) {
    this.canvas = canvas;
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.BasicShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
    this.turntable = new THREE.Group();
    this.scene.add(this.turntable);

    const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    white.needsUpdate = true;
    this.blankFloor = white;
    this.floor = { floorAo: { value: white }, floorSize: { value: 1 }, floorTurn: { value: 0 } };
    this.wash = { value: 0 };
    this.paper = studioPaper(this.floor, this.wash);
    this.scene.add(this.paper);

    // The softbox is a group of small lamps, all lit in every frame. Together they give the same soft
    // shadow while the elephant turns as the finished still has.
    const touch = matchMedia('(pointer: coarse)').matches;
    const count = touch ? 4 : 8;
    this.lampTarget = new THREE.Object3D();
    this.lampTarget.position.set(0, 0.4, 0);
    this.lamps = Array.from({ length: count }, () => {
      const lamp = new THREE.SpotLight(0xfff3e2, 110 / count, 0, LIGHT_ANGLE, 0.9, 2);
      lamp.castShadow = true;
      lamp.shadow.mapSize.setScalar(touch ? 1024 : 1536);
      lamp.shadow.bias = -0.0002;
      lamp.shadow.normalBias = 0.004;
      lamp.target = this.lampTarget;
      setUpLamp(lamp);
      return lamp;
    });
    this.bounce = new THREE.HemisphereLight(0x000000, 0xffffff, 0.35);
    this.scene.add(...this.lamps, this.lampTarget, this.bounce);

    this.ground = new THREE.Mesh(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), shaded(new THREE.MeshStandardMaterial({ roughness: 1 }), this.floor));
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);
    this.sun = new Light(renderer, this.scene, this.ground, touch ? 1536 : 2048, { grain: 0, near: 0.75, blaze: 2.2, skin: 0.003 });

    this.view = { yaw: 0.55, pitch: 0.16, zoom: 1 };
    this.goal = { ...this.view };
    this.light = lightOf(null, LIGHTS);
    this.colour = '#c3dae4';
    this.lampSize = LIGHT_SIZE;
    this.look = 'colour';
    this.filament = new THREE.MeshPhysicalMaterial({ color: '#d9d4c8', roughness: 0.45, sheen: 0.2 });
    this.clay = new THREE.MeshStandardMaterial({ color: '#b9b2a9', roughness: 0.85 });
    useBakedOcclusion(this.clay);

    this.makeBuffers();
    this.bindInput();
    this.count = 0;
    new ResizeObserver(() => this.resize()).observe(canvas.parentElement);
    this.resize();
    renderer.setAnimationLoop(() => this.tick());
  }

  makeBuffers() {
    const options = { type: THREE.HalfFloatType, samples: 4 };
    this.live = new THREE.WebGLRenderTarget(4, 4, options); // what you see while things move
    this.frame = new THREE.WebGLRenderTarget(4, 4, options); // one hidden sample of the finished still
    // Some phones cannot draw into 32-bit textures; 16-bit is a little noisier but works everywhere.
    const precise = this.renderer.extensions.has('EXT_color_buffer_float');
    const store = { type: precise ? THREE.FloatType : THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    this.sum = [new THREE.WebGLRenderTarget(4, 4, store), new THREE.WebGLRenderTarget(4, 4, store)];
    const vertexShader = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    this.blend = new FullScreenQuad(
      new THREE.ShaderMaterial({
        uniforms: { fresh: { value: null }, old: { value: null }, share: { value: 1 } },
        vertexShader,
        fragmentShader: `varying vec2 vUv; uniform sampler2D fresh, old; uniform float share;
          void main(){ gl_FragColor = mix(texture2D(old, vUv), min(texture2D(fresh, vUv), vec4(40.0)), share); }`,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.show = new FullScreenQuad(
      new THREE.ShaderMaterial({
        uniforms: { live: { value: null }, still: { value: null }, finish: { value: 0 } },
        vertexShader,
        fragmentShader: `varying vec2 vUv; uniform sampler2D live, still; uniform float finish;
          float noise(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
          void main(){
            gl_FragColor = vec4(mix(texture2D(live, vUv).rgb, texture2D(still, vUv).rgb, finish), 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
            gl_FragColor.rgb += (noise(gl_FragCoord.xy) - 0.5) / 255.0; // hides banding on the backdrop
          }`,
        depthTest: false,
        depthWrite: false,
      }),
    );
  }

  async lightFrom(url) {
    const hdr = await new HDRLoader().loadAsync(url);
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.studio = pmrem.fromEquirectangular(hdr).texture;
    hdr.dispose();
    pmrem.dispose();
    this.relight();
  }

  setPaper(colour) {
    this.colour = colour;
    this.relight();
  }

  /** One of LIGHTS, with everything that was changed about it. */
  setLight(light) {
    this.light = light;
    this.relight();
  }

  relight() {
    const L = this.light;
    const outdoors = Boolean(L.sky);
    const colour = L.ground ?? this.colour;
    for (const o of [...this.lamps, this.bounce, this.paper]) o.visible = !outdoors;
    this.ground.visible = this.sun.lamp.visible = outdoors;
    this.scene.background = new THREE.Color(colour);
    if (outdoors) this.sun.set(L, colour);
    else {
      this.sun.dome.visible = false;
      this.paper.material.color.set(colour);
      this.bounce.groundColor.set(colour);
      this.lampSize = LIGHT_SIZE * 6 ** (L.soft - 0.5);
      for (const lamp of this.lamps) {
        lamp.color.set(L.sun);
        lamp.intensity = (110 / this.lamps.length) * 2 ** ((L.strong - 0.5) * 2.6);
      }
      const fill = 2 ** ((0.5 - L.dark) * 3.2);
      this.bounce.intensity = 0.35 * fill;
      this.wash.value = WALL * fill;
      this.scene.environment = this.studio ?? null;
      this.scene.environmentIntensity = 0.75 * fill;
      this.focus();
    }
    this.restart();
  }

  /** The colour of the page around the picture. */
  tone() {
    return this.sun.tone(this.light, this.light.ground ?? this.colour);
  }

  /** The elephant stands before the sun: the light moves behind it, and the eye goes down to the ground. */
  against() {
    this.goal.pitch = -0.035;
    this.goal.zoom = 1;
    // Between the elephant and the edge of the free space, so that no panel hides the sun
    const { left = 0, right = 0 } = this.margins ?? {};
    const free = Math.atan(Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.aspect * (1 - left - right));
    return { turn: 180 - Math.round(THREE.MathUtils.radToDeg(free) * 0.62), high: Math.min(this.light.high, 9) };
  }

  /** Load a view model. Returns false if another elephant was chosen meanwhile. */
  async load(item, onProgress) {
    const ticket = (this.ticket = Symbol(item.id));
    const [gltf, floorAo] = await Promise.all([
      loader.loadAsync(`${item.path}view.glb`, onProgress),
      new THREE.TextureLoader().loadAsync(`${item.path}floor.webp`),
    ]);
    if (ticket !== this.ticket) {
      dispose(gltf.scene);
      floorAo.dispose();
      return false;
    }
    this.clear();
    floorAo.flipY = false;
    this.floor.floorAo.value = floorAo;
    // Models are one unit high. Flat ones, such as a mammoth in the ground, would be too wide for the stage.
    this.shrink = Math.min(1, 2.3 / Math.max(item.info.size[0], item.info.size[1]));
    this.turntable.scale.setScalar(this.shrink);
    this.floor.floorSize.value = item.info.floorSize * this.shrink;
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    gltf.scene.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      const m = o.material;
      m.side = THREE.DoubleSide;
      m.shadowSide = THREE.DoubleSide;
      if (item.material) {
        const { color, ...rest } = item.material;
        if (color) m.color.set(color);
        Object.assign(m, rest);
      }
      for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) if (m[key]) m[key].anisotropy = maxAnisotropy;
      m.aoMap = null; // replaced by occlusion baked from the full shape
      if (o.geometry.attributes._ao) useBakedOcclusion(m);
      o.userData.colour = m;
    });
    this.model = gltf.scene;
    this.turntable.add(this.model);
    this.item = item;
    this.fit();
    this.setLook('colour');
    Object.assign(this.goal, { yaw: item.yaw ?? 0.5, pitch: item.pitch ?? 0.16, zoom: 1 });
    this.view.yaw = this.goal.yaw - 0.5;
    this.view.pitch = this.goal.pitch;
    this.view.zoom = 1;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) this.view.yaw = this.goal.yaw;
    return true;
  }

  async loadPrint(item) {
    if (this.printMesh?.userData.id === item.id) return this.printMesh;
    const gltf = await loader.loadAsync(`${item.path}print.glb`);
    let mesh;
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((o) => o.isMesh && (mesh = o));
    // Bake the decompression scale so exports get plain coordinates (z up, 1 unit tall).
    const source = mesh.geometry.attributes.position;
    const points = new Float32Array(source.count * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < source.count; i++) v.fromBufferAttribute(source, i).applyMatrix4(mesh.matrixWorld).toArray(points, i * 3);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(points, 3));
    geometry.setIndex(mesh.geometry.index);
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    const { max } = geometry.boundingBox;
    dispose(gltf.scene);
    const solid = new THREE.Mesh(geometry, this.filament);
    solid.castShadow = solid.receiveShadow = true;
    solid.rotation.x = -Math.PI / 2;
    solid.position.set(-max.x / 2, 0, max.y / 2);
    solid.userData.id = item.id;
    if (this.printMesh) dispose(this.printMesh);
    this.printMesh = solid;
    return solid;
  }

  async setLook(look) {
    if (!this.model) return;
    this.look = look;
    if (look === 'print') {
      const item = this.item;
      const mesh = await this.loadPrint(item);
      if (this.item !== item || this.look !== 'print') return;
      this.turntable.add(mesh);
      this.model.visible = false;
    } else {
      this.printMesh?.removeFromParent();
      this.model.visible = true;
      this.model.traverse((o) => o.isMesh && (o.material = look === 'clay' ? this.clay : o.userData.colour));
    }
    this.restart();
  }

  clear() {
    this.printMesh?.removeFromParent();
    if (this.printMesh) dispose(this.printMesh);
    this.printMesh = null;
    if (this.model) {
      this.model.traverse((o) => o.isMesh && (o.material = o.userData.colour));
      this.model.removeFromParent();
      dispose(this.model);
    }
    if (this.floor.floorAo.value !== this.blankFloor) this.floor.floorAo.value.dispose();
  }

  fit() {
    // Measured straight on: how the elephant before was turned must not change the distance
    this.turntable.rotation.y = 0;
    this.turntable.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(this.turntable);
    const size = box.getSize(new THREE.Vector3());
    this.reach = Math.hypot(size.x, size.z) / 2;
    this.sun.box.c.set(0, size.y / 2, 0);
    this.sun.box.r = Math.hypot(this.reach, size.y / 2) * 1.04;
    if (this.light.sky) this.sun.aim(this.light);
    this.focus();
    this.restart();
  }

  /** Aim the shadow cameras tightly at the elephant, for crisp detail. */
  focus() {
    const around = Math.min(Math.hypot(this.reach ?? 0.6, 0.62) * 1.08 + this.lampSize * 0.1, LIGHT_DISTANCE * 0.4);
    for (const lamp of this.lamps) lamp.shadow.focus = Math.min(Math.asin(around / LIGHT_DISTANCE) / LIGHT_ANGLE, 1);
  }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement;
    if (!w || !h) return;
    this.sharpness = Math.min(this.sharpness ?? 2, devicePixelRatio);
    this.renderer.setPixelRatio(this.sharpness);
    this.renderer.setSize(w, h, false);
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    for (const t of [this.live, this.frame, ...this.sum]) t.setSize(size.x, size.y);
    this.restart();
  }

  /** Leave room for panels: fractions of the canvas covered on each side. */
  setMargins(margins) {
    this.margins = margins;
    this.restart();
  }

  restart() {
    this.count = 0;
    this.stale = true;
  }

  get finished() {
    return this.count >= SAMPLES;
  }

  bindInput() {
    const pointers = new Map();
    let spread = 0;
    const el = this.canvas;
    el.addEventListener('pointerdown', (e) => {
      el.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      spread = 0;
    });
    const drop = (e) => pointers.delete(e.pointerId);
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);
    el.addEventListener('pointermove', (e) => {
      const last = pointers.get(e.pointerId);
      if (!last) return;
      const dx = e.clientX - last[0];
      const dy = e.clientY - last[1];
      pointers.set(e.pointerId, [e.clientX, e.clientY]);
      if (pointers.size === 1) this.nudge(dx * 0.008, dy * 0.005, 1);
      else {
        const [a, b] = [...pointers.values()];
        const now = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (spread) this.nudge(0, 0, now / spread);
        spread = now;
      }
    });
    el.addEventListener(
      'wheel',
      (e) => {
        // In the stacked phone layout a plain wheel scrolls the page.
        if (!e.ctrlKey && innerWidth < 900 && !this.solo) return;
        e.preventDefault();
        // Mice send big steps, touchpads many small ones, and a pinch (marked with ctrlKey) tiny ones.
        const delta = e.deltaY * [1, 33, 400][e.deltaMode];
        const speed = e.ctrlKey ? 0.014 : Math.abs(delta) < 60 ? 0.006 : 0.0028;
        this.nudge(0, 0, Math.exp(-THREE.MathUtils.clamp(delta * speed, -0.6, 0.6)));
      },
      { passive: false },
    );
    // Safari reports a touchpad pinch in its own way.
    let pinch = 1;
    el.addEventListener('gesturestart', (e) => {
      e.preventDefault();
      pinch = 1;
    });
    el.addEventListener('gesturechange', (e) => {
      e.preventDefault();
      if (pointers.size) return; // fingers on a touchscreen are handled above
      this.nudge(0, 0, (e.scale / pinch) ** 1.4);
      pinch = e.scale;
    });
    el.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: [-0.2, 0, 1], ArrowRight: [0.2, 0, 1], ArrowUp: [0, 0.1, 1], ArrowDown: [0, -0.1, 1], '+': [0, 0, 1.15], '=': [0, 0, 1.15], '-': [0, 0, 1 / 1.15] }[e.key];
      if (!step) return;
      e.preventDefault();
      this.nudge(...step);
    });
  }

  nudge(yaw, pitch, zoom) {
    this.goal.yaw += yaw;
    this.goal.zoom = THREE.MathUtils.clamp(this.goal.zoom * zoom, 0.7, 5);
    this.goal.pitch = THREE.MathUtils.clamp(this.goal.pitch + pitch, this.lowest(this.goal.zoom), 1.25);
  }

  /** Camera distance; never so close that it enters the elephant. */
  distanceAt(zoom) {
    const { base = 6, reach = 0.6 } = this;
    return Math.min(Math.max(base / zoom, reach + 0.35), 8.6);
  }

  /** Height the camera looks at: when zoomed in, the head rather than the belly. */
  aimAt(zoom) {
    return THREE.MathUtils.lerp(0.5, 0.58, THREE.MathUtils.clamp(zoom - 1, 0, 1)) * (this.shrink ?? 1);
  }

  /** Lowest angle: the camera stops just above the floor and looks up from there. */
  lowest(zoom) {
    return -Math.asin(Math.min((this.aimAt(zoom) - 0.05) / this.distanceAt(zoom), 0.9));
  }

  placeCamera() {
    const { width, height } = this.sum[0];
    const m = { left: 0, right: 0, top: 0, bottom: 0, ...this.margins };
    const freeW = 1 - m.left - m.right;
    const freeH = 1 - m.top - m.bottom;
    const aspect = width / height;
    const tan = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const reach = this.reach ?? 0.6;
    const distance = Math.max(0.6 / (tan * freeH), (reach * 1.02) / (tan * aspect * freeW)) + reach * 0.35;
    this.base = Math.min(distance, 8.2);
    const d = this.distanceAt(this.view.zoom);
    const pitch = Math.max(this.view.pitch, this.lowest(this.view.zoom));
    const aim = this.aimAt(this.view.zoom);
    this.camera.aspect = aspect;
    this.camera.position.set(0, aim + Math.sin(pitch) * d, Math.cos(pitch) * d);
    this.camera.lookAt(0, aim, 0);
    this.offset = [((m.right - m.left) / 2) * width, ((m.bottom - m.top) / 2) * height];
  }

  tick() {
    if (this.paused) return;
    const { view, goal } = this;
    let moving = false;
    // Follow the hand at the same speed on fast and slow screens; zoom follows more closely.
    const now = performance.now();
    const frames = Math.min((now - (this.lastMove ?? now - 16)) / 16.7, 6);
    this.lastMove = now;
    for (const key of ['yaw', 'pitch', 'zoom']) {
      const gap = goal[key] - view[key];
      if (Math.abs(gap) > 4e-4) {
        view[key] += gap * (1 - (key === 'zoom' ? 0.62 : 0.84) ** frames);
        moving = true;
      } else view[key] = goal[key];
    }
    if (moving) this.restart();
    if (!this.scene.environment) return;
    this.watchSpeed(moving);
    if (this.stale) {
      // Anything that changed is drawn at once, already with soft shadows.
      this.stale = false;
      this.draw(this.live, 0, false);
      this.present(0);
    } else if (!this.finished && !this.tooSlow) {
      // Refine out of sight. The screen keeps the live picture meanwhile.
      this.sample();
      this.fadeFrom = performance.now();
    } else if (this.finished && this.shown < 1) {
      const t = Math.min((performance.now() - this.fadeFrom) / FADE, 1);
      this.present(t * t * (3 - 2 * t));
    }
  }

  /** On slow graphics, draw fewer pixels, and skip the refinement if it would make the page lag. */
  watchSpeed(moving) {
    const now = performance.now();
    const gap = now - (this.lastTick ?? now);
    this.lastTick = now;
    if (gap > 1000 || document.hidden) return; // loading, or the tab was away
    if (moving) {
      this.pace = (this.pace ?? 16) * 0.85 + gap * 0.15;
      if (this.pace > 40 && this.sharpness > 1) {
        this.sharpness = Math.max(1, this.sharpness - 0.25);
        this.pace = 16;
        this.resize();
      }
    } else if (!this.finished && this.count > 1) {
      this.refinePace = (this.refinePace ?? 16) * 0.7 + gap * 0.3;
      this.tooSlow = this.refinePace > 120;
    }
  }

  /** Render the scene: a live frame, or hidden sample n of the still with its own lamp spots and sub-pixel shift. */
  draw(target, n, still) {
    const { renderer } = this;
    this.turntable.rotation.y = this.view.yaw;
    this.floor.floorTurn.value = this.view.yaw;
    this.placeCamera();

    if (this.light.sky) this.sun.sample(still ? n : 0);
    else this.placeLamps(n, still);

    const { width, height } = this.sum[0];
    const jx = still ? halton(n + 1, 2) - 0.5 : 0;
    const jy = still ? halton(n + 1, 3) - 0.5 : 0;
    this.camera.setViewOffset(width, height, this.offset[0] + jx, this.offset[1] + jy, width, height);
    renderer.setRenderTarget(target);
    renderer.render(this.scene, this.camera);
  }

  /** Spread the small lamps evenly over the round face of the softbox; every hidden sample takes other places. */
  placeLamps(n, still) {
    const { lamps, lampSize } = this;
    const [turn, high] = [this.light.turn, this.light.high].map(THREE.MathUtils.degToRad);
    const dir = new THREE.Vector3(Math.sin(turn) * Math.cos(high), Math.sin(high), Math.cos(turn) * Math.cos(high));
    const side = new THREE.Vector3(0, 1, 0).cross(dir).normalize();
    const up = dir.clone().cross(side);
    const spots = still ? lamps.length * SAMPLES : lamps.length;
    lamps.forEach((lamp, k) => {
      const i = still ? k * SAMPLES + n : k;
      const r = lampSize * Math.sqrt((i + 0.5) / spots);
      const phi = i * 2.399963;
      lamp.position
        .copy(this.lampTarget.position)
        .addScaledVector(dir, LIGHT_DISTANCE)
        .addScaledVector(side, r * Math.cos(phi))
        .addScaledVector(up, r * Math.sin(phi));
      setRadius(lamp, (lampSize * 1.1) / Math.sqrt(still ? 40 : lamps.length), n);
    });
  }

  sample() {
    const { renderer } = this;
    this.draw(this.frame, this.count, true);
    const { uniforms } = this.blend.material;
    uniforms.fresh.value = this.frame.texture;
    uniforms.old.value = this.sum[1].texture;
    uniforms.share.value = 1 / (this.count + 1);
    renderer.setRenderTarget(this.sum[0]);
    this.blend.render(renderer);
    this.sum.reverse();
    this.count++;
  }

  /** Put a picture on screen: 0 is the live one, 1 the finished one. */
  present(finish) {
    const { uniforms } = this.show.material;
    uniforms.live.value = this.live.texture;
    uniforms.still.value = this.sum[1].texture;
    uniforms.finish.value = this.shown = finish;
    this.renderer.setRenderTarget(null);
    this.show.render(this.renderer);
  }

  /** Finish the still right now and return it as a PNG blob. */
  picture(type = 'image/png', quality) {
    Object.assign(this.view, this.goal);
    if (this.stale) this.count = 0;
    this.stale = false;
    while (!this.finished) this.sample();
    this.present(1);
    return new Promise((done) => this.canvas.toBlob(done, type, quality));
  }
}

function halton(i, base) {
  let f = 1;
  let r = 0;
  for (; i > 0; i = Math.floor(i / base)) r += (f /= base) * (i % base);
  return r;
}

function dispose(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    for (const m of [o.material].flat()) for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
  });
}
