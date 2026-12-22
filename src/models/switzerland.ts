import * as THREE from 'three';
import { ridersMesh } from '../look/crowd';
import { BuildCtx, mat } from '../kit';
import { Block } from '../siteplan';
import { Frame } from './frame';
import { eye, registerRide } from '../rides';
import { later } from '../look/idle';
import { band, body, dark, facingFor, gold, trim, white } from './common';
import { addRock, figure, gableRoof, reliefText, rockMass, solidShape, turned } from './ornament';

// Coasting Through Switzerland, on the east walk between Venice and Fighting
// the Flames.
//
// From the souvenir book plate "Coasting Through Switzerland" (p.63, c.1906),
// with pp.58 and 68 for its place on the walk: the whole front is one great
// square-cornered opening in a heavy gilded garland frame, with the name on a
// framed panel above it. Through it you see an open stage: a painted Alpine
// panorama with a chalet, snow banks along its foot, a rail fence, and the
// little open cars loading at a platform. A tall round pylon at the north
// corner is lettered TRY / COASTING THROUGH SWITZERLAND down its face, and a
// ticket kiosk (10 cents) stands out on the walk. Behind, the long shed holds
// the scenic railway, its roof built up with painted peaks.

export function buildSwitzerland(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = b.h, z = D / 2;
  const stageD = 34;
  body(f, H - 4, mat('#e7e0d0'), mat('#a59b88'), stageD + 4);

  // --- Front wall with the great opening ----------------------------------------
  const ow = W - 9, oh = 29, oy = 0.6;
  const s = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(W / 2, H), new THREE.Vector2(-W / 2, H)]);
  s.holes.push(new THREE.Path([new THREE.Vector2(-ow / 2, oy), new THREE.Vector2(-ow / 2, oy + oh), new THREE.Vector2(ow / 2, oy + oh), new THREE.Vector2(ow / 2, oy)]));
  const wallG = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false });
  wallG.translate(0, 0, -3);
  f.mesh(wallG, white(), 0, 0, z);
  for (const sx of [-1, 1]) f.solid(sx * (W / 2 - (W - ow) / 4), z - 1.5, (W - ow) / 2, 3, 0, H + 2);

  // Garland frame: a gilded moulding with a running wreath of leaves and berries
  const gilt = gold();
  const leaf = mat('#b8913a', { metalness: 0.55, roughness: 0.45 });
  const fw = 2.4; // frame width
  const edges: [number, number, number, number][] = [
    [-ow / 2 - fw / 2, oy, -ow / 2 - fw / 2, oy + oh + fw / 2],
    [-ow / 2 - fw, oy + oh + fw / 2, ow / 2 + fw, oy + oh + fw / 2],
    [ow / 2 + fw / 2, oy + oh + fw / 2, ow / 2 + fw / 2, oy],
  ];
  for (const [x0, y0, x1, y1] of edges) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const vert = x0 === x1;
    f.box(vert ? fw : len, vert ? len : fw, 1.4, gilt, (x0 + x1) / 2, Math.min(y0, y1) - (vert ? 0 : fw / 2), z + 0.6);
    const nLeaves = Math.round(len / 0.7);
    for (let i = 0; i < nLeaves; i++) {
      const t = (i + 0.5) / nLeaves;
      const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
      const wob = (i % 2 ? 1 : -1) * 0.35;
      f.mesh(new THREE.SphereGeometry(0.55, 6, 4), leaf, x + (vert ? wob : 0), y + (vert ? 0 : wob), z + 1.4, 6).scale.set(vert ? 1 : 1.4, vert ? 1.4 : 1, 0.6);
    }
  }
  // inner and outer beads
  f.bulbPath([{ x: -ow / 2 - 0.2, y: oy }, { x: -ow / 2 - 0.2, y: oy + oh + 0.2 }, { x: ow / 2 + 0.2, y: oy + oh + 0.2 }, { x: ow / 2 + 0.2, y: oy }], z + 2.1, 1.4);
  f.bulbPath([{ x: -ow / 2 - fw - 0.3, y: oy }, { x: -ow / 2 - fw - 0.3, y: oy + oh + fw + 0.3 }, { x: ow / 2 + fw + 0.3, y: oy + oh + fw + 0.3 }, { x: ow / 2 + fw + 0.3, y: oy }], z + 1.6, 1.6);
  // reveals inside the opening
  for (const sx of [-1, 1]) f.box(0.6, oh, 6, mat('#d9cfbb'), sx * (ow / 2 + 0.3), oy, z - 6);
  f.box(ow, 0.6, 6, mat('#d9cfbb'), 0, oy + oh - 0.6, z - 6);

  // Name panel over the opening, framed and lettered (p.63)
  const py = oy + oh + fw + 1.4, ph = 5.2, pw = ow * 0.72;
  f.box(pw + 1.6, ph + 1.6, 0.8, trim(), 0, py - 0.8, z + 0.3);
  f.box(pw, ph, 0.4, mat('#f3eee2'), 0, py, z + 0.7);
  f.mesh(reliefText('COASTING THROUGH SWITZERLAND', 2.8, 0.3, { maxWidth: pw - 2 }), mat('#3b3328'), 0, py + 1.2, z + 0.9);
  f.bulbPath([{ x: -pw / 2 - 1, y: py - 1 }, { x: -pw / 2 - 1, y: py + ph + 1 }, { x: pw / 2 + 1, y: py + ph + 1 }, { x: pw / 2 + 1, y: py - 1 }, { x: -pw / 2 - 1, y: py - 1 }], z + 1.3, 1.5);
  // cornice, rusticated blocks and the rococo cartouche at the south corner
  band(f, W + 1, H - 1.6, z, trim(), 1.6, 2.2);
  for (let y = 2; y < H - 3; y += 2.6) for (const sx of [-1, 1]) f.box(3.8, 1.9, 0.5, mat('#ede6d6'), sx * (W / 2 - 2.2), y, z + 0.2);
  const cart = solidShape(cartouchePts(5.5, 8), 1);
  f.mesh(cart, white(), W / 2 - 4, H - 2, z + 0.6);
  f.mesh(new THREE.TorusGeometry(1.6, 0.4, 6, 14), gilt, W / 2 - 4, H + 2.4, z + 1.2);
  f.mesh(new THREE.TorusGeometry(2.2, 0.5, 6, 12, Math.PI), white(), W / 2 - 4, H + 5.2, z + 0.8);
  f.bulbLine(-W / 2, H - 0.2, z + 2, W / 2, H - 0.2, z + 2, 1.6);

  // --- Pylon: TRY / COASTING THROUGH SWITZERLAND --------------------------------
  const pxl = -W / 2 - 4, pz = z + 1;
  const pr = 3.2, phgt = H + 6;
  f.cyl(pr + 0.6, pr + 0.8, 2, trim(), pxl, 0, pz, 20);
  f.cyl(pr, pr, phgt - 4, white(), pxl, 2, pz, 24);
  const lettered = new THREE.Mesh(new THREE.CylinderGeometry(pr + 0.06, pr + 0.06, phgt - 12, 24, 1, true, -Math.PI * 0.32, Math.PI * 0.64), new THREE.MeshStandardMaterial({ map: pylonTexture(), roughness: 0.8 }));
  lettered.position.set(pxl, 6 + (phgt - 12) / 2, pz);
  lettered.rotation.y = 0;
  f.add(lettered);
  f.mesh(turned([[pr, 0], [pr + 0.9, 0.6], [pr + 0.9, 1.6], [pr + 0.2, 2.2], [pr * 0.6, 4], [0, 4.5]], 20), trim(), pxl, phgt - 2, pz);
  f.sphere(1, gilt, pxl, phgt + 3.2, pz, 10);
  f.bulbLine(pxl - pr - 0.2, 2, pz, pxl - pr - 0.2, phgt - 2, pz, 1.4);
  f.bulbLine(pxl + pr + 0.2, 2, pz, pxl + pr + 0.2, phgt - 2, pz, 1.4);
  f.solid(pxl, pz, pr * 2, pr * 2, 0, phgt);

  // --- The stage seen through the opening ----------------------------------------
  const sz0 = z - stageD; // back of stage
  f.box(W, 1, stageD + 1, mat('#cfc6b4'), 0, H - 5, z - stageD / 2 - 1); // stage ceiling
  for (const sx of [-1, 1]) f.box(1.5, H - 4, stageD, mat('#e7e0d0'), sx * (W / 2 - 0.75), 0, z - stageD / 2 - 1);
  f.box(ow + 2, 0.6, stageD, mat('#8c7a62', { roughness: 0.95 }), 0, 0, z - stageD / 2);
  // cyclorama: a curved painted Alpine panorama
  const cyc = new THREE.CylinderGeometry(ow * 0.62, ow * 0.62, oh + 10, 32, 1, true, Math.PI - 1.15, 2.3);
  const pano = new THREE.Mesh(cyc, new THREE.MeshStandardMaterial({ map: alpsPanorama(), side: THREE.BackSide, roughness: 1 }));
  pano.position.set(0, (oh + 10) / 2, sz0 + ow * 0.62 * 0.55 + 0.5);
  pano.scale.z = 0.55;
  f.add(pano);
  f.box(ow + 4, oh + 12, 1, dark(), 0, 0, sz0 - 1);
  f.solid(0, sz0 + 6, ow, 12, 0, oh);
  // snow banks and rocks along the foot of the panorama, craggy like the peaks outside
  for (let i = 0; i < 7; i++) {
    const x = -ow / 2 + 4 + (i / 6) * (ow - 8);
    addRock(f, rockMass(5 + (i % 3), 3.2 + (i % 2) * 1.6, 3.4, 60 + i, { snow: 0.2, tint: '#8a847b', pale: '#e8e6e0' }), x, 0.3, sz0 + 8 + (i % 3) * 1.2, i);
  }
  // the chalet in the middle of the set (p.63): two storeys of dark timber on a
  // stone base, a balcony with a railing, a broad low gable with deep eaves
  {
    const cx = -2, cz = sz0 + 11, cy = 2.4;
    const timber = mat('#5a3e2a', { roughness: 0.8 });
    f.box(13, 2.4, 9, mat('#9a948a'), cx, cy - 2.4, cz);
    f.box(12, 8.5, 8, timber, cx, cy, cz);
    for (let k = -2; k <= 2; k++) f.box(1.6, 2.2, 0.2, dark(), cx + k * 2.4, cy + 1.6, cz + 4.05);
    for (let k = -1; k <= 1; k++) f.box(1.4, 1.8, 0.2, dark(), cx + k * 3, cy + 5.6, cz + 4.05);
    f.box(13, 0.4, 2, timber, cx, cy + 4.2, cz + 5);
    for (let k = 0; k <= 12; k++) f.box(0.15, 1.6, 0.15, mat('#efe6d0'), cx - 6.3 + k * 1.05, cy + 4.6, cz + 5.9);
    f.box(13, 0.25, 0.25, mat('#efe6d0'), cx, cy + 6.2, cz + 5.9);
    f.mesh(gableRoof(10, 15, 3.6).rotateY(Math.PI / 2), mat('#4a3426'), cx, cy + 8.5, cz);
    const snowRoof = gableRoof(10.2, 15.2, 3.7).rotateY(Math.PI / 2);
    f.mesh(snowRoof, mat('#f4f3ee'), cx, cy + 8.75, cz);
  }
  // little pines on the banks
  for (let i = 0; i < 7; i++) {
    const x = -ow / 2 + 5 + i * (ow - 10) / 6;
    f.mesh(new THREE.ConeGeometry(1.1, 5 + (i % 3), 6), mat('#2f4630'), x, 4.5 + (i % 3) / 2, sz0 + 7);
  }
  // the loading platform, track and a train of three open cars with riders
  const tz = sz0 + 17;
  f.box(ow, 0.3, 1.6, mat('#3b3a37'), 0, 0.6, tz);
  // The train is one group that moves: it waits at the platform while riders
  // board, then pulls off to the right into the mountain (the stage's side wall)
  // and comes back in from the left for the next load.
  const train = new THREE.Group();
  const cars: { g: THREE.Group; cx: number }[] = [];
  for (let k = 0; k < 3; k++) {
    const cx = -9 + k * 7.2;
    const car = new THREE.Group();
    cars.push({ g: car, cx });
    train.add(car);
    const body = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.6, 4.4).translate(0, 1.3, 0), mat(k === 1 ? '#2f4b6b' : '#7b2f25'));
    body.position.set(cx, 1.4, 0);
    const rim = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.4, 4.6).translate(0, 0.2, 0), gold());
    rim.position.set(cx, 4, 0);
    for (const dx of [-2.2, 2.2]) for (const dz of [-1.9, 1.9]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.3, 10).rotateX(Math.PI / 2), mat('#2a2622', { metalness: 0.5 }));
      wheel.position.set(cx + dx, 1.2, dz);
      car.add(wheel);
    }
    car.add(body, rim, ridersMesh([-1.6, 1.6].map((dx) => ({ x: cx + dx, y: 3.55, z: 0.4, ry: Math.PI, scale: 0.9 })), k + 91));
  }
  train.position.z = tz;
  train.name = 'switzerland-train'; // the rides code can find it by name to ride along
  train.traverse((o) => { o.userData.dynamic = true; if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  f.add(train, true);
  // tunnel mouths in the rock at both ends of the stage track; a car that has
  // gone into one is hidden
  const mouth = ow / 2 - 3;
  for (const s of [-1, 1]) {
    f.box(1.2, 7, 6.4, dark(), s * (mouth + 0.6), 0.6, tz);
    addRock(f, rockMass(4, 10, 5, 70 + s, { snow: 0.3 }), s * (mouth + 3.2), 0.6, tz - 1.5);
  }
  const exitX = mouth + 12, enterX = -mouth - 9;
  let tx = 0, wait = 10;
  // rail fence across the stage (p.63)
  for (let x = -ow / 2 + 1; x <= ow / 2 - 1; x += 2.4) f.box(0.25, 3.4, 0.25, mat('#3c2f24'), x, 0.6, tz + 4);
  for (const y of [2.2, 3.8]) f.box(ow - 2, 0.25, 0.2, mat('#3c2f24'), 0, y, tz + 4);
  f.solid(0, tz + 2, ow, 4, 0, 4);
  // ticket box out on the walk: a plain white pedestal with a round 10¢ medallion (p.63)
  const kx = 8, kz = z + 9;
  f.box(3.4, 5, 3.4, mat('#efe9dc'), kx, 0, kz);
  f.box(3.9, 0.5, 3.9, trim(), kx, 5, kz);
  f.box(3.9, 0.5, 3.9, trim(), kx, 0, kz);
  f.mesh(new THREE.CircleGeometry(1.1, 20), mat('#f6f0de'), kx, 3.0, kz + 1.72);
  f.mesh(new THREE.TorusGeometry(1.1, 0.12, 4, 20), mat('#7b2f25'), kx, 3.0, kz + 1.74);
  f.mesh(reliefText('10¢', 0.8, 0.08), mat('#7b2f25'), kx, 2.75, kz + 1.76);
  f.solid(kx, kz, 3.9, 3.9, 0, 5.5);
  // a second kiosk inside the stage (p.63)
  {
    const bx = ow / 2 - 8, bz = z - 6;
    f.box(3, 2.4, 3, mat('#3a2b22'), bx, 0.6, bz);
    for (const [dx, dz2] of [[-1.35, -1.35], [1.35, -1.35], [-1.35, 1.35], [1.35, 1.35]]) f.box(0.3, 2.6, 0.3, mat('#3a2b22'), bx + dx, 3, bz + dz2);
    f.box(2.6, 1.6, 2.6, mat('#2b3036', { roughness: 0.25 }), bx, 3.2, bz);
    f.box(3.6, 0.4, 3.6, gold(), bx, 5.6, bz);
    f.mesh(new THREE.SphereGeometry(1.6, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#3a2b22'), bx, 6, bz);
    f.sphere(0.35, gold(), bx, 7.8, bz, 8);
  }

  // Alpine peaks built up over the long shed behind
  const peaks: [number, number, number, number][] = [[-8, -D * 0.05, 22, 46], [10, -D * 0.22, 18, 38], [-4, -D * 0.38, 16, 30]];
  for (const [mx, mz, r, h] of peaks) mountain(f, r, h, mx, H - 6, mz);
  // The visitor's seat (see src/rides.ts): the front of the leading car, looking
  // ahead and half out over the stage, as its riders face. The trip ends as that car goes into the right-hand
  // tunnel; the scenic railway beyond it is not modeled.
  let trip = false;
  const seat = eye(train, cars[2].cx + 3.0, 5.1, 0.4, -0.75 * Math.PI); // at the front of the car, ahead of its riders, half turned out to the stage front like them
  {
    // stand out on the walk, looking in at the platform through the proscenium
    const stand = f.w(-6, 0, z + 12), look = f.w(-6, 0, tz);
    const yaw = Math.atan2(stand.x - look.x, stand.z - look.z); // facing the train
    registerRide({
      id: 'switzerland',
      name: 'Coasting Through Switzerland',
      note: 'Out of the mountain, across the Alpine stage past the chalet, and back in.',
      board: [{ x: stand.x, y: f.base, z: stand.z, r: 16 }],
      stand: { x: stand.x, y: f.base, z: stand.z, yaw },
      exit: { x: stand.x, y: f.base, z: stand.z, yaw },
      // in from the left-hand tunnel, a stop at the platform, then off into the right-hand one
      begin() { tx = -mouth - cars[2].cx - 2; wait = 1; trip = true; train.position.x = tx; },
      seat: () => (trip ? seat : null),
    });
  }
  f.finish();
  return {
    update(dt: number) {
      if (wait > 0) { wait -= dt; return; }
      const v = tx < 0 ? Math.max(1.2, Math.min(7, -tx * 0.6)) : Math.min(7, 1.5 + tx * 0.5); // ease into and out of the platform
      const before = tx;
      tx += v * dt;
      if (before < 0 && tx >= 0) { tx = 0; wait = 12; }
      if (tx > exitX) { tx = enterX; wait = 4; }
      if (tx > 0 && cars[2].cx + 3 + tx > mouth + 1) trip = false;
      train.position.x = tx;
      for (const c of cars) c.g.visible = Math.abs(c.cx + tx) < mouth - 2.6;
    },
  };
}

/** Painted rock mountain over the scenic railway shed, craggy like the Great Divide's. */
function mountain(f: Frame, r: number, h: number, x: number, y: number, z: number) {
  addRock(f, rockMass(r, h * 0.8, r * 0.85, 31 + r, { snow: 0.55, tint: '#8a847b', pale: '#c9c3b8' }), x, y, z, r * 0.3);
}

function cartouchePts(w: number, h: number) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = 1 + 0.18 * Math.sin(a * 5) + 0.1 * Math.cos(a * 3);
    pts.push(new THREE.Vector2(Math.cos(a) * (w / 2) * r, h / 2 + Math.sin(a) * (h / 2) * r));
  }
  return pts;
}

let pylonTex: THREE.Texture | null = null;
/** The pylon's dark band: TRY across the top, then the name running down it. */
function pylonTexture() {
  if (pylonTex) return pylonTex;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 2048;
  const g = c.getContext('2d')!;
  g.fillStyle = '#2b2a2c'; g.fillRect(0, 0, 256, 2048);
  g.strokeStyle = '#d9cfa8'; g.lineWidth = 6; g.strokeRect(10, 10, 236, 2028);
  g.fillStyle = '#f2ecd8';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 110px Georgia, serif';
  g.fillText('TRY', 128, 120);
  g.save();
  g.translate(128, 1150);
  g.rotate(Math.PI / 2);
  g.font = 'bold 120px Georgia, serif';
  g.fillText('COASTING  THROUGH  SWITZERLAND', 0, 0, 1750);
  g.restore();
  pylonTex = new THREE.CanvasTexture(c);
  pylonTex.colorSpace = THREE.SRGBColorSpace;
  return pylonTex;
}

let panoTex: THREE.Texture | null = null;
/**
 * The painted Alps of p.63: a jagged snowy range under a pale sky, dark rock
 * showing through the snowfields, a wooded valley and a chalet in the middle.
 */
function alpsPanorama() {
  if (panoTex) return panoTex;
  const Wd = 2048, Ht = 768;
  const c = document.createElement('canvas');
  c.width = Wd; c.height = Ht;
  const g = c.getContext('2d')!;
  panoTex = new THREE.CanvasTexture(c);
  panoTex.colorSpace = THREE.SRGBColorSpace;
  panoTex.anisotropy = 4;
  const tex = panoTex;
  const sky = g.createLinearGradient(0, 0, 0, Ht * 0.7);
  sky.addColorStop(0, '#9fb7cf'); sky.addColorStop(1, '#e9eef0');
  g.fillStyle = sky; g.fillRect(0, 0, Wd, Ht);
  // soft clouds
  g.fillStyle = 'rgba(255,255,255,0.55)';
  for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse((i * 457) % Wd, 60 + ((i * 97) % 120), 120, 22, 0, 0, Math.PI * 2); g.fill(); }
  // Shading the ranges pixel by pixel takes a while: paint them after the first
  // frame (the sky above shows until then, never a black canvas).
  later(function* () {
    // Two ranges shaded pixel by pixel from a noise terrain: lit west faces,
    // shadowed east faces, snow lying on the gentler, higher ground, blue haze
    // on the far range.
    const hash = (x: number, y: number) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
    const noise = (x: number, y: number) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const a = hash(xi, yi), b2 = hash(xi + 1, yi), c2 = hash(xi, yi + 1), d2 = hash(xi + 1, yi + 1);
      return a + (b2 - a) * u + (c2 - a) * v + (a - b2 - c2 + d2) * u * v;
    };
    const fbm = (x: number, y: number, oct = 5) => { let t = 0, amp = 0.5, fr = 1; for (let o = 0; o < oct; o++) { t += amp * noise(x * fr, y * fr); amp *= 0.5; fr *= 2.03; } return t; };
    const img = g.getImageData(0, 0, Wd, Ht);
    const px = img.data;
    const layers = [
      { base: 380, amp: 300, fx: 0.0024, seed: 3, haze: 0.38, snow: 0.47 },
      { base: 520, amp: 210, fx: 0.0032, seed: 11, haze: 0.12, snow: 0.6 },
    ];
    for (const L of layers) {
      for (let x = 0; x < Wd; x++) {
        if (x % 16 === 15) yield;
        const ridge = L.base - L.amp * Math.pow(fbm(x * L.fx, L.seed), 1.6) * 1.9;
        for (let y = Math.max(0, Math.floor(ridge)); y < Ht; y++) {
          const t = (y - ridge) / L.amp;
          const nx = x * 0.012, ny = y * 0.02 + L.seed;
          const hgt = fbm(nx, ny, 4);
          const slope = fbm(nx + 0.04, ny, 4) - fbm(nx - 0.04, ny, 4);
          const light = Math.max(0, Math.min(1, 0.62 + slope * 7 - t * 0.25));
          const snowy = hgt * 0.7 + (1 - t) * 0.55 - Math.abs(slope) * 3 > L.snow;
          let r: number, gg: number, bb: number;
          if (snowy) { r = 200 + 55 * light; gg = 206 + 49 * light; bb = 220 + 35 * light; }
          else { const k = 60 + 90 * light; r = k * 0.95; gg = k * 0.97; bb = k * 1.05; }
          const hz = L.haze + t * 0.1;
          const i = (y * Wd + x) * 4;
          px[i] = r * (1 - hz) + 196 * hz; px[i + 1] = gg * (1 - hz) + 210 * hz; px[i + 2] = bb * (1 - hz) + 226 * hz;
        }
      }
    }
    g.putImageData(img, 0, 0);
    // wooded slopes and the valley
    g.fillStyle = '#4e6544';
    g.beginPath(); g.moveTo(0, Ht);
    for (let x = 0; x <= Wd; x += 32) g.lineTo(x, 560 + Math.sin(x * 0.004) * 30);
    g.lineTo(Wd, Ht); g.fill();
    for (let x = 0; x < Wd; x += 13) {
      const y = 560 + Math.sin(x * 0.004) * 30 + (x % 5) * 4;
      g.fillStyle = (x % 3) ? '#2c4229' : '#365236';
      g.beginPath(); g.moveTo(x - 7, y + 20); g.lineTo(x, y - 18 - (x % 7) * 2); g.lineTo(x + 7, y + 20); g.fill();
    }
    g.fillStyle = '#eef0ee'; g.fillRect(0, 640, Wd, 128);
    // the chalet
    const cx = Wd / 2 - 60, cy = 520;
    g.fillStyle = '#7a5232'; g.fillRect(cx, cy, 120, 60);
    g.fillStyle = '#4a3020'; g.beginPath(); g.moveTo(cx - 20, cy + 4); g.lineTo(cx + 60, cy - 40); g.lineTo(cx + 140, cy + 4); g.fill();
    g.fillStyle = '#f3f3ef'; g.beginPath(); g.moveTo(cx - 20, cy + 4); g.lineTo(cx + 60, cy - 40); g.lineTo(cx + 140, cy + 4); g.lineTo(cx + 120, cy - 2); g.lineTo(cx + 60, cy - 30); g.lineTo(cx, cy - 2); g.fill();
    g.fillStyle = '#2a1e16';
    for (let k = 0; k < 4; k++) g.fillRect(cx + 10 + k * 28, cy + 16, 14, 16);
    g.fillStyle = '#5a3b24'; g.fillRect(cx - 6, cy + 34, 132, 5);
    tex.needsUpdate = true;
  });
  return panoTex;
}
