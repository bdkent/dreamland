import * as THREE from 'three';
import { BuildCtx, mat } from '../kit';
import { Block } from '../siteplan';
import { Frame } from './frame';
import { arcade, band, body, bulbRect, dark, facingFor, flag, gold, trim, white } from './common';
import { bulbWord, sign } from './eastside';
import { figure, gableRoof, hipRoof, roundArch, spire, tiled, windowsMat } from './ornament';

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
  const house = (x: number, zc: number, w: number, d: number, wallH: number, roof: 'gable' | 'hip' | 'pyramid', gableFront: boolean) => {
    f.box(w, wallH * 0.45, d, stoneBase, x, 0, zc);
    f.box(w + 0.6, wallH * 0.55, d + 0.6, w > 14 ? timber2 : timber, x, wallH * 0.45, zc);
    const rh = Math.max(w, d) * 0.75;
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
  while (x < W / 2 - 4) {
    const w = Math.min(widths[k % widths.length], W / 2 - x);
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
    const h = 14 + ((i * 5) % 4) * 2.5;
    house(s.x + s.w / 2, z - fd / 2, s.w, fd, h, i % 3 === 1 ? 'pyramid' : 'gable', i % 3 !== 1);
    f.solid(s.x + s.w / 2, z - fd / 2, s.w, fd, 0, h + 12);
  });
  // gate: two round towers with conical caps and a timbered bridge-house over the arch
  for (const s of [-1, 1]) {
    const tx = s * (gateW / 2 + 4);
    f.cyl(5, 5.4, 26, stoneBase, tx, 0, z - 4, 16);
    f.cyl(5.6, 5.2, 4, timber, tx, 26, z - 4, 16);
    f.mesh(spire(6.4, 16, 16), slateDark, tx, 30, z - 4);
    f.sphere(0.6, gold(), tx, 46.4, z - 4, 8);
    f.solid(tx, z - 4, 10, 10, 0, 46);
    f.bulbLine(tx, 30, z + 2.5, tx, 46, z - 4, 1.4);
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
  // --- The village inside: lanes, a square and a town hall ---------------------
  const backZ = -D / 2;
  const innerZ0 = z - fd - 6; // first row of houses behind the front range
  for (let row = 0; row < 3; row++) {
    const zc = innerZ0 - 8 - row * 26;
    if (zc - 8 < backZ + 4) break;
    for (let hx = -W / 2 + 10; hx < W / 2 - 8; hx += 15) {
      if (Math.abs(hx) < 16 && row < 2) continue; // the square behind the gate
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

// --- End of the World ---------------------------------------------------------
// From the 1906 view "Entrance to 'End of the World,' Dreamland" (3c12924):
// a long front painted with storm clouds; a great carved arch with an angel
// spreading her wings on top, opening on Dante's "human forest" of writhing
// trunks; a second, rock-framed grotto arch beneath a carved frame holding a
// painted night sky, with winged cherub heads; a heavy cornice.
export function buildEndOfWorld(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = b.h, z = D / 2;
  body(f, H - 2, mat('#d9d0bd'), mat('#9b917f'), 6);
  const mural = new THREE.MeshStandardMaterial({ map: cloudTexture(), roughness: 1 });
  const rock = mat('#cfc5b1', { flatShading: true });
  const a1 = { x: W * 0.22, w: 28, h: 32 };
  const a2 = { x: -W * 0.18, w: 20, h: 22 };
  const holes = [roundArch(a1.w, a1.h, a1.x, 0), roundArch(a2.w, a2.h, a2.x, 0)];
  const s = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(W / 2, H), new THREE.Vector2(-W / 2, H)]);
  for (const h of holes) s.holes.push(new THREE.Path(h));
  const geo = new THREE.ExtrudeGeometry(s, { depth: 2, bevelEnabled: false });
  geo.translate(0, 0, -2);
  // planar UVs so the mural spans the whole front
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + W / 2) / W, pos.getY(i) / H);
  f.mesh(geo, mural, 0, 0, z);
  band(f, W + 2, H - 3, z, trim(), 3, 3);
  f.bulbLine(-W / 2, H + 0.2, z + 2.6, W / 2, H + 0.2, z + 2.6, 1.6);
  // grottoes: dark, with tree trunks inside
  for (const a of [a1, a2]) {
    f.box(a.w, a.h, 0.5, mat('#2b2a26'), a.x, 0, z - 5.6);
    for (let i = 0; i < 7; i++) {
      const tx = a.x - a.w / 2 + 2.5 + (i * (a.w - 5)) / 6;
      const trunk = f.cyl(0.5, 0.9, a.h - 3 - (i % 3) * 2, mat('#5d554a'), tx, 0, z - 2.6 - (i % 2) * 1.6, 6);
      trunk.rotation.z = ((i % 3) - 1) * 0.12;
    }
    f.box(a.w, 0.4, 5, mat('#4d473f'), a.x, 0, z - 3);
    // rough carved rock around the opening
    const ring = roundArch(a.w + 3, a.h + 1.5, a.x, 0).slice(1, -1);
    ring.forEach((p, i) => {
      const r = 1.0 + ((i * 7) % 5) * 0.18;
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), rock);
      m.position.set(p.x, p.y, z + 0.4);
      m.rotation.set(i, i * 2, 0);
      f.add(m);
    });
    f.bulbPath(roundArch(a.w, a.h, a.x, 0).slice(1, -1), z + 1.4, 1.4);
  }
  // the angel over the great arch
  f.mesh(figure(9), white(), a1.x, a1.h + 2, z + 1.5);
  for (const sd of [-1, 1]) for (let i = 0; i < 8; i++) {
    const len = 15 - i * 1.2;
    const feather = new THREE.Mesh(new THREE.BoxGeometry(2, len, 0.5), white());
    feather.geometry.translate(0, len / 2, 0);
    feather.position.set(a1.x + sd * 1.2, a1.h + 9, z + 0.8 - i * 0.05);
    feather.rotation.z = -sd * (0.35 + i * 0.16);
    f.add(feather);
  }
  // framed night-sky panel over the small arch, cherubs top and bottom
  const px = a2.x + 6, py = a2.h + 4, pw = 26, ph = 15;
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: nightSkyTexture(), roughness: 1 }));
  sky.position.set(px, py + ph / 2, z + 0.2);
  f.add(sky);
  for (const [fx, fy, fw, fh] of [[px, py - 0.8, pw + 3, 1.6], [px, py + ph - 0.8, pw + 3, 1.6], [px - pw / 2 - 0.8, py, 1.6, ph], [px + pw / 2 + 0.8, py, 1.6, ph]]) f.box(fw, fh, 1.4, rock, fx, fy, z + 0.6);
  for (const cy of [py + ph + 1.4, py - 0.6]) {
    f.sphere(1.4, white(), px, cy, z + 1.2, 10);
    for (const sd of [-1, 1]) { const wg = f.box(4, 1.4, 0.4, white(), px + sd * 2.6, cy - 0.6, z + 1); wg.rotation.z = sd * 0.35; }
  }
  bulbRect(f, px, py - 1.6, pw + 4, ph + 3.2, z + 1.4, 1.6);
  sign(f, 'END OF THE WORLD', 17, 2.2, a1.x, a1.h - 11, z - 1.5, { fg: '#e8dcc0', font: 'bold 90px Georgia, serif' });
  // a plain door at the north end, as in the photograph
  f.box(5, 8, 0.4, mat('#e9e3d6'), -W / 2 + 8, 0, z + 0.2);
  f.finish();
}

function cloudTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 256;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#c9c3b8'); grad.addColorStop(1, '#e7e0d0');
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 256);
  // soft billows of storm cloud, darker low down, lit edges above
  for (let i = 0; i < 160; i++) {
    const x = (i * 97) % 1024, y = 20 + ((i * 53) % 220), r = 24 + ((i * 31) % 50);
    const dark = y > 120;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, dark ? 'rgba(120,118,122,0.22)' : 'rgba(252,249,240,0.3)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function nightSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 160;
  const g = c.getContext('2d')!;
  g.fillStyle = '#4f5568'; g.fillRect(0, 0, 256, 160);
  g.fillStyle = 'rgba(200,205,215,0.4)';
  for (let i = 0; i < 12; i++) { g.beginPath(); g.arc((i * 61) % 256, 90 + ((i * 37) % 60), 26, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#f4efd8';
  for (let i = 0; i < 26; i++) g.fillRect((i * 89) % 250, (i * 47) % 90, 3, 3);
  g.beginPath(); g.arc(80, 50, 14, 0.6, Math.PI * 1.6); g.arc(86, 46, 12, Math.PI * 1.6, 0.6, true); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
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
  const rock = mat('#9a917f', { roughness: 1, flatShading: true });
  for (let x = -W / 2 + 30; x < W / 2 - 20; x += 70) {
    const h = 22 + ((Math.round(x) * 7) % 20);
    const m = new THREE.Mesh(new THREE.ConeGeometry(18, h, 6, 1), rock);
    m.position.set(x, H + h / 2 - 2, 0);
    m.scale.z = 0.8;
    f.add(m);
  }
  f.bulbLine(-W / 2, H + 0.2, D / 2 + 0.6, W / 2, H + 0.2, D / 2 + 0.6, 3);
  f.finish();
}

