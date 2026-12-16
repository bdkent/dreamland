import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ridersMesh } from '../look/crowd';
import { BuildCtx, extraFloors, mat } from '../kit';
import { Block } from '../siteplan';
import { Frame } from './frame';
import { eye, registerRide } from '../rides';
import { awning, band, bulbRect, dark, flag, gold, trim, white } from './common';
import { bulbText, figure, signMat, statue, windowsMat } from './ornament';
import { horseGeo } from './flamesset';

// Creation (1905), on Surf Avenue east of the main entrance arch.
//
// The show hall for Roltair's "Creation", brought from the 1904 St. Louis
// fair: 90 ft to the top of its dome (Princeton Graphic Arts, after the
// 1905 New York Tribune). The 1908 photograph "Entrance to Dreamland"
// shows the hall's Surf Avenue end just east of the arch: a tall, plain
// staff wall over a two-storey range of pointed windows and awnings; the
// shops and the HUNTER RYE billboard stand west of the arch (surfshops.ts). The winged figure that fronted the show in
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

  // --- The Surf Avenue range ---------------------------------------------------
  // The 1908 Wemlinger photograph (looking south, not mirrored) shows the shops
  // and the HUNTER RYE billboard WEST of the arch (surfshops.ts). East of it is
  // a two-storey front with a row of pointed, traceried windows over awnings,
  // which this range follows; its signs are unreadable in the photograph.
  const sz = zf - shopD / 2;
  f.box(W, shopH, shopD, wall, 0, 0, sz);
  f.solid(0, sz, W, shopD, 0, shopH + 4);
  f.box(W + 1, 2.4, 2, tr, 0, shopH - 1.2, zf + 0.6);
  f.box(W + 1, 1, 1.4, tr, 0, 12.6, zf + 0.4);
  const nb = 8, bayW = W / nb;
  for (let i = 0; i < nb; i++) {
    const cx = -W / 2 + bayW * (i + 0.5);
    // upper floor: a pointed window with a cusped head and a moulded frame
    const pts: THREE.Vector2[] = [new THREE.Vector2(-2, 0)];
    for (let k = 0; k <= 12; k++) { const t = k / 12, a2 = Math.PI * (1 - t); pts.push(new THREE.Vector2(Math.cos(a2) * 2, 5 + Math.sin(a2) * 3 * (1 - Math.abs(Math.cos(a2)) * 0.25))); }
    pts.push(new THREE.Vector2(2, 0));
    f.mesh(new THREE.ShapeGeometry(new THREE.Shape(pts)), dark(), cx, 15, zf + 0.12);
    f.box(0.3, 7, 0.3, tr, cx, 15, zf + 0.25);
    f.box(5.4, 0.6, 0.8, tr, cx, 14.6, zf + 0.4);
    f.box(0.8, 9.6, 0.8, tr, cx - bayW / 2, 13.4, zf + 0.4);
    f.mesh(new THREE.ConeGeometry(0.5, 1.6, 6), tr, cx - bayW / 2, shopH + 1.9, zf + 0.6);
    // ground floor: shop windows under a run of awnings
    f.box(bayW - 2, 9.5, 0.4, mat('#2f3a40', { roughness: 0.2, metalness: 0.3 }), cx, 0.8, zf + 0.1);
    f.box(0.6, 10.3, 0.8, mat('#4a3b2c'), cx - bayW / 2, 0, zf + 0.3);
    awning(f, cx, 11, zf + 0.6, bayW - 1, 5, 2.5);
  }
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

  // The stage: "a circle of stages ... The wheel is turned by electricity, revealing
  // one stage after another through the huge proscenium arch" (Smith's Magazine,
  // Sept. 1905; the scheme of patent US754532). Six stages on a wheel behind the
  // arch, one for each day, each a small set walled off from the next and
  // painted with its own sky; the wheel turns to bring the next one round.
  const sh = 3.5, WR = 7.8, PX = TX - 1, WC = PX - WR - 0.2;
  const ow = 4.6, oTop = sh + 7; // the arch opening: half-width and springing height
  {
    const half = Math.sqrt(RT * RT - (PX - TX) ** 2) + 0.2;
    const pw = new THREE.Shape();
    pw.moveTo(-half, 0); pw.lineTo(half, 0); pw.lineTo(half, WH); pw.lineTo(-half, WH); pw.closePath();
    const hole = new THREE.Path();
    hole.moveTo(-ow, sh); hole.lineTo(ow, sh); hole.lineTo(ow, oTop); hole.absarc(0, oTop, ow, 0, Math.PI, false); hole.lineTo(-ow, sh);
    pw.holes.push(hole);
    f.mesh(new THREE.ExtrudeGeometry(pw, { depth: 1, bevelEnabled: false, curveSegments: 20 }).rotateY(Math.PI / 2), mat('#3a1e1c', { roughness: 0.85 }), PX - 0.5, 0, dzC);
    f.solid(PX, dzC, 1.2, half * 2, 0, WH);
    // gilt mouldings round the opening, columns and an entablature, and the red drapes
    f.mesh(new THREE.TorusGeometry(ow + 0.4, 0.35, 6, 24, Math.PI).rotateY(Math.PI / 2), gilt, PX + 0.6, oTop, dzC);
    const pTop = oTop + ow + 3.4;
    for (const sz of [-1, 1]) {
      f.box(0.7, oTop - sh, 0.7, gilt, PX + 0.6, sh, dzC + sz * (ow + 0.4));
      f.cyl(0.55, 0.65, pTop - 1, gilt, PX + 0.9, 0, dzC + sz * (ow + 2.6), 12);
      f.box(1.6, 1, 1.6, gilt, PX + 0.9, pTop - 1, dzC + sz * (ow + 2.6));
      f.box(1.4, 1, 1.4, gilt, PX + 0.9, 0, dzC + sz * (ow + 2.6));
      const drape = new THREE.CylinderGeometry(0.7, 1.3, oTop - sh + 2.5, 10, 1, false, 0, Math.PI);
      f.mesh(drape, mat('#8a1f22', { roughness: 0.9 }), PX + 0.2, sh + (oTop - sh + 2.5) / 2, dzC + sz * (ow - 0.8)).rotation.y = -Math.PI / 2;
    }
    f.box(1.2, 1.2, (ow + 3.6) * 2, gilt, PX + 0.8, pTop, dzC);
    sign(f, 'CREATION', 7, 1.2, PX + 1.45, pTop - 2.2, dzC, Math.PI / 2);
    // the stage apron in front of the arch, with footlights
    f.box(2.2, sh, ow * 2 + 3, mat('#3c2e24'), PX + 1.6, 0, dzC);
    f.box(0.4, 0.4, ow * 2 + 2, gilt, PX + 2.6, sh - 0.4, dzC);
    for (let k = -4; k <= 4; k++) f.sphere(0.22, mat('#fff0c0', { emissive: '#ffe0a0', emissiveIntensity: 1.5 }), PX + 2.4, sh + 0.2, dzC + k, 6);
    f.solid(PX + 1.6, dzC, 2.2, ow * 2 + 3, 0, sh + 20);
  }
  // the wheel's deck (round, so it needn't turn to look turning) and the hub
  f.cyl(WR, WR, sh, mat('#2c2420', { roughness: 1 }), WC, 0, dzC, 40);
  const days = genesisDays();
  const wheel = new THREE.Group();
  wheel.position.set(WC, sh, dzC);
  wheel.userData.dynamic = true;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 13, 12), mat('#1e1a17'));
  hub.position.y = 6.5;
  wheel.add(hub);
  const piece = (parent: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ry = 0) => {
    const me = new THREE.Mesh(geo, m);
    me.position.set(x, y, z);
    me.rotation.y = ry;
    parent.add(me);
    return me;
  };
  const partM = mat('#2a221d');
  const SEC = Math.PI / 3, WALLH = 12.5;
  for (let k = 0; k < 6; k++) {
    // the partition between stage k and k+1
    const a = k * SEC + SEC / 2;
    piece(wheel, new THREE.BoxGeometry(WR - 1.4, WALLH, 0.3), partM, Math.cos(a) * (WR + 1.4) / 2, WALLH / 2, Math.sin(a) * (WR + 1.4) / 2, -a);
  }
  const rock = mat('#4a3d34', { roughness: 1, flatShading: true });
  const leaf = mat('#2f4a2a', { roughness: 0.9 }), trunk = mat('#4a3626');
  const flesh = mat('#d9b496', { roughness: 0.8 });
  const glows = new Map<string, THREE.MeshStandardMaterial>();
  const glow = (c: string, i = 1.4) => {
    const key = c + i;
    if (!glows.has(key)) glows.set(key, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i }));
    return glows.get(key)!;
  };
  const tree = (st: THREE.Object3D, x: number, z: number, h: number) => {
    piece(st, new THREE.CylinderGeometry(0.2, 0.3, h, 6), trunk, x, h / 2, z);
    piece(st, new THREE.SphereGeometry(h * 0.32, 8, 6), leaf, x, h + h * 0.15, z);
  };
  const lavaM = glow('#ff6a20', 1.4);
  for (let k = 0; k < 6; k++) {
    const st = new THREE.Group();
    st.rotation.y = -k * SEC;
    wheel.add(st);
    // the stage's painted sky: on the back (round the hub) and on both partitions
    const skyM = new THREE.MeshStandardMaterial({ map: days[k], emissiveMap: days[k], emissive: '#ffffff', emissiveIntensity: 0.75, roughness: 1, side: THREE.DoubleSide });
    const bw = 2 * 1.9 * Math.tan(SEC / 2);
    piece(st, new THREE.PlaneGeometry(bw, WALLH), skyM, 1.9, WALLH / 2, 0, -Math.PI / 2);
    for (const sd of [-1, 1]) {
      const a = sd * SEC / 2, len = WR - 1.6, rm = (WR + 1.6) / 2, off = 0.2;
      // inset from the partition, facing into this stage
      const px = Math.cos(a) * rm + sd * Math.sin(a) * off, pz = Math.sin(a) * rm - sd * Math.cos(a) * off;
      piece(st, new THREE.PlaneGeometry(len, WALLH), skyM, px, WALLH / 2, pz, -a);
    }
    // what stands on each stage
    if (k === 0) {
      // chaos: darkness and rolling vapour
      for (let i = 0; i < 7; i++) piece(st, new THREE.SphereGeometry(0.9 + (i % 3) * 0.4, 8, 6), glow('#3a3448', 0.4), 3 + (i % 4) * 1.1, 1 + (i % 3) * 1.6, (i % 2 ? 1 : -1) * (i % 3) * 0.7);
    } else if (k === 1) {
      // "Let there be light"
      piece(st, new THREE.SphereGeometry(1.2, 14, 10), glow('#fff4d0', 2.2), 3.4, 6, 0);
      for (let i = 0; i < 6; i++) piece(st, new THREE.SphereGeometry(0.8 + (i % 2) * 0.5, 8, 6), glow('#9a98a8', 0.5), 4 + (i % 3) * 1.2, 2.5 + (i % 2) * 2, (i - 2.5) * 0.7);
    } else if (k === 2) {
      // the waters gathered and the dry land, with the volcano
      piece(st, new THREE.CircleGeometry(WR - 0.3, 20, -SEC / 2, SEC).rotateX(-Math.PI / 2), mat('#2d5a70', { roughness: 0.2, metalness: 0.3 }), 0, 0.05, 0);
      piece(st, new THREE.ConeGeometry(2.2, 4.4, 9, 1, true), rock, 3.6, 2.2, -0.8);
      piece(st, new THREE.ConeGeometry(0.8, 1.6, 7), lavaM, 3.6, 4.6, -0.8);
      piece(st, new THREE.SphereGeometry(1.6, 8, 6).scale(1.6, 0.5, 1), mat('#4a5a3a'), 5.5, 0.2, 1.2);
    } else if (k === 3) {
      // the sun, the moon and the stars
      piece(st, new THREE.SphereGeometry(1.1, 14, 10), glow('#ffd77a', 1.8), 3.2, 7.5, -1);
      piece(st, new THREE.SphereGeometry(0.7, 14, 10), glow('#f2efe0', 1.2), 3.8, 6, 1.3);
      for (let i = 0; i < 14; i++) piece(st, new THREE.SphereGeometry(0.08, 4, 3), glow('#ffffff', 2), 2.4 + (i * 0.37) % 4, 4 + (i * 1.7) % 6, ((i * 0.53) % 2.4) - 1.2);
    } else if (k === 4) {
      // the creatures: beasts in a meadow and birds in the air
      piece(st, new THREE.CircleGeometry(WR - 0.3, 20, -SEC / 2, SEC).rotateX(-Math.PI / 2), mat('#4a6a3a'), 0, 0.05, 0);
      const hg = horseGeo();
      piece(st, hg, mat('#6a4a32'), 4.5, 0, -0.8, 0.6).scale.setScalar(0.5);
      piece(st, hg, mat('#d8d0c4'), 5.6, 0, 1.2, -0.9).scale.setScalar(0.45);
      for (let i = 0; i < 5; i++) piece(st, new THREE.ConeGeometry(0.15, 0.7, 4).rotateZ(Math.PI / 2), partM, 3 + i * 0.8, 6 + (i % 2), (i - 2) * 0.5);
      tree(st, 3, 1.2, 4);
    } else {
      // the Garden of Eden, with Adam and Eve
      piece(st, new THREE.CircleGeometry(WR - 0.3, 20, -SEC / 2, SEC).rotateX(-Math.PI / 2), mat('#3f6a32'), 0, 0.05, 0);
      tree(st, 2.8, -1, 5); tree(st, 3.2, 1.2, 4.6); tree(st, 4.4, -2.2, 4.2);
      const adam = piece(st, statue(5.2), flesh, 5.2, 0, -0.9); adam.rotation.y = Math.PI / 2;
      const eve = piece(st, statue(4.8), flesh, 5.2, 0, 0.9); eve.rotation.y = Math.PI / 2;
    }
  }
  mergeByMaterial(wheel);
  f.add(wheel, true);
  // the lecturer at his lectern, beside the apron
  f.add(ridersMesh([{ x: PX + 1.4, y: 0.14, z: dzC + ow + 4.6, ry: Math.PI / 2, standing: true, suit: '#24221f', sex: 'man' }], 54), true);
  f.box(1.4, 3.6, 1.6, mat('#5a3e2a'), PX + 2.6, 0, dzC + ow + 4.6);
  f.solid(PX + 2, dzC + ow + 4.6, 2.2, 3, 0, 6);
  // the audience, in rows facing the stage, with a centre aisle from the door
  const folk = ['#3b3a40', '#5a4a3c', '#6d6458', '#2f3a4a', '#7a3b34', '#8b8070'].map((c) => mat(c));
  const benchM = mat('#5a4030');
  for (let rx = 3.4; rx <= 13; rx += 2.6) {
    const x = TX + rx, hw = Math.sqrt((RT - 2) ** 2 - rx * rx) - 1;
    for (const [q0, q1] of [[dzC + 2.2, dzC + hw], [dzC - hw, dzC - 2.2]]) {
      if (q1 - q0 < 2) continue;
      f.box(1.3, 1.5, q1 - q0, benchM, x, 0, (q0 + q1) / 2);
      f.box(0.25, 1.6, q1 - q0, benchM, x + 0.55, 1.5, (q0 + q1) / 2);
      const seats = [];
      for (let z = q0 + 1; z < q1 - 0.5; z += 2) {
        if (rnd() < 0.4) continue;
        seats.push({ x: x + 0.25, y: 1.5, z, ry: -Math.PI / 2, scale: 0.92 });
      }
      if (seats.length) f.add(ridersMesh(seats, Math.floor(x * 13 + q0)), true);
      f.solid(x, (q0 + q1) / 2, 2, q1 - q0, 0, 6);
    }
  }

  // The visitor's boat is boat 0 (see src/rides.ts): it starts abreast of the
  // door and goes once round the canal, the others keeping their spacing.
  let t = 0, t0 = 0;
  const SPEED = 2.4;
  const seat = eye(boats[0], 0, 2.9, 3.6, Math.PI);
  const out = f.w(W / 2 + 5, 0, dc), door = f.w(W / 2 - 4, 0, dc), inner = f.w(Rx - 8, 0, dc);
  const yawIn = Math.atan2(out.x - door.x, out.z - door.z); // facing the door from the passage
  registerRide({
    id: 'creation',
    name: 'Creation',
    note: 'By boat round the canal, past the scenes of the centuries.',
    board: [{ x: out.x, y: 0, z: out.z, r: 10 }, { x: inner.x, y: 0, z: inner.z, r: 22 }],
    stand: { x: out.x, y: 0, z: out.z, yaw: yawIn },
    exit: { x: out.x, y: 0, z: out.z, yaw: yawIn + Math.PI },
    begin() {
      t0 = t;
      const s0 = THREE.MathUtils.clamp(dc - za, 0, zb - za) - t * SPEED;
      boats.forEach((b, i) => { b.userData.s = s0 + (i / boats.length) * perim; });
    },
    seat: () => ((t - t0) * SPEED < perim - 4 ? seat : null),
  });
  return {
    update(dt: number) {
      t += dt;
      for (const b of boats) {
        const p = along(b.userData.s + t * SPEED);
        b.position.set(p.x, 0.3, p.z);
        b.rotation.y = p.a;
      }
      // the wheel brings a new day round every ten seconds, turning for the last three
      const ph = t / 10, k = Math.floor(ph), fr = THREE.MathUtils.smoothstep(ph - k, 0.7, 1);
      wheel.rotation.y = ((k + fr) % 6) * SEC;
      lavaM.emissiveIntensity = 1.2 + 0.5 * Math.abs(Math.sin(t * 5));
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
  // Six riders sitting low in the boat, facing the bow (+z), small enough to clear the bridge
  g.add(ridersMesh([0, 1, 2, 3, 4, 5].map((k) => ({ x: k % 2 ? 0.9 : -0.9, y: 0.55, z: -2.9 + Math.floor(k / 2) * 2.4, ry: 0, scale: 0.78 })), i + 61));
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

/** Collapse a group's meshes into one mesh per material (positions, normals, uvs), keeping the group's own transform. */
function mergeByMaterial(g: THREE.Group) {
  g.updateMatrixWorld(true);
  const inv = g.matrixWorld.clone().invert();
  const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const meshes: THREE.Mesh[] = [];
  g.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
  for (const m of meshes) {
    let geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') geo.deleteAttribute(k);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    if (!geo.attributes.normal) geo.computeVertexNormals();
    geo = geo.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    const mat = m.material as THREE.Material;
    if (!byMat.has(mat)) byMat.set(mat, []);
    byMat.get(mat)!.push(geo);
    m.removeFromParent();
  }
  for (const c of [...g.children]) g.remove(c);
  // plain coloured materials (no map, no glow) share one vertex-coloured material
  const plain: THREE.BufferGeometry[] = [];
  for (const [m, geos] of [...byMat]) {
    const sm = m as THREE.MeshStandardMaterial;
    if (!sm.isMeshStandardMaterial || sm.map || sm.emissive.getHex() !== 0 || sm.transparent) continue;
    for (const geo of geos) {
      const n = geo.attributes.position.count, col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) col.set([sm.color.r, sm.color.g, sm.color.b], i * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      plain.push(geo);
    }
    byMat.delete(m);
  }
  for (const [m, geos] of byMat) {
    for (const geo of geos) geo.deleteAttribute('color');
    const merged = mergeGeometries(geos);
    if (merged) g.add(new THREE.Mesh(merged, m));
  }
  if (plain.length) {
    const merged = mergeGeometries(plain);
    if (merged) g.add(new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })));
  }
}
