import * as THREE from 'three';
import { extraFloors, mat } from '../kit';
import { INDOOR_LOD, ridersMesh, Seat } from '../look/crowd';
import { Frame } from './frame';
import { makeFire } from './hotelfire';
import { gold, dressWall } from './common';
import { scenery, signMat, windowsMat } from './ornament';

// Behind the Fighting the Flames / San Francisco Earthquake front: the open-air
// arena, walk-in. A stair in the centre tower climbs to the top of the stands,
// and from there visitors look down on the street set.
//
// Sources: the Smith's Magazine photograph of Sept. 1905 (smiths1905-flames-
// interior), taken from the stands: a tall dark hotel with a heavy cornice and
// an extension ladder against it, lower buildings either side, one lettered
// WORLD, a low shed in front, and horses and apparatus in the street. The
// History of Coney Island (1904) lists the cast: a city square with houses and
// a hotel in the foreground; four engines and hose wagons, an extension ladder
// truck, a water tower, an ambulance and a battalion chief's wagon. The rest
// (how the apparatus stands, the stair) is our arrangement.

/** Door and passage through the front, shared with buildFlames. */
export const FLAMES_DOOR = { w: 8, h: 10, half: 5, ceil: 28 };

const RED = '#9b231c';

/** A horse, merged into one geometry: body, neck, head, legs and tail. Faces +z. */
export function horseGeo() {
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0) => {
    g.rotateX(rx);
    g.translate(x, y, z);
    parts.push(g.toNonIndexed());
  };
  add(new THREE.SphereGeometry(1, 10, 8).scale(1.05, 1.2, 2.9), 0, 4.3, 0);
  add(new THREE.CylinderGeometry(0.45, 0.75, 2.8, 8), 0, 5.7, 2.5, 0.7);
  add(new THREE.BoxGeometry(0.7, 0.8, 2).translate(0, 0, 0.6), 0, 6.6, 3.5, 0.9);
  for (const [lx, lz] of [[-0.6, 1.9], [0.6, 1.9], [-0.6, -1.9], [0.6, -1.9]]) add(new THREE.CylinderGeometry(0.28, 0.2, 3.4, 6), lx, 1.7, lz);
  add(new THREE.ConeGeometry(0.35, 2.4, 6), 0, 3.6, -3.1, -2.6);
  const n = parts.reduce((a, g) => a + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const g of parts) {
    g.computeVertexNormals();
    pos.set(g.attributes.position.array as Float32Array, o * 3);
    nor.set(g.attributes.normal.array as Float32Array, o * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  return out;
}

function wheel(f: Frame, r: number, x: number, y: number, z: number, m: THREE.Material) {
  f.mesh(new THREE.TorusGeometry(r, 0.12, 5, 16).rotateY(Math.PI / 2), m, x, y + r, z);
}

export function flamesInterior(f: Frame, W: number, D: number, z: number, fd: number) {
  const az0 = z - fd, az1 = -D / 2;
  const ad = az0 - az1;
  const fence = mat('#d6cdbb');
  for (const s of [-1, 1]) {
    f.box(1.5, 28, ad, fence, s * (W / 2 - 0.75), 0, (az0 + az1) / 2);
    f.solid(s * (W / 2 - 0.75), (az0 + az1) / 2, 1.5, ad, 0, 30);
    dressWall(f, (s * W) / 2, (az0 + az1) / 2 - ad / 2, (s * W) / 2, (az0 + az1) / 2 + ad / 2, s, 0, 28, { windows: false, bay: 12 });
  }
  f.box(W, 28, 1.5, fence, 0, 0, az1 + 0.75);
  f.solid(0, az1 + 0.75, W, 1.5, 0, 30);

  // --- The stair up through the tower --------------------------------------------
  const { half: PW, ceil: PH } = FLAMES_DOOR;
  const ROWS = 10, RISE = 1.8, TREAD = 2.6;
  const top = ROWS * RISE; // 18 ft, the top row
  const s0 = z - 3, nSteps = 12, run = (s0 - az0) / nSteps;
  const stepM = mat('#7b6a55');
  for (let i = 0; i < nSteps; i++) {
    const h = ((i + 1) * top) / nSteps;
    f.box(PW * 2, h, run, stepM, 0, 0, s0 - run * (i + 0.5));
  }
  const lining = mat('#7b6a55');
  for (const s of [-1, 1]) {
    f.box(0.3, PH, z - az0, lining, s * (PW - 0.15), 0, (z + az0) / 2);
    f.solid(s * PW, (z + az0) / 2, 0.6, z - az0, 0, PH);
    // a hand rail and gas lamps up the stair
    const len = Math.hypot(s0 - az0, top);
    const rail = f.box(0.25, 0.25, len, gold(), s * (PW - 0.5), top / 2 + 3, (s0 + az0) / 2);
    rail.rotation.x = Math.atan2(top, s0 - az0);
    for (const t of [0.25, 0.75]) {
      const lz = s0 - (s0 - az0) * t;
      f.sphere(0.45, mat('#ffe2a0', { emissive: '#ffcf70', emissiveIntensity: 1.4 }), s * (PW - 0.6), top * t + 8, lz, 8);
    }
  }
  f.box(PW * 2, 0.4, z - az0, lining, 0, PH - 0.4, (z + az0) / 2);

  // --- The stands --------------------------------------------------------------------
  const BW = W * 0.8;
  const riser = lining, plank = mat('#9a8466', { roughness: 0.9 });
  for (let r = 0; r < ROWS; r++) {
    const zf = az0 - TREAD * (ROWS - r), h = RISE * (r + 1);
    for (const s of [-1, 1]) {
      f.box(BW / 2 - 1, h - 0.25, TREAD, riser, s * (BW / 4 + 0.5), 0, zf + TREAD / 2);
      f.box(BW / 2 - 1, 0.25, TREAD + 0.1, plank, s * (BW / 4 + 0.5), h - 0.25, zf + TREAD / 2);
    }
    f.box(2, h - 0.25, TREAD, riser, 0, 0, zf + TREAD / 2);
    f.box(2, 0.25, TREAD + 0.1, plank, 0, h - 0.25, zf + TREAD / 2);
  }
  // the end walls of the stands, and a rail along the front
  for (const s of [-1, 1]) {
    f.box(0.6, top + 3.5, ROWS * TREAD, riser, s * BW / 2, 0, az0 - (ROWS * TREAD) / 2);
    f.solid(s * BW / 2, az0 - (ROWS * TREAD) / 2, 0.8, ROWS * TREAD, 0, top + 8);
  }
  const zRail = az0 - ROWS * TREAD - 0.8;
  f.box(BW, 0.3, 0.3, gold(), 0, 3.4, zRail);
  for (let x = -BW / 2; x <= BW / 2 + 0.1; x += 6) f.box(0.3, 3.4, 0.3, gold(), x, 0, zRail);
  f.solid(0, zRail, W, 0.8, 0, 8);
  // and a rail round the stair mouth at the top
  for (const s of [-1, 1]) f.box(0.25, 0.25, 3, gold(), s * PW, top + 3, az0 - 1.5);

  const inv = (wx: number, wz: number) => {
    const o = f.w(0, 0, 0), ax = f.w(1, 0, 0), azv = f.w(0, 0, 1);
    const dx = wx - o.x, dz = wz - o.z;
    return { x: dx * (ax.x - o.x) + dz * (ax.z - o.z), z: dx * (azv.x - o.x) + dz * (azv.z - o.z) };
  };
  extraFloors.push((wx, wz) => {
    const p = inv(wx, wz);
    if (Math.abs(p.x) < PW && p.z <= s0 && p.z > az0) {
      const i = Math.min(nSteps - 1, Math.floor((s0 - p.z) / run));
      return f.base + ((i + 1) * top) / nSteps;
    }
    if (Math.abs(p.x) < BW / 2 && p.z <= az0 && p.z > az0 - ROWS * TREAD) {
      const r = Math.min(ROWS - 1, Math.floor((p.z - (az0 - ROWS * TREAD)) / TREAD));
      return f.base + RISE * (r + 1);
    }
    return null;
  });

  // the audience on the benches, facing the street
  const groups: Seat[][] = [[], []];
  for (let r = 0; r < ROWS; r++) {
    const zf = az0 - TREAD * (ROWS - r), h = RISE * (r + 1);
    for (let x = -BW / 2 + 1.4; x < BW / 2 - 1; x += 2.3) {
      if (Math.abs(x) < (r === ROWS - 1 ? PW + 1 : 2.6)) continue;
      const q = Math.sin(x * 12.9898 + r * 78.233) * 43758.5453;
      if (q - Math.floor(q) > 0.62 - r * 0.03) continue;
      groups[x < 0 ? 0 : 1].push({ x: x + (q % 0.4), y: h, z: zf + 0.7, ry: Math.PI });
    }
  }

  // --- The street set ----------------------------------------------------------------
  f.box(W - 3, 0.3, ad - ROWS * TREAD - 2, mat('#8f877a', { roughness: 1 }), 0, 0, az1 + (ad - ROWS * TREAD - 2) / 2);
  // the kerbs and the pavement in front of the houses
  const hz = az1 + 22, front = hz + 13;
  f.box(W - 3, 0.6, 7, mat('#a39b8c', { roughness: 1 }), 0, 0, front + 3.5);
  // painted street of buildings along the back wall
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(W - 4, 50), new THREE.MeshStandardMaterial({ map: scenery('street'), roughness: 1 }));
  backdrop.position.set(0, 25, az1 + 2);
  f.add(backdrop);

  // the hotel: six iron storeys, a heavy cornice and a lantern on the roof, as in the photograph
  const hotel = windowsMat(6, 6, '#6f665c', '#1f1b18');
  f.box(36, 70, 26, hotel, 0, 0, hz);
  f.box(38.4, 2.2, 28.4, mat('#4f463e'), 0, 70, hz);
  for (let x = -18; x <= 18; x += 2) f.box(0.8, 1.2, 1, mat('#4f463e'), x, 68.8, front + 0.4);
  f.box(9, 6, 7, mat('#4f463e'), 10, 72.2, hz - 4);
  f.box(10, 1, 8, mat('#1d1a18'), 10, 78.2, hz - 4);
  const hsign = new THREE.Mesh(new THREE.PlaneGeometry(22, 3), signMat('GRAND HOTEL', { w: 1024, h: 140, bg: '#1f1b18', fg: '#e8dcc0' }));
  hsign.position.set(0, 16.4, front + 0.25);
  f.add(hsign);
  // ground floor: a portico on iron columns
  for (let x = -15; x <= 15; x += 6) f.cyl(0.4, 0.4, 12, mat('#1d1a18'), x, 0, front + 3, 8);
  f.box(34, 1, 4, mat('#1d1a18'), 0, 12, front + 2);
  // fire escape balconies
  for (let y = 12; y < 70; y += 11.5) {
    f.box(10, 0.4, 3, mat('#1d1a18'), 8, y, front + 1.5);
    f.box(10, 2.4, 0.15, mat('#1d1a18'), 8, y + 0.4, front + 3);
  }
  // the neighbours: WORLD newspaper offices on the left, lower houses with dormers on the right
  const nb: [number, number, number, string][] = [[-43, 22, 46, '#7d7266'], [-26, 12, 52, '#8a7e70'], [27, 16, 50, '#7d7266'], [45, 18, 38, '#8a7e70']];
  for (const [x, w, h, c] of nb) f.box(w, h, 16, windowsMat(Math.round(w / 6), Math.round(h / 10), c), x, 0, hz + 2);
  const world = (y: number, w: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 3.2), signMat('WORLD', { w: 512, h: 80, bg: '#efe6d0', fg: '#1d1a17' }));
    m.position.set(-46, y, hz + 10.2);
    f.add(m);
  };
  world(30, 14); world(20, 12);
  for (const x of [38, 45, 52]) {
    const dor = new THREE.Mesh(new THREE.ConeGeometry(1.8, 3, 4), mat('#4f463e'));
    dor.position.set(x, 39.5, hz + 9.6);
    dor.rotation.y = Math.PI / 4;
    f.add(dor);
  }
  // the low shed in the foreground, left, with a footbridge over to the hotel
  f.box(18, 9, 10, mat('#c8bfae'), -24, 0, front + 10);
  f.box(19, 0.8, 11, mat('#4f463e'), -24, 9, front + 10);
  f.box(8, 0.6, 6, mat('#1d1a18'), -12, 16, front + 4);
  f.solid(0, (az1 + front + 15) / 2, W, front + 15 - az1, 0, 80);

  // --- Fire apparatus and firemen ---------------------------------------------------------
  const red = mat(RED, { roughness: 0.6 }), black = mat('#1d1a18'), wood = lining;
  const brass = gold();
  const horse = horseGeo();
  const coats = ['#5a3a26', '#1d1a18', '#5a3a26', '#c8bfae'].map((c) => mat(c));
  const team = (x: number, zz: number, ry: number, n: number, k: number) => {
    for (let i = 0; i < n; i++) {
      const ox = (i - (n - 1) / 2) * 2.6;
      const h = f.mesh(horse, coats[(k + i) % 4], x + Math.cos(ry) * ox, 0, zz - Math.sin(ry) * ox);
      h.rotation.y = ry;
    }
  };
  /** Place a part given in a vehicle's own frame (facing +z) at (x, zz) turned by ry. */
  const part = (geo: THREE.BufferGeometry, m: THREE.Material, px: number, py: number, pz: number, x: number, zz: number, ry: number) =>
    f.mesh(geo, m, x + Math.cos(ry) * px + Math.sin(ry) * pz, py, zz - Math.sin(ry) * px + Math.cos(ry) * pz, ry);
  const wheelGeo = (r: number) => new THREE.TorusGeometry(r, 0.14, 5, 16).rotateY(Math.PI / 2);
  // steam engines: brass boiler, stack, frame and wheels, a glow in the firebox
  const engine = (x: number, zz: number, ry: number, k: number) => {
    part(new THREE.CylinderGeometry(1.5, 1.5, 6, 14), brass, 0, 5.4, -2.5, x, zz, ry);
    part(new THREE.CylinderGeometry(0.6, 0.8, 3, 10), black, 0, 9.9, -2.5, x, zz, ry);
    part(new THREE.BoxGeometry(3.4, 1, 10), red, 0, 2.8, 0, x, zz, ry);
    part(new THREE.BoxGeometry(3, 1.6, 2.6), red, 0, 4.1, 3, x, zz, ry);
    part(new THREE.BoxGeometry(1.4, 1, 0.2), mat('#ff8a3a', { emissive: '#ff6a10', emissiveIntensity: 1.6 }), 0, 3.2, -5.05, x, zz, ry);
    for (const [wx, wz, r] of [[-1.9, -3.6, 2.4], [1.9, -3.6, 2.4], [-1.9, 3, 1.8], [1.9, 3, 1.8]]) part(wheelGeo(r), black, wx, r, wz, x, zz, ry);
    team(x + Math.sin(ry) * 9.5, zz + Math.cos(ry) * 9.5, ry, 3, k);
  };
  // apparatus stand in the street facing across it, the hotel behind
  const sz = front + 26;
  engine(-38, sz, Math.PI / 2, 0);
  engine(30, sz + 4, -Math.PI / 2, 1);
  // hose wagons: a red box with a hose reel
  for (const [x, zz, ry, k] of [[-14, sz + 12, Math.PI / 2, 2], [48, sz - 4, -Math.PI / 2, 3]] as const) {
    part(new THREE.BoxGeometry(3.2, 2, 8), red, 0, 4.2, 0, x, zz, ry);
    part(new THREE.CylinderGeometry(1.4, 1.4, 2.8, 12).rotateZ(Math.PI / 2), plank, 0, 6.6, -1.5, x, zz, ry);
    for (const [wx, wz] of [[-1.8, -2.8], [1.8, -2.8], [-1.8, 2.8], [1.8, 2.8]]) part(wheelGeo(1.9), black, wx, 1.9, wz, x, zz, ry);
    team(x + Math.sin(ry) * 7.5, zz + Math.cos(ry) * 7.5, ry, 2, k);
  }
  // the extension ladder truck, its ladder raised against the hotel's fifth floor
  const lx = -6, lz0 = front + 17;
  f.box(4, 2.4, 22, red, lx, 1.6, lz0 + 6);
  for (const wz of [lz0 - 3, lz0 + 15]) for (const s of [-1, 1]) wheel(f, 1.9, lx + s * 2.2, 0, wz, black);
  team(lx, lz0 + 22, 0, 2, 1);
  {
    const yb = 4.4, yt = 56, zt = front + 0.6;
    const len = Math.hypot(yt - yb, lz0 - zt), ang = Math.atan2(lz0 - zt, yt - yb);
    for (const s of [-1, 1]) f.mesh(new THREE.BoxGeometry(0.35, len, 0.45), wood, lx + s * 1.3, (yb + yt) / 2, (lz0 + zt) / 2).rotation.x = -ang;
    for (let k = 1; k < len; k += 1.6) {
      const t = k / len;
      f.box(2.6, 0.18, 0.18, wood, lx, yb + (yt - yb) * t, lz0 + (zt - lz0) * t);
    }
  }
  // the water tower: a tall mast throwing a stream into the burning top floors
  const wx = 18, wz = front + 18;
  f.box(4, 2.2, 14, red, wx, 1.6, wz);
  f.cyl(0.6, 0.7, 40, lining, wx, 3.8, wz, 8);
  f.cyl(0.35, 0.2, 3, brass, wx, 43.8, wz - 0.8, 8).rotation.x = -0.9;
  {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      pts.push(new THREE.Vector3(wx - 6 * t, 45 + 14 * t - 16 * t * t, wz - 2 - (wz - 2 - front - 1) * t));
    }
    const stream = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.35, 6), new THREE.MeshStandardMaterial({ color: '#e8f0f4', transparent: true, opacity: 0.55, roughness: 0.2, depthWrite: false }));
    f.add(stream);
  }
  team(wx, wz + 11, 0, 2, 2);
  // the ambulance and the battalion chief's wagon, standing off to the right
  f.box(5, 6, 9, mat('#c8bfae'), 52, 1.8, sz + 12);
  const amb = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.4), signMat('AMBULANCE', { w: 512, h: 120, bg: '#e9e3d6', fg: '#7a1d18' }));
  amb.position.set(49.4, 6.2, sz + 12); amb.rotation.y = -Math.PI / 2; f.add(amb);
  for (const wz2 of [sz + 9, sz + 15]) for (const s of [-1, 1]) wheel(f, 1.8, 52 + s * 2.6, 0, wz2, black);
  team(52, sz + 4, Math.PI, 2, 0);
  f.box(3, 1.2, 5, red, -50, 2.6, sz + 8);
  for (const s of [-1, 1]) wheel(f, 2, -50 + s * 1.7, 0, sz + 8, black);
  team(-50, sz + 2.5, Math.PI, 1, 3);
  // hose lines from the engines to the hotel door
  const hoseM = plank;
  for (const [x0, z0] of [[-38, sz + 2], [30, sz + 6], [-12, sz + 10]]) {
    const pts = [new THREE.Vector3(x0, 0.4, z0), new THREE.Vector3(x0 * 0.6, 0.4, z0 - 8), new THREE.Vector3(x0 * 0.2, 0.4, front + 6), new THREE.Vector3(x0 * 0.1, 0.4, front + 3.5)];
    f.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.25, 5), hoseM));
  }
  // firemen in dark blue, and a few people at the upper windows awaiting rescue
  const men: Seat[] = [];
  const spots: [number, number, number][] = [[-30, sz - 4, 0.4], [-26, sz - 6, -0.3], [-6, sz - 10, Math.PI], [-4, front + 5, Math.PI], [6, front + 6, Math.PI],
    [14, sz - 2, 0.2], [22, sz - 6, 2.6], [36, sz - 2, -0.6], [-16, front + 7, Math.PI], [10, sz + 2, 3], [-44, sz + 4, 1.2], [44, sz + 2, -1.2]];
  for (const [x, zz, ry] of spots) men.push({ x, y: 0.3, z: zz, ry, standing: true, suit: '#1d2433', sex: 'man' });
  // one fireman part-way up the ladder, and inmates at the burning windows
  men.push({ x: lx, y: 30, z: lz0 + (front + 0.6 - lz0) * 0.5, ry: Math.PI, standing: true, suit: '#1d2433', sex: 'man' });
  for (const [x, y] of [[-9, 47], [3, 47], [-15, 58.5], [9, 58.5]]) men.push({ x, y, z: front - 0.6, ry: 0, standing: true, sex: x > 0 ? 'woman' : 'man' });
  groups[0].push(...men);
  groups.forEach((g, i) => f.add(ridersMesh(g, 610 + i, INDOOR_LOD), true));

  // the hotel's top floors alight, as the show set them every night: windows
  // glowing from inside, scorch above them, flames out of the windows and roof
  const ember = mat('#ff7a2a', { emissive: '#ff5a10', emissiveIntensity: 2.2, roughness: 1 });
  const scorch = mat('#1d1916', { roughness: 1 });
  for (const fy of [47, 58.5]) for (let k = 0; k < 6; k++) {
    const wxx = -15 + k * 6;
    f.box(3.2, 5.4, 0.3, ember, wxx, fy, front + 0.05);
    f.box(4.4, 3, 0.2, scorch, wxx, fy + 5.6, front + 0.1);
  }
  const fire = makeFire([
    { x: 0, y: 72.2, z: hz, sx: 30, sz: 20, h: 22 },
    { x: 0, y: 58.5, z: front + 0.8, sx: 32, sz: 0.6, h: 11 },
    { x: 0, y: 47, z: front + 0.8, sx: 32, sz: 0.6, h: 9 },
  ], 1.4);
  f.add(fire.group, true);
  return fire.update;
}
