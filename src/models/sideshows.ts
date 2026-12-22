import * as THREE from 'three';
import { later } from '../look/idle';
import { INDOOR_LOD, ridersMesh } from '../look/crowd';
import { ActorOpts, actors } from './actors';
import { rng } from './carving';
import { flameMesh, tickFire } from './fire';
import { Frame } from './frame';
import { drape, glow, lit, pelmet } from './interior';
import { cloth, playhouse, pulse, room } from './playhouse';
import { cone, ell, meshSDF, smin, V3 } from './sdf';

// What goes on behind the curtains of the smaller shows on the east side. Each
// is an illustration of a written description, which its placard gives (see
// interiors.ts); no picture of any of these rooms is known. The descriptions of
// St. Anthony, the "Ariel" illusion, Mowgli and Pharaoh's Daughter are J.
// Stanton's. For the Baltimore Fire there is only the name on the front.

type Door = { x: number; z: number; w: number; h: number };
type Tick = (dt: number) => void;
type G2 = CanvasRenderingContext2D;

// --- Baltimore Fire ------------------------------------------------------------------
/** A model of the city's waterfront in flames, looked at over a rail. */
export function baltimoreFire(f: Frame, x: number, w: number, door: Door, z1: number, h: number): Tick {
  const z0 = door.z - 0.2, rnd = rng(1904);
  room(f, { x, w, z0, z1, h, wall: '#3b3034', door, ceiling: '#2a2426' });
  const zr = z0 - 13, base = 2.4; // the rail; the height of the model's ground at the front
  const wood = lit('#4a2c1c', 0.2), brass = lit('#c89a43', 0.34, { metalness: 0.4, roughness: 0.4 });
  // night sky full of smoke and glare
  const sky = cloth(1024, 512, (g) => {
    const s = g.createLinearGradient(0, 0, 0, 512);
    s.addColorStop(0, '#120d14'); s.addColorStop(0.45, '#4a1c14'); s.addColorStop(0.75, '#b8431a'); s.addColorStop(1, '#f2a03c');
    g.fillStyle = s; g.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 260; i++) {
      const y = rnd() * 400, r = 20 + rnd() * 70;
      g.fillStyle = `rgba(${y > 230 ? '70,24,16' : '20,14,18'},${0.05 + rnd() * 0.1})`;
      g.beginPath(); g.ellipse(rnd() * 1024, y, r * 1.6, r, -0.4, 0, 7); g.fill();
    }
    // the far skyline
    g.fillStyle = '#1c1012';
    for (let px = 0; px < 1024;) { const bw = 18 + rnd() * 40, bh = 40 + rnd() * 90; g.fillRect(px, 512 - bh, bw, bh); if (rnd() < 0.2) { g.beginPath(); g.moveTo(px, 512 - bh); g.lineTo(px + bw / 2, 470 - bh); g.lineTo(px + bw, 512 - bh); g.fill(); } px += bw; }
    g.fillStyle = '#f6b04a';
    for (let i = 0; i < 240; i++) g.fillRect(rnd() * 1024, 425 + rnd() * 80, 2, 3);
  }, 0.75);
  f.mesh(new THREE.PlaneGeometry(w - 0.4, h - 1), sky, x, h / 2 + 0.5, z1 + 0.25);
  for (const s of [-1, 1]) f.mesh(new THREE.PlaneGeometry(zr - z1 - 1, h - 1), sky, x + s * (w / 2 - 0.12), h / 2 + 0.5, (zr + z1) / 2, (-s * Math.PI) / 2);
  // the ground rises to the back; the harbour in front with its quay
  const rise = (z: number) => base + Math.max(0, zr - 7.5 - z) * 0.13;
  const slope = new THREE.BoxGeometry(w - 0.4, 0.3, zr - 7 - z1);
  const sm = f.mesh(slope, lit('#3a2c28', 0.18), x, (rise(zr - 7) + rise(z1)) / 2 - 0.15, (zr - 7 + z1) / 2);
  sm.rotation.x = Math.atan(0.13);
  f.box(w - 0.4, base - 0.2, 7, lit('#5a2a1a', 0.4, { roughness: 0.15, metalness: 0.4 }), x, 0, zr - 4);
  f.box(w - 0.4, base + 0.05, 0.5, lit('#6b5a4a', 0.2), x, 0, zr - 7.4);
  f.box(w - 0.4, base + 0.3, 0.4, wood, x, 0, zr - 0.4);
  // facades: brick and stone, some with fire behind the windows
  const facades = ['#7c3b2c', '#8d6a4c', '#6a3026', '#9a8468'].map((wall, i) => cloth(128, 192, (g) => {
    g.fillStyle = wall; g.fillRect(0, 0, 128, 192);
    g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < 192; y += 6) g.fillRect(0, y, 128, 1);
    g.fillStyle = '#d2bd98'; g.fillRect(0, 0, 128, 9); g.fillRect(0, 148, 128, 5);
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) {
      const on = rnd() < (i < 2 ? 0.75 : 0.35);
      g.fillStyle = '#d2bd98'; g.fillRect(9 + k * 30, 15 + r * 33, 20, 25);
      g.fillStyle = on ? ['#ffb43c', '#ff7a1e', '#ffd978'][Math.floor(rnd() * 3)] : '#1a1214'; g.fillRect(12 + k * 30, 18 + r * 33, 14, 20);
      g.fillStyle = '#3a2a22'; g.fillRect(18 + k * 30, 18 + r * 33, 2, 20);
    }
    for (let k = 0; k < 3; k++) { g.fillStyle = '#241a18'; g.fillRect(8 + k * 40, 158, 32, 34); g.fillStyle = k % 2 ? '#8e2f22' : '#355043'; g.fillRect(6 + k * 40, 154, 36, 7); }
  }, 0.55));
  const roofs = lit('#2b2322', 0.12), fires: [number, number, number, number, number][][] = [[], [], [], []];
  for (let r = 0; r < 5; r++) {
    const bz = zr - 10.5 - r * 5.2;
    if (bz < z1 + 2.5) break;
    for (let bx = x - w / 2 + 1.8; bx < x + w / 2 - 1.4;) {
      const bw = 2.1 + rnd() * 1.6, bh = 3 + rnd() * 3 + r * 0.75, y = rise(bz) - 0.3;
      if (Math.abs(bx + bw / 2 - door.x - 1) < 1.3) { bx += 2.6; continue; } // the street straight ahead
      if (bx + bw > x + w / 2 - 0.4) break;
      f.box(bw, bh, 2.8, facades[Math.floor(rnd() * 4)], bx + bw / 2, y, bz);
      f.box(bw + 0.2, 0.16, 3, roofs, bx + bw / 2, y + bh, bz);
      f.box(0.3, 0.8, 0.3, roofs, bx + bw * 0.3, y + bh, bz - 0.6);
      const when = Math.min(3, Math.floor(((bx - x + w / 2) / w) * 3.2 + rnd() * 1.2));
      if (rnd() < 0.85) for (let k = 0; k < 3; k++) fires[when].push([bx + rnd() * bw, y + bh * (0.8 + rnd() * 0.2), bz + (rnd() - 0.5) * 2, 2.2 + rnd() * 2, 3.4 + rnd() * 4.5]);
      if (rnd() < 0.45) fires[when].push([bx + bw / 2, y, bz + 1.6, 1.5, 2.6]);
      bx += bw + (rnd() < 0.3 ? 0.9 : 0.12);
    }
  }
  // a domed city hall over the roofs
  {
    const cx = x - 4.5, cz = z1 + 4, y = rise(cz), stone = lit('#a8977c', 0.3);
    f.box(5, 6.4, 3.4, facades[3], cx, y, cz); f.cyl(1.4, 1.5, 2, stone, cx, y + 6.4, cz, 14);
    f.mesh(new THREE.SphereGeometry(1.5, 16, 8, 0, 7, 0, Math.PI / 2).scale(1, 1.3, 1), stone, cx, y + 8.4, cz); f.cyl(0.1, 0.4, 1.6, stone, cx, y + 10.2, cz, 8);
  }
  const flames = fires.map((l) => { const m = flameMesh(l.length ? l : [[x, 3, z1 + 3, 1, 1]]); m.frustumCulled = true; f.add(m, true); return m; });
  // oyster boats and a fire tug at the quay, with streams of water thrown on the fire
  const hull = lit('#2a2a2e', 0.2), cream = lit('#cdbf9f', 0.3), water = new THREE.MeshBasicMaterial({ color: '#c9d8de', transparent: true, opacity: 0.5 });
  for (const [bx, l, tug] of [[-9, 3.4, 0], [-3.2, 4.4, 1], [6.4, 3.6, 0], [10.4, 3, 0]]) {
    const y = base - 0.25, q = zr - 4.4;
    const deck = new THREE.Shape();
    deck.moveTo(-l / 2, 0); deck.quadraticCurveTo(-l / 4, 0.62, l / 4, 0.55); deck.quadraticCurveTo(l * 0.42, 0.4, l / 2 + 0.2, 0); deck.quadraticCurveTo(l * 0.42, -0.4, l / 4, -0.55); deck.quadraticCurveTo(-l / 4, -0.62, -l / 2, 0);
    f.mesh(new THREE.ExtrudeGeometry(deck, { depth: 0.55, bevelEnabled: false, curveSegments: 8 }).rotateX(-Math.PI / 2), hull, x + bx, y, q);
    if (tug) { f.box(1.5, 0.7, 0.7, cream, x + bx, y + 0.5, q); f.cyl(0.16, 0.16, 1, hull, x + bx - 0.3, y + 1.2, q, 8); } else { f.cyl(0.05, 0.06, 3.2, wood, x + bx, y + 0.4, q, 5); f.mesh(new THREE.PlaneGeometry(1.2, 2), lit('#b9a98a', 0.3, { side: THREE.DoubleSide }), x + bx + 0.65, y + 2, q); }
  }
  const jet = (a: V3, b: V3) => { const p = new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + b[0]) / 2, Math.max(a[1], b[1]) + 1.8, (a[2] + b[2]) / 2), new THREE.Vector3(...b)); const m = new THREE.Mesh(new THREE.TubeGeometry(p, 12, 0.05, 5), water); m.userData.dynamic = true; f.add(m, true); };
  jet([x - 2.4, base + 1, zr - 4.4], [x - 1.4, base + 5, zr - 11]);
  jet([x + 1.6, base + 0.6, zr - 8.2], [x + 4, base + 5, zr - 12]);
  // engine companies in the street, an inch and a half to the foot
  const men: ActorOpts[] = [];
  for (let i = 0; i < 16; i++) men.push({ x: x - 10 + i * 1.35 + rnd() * 0.5, y: base + 0.05, z: zr - 8.1 - rnd() * 0.7, ry: Math.PI + rnd() - 0.5, scale: 0.17, coat: '#23262e', hat: 'helmet', hatColor: '#1a1718', right: [1.2, 0.1], left: [1, 0.1] });
  f.add(actors(men), true);
  for (const ex of [-6.4, 1.2, 7.4]) {
    f.cyl(0.22, 0.26, 0.9, brass, x + ex, base + 0.35, zr - 8.4, 10); f.box(1.3, 0.12, 0.4, lit('#8e2f22', 0.4), x + ex + 0.4, base + 0.3, zr - 8.4);
    for (const k of [0, 1]) for (const s of [-1, 1]) f.mesh(new THREE.TorusGeometry(0.24, 0.035, 5, 14), lit('#8e2f22', 0.4), x + ex + k * 0.8, base + 0.26, zr - 8.4 + s * 0.26);
  }
  // the rail and those looking over it
  f.box(w - 1, 0.18, 0.3, brass, x, 3.4, zr + 1.2); f.solid(x, zr + 0.6, w, 1.6, 0, 8); f.solid(x, (zr + z1) / 2, w, zr - z1, 0, h);
  for (let k = -5; k <= 5; k++) f.cyl(0.07, 0.09, 3.3, brass, x + k * 2.5, 0.1, zr + 1.2, 6);
  f.add(ridersMesh([[-7.5, 0.3], [-5.6, -0.2], [4.2, 0.1], [6, -0.3], [9.4, 0.2]].map(([dx, a]) => ({ x: x + dx, y: 0.2, z: zr + 3.4, ry: Math.PI + a, standing: true })), 1905, INDOOR_LOD), true);
  let t = 20;
  return (dt) => {
    tickFire(dt);
    t = (t + dt) % 64;
    // the fire spreads across the city, burns, and dies down for the next showing
    flames.forEach((m, i) => { const k = pulse(t, i * 8, 60 - i * 1.5, 6); m.visible = k > 0.02; m.scale.y = 1; m.position.y = -(1 - k) * 3; });
  };
}

// --- Illusions ------------------------------------------------------------------------
/** Ben Morris's "Ariel": a sleeping girl floats from the stage out over the audience. */
export function ariel(f: Frame, x: number, w: number, door: Door, z1: number, h: number): Tick {
  const back = cloth(1024, 512, (g) => {
    const s = g.createRadialGradient(512, 260, 40, 512, 260, 620);
    s.addColorStop(0, '#4b4f8c'); s.addColorStop(0.5, '#242a5c'); s.addColorStop(1, '#0d1030');
    g.fillStyle = s; g.fillRect(0, 0, 1024, 512);
    const r = rng(77);
    for (let i = 0; i < 220; i++) { g.fillStyle = `rgba(255,240,200,${0.3 + r() * 0.7})`; const q = r() * 1.8 + 0.5; g.beginPath(); g.arc(r() * 1024, r() * 330, q, 0, 7); g.fill(); }
    g.fillStyle = '#f4e3b0'; g.beginPath(); g.arc(770, 120, 46, 0, 7); g.fill(); g.fillStyle = '#242a5c'; g.beginPath(); g.arc(750, 108, 42, 0, 7); g.fill();
    // a garden terrace: balustrade and cypresses
    g.fillStyle = '#10152f'; for (const cx of [90, 180, 860, 950]) { g.beginPath(); g.ellipse(cx, 330, 26, 130, 0, 0, 7); g.fill(); }
    g.fillStyle = '#8c8fb8'; g.fillRect(0, 392, 1024, 12); g.fillRect(0, 462, 1024, 50);
    for (let k = 0; k < 40; k++) { g.beginPath(); g.ellipse(13 + k * 26, 433, 7, 28, 0, 0, 7); g.fill(); }
  }, 0.55);
  const z0 = door.z - 0.2;
  const st = playhouse(f, { x, w, z0, z1, h, wall: '#4a3560', velvet: '#6a2348', door, stage: { d: 13, y: 3.2, w: 20, h: 13 }, rows: 4, seed: 546, back, boards: '#4e3a2c' });
  const y = st.y, zs = st.zs;
  const gold = lit('#d0a24a', 0.4, { metalness: 0.4, roughness: 0.35 }), ebony = lit('#17131a', 0.2, { roughness: 0.3 }), red = lit('#8e2436', 0.36);
  // couch, spirit cabinet, tables of apparatus
  f.box(6, 0.5, 2, red, x, y + 1.6, zs - 6); f.box(6.2, 0.2, 2.2, gold, x, y + 1.45, zs - 6);
  for (const a of [-2.7, 2.7]) for (const b of [-0.8, 0.8]) f.cyl(0.08, 0.14, 1.5, gold, x + a, y, zs - 6 + b, 7);
  f.box(3.4, 7.4, 0.2, ebony, x + 7.6, y, zs - 10); for (const s of [-1, 1]) { f.box(0.3, 7.4, 2.6, ebony, x + 7.6 + s * 1.7, y, zs - 8.8); f.mesh(drape(0.9, 6.8, 3, 0.15), red, x + 7.6 + s * 1.2, y + 0.1, zs - 7.5); }
  f.box(3.9, 0.4, 3, gold, x + 7.6, y + 7.4, zs - 8.8);
  for (const s of [-1, 1]) {
    const tx = x + s * 7.4, tz = zs - 3;
    f.cyl(0.9, 0.9, 0.12, gold, tx, y + 2.8, tz, 16); f.cyl(0.06, 0.06, 2.8, gold, tx, y, tz, 6); f.cyl(0.5, 0.6, 0.12, gold, tx, y, tz, 10); f.mesh(new THREE.CylinderGeometry(0.92, 0.95, 0.7, 18, 1, true), red, tx, y + 2.5, tz);
    if (s < 0) { f.cyl(0.42, 0.36, 0.75, ebony, tx, y + 2.95, tz, 14); f.cyl(0.62, 0.62, 0.05, ebony, tx, y + 3.7, tz, 16); f.sphere(0.2, lit('#efe9da', 0.4), tx, y + 3.95, tz, 9); f.sphere(0.13, lit('#efe9da', 0.4), tx, y + 4.2, tz + 0.05, 8); for (const q of [-1, 1]) f.box(0.07, 0.42, 0.05, lit('#efe9da', 0.4), tx + q * 0.07, y + 4.25, tz); }
    else { f.sphere(0.42, lit('#8fb6c4', 0.7, { roughness: 0.08 }), tx, y + 3.45, tz, 16); f.cyl(0.25, 0.35, 0.2, gold, tx, y + 2.92, tz, 10); }
  }
  f.add(actors([
    { x: x - 4.4, y, z: zs - 4.6, ry: 0.7, coat: '#15151b', trousers: '#15151b', hair: '#1b1410', beard: true, right: [1.9, 0.2], left: [1.5, 0.5], holds: 'wand' },
    { x: x + 4.6, y, z: zs - 7.2, ry: -0.5, coat: '#8e2436', trousers: '#1c1c24', hat: 'band', hatColor: '#d0a24a', left: [0.3, 0.3], right: [0.9, 0.2] },
  ]), true);
  // Ariel, asleep on the air: a pale gown trailing below her
  const air = new THREE.Group();
  air.userData.dynamic = true;
  const girl = actors([{ x: 0, y: 0, z: 0, robe: '#e9eef4', sash: '#b7c9e6', skin: '#e3b592', hair: '#8a5a2c', longHair: true, pose: 'lie', left: [0.1, 0.2], right: [0.1, 0.2] }]);
  girl.rotation.y = Math.PI / 2;
  air.add(girl);
  const veil = new THREE.Mesh(drape(4.6, 1.9, 5, 0.22), lit('#dfe7f2', 0.4, { side: THREE.DoubleSide, transparent: true, opacity: 0.8 }));
  veil.position.set(0.7, -2, 0);
  veil.userData.dynamic = true;
  air.add(veil);
  f.add(air, true);
  let t = 6;
  return (dt) => {
    t = (t + dt) % 46;
    const s = (a: number, b: number) => THREE.MathUtils.smoothstep(t, a, b);
    const up = s(4, 12) - s(38, 44), out = s(13, 22) - s(29, 37), side = Math.sin(((t - 13) / 24) * Math.PI * 2) * 5 * out;
    air.position.set(x + side, y + 2.4 + up * 5.2 + Math.sin(t * 1.3) * 0.14 * up, zs - 6 + out * 17);
    air.rotation.set(0, side * 0.05 + out * 0.2, Math.sin(t * 0.8) * 0.04 * up);
    veil.visible = up > 0.15;
    veil.scale.y = Math.max(0.05, up);
    veil.position.y = -1.95 * Math.max(0.05, up);
  };
}

// --- Mowgli ------------------------------------------------------------------------------
/** The great ape in a barred den dressed as a jungle. */
export function mowgli(f: Frame, x: number, w: number, door: Door, h: number): Tick {
  const z0 = door.z - 0.2, zr = z0 - 13, z1 = zr - 19;
  room(f, { x, w, z0, z1, h, wall: '#5a6240', door });
  const iron = lit('#3a3c3e', 0.16, { metalness: 0.6, roughness: 0.4 }), bark = lit('#5b442c', 0.22), straw = lit('#b99a55', 0.3), leaf = lit('#4c6b34', 0.3, { side: THREE.DoubleSide }), brass = lit('#c89a43', 0.34, { metalness: 0.4, roughness: 0.4 });
  const jungle = cloth(1024, 512, (g) => {
    const r = rng(1894), s = g.createLinearGradient(0, 0, 0, 512);
    s.addColorStop(0, '#d8d49a'); s.addColorStop(0.5, '#8fa765'); s.addColorStop(1, '#3f5230');
    g.fillStyle = s; g.fillRect(0, 0, 1024, 512);
    for (let l = 0; l < 3; l++) {
      const c = ['#7d9660', '#4f6e3c', '#2c4526'][l];
      for (let k = 0; k < 9 + l * 2; k++) {
        const px = r() * 1024, pw = 10 + l * 9;
        g.fillStyle = ['#8a8b62', '#5d5a3a', '#35301f'][l]; g.fillRect(px, 0, pw, 512);
        g.strokeStyle = c; g.lineWidth = 3 + l; g.beginPath(); g.moveTo(px, r() * 80); g.quadraticCurveTo(px + 60, 200 + r() * 150, px + 130, r() * 90); g.stroke();
      }
      g.fillStyle = c;
      for (let k = 0; k < 260; k++) { const px = r() * 1024, py = (l === 2 ? r() * 0.22 + (r() < 0.5 ? 0 : 0.8) : r()) * 512; g.beginPath(); g.ellipse(px, py, 8 + r() * 26, 4 + r() * 9, r() * 3, 0, 7); g.fill(); }
    }
  }, 0.5);
  const cw = w - 1;
  f.mesh(new THREE.PlaneGeometry(cw, 15), jungle, x, 9.4, z1 + 0.25);
  for (const s of [-1, 1]) f.mesh(new THREE.PlaneGeometry(zr - z1, 15), jungle, x + s * (w / 2 - 0.42), 9.4, (zr + z1) / 2, (-s * Math.PI) / 2);
  // the den: a raised floor of straw, bars to a cornice, a roof of planks
  f.box(cw, 1.9, zr - z1 - 0.3, lit('#6a4d30', 0.22), x, 0, (zr + z1) / 2); f.box(cw - 0.4, 0.2, zr - z1 - 0.8, straw, x, 1.9, (zr + z1) / 2);
  f.box(cw, 0.7, 0.8, lit('#7b2a22', 0.36), x, 14, zr); f.box(cw, h - 14.7, 0.5, lit('#5a6240', 0.28), x, 14.7, zr); f.box(cw, 2, 0.4, lit('#7b2a22', 0.36), x, 0, zr + 0.1); f.box(cw, 0.25, 0.7, brass, x, 1.95, zr);
  for (let k = 0; k <= 46; k++) f.cyl(0.075, 0.075, 12, iron, x - cw / 2 + (k * cw) / 46, 2, zr, 6);
  for (const y of [3.9, 9.8]) f.box(cw, 0.22, 0.22, iron, x, y, zr);
  f.solid(x, (zr + z1) / 2, w, zr - z1 + 0.8, 0, h);
  // a dead tree with a rope
  const limbs: [V3, V3, number, number][] = [[[4, 2, -9], [3, 8, -9.5], 0.95, 0.7], [[3, 8, -9.5], [-3.5, 10.6, -8.5], 0.55, 0.34], [[-3.5, 10.6, -8.5], [-8.5, 10.4, -8], 0.34, 0.18], [[3, 8, -9.5], [7, 12.5, -10], 0.6, 0.3], [[7, 12.5, -10], [10.5, 13.2, -8.5], 0.3, 0.14], [[3.4, 5.4, -9.2], [7.6, 6.6, -6.5], 0.5, 0.35]];
  const between = (m: THREE.Material, a: V3, b: V3, ra: number, rb: number) => { const p = new THREE.Vector3(x + a[0], a[1], zr + a[2]), q = new THREE.Vector3(x + b[0], b[1], zr + b[2]); const o = f.mesh(new THREE.CylinderGeometry(rb, ra, p.distanceTo(q) + rb, 9), m); o.position.copy(p).add(q).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize()); };
  for (const [a, b, ra, rb] of limbs) { between(bark, a, b, ra, rb); f.sphere(rb * 1.05, bark, x + b[0], b[1], zr + b[2], 8); }
  between(straw, [-7.6, 10.4, -8], [-7.6, 4.4, -8], 0.12, 0.12); f.sphere(0.35, straw, x - 7.6, 4.3, zr - 8, 8);
  // broad leaves round the edges of the den, a trough and some fruit
  const r = rng(9), blade = new THREE.SphereGeometry(1, 8, 6).scale(0.34, 1.5, 0.05).translate(0, 1.4, 0);
  for (let k = 0; k < 14; k++) {
    const px = x + (k % 2 ? 1 : -1) * (cw / 2 - 1.2 - r() * 1.6), pz = zr - 3 - r() * 13;
    for (let j = 0; j < 7; j++) { const a = (j / 7) * 6.28 + r(), q = f.mesh(blade.clone(), leaf, px, 2, pz); q.rotation.set(0, a, 0.5 + r() * 0.5, 'YZX'); q.scale.setScalar(0.8 + r() * 0.9); }
  }
  f.box(3, 0.6, 1.1, bark, x + 6.5, 2.1, zr - 2.6);
  for (let k = 0; k < 8; k++) f.sphere(0.2, k % 3 ? lit('#c9632a', 0.4) : lit('#d8b83c', 0.4), x + 5.5 + (k % 4) * 0.6, 2.75, zr - 2.8 + (k > 3 ? 0.4 : 0), 8);
  // rail, keeper and visitors
  f.box(cw, 0.16, 0.25, brass, x, 3.3, zr + 4); f.solid(x, zr + 3.6, w, 1.2, 0, 6);
  for (let k = -5; k <= 5; k++) f.cyl(0.07, 0.09, 3.3, brass, x + (k * cw) / 10.4, 0.1, zr + 4, 6);
  f.add(ridersMesh([
    { x: x + 8.6, y: 0.2, z: zr + 1.6, ry: -0.5, standing: true, sex: 'man', suit: '#6b5a3a' },
    { x: x - 8, y: 0.2, z: zr + 6.4, ry: Math.PI - 0.4, standing: true }, { x: x - 6, y: 0.2, z: zr + 6, ry: Math.PI - 0.3, standing: true },
    { x: x + 5, y: 0.2, z: zr + 6.2, ry: Math.PI + 0.3, standing: true }, { x: x - 10, y: 0.2, z: zr + 7, ry: Math.PI - 0.6, standing: true, scale: 0.72 },
  ], 1894, INDOOR_LOD), true);
  // the ape, sculpted once the page is idle
  const ape = new THREE.Group();
  ape.position.set(x - 1, 2.1, zr - 5.4);
  ape.userData.dynamic = true;
  f.add(ape, true);
  later(function* () { ape.add(orangutan()); });
  let t = 0;
  return (dt) => {
    t += dt;
    ape.rotation.set(Math.sin(t * 0.9) * 0.012, Math.sin(t * 0.23) * 0.22, Math.sin(t * 0.45) * 0.035);
    ape.scale.y = 1 + Math.sin(t * 1.5) * 0.008;
  };
}

/** A big male orangutan sitting on the ground, facing +z, about 5 ft to the crest. */
function orangutan() {
  const face = (x: number, y: number, z: number) => {
    const X = Math.abs(x);
    let d = ell(X, y, z, [0, 4.15, 0.72], [0.52, 0.62, 0.42]);
    d = smin(d, ell(X, y, z, [0, 3.72, 1.1], [0.46, 0.36, 0.42]), 0.25); // muzzle
    d = smin(d, ell(X, y, z, [0.66, 4.12, 0.62], [0.42, 0.72, 0.2]), 0.22); // cheek flange
    return smin(d, ell(X, y, z, [0.2, 4.5, 1.05], [0.3, 0.1, 0.14]), 0.12); // brow
  };
  const skin = (x: number, y: number, z: number) => {
    const s = Math.sign(x) || 1, X = Math.abs(x);
    let d = face(x, y, z);
    const hand = s > 0 ? ell(x, y, z, [1.75, 0.22, 1.7], [0.36, 0.2, 0.5]) : ell(x, y, z, [-1.35, 1.85, 1.75], [0.34, 0.26, 0.42]);
    d = Math.min(d, hand, ell(X, y, z, [1.05, 0.28, 2.15], [0.3, 0.24, 0.62]));
    return d;
  };
  const sdf = (x: number, y: number, z: number) => {
    const X = Math.abs(x), R = x > 0;
    let d = ell(X, y, z, [0, 1.75, 0], [1.42, 1.75, 1.25]);
    d = smin(d, ell(X, y, z, [0, 1.3, 0.6], [1.18, 1.05, 0.9]), 0.4); // belly
    d = smin(d, ell(X, y, z, [0, 3, -0.05], [1.35, 0.8, 0.85]), 0.5); // shoulders
    d = smin(d, ell(X, y, z, [0, 4.3, 0.22], [0.72, 0.85, 0.68]), 0.3);
    d = smin(d, ell(X, y, z, [0, 3.1, 0.85], [0.5, 0.65, 0.3]), 0.25); // throat pouch
    d = smin(d, face(x, y, z), 0.08);
    // long arms: one planted on the floor, one across the knee
    d = smin(d, R ? Math.min(cone(x, y, z, [1.15, 3.05, 0], [1.95, 1.7, 0.6], 0.55, 0.42), cone(x, y, z, [1.95, 1.7, 0.6], [1.8, 0.35, 1.45], 0.42, 0.25)) : Math.min(cone(x, y, z, [-1.15, 3.05, 0], [-2, 1.75, 0.5], 0.55, 0.42), cone(x, y, z, [-2, 1.75, 0.5], [-1.4, 1.9, 1.55], 0.42, 0.24)), 0.22);
    // bent legs, soles together in front
    d = smin(d, Math.min(cone(X, y, z, [0.7, 0.7, 0.3], [1.45, 1.35, 1.2], 0.6, 0.42), cone(X, y, z, [1.45, 1.35, 1.2], [1.05, 0.32, 1.85], 0.4, 0.24)), 0.2);
    // hair in hanging locks
    const lock = 0.055 * Math.sin(Math.atan2(x, z) * 17 + Math.sin(y * 2.2) * 1.4) + 0.03 * Math.sin(Math.atan2(x, z) * 41 + y * 3);
    const sk = skin(x, y, z);
    return Math.min(d + lock * Math.min(1, Math.max(0, sk * 4)), sk);
  };
  const g = meshSDF(sdf, [0, 2.55, 0.3], 2.9, 88, () => true, 2);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), a = new THREE.Color(), b = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.min(1, Math.max(0, skin(x, y, z) * 12));
    const n = 0.5 + 0.5 * Math.sin(Math.atan2(x, z) * 17 + Math.sin(y * 2.2) * 1.4);
    a.set('#8a3c14').lerp(b.set('#c4692a'), n * 0.75 + (y > 3.9 ? 0.15 : 0));
    b.set('#4a3a34').lerp(new THREE.Color('#8a6a58'), Math.max(0, Math.min(1, (z - 1.05) * 2.2)));
    a.lerp(b, 1 - k);
    col[i * 3] = a.r; col[i * 3 + 1] = a.g; col[i * 3 + 2] = a.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, emissive: '#20100a' });
  m.userData.noLook = true;
  const o = new THREE.Group();
  const body = new THREE.Mesh(g, m);
  body.castShadow = body.receiveShadow = true;
  o.add(body);
  const eyeM = new THREE.MeshStandardMaterial({ color: '#2a1408', roughness: 0.08, emissive: '#1a0c04' }), dark = new THREE.MeshStandardMaterial({ color: '#1d1412', roughness: 0.9 });
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 9), eyeM); e.position.set(s * 0.2, 4.34, 1.12); o.add(e);
    const n = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6).scale(1.2, 0.7, 0.5), dark); n.position.set(s * 0.08, 3.96, 1.38); o.add(n);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.022, 5, 20, 1.7).rotateZ(Math.PI + 0.72).rotateX(0.25), dark);
  mouth.position.set(0, 4.02, 1.45);
  mouth.scale.set(0.95, 1, 0.6);
  o.add(mouth);
  o.traverse((q) => { q.userData.dynamic = true; });
  return o;
}

// --- The Seven Temptations of St. Anthony ----------------------------------------------------
const flesh = '#dcae8a';
/** The saint at prayer; behind him, out of his sight, a lady in a flowing gown. */
function saintPicture(hair: string, gown: string, shade: string, seed: number) {
  return cloth(1024, 600, (g: G2) => {
    const r = rng(seed), s = g.createRadialGradient(330, 220, 30, 500, 300, 720);
    s.addColorStop(0, '#c99b57'); s.addColorStop(0.35, '#7a5230'); s.addColorStop(1, '#1d130d');
    g.fillStyle = s; g.fillRect(0, 0, 1024, 600);
    // cave mouth with evening sky, rocks
    g.fillStyle = '#5f7f94'; g.beginPath(); g.ellipse(560, 200, 130, 150, 0.1, 0, 7); g.fill();
    g.save(); g.clip();
    const eve = g.createLinearGradient(0, 60, 0, 350); eve.addColorStop(0, '#4f6f8c'); eve.addColorStop(0.6, '#d9a878'); eve.addColorStop(1, '#e9c48a');
    g.fillStyle = eve; g.fillRect(400, 40, 330, 330); g.fillStyle = '#7d5f4a'; g.beginPath(); g.moveTo(400, 320); g.lineTo(500, 262); g.lineTo(570, 306); g.lineTo(640, 280); g.lineTo(730, 330); g.lineTo(730, 380); g.lineTo(400, 380); g.fill();
    g.restore();
    for (let i = 0; i < 130; i++) { const px = r() * 1024, py = r() < 0.6 ? 450 + r() * 150 : r() * 60; g.fillStyle = `rgba(${40 + r() * 50},${28 + r() * 34},${18 + r() * 22},.5)`; g.beginPath(); g.ellipse(px, py, 30 + r() * 70, 14 + r() * 30, r(), 0, 7); g.fill(); }
    // the lady, at the left: a full classical gown and a scarf blown about her
    const L = (pts: number[][], c: string) => { g.fillStyle = c; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i += 2) g.quadraticCurveTo(pts[i][0], pts[i][1], pts[(i + 1) % pts.length][0], pts[(i + 1) % pts.length][1]); g.fill(); };
    L([[262, 190], [222, 230], [240, 300], [190, 420], [160, 560], [290, 585], [420, 560], [380, 420], [338, 300], [352, 230], [316, 190], [290, 200]], gown);
    g.strokeStyle = shade; g.lineWidth = 4; g.lineCap = 'round';
    for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(258 + k * 8, 300); g.quadraticCurveTo(240 + k * 13, 430, 190 + k * 26, 562); g.stroke(); }
    g.strokeStyle = shade; g.lineWidth = 7; g.beginPath(); g.moveTo(244, 296); g.quadraticCurveTo(290, 312, 336, 296); g.stroke();
    g.strokeStyle = flesh; g.lineWidth = 19; g.beginPath(); g.moveTo(338, 214); g.quadraticCurveTo(400, 236, 452, 190); g.stroke(); g.beginPath(); g.moveTo(240, 214); g.quadraticCurveTo(196, 262, 214, 318); g.stroke();
    g.strokeStyle = 'rgba(226,190,150,.6)'; g.lineWidth = 15; g.beginPath(); g.moveTo(452, 190); g.bezierCurveTo(420, 90, 180, 90, 130, 220); g.bezierCurveTo(100, 320, 130, 380, 92, 440); g.stroke();
    g.fillStyle = flesh; g.fillRect(278, 160, 24, 40); g.beginPath(); g.ellipse(292, 138, 25, 32, 0.12, 0, 7); g.fill();
    g.fillStyle = hair; g.beginPath(); g.ellipse(284, 122, 34, 28, -0.2, 0, 7); g.fill(); g.beginPath(); g.ellipse(262, 158, 13, 42, 0.12, 0, 7); g.fill();
    g.fillStyle = '#3a2418'; g.fillRect(297, 137, 8, 3); g.fillStyle = '#a8483a'; g.fillRect(297, 155, 9, 3);
    // the saint, at the right, kneeling with his back to her before a crucifix and a skull
    L([[720, 215], [664, 260], [650, 360], [610, 470], [560, 545], [720, 575], [870, 550], [850, 470], [820, 360], [790, 250], [760, 214], [740, 206]], '#4a3322');
    g.strokeStyle = '#33221a'; g.lineWidth = 5; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(690 + k * 18, 270); g.quadraticCurveTo(670 + k * 22, 400, 620 + k * 40, 545); g.stroke(); }
    g.strokeStyle = '#cdb98a'; g.lineWidth = 6; g.beginPath(); g.moveTo(668, 372); g.quadraticCurveTo(740, 394, 826, 366); g.stroke();
    g.strokeStyle = '#4a3322'; g.lineWidth = 34; g.beginPath(); g.moveTo(770, 262); g.quadraticCurveTo(810, 330, 868, 306); g.stroke();
    g.fillStyle = '#c9996f'; g.beginPath(); g.ellipse(884, 294, 13, 26, 0.35, 0, 7); g.fill();
    g.beginPath(); g.ellipse(764, 172, 30, 36, 0.35, 0, 7); g.fill();
    g.fillStyle = '#c9c0b0'; g.beginPath(); g.ellipse(738, 172, 20, 32, 0.2, 0, 7); g.fill(); g.beginPath(); g.moveTo(752, 192); g.quadraticCurveTo(800, 200, 794, 178); g.quadraticCurveTo(812, 240, 786, 268); g.quadraticCurveTo(752, 240, 752, 192); g.fill();
    g.strokeStyle = '#eccb74'; g.lineWidth = 5; g.beginPath(); g.ellipse(752, 146, 52, 17, -0.1, 0, 7); g.stroke();
    g.fillStyle = '#6a5038'; g.fillRect(890, 390, 134, 210); g.fillStyle = '#7d6146'; g.fillRect(880, 378, 144, 22);
    g.fillStyle = '#3a2416'; g.fillRect(950, 176, 13, 204); g.fillRect(914, 222, 84, 12);
    g.fillStyle = '#d9cbaa'; g.beginPath(); g.ellipse(915, 354, 22, 20, 0, 0, 7); g.fill(); g.fillRect(903, 364, 24, 14); g.fillStyle = '#2a1c12'; g.beginPath(); g.arc(908, 354, 5, 0, 7); g.arc(922, 354, 5, 0, 7); g.fill();
    // old varnish
    const v = g.createRadialGradient(512, 300, 200, 512, 300, 640); v.addColorStop(0, 'rgba(90,60,20,.06)'); v.addColorStop(1, 'rgba(20,10,5,.55)'); g.fillStyle = v; g.fillRect(0, 0, 1024, 600);
  }, 0.5);
}

/** The small room where the picture was unveiled, and changed when the lecture palled. */
export function stAnthony(f: Frame, x: number, w: number, door: Door, z1: number, h: number): Tick {
  const z0 = door.z - 0.2;
  room(f, { x, w, z0, z1, h, wall: '#54243a', door });
  const gold = lit('#c89a43', 0.42, { metalness: 0.4, roughness: 0.4 }), velvet = lit('#5a1f30', 0.36, { side: THREE.DoubleSide });
  const pw = 11.6, ph = 6.8, px = x - 2, py = 2.6, pz = z1 + 0.6;
  const pics = [saintPicture('#d9a94a', '#e8dccb', '#b9a78f', 3), saintPicture('#2c1a12', '#a9c0b4', '#738d80', 8)].map((m) => {
    const o = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), m);
    o.position.set(px, py + ph / 2, pz);
    o.userData.dynamic = true;
    f.add(o, true);
    return o;
  });
  for (const s of [-1, 1]) { f.box(0.7, ph + 1.4, 0.7, gold, px + s * (pw / 2 + 0.35), py - 0.7, pz); f.box(pw, 0.7, 0.7, gold, px, s > 0 ? py + ph : py - 0.7, pz); }
  f.box(pw + 5, 0.16, 0.16, gold, px, py + ph + 0.95, pz + 0.9);
  const curtains = [-1, 1].map((s) => {
    const m = new THREE.Mesh(drape(pw / 2 + 0.6, ph + 1.6, 7).translate((-s * (pw / 2 + 0.6)) / 2, 0, 0), velvet);
    m.position.set(px + s * (pw / 2 + 0.7), py - 0.7, pz + 0.9);
    m.userData.dynamic = true;
    m.castShadow = true;
    f.add(m, true);
    return m;
  });
  f.mesh(pelmet(pw + 3, 1.2), velvet, px, py + ph + 1.4, pz + 1.1);
  for (const s of [-1, 1]) { f.cyl(0.05, 0.05, 1.4, gold, px + s * 3, py + ph + 0.6, pz + 2.2, 5); f.sphere(0.24, glow(), px + s * 3, py + ph + 0.5, pz + 2.2, 9); }
  f.box(pw + 2, 0.14, 0.2, gold, px, 3.1, z1 + 4.2); f.solid(px, z1 + 2.2, pw + 2.4, 4.2, 0, h);
  for (let k = -3; k <= 3; k++) f.cyl(0.07, 0.09, 3, gold, px + k * 2.2, 0.1, z1 + 4.2, 6);
  f.add(ridersMesh([
    { x: px + pw / 2 + 2.6, y: 0.2, z: z1 + 2, ry: 0.5, standing: true, sex: 'man', suit: '#26262e' },
    ...[[-4, 0.2], [-2, -0.1], [3.4, -0.3]].map(([dx, a]) => ({ x: px + dx, y: 0.2, z: z1 + 6.4, ry: Math.PI + a, standing: true, sex: 'man' as const })),
  ], 356, INDOOR_LOD), true);
  let t = 8;
  return (dt) => {
    t = (t + dt) % 52;
    const shut = Math.max(1 - pulse(t, 2, 24, 2.5) - pulse(t, 28, 50, 2.5), 0);
    pics[0].visible = t < 26;
    pics[1].visible = !pics[0].visible;
    for (const m of curtains) m.scale.x = 0.17 + 0.83 * shut;
  };
}

// --- Pharaoh's Daughter --------------------------------------------------------------------------
/** The open stage: the princess, come to drown herself in the Nile, finds the child in the bulrushes. */
export function pharaohsDaughter(f: Frame, x: number, z: number, w: number, h: number, y: number): Tick {
  const back = cloth(512, 512, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 330);
    sky.addColorStop(0, '#2d3f66'); sky.addColorStop(0.6, '#c9825a'); sky.addColorStop(1, '#f0c98a');
    g.fillStyle = sky; g.fillRect(0, 0, 512, 330);
    g.fillStyle = '#f7e3b0'; g.beginPath(); g.arc(330, 262, 30, 0, 7); g.fill();
    const tri = (px: number, b: number, s: number, l: string, d: string) => {
      g.fillStyle = l; g.beginPath(); g.moveTo(px, b - s * 0.7); g.lineTo(px - s * 0.62, b); g.lineTo(px + s * 0.2, b); g.fill();
      g.fillStyle = d; g.beginPath(); g.moveTo(px, b - s * 0.7); g.lineTo(px + s * 0.2, b); g.lineTo(px + s * 0.62, b); g.fill();
    };
    g.fillStyle = '#b98a55'; g.fillRect(0, 312, 512, 200);
    tri(180, 322, 210, '#d9a566', '#8d5f3e'); tri(420, 320, 120, '#cf9a60', '#875b3d');
    g.fillStyle = '#5f7f8a'; g.fillRect(0, 352, 512, 160);
    g.fillStyle = 'rgba(247,227,176,.5)'; for (let i = 0; i < 16; i++) g.fillRect(304 + (i % 3) * 9, 354 + i * 9, 50 - i * 2, 2);
    for (const [px, ph] of [[96, 150], [462, 170]]) {
      g.strokeStyle = '#3c2f22'; g.lineWidth = 6; g.beginPath(); g.moveTo(px, 400); g.quadraticCurveTo(px + 8, 400 - ph / 2, px + 2, 400 - ph); g.stroke();
      g.strokeStyle = '#37492f'; g.lineWidth = 7;
      for (let k = 0; k < 8; k++) { const a = Math.PI * (k / 7); g.beginPath(); g.moveTo(px + 2, 400 - ph); g.quadraticCurveTo(px + Math.cos(a) * 30, 374 - ph, px + Math.cos(a) * 52, 416 - ph - Math.sin(a) * 22); g.stroke(); }
    }
    for (const px of [0, 456]) {
      g.fillStyle = '#c7a368'; g.fillRect(px, 0, 56, 512); g.fillStyle = '#8e6a3f'; g.fillRect(px + 42, 0, 14, 512);
      for (let k = 0; k < 11; k++) { g.fillStyle = ['#a8432f', '#2f6470', '#d8b45c'][k % 3]; g.fillRect(px, 20 + k * 46, 56, 9); }
    }
  });
  f.mesh(new THREE.PlaneGeometry(w, h + 3), back, x, y + (h + 3) / 2, z - 9.2);
  const v = lit('#6d2230', 0.34, { side: THREE.DoubleSide }), gold = lit('#c89a43', 0.4, { metalness: 0.4, roughness: 0.4 });
  for (const s of [-1, 1]) f.mesh(drape(2.2, h - 0.2, 4), v, x + s * (w / 2 - 1.1), y, z - 3.4);
  f.mesh(pelmet(w, 1.8), v, x, y + h, z - 3.2);
  f.box(w - 1, 0.3, 0.5, gold, x, y, z - 0.7);
  for (let k = -4; k <= 4; k++) f.sphere(0.2, glow(), x + (k * (w - 2)) / 9, y + 0.4, z - 0.75, 8);
  // the river across the back, its bank, bulrushes and the ark
  f.box(w - 0.4, 0.18, 3.4, lit('#4f7683', 0.4, { roughness: 0.12, metalness: 0.3 }), x, y, z - 7.4);
  f.box(w - 0.4, 0.34, 0.8, lit('#a8854f', 0.32), x, y, z - 5.6);
  const reed = lit('#6f8a45', 0.34), tip = lit('#6a4526', 0.3), r = rng(12);
  for (let k = 0; k < 46; k++) {
    const rx = x + (r() < 0.55 ? -1.5 - r() * 4 : 1.9 + r() * 3.7), rz = z - 6 - r() * 2.8, rh = 1.7 + r() * 2.2;
    const q = f.cyl(0.03, 0.05, rh, reed, rx, y, rz, 5); q.rotation.z = (r() - 0.5) * 0.18;
    if (k % 2) f.cyl(0.08, 0.08, 0.5, tip, rx, y + rh - 0.2, rz, 6);
  }
  const ark = new THREE.Group();
  ark.userData.dynamic = true;
  const wicker = lit('#b98d50', 0.36), linen = lit('#efe6d0', 0.42), baby = lit('#d3a07c', 0.4);
  const put = (g: THREE.BufferGeometry, m: THREE.Material, px: number, py: number, pz: number) => { const o = new THREE.Mesh(g, m); o.position.set(px, py, pz); o.castShadow = true; o.userData.dynamic = true; ark.add(o); };
  put(new THREE.SphereGeometry(0.8, 16, 7, 0, 7, Math.PI / 2, Math.PI / 2).scale(1, 0.6, 0.62), wicker, 0, 0.42, 0);
  put(new THREE.TorusGeometry(0.78, 0.07, 5, 22).rotateX(Math.PI / 2).scale(1, 1, 0.62), wicker, 0, 0.42, 0);
  put(new THREE.SphereGeometry(0.62, 14, 6, 0, 7, 0, Math.PI / 2).scale(1, 0.45, 0.6), linen, 0.1, 0.38, 0); put(new THREE.SphereGeometry(0.19, 12, 9), baby, -0.42, 0.62, 0);
  ark.position.set(x + 0.3, y + 0.12, z - 6.9);
  f.add(ark, true);
  f.add(actors([
    { x: x - 1.5, y, z: z - 4.7, ry: 2.5, robe: '#efe6d0', sash: '#2f6f7a', skin: '#b98458', hair: '#15100e', longHair: true, hat: 'crown', hatColor: '#2f6f7a', pose: 'kneel', left: [1.3, 0.1], right: [1.4, 0.05] },
    { x: x + 3, y, z: z - 4.2, ry: -2.2, robe: '#d8b45c', sash: '#8e2f22', skin: '#a8724a', hair: '#15100e', longHair: true, hat: 'band', left: [0.6, 0.3], right: [2.2, 0.2] },
    { x: x - 4, y, z: z - 3.9, ry: 1.9, robe: '#c98a6a', sash: '#efe6d0', skin: '#8a5a3a', hair: '#15100e', longHair: true, hat: 'band', right: [0.9, 0.15], left: [0.5, 0.2], holds: 'fan' },
  ]), true);
  let t = 0;
  return (dt) => { t += dt; ark.position.y = y + 0.12 + Math.sin(t * 1.1) * 0.05; ark.rotation.set(Math.sin(t * 0.8) * 0.05, Math.sin(t * 0.3) * 0.2, Math.sin(t * 1.3) * 0.05); };
}
