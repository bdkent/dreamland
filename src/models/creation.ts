import * as THREE from 'three';
import { BuildCtx, mat } from '../kit';
import { Block } from '../siteplan';
import { Frame } from './frame';
import { awning, band, bulbRect, dark, flag, gold, trim, white } from './common';
import { bulbText, signMat, windowsMat } from './ornament';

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
  f.box(W, H, hallZ1 - hallZ0, wall, 0, 0, hallC);
  f.box(W + 1, 0.6, hallZ1 - hallZ0 + 1, mat('#cfc6b4'), 0, H, hallC);
  f.solid(0, hallC, W, hallZ1 - hallZ0, 0, H + 4);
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
      f.box(0.5, Math.hypot(by + bh - H, 6), 0.5, steel, x, H, bz - 4).rotation.x = -0.36;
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
