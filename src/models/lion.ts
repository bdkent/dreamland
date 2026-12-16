import * as THREE from 'three';
import { noise3 } from './carving';
import { V3, cone, ell, meshSDF, smin, sph } from './sdf';

// The staff lions on the Chutes bridge. In the 1905 photograph "Shooting the
// Chutes" (LoC 4a12421) a white lion rears up on a great ball at each end of
// the bridge, standing on its hind legs with its forepaws raised against a
// shield. Built once as a signed distance field and meshed. Local frame: the
// hind feet at y = 0, the lion faces +z, about 6.5 ft tall.

const HIP: V3 = [0, 2.3, -0.2];
const CHEST: V3 = [0, 4.3, 0.35];

function lionSDF(x: number, y: number, z: number) {
  // body rearing up: haunches, a long barrel and a deep chest
  let d = ell(x, y, z, HIP, [0.95, 0.95, 0.9]);
  d = smin(d, cone(x, y, z, HIP, CHEST, 0.85, 0.95), 0.5);
  d = smin(d, ell(x, y, z, [0, 4.0, 0.55], [0.85, 1.0, 0.7]), 0.4);
  // hind legs: a bent thigh and a straight shank to big paws
  for (const s of [-1, 1]) {
    const knee: V3 = [s * 0.55, 1.6, 0.55], hock: V3 = [s * 0.5, 0.75, -0.35], paw: V3 = [s * 0.5, 0.2, 0.15];
    d = smin(d, cone(x, y, z, [s * 0.5, 2.3, -0.1], knee, 0.55, 0.36), 0.35);
    d = smin(d, cone(x, y, z, knee, hock, 0.34, 0.26), 0.2);
    d = smin(d, cone(x, y, z, hock, paw, 0.26, 0.24), 0.15);
    d = smin(d, ell(x, y, z, [s * 0.5, 0.18, 0.3], [0.3, 0.2, 0.42]), 0.15);
  }
  // forelegs raised to the top of the shield
  for (const s of [-1, 1]) {
    const sh: V3 = [s * 0.6, 4.5, 0.55], el: V3 = [s * 0.75, 4.2, 1.35], pw: V3 = [s * 0.45, 4.7, 1.75];
    d = smin(d, cone(x, y, z, sh, el, 0.4, 0.3), 0.25);
    d = smin(d, cone(x, y, z, el, pw, 0.3, 0.26), 0.2);
    d = smin(d, sph(x, y, z, pw, 0.3), 0.15);
  }
  // the mane: a heavy ruff of curls round the head and down the chest
  const curl = 0.12 * noise3(x * 3.1, y * 3.1, z * 3.1);
  d = smin(d, ell(x, y, z, [0, 5.25, 0.45], [1.05, 1.1, 0.95]) + curl, 0.35);
  d = smin(d, ell(x, y, z, [0, 4.5, 0.75], [0.8, 0.9, 0.55]) + curl, 0.3);
  // head and muzzle, turned a little to the side and roaring
  d = smin(d, ell(x, y, z, [0.1, 5.45, 1.05], [0.55, 0.55, 0.55]), 0.2);
  d = smin(d, ell(x, y, z, [0.15, 5.25, 1.55], [0.36, 0.3, 0.38]), 0.15);
  d = Math.max(d, -ell(x, y, z, [0.15, 5.12, 1.9], [0.22, 0.08, 0.2])); // open jaw
  // tail curling up from the haunches behind
  d = smin(d, cone(x, y, z, [0, 2.0, -0.9], [0.2, 1.0, -1.6], 0.18, 0.13), 0.2);
  d = smin(d, cone(x, y, z, [0.2, 1.0, -1.6], [0.35, 2.4, -1.9], 0.13, 0.1), 0.1);
  d = smin(d, sph(x, y, z, [0.35, 2.5, -1.9], 0.2), 0.1);
  // the shield the forepaws hold, an oval cartouche standing on the ball
  const sz = 1.85;
  const shield = Math.max(ell(x, y, z, [0, 3.2, sz], [0.95, 1.55, 0.6]), Math.abs(z - sz) - 0.14);
  d = smin(d, shield, 0.1);
  return d;
}

let cache: THREE.BufferGeometry | null = null;

/** The rearing lion with its shield, shared by every copy. */
export function lionGeometry() {
  if (!cache) cache = meshSDF(lionSDF, [0, 3.2, 0], 3.6, 72, undefined, 3);
  return cache;
}
