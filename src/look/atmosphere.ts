import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import type { Quality } from './quality';

// Sky, sun, fog, image-based light and shadows for three times of day:
//
//   day   - a clear July afternoon, about 3:30 pm: sun high in the west-southwest
//   dusk  - sunset over Gravesend Bay with the bulbs just switched on
//   night - a dark sky over a park lit by its bulbs
//
// Units are feet, +x east, +z south. Sun directions point from the ground to the sun.

export type TimeOfDay = 'day' | 'dusk' | 'night';

interface Preset {
  sunElev: number; // degrees
  sunAz: number; // degrees clockwise from north
  sunColor: string;
  sunIntensity: number;
  turbidity: number;
  rayleigh: number;
  mie: number;
  hemiSky: string;
  hemiGround: string;
  hemi: number;
  env: number;
  fog: string;
  fogDensity: number;
  exposure: number;
  horizon: string;
  zenith: string;
  waterAmbient: number;
  clouds: string;
  cloudOpacity: number;
}

const PRESETS: Record<TimeOfDay, Preset> = {
  day: {
    sunElev: 40, sunAz: 240, sunColor: '#fff3e2', sunIntensity: 6.0,
    turbidity: 3.2, rayleigh: 1.1, mie: 0.004,
    hemiSky: '#cfe0f2', hemiGround: '#b9a888', hemi: 0.1, env: 0.18,
    fog: '#cdd8e1', fogDensity: 0.00021, exposure: 0.8,
    horizon: '#cfdce6', zenith: '#4f86c4', waterAmbient: 1, clouds: '#ffffff', cloudOpacity: 0.7,
  },
  dusk: {
    sunElev: 1.2, sunAz: 298, sunColor: '#ff9a52', sunIntensity: 3.2,
    turbidity: 7, rayleigh: 2.6, mie: 0.006,
    hemiSky: '#8f8fb8', hemiGround: '#6e5440', hemi: 0.25, env: 0.45,
    fog: '#8e7674', fogDensity: 0.00026, exposure: 1.1,
    horizon: '#e9a679', zenith: '#3c4f80', waterAmbient: 0.55, clouds: '#e0907a', cloudOpacity: 0.15,
  },
  night: {
    // A waxing moon in the south-east: a faint, cool key light that gives the
    // white buildings their shape between the pools of warm bulb light.
    sunElev: 34, sunAz: 150, sunColor: '#8ea4d6', sunIntensity: 0.8,
    turbidity: 2, rayleigh: 0.5, mie: 0.003,
    hemiSky: '#3c4c80', hemiGround: '#2a2218', hemi: 0.12, env: 0.1,
    fog: '#0c0d16', fogDensity: 0.00032, exposure: 1.2,
    horizon: '#1c2036', zenith: '#050a1a', waterAmbient: 0.06, clouds: '#000000', cloudOpacity: 0,
  },
};

function dirFrom(elevDeg: number, azDeg: number) {
  const e = THREE.MathUtils.degToRad(elevDeg), a = THREE.MathUtils.degToRad(azDeg);
  // North is -z, east is +x.
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).normalize();
}

function nightDome() {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uZenith: { value: new THREE.Color('#040917') },
      uHorizon: { value: new THREE.Color('#161c30') },
      uGlow: { value: new THREE.Color('#2e2420') },
    },
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main() {
        vDir = normalize( position );
        vec4 p = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uZenith, uHorizon, uGlow;
      varying vec3 vDir;
      void main() {
        float h = max( vDir.y, 0.0 );
        vec3 c = mix( uHorizon, uZenith, pow( h, 0.45 ) );
        // The park's own glow lifting the haze near the horizon.
        c += uGlow * exp( -h * 9.0 );
        gl_FragColor = vec4( c, 1.0 );
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(6000, 32, 16), mat);
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}

function starField() {
  const pts: number[] = [];
  const cols: number[] = [];
  let s = 12345;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1400; i++) {
    const u = r() * Math.PI * 2, v = Math.asin(0.05 + r() * 0.95);
    const R = 5500;
    pts.push(Math.cos(u) * Math.cos(v) * R, Math.sin(v) * R, Math.sin(u) * Math.cos(v) * R);
    // The park's glow and the summer haze wash out all but the brighter stars.
    const b = 0.12 + Math.pow(r(), 4) * 0.9;
    cols.push(b, b, b * 1.1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.5, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false }));
  p.frustumCulled = false;
  return p;
}

/** A thin layer of fair-weather cumulus, drawn on one big plane high overhead. */
function cloudLayer() {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  let s = 999;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  g.fillStyle = 'rgba(0,0,0,0)';
  g.clearRect(0, 0, size, size);
  for (let k = 0; k < 16; k++) {
    const cx = r() * size, cy = r() * size, w = 6 + r() * 18;
    for (let j = 0; j < 14; j++) {
      const x = cx + (r() - 0.5) * w * 2.2, y = cy + (r() - 0.5) * w * 0.8, rad = w * (0.3 + r() * 0.5);
      for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
        const grad = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, rad);
        grad.addColorStop(0, 'rgba(255,255,255,0.5)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = grad;
        g.beginPath();
        g.arc(x + ox, y + oy, rad, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTex: { value: tex },
      uOffset: { value: new THREE.Vector2() },
      uColor: { value: new THREE.Color('#ffffff') },
      uShade: { value: new THREE.Color('#b7c2cf') },
      uOpacity: { value: 0.85 },
    },
    vertexShader: /* glsl */`
      varying vec2 vUv; varying vec3 vW;
      void main() {
        vUv = uv; vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uTex; uniform vec2 uOffset; uniform vec3 uColor, uShade; uniform float uOpacity;
      varying vec2 vUv; varying vec3 vW;
      void main() {
        vec2 uv = vUv * 4.0 + uOffset;
        float a = texture2D( uTex, uv ).a;
        float a2 = texture2D( uTex, uv * 2.1 + 0.37 ).a;
        float d = smoothstep( 0.35, 0.8, a + a2 * 0.3 - 0.1 );
        float far = length( vW.xz - cameraPosition.xz );
        float fade = 1.0 - smoothstep( 4000.0, 9000.0, far );
        vec3 col = mix( uShade, uColor, smoothstep( 0.2, 0.9, a ) );
        gl_FragColor = vec4( col, d * fade * uOpacity );
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(20000, 20000), mat);
  m.rotation.x = Math.PI / 2;
  m.position.y = 2200;
  m.frustumCulled = false;
  m.renderOrder = -5;
  return m;
}

/**
 * The ocean is clipped at the camera's far plane, which from the tower leaves
 * a sliver of below-horizon sky. A fog-colored band around the viewer, fading
 * out at eye level, closes the gap so the sea runs to the horizon.
 */
function horizonSkirt() {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    side: THREE.BackSide,
    uniforms: { uColor: { value: new THREE.Color() }, uEye: { value: 0 } },
    vertexShader: /* glsl */`
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4( position, 1.0 );
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform float uEye;
      varying vec3 vW;
      void main() {
        float a = 1.0 - smoothstep( uEye - 60.0, uEye + 120.0, vW.y );
        gl_FragColor = vec4( uColor, a );
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(7200, 7200, 6000, 48, 1, true), mat);
  m.frustumCulled = false;
  m.renderOrder = 5;
  return m;
}

export interface Atmosphere {
  time: TimeOfDay;
  sunDir: THREE.Vector3;
  preset: Preset;
  set(time: TimeOfDay): void;
  /** Keep the shadow box centered on the viewer. */
  update(dt: number, viewer: THREE.Vector3): void;
}

export function createAtmosphere(
  renderer: THREE.WebGLRenderer, scene: THREE.Scene, sun: THREE.DirectionalLight, q: Quality,
): Atmosphere {
  const sky = new Sky();
  sky.scale.setScalar(7000);
  const su = sky.material.uniforms;
  su.mieDirectionalG.value = 0.8;
  scene.add(sky);

  const dome = nightDome();
  const stars = starField();
  const clouds = cloudLayer();
  const skirt = horizonSkirt();
  scene.add(dome, stars, clouds, skirt);

  const hemi = new THREE.HemisphereLight('#dfe9f5', '#b8a888', 0.4);
  scene.add(hemi);

  // Shadows: a box that follows the viewer, snapped to whole shadow-map texels.
  sun.castShadow = true;
  sun.shadow.mapSize.set(q.shadowMapSize, q.shadowMapSize);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.6;
  sun.shadow.radius = 2;
  const sc = sun.shadow.camera;
  sc.near = 50; sc.far = 4000;
  sun.shadow.map?.dispose();
  sun.shadow.map = null;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  let envRT: THREE.WebGLRenderTarget | null = null;

  const sunDir = new THREE.Vector3();
  const atm: Atmosphere = {
    time: 'day',
    sunDir,
    preset: PRESETS.day,
    set(time) {
      const p = PRESETS[time];
      atm.time = time;
      atm.preset = p;
      sunDir.copy(dirFrom(p.sunElev, p.sunAz));
      su.turbidity.value = p.turbidity;
      su.rayleigh.value = p.rayleigh;
      su.mieCoefficient.value = p.mie;
      su.sunPosition.value.copy(sunDir);
      sky.visible = time !== 'night';
      dome.visible = time === 'night';
      stars.visible = time === 'night';
      clouds.visible = time !== 'night';
      const cu = (clouds.material as THREE.ShaderMaterial).uniforms;
      cu.uColor.value.set(p.clouds);
      cu.uShade.value.set(time === 'dusk' ? '#6d5a72' : '#b2bccb');
      cu.uOpacity.value = p.cloudOpacity;

      sun.color.set(p.sunColor);
      sun.intensity = p.sunIntensity;
      sun.visible = p.sunIntensity > 0;
      hemi.color.set(p.hemiSky);
      hemi.groundColor.set(p.hemiGround);
      hemi.intensity = p.hemi;
      scene.fog = new THREE.FogExp2(p.fog, p.fogDensity);
      scene.background = new THREE.Color(time === 'night' ? '#040917' : p.fog);
      renderer.toneMappingExposure = p.exposure;

      // Image-based light from the current sky.
      envScene.clear();
      if (time === 'night') {
        const d = nightDome();
        (d.material as THREE.ShaderMaterial).uniforms.uGlow.value.set('#3a3026');
        envScene.add(d);
      } else {
        const s2 = new Sky();
        s2.scale.setScalar(1000);
        Object.assign(s2.material.uniforms.turbidity, { value: p.turbidity });
        Object.assign(s2.material.uniforms.rayleigh, { value: p.rayleigh });
        Object.assign(s2.material.uniforms.mieCoefficient, { value: p.mie });
        s2.material.uniforms.mieDirectionalG.value = 0.8;
        s2.material.uniforms.sunPosition.value.copy(sunDir);
        envScene.add(s2);
        // Warm ground bounce for the lower hemisphere.
        const ground = new THREE.Mesh(
          new THREE.CircleGeometry(900, 24),
          new THREE.MeshBasicMaterial({ color: time === 'dusk' ? '#4a3a2c' : '#bfae8c', side: THREE.DoubleSide }),
        );
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -5;
        envScene.add(ground);
      }
      envRT?.dispose();
      envRT = pmrem.fromScene(envScene, 0, 1, 2000);
      scene.environment = envRT.texture;
      scene.environmentIntensity = p.env;
    },
    update(dt, viewer) {
      (clouds.material as THREE.ShaderMaterial).uniforms.uOffset.value.x += dt * 0.0012;
      clouds.position.x = viewer.x;
      clouds.position.z = viewer.z;
      dome.position.copy(viewer);
      skirt.position.set(viewer.x, viewer.y - 3000 + 10, viewer.z);
      const su2 = (skirt.material as THREE.ShaderMaterial).uniforms;
      su2.uEye.value = viewer.y;
      if (scene.fog) su2.uColor.value.copy(scene.fog.color);
      stars.position.copy(viewer);
      if (!sun.visible) return;
      // Widen the shadow box when looking out from the tower or the Chutes.
      const r = Math.min(1100, q.shadowRadius + Math.max(0, viewer.y - 20) * 3);
      if (sc.right !== r) {
        sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r;
        sc.updateProjectionMatrix();
      }
      // Snap the center to the texel grid in light space so shadows don't crawl.
      const texel = (2 * r) / q.shadowMapSize;
      const lightRot = new THREE.Matrix4().lookAt(sunDir, new THREE.Vector3(), new THREE.Vector3(0, 1, 0));
      const inv = lightRot.clone().invert();
      const c = viewer.clone().setY(0).applyMatrix4(inv);
      c.x = Math.round(c.x / texel) * texel;
      c.y = Math.round(c.y / texel) * texel;
      c.applyMatrix4(lightRot);
      sun.target.position.copy(c);
      sun.position.copy(c).addScaledVector(sunDir, 1800);
      sun.target.updateMatrixWorld();
      sun.updateMatrixWorld();
    },
  };
  return atm;
}
