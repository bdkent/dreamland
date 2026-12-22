import * as THREE from 'three';
import { BuildCtx, mat } from '../kit';
import { Block } from '../siteplan';
import { pikesPeak } from './pikespeak';
import { rink } from './rink';
import { Frame } from './frame';
import { FLAMES_DOOR, flamesInterior } from './flamesset';
import { caryatid } from './caryatid';
import { hauntedSwing, SWING_DEPTH } from './hauntedswing';
import { lit, panelDoors } from './interior';
import { lobby } from './lobby';
import { inUse } from './playhouse';
import { ariel, baltimoreFire, mowgli, pharaohsDaughter, stAnthony } from './sideshows';
import { HALL, teaHouseInside, teaHouseShell } from './teahouse';
import { arcade, awning, band, body, bulbRect, dark, facingFor, flag, gold, trim, white, dressWall, roofscape } from './common';
import {
  bulbText, cartouche, figure, frustum, reliefText, RockRange, statue, turned, gableRoof, hipRoof, ribbedGlobe, roundArch, scenery, signMat, tiled, windowsMat,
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
  // the front block, with a passage through the middle (under the centre tower) to the stair up to the stands
  const { w: DW, h: DH, half: PW, ceil: PH } = FLAMES_DOOR;
  for (const s of [-1, 1]) {
    f.box(W / 2 - PW, H, fd, wall, s * (PW + (W / 2 - PW) / 2), 0, z - fd / 2);
    f.solid(s * (PW + (W / 2 - PW) / 2), z - fd / 2, W / 2 - PW, fd, 0, H + 6);
  }
  f.box(PW * 2, H - PH, fd, wall, 0, PH, z - fd / 2);
  f.solid(0, z - fd / 2, PW * 2, fd, PH, H + 6);
  // Ground floor: shop fronts under awnings
  const nShops = Math.round(W / 12);
  arcade(f, { width: W, y: 0, height: 14, n: nShops, archW: W / nShops - 3, archH: 10, z: z + 0.5, depth: 1.2, recess: 2, kind: 'square', wall: cream, back: mat('#4a3f35') });
  for (let i = 0; i < nShops; i++) {
    const x = -W / 2 + (W / nShops) * (i + 0.5);
    if (Math.abs(x) <= 10) continue;
    awning(f, x, 12.5, z + 0.6, W / nShops - 2.4, 6, 3);
    // shop window and door, and a painted board over it
    const sw = W / nShops - 3;
    f.box(sw, 10, 0.3, mat('#2e2924', { roughness: 0.3, metalness: 0.2 }), x, 0, z + 0.05);
    f.box(sw * 0.3, 8, 0.4, mat('#5b3f2c'), x + sw * 0.3, 0, z + 0.15);
    for (const k of [-0.33, 0]) f.box(0.3, 9, 0.5, cream, x + sw * k, 0.5, z + 0.2);
    sign(f, SHOP_BOARDS[i % SHOP_BOARDS.length], sw - 0.6, 1.4, x, 9.9, z - 0.1 + 0.6, { bg: '#2b2620', fg: '#efe0b0', font: 'bold 60px Georgia, serif' });
  }
  band(f, W + 1, 14, z, trim(), 1.2, 2);
  f.bulbLine(-W / 2, 15.4, z + 1.8, W / 2, 15.4, z + 1.8, 1.6);
  // Lettering. For 1906 the show became the San Francisco Earthquake, and the
  // c.1906-07 souvenir plate (p.68) shows the same front painted SAN FRANCISCO
  // and EARTHQUAKE. in big dark capitals either side of the centre tower; the
  // 1905 photographs (4a12422) had FIGHTING ... FLAMES in raised staff.
  const half = W / 2 - 10;
  const ink = mat('#2a2520', { roughness: 0.8 });
  f.mesh(reliefText('SAN FRANCISCO', 6.5, 0.4, { maxWidth: half - 16, font: 'bold {S}px Arial, Helvetica, sans-serif' }), ink, -10 - half / 2 + 3, 25.5, z + 0.2);
  f.mesh(reliefText('EARTHQUAKE.', 8, 0.4, { maxWidth: half - 14, font: 'bold {S}px Arial, Helvetica, sans-serif' }), ink, 10 + (half - 8) / 2, 25.5, z + 0.2);
  f.bulbLine(-W / 2 + 2, 24.2, z + 1.1, -11, 24.2, z + 1.1, 1.6);
  f.bulbLine(11, 24.2, z + 1.1, W / 2 - 2, 24.2, z + 1.1, 1.6);
  f.bulbLine(-W / 2 + 2, 34.6, z + 1.1, -11, 34.6, z + 1.1, 1.6);
  f.bulbLine(11, 34.6, z + 1.1, W / 2 - 2, 34.6, z + 1.1, 1.6);
  // helmeted firemen on scrolled brackets between the pilasters
  const fireman = statue(6.4, 'fireman', 'axe');
  const bracket = turned([[0.4, 0], [1.2, 0.5], [1.6, 1.3], [1.7, 1.7], [0, 1.7]], 8);
  for (let x = -W / 2 + 6; x < W / 2 - 4; x += 9) {
    if (Math.abs(x) < 12) continue;
    f.mesh(bracket, cream, x, 16.6, z + 1.2);
    f.mesh(fireman, cream, x, 18.3, z + 1.2);
    f.box(1.8, 9, 0.6, trim(), x + 4.5, 15.5, z + 0.3); // pilaster strip
  }
  // Cresting: big scrolled cartouches along the cornice, a small figure between each pair
  band(f, W + 1, H - 1.4, z, trim(), 1.4, 2);
  const cart = cartouche(6, 6.5, 0.8);
  const seated = statue(3.2);
  for (let x = -W / 2 + 4; x < W / 2 - 3; x += 8) {
    if (Math.abs(x) < 12) continue;
    f.mesh(cart, cream, x, H - 0.2, z - 0.6);
    f.mesh(seated, cream, x + 4, H, z - 0.4);
  }
  f.bulbLine(-W / 2, H + 0.3, z + 0.9, W / 2, H + 0.3, z + 0.9, 1.6);
  // Towers: centre (tall, twin globes) and the two ends
  const tower = (x: number, w: number, h: number, twin: boolean) => {
    const shaftH = h - 4 + (w - 5) / 2 + 1; // the shaft runs up to the top trim
    if (twin) {
      // the centre tower holds the way in: a doorway, and the passage behind it
      for (const s of [-1, 1]) f.box(w / 2 - PW, shaftH, w, wall, x + s * (PW + (w / 2 - PW) / 2), 0, z - w / 2 + 1);
      f.box(PW * 2, shaftH - PH, w, wall, x, PH, z - w / 2 + 1);
      f.box(PW * 2, PH - DH, 1.5, wall, x, DH, z + 0.25);
      for (const s of [-1, 1]) f.box(PW - DW / 2, DH, 1.5, wall, x + s * (DW / 2 + (PW - DW / 2) / 2), 0, z + 0.25);
      f.box(DW + 2, 1, 0.8, trim(), x, DH, z + 1.2);
      for (const s of [-1, 1]) f.box(0.8, DH, 0.8, trim(), x + s * (DW / 2 + 0.4), 0, z + 1.2);
      sign(f, 'ENTRANCE TO THE STANDS', DW + 2, 1.4, x, DH + 1.2, z + 1.25, { bg: '#2b2620', fg: '#efe0b0', font: 'bold 64px Georgia, serif' });
    } else f.box(w, shaftH, w, wall, x, 0, z - w / 2 + 1);
    const niche = mat('#c4baa6');
    f.box(w - 5, h - 22, 0.6, niche, x, 18, z + 1.05);
    f.mesh(new THREE.CircleGeometry((w - 5) / 2, 16, 0, Math.PI), niche, x, h - 4, z + 1.06);
    // p.68: a pair of small arched windows low in the niche, a tall open arched bay near the top with a sill
    const archG = (aw: number, ah: number, ax: number, ay: number) => new THREE.ShapeGeometry(new THREE.Shape(roundArch(aw, ah, ax, ay)));
    for (const s of [-1, 1]) f.mesh(archG(1.8, 4.6, x + s * 1.6, 25), dark(), 0, 0, z + 1.4);
    f.mesh(archG(w - 9, Math.min(18, h - 46), x, h - 6 - Math.min(18, h - 46)), dark(), 0, 0, z + 1.4);
    f.box(w - 8, 1.6, 1.6, trim(), x, h - 6 - Math.min(18, h - 46), z + 1.6);
    for (let k = 0; k < 6; k++) f.mesh(turned([[0.3, 0], [0.45, 0.6], [0.25, 1.2], [0.4, 1.8], [0.01, 2]], 6), trim(), x - (w - 10) / 2 + k * (w - 10) / 5, h - 4.4 - Math.min(18, h - 46), z + 1.9);
    f.box(w - 8, 0.4, 0.8, trim(), x, h - 2.4 - Math.min(18, h - 46), z + 1.9);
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
    if (twin) {
      for (const s of [-1, 1]) f.solid(x + s * (PW + (w / 2 - PW) / 2), z - w / 2 + 1, w / 2 - PW, w, 0, top + 12);
      f.solid(x, z - w / 2 + 1, PW * 2, w, PH, top + 12);
      f.solid(x, z + 0.25, PW * 2, 1.5, DH, PH);
      for (const s of [-1, 1]) f.solid(x + s * (DW / 2 + (PW - DW / 2) / 2), z + 0.25, PW - DW / 2, 1.5, 0, DH);
    } else f.solid(x, z - w / 2 + 1, w, w, 0, top + 12);
  };
  tower(0, 18, 78, true);
  tower(-W / 2 + 6, 12, 56, false);
  tower(W / 2 - 6, 12, 56, false);
  // Behind the front: the fire arena, walk-in (flamesset.ts)
  const update = flamesInterior(f, W, D, z, fd);
  f.finish();
  return { update };
}

/** Boards over the shops under the Flames front; MOWGLI is legible in 4a12422, the rest are typical of the walk. */
const SHOP_BOARDS = ['MOWGLI THE MISSING LINK', 'SOUVENIRS', 'CIGARS', 'POST CARDS', 'ICE CREAM SODA', 'PHOTOGRAPHS', 'CANDY', 'SHOOTING GALLERY'];

// --- The Shows row -------------------------------------------------------------
// The east walk's small shows, from 4a17574, 4a12422 and 4a17576 (1905) and
// "Along the walk in Dreamland" (3b47619, 1908): a castle front, a Moorish
// front with onion domes (ILLUSIONS), and poster-covered arched fronts. The
// open stage of 4a17574 is given the Egyptian front of Roltair's PHARAOHS
// DAUGHTER from the c.1906-07 souvenir plate p.72. The names are ones legible
// in those photos.
/** The Shows row, north to south: name, kind of front, share of the row's length. */
export const SHOW_FRONTS: [string, 'castle' | 'moorish' | 'stage' | 'egyptian' | 'arched' | 'gabled' | 'swing', number][] = [
  ['BALTIMORE FIRE', 'castle', 30 / 156],
  ['ILLUSIONS', 'moorish', 28 / 156],
  ['PHARAOHS DAUGHTER', 'egyptian', 28 / 156],
  ['MOWGLI THE MISSING LINK', 'arched', 30 / 156],
  ['HAUNTED SWING', 'swing', 40 / 156],
];
/** Centre of front i along the row's facade, as a fraction of its length from the north end. */
export const showCentre = (i: number) => SHOW_FRONTS.slice(0, i).reduce((a, q) => a + q[2], 0) + SHOW_FRONTS[i][2] / 2;

export function buildShows(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = b.h, z = D / 2;
  const back = mat('#e3dac6'), rh = H - 8;
  // What is behind each front: a lobby, and the show's room behind that. Rooms
  // go on frames of their own, drawn only from near by; where there is none the
  // block is solid from `depth` ft behind its wall.
  const inner = Frame.forBlock(ctx, b, facingFor(b));
  const updates: ((dt: number) => void)[] = [];
  /** A show's room, drawn (and run) only while the visitor is within `near` ft of its middle. */
  const show = (x: number, zm: number, near: number, build: (g: Frame) => (dt: number) => void) => {
    const g = Frame.forBlock(ctx, b, facingFor(b));
    const tick = build(g), lod = g.finishHiddenBeyond(near, { x, z: zm });
    updates.push((dt) => { if (inUse(lod)) tick(dt); });
  };
  const zEnd = -D / 2 + 1, RH = rh - 1.6;
  let x0 = -W / 2;
  SHOW_FRONTS.forEach(([name, kind, frac]) => {
    const fw = W * frac, x = x0 + fw / 2;
    showFront(f, kind, name, x, fw - 1, H, z);
    let depth = 8, door = 0, dx = 0; // the way in: its width and its offset from the middle of the front
    const bills = [0, 1, 2].map((i) => showBill(name, i));
    if (kind === 'swing') {
      depth = SWING_DEPTH;
      door = 14;
      updates.push(hauntedSwing(inner, x, z - 2, fw, rh - 0.6));
    } else if (kind === 'castle') {
      // the lobby lies beside the round tower
      depth = D; door = 10; dx = -7;
      const way = lobby(inner, { x: x - 8.6, z: z - 2, w: 12, d: 14, h: 14.6, doorX: x - 7, wall: '#5f6f86', velvet: '#8c2a2a', title: 'BALTIMORE FIRE', bills, desk: -1 });
      show(x, 2, 85, (g) => baltimoreFire(g, x, fw - 1.4, way, zEnd + 12, RH));
    } else if (kind === 'moorish') {
      // between the two towers, then a room behind them
      depth = D; door = 6;
      const way = lobby(inner, { x, z: z - 9.1, w: 26, d: 12, h: 18.4, wall: '#3f6a68', velvet: '#6a2348', title: 'ILLUSIONS', bills, desk: 1 });
      show(x, -10, 85, (g) => ariel(g, x, fw - 1.4, way, zEnd, RH));
      const pale = lit('#e9dcbd', 0.38);
      for (const s of [-1, 1]) { f.solid(x + s * 8.25, z - 4.5, 10.5, 9, 0, H); inner.box(0.1, 18.2, 7.1, pale, x + s * 2.98, 0, z - 5.55); }
      inner.box(6, 0.2, 7.1, pale, x, 18.2, z - 5.55); inner.box(5, 0.22, 7.6, lit('#7a2328', 0.34), x, 0, z - 5.3);
    } else if (kind === 'arched') {
      depth = D; door = 16;
      const way = lobby(inner, { x, z: z - 2, w: 28, d: 14, h: 20.4, wall: '#6f7a4a', velvet: '#8a4a22', title: 'THE MISSING LINK', bills, desk: 1 });
      show(x, 4, 80, (g) => mowgli(g, x, fw - 1.4, way, 17));
    } else if (kind === 'egyptian') show(x, z, 110, (g) => pharaohsDaughter(g, x, z, (fw - 1) * 0.46, 14, 2.4));
    const zf = z - 2 - depth;
    if (depth < D) f.box(fw, rh, zf + D / 2, back, x, 0, (zf - D / 2) / 2);
    else f.box(fw, rh, 0.8, back, x, 0, -D / 2 + 0.4);
    if (door) {
      if (depth < D) f.solid(x, (zf - D / 2) / 2, fw, zf + D / 2, 0, H - 4);
      for (const s of [-1, 1]) {
        const pw = fw / 2 - door / 2 - s * dx;
        f.solid(x + dx + s * (door / 2 + pw / 2), z - 1, pw, 2, 0, H - 4);
      }
    } else f.solid(x, 0, fw, D, 0, H - 4);
    x0 += fw;
  });
  // the row's end walls, and one roof over everything
  for (const s of [-1, 1]) f.box(0.6, rh, D - 2, back, s * (W / 2 - 0.3), 0, -1);
  f.box(W + 1, 0.6, D - 1, mat('#9d927f'), 0, rh, -1);
  roofscape(f, W + 1, D - 11, rh + 0.6, 0, -5.5);
  for (const s of [-1, 1]) dressWall(f, (s * W) / 2, -D / 2, (s * W) / 2, z - 3, s, 0, rh);
  f.finish();
  inner.finishHiddenBeyond(190);
  return { update: (dt: number) => { for (const u of updates) u(dt); } };
}

function showFront(f: Frame, kind: string, name: string, x: number, w: number, H: number, z: number) {
  const wall = white();
  const posters = [0, 1, 2].map((i) => showBill(name, i));
  const entry = (ew: number, eh: number, kindA: 'round' | 'square' = 'round') =>
    arcade(f, { x, width: w, y: 0, height: H - 6, n: 1, archW: ew, archH: eh, z, depth: 2, kind: kindA, wall, bulbs: 1.4 });
  // posters only where there is wall behind them: clear of the opening (half-width `clear`)
  const posterRow = (y: number, clear: number, n = 2) => {
    for (const s of [-1, 1]) for (let k = 0; k < n; k++) {
      const off = w / 2 - 3 - k * 4.4;
      if (off - 1.7 < clear + 0.6) continue;
      f.box(3.8, 5.4, 0.25, gold(), x + s * off, y - 0.2, z + 0.12);
      f.box(3.4, 5, 0.3, posters[(k + (s > 0 ? 1 : 0)) % 3], x + s * off, y, z + 0.2);
    }
  };
  switch (kind) {
    case 'castle': {
      // the doorway sits left of the round tower, which stands against the front
      // wall's right half: otherwise the tower showed through the entrance
      arcade(f, { x: x - 7, width: w - 14, y: 0, height: H - 6, n: 1, archW: 10, archH: 14, z, depth: 2, kind: 'round', wall, bulbs: 1.4 });
      f.box(14, H - 6, 2, wall, x + 8, 0, z - 1);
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
      sign(f, name, w - 6, 4, x, H - 10, z + 0.2, { bg: '#5a2a2a', fg: '#f4e3b4', font: 'bold 110px Georgia, serif' });
      posterRow(5, 7);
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
    case 'egyptian': {
      // p.72: a flat-topped front in painted plaster, a frieze of Egyptian
      // figures under a vulture with spread wings, stepped sign panels, two
      // caryatids holding baskets of fruit beside a dark open stage up three
      // steps, folding screens and a poster on the stage, small doors each side.
      const ochre = mat('#b9a27a'), band2 = mat('#8f7a5a'), board = mat('#2b2620');
      const sw = w * 0.46, sh = 14, sy = 2.4;
      for (const k of [0, 1, 2]) f.box(w - 2 + (2 - k) * 0, 0.8, 3 - k, mat('#cfc4ae'), x, k * 0.8, z + 1.5 - k); // steps
      f.box(sw + 2, sy, 9.6, mat('#6e5c46'), x, 0, z - 4.8); // stage floor
      for (const s of [-1, 1]) {
        f.box((w - sw) / 2, H, 3, ochre, x + s * (sw / 2 + (w - sw) / 4), 0, z - 1.5); // piers
        f.box(1.2, sh + 2, 1.2, mat('#d8cbb0'), x + s * (sw / 2 + 0.6), sy - 1, z + 0.2); // frame
        f.box(1, sh + sy, 9.6, ochre, x + s * (sw / 2 + 0.5), 0, z - 4.8); // stage side walls
        // caryatid with a basket on her head, on a pedestal
        const cx2 = x + s * (sw / 2 + 4.5);
        f.box(3.6, 4, 3, ochre, cx2, 0, z + 0.9);
        const cy = caryatid(11.5);
        const cm = new THREE.Mesh(cy.body, mat('#ffffff', { vertexColors: true, roughness: 0.75 }));
        cm.position.set(cx2, 4, z + 0.9);
        cm.castShadow = cm.receiveShadow = true;
        cm.userData.dynamic = true; // keeps the painted vertex colours out of the merges
        f.add(cm, true);
        const tm = new THREE.Mesh(cy.tray, mat('#ffffff', { vertexColors: true, roughness: 0.7 }));
        tm.position.copy(cm.position);
        tm.castShadow = true;
        tm.userData.dynamic = true;
        f.add(tm, true);
        f.box(3, 7, 0.3, white(), x + s * (w / 2 - 2.5), 0, z + 0.05); // side door
        f.box(2.4, 5, 0.3, mat('#ece6d8'), x + s * (sw / 2 - 1.7), sy, z - 6.6, s * 0.6); // folding screen
      }
      f.box(sw + 2, H - sh - sy, 3, ochre, x, sh + sy, z - 1.5); // wall over the stage
      sign(f, 'PHARAOHS DAUGHTER', sw + 1, 2.6, x, sh + sy + 0.6, z + 0.1, { bg: '#2b2620', fg: '#f1e8d2', font: 'bold 84px Arial, Helvetica, sans-serif' });
      f.box(sw - 4, 5.6, 0.3, board, x, sh + sy + 4.2, z + 0.05);
      sign(f, "ROLTAIR'S", 9, 2.2, x, sh + sy + 7.2, z + 0.25, { fg: '#f1e8d2', font: 'italic bold 110px Georgia, serif' });
      sign(f, 'DRAMATIC ILLUSION', sw - 6, 2.2, x, sh + sy + 4.7, z + 0.25, { fg: '#f1e8d2', font: 'bold 84px Arial, Helvetica, sans-serif' });
      // frieze, cornice and the vulture
      f.box(w, 4.4, 0.3, band2, x, H - 5.6, z + 0.05);
      for (let k = -w / 2 + 2; k < w / 2 - 1; k += 2.6) if (Math.abs(k) > 5) { const fc = caryatid(2.4, 44); f.mesh(fc.body, mat('#6f5d44'), x + k, H - 5.4, z + 0.2); f.mesh(fc.tray, mat('#6f5d44'), x + k, H - 5.4, z + 0.2); }
      f.box(w + 1.6, 1.4, 4, mat('#cfc4ae'), x, H - 1.2, z - 1.4);
      f.sphere(1.2, mat('#5d4a33'), x, H - 2.6, z + 0.6, 10);
      for (const s of [-1, 1]) {
        const wingS = new THREE.Shape();
        wingS.moveTo(0, 0); wingS.quadraticCurveTo(s * 4, 2.6, s * 9, 1.6); wingS.lineTo(s * 8, -0.4); wingS.quadraticCurveTo(s * 4, -1.4, 0, -1.4); wingS.closePath();
        f.mesh(new THREE.ExtrudeGeometry(wingS, { depth: 0.4, bevelEnabled: false }), mat('#5d4a33'), x + s * 1, H - 2.4, z + 0.3);
      }
      break;
    }
    case 'swing': {
      // open to the vestibule of the show behind (hauntedswing.ts)
      arcade(f, { x, width: w, y: 0, height: H - 6, n: 1, archW: 14, archH: 10, z, depth: 2, kind: 'square', wall, bulbs: 1.4 });
      sign(f, name, w - 12, 2, x, 10.3, z + 0.2, { fg: '#3a2f22', font: 'bold 90px Georgia, serif' });
      f.box(w, 2, 3, wall, x, H - 6, z - 1);
      for (const s2 of [-1, 1]) {
        const tx = x + s2 * (w / 2 - 4.5);
        f.cyl(4.2, 4.2, H + 2, wall, tx, 0, z - 3, 20);
        f.cyl(4.8, 4.8, 1, trim(), tx, H + 2, z - 3, 20);
        f.cyl(3.4, 3.4, 3.4, wall, tx, H + 3, z - 3, 16);
        for (let a = 0; a < 8; a++) f.box(0.9, 2, 0.3, dark(), tx + Math.cos((a / 8) * Math.PI * 2) * 3.45, H + 3.7, z - 3 + Math.sin((a / 8) * Math.PI * 2) * 3.45, -(a / 8) * Math.PI * 2 + Math.PI / 2);
        f.mesh(new THREE.SphereGeometry(3.7, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), wall, tx, H + 6.4, z - 3);
        f.cyl(0.15, 0.25, 4, gold(), tx, H + 9.8, z - 3, 6);
        f.box(1.4, 3, 0.3, dark(), tx, 18, z + 1.2);
      }
      // the mast, its yards and the square sail
      const mx = x, mz = z + 1.6, mTop = H + 22;
      f.cyl(0.35, 0.5, mTop - 12, mat('#d9cfbb'), mx, 12, mz - 1.2, 8);
      const sailGeo = new THREE.PlaneGeometry(1, 1, 8, 8);
      const sp = sailGeo.attributes.position;
      for (let i = 0; i < sp.count; i++) {
        const u = sp.getX(i), v = sp.getY(i); // -0.5..0.5
        const wv = 17 - (v + 0.5) * 6; // tapers toward the head
        sp.setX(i, u * wv);
        sp.setY(i, v * 17);
        sp.setZ(i, 2.4 * Math.cos(u * Math.PI) * (0.5 + 0.5 * Math.cos(v * Math.PI)));
      }
      sailGeo.computeVertexNormals();
      f.mesh(sailGeo, new THREE.MeshStandardMaterial({ color: '#e6dfcd', roughness: 0.95, side: THREE.DoubleSide }), mx, H + 4, mz);
      for (const [y, l] of [[H - 4.5, 18], [H + 12.5, 12.5]] as [number, number][]) {
        const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, l, 6), mat('#d9cfbb'));
        yard.rotation.z = Math.PI / 2;
        yard.position.set(mx, y, mz - 0.4);
        f.add(yard);
      }
      // rigging from the masthead to the cupolas
      for (const s2 of [-1, 1]) {
        const a = new THREE.Vector3(mx, mTop, mz - 0.6), b2 = new THREE.Vector3(x + s2 * (w / 2 - 4.5), H + 9, z - 3);
        const len = a.distanceTo(b2);
        const line = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, len, 4), mat('#4a4038'));
        line.position.copy(a).add(b2).multiplyScalar(0.5);
        line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b2.clone().sub(a).normalize());
        f.add(line);
      }
      flag(f, mx, mTop, mz - 0.6, 5);
      f.mesh(cartouche(6, 4.4, 0.7), wall, x, 15.2, z + 0.4);
      for (let k = 1; k < 4; k++) f.box(16 - k * 1.5, 0.14, 0.1, mat('#a89f8f'), x, H + 4 - 8.5 + k * 4.25, mz + 2.4 * (0.5 + 0.5 * Math.cos((k * 4.25 - 8.5) / 17 * Math.PI)) + 0.1); // reef bands on the sail
      for (const s2 of [-1, 1]) f.solid(x + s2 * (w / 2 - 4.5), z - 3, 8.4, 8.4, 0, mTop);
      break;
    }
    case 'arched': {
      entry(16, 20);
      f.mesh(new THREE.TorusGeometry(9.2, 0.7, 8, 20, Math.PI), trim(), x, 11.5, z + 0.2);
      posterRow(4, 10.6);
      posterRow(11, 10.6);
      sign(f, name, w - 6, 3.4, x, H - 10, z + 0.2, { bg: '#7b2a22', fg: '#f6ecd0', font: 'bold 52px Georgia, serif' });
      break;
    }
    default: {
      entry(12, 15);
      // stepped gable
      let steps = 0;
      for (let k = 0; k < 4 && w - k * 6 > 2; k++, steps++) f.box(w - k * 6, 3, 2, wall, x, H - 6 + k * 3, z - 1);
      f.mesh(ribbedGlobe(1.6), gold(), x, H - 6 + steps * 3 + 1.4, z - 1);
      sign(f, name, w - 6, 3, x, H - 10.5, z + 0.2, { bg: '#2d2a24', fg: '#f2d78a', font: 'bold 52px Georgia, serif' });
      posterRow(5, 6);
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
  const K = 0.32, wt = 1, dw = 10, dh = 12; // the roof's rise over its half width; the walls; the middle door
  for (const s of [-1, 1]) {
    f.box(wt, H, D, windowsMat(Math.round(D / 10), 2), s * (W / 2 - wt / 2), 0, 0);
    f.box((W - dw) / 2 - wt, H, wt, white(), s * (dw / 2 + ((W - dw) / 2 - wt) / 2), 0, z - wt / 2);
    f.solid(s * (W / 4 + dw / 4), z - 0.2, (W - dw) / 2, 1.6, 0, H + 22);
    f.solid(s * (W / 2 - 0.5), 0, 1, D, 0, H + 22);
  }
  f.box(dw, H - dh, wt, white(), 0, dh, z - wt / 2);
  f.box(W - wt * 2, H, wt, white(), 0, 0, -z + wt / 2);
  f.solid(0, -z + 0.5, W, 1, 0, H + 22); f.solid(0, 0, W, D, H, H + 22);
  const inner = Frame.forBlock(ctx, b, facingFor(b));
  const skate = rink(inner, W - wt * 2 - 0.6, D - wt * 2 - 0.4, H, (W / 2) * K - 1, { w: dw, h: dh });
  const lod = inner.finishHiddenBeyond(105);
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(W / 2 + 1, W / 2 + 1, D + 2, 24, 1, false, -Math.PI / 2, Math.PI), mat('#a7a39a', { metalness: 0.3, roughness: 0.6 }));
  roof.rotation.x = -Math.PI / 2; // half-cylinder arched upward over the walls
  roof.scale.set(1, 1, K);
  roof.position.set(0, H, 0);
  f.add(roof);
  // front: gable wall with a lunette and a sign
  const gable = new THREE.Mesh(new THREE.CircleGeometry(W / 2 + 1, 24, 0, Math.PI), white());
  gable.scale.y = K;
  gable.position.set(0, H, z + 0.3);
  f.add(gable);
  arcade(f, { width: W, y: 0, height: H, n: 3, archW: 10, archH: 14, z: z + 0.8, depth: 0.8, recess: 0, kind: 'round', wall: white(), bulbs: 1.6 });
  for (const s of [-1, 1]) panelDoors(f, (s * W) / 3, 0, z + 0.15, 10, 14, mat('#5b3f2c'), mat('#6f4e37'), mat('#24272a', { metalness: 0.6, roughness: 0.4 }));
  f.mesh(new THREE.CircleGeometry(9, 20, 0, Math.PI), dark(), 0, H + 1, z + 0.4);
  f.mesh(new THREE.TorusGeometry(9, 0.6, 6, 20, Math.PI), gold(), 0, H + 1, z + 0.6);
  sign(f, 'ROLLER SKATING', W * 0.6, 3.4, 0, H - 5.5, z + 0.9, { fg: '#2e2a22', font: 'bold 72px Georgia, serif' });
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI; f.bulb(Math.cos(a) * (W / 2 + 1.2), H + Math.sin(a) * (W / 2 + 1.2) * K, z + 0.8); }
  flag(f, 0, H + (W / 2) * K, z - 1, 14);
  // flanks: a plinth, pilasters between the window bays and a cornice under the vault
  const bay = D / Math.round(D / 10);
  for (const sx of [-1, 1]) {
    const wx = sx * (W / 2 + 0.4);
    f.box(0.8, 2.4, D, trim(), wx, 0, 0);
    f.box(1.4, 1.4, D + 1, trim(), sx * (W / 2 + 0.5), H - 1.4, 0);
    for (let zz = -D / 2; zz <= D / 2 + 0.1; zz += bay) f.box(1.4, H - 1.4, 1.6, trim(), sx * (W / 2 + 0.5), 0, zz);
  }
  // iron ribs over the vault and a louvred ventilating monitor along the crown
  const rib = new THREE.TorusGeometry(W / 2 + 1.25, 0.35, 4, 24, Math.PI).scale(1, K, 1);
  for (let zz = -D / 2 + bay; zz < D / 2 - 1; zz += bay) f.mesh(rib.clone(), mat('#6f6b63', { metalness: 0.4, roughness: 0.5 }), 0, H, zz);
  const crown = H + (W / 2 + 1) * K;
  f.box(7, 3.2, D * 0.7, dark(), 0, crown - 0.6, 0);
  for (let zz = -D * 0.35 + 2; zz < D * 0.35; zz += 4) f.box(7.2, 2.6, 0.4, white(), 0, crown - 0.3, zz);
  f.mesh(gableRoof(D * 0.7 + 1, 9, 2).rotateY(Math.PI / 2), mat('#7d786f'), 0, crown + 2.6, 0);
  // square corner piers with little domes framing the front
  for (const sx of [-1, 1]) {
    const px = sx * (W / 2 + 1.5);
    f.box(5, H + 8, 5, white(), px, 0, z - 2);
    f.box(6, 1, 6, trim(), px, H + 8, z - 2);
    f.mesh(new THREE.SphereGeometry(2.8, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), white(), px, H + 9, z - 2);
    f.mesh(turned([[0.5, 0], [0.25, 1], [0.6, 1.6], [0.1, 3]]), gold(), px, H + 11.6, z - 2);
    f.bulbLine(px, 1, z + 0.6, px, H + 7, z + 0.6, 1.5);
  }
  f.finish();
  return { update: (dt: number) => { if (inUse(lod)) skate(dt); } };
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
  f.box(W, 3.8, 0.6, mat('#f1ebdc'), 0, 18.2, z - 0.3); // fascia between the veranda posts that carries the sign
  sign(f, 'BATHING PAVILION', W * 0.5, 3, 0, 18.6, z + 0.1, { bg: '#f1ebdc', fg: '#2a3c55', font: 'bold 70px Georgia, serif' });
  // central cupola
  f.box(12, 8, 12, white(), 0, 30, 0);
  f.mesh(hipRoof(14, 14, 6), mat('#8a7a66'), 0, 38, 0);
  flag(f, 0, 44, 0, 12, '#2c4a7a');
  f.bulbLine(-W / 2, 22.6, z + 0.3, W / 2, 22.6, z + 0.3, 2);
  f.bulbLine(-W / 2, 11.6, z + 0.3, W / 2, 11.6, z + 0.3, 2);
  // gabled pavilions over the centre and the two ends of the front, dormers in the hip roof
  for (const gx of [-W / 2 + 14, 0, W / 2 - 14]) {
    const gw = gx === 0 ? 30 : 20;
    f.box(gw, 6, 0.8, white(), gx, 22.6, z - 0.4);
    const tri = new THREE.Shape();
    tri.moveTo(-gw / 2 - 1, 0); tri.lineTo(0, gw * 0.32); tri.lineTo(gw / 2 + 1, 0); tri.closePath();
    f.mesh(new THREE.ExtrudeGeometry(tri, { depth: 0.8, bevelEnabled: false }), white(), gx, 28.6, z - 0.8);
    f.mesh(gableRoof(14, gw + 3, gw * 0.32).rotateY(Math.PI / 2), mat('#8a7a66'), gx, 28.6, z - 7);
    f.mesh(new THREE.CircleGeometry(gw * 0.12, 16), dark(), gx, 31.4, z + 0.05);
    f.mesh(new THREE.TorusGeometry(gw * 0.12, 0.3, 4, 16), trim(), gx, 31.4, z + 0.1);
  }
  for (let x = -W / 2 + 24; x <= W / 2 - 24; x += 18) {
    if (Math.abs(x) < 20) continue;
    f.box(5, 4, 4, white(), x, 25, -z + 9);
    f.mesh(gableRoof(5, 6, 2.4).rotateY(Math.PI / 2), mat('#8a7a66'), x, 29, -z + 9);
    f.box(3, 2.4, 0.2, dark(), x, 25.6, -z + 7);
  }
  // lattice skirt under the lower veranda and brackets at the post heads
  f.box(W, 0.9, 0.2, mat('#e9e2d2'), 0, 9.6, z - 0.9);
  f.box(W, 0.9, 0.2, mat('#e9e2d2'), 0, 20.6, z - 0.9);
  // steps down to the sand on the seaward end
  for (let k = 0; k < 4; k++) f.box(30, 1, 3, mat('#d8ccb2'), W / 2 + 1.5 + k * 3, 0, 0);
  // Behind the verandas: the long run of numbered dressing-room doors on the
  // ground floor, sash windows above, and a central office with the ticket
  // window and price boards. Suits and towels hang drying over the upper rail.
  const wz = z - 8 + 0.05, doorM = mat('#3f5a48'), frameM = mat('#efe8d8');
  const glass = mat('#2d3438', { metalness: 0.3, roughness: 0.25 });
  for (let x = -W / 2 + 12; x <= W / 2 - 12; x += 4.2) {
    if (Math.abs(x) < 9) continue;
    f.box(3, 7, 0.2, frameM, x, 0.8, wz);
    f.box(2.4, 6.6, 0.25, doorM, x, 0.8, wz + 0.05);
    for (const dy of [2.5, 4.6]) f.box(2, 0.12, 0.3, mat('#5d7a66'), x, 0.8 + dy, wz + 0.1);
    f.box(0.6, 0.5, 0.3, frameM, x, 6.2, wz + 0.12);
    f.box(3, 5.4, 0.2, frameM, x, 13, wz);
    f.box(2.4, 4.8, 0.25, glass, x, 13.3, wz + 0.05);
    f.box(2.4, 0.15, 0.3, frameM, x, 15.6, wz + 0.1);
  }
  f.box(16, 9, 0.3, frameM, 0, 0.8, wz);
  for (const s of [-1, 1]) panelDoors(f, s * 5.7, 0.8, wz + 0.1, 4, 7.2, doorM, mat('#5d7a66'), gold());
  f.box(3.2, 2.4, 0.4, glass, 0, 4, wz + 0.05);
  sign(f, 'BATHS 25c', 7.2, 1.4, 0, 8.2, wz + 0.25, { bg: '#2a3c55', fg: '#f1ebdc', font: 'bold 80px Georgia, serif' });
  sign(f, 'SUITS AND TOWELS', 6.8, 0.8, 0, 6.8, wz + 0.25, { fg: '#2a3c55', font: 'bold 70px Georgia, serif' });
  const cloth = ['#2a3c66', '#efe8d8', '#7d2f28', '#2a3c66', '#d9cdb0', '#1e2630'].map((c) => mat(c, { roughness: 1 }));
  let ci = 0;
  for (let x = -W / 2 + 6; x <= W / 2 - 6; x += 2.3 + ((ci * 7) % 5) * 0.5) {
    ci++;
    if (ci % 3 === 0) continue;
    const tall = ci % 2 ? 2.8 : 2;
    f.box(1.3, tall, 0.12, cloth[ci % cloth.length], x, 11.8 + 3.2 - tall, z - 0.7);
  }
  f.finish();
}

// --- The Japanese Tea Garden (Air Ship) ------------------------------------------
// On the walk at the lake's southeast corner, just south of the Flames front:
// the Detroit print "Japanese building" (Henry Ford THF241379, c.1905; also LoC
// 4a17576) shows it right beside the Flames end tower, and the view from the
// Chutes (3a01257, 1904), the 1907 panorama (pan.6a12012) and the 1908 tea
// garden view (3a41442) agree. A long two-storey front of dark posts, with tall
// patterned pillars framing a centre bay lettered AIR SHIP, balconies with
// railings along the upper floor, deep tiled eaves and a gable over the centre;
// the five-tiered pagoda rises out of the roof behind the centre bay. The
// south bay housed TEMPTATIONS OF ST. ANTHONY, the north one served tea. A
// plain white hall behind held Santos-Dumont's airship.
export function buildJapanese(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const z = D / 2;
  const post = mat('#5e2f20');
  const wood = mat('#7a4a32');
  const panel = mat('#d8c9a4');
  const plaster = mat('#efe6d0');
  const tiles = tiled('tiles', [6, 3]);
  const H1 = 12, H2 = 25;
  const TW = 84, TD = 36, core = 8; // tea house width, depth, front setback of its walls
  const zc = z - core - (TD - core) / 2;
  f.box(W - 2, 0.15, D - 2, mat('#b3a68e', { roughness: 1 }), 0, 0, 0); // gravel
  // ground floor: walls of lattice panels behind the posts, open to the rooms inside (teahouse.ts)
  teaHouseShell(f, z, panel, post, plaster);
  const inner = Frame.forBlock(ctx, b, facingFor(b));
  teaHouseInside(inner, z);
  const way = lobby(inner, { x: 21.9, z: z - core - 0.5, w: 27, d: 12, h: 11.8, doorX: 24, wall: '#6a5a78', velvet: '#5a2348', title: 'TEMPTATIONS OF ST. ANTHONY', bills: [0, 1, 2].map((i) => showBill('ST. ANTHONY', i)), desk: -1 });
  const small = Frame.forBlock(ctx, b, facingFor(b));
  const lecture = stAnthony(small, 21.9, 26.8, way, z - TD + 0.8, 11.6);
  // balcony slab, posts at its edge and the railing round the upper floor
  f.box(TW, 1, TD, wood, 0, H1, z - TD / 2);
  for (let x = -TW / 2 + 0.6; x <= TW / 2 - 0.5; x += (TW - 1.2) / 8) {
    if (Math.abs(x) > 3) f.box(1.2, H2, 1.2, post, x, 0, z - 0.6);
    const y0 = Math.abs(x) < 7 ? H1 : 0; // none in the way through to the hall
    f.box(1.2, H2 - y0, 1.2, post, x, y0, z - TD + 0.6);
  }
  for (const s of [-1, 1]) for (let zz = z - TD + 0.6 + (TD - 1.2) / 4; zz < z - 1.5; zz += (TD - 1.2) / 4) f.box(1.2, H2, 1.2, post, s * (TW / 2 - 0.6), 0, zz);
  f.balustrade(post, -TW / 2 + 0.6, z - 0.6, TW / 2 - 0.6, z - 0.6, H1 + 1, 3);
  for (const s of [-1, 1]) f.balustrade(post, s * (TW / 2 - 0.6), z - 0.6, s * (TW / 2 - 0.6), z - TD + 0.6, H1 + 1, 3);
  sign(f, 'AIR SHIP', 12, 1.55, 0, 8.6, z - core + 0.4, { bg: '#2b1d16', fg: '#f3e4bb', font: 'bold 110px Georgia, serif' });
  f.box(TW - 2, 1.9, 0.4, wood, 0, H1 - 1.8, z - 0.3); // fascia board under the balcony that carries the signs
  sign(f, 'JAPANESE TEA GARDEN', 24, 1.5, -24, H1 - 1.6, z + 0.05, { bg: '#2b1d16', fg: '#f3e4bb', font: 'bold 76px Georgia, serif' });
  sign(f, 'TEMPTATIONS OF ST. ANTHONY', 24, 1.5, 24, H1 - 1.6, z + 0.05, { bg: '#2b1d16', fg: '#f3e4bb', font: 'bold 64px Georgia, serif' });
  // the tall patterned pillars framing the centre bay and the ends
  const pillar = mat('#7c3b26');
  for (const px2 of [-11, 11, -TW / 2 + 1, TW / 2 - 1]) {
    f.box(2.4, H2 + 1, 2.4, pillar, px2, 0, z - 0.4);
    for (let y = 2; y < H2; y += 3) f.box(2.6, 0.5, 2.6, gold(), px2, y, z - 0.4);
  }
  // upper floor: paper screens between posts
  f.box(TW - 12, H2 - H1 - 1, TD - core, panel, 0, H1 + 1, zc);
  for (let x = -TW / 2 + 8; x <= TW / 2 - 8; x += 3) f.box(0.25, H2 - H1 - 2, 0.25, post, x, H1 + 1.5, z - core + 0.1);
  f.box(TW - 12, 0.3, 0.3, post, 0, H1 + 7, z - core + 0.1);
  // bell-cast hip roof with deep eaves and a front gable
  f.mesh(frustum(TW + 10, TD + 10, TW - 6, TD - 6, 3), tiles, 0, H2, z - TD / 2);
  f.mesh(hipRoof(TW - 6, TD - 6, 8), tiles, 0, H2 + 3, z - TD / 2);
  f.mesh(gableRoof(20, 28, 9), tiles, 0, H2 + 3, z - 14, Math.PI / 2);
  const tri = new THREE.Shape([new THREE.Vector2(-13, 0), new THREE.Vector2(13, 0), new THREE.Vector2(0, 8.4)]);
  f.mesh(new THREE.ShapeGeometry(tri), wood, 0, H2 + 3, z - 4.05);
  f.box(28, 0.6, 0.6, post, 0, H2 + 3, z - 4);
  // lanterns hung under the eaves, bulbs along the eave and balcony
  for (let x = -TW / 2 + 3; x < TW / 2 - 2; x += 5) {
    f.cyl(0.05, 0.05, 1.2, post, x, H2 - 1.2, z + 1.5, 4);
    f.sphere(0.65, mat('#d9573a', { emissive: '#ff8a4a', emissiveIntensity: 0.25 }), x, H2 - 1.8, z + 1.5, 8);
  }
  f.bulbLine(-TW / 2 - 5, H2 + 0.2, z + 5, TW / 2 + 5, H2 + 0.2, z + 5, 1.6);
  f.bulbLine(-TW / 2, H1 + 4, z - 0.2, TW / 2, H1 + 4, z - 0.2, 1.6);
  f.solid(0, z - TD / 2, TW, TD, H1, H2 + 12);
  for (const s of [-1, 1]) f.solid(s * (TW / 2 - 0.6), z - TD / 2, 1.4, TD, 0, H1);
  for (const x of [-11, 11]) f.solid(x, z - 0.4, 2.4, 2.4, 0, H1);
  // the five-tiered pagoda rising out of the roof behind the centre bay
  const px = 0, pz = z - TD + 6;
  let y = 30, s = 24;
  f.box(s - 6, y - H1, s - 6, plaster, px, H1, pz); // stands over the passage to the hall
  f.solid(px, pz, s - 6, s - 6, H1, 80);
  for (let tier = 0; tier < 5; tier++) {
    const h = tier === 0 ? 8 : 6.5;
    f.box(s - 6, h, s - 6, tier % 2 ? plaster : mat('#e2d6bd'), px, y, pz);
    f.balustrade(post, px - (s - 7.2) / 2, pz + (s - 7.2) / 2, px + (s - 7.2) / 2, pz + (s - 7.2) / 2, y + 0.2, 1.3);
    f.mesh(frustum(s + 4, s + 4, s - 4, s - 4, 1.8), tiles, px, y + h, pz);
    f.mesh(hipRoof(s - 4, s - 4, 3.2), tiles, px, y + h + 1.8, pz);
    for (const [cx, cz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) f.bulb(px + cx * (s / 2 + 2), y + h + 0.3, pz + cz * (s / 2 + 2));
    y += h + 2.6;
    s -= 4;
  }
  f.cyl(0.35, 0.5, 16, gold(), px, y + 2, pz, 6);
  for (let k = 0; k < 9; k++) f.mesh(new THREE.TorusGeometry(1.4 - k * 0.1, 0.22, 5, 10), gold(), px, y + 4 + k * 1.3, pz);
  f.bulbLine(px, y + 2, pz + 0.8, px, y + 18, pz + 0.8, 1.2);
  // the airship hall to the south-east
  const { x: hx, z0: hz0, z1: hz1, h: hh } = HALL;
  f.box(37, 1.4, hz0 - hz1 + 1, trim(), hx, hh, (hz0 + hz1) / 2);
  sign(f, 'AIR SHIP', 24, 4, hx, hh - 5.5, hz0 + 0.05, { bg: '#2b241d', fg: '#f3e4bb', font: 'bold 110px Georgia, serif' });
  f.bulbLine(hx - 18, hh + 1.6, hz0 + 0.6, hx + 18, hh + 1.6, hz0 + 0.6, 1.6);
  f.solid(hx, (hz0 + hz1) / 2, 36, hz0 - hz1, hh - 1, hh + 2);
  flag(f, hx, hh + 1.4, hz0 - 4, 14);
  f.finish();
  inner.finishHiddenBeyond(200);
  const lod = small.finishHiddenBeyond(75, { x: 22, z: z - 26 });
  return { update: (dt: number) => { if (inUse(lod)) lecture(dt); } };
}

// --- The Great Divide -----------------------------------------------------------
// The 1907 panorama from the Chutes (pan.6a12012) and the 1908 view of the tea
// garden (3a41442) show a range of jagged papier-mache peaks rising behind the
// Japanese pagoda, pale grey and white like snow-streaked rock, with a dark
// stone viaduct of round arches running across its face and cave mouths where
// the scenic railway went in. Its exact outline is a guess; the peaks are sized
// against the pagoda and the airship tower in those two views.
export function buildGreatDivide(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const z = D / 2;
  const rock = mat('#9d968b', { roughness: 1, flatShading: true });
  const pale = mat('#c9c3b8', { roughness: 1, flatShading: true });
  const darkRock = mat('#5d554c', { roughness: 1, flatShading: true });
  // the range: craggy masses, the highest toward the back, lower spurs toward the walk
  const masses: [number, number, number, number, number, number][] = [
    // x, z, rx, ry, rz, seed
    [-62, -18, 46, 78, 34, 1], [-14, -26, 52, 96, 38, 2], [38, -20, 48, 86, 36, 3], [80, -10, 30, 60, 28, 4],
    [-84, 6, 26, 46, 24, 5], [-40, 16, 34, 48, 26, 6], [8, 14, 36, 54, 26, 7], [52, 18, 32, 44, 24, 8],
  ];
  const range = new RockRange();
  for (const [x, zz, rx, ry, rz, sd] of masses) range.add([rx, ry, rz, sd, { snow: 0.66, tint: '#8a847b', pale: '#c9c3b8' }], x, 0, zz, sd * 0.7);
  // a rock skirt so the masses read as one range
  // (loose boulders along its foot; one wide low mass left a shelf hanging over the walk)
  for (let i = 0; i < 13; i++) {
    const t = (i + 0.5) / 13, r = 8 + ((i * 5) % 4) * 2.4;
    range.add([r, r * 0.8, r * 0.85, 120 + i, { tint: '#857f77', pale: '#c8c2b7' }], -W / 2 + 12 + (W - 24) * t, 0, z - 20 - ((i * 7) % 5) * 2.2, i);
  }
  range.addTo(f);
  // the viaduct across the face
  arcade(f, { width: W - 40, y: 0, height: 34, n: 11, archW: 10, archH: 18, z: z - 18, depth: 6, kind: 'round', wall: darkRock, back: dark() });
  f.box(W - 40, 2, 7, darkRock, 0, 34, z - 21);
  f.solid(0, -4, W - 8, D - 16, 0, 60);
  f.finish();
}

// --- Pike's Peak Railway ----------------------------------------------------------
// Named on the 1907 atlas: a scenic railway in a long round-ended shed. No
// photograph found; modeled as a shed crowned with a painted rock peak.
export function buildPikesPeak(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const H = b.h, z = D / 2;
  const shed = mat('#e3d9c4');
  // the shed stops short of the front, where the lobby is let into it
  const LW = 24, LH = 22.6, LD = 20, lb = z - 3 - LD; // the lobby: width, height, depth, and the z of its back
  const zs = -D / 2 + W / 2, st = 1; // the shed's straight part ends at zs; inside is one hall
  for (const s of [-1, 1]) f.box(st, H, lb - zs, windowsMat(Math.round((D - W / 2) / 14), 1, '#e3d9c4', '#5b5248'), s * (W / 2 - st / 2), 0, (lb + zs) / 2);
  for (const s of [-1, 1]) f.box((W - LW) / 2, H, LD, shed, s * (LW / 2 + (W - LW) / 4), 0, lb + LD / 2);
  f.box(LW, H - LH, LD, shed, 0, LH, lb + LD / 2);
  const inner = Frame.forBlock(ctx, b, facingFor(b));
  const way = lobby(inner, { x: 0, z: z - 3, w: LW, d: LD, h: LH, wall: '#6d7f8f', velvet: '#2f4a6a', title: "PIKE'S PEAK RAILWAY", bills: [0, 1, 2].map((i) => showBill("PIKE'S PEAK", i)), desk: 1 });
  const end = new THREE.Mesh(new THREE.CylinderGeometry(W / 2, W / 2, H, 24, 1, false, Math.PI / 2, Math.PI), shed);
  end.position.set(0, H / 2, -D / 2 + W / 2);
  f.add(end);
  f.box(W + 1, 0.8, D - W / 2 + 1, mat('#9d927f'), 0, H, W / 4);
  roofscape(f, W + 1, D - W / 2 - 100, H + 0.8, 0, W / 4 + 46);
  f.solid(0, zs / 2 - D / 4, W, zs + D / 2, 0, H + 10);
  for (const s of [-1, 1]) f.solid(s * (W / 2 - 0.5), (lb + zs) / 2, 1, lb - zs, 0, H + 10);
  f.solid(0, (lb + zs) / 2, W, lb - zs, H, H + 10);
  for (const s of [-1, 1]) f.solid(s * (W / 4 + 5), (z + lb) / 2, W / 2 - 10, z - lb, 0, H + 10);
  // the painted peak over the shed, in craggy papier-mache like the Great Divide's
  const peaks = new RockRange(), PB = 0.155; // each rock's floor lies this far below its foot: keep it clear of the hall's ceiling
  peaks.add([30, 52, 26, 21, { snow: 0.6, tint: '#8a847b', pale: '#c9c3b8' }], -4, H + 52 * PB, -D / 2 + W / 2 + 14);
  peaks.add([22, 32, 20, 22, { snow: 0.7, tint: '#8a847b', pale: '#c9c3b8' }], 16, H + 32 * PB, -D / 2 + W / 2 + 62);
  peaks.add([18, 22, 16, 23, { tint: '#8a847b', pale: '#c9c3b8' }], -14, H + 22 * PB, 8);
  peaks.addTo(f);
  // the Surf Avenue front: a staff frontispiece with pilasters, a cornice and a
  // segmental pediment, a deep entrance arch with a keystone, bulbs on every line
  const staff = white();
  // front wall, open where the entrance arch is
  f.box((W - 20) / 2, H + 6, 3, staff, -(W + 20) / 4, 0, z - 1.5);
  f.box((W - 20) / 2, H + 6, 3, staff, (W + 20) / 4, 0, z - 1.5);
  f.box(20, H + 6 - 22, 3, staff, 0, 22, z - 1.5);
  for (const sx of [-1, -0.36, 0.36, 1]) {
    const px = sx * (W / 2 - 2.5);
    f.box(4, H + 4, 1.4, trim(), px, 0, z + 0.7);
    f.box(5, 1.6, 2, trim(), px, H + 2.6, z + 0.6);
    f.box(5, 1.2, 2, trim(), px, 0, z + 0.6);
    f.bulbLine(px, 1.4, z + 1.5, px, H + 2.4, z + 1.5, 1.5);
  }
  f.box(W + 2, 1.6, 4, trim(), 0, H + 4.4, z - 1);
  f.box(W + 1, 1, 3.4, trim(), 0, H + 1, z - 0.8);
  const ped = new THREE.Shape();
  ped.moveTo(-W * 0.3, 0); ped.quadraticCurveTo(0, 13, W * 0.3, 0); ped.closePath();
  f.mesh(new THREE.ExtrudeGeometry(ped, { depth: 2.4, bevelEnabled: false, curveSegments: 16 }), staff, 0, H + 6, z - 2.4);
  f.bulbPath(Array.from({ length: 17 }, (_, i) => { const t = i / 16; return { x: -W * 0.3 + t * W * 0.6, y: H + 6 + 13 * 2 * t * (1 - t) }; }), z + 0.3, 1.4);
  arcade(f, { width: W - 24, y: 0, height: H - 3, n: 1, archW: 20, archH: 22, z: z + 0.2, depth: 2, kind: 'round', wall: staff, bulbs: 1.3 });
  f.box(2.6, 3.4, 2.6, trim(), 0, 19.4, z + 0.4); // keystone
  f.mesh(reliefText("PIKE'S PEAK", 3.4, 0.5, { maxWidth: W * 0.62 }), mat('#3a2c1c'), 0, H - 4.6, z + 1.2);
  bulbWord(f, "PIKE'S PEAK", 3, 0, H - 4.4, z + 1.8, W * 0.62, 1.1);
  // ticket booth beside the arch
  f.box(6, 8, 5, mat('#c9b48a'), W / 2 - 9, 0, z + 4);
  f.mesh(new THREE.ConeGeometry(4.6, 3, 4).rotateY(Math.PI / 4), mat('#7b5a3a'), W / 2 - 9, 9.5, z + 4);
  f.box(3.4, 2.4, 0.3, dark(), W / 2 - 9, 4, z + 6.6);
  f.solid(W / 2 - 9, z + 4, 6, 5, 0, 10);
  f.finish();
  inner.finishHiddenBeyond(280);
  const hall = Frame.forBlock(ctx, b, facingFor(b));
  const line = pikesPeak(hall, W - st * 2 - 0.8, way, zs + 0.8, H - 0.9);
  const lod = hall.finishHiddenBeyond(128, { x: 0, z: 8 });
  return { update: (dt: number) => { if (inUse(lod) || line.riding()) line.update(dt); } };
}

const billCache = new Map<string, THREE.Material>();
/** A painted show bill for a side-show front: border, the show's name, a vignette. */
function showBill(name: string, i: number): THREE.Material {
  const key = name + i;
  const hit = billCache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 136; c.height = 200;
  const g = c.getContext('2d')!;
  const grounds = ['#7d2f28', '#2f4466', '#a77a2c'];
  g.fillStyle = '#efe5cc'; g.fillRect(0, 0, 136, 200);
  g.fillStyle = grounds[i % 3]; g.fillRect(6, 6, 124, 188);
  g.strokeStyle = '#efe5cc'; g.lineWidth = 2; g.strokeRect(11, 11, 114, 178);
  g.fillStyle = '#f4e8c8'; g.textAlign = 'center';
  g.font = 'italic 13px Georgia, serif'; g.fillText(['See the', 'Marvel of', 'Now Showing'][i % 3], 68, 32);
  g.font = 'bold 22px Georgia, serif'; g.fillText(name.toUpperCase(), 68, 172, 110);
  // vignette: a face, a lady in a gown, or a starburst, in cream on the ground
  g.fillStyle = '#f1e2bd';
  if (i % 3 === 0) { g.beginPath(); g.ellipse(68, 92, 24, 30, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = grounds[0]; g.beginPath(); g.arc(59, 86, 4, 0, Math.PI * 2); g.arc(77, 86, 4, 0, Math.PI * 2); g.fill(); g.fillRect(60, 104, 16, 3); }
  else if (i % 3 === 1) { g.beginPath(); g.arc(68, 62, 10, 0, Math.PI * 2); g.fill(); g.beginPath(); g.moveTo(60, 74); g.lineTo(76, 74); g.lineTo(92, 140); g.lineTo(44, 140); g.closePath(); g.fill(); }
  else { for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; g.beginPath(); g.moveTo(68, 96); g.lineTo(68 + Math.cos(a) * 46, 96 + Math.sin(a) * 46); g.lineTo(68 + Math.cos(a + 0.12) * 46, 96 + Math.sin(a + 0.12) * 46); g.fill(); } }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
  billCache.set(key, m);
  return m;
}
