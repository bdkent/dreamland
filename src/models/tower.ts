import * as THREE from 'three';
import { BuildCtx, archRecess, box, cornice, eagle, labelSprite, mat, turret } from '../kit';
import { GOLD, STAFF_WHITE, TOWER } from '../siteplan';

// The Beacon Tower, after the Giralda in Seville.
//
// Read from the c.1905 Detroit Publishing photograph ("Dreamland Park, 1905"):
// a square shaft with heavy corner pilasters; a great round-arched portal at the
// foot; stacked pairs of tall arched windows up the middle of each face with
// spread eagles between the tiers; a balustraded balcony where the shaft ends;
// an arcaded belfry with corner turrets; smaller arcaded stages above; a lantern,
// gilded dome and an eagle on a ball at the top (375 ft).

export function buildTower(ctx: BuildCtx) {
  const { root, bulbs, balusters, solid } = ctx;
  const { x, z } = TOWER;
  const white = mat(STAFF_WHITE);
  const trim = mat('#e6dfcf');
  const gold = mat(GOLD, { metalness: 0.7, roughness: 0.35 });
  const dark = mat('#26282c', { roughness: 0.6 });
  const shadowy = mat('#8d8676');

  // Facing directions: [normal x, normal z, rotationY]. +z faces the lagoon.
  const faces: [number, number, number][] = [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]];
  /** Place an object on a face of a square of half-size `h`, offset `u` along the face, at height y. */
  const onFace = (o: THREE.Object3D, f: [number, number, number], h: number, u: number, y: number) => {
    const [nx, nz, ry] = f;
    o.position.set(x + nx * h + nz * u, y, z + nz * h - nx * u);
    o.rotation.y = ry;
    root.add(o);
    return o;
  };

  // --- Shaft, 0 to 200 ft ----------------------------------------------------
  const H = 200;
  root.add(box(46, H, 46, white, x, 0, z));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const px = x + sx * 21.5, pz = z + sz * 21.5;
    root.add(box(7, H, 7, trim, px, 0, pz));
    bulbs.line({ x: px + sx * 3.7, y: 2, z: pz + sz * 3.7 }, { x: px + sx * 3.7, y: H, z: pz + sz * 3.7 }, 1.6);
  }
  // Plinth and string courses
  root.add(box(52, 6, 52, trim, x, 0, z));
  for (const y of [36, 52, 200 - 3]) {
    root.add(cornice(50, 50, gold, x, y, z, 2));
    bulbs.rect(x, z, 52.6, 52.6, y + 3.2, 1.6);
  }

  for (const f of faces) {
    // Great portal at the foot
    const portal = archRecess(24, 30, 3, dark);
    onFace(portal, f, 23.05 - 3, 0, 6);
    const archivolt = new THREE.Mesh(new THREE.TorusGeometry(14, 1.6, 8, 24, Math.PI), gold);
    onFace(archivolt, f, 23.4, 0, 6 + 30 - 12);
    for (const s of [-1, 1]) {
      const jamb = box(3.2, 24, 2, trim, 0, 0, 0);
      onFace(jamb, f, 23.6, s * 13.6, 0);
    }
    const keystone = box(4, 6, 2.5, gold, 0, 0, 0);
    onFace(keystone, f, 23.8, 0, 6 + 30 - 2);
    for (let i = 0; i <= 18; i++) {
      const a = Math.PI - (i / 18) * Math.PI;
      const u = Math.cos(a) * 15.6, y = 24 + Math.sin(a) * 15.6;
      const [nx, nz] = f;
      bulbs.add(x + nx * 24.4 + nz * u, y, z + nz * 24.4 - nx * u);
    }

    // Stacked pairs of tall arched windows, with eagles between the tiers
    for (const [i, y] of [58, 96, 134, 168].entries()) {
      const wh = i === 3 ? 20 : 26;
      for (const s of [-1, 1]) {
        const surround = box(8.2, wh + 2, 1, trim, 0, 0, 0);
        onFace(surround, f, 23.5, s * 5.2, y - 1);
        onFace(archRecess(6, wh, 1.2, dark), f, 23.8 - 1.2, s * 5.2, y);
      }
      const sill = box(20, 1.2, 2, trim, 0, 0, 0);
      onFace(sill, f, 23.8, 0, y - 2);
      const [nx, nz] = f;
      bulbs.line({ x: x + nx * 24.6 - nz * 10, y: y - 0.8, z: z + nz * 24.6 + nx * 10 }, { x: x + nx * 24.6 + nz * 10, y: y - 0.8, z: z + nz * 24.6 - nx * 10 }, 1.4);
      if (i < 3) {
        for (const s of [-1, 1]) onFace(eagle(7, gold), f, 24.2, s * 13.5, y + wh + 6);
      }
    }
  }

  // --- Balcony at the top of the shaft ----------------------------------------
  root.add(box(58, 2, 58, trim, x, H, z));
  root.add(box(60, 1.2, 60, gold, x, H - 1.2, z));
  balusters.square(root, white, x, z, 56, H + 2);
  bulbs.rect(x, z, 56.4, 56.4, H + 5.6, 1.4);

  // --- Belfry, 202 to 258 ft --------------------------------------------------
  const B0 = H + 2, B1 = 258;
  root.add(box(38, B1 - B0, 38, white, x, B0, z));
  for (const f of faces) {
    for (const u of [-11, 0, 11]) onFace(archRecess(7, 30, 1.5, dark), f, 19 - 1.4, u, B0 + 10);
    for (const u of [-16.5, -5.5, 5.5, 16.5]) onFace(box(2, 34, 1.4, trim, 0, 0, 0), f, 19.2, u, B0 + 8);
    // Bulbs outline each arch
    const [nx, nz] = f;
    for (const u of [-11, 0, 11]) {
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI - (i / 10) * Math.PI;
        const uu = u + Math.cos(a) * 4.2, y = B0 + 10 + 26.5 + Math.sin(a) * 4.2;
        bulbs.add(x + nx * 19.6 + nz * uu, y, z + nz * 19.6 - nx * uu);
      }
    }
  }
  root.add(cornice(38, 38, gold, x, B1 - 3, z, 2.4));
  bulbs.corners(x, z, 39, 39, B0 + 1, B1, 1.5);
  // Corner turrets on the balcony
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const t = turret(6, B1 - B0 + 6, trim, gold);
    t.position.set(x + sx * 24, B0, z + sz * 24);
    root.add(t);
    bulbs.corners(x + sx * 24, z + sz * 24, 6.4, 6.4, B0 + 1, B1 + 6, 1.6);
  }

  // --- Observation deck at 260 ft, upper arcaded stage to 300 ft -------------
  root.add(box(46, 2, 46, trim, x, TOWER.deckY - 2, z));
  balusters.square(root, white, x, z, 44, TOWER.deckY);
  for (const [dx, dz, w, d] of [[0, -21.5, 44, 1], [0, 21.5, 44, 1], [-21.5, 0, 1, 44], [21.5, 0, 1, 44]]) {
    solid(x + dx, z + dz, w, d, TOWER.deckY - 2, TOWER.deckY + 4);
  }
  bulbs.rect(x, z, 44.5, 44.5, TOWER.deckY + 3.6, 1.4);
  const U0 = TOWER.deckY, U1 = 300;
  root.add(box(26, U1 - U0, 26, white, x, U0, z));
  for (const f of faces) {
    for (const u of [-6, 6]) onFace(archRecess(6, 24, 1.2, dark), f, 13 - 1.1, u, U0 + 6);
  }
  root.add(cornice(26, 26, gold, x, U1 - 3, z, 2));
  bulbs.corners(x, z, 27, 27, U0 + 1, U1, 1.5);
  bulbs.rect(x, z, 28.4, 28.4, U1, 1.4);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const t = turret(4, 30, trim, gold);
    t.position.set(x + sx * 15.5, U0, z + sz * 15.5);
    root.add(t);
  }
  solid(x, z, 26, 26, U0, 330);

  // --- Octagonal stage, 300 to 330 ft ------------------------------------------
  root.add(box(30, 1.6, 30, trim, x, U1, z));
  balusters.ring(root, white, x, z, 14.5, U1 + 1.6, 8);
  const oct = new THREE.Mesh(new THREE.CylinderGeometry(10, 10.5, 30, 8), white);
  oct.position.set(x, U1 + 15, z);
  oct.rotation.y = Math.PI / 8;
  oct.castShadow = true;
  root.add(oct);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = archRecess(4, 16, 1, dark);
    r.position.set(x + Math.sin(a) * 9.3, U1 + 7, z + Math.cos(a) * 9.3);
    r.rotation.y = a;
    root.add(r);
    bulbs.line({ x: x + Math.sin(a + 0.39) * 10.8, y: U1 + 2, z: z + Math.cos(a + 0.39) * 10.8 }, { x: x + Math.sin(a + 0.39) * 10.6, y: U1 + 30, z: z + Math.cos(a + 0.39) * 10.6 }, 1.5);
  }
  const octCap = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 11.5, 2, 8), gold);
  octCap.position.set(x, U1 + 30, z);
  octCap.rotation.y = Math.PI / 8;
  root.add(octCap);
  bulbs.ring(x, z, 11.8, U1 + 31, 1.4);

  // --- Lantern, gilded dome, ball and eagle -------------------------------------
  const L0 = 331;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 17, 8), white);
    col.position.set(x + Math.sin(a) * 7, L0 + 8.5, z + Math.cos(a) * 7);
    root.add(col);
  }
  const core = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 17, 12), shadowy);
  core.position.set(x, L0 + 8.5, z);
  root.add(core);
  const lCap = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, 1.6, 16), gold);
  lCap.position.set(x, L0 + 17.8, z);
  root.add(lCap);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(7.6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), gold);
  dome.position.set(x, L0 + 18.6, z);
  dome.scale.y = 1.25;
  root.add(dome);
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.4, 8, 8), gold);
  spire.position.set(x, 362, z);
  root.add(spire);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 10), gold);
  ball.position.set(x, 368, z);
  root.add(ball);
  const topEagle = eagle(9, gold);
  topEagle.position.set(x, 372.5, z);
  root.add(topEagle);
  bulbs.ring(x, z, 7.6, L0, 1.3);
  bulbs.ring(x, z, 8.4, L0 + 18, 1.3);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    for (let t = 0.1; t <= 1; t += 0.12) {
      const phi = t * (Math.PI / 2);
      bulbs.add(x + Math.cos(a) * Math.cos(phi) * 7.8, L0 + 18.6 + Math.sin(phi) * 9.6, z + Math.sin(a) * Math.cos(phi) * 7.8);
    }
  }

  // --- Statues on pedestals flanking the lagoon portal ------------------------
  for (const s of [-1, 1]) {
    const px = x + s * 18, pz = z + 31;
    root.add(box(7, 9, 7, trim, px, 0, pz));
    root.add(box(8, 1, 8, gold, px, 9, pz));
    const fig = figure(white);
    fig.position.set(px, 10, pz);
    fig.rotation.y = s * 0.3;
    root.add(fig);
    solid(px, pz, 7, 7, 0, 20);
  }

  solid(x, z, 52, 52, 0, B0);
  const lab = labelSprite('Beacon Tower', '375 ft');
  lab.position.set(x, 395, z);
  lab.scale.set(96, 24, 1);
  root.add(lab);
  return lab;
}

/** A draped standing figure about 9 ft tall. */
function figure(m: THREE.Material) {
  const g = new THREE.Group();
  const prof = [[0.01, 0], [1.6, 0], [1.4, 2.5], [1.0, 4.5], [1.15, 6], [0.9, 7], [0.4, 7.4], [0.01, 7.5]].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 12), m);
  body.castShadow = true;
  g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), m);
  head.position.y = 8;
  g.add(head);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 3.2, 6), m);
  arm.position.set(0.9, 8.2, 0.2);
  arm.rotation.z = -0.4;
  g.add(arm);
  return g;
}
