import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BuildCtx, mat } from '../kit';
import { ridersMesh, type Seat } from '../look/crowd';
import { eye, registerRide } from '../rides';

// --- The Miniature Railway --------------------------------------------------------
// "The smallest locomotive and train that carries passengers": a live-steam
// 4-4-0 on about 15-inch gauge, pulling open cars with carved, scrolled sides,
// an engineer perched on the tender. It ran along the east walk in front of the
// Shows row: past the Baltimore Fire castle and the Illusions domes (LoC
// 4a12415, c.1905), past the Haunted Swing with the Canals of Venice behind and
// café tables beside (H. C. White stereo 1s07296). That photo shows a second
// line beside the first, so the model runs a long, narrow loop down the walk.
// The loop's ends and the water column at the station are our guesses.

/** The loop: two straights along the walk joined by half circles. */
export const MINIRAIL = { xEast: 91, xWest: 75, z0: 196, z1: 424, railTop: 0.2, gauge: 1.25 };

const R = (MINIRAIL.xEast - MINIRAIL.xWest) / 2;
const CX = (MINIRAIL.xEast + MINIRAIL.xWest) / 2;
const STRAIGHT = MINIRAIL.z1 - MINIRAIL.z0;
const LOOP = 2 * STRAIGHT + 2 * Math.PI * R;

/** Point and heading on the loop at distance s, running south on the east side. */
function at(s: number, out: { x: number; z: number; ry: number }) {
  s = ((s % LOOP) + LOOP) % LOOP;
  const { xEast, xWest, z0, z1 } = MINIRAIL;
  if (s < STRAIGHT) { out.x = xEast; out.z = z0 + s; out.ry = 0; return out; }
  s -= STRAIGHT;
  if (s < Math.PI * R) { const a = s / R; out.x = CX + Math.cos(a) * R; out.z = z1 + Math.sin(a) * R; out.ry = a; return out; }
  s -= Math.PI * R;
  if (s < STRAIGHT) { out.x = xWest; out.z = z1 - s; out.ry = Math.PI; return out; }
  s -= STRAIGHT;
  const a = Math.PI + s / R;
  out.x = CX + Math.cos(a) * R; out.z = z0 + Math.sin(a) * R; out.ry = a;
  return out;
}

const iron = () => mat('#2a2c30', { metalness: 0.6, roughness: 0.4 });
const brass = () => mat('#c9a24a', { metalness: 0.85, roughness: 0.3 });

function part(g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz);
  g.translate(x, y, z);
  return g;
}
const cylZ = (r0: number, r1: number, len: number, seg = 16) => new THREE.CylinderGeometry(r0, r1, len, seg).rotateX(Math.PI / 2);
const cylX = (r: number, len: number, seg = 16) => new THREE.CylinderGeometry(r, r, len, seg).rotateZ(Math.PI / 2);

function add(group: THREE.Object3D, parts: THREE.BufferGeometry[], m: THREE.Material) {
  const mesh = new THREE.Mesh(mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!, m);
  mesh.castShadow = true;
  group.add(mesh);
  return mesh;
}

/** A spoked driving wheel facing x. */
function wheel(r: number, spokes: number) {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(new THREE.TorusGeometry(r * 0.9, r * 0.1, 6, 20).rotateY(Math.PI / 2));
  parts.push(cylX(r * 0.22, 0.16, 10));
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    parts.push(new THREE.BoxGeometry(0.06, r * 0.85, 0.07).translate(0, r * 0.45, 0).rotateX(a));
  }
  return mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)))!;
}

/** The locomotive and tender, built facing +z with the rails at y = 0. */
function locomotive(seed: number) {
  const g = new THREE.Group();
  const ir: THREE.BufferGeometry[] = [], br: THREE.BufferGeometry[] = [], red: THREE.BufferGeometry[] = [], black: THREE.BufferGeometry[] = [];
  const gx = MINIRAIL.gauge / 2;
  // frame and running boards
  ir.push(part(new THREE.BoxGeometry(1.0, 0.35, 7), 0, 0.85, -0.2));
  black.push(part(new THREE.BoxGeometry(1.9, 0.08, 4.4), 0, 1.25, 0.6));
  // boiler with brass bands, smokebox and door
  ir.push(part(cylZ(0.62, 0.62, 4.0, 20), 0, 1.95, 0.9));
  for (const bz of [-0.6, 0.6, 1.8, 2.8]) br.push(part(cylZ(0.645, 0.645, 0.1, 20), 0, 1.95, bz));
  black.push(part(cylZ(0.68, 0.68, 0.9, 20), 0, 1.95, 3.3));
  black.push(part(new THREE.CircleGeometry(0.62, 20), 0, 1.95, 3.76));
  br.push(part(new THREE.TorusGeometry(0.5, 0.04, 4, 20), 0, 1.95, 3.78));
  // diamond stack, steam dome, sand dome, bell, whistle
  black.push(part(new THREE.LatheGeometry([[0.2, 0], [0.18, 0.6], [0.45, 1.0], [0.42, 1.25], [0.2, 1.3]].map(([r, y]) => new THREE.Vector2(r, y)), 14), 0, 2.45, 3.3));
  br.push(part(new THREE.LatheGeometry([[0.32, 0], [0.3, 0.35], [0.22, 0.55], [0.01, 0.62]].map(([r, y]) => new THREE.Vector2(r, y)), 14), 0, 2.5, 0.4));
  br.push(part(new THREE.LatheGeometry([[0.28, 0], [0.26, 0.28], [0.18, 0.44], [0.01, 0.5]].map(([r, y]) => new THREE.Vector2(r, y)), 14), 0, 2.5, 1.9));
  br.push(part(new THREE.LatheGeometry([[0.01, 0], [0.18, 0.02], [0.16, 0.2], [0.07, 0.34], [0.01, 0.36]].map(([r, y]) => new THREE.Vector2(r, y)), 12), 0, 2.62, 1.2));
  br.push(part(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 6), 0.25, 2.65, -0.4));
  // headlamp on the smokebox
  black.push(part(new THREE.BoxGeometry(0.5, 0.5, 0.5), 0, 2.85, 3.4));
  br.push(part(new THREE.CircleGeometry(0.17, 12), 0, 2.85, 3.66));
  // cylinders and steam chests at the front, crossheads and side rods
  for (const s of [-1, 1]) {
    ir.push(part(cylZ(0.28, 0.28, 1.0, 12), s * 0.82, 1.0, 2.5));
    br.push(part(cylZ(0.3, 0.3, 0.08, 12), s * 0.82, 1.0, 3.0));
    ir.push(part(new THREE.BoxGeometry(0.3, 0.3, 0.9), s * 0.82, 1.4, 2.5));
    br.push(part(new THREE.BoxGeometry(0.06, 0.1, 2.4), s * (gx + 0.2), 0.75, -0.6));
    ir.push(part(new THREE.BoxGeometry(0.06, 0.08, 2.3), s * (gx + 0.27), 0.95, 0.9, 0.12));
  }
  // drivers (red, spoked) and the pilot truck wheels
  for (const wz of [-1.4, 0.2]) for (const s of [-1, 1]) red.push(part(wheel(0.7, 12), s * gx, 0.7, wz));
  for (const wz of [1.9, 2.8]) for (const s of [-1, 1]) red.push(part(wheel(0.32, 8), s * gx, 0.32, wz));
  // pilot (cowcatcher): slatted wedge
  for (let k = -3; k <= 3; k++) ir.push(part(new THREE.BoxGeometry(0.08, 0.06, 1.0), k * 0.17, 0.42, 3.95, -0.55, k * 0.12));
  ir.push(part(new THREE.BoxGeometry(1.3, 0.12, 0.12), 0, 0.68, 3.6));
  // cab: low sides, windows, a roof on corner posts
  const cabZ = -2.3;
  red.push(part(new THREE.BoxGeometry(1.7, 1.3, 1.4), 0, 1.75, cabZ));
  black.push(part(new THREE.BoxGeometry(1.72, 0.45, 0.6), 0, 2.2, cabZ + 0.2));
  for (const s of [-1, 1]) for (const pz of [-0.65, 0.65]) ir.push(part(new THREE.BoxGeometry(0.08, 1.2, 0.08), s * 0.8, 3.0, cabZ + pz));
  black.push(part(new THREE.BoxGeometry(2.0, 0.1, 1.8), 0, 3.62, cabZ));
  // tender with coal and a footplate
  const tz = -4.5;
  red.push(part(new THREE.BoxGeometry(1.6, 0.9, 2.6), 0, 1.35, tz));
  br.push(part(new THREE.BoxGeometry(1.65, 0.08, 2.65), 0, 1.82, tz));
  black.push(part(new THREE.SphereGeometry(0.75, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.45, 1.4), 0, 1.8, tz - 0.3));
  for (const wz of [tz - 0.8, tz + 0.8]) for (const s of [-1, 1]) ir.push(part(wheel(0.3, 6), s * gx, 0.3, wz));
  ir.push(part(new THREE.BoxGeometry(1.0, 0.25, 3.2), 0, 0.7, tz));
  add(g, ir, iron());
  add(g, br, brass());
  add(g, red, mat('#7a2a22', { roughness: 0.5, metalness: 0.2 }));
  add(g, black, mat('#18191b', { roughness: 0.45, metalness: 0.4 }));
  // the engineer sits on the front of the tender, knees up in the cab
  g.add(ridersMesh([{ x: 0, y: 1.9, z: tz + 0.6, ry: 0, scale: 0.95 }], seed));
  // a wisp of steam at the stack
  const steam = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), new THREE.MeshStandardMaterial({ color: '#f2f2ee', transparent: true, opacity: 0.35, depthWrite: false, roughness: 1 }));
  steam.position.set(0, 4.0, 3.3);
  g.add(steam);
  return { group: g, steam };
}

/** An open car with high scrolled sides, two benches, four riders. Facing +z. */
function car(seed: number, loaded: boolean) {
  const g = new THREE.Group();
  const L = 5.6, W = 2.7;
  const body = mat(['#3d4a2f', '#5a2626', '#2f3c52'][seed % 3], { roughness: 0.55 });
  const gold = mat('#c9a24a', { metalness: 0.8, roughness: 0.35 });
  // the side: a low middle sweeping up into a curled scroll at the back and a smaller one at the front
  const sh = new THREE.Shape();
  sh.moveTo(-L / 2, 0.9);
  sh.lineTo(L / 2, 0.9);
  sh.quadraticCurveTo(L / 2 + 0.4, 1.6, L / 2 - 0.1, 2.2);
  sh.quadraticCurveTo(L / 2 - 0.6, 2.5, L / 2 - 0.6, 2.0);
  sh.quadraticCurveTo(L / 2 - 0.6, 1.7, 0.6, 1.75);
  sh.quadraticCurveTo(-1.2, 1.8, -L / 2 + 0.4, 2.6);
  sh.quadraticCurveTo(-L / 2 - 0.2, 3.2, -L / 2 - 0.4, 2.6);
  sh.quadraticCurveTo(-L / 2 - 0.6, 1.6, -L / 2, 0.9);
  const sideGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1, curveSegments: 10 });
  sideGeo.rotateY(-Math.PI / 2); // shape x runs along +z
  const sides: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) sides.push(sideGeo.clone().translate(s * (W / 2) + 0.07, 0, 0));
  // floor, back and front panels, benches
  sides.push(new THREE.BoxGeometry(W, 0.2, L).translate(0, 0.95, 0));
  sides.push(new THREE.BoxGeometry(W, 1.5, 0.12).translate(0, 1.7, -L / 2 + 0.05));
  sides.push(new THREE.BoxGeometry(W, 0.6, 0.12).translate(0, 1.3, L / 2 - 0.05));
  add(g, sides, body);
  const trim: THREE.BufferGeometry[] = [];
  for (const s of [-1, 1]) {
    trim.push(new THREE.BoxGeometry(0.06, 0.08, L - 0.4).translate(s * (W / 2 + 0.06), 1.3, 0));
    trim.push(new THREE.TorusGeometry(0.3, 0.05, 4, 12).rotateY(Math.PI / 2).translate(s * (W / 2 + 0.06), 2.55, -L / 2 + 0.1));
    trim.push(new THREE.TorusGeometry(0.2, 0.04, 4, 10).rotateY(Math.PI / 2).translate(s * (W / 2 + 0.06), 2.1, L / 2 - 0.35));
  }
  add(g, trim, gold);
  const wood: THREE.BufferGeometry[] = [];
  for (const bz of [-1.2, 1.0]) {
    wood.push(new THREE.BoxGeometry(W - 0.3, 0.15, 1.0).translate(0, 1.45, bz));
    wood.push(new THREE.BoxGeometry(W - 0.3, 0.9, 0.1).translate(0, 1.95, bz - 0.5));
  }
  add(g, wood, mat('#6b4a2e', { roughness: 0.7 }));
  // running gear
  const ir: THREE.BufferGeometry[] = [new THREE.BoxGeometry(0.9, 0.25, L - 0.6).translate(0, 0.7, 0)];
  for (const wz of [-L / 2 + 1, L / 2 - 1]) for (const s of [-1, 1]) ir.push(wheel(0.3, 6).translate(s * MINIRAIL.gauge / 2, 0.3, wz));
  add(g, ir, iron());
  // couplers
  const cp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 1.2), iron());
  cp.position.set(0, 0.7, L / 2 + 0.4);
  g.add(cp);
  if (loaded) {
    const seats: Seat[] = [];
    let r = seed * 31 + 7;
    const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    for (const bz of [-1.2, 1.0]) for (const sx of [-0.62, 0.62]) if (rnd() > 0.2) seats.push({ x: sx, y: 1.52, z: bz + 0.05, ry: 0, scale: 0.86 });
    g.add(ridersMesh(seats, seed + 11));
  }
  return g;
}

/** Track, train and water column; returns the per-frame update. */
export function buildMiniRail(ctx: BuildCtx) {
  const { root } = ctx;
  const { railTop, gauge } = MINIRAIL;
  // --- track: rails on ties, set into the boardwalk
  const rails: THREE.BufferGeometry[] = [], ties: THREE.BufferGeometry[] = [];
  const p = { x: 0, z: 0, ry: 0 }, q = { x: 0, z: 0, ry: 0 };
  const step = 1;
  for (let s = 0; s < LOOP; s += step) {
    at(s, p); at(s + step, q);
    const len = Math.hypot(q.x - p.x, q.z - p.z);
    const hd = Math.atan2(q.x - p.x, q.z - p.z);
    for (const side of [-1, 1]) {
      const ox = Math.cos(hd) * side * gauge / 2, oz = -Math.sin(hd) * side * gauge / 2;
      rails.push(new THREE.BoxGeometry(0.1, 0.14, len + 0.02).rotateY(hd).translate((p.x + q.x) / 2 + ox, railTop - 0.07, (p.z + q.z) / 2 + oz));
    }
  }
  for (let s = 0; s < LOOP; s += 1.5) {
    at(s, p);
    const hd = Math.atan2(at(s + 0.5, q).x - p.x, q.z - p.z);
    ties.push(new THREE.BoxGeometry(2.1, 0.08, 0.45).rotateY(hd).translate(p.x, 0.04, p.z));
  }
  const railMesh = new THREE.Mesh(mergeGeometries(rails)!, mat('#5d5a55', { metalness: 0.7, roughness: 0.35 }));
  const tieMesh = new THREE.Mesh(mergeGeometries(ties)!, mat('#5a4634', { roughness: 0.95 }));
  railMesh.receiveShadow = tieMesh.receiveShadow = true;
  root.add(railMesh, tieMesh);

  // --- the station: water column with its bucket (4a12415), a bench and a ticket box
  const stationS = 60; // on the east straight, abreast of the Illusions front
  at(stationS, p);
  const wc = new THREE.Group();
  wc.position.set(p.x - 2.6, 0, p.z);
  const wcIron = mat('#2c2b29', { metalness: 0.5, roughness: 0.5 });
  wc.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.2, 0.7).translate(0, 2.1, 0), wcIron));
  wc.add(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.5, 10).translate(0, 4.3, 0), wcIron));
  wc.add(new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.06, 4, 12).translate(0.36, 3.4, 0).rotateY(Math.PI / 2), brass()));
  wc.add(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 0.75, 10, 1, true).translate(-0.9, 0.38, 0.6), mat('#9a9690', { metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide })));
  for (const c of wc.children) c.castShadow = true;
  root.add(wc);
  ctx.solid(wc.position.x, wc.position.z, 0.8, 0.8, 0, 4.6);
  const booth = new THREE.Group();
  booth.position.set(p.x - 4.2, 0, p.z + 14);
  booth.add(new THREE.Mesh(new THREE.BoxGeometry(3, 4.2, 3).translate(0, 2.1, 0), mat('#e9e2d0')));
  booth.add(new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.3, 3.6).translate(0, 4.35, 0), mat('#8a7a66')));
  booth.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 0.1).translate(0.2, 2.8, 1.52).rotateY(Math.PI / 2), mat('#2b2a28')));
  for (const c of booth.children) c.castShadow = true;
  root.add(booth);
  ctx.solid(booth.position.x, booth.position.z, 3, 3, 0, 4.5);
  ctx.bulbs.add(booth.position.x, 4.8, booth.position.z);

  // --- the train: engine and tender, then seven cars
  const train = new THREE.Group();
  train.userData.dynamic = true;
  root.add(train);
  const loco = locomotive(5);
  train.add(loco.group);
  const cars: THREE.Group[] = [];
  for (let i = 0; i < 7; i++) {
    const c = car(i, i < 6);
    train.add(c);
    cars.push(c);
  }
  const LOCO_FRONT = 3.2, LOCO_BACK = 6.2, CAR_PITCH = 6.8;
  let s = stationS + 20;
  let wait = 0;
  let puff = 0;
  const place = (o: THREE.Object3D, sc: number) => {
    at(sc, p);
    // aim along the chord between points ahead and behind, so cars sit right on the curves
    const a = at(sc + 1.4, { x: 0, z: 0, ry: 0 }), b = at(sc - 1.4, { x: 0, z: 0, ry: 0 });
    o.position.set(p.x, 0, p.z);
    o.rotation.y = Math.atan2(a.x - b.x, a.z - b.z);
  };
  const update = (dt: number) => {
    dt = Math.min(dt, 0.1);
    // run at a walking pace, slowing into the station and resting there
    const toStation = (((stationS + LOCO_FRONT - s) % LOOP) + LOOP) % LOOP;
    let v = 7;
    if (wait > 0) {
      wait -= dt; v = 0;
      if (wait <= 0) s += 0.5; // pull out past the stop
    } else if (toStation < 30) {
      v = Math.max(1.2, toStation * 0.3);
      if (toStation < 0.3) { wait = 14; v = 0; s = stationS + LOCO_FRONT; trip = false; }
    }
    s += v * dt;
    place(loco.group, s - 0.4);
    cars.forEach((c, i) => place(c, s - LOCO_BACK - 3.4 - i * CAR_PITCH));
    // steam: a puff that rises and fades, faster when running
    puff += dt * (0.6 + v * 0.25);
    const t = puff % 1;
    loco.steam.position.set(0, 4.0 + t * 2.2, 3.3 - t * v * 0.25);
    loco.steam.scale.setScalar(0.6 + t * 1.8);
    (loco.steam.material as THREE.MeshStandardMaterial).opacity = 0.4 * (1 - t);
  };
  // The last car runs empty: the visitor's seat (see src/rides.ts), on its front bench.
  let trip = false;
  const seat = eye(cars[cars.length - 1], 0, 3.9, 1.0, Math.PI);
  at(stationS, p);
  registerRide({
    id: 'minirail',
    name: 'The Miniature Railway',
    note: 'Behind the little live-steam engine, once round the loop down the east walk.',
    board: [{ x: p.x, y: 0, z: p.z - 20, r: 30 }],
    stand: { x: p.x + 5, y: 0, z: p.z - 30, yaw: Math.PI / 2 },
    exit: { x: p.x + 5, y: 0, z: p.z - 30, yaw: 0 },
    begin() { s = stationS + LOCO_FRONT; wait = 3; trip = true; },
    seat: () => (trip ? seat : null),
  });

  update(0);
  return { update };
}
