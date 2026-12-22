import * as THREE from 'three';
import { INDOOR_LOD, ridersMesh, Seat } from '../look/crowd';
import { Frame } from './frame';
import { drape, glow, lit, pelmet } from './interior';

// The small theatres behind the lobbies: a room, benches with an audience, and
// a stage behind a gilt arch with a painted cloth at the back.

/** A canvas painted by `draw`, lit from the front: scene cloths, pictures, boards. */
export function cloth(px: number, py: number, draw: (g: CanvasRenderingContext2D) => void, k = 0.6, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const c = document.createElement('canvas');
  c.width = px; c.height = py;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const m = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: '#ffffff', emissiveIntensity: k, roughness: 0.95, ...opts });
  m.userData.noLook = true; // paint, not plaster
  return m;
}

export interface RoomOpts {
  x: number;
  w: number;
  /** Front (toward the walk) and back. */
  z0: number;
  z1: number;
  h: number;
  wall: string;
  /** The way in, in the front wall. */
  door: { x: number; w: number; h: number };
  floor?: string;
  ceiling?: string;
  /** No side or back wall panelling (for scenery right to the walls). */
  plain?: boolean;
}

/** Four walls, floor and ceiling, with their colliders. */
export function room(f: Frame, o: RoomOpts) {
  const { x, w, z0, z1, h, door } = o, zc = (z0 + z1) / 2, d = z0 - z1;
  const paper = lit(o.wall, 0.28), wood = lit('#4a2c1c', 0.24), gold = lit('#c89a43', 0.34, { metalness: 0.4, roughness: 0.4 });
  f.box(w, 0.2, d, lit(o.floor ?? '#5d422c', 0.22), x, 0, zc);
  f.box(w, 0.3, d, lit(o.ceiling ?? '#cdbf9f', 0.24), x, h, zc);
  for (const s of [-1, 1]) {
    const wx = x + s * (w / 2 + 0.15);
    f.box(0.3, h, d, paper, wx, 0, zc);
    f.solid(x + s * (w / 2 + 0.4), zc, 0.8, d, 0, h);
    if (!o.plain) { f.box(0.5, 3.4, d, wood, wx, 0, zc); f.box(0.7, 0.25, d, gold, wx, 3.4, zc); f.box(1, 0.8, d, gold, wx, h - 1, zc); }
    const a = x + s * (w / 2), b = door.x + s * (door.w / 2), pw = Math.abs(a - b);
    if (pw > 0.05) { f.box(pw, h, 0.3, paper, (a + b) / 2, 0, z0 - 0.15); f.solid((a + b) / 2, z0 - 0.1, pw, 0.8, 0, h); }
  }
  f.box(door.w, h - door.h, 0.3, paper, door.x, door.h, z0 - 0.15);
  f.box(w, h, 0.3, paper, x, 0, z1 - 0.15);
  f.solid(x, z1 - 0.4, w, 0.8, 0, h);
}

export interface HouseOpts extends RoomOpts {
  velvet: string;
  /** Stage: depth to the back cloth, floor height, and the arch's width and height above the floor. */
  stage: { d: number; y: number; w: number; h: number };
  rows: number;
  seed: number;
  back: THREE.Material;
  /** Colour of the stage floor. */
  boards?: string;
  /** Share of the seats that are taken. */
  full?: number;
}

/** A room() with benches facing a stage at its far end. Returns the stage's front edge, floor height and back. */
export function playhouse(f: Frame, o: HouseOpts) {
  room(f, o);
  const { x, w, z0, z1, h, stage: s, door } = o;
  const zs = z1 + s.d; // the arch
  const front = lit(o.wall, 0.34), gold = lit('#c89a43', 0.4, { metalness: 0.4, roughness: 0.4 }), wood = lit('#4a2c1c', 0.24), v = lit(o.velvet, 0.34, { side: THREE.DoubleSide });
  // the wall round the arch, the arch's gilt frame, and its curtains drawn aside
  for (const k of [-1, 1]) {
    const pw = (w - s.w) / 2;
    f.box(pw, h, 0.8, front, x + k * (s.w / 2 + pw / 2), 0, zs - 0.4);
    f.box(0.9, s.h + 0.9, 1.3, gold, x + k * (s.w / 2 + 0.45), s.y, zs - 0.3);
    f.mesh(drape(s.w * 0.11, s.h - 0.2, 4), v, x + k * s.w * 0.45, s.y, zs - 1.3);
  }
  f.box(s.w, h - s.y - s.h, 0.8, front, x, s.y + s.h, zs - 0.4);
  f.box(s.w + 1.8, 0.9, 1.3, gold, x, s.y + s.h, zs - 0.3);
  f.mesh(pelmet(s.w, Math.min(2.6, s.h * 0.16)), v, x, s.y + s.h, zs - 1.1);
  // stage, its front and the footlights in their trough
  f.box(w - 0.2, s.y, s.d + 1.6, lit(o.boards ?? '#7a5a3a', 0.26), x, 0, zs + 1.6 - (s.d + 1.6) / 2);
  f.box(s.w + 1.4, s.y - 0.2, 0.2, wood, x, 0, zs + 1.7);
  f.box(s.w - 1, 0.35, 0.3, gold, x, s.y, zs + 1.35);
  for (let k = 0, n = Math.round(s.w / 1.8); k <= n; k++) f.sphere(0.17, glow(), x - s.w / 2 + 1 + ((s.w - 2) * k) / n, s.y + 0.3, zs + 1.05, 7);
  f.solid(x, zs + 1.6 - (s.d + 1.6) / 2, w, s.d + 1.6, 0, h);
  // back cloth, and dark wings to hide the sides of the stage
  f.mesh(new THREE.PlaneGeometry(w - 0.2, s.h + 5), o.back, x, s.y + (s.h + 5) / 2, z1 + 0.3);
  f.box(w, 0.2, s.d - 1, lit('#2a2220', 0.1), x, s.y + s.h + 4.8, zs - s.d / 2 - 0.4);

  // benches either side of an aisle that runs down from the door
  const people: Seat[] = [], full = o.full ?? 0.75;
  const aisle = 4.6, zr0 = zs + 7.5;
  let rnd = o.seed;
  const chance = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
  for (const [a, b] of [[x - w / 2 + 2.6, door.x - aisle / 2], [door.x + aisle / 2, x + w / 2 - 2.6]]) {
    if (b - a < 2.5) continue;
    for (let r = 0; r < o.rows; r++) {
      const bz = zr0 + r * 3.7;
      f.box(b - a, 0.25, 1.3, wood, (a + b) / 2, 1.45, bz); f.box(b - a, 1.5, 0.16, wood, (a + b) / 2, 1.7, bz + 0.62);
      for (const e of [a + 0.15, b - 0.15]) f.box(0.25, 3.1, 1.5, wood, e, 0.1, bz);
      f.solid((a + b) / 2, bz, b - a, 1.4, 0, 5);
      for (let sx = a + 1.1; sx < b - 0.7; sx += 1.95) if (chance() < full) people.push({ x: sx, y: 1.7, z: bz, ry: Math.PI });
    }
  }
  if (people.length) f.add(ridersMesh(people, o.seed, INDOOR_LOD), true);
  // brass gasoliers, turned low
  for (let q = zr0 + 4; q < z0 - 4; q += 13) {
    const gy = Math.min(h - 3, 15);
    f.cyl(0.07, 0.07, h - gy, gold, x, gy, q, 5); f.mesh(new THREE.TorusGeometry(1.7, 0.09, 5, 20).rotateX(Math.PI / 2), gold, x, gy, q);
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; f.sphere(0.32, glow(), x + Math.cos(a) * 1.7, gy + 0.35, q + Math.sin(a) * 1.7, 9); }
    f.mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.4, 4).rotateZ(Math.PI / 2), gold, x, gy, q); f.mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.4, 4).rotateX(Math.PI / 2), gold, x, gy, q);
  }
  return { zs, y: s.y, z1 };
}

/** Rises from 0 to 1 and falls back between times a and b, with edges e long. */
export const pulse = (t: number, a: number, b: number, e = 0.5) => Math.max(0, Math.min(1, (t - a) / e, (b - t) / e));

let puffTex: THREE.Texture | undefined;
/** A soft round puff, white in the middle and fading out. */
function puffMap() {
  if (!puffTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!, q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.45, 'rgba(255,255,255,.6)'); q.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = q; g.fillRect(0, 0, 64, 64);
    puffTex = new THREE.CanvasTexture(c);
  }
  return puffTex;
}

/** Puffs of powder smoke and a flash, for guns. fire(): sets one off. */
export function gunsmoke(parent: THREE.Object3D, x: number, y: number, z: number, dir: THREE.Vector3, size = 1) {
  const smoke = new THREE.SpriteMaterial({ map: puffMap(), color: '#cfc8bb', transparent: true, opacity: 0, depthWrite: false });
  const flash = new THREE.SpriteMaterial({ map: puffMap(), color: '#ffd27a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.userData.dynamic = true;
  const puffs = [0, 1, 2, 3, 4].map(() => { const m = new THREE.Sprite(smoke); g.add(m); return m; });
  const fl = new THREE.Sprite(flash);
  fl.scale.setScalar(3.4 * size);
  g.add(fl);
  g.visible = false;
  parent.add(g);
  let t = -1;
  return {
    fire() { t = 0; },
    update(dt: number) {
      if (t < 0) return;
      t += dt;
      g.visible = t < 4;
      if (!g.visible) { t = -1; return; }
      flash.opacity = Math.max(0, 1 - t * 6);
      smoke.opacity = 0.85 * Math.min(1, t * 8) * (1 - t / 4);
      puffs.forEach((m, i) => {
        const far = (0.8 + i * 0.55) * size * (1 - Math.exp(-t * 2.4));
        m.position.copy(dir).multiplyScalar(far * 1.6);
        m.position.y += t * 0.5 + Math.sin(i * 2.1) * 0.25 * size;
        m.position.x += Math.cos(i * 2.7) * 0.3 * size;
        m.scale.setScalar(size * 3 * (0.35 + 0.16 * i) * (1 + t * 0.55));
      });
    },
  };
}

/** True while the visitor is close enough for the room to be drawn. */
export const inUse = (lod: THREE.LOD) => lod.getCurrentLevel() === 0;
