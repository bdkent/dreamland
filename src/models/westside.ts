import * as THREE from 'three';
import { BuildCtx, mat } from '../kit';
import { Block } from '../siteplan';
import { inUse } from './playhouse';
import { belshazzar } from './spectacles';
import { Frame } from './frame';
import { powerHall } from './powerhouse';
import { arcade, band, body, bulbRect, dark, facingFor, flag, gold, trim, white } from './common';
import { bulbWord, sign } from './eastside';
import { glow, lit, panelDoors } from './interior';
import { closedCurtain, lobby } from './lobby';
import { RockRange, figure, gableRoof, hipRoof, pierced, ribbedGlobe, roundArch, scenery, solidShape, spire, tiled, turned, windowsMat } from './ornament';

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
  let feast: ((dt: number) => void) | undefined, feastLod: THREE.LOD | undefined;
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
    // Body behind the arch recess. The Orient's front (below) stands against its
    // north half, so that side is hollow behind it, for the lobby.
    const xo = W / 2 - 21.5, xl = cx - aw / 2, xr = cx + aw / 2, zo = z - 14, lobbyH = 13;
    f.box(xo - xl, ph, pd - 5, staff, (xo + xl) / 2, 0, back + (pd - 5) / 2);
    // through its back runs the passage from the Orient's lobby to the theatre behind
    const px = W / 2 - 11, pw = 8, phh = 11;
    f.box(xr - xo, ph - phh, zo - back, staff, (xr + xo) / 2, phh, (zo + back) / 2);
    f.box(px - pw / 2 - xo, phh, zo - back, staff, (px - pw / 2 + xo) / 2, 0, (zo + back) / 2);
    f.box(xr - px - pw / 2, phh, zo - back, staff, (xr + px + pw / 2) / 2, 0, (zo + back) / 2);
    f.box(xr - xo, ph - lobbyH, 9, staff, (xr + xo) / 2, lobbyH, z - 9.5);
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
    const half = xo - (cx - R + 0.6);
    const sc2 = new THREE.Mesh(new THREE.PlaneGeometry(half, sy - 9), sceneM);
    sc2.position.set(xo - half / 2, 9 + (sy - 9) / 2, z - 4.9);
    f.add(sc2);
    // three doorways under it, lamplit, their curtains drawn
    const inner = Frame.forBlock(ctx, b, facingFor(b));
    inner.box(half, 9, 0.2, lit('#a3623c', 0.34), xo - half / 2, 0, z - 4.9);
    for (let k = 0; k < 3; k++) {
      const dx = xo - half + 3.2 + k * 6.2;
      closedCurtain(inner, dx, 0, z - 4.3, 4.6, 7.6, k % 2 ? '#2f5d6a' : '#8c2f2b');
      for (const s of [-1, 1]) inner.box(0.5, 8.2, 0.9, lit('#e2c88c', 0.38), dx + s * 2.6, 0, z - 4.5);
      if (k < 2) inner.sphere(0.45, glow(), dx + 3.1, 6.6, z - 4.2, 10);
    }
    inner.box(half, 0.7, 1, lit('#e2c88c', 0.38), xo - half / 2, 8.3, z - 4.5);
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
    f.solid((xo + xl) / 2, back + pd / 2, xo - xl, pd, 0, ly + 12);
    f.solid((px - pw / 2 + xo) / 2, (zo + back) / 2, px - pw / 2 - xo, zo - back, 0, ly + 12);
    f.solid((xr + px + pw / 2) / 2, (zo + back) / 2, xr - px - pw / 2, zo - back, 0, ly + 12);
    f.solid(px, (zo + back) / 2, pw, zo - back, phh, ly + 12);
    f.solid((xr + xo) / 2, z - 7, xr - xo, 14, lobbyH, ly + 12);
    // the ELLIS' ORIENT front under its small fluted dome
    const ox = W / 2 - 11, ow = 21, oh = 20;
    // a shell round the lobby
    f.box(ow, oh - 13, 14, staff, ox, 13, z - 7);
    for (const s of [-1, 1]) f.box((ow - pw) / 2, 13, 1, staff, ox + (s * (ow + pw)) / 4, 0, z - 13.5);
    f.box(pw, 13 - phh, 1, staff, ox, phh, z - 13.5);
    for (const s of [-1, 1]) {
      f.box(1, 13, 13, staff, ox + s * (ow / 2 - 0.5), 0, z - 6.5);
      f.box((ow - 9) / 2, 13, 0.6, staff, ox + s * (4.5 + (ow - 9) / 4), 0, z - 0.3);
      f.solid(ox + s * (4.5 + (ow - 9) / 4), z - 0.3, (ow - 9) / 2, 1.2, 0, oh);
      f.solid(ox + s * (ow / 2 - 0.5), z - 7, 1, 14, 0, oh);
    }
    for (const s of [-1, 1]) f.solid(ox + (s * (ow + pw)) / 4, z - 13.6, (ow - pw) / 2, 1, 0, oh);
    const way = lobby(inner, { x: ox, z: z - 0.6, w: 15, d: 12.4, h: 13, wall: '#a3623c', velvet: '#2f5d6a', title: "ELLIS' ORIENT", desk: 1 });
    // the passage, and the theatre in a plain hall at the back of the building
    {
      const cream = lit('#e2c88c', 0.34), zp = (way.z + back) / 2, lp = way.z - back;
      for (const s of [-1, 1]) inner.box(0.15, phh, lp, lit('#a3623c', 0.3), px + s * (pw / 2 - 0.08), 0, zp);
      inner.box(pw, 0.15, lp, cream, px, phh - 0.16, zp); inner.box(pw, 0.2, lp, lit('#7a2328', 0.32), px, 0, zp);
      inner.sphere(0.55, glow(), px, phh - 1.1, zp, 10);
      const x0 = W / 2 - 44, x1 = W / 2 - 1.6, xm = (x0 + x1) / 2, hw = x1 - x0, hh = 28, zb = -D / 2 + 2, ht = 0.7;
      for (const s of [-1, 1]) { f.box(ht, hh, back - zb, staff, xm + s * (hw / 2 - ht / 2), 0, (back + zb) / 2); }
      f.box(hw, hh, ht, staff, xm, 0, zb + ht / 2);
      f.mesh(gableRoof(hw + 2, back - zb + 1, 7), slate, xm, hh, (back + zb) / 2);
      f.box(hw - 0.2, 0.5, back - zb - 0.4, staff, xm, hh - 0.5, (back + zb) / 2);
      f.box(1, 1.2, back - zb, trim(), x0 - 0.2, hh - 1.4, (back + zb) / 2); f.box(0.8, 2.4, back - zb, stoneBase, x0 - 0.2, 0, (back + zb) / 2);
      for (let q = zb + 5; q < back - 2; q += 11) { f.box(0.8, hh - 1.4, 1.4, trim(), x0 - 0.2, 0, q); f.box(0.3, 8, 3.4, mat('#3a2c22'), x0 - 0.05, 11, q + 5.5); }
      f.solid(xm, (back + zb) / 2, hw, back - zb, hh - 1, hh + 7);
      const hall = Frame.forBlock(ctx, b, facingFor(b));
      feast = belshazzar(hall, xm, hw - ht * 2 - 0.7, { x: px, z: back, w: way.w, h: way.h }, zb + 1.2, 26);
      feastLod = hall.finishHiddenBeyond(80, { x: xm, z: (back + zb) / 2 });
    }
    inner.finishHiddenBeyond(260);
    f.box(ow + 1, 1, 15, trim(), ox, oh, z - 7);
    // a pointed Moorish doorway with a bulb outline, latticed windows either side,
    // corner pilasters with ball finials and a painted tile band under the cornice
    for (const sx2 of [-1, 1]) f.box(2.6, 5, 0.1, mat('#3a2c22'), ox + sx2 * 7.2, 5, z + 0.06);
    arcade(f, { x: ox, width: ow - 0.4, y: 0, height: 13, n: 1, archW: 9, archH: 12, z: z + 0.2, depth: 0.6, kind: 'pointed', wall: staff, bulbs: 1.1 });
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
    f.solid(ox, z - 7, ow, 14, 13, oh + 12);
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
  return { update: (dt: number) => { if (feast && feastLod && inUse(feastLod)) feast(dt); } };
}

// --- Electricity ----------------------------------------------------------------
// From the 1904 photograph "Electric Plant" (Coney Island and the Jews / scit1904
// in the sources catalog): a great horseshoe arch of concentric ribbed and
// coffered bands round a dark horseshoe doorway, framed by a segmental band of
// radiating rods hung with garlands, a cartouche and an urn finial on the
// crown; two square towers with pyramid caps and carved tops either side,
// trellis panels on their lower faces. The atlas draws the building in brick.
export function buildElectricity(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = b.h, z = D / 2;
  const staff = white();
  const cy = 14.6, rDoor = 4.8, ta = 0.873; // arch centre height, doorway radius, horseshoe overrun below the centre (50 deg)
  const jx = Math.cos(Math.PI + ta) * rDoor; // doorway jamb (negative x)
  const arcPts = (r: number, a0: number, a1: number, n = 40, oy = cy) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * (i / n); return new THREE.Vector2(Math.cos(a) * r, oy + Math.sin(a) * r); });
  // the front wall, pierced by the horseshoe doorway
  const door = [new THREE.Vector2(jx, 0), ...arcPts(rDoor, Math.PI + ta, -ta), new THREE.Vector2(-jx, 0)];
  f.mesh(pierced(W - 0.2, H - 8, [door], 2), staff, 0, 0, z);
  // the building behind is the walk-in power plant (powerhouse.ts); a short vestibule joins the two
  const djx = -jx;
  const inner = Frame.forBlock(ctx, b, facingFor(b));
  powerHall(f, inner, W / 2 - 1, -D / 2 + 1, z - 4.5, H - 8, djx, 12, mat('#b9806a'));
  inner.finishHiddenBeyond(110);
  for (const s of [-1, 1]) {
    f.box(0.6, 12, 4.5, staff, s * (djx + 0.3), 0, z - 2.25);
    f.solid(s * (djx + 0.3), z - 2.25, 0.6, 4.5, 0, 14);
    f.solid(s * (djx + (W / 2 - djx) / 2), z - 1, W / 2 - djx, 2, 0, H);
  }
  f.box(djx * 2, 0.6, 4.5, staff, 0, 12, z - 2.25);
  f.solid(0, z - 1, djx * 2, 2, 12, H);
  // concentric bands, each stepped forward of the one inside it
  const ring = (r0: number, r1: number, front: number, m: THREE.Material) => {
    const pts = [...arcPts(r1, Math.PI + ta, -ta), ...arcPts(r0, -ta, Math.PI + ta)];
    f.mesh(solidShape(pts, 1.2), m, 0, 0, z + front);
  };
  const bands: [number, number, number][] = [[rDoor, 5.6, 0.3], [5.6, 7.9, 0.6], [7.9, 8.4, 0.9], [8.4, 10.6, 1.0], [10.6, 11.4, 1.3]];
  bands.forEach(([r0, r1, fr], i) => ring(r0, r1, fr, i % 2 ? trim() : staff));
  // coffers in the two broad bands: dark sunk panels set radially
  const coffer = mat('#5d574d', { roughness: 0.9 });
  for (const [r0, r1, fr, n] of [[5.6, 7.9, 0.6, 30], [8.4, 10.6, 1.0, 40]] as const) {
    const rm = (r0 + r1) / 2;
    for (let i = 0; i <= n; i++) {
      const a = -ta + (Math.PI + 2 * ta) * (i / n);
      const m = new THREE.Mesh(new THREE.BoxGeometry((r1 - r0) * 0.62, ((Math.PI + 2 * ta) * rm / n) * 0.5, 0.2), coffer);
      m.position.set(Math.cos(a) * rm, cy + Math.sin(a) * rm, z + fr + 0.02);
      m.rotation.z = a;
      f.add(m);
    }
  }
  // plinth blocks under the band ends, each with a carved cartouche
  for (const sx of [-1, 1]) {
    f.box(7.4, 6.4, 2.8, staff, sx * 8.1, 0, z + 0.4);
    f.mesh(new THREE.TorusGeometry(1.1, 0.25, 6, 16), trim(), sx * 8.1, 3.6, z + 1.85);
    f.mesh(new THREE.CircleGeometry(1.0, 16), mat('#e6dfcf'), sx * 8.1, 3.6, z + 1.82);
  }
  // the segmental band of radiating rods over the arch
  const tw = 7.5, inX = W / 2 - tw; // tower width, inner face of the towers
  const segY = 18, crown = 33.5;
  const yc = (crown * crown - segY * segY - inX * inX) / (2 * (crown - segY)), R = crown - yc;
  const a0 = Math.atan2(segY - yc, inX);
  const fan = [...arcPts(R, a0, Math.PI - a0, 40, yc), ...arcPts(11.4, Math.PI - 0.12, 0.12, 40)];
  f.mesh(solidShape(fan, 0.8), mat('#6d6556', { roughness: 0.8 }), 0, 0, z + 0.6);
  const rod = mat('#cfc6b2', { roughness: 0.6 });
  for (let i = 0; i <= 70; i++) {
    const a = 0.12 + (Math.PI - 0.24) * (i / 70);
    const ox = 0, oyy = cy - yc, od = ox * Math.cos(a) + oyy * Math.sin(a);
    const tEnd = -od + Math.sqrt(od * od - (oyy * oyy) + R * R) - 0.3;
    const tStart = 11.6;
    if (tEnd <= tStart + 0.3) continue;
    const len = tEnd - tStart, mid = (tStart + tEnd) / 2;
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.22, 0.25), rod);
    m.position.set(Math.cos(a) * mid, cy + Math.sin(a) * mid, z + 0.75 + (i % 2) * 0.12);
    m.rotation.z = a;
    f.add(m);
  }
  // moulding round the fan, garland swags hung along it, cartouche and urn on the crown
  const mould = new THREE.Mesh(new THREE.TorusGeometry(R, 0.45, 6, 40, Math.PI - 2 * a0), staff);
  mould.position.set(0, yc, z + 1.2);
  mould.rotation.z = a0;
  f.add(mould);
  const leaf = mat('#d9d0bc');
  for (let k = 0; k < 8; k++) {
    const aA = a0 + (Math.PI - 2 * a0) * (k / 8), aB = a0 + (Math.PI - 2 * a0) * ((k + 1) / 8);
    if (Math.abs((aA + aB) / 2 - Math.PI / 2) < 0.12) continue; // the cartouche sits here
    for (let j = 0; j <= 8; j++) {
      const u = j / 8, a = aA + (aB - aA) * u, sag = Math.sin(u * Math.PI) * 1.6;
      f.sphere(0.42, leaf, Math.cos(a) * (R - sag), yc + Math.sin(a) * (R - sag), z + 1.6, 6);
    }
  }
  const cart = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 10), staff);
  cart.scale.set(1, 1.35, 0.4);
  cart.position.set(0, crown - 0.6, z + 1.6);
  f.add(cart);
  f.box(5, 1.2, 1.6, staff, 0, crown + 1, z + 0.8);
  f.mesh(turned([[0.01, 0], [1.4, 0], [1.6, 0.6], [0.7, 1.4], [0.8, 2], [1.8, 3.2], [1.9, 4.2], [1.2, 5], [0.6, 5.4], [0.01, 5.6]], 14), staff, 0, crown + 2.2, z + 0.8);
  for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.225; const m = new THREE.Mesh(new THREE.ConeGeometry(0.22, 3, 5), leaf); m.position.set(Math.sin(a) * 1.2, crown + 9 + Math.cos(a) * 0.6, z + 0.8); m.rotation.z = -a; f.add(m); }
  // the two towers: trellis panels below the cornice line, plain shafts, carved tops, pyramid caps
  const lat = latticeMat();
  for (const sx of [-1, 1]) {
    const tx = sx * (W / 2 - tw / 2);
    f.box(tw, H - 4, 8, staff, tx, 0, z - 3.5);
    f.box(tw + 0.8, 1.2, 8.8, trim(), tx, 17, z - 3.5);
    f.box(tw + 0.8, 1, 8.8, trim(), tx, 0, z - 3.5);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(tw - 1.6, 13), lat);
    pane.position.set(tx, 9, z + 0.52);
    f.add(pane);
    f.box(0.6, 12, 0.4, staff, tx, 2.5, z + 0.6); // the scrolled pilaster strip in each panel
    f.mesh(new THREE.TorusGeometry(0.7, 0.2, 6, 12), staff, tx - 0.6, 14.4, z + 0.7);
    f.mesh(new THREE.TorusGeometry(0.7, 0.2, 6, 12), staff, tx + 0.6, 14.4, z + 0.7);
    // carved top: a cartouche panel with festoons and scrolls at the corners
    f.box(tw + 0.6, 1, 8.6, trim(), tx, H - 11, z - 3.5);
    f.box(4, 2, 0.4, mat('#e6dfcf'), tx, H - 10, z + 0.6);
    for (let j = 0; j <= 6; j++) { const u = j / 6; f.sphere(0.35, leaf, tx - 2.8 + u * 5.6, H - 6.6 - Math.sin(u * Math.PI) * 1.2, z + 0.75, 6); }
    for (const cx of [-1, 1]) f.mesh(new THREE.TorusGeometry(0.8, 0.28, 6, 12), staff, tx + cx * (tw / 2 - 0.4), H - 5.6, z + 0.6);
    const cap = new THREE.Mesh(new THREE.ConeGeometry((tw + 0.8) / Math.SQRT2, 4.4, 4), mat('#d6cdb8'));
    cap.rotation.y = Math.PI / 4;
    cap.position.set(tx, H - 4 + 2.2, z - 3.5);
    f.add(cap);
    f.bulbLine(tx - sx * (tw / 2 - 0.3), 1, z + 0.6, tx - sx * (tw / 2 - 0.3), H - 5, z + 0.6, 1.6);
    f.solid(tx, z - 3.5, tw, 8, 0, H);
  }
  // the walls between the towers and the arch: trellis too, under the cornice line
  for (const sx of [-1, 1]) {
    const px = sx * (inX - 1.1);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 10), lat);
    pane.position.set(px, 7.6, z + 0.03);
    f.add(pane);
  }
  f.box(W - 2 * tw, 1, 0.8, trim(), 0, H - 8, z);
  // bulbs: on the door band, the crown band, and along the fan's edge
  f.bulbPath(arcPts(rDoor + 0.4, Math.PI + ta, -ta, 30), z + 1.6, 1.0);
  f.bulbPath(arcPts(11.1, Math.PI + ta, -ta, 50), z + 2.6, 1.2);
  f.bulbPath(arcPts(R + 0.6, a0, Math.PI - a0, 50, yc), z + 1.8, 1.3);
  f.finish();
}

let latTex: THREE.Material | null = null;
/** Staff trellis: a diamond lattice in relief, cream on a shadowed ground. */
function latticeMat() {
  if (latTex) return latTex;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#9d9585'; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = '#efe9dc'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64);
  g.moveTo(32, -32); g.lineTo(96, 32); g.moveTo(-32, 32); g.lineTo(32, 96); g.moveTo(32, 96); g.lineTo(96, 32); g.moveTo(-32, 32); g.lineTo(32, -32); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 5);
  latTex = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 });
  return latTex;
}

// --- Office -------------------------------------------------------------------
// Named on the 1907 atlas. Modeled as a small classical pavilion in staff.
export function buildOffice(ctx: BuildCtx, b: Block) {
  // No photograph shows the Office; the atlas only names it. Drawn as a park
  // superintendent's frame cottage of the day: boarded walls, a turned-post
  // porch with a balcony over it, sash windows, a shingled hip roof with a dormer.
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = b.h - 2, z = D / 2, P = 6.5;
  const boards = tiled('clapboard', [2, 3]), wood = trim(), paint = white();
  const green = mat('#4a5c4b'), glass = mat('#2c363b', { roughness: 0.25, metalness: 0.2 }), blind = mat('#d9cda9');
  f.box(W, H, D - 1, windowsMat(Math.round(D / 9), 2, '#ece4d2', '#2c363b'), 0, 0, -0.5);
  f.box(W, H, 1, boards, 0, 0, z - 0.5);
  f.solid(0, 0, W, D, 0, H + 8);
  for (const s of [-1, 1]) {
    f.box(1, H, 1, paint, s * (W / 2 - 0.4), 0, z - 0.3);
    f.box(1, H, 1, paint, s * (W / 2 - 0.4), 0, -z + 0.3);
  }
  f.box(W + 0.4, 1.6, D + 0.4, wood, 0, 0, 0);
  // front: door between bay windows below, four sashes above
  const sash = (x: number, y: number, w: number, h: number) => {
    f.box(w + 1, h + 1, 0.3, paint, x, y - 0.5, z + 0.1);
    f.box(w + 1.8, 0.5, 0.9, paint, x, y + h + 0.5, z + 0.3);
    f.box(w + 1.6, 0.4, 0.9, paint, x, y - 0.8, z + 0.3);
    f.box(w, h, 0.3, glass, x, y, z + 0.16);
    f.box(w - 0.1, h * 0.3, 0.3, blind, x, y + h * 0.7, z + 0.18);
    f.box(w, 0.25, 0.3, paint, x, y + h / 2, z + 0.24);
    f.box(0.18, h, 0.3, paint, x, y, z + 0.24);
    for (const s of [-1, 1]) f.box(w * 0.42, h + 0.4, 0.18, green, x + s * (w * 0.76 + 0.3), y - 0.2, z + 0.14); // shutters
  };
  for (const x of [-10.5, 10.5]) sash(x, 3.4, 4, 6);
  for (const x of [-11.5, 0, 11.5]) sash(x, 14, 3.2, 5.4);
  f.box(5.4, 9, 0.4, paint, 0, 0.8, z + 0.1);
  f.box(3.8, 7.4, 0.4, green, 0, 0.9, z + 0.2);
  f.box(2.6, 2.8, 0.4, glass, 0, 4.8, z + 0.26);
  for (const s of [-0.85, 0.85]) f.box(1.2, 2.4, 0.4, mat('#3c4c3e'), s, 1.6, z + 0.26);
  f.sphere(0.16, gold(), 1.5, 4.2, z + 0.5, 8);
  // the porch and its balcony
  f.box(W - 2, 0.8, P, mat('#8b7a60'), 0, 0, z + P / 2);
  f.box(8, 0.4, 1.4, mat('#8b7a60'), 0, 0, z + P + 0.7);
  f.floor(0, z + P / 2, W - 2, P, 0.8);
  f.floor(0, z + P + 0.7, 8, 1.4, 0.4);
  f.box(W - 1, 0.7, P + 0.8, paint, 0, 11, z + P / 2);
  f.box(W - 2, 0.9, 0.5, wood, 0, 10.2, z + P - 0.6);
  const post = turned([[0.55, 0], [0.55, 1.6], [0.3, 1.9], [0.42, 3], [0.34, 5.6], [0.24, 7.4], [0.4, 7.7], [0.55, 8], [0.55, 9.4]], 10);
  const px = [-W / 2 + 2, -5, 5, W / 2 - 2];
  for (const x of px) {
    f.mesh(post, paint, x, 0.8, z + P - 0.6);
    f.box(0.6, 3.6, 0.6, paint, x, 11.7, z + P - 0.6);
    f.sphere(0.45, paint, x, 15.6, z + P - 0.6, 10);
    for (const s of [-1, 1]) if (Math.abs(x + s * 2) < W / 2 - 1) {
      const br = new THREE.Mesh(new THREE.TorusGeometry(2, 0.14, 5, 8, Math.PI / 2), paint);
      br.position.set(x + s * 2.2, 8.2, z + P - 0.6);
      br.rotation.y = s > 0 ? Math.PI : 0;
      f.add(br);
    }
  }
  const pickets = (x0: number, x1: number, y: number) => {
    f.box(x1 - x0, 0.25, 0.4, paint, (x0 + x1) / 2, y + 2.8, z + P - 0.6);
    f.box(x1 - x0, 0.2, 0.3, paint, (x0 + x1) / 2, y + 0.4, z + P - 0.6);
    for (let x = x0 + 0.5; x < x1; x += 0.8) f.box(0.16, 2.4, 0.16, paint, x, y + 0.5, z + P - 0.6);
  };
  pickets(px[0], px[3], 11.7);
  pickets(px[0], px[1], 0.8);
  pickets(px[2], px[3], 0.8);
  f.solid(-W / 4 - 1, z + P / 2, W / 2 - 6, P, 0, 11);
  f.solid(W / 4 + 1, z + P / 2, W / 2 - 6, P, 0, 11);
  // eaves on brackets, hip roof, dormer, chimneys
  f.box(W + 4, 0.7, D + 4, paint, 0, H, 0);
  for (let x = -W / 2 + 1; x <= W / 2; x += 4) f.box(0.4, 1.3, 1.6, wood, x, H - 1.3, z + 0.9);
  const shingle = mat('#6b5546', { roughness: 0.95 });
  f.mesh(hipRoof(W + 5, D + 5, 11), shingle, 0, H + 0.7, 0);
  f.box(9, 6, 9, boards, 0, H + 1.4, z - 7);
  f.mesh(gableRoof(12, 11, 4), shingle, 0, H + 7.4, z - 7.4, Math.PI / 2);
  for (const x of [-1.9, 1.9]) { f.box(2.8, 4, 0.3, paint, x, H + 2.6, z - 2.4); f.box(2.2, 3.4, 0.3, glass, x, H + 2.9, z - 2.3); }
  const brick = tiled('brick', [1, 2]);
  for (const [x, zc] of [[7, -14], [-7, 12]]) { f.box(2.6, 15, 2.6, brick, x, H, zc); f.box(3.2, 0.7, 3.2, wood, x, H + 15, zc); }
  sign(f, 'OFFICE', 10, 1.9, 0, 9.2, z + P - 0.2, { bg: '#2f4536', fg: '#efe3c0', font: 'bold 96px Georgia, serif' });
  bulbRect(f, 0, 0.8, W - 4, 10.6, z + P - 0.1, 2.2);
  flag(f, 0, H + 11.4, 0, 12);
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
  // battens over the roof boards, a ridge cap and gutters
  const batten = mat('#6f675a');
  for (const s of [-1, 1]) {
    const sl = Math.hypot(D / 2 + 1, 8), a = Math.atan2(8, D / 2 + 1);
    for (let x = -W / 2 + 4; x < W / 2; x += 8) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.25, sl), batten);
      r.position.set(x, H + 4.1, (s * (D / 2 + 1)) / 2);
      r.rotation.x = s * a;
      r.castShadow = r.receiveShadow = true;
      f.add(r);
    }
    f.box(W, 0.6, 0.7, batten, 0, H - 0.4, s * (D / 2 + 1.2));
  }
  f.box(W, 0.5, 1.4, batten, 0, H + 7.8, 0);
  // painted rock peaks along the ridge, in craggy papier-mache
  let k = 0;
  let range: RockRange | undefined; // three peaks to a mesh, so each stretch picks its own level of detail
  for (let x = -W / 2 + 30; x < W / 2 - 20; x += 70, k++) {
    const h = 22 + ((Math.round(x) * 7) % 20 + 20) % 20;
    if (k % 3 === 0) { range?.addTo(f); range = new RockRange(); }
    range!.add([20, h, Math.min(D / 2, 18), 40 + k, { tint: '#8a847b', pale: '#cec8bd' }], x, H - 1, 0, k * 1.7);
  }
  range?.addTo(f);
  // pilasters and a cornice break up the long clapboard flank
  for (const s of [-1, 1]) for (let x = -W / 2 + 6; x < W / 2 - 4; x += 24) {
    f.box(2.4, H, 0.8, white(), x, 0, s * (D / 2 + 0.3));
    f.box(16, 3, 0.3, dark(), x + 12, H - 9, s * (D / 2 + 0.2));
  }
  for (const s of [-1, 1]) f.box(W + 1, 1.4, 1.4, white(), 0, H - 1.4, s * (D / 2 + 0.4));
  f.bulbLine(-W / 2, H + 0.2, D / 2 + 0.6, W / 2, H + 0.2, D / 2 + 0.6, 3);
  f.finish();
}

