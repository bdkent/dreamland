import * as THREE from 'three';
import { BuildCtx, box, mat } from '../kit';
import type { Block } from '../siteplan';

// Hell Gate (1905-1911), on the west promenade.
//
// There is no photograph we can reach yet, so this follows the written
// accounts (Themed Attraction, Mental Floss, the Coney Island History Project
// caption "Hell Gate boat ride entrance"): an open front under a huge Satan
// whose bat wings span the whole facade; through the open front, the queue
// looks down on a 50 ft whirlpool that draws the boats round and down into
// the dark-red papier-mache caverns underground. The front is modeled as a
// rocky cave mouth framed in the same red, with the name lettered above it.
// Proportions are interpretation; size and place come from the 1907 atlas.

export interface HellGate {
  update(dt: number): void;
}

const MOUTH_W = 64;
const MOUTH_H = 36;
const GROTTO_D = 62; // depth of the open cavern behind the mouth
const POOL_R = 25; // 50 ft whirlpool
const FUNNEL = 6; // how far the water drops at the center
const BASIN = 7; // the pool is raised so the queue looks down into it

export function buildHellGate(ctx: BuildCtx, b: Block): HellGate {
  const { root, bulbs, solid } = ctx;
  // Local frame: +z is out of the facade, x runs along it, origin at the foot of the facade.
  const facing = b.x < 0 ? 1 : -1; // west-side buildings face east toward the lake
  const g = new THREE.Group();
  g.rotation.y = (facing * Math.PI) / 2;
  g.position.set(b.x + (facing * b.w) / 2, b.base ?? 0, b.z);
  g.updateMatrix();
  root.add(g);
  const W = b.d; // facade width (along the promenade)
  const D = b.w; // building depth
  const H = b.h;
  const toWorld = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(g.matrix);
  const bulb = (x: number, y: number, z: number) => {
    const p = toWorld(x, y, z);
    bulbs.add(p.x, p.y, p.z);
  };
  const solidL = (x: number, z: number, w: number, d: number, y0: number, y1: number) => {
    const c = toWorld(x, 0, z);
    solid(c.x, c.z, d, w, y0 + g.position.y, y1 + g.position.y); // a quarter turn swaps the axes
  };

  const red = mat(b.color, { roughness: 0.95 });
  const rock = mat('#6e2a20', { roughness: 1, flatShading: true });
  const darkRock = mat('#3a1611', { roughness: 1, flatShading: true });
  const devil = mat('#7a1f17', { roughness: 0.7 });
  const membrane = mat('#4a1712', { roughness: 0.8, side: THREE.DoubleSide });
  const bone = mat('#2b0f0c', { roughness: 0.6 });
  // Glowing parts are made directly (not through mat) so the night tint leaves them alone.
  const ember = new THREE.MeshStandardMaterial({ color: '#ff7a2a', emissive: '#ff4a10', emissiveIntensity: 1.6, roughness: 0.5 });
  const eyes = new THREE.MeshBasicMaterial({ color: '#ffd23a', toneMapped: false });

  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // --- Facade with the cave mouth -----------------------------------------
  const mouth = mouthPoints(rnd);
  const front = new THREE.Shape();
  front.moveTo(-W / 2, 0);
  front.lineTo(-W / 2, H);
  // A ragged parapet line, like rock against the sky
  for (let i = 1; i < 14; i++) front.lineTo(-W / 2 + (W * i) / 14, H + (i % 2 ? 2.5 : -1) + rnd() * 2);
  front.lineTo(W / 2, H);
  front.lineTo(W / 2, 0);
  front.lineTo(-W / 2, 0);
  front.holes.push(new THREE.Path([...mouth].reverse()));
  const facade = new THREE.Mesh(new THREE.ExtrudeGeometry(front, { depth: 4, bevelEnabled: true, bevelThickness: 0.8, bevelSize: 0.8, bevelSegments: 1 }), red);
  facade.position.z = -4;
  facade.castShadow = facade.receiveShadow = true;
  g.add(facade);
  // Rock boulders crowding the mouth
  const boulder = new THREE.IcosahedronGeometry(1, 0);
  for (let i = 0; i < mouth.length; i += 2) {
    const p = mouth[i];
    if (p.y < 0.5 && Math.abs(p.x) < MOUTH_W / 2 - 1) continue;
    if (p.y > MOUTH_H - 8 && Math.abs(p.x) < 26) continue; // keep the sign clear
    const r = 1.8 + rnd() * 2;
    const m = new THREE.Mesh(boulder, rnd() < 0.3 ? darkRock : rock);
    m.scale.set(r, r * (0.8 + rnd() * 0.5), r * 0.6);
    m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    const out = p.clone().setLength(p.length() + r * 1.1);
    m.position.set(out.x, Math.max(r * 0.6, out.y), 0.8 + rnd());
    m.castShadow = true;
    g.add(m);
  }
  // Rough rock pilasters at the corners
  for (const s of [-1, 1]) {
    for (let y = 0; y < H; y += 5) {
      const m = new THREE.Mesh(boulder, rock);
      const r = 3.5 + rnd() * 1.5;
      m.scale.set(r, 3.2, r * 0.8);
      m.rotation.set(rnd(), rnd() * 3, rnd());
      m.position.set(s * (W / 2 - 3), y + 2.5, 0.5);
      g.add(m);
    }
  }
  // Bulbs around the mouth and along the parapet
  for (let i = 0; i < mouth.length; i++) {
    const p = mouth[i];
    if (p.y > 0.5) bulb(p.x * 1.08, p.y * 1.04, 1.5);
  }
  for (let x = -W / 2; x <= W / 2; x += 2.2) bulb(x, H + 0.5, 0.6);
  for (const s of [-1, 1]) for (let y = 2; y < H; y += 2.2) bulb(s * (W / 2 + 0.4), y, 0.6);

  // The name over the mouth
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(46, 8), new THREE.MeshStandardMaterial({ map: signTexture(), roughness: 0.7 }));
  sign.position.set(0, MOUTH_H + 5.5, 2.6);
  g.add(sign);

  // --- Satan and his wings ----------------------------------------------------
  const satan = buildSatan(devil, membrane, bone, eyes, W);
  satan.position.set(0, H - 6, -2);
  g.add(satan);
  // Outline the wings in bulbs
  satan.updateMatrixWorld(true);
  const tmp = new THREE.Vector3();
  for (const tip of satan.userData.bones as [THREE.Vector3, THREE.Vector3][]) {
    for (let t = 0; t <= 1.001; t += 0.06) {
      tmp.lerpVectors(tip[0], tip[1], t);
      const p = tmp.clone().applyMatrix4(satan.matrix);
      bulb(p.x, p.y, p.z + 1);
    }
  }

  // --- Cavern behind the mouth, open to the promenade -------------------------
  const gw = MOUTH_W + 8;
  // Side walls, back and roof of the grotto, then the solid body of the building
  for (const s of [-1, 1]) {
    g.add(box((W - gw) / 2, H, GROTTO_D, red, s * (gw / 2 + (W - gw) / 4), 0, -4 - GROTTO_D / 2));
    solidL(s * (gw / 2 + (W - gw) / 4), -4 - GROTTO_D / 2, (W - gw) / 2, GROTTO_D, 0, H);
  }
  g.add(box(W, H, D - GROTTO_D - 4, red, 0, 0, -4 - GROTTO_D - (D - GROTTO_D - 4) / 2));
  solidL(0, -4 - GROTTO_D - (D - GROTTO_D - 4) / 2, W, D - GROTTO_D - 4, 0, H);
  g.add(box(gw, 3, GROTTO_D, red, 0, H - 3, -4 - GROTTO_D / 2));
  for (const s of [-1, 1]) {
    solidL(s * (MOUTH_W / 2 + 2), -2, (W - MOUTH_W) / 2 - 2, 5, 0, H + 30);
  }
  // Craggy lining of the cavern
  for (let i = 0; i < 70; i++) {
    const side = rnd() < 0.5 ? -1 : 1;
    const along = -6 - rnd() * (GROTTO_D - 4);
    const onBack = i % 5 === 0;
    const r = 3 + rnd() * 4;
    const m = new THREE.Mesh(boulder, rnd() < 0.5 ? rock : darkRock);
    m.scale.set(r, r * (0.7 + rnd() * 0.6), r);
    m.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    if (onBack) m.position.set((rnd() < 0.5 ? -1 : 1) * (12 + rnd() * (gw / 2 - 12)), rnd() * 12, -4 - GROTTO_D + 1);
    else m.position.set(side * (gw / 2 - 1 - rnd() * 1.5), rnd() * (H - 4), along);
    g.add(m);
  }
  for (let i = 0; i < 26; i++) {
    // Stalactites from the cavern roof
    const s = new THREE.Mesh(new THREE.ConeGeometry(1 + rnd() * 1.4, 4 + rnd() * 7, 5), darkRock);
    s.rotation.x = Math.PI;
    s.position.set((rnd() - 0.5) * (gw - 6), H - 5 - rnd() * 2, -8 - rnd() * (GROTTO_D - 10));
    g.add(s);
  }
  // Scorched floor of the cavern
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(gw, GROTTO_D), mat('#3a2620', { roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.07, -4 - GROTTO_D / 2);
  floor.receiveShadow = true;
  g.add(floor);
  // Dark tunnel at the back where the boats go under
  const tunnel = new THREE.Mesh(new THREE.CircleGeometry(10, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: '#0d0605' }));
  tunnel.position.set(0, BASIN - 1, -4 - GROTTO_D + 2.2);
  g.add(tunnel);

  // The pool is raised and raked toward the mouth, like a stage, so the queue can look down into it
  const poolZ = -4 - GROTTO_D / 2 - 2;
  const rake = new THREE.Group();
  rake.position.set(0, BASIN, poolZ);
  rake.rotation.x = 0.17;
  g.add(rake);
  const pg = new THREE.Group(); // children use the same coordinates as g
  pg.position.set(0, -BASIN, -poolZ);
  rake.add(pg);
  const walk = mat('#5b4a3a', { roughness: 0.9 });
  const galZ = poolZ + POOL_R + 6;
  g.add(box(MOUTH_W - 6, 0.5, 8, walk, 0, 0, galZ));
  const iron = mat('#2a2522', { metalness: 0.5, roughness: 0.5 });
  g.add(box(MOUTH_W - 12, 0.4, 0.4, iron, 0, 3.4, galZ - 3.8));
  for (let x = -MOUTH_W / 2 + 6; x <= MOUTH_W / 2 - 6; x += 4) g.add(box(0.3, 3.4, 0.3, iron, x, 0, galZ - 3.8));
  solidL(0, galZ - 3.8, MOUTH_W - 12, 1, 0, 4);
  solidL(0, poolZ, gw, POOL_R * 2 + 4, 0, BASIN + 6);
  // Rock wall of the basin
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(POOL_R + 2, POOL_R + 3, BASIN + 8, 40, 1, true), rock);
  basin.position.set(0, (BASIN - 8) / 2, poolZ);
  pg.add(basin);

  // --- The whirlpool ----------------------------------------------------------
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const r = POOL_R - (POOL_R - 2.5) * t;
    prof.push(new THREE.Vector2(r, BASIN - 0.6 - FUNNEL * t ** 2.2));
  }
  const swirl = swirlTexture();
  const pool = new THREE.Mesh(
    new THREE.LatheGeometry(prof, 48),
    new THREE.MeshStandardMaterial({ color: '#4b6a6c', map: swirl, roughness: 0.15, metalness: 0.2, side: THREE.DoubleSide }),
  );
  pool.position.set(0, 0, poolZ);
  pg.add(pool);
  const curb = new THREE.Mesh(new THREE.TorusGeometry(POOL_R + 0.6, 0.9, 6, 48), darkRock);
  curb.rotation.x = Math.PI / 2;
  curb.position.set(0, BASIN, poolZ);
  pg.add(curb);
  const drain = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.2, 16), new THREE.MeshBasicMaterial({ color: '#050303' }));
  drain.position.set(0, BASIN - 0.55 - FUNNEL, poolZ);
  pg.add(drain);
  // The iron-and-wood trough the boats follow, spiralling down
  const spiral: THREE.Vector3[] = [];
  const turns = 2.25;
  const funnelY = (r: number) => BASIN - 0.6 - FUNNEL * ((POOL_R - r) / (POOL_R - 2.5)) ** 2.2;
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const r = POOL_R - 2 - (POOL_R - 6) * t;
    const a = t * turns * Math.PI * 2;
    spiral.push(new THREE.Vector3(Math.cos(a) * r, funnelY(r) + 0.5, poolZ + Math.sin(a) * r));
  }
  for (const off of [-1.8, 1.8]) {
    const pts = spiral.map((p) => {
      const rx = p.x, rz = p.z - poolZ;
      const k = (Math.hypot(rx, rz) + off) / Math.hypot(rx, rz);
      return new THREE.Vector3(rx * k, p.y, poolZ + rz * k);
    });
    pg.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.3, 5), iron));
  }

  // Embers and braziers either side of the mouth
  const flames: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    g.add(box(4, 6, 4, darkRock, s * (MOUTH_W / 2 + 5), 0, 4));
    const f = new THREE.Mesh(new THREE.ConeGeometry(2, 6, 7), ember);
    f.position.set(s * (MOUTH_W / 2 + 5), 9, 4);
    g.add(f);
    flames.push(f);
    solidL(s * (MOUTH_W / 2 + 5), 4, 4, 4, 0, 12);
  }
  // A red glow across the cavern floor
  const glow = new THREE.Mesh(new THREE.CircleGeometry(POOL_R + 6, 32), new THREE.MeshBasicMaterial({ color: '#ff3a10', transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0, BASIN + 0.6, poolZ);
  pg.add(glow);

  // --- Boats circling down ---------------------------------------------------
  const boats: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const bt = smallBoat(i);
    pg.add(bt);
    boats.push(bt);
  }

  let t = 0;
  function update(dt: number) {
    t += dt;
    swirl.rotation = -t * 0.35;
    swirl.center.set(0.5, 0.5);
    for (let i = 0; i < boats.length; i++) {
      const s = ((t / 24 + i / boats.length) % 1 + 1) % 1;
      const r = POOL_R - 2 - (POOL_R - 6) * s;
      const a = s * turns * Math.PI * 2;
      const bt = boats[i];
      bt.position.set(Math.cos(a) * r, funnelY(r) + 0.6, poolZ + Math.sin(a) * r);
      bt.rotation.y = -a; // bow along the direction of travel
      bt.rotation.z = -0.25 * s;
      bt.visible = s < 0.96;
    }
    for (let i = 0; i < flames.length; i++) {
      const k = 1 + Math.sin(t * 9 + i * 2) * 0.12 + Math.sin(t * 23 + i) * 0.08;
      flames[i].scale.set(1 / k, k, 1 / k);
    }
  }
  update(0);
  return { update };
}

/** The outline of the cave mouth: a rough round arch, MOUTH_W wide and MOUTH_H high. */
function mouthPoints(rnd: () => number) {
  const pts: THREE.Vector2[] = [];
  const hw = MOUTH_W / 2;
  const spring = MOUTH_H - hw * 0.6;
  pts.push(new THREE.Vector2(-hw, 0));
  for (let y = 4; y < spring; y += 4) pts.push(new THREE.Vector2(-hw + (rnd() - 0.5) * 2.4, y));
  const n = 22;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI - (i / n) * Math.PI;
    const j = i === 0 || i === n ? 0 : (rnd() - 0.5) * 2.6;
    pts.push(new THREE.Vector2(Math.cos(a) * (hw + j), spring + Math.sin(a) * (hw * 0.6 + j)));
  }
  for (let y = spring - 4; y > 0; y -= 4) pts.push(new THREE.Vector2(hw + (rnd() - 0.5) * 2.4, y));
  pts.push(new THREE.Vector2(hw, 0));
  return pts;
}

/**
 * Satan: a horned bust rising over the parapet, arms flung out along the tops
 * of two bat wings that together span the facade. Faces +z.
 */
function buildSatan(skin: THREE.Material, membrane: THREE.Material, bone: THREE.Material, eyeMat: THREE.Material, span: number) {
  const g = new THREE.Group();
  const torso = new THREE.Mesh(
    new THREE.LatheGeometry([[0.01, 0], [5.2, 0], [5.6, 4], [7.6, 10], [9.2, 14.5], [7.5, 17.2], [3, 18.6], [2.4, 19.5], [0.01, 19.6]].map(([r, y]) => new THREE.Vector2(r, y)), 16),
    skin,
  );
  torso.scale.z = 0.65;
  torso.castShadow = true;
  g.add(torso);
  // Head, jutting chin and beard, horns and ears
  const head = new THREE.Mesh(new THREE.SphereGeometry(4.4, 16, 12), skin);
  head.position.set(0, 23.5, 1);
  head.scale.set(0.9, 1.15, 0.95);
  g.add(head);
  const beard = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4.5, 8), skin);
  beard.rotation.x = Math.PI + 0.35;
  beard.position.set(0, 19.2, 4.2);
  g.add(beard);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(7, 1, 1.4), skin);
  brow.position.set(0, 25.2, 5.1);
  brow.rotation.x = -0.2;
  g.add(brow);
  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.9, 7, 8), bone);
    horn.position.set(s * 3.1, 30, 0.6);
    horn.rotation.set(0.25, 0, -s * 0.45);
    g.add(horn);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3.2, 4), skin);
    ear.position.set(s * 4.3, 24.8, 0);
    ear.rotation.z = -s * 1.1;
    g.add(ear);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6), eyeMat);
    eye.position.set(s * 1.6, 24.3, 5.1);
    g.add(eye);
  }
  // Arms: up and out from the shoulders toward the wing wrists
  const limb = (a: THREE.Vector3, b: THREE.Vector3, r: number) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, a.distanceTo(b), 8), skin);
    c.position.copy(a).add(b).multiplyScalar(0.5);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    c.castShadow = true;
    g.add(c);
    const j = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), skin);
    j.position.copy(b);
    g.add(j);
  };
  const bones: [THREE.Vector3, THREE.Vector3][] = [];
  const half = span / 2 - 2;
  for (const s of [-1, 1]) {
    const shoulder = new THREE.Vector3(s * 8.2, 15.5, 0.5);
    const elbow = new THREE.Vector3(s * 13, 21, 2);
    const hand = new THREE.Vector3(s * 18, 24, 2.5);
    const delt = new THREE.Mesh(new THREE.SphereGeometry(2.6, 10, 8), skin);
    delt.position.copy(shoulder);
    g.add(delt);
    limb(shoulder, elbow, 1.8);
    limb(elbow, hand, 1.4);
    // Wing: an arm bone from behind the shoulder to the wrist high above, then fingers fanning down and out
    const root = new THREE.Vector3(s * 6, 14, -2.5);
    const wrist = new THREE.Vector3(s * half * 0.45, 30, -2);
    bones.push([root, wrist]);
    const tips = [
      new THREE.Vector3(s * half, 26, -2),
      new THREE.Vector3(s * half * 0.98, 10, -2),
      new THREE.Vector3(s * half * 0.82, -4, -2),
      new THREE.Vector3(s * half * 0.55, -10, -2),
    ];
    for (const tip of tips) bones.push([wrist, tip]);
    // Claw hook on the wrist
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.8, 4, 6), bone);
    claw.position.copy(wrist).add(new THREE.Vector3(0, 2, 0));
    claw.rotation.z = -s * 0.5;
    g.add(claw);
    // Membrane: panels between successive bones, scalloped along the trailing edge
    const panels = [root, ...tips.slice().reverse()]; // root -> lowest tip -> ... -> top tip
    const shape: THREE.Vector2[] = [new THREE.Vector2(root.x, root.y)];
    const trailing = [root, tips[3], tips[2], tips[1], tips[0]];
    for (let i = 1; i < trailing.length; i++) {
      const a = trailing[i - 1], b = trailing[i];
      for (let k = 1; k <= 6; k++) {
        const t = k / 6;
        const x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
        // Scallops bow inward toward the wrist between the finger tips
        const sag = Math.sin(t * Math.PI) * 0.22;
        shape.push(new THREE.Vector2(x + (wrist.x - x) * sag, y + (wrist.y - y) * sag));
      }
    }
    shape.push(new THREE.Vector2(wrist.x, wrist.y));
    void panels;
    const mem = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(shape)), membrane);
    mem.position.z = -2.4;
    mem.castShadow = true;
    g.add(mem);
  }
  for (const [a, b] of bones) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.8, a.distanceTo(b), 6), bone);
    c.position.copy(a).add(b).multiplyScalar(0.5);
    c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    c.castShadow = true;
    g.add(c);
  }
  g.userData.bones = bones;
  return g;
}

function smallBoat(i: number) {
  const g = new THREE.Group();
  const hull = mat('#5a3b24', { roughness: 0.7 });
  g.add(box(4.6, 1.6, 10, hull, 0, -0.6, 0));
  const bow = new THREE.Mesh(new THREE.ConeGeometry(2.3, 3, 4), hull);
  bow.rotation.set(Math.PI / 2, Math.PI / 4, 0);
  bow.scale.set(1, 1, 0.5);
  bow.position.set(0, 0.2, -6.4);
  g.add(bow);
  const clothes = ['#f1ede4', '#2b2a2e', '#3c4a63', '#e8e1d2', '#7d5b5b'];
  for (let k = 0; k < 4; k++) {
    const x = k % 2 ? 1.1 : -1.1, z = k < 2 ? -1.8 : 1.8;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 2, 6), mat(clothes[(i * 3 + k) % clothes.length]));
    p.position.set(x, 1.8, z);
    g.add(p);
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 6), mat('#d8b08c'));
    h.position.set(x, 3.1, z);
    g.add(h);
  }
  // Boats travel along +x in their own frame after rotation.y = -a; turn the bow to match
  const wrap = new THREE.Group();
  g.rotation.y = Math.PI;
  wrap.add(g);
  return wrap;
}

function swirlTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#5a7f80';
  g.fillRect(0, 0, 512, 512);
  g.translate(256, 256);
  for (let arm = 0; arm < 7; arm++) {
    g.beginPath();
    for (let i = 0; i <= 200; i++) {
      const t = i / 200;
      const r = 250 * (1 - t);
      const a = arm * ((Math.PI * 2) / 7) + t * Math.PI * 3;
      const x = Math.cos(a) * r, y = Math.sin(a) * r;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.strokeStyle = arm % 2 ? 'rgba(235,245,245,0.55)' : 'rgba(30,50,55,0.5)';
    g.lineWidth = 10;
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function signTexture() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 180;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1a0b08';
  g.fillRect(0, 0, 1024, 180);
  const grad = g.createLinearGradient(0, 30, 0, 160);
  grad.addColorStop(0, '#ffd34a');
  grad.addColorStop(0.6, '#ff6a1a');
  grad.addColorStop(1, '#b3180c');
  g.fillStyle = grad;
  g.font = 'bold 132px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('HELL  GATE', 512, 96, 980);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
