import * as THREE from 'three';
import { INDOOR_LOD, ridersMesh, Seat } from '../look/crowd';
import { Frame } from './frame';
import { drape, glow, lit, pelmet } from './interior';
import { signMat } from './ornament';

// The lobbies of the small shows (Baltimore Fire, Illusions, Mowgli, Pike's
// Peak, Our Boys in Blue, Ellis' Orient, St. Anthony): a pay desk, show bills
// and a curtained doorway to the show, which is in sideshows.ts, spectacles.ts
// or pikespeak.ts. The lobbies themselves are invented.

export interface LobbyOpts {
  /** Middle of the room, and the z of its front (the inner face of the front wall). */
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  /** Where the visitor comes in, if not in the middle. */
  doorX?: number;
  wall: string;
  velvet: string;
  /** Lettered over the curtain. */
  title: string;
  bills?: THREE.Material[];
  /** Side the pay desk stands on. */
  desk?: 1 | -1;
}

const litSigns = new Map<string, THREE.MeshStandardMaterial>();
/** A painted board that glows a little, as if lamplit. */
function litSign(text: string, w: number, h: number, bg: string, fg: string) {
  const key = [text, w, h, bg, fg].join();
  let m = litSigns.get(key);
  if (!m) {
    m = signMat(text, { w: 512, h: Math.round((512 * h) / w), bg, fg, font: `bold ${Math.round(Math.min((330 * h) / w, 860 / text.length))}px Georgia, serif` }) as THREE.MeshStandardMaterial;
    m = m.clone();
    m.emissiveMap = m.map; m.emissive = new THREE.Color('#ffffff'); m.emissiveIntensity = 0.5;
    litSigns.set(key, m);
  }
  return m;
}
const litBills = new Map<THREE.Material, THREE.MeshStandardMaterial>();
function litBill(b: THREE.Material) {
  let m = litBills.get(b);
  if (!m) {
    m = (b as THREE.MeshStandardMaterial).clone();
    m.emissiveMap = m.map; m.emissive = new THREE.Color('#ffffff'); m.emissiveIntensity = 0.45;
    litBills.set(b, m);
  }
  return m;
}

/** A pair of velvet curtains drawn across an opening w x h, under a pelmet, facing +z. */
export function closedCurtain(f: Frame, x: number, y: number, z: number, w: number, h: number, velvet: string) {
  const v = lit(velvet, 0.34, { side: THREE.DoubleSide }), gold = lit('#c89a43', 0.4, { metalness: 0.4, roughness: 0.4 });
  for (const s of [-1, 1]) f.mesh(drape(w / 2 + 0.1, h - 0.1), v, x + (s * w) / 4, y + 0.05, z);
  f.mesh(pelmet(w + 0.3, Math.min(1.8, h * 0.16)), v, x, y + h, z + 0.35);
  f.box(w + 0.5, 0.16, 0.16, gold, x, y + h - 0.08, z + 0.72);
  f.box(w, 0.12, 0.7, gold, x, y, z);
}

/** Lines and furnishes a lobby on the interior frame `f`, with its colliders. Returns the doorway in its back wall. */
export function lobby(f: Frame, o: LobbyOpts) {
  const { x, z, w, d, h, title, desk = 1 } = o, doorX = o.doorX ?? x;
  const zb = z - d, zc = z - d / 2;
  const paper = lit(o.wall, 0.34), wood = lit('#4a2c1c', 0.28), cream = lit('#e9dcbd', 0.38), gold = lit('#c89a43', 0.4, { metalness: 0.4, roughness: 0.4 });
  const boards = lit('#6a4a30', 0.26), carpet = lit('#7a2328', 0.34);
  // floor, ceiling and three walls
  f.box(w, 0.2, d, boards, x, 0, zc);
  f.box(5, 0.24, d, carpet, doorX, 0, zc);
  f.box(w, 0.2, d, cream, x, h - 0.2, zc);
  for (const s of [-1, 1]) {
    const wx = x + s * (w / 2 - 0.1);
    f.box(0.2, h, d, paper, wx, 0, zc);
    f.box(0.3, 3.2, d, wood, wx, 0, zc);
    f.box(0.42, 0.25, d, gold, wx, 3.2, zc);
    f.box(0.6, 0.6, d, cream, wx, h - 0.8, zc);
    f.solid(x + s * (w / 2 + 0.2), zc, 0.8, d, 0, h);
  }
  // back wall, with the way in to the show between parted curtains
  const cw = Math.min(7, w * 0.5), ch = Math.min(9, h - 4);
  for (const s of [-1, 1]) {
    const pw = w / 2 + s * (x - doorX) - cw / 2, pc = doorX + s * (cw / 2 + pw / 2);
    f.box(pw, h, 0.2, paper, pc, 0, zb + 0.1);
    f.solid(pc, zb - 0.1, pw, 1, 0, h);
    f.box(pw, 3.2, 0.3, wood, pc, 0, zb + 0.15);
    f.box(pw, 0.25, 0.42, gold, pc, 3.2, zb + 0.15);
    f.box(0.6, ch + 0.3, 0.9, gold, doorX + s * (cw / 2 + 0.3), 0, zb + 0.5);
  }
  f.box(w, 0.6, 0.6, cream, x, h - 0.8, zb + 0.3);
  f.box(cw + 1.8, 0.6, 1, gold, doorX, ch + 0.2, zb + 0.5);
  f.box(cw, h - ch, 0.2, paper, doorX, ch, zb + 0.1);
  const v = lit(o.velvet, 0.34, { side: THREE.DoubleSide });
  for (const s of [-1, 1]) f.mesh(drape(cw * 0.16, ch - 0.1, 3), v, doorX + s * cw * 0.42, 0.25, zb + 0.6);
  f.mesh(pelmet(cw + 0.3, Math.min(1.8, ch * 0.16)), v, doorX, 0.2 + ch, zb + 0.95);
  const tw = Math.min(w - 1.6, title.length * 0.75 + 2);
  f.mesh(new THREE.PlaneGeometry(tw, 1.6), litSign(title, tw, 1.6, '#2b1a16', '#f2d78a'), Math.max(x - w / 2 + tw / 2 + 0.6, Math.min(x + w / 2 - tw / 2 - 0.6, doorX)), ch + 1.8, zb + 0.27);
  // brass posts either side, a rope from each to the wall
  for (const s of [-1, 1]) {
    f.cyl(0.1, 0.12, 3.2, gold, doorX + s * (cw / 2 + 0.2), 0.2, zb + 3, 8); f.cyl(0.5, 0.6, 0.15, gold, doorX + s * (cw / 2 + 0.2), 0.2, zb + 3, 12); f.sphere(0.2, gold, doorX + s * (cw / 2 + 0.2), 3.5, zb + 3, 8);
  }
  for (const s of [-1, 1]) f.mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 3.2, 3), new THREE.Vector3(0, 1.9, 1.6), new THREE.Vector3(0, 3.2, 0.5)), 10, 0.13, 6), v, doorX + s * (cw / 2 + 0.2), 0, zb);

  // the pay desk against one wall, with its sign and a seller behind it
  const people: Seat[] = [];
  const dl = Math.min(5, d * 0.36), dx = x + desk * (w / 2 - 3.2), dz = z - d * 0.5;
  f.box(1.3, 3.4, dl, wood, dx, 0.2, dz); f.box(1.8, 0.2, dl + 0.4, gold, dx, 3.6, dz);
  f.box(0.1, 1.9, dl - 0.8, cream, dx - desk * 0.68, 1, dz);
  f.box(0.7, 0.8, 0.9, gold, dx, 3.8, dz + dl * 0.28); // cash register
  f.cyl(0.3, 0.3, 0.3, lit('#b03a2a', 0.45), dx, 3.8, dz - dl * 0.2, 10); // roll of tickets
  f.solid(dx + desk * 1.2, dz, 4, dl + 0.4, 0, h);
  people.push({ x: dx + desk * 1.7, y: 0.2, z: dz, ry: (-desk * Math.PI) / 2, standing: true });
  const tk = new THREE.PlaneGeometry(Math.min(4.2, dl), 1.1);
  f.mesh(tk, litSign('TICKETS', 4.2, 1.1, '#7d2228', '#f4e3b4'), x + desk * (w / 2 - 0.36), 8, dz, (-desk * Math.PI) / 2);

  // show bills in gilt frames, and globes on the ceiling
  (o.bills ?? []).slice(0, 3).forEach((b, i) => {
    const bz = i < 2 ? z - d * (0.3 + i * 0.36) : z - d * 0.16, s = i < 2 ? -desk : desk;
    const wx = x + s * (w / 2 - 0.22);
    f.box(0.12, 5.4, 3.8, gold, wx, 4, bz);
    f.mesh(new THREE.PlaneGeometry(3.4, 5), litBill(b), wx - s * 0.08, 6.7, bz, (-s * Math.PI) / 2);
  });
  const n = d > 12 ? 2 : 1, lh = Math.min(h - 2.4, 11.5);
  for (let i = 0; i < n; i++) {
    const lz = z - (d * (i + 0.6)) / (n + 0.2);
    f.cyl(0.05, 0.05, h - lh, gold, doorX, lh, lz, 5); f.cyl(0.25, 0.7, 0.4, gold, doorX, lh, lz, 10);
    f.sphere(0.7, glow(), doorX, lh - 0.4, lz, 12);
  }
  // somebody waiting for the next show, where there is room for them
  if (w > 14) people.push({ x: x - desk * (w / 2 - 2.6), y: 0.2, z: zb + 3.4, ry: desk * 0.5, standing: true }, { x: x - desk * (w / 2 - 2.2), y: 0.2, z: zb + 5.6, ry: desk * 0.9 + (desk > 0 ? 0.6 : -0.6), standing: true });
  for (const p of people.slice(1)) f.solid(p.x, p.z, 1.2, 1.2, 0, 6);
  f.add(ridersMesh(people, Math.round(x * 7 + z * 3) + 5000, INDOOR_LOD), true);
  return { x: doorX, z: zb, w: cw, h: ch };
}
