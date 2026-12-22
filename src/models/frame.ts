import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BuildCtx, extraFloors } from '../kit';
import { Block } from '../siteplan';

// A local frame for modeling one building.
//
// Every building is modeled facing local +z: the facade runs along x, centered
// on the origin, and the front face sits at z = +depth / 2. The frame turns and
// moves the whole thing onto its footprint, and converts bulbs, balusters and
// colliders (which live in world space) on the way. On finish() static meshes
// are merged by material so a detailed facade costs a handful of draw calls.

export type Facing = 'north' | 'south' | 'east' | 'west';

/** Test hook (?audit): every primitive's world-space box, recorded before meshes are merged. */
export const auditLog: { src: string; type: string; min: number[]; max: number[] }[] | null =
  typeof location !== 'undefined' && new URLSearchParams(location.search).has('audit') ? [] : null;

const ROT: Record<Facing, number> = { south: 0, north: Math.PI, east: Math.PI / 2, west: -Math.PI / 2 };

export class Frame {
  readonly g = new THREE.Group();
  /** Facade width (along local x) and depth (along local z). */
  readonly W: number;
  readonly D: number;
  private c: number;
  private s: number;
  private keep = new Set<THREE.Object3D>();

  constructor(readonly ctx: BuildCtx, readonly cx: number, readonly cz: number, readonly base: number, facing: Facing, footW: number, footD: number) {
    const rot = ROT[facing];
    this.c = Math.round(Math.cos(rot));
    this.s = Math.round(Math.sin(rot));
    this.g.position.set(cx, base, cz);
    this.g.rotation.y = rot;
    const across = facing === 'east' || facing === 'west';
    this.W = across ? footD : footW;
    this.D = across ? footW : footD;
  }

  static forBlock(ctx: BuildCtx, b: Block, facing: Facing) {
    return new Frame(ctx, b.x, b.z, b.base ?? 0, facing, b.w, b.d);
  }

  /** Local point to world. */
  w(x: number, y: number, z: number) {
    return { x: this.cx + x * this.c + z * this.s, y: this.base + y, z: this.cz - x * this.s + z * this.c };
  }

  add<T extends THREE.Object3D>(o: T, keepSeparate = false): T {
    this.g.add(o);
    if (keepSeparate) this.keep.add(o);
    return o;
  }

  mesh(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, ry = 0) {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.rotation.y = ry;
    mesh.castShadow = mesh.receiveShadow = true;
    return this.add(mesh);
  }

  /** Box with its bottom at y. */
  box(w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, ry = 0) {
    return this.mesh(new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z, ry);
  }

  cyl(rTop: number, rBot: number, h: number, m: THREE.Material, x: number, y: number, z: number, seg = 12) {
    return this.mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), m, x, y + h / 2, z);
  }

  sphere(r: number, m: THREE.Material, x: number, y: number, z: number, seg = 12) {
    return this.mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.6)), m, x, y, z);
  }

  bulb(x: number, y: number, z: number) {
    const p = this.w(x, y, z);
    this.ctx.bulbs.add(p.x, p.y, p.z);
  }

  bulbLine(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, spacing = 2) {
    this.ctx.bulbs.line(this.w(x0, y0, z0), this.w(x1, y1, z1), spacing);
  }

  /** Bulbs along a 2D outline drawn on the plane z, every `spacing` feet. */
  bulbPath(pts: { x: number; y: number }[], z: number, spacing = 2, ox = 0, oy = 0) {
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      while (acc <= len) {
        const t = len ? acc / len : 0;
        this.bulb(ox + a.x + (b.x - a.x) * t, oy + a.y + (b.y - a.y) * t, z);
        acc += spacing;
      }
      acc -= len;
    }
  }

  /** Collider from a local box (bottom y0, top y1). */
  solid(x: number, z: number, w: number, d: number, y0: number, y1: number) {
    const a = this.w(x - w / 2, 0, z - d / 2), b = this.w(x + w / 2, 0, z + d / 2);
    this.ctx.solid((a.x + b.x) / 2, (a.z + b.z) / 2, Math.abs(b.x - a.x), Math.abs(b.z - a.z), this.base + y0, this.base + y1);
  }

  /** World (x, z) to local. */
  local(wx: number, wz: number) {
    const dx = wx - this.cx, dz = wz - this.cz;
    return { x: dx * this.c - dz * this.s, z: dx * this.s + dz * this.c };
  }

  /** Walkable floor over a local rectangle, at height y (or y(x, z) for stairs and ramps; null = none). */
  floor(x: number, z: number, w: number, d: number, y: number | ((x: number, z: number) => number | null)) {
    extraFloors.push((wx, wz) => {
      const p = this.local(wx, wz);
      if (Math.abs(p.x - x) > w / 2 || Math.abs(p.z - z) > d / 2) return null;
      const h = typeof y === 'number' ? y : y(p.x, p.z);
      return h === null ? null : this.base + h;
    });
  }

  /** A balustrade from (x0,z0) to (x1,z1) at height y, sharing the world's instanced balusters. */
  balustrade(rail: THREE.Material, x0: number, z0: number, x1: number, z1: number, y: number, spacing = 1.6) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(len / spacing));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = this.w(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t);
      this.ctx.balusters.pts.push(p.x, p.y, p.z);
    }
    const m = this.box(len + 0.8, 0.5, 0.9, rail, (x0 + x1) / 2, y + 3, (z0 + z1) / 2);
    m.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
  }

  /** Merge static meshes by material and add the building to the world. */
  finish() {
    if (auditLog) {
      this.g.updateMatrixWorld(true);
      const box = new THREE.Box3();
      for (const o of this.g.children) {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) continue;
        box.setFromObject(mesh, true);
        auditLog.push({ src: `${Math.round(this.cx)},${Math.round(this.cz)}`, type: mesh.geometry.type, min: box.min.toArray(), max: box.max.toArray() });
      }
    }
    this.g.userData.frame = true;
    const byMat = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const loose: THREE.Object3D[] = [];
    for (const o of [...this.g.children]) {
      const mesh = o as THREE.Mesh;
      if (this.keep.has(o) || !mesh.isMesh || Array.isArray(mesh.material) || (mesh as unknown as THREE.InstancedMesh).isInstancedMesh) {
        loose.push(o);
        continue;
      }
      mesh.updateMatrix();
      let geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      for (const k of Object.keys(geo.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') geo.deleteAttribute(k);
      if (!geo.attributes.uv) {
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((geo.attributes.position.count) * 2), 2));
      }
      if (!geo.attributes.normal) geo.computeVertexNormals();
      geo.clearGroups();
      geo.applyMatrix4(mesh.matrix);
      const list = byMat.get(mesh.material as THREE.Material) ?? [];
      list.push(geo);
      byMat.set(mesh.material as THREE.Material, list);
      mesh.geometry.dispose();
    }
    this.g.clear();
    for (const [m, geos] of byMat) {
      const merged = mergeGeometries(geos, false);
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, m);
      mesh.castShadow = mesh.receiveShadow = true;
      this.g.add(mesh);
      for (const g of geos) g.dispose();
    }
    for (const o of loose) this.g.add(o);
    this.ctx.root.add(this.g);
    return this.g;
  }

  /**
   * finish(), then show the result only within `dist` ft of the frame's centre:
   * for interiors that can't be seen from outside, so they cost nothing at a distance.
   */
  finishHiddenBeyond(dist: number, at = { x: 0, z: 0 }) {
    const g = this.finish();
    const lod = new THREE.LOD();
    const p = this.w(at.x, 0, at.z);
    lod.position.set(p.x, p.y, p.z);
    lod.rotation.copy(g.rotation);
    g.position.set(-at.x, 0, -at.z);
    g.rotation.set(0, 0, 0);
    this.ctx.root.remove(g);
    lod.addLevel(g, 0);
    lod.addLevel(new THREE.Object3D(), dist);
    lod.userData.dynamic = true;
    this.ctx.root.add(lod);
    return lod;
  }
}
