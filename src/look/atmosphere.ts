import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import type { Quality } from './quality';
import { createSky, skyU } from './sky';
import { createWeather, GREYS, type Weather } from './weather';

// Sky, sun, fog, image-based light and shadows for three times of day:
//
// The weather (weather.ts) then greys, dims or thickens these. The sky itself is drawn by sky.ts.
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
  /** Horizon colour on the sun's side. */
  sunside: string;
  /** Sunlight on a cloud, and skylight on its top and underside (linear multipliers of the hex colours). */
  cloudSun: [string, number];
  cloudTop: [string, number];
  cloudBottom: [string, number];
}

const PRESETS: Record<TimeOfDay, Preset> = {
  day: {
    sunElev: 40, sunAz: 240, sunColor: '#fff3e2', sunIntensity: 6.0,
    turbidity: 3.2, rayleigh: 1.1, mie: 0.004,
    // Shade on white staff is lit mostly by bounce from sunlit sand, paving and the
    // facing walls, so it reads warm grey in the photographs, not sky blue.
    hemiSky: '#eceae6', hemiGround: '#dccaa6', hemi: 0.8, env: 0.12,
    // Salt haze off the sea: the far end of the park and the horizon soften, as in the photographs.
    fog: '#d3dde6', fogDensity: 0.0003, exposure: 0.8,
    horizon: '#d6e2ec', zenith: '#5a92d0', waterAmbient: 1,
    sunside: '#e4e6e4', cloudSun: ['#fff6e8', 1.5], cloudTop: ['#cfdcf0', 0.75], cloudBottom: ['#c3cddb', 0.66],
  },
  dusk: {
    sunElev: 1.2, sunAz: 298, sunColor: '#ff9a52', sunIntensity: 3.2,
    turbidity: 7, rayleigh: 2.6, mie: 0.006,
    hemiSky: '#8f8fb8', hemiGround: '#6e5440', hemi: 0.25, env: 0.45,
    fog: '#9a7f86', fogDensity: 0.00026, exposure: 1.1,
    horizon: '#b592a0', zenith: '#2f4272', waterAmbient: 0.4,
    sunside: '#f7a25c', cloudSun: ['#ff8f52', 0.85], cloudTop: ['#7f7fae', 0.42], cloudBottom: ['#8a6f86', 0.4],
  },
  night: {
    // A waxing moon in the south-east: a faint, cool key light that gives the
    // white buildings their shape between the pools of warm bulb light.
    sunElev: 34, sunAz: 150, sunColor: '#8ea4d6', sunIntensity: 0.8,
    turbidity: 2, rayleigh: 0.5, mie: 0.003,
    hemiSky: '#3c4c80', hemiGround: '#2a2218', hemi: 0.12, env: 0.1,
    fog: '#0c0d16', fogDensity: 0.00032, exposure: 1.2,
    horizon: '#191d31', zenith: '#050a1a', waterAmbient: 0.05,
    sunside: '#20263c', cloudSun: ['#93a6d0', 0.09], cloudTop: ['#1e263c', 0.6], cloudBottom: ['#262330', 0.6],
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

export interface Atmosphere {
  time: TimeOfDay;
  sunDir: THREE.Vector3;
  preset: Preset;
  weather: Weather;
  /** Sky and sun brightness on the water and in puddles, after the weather. */
  waterAmbient: number;
  glint: THREE.Color;
  set(time: TimeOfDay): void;
  /**
   * Blend the weather, move the clouds and keep the shadow box centered on the
   * viewer. `covered` is 1 when the viewer stands under a roof.
   */
  update(dt: number, viewer: THREE.Vector3, covered?: number): void;
}

export function createAtmosphere(
  renderer: THREE.WebGLRenderer, scene: THREE.Scene, sun: THREE.DirectionalLight, q: Quality,
): Atmosphere {
  const sky = createSky(renderer, q);
  scene.add(sky.dome, sky.stars);
  const weather = createWeather();
  /** The way the clouds and the breeze go: in off the ocean. */
  const wind = new THREE.Vector2();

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
  const fog = new THREE.FogExp2('#ffffff', 0);
  const background = new THREE.Color();
  scene.fog = fog;
  scene.background = background;
  const c1 = new THREE.Color(), c2 = new THREE.Color();
  const tinted = (out: THREE.Color, [hex, k]: [string, number]) => out.set(hex).multiplyScalar(k);
  let under = 0;

  /** Everything that depends on both the time of day and the weather. */
  function mixWeather() {
    const p = atm.preset, w = weather.now, g = GREYS[atm.time];
    const night = atm.time === 'night';
    const grey = c1.set(g.light).lerp(c2.set(g.dark), w.dark);
    const fogGrey = new THREE.Color(g.fog).lerp(grey, Math.min(1, w.dark * 1.2));
    skyU.skHorizon.value.set(p.horizon).lerp(grey, w.grey);
    skyU.skSunside.value.set(p.sunside).lerp(grey, w.grey);
    skyU.skZenith.value.set(p.zenith).lerp(grey, w.grey * 0.6);
    skyU.skFog.value.set(p.fog).lerp(fogGrey, w.grey);
    skyU.skHaze.value = w.haze;
    skyU.skSunVis.value = Math.max(0, (w.sun - 0.1) / 0.9);
    skyU.skCover.value = w.cover - (night ? 0.06 : 0);
    // A cloud can only shade the ground when the sun is well up and out.
    skyU.skShade.value = q.tier === 'low' || atm.time === 'dusk' ? 0 : 0.6 * skyU.skSunVis.value;
    tinted(skyU.skSunCol.value, p.cloudSun).multiplyScalar(0.12 + 0.88 * Math.sqrt(w.sun));
    tinted(sky.light.top, p.cloudTop).lerp(c2.copy(grey).multiplyScalar(1.1), w.grey);
    tinted(sky.light.bottom, p.cloudBottom).lerp(c2.copy(grey).multiplyScalar(0.8), w.grey);
    sky.light.density = w.density;

    sun.intensity = p.sunIntensity * w.sun;
    hemi.color.set(p.hemiSky).lerp(c2.set(night ? '#4a4640' : '#dfe5ea'), w.grey * 0.7);
    hemi.groundColor.set(p.hemiGround);
    hemi.intensity = p.hemi * w.hemi + weather.flash * (night ? 1.1 : 1.6);
    // The image light is a clear blue sky: under cloud, grey skylight takes its place.
    scene.environmentIntensity = p.env * (1 - 0.9 * w.grey);
    hemi.intensity += p.env * 0.3 * w.hemi * w.grey;
    fog.color.copy(skyU.skFog.value);
    fog.density = p.fogDensity + w.fog * (1 - 0.75 * under);
    background.copy(fog.color);
    skyU.skFlash.value.set('#b9c6ff').multiplyScalar(weather.flash * (night ? 1.6 : 1.3));
    skyU.skFlashDir.value.copy(weather.strike).setY(1400).normalize();
    atm.waterAmbient = p.waterAmbient * (1 - 0.45 * w.grey * w.dark - 0.2 * w.grey) + weather.flash * 0.3;
    atm.glint.set(p.sunColor).multiplyScalar((night ? 0.16 : p.sunIntensity / 6) * skyU.skSunVis.value);
  }

  const atm: Atmosphere = {
    time: 'day',
    sunDir,
    preset: PRESETS.day,
    weather,
    waterAmbient: 1,
    glint: new THREE.Color(),
    set(time) {
      const p = PRESETS[time];
      atm.time = time;
      atm.preset = p;
      sunDir.copy(dirFrom(p.sunElev, p.sunAz));
      skyU.skSun.value.copy(sunDir);
      skyU.skMoon.value = time === 'night' ? 1 : 0;
      sky.stars.visible = time === 'night';
      sun.color.set(p.sunColor);
      sun.visible = p.sunIntensity > 0;
      renderer.toneMappingExposure = p.exposure;
      mixWeather();
      sky.refresh(q.tier === 'low' ? 4 : 2);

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
    },
    update(dt, viewer, covered = 0) {
      weather.update(dt);
      under += (covered - under) * Math.min(1, dt * 1.5);
      mixWeather();
      wind.set(-6, 26).multiplyScalar(0.6 + 0.4 * weather.now.wind);
      sky.update(dt, viewer, wind);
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
