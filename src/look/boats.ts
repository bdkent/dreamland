import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CHUTES, FOOTBRIDGE, LAGOON } from '../siteplan';

// Shoot-the-Chutes boats. Each lane has a flat-bottomed boat of passengers
// that is hauled up to the station, waits, shoots down the slide, skips across
// the lake in a burst of spray, is poled back to the landing and goes round
// again. The two lanes run half a cycle apart. Two more boats wait at the landing.

const WATER_Y = 0.1;

function coloredBox(w: number, h: number, d: number, color: string, x: number, y: number, z: number) {
  const g = new THREE.BoxGeometry(w, h, d).toNonIndexed();
  g.deleteAttribute('uv');
  g.translate(x, y, z);
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function coloredCyl(r: number, h: number, color: string, x: number, y: number, z: number, seg = 8) {
  const g = new THREE.CylinderGeometry(r, r, h, seg).toNonIndexed();
  g.deleteAttribute('uv');
  g.translate(x, y, z);
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function coloredSphere(r: number, color: string, x: number, y: number, z: number) {
  const g = new THREE.SphereGeometry(r, 8, 6).toNonIndexed();
  g.deleteAttribute('uv');
  g.translate(x, y, z);
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** A chute boat about 24 ft long with eight rows of passengers. Bow toward +z, keel at y = 0. */
function boatGeometry(seed: number) {
  let s = seed;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const hull = '#ece6d6', trim = '#b8902f', wood = '#5a4030';
  const parts: THREE.BufferGeometry[] = [
    coloredBox(7, 0.6, 22, wood, 0, 0.3, 0),
    coloredBox(0.4, 2.2, 22, hull, -3.4, 1.1, 0),
    coloredBox(0.4, 2.2, 22, hull, 3.4, 1.1, 0),
    coloredBox(7.2, 0.3, 22.2, trim, 0, 2.25, 0),
    coloredBox(7, 2.2, 0.4, hull, 0, 1.1, -11),
  ];
  // Raked bow
  const bow = coloredBox(7, 0.4, 4, hull, 0, 0, 0);
  bow.rotateX(-0.55);
  bow.translate(0, 1.4, 12.4);
  parts.push(bow);
  // Seats with passengers
  const coats = ['#1d1f26', '#2e2b28', '#3a3733', '#e8e2d0', '#2a3140', '#f1ede4', '#4a4236'];
  const hats = ['#dcc47e', '#1e1c1c', '#f1ede2', '#dcc47e', '#2a2626'];
  for (let row = 0; row < 8; row++) {
    const z = -8 + row * 2.4;
    parts.push(coloredBox(6.4, 0.3, 0.9, wood, 0, 1.3, z));
    for (const x of [-1.5, 1.5]) {
      if (r() < 0.12) continue;
      parts.push(coloredBox(1.1, 1.8, 0.7, coats[Math.floor(r() * coats.length)], x, 2.3, z));
      parts.push(coloredSphere(0.38, '#d9b08c', x, 3.55, z));
      const hat = hats[Math.floor(r() * hats.length)];
      parts.push(coloredCyl(r() < 0.5 ? 0.62 : 0.9, 0.06, hat, x, 3.9, z, 10));
      parts.push(coloredCyl(0.38, 0.28, hat, x, 4.05, z, 8));
    }
  }
  // Boatman at the stern with a pole
  parts.push(coloredBox(1.2, 3.0, 0.8, '#26283a', 0, 2.1, -10.2));
  parts.push(coloredSphere(0.4, '#d9b08c', 0, 4.0, -10.2));
  parts.push(coloredCyl(0.5, 0.3, '#f1ede4', 0, 4.4, -10.2));
  const pole = coloredCyl(0.08, 14, '#6b5034', 0, 0, 0, 4);
  pole.rotateX(0.5);
  pole.translate(1.0, 5, -12);
  parts.push(pole);
  return mergeGeometries(parts)!;
}

type Phase = 'haul' | 'top' | 'slide' | 'skip' | 'return' | 'dock';

interface Boat {
  mesh: THREE.Mesh;
  lane: number;
  phase: Phase;
  t: number; // time in phase
  v: number; // speed
  pos: THREE.Vector3;
  heading: number; // yaw
  pitch: number;
  bob: number;
}

export interface Boats {
  group: THREE.Group;
  update(dt: number): void;
}

export function buildBoats(castShadows: boolean): Boats {
  const group = new THREE.Group();
  group.name = 'boats';
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 });
  const { z0, z1, top, laneX } = CHUTES;
  const slopeLen = Math.hypot(z1 - z0, top);
  const pitch = Math.atan2(top, z1 - z0);
  const laneY = (z: number) => ((z - z0) / (z1 - z0)) * top + 1.1;
  const landingZ = LAGOON.z + LAGOON.d / 2 - 8;
  const stopZ = LAGOON.z - LAGOON.d / 2 + 50;

  const boats: Boat[] = laneX.map((lx, i) => {
    const mesh = new THREE.Mesh(boatGeometry(17 + i * 31), mat);
    mesh.castShadow = castShadows;
    mesh.receiveShadow = true;
    mesh.userData.noPick = true;
    group.add(mesh);
    return { mesh, lane: lx, phase: (i === 0 ? 'top' : 'return') as Phase, t: i === 0 ? 2 : 0, v: 0, pos: new THREE.Vector3(lx, 0, i === 0 ? z1 : stopZ + 30), heading: Math.PI, pitch: 0, bob: i };
  });
  // Waiting boats at the landing
  for (const [x, i] of [[-LAGOON.w / 2 + 9, 0], [LAGOON.w / 2 - 9, 1]] as const) {
    const mesh = new THREE.Mesh(boatGeometry(101 + i * 7), mat);
    mesh.position.set(x, WATER_Y - 0.4, FOOTBRIDGE.z - FOOTBRIDGE.d / 2 - 16);
    mesh.rotation.y = Math.PI + (i ? 0.05 : -0.05);
    mesh.receiveShadow = true;
    mesh.userData.noPick = true;
    group.add(mesh);
  }

  // Spray when a boat hits the water
  const SPRAY = 420;
  const sprayPos = new Float32Array(SPRAY * 3);
  const sprayVel = new Float32Array(SPRAY * 3);
  const sprayGeo = new THREE.BufferGeometry();
  sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
  const sprayMat = new THREE.PointsMaterial({ color: '#f4f8fa', size: 1.5, transparent: true, opacity: 0, depthWrite: false });
  const spray = new THREE.Points(sprayGeo, sprayMat);
  spray.frustumCulled = false;
  spray.userData.noPick = true;
  group.add(spray);
  let sprayAge = 99;
  function splash(at: THREE.Vector3) {
    sprayAge = 0;
    for (let i = 0; i < SPRAY; i++) {
      const a = Math.random() * Math.PI * 2, sp = 6 + Math.random() * 18;
      sprayPos.set([at.x + (Math.random() - 0.5) * 6, WATER_Y + 0.5, at.z - 10 + (Math.random() - 0.5) * 4], i * 3);
      sprayVel.set([Math.cos(a) * sp * 0.6, 10 + Math.random() * 18, -Math.abs(Math.sin(a)) * sp - 8], i * 3);
    }
  }

  const SPEED_HAUL = 9, SPEED_RETURN = 6;
  function step(b: Boat, dt: number) {
    b.t += dt;
    switch (b.phase) {
      case 'haul': {
        // Hauled up the lane by cable, bow first toward the station.
        b.pos.z = Math.min(z1, b.pos.z + SPEED_HAUL * Math.cos(pitch) * dt);
        b.pos.x = b.lane;
        b.pos.y = Math.max(laneY(b.pos.z), WATER_Y - 0.4);
        b.heading = 0;
        b.pitch = b.pos.z > z0 ? -pitch : 0;
        if (b.pos.z >= z1) { b.phase = 'top'; b.t = 0; }
        break;
      }
      case 'top': {
        // Turned around at the station while passengers board.
        b.heading = Math.PI;
        b.pitch = pitch;
        b.pos.set(b.lane, laneY(z1), z1);
        if (b.t > 7) { b.phase = 'slide'; b.t = 0; b.v = 0; }
        break;
      }
      case 'slide': {
        const a = 32 * Math.sin(pitch) * 0.55;
        b.v += a * dt;
        b.pos.z -= b.v * Math.cos(pitch) * dt;
        b.pos.y = laneY(b.pos.z);
        b.heading = Math.PI;
        b.pitch = pitch;
        if (b.pos.z <= z0) {
          b.pos.z = z0;
          b.phase = 'skip'; b.t = 0;
          splash(b.pos);
        }
        break;
      }
      case 'skip': {
        // Skims across the lake, bouncing once, slowing to a stop.
        b.v *= Math.exp(-dt / 2.6);
        b.pos.z -= b.v * dt;
        const hop = Math.max(0, Math.sin(Math.min(b.t / 0.9, 1) * Math.PI)) * 2.2 * Math.exp(-b.t);
        b.pos.y = WATER_Y - 0.4 + hop;
        b.pitch = pitch * Math.exp(-b.t * 3) - hop * 0.05;
        if (b.pos.z < stopZ) b.v *= Math.exp(-dt * 2);
        if (b.v < 2) { b.phase = 'return'; b.t = 0; }
        break;
      }
      case 'return': {
        // Poled back to the landing along the side of the lake.
        const tx = b.lane < 0 ? -LAGOON.w / 2 + 22 : LAGOON.w / 2 - 22;
        const want = Math.atan2(tx - b.pos.x, landingZ - b.pos.z);
        let d = want - b.heading;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        b.heading += d * Math.min(1, dt * 0.6);
        const sp = SPEED_RETURN * Math.min(1, b.t / 4);
        b.pos.x += Math.sin(b.heading) * sp * dt;
        b.pos.z += Math.cos(b.heading) * sp * dt;
        b.pos.y = WATER_Y - 0.4;
        b.pitch = 0;
        if (b.pos.z >= landingZ) { b.phase = 'dock'; b.t = 0; }
        break;
      }
      case 'dock': {
        b.pos.y = WATER_Y - 0.4;
        b.pos.x += (b.lane - b.pos.x) * Math.min(1, dt * 0.3);
        b.heading += (0 - b.heading) * Math.min(1, dt * 0.4);
        if (b.t > 10) { b.phase = 'haul'; b.t = 0; b.pos.x = b.lane; }
        break;
      }
    }
  }

  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  function update(dt: number) {
    for (const b of boats) {
      // Sub-step the fast slide so the splash lands at the foot of the chute.
      const n = b.phase === 'slide' || b.phase === 'skip' ? 4 : 1;
      for (let i = 0; i < n; i++) step(b, dt / n);
      b.bob += dt;
      const onWater = b.phase === 'return' || b.phase === 'dock' || (b.phase === 'skip' && b.t > 1.5);
      const roll = onWater ? Math.sin(b.bob * 1.3) * 0.025 : 0;
      b.mesh.position.copy(b.pos);
      if (onWater) b.mesh.position.y += Math.sin(b.bob * 0.9) * 0.12;
      // Pitch: positive tips the bow (+z local) down.
      euler.set(b.pitch, b.heading, roll);
      b.mesh.quaternion.setFromEuler(euler);
    }
    if (sprayAge < 3) {
      sprayAge += dt;
      for (let i = 0; i < SPRAY; i++) {
        sprayVel[i * 3 + 1] -= 32 * dt;
        for (let k = 0; k < 3; k++) sprayPos[i * 3 + k] += sprayVel[i * 3 + k] * dt;
        if (sprayPos[i * 3 + 1] < WATER_Y) sprayPos[i * 3 + 1] = -100;
      }
      sprayGeo.attributes.position.needsUpdate = true;
      sprayMat.opacity = Math.max(0, 0.9 * (1 - sprayAge / 2.2));
    } else {
      sprayMat.opacity = 0;
    }
  }
  void slopeLen;
  return { group, update };
}
