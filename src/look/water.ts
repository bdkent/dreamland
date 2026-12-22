import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { Quality } from './quality';
import { waterNormals } from './textures';

// Lagoon: a planar mirror (the tower and, at night, every bulb reflected in
// still water), roughened by two scrolling normal maps.
// Ocean: no mirror, it reflects an analytic sky instead, with surf lapping at
// the beach.

const COMMON = /* glsl */`
uniform sampler2D uNormal;
uniform float uTime;
uniform float uNormalScale;
uniform float uChop;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uWaterColor;
uniform vec3 uSkyHorizon;
uniform vec3 uSkyZenith;
uniform float uAmbient;
varying vec3 vW;

vec3 waterNormal( vec2 p ) {
  vec2 uv0 = p / uNormalScale + vec2( uTime * 0.012, uTime * 0.007 );
  vec2 uv1 = p / ( uNormalScale * 2.7 ) - vec2( uTime * 0.005, -uTime * 0.009 );
  vec3 a = texture2D( uNormal, uv0 ).xyz * 2.0 - 1.0;
  vec3 b = texture2D( uNormal, uv1 ).xyz * 2.0 - 1.0;
  vec3 n = vec3( a.xy + b.xy, a.z * b.z );
  return normalize( vec3( n.x * uChop, 1.0, n.y * uChop ) );
}
vec3 skyColor( vec3 dir ) {
  float t = pow( clamp( dir.y, 0.0, 1.0 ), 0.5 );
  return mix( uSkyHorizon, uSkyZenith, t );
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

const OCEAN_FRAG = /* glsl */`
uniform float uShore;
uniform vec3 uWetSand;
uniform vec3 uFoamColor;
${COMMON}
#include <common>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
void main() {
  #include <logdepthbuf_fragment>
  float d = vW.z - uShore;
  float dist = length( cameraPosition - vW );
  // Two copies of the ripple field, one rotated and rescaled, blended by a slow
  // large-scale mask so the 50 ft repeat never lines up into a visible grid.
  vec2 rp = mat2( 0.8, -0.6, 0.6, 0.8 ) * vW.xz * 1.37 + 91.0;
  float mask = smoothstep( 0.3, 0.7, texture2D( uNormal, vW.xz / 900.0 ).x );
  vec3 n = normalize( mix( waterNormal( vW.xz ), waterNormal( rp ), mask ) );
  // Larger swells, and calmer-looking water toward the horizon to hide tiling.
  vec3 n3 = texture2D( uNormal, vW.xz / 310.0 + vec2( uTime * 0.002, 0.0 ) ).xyz * 2.0 - 1.0;
  n = normalize( n + vec3( n3.x, 0.0, n3.y ) * 0.25 );
  n = normalize( mix( n, vec3( 0.0, 1.0, 0.0 ), smoothstep( 90.0, 1400.0, dist ) * 0.93 ) );
  vec3 v = normalize( cameraPosition - vW );
  float cosT = clamp( dot( n, v ), 0.0, 1.0 );
  float F = 0.02 + 0.98 * pow( 1.0 - cosT, 5.0 );
  vec3 r = reflect( -v, n );
  vec3 refl = skyColor( r );
  vec3 spec = uSunColor * pow( max( dot( r, uSunDir ), 0.0 ), 300.0 ) * 5.0;
  vec3 body = mix( uWaterColor * 1.25, uWaterColor, smoothstep( 0.0, 200.0, d ) ) * uAmbient;
  vec3 col = mix( body, refl, F ) + spec;
  // Surf: bands of foam running up the beach, fading out to sea.
  float wave = sin( d * 0.22 - uTime * 0.9 + sin( vW.x * 0.013 ) * 2.0 );
  float n2 = texture2D( uNormal, vW.xz / 37.0 ).x;
  float foam = smoothstep( 0.75, 1.0, wave + n2 * 0.4 ) * ( 1.0 - smoothstep( 6.0, 80.0, d ) );
  float swash = 1.0 - smoothstep( 0.0, 10.0 + sin( uTime * 0.45 + vW.x * 0.01 ) * 5.0, d );
  col = mix( col, uFoamColor * uAmbient, clamp( foam * 0.7 + swash * 0.8, 0.0, 1.0 ) );
  col = mix( col, uWetSand * uAmbient, 1.0 - smoothstep( -4.0, 2.0, d ) );
  gl_FragColor = vec4( col, 1.0 );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

function waterUniforms(normals: THREE.Texture) {
  return {
    uNormal: { value: normals },
    uTime: { value: 0 },
    uNormalScale: { value: 22 },
    uChop: { value: 0.35 },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunColor: { value: new THREE.Color(1, 1, 1) },
    uWaterColor: { value: new THREE.Color('#2e5a52') },
    uSkyHorizon: { value: new THREE.Color('#c9d8e6') },
    uSkyZenith: { value: new THREE.Color('#5d8fc6') },
    uAmbient: { value: 1 },
  };
}

export interface WaterSurfaces {
  lagoon: Reflector;
  ocean: THREE.Mesh;
  update(dt: number): void;
  /** Window size in CSS pixels and the renderer's current pixel ratio. */
  setSize(w: number, h: number, pixelRatio: number): void;
  /** Sun direction and colors from the atmosphere. */
  setLight(o: { sunDir: THREE.Vector3; sunColor: THREE.Color; horizon: THREE.Color; zenith: THREE.Color; ambient: number }): void;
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

export function buildWater(lagoonMesh: THREE.Mesh, oceanMesh: THREE.Mesh, shore: number, q: Quality): WaterSurfaces {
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
  const om = new THREE.ShaderMaterial({
    name: 'DreamlandOcean',
    uniforms: {
      ...THREE.UniformsLib.fog,
      textureMatrix: { value: new THREE.Matrix4() },
      uShore: { value: shore },
      uWetSand: { value: new THREE.Color('#a8946c') },
      uFoamColor: { value: new THREE.Color('#eef0ea') },
      ...waterUniforms(normals),
    },
    vertexShader: VERT,
    fragmentShader: OCEAN_FRAG,
    fog: true,
  });
  om.uniforms.uWaterColor.value.set('#1f4c58');
  om.uniforms.uNormalScale.value = 53;
  om.uniforms.uChop.value = 0.55;
  oceanMesh.material = om;
  // Lift the sea over the sand so the waterline is drawn by the shader.
  const g = oceanMesh.geometry as THREE.PlaneGeometry;
  const depth = g.parameters.height;
  oceanMesh.position.y = 0.08;
  oceanMesh.position.z = shore - 12 + depth / 2;
  oceanMesh.receiveShadow = false;
  // Reach the horizon from the top of the tower.
  oceanMesh.scale.set(5, 4, 1);
  oceanMesh.position.z = shore - 12 + (depth * 4) / 2;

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
    setLight({ sunDir, sunColor, horizon, zenith, ambient }) {
      for (const m of mats) {
        m.uniforms.uSunDir.value.copy(sunDir);
        m.uniforms.uSunColor.value.copy(sunColor);
        m.uniforms.uSkyHorizon.value.copy(horizon);
        m.uniforms.uSkyZenith.value.copy(zenith);
        m.uniforms.uAmbient.value = ambient;
      }
    },
  };
}
