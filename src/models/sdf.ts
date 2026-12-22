import * as THREE from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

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
 * voxels a side. `inBox` culls blocks that cannot hold any surface, and a
 * block is skipped when its centre lies more than `margin` (ft) beyond the
 * reach of the block: raise it for fields that badly overstate distance. The
 * mesh is welded and given `smooth` rounds of Taubin smoothing.
 */
export function meshSDF(sdf: (x: number, y: number, z: number) => number, c: V3, half: number, res: number, inBox: (x: number, y: number, z: number) => boolean = () => true, smooth = 4, margin = 1.0) {
  const mc = new MarchingCubes(res, new THREE.MeshBasicMaterial(), false, false, 700000);
  mc.isolation = 0;
  const f = mc.field as Float32Array;
  f.fill(-1);
  const n = res, hs = n / 2;
  const h = half / hs;
  const co = (i: number) => ((i - hs) / hs) * half;
  const B = 4;
  const skip = Math.sqrt(3) * (B / 2) * h + margin;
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
  const pos = new Float32Array(count * 3);
  const sp = mc.positionArray as Float32Array;
  for (let v = 0; v < count; v++) {
    pos[v * 3] = sp[v * 3] * half + c[0];
    pos[v * 3 + 1] = sp[v * 3 + 1] * half + c[1];
    pos[v * 3 + 2] = sp[v * 3 + 2] * half + c[2];
  }
  mc.geometry.dispose();
  const soup = new THREE.BufferGeometry();
  soup.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const g = mergeVertices(soup, 1e-4);
  soup.dispose();
  if (smooth > 0) relax(g, smooth);
  g.computeVertexNormals();
  return g;
}

/**
 * Taubin smoothing: alternate shrink and inflate steps of Laplacian
 * relaxation. It irons out the faceting and voxel ripple marching cubes
 * leaves, so the figure reads as smooth modelled plaster, without the
 * shrinking plain Laplacian smoothing causes.
 */
export function relax(g: THREE.BufferGeometry, iterations: number) {
  const p = g.attributes.position.array as Float32Array;
  const idx = g.index!.array;
  const n = p.length / 3;
  // vertex adjacency in CSR form
  const deg = new Uint32Array(n);
  for (let i = 0; i < idx.length; i += 3) {
    deg[idx[i]] += 2; deg[idx[i + 1]] += 2; deg[idx[i + 2]] += 2;
  }
  const start = new Uint32Array(n + 1);
  for (let v = 0; v < n; v++) start[v + 1] = start[v] + deg[v];
  const nb = new Uint32Array(start[n]);
  const fill = start.slice(0, n);
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2];
    nb[fill[a]++] = b; nb[fill[a]++] = c;
    nb[fill[b]++] = a; nb[fill[b]++] = c;
    nb[fill[c]++] = a; nb[fill[c]++] = b;
  }
  const tmp = new Float32Array(p.length);
  const step = (f: number) => {
    for (let v = 0; v < n; v++) {
      const s0 = start[v], s1 = start[v + 1];
      if (s1 === s0) continue;
      let sx = 0, sy = 0, sz = 0;
      for (let k = s0; k < s1; k++) {
        const u = nb[k] * 3;
        sx += p[u]; sy += p[u + 1]; sz += p[u + 2];
      }
      const inv = 1 / (s1 - s0), o = v * 3;
      tmp[o] = p[o] + f * (sx * inv - p[o]);
      tmp[o + 1] = p[o + 1] + f * (sy * inv - p[o + 1]);
      tmp[o + 2] = p[o + 2] + f * (sz * inv - p[o + 2]);
    }
    p.set(tmp);
  };
  for (let i = 0; i < iterations; i++) {
    step(0.5);
    step(-0.53);
  }
  g.attributes.position.needsUpdate = true;
}

