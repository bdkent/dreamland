import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { noise3 } from './carving';
import { V3, chain, cone, ell, meshSDF, smax, smin, sph } from './sdf';

// The bat-winged devil crouched over the front of Hell Gate, read from the
// souvenir plate "The West Walk" (p.55): a dark colossal figure leaning out
// over the parapet toward the walk, its great membrane wings raised high and
// spread the width of the front, the outer tip curling up like a hook.
//
// The body is one sculpted surface (a signed distance field meshed with
// marching cubes once, then shared by every copy): crouching haunches with
// clawed feet gripping the parapet, a heavy forward-leaning torso, arms
// braced on the edge, a bearded head with a jutting brow, pointed ears and
// ridged horns sweeping back. The wings are tapered finger bones with a
// billowing, scalloped membrane between them.
//
// Canonical size: 58 ft across the wings, the parapet top at y = 6.8 and its
// front face at z = 5; the figure faces +z. `buildDevil(span)` scales it.

const HIP: V3 = [0, 8.5, -0.5];
const SH_R: V3 = [7.4, 19.5, 2.2];
const HEAD: V3 = [0, 25, 7];

function torso(x: number, y: number, z: number) {
  // pelvis, belly and a deep chest pitched forward over the parapet
  let d = ell(x, y, z, HIP, [5.2, 3.6, 3.8]);
  d = smin(d, ell(x, y, z, [0, 12.5, 1.6], [5.0, 4.4, 4.0], 0.25), 2.2);
  d = smin(d, ell(x, y, z, [0, 17.2, 3.0], [7.0, 4.6, 4.4], 0.45), 2.4);
  // pectorals and the shoulder masses
  const ax = Math.abs(x);
  d = smin(d, ell(ax, y, z, [3.2, 17.4, 6.0], [3.2, 2.3, 1.6], 0.4), 1.0);
  d = smin(d, sph(ax, y, z, SH_R, 3.1), 1.6);
  // a ridge of spine and shoulder blades behind
  d = smin(d, ell(ax, y, z, [3.4, 18, -0.6], [3.0, 3.6, 1.6], -0.2), 1.2);
  // the belly cut into blocks
  if (z > 3 && y > 9 && y < 16) {
    const groove = Math.max(0, 0.35 - Math.abs(x) * 0.6) + Math.max(0, 0.25 - Math.abs(((y - 9.5) % 2.2) - 1.1) * 0.5);
    d += groove * 0.6;
  }
  return d;
}

function headSDF(x: number, y: number, z: number) {
  const ax = Math.abs(x);
  let d = ell(x, y, z, HEAD, [3.3, 3.8, 3.7]);
  d = smin(d, cone(x, y, z, [0, 20.5, 3.2], [0, 23.5, 6.2], 2.9, 2.2), 1.2); // thick neck thrust forward
  d = smin(d, ell(x, y, z, [0, 22.7, 8.6], [2.5, 1.7, 2.4]), 1.0); // jaw
  d = smin(d, cone(ax, y, z, [0, 25.5, 10.2], [3.1, 26.7, 8.9], 1.0, 0.65), 0.7); // scowling brow, low at the centre
  d = smin(d, ell(ax, y, z, [1.9, 23.8, 9.6], [1.3, 1.0, 1.1]), 0.6); // cheekbones
  d = smin(d, cone(x, y, z, [0, 25.5, 10.4], [0, 23.7, 11.3], 0.75, 0.45), 0.5); // hooked nose
  d = smin(d, cone(x, y, z, [0, 22.0, 9.4], [0, 17.2, 10.6], 2.1, 0.2), 0.9); // pointed beard
  d = smin(d, cone(ax, y, z, [3.0, 25.6, 6.4], [6.4, 28.0, 4.6], 1.0, 0.08), 0.5); // pointed ears
  // ridged horns curving up, back and out
  const hornPts: V3[] = [[1.9, 27.8, 7.0], [3.0, 30.4, 5.8], [4.6, 32.6, 3.6], [5.0, 34.6, 1.0], [4.2, 35.6, -1.0]];
  let horn = chain(ax, y, z, hornPts, 1.25, 0.12, 0.2);
  horn += 0.08 * Math.abs(Math.sin((y + z) * 3.2));
  d = smin(d, horn, 0.5);
  // eye sockets and a snarling mouth
  d = smax(d, -sph(ax, y, z, [1.4, 25.0, 10.1], 0.75), 0.3);
  d = smax(d, -ell(x, y, z, [0, 22.7, 10.7], [2.0, 0.45, 1.0]), 0.2);
  d = smin(d, cone(ax, y, z, [0.85, 23.1, 10.6], [0.85, 22.0, 10.8], 0.24, 0.03), 0.05); // fangs
  return d;
}

function limbs(x: number, y: number, z: number) {
  const ax = Math.abs(x);
  // arms braced forward, hands gripping the parapet edge
  let d = cone(ax, y, z, SH_R, [10.6, 14.0, 5.2], 2.3, 1.8);
  d = smin(d, cone(ax, y, z, [10.6, 14.0, 5.2], [9.6, 8.4, 6.2], 1.8, 1.25), 0.8);
  d = smin(d, ell(ax, y, z, [9.6, 7.6, 6.4], [1.8, 1.0, 2.1]), 0.6);
  for (let i = 0; i < 4; i++) {
    const ox = 8.5 + i * 0.75;
    d = smin(d, chain(ax, y, z, [[ox, 7.5, 7.6], [ox, 7.4, 8.4], [ox, 5.6, 8.6], [ox, 4.4, 8.0]], 0.42, 0.06, 0.15), 0.3);
  }
  // crouching haunches: thighs forward and up, shins down to clawed feet on the parapet
  d = smin(d, cone(ax, y, z, [3.6, 8.2, -0.4], [6.0, 12.2, 4.2], 3.0, 2.2), 1.5);
  d = smin(d, cone(ax, y, z, [6.0, 12.2, 4.2], [6.2, 7.4, 3.6], 2.0, 1.3), 0.8);
  d = smin(d, ell(ax, y, z, [6.2, 7.2, 4.8], [1.4, 0.8, 2.4]), 0.5);
  for (let i = 0; i < 3; i++) {
    const ox = 5.4 + i * 0.8;
    d = smin(d, chain(ax, y, z, [[ox, 7.1, 6.6], [ox, 6.9, 7.3], [ox, 5.4, 7.6]], 0.38, 0.06, 0.15), 0.3);
  }
  return d;
}

function devilSDF(x: number, y: number, z: number) {
  let d = torso(x, y, z);
  if (y > 16) d = smin(d, headSDF(x, y, z), 0.9);
  d = smin(d, limbs(x, y, z), 1.0);
  // a sinewy, slightly lumpy hide
  if (d < 0.6) d += 0.18 * noise3(x * 0.7, y * 0.7, z * 0.7);
  return d;
}

let bodyCache: THREE.BufferGeometry | null = null;
function bodyGeometry() {
  if (!bodyCache) {
    bodyCache = meshSDF(devilSDF, [0, 19, 3.5], 19.5, 128, (x, y, z) => Math.abs(x) < 14.5 && y > 2.5 && y < 37.5 && z > -6 && z < 14);
  }
  return bodyCache;
}

/** A tapered bone from a to b. */
function boneGeo(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number) {
  const g = new THREE.CylinderGeometry(rb, ra, a.distanceTo(b), 7, 1);
  const m = new THREE.Matrix4().compose(
    a.clone().add(b).multiplyScalar(0.5),
    new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()),
    new THREE.Vector3(1, 1, 1),
  );
  g.applyMatrix4(m);
  const j = new THREE.SphereGeometry(ra * 1.15, 8, 6);
  j.translate(a.x, a.y, a.z);
  return [g.toNonIndexed(), j.toNonIndexed()];
}

/**
 * A membrane panel fanning from `c` between edge points a and b: the free
 * edge between them scallops in toward c, and the skin billows backward.
 */
function panelGeo(c: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3, scallop: number, billow: number) {
  const nu = 10, nv = 8;
  const pos: number[] = [];
  const P = (u: number, v: number) => {
    const e = new THREE.Vector3().lerpVectors(a, b, u);
    e.lerp(c, Math.sin(u * Math.PI) * scallop);
    const p = new THREE.Vector3().lerpVectors(c, e, v);
    p.z -= Math.sin(u * Math.PI) * Math.sin(v * Math.PI * 0.85) * billow;
    return p;
  };
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const p00 = P(i / nu, j / nv), p10 = P((i + 1) / nu, j / nv), p01 = P(i / nu, (j + 1) / nv), p11 = P((i + 1) / nu, (j + 1) / nv);
      pos.push(...p00.toArray(), ...p01.toArray(), ...p10.toArray(), ...p10.toArray(), ...p01.toArray(), ...p11.toArray());
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

let wingCache: { bones: THREE.BufferGeometry; skin: THREE.BufferGeometry; lines: [THREE.Vector3, THREE.Vector3][] } | null = null;
function wingGeometry() {
  if (wingCache) return wingCache;
  const bones: THREE.BufferGeometry[] = [];
  const skin: THREE.BufferGeometry[] = [];
  const lines: [THREE.Vector3, THREE.Vector3][] = [];
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  for (const s of [-1, 1]) {
    const root = V(s * 4.2, 19.5, -1.6);
    const elbow = V(s * 11, 27, -3.2);
    const wrist = V(s * 17.5, 35.5, -4.2);
    // finger tips: the leading one curls up into a hook at the top
    const hook = [V(s * 22, 39.5, -5), V(s * 26.5, 41.5, -5.6), V(s * 28.6, 44.5, -5.8), V(s * 27.8, 47.5, -5.4)];
    const tips = [V(s * 29, 28, -5.6), V(s * 26, 15, -5), V(s * 19, 8.5, -4)];
    const low = V(s * 6, 9.5, -2);
    bones.push(...boneGeo(root, elbow, 1.2, 0.95), ...boneGeo(elbow, wrist, 0.95, 0.7));
    for (let i = 0; i < hook.length; i++) bones.push(...boneGeo(i ? hook[i - 1] : wrist, hook[i], 0.65 - i * 0.12, 0.55 - i * 0.12));
    for (const t of tips) bones.push(...boneGeo(wrist, t, 0.6, 0.18));
    // a claw on the wrist
    const claw = new THREE.ConeGeometry(0.6, 3, 6);
    claw.rotateZ(-s * 0.6);
    claw.translate(wrist.x - s * 0.8, wrist.y + 1.6, wrist.z);
    bones.push(claw.toNonIndexed());
    lines.push([root, elbow], [elbow, wrist], [wrist, hook[1]], [hook[1], hook[3]], ...tips.map((t) => [wrist, t] as [THREE.Vector3, THREE.Vector3]));
    // membrane panels, outer to inner
    const edge = [hook[1], ...tips, low];
    for (let i = 1; i < edge.length; i++) skin.push(panelGeo(wrist, edge[i - 1], edge[i], 0.2, 1.6));
    skin.push(panelGeo(elbow, wrist, hook[1], 0.25, 0.6));
    skin.push(panelGeo(root, elbow, low, 0.0, 0.8));
    skin.push(panelGeo(elbow, wrist, low, 0.0, 0.6));
  }
  wingCache = { bones: mergeGeometries(bones)!, skin: mergeGeometries(skin)!, lines };
  return wingCache;
}

/**
 * The devil, `span` ft across the wings. Its userData.bones lists the wing
 * bones (in the group's frame) for strings of bulbs.
 */
export function buildDevil(skinMat: THREE.Material, membraneMat: THREE.Material, boneMat: THREE.Material, eyeMat: THREE.Material, span: number) {
  const k = span / 58;
  const g = new THREE.Group();
  const inner = new THREE.Group();
  inner.scale.setScalar(k);
  g.add(inner);
  const body = new THREE.Mesh(bodyGeometry(), skinMat);
  body.castShadow = body.receiveShadow = true;
  inner.add(body);
  const w = wingGeometry();
  const bones = new THREE.Mesh(w.bones, boneMat);
  bones.castShadow = true;
  inner.add(bones);
  const skin = new THREE.Mesh(w.skin, membraneMat);
  skin.castShadow = skin.receiveShadow = true;
  inner.add(skin);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), eyeMat);
    eye.position.set(s * 1.4, 24.85, 9.55);
    inner.add(eye);
  }
  g.userData.bones = w.lines.map(([a, b]) => [a.clone().multiplyScalar(k), b.clone().multiplyScalar(k)]);
  return g;
}
