import * as THREE from 'three';
import { BuildCtx, box, extraFloors, mat } from '../kit';
import { figure, statue } from './ornament';
import type { Block } from '../siteplan';

// Hell Gate (1905-1911), on the west promenade.
//
// From the souvenir book Coney Island: The People's Playground (Waite &
// Staley, c.1906-07), plates "Hell Gate, Dreamland" (p.70) and "The West
// Walk" (p.55), with the 1904 Bruce whirlpool patent (US 779,464) and the
// written accounts:
// - On the walk, a tall round-arched front lettered HELL GATE, with a wide
//   flight of steps up into it and a dark bat-winged figure spread over the top.
// - Beside it, the whirlpool house: a round drum faced in rough rubble stone,
//   a moulded band, a crenellated parapet, a shallow dome, and a tall tapering
//   lighthouse-like spire with a gallery and a flag. A horseshoe arch in the
//   drum, lettered HELL GATE 10c, opens on the whirlpool (the patent's circular
//   building, about as wide as it is tall).
// - Inside, a 50 ft whirlpool: a spiral trough of wood and iron carrying the
//   boats down to the centre, where they slip under the rim into the dark-red
//   caverns.
// Colors are unknown (the plates are black and white): rubble in warm dark
// stone, the interior dark red as the written accounts say.

export interface HellGate {
  update(dt: number): void;
}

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
  const toWorld = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(g.matrix);
  const bulb = (x: number, y: number, z: number) => {
    const p = toWorld(x, y, z);
    bulbs.add(p.x, p.y, p.z);
  };
  const solidL = (x: number, z: number, w: number, d: number, y0: number, y1: number) => {
    const c = toWorld(x, 0, z);
    solid(c.x, c.z, d, w, y0 + g.position.y, y1 + g.position.y); // a quarter turn swaps the axes
  };

  const rubble = rubbleMat();
  const stone = mat('#bdb5a8', { roughness: 0.9 }); // dressed trim: the smooth bands and arch rings read pale in the plate
  const devil = mat('#4a1a14', { roughness: 0.7 });
  const membrane = mat('#2e110d', { roughness: 0.8, side: THREE.DoubleSide });
  const bone = mat('#1c0b09', { roughness: 0.6 });
  const cavern = mat('#5e1f17', { roughness: 1, side: THREE.BackSide });
  const darkRock = mat('#3a1611', { roughness: 1, flatShading: true });
  const dark = new THREE.MeshBasicMaterial({ color: '#0d0605' });
  // Glowing parts are made directly (not through mat) so the night tint leaves them alone.
  const ember = new THREE.MeshStandardMaterial({ color: '#ff7a2a', emissive: '#ff4a10', emissiveIntensity: 1.6, roughness: 0.5 });
  const eyes = new THREE.MeshBasicMaterial({ color: '#ffd23a', toneMapped: false });
  const iron = mat('#2a2522', { metalness: 0.5, roughness: 0.5 });

  // --- The winged front on the walk -----------------------------------------
  const FW = 40, FH = 40, FD = 18; // front width, height, depth
  const archW0 = 26;
  const fx = -W / 2 + FW / 2; // at the south end of the frontage (left, seen from the walk)
  {
    const archW = 26, archH = 32;
    const s = new THREE.Shape();
    s.moveTo(-FW / 2, 0); s.lineTo(FW / 2, 0); s.lineTo(FW / 2, FH); s.lineTo(-FW / 2, FH); s.lineTo(-FW / 2, 0);
    s.holes.push(new THREE.Path(horseshoe(archW, archH, 0.15).reverse()));
    const front = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false }), rubble);
    front.position.set(fx, 0, -3);
    front.castShadow = front.receiveShadow = true;
    g.add(front);
    // Arch moulding with HELL GATE lettered round its head
    const ring = new THREE.Mesh(new THREE.ExtrudeGeometry(ringShape(horseshoe(archW + 3, archH + 1.5, 0.15), horseshoe(archW, archH, 0.15)), { depth: 1, bevelEnabled: false }), stone);
    ring.position.set(fx, 0, 0);
    g.add(ring);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(20, 4), new THREE.MeshStandardMaterial({ map: signTexture('HELL  GATE'), roughness: 0.7, transparent: true }));
    sign.position.set(fx, archH - 9, -2);
    g.add(sign);
    // The passage behind, dark, with the steps rising into it
    // (its face shows through the arch, so it is dark like the passage in plate p.55)
    for (let k = 0; k < 8; k++) g.add(box(archW + 4 - k * 0.4, 0.6 * (k + 1), 1.3, stone, fx, 0, 9 - k * 1.3));
    g.add(box(archW, 4.8, FD - 3, stone, fx, 0, -3 - (FD - 3) / 2 + 0.1));
    // Parapet and band
    g.add(box(FW + 2, 2, 4, stone, fx, FH - 6, 0.5));
    g.add(box(FW + 1, 1.4, FD + 1, stone, fx, FH, -FD / 2));
    solidL(fx - FW / 2 + 3.5, -FD / 2, 7, FD, 0, FH);
    solidL(fx + FW / 2 - 3.5, -FD / 2, 7, FD, 0, FH);
    // Bulbs: the arch, the parapet line and the corners
    const hs = horseshoe(archW + 5, archH + 3, 0.15);
    for (let i = 0; i < hs.length; i += 1) if (hs[i].y > 0.5) bulb(fx + hs[i].x, hs[i].y, 1.4);
    for (let x = -FW / 2; x <= FW / 2; x += 2) bulb(fx + x, FH + 1.6, 1);
    for (const sx of [-1, 1]) for (let y = 2; y < FH; y += 2.2) bulb(fx + sx * (FW / 2 + 0.3), y, 0.6);
    // Braziers either side of the steps
    for (const sx of [-1, 1]) {
      g.add(box(3.5, 5, 3.5, darkRock, fx + sx * (archW / 2 + 5), 0, 8));
      solidL(fx + sx * (archW / 2 + 5), 8, 3.5, 3.5, 0, 10);
    }
  }
  const flames: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    const f = new THREE.Mesh(new THREE.ConeGeometry(1.8, 5, 7), ember);
    f.position.set(fx + sx * (26 / 2 + 5), 7.5, 8);
    f.userData.dynamic = true;
    g.add(f);
    flames.push(f);
  }
  // The bat-winged figure spread over the front
  const satan = buildSatan(devil, membrane, bone, eyes, 58);
  satan.scale.setScalar(0.8);
  satan.position.set(fx, FH - 4, -4);
  g.add(satan);
  satan.updateMatrix();
  for (const tip of satan.userData.bones as [THREE.Vector3, THREE.Vector3][]) {
    for (let t = 0; t <= 1.001; t += 0.07) {
      const p = new THREE.Vector3().lerpVectors(tip[0], tip[1], t).applyMatrix4(satan.matrix);
      bulb(p.x, p.y, p.z + 1);
    }
  }

  // --- The whirlpool house: rubble drum, dome and spire ------------------------
  const R = 32; // drum radius
  const DH = 48; // drum height: about nine times a man standing in front, in the plate
  const dx = W / 2 - R - 1, dz = -R - 6; // drum center
  const archW = 28, archH = 27; // the plate's arch is over half the drum's width
  const archHalf = Math.asin((archW / 2 + 3) / R);
  const N = 56;
  const seg = (2 * Math.PI * R) / N + 0.3;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    // Angle measured from the front (+z) of the drum
    const fromFront = Math.atan2(Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2));
    const y0 = Math.abs(fromFront) < archHalf ? archH + 4 : 0;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(seg, DH - y0, 2), rubble);
    panel.position.set(dx + Math.cos(a) * R, y0 + (DH - y0) / 2, dz + Math.sin(a) * R);
    panel.rotation.y = -a + Math.PI / 2;
    panel.castShadow = panel.receiveShadow = true;
    g.add(panel);
  }
  // A flat frontispiece round the horseshoe arch
  {
    // runs up to the moulded band so it reads as part of the drum, not a slab stuck on it
    const pw = archW + 8, ph = DH - 9.8;
    const s = new THREE.Shape();
    s.moveTo(-pw / 2, 0); s.lineTo(pw / 2, 0); s.lineTo(pw / 2, ph); s.lineTo(-pw / 2, ph); s.lineTo(-pw / 2, 0);
    s.holes.push(new THREE.Path(horseshoe(archW, archH, 0.2).reverse()));
    const fp = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false }), rubble);
    fp.position.set(dx, 0, dz + R - 2.2);
    fp.castShadow = true;
    g.add(fp);
    g.add(box(pw + 1.2, 1.2, 4.2, stone, dx, ph, dz + R - 0.4));
    const ring = new THREE.Mesh(new THREE.ExtrudeGeometry(ringShape(horseshoe(archW + 2.4, archH + 1.2, 0.2), horseshoe(archW, archH, 0.2)), { depth: 0.8, bevelEnabled: false }), stone);
    ring.position.set(dx, 0, dz + R + 0.8);
    g.add(ring);
    const hs = horseshoe(archW + 4, archH + 2.4, 0.2);
    for (const p of hs) if (p.y > 0.5) bulb(dx + p.x, p.y, dz + R + 1.8);
    // HELL GATE 10c in bulbs across the head of the arch, as in the plate
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(18, 4.5), new THREE.MeshStandardMaterial({ map: signTexture('HELL GATE 10¢'), roughness: 0.7, transparent: true }));
    sign.position.set(dx, archH - 7, dz + R - 1);
    g.add(sign);
    // Platform and rail across the opening
    g.add(box(archW + 6, 1, 6, stone, dx, 0, dz + R + 2));
    g.add(box(archW - 2, 0.3, 0.3, iron, dx, 4, dz + R + 4.5));
    // stanchions carrying the rail down to the platform
    for (let u = -(archW - 2) / 2; u <= (archW - 2) / 2 + 0.01; u += (archW - 2) / 4) g.add(box(0.3, 3.2, 0.3, iron, dx + u, 1, dz + R + 4.5));
  }
  // Moulded band, parapet and battlements
  const band = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.2, R + 1.2, 1.6, N, 1, true), stone);
  band.position.set(dx, DH - 9, dz);
  g.add(band);
  const band2 = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.0, R + 1.0, 1.2, N, 1, true), stone);
  band2.position.set(dx, DH - 1.2, dz);
  g.add(band2);
  const parapet = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.6, R + 0.6, 2.4, N, 1, true), rubble);
  parapet.position.set(dx, DH + 1.2, dz);
  g.add(parapet);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.6, 2.4), rubble);
    m.position.set(dx + Math.cos(a) * (R + 0.6), DH + 3.7, dz + Math.sin(a) * (R + 0.6));
    m.rotation.y = -a + Math.PI / 2;
    g.add(m);
  }
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    bulb(dx + Math.cos(a) * (R + 2), DH + 5.4, dz + Math.sin(a) * (R + 2));
    bulb(dx + Math.cos(a) * (R + 2.2), DH - 8.2, dz + Math.sin(a) * (R + 2.2));
  }
  // Shallow dome
  // The plate shows a smooth, rather full dome set inside the battlements,
  // about five-sixths of the drum's width and two-thirds as high as it is wide.
  const domeR = R * 0.84, domeH = domeR * 0.66;
  const domeGeo = new THREE.SphereGeometry(domeR, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  domeGeo.scale(1, domeH / domeR, 1);
  const dome = new THREE.Mesh(domeGeo, mat('#77726b', { roughness: 0.65, metalness: 0.1 }));
  dome.position.set(dx, DH, dz);
  dome.castShadow = true;
  g.add(dome);
  // Spire: a collar with little windows, a tall tapering rubble shaft, gallery, cap and flag
  // Proportions from the plate: a broad collar a third of the drum's radius,
  // a stout tapering shaft about 2.5 times as tall as it is wide at the foot.
  const sy = DH + domeH - 2;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(10.4, 10.8, 4.5, 28), stone);
  collar.position.set(dx, sy + 2.25, dz);
  const collarCap = new THREE.Mesh(new THREE.CylinderGeometry(11.2, 11.2, 0.8, 28), stone);
  collarCap.position.set(dx, sy + 4.9, dz);
  g.add(collarCap);
  g.add(collar);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.8, 0.4), dark);
    w.position.set(dx + Math.cos(a) * 10.7, sy + 2.4, dz + Math.sin(a) * 10.7);
    w.rotation.y = -a + Math.PI / 2;
    g.add(w);
  }
  const SH = 30;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 6.8, SH, 28), rubble);
  shaft.position.set(dx, sy + 4.5 + SH / 2, dz);
  shaft.castShadow = true;
  g.add(shaft);
  const gy = sy + 4.5 + SH;
  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 4.6, 2.2, 24), stone);
  gallery.position.set(dx, gy + 0.8, dz);
  g.add(gallery);
  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 4, 16), stone);
  lantern.position.set(dx, gy + 3.6, dz);
  g.add(lantern);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 3.8, 0.8, 16), stone);
  cap.position.set(dx, gy + 6, dz);
  g.add(cap);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 22, 6), iron);
  pole.position.set(dx, gy + 17, dz);
  g.add(pole);
  const pennant = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5, 6, 1), new THREE.MeshStandardMaterial({ map: pennantTexture(), side: THREE.DoubleSide, roughness: 0.8 }));
  {
    const pos = pennant.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      pos.setY(i, pos.getY(i) * (1 - (x + 4.5) / 12)); // taper to a point
      pos.setZ(i, Math.sin(x * 0.7) * 0.5);
    }
    pennant.geometry.computeVertexNormals();
  }
  pennant.position.set(dx + 4.6, gy + 25, dz);
  g.add(pennant);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    for (let t = 0; t <= 1.001; t += 0.08) {
      const r = 7.0 - 2.4 * t;
      bulb(dx + Math.cos(a) * r, sy + 4.5 + SH * t, dz + Math.sin(a) * r);
    }
  }
  // Collision: the drum, leaving the arch platform open
  solidL(dx, dz - 6, 2 * R, 2 * R - 10, 0, DH + 6);
  for (const sx of [-1, 1]) solidL(dx + sx * (R * 0.75), dz + R - 6, R * 0.5, 12, 0, DH);

  // Plain mass filling the rest of the lot behind the front
  const backW = W - FW - 0.5;
  void backW;
  const caverns = hellCaverns(g, solidL, fx, FW, FD, D, archW0, { rubble, stone, devil, membrane, bone, eyes, cavern, darkRock, ember });
  // A rubble wall linking the winged front to the drum along the walk
  const gap0 = fx + FW / 2, gap1 = dx - R * 0.8;
  if (gap1 > gap0) {
    g.add(box(gap1 - gap0, 26, 3, rubble, (gap0 + gap1) / 2, 0, -4));
    solidL((gap0 + gap1) / 2, -4, gap1 - gap0, 3, 0, 26);
  }

  // --- Inside the drum: the cavern and the whirlpool --------------------------
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(R - 1.2, R - 1.2, DH, N, 1, true), cavern);
  inner.position.set(dx, DH / 2, dz);
  g.add(inner);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R - 1, 40), mat('#3a2620', { roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(dx, 0.07, dz);
  g.add(floor);
  const ceiling = new THREE.Mesh(new THREE.CircleGeometry(R - 1, 40), mat('#2a0f0b', { roughness: 1, side: THREE.DoubleSide }));
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(dx, DH - 0.5, dz);
  g.add(ceiling);
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 22; i++) {
    const s = new THREE.Mesh(new THREE.ConeGeometry(1 + rnd() * 1.4, 4 + rnd() * 7, 5), darkRock);
    s.rotation.x = Math.PI;
    const a = rnd() * Math.PI * 2, r = 6 + rnd() * (R - 10);
    s.position.set(dx + Math.cos(a) * r, DH - 4 - rnd() * 2, dz + Math.sin(a) * r);
    g.add(s);
  }
  // Dark tunnel at the back where the boats go under
  const tunnel = new THREE.Mesh(new THREE.CircleGeometry(9, 20, 0, Math.PI), dark);
  tunnel.position.set(dx, BASIN - 1, dz - R + 1.4);
  g.add(tunnel);

  const poolZ = dz - 2;
  const pg = rakedPool(g, dx, poolZ, darkRock);
  const swirl = pg.userData.swirl as THREE.Texture;
  const funnelY = pg.userData.funnelY as (r: number) => number;
  const turns = 2.25;

  // A red glow across the cavern floor
  const glow = new THREE.Mesh(new THREE.CircleGeometry(POOL_R + 4, 32), new THREE.MeshBasicMaterial({ color: '#ff3a10', transparent: true, opacity: 0.08, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(dx, BASIN + 0.6, poolZ);
  pg.add(glow);

  // --- Boats circling down ---------------------------------------------------
  const boats: THREE.Group[] = [];
  for (let i = 0; i < 3; i++) {
    const bt = smallBoat(i);
    bt.userData.dynamic = true;
    pg.add(bt);
    boats.push(bt);
  }

  let t = 0;
  function update(dt: number) {
    t += dt;
    caverns.update(dt);
    swirl.rotation = -t * 0.35;
    swirl.center.set(0.5, 0.5);
    for (let i = 0; i < boats.length; i++) {
      const s = ((t / 24 + i / boats.length) % 1 + 1) % 1;
      const r = POOL_R - 2 - (POOL_R - 6) * s;
      const a = s * turns * Math.PI * 2;
      const bt = boats[i];
      bt.position.set(dx + Math.cos(a) * r, funnelY(r) + 0.6, poolZ + Math.sin(a) * r);
      bt.rotation.y = -a; // bow along the direction of travel
      bt.rotation.z = -0.25 * s;
      bt.visible = s < 0.96;
    }
    for (let i = 0; i < flames.length; i++) {
      const k = 1 + Math.sin(t * 9 + i * 2) * 0.12 + Math.sin(t * 23 + i) * 0.08;
      flames[i].scale.set(1 / k, k, 1 / k);
    }
  }
  // Lay the rubble texture out in feet, so stones are the same size on every face
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.material === rubble) feetUV(m);
  });
  update(0);
  return { update };
}

/** Planar UVs in feet (one tile = 10 ft), chosen per vertex by the dominant normal axis. */
function feetUV(m: THREE.Mesh) {
  m.updateMatrix();
  let geo = m.geometry;
  if (geo.index) geo = m.geometry = geo.toNonIndexed();
  const pos = geo.attributes.position, nor = geo.attributes.normal;
  const uv = new Float32Array(pos.count * 2);
  const p = new THREE.Vector3(), n = new THREE.Vector3();
  const nm = new THREE.Matrix3().getNormalMatrix(m.matrix);
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).applyMatrix4(m.matrix);
    n.fromBufferAttribute(nor, i).applyMatrix3(nm);
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
    const [u, v] = ay > ax && ay > az ? [p.x, p.z] : ax > az ? [p.z, p.y] : [p.x, p.y];
    uv[i * 2] = u / 14;
    uv[i * 2 + 1] = v / 14;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/**
 * The whirlpool, raised and raked toward the arch like a stage so the queue can
 * look down into it. Returns a group whose children use the same coordinates as `g`.
 */
function rakedPool(g: THREE.Group, cx: number, cz: number, rock: THREE.Material) {
  const rake = new THREE.Group();
  rake.position.set(cx, BASIN, cz);
  rake.rotation.x = 0.17;
  g.add(rake);
  const pg = new THREE.Group();
  pg.position.set(-cx, -BASIN, -cz);
  rake.add(pg);
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(POOL_R + 2, POOL_R + 3, BASIN + 8, 40, 1, true), rock);
  basin.position.set(cx, (BASIN - 8) / 2, cz);
  pg.add(basin);
  const prof: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    prof.push(new THREE.Vector2(POOL_R - (POOL_R - 2.5) * t, BASIN - 0.6 - FUNNEL * t ** 2.2));
  }
  const swirl = swirlTexture();
  const pool = new THREE.Mesh(
    new THREE.LatheGeometry(prof, 48),
    new THREE.MeshStandardMaterial({ color: '#4b6a6c', map: swirl, roughness: 0.15, metalness: 0.2, side: THREE.DoubleSide }),
  );
  pool.position.set(cx, 0, cz);
  pg.add(pool);
  const curb = new THREE.Mesh(new THREE.TorusGeometry(POOL_R + 0.6, 0.9, 6, 48), rock);
  curb.rotation.x = Math.PI / 2;
  curb.position.set(cx, BASIN, cz);
  pg.add(curb);
  const drain = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.2, 16), new THREE.MeshBasicMaterial({ color: '#050303' }));
  drain.position.set(cx, BASIN - 0.55 - FUNNEL, cz);
  pg.add(drain);
  // The iron-and-wood trough the boats follow, spiralling down
  const funnelY = (r: number) => BASIN - 0.6 - FUNNEL * ((POOL_R - r) / (POOL_R - 2.5)) ** 2.2;
  const iron = mat('#2a2522', { metalness: 0.5, roughness: 0.5 });
  for (const off of [-1.8, 1.8]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      const r = POOL_R - 2 - (POOL_R - 6) * t + off;
      const a = t * 2.25 * Math.PI * 2;
      pts.push(new THREE.Vector3(cx + Math.cos(a) * r, funnelY(r - off) + 0.5, cz + Math.sin(a) * r));
    }
    pg.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.3, 5), iron));
  }
  pg.userData.swirl = swirl;
  pg.userData.funnelY = funnelY;
  return pg;
}

/** A horseshoe arch outline, `w` wide and `h` high; `pinch` narrows the opening at the springing. */
function horseshoe(w: number, h: number, pinch: number) {
  const r = w / 2;
  const cy = h - r;
  const extra = Math.asin(Math.min(0.9, pinch * 2)); // how far past the half-circle the arc runs
  const foot = Math.cos(extra) * r;
  const footY = cy - Math.sin(extra) * r;
  const pts: THREE.Vector2[] = [new THREE.Vector2(-foot, 0), new THREE.Vector2(-foot, footY)];
  const n = 24;
  for (let i = 0; i <= n; i++) {
    const a = Math.PI + extra - (i / n) * (Math.PI + 2 * extra);
    pts.push(new THREE.Vector2(Math.cos(a) * r, cy + Math.sin(a) * r));
  }
  pts.push(new THREE.Vector2(foot, footY), new THREE.Vector2(foot, 0));
  return pts;
}

/** A flat band between two arch outlines (outer and inner), open at the bottom. */
function ringShape(outer: THREE.Vector2[], inner: THREE.Vector2[]) {
  return new THREE.Shape([...outer, ...[...inner].reverse()]);
}

let rubbleCache: THREE.MeshStandardMaterial | null = null;
/** Rough rubble facing: irregular stones in mortar, tiled in world feet by UV. */
function rubbleMat() {
  if (rubbleCache) return rubbleCache;
  // Colour map and a matching height map: rounded fieldstones (the plate shows
  // pale, rounded stones laid in dark sunk mortar) on a 512 px tile.
  const S = 512;
  const c = document.createElement('canvas'), h = document.createElement('canvas');
  c.width = c.height = h.width = h.height = S;
  const g = c.getContext('2d')!, hg = h.getContext('2d')!;
  g.fillStyle = '#5d5852';
  g.fillRect(0, 0, S, S);
  hg.fillStyle = '#000';
  hg.fillRect(0, 0, S, S);
  let seed = 5;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const stone = (x: number, y: number, w: number, hh: number, rot: number) => {
    for (const [ox, oy] of [[0, 0], [S, 0], [-S, 0], [0, S], [0, -S]]) {
      const l = 0.78 + rnd() * 0.4, warm = rnd() * 14;
      g.fillStyle = `rgb(${Math.round(172 * l + warm)},${Math.round(166 * l + warm * 0.6)},${Math.round(154 * l)})`;
      g.beginPath(); g.ellipse(x + ox, y + oy, w / 2, hh / 2, rot, 0, Math.PI * 2); g.fill();
      // shading: lit upper-left, darker lower-right, so stones read as rounded
      const gr = g.createRadialGradient(x + ox - w * 0.18, y + oy - hh * 0.2, 1, x + ox, y + oy, Math.max(w, hh) * 0.6);
      gr.addColorStop(0, 'rgba(255,250,240,0.22)'); gr.addColorStop(0.7, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.28)');
      g.fillStyle = gr;
      g.beginPath(); g.ellipse(x + ox, y + oy, w / 2, hh / 2, rot, 0, Math.PI * 2); g.fill();
      const hgr = hg.createRadialGradient(x + ox, y + oy, 1, x + ox, y + oy, Math.max(w, hh) * 0.55);
      hgr.addColorStop(0, '#fff'); hgr.addColorStop(0.75, '#9a9a9a'); hgr.addColorStop(1, '#222');
      hg.fillStyle = hgr;
      hg.beginPath(); hg.ellipse(x + ox, y + oy, w / 2, hh / 2, rot, 0, Math.PI * 2); hg.fill();
    }
  };
  for (let row = 0; row < 22; row++) {
    let x = rnd() * 20;
    const y = row * 23.3 + 12;
    while (x < S) {
      const w = 18 + rnd() * 26, hh = 15 + rnd() * 9;
      stone(x + w / 2, y + (rnd() - 0.5) * 5, w, hh, (rnd() - 0.5) * 0.5);
      x += w + 3 + rnd() * 3;
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  const bt = new THREE.CanvasTexture(h);
  bt.wrapS = bt.wrapT = THREE.RepeatWrapping;
  rubbleCache = new THREE.MeshStandardMaterial({ map: t, bumpMap: bt, bumpScale: 3, roughness: 0.95 });
  return rubbleCache;
}

function pennantTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#9e2a1e';
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#f2e6c8';
  g.font = 'bold 44px Georgia, serif';
  g.textBaseline = 'middle';
  g.fillText('HELL', 26, 66);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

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

function signTexture(text: string) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 220;
  const g = c.getContext('2d')!;
  g.clearRect(0, 0, 1024, 220);
  g.font = 'bold 150px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 14;
  g.strokeStyle = 'rgba(20,8,6,0.85)';
  g.strokeText(text, 512, 116, 980);
  const grad = g.createLinearGradient(0, 40, 0, 190);
  grad.addColorStop(0, '#fff2c8');
  grad.addColorStop(1, '#ffb25a');
  g.fillStyle = grad;
  g.fillText(text, 512, 116, 980);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * The caverns under Hell Gate, an interpretation from the written accounts (no
 * photograph of them survives): plaster caverns of dark red papier-mache with
 * stalactites (Waters, Harper's Weekly, 1905), and the scenes Maxim Gorky saw
 * in 1907, in his order. Visitors walk in through the winged front, up the
 * steps, and round a rock ledge beside the boats' channel:
 *   1. Satan on a rock, rubbing his hands;
 *   2. demons dragging sinners into a trough: a girl admiring her new hat, a man
 *      drinking whiskey, a girl stealing from a purse;
 *   3. grey steam and fluttering tongues of red paper fire;
 *   4. a man lecturing on good behaviour, "monotonously, wearily";
 *   5. an angel on a wire, and Satan diving after the sinners into the pit.
 */
function hellCaverns(
  g: THREE.Group,
  solidL: (x: number, z: number, w: number, d: number, y0: number, y1: number) => void,
  fx: number, FW: number, FD: number, D: number, archW: number,
  m: Record<'rubble' | 'stone' | 'devil' | 'membrane' | 'bone' | 'eyes' | 'cavern' | 'darkRock' | 'ember', THREE.Material>,
) {
  const LY = 4.8; // ledge height: the top of the steps
  const x0 = fx - FW / 2 + 1.5, x1 = fx + FW / 2 - 1.5; // inside the outer walls
  const z0 = -FD - 1, z1 = -D + 4; // front and back of the caverns
  const CH = 26; // cave roof
  const chW = 14; // channel width
  const ledgeIn = chW / 2;
  const add = (o: THREE.Object3D) => { g.add(o); return o; };
  const rockWall = mat('#4a1912', { roughness: 1, flatShading: true, emissive: '#2a0703', emissiveIntensity: 0.6 });
  const paper = mat('#7a2216', { roughness: 1, flatShading: true, emissive: '#3a0a04', emissiveIntensity: 0.7 });
  const water = new THREE.MeshStandardMaterial({ color: '#1a0805', roughness: 0.15, metalness: 0.4, emissive: '#3a0904', emissiveIntensity: 0.5 });
  const fire = new THREE.MeshStandardMaterial({ color: '#ff6a20', emissive: '#ff3a0a', emissiveIntensity: 2.2, roughness: 0.6, side: THREE.DoubleSide });
  const steam = new THREE.MeshBasicMaterial({ color: '#b9a9a2', transparent: true, opacity: 0.18, depthWrite: false });
  let seed = 101;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // --- Shell: outer walls in rubble outside, rock inside; roof ------------------
  const len = z0 - z1, zc = (z0 + z1) / 2;
  add(box(FW, 30, 1.5, m.stone, fx, 0, z1 - 0.75));
  for (const sx of [-1, 1]) add(box(1.5, 30, len + 2, m.stone, fx + sx * (FW / 2 - 0.75), 0, zc));
  add(box(FW, 1.5, len + 2, m.stone, fx, 30, zc));
  solidL(fx, z1 - 0.75, FW, 1.5, 0, 34);
  for (const sx of [-1, 1]) solidL(fx + sx * (FW / 2 - 0.75), zc, 1.5, len + 2, 0, 34);
  // inner cave: lumpy rock boulders all along the walls and a ceiling of stalactites
  const boulder = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 90; i++) {
    const side = i % 3; // 0 left, 1 right, 2 back
    const r = 2.5 + rnd() * 3.5;
    const y = rnd() * (CH - 2);
    let x: number, z: number;
    if (side === 2) { x = x0 + rnd() * (x1 - x0); z = z1 + 1 + rnd() * 1.5; }
    else { x = side === 0 ? x0 + rnd() * 1.6 : x1 - rnd() * 1.6; z = z1 + rnd() * (z0 - z1); }
    const b = new THREE.Mesh(boulder, rockWall);
    b.scale.set(r * (0.6 + rnd() * 0.6), r, r * (0.6 + rnd() * 0.6));
    b.position.set(x, y, z);
    b.rotation.set(rnd() * 3, rnd() * 3, 0);
    add(b);
  }
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, len), rockWall);
  roof.rotation.x = Math.PI / 2;
  roof.position.set(fx, CH, zc);
  add(roof);
  for (let i = 0; i < 70; i++) {
    const s = new THREE.Mesh(new THREE.ConeGeometry(0.6 + rnd() * 1.4, 3 + rnd() * 7, 5), paper);
    s.rotation.x = Math.PI;
    s.position.set(x0 + rnd() * (x1 - x0), CH - 2 - rnd() * 2, z1 + rnd() * len);
    add(s);
  }

  // --- The channel and the ledge ------------------------------------------------
  const cz0 = z0 - 7, cz1 = z1 + 11; // the channel runs between the landing and the back ledge
  const clen = cz0 - cz1;
  const chan = new THREE.Mesh(new THREE.PlaneGeometry(chW, clen), water);
  chan.rotation.x = -Math.PI / 2;
  chan.position.set(fx, 1.2, (cz0 + cz1) / 2);
  add(chan);
  // ledges: rock-faced blocks with a trodden top
  const ledgeTop = mat('#5a2a1f', { roughness: 1 });
  for (const sx of [-1, 1]) {
    const lw = (x1 - x0) / 2 - ledgeIn;
    const lx = fx + sx * (ledgeIn + lw / 2);
    add(box(lw, LY, len, rockWall, lx, 0, zc));
    add(box(lw, 0.15, len, ledgeTop, lx, LY - 0.05, zc));
    // a rope rail on iron stanchions along the channel edge
    for (let z = cz1; z <= cz0; z += 6) add(box(0.25, 3.2, 0.25, m.bone, fx + sx * (ledgeIn + 0.6), LY, z));
    const rope = add(box(0.12, 0.12, clen, mat('#8a6a3a'), fx + sx * (ledgeIn + 0.6), LY + 3, (cz0 + cz1) / 2));
    void rope;
  }
  add(box(x1 - x0, LY, cz0 - z0 + 7 + 0.1, rockWall, fx, 0, (z0 + cz0) / 2)); // front landing (over the boats' return)
  add(box(x1 - x0, 0.15, z0 - cz0, ledgeTop, fx, LY - 0.05, (z0 + cz0) / 2));
  add(box(x1 - x0, LY, cz1 - z1, rockWall, fx, 0, (cz1 + z1) / 2)); // back ledge
  add(box(x1 - x0, 0.15, cz1 - z1, ledgeTop, fx, LY - 0.05, (cz1 + z1) / 2));
  // landing rail across the channel head
  add(box(chW + 1.2, 0.12, 0.12, mat('#8a6a3a'), fx, LY + 3, cz0));
  add(box(chW + 1.2, 0.12, 0.12, mat('#8a6a3a'), fx, LY + 3, cz1));
  // passage walls and ceiling, from the arch to the caverns
  const pz0 = -3, pz1 = z0;
  for (const sx of [-1, 1]) add(box(FW / 2 - archW / 2, 30, pz0 - pz1, m.rubble, fx + sx * (archW / 2 + (FW / 2 - archW / 2) / 2), 0, (pz0 + pz1) / 2));
  add(box(archW, 2, pz0 - pz1, rockWall, fx, 30 - 2, (pz0 + pz1) / 2));

  // walkable: the steps in front, the passage, the landing, both ledges and the back ledge
  g.updateMatrix();
  const inv = g.matrix.clone().invert();
  const v = new THREE.Vector3();
  extraFloors.push((wx, wz) => {
    v.set(wx, 0, wz).applyMatrix4(inv);
    const x = v.x, z = v.z;
    if (x < x0 || x > x1) return null;
    if (z > 9.6 || z < z1) return null;
    if (z > -0.7) return Math.abs(x - fx) <= archW / 2 + 2 ? Math.min(LY, Math.max(0, ((9.6 - z) / 10.3) * LY)) : null;
    if (z > z0) return Math.abs(x - fx) <= archW / 2 - 0.5 ? LY : null;
    if (z > cz0 || z < cz1) return LY;
    return Math.abs(x - fx) >= ledgeIn + 0.8 ? LY : null;
  });
  // keep the walkers (crowd) out of the caverns: they walk the ground grid only
  solidL(fx, zc, x1 - x0, len, 0, 3);

  // --- Scenes, down the left ledge and back up the right ------------------------
  // Scene sites sit on rock shelves across the channel from the ledge... here,
  // in niches in the outer wall beside the ledge, so they are seen up close.
  const sceneZ = (k: number) => cz0 - 8 - k * ((clen - 16) / 2);
  const shelf = (x: number, z: number, w: number, d: number, h: number) => { add(box(w, h, d, rockWall, x, LY, z)); return LY + h; };

  // 1. Satan on a rock, rubbing his hands (left, near the front)
  {
    const z = sceneZ(0), x = x0 + 4;
    const top = shelf(x, z, 7, 9, 3);
    const sat = buildSatan(m.devil, m.membrane, m.bone, m.eyes, 16);
    sat.scale.setScalar(0.32);
    sat.position.set(x + 0.5, top, z);
    sat.rotation.y = Math.PI / 2;
    add(sat);
    solidL(x, z, 7, 9, 0, LY + 12);
  }
  // 2. Demons dragging sinners to the trough (left, the middle)
  const red = mat('#8e1c12', { roughness: 0.7, emissive: '#2a0402', emissiveIntensity: 0.5 });
  const horn = new THREE.ConeGeometry(0.22, 0.9, 5);
  const demon = (x: number, z: number, ry: number) => {
    const d = add(new THREE.Mesh(figure(5.4), red)) as THREE.Mesh;
    d.position.set(x, LY, z); d.rotation.y = ry;
    for (const s of [-1, 1]) { const h = add(new THREE.Mesh(horn, m.bone)); h.position.set(x + s * 0.35, LY + 5.6, z); h.rotation.z = -s * 0.4; }
  };
  {
    const z = sceneZ(1), x = x0 + 4.5;
    const top = shelf(x, z, 8, 18, 0.6);
    // the trough: a long stone pit glowing from below
    add(box(4, 1.6, 14, m.darkRock, x - 1.5, top, z));
    const glowPit = add(new THREE.Mesh(new THREE.PlaneGeometry(3, 13), fire)) as THREE.Mesh;
    glowPit.rotation.x = -Math.PI / 2; glowPit.position.set(x - 1.5, top + 1.65, z);
    const cream = mat('#e9e2d2'), blue = mat('#3f4e6b'), brown = mat('#5a4636');
    // the girl with her new hat, a mirror in her hand
    const g1 = add(new THREE.Mesh(figure(5), cream)); g1.position.set(x + 1.6, top, z - 5); g1.rotation.y = -Math.PI / 2;
    const hat = add(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.15, 14), mat('#b8325a'))); hat.position.set(x + 1.6, top + 5.25, z - 5);
    demon(x + 3.2, z - 6.2, -Math.PI / 2);
    // the man with his whiskey
    const g2 = add(new THREE.Mesh(figure(5.8), brown)); g2.position.set(x + 1.6, top, z); g2.rotation.y = -Math.PI / 2;
    const bottle = add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.9, 6), mat('#3a5a2a', { roughness: 0.2 }))); bottle.position.set(x + 2.4, top + 4.4, z);
    demon(x + 3.2, z + 1.2, -Math.PI / 2);
    // the girl stealing from a purse
    const g3 = add(new THREE.Mesh(figure(5), blue)); g3.position.set(x + 1.6, top, z + 5); g3.rotation.y = -Math.PI / 2;
    const purse = add(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.5, 0.3), mat('#2b1d14'))); purse.position.set(x + 2.3, top + 2.9, z + 5);
    demon(x + 3.2, z + 6.2, -Math.PI / 2);
    solidL(x, z, 8, 18, 0, LY + 8);
  }
  // 3. Steam and red paper fire, across the back of the caverns
  const tongues: THREE.Mesh[] = [];
  {
    const z = z1 + 3;
    for (let i = 0; i < 26; i++) {
      const x = x0 + 2 + (i / 25) * (x1 - x0 - 4);
      const h = 4 + rnd() * 6;
      const t = new THREE.Mesh(new THREE.ConeGeometry(0.9 + rnd() * 0.8, h, 4, 1, true), fire);
      t.position.set(x, LY + h / 2, z + rnd() * 2);
      t.userData.dynamic = true;
      t.userData.h = h;
      t.userData.p = rnd() * 6;
      add(t);
      tongues.push(t);
    }
    for (let i = 0; i < 8; i++) {
      const s = new THREE.Mesh(new THREE.SphereGeometry(3 + rnd() * 3, 10, 8), steam);
      s.position.set(x0 + 3 + rnd() * (x1 - x0 - 6), LY + 8 + rnd() * 8, z + 2 + rnd() * 3);
      s.scale.y = 0.6;
      add(s);
    }
  }
  // 4. The lecturer on a little rock pulpit (right, toward the back)
  {
    const z = sceneZ(1) - 4, x = x1 - 4;
    const top = shelf(x, z, 6, 6, 2.5);
    const lect = add(new THREE.Mesh(statue(5.8, 'none', 'rest'), mat('#2a2826'))); lect.position.set(x, top, z); lect.rotation.y = -Math.PI / 2;
    add(box(1.6, 3.4, 1.4, mat('#6b4a32'), x - 1.8, top, z)); // lectern
    solidL(x, z, 6, 6, 0, LY + 10);
  }
  // 5. The angel on her wire over the channel; Satan diving into the pit (right, near the front)
  let angel: THREE.Object3D;
  {
    const z = sceneZ(0) + 2, x = x1 - 4.5;
    // the pit: a ragged hole glowing red, with Satan plunging head first
    const top = shelf(x, z, 8, 10, 0.4);
    const rim = add(new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.9, 6, 14), m.darkRock)); rim.rotation.x = Math.PI / 2; rim.position.set(x, top + 0.3, z);
    const hole = add(new THREE.Mesh(new THREE.CircleGeometry(2.4, 14), fire)) as THREE.Mesh; hole.rotation.x = -Math.PI / 2; hole.position.set(x, top + 0.25, z);
    const diver = buildSatan(m.devil, m.membrane, m.bone, m.eyes, 14);
    diver.scale.setScalar(0.22);
    diver.rotation.set(Math.PI * 0.85, Math.PI / 2, 0);
    diver.position.set(x, top + 6.5, z);
    add(diver);
    solidL(x, z, 8, 10, 0, LY + 10);
    // the wire across, and the angel hung from it
    add(box(x1 - x0, 0.06, 0.06, mat('#cfc8b8', { metalness: 0.8, roughness: 0.3 }), fx, LY + 15, z - 6));
    angel = add(new THREE.Group());
    const body = new THREE.Mesh(statue(5.2, 'none', 'raised'), mat('#f4efe4', { emissive: '#f4efe4', emissiveIntensity: 0.35 }));
    angel.add(body);
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), mat('#f4efe4', { side: THREE.DoubleSide, emissive: '#f4efe4', emissiveIntensity: 0.35 }));
      wing.position.set(s * 1.8, 4.2, -0.3); wing.rotation.z = s * 0.5;
      angel.add(wing);
    }
    angel.position.set(fx, LY + 15 - 6.4, z - 6);
    angel.rotation.y = Math.PI / 2;
    angel.userData.dynamic = true;
  }

  // --- A boat in the channel ------------------------------------------------------
  const boat = smallBoat(4);
  boat.userData.dynamic = true;
  boat.position.set(fx, 1.2, cz0 - 4);
  add(boat);

  let t = 0;
  return {
    update(dt: number) {
      t += dt;
      for (const f of tongues) {
        const k = 0.75 + 0.25 * Math.sin(t * 7 + f.userData.p) + 0.1 * Math.sin(t * 13 + f.userData.p * 2);
        f.scale.set(1, k, 1);
        f.position.y = LY + (f.userData.h * k) / 2;
      }
      // the angel slides to and fro along her wire
      angel.position.x = fx + Math.sin(t * 0.4) * (ledgeIn + 2);
      // the boat drifts back along the channel, slowly, and starts again
      const u = ((t * 2.2) % (clen - 8)) / (clen - 8);
      boat.position.z = cz0 - 4 - u * (clen - 8);
    },
  };
}
