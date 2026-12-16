import * as THREE from 'three';
import { mat } from '../kit';
import { Block, GOLD, STAFF_WHITE } from '../siteplan';
import { Facing, Frame } from './frame';
import { pierced, pointedArch, roundArch } from './ornament';

// Small pieces reused across the promenade buildings.

export const white = () => mat(STAFF_WHITE);
export const trim = () => mat('#e4dccb');
export const gold = () => mat(GOLD, { metalness: 0.6, roughness: 0.4 });
export const dark = () => mat('#2a2724', { roughness: 0.95 });
export const shade = () => mat('#7d7466', { roughness: 0.95 });

/** Which way a building's front faces: into the park, toward its centre line. */
export function facingFor(b: Block): Facing {
  if (b.facing) return b.facing;
  if (b.base) return 'north';
  if (b.z + b.d / 2 < 250) return 'south';
  return b.x < 0 ? 'east' : 'west';
}

export interface ArcadeOpts {
  /** Center of the run along the facade. */
  x?: number;
  width: number;
  /** Bottom of the slab. */
  y: number;
  height: number;
  n: number;
  archW: number;
  archH: number;
  /** Height of the opening's foot above the slab bottom. */
  sill?: number;
  /** Front face of the slab. */
  z: number;
  depth?: number;
  /** How far behind the slab the dark back wall sits (0 = none). */
  recess?: number;
  kind?: 'pointed' | 'round' | 'square';
  wall: THREE.Material;
  back?: THREE.Material;
  /** Bulb spacing along each opening (0 = no bulbs). */
  bulbs?: number;
  /** Extra openings (already in slab coords). */
  extra?: THREE.Vector2[][];
}

/** A wall pierced by a row of equal openings: arcades, loggias and window bands. Returns the opening centers. */
export function arcade(f: Frame, o: ArcadeOpts) {
  const { x = 0, width, y, height, n, archW, archH, sill = 0, z, depth = 2, recess = 0, kind = 'round' } = o;
  const bay = width / n;
  const holes: THREE.Vector2[][] = [];
  const xs: number[] = [];
  for (let i = 0; i < n; i++) {
    const cx = -width / 2 + bay * (i + 0.5);
    xs.push(x + cx);
    const pts = kind === 'pointed' ? pointedArch(archW, archH, cx, sill)
      : kind === 'round' ? roundArch(archW, archH, cx, sill)
      : [new THREE.Vector2(cx - archW / 2, sill), new THREE.Vector2(cx - archW / 2, sill + archH), new THREE.Vector2(cx + archW / 2, sill + archH), new THREE.Vector2(cx + archW / 2, sill)];
    holes.push(pts);
    if (o.bulbs) f.bulbPath(pts.slice(kind === 'square' ? 0 : 1, kind === 'square' ? undefined : -1).map((p) => ({ x: p.x + x, y: p.y + y })), z + 0.4, o.bulbs);
  }
  if (o.extra) holes.push(...o.extra);
  f.mesh(pierced(width, height, holes, depth), o.wall, x, y, z);
  if (recess > 0) f.box(width - 0.2, height, 1, o.back ?? dark(), x, y, z - depth - recess);
  return xs;
}

/** A projecting moulding along the facade. */
export function band(f: Frame, width: number, y: number, z: number, m: THREE.Material, h = 1.2, proj = 1.5, x = 0) {
  f.box(width, h, proj, m, x, y, z + proj / 2 - 0.2);
}

/** A flagpole with a pennant, on top of something. */
export function flag(f: Frame, x: number, y: number, z: number, h = 14, color = '#b8322a') {
  f.cyl(0.15, 0.2, h + 1, mat('#6b5d4b'), x, y - 1, z, 6); // foot sunk into its roof or finial
  const p = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 2.6), mat(color, { side: THREE.DoubleSide }));
  p.position.set(x + 2.3, y + h - 1.6, z);
  f.add(p);
  f.sphere(0.35, gold(), x, y + h + 0.2, z, 6);
}

/** Striped canvas awning sloping out from a wall. */
export function awning(f: Frame, x: number, y: number, z: number, w: number, out = 5, drop = 2.5) {
  const tex = stripeTex();
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide });
  const len = Math.hypot(out, drop);
  const geo = new THREE.PlaneGeometry(w, len);
  const a = new THREE.Mesh(geo, m);
  a.rotation.x = -Math.PI / 2 + Math.atan2(drop, out);
  a.position.set(x, y - drop / 2, z + out / 2);
  a.castShadow = true;
  f.add(a);
  const valance = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.9), m);
  valance.position.set(x, y - drop - 0.45, z + out);
  f.add(valance);
}

let stripes: THREE.Texture | null = null;
function stripeTex() {
  if (stripes) return stripes;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 8;
  const g = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f2ece0' : '#9c3b2f'; g.fillRect(i * 8, 0, 8, 8); }
  stripes = new THREE.CanvasTexture(c);
  stripes.colorSpace = THREE.SRGBColorSpace;
  stripes.wrapS = THREE.RepeatWrapping;
  stripes.repeat.set(4, 1);
  return stripes;
}

/** Outline a rectangle on the facade plane with bulbs. */
export function bulbRect(f: Frame, x: number, y: number, w: number, h: number, z: number, spacing = 2) {
  f.bulbPath([{ x: x - w / 2, y }, { x: x - w / 2, y: y + h }, { x: x + w / 2, y: y + h }, { x: x + w / 2, y }], z, spacing);
}

/** A plain back mass so the building reads as solid from behind and from the tower. */
export function body(f: Frame, h: number, wall: THREE.Material, roof: THREE.Material, frontInset = 0) {
  const d = f.D - frontInset;
  f.box(f.W, h, d, wall, 0, 0, -frontInset / 2);
  f.box(f.W + 1, 0.6, d + 1, roof, 0, h, -frontInset / 2);
  f.solid(0, 0, f.W, f.D, 0, h + 4);
}
