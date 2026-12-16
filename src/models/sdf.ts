import * as THREE from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';

// Small signed-distance toolkit for sculpted figures: soft unions, tapered
// capsules, ellipsoids, and a mesher that runs marching cubes over a cube of
// space, sampling voxel by voxel only near the surface.

export type V3 = [number, number, number];

export const smin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);

/** Capsule from a to b whose radius tapers from ra to rb. */
export function cone(px: number, py: number, pz: number, a: V3, b: V3, ra: number, rb: number) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const qx = px - a[0], qy = py - a[1], qz = pz - a[2];
  const t = Math.min(1, Math.max(0, (qx * bx + qy * by + qz * bz) / (bx * bx + by * by + bz * bz)));
  const dx = qx - bx * t, dy = qy - by * t, dz = qz - bz * t;
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * t);
}

/** A chain of tapered capsules through pts, radius running from r0 to r1. */
export function chain(px: number, py: number, pz: number, pts: V3[], r0: number, r1: number, k = 0.3) {
  let d = 1e9;
  const n = pts.length - 1;
  for (let i = 0; i < n; i++) {
    const ra = r0 + ((r1 - r0) * i) / n, rb = r0 + ((r1 - r0) * (i + 1)) / n;
    d = smin(d, cone(px, py, pz, pts[i], pts[i + 1], ra, rb), k);
  }
  return d;
}

/** Ellipsoid (approximate distance), pitched about x by `tilt`. */
export function ell(px: number, py: number, pz: number, c: V3, r: V3, tilt = 0) {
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

export const sph = (px: number, py: number, pz: number, c: V3, r: number) => Math.hypot(px - c[0], py - c[1], pz - c[2]) - r;

/**
 * Meshes `sdf` inside the cube centred on `c` with half-size `half`, at `res`
 * voxels a side. `inBox` culls blocks that cannot hold any surface.
 */
export function meshSDF(sdf: (x: number, y: number, z: number) => number, c: V3, half: number, res: number, inBox: (x: number, y: number, z: number) => boolean = () => true) {
  const mc = new MarchingCubes(res, new THREE.MeshBasicMaterial(), false, false, 700000);
  mc.isolation = 0;
  const f = mc.field as Float32Array;
  f.fill(-1);
  const n = res, hs = n / 2;
  const h = half / hs;
  const co = (i: number) => ((i - hs) / hs) * half;
  const B = 4;
  const skip = Math.sqrt(3) * (B / 2) * h + 1.0;
  for (let k0 = 1; k0 < n - 1; k0 += B) {
    for (let j0 = 1; j0 < n - 1; j0 += B) {
      for (let i0 = 1; i0 < n - 1; i0 += B) {
        const i1 = Math.min(i0 + B, n - 1), j1 = Math.min(j0 + B, n - 1), k1 = Math.min(k0 + B, n - 1);
        const xc = co((i0 + i1 - 1) / 2) + c[0], yc = co((j0 + j1 - 1) / 2) + c[1], zc = co((k0 + k1 - 1) / 2) + c[2];
        if (!inBox(xc, yc, zc)) continue;
        const dc = sdf(xc, yc, zc);
        if (dc > skip) continue;
        for (let k = k0; k < k1; k++) {
          const z = co(k) + c[2];
          for (let j = j0; j < j1; j++) {
            const y = co(j) + c[1];
            for (let i = i0; i < i1; i++) {
              const idx = i + j * n + k * n * n;
              f[idx] = dc < -skip ? 1 : -sdf(co(i) + c[0], y, z);
            }
          }
        }
      }
    }
  }
  mc.update();
  const count = mc.count as number;
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3);
  const sp = mc.positionArray as Float32Array, sn = mc.normalArray as Float32Array;
  for (let v = 0; v < count; v++) {
    pos[v * 3] = sp[v * 3] * half + c[0];
    pos[v * 3 + 1] = sp[v * 3 + 1] * half + c[1];
    pos[v * 3 + 2] = sp[v * 3 + 2] * half + c[2];
    nor.set(sn.subarray(v * 3, v * 3 + 3), v * 3);
  }
  mc.geometry.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return g;
}
