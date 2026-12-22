import * as THREE from 'three';
import { BuildCtx } from '../kit';
import { BLOCKS, PARK, SHORE, SURF, surfZ } from '../siteplan';
import { rng } from './carving';

// --- Coney Island around the park --------------------------------------------------
// The streets and houses next door: context, not Dreamland itself. No survey of
// these buildings survives in our sources, so each one is interpreted as an
// ordinary Surf Avenue building of about 1906 (frame and brick, shops and
// saloons below, rooms above), after the ones seen in:
// - the 1907 panorama from the Chutes (LoC 6a12012): low frame sheds and
//   bathhouses with pale flat or low gabled roofs on both sides, a town of small
//   gabled houses running back over flat green land, and Luna Park's white towers;
// - the 1908 "Entrance to Dreamland" photograph: shops with awnings and big
//   signboards along Surf Avenue.
// The Culver Depot stood on the north side of Surf Avenue near West 5th Street.
// The 300 ft Iron Tower (from the 1876 Philadelphia Exposition) is placed where
// the sight lines from the Chutes cross in the 1904 and 1907 views.
//
// Everything is drawn from one texture atlas, so a whole street costs one draw
// call per map cell. Shop signs carry trades, not the names of real businesses.

const A = 2048, C = 256; // atlas size and cell size, px
type Cell = [number, number, number, number]; // u0, v0, u1, v1
const cell = (col: number, row: number, cw = 1, ch = 1): Cell => {
  const p = 3; // inset, so mipmaps don't bleed between cells
  return [(col * C + p) / A, 1 - ((row + ch) * C - p) / A, ((col + cw) * C - p) / A, 1 - (row * C + p) / A];
};
const WALLS = ['#e9e3d3', '#cfae74', '#8f9c86', '#8a4a38', '#c2a27c', '#a8b3b5', '#6f5340', '#dccdb0'];
const BRICK = new Set([3, 4]);
const wallCell = (k: number) => cell(k, 0);
const blankCell = (k: number) => cell(k, 1);
const shopCell = (k: number) => cell(k, 2);
const SOLID = { white: cell(0, 3), cream: cell(1, 3), green: cell(2, 3), brown: cell(3, 3), iron: cell(4, 3), tar: cell(5, 3), tin: cell(6, 3), shingle: cell(7, 3) };
const STRIPE = [cell(0, 4), cell(1, 4)];
const POSTER = cell(2, 4);
const SIGNS = ['OYSTERS & CLAMS', 'RESTAURANT', 'LAGER BEER', 'BATHS', 'CIGARS', 'ICE CREAM', 'PHOTOGRAPHS', 'HOTEL', 'SHOOTING GALLERY', 'CULVER DEPOT', 'CANDY & POP CORN', 'FURNISHED ROOMS'];
const signCell = (k: number): Cell => {
  const y = 5 * C + Math.floor(k / 2) * 128, x = (k % 2) * 1024;
  return [(x + 2) / A, 1 - (y + 126) / A, (x + 1022) / A, 1 - (y + 2) / A];
};

/** Paints the atlas; `lit` paints the windows and shopfronts that glow at night, on black. */
function atlas(lit: boolean) {
  const c = document.createElement('canvas');
  c.width = c.height = A;
  const g = c.getContext('2d')!;
  const r = rng(77);
  g.fillStyle = '#000'; g.fillRect(0, 0, A, A);
  const glow = (warm: number) => `rgb(${Math.round(255 * warm)},${Math.round(176 * warm)},${Math.round(92 * warm)})`;
  const wall = (k: number, x: number, y: number) => {
    g.fillStyle = WALLS[k]; g.fillRect(x, y, C, C);
    if (BRICK.has(k)) {
      for (let row = 0; row < 32; row++) for (let i = -1; i < 12; i++) {
        const t = r();
        g.fillStyle = t < 0.5 ? `rgba(40,14,6,${0.06 + t * 0.3})` : `rgba(255,220,190,${(t - 0.5) * 0.25})`;
        g.fillRect(x + Math.max(0, i * 22 + (row % 2) * 11), y + row * 8, 21, 7);
      }
      g.fillStyle = 'rgba(230,215,195,0.28)';
      for (let row = 0; row < 32; row++) g.fillRect(x, y + row * 8 + 7, C, 1);
    } else if (k === 7) {
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '90,70,40' : '255,250,235'},0.07)`; g.fillRect(x + r() * 250, y + r() * 250, 6, 5); }
    } else {
      // clapboards: each lap a thin shadow with a lighter lip under it
      for (let row = 0; row < 21; row++) {
        const yy = y + row * 12.2;
        g.fillStyle = 'rgba(30,22,12,0.34)'; g.fillRect(x, yy, C, 2);
        g.fillStyle = 'rgba(255,255,250,0.16)'; g.fillRect(x, yy + 2, C, 2);
        g.fillStyle = `rgba(60,45,25,${r() * 0.07})`; g.fillRect(x, yy, C, 12);
      }
    }
  };
  const sash = (x: number, y: number, w: number, h: number, trim: string, k: number) => {
    // casing, hood and sill, glass with a reflection, blind part way down
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x - 11, y - 8, w + 28, h + 26);
    g.fillStyle = trim; g.fillRect(x - 13, y - 12, w + 26, h + 24);
    g.fillRect(x - 18, y - 20, w + 36, 10); g.fillRect(x - 18, y + h + 9, w + 36, 8);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - 13, y - 10, w + 26, 3);
    const gl = g.createLinearGradient(x, y, x + w * 0.6, y + h);
    gl.addColorStop(0, '#46565f'); gl.addColorStop(0.45, '#1c2327'); gl.addColorStop(1, '#2c363b');
    g.fillStyle = gl; g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(232,218,184,0.85)'; g.fillRect(x, y, w, h * (0.16 + ((k * 7) % 5) * 0.07));
    g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x, y, w, 4); g.fillRect(x, y, 3, h);
    g.fillStyle = trim; g.fillRect(x, y + h / 2 - 3, w, 6); g.fillRect(x + w / 2 - 2, y, 4, h);
  };
  for (let k = 0; k < 8; k++) {
    if (!lit) { wall(k, k * C, 0); wall(k, k * C, C); }
    const trim = k === 0 ? '#7d8a78' : BRICK.has(k) ? '#d8cbb2' : '#f0ebdd';
    if (!lit) sash(k * C + 82, 54, 92, 158, trim, k);
    else if (k % 3 !== 1) { g.fillStyle = glow(0.5 + 0.12 * (k % 3)); g.fillRect(k * C + 82, 80, 92, 128); }
    // shopfront: bulkhead, plate glass, door, transom lights
    const x = k * C, y = 2 * C;
    const paint = ['#3f4b3b', '#5b2f26', '#2f3f52', '#7a6a4a', '#4a3a2c', '#e4dcc8', '#33302c', '#6a3b2c'][k];
    if (!lit) {
      g.fillStyle = paint; g.fillRect(x, y, C, C);
      g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x, y, C, 5); g.fillRect(x + 6, y + 205, 150, 40);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + 12, y + 211, 64, 28); g.fillRect(x + 86, y + 211, 64, 28);
    }
    const pane = (px: number, py: number, w: number, h: number) => {
      if (lit) { g.fillStyle = glow(0.8); g.fillRect(x + px, y + py, w, h); return; }
      const gl = g.createLinearGradient(x + px, y + py, x + px + w, y + py + h);
      gl.addColorStop(0, '#5a6a70'); gl.addColorStop(0.3, '#20272a'); gl.addColorStop(1, '#141719');
      g.fillStyle = gl; g.fillRect(x + px, y + py, w, h);
    };
    for (let i = 0; i < 4; i++) pane(8 + i * 38, 14, 32, 30); // transom
    pane(8, 54, 146, 144);
    if (!lit) {
      // goods in the window
      for (let i = 0; i < 26; i++) {
        g.fillStyle = ['#b8893e', '#a44a35', '#d9cba6', '#6b7f5c', '#8d6a49'][Math.floor(r() * 5)];
        const gx = x + 14 + r() * 122, sh = Math.floor(r() * 3), gh = 8 + r() * 20;
        g.fillRect(gx, y + 194 - sh * 34 - gh, 7 + r() * 12, gh);
      }
      g.fillStyle = 'rgba(120,100,70,0.6)'; g.fillRect(x + 8, y + 126, 146, 2); g.fillRect(x + 8, y + 160, 146, 2);
      g.fillStyle = 'rgba(200,220,230,0.16)'; g.beginPath(); g.moveTo(x + 20, y + 54); g.lineTo(x + 70, y + 54); g.lineTo(x + 30, y + 198); g.lineTo(x + 8, y + 198); g.closePath(); g.fill();
    }
    pane(176, 14, 68, 30);
    if (!lit) {
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x + 168, y + 50, 84, 206);
      g.fillStyle = k % 2 ? '#6b4a2e' : '#3c2a1e'; g.fillRect(x + 176, y + 54, 68, 202);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + 186, y + 190, 48, 50);
      g.fillStyle = '#c9a23a'; g.fillRect(x + 184, y + 160, 5, 12);
    }
    pane(186, 66, 48, 108);
  }
  if (!lit) {
    const solid = (k: number, color: string, fn?: (x: number, y: number) => void, row = 3) => {
      const x = k * C, y = row * C;
      g.fillStyle = color; g.fillRect(x, y, C, C);
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,255,255'},0.035)`; g.fillRect(x + r() * 236, y + r() * 236, 20, 20); }
      fn?.(x, y);
    };
    solid(0, '#ece6d8'); solid(1, '#d9ccb0'); solid(2, '#41503f'); solid(3, '#54402f'); solid(4, '#35332f');
    solid(5, '#8d877c', (x, y) => { g.fillStyle = 'rgba(40,36,30,0.35)'; for (let i = 1; i < 6; i++) g.fillRect(x, y + i * 43, C, 3); for (let i = 0; i < 7; i++) { g.fillStyle = 'rgba(50,46,40,0.18)'; g.beginPath(); g.ellipse(x + 30 + r() * 190, y + 30 + r() * 190, 8 + r() * 18, 5 + r() * 10, 0, 0, 7); g.fill(); } });
    solid(6, '#b3aea2', (x, y) => { for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(50,46,40,0.4)'; g.fillRect(x + i * 28.4, y, 3, C); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(x + i * 28.4 + 3, y, 2, C); } });
    solid(7, '#6d5a4b', (x, y) => {
      for (let row = 0; row < 16; row++) for (let i = -1; i < 14; i++) { g.fillStyle = `rgba(${r() < 0.6 ? '20,12,6' : '220,200,180'},${r() * 0.24})`; g.fillRect(x + Math.max(0, i * 19 + (row % 2) * 9), y + row * 16, 18, 14); }
      g.fillStyle = 'rgba(20,12,8,0.45)'; for (let row = 0; row < 16; row++) g.fillRect(x, y + row * 16 + 14, C, 2);
    });
    for (const [k, col] of [[0, '#9a3b30'], [1, '#3c5a4a']] as const) solid(k, '#efe7d6', (x, y) => { g.fillStyle = col; for (let i = 0; i < 4; i++) g.fillRect(x + i * 64, y, 32, C); }, 4);
    solid(2, '#c9bda2', (x, y) => {
      for (let i = 0; i < 12; i++) {
        const px = x + 6 + (i % 4) * 62, py = y + 6 + Math.floor(i / 4) * 84;
        g.fillStyle = ['#a8402f', '#e6d7ae', '#34506b', '#c98b32', '#5a6e4c'][Math.floor(r() * 5)]; g.fillRect(px, py, 56, 78);
        g.fillStyle = 'rgba(20,16,12,0.75)'; g.fillRect(px + 8, py + 8, 40, 8); g.fillRect(px + 14, py + 22, 28, 4); g.fillRect(px + 10, py + 64, 36, 5);
        g.fillStyle = 'rgba(255,245,220,0.6)'; g.beginPath(); g.arc(px + 28, py + 44, 13, 0, 7); g.fill();
      }
    }, 4);
  }
  SIGNS.forEach((s, k) => {
    const y = 5 * C + Math.floor(k / 2) * 128, x = (k % 2) * 1024;
    const [bg, fg] = [['#23364a', '#f0e4c4'], ['#7a2a20', '#f3e6c6'], ['#1f1c19', '#dcb45a'], ['#eee6d2', '#7a2a20'], ['#2f4536', '#f0e4c4'], ['#eee6d2', '#23364a']][k % 6];
    if (!lit) {
      g.fillStyle = bg; g.fillRect(x, y, 1024, 128);
      g.strokeStyle = fg; g.lineWidth = 4; g.strokeRect(12, 12 + y, 0, 0); g.strokeRect(x + 12, y + 12, 1000, 104);
    }
    g.fillStyle = lit ? '#3a2612' : fg;
    if (lit) { g.fillRect(x, y, 1024, 128); return; }
    g.font = 'bold 82px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(s, x + 512, y + 68, 940);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

type P3 = [number, number, number];
/** Collects quads mapped onto atlas cells. */
class Pen {
  pos: number[] = []; nor: number[] = []; uv: number[] = [];
  /** Corners counter-clockwise from the lower left, seen from outside. */
  quad(a: P3, b: P3, c: P3, d: P3, [u0, v0, u1, v1]: Cell) {
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    // a gable's top edge can shrink to a point; fall back on the other diagonal
    const n = new THREE.Vector3(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]).normalize();
    for (const [p, u, v] of [[a, u0, v0], [b, u1, v0], [c, u1, v1], [a, u0, v0], [c, u1, v1], [d, u0, v1]] as [P3, number, number][]) {
      this.pos.push(...p); this.nor.push(n.x, n.y, n.z); this.uv.push(u, v);
    }
  }
  box(w: number, h: number, d: number, x: number, y: number, z: number, c: Cell) {
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h;
    this.quad([x0, y, z1], [x1, y, z1], [x1, y1, z1], [x0, y1, z1], c);
    this.quad([x1, y, z0], [x0, y, z0], [x0, y1, z0], [x1, y1, z0], c);
    this.quad([x1, y, z1], [x1, y, z0], [x1, y1, z0], [x1, y1, z1], c);
    this.quad([x0, y, z0], [x0, y, z1], [x0, y1, z1], [x0, y1, z0], c);
    this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], c);
    if (y > 5) this.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], c);
  }
  /** One wall of a building, a grid of bays; `pick(col, row)` says which cell each bay shows. */
  wall(a: P3, b: P3, y0: number, y1: number, cols: number, rows: number, pick: (i: number, j: number) => Cell) {
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      const s = i / cols, t = (i + 1) / cols, yb = y0 + ((y1 - y0) * j) / rows, yt = y0 + ((y1 - y0) * (j + 1)) / rows;
      const L = (k: number, y: number): P3 => [a[0] + (b[0] - a[0]) * k, y, a[2] + (b[2] - a[2]) * k];
      this.quad(L(s, yb), L(t, yb), L(t, yt), L(s, yt), pick(i, j));
    }
  }
  /** Gable roof with the ridge along z (so the gable faces the street), eaves overhanging by `o`. */
  gable(w: number, d: number, y: number, h: number, roof: Cell, wall: Cell, x = 0, z = 0, o = 1.2) {
    const hw = w / 2, hd = d / 2, dy = (o * h) / hw;
    for (const s of [1, -1]) this.quad([x - s * hw, y, z + s * hd], [x + s * hw, y, z + s * hd], [x, y + h, z + s * hd], [x, y + h, z + s * hd], wall);
    const n = Math.max(1, Math.round(d / 18));
    for (let i = 0; i < n; i++) {
      const za = z - hd - o + ((d + 2 * o) * i) / n, zb = z - hd - o + ((d + 2 * o) * (i + 1)) / n;
      this.quad([x + hw + o, y - dy, zb], [x + hw + o, y - dy, za], [x, y + h + 0.3, za], [x, y + h + 0.3, zb], roof);
      this.quad([x - hw - o, y - dy, za], [x - hw - o, y - dy, zb], [x, y + h + 0.3, zb], [x, y + h + 0.3, za], roof);
    }
  }
  mesh(m: THREE.Material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}

interface Shop { w: number; d: number; floors: number; wall: number; roof: 'flat' | 'gable'; shop: boolean; porch: boolean; sign: number; seed: number }

/** A street building facing local +z, its front at z = d / 2. Returns its height. */
function building(p: Pen, o: Shop) {
  const { w, d, floors, wall, shop, seed } = o;
  const G = 12, F = 10.5, H = G + (floors - 1) * F, z = d / 2, hw = w / 2;
  const bays = Math.max(2, Math.round(w / 9)), deep = Math.max(2, Math.round(d / 11));
  const win = wallCell(wall), blank = blankCell(wall);
  const trim = BRICK.has(wall) ? SOLID.cream : SOLID.white;
  // ground floor: shopfronts between piers, or windows
  if (shop) {
    const n = Math.max(1, Math.round(w / 12.5));
    p.wall([-hw, 0, z], [hw, 0, z], 0, G - 1.6, n, 1, (i) => shopCell((seed + i * 3) % 8));
    for (let i = 0; i <= n; i++) p.box(1, G - 1.6, 0.9, -hw + 0.5 + ((w - 1) * i) / n, 0, z + 0.3, i % n ? SOLID.brown : trim);
    p.quad([-hw, G - 1.6, z], [hw, G - 1.6, z], [hw, G, z], [-hw, G, z], SOLID.brown);
    p.box(w + 0.8, 0.8, 1.8, 0, G - 0.8, z + 0.7, trim);
    // awnings, let down over some of the shops
    for (let i = 0; i < n; i++) if ((seed + i) % 3 !== 0) {
      const x0 = -hw + (w * i) / n + 0.8, x1 = -hw + (w * (i + 1)) / n - 0.8, s = STRIPE[seed % 2];
      p.quad([x0, G - 4.4, z + 6], [x1, G - 4.4, z + 6], [x1, G - 1.4, z + 0.6], [x0, G - 1.4, z + 0.6], s);
      p.quad([x1, G - 4.5, z + 5.9], [x0, G - 4.5, z + 5.9], [x0, G - 1.5, z + 0.5], [x1, G - 1.5, z + 0.5], s);
      p.box(x1 - x0, 0.8, 0.08, (x0 + x1) / 2, G - 5.2, z + 6, s);
    }
    // the signboard over the shops
    const sw = Math.min(w - 2, 26);
    p.box(sw + 0.6, 3.4, 0.4, 0, G + 0.3, z + 0.9, SOLID.brown);
    p.quad([-sw / 2, G + 0.45, z + 1.15], [sw / 2, G + 0.45, z + 1.15], [sw / 2, G + 3.55, z + 1.15], [-sw / 2, G + 3.55, z + 1.15], signCell(o.sign));
  } else {
    p.wall([-hw, 0, z], [hw, 0, z], 0, G, bays, 1, (i) => (i === bays >> 1 ? shopCell(seed % 8) : win));
  }
  // upper floors, sides and back
  if (floors > 1) p.wall([-hw, 0, z], [hw, 0, z], G, H, bays, floors - 1, () => win);
  const side = (i: number, j: number) => ((i + j * 2 + seed) % 3 ? win : blank);
  p.wall([hw, 0, z], [hw, 0, -z], 0, H, deep, floors, side);
  p.wall([-hw, 0, -z], [-hw, 0, z], 0, H, deep, floors, side);
  p.wall([hw, 0, -z], [-hw, 0, -z], 0, H, bays, floors, side);
  // sills, heads and corner boards that stand off the wall
  for (let j = 1; j < floors; j++) for (let i = 0; i < bays; i++) {
    const x = -hw + (w * (i + 0.5)) / bays, y = G + (j - 1) * F;
    p.box((w / bays) * 0.52, 0.35, 0.7, x, y + 1.35, z + 0.3, trim);
    p.box((w / bays) * 0.54, 0.5, 0.8, x, y + 8.65, z + 0.35, trim);
  }
  for (const s of [-1, 1]) p.box(0.9, H - G, 0.9, s * (hw - 0.35), G, z - 0.3, trim);
  let top = H;
  if (o.roof === 'flat') {
    // bracketed cornice on the street, a low parapet behind, a tarred roof
    p.quad([-hw, H, z], [hw, H, z], [hw, H, -z], [-hw, H, -z], SOLID.tar);
    p.box(w + 0.6, 2, 1, 0, H - 0.4, z + 0.2, trim);
    p.box(w + 2, 0.8, 2.6, 0, H + 1.6, z + 0.5, trim);
    for (let i = 0; i <= bays; i++) p.box(0.6, 1.6, 1.3, -hw + 0.5 + ((w - 1) * i) / bays, H, z + 0.9, trim);
    for (const s of [-1, 1]) p.box(0.7, 1.2, d, s * (hw - 0.3), H, 0, blank);
    p.box(w, 1.2, 0.7, 0, H, -z + 0.35, blank);
    p.box(5, 2, 4, hw * 0.3, H, -d * 0.12, SOLID.tin); // skylight
    top += 2.4;
    if (seed % 4 === 1 && w > 26) {
      // a stepped false front with a second sign
      p.box(w * 0.5, 4.6, 0.8, 0, H + 2.4, z + 0.1, trim);
      const sw = w * 0.45;
      p.quad([-sw / 2, H + 3, z + 0.55], [sw / 2, H + 3, z + 0.55], [sw / 2, H + 6.4, z + 0.55], [-sw / 2, H + 6.4, z + 0.55], signCell((o.sign + 5) % 9));
      top += 4.6;
    }
    if (seed % 5 === 2) {
      // water tank on a stand
      for (const sx of [-2, 2]) for (const sz of [-2, 2]) p.box(0.4, 6, 0.4, -hw * 0.4 + sx, H, -d * 0.2 + sz, SOLID.brown);
      for (let k = 0; k < 10; k++) {
        const a0 = (k / 10) * Math.PI * 2, a1 = ((k + 1) / 10) * Math.PI * 2, X = -hw * 0.4, Z = -d * 0.2, R = 3.4;
        const q = (a: number, y: number, rr = R): P3 => [X + Math.sin(a) * rr, y, Z + Math.cos(a) * rr];
        p.quad(q(a0, H + 6), q(a1, H + 6), q(a1, H + 13), q(a0, H + 13), SOLID.brown);
        p.quad(q(a0, H + 13, R + 0.4), q(a1, H + 13, R + 0.4), q(a1, H + 16, 0), q(a0, H + 16, 0), SOLID.tar);
      }
    }
  } else {
    const h = w * 0.36;
    p.gable(w, d, H, h, seed % 2 ? SOLID.shingle : SOLID.tin, blank);
    p.box(3.4, 5, 0.5, 0, H + h * 0.18, z + 0.15, trim); // attic window
    p.box(2.4, 4, 0.5, 0, H + h * 0.18 + 0.5, z + 0.3, SOLID.iron);
    top += h;
  }
  // chimneys
  const brick = blankCell(3);
  p.box(2.2, top - H + 4, 2.2, -hw * 0.62, H, -d * 0.3, brick);
  p.box(2.7, 0.6, 2.7, -hw * 0.62, top + 4, -d * 0.3, SOLID.cream);
  // a two-storey veranda across the front of the hotels
  if (o.porch) {
    const n = bays, pd = 6.5;
    for (let j = 1; j < Math.min(floors, 3); j++) {
      const y = G + (j - 1) * F;
      p.box(w, 0.6, pd, 0, y - 0.6, z + pd / 2, trim);
      p.box(w, 0.25, 0.3, 0, y + 2.8, z + pd - 0.2, trim);
      p.box(w, 0.25, 0.3, 0, y + 0.5, z + pd - 0.2, trim);
      for (let k = 0; k <= w / 1.1; k++) p.box(0.14, 2.3, 0.14, -hw + k * 1.1, y + 0.6, z + pd - 0.2, trim);
    }
    const y1 = G + (Math.min(floors, 3) - 1) * F;
    p.quad([-hw - 0.6, y1 - 1.2, z + pd + 0.8], [hw + 0.6, y1 - 1.2, z + pd + 0.8], [hw + 0.6, y1 + 0.8, z], [-hw - 0.6, y1 + 0.8, z], SOLID.tin);
    for (let i = 0; i <= n; i++) p.box(0.6, y1 - 1, 0.6, -hw + 0.3 + ((w - 0.6) * i) / n, 0, z + pd - 0.4, trim);
  }
  return top;
}

/** A long low bathhouse or carousel shed: clapboard, a pale low-pitched roof with a monitor along the ridge. */
function shed(p: Pen, w: number, d: number, h: number, wall: number) {
  const hw = w / 2, z = d / 2, cols = Math.round(w / 11), deep = Math.max(2, Math.round(d / 11));
  const pick = (i: number) => (i % 2 ? wallCell(wall) : blankCell(wall));
  p.wall([-hw, 0, z], [hw, 0, z], 0, h, cols, 1, pick);
  p.wall([hw, 0, -z], [-hw, 0, -z], 0, h, cols, 1, pick);
  p.wall([hw, 0, z], [hw, 0, -z], 0, h, deep, 1, pick);
  p.wall([-hw, 0, -z], [-hw, 0, z], 0, h, deep, 1, pick);
  const rh = w * 0.13;
  p.gable(w, d, h, rh, SOLID.tin, blankCell(wall), 0, 0, 2);
  p.wall([w * 0.09, 0, d * 0.4], [w * 0.09, 0, -d * 0.4], h + rh * 0.7, h + rh + 3, deep, 1, () => wallCell(wall));
  p.wall([-w * 0.09, 0, -d * 0.4], [-w * 0.09, 0, d * 0.4], h + rh * 0.7, h + rh + 3, deep, 1, () => wallCell(wall));
  p.gable(w * 0.18, d * 0.8, h + rh + 3, 2.4, SOLID.tin, blankCell(wall), 0, 0, 1.2);
  return h + rh + 5;
}

export function buildTown(ctx: BuildCtx, surf: THREE.Object3D) {
  const { root, solid } = ctx;
  const m = new THREE.MeshStandardMaterial({ map: atlas(false), roughness: 0.88, emissiveMap: atlas(true), emissive: '#000000' });
  const r = rng(1906);
  const put = (p: Pen, parent: THREE.Object3D, x: number, z: number, ry: number) => {
    const mesh = p.mesh(m);
    mesh.position.set(x, 0, z);
    mesh.rotation.y = ry;
    parent.add(mesh);
    return mesh;
  };
  let seed = 3, sign = 0;
  const nextSign = () => { sign = (sign + 1) % 12; if (sign === 9) sign = 10; return sign; }; // 9 is the depot's own
  const random = (w: number, d: number, tall = false): Shop => {
    seed++;
    const roof = !tall && r() < 0.3 && w < 38 ? 'gable' : 'flat';
    return { w, d, floors: 2 + Math.floor(r() * (tall ? 3 : 2)), wall: (seed * 5 + 2) % 8, roof, shop: true, porch: false, sign: nextSign(), seed };
  };

  // --- North side of Surf Avenue, standing behind its own sidewalk
  const front = -SURF.width - 15;
  const surfSolid = (x: number, w: number, d: number, h: number) => {
    // the avenue runs slightly off the park grid: cover the turned footprint with a chain of boxes
    const n = Math.ceil(w / 14), ca = Math.cos(SURF.angle), sa = Math.sin(SURF.angle);
    for (let i = 0; i < n; i++) {
      const lx = x - w / 2 + (w * (i + 0.5)) / n, lz = front - d / 2;
      solid(SURF.x + lx * ca - lz * sa, SURF.z + lx * sa + lz * ca, w / n + 1, d, 0, h);
    }
  };
  for (let x = -820; x < 900;) {
    // the Culver Depot, by West 5th Street
    if (x > 232 && x < 300) {
      const p = new Pen(), w = 150, d = 60;
      p.wall([-75, 0, 30], [75, 0, 30], 0, 15, 12, 1, (i) => (i % 3 === 1 ? shopCell(7) : wallCell(4)));
      p.wall([75, 0, 30], [75, 0, -30], 0, 15, 5, 1, () => wallCell(4));
      p.wall([-75, 0, -30], [-75, 0, 30], 0, 15, 5, 1, () => wallCell(4));
      p.box(w + 8, 0.8, 12, 0, 12.6, 35, SOLID.green); // canopy over the sidewalk
      for (let i = 0; i <= 12; i++) p.box(0.6, 12.6, 0.6, -75 + i * 12.5, 0, 39.5, SOLID.iron);
      p.box(w + 3, 1.6, d + 3, 0, 15, 0, SOLID.cream);
      p.gable(w, d, 16.6, 13, SOLID.tar, blankCell(4), 0, 0, 2);
      p.box(44, 14, 3, 0, 15, 30, blankCell(4)); // the centre front, carrying the sign
      p.box(46, 1.4, 5, 0, 29, 30.4, SOLID.cream);
      p.quad([-19, 19, 31.6], [19, 19, 31.6], [19, 24.4, 31.6], [-19, 24.4, 31.6], signCell(9));
      put(p, surf, x + w / 2, front - d / 2, 0);
      surfSolid(x + w / 2, w, d, 30);
      x += w + 16;
      continue;
    }
    const w = 24 + Math.floor(r() * 5) * 7, d = 44 + r() * 14;
    const p = new Pen(), o = random(w, d, r() < 0.4);
    o.porch = w > 40;
    if (o.porch) { o.shop = r() < 0.5; o.sign = 7; o.floors = 3; o.roof = 'flat'; }
    const h = building(p, o);
    put(p, surf, x + w / 2, front - d / 2, 0);
    surfSolid(x + w / 2, w, d, h);
    x += w + (seed % 7 === 0 ? 34 : seed % 3 === 0 ? 5 : 0.4); // side streets and alleys
  }

  // --- South side: the lots in front of the park's northwest corner
  const shops = BLOCKS.find((b) => b.id === 'surf-shops')!;
  for (let x = PARK.west + 2; x < shops.x - shops.w / 2 - 20;) {
    const w = Math.min(24 + Math.floor(r() * 4) * 7, shops.x - shops.w / 2 - 3 - x), d = 34;
    const p = new Pen(), h = building(p, random(w, d));
    const cx = x + w / 2, cz = surfZ(cx) + 4 + d / 2;
    put(p, root, cx, cz, Math.PI - SURF.angle);
    solid(cx, cz, w, d, 0, h);
    x += w + 0.6;
  }
  // and beyond the park on both sides
  for (const [x0, x1] of [[-820, PARK.west - 70], [PARK.east + 30, 900]]) for (let x = x0; x < x1;) {
    const w = 26 + Math.floor(r() * 4) * 7, d = 40, p = new Pen(), h = building(p, random(w, d));
    const cx = x + w / 2, cz = surfZ(cx) + 4 + d / 2;
    put(p, root, cx, cz, Math.PI - SURF.angle);
    solid(cx, cz, w, d, 0, h);
    x += w + (seed % 5 === 0 ? 20 : 0.6);
  }

  // --- West and east neighbours: bathhouses, sheds and boarding houses
  for (const [x0, w0, face] of [[PARK.west - 75, 104, Math.PI / 2], [PARK.east + 70, 86, -Math.PI / 2]] as const) {
    for (let z = 128; z < 836;) {
      const len = 44 + Math.floor(r() * 4) * 14, p = new Pen();
      seed++;
      let h: number;
      if (seed % 3 !== 2) {
        h = shed(p, len, w0, 15 + r() * 8, [0, 5, 7, 1][seed % 4]);
        put(p, root, x0, z + len / 2, face);
      } else {
        const o = random(Math.min(len, 52), w0 * 0.6);
        o.shop = false; o.porch = true; o.floors = 3;
        h = building(p, o);
        put(p, root, x0, z + len / 2, face);
      }
      solid(x0, z + len / 2, w0, len, 0, h);
      z += len + 8;
    }
  }

  // --- The town and the flat country behind
  {
    const p = new Pen();
    const trees: THREE.Matrix4[] = [];
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    const house = (x: number, z: number, turn: boolean) => {
      const w = 18 + r() * 14, d = 24 + r() * 16, h = 11 + Math.floor(r() * 3) * 6, k = Math.floor(r() * 8);
      const t = new Pen();
      const rows = Math.round(h / 9);
      const wl = (a: P3, b: P3, n: number) => t.wall(a, b, 0, h, n, rows, (i, j) => ((i + j + k) % 3 ? wallCell(k) : blankCell(k)));
      const hw = w / 2, hd = d / 2;
      wl([-hw, 0, hd], [hw, 0, hd], 2); wl([hw, 0, -hd], [-hw, 0, -hd], 2);
      wl([hw, 0, hd], [hw, 0, -hd], 3); wl([-hw, 0, -hd], [-hw, 0, hd], 3);
      if (r() < 0.7) t.gable(w, d, h, w * (0.3 + r() * 0.2), r() < 0.5 ? SOLID.shingle : SOLID.tin, blankCell(k));
      else t.box(w + 1.4, 1.4, d + 1.4, 0, h, 0, SOLID.tar);
      for (let i = 0; i < t.pos.length; i += 3) {
        const lx = t.pos[i], lz = t.pos[i + 2], nx = t.nor[i], nz = t.nor[i + 2];
        p.pos.push(x + (turn ? lz : lx), t.pos[i + 1], z + (turn ? -lx : lz));
        p.nor.push(turn ? nz : nx, t.nor[i + 1], turn ? -nx : nz);
      }
      p.uv.push(...t.uv);
    };
    const land = (x: number, z: number) => {
      // streets every 260 ft or so; the building thins out to the north
      const near = Math.max(0, 1 - Math.hypot(Math.max(0, Math.abs(x) - 700), Math.min(0, z + 300)) / 2600);
      if (r() < near * 0.85) house(x + (r() - 0.5) * 12, z + (r() - 0.5) * 12, r() < 0.5);
      else if (r() < 0.75) {
        const s = 7 + r() * 9;
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6);
        trees.push(m4.compose(new THREE.Vector3(x + (r() - 0.5) * 50, s * 0.75, z + (r() - 0.5) * 50), q, new THREE.Vector3(s, s * (0.8 + r() * 0.5), s)).clone());
      }
    };
    for (let z = -215; z > -2600; z -= 62 - z * 0.012) for (let x = -2600; x < 2600; x += 54 - z * 0.02) {
      if (Math.abs(((x + 3900) % 260) - 130) > 112) continue;
      if (z > surfZ(x) - SURF.width - 130) continue;
      if (Math.hypot(x - IRON.x, z - IRON.z) < 70) continue;
      land(x, z);
    }
    for (const s of [-1, 1]) for (let x = 600; x < 2600; x += 46) for (let z = 110; z < 800; z += 54) if ((x - 600) % 230 < 190) land(s * x + (r() - 0.5) * 16, z + (r() - 0.5) * 22);
    const far = p.mesh(m);
    far.castShadow = far.receiveShadow = false;
    far.userData.noPick = far.userData.noMirror = true;
    root.add(far);
    const tg = new THREE.IcosahedronGeometry(1, 1);
    const tp = tg.attributes.position;
    for (let i = 0; i < tp.count; i++) {
      const k = 1 + 0.22 * Math.sin(tp.getX(i) * 7 + tp.getY(i) * 5) * Math.cos(tp.getZ(i) * 6);
      tp.setXYZ(i, tp.getX(i) * k, tp.getY(i) * k, tp.getZ(i) * k);
    }
    tg.computeVertexNormals();
    const tm = new THREE.MeshStandardMaterial({ color: '#74855a', roughness: 1 });
    tm.userData.noLook = true;
    // the ones far off are plain faceted lumps, too small to tell
    const isFar = (t: THREE.Matrix4) => t.elements[14] < -900 || Math.abs(t.elements[12]) > 1300;
    for (const [geo, set] of [[tg, trees.filter((t) => !isFar(t))], [new THREE.IcosahedronGeometry(1, 0), trees.filter(isFar)]] as const) {
      const inst = new THREE.InstancedMesh(geo, tm, set.length);
      set.forEach((t, i) => inst.setMatrixAt(i, t));
      inst.userData.noPick = inst.userData.noMirror = true;
      root.add(inst);
    }
    // flat green and dun land to the horizon, with the beach running on past the park
    const green = new THREE.MeshStandardMaterial({ color: '#98996f', roughness: 1 });
    const shore = new THREE.MeshStandardMaterial({ color: '#d8c9a0', roughness: 1 });
    green.userData.noLook = shore.userData.noLook = true;
    for (const [w, d, mm, y, z] of [[12000, 7000, green, -0.25, 860 - 3500], [9000, SHORE.z0 - 842, shore, -0.12, (842 + SHORE.z0) / 2]] as [number, number, THREE.Material, number, number][]) {
      const g = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mm);
      g.position.set(0, y, z);
      g.userData.noPick = true;
      root.add(g);
    }
    // and its foreshore sloping into the sea, just under the park's own (world.ts)
    const fore = new THREE.Mesh(new THREE.PlaneGeometry(9000, 150).rotateX(-Math.PI / 2 + Math.atan(SHORE.slope)), shore);
    fore.position.set(0, -0.14 - 75 * SHORE.slope, SHORE.z0 + 75);
    fore.userData.noPick = true;
    root.add(fore);
  }

  // --- The Iron Tower: an open iron frame round a lift shaft, with decks at mid height and at the top
  {
    const p = new Pen(), I = SOLID.iron, W = 23, H = 300;
    const beam = (a: P3, b: P3, t: number) => {
      // a thin square bar between two points
      const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const s = (Math.abs(d.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).cross(d).normalize().multiplyScalar(t / 2);
      const u = d.clone().cross(s);
      const c = (e: P3, i: number, j: number): P3 => [e[0] + s.x * i + u.x * j, e[1] + s.y * i + u.y * j, e[2] + s.z * i + u.z * j];
      const k = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (let i = 0; i < 4; i++) { const [q0, q1] = [k[i], k[(i + 1) % 4]]; p.quad(c(a, q0[0], q0[1]), c(a, q1[0], q1[1]), c(b, q1[0], q1[1]), c(b, q0[0], q0[1]), I); }
    };
    const at = (y: number) => W * (1 - 0.32 * (y / H)); // half width, tapering
    const ring = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
    const pt = (i: number, y: number): P3 => { const q = ring[((i % 8) + 8) % 8], h = at(y); return [q[0] * h, y, q[1] * h]; };
    const L = 12;
    for (let l = 0; l < L; l++) {
      const y0 = (H - 14) * (l / L), y1 = (H - 14) * ((l + 1) / L);
      for (let i = 0; i < 8; i++) {
        beam(pt(i, y0), pt(i, y1), i % 2 ? 0.9 : 1.6);
        beam(pt(i, y1), pt(i + 1, y1), 0.7);
        beam(pt(i, y0), pt(i + 1, y1), 0.4);
        beam(pt(i + 1, y0), pt(i, y1), 0.4);
      }
      for (const [sx, sz] of [[-4, -4], [4, -4], [4, 4], [-4, 4]]) beam([sx, y0, sz], [sx, y1, sz], 0.9);
      p.box(8.6, 0.5, 8.6, 0, y1, 0, I);
    }
    for (const [y, w, roof] of [[160, 50, 0], [262, 44, 0], [286, 44, 1]] as const) {
      p.box(w, 1.4, w, 0, y, 0, SOLID.brown);
      for (const s of [-1, 1]) { p.box(w, 3.4, 0.3, 0, y + 1.4, (s * w) / 2, SOLID.cream); p.box(0.3, 3.4, w, (s * w) / 2, y + 1.4, 0, SOLID.cream); }
      if (roof) {
        for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.box(0.7, 11, 0.7, (sx * w) / 2, y, (sz * w) / 2, I);
        p.box(w + 5, 1, w + 5, 0, y + 11, 0, SOLID.tar);
      }
    }
    put(p, root, IRON.x, IRON.z, 0);
    solid(IRON.x, IRON.z, 48, 48, 0, 300);
  }

  // --- Luna Park's white towers on the skyline to the northwest (1907 panorama)
  {
    const p = new Pen(), w = SOLID.white;
    const spire = (x: number, z: number, s: number, h: number) => {
      p.box(s, h * 0.6, s, x, 0, z, w);
      p.box(s * 1.2, 2, s * 1.2, x, h * 0.6, z, SOLID.cream);
      p.box(s * 0.66, h * 0.16, s * 0.66, x, h * 0.6 + 2, z, w);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2, b = ((k + 1) / 8) * Math.PI * 2, y = h * 0.76 + 2;
        const c = (t: number, yy: number, R: number): P3 => [x + Math.sin(t) * R, yy, z + Math.cos(t) * R];
        p.quad(c(a, y, s * 0.42), c(b, y, s * 0.42), c(b, y + h * 0.08, s * 0.4), c(a, y + h * 0.08, s * 0.4), w);
        p.quad(c(a, y + h * 0.08, s * 0.4), c(b, y + h * 0.08, s * 0.4), c(b, h, 0.1), c(a, h, 0.1), SOLID.cream);
      }
    };
    spire(-640, -480, 26, 200); // the Electric Tower
    for (let k = 0; k < 22; k++) spire(-830 + (k % 11) * 40 + r() * 14, -290 - Math.floor(k / 11) * 330 + r() * 30, 9 + r() * 7, 58 + r() * 48);
    p.box(420, 24, 60, -640, 0, -262, w);
    const luna = p.mesh(m);
    luna.castShadow = false;
    luna.userData.noPick = luna.userData.noMirror = true;
    root.add(luna);
  }

  return {
    setNight(night: boolean) { m.emissive.set(night ? '#ffffff' : '#000000'); m.emissiveIntensity = night ? 0.9 : 0; },
  };
}

/** The Iron Tower's place: see the note at the top. */
const IRON = { x: 480, z: -190 };
