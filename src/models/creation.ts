import * as THREE from 'three';
import { BuildCtx, extraFloors, mat } from '../kit';
import { Block } from '../siteplan';
import { Frame } from './frame';
import { awning, band, bulbRect, dark, flag, gold, trim, white } from './common';
import { bulbText, figure, signMat, statue, windowsMat } from './ornament';

// Creation (1905), on Surf Avenue east of the main entrance arch.
//
// The show hall for Roltair's "Creation", brought from the 1904 St. Louis
// fair: 90 ft to the top of its dome (Princeton Graphic Arts, after the
// 1905 New York Tribune). The 1908 photograph "Entrance to Dreamland"
// shows the hall's Surf Avenue end just east of the arch: a tall, plain
// staff wall with a big rooftop billboard (HUNTER RYE, gold medal St. Louis
// 1904), and at street level a row of two-storey shops — Zeller's Coney
// Island Pharmacy, a Mutual Cigar Stores branch ("Cigars at city prices"),
// Reid's Ice Cream and soda. The winged figure that fronted the show in
// St. Louis stands in the entrance arch next door (entrance.ts). The dome's
// form (ribbed, on a windowed drum, with a lantern) and the CREATION
// lettering facing the park are interpretation.

/** Creation's doorway in the east wall of the entrance passage (world z, height). */
export const CREATION_DOOR = { z0: 107, z1: 117, h: 13 };

export function buildCreation(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, 'north');
  const { W, D } = f;
  const H = b.h; // 60 ft walls
  const wall = white();
  const tr = trim();
  const gl = gold();
  const zf = D / 2; // the Surf Avenue face
  const shopD = 22, shopH = 26;
  const hallZ0 = -D / 2, hallZ1 = zf - shopD;
  const hallC = (hallZ0 + hallZ1) / 2;

  // --- The hall -------------------------------------------------------------
  f.box(W + 1, 0.6, hallZ1 - hallZ0 + 1, mat('#cfc6b4'), 0, H, hallC);
  const inside = creationInterior(f, H, hallZ0, hallZ1, wall);
  // Pilasters and sunk panels down the long sides, every 16 ft
  for (const s of [-1, 1]) {
    for (let z = hallZ0 + 8; z <= hallZ1 - 4; z += 16) {
      f.box(1.2, H - 6, 3, tr, s * (W / 2 + 0.5), 0, z);
    }
    f.box(1.4, 3, hallZ1 - hallZ0, tr, s * (W / 2 + 0.6), H - 6, hallC);
    f.box(1.4, 1.2, hallZ1 - hallZ0, tr, s * (W / 2 + 0.6), 18, hallC);
  }
  // The plain upper wall over the shops, with framed panels, as in the photograph
  for (const x of [-W / 4, W / 4]) {
    f.box(W / 2 - 8, H - shopH - 14, 0.6, tr, x, shopH + 6, hallZ1 + 0.2);
    f.box(W / 2 - 11, H - shopH - 17, 0.8, wall, x, shopH + 7.5, hallZ1 + 0.4);
  }
  band(f, W + 2, H - 4, hallZ1, tr, 3, 2);
  // Parapet and cornice all round
  for (const [x, z, w, d] of [[0, hallZ1, W + 2, 1.6], [0, hallZ0, W + 2, 1.6], [-W / 2, hallC, 1.6, hallZ1 - hallZ0], [W / 2, hallC, 1.6, hallZ1 - hallZ0]] as const) {
    f.box(w, 3.5, d, tr, x, H, z);
  }
  bulbRect(f, 0, 4, W + 2, H - 2, hallZ1 + 1.2, 2.2);

  // --- Dome on a windowed drum, about 90 ft to the top ----------------------
  const dz = hallC + 6;
  const R = 26;
  const drumH = 8;
  f.cyl(R + 1, R + 1, 2, tr, 0, H + 0.6, dz, 40);
  f.cyl(R, R, drumH, wall, 0, H + 2.6, dz, 40);
  const nWin = 16;
  for (let i = 0; i < nWin; i++) {
    const a = (i / nWin) * Math.PI * 2;
    const win = new THREE.Mesh(new THREE.BoxGeometry(3, 5, 0.6), dark());
    win.position.set(Math.cos(a) * (R + 0.1), H + 4.8 + 2.5, dz + Math.sin(a) * (R + 0.1));
    win.rotation.y = -a + Math.PI / 2;
    f.add(win);
    const pil = new THREE.Mesh(new THREE.BoxGeometry(1.4, drumH, 1), tr);
    const b2 = a + Math.PI / nWin;
    pil.position.set(Math.cos(b2) * (R + 0.4), H + 2.6 + drumH / 2, dz + Math.sin(b2) * (R + 0.4));
    pil.rotation.y = -b2 + Math.PI / 2;
    f.add(pil);
  }
  f.cyl(R + 1.4, R + 1.4, 1.4, tr, 0, H + 2.6 + drumH, dz, 40);
  const domeY = H + 2.6 + drumH + 1.4;
  const domeH = 90 - domeY - 3; // leave room for the lantern
  const domeGeo = new THREE.SphereGeometry(R, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  domeGeo.scale(1, domeH / R, 1);
  f.mesh(domeGeo, mat('#ece6d8', { roughness: 0.6 }), 0, domeY, dz);
  // Gilded ribs, each carrying a line of bulbs
  const ribs = 16;
  for (let i = 0; i < ribs; i++) {
    const a = (i / ribs) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 14; k++) {
      const phi = (k / 14) * (Math.PI / 2) * 0.93;
      pts.push(new THREE.Vector3(Math.cos(a) * Math.cos(phi) * (R + 0.3), domeY + Math.sin(phi) * (domeH + 0.3), dz + Math.sin(a) * Math.cos(phi) * (R + 0.3)));
    }
    f.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.45, 5), gl));
    for (let k = 0; k < pts.length; k += 1) {
      const p = pts[k];
      f.bulb(p.x * 1.02, p.y + 0.4, dz + (p.z - dz) * 1.02);
    }
  }
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    f.bulb(Math.cos(a) * (R + 1.8), domeY, dz + Math.sin(a) * (R + 1.8));
  }
  // Lantern and finial
  const lanY = domeY + domeH - 0.8;
  f.cyl(3.4, 3.8, 5, tr, 0, lanY, dz, 12);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    f.box(1, 3, 0.4, dark(), Math.cos(a) * 3.6, lanY + 1, dz + Math.sin(a) * 3.6, -a + Math.PI / 2);
  }
  f.sphere(3.8, gl, 0, lanY + 5, dz, 12);
  f.cyl(0.2, 0.5, 6, gl, 0, lanY + 7.5, dz, 6);
  f.sphere(0.8, gl, 0, lanY + 13.6, dz, 8);
  flag(f, 0, lanY + 14, dz, 10);

  // --- Rooftop billboard over Surf Avenue ------------------------------------
  {
    const bw = 46, bh = 15, by = H + 6, bz = hallZ1 - 6;
    const steel = mat('#4d4a45', { metalness: 0.5, roughness: 0.6 });
    for (const x of [-bw / 2 + 2, -bw / 6, bw / 6, bw / 2 - 2]) {
      f.box(0.6, by + bh - H, 0.6, steel, x, H, bz - 0.6);
      // a raking brace from the roof behind up to the head of each post
      f.box(0.5, Math.hypot(by + bh - H, 6), 0.5, steel, x, H, bz - 4).rotation.x = Math.atan2(6, by + bh - H) * 0.98;
    }
    for (let y = H + 2; y < by; y += 2.5) f.box(bw, 0.3, 0.3, steel, 0, y, bz - 0.6);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshStandardMaterial({ map: billboardTex(), roughness: 0.8 }));
    board.position.set(0, by + bh / 2, bz);
    f.add(board);
    f.box(bw, bh, 0.4, steel, 0, by, bz - 0.4);
    f.box(bw, 0.8, 4, steel, 0, by - 0.8, bz + 1.5); // the lamp walk
    for (let x = -bw / 2 + 3; x <= bw / 2 - 3; x += 6) f.bulb(x, by - 0.4, bz + 3);
  }

  // --- Shops along Surf Avenue -------------------------------------------------
  const sz = zf - shopD / 2;
  f.box(W, shopH, shopD, wall, 0, 0, sz);
  f.solid(0, sz, W, shopD, 0, shopH + 4);
  f.box(W + 1, 2.4, 2, tr, 0, shopH - 1.2, zf + 0.6);
  f.box(W + 1, 1, 1.4, tr, 0, 12.6, zf + 0.4);
  // Upper floor windows
  const up = new THREE.Mesh(new THREE.PlaneGeometry(W - 2, 9), windowsMat(10, 1, '#ece5d4', '#3d4148'));
  up.position.set(0, 15.6 + 4.5, zf + 0.05);
  f.add(up);
  const shops: { name: string; w: number; awn: boolean }[] = [
    { name: "ZELLER'S  CONEY ISLAND PHARMACY", w: 28, awn: false },
    { name: 'MUTUAL CIGAR STORES CO.', w: 18, awn: true },
    { name: "REID'S ICE CREAM", w: 16, awn: true },
    { name: 'SODA', w: 14, awn: true },
  ];
  let x = -W / 2;
  const glass = mat('#2f3a40', { roughness: 0.2, metalness: 0.3 });
  const frame = mat('#4a3b2c', { roughness: 0.7 });
  for (const s of shops) {
    const cx = x + s.w / 2;
    // Shop window and door
    f.box(s.w - 3, 9.5, 0.4, glass, cx, 0.8, zf + 0.1);
    f.box(s.w - 2, 0.8, 0.8, frame, cx, 0, zf + 0.3);
    f.box(s.w - 2, 0.6, 0.8, frame, cx, 10.3, zf + 0.3);
    for (const k of [-0.5, 0, 0.5]) f.box(0.5, 9.5, 0.6, frame, cx + k * (s.w - 3), 0.8, zf + 0.3);
    // Fascia sign
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(s.w - 1.5, 2.2), signMat(s.name, { w: 1024, h: 96, bg: '#1f1a15', fg: '#efe6cf', font: 'bold 60px Georgia, serif' }));
    sg.position.set(cx, 11.6, zf + 0.9);
    f.add(sg);
    if (s.awn) awning(f, cx, 11, zf + 0.6, s.w - 2, 5, 2.5);
    f.box(1.2, shopH, 1.2, tr, x, 0, zf + 0.2);
    x += s.w;
  }
  f.box(1.2, shopH, 1.2, tr, W / 2, 0, zf + 0.2);
  // The pharmacy's corner board and the cigar banner, as in the photograph
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.6), signMat('CIGARS AT CITY PRICES', { w: 1024, h: 256, bg: '#f2ede0', fg: '#1d1915', font: 'bold 92px Georgia, serif', border: '#1d1915' }));
  banner.position.set(-W / 2 + 28 + 9, 14.6, zf + 1.2);
  f.add(banner);
  bulbRect(f, 0, 13.2, W, shopH - 13.2, zf + 1.3, 2.2);

  // --- The park side: CREATION lettered over the parapet ----------------------
  {
    const zb = hallZ0 - 0.15; // flat on the end wall
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(56, 8), signMat('CREATION', { w: 1024, h: 146, bg: '#efe8d6', fg: '#8a6a1f', font: 'bold 120px Georgia, serif', border: '#c9a23a' }));
    sg.position.set(0, H - 10, zb);
    sg.rotation.y = Math.PI;
    f.add(sg);
    for (const p of bulbText('CREATION', 7, 1.2, 54)) f.bulb(-p.x, H - 10.5 + p.y, zb - 0.3);
    bulbRect(f, 0, 4, W + 2, H - 2, zb - 0.6, 2.2);
  }

  f.finish();
  return inside;
}

type V = { x: number; z: number };
let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/**
 * Inside the hall, an interpretation of the written accounts (no interior
 * photographs are known): a canal loops round the hall past framed, lit
 * scenes running back through the centuries, with boats gliding on it; in the
 * middle, under the dome, a round theatre where a lecturer tells the six days
 * of Genesis before a changing painted sky, with a volcano and, at last, Adam
 * and Eve in the garden. Visitors come in from the entrance passage and cross
 * the canal by a humped bridge.
 */
function creationInterior(f: Frame, H: number, z0: number, z1: number, wall: THREE.Material) {
  const { W } = f;
  // The usable hall stops short of the -x wall, where the Pike's Peak building
  // overlaps this footprint on the traced plan, and of the front corner, where
  // the entrance arch's hood comes through; plain inner walls close those off.
  const HX0 = -21, HX1 = W / 2 - 1;
  const iz0 = z0 + 1, iz1 = 34;
  const MX = (HX0 + HX1) / 2;
  const CH = H - 2;
  const dark = mat('#2a2622', { roughness: 1 });
  const water = new THREE.MeshStandardMaterial({ color: '#1d2a30', roughness: 0.15, metalness: 0.3, emissive: '#0b1418', emissiveIntensity: 0.5 });
  const coping = mat('#6d6152', { roughness: 0.9 });
  const gilt = mat('#b8913f', { metalness: 0.55, roughness: 0.45 });
  // world <-> local for the bridge's floor
  const toLocal = (wx: number, wz: number) => {
    const o = f.w(0, 0, 0), ax = f.w(1, 0, 0), az = f.w(0, 0, 1);
    const dx = wx - o.x, dz = wz - o.z;
    return { x: dx * (ax.x - o.x) + dz * (ax.z - o.z), z: dx * (az.x - o.x) + dz * (az.z - o.z) };
  };
  // the door: local z of the passage doorway, on the +x (passage) side
  const da = toLocal(0, CREATION_DOOR.z0).z, db = toLocal(0, CREATION_DOOR.z1).z;
  const dzA = Math.min(da, db), dzB = Math.max(da, db), dc = (dzA + dzB) / 2, dH = CREATION_DOOR.h;

  // --- Shell: walls (the +x wall broken by the door), ceiling with the dome's opening
  const wallSeg = (x: number, za: number, zb: number, y0 = 0, y1 = H) => {
    f.box(1, y1 - y0, zb - za, wall, x, y0, (za + zb) / 2);
    f.box(0.2, y1 - y0, zb - za, dark, x - Math.sign(x) * 0.6, y0, (za + zb) / 2);
    if (y0 === 0) f.solid(x, (za + zb) / 2, 1, zb - za, 0, H + 4);
  };
  wallSeg(-W / 2 + 0.5, z0, z1);
  f.box(1, H, iz1 - iz0, dark, HX0 - 0.5, 0, (iz0 + iz1) / 2);
  f.solid(HX0 - 0.5, (iz0 + iz1) / 2, 1, iz1 - iz0, 0, H + 4);
  f.box(HX1 - HX0, H, 1, dark, MX, 0, iz1 + 0.5);
  f.solid(MX, iz1 + 0.5, HX1 - HX0, 1, 0, H + 4);
  wallSeg(W / 2 - 0.5, z0, dzA);
  wallSeg(W / 2 - 0.5, dzB, z1);
  wallSeg(W / 2 - 0.5, dzA, dzB, dH, H);
  for (const z of [z0 + 0.5, z1 - 0.5]) {
    f.box(W, H, 1, wall, 0, 0, z);
    f.box(W - 2, H, 0.2, dark, 0, 0, z - Math.sign(z) * 0.6);
    f.solid(0, z, W, 1, 0, H + 4);
  }
  // the short vestibule from the passage wall to the hall
  for (const z of [dzA - 0.3, dzB + 0.3]) { f.box(2.4, dH, 0.6, wall, W / 2 + 1.1, 0, z); f.solid(W / 2 + 1.1, z, 2.4, 0.6, 0, dH); }
  f.box(2.4, 1, dzB - dzA + 1.2, wall, W / 2 + 1.1, dH, dc);
  f.box(1.2, dH + 1.2, 0.8, gilt, W / 2 - 1.2, 0, dzA - 0.4);
  f.box(1.2, dH + 1.2, 0.8, gilt, W / 2 - 1.2, 0, dzB + 0.4);
  f.box(1.2, 1, dzB - dzA + 2.4, gilt, W / 2 - 1.2, dH, dc);
  const dzC = -5; // under the dome
  const TX = 7, RT = 17; // the theatre's centre and radius
  const ceil = new THREE.Shape([new THREE.Vector2(HX0, iz0), new THREE.Vector2(HX1, iz0), new THREE.Vector2(HX1, iz1), new THREE.Vector2(HX0, iz1)]);
  ceil.holes.push(new THREE.Path(new THREE.Path().absarc(TX, dzC, RT + 0.4, 0, Math.PI * 2, false).getPoints(48)));
  const cg = new THREE.ShapeGeometry(ceil, 24);
  cg.rotateX(Math.PI / 2);
  f.mesh(cg, mat('#1c1a19', { roughness: 1, side: THREE.DoubleSide }), 0, CH, 0);
  f.box(HX1 - HX0, 0.12, iz1 - iz0, mat('#3a332d', { roughness: 0.95 }), MX, 0, (iz0 + iz1) / 2);

  // --- The canal: a loop round the hall --------------------------------------
  const half = (HX1 - HX0) / 2 - 6, cw = 6, za = iz0 + 6, zb = iz1 - 6; // centre line and width
  const Lx = MX - half, Rx = MX + half;
  const strips: [number, number, number, number][] = [ // x0, x1, z0, z1 of water
    [Lx - cw / 2, Lx + cw / 2, za - cw / 2, zb + cw / 2],
    [Rx - cw / 2, Rx + cw / 2, za - cw / 2, zb + cw / 2],
    [Lx + cw / 2, Rx - cw / 2, za - cw / 2, za + cw / 2],
    [Lx + cw / 2, Rx - cw / 2, zb - cw / 2, zb + cw / 2],
  ];
  for (const [x0, x1, q0, q1] of strips) f.box(x1 - x0, 0.3, q1 - q0, water, (x0 + x1) / 2, 0, (q0 + q1) / 2);
  // copings on both banks, with colliders, broken where the bridge crosses
  const bz0 = dc - 3, bz1 = dc + 3;
  const edge = (x0: number, q0: number, x1: number, q1: number) => {
    const w = Math.max(0.6, x1 - x0), d = Math.max(0.6, q1 - q0);
    f.box(w, 0.9, d, coping, (x0 + x1) / 2, 0, (q0 + q1) / 2);
    f.solid((x0 + x1) / 2, (q0 + q1) / 2, w, d, 0, 3);
  };
  const ox = Rx + cw / 2, ix = Rx - cw / 2, lox = Lx - cw / 2, lix = Lx + cw / 2;
  const oz0 = za - cw / 2, oz1 = zb + cw / 2, iz0c = za + cw / 2, iz1c = zb - cw / 2;
  edge(lox, oz0, lox, oz1); edge(lix, iz0c, lix, iz1c); // the -x side
  edge(lox, oz0, ox, oz0); edge(lix, iz0c, ix, iz0c); // the low-z end
  edge(lox, oz1, ox, oz1); edge(lix, iz1c, ix, iz1c); // the high-z end
  edge(ox, oz0, ox, bz0); edge(ox, bz1, ox, oz1);
  edge(ix, iz0c, ix, bz0); edge(ix, bz1, ix, iz1c);
  // the humped bridge from the door over the canal
  const bx0 = ix - 2.5, bx1 = HX1, rise = 5;
  const hump = (x: number) => (x <= bx0 || x >= bx1 ? 0 : rise * Math.sin(Math.PI * (x - bx0) / (bx1 - bx0)));
  {
    const n = 16;
    for (let i = 0; i < n; i++) {
      const xa = bx0 + (i / n) * (bx1 - bx0), xb = bx0 + ((i + 1) / n) * (bx1 - bx0);
      const ya = hump(xa), yb = hump(xb), len = Math.hypot(xb - xa, yb - ya);
      const plank = f.box(len, 0.4, bz1 - bz0, mat('#6b5440'), (xa + xb) / 2, (ya + yb) / 2 - 0.35, dc);
      plank.rotation.z = Math.atan2(yb - ya, xb - xa);
      for (const z of [bz0, bz1]) {
        const r = f.box(len, 0.3, 0.3, gilt, (xa + xb) / 2, (ya + yb) / 2 + 3, z);
        r.rotation.z = plank.rotation.z;
        if (i % 2 === 0) f.box(0.25, 3, 0.25, gilt, xa, ya, z);
      }
    }
    for (const z of [bz0 - 0.2, bz1 + 0.2]) f.solid((bx0 + bx1) / 2, z, bx1 - bx0, 0.4, 0, rise + 4);
    const inv = (wx: number, wz: number) => toLocal(wx, wz);
    extraFloors.push((wx, wz) => {
      const p = inv(wx, wz);
      if (p.z < bz0 || p.z > bz1 || p.x <= bx0 || p.x >= bx1) return null;
      return f.base + hump(p.x);
    });
  }
  // boats gliding round the loop
  const perim = 4 * half + 2 * (zb - za);
  const along = (s: number): V & { a: number } => {
    s = ((s % perim) + perim) % perim;
    const L1 = zb - za, L2 = 2 * half;
    if (s < L1) return { x: Rx, z: za + s, a: 0 };
    s -= L1; if (s < L2) return { x: Rx - s, z: zb, a: -Math.PI / 2 };
    s -= L2; if (s < L1) return { x: Lx, z: zb - s, a: Math.PI };
    s -= L1; return { x: Lx + s, z: za, a: Math.PI / 2 };
  };
  const boats: THREE.Group[] = [];
  for (let i = 0; i < 4; i++) {
    const b = lowBoat(i);
    b.userData = { dynamic: true, s: (i / 4) * perim };
    f.add(b, true);
    boats.push(b);
  }

  // --- The scenes of the centuries, framed and lit along the outer walls ----------
  const scenes = ['CHAOS', 'THE FLOOD', 'EGYPT', 'BABYLON', 'GREECE', 'ROME', 'THE CRUSADES', 'COLUMBUS', 'THE REVOLUTION', 'NEW YORK, 1905'];
  const spots: { x: number; z: number; ry: number }[] = [];
  for (let z = za + 6; z < zb - 4; z += 20) { spots.push({ x: HX0 + 0.3, z, ry: Math.PI / 2 }); }
  for (const x of [MX - 13, MX + 13]) spots.push({ x, z: iz1 - 0.3, ry: Math.PI });
  for (let z = zb - 6; z > za + 4; z -= 20) { if (Math.abs(z - dc) > 10) spots.push({ x: HX1 - 0.3, z, ry: -Math.PI / 2 }); }
  for (const x of [MX + 13, MX - 13]) spots.push({ x, z: iz0 + 0.3, ry: 0 });
  spots.forEach((sp, i) => scenePanel(f, sp, scenes[i % scenes.length], i, gilt));

  // --- The theatre under the dome ---------------------------------------------------
  const tw = mat('#3a2c2a', { roughness: 0.9, side: THREE.DoubleSide });
  const gap = 9 / RT; // door width as an angle
  const WH = 38;
  f.mesh(new THREE.CylinderGeometry(RT, RT, WH, 64, 1, true, Math.PI / 2 + gap / 2, Math.PI * 2 - gap), tw, TX, WH / 2, dzC);
  f.mesh(new THREE.CylinderGeometry(RT, RT, WH - 12, 8, 1, true, Math.PI / 2 - gap / 2, gap), tw, TX, 12 + (WH - 12) / 2, dzC);
  for (const sd of [-1, 1]) { // gilt door jambs
    const a = Math.PI / 2 + sd * gap / 2;
    f.box(0.9, 12, 0.9, gilt, TX + Math.sin(a) * (RT + 0.3), 0, dzC + Math.cos(a) * (RT + 0.3));
  }
  sign(f, 'GENESIS', 9, 1.6, TX + RT + 0.4, 12.8, dzC, Math.PI / 2);
  // colliders round the drum, leaving the door
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    if (Math.abs(((a - Math.PI / 2 + Math.PI) % (Math.PI * 2)) - Math.PI) < gap / 2 + 0.06) continue;
    f.solid(TX + Math.sin(a) * RT, dzC + Math.cos(a) * RT, 4.6, 4.6, 0, WH);
  }
  // the inner dome: a starry sky
  const dome = new THREE.SphereGeometry(RT, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  dome.scale(1, (CH - WH) / RT, 1);
  const stars = starTex();
  f.mesh(dome, new THREE.MeshStandardMaterial({ map: stars, emissiveMap: stars, emissive: '#ffffff', emissiveIntensity: 0.6, roughness: 1, side: THREE.BackSide }), TX, WH, dzC);
  f.mesh(new THREE.CircleGeometry(RT, 48), mat('#2c2420', { roughness: 1 }), TX, 0.14, dzC).rotation.x = -Math.PI / 2;

  // stage on the far (-x) side, a curved painted sky behind it that changes day by day
  const sx0 = TX - RT + 2.5, sx1 = TX - 7, sh = 3.5;
  f.box(sx1 - sx0, sh, 16, mat('#3c2e24'), (sx0 + sx1) / 2, 0, dzC);
  f.box(0.6, 0.4, 16, gilt, sx1, sh - 0.4, dzC);
  f.solid((sx0 + sx1) / 2, dzC, sx1 - sx0, 16, 0, sh + 20);
  const days = genesisDays();
  const skyM = new THREE.MeshStandardMaterial({ map: days[0], emissiveMap: days[0], emissive: '#ffffff', emissiveIntensity: 0.8, roughness: 1, side: THREE.DoubleSide });
  const arc = 1.6;
  const back = new THREE.Mesh(new THREE.CylinderGeometry(RT - 0.6, RT - 0.6, 30, 32, 1, true, Math.PI * 1.5 - arc / 2, arc), skyM);
  back.position.set(TX, sh + 15, dzC);
  f.add(back, true);
  // the volcano, stage left, and the garden with Adam and Eve, stage right
  const rock = mat('#4a3d34', { roughness: 1, flatShading: true });
  const vz = dzC + 4.5, vx = TX - 12;
  f.mesh(new THREE.ConeGeometry(3.6, 6, 9, 1, true), rock, vx, sh + 3, vz);
  const crater = new THREE.MeshStandardMaterial({ color: '#ff6a20', emissive: '#ff6a20', emissiveIntensity: 1.2 });
  const lava = new THREE.Mesh(new THREE.ConeGeometry(1.2, 2.4, 7), crater);
  lava.position.set(vx, sh + 6.6, vz);
  lava.userData.dynamic = true;
  f.add(lava, true);
  const leaf = mat('#2f4a2a', { roughness: 0.9 });
  for (const [tx, tz] of [[TX - 12.5, dzC - 5], [TX - 10, dzC - 6.5], [TX - 13.5, dzC - 2]]) {
    f.cyl(0.35, 0.5, 5, mat('#4a3626'), tx, sh, tz, 6);
    f.sphere(2.2, leaf, tx, sh + 5.6, tz, 8);
  }
  const flesh = mat('#d9b496', { roughness: 0.8 });
  const adam = f.mesh(statue(5.6), flesh, TX - 9.6, sh, dzC - 4); adam.rotation.y = Math.PI / 2;
  const eve = f.mesh(statue(5.2), flesh, TX - 9.6, sh, dzC - 2.2); eve.rotation.y = Math.PI / 2;
  // the lecturer at his lectern, at the foot of the stage
  const lect = f.mesh(statue(5.8), mat('#24221f'), TX - 5.6, 0, dzC + 6.5); lect.rotation.y = Math.PI / 2;
  f.box(1.4, 3.6, 1.6, mat('#5a3e2a'), TX - 4.4, 0, dzC + 6.5);
  f.solid(TX - 5, dzC + 6.5, 2.2, 3, 0, 6);
  // the audience, in rows facing the stage, with a centre aisle from the door
  const folk = ['#3b3a40', '#5a4a3c', '#6d6458', '#2f3a4a', '#7a3b34', '#8b8070'].map((c) => mat(c));
  const benchM = mat('#5a4030');
  for (let rx = -0.5; rx <= 12; rx += 2.6) {
    const x = TX + rx, hw = Math.sqrt((RT - 2) ** 2 - rx * rx) - 1;
    for (const [q0, q1] of [[dzC + 2.2, dzC + hw], [dzC - hw, dzC - 2.2]]) {
      if (q1 - q0 < 2) continue;
      f.box(1.3, 1.5, q1 - q0, benchM, x, 0, (q0 + q1) / 2);
      f.box(0.25, 1.6, q1 - q0, benchM, x + 0.55, 1.5, (q0 + q1) / 2);
      for (let z = q0 + 1; z < q1 - 0.5; z += 2) {
        if (rnd() < 0.4) continue;
        const p = f.mesh(figure(4.3), folk[Math.floor(rnd() * folk.length)], x - 0.1, 0.9, z);
        p.rotation.y = -Math.PI / 2;
      }
      f.solid(x, (q0 + q1) / 2, 2, q1 - q0, 0, 6);
    }
  }

  let t = 0;
  return {
    update(dt: number) {
      t += dt;
      for (const b of boats) {
        const p = along(b.userData.s + t * 2.4);
        b.position.set(p.x, 0.3, p.z);
        b.rotation.y = p.a;
      }
      // a day every eight seconds: chaos, light, waters and land, sun and stars, creatures, man
      const d = Math.floor(t / 8) % days.length;
      if (skyM.map !== days[d]) { skyM.map = days[d]; skyM.emissiveMap = days[d]; skyM.needsUpdate = true; }
      const erupting = d === 2 || d === 3;
      lava.scale.setScalar(erupting ? 1 + 0.4 * Math.abs(Math.sin(t * 6)) : 0.5);
      crater.emissiveIntensity = erupting ? 1.6 : 0.5;
    },
  };
}

function sign(f: Frame, text: string, w: number, h: number, x: number, y: number, z: number, ry: number) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(text, { w: 1024, h: Math.max(64, Math.round((1024 * h) / w)), bg: '#2b2620', fg: '#e8c870', font: 'bold 70px Georgia, serif' }));
  m.position.set(x, y + h / 2, z);
  m.rotation.y = ry;
  f.add(m);
}

/** A low boat for the canal, its riders seated (it must pass under the bridge). */
function lowBoat(i: number) {
  const g = new THREE.Group();
  const hull = mat('#5a3b24', { roughness: 0.7 });
  const h = new THREE.Mesh(new THREE.BoxGeometry(4, 1.1, 9), hull);
  h.position.y = 0.3;
  g.add(h);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(2, 2.6, 4), hull);
  bow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
  bow.scale.set(1, 1, 0.45);
  bow.position.set(0, 0.4, 5.6);
  g.add(bow);
  const clothes = ['#f1ede4', '#2b2a2e', '#3c4a63', '#e8e1d2', '#7d5b5b'];
  for (let k = 0; k < 6; k++) {
    const x = k % 2 ? 0.9 : -0.9, z = -2.6 + Math.floor(k / 2) * 2.4;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 1.3, 6), mat(clothes[(i * 3 + k) % clothes.length]));
    p.position.set(x, 1.4, z);
    g.add(p);
    const hd = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), mat('#d8b08c'));
    hd.position.set(x, 2.35, z);
    g.add(hd);
  }
  return g;
}

/** A framed, lit scene on the outer wall, facing into the canal. */
function scenePanel(f: Frame, sp: { x: number; z: number; ry: number }, title: string, i: number, gilt: THREE.Material) {
  const w = 15, h = 10, y = 3.5;
  const g = new THREE.Group();
  const tex = sceneTex(title, i);
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 1 }));
  pic.position.set(0, y + h / 2, 0.15);
  g.add(pic);
  for (const [bw, bh, bx, by] of [[w + 1.6, 0.8, 0, y - 0.4], [w + 1.6, 0.8, 0, y + h + 0.4], [0.8, h, -w / 2 - 0.4, y + h / 2], [0.8, h, w / 2 + 0.4, y + h / 2]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.6), gilt);
    b.position.set(bx, by, 0.3);
    g.add(b);
  }
  g.position.set(sp.x, 0, sp.z);
  g.rotation.y = sp.ry;
  f.add(g);
}

function canvasTex(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  paint(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A painted scene: a sky, a horizon and silhouettes for its age, with its name below. */
function sceneTex(title: string, i: number) {
  return canvasTex(384, 256, (g) => {
    const skies: [string, string][] = [['#2a1e3a', '#7a4a3a'], ['#3a4656', '#8a9aa6'], ['#d9a85a', '#f3dca0'], ['#c27a4a', '#ecc68a'], ['#6a9ac8', '#dfe8ee'], ['#8a6a8a', '#e6c39a'], ['#5a6a7a', '#c8c0a8'], ['#4a7aa8', '#cfe0ea'], ['#7a5a4a', '#d8b48a'], ['#3a4a6a', '#e0b070']];
    const [a, b] = skies[i % skies.length];
    const gr = g.createLinearGradient(0, 0, 0, 200);
    gr.addColorStop(0, a); gr.addColorStop(1, b);
    g.fillStyle = gr; g.fillRect(0, 0, 384, 256);
    const ground = ['#3a2a2a', '#2a3a48', '#c9a466', '#a8804e', '#7a8a5a', '#8a7a5a', '#6a6a50', '#2a4a6a', '#5a4a3a', '#3a3a3a'][i % 10];
    g.fillStyle = ground; g.fillRect(0, 170, 384, 40);
    g.fillStyle = 'rgba(20,16,14,0.85)';
    const t = title;
    if (t === 'CHAOS') for (let k = 0; k < 18; k++) { g.beginPath(); g.arc(rnd() * 384, rnd() * 200, 8 + rnd() * 24, 0, Math.PI * 2); g.fill(); }
    if (t === 'THE FLOOD') { g.beginPath(); g.moveTo(140, 160); g.lineTo(250, 160); g.lineTo(235, 180); g.lineTo(155, 180); g.fill(); g.fillRect(170, 135, 50, 25); }
    if (t === 'EGYPT') for (const [x, s] of [[110, 70], [210, 90], [300, 55]]) { g.beginPath(); g.moveTo(x - s, 172); g.lineTo(x, 172 - s); g.lineTo(x + s, 172); g.fill(); }
    if (t === 'BABYLON') for (let k = 0; k < 5; k++) g.fillRect(120 + k * 15, 172 - (5 - k) * 22, 150 - k * 30, 22);
    if (t === 'GREECE' || t === 'ROME') {
      g.beginPath(); g.moveTo(100, 95); g.lineTo(192, 60); g.lineTo(284, 95); g.fill(); g.fillRect(100, 95, 184, 10);
      for (let k = 0; k < 8; k++) g.fillRect(106 + k * 23, 105, 10, 60);
      g.fillRect(96, 165, 192, 8);
      if (t === 'ROME') { g.beginPath(); g.arc(320, 140, 30, Math.PI, 0); g.fill(); g.fillRect(290, 140, 60, 32); }
    }
    if (t === 'THE CRUSADES') { g.fillRect(130, 90, 130, 82); for (let k = 0; k < 7; k++) g.fillRect(130 + k * 20, 78, 10, 12); g.fillRect(110, 60, 30, 112); g.fillRect(250, 60, 30, 112); }
    if (t === 'COLUMBUS' || t === 'THE REVOLUTION') {
      g.beginPath(); g.moveTo(130, 160); g.lineTo(260, 160); g.lineTo(240, 182); g.lineTo(150, 182); g.fill();
      for (const x of [160, 195, 230]) { g.fillRect(x, 70, 3, 90); g.fillRect(x - 18, 85, 38, 26); g.fillRect(x - 15, 118, 32, 22); }
    }
    if (t === 'NEW YORK, 1905') for (let k = 0; k < 16; k++) { const hgt = 30 + rnd() * 110; g.fillRect(20 + k * 22, 172 - hgt, 18, hgt); }
    g.fillStyle = '#1b1612'; g.fillRect(0, 210, 384, 46);
    g.fillStyle = '#e8c870'; g.font = 'bold 26px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(title, 192, 233, 360);
  });
}

function starTex() {
  return canvasTex(1024, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#0d1024'); gr.addColorStop(1, '#232846');
    g.fillStyle = gr; g.fillRect(0, 0, 1024, 256);
    for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(255,250,230,${0.4 + rnd() * 0.6})`; g.fillRect(rnd() * 1024, rnd() * 256, 1 + rnd() * 1.5, 1 + rnd() * 1.5); }
  });
}

/** The painted sky behind the stage for each of the six days. */
function genesisDays() {
  const paint = (top: string, bottom: string, extra: (g: CanvasRenderingContext2D) => void) => canvasTex(512, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, top); gr.addColorStop(1, bottom);
    g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
    extra(g);
  });
  return [
    paint('#050508', '#141018', (g) => { for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(80,70,100,${rnd() * 0.3})`; g.beginPath(); g.ellipse(rnd() * 512, rnd() * 256, 60, 20, rnd() * 3, 0, Math.PI * 2); g.fill(); } }),
    paint('#2a2a3a', '#d8d0b0', (g) => { const r = g.createRadialGradient(256, 90, 5, 256, 90, 160); r.addColorStop(0, 'rgba(255,252,235,1)'); r.addColorStop(1, 'rgba(255,252,235,0)'); g.fillStyle = r; g.fillRect(0, 0, 512, 256); }),
    paint('#5a6e86', '#2a4a62', (g) => { g.fillStyle = '#4a5a3a'; g.beginPath(); g.moveTo(0, 200); g.quadraticCurveTo(120, 140, 260, 190); g.lineTo(260, 256); g.lineTo(0, 256); g.fill(); g.fillStyle = '#2d5a70'; g.fillRect(260, 190, 252, 66); }),
    paint('#141a36', '#3a3a5a', (g) => { g.fillStyle = '#ffd77a'; g.beginPath(); g.arc(380, 80, 34, 0, Math.PI * 2); g.fill(); g.fillStyle = '#f2efe0'; g.beginPath(); g.arc(120, 60, 18, 0, Math.PI * 2); g.fill(); for (let k = 0; k < 80; k++) g.fillRect(rnd() * 512, rnd() * 180, 2, 2); }),
    paint('#7aa0c8', '#cfe0d0', (g) => { g.fillStyle = '#4a6a3a'; g.fillRect(0, 200, 512, 56); g.fillStyle = '#2a2a2a'; for (let k = 0; k < 9; k++) { const x = 30 + rnd() * 450, y = 40 + rnd() * 90; g.beginPath(); g.moveTo(x - 10, y); g.lineTo(x, y + 5); g.lineTo(x + 10, y); g.lineTo(x, y + 2); g.fill(); } }),
    paint('#8ab4d8', '#f0e6c0', (g) => { g.fillStyle = '#3f6a32'; g.fillRect(0, 196, 512, 60); for (let k = 0; k < 12; k++) { g.fillStyle = '#2f5226'; g.beginPath(); g.arc(20 + k * 44, 190, 26, 0, Math.PI * 2); g.fill(); } }),
  ];
}

function billboardTex() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 334;
  const g = c.getContext('2d')!;
  g.fillStyle = '#14110e';
  g.fillRect(0, 0, 1024, 334);
  g.strokeStyle = '#e9e1cc';
  g.lineWidth = 10;
  g.strokeRect(12, 12, 1000, 310);
  // Gold-medal roundel at the left
  g.beginPath();
  g.arc(120, 167, 92, 0, Math.PI * 2);
  g.fillStyle = '#e9e1cc';
  g.fill();
  g.fillStyle = '#14110e';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 28px Georgia, serif';
  g.fillText('GOLD', 120, 120);
  g.fillText('MEDAL', 120, 152);
  g.font = '22px Georgia, serif';
  g.fillText('ST. LOUIS', 120, 194);
  g.fillText('1904', 120, 222);
  g.fillStyle = '#f3ecd8';
  g.font = 'bold 170px Georgia, serif';
  g.fillText('HUNTER', 610, 120, 740);
  g.fillText('RYE', 680, 262, 600);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
