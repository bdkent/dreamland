import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Collider, World } from '../world';
import { CHUTES, COURT, FOOTBRIDGE, LAGOON, LAKE_WALK, PARK, PIER, SURF, TOWER, surfZ } from '../siteplan';
import type { Quality } from './quality';
import {
  bakedMaterial, bakeFigure, BALLOON_ARM, CHILD, crowdDepthMaterial, crowdMaterial, dress, figure, figureTime, LEVELS, MAN, PARASOL_ARM, wear, WOMAN,
  type Arm, type Dress, type FigureKind,
} from './figures';

// Summer 1906 crowds, strolling, talking and looking about. The figures
// themselves are in figures.ts; this file decides who they are, where they
// stand and walk, and how detailed a copy of each one is drawn.

/** Distances (ft) at which people switch to the next coarser figure; beyond the last they are not drawn. */
const STEPS = [24, 80, 270, 950];

/** Pick a reasonably safe random generator so the crowd is the same every load. */
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

interface Zone {
  /** Random point in the zone. */
  sample(): [number, number];
  y: number;
  /** Walking directions to pick from (unit x, z). */
  dirs: [number, number][];
  weight: number;
  walkers: number; // fraction that walk
  maxRun: number;
}

interface Person {
  kind: number;
  dress: Dress;
  ox: number; oz: number; // origin of the walk line
  dx: number; dz: number; // walking direction
  t: number; // position along the line
  a: number; b: number; // walk interval along the line
  /** Sidestep off the line, and where it is heading, to pass other people. */
  off: number; offTo: number;
  x: number; z: number; y: number;
  dir: number; // +1 / -1
  speed: number;
  pause: number;
  yaw: number;
  targetYaw: number;
  /** Walking on the arm of someone: who, and which side of them. */
  with?: Person; side: number;
  /** Stride phase, how far into the stride (0 standing, 1 walking), and a number of their own for idle habits. */
  phase: number; amp: number; seed: number;
  /** Per-instance numbers that never change: arms, body, colours. */
  fixed: Float32Array;
}

/** Ground-level occupancy grid so walkers stay out of buildings. */
function occupancy(colliders: Collider[]) {
  const X0 = -720, Z0 = -200, S = 2, W = 720, D = 840;
  const grid = new Uint8Array(W * D);
  for (const c of colliders) {
    if (c.minY > 6 || c.maxY < 0.5) continue;
    const i0 = Math.max(0, Math.floor((c.minX - 1.5 - X0) / S)), i1 = Math.min(W - 1, Math.floor((c.maxX + 1.5 - X0) / S));
    const j0 = Math.max(0, Math.floor((c.minZ - 1.5 - Z0) / S)), j1 = Math.min(D - 1, Math.floor((c.maxZ + 1.5 - Z0) / S));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) grid[j * W + i] = 1;
  }
  return (x: number, z: number, y: number) => {
    if (y > 3) {
      for (const c of colliders) {
        if (c.minY < y + 5 && c.maxY > y + 0.5 && x > c.minX - 1.5 && x < c.maxX + 1.5 && z > c.minZ - 1.5 && z < c.maxZ + 1.5) return true;
      }
      return false;
    }
    const i = Math.floor((x - X0) / S), j = Math.floor((z - Z0) / S);
    if (i < 0 || j < 0 || i >= W || j >= D) return true;
    if (grid[j * W + i] === 0) return false;
    // Something low is here: a step or a plinth may be underfoot rather than in the way.
    for (const c of colliders) {
      if (c.minY < y + 5 && c.maxY > y + 0.5 && x > c.minX - 1.5 && x < c.maxX + 1.5 && z > c.minZ - 1.5 && z < c.maxZ + 1.5) return true;
    }
    return false;
  };
}

export interface Crowd {
  group: THREE.Group;
  /** Advance the crowd; people right on top of the viewer step out of sight. */
  update(dt: number, viewer: THREE.Vector3): void;
}

/** Places the strolling crowd stays out of (world x0, x1, z0, z1), though the visitor may walk there. */
export const keepOut: [number, number, number, number][] = [];

export function buildCrowd(world: World, q: Quality): Crowd {
  const r = rng(2024);
  const hard = occupancy(world.colliders);
  const blocked = (x: number, z: number, f: number) => hard(x, z, f) || keepOut.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
  const rect = (x0: number, x1: number, z0: number, z1: number) => (): [number, number] => [x0 + r() * (x1 - x0), z0 + r() * (z1 - z0)];
  const grid: [number, number][] = [[1, 0], [0, 1]];
  const sa = Math.cos(SURF.angle), sb = Math.sin(SURF.angle);
  const zones: Zone[] = [
    // The open walks of the park, wherever there is no building.
    { sample: rect(PARK.west + 4, PARK.east - 4, 6, PARK.beach - 6), y: 0, dirs: grid, weight: 0.5, walkers: 0.65, maxRun: 260 },
    // Busier around the lake and at the foot of the tower.
    { sample: rect(COURT.x - COURT.w / 2 - 30, COURT.x + COURT.w / 2 + 30, TOWER.z - 60, COURT.z + COURT.d / 2 + 10), y: 0, dirs: grid, weight: 0.2, walkers: 0.5, maxRun: 200 },
    // Surf Avenue, along the street.
    {
      sample: () => { const x = -450 + r() * 900; return [x, surfZ(x) - 2 - r() * (SURF.width - 4)]; },
      y: 0, dirs: [[sa, sb]], weight: 0.12, walkers: 0.8, maxRun: 300,
    },
    { sample: rect(-LAGOON.w / 2 - 6, LAGOON.w / 2 + 6, FOOTBRIDGE.z - 7, FOOTBRIDGE.z + 7), y: FOOTBRIDGE.h, dirs: [[1, 0]], weight: 0.02, walkers: 0.6, maxRun: 200 },
    // The long sides of the raised walkway round the lake.
    {
      sample: () => {
        const side = r() < 0.5 ? -1 : 1, off = LAKE_WALK.offset + (r() - 0.5) * (LAKE_WALK.width - 4);
        return [LAGOON.x + side * (LAGOON.w / 2 + off), LAGOON.z + (r() - 0.5) * (LAGOON.d - 20)];
      },
      y: LAKE_WALK.deckY, dirs: [[0, 1]], weight: 0.04, walkers: 0.7, maxRun: 260,
    },
    { sample: rect(PARK.west + 10, PARK.east - 10, PARK.beach + 3, PARK.water - 4), y: 0, dirs: [[1, 0]], weight: 0.06, walkers: 0.3, maxRun: 200 },
    { sample: rect(PIER.x - PIER.w / 2 + 4, PIER.x + PIER.w / 2 - 4, PIER.rampZ1 + 6, PIER.z1 - 6), y: PIER.deckY, dirs: [[0, 1]], weight: 0.04, walkers: 0.6, maxRun: 300 },
    { sample: rect(-36, 36, CHUTES.z1 - 2, CHUTES.z1 + 12), y: CHUTES.top, dirs: [[1, 0]], weight: 0.006, walkers: 0, maxRun: 0 },
  ];

  // Walk like the player does: onto the highest floor within a step of where you
  // stand. Climbs stairs and ramps, stays on a deck, never steps off an edge,
  // and keeps to the ground when walking under a raised walkway.
  const STEP = 2.6;
  const floorNear = (x: number, z: number, y: number) => {
    let best = NaN;
    for (const f of world.floorsAt(x, z)) {
      if (f <= y + STEP && f >= y - STEP && !(f <= best)) best = f;
    }
    return best;
  };
  const free = (x: number, z: number, y: number) => {
    const f = floorNear(x, z, y);
    return !Number.isNaN(f) && !blocked(x, z, f);
  };

  const kinds: FigureKind[] = ['man', 'woman', 'boy', 'girl'];
  const pickKind = () => { const t = r(); return t < 0.47 ? 0 : t < 0.87 ? 1 : t < 0.94 ? 2 : 3; };

  // Lay people out zone by zone.
  const total = q.crowd;
  const people: Person[] = [];
  const totalW = zones.reduce((s, z) => s + z.weight, 0);
  const person = (kind: number, x: number, z: number, y: number, yaw: number, arms: 'walk' | 'stand' | 'left' | 'right', withChild = false): Person => {
    const d = dress(kinds[kind], r);
    const [armL, armR] = holdArms(d, arms, r, withChild);
    const head = arms === 'stand' ? (r() - 0.5) * 0.7 : 0;
    const packed = d.face + d.front * 16 + d.pattern * 256;
    return {
      kind, dress: d, ox: x, oz: z, dx: 1, dz: 0, t: 0, a: 0, b: 0, off: 0, offTo: 0, x, z, y, dir: r() < 0.5 ? -1 : 1,
      speed: 0, pause: 0, yaw, targetYaw: yaw, side: 0, phase: r() * Math.PI * 2, amp: 0, seed: r(),
      fixed: new Float32Array([...armL, ...armR, head, d.build, packed, arms === 'stand' ? (r() - 0.5) * 0.05 : 0.01, ...d.colors]),
    };
  };
  for (const zone of zones) {
    const n = Math.round((zone.weight / totalW) * total);
    let tries = 0, made = 0;
    while (made < n && tries < n * 30) {
      tries++;
      const [x, z] = zone.sample();
      if (!free(x, z, zone.y)) continue;
      const walking = r() < zone.walkers;
      const [dx, dz] = zone.dirs[Math.floor(r() * zone.dirs.length)];
      const y0 = floorNear(x, z, zone.y);
      if (walking) {
        // Couples need room for two abreast.
        const couple = r() < 0.34, half = couple ? 2 : 0;
        const clear = (px: number, pz: number, y: number) => {
          const ny = floorNear(px, pz, y);
          if (Number.isNaN(ny) || blocked(px, pz, ny)) return NaN;
          if (half) for (const s of [-half, half]) {
            const sy = floorNear(px + dz * s, pz - dx * s, y);
            if (Number.isNaN(sy) || blocked(px + dz * s, pz - dx * s, sy)) return NaN;
          }
          return ny;
        };
        // March out both ways from the start, carrying the height along, so the
        // stretch only includes ground reachable step by step (up stairs, not off decks).
        const march = (dirn: number) => {
          let t = 0, y = y0;
          while (Math.abs(t) < zone.maxRun) {
            const ny = clear(x + dx * (t + dirn * 2), z + dz * (t + dirn * 2), y);
            if (Number.isNaN(ny)) break;
            t += dirn * 2; y = ny;
          }
          return t;
        };
        let a = march(-1), b = march(1);
        if (b - a > zone.maxRun) { a = Math.max(a, -zone.maxRun / 2); b = a + zone.maxRun; }
        if (b - a > 24) {
          const side = r() < 0.5 ? -1 : 1;
          // The lady on the gentleman's arm, or two women together; sometimes a parent and child.
          const kind = couple ? (r() < 0.8 ? 0 : 1) : pickKind();
          const mate = r() < 0.16 ? 2 + Math.floor(r() * 2) : 1;
          const p = person(kind, x, z, y0, 0, couple ? (side > 0 ? 'right' : 'left') : 'walk', couple && mate > 1);
          Object.assign(p, { dx, dz, a, b });
          p.speed = couple ? 2.6 + r() * 1 : (3.1 + r() * 1.7) * (p.dress.scale < 0.8 ? 0.95 : 1);
          p.yaw = p.targetYaw = Math.atan2(dx * p.dir, dz * p.dir);
          people.push(p);
          made++;
          if (couple) {
            const q = person(mate, x, z, y0, p.yaw, side > 0 ? 'left' : 'right');
            q.with = p; q.side = side; q.speed = p.speed; q.phase = p.phase;
            people.push(q);
            made++;
          }
          continue;
        }
      }
      const p = person(pickKind(), x, z, y0, r() * Math.PI * 2, 'stand');
      people.push(p);
      made++;
      // Standing people often come in twos, threes and fours, facing one another.
      if (r() < 0.62) {
        const k = 1 + Math.floor(r() * 3), first = r() * Math.PI * 2;
        const ring = k === 1 ? 2.5 : 2.9;
        let sx = 0, sz = 0;
        for (let i = 0; i < k && made < n; i++) {
          const ang = first + i * (k === 1 ? 0 : 1.05) + (r() - 0.5) * 0.3;
          const qx = x + Math.cos(ang) * ring, qz = z + Math.sin(ang) * ring;
          if (!free(qx, qz, zone.y)) continue;
          people.push(person(pickKind(), qx, qz, floorNear(qx, qz, zone.y), Math.atan2(x - qx, z - qz) + (r() - 0.5) * 0.5, 'stand'));
          made++;
          sx += qx - x; sz += qz - z;
        }
        if (sx || sz) p.yaw = p.targetYaw = Math.atan2(sx, sz);
      }
    }
  }

  // One instanced mesh per kind of person and detail level; people are dealt
  // into them by distance every frame.
  const group = new THREE.Group();
  group.name = 'crowd';
  const byKind = kinds.map((_, k) => people.filter((p) => p.kind === k));
  // Per-instance attributes and where their numbers sit in Person.fixed.
  const FIXED: [string, number, number][] = [['aArmL', 4, 0], ['aArmR', 4, 4], ['aBody', 4, 8], ['aColA', 3, 12], ['aColB', 3, 15]];
  type Slot = { mesh: THREE.InstancedMesh; walk: THREE.InstancedBufferAttribute; fixed: THREE.InstancedBufferAttribute[] };
  const dynamic = (n: number, size: number) => {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size);
    a.setUsage(THREE.DynamicDrawUsage);
    return a;
  };
  const slots: Slot[][] = kinds.map((kind, k) => Array.from({ length: LEVELS }, (_, level): Slot => {
    const n = Math.max(1, byKind[k].length);
    const geo = figure(kind, level);
    const walk = dynamic(n, 4);
    geo.setAttribute('aWalk', walk);
    const fixed = FIXED.map(([name, size]) => { const a = dynamic(n, size); geo.setAttribute(name, a); return a; });
    const mesh = new THREE.InstancedMesh(geo, crowdMaterial, n);
    mesh.count = 0;
    mesh.customDepthMaterial = crowdDepthMaterial;
    mesh.castShadow = q.peopleCastShadows && level < 3; // the shadow map hardly reaches further
    mesh.receiveShadow = level < 2;
    mesh.frustumCulled = false;
    mesh.userData.noPick = true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.add(mesh);
    return { mesh, walk, fixed };
  }));

  const m4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const eye = new THREE.Vector3(1e9, 0, 0);
  function write() {
    // From high up (the tower, the Chutes) the rings widen a little.
    const k = (1 + Math.max(0, eye.y - 20) / 300) * q.detailDistance;
    const steps = STEPS.map((d, i) => (i === LEVELS - 1 ? d * Math.max(1, q.detailDistance * 0.7) : d * k) ** 2);
    byKind.forEach((list, kind) => {
      const n = new Array<number>(LEVELS).fill(0);
      for (const p of list) {
        const dx = eye.x - p.x, dz = eye.z - p.z, dy = eye.y - p.y;
        const flat = dx * dx + dz * dz, d2 = flat + dy * dy;
        if (d2 > steps[LEVELS - 1]) continue;
        // Anyone the viewer walks right into steps out of sight.
        if (Math.abs(dy - 5) < 6 && flat < 2.2 * 2.2) continue;
        let level = 0;
        while (d2 > steps[level]) level++;
        const { mesh, walk, fixed } = slots[kind][level];
        const j = n[level]++;
        quat.setFromAxisAngle(up, p.yaw);
        pos.set(p.x, p.y, p.z);
        scl.setScalar(p.dress.scale);
        mesh.setMatrixAt(j, m4.compose(pos, quat, scl));
        walk.setXYZW(j, p.phase, p.amp, p.seed, p.dress.show);
        FIXED.forEach(([, size, from], f) => {
          const arr = fixed[f].array as Float32Array;
          for (let c = 0; c < size; c++) arr[j * size + c] = p.fixed[from + c];
        });
      }
      slots[kind].forEach(({ mesh, walk, fixed }, level) => {
        mesh.count = n[level];
        mesh.visible = n[level] > 0;
        for (const a of [mesh.instanceMatrix, walk, ...fixed]) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, n[level] * a.itemSize);
          a.needsUpdate = true;
        }
      });
    });
  }
  write();

  const leads = new Set(people.map((p) => p.with));
  // Who is near whom, so walkers can step round each other.
  const CELL = 8;
  const cells = new Map<number, Person[]>();
  const cellOf = (x: number, z: number) => (Math.floor(x / CELL) + 2048) * 4096 + Math.floor(z / CELL) + 2048;
  let sorted = 0, turn = 0;
  function sortCells() {
    cells.clear();
    for (const p of people) {
      const key = cellOf(p.x, p.z), c = cells.get(key);
      if (c) c.push(p); else cells.set(key, [p]);
    }
  }
  /** Which way, if any, a walker should sidestep for whoever is just ahead. */
  function sidestep(p: Person) {
    const fx = p.dx * p.dir, fz = p.dz * p.dir;
    const wide = leads.has(p) ? 3.2 : 2;
    let best = 9, shift = 0;
    const consider = (x: number, z: number, y: number) => {
      if (Math.abs(y - p.y) > 4) return;
      const rx = x - p.x, rz = z - p.z;
      const ahead = rx * fx + rz * fz, across = rx * p.dz - rz * p.dx;
      if (ahead < 0.2 || ahead > best || Math.abs(across) > wide) return;
      best = ahead;
      // Pass on the side with more room; meeting dead on, keep to the right as New Yorkers did.
      const away = Math.abs(across) < 0.4 ? -p.dir : -Math.sign(across);
      shift = across + away * (wide + 0.3);
    };
    const mx = p.x + fx * 4, mz = p.z + fz * 4;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      for (const o of cells.get(cellOf(mx + i * CELL, mz + j * CELL)) ?? []) if (o !== p && o.with !== p && p.with !== o) consider(o.x, o.z, o.y);
    }
    consider(eye.x, eye.z, eye.y - 5);
    if (!shift) return 0;
    const to = THREE.MathUtils.clamp(p.off + shift, -3.5, 3.5);
    for (const f of [0, 4]) if (!free(p.ox + p.dx * p.t + fx * f + p.dz * to, p.oz + p.dz * p.t + fz * f - p.dx * to, p.y)) return p.off;
    return to;
  }

  function update(dt: number, viewer: THREE.Vector3) {
    eye.copy(viewer);
    figureTime.value += dt;
    if (dt <= 0) { write(); return; }
    sorted -= dt;
    if (sorted <= 0) { sortCells(); sorted = 0.2; }
    turn++;
    people.forEach((p, i) => {
      if (p.with) return; // follows below
      const near = Math.abs(p.x - eye.x) < 330 && Math.abs(p.z - eye.z) < 330;
      let going = 0;
      if (!p.speed) {
        // Standing: now and then turn to look at something else.
        if (r() < dt * 0.015) p.targetYaw = p.yaw + (r() - 0.5) * 1.2;
      } else if (p.pause > 0) {
        p.pause -= dt;
      } else {
        going = 1;
        if (r() < dt * 0.006) p.pause = 2 + r() * 5; // something catches the eye
        if (near && (turn + i) % 12 === 0) p.offTo = sidestep(p);
        // Setting off and stopping take a step or two.
        let t = p.t + p.dir * p.speed * p.amp * dt;
        if (t > p.b || t < p.a) {
          t = THREE.MathUtils.clamp(t, p.a, p.b);
          p.dir = -p.dir;
          p.pause = 0.8 + r() * 3;
          p.targetYaw = Math.atan2(p.dx * p.dir, p.dz * p.dir);
        }
        p.t = t;
        const d = THREE.MathUtils.clamp(p.offTo - p.off, -1.5 * dt, 1.5 * dt);
        p.off += d;
        p.x = p.ox + p.dx * t + p.dz * p.off;
        p.z = p.oz + p.dz * t - p.dx * p.off;
        const f = floorNear(p.x, p.z, p.y);
        if (!Number.isNaN(f)) p.y += (f - p.y) * Math.min(1, dt * 12);
      }
      stride(p, going, dt);
      // Turn smoothly toward the target heading.
      const d = p.targetYaw - p.yaw;
      p.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 3);
    });
    for (const p of people) {
      const w = p.with;
      if (!w) continue;
      p.yaw = w.yaw;
      p.x = w.x + Math.cos(w.yaw) * ABREAST * p.side;
      p.z = w.z - Math.sin(w.yaw) * ABREAST * p.side;
      const f = floorNear(p.x, p.z, w.y);
      if (!Number.isNaN(f)) p.y += (f - p.y) * Math.min(1, dt * 12);
      p.phase = w.phase;
      p.amp = w.amp;
    }
    write();
  }

  console.info(`[dreamland] ${people.length} people`);
  return { group, update };
}

/** How far apart (ft) a couple walks. */
const ABREAST = 1.62;

/** Advance the legs with the ground covered, so feet don't slide. */
function stride(p: Person, going: number, dt: number) {
  p.amp += THREE.MathUtils.clamp(going - p.amp, -2.5 * dt, 2.5 * dt);
  // The planted foot moves back at 2.7 ft x 0.4 rad x 2/3 per radian of phase.
  p.phase = (p.phase + (p.speed * p.amp * dt) / (0.73 * p.dress.scale)) % (Math.PI * 2);
}

/** What people do with their arms. */
const HANG: Arm = [0.03, 0.05, 0.1, 0.16];
const STANCES: Record<'man' | 'woman' | 'child', [Arm, Arm][]> = {
  man: [
    [HANG, HANG],
    [[-0.12, 0.2, 0.35, 0.72], [-0.12, 0.2, 0.35, 0.72]], // hands in trouser pockets
    [HANG, [-0.12, 0.2, 0.35, 0.72]],
    [[-0.5, 0.16, 1.5, 0.95], [-0.5, 0.16, 1.5, 0.95]], // clasped behind the back
    [[0.42, 0.06, 1.2, 1.62], [0.34, 0.06, 1.25, 1.75]], // folded
    [HANG, [0.3, 0.2, 0.35, 1.4]], // making a point
    [[0.1, 0.2, 0.9, 1.95], HANG], // thumb in the lapel
  ],
  woman: [
    [[0.1, 0.04, 0.75, 1.1], [0.1, 0.04, 0.75, 1.1]], // clasped at the waist
    [HANG, [0.2, 0.08, 0.8, 1.25]],
    [HANG, [0.3, 0.2, 0.3, 1.4]],
    [[-0.1, 0.4, 0.9, 1.35], HANG], // hand on hip
    [HANG, HANG],
  ],
  child: [[HANG, HANG], [HANG, [0.9, 0.2, 0.1, 0.5]], [[-0.5, 0.16, 1.4, 0.9], [-0.5, 0.16, 1.4, 0.9]]],
};

/** Arms to suit what someone is carrying and whom they are with ('left'/'right': that arm is linked). */
function holdArms(d: Dress, how: 'walk' | 'stand' | 'left' | 'right', r: () => number, withChild = false): [Arm, Arm] {
  const child = d.kind === 'boy' || d.kind === 'girl';
  const set = STANCES[child ? 'child' : (d.kind as 'man' | 'woman')];
  let [l, rt] = how === 'stand' ? set[Math.floor(r() * set.length)] : ([HANG, HANG] as [Arm, Arm]);
  if (how === 'walk' && d.kind === 'woman' && r() < 0.35) rt = [0.12, 0.05, 0.7, 1.1];
  // Linked: he crooks his elbow, she rests her hand on his forearm; a child's hand is held.
  const link: Arm = child ? [0.2, 0.4, 0, 0.75] : withChild ? [0.12, 0.3, 0, 0.12] : d.kind === 'man' ? [0.05, 0.1, 0.7, 1.45] : [0.2, 0.16, -0.1, 1.2];
  if (how === 'left') l = link;
  if (how === 'right') rt = link;
  if (d.kind === 'woman' && d.show & WOMAN.parasol) { if (how === 'right') d.show &= ~WOMAN.parasol; else rt = PARASOL_ARM; }
  if (d.kind === 'woman' && d.show & WOMAN.bag) { if (how === 'left') d.show &= ~WOMAN.bag; else l = HANG; }
  if (d.kind === 'man' && d.show & MAN.cane) { if (how === 'right') d.show &= ~MAN.cane; else rt = [0.06, 0.04, 0, 0.02]; }
  if (child && d.show & CHILD.balloon) { if (how === 'right') d.show &= ~CHILD.balloon; else rt = BALLOON_ARM; }
  return [l, rt];
}

// --- People on rides ------------------------------------------------------------
// The same figures as the crowd, baked into one static mesh per ride: seated with
// their hands in their laps (boats, cars, benches), or standing (a boatman).

/** Seat top (or floor, for standing people) and the direction the person faces (0 = +z). */
export interface Seat { x: number; y: number; z: number; ry: number; standing?: boolean; scale?: number; /** clothing colour, instead of a random one (waiters, nurses) */ suit?: string; /** 'man' or 'woman', instead of either */ sex?: 'man' | 'woman' }

/** Indoor audiences can't be seen from far off: these hide them sooner. */
export const INDOOR_LOD = [60, 130, 200];
/** Distances (ft) at which ride passengers switch to coarser figures, and beyond which they are hidden. */
export const RIDER_LOD = [90, 280, 700];
/** Small parties get the full figures when the viewer sits among them. */
const CLOSE = 18, PARTY = 8;

/** Height of the seat under a seated figure whose feet would stand at 0. */
const SEAT = 2.68;
const LAPS: [Arm, Arm][] = [
  [[0.42, 0.04, 0.35, 0.85], [0.42, 0.04, 0.35, 0.85]],
  [[0.3, 0.02, 0.75, 1.15], [0.34, 0.02, 0.7, 1.1]],
  [[0.42, 0.06, 0.2, 0.8], [0.3, 0.04, 0.8, 1.2]],
  [[0.35, 0.05, 1.2, 1.6], [0.3, 0.05, 1.2, 1.72]],
];
const sources = new Map<string, THREE.BufferGeometry>();
function source(kind: FigureKind, level: number, seated: boolean) {
  const key = `${kind}${level}${seated}`;
  let g = sources.get(key);
  if (!g) sources.set(key, (g = figure(kind, level, seated)));
  return g;
}

/**
 * One mesh holding a person at each seat, varied by `seed`. Mark the mesh (or a
 * parent) `userData.dynamic` if the ride moves.
 */
export function ridersMesh(seats: Seat[], seed: number, dists: number[] = RIDER_LOD): THREE.Object3D {
  const lod = new THREE.LOD();
  lod.userData.noPick = true;
  const c = new THREE.Vector3();
  if (seats.length) {
    // Measure distance from the middle of the group, not its origin.
    seats.reduce((v, st) => v.add(new THREE.Vector3(st.x, st.y, st.z)), c).divideScalar(seats.length);
  }
  const at = (level: number) => { const m = ridersAt(seats, seed, level); m.position.sub(c); return m; };
  if (seats.length && seats.length <= PARTY) {
    // Made the first time anyone comes this close.
    const close = new THREE.Group();
    lod.addLevel(close, 0);
    const update = lod.update.bind(lod);
    lod.update = (camera) => {
      update(camera);
      if (close.visible && !close.children.length) { close.add(at(0)); close.updateMatrixWorld(true); }
    };
  }
  dists.forEach((_, i) => lod.addLevel(at(i + 1), i === 0 ? (lod.levels.length ? CLOSE : 0) : dists[i - 1]));
  lod.addLevel(new THREE.Object3D(), dists[2]);
  lod.position.copy(c);
  return lod;
}

function ridersAt(seats: Seat[], seed: number, level: number): THREE.Mesh {
  const rnd = rng(((Math.abs(Math.floor(seed)) * 7919 + 17) % 2147483646) + 1);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const geos = seats.map((st) => {
    const kind: FigureKind = st.sex ?? (rnd() < 0.5 ? 'man' : 'woman');
    const d = dress(kind, rnd);
    if (st.suit) wear(d, st.suit);
    d.show &= kind === 'man' ? ~MAN.cane : ~(WOMAN.parasol | WOMAN.bag);
    const stances = st.standing ? STANCES[kind as 'man' | 'woman'] : LAPS;
    const [armL, armR] = stances[Math.floor(rnd() * stances.length)];
    const g = bakeFigure(source(kind, level, !st.standing), d, {
      armL, armR, head: (rnd() - 0.5) * 0.7, hip: st.standing ? 0 : Math.PI / 2 - 0.04, knee: st.standing ? 0 : Math.PI / 2 - 0.12 + rnd() * 0.15,
    });
    const sc = (st.scale ?? 1) * d.scale;
    g.translate(0, st.standing ? 0 : -SEAT, 0);
    g.applyMatrix4(m4.compose(new THREE.Vector3(st.x, st.y, st.z), q.setFromAxisAngle(up, st.ry + (rnd() - 0.5) * 0.25), new THREE.Vector3(sc, sc, sc)));
    return g;
  });
  const mesh = new THREE.Mesh(geos.length ? mergeGeometries(geos)! : new THREE.BufferGeometry(), bakedMaterial);
  mesh.castShadow = level < 3;
  mesh.receiveShadow = true;
  // Not merged into the static batches (they drop vertex colors) and not pickable.
  mesh.userData.noPick = true;
  return mesh;
}
