import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Costumed figures for the shows' stages: soldiers, conjurors, the courts of
// Egypt and Babylon. (Visitors and staff in street clothes are the crowd's own
// figures: ridersMesh in look/crowd.ts.) Colours are baked into the vertices, so
// a whole company is one mesh.

export interface ActorOpts {
  x: number; y: number; z: number;
  /** Heading: 0 faces +z. */
  ry?: number;
  scale?: number;
  /** A long robe or gown in this colour; without it the figure wears coat and trousers. */
  robe?: string;
  coat?: string;
  trousers?: string;
  sash?: string;
  skin?: string;
  hair?: string;
  beard?: boolean;
  longHair?: boolean;
  hat?: 'campaign' | 'cap' | 'top' | 'crown' | 'helmet' | 'band';
  hatColor?: string;
  /** Each arm's swing: forward (0 hangs, PI/2 straight ahead, PI overhead) and outward. */
  left?: [number, number];
  right?: [number, number];
  /** Sits on something whose top is at y, or kneels on y. */
  pose?: 'stand' | 'sit' | 'kneel' | 'stride' | 'lie';
  /** Something held in the right hand. */
  holds?: 'rifle' | 'fan' | 'wand' | 'staff' | 'sword' | 'cup';
}

export const actorMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, emissive: '#2a2119' });
actorMaterial.userData.noLook = true;

const c = new THREE.Color();
function tint(g: THREE.BufferGeometry, color: string) {
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal') n.deleteAttribute(k);
  c.set(color);
  const a = new Float32Array(n.attributes.position.count * 3);
  for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; }
  n.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return n;
}
const lathe = (p: number[][], sz = 0.72, n = 14) => new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), n).scale(1, 1, sz);
/** A tapered limb from a to b. */
function limb(a: THREE.Vector3, b: THREE.Vector3, ra: number, rb: number) {
  const len = a.distanceTo(b);
  const g = new THREE.CapsuleGeometry(1, 1, 4, 9).translate(0, 0.5, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), t = Math.min(1, Math.max(0, y)), r = ra + (rb - ra) * t;
    const over = y - t; // the round ends
    p.setXYZ(i, p.getX(i) * r, t * len + over * r, p.getZ(i) * r);
  }
  g.computeVertexNormals();
  return g.applyMatrix4(new THREE.Matrix4().compose(a, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()), new THREE.Vector3(1, 1, 1)));
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function actorGeo(o: ActorOpts) {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, color: string) => parts.push(tint(g, color));
  const skin = o.skin ?? '#c9966f', hair = o.hair ?? '#1d1511', pose = o.pose ?? 'stand';
  const coat = o.robe ?? o.coat ?? '#24304c', legs = o.trousers ?? '#2a2a30';
  // hips at `hip`; everything above moves with it
  const hip = pose === 'sit' ? 0.3 : pose === 'kneel' ? 1.55 : 2.95;
  if (o.robe && (pose === 'stand' || pose === 'stride' || pose === 'lie')) add(lathe([[0.74, 0.05], [0.66, 0.5], [0.52, 1.6], [0.5, 2.6], [0.46, 3.2]], 0.85, 18), coat);
  else {
    for (const s of [-1, 1]) {
      const st = pose === 'stride' ? s * 0.45 : 0;
      const a = V(s * 0.25, hip, 0);
      let knee: THREE.Vector3, foot: THREE.Vector3;
      if (pose === 'sit') { knee = V(s * 0.32, hip + 0.02, 1.45); foot = V(s * 0.32, hip - 1.45, 1.5); }
      else if (pose === 'kneel') { knee = V(s * 0.3, 0.2, 0.35); foot = V(s * 0.3, 0.18, -1); }
      else { knee = V(s * 0.25, 1.6, st * 0.9 + 0.05); foot = V(s * 0.25, 0.2, st * 1.7 - (st < 0 ? 0.2 : 0)); }
      add(limb(a, knee, 0.27, 0.2), o.robe ? coat : legs);
      add(limb(knee, foot, 0.19, 0.13), o.robe ? coat : legs);
      add(new THREE.SphereGeometry(0.17, 8, 6).scale(0.9, 0.7, 1.8).translate(foot.x, foot.y - 0.06, foot.z + 0.14), o.robe ? skin : '#201a16');
    }
    if (o.robe && pose === 'kneel') add(lathe([[0.86, 0.02], [0.78, 0.5], [0.6, 1.2], [0.47, hip + 0.35]], 1.15, 18).translate(0, 0, -0.12), coat);
    else if (o.robe) add(lathe([[0.62, hip - 0.35], [0.6, hip], [0.48, hip + 0.4]], 0.9), coat);
  }
  // body, waistband, neck and head
  const b = hip - 2.95;
  add(lathe([[0.44, 2.75 + b], [0.43, 3.15 + b], [0.52, 3.8 + b], [0.55, 4.15 + b], [0.42, 4.42 + b], [0.16, 4.56 + b]], 0.62), coat);
  if (o.sash) add(lathe([[0.47, 3.05 + b], [0.47, 3.32 + b]], 0.68), o.sash);
  add(new THREE.CylinderGeometry(0.15, 0.17, 0.4, 9).translate(0, 4.65 + b, 0), skin);
  add(new THREE.SphereGeometry(0.31, 14, 11).scale(0.84, 1.1, 0.95).translate(0, 5.02 + b, 0.03), skin);
  add(new THREE.SphereGeometry(0.065, 6, 5).translate(0, 4.98 + b, 0.33), skin);
  add(new THREE.SphereGeometry(0.335, 14, 9, 0, Math.PI * 2, 0, 1.7).rotateX(-0.45).scale(0.9, 1.05, 1).translate(0, 5.06 + b, -0.03), hair);
  if (o.longHair) add(new THREE.CapsuleGeometry(0.26, 0.75, 4, 10).scale(1, 1, 0.5).translate(0, 4.55 + b, -0.24), hair);
  if (o.beard) add(new THREE.ConeGeometry(0.21, 0.62, 9).rotateX(Math.PI + 0.12).translate(0, 4.63 + b, 0.23), hair);
  const hc = o.hatColor ?? '#a48b5c', hy = 5.25 + b;
  if (o.hat === 'campaign') { add(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 18).translate(0, hy, 0), hc); add(new THREE.ConeGeometry(0.33, 0.5, 12).translate(0, hy + 0.23, 0), hc); }
  if (o.hat === 'cap') { add(new THREE.CylinderGeometry(0.36, 0.3, 0.22, 14).translate(0, hy + 0.08, 0), hc); add(new THREE.BoxGeometry(0.42, 0.04, 0.24).translate(0, hy - 0.03, 0.36), '#15120f'); }
  if (o.hat === 'top') { add(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 18).translate(0, hy, 0), hc); add(new THREE.CylinderGeometry(0.32, 0.29, 0.6, 14).translate(0, hy + 0.3, 0), hc); }
  if (o.hat === 'crown') { add(new THREE.CylinderGeometry(0.26, 0.31, 0.85, 14).translate(0, hy + 0.35, 0), hc); add(new THREE.TorusGeometry(0.31, 0.05, 5, 16).rotateX(Math.PI / 2).translate(0, hy - 0.04, 0), '#e4bf55'); add(new THREE.SphereGeometry(0.1, 8, 6).translate(0, hy + 0.84, 0), '#e4bf55'); }
  if (o.hat === 'helmet') { add(new THREE.SphereGeometry(0.36, 14, 8, 0, Math.PI * 2, 0, 1.75).scale(0.95, 1.2, 1).translate(0, hy - 0.16, 0), hc); add(new THREE.ConeGeometry(0.09, 0.45, 8).translate(0, hy + 0.42, 0), hc); }
  if (o.hat === 'band') { add(new THREE.TorusGeometry(0.3, 0.045, 5, 18).rotateX(Math.PI / 2 - 0.12).scale(0.92, 1, 1).translate(0, hy - 0.05, 0), hc); }
  // arms
  const hands: THREE.Vector3[] = [];
  for (const s of [-1, 1]) {
    const [fw, out] = (s < 0 ? o.left : o.right) ?? [0.12, 0.14];
    const sh = V(s * 0.56, 4.18 + b, 0);
    const dir = V(s * Math.sin(out), -Math.cos(fw) * Math.cos(out), Math.sin(fw) * Math.cos(out)).normalize();
    const el = sh.clone().addScaledVector(dir, 0.95);
    const d2 = dir.clone().add(V(0, 0.12, 0.28)).normalize();
    const hand = el.clone().addScaledVector(d2, 0.85);
    add(limb(sh, el, o.robe ? 0.2 : 0.17, o.robe ? 0.19 : 0.13), coat);
    add(limb(el, hand, o.robe ? 0.14 : 0.13, 0.085), o.robe ? skin : coat);
    add(new THREE.SphereGeometry(0.12, 8, 6).translate(hand.x, hand.y, hand.z), skin);
    hands.push(hand);
  }
  const h = hands[1];
  if (o.holds === 'rifle') { add(new THREE.CylinderGeometry(0.05, 0.05, 3.4, 6).rotateX(-0.25).translate(h.x, h.y + 1.2, h.z - 0.1), '#2a2623'); add(new THREE.BoxGeometry(0.12, 1.3, 0.24).rotateX(-0.25).translate(h.x, h.y - 0.3, h.z + 0.25), '#5b3a22'); }
  if (o.holds === 'staff') add(new THREE.CylinderGeometry(0.05, 0.05, 6, 6).translate(h.x, h.y + 0.3, h.z + 0.05), '#7a5a30');
  if (o.holds === 'wand') add(new THREE.CylinderGeometry(0.025, 0.025, 1.2, 5).rotateX(1).translate(h.x, h.y + 0.3, h.z + 0.45), '#f3ecd8');
  if (o.holds === 'sword') add(new THREE.BoxGeometry(0.1, 2.6, 0.04).rotateX(0.5).translate(h.x, h.y + 1.1, h.z + 0.6), '#cfd3d6');
  if (o.holds === 'cup') add(new THREE.CylinderGeometry(0.15, 0.07, 0.34, 9).translate(h.x, h.y + 0.2, h.z), '#e4bf55');
  if (o.holds === 'fan') {
    add(new THREE.CylinderGeometry(0.05, 0.06, 6.4, 6).translate(h.x, h.y + 1.4, h.z), '#b88a3a');
    for (let k = -4; k <= 4; k++) {
      const a = k * 0.27;
      add(new THREE.SphereGeometry(0.24, 8, 6).scale(1, 4, 0.25).translate(0, 1.15, 0).rotateZ(a).translate(h.x, h.y + 4.5, h.z), k % 2 ? '#1f6a62' : '#2c7f5a');
      add(new THREE.SphereGeometry(0.14, 7, 5).scale(1, 1.2, 0.5).translate(0, 1.85, 0.03).rotateZ(a).translate(h.x, h.y + 4.5, h.z), '#d8b34a');
    }
  }
  const g = mergeGeometries(parts, false)!;
  if (pose === 'lie') g.rotateX(-Math.PI / 2).translate(0, 0, 2.7); // on the back, middle over the spot
  const s = o.scale ?? 1;
  return g.scale(s, s, s).rotateY(o.ry ?? 0).translate(o.x, o.y, o.z);
}

/** A company of costumed figures as one mesh. */
export function actors(list: ActorOpts[]) {
  const m = new THREE.Mesh(mergeGeometries(list.map(actorGeo), false)!, actorMaterial);
  m.castShadow = m.receiveShadow = true;
  m.userData.dynamic = true; // keeps the vertex colours out of the merges
  return m;
}
