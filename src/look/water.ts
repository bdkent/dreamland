import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { Quality } from './quality';
import { CLOUD_SHADE_GLSL, shadeU, SKY_GLSL, skyU } from './sky';
import { lookUniforms, RINGS_GLSL } from './surfaces';
import { foamTexture, waterNormals } from './textures';
import { IRON_PIER, LEAPFROG, PIER, SEA_LEVEL, SHORE } from '../siteplan';

// Lagoon: a planar mirror (the tower and, at night, every bulb reflected in
// still water), roughened by two scrolling normal maps.
// Ocean: a mesh of moving waves. Out to sea five trains of swell and chop
// cross; near the beach a separate swell slows, steepens and breaks as the
// water shoals, runs up the sand and drains back. Foam is born on the breaking
// face and dissolves into lace behind it. There is no mirror: it reflects the
// real sky, clouds included (sky.ts), and simple boxes standing in for the piers.

const COMMON = /* glsl */`
uniform sampler2D uNormal;
uniform float uTime;
uniform float uNormalScale;
uniform float uChop;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uWaterColor;
uniform float uAmbient;
uniform float uRain;
varying vec3 vW;
${RINGS_GLSL}
vec3 waterNormal( vec2 p ) {
  vec2 uv0 = p / uNormalScale + vec2( uTime * 0.012, uTime * 0.007 );
  vec2 uv1 = p / ( uNormalScale * 2.7 ) - vec2( uTime * 0.005, -uTime * 0.009 );
  vec3 a = texture2D( uNormal, uv0 ).xyz * 2.0 - 1.0;
  vec3 b = texture2D( uNormal, uv1 ).xyz * 2.0 - 1.0;
  vec3 n = vec3( a.xy + b.xy, a.z * b.z );
  return normalize( vec3( n.x * uChop, 1.0, n.y * uChop ) );
}
`;

const VERT = /* glsl */`
uniform mat4 textureMatrix;
varying vec4 vUv;
varying vec3 vW;
#include <common>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
void main() {
  vUv = textureMatrix * vec4( position, 1.0 );
  vec4 w = modelMatrix * vec4( position, 1.0 );
  vW = w.xyz;
  vec4 mvPosition = viewMatrix * w;
  gl_Position = projectionMatrix * mvPosition;
  #include <logdepthbuf_vertex>
  #include <fog_vertex>
}`;

const LAGOON_FRAG = /* glsl */`
uniform sampler2D tDiffuse;
uniform float uDistort;
varying vec4 vUv;
${COMMON}
#include <common>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
void main() {
  #include <logdepthbuf_fragment>
  vec3 n = waterNormal( vW.xz );
  if ( uRain > 0.0 ) {
    vec2 rg = rainRings( vW.xz, uTime, uRain ) * ( 1.0 - smoothstep( 40.0, 130.0, length( cameraPosition - vW ) ) );
    n = normalize( n + vec3( rg.x, 0.0, rg.y ) * 0.3 );
  }
  vec3 v = normalize( cameraPosition - vW );
  float cosT = clamp( dot( n, v ), 0.0, 1.0 );
  float F = 0.02 + 0.98 * pow( 1.0 - cosT, 5.0 );
  // Ripples tilt the reflected ray mostly toward and away from the viewer, so
  // reflections smear into vertical streaks, as in any photo of a pond.
  vec3 nv = ( viewMatrix * vec4( n, 0.0 ) ).xyz;
  float graze = 1.0 - cosT;
  vec2 uv = vUv.xy / vUv.w + vec2( nv.x * 0.35, nv.z * ( 1.0 + 2.0 * graze ) ) * uDistort;
  vec3 refl = texture2D( tDiffuse, uv ).rgb;
  // Two sun lobes: a tight glint and a broad sheen from the small ripples.
  float rs = max( dot( reflect( -uSunDir, n ), v ), 0.0 );
  vec3 spec = uSunColor * ( pow( rs, 600.0 ) * 9.0 + pow( rs, 40.0 ) * 0.08 );
  // Murky green-brown water: darker where you look straight down into it.
  vec3 body = uWaterColor * uAmbient * ( 0.55 + 0.45 * graze );
  // Still water is a good mirror at a low angle and a poor one looking down.
  vec3 col = mix( body, refl, clamp( F * 1.25 + 0.1, 0.0, 0.95 ) ) + spec;
  gl_FragColor = vec4( col, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** Wave trains out to sea: heading (x, z), length in feet, share of the height. */
const TRAINS: [number, number, number, number][] = [
  [0.16, -0.99, 190, 0.42], [-0.34, -0.94, 118, 0.3], [0.52, -0.85, 71, 0.2], [-0.12, -0.99, 43, 0.13], [-0.72, -0.69, 27, 0.075],
];
const trains = TRAINS.map(([x, z, len, a]) => {
  const k = (Math.PI * 2) / len, l = Math.hypot(x, z);
  return `train( p, vec2( ${(x / l).toFixed(4)}, ${(z / l).toFixed(4)} ), ${k.toFixed(5)}, ${Math.sqrt(32.2 * k).toFixed(4)}, ${a.toFixed(3)} * uSea, ${(len * 20).toFixed(1)}, far, h, g, lost );`;
}).join('\n  ');

const WAVES = /* glsl */`
uniform float uSea;
uniform float uShoreZ; // the waterline at rest
const float SLOPE = ${SHORE.slope.toFixed(4)};
void train( vec2 p, vec2 d, float k, float w, float a, float reach, float far, inout float h, inout vec2 g, inout float lost ) {
  // Too far off to see as single waves: drop the train and count it as roughness instead.
  float vis = exp( -pow( far / reach, 2.0 ) );
  float ph = dot( p, d ) * k - uTime * w;
  // Peaked crests, long flat troughs.
  float e = 2.0 * exp( sin( ph ) - 1.0 );
  h += a * vis * ( e - 0.93 );
  g += d * ( a * vis * k * e * cos( ph ) );
  lost += 0.6 * a * a * k * k * ( 1.0 - vis * vis );
}
// Swell and chop: height, slope, and the slope variance of trains not drawn.
void openSea( vec2 p, float far, out float h, out vec2 g, out float lost ) {
  h = 0.0; g = vec2( 0.0 ); lost = 0.0;
  ${trains}
}
// The breaking swell. d = feet seaward of the waterline. Returns the height;
// age runs 0 at the crest to 1 just before the next, seaward of it.
float surf( vec2 p, out float age, out float breaking ) {
  float d = p.y - uShoreZ;
  float ds = max( d + 14.0, 0.0 );
  // Crests arrive slightly bent and out of step along the beach.
  float warp = sin( p.x * 0.0085 + uTime * 0.021 ) * 1.5 + sin( p.x * 0.023 + 1.7 - uTime * 0.033 ) * 0.7 + sin( p.x * 0.067 + uTime * 0.05 ) * 0.4;
  // Water slows as it shoals, so crests bunch up toward the sand.
  float ph = ( uTime * 0.86 + ( ds < 134.0 ? 1.15 * sqrt( ds ) : 13.312 + ( ds - 134.0 ) * 0.0497 ) + warp ) / 6.28318;
  age = fract( ph );
  breaking = 1.0 - smoothstep( 38.0, 92.0, d + 10.0 * sin( p.x * 0.031 + ph * 1.3 ) );
  float set = 0.78 + 0.22 * sin( ph * 1.45 + p.x * 0.011 );
  float smoothW = exp( 1.6 * ( cos( age * 6.28318 ) - 1.0 ) ) - 0.36;
  float bore = max( exp( -age * 3.6 ), smoothstep( 0.84, 1.0, age ) ) - 0.3;
  float amp = mix( 0.62, 1.55, smoothstep( 0.0, 48.0, d ) ) * mix( 0.5, 1.0, 1.0 - smoothstep( 60.0, 170.0, d ) );
  // The swash runs up in uneven tongues, different with every wave.
  float tongue = ( sin( p.x * 0.17 + ph * 2.1 ) * 0.5 + sin( p.x * 0.39 - ph * 3.7 ) * 0.3 + sin( p.x * 0.93 + ph * 1.3 ) * 0.14 ) * 0.3 * ( 1.0 - smoothstep( -4.0, 26.0, d ) );
  return tongue * ( 0.4 + 0.6 * max( bore, 0.0 ) ) + mix( smoothW, bore, breaking ) * amp * set * mix( 0.75, 1.0, uSea ) * ( 1.0 - smoothstep( 220.0, 460.0, d ) );
}
float seaHeight( vec2 p, float far ) {
  float h, lost, age, br; vec2 g;
  openSea( p, far, h, g, lost );
  h *= smoothstep( 15.0, 190.0, p.y - uShoreZ );
  return h + surf( p, age, br );
}
`;

const OCEAN_VERT = /* glsl */`
varying vec3 vW;
varying float vH;
uniform float uTime;
${WAVES}
void main() {
  vec4 w = modelMatrix * vec4( position, 1.0 );
  vH = seaHeight( w.xz, length( cameraPosition.xz - w.xz ) );
  w.y += vH;
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const OCEAN_FRAG = /* glsl */`
uniform sampler2D uFoam;
uniform vec3 uFoamColor;
uniform vec3 uShallow;
uniform float uFogDensity;
uniform float uBulbs;
uniform float uGlow; uniform vec3 uGlowColor;
uniform vec4 uBoxA[ 4 ]; // x0, x1, z0, z1
uniform vec4 uBoxB[ 4 ]; // y0, y1, daylit brightness, lamplit brightness
varying float vH;
${COMMON}
${SKY_GLSL}
${WAVES}
${CLOUD_SHADE_GLSL}
// Which pier the ray meets first: its box number, or -1.
int hitPier( vec3 o, vec3 d, out vec3 at ) {
  float best = 1e6; int id = -1;
  vec3 inv = 1.0 / ( abs( d ) + 1e-5 ) * ( step( 0.0, d ) * 2.0 - 1.0 );
  for ( int i = 0; i < 4; i++ ) {
    vec3 a = ( vec3( uBoxA[ i ].x, uBoxB[ i ].x, uBoxA[ i ].z ) - o ) * inv;
    vec3 b = ( vec3( uBoxA[ i ].y, uBoxB[ i ].y, uBoxA[ i ].w ) - o ) * inv;
    vec3 lo = min( a, b ), hi = max( a, b );
    float t0 = max( max( lo.x, lo.y ), lo.z ), t1 = min( min( hi.x, hi.y ), hi.z );
    if ( t1 > max( t0, 0.0 ) && t0 < best ) { best = t0; id = i; }
  }
  at = o + d * max( best, 0.0 );
  return id;
}
void main() {
  vec2 p = vW.xz;
  vec3 toEye = cameraPosition - vW;
  float dist = length( toEye );
  vec3 v = toEye / dist;
  float d = p.y - uShoreZ;

  // --- Shape: swell, surf, then ripples at three sizes that move on their own
  float h, lost, age, br; vec2 g;
  openSea( p, dist, h, g, lost );
  float open = smoothstep( 15.0, 190.0, d );
  h *= open; g *= open;
  if ( d < 470.0 ) {
    float a2, b2, s0 = surf( p, age, br );
    g += vec2( surf( p + vec2( 0.8, 0.0 ), a2, b2 ) - s0, surf( p + vec2( 0.0, 0.8 ), a2, b2 ) - s0 ) / 0.8;
  } else { age = 0.5; br = 0.0; }
  float chop = ( 0.45 + 0.55 * min( uSea, 1.8 ) ) * mix( 0.45, 1.0, smoothstep( -5.0, 60.0, d ) );
  float f1 = exp( -dist / 90.0 ), f2 = exp( -dist / 330.0 ), f3 = exp( -dist / 1500.0 );
  mat2 rot = mat2( 0.8, -0.6, 0.6, 0.8 );
  vec2 r1 = texture2D( uNormal, p / 11.0 + vec2( 0.03, 0.11 ) * uTime ).xy + texture2D( uNormal, rot * p / 7.3 - vec2( 0.07, -0.09 ) * uTime ).xy - 1.0;
  vec2 r2 = texture2D( uNormal, p / 41.0 + vec2( -0.012, 0.05 ) * uTime ).xy + texture2D( uNormal, rot * p / 27.0 + vec2( 0.03, 0.034 ) * uTime ).xy - 1.0;
  vec2 r3 = texture2D( uNormal, p / 187.0 + vec2( 0.004, 0.016 ) * uTime ).xy + texture2D( uNormal, rot * p / 131.0 + vec2( -0.008, 0.012 ) * uTime ).xy - 1.0;
  g -= ( r1 * 0.3 * f1 + r2 * 0.34 * f2 + r3 * 0.22 * f3 ) * chop;
  float rough = 0.0035 + chop * chop * ( 0.006 * ( 1.0 - f1 ) + 0.0085 * ( 1.0 - f2 ) + 0.004 * ( 1.0 - f3 ) ) + lost * 0.6;
  // Cat's paws: gusts roughen some patches and leave others slick.
  float gust = texture2D( uNormal, p / 2300.0 + uTime * 0.0006 ).x + texture2D( uNormal, rot * p / 870.0 + uTime * 0.0011 ).y - 1.0;
  rough *= clamp( 1.0 + gust * 2.4, 0.35, 2.2 );
  if ( uRain > 0.0 ) {
    g -= rainRings( p, uTime, uRain ) * 0.3 * ( 1.0 - smoothstep( 40.0, 130.0, dist ) );
    rough += 0.004 * uRain;
  }
  vec3 n = normalize( vec3( -g.x, 1.0, -g.y ) );
  // A facet turned away from the eye is hidden behind the wave in front.
  float nv = dot( n, v );
  if ( nv < 0.03 ) { n = normalize( n + v * ( 0.03 - nv ) ); nv = 0.03; }

  // --- Reflection
  float sig = sqrt( rough );
  // Mean Fresnel of a rough sea: it never becomes a perfect mirror at the horizon.
  float F = 0.02 + 0.98 * pow( 1.0 - nv, 5.0 * exp( -2.69 * sig ) ) / ( 1.0 + 22.7 * pow( sig, 1.5 ) );
  vec3 r = reflect( -v, n );
  // Rough water shows the sky higher up than a mirror would.
  r = normalize( vec3( r.x, abs( r.y ) + sig * 0.75, r.z ) );
  vec3 refl = skFull( r );
  float shade = cloudShade( vW );
  // The piers: seen in the water, and shading it.
  vec3 at;
  vec3 lit = vec3( uAmbient );
  float sunny = shade;
  if ( dist < 1500.0 ) {
    int id = hitPier( vW, r, at );
    if ( id >= 0 ) {
      vec2 b = vec2( 0.0 ); float y0 = 0.0, y1 = 1.0;
      for ( int i = 0; i < 4; i++ ) if ( i == id ) { b = uBoxB[ i ].zw; y0 = uBoxB[ i ].x; y1 = uBoxB[ i ].y; }
      float up = clamp( ( at.y - y0 ) / ( y1 - y0 ), 0.0, 1.0 );
      // Bulb lines along the eaves and the rail.
      float lines = smoothstep( 0.82, 0.97, up ) + ( 1.0 - smoothstep( 0.06, 0.22, up ) );
      refl = b.x * uAmbient * vec3( 0.9, 0.86, 0.76 ) * step( y0 + 0.5, at.y ) + refl * 0.06
        + uGlowColor * uBulbs * b.y * ( 0.12 + lines ) * step( y0 - 1.0, at.y );
    }
    // The waves break up the edge of the shadow.
    vec3 from = vW + vec3( g.x, 0.0, g.y ) * 9.0;
    if ( skSunVis > 0.0 && uSunDir.y > 0.1 && hitPier( from, uSunDir, at ) >= 0 ) { sunny = 1.0 - skSunVis; lit *= mix( 1.0, 0.66, skSunVis ); }
  }
  // Sun or moon glitter from the spread of facet slopes.
  vec3 hv = normalize( v + uSunDir );
  vec3 hn = vec3( dot( hv, normalize( vec3( n.y, -n.x, 0.0 ) ) ), dot( hv, n ), 0.0 );
  hn.z = sqrt( max( 1.0 - hn.x * hn.x - hn.y * hn.y, 0.0 ) );
  float t2 = ( hn.x * hn.x + hn.z * hn.z ) / max( hn.y * hn.y, 1e-4 );
  float s2 = rough * 1.3 + 0.0012;
  float D = exp( -t2 / ( 2.0 * s2 ) ) / ( 6.28318 * s2 * pow( max( hn.y, 0.05 ), 4.0 ) );
  float Fh = 0.02 + 0.98 * pow( 1.0 - max( dot( hv, v ), 0.0 ), 5.0 );
  vec3 spec = uSunColor * min( D * Fh / ( 4.0 * max( nv, 0.12 ) ), 9.0 ) * 1.5 * sunny;

  // --- The water itself: green over the sand bar, grey-green farther out
  float bed = ${SEA_LEVEL.toFixed(2)} - d * SLOPE;
  float depth = vW.y - max( bed, ${(SEA_LEVEL - 14).toFixed(1)} );
  float sandy = exp( -max( depth, 0.0 ) * 0.33 );
  vec3 body = mix( uWaterColor, uShallow, sandy );
  // Patches of current and plankton.
  body *= 1.0 + 0.35 * ( texture2D( uNormal, p / 1500.0 ).y - 0.5 );
  // Sunlight glowing through the thin tops of waves toward the sun.
  float through = pow( max( dot( -v.xz, normalize( uSunDir.xz + 1e-4 ) ), 0.0 ), 2.0 ) * 0.6 + 0.4;
  float crest = smoothstep( 0.2, 1.9, vH ) * ( 0.4 + 0.6 * br );
  body += uShallow * crest * through * 0.55 * sunny;
  body *= lit * mix( 0.62, 1.0, sunny );
  float path = max( depth, 0.0 ) / max( v.y, 0.22 );
  float alpha = 1.0 - exp( -path * 0.42 );

  // --- Foam
  vec2 wash = vec2( 0.0, uTime * 0.35 );
  float lace = texture2D( uFoam, ( p + wash ) / 17.0 ).r;
  float lace2 = texture2D( uFoam, ( rot * p - wash.yx * 0.7 ) / 43.0 ).r;
  float bub = texture2D( uFoam, ( p + wash ) / 5.3 ).g;
  float web = lace * 0.6 + lace2 * 0.4;
  // How much foam there is: new on the front of a breaker, thinning behind it.
  float zone = br * smoothstep( -12.0, 8.0, d );
  float born = smoothstep( 0.87, 0.97, age ) + ( 1.0 - smoothstep( 0.0, 0.07, age ) );
  float trail = exp( -age * 2.6 );
  float amount = zone * max( born * 0.95, trail * 0.68 ) * ( 0.75 + 0.25 * min( uSea, 2.0 ) );
  // Old foam lies in the shallows; the swash carries a line of it up the sand.
  amount *= mix( 0.62, 1.0, smoothstep( 0.0, 26.0, d ) );
  amount = max( amount, 0.3 * ( 1.0 - smoothstep( 0.0, 75.0, d ) ) );
  float edge = 1.0 - smoothstep( 0.0, 0.11, depth );
  amount = max( amount, edge * 0.8 );
  // Whitecaps when it blows.
  float cap = open * smoothstep( 1.25, 2.2, uSea ) * smoothstep( 0.75, 1.5, h / ( 0.75 * uSea ) + ( texture2D( uFoam, p / 97.0 + 0.3 ).b - 0.5 ) * 2.6 ) * exp( -dist / 2600.0 );
  amount = max( amount, cap * 0.62 );
  float farFoam = smoothstep( 200.0, 900.0, dist );
  float foam = mix( smoothstep( 1.0 - amount, 1.32 - amount * 0.95, web + bub * 0.16 ), amount * amount * 0.75, farFoam ) * step( 0.02, amount );
  vec3 white = uFoamColor * lit * mix( 0.6, 1.0, sunny ) * ( 0.78 + 0.22 * bub );

  // --- Lamplight pooled on the water round the piers
  // (reflections carry most of it; foam picks up the rest)
  white += uGlowColor * uBulbs * 0.05 * exp( -max( abs( p.x + 100.0 ) - 180.0, 0.0 ) / 120.0 ) * ( 1.0 - smoothstep( 450.0, 750.0, d ) );

  float edgeIn = smoothstep( 0.0, 0.05, depth );
  // Premultiplied: light through the water, plus light off its surface.
  vec3 col = body * alpha + ( refl * F + spec ) * edgeIn;
  alpha = max( alpha, F * edgeIn );
  col = mix( col, white, foam );
  alpha = mix( alpha, 1.0, foam );
  float thin = smoothstep( 0.0, 0.02, depth ); // no hard lip where the film ends
  col *= thin; alpha *= thin;
  // Fade to exactly what the sky shows at the horizon in this direction.
  float fog = 1.0 - exp( -uFogDensity * uFogDensity * dist * dist );
  col = mix( col, ( skHazeCol( -v ) + skFlash * 0.12 ) * max( alpha, fog ), fog );
  alpha = mix( alpha, 1.0, fog );
  gl_FragColor = vec4( col, alpha );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/**
 * The sea's mesh: 2.5 to 10 ft between points off the park, opening out to
 * hundreds of feet at the horizon.
 */
function oceanGrid(coarse: number) {
  const spread = (from: number, to: number, step: number, end: number, grow: number) => {
    const a: number[] = [];
    for (let v = from; v < to; v += step) a.push(v);
    for (let v = to, s = step; v < end; v += s, s *= grow) a.push(v);
    a.push(end);
    return a;
  };
  const east = spread(0, 900, 10 * coarse, 15000, 1.25);
  const xs = [...east.slice(1).map((v) => -v).reverse(), ...east];
  const zs = [...spread(SHORE.z0 - 2, 1040, 2.5 * coarse, 1045, 1), ...spread(1050, 1700, 7 * coarse, 17000, 1.2)];
  const pos = new Float32Array(xs.length * zs.length * 3);
  let i = 0;
  for (const z of zs) for (const x of xs) { pos[i++] = x; pos[i++] = 0; pos[i++] = z; }
  const idx: number[] = [];
  for (let r = 0; r + 1 < zs.length; r++) for (let c = 0; c + 1 < xs.length; c++) {
    const a = r * xs.length + c, b = a + xs.length;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length).map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
  g.setIndex(idx);
  return g;
}

function waterUniforms(normals: THREE.Texture) {
  return {
    uNormal: { value: normals },
    uTime: { value: 0 },
    uNormalScale: { value: 22 },
    uChop: { value: 0.35 },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunColor: { value: new THREE.Color(1, 1, 1) },
    uWaterColor: { value: new THREE.Color('#2e5a52') },
    uAmbient: { value: 1 },
    uRain: lookUniforms.uRain,
  };
}

export interface WaterSurfaces {
  lagoon: Reflector;
  ocean: THREE.Mesh;
  update(dt: number): void;
  /** Window size in CSS pixels and the renderer's current pixel ratio. */
  setSize(w: number, h: number, pixelRatio: number): void;
  /** Sun direction and colors from the atmosphere. */
  setLight(o: { sunDir: THREE.Vector3; sunColor: THREE.Color; ambient: number; fog: number; bulbs: number; sea: number; wind: number }): void;
}

/**
 * Can any of this sphere be seen reflected in the lagoon? Its mirror image
 * lies as far below the water as it stands above; follow the sight line from
 * the eye to that image and see where it crosses the surface. Ripples bend the
 * reflection a little, so allow a few feet of slack.
 */
function seenInMirror(s: THREE.Sphere, eye: THREE.Vector3, h: number, w: number, lagoon: THREE.Box3) {
  if (s.center.y + s.radius < w) return false; // under the water
  // The image reaches from d0 to d1 below the surface. A point of it at depth d,
  // seen from height h, shows where the sight line crosses the water: h/(h+d)
  // of the way out to it.
  const d0 = Math.max(0, s.center.y - w - s.radius), d1 = s.center.y - w + s.radius;
  const t0 = h / (h + d0), t1 = h / (h + d1);
  const ax = eye.x + (s.center.x - eye.x) * t0, az = eye.z + (s.center.z - eye.z) * t0;
  const bx = eye.x + (s.center.x - eye.x) * t1, bz = eye.z + (s.center.z - eye.z) * t1;
  const pad = s.radius * t0 + 6;
  return Math.max(ax, bx) > lagoon.min.x - pad && Math.min(ax, bx) < lagoon.max.x + pad
    && Math.max(az, bz) > lagoon.min.z - pad && Math.min(az, bz) < lagoon.max.z + pad;
}

export function buildWater(lagoonMesh: THREE.Mesh, oceanMesh: THREE.Mesh, q: Quality): WaterSurfaces {
  const normals = waterNormals(q.tier === 'low' ? 256 : 512);
  // The ripples blur the mirror anyway, so it never needs more than about one
  // texel per CSS pixel, even on high-DPI screens.
  const res = (pixelRatio: number) => Math.min(pixelRatio, q.reflectionMaxRatio) * q.reflectionScale;
  const pr = res(q.pixelRatio);

  // --- Lagoon ------------------------------------------------------------------
  const lagoonGeo = (lagoonMesh.geometry as THREE.PlaneGeometry).clone();
  const lagoon = new Reflector(lagoonGeo, {
    textureWidth: Math.round(innerWidth * pr),
    textureHeight: Math.round(innerHeight * pr),
    clipBias: 0.002,
    multisample: q.reflectionMsaa,
    shader: {
      name: 'DreamlandLagoon',
      uniforms: {
        ...THREE.UniformsLib.fog,
        color: { value: null },
        tDiffuse: { value: null },
        textureMatrix: { value: null },
        uDistort: { value: 0.012 },
        ...waterUniforms(normals),
      },
      vertexShader: VERT,
      fragmentShader: LAGOON_FRAG,
    },
  });
  const lm = lagoon.material as THREE.ShaderMaterial;
  lm.fog = true;
  lm.uniforms.uWaterColor.value.set('#3a5a45');
  lm.uniforms.uNormalScale.value = 26;
  lm.uniforms.uChop.value = 0.14;
  lm.uniforms.uDistort.value = 0.022;
  lagoon.position.copy(lagoonMesh.position);
  lagoon.rotation.copy(lagoonMesh.rotation);
  lagoon.userData.noPick = false;
  lagoonMesh.parent!.add(lagoon);
  lagoonMesh.parent!.remove(lagoonMesh);
  // The mirror is drawn from inside the lagoon's own draw call. Skip it in
  // passes that only want the scene's depth or normals (ambient occlusion),
  // refresh it every other frame on phones, and draw into it only what can
  // actually be seen in the water from where the viewer stands.
  let frameN = 0;
  const draw = lagoon.onBeforeRender;
  const hidden: THREE.Object3D[] = [];
  const mirror = new THREE.Box3();
  const sphere = new THREE.Sphere();
  const eye = new THREE.Vector3();
  lagoon.onBeforeRender = function (renderer, scene, camera, ...rest) {
    if (scene.overrideMaterial) return;
    if (q.reflectionEvery > 1 && frameN++ % q.reflectionEvery !== 0) return;
    lagoon.geometry.computeBoundingBox();
    mirror.copy(lagoon.geometry.boundingBox!).applyMatrix4(lagoon.matrixWorld);
    const w = mirror.max.y;
    eye.setFromMatrixPosition(camera.matrixWorld);
    const h = eye.y - w;
    if (h > 0.1) {
      scene.traverseVisible((o) => {
        const m = o as THREE.Mesh;
        // the distant town never shows between the buildings round the lake
        if (m.isMesh && m.userData.noMirror) { m.visible = false; hidden.push(m); return; }
        if (!m.isMesh || m === lagoon || !m.frustumCulled || (m as unknown as THREE.InstancedMesh).isInstancedMesh) return;
        const g = m.geometry;
        if (!g.boundingSphere) g.computeBoundingSphere();
        sphere.copy(g.boundingSphere!).applyMatrix4(m.matrixWorld);
        if (sphere.radius > 2500) return; // sky, ground
        if (!seenInMirror(sphere, eye, h, w, mirror)) { m.visible = false; hidden.push(m); }
      });
    }
    draw.call(this, renderer, scene, camera, ...rest);
    for (const m of hidden) m.visible = true;
    hidden.length = 0;
  };

  // --- Ocean -------------------------------------------------------------------
  const boxes: [number, number, number, number, number, number, number, number][] = [
    // x0, x1, z0, z1, y0, y1, daylit, lamplit
    [PIER.x - PIER.w / 2, PIER.x + PIER.w / 2, PIER.rampZ1, PIER.z1, 13, 19, 0.6, 1],
    [-262, -158, 1165, 1420, 17, 66, 0.72, 0.8],
    [LEAPFROG.x - 15, LEAPFROG.x + 15, LEAPFROG.z0, LEAPFROG.z1, 18, 34, 0.5, 0.45],
    [IRON_PIER.x - IRON_PIER.w / 2, IRON_PIER.x + IRON_PIER.w / 2, IRON_PIER.z0, IRON_PIER.z1, 14, 30, 0.45, 0.35],
  ];
  const om = new THREE.ShaderMaterial({
    name: 'DreamlandOcean',
    uniforms: {
      ...skyU,
      ...shadeU,
      ...waterUniforms(normals),
      uFoam: { value: foamTexture(q.tier === 'low' ? 256 : 512) },
      uFoamColor: { value: new THREE.Color('#e9ece8') },
      uShallow: { value: new THREE.Color('#7b937c') },
      uShoreZ: { value: SHORE.water },
      uSea: { value: 1 },
      uFogDensity: { value: 0 },
      uBulbs: { value: 0 },
      uGlow: lookUniforms.uGlow,
      uGlowColor: lookUniforms.uGlowColor,
      uBoxA: { value: boxes.map((b) => new THREE.Vector4(b[0], b[1], b[2], b[3])) },
      uBoxB: { value: boxes.map((b) => new THREE.Vector4(b[4], b[5], b[6], b[7])) },
    },
    vertexShader: OCEAN_VERT,
    fragmentShader: OCEAN_FRAG,
    transparent: true, // so the sand shows through the shallows
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  om.uniforms.uWaterColor.value.set('#2c4d52');
  oceanMesh.material = om;
  oceanMesh.geometry.dispose();
  oceanMesh.geometry = oceanGrid(q.tier === 'low' ? 2 : 1);
  oceanMesh.rotation.set(0, 0, 0);
  oceanMesh.scale.set(1, 1, 1);
  oceanMesh.position.set(0, SEA_LEVEL, 0);
  oceanMesh.receiveShadow = false;
  oceanMesh.frustumCulled = false;
  oceanMesh.renderOrder = -3; // after the sky and stars, before every other see-through thing
  oceanMesh.userData.noMirror = oceanMesh.userData.noAO = true;

  const mats = [lm, om];
  return {
    lagoon,
    ocean: oceanMesh,
    update(dt) {
      for (const m of mats) m.uniforms.uTime.value += dt;
    },
    setSize(w, h, pixelRatio) {
      const k = res(pixelRatio);
      lagoon.getRenderTarget().setSize(Math.round(w * k), Math.round(h * k));
      frameN = 0; // redraw the reflection on the next frame
    },
    setLight({ sunDir, sunColor, ambient, fog, bulbs, sea, wind }) {
      for (const m of mats) {
        m.uniforms.uSunDir.value.copy(sunDir);
        m.uniforms.uSunColor.value.copy(sunColor);
        m.uniforms.uAmbient.value = ambient;
      }
      om.uniforms.uFogDensity.value = fog;
      om.uniforms.uBulbs.value = bulbs;
      om.uniforms.uSea.value = sea;
      // The lake is sheltered: a gale only ruffles it.
      lm.uniforms.uChop.value = 0.14 * (0.55 + 0.45 * wind);
    },
  };
}
