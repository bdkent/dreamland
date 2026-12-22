import * as THREE from 'three';
import { INDOOR_LOD, ridersMesh, Seat } from '../look/crowd';
import { BuildCtx, extraFloors, mat } from '../kit';
import { Block } from '../siteplan';
import { Frame } from './frame';
import { band, facingFor, flag, trim, white } from './common';
import { sign } from './eastside';
import { figure, hipRoof, pierced, roundArch, spire, tiled, turned } from './ornament';

// The ballroom pier: the Ocean Breeze restaurant and the great ballroom.

const glass = () => mat('#55636b', { roughness: 0.15, metalness: 0.3 });
const roofMat = () => mat('#8e8574');

// --- Pier Ballroom ---------------------------------------------------------------
// Outside, from the 1904 stereo from the tower (1s07292): long cream-white
// pavilions with low roofs, cupolas and flags. Inside, from "Ball room,
// Dreamland" (4a12423, 1905) and "The Ball Room at night" (1s07297, 1904): a
// round-arched arcade along each side carrying a balcony with turned balusters;
// tall windows above; a flat ceiling crossed by deep beams on scrolled
// brackets, every beam and coffer studded with bulbs; a great fan-shaped shell
// over the orchestra at the far end. The ballroom is walkable: enter by the
// door in the shoreward end.
export function buildBallroom(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const z = D / 2;
  const H = b.h;
  const t = 1.5;
  const wall = white();
  const cream = mat('#f1ebdc');
  const doorW = 14, doorH = 16;

  // --- shell: four walls with arched windows on two storeys -----------------
  const side = (len: number, door: boolean) => {
    const holes: THREE.Vector2[][] = [];
    const n = Math.round(len / 12.5);
    const bay = len / n;
    for (let i = 0; i < n; i++) {
      const cx = -len / 2 + bay * (i + 0.5);
      if (door && Math.abs(cx) < doorW) {
        holes.push(roundArch(doorW, doorH, 0, 0));
        continue;
      }
      holes.push(roundArch(bay - 4.5, 12, cx, 3));
      holes.push(roundArch(bay - 4.5, 16, cx, 23));
    }
    // de-duplicate the door hole if two bays straddled it
    const uniq = holes.filter((h, i) => holes.findIndex((o) => o[1].x === h[1].x && o[1].y === h[1].y) === i);
    return { geo: pierced(len, H, uniq, t), n, bay };
  };
  const front = side(W, true);
  f.mesh(front.geo, wall, 0, 0, z);
  f.mesh(side(W, false).geo, wall, 0, 0, -z + t, Math.PI);
  const long = side(D, false);
  f.mesh(long.geo, wall, -W / 2 + t, 0, 0, -Math.PI / 2);
  f.mesh(long.geo.clone(), wall, W / 2 - t, 0, 0, Math.PI / 2);
  // glass in the windows (set just inside the wall)
  const panes = (len: number, n: number, place: (u: number, y: number, h: number, w: number) => void) => {
    const bay = len / n;
    for (let i = 0; i < n; i++) {
      const u = -len / 2 + bay * (i + 0.5);
      place(u, 3, 12, bay - 4.5);
      place(u, 23, 16, bay - 4.5);
    }
  };
  const g = glass();
  // glazing bars: a centre mullion and two transoms (the arch heads hide their ends)
  const sash = mat('#efe9dc');
  panes(D, long.n, (u, y, h, w) => {
    for (const s of [-1, 1]) {
      const x = s * (W / 2 - t - 0.3);
      f.box(0.2, h, w, g, x, y, u);
      f.box(0.2, h, 0.25, sash, x + s * 0.15, y, u);
      for (const k of [0.33, 0.66]) f.box(0.2, 0.25, w, sash, x + s * 0.15, y + h * k, u);
    }
  });
  panes(W, front.n, (u, y, h, w) => {
    const bars = (zz: number, dz: number) => {
      f.box(0.25, h, 0.2, sash, u, y, zz + dz);
      for (const k of [0.33, 0.66]) f.box(w, 0.25, 0.2, sash, u, y + h * k, zz + dz);
    };
    f.box(w, h, 0.2, g, u, y, -z + t + 0.3);
    bars(-z + t + 0.3, -0.15);
    if (Math.abs(u) >= doorW) { f.box(w, h, 0.2, g, u, y, z - t - 0.3); bars(z - t - 0.3, 0.15); }
  });
  // colliders: the walls, leaving the door open
  f.solid(-W / 2 + t / 2, 0, t, D, 0, H);
  f.solid(W / 2 - t / 2, 0, t, D, 0, H);
  f.solid(0, -z + t / 2, W, t, 0, H);
  const half = (W - doorW) / 2;
  f.solid(-W / 2 + half / 2, z - t / 2, half, t, 0, H);
  f.solid(W / 2 - half / 2, z - t / 2, half, t, 0, H);
  f.solid(0, z - t / 2, doorW, t, doorH, H);

  // --- outside: gallery, cornice, roof, monitor, cupolas ------------------------
  band(f, W + 2, 20, z, trim(), 1.2, 2);
  for (const s of [-1, 1]) {
    f.box(7, 0.8, D, cream, s * (W / 2 + 3.5), 20, 0);
    f.balustrade(trim(), s * (W / 2 + 6.6), -z + 2, s * (W / 2 + 6.6), z - 2, 20.8);
    for (let zz = -z + 6; zz < z - 4; zz += 25) f.cyl(0.4, 0.45, 20, cream, s * (W / 2 + 6.4), 0, zz, 8); // gallery posts down to the deck
    f.bulbLine(s * (W / 2 + 7.2), 24.4, -z, s * (W / 2 + 7.2), 24.4, z, 2);
  }
  f.box(W + 4, 2.4, D + 4, trim(), 0, H - 2.4, 0);
  f.mesh(hipRoof(W + 4, D + 4, 12), roofMat(), 0, H, 0);
  // clerestory monitor along the ridge
  f.box(18, 8, D - 60, windowsMat2(), 0, H + 6, 0);
  f.mesh(hipRoof(22, D - 56, 5), roofMat(), 0, H + 14, 0);
  for (const s of [-1, 1]) {
    const cz = s * (z - 14);
    f.box(9, 9, 9, wall, 0, H + 12, cz);
    f.mesh(spire(7, 10, 8), mat('#d8cfba'), 0, H + 21, cz);
    flag(f, 0, H + 31, cz, 12, s > 0 ? '#b8322a' : '#2c4a7a');
  }
  sign(f, 'BALL ROOM', 30, 4, 0, doorH + 1, z + 0.1, { bg: '#f1ebdc', fg: '#2d2a24', font: 'bold 120px Georgia, serif' });
  f.bulbLine(-W / 2, H - 1, z + 1, W / 2, H - 1, z + 1, 1.8);
  f.bulbLine(-W / 2, H - 1, -z - 1, W / 2, H - 1, -z - 1, 1.8);
  for (const s of [-1, 1]) f.bulbLine(s * (W / 2 + 1), H - 1, -z, s * (W / 2 + 1), H - 1, z, 1.8);
  f.bulbPath(roundArch(doorW, doorH, 0, 0).slice(1, -1), z + 0.6, 1.2);

  // --- inside ---------------------------------------------------------------------
  const inW = W - 2 * t;
  // the stairs up to the galleries, in the side aisles near the door end (1904 photograph, hcoi1904-ballroom)
  const STW = 4.6, ST0 = 68, ST1 = 96, GAL = 17.2, NST = 12;
  const maple = new THREE.MeshStandardMaterial({ color: '#c9a978', roughness: 0.5 });
  maple.userData.surface = 'planks';
  maple.userData.surfaceAngle = Math.PI / 2;
  f.box(inW, 0.2, D - 2 * t, maple, 0, 0, 0); // maple floor
  // arcades carrying the balcony, 9 ft in from each long wall
  const aIn = W / 2 - t - 9;
  const nBays = Math.round((D - 30) / 12.5);
  const arcLen = D - 30;
  const arcGeo = pierced(arcLen, 16, Array.from({ length: nBays }, (_, i) => roundArch(8.6, 12, -arcLen / 2 + (arcLen / nBays) * (i + 0.5), 0)), 1.2);
  for (const s of [-1, 1]) {
    f.mesh(arcGeo.clone(), cream, s * aIn, 0, -6, s < 0 ? Math.PI / 2 : -Math.PI / 2);
    for (let i = 0; i <= nBays; i++) {
      const zz = -6 - arcLen / 2 + (arcLen / nBays) * i;
      f.box(2.2, 13, 2.2, mat('#e8e0cc'), s * aIn, 0, zz);
      f.box(3, 1, 3, trim(), s * aIn, 12.4, zz);
      f.solid(s * aIn, zz, 2.2, 2.2, 0, 16);
      for (let k = 0; k <= 8; k++) {
        if (i === nBays) break;
        const a = Math.PI - (k / 8) * Math.PI;
        const zc = zz + arcLen / nBays / 2;
        f.bulb(s * (aIn - 0.8), 7.7 + Math.sin(a) * 4.3, zc + Math.cos(a) * 4.3);
      }
    }
    // balcony deck over the side aisle, balustrade on its edge
    // deck runs out over the arcade to carry the balusters and columns; a well is left over the stair
    const wallX = W / 2 - t;
    f.box(wallX - STW - (aIn - 1.6), 1.2, arcLen + 7.5, cream, s * ((aIn - 1.6 + wallX - STW) / 2), 16, -6 + 3.75);
    f.box(STW, 1.2, ST0 - (-6 - arcLen / 2), cream, s * (wallX - STW / 2), 16, (ST0 + (-6 - arcLen / 2)) / 2);
    f.box(STW, 1.2, -6 + arcLen / 2 + 7.5 - ST1, cream, s * (wallX - STW / 2), 16, (ST1 - 6 + arcLen / 2 + 7.5) / 2);
    f.balustrade(trim(), s * (aIn - 0.9), -6 - arcLen / 2, s * (aIn - 0.9), -6 + arcLen / 2, 17.2, 1.4);
    // upper arcade over the balcony (4a12423, souvenir book p.67): tall round arches on
    // columns with big Corinthian capitals, every archivolt beaded with bulbs
    const upY = 17.2, upH = H - 4 - 2.4 - upY;
    const bay = arcLen / nBays;
    const upGeo = pierced(arcLen, upH, Array.from({ length: nBays }, (_, i) => roundArch(bay - 2.4, upH - 4, -arcLen / 2 + bay * (i + 0.5), 0)), 1);
    f.mesh(upGeo, cream, s * (aIn + 0.6), upY, -6, s < 0 ? Math.PI / 2 : -Math.PI / 2);
    for (let i = 0; i <= nBays; i++) {
      const zz = -6 - arcLen / 2 + bay * i;
      f.mesh(turned([[1.1, 0], [1.1, 0.6], [0.8, 1], [0.75, upH - 12], [0.95, upH - 11.2], [1.6, upH - 9.6], [1.9, upH - 9], [0, upH - 9]], 10), mat('#e8e0cc'), s * (aIn - 0.6), upY, zz);
      if (i === nBays) continue;
      const zc = zz + bay / 2, rr = (bay - 2.4) / 2 + 0.5;
      for (let k = 0; k <= 12; k++) {
        const a = Math.PI - (k / 12) * Math.PI;
        f.bulb(s * (aIn - 0.6), upY + upH - 4 - (bay - 2.4) / 2 + Math.sin(a) * rr, zc + Math.cos(a) * rr);
      }
    }
  }
  // a pipe railing round the dance floor, just inside the arcades (Detroit print
  // of the ballroom, c.1905, modeling reference only)
  const pipe = mat('#8a8276', { metalness: 0.6, roughness: 0.4 });
  for (const s of [-1, 1]) {
    const rx = s * (aIn - 4.5), rz0 = -6 - arcLen / 2 + 4, rz1 = -6 + arcLen / 2 - 4;
    for (const y of [3.2, 1.7]) {
      const r = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, rz1 - rz0, 6), pipe);
      r.rotation.x = Math.PI / 2;
      r.position.set(rx, y, (rz0 + rz1) / 2);
      f.add(r);
    }
    for (let zz = rz0; zz <= rz1 + 0.01; zz += (rz1 - rz0) / Math.round((rz1 - rz0) / 9)) f.cyl(0.12, 0.12, 3.3, pipe, rx, 0, zz, 6);
  }
  // the gallery stairs, with a rail on the open side
  const stairM = mat('#b18d62');
  for (const s of [-1, 1]) {
    const sx = s * (W / 2 - t - STW / 2), run = (ST1 - ST0) / NST;
    for (let i = 0; i < NST; i++) {
      const h = ((i + 1) * GAL) / NST;
      f.box(STW, 0.5, run + 0.1, stairM, sx, h - 0.5, ST0 + run * (i + 0.5));
      f.box(STW, h - 0.5, 0.25, cream, sx, 0, ST0 + run * (i + 1) - 0.12);
    }
    const ex = s * (W / 2 - t - STW);
    const len = Math.hypot(ST1 - ST0, GAL);
    f.mesh(new THREE.BoxGeometry(0.3, 0.3, len), trim(), ex, GAL / 2 + 3, (ST0 + ST1) / 2).rotation.x = -Math.atan2(GAL, ST1 - ST0);
    for (let i = 0; i <= NST; i += 2) f.box(0.18, 3, 0.18, trim(), ex, (i * GAL) / NST, ST0 + ((ST1 - ST0) * i) / NST);
    // a stringer on the open side, so nobody walks in under the flight
    f.box(0.4, GAL, ST1 - ST0, cream, ex, 0, (ST0 + ST1) / 2).scale.y = 1;
    f.solid(ex, (ST0 + ST1) / 2, 0.4, ST1 - ST0, 0, 3);
    // the upper arcade's piers stand on the gallery
    const bay = arcLen / nBays;
    for (let i = 0; i <= nBays; i++) f.solid(s * (aIn + 0.6), -6 - arcLen / 2 + bay * i, 1.2, 2.4, GAL, H);
  }
  {
    const o = f.w(0, 0, 0), ax = f.w(1, 0, 0), azv = f.w(0, 0, 1);
    const inv = (wx: number, wz: number) => {
      const dx = wx - o.x, dz = wz - o.z;
      return { x: dx * (ax.x - o.x) + dz * (ax.z - o.z), z: dx * (azv.x - o.x) + dz * (azv.z - o.z) };
    };
    const wallX = W / 2 - t - 0.4, z0g = -6 - arcLen / 2;
    extraFloors.push((wx, wz) => {
      const p = inv(wx, wz), ax2 = Math.abs(p.x);
      if (ax2 > wallX || p.z < z0g || p.z > z - t - 0.4) return null;
      // on a stair
      if (ax2 >= W / 2 - t - STW && p.z >= ST0 && p.z <= ST1) return f.base + (Math.min(NST - 1, Math.floor(((p.z - ST0) / (ST1 - ST0)) * NST)) + 1) * GAL / NST;
      // the side galleries, and the end gallery over the door
      if (ax2 >= aIn - 0.5 || p.z >= z - t - 11.5) return f.base + GAL;
      return null;
    });
  }
  // end balcony over the door
  f.box(inW, 1.2, 12, cream, 0, 16, z - t - 6);
  f.box(inW, 2, 0.8, trim(), 0, 14, z - t - 12);
  f.balustrade(trim(), -aIn, z - t - 11.5, aIn, z - t - 11.5, 17.2, 1.4);
  // ceiling: coffered, with deep beams on brackets, bulbs everywhere
  const ceilY = H - 4;
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(inW, D - 2 * t), cofferCeiling(inW, D));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, ceilY, 0);
  f.add(ceil);
  const dent = dentilMat(inW);
  const consoleGeo = scrollConsole();
  for (let zz = -z + 12; zz < z - 4; zz += 12.5) {
    f.box(inW, 2.4, 1.6, cream, 0, ceilY - 2.4, zz);
    // the 1904 photograph: deep beams with a dentil course and a moulding under each
    f.box(inW, 0.9, 2.3, dent, 0, ceilY - 3.3, zz);
    f.box(inW, 0.35, 2.7, trim(), 0, ceilY - 3.65, zz);
    // big scrolled consoles where the beams land over the upper arcades
    if (zz > -6 - arcLen / 2 && zz < -6 + arcLen / 2) for (const s of [-1, 1]) f.mesh(consoleGeo, cream, s * (aIn - 0.1), ceilY - 3.65, zz, s > 0 ? Math.PI : 0);
    for (const s of [-1, 1]) {
      f.box(1.6, 4, 2.6, trim(), s * (inW / 2 - 1), ceilY - 6.4, zz);
      // curved haunch bracket under each beam end
      const hs = new THREE.Shape();
      hs.moveTo(0, 0); hs.lineTo(6, 0); hs.absarc(6, -6, 6, Math.PI / 2, Math.PI, false); hs.lineTo(0, 0);
      const hg = new THREE.ExtrudeGeometry(hs, { depth: 1.2, bevelEnabled: false, curveSegments: 8 });
      hg.translate(0, 0, -0.6);
      const hm = f.mesh(hg, cream, s * (inW / 2 - 1.8), ceilY - 2.4, zz, s > 0 ? Math.PI : 0);
      hm.castShadow = false;
    }
    for (let x = -inW / 2 + 2; x <= inW / 2 - 2; x += 2.2) f.bulb(x, ceilY - 2.6, zz);
  }
  for (let x = -inW / 2 + 8; x < inW / 2 - 4; x += 8) for (let zz = -z + 6; zz < z - 4; zz += 12.5) f.bulb(x, ceilY - 0.3, zz + 6.25);
  // orchestra stand and the great shell at the far end
  const sz = -z + t;
  f.box(34, 3, 16, mat('#b18d62'), 0, 0, sz + 8);
  f.solid(0, sz + 8, 34, 16, 0, 3);
  const shell = new THREE.Mesh(new THREE.CircleGeometry(19, 32, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#f6f0e2', roughness: 0.6, side: THREE.DoubleSide }));
  shell.position.set(0, 9, sz + 3);
  shell.rotation.x = -0.35;
  f.add(shell);
  for (let k = 0; k <= 16; k++) {
    const a = (k / 16) * Math.PI;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.6, 19, 0.6), trim());
    rib.geometry.translate(0, 9.5, 0);
    rib.position.set(0, 9, sz + 3.2);
    rib.rotation.set(-0.35, 0, a - Math.PI / 2);
    f.add(rib);
    for (let r = 3; r <= 19; r += 1.6) f.bulb(Math.cos(a) * r, 9 + Math.sin(a) * r * Math.cos(0.35), sz + 3.3 + Math.sin(a) * r * Math.sin(0.35));
  }
  // couples on the floor, and onlookers along the gallery rails
  const groups: Seat[][] = [[], [], []];
  const rnd = (k: number) => { const q = Math.sin(k * 12.9898) * 43758.5453; return q - Math.floor(q); };
  for (let i = 0; i < 64; i++) {
    const cx = (rnd(i + 1) - 0.5) * (aIn * 2 - 14), cz = sz + 24 + rnd(i + 101) * (z - t - 30 - sz - 24);
    const a = rnd(i + 201) * Math.PI * 2, dx = Math.sin(a) * 0.8, dz = Math.cos(a) * 0.8;
    const gi = Math.min(2, Math.floor(((cz - sz) / (z - sz)) * 3));
    groups[gi].push({ x: cx - dx, y: 0.2, z: cz - dz, ry: a, standing: true, sex: 'man' });
    groups[gi].push({ x: cx + dx, y: 0.2, z: cz + dz, ry: a + Math.PI, standing: true, sex: 'woman' });
  }
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) {
    const zz = -6 - arcLen / 2 + 6 + rnd(i * 7 + s * 3 + 500) * (arcLen - 12);
    groups[Math.min(2, Math.floor(((zz - sz) / (z - sz)) * 3))].push({ x: s * (aIn + 0.2), y: GAL, z: zz, ry: s > 0 ? -Math.PI / 2 : Math.PI / 2, standing: true });
  }
  groups.forEach((g, i) => f.add(ridersMesh(g, 330 + i, INDOOR_LOD), true));
  f.finish();
}

/** A dentil course: a row of small square blocks with dark gaps, repeated along a beam. */
function dentilMat(len: number) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 16;
  const g = c.getContext('2d')!;
  g.fillStyle = '#9c927e'; g.fillRect(0, 0, 64, 16);
  g.fillStyle = '#f1ebdc';
  for (let i = 0; i < 4; i++) g.fillRect(i * 16 + 2, 0, 11, 14);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(len / 3, 1);
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 });
}

/** A scrolled console in side view (out from the wall along +x, down from y = 0), with a volute at each end. */
function scrollConsole() {
  const sh = new THREE.Shape();
  sh.moveTo(0, 0);
  sh.lineTo(2.8, 0);
  sh.absarc(2.0, -1.0, 1.0, Math.PI / 4, -Math.PI * 0.75, true);
  sh.quadraticCurveTo(1.0, -3.0, 1.0, -4.0);
  sh.absarc(0.55, -4.4, 0.55, Math.PI / 4, -Math.PI / 2, true);
  sh.lineTo(0, -4.95);
  sh.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: false, curveSegments: 6 });
  g.translate(0, 0, -0.8);
  return g;
}

function windowsMat2() {
  return tiled('clapboard', [8, 1]);
}

function cofferCeiling(w: number, d: number) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#efe7d3'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#d7ccb2';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.fillRect(i * 32 + 4, j * 32 + 4, 24, 24);
  g.fillStyle = '#e8dfc8';
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.fillRect(i * 32 + 9, j * 32 + 9, 14, 14);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(w / 12, d / 12);
  return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, side: THREE.DoubleSide });
}

// --- Ocean Breeze Restaurant -------------------------------------------------------
// The atlas labels the pier building inland of the ballroom BOOTHS & RESTAURANT;
// the 1904 stereo from the tower (1s07292) shows a long white pavilion with
// gabled dormers and a central spire. Modeled as a dining hall with open
// verandas down both sides under one roof.
export function buildRestaurant(ctx: BuildCtx, b: Block) {
  const f = Frame.forBlock(ctx, b, facingFor(b));
  const { W, D } = f;
  const z = D / 2;
  const H = 16;
  const core = W - 24;
  // The hall stops short of the pier's head, leaving a porch under the roof: the
  // deck starts there, so a door flush with the front could not be reached.
  const porch = 20;
  const hall = new Frame(ctx, b.x, b.z + porch / 2, b.base ?? 0, facingFor(b), b.w, b.d - porch);
  diningRoom(hall, core, D - 4 - porch, H);
  hall.finish();
  // verandas with posts and rails
  for (const s of [-1, 1]) {
    for (let zz = -z + 2; zz <= z - 2; zz += 10) {
      f.cyl(0.45, 0.45, H, white(), s * (W / 2 - 1), 0, zz, 6);
      f.solid(s * (W / 2 - 1), zz, 1, 1, 0, H);
    }
    // the rail leaves the porch open to the deck
    f.box(1, 3, D - 4 - porch, white(), s * (W / 2 - 1), 0, -porch / 2);
    for (let zz = -z + 12; zz < z - 8; zz += 14) {
      // round tables in white cloths on the veranda, a bentwood chair either side
      const tx = s * (W / 2 - 7);
      f.cyl(0.25, 0.6, 2.4, mat('#3a2e24'), tx, 0, zz, 8);
      f.cyl(1.9, 1.9, 0.12, mat('#f3efe6'), tx, 2.4, zz, 16);
      f.cyl(1.95, 2.05, 0.7, mat('#f3efe6'), tx, 1.75, zz, 16);
      for (const dz of [-2.6, 2.6]) {
        f.box(1.3, 0.15, 1.3, mat('#4a3426'), tx, 1.5, zz + dz);
        for (const [lx, lz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) f.box(0.12, 1.5, 0.12, mat('#4a3426'), tx + lx, 0, zz + dz + lz);
        f.box(1.2, 1.4, 0.12, mat('#4a3426'), tx, 1.65, zz + dz + Math.sign(dz) * 0.6);
      }
      f.solid(tx, zz, 4, 7, 0, 3);
    }
    f.bulbLine(s * (W / 2 + 0.4), H - 0.4, -z, s * (W / 2 + 0.4), H - 0.4, z, 2);
  }
  f.box(W + 2, 1, D + 2, trim(), 0, H, 0);
  f.mesh(hipRoof(W + 4, D + 4, 12), roofMat(), 0, H + 0.8, 0);
  // gabled dormers
  for (let zz = -z + 20; zz < z - 10; zz += 30) for (const s of [-1, 1]) {
    f.box(7, 6, 6, white(), s * (W / 2 - 10), H + 2, zz);
    const tri = new THREE.Mesh(new THREE.ConeGeometry(5.2, 4, 4), roofMat());
    tri.rotation.y = Math.PI / 4;
    tri.scale.z = 0.7;
    tri.position.set(s * (W / 2 - 10), H + 10, zz);
    f.add(tri);
  }
  // spire on the middle
  f.box(10, 10, 10, white(), 0, H + 8, 0);
  f.mesh(spire(7.6, 22, 8), mat('#d8cfba'), 0, H + 18, 0);
  flag(f, 0, H + 40, 0, 10);
  f.bulbLine(0, H + 18, 4.2, 0, H + 40, 0, 1.4);
  f.box(W - 1, 4.4, 0.6, mat('#f1ebdc'), 0, H - 4.6, z - 0.3); // fascia on the veranda posts
  sign(f, 'OCEAN BREEZE RESTAURANT', W - 6, 3.4, 0, H - 4.4, z + 0.1, { bg: '#f1ebdc', fg: '#2c4a7a', font: 'bold 70px Georgia, serif' });
  f.finish();
}

/**
 * The dining room, from the souvenir plate "The Dining Room on the Pier" (p.65):
 * one long timber hall open to its roof, scissor-braced trusses on posts down
 * both sides, windows all along, round tables in white cloths with bentwood
 * chairs, and the waiters in white aprons lined up for the camera. A door in
 * the shoreward end leads in from the pier.
 */
function diningRoom(f: Frame, w: number, d: number, h: number) {
  const zf = d / 2, zb = -d / 2;
  const clap = tiled('clapboard', [d / 8, h / 6]);
  const inner = mat('#e8dfcb', { roughness: 0.9 });
  const timber = mat('#cbbf9f', { roughness: 0.85 });
  const glass = mat('#c9d6d8', { emissive: '#f4f1e6', emissiveIntensity: 0.55, roughness: 0.2 });
  const t = 0.6, doorW = 8, doorH = 10;
  // walls: clapboard outside, plain painted boards inside, a band of windows down each side
  for (const s of [-1, 1]) {
    f.box(t, h, d, clap, s * (w / 2 - t / 2), 0, 0);
    f.box(0.1, h, d - 1, inner, s * (w / 2 - t - 0.06), 0, 0);
    for (let z = zb + 6; z < zf - 4; z += 6) {
      f.box(0.12, 6.5, 4.4, glass, s * (w / 2 - t - 0.13), 6, z);
      // the same windows seen from the veranda: sash glass in white frames
      f.box(0.2, 7.3, 5.2, white(), s * (w / 2 + 0.05), 5.6, z);
      f.box(0.12, 6.5, 4.4, mat('#3a4448', { metalness: 0.3, roughness: 0.2 }), s * (w / 2 + 0.17), 6, z);
      f.box(0.16, 0.25, 4.4, white(), s * (w / 2 + 0.2), 9.1, z);
      f.box(0.16, 6.5, 0.2, white(), s * (w / 2 + 0.2), 6, z);
    }
    f.box(0.4, 0.5, d - 1, timber, s * (w / 2 - t - 0.3), 5.6, 0);
    f.solid(s * (w / 2 - t / 2), 0, t + 0.6, d, 0, h);
  }
  f.box(w, h, t, clap, 0, 0, zb + t / 2);
  f.solid(0, zb + t / 2, w, t + 0.6, 0, h);
  for (const s of [-1, 1]) {
    const ww = (w - doorW) / 2;
    f.box(ww, h, t, clap, s * (doorW / 2 + ww / 2), 0, zf - t / 2);
    f.solid(s * (doorW / 2 + ww / 2), zf - t / 2, ww, t + 0.6, 0, h);
  }
  f.box(doorW, h - doorH, t, clap, 0, doorH, zf - t / 2);
  f.box(doorW + 2, 0.6, 1, timber, 0, doorH, zf + 0.2);
  // floor, and the boarded underside of the roof
  f.box(w - 1, 0.2, d - 1, mat('#a88d68', { roughness: 0.8 }), 0, 0, 0);
  const rise = 8, run = w / 2;
  const slope = Math.atan2(rise, run), rl = Math.hypot(rise, run);
  for (const s of [-1, 1]) {
    const p = f.box(rl, 0.3, d, mat('#d9cfb8', { side: THREE.DoubleSide }), s * run / 2, h + rise / 2 - 0.15, 0);
    p.rotation.z = -s * slope;
  }
  for (const z of [zf - 0.3, zb + 0.3]) {
    const gable = new THREE.Shape([new THREE.Vector2(-run, 0), new THREE.Vector2(run, 0), new THREE.Vector2(0, rise)]);
    f.mesh(new THREE.ShapeGeometry(gable), mat('#e8dfcb', { side: THREE.DoubleSide }), 0, h, z);
  }
  // posts and scissor trusses every 12 ft
  for (let z = zb + 6; z < zf - 3; z += 12) {
    for (const s of [-1, 1]) f.box(0.8, h, 0.8, timber, s * (w / 2 - 1.1), 0, z);
    f.box(w - 1.4, 0.7, 0.6, timber, 0, h - 0.7, z); // tie beam
    for (const s of [-1, 1]) {
      // rafters under the roof boards, and the crossing scissor braces
      const r = f.box(rl, 0.6, 0.6, timber, s * run / 2, h + rise / 2 - 0.7, z);
      r.rotation.z = -s * slope;
      const bl = Math.hypot(w - 2, rise * 0.75);
      const b = f.box(bl, 0.5, 0.5, timber, 0, h + rise * 0.375 - 0.6, z + s * 0.35);
      b.rotation.z = s * Math.atan2(rise * 0.75, w - 2);
      // knee braces from post to tie
      const k = f.box(3.4, 0.45, 0.45, timber, s * (w / 2 - 2.3), h - 2.2, z);
      k.rotation.z = s * 0.75;
    }
    f.bulb(0, h + rise - 1.2, z);
  }
  // tables in white cloths with bentwood chairs, three rows down the hall
  const cloth = mat('#f4f1ea', { roughness: 0.95 });
  const bent = mat('#2a1d16', { roughness: 0.6 });
  const chairSeat = new THREE.CylinderGeometry(0.75, 0.75, 0.15, 10);
  const chairBack = new THREE.TorusGeometry(0.7, 0.07, 4, 10, Math.PI);
  const leg = new THREE.CylinderGeometry(0.05, 0.05, 1.5, 4);
  for (let z = zb + 8; z < zf - 14; z += 8) {
    for (const x of [-w / 2 + 6, 0, w / 2 - 6]) {
      f.mesh(new THREE.CylinderGeometry(2.1, 2.5, 2.4, 14), cloth, x, 1.2, z);
      f.solid(x, z, 4.4, 4.4, 0, 2.6);
      for (let c = 0; c < 4; c++) {
        const a = (c / 4) * Math.PI * 2 + Math.PI / 4;
        const cx = x + Math.cos(a) * 3.2, cz = z + Math.sin(a) * 3.2;
        f.mesh(chairSeat, bent, cx, 1.55, cz);
        for (const [lx, lz] of [[0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45]]) f.mesh(leg, bent, cx + lx, 0.75, cz + lz);
        const back = f.mesh(chairBack, bent, cx + Math.cos(a) * 0.7, 2.2, cz + Math.sin(a) * 0.7);
        back.rotation.y = Math.PI / 2 - a;
      }
    }
  }
  // the waiters lined up near the door, in black with long white aprons
  const apron = mat('#f2efe8');
  const waiters: Seat[] = [];
  for (let i = 0; i < 12; i++) {
    const x = -w / 2 + 4 + (i * (w - 8)) / 11, z = zf - 9 - (i % 2) * 1.5;
    waiters.push({ x, y: 0.2, z, ry: 0, standing: true, suit: '#1f1d20', sex: 'man' });
    f.box(1.3, 2.4, 0.15, apron, x, 0.8, z + 0.62);
  }
  f.add(ridersMesh(waiters, 65), true);
}

