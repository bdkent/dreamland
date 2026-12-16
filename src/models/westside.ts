import * as THREE from 'three';
import { BuildCtx, mat } from '../kit';
import { Block } from '../siteplan';
import { Frame } from './frame';
import { arcade, band, body, bulbRect, dark, facingFor, flag, gold, trim, white } from './common';
import { bulbWord, sign } from './eastside';
import { addRock, figure, gableRoof, hipRoof, ribbedGlobe, rockMass, roundArch, scenery, spire, tiled, turned, windowsMat } from './ornament';

// The west side of the park: Lilliputia, End of the World, the Electricity
// building, the park office and the Scenic Railway shed.

// --- Lilliputia ---------------------------------------------------------------
// From 4a17572, 4a12419 (1905) and the 1904 Loeffler view (3c15624): along the
// walk, a crowded row of dark half-timbered fronts under steep roofs, round
// towers with conical caps, little dormers, and a tall pointed spire at the
// south end; bulbs along the gables at night. Inside, a half-scale German town
// of about 300 residents. The village is walkable through the town gate.
export function buildLilliputia(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const z = D / 2;
  const timber = tiled('timber', [1, 1]);
  const timber2 = tiled('timber', [2, 1]);
  const plaster = mat('#e6dcc6');
  const stoneBase = mat('#8d8170');
  const slate = tiled('shingle', [3, 2]);
  const slateDark = mat('#4b4038');
  const gateW = 12;
  const fd = 16; // depth of the front range

  // A half-timbered house: stone ground floor, timbered upper floor, steep roof.
  // (x, zc) is its footprint centre, `front` its facing (+1 = toward +z).
  const house = (x: number, zc: number, w: number, d: number, wallH: number, roof: 'gable' | 'hip' | 'pyramid', gableFront: boolean, steep = 0.75) => {
    f.box(w, wallH * 0.45, d, stoneBase, x, 0, zc);
    f.box(w + 0.6, wallH * 0.55, d + 0.6, w > 14 ? timber2 : timber, x, wallH * 0.45, zc);
    const rh = Math.max(w, d) * steep;
    if (roof === 'pyramid') f.mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.78, rh, 4), slateDark, x, wallH + rh / 2, zc, Math.PI / 4);
    else if (roof === 'hip') f.mesh(hipRoof(w + 2, d + 2, rh * 0.8), slate, x, wallH, zc);
    else f.mesh(gableRoof(gableFront ? d + 2 : w + 2, gableFront ? w + 2 : d + 2, rh), slate, x, wallH, zc, gableFront ? Math.PI / 2 : 0);
    if (gableFront && roof === 'gable') {
      const tri = new THREE.Shape([new THREE.Vector2(-w / 2 - 0.4, 0), new THREE.Vector2(w / 2 + 0.4, 0), new THREE.Vector2(0, rh - 0.6)]);
      f.mesh(new THREE.ShapeGeometry(tri), timber, x, wallH, zc + d / 2 + 0.35);
      f.bulbPath([{ x: x - w / 2 - 1, y: wallH }, { x, y: wallH + rh }, { x: x + w / 2 + 1, y: wallH }], zc + d / 2 + 1.2, 1.4);
    }
    // doors and windows, half-scale
    f.box(2.2, 4, 0.3, mat('#3a2a1e'), x, 0, zc + d / 2 + 0.15);
    for (const s of [-1, 1]) if (w > 9) f.box(1.8, 2.2, 0.3, dark(), x + s * w * 0.28, wallH * 0.55, zc + d / 2 + 0.35);
  };

  // --- Front range along the walk, with towers and the town gate --------------
  const segs: { x: number; w: number }[] = [];
  let x = -W / 2;
  const widths = [16, 13, 18, 12, 15, 14];
  let k = 0;
  const pavW = 66; // the Orient's arch and small dome take the north end of the front
  const frontEnd = W / 2 - pavW;
  while (x < frontEnd - 4) {
    const w = Math.min(widths[k % widths.length], frontEnd - x);
    if (x < gateW / 2 && x + w > -gateW / 2) {
      // leave the gate opening
      if (-gateW / 2 - x > 4) segs.push({ x, w: -gateW / 2 - x });
      x = gateW / 2;
      continue;
    }
    segs.push({ x, w });
    x += w;
    k++;
  }
  segs.forEach((s, i) => {
    // The walk fronts stand taller than the half-scale town behind them, with very
    // steep roofs and jettied upper storeys (4a12419, 4a17572).
    const h = 20 + ((i * 5) % 4) * 3;
    const cx = s.x + s.w / 2;
    house(cx, z - fd / 2, s.w, fd, h, i % 3 === 1 ? 'pyramid' : 'gable', i % 3 !== 1, i % 3 === 1 ? 1.25 : 1.0);
    f.box(s.w + 1.6, 0.8, 1.2, mat('#3d2b20'), cx, h * 0.45, z + 0.6); // jetty beam
    for (const dx of [-0.25, 0.25]) if (s.w > 12) { // small dormers on the steep slopes
      f.box(2.6, 2.6, 2, timber, cx + dx * s.w, h + 4, z - 1.5);
      f.mesh(new THREE.ConeGeometry(2.1, 2.4, 4), slateDark, cx + dx * s.w, h + 7.8, z - 1.5, Math.PI / 4);
    }
    f.solid(cx, z - fd / 2, s.w, fd, 0, h + 16);
  });
  // gate: two round towers with conical caps and a timbered bridge-house over the arch
  for (const s of [-1, 1]) {
    const tx = s * (gateW / 2 + 4);
    f.cyl(5.4, 5.8, 32, stoneBase, tx, 0, z - 4, 18);
    f.cyl(6.2, 5.6, 5, timber, tx, 32, z - 4, 18);
    for (let a = 0; a < 6; a++) f.box(1.2, 2.2, 0.3, dark(), tx + Math.cos(a) * 5.9, 8 + (a % 3) * 7, z - 4 + Math.sin(a) * 5.9, -a + Math.PI / 2);
    f.mesh(spire(7.2, 22, 18), slateDark, tx, 37, z - 4);
    f.sphere(0.6, gold(), tx, 59.4, z - 4, 8);
    f.solid(tx, z - 4, 11, 11, 0, 59);
    f.bulbLine(tx, 37, z + 3, tx, 59, z - 4, 1.4);
  }
  f.box(gateW + 2, 8, 10, timber, 0, 15, z - 5);
  f.mesh(gableRoof(10, gateW + 4, 7), slate, 0, 23, z - 5, Math.PI / 2);
  sign(f, 'LILLIPUTIA', gateW + 2, 2.4, 0, 12.4, z + 0.1, { bg: '#4a3324', fg: '#f2dea8', font: 'bold 120px Georgia, serif' });
  // tall spire tower at the south end (left as seen from the walk)
  const sx = -W / 2 + 9;
  f.box(12, 34, 12, timber, sx, 0, z - 7);
  f.mesh(spire(9.2, 30, 4), slateDark, sx, 34, z - 7);
  f.cyl(0.2, 0.2, 6, gold(), sx, 64, z - 7, 6);
  f.solid(sx, z - 7, 12, 12, 0, 64);
  flag(f, sx, 70, z - 7, 6, '#c9a23a');
  // --- Domed pavilion at the north end of the front -----------------------------
  // Ellis' Orient (1907), from the 1907 panorama from the Chutes (pan.6a12012),
  // "The West Walk and Hippodrome" (3b47618, 1908) and the sharper Staley's
  // Views (1908) page of the same view, which reads the signs: a front opening
  // to the walk in one great round arch with a broad studded archivolt and a
  // painted Eastern scene inside, under a fluted dome with a big urn finial;
  // north of it a low front under a small fluted dome lettered ELLIS' ORIENT,
  // then a tall obelisk before End of the World. Modeled on the north end of
  // Lilliputia's walk front.
  {
    const aw = 44, cx = W / 2 - aw + aw / 2, pd = 30, ph = 36, R = 19, sy = 14;
    const staff = white();
    const back = z - pd;
    f.box(aw, ph, pd - 5, staff, cx, 0, back + (pd - 5) / 2); // body behind the arch recess
    for (const s of [-1, 1]) {
      f.box(aw / 2 - R, ph, 5, staff, cx + s * (R + (aw / 2 - R) / 2), 0, z - 2.5); // piers
      f.box(1, sy, 5, staff, cx + s * (R - 0.5), 0, z - 2.5); // recess jambs
    }
    const span = new THREE.Shape();
    span.moveTo(-R, 0);
    span.absarc(0, 0, R, Math.PI, 0, true);
    span.lineTo(R, ph - sy);
    span.lineTo(-R, ph - sy);
    span.closePath();
    f.mesh(new THREE.ExtrudeGeometry(span, { depth: 5, bevelEnabled: false, curveSegments: 24 }), staff, cx, sy, z - 5);
    // broad archivolt: a flat band of staff studded with bulb sockets, a moulding each side
    {
      const band = new THREE.Shape();
      band.moveTo(-R - 3.4, 0);
      band.absarc(0, 0, R + 3.4, Math.PI, 0, true);
      band.lineTo(R + 0.2, 0);
      band.absarc(0, 0, R + 0.2, 0, Math.PI, false);
      band.closePath();
      f.mesh(new THREE.ExtrudeGeometry(band, { depth: 1, bevelEnabled: false, curveSegments: 32 }), trim(), cx, sy, z);
      for (const s of [-1, 1]) f.box(3.2, sy, 1, trim(), cx + s * (R + 1.8), 0, z + 0.5);
      for (const r of [R + 0.2, R + 3.4]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.35, 5, 40, Math.PI), trim());
        ring.position.set(cx, sy, z + 1);
        f.add(ring);
      }
      for (let i = 0; i <= 30; i++) { const a = (i / 30) * Math.PI; f.sphere(0.32, mat('#d8cfbd'), cx + Math.cos(a) * (R + 1.8), sy + Math.sin(a) * (R + 1.8), z + 1.1, 6); }
    }
    // painted scene in the recess, the doorway below it
    const sceneM = new THREE.MeshStandardMaterial({ map: scenery('street'), roughness: 0.9 });
    const sc = new THREE.Mesh(new THREE.CircleGeometry(R - 0.6, 24, 0, Math.PI), sceneM);
    sc.position.set(cx, sy, z - 4.9);
    f.add(sc);
    const sc2 = new THREE.Mesh(new THREE.PlaneGeometry(2 * R - 1.2, sy - 9), sceneM);
    sc2.position.set(cx, 9 + (sy - 9) / 2, z - 4.9);
    f.add(sc2);
    f.box(2 * R - 1, 9, 0.3, dark(), cx, 0, z - 4.85);
    f.bulbPath(Array.from({ length: 25 }, (_, i) => ({ x: cx + Math.cos(Math.PI - (i / 24) * Math.PI) * (R + 1.8), y: sy + Math.sin(Math.PI - (i / 24) * Math.PI) * (R + 1.8) })), z + 1.5, 1.4);
    // cornice, corner finials
    f.box(aw + 1.5, 1.6, pd + 1.5, trim(), cx, ph, back + pd / 2);
    for (const sx2 of [-1, 1]) for (const sz of [z - 1, back + 1]) {
      f.cyl(1, 1.3, 4, staff, cx + sx2 * (aw / 2 - 1), ph + 1.6, sz, 10);
      f.sphere(1.3, staff, cx + sx2 * (aw / 2 - 1), ph + 6.6, sz, 10);
    }
    // drum, ribbed dome, lantern and finial
    const dz = back + pd / 2, dr = 13;
    f.cyl(dr + 0.6, dr + 0.6, 2, trim(), cx, ph + 1.6, dz, 32);
    f.cyl(dr, dr, 6, staff, cx, ph + 3.6, dz, 32);
    for (let a = 0; a < 16; a++) f.box(1.2, 3.6, 0.4, dark(), cx + Math.cos((a / 16) * Math.PI * 2) * dr, ph + 4.6, dz + Math.sin((a / 16) * Math.PI * 2) * dr, -(a / 16) * Math.PI * 2 + Math.PI / 2);
    const domeY = ph + 9.6;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(dr, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat('#e8e2d4'));
    dome.scale.y = 1.2;
    dome.position.set(cx, domeY, dz);
    f.add(dome);
    for (let a = 0; a < 12; a++) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(dr + 0.15, 0.35, 4, 16, Math.PI / 2), trim());
      rib.scale.y = 1.2;
      rib.position.set(cx, domeY, dz);
      rib.rotation.y = (a / 12) * Math.PI * 2;
      f.add(rib);
    }
    const ly = domeY + dr * 1.2 - 0.5;
    f.mesh(turned([[0.01, 0], [2.2, 0], [2.6, 1], [1.4, 2.2], [1.2, 3], [2.8, 4.6], [3.2, 6.4], [2.6, 8.2], [1.2, 9], [0.6, 10.4], [1, 11.4], [0.01, 12]], 14), staff, cx, ly - 0.5, dz);
    f.solid(cx, back + pd / 2, aw, pd, 0, ly + 12);
    // the ELLIS' ORIENT front under its small fluted dome
    const ox = W / 2 - 11, ow = 21, oh = 20;
    f.box(ow, oh, 14, staff, ox, 0, z - 7);
    f.box(ow + 1, 1, 15, trim(), ox, oh, z - 7);
    // a pointed Moorish doorway with a bulb outline, latticed windows either side,
    // corner pilasters with ball finials and a painted tile band under the cornice
    f.box(9, 12, 0.1, dark(), ox, 0, z + 0.06);
    for (const sx2 of [-1, 1]) f.box(2.6, 5, 0.1, mat('#3a2c22'), ox + sx2 * 7.2, 5, z + 0.06);
    arcade(f, { x: ox, width: ow - 0.4, y: 0, height: 13, n: 1, archW: 9, archH: 12, z: z + 0.2, depth: 0.6, recess: 0.4, kind: 'pointed', wall: staff, back: dark(), bulbs: 1.1 });
    for (const sx2 of [-1, 1]) {
      const wx = ox + sx2 * 7.2;
      arcade(f, { x: wx, width: 4, y: 5, height: 7, n: 1, archW: 2.6, archH: 5, z: z + 0.25, depth: 0.4, recess: 0.3, kind: 'pointed', wall: staff, back: mat('#3a2c22') });
      for (const dy of [6.4, 7.8, 9.2]) f.box(2.4, 0.15, 0.15, trim(), wx, dy, z + 0.4);
      for (const dx of [-0.6, 0.6]) f.box(0.15, 4.6, 0.15, trim(), wx + dx, 5, z + 0.4);
      f.box(1.6, oh, 1, trim(), ox + sx2 * (ow / 2 - 0.3), 0, z + 0.3);
      f.sphere(1, staff, ox + sx2 * (ow / 2 - 0.3), oh + 2.2, z - 0.2, 10);
    }
    const tiles = document.createElement('canvas');
    tiles.width = 256; tiles.height = 16;
    const tg = tiles.getContext('2d')!;
    tg.fillStyle = '#2f5d6a'; tg.fillRect(0, 0, 256, 16);
    for (let i = 0; i < 16; i++) {
      tg.fillStyle = i % 2 ? '#d9b65a' : '#b5462e';
      tg.beginPath(); tg.moveTo(i * 16 + 8, 2); tg.lineTo(i * 16 + 14, 8); tg.lineTo(i * 16 + 8, 14); tg.lineTo(i * 16 + 2, 8); tg.fill();
    }
    const tt = new THREE.CanvasTexture(tiles); tt.colorSpace = THREE.SRGBColorSpace;
    const tband = new THREE.Mesh(new THREE.PlaneGeometry(ow - 3, 1.2), new THREE.MeshStandardMaterial({ map: tt, roughness: 0.6 }));
    tband.position.set(ox, oh - 1.2, z + 0.12);
    f.add(tband);
    sign(f, "ELLIS' ORIENT", ow - 4, 2, ox, oh - 4.5, z + 0.1, { bg: '#2d2620', fg: '#f2e2b0', font: 'italic bold 80px Georgia, serif' });
    f.cyl(7.5, 7.5, 2, staff, ox, oh + 1, z - 7, 24);
    const d2 = new THREE.Mesh(ribbedGlobe(7.4, 16), mat('#e8e2d4'));
    d2.scale.y = 0.9;
    d2.position.set(ox, oh + 3, z - 7);
    f.add(d2);
    f.cyl(0.4, 1, 4, gold(), ox, oh + 9, z - 7, 8);
    f.solid(ox, z - 7, ow, 14, 0, oh + 12);
    // the obelisk between the Orient and End of the World
    const obx = W / 2 + 6.5;
    f.box(6, 3, 6, staff, obx, 0, z - 4);
    f.mesh(new THREE.CylinderGeometry(1.6 * Math.SQRT2, 2.6 * Math.SQRT2, 44, 4, 1).rotateY(Math.PI / 4), staff, obx, 25, z - 4);
    f.mesh(new THREE.ConeGeometry(1.6 * Math.SQRT2, 4, 4).rotateY(Math.PI / 4), staff, obx, 49, z - 4);
    f.solid(obx, z - 4, 6, 6, 0, 51);
  }

  // --- The village inside: lanes, a square and a town hall ---------------------
  const backZ = -D / 2;
  const innerZ0 = z - fd - 6; // first row of houses behind the front range
  for (let row = 0; row < 3; row++) {
    const zc = innerZ0 - 8 - row * 26;
    if (zc - 8 < backZ + 4) break;
    for (let hx = -W / 2 + 10; hx < W / 2 - 8; hx += 15) {
      if (Math.abs(hx) < 16 && row < 2) continue; // the square behind the gate
      if (hx > frontEnd - 8 && row < 3) continue; // behind the domed pavilion
      const h = 9 + ((Math.abs(Math.round(hx)) + row * 3) % 4) * 1.5;
      house(hx, zc, 11, 11, h, (Math.round(hx) + row) % 4 === 0 ? 'hip' : 'gable', true);
      f.solid(hx, zc, 11, 11, 0, h + 8);
    }
  }
  // town hall with a clock turret on the square
  const thz = innerZ0 - 34;
  house(0, thz - 6, 22, 14, 16, 'hip', false);
  f.box(5, 10, 5, timber, 0, 24, thz - 6);
  f.mesh(spire(4, 9, 8), slateDark, 0, 34, thz - 6);
  f.mesh(new THREE.CircleGeometry(1.4, 16), white(), 0, 29, thz - 3.4);
  f.solid(0, thz - 6, 22, 14, 0, 40);
  // well in the square
  f.cyl(2.2, 2.2, 2.4, stoneBase, 0, 0, innerZ0 - 10, 12);
  f.solid(0, innerZ0 - 10, 4.4, 4.4, 0, 3);
  // cobbles, perimeter wall
  f.box(W - 2, 0.15, D - fd - 2, mat('#a39783', { roughness: 1 }), 0, 0, -fd / 2);
  for (const s of [-1, 1]) {
    f.box(1.5, 10, D - fd, stoneBase, s * (W / 2 - 0.75), 0, -fd / 2);
    f.solid(s * (W / 2 - 0.75), -fd / 2, 1.5, D - fd, 0, 10);
  }
  f.box(W, 10, 1.5, stoneBase, 0, 0, backZ + 0.75);
  f.solid(0, backZ + 0.75, W, 1.5, 0, 10);
  // strings of bulbs across the lanes
  for (let lz = innerZ0 + 2; lz > backZ + 10; lz -= 26) f.bulbLine(-W / 2 + 2, 14, lz, W / 2 - 2, 14, lz, 2.2);
  f.finish();
}

// --- Electricity ----------------------------------------------------------------
// Written sources: a front shaped like a dynamo armature that blazed with light
// at night; the 1907 atlas draws it in brick. No photograph found, so the
// armature (a great disc of radial coil bars round a hub, over the entrance)
// is an interpretation.
export function buildElectricity(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = b.h, z = D / 2;
  const brick = tiled('brick', [W / 8, H / 8]);
  body(f, H - 6, mat('#b9806a'), mat('#8f8373'), 4);
  f.box(W, H - 6, 2, brick, 0, 0, z - 1);
  arcade(f, { width: W, y: 0, height: 16, n: 1, archW: 14, archH: 14, z: z + 0.2, depth: 0.6, kind: 'round', wall: white(), bulbs: 1.2 });
  f.box(14, 14, 0.4, dark(), 0, 0, z - 0.1);
  // the armature
  const r = Math.min(W / 2 - 1, 19), cy = H - 4;
  const steel = mat('#d8d0bf', { metalness: 0.5, roughness: 0.4 });
  const copper = mat('#b8743f', { metalness: 0.7, roughness: 0.35 });
  f.mesh(new THREE.CylinderGeometry(r, r, 2.4, 40).rotateX(Math.PI / 2), steel, 0, cy, z + 1);
  f.mesh(new THREE.TorusGeometry(r, 0.8, 8, 48), copper, 0, cy, z + 2.4);
  const bars = 24;
  for (let i = 0; i < bars; i++) {
    const a = (i / bars) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(r - 5, 1.1, 0.8), copper);
    bar.position.set(Math.cos(a) * (r / 2 + 2.5), cy + Math.sin(a) * (r / 2 + 2.5), z + 2.6);
    bar.rotation.z = a;
    f.add(bar);
    for (let t = 5.5; t <= r - 0.5; t += 1.5) f.bulb(Math.cos(a) * t, cy + Math.sin(a) * t, z + 3.3);
  }
  f.mesh(new THREE.CylinderGeometry(4.5, 4.5, 4, 24).rotateX(Math.PI / 2), copper, 0, cy, z + 3);
  f.mesh(new THREE.CylinderGeometry(2, 2, 6, 16).rotateX(Math.PI / 2), steel, 0, cy, z + 4);
  for (let i = 0; i < 48; i++) { const a = (i / 48) * Math.PI * 2; f.bulb(Math.cos(a) * (r + 1.3), cy + Math.sin(a) * (r + 1.3), z + 2.6); }
  // pylons
  for (const s of [-1, 1]) {
    f.box(4, H + 8, 4, white(), s * (W / 2 - 2), 0, z);
    f.mesh(new THREE.SphereGeometry(2.2, 12, 8), mat('#f3efe4', { roughness: 0.2 }), s * (W / 2 - 2), H + 10.2, z);
    f.bulbLine(s * (W / 2 - 2), 1, z + 2.2, s * (W / 2 - 2), H + 8, z + 2.2, 1.2);
    f.bulb(s * (W / 2 - 2), H + 10.2, z + 2.3);
  }
  sign(f, 'ELECTRICITY', W - 12, 2.6, 0, 17, z + 0.3, { fg: '#f2e5c0', bg: '#3b2a22', font: 'bold 100px Georgia, serif' });
  // The dynamo idea carried through: field-magnet pole shoes hug the armature
  // left and right, and brush rockers reach in to the commutator hub.
  const iron = mat('#3f4a42', { metalness: 0.45, roughness: 0.5 });
  for (const s of [-1, 1]) {
    const shoe = new THREE.Mesh(new THREE.TorusGeometry(r + 2.4, 1.5, 8, 24, Math.PI * 0.42), iron);
    shoe.position.set(0, cy, z + 2.2);
    shoe.rotation.z = (s > 0 ? 0 : Math.PI) - Math.PI * 0.21;
    f.add(shoe);
    for (let i = -2; i <= 2; i++) {
      const a = (s > 0 ? 0 : Math.PI) + i * 0.13;
      f.mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.8, 12).rotateX(Math.PI / 2), copper, Math.cos(a) * (r + 2.4), cy + Math.sin(a) * (r + 2.4), z + 3.4);
    }
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.6, 9, 0.6), steel);
    arm.position.set(s * 3.2, cy - 5, z + 4.2);
    arm.rotation.z = s * 0.7;
    f.add(arm);
    f.box(1.6, 1.2, 1.2, copper, s * 6, cy - 8.4, z + 4.2);
  }
  // White-and-gold palace front below the armature: gold frame round the brick
  // panel, a rusticated plinth, a pillared doorway with a lit fanlight, and tall
  // arched windows either side of it outlined in bulbs.
  f.box(W - 7, 0.8, 0.6, gold(), 0, 16.2, z + 0.3);
  f.box(W - 7, 0.8, 0.6, gold(), 0, H - 6.4, z + 0.3);
  f.box(W + 0.4, 1.4, 1.2, white(), 0, H - 7.4, z + 0.4);
  for (let x = -W / 2 + 4; x <= W / 2 - 4; x += 1.6) f.box(0.7, 0.6, 0.5, white(), x, H - 8, z + 1.1);
  for (let y = 0; y < 3.2; y += 1.05) f.box(W - 7.6, 0.9, 0.5, mat('#e4ddcd'), 0, y, z + 0.3);
  for (const s of [-1, 1]) {
    f.mesh(turned([[1.0, 0], [0.8, 0.6], [0.72, 1], [0.7, 12], [0.95, 12.6], [1.1, 13.2]], 16), white(), s * 8.6, 0, z + 0.9);
    f.box(2.4, 0.8, 2.2, gold(), s * 8.6, 13.4, z + 0.9);
    const wx = s * (W / 2 - 7.5);
    arcade(f, { x: wx, width: 6.4, y: 3.2, height: 12, n: 1, archW: 4.2, archH: 9.5, z: z + 0.25, depth: 0.5, recess: 0.4, kind: 'round', wall: white(), back: mat('#2b3436', { metalness: 0.3, roughness: 0.25 }), bulbs: 1.0 });
    f.box(4.6, 0.5, 0.9, gold(), wx, 3.2, z + 0.6);
    for (const dx of [-1.2, 0, 1.2]) f.box(0.15, 9, 0.2, gold(), wx + dx, 3.4, z + 0.45);
  }
  f.box(4, 2.4, 1.6, white(), 0, 13.2, z + 0.5);
  const fan = new THREE.Mesh(new THREE.CircleGeometry(6.2, 24, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#f4dfa0', emissive: '#d9a845', emissiveIntensity: 0.7, roughness: 0.3 }));
  fan.position.set(0, 7, z + 0.05);
  f.add(fan);
  for (let i = 1; i < 8; i++) { const a = (i / 8) * Math.PI; const bar = new THREE.Mesh(new THREE.BoxGeometry(0.2, 6, 0.2), gold()); bar.position.set(Math.cos(a) * 3, 7 + Math.sin(a) * 3, z + 0.12); bar.rotation.z = a - Math.PI / 2; f.add(bar); }
  f.box(12.6, 0.5, 0.4, gold(), 0, 6.8, z + 0.15);
  f.box(0.3, 6.8, 0.3, gold(), 0, 0, z + 0.15);
  f.finish();
}

// --- Office -------------------------------------------------------------------
// Named on the 1907 atlas. Modeled as a small classical pavilion in staff.
export function buildOffice(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = b.h, z = D / 2;
  f.box(W, H, D, windowsMat(Math.round(D / 8), 2), 0, 0, 0);
  f.solid(0, 0, W, D, 0, H + 8);
  f.box(W - 0.2, H, 0.5, white(), 0, 0, z);
  arcade(f, { width: W - 6, y: 0, height: H - 4, n: 3, archW: 5, archH: 10, sill: 1, z: z + 0.6, depth: 0.6, kind: 'round', wall: trim(), back: dark(), recess: 0.4 });
  for (const s of [-1, 0.33, -0.33, 1]) f.box(1.6, H - 4, 1, white(), s * (W / 2 - 1.5), 0, z + 0.8);
  band(f, W + 1, H - 4, z, trim(), 1.6, 1.6);
  const ped = new THREE.Shape([new THREE.Vector2(-W / 2 - 0.6, 0), new THREE.Vector2(W / 2 + 0.6, 0), new THREE.Vector2(0, 6)]);
  f.mesh(new THREE.ExtrudeGeometry(ped, { depth: 1.4, bevelEnabled: false }), white(), 0, H, z - 0.8);
  f.mesh(gableRoof(D, W + 1, 6), mat('#9b917f'), 0, H, 0, Math.PI / 2);
  sign(f, 'OFFICE', 10, 1.8, 0, H - 3.6, z + 1.2, { fg: '#3a2f22', font: 'bold 120px Georgia, serif' });
  flag(f, 0, H + 6, z - 1, 12);
  f.finish();
}

// --- Scenic Railway ------------------------------------------------------------
// Named on the 1907 atlas: a long shed down the whole west edge with a loop by
// the beach. Modeled as a clapboard shed with painted rock scenery on top.
export function buildScenic(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = b.h;
  f.box(W, H, D, tiled('clapboard', [W / 8, H / 6]), 0, 0, 0);
  f.mesh(gableRoof(W, D + 2, 8), mat('#8f8676'), 0, H, 0);
  f.solid(0, 0, W, D, 0, H + 8);
  // painted rock peaks along the ridge, in craggy papier-mache
  let k = 0;
  for (let x = -W / 2 + 30; x < W / 2 - 20; x += 70, k++) {
    const h = 22 + ((Math.round(x) * 7) % 20 + 20) % 20;
    addRock(f, rockMass(20, h, Math.min(D / 2, 18), 40 + k, { tint: '#8a847b', pale: '#cec8bd' }), x, H - 2, 0);
  }
  // pilasters and a cornice break up the long clapboard flank
  for (const s of [-1, 1]) for (let x = -W / 2 + 6; x < W / 2 - 4; x += 24) {
    f.box(2.4, H, 0.8, white(), x, 0, s * (D / 2 + 0.3));
    f.box(16, 3, 0.3, dark(), x + 12, H - 9, s * (D / 2 + 0.2));
  }
  for (const s of [-1, 1]) f.box(W + 1, 1.4, 1.4, white(), 0, H - 1.4, s * (D / 2 + 0.4));
  f.bulbLine(-W / 2, H + 0.2, D / 2 + 0.6, W / 2, H + 0.2, D / 2 + 0.6, 3);
  f.finish();
}

