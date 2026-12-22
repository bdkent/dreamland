import * as THREE from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { noise3 } from './carving';
import { meshSDF, relax } from './sdf';

// The colossal winged woman over the Surf Avenue entrance (1905–1911), cast
// from Roltair's St. Louis "Creation" figure of 1904. She stands about 38 ft
// tall on a cloud plinth, bare to the hips, her right arm flung out with a
// mantle thrown over it that falls beside her flank, her left hand raised by
// her shoulder, and a roll of cloth slung round her hips over a skirt that
// falls in long folds to her feet. The wings rise behind her shoulders and
// hang down along the arch: rows of small rounded coverts over long flight
// feathers.
//
// The figure is one smooth surface, built as a signed distance field (soft
// unions of capsules and ellipsoids, with folds cut into the drapery) and
// meshed once at load with marching cubes; the head is meshed again on a
// finer grid. The wings are separate feather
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

/** Ellipsoid (approximate distance), optionally pitched forward about x by `tilt` and rolled about z by `roll`. */
function ell(px: number, py: number, pz: number, c: V3, r: V3, tilt = 0, roll = 0) {
  let x = px - c[0], y = py - c[1], z = pz - c[2];
  if (roll) {
    const cs = Math.cos(roll), sn = Math.sin(roll);
    const x2 = x * cs + y * sn;
    y = -x * sn + y * cs;
    x = x2;
  }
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

/**
 * Fold profile along a phase: about -0.35 on the broad rounded ridges and
 * +1 in the narrow creases between them (positive pushes the surface in).
 */
function crease(ph: number) {
  const u = Math.abs(Math.sin(ph));
  const v = 1 - u;
  return v * v * v * 1.35 - 0.35 * u;
}

const sph = (px: number, py: number, pz: number, c: V3, r: number) =>
  Math.hypot(px - c[0], py - c[1], pz - c[2]) - r;

// Joints of the pose. Dreamland's figure was cast from the molds of Roltair's
// St. Louis "Creation" figure (1904 stereographs LoC 1s47202, 1s47214), and the
// 1908 Surf Avenue photograph agrees: her right arm is flung straight out to
// her side at shoulder height, the hand open and palm down; her left elbow
// drops beside the ribs and that hand comes up by her left shoulder; the head
// tilts toward the raised hand while she looks down and away to her right
// (Missouri History Museum front view). The
// drapery is gathered at the hips and covers both legs. She stands on her left leg with the left hip
// swung out, so the whole figure makes a long S.
const R_SH: V3 = [-3.8, 31.0, -0.1], L_SH: V3 = [2.8, 31.0, -0.1];
const R_EL: V3 = [-9.3, 31.4, 0.7], L_EL: V3 = [5.3, 27.6, 1.7];
const R_HA: V3 = [-14.3, 31.6, 1.2], L_HA: V3 = [3.7, 32.9, 1.3];
/** Head centre, and its frame: tilted toward her raised left hand. */
const HEAD: V3 = [0.45, 34.7, 0.45];
const norm = (v: V3): V3 => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const H_FWD = norm([-0.12, -0.22, 1]); // looking down and a little to her right
const H_RIGHT = norm(cross([0.38, 1, 0], H_FWD)); // toward her left (+x side) when facing forward
const H_UP = cross(H_FWD, H_RIGHT);

/**
 * The head in its own frame (u across toward her left, v up, w forward),
 * about 4.4 ft from chin to crown: a classical oval face with a straight
 * Greek nose running on from the brow, heavy-lidded eyes under a soft brow,
 * a small full mouth with the lips just parted, and a round chin. The hair is
 * parted in the middle and waved back from the face over the ears into a
 * full mass of curls gathered at the back, as the 1904 photographs show it.
 * The head is meshed on its own finer grid (see figureGeometry), so it can
 * carry features a few inches across.
 */
function head(x: number, y: number, z: number) {
  const px = x - HEAD[0], py = y - HEAD[1], pz = z - HEAD[2];
  // H_RIGHT = up x fwd points to the figure's left; u is measured along it
  const u = px * H_RIGHT[0] + py * H_RIGHT[1] + pz * H_RIGHT[2];
  const v = px * H_UP[0] + py * H_UP[1] + pz * H_UP[2];
  const w = px * H_FWD[0] + py * H_FWD[1] + pz * H_FWD[2];
  const k = 2.1;
  // work in head units
  const U = u / k, V = v / k, W = w / k;
  if (U * U / 1.6 + V * V / 2.2 + W * W / 1.9 > 1.6) return (Math.hypot(U, V * 0.8, W) - 1.1) * k; // far from the head
  const au = Math.abs(U);
  let d = ell(U, V, W, [0, 0.18, -0.12], [0.7, 0.84, 0.82]); // cranium
  d = smin(d, ell(U, V, W, [0, 0.3, 0.3], [0.54, 0.42, 0.46]), 0.2); // forehead
  d = smin(d, ell(U, V, W, [0, -0.24, 0.3], [0.42, 0.56, 0.5]), 0.25); // midface
  d = smin(d, ell(U, V, W, [0, -0.5, 0.58], [0.2, 0.17, 0.18]), 0.15); // the fullness round the mouth
  for (const s of [-1, 1]) {
    d = smin(d, cone(U, V, W, [s * 0.42, -0.1, -0.05], [s * 0.16, -0.72, 0.48], 0.14, 0.11), 0.22); // jaw
    d = smin(d, ell(U, V, W, [s * 0.31, -0.14, 0.56], [0.17, 0.13, 0.16]), 0.16); // cheekbones
  }
  d = smin(d, ell(U, V, W, [0, -0.78, 0.56], [0.19, 0.15, 0.17]), 0.14); // chin
  // the soft brow over each eye, then the sockets beneath it
  for (const s of [-1, 1]) d = smin(d, ell(U, V, W, [s * 0.26, 0.17, 0.72], [0.21, 0.07, 0.1], 0, s * 0.15), 0.1);
  for (const s of [-1, 1]) d = smax(d, -ell(U, V, W, [s * 0.25, 0.04, 0.86], [0.15, 0.095, 0.13]), 0.08);
  // eyeballs, blank as in carved stone, under heavy upper lids
  for (const s of [-1, 1]) {
    d = smin(d, sph(U, V, W, [s * 0.25, 0.03, 0.64], 0.125), 0.03);
    d = smin(d, ell(U, V, W, [s * 0.25, 0.085, 0.66], [0.145, 0.05, 0.11], -0.35), 0.03); // upper lid
    d = smin(d, ell(U, V, W, [s * 0.25, -0.045, 0.65], [0.12, 0.03, 0.1], 0.3), 0.04); // lower lid
  }
  // the straight nose, its bridge running on from the brow
  d = smin(d, cone(U, V, W, [0, 0.13, 0.78], [0, -0.26, 0.9], 0.06, 0.08), 0.09);
  d = smin(d, sph(U, V, W, [0, -0.28, 0.9], 0.08), 0.05);
  for (const s of [-1, 1]) {
    d = smin(d, sph(U, V, W, [s * 0.08, -0.315, 0.83], 0.065), 0.05); // wings of the nose
    d = smax(d, -sph(U, V, W, [s * 0.048, -0.36, 0.86], 0.03), 0.02); // nostrils
  }
  // the mouth: a full upper lip with a bow, a fuller lower lip, the line
  // between them, and the hollow under the lower lip
  d = smax(d, -ell(U, V, W, [0, -0.41, 0.86], [0.03, 0.045, 0.04]), 0.03); // philtrum
  d = smin(d, ell(U, V, W, [0, -0.47, 0.76], [0.17, 0.05, 0.075]), 0.05);
  d = smin(d, ell(U, V, W, [0, -0.55, 0.74], [0.14, 0.055, 0.075]), 0.05);
  d = smax(d, -ell(U, V, W, [0, -0.505, 0.83], [0.16, 0.016, 0.09]), 0.02);
  for (const s of [-1, 1]) d = smax(d, -sph(U, V, W, [s * 0.17, -0.51, 0.74], 0.03), 0.03);
  d = smax(d, -ell(U, V, W, [0, -0.64, 0.79], [0.12, 0.028, 0.05]), 0.05);
  // Hair: a shell over the cranium, full over the ears, with the face and
  // forehead left clear below a hairline that dips at the temples
  let hair = ell(U, V, W, [0, 0.28, -0.16], [0.84, 0.97, 0.97]);
  for (const s of [-1, 1]) hair = smin(hair, ell(U, V, W, [s * 0.62, 0.02, -0.14], [0.28, 0.42, 0.52]), 0.25);
  // the gathered mass of curls behind
  hair = smin(hair, ell(U, V, W, [0, 0.12, -0.95], [0.5, 0.42, 0.36]), 0.2);
  // Waves: locks combed back from a centre parting, rising and falling as
  // they go, each lock a rounded ridge between narrow grooves
  const along = Math.atan2(au, V + 0.25); // across the locks
  const wave = along * 11 + 0.9 * Math.sin(W * 6 + V * 2) + 0.7 * noise3(U * 2.5, V * 2.5, W * 2.5);
  hair += 0.022 * crease(wave) - 0.045 * Math.sin(W * 6 + V * 2 + 1.5 * noise3(U * 2, V * 2, W * 2)) * Math.min(1, au * 3);
  // curls in the knot behind: turned coils
  if (W < -0.6) {
    const cu = noise3(U * 6, V * 6, W * 6);
    hair += 0.05 * crease(Math.atan2(V - 0.12, U) * 3 + Math.hypot(U, V - 0.12) * 14 + cu);
  }
  hair -= 0.004 * Math.max(0, 1 - Math.abs(U) * 30); // the parting
  const hl = 0.5 - 0.85 * U * U; // the hairline: high on the forehead, dipping at the temples
  const clear = Math.max(V - hl, -0.05 - W + 0.3 * Math.max(0, -V)); // the face region
  hair = smax(hair, -clear, 0.12);
  // the soft roll of waved hair framing the face along the hairline
  let roll = 1e9;
  const HL: V3[] = [[-0.66, -0.2, 0.02], [-0.6, 0.12, 0.3], [-0.42, 0.38, 0.55], [-0.2, 0.52, 0.66], [0, 0.56, 0.68]];
  for (let i = 0; i < HL.length - 1; i++) {
    const a = HL[i], b = HL[i + 1];
    roll = Math.min(roll, cone(au, V, W, [-a[0], a[1], a[2]], [-b[0], b[1], b[2]], 0.13, 0.12));
  }
  roll += 0.025 * crease(Math.atan2(V + 0.2, au) * 16 + 0.5 * noise3(U * 4, V * 4, W * 4));
  hair = smin(hair, roll, 0.1);
  d = smin(d, hair, 0.05);
  return d * k;
}

/** An open hand at `ha`, the fingers running on along `dir`, the palm facing `palm`. */
function hand(x: number, y: number, z: number, ha: V3, dir: V3, side: V3) {
  const pc: V3 = [ha[0] + dir[0] * 0.75, ha[1] + dir[1] * 0.75, ha[2] + dir[2] * 0.75];
  let d = sph(x, y, z, pc, 0.62);
  for (let f = -1.5; f <= 1.5; f += 1) {
    const b: V3 = [pc[0] + side[0] * f * 0.3 + dir[0] * 0.4, pc[1] + side[1] * f * 0.3 + dir[1] * 0.4, pc[2] + side[2] * f * 0.3 + dir[2] * 0.4];
    const len = 1.5 - Math.abs(f) * 0.18;
    const t: V3 = [b[0] + dir[0] * len, b[1] + dir[1] * len + 0.12, b[2] + dir[2] * len];
    d = smin(d, cone(x, y, z, b, t, 0.21, 0.15), 0.25);
  }
  // thumb
  const tb: V3 = [pc[0] + side[0] * 0.55, pc[1] + side[1] * 0.55, pc[2] + side[2] * 0.55];
  d = smin(d, cone(x, y, z, tb, [tb[0] + side[0] * 0.6 + dir[0] * 0.6, tb[1] + side[1] * 0.6 + dir[1] * 0.6 + 0.2, tb[2] + side[2] * 0.6 + dir[2] * 0.6], 0.22, 0.16), 0.25);
  return d;
}
const R_HIP: V3 = [-2.0, 18.7, 0.2], L_HIP: V3 = [2.7, 18.5, 0];
const R_KN: V3 = [-3.7, 9.9, 2.6], L_KN: V3 = [3.3, 9.1, 0.4];
const R_AN: V3 = [-3.2, 1.5, -0.4], L_AN: V3 = [2.5, 1.5, -0.2];

/**
 * A limb segment from a to b whose radius runs from r0 to r1 with a swelling
 * of `bulge` peaking at `peak` along it: the long, soft muscle forms of a
 * classical figure rather than straight tubes.
 */
function limb(px: number, py: number, pz: number, a: V3, b: V3, r0: number, r1: number, bulge = 0, peak = 0.4) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const qx = px - a[0], qy = py - a[1], qz = pz - a[2];
  const t = Math.min(1, Math.max(0, (qx * bx + qy * by + qz * bz) / (bx * bx + by * by + bz * bz)));
  const dx = qx - bx * t, dy = qy - by * t, dz = qz - bz * t;
  const sw = t < peak ? Math.sin((t / peak) * Math.PI * 0.5) : Math.cos(((t - peak) / (1 - peak)) * Math.PI * 0.5);
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - (r0 + (r1 - r0) * t + bulge * sw * sw);
}

const lerp3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** The trunk below the shoulders: ribcage, waist, pelvis, belly and breasts. */
function trunk(x: number, y: number, z: number) {
  // ribcage: an egg, broadest under the arms, its front a little flattened
  let d = ell(x, y, z, [-0.35, 27.7, -0.25], [2.95, 3.55, 2.05]);
  // the chest wall above the breasts, broad and shallow, and the back over
  // the shoulder blades
  d = smin(d, ell(x, y, z, [-0.35, 29.3, 0.2], [3.2, 1.65, 1.75]), 0.9);
  d = smin(d, ell(x, y, z, [-0.35, 28.8, -1.3], [3.05, 2.3, 1.15]), 0.9);
  // the high, slender waist, swung a little toward her left
  d = smin(d, ell(x, y, z, [0.2, 23.6, -0.1], [2.2, 2.6, 1.6]), 1.6);
  // pelvis: wide and deep, the hip thrown out over the standing left leg
  d = smin(d, ell(x, y, z, [0.95, 19.6, -0.1], [3.5, 2.5, 2.3], 0, -0.14), 1.8);
  // the soft rounded belly below the navel, and the flanks over the hip bones
  d = smin(d, ell(x, y, z, [0.55, 21.3, 0.55], [2.0, 1.75, 1.35]), 1.1);
  for (const s of [-1, 1]) d = smin(d, ell(x, y, z, [0.45 + s * 2.3, 21.4, 0.0], [0.9, 1.5, 1.2]), 0.9);
  // the groove down the middle of the belly, faint, and the navel
  const mid = x - (0.1 + (y - 22) * 0.05);
  if (y > 21.6 && y < 26.4 && z > 0) d += 0.07 * Math.exp(-(mid * mid) / 0.12) * Math.sin(((y - 21.6) / 4.8) * Math.PI);
  d = smax(d, -sph(x, y, z, [0.35, 22.7, 1.95], 0.17), 0.12);
  // breasts: full and round, as the 1904 photographs show them, set wide and
  // fairly low on the chest and turned a little outward, with a full lower
  // curve that meets the ribs in a soft crease
  for (const [bx, s] of [[-2.25, -1], [1.45, 1]] as const) {
    // one soft, heavy form, fuller below than above, that the chest flows
    // down into, with a small nipple and no hard crease where it meets the ribs
    let br = ell(x, y, z, [bx + s * 0.05, 26.95, 1.2], [1.38, 1.3, 1.3], 0.18, s * 0.1);
    br = smin(br, sph(x, y, z, [bx + s * 0.22, 26.85, 2.47], 0.11), 0.1); // nipple
    d = smin(d, br, 0.95);
  }
  return d;
}

/**
 * The bare upper body, modelled on the classical type the St. Louis figure
 * follows (a Venus de Milo build): a long torso eight heads to the figure, a
 * deep ribcage narrowing to a high, slender waist, a soft belly over a broad
 * pelvis swung out to her left, small high breasts set wide apart, round
 * shoulders over a long neck, and arms that taper smoothly from a rounded
 * deltoid to slim wrists.
 */
function body(x: number, y: number, z: number) {
  // (above the shoulders, the trunk's forms are too far off to matter)
  let d = y > 32.4 ? 1e9 : trunk(x, y, z);
  // shoulders: the round deltoid caps, and the trapezius sloping up to the neck
  for (const sh of [R_SH, L_SH]) {
    const s = Math.sign(sh[0]);
    d = smin(d, ell(x, y, z, [sh[0] - s * 0.1, sh[1] - 0.15, sh[2] + 0.05], [1.22, 1.15, 1.15]), 0.7);
    d = smin(d, limb(x, y, z, [s * 0.9, 32.2, -0.6], [sh[0] * 0.85, sh[1] + 0.2, -0.35], 0.75, 0.55), 0.8);
  }
  // collarbones from the pit of the throat out to the shoulders
  for (const sh of [R_SH, L_SH]) d = smin(d, limb(x, y, z, [-0.2, 30.55, 1.05], [sh[0] * 0.92, sh[1] + 0.1, 0.45], 0.24, 0.2, 0.05, 0.3), 0.4);
  d = smax(d, -sph(x, y, z, [-0.2, 30.75, 1.35], 0.32), 0.3); // the pit of the throat
  // a long neck, with the two cords running down from behind the ears
  d = smin(d, limb(x, y, z, [-0.3, 30.4, -0.3], [0.3, 33.4, 0.2], 1.0, 0.85), 1.0);
  for (const s of [-1, 1]) d = smin(d, limb(x, y, z, [0.3 + s * 0.85, 33.5, 0.0], [-0.2 + s * 0.25, 30.6, 0.95], 0.26, 0.22), 0.45);
  d = smin(d, head(x, y, z), 0.6);
  // Arms: rounded upper arms with a long soft biceps, a narrow elbow, and
  // forearms full just below it, tapering to slim wrists
  for (const [sh, el, ha] of [[R_SH, R_EL, R_HA], [L_SH, L_EL, L_HA]] as const) {
    const a0 = lerp3(sh, el, 0.08);
    d = smin(d, limb(x, y, z, a0, el, 0.98, 0.58, 0.16, 0.38), 0.6);
    d = smin(d, sph(x, y, z, el, 0.6), 0.35);
    d = smin(d, limb(x, y, z, el, ha, 0.6, 0.38, 0.13, 0.25), 0.4);
  }
  // the right hand open and palm down at the end of the outflung arm
  {
    const dir = norm([R_HA[0] - R_EL[0], R_HA[1] - R_EL[1], R_HA[2] - R_EL[2]]);
    d = smin(d, hand(x, y, z, R_HA, dir, [0, 0, 1]), 0.3);
  }
  // the left hand raised by her shoulder, fingers curled back toward it
  d = smin(d, hand(x, y, z, L_HA, norm([-0.45, 0.35, -0.5]), [0, 0, 1]), 0.3);
  return d;
}

function legs(x: number, y: number, z: number, fat: number) {
  // full tapering thighs, slim knees, calves swelling high below them
  let d = limb(x, y, z, R_HIP, R_KN, 1.75 + fat, 0.95 + fat, 0.2, 0.3);
  d = smin(d, limb(x, y, z, R_KN, R_AN, 0.95 + fat, 0.6 + fat, 0.22, 0.3), 0.5);
  d = smin(d, limb(x, y, z, L_HIP, L_KN, 1.85 + fat, 1.0 + fat, 0.2, 0.3), 0.7);
  d = smin(d, limb(x, y, z, L_KN, L_AN, 1.0 + fat, 0.6 + fat, 0.22, 0.3), 0.5);
  return d;
}

// The drapery's upper edge, just below the roll of cloth round her hips.
const edgeY = (x: number, z: number) => 18.3 - 0.12 * x + 0.25 * z;

/**
 * The cloth round her hips and legs, as the 1904 front view shows it: a
 * thick roll of gathered cloth slung round the hips, and below it the skirt
 * clinging to the legs and falling in long folds to break over her feet.
 * The folds are broad rounded ridges between narrow creases, hanging nearly
 * straight down round the sides and back and drawn into a few long curves
 * across the front by the forward knee.
 */
function drapery(x: number, y: number, z: number) {
  // cloth over both legs...
  // (below the knees the shins sink into the falling cloth, so the skirt
  // reads as one fall of drapery rather than two trouser legs)
  let d = legs(x, y, z, 0.45) + 0.9 * Math.min(1, Math.max(0, (8.5 - y) / 5));
  // ...within one column of cloth that holds both legs, widening toward the
  // feet, so the legs read through it as forms rather than as two tubes
  const t = Math.min(1, Math.max(0, (17 - y) / 17));
  const flare = Math.max(0, (3.5 - y) / 3.5) ** 2;
  const cx = 0.3 - 0.9 * t, cz = 0.35 + 0.5 * t, rx = 3.4 + 1.3 * t + 0.9 * flare, rz = 2.55 + 1.0 * t + 0.7 * flare;
  const skirt = Math.hypot((x - cx) / rx, (z - cz) / rz) * Math.min(rx, rz) - Math.min(rx, rz);
  d = smin(d, skirt, 1.6);
  d = smin(d, ell(x, y, z, [-0.8, 0.7, 0.2], [4.9, 1.2, 3.3]), 1.4); // where it breaks over the feet
  // Long folds. Round the sides and back they hang straight; across the
  // front they swing toward the forward right knee.
  const th = Math.atan2(z, x + 0.6);
  const front = Math.min(1, Math.max(0, z / 2.2));
  // across the front the folds fan out from the forward knee and wander,
  // fading in and out along their length the way real folds do
  // Across the front the folds spread downward from the gathered roll like
  // the ribs of a fan, so no fold runs the whole height as a column; they
  // wander and fade in and out along their length
  const fanA = Math.atan2(x + 0.8, 24 - y); // angle seen from a point above the roll
  const ph = (1 - front) * 5 * th + front * 19 * fanA + 1.2 * noise3(th * 1.2, y * 0.09, 1.7);
  const fade = 0.35 + 0.65 * Math.min(1, Math.max(0, 0.5 + 1.6 * noise3(th * 2.5, y * 0.2, 9.3)));
  const amp = (0.14 + 0.3 * t) * fade;
  d += amp * (0.6 * crease(ph) + 0.4 * Math.cos(2 * ph));
  // and between the knees the cloth sags in a few soft loops
  if (z > 0.5 && y > 6 && y < 16) {
    const sag = y - (8.5 + 0.18 * (x + 0.3) ** 2);
    d += 0.16 * front * crease(sag * 0.9) * Math.exp(-(sag * sag) / 14) * Math.exp(-((x + 0.3) ** 2) / 9);
  }
  // where the cloth goes slack over the instep, shallow cross ripples
  if (y < 3.5) d += 0.08 * crease(1.4 * x + 0.8 * z) * (1 - y / 3.5);
  // upper edge, tucked under the roll
  d = smax(d, y - edgeY(x, z) - 0.6, 0.6);
  // The roll slung round the hips, lower and fuller on her right, its cloth
  // twisted into soft diagonal ridges
  const rollPath: V3[] = [[-4.0, 18.6, -0.6], [-3.4, 18.2, 1.3], [-1.4, 17.8, 2.4], [0.8, 17.9, 2.3], [2.8, 18.4, 1.4], [3.8, 18.9, -0.3]];
  let roll = 1e9;
  for (let i = 0; i < rollPath.length - 1; i++) {
    const r0 = i === 0 ? 1.15 : 1.0, r1 = i === rollPath.length - 2 ? 0.8 : 1.0;
    roll = smin(roll, cone(x, y, z, rollPath[i], rollPath[i + 1], r0, r1), 0.5);
  }
  roll += 0.14 * crease(1.1 * x - 2.4 * y + 0.9 * z + 0.8 * noise3(x * 0.6, y, z * 0.6));
  d = smin(d, roll, 0.6);
  return d;
}

/**
 * The mantle: a length of cloth thrown over her outflung right arm near the
 * shoulder, falling in a narrow fluted cascade beside her right flank to the
 * roll at her hip.
 */
function mantle(x: number, y: number, z: number) {
  if (y < 16.5 || y > 33.5) return 1e9;
  // over the upper arm: a fold wrapped over its top, open below
  const m: V3 = lerp3(R_SH, R_EL, 0.55);
  let d = limb(x, y, z, lerp3(R_SH, R_EL, 0.12), m, 1.25, 1.12);
  d = smax(d, -(y - 30.4), 0.4);
  // the cascade below it, deep zigzag flutes widening as they fall and
  // swinging in to meet the hip
  const u = Math.min(1, Math.max(0, (31 - y) / 12.5));
  const cx = -5.0 + 1.0 * u, cz = -0.3 + 0.4 * u;
  const rx = 0.75 + 0.75 * u * u, rz = 1.0 + 0.9 * u;
  let c = Math.hypot((x - cx) / rx, (z - cz) / rz) * Math.min(rx, rz) - Math.min(rx, rz);
  const ang = Math.atan2(z - cz, x - cx);
  c += (0.16 + 0.1 * u) * crease(ang * 3 + 0.25 * y + 0.5 * noise3(x * 0.5, y * 0.15, z * 0.5)) + 0.05 * Math.sin(ang * 7 + y * 0.4);
  c = smax(c, y - 30.9, 0.5);
  c = smax(c, 18.2 - y + 0.35 * Math.sin(ang * 3 + 1), 0.3); // hem, zigzagging into the roll
  d = smin(d, c, 0.6);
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

// The box round the head, the raised left hand and the top of the neck, which
// is meshed again on a grid four times finer than the rest of the figure.
const FINE = { x0: -2.4, x1: 5.4, y0: 32.0, y1: 38.6, z0: -3.4, z1: 3.5 };
const inFine = (x: number, y: number, z: number) =>
  x > FINE.x0 && x < FINE.x1 && y > FINE.y0 && y < FINE.y1 && z > FINE.z0 && z < FINE.z1;
/** 0 at the fine box's walls, rising to 1 a little way inside. */
function fineRamp(x: number, y: number, z: number) {
  const m = Math.min(x - FINE.x0, FINE.x1 - x, y - FINE.y0, FINE.y1 - y, z - FINE.z0, FINE.z1 - z);
  return Math.min(1, Math.max(0, (m - 0.2) / 0.45));
}

/**
 * Drops the fine mesh's outer rim, where the grid cut it off with flat caps,
 * leaving an open edge lying just proud of the coarse surface.
 */
function trimToFine(g: THREE.BufferGeometry) {
  const p = g.attributes.position, idx = g.index!;
  const keep: number[] = [];
  const e = 0.06;
  const ok = (i: number) => {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    return x > FINE.x0 + e && x < FINE.x1 - e && y > FINE.y0 + e && y < FINE.y1 - e && z > FINE.z0 + e && z < FINE.z1 - e;
  };
  for (let t = 0; t < idx.count; t += 3) {
    const a = idx.getX(t), b = idx.getX(t + 1), c = idx.getX(t + 2);
    if (ok(a) && ok(b) && ok(c)) keep.push(a, b, c);
  }
  g.setIndex(keep);
  return g;
}

/** The figure for the coarse grid: sunk a little inside the fine box, where the fine mesh shows instead. */
function coarseSDF(x: number, y: number, z: number) {
  const d = figureSDF(x, y, z);
  return inFine(x, y, z) ? d + 0.3 * fineRamp(x, y, z) : d;
}

function figureSDF(x: number, y: number, z: number) {
  let d = y > 16 ? body(x, y, z) : 1e9;
  if (y < 21) d = smin(d, drapery(x, y, z), 0.9);
  if (x > -8.5 && (x < -2.6 || y < 31.5)) d = smin(d, mantle(x, y, z), 0.25);
  if (y < 3) d = smin(d, plinth(x, y, z), 0.8);
  return Math.max(d, -y - 0.01 + 0.0); // flat underside at y = 0
}

/**
 * Meshes the figure: fills a marching-cubes field with -SDF and copies the
 * surface out. To keep the load fast at a fine voxel size, the field is filled
 * in 4-voxel blocks: one sample at a block's centre, and only blocks that the
 * surface could pass through are sampled voxel by voxel.
 */
function figureGeometry(res: number) {
  const H = 41, cy = 19.5, half = H / 2; // the cube spans y -1 .. 40, x and z ±20.5
  const mc = new MarchingCubes(res, new THREE.MeshBasicMaterial(), false, false, 600000);
  mc.isolation = 0;
  const f = mc.field as Float32Array;
  f.fill(-1);
  const n = res, hs = n / 2;
  const h = half / hs; // voxel size in feet
  const co = (i: number) => ((i - hs) / hs) * half;
  const B = 4;
  // Folds and the inexact ellipsoid distance make the field only roughly
  // Lipschitz, so skip a block only when it is clearly clear of the surface.
  const skip = Math.sqrt(3) * (B / 2) * h + 0.7;
  for (let k0 = 1; k0 < n - 1; k0 += B) {
    for (let j0 = 1; j0 < n - 1; j0 += B) {
      for (let i0 = 1; i0 < n - 1; i0 += B) {
        const i1 = Math.min(i0 + B, n - 1), j1 = Math.min(j0 + B, n - 1), k1 = Math.min(k0 + B, n - 1);
        const xc = co((i0 + i1 - 1) / 2), yc = co((j0 + j1 - 1) / 2) + cy, zc = co((k0 + k1 - 1) / 2);
        if (xc < -18 || xc > 10.5 || yc < -1.5 || yc > 40.5 || zc < -8 || zc > 8.5) continue;
        const dc = coarseSDF(xc, yc, zc);
        if (dc > skip) continue; // outside: the field already holds -1
        for (let k = k0; k < k1; k++) {
          const z = co(k);
          for (let j = j0; j < j1; j++) {
            const y = co(j) + cy;
            for (let i = i0; i < i1; i++) {
              const idx = i + j * n + k * n * n;
              if (dc < -skip) { f[idx] = 1; continue; }
              if (y < -0.6 || y > 39.5) continue;
              f[idx] = -coarseSDF(co(i), y, z);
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
    pos[v * 3] = sp[v * 3] * half;
    pos[v * 3 + 1] = sp[v * 3 + 1] * half + cy;
    pos[v * 3 + 2] = sp[v * 3 + 2] * half;
  }
  mc.geometry.dispose();
  const soup = new THREE.BufferGeometry();
  soup.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const g = mergeVertices(soup, 1e-4);
  soup.dispose();
  relax(g, 5);
  g.computeVertexNormals();
  // the head, the left hand and the top of the neck on the fine grid
  const fine = trimToFine(meshSDF((x, y, z) => figureSDF(x, y, z) - 0.012, [1.5, 35.3, 0.05], 4.0, 104, inFine, 3, 0.3));
  const all = mergeGeometries([g, fine], false)!;
  g.dispose();
  fine.dispose();
  return all;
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

type Put = (geo: THREE.BufferGeometry, at: THREE.Vector3, ang: number, len: number, wid: number, dz: number) => void;

/** Collects transformed feather copies. `ang` is the feather's direction, in radians clockwise from straight up. */
function featherSet(): { put: Put; geometry: () => THREE.BufferGeometry } {
  const parts: THREE.BufferGeometry[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3();
  const put: Put = (geo, at, ang, len, wid, dz) => {
    // Feathers lie nearly flat to the wall, tips curling a touch toward the street
    e.set(0.05, 0, -ang, 'ZXY');
    q.setFromEuler(e);
    sc.set(wid, len, 1.5);
    m.compose(new THREE.Vector3(at.x, at.y, at.z + dz), q, sc);
    parts.push(geo.clone().applyMatrix4(m));
  };
  const geometry = () => {
    const g = mergeGeometries(parts, false)!;
    parts.forEach((p) => p.dispose());
    return g;
  };
  return { put, geometry };
}

/**
 * One wing. `s` is -1 for her right wing (on the left as you face her), +1 for
 * her left. As in the photograph the wings are raised: from the shoulder blade
 * the bone climbs straight up behind her head, so the inner flight feathers
 * stand upright, then turns out over the top. Her right wing then drops its
 * long feathers almost straight down the arch to knee height; her left wing,
 * which meets the arch opening sooner, spreads wider in a broad shield of
 * rounded, scale-like coverts over shorter feathers.
 */
function wingGeometry(s: number) {
  const { put, geometry } = featherSet();
  const long = s < 0;
  const root: V3 = [s * 1.6, 31.5, -2.8];
  const apex: V3 = [s * 3.2, long ? 46 : 47, -3.0];
  const wrist: V3 = long ? [s * 10.5, 40.5, -2.6] : [s * 13.5, 39, -2.6];
  const at = (t: number) => bezier(root, apex, wrist, t);
  const dirAt = (t: number) => {
    // tangent of the bone, rotated to point outward-down from it
    const a = at(Math.max(0, t - 0.01)), b = at(Math.min(1, t + 0.01));
    return Math.atan2(b.x - a.x, b.y - a.y);
  };
  // Upright inner feathers behind the head, fanning out from the shoulder blade
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    const p = new THREE.Vector3(s * (0.6 + t * 1.6), 30 + t, -3.6 - 0.15 * i);
    put(FLIGHT, p, s * (0.04 + t * 0.32), 15.5 - t * 1.5, 10, 0);
  }
  // Flight feathers hanging from the bone beyond the top of the curve
  const n = long ? 18 : 15;
  for (let i = 0; i < n; i++) {
    const t = 0.42 + (i / (n - 1)) * 0.58;
    const p = at(t);
    const u = i / (n - 1);
    const ang = long ? s * (Math.PI - 0.1 - 0.18 * u) : s * (Math.PI - 0.25 - 0.45 * u);
    const len = long ? 12 + 20 * u : 9 + 5 * u;
    put(FLIGHT, p, ang, len, long ? 11 : 10, -0.4 - 0.25 * (i % 2));
  }
  // Primaries from the wrist
  const w = new THREE.Vector3(...wrist);
  for (let i = 0; i < 6; i++) {
    const u = i / 5;
    const ang = long ? s * (Math.PI - 0.22 - 0.2 * u) : s * (Math.PI - 0.6 - 0.25 * u);
    const len = long ? 30 - 6 * u : 10.5 - 2.5 * u;
    put(FLIGHT, w.clone().add(new THREE.Vector3(s * u * 1.4, u * 0.8, 0)), ang, len, 10, -0.7);
  }
  // Greater coverts over the bases of the flight feathers
  for (let i = 0; i < 16; i++) {
    const t = 0.15 + (i / 15) * 0.85;
    const p = at(t);
    const ang = t < 0.4 ? dirAt(t) + s * Math.PI * 0.5 : s * (Math.PI - (long ? 0.15 : 0.5));
    put(COVERT, p, ang, long ? 9 : 7.5, 6.5, 0.3);
  }
  // Rows of rounded lesser coverts, like scales, filling the shoulder of the
  // wing; many more rows on her left wing, whose scaled shield is so marked
  const rows = long ? 6 : 10;
  for (let row = 0; row < rows; row++) {
    const cnt = 22 - row;
    for (let i = 0; i < cnt; i++) {
      const t = 0.1 + ((i + (row % 2) * 0.5) / cnt) * 0.88;
      const p = at(t);
      const down = s * (Math.PI - (long ? 0.12 : 0.45));
      const j = Math.sin(i * 12.9898 + row * 78.233) * 0.5; // a little irregularity
      p.x += Math.sin(down) * row * 1.05 + j * 0.25;
      p.y += Math.cos(down) * row * 1.05 + 1.0;
      put(SCALE, p, down + j * 0.12, 2.3 + row * 0.16, 2.7, 0.9 + (rows - row) * 0.12);
    }
  }
  // Marginal coverts rolling over the leading edge
  for (let i = 0; i < 22; i++) {
    const t = 0.1 + (i / 21) * 0.9;
    const p = at(t);
    p.y += 1.6;
    put(SCALE, p, dirAt(t) + s * Math.PI * 0.62, 2.0, 2.4, 2.1);
  }
  return geometry();
}

const cache = new Map<number, { fig: THREE.BufferGeometry; wings: THREE.BufferGeometry[] }>();

/** The figure and her wings. Geometry is sculpted once and shared by every copy (the Creation front has a second cast). */
export function buildAngel(m: THREE.Material, res = 192) {
  const g = new THREE.Group();
  let c = cache.get(res);
  if (!c) {
    const t0 = performance.now();
    c = { fig: figureGeometry(res), wings: [wingGeometry(-1), wingGeometry(1)] };
    cache.set(res, c);
    console.info(`[dreamland] angel sculpted in ${Math.round(performance.now() - t0)} ms`);
  }
  const fig = new THREE.Mesh(c.fig, m);
  fig.castShadow = fig.receiveShadow = true;
  g.add(fig);
  // The photograph shows wings about as wide as she is tall: scale the
  // feathered wings out from the shoulder blades.
  for (const s of [-1, 1]) {
    const w = new THREE.Mesh(c.wings[s < 0 ? 0 : 1], m);
    w.castShadow = w.receiveShadow = true;
    const pivot = new THREE.Group();
    pivot.position.set(s * 1.6, 31.5, -2.8);
    w.position.set(-s * 1.6, -31.5, 2.8);
    pivot.scale.set(1.3, 1.3, 1.2);
    pivot.add(w);
    g.add(pivot);
  }
  return g;
}
