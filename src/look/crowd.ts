import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Collider, World } from '../world';
import { CHUTES, COURT, FOOTBRIDGE, LAGOON, PARK, PIER, SURF, TOWER, surfZ } from '../siteplan';
import type { Quality } from './quality';

// Summer 1906 crowds: men in dark or light suits under straw boaters and
// derbies, women in white shirtwaists, long skirts and broad hats, some under
// parasols, children in sailor suits. Each figure is a few dozen triangles;
// each costume is one instanced mesh. Legs and arms swing in the vertex shader.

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
const Cyl = (rt: number, rb: number, h: number, s = 8) => new THREE.CylinderGeometry(rt, rb, h, s);
const Sph = (r: number) => new THREE.SphereGeometry(r, 8, 6);

function man(hat: 'boater' | 'derby', hatColor: string) {
  const hip = 2.8, sh = 4.85;
  const parts: Part[] = [
    part(Cyl(0.22, 0.18, 2.8, 6), TINT, -0.25, 1.4, 0, [0.45, hip]),
    part(Cyl(0.22, 0.18, 2.8, 6), TINT, 0.25, 1.4, 0, [-0.45, hip]),
    part(B(0.44, 0.25, 0.78), '#1a1714', -0.24, 0.12, 0.12, [0.45, hip]),
    part(B(0.44, 0.25, 0.78), '#1a1714', 0.24, 0.12, 0.12, [-0.45, hip]),
    part(Cyl(0.62, 0.55, 2.25, 10).scale(1, 1, 0.62), TINT, 0, 3.9, 0),
    part(B(0.4, 0.75, 0.06), '#f1eee6', 0, 4.62, 0.36),
    part(Cyl(0.17, 0.15, 2.0, 6), TINT, -0.74, 3.9, 0, [-0.35, sh]),
    part(Cyl(0.17, 0.15, 2.0, 6), TINT, 0.74, 3.9, 0, [0.35, sh]),
    part(B(0.26, 0.32, 0.3), SKIN, -0.78, 2.75, 0, [-0.35, sh]),
    part(B(0.26, 0.32, 0.3), SKIN, 0.78, 2.75, 0, [0.35, sh]),
    part(Cyl(0.18, 0.2, 0.3, 6), SKIN, 0, 5.12, 0),
    part(Sph(0.42), SKIN, 0, 5.48, 0),
  ];
  if (hat === 'boater') {
    parts.push(part(Cyl(0.66, 0.66, 0.06, 12), hatColor, 0, 5.78, 0));
    parts.push(part(Cyl(0.42, 0.42, 0.3, 10), hatColor, 0, 5.94, 0));
    parts.push(part(Cyl(0.425, 0.425, 0.1, 10), '#1c1c22', 0, 5.86, 0));
  } else {
    parts.push(part(Cyl(0.56, 0.56, 0.05, 12), hatColor, 0, 5.76, 0));
    const crown = new THREE.SphereGeometry(0.42, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    crown.scale(1, 1.1, 1);
    parts.push(part(crown, hatColor, 0, 5.76, 0));
  }
  return build(parts);
}

function woman(hatColor: string, trim: string, parasol: boolean) {
  const sh = 4.45;
  const parts: Part[] = [
    part(Cyl(0.5, 1.05, 3.15, 10), TINT, 0, 1.58, 0),
    part(Cyl(0.52, 0.5, 0.25, 10), '#2a2420', 0, 3.2, 0),
    part(Cyl(0.5, 0.58, 1.3, 10), '#f3f0e8', 0, 3.95, 0),
    part(Cyl(0.2, 0.14, 1.7, 6), '#f3f0e8', -0.62, 3.75, 0, [0.25, sh]),
    part(Cyl(0.2, 0.14, 1.7, 6), '#f3f0e8', 0.62, 3.75, 0, [-0.25, sh]),
    part(B(0.24, 0.28, 0.26), SKIN, -0.62, 2.8, 0, [0.25, sh]),
    part(Cyl(0.16, 0.18, 0.3, 6), SKIN, 0, 4.72, 0),
    part(Sph(0.38), SKIN, 0, 5.05, 0),
    part(Sph(0.3), '#4a3426', 0, 5.18, -0.22),
    part(Cyl(1.0, 1.0, 0.06, 14), hatColor, 0, 5.4, 0.05),
    part(Cyl(0.42, 0.46, 0.3, 10), hatColor, 0, 5.56, 0.05),
    part(Sph(0.26), trim, 0.3, 5.66, 0.2),
    part(Sph(0.2), trim, -0.15, 5.7, 0.3),
  ];
  if (parasol) {
    parts.push(part(B(0.24, 0.28, 0.26), SKIN, 0.62, 3.9, 0.2));
    parts.push(part(Cyl(0.04, 0.04, 3.2, 4), '#3a2c20', 0.66, 5.4, 0.2));
    parts.push(part(new THREE.ConeGeometry(1.7, 0.7, 12, 1, true), '#f4f0e4', 0.66, 7.0, 0.2));
  } else {
    parts.push(part(B(0.24, 0.28, 0.26), SKIN, 0.62, 2.8, 0, [-0.25, sh]));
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
    return grid[j * W + i] === 1;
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
    { sample: rect(PARK.west + 10, PARK.east - 10, PARK.beach + 3, PARK.water - 4), y: 0, dirs: [[1, 0]], weight: 0.06, walkers: 0.3, maxRun: 200 },
    { sample: rect(PIER.x - PIER.w / 2 + 4, PIER.x + PIER.w / 2 - 4, PIER.rampZ1 + 6, PIER.z1 - 6), y: PIER.deckY, dirs: [[0, 1]], weight: 0.04, walkers: 0.6, maxRun: 300 },
    { sample: rect(-36, 36, CHUTES.z1 - 2, CHUTES.z1 + 12), y: CHUTES.top, dirs: [[1, 0]], weight: 0.006, walkers: 0, maxRun: 0 },
  ];

  const floorNear = (x: number, z: number, y: number) => {
    let best = NaN, bd = 4;
    for (const f of world.floorsAt(x, z)) {
      const d = Math.abs(f - y);
      if (d < bd) { bd = d; best = f; }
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
  const costumes: { geo: THREE.BufferGeometry; palette: string[]; share: number; scale: [number, number] }[] = [
    { geo: man('boater', '#dcc47e'), palette: suits, share: 0.34, scale: [0.95, 1.06] },
    { geo: man('derby', '#1e1c1c'), palette: suits, share: 0.14, scale: [0.95, 1.05] },
    { geo: woman('#f1ede2', '#c9a7a0', false), palette: skirts, share: 0.18, scale: [0.94, 1.03] },
    { geo: woman('#2a2626', '#8d6b8f', false), palette: skirts, share: 0.12, scale: [0.94, 1.03] },
    { geo: woman('#e8dcc0', '#7f9a6b', true), palette: skirts, share: 0.1, scale: [0.94, 1.03] },
    { geo: man('boater', '#e8e2d2'), palette: sailor, share: 0.12, scale: [0.55, 0.7] },
  ];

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
        const at = (t: number) => free(x + dx * t, z + dz * t, zone.y);
        let a = 0, b = 0;
        while (b - a < zone.maxRun && at(a - 2)) a -= 2;
        while (b - a < zone.maxRun && at(b + 2)) b += 2;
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

  // One instanced mesh per costume.
  const group = new THREE.Group();
  group.name = 'crowd';
  const byMesh = costumes.map(() => [] as Person[]);
  for (const p of people) byMesh[p.mesh].push(p);
  const meshes: THREE.InstancedMesh[] = [];
  const color = new THREE.Color();
  costumes.forEach((c, i) => {
    const list = byMesh[i];
    const geo = c.geo.clone();
    const walk = new Float32Array(Math.max(1, list.length) * 2);
    list.forEach((p, j) => {
      walk[j * 2] = p.speed ? p.speed * 1.55 / p.scale : 0;
      walk[j * 2 + 1] = r() * Math.PI * 2;
    });
    const walkAttr = new THREE.InstancedBufferAttribute(walk, 2);
    geo.setAttribute('aWalk', walkAttr);
    const mesh = new THREE.InstancedMesh(geo, material, Math.max(1, list.length));
    mesh.count = list.length;
    list.forEach((_, j) => mesh.setColorAt(j, color.set(c.palette[Math.floor(r() * c.palette.length)])));
    mesh.castShadow = q.peopleCastShadows;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.userData.noPick = true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    meshes.push(mesh);
    group.add(mesh);
  });

  const m4 = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const scl = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const eye = new THREE.Vector3(1e9, 0, 0);
  function write() {
    byMesh.forEach((list, i) => {
      const mesh = meshes[i];
      list.forEach((p, j) => {
        quat.setFromAxisAngle(up, p.yaw);
        pos.set(p.x, p.y, p.z);
        const near = Math.abs(eye.y - p.y - 5) < 6 && Math.hypot(eye.x - p.x, eye.z - p.z) < 3.5;
        scl.setScalar(near ? 0 : p.scale);
        mesh.setMatrixAt(j, m4.compose(pos, quat, scl));
      });
      mesh.instanceMatrix.needsUpdate = true;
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
