import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MeshoptSimplifier } from 'meshoptimizer';

// Level of detail for the batched static world (see batch.ts). Each merged
// map-cell mesh with enough triangles becomes a THREE.LOD with two coarser
// copies made by meshoptimizer's simplifier: the carved garlands, eagles,
// capitals and balusters that make up most of the triangles melt into simpler
// shapes once they are too far off to see, while walls, roofs and silhouettes
// stay put (the simplifier keeps attribute seams, so flat-shaded edges hold).
//
// The coarse copies are made after the first frame, a few meshes at a time in
// idle time (see idle.ts), so they cost nothing at load.

/** Geometric error allowed for each coarse level, in feet. */
const LEVEL_ERROR = [0.35, 1.6];
/** On-screen error (pixels on a 1440-px-tall view, 70° fov) at which a level switches in. */
const PIXEL_ERROR = 1.5;
/** Meshes with fewer triangles than this are left as they are. */
const MIN_TRIS = 2500;

const focal = 1440 / (2 * Math.tan(THREE.MathUtils.degToRad(35)));

let ready = false;
const whenReady = MeshoptSimplifier.ready.then(() => { ready = true; });

/** Make an LOD for one merged mesh, if it is worth it. Returns the number of triangles saved at the coarsest level. */
export function makeLod(mesh: THREE.Mesh): number {
  if (!ready || !mesh.parent) return 0;
  const src = mesh.geometry;
  const tris = (src.index ? src.index.count : src.attributes.position.count) / 3;
  if (tris < MIN_TRIS) return 0;
  const geo = src.index ? src : mergeVertices(src, 1e-4);
  const pos = geo.attributes.position.array as Float32Array;
  const index = new Uint32Array(geo.index!.array);
  geo.computeBoundingSphere();
  const center = geo.boundingSphere!.center;
  const radius = geo.boundingSphere!.radius;

  const lod = new THREE.LOD();
  lod.name = mesh.name;
  lod.userData = { ...mesh.userData, lod: true };
  lod.layers.mask = mesh.layers.mask;
  // LOD measures distance from its own origin: put it at the middle of the cell.
  lod.position.copy(center).applyMatrix4(mesh.matrix);
  const full = new THREE.Mesh(geo, mesh.material);
  copyFlags(mesh, full, center);
  lod.addLevel(full, 0);
  let last = tris;
  for (const err of LEVEL_ERROR) {
    const [idx] = MeshoptSimplifier.simplify(index, pos, 3, 0, err, ['ErrorAbsolute', ...(err > 1 ? (['Prune'] as const) : [])]);
    const n = idx.length / 3;
    if (n > last * 0.8) continue; // not worth a level
    const g = new THREE.BufferGeometry();
    for (const k of Object.keys(geo.attributes)) g.setAttribute(k, geo.attributes[k]);
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.boundingSphere = geo.boundingSphere;
    g.boundingBox = geo.boundingBox;
    const m = new THREE.Mesh(g, mesh.material);
    copyFlags(mesh, m, center);
    // Switch when the error would show as about PIXEL_ERROR pixels at the cell's near edge.
    lod.addLevel(m, (err * focal) / PIXEL_ERROR + radius * 0.6);
    last = n;
  }
  if (last === tris) return 0;
  lod.updateMatrix();
  lod.matrixAutoUpdate = false;
  mesh.parent.add(lod);
  mesh.removeFromParent();
  if (geo !== src) src.dispose();
  return tris - last;
}

function copyFlags(from: THREE.Mesh, to: THREE.Mesh, center: THREE.Vector3) {
  to.castShadow = from.castShadow;
  to.receiveShadow = from.receiveShadow;
  to.layers.mask = from.layers.mask;
  to.userData = from.userData;
  // The geometry stays in the batch's coordinates; offset it back from the LOD's origin.
  to.position.copy(center).negate();
  to.updateMatrix();
  to.matrixAutoUpdate = false;
}

/** Wait for the simplifier's WebAssembly to load. */
export function lodReady() {
  return whenReady;
}
