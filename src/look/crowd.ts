import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Collider, World } from '../world';
import { CHUTES, COURT, FOOTBRIDGE, LAGOON, LAKE_WALK, PARK, PIER, SURF, TOWER, surfZ } from '../siteplan';
import type { Quality } from './quality';

// Summer 1906 crowds: men in dark or light suits under straw boaters and
// derbies, women in white shirtwaists, long skirts and broad hats, some under
// parasols, children in sailor suits. Each costume is three instanced meshes:
// the full figure for people near the viewer, a coarse one (a fifth of the
// triangles, no ears or hat flowers) further off, and a rough one (a
// twentieth) in the distance; people beyond FAR are not drawn at all. Legs and
// arms swing in the vertex shader.

/** Distances (ft) at which people switch to the coarse and rough figures, and beyond which they are not drawn. */
const NEAR = 110, MID = 380, FAR = 950;
/** Detail level the shape helpers below build: 0 full, 1 coarse, 2 rough. */
let LOW = 0;
const seg = (n: number, min: number) => (LOW ? Math.max(LOW > 1 ? 3 : min, Math.round(n / (LOW > 1 ? 6 : 4))) : n);

const SKIN = '#d9b08c';
const TINT = 'tint';
type Col = string | typeof TINT;

interface Part {
  geo: THREE.BufferGeometry;
  color: Col;
  /** Swing amplitude (radians, signed) and pivot height. */
  swing?: [number, number];
}

function part(geo: THREE.BufferGeometry, color: Col, x: number, y: number, z: number, swing?: [number, number]): Part {
  geo.translate(x, y, z);
  return { geo, color, swing };
}

function build(parts: Part[]) {
  if (LOW) {
    // Drop the little things (ears, tie, flowers) nobody sees from a distance.
    parts = parts.filter((p) => {
      p.geo.computeBoundingSphere();
      return p.geo.boundingSphere!.radius > (LOW > 1 ? 0.3 : 0.2);
    });
  }
  const geos = parts.map((p) => {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo;
    g.deleteAttribute('uv');
    const n = g.attributes.position.count;
    const col = new Float32Array(n * 3);
    const tint = new Float32Array(n);
    const swing = new Float32Array(n * 2);
    const c = new THREE.Color(p.color === TINT ? '#ffffff' : p.color);
    for (let i = 0; i < n; i++) {
      col.set([c.r, c.g, c.b], i * 3);
      tint[i] = p.color === TINT ? 1 : 0;
      swing[i * 2] = p.swing?.[0] ?? 0;
      swing[i * 2 + 1] = p.swing?.[1] ?? 0;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('tint', new THREE.BufferAttribute(tint, 1));
    g.setAttribute('aSwing', new THREE.BufferAttribute(swing, 2));
    return g;
  });
  return mergeGeometries(geos)!;
}

const B = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const Cyl = (rt: number, rb: number, h: number, s = 8) => new THREE.CylinderGeometry(rt, rb, h, seg(s, 4));
const Sph = (r: number, ws = 10, hs = 7) => new THREE.SphereGeometry(r, seg(ws, 4), Math.max(2, seg(hs, 3) - (LOW > 1 ? 1 : 0)));
/** Ellipsoid. */
const Ell = (rx: number, ry: number, rz: number, ws = 10, hs = 7) => new THREE.SphereGeometry(1, seg(ws, 4), Math.max(2, seg(hs, 3) - (LOW > 1 ? 1 : 0))).scale(rx, ry, rz);
/** Body of revolution from [radius, height] pairs, bottom to top; squashed front-to-back by `depth`. */
function lathe(profile: [number, number][], segs = 12, depth = 1, forward = 0) {
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg(segs, 5));
  g.scale(1, 1, depth);
  if (forward) {
    // Lean the upper part forward (the S-bend of an Edwardian corset, a man's chest).
    const p = g.attributes.position;
    const y0 = profile[0][1], y1 = profile[profile.length - 1][1];
    for (let i = 0; i < p.count; i++) {
      const t = (p.getY(i) - y0) / (y1 - y0);
      p.setZ(i, p.getZ(i) + Math.sin(t * Math.PI) * forward);
    }
    g.computeVertexNormals();
  }
  return g;
}
/** A limb: a tapered tube with rounded ends, from `top` down by `len`. */
function limb(r0: number, r1: number, len: number) {
  const g = new THREE.CapsuleGeometry((r0 + r1) / 2, len - (r0 + r1), LOW ? 1 : 3, seg(8, 4));
  // Taper toward the far end.
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = 0.5 - p.getY(i) / len; // 0 at top, 1 at bottom
    const k = (r0 + (r1 - r0) * Math.min(1, Math.max(0, t))) / ((r0 + r1) / 2);
    p.setX(i, p.getX(i) * k);
    p.setZ(i, p.getZ(i) * k);
  }
  g.computeVertexNormals();
  g.translate(0, -len / 2, 0);
  return g;
}
const HAIR = ['#2a1c14', '#4a3222', '#6b4a2e', '#1c1612', '#8a6a48'];

function man(hat: 'boater' | 'derby', hatColor: string, hair = HAIR[0], seated = false) {
  const hip = 2.85, sh = 4.8;
  const legs: Part[] = seated
    ? [-0.25, 0.25].flatMap((x) => [
      // Thighs forward along the seat, shins straight down, feet flat.
      part(limb(0.26, 0.21, 1.85).rotateX(-Math.PI / 2), TINT, x, hip - 0.05, -0.05),
      part(limb(0.21, 0.17, 2.45), TINT, x, hip - 0.1, 1.62),
      part(Ell(0.2, 0.13, 0.4, 8, 5), '#17130f', x, 0.35, 1.8),
    ])
    : [
      // Trousers and shoes.
      part(limb(0.25, 0.18, 2.85), TINT, -0.25, hip, 0, [0.45, hip]),
      part(limb(0.25, 0.18, 2.85), TINT, 0.25, hip, 0, [-0.45, hip]),
      part(Ell(0.2, 0.13, 0.4, 8, 5), '#17130f', -0.25, 0.1, 0.12, [0.45, hip]),
      part(Ell(0.2, 0.13, 0.4, 8, 5), '#17130f', 0.25, 0.1, 0.12, [-0.45, hip]),
    ];
  const parts: Part[] = [
    ...legs,
    // Sack coat: skirts over the hips, nipped waist, full chest, sloping shoulders.
    part(lathe([[0.6, 2.35], [0.6, 2.8], [0.56, 3.3], [0.64, 4.0], [0.66, 4.45], [0.5, 4.85], [0.22, 5.0]], 14, 0.66, 0.06), TINT, 0, 0, 0),
    // Shirt front, collar and tie in the V of the lapels.
    part(B(0.3, 0.5, 0.05), '#f2efe8', 0, 4.68, 0.4),
    part(Cyl(0.2, 0.21, 0.2, 10), '#f2efe8', 0, 5.0, 0.02),
    part(B(0.09, 0.36, 0.04), '#3a2a30', 0, 4.66, 0.43),
    // Arms with hands.
    part(Sph(0.19, 8, 6), TINT, -0.52, 4.7, 0, [-0.35, sh]),
    part(Sph(0.19, 8, 6), TINT, 0.52, 4.7, 0, [0.35, sh]),
    part(limb(0.18, 0.14, 2.0).rotateZ(-0.06), TINT, -0.6, 4.75, 0, [-0.35, sh]),
    part(limb(0.18, 0.14, 2.0).rotateZ(0.06), TINT, 0.6, 4.75, 0, [0.35, sh]),
    part(Ell(0.1, 0.19, 0.14, 6, 5), SKIN, -0.7, 2.7, 0.02, [-0.35, sh]),
    part(Ell(0.1, 0.19, 0.14, 6, 5), SKIN, 0.7, 2.7, 0.02, [0.35, sh]),
    // Neck, head, ears, hair at the back and sides under the hat.
    part(Cyl(0.15, 0.17, 0.3, 8), SKIN, 0, 5.12, 0),
    part(Ell(0.34, 0.43, 0.39, 12, 9), SKIN, 0, 5.52, 0.02),
    part(Ell(0.06, 0.11, 0.05, 5, 4), SKIN, -0.34, 5.5, -0.02),
    part(Ell(0.06, 0.11, 0.05, 5, 4), SKIN, 0.34, 5.5, -0.02),
    part(Ell(0.355, 0.3, 0.38, 10, 6).translate(0, 0, -0.06), hair, 0, 5.62, 0),
  ];
  if (hat === 'boater') {
    parts.push(part(Cyl(0.68, 0.68, 0.05, 18), hatColor, 0, 5.82, 0.02));
    parts.push(part(Cyl(0.4, 0.41, 0.3, 16), hatColor, 0, 5.98, 0.02));
    parts.push(part(Cyl(0.413, 0.413, 0.11, 16), '#1c1c22', 0, 5.89, 0.02));
  } else {
    // Derby: curled brim, domed crown.
    parts.push(part(lathe([[0.4, 0.0], [0.56, 0.0], [0.6, 0.06], [0.56, 0.03], [0.4, 0.02]], 18), hatColor, 0, 5.8, 0.02));
    parts.push(part(lathe([[0.4, 0], [0.41, 0.2], [0.36, 0.36], [0.2, 0.45], [0.0, 0.47]], 16), hatColor, 0, 5.8, 0.02));
  }
  return build(parts);
}

function woman(hatColor: string, trim: string, parasol: boolean, hair = HAIR[1], seated = false) {
  const sh = 4.4;
  const skirt: Part[] = seated
    ? [
      // Seated: the skirt over the lap, then falling from the knees to the floor.
      part(Ell(0.62, 0.42, 1.08, 14, 8), TINT, 0, 3.0, 0.5),
      part(lathe([[0.0, 0.3], [0.86, 0.3], [0.8, 0.6], [0.66, 2.0], [0.6, 2.95], [0.0, 3.0]], 16, 0.62), TINT, 0, 0, 1.2),
      part(Ell(0.14, 0.1, 0.3, 6, 4), '#1a1512', -0.22, 0.32, 1.8),
      part(Ell(0.14, 0.1, 0.3, 6, 4), '#1a1512', 0.22, 0.32, 1.8),
    ]
    : [
      // Gored walking skirt, flared at the hem and sweeping the ground.
      part(lathe([[0.0, 0.02], [1.08, 0.02], [1.05, 0.25], [0.86, 1.2], [0.62, 2.4], [0.44, 3.2], [0.0, 3.21]], 18, 0.92), TINT, 0, 0, 0),
    ];
  const parts: Part[] = [
    ...skirt,
    part(Cyl(0.45, 0.45, 0.16, 12).scale(1, 1, 0.8), '#2a2420', 0, 3.22, 0),
    // Shirtwaist: the pouched "pigeon" front of 1906, small waist, narrow shoulders.
    part(lathe([[0.44, 3.2], [0.5, 3.55], [0.6, 3.95], [0.55, 4.25], [0.42, 4.45], [0.16, 4.62]], 14, 0.72, 0.16), '#f3f0e8', 0, 0, 0),
    part(Cyl(0.15, 0.16, 0.24, 10), '#f3f0e8', 0, 4.66, 0.02),
    // Leg-of-mutton sleeves.
    part(Ell(0.24, 0.42, 0.24, 8, 6), '#f3f0e8', -0.55, 4.05, 0, [0.25, sh]),
    part(limb(0.15, 0.12, 1.25), '#f3f0e8', -0.6, 3.8, 0, [0.25, sh]),
    part(Ell(0.09, 0.17, 0.13, 6, 5), SKIN, -0.62, 2.57, 0.02, [0.25, sh]),
    part(Ell(0.24, 0.42, 0.24, 8, 6), '#f3f0e8', 0.55, 4.05, 0, [-0.25, sh]),
    part(Cyl(0.15, 0.16, 0.24, 8), SKIN, 0, 4.78, 0.02),
    part(Ell(0.3, 0.38, 0.34, 12, 9), SKIN, 0, 5.1, 0.03),
    // Gibson-girl pompadour, full at the sides with a knot at the back.
    part(Ell(0.37, 0.28, 0.4, 10, 7), hair, 0, 5.28, -0.04),
    part(Sph(0.18, 8, 6), hair, 0, 5.3, -0.36),
    // Broad hat, tilted forward, with flowers.
    part(Cyl(1.0, 1.0, 0.05, 20).rotateX(0.08), hatColor, 0, 5.47, 0.06),
    part(Cyl(0.4, 0.44, 0.26, 14), hatColor, 0, 5.6, 0.02),
    part(Sph(0.22, 7, 5), trim, 0.32, 5.66, 0.22),
    part(Sph(0.17, 7, 5), trim, -0.12, 5.7, 0.33),
    part(Sph(0.14, 7, 5), trim, 0.1, 5.72, 0.36),
  ];
  if (parasol && !seated) {
    parts.push(part(limb(0.15, 0.12, 1.0).rotateX(-1.2), '#f3f0e8', 0.6, 3.95, 0.05));
    parts.push(part(Ell(0.09, 0.17, 0.13, 6, 5), SKIN, 0.62, 3.75, 0.85));
    parts.push(part(Cyl(0.03, 0.03, 3.4, 5), '#3a2c20', 0.62, 5.35, 0.85));
    // Ribbed canopy: a shallow cone with scalloped ribs.
    const canopy = new THREE.ConeGeometry(1.75, 0.65, seg(16, 8), 1, true);
    const cp = canopy.attributes.position;
    for (let i = 0; i < cp.count; i++) {
      const ang = Math.atan2(cp.getZ(i), cp.getX(i));
      if (cp.getY(i) < 0) cp.setY(i, cp.getY(i) + Math.abs(Math.sin(ang * 4)) * 0.12);
    }
    canopy.computeVertexNormals();
    parts.push(part(canopy, '#f4f0e4', 0.62, 7.1, 0.85));
  } else {
    parts.push(part(limb(0.15, 0.12, 1.25), '#f3f0e8', 0.6, 3.8, 0, [-0.25, sh]));
    parts.push(part(Ell(0.09, 0.17, 0.13, 6, 5), SKIN, 0.62, 2.57, 0.02, [-0.25, sh]));
  }
  return build(parts);
}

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
  mesh: number;
  ox: number; oz: number; // origin of the walk line
  dx: number; dz: number; // walking direction
  t: number; // position along the line
  a: number; b: number; // walk interval along the line
  x: number; z: number; y: number;
  dir: number; // +1 / -1
  speed: number;
  pause: number;
  yaw: number;
  targetYaw: number;
  scale: number;
  /** Stride rate and phase for the vertex shader, and the tinted costume color. */
  walk?: [number, number];
  color?: THREE.Color;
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

export function buildCrowd(world: World, q: Quality): Crowd {
  const r = rng(2024);
  const blocked = occupancy(world.colliders);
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

  // Costumes: [geometry, palette for the tinted part, share of the crowd]
  const suits = ['#1d1f26', '#24262b', '#2e2b28', '#3a3733', '#4a4236', '#2a3140', '#5b5546', '#d9d2bf', '#e8e2d0', '#3d3a44'];
  const skirts = ['#1f1f24', '#2b2d3a', '#e9e4d6', '#d8d2c2', '#4a3f36', '#3c4a5c', '#f0ece2', '#5a5048', '#e4dccb'];
  const sailor = ['#f0ede4', '#1f2a4a', '#f0ede4'];
  const makeCostumes = (): { geo: THREE.BufferGeometry; palette: string[]; share: number; scale: [number, number] }[] => [
    { geo: man('boater', '#dcc47e', HAIR[0]), palette: suits, share: 0.2, scale: [0.95, 1.06] },
    { geo: man('boater', '#d6bf86', HAIR[2]), palette: suits, share: 0.14, scale: [0.95, 1.06] },
    { geo: man('derby', '#1e1c1c', HAIR[1]), palette: suits, share: 0.14, scale: [0.95, 1.05] },
    { geo: woman('#f1ede2', '#c9a7a0', false, HAIR[1]), palette: skirts, share: 0.18, scale: [0.94, 1.03] },
    { geo: woman('#2a2626', '#8d6b8f', false, HAIR[3]), palette: skirts, share: 0.12, scale: [0.94, 1.03] },
    { geo: woman('#e8dcc0', '#7f9a6b', true, HAIR[4]), palette: skirts, share: 0.1, scale: [0.94, 1.03] },
    { geo: man('boater', '#e8e2d2', HAIR[4]), palette: sailor, share: 0.12, scale: [0.55, 0.7] },
  ];  const costumes = makeCostumes();
  // The same costumes again, coarse and rough, for people further off.
  const lodGeos = [1, 2].map((level) => {
    LOW = level;
    const geos = makeCostumes().map((c) => c.geo);
    LOW = 0;
    return geos;
  });


  const uniforms = { uTime: { value: 0 } };
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  material.userData.noLook = false;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute float tint;
        attribute vec2 aSwing;
        attribute vec2 aWalk;
        uniform float uTime;`)
      .replace('#include <begin_vertex>', `
        vec3 transformed = vec3( position );
        {
          float ang = sin( uTime * aWalk.x + aWalk.y ) * aSwing.x * step( 0.01, aWalk.x );
          float py = aSwing.y;
          float yy = transformed.y - py, zz = transformed.z;
          float c = cos( ang ), s = sin( ang );
          transformed.y = py + yy * c - zz * s;
          transformed.z = yy * s + zz * c;
        }`)
      .replace('#include <color_vertex>', `
        vColor = vec4( 1.0 );
        vColor.rgb *= color;
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb *= mix( vec3( 1.0 ), instanceColor.rgb, tint );
        #endif`);
  };
  material.customProgramCacheKey = () => 'crowd';

  // Lay people out zone by zone.
  const total = q.crowd;
  const people: Person[] = [];
  const totalW = zones.reduce((s, z) => s + z.weight, 0);
  const pickCostume = () => {
    let t = r(), i = 0;
    while (i < costumes.length - 1 && t > costumes[i].share) { t -= costumes[i].share; i++; }
    return i;
  };
  for (const zone of zones) {
    const n = Math.round((zone.weight / totalW) * total);
    let tries = 0, made = 0;
    while (made < n && tries < n * 30) {
      tries++;
      const [x, z] = zone.sample();
      if (!free(x, z, zone.y)) continue;
      const walking = r() < zone.walkers;
      const mesh = pickCostume();
      const [s0, s1] = costumes[mesh].scale;
      const [dx, dz] = zone.dirs[Math.floor(r() * zone.dirs.length)];
      const p: Person = {
        mesh, ox: x, oz: z, dx, dz, t: 0, a: 0, b: 0, x, z, y: floorNear(x, z, zone.y), dir: r() < 0.5 ? -1 : 1,
        speed: 0, pause: 0, yaw: r() * Math.PI * 2, targetYaw: 0, scale: s0 + r() * (s1 - s0),
      };
      if (walking) {
        // Find the free stretch of the walk line through this point.
        // March out both ways from the start, carrying the height along, so the
        // stretch only includes ground reachable step by step (up stairs, not off decks).
        const y0 = floorNear(x, z, zone.y);
        const march = (dirn: number) => {
          let t = 0, y = y0;
          while (Math.abs(t) < zone.maxRun) {
            const nt = t + dirn * 2;
            const ny = floorNear(x + dx * nt, z + dz * nt, y);
            if (Number.isNaN(ny) || blocked(x + dx * nt, z + dz * nt, ny)) break;
            t = nt; y = ny;
          }
          return t;
        };
        let a = march(-1), b = march(1);
        if (b - a > zone.maxRun) { a = Math.max(a, -zone.maxRun / 2); b = a + zone.maxRun; }
        if (b - a > 24) {
          p.a = a; p.b = b;
          p.speed = (3.2 + r() * 1.6) * (p.scale < 0.8 ? 1.15 : 1);
          p.yaw = Math.atan2(dx * p.dir, dz * p.dir);
        }
      }
      p.targetYaw = p.yaw;
      people.push(p);
      made++;
      // Standing people often come in twos and threes.
      if (!p.speed && r() < 0.55) {
        const k = 1 + Math.floor(r() * 2);
        for (let i = 0; i < k && made < n; i++) {
          const ang = r() * Math.PI * 2;
          const qx = x + Math.cos(ang) * 2.6, qz = z + Math.sin(ang) * 2.6;
          if (!free(qx, qz, zone.y)) continue;
          const m2 = pickCostume();
          const [t0, t1] = costumes[m2].scale;
          const yaw = Math.atan2(x - qx, z - qz);
          people.push({ ...p, mesh: m2, ox: qx, oz: qz, x: qx, z: qz, y: floorNear(qx, qz, zone.y), yaw, targetYaw: yaw, scale: t0 + r() * (t1 - t0) });
          made++;
          p.yaw = p.targetYaw = Math.atan2(qx - x, qz - z);
        }
      }
    }
  }

  // Three instanced meshes per costume, near to far; people are dealt into them
  // by distance every frame.
  const group = new THREE.Group();
  group.name = 'crowd';
  const byMesh = costumes.map(() => [] as Person[]);
  for (const p of people) byMesh[p.mesh].push(p);
  type Slot = { mesh: THREE.InstancedMesh; walk: THREE.InstancedBufferAttribute };
  const slots: Slot[][] = [];
  costumes.forEach((c, i) => {
    const list = byMesh[i];
    for (const p of list) p.walk = [p.speed ? p.speed * 1.55 / p.scale : 0, r() * Math.PI * 2];
    for (const p of list) p.color = new THREE.Color(c.palette[Math.floor(r() * c.palette.length)]);
    const levels = [c.geo, lodGeos[0][i], lodGeos[1][i]].map((g0, lod): Slot => {
      const geo = g0.clone();
      const walk = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, list.length) * 2), 2);
      walk.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('aWalk', walk);
      const mesh = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
      mesh.count = 0;
      mesh.setColorAt(0, new THREE.Color());
      mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
      mesh.castShadow = q.peopleCastShadows;
      mesh.receiveShadow = lod === 0;
      mesh.frustumCulled = false;
      mesh.userData.noPick = true;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      group.add(mesh);
      return { mesh, walk };
    });
    slots.push(levels);
  });

  const m4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const eye = new THREE.Vector3(1e9, 0, 0);
  function write() {
    // From high up (the tower, the Chutes) the near ring widens a little.
    const lift = 1 + Math.max(0, eye.y - 20) / 300;
    const k = lift * q.detailDistance;
    const near2 = (NEAR * k) ** 2, mid2 = (MID * k) ** 2, far2 = (FAR * Math.max(1, q.detailDistance * 0.7)) ** 2;
    byMesh.forEach((list, i) => {
      const n = [0, 0, 0];
      for (const p of list) {
        const dx = eye.x - p.x, dz = eye.z - p.z, dy = eye.y - p.y;
        const d2 = dx * dx + dz * dz + dy * dy;
        if (d2 > far2) continue;
        // People right on top of the viewer step out of sight.
        if (Math.abs(dy - 5) < 6 && dx * dx + dz * dz < 3.5 * 3.5) continue;
        const lod = d2 < near2 ? 0 : d2 < mid2 ? 1 : 2;
        const { mesh, walk } = slots[i][lod];
        const j = n[lod]++;
        quat.setFromAxisAngle(up, p.yaw);
        pos.set(p.x, p.y, p.z);
        scl.setScalar(p.scale);
        mesh.setMatrixAt(j, m4.compose(pos, quat, scl));
        mesh.setColorAt(j, p.color!);
        walk.setXY(j, p.walk![0], p.walk![1]);
      }
      for (let lod = 0; lod < 3; lod++) {
        const { mesh, walk } = slots[i][lod];
        mesh.count = n[lod];
        mesh.instanceMatrix.clearUpdateRanges();
        mesh.instanceMatrix.addUpdateRange(0, n[lod] * 16);
        mesh.instanceMatrix.needsUpdate = true;
        mesh.instanceColor!.clearUpdateRanges();
        mesh.instanceColor!.addUpdateRange(0, n[lod] * 3);
        mesh.instanceColor!.needsUpdate = true;
        walk.clearUpdateRanges();
        walk.addUpdateRange(0, n[lod] * 2);
        walk.needsUpdate = true;
      }
    });
  }
  write();

  function update(dt: number, viewer: THREE.Vector3) {
    eye.copy(viewer);
    uniforms.uTime.value += dt;
    if (dt <= 0) { write(); return; }
    for (const p of people) {
      if (!p.speed) {
        // Standing: now and then turn to look at something else.
        if (r() < dt * 0.02) p.targetYaw = p.yaw + (r() - 0.5) * 2;
      } else if (p.pause > 0) {
        p.pause -= dt;
      } else {
        let t = p.t + p.dir * p.speed * dt;
        if (t > p.b || t < p.a) {
          t = THREE.MathUtils.clamp(t, p.a, p.b);
          p.dir = -p.dir;
          p.pause = 0.5 + r() * 3;
          p.targetYaw = Math.atan2(p.dx * p.dir, p.dz * p.dir);
        }
        p.t = t;
        p.x = p.ox + p.dx * t;
        p.z = p.oz + p.dz * t;
        const f = floorNear(p.x, p.z, p.y);
        if (!Number.isNaN(f)) p.y = f;
      }
      // Turn smoothly toward the target heading.
      let d = p.targetYaw - p.yaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      p.yaw += d * Math.min(1, dt * 3);
    }
    write();
  }

  console.info(`[dreamland] ${people.length} people`);
  return { group, update };
}

// --- People on rides ------------------------------------------------------------
// The same figures as the crowd, baked into one static mesh per ride: seated with
// their hands in their laps (boats, cars, benches), or standing (a boatman).

/** Seat top (or floor, for standing people) and the direction the person faces (0 = +z). */
export interface Seat { x: number; y: number; z: number; ry: number; standing?: boolean; scale?: number; /** clothing colour, instead of a random one (waiters, nurses) */ suit?: string; /** 'man' or 'woman', instead of either */ sex?: 'man' | 'woman' }

const riderMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
riderMaterial.userData.noLook = true;
type Kind = { geo: THREE.BufferGeometry; palette: string[]; seatH: number };
/** Per detail level (full, coarse, rough): seated and standing figures. */
const kindCache: { seated: Kind[]; standing: Kind[] }[] = [];
/** Indoor audiences can't be seen from far off: these hide them sooner. */
export const INDOOR_LOD = [60, 130, 200];
/** Distances (ft) at which ride passengers switch to coarser figures, and beyond which they are hidden. */
export const RIDER_LOD = [90, 280, 700];

/** Rotate the swinging parts (arms) forward about their pivots and drop the animation attributes. */
function pose(geo: THREE.BufferGeometry, armForward: number) {
  const p = geo.attributes.position, n = geo.attributes.normal, sw = geo.attributes.aSwing;
  for (let i = 0; i < p.count; i++) {
    if (sw.getX(i) === 0) continue;
    const a = armForward;
    const c = Math.cos(a), s = Math.sin(a), py = sw.getY(i);
    const y = p.getY(i) - py, z = p.getZ(i);
    p.setY(i, py + y * c - z * s); p.setZ(i, y * s + z * c);
    const ny = n.getY(i), nz = n.getZ(i);
    n.setY(i, ny * c - nz * s); n.setZ(i, ny * s + nz * c);
  }
  return geo;
}

function kinds(standing: boolean) {
  const suits = ['#1d1f26', '#24262b', '#2e2b28', '#3a3733', '#4a4236', '#2a3140', '#5b5546', '#d9d2bf', '#e8e2d0'];
  const skirts = ['#1f1f24', '#2b2d3a', '#e9e4d6', '#d8d2c2', '#4a3f36', '#3c4a5c', '#f0ece2', '#5a5048'];
  const arm = standing ? 0 : -0.62;
  const out: Kind[] = [
    { geo: pose(man('boater', '#dcc47e', HAIR[0], !standing), arm), palette: suits, seatH: 2.75 },
    { geo: pose(man('derby', '#1e1c1c', HAIR[1], !standing), arm), palette: suits, seatH: 2.75 },
    { geo: pose(man('boater', '#d6bf86', HAIR[2], !standing), arm), palette: suits, seatH: 2.75 },
    { geo: pose(woman('#f1ede2', '#c9a7a0', false, HAIR[1], !standing), arm), palette: skirts, seatH: 3.05 },
    { geo: pose(woman('#2a2626', '#8d6b8f', false, HAIR[3], !standing), arm), palette: skirts, seatH: 3.05 },
    { geo: pose(woman('#e8dcc0', '#7f9a6b', false, HAIR[4], !standing), arm), palette: skirts, seatH: 3.05 },
  ];
  return out;
}

/**
 * One mesh holding a person at each seat, varied by `seed`. Mark the mesh (or a
 * parent) `userData.dynamic` if the ride moves.
 */
export function ridersMesh(seats: Seat[], seed: number, dists: number[] = RIDER_LOD): THREE.Object3D {
  for (let level = kindCache.length; level < 3; level++) {
    LOW = level;
    kindCache.push({ seated: kinds(false), standing: kinds(true) });
    LOW = 0;
  }
  const lod = new THREE.LOD();
  lod.userData.noPick = true;
  dists.forEach((dist, level) => lod.addLevel(ridersAt(seats, seed, level), level === 0 ? 0 : dists[level - 1]));
  lod.addLevel(new THREE.Object3D(), dists[2]);
  if (seats.length) {
    // Measure distance from the middle of the group, not its origin.
    const c = seats.reduce((v, st) => v.add(new THREE.Vector3(st.x, st.y, st.z)), new THREE.Vector3()).divideScalar(seats.length);
    for (const l of lod.levels) l.object.position.sub(c);
    lod.position.copy(c);
  }
  return lod;
}

function ridersAt(seats: Seat[], seed: number, level: number): THREE.Mesh {
  const { seated, standing } = kindCache[level];
  const rnd = rng(((Math.abs(Math.floor(seed)) * 7919 + 17) % 2147483646) + 1);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const c = new THREE.Color();
  const geos = seats.map((st) => {
    const set = st.standing ? standing : seated;
    const pick = Math.floor(rnd() * set.length);
    const k = set[st.sex === 'man' ? pick % 3 : st.sex === 'woman' ? 3 + (pick % 3) : pick];
    const g = k.geo.clone();
    const tone = k.palette[Math.floor(rnd() * k.palette.length)];
    c.set(st.suit ?? tone);
    const col = g.attributes.color, tint = g.attributes.tint;
    for (let i = 0; i < col.count; i++) {
      if (tint.getX(i) < 0.5) continue;
      col.setXYZ(i, col.getX(i) * c.r, col.getY(i) * c.g, col.getZ(i) * c.b);
    }
    g.deleteAttribute('tint');
    g.deleteAttribute('aSwing');
    const sc = (st.scale ?? 1) * (0.95 + rnd() * 0.08);
    g.translate(0, st.standing ? 0 : -k.seatH, 0);
    g.applyMatrix4(m4.compose(new THREE.Vector3(st.x, st.y, st.z), q.setFromAxisAngle(up, st.ry + (rnd() - 0.5) * 0.25), new THREE.Vector3(sc, sc, sc)));
    return g;
  });
  const mesh = new THREE.Mesh(geos.length ? mergeGeometries(geos)! : new THREE.BufferGeometry(), riderMaterial);
  mesh.castShadow = level < 2;
  mesh.receiveShadow = true;
  // Not merged into the static batches (they drop vertex colors) and not pickable.
  mesh.userData.noPick = true;
  return mesh;
}
