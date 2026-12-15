import * as THREE from 'three';
import { BuildCtx, mat } from '../kit';
import { Block } from '../siteplan';
import { Frame } from './frame';
import { arcade, band, bulbRect, dark, facingFor, flag, gold, trim, white } from './common';
import { sign } from './eastside';
import { figure, gableRoof, pointedArch, spire, tiled } from './ornament';

// The north row, between Surf Avenue and the tower: Bostock's Arena, the Baby
// Incubators and Our Boys in Blue.

// --- Bostock's Arena -----------------------------------------------------------
// From "Bostock, Dreamland" (4a12425, 1905) and the c.1910 postcard (1a10414):
// a triumphal-arch frontispiece with a deep coffered half-dome over the
// entrance, BOSTOCK on the attic, a group of lions round a standing figure on
// top and urns at the corners; plaster lions on the parapets; wings of tall
// lattice-filled arched panels; the round arena (165 ft, per the atlas) behind.
export function buildBostock(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const z = D / 2;
  const wall = white();
  const fd = 26, FH = 34;
  // the arena drum behind the front range
  const r = Math.min(W, D) / 2 - 2;
  f.cyl(r, r, 40, mat('#ece5d5'), 0, 0, -fd / 2 + 2, 48);
  f.mesh(new THREE.ConeGeometry(r + 2, 22, 48), mat('#8f8676'), 0, 51, -fd / 2 + 2);
  f.cyl(6, 6, 6, white(), 0, 60, -fd / 2 + 2, 16);
  f.mesh(new THREE.SphereGeometry(6.4, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), white(), 0, 66, -fd / 2 + 2);
  flag(f, 0, 72, -fd / 2 + 2, 14);
  f.cyl(r + 1.5, r + 1.5, 2, trim(), 0, 39, -fd / 2 + 2, 48);
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    f.bulb(Math.cos(a) * (r + 2), 41.2, -fd / 2 + 2 + Math.sin(a) * (r + 2));
  }
  f.solid(0, -fd / 2 + 2, r * 2, r * 2, 0, 60);
  // front range: wings of lattice arches
  const nW = 5, wingW = (W - 56) / 2;
  for (const s of [-1, 1]) f.box(wingW, FH, fd, wall, s * (28 + wingW / 2), 0, z - fd / 2);
  f.box(56, FH, fd - 16, wall, 0, 0, z - 16 - (fd - 16) / 2);
  f.solid(0, z - fd / 2, W, fd, 0, FH + 4);
  const lattice = latticeMat();
  for (const s of [-1, 1]) {
    const cx = s * (28 + wingW / 2);
    const bay = wingW / nW;
    for (let i = 0; i < nW; i++) {
      const x = cx - wingW / 2 + bay * (i + 0.5);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(bay - 4, 18), lattice);
      p.position.set(x, 13, z + 0.1);
      f.add(p);
      const top = new THREE.Mesh(new THREE.CircleGeometry((bay - 4) / 2, 12, 0, Math.PI), lattice);
      top.position.set(x, 22, z + 0.1);
      f.add(top);
      f.mesh(new THREE.TorusGeometry((bay - 4) / 2 + 0.4, 0.45, 6, 14, Math.PI), trim(), x, 22, z + 0.3);
      f.bulbPath([{ x: x - (bay - 4) / 2 - 0.6, y: 4 }, { x: x - (bay - 4) / 2 - 0.6, y: 22 }], z + 0.7, 1.6);
      for (let k = 0; k <= 10; k++) { const a = Math.PI - (k / 10) * Math.PI; f.bulb(x + Math.cos(a) * ((bay - 4) / 2 + 0.8), 22 + Math.sin(a) * ((bay - 4) / 2 + 0.8), z + 0.7); }
      f.box(bay - 2, 0.6, 1.2, trim(), x, 3.4, z + 0.4);
    }
    band(f, wingW + 2, FH - 2, z, trim(), 2, 2, cx);
    f.balustrade(trim(), cx - wingW / 2, z - 0.4, cx + wingW / 2, z - 0.4, FH);
    // reclining plaster lions on the wing parapets
    for (const lx of [cx - wingW / 2 + 6, cx + wingW / 2 - 6]) lion(f, lx, FH, z - 3, s);
  }
  // the triumphal arch
  const AW = 56, AH = 50;
  const holes = [archHole(26, 34)];
  const s = new THREE.Shape([new THREE.Vector2(-AW / 2, 0), new THREE.Vector2(AW / 2, 0), new THREE.Vector2(AW / 2, AH), new THREE.Vector2(-AW / 2, AH)]);
  s.holes.push(new THREE.Path(holes[0]));
  const ag = new THREE.ExtrudeGeometry(s, { depth: 6, bevelEnabled: false });
  ag.translate(0, 0, -6);
  f.mesh(ag, wall, 0, 0, z + 4);
  // the coffered half-dome inside the arch
  const halfDome = new THREE.Mesh(new THREE.SphereGeometry(13, 24, 12, Math.PI, Math.PI, 0, Math.PI / 2), cofferMat());
  halfDome.rotation.x = Math.PI / 2;
  halfDome.rotation.z = Math.PI;
  halfDome.position.set(0, 34 - 13, z - 2);
  halfDome.material.side = THREE.DoubleSide;
  f.add(halfDome);
  f.box(26, 21, 13, mat('#3c342b'), 0, 0, z - 8.5);
  f.mesh(new THREE.TorusGeometry(13.6, 0.9, 8, 24, Math.PI), trim(), 0, 21, z + 4.2);
  sign(f, 'BOSTOCK  THE ANIMAL KING', 22, 2.6, 0, 15.2, z - 1.5, { bg: '#f1ece0', fg: '#2a2520', font: 'bold 80px Georgia, serif', border: '#2a2520' });
  // pilaster frames and painted panels on the piers
  for (const sx of [-1, 1]) {
    f.box(1, 40, 1.2, trim(), sx * (AW / 2 - 2), 2, z + 4.4);
    f.box(1, 40, 1.2, trim(), sx * 15, 2, z + 4.4);
    f.box(7, 10, 0.4, mat('#6f6152'), sx * 21.5, 8, z + 4.2);
  }
  band(f, AW + 2, 40, z + 4, trim(), 1.4, 2.2);
  band(f, AW + 3, AH - 1, z + 4, trim(), 1.4, 2.6);
  // attic with the name, lions and figure on top, urns
  f.box(30, 8, 8, wall, 0, AH, z);
  sign(f, 'BOSTOCK', 24, 5, 0, AH + 1.2, z + 4.1, { bg: '#3b332b', fg: '#f6eedb', font: 'bold 150px Georgia, serif', h: 220 });
  for (const lx of [-6, 0, 6]) lion(f, lx, AH + 8, z - 0.5, lx >= 0 ? 1 : -1, 1.4);
  f.mesh(figure(9), wall, 0, AH + 9, z - 3);
  for (const ux of [-AW / 2 + 3, AW / 2 - 3]) {
    f.mesh(new THREE.LatheGeometry([[0.01, 0], [1.4, 0], [1.0, 1], [2.2, 2.8], [2.4, 4], [1.6, 5.2], [1.8, 5.8], [0.01, 6]].map(([rr, y]) => new THREE.Vector2(rr, y)), 12), wall, ux, AH, z + 1);
  }
  // bulbs: arch outline, attic, piers
  for (let k = 0; k <= 24; k++) { const a = Math.PI - (k / 24) * Math.PI; f.bulb(Math.cos(a) * 14.6, 21 + Math.sin(a) * 14.6, z + 5); }
  bulbRect(f, 0, 0.5, AW, AH - 0.5, z + 4.6, 1.6);
  f.bulbLine(-15, AH + 8.4, z + 4.4, 15, AH + 8.4, z + 4.4, 1.4);
  f.solid(0, z + 1, AW, 6, 0, AH + 18);
  flag(f, -AW / 2 + 3, AH + 6, z + 1, 14);
  flag(f, AW / 2 - 3, AH + 6, z + 1, 14, '#2c4a7a');
  f.finish();
}

function archHole(w: number, h: number) {
  const r = w / 2;
  const pts = [new THREE.Vector2(-r, 0)];
  for (let i = 0; i <= 16; i++) { const a = Math.PI - (i / 16) * Math.PI; pts.push(new THREE.Vector2(Math.cos(a) * r, h - r + Math.sin(a) * r)); }
  pts.push(new THREE.Vector2(r, 0));
  return pts;
}

/** A seated plaster lion on a plinth, turned a little toward side `s` (+-1). */
function lion(f: Frame, x: number, y: number, z: number, s: number, k = 1) {
  const m = white();
  const g = new THREE.Group();
  const add = (geo: THREE.BufferGeometry, px: number, py: number, pz: number, rx = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(px, py, pz);
    mesh.rotation.x = rx;
    mesh.castShadow = true;
    g.add(mesh);
  };
  add(new THREE.BoxGeometry(3.2, 1, 5.2), 0, 0.5, 0);
  add(new THREE.SphereGeometry(1.5, 10, 8), 0, 2.4, -1.3); // haunches
  add(new THREE.CylinderGeometry(1.0, 1.4, 3.6, 10), 0, 3.4, 0.2, 0.35); // chest
  add(new THREE.SphereGeometry(1.45, 10, 8), 0, 5.3, 0.9); // mane
  add(new THREE.SphereGeometry(0.85, 8, 6), 0, 5.2, 2.0); // muzzle
  for (const sx of [-0.6, 0.6]) add(new THREE.CylinderGeometry(0.35, 0.4, 3, 6), sx, 2.4, 1.6); // forelegs
  g.scale.setScalar(k);
  g.rotation.y = s * 0.35;
  g.position.set(x, y, z);
  f.add(g, true);
}

let lat: THREE.Material | null = null;
function latticeMat() {
  if (lat) return lat;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#3a342c'; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = '#efe7d4'; g.lineWidth = 4;
  for (let i = -64; i < 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke(); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 5);
  lat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
  return lat;
}

function cofferMat() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e9e1cf'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#b9b09d';
  for (let i = 0; i < 16; i++) for (let j = 0; j < 6; j++) g.fillRect(i * 16 + 3, j * 21 + 4, 10, 14);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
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

