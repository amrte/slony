// The light on the table: a lamp as large and as low as you like, the sky around it, and shadows that are crisp at the feet and soft far away.
import * as THREE from 'three';
import { installSoftShadows, setSunRadius } from '../softshadow.js';

/** turn: 0 from your side, 90 from the front of the elephant, 180 from behind. high: degrees above the ground. The rest from 0 to 1. */
export const MOODS = {
  day: { name: 'Daylight', turn: 37, high: 49, soft: 0.52, strong: 0.5, dark: 0.5, sun: '#fff3e2', power: 2.3, fill: 0.8 },
  morning: { name: 'Early morning', turn: -58, high: 16, soft: 0.62, strong: 0.5, dark: 0.5, sun: '#ffdcb8', sky: '#9fc0d8', power: 3.0, fill: 1.0, low: '#f4dfcd', glow: 0.5, mist: [6, 20], earth: 0.3, through: 0.5 },
  evening: { name: 'Evening sun', turn: -28, high: 11, soft: 0.5, strong: 0.5, dark: 0.5, sun: '#ffb870', sky: '#5d6296', power: 4.4, fill: 1.15, low: '#eda981', glow: 0.8, mist: [9, 27], earth: 0.55, soil: '#edc58c', through: 1 },
  moon: { name: 'Moonlight', turn: -52, high: 16, soft: 0.5, strong: 0.5, dark: 0.5, sun: '#c3d6ff', sky: '#1b2847', power: 3.7, fill: 2.9, low: '#34507f', glow: 0.35, mist: [9, 27], earth: 0.55, stars: 1, through: 0.12 },
};
const HEX = /^#[0-9a-f]{6}$/i, { min, max, sin, cos, tan, PI } = Math, num = (v, a, b, plain) => (Number.isFinite(v) ? min(b, max(a, v)) : plain);
/** Everything about the light of an elephant, with what its mood brings where nothing was changed. */
export function lightOf(doc, moods = MOODS) {
  const own = doc?.light ?? {}, id = Object.hasOwn(moods, own.mood ?? '') ? own.mood : 'day', m = moods[id];
  return { ...m, mood: id, turn: num(own.turn, -180, 180, m.turn), high: num(own.high, 3, 85, m.high), ...Object.fromEntries(['soft', 'strong', 'dark'].map((k) => [k, num(own[k], 0, 1, m[k])])), sun: HEX.test(own.sun) ? own.sun : m.sun, sky: m.sky && HEX.test(own.sky) ? own.sky : m.sky, ...(HEX.test(own.ground) ? { ground: own.ground } : {}) };
}
/** Only what differs from the mood is kept. */
export function tidyLight(own, moods = MOODS) {
  if (!own || typeof own !== 'object') return undefined; const all = lightOf({ light: own }, moods), m = moods[all.mood], out = {}; if (all.mood !== 'day') out.mood = all.mood;
  for (const k of ['turn', 'high', 'soft', 'strong', 'dark', 'sun', 'sky', 'ground']) if (all[k] !== m[k]) out[k] = all[k]; return Object.keys(out).length ? out : undefined;
}

const SKY = /* glsl */ `
  uniform vec3 skyHigh, skyLow, skySun, sunWay; uniform vec4 skyKind; // glow, stars, half the width of the disc, day
  float speck( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
  vec3 skyAt( vec3 d, float fine ) {
    if ( skyKind.w > 0.5 ) return skyLow;
    float h = max( d.y, 0.0 ), c = dot( d, sunWay ), flatWay = dot( normalize( d.xz + 1e-5 ), normalize( sunWay.xz + 1e-5 ) );
    vec3 s = mix( skyLow, skyHigh, 1.0 - exp( -h * 4.2 ) );
    s = mix( s, mix( skyHigh, skyLow, 0.35 ), ( 0.5 - 0.5 * flatWay ) * 0.6 * exp( -h * 2.0 ) ); // away from the sun it is already night
    s += skySun * skyKind.x * ( 0.34 * exp( ( c - 1.0 ) * 9.0 ) + 0.5 * exp( ( c - 1.0 ) * 90.0 ) );
    if ( fine > 0.5 && d.y > -0.004 ) {
      float a = acos( clamp( c, -1.0, 1.0 ) ); vec3 disc = max( mix( skySun, vec3( 1.0, 0.95, 0.82 ), 0.62 ), min( s * 1.25, vec3( 1.0 ) ) );
      if ( skyKind.y > 0.6 ) { vec2 q = vec2( dot( d.xz, vec2( -sunWay.z, sunWay.x ) ), d.y - sunWay.y ) * 70.0; disc *= 1.0 - 0.2 * smoothstep( 0.1, 0.9, sin( q.x * 1.3 + 0.7 ) * sin( q.y * 1.6 + 1.2 ) + 0.45 * sin( q.x * 3.1 + q.y * 2.3 ) + 0.1 ); }
      s = mix( s, disc * BLAZE, smoothstep( skyKind.z + 0.004, skyKind.z - 0.003, a ) );
      if ( skyKind.y > 0.0 ) { vec3 q = d * 70.0, cell = floor( q ), f = fract( q ) - 0.5; float k = speck( cell ); vec3 j = vec3( speck( cell + 7.1 ), speck( cell + 3.7 ), speck( cell + 9.3 ) ) - 0.5; s += skyKind.y * step( 0.955, k ) * smoothstep( 0.11, 0.02, length( f - j * 0.6 ) ) * ( 0.35 + 0.65 * pow( fract( k * 991.0 ), 2.0 ) ) * smoothstep( 0.02, 0.22, d.y ) * vec3( 0.9, 0.95, 1.0 ); }
    }
    return s;
  }`;

// Still water, for dreams: it mirrors what stands in it, small waves pass over it, and now and then a drop falls
const WATER = /* glsl */ `
  vec3 water( vec3 ground ) {
    vec3 eye = vGround - cameraPosition; float far = length( eye ); vec2 q = vGround.xz, n = vec2( 0.0 );
    for ( int i = 0; i < 4; i ++ ) { float a = float( i ) * 1.9 + 0.4, f = 3.1 + float( i ) * 2.7; vec2 d = vec2( cos( a ), sin( a ) ); n += d * cos( dot( q, d ) * f + clock * ( 0.55 + 0.21 * float( i ) ) + float( i ) ) * 0.25; }
    n *= 0.35;
    for ( int i = 0; i < 3; i ++ ) { vec2 v = q - drops[ i ].xy; float r = length( v ), age = clock - drops[ i ].z, w = r - age * 0.42; n += v / max( r, 0.05 ) * sin( w * 34.0 ) * exp( -w * w * 90.0 ) * exp( -age * 0.75 ) * 2.4; }
    vec4 m = wetMatrix * vec4( vGround, 1.0 ); vec2 uv = m.xy / m.w + n * 0.011 / ( 0.4 + 0.12 * far );
    float f = pow( 1.0 - clamp( -eye.y / far, 0.0, 1.0 ), 2.4 );
    return mix( ground * ( 1.0 - 0.4 * wet ), texture2D( wetMap, clamp( uv, 0.002, 0.998 ) ).rgb, wet * mix( 0.52, 0.95, f ) );
  }`;

/** The lamp, the sky and the ground of one scene. */
export class Light {
  constructor(renderer, scene, ground, size = 2048, { grain = 1, near = 1, blaze = 1, skin = 0.03 } = {}) {
    installSoftShadows(); this.near = near; this.turn = 0; this.coarse = 1; renderer.shadowMap.type = THREE.BasicShadowMap; Object.assign(this, { renderer, scene, ground });
    const lamp = (this.lamp = new THREE.DirectionalLight(0xffffff, 1)); lamp.castShadow = true; lamp.shadow.mapSize.set(size, size); lamp.shadow.bias = -0.0002; lamp.shadow.normalBias = skin; /* the ground takes none of it, so that shadows begin right at the feet */ scene.add(lamp, lamp.target);
    const u = (this.uniforms = { skyHigh: { value: new THREE.Color() }, skyLow: { value: new THREE.Color() }, skySun: { value: new THREE.Color() }, sunWay: { value: new THREE.Vector3(0, 1, 0) }, skyKind: { value: new THREE.Vector4() }, mist: { value: new THREE.Vector2(14, 40) }, wet: { value: 0 }, wetMap: { value: null }, wetMatrix: { value: new THREE.Matrix4() }, clock: { value: 0 }, drops: { value: [0, 1, 2].map(() => new THREE.Vector3(0, 0, -9)) } }); this.through = { value: 0.6 };
    const dome = (fine) => new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: fine, toneMapped: false, uniforms: u,
      vertexShader: 'varying vec3 way; void main() { way = position; vec4 p = projectionMatrix * mat4( mat3( modelViewMatrix ) ) * vec4( position, 1.0 ); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 way;${SKY.replace('BLAZE', blaze.toFixed(1))}\nvoid main() { gl_FragColor = vec4( skyAt( normalize( way ), ${fine ? '1.0' : '0.0'} ), 1.0 );\n#include <colorspace_fragment>\n${fine ? `gl_FragColor.rgb += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5 ) * ${(grain / 200).toFixed(5)};` : ''} }` }));
    this.dome = dome(true); this.dome.frustumCulled = false; this.dome.renderOrder = -5; this.dome.visible = false; scene.add(this.dome); this.around = new THREE.Scene(); const d = dome(false); d.frustumCulled = false; this.around.add(d); this.floorGlow = new THREE.Mesh(new THREE.CircleGeometry(30, 32).rotateX(-PI / 2).translate(0, -1.2, 0), new THREE.MeshBasicMaterial({ toneMapped: false })); this.around.add(this.floorGlow);
    // The ground goes over into the sky that stands behind it
    ground.material.fog = false; const before = ground.material.onBeforeCompile; ground.material.onBeforeCompile = (s) => { before?.call(ground.material, s); Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGround;').replace('#include <shadowmap_vertex>', THREE.ShaderChunk.shadowmap_vertex.replace('directionalLightShadows[ i ].shadowNormalBias', '0.0015')).replace('#include <project_vertex>', '#include <project_vertex>\nvGround = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vGround; uniform vec2 mist; uniform float wet, clock; uniform sampler2D wetMap; uniform mat4 wetMatrix; uniform vec3 drops[ 3 ];${SKY.replace('BLAZE', '1.0')}
${WATER}`).replace('#include <fog_fragment>', '#include <fog_fragment>\nif ( wet > 0.001 ) gl_FragColor.rgb = water( gl_FragColor.rgb );\n{ vec3 w = vGround - cameraPosition; float l = length( w ); w /= l; w.y = 0.0; gl_FragColor = mix( gl_FragColor, linearToOutputTexel( vec4( skyAt( normalize( w ), 0.0 ), 1.0 ) ), smoothstep( mist.x, mist.y, l ) ); }'); };
    this.box = { c: new THREE.Vector3(0.3, 1, 0), r: 2.2 }; this.studio = null; this.key = '';
  }
  /** The lamp shines on this shape only, so its shadow is as fine as it can be. */
  around3(geometry, more = 1.12, moved = null) { if (!geometry.boundingSphere) geometry.computeBoundingSphere(); const s = geometry.boundingSphere; if (s && s.radius > 0) { this.box.c.copy(s.center); if (moved) this.box.c.add(moved); this.box.r = s.radius * more; } if (this.now) this.aim(this.now); }
  aim(L) {
    const a = (L.turn * PI) / 180, h = (L.high * PI) / 180, way = this.uniforms.sunWay.value.set(sin(a) * cos(h), sin(h), cos(a) * cos(h)), { c, r } = this.box, { shadow } = this.lamp, cam = shadow.camera, range = 2 * r + 0.2;
    this.lamp.position.copy(c).addScaledVector(way, r + 0.1); this.lamp.target.position.copy(c); this.lamp.target.updateMatrixWorld(); Object.assign(cam, { left: -r, right: r, top: r, bottom: -r, near: 0, far: range }); cam.updateProjectionMatrix(); shadow.needsUpdate = true;
    this.blur = (tan((0.2 * 55 ** L.soft * PI) / 180) * range) / (2 * r); setSunRadius(this.lamp, this.blur, this.turn);
  }
  /** The next of many pictures that are laid over each other. */
  sample(turn) { this.turn = turn; setSunRadius(this.lamp, this.blur, turn); }
  /** `dim`: how much of the light is left when a lamp inside the elephant shines. */
  set(L, paper, dim = 1) {
    this.now = L; const u = this.uniforms, day = !L.sky, { lamp, scene, ground } = this, sun = new THREE.Color(L.sun), floor = new THREE.Color(paper), push = 2 ** ((L.strong - 0.5) * 2.6), fill = 2 ** ((0.5 - L.dark) * 3.2);
    lamp.color.copy(sun); lamp.intensity = L.power * push * dim; this.aim(L); scene.environmentIntensity = dim < 1 ? 0.12 : L.fill * fill;
    u.skyKind.value.set(day ? 0 : L.glow, L.stars ?? 0, L.disc ?? (L.mood === 'moon' ? 0.03 : 0.036), day ? 1 : 0); u.mist.value.set(...(L.mist ?? [14, 40]).map((v) => v * this.near)); this.through.value = L.through ?? 0.6;
    if (day) u.skyLow.value.copy(floor), scene.background.copy(floor); else { u.skyHigh.value.set(L.sky); const low = new THREE.Color(L.low), own = MOODS[L.mood] ?? L, was = new THREE.Color(own.sky), warm = new THREE.Color(own.sun); u.skyLow.value.setRGB(...['r', 'g', 'b'].map((k) => min(1, low[k] * (0.4 + 0.6 * (sun[k] + 0.04) / (warm[k] + 0.04)) * (0.65 + 0.35 * (u.skyHigh.value[k] + 0.05) / (was[k] + 0.05))))); u.skySun.value.copy(sun); }
    this.dome.visible = !day; ground.material.color.copy(floor); if (!day) ground.material.color.lerp(new THREE.Color(L.soil ?? L.low).lerp(sun, 0.3), L.earth);
    // What shiny things mirror: the studio by day, else the sky itself and the ground it lies on
    if (day) { scene.environment = this.studio; this.key = ''; return; }
    const key = [L.mood, L.sun, L.sky, (L.turn / this.coarse).toFixed(0), (L.high / this.coarse).toFixed(0), L.mood === 'dream' ? (L.glow * 20).toFixed(0) : paper].join(); if (key === this.key) { scene.environment = this.mirror.texture; return; } this.key = key;
    this.floorGlow.material.color.copy(ground.material.color).multiply(new THREE.Color().copy(sun).multiplyScalar(L.power * sin((L.high * PI) / 180) * 0.32).add(new THREE.Color().copy(u.skyHigh.value).lerp(u.skyLow.value, 0.4).multiplyScalar(0.55)));
    this.maker ??= new THREE.PMREMGenerator(this.renderer); const old = this.mirror; this.mirror = this.maker.fromScene(this.around, 0.03, 0.05, 60); scene.environment = this.mirror.texture; old?.dispose();
  }
  /** The colour behind everything, for the page around the picture. */
  tone(L, paper) { return L.sky ? `#${new THREE.Color(L.sky).lerp(this.uniforms.skyLow.value, 0.45).getHexString()}` : paper; }
}
