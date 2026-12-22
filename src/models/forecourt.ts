import * as THREE from 'three';
import { BuildCtx, box, extraFloors, mat } from '../kit';
import { BLOCKS, STAFF_WHITE, SURF, surfZ } from '../siteplan';
import { Gather, cloudMass, rng } from './carving';
import { statue } from './ornament';

// --- The ground in front of the entrance --------------------------------------------
// From the 1908 photograph "Entrance to Dreamland, Coney Island": a broad pale
// sidewalk of artificial-stone flags runs along Surf Avenue under the arch and
// the angel, with a granite curb to the dusty roadway and its trolley rails.
// Tall telegraph poles with crossarms and slimmer trolley poles stand along the
// curb, their wires crossing in front of the arch, and a shop's sandwich board
// leans at the foot of one. At each foot of the arch the carved border ends in a
// heap of modelled rockwork with small figures climbing on it.
// The boardwalk of the passage comes out through the arch to meet the sidewalk.
// The low moulded step round the angel's cloud base is our interpretation: the
// crowd hides her foot in the photograph.

export const WALK = { out: 17, y: 0.42 };

export function buildForecourt(ctx: BuildCtx, surf: THREE.Object3D) {
  const { root, bulbs, solid } = ctx;
  const gate = BLOCKS.find((b) => b.id === 'entrance')!;
  const cx = gate.x, z0 = gate.z - gate.d / 2;
  const flags = mat('#d3ccbd', { roughness: 1 });
  flags.userData.surface = 'paving';
  flags.userData.surfaceAngle = SURF.angle;
  const granite = mat('#b1aca2');
  const iron = mat('#2e2d2b', { metalness: 0.5, roughness: 0.5 });
  const wood = mat('#6a5744', { roughness: 0.95 });
  const boards = mat('#b8a383', { roughness: 1 });
  boards.userData.surface = 'boardwalk';
  const L = 1760, Y = WALK.y;

  // --- sidewalks on both sides of the avenue, with curbs
  const slab = (w: number, d: number, x: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), flags);
    m.position.set(x, Y, z);
    m.receiveShadow = true;
    surf.add(m);
  };
  slab(L, WALK.out + 1.5, 0, (1.5 - WALK.out) / 2);
  slab(L, 16, 0, -SURF.width - 8);
  // behind the building line, either side of the arch
  const half = 44;
  slab(L / 2 - half, 5, -(L / 2 + half) / 2, 4);
  slab(L / 2 - half, 5, (L / 2 + half) / 2, 4);
  for (let x = -L / 2 + 4; x < L / 2; x += 8) for (const z of [-WALK.out, -SURF.width]) surf.add(box(7.94, Y + 0.04, 0.8, granite, x, 0, z));

  // --- boards out through the arch: a gentle ramp from the sidewalk down to the passage floor
  const bz0 = z0 - 0.4, bz1 = z0 + 26;
  const ramp = new THREE.Mesh(new THREE.BufferGeometry(), boards);
  {
    const w = 22.8, y0 = Y + 0.02, y1 = 0.05;
    const n = new THREE.Vector3(0, bz1 - bz0, y0 - y1).normalize();
    ramp.geometry.setAttribute('position', new THREE.Float32BufferAttribute([cx - w, y0, bz0, cx - w, y1, bz1, cx + w, y1, bz1, cx - w, y0, bz0, cx + w, y1, bz1, cx + w, y0, bz0], 3));
    ramp.geometry.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: 6 }, () => [n.x, n.y, n.z]).flat(), 3));
    ramp.receiveShadow = true;
    root.add(ramp);
  }
  // a granite threshold across the opening, with a brass nosing
  root.add(box(46, Y + 0.09, 1.6, granite, cx, 0, z0 - 1.2));
  root.add(box(46, Y + 0.12, 0.18, mat('#a98a45', { metalness: 0.6, roughness: 0.4 }), cx, 0, z0 - 0.45));

  extraFloors.push((x, z) => {
    if (z > bz0 && z < bz1 && Math.abs(x - cx) < 23) return Y * (1 - (z - bz0) / (bz1 - bz0));
    const v = (z - surfZ(x)) * Math.cos(SURF.angle); // feet south of the building line
    if (v > -WALK.out && v < 6 && Math.abs(x) < 850) return Y;
    if (v < -SURF.width && v > -SURF.width - 16 && Math.abs(x) < 850) return Y;
    return null;
  });

  // --- the angel's step: two low moulded courses following her cloud base
  const ax = cx + 11, az = z0 - 4.5;
  const staff = mat(STAFF_WHITE), course = mat('#d9d2c1');
  const oval = (rx: number, rz: number, y: number, h: number, m: THREE.Material, bevel = 0.14) => {
    const s = new THREE.Shape();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2, px = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7 * rx, py = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7 * rz;
      if (i) s.lineTo(px, py); else s.moveTo(px, py);
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: h - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2 });
    const e = new THREE.Mesh(g.rotateX(-Math.PI / 2), m);
    e.position.set(ax, y + bevel, az);
    e.castShadow = e.receiveShadow = true;
    root.add(e);
  };
  oval(12.4, 8.6, Y - 0.1, 0.75, granite);
  oval(11.6, 7.8, Y + 0.6, 0.75, course);
  for (let i = 0; i < 34; i++) { // a string of lamps along the step
    const a = (i / 34) * Math.PI * 2;
    bulbs.add(ax + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7 * 12.1, Y + 0.95, az + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.7 * 8.3);
  }
  solid(ax, az, 24, 16.5, 0, 5);

  // --- carved rockwork at the feet of the arch, with climbing figures
  for (const [s, tall] of [[-1, 1], [1, 0.6]] as const) {
    const fx = cx + s * 37.5, fz = z0 - 1.5, r = rng(s > 0 ? 5 : 9);
    const puffs: [number, number, number, number][] = [];
    for (let y = 0; y < 17 * tall; y += 2.2) {
      const k = 1 - y / (19 * tall);
      for (let i = 0; i < 3; i++) puffs.push([(r() - 0.5) * 9 * k - s * y * 0.1, y + r() * 1.2, -(r() * 3.2) * k, 1.6 + 1.7 * k + r() * 0.7]);
    }
    const rock = new THREE.Mesh(cloudMass(puffs, s > 0 ? 21 : 22, 0.34, 2), mat('#ebe4d2'));
    rock.position.set(fx, Y, fz);
    rock.castShadow = rock.receiveShadow = true;
    root.add(rock);
    const people = new Gather();
    const f1 = statue(7.5, 'none', 'raised'), f2 = statue(6.4, 'none', 'rest');
    people.add(f1, [-s * 0.6, 7.6 * tall + 1.4, -4.4], [-0.16, Math.PI - 0.3 * s, 0.1 * s]);
    if (tall === 1) people.add(f2, [3, 14.6, -2.4], [-0.1, Math.PI + 0.5, -0.12]);
    people.add(f2, [s * 3.2, 1.6, -4.6], [-0.1, Math.PI + 0.35 * s, 0]);
    const pm = people.mesh(staff);
    pm.position.set(fx, Y, fz);
    root.add(pm);
    solid(fx, fz - 2, 11, 7, 0, 20);
  }

  // --- poles and wires along the curbs
  const poles = new Gather(), dark = new Gather();
  const cyl = new THREE.CylinderGeometry(0.42, 0.62, 1, 8), slim = new THREE.CylinderGeometry(0.24, 0.36, 1, 8), cube = new THREE.BoxGeometry(1, 1, 1);
  const wires: number[] = [];
  const wire = (a: THREE.Vector3Like, b: THREE.Vector3Like, sag: number) => {
    const n = 8;
    for (let i = 0; i < n; i++) for (const t of [i / n, (i + 1) / n]) wires.push(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - sag * 4 * t * (1 - t), a.z + (b.z - a.z) * t);
  };
  const ca = Math.cos(SURF.angle), sa = Math.sin(SURF.angle);
  const post = (x: number, z: number, w: number) => solid(SURF.x + x * ca - z * sa, SURF.z + x * sa + z * ca, w, w, 0, 12);
  const tz = -WALK.out + 2.4;
  let last: number | null = null;
  // the photograph has one pole just west of the opening and the next well east of the arch
  for (let x = -844; x < 860; x += 132) {
    const px = x - 5;
    poles.add(cyl, [px, 23, tz], [0, 0, 0.004 * ((x % 5) - 2)], [1, 46, 1]);
    for (const [y, len] of [[43.4, 9], [40.6, 9], [37.8, 7]]) {
      poles.add(cube, [px, y, tz + 0.5], [0, Math.PI / 2, 0], [len, 0.45, 0.35]);
      for (let k = -3; k <= 3; k++) if (k) dark.add(cube, [px, y + 0.45, tz + 0.5 + (k * len) / 7], [0, 0, 0], [0.22, 0.5, 0.22]);
    }
    for (let y = 9; y < 37; y += 1.6) dark.add(cube, [px, y, tz], [0, 0, 0], [1.7, 0.08, 0.08]); // climbing pegs
    if (last !== null) for (const [y, len] of [[43.9, 9], [41.1, 9], [38.3, 7]]) for (let k = -3; k <= 3; k++) if (k) {
      const wz = tz + 0.5 + (k * len) / 7;
      wire({ x: last, y, z: wz }, { x: px, y, z: wz }, 2 + ((k + 3) % 3) * 0.35);
    }
    last = px;
    post(px, tz, 1.6);
    // trolley poles in pairs, a span wire between them carrying the two contact wires
    const qx = x + 100; // clear of the arch and the angel
    for (const z of [-WALK.out + 1.4, -SURF.width - 1.6]) {
      dark.add(slim, [qx, 14, z], [0, 0, 0], [1, 28, 1]);
      dark.add(cyl, [qx, 1.4, z], [0, 0, 0], [0.9, 2.4, 0.9]);
      dark.add(cube, [qx, 28.1, z], [0, 0, 0], [0.7, 0.5, 0.7]);
      post(qx, z, 1.4);
    }
    wire({ x: qx, y: 26, z: -WALK.out + 1.4 }, { x: qx, y: 26, z: -SURF.width - 1.6 }, 2);
  }
  for (const z of [-25.5, -44.5]) wire({ x: -L / 2, y: 23.6, z }, { x: L / 2, y: 23.6, z }, 0);
  surf.add(poles.mesh(wood), dark.mesh(iron));
  const wg = new THREE.BufferGeometry();
  wg.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3));
  const wl = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: '#26241f', transparent: true, opacity: 0.6 }));
  wl.userData.noPick = true;
  surf.add(wl);

  // --- on the pavement: the shop's sandwich board, a hydrant, manholes and coal-hole covers
  const board = (x: number, z: number, ry: number) => {
    const g = new THREE.Group();
    const face = new THREE.MeshStandardMaterial({ map: boardTexture(), roughness: 0.8 });
    for (const s of [1, -1]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 4.4, 0.12), wood);
      b.position.set(0, 2.15, s * 0.62);
      b.rotation.x = -s * 0.28;
      b.castShadow = true;
      const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.2), face);
      p.position.z = s * 0.07;
      if (s < 0) p.rotation.y = Math.PI;
      b.add(p);
      g.add(b);
    }
    g.position.set(x, Y, z);
    g.rotation.y = ry;
    surf.add(g);
    post(x, z, 2.4);
  };
  board(-48, -WALK.out + 3.4, 0.35);
  const lid = new THREE.CylinderGeometry(1.1, 1.1, 0.06, 20);
  const hyd = new THREE.LatheGeometry([[0, 0], [0.62, 0], [0.62, 0.25], [0.42, 0.35], [0.42, 1.9], [0.56, 2.0], [0.5, 2.35], [0.2, 2.7], [0.14, 2.95], [0, 2.95]].map(([a, b]) => new THREE.Vector2(a, b)), 12);
  const metal = new Gather();
  for (let x = -700; x <= 700; x += 118) {
    metal.add(lid, [x + 30, 0.09, -36]);
    metal.add(lid, [x, Y + 0.01, -5], [0, 0, 0], [0.6, 1, 0.6]);
    metal.add(hyd, [x - 22, Y, -WALK.out + 2.2]);
  }
  surf.add(metal.mesh(iron));
}

function boardTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 448;
  const g = c.getContext('2d')!;
  g.fillStyle = '#1f2a35'; g.fillRect(0, 0, 256, 448);
  g.strokeStyle = '#e9dcb8'; g.lineWidth = 6; g.strokeRect(12, 12, 232, 424);
  g.fillStyle = '#f0e5c6'; g.textAlign = 'center';
  // legible words on the board in the 1908 photograph: "Drug Store", "Soda", "Reid's Ice"
  const lines: [string, number, number][] = [["Zeller's", 90, 52], ['DRUG STORE', 150, 36], ['SODA', 250, 78], ['with', 300, 30], ["REID'S", 356, 52], ['ICE CREAM', 408, 38]];
  for (const [t, y, s] of lines) { g.font = `bold ${s}px Georgia, serif`; g.fillText(t, 128, y, 214); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
