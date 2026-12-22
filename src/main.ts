import * as THREE from 'three';
import { buildWorld } from './world';
import { auditLog } from './models/frame';
import { findZFighting } from './look/zfight';
import { Player } from './player';
import { BLOCKS, TOWER, VIEWPOINTS } from './siteplan';
import { createLook, type TimeOfDay } from './look';
import { WEATHER_NAME, WEATHERS, type WeatherKind } from './look/weather';
import { LEVELS, saveLevel, savedLevel, type Level } from './look/quality';
import { createPhotoViewer } from './sources/viewer';
import { createMaps } from './mapview';
import { placardNear, PLACARDS, builtLine } from './interiors';
import { RIDES } from './rides';
import { createRideView } from './rideview';
import { FRONTS, INSIDE, type Place } from './goto';
import './style.css';

const params = new URLSearchParams(location.search);

// --- Renderer, scene, camera ------------------------------------------------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: params.has('static') });
renderer.setSize(innerWidth, innerHeight);
document.getElementById('app')!.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.7, 8000);

const world = buildWorld();
scene.add(world.root);

// Materials, sky, water, night lighting, crowds, boats and flags: see src/look/.
const look = createLook(renderer, scene, camera, world);

// --- Time of day: day, dusk (bulbs coming on at sunset), night ----------------------
const TIMES: TimeOfDay[] = ['day', 'dusk', 'night'];
const TIME_LABEL: Record<TimeOfDay, string> = { day: 'Dusk', dusk: 'Night', night: 'Day' };
const startTime = params.get('time');
let time: TimeOfDay = TIMES.includes(startTime as TimeOfDay) ? (startTime as TimeOfDay) : 'day';
function applyTime() {
  look.setTime(time);
  document.getElementById('time-btn')!.textContent = TIME_LABEL[time];
}
function nextTime() {
  time = TIMES[(TIMES.indexOf(time) + 1) % TIMES.length];
  applyTime();
}

// --- Weather: chosen in the toolbar or with C ---------------------------------------
const wSelect = document.getElementById('weather') as HTMLSelectElement;
for (const k of WEATHERS) {
  const o = document.createElement('option');
  o.value = k;
  o.textContent = WEATHER_NAME[k];
  wSelect.appendChild(o);
}
function setWeather(k: WeatherKind, instantly = false) {
  wSelect.value = k;
  look.setWeather(k, instantly);
}
wSelect.addEventListener('change', () => {
  setWeather(wSelect.value as WeatherKind);
  wSelect.blur();
});
function nextWeather() {
  const k = WEATHERS[(WEATHERS.indexOf(look.weather.kind) + 1) % WEATHERS.length];
  setWeather(k);
  say(`Weather: ${WEATHER_NAME[k].toLowerCase()}`);
}

// --- Player -------------------------------------------------------------------
const player = new Player(world, camera);
const vp0 = VIEWPOINTS[0];
player.teleport(vp0.x, vp0.y, vp0.z, vp0.yaw);

// --- HUD ----------------------------------------------------------------------
const intro = document.getElementById('intro')!;
const info = document.getElementById('info')!;
const toast = document.getElementById('toast')!;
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
  photos.setMarkersVisible(on);
}

const isTouch = matchMedia('(pointer: coarse)').matches;
const canvas = renderer.domElement;

// Real photographs and maps from the research, with sources: see src/sources/.
const photos = createPhotoViewer({
  player, camera, scene, canvas, isTouch, say,
  redraw: params.has('static') ? () => frame(0) : undefined,
  onCompare(on) { for (const l of world.labels) l.sprite.visible = labelsOn && !on; },
});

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

// --- Rides: walk up to one and press R (or Ride) to board; see src/rideview.ts --------
const rideBtn = document.getElementById('ride-btn')!;
const rides = createRideView(player, camera, say, () => { lastInfo = '\u0000'; });
function toggleRide() {
  if (!rides.toggle()) say('Walk up to a ride (the Chutes, the Air Ships, the Miniature Railway, Hell Gate, Creation, Pike\'s Peak or the Haunted Swing) to board it');
}

function useElevator() {
  if (rides.riding) return;
  const nearBase = Math.abs(player.pos.x - TOWER.x) < 40 && Math.abs(player.pos.z - TOWER.z) < 40 && player.pos.y < 7;
  const onDeck = player.pos.y > TOWER.deckY - 1;
  if (onDeck) {
    player.teleport(TOWER.x, 6, TOWER.z + 14, Math.PI); // inside the open base, facing the lake
    say('Down the elevator to the base of the tower');
  } else if (nearBase) {
    player.teleport(TOWER.x, TOWER.deckY, TOWER.z + 18, Math.PI);
    say(`Up the elevator to the observation deck, ${TOWER.deckY} ft`);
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

function goPlace(p: Place) {
  player.teleport(p.x, p.y, p.z, p.yaw);
  say(p.name);
}

document.addEventListener('keydown', (e) => {
  player.keys.add(e.code);
  if (e.code === 'KeyN') nextTime();
  if (e.code === 'KeyC') nextWeather();
  if (e.code === 'KeyL') setLabels(!labelsOn);
  if (e.code === 'KeyE') useElevator();
  if (e.code === 'KeyR') toggleRide();
  if (/^Digit[1-9]$/.test(e.code)) goViewpoint(Number(e.code.slice(5)) - 1);
});
document.addEventListener('keyup', (e) => player.keys.delete(e.code));
window.addEventListener('blur', () => player.keys.clear());

document.getElementById('time-btn')!.addEventListener('click', nextTime);
document.getElementById('label-btn')!.addEventListener('click', () => setLabels(!labelsOn));
document.getElementById('lift-btn')!.addEventListener('click', useElevator);
rideBtn.addEventListener('click', toggleRide);
// Go To: viewpoints (keys 1-9), rides (boards at once), attraction fronts, interiors.
const vpSelect = document.getElementById('viewpoints') as HTMLSelectElement;
const goActions: (() => void)[] = [];
function group(label: string, items: { name: string; act: () => void }[]) {
  const g = document.createElement('optgroup');
  g.label = label;
  for (const it of items) {
    const o = document.createElement('option');
    o.value = String(goActions.length);
    o.textContent = it.name;
    goActions.push(it.act);
    g.appendChild(o);
  }
  vpSelect.appendChild(g);
}
group('Viewpoints', VIEWPOINTS.map((v, i) => ({ name: `${i + 1}. ${v.name}`, act: () => goViewpoint(i) })));
group('Rides', RIDES.map((r) => ({
  name: `Ride ${r.name.replace(/^The /, 'the ')}`,
  act: () => { player.teleport(r.stand.x, r.stand.y, r.stand.z, r.stand.yaw); rides.board(r); },
})).concat([{ name: 'Ride the tower elevator', act: () => goViewpoint(VIEWPOINTS.findIndex((v) => v.name.startsWith('Tower'))) }]));
group('Attractions', FRONTS.map((p) => ({ name: p.name, act: () => goPlace(p) })));
group('Inside', INSIDE.map((p) => ({ name: p.name, act: () => goPlace(p) })));
// --- Graphics quality: Auto picks low or medium; the choice is remembered and applied by reloading.
const qSelect = document.getElementById('quality') as HTMLSelectElement;
const LEVEL_NAME: Record<Level, string> = { low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra' };
{
  const saved = savedLevel();
  const auto = document.createElement('option');
  auto.value = '';
  auto.textContent = saved ? 'Graphics: Auto' : `Graphics: Auto (${LEVEL_NAME[look.quality.level]})`;
  qSelect.appendChild(auto);
  for (const l of LEVELS) {
    const o = document.createElement('option');
    o.value = l;
    o.textContent = `Graphics: ${LEVEL_NAME[l]}`;
    qSelect.appendChild(o);
  }
  qSelect.value = params.has('quality') ? look.quality.level : saved ?? '';
}
qSelect.addEventListener('change', () => {
  const level = (qSelect.value || null) as Level | null;
  const stored = saveLevel(level);
  say('Applying graphics setting…');
  const url = new URL(location.href);
  url.searchParams.delete('quality');
  // Storage blocked: carry the choice in the address for this visit instead.
  if (!stored && level) url.searchParams.set('quality', level);
  setTimeout(() => location.replace(url.toString()), 50);
});

vpSelect.addEventListener('change', () => {
  if (vpSelect.value !== '') goActions[Number(vpSelect.value)]();
  vpSelect.value = '';
  vpSelect.blur();
});

// --- Walk to a spot: double-tap (touch) or double-click (mouse) -------------------
const raycaster = new THREE.Raycaster();
raycaster.far = 2000;
const marker = new THREE.Mesh(
  new THREE.RingGeometry(1.6, 2.4, 32),
  new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }),
);
marker.rotation.x = -Math.PI / 2;
marker.visible = false;
scene.add(marker);

function walkToScreen(clientX: number, clientY: number) {
  const ndc = new THREE.Vector2((clientX / innerWidth) * 2 - 1, -(clientY / innerHeight) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster
    .intersectObject(world.root, true)
    .find((h) => (h.object as THREE.Mesh).isMesh && !h.object.userData.noPick);
  if (!hit) return;
  const p = hit.point.clone();
  const n = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
  if (n.y < 0.5) {
    // Tapped a wall: stop a few feet short of it.
    p.addScaledVector(raycaster.ray.direction, -4);
    p.y = player.pos.y;
  }
  player.walkTo(p.x, p.z);
  marker.position.set(p.x, p.y + 0.3, p.z);
  marker.visible = true;
  (marker.material as THREE.MeshBasicMaterial).opacity = 0.9;
}

canvas.addEventListener('dblclick', (e) => {
  if (!player.enabled || rides.riding) return;
  if (document.pointerLockElement === canvas) walkToScreen(innerWidth / 2, innerHeight / 2);
  else walkToScreen(e.clientX, e.clientY);
});

// --- Touch: drag to look, double-tap to walk there, joystick to steer --------------
const joy = document.getElementById('joystick')!;
const knob = document.getElementById('knob')!;
if (isTouch) {
  document.body.classList.add('touch');
  let lookId: number | null = null;
  const lookLast = new THREE.Vector2();
  const tapStart = new THREE.Vector2();
  let tapTime = 0, lastTap = { t: 0, x: 0, y: 0 };
  canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.changedTouches[0];
    if (lookId === null) {
      lookId = t.identifier;
      lookLast.set(t.clientX, t.clientY);
      tapStart.set(t.clientX, t.clientY);
      tapTime = performance.now();
    }
  }, { passive: false });
  canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier === lookId) {
        player.look((t.clientX - lookLast.x) * 2.2, (t.clientY - lookLast.y) * 2.2);
        lookLast.set(t.clientX, t.clientY);
      }
    }
  }, { passive: false });
  const end = (e: TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== lookId) continue;
      lookId = null;
      const now = performance.now();
      const isTap = now - tapTime < 250 && tapStart.distanceTo(new THREE.Vector2(t.clientX, t.clientY)) < 12;
      if (!isTap) continue;
      if (now - lastTap.t < 350 && Math.hypot(t.clientX - lastTap.x, t.clientY - lastTap.y) < 40 && !rides.riding) {
        walkToScreen(t.clientX, t.clientY);
        lastTap.t = 0;
      } else {
        lastTap = { t: now, x: t.clientX, y: t.clientY };
      }
    }
  };
  canvas.addEventListener('touchend', end);
  canvas.addEventListener('touchcancel', end);

  // Joystick
  let joyId: number | null = null;
  const center = new THREE.Vector2();
  const R = 50;
  const setKnob = (dx: number, dy: number) => { knob.style.transform = `translate(${dx}px, ${dy}px)`; };
  joy.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const t = e.changedTouches[0];
    joyId = t.identifier;
    const r = joy.getBoundingClientRect();
    center.set(r.left + r.width / 2, r.top + r.height / 2);
  }, { passive: false });
  joy.addEventListener('touchmove', (e) => {
    e.preventDefault();
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== joyId) continue;
      const v = new THREE.Vector2(t.clientX - center.x, t.clientY - center.y).clampLength(0, R);
      setKnob(v.x, v.y);
      player.touchMove.set(v.x / R, v.y / R);
    }
  }, { passive: false });
  const joyEnd = (e: TouchEvent) => {
    for (const t of Array.from(e.changedTouches)) {
      if (t.identifier !== joyId) continue;
      joyId = null;
      setKnob(0, 0);
      player.touchMove.set(0, 0);
    }
  };
  joy.addEventListener('touchend', joyEnd);
  joy.addEventListener('touchcancel', joyEnd);
}

// --- Maps: corner minimap (click to jump) and full-screen map (M) -------------------
const maps = createMaps(player, say, () => {
  if (document.pointerLockElement) document.exitPointerLock();
  player.keys.clear();
});
const drawMap = () => maps.draw();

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
  const pl = placardNear(player.pos.x, player.pos.z);
  const here = rides.near();
  const rideKey = isTouch ? 'Tap <b>Ride</b>' : 'Press <b>R</b> (or <b>Ride</b>)';
  rideBtn.classList.toggle('hidden', !here && !rides.riding);
  rideBtn.textContent = rides.riding ? 'Get off' : 'Ride';
  if (rides.riding) {
    const r = rides.riding;
    html = `<h3>${r.name}</h3><p>${r.note}</p><small>${isTouch ? 'Tap <b>Get off</b>' : 'Press <b>R</b>'} to get off. Look around with the ${isTouch ? 'finger' : 'mouse'}.</small>`;
  } else if (here) {
    html = `<h3>${here.name}</h3><p>${here.note}</p><small>${rideKey} to board.</small>`;
  } else if (pl) {
    const n = pl.note;
    html = `<h3>${n.title}</h3><p><em>${n.lead ?? 'No imaging of the inside remains'}.</em> ${n.text || 'No written description of the inside has been found either.'}${builtLine(n)}${n.hint ? ' ' + n.hint : ''}</p>${n.source ? `<small>Source: ${n.source}</small>` : ''}`;
  } else if (best) {
    const conf = { measured: 'Size from period sources', described: 'Position described in sources, size estimated', guess: 'Placement is a guess' }[best.confidence];
    html = `<h3>${best.name}</h3><p>${best.note}</p><small>${conf}</small>`;
  } else if (Math.hypot(player.pos.x - TOWER.x, player.pos.z - TOWER.z) < 60) {
    html = `<h3>Beacon Tower</h3><p>${TOWER.height} ft, modeled on the Giralda in Seville. White and gold, outlined in tens of thousands of bulbs, with a searchlight on top. Two elevators ran to an observation deck. Press E (or Lift) to ride up.</p><small>Height and base from period sources</small>`;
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
  look.setSize(innerWidth, innerHeight);
}
addEventListener('resize', resize);

const timer = new THREE.Timer();
function frame(dt: number) {
  if (!rides.riding) {
    if (player.enabled) player.update(dt);
    else player.update(0);
  }
  world.update(dt);
  rides.update(dt);
  look.update(dt, camera.position);
  if (marker.visible) {
    const m = marker.material as THREE.MeshBasicMaterial;
    if (!player.target) m.opacity -= dt * 2;
    marker.scale.setScalar(1 + 0.15 * Math.sin(performance.now() / 150));
    if (m.opacity <= 0) marker.visible = false;
  }
  photos.update();
  look.render();
  drawMap();
  updateInfo();
}

applyTime();
{
  const k = params.get('weather') as WeatherKind;
  if (WEATHERS.includes(k)) setWeather(k, true);
}
setLabels(params.get('labels') !== 'off');

if (params.has('static')) {
  // Test hook: render on demand only.
  (window as unknown as Record<string, unknown>).dreamland = {
    world,
    player,
    photos,
    placards: PLACARDS,
    rides,
    rideList: RIDES,
    goto: { fronts: FRONTS, inside: INSIDE },
    /** Run the park for `seconds` with the camera riding (call after rides.board). */
    ride(seconds: number) {
      for (let t = 0; t < seconds; t += 1 / 30) { world.update(1 / 30); rides.update(1 / 30); look.update(1 / 30, camera.position); }
      frame(0);
    },
    /** Resolves once deferred work (LOD copies, painted textures) is done; render scripts can await it. */
    settle: () => look.settle(),
    /** Change the weather at once. */
    weather(k: WeatherKind) { if (k !== look.weather.kind) setWeather(k, true); },
    view(x: number, y: number, z: number, yaw: number, pitch = 0, when: boolean | TimeOfDay = false) {
      const t: TimeOfDay = when === true ? 'night' : when === false ? 'day' : when;
      if (t !== time) { time = t; applyTime(); }
      player.teleport(x, y, z, yaw);
      player.pitch = pitch;
      intro.classList.add('hidden');
      frame(0.016);
    },
    /** Overlapping coplanar surfaces of different materials (tools/zfight.cjs; load with ?nobatch). */
    zfight: (gap: number, minArea: number) => findZFighting(world.root, gap, minArea),
    /** Every primitive's world box and every baluster, for the floating-geometry check (load with ?audit&nobatch). */
    audit() {
      const out = [...(auditLog ?? [])];
      const box = new THREE.Box3();
      const walk = (o: THREE.Object3D) => {
        if (o.userData.frame || o.userData.dynamic) return;
        const mesh = o as THREE.Mesh;
        if (mesh.isMesh && !(mesh as unknown as THREE.InstancedMesh).isInstancedMesh && mesh.geometry.type !== 'PlaneGeometry') {
          box.setFromObject(mesh, true);
          if (box.max.x - box.min.x < 1500) out.push({ src: 'world', type: mesh.geometry.type, min: box.min.toArray(), max: box.max.toArray() });
        }
        for (const c of o.children) walk(c);
      };
      walk(world.root);
      const p = world.balusterPts ?? [];
      for (let i = 0; i < p.length; i += 3) out.push({ src: 'baluster', type: 'baluster', min: [p[i] - 0.5, p[i + 1], p[i + 2] - 0.5], max: [p[i] + 0.5, p[i + 1] + 3, p[i + 2] + 0.5] });
      return out;
    },
    /** For the audit: for each [x,y,z,dx,dy,dz], the distances to every static surface along the ray within `far`. */
    raycast(rays: number[][], far = 2) {
      const rc = new THREE.Raycaster();
      rc.far = far;
      const targets: THREE.Object3D[] = [];
      world.root.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.userData.dynamic) targets.push(o); });
      return rays.map(([x, y, z, dx, dy, dz]) => {
        rc.set(new THREE.Vector3(x, y, z), new THREE.Vector3(dx, dy, dz).normalize());
        return rc.intersectObjects(targets, false).map((h) => Math.round(h.distance * 100) / 100);
      });
    },
    /** Let the park run for a while (crowds, boats, flags) without drawing. */
    advance(seconds: number) {
      for (let t = 0; t < seconds; t += 1 / 30) { world.update(1 / 30); look.update(1 / 30, camera.position); }
    },
    tapWalk(sx: number, sy: number, seconds: number) {
      player.enabled = true;
      walkToScreen(sx, sy);
      const target = player.target ? { x: player.target.x, z: player.target.y } : null;
      for (let t = 0; t < seconds; t += 1 / 30) player.update(1 / 30);
      frame(0);
      return { target, x: player.pos.x, y: player.pos.y, z: player.pos.z, walking: !!player.target };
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
  // Compile the shaders in parallel where the browser can (KHR_parallel_shader_compile)
  // instead of stalling on each one in the first frame.
  const loop = () => renderer.setAnimationLoop((now) => {
    timer.update(now);
    frame(Math.min(timer.getDelta(), 0.1));
  });
  renderer.compileAsync(scene, camera).then(loop, loop);
}
