import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BuildCtx, mat } from '../kit';
import { CHUTES, LAGOON, LAKE_WALK, STAFF_WHITE } from '../siteplan';
import { lionGeometry } from './lion';

// The raised walkway round the lake.
//
// From the souvenir-book plates "Chutes and Bridge" (p.64) and "The Tower from
// the Chutes" (p.59): what the 1907 atlas shows as a footbridge is a white
// walkway on a run of low arches that loops right round the lake at the edge
// of the water, with pipe railings and globe lamps on columns. At the south end
// it crosses the foot of the Chutes in two spans with a pier between the
// slides, and the boats run under it. Stairs lead up from the hippodrome track.

/** Signed distance from (x, z) to the walkway's centerline loop (negative inside). */
function loopDist(x: number, z: number) {
  const { hx, hz, r } = loopSize();
  const qx = Math.abs(x - LAGOON.x) - hx + r;
  const qz = Math.abs(z - LAGOON.z) - hz + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
}

function loopSize() {
  return { hx: LAGOON.w / 2 + LAKE_WALK.offset, hz: LAGOON.d / 2 + LAKE_WALK.offset, r: LAKE_WALK.corner };
}

/** Point and outward normal on the loop at arc length s (from the middle of the south leg, going east). */
function loopPoint(s: number, offset = 0) {
  const { hx, hz, r } = loopSize();
  const lx = hx - r, lz = hz - r;
  const quarter = Math.PI * r / 2;
  const legs = [lx, quarter, 2 * lz, quarter, 2 * lx, quarter, 2 * lz, quarter, lx];
  const total = legs.reduce((a, b) => a + b, 0);
  let t = ((s % total) + total) % total;
  let i = 0;
  while (t > legs[i]) { t -= legs[i]; i++; }
  let x = 0, z = 0, nx = 0, nz = 0;
  switch (i) {
    case 0: x = t; z = hz; nz = 1; break; // south leg, heading east
    case 2: x = hx; z = lz - t; nx = 1; break; // east leg, heading north
    case 4: x = lx - t; z = -hz; nz = -1; break; // north leg, heading west
    case 6: x = -hx; z = -lz + t; nx = -1; break; // west leg, heading south
    case 8: x = -lx + t; z = hz; nz = 1; break;
  }
  // Corners: sweep the quarter circles in the walking direction (south -> east -> north -> west)
  if (i === 1) { const a = Math.PI / 2 - t / r; nx = Math.cos(a); nz = Math.sin(a); x = lx + nx * r; z = lz + nz * r; }
  if (i === 3) { const a = -t / r; nx = Math.cos(a); nz = Math.sin(a); x = lx + nx * r; z = -lz + nz * r; }
  if (i === 5) { const a = -Math.PI / 2 - t / r; nx = Math.cos(a); nz = Math.sin(a); x = -lx + nx * r; z = -lz + nz * r; }
  if (i === 7) { const a = Math.PI - t / r; nx = Math.cos(a); nz = Math.sin(a); x = -lx + nx * r; z = lz + nz * r; }
  return {
    x: LAGOON.x + x + nx * offset,
    z: LAGOON.z + z + nz * offset,
    nx, nz,
    total,
    south: i === 0 || i === 8,
  };
}

/** Stairs from the track up to the deck: where they land on the loop, and which way they run. */
function stairs() {
  const { hx, hz } = loopSize();
  const half = LAKE_WALK.width / 2;
  const run = LAKE_WALK.deckY / 0.6;
  // [x, z at the outer edge, direction x, direction z]
  return [
    [LAGOON.x + hx + half, LAGOON.z - 40, 1, 0],
    [LAGOON.x - hx - half, LAGOON.z - 40, -1, 0],
    [LAGOON.x + hx + half, LAGOON.z + 60, 1, 0],
    [LAGOON.x - hx - half, LAGOON.z + 60, -1, 0],
    [LAGOON.x - 30, LAGOON.z - hz - half, 0, -1],
    [LAGOON.x + 30, LAGOON.z - hz - half, 0, -1],
  ].map(([x, z, dx, dz]) => ({ x, z, dx, dz, run, w: 10 }));
}

export interface LakeWalk {
  /** Walkable heights of the walkway and its stairs at (x, z). */
  floorsAt(x: number, z: number): number[];
}

export function buildLakeWalk(ctx: BuildCtx): LakeWalk {
  const { root, bulbs, solid } = ctx;
  const { width, deckY } = LAKE_WALK;
  const half = width / 2;
  const white = mat(STAFF_WHITE);
  const trim = mat('#e4dccb');
  const iron = mat('#e9e4d8', { metalness: 0.2, roughness: 0.5 });
  const parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const put = (m: THREE.Material, g: THREE.BufferGeometry, mx: THREE.Matrix4) => {
    g = g.index ? g.toNonIndexed() : g;
    g.applyMatrix4(mx);
    (parts.get(m) ?? parts.set(m, []).get(m)!).push(g);
  };
  const boxAt = (m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number, ry: number) => {
    put(m, new THREE.BoxGeometry(w, h, d), new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1, 1, 1)));
  };

  // Chute lanes the piers must keep clear of on the south leg
  const laneEdge = Math.max(...CHUTES.laneX.map(Math.abs)) + CHUTES.laneW / 2 + 1;
  const total = loopPoint(0).total;
  const step = 3;
  const BAY = 13;
  const archGeo = spandrelGeo(BAY, deckY - 1.2);
  // Over the foot of the Chutes the walk becomes a proper bridge: a solid
  // balustrade between pedestals, as in the 1905 photograph "Shooting the
  // Chutes" and the souvenir plate "Chutes and Bridge".
  const balEdge = laneEdge + 5;
  const lampGlobe = mat('#f3f0e6', { roughness: 0.2 });
  const lionMat = mat(STAFF_WHITE, { roughness: 0.83 });
  lionMat.userData.sculpt = true;
  {
    const zc = loopPoint(0).z;
    for (const side of [-1, 1]) {
      const z = zc + side * (half - 0.5);
      ctx.balusters.run(ctx.root, white, LAGOON.x - balEdge, z, LAGOON.x + balEdge, z, deckY, 1.3);
      boxAt(white, 2 * balEdge, 0.6, 1.4, LAGOON.x, deckY + 0.3, z, 0);
      // a carved cartouche set in the balustrade over the middle of the slides,
      // scrolls either side of an oval shield (LoC 4a12421, 1904 Coney Island
      // souvenir view of the Chutes)
      {
        const n = side < 0 ? -1 : 1;
        const cart = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), lionMat);
        cart.scale.set(1.6, 1.3, 0.45);
        cart.position.set(LAGOON.x, deckY + 2.4, z + n * 0.75);
        ctx.root.add(cart);
        for (const sx of [-1, 1]) {
          const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.32, 6, 12, Math.PI * 1.4), lionMat);
          scroll.position.set(LAGOON.x + sx * 2.5, deckY + 2.2, z + n * 0.7);
          scroll.rotation.z = sx > 0 ? -0.6 : Math.PI - 0.8;
          ctx.root.add(scroll);
          const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.6, 6), lionMat);
          leaf.position.set(LAGOON.x + sx * 4.4, deckY + 2.0, z + n * 0.7);
          leaf.rotation.z = sx * Math.PI / 2;
          ctx.root.add(leaf);
        }
      }
      // Tall columns carrying globe lamps stand where the great arch meets
      // the side spans (Detroit print "Shooting the Chutes", H. C. White
      // stereograph 1s07295), like those on the Tower Walk.
      for (const px of [-balEdge, balEdge]) {
        const cx = LAGOON.x + px;
        boxAt(white, 3.2, 5.5, 3.2, cx, deckY + 2.75, z, 0);
        boxAt(trim, 3.7, 0.6, 3.7, cx, deckY + 5.8, z, 0);
        put(trim, new THREE.CylinderGeometry(1.25, 1.35, 0.7, 14), new THREE.Matrix4().makeTranslation(cx, deckY + 6.45, z));
        put(white, new THREE.CylinderGeometry(0.85, 1.0, 17, 14), new THREE.Matrix4().makeTranslation(cx, deckY + 6.8 + 8.5, z));
        put(trim, new THREE.CylinderGeometry(1.25, 0.88, 2.2, 14), new THREE.Matrix4().makeTranslation(cx, deckY + 24.9, z));
        boxAt(trim, 2.8, 0.5, 2.8, cx, deckY + 26.25, z, 0);
        put(trim, new THREE.CylinderGeometry(1.2, 0.7, 1.2, 12), new THREE.Matrix4().makeTranslation(cx, deckY + 27.1, z));
        put(lampGlobe, new THREE.SphereGeometry(1.7, 16, 12), new THREE.Matrix4().makeTranslation(cx, deckY + 29.2, z));
        bulbs.add(cx, deckY + 29.2, z);
        solid(cx, z, 3.2, 3.2, deckY, deckY + 30);
      }
      // Staff lions rearing on great balls at the ends of the bridge, with
      // shields (LoC 4a12421), and the stone balustrade carried out to them
      for (const sx of [-1, 1]) {
        const lx = LAGOON.x + sx * balEdge * 1.45;
        const from = LAGOON.x + sx * (balEdge + 1.6);
        ctx.balusters.run(ctx.root, white, Math.min(from, lx - sx * 1.6), z, Math.max(from, lx - sx * 1.6), z, deckY, 1.3);
        boxAt(white, 3.0, 4.2, 3.0, lx, deckY + 2.1, z, 0);
        boxAt(trim, 3.5, 0.5, 3.5, lx, deckY + 4.45, z, 0);
        put(white, new THREE.SphereGeometry(1.6, 18, 12), new THREE.Matrix4().makeTranslation(lx, deckY + 6.2, z));
        const lion = new THREE.Mesh(lionGeometry(), lionMat);
        lion.position.set(lx, deckY + 7.55, z);
        lion.rotation.y = side < 0 ? Math.PI : 0;
        lion.scale.setScalar(0.95);
        lion.castShadow = lion.receiveShadow = true;
        ctx.root.add(lion);
        solid(lx, z, 3, 3, deckY, deckY + 14);
      }
    }
  }
  // The railing opens where each stair arrives at the deck.
  const stairList = stairs();
  const atStairHead = (x: number, z: number, pad = 0) => stairList.some((st) => Math.hypot(x - st.x, z - st.z) < st.w / 2 + pad);
  for (let s = 0; s < total; s += step) {
    const a = loopPoint(s), b = loopPoint(s + step);
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const ry = -Math.atan2(b.z - a.z, b.x - a.x);
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
    const nx = (a.nx + b.nx) / 2, nz = (a.nz + b.nz) / 2;
    // Deck slab and the fascia bands at both edges
    boxAt(white, len + 0.15, 1.2, width, mx, deckY - 0.6, mz, ry);
    for (const side of [-1, 1]) {
      const ox = mx + nx * side * (half - 0.2), oz = mz + nz * side * (half - 0.2);
      boxAt(trim, len + 0.15, 1.6, 0.6, ox, deckY - 1.8, oz, ry);
      if (a.south && b.south && Math.abs(mx - LAGOON.x) < balEdge) continue; // the stone balustrade over the Chutes
      if (atStairHead(ox, oz, 1.4)) continue;
      // Pipe railing: top and middle rails
      boxAt(iron, len + 0.15, 0.25, 0.25, ox, deckY + 3.4, oz, ry);
      boxAt(iron, len + 0.15, 0.2, 0.2, ox, deckY + 1.8, oz, ry);
    }
  }
  // Piers and arches, every BAY feet
  for (let s = BAY / 2; s < total; s += BAY) {
    const p = loopPoint(s);
    const overChutes = p.south && Math.abs(p.x - LAGOON.x) < laneEdge;
    const centerPier = p.south && Math.abs(p.x - LAGOON.x) < BAY / 2;
    const ry = Math.atan2(p.nx, p.nz);
    if (!overChutes || centerPier) {
      boxAt(white, centerPier ? 4 : 2, deckY - 1.2, width - 0.6, centerPier ? LAGOON.x : p.x, (deckY - 1.2) / 2, p.z, ry);
      if (!overChutes || centerPier) solid(centerPier ? LAGOON.x : p.x, p.z, 2.5, 2.5, 0, deckY - 1.2);
    }
    if (overChutes) continue;
    // Arched spandrels on both faces of the next bay
    const q = loopPoint(s + BAY / 2);
    if (q.south && Math.abs(q.x - LAGOON.x) < laneEdge) continue;
    const qry = -Math.atan2(loopPoint(s + BAY).z - p.z, loopPoint(s + BAY).x - p.x);
    for (const side of [-1, 1]) {
      const m4 = new THREE.Matrix4().compose(
        new THREE.Vector3(q.x + q.nx * side * (half - 0.4), 0, q.z + q.nz * side * (half - 0.4)),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), qry),
        new THREE.Vector3(1, 1, 1),
      );
      put(white, archGeo.clone(), m4);
    }
  }
  // Over the Chutes one great flat arch spans the foot of the slides, its
  // crown just under the deck (Detroit print "Shooting the Chutes")
  {
    const zc = loopPoint(0).z;
    for (const side of [-1, 1]) {
      put(white, greatArchGeo(balEdge, balEdge - 2, deckY - 1.2), new THREE.Matrix4().makeTranslation(LAGOON.x, 0, zc + side * (half - 0.4)));
    }
  }
  // Posts and globe lamps
  const globe = mat('#f3f0e6', { roughness: 0.2 });
  for (let s = 0; s < total; s += 8) {
    const p = loopPoint(s);
    if (p.south && Math.abs(p.x - LAGOON.x) < balEdge) continue; // the balustrade has its own pedestals
    for (const side of [-1, 1]) {
      const x = p.x + p.nx * side * (half - 0.2), z = p.z + p.nz * side * (half - 0.2);
      if (atStairHead(x, z, 1.4)) continue;
      put(iron, new THREE.CylinderGeometry(0.15, 0.15, 3.5, 5), new THREE.Matrix4().makeTranslation(x, deckY + 1.75, z));
    }
  }
  for (let s = 16; s < total; s += 32) {
    const p = loopPoint(s);
    if (p.south && Math.abs(p.x - LAGOON.x) < laneEdge) continue;
    const x = p.x - p.nx * (half - 0.2), z = p.z - p.nz * (half - 0.2);
    put(white, new THREE.CylinderGeometry(0.45, 0.6, 9, 8), new THREE.Matrix4().makeTranslation(x, deckY + 4.5, z));
    put(trim, new THREE.CylinderGeometry(0.8, 0.8, 0.6, 8), new THREE.Matrix4().makeTranslation(x, deckY + 9.2, z));
    put(globe, new THREE.SphereGeometry(1.3, 14, 10), new THREE.Matrix4().makeTranslation(x, deckY + 10.7, z));
    bulbs.add(x, deckY + 10.7, z);
  }
  // Bulbs along both railings
  for (let s = 0; s < total; s += 3) {
    const p = loopPoint(s);
    for (const side of [-1, 1]) if (!atStairHead(p.x + p.nx * side * half, p.z + p.nz * side * half, 1)) bulbs.add(p.x + p.nx * side * half, deckY + 3.7, p.z + p.nz * side * half);
  }

  // Stairs up from the track
  for (const st of stairs()) {
    const n = Math.round(deckY / 0.6);
    const tread = st.run / n;
    const ry = st.dx !== 0 ? Math.PI / 2 : 0;
    for (let k = 0; k < n; k++) {
      const h = deckY - (k + 1) * 0.6 + 0.6;
      const d = st.dx * (k + 0.5) * tread, e = st.dz * (k + 0.5) * tread;
      boxAt(white, st.w, h, tread + 0.05, st.x + d, h / 2, st.z + e, ry);
    }
    // Handrails on both sides, carried on posts that stand on the treads, with
    // a newel at the foot and where the rail meets the deck railing at the head.
    const surface = (u: number) => (u >= st.run ? 0 : deckY - Math.floor(u / tread) * 0.6);
    for (const side of [-1, 1]) {
      const ox = st.dz !== 0 ? side * (st.w / 2 - 0.2) : 0, oz = st.dx !== 0 ? side * (st.w / 2 - 0.2) : 0;
      for (const rh of [3.4, 1.8]) {
        const a = new THREE.Vector3(st.x + ox, deckY + rh, st.z + oz);
        const b = new THREE.Vector3(st.x + ox + st.dx * st.run, rh, st.z + oz + st.dz * st.run);
        const g = new THREE.BoxGeometry(rh > 2 ? 0.28 : 0.2, rh > 2 ? 0.28 : 0.2, a.distanceTo(b) + 0.2);
        const m4 = new THREE.Matrix4().lookAt(a, b, new THREE.Vector3(0, 1, 0)).setPosition(a.clone().add(b).multiplyScalar(0.5));
        put(iron, g, m4);
        if (rh > 2) bulbs.line(a, b, 3);
      }
      const nPosts = Math.max(2, Math.round(st.run / 4));
      for (let k = 0; k <= nPosts; k++) {
        const u = (k / nPosts) * st.run;
        const railY = deckY + 3.4 - (u / st.run) * deckY;
        const footY = k === nPosts ? 0 : surface(Math.min(u + 0.01, st.run - 0.01));
        const newel = k === 0 || k === nPosts;
        const h = railY - footY + (newel ? 0.6 : 0);
        const r = newel ? 0.32 : 0.15;
        put(iron, new THREE.CylinderGeometry(r, r, h, 6), new THREE.Matrix4().makeTranslation(st.x + ox + st.dx * u, footY + h / 2, st.z + oz + st.dz * u));
        if (newel) put(trim, new THREE.SphereGeometry(0.45, 8, 6), new THREE.Matrix4().makeTranslation(st.x + ox + st.dx * u, footY + h + 0.2, st.z + oz + st.dz * u));
      }
    }
  }

  for (const [m, geos] of parts) {
    const clean = geos.map((g) => {
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      return g;
    });
    const merged = mergeGeometries(clean, false);
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, m);
    mesh.castShadow = mesh.receiveShadow = true;
    root.add(mesh);
  }

  const st = stairs();
  return {
    floorsAt(x: number, z: number) {
      const out: number[] = [];
      if (Math.abs(loopDist(x, z)) <= half - 0.6) out.push(deckY);
      for (const s of st) {
        // Distance along the stair from its top, and across it
        const along = (x - s.x) * s.dx + (z - s.z) * s.dz;
        const across = Math.abs((x - s.x) * s.dz - (z - s.z) * s.dx);
        if (along >= -0.5 && along <= s.run && across <= s.w / 2 - 0.4) out.push(deckY * (1 - Math.max(0, along) / s.run));
      }
      return out;
    },
  };
}

/** A wall panel BAY long under the deck with a segmental arch cut out, centered on x = 0. */
function spandrelGeo(bay: number, h: number) {
  const s = new THREE.Shape();
  s.moveTo(-bay / 2, 0);
  s.lineTo(-bay / 2 + 1, 0);
  // Arch opening: springs at 55% of the height, rises to 85%
  const spring = h * 0.55, crown = h * 0.85, half = bay / 2 - 1;
  s.lineTo(-half, spring);
  const n = 10;
  const r = (half * half + (crown - spring) ** 2) / (2 * (crown - spring));
  const cy = crown - r;
  const a0 = Math.atan2(spring - cy, -half), a1 = Math.atan2(spring - cy, half);
  for (let i = 1; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    s.lineTo(Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  s.lineTo(half, spring);
  s.lineTo(half, 0);
  s.lineTo(bay / 2, 0);
  s.lineTo(bay / 2, h);
  s.lineTo(-bay / 2, h);
  s.lineTo(-bay / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: false });
  g.translate(0, 0, -0.4);
  return g;
}

/** A shallow-arched girder face `len` long and `depth` deep, hanging below y = 0. */
/**
 * The face of the great arch over the Chutes: a slab `halfLen` each side of
 * centre and `h` tall, with a flattened arch opening `span` each side, its
 * crown 2 ft under the top, springing from below the water.
 */
function greatArchGeo(halfLen: number, span: number, h: number) {
  const s = new THREE.Shape();
  const rise = h - 2 + 1;
  s.moveTo(-halfLen, -1);
  s.lineTo(-span, -1);
  const n = 24;
  for (let i = 1; i < n; i++) {
    const x = -span + (2 * span * i) / n;
    s.lineTo(x, -1 + rise * Math.pow(Math.max(0, 1 - (x / span) ** 2), 0.35));
  }
  s.lineTo(span, -1);
  s.lineTo(halfLen, -1);
  s.lineTo(halfLen, h);
  s.lineTo(-halfLen, h);
  s.lineTo(-halfLen, -1);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: false, curveSegments: 1 });
  g.translate(0, 0, -0.4);
  return g;
}
