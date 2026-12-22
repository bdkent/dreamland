import * as THREE from 'three';
import { BuildCtx, mat } from '../kit';
import { INDOOR_LOD, ridersMesh, Seat } from '../look/crowd';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Block } from '../siteplan';
import { Gather } from './carving';
import { inUse } from './playhouse';
import { boysInBlue } from './spectacles';
import { Frame } from './frame';
import { arcade, band, bulbRect, dark, facingFor, flag, gold, trim, white } from './common';
import { sign } from './eastside';
import { panelDoors } from './interior';
import { lobby } from './lobby';
import { figure, gableRoof, pierced, pointedArch, reliefText, seatedLion, spire, statue, tiled, turned } from './ornament';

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
  // the drum wall, open at the front where the passage from the doors comes in (bostockArena)
  const gapA = 7 / r;
  f.mesh(new THREE.CylinderGeometry(r, r, 40, 48, 1, true, gapA, Math.PI * 2 - gapA * 2), mat('#ece5d5'), 0, 20, dz);
  f.mesh(new THREE.CylinderGeometry(r, r, 30, 6, 1, true, -gapA, gapA * 2), mat('#ece5d5'), 0, 25, dz);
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
    if (i === 8) continue; // the passage
    const a = (i / 32) * Math.PI * 2;
    f.box(2, 38, 1, cream, Math.cos(a) * (r + 0.3), 0, dz + Math.sin(a) * (r + 0.3), -a + Math.PI / 2);
  }

  // --- Wings: terrace front and the windowed hall behind -----------------------
  const AW = 58;
  const wingW = (W - AW) / 2;
  const terD = 9, terH = 11;
  const posters = ['LIONS', 'TIGERS', 'ELEPHANTS', 'LEOPARDS'].map((t, i) => new THREE.MeshStandardMaterial({ map: posterTexture(t, i), roughness: 0.8 }));
  for (const sx of [-1, 1]) {
    const cx = sx * (AW / 2 + wingW / 2);
    // hall behind
    // hall behind, cut back where it would poke into the round arena (drum radius r)
    {
      const x0 = AW / 2, x1 = AW / 2 + wingW, zf = z - terD, zb = z - fd;
      const rr = r + 0.6;
      const pts: [number, number][] = [[x0, zf], [x1, zf], [x1, zb]];
      const xb = Math.sqrt(Math.max(0, rr * rr - (zb - dz) ** 2));
      if (xb > x0 && xb < x1) {
        pts.push([xb, zb]);
        const za = dz + Math.sqrt(Math.max(0, rr * rr - x0 * x0));
        const a0 = Math.atan2(zb - dz, xb), a1 = Math.atan2(Math.min(za, zf) - dz, x0);
        for (let k = 1; k <= 12; k++) {
          const a = a0 + ((a1 - a0) * k) / 12;
          pts.push([Math.cos(a) * rr, dz + Math.sin(a) * rr]);
        }
      } else pts.push([x0, zb]);
      const sh = new THREE.Shape(pts.map(([x, zz]) => new THREE.Vector2(sx * x, -zz)));
      const g = new THREE.ExtrudeGeometry(sh, { depth: FH, bevelEnabled: false }).rotateX(-Math.PI / 2);
      f.mesh(g, wall, 0, 0, 0);
    }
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
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(5, 6.4), posters[(i + (sx > 0 ? 2 : 0)) % 4]);
      pm.position.set(x, 2.1 + 3.2, z + 0.42);
      f.add(pm, true);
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
  for (const sx of [-1, 1]) f.solid(sx * (W / 4 + 4), z - fd / 2, W / 2 - 8, fd, 0, FH + 4);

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
  const doorW = 10, doorH = 10;
  for (const sx of [-1, 1]) f.box((ow - doorW) / 2, spring, 1, mat('#ddd4c1'), sx * (ow + doorW) / 4, 0, sz - 0.5);
  f.box(doorW, spring - doorH, 1, mat('#ddd4c1'), 0, doorH, sz - 0.5);
  f.box(ow - 2, 4.6, 0.3, windowGrid(), 0, spring - 5.2, sz + 0.1);
  for (const sx of [-1, 1]) f.box((ow - 6 - doorW) / 2, 12, 0.6, mat('#2e2822'), sx * (ow - 6 + doorW) / 4, 0, sz + 0.1);
  f.box(doorW, 2, 0.6, mat('#2e2822'), 0, doorH, sz + 0.1);
  f.box(ow - 4, 3.6, 0.8, mat('#2c2622'), 0, 12, sz + 0.4);
  f.mesh(reliefText('BOSTOCK', 2.4, 0.3, { maxWidth: ow - 7 }), mat('#f3ecd8'), 0, 12.6, sz + 1.1);
  f.box(ow - 4, 1.4, 0.6, mat('#f3ecd8'), 0, 10.5, sz + 0.5);
  sign(f, 'THE ANIMAL KING', ow - 5, 1.2, 0, 10.6, sz + 0.85, { bg: '#f3ecd8', fg: '#2a2520', font: 'bold 70px Georgia, serif' });
  f.bulbLine(-ow / 2 + 2, 15.9, sz + 1.2, ow / 2 - 2, 15.9, sz + 1.2, 1.2);
  // tall admission boards either side of the doors
  for (const sx of [-1, 1]) {
    f.box(2.4, 10, 0.4, mat('#2b2a2c'), sx * (ow / 2 - 2.2), 0, sz + 1);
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
  for (const sx of [-1, 1]) f.solid(sx * (ow + doorW) / 4, sz - 0.5, (ow - doorW) / 2, 1, 0, spring);
  f.solid(0, sz - 0.5, doorW, 1, doorH, spring);
  // the arena inside is drawn only from close by (you can't see into it from outside)
  const arena = Frame.forBlock(ctx, b, facingFor(b));
  bostockArena(arena, r, dz, sz, doorW, doorH, z - fd);
  arena.finishHiddenBeyond(150);
  // tall black BOSTOCK boards hung on the piers either side of the arch (p.50)
  for (const sx of [-1, 1]) {
    const px = sx * (ow / 2 + 4.6);
    f.box(3.6, 24, 0.5, mat('#1f1d1c'), px, 4.5, front + 1.4);
    f.box(4.0, 24.4, 0.3, cream, px, 4.3, front + 1.2);
    'BOSTOCK'.split('').forEach((ch, k) => f.mesh(reliefText(ch, 2.6, 0.2, { maxWidth: 2.8 }), mat('#f3ecd8'), px, 25.4 - k * 3.05, front + 1.7));
  }
  // the cigar stand: an octagonal booth under a striped awning, CIGARS on its counter (p.50)
  {
    const cx = -AW / 2 - 16, cz = front + 9;
    f.cyl(3.6, 3.6, 3.2, cream, cx, 0, cz, 8);
    f.cyl(3.0, 3.0, 4, mat('#2b3036', { roughness: 0.25 }), cx, 3.2, cz, 8);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2 + Math.PI / 8; f.box(0.3, 4, 0.3, cream, cx + Math.cos(a) * 3.3, 3.2, cz + Math.sin(a) * 3.3); }
    const aw = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.6, 16, 1, true), new THREE.MeshStandardMaterial({ map: stripeTexture(), roughness: 0.8, side: THREE.DoubleSide }));
    aw.position.set(cx, 8.5, cz);
    aw.castShadow = true;
    f.add(aw, true);
    const val = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.9, 16, 1, true), aw.material);
    val.position.set(cx, 6.8, cz);
    f.add(val, true);
    f.sphere(0.5, gold(), cx, 10, cz, 8);
    for (const a of [Math.PI / 2 - 0.4, Math.PI / 2 + 0.4]) {
      const sg = sign(f, 'CIGARS', 2.6, 1.0, cx + Math.cos(a) * 3.7, 1.2, cz + Math.sin(a) * 3.7, { bg: '#2a2622', fg: '#f3ecd8', font: 'bold 80px Georgia, serif' });
      sg.rotation.y = Math.PI / 2 - a;
    }
    f.solid(cx, cz, 7, 7, 0, 9);
    // a small ticket booth with its own awning further along the terrace
    const tx = -AW / 2 - 34;
    f.box(5, 7, 4, cream, tx, 0, front + 3);
    f.box(3.4, 2.6, 0.2, mat('#2b3036'), tx, 3.4, front + 5.05);
    f.mesh(gableRoof(6.4, 5.4, 1.6), mat('#8a7a66'), tx, 7, front + 3);
    f.solid(tx, front + 3, 5, 4, 0, 9);
  }
  // steps up to the doors and the ticket kiosk in front (4a12425)
  for (let k = 0; k < 3; k++) f.box(ow + 6 - k * 2, 0.6, 2, cream, 0, k * 0.6, front + 1 - k * 2);
  flag(f, -AW / 2 + 4, AH + 16, front - 3, 14);
  flag(f, AW / 2 - 4, AH + 16, front - 3, 14, '#2c4a7a');

  f.finish();
}

/**
 * The incubator hall, from Armbruster's 1904 photographs (CBH V1974.022.5.116–118):
 * glass-fronted cabinet incubators on legs in a row along the walls, each with a
 * vent pipe up to a duct under the ceiling; a pipe-rail barrier keeping visitors
 * a few feet back; hanging lamps, plain walls and a leaded stained-glass window
 * at the far end. In a side room, a nurse bathes a baby in a tub on a stand under
 * a panelled staircase, with a basin, a scale, a stove and a checked floor.
 */
function incubatorHall(f: Frame, bw: number, fd: number, H1: number, z: number, brick: THREE.Material) {
  const x0 = -bw / 2 + 1, x1 = bw / 2 - 1, zb = z - fd + 1, zf = z - 1;
  const plaster = mat('#e6dcc6', { roughness: 0.95 });
  // walls: brick outside, plaster within; the front wall has the door from the bay
  const wall = (w: number, d: number, x: number, zz: number, y0 = 0, h = H1) => {
    f.box(w, h, d, brick, x, y0, zz);
    if (y0 === 0) f.solid(x, zz, w, d, 0, h + 10);
  };
  wall(bw, 1, 0, z - fd + 0.5);
  for (const sx of [-1, 1]) wall(1, fd, sx * (bw / 2 - 0.5), z - fd / 2);
  const dw = 7.4, dh = 12; // the facade's pointed doorway
  {
    const shp = new THREE.Shape([new THREE.Vector2(-bw / 2, 0), new THREE.Vector2(bw / 2, 0), new THREE.Vector2(bw / 2, H1), new THREE.Vector2(-bw / 2, H1)]);
    shp.holes.push(new THREE.Path(pointedArch(dw, dh, 0, 0).reverse()));
    const g = new THREE.ExtrudeGeometry(shp, { depth: 1, bevelEnabled: false });
    const uv = g.attributes.uv, pos = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 4, pos.getY(i) / 4);
    f.mesh(g, brick, 0, 0, z - 1);
    for (const sx of [-1, 1]) f.solid(sx * (bw + dw) / 4, z - 0.5, (bw - dw) / 2, 1, 0, H1 + 10);
  }
  // plaster linings, floor and ceiling
  f.box(x1 - x0, H1, 0.1, plaster, 0, 0, zb + 0.05);
  for (const sx of [-1, 1]) f.box((x1 - x0 - dw) / 2, H1, 0.1, plaster, sx * (dw / 2 + (x1 - x0 - dw) / 4), 0, zf - 0.05);
  for (const sx of [-1, 1]) f.box(0.1, H1, zf - zb, plaster, sx * (x1 - 0.05), 0, (zf + zb) / 2);
  f.box(x1 - x0, 0.12, zf - zb, mat('#cdbf9f', { roughness: 0.9 }), 0, 0, (zf + zb) / 2);
  f.box(x1 - x0, 0.2, zf - zb, mat('#eee7d6', { emissive: '#eee7d6', emissiveIntensity: 0.25 }), 0, H1 - 0.2, (zf + zb) / 2);
  f.box(x1 - x0, 0.6, 0.15, mat('#8a7a62'), 0, 3.2, zb + 0.15); // dado rail
  // light from the arched front windows
  const glow = mat('#f4ecd4', { emissive: '#f4ecd4', emissiveIntensity: 0.5 });
  for (const x of [-25.4, -19.2, -13, 13, 19.2, 25.4]) f.box(3.4, 6.4, 0.05, glow, x, 2.8, zf - 0.12);

  // the side room at the +x end, behind a partition with a doorway
  const px = x1 - 18;
  f.box(0.6, H1, zf - zb - 10, plaster, px, 0, zb + (zf - zb - 10) / 2);
  f.solid(px, zb + (zf - zb - 10) / 2, 0.6, zf - zb - 10, 0, H1);
  f.box(0.6, H1 - 8, 6, plaster, px, 8, zf - 7);
  f.box(0.6, H1, 4, plaster, px, 0, zf - 2);
  f.solid(px, zf - 2, 0.6, 4, 0, H1);

  // incubators along the back wall and the -x end, a rail in front
  const cab = mat('#e9e2cc', { roughness: 0.5, metalness: 0.25 });
  const glass = mat('#2f3a3c', { roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.55 });
  const blanket = mat('#f6f2e8', { roughness: 1 });
  const metal = mat('#55534e', { metalness: 0.5, roughness: 0.5 });
  const brass = mat('#b49556', { metalness: 0.6, roughness: 0.4 });
  const panes = new Gather(); // all the glass in one mesh: see-through pieces are never merged later
  const incubator = (x: number, zz: number, ry: number, k: number) => {
    const g = new THREE.Group();
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, px2: number, py: number, pz: number) => { const o = new THREE.Mesh(geo, m); o.position.set(px2, py, pz); g.add(o); return o; };
    for (const lx of [-1.4, 1.4]) for (const lz of [-0.9, 0.9]) add(new THREE.CylinderGeometry(0.08, 0.08, 1.9, 5), metal, lx, 0.95, lz);
    add(new THREE.BoxGeometry(3.2, 3.8, 2.2), cab, 0, 3.8, 0);
    add(new THREE.BoxGeometry(3.3, 0.25, 2.3), cab, 0, 5.8, 0);
    for (const dx of [-0.75, 0.75]) {
      const c = Math.cos(ry), s = Math.sin(ry);
      panes.add(new THREE.BoxGeometry(1.3, 1.9, 0.05), [x + dx * c + 1.13 * s, 4.2, zz - dx * s + 1.13 * c], [0, ry, 0]);
      add(new THREE.BoxGeometry(1.0, 0.04, 1.4), metal, dx, 3.45, 0.2); // the wire tray
      if ((k + (dx > 0 ? 1 : 0)) % 3 !== 2) add(new THREE.SphereGeometry(0.42, 8, 6), blanket, dx, 3.7, 0.3).scale.set(1.1, 0.6, 1.4);
    }
    add(new THREE.BoxGeometry(0.1, 1.9, 0.08), metal, 0, 4.2, 1.15);
    add(new THREE.BoxGeometry(0.7, 0.35, 0.05), brass, 0, 2.5, 1.13); // maker's plate
    add(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 5), mat('#c8d0d4'), -1.2, 4.6, 1.0); // thermometer inside
    add(new THREE.CylinderGeometry(0.22, 0.22, H1 - 6.6, 8), metal, 1.1, 5.9 + (H1 - 6.6) / 2 - 0.1, -0.5); // vent pipe
    g.position.set(x, 0, zz);
    g.rotation.y = ry;
    f.add(g);
  };
  const railM = mat('#3a3633', { metalness: 0.5, roughness: 0.5 });
  const rail = (xa: number, za: number, xb: number, zb2: number) => {
    const len = Math.hypot(xb - xa, zb2 - za), ang = -Math.atan2(zb2 - za, xb - xa);
    for (const y of [1.5, 3.1]) f.box(len, 0.16, 0.16, railM, (xa + xb) / 2, y, (za + zb2) / 2, ang);
    const n = Math.max(1, Math.round(len / 8));
    for (let i = 0; i <= n; i++) f.cyl(0.1, 0.12, 3.2, railM, xa + ((xb - xa) * i) / n, 0, za + ((zb2 - za) * i) / n, 6);
    f.solid((xa + xb) / 2, (za + zb2) / 2, Math.max(0.4, Math.abs(xb - xa)), Math.max(0.4, Math.abs(zb2 - za)), 0, 4);
  };
  let k = 0;
  for (let x = x0 + 9; x < px - 3; x += 4.6) incubator(x, zb + 1.4, 0, k++);
  for (let zz = zb + 6; zz < zf - 6; zz += 4.6) incubator(x0 + 1.4, zz, Math.PI / 2, k++);
  f.add(panes.mesh(glass));
  rail(x0 + 5.5, zb + 5.6, px - 1, zb + 5.6);
  rail(x0 + 5.6, zb + 5.6, x0 + 5.6, zf - 4);
  // the duct under the ceiling the vent pipes run up to
  f.box(px - x0 - 6, 0.9, 0.9, metal, (x0 + 6 + px) / 2, H1 - 1.3, zb + 0.9);
  f.box(0.9, 0.9, zf - zb - 8, metal, x0 + 0.9, H1 - 1.3, (zf + zb) / 2 - 2);
  // water urns here and there beside the cabinets
  for (const x of [x0 + 16, x0 + 34, x0 + 52]) { f.cyl(0.6, 0.7, 1.8, brass, x, 2, zb + 2.6, 10); f.box(0.6, 2, 0.6, metal, x, 0, zb + 2.6); }
  // hanging lamps
  for (let x = x0 + 10; x < px - 3; x += 12) for (const zz of [zb + 9, zf - 10]) {
    f.cyl(0.03, 0.03, 3, metal, x, H1 - 3, zz, 4);
    f.mesh(new THREE.ConeGeometry(0.9, 0.7, 10, 1, true), mat('#e8e2d0', { side: THREE.DoubleSide }), x, H1 - 3.3, zz);
    f.sphere(0.25, mat('#fff1c8', { emissive: '#ffe2a0', emissiveIntensity: 1 }), x, H1 - 3.6, zz, 8);
  }
  // the stained-glass window at the far (-x) end, framed in dark wood
  {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 160;
    const g = c.getContext('2d')!;
    g.fillStyle = '#2a241e'; g.fillRect(0, 0, 64, 160);
    const cols = ['#c94a3a', '#e8c25a', '#4a7ab0', '#5a9a5a', '#e8e0c8', '#8a4aa0'];
    for (let j = 0; j < 10; j++) for (let i = 0; i < 4; i++) { g.fillStyle = cols[(i * 3 + j * 5) % cols.length]; g.fillRect(3 + i * 15, 3 + j * 15.6, 12, 12.6); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 8.5), new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: 0.7 }));
    sg.position.set(x0 + 0.32, 5.6, zf - 3.5); sg.rotation.y = Math.PI / 2;
    f.add(sg);
    f.box(0.3, 9.3, 4.2, mat('#3d2c20'), x0 + 0.1, 1.0, zf - 3.5);
  }
  // nurses in white, and a few visitors at the rail
  const white2 = mat('#f4f1ea', { roughness: 0.9 });
  const staff: Seat[] = [[x0 + 20, zb + 3.6, 0], [x0 + 3.6, zb + 20, Math.PI / 2]].map(([x, zz, ry]) => ({ x, y: 0.1, z: zz, ry, standing: true, suit: '#f4f1ea', sex: 'woman' as const }));
  const visitors = ['#2f3a4a', '#5a4a3c', '#3b3a40', '#7a3b34'].map((c2) => mat(c2));
  for (let i = 0; i < 5; i++) staff.push({ x: x0 + 14 + i * 9, y: 0.1, z: zb + 7.2, ry: Math.PI, standing: true });

  // the side room: checked floor, staircase, the bath, basin, scale, stove, cabinet
  {
    const rx0 = px + 0.3, rw = x1 - rx0;
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d')!;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { g.fillStyle = (i + j) % 2 ? '#2a2826' : '#e6e0d2'; g.fillRect(i * 8, j * 8, 8, 8); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rw / 4, (zf - zb) / 4);
    f.box(rw, 0.14, zf - zb, new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), rx0 + rw / 2, 0, (zf + zb) / 2);
    const wood = mat('#6a4a30', { roughness: 0.7 });
    for (let i = 0; i < 12; i++) f.box(3.4, 0.9 * (i + 1), 1.1, wood, x1 - 1.7, 0, zb + 1 + i * 1.1); // stair, panelled underneath
    f.solid(x1 - 1.7, zb + 7.6, 3.4, 13.2, 0, 11);
    const bx = x1 - 8, bz = zb + 7;
    f.box(0.15, 2.6, 0.15, metal, bx - 1.4, 0, bz); f.box(0.15, 2.6, 0.15, metal, bx + 1.4, 0, bz);
    const tub = f.mesh(new THREE.CylinderGeometry(1.5, 1.1, 0.9, 16, 1, true), mat('#d8d8d4', { metalness: 0.4, roughness: 0.4, side: THREE.DoubleSide }), bx, 3, bz);
    tub.scale.z = 0.6;
    f.sphere(0.35, mat('#e8c8a8'), bx, 3.3, bz, 8);
    staff.push({ x: bx, y: 0.14, z: bz + 1.8, ry: Math.PI, standing: true, suit: '#f4f1ea', sex: 'woman' });
    f.solid(bx, bz + 0.6, 4, 4, 0, 5);
    f.box(2.4, 2.8, 1.6, wood, px + 3, 0, zb + 2); // basin stand
    f.cyl(0.8, 0.6, 0.4, mat('#f0eee8'), px + 3, 2.8, zb + 2, 12);
    f.box(2.2, 6.5, 1.4, wood, px + 8, 0, zb + 1.2); // cabinet
    f.box(2.6, 3, 2, mat('#222020', { metalness: 0.4 }), px + 3, 0, zf - 9); // stove
    f.cyl(0.25, 0.25, H1 - 3, mat('#222020'), px + 3, 3, zf - 9, 8);
    f.cyl(0.08, 0.08, 3.4, metal, px + 6.5, 0, zf - 9.5, 6); // clock scale
    const dial = f.mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.15, 16), mat('#f4f0e4'), px + 6.5, 3.8, zf - 9.5); dial.rotation.x = Math.PI / 2;
    f.box(1.6, 0.1, 1, brass, px + 6.5, 3.4, zf - 9.5);
    for (const [cx2, cz2, cw, cd] of [[px + 3, zb + 2, 2.4, 1.6], [px + 8, zb + 1.2, 2.2, 1.4], [px + 3, zf - 9, 2.6, 2]] as const) f.solid(cx2, cz2, cw, cd, 0, 6);
  }
  f.add(ridersMesh(staff, 73), true);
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

/**
 * Inside Bostock's, from the souvenir plate "The Stage and Lions" (p.51): a round
 * arena floor of pale sand shut in by a dark panelled kerb and a tall cage of iron
 * bars with a wire dome, a hanging lamp in the middle, white rostrums for the
 * lions, and at the back, behind the cage, a castellated "fort" with an arched
 * gateway through which the animals came in from their dens. The audience fills
 * tiered benches all round the front and sides and stands at the rail. Visitors
 * come in through the doors under the BOSTOCK sign and a short passage.
 */
function bostockArena(f: Frame, r: number, dz: number, sz: number, doorW: number, doorH: number, rangeBack: number) {
  const wallIn = r - 1;
  const front = Math.PI / 2; // local +z, toward the doors
  const back = front + Math.PI;
  const setHalf = 0.62; // half-angle of the fort at the back, where there are no benches
  const angOff = (a: number, c: number) => Math.abs(((a - c + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
  const plaster = mat('#e6dfcf', { side: THREE.BackSide });
  const trimM = mat('#d2c7b0');
  const wood = mat('#7a5c3e', { roughness: 0.85 });
  const darkWood = mat('#3b2a20', { roughness: 0.8 });
  const iron = mat('#2f2c28', { metalness: 0.6, roughness: 0.45 });
  const gilt = mat('#b8913f', { metalness: 0.55, roughness: 0.45 });

  // --- The drum: plaster wall with pilasters, posters, a clerestory, and the roof
  const gapIn = 7 / wallIn;
  f.mesh(new THREE.CylinderGeometry(wallIn, wallIn, 40, 72, 1, true, gapIn, Math.PI * 2 - gapIn * 2), plaster, 0, 20, dz);
  f.mesh(new THREE.CylinderGeometry(wallIn, wallIn, 30, 6, 1, true, -gapIn, gapIn * 2), plaster, 0, 25, dz);
  const posters = [posterMat('LIONS', '#b8452e'), posterMat('TIGERS', '#c98a2a'), posterMat('BEARS', '#4a6a8a'), posterMat('ELEPHANTS', '#6a7a4a')];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    if (angOff(a, front) < 0.12) continue;
    const ry = -a - Math.PI / 2;
    const px = (rr: number) => Math.cos(a) * rr, pz = (rr: number) => dz + Math.sin(a) * rr;
    f.box(2.2, 40, 1.2, trimM, px(wallIn - 0.6), 0, pz(wallIn - 0.6), ry); // pilaster
    f.box(2.8, 1.2, 1.6, trimM, px(wallIn - 0.8), 38, pz(wallIn - 0.8), ry); // its capital
    const b = a + Math.PI / 36; // between pilasters
    if (angOff(b, front) < 0.15) continue;
    const ryb = -b - Math.PI / 2;
    // posters above the top bench, a lit window in the clerestory above that
    const p = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 7.4), posters[i % posters.length]);
    p.position.set(Math.cos(b) * (wallIn - 0.25), 27, dz + Math.sin(b) * (wallIn - 0.25));
    p.rotation.y = ryb + Math.PI;
    f.add(p);
    f.box(6.4, 8.2, 0.2, darkWood, Math.cos(b) * (wallIn - 0.12), 22.9, dz + Math.sin(b) * (wallIn - 0.12), ryb);
    const w = f.box(8, 5, 0.3, mat('#f8f3e4', { emissive: '#fff6dc', emissiveIntensity: 0.85 }), Math.cos(b) * (wallIn - 0.3), 33, dz + Math.sin(b) * (wallIn - 0.3), ryb);
    w.castShadow = false;
    for (const dx of [-2, 0, 2]) f.box(0.25, 5, 0.4, darkWood, Math.cos(b) * (wallIn - 0.45) - Math.sin(b) * dx, 33, dz + Math.sin(b) * (wallIn - 0.45) + Math.cos(b) * dx, ryb);
  }
  f.mesh(new THREE.TorusGeometry(wallIn - 0.7, 0.5, 4, 72), trimM, 0, 31.5, dz).rotation.x = Math.PI / 2; // sill band
  f.mesh(new THREE.TorusGeometry(wallIn - 0.7, 0.7, 4, 72), trimM, 0, 39.3, dz).rotation.x = Math.PI / 2; // cornice
  // the roof: boarded cone on radiating trusses, a ring of tie beams, a glazed lantern at the top
  f.mesh(new THREE.CylinderGeometry(7, wallIn, 20, 72, 1, true), mat('#b9a684', { side: THREE.BackSide, roughness: 0.95 }), 0, 50, dz);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const len = Math.hypot(wallIn - 7, 20);
    const beam = f.box(1, 1.2, len, wood, 0, 0, 0);
    beam.position.set(Math.cos(a) * (wallIn + 7) / 2, 50 - 0.9, dz + Math.sin(a) * (wallIn + 7) / 2);
    beam.rotation.set(0, Math.PI / 2 - a, 0, 'YXZ');
    beam.rotateX(Math.atan2(20, wallIn - 7));
    // a strut down to the wall plate, and the tie from wall to the ring
    const tie = f.box(0.6, 0.6, wallIn - 30, wood, Math.cos(a) * (wallIn + 30) / 2, 40.2, dz + Math.sin(a) * (wallIn + 30) / 2);
    tie.rotation.y = Math.PI / 2 - a;
  }
  f.mesh(new THREE.TorusGeometry(30, 0.5, 4, 48), wood, 0, 40.2, dz).rotation.x = Math.PI / 2;
  f.mesh(new THREE.CylinderGeometry(7, 7, 4, 24, 1, true), mat('#fbf6e6', { emissive: '#fff8e0', emissiveIntensity: 0.9, side: THREE.DoubleSide }), 0, 61.5, dz);
  // the floor
  f.mesh(new THREE.CylinderGeometry(wallIn, wallIn, 0.3, 72), mat('#a8977a', { roughness: 1 }), 0, 0.15, dz);

  // --- The ring: sand inside a dark panelled kerb, and the cage on it ------------
  const stageR = 21, kerbH = 4, cageTop = 21;
  const sand = new THREE.MeshStandardMaterial({ map: sandTex(), roughness: 1 });
  f.mesh(new THREE.CylinderGeometry(stageR, stageR, 1.2, 64), sand, 0, 0.6, dz);
  f.mesh(new THREE.CylinderGeometry(stageR + 0.8, stageR + 1.1, kerbH, 72, 1, true), darkWood, 0, kerbH / 2, dz);
  f.mesh(new THREE.CylinderGeometry(stageR, stageR, kerbH, 72, 1, true), mat('#5a4030', { side: THREE.BackSide }), 0, kerbH / 2, dz);
  f.mesh(new THREE.TorusGeometry(stageR + 0.5, 0.45, 6, 72), gilt, 0, kerbH, dz).rotation.x = Math.PI / 2;
  for (let i = 0; i < 36; i++) { // raised panels round the kerb
    const a = ((i + 0.5) / 36) * Math.PI * 2;
    f.box(2.6, 2.2, 0.2, mat('#4a3426'), Math.cos(a) * (stageR + 1.15), 0.9, dz + Math.sin(a) * (stageR + 1.15), -a - Math.PI / 2);
  }
  const bars = 96;
  const barGeo = new THREE.CylinderGeometry(0.1, 0.1, cageTop - kerbH, 5);
  for (let i = 0; i < bars; i++) {
    const a = (i / bars) * Math.PI * 2;
    f.mesh(barGeo, iron, Math.cos(a) * (stageR + 0.4), (cageTop + kerbH) / 2, dz + Math.sin(a) * (stageR + 0.4));
  }
  for (const y of [kerbH + 0.3, kerbH + 6.5, kerbH + 12, cageTop]) f.mesh(new THREE.TorusGeometry(stageR + 0.4, y === cageTop ? 0.25 : 0.14, 5, 96), iron, 0, y, dz).rotation.x = Math.PI / 2;
  // stays: a few heavier uprights with braces down to the kerb
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    f.mesh(new THREE.CylinderGeometry(0.22, 0.22, cageTop - kerbH, 6), iron, Math.cos(a) * (stageR + 0.5), (cageTop + kerbH) / 2, dz + Math.sin(a) * (stageR + 0.5));
  }
  // the wire dome: meridians to a crown, two rings and the hanging lamp
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 10; k++) {
      const t = (k / 10) * (Math.PI / 2) * 0.92;
      pts.push(new THREE.Vector3(Math.cos(a) * (stageR + 0.4) * Math.cos(t), cageTop + Math.sin(t) * 7, dz + Math.sin(a) * (stageR + 0.4) * Math.cos(t)));
    }
    f.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.07, 3), iron);
  }
  for (const t of [0.35, 0.7]) {
    const ang = t * (Math.PI / 2) * 0.92;
    f.mesh(new THREE.TorusGeometry((stageR + 0.4) * Math.cos(ang), 0.08, 3, 64), iron, 0, cageTop + Math.sin(ang) * 7, dz).rotation.x = Math.PI / 2;
  }
  f.cyl(0.05, 0.05, 61 - cageTop - 7, iron, 0, cageTop + 7, dz, 4); // the lamp's chain from the roof
  f.cyl(0.05, 0.05, 6, iron, 0, cageTop + 1, dz, 4);
  f.mesh(new THREE.ConeGeometry(1.6, 1.2, 16, 1, true), mat('#e8e2d0', { side: THREE.DoubleSide }), 0, cageTop + 0.4, dz);
  f.sphere(0.6, mat('#fff4d0', { emissive: '#ffe7a8', emissiveIntensity: 1.4 }), 0, cageTop - 0.4, dz, 10);
  // arc lamps over the benches, on rods from the roof ties
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    const x = Math.cos(a) * 48, z = dz + Math.sin(a) * 48;
    f.cyl(0.05, 0.05, 10, iron, x, 30.2, z, 4);
    f.sphere(1.1, mat('#fbf7ea', { emissive: '#fff4d8', emissiveIntensity: 1.1 }), x, 29.6, z, 12);
  }
  // the gate into the ring at the front, with its little stepped stand (p.51)
  const gx = Math.cos(front - 0.2) * (stageR + 1), gz = dz + Math.sin(front - 0.2) * (stageR + 1);
  const gry = -(front - 0.2) - Math.PI / 2;
  for (let k = 0; k < 3; k++) f.box(5, 1.3 * (k + 1), 1.6, wood, gx + Math.cos(front - 0.2) * (5 - k * 1.6), 0, gz + Math.sin(front - 0.2) * (5 - k * 1.6), gry);
  for (const s of [-1, 1]) f.box(0.3, 9, 0.3, darkWood, gx + Math.sin(front - 0.2) * s * 2.6, kerbH, gz - Math.cos(front - 0.2) * s * 2.6, gry);
  f.box(5.6, 0.4, 0.4, darkWood, gx, kerbH + 9, gz, gry);

  // --- Inside the ring: rostrums, lions and their trainer -------------------------
  const rostrum = mat('#efeadf', { roughness: 0.8 });
  const tawny = mat('#b08a55', { roughness: 0.9 });
  const mane = mat('#6e4a2c', { roughness: 1 });
  const stageY = 1.2;
  const eyeM = mat('#1f1610');
  const lionAt = (x: number, z: number, y: number, ry: number, pose: 'stand' | 'walk' | 'lie') => {
    const gs = lionGeos(pose);
    const m4 = new THREE.Matrix4().compose(new THREE.Vector3(x, y, dz + z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(0.95, 0.95, 0.95));
    f.mesh(gs.coat.applyMatrix4(m4), tawny);
    f.mesh(gs.mane.applyMatrix4(m4), mane);
    f.mesh(gs.dark.applyMatrix4(m4), eyeM);
  };
  // the big white block at the back of the ring and two round rostrums
  f.box(7, 4.5, 4.5, rostrum, 0, stageY, -14);
  f.box(8, 0.4, 5.5, rostrum, 0, stageY + 4.5, -14);
  f.mesh(seatedLion(4.6), tawny, 0, stageY + 4.9, dz - 14);
  for (const [x, z] of [[-9, -8], [9, -8]] as const) {
    f.cyl(1.8, 2.1, 3, rostrum, x, stageY, dz + z, 16);
    f.mesh(seatedLion(4.2), tawny, x, stageY + 3, dz + z, Math.atan2(-x, -z) + Math.PI);
  }
  lionAt(-11, 5, stageY, 1.9, 'walk');
  lionAt(-4, 10, stageY, 1.5, 'walk');
  lionAt(12, 6, stageY, -2.4, 'lie');
  lionAt(6, -2, stageY, -0.6, 'stand');
  // the trainer in the middle, a whip in hand; an attendant at the gate
  f.add(ridersMesh([{ x: 1, y: stageY, z: dz + 3, ry: Math.PI * 0.9, standing: true }, { x: gx + 2.5, y: 0, z: gz + 3, ry: Math.PI, standing: true }], 51), true);
  const whip = new THREE.CatmullRomCurve3([new THREE.Vector3(1.8, stageY + 3.6, dz + 2.5), new THREE.Vector3(3.5, stageY + 5.5, dz + 1), new THREE.Vector3(6, stageY + 4, dz - 0.5), new THREE.Vector3(7.5, stageY + 1.5, dz - 1)]);
  f.mesh(new THREE.TubeGeometry(whip, 16, 0.04, 3), mat('#2a2018'));
  // the ring is out of bounds (the cage keeps visitors off it)
  f.solid(0, dz, stageR * 1.6, stageR * 1.6, 0, cageTop);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    f.solid(Math.cos(a) * stageR, dz + Math.sin(a) * stageR, 6, 6, 0, cageTop);
  }

  // --- The fort at the back: the dens' gateway behind the cage -------------------
  {
    const stone = mat('#b9ae98', { roughness: 1, flatShading: true });
    const r0 = stageR + 4, r1 = 40, h = 18;
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = back - setHalf + ((i + 0.5) / n) * setHalf * 2;
      const isGate = i === n / 2 || i === n / 2 - 1;
      const ry = -a - Math.PI / 2;
      const seg = (r0 * setHalf * 2) / n + 0.2;
      const x = Math.cos(a) * r0, z = dz + Math.sin(a) * r0;
      if (isGate) {
        f.box(seg, h - 12, 3, stone, x, 12, z, ry); // over the arch
      } else {
        f.box(seg, h, 3, stone, x, 0, z, ry);
      }
      if (i % 2 === 0) f.box(seg * 0.55, 2.2, 3.4, stone, x, h, z, ry); // merlons
      for (let k = 0; k < 6; k++) f.box(seg * 0.9, 0.12, 3.1, mat('#9c917c'), x, 2 + k * 2.6, z, ry); // coursing
    }
    // the arch over the gateway and its dark runway out to the dens
    const ga = back, gx2 = Math.cos(ga) * r0, gz2 = dz + Math.sin(ga) * r0;
    const ring = f.mesh(new THREE.TorusGeometry(4.6, 0.8, 6, 16, Math.PI), stone, gx2, 7.4, gz2);
    ring.rotation.y = -ga - Math.PI / 2;
    f.box(9, 12, 0.3, mat('#16120f'), Math.cos(ga) * (r0 - 1.6), 0, dz + Math.sin(ga) * (r0 - 1.6), -ga - Math.PI / 2);
    // the runway: a barred tunnel from the gateway to the cage
    for (const s of [-1, 1]) for (let k = 0; k <= 4; k++) {
      const rr = stageR + 0.5 + k * 0.9;
      const ox = -Math.sin(ga) * s * 3.4, oz = Math.cos(ga) * s * 3.4;
      f.cyl(0.08, 0.08, 9, iron, Math.cos(ga) * rr + ox, 0, dz + Math.sin(ga) * rr + oz, 4);
    }
    // towers at each end of the fort
    for (const s of [-1, 1]) {
      const a = back + s * (setHalf + 0.04);
      const tx = Math.cos(a) * (r0 + 3), tz = dz + Math.sin(a) * (r0 + 3);
      f.cyl(5, 5.4, h + 8, stone, tx, 0, tz, 14);
      for (let k = 0; k < 8; k++) { const b = (k / 8) * Math.PI * 2; f.box(1.8, 2.4, 1.2, stone, tx + Math.cos(b) * 4.8, h + 8, tz + Math.sin(b) * 4.8, -b); }
      f.box(1.2, 3.6, 0.3, mat('#16120f'), tx + Math.cos(a + Math.PI) * 5.1, h, tz + Math.sin(a + Math.PI) * 5.1, -a - Math.PI / 2);
      f.solid(tx, tz, 10, 10, 0, h + 10);
    }
    // the fort's mass behind, out to the drum wall, is solid
    for (let i = 0; i < 10; i++) {
      const a = back - setHalf + ((i + 0.5) / 10) * setHalf * 2;
      for (const rr of [r0 + 4, r0 + 14, r0 + 26, r0 + 38, r0 + 50]) if (rr < wallIn - 2) f.solid(Math.cos(a) * rr, dz + Math.sin(a) * rr, 9, 9, 0, h + 4);
    }
    // a back wall the full height so the fort reads as a building, not a flat
    f.mesh(new THREE.CylinderGeometry(r1, r1, h + 2, 24, 1, true, Math.PI / 2 - back - setHalf, setHalf * 2), stone, 0, (h + 2) / 2, dz);
    f.mesh(new THREE.RingGeometry(r0, r1, 24, 1, -back - setHalf, setHalf * 2), mat('#8f8572'), 0, h + 0.05, dz).rotation.x = -Math.PI / 2;
  }

  // --- Tiered benches round the front and sides, broken by the aisle ------------
  const tier0 = 34, tiers = 12, step = 3.4, rise = 1.7;
  const aisle = Math.atan2(doorW / 2 + 2, tier0); // half-angle of the aisle at the front
  const plank = mat('#8b6e4e', { roughness: 0.9 });
  const riser = mat('#5f4b37', { roughness: 0.95 });
  const outOfSet = (a: number) => angOff(a, back) > setHalf + 0.06;
  // seats grouped in sectors so far ones drop to coarse figures
  const sectors = new Map<number, Seat[]>();
  const standing: Seat[] = [];
  for (let k = 0; k < tiers; k++) {
    const rr = tier0 + k * step, y = k * rise;
    const half = aisle * (tier0 / rr) + 0.02;
    // two runs: from the aisle round to the fort on each side
    for (const sd of [1, -1]) {
      const a0 = front + sd * half, a1 = back - sd * (setHalf + 0.06);
      const len = Math.abs(a1 - a0);
      const segs = Math.round((len * (rr + step / 2)) / 4.5);
      const sw = (len * (rr + step / 2)) / segs + 0.15;
      for (let j = 0; j < segs; j++) {
        const a = a0 + sd * ((j + 0.5) / segs) * len;
        const cx = Math.cos(a) * (rr + step / 2), cz = dz + Math.sin(a) * (rr + step / 2);
        const ry = Math.PI / 2 - a;
        f.box(sw, y + rise - 0.3, step, riser, cx, 0, cz, ry);
        f.box(sw, 0.3, step, plank, cx, y + rise - 0.3, cz, ry);
        // the seat board along the front edge of the tier above's riser, and a foot board
        const bx = Math.cos(a) * (rr + step - 0.6), bz = dz + Math.sin(a) * (rr + step - 0.6);
        f.box(sw, 0.25, 1.1, plank, bx, y + rise + 1.3, bz, ry);
        f.box(sw, 1.3, 0.2, riser, Math.cos(a) * (rr + step - 1.1), y + rise, dz + Math.sin(a) * (rr + step - 1.1), ry);
      }
      // the audience: fuller near the front and the middle tiers
      const n = Math.floor((len * (rr + step - 0.6)) / 2.6);
      for (let j = 0; j < n; j++) {
        const h = Math.sin(j * 12.9898 + k * 78.233) * 43758.5453;
        if (h - Math.floor(h) > 0.72 - k * 0.025) continue;
        const a = a0 + sd * ((j + 0.5) / n) * len;
        const rp = rr + step - 0.6;
        const sec = Math.floor(((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI / 6));
        if (!sectors.has(sec)) sectors.set(sec, []);
        sectors.get(sec)!.push({ x: Math.cos(a) * rp, y: y + rise + 1.55, z: dz + Math.sin(a) * rp, ry: Math.atan2(-Math.cos(a), -Math.sin(a)) });
      }
    }
  }
  for (const [sec, seats] of sectors) f.add(ridersMesh(seats, 900 + sec, INDOOR_LOD), true);
  // people standing on the floor between the benches and the kerb, watching
  for (let j = 0; j < 46; j++) {
    const a = front + 0.25 + (j / 46) * (Math.PI * 2 - 0.5);
    if (!outOfSet(a)) continue;
    const rp = stageR + 3.2 + ((j * 7) % 5) * 0.9;
    standing.push({ x: Math.cos(a) * rp, y: 0.3, z: dz + Math.sin(a) * rp, ry: Math.atan2(-Math.cos(a), -Math.sin(a)), standing: true });
  }
  f.add(ridersMesh(standing, 77, INDOOR_LOD), true);
  // a hand rail along the top of the stands, against the wall
  f.mesh(new THREE.TorusGeometry(tier0 + tiers * step + 0.5, 0.12, 4, 96, Math.PI * 2 - (setHalf + 0.1) * 2), iron, 0, tiers * rise + 3.2, dz).rotation.set(Math.PI / 2, 0, -(back + setHalf + 0.1) + Math.PI * 0);
  // colliders: the front benches are a wall to the standing floor; leave the aisle open
  const ringSolids = (rad: number, h: number, n: number, gap: number) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      if (angOff(a, front) < gap) continue;
      f.solid(Math.cos(a) * rad, dz + Math.sin(a) * rad, 5, 5, 0, h);
    }
  };
  ringSolids(tier0 + 1.5, tiers * rise + 4, 72, aisle * 1.1);
  const solidRing = (rad: number, size: number, h: number, gap: number) => {
    const n = Math.ceil((Math.PI * 2 * rad) / (size - 1));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      if (angOff(a, front) < gap) continue;
      f.solid(Math.cos(a) * rad, dz + Math.sin(a) * rad, size, size, 0, tiers * rise + 2);
    }
  };
  for (let rad = tier0 + 7; rad < tier0 + tiers * step; rad += 9) solidRing(rad, 10, tiers * rise + 2, Math.atan2(doorW / 2 + 5, rad));
  ringSolids(r + 1, 60, 96, Math.atan2(doorW / 2 + 2.5, r + 1)); // the drum wall, open where the passage comes through
  // the fort side of the floor ring is blocked by its wall
  for (let i = 0; i < 10; i++) {
    const a = back - setHalf + ((i + 0.5) / 10) * setHalf * 2;
    f.solid(Math.cos(a) * (stageR + 4), dz + Math.sin(a) * (stageR + 4), 6, 6, 0, 18);
  }

  // --- The passage from the doors, and the stepped ends of the stands -----------
  const pz0 = Math.min(rangeBack, dz + tier0 + tiers * step), pz1 = sz - 0.5;
  const plen = pz1 - pz0, pc = (pz0 + pz1) / 2;
  for (const sx of [-1, 1]) {
    f.box(0.6, doorH + 4, plen, mat('#d9cfbd'), sx * (doorW / 2 + 0.3), 0, pc);
    f.solid(sx * (doorW / 2 + 1), pc, 2, plen, 0, doorH + 4);
  }
  f.box(doorW + 1.2, 0.5, plen, mat('#b8ad98'), 0, doorH + 4, pc);
  for (let z = pz0 + 4; z < pz1; z += 8) f.sphere(0.4, mat('#fff4d0', { emissive: '#ffe7a8', emissiveIntensity: 1 }), 0, doorH + 3.4, z, 8);
  const az0 = dz + tier0, az1 = pz0;
  for (const sx of [-1, 1]) {
    for (let k = 0; k < tiers; k++) {
      const zk0 = az0 + k * step, zk1 = k === tiers - 1 ? az1 : zk0 + step;
      if (zk0 >= az1) break;
      f.box(0.8, (k + 1) * rise, zk1 - zk0, riser, sx * (doorW / 2 + 0.4), 0, (zk0 + zk1) / 2);
      f.cyl(0.08, 0.08, 3, iron, sx * (doorW / 2 + 0.4), (k + 1) * rise, zk0 + step / 2, 4);
    }
    {
      const rl = Math.hypot(az1 - az0, tiers * rise);
      const rail = f.box(0.2, 0.2, rl, iron, sx * (doorW / 2 + 0.4), 0, (az0 + az1) / 2);
      rail.position.y = tiers * rise / 2 + 3;
      rail.rotation.x = -Math.atan2(tiers * rise, az1 - az0);
    }
    f.solid(sx * (doorW / 2 + 1), (az0 + az1) / 2, 2, az1 - az0, 0, tiers * rise + 1);
  }
  // the rail round the front of the stands, people lean on it in the plate
  const railR = tier0 - 0.6;
  const railHalf = aisle * 1.05;
  f.mesh(new THREE.TorusGeometry(railR, 0.1, 4, 96, Math.PI * 2 - railHalf * 2), iron, 0, 3.4, dz).rotation.set(Math.PI / 2, 0, -(front + railHalf));
  for (let i = 0; i < 48; i++) {
    const a = front + railHalf + (i / 47) * (Math.PI * 2 - railHalf * 2);
    f.cyl(0.08, 0.08, 3.4, iron, Math.cos(a) * railR, 0, dz + Math.sin(a) * railR, 4);
  }
}

/** A lion: standing, mid-stride, or lying with its head up, built of soft parts and merged by material. */
function lionGeos(pose: 'stand' | 'walk' | 'lie') {
  const parts: Record<'coat' | 'mane' | 'dark', THREE.BufferGeometry[]> = { coat: [], mane: [], dark: [] };
  const o = new THREE.Object3D();
  const part = (geo: THREE.BufferGeometry, m: 'coat' | 'mane' | 'dark', x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rx = 0) => {
    o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, 0, 0); o.updateMatrix();
    const g = (geo.index ? geo.toNonIndexed() : geo).applyMatrix4(o.matrix);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    parts[m].push(g);
  };
  const lie = pose === 'lie';
  const by = lie ? 1.3 : 2.6; // body centre height
  part(new THREE.SphereGeometry(1, 16, 12), 'coat', 0, by, -0.3, 1.05, 1.0, 2.4); // barrel
  part(new THREE.SphereGeometry(1, 14, 10), 'coat', 0, by + 0.15, 1.5, 1.1, 1.1, 1.1); // chest
  part(new THREE.SphereGeometry(1, 14, 10), 'coat', 0, by - 0.05, -2.2, 0.95, 0.95, 1.0); // haunch
  // mane: a shaggy ruff round the neck and head
  const ruff = new THREE.IcosahedronGeometry(1.5, 2);
  const p = ruff.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + 0.18 * Math.sin(p.getX(i) * 9.1 + p.getY(i) * 7.3) * Math.cos(p.getZ(i) * 8.7); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  ruff.computeVertexNormals();
  const hy = by + (lie ? 1.3 : 1.1), hz = 2.6;
  part(ruff, 'mane', 0, hy, hz - 0.3, 1.05, 1.15, 0.95);
  part(new THREE.SphereGeometry(0.75, 14, 10), 'coat', 0, hy + 0.05, hz + 0.6, 0.95, 1, 1.05); // head
  part(new THREE.SphereGeometry(0.42, 10, 8), 'coat', 0, hy - 0.3, hz + 1.3, 1, 0.8, 1.1); // muzzle
  part(new THREE.SphereGeometry(0.14, 6, 5), 'dark', 0, hy - 0.12, hz + 1.72); // nose
  for (const s of [-1, 1]) {
    part(new THREE.SphereGeometry(0.2, 6, 5), 'coat', s * 0.5, hy + 0.7, hz + 0.3, 1, 1, 0.5); // ears
    part(new THREE.SphereGeometry(0.08, 6, 5), 'dark', s * 0.3, hy + 0.25, hz + 1.25); // eyes
  }
  const leg = (x: number, z: number, swing: number, thick: number) => {
    if (lie) {
      part(new THREE.CylinderGeometry(thick * 0.8, thick * 0.7, 2.2, 8), 'coat', x, 0.45, z + 1.1, 1, 1, 1, Math.PI / 2);
      part(new THREE.SphereGeometry(thick, 8, 6), 'coat', x, 0.35, z + 2.3, 1, 0.6, 1.3);
      return;
    }
    part(new THREE.CylinderGeometry(thick, thick * 0.75, by + 0.2, 8), 'coat', x, (by + 0.2) / 2, z + Math.sin(swing) * by * 0.25, 1, 1, 1, swing);
    part(new THREE.SphereGeometry(thick * 1.1, 8, 6), 'coat', x, 0.25, z + Math.sin(swing) * by * 0.5, 1, 0.55, 1.3); // paw
  };
  const sw = pose === 'walk' ? 0.35 : 0;
  leg(-0.55, 1.6, sw, 0.36); leg(0.55, 1.6, -sw, 0.36);
  leg(-0.6, -2.3, -sw, 0.42); leg(0.6, -2.3, sw, 0.42);
  const tail = new THREE.CatmullRomCurve3([new THREE.Vector3(0, by + 0.2, -3.1), new THREE.Vector3(0.3, by - 0.6, -4.2), new THREE.Vector3(0.6, by - 1.6, -4.6), new THREE.Vector3(0.9, lie ? 0.2 : by - 1.9, -5.2)]);
  part(new THREE.TubeGeometry(tail, 12, 0.13, 5), 'coat', 0, 0, 0);
  const tp = tail.getPoint(1);
  part(new THREE.SphereGeometry(0.3, 8, 6), 'mane', tp.x, tp.y, tp.z, 1, 1.3, 1);
  return { coat: mergeGeometries(parts.coat)!, mane: mergeGeometries(parts.mane)!, dark: mergeGeometries(parts.dark)! };
}

const posterCache = new Map<string, THREE.Material>();
/** A circus bill: BOSTOCK across the top, the animal in a cartouche, its name below. */
function posterMat(name: string, color: string) {
  const hit = posterCache.get(name);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 192; c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#efe4c6'; g.fillRect(0, 0, 192, 256);
  g.fillStyle = color; g.fillRect(8, 8, 176, 240);
  g.fillStyle = '#efe4c6'; g.fillRect(14, 14, 164, 228);
  g.fillStyle = color; g.font = 'bold 30px Georgia, serif'; g.textAlign = 'center'; g.fillText('BOSTOCK', 96, 46);
  g.fillStyle = '#2a2018'; g.font = 'italic 14px Georgia, serif'; g.fillText('THE ANIMAL KING', 96, 66);
  g.beginPath(); g.ellipse(96, 140, 64, 56, 0, 0, Math.PI * 2); g.fillStyle = '#d9c9a0'; g.fill();
  g.fillStyle = '#3a2a1a';
  g.beginPath(); g.ellipse(96, 150, 44, 22, 0, 0, Math.PI * 2); g.fill(); // a beast in silhouette
  g.beginPath(); g.arc(136, 130, 20, 0, Math.PI * 2); g.fill();
  g.fillRect(62, 160, 8, 22); g.fillRect(118, 160, 8, 22);
  g.fillStyle = color; g.font = 'bold 26px Georgia, serif'; g.fillText(name, 96, 226);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
  posterCache.set(name, m);
  return m;
}

let sandT: THREE.Texture | null = null;
function sandTex() {
  if (sandT) return sandT;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e6dcc4'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const v = 190 + Math.floor(Math.random() * 50); g.fillStyle = `rgb(${v},${v - 8},${v - 26})`; g.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(150,130,100,0.25)'; g.beginPath(); g.arc(128, 128, 20 + i * 3 + Math.random() * 2, 0, Math.PI * 2); g.stroke(); } // raked rings
  sandT = new THREE.CanvasTexture(c);
  sandT.colorSpace = THREE.SRGBColorSpace;
  return sandT;
}

// --- Baby Incubators -------------------------------------------------------------
// From the 1904 photograph (Center for Brooklyn History v1974.022.5.115) and the
// souvenir plate p.73 (c.1906): a German farmhouse front along the walk. A dark
// brick ground floor with three round-arched windows each side of a pointed
// brick doorway, its tympanum lettered INFANT INCUBATORS WITH LIVING INFANTS,
// double doors folded back; a half-timbered upper floor with runs of tall
// casements; a steep red-tiled roof along the walk; in the middle a steep
// half-timbered gable with braces and a niche holding a stork carrying a baby;
// a big INFANT INCUBATORS board hung from an iron bracket; a brick chimney at
// the right; benches and a ticket box by the door; a white railed stoop at the
// west end (p.73). Dr. Martin Couney's nurses cared for premature babies inside.
export function buildIncubators(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const z = D / 2;
  const H1 = 13, H2 = 24;
  const bw = W - 6, fd = 40, rh = 20;
  const brick = tiled('brickdark', [bw / 4, H1 / 4]);
  const plaster = mat('#e8e0cc');
  const beam = mat('#3a2a20', { roughness: 0.8 });
  const tiles = tiled('tiles', [bw / 6, 4]);
  const stone = mat('#d9d0bc');
  const glass = mat('#262a2e', { roughness: 0.3, metalness: 0.2 });
  // front range: brick below (hollow: the incubator hall), plaster and timbers above, steep tiled roof
  incubatorHall(f, bw, fd, H1, z, brick);
  f.box(bw + 0.6, H2 - H1, fd + 0.6, plaster, 0, H1, z - fd / 2 + 0.3);
  f.box(bw + 1.6, 0.9, 1.2, beam, 0, H1 - 0.2, z + 0.4); // the bressummer the upper floor sits on
  f.mesh(gableRoof(bw + 4, fd + 6, rh), tiles, 0, H2, z - fd / 2);
  f.box(bw + 4.4, 0.5, 0.8, beam, 0, H2 - 0.2, z + 3); // eaves board
  // timbering on the upper front: posts, a mid rail, short braces under the windows
  const up = z + 0.65;
  for (let x = -bw / 2 + 0.4; x <= bw / 2 - 0.3; x += 3.2) f.box(0.5, H2 - H1 - 0.6, 0.3, beam, x, H1 + 0.6, up);
  f.box(bw, 0.45, 0.3, beam, 0, H1 + 3.0, up);
  f.box(bw, 0.45, 0.3, beam, 0, H2 - 1.4, up);
  // casements: runs of four tall windows each side of the gable, small panes
  const casement = (x: number) => {
    f.box(2.3, 5.4, 0.2, glass, x, H1 + 3.5, up + 0.1);
    f.box(2.6, 0.25, 0.4, beam, x, H1 + 3.4, up + 0.2);
    for (const dy of [1.8, 3.6]) f.box(2.3, 0.1, 0.25, plaster, x, H1 + 3.5 + dy, up + 0.25);
    f.box(0.1, 5.4, 0.25, plaster, x, H1 + 3.5, up + 0.25);
  };
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) casement(sx * (16 + k * 3.2));
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) casement(sx * (bw / 2 - 4 - k * 3.2));
  for (const sx of [-1, 1]) {
    const tri = new THREE.Shape([new THREE.Vector2(-fd / 2 - 0.3, 0), new THREE.Vector2(fd / 2 + 0.3, 0), new THREE.Vector2(0, rh * ((fd + 0.6) / (fd + 6)))]);
    f.mesh(new THREE.ShapeGeometry(tri), plaster, sx * (bw / 2 + 0.32), H2, z - fd / 2 + 0.3, sx * Math.PI / 2);
  }
  // the rest of the lot behind: a lower wing
  f.box(bw, H2 - 2, D - fd, mat('#8a5a46'), 0, 0, (z - fd - D / 2) / 2);
  f.box(bw + 1, 0.6, D - fd + 1, mat('#5c4a3e'), 0, H2 - 2, (z - fd - D / 2) / 2);
  f.solid(0, (z - fd - D / 2) / 2, bw, D - fd, 0, H2 + rh);
  // ground floor: three round-arched windows each side with brick arches and stone sills
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) {
    const x = sx * (13 + k * 6.2);
    f.mesh(solidShapeArch(4, 7.6), glass, x, 2.4, z + 0.15);
    f.mesh(archRing(4, 7.6, 0.6), mat('#5a2f24'), x, 2.4, z + 0.3);
    for (let r = 1; r < 4; r++) f.box(4, 0.08, 0.1, mat('#8d8a84'), x, 2.4 + r * 1.6, z + 0.22);
    f.box(0.1, 6, 0.1, mat('#8d8a84'), x, 2.4, z + 0.22);
    f.box(5, 0.5, 1, stone, x, 2.0, z + 0.4);
  }
  f.box(bw, 1.2, 0.4, mat('#4a2a22'), 0, 0, z + 0.2); // plinth
  // the central gable: steep, flush with the front, braced timbers and a niche
  const gw = 22, gh = 26, gz = z + 1.2;
  f.box(gw, H2 - H1, 1.2, plaster, 0, H1, gz - 0.6);
  const gt = new THREE.Shape([new THREE.Vector2(-gw / 2, 0), new THREE.Vector2(gw / 2, 0), new THREE.Vector2(0, gh)]);
  f.mesh(new THREE.ExtrudeGeometry(gt, { depth: 1.2, bevelEnabled: false }), plaster, 0, H2, gz - 1.2);
  f.mesh(gableRoof(fd / 2 + 4, gw + 3, gh + 1).rotateY(Math.PI / 2), tiles, 0, H2 - 0.5, gz - 1.25 - (fd / 2 + 4) / 2); // its end cap sits just behind the gable face
  // bargeboards with a scalloped edge along both rakes
  const rake = Math.atan2(gh, gw / 2), rl = Math.hypot(gw / 2 + 1.6, gh + 1.3);
  for (const sx of [-1, 1]) {
    const bb = f.box(rl, 0.9, 0.4, beam, sx * (gw / 4 + 0.4), H2 + gh / 2 + 0.2, gz + 0.3);
    bb.rotation.z = -sx * rake;
    for (let k = 1; k < 14; k++) {
      const t = k / 14;
      f.sphere(0.32, beam, sx * (gw / 2 + 1.2) * (1 - t), H2 - 0.6 + (gh + 0.6) * t, gz + 0.35, 5);
    }
  }
  // gable timbers: posts, rails and the braces of the photo
  for (const x of [-gw / 2 + 0.4, -5.5, -2, 2, 5.5, gw / 2 - 0.4]) f.box(0.5, H2 - H1 - 0.6, 0.3, beam, x, H1 + 0.6, gz + 0.15);
  for (const y of [H1 + 3.0, H2 - 0.4, H2 + 6]) {
    const half = y < H2 ? gw / 2 : gw / 2 * (1 - (y - H2) / gh);
    f.box(half * 2, 0.45, 0.3, beam, 0, y, gz + 0.15);
  }
  for (const sx of [-1, 1]) {
    for (const [x0, y0, x1, y1] of [[2, H2 - 0.4, 5.5, H1 + 3.0], [5.5, H2 - 0.4, 9.5, H1 + 3.0], [2, H2 + 6, 6.5, H2], [2, H2 + 14, 3.6, H2 + 6]]) {
      const len = Math.hypot(x1 - x0, y1 - y0);
      const br = f.box(len, 0.4, 0.3, beam, sx * (x0 + x1) / 2, (y0 + y1) / 2 - 0.2, gz + 0.18);
      br.rotation.z = sx * Math.atan2(y1 - y0, x1 - x0);
    }
  }
  // gable windows: a pair of casements under the niche
  for (const x of [-3.7, 0, 3.7]) {
    f.box(2.4, 5, 0.2, glass, x, H1 + 3.6, gz + 0.1);
    f.box(0.1, 5, 0.25, plaster, x, H1 + 3.6, gz + 0.25);
  }
  // the niche, and the stork in it carrying a swaddled baby
  f.mesh(solidShapePts(pointedArch(4.6, 9, 0, 0)), mat('#c9bfa8'), 0, H2 + 6.8, gz + 0.2);
  f.mesh(archBandPts(pointedArch(4.6, 9, 0, 0), 0.4), beam, 0, H2 + 6.8, gz + 0.3);
  const stork = mat('#f1ede4');
  const sp = new THREE.Group();
  sp.position.set(0, H2 + 6.9, gz + 0.9);
  const sb = (g: THREE.BufferGeometry, x: number, y: number, z2: number, m: THREE.Material = stork) => { const mm = new THREE.Mesh(g, m); mm.position.set(x, y, z2); sp.add(mm); return mm; };
  sb(new THREE.SphereGeometry(0.9, 12, 8).scale(0.9, 1.5, 0.8), 0, 4.0, 0); // body, upright
  sb(new THREE.CylinderGeometry(0.16, 0.22, 2.0, 8), 0, 6.2, 0.1).rotation.x = 0.15; // neck
  sb(new THREE.SphereGeometry(0.4, 10, 8), 0, 7.2, 0.15); // head
  sb(new THREE.ConeGeometry(0.13, 1.6, 6).rotateX(Math.PI / 2), 0, 7.0, 1.0, mat('#c8742e')); // bill
  for (const sx of [-1, 1]) {
    sb(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 5), sx * 0.35, 1.3, 0, mat('#c8742e')); // legs
    const wing = sb(new THREE.SphereGeometry(0.8, 10, 6).scale(0.35, 1.6, 0.9), sx * 0.75, 4.1, -0.1);
    wing.rotation.z = sx * 0.12;
  }
  sb(new THREE.SphereGeometry(0.4, 8, 6).scale(1, 0.5, 1.6), 0, 2.7, -0.6, mat('#1d1d1d')); // tail
  sb(new THREE.SphereGeometry(0.7, 10, 8).scale(1.3, 0.8, 0.9), 0, 6.1, 1.25, mat('#f6f1e4')); // baby's bundle in the bill
  sb(new THREE.SphereGeometry(0.28, 8, 6), 0.72, 6.25, 1.35, mat('#e8c5a8')); // baby's head
  f.add(sp);
  // flowers and leaves gathered under the niche (the 1904 photo's floral bracket)
  for (let k = 0; k < 9; k++) f.sphere(0.45, mat(k % 3 ? '#4e6a3c' : '#e7d9c4', { roughness: 1 }), -2.4 + k * 0.6, H2 + 6.4 + Math.sin(k * 1.3) * 0.3, gz + 0.7, 6);
  // pointed doorway with a lettered tympanum and double doors folded back
  const door = pointedArch(7.4, 12, 0, 0);
  f.mesh(archBandPts(door, 0.9), stone, 0, 0, z + 0.4);
  f.box(7.4, 0.5, 0.6, stone, 0, 8.2, z + 0.45);
  f.mesh(reliefText('INFANT INCUBATORS', 0.55, 0.06, { maxWidth: 4.6 }), mat('#ece4d0'), 0, 9.9, z + 0.3);
  f.mesh(reliefText('WITH LIVING INFANTS', 0.45, 0.06, { maxWidth: 4.2 }), mat('#ece4d0'), 0, 9.2, z + 0.3);
  for (const sx of [-1, 1]) {
    const leaf = f.box(3.6, 8, 0.3, mat('#ece8de'), sx * 5.6, 0, z + 1.6);
    leaf.rotation.y = sx * -1.2;
    for (const y of [1.6, 5]) f.box(2.8, 2.4, 0.1, mat('#d9d3c5'), sx * 5.6, y, z + 1.8).rotation.y = sx * -1.2;
  }
  // the hanging board on its iron bracket: INFANT across the top, INCUBATORS down the slant
  const bx = -gw / 2 - 1.5, bz = z + 5;
  const ironM = mat('#2a2a2a', { metalness: 0.5 });
  f.box(0.3, 0.3, 5.4, ironM, bx, H1 + 9.6, z + 2.7);
  f.box(5.8, 0.25, 0.25, ironM, bx, H1 + 9.6, bz);
  const strut = f.box(0.15, 0.15, 5.6, ironM, bx, H1 + 8.0, z + 2.6);
  strut.rotation.x = -0.6;
  const face = new THREE.MeshStandardMaterial({ map: bannerTexture(), roughness: 0.8 });
  const edge = mat('#2a2a30');
  const board = new THREE.Mesh(new THREE.BoxGeometry(5.6, 8, 0.3), [edge, edge, edge, edge, face, face]);
  board.position.set(bx, H1 + 5.0, bz);
  board.castShadow = true;
  f.add(board, true);
  for (const dx of [-2.2, 2.2]) f.box(0.08, 0.6, 0.08, ironM, bx + dx, H1 + 9.0, bz);
  // brick chimney rising through the roof at the right
  f.box(3.4, 16, 3.4, tiled('brickdark', [1, 4]), bw / 2 - 12, H2 + 6, z - 12);
  f.box(4.2, 0.8, 4.2, stone, bw / 2 - 12, H2 + 22, z - 12);
  f.box(3.8, 1.4, 1, tiled('brickdark', [1, 0.4]), bw / 2 - 12, H2 + 22.8, z - 12);
  // benches each side of the door and the ticket box (1904 photo)
  for (const sx of [-1, 1]) {
    const bxp = sx * 14;
    f.box(8, 0.3, 1.6, mat('#6b5440'), bxp, 1.6, z + 2.4);
    f.box(8, 1.4, 0.2, mat('#6b5440'), bxp, 2.2, z + 1.6);
    for (const lx of [-3.4, 3.4]) f.box(0.25, 1.6, 1.4, mat('#2e2a26'), bxp + lx, 0, z + 2.4);
  }
  f.box(3, 4.2, 2.6, mat('#e6decb'), 7.5, 0, z + 2.4);
  f.box(3.4, 0.35, 3, stone, 7.5, 4.2, z + 2.4);
  for (const k of [-0.6, 0.6]) f.box(0.9, 2.6, 0.1, mat('#cfc6b2'), 7.5 + k, 1, z + 3.75);
  f.solid(7.5, z + 2.4, 3, 2.6, 0, 4.5);
  // stoop and white railing at the west end (p.73)
  f.box(10, 2.4, 6, stone, -bw / 2 + 7, 0, z + 3);
  for (let k = 0; k < 3; k++) f.box(10, 0.8, 1.2, stone, -bw / 2 + 7, k * 0.8, z + 6.6 - k * 1.2);
  for (const zz of [z + 0.5, z + 5.8]) f.balustrade(white(), -bw / 2 + 2.2, zz, -bw / 2 + 2.2, zz, 2.4, 1.2);
  f.balustrade(white(), -bw / 2 + 2.2, z + 0.5, -bw / 2 + 2.2, z + 5.8, 2.4, 1);
  // garlands along the bressummer (p.73) and bulbs on the eaves and the gable
  for (let x = -bw / 2 + 2; x < bw / 2 - 1; x += 1.4) f.sphere(0.4, mat('#3e5a34', { roughness: 1 }), x, H1 - 0.6 + Math.abs(Math.sin(x * 0.5)) * -0.5, z + 1.1, 5);
  f.bulbLine(-bw / 2, H2 + 0.2, z + 3, bw / 2, H2 + 0.2, z + 3, 1.8);
  f.bulbPath([{ x: -gw / 2 - 1.5, y: H2 - 0.5 }, { x: 0, y: H2 + gh + 0.8 }, { x: gw / 2 + 1.5, y: H2 - 0.5 }], gz + 0.8, 1.4);
  flag(f, 0, H2 + gh + 1, gz - 1, 8, '#e9e4d4');
  f.finish();
}

function solidShapePts(pts: THREE.Vector2[]) {
  const s = new THREE.Shape(pts);
  return new THREE.ShapeGeometry(s);
}

function solidShapeArch(w: number, h: number) {
  return solidShapePts(roundArchPts(w, h));
}

function roundArchPts(w: number, h: number) {
  const r = w / 2;
  const pts = [new THREE.Vector2(-r, 0)];
  for (let i = 0; i <= 12; i++) { const a = Math.PI - (i / 12) * Math.PI; pts.push(new THREE.Vector2(Math.cos(a) * r, h - r + Math.sin(a) * r)); }
  pts.push(new THREE.Vector2(r, 0));
  return pts;
}

function archRing(w: number, h: number, t: number) {
  return archBandPts(roundArchPts(w, h), t);
}

function archBandPts(pts: THREE.Vector2[], t: number) {
  const inner = pts.slice(1, -1);
  const outer = inner.map((p, i) => {
    const a = inner[Math.max(0, i - 1)], b = inner[Math.min(inner.length - 1, i + 1)];
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    return new THREE.Vector2(p.x - (dy / l) * t, p.y + (dx / l) * t);
  });
  const s = new THREE.Shape([...inner, ...outer.reverse()]);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false });
  g.translate(0, 0, -0.4);
  return g;
}

let bannerTex: THREE.Texture | null = null;
function bannerTexture() {
  if (bannerTex) return bannerTex;
  // the 1904 board: INFANT across the top, INCUBATORS slanting down, two daisies
  const c = document.createElement('canvas');
  c.width = 256; c.height = 384;
  const g = c.getContext('2d')!;
  g.fillStyle = '#26262c'; g.fillRect(0, 0, 256, 384);
  g.strokeStyle = '#e9e1cc'; g.lineWidth = 6; g.strokeRect(8, 8, 240, 368);
  g.fillStyle = '#f2ecd8'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 54px Georgia, serif';
  g.fillText('INFANT', 128, 50, 220);
  g.save(); g.translate(140, 225); g.rotate(-1.1);
  g.font = 'bold 50px Georgia, serif';
  g.fillText('INCUBATORS', 0, 0, 300);
  g.restore();
  for (const [x, y] of [[60, 150], [196, 300]]) {
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * 16, y + Math.sin(a) * 16, 9, 4, a, 0, Math.PI * 2); g.fill(); }
    g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fillStyle = '#d8b04a'; g.fill(); g.fillStyle = '#f2ecd8';
  }
  bannerTex = new THREE.CanvasTexture(c);
  bannerTex.colorSpace = THREE.SRGBColorSpace;
  return bannerTex;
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
  // the hall, with the lobby let into its front corner behind the gate
  const LX0 = -W / 2 + 3.5, LX1 = -8, LH = 17.6, lb = z - 17, zh = z - 6; // lobby sides, height and back; the hall's front
  // behind the lobby the hall is a theatre, back to `rb`
  const rb = -45, wt = 0.8;
  f.box(W - 6, H, rb - 0.4 + D / 2, blue, 0, 0, (rb - 0.4 - D / 2) / 2);
  for (const s of [-1, 1]) f.box(wt, H, lb - rb + 0.4, blue, s * (W / 2 - 3 - wt / 2), 0, (lb + rb - 0.4) / 2);
  f.box(W - 6 - wt * 2, 0.6, lb - rb + 0.4, blue, 0, H - 0.6, (lb + rb - 0.4) / 2);
  f.box(W / 2 - 3 - LX1, H, zh - lb, blue, (W / 2 - 3 + LX1) / 2, 0, (zh + lb) / 2);
  f.box(LX1 - LX0 + 0.5, H - LH, zh - lb, blue, (LX1 + LX0 - 0.5) / 2, LH, (zh + lb) / 2);
  f.box(0.5, LH, zh - lb, blue, LX0 - 0.25, 0, (zh + lb) / 2);
  f.mesh(gableRoof(D - 6, W - 6, 10), mat('#8a8578'), 0, H, -3, Math.PI / 2);
  f.solid(0, (rb - D / 2) / 2, W, rb + D / 2, 0, H + 12);
  for (const s of [-1, 1]) f.solid(s * (W / 2 - 1.8), (lb + rb) / 2, 3.6, lb - rb, 0, H + 12);
  f.solid((W / 2 + LX1) / 2, (z + lb) / 2, W / 2 - LX1, z - lb, 0, H + 12);
  f.solid((LX0 - W / 2) / 2, (z + lb) / 2, LX0 + W / 2, z - lb, 0, H + 12);
  // The front, from the 1904 photograph "Our Boys in Blue" (scit1904-fortress):
  // a plain fortress wall with a tall pointed gate at the left, small pointed
  // doors and bills along it, a big framed picture board and the banner NATION'S
  // GREAT MILITARY SENSATION; over it, right of centre, one great round tower
  // with a corbelled parapet and crenels, lettered OUR BOYS IN BLUE CO.; a small
  // crenellated bartizan with a cannon to its left and a slim spired turret to
  // its right. Cannon muzzles poke from the tower.
  const fwH = 22, gx = -W / 2 + 10;
  const gateArch = pointedArch(8, 17, gx, 0);
  const holes = [gateArch, pointedArch(3.2, 7, -6, 0), pointedArch(3.2, 7, 10.5, 0), pointedArch(3.4, 8, W / 2 - 4.5, 0)];
  f.mesh(pierced(W, fwH, holes, 2), blue, 0, 0, z);
  for (const s of [-1, 1]) f.solid(gx + s * 5.5, z - 1, 3, 2, 0, fwH); // jambs of the gate
  // closed plank doors in the small openings
  f.box(W / 2 - 0.5 - LX1, fwH - 0.5, 0.3, blueDark, (W / 2 - 0.5 + LX1) / 2, 0, z - 2.3);
  for (const [x, w2, h2] of [[-6, 3.2, 7], [10.5, 3.2, 7], [W / 2 - 4.5, 3.4, 8]]) panelDoors(f, x, 0, z - 1.6, w2, h2, mat('#5b3f2c'), mat('#6f4e37'), mat('#24272a', { metalness: 0.6, roughness: 0.4 }), 1);
  const inner = Frame.forBlock(ctx, b, facingFor(b));
  const way = lobby(inner, { x: (LX0 + LX1) / 2, z: z - 2, w: LX1 - LX0, d: z - 2 - lb, h: LH, doorX: gx, wall: '#4a5f8c', velvet: '#8c2a2a', title: 'OUR BOYS IN BLUE', bills: ['U.S. NAVY', 'BLUEJACKETS', 'U.S. ARMY'].map((t, i) => new THREE.MeshStandardMaterial({ map: navyPoster(t, i), roughness: 0.8 })), desk: 1 });
  inner.finishHiddenBeyond(240);
  const hall = Frame.forBlock(ctx, b, facingFor(b));
  const drill = boysInBlue(hall, 0, W - 6 - wt * 2 - 0.7, way, rb, 27);
  const lod = hall.finishHiddenBeyond(105, { x: 0, z: 5 });
  for (const [x, w2, h2] of [[gx, 8, 17], [-6, 3.2, 7], [10.5, 3.2, 7], [W / 2 - 4.5, 3.4, 8]] as const) {
    f.bulbPath(pointedArch(w2 + 1, h2 + 0.6, x, 0).slice(1, -1), z + 0.3, 1.3);
  }
  sign(f, 'OUR BOYS IN BLUE', 6.4, 2.4, gx, 11, z - 1.9, { bg: '#e9e4d4', fg: '#2a3c6b', font: 'bold 120px Georgia, serif' });
  // corbel table and a low parapet along the wall top
  for (let x = -W / 2 + 1; x < W / 2; x += 1.6) f.box(0.8, 1, 0.9, blue, x, fwH - 1.6, z + 0.4);
  f.box(W, 1.4, 1.4, blue, 0, fwH - 0.6, z - 0.1);
  for (let x = -W / 2 + 1; x < W / 2 - 1; x += 3) if (Math.abs(x - 4) > 9) f.box(1.8, 2.4, 1.2, blue, x, fwH + 0.8, z - 0.2);
  // bills along the wall and the banner
  const bills = ['U.S. NAVY', 'BLUEJACKETS', 'U.S. ARMY'].map((t, i) => new THREE.MeshStandardMaterial({ map: navyPoster(t, i), roughness: 0.8 }));
  for (const [x, k] of [[-10, 0], [-2, 1], [1.5, 2], [14, 0], [19, 1]] as const) {
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.4), bills[k]);
    pm.position.set(x, 4.4, z + 0.05);
    f.add(pm);
  }
  // the great round tower
  const tx = 4, tz = z - 6, tr = 9.5, tH = 50;
  f.cyl(tr, tr, tH, blue, tx, 0, tz, 32);
  for (let a = 0; a < 28; a++) { const ang = (a / 28) * Math.PI * 2; f.box(1, 1.6, 1.2, blue, tx + Math.cos(ang) * (tr + 0.3), tH - 6, tz + Math.sin(ang) * (tr + 0.3), -ang); }
  f.cyl(tr + 1.1, tr + 1.1, 4.4, blue, tx, tH - 4.4, tz, 32);
  for (let a = 0; a < 16; a++) { const ang = (a / 16) * Math.PI * 2; f.box(2.4, 3, 1.4, blue, tx + Math.cos(ang) * (tr + 0.6), tH, tz + Math.sin(ang) * (tr + 0.6), -ang + Math.PI / 2); }
  f.solid(tx, tz, 2 * tr + 2, 2 * tr + 2, 0, tH + 3);
  const tf = tz + tr + 0.15; // front face of the tower
  sign(f, 'OUR', 5, 2.2, tx, 36, tf, { fg: '#e9e4d4', font: 'bold 110px Georgia, serif' });
  sign(f, 'BOYS IN BLUE', 12, 2.4, tx, 32.8, tf, { fg: '#e9e4d4', font: 'bold 110px Georgia, serif' });
  sign(f, 'CO.', 4, 2, tx, 30, tf, { fg: '#e9e4d4', font: 'bold 110px Georgia, serif' });
  // the banner, on the tower where the wall is clear of the gate
  sign(f, "NATION'S GREAT", 9, 1.5, tx, 10.6, tf, { fg: '#e9e4d4', font: 'bold 110px Georgia, serif' });
  sign(f, 'MILITARY SENSATION', 10.5, 1.5, tx, 8.8, tf, { fg: '#e9e4d4', font: 'bold 100px Georgia, serif' });
  f.box(11, 8.4, 0.4, mat('#e9e4d4'), tx, 13, tf - 0.2); // the big picture board
  const scene = new THREE.Mesh(new THREE.PlaneGeometry(10, 7.6), new THREE.MeshStandardMaterial({ map: navyPoster('THE FLEET', 3), roughness: 0.8 }));
  scene.position.set(tx, 17.2, tf + 0.02);
  f.add(scene);
  const iron = mat('#24272a', { metalness: 0.6, roughness: 0.4 });
  for (const [cx2, cy2, ang] of [[tx - 4.5, 38, -0.5], [tx + 5.5, 41, 0.4]] as const) {
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 5, 10).rotateX(Math.PI / 2), iron);
    gun.position.set(cx2, cy2, tf + 1.2);
    gun.rotation.y = ang;
    f.add(gun);
  }
  // the bartizan on the left, with its own cannon
  const bx = tx - tr - 2.6, bz = z - 1.5;
  f.mesh(new THREE.ConeGeometry(2.8, 3.4, 16).rotateX(Math.PI), blue, bx, fwH + 6.3, bz);
  f.cyl(2.8, 2.8, 6, blue, bx, fwH + 8, bz, 16);
  for (let a = 0; a < 8; a++) { const ang = (a / 8) * Math.PI * 2; f.box(1.2, 1.6, 0.8, blue, bx + Math.cos(ang) * 2.7, fwH + 14, bz + Math.sin(ang) * 2.7, -ang + Math.PI / 2); }
  const gun2 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 4.4, 10).rotateX(Math.PI / 2), iron);
  gun2.position.set(bx - 1, fwH + 11, bz + 3);
  gun2.rotation.y = -0.4;
  f.add(gun2);
  // the slim spired turret to the right
  const sx2 = tx + tr + 1.6;
  f.cyl(2.3, 2.3, 34, blue, sx2, fwH, z - 2.6, 8);
  f.cyl(2.9, 2.6, 2, blue, sx2, fwH + 20, z - 2.6, 8);
  for (let y = fwH + 4; y < fwH + 30; y += 7) f.box(0.5, 3, 0.3, dark(), sx2, y, z - 2.6 + 2.25);
  f.mesh(spire(2.6, 14, 8), blueDark, sx2, fwH + 34, z - 2.6);
  f.cyl(0.12, 0.12, 4, iron, sx2, fwH + 48, z - 2.6, 4);
  flag(f, tx, tH + 3, tz, 10, '#e9e4d4');
  // tall narrow dark panels on the right part of the front
  for (const x of [W / 2 - 8.5, W / 2 - 1.5]) f.box(1.6, 12, 0.3, dark(), x, 7, z + 0.05);
  f.bulbLine(-W / 2, fwH + 0.2, z + 0.8, W / 2, fwH + 0.2, z + 0.8, 1.6);
  // The long flanks face the walks, so they get the same fort treatment as the
  // front: a white string course, crenels, buttress turrets, arrow slits and
  // recruiting-style posters between the turrets (posters are a guess).
  const fx = (W - 6) / 2, zA = -D / 2 + 2, zB = z - 14;
  const posterMats = ['U.S. NAVY', 'BLUEJACKETS', 'U.S. ARMY', 'MANILA BAY'].map((t, i) => new THREE.MeshStandardMaterial({ map: navyPoster(t, i), roughness: 0.8 }));
  for (const s of [-1, 1]) {
    const x = s * fx;
    for (let zz = zA; zz <= zB; zz += 3.4) f.box(0.9, 2.6, 2, blue, x + s * 0.3, H, zz);
    f.box(0.6, 1.6, zB - zA + 2, white(), x + s * 0.3, H - 4, (zA + zB) / 2);
    f.box(0.8, 3, zB - zA + 2, blueDark, x + s * 0.4, 0, (zA + zB) / 2);
    let k = 0;
    for (let zz = zA + 6; zz <= zB - 2; zz += 30, k++) {
      // a square buttress turret, slightly battered, with a crenellated cap
      f.box(5, H + 6, 5, blue, x + s * 1.6, 0, zz);
      f.box(6, 1.2, 6, white(), x + s * 1.6, H + 6, zz);
      for (const [dx, dz] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4], [0, -2.4], [0, 2.4], [-2.4, 0], [2.4, 0]]) f.box(1.2, 2, 1.2, blue, x + s * 1.6 + dx, H + 7.2, zz + dz);
      for (const y of [8, 18, 28]) f.box(0.4, 3.2, 0.7, dark(), x + s * 4.15, y, zz);
      f.bulbLine(x + s * 4.2, 1, zz, x + s * 4.2, H + 6, zz, 1.4);
      if (k % 2 === 0) flag(f, x + s * 1.6, H + 8.2, zz, 7, '#b8322a');
      // between turrets: a pair of arrow slits up high and a framed poster at eye level
      const mz = zz + 15;
      if (mz < zB - 6) {
        for (const dz of [-4, 4]) f.box(0.3, 4, 0.8, dark(), x + s * 0.2, H - 13, mz + dz);
        const pm = new THREE.Mesh(new THREE.PlaneGeometry(6, 8), posterMats[k % 4]);
        pm.position.set(x + s * 0.35, 9, mz);
        pm.rotation.y = s * Math.PI / 2;
        f.add(pm);
        f.box(0.4, 9, 7, white(), x + s * 0.12, 4.5, mz);
      }
    }
  }
  f.finish();
  return { update: (dt: number) => { if (inUse(lod)) drill(dt); } };
}

/** A military show bill: a sea or field ground, a warship silhouette, a title. */
function navyPoster(title: string, i: number) {
  const c = document.createElement('canvas');
  c.width = 150; c.height = 200;
  const g = c.getContext('2d')!;
  g.fillStyle = '#efe6cf'; g.fillRect(0, 0, 150, 200);
  g.fillStyle = ['#2c3f6b', '#7d2a26', '#2c3f6b', '#3a5a74'][i % 4]; g.fillRect(7, 7, 136, 186);
  g.fillStyle = '#efe6cf'; g.font = 'bold 15px Georgia, serif'; g.textAlign = 'center';
  g.fillText('OUR BOYS IN BLUE', 75, 28);
  g.fillStyle = '#6f8fb0'; g.fillRect(7, 120, 136, 40);
  g.fillStyle = '#1d1a18';
  // hull, superstructure, two funnels, masts
  g.beginPath(); g.moveTo(18, 118); g.lineTo(132, 118); g.lineTo(122, 132); g.lineTo(26, 132); g.closePath(); g.fill();
  g.fillRect(48, 104, 52, 14); g.fillRect(58, 84, 9, 20); g.fillRect(78, 84, 9, 20);
  g.fillRect(40, 66, 3, 52); g.fillRect(106, 70, 3, 48);
  if (i % 2) { g.fillStyle = '#d8d0bc'; g.globalAlpha = 0.6; g.beginPath(); g.arc(30, 100, 10, 0, Math.PI * 2); g.arc(120, 96, 8, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
  g.fillStyle = '#efe6cf'; g.font = 'bold 19px Georgia, serif';
  g.fillText(title, 75, 182, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}


let stripeTex: THREE.Texture | null = null;
/** Red-and-white awning stripes. */
function stripeTexture() {
  if (stripeTex) return stripeTex;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 16;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#f1ece0' : '#8e2f2a'; g.fillRect(i * 16, 0, 16, 16); }
  stripeTex = new THREE.CanvasTexture(c);
  stripeTex.colorSpace = THREE.SRGBColorSpace;
  return stripeTex;
}

/** A circus poster: a coloured ground, a beast's silhouette, the name in big letters. */
function posterTexture(title: string, i: number) {
  const c = document.createElement('canvas');
  c.width = 160; c.height = 208;
  const g = c.getContext('2d')!;
  const grounds = ['#b5462e', '#2f4f6e', '#c79a3a', '#4a6a3a'];
  g.fillStyle = '#efe6cf'; g.fillRect(0, 0, 160, 208);
  g.fillStyle = grounds[i % 4]; g.fillRect(8, 8, 144, 192);
  g.fillStyle = '#f3e9cf'; g.font = 'bold 22px Georgia, serif'; g.textAlign = 'center';
  g.fillText('BOSTOCK', 80, 34);
  // the beast: a body, a head, legs and a tail, in dark silhouette
  g.fillStyle = '#211c18';
  g.beginPath(); g.ellipse(80, 120, 44, 24, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.arc(124, 100, title === 'ELEPHANTS' ? 24 : 17, 0, Math.PI * 2); g.fill();
  if (title === 'LIONS') { g.beginPath(); g.arc(122, 100, 25, 0, Math.PI * 2); g.globalAlpha = 0.7; g.fill(); g.globalAlpha = 1; }
  if (title === 'ELEPHANTS') g.fillRect(138, 104, 9, 46);
  for (const lx of [48, 62, 98, 112]) g.fillRect(lx, 126, 9, 34);
  g.fillRect(30, 112, 14, 5);
  g.fillStyle = '#f3e9cf'; g.font = 'bold 21px Georgia, serif';
  g.fillText(title, 80, 186, 136);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
