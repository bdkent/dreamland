import * as THREE from 'three';
import { noise3 } from './carving';
import { V3, cone, ell, meshSDF, smax, smin, sph } from './sdf';

// The park's smaller staff statues, sculpted as signed distance fields and
// meshed once per kind at load, like the entrance angel: robed classical
// figures (the saints and angels of End of the World, the torch-bearer on
// the arch, the groups on the forecourt rocks), uniformed men (the helmeted
// firemen of Fighting the Flames, guardsmen), and the seated lions of the
// parapets. Canonical size: 6 ft to the top of the head, feet at y = 0,
// facing +z; callers scale copies to the height they need.

export type Hat = 'fireman' | 'cap' | 'none';
export type Pose = 'rest' | 'axe' | 'raised';

/** Fold profile: about -0.35 on the broad ridges, +1 in the narrow creases. */
function crease(ph: number) {
  const u = Math.abs(Math.sin(ph));
  const v = 1 - u;
  return v * v * v * 1.35 - 0.35 * u;
}

/** An arm from shoulder through elbow and wrist to an open hand pointing on along the forearm. */
function arm(x: number, y: number, z: number, sh: V3, el: V3, wr: V3, r = 1) {
  let d = cone(x, y, z, sh, el, 0.155 * r, 0.11 * r);
  d = smin(d, cone(x, y, z, el, wr, 0.115 * r, 0.075 * r), 0.06);
  const dx = wr[0] - el[0], dy = wr[1] - el[1], dz = wr[2] - el[2];
  const l = Math.hypot(dx, dy, dz);
  d = smin(d, ell(x, y, z, [wr[0] + (dx / l) * 0.12, wr[1] + (dy / l) * 0.12, wr[2] + (dz / l) * 0.12], [0.09 * r, 0.09 * r, 0.09 * r]), 0.05); // the hand
  return d;
}

/** The head: an oval face with brow, nose, chin and mouth, the neck below. */
function head(x: number, y: number, z: number, male: boolean) {
  let d = ell(x, y, z, [0, 5.64, -0.05], [0.3, 0.33, 0.34]); // cranium
  d = smin(d, ell(x, y, z, [0, 5.46, 0.09], [male ? 0.27 : 0.26, 0.27, 0.24]), 0.08); // face
  d = smin(d, ell(x, y, z, [0, 5.32, 0.04], [male ? 0.25 : 0.23, 0.16, 0.22]), 0.08); // jaw
  d = smin(d, ell(x, y, z, [0, 5.25, 0.17], [male ? 0.15 : 0.13, 0.1, 0.11]), 0.06); // chin
  d = smin(d, ell(x, y, z, [0, 5.56, 0.25], [0.19, 0.045, 0.06]), 0.04); // brow
  d = smin(d, cone(x, y, z, [0, 5.55, 0.3], [0, 5.42, 0.36], 0.04, 0.05), 0.03); // nose
  for (const s of [-1, 1]) d = smax(d, -ell(x, y, z, [s * 0.095, 5.5, 0.36], [0.07, 0.04, 0.05]), 0.04); // the shadow of the eyes under the brow
  d = smin(d, cone(x, y, z, [0, 4.85, -0.01], [0, 5.3, 0.0], male ? 0.19 : 0.165, male ? 0.17 : 0.145), 0.1); // neck
  return d;
}

/** Hair: long and waved back into a knot for the robed figures, cropped short for the men. */
function hair(x: number, y: number, z: number, male: boolean) {
  let h = ell(x, y, z, [0, 5.72, -0.09], male ? [0.33, 0.33, 0.37] : [0.36, 0.38, 0.42]);
  if (!male) h = smin(h, ell(x, y, z, [0, 5.66, -0.5], [0.24, 0.21, 0.19]), 0.05); // the knot
  h += (male ? 0.012 : 0.035) * crease(Math.atan2(Math.abs(x), y - 5.25) * 13 + 2 * noise3(x * 6, y * 6, z * 6));
  // keep the face clear below the hairline
  const clear = Math.max(y - (male ? 5.76 : 5.7) + 2.2 * x * x, (male ? 0.0 : 0.1) - z);
  return smax(h, -clear, 0.04);
}

/** A robed classical figure: a long girdled chiton falling to the feet, a mantle rolled across the body. */
function robed(x: number, y: number, z: number, pose: Pose) {
  if (Math.abs(x) > 1.6 || Math.abs(z) > 1.2 || y > 7 || y < -0.2) return Math.max(Math.abs(x) - 1.4, Math.abs(z) - 1, y - 6.8, -y) ;
  let d = head(x, y, z, false);
  d = smin(d, hair(x, y, z, false), 0.03);
  // shoulders, chest and a softly modelled bust under the cloth
  d = smin(d, ell(x, y, z, [0, 4.55, 0], [0.54, 0.46, 0.31]), 0.12);
  for (const s of [-1, 1]) {
    d = smin(d, sph(x, y, z, [s * 0.5, 4.76, -0.01], 0.17), 0.15);
    d = smin(d, ell(x, y, z, [s * 0.2, 4.42, 0.2], [0.16, 0.15, 0.13]), 0.1);
  }
  // the high girdle and the cloth bloused over it
  d = smin(d, ell(x, y, z, [0, 4.07, 0], [0.42, 0.05, 0.3]), 0.03);
  d = smin(d, ell(x, y, z, [0, 3.78, 0], [0.43, 0.28, 0.3]), 0.12);
  // hips, swung a little over the right (weight-bearing) leg
  d = smin(d, ell(x, y, z, [-0.04, 3.28, 0], [0.5, 0.4, 0.32]), 0.18);
  // the skirt: one column widening to the hem, the free left knee pressing
  // forward through it, long folds hanging from the girdle
  const t = Math.min(1, Math.max(0, (3.4 - y) / 3.35));
  const rx = 0.5 + 0.24 * t, rz = 0.33 + 0.17 * t;
  let sk = Math.hypot(x / rx, (z - 0.02) / rz) * Math.min(rx, rz) - Math.min(rx, rz);
  sk = smin(sk, cone(x, y, z, [0.22, 3.0, 0.02], [0.24, 1.7, 0.2], 0.25, 0.2), 0.2);
  sk = smin(sk, cone(x, y, z, [0.24, 1.7, 0.2], [0.26, 0.2, 0.04], 0.2, 0.14), 0.2);
  const th = Math.atan2(z, x);
  const knee = Math.exp(-((x - 0.24) ** 2 + (y - 1.7) ** 2) / 0.25) * (z > 0 ? 1 : 0);
  sk += (0.03 + 0.045 * t) * (1 - 0.7 * knee) * crease(th * 7 + 0.5 * Math.sin(y * 0.8 + th * 2));
  sk = smax(sk, y - 3.5, 0.1);
  sk = smax(sk, -y, 0.04);
  d = smin(d, sk, 0.15);
  for (const s of [-1, 1]) d = smin(d, ell(x, y, z, [s * 0.2, 0.06, 0.38], [0.1, 0.065, 0.15]), 0.04); // toes at the hem
  // the mantle, rolled from the left shoulder across the body to the right hip
  let m = cone(x, y, z, [0.46, 4.86, 0.0], [0.1, 3.98, 0.24], 0.13, 0.16);
  m = smin(m, cone(x, y, z, [0.1, 3.98, 0.24], [-0.42, 3.38, 0.2], 0.16, 0.17), 0.08);
  m = smin(m, cone(x, y, z, [-0.42, 3.38, 0.2], [-0.55, 3.2, -0.08], 0.17, 0.15), 0.08);
  m += 0.02 * crease(x * 11 - y * 9);
  d = smin(d, m, 0.06);
  // arms, with short sleeves over the shoulders
  const lsh: V3 = [0.56, 4.78, 0], rsh: V3 = [-0.56, 4.78, 0];
  if (pose === 'raised') {
    d = smin(d, arm(x, y, z, lsh, [0.76, 5.5, 0.02], [0.76, 6.22, 0.05], 1.15), 0.06);
  } else {
    d = smin(d, arm(x, y, z, lsh, [0.64, 3.95, -0.02], [0.62, 3.25, 0.12]), 0.06);
  }
  d = smin(d, arm(x, y, z, rsh, [-0.63, 3.97, -0.02], [-0.48, 3.5, 0.4]), 0.06);
  for (const sh of [lsh, rsh]) d = smin(d, sph(x, y, z, [sh[0] * 1.02, sh[1] - 0.14, sh[2]], 0.18) + 0.012 * crease(y * 18), 0.06);
  return d;
}

/** A man in a belted coat to the knee, trousers and boots, with a fireman's helmet or a peaked cap. */
function uniformed(x: number, y: number, z: number, hat: Hat, pose: Pose) {
  if (Math.abs(x) > 1.6 || Math.abs(z) > 1.2 || y > 7 || y < -0.2) return Math.max(Math.abs(x) - 1.4, Math.abs(z) - 1, y - 6.8, -y);
  let d = head(x, y, z, true);
  d = smin(d, hair(x, y, z, true), 0.02);
  d = smin(d, ell(x, y, z, [0, 4.55, 0], [0.62, 0.48, 0.34]), 0.12); // chest
  for (const s of [-1, 1]) d = smin(d, sph(x, y, z, [s * 0.62, 4.76, -0.01], 0.19), 0.14);
  d = smin(d, ell(x, y, z, [0, 3.75, 0], [0.5, 0.45, 0.31]), 0.15); // waist
  // the coat skirt, flaring a little to the knee, with its front edges
  const t = Math.min(1, Math.max(0, (3.3 - y) / 1.75));
  const rx = 0.52 + 0.1 * t, rz = 0.33 + 0.08 * t;
  let coat = Math.hypot(x / rx, z / rz) * Math.min(rx, rz) - Math.min(rx, rz);
  coat += 0.02 * t * crease(Math.atan2(z, x) * 6);
  coat = smax(coat, Math.max(y - 3.5, 1.5 - y), 0.05);
  d = smin(d, coat, 0.1);
  d = smax(d, -ell(x, y, z, [0, 2.3, 0.4], [0.012, 0.9, 0.06]), 0.01); // the opening
  d = smin(d, ell(x, y, z, [0, 3.3, 0], [0.47, 0.07, 0.31]), 0.02); // belt
  d = smin(d, cone(x, y, z, [-0.2, 4.93, 0.1], [0.2, 4.93, 0.1], 0.09, 0.09), 0.05); // collar
  for (let k = 0; k < 5; k++) d = smin(d, sph(x, y, z, [0, 4.35 - k * 0.3, 0.315 - Math.max(0, 3.7 - (4.35 - k * 0.3)) * 0.05], 0.035), 0.01); // buttons
  // legs and boots below the coat
  for (const s of [-1, 1]) {
    d = smin(d, cone(x, y, z, [s * 0.21, 1.8, 0], [s * 0.2, 0.3, 0], 0.21, 0.15), 0.06);
    d = smin(d, ell(x, y, z, [s * 0.2, 0.13, 0.08], [0.12, 0.13, 0.23]), 0.06);
  }
  // arms
  const lsh: V3 = [0.66, 4.78, 0], rsh: V3 = [-0.66, 4.78, 0];
  if (pose === 'axe') {
    d = smin(d, arm(x, y, z, rsh, [-0.66, 3.8, 0.14], [-0.12, 3.45, 0.6], 1.1), 0.06);
    d = smin(d, arm(x, y, z, lsh, [0.68, 3.85, 0.18], [0.05, 4.05, 0.62], 1.1), 0.06);
    // the axe held up across the body
    d = smin(d, cone(x, y, z, [0.22, 2.2, 0.62], [-0.26, 4.9, 0.66], 0.075, 0.075), 0.02);
    let blade = ell(x, y, z, [-0.5, 4.78, 0.66], [0.3, 0.18, 0.075]);
    blade = smin(blade, cone(x, y, z, [-0.2, 4.82, 0.66], [0.14, 4.92, 0.66], 0.07, 0.04), 0.02);
    d = smin(d, blade, 0.02);
  } else if (pose === 'raised') {
    d = smin(d, arm(x, y, z, lsh, [0.8, 5.5, 0.02], [0.8, 6.22, 0.05], 1.15), 0.06);
    d = smin(d, arm(x, y, z, rsh, [-0.66, 3.8, 0], [-0.62, 3.05, 0.1], 1.1), 0.06);
  } else {
    for (const sh of [lsh, rsh]) d = smin(d, arm(x, y, z, sh, [sh[0] * 1.08, 3.92, 0], [sh[0] * 1.02, 3.15, 0.1], 1.1), 0.06);
  }
  if (hat === 'fireman') {
    // the leather helmet: a dome with a long back brim, a comb, and the shield in front
    let hm = smax(ell(x, y, z, [0, 5.74, -0.05], [0.38, 0.36, 0.42]), 5.66 - y, 0.03);
    hm = smin(hm, ell(x, y, z, [0, 5.66, -0.2], [0.46, 0.06, 0.62]), 0.05);
    hm = smin(hm, ell(x, y, z, [0, 6.07, -0.05], [0.07, 0.1, 0.42]), 0.04);
    hm = smin(hm, ell(x, y, z, [0, 5.92, 0.38], [0.17, 0.19, 0.07]), 0.03);
    d = smin(d, hm, 0.02);
  } else if (hat === 'cap') {
    d = smin(d, ell(x, y, z, [0, 5.88, -0.04], [0.37, 0.15, 0.39]), 0.03);
    d = smin(d, ell(x, y, z, [0, 5.76, 0.32], [0.24, 0.06, 0.16]), 0.02);
  }
  return d;
}

/** A staff lion seated upright on its haunches on a low plinth, as on Bostock's attic and parapets. */
function seatedLionSDF(x: number, y: number, z: number) {
  const ax = Math.abs(x);
  // the plinth
  let d = Math.max(ax - 1.3, Math.abs(y - 0.25) - 0.25, Math.abs(z - 0.2) - 2.1);
  // haunches and folded hind legs
  let b = ell(x, y, z, [0, 1.4, -0.65], [0.95, 0.85, 1.0]);
  b = smin(b, ell(ax, y, z, [0.72, 1.2, -0.35], [0.36, 0.62, 0.78]), 0.25);
  b = smin(b, ell(ax, y, z, [0.62, 0.62, 0.55], [0.22, 0.13, 0.42]), 0.12); // hind paws
  // the body rising to a deep chest
  b = smin(b, cone(x, y, z, [0, 1.6, -0.4], [0, 3.0, 0.3], 0.82, 0.78), 0.35);
  b = smin(b, ell(x, y, z, [0, 2.85, 0.45], [0.72, 1.0, 0.62]), 0.3);
  // straight forelegs and big paws
  b = smin(b, cone(ax, y, z, [0.45, 2.6, 0.75], [0.45, 0.75, 1.15], 0.28, 0.21), 0.2);
  b = smin(b, ell(ax, y, z, [0.45, 0.66, 1.38], [0.25, 0.16, 0.34]), 0.1);
  for (let k = -1; k <= 1; k++) b = smax(b, -ell(ax, y, z, [0.45 + k * 0.11, 0.7, 1.72], [0.012, 0.1, 0.12]), 0.01); // toes
  // the mane: a heavy ruff of curls round the head and down the chest
  const curl = 0.1 * noise3(x * 3.4, y * 3.4, z * 3.4) + 0.04 * crease(Math.atan2(y - 4.1, x) * 9 + 2 * noise3(x * 2, y * 2, z * 2));
  b = smin(b, ell(x, y, z, [0, 4.1, 0.35], [0.95, 1.05, 0.88]) + curl, 0.3);
  b = smin(b, ell(x, y, z, [0, 3.3, 0.72], [0.62, 0.85, 0.4]) + curl, 0.25);
  // the face
  let h = ell(x, y, z, [0, 4.35, 0.98], [0.5, 0.5, 0.48]);
  h = smin(h, ell(x, y, z, [0, 4.05, 1.42], [0.32, 0.27, 0.32]), 0.15); // muzzle
  h = smin(h, ell(x, y, z, [0, 4.18, 1.7], [0.15, 0.08, 0.08]), 0.05); // nose pad
  h = smin(h, ell(x, y, z, [0, 4.6, 1.28], [0.38, 0.1, 0.16]), 0.08); // brow
  for (const s of [-1, 1]) h = smax(h, -sph(x, y, z, [s * 0.2, 4.45, 1.42], 0.07), 0.04); // eyes
  h = smax(h, -ell(x, y, z, [0, 3.93, 1.68], [0.22, 0.02, 0.1]), 0.02); // mouth
  b = smin(b, h, 0.12);
  b = smin(b, sph(ax, y, z, [0.42, 4.92, 0.78], 0.13), 0.08); // ears
  // the tail curled round on the plinth
  b = smin(b, cone(x, y, z, [0.55, 0.75, -1.45], [1.0, 0.62, -0.3], 0.13, 0.11), 0.1);
  b = smin(b, cone(x, y, z, [1.0, 0.62, -0.3], [1.0, 0.62, 0.9], 0.11, 0.08), 0.06);
  b = smin(b, sph(x, y, z, [1.0, 0.64, 0.95], 0.12), 0.05);
  return smin(d, b, 0.08);
}

const cache = new Map<string, THREE.BufferGeometry>();

function sculpt(key: string, f: () => THREE.BufferGeometry) {
  let g = cache.get(key);
  if (!g) {
    // in the same layout as the park's other merged ornament (unindexed,
    // with blank texture coordinates), so it merges with them
    const m = f();
    g = m.toNonIndexed();
    m.dispose();
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    cache.set(key, g);
  }
  return g;
}

/** A staff statue `h` tall: robed when bareheaded, a uniformed man under a fireman's helmet or a cap. */
export function sculptedStatue(h: number, hat: Hat = 'none', pose: Pose = 'rest') {
  const key = `statue:${hat}:${pose}`;
  const g = sculpt(key, () =>
    hat === 'none'
      ? meshSDF((x, y, z) => robed(x, y, z, pose), [0, 3.4, 0], 3.5, 60, (x, _y, z) => Math.abs(x) < 1.6 && Math.abs(z) < 1.3, 2, 0.4)
      : meshSDF((x, y, z) => uniformed(x, y, z, hat, pose), [0, 3.4, 0], 3.5, 60, (x, _y, z) => Math.abs(x) < 1.6 && Math.abs(z) < 1.3, 2, 0.4),
  );
  return g.clone().scale(h / 6, h / 6, h / 6);
}

/** A seated lion about `h` tall to the top of its mane, on its plinth. */
export function sculptedSeatedLion(h: number) {
  const g = sculpt('lion:seated', () => meshSDF(seatedLionSDF, [0, 2.7, 0.15], 2.75, 56, undefined, 2, 0.4));
  const s = h / 5.8; // the old blocked-out lion's proportions: the mane's top at 0.9 h
  return g.clone().scale(s, s, s);
}
