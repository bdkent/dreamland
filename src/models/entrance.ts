import * as THREE from 'three';
import { BuildCtx, box, mat, pointedArchPoints } from '../kit';
import { STAFF_WHITE } from '../siteplan';

// The Surf Avenue entrance, 1905–1911.
//
// Read from the 1908 photograph "Entrance to Dreamland, Coney Island": a huge
// pointed arch with a richly carved, scalloped border, opening into a vaulted
// passage (the published 50 ft wide, 75 ft high, 150 ft deep "proscenium").
// A colossal winged woman, cast from the St. Louis "Creation" figure, stands
// inside the left side of the opening with her wings sweeping up over the arch.
// Over the crown, carved clouds and a sunburst of electric rays carrying the
// DREAMLAND sign. A great curved shell rises behind the arch.

const OUT = { halfW: 42, spring: 14, radius: 70 };
const IN = { halfW: 23, spring: 22, radius: 38 };

export function buildEntrance(ctx: BuildCtx, cx: number, depth: number, front = 2) {
  const { root, bulbs, solid } = ctx;
  const white = mat(STAFF_WHITE);
  const carved = mat('#ebe4d2');
  const inside = mat('#bfb7a3');
  const z0 = front; // facade front, at the Surf Avenue curb
  const faceDepth = 10;

  const outerPts = pointedArchPoints(OUT.halfW, OUT.spring, OUT.radius);
  const innerPts = pointedArchPoints(IN.halfW, IN.spring, IN.radius);

  // --- Facade: pointed arch slab with the opening cut out ----------------------
  const shape = new THREE.Shape(outerPts);
  shape.holes.push(new THREE.Path([...innerPts].reverse()));
  const facade = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: faceDepth, bevelEnabled: true, bevelThickness: 1, bevelSize: 1, bevelSegments: 2 }),
    white,
  );
  facade.position.set(cx, 0, z0);
  facade.castShadow = facade.receiveShadow = true;
  root.add(facade);

  // Scalloped, carved border along the outer edge
  const along = (pts: THREE.Vector2[], every: number, fn: (p: THREE.Vector2, t: THREE.Vector2) => void) => {
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const seg = a.distanceTo(b);
      const dir = b.clone().sub(a).normalize();
      while (acc <= seg) {
        fn(a.clone().addScaledVector(dir, acc), dir);
        acc += every;
      }
      acc -= seg;
    }
  };
  const scallopGeo = new THREE.SphereGeometry(1.9, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  along(outerPts.slice(1, -1), 3.4, (p) => {
    const s = new THREE.Mesh(scallopGeo, carved);
    s.position.set(cx + p.x, p.y, z0 - 0.4);
    s.rotation.x = -Math.PI / 2;
    root.add(s);
  });
  // Two carved mouldings (archivolts) around the opening
  for (const [off, r] of [[1.4, 1.3], [4.6, 0.9]]) {
    const inner = pointedArchPoints(IN.halfW + off, IN.spring, IN.radius + off);
    const path = new THREE.CurvePath<THREE.Vector3>();
    for (let i = 1; i < inner.length; i++) {
      path.add(new THREE.LineCurve3(
        new THREE.Vector3(cx + inner[i - 1].x, inner[i - 1].y, z0 - 0.6),
        new THREE.Vector3(cx + inner[i].x, inner[i].y, z0 - 0.6),
      ));
    }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(path, 160, r, 6, false), carved);
    root.add(tube);
  }
  // Bulbs: the outer edge, and the opening
  along(outerPts.slice(1, -1), 2, (p) => bulbs.add(cx + p.x, p.y, z0 - 2.4));
  along(innerPts.slice(1, -1), 1.6, (p) => bulbs.add(cx + p.x, p.y, z0 - 1.6));

  // --- Vaulted passage behind the opening -------------------------------------
  const shell = new THREE.Shape(pointedArchPoints(IN.halfW + 2, IN.spring, IN.radius + 2));
  shell.holes.push(new THREE.Path([...innerPts].reverse()));
  const vault = new THREE.Mesh(new THREE.ExtrudeGeometry(shell, { depth: depth - faceDepth, bevelEnabled: false }), inside);
  vault.position.set(cx, 0, z0 + faceDepth);
  vault.receiveShadow = true;
  root.add(vault);
  // Rings of bulbs along the vault, every 12 ft
  for (let z = z0 + faceDepth + 6; z < z0 + depth; z += 12) {
    along(innerPts.slice(1, -1), 2.4, (p) => bulbs.add(cx + p.x * 0.97, p.y - 0.6, z));
  }
  for (const s of [-1, 1]) solid(cx + s * (IN.halfW + 1), z0 + depth / 2, 2.4, depth, 0, 80);
  for (const s of [-1, 1]) solid(cx + s * (OUT.halfW + IN.halfW) / 2, z0 + faceDepth / 2, OUT.halfW - IN.halfW, faceDepth + 2, 0, 90);

  // Great curved shell rising behind the arch
  // phi 0..PI is the +z half, so the shell opens toward the facade and bulges away from the street.
  const back = new THREE.Mesh(
    new THREE.SphereGeometry(44, 32, 16, 0, Math.PI, 0, Math.PI / 2),
    mat(STAFF_WHITE, { side: THREE.DoubleSide }),
  );
  back.scale.set(1, 1.6, 0.9);
  back.position.set(cx, 0, z0 + faceDepth + 2);
  back.castShadow = true;
  root.add(back);

  // --- Crown: carved clouds, sunburst and sign ------------------------------
  const apex = OUT.spring + Math.sqrt(OUT.radius ** 2 - (OUT.radius - OUT.halfW) ** 2);
  const clouds: [number, number, number][] = [
    [-30, 50, 7], [-22, 60, 8], [-12, 68, 8.5], [0, apex - 2, 9], [12, 68, 8.5], [22, 60, 8], [30, 50, 7], [-6, apex + 4, 6], [7, apex + 3, 6.5],
  ];
  for (const [dx, y, r] of clouds) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), carved);
    c.position.set(cx + dx, y, z0 + 3);
    c.scale.z = 0.6;
    c.castShadow = true;
    root.add(c);
  }
  const rayMat = mat('#d9d2c2', { metalness: 0.3, roughness: 0.5 });
  const rays = 9;
  for (let i = 0; i < rays; i++) {
    const a = Math.PI * (0.22 + (0.56 * i) / (rays - 1));
    const len = 40 - Math.abs(i - (rays - 1) / 2) * 3;
    const ray = new THREE.Mesh(new THREE.BoxGeometry(3.2, len, 0.8), rayMat);
    const ox = Math.cos(a), oy = Math.sin(a);
    ray.position.set(cx + ox * (12 + len / 2), apex + oy * (12 + len / 2) - 4, z0 + 6);
    ray.rotation.z = a - Math.PI / 2;
    root.add(ray);
    for (let t = 12; t <= 12 + len; t += 1.8) {
      bulbs.add(cx + ox * t - oy * 1.9, apex + oy * t - 4 + ox * 1.9, z0 + 5.4);
      bulbs.add(cx + ox * t + oy * 1.9, apex + oy * t - 4 - ox * 1.9, z0 + 5.4);
    }
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(52, 9), new THREE.MeshStandardMaterial({ map: signTexture(), transparent: true, roughness: 0.6 }));
  sign.position.set(cx, apex + 20, z0 + 5);
  sign.rotation.y = Math.PI; // reads from Surf Avenue (looking south)
  root.add(sign);
  for (let t = -25; t <= 25; t += 1.6) {
    bulbs.add(cx + t, apex + 15.2, z0 + 4.4);
    bulbs.add(cx + t, apex + 24.8, z0 + 4.4);
  }

  // --- The winged figure ------------------------------------------------------
  // Viewed from Surf Avenue (looking south) the figure stands on the left, which is east (+x).
  const angel = buildAngel(white);
  angel.position.set(cx + 11, 0, z0 - 3);
  angel.rotation.y = Math.PI + 0.25;
  root.add(angel);
  solid(cx + 11, z0 - 3, 12, 10, 0, 45);

  // Low carved wings of wall tying the arch to the neighbouring buildings
  for (const s of [-1, 1]) {
    root.add(box(12, 30, 10, white, cx + s * (OUT.halfW + 6), 0, z0 + 5));
    solid(cx + s * (OUT.halfW + 6), z0 + 5, 12, 10, 0, 30);
  }

  return apex;
}

function signTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 180;
  const g = c.getContext('2d')!;
  g.fillStyle = 'rgba(40,34,26,0.92)';
  g.fillRect(0, 0, 1024, 180);
  g.strokeStyle = '#c9a23a';
  g.lineWidth = 10;
  g.strokeRect(8, 8, 1008, 164);
  g.fillStyle = '#f6ecd2';
  g.font = 'bold 120px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('DREAMLAND', 512, 96, 960);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * The colossal winged woman: about 40 ft to the top of her head, with wings
 * spreading some 80 ft. Built from simple solids; her arms are raised to her
 * face as in the photograph. Faces +z in its own frame.
 */
function buildAngel(m: THREE.Material) {
  const g = new THREE.Group();
  // Draped body, widening into a robe at the base
  const prof: [number, number][] = [
    [0.01, 0], [7.5, 0], [7, 3], [5.6, 9], [4.6, 15], [4.0, 19], [4.4, 23], [4.9, 27], [4.4, 30], [2.0, 31.5], [1.4, 33], [0.01, 33.2],
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 20), m);
  body.scale.z = 0.75;
  body.castShadow = true;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(2.7, 16, 12), m);
  head.position.set(0, 35.5, 0.6);
  head.rotation.x = 0.35;
  head.castShadow = true;
  g.add(head);
  // Hair falling to the shoulders
  const hair = new THREE.Mesh(new THREE.SphereGeometry(2.9, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.7), m);
  hair.position.set(0, 35.4, -0.4);
  hair.scale.y = 1.3;
  g.add(hair);
  // Arms raised, hands brought up to the bowed face
  const limb = (from: THREE.Vector3, to: THREE.Vector3, r: number) => {
    const len = from.distanceTo(to);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, len, 8), m);
    c.position.copy(from).add(to).multiplyScalar(0.5);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
    c.castShadow = true;
    g.add(c);
    const joint = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), m);
    joint.position.copy(to);
    g.add(joint);
  };
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Vector3(s * 4.3, 30.2, 0.4);
    const elbow = new THREE.Vector3(s * 4.8, 34.8, 3.4);
    const hand = new THREE.Vector3(s * 1.0, 36.4, 3.6);
    limb(shoulder, elbow, 1.15);
    limb(elbow, hand, 0.9);
  }
  // Wings: fans of long feathers rising from the shoulders, plus rows of coverts
  const featherGeo = new THREE.BoxGeometry(1, 1, 1);
  const wing = (side: number, spread: number, lift: number) => {
    const w = new THREE.Group();
    w.position.set(side * 2.5, 29, -2.5);
    const n = 13;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const ang = side * (lift + spread * t); // tilt away from vertical
      const len = 44 - t * 22;
      const f = new THREE.Mesh(featherGeo, m);
      f.scale.set(4.2 - t * 1.2, len, 0.9);
      f.position.set(Math.sin(ang) * -len / 2 * -1, Math.cos(ang) * len / 2, -t * 0.8);
      f.rotation.z = -ang;
      f.rotation.y = i % 2 ? 0.18 : -0.12; // let alternate feathers catch the light
      f.castShadow = true;
      w.add(f);
    }
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        const ang = side * (lift + 0.1 + spread * t * 0.9);
        const len = 16 - row * 4;
        const f = new THREE.Mesh(featherGeo, m);
        f.scale.set(3, len, 1.1);
        const r0 = 4 + row * 2;
        f.position.set(Math.sin(ang) * (r0 + len / 2), Math.cos(ang) * (r0 + len / 2), 0.9 + row * 0.5);
        f.rotation.z = -ang;
        w.add(f);
      }
    }
    return w;
  };
  // The near wing sweeps up and outward over the arch; the far wing rises behind her head.
  g.add(wing(-1, 0.9, 0.12));
  g.add(wing(1, 0.55, 0.05));
  return g;
}
