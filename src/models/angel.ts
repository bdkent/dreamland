import * as THREE from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { noise3 } from './carving';
import { relax } from './sdf';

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

/** The head in its own frame (u across, v up, w forward), about 4.4 ft tall. */
function head(x: number, y: number, z: number) {
  const px = x - HEAD[0], py = y - HEAD[1], pz = z - HEAD[2];
  // H_RIGHT = up x fwd points to the figure's left; u is measured along it
  const u = px * H_RIGHT[0] + py * H_RIGHT[1] + pz * H_RIGHT[2];
  const v = px * H_UP[0] + py * H_UP[1] + pz * H_UP[2];
  const w = px * H_FWD[0] + py * H_FWD[1] + pz * H_FWD[2];
  const k = 2.0;
  let d = ell(u, v, w, [0, 0.15 * k, -0.1 * k], [0.74 * k, 0.92 * k, 0.86 * k]); // cranium
  d = smin(d, ell(u, v, w, [0, -0.35 * k, 0.3 * k], [0.52 * k, 0.6 * k, 0.55 * k]), 0.35 * k); // face and jaw
  d = smin(d, ell(u, v, w, [0, -0.78 * k, 0.5 * k], [0.24 * k, 0.2 * k, 0.22 * k]), 0.15 * k); // chin
  for (const s of [-1, 1]) d = smin(d, ell(u, v, w, [s * 0.36 * k, -0.25 * k, 0.55 * k], [0.2 * k, 0.18 * k, 0.16 * k]), 0.12 * k); // cheeks
  d = smin(d, cone(u, v, w, [0, 0.12 * k, 0.78 * k], [0, -0.2 * k, 0.95 * k], 0.07 * k, 0.12 * k), 0.08 * k); // nose
  d = smin(d, ell(u, v, w, [0, 0.2 * k, 0.72 * k], [0.45 * k, 0.1 * k, 0.12 * k]), 0.1 * k); // brow
  for (const s of [-1, 1]) d = smax(d, -sph(u, v, w, [s * 0.3 * k, 0.05 * k, 0.86 * k], 0.12 * k), 0.08 * k); // eyes
  d = smax(d, -ell(u, v, w, [0, -0.5 * k, 0.86 * k], [0.18 * k, 0.03 * k, 0.1 * k]), 0.04 * k); // lips parted
  // curly hair dressed up off the neck, a knot of curls at the back
  const curls = 0.11 * k * noise3(u * 2.2, v * 2.2, w * 2.2) + 0.06 * k * crease(4.4 * u + 2.6 * v + 1.5 * noise3(u, v, w));
  let hair = ell(u, v, w, [0, 0.4 * k, -0.2 * k], [0.94 * k, 0.9 * k, 0.95 * k]) + curls;
  hair = smin(hair, sph(u, v, w, [0, 0.42 * k, -0.95 * k], 0.42 * k) + curls, 0.2 * k);
  hair = smax(hair, w - (0.42 + 0.3 * v / k) * k, 0.12 * k); // keep the face clear
  return smin(d, hair, 0.12 * k);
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

/**
 * The bare upper body, modelled on the classical type the St. Louis figure
 * follows (a Venus de Milo build): a long torso eight heads to the figure, a
 * deep ribcage narrowing to a high, slender waist, a soft belly over a broad
 * pelvis swung out to her left, small high breasts set wide apart, round
 * shoulders over a long neck, and arms that taper smoothly from a rounded
 * deltoid to slim wrists.
 */
function body(x: number, y: number, z: number) {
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
  for (const [bx, s] of [[-2.3, -1], [1.5, 1]] as const) {
    const c: V3 = [bx, 27.2, 1.45];
    let br = ell(x, y, z, c, [1.4, 1.38, 1.3]);
    br = smin(br, ell(x, y, z, [bx + s * 0.1, 26.8, 1.85], [1.2, 1.05, 1.1]), 0.4);
    br = smin(br, sph(x, y, z, [bx + s * 0.18, 26.95, 2.95], 0.14), 0.12); // nipple
    d = smin(d, br, 0.6);
  }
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

// The drapery's upper edge: knotted high at her right hip, it falls across
// the front so that her left thigh is bare down to the knee.
const edgeY = (x: number, z: number) => Math.max(16.2, 19.2 - Math.max(0, x + 0.6) * 0.9) + 0.4 * z;

function drapery(x: number, y: number, z: number) {
  // Cloth over both legs, clinging to the bent right knee...
  let d = legs(x, y, z, 0.4);
  // ...hanging in a heavy sheet between the knees and spreading to her right
  const t = Math.min(1, Math.max(0, (16 - y) / 16));
  const cx = -0.8 - 0.8 * t * t, rx = 2.3 + 1.5 * t * t, rz = 1.8 + 0.9 * t * t;
  const skirt = Math.hypot((x - cx) / rx, (z + 0.2 * t) / rz) * Math.min(rx, rz) - Math.min(rx, rz);
  d = smin(d, skirt, 1.3);
  d = smin(d, ell(x, y, z, [-1.2, 0.6, 0.1], [5.0, 1.1, 3.4]), 1.2); // pooled hem
  // The knot at her right hip and the fall of cloth below it
  d = smin(d, ell(x, y, z, [-1.6, 18.6, 1.9], [1.8, 1.1, 1.1]), 0.6);
  d = smin(d, cone(x, y, z, [-1.6, 18.0, 2.2], [-2.6, 6.0, 3.2], 0.9, 1.6), 1.2);
  // The bunched roll of cloth gathered across the front from that knot,
  // crumpled into short, sharp pleats
  let roll = smin(cone(x, y, z, [-3.6, 18.4, 0.9], [-0.6, 17.8, 2.1], 1.2, 1.05), cone(x, y, z, [-0.6, 17.8, 2.1], [3.6, 18.5, 0.9], 1.05, 0.95), 0.5);
  roll += 0.18 * crease(2.6 * x - 1.9 * y + 0.8 * z) + 0.06 * crease(5.1 * y + 3.3 * z);
  d = smin(d, roll, 0.7);
  // A loose end falling from the knot down the outside of her right thigh
  d = smin(d, ell(x, y, z, [-3.9, 14.5, 1.5], [1.0, 3.6, 0.9], 0.15, 0.25) + 0.2 * crease(3.4 * x + 0.5 * y), 0.8);
  // Folds: deep flutes, mostly vertical, swinging in from the knot. Each
  // flute is a broad rounded ridge between narrow, sharp creases, the way
  // heavy wet-look cloth was modelled in staff; the spacing wanders so the
  // folds don't read as a fluted column.
  const th = Math.atan2(z, x + 1.5);
  const amp = (0.28 + 0.5 * t) * (0.7 + 0.45 * noise3(th * 1.3, y * 0.12, 3.1));
  // Round the sides and back the folds hang straight down; across the front
  // they fan out from the knot at her right hip.
  const phBack = 4.5 * th + 0.9 * noise3(th * 1.1, y * 0.09, 0.4);
  const fan = Math.atan2(x + 1.6, 21.5 - y);
  const phFront = 9 * fan + 0.7 * noise3(fan * 3, y * 0.08, 5.2);
  const wf = Math.min(1, Math.max(0, z / 2));
  d += amp * (crease(phBack) * (1 - wf) + crease(phFront) * wf);
  // finer secondary folds
  d += 0.07 * t * crease(10 * th - 0.35 * y + 2 * noise3(th, y * 0.2, 7.7));
  // Diagonal folds dragged across the front from the knot at her right hip
  const sw = y - (13 + 0.7 * x);
  d += 0.12 * crease(sw * 0.9) * Math.exp(-((sw * sw) / 20)) * (z > 0 ? 1 : 0.3);
  // Shallow ripples where the cloth breaks over the feet and pools
  if (y < 4) d += 0.12 * crease(1.6 * x + 0.9 * z + 0.6 * Math.sin(1.3 * z)) * (1 - y / 4);
  // Upper edge, softened so the cloth meets the skin without a slit
  const edge = edgeY(x, z) - y;
  d = smax(d, -edge, 1.4);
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
  let d = y > 16 ? body(x, y, z) : 1e9;
  if (y < 21) d = smin(d, legs(x, y, z, 0), 0.8); // bare left thigh above the drapery
  if (y < 21) d = smin(d, drapery(x, y, z), 1.1);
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
  const skip = Math.sqrt(3) * (B / 2) * h + 1.2;
  for (let k0 = 1; k0 < n - 1; k0 += B) {
    for (let j0 = 1; j0 < n - 1; j0 += B) {
      for (let i0 = 1; i0 < n - 1; i0 += B) {
        const i1 = Math.min(i0 + B, n - 1), j1 = Math.min(j0 + B, n - 1), k1 = Math.min(k0 + B, n - 1);
        const xc = co((i0 + i1 - 1) / 2), yc = co((j0 + j1 - 1) / 2) + cy, zc = co((k0 + k1 - 1) / 2);
        if (xc < -18 || xc > 10.5 || yc < -1.5 || yc > 40.5 || zc < -8 || zc > 8.5) continue;
        const dc = figureSDF(xc, yc, zc);
        if (dc > skip) continue; // outside: the field already holds -1
        for (let k = k0; k < k1; k++) {
          const z = co(k);
          for (let j = j0; j < j1; j++) {
            const y = co(j) + cy;
            for (let i = i0; i < i1; i++) {
              const idx = i + j * n + k * n * n;
              if (dc < -skip) { f[idx] = 1; continue; }
              if (y < -0.6 || y > 39.5) continue;
              f[idx] = -figureSDF(co(i), y, z);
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
  const rows = long ? 4 : 7;
  for (let row = 0; row < rows; row++) {
    const cnt = 14 - row;
    for (let i = 0; i < cnt; i++) {
      const t = 0.12 + ((i + (row % 2) * 0.5) / cnt) * 0.85;
      const p = at(t);
      const down = s * (Math.PI - (long ? 0.12 : 0.45));
      p.x += Math.sin(down) * row * 1.5;
      p.y += Math.cos(down) * row * 1.5 + 1.2;
      put(SCALE, p, down, 3.3 + row * 0.25, 4.0, 0.9 + (rows - row) * 0.16);
    }
  }
  // Marginal coverts rolling over the leading edge
  for (let i = 0; i < 16; i++) {
    const t = 0.1 + (i / 15) * 0.9;
    const p = at(t);
    p.y += 1.6;
    put(SCALE, p, dirAt(t) + s * Math.PI * 0.62, 2.6, 3.0, 2.0);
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
