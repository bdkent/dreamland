import * as THREE from 'three';
import { ActorOpts, actors } from './actors';
import { rng } from './carving';
import { Frame } from './frame';
import { glow, lit } from './interior';
import { cloth, gunsmoke, playhouse, pulse } from './playhouse';

// The two big stage spectacles whose halls are built from written accounts:
// Our Boys in Blue (1904) and, at Ellis' Orient (1907), the Feast of Belshazzar
// and the Destruction of Babylon. J. Stanton describes what each one showed;
// how the scenes were set is ours.

type Door = { x: number; z: number; w: number; h: number };
type Tick = (dt: number) => void;

/** A group whose parts move, kept out of the merges. */
function mover(f: Frame, x: number, y: number, z: number) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.userData.dynamic = true;
  f.add(g, true);
  return g;
}
function put(g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = true;
  o.userData.dynamic = true;
  g.add(o);
  return o;
}

// --- Our Boys in Blue -----------------------------------------------------------------
/**
 * The army's three branches on one stage, each taking its turn: the infantry
 * marches across, the field battery fires, and the great coast gun rises over
 * its parapet and answers a fleet.
 */
export function boysInBlue(f: Frame, x: number, w: number, door: Door, z1: number, h: number): Tick {
  const sea = cloth(2048, 512, (g) => {
    const r = rng(1898), s = g.createLinearGradient(0, 0, 0, 400);
    s.addColorStop(0, '#5f8fbd'); s.addColorStop(0.7, '#c4d6dc'); s.addColorStop(1, '#efe3c4');
    g.fillStyle = s; g.fillRect(0, 0, 2048, 512);
    for (let i = 0; i < 26; i++) { const cx = r() * 2048, cy = 40 + r() * 170; g.fillStyle = 'rgba(255,250,238,.35)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(cx + k * 26 - 60, cy + r() * 14, 40, 14 + r() * 10, 0, 0, 7); g.fill(); } }
    // sea on the right, hills and a camp on the left
    g.fillStyle = '#3f6f86'; g.fillRect(0, 330, 2048, 182); g.fillStyle = 'rgba(230,240,240,.35)'; for (let i = 0; i < 130; i++) g.fillRect(1050 + r() * 1000, 336 + r() * 170, 20 + r() * 50, 2);
    for (const [c, y, a] of [['#8fa08a', 300, 46], ['#728a60', 334, 34], ['#8a8a4c', 372, 20]] as [string, number, number][]) {
      g.fillStyle = c; g.beginPath(); g.moveTo(0, 512);
      for (let px = 0; px <= 1240; px += 40) g.lineTo(px, y - a * Math.sin(px * 0.006 + y) * (1 - px / 1400) + (px / 1240) ** 4 * 120);
      g.lineTo(1300, 512); g.fill();
    }
    g.fillStyle = '#efe7d2'; for (let k = 0; k < 15; k++) { const px = 60 + k * 58, py = 384 + (k % 3) * 14; g.beginPath(); g.moveTo(px, py); g.lineTo(px + 17, py - 28); g.lineTo(px + 34, py); g.fill(); g.fillStyle = k % 2 ? '#efe7d2' : '#e2d8be'; }
  }, 0.6);
  const st = playhouse(f, { x, w, z0: door.z - 0.2, z1, h, wall: '#3f5684', velvet: '#8c2a2a', door, stage: { d: 30, y: 3, w: 38, h: 17 }, rows: 9, seed: 1898, back: sea, boards: '#8a7a4c', full: 0.6 });
  const y = st.y, zs = st.zs;
  const olive = lit('#5b6444', 0.3), steel = lit('#4b5054', 0.22, { metalness: 0.55, roughness: 0.4 }), stone = lit('#a9a08c', 0.32), canvas = lit('#e3d9be', 0.4), wood = lit('#6a4a2c', 0.28), brass = lit('#c89a43', 0.4, { metalness: 0.5, roughness: 0.35 });

  // camp at the left: wall tents, stacked arms, the colours
  for (const [tx, tz] of [[-16, -17], [-10.6, -19], [-17, -23.5]]) {
    const s = new THREE.Shape([new THREE.Vector2(-2.3, 0), new THREE.Vector2(2.3, 0), new THREE.Vector2(2.4, 1.6), new THREE.Vector2(0, 4.6), new THREE.Vector2(-2.4, 1.6)]);
    f.mesh(new THREE.ExtrudeGeometry(s, { depth: 4.6, bevelEnabled: false }), canvas, x + tx, y, zs + tz - 4.6);
    f.mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.7, 0), new THREE.Vector2(0.7, 0), new THREE.Vector2(0, 3.7)])), wood, x + tx, y, zs + tz + 0.03);
  }
  for (const sx of [-12.6, -8.2]) for (let k = 0; k < 3; k++) { const a = (k / 3) * 6.28, r = f.cyl(0.05, 0.07, 4, steel, x + sx + Math.cos(a) * 0.5, y, zs - 13.4 + Math.sin(a) * 0.5, 5); r.rotation.set(-Math.sin(a) * 0.25, 0, Math.cos(a) * 0.25); }
  f.cyl(0.1, 0.13, 13, wood, x - 5.5, y, zs - 23, 7);
  const flagM = cloth(152, 80, (g) => { for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? '#f2ead6' : '#a8322c'; g.fillRect(0, (i * 80) / 13, 152, 80 / 13 + 1); } g.fillStyle = '#26376a'; g.fillRect(0, 0, 64, 43); g.fillStyle = '#f2ead6'; for (let i = 0; i < 45; i++) g.fillRect(5 + (i % 9) * 6.6, 4 + Math.floor(i / 9) * 8, 2.4, 2.4); }, 0.5, { side: THREE.DoubleSide });
  const colours = put(mover(f, x - 5.4, y + 10.6, zs - 23), new THREE.PlaneGeometry(5.4, 2.9, 14, 4).translate(2.7, 0, 0), flagM);
  const rest = colours.geometry.attributes.position.clone();

  // the infantry: two ranks at the slope, led by an officer; they cross and return
  const blue: Partial<ActorOpts> = { coat: '#2e4470', trousers: '#8a7b55', hat: 'campaign', hatColor: '#9a8558' };
  const ranks: ActorOpts[] = [{ x: 7.4, y: 0, z: 0.8, ry: Math.PI / 2, ...blue, holds: 'sword', right: [1.4, 0.1], pose: 'stride' }, { x: -7.6, y: 0, z: 1, ry: Math.PI / 2, ...blue, pose: 'stride' }];
  for (let i = 0; i < 6; i++) for (const q of [0, 2]) ranks.push({ x: 5 - i * 2.1, y: 0, z: q, ry: Math.PI / 2, ...blue, pose: 'stride', holds: 'rifle', right: [1.1, 0.05], left: [i % 2 ? 0.4 : -0.3, 0.1] });
  const platoon = mover(f, x, y, zs - 5.5);
  platoon.add(actors(ranks));

  // the field battery in the middle: a three inch gun with its crew
  const wheel = (g: THREE.Object3D, wx: number, wy: number, wz: number, R = 1.5) => {
    put(g, new THREE.TorusGeometry(R, 0.12, 6, 24).rotateY(Math.PI / 2), olive, wx, wy, wz); put(g, new THREE.CylinderGeometry(0.22, 0.22, 0.5, 10).rotateZ(Math.PI / 2), olive, wx, wy, wz);
    for (let k = 0; k < 6; k++) put(g, new THREE.BoxGeometry(0.1, R * 2, 0.14).rotateX((k * Math.PI) / 6), olive, wx, wy, wz);
  };
  const gun = mover(f, x + 0.5, y, zs - 15.5);
  gun.rotation.y = 0.5;
  const field = new THREE.Group();
  field.userData.dynamic = true;
  gun.add(field);
  for (const s of [-1, 1]) wheel(field, s * 1.6, 1.5, 0);
  put(field, new THREE.CylinderGeometry(0.1, 0.1, 3.4, 8).rotateZ(Math.PI / 2), steel, 0, 1.5, 0);
  put(field, new THREE.CylinderGeometry(0.2, 0.32, 6, 14).rotateX(Math.PI / 2), steel, 0, 2.2, -1.6); put(field, new THREE.CylinderGeometry(0.17, 0.17, 3, 10).rotateX(Math.PI / 2), olive, 0, 1.8, -0.8);
  put(field, new THREE.BoxGeometry(0.5, 0.35, 5).rotateX(-0.27), olive, 0, 0.95, 2.4); for (const s of [-1, 1]) put(field, new THREE.BoxGeometry(1, 2, 0.08), olive, s * 0.8, 1.9, -0.4);
  gun.add(actors([
    { x: -1.7, y: 0, z: 1.5, ry: Math.PI, ...blue, pose: 'kneel', right: [1.5, 0] }, { x: 1.8, y: 0, z: 2.4, ry: Math.PI + 0.3, ...blue, left: [1.3, 0.1], right: [1.2, 0] },
    { x: 3.4, y: 0, z: 3.6, ry: Math.PI + 0.4, ...blue, right: [2.7, 0.1] }, { x: -3.4, y: 0, z: 3.6, ry: Math.PI - 0.5, ...blue, left: [0.9, 0], right: [0.9, 0] },
  ]));
  const limber = mover(f, x + 5.4, y, zs - 19.5);
  limber.rotation.y = 0.9;
  for (const s of [-1, 1]) wheel(limber, s * 1.6, 1.5, 0);
  put(limber, new THREE.BoxGeometry(2.6, 1.3, 1.6), olive, 0, 2.5, 0); put(limber, new THREE.BoxGeometry(0.2, 0.2, 5), wood, 0, 1.6, 3);
  const fieldShot = gunsmoke(gun, 0, 2.3, -5.2, new THREE.Vector3(0, 0, -1), 0.9);

  // coast defence at the right: a concrete parapet and a disappearing gun
  const bx = x + 13, bz = zs - 15;
  const wallG = new THREE.Shape([new THREE.Vector2(-5.6, 0), new THREE.Vector2(5.6, 0), new THREE.Vector2(5.6, 4.6), new THREE.Vector2(-5.6, 4.6)]);
  f.mesh(new THREE.ExtrudeGeometry(wallG, { depth: 3, bevelEnabled: true, bevelSize: 0.3, bevelThickness: 0.3 }), stone, bx, y, bz - 8.5);
  f.box(0.9, 5.6, 8, stone, bx - 5.6, y, bz - 5); f.cyl(3.4, 3.6, 0.5, stone, bx, y, bz, 28); f.cyl(2.6, 2.7, 0.7, steel, bx, y + 0.4, bz, 28);
  for (let k = 0; k < 5; k++) f.mesh(new THREE.CapsuleGeometry(0.35, 1.1, 4, 10).rotateZ(Math.PI / 2), brass, bx - 3.6 + (k % 2) * 0.2, y + 0.4 + Math.floor(k / 2) * 0.62, bz + 4.4 + (k % 2) * 0.75);
  const cradle = mover(f, bx, y + 1.1, bz);
  for (const s of [-1, 1]) put(cradle, new THREE.BoxGeometry(0.4, 2.6, 3.6), olive, s * 1.1, 1.2, 0.3);
  const arms = new THREE.Group(), tube = new THREE.Group();
  arms.userData.dynamic = tube.userData.dynamic = true;
  arms.position.set(0, 1.6, 0.8);
  cradle.add(arms); arms.add(tube);
  for (const s of [-1, 1]) put(arms, new THREE.BoxGeometry(0.34, 4.6, 0.7).translate(0, 1.9, 0), olive, s * 0.85, 0, 0);
  tube.position.set(0, 4, 0);
  put(tube, new THREE.LatheGeometry([[0.01, -4.2], [0.75, -4.2], [0.8, -1], [0.62, 0.4], [0.42, 6.4], [0.48, 6.8], [0.3, 6.9], [0.01, 6.6]].map(([r, q]) => new THREE.Vector2(r, q)), 20).rotateX(-Math.PI / 2), steel);
  const coastShot = gunsmoke(tube, 0, 0, -7.4, new THREE.Vector3(0, 0.1, -1), 1.7);
  f.add(actors([
    { x: bx + 4, y, z: bz + 2, ry: Math.PI + 0.5, ...blue, left: [1.4, 0] }, { x: bx - 3.5, y, z: bz + 2.4, ry: Math.PI - 0.6, ...blue, left: [0.8, 0.1], right: [0.8, 0.1] },
    { x: bx - 4, y, z: bz - 1.6, ry: Math.PI - 0.2, ...blue, right: [2.4, 0.3] }, { x: bx + 3.8, y, z: bz + 5.4, ry: Math.PI + 0.2, ...blue, coat: '#23355c', hat: 'cap', hatColor: '#23355c', right: [2.1, -0.2] },
  ]), true);
  // the enemy's ships, cut from board, steaming along the horizon
  const grey = lit('#8b9296', 0.4), ships = [0, 1].map((k) => {
    const g = mover(f, 0, y + 5.7, st.z1 + 2 + k * 0.8), s = 0.8 + k * 0.25;
    const hull = new THREE.Shape([[-3.6, 0], [3.4, 0], [4, 0.9], [2, 0.8], [2, 1.3], [1, 1.3], [1, 2], [0.4, 2], [0.4, 1.3], [-0.2, 1.3], [-0.2, 2.6], [-0.7, 2.6], [-0.7, 1.3], [-1.2, 1.3], [-1.2, 2.6], [-1.7, 2.6], [-1.7, 1.3], [-2.4, 1.3], [-2.4, 0.8], [-3.9, 0.8]].map(([a, b]) => new THREE.Vector2(a * s, b * s)));
    put(g, new THREE.ExtrudeGeometry(hull, { depth: 0.15, bevelEnabled: false }), grey); for (const m of [0.7, -2]) put(g, new THREE.CylinderGeometry(0.05, 0.07, 3.4 * s, 5), grey, m * s, 2.6 * s, 0.08);
    return g;
  });
  f.box(20, 1.6, 0.3, lit('#3f6f86', 0.42), x + 11, y + 4.2, st.z1 + 3.4);
  const hit = gunsmoke(ships[1], 0, 1.6, 0.4, new THREE.Vector3(0, 1, 0), 1);

  let t = 4, clock = 0;
  const cue = (at: number, was: number) => was < at && t >= at;
  return (dt) => {
    const was = t;
    t += dt; clock += dt;
    if (t > 48) t = 0;
    // 0-20 the infantry crosses and comes back; 20-32 the field gun; 32-48 the coast gun
    const go = THREE.MathUtils.smootherstep(t, 1, 11) - THREE.MathUtils.smootherstep(t, 12.5, 20);
    platoon.position.x = x - 9 + go * 18;
    platoon.position.y = y + (t < 20 && go > 0.01 && go < 0.99 ? Math.abs(Math.sin(t * 6)) * 0.09 : 0);
    platoon.rotation.y = t > 11.7 && t < 20.6 ? Math.PI : 0;
    platoon.position.z = zs - 5.5 + (platoon.rotation.y ? 2 : 0);
    for (const c of [22.5, 26, 29.5]) if (cue(c, was)) { fieldShot.fire(); field.userData.kick = 1; }
    field.userData.kick = (field.userData.kick ?? 0) * Math.exp(-dt * 2.5);
    field.position.z = field.userData.kick * 1.1;
    const up = THREE.MathUtils.smoothstep(t, 33, 36) - THREE.MathUtils.smoothstep(t, 37.3, 38.4) + THREE.MathUtils.smoothstep(t, 41, 44) - THREE.MathUtils.smoothstep(t, 45.3, 46.4);
    arms.rotation.x = 1.05 * (1 - up);
    tube.rotation.x = -arms.rotation.x + 0.06 * up;
    for (const c of [37.2, 45.2]) if (cue(c, was)) coastShot.fire();
    for (const c of [38.1, 46.1]) if (cue(c, was)) hit.fire();
    ships.forEach((g, i) => { g.position.x = x + 6 + i * 8 + Math.sin(clock * 0.05 + i) * 3; });
    for (const s of [fieldShot, coastShot, hit]) s.update(dt);
    const p = colours.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = rest.getX(i); p.setZ(i, Math.sin(u * 1.7 - clock * 4) * 0.09 * u); }
    p.needsUpdate = true;
  };
}

// --- Ellis' Orient ------------------------------------------------------------------------
/**
 * The Feast of Belshazzar. The court feasts; it lightens and grows dark; a hand
 * of fire writes on the wall; Daniel reads it; and the palace falls.
 */
export function belshazzar(f: Frame, x: number, w: number, door: Door, z1: number, h: number): Tick {
  const sky = cloth(1024, 512, (g) => {
    const r = rng(539), s = g.createLinearGradient(0, 0, 0, 512);
    s.addColorStop(0, '#101a44'); s.addColorStop(0.6, '#3b3a7a'); s.addColorStop(1, '#b9785a');
    g.fillStyle = s; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,244,214,${r()})`; g.fillRect(r() * 1024, r() * 260, 2, 2); }
    // the city: stepped towers and hanging gardens
    const tower = (px: number, bw: number, n: number, c: string, d: string) => { for (let k = 0; k < n; k++) { const q = bw * (1 - k / (n + 0.6)); g.fillStyle = c; g.fillRect(px - q / 2, 470 - (k + 1) * 42, q, 42); g.fillStyle = d; g.fillRect(px - q / 2, 470 - (k + 1) * 42, q, 5); for (let a = 0; a < q / 16 - 1; a++) g.fillRect(px - q / 2 + 6 + a * 16, 470 - k * 42 - 28, 6, 18); } };
    tower(170, 230, 5, '#6a5270', '#4a3858'); tower(820, 260, 6, '#735a6c', '#513f58'); tower(500, 300, 3, '#8a6a68', '#5f4a58');
    g.fillStyle = '#3f5a3c'; for (let i = 0; i < 90; i++) { g.beginPath(); g.ellipse(360 + r() * 290, 350 + Math.floor(r() * 3) * 42 + r() * 10, 14, 9, 0, 0, 7); g.fill(); }
    g.fillStyle = '#5a4550'; g.fillRect(0, 468, 1024, 44);
  }, 0.55);
  const st = playhouse(f, { x, w, z0: door.z - 0.2, z1, h, wall: '#8a4e34', velvet: '#2f5d6a', door, stage: { d: 22, y: 3.2, w: 34, h: 16 }, rows: 6, seed: 539, back: sky, boards: '#a8794a', full: 0.7 });
  const y = st.y, zs = st.zs;
  const sand = lit('#c9a066', 0.34), glaze = lit('#2f6a86', 0.36), gold = lit('#d6a848', 0.42, { metalness: 0.45, roughness: 0.35 }), red = lit('#9c3426', 0.36), linen = lit('#e9dcbd', 0.42);

  // the palace: columns with bull capitals carrying a beam, and a glazed wall at the left
  const cols: THREE.Group[] = [];
  for (const [cx, cz] of [[-13.6, -5], [13.6, -5], [-7.5, -17], [0, -18], [7.5, -17]]) {
    const g = mover(f, x + cx, y, zs + cz);
    const parts: [THREE.BufferGeometry, THREE.Material, number, number, number][] = [
      [new THREE.CylinderGeometry(1.25, 1.4, 0.9, 16), gold, 0, 0.45, 0], [new THREE.CylinderGeometry(0.85, 1.02, 11, 18), sand, 0, 6.4, 0], [new THREE.CylinderGeometry(1.3, 0.85, 1.1, 16), glaze, 0, 12.4, 0],
      ...[3, 6, 9].map((q) => [new THREE.TorusGeometry(0.97, 0.13, 6, 20).rotateX(Math.PI / 2), q === 6 ? red : glaze, 0, q, 0] as [THREE.BufferGeometry, THREE.Material, number, number, number]),
      ...[-1, 1].flatMap((s) => [[new THREE.SphereGeometry(0.62, 12, 9).scale(1.5, 1, 1), sand, s * 1, 13.6, 0], [new THREE.ConeGeometry(0.14, 0.9, 7).rotateZ(-s * 0.5), gold, s * 1.5, 14.4, 0.2]] as [THREE.BufferGeometry, THREE.Material, number, number, number][]),
    ];
    for (const [a, m, px, py, pz] of parts) put(g, a, m, px, py, pz);
    cols.push(g);
  }
  const beam = mover(f, x, y + 14.4, zs - 17.4);
  put(beam, new THREE.BoxGeometry(20, 1.5, 2.4), sand, 0, 0.75, 0); put(beam, new THREE.BoxGeometry(20.4, 0.4, 2.8), gold, 0, 1.6, 0);
  for (let k = 0; k < 9; k++) put(beam, new THREE.CylinderGeometry(0.45, 0.45, 0.12, 12).rotateX(Math.PI / 2), k % 2 ? glaze : red, -8 + k * 2, 0.75, 1.24);
  const wallM = cloth(1024, 640, (g) => {
    g.fillStyle = '#2b5f7c'; g.fillRect(0, 0, 1024, 640);
    for (let q = 0; q < 640; q += 20) for (let p = 0; p < 1024; p += 40) { g.fillStyle = `rgba(${(p * 7 + q) % 3 ? '20,40,60' : '120,180,200'},.12)`; g.fillRect(p + ((q / 20) % 2) * 20, q, 38, 18); }
    const band = (q: number) => { for (let k = 0; k < 26; k++) { g.fillStyle = k % 2 ? '#d9b65a' : '#e9dcbd'; g.beginPath(); g.arc(20 + k * 40, q, 13, 0, 7); g.fill(); g.fillStyle = '#9c3426'; g.beginPath(); g.arc(20 + k * 40, q, 5, 0, 7); g.fill(); } };
    band(26); band(614);
    // two striding winged bulls below
    for (const px of [220, 700]) { g.fillStyle = '#d9b65a'; g.fillRect(px, 470, 150, 54); for (const l of [0, 30, 108, 134]) g.fillRect(px + l, 520, 15, 56); g.beginPath(); g.ellipse(px + 168, 452, 28, 34, 0, 0, 7); g.fill(); g.fillStyle = '#e9dcbd'; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(px + 100, 474); g.lineTo(px - 10 + k * 16, 392 - k * 5); g.lineTo(px + 12 + k * 16, 390 - k * 5); g.fill(); } g.fillStyle = '#5a3a1a'; g.fillRect(px + 160, 478, 28, 38); }
  }, 0.4);
  f.mesh(new THREE.BoxGeometry(12.6, 13, 0.6), glaze, x - 9.6, y + 6.5, zs - 12.2, 0.5);
  const face = f.mesh(new THREE.PlaneGeometry(12, 12.4), wallM, x - 9.6 + Math.sin(0.5) * 0.34, y + 6.5, zs - 12.2 + Math.cos(0.5) * 0.34, 0.5);
  // the writing, a word at a time, and the hand that writes it
  const words = ['MENE', 'MENE', 'TEKEL', 'UPHARSIN'].map((word, i) => {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 128;
    const g = c.getContext('2d')!;
    g.font = 'bold 92px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#ff8a2a'; g.shadowBlur = 24; g.fillStyle = '#fff0b8'; for (let k = 0; k < 3; k++) g.fillText(word, 256, 66, 490);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.9), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.rotation.y = 0.5;
    m.position.set(face.position.x + 0.1, y + 11.2 - i * 1.75, face.position.z + 0.12);
    m.userData.dynamic = true;
    f.add(m, true);
    return m;
  });
  const fire = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0, depthWrite: false }), hand = mover(f, 0, 0, 0);
  put(hand, new THREE.SphereGeometry(0.42, 12, 9).scale(0.9, 1.1, 0.45), fire); put(hand, new THREE.CylinderGeometry(0.26, 0.4, 1.3, 10).rotateZ(-0.5), fire, 0.42, -0.85, 0);
  for (let k = 0; k < 4; k++) put(hand, new THREE.CapsuleGeometry(0.095, k === 0 ? 0.75 : 0.32, 3, 7).rotateZ(0.25), fire, -0.32 + k * 0.2, k === 0 ? 0.75 : 0.52, 0); put(hand, new THREE.CapsuleGeometry(0.1, 0.35, 3, 7).rotateZ(-0.9), fire, 0.5, 0.1, 0);

  // the throne on its steps, and the table of the feast
  const tx = x + 7.6, tz = zs - 11.5;
  for (let k = 0; k < 3; k++) f.box(7 - k * 1.5, 0.6, 5 - k * 1.1, k % 2 ? glaze : sand, tx, y + k * 0.6, tz);
  f.box(2.2, 1.4, 1.8, gold, tx, y + 1.8, tz - 0.4); f.box(2.6, 5, 0.4, gold, tx, y + 1.8, tz - 1.4); f.mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.4, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2), red, tx, y + 6.8, tz - 1.4);
  f.box(12.5, 0.3, 2.5, gold, x - 0.6, y + 2.5, zs - 5.2); f.box(12.3, 2.3, 2.2, linen, x - 0.6, y + 0.2, zs - 5.2);
  const r = rng(3);
  for (let k = 0; k < 20; k++) { const px = x - 6.2 + k * 0.6, pz = zs - 5.2 + (r() - 0.5) * 1.6; if (k % 3 === 0) { f.cyl(0.42, 0.2, 0.3, gold, px, y + 2.8, pz, 12); for (let q = 0; q < 4; q++) f.sphere(0.16, q % 2 ? red : lit('#6f7f3a', 0.4), px + (q % 2) * 0.24 - 0.12, y + 3.2, pz + (q > 1 ? 0.12 : -0.12), 7); } else f.cyl(0.13, 0.07, 0.42, gold, px, y + 2.8, pz, 8); }
  for (const s of [-1, 1]) { const lx = x + s * 11.4, lz = zs - 8.6; f.cyl(0.07, 0.3, 5, gold, lx, y, lz, 8); f.cyl(0.6, 0.2, 0.5, gold, lx, y + 5, lz, 12); f.sphere(0.38, glow(), lx, y + 5.7, lz, 9); }

  const S = ['#c08a5c', '#a8724a', '#b98058'], court: ActorOpts[] = [];
  court.push({ x: tx, y: y + 3.2, z: tz, ry: -0.35, robe: '#7a2458', sash: '#d6a848', skin: S[0], beard: true, hat: 'crown', hatColor: '#d6a848', pose: 'sit', right: [1.3, 0.2], left: [0.8, 0.2], holds: 'cup' });
  for (const s of [-1, 1]) court.push({ x: tx + s * 3.1, y, z: tz + 0.6, ry: -s * 0.8, robe: '#e9dcbd', sash: '#2f6a86', skin: S[1], hat: 'band', hatColor: '#9c3426', holds: 'fan', right: [0.9, 0.1] });
  const robes = ['#9c3426', '#2f6a86', '#c98a3a', '#5a7a4a', '#8a4a7a', '#d8c39a'];
  for (let k = 0; k < 6; k++) court.push({ x: x - 5.8 + k * 2.1, y: y + 1.5, z: zs - 7.4, ry: (k - 2.5) * -0.08, robe: robes[k], sash: '#d6a848', skin: S[k % 3], beard: k % 2 === 0, longHair: k % 2 === 1, hat: 'band', hatColor: '#d6a848', pose: 'sit', right: [k % 2 ? 1.5 : 1.1, 0.1], left: [0.9, 0.1], holds: k % 3 === 0 ? 'cup' : undefined });
  f.box(13, 1.5, 1, red, x - 0.6, y, zs - 7.6);
  for (const s of [-1, 1]) for (const q of [0, 1]) court.push({ x: x + s * (14.8 - q * 0.2), y, z: zs - 8.6 - q * 2.6, ry: -s * 1, robe: '#a8843a', sash: '#9c3426', skin: S[1], beard: true, hat: 'helmet', hatColor: '#c89a43', holds: 'staff', right: [0.8, 0.2] });
  f.add(actors(court), true);
  const dancers = [0, 1, 2].map((k) => { const g = mover(f, x - 4.6 + k * 3.5, y, zs - 1.9); g.add(actors([{ x: 0, y: 0, z: 0, robe: ['#d8b45c', '#5f9aa0', '#c9705a'][k], sash: '#efe6d0', skin: S[k], longHair: true, hat: 'band', hatColor: '#d6a848', left: [2.3, 0.7], right: [1.2, 0.8] }])); return g; });
  const daniel = mover(f, x - 3, y, zs - 2.4);
  daniel.add(actors([{ x: 0, y: 0, z: 0, ry: -2.3, robe: '#efe9da', sash: '#6a4a2c', skin: S[0], hair: '#d9d2c4', beard: true, left: [0.3, 0.2], right: [1.9, 0.1] }]));

  // lightning, and dust when the palace falls
  const flash = new THREE.MeshBasicMaterial({ color: '#cfdcff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const sheet = put(mover(f, x, y + 9, st.z1 + 0.8), new THREE.PlaneGeometry(w - 1, 18), flash);
  sheet.castShadow = false;
  const gloomM = new THREE.MeshBasicMaterial({ color: '#07060f', transparent: true, opacity: 0, depthWrite: false });
  const gloom = put(mover(f, x, y + 8, zs - 0.9), new THREE.PlaneGeometry(34, 16), gloomM);
  gloom.castShadow = false; gloom.renderOrder = 1; for (const m of words) m.renderOrder = 3; hand.traverse((o) => { o.renderOrder = 3; });
  const dust = [-9, -2, 5, 11].map((dx) => gunsmoke(sheet.parent!, dx, -8, 15 - Math.abs(dx) * 0.4, new THREE.Vector3(0, 0.6, 0.4), 2.6));

  let t = 0, clock = 0;
  return (dt) => {
    const was = t;
    t += dt; clock += dt;
    if (t > 60) t = 0;
    // 0-16 the feast, 16-32 the writing, 32-44 Daniel, 44-54 the fall, then all is as it was
    const party = 1 - THREE.MathUtils.smoothstep(t, 15, 17) + THREE.MathUtils.smoothstep(t, 57, 59);
    dancers.forEach((g, i) => { g.rotation.y = party > 0.5 ? clock * (1.1 + i * 0.12) + i : 2.6; g.position.y = y + Math.abs(Math.sin(clock * 3 + i)) * 0.15 * party; g.position.z = zs - 1.9 - (1 - party) * 1; });
    const storm = pulse(t, 15.5, 17.5, 0.2) + pulse(t, 43.5, 50, 0.3);
    flash.opacity = storm > 0 && Math.sin(clock * 23) * Math.sin(clock * 7.3) > 0.45 ? 0.6 * storm : 0;
    gloomM.opacity = 0.5 * pulse(t, 16, 53, 2) + 0.5 * pulse(t, 51.5, 57, 1.5);
    words.forEach((m, i) => { (m.material as THREE.MeshBasicMaterial).opacity = Math.min(1, Math.max(0, (t - 19 - i * 2.8) / 1.6)) * (1 - THREE.MathUtils.smoothstep(t, 48, 50)) * (0.85 + 0.15 * Math.sin(clock * 9 + i)); });
    const i = Math.min(3, Math.max(0, Math.floor((t - 18.4) / 2.8))), u = ((t - 18.4) / 2.8) % 1;
    fire.opacity = 0.95 * pulse(t, 17.6, 30.5, 0.8);
    hand.visible = fire.opacity > 0;
    hand.position.copy(words[i].position).add(new THREE.Vector3((u - 0.5) * 6 * Math.cos(0.5), -0.9 + Math.sin(t * 9) * 0.15, -(u - 0.5) * 6 * Math.sin(0.5) + 0.5));
    hand.rotation.y = 0.5;
    const enter = THREE.MathUtils.smoothstep(t, 30, 34) - THREE.MathUtils.smoothstep(t, 53, 54);
    daniel.position.x = x - 15.5 + enter * 13; daniel.visible = enter > 0.01;
    if (was < 46 && t >= 46) for (const d of dust) d.fire();
    if (was < 49.4 && t >= 49.4) for (const d of dust) d.fire();
    for (const d of dust) d.update(dt);
    const fall = t > 56 ? 0 : THREE.MathUtils.clamp((t - 45.5) / 3, 0, 1), shake = pulse(t, 43.5, 49, 0.6) * 0.06;
    cols.forEach((c, k) => { const q = k < 2 ? 0 : fall * fall; c.rotation.set(q * (k === 3 ? -0.5 : -0.25), 0, q * [0, 0, 1.25, 0.35, -1.25][k] + Math.sin(clock * 31 + k) * shake * 0.3); });
    beam.position.y = y + 14.4 - fall * fall * 12.6; beam.rotation.z = fall * 0.16; beam.position.x = x + Math.sin(clock * 37) * shake;
  };
}
