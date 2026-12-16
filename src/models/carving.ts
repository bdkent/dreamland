import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// Carved-staff ornament for the landmarks (entrance, tower, Creation, Hell
// Gate): leaf mouldings, rocky cloud masses, rosettes and lattice grilles.
// Everything is built as plain geometry and merged, so a run of a hundred
// leaves costs one mesh.

/** Small deterministic random numbers, so the carving is the same on every load. */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

/** Smooth 3D value noise, about -1..1. */
export function noise3(x: number, y: number, z: number) {
  const h = (i: number, j: number, k: number) => {
    let n = (i * 374761393 + j * 668265263 + k * 1274126177) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) & 0xffff) / 32767.5 - 1;
  };
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const fx = x - xi, fy = y - yi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  return l(
    l(l(h(xi, yi, zi), h(xi + 1, yi, zi), u), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), u), v),
    l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), u), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), u), v),
    w,
  );
}

const fbm = (x: number, y: number, z: number) =>
  noise3(x, y, z) * 0.55 + noise3(x * 2.1, y * 2.1, z * 2.1) * 0.28 + noise3(x * 4.3, y * 4.3, z * 4.3) * 0.17;

/** Drops attributes other than position/normal/uv so differently built pieces merge. */
export function clean(g: THREE.BufferGeometry, keepUV = false) {
  const out = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(out.attributes)) if (k !== 'position' && k !== 'normal' && !(keepUV && k === 'uv')) out.deleteAttribute(k);
  out.clearGroups();
  return out;
}

/** Collects transformed copies of geometries and merges them into one. */
export class Gather {
  parts: THREE.BufferGeometry[] = [];
  /** Keep texture coordinates (every part must then have them). */
  constructor(readonly keepUV = false) {}
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  add(geo: THREE.BufferGeometry, pos: THREE.Vector3 | [number, number, number], rot: THREE.Euler | [number, number, number] = [0, 0, 0], scale: number | [number, number, number] = 1) {
    const p = Array.isArray(pos) ? new THREE.Vector3(...pos) : pos;
    const e = Array.isArray(rot) ? new THREE.Euler(rot[0], rot[1], rot[2], 'YXZ') : rot;
    const s = typeof scale === 'number' ? new THREE.Vector3(scale, scale, scale) : new THREE.Vector3(...scale);
    this.q.setFromEuler(e);
    this.m.compose(p, this.q, s);
    this.parts.push(clean(geo.clone(), this.keepUV).applyMatrix4(this.m));
  }
  geometry() {
    const g = mergeGeometries(this.parts, false)!;
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    return g;
  }
  mesh(m: THREE.Material) {
    const mesh = new THREE.Mesh(this.geometry(), m);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

/** Walks an open 2D outline, calling fn every `every` feet with the point and the direction of travel (radians). */
export function along(pts: THREE.Vector2[], every: number, fn: (p: THREE.Vector2, ang: number, i: number) => void, start = 0) {
  let acc = start, n = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const seg = a.distanceTo(b);
    if (seg === 0) continue;
    const ang = Math.atan2(b.y - a.y, b.x - a.x);
    while (acc <= seg) {
      fn(new THREE.Vector2(a.x + Math.cos(ang) * acc, a.y + Math.sin(ang) * acc), ang, n++);
      acc += every;
    }
    acc -= seg;
  }
}

/** Offsets an open outline sideways by `d` (positive = to the left of travel). */
export function offsetPath(pts: THREE.Vector2[], d: number) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    return new THREE.Vector2(p.x - (dy / l) * d, p.y + (dx / l) * d);
  });
}

/**
 * A carved leaf (acanthus-like): base at the origin, tip at +y (length 1),
 * width `w`, with lobed edges, a sunk midrib and the tip curling out toward +z.
 */
export function leafGeometry(w = 0.55, lobes = 3, curl = 0.35) {
  const s = new THREE.Shape();
  const half = w / 2;
  const N = 24;
  const edge = (t: number) => half * Math.sin(Math.PI * Math.pow(t, 0.8)) * (0.78 + 0.22 * Math.abs(Math.cos(t * Math.PI * lobes)));
  s.moveTo(0, 0);
  for (let i = 1; i <= N; i++) { const t = i / N; s.lineTo(edge(t), t); }
  for (let i = N - 1; i >= 1; i--) { const t = i / N; s.lineTo(-edge(t), t); }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, curveSegments: 4, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 1 });
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const cup = (x * x) / (half * half);
    p.setZ(i, p.getZ(i) + 0.18 * (1 - cup) + curl * y * y * y - (Math.abs(x) < w * 0.06 ? 0.06 : 0));
  }
  g.computeVertexNormals();
  return g;
}

/** A rosette: a round boss with a ring of petals, facing +z, radius 1. */
export function rosetteGeometry(petals = 8) {
  const parts: THREE.BufferGeometry[] = [];
  const boss = new THREE.SphereGeometry(0.32, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  boss.rotateX(Math.PI / 2);
  parts.push(boss);
  const petal = new THREE.SphereGeometry(0.36, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  petal.rotateX(Math.PI / 2);
  petal.scale(0.7, 1.1, 0.45);
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * Math.PI * 2;
    const q = petal.clone();
    q.translate(0, 0.62, 0);
    q.rotateZ(a);
    parts.push(q);
  }
  const ring = new THREE.TorusGeometry(1, 0.1, 5, 24);
  parts.push(ring);
  return mergeGeometries(parts.map((p) => clean(p)), false)!;
}

/**
 * A billowing mass of carved cloud or rock: lumpy spheres with fractal noise
 * pushed into their surfaces, merged. `puffs` are [x, y, z, r].
 */
export function cloudMass(puffs: [number, number, number, number][], seed = 1, rough = 0.28, detail = 3) {
  const g = new Gather();
  puffs.forEach(([x, y, z, r], i) => {
    const ico = new THREE.IcosahedronGeometry(1, detail);
    ico.deleteAttribute('normal');
    ico.deleteAttribute('uv');
    const s = mergeVertices(ico); // shared vertices, so the lumps shade smoothly
    const p = s.attributes.position;
    const o = seed * 17.3 + i * 5.1;
    for (let v = 0; v < p.count; v++) {
      const vx = p.getX(v), vy = p.getY(v), vz = p.getZ(v);
      // billows: low-frequency swelling plus sharper small lumps
      const k = 1 + rough * fbm(vx * 1.6 + o, vy * 1.6, vz * 1.6) + rough * 0.6 * Math.abs(noise3(vx * 4 + o, vy * 4, vz * 4));
      p.setXYZ(v, vx * k, vy * k * 0.85, vz * k);
    }
    s.computeVertexNormals();
    g.add(s, [x, y, z], [0, i * 1.3, 0], r);
  });
  return g.geometry();
}

/**
 * A diamond-lattice window grille as an alpha-tested texture: light bars on
 * transparent ground, `cells` diamonds across. Put it on a plane in front of
 * a dark recess.
 */
export function latticeMaterial(color: string, cellsAcross = 6, aspect = 4) {
  const W = 128, H = Math.round(W * aspect);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  g.strokeStyle = '#ffffff';
  g.lineWidth = W / cellsAcross / 5;
  const step = W / cellsAcross;
  for (let k = -H; k < W + H; k += step) {
    g.beginPath(); g.moveTo(k, 0); g.lineTo(k + H, H); g.stroke();
    g.beginPath(); g.moveTo(k, 0); g.lineTo(k - H, H); g.stroke();
  }
  g.lineWidth = step / 2.5;
  g.strokeRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ color, alphaMap: t, alphaTest: 0.5, roughness: 0.8, side: THREE.DoubleSide });
}

/** A lumpy boulder about 1 unit in radius: a sphere pushed about by noise, with flattened facets like split stone. */
export function rockGeometry(seed: number) {
  const ico = new THREE.IcosahedronGeometry(1, 3);
  ico.deleteAttribute('normal');
  ico.deleteAttribute('uv');
  const g = mergeVertices(ico);
  const p = g.attributes.position;
  const o = seed * 13.7;
  for (let v = 0; v < p.count; v++) {
    const x = p.getX(v), y = p.getY(v), z = p.getZ(v);
    let k = 1 + 0.32 * fbm(x * 1.3 + o, y * 1.3, z * 1.3) + 0.12 * noise3(x * 5 + o, y * 5, z * 5);
    // a few planar cuts give it the look of fractured rock
    k = Math.min(k, 0.92 / Math.max(0.2, Math.abs(x * 0.8 + z * 0.6)), 1.05 / Math.max(0.2, Math.abs(y)));
    p.setXYZ(v, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}

/** A stalactite 1 unit long hanging down from y = 0: a wobbling, ringed taper ending in a drip. */
export function stalactiteGeometry(seed: number) {
  const pts: THREE.Vector2[] = [];
  const n = 14;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const r = 0.22 * Math.pow(1 - t, 1.3) * (1 + 0.18 * Math.sin(t * 19 + seed * 3)) + (t > 0.92 ? 0.012 : 0.02);
    pts.push(new THREE.Vector2(Math.max(0.004, r), -t));
  }
  pts.push(new THREE.Vector2(0.001, -1.02));
  const g = new THREE.LatheGeometry(pts, 9);
  const p = g.attributes.position;
  for (let v = 0; v < p.count; v++) {
    const x = p.getX(v), y = p.getY(v), z = p.getZ(v);
    const bend = 0.08 * Math.sin(seed * 2.1) * y * y; // a slight curve
    const k = 1 + 0.25 * noise3(x * 9 + seed, y * 6, z * 9);
    p.setXYZ(v, x * k + bend, y, z * k);
  }
  g.computeVertexNormals();
  return g;
}
