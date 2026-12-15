import * as THREE from 'three';
import { BuildCtx, mat } from '../kit';
import { Block } from '../siteplan';
import { Frame } from './frame';
import { arcade, band, bulbRect, dark, facingFor, flag, gold, trim, white } from './common';
import { sign } from './eastside';
import { figure, gableRoof, pointedArch, reliefText, seatedLion, spire, statue, tiled, turned } from './ornament';

// The north row, between Surf Avenue and the tower: Bostock's Arena, the Baby
// Incubators and Our Boys in Blue.

// --- Bostock's Arena -----------------------------------------------------------
// From "Bostock, Dreamland" (4a12425, 1905) and the souvenir book plates
// "Bostock's" and "The Stage and Lions" (pp.50-51, c.1906): a triumphal-arch
// frontispiece whose tall round arch holds a fluted half-dome studded with
// bulbs, a screen of windows under it and the BOSTOCK / THE ANIMAL KING sign
// over the doors; framed animal paintings on the piers; a stepped attic with a
// dark BOSTOCK panel in raised letters, urns on the corner pedestals and three
// seated lions round a torch-bearing figure on top. The wings are two-step: a
// low terrace front with posters and lions on its corners, and behind it a
// taller hall of big many-paned windows between pilasters under a balustrade.
// Behind the front, the round arena (165 ft, per the atlas): tiered seats
// round a caged ring (p.51).
export function buildBostock(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const z = D / 2;
  const wall = white();
  const cream = trim();
  const fd = 30, FH = 34;
  // the arena drum behind the front range
  const r = Math.min(W, D) / 2 - 2;
  const dz = -fd / 2 + 2;
  f.cyl(r, r, 40, mat('#ece5d5'), 0, 0, dz, 48);
  f.mesh(new THREE.ConeGeometry(r + 2, 22, 48), mat('#8f8676'), 0, 51, dz);
  f.cyl(6, 6, 6, white(), 0, 60, dz, 16);
  f.mesh(new THREE.SphereGeometry(6.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), white(), 0, 66, dz);
  flag(f, 0, 72, dz, 14);
  f.cyl(r + 1.5, r + 1.5, 2, cream, 0, 39, dz, 48);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    f.bulb(Math.cos(a) * (r + 2), 41.2, dz + Math.sin(a) * (r + 2));
  }
  // pilasters round the drum
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    f.box(2, 38, 1, cream, Math.cos(a) * (r + 0.3), 0, dz + Math.sin(a) * (r + 0.3), -a + Math.PI / 2);
  }
  f.solid(0, dz, r * 2, r * 2, 0, 60);

  // --- Wings: terrace front and the windowed hall behind -----------------------
  const AW = 58;
  const wingW = (W - AW) / 2;
  const terD = 9, terH = 11;
  const posters = [mat('#7c5a3e'), mat('#5d6b4f'), mat('#8a4a33'), mat('#4e5a6e')];
  for (const sx of [-1, 1]) {
    const cx = sx * (AW / 2 + wingW / 2);
    // hall behind
    f.box(wingW, FH, fd - terD, wall, cx, 0, z - terD - (fd - terD) / 2);
    const nWin = 4, bay = wingW / nWin;
    for (let i = 0; i < nWin; i++) {
      const x = cx - wingW / 2 + bay * (i + 0.5);
      f.box(bay - 5, 16, 0.3, windowGrid(), x, terH + 3, z - terD + 0.05);
      f.box(bay - 3.6, 0.8, 1.2, cream, x, terH + 2.4, z - terD + 0.4);
      f.box(bay - 3.6, 1.2, 0.8, cream, x, terH + 19, z - terD + 0.3);
    }
    for (let i = 0; i <= nWin; i++) {
      const x = cx - wingW / 2 + bay * i;
      f.box(2, FH - terH - 4, 1, cream, x, terH, z - terD + 0.4);
      f.mesh(turned([[1, 0], [1.5, 0.8], [1.6, 1.4], [0, 1.4]], 8), cream, x, FH - 4.4, z - terD + 0.6);
    }
    band(f, wingW + 1, FH - 3, z - terD, cream, 1.6, 2.2, cx);
    f.balustrade(cream, cx - wingW / 2, z - terD - 0.4, cx + wingW / 2, z - terD - 0.4, FH - 1.4);
    // terrace front
    f.box(wingW, terH, terD, wall, cx, 0, z - terD / 2);
    for (let i = 0; i < nWin; i++) {
      const x = cx - wingW / 2 + bay * (i + 0.5);
      f.box(6, 7.4, 0.5, cream, x, 1.6, z + 0.15);
      f.box(5, 6.4, 0.3, posters[(i + (sx > 0 ? 2 : 0)) % 4], x, 2.1, z + 0.35);
    }
    band(f, wingW + 1, terH - 1, z, cream, 1, 1.6, cx);
    f.balustrade(cream, cx - wingW / 2 + 1, z - 0.6, cx + wingW / 2 - 1, z - 0.6, terH);
    for (const lx of [cx - wingW / 2 + 2.4, cx + wingW / 2 - 2.4]) {
      f.box(4, 2, 4.6, cream, lx, terH, z - 2.4);
      f.mesh(seatedLion(6), wall, lx, terH + 2, z - 2.4);
    }
    f.bulbLine(cx - wingW / 2, terH + 0.2, z + 0.7, cx + wingW / 2, terH + 0.2, z + 0.7, 1.6);
    f.bulbLine(cx - wingW / 2, FH - 0.6, z - terD + 1.4, cx + wingW / 2, FH - 0.6, z - terD + 1.4, 1.6);
  }
  f.solid(0, z - fd / 2, W, fd, 0, FH + 4);

  // --- The triumphal arch ----------------------------------------------------------
  const AH = 53, ow = 27, spring = 24;
  const crown = spring + ow / 2;
  const front = z + 4;
  const s = new THREE.Shape([new THREE.Vector2(-AW / 2, 0), new THREE.Vector2(AW / 2, 0), new THREE.Vector2(AW / 2, AH), new THREE.Vector2(-AW / 2, AH)]);
  s.holes.push(new THREE.Path(archHole(ow, crown)));
  const ag = new THREE.ExtrudeGeometry(s, { depth: 8, bevelEnabled: false });
  ag.translate(0, 0, -8);
  f.mesh(ag, wall, 0, 0, front);
  // archivolt with a bead row, and a keystone
  f.mesh(new THREE.TorusGeometry(ow / 2 + 0.9, 0.9, 8, 32, Math.PI), cream, 0, spring, front + 0.3);
  for (let k = 0; k <= 28; k++) { const a = Math.PI - (k / 28) * Math.PI; f.sphere(0.32, cream, Math.cos(a) * (ow / 2 + 2.1), spring + Math.sin(a) * (ow / 2 + 2.1), front + 0.2, 6); }
  f.box(2.6, 4, 1.4, cream, 0, crown - 0.4, front + 0.3);
  // fluted half-dome inside the arch, bulbs down its ribs
  const R = ow / 2, rec = R; // the recess is as deep as the dome's radius
  const fluted = new THREE.SphereGeometry(R, 28, 10, Math.PI, Math.PI, 0, Math.PI / 2);
  f.mesh(fluted, mat('#ece4d2', { flatShading: true, side: THREE.DoubleSide }), 0, spring, front);
  for (let m = 1; m < 14; m++) {
    const th = (m / 14) * Math.PI;
    for (let k = 1; k <= 6; k++) {
      const ph = (k / 6.4) * (Math.PI / 2);
      const rr = (R - 0.4) * Math.sin(ph);
      f.bulb(Math.cos(th) * rr, spring + Math.sin(th) * rr, front - (R - 0.4) * Math.cos(ph));
    }
  }
  // the screen under the dome: a row of windows, the sign, the doors
  const sz = front - rec;
  f.box(ow, spring, 1, mat('#ddd4c1'), 0, 0, sz - 0.5);
  f.box(ow - 2, 4.6, 0.3, windowGrid(), 0, spring - 5.2, sz + 0.1);
  f.box(ow - 6, 12, 0.6, mat('#2e2822'), 0, 0, sz + 0.1);
  f.box(ow - 4, 3.6, 0.8, mat('#2c2622'), 0, 12, sz + 0.4);
  f.mesh(reliefText('BOSTOCK', 2.4, 0.3, { maxWidth: ow - 7 }), mat('#f3ecd8'), 0, 12.6, sz + 1.1);
  f.box(ow - 4, 1.4, 0.6, mat('#f3ecd8'), 0, 10.5, sz + 0.5);
  sign(f, 'THE ANIMAL KING', ow - 5, 1.2, 0, 10.6, sz + 0.85, { bg: '#f3ecd8', fg: '#2a2520', font: 'bold 70px Georgia, serif' });
  f.bulbLine(-ow / 2 + 2, 15.9, sz + 1.2, ow / 2 - 2, 15.9, sz + 1.2, 1.2);
  // tall admission boards either side of the doors
  for (const sx of [-1, 1]) {
    f.box(2.4, 9, 0.4, mat('#2b2a2c'), sx * (ow / 2 - 2.2), 1, sz + 1);
    f.box(1.6, 1.6, 0.4, mat('#f3ecd8'), sx * (ow / 2 - 2.2), 8.4, sz + 1.2);
  }
  // reveals of the arch
  for (const sx of [-1, 1]) f.box(0.5, spring, rec, mat('#e4dbc8'), sx * (ow / 2 - 0.25), 0, front - rec / 2);
  // piers: framed pilaster panels with an animal painting in each
  for (const sx of [-1, 1]) {
    const px = sx * (ow / 2 + (AW / 2 - ow / 2) / 2);
    f.box(10, 37, 0.6, cream, px, 4, front + 0.1);
    f.box(9, 36, 0.4, wall, px, 4.5, front + 0.3);
    f.box(7, 11, 0.6, mat('#6a5a46'), px, 9, front + 0.6);
    f.box(6, 10, 0.4, mat(sx < 0 ? '#8a7a5c' : '#7d6a4c'), px, 9.5, front + 0.9);
    f.box(3, 2.4, 0.6, cream, px, 20.4, front + 0.6);
  }
  // entablature, attic and pedestals
  band(f, AW + 2, AH - 10, front, cream, 1.4, 2.4);
  band(f, AW + 3, AH - 8, front, cream, 1.2, 2.8);
  band(f, AW + 4, AH - 1.2, front, cream, 1.6, 3);
  f.box(AW - 4, 2.4, 10, wall, 0, AH, front - 5);
  f.box(36, 9.5, 9, wall, 0, AH + 2.4, front - 4.5);
  f.box(38, 1.2, 10, cream, 0, AH + 11.9, front - 4.5);
  f.box(24, 6, 0.6, mat('#2c2622'), 0, AH + 4.2, front + 0.2);
  f.box(25, 7, 0.4, cream, 0, AH + 3.7, front);
  f.mesh(reliefText('BOSTOCK', 4.2, 0.4, { maxWidth: 21 }), mat('#f3ecd8'), 0, AH + 5.1, front + 0.5);
  for (const sx of [-1, 1]) {
    const ux = sx * (AW / 2 - 4);
    f.box(6, 6, 6, wall, ux, AH + 2.4, front - 3);
    f.box(6.8, 0.8, 6.8, cream, ux, AH + 8.4, front - 3);
    f.mesh(turned([[1.3, 0], [1.6, 0.4], [1.0, 1.2], [2.0, 2.6], [2.4, 3.8], [2.2, 4.6], [1.4, 5.4], [1.7, 6], [0.9, 6.6], [0.4, 7.4], [0, 7.6]], 14), wall, ux, AH + 9.2, front - 3);
  }
  // on top: three seated lions round a standing figure holding up a torch
  for (const [lx, ry] of [[-6.5, 0.35], [0, 0], [6.5, -0.35]] as const) f.mesh(seatedLion(13), wall, lx * 1.2, AH + 13.1, front - 4 - Math.abs(lx) * 0.2, ry);
  f.mesh(statue(15, 'none', 'raised'), wall, 0, AH + 13.1, front - 8);
  // bulbs: arch outline, attic, pier edges
  for (let k = 0; k <= 28; k++) { const a = Math.PI - (k / 28) * Math.PI; f.bulb(Math.cos(a) * (ow / 2 + 3.2), spring + Math.sin(a) * (ow / 2 + 3.2), front + 0.8); }
  bulbRect(f, 0, 0.5, AW, AH - 0.5, front + 0.6, 1.6);
  f.bulbLine(-18, AH + 12.6, front + 0.6, 18, AH + 12.6, front + 0.6, 1.4);
  f.solid(-(ow / 2 + AW / 2) / 2, front - 4, AW / 2 - ow / 2, 8, 0, AH + 26);
  f.solid((ow / 2 + AW / 2) / 2, front - 4, AW / 2 - ow / 2, 8, 0, AH + 26);
  f.solid(0, sz - 0.5, ow, 1, 0, spring);
  // steps up to the doors and the ticket kiosk in front (4a12425)
  for (let k = 0; k < 3; k++) f.box(ow + 6 - k * 2, 0.6, 2, cream, 0, k * 0.6, front + 1 - k * 2);
  flag(f, -AW / 2 + 4, AH + 16, front - 3, 14);
  flag(f, AW / 2 - 4, AH + 16, front - 3, 14, '#2c4a7a');

  f.finish();
}

let winGrid: THREE.Material | null = null;
/** Big many-paned windows (4a12425, right wing). */
function windowGrid() {
  if (winGrid) return winGrid;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e9e1cf'; g.fillRect(0, 0, 128, 256);
  g.fillStyle = '#34383d';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) g.fillRect(8 + i * 29, 8 + j * 41, 25, 37);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  winGrid = new THREE.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.1 });
  return winGrid;
}

function archHole(w: number, h: number) {
  const r = w / 2;
  const pts = [new THREE.Vector2(-r, 0)];
  for (let i = 0; i <= 16; i++) { const a = Math.PI - (i / 16) * Math.PI; pts.push(new THREE.Vector2(Math.cos(a) * r, h - r + Math.sin(a) * r)); }
  pts.push(new THREE.Vector2(r, 0));
  return pts;
}

// --- Baby Incubators -------------------------------------------------------------
// Written sources: a German farmhouse, brick below and half-timbered above,
// where Dr. Martin Couney's nurses cared for premature babies. No photograph
// found for Dreamland's building; modeled on that description, gable to the park.
export function buildIncubators(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const z = D / 2;
  const H1 = 13, H2 = 24;
  const bw = Math.min(W, 70);
  f.box(bw, H1, D, tiled('brick', [bw / 6, H1 / 6]), 0, 0, 0);
  f.box(bw + 1.4, H2 - H1, D + 1.4, tiled('timber', [bw / 10, 1]), 0, H1, 0);
  const rh = bw * 0.55;
  f.mesh(gableRoof(D + 4, bw + 4, rh), tiled('shingle', [D / 10, rh / 6]), 0, H2, 0, Math.PI / 2);
  const tri = new THREE.Shape([new THREE.Vector2(-bw / 2 - 0.7, 0), new THREE.Vector2(bw / 2 + 0.7, 0), new THREE.Vector2(0, rh * ((bw + 1.4) / (bw + 4)))]);
  const tg = new THREE.ShapeGeometry(tri);
  const uv = tg.attributes.uv, pos = tg.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 10, pos.getY(i) / 10);
  const timberG = tiled('timber', [1, 1]);
  f.mesh(tg, timberG, 0, H2, z + 0.75);
  f.mesh(tg, timberG, 0, H2, -z - 0.75);
  f.solid(0, 0, bw, D, 0, H2 + rh);
  // front: windows with shutters, a porch, sign
  for (const x of [-bw * 0.32, -bw * 0.16, bw * 0.16, bw * 0.32]) {
    f.box(3.4, 5, 0.4, mat('#2b3138'), x, 4, z + 0.2);
    for (const s of [-1, 1]) f.box(1.7, 5, 0.3, mat('#3f6a4a'), x + s * 2.6, 4, z + 0.3);
    f.box(3.2, 4.2, 0.3, mat('#2b3138'), x, H1 + 3, z + 0.9);
  }
  f.box(10, 1, 8, mat('#6d5040'), 0, 10, z + 4);
  for (const s of [-1, 1]) f.cyl(0.4, 0.4, 10, mat('#6d5040'), s * 4.5, 0, z + 7.5, 6);
  f.box(5, 8.5, 0.4, mat('#4b3526'), 0, 0, z + 0.25);
  sign(f, 'INFANT INCUBATORS', 26, 2.6, 0, H1 - 0.2, z + 1.1, { bg: '#f2ead6', fg: '#26303a', font: 'bold 70px Georgia, serif', border: '#26303a' });
  // dormers along both slopes and a little ridge turret
  for (let dz = -D / 2 + 16; dz < D / 2 - 10; dz += 22) for (const s of [-1, 1]) {
    f.box(6, 6, 5, tiled('timber', [1, 1]), s * bw * 0.22, H2 + 3, dz);
    f.mesh(gableRoof(5.6, 7, 3.4), tiled('shingle', [1, 1]), s * bw * 0.22, H2 + 9, dz, Math.PI / 2);
  }
  f.box(5, 7, 5, white(), 0, H2 + rh - 2, 0);
  f.mesh(spire(4, 7, 8), mat('#4f5f4f'), 0, H2 + rh + 5, 0);
  flag(f, 0, H2 + rh + 12, 0, 8, '#e9e4d4');
  f.bulbPath([{ x: -bw / 2 - 2, y: H2 }, { x: 0, y: H2 + rh }, { x: bw / 2 + 2, y: H2 }], z + 2.2, 1.6);
  f.bulbLine(-bw / 2, H1 + 0.2, z + 1, bw / 2, H1 + 0.2, z + 1, 1.8);
  // a fenced garden on the open side of the lot
  if (W > bw + 10) {
    const gx = bw / 2 + (W - bw) / 2;
    f.box(W - bw - 4, 0.3, D - 10, mat('#7d9461', { roughness: 1 }), gx, 0, 0);
    for (let k = 0; k < 6; k++) f.sphere(3, mat('#5d7a46', { roughness: 1 }), gx + ((k % 2) - 0.5) * 8, 4, -D / 2 + 20 + k * 22, 8);
  }
  f.finish();
}

// --- Our Boys in Blue -----------------------------------------------------------
// Written sources: a blue-painted, semi-medieval front with turreted walls; a
// round, crenellated tower appears behind Bostock's in 4a17574. Modeled as a
// blue fort front with a pointed gate between round crenellated towers.
export function buildBoysInBlue(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const z = D / 2;
  const blue = mat('#7f96c0');
  const blueDark = mat('#506a98');
  const H = 30;
  f.box(W - 6, H, D - 6, blue, 0, 0, -3);
  f.mesh(gableRoof(D - 6, W - 6, 10), mat('#8a8578'), 0, H, -3, Math.PI / 2);
  f.solid(0, 0, W, D, 0, H + 12);
  // front wall with a pointed gate
  arcade(f, { width: W - 14, y: 0, height: H + 4, n: 1, archW: 13, archH: 20, z, depth: 3, recess: 2.5, kind: 'pointed', wall: blue, back: dark(), bulbs: 1.3 });
  for (let x = -W / 2 + 8; x <= W / 2 - 8; x += 3.4) f.box(2, 3, 3, blue, x, H + 4, z - 1.5);
  band(f, W - 14, H + 2.6, z, white(), 1.4, 2.4);
  const gate = pointedArch(17, 25, 0, 0);
  f.bulbPath(gate.slice(1, -1), z + 0.6, 1.3);
  // round towers with crenellations and conical caps
  for (const s of [-1, 1]) {
    const tx = s * (W / 2 - 6);
    f.cyl(6, 6.4, H + 14, blue, tx, 0, z - 6, 20);
    f.cyl(7, 6.4, 2.4, white(), tx, H + 14, z - 6, 20);
    for (let a = 0; a < 10; a++) f.box(2, 3, 1.6, blue, tx + Math.cos((a / 10) * Math.PI * 2) * 6.5, H + 16.4, z - 6 + Math.sin((a / 10) * Math.PI * 2) * 6.5, -(a / 10) * Math.PI * 2);
    f.mesh(spire(5, 12, 16), blueDark, tx, H + 16.4, z - 6);
    for (let y = 8; y < H + 10; y += 9) f.box(1, 3.6, 0.5, dark(), tx, y, z + 0.3);
    f.bulbLine(tx, H + 16.6, z + 0.6, tx, H + 28.4, z - 6, 1.3);
    flag(f, tx, H + 28.4, z - 6, 8, '#b8322a');
    f.solid(tx, z - 6, 13, 13, 0, H + 30);
  }
  // a central square keep behind the gate
  f.box(14, H + 22, 14, blue, 0, 0, z - 14);
  for (let k = -6; k <= 6; k += 3) for (const [dx, dz] of [[k, 7], [k, -7], [7, k], [-7, k]]) f.box(1.8, 2.6, 1.8, blue, dx, H + 22, z - 14 + dz);
  flag(f, 0, H + 24.6, z - 14, 16, '#e9e4d4');
  sign(f, 'OUR BOYS IN BLUE', W - 16, 3.2, 0, H - 4, z + 0.2, { bg: '#e9e4d4', fg: '#2a3c6b', font: 'bold 70px Georgia, serif' });
  f.mesh(figure(6), white(), -10, H + 6.6, z - 1.5);
  f.mesh(figure(6), white(), 10, H + 6.6, z - 1.5);
  f.finish();
}

