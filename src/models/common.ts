import * as THREE from 'three';
import { mat } from '../kit';
import { Block, GOLD, STAFF_WHITE } from '../siteplan';
import { Facing, Frame } from './frame';
import { gableRoof, pierced, pointedArch, roundArch, tiled, windowsMat } from './ornament';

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

/**
 * What stands on a show building's flat roof: tarred felt, a low parapet with a
 * coping, a clerestory monitor down the middle, skylights, tin ventilators and a
 * stair hatch. The 1907 panorama from the Chutes looks down on roofs like these.
 * (x, z) is the roof's centre and y its top; `along` is the monitor's direction.
 */
export function roofscape(f: Frame, w: number, d: number, y: number, x = 0, z = 0, opts: { monitor?: boolean; seed?: number; parapet?: boolean } = {}) {
  const { monitor = true, parapet = true } = opts;
  let s = (opts.seed ?? Math.round(w * 13 + d * 7)) % 2147483647 || 1;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const felt = tiled('tarroof', [Math.max(1, Math.round(w / 24)), Math.max(1, Math.round(d / 24))]);
  f.mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), felt, x, y + 0.06, z);
  const wall = trim(), cap = white(), tin = mat('#aaa598', { roughness: 0.6, metalness: 0.2 });
  if (parapet) for (const e of [-1, 1]) {
    f.box(w, 1.5, 0.8, wall, x, y, z + e * (d / 2 - 0.4));
    f.box(w + 0.5, 0.3, 1.3, cap, x, y + 1.5, z + e * (d / 2 - 0.4));
    f.box(0.8, 1.5, d - 1.6, wall, x + e * (w / 2 - 0.4), y, z);
    f.box(1.3, 0.3, d - 1.6, cap, x + e * (w / 2 - 0.4), y + 1.5, z);
  }
  const longX = w >= d, L = Math.max(w, d), S = Math.min(w, d);
  let mw = 0;
  if (monitor && S > 34) {
    mw = Math.min(18, S * 0.24);
    const ml = L * 0.72, h = 5;
    const panes = windowsMat(Math.round(ml / 9), 1, '#e6decb', '#39434a');
    f.box(longX ? ml : mw, h, longX ? mw : ml, panes, x, y, z);
    const g = gableRoof(ml + 2.4, mw + 3, mw * 0.24);
    f.mesh(g, tiled('tinroof', [1, 1]), x, y + h, z, longX ? 0 : Math.PI / 2);
    f.box(longX ? ml + 2.4 : mw + 3, 0.35, longX ? mw + 3 : ml + 2.4, cap, x, y + h - 0.2, z);
    for (let t = -ml / 2 + 14; t < ml / 2 - 8; t += 34) vent(longX ? x + t : x, y + h + mw * 0.2, longX ? z : z + t, 1.5);
  }
  function vent(vx: number, vy: number, vz: number, k: number) {
    f.cyl(0.55 * k, 0.6 * k, 2.4 * k, tin, vx, vy, vz, 10);
    f.cyl(0.05, 1.15 * k, 0.9 * k, tin, vx, vy + 2.7 * k, vz, 10);
    f.cyl(0.95 * k, 0.95 * k, 0.5 * k, tin, vx, vy + 2.1 * k, vz, 10);
  }
  // scattered in the strips either side of the monitor
  const n = Math.min(14, Math.round((w * d) / 1500));
  for (let i = 0; i < n; i++) {
    const t = -L / 2 + 8 + ((L - 16) * (i + 0.2 + r() * 0.6)) / n, side = i % 2 ? 1 : -1;
    const c = side * (mw / 2 + 4 + r() * Math.max(0, S / 2 - mw / 2 - 9));
    const px = longX ? x + t : x + c, pz = longX ? z + c : z + t;
    if (i % 3 === 0) {
      // skylight: a glazed box with a pitched lid
      f.box(6, 1.1, 4.4, wall, px, y, pz);
      f.mesh(gableRoof(6.2, 4.6, 1.4), mat('#6f8289', { roughness: 0.2, metalness: 0.2 }), px, y + 1.1, pz);
      for (const e of [-3, -1, 1, 3]) f.box(0.18, 0.2, 4.6, cap, px + e, y + 1.15, pz);
    } else if (i % 7 === 4) {
      f.box(6, 7, 7, tiled('clapboard', [1, 1]), px, y, pz); // stair hatch
      f.box(6.8, 0.4, 7.8, tin, px, y + 7, pz);
      f.box(2.8, 6, 0.2, mat('#6a5744'), px, y + 0.2, pz + 3.6);
    } else vent(px, y, pz, 0.8 + r() * 0.5);
  }
}

/**
 * Relief for a plain side or back wall from (ax, az) to (bx, bz), standing
 * proud toward (nx, nz): a base course, boarded piers, a cornice, and small
 * high windows between the piers.
 */
export function dressWall(f: Frame, ax: number, az: number, bx: number, bz: number, nx: number, nz: number, h: number, opts: { windows?: boolean; bay?: number } = {}) {
  const { windows = true, bay = 17 } = opts;
  const len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(nx, nz);
  const n = Math.max(1, Math.round(len / bay));
  const ux = (bx - ax) / len, uz = (bz - az) / len;
  const piece = (w: number, hh: number, dd: number, m: THREE.Material, t: number, y: number, out = 0) =>
    f.box(w, hh, dd, m, ax + ux * t + nx * (out + dd / 2 - 0.1), y, az + uz * t + nz * (out + dd / 2 - 0.1), ry);
  const wood = trim(), cap = white(), glass = mat('#39434a', { roughness: 0.3, metalness: 0.2 });
  piece(len, 3, 0.5, wood, len / 2, 0);
  piece(len, 0.35, 0.7, cap, len / 2, 3);
  piece(len, 1.1, 0.7, wood, len / 2, h - 3.4);
  piece(len + 0.6, 0.9, 1.4, cap, len / 2, h - 0.9);
  for (let i = 0; i <= n; i++) {
    const t = Math.min(len - 1, Math.max(1, (len * i) / n));
    piece(1.9, h - 4, 0.6, cap, t, 0.2);
    piece(2.5, 0.7, 0.9, cap, t, h - 4.4);
    if (i === n || !windows) continue;
    const c = (len * (i + 0.5)) / n, y = h * 0.56, w = 5.4, hh = Math.min(6.5, h * 0.2);
    piece(w + 1.2, hh + 1.2, 0.3, cap, c, y - 0.6);
    piece(w, hh, 0.36, glass, c, y);
    for (const e of [-w / 6, w / 6]) piece(0.22, hh, 0.44, cap, c + e, y);
    piece(w, 0.22, 0.44, cap, c, y + hh / 2);
    piece(w + 2, 0.4, 0.8, cap, c, y - 0.9);
  }
}

/** A back mass so the building reads as solid from behind and from the tower, its flanks and roof dressed. */
export function body(f: Frame, h: number, wall: THREE.Material, roof: THREE.Material, frontInset = 0) {
  const d = f.D - frontInset, zc = -frontInset / 2, W = f.W;
  f.box(W, h, d, wall, 0, 0, zc);
  f.box(W + 1, 0.6, d + 1, roof, 0, h, zc);
  roofscape(f, W + 1, d + 1, h + 0.6, 0, zc);
  for (const s of [-1, 1]) dressWall(f, (s * W) / 2, -f.D / 2, (s * W) / 2, zc + d / 2, s, 0, h);
  dressWall(f, -W / 2, -f.D / 2, W / 2, -f.D / 2, 0, -1, h);
  f.solid(0, 0, f.W, f.D, 0, h + 4);
}
