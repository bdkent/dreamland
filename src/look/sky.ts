import * as THREE from 'three';
import type { Quality } from './quality';

// The sky: one dome shader that draws the clear-sky gradient, the sun or moon,
// and a layer of volumetric cloud, plus the uniforms that let the sea, the
// ground and the rain see the same sky.
//
// The clouds are ray-marched, but not every frame. They live in a "cloud map",
// a stereographic picture of the whole upper sky (zenith in the middle, horizon
// on the inscribed circle). A small tile of it is redrawn each frame, so the
// whole sky refreshes about once a second at a small, constant cost, and each
// refresh is averaged with the last to remove the ray-marching noise. Between
// refreshes the dome slides the map along with the wind.

/** Height of the cloud base and thickness of the layer, feet. */
const BASE = 3200;
const THICK = 2200;

/** Shared by everything that looks at the sky; set by atmosphere.ts. */
export const skyU = {
  skSun: { value: new THREE.Vector3(0, 1, 0) },
  /** Light arriving from the sun or moon, as seen on a white cloud. */
  skSunCol: { value: new THREE.Color(1, 1, 1) },
  skHorizon: { value: new THREE.Color() },
  /** Horizon colour on the sun's side of the sky. */
  skSunside: { value: new THREE.Color() },
  skZenith: { value: new THREE.Color() },
  skFog: { value: new THREE.Color() },
  /** How thick the haze on the horizon is, and how much of the sun gets through the weather. */
  skHaze: { value: 0.02 },
  skSunVis: { value: 1 },
  skMoon: { value: 0 },
  skCloudMap: { value: null as THREE.Texture | null },
  /** Feet the clouds have drifted since the cloud map was drawn. */
  skShift: { value: new THREE.Vector2() },
  skFlash: { value: new THREE.Color(0, 0, 0) },
  skFlashDir: { value: new THREE.Vector3(0, 0.2, 1) },
  // The cloud field itself
  skVol: { value: null as THREE.Texture | null },
  skDrift: { value: new THREE.Vector2() },
  skCover: { value: 0.4 },
  /** How much a passing cloud dims the sun on the ground; 0 = off. */
  skShade: { value: 0 },
};

/** The clear sky, the clouds and the horizon haze in a direction. */
export const SKY_GLSL = /* glsl */`
uniform vec3 skSun, skSunCol, skHorizon, skSunside, skZenith, skFog, skFlash, skFlashDir;
uniform float skHaze, skSunVis;
uniform sampler2D skCloudMap;
uniform vec2 skShift;
float skAz( vec3 d ) {
  vec2 a = normalize( d.xz + 1e-5 ), b = normalize( skSun.xz + 1e-5 );
  float c = 0.5 + 0.5 * dot( a, b );
  return c * c * c;
}
// What distance fades to in this direction: the fog, warmed on the sun's side.
vec3 skHazeCol( vec3 d ) { return mix( skFog, skSunside, skAz( d ) * skSunVis * 0.75 ); }
vec3 skClear( vec3 d ) {
  float y = max( d.y, 0.0 );
  vec3 hor = mix( skHorizon, skSunside, skAz( d ) * skSunVis );
  vec3 c = mix( hor, skZenith, 1.0 - exp( -y * 3.6 ) );
  float mu = max( dot( d, skSun ), 0.0 );
  return c + skSunCol * skSunVis * ( pow( mu, 6.0 ) * 0.05 + pow( mu, 48.0 ) * 0.14 + pow( mu, 600.0 ) * 0.5 );
}
vec4 skClouds( vec3 d ) {
  vec3 e = normalize( vec3( d.x, max( d.y, 0.0 ) + 0.02, d.z ) );
  vec2 p = e.xz * ${(BASE + THICK * 0.3).toFixed(1)} / e.y + skShift;
  e = normalize( vec3( p.x, ${(BASE + THICK * 0.3).toFixed(1)}, p.y ) );
  e = normalize( vec3( e.x, max( e.y - 0.02, 0.0 ), e.z ) );
  return texture2D( skCloudMap, e.xz / ( 1.0 + e.y ) * 0.49 + 0.5 );
}
vec3 skLit( vec3 base, vec4 cl, vec3 d ) {
  vec3 c = base * ( 1.0 - cl.a ) + cl.rgb;
  // Lightning inside the cloud, brightest round the strike.
  c += skFlash * ( cl.a * ( 0.12 + 0.9 * pow( max( dot( d, skFlashDir ), 0.0 ), 10.0 ) ) );
  return mix( skHazeCol( d ) + skFlash * 0.12, c, exp( -skHaze / ( max( d.y, 0.0 ) + 0.004 ) ) );
}
vec3 skFull( vec3 d ) { return skLit( skClear( d ), skClouds( d ), d ); }
`;

/** Shape of the cloud field, shared by the ray-marcher and the shadows it casts. */
const FIELD_GLSL = /* glsl */`
uniform highp sampler3D skVol;
uniform vec2 skDrift;
uniform float skCover;
float cloudShape( vec3 p, float h ) {
  vec3 q = vec3( p.x + skDrift.x, p.y, p.z + skDrift.y );
  float n = texture( skVol, q / 13000.0 ).r;
  // A slow, very large pattern gathers the clouds into fields with clear gaps.
  float big = texture( skVol, vec3( q.x / 61000.0, 0.31, q.z / 61000.0 ) ).b;
  float cover = clamp( skCover + ( big - 0.5 ) * 0.7 * ( 1.0 - smoothstep( 0.7, 1.0, skCover ) ), 0.0, 1.2 );
  // Flat bases, heaped tops that thin out with height.
  float top = mix( 1.0 - smoothstep( 0.12, 0.95, h ), 1.0 - smoothstep( 0.75, 1.0, h ), smoothstep( 0.6, 1.0, skCover ) );
  float g = smoothstep( 0.0, 0.07, h ) * top;
  return clamp( ( n * ( 0.55 + 0.45 * g ) - ( 1.0 - cover ) ) / 0.32, 0.0, 1.0 ) * smoothstep( 0.0, 0.2, g );
}
`;

/** `cloudShade(worldPos)`: 1 in sunshine, less under a cloud. Uses skU uniforms. */
export const CLOUD_SHADE_GLSL = /* glsl */`
uniform float skShade;
uniform vec3 skSunShade;
${FIELD_GLSL}
float cloudShade( vec3 w ) {
  if ( skShade <= 0.0 ) return 1.0;
  vec3 p = w + skSunShade * ( ( ${(BASE + THICK * 0.2).toFixed(1)} - w.y ) / max( skSunShade.y, 0.2 ) );
  return 1.0 - skShade * smoothstep( 0.0, 0.5, cloudShape( p, 0.2 ) );
}
`;
/** The sun direction again, under a name that never clashes with SKY_GLSL. */
export const shadeU = { skShade: skyU.skShade, skSunShade: skyU.skSun, skVol: skyU.skVol, skDrift: skyU.skDrift, skCover: skyU.skCover };

/** Make the sun on a lit material dim where a cloud passes over. Wraps any onBeforeCompile already there. */
export function receiveCloudShade(m: THREE.Material) {
  if (m.userData.cloudShade || !(m as THREE.MeshStandardMaterial).isMeshStandardMaterial) return;
  m.userData.cloudShade = true;
  const before = m.onBeforeCompile;
  const key = m.customProgramCacheKey.bind(m);
  m.onBeforeCompile = (shader, renderer) => {
    before.call(m, shader, renderer);
    Object.assign(shader.uniforms, shadeU);
    const lights = THREE.ShaderChunk.lights_fragment_begin.replace(
      'getDirectionalLightInfo( directionalLight, directLight );',
      'getDirectionalLightInfo( directionalLight, directLight );\n\t\tdirectLight.color *= skCloud;',
    );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${CLOUD_SHADE_GLSL}`)
      .replace('#include <lights_fragment_begin>', `float skCloud = cloudShade( cameraPosition - vViewPosition * mat3( viewMatrix ) );\n${lights}`);
  };
  m.customProgramCacheKey = () => `${key()}|shade`;
  m.needsUpdate = true;
}

const QUAD_VERT = /* glsl */`
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;

/** A 64-cube of tileable noise, drawn by the GPU: r = billowy base shape, g = fine erosion, b = broad smooth noise. */
function noiseVolume(renderer: THREE.WebGLRenderer) {
  const N = 64;
  const rt = new THREE.WebGL3DRenderTarget(N, N, N, { depthBuffer: false });
  const t = rt.texture;
  t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = false;
  const mat = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { uZ: { value: 0 } },
    vertexShader: QUAD_VERT,
    fragmentShader: /* glsl */`
      uniform float uZ; varying vec2 vUv;
      vec3 h3( vec3 p ) {
        uvec3 q = uvec3( ivec3( p ) ) * uvec3( 1597334673u, 3812015801u, 2798796415u );
        uint n = q.x ^ q.y ^ q.z;
        return vec3( ( uvec3( n ) * uvec3( 1597334673u, 3812015801u, 2798796415u ) ) >> 8 ) / 16777215.0;
      }
      float value( vec3 p, float per ) {
        vec3 i = floor( p ), f = fract( p ); f = f * f * f * ( f * ( f * 6.0 - 15.0 ) + 10.0 );
        #define V( o ) h3( mod( i + o, per ) + per * 7.0 ).x
        return mix( mix( mix( V( vec3( 0, 0, 0 ) ), V( vec3( 1, 0, 0 ) ), f.x ), mix( V( vec3( 0, 1, 0 ) ), V( vec3( 1, 1, 0 ) ), f.x ), f.y ),
                    mix( mix( V( vec3( 0, 0, 1 ) ), V( vec3( 1, 0, 1 ) ), f.x ), mix( V( vec3( 0, 1, 1 ) ), V( vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
      }
      float worley( vec3 p, float per ) {
        vec3 i = floor( p ), f = fract( p ); float d = 1.0;
        for ( int x = -1; x <= 1; x++ ) for ( int y = -1; y <= 1; y++ ) for ( int z = -1; z <= 1; z++ ) {
          vec3 o = vec3( x, y, z );
          vec3 r = o + h3( mod( i + o, per ) + per * 3.0 ) - f;
          d = min( d, dot( r, r ) );
        }
        return 1.0 - sqrt( d );
      }
      void main() {
        vec3 p = vec3( vUv, uZ );
        float v = value( p * 4.0, 4.0 ) * 0.5 + value( p * 8.0, 8.0 ) * 0.28 + value( p * 16.0, 16.0 ) * 0.14 + value( p * 32.0, 32.0 ) * 0.08;
        float w = worley( p * 5.0, 5.0 ) * 0.6 + worley( p * 11.0, 11.0 ) * 0.27 + worley( p * 22.0, 22.0 ) * 0.13;
        float fine = worley( p * 7.0, 7.0 ) * 0.5 + worley( p * 15.0, 15.0 ) * 0.32 + worley( p * 29.0, 29.0 ) * 0.18;
        // Smooth noise carved into billows by the inverted cells; stretched to fill 0..1.
        float base = clamp( ( mix( v, w, 0.55 ) - 0.3 ) / 0.42, 0.0, 1.0 );
        gl_FragColor = vec4( base, clamp( ( fine - 0.25 ) / 0.55, 0.0, 1.0 ), smoothstep( 0.2, 0.8, v ), 1.0 );
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
  const scene = new THREE.Scene();
  scene.add(quad);
  const cam = new THREE.Camera();
  quad.frustumCulled = false;
  const prev = renderer.getRenderTarget();
  for (let z = 0; z < N; z++) {
    mat.uniforms.uZ.value = (z + 0.5) / N;
    renderer.setRenderTarget(rt, z);
    renderer.render(scene, cam);
  }
  renderer.setRenderTarget(prev);
  mat.dispose();
  quad.geometry.dispose();
  return t;
}

export interface CloudLight {
  /** Light from the sky on cloud tops and from below on the bases. */
  top: THREE.Color;
  bottom: THREE.Color;
  /** Optical density: thin fair-weather cloud to a storm's. */
  density: number;
}

export interface SkyDome {
  dome: THREE.Mesh;
  stars: THREE.Points;
  /** Redraw the whole cloud map now, `n` times over to settle the noise. */
  refresh(n: number): void;
  /** Move the clouds and redraw the next tile. */
  update(dt: number, viewer: THREE.Vector3, wind: THREE.Vector2): void;
  light: CloudLight;
}

export function createSky(renderer: THREE.WebGLRenderer, q: Quality): SkyDome {
  skyU.skVol.value = noiseVolume(renderer);
  const size = { low: 768, medium: 1536, high: 2048, ultra: 2048 }[q.level];
  const steps = q.tier === 'low' ? 26 : q.level === 'medium' ? 44 : 60;
  const TILES = q.tier === 'low' ? 6 : 8; // per side
  const target = () => {
    const rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, depthBuffer: false });
    rt.scissorTest = true;
    return rt;
  };
  let front = target(), back = target();
  const light: CloudLight = { top: new THREE.Color(), bottom: new THREE.Color(), density: 1 };

  const march = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: {
      ...skyU,
      uPrev: { value: null },
      uPrevShift: { value: new THREE.Vector2() },
      uKeep: { value: 0 },
      uFrame: { value: 0 },
      uTop: { value: light.top },
      uBottom: { value: light.bottom },
      uDensity: { value: 1 },
    },
    vertexShader: QUAD_VERT,
    fragmentShader: /* glsl */`
      varying vec2 vUv;
      uniform vec3 skSun, skSunCol, uTop, uBottom;
      uniform sampler2D uPrev; uniform vec2 uPrevShift;
      uniform float uKeep, uFrame, uDensity;
      ${FIELD_GLSL}
      const float B = ${BASE.toFixed(1)}, H = ${THICK.toFixed(1)};
      float field( vec3 p, bool fine ) {
        float h = ( p.y - B ) / H;
        if ( h <= 0.0 || h >= 1.0 ) return 0.0;
        float d = cloudShape( p, h );
        if ( fine && d > 0.0 ) {
          vec3 q = vec3( p.x + skDrift.x, p.y, p.z + skDrift.y );
          float e = texture( skVol, q / 2900.0 ).g * 0.65 + texture( skVol, q.yzx / 1050.0 ).g * 0.35;
          // Wispy at the base, cauliflower at the top.
          e = mix( 1.0 - e, e, smoothstep( 0.05, 0.3, h ) );
          d = clamp( ( d - ( 1.0 - e ) * 0.62 * ( 1.0 - d * 0.55 ) ) / 0.6, 0.0, 1.0 );
        }
        return d;
      }
      float hg( float mu, float g ) { float k = 1.0 + g * g - 2.0 * g * mu; return ( 1.0 - g * g ) / ( k * sqrt( k ) ); }
      float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
      void main() {
        vec2 s = ( vUv - 0.5 ) / 0.49;
        float r2 = dot( s, s );
        if ( r2 > 1.05 ) { gl_FragColor = vec4( 0.0 ); return; }
        vec3 d = vec3( 2.0 * s.x, max( 1.0 - r2, 0.0 ), 2.0 * s.y ) / ( 1.0 + r2 );
        // The cloud deck curves down to the horizon a little sooner than a flat one would.
        vec3 e = normalize( vec3( d.x, d.y + 0.02, d.z ) );
        float t0 = B / e.y, len = min( H / e.y, 13000.0 );
        float dt = len / float( ${steps} );
        float t = t0 + dt * fract( ign( gl_FragCoord.xy ) + uFrame * 0.61803399 );
        float sigma = 0.011 * uDensity;
        float mu = dot( e, skSun );
        // Bright silver edges toward the sun, soft fill everywhere else.
        float phase = 0.62 + 0.3 * min( hg( mu, 0.62 ), 5.0 ) + 0.1 * hg( mu, -0.25 );
        float T = 1.0; vec3 L = vec3( 0.0 );
        for ( int i = 0; i < ${steps}; i++ ) {
          vec3 p = e * t;
          float dn = field( p, true );
          if ( dn > 0.004 ) {
            float tau = 0.0, sl = 70.0;
            vec3 lp = p;
            for ( int j = 0; j < ${q.tier === 'low' ? 3 : 5}; j++ ) { lp += skSun * sl; tau += field( lp, j < 2 ) * sl; sl *= 1.7; }
            tau *= sigma;
            // Straight-through light plus a wide, weaker term for light scattered many times.
            float sun = exp( -tau ) * 0.75 + exp( -tau * 0.22 ) * 0.33;
            float h = clamp( ( p.y - B ) / H, 0.0, 1.0 );
            // Undersides darken where the cloud above them is thick.
            vec3 amb = mix( uBottom, uTop, smoothstep( 0.0, 0.55, h ) ) * mix( 1.12, 0.72, dn );
            float a = 1.0 - exp( -dn * sigma * dt );
            L += T * a * ( skSunCol * sun * phase + amb );
            T *= 1.0 - a;
            if ( T < 0.01 ) break;
          }
          t += dt;
        }
        vec4 c = vec4( L, 1.0 - T );
        if ( uKeep > 0.0 ) {
          vec2 pp = e.xz * ( B + H * 0.3 ) / e.y + uPrevShift;
          vec3 o = normalize( vec3( pp.x, B + H * 0.3, pp.y ) );
          o = normalize( vec3( o.x, max( o.y - 0.02, 0.0 ), o.z ) );
          c = mix( c, texture2D( uPrev, o.xz / ( 1.0 + o.y ) * 0.49 + 0.5 ), uKeep );
        }
        gl_FragColor = c;
      }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), march);
  quad.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(quad);
  const cam = new THREE.Camera();

  // Drift of the clouds when the front map was drawn, and when the back one was begun.
  const drift = new THREE.Vector2(), frontAt = new THREE.Vector2(), backAt = new THREE.Vector2();
  let tile = 0, frameN = 0, fresh = true;
  const draw = (x: number, y: number, w: number, h: number) => {
    const prev = renderer.getRenderTarget(), clear = renderer.autoClear;
    renderer.autoClear = false;
    back.scissor.set(x, y, w, h);
    renderer.setRenderTarget(back);
    renderer.render(scene, cam);
    renderer.setRenderTarget(prev);
    renderer.autoClear = clear;
  };
  const begin = (keep: number) => {
    const u = march.uniforms;
    backAt.copy(drift);
    skyU.skDrift.value.copy(drift);
    u.uPrev.value = front.texture;
    u.uPrevShift.value.copy(backAt).sub(frontAt);
    u.uKeep.value = keep;
    u.uFrame.value = frameN++ % 64;
    u.uDensity.value = light.density;
  };
  const swap = () => {
    [front, back] = [back, front];
    frontAt.copy(backAt);
    skyU.skCloudMap.value = front.texture;
    skyU.skShift.value.copy(drift).sub(frontAt);
    tile = 0;
  };

  // --- Dome ---------------------------------------------------------------------
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyU,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 p = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vDir;
      uniform float skMoon;
      ${SKY_GLSL}
      float mh( vec2 p ) { return fract( sin( dot( p, vec2( 41.3, 289.1 ) ) ) * 43758.5 ); }
      float mn( vec2 p ) {
        vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
        return mix( mix( mh( i ), mh( i + vec2( 1, 0 ) ), f.x ), mix( mh( i + vec2( 0, 1 ) ), mh( i + vec2( 1, 1 ) ), f.x ), f.y );
      }
      void main() {
        vec3 d = normalize( vDir );
        vec3 c = skClear( d );
        float mu = dot( d, skSun );
        if ( skMoon > 0.5 ) {
          // A gibbous moon, a shade larger than life, with its dark seas.
          vec3 mx = normalize( cross( vec3( 0.0, 1.0, 0.0 ), skSun ) ), my = cross( skSun, mx );
          vec2 m = vec2( dot( d, mx ), dot( d, my ) ) / 0.0085;
          float r = length( m );
          if ( mu > 0.0 && r < 1.05 ) {
            float z = sqrt( max( 1.0 - r * r, 0.0 ) );
            float lit = smoothstep( -0.05, 0.4, dot( vec3( m, z ), normalize( vec3( 0.75, 0.1, 0.65 ) ) ) );
            float seas = smoothstep( 0.42, 0.62, mn( m * 1.7 + 3.0 ) * 0.7 + mn( m * 5.0 ) * 0.3 );
            c += vec3( 1.0, 0.95, 0.84 ) * lit * ( 1.5 - 0.7 * seas ) * ( 1.0 - smoothstep( 0.94, 1.05, r ) ) * skSunVis;
          }
        } else c += skSunCol * skSunVis * smoothstep( 0.99994, 0.99997, mu ) * 14.0;
        gl_FragColor = vec4( skLit( c, skClouds( d ), d ), 1.0 );
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6000, 48, 24), domeMat);
  dome.frustumCulled = false;
  dome.renderOrder = 10; // after the solid buildings, so only open sky is shaded
  dome.userData.noAO = true;
  dome.userData.noPick = true;

  const stars = starField();
  return {
    dome,
    stars,
    light,
    refresh(n) {
      for (let i = 0; i < n; i++) {
        begin(i ? 1 - 1 / (i + 1) : 0);
        draw(0, 0, size, size);
        swap();
      }
      fresh = false;
    },
    update(dt, viewer, wind) {
      dome.position.copy(viewer);
      stars.position.copy(viewer);
      (stars.material as THREE.ShaderMaterial).uniforms.uTime.value += dt;
      if (dt <= 0) return;
      if (fresh) this.refresh(1);
      drift.addScaledVector(wind, dt);
      skyU.skShift.value.copy(drift).sub(frontAt);
      if (tile === 0) begin(0.7);
      const s = Math.ceil(size / TILES);
      draw((tile % TILES) * s, Math.floor(tile / TILES) * s, s, s);
      if (++tile >= TILES * TILES) swap();
    },
  };
}

function starField() {
  const pts: number[] = [], cols: number[] = [], phase: number[] = [];
  let s = 12345;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1800; i++) {
    const u = r() * Math.PI * 2, v = Math.asin(0.05 + r() * 0.95);
    const R = 5500;
    pts.push(Math.cos(u) * Math.cos(v) * R, Math.sin(v) * R, Math.sin(u) * Math.cos(v) * R);
    // The park's glow and the summer haze wash out all but the brighter stars.
    const b = 0.1 + Math.pow(r(), 5) * 1.3, t = r();
    cols.push(b * (0.85 + 0.3 * t), b * 0.95, b * (1.15 - 0.3 * t));
    phase.push(r() * 50);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.setAttribute('phase', new THREE.Float32BufferAttribute(phase, 1));
  const p = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { ...skyU, uTime: { value: 0 } },
    vertexShader: /* glsl */`
      attribute vec3 color; attribute float phase;
      uniform float uTime;
      varying vec3 vC;
      ${SKY_GLSL}
      void main() {
        vec3 d = normalize( position );
        // Twinkle more near the horizon; hide behind cloud and haze.
        float tw = 1.0 - ( 0.15 + 0.35 * ( 1.0 - d.y ) ) * ( 0.5 + 0.5 * sin( uTime * ( 4.0 + fract( phase ) * 5.0 ) + phase ) );
        vC = color * tw * pow( 1.0 - skClouds( d ).a, 2.0 ) * exp( -skHaze * 3.0 / ( d.y + 0.01 ) );
        gl_Position = ( projectionMatrix * modelViewMatrix * vec4( position, 1.0 ) ).xyww;
        gl_PointSize = 1.2 + 1.6 * smoothstep( 0.3, 1.2, color.g );
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vC;
      void main() { gl_FragColor = vec4( vC, 1.0 ); }`,
  }));
  p.frustumCulled = false;
  p.renderOrder = -4;
  p.userData.noAO = p.userData.noPick = true;
  return p;
}
