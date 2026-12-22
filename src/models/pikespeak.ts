import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { INDOOR_LOD, ridersMesh } from '../look/crowd';
import { eye, registerRide } from '../rides';
import { rng } from './carving';
import { Frame } from './frame';
import { glow, lit, parts } from './interior';
import { cloth, room } from './playhouse';

// Inside the Pike's Peak Railway.
//
// J. Stanton: a train climbed up and round a great mountain, ran through
// caverns and over steep crags, and out over grades toward the sea and back.
// No picture of the inside is known. The mountain, the line's course and the
// painted Rockies round the walls are ours. The line climbs the east side,
// tunnels through the summit at the Surf Avenue end and falls down the west.

const LINE: [number, number, number][] = [
  [-12, 1.6, 97], [0, 1.6, 97], [12, 1.6, 97], [24, 1.8, 90], [29, 3, 74], [28, 6, 44], [29, 9, 12], [27, 12, -20], [29, 15, -52], [23, 17, -80], [8, 18, -90],
  [-8, 17, -82], [-15, 14, -56], [-13, 10, -28], [-14.5, 12, -3], [-22, 8, 21], [-29, 5.5, 47], [-29, 2.6, 76], [-23, 1.7, 91],
];
const G = 32;
/** North of z = STEP the hall is narrower: Creation's building stands against its west side, up to x = WEST. */
const STEP = 9, WEST = -21.4;

/** The whole hall on the frame f: floor, walls, mountain, line and trains. */
export function pikesPeak(f: Frame, w: number, door: { x: number; z: number; w: number; h: number }, z1: number, h: number) {
  const r = rng(1806), hw = w / 2, z0 = door.z;
  room(f, { x: 0, w, z0: z0 - 0.2, z1, h, wall: '#7f97a8', floor: '#5b4a38', ceiling: '#6f8fae', door, plain: true });

  // --- the line ---
  const curve = new THREE.CatmullRomCurve3(LINE.map(([x, y, z]) => new THREE.Vector3(x, y, z)), true, 'centripetal');
  curve.arcLengthDivisions = 800;
  const L = curve.getLength(), N = 420;
  const pts = Array.from({ length: N }, (_, i) => curve.getPointAt(i / N));
  const side = (i: number) => { const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N]; return new THREE.Vector3(b.z - a.z, 0, a.x - b.x).normalize(); };
  /** Nearest place on the line: how far off, and its height. */
  const near = (x: number, z: number) => {
    let d = 1e9, y = 0;
    for (const p of pts) { const q = (p.x - x) ** 2 + (p.z - z) ** 2; if (q < d) { d = q; y = p.y; } }
    return { d: Math.sqrt(d), y };
  };
  const bump = (v: number, a: number, b: number, e: number) => THREE.MathUtils.smoothstep(v, a, a + e) * (1 - THREE.MathUtils.smoothstep(v, b - e, b));
  /** Gorges that the line crosses on trestles: how deep the ground is cut, 0 to 1. */
  const gorge = (x: number, z: number) => (x > 0 ? bump(z, 24, 60, 9) : bump(z, 14, 44, 8)) * THREE.MathUtils.smoothstep(Math.abs(x), 7, 15);

  // --- the mountain: one craggy ground over the hall, cut into a shelf for the line ---
  const wob = (x: number, z: number) => 0.9 * Math.sin(x * 0.21 + z * 0.13) * Math.cos(z * 0.17 - x * 0.09) + 0.55 * (1 - 2 * Math.abs(Math.sin(x * 0.19 - z * 0.24 + 1))) + 0.4 * Math.sin(x * 0.47 + z * 0.39) * Math.sin(z * 0.52 - x * 0.2);
  const height = (x: number, z: number) => {
    const n = near(x, z), k = wob(x, z);
    const mx = x - 8 * (1 - THREE.MathUtils.smoothstep(z, -5, 30));
    const massif = 26 * Math.exp(-(((mx / 15) ** 2 + ((z + 36) / 46) ** 2) ** 1.5)) + 13 * Math.exp(-(((x - 2) / 14) ** 2 + ((z - 50) / 17) ** 2)) + k * 2.2;
    const outer = x > 24 || x < (z < STEP ? -17 : -24) || z < -78 ? n.y * 0.72 + k * 1.3 : 0;
    let y = Math.max(massif, outer, 1 + 0.5 * k);
    y = THREE.MathUtils.lerp(n.y - 0.75, y, THREE.MathUtils.smoothstep(n.d, 3, 7.5));
    y = THREE.MathUtils.lerp(y, 0.1 + 0.3 * k, gorge(x, z));
    // the station end is flat floor
    return Math.min(h - 1.5, y * (1 - THREE.MathUtils.smoothstep(z, 78, 90)) - 0.6 * THREE.MathUtils.smoothstep(z, 82, 92));
  };
  const nx = 50, nz = 128, zg = 95;
  const land = new THREE.PlaneGeometry(w - 0.1, zg - z1, nx, nz).rotateX(-Math.PI / 2).translate(0, 0, (zg + z1) / 2);
  const p = land.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  const idx0 = land.index!.array, keepIdx: number[] = [];
  for (let i = 0; i < idx0.length; i += 3) if (![0, 1, 2].every((k) => p.getX(idx0[i + k]) < WEST && p.getZ(idx0[i + k]) < STEP)) keepIdx.push(idx0[i], idx0[i + 1], idx0[i + 2]);
  land.setIndex(keepIdx);
  const rock = land.toNonIndexed();
  rock.computeVertexNormals();
  const vp = rock.attributes.position, vn = rock.attributes.normal, col = new Float32Array(vp.count * 3), c = new THREE.Color();
  for (let i = 0; i < vp.count; i += 3) {
    const y = (vp.getY(i) + vp.getY(i + 1) + vp.getY(i + 2)) / 3, up = vn.getY(i), q = r() * 0.1;
    if (up > 0.6 && y > 19) c.set('#f1f3f4'); else if (up > 0.72 && y < 8 && y > 0.7) c.set('#7c8450'); else if (up > 0.78 && y < 14) c.set('#94885e'); else c.set(y > 14 ? '#a89c92' : '#a4836a');
    c.offsetHSL(0, 0, q - 0.05);
    for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
  }
  rock.setAttribute('color', new THREE.BufferAttribute(col, 3));
  rock.deleteAttribute('uv');
  const rockM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, emissive: '#4a4038', emissiveIntensity: 0.75 });
  rockM.userData.noLook = true;
  const tinted = (g: THREE.BufferGeometry) => { const m = new THREE.Mesh(g, rockM); m.castShadow = m.receiveShadow = true; m.userData.dynamic = true; return f.add(m, true); };
  tinted(rock);

  // --- caverns: rough rock over the line, lit by lamps among crystals and stalactites ---
  const caves: [number, number][] = [[0.405, 0.585], [0.79, 0.868]], shells: THREE.BufferGeometry[] = [];
  const inside = parts(), lamps = ['#8fd0e8', '#e8a05c', '#b99ae0'].map((q) => lit(q, 1.1)), stone = lit('#9c8878', 0.25);
  for (const [a, b] of caves) {
    const n = Math.round((b - a) * L / 2.2), m = 13, pos: number[] = [], idx: number[] = [];
    for (let i = 0; i <= n; i++) {
      const at = curve.getPointAt(a + ((b - a) * i) / n), t = curve.getTangentAt(a + ((b - a) * i) / n), s = new THREE.Vector3(t.z, 0, -t.x).normalize();
      for (let k = 0; k <= m; k++) {
        const g = (k / m) * Math.PI * 1.16 - 0.08 * Math.PI, R = 5.4 + r() * 1.1 + (i % n === 0 ? 0.7 : 0);
        pos.push(at.x + s.x * Math.cos(g) * R * 0.98, k % m === 0 ? at.y - 6 : Math.min(h - 0.4, at.y + 1.2 + Math.sin(g) * R * 1.12), at.z + s.z * Math.cos(g) * R * 0.98);
      }
      if (i % 3 === 1 && i < n) for (const q of [-1, 1]) {
        const lx = at.x + s.x * q * 3.9, lz = at.z + s.z * q * 3.9, m2 = lamps[(i + (q > 0 ? 1 : 0)) % 3];
        for (let k = 0; k < 3; k++) inside.add(new THREE.ConeGeometry(0.28, 1.4 + r() * 1.3, 5).rotateZ((r() - 0.5) * 0.8).rotateX((r() - 0.5) * 0.6), m2, lx + (r() - 0.5) * 0.9, at.y + 0.3, lz + (r() - 0.5) * 0.9);
        inside.add(new THREE.ConeGeometry(0.4, 1.8 + r(), 6).rotateX(Math.PI), stone, at.x + s.x * q * (2.4 + r()), at.y + 6.1, at.z + s.z * q * (2.4 + r()));
      }
    }
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const q = i * (m + 1) + k; idx.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    const flat = g.toNonIndexed(), cc = new Float32Array(flat.attributes.position.count * 3);
    for (let i = 0; i < cc.length; i += 9) { c.set(flat.attributes.position.getY(i / 3) > 21 ? '#e4e6e6' : '#8f7866').offsetHSL(0, 0, r() * 0.1 - 0.05); for (let k = 0; k < 3; k++) c.toArray(cc, i + k * 3); }
    flat.setAttribute('color', new THREE.BufferAttribute(cc, 3)); flat.computeVertexNormals();
    shells.push(flat);
  }
  rockM.side = THREE.DoubleSide;
  tinted(mergeGeometries(shells)!);
  const deco = new THREE.Group(); deco.userData.dynamic = true; inside.into(deco); f.add(deco, true);

  // --- track: rails, ties, and trestles where the ground falls away ---
  const steel = lit('#8d8f90', 0.3, { metalness: 0.6, roughness: 0.35 }), tie = lit('#6b4a30', 0.26), timber = lit('#8a6a44', 0.28);
  for (const s of [-1, 1]) f.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.filter((_, i) => i % 3 === 0).map((q, i) => q.clone().addScaledVector(side(i * 3), s * 1.25)), true), 420, 0.11, 5, true), steel);
  const wood = parts(), P = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
  const bar = (geo: THREE.BufferGeometry, m: THREE.Material, at: THREE.Vector3, ry: number, rx = 0) => wood.add(geo.applyMatrix4(P.compose(new THREE.Vector3(), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')), one)), m, at.x, at.y, at.z);
  for (let i = 0; i < N; i++) {
    const q = pts[i], b = pts[(i + 1) % N], ry = Math.atan2(b.x - q.x, b.z - q.z), sl = Math.atan2(q.y - b.y, Math.hypot(b.x - q.x, b.z - q.z));
    bar(new THREE.BoxGeometry(3.4, 0.22, 0.5), tie, q.clone().setY(q.y - 0.2), ry, sl);
    const gd = height(q.x, q.z), drop = q.y - gd;
    if (i % 5 === 0 && drop > 1.6 && q.z < 82) {
      const s = side(i);
      bar(new THREE.BoxGeometry(4, 0.5, 0.6), timber, q.clone().setY(q.y - 0.6), ry);
      for (const k of [-1, 1]) bar(new THREE.CylinderGeometry(0.2, 0.24, drop, 6), timber, q.clone().addScaledVector(s, k * 1.5).setY(gd + drop / 2 - 0.5), ry);
      bar(new THREE.BoxGeometry(0.2, Math.hypot(3, drop - 1), 0.2).rotateZ(Math.atan2(3, drop - 1)), timber, q.clone().setY(gd + drop / 2 - 0.4), ry);
    }
  }
  const tg = new THREE.Group(); tg.userData.dynamic = true; wood.into(tg); f.add(tg, true);

  // --- water: a fall down the crag and rapids through each gorge ---
  const foam = document.createElement('canvas'); foam.width = 128; foam.height = 256;
  { const g = foam.getContext('2d')!; g.fillStyle = '#5b98a8'; g.fillRect(0, 0, 128, 256); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(240,250,250,${0.15 + r() * 0.5})`; g.fillRect(r() * 128, r() * 256, 1 + r() * 4, 10 + r() * 40); } }
  const wt = new THREE.CanvasTexture(foam); wt.colorSpace = THREE.SRGBColorSpace; wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
  const water = new THREE.MeshStandardMaterial({ map: wt, emissiveMap: wt, emissive: '#ffffff', emissiveIntensity: 0.4, roughness: 0.3 });
  water.userData.noLook = true;
  const wave: { m: THREE.Mesh; base: Float32Array }[] = [];
  for (const [s, zc, width] of [[1, 42, 13], [-1, 29, 10]]) {
    // a strip that starts high on the crag and drops to the gorge floor
    const strip = new THREE.PlaneGeometry(width, 1, 8, 30), q = strip.attributes.position, uv = strip.attributes.uv;
    for (let i = 0; i < q.count; i++) {
      const v = 0.5 - q.getY(i), u = q.getX(i), x = s * (4 + v * (hw - 4.2)), zz = zc + u * (0.35 + 0.65 * THREE.MathUtils.smoothstep(v, 0.1, 0.4));
      q.setXYZ(i, x, Math.max(0.65, height(x, zz) + 0.55), zz); uv.setXY(i, u / 8, -v * 5);
    }
    strip.computeVertexNormals();
    water.side = THREE.DoubleSide;
    const m = new THREE.Mesh(strip, water); m.receiveShadow = true; m.userData.dynamic = true; f.add(m, true);
    wave.push({ m, base: (q.array as Float32Array).slice() });
  }

  // --- firs on the lower slopes, a summit house on the peak ---
  const trees: THREE.BufferGeometry[] = [];
  const tintG = (g: THREE.BufferGeometry, q: string) => { const n = g.toNonIndexed(); n.deleteAttribute('uv'); c.set(q); const a = new Float32Array(n.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) c.toArray(a, i); n.setAttribute('color', new THREE.BufferAttribute(a, 3)); return n; };
  for (let i = 0; i < 900 && trees.length < 420; i++) {
    const x = (r() - 0.5) * (w - 4), z = z1 + 4 + r() * 176, y = height(x, z);
    if ((x < WEST + 2 && z < STEP + 2) || near(x, z).d < 5.2 || y > 15 || gorge(x, z) > 0.2 || Math.abs(height(x + 1.2, z) - y) > 2.2) continue;
    if (caves.some(([a, b]) => { for (let u = a; u <= b; u += 0.01) { const q = curve.getPointAt(u); if (Math.hypot(q.x - x, q.z - z) < 10) return true; } return false; })) continue;
    const s = 0.7 + r() * 0.8, g = ['#2f4a30', '#3a5636', '#46603c'][i % 3];
    trees.push(tintG(new THREE.CylinderGeometry(0.14 * s, 0.2 * s, 1.4 * s, 5).translate(x, y + 0.4 * s, z), '#4b3626'));
    for (let k = 0; k < 3; k++) trees.push(tintG(new THREE.ConeGeometry((1.35 - k * 0.36) * s, 2.1 * s, 7).translate(x, y + (1.8 + k * 1.2) * s, z), g));
  }
  tinted(mergeGeometries(trees)!);
  let top = { x: 0, y: 0, z: 0 };
  for (let z = -70; z < 10; z += 1.5) for (let x = 0; x < 16; x += 1.5) { const y = height(x, z); if (y > top.y) top = { x, y, z }; }
  f.box(4.4, 2.6, 3, lit('#b9a88c', 0.34), top.x, Math.min(top.y - 0.6, h - 4.6), top.z); f.box(5, 0.3, 3.6, lit('#7a4a34', 0.3), top.x, Math.min(top.y - 0.6, h - 4.6) + 2.6, top.z);
  for (const s of [-1, 1]) f.box(0.8, 1, 0.1, glow(), top.x + s * 1.2, Math.min(top.y - 0.6, h - 4.6) + 0.9, top.z + 1.55);

  // --- the painted Rockies round the walls, and at the station end the plains and the sea ---
  const panorama = (seed: number) => cloth(2048, 300, (g) => {
    const q = rng(seed), s = g.createLinearGradient(0, 0, 0, 300);
    s.addColorStop(0, '#6f9fc6'); s.addColorStop(0.6, '#cfdde0'); s.addColorStop(1, '#f0dfba'); g.fillStyle = s; g.fillRect(0, 0, 2048, 300);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,252,244,.4)'; g.beginPath(); g.ellipse(q() * 2048, 20 + q() * 80, 40 + q() * 60, 6 + q() * 10, 0, 0, 7); g.fill(); }
    for (const [base, amp, dark, snow] of [[150, 105, '#7f8fa8', 1], [200, 80, '#7b7f86', 1], [240, 50, '#75766a', 0]] as [number, number, string, number][]) {
      for (let x = -100; x < 2150;) {
        const wd = 110 + q() * 150, y = base - amp * (0.4 + q() * 0.6), m = x + wd * (0.35 + q() * 0.3);
        g.fillStyle = dark; g.beginPath(); g.moveTo(x - 40, 300); g.lineTo(m, y); g.lineTo(x + wd + 40, 300); g.fill();
        g.fillStyle = 'rgba(30,40,60,.18)'; g.beginPath(); g.moveTo(m, y); g.lineTo(x + wd + 40, 300); g.lineTo(m + 12, 300); g.fill();
        if (snow) { g.fillStyle = '#f3f5f5'; g.beginPath(); g.moveTo(m, y); g.lineTo(m + 20, y + 32); g.lineTo(m + 9, y + 26); g.lineTo(m + 2, y + 42); g.lineTo(m - 8, y + 27); g.lineTo(m - 18, y + 34); g.fill(); }
        x += wd * 0.7;
      }
    }
    g.fillStyle = '#4c5f3f'; for (let i = 0; i < 700; i++) { const x = q() * 2048, y = 262 + q() * 38, t = 5 + q() * 9; g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x, y - t); g.lineTo(x + 3, y); g.fill(); }
  }, 0.55);
  const len = z0 - z1, zm = (z0 + z1) / 2;
  const west = panorama(9), cut = (n: number, from: number) => { const g = new THREE.PlaneGeometry(n, h), q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setX(i, (from + q.getX(i) * n) / len); return g; };
  f.mesh(cut(z0 - STEP, 0), west, -hw + 0.1, h / 2, (z0 + STEP) / 2, Math.PI / 2);
  f.mesh(cut(WEST + hw, z0 - STEP), west, (WEST - hw) / 2, h / 2, STEP, 0);
  f.mesh(cut(STEP - z1, z0 - STEP + WEST + hw), west, WEST, h / 2, (STEP + z1) / 2, Math.PI / 2);
  f.box(w - 0.4, 0.05, len - 0.4, lit('#9cc3dc', 0.5), 0, h - 0.08, zm);
  f.mesh(new THREE.PlaneGeometry(len, h), panorama(17), hw - 0.1, h / 2, zm, -Math.PI / 2);
  f.mesh(new THREE.PlaneGeometry(w, h), panorama(23), 0, h / 2, z1 + 0.15);

  // over the platform, the same range again round the door
  const front = new THREE.Shape([[-hw, 0], [-5, 0], [-5, 11], [5, 11], [5, 0], [hw, 0], [hw, h], [-hw, h]].map(([a, b]) => new THREE.Vector2(a, b))), fg = new THREE.ShapeGeometry(front), fu = fg.attributes.uv;
  for (let i = 0; i < fu.count; i++) fu.setXY(i, (fu.getX(i) + hw) / len, fu.getY(i) / h);
  f.mesh(fg, west, 0, 0, z0 - 0.7, Math.PI);

  // --- the station ---
  const deck = lit('#7a5a3c', 0.28), cream = lit('#e9dcbd', 0.38), red = lit('#8c2f2b', 0.32), gold = lit('#c89a43', 0.4, { metalness: 0.4, roughness: 0.4 });
  f.box(w - 0.4, 0.16, z0 - 100.2, deck, 0, 0.12, (z0 + 100.2) / 2 - 0.2);
  // a rail along the platform's edge, open in the middle where people board
  for (const s of [-1, 1]) {
    const a = 7, b = hw - 0.6;
    for (let x = a; x <= b; x += 2.6) f.cyl(0.09, 0.11, 3.2, red, s * x, 0.2, 100.4, 7);
    f.box(b - a, 0.18, 0.24, red, (s * (a + b)) / 2, 3.3, 100.4); f.box(b - a, 0.12, 0.14, red, (s * (a + b)) / 2, 1.8, 100.4);
    f.solid((s * (a + b)) / 2, 100.4, b - a, 0.6, 0, h);
    for (const x of [8, 24]) { f.cyl(0.22, 0.3, 11, cream, s * x, 0.2, 102.4, 10); f.box(0.7, 0.4, 0.7, gold, s * x, 11, 102.4); f.solid(s * x, 102.4, 0.9, 0.9, 0, 12); f.sphere(0.45, glow(), s * x, 9.6, 103.2, 10); }
  }
  f.solid(0, (z1 + 99.4) / 2, w, 99.4 - z1, 0, h); // nobody walks on the line or the mountain
  f.box(w - 8, 0.4, 9, red, 0, 11.4, 104.6); f.box(w - 8, 1.6, 0.3, cream, 0, 11.2, 100);
  const board = cloth(1024, 72, (g) => { g.fillStyle = '#2c2a26'; g.fillRect(0, 0, 1024, 72); g.fillStyle = '#f2dc9a'; g.font = 'bold 48px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText("MANITOU STATION  ·  TRAINS FOR PIKE'S PEAK", 512, 38, 960); }, 0.6);
  f.mesh(new THREE.PlaneGeometry(22, 1.5), board, 0, 12.05, 104.6 + 4.6);
  for (const s of [-1, 1]) { f.box(8, 0.3, 1.4, deck, s * 20, 1.5, 114.6); f.box(8, 1.6, 0.2, deck, s * 20, 1.8, 115.3); for (const k of [-1, 1]) f.box(0.3, 1.4, 1.3, deck, s * 20 + k * 3.6, 0.2, 114.6); f.solid(s * 20, 114.6, 8, 1.6, 0, 5); }
  f.add(ridersMesh([
    { x: -21.5, y: 1.75, z: 114.6, ry: Math.PI }, { x: -19.4, y: 1.75, z: 114.6, ry: Math.PI }, { x: 18.6, y: 1.75, z: 114.6, ry: Math.PI }, { x: -11, y: 0.3, z: 104, ry: Math.PI, standing: true }, { x: -13.2, y: 0.3, z: 104.4, ry: 2.8, standing: true },
    { x: 13, y: 0.3, z: 104.2, ry: 3.4, standing: true }, { x: 9.8, y: 0.3, z: 105.6, ry: -2.1, standing: true, suit: '#26364f', sex: 'man' },
  ], 1806, INDOOR_LOD), true);
  for (const q of [[-11, 104], [-13.2, 104.4], [13, 104.2], [9.8, 105.6]]) f.solid(q[0], q[1], 1.2, 1.2, 0, 6);

  // --- the train: three open cars ---
  const CAR = 7.6, body = lit('#8f2f28', 0.3), black = lit('#2b2826', 0.2, { metalness: 0.4, roughness: 0.5 });
  const cars = [0, 1, 2].map((n) => {
    const g = new THREE.Group(), q = parts();
    g.userData.dynamic = true;
    q.box(3.3, 0.35, 6.9, black, 0, 0.45, 0); q.box(3.2, 1.9, 0.3, body, 0, 0.8, 3.3); q.box(3.2, 2.7, 0.3, body, 0, 0.8, -3.3);
    for (const s of [-1, 1]) { q.box(0.22, 1.6, 6.8, body, s * 1.6, 0.8, 0); q.box(0.3, 0.14, 6.9, gold, s * 1.6, 2.4, 0); for (const k of [-2.2, 2.2]) q.add(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 14).rotateZ(Math.PI / 2), black, s * 1.25, 0.42, k); }
    for (const k of [1.7, -0.5, -2.7]) { q.box(3, 0.3, 1.1, tie, 0, 2.05, k); q.box(3, 1.4, 0.2, tie, 0, 2.3, k - 0.6); }
    if (n === 0) { q.add(new THREE.SphereGeometry(0.4, 12, 9), glow(), 0, 2.1, 3.7); q.add(new THREE.CylinderGeometry(0.5, 0.42, 0.5, 12).rotateX(Math.PI / 2), gold, 0, 2.1, 3.5); }
    q.into(g);
    const seats = [1.7, -0.5, -2.7].flatMap((k) => [-0.75, 0.75].map((x) => ({ x, y: 2.35, z: k, ry: 0 }))).filter((_, i) => !(n === 0 && i < 2) && !(n === 2 && i === 4));
    g.add(ridersMesh(seats, 77 + n, INDOOR_LOD));
    f.add(g, true);
    return g;
  });
  const seat = eye(cars[0], 0, 5.1, 1.7, Math.PI);

  // --- running it: a steady pull to the summit, then down by gravity, and a wait at the station ---
  const S0 = 19.6, WAIT = 9; // S0: where the first car stands
  let s = S0, v = 0, wait = 3, trip = false, clock = 0;
  const at = new THREE.Vector3(), ahead = new THREE.Vector3();
  const place = () => cars.forEach((g, i) => {
    const u = (((s - i * CAR) % L) + L) % L;
    curve.getPointAt((((u - 2) % L) + L) % L / L, at); curve.getPointAt(((u + 2) % L) / L, ahead);
    g.position.copy(at).add(ahead).multiplyScalar(0.5);
    g.position.y -= 0.02;
    g.rotation.set(-Math.atan2(ahead.y - at.y, Math.hypot(ahead.x - at.x, ahead.z - at.z)), Math.atan2(ahead.x - at.x, ahead.z - at.z), 0, 'YXZ');
  });
  place();
  const stand = f.w(0, 0.3, 103.5), look = f.w(0, 0.3, 97), yaw = Math.atan2(stand.x - look.x, stand.z - look.z);
  registerRide({
    id: 'pikes-peak',
    name: "Pike's Peak Railway",
    note: 'Up and round the mountain, through the caverns, and down over the crags.',
    board: [{ x: stand.x, y: stand.y, z: stand.z, r: 11 }],
    stand: { ...stand, yaw },
    exit: { ...stand, yaw },
    begin() { s = S0; v = 0; wait = 2; trip = true; },
    seat: () => (trip ? seat : null),
  });
  return {
    /** True while the visitor is in the seat, so that it runs on wherever they are. */
    riding: () => trip,
    update(dt: number) {
      clock += dt;
      wt.offset.y = clock * 0.55;
      if (wait > 0) { wait -= dt; return; }
      const left = L + S0 - s;
      const slope = -Math.sin(cars[1].rotation.x);
      // the cable holds it to a walk uphill; downhill it runs free, against a little drag
      const pull = slope > 0.01 && s < L * 0.52 ? (9 - v) * 1.4 : -G * slope * 0.9 - v * 0.09 + (v < 9 ? (9 - v) * 1.2 : 0);
      v = Math.max(0.6, Math.min(30, v + pull * dt));
      if (left < 46) v = Math.min(v, Math.max(1, Math.sqrt(2 * 7 * Math.max(0, left)))); // brakes
      s += v * dt;
      if (s >= L + S0 - 0.05) { s = S0; v = 0; wait = WAIT; trip = false; }
      place();
    },
  };
}
