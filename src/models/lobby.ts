import * as THREE from 'three';
import { INDOOR_LOD, ridersMesh, Seat } from '../look/crowd';
import { Frame } from './frame';
import { drape, glow, lit, pelmet } from './interior';
import { signMat } from './ornament';

// The lobbies of the small shows. Nothing is recorded of the inside of these
// (Baltimore Fire, Illusions, Mowgli, Pike's Peak, Our Boys in Blue, Ellis'
// Orient, St. Anthony), so the rooms beyond are left to a drawn curtain: each
// has only a lit lobby with a pay desk, show bills and the way in, closed. The
// lobby is an invention, and the placards outside say so.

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

/** Lines and furnishes a lobby on the interior frame `f`, with its colliders. */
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
  // back wall, with the way in to the show behind a drawn curtain
  const cw = Math.min(7, w * 0.5), ch = Math.min(9, h - 4);
  f.box(w, h, 0.2, paper, x, 0, zb + 0.1);
  for (const s of [-1, 1]) {
    const pw = w / 2 + s * (x - doorX) - cw / 2, pc = doorX + s * (cw / 2 + pw / 2);
    f.box(pw, 3.2, 0.3, wood, pc, 0, zb + 0.15);
    f.box(pw, 0.25, 0.42, gold, pc, 3.2, zb + 0.15);
    f.box(0.6, ch + 0.3, 0.9, gold, doorX + s * (cw / 2 + 0.3), 0, zb + 0.5);
  }
  f.box(w, 0.6, 0.6, cream, x, h - 0.8, zb + 0.3);
  f.box(cw + 1.8, 0.6, 1, gold, doorX, ch + 0.2, zb + 0.5);
  closedCurtain(f, doorX, 0.2, zb + 0.6, cw, ch, o.velvet);
  const tw = Math.min(w - 1.6, title.length * 0.75 + 2);
  f.mesh(new THREE.PlaneGeometry(tw, 1.6), litSign(title, tw, 1.6, '#2b1a16', '#f2d78a'), Math.max(x - w / 2 + tw / 2 + 0.6, Math.min(x + w / 2 - tw / 2 - 0.6, doorX)), ch + 1.8, zb + 0.27);
  f.solid(x, zb - 0.1, w, 1, 0, h);
  // a rope across, to say that the show is on
  for (const s of [-1, 1]) {
    f.cyl(0.1, 0.12, 3.2, gold, doorX + s * 2, 0.2, zb + 2.8, 8); f.cyl(0.5, 0.6, 0.15, gold, doorX + s * 2, 0.2, zb + 2.8, 12); f.sphere(0.2, gold, doorX + s * 2, 3.5, zb + 2.8, 8);
  }
  f.mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-2, 3.2, 0), new THREE.Vector3(0, 1.9, 0), new THREE.Vector3(2, 3.2, 0)), 10, 0.13, 6), lit(o.velvet, 0.34, { side: THREE.DoubleSide }), doorX, 0, zb + 2.8);
  f.solid(doorX, zb + 2.8, 4.2, 0.5, 0, 5);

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
  // somebody waiting for the next show
  people.push({ x: x - desk * (w / 2 - 2.6), y: 0.2, z: zb + 3.4, ry: desk * 0.5, standing: true }, { x: x - desk * (w / 2 - 2.2), y: 0.2, z: zb + 5.6, ry: desk * 0.9 + (desk > 0 ? 0.6 : -0.6), standing: true });
  for (const p of people.slice(1)) f.solid(p.x, p.z, 1.2, 1.2, 0, 6);
  f.add(ridersMesh(people, Math.round(x * 7 + z * 3) + 5000, INDOOR_LOD), true);
}

/** The Pharaoh's Daughter stage: a painted scene of the Nile lit by footlights, side curtains, and two players. */
export function pharaohStage(f: Frame, x: number, z: number, w: number, h: number, y: number) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, 330);
  sky.addColorStop(0, '#2d3f66'); sky.addColorStop(0.6, '#c9825a'); sky.addColorStop(1, '#f0c98a');
  g.fillStyle = sky; g.fillRect(0, 0, 512, 330);
  g.fillStyle = '#f7e3b0'; g.beginPath(); g.arc(330, 262, 30, 0, 7); g.fill();
  const tri = (px: number, b: number, s: number, l: string, d: string) => {
    g.fillStyle = l; g.beginPath(); g.moveTo(px, b - s * 0.7); g.lineTo(px - s * 0.62, b); g.lineTo(px + s * 0.2, b); g.fill();
    g.fillStyle = d; g.beginPath(); g.moveTo(px, b - s * 0.7); g.lineTo(px + s * 0.2, b); g.lineTo(px + s * 0.62, b); g.fill();
  };
  g.fillStyle = '#b98a55'; g.fillRect(0, 312, 512, 200);
  tri(180, 322, 210, '#d9a566', '#8d5f3e'); tri(420, 320, 120, '#cf9a60', '#875b3d');
  g.fillStyle = '#5f7f8a'; g.fillRect(0, 352, 512, 46);
  g.fillStyle = 'rgba(247,227,176,.55)'; for (let i = 0; i < 9; i++) g.fillRect(330 - 26 + (i % 3) * 9, 354 + i * 5, 40 - i * 2, 2);
  g.fillStyle = '#8a5f3c'; g.fillRect(0, 398, 512, 114);
  // palms, and painted columns at the sides
  for (const [px, ph] of [[96, 150], [286, 110], [462, 170]]) {
    g.strokeStyle = '#3c2f22'; g.lineWidth = 6; g.beginPath(); g.moveTo(px, 400); g.quadraticCurveTo(px + 8, 400 - ph / 2, px + 2, 400 - ph); g.stroke();
    g.strokeStyle = '#37492f'; g.lineWidth = 7;
    for (let k = 0; k < 8; k++) { const a = Math.PI * (k / 7); g.beginPath(); g.moveTo(px + 2, 400 - ph); g.quadraticCurveTo(px + Math.cos(a) * 30, 400 - ph - 26, px + Math.cos(a) * 52, 400 - ph + 16 - Math.sin(a) * 22); g.stroke(); }
  }
  for (const px of [0, 456]) {
    g.fillStyle = '#c7a368'; g.fillRect(px, 0, 56, 512);
    g.fillStyle = '#8e6a3f'; g.fillRect(px + 42, 0, 14, 512);
    for (let k = 0; k < 11; k++) { g.fillStyle = ['#a8432f', '#2f6470', '#d8b45c'][k % 3]; g.fillRect(px, 20 + k * 46, 56, 9); }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  f.mesh(new THREE.PlaneGeometry(w, h + 3), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.6, roughness: 0.9 }), x, y + (h + 3) / 2, z - 9.2);
  const v = lit('#6d2230', 0.34, { side: THREE.DoubleSide }), gold = lit('#c89a43', 0.4, { metalness: 0.4, roughness: 0.4 });
  for (const s of [-1, 1]) f.mesh(drape(2.2, h - 0.2, 4), v, x + s * (w / 2 - 1.1), y, z - 3.4);
  f.mesh(pelmet(w, 1.8), v, x, y + h, z - 3.2);
  f.box(w - 1, 0.3, 0.5, gold, x, y, z - 0.7);
  for (let k = -4; k <= 4; k++) f.sphere(0.2, glow(), x + (k * (w - 2)) / 9, y + 0.4, z - 0.75, 8);
  // a painted mummy case standing open, and the players
  const cx = x - 1.3;
  f.box(2.4, 6.6, 1.2, gold, cx, y, z - 7.6); f.box(1.8, 5.8, 0.2, lit('#2f6470', 0.35), cx, y + 0.4, z - 6.95);
  for (let k = 0; k < 5; k++) f.box(1.8, 0.24, 0.24, lit('#a8432f', 0.4), cx, y + 0.8 + k * 0.9, z - 6.92);
  f.sphere(0.6, lit('#d9a987', 0.35), cx, y + 5.3, z - 6.9, 12);
  f.add(ridersMesh([
    { x: x + 1, y, z: z - 6, ry: -0.3, standing: true, sex: 'woman', suit: '#efe6d0' },
    { x: x + 3.2, y, z: z - 3.6, ry: 0.35, standing: true, sex: 'man', suit: '#22242c' },
  ], 1908, INDOOR_LOD), true);
}
