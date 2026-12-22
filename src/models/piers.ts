import * as THREE from 'three';
import { BuildCtx, box, mat } from '../kit';
import { ridersMesh, type Seat } from '../look/crowd';
import { IRON_PIER, LEAPFROG, PIER, STAFF_WHITE } from '../siteplan';
import { Gather } from './carving';
import { gableRoof, hipRoof } from './ornament';

// --- Piers over the ocean -------------------------------------------------------------
// The ballroom pier's deck and piles, the Leap-Frog Railway, and the Iron Pier
// next door, read from the 1907 panorama from the Chutes (LoC 6a12012):
// - the Leap-Frog pier starts at a small station under a pyramid roof, with a
//   long roofed walk on posts down each side of the track;
// - the Iron Pier is a long deck under one low-pitched roof on slim posts,
//   open at the sides, on a forest of piles.
// The Leap-Frog cars carried a pair of bent rails over their roofs, so that two
// cars running at each other on one track passed one over the other. The curve
// of the rails and the look of the cars are interpreted from that description.

const CUBE = new THREE.BoxGeometry(1, 1, 1);

/** A bar from a to b, `t` thick. */
function bar(g: Gather, a: [number, number, number], b: [number, number, number], t: number, t2 = t) {
  const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const len = d.length();
  const yaw = Math.atan2(d.x, d.z), pitch = -Math.asin(d.y / len);
  g.add(CUBE, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [pitch, yaw, 0], [t, t2, len]);
}

/** Bents of piles across a deck x0..x1 at height y, every `step` ft from za to zb, with cap beams and cross bracing. */
function piling(g: Gather, x0: number, x1: number, y: number, za: number, zb: number, step: number, rows: number, r = 0.6, foot = -5) {
  const pile = new THREE.CylinderGeometry(1, 1.1, 1, 8);
  const xs = Array.from({ length: rows }, (_, i) => x0 + ((x1 - x0) * i) / (rows - 1));
  let prev: number | null = null;
  for (let z = za; z <= zb + 0.1; z += step) {
    for (const x of xs) g.add(pile, [x, (y + foot) / 2, z], [0, 0, 0], [r, y - foot, r]);
    bar(g, [x0 - 1, y - 0.7, z], [x1 + 1, y - 0.7, z], 1.1, 1.3);
    for (let i = 0; i + 1 < rows; i++) {
      if (rows > 4 && i % 2) continue; // brace alternate bays of the wide pier
      bar(g, [xs[i], 1.2, z + 0.7], [xs[i + 1], y - 1.8, z + 0.7], 0.4, 0.7);
      bar(g, [xs[i + 1], 1.2, z - 0.7], [xs[i], y - 1.8, z - 0.7], 0.4, 0.7);
    }
    if (prev !== null) for (const s of [0, rows - 1]) {
      const x = xs[s] + (s ? 0.8 : -0.8);
      bar(g, [x, 2, prev], [x, y - 2, z], 0.35, 0.6);
      bar(g, [x, 2.2, prev], [x, 2.2, z], 0.4, 0.7);
    }
    prev = z;
  }
}

/** A white timber railing along z at x: posts with caps, two rails and crossed braces in each panel. */
function railing(g: Gather, x: number, y: number, za: number, zb: number, panel = 8) {
  const n = Math.max(1, Math.round((zb - za) / panel)), L = (zb - za) / n;
  for (let i = 0; i <= n; i++) {
    const z = za + i * L;
    g.add(CUBE, [x, y + 1.85, z], [0, 0, 0], [0.45, 3.7, 0.45]);
    g.add(CUBE, [x, y + 3.8, z], [0, 0, 0], [0.75, 0.2, 0.75]);
    if (i === n) break;
    g.add(CUBE, [x, y + 3.4, z + L / 2], [0, 0, 0], [0.5, 0.25, L]);
    g.add(CUBE, [x, y + 0.5, z + L / 2], [0, 0, 0], [0.25, 0.25, L]);
    bar(g, [x, y + 0.6, z + 0.2], [x, y + 3.3, z + L - 0.2], 0.16, 0.24);
    bar(g, [x, y + 3.3, z + 0.2], [x, y + 0.6, z + L - 0.2], 0.16, 0.24);
  }
}

export function buildPiers(ctx: BuildCtx) {
  const { root, bulbs, solid } = ctx;
  const deck = mat('#a38a68', { roughness: 0.9 });
  deck.userData.surface = 'planks';
  const timber = mat('#6b5a44');
  const white = mat(STAFF_WHITE);
  const roof = mat('#8d8779', { roughness: 0.8 });
  const iron = mat('#4b4640', { roughness: 0.7, metalness: 0.3 });
  const cream = mat('#e6dcc6');

  // --- The ballroom pier: deck, piles, side railings and the ramp from the beach
  {
    const { x, z1, w, deckY, rampX, rampZ0, rampZ1 } = PIER;
    root.add(box(w, 1.5, z1 - rampZ1, deck, x, deckY - 1.5, (rampZ1 + z1) / 2));
    const under = new Gather();
    piling(under, x - w / 2 + 2, x + w / 2 - 2, deckY - 1.5, rampZ1 + 5, z1 - 3, 17.6, 7, 0.65);
    // fender piles standing up along the deep end
    root.add(under.mesh(timber));
    for (const s of [-1, 1]) root.add(box(0.5, 2, z1 - rampZ1, white, x + s * (w / 2 + 0.2), deckY - 1.9, (rampZ1 + z1) / 2)); // fascia board
    const rails = new Gather();
    for (const s of [-1, 1]) {
      railing(rails, x + s * (w / 2 - 0.3), deckY, rampZ1 + 0.3, z1 - 0.3);
      bulbs.line({ x: x + s * (w / 2 - 0.3), y: deckY + 4.2, z: rampZ1 }, { x: x + s * (w / 2 - 0.3), y: deckY + 4.2, z: z1 }, 4);
    }
    // the ramp, on its own stringers and posts
    const run = rampZ1 - rampZ0, a = Math.atan2(deckY, run), len = Math.hypot(run, deckY);
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(40, 0.6, len), deck);
    ramp.position.set(rampX, deckY / 2 - 0.3, (rampZ0 + rampZ1) / 2);
    ramp.rotation.x = -a;
    ramp.castShadow = ramp.receiveShadow = true;
    root.add(ramp);
    const st = new Gather();
    for (const sx of [-19.6, -6.5, 6.5, 19.6]) {
      bar(st, [rampX + sx, -0.6, rampZ0 + 1], [rampX + sx, deckY - 1.5, rampZ1], 0.6, 1.6);
      for (const t of [0.36, 0.68]) st.add(CUBE, [rampX + sx, (deckY * t) / 2 - 0.6, rampZ0 + run * t], [0, 0, 0], [0.9, deckY * t, 0.9]);
    }
    root.add(st.mesh(timber));
    for (const s of [-1, 1]) {
      const px = rampX + s * 19.6, n = 7;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        rails.add(CUBE, [px, deckY * t + 1.85, rampZ0 + run * t], [0, 0, 0], [0.5, 3.7, 0.5]);
        rails.add(CUBE, [px, deckY * t + 3.8, rampZ0 + run * t], [0, 0, 0], [0.8, 0.2, 0.8]);
      }
      for (const h of [3.4, 1.9, 0.6]) bar(rails, [px, h, rampZ0], [px, deckY + h, rampZ1], 0.3, 0.3);
    }
    root.add(rails.mesh(white));
  }

  // --- The Leap-Frog Railway
  const { x: lx, z0, z1 } = LEAPFROG;
  const LY = 20, HW = 15; // deck height, half width of the pier
  const wood = new Gather(), wh = new Gather(), roofs = new Gather(), metal = new Gather();
  {
    piling(wood, lx - HW + 1, lx + HW - 1, LY - 1, z0 + 4, z1 - 2, 15.5, 4, 0.6);
    root.add(box(2 * HW, 1, z1 - z0, deck, lx, LY - 1, (z0 + z1) / 2));
    // track: ties and rails down the middle
    for (let z = z0 + 6; z < z1 - 4; z += 2.4) wood.add(CUBE, [lx, LY + 0.2, z], [0, 0, 0], [8, 0.4, 0.8]);
    for (const s of [-2.6, 2.6]) metal.add(CUBE, [lx + s, LY + 0.62, (z0 + z1) / 2], [0, 0, 0], [0.28, 0.45, z1 - z0 - 14]);
    for (const z of [z0 + 5, z1 - 5]) { wood.add(CUBE, [lx, LY + 1.6, z], [0, 0, 0], [7, 2, 1.2]); wood.add(CUBE, [lx, LY + 1, z], [0, 0, 0], [1.4, 3, 2.4]); }
    // the roofed walks, on posts with little brackets, down both sides near the shore; open railings beyond
    const cover = 150;
    for (const s of [-1, 1]) {
      const wx = lx + s * 10.6;
      roofs.add(gableRoof(cover, 9.4, 2.4), [wx, LY + 9.4, z0 + 30 + cover / 2], [0, Math.PI / 2, 0]);
      for (let k = 0; k <= 15; k++) {
        const z = z0 + 30 + (cover * k) / 15;
        for (const e of [-3.9, 3.9]) {
          wh.add(CUBE, [wx + e, LY + 4.7, z], [0, 0, 0], [0.45, 9.4, 0.45]);
          if (k < 15) bar(wh, [wx + e, LY + 7.4, z + 0.2], [wx + e, LY + 9.2, z + 2], 0.22);
          if (k) bar(wh, [wx + e, LY + 7.4, z - 0.2], [wx + e, LY + 9.2, z - 2], 0.22);
        }
      }
      for (const e of [-3.9, 3.9]) wh.add(CUBE, [wx + e, LY + 9.2, z0 + 30 + cover / 2], [0, 0, 0], [0.4, 0.6, cover]);
      railing(wh, lx + s * (HW - 0.4), LY, z0 + 1, z1 - 1, 7.5);
      bulbs.line({ x: lx + s * HW, y: LY + 9.3, z: z0 + 30 }, { x: lx + s * HW, y: LY + 9.3, z: z0 + 30 + cover }, 3);
      bulbs.line({ x: lx + s * HW, y: LY + 4.1, z: z0 + 30 + cover }, { x: lx + s * HW, y: LY + 4.1, z: z1 }, 4);
    }
    // a station at each end, under a bell-shaped pyramid roof with a finial
    for (const [zc, sign] of [[z0 + 15, 1], [z1 - 15, 0]] as const) {
      for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) wh.add(CUBE, [lx + sx * (HW - 1.4), LY + 6, zc + sz * 13], [0, 0, 0], [0.8, 12, 0.8]);
      wh.add(CUBE, [lx, LY + 12.4, zc], [0, 0, 0], [2 * HW + 1, 1.4, 29]);
      roofs.add(hipRoof(2 * HW + 7, 35, 5), [lx, LY + 13, zc]);
      roofs.add(new THREE.ConeGeometry(13.5, 13, 4), [lx, LY + 22, zc], [0, Math.PI / 4, 0]);
      wh.add(new THREE.SphereGeometry(0.8, 10, 8), [lx, LY + 29, zc]);
      wh.add(new THREE.CylinderGeometry(0.1, 0.16, 5, 6), [lx, LY + 31, zc]);
      for (const sx of [-1, 1]) bulbs.line({ x: lx + sx * (HW + 0.6), y: LY + 12.6, z: zc - 14 }, { x: lx + sx * (HW + 0.6), y: LY + 12.6, z: zc + 14 }, 2);
      if (sign) {
        const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
        const g = c.getContext('2d')!;
        g.fillStyle = '#23364a'; g.fillRect(0, 0, 1024, 128); g.strokeStyle = '#e9d9ab'; g.lineWidth = 8; g.strokeRect(10, 10, 1004, 108);
        g.fillStyle = '#f3e6c2'; g.font = 'bold 84px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LEAP FROG RAILWAY', 512, 68, 960);
        const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
        const sm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
        for (const [px, pz, ry, w] of [[lx, zc - 14.8, Math.PI, 26], [lx - HW - 0.8, zc, -Math.PI / 2, 26]]) {
          const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 3.2), sm);
          p.position.set(px, LY + 14.2 - 1.2, pz);
          p.rotation.y = ry;
          root.add(p);
        }
      }
    }
    // stairs down to the beach on the west side of the shore station
    for (let i = 0; i < 24; i++) wood.add(CUBE, [lx - HW - 1.2 - i * 1.0, LY - 0.4 - i * 0.83, z0 + 22], [0, 0, 0], [1.1, 0.3, 6]);
    for (const e of [-3, 3]) {
      bar(wood, [lx - HW, LY - 0.8, z0 + 22 + e], [lx - HW - 24.4, 0, z0 + 22 + e], 0.4, 1.1);
      bar(wh, [lx - HW, LY + 2.8, z0 + 22 + e], [lx - HW - 24, 3.2, z0 + 22 + e], 0.25);
      for (let i = 0; i <= 6; i++) wh.add(CUBE, [lx - HW - i * 4, LY + 1.1 - i * 3.33, z0 + 22 + e], [0, 0, 0], [0.3, 3.4, 0.3]);
    }
    solid(lx - HW - 12, z0 + 22, 24, 6.4, 0, 20);
    root.add(wood.mesh(timber), wh.mesh(white), roofs.mesh(roof), metal.mesh(iron));
  }

  // the two cars
  const LEN = 22, TOP = 8.6, SLOPE = 17; // body length, height of the top rails, run of each bent end
  const smooth = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k); };
  /** Height of a car's bent rails above the track, `d` ft from its middle. */
  const bent = (d: number) => TOP * smooth((LEN / 2 + SLOPE - Math.abs(d)) / SLOPE);
  const makeCar = (livery: THREE.Material, seed: number) => {
    const car = new THREE.Group();
    car.userData.dynamic = true;
    const body = new Gather(), trim = new Gather(), ir = new Gather();
    body.add(CUBE, [0, 1.5, 0], [0, 0, 0], [6.6, 0.5, LEN]);
    for (const s of [-1, 1]) {
      body.add(CUBE, [s * 3.2, 2.6, 0], [0, 0, 0], [0.25, 1.9, LEN]);
      trim.add(CUBE, [s * 3.25, 3.6, 0], [0, 0, 0], [0.4, 0.2, LEN]);
      body.add(CUBE, [0, 2.6, (s * LEN) / 2], [0, 0, 0], [6.6, 1.9, 0.25]);
      for (let k = -2; k <= 2; k++) ir.add(CUBE, [s * 3.25, 5.6, (k * (LEN - 1)) / 4], [0, 0, 0], [0.28, 5.6, 0.28]);
      // the bent rails and their struts
      let p: [number, number, number] | null = null;
      for (let d = -LEN / 2 - SLOPE; d <= LEN / 2 + SLOPE + 0.01; d += 1.5) {
        const q: [number, number, number] = [s * 2.6, bent(d) + 0.1, d];
        if (p) bar(ir, p, q, 0.28, 0.4);
        p = q;
      }
      for (const e of [-1, 1]) for (const t of [3, 7.5]) {
        const d = e * (LEN / 2 + t);
        ir.add(CUBE, [s * 2.6, (bent(d) + 0.7) / 2, d], [0, 0, 0], [0.24, Math.max(0.2, bent(d) - 0.7), 0.24]);
      }
      bar(ir, [s * 2.6, 0.9, LEN / 2], [s * 2.6, 0.9, LEN / 2 + SLOPE - 5], 0.3);
      bar(ir, [s * 2.6, 0.9, -LEN / 2], [s * 2.6, 0.9, -LEN / 2 - SLOPE + 5], 0.3);
      for (const z of [-7, 7]) ir.add(new THREE.CylinderGeometry(0.95, 0.95, 0.3, 14), [s * 2.6, 0.95, z], [0, 0, Math.PI / 2]);
    }
    trim.add(CUBE, [0, TOP - 0.5, 0], [0, 0, 0], [7.4, 0.3, LEN]); // canopy under the rails
    for (const d of [-14, 14]) ir.add(CUBE, [0, bent(d) - 0.1, d], [0, 0, 0], [5.2, 0.25, 0.25]);
    const seats: Seat[] = [];
    for (let i = 0; i < 6; i++) {
      const z = -LEN / 2 + 2.6 + i * 3.4;
      trim.add(CUBE, [0, 2.7, z], [0, 0, 0], [6.2, 0.2, 1.5]);
      trim.add(CUBE, [0, 3.5, z - 0.75], [0, 0, 0], [6.2, 1.5, 0.15]);
      for (let k = 0; k < 3; k++) if ((i * 3 + k + seed) % 5) seats.push({ x: -2 + k * 2, y: 2.8, z, ry: 0 });
    }
    car.add(body.mesh(livery), trim.mesh(cream), ir.mesh(iron), ridersMesh(seats, seed));
    root.add(car);
    return car;
  };
  const A = makeCar(mat('#7c2f27'), 41), B = makeCar(mat('#2f4a5e'), 42);
  const zN = z0 + 34, zS = z1 - 34, mid = (zN + zS) / 2, amp = (zS - zN) / 2;
  const wait = 7, trip = 26;
  let t = 9;
  const place = () => {
    // both cars leave the ends together, meet in the middle, and wait at the far ends
    const cycle = 2 * (wait + trip), u = t % cycle, leg = u % (wait + trip);
    const e = smooth((leg - wait) / trip), dir = u < wait + trip ? 1 : -1;
    const za = mid + dir * amp * (2 * e - 1), zb = 2 * mid - za;
    A.position.set(lx, LY + 0.85, za);
    // B rides up A's bent rails; its wheels sit 7 ft either side of its middle
    const d = zb - za, front = bent(d + 7), rear = bent(d - 7);
    B.position.set(lx, LY + 0.85 + (front + rear) / 2, zb);
    B.rotation.x = -Math.atan2(front - rear, 14);
  };
  place();

  // --- The Iron Pier next door (not part of Dreamland)
  {
    const p = IRON_PIER, Y = 13.5, w = p.w;
    root.add(box(w, 1.2, p.z1 - p.z0, deck, p.x, Y - 1.2, (p.z0 + p.z1) / 2));
    const piles = new Gather(), w2 = new Gather(), rf = new Gather();
    piling(piles, p.x - w / 2 + 1.5, p.x + w / 2 - 1.5, Y - 1.2, p.z0 + 6, p.z1 - 3, 15, 4, 0.5);
    for (const s of [-1, 1]) {
      railing(w2, p.x + s * (w / 2 - 0.4), Y, p.z0 + 0.5, p.z1 - 0.5, 9);
      for (let z = p.z0 + 4; z <= p.z1 - 4; z += 11) {
        w2.add(CUBE, [p.x + s * (w / 2 - 1), Y + 5.5, z], [0, 0, 0], [0.5, 11, 0.5]);
        bar(w2, [p.x + s * (w / 2 - 1), Y + 8.6, z], [p.x + s * (w / 2 - 3.6), Y + 11, z], 0.3);
      }
      w2.add(CUBE, [p.x + s * (w / 2 - 1), Y + 10.8, (p.z0 + p.z1) / 2], [0, 0, 0], [0.6, 0.9, p.z1 - p.z0 - 6]);
      // back-to-back benches down the middle
      for (let z = p.z0 + 14; z < p.z1 - 12; z += 14) {
        piles.add(CUBE, [p.x + s * 1, Y + 1.5, z], [0, 0, 0], [1.5, 0.2, 8]);
        for (const e of [-3.4, 3.4]) piles.add(CUBE, [p.x + s * 1, Y + 0.75, z + e], [0, 0, 0], [1.3, 1.5, 0.2]);
      }
    }
    for (let z = p.z0 + 14; z < p.z1 - 12; z += 14) piles.add(CUBE, [p.x, Y + 2.4, z], [0, 0, 0], [0.2, 1.6, 8]);
    for (let z = p.z0 + 4; z <= p.z1 - 4; z += 22) w2.add(CUBE, [p.x, Y + 11, z], [0, 0, 0], [w - 2, 0.6, 0.4]);
    rf.add(gableRoof(p.z1 - p.z0, w + 4, 5.4), [p.x, Y + 11.2, (p.z0 + p.z1) / 2], [0, Math.PI / 2, 0]);
    root.add(piles.mesh(timber), w2.mesh(white), rf.mesh(roof));
  }

  return { update(dt: number) { t += dt; place(); } };
}
