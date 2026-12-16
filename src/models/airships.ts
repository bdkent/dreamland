import * as THREE from 'three';
import { ridersMesh } from '../look/crowd';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BuildCtx, mat } from '../kit';
import { AIRSHIP, STAFF_WHITE } from '../siteplan';
import { eye, registerRide } from '../rides';

// The Air Ships (Maxim's captive flying machines, 1905), read from the
// souvenir plate "The Air Ships" (p.56) and Staley's Views (1908) p.19:
//
//  - A round station raised on iron lattice posts over the café tables, its
//    rim a deck where the cars come to rest, glazed all round under a low
//    conical roof, with the ride's name on a board.
//  - Out of the roof a stout white drum, and on it a hub from which eight
//    lattice booms rise like the ribs of an umbrella opened upward, braced
//    by stays from a mast in the middle.
//  - From each boom tip a pair of cables down to a car: a cigar-shaped hull
//    with a propeller at the nose. As the booms turn, the cars swing out.

const R_ST = 26; // station radius
const DECK = 14; // deck height
const ROOF0 = 25, ROOF1 = 33;
const HUB = 47; // where the booms meet
const BOOM = 70, TILT = 0.6; // boom length, angle from vertical
const N = 8;
/** Cable paid out when flying, and the angle the cars swing out to. */
const CABLE = 40, FLY_SWING = 0.5;

/** A lattice boom from the origin along +y, `len` long: three chords and zigzag bracing. */
function boomGeo(len: number) {
  const parts: THREE.BufferGeometry[] = [];
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
    const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), 4, 1);
    g.applyMatrix4(new THREE.Matrix4().compose(
      a.clone().add(b).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()),
      new THREE.Vector3(1, 1, 1),
    ));
    parts.push(g.toNonIndexed());
  };
  const chord = (i: number, y: number) => {
    const w = 1.5 * (1 - (y / len) * 0.55);
    const a = (i / 3) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * w, y, Math.sin(a) * w);
  };
  for (let i = 0; i < 3; i++) rod(chord(i, 0), chord(i, len), 0.16);
  const step = 2.4;
  for (let y = 0; y < len - 0.1; y += step) {
    const y1 = Math.min(len, y + step);
    for (let i = 0; i < 3; i++) rod(chord(i, y), chord((i + 1) % 3, y1), 0.07);
  }
  return mergeGeometries(parts)!;
}

/** A car: a cigar hull along +x with a fin at the tail and a propeller at the nose. */
function carGeo() {
  const prof = [[0.01, -8], [0.9, -7.3], [1.8, -5], [2.3, -1.5], [2.3, 1.5], [2.0, 4.5], [1.3, 6.8], [0.5, 7.8], [0.01, 8]];
  const hull = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 18);
  hull.rotateZ(-Math.PI / 2); // nose to +x
  const parts: THREE.BufferGeometry[] = [hull.toNonIndexed()];
  const fin = new THREE.BoxGeometry(3, 3.4, 0.2);
  fin.translate(-7, 1.2, 0);
  parts.push(fin.toNonIndexed());
  const finH = new THREE.BoxGeometry(3, 0.2, 4);
  finH.translate(-7, 0, 0);
  parts.push(finH.toNonIndexed());
  // an open cockpit rail along the top
  const rail = new THREE.TorusGeometry(1.0, 0.1, 4, 16);
  rail.rotateX(Math.PI / 2);
  rail.scale(3.2, 1, 1);
  rail.translate(0, 2.5, 0);
  parts.push(rail.toNonIndexed());
  return mergeGeometries(parts.map((g) => { g.deleteAttribute('uv'); return g; }))!;
}

function propGeo() {
  const parts: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 4; k++) {
    const b = new THREE.BoxGeometry(0.15, 3.2, 0.5);
    b.translate(0, 1.6, 0);
    b.rotateX((k * Math.PI) / 2);
    parts.push(b.toNonIndexed());
  }
  return mergeGeometries(parts)!;
}

export function buildAirships(ctx: BuildCtx) {
  const { root, bulbs, solid } = ctx;
  const { x, z } = AIRSHIP;
  const white = mat(STAFF_WHITE);
  const trim = mat('#e4dccb');
  const iron = mat('#4a4844', { metalness: 0.5, roughness: 0.55 });
  const roofMat = mat('#6d6a62', { roughness: 0.8 });
  const glass = mat('#7f959b', { roughness: 0.1, metalness: 0.5, transparent: true, opacity: 0.7 });
  const hullMat = mat('#d9d4c6', { metalness: 0.3, roughness: 0.45 });

  // --- The station ---------------------------------------------------------
  const st = new THREE.Group();
  st.position.set(x, 0, z);
  root.add(st);
  // lattice posts, each a pair of uprights with zigzag bracing
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const px = Math.cos(a) * (R_ST - 4), pz = Math.sin(a) * (R_ST - 4);
    const post = new THREE.Group();
    post.position.set(px, 0, pz);
    post.rotation.y = -a + Math.PI / 2;
    for (const s of [-0.7, 0.7]) {
      const u = new THREE.Mesh(new THREE.BoxGeometry(0.35, DECK, 0.35), iron);
      u.position.set(s, DECK / 2, 0);
      post.add(u);
    }
    for (let y = 0; y < DECK - 1; y += 1.6) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 0.12), iron);
      d.position.set(0, y + 0.8, 0);
      d.rotation.z = ((y / 1.6) % 2 ? 1 : -1) * 0.72;
      post.add(d);
    }
    st.add(post);
    solid(x + px, z + pz, 2, 2, 0, DECK);
  }
  // deck, fascia, rail and the glazed pavilion with its conical roof
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(R_ST, R_ST, 1.2, 48), white);
  deck.position.y = DECK - 0.6;
  st.add(deck);
  const fascia = new THREE.Mesh(new THREE.CylinderGeometry(R_ST + 0.3, R_ST + 0.3, 1.6, 48, 1, true), trim);
  fascia.position.y = DECK - 0.9;
  st.add(fascia);
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 0.2), white);
    p.position.set(Math.cos(a) * (R_ST - 0.3), DECK + 1.5, Math.sin(a) * (R_ST - 0.3));
    st.add(p);
    bulbs.add(x + Math.cos(a) * (R_ST + 0.4), DECK - 0.9, z + Math.sin(a) * (R_ST + 0.4));
  }
  const rail = new THREE.Mesh(new THREE.TorusGeometry(R_ST - 0.3, 0.15, 4, 64), white);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = DECK + 3;
  st.add(rail);
  const RP = R_ST - 7; // pavilion
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(RP, RP, ROOF0 - DECK, 24, 1, true), glass);
  wall.position.y = (DECK + ROOF0) / 2;
  st.add(wall);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.5, ROOF0 - DECK, 0.5), white);
    m.position.set(Math.cos(a) * RP, (DECK + ROOF0) / 2, Math.sin(a) * RP);
    st.add(m);
  }
  for (const y of [DECK + 3.2, ROOF0 - 0.5]) {
    const band = new THREE.Mesh(new THREE.CylinderGeometry(RP + 0.3, RP + 0.3, 0.8, 24, 1, true), white);
    band.position.y = y;
    st.add(band);
  }
  const eaves = new THREE.Mesh(new THREE.CylinderGeometry(RP + 3, RP + 3, 1.6, 24), trim);
  eaves.position.y = ROOF0 + 0.8;
  st.add(eaves);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(RP + 3, ROOF1 - ROOF0, 24), roofMat);
  roof.position.y = ROOF0 + 1.6 + (ROOF1 - ROOF0) / 2;
  st.add(roof);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    bulbs.add(x + Math.cos(a) * (RP + 3.2), ROOF0 + 0.8, z + Math.sin(a) * (RP + 3.2));
  }
  // the name board over the deck, facing the tower walk (south)
  {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 96;
    const g = c.getContext('2d')!;
    g.fillStyle = '#2a2622'; g.fillRect(0, 0, 512, 96);
    g.fillStyle = '#efe6cf'; g.font = 'bold 60px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('AIR SHIPS', 256, 50);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const board = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.6), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }));
    board.position.set(0, ROOF0 + 3.1, RP + 2.4);
    board.rotation.x = -0.35;
    st.add(board);
  }
  // the white drum out of the roof
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.8, HUB - ROOF1 + 3, 20), white);
  drum.position.y = ROOF1 - 3 + (HUB - ROOF1 + 3) / 2;
  st.add(drum);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 4.4, 1.6, 20), trim);
  cap.position.y = HUB - 0.4;
  st.add(cap);
  solid(x, z, R_ST * 1.4, R_ST * 1.4, DECK - 1.2, HUB);

  // --- The turning top: hub, mast, booms, stays and cars -----------------------
  const rot = new THREE.Group();
  rot.position.set(x, HUB, z);
  rot.userData.dynamic = true;
  root.add(rot);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 4, 16), iron);
  hub.position.y = 2;
  rot.add(hub);
  const mastH = 56;
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.8, mastH, 8), iron);
  mast.position.y = mastH / 2;
  rot.add(mast);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mat('#c9a23a', { metalness: 0.7, roughness: 0.35 }));
  ball.position.y = mastH + 0.8;
  rot.add(ball);
  const bg = boomGeo(BOOM);
  const tipR = Math.sin(TILT) * BOOM + 2.5, tipY = Math.cos(TILT) * BOOM + 3;
  // Each car is winched down to rest on the rim of the station deck for
  // boarding (as in the souvenir plate), and hauled up as the booms turn, so
  // in flight it swings out about 60 ft from the mast at roughly 70 ft up,
  // well clear of the walks and the roofs round about.
  const cars: { car: THREE.Group; cables: THREE.Mesh[]; prop: THREE.Object3D }[] = [];
  const tipV = new THREE.Vector3(tipR, tipY, 0);
  const restPos = new THREE.Vector3(R_ST + 1.5, DECK + 2.6 - HUB, 0);
  const flyPos = new THREE.Vector3(tipR + Math.sin(FLY_SWING) * CABLE, tipY - Math.cos(FLY_SWING) * CABLE - 2.5, 0);
  const cg = carGeo(), pg = propGeo();
  const cableMat = mat('#2e2c29', { roughness: 0.6 });
  const cableGeo = new THREE.CylinderGeometry(0.06, 0.06, 1, 4).translate(0, 0.5, 0);
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const arm = new THREE.Group();
    arm.rotation.y = -a;
    rot.add(arm);
    const boom = new THREE.Mesh(bg, iron);
    boom.position.set(2.5, 3, 0);
    boom.rotation.z = -TILT;
    boom.castShadow = true;
    arm.add(boom);
    // a stay from the mast head to the boom tip
    const head = new THREE.Vector3(0, mastH - 4, 0), tip = new THREE.Vector3(tipR, tipY, 0);
    const stay = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, head.distanceTo(tip), 4), cableMat);
    stay.position.copy(head).add(tip).multiplyScalar(0.5);
    stay.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tip.clone().sub(head).normalize());
    arm.add(stay);
    // the car, hung from the boom tip on a pair of cables
    const car = new THREE.Group();
    car.position.copy(restPos);
    arm.add(car);
    const body = new THREE.Group();
    body.rotation.y = Math.PI / 2; // nose along the direction of travel
    car.add(body);
    const hull = new THREE.Mesh(cg, hullMat);
    hull.castShadow = true;
    body.add(hull);
    const prop = new THREE.Mesh(pg, iron);
    prop.position.set(8.3, 0, 0);
    body.add(prop);
    // passengers, two abreast in the open cockpit, facing the nose
    const well = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.4, 1.9), iron);
    well.position.set(0, 2.15, 0);
    body.add(well);
    // (car 0 keeps the front left place free for the visitor: see the ride below)
    body.add(ridersMesh([-1.5, 1.5].flatMap((px) => [-0.55, 0.55].map((pz) => ({ x: px, y: 2.0, z: pz, ry: Math.PI / 2, scale: 0.85 })))
      .filter((r) => i !== 0 || r.x < 0 || r.z > 0), i * 17 + 5));
    const cables = [-3.5, 3.5].map(() => {
      const c = new THREE.Mesh(cableGeo, cableMat);
      c.position.copy(tipV);
      arm.add(c);
      return c;
    });
    cars.push({ car, cables, prop });
    // bulbs up each boom (they turn with it, so they are small meshes, not the static bulb field)
  }
  const glow = new THREE.MeshBasicMaterial({ color: '#ffe6a8', toneMapped: false });
  const bulbGeo = new THREE.SphereGeometry(0.28, 6, 4);
  const bulbGeos: THREE.BufferGeometry[] = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    for (let t = 0.05; t <= 1.0; t += 0.06) {
      const r = 2.5 + Math.sin(TILT) * BOOM * t, y = 3 + Math.cos(TILT) * BOOM * t + 1.2;
      bulbGeos.push(bulbGeo.clone().translate(Math.cos(a) * r, y, Math.sin(a) * r));
    }
  }
  const boomBulbs = new THREE.Mesh(mergeGeometries(bulbGeos)!, glow);
  boomBulbs.visible = false;
  boomBulbs.userData.nightOnly = true;
  rot.add(boomBulbs);

  const up = new THREE.Vector3(0, 1, 0);
  const tmp = new THREE.Vector3();
  function placeCar(c: { car: THREE.Group; cables: THREE.Mesh[] }, k: number) {
    c.car.position.lerpVectors(restPos, flyPos, k);
    c.cables.forEach((cb, j) => {
      // each cable runs from the boom tip to a ring at the bow or stern of the car
      tmp.copy(c.car.position).add(new THREE.Vector3(0, 2.3, j ? 3.5 : -3.5)).sub(tipV);
      cb.scale.set(1, tmp.length(), 1);
      cb.quaternion.setFromUnitVectors(up, tmp.normalize());
    });
  }
  for (const c of cars) placeCar(c, 0);

  let t = 0;
  // The visitor rides car 0 (see src/rides.ts), in the front of the open cockpit on top of the hull.
  const seat = eye(cars[0].car, -0.55, 4.6, -1.5); // the free front place in the cockpit
  registerRide({
    id: 'airships',
    name: 'The Air Ships',
    note: 'Swinging out on the booms about 70 ft over the park.',
    board: [{ x, y: 0, z, r: R_ST + 16 }, { x, y: DECK, z, r: R_ST + 4 }],
    stand: { x: x + R_ST + 10, y: 0, z, yaw: Math.PI / 2 },
    exit: { x: x + R_ST + 10, y: 0, z: z + 6, yaw: Math.PI / 2 },
    begin() { t = 0; },
    seat: () => (t % 120 < 100 ? seat : null),
  });
  return {
    update(dt: number) {
      t += dt;
      // spin up, run, slow down and rest, on a two-minute cycle
      const cyc = t % 120;
      const speed = cyc < 15 ? cyc / 15 : cyc < 85 ? 1 : cyc < 100 ? 1 - (cyc - 85) / 15 : 0;
      rot.rotation.y += dt * 0.28 * speed;
      const k = speed * speed * (3 - 2 * speed);
      for (const c of cars) placeCar(c, k);
      for (const c of cars) c.prop.rotation.x += dt * 14 * speed;
    },
    setNight(n: boolean) {
      boomBulbs.visible = n;
    },
  };
}
