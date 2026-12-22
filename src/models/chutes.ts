import * as THREE from 'three';
import { ridersMesh, type Seat } from '../look/crowd';
import { BuildCtx, box, labelSprite, mat } from '../kit';
import { CHUTES, GOLD, LAGOON, LAKE_WALK, STAFF_WHITE } from '../siteplan';
import { eye, registerRide } from '../rides';

// The double Shoot-the-Chutes.
//
// Read from "Shooting the chutes, Dreamland" (1905), "Dreamland from the
// chutes" (Detroit Publishing, c.1905) and the general views of the lake:
// two side-by-side slides on a tall timber trestle run from a station out
// over the beach (96 ft up) down into the south end of the lake, flattening
// in a short dip so the flat-bottomed boats skip across the water toward the
// tower. Between the slides a cable incline hauls the empty boats back up.
// The station is a white staff pavilion with an arched mouth for each slide,
// a central tower with a cupola and flags, and the name across the front.
// Boats are 20-passenger scows with an upturned bow; a boatman stands at the
// stern to steer.

const LANE_OUTER = 23; // outer edge of each slide, ft from the centerline
const LANE_INNER = 5;
const DECK = 1.5; // thickness of the slide floor
const DIP = 0.14; // fraction of the run spent curving out at the bottom

/** z where the slide meets the water: just inside the south end of the lake. */
const zFoot = () => Math.min(CHUTES.z0, LAGOON.z + LAGOON.d / 2) - 6;

/** Height of the slide floor at z. Straight incline, easing to level at the foot. */
export function chuteY(z: number) {
  const zb = zFoot();
  const u = THREE.MathUtils.clamp((z - zb) / (CHUTES.z1 - zb), 0, 1);
  const f = u < DIP ? (u * u) / (2 * DIP) : u - DIP / 2;
  return 1 + (CHUTES.top - 1) * (f / (1 - DIP / 2));
}

/** Timber members gathered into one instanced mesh. */
class Beams {
  private mats: THREE.Matrix4[] = [];
  private q = new THREE.Quaternion();
  private up = new THREE.Vector3(0, 1, 0);
  add(a: THREE.Vector3, b: THREE.Vector3, t = 1.2) {
    const d = b.clone().sub(a);
    const len = d.length();
    if (len < 0.01) return;
    this.q.setFromUnitVectors(this.up, d.normalize());
    const m = new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), this.q.clone(), new THREE.Vector3(t, len, t));
    this.mats.push(m);
  }
  build(material: THREE.Material) {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, this.mats.length);
    this.mats.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/**
 * A strip following the slide profile, `width` wide starting at x0, from the
 * foot to the top. `y0`/`y1` are offsets below/above the floor line.
 */
function profileStrip(x0: number, width: number, y0: number, y1: number, m: THREE.Material, zStart = zFoot() - 2) {
  const pts: [number, number][] = [];
  const n = 60;
  for (let i = 0; i <= n; i++) {
    const z = zStart + ((CHUTES.z1 - zStart) * i) / n;
    pts.push([z, chuteY(z)]);
  }
  const s = new THREE.Shape();
  // Shape x is -z so that, turned by +90 degrees about y, it runs along world z.
  pts.forEach(([z, y], i) => (i ? s.lineTo(-z, y + y1) : s.moveTo(-z, y + y1)));
  for (let i = pts.length - 1; i >= 0; i--) s.lineTo(-pts[i][0], pts[i][1] + y0);
  const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: false }), m);
  mesh.rotation.y = Math.PI / 2;
  mesh.position.x = x0;
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export interface Chutes {
  label: THREE.Sprite;
  update(dt: number): void;
}

export function buildChutes(ctx: BuildCtx): Chutes {
  const { root, bulbs, balusters, solid } = ctx;
  const { z1, top, laneX, laneW } = CHUTES;
  const zb = zFoot();
  const white = mat(STAFF_WHITE);
  const trim = mat('#e6dfcf');
  const gold = mat(GOLD, { metalness: 0.7, roughness: 0.35 });
  const timber = mat('#b7a888', { roughness: 0.95 });
  const slideWood = waterSheetMat(); // the photographs show the slides running white with water
  const iron = mat('#3b3a37', { metalness: 0.6, roughness: 0.4 });
  const dark = mat('#2c2a27', { roughness: 0.7 });

  // --- The two slides ---------------------------------------------------------
  for (const lx of laneX) {
    const x0 = lx - laneW / 2;
    root.add(profileStrip(x0, laneW, -DECK, 0, slideWood));
    // Sideboards, painted white, and two iron runners for the boats' keels
    for (const s of [-1, 1]) {
      const ex = lx + (s * laneW) / 2;
      root.add(profileStrip(ex - 0.5, 1, -DECK, 3.2, white));
      bulbs.line({ x: ex, y: chuteY(zb + 30) + 3.6, z: zb + 30 }, { x: ex, y: top + 3.6, z: z1 }, 3);
    }
    for (const rx of [-3, 3]) root.add(profileStrip(lx + rx - 0.25, 0.5, 0, 0.35, iron));
  }

  // --- Boat-return incline between the slides --------------------------------
  // A narrow ramp with a center cable; the hauled boats ride it at a steady pitch.
  // Starts south of the lake walkway, which bridges the slides at the water's edge
  const haulZ0 = zb + 32;
  const haulY = (z: number) => 3 + ((z - haulZ0) / (z1 - haulZ0)) * (top - 3);
  {
    const len = Math.hypot(z1 - haulZ0, top - 3);
    const pitch = Math.atan2(top - 3, z1 - haulZ0);
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(7, 1, len), timber);
    ramp.position.set(0, (haulY(haulZ0) + haulY(z1)) / 2 - 0.5, (haulZ0 + z1) / 2);
    ramp.rotation.x = -pitch;
    ramp.castShadow = ramp.receiveShadow = true;
    root.add(ramp);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, len, 4), iron);
    cable.rotation.x = Math.PI / 2 - pitch;
    cable.position.set(0, (haulY(haulZ0) + haulY(z1)) / 2 + 0.4, (haulZ0 + z1) / 2);
    root.add(cable);
    // Foot of the incline: a small landing stage in the water
    root.add(box(12, 2.5, 16, timber, 0, 0, haulZ0 - 4));
  }

  // --- Timber trestle -------------------------------------------------------
  const beams = new Beams();
  const xs = [-LANE_OUTER, -LANE_INNER, LANE_INNER, LANE_OUTER];
  const BENT = 16;
  let prev: { z: number; levels: number[] } | null = null;
  for (let z = zb + 24; z <= z1 + 0.1; z += BENT) {
    const yTop = chuteY(z) - DECK;
    const splay = (yTop + 2) * 0.1; // outer posts lean out, wider at the foot
    const base = -2;
    const foot = (x: number) => (Math.abs(x) === LANE_OUTER ? Math.sign(x) * (LANE_OUTER + splay) : x);
    for (const x of xs) beams.add(v(foot(x), base, z), v(x, yTop, z), 1.4);
    // Cap beam under the slides
    beams.add(v(-LANE_OUTER - 1, yTop - 0.6, z), v(LANE_OUTER + 1, yTop - 0.6, z), 1.2);
    // Horizontal ties and X bracing every 18 ft
    const levels: number[] = [];
    for (let y = base + 2; y < yTop - 6; y += 18) levels.push(y);
    levels.push(yTop - 0.6);
    const xAt = (x: number, y: number) => {
      const fx = foot(x);
      return fx + (x - fx) * ((y - base) / (yTop - base));
    };
    for (let i = 0; i < levels.length; i++) {
      const y = levels[i];
      beams.add(v(xAt(-LANE_OUTER, y), y, z), v(xAt(LANE_OUTER, y), y, z), 0.9);
      if (i + 1 < levels.length) {
        const y2 = levels[i + 1];
        for (const [a, b] of [[-LANE_OUTER, -LANE_INNER], [LANE_INNER, LANE_OUTER]]) {
          beams.add(v(xAt(a, y), y, z), v(xAt(b, y2), y2, z), 0.7);
          beams.add(v(xAt(b, y), y, z), v(xAt(a, y2), y2, z), 0.7);
        }
      }
    }
    // Longitudinal girts and diagonals tying this bent to the last one
    if (prev) {
      const p = prev;
      for (const x of [-LANE_OUTER, LANE_OUTER]) {
        for (let i = 0; i < Math.min(levels.length, p.levels.length) - 1; i++) {
          const y = levels[i];
          beams.add(v(x + Math.sign(x) * 0.5, y, p.z), v(x + Math.sign(x) * 0.5, y, z), 0.8);
          if (i % 2 === 0) beams.add(v(x + Math.sign(x) * 0.6, y, p.z), v(x + Math.sign(x) * 0.6, levels[i + 1], z), 0.6);
        }
      }
    }
    for (const x of xs) solid(foot(x), z, 1.6, 1.6, 0, yTop);
    prev = { z, levels };
  }

  // --- Station at the top ---------------------------------------------------
  // Footprint matches the walkable top floor in world.ts: |x| <= 40, z1-5 .. z1+35.
  const sz0 = z1 - 5, sz1 = z1 + 35, sw = 80, sh = 30;
  const szc = (sz0 + sz1) / 2;
  // Platform deck and the trestle under it
  root.add(box(sw, 2, sz1 - sz0, timber, 0, top - 2, szc));
  for (const x of [-38, -20, -LANE_INNER, LANE_INNER, 20, 38]) {
    for (const z of [sz0 + 2, szc, sz1 - 2]) {
      beams.add(v(x * 1.08, -2, z), v(x, top - 2, z), 1.6);
    }
  }
  for (const z of [sz0 + 2, szc, sz1 - 2]) {
    for (let y = 16; y < top - 4; y += 20) beams.add(v(-41, y, z), v(41, y, z), 1);
  }
  for (let y = 16; y < top - 4; y += 20) {
    for (const x of [-41, 41]) beams.add(v(x, y, sz0 + 2), v(x, y, sz1 - 2), 1);
  }

  // The station, as the 1905 photograph "Shooting the Chutes" (LoC 4a12421)
  // and the souvenir plate "Chutes and Bridge" show it: not a closed house but
  // an open pavilion over the heads of the slides, a flat roof with a deep
  // fascia on slender posts, a tall obelisk with a ball rising from the middle
  // of the roof, and beside it a tall iron lattice mast.
  const ph = 13, roofY = top + ph;
  const post = new THREE.CylinderGeometry(0.45, 0.55, ph, 10);
  for (let x = -sw / 2 + 2; x <= sw / 2 - 2 + 0.01; x += (sw - 4) / 6) {
    for (const z of [sz0 + 1, szc, sz1 - 1]) {
      const pm = new THREE.Mesh(post, white);
      pm.position.set(x, top + ph / 2, z);
      pm.castShadow = true;
      root.add(pm);
      // brackets under the roof
      root.add(box(0.5, 1.6, 3, trim, x, roofY - 1.6, z));
    }
  }
  // roof slab, a deep panelled fascia all round and a low cresting
  root.add(box(sw + 4, 1, sz1 - sz0 + 4, white, 0, roofY, szc));
  for (const [dx, dz, w, d] of [[0, sz0 - 2, sw + 4.4, 0.6], [0, sz1 + 2, sw + 4.4, 0.6], [-sw / 2 - 2, szc, 0.6, sz1 - sz0 + 4.4], [sw / 2 + 2, szc, 0.6, sz1 - sz0 + 4.4]] as const) {
    root.add(box(w, 3.2, d, trim, dx, roofY - 2.2, dz));
    root.add(box(w + (d < 1 && w > 1 ? 0.6 : 0.4), 0.5, d + 0.4, white, dx, roofY + 1, dz));
  }
  bulbs.rect(0, szc, sw + 5, sz1 - sz0 + 5, roofY - 2.4, 1.6);
  bulbs.rect(0, szc, sw + 5, sz1 - sz0 + 5, roofY + 1.6, 1.6);
  // a low railing round the open platform's edge, with gaps at the slide heads
  for (const s2 of [-1, 1]) balusters.run(root, trim, s2 * (sw / 2 - 0.5), sz0 + 1, s2 * (sw / 2 - 0.5), sz1 - 1, top, 1.6);
  solid(-sw / 2 + 0.5, szc, 1, sz1 - sz0, top - 2, top + 4);
  solid(sw / 2 - 0.5, szc, 1, sz1 - sz0, top - 2, top + 4);
  solid(0, sz1 - 0.5, sw, 1, top - 2, top + 4);
  // SHOOT THE CHUTES on the fascia facing the lake
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(40, 2.8), new THREE.MeshStandardMaterial({ map: signTexture(), roughness: 0.6 }));
  sign.position.set(0, roofY - 0.6, sz0 - 2.35);
  sign.rotation.y = Math.PI;
  root.add(sign);

  // The obelisk on its pedestal in the middle of the roof
  const oy = roofY + 1;
  root.add(box(10, 3, 10, trim, 0, oy, szc));
  root.add(box(8, 6, 8, white, 0, oy + 3, szc));
  root.add(box(9, 1, 9, trim, 0, oy + 9, szc));
  {
    const shaftH = 34;
    const ob = new THREE.Mesh(new THREE.CylinderGeometry(2.1 * Math.SQRT2, 3.2 * Math.SQRT2, shaftH, 4, 1), white);
    ob.rotation.y = Math.PI / 4;
    ob.position.set(0, oy + 10 + shaftH / 2, szc);
    ob.castShadow = true;
    root.add(ob);
    root.add(box(5.2, 0.8, 5.2, trim, 0, oy + 10 + shaftH, szc));
    const ball = new THREE.Mesh(new THREE.SphereGeometry(2.6, 18, 12), white);
    ball.position.set(0, oy + 10 + shaftH + 3.2, szc);
    ball.castShadow = true;
    root.add(ball);
    for (const sx of [-1, 1]) for (const sz2 of [-1, 1]) {
      bulbs.line({ x: sx * 3.3, y: oy + 10.5, z: szc + sz2 * 3.3 }, { x: sx * 2.2, y: oy + 10 + shaftH, z: szc + sz2 * 2.2 }, 1.6);
    }
    bulbs.ring(0, szc, 2.8, oy + 10 + shaftH + 3.2, 1.2);
    root.add(flag(0, oy + 10 + shaftH + 6, szc, 0.7));
  }

  // The lattice mast east of the slides (left of them from the lake, LoC 4a12421): four iron legs laced with rungs and
  // diagonals, a little platform near the top and a flagstaff.
  {
    const mast = new Beams();
    const mx = LANE_OUTER + 8, mz = sz0 - 2, mw = 3.2, mTop = top + 78;
    const leg = (sx: number, sz2: number) => v(mx + sx * mw, 0, mz + sz2 * mw);
    // the legs stand on the pier deck below, like the trestle bents
    for (const [sx, sz2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) mast.add(leg(sx, sz2).setY(-2), v(mx + sx * mw * 0.75, mTop, mz + sz2 * mw * 0.75), 0.5);
    for (let y = 2; y < mTop; y += 4) {
      const k = 1 - 0.25 * ((y + 2) / (mTop + 2));
      const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sz2]) => v(mx + sx * mw * k, y, mz + sz2 * mw * k));
      for (let i = 0; i < 4; i++) {
        mast.add(c[i], c[(i + 1) % 4], 0.22);
        const up = c[(i + 1) % 4].clone().setY(y + 4);
        mast.add(c[i], up, 0.15);
      }
    }
    // a little lamp platform near the top, braced back to the legs, and a cap plate
    root.add(box(mw * 3, 0.6, mw * 3, iron, mx, mTop - 8, mz));
    for (const [sx, sz2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const kk = 1 - 0.25 * ((mTop - 14 + 2) / (mTop + 2));
      mast.add(v(mx + sx * mw * kk, mTop - 14, mz + sz2 * mw * kk), v(mx + sx * mw * 1.45, mTop - 7.7, mz + sz2 * mw * 1.45), 0.2);
    }
    root.add(box(mw * 1.8, 0.5, mw * 1.8, iron, mx, mTop, mz));
    root.add(mast.build(iron));
    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 14, 6), iron);
    staff.position.set(mx, mTop + 7.5, mz);
    root.add(staff);
    bulbs.line({ x: mx, y: top, z: mz - mw - 0.3 }, { x: mx, y: mTop, z: mz - mw * 0.75 - 0.3 }, 2);
  }

  // Switchback stairs up the west side of the station (for show; the walk uses the viewpoint)
  {
    const sx = -sw / 2 - 7;
    const flights = 8;
    const rise = top / flights;
    for (let i = 0; i < flights; i++) {
      const y0 = i * rise;
      const dir = i % 2 ? 1 : -1;
      const len = Math.hypot(rise, 26);
      const flight = new THREE.Mesh(new THREE.BoxGeometry(6, 1, len), timber);
      flight.position.set(sx, y0 + rise / 2, szc);
      flight.rotation.x = dir * Math.atan2(rise, 26);
      root.add(flight);
      root.add(box(8, 1, 6, timber, sx, y0 + rise - 1, szc + dir * 15));
      bulbs.line({ x: sx - 3.4, y: y0 + 3.5, z: szc - dir * 13 }, { x: sx - 3.4, y: y0 + rise + 3.5, z: szc + dir * 13 }, 3);
    }
    for (const z of [szc - 15, szc + 15]) for (const dx of [-4, 4]) beams.add(v(sx + dx, -2, z), v(sx + dx, top, z), 1.2);
    solid(sx, szc, 9, 36, 0, top);
  }

  root.add(beams.build(timber));

  // --- Boats ----------------------------------------------------------------
  const boats = [makeBoat(0), makeBoat(1)];
  // Moving parts are kept out of the static batching pass in look/batch.ts
  for (const b of boats) {
    b.group.userData.dynamic = true;
    root.add(b.group);
  }
  const splashes = boats.map(() => makeSplash());
  for (const s of splashes) {
    s.userData.dynamic = true;
    root.add(s);
  }

  const zLoad = z1 + 10;
  const zLip = z1 - 1;
  const zEnd = LAGOON.z - LAGOON.d / 2 + 70;
  const deckTop = (z: number) => chuteY(z) + 0.35;
  // Seconds in each stage of the cycle
  const S = { load: 6, roll: 2, slide: 6, skim: 8, rest: 3, tow: 14, haul: 12, shift: 2 };
  const cycle = Object.values(S).reduce((a, b) => a + b, 0);
  let t = 0;

  function place(i: number, time: number) {
    const boat = boats[i];
    const g = boat.group;
    const lx = laneX[i % laneX.length];
    let p = ((time % cycle) + cycle) % cycle;
    let x = lx, y = top, z = zLoad, pitch = 0, splash = -1, loaded = true;
    const stage = (d: number) => {
      if (p < d) return p / d;
      p -= d;
      return -1;
    };
    let u: number;
    if ((u = stage(S.load)) >= 0) {
      z = zLoad;
      y = top;
    } else if ((u = stage(S.roll)) >= 0) {
      z = zLoad + (zLip - zLoad) * u * u;
      y = top;
    } else if ((u = stage(S.slide)) >= 0) {
      // Accelerating down the slide
      const k = u * u * 0.85 + u * 0.15;
      z = zLip + (zb - zLip) * k;
      y = deckTop(z);
      const dz = 2;
      pitch = -Math.atan((chuteY(z + dz) - chuteY(z - dz)) / (2 * dz));
    } else if ((u = stage(S.skim)) >= 0) {
      // Skipping across the lake, losing speed
      const k = 1 - (1 - u) * (1 - u);
      z = zb + (zEnd - zb) * k;
      const hop = Math.abs(Math.sin(u * Math.PI * 4)) * 3.5 * (1 - u) ** 2;
      y = 0.4 + hop;
      pitch = Math.cos(u * Math.PI * 4) * 0.12 * (1 - u) ** 2;
      splash = u;
    } else if ((u = stage(S.rest)) >= 0) {
      z = zEnd;
      y = 0.4 + Math.sin(u * Math.PI * 2) * 0.15;
    } else if ((u = stage(S.tow)) >= 0) {
      // Towed back to the foot of the incline
      // Back along its own lane under the walkway, then across to the incline
      const k = u * u * (3 - 2 * u);
      loaded = false;
      x = lx * (k < 0.88 ? 1 : 1 - (k - 0.88) / 0.12);
      z = zEnd + (haulZ0 - zEnd) * Math.min(1, k / 0.88);
      y = 0.4;
    } else if ((u = stage(S.haul)) >= 0) {
      loaded = false;
      x = 0;
      z = haulZ0 + (z1 + 2 - haulZ0) * u;
      y = Math.min(top, haulY(z) + 0.5);
      pitch = -Math.atan2(top - 3, z1 - haulZ0);
    } else {
      u = Math.min(1, p / S.shift);
      loaded = false;
      x = lx * u;
      z = z1 + 2 + (zLoad - z1 - 2) * u;
      y = top;
    }
    g.position.set(x, y, z);
    g.rotation.x = pitch;
    boat.riders.visible = loaded;
    // Splash at the foot of the slide
    const s = splashes[i];
    s.visible = splash >= 0 && splash < 0.35;
    if (s.visible) {
      const k = splash / 0.35;
      s.position.set(x, 0, zb - 6 - k * 20);
      s.scale.set(1 + k * 1.5, (1 - k) * 1.2 + 0.2, 1 + k * 1.5);
      (s.material as THREE.MeshStandardMaterial).opacity = 0.75 * (1 - k);
    }
  }

  const label = labelSprite('Shoot-the-Chutes', '2 slides, 96 ft');
  label.position.set(0, top + 85, szc);
  root.add(label);

  // The visitor's boat is boat 0 (see src/rides.ts): a seat at the bow, ahead
  // of the front bench, and a clock offset that brings it to the loading stage.
  let off0 = 0;
  const seat = eye(boats[0].group, 0, 4.4, -8.2);
  const tripEnd = S.load + S.roll + S.slide + S.skim + S.rest;
  registerRide({
    id: 'chutes',
    name: 'Shoot-the-Chutes',
    note: 'Down the 96 ft slide and skipping across the lagoon.',
    board: [{ x: 0, y: top, z: szc, r: 45 }],
    stand: { x: laneX[0], y: top, z: zLoad + 14, yaw: 0 },
    exit: { x: LAGOON.w / 2 + LAKE_WALK.offset + 4, y: LAKE_WALK.deckY, z: zEnd, yaw: Math.PI / 2 },
    begin() { off0 = S.load - 2.5 - t; }, // the last moments of loading
    seat() {
      const p = (((t + off0) % cycle) + cycle) % cycle;
      return p < tripEnd ? seat : null;
    },
  });

  place(0, 0);
  place(1, cycle / 2);
  return {
    label,
    update(dt: number) {
      t += dt;
      place(0, t + off0);
      place(1, t + cycle / 2);
    },
  };
}

/**
 * The wet slide: a sheet of water running down planks, white and streaked
 * along the fall line, glossy. Texture u runs along the slide (in feet), v
 * across it, as the extruded profile strips lay them out.
 */
function waterSheetMat() {
  const W = 512, H = 256;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#9fa3a2';
  g.fillRect(0, 0, W, H);
  let seed = 9;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  // plank seams under the water
  g.fillStyle = 'rgba(70,64,56,0.35)';
  for (let y = 0; y < H; y += 21) g.fillRect(0, y, W, 2);
  // streaks of foam along the fall line
  for (let i = 0; i < 900; i++) {
    const y = rnd() * H, x = rnd() * W, len = 30 + rnd() * 220, w = 0.6 + rnd() * 2.6;
    g.fillStyle = `rgba(245,247,246,${0.08 + rnd() * 0.35})`;
    g.fillRect(x, y, len, w);
    g.fillRect(x - W, y, len, w);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / 40, 1 / 20);
  t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.18, metalness: 0.05, color: '#ffffff' });
}

function signTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 110;
  const g = c.getContext('2d')!;
  g.fillStyle = '#efe8d6';
  g.fillRect(0, 0, 1024, 110);
  g.strokeStyle = '#c9a23a';
  g.lineWidth = 8;
  g.strokeRect(6, 6, 1012, 98);
  g.fillStyle = '#3a2c1c';
  g.font = 'bold 72px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('SHOOT  THE  CHUTES', 512, 60, 960);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function flag(x: number, y: number, z: number, s = 1) {
  const f = new THREE.Mesh(
    new THREE.PlaneGeometry(8 * s, 5 * s, 4, 1),
    mat('#b8322c', { side: THREE.DoubleSide }),
  );
  const pos = f.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 0.8) * 0.5 * s);
  f.geometry.computeVertexNormals();
  f.position.set(x + 4 * s, y, z);
  return f;
}

/**
 * A 20-passenger chute boat, about 24 ft long and 7 ft wide, bow toward -z.
 * The group origin is at the middle of the keel.
 */
function makeBoat(seed: number) {
  const group = new THREE.Group();
  const hullMat = mat('#6d4a2c', { roughness: 0.6 });
  const stripe = mat('#efe6d2');
  const seatMat = mat('#8a6a44');
  const L = 24, W = 7, H = 2.6;
  // Side profile: flat bottom, bow sweeping up, square stern
  const s = new THREE.Shape();
  s.moveTo(L / 2, 0);
  s.lineTo(-L / 2 + 4, 0);
  s.quadraticCurveTo(-L / 2, 0.2, -L / 2 - 0.8, H + 1.6);
  s.lineTo(-L / 2 + 0.6, H + 1.6);
  s.lineTo(-L / 2 + 2, H);
  s.lineTo(L / 2, H);
  s.lineTo(L / 2, 0);
  for (const side of [-1, 1]) {
    const plank = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false }), hullMat);
    plank.rotation.y = Math.PI / 2; // shape x runs along -z
    plank.position.x = side * (W / 2) - (side > 0 ? 0.35 : 0);
    plank.castShadow = true;
    group.add(plank);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, L - 2), stripe);
    band.position.set(side * (W / 2 + 0.05), H - 0.3, 1);
    group.add(band);
  }
  group.add(box(W, 0.5, L - 3, hullMat, 0, 0, 1.5));
  group.add(box(W, H, 0.4, hullMat, 0, 0, L / 2 - 0.2));
  const bowPlate = new THREE.Mesh(new THREE.BoxGeometry(W, 0.4, 4.6), hullMat);
  bowPlate.position.set(0, 1.9, -L / 2 + 1.4);
  bowPlate.rotation.x = 0.75;
  group.add(bowPlate);
  // Benches
  for (let i = 0; i < 5; i++) group.add(box(W - 0.8, 0.4, 1.4, seatMat, 0, 1.3, -6 + i * 3.6));

  // Riders: four abreast on five benches, facing the bow; a boatman standing at the stern
  const seats: Seat[] = [];
  let r = seed * 7 + 3;
  const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 5; i++) {
    for (let j = 0; j < 4; j++) {
      if (rnd() < 0.12) continue;
      seats.push({ x: -2.4 + j * 1.6, y: 1.7, z: -6 + i * 3.6 + 0.2, ry: Math.PI, scale: 0.92 });
    }
  }
  const riders = ridersMesh(seats, seed);
  group.add(riders);
  const man = new THREE.Group();
  man.add(ridersMesh([{ x: 0, y: 0, z: 0, ry: Math.PI, standing: true, sex: 'man' }], seed + 101));
  const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 9, 5), mat('#8a6a44'));
  oar.position.set(0.6, 1.8, 2.6);
  oar.rotation.x = 1.1;
  man.add(oar);
  man.position.set(0, 0.5, L / 2 - 2);
  group.add(man);
  return { group, riders };
}

function makeSplash() {
  const m = new THREE.MeshStandardMaterial({ color: '#f4f8f8', transparent: true, opacity: 0.7, roughness: 0.3, depthWrite: false });
  const geo = new THREE.ConeGeometry(10, 8, 18, 1, true);
  geo.translate(0, 4, 0);
  const s = new THREE.Mesh(geo, m);
  s.visible = false;
  return s;
}
