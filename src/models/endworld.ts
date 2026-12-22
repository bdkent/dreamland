import * as THREE from 'three';
import { ridersMesh } from '../look/crowd';
import { BuildCtx, mat } from '../kit';
import { Block } from '../siteplan';
import { Frame } from './frame';
import { later } from '../look/idle';
import { band, body, bulbRect, facingFor, trim, white, roofscape, dressWall } from './common';
import { sign } from './eastside';
import { glow as lampGlass } from './interior';
import { closedCurtain } from './lobby';
import { figure, reliefText, roundArch, statue } from './ornament';

// End of the World, on the west walk.
//
// From "Entrance to 'End of the World,' Dreamland" (3c12924, c.1906) and the
// souvenir book plate p.69: a long front painted all over with storm clouds
// and flames. Toward the south end a great round arch framed in heaped
// billows of cloud, with a colossal angel lying along its crown, wings spread
// and trumpet raised; through it, Dante's "human forest" of pale writhing
// trunks under dark foliage. A carved band of falling figures runs down from
// the arch. Toward the north end a lower grotto arch fringed with rock, and
// above it a big panel of night sky (moon and stars) in a heavy carved frame
// with winged cherub heads at top and bottom; a plain door with a transom
// beside it. Another small arch and panel at the far south end. A deep
// moulded cornice on modillions crowns the whole front.

export function buildEndOfWorld(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = b.h, z = D / 2;
  shell(f, H - 2, mat('#d9d0bd'), mat('#9b917f'));
  const staff = white();
  const cloud = mat('#e3dccd', { roughness: 0.95 });
  const rock = mat('#c9bfab', { roughness: 1, flatShading: true });
  // Facade face east, so local -x is south: the big arch sits south of centre.
  const big = { x: -W * 0.16, w: 26, h: 31 };
  const grotto = { x: W * 0.2, w: 19, h: 21 };
  const far = { x: -W / 2 + 10, w: 10, h: 15 };
  const arches = [big, grotto, far];
  const s = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(W / 2, H), new THREE.Vector2(-W / 2, H)]);
  for (const a of arches) s.holes.push(new THREE.Path(roundArch(a.w, a.h, a.x, 0)));
  const geo = new THREE.ExtrudeGeometry(s, { depth: 2, bevelEnabled: false, curveSegments: 16 });
  geo.translate(0, 0, -2);
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + W / 2) / W, pos.getY(i) / H);
  f.mesh(geo, new THREE.MeshStandardMaterial({ map: stormMural(), roughness: 0.95 }), 0, 0, z);

  // Cornice on modillions, frieze band, pilaster at the north end
  band(f, W + 2, H - 4.4, z, trim(), 1.2, 1.6);
  for (let x = -W / 2 + 1; x < W / 2; x += 2.2) f.box(0.8, 1.2, 2.2, trim(), x, H - 3.2, z + 1);
  band(f, W + 3, H - 2, z, trim(), 2, 3.4);
  f.box(W + 3.4, 0.6, 3.8, trim(), 0, H, z + 1.7);
  f.bulbLine(-W / 2, H + 0.8, z + 3.6, W / 2, H + 0.8, z + 3.6, 1.6);
  f.box(4, H - 4.4, 1.4, trim(), W / 2 - 2, 0, z + 0.5);
  // plinth, broken at the arches
  {
    let a0 = -W / 2;
    for (const a of [...arches].sort((p, q) => p.x - q.x)) { f.box(a.x - a.w / 2 - a0, 3, 1.2, mat('#cfc6b3'), (a.x - a.w / 2 + a0) / 2, 0, z + 0.4); a0 = a.x + a.w / 2; }
    f.box(W / 2 - a0, 3, 1.2, mat('#cfc6b3'), (W / 2 + a0) / 2, 0, z + 0.4);
  }

  // Openings. The great arch and the grotto lead through short vestibules into
  // the two halls; the far south arch is a lamplit recess with its curtain drawn.
  const holes: [number, number][] = [];
  for (const a of arches) {
    for (const sx of [-1, 1]) {
      f.box(0.6, a.h - a.w / 2, 7, mat('#4d4840'), a.x + sx * (a.w / 2 - 0.3), 0, z - 5.5);
      f.solid(a.x + sx * (a.w / 2 - 0.3), z - 5.5, 0.6, 7, 0, a.h);
    }
    f.box(a.w, 0.3, 7, mat('#4a443c'), a.x, 0, z - 5.5);
    if (a === far) {
      f.box(a.w + 2, a.h + 2, 0.5, mat('#24221e'), a.x, 0, z - 9);
      f.solid(a.x, z - 9, a.w, 1, 0, a.h);
      closedCurtain(f, a.x, 0.3, z - 8.2, a.w - 1.2, a.h - 0.4, '#7d2430');
      f.cyl(0.05, 0.05, 2.4, mat('#4d4840'), a.x, a.h - 3, z - 5, 5);
      f.sphere(0.6, lampGlass(), a.x, a.h - 3.4, z - 5, 12);
    } else holes.push([a.x - a.w / 2, a.x + a.w / 2]);
  }
  // the facade's collider, broken at the two open arches
  let x0 = -W / 2;
  for (const [h0, h1] of [...holes].sort((p, q) => p[0] - q[0])) { f.solid((x0 + h0) / 2, z - 1, h0 - x0, 2, 0, H + 4); x0 = h1; }
  f.solid((x0 + W / 2) / 2, z - 1, W / 2 - x0, 2, 0, H + 4);
  // the halls inside, on a frame of their own drawn only from near by
  const inner = Frame.forBlock(ctx, b, facingFor(b));
  const halls = endHalls(inner, H, z - 9, big, grotto);

  // --- The great arch: cloud billows, human forest, the angel ------------------
  const ring = (a: { x: number; w: number; h: number }, r0: number, r1: number, m: THREE.Material, n: number, out: number) => {
    const pts = roundArch(a.w + out * 2, a.h + out, a.x, 0, n).slice(1, -1);
    pts.forEach((p, i) => {
      const r = r0 + ((i * 7919) % 13) / 12 * (r1 - r0);
      const g = m === rock ? new THREE.IcosahedronGeometry(r, 1) : new THREE.SphereGeometry(r, 9, 7);
      const msh = f.mesh(g, m, p.x, p.y, z + 0.6 + ((i * 31) % 5) * 0.2);
      msh.rotation.set(i, i * 2, 0);
      if (m === cloud) msh.scale.set(1.15, 0.85, 0.7);
    });
  };
  ring(big, 1.5, 2.6, cloud, 26, 2.2);
  ring(big, 1.1, 1.9, cloud, 34, 4.6);
  f.bulbPath(roundArch(big.w, big.h, big.x, 0).slice(1, -1), z + 2.6, 1.3);
  // the human forest: pale twisted trunks under a dark canopy
  for (let i = 0; i < 9; i++) {
    if (i >= 3 && i <= 5) continue; // leave the way in clear
    const tx = big.x - big.w / 2 + 2 + (i * (big.w - 4)) / 8;
    const th = big.h - 6 - (i % 3) * 2;
    const trunk = new THREE.CylinderGeometry(0.55, 1.0, th, 7, 6);
    const p = trunk.attributes.position;
    for (let k = 0; k < p.count; k++) { const y = p.getY(k); p.setX(k, p.getX(k) + Math.sin(y * 0.45 + i) * 0.5); p.setZ(k, p.getZ(k) + Math.cos(y * 0.35 + i * 2) * 0.4); }
    trunk.computeVertexNormals();
    f.mesh(trunk, mat('#bdb3a2'), tx, th / 2, z - 2.5 - (i % 3) * 1.8);
    for (let k = 0; k < 3; k++) f.sphere(2.4 + (k % 2), mat('#3b4033'), tx + (k - 1) * 1.8, th + 0.5 + (k % 2) * 1.2, z - 3 - (i % 3) * 1.8, 7).scale.set(1.3, 0.8, 1);
  }
  // a carved band of falling figures running down from the crown to the right (3c12924)
  for (let k = 0; k < 9; k++) {
    const t = k / 8;
    const x = big.x + big.w / 2 + 3 + t * 9, y = big.h + 4 - t * 24;
    const fig = f.mesh(statue(3.4), staff, x, y, z + 0.6);
    fig.rotation.z = 0.9 + (k % 3) * 0.6;
    f.sphere(1.3, cloud, x + 1.2, y - 1, z + 0.4, 7);
  }
  // the angel lying along the crown, wings spread, trumpet to her lips
  const ay = big.h + 3.6;
  const angel = f.mesh(statue(11, 'none', 'raised'), staff, big.x - 3, ay, z + 2.2);
  angel.rotation.set(0, 0, 1.15);
  f.mesh(new THREE.ConeGeometry(0.55, 6, 8, 1, true), mat('#d9c48a', { metalness: 0.5, roughness: 0.4 }), big.x - 9.8, ay + 6.8, z + 2.6).rotation.z = 1.9;
  // the wings fan out far past the arch, as in "The West Walk and Hippodrome" (3b47618, 1908)
  for (const sd of [-1, 1]) wing(f, staff, big.x - 1 + sd * 0.8, ay + 4.5, z + 1.4, sd, 1.9);
  f.bulbLine(big.x - 14, ay + 1, z + 3.4, big.x + 12, ay + 1, z + 3.4, 1.4);

  // --- The grotto arch with the night-sky panel over it -------------------------
  ring(grotto, 0.9, 1.7, rock, 24, 1.6);
  for (let i = 0; i < 8; i++) { // stalactites fringing the opening
    const t = (i + 0.5) / 8, a = Math.PI - t * Math.PI;
    const r = grotto.w / 2 - 0.6;
    f.mesh(new THREE.ConeGeometry(0.5, 2.6 + (i % 3), 5), rock, grotto.x + Math.cos(a) * r, grotto.h - grotto.w / 2 + Math.sin(a) * r - 1.2, z - 0.4).rotation.x = Math.PI;
  }
  f.bulbPath(roundArch(grotto.w, grotto.h, grotto.x, 0).slice(1, -1), z + 2, 1.3);
  const px = grotto.x, py = grotto.h + 4.5, pw = 26, ph = 16;
  skyPanel(f, px, py, pw, ph, z, cloud, staff);
  // a pale statue in the grotto mouth, as in the photograph
  f.mesh(statue(7), staff, grotto.x - grotto.w / 2 + 2.2, 0, z - 1);
  // door with a transom, and its cornice
  const dx = grotto.x + grotto.w / 2 + 8;
  f.box(6.4, 9.6, 0.6, trim(), dx, 0, z + 0.2);
  f.box(5.4, 7, 0.4, mat('#ece6d8'), dx, 0, z + 0.5);
  f.box(5.4, 1.6, 0.4, mat('#3a3d42'), dx, 7.4, z + 0.5);
  f.box(8, 0.8, 1.6, trim(), dx, 9.6, z + 0.6);

  // --- The small arch and panel at the far south end ----------------------------
  ring(far, 0.7, 1.2, cloud, 16, 1.2);
  skyPanel(f, far.x, far.h + 3.5, 12, 12, z, cloud, staff);
  f.bulbPath(roundArch(far.w, far.h, far.x, 0).slice(1, -1), z + 1.6, 1.3);

  // the show's name over the great arch, in raised letters on the frieze
  f.mesh(reliefText('THE END OF THE WORLD', 2.4, 0.3, { maxWidth: W * 0.5 }), mat('#5b5244'), 0, H - 4, z + 0.8);
  sign(f, 'ACCORDING TO THE DREAM OF DANTE', 18, 1.4, big.x, big.h - big.w / 2 + 0.6, z - 8.4, { bg: '#2b2620', fg: '#e8d9b0', font: 'bold 60px Georgia, serif' });
  f.finish();
  inner.finishHiddenBeyond(260);
  return halls;
}

/** Outer walls and roof, hollow inside (replaces the solid body). */
function shell(f: Frame, h: number, wall: THREE.Material, roof: THREE.Material) {
  const { W, D } = f;
  f.box(W, h, 1, wall, 0, 0, -D / 2 + 0.5);
  f.solid(0, -D / 2 + 0.5, W, 1, 0, h + 4);
  for (const sx of [-1, 1]) {
    f.box(1, h, D - 2, wall, sx * (W / 2 - 0.5), 0, -1);
    f.solid(sx * (W / 2 - 0.5), -1, 1, D - 2, 0, h + 4);
  }
  f.box(W + 1, 0.6, D + 1, roof, 0, h, 0);
  roofscape(f, W + 1, D - 5, h + 0.6, 0, -3);
  for (const s of [-1, 1]) dressWall(f, (s * W) / 2, -D / 2, (s * W) / 2, D / 2 - 6, s, 0, h);
}

type Arch = { x: number; w: number; h: number };
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/**
 * The two show halls, an interpretation of the written accounts (no interior
 * photographs are known). Each held about 1,200: the first, entered through the
 * great arch, staged the Last Judgment on a rocky set with a chorus, Gabriel's
 * trumpet, lightning, the dead rising and the wicked sliding down chutes into a
 * lake of fire. The audience then went through to the second hall for
 * Purgatory and Jacob's Ladder, angels with golden harps, and left by the grotto.
 */
function endHalls(f: Frame, H: number, zf: number, big: Arch, grotto: Arch) {
  const { W, D } = f;
  const CH = H - 3; // ceiling
  const zb = -D / 2 + 1; // inside face of the back wall
  const dark = mat('#2b2724', { roughness: 1 });
  const ceil = mat('#1c1a19', { roughness: 1 });
  const floorM = mat('#4a3a2c', { roughness: 0.9 });
  const gilt = mat('#b8913f', { metalness: 0.55, roughness: 0.45 });
  const drape = mat('#6e1a1c', { roughness: 0.9 });
  const benchM = mat('#5a4030', { roughness: 0.85 });
  // ceiling, floor and the inner front wall (the back of the auditorium)
  f.box(W - 2, 0.3, zf - zb, ceil, 0, CH, (zf + zb) / 2);
  f.box(W - 2, 0.12, zf - zb, floorM, 0, 0, (zf + zb) / 2);
  const doors = [big, grotto].map((a) => ({ x0: a.x - a.w / 2, x1: a.x + a.w / 2, h: a.h - a.w / 2 }));
  let x0 = -W / 2 + 1;
  for (const d of [...doors].sort((p, q) => p.x0 - q.x0)) {
    f.box(d.x0 - x0, CH, 1, dark, (x0 + d.x0) / 2, 0, zf - 0.5);
    f.solid((x0 + d.x0) / 2, zf - 0.5, d.x0 - x0, 1, 0, CH);
    f.box(d.x1 - d.x0, CH - d.h, 1, dark, (d.x0 + d.x1) / 2, d.h, zf - 0.5);
    x0 = d.x1;
  }
  f.box(W / 2 - 1 - x0, CH, 1, dark, (x0 + W / 2 - 1) / 2, 0, zf - 0.5);
  f.solid((x0 + W / 2 - 1) / 2, zf - 0.5, W / 2 - 1 - x0, 1, 0, CH);
  // dark lining on the side and back walls
  f.box(W - 2, CH, 0.2, dark, 0, 0, zb + 0.1);
  for (const sx of [-1, 1]) f.box(0.2, CH, zf - zb, dark, sx * (W / 2 - 1.1), 0, (zf + zb) / 2);

  // the dividing wall, with a door between the two cross aisles
  const aisle0 = zf - 8; // the cross aisle runs from here to the inner front wall
  const dz0 = aisle0 + 0.5, dz1 = zf - 1.5, dh = 11;
  f.box(1, CH, dz0 - zb, dark, 0, 0, (dz0 + zb) / 2);
  f.solid(0, (dz0 + zb) / 2, 1, dz0 - zb, 0, CH);
  f.box(1, CH, zf - 1 - dz1, dark, 0, 0, (zf - 1 + dz1) / 2);
  f.solid(0, (zf - 1 + dz1) / 2, 1, zf - 1 - dz1, 0, CH);
  f.box(1, CH - dh, dz1 - dz0, dark, 0, dh, (dz0 + dz1) / 2);
  for (const sx of [-1, 1]) {
    f.box(0.4, dh + 1, 0.6, gilt, sx * 0.7, 0, dz0 - 0.2);
    f.box(0.4, dh + 1, 0.6, gilt, sx * 0.7, 0, dz1 + 0.2);
    f.box(0.4, 0.8, dz1 - dz0 + 1, gilt, sx * 0.7, dh, (dz0 + dz1) / 2);
  }
  for (const sx of [-1, 1]) {
    sign(f, sx < 0 ? 'TO PURGATORY' : 'FROM THE LAST JUDGMENT', 6, 0.9, sx * 0.62, dh + 1.2, (dz0 + dz1) / 2, { bg: '#2b2620', fg: '#e8d9b0', font: 'bold 60px Georgia, serif' })
      .rotation.y = sx * Math.PI / 2;
  }

  // seats: two blocks of benches in each hall, facing the stage, with audience
  const stageZ = -8; // front of the stage
  const seatZ0 = aisle0 - 1, seatZ1 = stageZ + 12;
  const folk = ['#3b3a40', '#5a4a3c', '#6d6458', '#2f3a4a', '#7a3b34', '#8b8070'].map((c) => mat(c));
  const hats = mat('#d8c9a0');
  for (const sx of [-1, 1]) {
    const hx0 = sx < 0 ? -W / 2 + 1 : 0.5, hx1 = sx < 0 ? -0.5 : W / 2 - 1;
    const c = (hx0 + hx1) / 2;
    for (const [b0, b1] of [[hx0 + 4, c - 2.5], [c + 2.5, hx1 - 4]]) {
      for (let zz = seatZ0; zz > seatZ1; zz -= 2.8) {
        f.box(b1 - b0, 1.5, 1.3, benchM, (b0 + b1) / 2, 0, zz);
        f.box(b1 - b0, 1.6, 0.25, benchM, (b0 + b1) / 2, 1.5, zz + 0.55);
        const seats = [];
        for (let x = b0 + 1; x < b1 - 0.5; x += 2) {
          if (rnd() < 0.45) continue;
          seats.push({ x, y: 1.5, z: zz + 0.25, ry: Math.PI, scale: 0.92 });
        }
        if (seats.length) f.add(ridersMesh(seats, Math.floor(zz * 7 + b0)), true);
      }
      f.solid((b0 + b1) / 2, (seatZ0 + seatZ1) / 2 + 1, b1 - b0, seatZ0 - seatZ1 + 1.5, 0, 6);
    }
    // gas lamps along the side walls, turned low for the show
    for (let zz = seatZ0; zz > stageZ; zz -= 10) {
      const wx = sx < 0 ? hx0 + 0.6 : hx1 - 0.6;
      f.mesh(new THREE.SphereGeometry(0.5, 8, 6), mat('#ffcf8a', { emissive: '#ffb050', emissiveIntensity: 0.9 }), wx, 12, zz);
    }
  }

  // stages: proscenium, floor and the set for each show
  const stageH = 4;
  const updates: ((t: number) => void)[] = [];
  for (const sx of [-1, 1]) {
    const hx0 = sx < 0 ? -W / 2 + 1 : 0.5, hx1 = sx < 0 ? -0.5 : W / 2 - 1;
    const hw = hx1 - hx0, c = (hx0 + hx1) / 2;
    const ow = hw - 18, oh = 30; // opening
    f.box(hw, stageH, stageZ - zb, mat('#3c2e24'), c, 0, (stageZ + zb) / 2);
    f.box(hw - 2, 0.3, 1.2, gilt, c, stageH - 0.3, stageZ + 0.5);
    f.solid(c, (stageZ + zb) / 2, hw, stageZ - zb, 0, stageH + 30);
    // proscenium wall and gilt frame
    for (const side of [-1, 1]) {
      const pw = (hw - ow) / 2;
      f.box(pw, CH, 1.2, dark, c + side * (ow / 2 + pw / 2), 0, stageZ - 1.2);
      f.box(1.4, oh + 1.4, 1.6, gilt, c + side * (ow / 2 + 0.7), stageH, stageZ - 0.8);
      // drawn-back curtains
      const cur = f.mesh(new THREE.CylinderGeometry(1.6, 2.6, oh, 10, 1, false, 0, Math.PI), drape, c + side * (ow / 2 - 1.8), stageH + oh / 2, stageZ - 2);
      cur.rotation.y = side < 0 ? Math.PI : 0;
    }
    f.box(ow, CH - stageH - oh, 1.2, dark, c, stageH + oh, stageZ - 1.2);
    f.box(ow + 2.8, 1.4, 1.6, gilt, c, stageH + oh, stageZ - 0.8);
    f.box(ow, 3.5, 0.6, drape, c, stageH + oh - 3.5, stageZ - 2.2); // valance
    sign(f, sx < 0 ? 'THE LAST JUDGMENT' : "PURGATORY \u00b7 JACOB'S LADDER", 22, 2, c, stageH + oh + 2, stageZ - 0.4, { bg: '#2b2620', fg: '#e8c870', font: 'bold 70px Georgia, serif' });
    const set = { c, w: ow, z0: stageZ - 3, z1: zb + 1, y: stageH, h: oh };
    updates.push(sx < 0 ? lastJudgment(f, set) : jacobsLadder(f, set));
  }
  let t = 0;
  return { update(dt: number) { t += dt; for (const u of updates) u(t); } };
}

type Set = { c: number; w: number; z0: number; z1: number; y: number; h: number };

/** Glowing material whose brightness can be changed (kept out of the merge). */
function glow(color: string, k: number, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.9, ...opts });
}

function backdrop(f: Frame, s: Set, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void, k: number) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  paint(c.getContext('2d')!, 512, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: k, roughness: 1 });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(s.w + 10, s.h + 6), m);
  p.position.set(s.c, s.y + (s.h + 6) / 2, s.z1 + 0.3);
  f.add(p, true);
  return m;
}

function lastJudgment(f: Frame, s: Set) {
  const rock = mat('#3d3833', { roughness: 1, flatShading: true });
  const sky = backdrop(f, s, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#1b1626'); gr.addColorStop(0.6, '#3a2633'); gr.addColorStop(1, '#7a2c1a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(${90 + rnd() * 40},${70 + rnd() * 30},${90 + rnd() * 30},0.35)`;
      g.beginPath(); g.ellipse(rnd() * w, rnd() * h * 0.6, 40 + rnd() * 60, 12 + rnd() * 16, 0, 0, Math.PI * 2); g.fill();
    }
  }, 0.45);
  const midZ = (s.z0 + s.z1) / 2;
  // the rocky mountain, heaped up toward the back
  const heap = (x: number, z: number, r: number, y: number) => {
    const m = f.mesh(new THREE.IcosahedronGeometry(r, 1), rock, x, y, z);
    m.scale.y = 0.7; m.rotation.set(rnd() * 3, rnd() * 3, 0);
  };
  for (let i = 0; i < 26; i++) {
    const u = rnd(), a = (rnd() - 0.5) * 2;
    heap(s.c + a * s.w * 0.38 * (1 - u * 0.6), s.z1 + 6 + rnd() * 14, 4 + rnd() * 3, s.y + u * 14);
  }
  heap(s.c, s.z1 + 9, 5, s.y + 17);
  // the chorus of the hundred, ranked on the rocks (robes of grey and white)
  const robes = [mat('#8d8a85'), mat('#b9b4aa'), mat('#6f6a63')];
  for (let i = 0; i < 44; i++) {
    const tier = i % 4, k = Math.floor(i / 4);
    const x = s.c - s.w * 0.36 + (k / 10) * s.w * 0.72 + (tier % 2) * 1.2;
    const fg = f.mesh(statue(5, 'none', rnd() < 0.3 ? 'raised' : 'rest'), robes[i % 3], x, s.y + tier * 3.2, s.z1 + 22 - tier * 3);
    fg.rotation.y = 0;
  }
  // Gabriel on the summit, wings up, trumpet raised
  const gy = s.y + 21;
  f.mesh(statue(8, 'none', 'raised'), glow('#f1ead8', 0.5), s.c, gy, s.z1 + 9);
  for (const sd of [-1, 1]) wing(f, glow('#f1ead8', 0.4), s.c + sd * 0.6, gy + 5, s.z1 + 8.6, sd, 0.6);
  f.mesh(new THREE.ConeGeometry(0.35, 4.5, 8, 1, true), mat('#d9c48a', { metalness: 0.6, roughness: 0.35 }), s.c + 1.8, gy + 9, s.z1 + 9.4).rotation.z = -0.9;
  // graves at the front left, the dead rising out of them
  const bone = mat('#e6e0cf');
  const slab = mat('#77736b');
  for (let i = 0; i < 5; i++) {
    const x = s.c - s.w * 0.4 + i * 4.2, z = s.z0 - 4 - (i % 2) * 3;
    f.box(2.2, 3, 0.5, slab, x, s.y, z - 1.4).rotation.x = -0.2;
    f.box(2.4, 0.4, 5, mat('#2a2622'), x, s.y, z + 1);
    const sk = f.mesh(statue(4.6, 'none', i % 2 ? 'raised' : 'rest'), bone, x, s.y - 1.2 + (i % 3) * 0.6, z + 1);
    sk.rotation.x = -0.15;
  }
  // the lake of fire at the front right, and the chutes the wicked slid down
  const lx = s.c + s.w * 0.28, lz = s.z0 - 8;
  const fire = glow('#ff5a1a', 1.1);
  const lake = new THREE.Mesh(new THREE.CircleGeometry(7, 24), fire);
  lake.rotation.x = -Math.PI / 2; lake.position.set(lx, s.y + 0.2, lz); lake.scale.y = 0.6;
  f.add(lake, true);
  f.mesh(new THREE.TorusGeometry(7, 1, 6, 24), rock, lx, s.y + 0.3, lz).rotation.x = Math.PI / 2;
  const tongues: THREE.Mesh[] = [];
  const flame = glow('#ffa02a', 1.3, { side: THREE.DoubleSide });
  for (let i = 0; i < 16; i++) {
    const a = rnd() * Math.PI * 2, r = rnd() * 5.5;
    const h = 2 + rnd() * 3.5;
    const t = new THREE.Mesh(new THREE.ConeGeometry(0.6 + rnd() * 0.5, h, 4, 1, true), flame);
    t.position.set(lx + Math.cos(a) * r, s.y + h / 2, lz + Math.sin(a) * r * 0.6);
    t.userData = { dynamic: true, h, p: rnd() * 6 };
    f.add(t, true);
    tongues.push(t);
  }
  const trough = mat('#6b5a48', { side: THREE.DoubleSide });
  for (const [dx, dz] of [[-3, -1], [3.5, 1]]) {
    const top = new THREE.Vector3(lx + dx + 5, s.y + 15, s.z1 + 16 + dz);
    const bot = new THREE.Vector3(lx + dx * 0.6, s.y + 1.2, lz - 1);
    const len = top.distanceTo(bot);
    const ch = f.mesh(new THREE.CylinderGeometry(1.4, 1.4, len, 10, 1, true, Math.PI / 2, Math.PI), trough, (top.x + bot.x) / 2, (top.y + bot.y) / 2, (top.z + bot.z) / 2);
    ch.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bot).normalize());
  }
  // two sinners partway down the chutes
  for (const k of [0.35, 0.7]) {
    const fg = f.mesh(statue(4.6), mat('#6a4a3c'), lx + 4 - k * 4, s.y + 15 - k * 13.6 + 0.6, s.z1 + 16 - k * (s.z1 + 16 - lz));
    fg.rotation.x = -1.1;
  }
  // the good rising up to heaven on wires
  const saved: THREE.Mesh[] = [];
  for (let i = 0; i < 2; i++) {
    const m = new THREE.Mesh(statue(4.6, 'none', 'raised'), glow('#f4efe4', 0.5));
    m.position.set(s.c - 9 + i * 6, s.y + 8, midZ - 2);
    m.userData = { dynamic: true, p: i * 3 };
    f.add(m, true);
    saved.push(m);
  }
  // lightning: a jagged bolt that flashes now and then
  const pts: THREE.Vector3[] = [];
  let bx = s.c - s.w * 0.25, by = s.y + s.h + 2;
  while (by > s.y + 10) { pts.push(new THREE.Vector3(bx, by, s.z1 + 2)); bx += (rnd() - 0.4) * 5; by -= 2.5 + rnd() * 2; }
  const bolt = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 40, 0.35, 5), new THREE.MeshBasicMaterial({ color: '#eef3ff' }));
  bolt.userData.dynamic = true;
  bolt.visible = false;
  f.add(bolt, true);
  return (t: number) => {
    for (const fl of tongues) {
      const k = 0.7 + 0.3 * Math.sin(t * 7 + fl.userData.p) + 0.1 * Math.sin(t * 13 + fl.userData.p * 2);
      fl.scale.set(1, k, 1);
      fl.position.y = s.y + (fl.userData.h * k) / 2;
    }
    fire.emissiveIntensity = 1 + 0.25 * Math.sin(t * 5);
    for (const m of saved) m.position.y = s.y + 8 + ((t * 1.2 + m.userData.p * 5) % 22);
    const ph = t % 7;
    const flash = ph < 0.12 || (ph > 0.25 && ph < 0.33);
    bolt.visible = flash;
    sky.emissiveIntensity = flash ? 1.6 : 0.45;
  };
}

function jacobsLadder(f: Frame, s: Set) {
  const sky = backdrop(f, s, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h * 0.12, 6, w / 2, h * 0.3, w * 0.6);
    gr.addColorStop(0, '#fffbe8'); gr.addColorStop(0.25, '#f6dc8e'); gr.addColorStop(0.6, '#8a7a9a'); gr.addColorStop(1, '#2a2638');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      g.fillStyle = `rgba(255,248,230,${0.15 + rnd() * 0.25})`;
      g.beginPath(); g.ellipse(rnd() * w, h * 0.35 + rnd() * h * 0.65, 50 + rnd() * 60, 14 + rnd() * 14, 0, 0, Math.PI * 2); g.fill();
    }
  }, 0.7);
  const cloud = glow('#bdb6b4', 0.08, { transparent: true, opacity: 0.85 });
  // cloud banks on each side and along the foot of the backdrop
  for (let i = 0; i < 30; i++) {
    const side = i % 2 ? 1 : -1;
    const x = s.c + side * (s.w * 0.3 + rnd() * s.w * 0.15);
    const m = f.mesh(new THREE.SphereGeometry(2 + rnd() * 2.2, 10, 7), cloud, x, s.y + rnd() * s.h * 0.9, s.z1 + 4 + rnd() * (s.z0 - s.z1 - 8));
    m.scale.set(1.4, 0.7, 1);
  }
  for (let i = 0; i < 12; i++) f.mesh(new THREE.SphereGeometry(3 + rnd() * 1.5, 10, 7), cloud, s.c - s.w / 2 + (i / 11) * s.w, s.y + 1, s.z1 + 3).scale.set(1.6, 0.6, 1);
  // the ladder: a stair of light rising from the stage to the opening in heaven
  const n = 18, gold = glow('#f2cf6a', 0.9, { metalness: 0.4, roughness: 0.4 });
  const rail = glow('#e0b850', 0.6, { metalness: 0.5, roughness: 0.4 });
  const zA = s.z0 - 6, zB = s.z1 + 3, yA = s.y, yB = s.y + s.h - 2;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const w = 10 - u * 5;
    f.box(w, 0.4, 1.4, gold, s.c, yA + u * (yB - yA), zA + u * (zB - zA));
  }
  for (const sd of [-1, 1]) {
    const a = new THREE.Vector3(s.c + sd * 5.2, yA, zA), b = new THREE.Vector3(s.c + sd * 2.7, yB, zB);
    const r = f.mesh(new THREE.CylinderGeometry(0.25, 0.25, a.distanceTo(b), 6), rail, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  }
  // angels on the ladder and on the clouds, with golden harps
  const white = glow('#f6f1e6', 0.45);
  const harpM = mat('#d7b45a', { metalness: 0.6, roughness: 0.35 });
  const harp = () => {
    const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 2.4), new THREE.Vector2(1.4, 1.2)]);
    sh.holes.push(new THREE.Path([new THREE.Vector2(0.25, 0.5), new THREE.Vector2(0.25, 1.85), new THREE.Vector2(0.95, 1.2)]));
    return new THREE.ExtrudeGeometry(sh, { depth: 0.15, bevelEnabled: false });
  };
  const spots: [number, number, number][] = [];
  for (const u of [0.12, 0.3, 0.48, 0.66, 0.84]) spots.push([s.c + (u * 7 % 2 > 1 ? 2 : -2), yA + u * (yB - yA) + 0.4, zA + u * (zB - zA)]);
  for (const sd of [-1, 1]) for (let k = 0; k < 3; k++) spots.push([s.c + sd * (s.w * 0.33), s.y + 4 + k * 8, s.z1 + 10 + k * 6]);
  const angels: THREE.Object3D[] = [];
  spots.forEach(([x, y, z], i) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(statue(5, 'none', i % 3 ? 'rest' : 'raised'), white));
    for (const sd of [-1, 1]) {
      const wg = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.5), white);
      (wg.material as THREE.Material).side = THREE.DoubleSide;
      wg.position.set(sd * 1.5, 4, -0.4); wg.rotation.z = sd * 0.6;
      g.add(wg);
    }
    const h = new THREE.Mesh(harp(), harpM);
    h.position.set(0.9, 1.6, 0.6);
    g.add(h);
    g.position.set(x, y, z);
    g.userData = { dynamic: true, y, p: i };
    f.add(g, true);
    angels.push(g);
  });
  return (t: number) => {
    sky.emissiveIntensity = 0.7 + 0.12 * Math.sin(t * 0.8);
    gold.emissiveIntensity = 0.8 + 0.25 * Math.sin(t * 1.3);
    for (const a of angels) a.position.y = a.userData.y + Math.sin(t * 0.9 + a.userData.p) * 0.35;
  };
}

/** A big panel of night sky in a heavy carved frame, a winged cherub head at top and bottom. */
function skyPanel(f: Frame, px: number, py: number, pw: number, ph: number, z: number, carve: THREE.Material, staff: THREE.Material) {
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: nightSky(), roughness: 1 }));
  sky.position.set(px, py + ph / 2, z + 0.15);
  f.add(sky);
  // carved frame: a band of crowded knobs (foliage and figures) round the panel
  const edge = [{ x: px - pw / 2, y: py }, { x: px - pw / 2, y: py + ph }, { x: px + pw / 2, y: py + ph }, { x: px + pw / 2, y: py }, { x: px - pw / 2, y: py }];
  for (let i = 1; i < edge.length; i++) {
    const a = edge[i - 1], b = edge[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y), n = Math.round(len / 1.1);
    for (let k = 0; k < n; k++) {
      const t = k / n;
      f.sphere(0.75 + ((k * 13) % 5) * 0.08, carve, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, z + 0.6, 6);
    }
  }
  for (const [cy, up] of [[py + ph + 0.8, 1], [py - 0.6, -1]] as const) {
    f.sphere(1.3, staff, px, cy, z + 1.4, 10);
    for (const sd of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const fe = f.box(3.6 - k * 0.6, 0.7, 0.3, staff, px + sd * (2.2 + k * 0.3), cy - 0.2 + up * k * 0.45, z + 1.1 - k * 0.05);
        fe.rotation.z = sd * (0.25 + k * 0.18) * up;
      }
    }
  }
  bulbRect(f, px, py - 1.4, pw + 3.6, ph + 2.8, z + 1.6, 1.6);
}

/** A spread wing of three ranks of feathers, side `sd` (+-1). */
function wing(f: Frame, m: THREE.Material, x: number, y: number, z: number, sd: number, sc = 1) {
  const feather = (len: number, w: number) => {
    const s = new THREE.Shape();
    s.moveTo(0, -w / 2); s.quadraticCurveTo(len * 0.7, -w * 0.6, len, 0); s.quadraticCurveTo(len * 0.7, w * 0.6, 0, w / 2); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false, curveSegments: 4 });
  };
  const ranks: [number, number, number, number][] = [[12, 1.3, 10, 0], [8, 1.2, 9, 0.6], [4.5, 1.1, 8, 1.1]];
  for (const [len, w, n, dz] of ranks) {
    const g = feather(len * sc, w * Math.sqrt(sc));
    for (let k = 0; k < n; k++) {
      const a = 0.15 + (k / (n - 1)) * (sc > 1 ? 1.3 : 1.05); // fan from level to steeply raised
      const msh = f.mesh(g, m, x, y + k * 0.1, z + dz * 0.4);
      msh.rotation.set(0, sd < 0 ? Math.PI : 0, a);
      msh.position.x += sd * Math.cos(a) * (dz * 2.5 * sc);
      msh.position.y += Math.sin(a) * (dz * 2.5 * sc);
    }
  }
}

let mural: THREE.Texture | null = null;
/** Storm clouds rolling over the front, a glow of fire low down toward the north end. */
function stormMural() {
  if (mural) return mural;
  const Wd = 1024, Ht = 256;
  const c = document.createElement('canvas');
  c.width = Wd; c.height = Ht;
  const g = c.getContext('2d')!;
  const hash = (x: number, y: number) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
  const noise = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), cc = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (cc - a) * v + (a - b - cc + d) * u * v;
  };
  const fbm = (x: number, y: number) => { let t = 0, amp = 0.5, fr = 1; for (let o = 0; o < 5; o++) { t += amp * noise(x * fr, y * fr); amp *= 0.5; fr *= 2.1; } return t; };
  mural = new THREE.CanvasTexture(c);
  mural.colorSpace = THREE.SRGBColorSpace;
  const tex = mural;
  // Painted after the first frame, a few rows at a time.
  // Until it is painted, a plain storm grey rather than a black canvas.
  g.fillStyle = '#c8c4bc';
  g.fillRect(0, 0, Wd, Ht);
  later(function* () {
    const img = g.createImageData(Wd, Ht);
    for (let y = 0; y < Ht; y++) {
      if (y % 8 === 7) yield;
      for (let x = 0; x < Wd; x++) {
        const n = fbm(x / 70, y / 45);
        const lit = Math.max(0, fbm(x / 70 + 0.15, y / 45 - 0.2) - n) * 6;
        // p.69 reads much darker than plain staff: a painted storm over the whole front
        let v = 128 + n * 95 + lit * 55 - (y / Ht) * 25;
        v = Math.max(80, Math.min(235, v));
        // tongues of fire licking up the wall over the north (right-hand) end and
        // between the two arches: streaked noise, stretched upward, hottest low down
        const zone = Math.max(0, Math.min(1, (x / Wd - 0.5) * 3)) + Math.max(0, 1 - Math.abs(x / Wd - 0.42) * 12) * 0.7;
        const yy = y / Ht; // 0 at the top, 1 at the foot of the wall
        const tongue = fbm(x / 22, y / 30 + Math.sin(x / 40) * 0.6) * 0.8 + yy * 0.55;
        const flame = Math.max(0, Math.min(1, (tongue - 0.78) * 5)) * zone;
        const i = (y * Wd + x) * 4;
        // yellow at the roots, through orange to a dull red at the tips, edged in soot
        const fr = 200 + 50 * yy, fg = 60 + 150 * Math.pow(flame, 1.5) * yy, fb = 30;
        const soot = Math.max(0, Math.min(1, (tongue - 0.7) * 10)) * zone * (1 - flame) * 0.5;
        const r = (v * (1 - flame) + flame * fr) * (1 - soot), gg = (v * 0.97 * (1 - flame) + flame * fg) * (1 - soot), bb = (v * 0.92 * (1 - flame) + flame * fb) * (1 - soot);
        img.data[i] = Math.min(255, r); img.data[i + 1] = Math.min(255, gg); img.data[i + 2] = Math.min(255, bb); img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    tex.needsUpdate = true;
  });
  return mural;
}

let sky: THREE.Texture | null = null;
function nightSky() {
  if (sky) return sky;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 160;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 160);
  grad.addColorStop(0, '#6d7486'); grad.addColorStop(1, '#a8acb4');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 160);
  g.fillStyle = 'rgba(225,228,232,0.45)';
  for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse((i * 61) % 256, 100 + ((i * 37) % 50), 34, 14, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#fbf6e0';
  for (let i = 0; i < 22; i++) { const x = (i * 89) % 250, y = (i * 47) % 90; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r = k % 2 ? 1.4 : 3.4; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
  g.beginPath(); g.arc(150, 40, 12, 0.6, Math.PI * 1.6); g.arc(156, 36, 10, Math.PI * 1.6, 0.6, true); g.fill();
  g.beginPath(); g.arc(200, 70, 9, 0, Math.PI * 2); g.fill();
  sky = new THREE.CanvasTexture(c);
  sky.colorSpace = THREE.SRGBColorSpace;
  return sky;
}
