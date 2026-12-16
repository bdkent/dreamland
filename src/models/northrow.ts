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
  bostockArena(f, r, dz, sz, doorW, doorH, z - fd);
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
  const dw = 7, dh = 9.5;
  for (const sx of [-1, 1]) wall((bw - dw) / 2, 1, sx * (bw + dw) / 4, z - 0.5);
  wall(dw, 1, 0, z - 0.5, dh, H1 - dh);
  // plaster linings, floor and ceiling
  f.box(x1 - x0, H1, 0.1, plaster, 0, 0, zb + 0.05);
  for (const sx of [-1, 1]) f.box((x1 - x0 - dw) / 2, H1, 0.1, plaster, sx * (dw / 2 + (x1 - x0 - dw) / 4), 0, zf - 0.05);
  f.box(dw, H1 - dh, 0.1, plaster, 0, dh, zf - 0.05);
  for (const sx of [-1, 1]) f.box(0.1, H1, zf - zb, plaster, sx * (x1 - 0.05), 0, (zf + zb) / 2);
  f.box(x1 - x0, 0.12, zf - zb, mat('#cdbf9f', { roughness: 0.9 }), 0, 0, (zf + zb) / 2);
  f.box(x1 - x0, 0.2, zf - zb, mat('#eee7d6', { emissive: '#eee7d6', emissiveIntensity: 0.25 }), 0, H1 - 0.2, (zf + zb) / 2);
  f.box(x1 - x0, 0.6, 0.15, mat('#8a7a62'), 0, 3.2, zb + 0.15); // dado rail
  // light from the arched front windows
  const glow = mat('#f4ecd4', { emissive: '#f4ecd4', emissiveIntensity: 0.5 });
  for (const x of [-0.4, -0.29, -0.18, 0.18, 0.29, 0.4].map((t) => t * bw).filter((x) => Math.abs(x) > 15)) f.box(3.4, 6.4, 0.05, glow, x, 2.8, zf - 0.12);

  // the side room at the +x end, behind a partition with a doorway
  const px = x1 - 13;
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
  const incubator = (x: number, zz: number, ry: number, k: number) => {
    const g = new THREE.Group();
    const add = (geo: THREE.BufferGeometry, m: THREE.Material, px2: number, py: number, pz: number) => { const o = new THREE.Mesh(geo, m); o.position.set(px2, py, pz); g.add(o); return o; };
    for (const lx of [-1.4, 1.4]) for (const lz of [-0.9, 0.9]) add(new THREE.CylinderGeometry(0.08, 0.08, 1.9, 5), metal, lx, 0.95, lz);
    add(new THREE.BoxGeometry(3.2, 3.8, 2.2), cab, 0, 3.8, 0);
    add(new THREE.BoxGeometry(3.3, 0.25, 2.3), cab, 0, 5.8, 0);
    for (const dx of [-0.75, 0.75]) {
      add(new THREE.BoxGeometry(1.3, 1.9, 0.05), glass, dx, 4.2, 1.13);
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
  for (let x = x0 + 6; x < px - 3; x += 4.6) incubator(x, zb + 1.4, 0, k++);
  for (let zz = zb + 6; zz < zf - 6; zz += 4.6) incubator(x0 + 1.4, zz, Math.PI / 2, k++);
  rail(x0 + 5.5, zb + 5.6, px - 1, zb + 5.6);
  rail(x0 + 5.6, zb + 5.6, x0 + 5.6, zf - 4);
  // the duct under the ceiling the vent pipes run up to
  f.box(px - x0 - 6, 0.9, 0.9, metal, (x0 + 6 + px) / 2, H1 - 1.3, zb + 0.9);
  f.box(0.9, 0.9, zf - zb - 8, metal, x0 + 0.9, H1 - 1.3, (zf + zb) / 2 - 2);
  // water urns here and there beside the cabinets
  for (const x of [x0 + 8.3, x0 + 17.5]) { f.cyl(0.6, 0.7, 1.8, brass, x, 2, zb + 2.6, 10); f.box(0.6, 2, 0.6, metal, x, 0, zb + 2.6); }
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
  for (const [x, zz, ry] of [[x0 + 20, zb + 3.6, 0], [x0 + 3.6, zb + 20, Math.PI / 2]] as const) f.mesh(statue(5.4), white2, x, 0, zz, ry);
  const visitors = ['#2f3a4a', '#5a4a3c', '#3b3a40', '#7a3b34'].map((c2) => mat(c2));
  for (let i = 0; i < 3; i++) f.mesh(figure(5.6), visitors[i % 4], x0 + 8 + i * 7, 0, zb + 7.2, Math.PI);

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
    f.mesh(statue(5.2), white2, bx, 0, bz + 1.8, Math.PI);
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
 * raised stage shut in by a tall domed cage of iron bars, lions on a pale
 * floor, and the audience on benches rising all round. The visitor comes in
 * through the doors under the BOSTOCK sign and a short passage, onto a
 * standing floor between the front benches and the cage.
 */
function bostockArena(f: Frame, r: number, dz: number, sz: number, doorW: number, doorH: number, rangeBack: number) {
  const wallIn = r - 1;
  const plaster = mat('#e4dccb', { side: THREE.BackSide });
  // inner face of the drum and the underside of the roof
  const gapIn = 7 / wallIn;
  f.mesh(new THREE.CylinderGeometry(wallIn, wallIn, 40, 64, 1, true, gapIn, Math.PI * 2 - gapIn * 2), plaster, 0, 20, dz);
  f.mesh(new THREE.CylinderGeometry(wallIn, wallIn, 30, 6, 1, true, -gapIn, gapIn * 2), plaster, 0, 25, dz);
  f.mesh(new THREE.CylinderGeometry(6, wallIn, 20, 64, 1, true), mat('#cfc4ae', { side: THREE.BackSide }), 0, 50, dz);
  // radiating roof timbers under the cone
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const len = Math.hypot(wallIn - 6, 20);
    const beam = f.box(1, 1, len, mat('#8a7458'), 0, 0, 0);
    beam.position.set(Math.cos(a) * (wallIn + 6) / 2, 50 - 0.8, dz + Math.sin(a) * (wallIn + 6) / 2);
    beam.rotation.set(0, Math.PI / 2 - a, 0, 'YXZ');
    beam.rotateX(Math.atan2(20, wallIn - 6));
  }
  // a ring of clerestory windows under the eaves lets in the daylight seen in the plate
  for (let i = 0; i < 32; i++) {
    const a = ((i + 0.5) / 32) * Math.PI * 2;
    const w = f.box(9, 5, 0.3, mat('#f6f1e2', { emissive: '#fff6dc', emissiveIntensity: 0.8 }), Math.cos(a) * (wallIn - 0.3), 32, dz + Math.sin(a) * (wallIn - 0.3));
    w.rotation.y = Math.PI / 2 - a;
  }
  // floor
  f.mesh(new THREE.CylinderGeometry(wallIn, wallIn, 0.3, 64), mat('#b9a98c', { roughness: 1 }), 0, 0.15, dz);

  // the stage and its cage
  const stageR = 21, stageH = 3.5;
  const bar = mat('#3a3631', { metalness: 0.5, roughness: 0.5 });
  f.mesh(new THREE.CylinderGeometry(stageR + 1, stageR + 1.6, stageH, 48), mat('#d8cfbd'), 0, stageH / 2, dz);
  f.mesh(new THREE.CylinderGeometry(stageR, stageR, 0.2, 48), mat('#f0ebe0', { roughness: 0.9 }), 0, stageH + 0.1, dz);
  const cageH = 15, bars = 72;
  for (let i = 0; i < bars; i++) {
    const a = (i / bars) * Math.PI * 2;
    f.cyl(0.12, 0.12, cageH, bar, Math.cos(a) * stageR, stageH, dz + Math.sin(a) * stageR, 4);
  }
  for (const y of [stageH + 0.4, stageH + 7, stageH + cageH]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(stageR, 0.18, 4, 64), bar);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, y, dz);
    f.add(ring);
  }
  // the domed top: meridian bars curving in to a crown ring
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 8; k++) {
      const t = (k / 8) * (Math.PI / 2) * 0.86;
      pts.push(new THREE.Vector3(Math.cos(a) * stageR * Math.cos(t), stageH + cageH + Math.sin(t) * 9, dz + Math.sin(a) * stageR * Math.cos(t)));
    }
    f.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 8, 0.12, 4), bar);
  }
  const crown = new THREE.Mesh(new THREE.TorusGeometry(stageR * Math.cos(Math.PI / 4 * 0.86 * 2), 0.2, 4, 32), bar);
  crown.rotation.x = Math.PI / 2;
  crown.position.set(0, stageH + cageH + 9 * Math.sin((Math.PI / 2) * 0.86), dz);
  f.add(crown);
  // lions on their pedestals, a trainer with a whip in the middle (p.51)
  const tawny = mat('#a88452', { roughness: 0.9 });
  for (let i = 0; i < 5; i++) {
    const a = Math.PI / 2 + (i - 2) * 0.55;
    const px = Math.cos(a) * 12, pz = dz + Math.sin(a) * 12;
    f.cyl(1.6, 1.8, 2.4, mat('#c9533c'), px, stageH, pz, 12);
    f.mesh(seatedLion(4.2), tawny, px, stageH + 2.4, pz, -a - Math.PI / 2);
  }
  f.mesh(figure(5.8), mat('#2b2a2e'), 0, stageH + 0.2, dz + 2, Math.PI);
  // the stage is out of bounds (the cage keeps visitors off it)
  f.solid(0, dz, stageR * 1.6, stageR * 1.6, 0, stageH + cageH);
  // cage colliders
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    f.solid(Math.cos(a) * stageR, dz + Math.sin(a) * stageR, 6, 6, 0, stageH + cageH);
  }

  // tiered benches all round, broken by the aisle from the doors
  const tier0 = 34, tiers = 12, step = 3.4, rise = 1.7;
  const aisle = Math.atan2(doorW / 2 + 2, tier0); // half-angle of the aisle at the front
  const front = Math.PI / 2; // local +z, toward the doors
  const plank = mat('#8b6e4e', { roughness: 0.9 });
  const riser = mat('#6c563f', { roughness: 0.95 });
  const people = [mat('#2b2a2e'), mat('#e9e3d6'), mat('#4a4f63'), mat('#6b4a3a'), mat('#d9d2c2')];
  for (let k = 0; k < tiers; k++) {
    const rr = tier0 + k * step, y = k * rise;
    const half = aisle * (tier0 / rr) + 0.02;
    const len = Math.PI * 2 - half * 2;
    // each tier as a ring of short timber blocks, the seat board on top
    const segs = Math.round((len * (rr + step / 2)) / 4.5);
    const sw = (len * (rr + step / 2)) / segs + 0.15;
    for (let j = 0; j < segs; j++) {
      const a = front + half + ((j + 0.5) / segs) * len;
      const cx = Math.cos(a) * (rr + step / 2), cz = dz + Math.sin(a) * (rr + step / 2);
      f.box(sw, y + rise - 0.25, step, riser, cx, 0, cz, Math.PI / 2 - a);
      f.box(sw, 0.25, step, plank, cx, y + rise - 0.25, cz, Math.PI / 2 - a);
    }
    // an audience, thinner toward the back
    const seats = Math.floor((len * rr) / 3.2);
    for (let j = 0; j < seats; j++) {
      if (((j * 7 + k * 13) % 10) > 6 - Math.floor(k / 3)) continue;
      const a = front + half + (j + 0.5) / seats * len;
      const fx = Math.cos(a) * (rr + 1.4), fz = dz + Math.sin(a) * (rr + 1.4);
      f.mesh(figure(4.2), people[(j + k) % people.length], fx, y + rise - 1.2, fz, -a - Math.PI / 2);
    }
  }
  // the front benches are a wall to the standing floor; leave the aisle open
  const ringSolids = (rad: number, h: number, n: number, gap: number) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      let da = Math.abs(((a - front + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (da < gap) continue;
      f.solid(Math.cos(a) * rad, dz + Math.sin(a) * rad, 5, 5, 0, h);
    }
  };
  ringSolids(tier0 + 1.5, tiers * rise + 4, 72, aisle * 1.1);
  // fill the stands, so nobody wanders about under the benches
  const solidRing = (rad: number, size: number, h: number, gap: number) => {
    const n = Math.ceil((Math.PI * 2 * rad) / (size - 1));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      if (Math.abs(((a - front + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < gap) continue;
      f.solid(Math.cos(a) * rad, dz + Math.sin(a) * rad, size, size, 0, tiers * rise + 2);
    }
  };
  for (let rad = tier0 + 7; rad < tier0 + tiers * step; rad += 9) solidRing(rad, 10, tiers * rise + 2, Math.atan2(doorW / 2 + 5, rad));
  // the drum wall
  ringSolids(r + 1, 60, 96, Math.atan2(doorW / 2 + 2.5, r + 1)); // open where the passage comes through
  // the passage from the doors to the arena, through the front range
  const pz0 = Math.min(rangeBack, dz + tier0 + tiers * step), pz1 = sz - 0.5;
  const plen = pz1 - pz0, pc = (pz0 + pz1) / 2;
  for (const sx of [-1, 1]) {
    f.box(0.6, doorH + 4, plen, mat('#d9cfbd'), sx * (doorW / 2 + 0.3), 0, pc);
    f.solid(sx * (doorW / 2 + 1), pc, 2, plen, 0, doorH + 4);
  }
  f.box(doorW + 1.2, 0.5, plen, mat('#b8ad98'), 0, doorH + 4, pc);
  // aisle walls between the benches
  const az0 = dz + tier0, az1 = pz0;
  for (const sx of [-1, 1]) {
    // the stepped ends of the stands, with a hand rail along the top
    for (let k = 0; k < tiers; k++) {
      const zk0 = az0 + k * step, zk1 = k === tiers - 1 ? az1 : zk0 + step;
      if (zk0 >= az1) break;
      f.box(0.8, (k + 1) * rise, zk1 - zk0, riser, sx * (doorW / 2 + 0.4), 0, (zk0 + zk1) / 2);
      f.cyl(0.08, 0.08, 3, mat('#3a3631'), sx * (doorW / 2 + 0.4), (k + 1) * rise, zk0 + step / 2, 4);
    }
    {
      const rl = Math.hypot(az1 - az0, tiers * rise);
      const rail = f.box(0.2, 0.2, rl, mat('#3a3631'), sx * (doorW / 2 + 0.4), 0, (az0 + az1) / 2);
      rail.position.y = tiers * rise / 2 + 3;
      rail.rotation.x = -Math.atan2(tiers * rise, az1 - az0);
    }
    f.solid(sx * (doorW / 2 + 1), (az0 + az1) / 2, 2, az1 - az0, 0, tiers * rise + 1);
  }
}

// --- Baby Incubators -------------------------------------------------------------
// From the souvenir book plate "Infant Incubators" (p.73, c.1906): a German
// farmhouse front along the walk. A dark brick ground floor with round-arched
// windows; a half-timbered upper floor under a steep roof running along the
// walk, with dormers; in the middle a projecting half-timbered gabled bay over
// a pointed brick doorway hung with garlands, and a long banner lettered
// INCUBATOR hanging down its face; a white railed stoop at the west end.
// Dr. Martin Couney's nurses cared for premature babies inside.
export function buildIncubators(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const z = D / 2;
  const H1 = 13, H2 = 23;
  const bw = W - 6, fd = 40, rh = 17;
  const brick = tiled('brickdark', [bw / 4, H1 / 4]);
  const timber = tiled('timber', [bw / 9, 1]);
  const shingle = tiled('shingle', [bw / 8, 3]);
  const stone = mat('#d9d0bc');
  // front range: a brick ground floor, hollow (the incubator hall), under the timbered upper floor
  incubatorHall(f, bw, fd, H1, z, brick);
  f.box(bw + 1.2, H2 - H1, fd + 1.2, timber, 0, H1, z - fd / 2);
  f.mesh(gableRoof(bw + 4, fd + 5, rh), shingle, 0, H2, z - fd / 2);
  for (const sx of [-1, 1]) {
    const tri = new THREE.Shape([new THREE.Vector2(-fd / 2 - 0.6, 0), new THREE.Vector2(fd / 2 + 0.6, 0), new THREE.Vector2(0, rh * ((fd + 1.2) / (fd + 5)))]);
    const tg = new THREE.ShapeGeometry(tri);
    const uv = tg.attributes.uv, pos = tg.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 10, pos.getY(i) / 10);
    f.mesh(tg, tiled('timber', [1, 1]), sx * (bw / 2 + 0.65), H2, z - fd / 2, sx * Math.PI / 2);
  }
  // the rest of the lot behind: a lower wing
  f.box(bw, H2 - 2, D - fd, mat('#8a5a46'), 0, 0, (z - fd - D / 2) / 2);
  f.box(bw + 1, 0.6, D - fd + 1, mat('#5c4a3e'), 0, H2 - 2, (z - fd - D / 2) / 2);
  f.solid(0, (z - fd - D / 2) / 2, bw, D - fd, 0, H2 + rh);
  // ground floor: round-arched windows with stone surrounds
  for (const x of [-0.4, -0.29, -0.18, 0.18, 0.29, 0.4].map((t) => t * bw).filter((x) => Math.abs(x) > 15)) {
    f.mesh(solidShapeArch(3.8, 7), mat('#262a2e', { roughness: 0.3, metalness: 0.2 }), x, 2.6, z + 0.15);
    f.mesh(archRing(3.8, 7, 0.5), stone, x, 2.6, z + 0.35);
    f.box(5, 0.6, 1, stone, x, 2.2, z + 0.4);
  }
  // upper floor: paired casements in the timbering
  for (const x of [-0.42, -0.3, -0.18, 0.18, 0.3, 0.42].map((t) => t * bw)) {
    f.box(4.4, 4, 0.3, mat('#2b3036', { roughness: 0.3 }), x, H1 + 3, z + 0.75);
    f.box(0.3, 4, 0.4, mat('#efe6d2'), x, H1 + 3, z + 0.85);
    f.box(5, 0.5, 1, mat('#4a3324'), x, H1 + 2.6, z + 0.9);
  }
  // dormers
  for (const x of [-0.32, 0.32].map((t) => t * bw)) {
    f.box(7, 6, 6, tiled('timber', [1, 1]), x, H2 + 3, z - 8);
    f.box(3.6, 3.4, 0.3, mat('#2b3036'), x, H2 + 4.2, z - 4.9);
    f.mesh(gableRoof(6.6, 8.4, 4), shingle, x, H2 + 9, z - 8, Math.PI / 2);
  }
  // central gabled bay
  const bayW = 24, bayP = 4, bh = 15;
  { // the bay's brick front with the pointed doorway through it, and its sides
    const shp = new THREE.Shape([new THREE.Vector2(-bayW / 2, 0), new THREE.Vector2(bayW / 2, 0), new THREE.Vector2(bayW / 2, H1), new THREE.Vector2(-bayW / 2, H1)]);
    shp.holes.push(new THREE.Path(pointedArch(6.5, 10.5, 0, 0.4).reverse()));
    const g = new THREE.ExtrudeGeometry(shp, { depth: 1, bevelEnabled: false });
    const uv = g.attributes.uv, pos = g.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 4, pos.getY(i) / 4);
    f.mesh(g, brick, 0, 0, z + bayP - 1);
    for (const sx of [-1, 1]) {
      f.box(1, H1, bayP + 1, brick, sx * (bayW / 2 - 0.5), 0, z + (bayP - 1) / 2);
      f.solid(sx * (bayW / 4 + 2), z + bayP - 0.5, bayW / 2 - 4, 1, 0, H1);
      f.solid(sx * (bayW / 2 - 0.5), z + (bayP - 1) / 2, 1, bayP + 1, 0, H1);
    }
    f.solid(0, z + bayP - 0.5, 8, 1, 10, H1);
    f.box(bayW - 2, 0.12, bayP + 1, mat('#cdbf9f'), 0, 0, z + (bayP - 1) / 2);
    f.box(bayW - 2, 0.2, bayP + 1, mat('#e9e1cf'), 0, H1 - 0.2, z + (bayP - 1) / 2);
  }
  f.box(bayW + 1, H2 - H1, bayP + 3, timber, 0, H1, z + bayP / 2 - 1);
  f.mesh(gableRoof(fd / 2 + bayP + 2, bayW + 3, bh), shingle, 0, H2, z - fd / 4 + bayP / 2 + 1, Math.PI / 2);
  const gt = new THREE.Shape([new THREE.Vector2(-bayW / 2 - 0.5, 0), new THREE.Vector2(bayW / 2 + 0.5, 0), new THREE.Vector2(0, bh * ((bayW + 1) / (bayW + 3)))]);
  const gg = new THREE.ShapeGeometry(gt);
  const guv = gg.attributes.uv, gpos = gg.attributes.position;
  for (let i = 0; i < guv.count; i++) guv.setXY(i, gpos.getX(i) / 12 + 0.5, gpos.getY(i) / 12);
  f.mesh(gg, tiled('timber', [1, 1]), 0, H2, z + bayP + 0.55);
  f.box(4, 3, 0.3, mat('#2b3036'), 0, H2 + 3, z + bayP + 0.6);
  // pointed doorway with stone trim and garlands
  const door = pointedArch(6.5, 10.5, 0, 0);
  f.mesh(archBandPts(door, 0.8), stone, 0, 0.4, z + bayP + 0.4);
  for (let k = 0; k <= 14; k++) {
    const t = k / 14, a = Math.PI - t * Math.PI;
    f.sphere(0.5, mat('#3e5a34', { roughness: 1 }), Math.cos(a) * 4.6, 7.5 + Math.sin(a) * 4.4 - Math.abs(Math.cos(a)) * 1.2, z + bayP + 0.9, 6);
  }
  for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) f.sphere(0.45, mat('#3e5a34', { roughness: 1 }), sx * 4.1, 1 + k * 1.2, z + bayP + 0.6, 6);
  // the banner: INCUBATOR, hung down the bay
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 11), new THREE.MeshStandardMaterial({ map: bannerTexture(), roughness: 0.9, side: THREE.DoubleSide }));
  banner.position.set(-bayW / 2 + 4, H1 + 4.5, z + bayP + 1.6);
  banner.rotation.y = 0.15;
  f.add(banner);
  f.cyl(0.12, 0.12, 4.2, mat('#3a2b22'), -bayW / 2 + 4, H1 + 10.1, z + bayP + 1.6, 6).rotation.z = Math.PI / 2;
  // stoop and white railing at the west end (p.73)
  f.box(10, 2.4, 6, stone, -bw / 2 + 7, 0, z + 3);
  for (let k = 0; k < 3; k++) f.box(10, 0.8, 1.2, stone, -bw / 2 + 7, k * 0.8, z + 6.6 - k * 1.2);
  for (const zz of [z + 0.5, z + 5.8]) f.balustrade(white(), -bw / 2 + 2.2, zz, -bw / 2 + 2.2, zz, 2.4, 1.2);
  f.balustrade(white(), -bw / 2 + 2.2, z + 0.5, -bw / 2 + 2.2, z + 5.8, 2.4, 1);
  // sign board over the doorway and bulbs on the eaves
  sign(f, 'INFANT INCUBATORS', 18, 1.8, 0, H1 - 1.6, z + bayP + 0.95, { bg: '#f2ead6', fg: '#26303a', font: 'bold 70px Georgia, serif', border: '#26303a' });
  f.bulbLine(-bw / 2, H2 + 0.2, z + 3, bw / 2, H2 + 0.2, z + 3, 1.8);
  f.bulbPath([{ x: -bayW / 2 - 1.5, y: H2 }, { x: 0, y: H2 + bh }, { x: bayW / 2 + 1.5, y: H2 }], z + bayP + 1.2, 1.4);
  flag(f, 0, H2 + bh + 0.5, z + bayP - 1, 8, '#e9e4d4');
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
  const c = document.createElement('canvas');
  c.width = 128; c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#2a2a30'; g.fillRect(0, 0, 128, 512);
  g.strokeStyle = '#e9e1cc'; g.lineWidth = 4; g.strokeRect(6, 6, 116, 500);
  g.save(); g.translate(64, 230); g.rotate(-Math.PI / 2);
  g.fillStyle = '#f2ecd8'; g.font = 'bold 64px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('INCUBATOR', 0, 0, 400);
  g.restore();
  g.fillStyle = '#f2ecd8';
  for (const y of [440, 480]) { g.beginPath(); g.arc(64, y, 12, 0, Math.PI * 2); g.fill(); }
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
  flag(f, 0, H + 22, z - 14, 16, '#e9e4d4');
  sign(f, 'OUR BOYS IN BLUE', W - 16, 3.2, 0, H - 4, z + 0.2, { bg: '#e9e4d4', fg: '#2a3c6b', font: 'bold 70px Georgia, serif' });
  f.mesh(figure(6), white(), -10, H + 6.6, z - 1.5);
  f.mesh(figure(6), white(), 10, H + 6.6, z - 1.5);
  f.finish();
}

