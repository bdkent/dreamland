import * as THREE from 'three';
import { chain, cone, ell, meshSDF, smax, smin, sph } from './sdf';

// The two Egyptian caryatids beside the Pharaoh's Daughter stage (souvenir
// book p.72): women in long pleated gowns with a hanging sash, striped nemes
// headcloths whose lappets fall on the shoulders, both arms raised to steady a
// great round tray of fruit above the head. Sculpted as signed distance fields
// and meshed once at load; local units are feet, feet at y = 0, facing +z.

const R = (x: number, y: number) => Math.hypot(x, y);

function bodySDF(x: number, y: number, z: number) {
  const ax = Math.abs(x);
  // gown: an elliptical cone from waist to hem, finely pleated below the hips
  const t = Math.min(1, Math.max(0, (y - 0.25) / 6.9));
  const rx = 1.32 - 0.5 * t, rz = 0.98 - 0.36 * t;
  const a = Math.atan2(z, x);
  const pleat = y < 6.6 ? 0.045 * Math.sin(a * 22) * (1 - t * 0.6) : 0;
  let d = (R(x / rx, z / rz) - 1) * Math.min(rx, rz) + pleat;
  d = smax(d, Math.max(0.25 - y, y - 7.3), 0.15);
  // feet showing at the hem
  d = smin(d, ell(ax, y, z, [0.34, 0.18, 0.75], [0.2, 0.17, 0.42]), 0.08);
  // sash panel hanging down the front from the girdle
  d = smin(d, ell(x, y, z, [0, 4.4, 0.62], [0.36, 2.7, 0.16]), 0.1);
  // girdle
  d = smin(d, ell(x, y, z, [0, 7.05, 0.02], [0.86, 0.2, 0.62]), 0.06);
  // torso, breasts, shoulders
  d = smin(d, ell(x, y, z, [0, 8.25, 0], [0.82, 1.25, 0.56]), 0.3);
  d = smin(d, ell(ax, y, z, [0.36, 8.55, 0.38], [0.3, 0.3, 0.24]), 0.12);
  d = smin(d, ell(x, y, z, [0, 9.25, -0.02], [1.15, 0.36, 0.5]), 0.25);
  // broad collar
  d = smin(d, ell(x, y, z, [0, 9.35, 0.12], [0.9, 0.16, 0.5]), 0.05);
  // neck and head
  d = smin(d, cone(x, y, z, [0, 9.3, 0], [0, 10.2, 0.04], 0.3, 0.26), 0.12);
  d = smin(d, ell(x, y, z, [0, 10.72, 0.06], [0.5, 0.64, 0.55]), 0.12);
  d = smin(d, ell(x, y, z, [0, 10.6, 0.5], [0.08, 0.14, 0.1]), 0.04); // nose
  // nemes headcloth: a cap over the crown and lappets down onto the chest
  const cap = ell(x, y, z, [0, 11.0, -0.06], [0.7, 0.6, 0.66]);
  d = smin(d, smax(cap, 10.55 - y + (z > 0.2 ? 0.0 : -0.4), 0.05), 0.04);
  d = smin(d, chain(ax, y, z, [[0.58, 10.8, 0.0], [0.7, 10.0, 0.12], [0.62, 9.05, 0.3]], 0.26, 0.2, 0.1), 0.06);
  d = smin(d, ell(x, y, z, [0, 10.0, -0.42], [0.5, 0.9, 0.22]), 0.1); // the tail behind the neck
  // raised arms: shoulder, elbow out and up, hands under the tray rim
  d = smin(d, chain(ax, y, z, [[0.98, 9.25, 0], [1.55, 10.75, 0.12], [1.18, 12.35, 0.22]], 0.33, 0.22, 0.08), 0.2);
  d = smin(d, ell(ax, y, z, [1.12, 12.55, 0.24], [0.17, 0.26, 0.12]), 0.06); // hands
  // armlets
  d = smin(d, sph(ax, y, z, [1.36, 10.15, 0.06], 0.25), 0.03);
  return d;
}

function traySDF(x: number, y: number, z: number) {
  // a shallow round tray tipped forward, heaped with fruit like a fan
  const cy = 13.55, cz = 0.12;
  const yy = y - cy, zz = z - cz;
  const tilt = 0.25, cs = Math.cos(tilt), sn = Math.sin(tilt);
  const ly = yy * cs - zz * sn, lz = yy * sn + zz * cs; // tray plane local
  let d = ell(x, ly, lz, [0, 0, 0], [2.05, 1.6, 0.32]);
  // rim
  const rr = R(x / 2.05, ly / 1.6);
  d = smin(d, Math.hypot((rr - 1) * 1.8, lz - 0.08) - 0.16, 0.06);
  d = smax(d, -(ly + 1.0), 0.1); // flat underside where the hands hold it
  // fruit: a rosette of rounded lumps over the face
  let fr = 1e9;
  for (let ring = 0; ring < 3; ring++) {
    const n = [1, 7, 12][ring], rad = [0, 0.75, 1.4][ring], fs = [0.42, 0.36, 0.3][ring];
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + ring * 0.4;
      const fx = Math.cos(ang) * rad * 1.05, fy = Math.sin(ang) * rad * 0.82;
      if (fy < -1.0) continue;
      fr = Math.min(fr, sph(x, ly, lz, [fx, fy, 0.3 - ring * 0.04], fs));
    }
  }
  return smin(d, fr, 0.08);
}

/** Paint the figure: skin, striped headcloth, collar, pale bodice, red girdle and sash, darker gown. */
function paint(g: THREE.BufferGeometry) {
  const p = g.attributes.position;
  const col = new Float32Array(p.count * 3);
  const C = (h: string) => new THREE.Color(h);
  const skin = C('#c49a72'), gold = C('#d8c27e'), blue = C('#35506e'), red = C('#8c3626'), bodice = C('#e2d5b8'), gown = C('#8a755a'), eye = C('#1e1a16');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ax = Math.abs(x);
    let c = gown;
    const face = z > 0.25 && ax < 0.44 && y > 10.15 && y < 11.05;
    const arm = ax > 1.0 || (y > 11.5 && ax > 0.72);
    if (arm) c = skin;
    else if (face) c = ax > 0.1 && ax < 0.27 && y > 10.76 && y < 10.92 && z > 0.42 ? eye : skin;
    else if (y > 10.2 || (y > 9.0 && ax > 0.35 && ax < 0.9 && y > 9.0 + (ax - 0.35))) c = Math.floor(y / 0.16) % 2 ? gold : blue;
    else if (ax > 0.95 || (y > 9.45 && ax < 0.36)) c = skin; // arms and neck
    else if (y > 9.15) c = Math.floor(y / 0.09) % 2 ? gold : red;
    else if (y > 7.25) c = bodice;
    else if (y > 6.83) c = red;
    else if (ax < 0.38 && z > 0.45) c = red;
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/** Basket-work tray in ochre with fruit picked out in reds, golds and greens. */
function paintTray(g: THREE.BufferGeometry) {
  const p = g.attributes.position, n = g.attributes.normal;
  const col = new Float32Array(p.count * 3);
  const base = new THREE.Color('#a07c50');
  const fruit = ['#a85a38', '#b99048', '#7f7f45', '#87503f', '#c2a058'].map((h) => new THREE.Color(h).lerp(base, 0.3));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) - 13.55, z = p.getZ(i);
    const front = z + y * 0.25 > 0.32 && n.getZ(i) > -0.2;
    const k = Math.abs(Math.floor(x * 1.2 + 7) * 7 + Math.floor(y * 1.4 + 7) * 13) % fruit.length;
    const c = front ? fruit[k] : base;
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

const cache = new Map<number, { body: THREE.BufferGeometry; tray: THREE.BufferGeometry }>();

/**
 * Caryatid figure and her fruit tray, scaled so the figure is `h` feet to the
 * crown. `res` is the meshing resolution: lower for the small frieze copies.
 */
export function caryatid(h = 11.5, res = 104) {
  let c = cache.get(res);
  if (!c) {
    const body = paint(meshSDF(bodySDF, [0, 6.6, 0.1], 6.7, res, (x, y, z) => Math.abs(x) < 2.3 && y > 0 && y < 13 && Math.abs(z) < 1.6));
    const tray = paintTray(meshSDF(traySDF, [0, 13.5, 0.1], 2.4, Math.max(32, Math.round(res * 0.55))));
    c = { body, tray };
    cache.set(res, c);
  }
  const s = h / 11.3;
  return { body: c.body.clone().scale(s, s, s), tray: c.tray.clone().scale(s, s, s) };
}
