import * as THREE from 'three';
import { INDOOR_LOD, ridersMesh, Seat } from '../look/crowd';
import { Frame } from './frame';
import { drape, glow, lit } from './interior';

// Inside the Japanese building: the tea room in its north bay, the way through
// the middle to the hangar behind, and Santos-Dumont's Airship No. 9 hanging in
// it. No picture of any of these rooms is known. J. Stanton's history gives the
// Japanese staff serving tea and the airship's size (a 60 ft envelope over a
// 35 ft gondola, a 3 hp petrol motor); the ship's build follows the well known
// photographs of the No. 9 flying at Paris in 1903. The furnishing is ours.

/** The hangar, in the building's local frame. */
export const HALL = { x: 28, w: 36, z0: 12, z1: -58, h: 36 };
/** Half width of the ground floor, and the z of its front and back walls (z = front of the block). */
const HALF = 36;
const wallsAt = (z: number) => ({ zf: z - 8, zk: z - 36 });

/** The walls of the ground floor and the hangar, as seen from outside too. */
export function teaHouseShell(f: Frame, z: number, panel: THREE.Material, post: THREE.Material, plaster: THREE.Material) {
  const { zf, zk } = wallsAt(z), H1 = 12;
  /** A wall along x at depth zc, pierced by openings [centre, width, height]. */
  const wallX = (x0: number, x1: number, zc: number, h: number, m: THREE.Material, doors: number[][]) => {
    let a = x0;
    for (const [c, w, dh] of [...doors, [x1, 0, 0]]) {
      const b = c - w / 2;
      if (b > a + 0.01) { f.box(b - a, h, 0.5, m, (a + b) / 2, 0, zc); f.solid((a + b) / 2, zc, b - a, 0.8, 0, h); }
      if (w) f.box(w, h - dh, 0.5, m, c, dh, zc);
      a = c + w / 2;
    }
  };
  const doors = [[-24, 9, 7.6], [0, 13, 8], [24, 9, 7.6]];
  wallX(-HALF, HALF, zf - 0.25, H1, panel, doors);
  wallX(-HALF, HALF, zk + 0.25, H1, panel, [[0, 12, 9]]);
  for (const s of [-1, 1]) { f.box(0.5, H1, zf - zk, panel, s * (HALF - 0.25), 0, (zf + zk) / 2); f.solid(s * (HALF - 0.25), (zf + zk) / 2, 0.8, zf - zk, 0, H1); }
  // lattice of posts and rails over the front, clear of the doors
  const open = (x: number, y: number) => doors.some(([c, w, h]) => Math.abs(x - c) < w / 2 + 0.3 && y < h);
  for (let x = -34; x <= 34; x += 4) { const y0 = open(x, 0) ? 8.2 : 0.5; f.box(0.3, H1 - 0.5 - y0, 0.3, post, x, y0, zf + 0.1); }
  for (const y of [3, 7, 10.5]) {
    if (y > 8) { f.box(HALF * 2, 0.3, 0.3, post, 0, y, zf + 0.1); continue; }
    for (const [a, b] of [[-HALF, -28.5], [-19.5, -6.5], [6.5, 19.5], [28.5, HALF]]) f.box(b - a, 0.3, 0.3, post, (a + b) / 2, y, zf + 0.1);
  }
  for (const [c, w, h] of doors) { for (const s of [-1, 1]) f.box(0.5, h, 0.8, post, c + s * (w / 2 + 0.05), 0, zf); f.box(w + 1, 0.5, 0.8, post, c, h, zf); }

  // the passage from the back of the tea house, and the hangar with a wide door in its side
  const { x: hx, w: hw, z0, z1, h: hh } = HALL, xl = hx - hw / 2;
  f.box(0.5, 11, zk - 2, plaster, -7, 0, (zk + 2) / 2); f.solid(-7, (zk + 2) / 2, 0.8, zk - 2, 0, 11);
  f.box(17, 11, 0.5, plaster, 1.5, 0, 2); f.solid(1.5, 2, 17, 0.8, 0, 11);
  f.box(17.5, 0.8, zk - 2, plaster, 1.5, 11, (zk + 2) / 2);
  f.box(4, 11, 0.5, plaster, 8, 0, zk + 0.2); f.solid(8, zk + 0.2, 4.5, 0.8, 0, 11);
  f.box(0.6, hh, 2 - z1 + 1, plaster, xl, 0, (3 + z1) / 2); f.solid(xl, (3 + z1) / 2, 1, 3 - z1, 0, hh);
  f.box(0.6, hh, 1, plaster, xl, 0, 11.5); f.box(0.6, 11, 2.2, plaster, xl, 0, 13); f.solid(xl, 12.6, 1, 3.2, 0, 11);
  f.box(0.6, hh - 9, 8, plaster, xl, 9, 7);
  f.box(0.6, hh, z0 - z1, plaster, xl + hw, 0, (z0 + z1) / 2); f.solid(xl + hw, (z0 + z1) / 2, 1, z0 - z1, 0, hh);
  for (const zz of [z0, z1]) { f.box(hw + 0.6, hh, 0.6, plaster, hx, 0, zz); f.solid(hx, zz, hw, 1, 0, hh); }
}

export function teaHouseInside(f: Frame, z: number) {
  const { zf, zk } = wallsAt(z);
  const za = zf - 0.5, zb = zk + 0.5, zm = (za + zb) / 2, dep = za - zb;
  const cedar = lit('#7a4b2e', 0.28), dark = lit('#3a2117', 0.25), straw = lit('#c9b27a', 0.36), shoji = lit('#fff0cf', 0.62), red = lit('#b03a2a', 0.45);
  const black = lit('#1f1a1c', 0.2), white = lit('#efe9da', 0.4), jade = lit('#6f8f74', 0.35);
  const people: Seat[] = [];

  // ---- The tea room: x -36 to -8 --------------------------------------------------
  const tx0 = -35.5, tx1 = -8.2, tc = (tx0 + tx1) / 2, tw = tx1 - tx0;
  f.box(tw, 0.24, dep, straw, tc, 0, zm);
  for (let x = tx0 + 3; x < tx1; x += 6) f.box(0.2, 0.26, dep, dark, x, 0, zm); // mat edges
  for (let q = zb + 3; q < za; q += 6) f.box(tw, 0.26, 0.12, dark, tc, 0, q);
  f.box(tw, 0.2, dep, cedar, tc, 11.6, zm);
  for (let x = tx0 + 3.4; x < tx1; x += 6.8) f.box(0.5, 0.5, dep, dark, x, 11.1, zm);
  // a paper-screen wall: lit panes in a dark grid
  const screenZ = (x: number, zc: number, w: number, s: number) => {
    f.box(w, 7, 0.1, shoji, x, 0.9, zc);
    f.box(w, 0.9, 0.2, cedar, x, 0, zc); f.box(w, 0.35, 0.3, dark, x, 7.9, zc); f.box(w, 3.4, 0.12, white, x, 8.2, zc);
    for (let k = 0; k <= Math.round(w / 1.5); k++) f.box(k % 3 ? 0.08 : 0.3, 7.2, 0.2, dark, x - w / 2 + (w * k) / Math.round(w / 1.5), 0.8, zc + s * 0.05);
    for (let y = 2.3; y < 7.5; y += 1.4) f.box(w, 0.08, 0.2, dark, x, y, zc + s * 0.05);
  };
  const screenX = (x: number, w: number, zc: number, s: number) => {
    f.box(0.1, 7, w, shoji, x, 0.9, zc);
    f.box(0.2, 0.9, w, cedar, x, 0, zc); f.box(0.3, 0.35, w, dark, x, 7.9, zc); f.box(0.12, 3.4, w, white, x, 8.2, zc);
    const n = Math.round(w / 1.5);
    for (let k = 0; k <= n; k++) f.box(0.2, 7.2, k % 3 ? 0.08 : 0.3, dark, x + s * 0.05, 0.8, zc - w / 2 + (w * k) / n);
    for (let y = 2.3; y < 7.5; y += 1.4) f.box(0.2, 0.08, w, dark, x + s * 0.05, y, zc);
  };
  screenX(tx0 + 0.1, dep, zm, 1);
  screenX(tx1 - 0.1, dep, zm, -1);
  f.solid(-8, zm, 0.8, dep, 0, 12); // the partitions either side of the middle bay
  f.solid(8, zm, 0.8, dep, 0, 12);
  for (const [a, b] of [[tx0, -28.7], [-19.3, tx1]]) screenZ((a + b) / 2, za - 0.05, b - a, -1);
  f.box(9.4, 3.8, 0.12, white, -24, 7.8, za - 0.05);
  screenZ(tc - 5.5, zb + 0.1, tw - 11, 1);
  // the alcove, with a hanging scroll and a branch in a vase
  {
    const ax = tx1 - 5.4;
    f.box(10.8, 11.6, 0.1, jade, ax, 0, zb + 0.06);
    f.box(10.4, 0.7, 2.6, cedar, ax, 0, zb + 1.3);
    f.cyl(0.35, 0.4, 11, dark, ax - 5.2, 0, zb + 2.5, 8);
    f.box(2.6, 6.6, 0.06, lit('#b99b5e', 0.4), ax + 1, 3.2, zb + 0.16);
    f.box(2, 5, 0.08, white, ax + 1, 4.1, zb + 0.18);
    // brushwork: a mountain and the sun
    for (const [dx, dy, w, h] of [[-0.3, 5.2, 1.2, 0.14], [-0.3, 5.45, 0.8, 0.14], [-0.3, 5.7, 0.4, 0.14], [0.45, 4.6, 0.12, 0.9]]) f.box(w, h, 0.1, black, ax + 1 + dx, dy, zb + 0.19);
    f.mesh(new THREE.CircleGeometry(0.3, 14), red, ax + 1.5, 7.6, zb + 0.24);
    f.mesh(new THREE.LatheGeometry([[0.01, 0], [0.5, 0], [0.75, 0.7], [0.6, 1.4], [0.25, 1.9], [0.35, 2.1]].map(([r, y]) => new THREE.Vector2(r, y)), 14), lit('#36597c', 0.35), ax - 2.4, 0.7, zb + 1.3);
    for (const [r, l] of [[0.5, 3.4], [-0.35, 2.6], [0.05, 3.9]]) {
      const b = f.cyl(0.03, 0.07, l, dark, ax - 2.4 - Math.sin(r) * l * 0.5, 2.6 + (Math.cos(r) - 1) * l * 0.5, zb + 1.3, 5);
      b.rotation.z = r;
      for (let k = 1; k < 6; k++) f.sphere(0.16, lit('#e9a9b4', 0.5), ax - 2.4 - Math.sin(r) * l * (0.4 + k * 0.12) + (k % 2 ? 0.14 : -0.14), 2.7 + Math.cos(r) * l * (0.4 + k * 0.12), zb + 1.3, 6);
    }
    f.solid(ax, zb + 1.3, 10.4, 2.8, 0, 6);
  }
  // the tea counter, with its kettle on a brazier, caddies and cups
  {
    const cx = tx0 + 2.8, cz = zb + 8;
    f.box(2.2, 3.1, 11, cedar, cx + 1.6, 0, cz); f.box(2.7, 0.2, 11.5, dark, cx + 1.6, 3.1, cz);
    f.solid(cx, cz, 5.6, 11.5, 0, 6);
    f.cyl(0.7, 0.6, 0.7, black, cx + 1.6, 3.3, cz - 3.4, 12);
    f.sphere(0.62, black, cx + 1.6, 4.4, cz - 3.4, 12); f.cyl(0.18, 0.25, 0.2, black, cx + 1.6, 4.95, cz - 3.4, 8);
    for (let k = 0; k < 4; k++) f.cyl(0.32, 0.32, 0.8, k % 2 ? red : jade, cx + 1.3, 3.3, cz - 1.4 + k * 0.85, 10);
    for (let k = 0; k < 8; k++) f.cyl(0.18, 0.12, 0.26, white, cx + 1.4 + (k % 2) * 0.5, 3.3, cz + 2.6 + k * 0.3, 8);
    for (const y of [4.6, 6.4]) f.box(1, 0.15, 10, dark, tx0 + 0.8, y, cz);
    for (let k = 0; k < 14; k++) f.cyl(0.26, 0.2, 0.5 + (k % 3) * 0.2, [white, jade, red][k % 3], tx0 + 0.8, k < 7 ? 4.75 : 6.55, cz - 4.4 + (k % 7) * 1.45, 9);
    kimono(f, cx - 0.4, 0, cz + 1.6, Math.PI / 2, '#5b6f9c', '#c8803a');
  }
  // tables of visitors
  const tables: [number, number, number][] = [[-27.5, za - 14.5, 2], [-13.2, za - 6, 3], [-13.2, za - 14, 2], [-20, zb + 8, 3], [-32, za - 6, 2]];
  tables.forEach(([x, q, n], t) => {
    f.cyl(1.55, 1.55, 0.16, dark, x, 2.35, q, 16); f.cyl(0.2, 0.75, 2.35, dark, x, 0, q, 8);
    f.solid(x, q, 3.2, 3.2, 0, 5);
    f.sphere(0.36, jade, x, 2.85, q, 9);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + t * 1.3 + 0.5, sx = x + Math.sin(a) * 2.9, sz = q + Math.cos(a) * 2.9;
      f.cyl(0.65, 0.7, 1.5, cedar, sx, 0, sz, 10); f.cyl(0.7, 0.7, 0.15, red, sx, 1.5, sz, 10);
      f.cyl(0.17, 0.11, 0.24, white, x + Math.sin(a) * 1.05, 2.51, q + Math.cos(a) * 1.05, 8);
      if (k < n) people.push({ x: sx, y: 1.65, z: sz, ry: a + Math.PI });
    }
  });
  kimono(f, -17.7, 0, za - 10.5, 1.9, '#a8455a', '#d9b45a', true);
  kimono(f, -27.6, 0, zb + 4.5, 0.9, '#55806f', '#7a2f3a', true);

  // paper lanterns, here and in the middle bay
  const lantern = (x: number, y: number, q: number, r = 0.75) => {
    f.cyl(0.03, 0.03, 11.4 - y - r, dark, x, y + r, q, 4);
    f.mesh(new THREE.LatheGeometry([[0.4, -1], [0.75, -0.8], [0.97, -0.4], [1, 0], [0.97, 0.4], [0.75, 0.8], [0.4, 1]].map(([a, b]) => new THREE.Vector2(a * r, b * r)), 14), lit('#e8703c', 1.1), x, y, q);
    for (const s of [-1, 1]) f.cyl(r * 0.42, r * 0.42, 0.14, dark, x, y + s * r - 0.07, q, 10);
  };
  for (const [x, q] of [[-29.5, za - 10], [-18, za - 5], [-15, zb + 9], [-23, zb + 14], [-24, zb + 4]]) lantern(x, 9.4, q);

  // ---- The middle bay: the way to the airship -------------------------------------
  f.box(15.8, 0.22, dep, cedar, 0, 0, zm);
  f.box(6, 0.26, dep + 9, lit('#7a2a26', 0.32), 0, 0, zm - 4.5);
  f.box(15.8, 0.2, dep, white, 0, 11.6, zm);
  for (const s of [-1, 1]) {
    f.box(0.15, 11.6, dep, lit('#b9a06c', 0.36), s * 7.7, 0, zm);
    f.box(0.3, 3.2, dep, cedar, s * 7.6, 0, zm);
    f.box(0.5, 0.3, dep, dark, s * 7.5, 3.2, zm);
    for (const q of [-9, 0, 9]) {
      f.box(0.6, 11.6, 0.7, dark, s * 7.4, 0, zm + q);
      if (q < 9) aeroplate(f, s * 7.45, zm + q + 4.5, -s, q < 0);
    }
  }
  for (const q of [-8, 1, 10]) lantern(0, 9.8, zm + q, 0.9);
  // the pay desk
  f.box(2.4, 3.4, 5, cedar, 5.6, 0, za - 6); f.box(2.9, 0.2, 5.4, dark, 5.6, 3.4, za - 6);
  f.solid(5.8, za - 6, 3.4, 5.4, 0, 6);
  f.box(0.7, 0.9, 0.9, lit('#b98f3e', 0.35), 5.4, 3.6, za - 7.2); f.cyl(0.35, 0.35, 0.25, red, 5.2, 3.6, za - 5, 10);
  people.push({ x: 6.9, y: 0, z: za - 6, ry: -Math.PI / 2, standing: true });
  // the passage behind
  f.box(16.4, 0.22, zk - 2.2, cedar, 1.5, 0, (zk + 2) / 2);
  f.box(13, 0.26, 6, lit('#7a2a26', 0.32), 3.5, 0, 6.9);
  f.box(16.4, 0.15, zk - 2.2, white, 1.5, 10.8, (zk + 2) / 2);
  f.box(0.1, 10.8, zk - 2.2, straw, -6.7, 0, (zk + 2) / 2); f.box(16.4, 10.8, 0.1, straw, 1.5, 0, 2.3); f.box(4, 10.8, 0.1, straw, 8, 0, zk - 0.1);
  f.sphere(0.6, glow(), 1, 9.6, 7.5, 10);
  f.box(0.1, 1.8, 8, straw, 9.62, 9, 7); f.box(0.1, 10.8, 2.9, straw, 9.62, 0, 12.5); f.box(0.1, 10.8, 0.8, straw, 9.62, 0, 2.6);
  f.box(0.3, 0.5, 8.4, cedar, 9.55, 8.8, 7);
  for (const q of [3, 11]) f.mesh(drape(1.6, 8.8, 3), lit('#7d2430', 0.35), 9.4, 0, q + (q > 7 ? -0.7 : 0.7), -Math.PI / 2);

  hangar(f, people);
  f.add(ridersMesh(people, 1909, INDOOR_LOD), true);
}

/** A framed print on the wall at x, facing sx: a balloon or an airship over a horizon. */
function aeroplate(f: Frame, x: number, z: number, sx: number, ship: boolean) {
  f.box(0.2, 4, 5.4, lit('#8c6a2e', 0.35), x, 5, z);
  f.box(0.26, 3.4, 4.8, lit('#cdbf98', 0.45), x, 5.3, z);
  f.box(0.3, 0.7, 4.8, lit('#8a8060', 0.4), x, 5.3, z);
  const ink = lit('#6b5638', 0.35);
  const b = f.sphere(0.75, ink, x + sx * 0.12, 7.4, z, 12);
  b.scale.set(0.12, ship ? 0.6 : 1.05, ship ? 2.1 : 1);
  f.box(0.3, 0.16, ship ? 1.8 : 0.4, ink, x + sx * 0.02, ship ? 6.45 : 6.1, z);
}

/** A tea-house attendant in kimono and obi; `tray` carries tea. */
function kimono(f: Frame, x: number, y: number, z: number, ry: number, robe: string, sash: string, tray = false) {
  const g = new THREE.Group();
  g.position.set(x, y, z); g.rotation.y = ry;
  const cloth = lit(robe, 0.3), obi = lit(sash, 0.35), skin = lit('#d9a987', 0.3), hair = lit('#17120f', 0.15), pale = lit('#efe9da', 0.35);
  const put = (geo: THREE.BufferGeometry, m: THREE.Material, px = 0, py = 0, pz = 0, rx = 0, rz = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(px, py, pz); o.rotation.set(rx, 0, rz);
    g.add(o);
    return o;
  };
  const lathe = (p: number[][], sz = 0.75, n = 18) => new THREE.LatheGeometry(p.map(([r, h]) => new THREE.Vector2(r, h)), n).scale(1, 1, sz);
  put(lathe([[0.66, 0.08], [0.6, 0.5], [0.56, 1.4], [0.6, 2.2], [0.55, 2.8]]), cloth);
  put(lathe([[0.57, 2.7], [0.58, 3.4]], 0.78), obi);
  put(lathe([[0.55, 3.35], [0.64, 3.9], [0.62, 4.25], [0.36, 4.5], [0.17, 4.62]], 0.68), cloth);
  put(new THREE.BoxGeometry(0.75, 0.8, 0.3), obi, 0, 3.1, -0.5); // the knot behind
  put(lathe([[0.18, 4.5], [0.17, 4.8]], 1, 10), skin);
  put(new THREE.SphereGeometry(0.33, 16, 12), skin, 0, 5.05, 0.02).scale.set(0.86, 1.08, 0.94);
  put(new THREE.SphereGeometry(0.4, 16, 10, 0, Math.PI * 2, 0, 1.75), hair, 0, 5.12, -0.07, -0.4);
  put(new THREE.SphereGeometry(0.21, 12, 8), hair, 0, 5.5, -0.2);
  put(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 5), lit('#c9a04a', 0.4), 0, 5.5, -0.2, 0, 1.3);
  for (const s of [-1, 1]) {
    // collar bands crossing at the breast, wide hanging sleeves, forearms held forward
    put(new THREE.BoxGeometry(0.11, 0.9, 0.06), pale, s * 0.13, 4.1, 0.41, -0.18, s * 0.34);
    const up = put(new THREE.CapsuleGeometry(0.17, 0.75, 4, 10), cloth, s * 0.66, 3.85, 0.1, -0.35, s * 0.2);
    up.scale.z = 1.1;
    put(new THREE.CapsuleGeometry(0.15, 0.6, 4, 10), cloth, s * 0.62, 3.42, 0.5, -1.4, -s * 0.25);
    put(new THREE.BoxGeometry(0.12, 1.15, 0.7), cloth, s * 0.64, 2.95, 0.5);
    put(new THREE.SphereGeometry(0.11, 8, 6), skin, s * 0.5, 3.45, 1);
  }
  if (tray) {
    put(new THREE.CylinderGeometry(0.62, 0.55, 0.08, 16), hair, 0, 3.52, 1.15);
    put(new THREE.SphereGeometry(0.2, 10, 7), lit('#6f8f74', 0.35), 0, 3.72, 1.1);
    for (const s of [-1, 1]) put(new THREE.CylinderGeometry(0.11, 0.08, 0.16, 8), pale, s * 0.35, 3.64, 1.25);
  }
  // bake the figure into the room, so that it costs no extra draws
  g.updateMatrixWorld(true);
  for (const o of g.children as THREE.Mesh[]) f.mesh(o.geometry.applyMatrix4(o.matrixWorld), o.material as THREE.Material);
  f.solid(x, z, 1.4, 1.4, y, y + 6);
}

function hangar(f: Frame, people: Seat[]) {
  const { x: hx, w: hw, z0, z1, h: hh } = HALL, len = z0 - z1, zc = (z0 + z1) / 2;
  const boards = lit('#8d6f4b', 0.22), wall = lit('#cbbb95', 0.3), timber = lit('#5e4229', 0.24), sky = lit('#e6eef0', 0.95), steel = lit('#45484c', 0.2, { metalness: 0.5, roughness: 0.45 });
  const silk = lit('#dcb765', 0.36, { roughness: 0.5 }), seam = lit('#a98540', 0.3), cane = lit('#b98d50', 0.32), brass = lit('#c39a45', 0.35, { metalness: 0.5, roughness: 0.35 });
  f.box(hw, 0.2, len, boards, hx, 0, zc);
  for (let q = z1 + 3; q < z0; q += 3) f.box(hw, 0.21, 0.08, timber, hx, 0, q);
  for (const s of [-1, 1]) {
    const x = hx + s * (hw / 2 - 0.36);
    if (s > 0) f.box(0.1, 22, len - 0.7, wall, x, 0, zc);
    else { f.box(0.1, 22, 3 - z1, wall, x, 0, (3 + z1) / 2); f.box(0.1, 13, 8.7, wall, x, 9, 7.3); }
    f.box(0.1, hh - 28, len, wall, x, 28, zc);
    f.box(0.1, 6, len, sky, x, 22, zc); // clerestory lights
    for (let q = z1 + 5; q < z0; q += 5) f.box(0.35, 6, 0.3, timber, x - s * 0.1, 22, q);
    for (const y of [21.8, 24.9, 28]) f.box(0.4, 0.3, len, timber, x - s * 0.1, y, zc);
    f.box(0.4, 0.5, 2.6 - z1, timber, x - s * 0.1, 3.4, (2.6 + z1) / 2);
  }
  for (const [q, s] of [[z0 - 0.36, -1], [z1 + 0.36, 1]]) { f.box(hw, hh, 0.1, wall, hx, 0, q); f.box(hw, 0.4, 0.4, timber, hx, 21.8, q + s * 0.1); }
  f.box(hw, 0.2, len, boards, hx, hh - 0.6, zc);
  // a bulkhead boxes in the tea house's eaves, which run into this corner
  f.box(hw, hh - 21.6, 0.3, wall, hx, 21.6, 8.5); f.box(hw, 0.3, 3.4, timber, hx, 21.5, 10.2);
  // roof trusses, with the lamps on them
  for (let q = z1 + 7; q < 8; q += 9.2) {
    f.box(hw, 0.7, 0.5, timber, hx, 33, q);
    for (const s of [-1, 1]) {
      if (s > 0 || q < 2) f.box(0.7, 33, 0.7, timber, hx + s * (hw / 2 - 0.7), 0, q);
      const k = f.box(0.4, 7, 0.4, timber, hx + s * (hw / 2 - 3), 27.4, q);
      k.rotation.z = -s * 0.8;
      f.cyl(0.04, 0.04, 4, steel, hx + s * 12.5, 29, q, 4);
      f.cyl(0.3, 1.1, 0.7, steel, hx + s * 12.5, 28.6, q, 12); f.sphere(0.5, glow(), hx + s * 12.5, 28.4, q, 10);
    }
  }

  // --- The airship. The nose points at the door end ---------------------------------
  const cy = 22.5, L = 60, R = 8.4, za = zc; // envelope centre
  const prof = (t: number) => R * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.86)), 0.62); // t from the nose
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 36; i++) {
    const t = 0.5 - 0.5 * Math.cos((Math.PI * i) / 36); // closer together at the ends, which are round
    pts.push(new THREE.Vector2(i % 36 ? prof(t) : 0.01, L / 2 - L * t));
  }
  pts.reverse();
  f.mesh(new THREE.LatheGeometry(pts, 40).rotateX(Math.PI / 2), silk, hx, cy, za);
  for (let i = 3; i < 34; i += 3) f.mesh(new THREE.TorusGeometry(prof(i / 36) + 0.02, 0.05, 4, 40), seam, hx, cy, za + L / 2 - (L * i) / 36);
  // the keel: a triangular lattice of 35 ft, slung on piano wire
  const kl = 35, k0 = za - kl / 2, kTop = 10.6, kBot = 8.2;
  const rod = (a: number[], b: number[], r: number, m: THREE.Material) => {
    const p = new THREE.Vector3(...(a as [number, number, number])), q = new THREE.Vector3(...(b as [number, number, number]));
    const o = f.mesh(new THREE.CylinderGeometry(r, r, p.distanceTo(q), 5, 1), m);
    o.position.copy(p).add(q).multiplyScalar(0.5);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize());
  };
  const taper = (t: number) => Math.min(1, Math.min(t, 1 - t) * 4.5 + 0.12);
  const sec = (t: number) => {
    const w = taper(t), q = k0 + kl * t;
    return [[hx - 1.5 * w, kTop, q], [hx + 1.5 * w, kTop, q], [hx, kTop - (kTop - kBot) * w, q]];
  };
  const N = 14;
  for (let i = 0; i < N; i++) {
    const a = sec(i / N), b = sec((i + 1) / N);
    for (let c = 0; c < 3; c++) { rod(a[c], b[c], 0.1, cane); rod(a[c], a[(c + 1) % 3], 0.06, cane); rod(a[c], b[(c + 1) % 3], 0.035, steel); }
    if (i % 2 === 0 || i === N - 1) for (const s of [-1, 1]) {
      const q = k0 + (kl * i) / N, qe = za + (q - za) * 1.35, t = (za + L / 2 - qe) / L;
      const re = prof(Math.min(0.97, Math.max(0.03, t)));
      rod([hx + s * 1.5 * taper(i / N), kTop, q], [hx + s * re * 0.8, cy - re * 0.6, qe], 0.03, steel);
    }
  }
  // the wicker basket, the motor behind it, petrol tank, shaft and propeller; the rudder at the tail
  const zbk = za + 5;
  f.cyl(1.15, 0.95, 2.7, lit('#a8793f', 0.32), hx, kBot - 1.3, zbk, 16);
  for (const y of [0, 0.9, 1.8, 2.6]) f.mesh(new THREE.TorusGeometry(1.0 + y * 0.07, 0.09, 5, 18).rotateX(Math.PI / 2), timber, hx, kBot - 1.2 + y, zbk);
  f.box(1, 1.1, 1.9, steel, hx, kBot + 0.7, za - 1);
  for (const s of [-1, 1]) { f.cyl(0.3, 0.3, 0.9, steel, hx + s * 0.35, kBot + 1.8, za - 1, 8); f.mesh(new THREE.TorusGeometry(0.75, 0.12, 6, 18), steel, hx, kBot + 1.2, za - 2.2); }
  f.mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.2, 12).rotateX(Math.PI / 2), brass, hx, kTop + 0.7, za + 1.4);
  rod([hx, kBot + 1.3, za - 2], [hx, kBot + 1.5, k0 - 1], 0.09, steel);
  for (const s of [-1, 1]) { const b = f.box(0.7, 3.9, 0.12, cane, hx, kBot + 1.5 + (s > 0 ? 0 : -3.9), k0 - 1); b.rotation.y = s * 0.45; }
  const rz = za - L / 2 + 4;
  rod([hx, 14.2, rz], [hx, 20.5, rz], 0.09, cane);
  f.box(0.12, 5.6, 6, lit('#e2cf9d', 0.38), hx, 14.6, rz - 3);
  for (const y of [14.5, 20.1]) f.box(0.2, 0.2, 6.2, cane, hx, y, rz - 3);
  rod([hx, kTop, k0], [hx, 14.4, rz], 0.06, cane);
  // slings from the trusses, and the guide rope coiled below
  for (const q of [-20, -7, 7, 20]) for (const s of [-1, 1]) rod([hx + s * 6, 33, za + q], [hx + s * 2.2, cy + prof(0.5 - q / L) * 0.94, za + q], 0.05, steel);
  for (let k = 0; k < 4; k++) f.mesh(new THREE.TorusGeometry(1.4 - k * 0.08, 0.13, 5, 20).rotateX(Math.PI / 2), cane, hx, 0.2 + k * 0.24, za + 10);

  // the rail round it, the guide inside and visitors along it
  const rx = 7, r0 = za - 24, r1 = za + 21;
  for (const s of [-1, 1]) {
    f.box(0.16, 0.16, r1 - r0, brass, hx + s * rx, 3.1, (r0 + r1) / 2); f.box(0.1, 0.1, r1 - r0, brass, hx + s * rx, 1.6, (r0 + r1) / 2);
    f.solid(hx + s * rx, (r0 + r1) / 2, 0.5, r1 - r0, 0, 5);
    const q = s < 0 ? r0 : r1;
    f.box(rx * 2, 0.16, 0.16, brass, hx, 3.1, q); f.box(rx * 2, 0.1, 0.1, brass, hx, 1.6, q);
    f.solid(hx, q, rx * 2, 0.5, 0, 5);
    for (let p = r0; p <= r1 + 0.1; p += (r1 - r0) / 9) { f.cyl(0.09, 0.12, 3.2, brass, hx + s * rx, 0, p, 6); f.sphere(0.17, brass, hx + s * rx, 3.3, p, 6); }
  }
  people.push({ x: hx - 3.5, y: 0, z: za + 13, ry: -0.9, standing: true, sex: 'man', suit: '#2c3550' });
  for (const [dx, q, ry] of [[-1, 12, 1], [-1, 9.4, 1.2], [-1, -2, 1.5], [-1, -4.6, 1.7], [-1, -15, 1.3], [1, 6, -1.6], [1, 3.5, -1.4], [1, -9, -1.7], [1, 15, -2]]) {
    people.push({ x: hx + dx * (rx + 2.2), y: 0, z: za + q, ry, standing: true });
    f.solid(hx + dx * (rx + 2.2), za + q, 1.4, 1.4, 0, 6);
  }
}
