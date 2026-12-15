import * as THREE from 'three';
import { Balusters, BuildCtx, Bulbs, box, circleTexture, cornice, labelSprite, mat, nightTinted, plane } from './kit';
import { buildTower } from './models/tower';
import { buildEntrance } from './models/entrance';
import {
  BLOCKS, Block, CHUTES, FOOTBRIDGE, GOLD, LAGOON, PARK, PIER, STAFF_WHITE, TOWER, lagoonLamps,
} from './siteplan';

/** Axis-aligned solid the player cannot walk through. */
export interface Collider {
  minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number;
}

export interface Label {
  sprite: THREE.Sprite;
  block: Block | null;
}

export interface World {
  root: THREE.Group;
  colliders: Collider[];
  labels: Label[];
  /** Every walkable floor height at (x, z). */
  floorsAt(x: number, z: number): number[];
  setNight(night: boolean): void;
  update(dt: number): void;
  sun: THREE.DirectionalLight;
}

export function buildWorld(): World {
  const root = new THREE.Group();
  const colliders: Collider[] = [];
  const labels: Label[] = [];
  const bulbs = new Bulbs();
  const balusters = new Balusters();
  const solid = (cx: number, cz: number, w: number, d: number, y0: number, y1: number) => {
    colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2, minY: y0, maxY: y1 });
  };
  const ctx: BuildCtx = { root, bulbs, balusters, solid };

  const white = mat(STAFF_WHITE);
  const gold = mat(GOLD, { metalness: 0.4, roughness: 0.5 });

  // --- Ground ---------------------------------------------------------------
  const ground = mat('#cbbf9f', { roughness: 1 });
  const sand = mat('#e2d4ae', { roughness: 1 });
  const paving = mat('#b8a382', { roughness: 1 });
  const road = mat('#6e6656', { roughness: 1 });
  const noGlow = new Set<THREE.Material>([ground, sand, paving, road]);
  root.add(plane(1400, PARK.beach + 200, ground, 0, 0, (PARK.beach - 200) / 2));
  root.add(plane(1400, PARK.water - PARK.beach + 40, sand, 0, 0.02, (PARK.beach + PARK.water) / 2 + 10));
  // Promenades and the court around the lagoon
  root.add(plane(50, PARK.beach - 150, paving, 155, 0.04, (PARK.beach + 150) / 2));
  root.add(plane(50, PARK.beach - 150, paving, -155, 0.04, (PARK.beach + 150) / 2));
  root.add(plane(260, 470, paving, 0, 0.03, 600));
  // Surf Avenue with trolley tracks
  root.add(plane(1400, 70, road, 0, 0.05, -35));
  const rail = mat('#3b3a37', { metalness: 0.6, roughness: 0.4 });
  for (const z of [-28, -23, -47, -42]) root.add(box(1400, 0.3, 0.4, rail, 0, 0.05, z));

  // Ocean
  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(6000, 4000, 1, 1),
    new THREE.MeshStandardMaterial({ color: '#3d6e7e', roughness: 0.25, metalness: 0.1 }),
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(0, -1, PARK.water + 2000);
  root.add(ocean);
  // Lagoon water and coping
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(LAGOON.w, LAGOON.d),
    new THREE.MeshStandardMaterial({ color: '#4f8c8f', roughness: 0.15, metalness: 0.2 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(LAGOON.x, 0.1, LAGOON.z);
  root.add(water);
  const coping = mat('#e9e3d3');
  const lz0 = LAGOON.z - LAGOON.d / 2, lz1 = LAGOON.z + LAGOON.d / 2;
  root.add(box(LAGOON.w + 6, 1.5, 3, coping, LAGOON.x, 0, lz0));
  root.add(box(3, 1.5, LAGOON.d, coping, LAGOON.x - LAGOON.w / 2 - 1.5, 0, LAGOON.z));
  root.add(box(3, 1.5, LAGOON.d, coping, LAGOON.x + LAGOON.w / 2 + 1.5, 0, LAGOON.z));

  // Lamp columns with glass globes
  for (const p of lagoonLamps()) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 14, 10), white);
    col.position.set(p.x, 7, p.z);
    col.castShadow = true;
    root.add(col);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 10), mat('#f3f0e6', { roughness: 0.2 }));
    globe.position.set(p.x, 15.5, p.z);
    root.add(globe);
    bulbs.add(p.x, 15.5, p.z);
    solid(p.x, p.z, 2, 2, 0, 16);
  }
  // Carved lions at each end of the lagoon (stand-ins)
  // A seated lion on a globe atop a pedestal at each corner, per the 1905 photograph.
  const lz1c = LAGOON.z + LAGOON.d / 2;
  for (const [x, z] of [[-LAGOON.w / 2 - 6, lz0 - 6], [LAGOON.w / 2 + 6, lz0 - 6], [-LAGOON.w / 2 - 6, lz1c + 6], [LAGOON.w / 2 + 6, lz1c + 6]]) {
    root.add(box(8, 5, 8, white, x, 0, z));
    const globe = new THREE.Mesh(new THREE.SphereGeometry(2.8, 16, 10), white);
    globe.position.set(x, 7.6, z);
    root.add(globe);
    root.add(box(2.6, 5, 4.5, white, x, 9.8, z));
    root.add(box(2.4, 2.6, 2.6, white, x, 14.4, z - 1.2));
    solid(x, z, 8, 8, 0, 17);
  }

  // Footbridge: a shallow arch across the south end of the lagoon
  const bridgeHalf = LAGOON.w / 2 + 12;
  const bridgeY = (x: number) => FOOTBRIDGE.h * Math.cos((Math.abs(x) / bridgeHalf) * (Math.PI / 2));
  {
    const seg = 24;
    for (let i = 0; i < seg; i++) {
      const xa = -bridgeHalf + (i / seg) * bridgeHalf * 2;
      const xb = -bridgeHalf + ((i + 1) / seg) * bridgeHalf * 2;
      const ya = bridgeY(xa), yb = bridgeY(xb);
      const len = Math.hypot(xb - xa, yb - ya);
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, 1, FOOTBRIDGE.d), white);
      m.position.set((xa + xb) / 2, (ya + yb) / 2 - 0.5, FOOTBRIDGE.z);
      m.rotation.z = Math.atan2(yb - ya, xb - xa);
      m.castShadow = m.receiveShadow = true;
      root.add(m);
      for (const s of [-1, 1]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(len, 3, 0.8), white);
        rail.position.set((xa + xb) / 2, (ya + yb) / 2 + 1.5, FOOTBRIDGE.z + (s * FOOTBRIDGE.d) / 2);
        rail.rotation.z = m.rotation.z;
        root.add(rail);
        bulbs.add((xa + xb) / 2, (ya + yb) / 2 + 3.4, FOOTBRIDGE.z + (s * FOOTBRIDGE.d) / 2);
      }
    }
  }

  // --- Show buildings -------------------------------------------------------
  for (const b of BLOCKS) {
    const y0 = b.base ?? 0;
    const y1 = y0 + b.h;
    const m = mat(b.color);
    switch (b.shape) {
      case 'box': {
        root.add(box(b.w, b.h, b.d, m, b.x, y0, b.z));
        root.add(cornice(b.w, b.d, gold, b.x, y1 - 3, b.z));
        bulbs.outlineBox(b.x, b.z, b.w + 2, b.d + 2, y0, y1);
        // Facade tower facing the promenade, so fronts read from a distance
        const front = b.x > 0 ? b.x - b.w / 2 + 8 : b.x + b.w / 2 - 8;
        if (b.base === undefined) {
          root.add(box(16, 18, 16, m, front, y1, b.z));
          root.add(cornice(16, 16, gold, front, y1 + 16, b.z));
          bulbs.outlineBox(front, b.z, 16, 16, y1, y1 + 18);
        }
        solid(b.x, b.z, b.w, b.d, y0, y1 + 20);
        break;
      }
      case 'dome': {
        root.add(box(b.w, b.h, b.d, m, b.x, y0, b.z));
        root.add(cornice(b.w, b.d, gold, b.x, y1 - 3, b.z));
        const r = 30;
        const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m);
        dome.position.set(b.x, y1, b.z);
        dome.castShadow = true;
        root.add(dome);
        bulbs.outlineBox(b.x, b.z, b.w + 2, b.d + 2, y0, y1);
        bulbs.ring(b.x, b.z, r + 0.5, y1 + 0.5);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          for (let t = 0; t <= 1; t += 0.06) {
            const phi = t * (Math.PI / 2);
            bulbs.add(b.x + Math.cos(a) * Math.cos(phi) * (r + 0.5), y1 + Math.sin(phi) * (r + 0.5), b.z + Math.sin(a) * Math.cos(phi) * (r + 0.5));
          }
        }
        solid(b.x, b.z, b.w, b.d, y0, y1 + r);
        break;
      }
      case 'drum': {
        const r = Math.min(b.w, b.d) / 2;
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(r, r, b.h, 40), m);
        drum.position.set(b.x, y0 + b.h / 2, b.z);
        drum.castShadow = drum.receiveShadow = true;
        root.add(drum);
        const cornice = new THREE.Mesh(new THREE.CylinderGeometry(r + 1, r + 1, 3, 40), gold);
        cornice.position.set(b.x, y1 - 1.5, b.z);
        root.add(cornice);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(r + 1, 14, 40), mat('#d9d2c0'));
        roof.position.set(b.x, y1 + 7, b.z);
        root.add(roof);
        bulbs.ring(b.x, b.z, r + 1.2, y1);
        bulbs.ring(b.x, b.z, r + 0.6, y0 + b.h * 0.5, 3);
        solid(b.x, b.z, r * 2, r * 2, y0, y1 + 14);
        break;
      }
      case 'gate': {
        buildEntrance(ctx, b.x, b.d);
        break;
      }
      case 'ship': {
        const hullH = 22;
        root.add(box(b.w, hullH, b.d - 30, m, b.x, y0, b.z + 15));
        const bow = new THREE.Mesh(new THREE.CylinderGeometry(b.w / 2, b.w / 2, hullH, 3, 1), m);
        bow.rotation.y = Math.PI / 2;
        bow.scale.set(1, 1, 30 / (b.w / 2));
        bow.position.set(b.x, y0 + hullH / 2, b.z - b.d / 2 + 30);
        root.add(bow);
        root.add(box(b.w * 0.6, 12, b.d * 0.4, mat('#a9adb2'), b.x, hullH, b.z));
        for (const tz of [b.z - 30, b.z + 40]) {
          const t = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 8, 20), mat('#8f949a'));
          t.position.set(b.x, hullH + 4, tz);
          root.add(t);
          root.add(box(1.2, 1.2, 18, mat('#55595e'), b.x, hullH + 5, tz - 13));
        }
        for (const mz of [b.z - 10, b.z + 25]) {
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 50, 8), mat('#6d5a43'));
          mast.position.set(b.x, hullH + 25, mz);
          root.add(mast);
          bulbs.line({ x: b.x, y: hullH, z: mz }, { x: b.x, y: hullH + 50, z: mz });
        }
        bulbs.rect(b.x, b.z + 15, b.w + 1, b.d - 30, hullH);
        solid(b.x, b.z, b.w, b.d, y0, y1 + 30);
        break;
      }
      case 'village': {
        // Half-scale houses on two rows facing a lane
        const roofM = mat('#9c4a32');
        const wallMs = [mat('#efe6d0'), mat('#e6d3b0'), mat('#d9c7a8')];
        let i = 0;
        for (let z = b.z - b.d / 2 + 10; z < b.z + b.d / 2 - 8; z += 18) {
          for (const s of [-1, 1]) {
            const hw = 14, hh = 9 + ((i * 7) % 5);
            const hx = b.x + s * (b.w / 2 - hw / 2 - 2);
            root.add(box(hw, hh, 14, wallMs[i % 3], hx, 0, z));
            const roof = new THREE.Mesh(new THREE.ConeGeometry(11, 8, 4), roofM);
            roof.rotation.y = Math.PI / 4;
            roof.position.set(hx, hh + 4, z);
            roof.castShadow = true;
            root.add(roof);
            solid(hx, z, hw, 14, 0, hh + 8);
            bulbs.line({ x: hx - 7, y: hh, z: z - 7.3 }, { x: hx + 7, y: hh, z: z - 7.3 }, 2);
            i++;
          }
        }
        // Little town gate
        root.add(box(6, 22, 6, wallMs[0], b.x - 12, 0, b.z - b.d / 2 - 4));
        root.add(box(6, 22, 6, wallMs[0], b.x + 12, 0, b.z - b.d / 2 - 4));
        root.add(box(30, 5, 6, roofM, b.x, 22, b.z - b.d / 2 - 4));
        solid(b.x - 12, b.z - b.d / 2 - 4, 6, 6, 0, 27);
        solid(b.x + 12, b.z - b.d / 2 - 4, 6, 6, 0, 27);
        break;
      }
      case 'pier':
        break;
    }
    const lab = labelSprite(b.name, b.confidence === 'guess' ? 'position guessed' : undefined);
    lab.position.set(b.x, b.shape === 'gate' ? 135 : y1 + 34, b.shape === 'gate' ? 0 : b.z);
    root.add(lab);
    labels.push({ sprite: lab, block: b });
  }

  // --- Beacon Tower ---------------------------------------------------------
  labels.push({ sprite: buildTower(ctx), block: null });

  // --- Maxim's captive airships (1905), just north of the tower -------------
  const airships = new THREE.Group();
  {
    const x = 0, z = 330;
    const steel = mat('#5d5a55', { metalness: 0.5, roughness: 0.6 });
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 152, 6), steel);
      leg.position.set(x + sx * 8, 75, z + sz * 8);
      leg.rotation.set(sz * -0.04, 0, sx * 0.04);
      leg.castShadow = true;
      root.add(leg);
      solid(x + sx * 10, z + sz * 10, 2.5, 2.5, 0, 150);
    }
    for (let y = 25; y <= 150; y += 25) {
      const k = 1 - (y / 150) * 0.35;
      root.add(box(17 * k, 1, 17 * k, steel, x, y, z));
    }
    root.add(box(20, 1.5, 20, white, x, 150, z));
    bulbs.line({ x, y: 0, z: z - 4.3 }, { x, y: 150, z: z - 2.6 }, 2);
    airships.position.set(x, 120, z);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(60, 0.6, 0.6), mat('#555'));
      arm.position.set(Math.cos(a) * 30, 25, Math.sin(a) * 30);
      arm.rotation.y = -a;
      airships.add(arm);
      const ship = new THREE.Mesh(new THREE.CapsuleGeometry(2.5, 12, 4, 10), mat('#c9c2ae'));
      ship.rotation.z = Math.PI / 2;
      ship.rotation.y = -a + Math.PI / 2;
      ship.position.set(Math.cos(a) * 58, -10, Math.sin(a) * 58);
      airships.add(ship);
    }
    root.add(airships);
  }

  // --- Shoot-the-Chutes -----------------------------------------------------
  {
    const { z0, z1, top, laneX, laneW } = CHUTES;
    const len = Math.hypot(z1 - z0, top);
    const pitch = Math.atan2(top, z1 - z0);
    const trestle = mat('#cfc6b2');
    for (const lx of laneX) {
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(laneW, 2, len), white);
      ramp.position.set(lx, top / 2, (z0 + z1) / 2);
      ramp.rotation.x = -pitch;
      ramp.castShadow = true;
      root.add(ramp);
      for (const s of [-1, 1]) {
        const edge = new THREE.Mesh(new THREE.BoxGeometry(1, 3, len), white);
        edge.position.set(lx + (s * laneW) / 2, top / 2 + 2, (z0 + z1) / 2);
        edge.rotation.x = -pitch;
        root.add(edge);
        bulbs.line({ x: lx + (s * laneW) / 2, y: 3.5, z: z0 }, { x: lx + (s * laneW) / 2, y: top + 3.5, z: z1 }, 3);
      }
    }
    for (let z = z0 + 25; z < z1; z += 25) {
      const h = ((z - z0) / (z1 - z0)) * top;
      for (const sx of [-24, 24]) {
        root.add(box(1.5, h, 1.5, trestle, sx, -1, z));
        solid(sx, z, 1.5, 1.5, 0, h);
      }
      root.add(box(50, 1.2, 1.2, trestle, 0, h * 0.5, z));
    }
    // Launch platform and station house at the top, out over the water
    root.add(box(80, 2, 40, white, 0, top - 2, z1 + 15));
    for (const sx of [-38, 38]) for (const sz of [z1 - 3, z1 + 33]) root.add(box(2, top, 2, trestle, sx, -1, sz));
    root.add(box(44, 20, 14, white, 0, top, z1 + 28));
    const roof = new THREE.Mesh(new THREE.ConeGeometry(30, 12, 4), mat('#b9a77f'));
    roof.rotation.y = Math.PI / 4;
    roof.position.set(0, top + 26, z1 + 28);
    roof.scale.z = 0.5;
    root.add(roof);
    for (const [dx, dz, w, d] of [[0, z1 - 5, 80, 1], [-40, z1 + 15, 1, 40], [40, z1 + 15, 1, 40]]) {
      root.add(box(w, 3.5, d, white, dx, top, dz));
      colliders.push({ minX: dx - w / 2, maxX: dx + w / 2, minZ: dz - d / 2, maxZ: dz + d / 2, minY: top - 2, maxY: top + 5 });
    }
    solid(0, z1 + 28, 44, 14, top, top + 30);
    bulbs.rect(0, z1 + 15, 80.5, 40.5, top + 3.6);
    bulbs.outlineBox(0, z1 + 28, 44, 14, top, top + 20);
    const lab = labelSprite('Shoot-the-Chutes', '2 slides, 96 ft');
    lab.position.set(0, top + 55, z1 + 10);
    root.add(lab);
    labels.push({ sprite: lab, block: null });
  }

  // --- Iron pier ------------------------------------------------------------
  {
    const { x, z1, w, deckY, rampX, rampZ0, rampZ1 } = PIER;
    const deck = mat('#a38a68', { roughness: 0.9 });
    root.add(box(w, 1.5, z1 - rampZ1, deck, x, deckY - 1.5, (rampZ1 + z1) / 2));
    // Lower-deck arcades ("Dreamland's Bowery"), shown as a screen of posts
    for (let z = rampZ1 + 10; z < z1; z += 20) {
      for (const sx of [-w / 2 + 1, w / 2 - 1]) root.add(box(1.5, deckY + 1, 1.5, mat('#6b5a44'), x + sx, -2, z));
    }
    // Ramp up from the beach
    const rampLen = Math.hypot(rampZ1 - rampZ0, deckY);
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(40, 1.5, rampLen), deck);
    ramp.position.set(rampX, deckY / 2 - 0.75, (rampZ0 + rampZ1) / 2);
    ramp.rotation.x = -Math.atan2(deckY, rampZ1 - rampZ0);
    ramp.receiveShadow = true;
    root.add(ramp);
    // Railings
    for (const sx of [-w / 2, w / 2]) {
      root.add(box(0.6, 3.5, z1 - rampZ1, white, x + sx, deckY, (rampZ1 + z1) / 2));
      bulbs.line({ x: x + sx, y: deckY + 3.6, z: rampZ1 }, { x: x + sx, y: deckY + 3.6, z: z1 }, 4);
    }
    // Leap-Frog Railway trestle, east of the Chutes
    const lx = 150;
    root.add(box(14, 1.5, 500, deck, lx, 20, 1150));
    for (let z = 910; z < 1400; z += 30) root.add(box(1.5, 21, 1.5, mat('#6b5a44'), lx, -1, z));
    bulbs.line({ x: lx - 7, y: 22, z: 900 }, { x: lx - 7, y: 22, z: 1400 }, 4);
    bulbs.line({ x: lx + 7, y: 22, z: 900 }, { x: lx + 7, y: 22, z: 1400 }, 4);
    const lab = labelSprite('Leap-Frog Railway', '1905');
    lab.position.set(lx, 50, 1150);
    root.add(lab);
    labels.push({ sprite: lab, block: null });
  }

  // --- Neighbors (context only, not modeled) -------------------------------
  {
    const m = mat('#a7a196');
    noGlow.add(m);
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let x = -680; x < 680; x += 45) {
      const h = 18 + rnd() * 30;
      root.add(box(40, h, 50, m, x, 0, -110));
      solid(x, -110, 40, 50, 0, h);
    }
    for (const side of [-1, 1]) {
      for (let z = 20; z < 840; z += 60) {
        const h = 14 + rnd() * 24;
        const x = side * (PARK.east + 70);
        root.add(box(90, h, 50, m, x, 0, z));
        solid(x, z, 90, 50, 0, h);
      }
    }
  }

  root.add(balusters.build(mat(STAFF_WHITE)));

  // --- Bulbs ----------------------------------------------------------------
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(bulbs.pts, 3));
  const bulbMat = new THREE.PointsMaterial({
    color: new THREE.Color(1.0, 0.82, 0.55).multiplyScalar(3),
    size: 1.3,
    sizeAttenuation: true,
    map: circleTexture(),
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const bulbPoints = new THREE.Points(geo, bulbMat);
  bulbPoints.frustumCulled = false;
  root.add(bulbPoints);
  console.info(`[dreamland] ${bulbs.pts.length / 3} bulbs`);

  // Searchlight on top of the tower
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(40, 1400, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#fff3d6', transparent: true, opacity: 0.022, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide,
    }),
  );
  beam.geometry.translate(0, -700, 0);
  beam.userData.noPick = true;
  const beamPivot = new THREE.Group();
  beamPivot.position.set(TOWER.x, 345, TOWER.z);
  beam.rotation.x = Math.PI / 2 + 0.12;
  beamPivot.add(beam);
  root.add(beamPivot);

  const sun = new THREE.DirectionalLight('#fff4e0', 2.6);
  sun.position.set(-500, 700, -300);
  sun.target.position.set(0, 0, 500);
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  const sc = sun.shadow.camera;
  sc.left = -800; sc.right = 800; sc.top = 900; sc.bottom = -900; sc.near = 10; sc.far = 2500;
  sun.shadow.bias = -0.0005;
  root.add(sun, sun.target);

  // --- Walkable floors ------------------------------------------------------
  const inRect = (x: number, z: number, x0: number, x1: number, z0: number, z1: number) =>
    x >= x0 && x <= x1 && z >= z0 && z <= z1;

  function floorsAt(x: number, z: number): number[] {
    const out: number[] = [];
    const inLagoon = inRect(x, z, LAGOON.x - LAGOON.w / 2 - 2, LAGOON.x + LAGOON.w / 2 + 2, LAGOON.z - LAGOON.d / 2, LAGOON.z + LAGOON.d / 2);
    const onBridge = Math.abs(x) <= bridgeHalf && Math.abs(z - FOOTBRIDGE.z) <= FOOTBRIDGE.d / 2 - 1;
    if (x > -660 && x < 660 && z > -135 && z < PARK.water && !inLagoon) out.push(0);
    if (onBridge) out.push(Math.max(0, bridgeY(x)));
    // Pier ramp and deck
    if (Math.abs(x - PIER.rampX) <= 19 && z >= PIER.rampZ0 && z <= PIER.rampZ1) {
      out.push(((z - PIER.rampZ0) / (PIER.rampZ1 - PIER.rampZ0)) * PIER.deckY);
    }
    if (Math.abs(x - PIER.x) <= PIER.w / 2 - 1 && z >= PIER.rampZ1 - 1 && z <= PIER.z1 - 1) out.push(PIER.deckY);
    // Top of the Chutes
    if (Math.abs(x) <= 39 && z >= CHUTES.z1 - 4 && z <= CHUTES.z1 + 34) out.push(CHUTES.top);
    // Tower observation deck
    if (Math.abs(x - TOWER.x) <= 21 && Math.abs(z - TOWER.z) <= 21) out.push(TOWER.deckY);
    return out;
  }

  // --- Day / night ----------------------------------------------------------
  const nightEmissive = new THREE.Color('#5a3d1a');
  function setNight(night: boolean) {
    bulbPoints.visible = night;
    beam.visible = night;
    sun.visible = !night;
    for (const l of nightLights) l.visible = night;
    for (const m of nightTinted) {
      if (m === gold || noGlow.has(m)) continue;
      m.emissive.copy(night ? nightEmissive : new THREE.Color(0));
      m.emissiveIntensity = night ? 0.45 : 0;
    }
  }

  const nightLights: THREE.PointLight[] = [];
  for (const [x, y, z] of [
    [0, 60, 560], [0, 60, 760], [155, 60, 250], [155, 60, 600],
    [-155, 60, 300], [-155, 60, 650], [155, 80, -20], [0, 140, 425], [-200, 70, 1100], [0, 90, 950],
  ]) {
    const l = new THREE.PointLight('#ffc27a', 60, 380, 1);
    l.position.set(x, y, z);
    l.visible = false;
    root.add(l);
    nightLights.push(l);
  }

  let t = 0;
  function update(dt: number) {
    t += dt;
    beamPivot.rotation.y = t * 0.35;
    airships.rotation.y = t * 0.25;
  }

  return { root, colliders, labels, floorsAt, setNight, update, sun };
}
