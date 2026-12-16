import * as THREE from 'three';

// Shared building blocks: materials, bulbs, simple primitives.

export const matCache = new Map<string, THREE.MeshStandardMaterial>();
export const nightTinted: THREE.MeshStandardMaterial[] = [];

export function mat(color: string, opts: Partial<THREE.MeshStandardMaterialParameters> = {}) {
  const key = color + JSON.stringify(opts);
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, ...opts });
    matCache.set(key, m);
    nightTinted.push(m);
  }
  return m;
}

/** Collects bulb positions; drawn as one point cloud. */
export class Bulbs {
  pts: number[] = [];
  add(x: number, y: number, z: number) {
    this.pts.push(x, y, z);
  }
  line(a: THREE.Vector3Like, b: THREE.Vector3Like, spacing = 2.5) {
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const len = Math.hypot(dx, dy, dz);
    const n = Math.max(1, Math.round(len / spacing));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      this.add(a.x + dx * t, a.y + dy * t, a.z + dz * t);
    }
  }
  rect(cx: number, cz: number, w: number, d: number, y: number, spacing = 2.5) {
    const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
    this.line({ x: x0, y, z: z0 }, { x: x1, y, z: z0 }, spacing);
    this.line({ x: x1, y, z: z0 }, { x: x1, y, z: z1 }, spacing);
    this.line({ x: x1, y, z: z1 }, { x: x0, y, z: z1 }, spacing);
    this.line({ x: x0, y, z: z1 }, { x: x0, y, z: z0 }, spacing);
  }
  corners(cx: number, cz: number, w: number, d: number, y0: number, y1: number, spacing = 2.5) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = cx + (sx * w) / 2, z = cz + (sz * d) / 2;
      this.line({ x, y: y0, z }, { x, y: y1, z }, spacing);
    }
  }
  ring(cx: number, cz: number, r: number, y: number, spacing = 2.5) {
    const n = Math.max(8, Math.round((Math.PI * 2 * r) / spacing));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      this.add(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r);
    }
  }
  /** Outline a box: top edges, a band at half height, and the vertical corners. */
  outlineBox(cx: number, cz: number, w: number, d: number, y0: number, y1: number) {
    const o = 0.6; // sit just proud of the wall
    this.rect(cx, cz, w + o, d + o, y1, 1.6);
    for (let y = y0 + 12; y < y1 - 4; y += 12) this.rect(cx, cz, w + o, d + o, y, 2.2);
    this.corners(cx, cz, w + o, d + o, y0 + 2, y1, 1.6);
    // Vertical pilasters every 20 ft on the long faces
    const pil = (x0: number, z0: number, x1: number, z1: number) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(len / 20);
      for (let i = 1; i < n; i++) {
        const t = i / n;
        this.line({ x: x0 + (x1 - x0) * t, y: y0 + 3, z: z0 + (z1 - z0) * t }, { x: x0 + (x1 - x0) * t, y: y1, z: z0 + (z1 - z0) * t }, 2.2);
      }
    };
    const hx = (w + o) / 2, hz = (d + o) / 2;
    pil(cx - hx, cz - hz, cx + hx, cz - hz);
    pil(cx - hx, cz + hz, cx + hx, cz + hz);
    pil(cx - hx, cz - hz, cx - hx, cz + hz);
    pil(cx + hx, cz - hz, cx + hx, cz + hz);
  }
}

export function circleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,240,210,0.9)');
  grad.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function labelSprite(text: string, sub?: string) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgb(28,24,18)';
  g.beginPath();
  g.roundRect(4, 4, 504, 120, 18);
  g.fill();
  g.fillStyle = '#f7ecd0';
  g.font = '600 44px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 256, sub ? 52 : 64, 480);
  if (sub) {
    g.font = '26px Georgia, serif';
    g.fillStyle = '#cdbb8e';
    g.fillText(sub, 256, 96, 480);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true, fog: false, toneMapped: false }));
  s.scale.set(48, 12, 1);
  s.renderOrder = 10;
  return s;
}

export function box(w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y + h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** A projecting cornice band around the top of a box, open in the middle so roofs keep their color. */
export function cornice(w: number, d: number, m: THREE.Material, x: number, y: number, z: number, t = 2) {
  const g = new THREE.Group();
  g.add(box(w + t, 3, t, m, x, y, z - d / 2));
  g.add(box(w + t, 3, t, m, x, y, z + d / 2));
  g.add(box(t, 3, d, m, x - w / 2, y, z));
  g.add(box(t, 3, d, m, x + w / 2, y, z));
  return g;
}

export function plane(w: number, d: number, m: THREE.Material, x: number, y: number, z: number) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  return mesh;
}


/** Balusters gathered from every balcony and drawn as one instanced mesh. */
export class Balusters {
  pts: number[] = [];
  /** A run of balusters from a to b at height y, with a rail on top. */
  run(root: THREE.Object3D, railMat: THREE.Material, x0: number, z0: number, x1: number, z1: number, y: number, spacing = 1.6) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(len / spacing));
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      this.pts.push(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.8, 0.5, 0.9), railMat);
    rail.position.set((x0 + x1) / 2, y + 3.2, (z0 + z1) / 2);
    rail.rotation.y = -Math.atan2(z1 - z0, x1 - x0);
    root.add(rail);
  }
  /** Balustrade around a square, centered on (cx, cz). */
  square(root: THREE.Object3D, railMat: THREE.Material, cx: number, cz: number, size: number, y: number, spacing = 1.6) {
    const h = size / 2;
    this.run(root, railMat, cx - h, cz - h, cx + h, cz - h, y, spacing);
    this.run(root, railMat, cx + h, cz - h, cx + h, cz + h, y, spacing);
    this.run(root, railMat, cx + h, cz + h, cx - h, cz + h, y, spacing);
    this.run(root, railMat, cx - h, cz + h, cx - h, cz - h, y, spacing);
  }
  ring(root: THREE.Object3D, railMat: THREE.Material, cx: number, cz: number, r: number, y: number, sides = 8) {
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2 + Math.PI / sides, a1 = ((i + 1) / sides) * Math.PI * 2 + Math.PI / sides;
      this.run(root, railMat, cx + Math.cos(a0) * r, cz + Math.sin(a0) * r, cx + Math.cos(a1) * r, cz + Math.sin(a1) * r, y);
    }
  }
  build(material: THREE.Material) {
    const profile = [
      [0.01, 0], [0.55, 0], [0.55, 0.35], [0.3, 0.6], [0.55, 1.3], [0.62, 1.7], [0.3, 2.4], [0.25, 2.7], [0.5, 2.8], [0.5, 3.0], [0.01, 3.0],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const geo = new THREE.LatheGeometry(profile, 8);
    const n = this.pts.length / 3;
    const mesh = new THREE.InstancedMesh(geo, material, n);
    const m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      m.makeTranslation(this.pts[i * 3], this.pts[i * 3 + 1], this.pts[i * 3 + 2]);
      mesh.setMatrixAt(i, m);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

/** Outline of a round-headed arch (rectangle with a semicircle on top), bottom center at the origin. */
export function roundArchShape(w: number, h: number, segs = 16) {
  const r = w / 2;
  const s = new THREE.Shape();
  s.moveTo(-r, 0);
  s.lineTo(-r, h - r);
  for (let i = 0; i <= segs; i++) {
    const a = Math.PI - (i / segs) * Math.PI;
    s.lineTo(Math.cos(a) * r, h - r + Math.sin(a) * r);
  }
  s.lineTo(r, 0);
  s.lineTo(-r, 0);
  return s;
}

/** Points along a pointed (two-centered) arch: piers up to `spring`, then arcs meeting at the apex. */
export function pointedArchPoints(halfW: number, spring: number, radius: number, segs = 24) {
  const pts: THREE.Vector2[] = [];
  const c = radius - halfW; // the left arc is centered at x = +c, the right arc at x = -c
  const leftTop = Math.acos(-c / radius); // where the left arc reaches x = 0
  const rightTop = Math.acos(c / radius);
  pts.push(new THREE.Vector2(-halfW, 0));
  for (let i = 0; i <= segs; i++) {
    const a = Math.PI - (i / segs) * (Math.PI - leftTop);
    pts.push(new THREE.Vector2(c + Math.cos(a) * radius, spring + Math.sin(a) * radius));
  }
  for (let i = 1; i <= segs; i++) {
    const a = rightTop - (i / segs) * rightTop;
    pts.push(new THREE.Vector2(-c + Math.cos(a) * radius, spring + Math.sin(a) * radius));
  }
  pts.push(new THREE.Vector2(halfW, 0));
  return pts;
}

/** A dark arched recess (window or portal) set into a wall facing along `normal`. */
export function archRecess(w: number, h: number, depth: number, m: THREE.Material) {
  const geo = new THREE.ExtrudeGeometry(roundArchShape(w, h), { depth, bevelEnabled: false });
  return new THREE.Mesh(geo, m);
}

/** A spread eagle ornament, about `span` feet across, facing +z. */
export function eagle(span: number, m: THREE.Material) {
  const g = new THREE.Group();
  const s = span / 8;
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), m);
  body.scale.set(0.9 * s, 1.8 * s, 0.8 * s);
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.55 * s, 8, 6), m);
  head.position.set(0, 2.1 * s, 0.2 * s);
  g.add(head);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.BoxGeometry(3.4 * s - i * 0.4 * s, 0.7 * s, 0.25 * s), m);
      f.position.set(side * (1.9 * s + i * 0.15 * s), (1.0 - i * 0.55) * s, 0);
      f.rotation.z = side * (0.55 - i * 0.18);
      g.add(f);
    }
  }
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.8 * s, 1.6 * s, 6), m);
  tail.position.set(0, -2.2 * s, 0);
  tail.rotation.z = Math.PI;
  g.add(tail);
  return g;
}

/** A small corner turret: square shaft, cornice and a little dome with a finial. */
export function turret(size: number, h: number, wall: THREE.Material, trim: THREE.Material) {
  const g = new THREE.Group();
  g.add(box(size, h, size, wall, 0, 0, 0));
  g.add(box(size + 0.8, 0.8, size + 0.8, trim, 0, h, 0));
  const dome = new THREE.Mesh(new THREE.SphereGeometry(size * 0.55, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), trim);
  dome.position.y = h + 0.8;
  g.add(dome);
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.25, size * 0.9, 6), trim);
  fin.position.y = h + 0.8 + size * 0.55 + size * 0.4;
  g.add(fin);
  return g;
}

/** What a model builder needs from the world. */
export interface BuildCtx {
  root: THREE.Object3D;
  bulbs: Bulbs;
  balusters: Balusters;
  /** Add a solid box the player can't walk through. */
  solid(cx: number, cz: number, w: number, d: number, y0: number, y1: number): void;
}

/**
 * Extra walkable floors that models add for their own interiors (raised
 * walkways, stairs). Each returns the floor height at world (x, z), or null.
 */
export const extraFloors: ((x: number, z: number) => number | null)[] = [];
