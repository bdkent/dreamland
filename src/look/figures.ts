import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { lookUniforms } from './surfaces';

// The people of the park: modelled figures of a man, a woman, a boy and a girl
// in the dress of summer 1906, used by the crowd (crowd.ts) and, baked into
// fixed poses, by ride passengers and audiences.
//
// One figure holds every hat, moustache, cane and parasol it might need; each
// person shows a few of them (a bit mask), so 1,400 different people come from
// four geometries. Faces, lapels, ties, lace and buttons are painted on an
// atlas laid over the modelled heads and coats. Hips, knees, ankles, shoulders,
// elbows and necks bend in the vertex shader, in the shadow and AO passes too.
//
// Everyone is built in feet, standing at the origin facing +z, about 5.73 ft
// tall, on one skeleton. Women and children are the same skeleton scaled.

const HIP = 3.0, KNEE = 1.6, ANKLE = 0.3, SHOULDER = 4.62, ELBOW = 3.62, NECK = 5.0;

/** Detail levels: 0 within arm's length, 1 nearby, 2 across the lake, 3 far off. */
export const LEVELS = 4;

// --- What a vertex is made of ----------------------------------------------------

/** Colour slots. The first six are chosen per person, the rest are fixed. */
const TOP = 0, BOTTOM = 1, SKIN = 2, HAIR = 3, HAT = 4, BAND = 5, SHOE = 6, LINEN = 7, WOOD = 8, STRAW = 9, SILK = 10, STOCKING = 11;
const FIXED: Record<number, string> = { [SHOE]: '#1b1512', [LINEN]: '#ece7da', [WOOD]: '#4a2f1c', [SILK]: '#efe8d6', [STOCKING]: '#1d1b1e' };

/** Which joint chain moves a vertex (0 is kept for meshes that are not figures at all). */
const LEG_L = 1, LEG_R = 2, ARM_L = 3, ARM_R = 4, HEAD = 5, SKIRT = 6, BODY = 7;

/** Things a figure can show or leave off. */
export const MAN = { boater: 1, derby: 2, cap: 4, panama: 8, moustache: 16, beard: 32, cane: 64 };
export const WOMAN = { flowers: 1, sailor: 2, plume: 4, parasol: 8, bag: 16 };
export const CHILD = { straw: 1, cap: 2, bow: 2, balloon: 4 };

/** One arm: forward pitch, outward spread, inward twist, elbow bend (radians). */
export type Arm = [number, number, number, number];
/** The arm that holds a parasol; the parasol itself is modelled to meet its hand. */
export const PARASOL_ARM: Arm = [0.3, 0.12, 0.45, 1.75];
export const BALLOON_ARM: Arm = [0.35, 0.1, 0.2, 1.5];

type Bone = { chain: number; w: (x: number, y: number, z: number) => [number, number, number] };
interface PartOpts { bone?: Bone; paint?: 0 | 1 | 2; mask?: number; shade?: number }

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const gauss = (v: number, s: number) => Math.exp(-(v * v) / (2 * s * s));

const body: Bone = { chain: BODY, w: () => [0, 0, 0] };
const headBone: Bone = { chain: HEAD, w: (_x, y) => [smooth(4.86, 5.08, y), 0, 0] };
const hatBone: Bone = { chain: HEAD, w: () => [1, 0, 0] };
const skirtBone: Bone = { chain: SKIRT, w: (_x, y) => [Math.min(1, Math.max(0, (3.3 - y) / 3.2)), 0, 0] };
const leg = (s: number): Bone => ({ chain: s < 0 ? LEG_L : LEG_R, w: (_x, y) => [1 - smooth(2.75, 3.15, y), 1 - smooth(KNEE - 0.17, KNEE + 0.17, y), 0] });
/** `free` below 1 keeps the feet of someone in skirts to shorter steps. */
const foot = (s: number, free = 1): Bone => ({ chain: s < 0 ? LEG_L : LEG_R, w: () => [free, free * free, free] });
/** `px` is how far out the shoulder sits. */
const arm = (s: number, px: number): Bone => ({ chain: s < 0 ? ARM_L : ARM_R, w: (_x, y) => [1, 1 - smooth(ELBOW - 0.16, ELBOW + 0.16, y), px] });

/** Detail level being built. */
let L = 0;
const S = (...n: number[]) => n[Math.min(L, n.length - 1)];

/** Tag a shape with its colour, joints and mask, ready to merge. */
function part(geo: THREE.BufferGeometry, slot: number, o: PartOpts = {}): THREE.BufferGeometry {
  if (!geo.index) {
    const n = geo.attributes.position.count;
    geo.setIndex(Array.from({ length: n }, (_, i) => i));
  }
  const p = geo.attributes.position, n = p.count;
  const bone = o.bone ?? body;
  const ab = new Float32Array(n * 4), am = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const w = bone.w(p.getX(i), p.getY(i), p.getZ(i));
    ab.set([bone.chain, w[0], w[1], w[2]], i * 4);
    am.set([slot, o.paint ?? 0, o.mask ?? 0, o.shade ?? 1], i * 4);
  }
  geo.setAttribute('aBone', new THREE.BufferAttribute(ab, 4));
  geo.setAttribute('aMat', new THREE.BufferAttribute(am, 4));
  return geo;
}

// --- Shapes ----------------------------------------------------------------------

/** A grid of points (rows bottom to top, columns once round from the back) as a smooth closed surface. */
function skin(rows: number, cols: number, at: (r: number, c: number) => [number, number, number], uvAt?: (r: number, c: number, p: THREE.Vector3) => [number, number], open = false) {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const P: THREE.Vector3[] = [];
  for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) P.push(new THREE.Vector3(...at(r / rows, c / cols)));
  const get = (r: number, c: number) => P[r * (cols + 1) + c];
  const du = new THREE.Vector3(), dv = new THREE.Vector3(), n = new THREE.Vector3();
  let around = 0;
  for (let r = 0; r <= rows; r++) {
    around = 0;
    for (let c = 0; c <= cols; c++) {
      const p = get(r, c);
      const c0 = open ? Math.max(0, c - 1) : c === 0 ? cols - 1 : c - 1, c1 = open ? Math.min(cols, c + 1) : c === cols ? 1 : c + 1;
      du.subVectors(get(r, c1), get(r, c0));
      dv.subVectors(get(Math.min(rows, r + 1), c), get(Math.max(0, r - 1), c));
      n.crossVectors(du, dv);
      if (n.lengthSq() < 1e-12) n.set(0, r < rows / 2 ? -1 : 1, 0); else n.normalize();
      if (c) around += p.distanceTo(get(r, c - 1));
      pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z);
      uv.push(...(uvAt ? uvAt(r, c, p) : [around, p.y] as [number, number]));
    }
  }
  const w = cols + 1;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const a = r * w + c, b = a + 1, d = a + w, e = d + 1;
    if (P[a].distanceToSquared(P[b]) > 1e-10) idx.push(a, b, e);
    if (P[d].distanceToSquared(P[e]) > 1e-10) idx.push(a, e, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

/** [height, half width, half depth, centre x, centre z] */
type Ring = [number, number, number, number?, number?];

/** Smooth interpolation between rings. */
function ringAt(rings: Ring[], t: number): number[] {
  const f = t * (rings.length - 1), i = Math.min(rings.length - 2, Math.floor(f)), u = f - i;
  const g = (k: number, j: number) => rings[Math.min(rings.length - 1, Math.max(0, k))][j] ?? 0;
  return [0, 1, 2, 3, 4].map((j) => {
    const a = g(i - 1, j), b = g(i, j), c = g(i + 1, j), d = g(i + 2, j);
    return b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
  });
}

/** A body part from level rings, bottom to top. `box` > 2 squares the section off; `fold` pleats the radius. */
function loft(rings: Ring[], rows: number, cols: number, o: { box?: number; fold?: (a: number, y: number) => number } = {}) {
  const e = 2 / (o.box ?? 2);
  return skin(rows, cols, (r, c) => {
    const [y, rx, rz, cx, cz] = ringAt(rings, r);
    const a = c * Math.PI * 2, k = o.fold ? o.fold(a, y) : 1;
    const sa = Math.sin(a), ca = -Math.cos(a);
    // Counter-clockwise from above starting at the back, so faces point outward.
    return [cx - Math.sign(sa) * Math.abs(sa) ** e * rx * k, y, cz + Math.sign(ca) * Math.abs(ca) ** e * rz * k];
  });
}

/** Ellipsoid. */
const ell = (rx: number, ry: number, rz: number, x: number, y: number, z: number, cols: number, rows: number) =>
  new THREE.SphereGeometry(1, cols, rows).scale(rx, ry, rz).translate(x, y, z);
/** A ruffled silk rose. */
const blossom = (r: number, x: number, y: number, z: number, seed: number) => skin(S(6, 3, 2), S(12, 6, 4), (v, c) => {
  const a = c * Math.PI * 2, th = Math.PI * v;
  const k = r * Math.sin(th) * (1 + (L ? 0 : 0.2 * Math.sin(a * 4 + seed + v * 9)));
  return [x - Math.sin(a) * k, y - Math.cos(th) * r * (L ? 0.8 : 0.72 + 0.12 * Math.sin(a * 4 + seed)), z - Math.cos(a) * k];
});
/** Body of revolution, squashed, for hats. */
const turned = (prof: [number, number][], cols: number, x: number, y: number, z: number, deep = 1.12) =>
  new THREE.LatheGeometry(prof.map(([r, h]) => new THREE.Vector2(r, h)), cols).scale(1, 1, deep).translate(x, y, z);
const rod = (r: number, h: number, x: number, y: number, z: number, cols = 5) =>
  new THREE.CylinderGeometry(r, r, h, cols, 1, L > 0).translate(x, y + h / 2, z);

// --- Heads -----------------------------------------------------------------------

interface HeadShape { w: number; h: number; d: number; jaw: number; nose: number; soft: number; cy: number }
const MALE: HeadShape = { w: 0.255, h: 0.375, d: 0.325, jaw: 0.21, nose: 1, soft: 0, cy: 5.36 };
const FEMALE: HeadShape = { w: 0.24, h: 0.355, d: 0.305, jaw: 0.3, nose: 0.75, soft: 0.6, cy: 5.36 };
const YOUNG: HeadShape = { w: 0.33, h: 0.45, d: 0.4, jaw: 0.27, nose: 0.6, soft: 1, cy: 5.42 };

/** Point on a head: Y from -1 (chin) to 1 (crown), a = angle from the back. `out` lifts it off the skin, for hair. */
function headPoint(k: HeadShape, Y: number, a: number, out = 0): [number, number, number] {
  const R = Math.pow(Math.max(0, 1 - Y * Y), 0.44);
  const u = k.h / 0.375; // features scale with the head
  let x = -Math.sin(a) * R * k.w, z = -Math.cos(a) * R * k.d;
  const low = smooth(0.05, -1, Y);
  x *= 1 - k.jaw * low;
  if (z < 0) z *= 1 - 0.42 * smooth(-0.1, -0.85, Y);
  else {
    const ax = Math.abs(x) / u, X = x / u;
    z *= 0.93 + 0.03 * low;
    let o = 0;
    // Nose: a straight ridge from between the eyes to the tip, then sharply back to the lip.
    const ridge = Y > -0.36 ? smooth(0.16, -0.36, Y) : smooth(-0.5, -0.38, Y);
    o += 0.078 * k.nose * ridge * gauss(X, 0.025 + 0.007 * ridge);
    o += 0.016 * k.nose * gauss(ax - 0.036, 0.018) * gauss(Y + 0.35, 0.055);
    // Eye sockets with the lids rounding out of them, brow, cheekbones.
    o -= 0.04 * gauss(ax - 0.095, 0.05) * gauss(Y - 0.03, 0.11);
    o += 0.02 * gauss(ax - 0.1, 0.032) * gauss(Y - 0.01, 0.05);
    o += 0.02 * (1 - k.soft * 0.6) * gauss(ax - 0.085, 0.07) * gauss(Y - 0.22, 0.07);
    o += 0.018 * gauss(ax - 0.14, 0.05) * gauss(Y + 0.2, 0.14);
    // Lips, the hollow under them, chin.
    o += 0.026 * gauss(X, 0.055) * (gauss(Y + 0.55, 0.035) + gauss(Y + 0.65, 0.035));
    o -= 0.012 * gauss(X, 0.07) * gauss(Y + 0.75, 0.04);
    o += 0.05 * gauss(X, 0.08) * gauss(Y + 0.88, 0.11);
    z += o * u;
  }
  if (out) { const l = Math.hypot(x, z, Y * k.h) || 1; x += (x / l) * out; z += (z / l) * out; }
  return [x, k.cy + Y * k.h + (out ? out * Y : 0), z + 0.03];
}

function face(k: HeadShape): THREE.BufferGeometry[] {
  const rows = S(30, 12, 5, 3), cols = S(36, 15, 6, 4);
  // Columns crowd toward the face, where the features are.
  const dense = S(0.62, 0.55, 0.2, 0);
  const g = skin(rows, cols, (r, c) => {
    const a = c * Math.PI * 2;
    // Rows nearly even in height over the face, closing at the poles.
    return headPoint(k, 0.6 * (2 * r - 1) - 0.4 * Math.cos(Math.PI * r), a + dense * Math.sin(a));
  }, (_r, _c, p) => [p.x / (k.w * 2.5) + 0.5, (p.y - k.cy) / (k.h * 2) + 0.5]);
  const out = [part(g, SKIN, { bone: hatBone, paint: 1 })];
  if (L < 2) {
    for (const s of [-1, 1]) {
      const e = ell(0.022, 0.082, 0.05, 0, 0, 0, S(10, 4), S(8, 4)).rotateX(-0.15).rotateY(s * 0.35).translate(s * k.w * 0.98, k.cy - 0.03, -0.0);
      out.push(part(e, SKIN, { bone: hatBone, shade: 0.93 }));
    }
  }
  return out;
}

/** Hair as a cap over the skull: low at the back and sides, up to a hairline in front. */
function hairCap(k: HeadShape, thick: number, nape: number) {
  return skin(S(10, 5, 3, 2), S(22, 10, 5, 4), (r, c) => {
    const Y = nape + (0.985 - nape) * r;
    // How far round toward the face the hair comes at this height.
    const reach = Y < 0.4 ? 1.72 + 0.12 * smooth(-0.3, 0.3, Y) : 1.84 + (Math.PI - 1.84) * smooth(0.4, 0.62, Y);
    const t = c * 2 - 1;
    const edge = Math.min(1, (1 - Math.abs(t)) * 7) * Math.min(1, r * 6 + 0.1);
    return headPoint(k, Y, t * reach, reach > 3.1 ? thick : thick * edge - 0.012 * (1 - edge));
  }, undefined, true);
}

// --- Hands and shoes ----------------------------------------------------------------

function hand(s: number, px: number, size = 1): THREE.BufferGeometry[] {
  const b = arm(s, px), x = s * px;
  if (L >= 3) return [part(ell(0.07, 0.24, 0.12, x, 2.5, 0.02, 4, 2), SKIN, { bone: b })];
  if (L >= 1) {
    const g = [part(loft([[2.14, 0.02, 0.04, x, 0.03], [2.28, 0.05 * size, 0.11 * size, x, 0.03], [2.5, 0.06 * size, 0.135 * size, x, 0.02], [2.76, 0.065, 0.085, x, 0]], S(4, 4, 2), S(8, 5, 3)), SKIN, { bone: b })];
    if (L === 1) g.push(part(ell(0.035, 0.12, 0.04, x - s * 0.02, 2.47, 0.15 * size, 4, 3), SKIN, { bone: b }));
    return g;
  }
  const out: THREE.BufferGeometry[] = [
    part(loft([[2.36, 0.045 * size, 0.12 * size, x, 0.02], [2.46, 0.058 * size, 0.135 * size, x, 0.02], [2.6, 0.06 * size, 0.115 * size, x, 0.01], [2.78, 0.066, 0.08, x, 0]], 6, 10, { box: 2.6 }), SKIN, { bone: b }),
  ];
  // Four fingers, a little curled toward the palm, and a thumb.
  [-0.093, -0.03, 0.033, 0.095].forEach((z, i) => {
    const len = [0.21, 0.27, 0.28, 0.24][i] * size;
    const f = new THREE.CapsuleGeometry(0.029 * size, len, 2, 6);
    const p = f.attributes.position;
    for (let j = 0; j < p.count; j++) { const t = 0.5 - p.getY(j) / (len + 0.05); p.setX(j, p.getX(j) - s * 0.075 * t * t); }
    f.computeVertexNormals();
    out.push(part(f.translate(x, 2.38 - len / 2, (z + 0.02) * size), SKIN, { bone: b, shade: 0.97 }));
  });
  out.push(part(new THREE.CapsuleGeometry(0.034 * size, 0.18, 2, 6).rotateX(-0.42).translate(x - s * 0.025, 2.48, 0.155 * size), SKIN, { bone: b }));
  return out;
}

function shoe(s: number, x: number, heel: number, free = 1): THREE.BufferGeometry[] {
  const b = foot(s, free);
  if (L >= 3) return [part(new THREE.BoxGeometry(0.3, 0.2, 0.8).translate(s * x, 0.1, 0.2), SHOE, { bone: b })];
  // Built standing on its heel, toe up, then laid flat: rings run heel to toe.
  const upper = loft([[-0.27, 0.05, 0.07, 0, -0.1], [-0.22, 0.125, 0.16, 0, -0.17], [-0.02, 0.145, 0.19, 0, -0.2], [0.18, 0.14, 0.14, 0, -0.15], [0.42, 0.17, 0.1, 0, -0.11], [0.6, 0.13, 0.07, 0, -0.085], [0.69, 0.03, 0.03, 0, -0.06]], S(12, 6, 3), S(12, 7, 3), { box: 2.3 });
  upper.rotateX(Math.PI / 2).rotateY(s * 0.14).translate(s * x, 0, 0);
  const out = [part(upper, SHOE, { bone: b })];
  if (L === 0) {
    out.push(part(new THREE.BoxGeometry(0.22, heel, 0.2).translate(s * x, heel / 2, -0.13), SHOE, { bone: b, shade: 0.6 }));
  }
  return out;
}

// --- Figures -----------------------------------------------------------------------

function man(seated: boolean): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const px = 0.71;
  for (const s of [-1, 1]) {
    const x = s * 0.28;
    out.push(part(loft([[0.17, 0.19, 0.25, x, 0.03], [0.32, 0.2, 0.245, x, 0.03], [0.6, 0.185, 0.215, x, 0], [1.1, 0.205, 0.235, x, -0.02], [1.6, 0.225, 0.25, x, 0.02], [2.2, 0.28, 0.305, x, 0.01], [2.7, 0.305, 0.36, x, 0], [2.98, 0.25, 0.28, x, 0]],
      S(22, 9, 4, 3), S(16, 8, 4, 3), {
        // Creased front and back, breaking over the shoe.
        fold: (a, y) => 1 + 0.05 * Math.pow(Math.abs(Math.cos(a)), 12) + (L < 2 ? 0.035 * Math.sin(y * 21 + a) * (gauss(y - 0.4, 0.2) + 0.7 * gauss(y - 1.6, 0.2)) : 0),
      }), BOTTOM, { bone: leg(s) }));
    out.push(...shoe(s, 0.28, 0.1));
    // Sleeve, cuff, hand.
    out.push(part(loft([[2.7, 0.145, 0.17, s * px, 0.01], [3.1, 0.16, 0.185, s * px, 0], [3.6, 0.185, 0.205, s * px, -0.01], [4.05, 0.2, 0.225, s * px, -0.01], [4.35, 0.195, 0.245, s * (px - 0.03), -0.01], [4.56, 0.15, 0.21, s * (px - 0.09), -0.015], [4.67, 0.07, 0.1, s * (px - 0.16), -0.02], [4.69, 0, 0, s * (px - 0.18), -0.02]],
      S(20, 9, 4, 3), S(14, 8, 4, 3), { fold: (a, y) => 1 + (L < 2 ? 0.045 * Math.sin(y * 24 + Math.cos(a) * 2) * gauss(y - 3.6, 0.22) : 0) }), TOP, { bone: arm(s, px) }));
    if (L < 2) out.push(part(loft([[2.64, 0.105, 0.125, s * px, 0.01], [2.74, 0.11, 0.13, s * px, 0.01]], 1, S(12, 6)), LINEN, { bone: arm(s, px) }));
    out.push(...hand(s, px));
  }
  // Sack coat: loose skirts, easy waist, full chest, sloping shoulders.
  const coat: Ring[] = [[3.05, 0.6, 0.43], [3.5, 0.565, 0.405, 0, 0.02], [3.95, 0.6, 0.43, 0, 0.03], [4.3, 0.64, 0.425, 0, 0.02], [4.54, 0.635, 0.365, 0, 0], [4.69, 0.52, 0.3, 0, -0.02], [4.81, 0.34, 0.24, 0, -0.03], [4.9, 0.22, 0.2, 0, -0.02]];
  coat.unshift(...((seated ? [[2.72, 0.7, 0.42, 0, 0], [2.85, 0.67, 0.44]] : [[2.36, 0.66, 0.48, 0, 0], [2.7, 0.63, 0.455]]) as Ring[]));
  out.push(part(loft(coat, S(24, 11, 4, 3), S(30, 14, 6, 4), {
    box: 2.45,
    fold: (a, y) => 1 + (L < 2 ? 0.018 * Math.sin(a * 5 + y * 3) * smooth(3.4, 2.4, y) + 0.012 * Math.sin(y * 17 + Math.cos(a) * 3) * gauss(y - 3.5, 0.25) : 0),
  }), TOP, { paint: 2 }));
  if (L < 2) {
    // Rolled collar of the coat, standing linen collar inside it.
    out.push(part(skin(S(6, 3), S(18, 9), (r, c) => {
      const q = ringAt([[4.7, 0.42, 0.29, 0, -0.03], [4.84, 0.335, 0.265, 0, -0.04], [4.98, 0.245, 0.225, 0, -0.05], [4.93, 0.215, 0.195, 0, -0.03]], r);
      const t = c * 2 - 1, a = t * 2.35, drop = 0.2 * smooth(0.55, 1, Math.abs(t)) * (1 - 0.3 * r);
      return [-Math.sin(a) * q[1], q[0] - drop, q[4] - Math.cos(a) * q[2] + drop * 0.35];
    }, undefined, true), TOP, { shade: 0.93 }));
    out.push(part(loft([[4.8, 0.195, 0.2, 0, 0], [4.99, 0.185, 0.195, 0, 0.0]], 1, S(16, 8)), LINEN));
  }
  if (L < 3) out.push(part(loft([[4.8, 0.17, 0.18], [5.0, 0.165, 0.175, 0, -0.01], [5.2, 0.16, 0.17, 0, -0.03]], S(3, 2, 1), S(12, 7, 3)), SKIN, { bone: headBone, shade: 0.9 }));
  out.push(...face(MALE));
  if (L < 3) out.push(part(hairCap(MALE, 0.022, -0.42), HAIR, { bone: hatBone }));
  if (L < 2) {
    const mous = ell(0.105, 0.028, 0.04, 0, 0, 0, S(12, 5), S(6, 4));
    const p = mous.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - Math.abs(p.getX(i)) * 0.32 + 0.02);
    out.push(part(mous.translate(0, MALE.cy - 0.472 * MALE.h, 0.325), HAIR, { bone: hatBone, mask: MAN.moustache | MAN.beard }));
  }
  if (L < 3) {
    const chin = skin(S(7, 4, 2), S(16, 8, 4), (r, c) => {
      const Y = -1.02 + 0.72 * r, t = c * 2 - 1;
      const q = headPoint(MALE, Math.max(-0.97, Y), Math.PI + t * (1.5 - 0.1 * r), 0.045 * Math.min(1, (1 - Math.abs(t)) * 4 + 0.15) * (1 - Math.pow(r, 4) * (1.3 - smooth(0.2, 0.5, Math.abs(t)))));
      return [q[0], q[1] - 0.06 * (1 - r), q[2]];
    }, undefined, true);
    out.push(part(chin, HAIR, { bone: hatBone, mask: MAN.beard }));
  }
  // Hats, set level just above the brows.
  const hy = 5.5, c1 = S(28, 14, 6, 4);
  const tilt = (g: THREE.BufferGeometry, a = -0.05) => g.translate(0, -hy, 0).rotateX(a).translate(0, hy, 0);
  if (L < 3) {
    out.push(part(tilt(turned([[0.27, 0], [0.55, 0.0], [0.56, 0.02], [0.55, 0.04], [0.29, 0.045], [0.285, 0.27], [0.27, 0.295], [0, 0.3]], c1, 0, hy, 0.01)), STRAW, { bone: hatBone, mask: MAN.boater }));
    out.push(part(tilt(turned([[0.296, 0.045], [0.294, 0.16]], c1, 0, hy, 0.01)), BAND, { bone: hatBone, mask: MAN.boater }));
    // Curled brim: the derby's sides roll up.
    const derby = turned([[0.27, 0], [0.41, -0.012], [0.47, 0.03], [0.465, 0.055], [0.4, 0.03], [0.29, 0.04], [0.3, 0.11], [0.3, 0.19], [0.285, 0.27], [0.25, 0.34], [0.19, 0.39], [0.1, 0.42], [0, 0.43]].filter((_, i) => !L || i % 2 === 0 || i === 13 || i === 3) as [number, number][], c1, 0, hy, 0.01, 1.16);
    const dp = derby.attributes.position;
    for (let i = 0; i < dp.count; i++) { const x = dp.getX(i), r = Math.hypot(x, dp.getZ(i)); if (r > 0.33) dp.setY(i, dp.getY(i) + (x * x) / (r * r) * (r - 0.33) * 0.5); }
    derby.computeVertexNormals();
    out.push(part(tilt(derby), HAT, { bone: hatBone, mask: MAN.derby }));
    if (L < 2) out.push(part(tilt(turned([[0.297, 0.045], [0.305, 0.12]], c1, 0, hy, 0.01, 1.16)), BAND, { bone: hatBone, mask: MAN.derby, shade: 0.7 }));
    // Tweed cap with a stub of a peak.
    const cap = ell(0.36, 0.165, 0.41, 0, 0, 0, S(24, 12, 5), S(12, 6, 3)).rotateX(0.14).translate(0, hy + 0.13, 0.01);
    out.push(part(cap, HAT, { bone: hatBone, mask: MAN.cap }), part(loft([[hy - 0.03, 0.262, 0.31, 0, 0.02], [hy + 0.1, 0.29, 0.335, 0, 0.02]], 1, c1), HAT, { bone: hatBone, mask: MAN.cap, shade: 0.85 }));
    out.push(part(ell(0.21, 0.02, 0.15, 0, 0, 0, S(12, 7, 4), 4).rotateX(0.3).translate(0, hy + 0.01, 0.4), HAT, { bone: hatBone, mask: MAN.cap, shade: 0.8 }));
    // Soft panama with a creased crown.
    const pan = turned([[0.27, 0], [0.5, -0.01], [0.54, 0.015], [0.5, 0.02], [0.3, 0.035], [0.29, 0.2], [0.25, 0.35], [0.14, 0.37], [0, 0.33]], c1, 0, hy, 0.01, 1.14);
    const pp = pan.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const y = pp.getY(i) - hy, x = pp.getX(i), z = pp.getZ(i);
      if (y > 0.18) pp.setX(i, x * (1 - 0.35 * smooth(0.0, 0.35, z) * smooth(0.18, 0.35, y)));
      else if (y < 0.03) pp.setY(i, pp.getY(i) - 0.12 * smooth(0.2, 0.6, z) * smooth(0.3, 0.54, Math.hypot(x, z)));
    }
    pan.computeVertexNormals();
    out.push(part(tilt(pan), HAT, { bone: hatBone, mask: MAN.panama }));
    out.push(part(tilt(turned([[0.3, 0.035], [0.298, 0.12]], c1, 0, hy, 0.01, 1.14)), BAND, { bone: hatBone, mask: MAN.panama }));
  } else {
    out.push(part(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 6).translate(0, hy + 0.02, 0), HAT, { bone: hatBone, mask: MAN.boater | MAN.derby | MAN.panama }));
    out.push(part(new THREE.CylinderGeometry(0.29, 0.32, 0.3, 5, 1).translate(0, hy + 0.15, 0), HAT, { bone: hatBone }));
  }
  if (L < 2 && !seated) {
    // Walking stick, held in the right hand.
    const b = arm(1, px);
    out.push(part(rod(0.025, 2.35, px - 0.03, 0.04, 0.1, S(6, 4)), WOOD, { bone: b, mask: MAN.cane }));
    out.push(part(new THREE.TorusGeometry(0.1, 0.03, S(6, 4), S(12, 6), Math.PI).rotateY(Math.PI / 2).translate(px - 0.03, 2.38, 0.0), WOOD, { bone: b, mask: MAN.cane }));
  }
  return out;
}

/** Where a pose puts the hand, on this skeleton. */
function handAt(s: number, px: number, a: Arm) {
  const p = new THREE.Vector3(s * px, 2.38, 0.03);
  bendArm(p, s, px, a, 1);
  return p;
}

function woman(seated: boolean): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const px = 0.56;
  if (seated) {
    // The skirt over lap and knees: a straight tube that the pose bends like legs.
    const g = loft([[0.12, 0.72, 0.5, 0, 0.05], [0.8, 0.64, 0.4, 0, 0.02], [1.6, 0.56, 0.32], [2.3, 0.56, 0.34], [2.9, 0.54, 0.4], [3.3, 0.42, 0.35], [3.5, 0.3, 0.24]], S(20, 10, 5, 4), S(26, 12, 6, 4), {
      fold: (a, y) => 1 + (L < 2 ? 0.05 * smooth(2.2, 0.2, y) * Math.sin(a * 9 + 1) : 0),
    });
    out.push(part(g, BOTTOM, { bone: { chain: LEG_L, w: (_x, y) => [1 - smooth(2.72, 3.25, y), 1 - smooth(KNEE - 0.3, KNEE + 0.3, y), 0] } }));
  } else {
    // Gored walking skirt: smooth over the hips, breaking into folds toward the hem, fuller behind.
    out.push(part(loft([[0.1, 0.97, 0.95, 0, -0.12], [0.45, 0.87, 0.86, 0, -0.1], [1.3, 0.68, 0.68, 0, -0.06], [2.2, 0.54, 0.53, 0, -0.03], [2.8, 0.49, 0.455, 0, -0.03], [3.2, 0.4, 0.35, 0, -0.02], [3.52, 0.295, 0.235, 0, 0.01]], S(18, 8, 3, 3), S(48, 21, 7, 5), {
      fold: (a, y) => {
        if (L > 1) return 1;
        const t = smooth(2.9, 0.1, y), back = 0.6 + 0.4 * Math.cos(a);
        return 1 + t * (0.05 + 0.05 * back) * (Math.sin(a * 8 + 0.6 * Math.sin(a * 3)) + (L ? 0 : 0.35 * Math.sin(a * 13 + 2)));
      },
    }), BOTTOM, { bone: skirtBone }));
    if (L < 2) out.push(part(new THREE.CircleGeometry(0.7, S(20, 9)).rotateX(Math.PI / 2).translate(0, 0.35, -0.1), SHOE, { bone: skirtBone, shade: 0.4 }));
  }
  if (L < 2 || seated) for (const s of [-1, 1]) out.push(...shoe(s, 0.2, 0.16, seated ? 1 : 0.55));
  // Shirtwaist, pouched in front over a tight belt.
  out.push(part(loft([[3.52, 0.29, 0.235, 0, 0.01], [3.66, 0.35, 0.32, 0, 0.055], [3.9, 0.42, 0.4, 0, 0.09], [4.15, 0.47, 0.41, 0, 0.08], [4.4, 0.48, 0.32, 0, 0.03], [4.6, 0.39, 0.24, 0, 0], [4.76, 0.26, 0.19, 0, -0.01], [4.86, 0.17, 0.165, 0, -0.01]], S(18, 9, 4, 3), S(28, 13, 5, 4), {
    fold: (a, y) => 1 + (L < 2 ? 0.02 * Math.sin(a * 11) * gauss(y - 3.72, 0.16) : 0),
  }), TOP, { paint: 2 }));
  if (L < 3) out.push(part(loft([[3.42, 0.315, 0.255, 0, 0.005], [3.56, 0.305, 0.25, 0, 0.012]], 1, S(24, 10, 4)), BAND, { shade: 0.75 }));
  out.push(part(loft([[4.76, 0.162, 0.165, 0, -0.01], [4.96, 0.148, 0.155, 0, -0.01]], 1, S(14, 7, 3, 3)), TOP));
  if (L < 3) out.push(part(loft([[5.0, 0.138, 0.145, 0, -0.01], [5.2, 0.135, 0.15, 0, -0.02]], 1, S(12, 6, 3)), SKIN, { bone: headBone, shade: 0.9 }));
  for (const s of [-1, 1]) {
    const x = s * px;
    out.push(part(loft([[2.72, 0.088, 0.1, x, 0.01], [3.0, 0.095, 0.105, x, 0], [3.12, 0.15, 0.165, x, 0], [3.4, 0.2, 0.22, x, -0.01], [3.8, 0.155, 0.175, x, 0], [4.15, 0.165, 0.2, s * (px - 0.01), 0], [4.42, 0.155, 0.2, s * (px - 0.06), 0], [4.58, 0.08, 0.11, s * (px - 0.13), -0.01], [4.61, 0, 0, s * (px - 0.16), -0.01]],
      S(20, 9, 4, 3), S(16, 8, 4, 3), { fold: (a, y) => 1 + (L < 2 ? 0.04 * Math.sin(a * 7) * (gauss(y - 3.3, 0.2) + gauss(y - 4.4, 0.16)) : 0) }), TOP, { bone: arm(s, px) }));
    out.push(...hand(s, px, 0.86));
  }
  out.push(...face(FEMALE));
  // Pompadour rolled up all round, and a knot behind.
  const hair = skin(S(14, 7, 3, 3), S(30, 13, 6, 4), (r, c) => {
    const a = c * Math.PI * 2, th = Math.PI * (0.04 + 0.96 * r);
    const back = 0.5 + 0.5 * Math.cos(a);
    const wave = L < 1 ? 1 + 0.025 * Math.sin(a * 14 + r * 7) : 1;
    const R = Math.sin(th) * wave, y = -Math.cos(th);
    return [-Math.sin(a) * R * 0.305, 5.575 + y * (y < 0 ? 0.085 + 0.24 * back : 0.2), -Math.cos(a) * R * 0.34 - 0.005 - 0.03 * back];
  });
  out.push(part(hair, HAIR, { bone: hatBone }));
  if (L < 3) out.push(part(ell(0.15, 0.14, 0.12, 0, 5.36, -0.35, S(14, 7, 4), S(10, 5, 3)), HAIR, { bone: hatBone, shade: 0.9 }));
  // Hats.
  const hy = 5.68, c1 = S(36, 17, 7, 5);
  const tilt = (g: THREE.BufferGeometry) => g.translate(0, -hy, 0).rotateX(0.07).translate(0, hy, 0);
  const brim = (R: number, lift: number) => {
    const g = turned([[0.2, 0], [R * 0.7, -0.005], [R, 0.0], [R, 0.025], [R * 0.7, 0.03], [0.3, 0.04]], c1, 0, hy, 0.03, 1.02);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z) / R; p.setY(i, p.getY(i) + lift * r * r * (0.6 * Math.sin(Math.atan2(z, x) * 2 + 0.7) + 0.5 * x / R)); }
    g.computeVertexNormals();
    return tilt(g);
  };
  if (L < 3) {
    out.push(part(brim(0.82, 0.09), STRAW, { bone: hatBone, mask: WOMAN.flowers }));
    out.push(part(tilt(turned([[0.36, 0.02], [0.33, 0.17], [0.24, 0.23], [0, 0.24]], c1, 0, hy, 0.03)), STRAW, { bone: hatBone, mask: WOMAN.flowers }));
    // Roses and leaves heaped round the crown.
    const n = S(15, 7, 3);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.3, R = 0.4 + 0.05 * Math.sin(i * 5.1), sz = 0.105 + 0.035 * Math.sin(i * 3.7) + (L > 0 ? 0.03 * L : 0);
      out.push(part(tilt(blossom(sz, Math.sin(a) * R, hy + 0.09 + 0.03 * Math.sin(i * 7.3), 0.03 + Math.cos(a) * R, i)), i % 4 === 3 ? HAT : BAND, { bone: hatBone, mask: WOMAN.flowers, shade: 0.8 + 0.2 * Math.sin(i * 2.9) }));
    }
    out.push(part(tilt(turned([[0.22, 0], [0.56, 0], [0.57, 0.02], [0.56, 0.035], [0.32, 0.04], [0.31, 0.25], [0.29, 0.27], [0, 0.275]], c1, 0, hy + 0.02, 0.02)), STRAW, { bone: hatBone, mask: WOMAN.sailor }));
    out.push(part(tilt(turned([[0.325, 0.045], [0.32, 0.16]], c1, 0, hy + 0.02, 0.02)), BAND, { bone: hatBone, mask: WOMAN.sailor }));
    out.push(part(brim(0.74, 0.2), HAT, { bone: hatBone, mask: WOMAN.plume }));
    out.push(part(tilt(turned([[0.36, 0.02], [0.37, 0.18], [0.3, 0.27], [0, 0.29]], c1, 0, hy, 0.03)), HAT, { bone: hatBone, mask: WOMAN.plume }));
    // Ostrich plume curling round the brim to the back.
    const plume = skin(S(14, 7, 3), S(10, 5, 3), (r, c) => {
      const a = 0.9 + r * 2.6, R = 0.42 + 0.1 * r, th = c * Math.PI * 2;
      const w = 0.13 * Math.sin(Math.PI * Math.min(1, 0.12 + r * 0.86)) * (1 + (L ? 0 : 0.2 * Math.sin(r * 55)));
      const q = R + Math.cos(th) * w;
      return [Math.sin(a) * q, hy + 0.17 + 0.1 * Math.sin(r * 3) - Math.sin(th) * w * 0.7, 0.03 + Math.cos(a) * q];
    });
    out.push(part(tilt(plume), BAND, { bone: hatBone, mask: WOMAN.plume }));
  } else {
    out.push(part(new THREE.CylinderGeometry(0.76, 0.76, 0.05, 7).translate(0, hy + 0.02, 0.03), HAT, { bone: hatBone }));
    out.push(part(new THREE.CylinderGeometry(0.34, 0.42, 0.24, 5).translate(0, hy + 0.13, 0.03), BAND, { bone: hatBone }));
  }
  if (!seated) {
    // Parasol over the right shoulder: the stick runs through the hand that PARASOL_ARM puts there.
    const h = handAt(1, px, PARASOL_ARM), lean = -0.32;
    const place = (g: THREE.BufferGeometry) => g.rotateX(lean).rotateZ(-0.06).translate(h.x, h.y, h.z);
    const cols = S(32, 14, 6, 7);
    const cover = skin(S(5, 3, 2, 1), cols, (r, c) => {
      const a = c * Math.PI * 2, t = 1 - r;
      // Eight ribs, the silk drawn in between them.
      const sag = L < 2 ? Math.abs(Math.sin(a * 4)) : 0;
      const R = 1.55 * Math.sin(t * 1.2) / Math.sin(1.2) * (1 - 0.07 * sag * t);
      return [-Math.sin(a) * R, 3.1 - 0.62 * t * t + 0.06 * sag * t, -Math.cos(a) * R];
    });
    out.push(part(place(cover), SILK, { mask: WOMAN.parasol }));
    if (L < 3) out.push(part(place(rod(0.022, 3.75, 0, -0.45, 0, S(6, 4, 3))), WOOD, { mask: WOMAN.parasol }));
    if (L < 2) {
      const b = arm(-1, px);
      out.push(part(loft([[1.72, 0.05, 0.2, -px, 0.03], [1.8, 0.085, 0.24, -px, 0.03], [2.05, 0.07, 0.2, -px, 0.03], [2.14, 0.03, 0.17, -px, 0.03]], S(5, 3), S(12, 6), { box: 3 }), BAND, { bone: b, mask: WOMAN.bag, shade: 0.6 }));
      out.push(part(new THREE.TorusGeometry(0.12, 0.012, 3, S(10, 5), Math.PI).rotateY(Math.PI / 2).translate(-px, 2.13, 0.03), WOOD, { bone: b, mask: WOMAN.bag }));
    }
  }
  return out;
}

function child(girl: boolean): THREE.BufferGeometry[] {
  const out: THREE.BufferGeometry[] = [];
  const px = 0.62, k = YOUNG;
  for (const s of [-1, 1]) {
    const x = s * 0.25;
    // Black stockings and boots; knee breeches on the boy.
    out.push(part(loft([[0.2, 0.15, 0.17, x, 0], [0.55, 0.15, 0.165, x, 0], [1.05, 0.185, 0.21, x, -0.02], [1.6, 0.185, 0.2, x, 0.01], [2.0, 0.2, 0.21, x, 0], [2.45, 0.16, 0.17, x, 0]], S(14, 7, 3, 2), S(12, 7, 4, 3)), STOCKING, { bone: girl ? { chain: leg(s).chain, w: (x0, y, z) => { const w = leg(s).w(x0, y, z); return [w[0] * 0.7, w[1] * 0.49, 0]; } } : leg(s) }));
    out.push(...shoe(s, 0.25, 0.08, girl ? 0.7 : 1));
    if (!girl) out.push(part(loft([[1.5, 0.21, 0.225, x, 0.01], [1.62, 0.285, 0.3, x, 0], [2.1, 0.33, 0.35, x, 0], [2.7, 0.34, 0.39, x, 0], [3.1, 0.32, 0.37, x, 0]], S(10, 5, 3, 2), S(14, 8, 4, 3)), BOTTOM, { bone: leg(s) }));
    out.push(part(loft([[2.75, 0.115, 0.13, s * px, 0.01], [2.9, 0.12, 0.135, s * px, 0], [3.05, 0.175, 0.19, s * px, 0], [3.6, 0.195, 0.215, s * px, 0], [4.1, 0.19, 0.215, s * px, 0], [4.4, 0.17, 0.21, s * (px - 0.05), 0], [4.57, 0.08, 0.11, s * (px - 0.13), 0], [4.6, 0, 0, s * (px - 0.16), 0]], S(16, 8, 3, 3), S(14, 7, 4, 3)), TOP, { bone: arm(s, px) }));
    out.push(...hand(s, px, 1));
  }
  if (girl) {
    // White frock to the knee with a sash.
    out.push(part(loft([[1.45, 0.88, 0.82, 0, -0.03], [1.9, 0.76, 0.7, 0, -0.02], [2.6, 0.57, 0.5], [3.1, 0.44, 0.38], [3.5, 0.46, 0.38, 0, 0.02], [4.1, 0.53, 0.39, 0, 0.03], [4.45, 0.5, 0.33], [4.68, 0.32, 0.22, 0, -0.01], [4.84, 0.18, 0.17, 0, -0.01]], S(22, 10, 4, 3), S(40, 17, 6, 4), {
      fold: (a, y) => 1 + (L < 2 ? 0.07 * smooth(3.1, 1.4, y) * Math.sin(a * 11) : 0),
    }), TOP, { bone: { chain: SKIRT, w: (_x, y) => [1.5 * Math.min(1, Math.max(0, (3.2 - y) / 3.0)), 0, 0] }, paint: 2 }));
    out.push(part(loft([[2.98, 0.49, 0.42], [3.25, 0.455, 0.395, 0, 0.005]], 1, S(22, 10, 4, 3)), BAND));
    if (L < 2) for (const s of [-1, 1]) out.push(part(ell(0.2, 0.12, 0.06, s * 0.17, 3.15, -0.43, S(8, 4), S(6, 4)), BAND));
  } else {
    out.push(part(loft([[2.78, 0.5, 0.42], [2.86, 0.6, 0.49], [3.2, 0.58, 0.46, 0, 0.01], [3.8, 0.56, 0.42, 0, 0.02], [4.3, 0.58, 0.38], [4.55, 0.5, 0.31], [4.7, 0.34, 0.24, 0, -0.01], [4.84, 0.2, 0.18, 0, -0.01]], S(16, 8, 4, 3), S(24, 11, 5, 4), { box: 2.3 }), TOP, { paint: 2 }));
    if (L < 2) {
      // Square sailor collar down the back.
      const g = new THREE.BoxGeometry(0.86, 0.62, 0.03, 1, 3).rotateX(0.13).translate(0, 4.38, -0.36);
      out.push(part(g, BAND));
    }
  }
  if (L < 3) out.push(part(loft([[4.76, 0.15, 0.16], [5.1, 0.15, 0.16, 0, -0.01]], 1, S(12, 6, 3)), SKIN, { bone: headBone, shade: 0.92 }));
  out.push(...face(k));
  if (L === 3) out.push(part(ell(0.35, 0.36, 0.4, 0, k.cy + 0.16, -0.04, 5, 3), HAIR, { bone: hatBone }));
  else out.push(part(hairCap(k, 0.035, girl ? -0.6 : -0.35), HAIR, { bone: hatBone }));
  if (girl) {
    // Loose hair down the back.
    out.push(part(loft([[4.25, 0.1, 0.05, 0, -0.42], [4.5, 0.24, 0.1, 0, -0.38], [4.95, 0.31, 0.15, 0, -0.28], [5.4, 0.34, 0.2, 0, -0.2], [5.7, 0.25, 0.15, 0, -0.17]], S(12, 6, 3, 2), S(18, 8, 4, 3), { fold: (a) => 1 + (L ? 0 : 0.05 * Math.sin(a * 12)) }), HAIR, { bone: hatBone }));
    if (L < 3) for (const s of [-1, 1]) out.push(part(ell(0.2, 0.13, 0.07, 0, 0, 0, S(10, 5, 3), S(6, 4, 3)).rotateZ(s * 0.35).translate(s * 0.19, 5.9, -0.12), BAND, { bone: hatBone, mask: CHILD.bow }));
  }
  const hy = 5.63, c1 = S(28, 14, 6, 5);
  const straw = turned([[0.36, 0], [0.66, 0.05], [0.68, 0.07], [0.66, 0.08], [0.4, 0.04], [0.37, 0.24], [0.26, 0.31], [0, 0.32]], c1, 0, hy, 0.0, 1.08).translate(0, -hy, 0).rotateX(-0.16).translate(0, hy, 0);
  out.push(part(straw, STRAW, { bone: hatBone, mask: CHILD.straw }));
  if (L < 3) out.push(part(turned([[0.405, 0.045], [0.392, 0.14]], c1, 0, hy, 0, 1.08).translate(0, -hy, 0).rotateX(-0.16).translate(0, hy, 0), BAND, { bone: hatBone, mask: CHILD.straw }));
  if (!girl && L < 3) {
    out.push(part(ell(0.42, 0.14, 0.47, 0, hy + 0.13, 0, S(18, 9, 4), S(8, 4, 3)), HAT, { bone: hatBone, mask: CHILD.cap }));
    out.push(part(ell(0.23, 0.02, 0.16, 0, 0, 0, S(12, 6, 4), 4).rotateX(0.3).translate(0, hy + 0.01, 0.46), HAT, { bone: hatBone, mask: CHILD.cap, shade: 0.8 }));
  }
  // A penny balloon on a string.
  const h = handAt(1, px, BALLOON_ARM);
  if (L < 2) out.push(part(rod(0.009, 3.6, h.x, h.y - 0.1, h.z, 3), LINEN, { mask: CHILD.balloon }));
  out.push(part(turned([[0, 0], [0.05, 0.04], [0.36, 0.42], [0.5, 0.8], [0.4, 1.14], [0.2, 1.28], [0, 1.31]], S(20, 10, 5, 4), h.x, h.y + 3.45, h.z, 1), HAT, { mask: CHILD.balloon }));
  return out;
}

/** Set the head (and all it wears) down on the shoulders, a little larger. */
function setHead(g: THREE.BufferGeometry, k: number, down: number) {
  const p = g.attributes.position, b = g.attributes.aBone;
  for (let i = 0; i < p.count; i++) {
    if (b.getX(i) !== HEAD) continue;
    const w = b.getY(i), q = 1 + (k - 1) * w;
    p.setXYZ(i, p.getX(i) * q, 4.98 + (p.getY(i) - 4.98) * q - down * w, p.getZ(i) * q);
  }
  return g;
}

export type FigureKind = 'man' | 'woman' | 'boy' | 'girl';
/** Build one figure at a detail level. Seated figures still need `bakeFigure` to bend them. */
export function figure(kind: FigureKind, level: number, seated = false): THREE.BufferGeometry {
  L = level;
  const parts = kind === 'man' ? man(seated) : kind === 'woman' ? woman(seated) : child(kind === 'girl');
  L = 0;
  const g = mergeGeometries(parts)!;
  return kind === 'man' ? setHead(g, 1.08, 0.075) : kind === 'woman' ? setHead(g, 1.09, 0.115) : setHead(g, 1, 0.08);
}

// --- Choosing who someone is ---------------------------------------------------------

export interface Dress {
  kind: FigureKind;
  /** sRGB hex numbers: top, bottom, skin, hair, hat, band. */
  colors: number[];
  /** Bits of MAN, WOMAN or CHILD. */
  show: number;
  /** Atlas columns, and cloth pattern (0 plain, 1 pinstripe, 2 check, 3 herringbone). */
  face: number; front: number; pattern: number;
  /** -1 slight to 1 stout. */
  build: number;
  scale: number;
}

const hex = (s: string) => parseInt(s.slice(1), 16);
const SUITS = ['#23252c', '#2b2d33', '#33302c', '#45413b', '#54493b', '#2c3547', '#6a6353', '#7c776c', '#8a7c62', '#cfc6b0', '#ddd5c1', '#4a4b50', '#3b2f28'].map(hex);
const LIGHT_TROUSERS = ['#d9d2bf', '#e6e0d0', '#bdb49c', '#8d8878'].map(hex);
const SKIRTS = ['#22222a', '#2c3042', '#e6e0d1', '#d3ccba', '#52453a', '#3f4f63', '#ece7db', '#5c5347', '#8b8577', '#6b3f42', '#4d5b4a', '#b9a88a'].map(hex);
const WAISTS = ['#f0ece1', '#f0ece1', '#ece6d8', '#e9e6e2', '#dfe4e8', '#e8d5cf', '#d9dfd0', '#e6dcb8'].map(hex);
const GOWNS = ['#ebe5d6', '#c9d2da', '#d8bfc0', '#7f8a99', '#b7a9c0', '#9fae98', '#3a3a44', '#dccfae'].map(hex);
// Mostly the fair and olive complexions of 1906 Brooklyn, sun-reddened, with darker ones among them.
const SKINS = ['#e6c3aa', '#deb69c', '#d8ac91', '#ebcdb8', '#d2a488', '#c99a7c', '#dfbaa4', '#b98a6c', '#a0745a', '#7d5a46', '#5f4435'].map(hex);
const HAIRS = ['#1b1512', '#2a1d15', '#3d2a1c', '#54381f', '#6e4b2a', '#8a6845', '#a38a66', '#6b3a22'].map(hex);
const GREYS = ['#8d8880', '#b9b4aa', '#6c6863'].map(hex);
const STRAWS = ['#e0d2a6', '#d6c48f', '#e8dfc2', '#c9b684'].map(hex);
const FELTS = ['#1d1b1c', '#2c241f', '#4b4640', '#6b5d4a'].map(hex);
const RIBBONS = ['#16171d', '#1c2748', '#5a1a20', '#2d3a2c', '#3a2a20'].map(hex);
const FLOWERS = ['#b4545e', '#c98a94', '#8d6b9a', '#e3d9c4', '#c4a24a', '#6f86a8'].map(hex);

export function dress(kind: FigureKind, r: () => number): Dress {
  const pick = <T,>(a: T[]) => a[Math.min(a.length - 1, Math.floor(r() * a.length))];
  const skinTone = SKINS[Math.min(SKINS.length - 1, Math.floor(Math.pow(r(), 1.5) * SKINS.length))];
  const dark = SKINS.indexOf(skinTone) >= 8;
  const old = r() < 0.16;
  const hair = old ? pick(GREYS) : dark ? HAIRS[0] : pick(HAIRS);
  const build = Math.max(-1, Math.min(1, (r() + r() + r() - 1.5) * 1.1 + (old ? 0.25 : 0)));
  if (kind === 'man') {
    const suit = pick(SUITS), h = r();
    const hat = h < 0.5 ? MAN.boater : h < 0.72 ? MAN.derby : h < 0.86 ? MAN.cap : MAN.panama;
    const f = r();
    const whiskers = f < (old ? 0.35 : 0.04) ? MAN.beard : f < 0.5 ? MAN.moustache : 0;
    const shirtsleeves = r() < 0.1;
    return {
      kind, build, pattern: r() < 0.5 ? 0 : 1 + Math.floor(r() * 3),
      colors: [shirtsleeves ? hex('#e9e4d8') : suit, shirtsleeves ? pick(SUITS) : r() < 0.18 ? pick(LIGHT_TROUSERS) : suit, skinTone, hair,
        hat === MAN.boater ? pick(STRAWS) : hat === MAN.panama ? (r() < 0.6 ? hex('#e2d9c0') : pick(FELTS)) : hat === MAN.cap ? pick(SUITS) : pick(FELTS), pick(RIBBONS)],
      show: hat | whiskers | (r() < (old ? 0.45 : 0.1) ? MAN.cane : 0),
      face: old ? 3 : Math.floor(r() * 3), front: shirtsleeves ? 3 : Math.floor(r() * 3), scale: 0.95 + r() * 0.11,
    };
  }
  if (kind === 'woman') {
    const h = r(), hat = h < 0.48 ? WOMAN.flowers : h < 0.76 ? WOMAN.sailor : WOMAN.plume;
    const gown = r() < 0.3, g = pick(GOWNS);
    return {
      kind, build, pattern: r() < 0.75 ? 0 : 1 + Math.floor(r() * 2),
      colors: [gown ? g : pick(WAISTS), gown ? g : pick(SKIRTS), skinTone, hair, hat === WOMAN.plume ? pick([...FELTS, ...GOWNS]) : pick(STRAWS), hat === WOMAN.sailor ? pick(RIBBONS) : pick(FLOWERS)],
      show: hat | (r() < 0.2 ? WOMAN.parasol : 0) | (r() < 0.35 ? WOMAN.bag : 0),
      face: 4 + (old ? 2 : Math.floor(r() * 2)), front: 4 + Math.floor(r() * 3), scale: 0.885 + r() * 0.09,
    };
  }
  const balloon = r() < 0.14;
  const second = r() < 0.6;
  const navy = hex('#1f2b4c');
  return {
    kind, build: build * 0.4, pattern: 0,
    colors: kind === 'boy'
      ? [second ? hex('#ece8dc') : navy, second && r() < 0.6 ? hex('#e4dfd0') : navy, skinTone, HAIRS[Math.floor(r() * 7)], balloon ? pick([0xa8323a, 0x2f5f94, 0xd09a30]) : pick(SUITS), navy]
      : [second ? hex('#f0ece2') : pick([0xd9e0e6, 0xe9d3d0, 0xe8dfc2]), navy, skinTone, HAIRS[Math.floor(r() * 7)], balloon ? pick([0xa8323a, 0x2f5f94, 0xd09a30]) : pick(STRAWS), pick([0x8fa9c6, 0xc98a94, 0x27325a, 0xb04a50])],
    // A cap shares its colour with the balloon, so balloon children wear straw.
    show: (balloon ? CHILD.balloon | CHILD.straw : r() < 0.6 ? CHILD.straw : CHILD.cap),
    face: 7, front: kind === 'boy' ? 7 : 4, scale: 0.55 + r() * 0.2,
  };
}

/** A clothing colour from a model file ('#24221f'), applied to coat and trousers or to the skirt. */
export function wear(d: Dress, suit: string) {
  d.colors[1] = hex(suit);
  if (d.kind === 'man') { d.colors[0] = hex(suit); d.front %= 3; }
  else d.colors[0] = WAISTS[0];
}

// --- The painted atlas ------------------------------------------------------------------

const COLS = 8, ROWS = 2;
/** Area of the coat front the garment cells cover: x from -0.85 to 0.85, y from 2.3 to 5. */
const FRONT = { w: 1.7, y0: 2.3, h: 2.7 };

function paintAtlas(cell: number, anisotropy: number) {
  const cv = document.createElement('canvas');
  cv.width = cell * COLS; cv.height = cell * ROWS;
  const g = cv.getContext('2d')!;
  const at = (col: number, row: number, draw: () => void) => {
    g.save();
    g.beginPath(); g.rect(col * cell, row * cell, cell, cell); g.clip();
    g.translate(col * cell, row * cell); g.scale(cell, cell);
    g.lineCap = g.lineJoin = 'round';
    draw();
    g.restore();
  };
  const blob = (x: number, y: number, rx: number, ry: number, color: string, a: number) => {
    g.save();
    g.translate(x, y); g.scale(rx, ry);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    gr.addColorStop(0, color); gr.addColorStop(1, color.slice(0, 7) + '00');
    g.globalAlpha = a; g.fillStyle = gr;
    g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill();
    g.restore();
  };
  const line = (pts: number[], color: string, w: number, a = 1) => {
    g.globalAlpha = a; g.strokeStyle = color; g.lineWidth = w;
    g.beginPath(); g.moveTo(pts[0], pts[1]);
    if (pts.length === 6) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
    else for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.stroke(); g.globalAlpha = 1;
  };
  const poly = (pts: number[], color: string, a = 1) => {
    g.globalAlpha = a; g.fillStyle = color; g.beginPath(); g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
    g.closePath(); g.fill(); g.globalAlpha = 1;
  };

  // Faces: cell x is 1.25 head widths, y the head's height, chin at the bottom.
  const faces = [
    { iris: '#5a3c22', brow: '#2a1c12', lip: '#a4584a', age: 0, w: false },
    { iris: '#4d6478', brow: '#4a3220', lip: '#ad6252', age: 0.2, w: false },
    { iris: '#3b2a1c', brow: '#1c1410', lip: '#9a5244', age: 0.45, w: false, stubble: true },
    { iris: '#566a5c', brow: '#77706a', lip: '#a06054', age: 1, w: false },
    { iris: '#4b3320', brow: '#3a281a', lip: '#b04f4c', age: 0, w: true },
    { iris: '#4f6b84', brow: '#5a4128', lip: '#b85a56', age: 0, w: true },
    { iris: '#5b5a48', brow: '#6c625a', lip: '#a85a54', age: 0.9, w: true },
    { iris: '#4a3626', brow: '#5a4430', lip: '#b8605a', age: 0, w: true, child: true },
  ];
  faces.forEach((f, i) => at(i, 0, () => {
    const child = 'child' in f, ey = 0.495;
    // Sun and sea air: colour in the cheeks and nose, shade in the sockets and under the jaw.
    for (const s of [-1, 1]) {
      blob(0.5 + s * 0.2, 0.64, 0.13, 0.1, '#c4503c', f.w ? 0.34 : 0.26);
      blob(0.5 + s * 0.155, ey - 0.005, 0.12, 0.065, '#5a2f20', 0.3);
    }
    blob(0.5, 0.67, 0.07, 0.05, '#c0503a', 0.25);
    blob(0.5, 0.705, 0.075, 0.02, '#4a2015', 0.4);
    blob(0.5, 0.99, 0.35, 0.07, '#4a2a1c', 0.4);
    if ('stubble' in f) { blob(0.5, 0.87, 0.3, 0.17, '#2c2622', 0.32); blob(0.5, 0.75, 0.15, 0.035, '#2c2622', 0.3); }
    for (const s of [-1, 1]) {
      const x = 0.5 + s * 0.155, w = child ? 0.066 : 0.058, h = child ? 0.03 : 0.021;
      // The eye: white, iris, pupil, a glint, then lids drawn over the edges.
      g.save();
      g.beginPath(); g.moveTo(x - w, ey + 0.004); g.quadraticCurveTo(x, ey - h * 2, x + w, ey + 0.002); g.quadraticCurveTo(x, ey + h * 1.7, x - w, ey + 0.004); g.clip();
      g.fillStyle = '#d9cec2'; g.fillRect(x - w, ey - 0.06, w * 2, 0.12);
      g.fillStyle = f.iris; g.beginPath(); g.ellipse(x, ey - 0.002, 0.0265, 0.023, 0, 0, 7); g.fill();
      g.fillStyle = '#0c0808'; g.beginPath(); g.ellipse(x, ey - 0.002, 0.012, 0.0105, 0, 0, 7); g.fill();
      g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x + 0.008, ey - 0.009, 0.005, 0.0045, 0, 0, 7); g.fill();
      g.fillStyle = '#2a1810'; g.globalAlpha = 0.35; g.fillRect(x - w, ey - h * 2, w * 2, h * 1.25);
      g.restore(); g.globalAlpha = 1;
      line([x - w, ey + 0.004, x, ey - h * 2, x + w, ey + 0.002], '#22130d', f.w ? 0.013 : 0.01, 0.9);
      line([x - w * 0.8, ey + 0.01, x, ey + h * 1.75, x + w * 0.9, ey + 0.006], '#6a3a28', 0.006, 0.5);
      line([x - w, ey - 0.018, x, ey - h * 2 - 0.022, x + w, ey - 0.016], '#6a3a28', 0.007, 0.5);
      // Brow: strokes, thicker toward the nose.
      const by = ey - (f.w ? 0.088 : 0.078);
      for (let k = 0; k < 14; k++) {
        const t = k / 13, bx = x - s * 0.058 + s * t * 0.128;
        const yy = by - Math.sin(t * 2.2) * 0.018 + t * 0.014;
        line([bx, yy + 0.008, bx + s * 0.014, yy - 0.006], f.brow, (f.w ? 0.009 : 0.014) * (1 - t * 0.5), 0.7);
      }
      // Nostril, and the lines that come with age.
      blob(0.5 + s * 0.036, 0.692, 0.019, 0.01, '#3a140c', 0.75);
      line([0.5 + s * 0.085, 0.67, 0.5 + s * 0.13, 0.73, 0.5 + s * 0.125, 0.8], '#6a3a2a', 0.009, 0.12 + 0.35 * f.age);
      if (f.age > 0.4) {
        line([x - w, ey + 0.045, x, ey + 0.066, x + w, ey + 0.04], '#6a3a2a', 0.007, 0.35 * f.age);
        for (const q of [-0.012, 0.004, 0.02]) line([x + s * 0.07, ey + q * 0.5, x + s * 0.1, ey + q * 1.6], '#6a3a2a', 0.004, 0.4 * f.age);
        line([0.36, 0.33 + s * 0.017, 0.5, 0.32 + s * 0.017, 0.64, 0.33 + s * 0.017], '#7a4a36', 0.005, 0.35 * f.age);
      }
    }
    // Mouth: upper lip darker, a shadowed parting, a lit lower lip.
    const mw = child ? 0.07 : 0.09, my = 0.797;
    g.globalAlpha = f.w ? 0.8 : 0.55; g.fillStyle = f.lip;
    g.beginPath(); g.moveTo(0.5 - mw, my); g.quadraticCurveTo(0.45, my - 0.03, 0.5, my - 0.018); g.quadraticCurveTo(0.55, my - 0.03, 0.5 + mw, my); g.quadraticCurveTo(0.5, my + 0.055, 0.5 - mw, my); g.fill();
    g.globalAlpha = 1;
    line([0.5 - mw, my - 0.001, 0.5, my + 0.008, 0.5 + mw, my - 0.001], '#4a1812', 0.007, 0.85);
    blob(0.5, my + 0.018, 0.045, 0.01, '#ffd8c8', 0.25);
    blob(0.5, my + 0.047, 0.07, 0.016, '#5a2a1c', 0.3);
  }));

  // Coat fronts. Cell coordinates are feet on the figure, mapped below.
  const X = (x: number) => x / FRONT.w + 0.5, Y = (y: number) => 1 - (y - FRONT.y0) / FRONT.h;
  const pts = (...q: number[]) => q.map((v, i) => (i % 2 ? Y(v) : X(v)));
  const ft = 1 / FRONT.w;
  const button = (x: number, y: number, color: string, r = 0.022) => {
    blob(X(x) + 0.004, Y(y) + 0.005, 0.02, 0.016, '#000000', 0.45);
    g.fillStyle = color; g.beginPath(); g.ellipse(X(x), Y(y), r * ft, r * ft * 0.63, 0, 0, 7); g.fill();
  };
  const ties = ['#4d1c24', '#1d2436', '#2f3a30'];
  for (let i = 0; i < 4; i++) at(i, 1, () => {
    const low = [3.85, 4.12, 3.35, 3.3][i], half = [0.24, 0.2, 0.27, 0.42][i];
    if (i === 3) {
      // Shirtsleeves: a dark waistcoat over the shirt.
      poly(pts(-0.62, 3.0, -0.62, 4.1, -0.4, 4.45, -0.3, 4.95, -0.12, 4.9, 0, 4.05, 0.12, 4.9, 0.3, 4.95, 0.4, 4.45, 0.62, 4.1, 0.62, 3.0, 0.1, 2.9, 0, 3.02, -0.1, 2.9), '#2c2a2c');
      poly(pts(-0.7, 2.3, -0.7, 3.0, -0.1, 2.9, 0.1, 2.9, 0.7, 3.0, 0.7, 2.3), '#1f1e22', 0.92);
      line(pts(0, 4.05, 0, 3.0), '#000000', 0.006, 0.6);
      for (let k = 0; k < 5; k++) button(0.03, 3.95 - k * 0.2, '#6a625a');
      line(pts(-0.36, 3.55, -0.2, 3.38, 0.02, 3.55), '#d2a53c', 0.012);
    } else {
      // The opening of the coat: shirt, waistcoat below it, then the lapels over both.
      poly(pts(-half, 4.95, 0, low, half, 4.95), '#ebe6da');
      if (i !== 1) {
        poly(pts(-half, 4.62, 0, low, half, 4.62, 0, i === 0 ? 4.3 : 4.2), i === 2 ? '#d8d0bc' : '#26262b');
        for (let k = 0; k < 4 - i; k++) button(0, (i === 0 ? 4.22 : 4.1) - k * 0.15, i === 2 ? '#f3eee0' : '#5a5550', 0.016);
        if (i === 2) line(pts(-0.14, 3.95, 0, 3.72, 0.12, 3.92), '#d2a53c', 0.012);
      }
      // Lapels: lit edge, shadow beneath, notch.
      for (const s of [-1, 1]) {
        const lap = pts(s * half * 0.95, 4.98, s * (half + 0.17), 4.6, s * (half + 0.09), 4.55, s * (half + 0.18), 4.48, s * 0.02, low);
        line([lap[2] + s * 0.008, lap[3], lap[6] + s * 0.012, lap[7] + 0.004, lap[8] + s * 0.012, lap[9] + 0.008], '#000000', 0.02, 0.32);
        line(lap, '#000000', 0.006, 0.6);
        line([lap[0] + s * 0.012, lap[1], lap[8] + s * 0.02, lap[9] - 0.02], '#ffffff', 0.008, 0.13);
        // Pocket flap and breast pocket.
        line(pts(s * 0.22, 3.02, s * 0.53, 3.05), '#000000', 0.012, 0.5);
        line(pts(s * 0.22, 3.02, s * 0.22, 2.9, s * 0.53, 2.93, s * 0.53, 3.05), '#000000', 0.005, 0.35);
      }
      line(pts(0.24, 4.18, 0.45, 4.22), '#000000', 0.01, 0.45);
      if (i === 1) poly(pts(0.28, 4.2, 0.31, 4.33, 0.35, 4.24, 0.4, 4.33, 0.42, 4.22), '#efeadf');
      // Front edge falling open below the last button.
      line(pts(0.02, low, 0.02, 3.0, 0.1, 2.3), '#000000', 0.009, 0.65);
      poly(pts(0.02, 2.95, 0.11, 2.3, -0.11, 2.3), '#000000', 0.55);
      for (let k = 0; k < 3; k++) button(-0.05, low - 0.08 - k * (low - 3.05) / 3, '#15120f', 0.026);
    }
    // Tie: four-in-hand, or a bow.
    if (i === 1 || i === 3) {
      const c = i === 1 ? '#22253a' : '#5a1c22';
      poly(pts(0, 4.9, -0.17, 4.98, -0.17, 4.8), c); poly(pts(0, 4.9, 0.17, 4.98, 0.17, 4.8), c);
      g.fillStyle = '#0d0d14'; g.beginPath(); g.ellipse(X(0), Y(4.89), 0.02, 0.016, 0, 0, 7); g.fill();
    } else {
      poly(pts(-0.045, 4.97, 0.045, 4.97, 0.03, 4.82, 0.075, 4.35, 0, 4.2, -0.075, 4.35, -0.03, 4.82), ties[i]);
      line(pts(-0.05, 4.82, 0.05, 4.82), '#000000', 0.008, 0.5);
      button(0, 4.6, '#e9dcae', 0.013);
    }
  });
  // Shirtwaists and bodices.
  for (let i = 4; i < 7; i++) at(i, 1, () => {
    if (i === 4) {
      // Lace yoke with insertion bands.
      for (let k = 0; k < 9; k++) {
        const y = 4.82 - k * 0.055, w = 0.14 + k * 0.034;
        for (let d = 0; d <= 16; d++) blob(X(-w + (2 * w * d) / 16), Y(y), 0.011, 0.008, k % 2 ? '#8a7f6c' : '#ffffff', 0.5);
      }
      line(pts(-0.44, 4.5, 0, 4.22, 0.44, 4.5), '#8a7f6c', 0.012, 0.55);
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) line(pts(s * (0.09 + k * 0.08), 4.27 + k * 0.04, s * (0.05 + k * 0.05), 3.55), '#5a5244', 0.005, 0.35);
    } else if (i === 5) {
      // Pin-tucks, a buttoned placket and a narrow tie.
      for (let k = -6; k <= 6; k++) if (k) line(pts(k * 0.055, 4.72 - Math.abs(k) * 0.02, k * 0.04, 3.58), '#5a5244', 0.0045, 0.38);
      line(pts(-0.035, 4.8, -0.035, 3.55), '#5a5244', 0.006, 0.5); line(pts(0.035, 4.8, 0.035, 3.55), '#5a5244', 0.006, 0.5);
      for (let k = 0; k < 6; k++) button(0, 4.62 - k * 0.18, '#cfc6b2', 0.014);
      poly(pts(-0.03, 4.88, 0.03, 4.88, 0.055, 4.1, 0, 4.02, -0.055, 4.1), '#1f2030');
      poly(pts(0, 4.86, -0.12, 4.93, -0.12, 4.8), '#1f2030'); poly(pts(0, 4.86, 0.12, 4.93, 0.12, 4.8), '#1f2030');
    } else {
      // Crossed bodice edged in ruffles, a brooch at the throat.
      for (const s of [-1, 1]) {
        for (let k = 0; k < 22; k++) { const t = k / 21; blob(X(s * (0.36 - 0.36 * t)), Y(4.68 - 1.05 * t), 0.022, 0.013, k % 2 ? '#ffffff' : '#6a6052', 0.5); }
        for (let k = 1; k < 4; k++) line(pts(s * (0.36 + k * 0.03), 4.55 - k * 0.08, s * 0.05 * k, 3.6), '#4a4238', 0.006, 0.3);
      }
      button(0, 4.84, '#c9a24a', 0.034); button(0, 4.84, '#e8e0d0', 0.018);
    }
  });
  at(7, 1, () => {
    // Sailor suit: striped collar in a V, vest, silk knot.
    poly(pts(-0.2, 4.85, 0, 4.12, 0.2, 4.85), '#e9e4d6');
    for (let k = 0; k < 5; k++) line(pts(-0.16 + k * 0.03, 4.75 - k * 0.12, 0.16 - k * 0.03, 4.75 - k * 0.12), '#26345c', 0.007, 0.8);
    for (const s of [-1, 1]) {
      poly(pts(s * 0.2, 4.9, s * 0.4, 4.6, 0, 4.05), '#26345c');
      line(pts(s * 0.35, 4.61, 0, 4.12), '#ece7da', 0.006, 0.9);
      line(pts(s * 0.32, 4.64, 0, 4.17), '#ece7da', 0.004, 0.9);
      poly(pts(0, 4.1, s * 0.09, 3.72, s * 0.02, 3.74), '#1a1a22');
    }
    button(0, 4.08, '#1a1a22', 0.05);
  });

  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.premultiplyAlpha = true;
  t.anisotropy = anisotropy;
  return t;
}

// --- Bending the joints --------------------------------------------------------------------

function rot(p: THREE.Vector3, axis: 0 | 1 | 2, a: number, ox: number, oy: number, oz: number) {
  const c = Math.cos(a), s = Math.sin(a), x = p.x - ox, y = p.y - oy, z = p.z - oz;
  if (axis === 0) { p.y = oy + y * c - z * s; p.z = oz + y * s + z * c; }
  else if (axis === 1) { p.x = ox + x * c + z * s; p.z = oz - x * s + z * c; }
  else { p.x = ox + x * c - y * s; p.y = oy + x * s + y * c; }
}
function bendArm(p: THREE.Vector3, s: number, px: number, a: Arm, elbow: number, dir = false) {
  const o = dir ? 0 : 1;
  rot(p, 0, -a[3] * elbow, 0, ELBOW * o, 0);
  rot(p, 1, -s * a[2], s * px * o, 0, 0);
  rot(p, 0, -a[0], 0, SHOULDER * o, 0);
  rot(p, 2, s * a[1], s * (px - 0.1) * o, SHOULDER * o, 0);
}

/** The same joints in GLSL, plus walking, breathing and looking about. */
const POSE = /* glsl */`
attribute vec4 aBone;
attribute vec4 aMat;
attribute vec4 aWalk; // phase, stride 0..1, seed, shown parts
attribute vec4 aArmL;
attribute vec4 aArmR;
attribute vec4 aBody; // head turn, build, atlas + pattern, lean
uniform float uFigTime;
void figX( inout vec3 p, inout vec3 n, float a, float y ) {
  float c = cos( a ), s = sin( a );
  p.y -= y;
  p.yz = vec2( p.y * c - p.z * s, p.y * s + p.z * c );
  p.y += y;
  n.yz = vec2( n.y * c - n.z * s, n.y * s + n.z * c );
}
void figY( inout vec3 p, inout vec3 n, float a, float x ) {
  float c = cos( a ), s = sin( a );
  p.x -= x;
  p.xz = vec2( p.x * c + p.z * s, p.z * c - p.x * s );
  p.x += x;
  n.xz = vec2( n.x * c + n.z * s, n.z * c - n.x * s );
}
float figTri( float a ) { return sin( a ) - sin( 3.0 * a ) / 9.0; }
void figurePose( inout vec3 p, inout vec3 n ) {
  int chain = int( aBone.x + 0.5 );
  if ( chain == 0 ) return;
  int mask = int( aMat.z + 0.5 );
  if ( mask != 0 && ( mask & int( aWalk.w + 0.5 ) ) == 0 ) { p = vec3( 0.0, 3.0, 0.0 ); return; }
  float amp = aWalk.y, seed = aWalk.z, idle = 1.0 - amp;
  float t = uFigTime;
  float rest_y = p.y;
  float stride = 0.4 * amp;
  // Stout or slight, mostly round the middle.
  if ( chain != ${HEAD} ) {
    float mid = exp( - pow( ( p.y - 3.5 ) / 0.75, 2.0 ) );
    float k = 1.0 + aBody.y * ( chain == ${BODY} || chain == ${SKIRT} ? 0.05 + 0.13 * mid : 0.07 );
    float front = p.z > 0.0 ? 1.0 + aBody.y * 0.1 * mid : 1.0;
    if ( chain == ${ARM_L} || chain == ${ARM_R} ) p.x *= 1.0 + aBody.y * 0.05; else p.x *= k;
    p.z *= k * front;
  }
  // Coat skirts swing clear of the striding legs.
  if ( chain == ${BODY} ) p.z *= 1.0 + 0.38 * amp * smoothstep( 3.1, 2.35, p.y ) * abs( figTri( aWalk.x ) );
  if ( chain <= ${LEG_R} ) {
    float side = chain == ${LEG_L} ? 0.0 : 3.14159265;
    float ph = aWalk.x + side, sp = sin( ph );
    float hip = stride * figTri( ph );
    float knee = amp * ( 0.08 + 0.86 * pow( max( 0.0, cos( ph + 0.4 ) ), 1.6 ) );
    // Standing, the weight rests on one leg and the other knee is easy.
    float easy = step( 0.5, chain == ${LEG_L} ? seed : 1.0 - seed ) * idle;
    hip += 0.13 * easy; knee += 0.24 * easy;
    float pitch = amp * ( sp < 0.0 ? 0.62 : -0.26 ) * sp * sp * sp * sp;
    figX( p, n, ( pitch + hip - knee ) * aBone.w, ${ANKLE.toFixed(2)} );
    figX( p, n, knee * aBone.z, ${KNEE.toFixed(2)} );
    figX( p, n, - hip * aBone.y, ${HIP.toFixed(2)} );
  } else if ( chain == ${SKIRT} ) {
    // The leading knee presses the skirt forward; the hem follows and swings.
    float w = aBone.y;
    float s = figTri( aWalk.x );
    p.z += amp * w * ( - clamp( p.x * 1.6, -1.0, 1.0 ) * s * 0.55 + ( p.z > 0.0 ? 0.1 : -0.14 ) * abs( s ) );
    p.x += w * w * ( amp * 0.06 * sin( aWalk.x + 0.8 ) + 0.015 * sin( t * 0.9 + seed * 40.0 ) );
  } else if ( chain == ${ARM_L} || chain == ${ARM_R} ) {
    float s = chain == ${ARM_L} ? -1.0 : 1.0;
    vec4 a = chain == ${ARM_L} ? aArmL : aArmR;
    // A bent arm is busy, and so is a straight one on a stick.
    float loose = ( 1.0 - smoothstep( 0.5, 0.9, a.w ) ) * step( 0.05, a.w );
    float sw = s * figTri( aWalk.x ) * amp * ( 0.05 + 0.32 * loose );
    a.x += sw; // against the leg on the same side
    a.w += loose * amp * ( 0.18 + max( 0.0, sw ) * 0.6 );
    // Someone talking moves the hand.
    float talk = step( 1.38, a.w ) * step( a.w, 1.42 ) * smoothstep( -0.2, 0.5, sin( t * 0.35 + seed * 50.0 ) );
    a.w += 0.3 * talk * sin( t * 3.1 + seed * 30.0 );
    a.z += 0.2 * talk * sin( t * 2.3 + seed * 20.0 );
    a.x += 0.015 * sin( t * 1.1 + seed * 60.0 );
    float px = aBone.w * ( 1.0 + aBody.y * 0.05 );
    figX( p, n, - a.w * aBone.z, ${ELBOW.toFixed(2)} );
    figY( p, n, - s * a.z, s * px );
    figX( p, n, - a.x, ${SHOULDER.toFixed(2)} );
    float c = cos( s * a.y ), q = sin( s * a.y ), ox = s * ( px - 0.1 );
    p.xy -= vec2( ox, ${SHOULDER.toFixed(2)} );
    p.xy = vec2( p.x * c - p.y * q, p.x * q + p.y * c ) + vec2( ox, ${SHOULDER.toFixed(2)} );
    n.xy = vec2( n.x * c - n.y * q, n.x * q + n.y * c );
  } else if ( chain == ${HEAD} ) {
    float look = aBody.x + ( 0.12 + 0.3 * idle ) * sin( t * 0.31 + seed * 90.0 ) * sin( t * 0.17 + seed * 37.0 );
    float nod = 0.04 + 0.06 * sin( t * 0.43 + seed * 70.0 ) * idle;
    figX( p, n, nod * aBone.y, ${NECK.toFixed(2)} );
    figY( p, n, look * aBone.y, 0.0 );
  }
  // Shoulders turn against the hips, the trunk leans into the walk and breathes.
  float high = smoothstep( 2.7, 4.4, chain == ${ARM_L} || chain == ${ARM_R} ? 4.6 : rest_y );
  if ( chain > ${LEG_R} && chain != ${SKIRT} ) {
    figY( p, n, ( chain == ${HEAD} ? 0.02 : 0.1 ) * amp * figTri( aWalk.x ) * high, 0.0 );
    figX( p, n, ( aBody.w + 0.035 * amp ) * high, 3.0 );
    if ( chain == ${BODY} && p.z > 0.0 ) p.z += 0.012 * sin( t * 1.7 + seed * 80.0 ) * high;
  }
  // Rise and fall over the standing leg; a slow shift of weight when still.
  float drop = stride * figTri( aWalk.x );
  p.y -= 2.7 * ( 1.0 - cos( drop ) ) * 0.8;
  p.x += ( 0.035 * idle * ( seed > 0.5 ? 1.0 : -1.0 ) + 0.03 * idle * sin( t * 0.37 + seed * 55.0 ) ) * smoothstep( 0.2, 3.0, rest_y ) + 0.04 * amp * sin( aWalk.x ) * step( 0.5, rest_y );
}
`;

/** Clock that drives breathing and glances. */
export const figureTime = { value: 0 };

/** What the fragment shader needs: colour, painted detail, cloth. */
const VARYINGS = /* glsl */`
varying vec3 vFigCol;
varying vec3 vFigPaint; // atlas uv, amount
varying vec4 vFigCloth; // cloth uv (ft), pattern, roughness
varying vec3 vFigW;
`;

const SHADE = /* glsl */`
uniform sampler2D uFigAtlas;
uniform float uGlow;
uniform vec3 uGlowColor;
uniform sampler2D uGlowMap;
uniform vec4 uGlowBox;
float figHash( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float figNoise( vec2 p ) {
  vec2 i = floor( p ), f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix( mix( figHash( i ), figHash( i + vec2( 1, 0 ) ), f.x ), mix( figHash( i + vec2( 0, 1 ) ), figHash( i + 1.0 ), f.x ), f.y );
}
`;
const ALBEDO = /* glsl */`
float figH = 0.0;
{
  diffuseColor.rgb *= vFigCol;
  vec2 uv = vFigCloth.xy;
  float px = max( length( fwidth( uv ) ), 1e-4 );
  float pat = vFigCloth.z;
  if ( pat < 4.5 && px < 0.12 ) {
    // Cloth: weave up close, stripes and checks a little further, creases on top.
    float weave = sin( uv.x * 420.0 ) * sin( uv.y * 420.0 ) * ( 1.0 - smoothstep( 0.002, 0.006, px ) );
    float k = 1.0 + 0.07 * weave;
    float far = 1.0 - smoothstep( 0.012, 0.04, px );
    vec2 q = abs( fract( uv / 0.085 ) - 0.5 ) * 0.085;
    float w = max( px, 0.004 );
    if ( pat > 0.5 && pat < 1.5 ) k += 0.4 * far * ( 1.0 - smoothstep( 0.0, w, q.x ) );
    else if ( pat > 1.5 && pat < 2.5 ) k += 0.22 * far * ( ( 1.0 - smoothstep( 0.0, w * 1.5, q.x ) ) + ( 1.0 - smoothstep( 0.0, w * 1.5, q.y ) ) );
    else if ( pat > 2.5 && pat < 3.5 ) k += 0.16 * ( 1.0 - smoothstep( 0.006, 0.018, px ) ) * sin( ( uv.y + abs( fract( uv.x / 0.12 ) - 0.5 ) * 0.12 ) * 330.0 );
    // Plaited straw.
    else if ( pat > 3.5 ) k = 1.0 - 0.24 * ( 1.0 - smoothstep( 0.008, 0.03, px ) ) * ( 0.5 + 0.5 * sin( uv.x * 150.0 + sin( uv.y * 150.0 ) * 1.5 ) );
    diffuseColor.rgb *= k;
    if ( pat < 3.5 ) figH = ( figNoise( vec2( uv.x * 4.0 + sin( uv.y * 2.0 ) * 0.5, uv.y * 1.5 ) ) + 0.4 * figNoise( vec2( uv.x * 9.0, uv.y * 4.0 + uv.x ) ) ) * ( 1.0 - smoothstep( 0.02, 0.07, px ) );
  }
  vec4 paint = texture2D( uFigAtlas, vFigPaint.xy ) * clamp( vFigPaint.z, 0.0, 1.0 );
  diffuseColor.rgb = diffuseColor.rgb * ( 1.0 - paint.a ) + paint.rgb;
}
`;
const CREASE = /* glsl */`
{
  vec3 pos = - vViewPosition;
  vec3 dpx = dFdx( pos ), dpy = dFdy( pos );
  vec3 r1 = cross( dpy, normal ), r2 = cross( normal, dpx );
  float det = dot( dpx, r1 ) * faceDirection;
  vec3 b = abs( det ) * normal - sign( det ) * 0.022 * ( dFdx( figH ) * r1 + dFdy( figH ) * r2 );
  float bl = dot( b, b );
  if ( bl > 1e-20 && bl < 1e20 ) normal = b / sqrt( bl );
}
`;
const GLOW = /* glsl */`
if ( uGlow > 0.0 ) {
  // Lit by the park's bulbs like the walls and paving around them.
  vec4 gm = texture2D( uGlowMap, ( vFigW.xz - uGlowBox.xy ) / uGlowBox.zw );
  float lit = gm.r * gm.r * 1.2 + gm.g * 2.4;
  totalEmissiveRadiance += uGlowColor * uGlow * lit * diffuseColor.rgb;
}
`;

const vec3c = (s: string) => { const c = new THREE.Color(s); return `vec3( ${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)} )`; };
/** Turns a vertex's slot and a person's packed colours into the varyings above. */
const DRESS = /* glsl */`
attribute vec3 aColA;
attribute vec3 aColB;
vec3 figUnpack( float f ) {
  vec3 c = vec3( floor( f / 65536.0 ), mod( floor( f / 256.0 ), 256.0 ), mod( f, 256.0 ) ) / 255.0;
  return pow( c, vec3( 2.2 ) );
}
void figureDress( vec3 rest ) {
  int slot = int( aMat.x + 0.5 );
  vec3 c = slot == 0 ? figUnpack( aColA.x ) : slot == 1 ? figUnpack( aColA.y ) : slot == 2 ? figUnpack( aColA.z )
    : slot == 3 ? figUnpack( aColB.x ) : slot == 4 || slot == ${STRAW} ? figUnpack( aColB.y ) : slot == 5 ? figUnpack( aColB.z )
    ${[SHOE, LINEN, WOOD, SILK].map((s) => `: slot == ${s} ? ${vec3c(FIXED[s])}`).join(' ')} : ${vec3c(FIXED[STOCKING])};
  vFigCol = c * aMat.w;
  float code = floor( aBody.z + 0.5 );
  float faceCol = mod( code, 16.0 ), front = mod( floor( code / 16.0 ), 16.0 ), pat = floor( code / 256.0 );
  bool worn = slot == 1 || ( slot == 0 && front < 3.5 );
  vFigCloth = vec4( uv, slot == ${STRAW} ? 4.0 : worn ? pat : slot == 0 || slot == ${LINEN} || slot == ${STOCKING} ? 0.0 : 5.0,
    slot == 2 ? 0.58 : slot == ${SHOE} ? 0.38 : slot == 3 ? 0.6 : slot == ${WOOD} ? 0.45 : 0.92 );
  vFigPaint = vec3( 0.0 );
  if ( aMat.y > 1.5 ) vFigPaint = vec3( ( front + clamp( rest.x / ${FRONT.w.toFixed(2)} + 0.5, 0.01, 0.99 ) ) / ${COLS}.0, clamp( ( rest.y - ${FRONT.y0.toFixed(2)} ) / ${FRONT.h.toFixed(2)}, 0.01, 0.99 ) * 0.5, rest.z * 12.0 - 0.6 );
  else if ( aMat.y > 0.5 ) vFigPaint = vec3( ( faceCol + clamp( uv.x, 0.01, 0.99 ) ) / ${COLS}.0, 0.5 + 0.5 * clamp( uv.y, 0.01, 0.99 ), rest.z * 12.0 - 0.8 );
}
`;

const world4 = /* glsl */`
{
  vec4 fw = vec4( transformed, 1.0 );
  #ifdef USE_INSTANCING
    fw = instanceMatrix * fw;
  #endif
  vFigW = ( modelMatrix * fw ).xyz;
}
`;

let atlas: THREE.Texture | null = null;
function figureMaterial(baked: boolean) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, side: THREE.DoubleSide });
  m.shadowSide = THREE.BackSide;
  m.userData.noLook = true;
  m.onBeforeCompile = (sh) => {
    atlas ??= paintAtlas(256, 8);
    sh.uniforms.uFigAtlas = { value: atlas };
    sh.uniforms.uFigTime = figureTime;
    for (const k of ['uGlow', 'uGlowColor', 'uGlowMap', 'uGlowBox'] as const) sh.uniforms[k] = lookUniforms[k];
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VARYINGS}${baked
        ? 'attribute vec3 aCol;\nattribute vec3 aPaint;\nattribute vec2 aCloth;'
        : POSE + DRESS}`)
      .replace('#include <beginnormal_vertex>', baked ? '#include <beginnormal_vertex>\nvFigCol = aCol; vFigPaint = aPaint; vFigCloth = vec4( uv, aCloth );'
        : 'vec3 figP = position, objectNormal = normal;\nfigureDress( position );\nfigurePose( figP, objectNormal );')
      .replace('#include <begin_vertex>', baked ? '#include <begin_vertex>' : 'vec3 transformed = figP;')
      .replace('#include <project_vertex>', `#include <project_vertex>\n${world4}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${VARYINGS}${SHADE}`)
      .replace('#include <map_fragment>', ALBEDO)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vFigCloth.w;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${CREASE}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${GLOW}`);
  };
  m.customProgramCacheKey = () => (baked ? 'figure-baked' : 'figure');
  return m;
}
export const crowdMaterial = figureMaterial(false);
export const bakedMaterial = figureMaterial(true);

/** Shadows that walk in step with the people casting them. */
export const crowdDepthMaterial = (() => {
  const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFigTime = figureTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${POSE}`)
      .replace('#include <begin_vertex>', 'vec3 transformed = position, figN = vec3( 0.0, 1.0, 0.0 );\nfigurePose( transformed, figN );');
  };
  m.customProgramCacheKey = () => 'figure-depth';
  return m;
})();

/**
 * The AO pass draws the whole scene with one normal material. Teach it to bend
 * the crowd too; other instanced meshes have no aBone, which reads as zero and
 * leaves them alone.
 */
export function poseInOverride(m: THREE.Material) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFigTime = figureTime;
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', `#ifdef USE_INSTANCING\n${POSE}\n#endif\nvoid main() {`)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 figP = position;\n#ifdef USE_INSTANCING\nfigurePose( figP, objectNormal );\n#endif')
      .replace('#include <begin_vertex>', 'vec3 transformed = figP;');
  };
  m.customProgramCacheKey = () => 'figure-normal';
}

// --- Baking a person into a fixed pose, for rides ------------------------------------------

export interface Pose { armL: Arm; armR: Arm; head: number; hip: number; knee: number }

/** One person as plain geometry for `bakedMaterial`: posed, dressed, hats chosen. */
export function bakeFigure(src: THREE.BufferGeometry, d: Dress, pose: Pose): THREE.BufferGeometry {
  const P = src.attributes.position, N = src.attributes.normal, U = src.attributes.uv, B = src.attributes.aBone, M = src.attributes.aMat, I = src.index!;
  const map = new Int32Array(P.count).fill(-1);
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], paint: number[] = [], cloth: number[] = [], idx: number[] = [];
  const c = new THREE.Color(), p = new THREE.Vector3(), n = new THREE.Vector3();
  const slots = Array.from({ length: 12 }, (_, i) => new THREE.Color(FIXED[i] ?? '#ffffff'));
  d.colors.forEach((h, i) => slots[i].setHex(h));
  slots[STRAW].setHex(d.colors[HAT]);
  const add = (i: number) => {
    if (map[i] >= 0) return map[i];
    p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i);
    const chain = B.getX(i), slot = M.getX(i), rx = p.x, ry = p.y, rz = p.z;
    const k = 1 + d.build * (chain === HEAD ? 0 : 0.05 + (chain === BODY ? 0.13 * Math.exp(-(((ry - 3.5) / 0.75) ** 2)) : 0));
    if (chain < ARM_L || chain === BODY) p.x *= k;
    p.z *= k;
    if (chain === LEG_L || chain === LEG_R) {
      for (const [v, o] of [[p, 1], [n, 0]] as [THREE.Vector3, number][]) {
        rot(v, 0, pose.knee * B.getZ(i), 0, KNEE * o, 0);
        rot(v, 0, -pose.hip * B.getY(i), 0, HIP * o, 0);
      }
    } else if (chain === ARM_L || chain === ARM_R) {
      const s = chain === ARM_L ? -1 : 1, a = s < 0 ? pose.armL : pose.armR;
      bendArm(p, s, B.getW(i), a, B.getZ(i));
      bendArm(n, s, B.getW(i), a, B.getZ(i), true);
    } else if (chain === HEAD) {
      rot(p, 1, pose.head * B.getY(i), 0, 0, 0);
      rot(n, 1, pose.head * B.getY(i), 0, 0, 0);
    }
    pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z); uv.push(U.getX(i), U.getY(i));
    c.copy(slots[slot]).multiplyScalar(M.getW(i));
    col.push(c.r, c.g, c.b);
    const clamp = (v: number) => Math.min(0.99, Math.max(0.01, v));
    if (M.getY(i) === 2) paint.push((d.front + clamp(rx / FRONT.w + 0.5)) / COLS, clamp((ry - FRONT.y0) / FRONT.h) / 2, rz * 12 - 0.6);
    else if (M.getY(i) === 1) paint.push((d.face + clamp(U.getX(i))) / COLS, 0.5 + clamp(U.getY(i)) / 2, rz * 12 - 0.8);
    else paint.push(0, 0, 0);
    const worn = slot === BOTTOM || (slot === TOP && d.front < 4);
    cloth.push(slot === STRAW ? 4 : worn ? d.pattern : [TOP, LINEN, STOCKING].includes(slot) ? 0 : 5, slot === SKIN ? 0.58 : slot === SHOE ? 0.38 : slot === HAIR ? 0.6 : 0.92);
    return (map[i] = pos.length / 3 - 1);
  };
  for (let t = 0; t < I.count; t += 3) {
    const m = M.getZ(I.getX(t));
    if (m && !(m & d.show)) continue;
    idx.push(add(I.getX(t)), add(I.getX(t + 1)), add(I.getX(t + 2)));
  }
  const g = new THREE.BufferGeometry();
  const set = (name: string, a: number[], size: number) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, size));
  set('position', pos, 3); set('normal', nor, 3); set('uv', uv, 2); set('aCol', col, 3); set('aPaint', paint, 3); set('aCloth', cloth, 2);
  g.setIndex(idx);
  return g;
}
