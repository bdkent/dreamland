import * as THREE from 'three';
import { BuildCtx, mat } from '../kit';
import { Block } from '../siteplan';
import { Frame } from './frame';
import { arcade, band, dark, facingFor, flag, gold, white } from './common';
import { archBand, circle, figure, hipRoof, pointedArch, tiled } from './ornament';

// Canals of Venice: a reduced Doge's Palace.
//
// Read from the Detroit Publishing views "In Dreamland" (4a12419) and
// "Dreamland Park" (4a17572), both 1905: an open ground arcade of pointed
// arches on squat columns; above it a loggia of twice as many slimmer pointed
// arches with quatrefoil roundels; then a tall, nearly blank upper wall with a
// few big pointed windows (the real palace's rose-and-cream lozenge brickwork
// is suggested by a pattern); a lacy crest of merlons along the top and
// spiral pinnacles at the corners. Inside, gondolas through a night-time Venice.

export function buildVenice(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = b.h;
  const z = D / 2;
  const stone = white();
  const cream = mat('#efe5cf');
  const col = mat('#e9e0cc');

  // Main mass behind the facade, with a low hipped roof
  f.box(W - 2, H - 2, D - 12, mat('#e6dccb'), 0, 0, -6);
  f.mesh(hipRoof(W - 2, D - 12, 9), mat('#9b8f7d'), 0, H - 2, -6);
  f.solid(0, -4, W, D - 8, 0, H + 8);

  // --- Ground arcade: 9 pointed arches on squat columns --------------------
  const nA = 9;
  const xs = arcade(f, { width: W, y: 0, height: 17, n: nA, archW: W / nA - 3.2, archH: 14, z, depth: 2.4, recess: 8, kind: 'pointed', wall: stone, back: mat('#5a5146'), bulbs: 1.6 });
  for (let i = 0; i <= nA; i++) {
    const x = -W / 2 + (W / nA) * i;
    const r = i === 0 || i === nA ? 1.5 : 1.15;
    f.cyl(r, r * 1.1, 11, col, x, 0, z + 0.4, 10);
    f.box(r * 2.6, 1.2, r * 2.6, cream, x, 11, z + 0.4);
  }
  f.box(W, 0.4, 9, mat('#c8bba3'), 0, 0, z - 4.5);

  // --- Loggia: 18 slimmer arches with quatrefoils -----------------------------
  band(f, W + 1, 17, z, cream, 1.4, 2.2);
  const nL = 18, bayL = W / nL;
  const roundels: THREE.Vector2[][] = [];
  for (let i = 0; i < nL - 1; i++) roundels.push(circle(1.15, -W / 2 + bayL * (i + 1), 9.6, 10));
  arcade(f, { width: W, y: 18.4, height: 12, n: nL, archW: bayL - 1.8, archH: 8.2, z: z - 2, depth: 1.6, recess: 6, kind: 'pointed', wall: stone, back: mat('#4b443b'), extra: roundels });
  for (let i = 0; i < nL - 1; i++) f.mesh(new THREE.TorusGeometry(1.25, 0.22, 6, 14), cream, -W / 2 + bayL * (i + 1), 18.4 + 9.6, z - 1.9);
  for (let i = 0; i <= nL; i++) f.cyl(0.45, 0.5, 6, col, -W / 2 + bayL * i, 18.4, z - 1.6, 8);
  f.balustrade(cream, -W / 2 + 1, z - 1, W / 2 - 1, z - 1, 18.4);
  f.bulbLine(-W / 2, 17.9, z + 1, W / 2, 17.9, z + 1, 1.6);
  f.bulbLine(-W / 2, 30.6, z - 1, W / 2, 30.6, z - 1, 1.6);
  band(f, W + 0.6, 30.4, z - 2, cream, 1.2, 1.8);

  // --- Upper wall with lozenge brickwork --------------------------------------
  const upperH = H - 31.6;
  const diaper = tiled('diaper', [W / 7, upperH / 7]);
  f.box(W, upperH, 1, diaper, 0, 31.6, z - 2.5);
  const winXs = [-0.36, -0.2, 0.2, 0.36].map((t) => t * W);
  for (const wx of winXs) {
    const pts = pointedArch(4.6, 10.5, 0, 0);
    const win = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts)), dark());
    win.position.set(wx, 36.5, z - 1.9);
    f.add(win);
    f.mesh(archBand(pts, 0.7, 0.6), cream, wx, 36.5, z - 1.4);
    f.box(6, 0.6, 1.6, cream, wx, 36, z - 1.6);
    f.bulbPath(pts.slice(1, -1), z - 1.2, 1.4, wx, 36.5);
  }
  // Central balcony window with a figure in a niche above (the Doge before the lion of St Mark)
  {
    const pts = pointedArch(7.5, 15, 0, 0);
    const win = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts)), dark());
    win.position.set(0, 33.5, z - 1.9);
    f.add(win);
    f.mesh(archBand(pts, 1, 0.8), cream, 0, 33.5, z - 1.4);
    f.box(11, 1, 3.5, cream, 0, 32.6, z - 0.4);
    f.balustrade(cream, -5, z + 0.8, 5, z + 0.8, 33.6, 1.2);
    f.box(3.4, 5.5, 1.2, cream, 0, 49, z - 1.6);
    f.mesh(figure(4.6), cream, 0, 49.4, z - 0.8);
    for (const s of [-1, 1]) f.mesh(new THREE.ConeGeometry(0.6, 4, 6), cream, s * 5, 50.5, z - 1.4);
    f.bulbPath(pts.slice(1, -1), z - 1.1, 1.2, 0, 33.5);
  }
  // Ornamental quoins at the corners
  for (const s of [-1, 1]) f.box(2.2, H - 31.6, 2.2, cream, s * (W / 2 - 0.6), 31.6, z - 2.2);

  // --- Crest of merlons and corner pinnacles ----------------------------------
  band(f, W + 0.8, H - 1.2, z - 2.5, cream, 1.2, 2);
  const merlonGeo = new THREE.ConeGeometry(0.75, 2.8, 4);
  for (let x = -W / 2 + 1.2; x <= W / 2 - 1.2; x += 2.6) {
    f.box(1.3, 1.8, 0.7, cream, x, H, z - 2.3);
    f.mesh(merlonGeo, cream, x, H + 3.2, z - 2.3, Math.PI / 4);
  }
  for (const s of [-1, 1]) {
    const px = s * (W / 2 - 0.6);
    f.cyl(1.1, 1.3, 10, cream, px, H - 1, z - 2.2, 10);
    f.mesh(new THREE.ConeGeometry(1.4, 7, 8), gold(), px, H + 12.5, z - 2.2);
    f.bulbLine(px, 2, z + 0.6, px, H + 9, z - 1, 1.6);
  }
  f.bulbLine(-W / 2, H + 0.2, z - 1.2, W / 2, H + 0.2, z - 1.2, 1.6);
  flag(f, 0, H + 1.8, z - 3, 16, '#a8322a');

  // Lion of St Mark on a column in front of the corner nearest the walk
  f.cyl(1.2, 1.4, 22, white(), -W / 2 - 5, 0, z + 8, 12);
  f.box(3.2, 1.2, 3.2, white(), -W / 2 - 5, 22, z + 8);
  f.mesh(new THREE.SphereGeometry(1.6, 10, 8), gold(), -W / 2 - 5, 24.6, z + 8);
  f.solid(-W / 2 - 5, z + 8, 3, 3, 0, 26);

  // Gondola landing in front (a dark canal threshold under the arcade)
  f.box(W - 6, 0.2, 5, mat('#2f4f57', { roughness: 0.2, metalness: 0.2 }), 0, 0.05, z - 6);

  f.finish();
}
