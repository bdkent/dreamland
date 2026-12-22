import * as THREE from 'three';
import type { Quality } from './quality';
import { lookUniforms } from './surfaces';

// Rain: streaks falling round the viewer and little crowns where they land.
//
// A "roof map", the height of the topmost surface seen from straight above, is
// drawn once. It keeps rain out of the buildings, off the ground under
// balconies and piers (src/look/surfaces.ts reads it to decide what gets wet),
// and puts the splashes on whatever the drop would really hit.

/** x0, z0, width, depth of the mapped area, feet. */
const AREA = new THREE.Vector4(-440, -170, 960, 1640);
const HIGH = 420;

export interface RoofMap {
  /** Height of the highest thing at (x, z); below ground outside the map. */
  at(x: number, z: number): number;
}

/** Draw the roof map and hand it to the shaders. `skip` lists things that move or don't stop rain. */
export function buildRoofMap(renderer: THREE.WebGLRenderer, scene: THREE.Scene, world: THREE.Object3D, skip: THREE.Object3D[]): RoofMap {
  const W = 960, H = 1640;
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const cam = new THREE.OrthographicCamera(-AREA.z / 2, AREA.z / 2, AREA.w / 2, -AREA.w / 2, 1, HIGH + 40);
  cam.position.set(AREA.x + AREA.z / 2, HIGH, AREA.y + AREA.w / 2);
  cam.up.set(0, 0, -1);
  cam.lookAt(cam.position.x, 0, cam.position.z);
  cam.updateMatrixWorld();
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      varying float vY;
      void main() {
        vec4 w = vec4( position, 1.0 );
        #ifdef USE_INSTANCING
          w = instanceMatrix * w;
        #endif
        w = modelMatrix * w;
        vY = w.y;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      varying float vY;
      void main() { gl_FragColor = vec4( vY, 0.0, 0.0, 1.0 ); }`,
  });
  const hidden: THREE.Object3D[] = [];
  const hide = (o: THREE.Object3D) => { if (o.visible) { o.visible = false; hidden.push(o); } };
  for (const o of scene.children) if (o !== world) hide(o);
  for (const o of skip) hide(o);
  world.traverse((o) => {
    if (o.userData.dynamic || (o as THREE.Sprite).isSprite || (o as THREE.Points).isPoints || (o as THREE.Line).isLine) hide(o);
    const m = (o as THREE.Mesh).material as THREE.Material | undefined;
    if (m && !Array.isArray(m) && (m.blending === THREE.AdditiveBlending || (m.transparent && !m.depthWrite))) hide(o);
  });
  const prev = renderer.getRenderTarget(), over = scene.overrideMaterial, bg = scene.background;
  const clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
  scene.overrideMaterial = mat;
  scene.background = null;
  renderer.setRenderTarget(rt);
  renderer.setClearColor(0x000000, 0);
  renderer.clear();
  renderer.render(scene, cam);
  const px = new Uint16Array(W * H * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
  renderer.setRenderTarget(prev);
  renderer.setClearColor(clear, alpha);
  scene.overrideMaterial = over;
  scene.background = bg;
  for (const o of hidden) o.visible = true;
  mat.dispose();
  lookUniforms.uRoof.value = rt.texture;
  lookUniforms.uRoofBox.value.copy(AREA);
  return {
    at(x, z) {
      const i = Math.floor(((x - AREA.x) / AREA.z) * W), j = Math.floor((1 - (z - AREA.y) / AREA.w) * H);
      if (i < 0 || j < 0 || i >= W || j >= H) return -50;
      return THREE.DataUtils.fromHalfFloat(px[(j * W + i) * 4]);
    },
  };
}

export interface Rain {
  group: THREE.Group;
  update(dt: number, viewer: THREE.Vector3, s: { rain: number; wind: number; flash: number; light: THREE.Color }): void;
}

const ROOF_GLSL = /* glsl */`
uniform sampler2D uRoof; uniform vec4 uRoofBox;
uniform sampler2D uGlowMap; uniform vec4 uGlowBox; uniform float uGlow; uniform vec3 uGlowColor;
float roofAt( vec2 p ) {
  vec2 uv = ( p - uRoofBox.xy ) / uRoofBox.zw;
  if ( uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0 ) return -2.0;
  return texture2D( uRoof, vec2( uv.x, 1.0 - uv.y ) ).r;
}
// Bulb light reaching a drop: rain near the lamps glows gold.
vec3 bulbLight( vec3 p ) {
  vec2 uv = ( p.xz - uGlowBox.xy ) / uGlowBox.zw;
  vec2 g = texture2D( uGlowMap, uv ).rg;
  return uGlowColor * uGlow * ( g.r * 2.0 + g.g * 2.4 ) * exp( -max( p.y - 40.0, 0.0 ) / 40.0 );
}
`;

export function createRain(q: Quality): Rain {
  const group = new THREE.Group();
  group.name = 'rain';
  group.visible = false;
  const N = { low: 2600, medium: 7000, high: 11000, ultra: 15000 }[q.level];
  const S = { low: 160, medium: 450, high: 700, ultra: 900 }[q.level];
  let s = 991;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const seeds = (n: number) => {
    const a = new Float32Array(n * 4);
    for (let i = 0; i < a.length; i++) a[i] = r();
    return new THREE.InstancedBufferAttribute(a, 4);
  };
  const shared = {
    uRoof: lookUniforms.uRoof, uRoofBox: lookUniforms.uRoofBox,
    uGlowMap: lookUniforms.uGlowMap, uGlowBox: lookUniforms.uGlowBox, uGlow: lookUniforms.uGlow, uGlowColor: lookUniforms.uGlowColor,
    uTime: { value: 0 }, uRain: { value: 0 }, uLight: { value: new THREE.Color() }, uEye: { value: new THREE.Vector3() },
    /** Feet the whole field has been carried, so gusts never make it jump. */
    uCarried: { value: new THREE.Vector3() }, uVel: { value: new THREE.Vector3(0, -27, 0) },
  };

  // --- Falling streaks ------------------------------------------------------------
  const quad = new THREE.InstancedBufferGeometry();
  quad.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  quad.setIndex([0, 1, 2, 0, 2, 3]);
  quad.setAttribute('seed', seeds(N));
  quad.instanceCount = N;
  const drops = new THREE.Mesh(quad, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: shared,
    vertexShader: /* glsl */`
      attribute vec4 seed;
      uniform vec3 uEye, uCarried, uVel, uLight; uniform float uRain;
      varying float vA; varying float vX; varying vec3 vC;
      ${ROOF_GLSL}
      void main() {
        // Two shells: thick rain close by, a wider, sparser one behind it.
        float outer = step( 0.55, seed.w );
        vec3 box = mix( vec3( 44.0, 34.0, 44.0 ), vec3( 130.0, 70.0, 130.0 ), outer );
        float speed = 0.85 + 0.3 * fract( seed.w * 17.0 );
        vec3 p = seed.xyz * box + uCarried * speed;
        p = uEye + mod( p - uEye + box * 0.5, box ) - box * 0.5;
        vec3 dir = normalize( uVel );
        vec3 view = p - uEye;
        float dist = length( view );
        float len = ( 0.5 + 0.6 * fract( seed.w * 31.0 ) ) * ( 1.0 + outer * 0.8 );
        // Never thinner than about a pixel, but fainter instead.
        float wide = max( 0.011, dist * 0.0009 );
        vec3 side = normalize( cross( dir, view ) );
        vec3 w = p - dir * len * position.y + side * wide * position.x;
        vX = position.x;
        vA = ( 0.011 / wide ) * 0.55 + 0.2;
        vA *= smoothstep( 1.5, 7.0, dist ) * ( 1.0 - smoothstep( 0.36, 0.5, dist / box.x ) );
        vA *= step( fract( seed.w * 53.0 ), uRain ) * step( roofAt( p.xz ), p.y + 0.3 );
        vC = uLight + bulbLight( p );
        gl_Position = vA > 0.001 ? projectionMatrix * viewMatrix * vec4( w, 1.0 ) : vec4( 0.0, 0.0, 2.0, 1.0 );
      }`,
    fragmentShader: /* glsl */`
      varying float vA; varying float vX; varying vec3 vC;
      void main() { gl_FragColor = vec4( vC, vA * ( 1.0 - vX * vX ) ); }`,
  }));

  // --- Splashes ---------------------------------------------------------------------
  const sg = new THREE.InstancedBufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  sg.setIndex([0, 1, 2, 0, 2, 3]);
  sg.setAttribute('seed', seeds(S));
  sg.instanceCount = S;
  const splashes = new THREE.Mesh(sg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: shared,
    vertexShader: /* glsl */`
      attribute vec4 seed;
      uniform vec3 uEye, uLight; uniform float uRain, uTime;
      varying vec2 vP; varying float vT; varying vec3 vC;
      ${ROOF_GLSL}
      float h1( float n ) { return fract( sin( n ) * 43758.5453 ); }
      void main() {
        float t = uTime * ( 2.6 + seed.w ) + seed.z * 10.0;
        float id = floor( t );
        vT = fract( t );
        // A new place each time, denser near the viewer.
        float a = h1( id * 12.99 + seed.x * 78.2 ) * 6.2832, rr = h1( id * 39.35 + seed.y * 11.1 );
        vec2 xz = uEye.xz + vec2( cos( a ), sin( a ) ) * ( 2.5 + rr * rr * 42.0 );
        float y = roofAt( xz );
        vec3 view = vec3( xz.x, y, xz.y ) - uEye;
        vec3 side = normalize( vec3( -view.z, 0.0, view.x ) );
        float size = 0.13 + 0.12 * seed.w;
        vec3 w = vec3( xz.x, y + 0.02, xz.y ) + side * position.x * size * ( 0.5 + vT ) + vec3( 0.0, position.y * size * 1.5, 0.0 );
        vP = position.xy;
        vC = uLight + bulbLight( w );
        // Only on surfaces below eye level; those above would show their edges.
        bool on = y > -1.5 && y < uEye.y - 1.0 && seed.w < uRain;
        gl_Position = on ? projectionMatrix * viewMatrix * vec4( w, 1.0 ) : vec4( 0.0, 0.0, 2.0, 1.0 );
      }`,
    fragmentShader: /* glsl */`
      varying vec2 vP; varying float vT; varying vec3 vC;
      void main() {
        // A crown of droplets thrown up and falling back.
        float a = 0.0;
        for ( int i = 0; i < 5; i++ ) {
          float k = ( float( i ) - 2.0 ) / 2.0;
          vec2 c = vec2( k * ( 0.25 + 0.65 * vT ), ( 0.55 + 0.35 * ( 1.0 - k * k ) ) * 4.0 * vT * ( 1.0 - vT ) );
          a += 1.0 - smoothstep( 0.03, 0.13, length( ( vP - c ) * vec2( 1.0, 0.8 ) ) );
        }
        a += ( 1.0 - smoothstep( 0.0, 0.12, vP.y ) ) * ( 1.0 - abs( vP.x ) ) * 0.6;
        gl_FragColor = vec4( vC, min( a, 1.0 ) * ( 1.0 - vT ) * 0.5 );
      }`,
  }));
  for (const m of [drops, splashes]) {
    m.frustumCulled = false;
    m.renderOrder = 6;
    m.userData.noAO = m.userData.noPick = m.userData.noMirror = true;
    group.add(m);
  }
  splashes.renderOrder = 5;

  return {
    group,
    update(dt, viewer, { rain, wind, flash, light }) {
      group.visible = rain > 0.01 && !!lookUniforms.uRoof.value;
      if (!group.visible) return;
      shared.uTime.value += dt;
      // Gusts: the slant wanders a little.
      const gust = 1 + 0.35 * Math.sin(shared.uTime.value * 0.7) + 0.2 * Math.sin(shared.uTime.value * 1.9);
      shared.uVel.value.set(-0.6 * wind * gust, -27, -3.1 * wind * gust);
      shared.uCarried.value.addScaledVector(shared.uVel.value, dt);
      shared.uRain.value = rain;
      shared.uLight.value.copy(light).addScalar(flash * 0.6);
      shared.uEye.value.copy(viewer);
    },
  };
}

export interface Bolt {
  mesh: THREE.Mesh;
  /** `seed` changes with each strike; the bolt shows while `flash` is bright. */
  update(viewer: THREE.Vector3, strike: THREE.Vector3, seed: number, flash: number): void;
}

/** The visible bolt: a jagged ribbon with a few forks, rebuilt for each strike. */
export function createBolt(): Bolt {
  const MAX = 90;
  const pos = new Float32Array(MAX * 12), idx: number[] = [];
  for (let i = 0; i < MAX; i++) idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  const mat = new THREE.MeshBasicMaterial({ color: '#cdd6ff', side: THREE.DoubleSide, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
  const mesh = new THREE.Mesh(g, mat);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = -2;
  mesh.userData.noAO = mesh.userData.noPick = true;
  let last = 0;
  function rebuild(strike: THREE.Vector3) {
    let n = 0;
    const side = new THREE.Vector3(-strike.z, 0, strike.x).normalize();
    const seg = (a: THREE.Vector3, b: THREE.Vector3, wa: number, wb: number) => {
      if (n >= MAX) return;
      const o = n++ * 12;
      [[a, -wa], [a, wa], [b, -wb], [b, wb]].forEach(([p, w], i) => {
        const v = p as THREE.Vector3, k = w as number;
        pos[o + i * 3] = v.x + side.x * k; pos[o + i * 3 + 1] = v.y; pos[o + i * 3 + 2] = v.z + side.z * k;
      });
    };
    const limb = (p: THREE.Vector3, down: number, lean: number, w: number, steps: number, forks: boolean) => {
      for (let i = 0; i < steps; i++) {
        const b = p.clone().addScaledVector(side, (Math.random() - 0.5) * 230 + lean);
        b.y = Math.max(-5, p.y - down * (0.6 + Math.random() * 0.8));
        const w1 = w * (1 - (i + 1) / steps * (forks ? 0.4 : 0.9));
        seg(p, b, w * (1 - i / steps * (forks ? 0.4 : 0.9)), w1);
        if (forks && i > 2 && Math.random() < 0.28) limb(b.clone(), down * 0.7, (Math.random() < 0.5 ? -1 : 1) * 110, w * 0.45, 7, false);
        p = b;
        if (p.y <= 0) break;
      }
    };
    pos.fill(0);
    limb(new THREE.Vector3(strike.x, 2900, strike.z), 95, 0, 7, 44, true);
    g.attributes.position.needsUpdate = true;
  }
  return {
    mesh,
    update(viewer, strike, seed, flash) {
      if (seed !== last) { last = seed; rebuild(strike); mesh.position.set(viewer.x, 0, viewer.z); }
      mesh.visible = flash > 0.08;
      mat.opacity = Math.min(1, flash * 1.3);
      mat.color.set('#cdd6ff').multiplyScalar(4);
    },
  };
}
