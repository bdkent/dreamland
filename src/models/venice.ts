import * as THREE from 'three';
import { BuildCtx, mat } from '../kit';
import { Block } from '../siteplan';
import { Frame } from './frame';
import { eye, registerRide } from '../rides';
import { ridersMesh } from '../look/crowd';
import { panelDoors } from './interior';
import { band, dark, facingFor, gold, white, roofscape, dressWall } from './common';
import { archBand, cuspedOgee, pierced, pointedArch, quatrefoil, reliefText, solidShape, tiled, turned, veniceBackdrop } from './ornament';

// Canals of Venice: a reduced Doge's Palace on the east walk.
//
// Front read from the souvenir book plates "Canals of Venice" (p.61) and "The
// East Walk and Palm Garden" (p.58), c.1906, checked against the Detroit views
// 4a12419 and 4a17572 (1905): one tall arcade of cusped ogee arches on stout
// columns with big foliate capitals, a quatrefoil roundel over every column,
// cafe tables under the arcade; above it a plain wall lettered CANALS OF
// VENICE in raised capitals, a single row of two-light Gothic windows with
// crosses over them, and a crest of leaf merlons. Flags hang from the windows.
//
// Inside (plate p.62, "The Balconies"): brick house fronts with carved
// balconies down both sides of a canal, a canvas ceiling, gondolas. Here the
// visitor walks in through the middle arch and along the quays; the far end is
// a painted drop of the Grand Canal.

export function buildVenice(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = b.h;
  const z = D / 2;
  const stone = white();
  const cream = mat('#ebe1cb');
  const col = mat('#e6dcc6');
  const shadow = mat('#4a4239', { roughness: 1 });

  const gal = 14; // depth of the arcade gallery
  const zb = z - gal; // gallery back wall
  const hallW = 50, hallZ1 = zb - 1, hallZ0 = zb - 130; // canal hall (local x within +-hallW/2)
  const roofY = H - 3;

  // --- Masses around the canal hall -------------------------------------------
  const sideW = (W - hallW) / 2;
  const massD = zb + D / 2;
  const mass = mat('#e4dac6');
  for (const s of [-1, 1]) f.box(sideW, roofY, massD, mass, s * (hallW / 2 + sideW / 2), 0, (zb - D / 2) / 2);
  f.box(hallW, roofY, hallZ0 + D / 2, mass, 0, 0, (hallZ0 - D / 2) / 2);
  f.box(W + 1, 0.8, massD + 1, mat('#8f8676'), 0, roofY, (zb - D / 2) / 2);
  roofscape(f, W + 1, massD + 1, roofY + 0.8, 0, (zb - D / 2) / 2);
  for (const s of [-1, 1]) dressWall(f, (s * W) / 2, -D / 2, (s * W) / 2, zb, s, 0, roofY);
  dressWall(f, -W / 2, -D / 2, W / 2, -D / 2, 0, -1, roofY);
  for (const s of [-1, 1]) f.solid(s * (hallW / 2 + sideW / 2), (zb - D / 2) / 2, sideW, massD, 0, H + 6);
  f.solid(0, (hallZ0 - D / 2) / 2, hallW, hallZ0 + D / 2, 0, H + 6);

  // --- Arcade --------------------------------------------------------------------
  const n = 9, bay = W / n;
  const spring = 13.5, apex = 22.5, arcH = 28.5;
  const holes: THREE.Vector2[][] = [];
  for (let i = 0; i < n; i++) holes.push(cuspedOgee(bay - 2.6, spring - 1, apex - 1, -W / 2 + bay * (i + 0.5), 1));
  for (let i = 1; i < n; i++) holes.push(quatrefoil(2.1, -W / 2 + bay * i, 23.6));
  f.mesh(pierced(W, arcH, holes, 2.2), stone, 0, 0, z);
  // arch mouldings, roundel rings and drip points
  for (let i = 0; i < n; i++) {
    const cx = -W / 2 + bay * (i + 0.5);
    const pts = cuspedOgee(bay - 2.6, spring - 1, apex - 1, 0, 0, 3, 0);
    f.mesh(archBand(pts, 0.55, 0.5), cream, cx, 1, z + 0.5);
    f.mesh(turned([[0, 0], [0.45, 0.2], [0.3, 1.2], [0, 1.8]], 8), cream, cx, apex + 0.1, z + 0.3);
    f.bulbPath(pts.slice(1, -1), z + 1.1, 1.5, cx, 1);
  }
  for (let i = 1; i < n; i++) {
    const cx = -W / 2 + bay * i;
    f.mesh(new THREE.TorusGeometry(2.45, 0.32, 6, 24), cream, cx, 23.6, z + 0.2);
    // a lion-mask shield hung below each roundel
    f.mesh(solidShape(shieldPts(1.1), 0.4), cream, cx, 19.6, z + 0.6);
  }
  // the quatrefoils read dark in p.61: a shadowed disc just behind each one
  for (let i = 1; i < n; i++) f.mesh(new THREE.CircleGeometry(2.4, 20), shadow, -W / 2 + bay * i, 23.6, z - 2.4);
  // low white picket railings across the arches, open in the middle bay (p.61)
  for (let i = 0; i < n; i++) {
    if (i === 4) continue;
    const cx = -W / 2 + bay * (i + 0.5), rw = bay - 3.2;
    f.solid(cx, z - 0.4, rw, 0.4, 0, 4.6);
    f.box(rw, 0.3, 0.3, white(), cx, 4.2, z - 0.4);
    f.box(rw, 0.3, 0.3, white(), cx, 2.0, z - 0.4);
    for (let k = 0; k <= Math.round(rw / 0.7); k++) f.box(0.25, 3.6, 0.15, white(), cx - rw / 2 + k * (rw / Math.round(rw / 0.7)), 1, z - 0.4);
  }
  // Columns: base, stout shaft, foliate capital, impost block
  const capital = turned([[1.15, 0], [1.35, 0.4], [1.75, 1.2], [2.1, 1.7], [2.2, 2.0], [0, 2.0]], 12);
  const baseG = turned([[1.75, 0], [1.75, 0.4], [1.45, 0.7], [1.3, 1.0], [0, 1.0]], 12);
  for (let i = 0; i <= n; i++) {
    const x = -W / 2 + bay * i;
    const zc = z - 1.1;
    f.mesh(baseG, col, x, 1, zc);
    f.cyl(1.1, 1.2, spring - 4.3, col, x, 2, zc, 14);
    f.mesh(capital, col, x, spring - 2.3, zc);
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      f.mesh(new THREE.SphereGeometry(0.42, 6, 4), cream, x + Math.cos(a) * 1.75, spring - 1, zc + Math.sin(a) * 1.75, 6);
    }
    f.solid(x, zc, 2.4, 2.4, 0, spring);
  }
  // plinth step the length of the front, and the gallery floor and ceiling
  f.box(W + 2, 1, 3, cream, 0, 0, z + 0.3);
  f.box(W - 1, 1, gal, mat('#b9ab94', { roughness: 0.9 }), 0, 0, z - gal / 2);
  f.box(W - 1, 1, gal, mat('#d7ccb6'), 0, arcH - 1.5, z - gal / 2);
  for (let i = 0; i <= n; i++) f.box(1, 1.2, gal, cream, -W / 2 + bay * i, arcH - 2.7, z - gal / 2);
  // one step up from the walk to the gallery, then down onto the quays of the canal hall
  f.floor(0, (zb + z + 1.8) / 2, W + 2, z + 1.8 - zb, 1);
  f.floor(0, (hallZ0 + zb) / 2, hallW, zb - hallZ0, 0.6);

  // Gallery back wall: doors, posters, and the big central arch into the canal hall
  const doorHoles = [pointedArch(14, 19, 0, 1)];
  for (const dx of [-3, -2, 2, 3]) doorHoles.push(pointedArch(6, 10, dx * bay, 1));
  f.mesh(pierced(W - 1, arcH - 1.5, doorHoles, 1.2), mat('#ddd2bc'), 0, 0, zb + 1.2);
  for (const dx of [-3, -2, 2, 3]) panelDoors(f, dx * bay, 1, zb + 0.3, 6, 10, mat('#5a3a26'), mat('#77502f'), gold());
  for (const dx of [-1, 1]) {
    for (const k of [-1, 1]) f.box(3.4, 5.2, 0.2, mat(k < 0 ? '#9c4a36' : '#3f5a7a'), dx * bay + k * 2.6, 5, zb + 1.3);
  }
  f.solid(-(W / 2 + 7) / 2 - 0.5, zb + 0.6, W / 2 - 7, 1.2, 0, arcH);
  f.solid((W / 2 + 7) / 2 + 0.5, zb + 0.6, W / 2 - 7, 1.2, 0, arcH);
  // cafe tables under the arcade and on the walk in front (plate p.61)
  const table = turned([[0.25, 0], [0.25, 2.4], [1.3, 2.4], [1.3, 2.6], [0, 2.6]], 10);
  const chair = mat('#3a2b22');
  for (let i = 0; i < n; i++) {
    if (i === 4) continue;
    for (const dz of [-4.5, -9.5]) {
      const tx = -W / 2 + bay * (i + 0.5), tz = z + dz;
      f.mesh(table, mat('#d9d3c6'), tx, 1, tz);
      for (const s of [-1, 1]) {
        f.box(1.2, 1.6, 1.2, chair, tx + s * 2, 1, tz);
        f.box(1.2, 1.6, 0.2, chair, tx + s * 2.5, 2.6, tz);
      }
    }
  }
  // and more tables out on the walk in front of the arcade (p.61)
  for (let i = 0; i < n; i++) {
    if (i === 4) continue;
    for (const dz of [3.5, 8.5]) {
      const tx = -W / 2 + bay * (i + 0.5) + (dz > 5 ? 2 : -2), tz = z + dz;
      f.mesh(table, mat('#d9d3c6'), tx, 0, tz);
      for (const s of [-1, 1]) {
        f.box(1.2, 1.6, 1.2, chair, tx + s * 2, 0, tz);
        f.box(1.2, 1.6, 0.2, chair, tx + s * 2.5, 1.6, tz);
      }
    }
  }
  // lamp posts with lanterns along the front
  for (const lx of [-2.5, 0.5, 3.5]) {
    const x = lx * bay;
    f.cyl(0.22, 0.3, 20, mat('#3a3631'), x, 0, z + 6, 8);
    f.mesh(turned([[0.2, 0], [1.0, 0.6], [1.1, 2.6], [0.6, 3.4], [0, 3.6]], 6), mat('#efe3b8', { emissive: '#f4d68a', emissiveIntensity: 0.15 }), x, 20, z + 6);
    f.bulb(x, 21.5, z + 6);
    f.solid(x, z + 6, 0.8, 0.8, 0, 20);
  }

  // --- Upper wall ----------------------------------------------------------------
  band(f, W + 1.2, arcH, z, cream, 1.6, 2.4);
  for (let x = -W / 2 + 0.6; x < W / 2; x += 1.4) f.box(0.7, 0.6, 0.6, cream, x, arcH - 0.5, z + 0.3); // dentils
  f.bulbLine(-W / 2, arcH + 0.8, z + 2.3, W / 2, arcH + 0.8, z + 2.3, 1.5);
  const upY = arcH + 1.6, upH = H - upY - 1.2;
  const nw = 7, wbay = W / nw;
  const winH = 9.5, winW = 5.2, winY = 9.2; // window sill above upY
  const winHoles: THREE.Vector2[][] = [];
  for (let i = 0; i < nw; i++) winHoles.push(pointedArch(winW, winH, -W / 2 + wbay * (i + 0.5), winY));
  f.mesh(pierced(W, upH, winHoles, 1.6), stone, 0, upY, z - 0.4);
  f.box(W - 2, upH - 1, 0.6, mat('#2b2622'), 0, upY + 0.5, z - 2.3); // dark glass just behind the window openings
  f.box(W - 1, H - arcH + 1.5, gal - 2.6, mass, 0, arcH - 1.5, zb + (gal - 2.6) / 2); // the floor above the gallery, so the upper wall is not a free-standing screen
  // CANALS OF VENICE in raised letters (p.61, p.58)
  f.mesh(reliefText('CANALS', 5.4, 0.55), cream, -W * 0.27, upY + 2.2, z - 0.4);
  f.mesh(reliefText('of', 3.4, 0.5), cream, 0, upY + 2.2, z - 0.4);
  f.mesh(reliefText('VENICE', 5.4, 0.55), cream, W * 0.27, upY + 2.2, z - 0.4);
  for (const dx of [-0.27, 0.27]) f.bulbLine(W * dx - 11, upY + 1.4, z + 0.5, W * dx + 11, upY + 1.4, z + 0.5, 1.2);
  // window tracery: frame, mullion, roundel, sill, crosses above
  const flagCols = ['#b8322a', '#f2ecd8', '#2d4f8a', '#2f6b3a', '#c9a23a'];
  for (let i = 0; i < nw; i++) {
    const wx = -W / 2 + wbay * (i + 0.5), wy = upY + winY;
    const pts = pointedArch(winW, winH, 0, 0);
    f.mesh(archBand(pts, 0.6, 0.5), cream, wx, wy, z + 0.1);
    f.box(0.4, winH - 3.4, 0.6, cream, wx, wy, z - 1);
    for (const s of [-1, 1]) f.mesh(new THREE.TorusGeometry(0.9, 0.18, 4, 12, Math.PI), cream, wx + s * 1.25, wy + winH - 3.6, z - 1);
    f.mesh(new THREE.TorusGeometry(0.7, 0.16, 4, 12), cream, wx, wy + winH - 1.9, z - 1);
    f.box(winW + 1.6, 0.6, 1.4, cream, wx, wy - 0.6, z + 0.1);
    f.box(0.4, 2.2, 0.4, cream, wx, wy + winH + 0.8, z);
    f.box(1.4, 0.4, 0.4, cream, wx, wy + winH + 1.9, z);
    f.bulbPath(pts.slice(1, -1), z + 0.8, 1.3, wx, wy);
    // a flag hung from the sill (p.58)
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.2), mat(flagCols[i % flagCols.length], { side: THREE.DoubleSide }));
    // a flag hung from a short staff run out from the sill (p.58)
    f.box(0.15, 0.15, 3.2, mat('#5a4a3a'), wx + 1.4, wy - 0.75, z + 1.6);
    fl.rotation.y = Math.PI / 2;
    fl.position.set(wx + 1.4, wy - 0.7 - 1.6, z + 1.8);
    f.add(fl);
  }
  // corner quoins
  for (const s of [-1, 1]) f.box(2.4, upH + 1, 2.4, cream, s * (W / 2 - 0.8), upY, z - 0.6);

  // --- Crest -------------------------------------------------------------------
  band(f, W + 1.4, H - 1.2, z - 0.4, cream, 1.2, 2.2);
  const leaf = solidShape(leafPts(1.1, 3.2), 0.6);
  for (let x = -W / 2 + 1.4; x <= W / 2 - 1.4; x += 2.8) f.mesh(leaf, cream, x, H, z - 0.2);
  for (const s of [-1, 1]) {
    for (let zz = z - 4; zz > z - gal - 1; zz -= 2.8) f.mesh(leaf, cream, s * (W / 2 - 0.3), H, zz, Math.PI / 2);
  }
  for (const s of [-1, 1]) {
    const px = s * (W / 2 - 0.8);
    f.mesh(turned([[1.3, 0], [1.3, 6], [1.6, 6.4], [1.1, 7], [1.1, 9], [0.4, 14], [0, 15]], 8), cream, px, H - 1, z - 0.6);
    f.sphere(0.6, gold(), px, H + 14.6, z - 0.6, 8);
    f.bulbLine(px, 2, z + 0.8, px, H + 6, z + 0.8, 1.5);
  }
  f.bulbLine(-W / 2, H + 0.2, z + 1, W / 2, H + 0.2, z + 1, 1.5);

  // side walls: the front's return, then plain
  for (const s of [-1, 1]) {
    f.box(0.6, H, gal + 2, stone, s * (W / 2 - 0.3), 0, z - gal / 2 - 1);
  }

  // Lion of St Mark on a column at the walk corner
  f.cyl(1.2, 1.4, 22, white(), -W / 2 - 5, 0, z + 8, 12);
  f.mesh(capital, col, -W / 2 - 5, 21, z + 8);
  f.box(3.2, 1.2, 3.2, white(), -W / 2 - 5, 23, z + 8);
  f.mesh(new THREE.SphereGeometry(1.6, 10, 8), gold(), -W / 2 - 5, 25.6, z + 8);
  f.solid(-W / 2 - 5, z + 8, 3, 3, 0, 26);

  const update = buildCanalHall(f, hallW, hallZ0, hallZ1);
  f.finish();
  return { update };
}

/** The canal inside: quays, house fronts with balconies, gondolas, a bridge, the painted vista. */
function buildCanalHall(f: Frame, hallW: number, z0: number, z1: number) {
  const len = z1 - z0, zc = (z0 + z1) / 2;
  const canalW = 18;
  const landing = 8; // paving between the doorway and the head of the canal, to get round to the quays
  const cLen = len - landing, czc = zc - landing / 2, cHead = z1 - landing;
  const brick = tiled('brickrose', [len / 3.2, 30 / 3.2]);
  const stoneTrim = mat('#d8cdb7');
  const wallH = 30;
  // quays and the canal
  const quayW = (hallW - canalW) / 2;
  for (const s of [-1, 1]) f.box(quayW, 0.6, len, mat('#9c917f', { roughness: 0.95 }), s * (canalW / 2 + quayW / 2), 0, zc);
  f.box(canalW, 0.6, landing, mat('#9c917f', { roughness: 0.95 }), 0, 0, cHead + landing / 2);
  f.box(canalW, 0.2, cLen, mat('#14262a'), 0, 0, czc);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(canalW, cLen - 1), mat('#1f3a40', { roughness: 0.15, metalness: 0.3 }));
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.35, czc);
  f.add(water);
  for (const s of [-1, 1]) f.box(1, 1.4, cLen, stoneTrim, s * (canalW / 2 + 0.5), 0, czc);
  f.box(canalW + 2, 1.4, 1, stoneTrim, 0, 0, cHead - 0.5);
  f.solid(0, czc, canalW + 2, cLen, 0, 2);
  // house fronts down both sides (plate p.62): brick, stone quoins and string courses,
  // arched water doors, pointed windows, and balconies of carved panels
  for (const s of [-1, 1]) {
    const x = s * (hallW / 2 - 0.3);
    f.box(0.6, wallH, len, brick, x, 0, zc);
    const houses = 5, hl = len / houses;
    for (let h = 0; h < houses; h++) {
      const hz0 = z0 + h * hl, hz = hz0 + hl / 2;
      f.box(1.4, wallH, 1.6, stoneTrim, x - s * 0.4, 0, hz0 + 0.8); // quoin pier
      for (const y of [11, 21]) f.box(1, 0.9, hl, stoneTrim, x - s * 0.5, y, hz);
      // ground: two arched doors
      for (const dz of [-0.25, 0.25]) {
        const pts = pointedArch(5, 9, 0, 0);
        const g = solidShape(pts, 0.2);
        f.mesh(g, mat('#2b241f'), x - s * 0.35, 0.6, hz + dz * hl, (s * Math.PI) / 2);
        f.mesh(archBand(pts, 0.5, 0.3), stoneTrim, x - s * 0.5, 0.6, hz + dz * hl, (s * Math.PI) / 2);
      }
      // upper floors: pointed windows with balconies on the first floor
      for (const [y, bal] of [[12.5, true], [22.5, false]] as const) {
        for (const dz of bal ? [0] : [-0.28, 0, 0.28]) {
          const ww = bal ? 7 : 3.6, wh = bal ? 8 : 6;
          const pts = pointedArch(ww, wh, 0, 0);
          f.mesh(solidShape(pts, 0.2), mat('#3a2f27'), x - s * 0.35, y, hz + dz * hl, (s * Math.PI) / 2);
          f.mesh(archBand(pts, 0.5, 0.3), stoneTrim, x - s * 0.5, y, hz + dz * hl, (s * Math.PI) / 2);
          if (bal) {
            const bz = hz + dz * hl;
            f.box(3, 0.6, ww + 5, stoneTrim, x - s * 1.8, y - 0.6, bz);
            const panel = solidShape(rectPts(ww + 4.6, 3), 0.4, [quatrefoil(1, -2.2, 1.5), quatrefoil(1, 0, 1.5), quatrefoil(1, 2.2, 1.5)]);
            f.mesh(panel, stoneTrim, x - s * 3.2, y, bz, (s * Math.PI) / 2);
          }
        }
      }
      f.bulbLine(x - s * 1, wallH - 1, hz0 + 1, x - s * 1, wallH - 1, hz0 + hl - 1, 1.6);
    }
    f.box(1.6, 1.2, len, stoneTrim, x - s * 0.6, wallH, zc);
  }
  // canvas ceiling on light trusses (p.62)
  const canvas = mat('#d9d2c2', { side: THREE.DoubleSide, roughness: 1 });
  for (const s of [-1, 1]) {
    const slope = f.box(hallW / 2 + 1.5, 0.2, len, canvas, s * hallW / 4, wallH + 1.2 + 2.8, zc);
    slope.rotation.z = -s * 0.22;
  }
  for (let zz = z0 + 6; zz < z1; zz += 12) {
    f.box(hallW, 0.5, 0.5, mat('#8a7d6a'), 0, wallH + 0.6, zz);
    f.bulbLine(-hallW / 2 + 3, wallH + 0.2, zz, hallW / 2 - 3, wallH + 0.2, zz, 2.4);
  }
  // the painted vista closing the canal
  const vista = new THREE.Mesh(new THREE.PlaneGeometry(hallW - 1, wallH + 4), new THREE.MeshStandardMaterial({ map: veniceBackdrop(), roughness: 1 }));
  vista.position.set(0, (wallH + 4) / 2, z0 + 0.6);
  f.add(vista);
  // a humpbacked footbridge across the canal near the far end
  const bz = z0 + 26;
  const arch = new THREE.Shape();
  arch.moveTo(-canalW / 2 - 4, 0); arch.lineTo(-canalW / 2 - 4, 1.4);
  arch.quadraticCurveTo(0, 7.5, canalW / 2 + 4, 1.4); arch.lineTo(canalW / 2 + 4, 0); arch.lineTo(canalW / 2 - 1, 0);
  arch.quadraticCurveTo(0, 5.2, -canalW / 2 + 1, 0); arch.closePath();
  const ag = new THREE.ExtrudeGeometry(arch, { depth: 7, bevelEnabled: false, curveSegments: 10 });
  ag.translate(0, 0, -3.5);
  f.mesh(ag, mat('#d6cbb5'), 0, 0.4, bz);
  for (const s of [-1, 1]) {
    const rail = new THREE.Shape();
    rail.moveTo(-canalW / 2 - 4, 1.4); rail.quadraticCurveTo(0, 7.5, canalW / 2 + 4, 1.4);
    rail.lineTo(canalW / 2 + 4, 4.4); rail.quadraticCurveTo(0, 10.5, -canalW / 2 - 4, 4.4); rail.closePath();
    const rg = new THREE.ExtrudeGeometry(rail, { depth: 0.6, bevelEnabled: false, curveSegments: 10 });
    f.mesh(rg, mat('#e2d8c3'), 0, 0.4, bz + s * 3.2 - 0.3);
  }
  // Gondolas: one moored at the quay; two under way, each poled by a gondolier
  // with a pair of passengers, gliding the length of the canal and turning at
  // the ends (they pass each other in opposite lanes).
  const moored = gondola(false, 0);
  moored.position.set(-5, 0, cHead - 16.5);
  moored.rotation.y = 0.03;
  f.add(moored, true);
  const lo = z0 + 44, hi = cHead - 36; // clear of the footbridge at z0 + 26 and the moored boat
  const boats = [0, 1].map((i) => {
    const g = gondola(true, i);
    g.name = `venice-gondola-${i}`; // the rides code can find it by name to ride along
    f.add(g, true);
    return { g, s: i * (hi - lo) * 1.1, lane: i ? 4.2 : -3.4 };
  });
  // The visitor rides gondola 0 (see src/rides.ts), seated ahead of its two
  // passengers: up the canal from the moorings and back again.
  let t = 0, trip = -1;
  const seat = eye(boats[0].g, 0, 4.2, 0.2);
  {
    const quayX = -(canalW / 2 + 3);
    const at = f.w(quayX, 0, hi + 4), ahead = f.w(quayX, 0, hi - 10);
    const yaw = Math.atan2(at.x - ahead.x, at.z - ahead.z); // looking up the canal
    registerRide({
      id: 'venice',
      name: 'Canals of Venice',
      note: 'By gondola up the canal under the balconies, and back.',
      board: [{ x: at.x, y: f.base, z: at.z, r: 14 }],
      stand: { x: at.x, y: f.base, z: at.z, yaw },
      exit: { x: at.x, y: f.base, z: at.z, yaw },
      begin() { boats[0].s = 0; trip = 0; },
      seat: () => (trip >= 0 && trip < (hi - lo) * 2 - 1 ? seat : null),
    });
  }
  return (dt: number) => {
    t += dt;
    if (trip >= 0) trip += dt * 2.2;
    const span = hi - lo;
    for (const b of boats) {
      b.s = (b.s + dt * 2.2) % (span * 2);
      const fwd = b.s < span; // northward (-z) on the way out, back on the other lane
      const zz = fwd ? hi - b.s : lo + (b.s - span);
      b.g.position.set(fwd ? -Math.abs(b.lane) : Math.abs(b.lane), // up one side, back down the other, so they pass in opposite lanes
         0.05 + Math.sin(t * 1.3 + b.lane) * 0.06, zz);
      b.g.rotation.y = fwd ? 0 : Math.PI;
      b.g.rotation.z = Math.sin(t * 0.9 + b.lane) * 0.015;
    }
  };
}

/** A gondola at the origin, bow toward -z; with crew, a standing gondolier and two passengers. */
function gondola(crew: boolean, seed: number) {
  const g = new THREE.Group();
  const at = (m: THREE.Mesh, x: number, y: number, z: number, ry = 0) => { m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; g.add(m); return m; };
  const x = 0, z = 0, ry = 0;
  const black = mat('#101012', { roughness: 0.4 });
  const len = 30, beam = 4.2;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = i / 20, u = t * 2 - 1;
    pts.push(new THREE.Vector2(u * len / 2, 0.6 + Math.pow(Math.abs(u), 4) * 3.2));
  }
  const s = new THREE.Shape([...pts, ...pts.slice().reverse().map((p) => new THREE.Vector2(p.x, p.y - 1.4 - (1 - Math.abs(p.x) / (len / 2)) * 0.4))]);
  const hull = new THREE.ExtrudeGeometry(s, { depth: beam, bevelEnabled: false });
  hull.translate(0, 0, -beam / 2);
  // taper the hull toward bow and stern
  const p = hull.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 - Math.pow(Math.abs(p.getX(i)) / (len / 2), 2) * 0.85; p.setZ(i, p.getZ(i) * k); }
  hull.computeVertexNormals();
  at(new THREE.Mesh(hull, black), x, 0.1, z, Math.PI / 2 + ry);
  // the ferro on the bow and a seat
  at(new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.2, 1.1).translate(0, 1.1, 0), mat('#c9c4b8', { metalness: 0.7, roughness: 0.3 })), x, 3.4, z - (len / 2 - 0.6));
  at(new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.6, 3.4).translate(0, 0.3, 0), mat('#7a2b24')), x, 1.2, z + 2);
  if (crew) {
    // the oar: a long pole from the gondolier's hands into the water
    const oar = at(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 9, 5), mat('#8a6a44')), 1.6, 3.2, len / 2 - 5.5);
    oar.rotation.z = 0.5;
    g.add(ridersMesh([
      { x: -0.6, y: 1.8, z: 2.4, ry: Math.PI, scale: 0.95 },
      { x: 0.6, y: 1.8, z: 2.4, ry: Math.PI, scale: 0.95 },
      { x: 0, y: 1.6, z: len / 2 - 4.5, ry: Math.PI, standing: true, sex: 'man' },
    ], 140 + seed));
  }
  g.traverse((o) => { o.userData.dynamic = true; });
  return g;
}

function shieldPts(r: number) {
  const pts = [new THREE.Vector2(-r, r), new THREE.Vector2(r, r)];
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; pts.push(new THREE.Vector2(Math.cos(a) * r, -Math.sin(a) * r * 1.2)); }
  return pts;
}

/** A leaf-shaped merlon of the Doge's Palace crest: a stem, two side lobes and a point. */
function leafPts(w: number, h: number) {
  const right: [number, number][] = [[0.18, 0], [0.18, 0.3], [0.5, 0.45], [0.38, 0.62], [0.48, 0.78], [0.22, 0.92], [0, 1]];
  const pts = right.map(([x, y]) => new THREE.Vector2(x * w, y * h));
  const left = right.slice(0, -1).reverse().map(([x, y]) => new THREE.Vector2(-x * w, y * h));
  return [...pts, ...left];
}

function rectPts(w: number, h: number) {
  return [new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(w / 2, h), new THREE.Vector2(-w / 2, h)];
}

