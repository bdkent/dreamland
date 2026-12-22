import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Frame } from './frame';

// Shared pieces for furnishing interiors: self-lit materials, hung cloth,
// panelled doors.

const litCache = new Map<string, THREE.MeshStandardMaterial>();
/**
 * A lamplit indoor surface: gives off a little of its own colour, so a room with
 * no windows reads warm by day and night. (kit.ts mat() won't do for this: its
 * materials have their glow reset when the time of day changes.)
 */
export function lit(color: string, k = 0.3, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const key = color + k + JSON.stringify(opts);
  let m = litCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.85, ...opts });
    litCache.set(key, m);
  }
  return m;
}
/** Lamp glass and globes. */
export const glow = () => lit('#ffe9b8', 1.6);

/** Cloth hung in folds: w wide, h tall, bottom centre at the origin, facing +z. */
export function drape(w: number, h: number, folds = Math.max(3, Math.round(w * 1.1)), deep = 0.28) {
  const g = new THREE.PlaneGeometry(w, h, folds * 6, 4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w + 0.5, v = p.getY(i) / h + 0.5;
    const a = u * folds * Math.PI * 2;
    p.setZ(i, (Math.sin(a) + 0.3 * Math.sin(a * 2.3 + 1)) * deep * (1.15 - 0.4 * v));
  }
  g.computeVertexNormals();
  return g.translate(0, h / 2, 0);
}

/** A swag of cloth across the top of an opening. */
export function pelmet(w: number, h: number, scallops = Math.max(2, Math.round(w / 2.4))) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, -h * 0.55);
  for (let i = scallops - 1; i >= 0; i--) {
    const x0 = -w / 2 + (w * i) / scallops, x1 = x0 + w / scallops;
    s.quadraticCurveTo((x0 + x1) / 2, -h * 1.35, x0, -h * 0.55);
  }
  s.closePath();
  return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 6 });
}

/** A closed pair of panelled doors, w x h, base centre at (x, y, z), facing +z. */
export function panelDoors(f: Frame, x: number, y: number, z: number, w: number, h: number, wood: THREE.Material, panel: THREE.Material, knob: THREE.Material, leaves = 2) {
  const lw = w / leaves;
  for (let i = 0; i < leaves; i++) {
    const cx = x - w / 2 + lw * (i + 0.5);
    f.box(lw - 0.08, h, 0.25, wood, cx, y, z);
    for (const [py, ph] of [[0.06, 0.34], [0.45, 0.49]]) f.box(lw * 0.66, h * ph, 0.1, panel, cx, y + h * py, z + 0.14);
    f.sphere(0.13, knob, cx + (i === 0 && leaves === 2 ? 1 : -1) * lw * 0.42, y + h * 0.42, z + 0.25, 6);
  }
}

/** Collects simple shapes by material and merges them into one mesh each (for groups that move). */
export function parts() {
  const m = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const add = (g: THREE.BufferGeometry, mt: THREE.Material, x: number, y: number, z: number) => {
    const list = m.get(mt) ?? [];
    list.push(g.translate(x, y, z));
    m.set(mt, list);
  };
  return {
    add,
    /** Box with its bottom at y. */
    box: (w: number, h: number, d: number, mt: THREE.Material, x: number, y: number, z: number) => add(new THREE.BoxGeometry(w, h, d), mt, x, y + h / 2, z),
    into(g: THREE.Group) {
      for (const [mt, list] of m) {
        const mesh = new THREE.Mesh(mergeGeometries(list.map((q) => (q.index ? q.toNonIndexed() : q)), false)!, mt);
        mesh.castShadow = mesh.receiveShadow = true;
        g.add(mesh);
      }
    },
  };
}
