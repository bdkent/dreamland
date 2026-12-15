import * as THREE from 'three';
import { BuildCtx, mat } from '../kit';
import { Block } from '../siteplan';
import { Frame } from './frame';
import { band, body, bulbRect, facingFor, trim, white } from './common';
import { sign } from './eastside';
import { reliefText, roundArch, statue } from './ornament';

// End of the World, on the west walk.
//
// From "Entrance to 'End of the World,' Dreamland" (3c12924, c.1906) and the
// souvenir book plate p.69: a long front painted all over with storm clouds
// and flames. Toward the south end a great round arch framed in heaped
// billows of cloud, with a colossal angel lying along its crown, wings spread
// and trumpet raised; through it, Dante's "human forest" of pale writhing
// trunks under dark foliage. A carved band of falling figures runs down from
// the arch. Toward the north end a lower grotto arch fringed with rock, and
// above it a big panel of night sky (moon and stars) in a heavy carved frame
// with winged cherub heads at top and bottom; a plain door with a transom
// beside it. Another small arch and panel at the far south end. A deep
// moulded cornice on modillions crowns the whole front.

export function buildEndOfWorld(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = b.h, z = D / 2;
  body(f, H - 2, mat('#d9d0bd'), mat('#9b917f'), 6);
  const staff = white();
  const cloud = mat('#e3dccd', { roughness: 0.95 });
  const rock = mat('#c9bfab', { roughness: 1, flatShading: true });
  // Facade face east, so local -x is south: the big arch sits south of centre.
  const big = { x: -W * 0.16, w: 26, h: 31 };
  const grotto = { x: W * 0.2, w: 19, h: 21 };
  const far = { x: -W / 2 + 10, w: 10, h: 15 };
  const arches = [big, grotto, far];
  const s = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(W / 2, H), new THREE.Vector2(-W / 2, H)]);
  for (const a of arches) s.holes.push(new THREE.Path(roundArch(a.w, a.h, a.x, 0)));
  const geo = new THREE.ExtrudeGeometry(s, { depth: 2, bevelEnabled: false, curveSegments: 16 });
  geo.translate(0, 0, -2);
  const uv = geo.attributes.uv, pos = geo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + W / 2) / W, pos.getY(i) / H);
  f.mesh(geo, new THREE.MeshStandardMaterial({ map: stormMural(), roughness: 0.95 }), 0, 0, z);

  // Cornice on modillions, frieze band, pilaster at the north end
  band(f, W + 2, H - 4.4, z, trim(), 1.2, 1.6);
  for (let x = -W / 2 + 1; x < W / 2; x += 2.2) f.box(0.8, 1.2, 2.2, trim(), x, H - 3.2, z + 1);
  band(f, W + 3, H - 2, z, trim(), 2, 3.4);
  f.box(W + 3.4, 0.6, 3.8, trim(), 0, H, z + 1.7);
  f.bulbLine(-W / 2, H + 0.8, z + 3.6, W / 2, H + 0.8, z + 3.6, 1.6);
  f.box(4, H - 4.4, 1.4, trim(), W / 2 - 2, 0, z + 0.5);
  f.box(W, 3, 1.2, mat('#cfc6b3'), 0, 0, z + 0.4); // plinth

  // Openings: dark interiors
  for (const a of arches) {
    f.box(a.w + 2, a.h + 2, 0.5, mat('#24221e'), a.x, 0, z - 9);
    for (const sx of [-1, 1]) f.box(0.6, a.h - a.w / 2, 7, mat('#4d4840'), a.x + sx * (a.w / 2 - 0.3), 0, z - 5.5);
    f.box(a.w, 0.3, 7, mat('#4a443c'), a.x, 0, z - 5.5);
    f.solid(a.x, z - 9, a.w, 1, 0, a.h);
  }

  // --- The great arch: cloud billows, human forest, the angel ------------------
  const ring = (a: { x: number; w: number; h: number }, r0: number, r1: number, m: THREE.Material, n: number, out: number) => {
    const pts = roundArch(a.w + out * 2, a.h + out, a.x, 0, n).slice(1, -1);
    pts.forEach((p, i) => {
      const r = r0 + ((i * 7919) % 13) / 12 * (r1 - r0);
      const g = m === rock ? new THREE.IcosahedronGeometry(r, 1) : new THREE.SphereGeometry(r, 9, 7);
      const msh = f.mesh(g, m, p.x, p.y, z + 0.6 + ((i * 31) % 5) * 0.2);
      msh.rotation.set(i, i * 2, 0);
      if (m === cloud) msh.scale.set(1.15, 0.85, 0.7);
    });
  };
  ring(big, 1.5, 2.6, cloud, 26, 2.2);
  ring(big, 1.1, 1.9, cloud, 34, 4.6);
  f.bulbPath(roundArch(big.w, big.h, big.x, 0).slice(1, -1), z + 2.6, 1.3);
  // the human forest: pale twisted trunks under a dark canopy
  for (let i = 0; i < 9; i++) {
    const tx = big.x - big.w / 2 + 2 + (i * (big.w - 4)) / 8;
    const th = big.h - 6 - (i % 3) * 2;
    const trunk = new THREE.CylinderGeometry(0.55, 1.0, th, 7, 6);
    const p = trunk.attributes.position;
    for (let k = 0; k < p.count; k++) { const y = p.getY(k); p.setX(k, p.getX(k) + Math.sin(y * 0.45 + i) * 0.5); p.setZ(k, p.getZ(k) + Math.cos(y * 0.35 + i * 2) * 0.4); }
    trunk.computeVertexNormals();
    f.mesh(trunk, mat('#bdb3a2'), tx, th / 2, z - 2.5 - (i % 3) * 1.8);
    for (let k = 0; k < 3; k++) f.sphere(2.4 + (k % 2), mat('#3b4033'), tx + (k - 1) * 1.8, th + 0.5 + (k % 2) * 1.2, z - 3 - (i % 3) * 1.8, 7).scale.set(1.3, 0.8, 1);
  }
  // a carved band of falling figures running down from the crown to the right (3c12924)
  for (let k = 0; k < 9; k++) {
    const t = k / 8;
    const x = big.x + big.w / 2 + 3 + t * 9, y = big.h + 4 - t * 24;
    const fig = f.mesh(statue(3.4), staff, x, y, z + 0.6);
    fig.rotation.z = 0.9 + (k % 3) * 0.6;
    f.sphere(1.3, cloud, x + 1.2, y - 1, z + 0.4, 7);
  }
  // the angel lying along the crown, wings spread, trumpet to her lips
  const ay = big.h + 3.6;
  const angel = f.mesh(statue(11, 'none', 'raised'), staff, big.x - 3, ay, z + 2.2);
  angel.rotation.set(0, 0, 1.15);
  f.mesh(new THREE.ConeGeometry(0.55, 6, 8, 1, true), mat('#d9c48a', { metalness: 0.5, roughness: 0.4 }), big.x - 9.8, ay + 6.8, z + 2.6).rotation.z = 1.9;
  // the wings fan out far past the arch, as in "The West Walk and Hippodrome" (3b47618, 1908)
  for (const sd of [-1, 1]) wing(f, staff, big.x - 1 + sd * 0.8, ay + 4.5, z + 1.4, sd, 1.9);
  f.bulbLine(big.x - 14, ay + 1, z + 3.4, big.x + 12, ay + 1, z + 3.4, 1.4);

  // --- The grotto arch with the night-sky panel over it -------------------------
  ring(grotto, 0.9, 1.7, rock, 24, 1.6);
  for (let i = 0; i < 8; i++) { // stalactites fringing the opening
    const t = (i + 0.5) / 8, a = Math.PI - t * Math.PI;
    const r = grotto.w / 2 - 0.6;
    f.mesh(new THREE.ConeGeometry(0.5, 2.6 + (i % 3), 5), rock, grotto.x + Math.cos(a) * r, grotto.h - grotto.w / 2 + Math.sin(a) * r - 1.2, z - 0.4).rotation.x = Math.PI;
  }
  f.bulbPath(roundArch(grotto.w, grotto.h, grotto.x, 0).slice(1, -1), z + 2, 1.3);
  const px = grotto.x, py = grotto.h + 4.5, pw = 26, ph = 16;
  skyPanel(f, px, py, pw, ph, z, cloud, staff);
  // a pale statue in the grotto mouth, as in the photograph
  f.mesh(statue(7), staff, grotto.x - grotto.w / 2 + 2.2, 0, z - 1);
  // door with a transom, and its cornice
  const dx = grotto.x + grotto.w / 2 + 8;
  f.box(6.4, 9.6, 0.6, trim(), dx, 0, z + 0.2);
  f.box(5.4, 7, 0.4, mat('#ece6d8'), dx, 0, z + 0.5);
  f.box(5.4, 1.6, 0.4, mat('#3a3d42'), dx, 7.4, z + 0.5);
  f.box(8, 0.8, 1.6, trim(), dx, 9.6, z + 0.6);

  // --- The small arch and panel at the far south end ----------------------------
  ring(far, 0.7, 1.2, cloud, 16, 1.2);
  skyPanel(f, far.x, far.h + 3.5, 12, 12, z, cloud, staff);
  f.bulbPath(roundArch(far.w, far.h, far.x, 0).slice(1, -1), z + 1.6, 1.3);

  // the show's name over the great arch, in raised letters on the frieze
  f.mesh(reliefText('THE END OF THE WORLD', 2.4, 0.3, { maxWidth: W * 0.5 }), mat('#5b5244'), 0, H - 4, z + 0.8);
  sign(f, 'ACCORDING TO THE DREAM OF DANTE', 18, 1.4, big.x, 1.2, z - 8.6, { bg: '#2b2620', fg: '#e8d9b0', font: 'bold 60px Georgia, serif' });
  f.finish();
}

/** A big panel of night sky in a heavy carved frame, a winged cherub head at top and bottom. */
function skyPanel(f: Frame, px: number, py: number, pw: number, ph: number, z: number, carve: THREE.Material, staff: THREE.Material) {
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: nightSky(), roughness: 1 }));
  sky.position.set(px, py + ph / 2, z + 0.15);
  f.add(sky);
  // carved frame: a band of crowded knobs (foliage and figures) round the panel
  const edge = [{ x: px - pw / 2, y: py }, { x: px - pw / 2, y: py + ph }, { x: px + pw / 2, y: py + ph }, { x: px + pw / 2, y: py }, { x: px - pw / 2, y: py }];
  for (let i = 1; i < edge.length; i++) {
    const a = edge[i - 1], b = edge[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y), n = Math.round(len / 1.1);
    for (let k = 0; k < n; k++) {
      const t = k / n;
      f.sphere(0.75 + ((k * 13) % 5) * 0.08, carve, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, z + 0.6, 6);
    }
  }
  for (const [cy, up] of [[py + ph + 0.8, 1], [py - 0.6, -1]] as const) {
    f.sphere(1.3, staff, px, cy, z + 1.4, 10);
    for (const sd of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const fe = f.box(3.6 - k * 0.6, 0.7, 0.3, staff, px + sd * (2.2 + k * 0.3), cy - 0.2 + up * k * 0.45, z + 1.1 - k * 0.05);
        fe.rotation.z = sd * (0.25 + k * 0.18) * up;
      }
    }
  }
  bulbRect(f, px, py - 1.4, pw + 3.6, ph + 2.8, z + 1.6, 1.6);
}

/** A spread wing of three ranks of feathers, side `sd` (+-1). */
function wing(f: Frame, m: THREE.Material, x: number, y: number, z: number, sd: number, sc = 1) {
  const feather = (len: number, w: number) => {
    const s = new THREE.Shape();
    s.moveTo(0, -w / 2); s.quadraticCurveTo(len * 0.7, -w * 0.6, len, 0); s.quadraticCurveTo(len * 0.7, w * 0.6, 0, w / 2); s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false, curveSegments: 4 });
  };
  const ranks: [number, number, number, number][] = [[12, 1.3, 10, 0], [8, 1.2, 9, 0.6], [4.5, 1.1, 8, 1.1]];
  for (const [len, w, n, dz] of ranks) {
    const g = feather(len * sc, w * Math.sqrt(sc));
    for (let k = 0; k < n; k++) {
      const a = 0.15 + (k / (n - 1)) * (sc > 1 ? 1.3 : 1.05); // fan from level to steeply raised
      const msh = f.mesh(g, m, x, y + k * 0.1, z + dz * 0.4);
      msh.rotation.set(0, sd < 0 ? Math.PI : 0, a);
      msh.position.x += sd * Math.cos(a) * (dz * 2.5 * sc);
      msh.position.y += Math.sin(a) * (dz * 2.5 * sc);
    }
  }
}

let mural: THREE.Texture | null = null;
/** Storm clouds rolling over the front, a glow of fire low down toward the north end. */
function stormMural() {
  if (mural) return mural;
  const Wd = 1024, Ht = 256;
  const c = document.createElement('canvas');
  c.width = Wd; c.height = Ht;
  const g = c.getContext('2d')!;
  const hash = (x: number, y: number) => { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); };
  const noise = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi), b = hash(xi + 1, yi), cc = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (cc - a) * v + (a - b - cc + d) * u * v;
  };
  const fbm = (x: number, y: number) => { let t = 0, amp = 0.5, fr = 1; for (let o = 0; o < 5; o++) { t += amp * noise(x * fr, y * fr); amp *= 0.5; fr *= 2.1; } return t; };
  const img = g.createImageData(Wd, Ht);
  for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) {
    const n = fbm(x / 70, y / 45);
    const lit = Math.max(0, fbm(x / 70 + 0.15, y / 45 - 0.2) - n) * 6;
    let v = 175 + n * 80 + lit * 50 - (y / Ht) * 20;
    v = Math.max(120, Math.min(250, v));
    // a fire glow low down toward the north (right-hand) end
    const fire = Math.max(0, (x / Wd - 0.55) * 2) * Math.max(0, (y / Ht - 0.45) * 2) * fbm(x / 30, y / 20);
    const i = (y * Wd + x) * 4;
    img.data[i] = Math.min(255, v + fire * 120); img.data[i + 1] = Math.min(255, v * 0.97 + fire * 40); img.data[i + 2] = v * 0.92 - fire * 30; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  mural = new THREE.CanvasTexture(c);
  mural.colorSpace = THREE.SRGBColorSpace;
  return mural;
}

let sky: THREE.Texture | null = null;
function nightSky() {
  if (sky) return sky;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 160;
  const g = c.getContext('2d')!;
  const grad = g.createLinearGradient(0, 0, 0, 160);
  grad.addColorStop(0, '#6d7486'); grad.addColorStop(1, '#a8acb4');
  g.fillStyle = grad; g.fillRect(0, 0, 256, 160);
  g.fillStyle = 'rgba(225,228,232,0.45)';
  for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse((i * 61) % 256, 100 + ((i * 37) % 50), 34, 14, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#fbf6e0';
  for (let i = 0; i < 22; i++) { const x = (i * 89) % 250, y = (i * 47) % 90; g.beginPath(); for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, r = k % 2 ? 1.4 : 3.4; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
  g.beginPath(); g.arc(150, 40, 12, 0.6, Math.PI * 1.6); g.arc(156, 36, 10, Math.PI * 1.6, 0.6, true); g.fill();
  g.beginPath(); g.arc(200, 70, 9, 0, Math.PI * 2); g.fill();
  sky = new THREE.CanvasTexture(c);
  sky.colorSpace = THREE.SRGBColorSpace;
  return sky;
}
