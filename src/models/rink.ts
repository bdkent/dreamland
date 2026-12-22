import * as THREE from 'three';
import { INDOOR_LOD, keepOut, ridersMesh, Seat } from '../look/crowd';
import { rng } from './carving';
import { Frame } from './frame';
import { glow, lit, parts } from './interior';
import { cloth } from './playhouse';

// Inside the roller-skating rink. Only its name is recorded; this is a rink of
// the kind the 1900s built by the hundred: a maple floor going round, a rail, a
// promenade with benches, a band on a stand, and flags under an arched roof.

/** w x d inside, walls h tall under a vault that rises `rise` more; the door in the +z wall. */
export function rink(f: Frame, w: number, d: number, h: number, rise: number, door: { w: number; h: number }) {
  const hw = w / 2, hd = d / 2, r = rng(1907);
  const cream = lit('#e6dcc2', 0.32), green = lit('#4f6f5e', 0.28), wood = lit('#5d3a22', 0.26), gold = lit('#c89a43', 0.4, { metalness: 0.4, roughness: 0.4 }), red = lit('#a4392e', 0.34), iron = lit('#5a5f60', 0.24, { metalness: 0.5, roughness: 0.5 });
  // walls, wainscot and lamplit windows
  f.box(w, 0.2, d, lit('#7a6148', 0.26), 0, 0, 0);
  for (const s of [-1, 1]) {
    f.box(0.3, h, d, cream, s * hw, 0, 0); f.box(0.5, 4, d, green, s * hw, 0, 0); f.box(0.7, 0.3, d, gold, s * hw, 4, 0);
    f.solid(s * hw, 0, 1, d, 0, h);
    const pw = (w - door.w) / 2;
    f.box(pw, h, 0.3, cream, s * (door.w / 2 + pw / 2), 0, hd); f.box(pw, 4, 0.5, green, s * (door.w / 2 + pw / 2), 0, hd); f.solid(s * (door.w / 2 + pw / 2), hd, pw, 1, 0, h);
    for (let z = -hd + 9; z < hd - 4; z += 14) { f.box(0.3, 11, 6.4, wood, s * (hw - 0.2), 7, z); for (const k of [-1, 1]) f.box(0.34, 10.2, 2.8, lit('#bcd0d6', 0.5), s * (hw - 0.24), 7.4, z + k * 1.5); }
  }
  f.box(door.w, h - door.h, 0.3, cream, 0, door.h, hd);
  f.box(w, h, 0.3, cream, 0, 0, -hd); f.box(w, 4, 0.5, green, 0, 0, -hd); f.box(w, 0.3, 0.7, gold, 0, 4, -hd); f.solid(0, -hd, w, 1, 0, h);
  // the arched roof: boards, iron trusses, and the gable ends
  const vault = new THREE.CylinderGeometry(hw, hw, d, 36, 1, true, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, rise / hw, 1);
  f.mesh(vault, lit('#cdbb95', 0.26, { side: THREE.BackSide }), 0, h, 0);
  for (const s of [-1, 1]) f.mesh(new THREE.CircleGeometry(hw, 36, 0, Math.PI).scale(1, rise / hw, 1), cream, 0, h, s * (hd - 0.1), s > 0 ? Math.PI : 0);
  for (let z = -hd + 10; z < hd - 4; z += 14) {
    f.mesh(new THREE.TorusGeometry(hw - 0.6, 0.32, 5, 36, Math.PI).scale(1, rise / hw, 1), iron, 0, h, z);
    f.box(w - 1, 0.22, 0.22, iron, 0, h - 0.4, z);
    for (let k = -4; k <= 4; k++) { const x = (k / 5) * hw, y = Math.sqrt(1 - (k / 5) ** 2) * rise; f.box(0.16, y, 0.16, iron, x, h - 0.4, z); }
  }
  // strings of flags from the middle to the walls, and lamps
  const flags = parts(), fc = [red, lit('#e9dfc4', 0.42), lit('#33507e', 0.34)];
  for (let q = 0; q < 10; q++) {
    const a = (q / 10) * Math.PI * 2, n = 16, ex = Math.cos(a) * (hw - 3), ez = Math.sin(a) * (hd - 3);
    for (let k = 1; k < n; k++) { const u = k / n; flags.add(new THREE.ConeGeometry(0.62, 1.5, 3, 1).scale(1, 1, 0.12).rotateX(Math.PI).rotateY(-a), fc[(k + q) % 3], ex * u, h + 6 - 6 * u - Math.sin(u * Math.PI) * 4.2, ez * u); }
  }
  const fg = new THREE.Group(); fg.userData.dynamic = true; flags.into(fg); f.add(fg, true);
  for (const x of [-38, -13, 13, 38]) for (const z of [-20, 16]) { f.cyl(0.06, 0.06, 8, iron, x, h - 7, z, 5); f.cyl(0.4, 1.9, 0.9, green, x, h - 7.4, z, 16); f.sphere(0.8, glow(), x, h - 7.7, z, 12); }

  // the floor: maple strips running round, with a rail about it
  const A = 22, R = 34, zc = -3; // half the straight, and the radius of the ends
  const oval = (rr: number) => { const s = new THREE.Shape(); s.moveTo(-A, -rr); s.lineTo(A, -rr); s.absarc(A, 0, rr, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-A, rr); s.absarc(-A, 0, rr, Math.PI / 2, Math.PI * 1.5, false); return s; };
  const maple = cloth(1024, 640, (g) => {
    g.fillStyle = '#c99a5c'; g.fillRect(0, 0, 1024, 640);
    const px = 1024 / ((A + R) * 2), run = (rr: number) => { g.beginPath(); g.moveTo(512 - A * px, 320 - rr * px); g.lineTo(512 + A * px, 320 - rr * px); g.arc(512 + A * px, 320, rr * px, -Math.PI / 2, Math.PI / 2); g.lineTo(512 - A * px, 320 + rr * px); g.arc(512 - A * px, 320, rr * px, Math.PI / 2, Math.PI * 1.5); };
    for (let rr = 0.6; rr < R; rr += 0.55) { g.strokeStyle = ['rgba(120,74,30,.35)', 'rgba(255,226,170,.25)', 'rgba(90,54,22,.25)'][Math.floor(r() * 3)]; g.lineWidth = 2 + r() * 3; run(rr); g.stroke(); }
    g.strokeStyle = 'rgba(255,248,230,.5)'; g.lineWidth = 2; for (const rr of [14, 24]) { run(rr); g.stroke(); }
  }, 0.26, { roughness: 0.32 });
  const fl = new THREE.ShapeGeometry(oval(R), 24), uv = fl.attributes.uv, fp = fl.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, fp.getX(i) / ((A + R) * 2) + 0.5, fp.getY(i) / ((A + R) * 1.25) + 0.5);
  f.mesh(fl.rotateX(-Math.PI / 2), maple, 0, 0.3, zc);
  const rim = (rr: number, step: number, each: (x: number, z: number, a: number, i: number) => void) => {
    const len = 4 * A + 2 * Math.PI * rr, n = Math.round(len / step);
    for (let i = 0; i < n; i++) { const [x, z, a] = along((i / n) * len, rr); each(x, z, a, i); }
  };
  /** A place on the oval, s ft round it (clockwise from the front left), and the heading there. */
  function along(s: number, rr: number): [number, number, number] {
    const len = 4 * A + 2 * Math.PI * rr, q = ((s % len) + len) % len, arc = Math.PI * rr;
    if (q < 2 * A) return [-A + q, zc + rr, Math.PI / 2];
    if (q < 2 * A + arc) { const a = (q - 2 * A) / rr; return [A + Math.sin(a) * rr, zc + Math.cos(a) * rr, Math.PI / 2 + a]; }
    if (q < 4 * A + arc) return [A - (q - 2 * A - arc), zc - rr, -Math.PI / 2];
    const a = (q - 4 * A - arc) / rr; return [-A - Math.sin(a) * rr, zc - Math.cos(a) * rr, -Math.PI / 2 + a];
  }
  const c0 = f.w(-A - R, 0, zc - R), c1 = f.w(A + R, 0, zc + R + 2);
  keepOut.push([Math.min(c0.x, c1.x), Math.max(c0.x, c1.x), Math.min(c0.z, c1.z), Math.max(c0.z, c1.z)]);
  const gate = 5; // a gap in the rail opposite the door
  rim(R + 0.5, 3, (x, z, a) => {
    if (Math.abs(x) < gate && z > 0) return;
    f.cyl(0.12, 0.14, 3.4, wood, x, 0.2, z, 7);
    f.box(0.26, 0.2, 3.2, wood, x, 3.5, z, a); f.box(0.12, 0.12, 3.2, wood, x, 2, z, a);
    f.solid(x, z, Math.abs(Math.cos(a)) * 1 + Math.abs(Math.sin(a)) * 3.2, Math.abs(Math.sin(a)) * 1 + Math.abs(Math.cos(a)) * 3.2, 0, 6);
  });

  // the bandstand in the middle, with its players
  const bs = 7;
  f.cyl(bs, bs + 0.4, 2.4, green, 0, 0.3, zc, 8); f.cyl(bs + 0.3, bs + 0.3, 0.3, gold, 0, 2.7, zc, 8);
  for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * Math.PI * 2; f.cyl(0.16, 0.2, 9, cream, Math.sin(a) * (bs - 0.5), 3, zc + Math.cos(a) * (bs - 0.5), 8); }
  f.mesh(new THREE.ConeGeometry(bs + 1.6, 3.6, 8), red, 0, 13.8, zc); f.sphere(0.5, gold, 0, 15.9, zc, 10); f.cyl(bs + 1.5, bs + 1.5, 0.5, gold, 0, 11.7, zc, 8); f.sphere(0.6, glow(), 0, 10.6, zc, 10);
  f.solid(0, zc, bs * 2, bs * 2, 0, 16);
  const band: Seat[] = Array.from({ length: 9 }, (_, k) => { const a = (k / 9) * Math.PI * 2; return { x: Math.sin(a) * 4.4, y: 4.2, z: zc + Math.cos(a) * 4.4, ry: a, suit: '#7a2424', sex: 'man' }; });
  band.push({ x: 0, y: 3, z: zc, ry: 0, standing: true, suit: '#24222a', sex: 'man' });
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2, sx = Math.sin(a), cz = Math.cos(a);
    f.box(1.5, 1.2, 1.3, wood, sx * 4.4, 3, zc + cz * 4.4, a);
    if (k % 3 === 0) { f.mesh(new THREE.TorusGeometry(0.6, 0.17, 7, 18), gold, sx * 5.4, 5.9, zc + cz * 5.4, a); f.mesh(new THREE.ConeGeometry(0.62, 1.1, 14, 1, true).rotateX(Math.PI), lit('#c89a43', 0.4, { metalness: 0.4, roughness: 0.4, side: THREE.DoubleSide }), sx * 5.2 + cz * 0.5, 7, zc + cz * 5.2 - sx * 0.5); }
    else if (k % 3 === 1) f.mesh(new THREE.CylinderGeometry(0.05, 0.28, 1.9, 10).rotateX(1.2), gold, sx * 5.7, 5.9, zc + cz * 5.7, a);
    else f.mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.7, 18).rotateX(Math.PI / 2), cream, sx * 5.5, 5, zc + cz * 5.5, a);
  }

  // benches and onlookers round the promenade; a skate counter by the door
  const sitting: Seat[] = [];
  for (const [bx, bz, ry] of [[-50, 41, Math.PI], [-36, 41, Math.PI], [-22, 41, Math.PI], [50, 41, Math.PI], [-45, -45, 0], [-28, -45, 0], [-10, -45, 0], [10, -45, 0], [28, -45, 0], [45, -45, 0], [-63, -26, Math.PI / 2], [-63, 22, Math.PI / 2], [63, -26, -Math.PI / 2], [63, 14, -Math.PI / 2]]) {
    const cs = Math.cos(ry), sn = Math.sin(ry);
    f.box(9, 0.25, 1.5, wood, bx, 1.5, bz, ry); f.box(9, 1.5, 0.2, wood, bx - sn * 0.75, 1.9, bz - cs * 0.75, ry);
    for (const k of [-4, 0, 4]) f.box(0.25, 1.4, 1.4, iron, bx + k * cs, 0.1, bz - k * sn, ry);
    f.solid(bx, bz, Math.abs(cs) * 9 + Math.abs(sn) * 1.8, Math.abs(sn) * 9 + Math.abs(cs) * 1.8, 0, 5);
    for (let k = -3.2; k <= 3.3; k += 2.1) if (r() < 0.55) sitting.push({ x: bx + k * cs, y: 1.75, z: bz - k * sn, ry });
  }
  f.box(14, 3.6, 1.8, wood, 27, 0.2, 40.5); f.box(14.6, 0.25, 2.4, gold, 27, 3.8, 40.5); f.solid(27, 41.6, 14.6, 4.6, 0, 8);
  f.box(14, 7.5, 0.6, wood, 27, 4.6, hd - 0.7); for (let q = 0; q < 3; q++) f.box(13.4, 0.2, 1.3, cream, 27, 5.4 + q * 2, hd - 1.4);
  const boots = parts(), leather = [lit('#4a2f20', 0.26), lit('#2a2422', 0.2)];
  for (let q = 0; q < 3; q++) for (let k = 0; k < 13; k++) { boots.box(0.34, 0.24, 0.95, leather[k % 2], 21 + k, 5.8 + q * 2, hd - 1.5); boots.box(0.32, 0.5, 0.4, leather[k % 2], 21 + k, 6 + q * 2, hd - 1.2); boots.box(0.4, 0.16, 0.8, iron, 21 + k, 5.6 + q * 2, hd - 1.5); }
  const bg = new THREE.Group(); bg.userData.dynamic = true; boots.into(bg); f.add(bg, true);
  const hire = cloth(512, 80, (g) => { g.fillStyle = '#7d2228'; g.fillRect(0, 0, 512, 80); g.fillStyle = '#f4e3b4'; g.font = 'bold 50px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SKATES FOR HIRE', 256, 42, 480); }, 0.6);
  f.mesh(new THREE.PlaneGeometry(12, 1.9), hire, 27, 13.4, hd - 0.4, Math.PI);
  sitting.push({ x: 25, y: 0.2, z: 42.3, ry: Math.PI, standing: true, suit: '#3a4a44' }, { x: 24.4, y: 0.2, z: 38.4, ry: 0, standing: true }, { x: 30, y: 0.2, z: 38.2, ry: 0.3, standing: true });
  f.add(ridersMesh([...band, ...sitting], 1907, INDOOR_LOD), true);

  // the skaters, in ones, twos and threes, all going the same way round
  const wheels = lit('#3a3634', 0.2);
  const parties = Array.from({ length: 13 }, (_, i) => {
    const n = i % 4 === 0 ? 1 : i % 5 === 0 ? 3 : 2, rr = 13 + (i % 3) * 7.6 + r() * 3, g = new THREE.Group(), sk = parts();
    g.userData.dynamic = true;
    const seats: Seat[] = [];
    for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * 1.75; seats.push({ x, y: 0.32, z: 0, ry: 0, standing: true, sex: n === 2 ? (k ? 'woman' : 'man') : undefined }); for (const s of [-0.24, 0.24]) sk.box(0.26, 0.26, 0.95, wheels, x + s, 0.02, 0.1); }
    sk.into(g);
    g.add(ridersMesh(seats, 900 + i * 7, INDOOR_LOD));
    f.add(g, true);
    return { g, rr, s: (i / 13) * 300 + r() * 12, v: 9 + (i % 3) * 1.6 + r() * 1.5, ph: r() * 6 };
  });
  let t = 0;
  return (dt: number) => {
    t += dt;
    for (const p of parties) {
      p.s += p.v * dt;
      // each push carries them a little out, then in
      const [x, z, a] = along(p.s, p.rr), sway = Math.sin(t * 2.1 + p.ph);
      p.g.position.set(x + Math.cos(a) * sway * 0.35, 0.3, z - Math.sin(a) * sway * 0.35);
      p.g.rotation.set(0.07, a + Math.cos(t * 2.1 + p.ph) * 0.12, -sway * 0.05, 'YXZ');
    }
  };
}
