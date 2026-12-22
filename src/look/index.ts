import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { nightTinted } from '../kit';
import { SHORE } from '../siteplan';
import type { World } from '../world';
import { createAtmosphere, type TimeOfDay } from './atmosphere';
import { batchStatic } from './batch';
import { createAdaptive } from './adaptive';
import { flushIdle, idleTick, later } from './idle';
import { separateCoplanar } from './zfight';
import { lodReady, makeLod } from './lod';
import { buildCrowd } from './crowd';
import { poseInOverride } from './figures';
import { buildFlags } from './flags';
import { detectQuality, type Quality } from './quality';
import { createGradePass, GRADES } from './post';
import { buildGlowMap, lookUniforms, upgradeSurfaces } from './surfaces';
import { buildRoofMap, createBolt, createRain, type RoofMap } from './rain';
import { receiveCloudShade, skyU } from './sky';
import { buildWater } from './water';
import type { Weather, WeatherKind } from './weather';

export type { TimeOfDay } from './atmosphere';

// The scene-wide look: materials, sky and sun, water, night lighting, and the
// life of the park (crowds, boats, flags). main.ts creates it once and calls
// update() and render() every frame.

/** Carbon-filament lamps of 1906 burned at roughly 2,100 K: a deep, warm yellow. */
const BULB = new THREE.Color(1.0, 0.7, 0.4);

export interface Look {
  quality: Quality;
  time: TimeOfDay;
  setTime(t: TimeOfDay): void;
  weather: Weather;
  /** Change the weather: over several seconds, or at once. */
  setWeather(k: WeatherKind, instantly?: boolean): void;
  update(dt: number, viewer: THREE.Vector3): void;
  render(): void;
  setSize(w: number, h: number): void;
  /** Finish deferred work (LOD copies); test renders await this. */
  settle(): Promise<void>;
}

export function createLook(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, world: World): Look {
  const q = detectQuality();
  renderer.setPixelRatio(q.pixelRatio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Draw the sun's shadow map once per frame, not again for the AO pass.
  renderer.shadowMap.autoUpdate = false;
  // Khronos PBR Neutral keeps sunlit white staff white and the sky's hue true,
  // where ACES greys and yellows the highlights.
  renderer.toneMapping = THREE.NeutralToneMapping;

  // --- Surfaces and night light ----------------------------------------------------
  const { globes } = upgradeSurfaces(world.root, q);
  let bulbs: THREE.Points | null = null;
  world.root.traverse((o) => {
    if ((o as THREE.Points).isPoints && !bulbs) bulbs = o as THREE.Points;
  });
  const bulbPoints = bulbs as THREE.Points | null;
  if (bulbPoints) {
    const pos = bulbPoints.geometry.attributes.position.array;
    lookUniforms.uGlowMap.value = buildGlowMap(pos, q.tier === 'low' ? 256 : 512);
    const bm = bulbPoints.material as THREE.PointsMaterial;
    bm.color.copy(BULB).multiplyScalar(4);
    bm.size = 1.1;
    const minSize = { value: 1.6 * q.pixelRatio };
    bm.onBeforeCompile = (shader) => {
      shader.uniforms.uMinSize = minSize;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uMinSize;\nvarying float vFade;')
        .replace('#include <clipping_planes_vertex>', `
          // Keep distant bulbs at least a pixel or two wide, and dim them to match.
          vFade = clamp( gl_PointSize / uMinSize, 0.25, 1.0 );
          gl_PointSize = max( gl_PointSize, uMinSize );
          #include <clipping_planes_vertex>`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vFade;')
        .replace('#include <premultiplied_alpha_fragment>', 'diffuseColor.a *= vFade;\n#include <premultiplied_alpha_fragment>');
    };
    bm.customProgramCacheKey = () => 'bulbs';
    bm.needsUpdate = true;
  }

  const pointLights: THREE.PointLight[] = [];
  world.root.traverse((o) => { if ((o as THREE.PointLight).isPointLight) pointLights.push(o as THREE.PointLight); });

  // --- Sky, sun, water ----------------------------------------------------------------
  const atm = createAtmosphere(renderer, scene, world.sun, q);
  const water = buildWater(world.water, world.ocean, q);

  // --- Life -------------------------------------------------------------------------
  const crowd = buildCrowd(world, q);
  // The Chutes boats are animated by models/chutes.ts, which follows the slide profile and the haul incline.
  const flags = buildFlags(world.root, q.tier === 'high');
  scene.add(crowd.group, flags.group);
  const rain = createRain(q), bolt = createBolt();
  scene.add(rain.group, bolt.mesh);
  // Passing clouds dim the sun on everything it lights.
  if (q.tier === 'high') {
    scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      if (m) for (const mm of Array.isArray(m) ? m : [m]) receiveCloudShade(mm);
    });
  }
  // Seen from above once, to know where rain can fall and when the viewer is under a roof.
  let roof: RoofMap | null = null;
  const mapRoof = () => { roof ??= buildRoofMap(renderer, scene, world.root, [water.lagoon]); };
  later(function* () { mapRoof(); });
  // Last, once nothing else needs to find individual meshes: cut draw calls.
  const batched = new URLSearchParams(location.search).has('nobatch') ? [] : batchStatic(world.root);
  // Coplanar surfaces of different materials: give the detail one a depth offset (idle time).
  if (new URLSearchParams(location.search).get('zsep') !== 'off') later(() => separateCoplanar(world.root));
  // Coarse copies of the detailed cells, made in idle time after the first frame.
  const lods = lodReady().then(() => new Promise<void>((done) => {
    later(function* () {
      let saved = 0;
      for (const m of batched) { saved += makeLod(m, q.detailDistance); yield; }
      console.info(`[dreamland] LOD: up to ${Math.round(saved / 1000)}k fewer triangles far off`);
      done();
    });
  }));

  // --- Post-processing ----------------------------------------------------------------
  const gl = renderer.getContext();
  const canMsaaFloat = renderer.capabilities.isWebGL2 && !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: canMsaaFloat ? q.msaa : 0 });
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  // Ambient occlusion: contact shadows under cornices, in arcades, where people
  // stand on the pavement. Desktop tier only; it renders the scene's normals once more.
  let ao: GTAOPass | null = null;
  if (q.ao) {
    ao = new GTAOPass(scene, camera, 1, 1);
    poseInOverride((ao as unknown as { normalMaterial: THREE.Material }).normalMaterial);
    ao.updateGtaoMaterial({ radius: 7, distanceExponent: 1.6, thickness: 6, scale: 1.15, samples: q.aoSamples, distanceFallOff: 1 });
    ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 12 });
    const aoSetSize = ao.setSize.bind(ao);
    // Keep the AO buffers near two megapixels on high-DPI screens.
    ao.setSize = (w: number, h: number) => {
      const k = Math.min(1, Math.sqrt(q.aoPixels / Math.max(1, w * h)));
      aoSetSize(Math.round(w * k), Math.round(h * k));
    };
    // GTAOPass hides points and lines from its normal pass; hide the sky layers too.
    const pass = ao as unknown as { _overrideVisibility(): void; _visibilityCache: THREE.Object3D[] };
    const hide = pass._overrideVisibility.bind(ao);
    pass._overrideVisibility = () => {
      hide();
      scene.traverse((o) => {
        if (o.userData.noAO && o.visible) { o.visible = false; pass._visibilityCache.push(o); }
      });
    };
    composer.addPass(ao);
  }
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.9, 0.5, 1.0);
  const bloomSetSize = bloom.setSize.bind(bloom);
  bloom.setSize = (w: number, h: number) => bloomSetSize(Math.round(w * q.bloomScale), Math.round(h * q.bloomScale));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = createGradePass();
  composer.addPass(grade.pass);

  // Test hook for the render scripts (see ?static in main.ts).
  if (new URLSearchParams(location.search).has('static')) (window as unknown as Record<string, unknown>).__look = { renderer, THREE, lookUniforms };
  const viewFrustum = new THREE.Frustum(), viewProj = new THREE.Matrix4();
  const seaBox = new THREE.Box3(new THREE.Vector3(-15000, -10, SHORE.z0 - 2), new THREE.Vector3(15000, 8, 17000));
  const rainLight = new THREE.Color();
  /** Hand the current weather to the water, the ground, the rain and the picture. */
  function applyWeather() {
    const w = atm.weather, t = look.time;
    const fog = scene.fog as THREE.FogExp2;
    water.setLight({
      sunDir: atm.sunDir, sunColor: atm.glint, ambient: atm.waterAmbient, fog: fog.density,
      bulbs: t === 'night' ? 1 : t === 'dusk' ? 0.55 : 0, sea: w.now.sea, wind: w.now.wind,
    });
    lookUniforms.uWet.value = w.wet;
    lookUniforms.uRain.value = w.now.rain;
    lookUniforms.uWetSky.value.copy(skyU.skHorizon.value).lerp(skyU.skZenith.value, 0.4).addScalar(w.flash * 0.35);
    rainLight.copy(skyU.skFog.value).multiplyScalar(t === 'day' ? 1.15 : 0.9);
    grade.drain(w.now.saturation);
    if (t !== 'day') {
      // Bulbs swell into halos in fog and rain.
      const murk = Math.min(1, w.now.fog / 0.0046);
      bloom.threshold = (t === 'night' ? 1.1 : 1.3) - 0.5 * murk;
      if (bulbPoints) (bulbPoints.material as THREE.PointsMaterial).size = 1.1 * (1 + 0.8 * murk);
      bloom.strength = (t === 'night' ? 0.55 : 0.4) * (1 + 2.2 * murk);
      bloom.radius = (t === 'night' ? 0.3 : 0.25) + 0.5 * murk;
    }
  }
  const look: Look = {
    quality: q,
    time: 'day',
    setTime(t) {
      look.time = t;
      world.setNight(t !== 'day');
      atm.set(t);
      // World tints every surface warm at night; the bulb light map now does most of that.
      for (const m of nightTinted) if (m.emissiveIntensity > 0) m.emissiveIntensity = t === 'night' ? 0.035 : 0;
      for (const g of globes) {
        g.emissive.set(t === 'day' ? '#000000' : '#ffd29a');
        // Frosted globes: bright, but not so bright that bloom swells them into balls of light.
        g.emissiveIntensity = t === 'night' ? 1.4 : t === 'dusk' ? 0.9 : 0;
      }
      lookUniforms.uGlow.value = t === 'night' ? 0.16 : t === 'dusk' ? 0.12 : 0;
      for (const l of pointLights) l.intensity = t === 'night' ? 18 : 10;
      // Light reflected off white staff reads less orange than the filaments themselves,
      // much as a tungsten-balanced photograph of the time would have rendered it.
      lookUniforms.uGlowColor.value.set(1.0, 0.8, 0.58);
      if (bulbPoints) (bulbPoints.material as THREE.PointsMaterial).color.copy(BULB).multiplyScalar(t === 'dusk' ? 2.5 : 3);
      grade.set(GRADES[t], q.tier === 'low' ? 0.6 : 1);
      if (ao) ao.blendIntensity = t === 'day' ? 1 : t === 'dusk' ? 0.85 : 0.6;
      bloom.enabled = t !== 'day';
      bloom.threshold = t === 'night' ? 1.1 : 1.3;
      applyWeather();
    },
    weather: atm.weather,
    setWeather(k, instantly) {
      atm.weather.set(k, instantly);
      if (atm.weather.now.rain > 0 || k !== 'fair') mapRoof();
      if (instantly) look.setTime(look.time); // redraws the clouds at once
    },
    update(dt, viewer) {
      if (dt > 0) { adaptive.tick(); idleTick(); }
      const under = roof && roof.at(viewer.x, viewer.z) > viewer.y + 1 ? 1 : 0;
      atm.update(dt, viewer, under);
      applyWeather();
      const w = atm.weather;
      rain.update(dt, viewer, { rain: w.now.rain, wind: w.now.wind, flash: w.flash, light: rainLight });
      bolt.update(viewer, w.strike, w.strikes, w.flash);
      water.update(dt);
      lookUniforms.uLookTime.value += dt;
      crowd.update(dt, viewer);
      flags.update(dt, atm.weather.now.wind);
      grade.update(dt);
    },
    render() {
      // The sea reaches the horizon, so its bounding sphere never leaves the view; test its box instead.
      camera.updateMatrixWorld();
      viewFrustum.setFromProjectionMatrix(viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      water.ocean.visible = viewFrustum.intersectsBox(seaBox);
      renderer.shadowMap.needsUpdate = true;
      composer.render();
    },
    async settle() {
      await lodReady();
      await new Promise((r) => setTimeout(r, 0)); // let the LOD job get queued
      flushIdle();
      await lods;
    },
    setSize(w, h) {
      renderer.setSize(w, h);
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.setSize(w, h);
      water.setSize(w, h, renderer.getPixelRatio());
      grade.setSize(w, h);
    },
  };
  const params = new URLSearchParams(location.search);
  const adaptive = createAdaptive({
    basePixelRatio: q.pixelRatio,
    enabled: !params.has('static') && params.get('res') !== 'fixed',
    apply(pr) {
      renderer.setPixelRatio(pr);
      look.setSize(innerWidth, innerHeight);
    },
    // Someone who picked high or ultra keeps every effect, at 1x at worst.
    floor: q.auto ? undefined : 1,
    shed() {
      if (!q.auto) return false;
      if (ao && ao.enabled) { ao.enabled = false; console.info('[dreamland] slow frames: ambient occlusion off'); return true; }
      return false;
    },
  });
  look.setSize(innerWidth, innerHeight);
  console.info(`[dreamland] quality ${q.level}${q.auto ? ' (auto)' : ''}`);
  return look;
}
