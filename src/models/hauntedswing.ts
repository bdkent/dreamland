import * as THREE from 'three';
import { INDOOR_LOD, ridersMesh, Seat } from '../look/crowd';
import { eye, registerRide } from '../rides';
import { Frame } from './frame';
import { drape, glow, lit, parts } from './interior';

// Inside the Haunted Swing, on the Shows row.
//
// No picture of Dreamland's own is known, but the illusion toured widely and was
// patented (US 508,227, A. Lake, 1893): a box dressed as a furnished room turns
// on a hollow shaft through its middle; a swing big enough for a party hangs
// from the same shaft. The swing hardly moves. An attendant outside rocks the
// room, further and further, and at last turns it right over, and the riders
// feel themselves going head over heels. Descriptions of 1894-95 list what was
// screwed down inside: chairs, tables, curtains, paintings, a baby carriage, an
// iron safe, a piano, and an electric lamp got up as an oil lamp. The size of
// the room and where things stand in it are ours.

const HX = 12, HY = 8.5, HZ = 9; // half sizes of the room: along the shaft, up, and front to back
/** Height of the shaft, so that the turning corners just clear the ground. */
const AXLE = Math.hypot(HY, HZ) + 0.25;
const FLOOR = AXLE - HY;
/** Space the turning room needs either side of the shaft. */
const SWEEP = Math.hypot(HY, HZ) + 0.3;

/** Depth behind the front wall that the whole show takes. */
export const SWING_DEPTH = 8 + SWEEP * 2 + 1;
/** Local offset from the front wall's inner face to the shaft. */
const SHAFT_BACK = 8 + SWEEP;
/** Height of the room's floor, for the Go To menu. */
export const SWING_FLOOR = FLOOR;

/** x: middle of the front; zi: inner face of the front wall; w: width between the party walls. */
export function hauntedSwing(f: Frame, x: number, zi: number, w: number, h: number) {
  const zs = zi - SHAFT_BACK; // the shaft
  const zp = zs + SWEEP; // the partition between the vestibule and the works
  const zb = zs - SWEEP;
  const boards = lit('#5d4632', 0.12), beam = lit('#3c2d20', 0.1), plum = lit('#6d3b3a', 0.3), cream = lit('#e2d3b0', 0.3);
  const iron = lit('#3b3b40', 0.12, { metalness: 0.5, roughness: 0.45 }), brass = lit('#b98f3e', 0.3, { metalness: 0.5, roughness: 0.4 });

  // --- Shell ---------------------------------------------------------------------
  for (const s of [-1, 1]) {
    f.box(0.6, h, zi - zb, boards, x + s * (w / 2 - 0.3), 0, (zi + zb) / 2);
    f.solid(x + s * (w / 2 - 0.3), (zi + zb) / 2, 1, zi - zb, 0, h);
  }
  f.box(w, h, 0.6, boards, x, 0, zb - 0.3);
  f.solid(x, zb - 0.3, w, 1, 0, h);
  f.box(w, 0.4, zi - zb, boards, x, h, (zi + zb) / 2);
  f.box(w, 0.1, zi - zb, lit('#4a3a2b', 0.1), x, 0, (zi + zb) / 2);

  // --- Vestibule: steps up to the room, papered walls, a pay box ---------------------
  const dw = 6, dh = 8.4; // door in the partition, over the landing
  for (const s of [-1, 1]) {
    const pw = (w - dw) / 2;
    f.box(pw, h, 0.5, plum, x + s * (dw / 2 + pw / 2), 0, zp + 0.25);
    f.solid(x + s * (dw / 2 + pw / 2), zp + 0.25, pw, 0.7, 0, h);
    f.box(pw, 3.4, 0.6, lit('#4a2a22', 0.25), x + s * (dw / 2 + pw / 2), 0, zp + 0.35);
    f.box(0.5, dh + 0.5, 0.8, brass, x + s * (dw / 2 + 0.25), FLOOR, zp + 0.3);
    f.box(0.2, 11, zi - zp, plum, x + s * (w / 2 - 0.75), 0, (zi + zp) / 2);
  }
  f.box(dw, h - FLOOR - dh, 0.5, plum, x, FLOOR + dh, zp + 0.25);
  f.box(dw + 1, 0.5, 0.8, brass, x, FLOOR + dh, zp + 0.3);
  f.box(w, 0.3, zi - zp, cream, x, 13, (zi + zp) / 2);
  // steps from the door to the landing, and on over the pit to the room's sill
  const n = 5, run = 1.05, top = zp + 0.6;
  for (let i = 0; i < n; i++) f.box(dw + 2, (FLOOR * (n - i)) / (n + 1), run, boards, x, 0, top + run * (i + 0.5));
  const sill = zs + HZ + 0.12;
  f.box(dw + 2, 0.4, top - sill, boards, x, FLOOR - 0.4, (top + sill) / 2);
  for (const s of [-1, 1]) {
    f.box(0.15, 3, top - sill - 0.6, brass, x + s * (dw / 2 + 0.6), FLOOR, (top + sill) / 2 - 0.3);
    f.solid(x + s * (dw / 2 + 0.8), (top + sill) / 2, 0.6, top - sill, 0, FLOOR + 5);
    f.solid(x + s * (dw / 2 + 1.2), top + (n * run) / 2, 0.5, n * run, 0, FLOOR + 3);
  }
  f.floor(x, (zs + top) / 2, dw + 2, top - zs, FLOOR);
  f.floor(x, zs, HX * 2 - 1, HZ * 2 - 1, FLOOR);
  f.floor(x, top + (n * run) / 2, dw + 2, n * run, (_, z) => FLOOR * (1 - (z - top) / (n * run)));
  for (const s of [-1, 1]) { f.box(0.1, 2, 0.1, brass, x + s * 7, 11, (zi + zp) / 2); f.sphere(0.7, glow(), x + s * 7, 10.6, (zi + zp) / 2, 10); }

  // --- The works: the shaft on its frames, and the wheel that turns the room ----------
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, HX * 2 + 5, 14).rotateZ(Math.PI / 2), iron);
  shaft.position.set(x, AXLE, zs);
  f.add(shaft);
  for (const s of [-1, 1]) {
    const fx = x + s * (HX + 1.6);
    for (const q of [-1, 1]) {
      const leg = f.box(0.7, AXLE + 0.4, 0.7, beam, fx, 0, zs + q * 2.2);
      leg.rotation.x = -q * 0.33;
    }
    f.box(1, 1.2, 1.8, iron, fx, AXLE - 0.6, zs);
  }

  // --- The room, which turns about the shaft. Built round the origin at the shaft ------
  const room = new THREE.Group();
  room.position.set(x, AXLE, zs);
  room.name = 'haunted-swing-room';
  const R = parts();
  const paper = lit('#8fa08a', 0.36), stripe = lit('#a5b39c', 0.36), wood = lit('#4d2f1e', 0.3), floorM = lit('#7a5536', 0.3);
  const cloth = lit('#8c2f2b', 0.32), white = lit('#efe7d4', 0.36), gilt = lit('#c49a45', 0.35, { metalness: 0.4, roughness: 0.45 }), dark = lit('#22191a', 0.25);
  const t = 0.35, rdw = 5, rdh = 7.6;
  R.box(HX * 2, t, HZ * 2, floorM, 0, -HY, 0);
  R.box(HX * 2, t, HZ * 2, white, 0, HY - t, 0);
  R.box(HX * 2, HY * 2, t, paper, 0, -HY, -HZ + t / 2);
  for (const s of [-1, 1]) {
    R.box(t, HY * 2, HZ * 2, paper, s * (HX - t / 2), -HY, 0);
    R.box(HX - rdw / 2, HY * 2, t, paper, s * (rdw / 2 + (HX - rdw / 2) / 2), -HY, HZ - t / 2);
    R.box(0.3, rdh, 0.6, wood, s * (rdw / 2 + 0.15), -HY, HZ - 0.4);
  }
  R.box(rdw, HY * 2 - rdh, t, paper, 0, -HY + rdh, HZ - t / 2);
  R.box(rdw + 0.9, 0.4, 0.6, wood, 0, -HY + rdh, HZ - 0.4);
  // striped paper, wainscot and cornice
  for (let k = -HX + 1; k < HX; k += 1.5) {
    R.box(0.5, 12, 0.04, stripe, k, -HY + 3.4, -HZ + t + 0.02);
    if (Math.abs(k) > rdw / 2 + 0.6) R.box(0.5, 12, 0.04, stripe, k, -HY + 3.4, HZ - t - 0.02);
  }
  for (let k = -HZ + 1; k < HZ; k += 1.5) for (const s of [-1, 1]) R.box(0.04, 12, 0.5, stripe, s * (HX - t - 0.02), -HY + 3.4, k);
  for (const s of [-1, 1]) {
    R.box(0.2, 3, HZ * 2 - 1, wood, s * (HX - t - 0.1), -HY + t, 0);
    R.box(0.6, 0.7, HZ * 2 - 1, white, s * (HX - t - 0.3), HY - 1.05, 0);
  }
  R.box(HX * 2 - 1, 3, 0.2, wood, 0, -HY + t, -HZ + t + 0.1);
  R.box(HX * 2 - 1, 0.7, 0.6, white, 0, HY - 1.05, -HZ + t + 0.3);
  // a carpet
  R.box(17, 0.08, 12.5, lit('#6b2a2a', 0.3), 0, -HY + t, 0);
  R.box(15.6, 0.1, 11.1, lit('#a8824f', 0.3), 0, -HY + t, 0);
  R.box(14.8, 0.12, 10.3, lit('#5a2530', 0.3), 0, -HY + t, 0);
  const F = -HY + t; // the room's floor
  // two windows with curtains on the back wall; between them a mantel with a mirror
  for (const s of [-1, 1]) {
    const wx = s * 7.4;
    R.box(4, 6, 0.1, lit('#bcd2dc', 0.7), wx, F + 4, -HZ + t + 0.08);
    for (const y of [0, 2.9, 5.8]) R.box(4.3, 0.25, 0.25, white, wx, F + 4 + y, -HZ + t + 0.15);
    for (const q of [-1, 0, 1]) R.box(0.22, 6, 0.25, white, wx + q * 2, F + 4, -HZ + t + 0.15);
    for (const q of [-1, 1]) R.add(drape(1.5, 7.6, 3, 0.18), cloth, wx + q * 2.2, F + 3.2, -HZ + t + 0.55);
    R.box(6.4, 0.7, 0.7, cloth, wx, F + 10.4, -HZ + t + 0.5);
  }
  R.box(5.4, 4, 1.1, white, 0, F, -HZ + t + 0.55);
  R.box(3, 2.9, 0.2, dark, 0, F + 0.1, -HZ + t + 1.12);
  R.box(6, 0.35, 1.5, white, 0, F + 4, -HZ + t + 0.7);
  R.box(4.4, 5, 0.2, gilt, 0, F + 4.9, -HZ + t + 0.15);
  R.box(3.8, 4.4, 0.24, lit('#a9b4b6', 0.4, { metalness: 0.6, roughness: 0.15 }), 0, F + 5.2, -HZ + t + 0.16);
  R.box(0.9, 1.3, 0.5, dark, 0, F + 4.35, -HZ + t + 0.75); // mantel clock
  for (const s of [-1, 1]) R.add(new THREE.CylinderGeometry(0.28, 0.16, 1, 8), lit('#3d5f7a', 0.3), s * 1.9, F + 4.85, -HZ + t + 0.8);
  // an upright piano with its stool, on the left wall
  R.box(2, 4.4, 5, dark, -HX + t + 1.2, F, -3.5);
  R.box(1.1, 0.35, 4.6, white, -HX + t + 2.6, F + 2.5, -3.5);
  R.box(1.2, 0.3, 5, dark, -HX + t + 2.6, F + 2.2, -3.5);
  R.box(0.1, 1.2, 1.7, white, -HX + t + 2.25, F + 3, -3.5); // music
  R.add(new THREE.CylinderGeometry(0.75, 0.75, 0.3, 12), cloth, -HX + t + 4.1, F + 1.7, -3.5);
  R.add(new THREE.CylinderGeometry(0.12, 0.5, 1.6, 8), wood, -HX + t + 4.1, F + 0.8, -3.5);
  // an iron safe in the corner, and a round table with the lamp
  R.box(2.6, 3.6, 2.6, lit('#2e3a36', 0.3), HX - t - 1.6, F, -HZ + 2);
  R.box(0.1, 3, 2, lit('#3d4c46', 0.3), HX - t - 2.95, F + 0.3, -HZ + 2);
  R.add(new THREE.TorusGeometry(0.4, 0.08, 5, 14).rotateY(Math.PI / 2), gilt, HX - t - 3.05, F + 1.9, -HZ + 2);
  const tx = HX - 2.8, tz = 1.2;
  R.add(new THREE.CylinderGeometry(1.5, 1.5, 0.2, 18), wood, tx, F + 2.5, tz);
  R.add(new THREE.CylinderGeometry(1.55, 1.75, 0.9, 18, 1, true), cloth, tx, F + 2.2, tz);
  R.add(new THREE.CylinderGeometry(0.2, 0.7, 2.4, 8), wood, tx, F + 1.2, tz);
  R.add(new THREE.CylinderGeometry(0.22, 0.45, 0.8, 10), gilt, tx, F + 3, tz);
  R.add(new THREE.SphereGeometry(0.55, 12, 8), glow(), tx, F + 3.8, tz);
  R.add(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 8), glow(), tx, F + 4.6, tz);
  // chairs
  const chair = (cx: number, cz: number, ry: number) => {
    const c = Math.cos(ry), s = Math.sin(ry);
    const put = (w2: number, h2: number, d2: number, m: THREE.Material, px: number, py: number, pz: number) =>
      R.add(new THREE.BoxGeometry(w2, h2, d2).rotateY(ry), m, cx + px * c + pz * s, F + py + h2 / 2, cz - px * s + pz * c);
    put(1.5, 0.35, 1.5, cloth, 0, 1.4, 0);
    put(1.5, 2.2, 0.2, wood, 0, 1.6, -0.7);
    for (const a of [-1, 1]) for (const b of [-1, 1]) put(0.16, 1.4, 0.16, wood, a * 0.62, 0, b * 0.62);
  };
  chair(tx, tz + 3, Math.PI); chair(tx, tz - 3, 0); chair(-HX + 2.2, 6.6, Math.PI * 0.75); chair(4.4, -HZ + 1.8, 0);
  // the baby carriage by the door
  {
    const bx = -6.2, bz = HZ - 2;
    R.add(new THREE.CylinderGeometry(0.9, 0.6, 2.6, 12, 1, false).rotateZ(Math.PI / 2).scale(1, 0.8, 1), lit('#cdb98c', 0.32), bx, F + 2, bz);
    R.add(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI, 0, Math.PI / 2 + 0.3).rotateY(-Math.PI / 2), dark, bx - 0.8, F + 2.3, bz);
    for (const a of [-1, 1]) for (const b of [-1, 1]) R.add(new THREE.TorusGeometry(0.75, 0.07, 5, 18), dark, bx + a * 0.85, F + 0.8, bz + b * 0.75);
    R.add(new THREE.CylinderGeometry(0.06, 0.06, 1.8, 5).rotateZ(-0.9), gilt, bx + 1.9, F + 2.8, bz);
  }
  // pictures: gilt frames with dim landscapes
  const pics = ['#51664f', '#6d5a3c', '#40566b', '#6a4a40'];
  ([[-1, -3.5, 7], [-1, 4, 6], [1, 5, 6.4], [1, -4, 7.2]] as const).forEach(([s, pz, y], i) => {
    R.box(0.2, 2.8, 3.8, gilt, s * (HX - t - 0.12), F + y, pz);
    R.box(0.26, 2.2, 3.2, lit(pics[i], 0.35), s * (HX - t - 0.12), F + y + 0.3, pz);
    R.box(0.3, 0.7, 3.2, lit('#a9a58a', 0.35), s * (HX - t - 0.12), F + y + 1.5, pz);
  });
  R.into(room);
  // the room's door: shut while it turns
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(rdw, rdh, 0.2).translate(0, -HY + rdh / 2, HZ - 0.3), wood);
  leaf.userData.dynamic = true;
  leaf.visible = false;
  room.add(leaf);
  f.add(room, true);

  // --- The swing, on the same shaft ---------------------------------------------------
  const swing = new THREE.Group();
  swing.position.set(x, AXLE, zs);
  swing.name = 'haunted-swing-car';
  const S = parts();
  const px = 4.4, py = -HY + 1.5, pz2 = 3; // platform half length, height, half depth
  S.box(px * 2, 0.25, pz2 * 2, lit('#6a4a2e', 0.3), 0, py - 0.25, 0);
  for (const s of [-1, 1]) {
    S.add(new THREE.TorusGeometry(0.5, 0.14, 6, 14).rotateY(Math.PI / 2), brass, s * px, 0, 0);
    for (const q of [-1, 1]) {
      // hangers from the shaft to the corners of the car
      const len = Math.hypot(py, pz2);
      S.add(new THREE.CylinderGeometry(0.1, 0.1, len, 6).rotateX(-q * Math.atan2(pz2, -py)), brass, s * px, py / 2, (q * pz2) / 2);
    }
    // the cage's ends: rails and wire
    for (const y of [1.6, 3.2]) S.box(0.14, 0.14, pz2 * 1.5, brass, s * px, py + y, 0);
    for (let k = -4; k <= 4; k++) S.box(0.05, 3.2, 0.05, brass, s * px, py, k * 0.55);
  }
  for (const q of [-1, 1]) {
    S.box(px * 2 - 0.4, 0.3, 1.5, cloth, 0, py + 1.3, q * 2.1);
    S.box(px * 2 - 0.4, 1.3, 1.3, lit('#6a4a2e', 0.3), 0, py, q * 2.1);
    S.box(px * 2 - 0.4, 1.9, 0.2, lit('#6a4a2e', 0.3), 0, py + 1.6, q * 2.9);
  }
  S.into(swing);
  // riders on both benches, with one place on the back bench kept for the visitor
  const seats: Seat[] = [];
  for (const q of [-1, 1]) for (let k = 0; k < 5; k++) {
    if (q === -1 && k === 3) continue;
    seats.push({ x: -3.3 + k * 1.65, y: py + 1.6, z: q * 2, ry: q < 0 ? 0 : Math.PI });
  }
  swing.add(ridersMesh(seats, 508, INDOOR_LOD));
  f.add(swing, true);
  f.solid(x, zs, px * 2 + 0.4, pz2 * 2 + 0.4, FLOOR - 1, FLOOR + 6);
  // the furniture that stands out from the walls
  const box = (cx: number, cz: number, w2: number, d2: number) => f.solid(x + cx, zs + cz, w2, d2, FLOOR - 1, FLOOR + 5);
  for (const s of [-1, 1]) {
    box(s * (HX - 0.2), 0, 0.6, HZ * 2);
    box(s * (rdw / 2 + (HX - rdw / 2) / 2), HZ - 0.2, HX - rdw / 2, 0.5);
  }
  box(0, -HZ + 0.6, HX * 2, 1.4);
  box(-HX + 1.8, -3.5, 3.4, 5); box(HX - 1.8, -HZ + 2, 3, 3); box(tx, tz, 3, 3); box(-6.2, HZ - 1.9, 3, 2);
  for (const o of [room, swing]) o.traverse((q) => { q.userData.dynamic = true; });

  // --- The ride --------------------------------------------------------------------------
  const seat = eye(swing, 1.65, py + 4.1, -1.75, Math.PI);
  const at = f.w(x, FLOOR, zs + HZ - 3);
  const inn = f.w(x, FLOOR, zs);
  const yaw = Math.atan2(at.x - inn.x, at.z - inn.z);
  const OM = (Math.PI * 2) / 5, ROCK = 20, AMP = 1.6, V = AMP * OM, TURN = (3 * Math.PI * 2) / V, SLOW = (2 * Math.PI * 2) / V;
  const END = ROCK + TURN + SLOW;
  let trip = -1, clock = 0;
  registerRide({
    id: 'haunted-swing',
    name: 'The Haunted Swing',
    note: 'Higher and higher, and right over the top. Or is it?',
    board: [{ x: inn.x, y: at.y, z: inn.z, r: 12 }],
    stand: { x: at.x, y: at.y, z: at.z, yaw },
    exit: { x: at.x, y: at.y, z: at.z, yaw },
    begin() { trip = 0; },
    seat: () => (trip >= 0 ? seat : null),
  });
  return (dt: number) => {
    clock += dt;
    let sway = Math.sin(clock * 0.9) * 0.02;
    let turn = 0;
    if (trip >= 0) {
      trip += dt;
      const a = trip;
      // the room rocks against the swing, wider each time, goes over three times, then slows to a stop
      if (a < ROCK) turn = AMP * Math.pow(a / ROCK, 1.5) * Math.sin(OM * a);
      else if (a < ROCK + TURN) turn = V * (a - ROCK);
      else { const u = Math.min(1, (a - ROCK - TURN) / SLOW); turn = Math.PI * 2 * (3 + 2 * u - u * u); }
      sway = -Math.sin(OM * a) * 0.09 * Math.min(1, a / 4) * Math.max(0, Math.min(1, (END - a) / 4));
      if (a > END + 1.5) trip = -1;
    }
    leaf.visible = trip >= 0;
    room.rotation.x = turn;
    swing.rotation.x = sway;
  };
}
