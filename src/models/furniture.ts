import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BuildCtx, mat } from '../kit';
import { AIRSHIP, BLOCKS, TOWER } from '../siteplan';
import { MINIRAIL } from './minirail';

// --- Things on the walks -----------------------------------------------------------
// The furniture of the promenades, from the photographs:
// - the Palm Garden (souvenir plate p.58): a café of small round tables and
//   bentwood chairs between the east walk and the Air Ships, palms in tubs,
//   thin lamp posts among the tables, and a square refreshment kiosk with big
//   windows (p.58 shows it beside the Air Ships stair);
// - park benches with their backs to the lake along the walks (4a12422);
// - weighing machines and slot cabinets by the kiosk (p.58, foreground);
// - tall lamp posts with a globe on top along both walks (4a12424, p.58).
// Exact counts and spacing are our guess.

type G = THREE.BufferGeometry;
const flat = (g: G) => (g.index ? g.toNonIndexed() : g);

/** True when (x, z) is clear of buildings, the tower, the Air Ships and the little railway. */
function clear(x: number, z: number, r: number) {
  for (const b of BLOCKS) {
    if (b.walkable || b.shape === 'gate') continue;
    if (Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r) return false;
  }
  if (Math.abs(x - TOWER.x) < TOWER.base / 2 + 8 + r && Math.abs(z - TOWER.z) < TOWER.base / 2 + 8 + r) return false;
  if (Math.hypot(x - AIRSHIP.x, z - AIRSHIP.z) < 34 + r) return false;
  if (x > MINIRAIL.xWest - 9 - r && x < MINIRAIL.xEast + 2 + r && z > MINIRAIL.z0 - 12 - r && z < MINIRAIL.z1 + 12 + r) return false;
  return true;
}

export function buildWalkFurniture(ctx: BuildCtx) {
  const { root, bulbs } = ctx;
  const white: G[] = [], ironG: G[] = [], wood: G[] = [], green: G[] = [], tub: G[] = [], trunk: G[] = [], globes: G[] = [], dark: G[] = [];

  // --- pieces, each added at (x, z) turned by ry
  const at = (g: G, x: number, z: number, ry = 0) => flat(g).rotateY(ry).translate(x, 0, z);
  const table = (x: number, z: number) => {
    white.push(at(new THREE.CylinderGeometry(1.25, 1.25, 0.12, 14).translate(0, 2.45, 0), x, z));
    ironG.push(at(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 6).translate(0, 1.2, 0), x, z));
    ironG.push(at(new THREE.CylinderGeometry(0.6, 0.7, 0.08, 10).translate(0, 0.04, 0), x, z));
  };
  const chair = (x: number, z: number, ry: number) => {
    wood.push(at(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 10).translate(0, 1.5, 0), x, z, ry));
    for (const [lx, lz] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) wood.push(at(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 4).translate(lx, 0.75, lz), x, z, ry));
    wood.push(at(new THREE.TorusGeometry(0.45, 0.05, 4, 10, Math.PI).translate(0, 2.0, -0.55), x, z, ry));
    for (const sx of [-0.45, 0.45]) wood.push(at(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 4).translate(sx, 1.75, -0.55), x, z, ry));
  };
  const palm = (x: number, z: number, seed: number) => {
    tub.push(at(new THREE.CylinderGeometry(1.4, 1.1, 2.2, 10).translate(0, 1.1, 0), x, z));
    dark.push(at(new THREE.CylinderGeometry(1.45, 1.45, 0.25, 10).translate(0, 2.2, 0), x, z));
    const h = 6 + (seed % 3);
    trunk.push(at(new THREE.CylinderGeometry(0.22, 0.35, h, 7).translate(0, 2.2 + h / 2, 0), x, z));
    // fronds: long leaves arching out and drooping, each a strip bent along its length
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + seed;
      const leaf = new THREE.PlaneGeometry(1.1, 6.5, 1, 8);
      const p = leaf.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const t = (p.getY(k) + 3.25) / 6.5; // 0 at the crown, 1 at the tip
        const w = Math.sin(Math.PI * Math.min(1, t * 1.2 + 0.1));
        p.setX(k, p.getX(k) * w);
        p.setZ(k, t * 6.0);
        p.setY(k, 1.6 * Math.sin(t * Math.PI * 0.9) - t * t * 2.6 + Math.abs(p.getX(k)) * 0.4);
      }
      leaf.computeVertexNormals();
      green.push(at(leaf.rotateY(a).translate(0, 2.2 + h, 0), x, z));
    }
  };
  const lamp = (x: number, z: number, h = 12) => {
    ironG.push(at(new THREE.CylinderGeometry(0.4, 0.55, 1.4, 8).translate(0, 0.7, 0), x, z));
    ironG.push(at(new THREE.CylinderGeometry(0.12, 0.18, h, 6).translate(0, h / 2, 0), x, z));
    ironG.push(at(new THREE.CylinderGeometry(0.35, 0.2, 0.5, 8).translate(0, h + 0.1, 0), x, z));
    globes.push(at(new THREE.SphereGeometry(0.75, 12, 8).translate(0, h + 1.0, 0), x, z));
    bulbs.add(x, h + 1.0, z);
  };
  const bench = (x: number, z: number, ry: number) => {
    for (let k = 0; k < 3; k++) wood.push(at(new THREE.BoxGeometry(6, 0.12, 0.45).translate(0, 1.55, -0.5 + k * 0.5), x, z, ry));
    for (let k = 0; k < 2; k++) wood.push(at(new THREE.BoxGeometry(6, 0.4, 0.1).translate(0, 2.2 + k * 0.6, -0.85), x, z, ry));
    for (const sx of [-2.6, 2.6]) {
      ironG.push(at(new THREE.BoxGeometry(0.15, 1.5, 1.4).translate(sx, 0.75, -0.2), x, z, ry));
      ironG.push(at(new THREE.BoxGeometry(0.15, 1.4, 0.15).translate(sx, 2.2, -0.85), x, z, ry));
    }
  };
  const cabinet = (x: number, z: number, ry: number, kind: number) => {
    const m = kind ? dark : ironG;
    m.push(at(new THREE.BoxGeometry(1.6, 5.2, 1.3).translate(0, 2.6, 0), x, z, ry));
    globes.push(at(new THREE.CircleGeometry(0.5, 14).translate(0, 4.2, 0.66), x, z, ry)); // the dial or window
    m.push(at(new THREE.BoxGeometry(1.9, 0.3, 1.6).translate(0, 5.35, 0), x, z, ry));
  };

  // --- the Palm Garden between the east walk and the Air Ships
  const gx0 = 30, gx1 = 64, gz0 = 336, gz1 = 396;
  let seed = 1;
  for (let x = gx0; x <= gx1; x += 6.5) {
    for (let z = gz0; z <= gz1; z += 6.5) {
      seed++;
      if (!clear(x, z, 3)) continue;
      const jx = x + ((seed * 37) % 7) / 7 - 0.5, jz = z + ((seed * 53) % 7) / 7 - 0.5;
      if (seed % 9 === 0) { palm(jx, jz, seed); continue; }
      table(jx, jz);
      const nc = 2 + (seed % 3);
      for (let c = 0; c < nc; c++) {
        const a = (c / nc) * Math.PI * 2 + seed * 0.7;
        chair(jx + Math.sin(a) * 1.9, jz + Math.cos(a) * 1.9, a + Math.PI);
      }
    }
  }
  for (let x = gx0 - 4; x <= gx1 + 4; x += 13) for (const z of [gz0 - 5, gz1 + 5]) if (clear(x, z, 2)) palm(x, z, ++seed);
  for (let x = gx0 + 3; x <= gx1; x += 13) for (let z = gz0 + 6; z < gz1; z += 19.5) if (clear(x + 3, z + 3, 1)) lamp(x + 3, z + 3, 10);

  // the refreshment kiosk: white, big many-paned windows, flat roof with a cornice
  const kx = 46, kz = 326;
  const kiosk = new THREE.Group();
  kiosk.position.set(kx, 0, kz);
  const kw = 14, kd = 11, kh = 9;
  const staff = mat('#efe9dc'), pane = mat('#2b3036', { roughness: 0.2, metalness: 0.3 });
  kiosk.add(new THREE.Mesh(new THREE.BoxGeometry(kw, kh, kd).translate(0, kh / 2, 0), staff));
  kiosk.add(new THREE.Mesh(new THREE.BoxGeometry(kw + 1.6, 0.8, kd + 1.6).translate(0, kh + 0.4, 0), staff));
  kiosk.add(new THREE.Mesh(new THREE.BoxGeometry(kw + 0.6, 1.2, kd + 0.6).translate(0, kh + 1.4, 0), staff));
  kiosk.add(new THREE.Mesh(new THREE.BoxGeometry(kw + 0.4, 1.2, kd + 0.4).translate(0, 0.6, 0), mat('#d9d0bc')));
  for (const [len, axis, off] of [[kw, 'z', kd / 2], [kw, 'z', -kd / 2], [kd, 'x', kw / 2], [kd, 'x', -kw / 2]] as [number, 'x' | 'z', number][]) {
    for (let k = 0; k < 2; k++) {
      const c = (k - 0.5) * len / 2;
      const win = new THREE.Group();
      win.add(new THREE.Mesh(new THREE.BoxGeometry(len / 2 - 1.6, 4.6, 0.2), pane));
      for (let i = 1; i < 4; i++) win.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.6, 0.3).translate(-(len / 2 - 1.6) / 2 + i * (len / 2 - 1.6) / 4, 0, 0), staff));
      win.add(new THREE.Mesh(new THREE.BoxGeometry(len / 2 - 1.6, 0.12, 0.3).translate(0, 0.6, 0), staff));
      win.position.set(axis === 'z' ? c : off, 5, axis === 'z' ? off : c);
      if (axis === 'x') win.rotation.y = Math.PI / 2;
      kiosk.add(win);
    }
  }
  const sc = document.createElement('canvas');
  sc.width = 512; sc.height = 64;
  const g2 = sc.getContext('2d')!;
  g2.fillStyle = '#efe9dc'; g2.fillRect(0, 0, 512, 64);
  g2.fillStyle = '#2c3b52'; g2.font = 'bold 44px Georgia, serif'; g2.textAlign = 'center'; g2.textBaseline = 'middle';
  g2.fillText('REFRESHMENTS', 256, 34, 490);
  const st = new THREE.CanvasTexture(sc); st.colorSpace = THREE.SRGBColorSpace;
  for (const sz of [1, -1]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(kw - 2, 1.1), new THREE.MeshStandardMaterial({ map: st, roughness: 0.8 }));
    s.position.set(0, kh + 1.4, sz * (kd / 2 + 0.32));
    if (sz < 0) s.rotation.y = Math.PI;
    kiosk.add(s);
  }
  kiosk.traverse((o) => { if ((o as THREE.Mesh).isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  root.add(kiosk);
  ctx.solid(kx, kz, kw, kd, 0, kh + 2);
  bulbs.rect(kx, kz, kw + 1.6, kd + 1.6, kh + 0.9, 2);
  // weighing machines and slot cabinets beside it
  for (let k = 0; k < 3; k++) cabinet(kx - kw / 2 - 2, kz - 3 + k * 2.4, Math.PI / 2 * -1 + Math.PI, k % 2);

  // --- benches facing the lake, and lamp posts, down both walks
  for (let z = 210; z <= 560; z += 26) {
    if (clear(MINIRAIL.xWest - 11, z, 2) && (z < gz0 - 8 || z > gz1 + 8)) bench(MINIRAIL.xWest - 11, z, Math.PI / 2 * -1);
    if (clear(-96, z, 2)) bench(-96, z, Math.PI / 2);
  }
  for (let z = 200; z <= 580; z += 40) {
    if (clear(MINIRAIL.xWest - 14, z + 13, 1)) lamp(MINIRAIL.xWest - 14, z + 13);
    if (clear(-100, z + 13, 1)) lamp(-100, z + 13);
  }

  const add = (parts: G[], m: THREE.Material) => {
    if (!parts.length) return;
    const mesh = new THREE.Mesh(mergeGeometries(parts.map((p) => { for (const k of Object.keys(p.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') p.deleteAttribute(k); return p; }))!, m);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  };
  add(white, mat('#f1ede4'));
  add(ironG, mat('#2e2d2b', { metalness: 0.5, roughness: 0.5 }));
  add(wood, mat('#5a3e28', { roughness: 0.7 }));
  add(green, mat('#4d6b34', { roughness: 0.85, side: THREE.DoubleSide }));
  add(tub, mat('#3f5a3a', { roughness: 0.7 }));
  add(trunk, mat('#7a6248', { roughness: 1 }));
  add(globes, mat('#f3f0e6', { roughness: 0.2 }));
  add(dark, mat('#4a2f24', { roughness: 0.6 }));
}
