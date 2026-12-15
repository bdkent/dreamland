import * as THREE from 'three';
import { BuildCtx, mat } from '../kit';
import { Block } from '../siteplan';
import { Frame } from './frame';
import { arcade, awning, band, body, bulbRect, dark, facingFor, flag, gold, trim, white } from './common';
import {
  bulbText, figure, frustum, gableRoof, hipRoof, ribbedGlobe, roundArch, scenery, signMat, tiled, windowsMat,
} from './ornament';

// The east side of the park: the Shows row, Coasting Through Switzerland,
// Fighting the Flames, Pompeii, Roller Skating, the Bathing Pavilion, the
// Japanese building and Pike's Peak. Sources are named on each builder.

/** A painted sign board facing +z. */
export function sign(f: Frame, text: string, w: number, h: number, x: number, y: number, z: number, opts: Parameters<typeof signMat>[1] = {}) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), signMat(text, { w: 1024, h: Math.max(64, Math.round((1024 * h) / w)), ...opts }));
  m.position.set(x, y + h / 2, z);
  f.add(m);
  return m;
}

/** Spell a word in bulbs on the facade plane. */
export function bulbWord(f: Frame, text: string, height: number, x: number, y: number, z: number, maxWidth = Infinity, spacing = 1.2) {
  for (const p of bulbText(text, height, spacing, maxWidth)) f.bulb(x + p.x, y + p.y, z);
}

/** Painted rock mountain, as on the scenic railway sheds. */
function mountain(f: Frame, r: number, h: number, x: number, y: number, z: number, snow = true) {
  const rock = mat('#8b8377', { roughness: 1, flatShading: true });
  const geo = new THREE.ConeGeometry(r, h, 7, 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const yy = p.getY(i);
    if (yy < h / 2 - 0.1 && yy > -h / 2 + 0.1) { p.setX(i, p.getX(i) * (0.85 + ((i * 37) % 10) / 30)); p.setZ(i, p.getZ(i) * (0.85 + ((i * 53) % 10) / 30)); }
  }
  geo.computeVertexNormals();
  f.mesh(geo, rock, x, y + h / 2, z);
  if (snow) f.mesh(new THREE.ConeGeometry(r * 0.32, h * 0.32, 7), mat('#f4f2ec', { flatShading: true }), x, y + h - h * 0.16, z);
}

// --- Coasting Through Switzerland ---------------------------------------------
// From 4a17572 (1905): a plain white front opening almost entirely into a
// gilded proscenium, the painted Alps visible on the stage behind, with the
// name lettered across the top and a narrow ornamental tower at one side.
export function buildSwitzerland(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = b.h, z = D / 2;
  body(f, H - 4, mat('#e9e2d2'), mat('#a59b88'), 20);
  const ow = Math.min(44, W - 10), oh = 27;
  // Front wall with the proscenium opening (elliptical top corners)
  const hole = [new THREE.Vector2(-ow / 2, 2)];
  for (let i = 0; i <= 8; i++) { const a = Math.PI - (i / 8) * (Math.PI / 2); hole.push(new THREE.Vector2(-ow / 2 + 6 + Math.cos(a) * 6, 2 + oh - 6 + Math.sin(a) * 6)); }
  for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 - (i / 8) * (Math.PI / 2); hole.push(new THREE.Vector2(ow / 2 - 6 + Math.cos(a) * 6, 2 + oh - 6 + Math.sin(a) * 6)); }
  hole.push(new THREE.Vector2(ow / 2, 2));
  const s = new THREE.Shape([new THREE.Vector2(-W / 2, 0), new THREE.Vector2(W / 2, 0), new THREE.Vector2(W / 2, H), new THREE.Vector2(-W / 2, H)]);
  s.holes.push(new THREE.Path(hole));
  const geo = new THREE.ExtrudeGeometry(s, { depth: 3, bevelEnabled: false });
  geo.translate(0, 0, -3);
  f.mesh(geo, white(), 0, 0, z);
  // Gilded frame: a band following the opening
  const frame = new THREE.Shape(hole.map((p) => new THREE.Vector2(p.x * 1.07, p.y * 1.04 - 0.1)));
  frame.holes.push(new THREE.Path(hole));
  const fg = new THREE.ExtrudeGeometry(frame, { depth: 0.8, bevelEnabled: false });
  f.mesh(fg, gold(), 0, 0, z);
  f.bulbPath(hole.slice(1, -1), z + 0.9, 1.4);
  // Stage: floor, painted Alps at the back, a little train on its track
  f.box(ow, 2, 16, mat('#6d5f4c'), 0, 0, z - 10);
  const alps = new THREE.Mesh(new THREE.PlaneGeometry(ow + 2, oh + 2), new THREE.MeshStandardMaterial({ map: scenery('alps'), roughness: 1 }));
  alps.position.set(0, 2 + oh / 2, z - 17);
  f.add(alps);
  f.box(ow + 4, oh + 4, 1, dark(), 0, 0, z - 18);
  for (let i = 0; i < 3; i++) f.box(6, 3.5, 4, mat(['#7b2f25', '#2f4b6b', '#7b2f25'][i]), -8 + i * 7, 2.4, z - 8);
  f.box(ow, 0.4, 1.2, mat('#3b3a37'), 0, 2, z - 8);
  // Sign band and art nouveau crest
  sign(f, 'COASTING THROUGH SWITZERLAND', W - 6, 4, 0, oh + 4, z + 0.1, { fg: '#3d3020', font: 'bold 70px Georgia, serif' });
  const crest = new THREE.Mesh(new THREE.CircleGeometry(9, 24, 0, Math.PI), white());
  crest.position.set(0, H, z - 1.4);
  f.add(crest);
  f.mesh(new THREE.TorusGeometry(9, 0.5, 6, 24, Math.PI), gold(), 0, H, z - 1);
  bulbRect(f, 0, 0.5, W - 1, H - 0.5, z + 0.3, 2);
  // Narrow ornamental tower at the south corner
  const tx = W / 2 - 4;
  f.box(8, H + 22, 8, white(), tx, 0, z - 4);
  for (const y of [H, H + 12, H + 22]) f.box(9.4, 1, 9.4, trim(), tx, y, z - 4);
  f.mesh(ribbedGlobe(3.6), white(), tx, H + 26, z - 4);
  f.mesh(new THREE.ConeGeometry(0.5, 4, 6), gold(), tx, H + 31.5, z - 4);
  f.bulbLine(tx - 4.2, 1, z + 0.3, tx - 4.2, H + 22, z + 0.3, 1.6);
  f.solid(tx, z - 4, 8, 8, 0, H + 30);
  // Alpine peaks over the long shed behind
  for (const [mx, mz, r, h] of [[-8, -D * 0.1, 22, 46], [10, -D * 0.28, 18, 38], [-4, -D * 0.42, 16, 30]]) mountain(f, r, h, mx, H - 6, mz);
  f.finish();
}

// --- Fighting the Flames -------------------------------------------------------
// From 4a12422 (1905, looking along the front) and 4a17576: a long front with
// a ground floor of shops under striped awnings; above, a plain wall lettered
// FIGHTING and FLAMES in bulbs, with helmeted firemen standing on brackets; a
// cresting of scrolled cartouches; a tall centre tower with an arched panel and
// two globe finials, and globe-topped towers at each end. From 4a17579: inside,
// bleachers face a cobbled street of painted buildings and the iron "hotel".
export function buildFlames(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = b.h, z = D / 2;
  const fd = 24; // depth of the front building
  const wall = white();
  const cream = mat('#ece4d3');
  f.box(W, H, fd, wall, 0, 0, z - fd / 2);
  f.solid(0, z - fd / 2, W, fd, 0, H + 6);
  // Ground floor: shop fronts under awnings
  const nShops = Math.round(W / 12);
  arcade(f, { width: W, y: 0, height: 14, n: nShops, archW: W / nShops - 3, archH: 10, z: z + 0.5, depth: 1.2, recess: 2, kind: 'square', wall: cream, back: mat('#4a3f35') });
  for (let i = 0; i < nShops; i++) {
    const x = -W / 2 + (W / nShops) * (i + 0.5);
    if (Math.abs(x) > 10) awning(f, x, 12.5, z + 0.6, W / nShops - 2.4, 6, 3);
  }
  band(f, W + 1, 14, z, trim(), 1.2, 2);
  f.bulbLine(-W / 2, 15.4, z + 1.8, W / 2, 15.4, z + 1.8, 1.6);
  // Lettering and firemen
  const half = W / 2 - 10;
  bulbWord(f, 'FIGHTING', 7, -10 - half / 2, 27, z + 0.4, half - 8);
  bulbWord(f, 'FLAMES', 8, 10 + half / 2, 27, z + 0.4, half - 8);
  sign(f, 'FIGHTING', half - 10, 7, -10 - half / 2, 27, z + 0.2, { fg: '#8c6a2a', font: 'bold 150px Georgia, serif', h: 140 });
  sign(f, 'FLAMES', half - 10, 8, 10 + half / 2, 27, z + 0.2, { fg: '#8c6a2a', font: 'bold 150px Georgia, serif', h: 140 });
  const fireman = figure(5.4);
  for (let x = -W / 2 + 6; x < W / 2 - 4; x += 9) {
    if (Math.abs(x) < 12) continue;
    f.box(2.6, 0.6, 2, cream, x, 18.2, z + 1);
    f.mesh(fireman, cream, x, 18.8, z + 1);
  }
  // Cresting: scrolled cartouches with small figures
  band(f, W + 1, H - 1.4, z, trim(), 1.4, 2);
  const scroll = new THREE.TorusGeometry(1.6, 0.45, 6, 12, Math.PI);
  for (let x = -W / 2 + 3; x < W / 2 - 2; x += 6) {
    if (Math.abs(x) < 12) continue;
    f.mesh(scroll, cream, x - 1.3, H + 0.2, z - 0.2);
    f.mesh(scroll, cream, x + 1.3, H + 0.2, z - 0.2);
    f.box(1.6, 2.6, 1, cream, x, H, z - 0.2);
    f.mesh(figure(2.8), cream, x, H + 2.4, z - 0.2);
  }
  f.bulbLine(-W / 2, H + 0.3, z + 0.9, W / 2, H + 0.3, z + 0.9, 1.6);
  // Towers: centre (tall, twin globes) and the two ends
  const tower = (x: number, w: number, h: number, twin: boolean) => {
    f.box(w, h, w, wall, x, 0, z - w / 2 + 1);
    const niche = mat('#c4baa6');
    f.box(w - 5, h - 22, 0.6, niche, x, 18, z + 1.05);
    f.mesh(new THREE.CircleGeometry((w - 5) / 2, 16, 0, Math.PI), niche, x, h - 4, z + 1.06);
    for (let y = 24; y < h - 8; y += 9) f.box(w - 8, 4.5, 0.3, dark(), x, y, z + 1.4);
    f.box(w + 1.6, 1.2, w + 1.6, trim(), x, h - 4 + (w - 5) / 2 + 1, z - w / 2 + 1);
    const top = h - 4 + (w - 5) / 2 + 2.2;
    if (twin) {
      for (const s of [-1, 1]) {
        f.box(4.5, 8, 4.5, wall, x + s * (w / 2 - 2.3), top, z - w / 2 + 1);
        f.mesh(ribbedGlobe(3), wall, x + s * (w / 2 - 2.3), top + 10.6, z - w / 2 + 1);
      }
      f.mesh(new THREE.LatheGeometry([[0.01, 0], [2.4, 0], [2.6, 2], [1.8, 4.5], [0.6, 6.5], [0.01, 7]].map(([r, y]) => new THREE.Vector2(r, y)), 12), gold(), x, top, z - w / 2 + 1);
    } else {
      f.mesh(ribbedGlobe(w * 0.36), wall, x, top + w * 0.3, z - w / 2 + 1);
    }
    f.bulbLine(x - w / 2 - 0.2, 1, z + 1.2, x - w / 2 - 0.2, top, z + 1.2, 1.5);
    f.bulbLine(x + w / 2 + 0.2, 1, z + 1.2, x + w / 2 + 0.2, top, z + 1.2, 1.5);
    f.bulbPath(roundArch(w - 5, h - 22, x, 18).slice(1, -1), z + 1.2, 1.5);
    f.solid(x, z - w / 2 + 1, w, w, 0, top + 12);
  };
  tower(0, 18, 78, true);
  tower(-W / 2 + 6, 12, 56, false);
  tower(W / 2 - 6, 12, 56, false);
  // Behind the front: the fire arena (open to the sky, seen from the tower)
  const az0 = z - fd, az1 = -D / 2;
  const ad = az0 - az1;
  for (const s of [-1, 1]) f.box(1.5, 28, ad, mat('#d6cdbb'), s * (W / 2 - 0.75), 0, (az0 + az1) / 2);
  f.box(W, 28, 1.5, mat('#d6cdbb'), 0, 0, az1 + 0.75);
  f.solid(0, (az0 + az1) / 2, W, ad, 0, 30);
  // bleachers facing the street
  for (let r = 0; r < 10; r++) f.box(W * 0.8, 1.8 * (r + 1), 2.6, mat('#7b6a55'), 0, 0, az0 - 1.3 - (9 - r) * 2.6);
  f.box(W * 0.8, 1, 2.6 * 10, mat('#5d4f3f'), 0, 18, az0 - 13);
  // cobbled street
  f.box(W - 3, 0.3, ad - 30, mat('#8f877a', { roughness: 1 }), 0, 0, az1 + (ad - 30) / 2);
  // painted street of buildings along the back wall
  const streetTex = scenery('street');
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(W - 4, 50), new THREE.MeshStandardMaterial({ map: streetTex, roughness: 1 }));
  backdrop.position.set(0, 25, az1 + 2);
  f.add(backdrop);
  // the iron hotel, six stories, and its neighbors
  const hz = az1 + 22;
  f.box(36, 70, 26, windowsMat(6, 6, '#a79c8c', '#2a2622'), 0, 0, hz);
  f.box(37, 1.2, 27, mat('#6b5f52'), 0, 70, hz);
  for (let y = 12; y < 70; y += 11.5) f.box(10, 0.4, 3, mat('#30302e'), 6, y, hz + 14);
  for (const [x, w, h] of [[-40, 22, 46], [-25, 12, 52], [27, 16, 50], [44, 18, 40]]) f.box(w, h, 16, windowsMat(Math.round(w / 6), Math.round(h / 10), '#9b8c7a'), x, 0, hz + 2);
  f.finish();
}

// --- The Shows row -------------------------------------------------------------
// The east walk's small shows, from 4a17574, 4a12422 and 4a17576 (1905) and
// "Along the walk in Dreamland" (3b47619, 1908): a castle front, a Moorish
// front with onion domes (ILLUSIONS), an open stage under a pediment, and
// poster-covered arched fronts. The names are ones legible in those photos.
export function buildShows(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = b.h, z = D / 2;
  body(f, H - 8, mat('#e3dac6'), mat('#9d927f'), 10);
  const fronts: [string, 'castle' | 'moorish' | 'stage' | 'arched' | 'gabled'][] = [
    ['BALTIMORE FIRE', 'castle'],
    ['ILLUSIONS', 'moorish'],
    ["HOOLIGAN'S DREAM", 'stage'],
    ['MOWGLI THE MISSING LINK', 'arched'],
    ['TEMPTATIONS OF ST. ANTHONY', 'gabled'],
  ];
  const fw = W / fronts.length;
  fronts.forEach(([name, kind], i) => {
    const x = -W / 2 + fw * (i + 0.5);
    showFront(f, kind, name, x, fw - 1, H, z);
  });
  f.finish();
}

function showFront(f: Frame, kind: string, name: string, x: number, w: number, H: number, z: number) {
  const wall = white();
  const posters = [mat('#b9563f'), mat('#c99a3e'), mat('#466087')];
  const entry = (ew: number, eh: number, kindA: 'round' | 'square' = 'round') =>
    arcade(f, { x, width: w, y: 0, height: H - 6, n: 1, archW: ew, archH: eh, z, depth: 2, recess: 5, kind: kindA, wall, back: dark(), bulbs: 1.4 });
  const posterRow = (y: number) => {
    for (const s of [-1, 1]) for (let k = 0; k < 2; k++) f.box(3.4, 5, 0.3, posters[(k + (s > 0 ? 1 : 0)) % 3], x + s * (w / 2 - 4 - k * 4.6), y, z + 0.2);
  };
  switch (kind) {
    case 'castle': {
      entry(12, 15);
      f.box(w, 2, 3, wall, x, H - 6, z - 1);
      for (let k = -w / 2 + 1; k < w / 2; k += 3.2) f.box(1.8, 2.6, 2.6, wall, x + k, H - 4, z - 1);
      // round crenellated tower
      const tx = x + w / 2 - 9;
      f.cyl(8, 8, H + 18, wall, tx, 0, z - 8, 20);
      f.cyl(9, 8.4, 3, wall, tx, H + 18, z - 8, 20);
      for (let a = 0; a < 12; a++) f.box(2, 3, 1.6, wall, tx + Math.cos((a / 12) * Math.PI * 2) * 8.4, H + 21, z - 8 + Math.sin((a / 12) * Math.PI * 2) * 8.4, -(a / 12) * Math.PI * 2);
      f.cyl(2.2, 2.2, 10, wall, tx + 4, H + 18, z - 10, 10);
      f.mesh(new THREE.ConeGeometry(2.8, 8, 10), mat('#6d5a4a'), tx + 4, H + 32, z - 10);
      for (let y = 8; y < H + 14; y += 9) f.box(1.2, 3.4, 0.4, dark(), tx, y, z + 0.05);
      flag(f, tx + 4, H + 36, z - 10, 10);
      f.solid(tx, z - 8, 16, 16, 0, H + 24);
      sign(f, name, w - 8, 3.2, x - 4, H - 10, z + 0.2, { bg: '#2c3b52', fg: '#f4ead0', font: 'bold 64px Georgia, serif' });
      break;
    }
    case 'moorish': {
      entry(14, 18);
      for (const s of [-1, 1]) {
        const tx = x + s * (w / 2 - 6);
        f.box(9, H + 8, 9, wall, tx, 0, z - 4.5);
        f.box(10, 1, 10, trim(), tx, H + 8, z - 4.5);
        f.mesh(new THREE.LatheGeometry([[0.01, 0], [4.4, 0], [5.6, 2.5], [5.4, 5], [3.4, 8], [1.2, 10.5], [0.3, 12], [0.01, 12.5]].map(([r, y]) => new THREE.Vector2(r, y)), 16), mat('#d6cdb8', { metalness: 0.3, roughness: 0.5 }), tx, H + 9, z - 4.5);
        f.mesh(new THREE.ConeGeometry(0.3, 4, 6), gold(), tx, H + 23, z - 4.5);
        f.bulbLine(tx, H + 9, z + 0.3, tx, H + 9 + 11, z - 2.5, 1.2);
      }
      const dome = new THREE.Mesh(new THREE.SphereGeometry(8, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat('#d6cdb8', { metalness: 0.3, roughness: 0.5 }));
      dome.position.set(x, H - 6, z - 12);
      f.add(dome);
      sign(f, name, w - 22, 4, x, H - 10, z + 0.2, { bg: '#5a2a2a', fg: '#f4e3b4', font: 'bold 110px Georgia, serif' });
      posterRow(5);
      break;
    }
    case 'stage': {
      // open stage under a pediment, as in 4a17574
      arcade(f, { x, width: w, y: 0, height: H, n: 1, archW: w - 12, archH: H - 10, sill: 3, z, depth: 2, recess: 14, kind: 'square', wall, back: mat('#3c342c'), bulbs: 1.6 });
      f.box(w - 12, 3, 14, mat('#7a6650'), x, 0, z - 8);
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(w / 2 + 1, w / 2 + 1, 2, 3, 1), wall);
      ped.rotation.z = Math.PI / 2;
      ped.rotation.y = Math.PI / 2;
      ped.scale.set(0.24, 1, 1);
      ped.position.set(x, H + 2, z - 1);
      f.add(ped);
      sign(f, name, w - 16, 3, x, H - 8, z + 0.2, { fg: '#3a2c1c', font: 'bold 70px Georgia, serif' });
      for (let k = 0; k < 5; k++) f.mesh(figure(3.2), mat('#c9b18f'), x - 8 + k * 4, 3, z - 9);
      break;
    }
    case 'arched': {
      entry(16, 20);
      f.mesh(new THREE.TorusGeometry(9.2, 0.7, 8, 20, Math.PI), trim(), x, 11.5, z + 0.2);
      posterRow(4);
      posterRow(11);
      sign(f, name, w - 6, 3.4, x, H - 5, z + 0.2, { bg: '#7b2a22', fg: '#f6ecd0', font: 'bold 52px Georgia, serif' });
      break;
    }
    default: {
      entry(12, 15);
      // stepped gable
      for (let k = 0; k < 4; k++) f.box(w - k * 8, 3, 2, wall, x, H - 6 + k * 3, z - 1);
      f.mesh(ribbedGlobe(1.6), gold(), x, H + 7.6, z - 1);
      sign(f, name, w - 6, 3, x, H - 10.5, z + 0.2, { bg: '#2d2a24', fg: '#f2d78a', font: 'bold 52px Georgia, serif' });
      posterRow(5);
    }
  }
  bulbRect(f, x, 0.5, w - 0.6, H - 6.5, z + 0.5, 2.2);
}

// --- Destruction of Pompeii ---------------------------------------------------
// From 4a12418 and 4a17571 (1905, from the Chutes): a long colonnade of tall
// Ionic columns under a plain entablature lettered "...OF POMPEII", with a
// painted volcano scene rising behind.
export function buildPompeii(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = 34, z = D / 2;
  const stone = white();
  body(f, H, mat('#e7dfcd'), mat('#a39985'), 14);
  const cw = Math.min(W - 20, 150);
  f.box(cw + 4, 3, 16, mat('#ded5c1'), 0, 0, z - 8);
  f.box(cw, H - 3, 1, mat('#c96f4f'), 0, 3, z - 13); // Pompeian red wall behind the columns
  const n = Math.round(cw / 11);
  const capital = new THREE.BoxGeometry(3.6, 1, 3.2);
  const volute = new THREE.CylinderGeometry(0.75, 0.75, 3.4, 10);
  volute.rotateX(Math.PI / 2);
  for (let i = 0; i <= n; i++) {
    const x = -cw / 2 + (cw / n) * i;
    f.box(3.6, 1, 3.6, stone, x, 3, z - 2);
    f.cyl(1.15, 1.3, H - 9, stone, x, 4, z - 2, 14);
    f.mesh(capital, stone, x, H - 4.5, z - 2);
    for (const s of [-1, 1]) f.mesh(volute, stone, x + s * 1.6, H - 5.2, z - 2);
    f.bulbLine(x, 4, z - 0.6, x, H - 5, z - 0.6, 2);
  }
  f.box(cw + 4, 5, 16, stone, 0, H - 4, z - 8);
  f.box(cw + 5, 1, 17, trim(), 0, H + 1, z - 8);
  sign(f, 'FALL OF POMPEII', cw * 0.55, 3.4, 0, H - 3.4, z + 0.05, { fg: '#2f271d', font: 'bold 80px Georgia, serif' });
  f.bulbLine(-cw / 2 - 2, H + 2.2, z + 0.5, cw / 2 + 2, H + 2.2, z + 0.5, 1.5);
  f.bulbLine(-cw / 2 - 2, H - 4, z + 0.5, cw / 2 + 2, H - 4, z + 0.5, 1.5);
  // Vesuvius, built up in painted staff over the auditorium behind
  const vr = Math.min(D * 0.45, 44);
  const cone = new THREE.CylinderGeometry(vr * 0.2, vr, vr * 0.9, 12, 3, true);
  const p = cone.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 0.88 + ((i * 41) % 13) / 50; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); }
  cone.computeVertexNormals();
  f.mesh(cone, mat('#5a514b', { flatShading: true, roughness: 1 }), 0, H + vr * 0.45, -D / 2 + vr + 2);
  const crater = new THREE.Mesh(new THREE.CircleGeometry(vr * 0.2, 12), mat('#c2581f', { emissive: '#ff6a1a', emissiveIntensity: 0.6 }));
  crater.rotation.x = -Math.PI / 2;
  crater.position.set(0, H + vr * 0.9 - 0.5, -D / 2 + vr + 2);
  f.add(crater, true);
  f.finish();
}

// --- Roller Skating -----------------------------------------------------------
// Named on the 1907 atlas; no photograph found. Modeled as the usual rink of the
// day: a long barrel-roofed hall with a clerestory, a lunette in the gable.
export function buildSkating(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = b.h - 8, z = D / 2;
  f.box(W, H, D, windowsMat(Math.round(D / 10), 2), 0, 0, 0);
  f.solid(0, 0, W, D, 0, H + W / 2);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(W / 2 + 1, W / 2 + 1, D + 2, 24, 1, false, -Math.PI / 2, Math.PI), mat('#a7a39a', { metalness: 0.3, roughness: 0.6 }));
  roof.rotation.x = Math.PI / 2;
  roof.scale.set(1, 1, 0.45);
  roof.position.set(0, H, 0);
  f.add(roof);
  // front: gable wall with a lunette and a sign
  const gable = new THREE.Mesh(new THREE.CircleGeometry(W / 2 + 1, 24, 0, Math.PI), white());
  gable.scale.y = 0.45;
  gable.position.set(0, H, z + 0.3);
  f.add(gable);
  arcade(f, { width: W, y: 0, height: H, n: 3, archW: 10, archH: 14, z: z + 0.8, depth: 0.8, recess: 0, kind: 'round', wall: white(), bulbs: 1.6 });
  f.mesh(new THREE.CircleGeometry(9, 20, 0, Math.PI), dark(), 0, H + 1, z + 0.4);
  f.mesh(new THREE.TorusGeometry(9, 0.6, 6, 20, Math.PI), gold(), 0, H + 1, z + 0.6);
  sign(f, 'ROLLER SKATING', W * 0.6, 3.4, 0, H - 5.5, z + 0.9, { fg: '#2e2a22', font: 'bold 72px Georgia, serif' });
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI; f.bulb(Math.cos(a) * (W / 2 + 1.2), H + Math.sin(a) * (W / 2 + 1.2) * 0.45, z + 0.8); }
  flag(f, 0, H + W * 0.225, z - 1, 14);
  f.finish();
}

// --- Bathing Pavilion ----------------------------------------------------------
// From 4a17571 and 4a12418 (1905): a long two-storey pavilion on the beach with
// a covered veranda and broad steps down to the sand, "BATHING PAVILION"
// lettered along the eaves.
export function buildBathing(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const z = D / 2;
  const clap = tiled('clapboard', [W / 6, 3]);
  f.box(W - 16, 22, D - 16, clap, 0, 0, 0);
  f.mesh(hipRoof(W - 10, D - 10, 10), mat('#8a7a66'), 0, 22, 0);
  f.solid(0, 0, W - 14, D - 14, 0, 34);
  // two-storey veranda all round
  const veranda = (y: number) => {
    f.box(W, 0.8, D, mat('#cfc2a8'), 0, y, 0);
    for (let x = -W / 2 + 1; x <= W / 2 - 1; x += 8) for (const s of [-1, 1]) f.cyl(0.4, 0.4, 10.6, white(), x, y + 0.8, s * (D / 2 - 1), 6);
    for (let zz = -D / 2 + 9; zz <= D / 2 - 9; zz += 8) for (const s of [-1, 1]) f.cyl(0.4, 0.4, 10.6, white(), s * (W / 2 - 1), y + 0.8, zz, 6);
  };
  veranda(0);
  veranda(11);
  f.box(W, 0.6, D, mat('#cfc2a8'), 0, 22, 0);
  f.balustrade(white(), -W / 2 + 1, z - 1, W / 2 - 1, z - 1, 11.8);
  f.balustrade(white(), -W / 2 + 1, -z + 1, W / 2 - 1, -z + 1, 11.8);
  sign(f, 'BATHING PAVILION', W * 0.5, 3, 0, 18.6, z + 0.1, { bg: '#f1ebdc', fg: '#2a3c55', font: 'bold 70px Georgia, serif' });
  // central cupola
  f.box(12, 8, 12, white(), 0, 30, 0);
  f.mesh(hipRoof(14, 14, 6), mat('#8a7a66'), 0, 38, 0);
  flag(f, 0, 44, 0, 12, '#2c4a7a');
  f.bulbLine(-W / 2, 22.6, z + 0.3, W / 2, 22.6, z + 0.3, 2);
  f.bulbLine(-W / 2, 11.6, z + 0.3, W / 2, 11.6, z + 0.3, 2);
  // steps down to the sand on the seaward end
  for (let k = 0; k < 4; k++) f.box(30, 1, 3, mat('#d8ccb2'), W / 2 + 1.5 + k * 3, 0, 0);
  f.finish();
}

// --- The Japanese building (Air Ship) --------------------------------------------
// From 4a17576 "Air Ship Building" (1905): a two-storey front of red-brown posts
// with patterned panels, a balcony along the upper floor, tiled hip roofs with a
// central gabled bay, and a five-tiered pagoda with a spiral finial. Santos-
// Dumont's airship was shown inside.
export function buildJapanese(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const z = D / 2;
  const post = mat('#6e3524');
  const panel = mat('#c9a35b');
  const plaster = mat('#efe6d0');
  const tiles = tiled('tiles', [6, 3]);
  const H1 = 13, H2 = 24;
  f.box(W - 4, H2, D - 6, plaster, 0, 0, -3);
  f.solid(0, 0, W, D, 0, H2 + 10);
  // posts and panels across the front
  for (let x = -W / 2 + 2; x <= W / 2 - 2; x += 12) {
    f.box(2.2, H2, 2.2, post, x, 0, z - 1);
    f.box(1.6, H2 - 4, 0.3, panel, x, 2, z + 0.15);
  }
  f.box(W, 1.2, 4, post, 0, H1, z - 1);
  f.balustrade(post, -W / 2 + 2, z + 0.5, W / 2 - 2, z + 0.5, H1 + 1.2, 1.4);
  f.box(W - 4, H1 - 1, 0.5, mat('#3d332b'), 0, 0, z - 3);
  f.box(W - 4, H2 - H1 - 2, 0.5, mat('#8c7a62'), 0, H1 + 1, z - 3);
  // bell-cast hip roofs over the wings and a gabled centre bay
  f.mesh(frustum(W + 6, D + 2, W - 2, D - 8, 2.5), tiles, 0, H2, -2);
  f.mesh(hipRoof(W - 2, D - 8, 9), tiles, 0, H2 + 2.5, -2);
  f.box(30, 8, 10, plaster, 0, H2 - 2, z - 3);
  f.mesh(frustum(36, 16, 30, 10, 2), tiles, 0, H2 + 6, z - 3);
  f.mesh(gableRoof(30, 10, 5), tiles, 0, H2 + 8, z - 3, Math.PI / 2);
  sign(f, 'AIR SHIP', 18, 2.6, 0, 9.5, z + 0.5, { bg: '#2b241d', fg: '#f3e4bb', font: 'bold 90px Georgia, serif' });
  // five-tiered pagoda
  let y = H2 + 12, s = 24;
  for (let tier = 0; tier < 5; tier++) {
    const h = tier === 0 ? 8 : 6.5;
    f.box(s - 6, h, s - 6, tier % 2 ? plaster : mat('#e2d6bd'), 0, y, -6);
    f.balustrade(post, -(s - 5) / 2, -6 + (s - 5) / 2, (s - 5) / 2, -6 + (s - 5) / 2, y + 0.2, 1.3);
    f.mesh(frustum(s + 4, s + 4, s - 4, s - 4, 1.8), tiles, 0, y + h, -6);
    f.mesh(hipRoof(s - 4, s - 4, 3.2), tiles, 0, y + h + 1.8, -6);
    for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) f.bulb(cx * (s / 2 + 2), y + h + 0.3, -6 + cz * (s / 2 + 2));
    y += h + 2.6;
    s -= 4;
  }
  // spiral finial
  f.cyl(0.35, 0.5, 16, gold(), 0, y + 2, -6, 6);
  for (let k = 0; k < 9; k++) f.mesh(new THREE.TorusGeometry(1.4 - k * 0.1, 0.22, 5, 10), gold(), 0, y + 4 + k * 1.3, -6);
  f.bulbLine(0, y + 2, -6 + 0.8, 0, y + 18, -6 + 0.8, 1.2);
  f.bulbLine(-W / 2, H2 + 0.3, z + 2.6, W / 2, H2 + 0.3, z + 2.6, 1.6);
  f.bulbLine(-W / 2, H1 + 0.3, z + 0.9, W / 2, H1 + 0.3, z + 0.9, 1.6);
  // lanterns hung along the upper floor
  for (let x = -W / 2 + 8; x < W / 2 - 4; x += 6) f.sphere(0.6, mat('#d9b05f'), x, H2 - 2.2, z + 0.8, 8);
  f.finish();
}

// --- Pike's Peak Railway ----------------------------------------------------------
// Named on the 1907 atlas: a scenic railway in a long round-ended shed. No
// photograph found; modeled as a shed crowned with a painted rock peak.
export function buildPikesPeak(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, 'south');
  const { W, D } = f;
  const H = b.h, z = D / 2;
  const shed = mat('#e3d9c4');
  f.box(W, H, D - W / 2 - 10, windowsMat(Math.round((D - W / 2) / 14), 1, '#e3d9c4', '#5b5248'), 0, 0, W / 4 - 5);
  const end = new THREE.Mesh(new THREE.CylinderGeometry(W / 2, W / 2, H, 24, 1, false, Math.PI / 2, Math.PI), shed);
  end.position.set(0, H / 2, -D / 2 + W / 2);
  f.add(end);
  f.box(W + 1, 0.8, D - W / 2 + 1, mat('#9d927f'), 0, H, W / 4);
  f.solid(0, 0, W, D, 0, H + 10);
  mountain(f, 34, 70, -4, H, -D / 2 + W / 2 + 10);
  mountain(f, 22, 40, 14, H, -D / 2 + W / 2 + 60, false);
  mountain(f, 18, 32, -12, H, 10, false);
  arcade(f, { width: W, y: 0, height: H + 8, n: 1, archW: 22, archH: 22, z, depth: 2.5, recess: 6, kind: 'round', wall: white(), bulbs: 1.4 });
  sign(f, "PIKE'S PEAK", W * 0.7, 4.5, 0, H + 1.5, z + 0.1, { fg: '#3a2c1c', font: 'bold 110px Georgia, serif' });
  bulbWord(f, "PIKE'S PEAK", 3.6, 0, H + 2, z + 0.5, W * 0.7, 1.1);
  f.finish();
}
