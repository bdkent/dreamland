import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { pointedArchPoints, mat } from '../kit';

// Shared ornament and roof shapes for the promenade buildings.

export type P2 = { x: number; y: number };

/** Outline of a pointed (Gothic) arch, `w` wide and `h` to the apex, bottom center at (ox, oy). */
export function pointedArch(w: number, h: number, ox = 0, oy = 0, segs = 8): THREE.Vector2[] {
  const halfW = w / 2;
  const radius = w * 0.85;
  const rise = Math.sqrt(radius * radius - (radius - halfW) ** 2);
  const spring = Math.max(0, h - rise);
  return pointedArchPoints(halfW, spring, radius, segs).map((p) => new THREE.Vector2(p.x + ox, p.y + oy));
}

/** Outline of a round arch, `w` wide and `h` to the crown, bottom center at (ox, oy). */
export function roundArch(w: number, h: number, ox = 0, oy = 0, segs = 12): THREE.Vector2[] {
  const r = w / 2;
  const pts = [new THREE.Vector2(ox - r, oy)];
  for (let i = 0; i <= segs; i++) {
    const a = Math.PI - (i / segs) * Math.PI;
    pts.push(new THREE.Vector2(ox + Math.cos(a) * r, oy + Math.max(0, h - r) + Math.sin(a) * r));
  }
  pts.push(new THREE.Vector2(ox + r, oy));
  return pts;
}

export function circle(r: number, ox: number, oy: number, segs = 12): THREE.Vector2[] {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    pts.push(new THREE.Vector2(ox + Math.cos(a) * r, oy + Math.sin(a) * r));
  }
  return pts;
}

export function rect(w: number, h: number, ox: number, oy: number): THREE.Vector2[] {
  return [new THREE.Vector2(ox - w / 2, oy), new THREE.Vector2(ox - w / 2, oy + h), new THREE.Vector2(ox + w / 2, oy + h), new THREE.Vector2(ox + w / 2, oy)];
}

/**
 * A flat wall `w` wide and `h` high with openings cut through it, extruded
 * `depth` toward -z so its front face lies on z = 0. Bottom center at origin.
 */
export function pierced(w: number, h: number, holes: THREE.Vector2[][], depth: number) {
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(w / 2, h), new THREE.Vector2(-w / 2, h)]);
  for (const hole of holes) s.holes.push(new THREE.Path(hole));
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 });
  geo.translate(0, 0, -depth);
  return geo;
}

/** An extruded outline (e.g. an arch moulding) of thickness `depth`, front at z = 0. */
export function solidShape(pts: THREE.Vector2[], depth: number, holes: THREE.Vector2[][] = []) {
  const s = new THREE.Shape(pts);
  for (const h of holes) s.holes.push(new THREE.Path(h));
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 6 });
  geo.translate(0, 0, -depth);
  return geo;
}

/** A band following an open outline (the arch line without its feet), `t` wide. */
export function archBand(pts: THREE.Vector2[], t: number, depth: number) {
  const inner = pts.slice(1, -1);
  const outer = inner.map((p, i) => {
    const a = inner[Math.max(0, i - 1)], b = inner[Math.min(inner.length - 1, i + 1)];
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    return new THREE.Vector2(p.x - (dy / l) * t, p.y + (dx / l) * t);
  });
  return solidShape([...inner, ...outer.reverse()], depth);
}

function buildGeo(tris: number[][]) {
  const pos: number[] = [];
  const uv: number[] = [];
  for (const t of tris) {
    pos.push(...t);
    for (let i = 0; i < 3; i++) uv.push(t[i * 3] / 10, (t[i * 3 + 1] + t[i * 3 + 2]) / 10);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

type V3 = [number, number, number];
const tri = (a: V3, b: V3, c: V3) => [...a, ...b, ...c];
const quad = (a: V3, b: V3, c: V3, d: V3) => [tri(a, b, c), tri(a, c, d)];

/**
 * Truncated pyramid: bottom w0 x d0 at y = 0, top w1 x d1 at y = h. With a zero
 * top this is a pyramid; with a zero-depth top along one axis it is a hip roof.
 * Open at the bottom and closed on top.
 */
export function frustum(w0: number, d0: number, w1: number, d1: number, h: number) {
  const a: V3 = [-w0 / 2, 0, d0 / 2], b: V3 = [w0 / 2, 0, d0 / 2], c: V3 = [w0 / 2, 0, -d0 / 2], d: V3 = [-w0 / 2, 0, -d0 / 2];
  const A: V3 = [-w1 / 2, h, d1 / 2], B: V3 = [w1 / 2, h, d1 / 2], C: V3 = [w1 / 2, h, -d1 / 2], D: V3 = [-w1 / 2, h, -d1 / 2];
  const t = [...quad(a, b, B, A), ...quad(b, c, C, B), ...quad(c, d, D, C), ...quad(d, a, A, D)];
  if (w1 > 0 && d1 > 0) t.push(...quad(A, B, C, D));
  // underside, so overhanging eaves are not see-through from below
  t.push(...quad(a, d, c, b));
  return buildGeo(t);
}

/** Hip roof over w x d with the ridge along the longer side. */
export function hipRoof(w: number, d: number, h: number) {
  return w >= d ? frustum(w, d, w - d, 0, h) : frustum(w, d, 0, d - w, h);
}

/** Gable roof over w x d, ridge along x, gable ends facing +-x. */
export function gableRoof(w: number, d: number, h: number) {
  const a: V3 = [-w / 2, 0, d / 2], b: V3 = [w / 2, 0, d / 2], c: V3 = [w / 2, 0, -d / 2], dd: V3 = [-w / 2, 0, -d / 2];
  const r0: V3 = [-w / 2, h, 0], r1: V3 = [w / 2, h, 0];
  return buildGeo([...quad(a, b, r1, r0), ...quad(c, dd, r0, r1), tri(b, c, r1), tri(dd, a, r0), ...quad(a, dd, c, b)]);
}

/** A cone-and-drum tower roof: a pointed spire with `sides` faces. */
export function spire(r: number, h: number, sides = 8) {
  const g = new THREE.ConeGeometry(r, h, sides);
  g.translate(0, h / 2, 0);
  return g;
}

/** A ribbed globe like the ones on Fighting the Flames and the promenade columns. */
export function ribbedGlobe(r: number, ribs = 12) {
  const g = new THREE.SphereGeometry(r, ribs * 2, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + 0.06 * Math.cos(a * ribs);
    p.setX(i, x * k);
    p.setZ(i, z * k);
  }
  g.computeVertexNormals();
  return g;
}

/** A standing figure about `h` tall (helmeted fireman, saint, guardsman): enough to read at a distance. */
export function figure(h: number) {
  const s = h / 6;
  const parts: THREE.BufferGeometry[] = [];
  const body = new THREE.LatheGeometry(
    [[0.01, 0], [1.0, 0], [0.9, 1.5], [0.7, 3.0], [0.85, 4.0], [0.9, 4.4], [0.45, 4.7], [0.01, 4.8]].map(([r, y]) => new THREE.Vector2(r * s, y * s)),
    10,
  );
  parts.push(body);
  const head = new THREE.SphereGeometry(0.5 * s, 10, 8);
  head.translate(0, 5.3 * s, 0);
  parts.push(head);
  const hat = new THREE.CylinderGeometry(0.45 * s, 0.75 * s, 0.4 * s, 10);
  hat.translate(0, 5.8 * s, 0);
  parts.push(hat);
  for (const side of [-1, 1]) {
    const arm = new THREE.CylinderGeometry(0.22 * s, 0.28 * s, 2.4 * s, 6);
    arm.rotateZ(side * 0.25);
    arm.translate(side * 1.05 * s, 3.4 * s, 0.1 * s);
    parts.push(arm);
  }
  return mergeAll(parts);
}

export function mergeAll(parts: THREE.BufferGeometry[]) {
  const ni = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p;
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    g.clearGroups();
    return g;
  });
  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  for (const g of ni) {
    pos.push(...(g.attributes.position.array as Float32Array));
    nor.push(...(g.attributes.normal.array as Float32Array));
    if (g.attributes.uv) uv.push(...(g.attributes.uv.array as Float32Array));
    else uv.push(...new Array(g.attributes.position.count * 2).fill(0));
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out;
}

// --- Canvas textures ---------------------------------------------------------

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

const texCache = new Map<string, THREE.Texture>();
function cached(key: string, make: () => THREE.Texture) {
  let t = texCache.get(key);
  if (!t) { t = make(); texCache.set(key, t); }
  return t;
}

/** A painted sign: lettering on a transparent or colored ground. */
export function signMat(text: string, opts: { w?: number; h?: number; bg?: string; fg?: string; font?: string; border?: string } = {}) {
  const { w = 1024, h = 128, bg = 'rgba(0,0,0,0)', fg = '#3a2f22', font = 'bold 84px Georgia, serif', border } = opts;
  const tex = cached('sign:' + text + JSON.stringify(opts), () => canvasTex(w, h, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); }
    g.fillStyle = fg;
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 4, w - 40);
  }));
  return new THREE.MeshStandardMaterial({ map: tex, transparent: bg.includes('rgba(0,0,0,0)'), roughness: 0.7, alphaTest: 0.05 });
}

/** A textured material that tiles every `ft` feet on box faces sized w x h. */
export function tiled(kind: 'diaper' | 'brick' | 'brickdark' | 'brickrose' | 'timber' | 'tiles' | 'shingle' | 'clapboard' | 'stone' | 'tarroof' | 'tinroof', repeat: [number, number]) {
  const make: Record<typeof kind, () => THREE.Texture> = {
    // Doge's Palace: lozenges of rose and cream brick
    diaper: () => canvasTex(128, 128, (g) => {
      g.fillStyle = '#efe2cc'; g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#d9a99a';
      for (const [cx, cy] of [[64, 64], [0, 0], [128, 0], [0, 128], [128, 128]]) {
        g.beginPath(); g.moveTo(cx, cy - 46); g.lineTo(cx + 46, cy); g.lineTo(cx, cy + 46); g.lineTo(cx - 46, cy); g.closePath(); g.fill();
      }
      g.fillStyle = '#efe2cc';
      for (const [cx, cy] of [[64, 64], [0, 0], [128, 0], [0, 128], [128, 128]]) {
        g.beginPath(); g.moveTo(cx, cy - 30); g.lineTo(cx + 30, cy); g.lineTo(cx, cy + 30); g.lineTo(cx - 30, cy); g.closePath(); g.fill();
      }
    }),
    brick: () => canvasTex(128, 128, (g) => {
      g.fillStyle = '#d8c9b4'; g.fillRect(0, 0, 128, 128);
      for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) {
        const tone = 150 + ((r * 7 + c * 13) % 5) * 8;
        g.fillStyle = `rgb(${tone},${tone * 0.48},${tone * 0.36})`;
        g.fillRect(c * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14);
      }
    }),
    // Smoke-darkened brick (the Incubators' ground floor, p.73)
    brickdark: () => canvasTex(128, 128, (g) => {
      g.fillStyle = '#6a5f55'; g.fillRect(0, 0, 128, 128);
      for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) {
        const tone = 82 + ((r * 7 + c * 13) % 5) * 7;
        g.fillStyle = `rgb(${tone},${tone * 0.6},${tone * 0.5})`;
        g.fillRect(c * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14);
      }
    }),
    // Faded rose Venetian brick (the canal house fronts, p.62)
    brickrose: () => canvasTex(128, 128, (g) => {
      g.fillStyle = '#cdbfa8'; g.fillRect(0, 0, 128, 128);
      for (let r = 0; r < 8; r++) for (let c = -1; c < 4; c++) {
        const tone = 168 + ((r * 7 + c * 13) % 5) * 9;
        g.fillStyle = `rgb(${tone},${tone * 0.66},${tone * 0.55})`;
        g.fillRect(c * 32 + (r % 2) * 16 + 1, r * 16 + 1, 30, 14);
      }
    }),
    // Half-timbering: dark posts, rails and braces over cream plaster
    timber: () => canvasTex(128, 128, (g) => {
      g.fillStyle = '#efe6d2'; g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#4a3324';
      g.fillRect(0, 0, 10, 128); g.fillRect(118, 0, 10, 128); g.fillRect(59, 0, 10, 128);
      g.fillRect(0, 0, 128, 9); g.fillRect(0, 60, 128, 8); g.fillRect(0, 119, 128, 9);
      g.lineWidth = 9; g.strokeStyle = '#4a3324';
      g.beginPath(); g.moveTo(5, 64); g.lineTo(64, 5); g.moveTo(64, 5); g.lineTo(123, 64); g.moveTo(5, 123); g.lineTo(64, 64); g.lineTo(123, 123); g.stroke();
    }),
    tiles: () => canvasTex(128, 128, (g) => {
      g.fillStyle = '#4f4a46'; g.fillRect(0, 0, 128, 128);
      for (let r = 0; r < 8; r++) {
        g.fillStyle = r % 2 ? '#5d5752' : '#56504b';
        g.fillRect(0, r * 16, 128, 12);
        g.fillStyle = '#3a3633';
        for (let c = 0; c < 8; c++) g.fillRect(c * 16 + (r % 2) * 8, r * 16, 2, 14);
      }
    }),
    shingle: () => canvasTex(128, 128, (g) => {
      g.fillStyle = '#6b4c3a'; g.fillRect(0, 0, 128, 128);
      for (let r = 0; r < 10; r++) for (let c = 0; c < 9; c++) {
        const t = 95 + ((r * 5 + c * 11) % 7) * 6;
        g.fillStyle = `rgb(${t},${t * 0.62},${t * 0.48})`;
        g.beginPath();
        g.roundRect(c * 15 + (r % 2) * 7 - 4, r * 13, 13, 14, [0, 0, 6, 6]);
        g.fill();
      }
    }),
    clapboard: () => canvasTex(64, 64, (g) => {
      g.fillStyle = '#f3eee2'; g.fillRect(0, 0, 64, 64);
      g.fillStyle = '#cfc8b8';
      for (let r = 0; r < 8; r++) g.fillRect(0, r * 8 + 6, 64, 2);
    }),
    // Tar-and-gravel roof: lapped felt strips with patches and stains
    tarroof: () => canvasTex(256, 256, (g) => {
      let s = 5;
      const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
      g.fillStyle = '#a69e8f'; g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '60,54,44' : '225,218,204'},0.16)`; g.fillRect(r() * 256, r() * 256, 2, 2); }
      for (let i = 0; i < 6; i++) { g.fillStyle = `rgba(70,62,50,${0.05 + r() * 0.08})`; g.fillRect(40 + r() * 150, 20 + r() * 180, 20 + r() * 50, 20 + r() * 40); }
      for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(52,46,38,0.42)'; g.fillRect(0, i * 64, 256, 3); g.fillStyle = 'rgba(235,228,214,0.25)'; g.fillRect(0, i * 64 + 3, 256, 2); }
      g.fillStyle = 'rgba(52,46,38,0.35)'; for (let i = 0; i < 4; i++) g.fillRect((i * 97) % 250, i * 64, 2, 64);
    }),
    // Painted tin with standing seams
    tinroof: () => canvasTex(128, 128, (g) => {
      g.fillStyle = '#b9b3a6'; g.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 4; i++) {
        g.fillStyle = `rgba(80,70,55,${0.03 + (i % 3) * 0.04})`; g.fillRect(i * 32, 0, 32, 128);
        g.fillStyle = 'rgba(50,44,36,0.5)'; g.fillRect(i * 32, 0, 3, 128);
        g.fillStyle = 'rgba(255,252,244,0.45)'; g.fillRect(i * 32 + 3, 0, 2, 128);
      }
      g.fillStyle = 'rgba(60,52,42,0.25)'; g.fillRect(0, 60, 128, 2);
    }),
    stone: () => canvasTex(128, 128, (g) => {
      g.fillStyle = '#e9e1cf'; g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#cfc5ae';
      for (let r = 0; r < 4; r++) { g.fillRect(0, r * 32, 128, 2); for (let c = 0; c < 3; c++) g.fillRect(c * 48 + (r % 2) * 24, r * 32, 2, 32); }
    }),
  };
  const base = cached('tile:' + kind, make[kind]);
  const tex = base.clone();
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.needsUpdate = true;
  return mat('#ffffff', { map: tex, roughness: 0.9 } as Partial<THREE.MeshStandardMaterialParameters>);
}

/** A painted scenic canvas: the Alps, or a street of buildings. */
export function scenery(kind: 'alps' | 'street') {
  return cached('scene:' + kind, () => canvasTex(1024, 512, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#8fb3d6'); sky.addColorStop(1, '#e4eef2');
    g.fillStyle = sky; g.fillRect(0, 0, 1024, 512);
    if (kind === 'alps') {
      const range = (base: number, amp: number, color: string, snow: boolean, seed: number) => {
        g.fillStyle = color;
        g.beginPath(); g.moveTo(0, 512);
        const peaks: [number, number][] = [];
        for (let x = 0; x <= 1024; x += 64) {
          const y = base - amp * (0.5 + 0.5 * Math.sin(x * 0.011 + seed) * Math.cos(x * 0.004 + seed * 2));
          peaks.push([x, y]);
          g.lineTo(x, y);
        }
        g.lineTo(1024, 512); g.closePath(); g.fill();
        if (snow) {
          g.fillStyle = '#f7f7f4';
          for (let i = 1; i < peaks.length - 1; i++) {
            const [x, y] = peaks[i];
            if (y < base - amp * 0.55) {
              g.beginPath(); g.moveTo(x - 30, y + 34); g.lineTo(x, y); g.lineTo(x + 30, y + 34); g.lineTo(x + 10, y + 26); g.lineTo(x - 8, y + 36); g.closePath(); g.fill();
            }
          }
        }
      };
      range(300, 220, '#7d8ea3', true, 1.3);
      range(380, 150, '#5f7564', false, 4.1);
      g.fillStyle = '#4d6b3f'; g.fillRect(0, 420, 1024, 92);
      for (let x = 10; x < 1024; x += 26) { g.fillStyle = '#2f4a2a'; g.beginPath(); g.moveTo(x, 440); g.lineTo(x + 9, 400 - (x % 3) * 8); g.lineTo(x + 18, 440); g.fill(); }
      // a chalet
      g.fillStyle = '#8a5a36'; g.fillRect(700, 392, 70, 40); g.fillStyle = '#5a3a22'; g.beginPath(); g.moveTo(690, 395); g.lineTo(735, 365); g.lineTo(780, 395); g.fill();
    } else {
      g.fillStyle = '#6d6a66'; g.fillRect(0, 0, 1024, 512);
      for (let b = 0; b < 6; b++) {
        const x = b * 170 + 6, hgt = 330 + (b % 3) * 50;
        g.fillStyle = ['#8d7f70', '#a08d78', '#7d7570'][b % 3];
        g.fillRect(x, 512 - hgt, 160, hgt);
        g.fillStyle = '#2d2a28';
        for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) if (512 - hgt + 20 + r * 44 < 470) g.fillRect(x + 16 + c * 36, 512 - hgt + 20 + r * 44, 18, 28);
      }
    }
  }));
}

/** Window grid texture (dark panes in pale frames), for long side walls. */
export function windowsMat(cols: number, rows: number, wall = '#efe8d8', pane = '#3a3e44') {
  // One bay: boarded wall, a cased double-hung sash with a hood, a sill and a half-drawn blind.
  const tex = cached(`win:${wall}:${pane}`, () => canvasTex(256, 256, (g) => {
    g.fillStyle = wall; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) {
      g.fillStyle = 'rgba(40,30,16,0.2)'; g.fillRect(0, y, 256, 2);
      g.fillStyle = 'rgba(255,255,250,0.22)'; g.fillRect(0, y + 2, 256, 2);
    }
    const x = 78, y = 50, w = 100, h = 150;
    g.fillStyle = 'rgba(30,22,12,0.3)'; g.fillRect(x - 10, y - 8, w + 28, h + 28);
    g.fillStyle = '#f6f1e6'; g.fillRect(x - 13, y - 12, w + 26, h + 24);
    g.fillRect(x - 20, y - 22, w + 40, 11); g.fillRect(x - 20, y + h + 10, w + 40, 9);
    g.fillStyle = 'rgba(30,22,12,0.35)'; g.fillRect(x - 13, y - 11, w + 26, 3); g.fillRect(x - 13, y + h + 19, w + 26, 3);
    const gl = g.createLinearGradient(x, y, x + w * 0.7, y + h);
    gl.addColorStop(0, '#6a7a82'); gl.addColorStop(0.35, pane); gl.addColorStop(1, pane);
    g.fillStyle = gl; g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(226,212,178,0.8)'; g.fillRect(x, y, w, h * 0.28);
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x, y, w, 4); g.fillRect(x, y, 3, h);
    g.fillStyle = '#f6f1e6'; g.fillRect(x, y + h / 2 - 3, w, 7); g.fillRect(x + w / 2 - 2, y, 5, h);
  })).clone();
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(cols, rows);
  tex.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
}

/**
 * Bulb positions that spell `text` in block capitals, `height` feet tall,
 * centered on x = 0 with the baseline at y = 0. Read off a canvas raster.
 */
export function bulbText(text: string, height: number, spacing = 1.3, maxWidth = Infinity): P2[] {
  const px = 8; // pixels per foot
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  const font = `bold ${Math.round(height * px * 1.36)}px Arial, Helvetica, sans-serif`;
  g.font = font;
  let w = g.measureText(text).width / px + 2;
  const squeeze = Math.min(1, maxWidth / w);
  w = Math.min(w, maxWidth);
  c.width = Math.ceil(w * px);
  c.height = Math.ceil(height * px * 1.5);
  g.font = font;
  g.textBaseline = 'alphabetic';
  g.textAlign = 'center';
  g.setTransform(squeeze, 0, 0, 1, c.width / 2, 0);
  g.lineWidth = px * 0.9;
  g.strokeStyle = '#fff';
  g.strokeText(text, 0, height * px * 1.2);
  const data = g.getImageData(0, 0, c.width, c.height).data;
  const out: P2[] = [];
  const step = Math.max(1, Math.round(spacing * px));
  for (let y = 0; y < c.height; y += step) {
    for (let x = 0; x < c.width; x += step) {
      if (data[(y * c.width + x) * 4 + 3] > 120) out.push({ x: x / px - w / 2, y: (height * px * 1.2 - y) / px });
    }
  }
  return out;
}

/**
 * Raised lettering, as cut or cast in staff on the show fronts. The text is
 * rasterised on a canvas and every run of filled cells in each row becomes a
 * thin box, so the letters stand `depth` proud of the wall (front at z = depth,
 * back at z = 0). Centered on x = 0, baseline at y = 0, cap height `height`.
 */
export function reliefText(text: string, height: number, depth = 0.5, opts: { font?: string; maxWidth?: number; res?: number } = {}) {
  const res = opts.res ?? Math.max(0.08, height / 40); // feet per cell
  const px = 1 / res;
  const family = opts.font ?? 'bold {S}px Georgia, "Times New Roman", serif';
  const size = Math.round(height * px * 1.38);
  const font = family.replace('{S}', String(size));
  const c = document.createElement('canvas');
  const g = c.getContext('2d')!;
  g.font = font;
  const natural = g.measureText(text).width;
  const maxPx = (opts.maxWidth ?? Infinity) * px;
  const squeeze = Math.min(1, maxPx / natural);
  c.width = Math.ceil(natural * squeeze) + 4;
  c.height = Math.ceil(height * px * 1.6);
  g.font = font;
  g.textBaseline = 'alphabetic';
  g.textAlign = 'center';
  g.fillStyle = '#fff';
  const base = Math.round(height * px * 1.3);
  g.setTransform(squeeze, 0, 0, 1, c.width / 2, 0);
  g.fillText(text, 0, base);
  const data = g.getImageData(0, 0, c.width, c.height).data;
  const parts: THREE.BufferGeometry[] = [];
  for (let y = 0; y < c.height; y++) {
    let start = -1;
    for (let x = 0; x <= c.width; x++) {
      const on = x < c.width && data[(y * c.width + x) * 4 + 3] > 110;
      if (on && start < 0) start = x;
      if (!on && start >= 0) {
        const w = (x - start) * res;
        const b = new THREE.BoxGeometry(w, res, depth);
        b.translate((start - c.width / 2) * res + w / 2, (base - y - 0.5) * res, depth / 2);
        parts.push(b);
        start = -1;
      }
    }
  }
  if (!parts.length) return new THREE.BufferGeometry();
  return mergeAll(parts);
}

/**
 * A cusped ogee arch like the Doge's Palace arcades: jambs up to `spring`, then
 * an S-curve to a point at `h`, with `lobes` scalloped cusps along each side.
 * Bottom center at (ox, oy); returned as a closed outline from the left foot.
 */
export function cuspedOgee(w: number, spring: number, h: number, ox = 0, oy = 0, lobes = 3, cusp = 0.09, segs = 30): THREE.Vector2[] {
  const side: THREE.Vector2[] = [];
  const P0 = [-w / 2, spring], P1 = [-w / 2, spring + 0.62 * (h - spring)], P2 = [-w * 0.04, h - 0.5 * (h - spring)], P3 = [0, h];
  const bz = (t: number, i: number) => (1 - t) ** 3 * P0[i] + 3 * (1 - t) ** 2 * t * P1[i] + 3 * (1 - t) * t * t * P2[i] + t ** 3 * P3[i];
  for (let k = 0; k <= segs; k++) {
    const t = k / segs;
    const x = bz(t, 0), y = bz(t, 1);
    const t2 = Math.min(1, t + 1e-3), t1 = Math.max(0, t - 1e-3);
    const dx = bz(t2, 0) - bz(t1, 0), dy = bz(t2, 1) - bz(t1, 1), l = Math.hypot(dx, dy) || 1;
    const fr = (t * lobes * 0.92) % 1; // the last lobe stops short of the point
    const d = t > 0.92 ? 0 : cusp * w * (1 - Math.sin(Math.PI * fr));
    side.push(new THREE.Vector2(x + (dy / l) * d, y - (dx / l) * d));
  }
  const pts = [new THREE.Vector2(ox - w / 2, oy)];
  for (const p of side) pts.push(new THREE.Vector2(ox + p.x, oy + p.y));
  for (let k = side.length - 2; k >= 0; k--) pts.push(new THREE.Vector2(ox - side[k].x, oy + side[k].y));
  pts.push(new THREE.Vector2(ox + w / 2, oy));
  return pts;
}

/** A quatrefoil (four overlapping circles, lobes up, down and to the sides), radius `r`, centered at (ox, oy). */
export function quatrefoil(r: number, ox: number, oy: number, segs = 32, rotate = 0): THREE.Vector2[] {
  const a = 0.44 * r, rho = 0.56 * r;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < segs; i++) {
    const th = (i / segs) * Math.PI * 2;
    const ux = Math.cos(th), uy = Math.sin(th);
    let best = 0;
    for (let k = 0; k < 4; k++) {
      const ph = rotate + (k * Math.PI) / 2;
      const cx = a * Math.cos(ph), cy = a * Math.sin(ph);
      const cu = cx * ux + cy * uy;
      const disc = rho * rho - (cx * cx + cy * cy - cu * cu);
      if (disc >= 0) best = Math.max(best, cu + Math.sqrt(disc));
    }
    pts.push(new THREE.Vector2(ox + ux * best, oy + uy * best));
  }
  return pts;
}

/** A turned profile (radius, height pairs) as a lathe, for capitals, finials and urns. */
export function turned(profile: [number, number][], segs = 12) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0.01, r), y)), segs);
}

/**
 * The painted drop at the end of the Venice canal: the Grand Canal at dusk,
 * palace fronts down both sides and the dome of the Salute closing the view.
 */
export function veniceBackdrop() {
  return cached('scene:venice', () => canvasTex(1024, 512, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 330);
    sky.addColorStop(0, '#1d2742'); sky.addColorStop(0.6, '#5b5a78'); sky.addColorStop(1, '#d9a777');
    g.fillStyle = sky; g.fillRect(0, 0, 1024, 512);
    g.fillStyle = '#fff6d8';
    for (let i = 0; i < 70; i++) { const x = (i * 337) % 1024, y = (i * 131) % 200; g.fillRect(x, y, 2, 2); }
    // the Salute: drum, dome, lantern
    g.fillStyle = '#c9bfae';
    g.fillRect(452, 230, 120, 90);
    g.beginPath(); g.ellipse(512, 232, 62, 58, 0, Math.PI, 0); g.fill();
    g.fillRect(504, 160, 16, 24); g.beginPath(); g.ellipse(512, 160, 12, 12, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#a99f8f';
    for (let x = 456; x < 570; x += 14) g.fillRect(x, 250, 5, 60);
    // palace fronts receding on both sides
    for (const s of [-1, 1]) {
      for (let k = 0; k < 6; k++) {
        const x0 = s < 0 ? k * 70 : 1024 - (k + 1) * 70;
        const top = 120 + k * 26, bottom = 380 - k * 10;
        g.fillStyle = ['#b88a6a', '#d6c6a8', '#a8705a', '#cdb38c', '#b9a284', '#9c6b56'][k];
        g.fillRect(x0, top, 70, bottom - top);
        g.fillStyle = '#2b2422';
        for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
          const wx = x0 + 10 + c * 20, wy = top + 14 + r * ((bottom - top - 30) / 4);
          g.fillRect(wx, wy + 6, 10, 18);
          g.beginPath(); g.moveTo(wx, wy + 6); g.lineTo(wx + 5, wy); g.lineTo(wx + 10, wy + 6); g.fill();
        }
        g.fillStyle = '#f2c46a';
        if ((k + (s > 0 ? 1 : 0)) % 2) g.fillRect(x0 + 30, top + 40, 8, 14);
      }
    }
    // water with reflected lights, a gondola
    const water = g.createLinearGradient(0, 360, 0, 512);
    water.addColorStop(0, '#3a4560'); water.addColorStop(1, '#12182a');
    g.fillStyle = water; g.fillRect(0, 370, 1024, 142);
    g.fillStyle = 'rgba(242,196,106,0.5)';
    for (let i = 0; i < 40; i++) g.fillRect(380 + ((i * 53) % 260), 380 + ((i * 29) % 120), 18, 2);
    g.fillStyle = '#0b0b0d';
    g.beginPath(); g.moveTo(600, 430); g.quadraticCurveTo(660, 446, 720, 424); g.lineTo(716, 434); g.quadraticCurveTo(660, 452, 604, 438); g.fill();
    g.fillRect(668, 396, 3, 38);
  }));
}

/**
 * A staff statue about `h` tall, modeled well enough to hold up close: legs,
 * a coat to the knee, shoulders, bent arms, neck and head. `hat` picks the
 * headgear: a fireman's helmet with its long back brim, a soldier's cap, or none.
 */
export function statue(h: number, hat: 'fireman' | 'cap' | 'none' = 'none', pose: 'rest' | 'axe' | 'raised' = 'rest') {
  const s = h / 6;
  const parts: THREE.BufferGeometry[] = [];
  const add = (g: THREE.BufferGeometry) => { parts.push(g); return g; };
  // legs and boots
  for (const side of [-1, 1]) {
    const leg = new THREE.CylinderGeometry(0.2 * s, 0.26 * s, 2.0 * s, 8);
    leg.translate(side * 0.3 * s, 1.1 * s, 0);
    add(leg);
    const boot = new THREE.BoxGeometry(0.36 * s, 0.24 * s, 0.6 * s);
    boot.translate(side * 0.3 * s, 0.12 * s, 0.1 * s);
    add(boot);
  }
  // coat skirt and torso
  add(turned([[0.62, 1.4], [0.7, 1.6], [0.62, 2.6], [0.58, 3.2], [0.66, 3.8], [0.72, 4.25], [0.5, 4.45], [0.2, 4.55], [0, 4.56]].map(([r, y]) => [r * s, y * s] as [number, number]), 14));
  // belt
  const belt = new THREE.CylinderGeometry(0.61 * s, 0.61 * s, 0.14 * s, 14);
  belt.translate(0, 3.05 * s, 0);
  add(belt);
  // shoulders
  for (const side of [-1, 1]) {
    const sh = new THREE.SphereGeometry(0.26 * s, 8, 6);
    sh.translate(side * 0.68 * s, 4.25 * s, 0);
    add(sh);
  }
  // arms: upper arm down, forearm forward or raised
  for (const side of [-1, 1]) {
    const up = new THREE.CylinderGeometry(0.17 * s, 0.2 * s, 1.25 * s, 8);
    up.translate(0, -0.62 * s, 0);
    up.rotateZ(side * 0.12);
    up.translate(side * 0.72 * s, 4.25 * s, 0);
    add(up);
    const raised = pose === 'raised' && side > 0;
    const fore = new THREE.CylinderGeometry(0.14 * s, 0.17 * s, 1.15 * s, 8);
    fore.translate(0, -0.58 * s, 0);
    if (raised) fore.rotateX(Math.PI - 0.3);
    else fore.rotateX(pose === 'axe' ? -1.1 : -0.5);
    fore.translate(side * 0.8 * s, 3.05 * s, 0.05 * s);
    add(fore);
    const hand = new THREE.SphereGeometry(0.15 * s, 6, 5);
    if (raised) hand.translate(side * 0.8 * s, 4.1 * s, -0.3 * s);
    else hand.translate(side * 0.8 * s, pose === 'axe' ? 2.7 * s : 2.55 * s, pose === 'axe' ? 1.0 * s : 0.55 * s);
    add(hand);
  }
  if (pose === 'axe') {
    const haft = new THREE.CylinderGeometry(0.06 * s, 0.06 * s, 3.2 * s, 6);
    haft.rotateZ(0.2);
    haft.translate(0, 3.2 * s, 1.05 * s);
    add(haft);
    const head = new THREE.BoxGeometry(0.9 * s, 0.35 * s, 0.1 * s);
    head.translate(-0.3 * s, 4.7 * s, 1.05 * s);
    add(head);
  }
  // neck, head, face plane
  const neck = new THREE.CylinderGeometry(0.17 * s, 0.2 * s, 0.35 * s, 8);
  neck.translate(0, 4.7 * s, 0);
  add(neck);
  const head = new THREE.SphereGeometry(0.36 * s, 12, 10);
  head.scale(0.92, 1.12, 1);
  head.translate(0, 5.15 * s, 0.02 * s);
  add(head);
  const nose = new THREE.ConeGeometry(0.06 * s, 0.18 * s, 4);
  nose.rotateX(Math.PI / 2);
  nose.translate(0, 5.1 * s, 0.38 * s);
  add(nose);
  if (hat === 'fireman') {
    const dome = new THREE.SphereGeometry(0.42 * s, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    dome.scale(1, 1.05, 1.08);
    dome.translate(0, 5.32 * s, 0);
    add(dome);
    const brim = new THREE.CylinderGeometry(0.55 * s, 0.6 * s, 0.06 * s, 14);
    brim.scale(1, 1, 1.35);
    brim.translate(0, 5.3 * s, -0.22 * s);
    add(brim);
    const comb = new THREE.BoxGeometry(0.08 * s, 0.22 * s, 0.8 * s);
    comb.translate(0, 5.72 * s, -0.02 * s);
    add(comb);
    const shield = new THREE.BoxGeometry(0.34 * s, 0.4 * s, 0.05 * s);
    shield.translate(0, 5.55 * s, 0.44 * s);
    add(shield);
  } else if (hat === 'cap') {
    const cap = new THREE.CylinderGeometry(0.4 * s, 0.38 * s, 0.32 * s, 12);
    cap.translate(0, 5.5 * s, 0);
    add(cap);
    const peak = new THREE.BoxGeometry(0.5 * s, 0.04 * s, 0.25 * s);
    peak.translate(0, 5.36 * s, 0.38 * s);
    add(peak);
  }
  return mergeAll(parts);
}

/**
 * A scrolled cartouche for crestings: a shield framed by two C-scrolls, with a
 * shell on top. About `w` wide and `h` tall, base center at the origin, facing +z.
 */
export function cartouche(w: number, h: number, depth = 0.8) {
  const parts: THREE.BufferGeometry[] = [];
  // the shield
  const sh = new THREE.Shape();
  const sw = w * 0.36, sh0 = h * 0.12, sh1 = h * 0.72;
  sh.moveTo(-sw / 2, sh1); sh.lineTo(sw / 2, sh1);
  sh.lineTo(sw / 2, sh0 + h * 0.2);
  sh.quadraticCurveTo(sw / 2, sh0, 0, sh0 - h * 0.04);
  sh.quadraticCurveTo(-sw / 2, sh0, -sw / 2, sh0 + h * 0.2);
  sh.closePath();
  const shield = new THREE.ExtrudeGeometry(sh, { depth: depth * 1.2, bevelEnabled: true, bevelThickness: depth * 0.2, bevelSize: w * 0.03, bevelSegments: 1, curveSegments: 6 });
  parts.push(shield);
  // C-scrolls either side: a half torus with a curled foot
  for (const side of [-1, 1]) {
    const tor = new THREE.TorusGeometry(h * 0.26, w * 0.055, 6, 12, Math.PI * 1.25);
    tor.rotateZ(side > 0 ? -Math.PI * 0.6 : Math.PI * 0.35 + Math.PI);
    tor.translate(side * w * 0.3, h * 0.42, depth * 0.5);
    parts.push(tor);
    const curl = new THREE.TorusGeometry(h * 0.09, w * 0.05, 6, 10);
    curl.translate(side * w * 0.4, h * 0.12, depth * 0.5);
    parts.push(curl);
  }
  // shell on top: a fan of ribs
  for (let k = -3; k <= 3; k++) {
    const rib = new THREE.CylinderGeometry(w * 0.025, w * 0.05, h * 0.3, 5);
    rib.translate(0, h * 0.15, 0);
    rib.rotateZ(k * 0.24);
    rib.translate(0, h * 0.72, depth * 0.5);
    parts.push(rib);
  }
  return mergeAll(parts);
}

/**
 * A seated staff lion, upright on its haunches as on Bostock's attic and parapets,
 * facing +z, about `h` tall to the top of the mane, base center at the origin.
 */
export function seatedLion(h: number) {
  const s = h / 6;
  const parts: THREE.BufferGeometry[] = [];
  const blob = (r: number, sx: number, sy: number, sz: number, x: number, y: number, z: number, rx = 0) => {
    const g = new THREE.SphereGeometry(r * s, 12, 9);
    g.scale(sx, sy, sz);
    if (rx) g.rotateX(rx);
    g.translate(x * s, y * s, z * s);
    parts.push(g);
  };
  const plinth = new THREE.BoxGeometry(2.6 * s, 0.5 * s, 4.2 * s);
  plinth.translate(0, 0.25 * s, 0.2 * s);
  parts.push(plinth);
  blob(1.15, 1, 0.8, 1.15, 0, 1.35, -0.8); // haunches
  for (const side of [-1, 1]) blob(0.75, 0.7, 1, 1.2, side * 0.75, 1.2, -0.5); // thighs
  blob(1.0, 0.95, 1.35, 0.9, 0, 2.7, 0.15, -0.35); // chest and body rising
  // mane: a ruff of overlapping lobes around the head
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    blob(0.5, 1, 1, 0.8, Math.cos(a) * 0.62, 4.55 + Math.sin(a) * 0.62, 0.35);
  }
  blob(0.95, 1, 1.05, 0.9, 0, 4.4, 0.1); // mane mass
  blob(0.55, 0.9, 0.95, 1.1, 0, 4.5, 0.85); // face
  blob(0.32, 1.05, 0.8, 1.1, 0, 4.2, 1.35); // muzzle
  for (const side of [-1, 1]) blob(0.16, 1, 1, 0.6, side * 0.42, 5.05, 0.75); // ears
  // forelegs and paws
  for (const side of [-1, 1]) {
    const leg = new THREE.CylinderGeometry(0.26 * s, 0.32 * s, 2.4 * s, 8);
    leg.translate(side * 0.5 * s, 1.7 * s, 1.0 * s);
    parts.push(leg);
    blob(0.34, 1, 0.6, 1.4, side * 0.5, 0.65, 1.3);
  }
  // tail curled round the plinth
  const tail = new THREE.TorusGeometry(1.0 * s, 0.13 * s, 5, 12, Math.PI);
  tail.rotateX(Math.PI / 2);
  tail.translate(0.9 * s, 0.65 * s, -0.4 * s);
  parts.push(tail);
  return mergeAll(parts);
}

// --- Rock masses for the papier-mache mountains ------------------------------------
function hash3(x: number, y: number, z: number, s: number) {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 19.19) * 43758.5453;
  return h - Math.floor(h);
}
function vnoise(x: number, y: number, z: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
  const l = (a: number, b: number, t: number) => a + (b - a) * t;
  const c = (dx: number, dy: number, dz: number) => hash3(xi + dx, yi + dy, zi + dz, s);
  return l(l(l(c(0, 0, 0), c(1, 0, 0), u), l(c(0, 1, 0), c(1, 1, 0), u), v), l(l(c(0, 0, 1), c(1, 0, 1), u), l(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
/** Ridged fractal noise in 0..1, sharp crests like broken rock. */
function ridged(x: number, y: number, z: number, s: number) {
  let sum = 0, amp = 0.55, f = 1;
  for (let o = 0; o < 5; o++) {
    sum += amp * (1 - Math.abs(vnoise(x * f, y * f, z * f, s + o) * 2 - 1));
    f *= 2.1;
    amp *= 0.5;
  }
  return sum;
}

/**
 * A craggy rock mass: a squashed sphere (half buried) pushed out by ridged
 * noise into crags, ledges and gullies, with vertex colours from dark rock in
 * the clefts to pale stone on the faces and snow on the high, upward slopes.
 * The base sits at y = 0. Vertex colours need the mesh kept out of the frame's
 * merge (Frame.add(mesh, true)).
 */
export function rockMass(rx: number, ry: number, rz: number, seed = 1, opts: { snow?: number; tint?: string; pale?: string; detail?: number; /** the coarser copy drawn from a distance */ far?: boolean } = {}): THREE.BufferGeometry {
  // Fine enough that no single facet shows, coarser for the small boulders.
  const big = Math.max(rx, ry, rz);
  const ico = new THREE.IcosahedronGeometry(1, opts.detail ?? Math.round((big > 40 ? 21 : big > 15 ? 14 : 7) * (opts.far ? 0.5 : 1)));
  ico.deleteAttribute('normal');
  ico.deleteAttribute('uv');
  const geo = mergeVertices(ico); // shared vertices, so the slopes shade smoothly
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  const crag = new Float32Array(p.count);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = ridged(v.x * 1.6 + seed, v.y * 1.6, v.z * 1.6 - seed, seed);
    // Folds running down the slopes, where the painted canvas hung over its timber frame.
    const around = Math.atan2(v.x, v.z);
    const fold = ridged(around * 2.4 + seed * 3, v.y * 0.7, seed, seed + 40) - 0.5;
    // Broken stone at arm's length.
    const chip = ridged(v.x * 6 + seed, v.y * 7, v.z * 6, seed + 60) - 0.55;
    const up = Math.max(0, v.y), side = 1 - up * up;
    const k = 0.62 + n * 0.75 + up * 0.35 * vnoise(v.x * 3, v.y * 3, v.z * 3, seed + 9) + fold * 0.34 * side + chip * 0.2;
    // Below the waist the mass drops straight to the ground instead of tucking under.
    const waist = v.y < 0 ? 1 / Math.sqrt(Math.max(0.05, 1 - v.y * v.y)) : 1;
    const drop = v.y;
    v.multiplyScalar(k);
    v.x *= waist; v.z *= waist;
    if (drop < -0.27) { v.x *= 0.72; v.z *= 0.72; } // the buried floor, kept inside the foot
    if (drop < 0) v.y = drop * 0.6;
    if (big <= 45 && big > 15) { const t = 1 - 0.5 * up * up; v.x *= t; v.z *= t; v.y *= 1 + 0.25 * up * up; } // the lower peaks come to a point
    v.set(v.x * rx, Math.max(v.y, -0.15) * ry, v.z * rz);
    // Ledges: the height settles toward level steps, more on some faces than others.
    const step = Math.max(3, ry * 0.11), q = v.y / step + vnoise(v.x * 0.06, 0, v.z * 0.06, seed + 7) * 1.5;
    const f = q - Math.floor(q);
    v.y += (f * f * (3 - 2 * f) - f) * step * 0.75;
    crag[i] = n * 0.6 + (fold + 0.5) * 0.25 + (chip + 0.55) * 0.35;
    p.setXYZ(i, v.x, v.y, v.z);
  }
  // spread the crag value over 0..1 for the painting below
  const sorted = Float32Array.from(crag).sort();
  const lo = sorted[Math.floor(p.count * 0.05)], hi = sorted[Math.floor(p.count * 0.95)];
  for (let i = 0; i < p.count; i++) crag[i] = (crag[i] - lo) / (hi - lo);
  if (opts.detail) { geo.translate(0, 0.15 * ry - 0.5, 0); return geo; }
  geo.computeVertexNormals();
  const nm = geo.attributes.normal;
  const cols = new Float32Array(p.count * 3);
  // in full sun the exposure lifts these a good deal, so they are mixed darker than they should look
  const dark = new THREE.Color(opts.tint ?? '#77706a').multiplyScalar(0.42), light = new THREE.Color(opts.pale ?? '#c9c3b8').multiplyScalar(0.62), snow = new THREE.Color('#f1efe9');
  const deep = dark.clone().multiplyScalar(0.55), ochre = new THREE.Color('#8a6f4a').multiplyScalar(0.8), moss = new THREE.Color('#535a38').multiplyScalar(0.8);
  const c = new THREE.Color();
  let ymax = 0;
  for (let i = 0; i < p.count; i++) ymax = Math.max(ymax, p.getY(i));
  const clamp = (t: number) => Math.min(1, Math.max(0, t));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = nm.getY(i);
    const grain = vnoise(x * 0.12, y * 0.12, z * 0.12, seed + 3) * 0.6 + vnoise(x * 0.5, y * 0.5, z * 0.5, seed + 4) * 0.4;
    // pale crests and dark clefts, brushed bands of ochre, streaks of weathering down the slopes
    const streak = vnoise(x * 0.35, y * 0.04, z * 0.35, seed + 5);
    c.copy(dark).lerp(light, clamp(crag[i] * 0.85 - 0.12 + ny * 0.22 + (grain - 0.5) * 0.9 - (streak > 0.6 ? (streak - 0.6) * 1.6 : 0)));
    c.lerp(deep, clamp((0.34 - crag[i]) * 3.2) * 0.85);
    c.lerp(ochre, clamp(vnoise(x * 0.05, y * 0.16, z * 0.05, seed + 6) * 2.4 - 1.35) * 0.45);
    // painted scrub on the lower ledges, as in the 1907 panorama
    if (ry > 20) c.lerp(moss, clamp((ny - 0.45) * 2.4) * clamp(1.15 - (y / ymax) * 2.2) * clamp(grain * 2.6 - 0.8) * 0.75);
    if (opts.snow !== undefined) c.lerp(snow, clamp((y / ymax - opts.snow + (grain - 0.5) * 0.3) * 5) * clamp((ny - 0.22) * 3));
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.translate(0, 0.15 * ry - 0.5, 0);
  // A little of each face's own slant: broken stone catches the light without showing the mesh.
  const out = geo.toNonIndexed();
  const op = out.attributes.position, on = out.attributes.normal;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), e = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < op.count; i += 3) {
    a.fromBufferAttribute(op, i); b.fromBufferAttribute(op, i + 1).sub(a); e.fromBufferAttribute(op, i + 2).sub(a);
    n.crossVectors(b, e).normalize();
    for (let j = i; j < i + 3; j++) {
      a.fromBufferAttribute(on, j).multiplyScalar(0.7).addScaledVector(n, 0.3).normalize();
      on.setXYZ(j, a.x, a.y, a.z);
    }
  }
  if (opts.far) return out;
  // rays (finding flagpole spots, tap-to-walk) test this coarse copy, not thousands of faces
  out.userData.coarse = rockMass(rx, ry, rz, seed, { detail: 4 });
  return out;
}
let rockMat: THREE.MeshStandardMaterial | null = null;
export const rockMaterial = () => {
  rockMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, emissive: '#1a1714' });
  rockMat.userData.sculpt = true; // fine grain only: the staff's panel joints would cut across the crags
  return rockMat;
};
/** Add a rock mass to a frame, kept out of the merges so its vertex colours survive. */
export function addRock(f: { add<T extends THREE.Object3D>(o: T, keep?: boolean): T }, geo: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0) {
  const m = new THREE.Mesh(geo, rockMaterial());
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.castShadow = m.receiveShadow = true;
  const coarse = new THREE.Mesh(geo.userData.coarse as THREE.BufferGeometry, m.material);
  m.raycast = (ray, hits) => { coarse.matrixWorld = m.matrixWorld; coarse.raycast(ray, hits); };
  m.userData.dynamic = true; // not animated: this only keeps the static batcher from dropping the colours
  return f.add(m, true);
}

type RockArgs = Parameters<typeof rockMass>;
/**
 * Several rock masses drawn as one mesh, with a coarser copy for far off. (Each
 * addRock is a draw call of its own in every pass.)
 */
export class RockRange {
  private items: { args: RockArgs; at: THREE.Matrix4 }[] = [];
  add(args: RockArgs, x: number, y: number, z: number, ry = 0) {
    this.items.push({ args, at: new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z) });
  }
  addTo(f: { add<T extends THREE.Object3D>(o: T, keep?: boolean): T }) {
    const near: THREE.BufferGeometry[] = [], far: THREE.BufferGeometry[] = [], rays: THREE.BufferGeometry[] = [];
    for (const { args: [rx, ry, rz, seed, opts], at } of this.items) {
      const g = rockMass(rx, ry, rz, seed, opts);
      rays.push((g.userData.coarse as THREE.BufferGeometry).applyMatrix4(at));
      near.push(g.applyMatrix4(at));
      far.push(rockMass(rx, ry, rz, seed, { ...opts, far: true }).applyMatrix4(at));
    }
    const box = new THREE.Box3();
    const join = (gs: THREE.BufferGeometry[]) => {
      for (const g of gs) g.userData = {};
      return mergeGeometries(gs)!;
    };
    const ng = join(near);
    ng.computeBoundingBox();
    box.copy(ng.boundingBox!);
    const c = box.getCenter(new THREE.Vector3()).setY(0), r = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
    const lod = new THREE.LOD();
    lod.position.copy(c);
    lod.userData.dynamic = true; // not animated: keeps the static batcher from dropping the colours
    const coarse = new THREE.Mesh(join(rays).translate(-c.x, 0, -c.z), rockMaterial());
    for (const [g, d] of [[ng, 0], [join(far), r + 170]] as const) {
      const m = new THREE.Mesh(g.translate(-c.x, 0, -c.z), rockMaterial());
      m.castShadow = m.receiveShadow = true;
      m.raycast = (ray, hits) => { coarse.matrixWorld = m.matrixWorld; if (!d) coarse.raycast(ray, hits); };
      lod.addLevel(m, d);
    }
    return f.add(lod, true);
  }
}
