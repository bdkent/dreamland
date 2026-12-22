import * as THREE from 'three';
import { CREATION_DOOR } from './creation';
import { BuildCtx, box, mat, pointedArchPoints } from '../kit';
import { STAFF_WHITE } from '../siteplan';
import { buildAngel } from './angel';
import { Gather, along, cloudMass, leafGeometry, offsetPath, rng, rosetteGeometry } from './carving';
import { archBand, ribbedGlobe } from './ornament';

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
  // One outline, up the outside and back down the opening: cut as a hole, the
  // opening's foot left a white sill lying across the passage.
  const shape = new THREE.Shape([...outerPts, ...[...innerPts].reverse()]);
  const facade = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: faceDepth, bevelEnabled: true, bevelThickness: 1, bevelSize: 1, bevelSegments: 2 }),
    white,
  );
  facade.position.set(cx, 0, z0);
  facade.castShadow = facade.receiveShadow = true;
  root.add(facade);

  // Carved ornament on the arch face, built in a frame turned to face the
  // street: local +z points north toward Surf Avenue, local +x is the
  // viewer's right (west), and z = 0 is the front of the slab.
  const face = new THREE.Group();
  face.rotation.y = Math.PI;
  face.position.set(cx, 0, z0 - 1);
  root.add(face);
  const toWorld = (lx: number, ly: number, lz: number) => ({ x: cx - lx, y: ly, z: z0 - 1 - lz });

  // The broad border round the outer edge: a raised band carrying a running
  // garland of overlapping carved leaves, between two thin beads.
  const outerOpen = outerPts.slice(1, -1);
  const band = new THREE.Mesh(archBand(offsetPath(outerPts, 0.2), -3.6, 1.4), carved);
  band.position.z = 1.4;
  band.castShadow = band.receiveShadow = true;
  face.add(band);
  const leaf = leafGeometry(0.62, 3, 0.4);
  const garland = new Gather();
  along(offsetPath(outerOpen, -1.9), 1.5, (p, ang, i) => {
    garland.add(leaf, [p.x, p.y, 1.45], [0, 0, ang - Math.PI / 2 + (i % 2 ? 0.12 : -0.12)], [3.0, 2.7, 2.2]);
  });
  for (const off of [-0.1, -3.7]) {
    const pts = offsetPath(outerOpen, off);
    const path = new THREE.CurvePath<THREE.Vector3>();
    for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(new THREE.Vector3(pts[i - 1].x, pts[i - 1].y, 1.6), new THREE.Vector3(pts[i].x, pts[i].y, 1.6)));
    face.add(new THREE.Mesh(new THREE.TubeGeometry(path, 200, 0.45, 6, false), carved));
  }
  face.add(garland.mesh(carved));

  // The inner archivolt: a stepped moulding, then a row of short feathered
  // leaves radiating from the opening, as in the 1908 photograph.
  const innerOpen = innerPts.slice(1, -1);
  for (const [off, r, dz] of [[0.9, 1.1, 0.8], [5.4, 0.7, 1.0]] as const) {
    const pts = offsetPath(innerOpen, off);
    const path = new THREE.CurvePath<THREE.Vector3>();
    for (let i = 1; i < pts.length; i++) path.add(new THREE.LineCurve3(new THREE.Vector3(pts[i - 1].x, pts[i - 1].y, dz), new THREE.Vector3(pts[i].x, pts[i].y, dz)));
    face.add(new THREE.Mesh(new THREE.TubeGeometry(path, 200, r, 8, false), carved));
  }
  const feathers = new Gather();
  const quill = leafGeometry(0.42, 1, 0.25);
  along(offsetPath(innerOpen, 1.6), 0.95, (p, ang) => {
    feathers.add(quill, [p.x, p.y, 0.3], [0, 0, ang], [2.2, 3.6, 2.0]);
  });
  face.add(feathers.mesh(carved));

  // Bulbs: the outer edge, and the opening
  along(offsetPath(outerOpen, -1.9), 2, (p) => { const w = toWorld(p.x, p.y, 3.4); bulbs.add(w.x, w.y, w.z); });
  along(innerOpen, 1.6, (p) => bulbs.add(cx + p.x, p.y, z0 - 1.6));

  // --- Vaulted passage behind the opening -------------------------------------
  const shell = new THREE.Shape(pointedArchPoints(IN.halfW + 2, IN.spring, IN.radius + 2));
  shell.holes.push(new THREE.Path([...innerPts].reverse()));
  // The vault in three lengths: over Creation's doorway in the east wall
  // (creation.ts) the east leg stops at the lintel.
  const vaultSeg = (za: number, zb: number, sh: THREE.Shape) => {
    const v = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: zb - za, bevelEnabled: false }), inside);
    v.position.set(cx, 0, za);
    v.receiveShadow = true;
    root.add(v);
  };
  const D = CREATION_DOOR;
  const op = pointedArchPoints(IN.halfW + 2, IN.spring, IN.radius + 2);
  const overDoor = new THREE.Shape([
    ...op.slice(0, -1), new THREE.Vector2(IN.halfW + 2, D.h), new THREE.Vector2(IN.halfW, D.h), ...[...innerPts].reverse().slice(1),
  ]);
  vaultSeg(z0 + faceDepth, D.z0, shell);
  vaultSeg(D.z0, D.z1, overDoor);
  vaultSeg(D.z1, z0 + depth, shell);
  // Rings of bulbs along the vault, every 12 ft
  for (let z = z0 + faceDepth + 6; z < z0 + depth; z += 12) {
    along(innerPts.slice(1, -1), 2.4, (p) => bulbs.add(cx + p.x * 0.97, p.y - 0.6, z));
  }
  solid(cx - (IN.halfW + 1), z0 + depth / 2, 2.4, depth, 0, 80);
  solid(cx + IN.halfW + 1, (z0 + D.z0) / 2, 2.4, D.z0 - z0, 0, 80);
  solid(cx + IN.halfW + 1, (D.z1 + z0 + depth) / 2, 2.4, z0 + depth - D.z1, 0, 80);
  solid(cx + IN.halfW + 1, (D.z0 + D.z1) / 2, 2.4, D.z1 - D.z0, D.h, 80);
  for (const s of [-1, 1]) solid(cx + s * (OUT.halfW + IN.halfW) / 2, z0 + faceDepth / 2, OUT.halfW - IN.halfW, faceDepth + 2, 0, 90);

  // The great curved shell behind the arch. The 1908 photograph shows it as a
  // half-dome wider and nearly as tall as the arch: past the arch's west
  // border a broad plain surface, its front edge sweeping in one long curve
  // from beside the crown down to the pavement, lined with a carved roll and
  // bulbs. The passage runs straight through it.
  const shellMat = mat(STAFF_WHITE, { side: THREE.DoubleSide });
  const HX = 56, HY = 72, HZ = 50, hz0 = z0 + faceDepth + 0.5;
  {
    const dome = new THREE.SphereGeometry(1, 64, 24, 0, Math.PI, 0, Math.PI / 2).toNonIndexed();
    dome.scale(HX, HY, HZ);
    // cut the passage out of the shell where it crosses the vault
    const pw = IN.halfW + 2, pr = IN.radius + 2;
    const passTop = (ax: number) => IN.spring + Math.sqrt(Math.max(0, pr * pr - (ax + pr - pw) ** 2));
    const src = dome.attributes.position.array as Float32Array;
    const keep: number[] = [];
    for (let t = 0; t < src.length; t += 9) {
      const sx = (src[t] + src[t + 3] + src[t + 6]) / 3, mx = Math.abs(sx), my = (src[t + 1] + src[t + 4] + src[t + 7]) / 3;
      if (mx < pw - 0.3 && my < passTop(mx) + 0.6) continue;
      // east of the arch the shell lies inside Creation's hall: leave it out
      if (sx > OUT.halfW - 4) continue;
      for (let k = 0; k < 9; k++) keep.push(src[t + k]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(keep, 3));
    g.computeVertexNormals();
    const hood = new THREE.Mesh(g, shellMat);
    hood.position.set(cx, 0, hz0);
    hood.castShadow = hood.receiveShadow = true;
    root.add(hood);
    // The carved roll along the front edge, and its bulbs
    const edge: THREE.Vector3[] = [];
    for (let k = 0; k <= 64; k++) {
      const a = Math.PI / 2 + (k / 64) * (Math.PI / 2); // the west half
      edge.push(new THREE.Vector3(cx + HX * Math.cos(a) * 1.01, HY * Math.sin(a) * 1.01, hz0 - 0.3));
    }
    const curve = new THREE.CatmullRomCurve3(edge);
    const roll = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, 1.1, 8, false), carved);
    roll.castShadow = true;
    root.add(roll);
    const beads = new Gather();
    const bead = new THREE.SphereGeometry(0.75, 8, 6);
    const n = Math.round(curve.getLength() / 2.2);
    for (let k = 0; k <= n; k++) {
      const p = curve.getPointAt(k / n);
      // only on the west, where the edge stands clear of the arch slab (the
      // east side is inside Creation's hall)
      if (p.x - cx > -(OUT.halfW + 1) && p.y < 70) continue;
      if (p.x > cx) continue;
      beads.add(bead, [p.x, p.y, p.z - 1.0], [0, 0, 0], [1, 1, 1]);
      bulbs.add(p.x, p.y, p.z - 1.9);
    }
    root.add(beads.mesh(carved));
  }

  // --- Crown -----------------------------------------------------------------
  const apex = OUT.spring + Math.sqrt(OUT.radius ** 2 - (OUT.radius - OUT.halfW) ** 2);
  // An entablature across the head of the arch on the west half, carried on
  // a row of brackets, its frieze pierced with a row of round rosettes; it
  // turns and runs back along the top of the great shell.
  const ent = new THREE.Group();
  face.add(ent);
  const rosette = rosetteGeometry(8);
  const dentil = new THREE.BoxGeometry(0.9, 1.6, 1.2);
  // Stops where it meets the arch's border, so no corner hangs in the air.
  const runs: [number, number, number, number][] = [[-12, 34, 0, 0]]; // [x0, length, z, turn]
  let rx = runs[0][0], rz = 0;
  for (const [, len, , turn] of runs) {
    const seg = new THREE.Group();
    seg.position.set(rx, apex - 10, rz);
    seg.rotation.y = turn;
    ent.add(seg);
    seg.add(box(len, 7.5, 4, white, len / 2, 0, -2));
    seg.add(box(len + 0.6, 1.4, 5.6, carved, len / 2, 7.5, -1.4));
    seg.add(box(len + 0.4, 0.8, 4.8, carved, len / 2, 6.5, -1.6));
    const g = new Gather();
    for (let u = 1.6; u < len - 0.8; u += 3.1) g.add(rosette, [u, 4.2, 0.05], [0, 0, 0], 1.15);
    for (let u = 0.6; u < len; u += 1.7) g.add(dentil, [u, -0.6, -0.2]);
    seg.add(g.mesh(carved));
    for (let u = 1.6; u < len - 0.8; u += 3.1) {
      const lp = new THREE.Vector3(u, 4.2, 1.2).applyEuler(new THREE.Euler(0, turn, 0)).add(new THREE.Vector3(rx, apex - 10, rz));
      const w = toWorld(lp.x, lp.y, lp.z);
      bulbs.add(w.x, w.y, w.z);
    }
    rx += Math.cos(turn) * len;
    rz -= Math.sin(turn) * len;
  }

  // Billowing carved clouds heaped over the crown, deepest on the east side
  // where they climb to the sign and sunburst. They stay inside the arch's
  // outline and on the entablature, so none hang in the air.
  const r = rng(7);
  const puffs: [number, number, number, number][] = [];
  const spots: [number, number, number][] = [
    [-34, apex - 22, 5], [-28, apex - 13, 6.5], [-21, apex - 6, 7.5], [-13, apex - 1, 8], [-5, apex + 1, 8], [4, apex - 1, 7],
    [12, apex - 3, 6], [19, apex - 2, 5.5], [-18, apex + 7, 6.5], [-7, apex + 8, 6],
    [6, apex + 5, 5.5], [16, apex + 4, 4.5], [-26, apex - 1, 5.5], [-38, apex - 30, 4],
  ];
  // The 1908 photograph shows the clouds as a craggy carved mass, many small
  // knotted billows fused together rather than a few round balls.
  for (const [x, y, rad] of spots) {
    puffs.push([x, y - rad * 0.15, 0.5 + r() * 1.2, rad * 0.78]);
    for (let k = 0; k < 7; k++) {
      const a = r() * Math.PI * 2, d = rad * (0.45 + r() * 0.45);
      puffs.push([Math.min(20, x + Math.cos(a) * d), y + Math.sin(a) * d * 0.7, 1 + r() * 3.2, rad * (0.24 + r() * 0.24)]);
    }
  }
  const clouds = new THREE.Mesh(cloudMass(puffs, 3, 0.42, 3), carved);
  clouds.castShadow = clouds.receiveShadow = true;
  clouds.scale.z = 0.75;
  face.add(clouds);

  // Ribbed globes: one on the east shoulder of the arch, one on the crest
  const globeGeo = ribbedGlobe(3.6, 14);
  for (const [gx, gy, gz] of [[-32.5, apex - 19, 3.2], [24, apex + 7, -2]]) {
    const gm = new THREE.Mesh(globeGeo, carved);
    gm.position.set(gx, gy, gz);
    gm.castShadow = true;
    face.add(gm);
  }

  // The sunburst: a fan of iron lattice rays studded with bulbs, rising from
  // the clouds behind a tilted bulb-lettered CREATION sign.
  const iron = mat('#4b4640', { roughness: 0.7, metalness: 0.3 });
  const socketMat = mat('#d8d2c4', { roughness: 0.4 });
  const hub = new THREE.Vector2(-12, apex + 4);
  const rays = 7;
  for (let i = 0; i < rays; i++) {
    const a = THREE.MathUtils.degToRad(152 - (i * 82) / (rays - 1));
    const len = 26 + (i % 2) * 5 - Math.abs(i - 3) * 1.5;
    const ox = Math.cos(a), oy = Math.sin(a);
    const c0 = 8;
    const ray = new THREE.Group();
    ray.position.set(hub.x + ox * (c0 + len / 2), hub.y + oy * (c0 + len / 2), -3);
    ray.rotation.z = a - Math.PI / 2;
    // an open lattice: two side rails, rungs and zigzag bracing, and a row of
    // pale lamp sockets down each rail (what reads as beading in the photograph)
    const lat = new Gather();
    const cube = new THREE.BoxGeometry(1, 1, 1);
    for (const sx of [-1.3, 1.3]) lat.add(cube, [sx, 0, 0], [0, 0, 0], [0.32, len, 0.8]);
    const rung = 1.9;
    for (let yy = -len / 2 + 0.4; yy <= len / 2 - 0.4; yy += rung) {
      lat.add(cube, [0, yy, 0], [0, 0, 0], [2.6, 0.2, 0.3]);
      if (yy + rung <= len / 2) lat.add(cube, [0, yy + rung / 2, 0], [0, 0, Math.atan2(2.6, rung) * ((Math.round(yy / rung) % 2) ? 1 : -1)], [0.16, Math.hypot(2.6, rung), 0.2]);
    }
    const lm = lat.mesh(iron);
    ray.add(lm);
    const sock = new Gather();
    const sg = new THREE.SphereGeometry(0.34, 7, 5);
    for (let yy = -len / 2 + 0.6; yy <= len / 2; yy += 1.25) for (const sx of [-1.6, 1.6]) sock.add(sg, [sx, yy, 0.6]);
    const sm = sock.mesh(socketMat);
    ray.add(sm);
    face.add(ray);
    for (let t = c0 + 1; t <= c0 + len; t += 1.25) {
      for (const sd of [-1, 1]) {
        const w = toWorld(hub.x + ox * t - oy * sd * 1.6, hub.y + oy * t + ox * sd * 1.6, -2.2);
        bulbs.add(w.x, w.y, w.z);
      }
    }
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(34, 7.5), new THREE.MeshStandardMaterial({ map: signTexture(), roughness: 0.6 }));
  sign.position.set(-14, apex + 4, 5.5);
  sign.rotation.set(-0.3, -0.12, 0.42);
  face.add(sign);
  const backing = new THREE.Mesh(new THREE.BoxGeometry(34.8, 8.2, 0.6), iron);
  backing.position.copy(sign.position);
  backing.rotation.copy(sign.rotation);
  backing.translateZ(-0.4);
  face.add(backing);
  {
    const m = new THREE.Matrix4().compose(sign.position, new THREE.Quaternion().setFromEuler(sign.rotation), new THREE.Vector3(1, 1, 1));
    for (let t = -16.5; t <= 16.5; t += 1.3) {
      for (const sy of [-3.4, 3.4]) {
        const v = new THREE.Vector3(t, sy, 0.25).applyMatrix4(m);
        const w = toWorld(v.x, v.y, v.z);
        bulbs.add(w.x, w.y, w.z);
      }
    }
  }

  // --- The winged figure ------------------------------------------------------
  // Viewed from Surf Avenue (looking south) the figure stands on the left, which is east (+x).
  // She stands just in front of the east jamb of the opening, her wings laid
  // against the arch face, as in the 1908 photograph.
  // The figure gets its own plaster finish: modelled staff, smoothed, without
  // the panel joints and coarse grain of the walls
  const sculpt = mat(STAFF_WHITE, { roughness: 0.84 });
  sculpt.userData.sculpt = true;
  const angel = buildAngel(sculpt);
  angel.position.set(cx + 11, 0, z0 - 4.5);
  angel.rotation.y = Math.PI + 0.18;
  angel.scale.setScalar(1.1);
  root.add(angel);
  solid(cx + 11, z0 - 4.5, 14, 10, 0, 45);

  // Tie the arch to the neighbouring buildings
  // (the half-dome's skirts now fill the gap; keep them solid)
  for (const s of [-1, 1]) solid(cx + s * (OUT.halfW + 6), z0 + 10, 12, 4, 0, 30);

  return apex;
}

/** The CREATION sign over the crown, as the 1908 photograph shows it: bulb-studded letters on a dark board. */
function signTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 226;
  const g = c.getContext('2d')!;
  g.fillStyle = '#2b2722';
  g.fillRect(0, 0, 1024, 226);
  g.strokeStyle = '#8a7a5a';
  g.lineWidth = 8;
  g.strokeRect(6, 6, 1012, 214);
  g.fillStyle = '#e9e1cc';
  g.font = 'bold 170px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('CREATION', 512, 122, 970);
  // bulb sockets studding the letters
  const img = g.getImageData(0, 0, 1024, 226);
  g.fillStyle = '#fffaf0';
  for (let y = 20; y < 210; y += 13) {
    for (let x = 20; x < 1004; x += 13) {
      if (img.data[(y * 1024 + x) * 4] > 180) { g.beginPath(); g.arc(x, y, 4, 0, Math.PI * 2); g.fill(); }
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
