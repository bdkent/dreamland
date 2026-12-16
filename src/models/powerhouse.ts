import * as THREE from 'three';
import { mat } from '../kit';
import { INDOOR_LOD, ridersMesh, Seat } from '../look/crowd';
import { Frame } from './frame';
import { gold } from './common';
import { signMat } from './ornament';

// Inside the Electricity building: the park's own power plant, which was open
// to visitors. No photograph of the inside is known; this follows the written
// accounts (J. Stanton, Coney Island History): dynamos enamelled white and gold,
// oil paintings of the age of Franklin and Morse in jewel-studded frames,
// tables laid with tools and oil cups, and an engineer in white gloves and a
// brass-buttoned duck jacket who explained the machinery. Smith's Magazine
// (1905) says Hell Gate's visitors walked out through it. The plan (engines
// and dynamos in pairs down each side, the switchboard at the back) is ours.

/** One painting: a dark canvas with a simple scene, drawn once per kind. */
const paintings = new Map<number, THREE.MeshStandardMaterial>();
function paintingMat(kind: number) {
  kind %= 4;
  if (paintings.has(kind)) return paintings.get(kind)!;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 96;
  const g = c.getContext('2d')!;
  const sky = g.createLinearGradient(0, 0, 0, 96);
  sky.addColorStop(0, ['#3a3a4a', '#4a4232', '#2e3a44', '#4a3a2e'][kind % 4]);
  sky.addColorStop(1, '#1c1814');
  g.fillStyle = sky; g.fillRect(0, 0, 128, 96);
  g.strokeStyle = '#e8d8a0'; g.fillStyle = '#c9a86a'; g.lineWidth = 2;
  if (kind % 4 === 0) {
    // Franklin's kite in the storm
    g.beginPath(); g.moveTo(84, 18); g.lineTo(96, 30); g.lineTo(84, 42); g.lineTo(72, 30); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(84, 42); g.quadraticCurveTo(60, 70, 34, 80); g.stroke();
    g.beginPath(); g.moveTo(110, 4); g.lineTo(100, 18); g.lineTo(106, 18); g.lineTo(96, 32); g.stroke();
    g.fillStyle = '#6a5a44'; g.fillRect(28, 66, 10, 22);
  } else if (kind % 4 === 1) {
    // a telegraph key on a table, wires off to poles
    g.fillStyle = '#5a4430'; g.fillRect(20, 62, 70, 8);
    g.fillStyle = '#c9a86a'; g.fillRect(44, 54, 22, 8);
    for (const x of [96, 112]) g.fillRect(x, 20, 3, 60);
    g.beginPath(); g.moveTo(66, 56); g.lineTo(98, 24); g.lineTo(114, 24); g.stroke();
  } else if (kind % 4 === 2) {
    // a sitter in a dark coat
    g.fillStyle = '#d8b896'; g.beginPath(); g.arc(64, 34, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2a2420'; g.fillRect(44, 48, 40, 48);
    g.fillStyle = '#e8e0d0'; g.fillRect(58, 48, 12, 10);
  } else {
    // a Leyden jar and sparks
    g.fillStyle = '#7a8a90'; g.fillRect(50, 40, 28, 40);
    g.fillStyle = '#c9a86a'; g.fillRect(50, 52, 28, 22);
    g.beginPath(); g.moveTo(64, 40); g.lineTo(64, 22); g.lineTo(90, 14); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 });
  paintings.set(kind, m);
  return m;
}

/**
 * The hall: x across (half-width hw), z from zBack to zFront (the inside face of
 * the front), floor at 0, eaves at wallH. The doorway is centred on x = 0 with
 * half-width dw and height dh. The brick shell and the colliders go on `o`
 * (the building's own frame); everything inside goes on `f`, which the caller
 * shows only from close by.
 */
export function powerHall(o: Frame, f: Frame, hw: number, zBack: number, zFront: number, wallH: number, dw: number, dh: number, outer: THREE.Material) {
  const len = zFront - zBack, zc = (zFront + zBack) / 2;
  const plaster = mat('#ece6d8'), dado = mat('#7a5a40');
  // shell: brick outside, plaster inside, a dark wainscot
  for (const s of [-1, 1]) {
    o.box(1, wallH, len, outer, s * (hw + 0.5), 0, zc);
    f.box(0.2, wallH, len, plaster, s * (hw - 0.1), 0, zc);
    f.box(0.25, 4, len, dado, s * (hw - 0.25), 0, zc);
    f.solid(s * (hw + 0.5), zc, 1, len, 0, wallH + 4);
  }
  o.box(hw * 2 + 2, wallH, 1, outer, 0, 0, zBack - 0.5);
  f.box(hw * 2, wallH, 0.2, plaster, 0, 0, zBack + 0.1);
  f.solid(0, zBack - 0.5, hw * 2 + 2, 1, 0, wallH + 4);
  // the inner face of the front, with the doorway
  for (const s of [-1, 1]) {
    o.box(hw - dw, wallH, 1, plaster, s * (dw + (hw - dw) / 2), 0, zFront + 0.5);
    f.solid(s * (dw + (hw - dw) / 2), zFront + 0.5, hw - dw, 1, 0, wallH + 4);
  }
  o.box(dw * 2, wallH - dh, 1, plaster, 0, dh, zFront + 0.5);
  o.box(hw * 2 + 2, 0.6, len + 2, mat('#8f8373'), 0, wallH, zc);
  // floor of red and buff tiles, a ceiling of boards on iron trusses with a skylight down the middle
  f.box(hw * 2, 0.15, len, mat('#b98a6a', { roughness: 0.6 }), 0, 0, zc);
  for (let zz = zBack + 6; zz < zFront - 2; zz += 12) f.box(hw * 2, 0.17, 5.6, mat('#ece6d8'), 0, 0, zz);
  f.box(hw * 2, 0.3, len, plaster, 0, wallH - 0.3, zc);
  const iron = mat('#3a3a3c', { metalness: 0.5, roughness: 0.5 });
  for (let zz = zBack + 6; zz < zFront - 2; zz += 12) {
    f.box(hw * 2, 0.8, 0.5, iron, 0, wallH - 4, zz);
    for (const s of [-1, 1]) {
      const d = f.box(0.4, 0.4, hw * 1.02, iron, s * hw / 2, wallH - 2.2, zz);
      d.rotation.set(0, Math.PI / 2, s * 0.17);
    }
  }
  // tall windows down both sides, glowing with daylight, and arc lamps hung on chains
  const glass = new THREE.MeshStandardMaterial({ color: '#b8c8d0', emissive: '#a8c0cc', emissiveIntensity: 0.45, roughness: 0.2 });
  f.box(8, 0.2, len - 8, glass, 0, wallH - 0.5, zc);
  for (let zz = zBack + 6; zz < zFront - 4; zz += 12) for (const s of [-1, 1]) {
    f.box(0.15, 14, 5, glass, s * (hw - 0.25), 12, zz + 6);
    f.box(0.3, 0.6, 6, gold(), s * (hw - 0.35), 11.6, zz + 6);
  }
  const lamp = mat('#fff6dc', { emissive: '#fff0c8', emissiveIntensity: 2 });
  for (let zz = zBack + 12; zz < zFront - 4; zz += 24) {
    f.box(0.08, 8, 0.08, iron, 0, wallH - 12, zz);
    f.sphere(0.9, lamp, 0, wallH - 13, zz, 10);
  }

  // --- engines and dynamos, in pairs down each side ----------------------------------
  const white = mat('#f2eee4', { roughness: 0.35 }), gilt = gold();
  const enamelGreen = mat('#2c4636', { roughness: 0.4 });
  const steel = mat('#9aa0a4', { metalness: 0.7, roughness: 0.3 });
  const base = mat('#3a3a3c', { metalness: 0.5, roughness: 0.5 });
  const unitX = hw - 9;
  const units: number[] = [];
  for (let zz = zBack + 14; zz < zFront - 18; zz += 26) units.push(zz);
  for (const s of [-1, 1]) for (const uz of units) {
    const x = s * unitX;
    // a brick and stone bed
    f.box(9, 1.6, 22, base, x, 0, uz + 2);
    f.solid(x, uz + 2, 9, 22, 0, 9);
    // the steam engine: cylinder, crosshead guides, and the flywheel half in its pit
    f.box(3.4, 3.2, 6, enamelGreen, x, 1.6, uz - 6);
    f.cyl(1.5, 1.5, 6.4, enamelGreen, x, 4.8 - 3.2, uz - 6, 14).rotation.x = Math.PI / 2;
    for (const k of [-0.9, 0.9]) f.box(0.25, 0.25, 6, steel, x + k, 3.6, uz - 0.5);
    f.mesh(new THREE.TorusGeometry(5.2, 0.55, 8, 32).rotateY(Math.PI / 2), iron, x - s * 2.2, 5.6, uz + 3);
    for (let k = 0; k < 6; k++) {
      const sp = f.box(0.3, 10, 0.3, iron, x - s * 2.2, 0.6, uz + 3);
      sp.rotation.x = (k / 6) * Math.PI;
      sp.position.y = 5.6;
    }
    // the shaft through to the dynamo
    f.cyl(0.35, 0.35, 14, steel, x, 5.6 - 7, uz + 6, 10).rotation.x = Math.PI / 2;
    for (const k of [uz + 1, uz + 10.5]) f.box(1.6, 4.4, 1.6, white, x, 1.6, k);
    // the dynamo: white enamelled field ring with gold bands, armature and brushes
    const dz = uz + 7.5;
    f.mesh(new THREE.TorusGeometry(2.6, 1.0, 10, 24), white, x, 5.6, dz);
    for (const k of [-0.75, 0.75]) f.mesh(new THREE.TorusGeometry(2.6, 1.02, 6, 24, Math.PI * 2).scale(1, 1, 0.12), gilt, x, 5.6, dz + k);
    f.cyl(1.5, 1.5, 2.4, mat('#b46a3a', { metalness: 0.6, roughness: 0.35 }), x, 5.6 - 1.2, dz, 16).rotation.x = Math.PI / 2;
    f.box(5.4, 2.6, 2.2, white, x, 1.6, dz);
    f.box(5.8, 0.3, 2.4, gilt, x, 4, dz);
    for (const k of [-1, 1]) f.box(0.3, 1.4, 0.3, gilt, x + k * 1.2, 7.8, dz + 1.4);
  }
  // a brass rail along the walk down the middle
  for (const s of [-1, 1]) {
    const rx = s * (unitX - 6);
    f.box(0.2, 0.2, len - 22, gilt, rx, 3.2, zc + 2);
    for (let zz = zBack + 10; zz <= zFront - 9; zz += 6) f.box(0.15, 3.2, 0.15, gilt, rx, 0, zz);
    f.solid(rx, zc + 2, 0.4, len - 22, 0, 6);
  }

  // --- the switchboard of white marble across the back -------------------------------
  const marble = mat('#f4f1ea', { roughness: 0.25 });
  const sbW = hw * 2 - 8;
  f.box(sbW, 14, 0.8, marble, 0, 0.6, zBack + 2);
  f.box(sbW + 1, 0.6, 1.4, gilt, 0, 14.6, zBack + 2.1);
  f.box(sbW + 1, 0.6, 2.4, dado, 0, 0, zBack + 2.6);
  f.solid(0, zBack + 2.4, sbW + 1, 3, 0, 15);
  const dial = marble;
  const panels = Math.round(sbW / 4);
  for (let i = 0; i < panels; i++) {
    const px = -sbW / 2 + (sbW / panels) * (i + 0.5);
    f.mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.2, 16).rotateX(Math.PI / 2), dial, px, 11.2, zBack + 2.5);
    f.mesh(new THREE.TorusGeometry(0.8, 0.1, 6, 16), gilt, px, 11.2, zBack + 2.55);
    for (const k of [-0.6, 0, 0.6]) f.box(0.12, 1.2, 0.25, gilt, px + k, 6.4, zBack + 2.5);
    f.box(0.12, 13.4, 0.1, gilt, px + sbW / panels / 2, 0.6, zBack + 2.45);
  }
  const sbSign = new THREE.Mesh(new THREE.PlaneGeometry(16, 1.6), signMat('DREAMLAND ELECTRIC LIGHT PLANT', { w: 1024, h: 102, bg: 'rgba(0,0,0,0)', fg: '#b8913f' }));
  sbSign.position.set(0, 16.4, zBack + 0.3);
  f.add(sbSign);

  // --- the paintings in jewelled frames, between the windows ---------------------------
  const jewels = ['#d02828', '#2860d0'].map((c) => mat(c, { emissive: c, emissiveIntensity: 0.6, metalness: 0.3 }));
  let k = 0;
  for (let zz = zBack + 12; zz < zFront - 4; zz += 12) for (const s of [-1, 1]) {
    const px = s * (hw - 0.45), py = 16;
    f.box(0.3, 5.6, 7.2, gilt, px, py - 0.3, zz);
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(6, 4.4), paintingMat(k));
    pm.position.set(px - s * 0.2, py + 2.5, zz);
    pm.rotation.y = -s * Math.PI / 2;
    f.add(pm);
    for (let j = 0; j < 8; j++) {
      const a = (j / 8) * Math.PI * 2;
      f.sphere(0.16, jewels[(j + k) % 2], px - s * 0.2, py + 2.5 + Math.sin(a) * 2.6, zz + Math.cos(a) * 3.4, 5);
    }
    k++;
  }

  // --- the tables of tools and oil cups, the engineer, and visitors ----------------------
  const wood = dado;
  for (const tz of [zBack + 8, zFront - 12]) for (const s of [-1, 1]) {
    const tx = s * 4.5;
    f.box(5, 0.3, 2.4, wood, tx, 3, tz);
    for (const lx of [-2.2, 2.2]) f.box(0.25, 3, 0.25, wood, tx + lx, 0, tz);
    f.box(5.2, 0.05, 2.6, plaster, tx, 3.3, tz);
    for (let j = 0; j < 5; j++) f.cyl(0.18, 0.22, 0.5, gilt, tx - 1.8 + j * 0.9, 3.35, tz - 0.5, 8);
    f.box(1.6, 0.12, 0.25, steel, tx - 0.8, 3.35, tz + 0.5);
    f.box(0.25, 0.12, 1.2, steel, tx + 1.2, 3.35, tz + 0.4);
    f.solid(tx, tz, 5, 2.4, 0, 4);
  }
  const people: Seat[] = [
    { x: 3, y: 0.15, z: units[0] + 8, ry: -Math.PI / 2, standing: true, suit: '#ece6d6', sex: 'man' },
  ];
  const spots: [number, number, number, 'man' | 'woman'][] = [[-1.5, units[0] + 6, Math.PI / 2, 'woman'], [-0.5, units[0] + 10, Math.PI / 2, 'man'], [1.5, units[1] + 4, -Math.PI / 2, 'man'],
    [-2, units[1] + 9, Math.PI / 2, 'woman'], [0, zBack + 12, Math.PI, 'man'], [1.2, zBack + 13, Math.PI, 'woman']];
  for (const [x, z, ry, sex] of spots) people.push({ x, y: 0.15, z, ry, standing: true, sex });
  f.add(ridersMesh(people, 411, INDOOR_LOD), true);
}
