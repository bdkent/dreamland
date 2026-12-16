import * as THREE from 'three';
import { BuildCtx, mat } from '../kit';
import { Block } from '../siteplan';
import { Frame } from './frame';
import { awning, bulbRect, trim, white } from './common';
import { signMat, windowsMat } from './ornament';

// The shops on Surf Avenue just WEST of the entrance arch, from the 1908
// Wemlinger photograph "Entrance to Dreamland" (looking south from Surf
// Avenue, not mirrored: the angel stands on the east side of the opening and
// the shops are on the right). A two-storey row: the Mutual Cigar Stores branch
// nearest the arch with its CIGARS AT CITY PRICES banner, Zeller's Coney Island
// Pharmacy, Reid's Ice Cream and soda; over them, on a steel frame, the big
// HUNTER RYE billboard (gold medal, St. Louis 1904). Photo-based; the row's
// length and depth are our guess. Bostock's arena stands back behind it.
export function buildSurfShops(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, 'north');
  const { W, D } = f;
  const zf = D / 2;
  const shopH = 26;
  const wall = white();
  const tr = trim();
  f.box(W, shopH, D, wall, 0, 0, 0);
  f.solid(0, 0, W, D, 0, shopH + 4);
  f.box(W + 1, 2.4, 2, tr, 0, shopH - 1.2, zf + 0.6);
  f.box(W + 1, 1, 1.4, tr, 0, 12.6, zf + 0.4);
  f.box(W + 1, 0.6, D + 1, mat('#8f8676'), 0, shopH, 0);
  const up = new THREE.Mesh(new THREE.PlaneGeometry(W - 2, 9), windowsMat(10, 1, '#ece5d4', '#3d4148'));
  up.position.set(0, 15.6 + 4.5, zf + 0.05);
  f.add(up);
  const shops: { name: string; w: number; awn: boolean }[] = [
    { name: 'MUTUAL CIGAR STORES CO.', w: 18, awn: true },
    { name: "ZELLER'S  CONEY ISLAND PHARMACY", w: 28, awn: false },
    { name: "REID'S ICE CREAM", w: 16, awn: true },
    { name: 'SODA', w: W - 62, awn: true },
  ];
  let x = -W / 2;
  const glass = mat('#2f3a40', { roughness: 0.2, metalness: 0.3 });
  const frame = mat('#4a3b2c', { roughness: 0.7 });
  for (const s of shops) {
    const cx = x + s.w / 2;
    f.box(s.w - 3, 9.5, 0.4, glass, cx, 0.8, zf + 0.1);
    f.box(s.w - 2, 0.8, 0.8, frame, cx, 0, zf + 0.3);
    f.box(s.w - 2, 0.6, 0.8, frame, cx, 10.3, zf + 0.3);
    for (const k of [-0.5, 0, 0.5]) f.box(0.5, 9.5, 0.6, frame, cx + k * (s.w - 3), 0.8, zf + 0.3);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(s.w - 1.5, 2.2), signMat(s.name, { w: 1024, h: 96, bg: '#1f1a15', fg: '#efe6cf', font: 'bold 60px Georgia, serif' }));
    sg.position.set(cx, 11.6, zf + 0.9);
    f.add(sg);
    if (s.awn) awning(f, cx, 11, zf + 0.6, s.w - 2, 5, 2.5);
    f.box(1.2, shopH, 1.2, tr, x, 0, zf + 0.2);
    x += s.w;
  }
  f.box(1.2, shopH, 1.2, tr, W / 2, 0, zf + 0.2);
  // the cigar banner strung out in front of the cigar store, and Reid's corner board
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.6), signMat('CIGARS AT CITY PRICES', { w: 1024, h: 256, bg: '#f2ede0', fg: '#1d1915', font: 'bold 92px Georgia, serif', border: '#1d1915' }));
  banner.position.set(-W / 2 + 9, 14.6, zf + 1.2);
  f.add(banner);
  const reid = new THREE.Mesh(new THREE.PlaneGeometry(5, 4), signMat("REID'S ICE CREAM", { w: 512, h: 400, bg: '#1f1a15', fg: '#efe6cf', font: 'bold 80px Georgia, serif', border: '#efe6cf' }));
  reid.position.set(-W / 2 + 18 + 28 + 8, shopH + 3, zf + 0.8);
  f.add(reid);
  bulbRect(f, 0, 13.2, W, shopH - 13.2, zf + 1.3, 2.2);

  // --- the HUNTER RYE billboard on a steel frame over the row
  {
    const bw = 46, bh = 15, by = shopH + 8, bz = zf - 6;
    const steel = mat('#4d4a45', { metalness: 0.5, roughness: 0.6 });
    for (const px of [-bw / 2 + 2, -bw / 6, bw / 6, bw / 2 - 2]) {
      f.box(0.6, by + bh - shopH, 0.6, steel, px - 6, shopH, bz - 0.6);
      f.box(0.5, Math.hypot(by + bh - shopH, 6), 0.5, steel, px - 6, shopH, bz - 4).rotation.x = Math.atan2(6, by + bh - shopH) * 0.98;
    }
    for (let y = shopH + 2; y < by; y += 2.5) f.box(bw, 0.3, 0.3, steel, -6, y, bz - 0.6);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(bw, bh), new THREE.MeshStandardMaterial({ map: billboardTex(), roughness: 0.8 }));
    board.position.set(-6, by + bh / 2, bz);
    f.add(board);
    f.box(bw, bh, 0.4, steel, -6, by, bz - 0.4);
    f.box(bw, 0.8, 4, steel, -6, by - 0.8, bz + 1.5);
    for (let px = -bw / 2 + 3; px <= bw / 2 - 3; px += 6) f.bulb(px - 6, by - 0.4, bz + 3);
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
