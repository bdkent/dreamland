import * as THREE from 'three';
import { Balusters, BuildCtx, Bulbs, box, circleTexture, cornice, labelSprite, mat, nightTinted, plane, extraFloors } from './kit';
import { buildTower } from './models/tower';
import { buildEntrance } from './models/entrance';
import { BUILDERS } from './models/buildings';
import { buildAirships } from './models/airships';
import { buildMiniRail } from './models/minirail';
import { buildWalkFurniture } from './models/furniture';
import { buildPlacards } from './interiors';
import { buildChutes } from './models/chutes';
import { buildForecourt } from './models/forecourt';
import { buildPiers } from './models/piers';
import { buildTown } from './models/town';
import { seatedLion } from './models/ornament';
import { buildLakeWalk } from './models/lakewalk';
import {
  AIRSHIP, beachY, BLOCKS, Block, CHUTES, CIRCUS_RING, COURT, GOLD, LAGOON, LEAPFROG, PARK, PIER, SEA_LEVEL, SHORE, STAFF_WHITE, SURF,
  TOWER, surfZ,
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
  /** Lake and ocean surfaces, restyled by src/look/water.ts. */
  water: THREE.Mesh;
  ocean: THREE.Mesh;
  /** Baluster positions (x, y, z triples), for the geometry audit. */
  balusterPts?: number[];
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
  /** Per-frame updates from animated models (chute boats, the Hell Gate whirlpool). */
  const animated: ((dt: number) => void)[] = [];

  const white = mat(STAFF_WHITE);
  const gold = mat(GOLD, { metalness: 0.4, roughness: 0.5 });

  // --- Ground ---------------------------------------------------------------
  const ground = mat('#cbbf9f', { roughness: 1 });
  const sand = mat('#e2d4ae', { roughness: 1 });
  const paving = mat('#b8a382', { roughness: 1 });
  const road = mat('#6e6656', { roughness: 1 });
  const noGlow = new Set<THREE.Material>([ground, sand, paving, road]);
  // Surface kinds read by src/look/surfaces.ts to texture the ground.
  ground.userData.surface = 'gravel';
  sand.userData.surface = 'sand';
  paving.userData.surface = 'boardwalk';
  road.userData.surface = 'setts';
  road.userData.surfaceAngle = SURF.angle;
  root.add(plane(1600, PARK.beach + 300, ground, 50, 0, (PARK.beach - 300) / 2));
  root.add(plane(1600, SHORE.z0 - PARK.beach + 10, sand, 50, 0.02, (PARK.beach - 10 + SHORE.z0) / 2));
  // The foreshore slopes down into the sea, so waves can run up it and drain back (src/look/water.ts).
  {
    const wetSand = mat('#e2d4af', { roughness: 1 });
    wetSand.userData.surface = 'sand';
    wetSand.userData.shore = true;
    noGlow.add(wetSand);
    const run = 200, m = new THREE.Mesh(new THREE.PlaneGeometry(1600, run / Math.cos(Math.atan(SHORE.slope))), wetSand);
    m.rotation.x = -Math.PI / 2 + Math.atan(SHORE.slope);
    m.position.set(50, 0.02 - (run / 2) * SHORE.slope, SHORE.z0 + run / 2);
    m.receiveShadow = true;
    root.add(m);
  }
  // Board walks over the whole park, and the oval track around the lake
  const parkW = PARK.east - PARK.west;
  root.add(plane(parkW, PARK.beach - 30, paving, (PARK.west + PARK.east) / 2, 0.03, (PARK.beach + 30) / 2));
  const track = new THREE.Mesh(new THREE.CircleGeometry(1, 64), mat('#c9b48e', { roughness: 1 }));
  noGlow.add(track.material as THREE.Material);
  (track.material as THREE.Material).userData.surface = 'track';
  track.rotation.x = -Math.PI / 2;
  track.scale.set(COURT.w / 2, COURT.d / 2, 1);
  track.position.set(COURT.x, 0.05, COURT.z);
  track.receiveShadow = true;
  root.add(track);
  // Surf Avenue with trolley tracks, running about 6 degrees off the park grid
  const surf = new THREE.Group();
  surf.position.set(SURF.x, 0, SURF.z);
  surf.rotation.y = -SURF.angle;
  root.add(surf);
  surf.add(plane(1800, SURF.width, road, 0, 0.06, -SURF.width / 2));
  const rail = mat('#4a4844', { metalness: 0.2, roughness: 0.7 });
  for (const z of [-28, -23, -47, -42]) surf.add(box(1800, 0.09, 0.3, rail, 0, 0.06, z));

  // Ocean
  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(6000, 4000, 1, 1),
    new THREE.MeshStandardMaterial({ color: '#3d6e7e', roughness: 0.25, metalness: 0.1 }),
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.set(0, SEA_LEVEL, PARK.water + 2000);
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

  // The circus ring at the north end of the lake
  {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(CIRCUS_RING.r, CIRCUS_RING.r + 1, 3, 40), mat('#e9e3d3'));
    ring.position.set(CIRCUS_RING.x, 1.5, CIRCUS_RING.z);
    ring.receiveShadow = true;
    root.add(ring);
    const sawdust = new THREE.Mesh(new THREE.CircleGeometry(CIRCUS_RING.r - 3, 40), mat('#c8a774', { roughness: 1 }));
    sawdust.rotation.x = -Math.PI / 2;
    sawdust.position.set(CIRCUS_RING.x, 3.05, CIRCUS_RING.z);
    root.add(sawdust);
    bulbs.ring(CIRCUS_RING.x, CIRCUS_RING.z, CIRCUS_RING.r + 0.6, 3.2, 1.8);
  }

  // Lamp columns now stand on the lake walkway (models/lakewalk.ts).
  // Carved lions at each end of the lagoon (stand-ins)
  // A seated lion on a globe atop a pedestal at each corner, per the 1905 photograph.
  const lz1c = LAGOON.z + LAGOON.d / 2;
  for (const [x, z] of [[-LAGOON.w / 2 - 6, lz0 - 6], [LAGOON.w / 2 + 6, lz0 - 6], [-LAGOON.w / 2 - 6, lz1c + 6], [LAGOON.w / 2 + 6, lz1c + 6]]) {
    root.add(box(8, 5, 8, white, x, 0, z));
    const globe = new THREE.Mesh(new THREE.SphereGeometry(2.8, 16, 10), white);
    globe.position.set(x, 7.6, z);
    root.add(globe);
    // the lion sits on the globe, its plinth sunk into the top so it does not balance on a point
    const lion = new THREE.Mesh(seatedLion(7), white);
    lion.position.set(x, 7.6 + 2.8 - 0.5, z);
    lion.rotation.y = z < LAGOON.z ? Math.PI : 0; // facing out along the walk, away from the lake
    lion.castShadow = true;
    root.add(lion);
    solid(x, z, 8, 8, 0, 17);
  }

  // The raised walkway round the lake, bridging the foot of the Chutes
  const lakeWalk = buildLakeWalk(ctx);

  // --- Show buildings -------------------------------------------------------
  for (const b of BLOCKS) {
    const y0 = b.base ?? 0;
    const y1 = y0 + b.h;
    const m = mat(b.color);
    const detailed = BUILDERS[b.id];
    if (detailed) {
      const model = detailed(ctx, b);
      if (model) animated.push(model.update);
    }
    else switch (b.shape) {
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
        buildEntrance(ctx, b.x, b.d, b.z - b.d / 2);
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

  // --- The Air Ships (1905), just north of the tower: src/models/airships.ts
  const airships = buildAirships(ctx);
  animated.push(airships.update);

  // --- The Miniature Railway down the east walk: src/models/minirail.ts
  animated.push(buildMiniRail(ctx).update);
  // --- Palm Garden café, benches, lamp posts, kiosk: src/models/furniture.ts
  buildWalkFurniture(ctx);

  // --- Shoot-the-Chutes -----------------------------------------------------
  const chutes = buildChutes(ctx);
  labels.push({ sprite: chutes.label, block: null });
  animated.push(chutes.update);

  // --- Piers: the ballroom's deck, the Leap-Frog Railway, the Iron Pier: src/models/piers.ts
  animated.push(buildPiers(ctx).update);
  {
    const lab = labelSprite('Leap-Frog Railway', '1905');
    lab.position.set(LEAPFROG.x, 64, (LEAPFROG.z0 + LEAPFROG.z1) / 2);
    root.add(lab);
    labels.push({ sprite: lab, block: null });
  }

  // --- Surf Avenue, the neighbors and the town beyond (context, not Dreamland) -
  const town = buildTown(ctx, surf);
  buildForecourt(ctx, surf);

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
      color: '#fff3d6', transparent: true, opacity: 0.03, fog: false, vertexColors: true, blending: THREE.AdditiveBlending,
      depthWrite: false, side: THREE.DoubleSide,
    }),
  );
  beam.geometry.translate(0, -700, 0);
  {
    // Bright at the lamp, gone by the far end.
    const p = beam.geometry.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) c.fill(Math.max(0, 1 + p.getY(i) / 1400), i * 3, i * 3 + 3);
    beam.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  beam.userData.noPick = true;
  const beamPivot = new THREE.Group();
  beamPivot.userData.dynamic = true;
  beamPivot.position.set(TOWER.x, TOWER.height * 0.94, TOWER.z);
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
    if (x > -800 && x < 900 && z > surfZ(x) - SURF.width - 12 && z < PARK.water + 7 && !inLagoon) out.push(z > SHORE.z0 ? beachY(z) : 0);
    out.push(...lakeWalk.floorsAt(x, z));
    for (const fl of extraFloors) { const y = fl(x, z); if (y !== null) out.push(y); }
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
    airships.setNight(night);
    town.setNight(night);
    for (const m of nightTinted) {
      if (m === gold || noGlow.has(m)) continue;
      m.emissive.copy(night ? nightEmissive : new THREE.Color(0));
      m.emissiveIntensity = night ? 0.45 : 0;
    }
  }

  const nightLights: THREE.PointLight[] = [];
  for (const [x, y, z] of [
    [0, 60, 560], [0, 60, 760], [80, 60, 280], [100, 60, 560],
    [-95, 60, 300], [-100, 60, 600], [95, 80, -30], [0, 140, 428], [-190, 70, 1100], [0, 90, 950], [270, 60, 450], [230, 60, 780],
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
    for (const fn of animated) fn(dt);
  }

  buildPlacards(ctx);
  return { root, colliders, labels, floorsAt, setNight, update, sun, water, ocean, balusterPts: balusters.pts };
}
