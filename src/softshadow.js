// Soft shadows from a round lamp or a low sun, computed in a single frame. Shadows are crisp where an object touches
// the floor and get softer with distance, like under a real softbox (percentage-closer soft shadows).
import { ShaderChunk } from 'three';

const NEAR = 1.5;
const FAR = 9;

/** The lamp's shadow camera must match the numbers built into the shader. */
export function setUpLamp(lamp) {
  lamp.shadow.camera.near = NEAR;
  lamp.shadow.camera.far = FAR;
}

/**
 * Lamp radius in scene units, plus a turn number for the sampling pattern. Both travel in
 * shadow.radius, the one free number three.js already sends to every material.
 */
export function setRadius(lamp, radius, turn = 0) {
  lamp.shadow.radius = radius / (2 * Math.tan(lamp.angle * lamp.shadow.focus)) + 10 * turn;
}

/** The same for the sun, whose rays are parallel. `blur`: how fast its shadow gets softer, for the size of its shadow camera. */
export function setSunRadius(sun, blur, turn = 0) {
  sun.shadow.radius = -(blur + 10 * turn); // below zero tells the shader that it is a sun
}

let installed = false;
export function installSoftShadows() {
  if (installed) return;
  installed = true;
  const chunk = ShaderChunk.shadowmap_pars_fragment;
  const start = chunk.lastIndexOf('float getShadow( sampler2D shadowMap');
  const end = chunk.indexOf('#endif', chunk.indexOf('return mix( 1.0, shadow, shadowIntensity );', start));
  if (start < 0 || end < 0) throw new Error('three.js changed its shadow shader; update softshadow.js');
  ShaderChunk.shadowmap_pars_fragment =
    chunk.slice(0, start) +
    /* glsl */ `
    float lampDistance( float depth ) {
      return ${(NEAR * FAR).toFixed(4)} / ( ${FAR.toFixed(4)} - depth * ${(FAR - NEAR).toFixed(4)} );
    }

    vec2 spiral( int i, float count, float phi ) {
      float a = float( i ) * 2.399963229728653 + phi;
      return vec2( cos( a ), sin( a ) ) * sqrt( ( float( i ) + 0.5 ) / count );
    }

    // A sun: parallel rays, a shadow camera that fits tightly round the elephant, and no end behind it, for its shadow may be long.
    float sunShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec3 at ) {
      vec3 dx = dFdx( at ), dy = dFdy( at );
      if ( at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0 || at.z < 0.0 ) return 1.0;
      float det = dx.x * dy.y - dx.y * dy.x;
      // A closed body is only shaded by faces that look away from the sun, so it needs no slope. Asked for every small facet, it would show all of them.
      #ifdef CLOSED_BODY
      vec2 slope = vec2( 0.0 );
      #else
      vec2 slope = abs( det ) < 1e-16 ? vec2( 0.0 ) : clamp( vec2( dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z ) / det, -40.0, 40.0 );
      #endif
      at.z += shadowBias;
      float scale = mod( shadowRadius, 10.0 );
      float phi = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) + floor( shadowRadius / 10.0 ) * 0.61803399 );
      float texel = 1.5 / shadowMapSize.x, reach = max( scale * at.z, texel ), sum = 0.0, blockers = 0.0;
      for ( int i = 0; i < 16; i ++ ) {
        vec2 o = spiral( i, 16.0, phi );
        o *= length( o ) * reach; // closer together in the middle, so that things near by are not missed
        float d = texture2D( shadowMap, at.xy + o ).r;
        if ( d < 0.9999 && d < at.z + dot( o, slope ) - 0.0004 ) { sum += d; blockers += 1.0; }
      }
      if ( blockers < 0.5 ) return 1.0;
      if ( blockers > 15.5 ) return 1.0 - shadowIntensity;
      float blur = max( scale * ( at.z - sum / blockers ), texel ), lit = 0.0;
      for ( int i = 0; i < 32; i ++ ) {
        vec2 o = spiral( i, 32.0, phi ) * blur;
        float d = texture2D( shadowMap, at.xy + o ).r;
        lit += max( step( 0.9999, d ), step( at.z + dot( o, slope ) - 0.0004, d ) );
      }
      return mix( 1.0, lit / 32.0, shadowIntensity );
    }

    float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
      vec3 at = shadowCoord.xyz / shadowCoord.w;
      if ( shadowRadius < 0.0 ) return sunShadow( shadowMap, shadowMapSize, shadowIntensity, shadowBias, - shadowRadius, at );
      // How depth changes across the lit surface, so that a slope does not shadow itself.
      vec3 dx = dFdx( at ), dy = dFdy( at );
      if ( at.x < 0.0 || at.x > 1.0 || at.y < 0.0 || at.y > 1.0 || at.z > 1.0 ) return 1.0;
      float det = dx.x * dy.y - dx.y * dy.x;
      vec2 slope = abs( det ) < 1e-14 ? vec2( 0.0 ) : vec2( dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z ) / det;
      slope = clamp( slope, -1.5, 1.5 );
      at.z += shadowBias;

      float scale = mod( shadowRadius, 10.0 );
      float phi = 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) + floor( shadowRadius / 10.0 ) * 0.61803399 );
      float here = lampDistance( at.z );
      float texel = 1.2 / shadowMapSize.x;

      // 1. Average distance of whatever stands between this point and the lamp.
      float closest = max( here - 1.7, ${NEAR.toFixed(4)} );
      float reach = max( scale * ( here - closest ) / ( here * closest ), texel );
      float sum = 0.0, blockers = 0.0;
      for ( int i = 0; i < 8; i ++ ) {
        vec2 o = spiral( i, 8.0, phi ) * reach;
        float d = texture2D( shadowMap, at.xy + o ).r;
        if ( d < at.z + dot( o, slope ) - 0.0002 ) { sum += lampDistance( d ); blockers += 1.0; }
      }
      // Most of the floor is far from any shadow: one last look straight up, and done.
      if ( blockers < 0.5 ) return step( at.z - 0.0001, texture2D( shadowMap, at.xy ).r );
      // 2. The further away it stands, the wider the blur.
      float blocker = sum / blockers;
      float blur = max( scale * ( here - blocker ) / ( here * blocker ), texel );
      float lit = 0.0;
      for ( int i = 0; i < 12; i ++ ) {
        vec2 o = spiral( i, 12.0, phi ) * blur;
        lit += step( at.z + dot( o, slope ) - 0.0001, texture2D( shadowMap, at.xy + o ).r );
      }
      return mix( 1.0, lit / 12.0, shadowIntensity );
    }

  ` +
    chunk.slice(end);
}
