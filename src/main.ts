import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildWorld } from './world';
import { Player } from './player';
import { BLOCKS, PARK, TOWER, VIEWPOINTS, LAGOON, PIER, CHUTES } from './siteplan';
import './style.css';

const params = new URLSearchParams(location.search);

// --- Renderer, scene, camera ------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: params.has('static') });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
document.getElementById('app')!.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.5, 8000);

const world = buildWorld();
scene.add(world.root);

const hemi = new THREE.HemisphereLight('#dfe9f5', '#b8a888', 1.1);
scene.add(hemi);

const sky = new Sky();
sky.scale.setScalar(7000);
const su = sky.material.uniforms;
su.turbidity.value = 4;
su.rayleigh.value = 1.4;
su.mieCoefficient.value = 0.005;
su.mieDirectionalG.value = 0.8;
su.sunPosition.value.copy(world.sun.position).normalize();
scene.add(sky);

// Night sky: stars
const stars = (() => {
  const pts: number[] = [];
  for (let i = 0; i < 2500; i++) {
    const u = Math.random() * Math.PI * 2, v = Math.random() * 0.48 * Math.PI;
    const r = 5000;
    pts.push(Math.cos(u) * Math.cos(v) * r, Math.sin(v) * r + 50, Math.sin(u) * Math.cos(v) * r);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: '#cfd8ff', size: 1.6, sizeAttenuation: false }));
})();
scene.add(stars);

// --- Post-processing (bloom for the bulbs at night) -------------------------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 1.1, 0.55, 0.7);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// --- Day / night --------------------------------------------------------------
let night = params.get('time') === 'night';
function applyTime() {
  world.setNight(night);
  sky.visible = !night;
  stars.visible = night;
  bloom.enabled = night;
  hemi.intensity = night ? 0.18 : 1.1;
  hemi.color.set(night ? '#5b6a9a' : '#dfe9f5');
  scene.background = night ? new THREE.Color('#070a18') : null;
  scene.fog = night ? new THREE.FogExp2('#070a18', 0.0004) : new THREE.FogExp2('#d7e0e8', 0.00022);
  renderer.toneMappingExposure = night ? 1.0 : 0.9;
  document.getElementById('time-btn')!.textContent = night ? 'Day' : 'Night';
}

// --- Player -------------------------------------------------------------------
const player = new Player(world, camera);
const vp0 = VIEWPOINTS[0];
player.teleport(vp0.x, vp0.y, vp0.z, vp0.yaw);

// --- HUD ----------------------------------------------------------------------
const intro = document.getElementById('intro')!;
const info = document.getElementById('info')!;
const toast = document.getElementById('toast')!;
const mapCanvas = document.getElementById('minimap') as HTMLCanvasElement;
let toastTimer = 0;
function say(text: string) {
  toast.textContent = text;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2500);
}

let labelsOn = true;
function setLabels(on: boolean) {
  labelsOn = on;
  for (const l of world.labels) l.sprite.visible = on;
}

const isTouch = matchMedia('(pointer: coarse)').matches;
const canvas = renderer.domElement;

function lockPointer() {
  try {
    const r = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
    r?.catch?.(() => say('Drag with the mouse to look around'));
  } catch {
    say('Drag with the mouse to look around');
  }
}

function start() {
  intro.classList.add('hidden');
  player.enabled = true;
  if (!isTouch) lockPointer();
}
document.getElementById('start')!.addEventListener('click', start);
let dragging = false;
canvas.addEventListener('mousedown', () => { dragging = true; });
addEventListener('mouseup', () => { dragging = false; });
canvas.addEventListener('click', () => {
  if (!isTouch && player.enabled && document.pointerLockElement !== canvas) lockPointer();
});
document.addEventListener('mousemove', (e) => {
  // Pointer lock when the browser allows it; otherwise drag to look.
  if (document.pointerLockElement === canvas || dragging) player.look(e.movementX, e.movementY);
});

function useElevator() {
  const nearBase = Math.abs(player.pos.x - TOWER.x) < 40 && Math.abs(player.pos.z - TOWER.z) < 40 && player.pos.y < 1;
  const onDeck = player.pos.y > TOWER.deckY - 1;
  if (onDeck) {
    player.teleport(TOWER.x, 0, TOWER.z - 30, player.yaw);
    say('Down the elevator to the base of the tower');
  } else if (nearBase) {
    player.teleport(TOWER.x, TOWER.deckY, TOWER.z + 18, Math.PI);
    say('Up the elevator to the observation deck, 260 ft');
  } else {
    say('Walk up to the Beacon Tower to ride the elevator');
  }
}

function goViewpoint(i: number) {
  const v = VIEWPOINTS[i];
  if (!v) return;
  player.teleport(v.x, v.y, v.z, v.yaw);
  say(v.name);
}

document.addEventListener('keydown', (e) => {
  player.keys.add(e.code);
  if (e.code === 'KeyN') { night = !night; applyTime(); }
  if (e.code === 'KeyL') setLabels(!labelsOn);
  if (e.code === 'KeyM') mapCanvas.classList.toggle('hidden');
  if (e.code === 'KeyE') useElevator();
  if (/^Digit[1-9]$/.test(e.code)) goViewpoint(Number(e.code.slice(5)) - 1);
});
document.addEventListener('keyup', (e) => player.keys.delete(e.code));
window.addEventListener('blur', () => player.keys.clear());

document.getElementById('time-btn')!.addEventListener('click', () => { night = !night; applyTime(); });
document.getElementById('label-btn')!.addEventListener('click', () => setLabels(!labelsOn));
document.getElementById('lift-btn')!.addEventListener('click', useElevator);
const vpSelect = document.getElementById('viewpoints') as HTMLSelectElement;
VIEWPOINTS.forEach((v, i) => {
  const o = document.createElement('option');
  o.value = String(i);
  o.textContent = `${i + 1}. ${v.name}`;
  vpSelect.appendChild(o);
});
vpSelect.addEventListener('change', () => {
  if (vpSelect.value !== '') goViewpoint(Number(vpSelect.value));
  vpSelect.value = '';
  vpSelect.blur();
});

// --- Touch: left half moves, right half looks -----------------------------------
if (isTouch) {
  document.body.classList.add('touch');
  let moveId: number | null = null, lookId: number | null = null;
  const moveStart = new THREE.Vector2(), lookLast = new THREE.Vector2();
  canvas.addEventListener('touchstart', (e) => {
    for (const t of Array.from(e.changedTouches)) {
      if (t.clientX < innerWidth / 2 && moveId === null) { moveId = t.identifier; moveStart.set(t.clientX, t.clientY); }
      else if (lookId === null) { lookId = t.identifier; lookLast.set(t.clientX, t.clientY); }
    }
  }, { passive: true });
  canvas.addEventListener('touchmove', (e) => {
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === moveId) {
        player.touchMove.set((t.clientX - moveStart.x) / 60, (t.clientY - moveStart.y) / 60).clampLength(0, 1);
      } else if (t.identifier === lookId) {
        player.look((t.clientX - lookLast.x) * 2, (t.clientY - lookLast.y) * 2);
        lookLast.set(t.clientX, t.clientY);
      }
    }
  }, { passive: true });
  const end = (e: TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === moveId) { moveId = null; player.touchMove.set(0, 0); }
      if (t.identifier === lookId) lookId = null;
    }
  };
  canvas.addEventListener('touchend', end);
  canvas.addEventListener('touchcancel', end);
}

// --- Minimap --------------------------------------------------------------------
const mctx = mapCanvas.getContext('2d')!;
const MAP = { x0: -320, x1: 320, z0: -80, z1: 1440 };
function drawMap() {
  const W = mapCanvas.width, H = mapCanvas.height;
  const s = Math.min(W / (MAP.x1 - MAP.x0), H / (MAP.z1 - MAP.z0));
  const px = (x: number) => (x - MAP.x0) * s;
  const pz = (z: number) => (z - MAP.z0) * s;
  mctx.clearRect(0, 0, W, H);
  mctx.fillStyle = 'rgba(25,22,18,0.75)';
  mctx.fillRect(0, 0, W, H);
  mctx.fillStyle = '#35606d';
  mctx.fillRect(0, pz(PARK.water), W, H);
  mctx.fillStyle = '#cdbf98';
  mctx.fillRect(px(PARK.west), pz(PARK.beach), px(PARK.east) - px(PARK.west), pz(PARK.water) - pz(PARK.beach));
  mctx.fillStyle = '#5a5246';
  mctx.fillRect(0, pz(-70), W, pz(0) - pz(-70));
  mctx.fillStyle = '#4f8c8f';
  mctx.fillRect(px(LAGOON.x - LAGOON.w / 2), pz(LAGOON.z - LAGOON.d / 2), LAGOON.w * s, LAGOON.d * s);
  mctx.fillStyle = '#8a7558';
  mctx.fillRect(px(PIER.x - PIER.w / 2), pz(PIER.rampZ0), PIER.w * s, (PIER.z1 - PIER.rampZ0) * s);
  mctx.fillStyle = '#e9e3d3';
  mctx.fillRect(px(-32), pz(CHUTES.z0), 64 * s, (CHUTES.z1 + 35 - CHUTES.z0) * s);
  for (const b of BLOCKS) {
    mctx.fillStyle = b.color;
    mctx.fillRect(px(b.x - b.w / 2), pz(b.z - b.d / 2), b.w * s, b.d * s);
  }
  mctx.fillStyle = '#ffffff';
  mctx.fillRect(px(TOWER.x - 25), pz(TOWER.z - 25), 50 * s, 50 * s);
  // Player
  const x = px(player.pos.x), z = pz(player.pos.z);
  mctx.save();
  mctx.translate(x, z);
  mctx.rotate(-player.yaw);
  mctx.fillStyle = '#ff4d3d';
  mctx.beginPath();
  mctx.moveTo(0, -7); mctx.lineTo(5, 5); mctx.lineTo(-5, 5);
  mctx.closePath();
  mctx.fill();
  mctx.restore();
}

// --- Info panel: what's nearby ---------------------------------------------------
let lastInfo = '';
function updateInfo() {
  let best: (typeof BLOCKS)[number] | null = null, bestD = 45;
  for (const b of BLOCKS) {
    const dx = Math.max(Math.abs(player.pos.x - b.x) - b.w / 2, 0);
    const dz = Math.max(Math.abs(player.pos.z - b.z) - b.d / 2, 0);
    const d = Math.hypot(dx, dz);
    if (d < bestD) { bestD = d; best = b; }
  }
  let html = '';
  if (best) {
    const conf = { measured: 'Size from period sources', described: 'Position described in sources, size estimated', guess: 'Placement is a guess' }[best.confidence];
    html = `<h3>${best.name}</h3><p>${best.note}</p><small>${conf}</small>`;
  } else if (Math.hypot(player.pos.x - TOWER.x, player.pos.z - TOWER.z) < 60) {
    html = `<h3>Beacon Tower</h3><p>375 ft, modeled on the Giralda in Seville. White and gold, outlined in tens of thousands of bulbs, with a searchlight on top. Two elevators ran to an observation deck. Press E (or Lift) to ride up.</p><small>Height and base from period sources</small>`;
  }
  if (html !== lastInfo) {
    info.innerHTML = html;
    info.classList.toggle('hidden', !html);
    lastInfo = html;
  }
}

// --- Loop ---------------------------------------------------------------------------
function resize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
}
addEventListener('resize', resize);

const timer = new THREE.Timer();
function frame(dt: number) {
  if (player.enabled) player.update(dt);
  else player.update(0);
  world.update(dt);
  composer.render();
  drawMap();
  updateInfo();
}

applyTime();
setLabels(params.get('labels') !== 'off');

if (params.has('static')) {
  // Test hook: render on demand only.
  (window as unknown as Record<string, unknown>).dreamland = {
    world,
    player,
    view(x: number, y: number, z: number, yaw: number, pitch = 0, isNight = false) {
      night = isNight;
      applyTime();
      player.teleport(x, y, z, yaw);
      player.pitch = pitch;
      intro.classList.add('hidden');
      frame(0.016);
    },
    walk(code: string, seconds: number) {
      player.enabled = true;
      player.keys.add(code);
      for (let t = 0; t < seconds; t += 1 / 30) player.update(1 / 30);
      player.keys.delete(code);
      frame(0);
      return { x: player.pos.x, y: player.pos.y, z: player.pos.z };
    },
  };
  frame(0);
} else {
  renderer.setAnimationLoop((now) => {
    timer.update(now);
    frame(Math.min(timer.getDelta(), 0.1));
  });
}
