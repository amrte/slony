// The light on the table: a lamp as large and as low as you like, the sky around it, and shadows that are crisp at the feet and soft far away.
import * as THREE from 'three';

/** turn: 0 from your side, 90 from the front of the elephant, 180 from behind. high: degrees above the ground. The rest from 0 to 1. */
export const MOODS = {
  day: { name: 'Daylight', turn: 37, high: 49, soft: 0.52, strong: 0.5, dark: 0.5, sun: '#fff3e2', power: 2.3, fill: 0.8 },
  morning: { name: 'Early morning', turn: -58, high: 16, soft: 0.62, strong: 0.5, dark: 0.5, sun: '#ffdcb8', sky: '#9fc0d8', power: 3.0, fill: 1.0, low: '#f4dfcd', glow: 0.5, mist: [6, 20], earth: 0.3, through: 0.5 },
  evening: { name: 'Evening sun', turn: -28, high: 11, soft: 0.5, strong: 0.5, dark: 0.5, sun: '#ffb870', sky: '#5d6296', power: 4.4, fill: 1.15, low: '#eda981', glow: 0.8, mist: [9, 27], earth: 0.55, soil: '#edc58c', through: 1 },
  moon: { name: 'Moonlight', turn: -52, high: 16, soft: 0.5, strong: 0.5, dark: 0.5, sun: '#c3d6ff', sky: '#1b2847', power: 3.7, fill: 2.9, low: '#34507f', glow: 0.35, mist: [9, 27], earth: 0.55, stars: 1, through: 0.12 },
};
const HEX = /^#[0-9a-f]{6}$/i, { min, max, sin, cos, tan, PI } = Math, num = (v, a, b, plain) => (Number.isFinite(v) ? min(b, max(a, v)) : plain);
/** Everything about the light of an elephant, with what its mood brings where nothing was changed. */
export function lightOf(doc) {
  const own = doc?.light ?? {}, id = Object.hasOwn(MOODS, own.mood ?? '') ? own.mood : 'day', m = MOODS[id];
  return { ...m, mood: id, turn: num(own.turn, -180, 180, m.turn), high: num(own.high, 3, 85, m.high), ...Object.fromEntries(['soft', 'strong', 'dark'].map((k) => [k, num(own[k], 0, 1, m[k])])), sun: HEX.test(own.sun) ? own.sun : m.sun, sky: m.sky && HEX.test(own.sky) ? own.sky : m.sky };
}
/** Only what differs from the mood is kept. */
export function tidyLight(own) {
  if (!own || typeof own !== 'object') return undefined; const all = lightOf({ light: own }), m = MOODS[all.mood], out = {}; if (all.mood !== 'day') out.mood = all.mood;
  for (const k of ['turn', 'high', 'soft', 'strong', 'dark', 'sun', 'sky']) if (all[k] !== m[k]) out[k] = all[k]; return Object.keys(out).length ? out : undefined;
}

/** three.js looks up one hard shadow. This looks how far away the thing is that throws it, and blurs by that. */
let shadows = false;
function softShadows() {
  if (shadows) return; shadows = true; const chunk = THREE.ShaderChunk.shadowmap_pars_fragment, start = chunk.lastIndexOf('float getShadow( sampler2D shadowMap'), end = chunk.indexOf('#endif', chunk.indexOf('return mix( 1.0, shadow, shadowIntensity );', start)); if (start < 0 || end < 0) throw new Error('three.js changed its shadows; see light.js');
  THREE.ShaderChunk.shadowmap_pars_fragment = `${chunk.slice(0, start)}
    vec2 leaf( int i, float count, float phi ) { float a = float( i ) * 2.399963229728653 + phi; return vec2( cos( a ), sin( a ) ) * sqrt( ( float( i ) + 0.5 ) / count ); }
    float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
      vec3 at = shadowCoord.xyz / shadowCoord.w, dx = dFdx( at ), dy = dFdy( at );
      if ( at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0 || at.z < 0.0 ) return 1.0; // behind the elephant there is no end: its shadow may be long
      float det = dx.x * dy.y - dx.y * dy.x;
      vec2 slope = abs( det ) < 1e-16 ? vec2( 0.0 ) : clamp( vec2( dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z ) / det, -40.0, 40.0 );
      at.z += shadowBias;
      float texel = 1.5 / shadowMapSize.x, phi = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ), reach = max( shadowRadius * at.z, texel ), sum = 0.0, hits = 0.0;
      for ( int i = 0; i < 16; i ++ ) { vec2 o = leaf( i, 16.0, phi ); o *= length( o ) * reach; // closer together in the middle, so that things near by are not missed
        float d = texture2D( shadowMap, at.xy + o ).r; if ( d < 0.9999 && d < at.z + dot( o, slope ) - 0.0004 ) { sum += d; hits += 1.0; } }
      if ( hits < 0.5 ) return 1.0;
      if ( hits > 15.5 ) return 1.0 - shadowIntensity;
      float blur = max( shadowRadius * ( at.z - sum / hits ), texel ), lit = 0.0;
      for ( int i = 0; i < 32; i ++ ) { vec2 o = leaf( i, 32.0, phi ) * blur; float d = texture2D( shadowMap, at.xy + o ).r; lit += max( step( 0.9999, d ), step( at.z + dot( o, slope ) - 0.0004, d ) ); }
      return mix( 1.0, lit / 32.0, shadowIntensity );
    }
  ${chunk.slice(end)}`;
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
      if ( skyKind.y > 0.0 ) { vec2 q = vec2( dot( d.xz, vec2( -sunWay.z, sunWay.x ) ), d.y - sunWay.y ) * 70.0; disc *= 1.0 - 0.2 * smoothstep( 0.1, 0.9, sin( q.x * 1.3 + 0.7 ) * sin( q.y * 1.6 + 1.2 ) + 0.45 * sin( q.x * 3.1 + q.y * 2.3 ) + 0.1 ); }
      s = mix( s, disc, smoothstep( skyKind.z + 0.004, skyKind.z - 0.003, a ) );
      if ( skyKind.y > 0.0 ) { vec3 q = d * 70.0, cell = floor( q ), f = fract( q ) - 0.5; float k = speck( cell ); vec3 j = vec3( speck( cell + 7.1 ), speck( cell + 3.7 ), speck( cell + 9.3 ) ) - 0.5; s += skyKind.y * step( 0.955, k ) * smoothstep( 0.11, 0.02, length( f - j * 0.6 ) ) * ( 0.35 + 0.65 * pow( fract( k * 991.0 ), 2.0 ) ) * smoothstep( 0.02, 0.22, d.y ) * vec3( 0.9, 0.95, 1.0 ); }
    }
    return s;
  }`;

/** The lamp, the sky and the ground of one scene. */
export class Light {
  constructor(renderer, scene, ground, size = 2048) {
    softShadows(); renderer.shadowMap.type = THREE.BasicShadowMap; Object.assign(this, { renderer, scene, ground });
    const lamp = (this.lamp = new THREE.DirectionalLight(0xffffff, 1)); lamp.castShadow = true; lamp.shadow.mapSize.set(size, size); lamp.shadow.bias = -0.0002; lamp.shadow.normalBias = 0.0015; scene.add(lamp, lamp.target);
    const u = (this.uniforms = { skyHigh: { value: new THREE.Color() }, skyLow: { value: new THREE.Color() }, skySun: { value: new THREE.Color() }, sunWay: { value: new THREE.Vector3(0, 1, 0) }, skyKind: { value: new THREE.Vector4() }, mist: { value: new THREE.Vector2(14, 40) } }); this.through = { value: 0.6 };
    const dome = (fine) => new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: fine, toneMapped: false, uniforms: u,
      vertexShader: 'varying vec3 way; void main() { way = position; vec4 p = projectionMatrix * mat4( mat3( modelViewMatrix ) ) * vec4( position, 1.0 ); gl_Position = p.xyww; }',
      fragmentShader: `varying vec3 way;${SKY}\nvoid main() { gl_FragColor = vec4( skyAt( normalize( way ), ${fine ? '1.0' : '0.0'} ), 1.0 );\n#include <colorspace_fragment>\n${fine ? 'gl_FragColor.rgb += ( fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) - 0.5 ) / 200.0;' : ''} }` }));
    this.dome = dome(true); this.dome.frustumCulled = false; this.dome.renderOrder = -5; this.dome.visible = false; scene.add(this.dome); this.around = new THREE.Scene(); const d = dome(false); d.frustumCulled = false; this.around.add(d); this.floorGlow = new THREE.Mesh(new THREE.CircleGeometry(30, 32).rotateX(-PI / 2).translate(0, -1.2, 0), new THREE.MeshBasicMaterial({ toneMapped: false })); this.around.add(this.floorGlow);
    // The ground goes over into the sky that stands behind it
    ground.material.fog = false; ground.material.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vGround;').replace('#include <project_vertex>', '#include <project_vertex>\nvGround = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vGround; uniform vec2 mist;${SKY}`).replace('#include <fog_fragment>', '#include <fog_fragment>\n{ vec3 w = vGround - cameraPosition; float l = length( w ); w /= l; w.y = 0.0; gl_FragColor = mix( gl_FragColor, linearToOutputTexel( vec4( skyAt( normalize( w ), 0.0 ), 1.0 ) ), smoothstep( mist.x, mist.y, l ) ); }'); };
    this.box = { c: new THREE.Vector3(0.3, 1, 0), r: 2.2 }; this.studio = null; this.key = '';
  }
  /** The lamp shines on this shape only, so its shadow is as fine as it can be. */
  around3(geometry, more = 1.12) { geometry.computeBoundingSphere(); const s = geometry.boundingSphere; if (s && s.radius > 0) { this.box.c.copy(s.center); this.box.r = s.radius * more; } if (this.now) this.aim(this.now); }
  aim(L) {
    const a = (L.turn * PI) / 180, h = (L.high * PI) / 180, way = this.uniforms.sunWay.value.set(sin(a) * cos(h), sin(h), cos(a) * cos(h)), { c, r } = this.box, { shadow } = this.lamp, cam = shadow.camera, range = 2 * r + 0.2;
    this.lamp.position.copy(c).addScaledVector(way, r + 0.1); this.lamp.target.position.copy(c); this.lamp.target.updateMatrixWorld(); Object.assign(cam, { left: -r, right: r, top: r, bottom: -r, near: 0, far: range }); cam.updateProjectionMatrix(); shadow.needsUpdate = true;
    shadow.radius = (tan((0.2 * 55 ** L.soft * PI) / 180) * range) / (2 * r);
  }
  /** `dim`: how much of the light is left when a lamp inside the elephant shines. */
  set(L, paper, dim = 1) {
    this.now = L; const u = this.uniforms, day = !L.sky, { lamp, scene, ground } = this, sun = new THREE.Color(L.sun), floor = new THREE.Color(paper), push = 2 ** ((L.strong - 0.5) * 2.6), fill = 2 ** ((0.5 - L.dark) * 3.2);
    lamp.color.copy(sun); lamp.intensity = L.power * push * dim; this.aim(L); scene.environmentIntensity = dim < 1 ? 0.12 : L.fill * fill;
    u.skyKind.value.set(day ? 0 : L.glow, L.stars ?? 0, L.mood === 'moon' ? 0.03 : 0.036, day ? 1 : 0); u.mist.value.set(...(L.mist ?? [14, 40])); this.through.value = L.through ?? 0.6;
    if (day) u.skyLow.value.copy(floor), scene.background.copy(floor); else { u.skyHigh.value.set(L.sky); const low = new THREE.Color(L.low), was = new THREE.Color(MOODS[L.mood].sky), warm = new THREE.Color(MOODS[L.mood].sun); u.skyLow.value.setRGB(...['r', 'g', 'b'].map((k) => min(1, low[k] * (0.4 + 0.6 * (sun[k] + 0.04) / (warm[k] + 0.04)) * (0.65 + 0.35 * (u.skyHigh.value[k] + 0.05) / (was[k] + 0.05))))); u.skySun.value.copy(sun); }
    this.dome.visible = !day; ground.material.color.copy(floor); if (!day) ground.material.color.lerp(new THREE.Color(L.soil ?? L.low).lerp(sun, 0.3), L.earth);
    // What shiny things mirror: the studio by day, else the sky itself and the ground it lies on
    if (day) { scene.environment = this.studio; this.key = ''; return; }
    const key = [L.mood, L.sun, L.sky, L.turn.toFixed(0), L.high.toFixed(0), paper].join(); if (key === this.key) { scene.environment = this.mirror.texture; return; } this.key = key;
    this.floorGlow.material.color.copy(ground.material.color).multiply(new THREE.Color().copy(sun).multiplyScalar(L.power * sin((L.high * PI) / 180) * 0.32).add(new THREE.Color().copy(u.skyHigh.value).lerp(u.skyLow.value, 0.4).multiplyScalar(0.55)));
    this.maker ??= new THREE.PMREMGenerator(this.renderer); const old = this.mirror; this.mirror = this.maker.fromScene(this.around, 0.03, 0.05, 60); scene.environment = this.mirror.texture; old?.dispose();
  }
  /** The colour behind everything, for the page around the picture. */
  tone(L, paper) { return L.sky ? `#${new THREE.Color(L.sky).lerp(this.uniforms.skyLow.value, 0.45).getHexString()}` : paper; }
}
