import * as THREE from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// The colossal winged woman over the Surf Avenue entrance (1905–1911), read
// from the 1908 photograph. She stands about 38 ft tall on a cloud plinth,
// head bowed and buried in her raised arms, bare to the hips, with heavy
// drapery knotted low on the hips and falling in deep folds to a pool at her
// feet. Her right leg carries the weight and the left knee comes forward. The
// wings rise behind her shoulders above her head and hang down along the arch
// in layers: rows of rounded coverts over long flight feathers.
//
// The figure is one smooth surface, built as a signed distance field (soft
// unions of capsules and ellipsoids, with folds cut into the drapery) and
// meshed once at load with marching cubes. The wings are separate feather
// solids merged into one mesh each. Local frame: feet at y = 0, facing +z;
// the figure's right is -x.

type V3 = [number, number, number];

const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

/** Capsule from a to b whose radius tapers from ra to rb. */
function cone(px: number, py: number, pz: number, a: V3, b: V3, ra: number, rb: number) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const qx = px - a[0], qy = py - a[1], qz = pz - a[2];
  const t = Math.min(1, Math.max(0, (qx * bx + qy * by + qz * bz) / (bx * bx + by * by + bz * bz)));
  const dx = qx - bx * t, dy = qy - by * t, dz = qz - bz * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t);
}

/** Ellipsoid (approximate distance), optionally pitched forward about x by `tilt`. */
function ell(px: number, py: number, pz: number, c: V3, r: V3, tilt = 0) {
  let x = px - c[0], y = py - c[1], z = pz - c[2];
  if (tilt) {
    const cs = Math.cos(tilt), sn = Math.sin(tilt);
    const y2 = y * cs - z * sn;
    z = y * sn + z * cs;
    y = y2;
  }
  const k0 = Math.hypot(x / r[0], y / r[1], z / r[2]);
  const k1 = Math.hypot(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2]));
  return k1 === 0 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
}

const sph = (px: number, py: number, pz: number, c: V3, r: number) =>
  Math.hypot(px - c[0], py - c[1], pz - c[2]) - r;

// Joints of the pose
const R_SH: V3 = [-3.5, 30.6, -0.1], L_SH: V3 = [3.5, 30.4, -0.1];
const R_EL: V3 = [-4.9, 35.6, 2.8], L_EL: V3 = [3.0, 31.6, 4.3];
const R_HA: V3 = [1.3, 37.0, 2.7], L_HA: V3 = [-0.2, 34.9, 3.7];
const R_HIP: V3 = [-1.9, 19.4, 0], L_HIP: V3 = [1.9, 18.8, 0];
const R_KN: V3 = [-1.6, 10.2, 0.3], L_KN: V3 = [1.0, 10.6, 1.9];
const R_AN: V3 = [-1.3, 1.9, -0.3], L_AN: V3 = [2.3, 2.0, -0.9];

function body(x: number, y: number, z: number) {
  // Torso: ribcage, belly and pelvis, tilted for the contrapposto
  let d = ell(x, y, z, [0, 27.8, -0.1], [3.3, 3.7, 2.3]);
  d = smin(d, ell(x, y, z, [0, 24.4, 0.15], [2.75, 2.9, 2.05]), 1.6);
  d = smin(d, ell(x, y, z, [-0.1, 20.6, -0.05], [3.8, 2.7, 2.5]), 1.6);
  // Breasts lifted by the raised arms
  for (const s of [-1, 1]) d = smin(d, sph(x, y, z, [s * 1.45, 28.3, 1.75], 1.25), 0.9);
  // Shoulders, deltoids and a bowed neck
  d = smin(d, cone(x, y, z, R_SH, L_SH, 1.3, 1.3), 1.2);
  for (const sh of [R_SH, L_SH]) d = smin(d, sph(x, y, z, sh, 1.35), 0.8);
  d = smin(d, cone(x, y, z, [0, 30.8, -0.3], [0.1, 33.2, 0.9], 1.05, 0.95), 0.8);
  // Head, bowed forward into the arms
  d = smin(d, ell(x, y, z, [0.4, 34.2, 1.7], [1.75, 2.25, 2.0], 0.75), 0.5);
  d = smin(d, ell(x, y, z, [0.3, 35.0, 0.7], [2.0, 2.0, 2.1]), 0.9); // hair mass
  d = smin(d, ell(x, y, z, [0.2, 33.4, -0.6], [1.6, 1.8, 1.2]), 0.8); // hair falling at the nape
  // Arms raised, hands on the head and over the face
  d = smin(d, cone(x, y, z, R_SH, R_EL, 1.05, 0.8), 0.6);
  d = smin(d, cone(x, y, z, R_EL, R_HA, 0.8, 0.55), 0.4);
  d = smin(d, cone(x, y, z, L_SH, L_EL, 1.05, 0.8), 0.6);
  d = smin(d, cone(x, y, z, L_EL, L_HA, 0.8, 0.55), 0.4);
  d = smin(d, ell(x, y, z, R_HA, [0.9, 0.45, 0.8]), 0.3);
  d = smin(d, ell(x, y, z, L_HA, [0.8, 0.9, 0.45]), 0.3);
  return d;
}

function legs(x: number, y: number, z: number, fat: number) {
  let d = cone(x, y, z, R_HIP, R_KN, 1.9 + fat, 1.2 + fat);
  d = smin(d, cone(x, y, z, R_KN, R_AN, 1.2 + fat, 0.75 + fat), 0.6);
  d = smin(d, cone(x, y, z, L_HIP, L_KN, 1.9 + fat, 1.2 + fat), 0.8);
  d = smin(d, cone(x, y, z, L_KN, L_AN, 1.2 + fat, 0.75 + fat), 0.6);
  return d;
}

function drapery(x: number, y: number, z: number) {
  // Cloth clinging to the legs and the bent knee...
  let d = legs(x, y, z, 0.7);
  // ...gathered into a skirt that widens and pools at the base
  const t = Math.min(1, Math.max(0, (19 - y) / 19));
  const rx = 3.4 + 2.6 * t * t, rz = 2.35 + 2.2 * t * t;
  const skirt = Math.hypot(x / rx, (z + 0.3 * t) / rz) * Math.min(rx, rz) - Math.min(rx, rz);
  d = smin(d, skirt, 2.2);
  d = smin(d, ell(x, y, z, [0.2, 0.9, -0.2], [6.6, 1.6, 5.2]), 1.8); // pooled hem
  // Folds: deep vertical flutes that swing toward the gathered left hip
  const th = Math.atan2(z, x);
  const amp = 0.18 + 0.42 * t;
  d += amp * Math.sin(9 * th + 0.06 * y + 0.5 * Math.sin(0.2 * y + th * 2)) * 0.6;
  d += 0.12 * Math.sin(17 * th - 0.5 * y) * t;
  // Diagonal swags across the front, falling from the knot at her left hip
  const sw = y - (16.5 - 0.55 * x);
  d += 0.22 * Math.sin(sw * 1.4) * Math.exp(-((sw * sw) / 40)) * (z > 0 ? 1 : 0.3);
  // Upper edge: a rolled band running low and diagonally across the hips
  const edge = 19.6 + 0.35 * x - y;
  d = smax(d, -edge, 0.6);
  d -= 0.2 * Math.exp(-((edge - 0.4) * (edge - 0.4)) / 0.25);
  return d;
}

function plinth(x: number, y: number, z: number) {
  // A low bank of carved cloud under her feet
  let d = ell(x, y, z, [0, -0.6, 0], [8.2, 2.2, 6.4]);
  const puffs: [number, number, number, number][] = [
    [-6, 0.4, 2.5, 2.2], [-2.5, 0.2, 4.6, 2.0], [2.5, 0.3, 4.4, 2.1], [6.2, 0.5, 2.0, 2.3],
    [5.5, 0.2, -3.5, 2.0], [-5.8, 0.3, -3.0, 2.1], [0, 0.6, -4.8, 2.0],
  ];
  for (const [px, py, pz, r] of puffs) d = smin(d, sph(x, y, z, [px, py, pz], r), 1.2);
  return d;
}

function figureSDF(x: number, y: number, z: number) {
  let d = y > 15 ? body(x, y, z) : 1e9;
  if (y < 22) d = smin(d, drapery(x, y, z), 0.5);
  if (y < 3) d = smin(d, plinth(x, y, z), 0.8);
  return Math.max(d, -y - 0.01 + 0.0); // flat underside at y = 0
}

/** Meshes the figure: fills a marching-cubes field with -SDF and copies the surface out. */
function figureGeometry(res: number) {
  const H = 41, cy = 19.5, half = H / 2; // the cube spans y -1 .. 40, x and z ±20.5
  const mc = new MarchingCubes(res, new THREE.MeshBasicMaterial(), false, false, 160000);
  mc.isolation = 0;
  const f = mc.field as Float32Array;
  f.fill(-1);
  const n = res, hs = n / 2;
  for (let k = 1; k < n - 1; k++) {
    const z = ((k - hs) / hs) * half;
    if (z < -7 || z > 7.5) continue;
    for (let j = 1; j < n - 1; j++) {
      const y = ((j - hs) / hs) * half + cy;
      if (y < -0.6 || y > 39.5) continue;
      for (let i = 1; i < n - 1; i++) {
        const x = ((i - hs) / hs) * half;
        if (x < -9.5 || x > 9.5) continue;
        f[i + j * n + k * n * n] = -figureSDF(x, y, z);
      }
    }
  }
  mc.update();
  const count = mc.count as number;
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3);
  const sp = mc.positionArray as Float32Array, sn = mc.normalArray as Float32Array;
  for (let v = 0; v < count; v++) {
    pos[v * 3] = sp[v * 3] * half;
    pos[v * 3 + 1] = sp[v * 3 + 1] * half + cy;
    pos[v * 3 + 2] = sp[v * 3 + 2] * half;
    nor.set(sn.subarray(v * 3, v * 3 + 3), v * 3);
  }
  mc.geometry.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return g;
}

// --- Wings -----------------------------------------------------------------

/** A feather solid, base at the origin, tip at +y (length 1), lying in the xy plane. */
function featherGeometry(width: number, round: number) {
  const s = new THREE.Shape();
  const w = width / 2;
  s.moveTo(-w * 0.35, 0);
  s.bezierCurveTo(-w, 0.15, -w, 1 - round, -w * 0.55, 1 - round * 0.35);
  s.quadraticCurveTo(0, 1 + round * 0.15, w * 0.55, 1 - round * 0.35);
  s.bezierCurveTo(w, 1 - round, w, 0.15, w * 0.35, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.06, curveSegments: 6, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 1,
  });
  // Arch each feather gently so light rolls across it, with a raised quill
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, p.getZ(i) - 0.25 * (x * x) / (w * w) + 0.12 * Math.sin(Math.PI * y) + (Math.abs(x) < w * 0.12 ? 0.05 : 0));
  }
  g.computeVertexNormals();
  return g;
}

const FLIGHT = featherGeometry(0.2, 0.22);
const COVERT = featherGeometry(0.42, 0.4);
const SCALE = featherGeometry(0.75, 0.55);

function bezier(a: V3, b: V3, c: V3, t: number): THREE.Vector3 {
  const u = 1 - t;
  return new THREE.Vector3(
    u * u * a[0] + 2 * u * t * b[0] + t * t * c[0],
    u * u * a[1] + 2 * u * t * b[1] + t * t * c[1],
    u * u * a[2] + 2 * u * t * b[2] + t * t * c[2],
  );
}

/**
 * One wing. `s` is -1 for her right (the left as you face her), +1 for her
 * left. The bone runs from the shoulder blade up over her head to the wrist;
 * feathers hang from it, turning from straight down near the body to down and
 * out at the wrist, following the line of the arch.
 */
function wingGeometry(s: number, wristY: number, reach: number) {
  const parts: THREE.BufferGeometry[] = [];
  const root: V3 = [s * 2.0, 33, -2.4];
  const elbow: V3 = [s * reach * 0.4, wristY + 4, -3.0];
  const wrist: V3 = [s * reach, wristY, -2.2];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
  const put = (geo: THREE.BufferGeometry, at: THREE.Vector3, ang: number, len: number, wid: number, dz: number, twist: number) => {
    // ang: angle from straight down toward the outside of the wing
    const cup = 0.12 * Math.abs(at.x - root[0]); // outer feathers curl forward
    e.set(-0.12 - 0.02 * cup, twist + s * 0.08 * cup, Math.PI + s * ang, 'ZXY');
    q.setFromEuler(e);
    sc.set(wid, len, 1.5);
    m.compose(new THREE.Vector3(at.x, at.y, at.z + dz + cup * 0.6), q, sc);
    parts.push(geo.clone().applyMatrix4(m));
  };
  // Flight feathers along the bone: secondaries, then primaries fanning from the wrist
  const nSec = 16;
  for (let i = 0; i < nSec; i++) {
    const t = i / (nSec - 1);
    const at = bezier(root, elbow, wrist, 0.08 + t * 0.92);
    const ang = 0.02 + t * 0.3;
    const len = 20 + t * 10;
    put(FLIGHT, at, ang, len, 10, -0.35 * (i % 2), s * 0.05);
  }
  const wv = new THREE.Vector3(...wrist);
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const ang = 0.32 + t * 0.5;
    const len = 31 - t * 9;
    const at = wv.clone().add(new THREE.Vector3(s * t * 1.6, t * 1.2, -0.2 - t * 0.3));
    put(FLIGHT, at, ang, len, 10 - t * 2, -0.25 * (i % 2), s * 0.1);
  }
  // Greater coverts over the bases of the flight feathers
  for (let i = 0; i < 18; i++) {
    const t = i / 17;
    const at = bezier(root, elbow, wrist, 0.05 + t * 0.97);
    put(COVERT, at, 0.04 + t * 0.4, 9 + t * 3, 6.5, 0.55, 0);
  }
  // Rows of rounded lesser coverts, like scales, along the top of the wing
  for (let row = 0; row < 4; row++) {
    const n = 15 - row * 2;
    for (let i = 0; i < n; i++) {
      const t = (i + (row % 2) * 0.5) / n;
      const at = bezier(root, elbow, wrist, 0.03 + t * 0.95);
      at.y += 1.2 - row * 0.2;
      const ang = 0.06 + t * 0.4;
      // step each row a little down the feather direction, and in front
      at.x += s * Math.sin(ang) * row * 1.6;
      at.y -= Math.cos(ang) * row * 1.6;
      put(SCALE, at, ang, 3.4 + row * 0.6, 4.2 - row * 0.3, 0.9 + (3 - row) * 0.22, 0);
    }
  }
  // Marginal coverts rolling over the leading edge
  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    const at = bezier(root, elbow, wrist, t);
    at.y += 2.4;
    put(SCALE, at, 0.2 + t * 0.4, 2.8, 3.2, 1.9, 0);
  }
  const g = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  return g;
}

export function buildAngel(m: THREE.Material, res = 112) {
  const g = new THREE.Group();
  const t0 = performance.now();
  const fig = new THREE.Mesh(figureGeometry(res), m);
  console.info(`[dreamland] angel sculpted in ${Math.round(performance.now() - t0)} ms`);
  fig.castShadow = fig.receiveShadow = true;
  g.add(fig);
  // Her right wing (left as you face her) hangs lower along the arch; her
  // left wing rises higher, its tip curling over the crown.
  for (const [s, wristY, reach] of [[-1, 45, 11], [1, 49, 12]] as const) {
    const w = new THREE.Mesh(wingGeometry(s, wristY, reach), m);
    w.castShadow = w.receiveShadow = true;
    g.add(w);
  }
  return g;
}
