import * as THREE from 'three';

// A burning-building effect built from billboard sprites: tongues of flame that
// lick upward and flicker, glowing embers, and smoke that rises, spreads and
// thins. Everything sits in one group marked dynamic so the static batcher
// leaves it alone; call update(dt) every frame.

let flameTex: THREE.Texture | null = null;
let smokeTex: THREE.Texture | null = null;

function tex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** A tongue of flame: hot white-yellow at the root, orange, then red fading out at the tip. */
function flameTexture() {
  return (flameTex ??= tex(64, 128, (g) => {
    for (let y = 0; y < 128; y++) {
      const t = y / 128; // canvas top is the sprite top: 0 at the tip, 1 at the root
      const half = 30 * Math.pow(t, 0.7) * (0.75 + 0.25 * Math.sin(t * 9));
      const grad = g.createLinearGradient(32 - half, 0, 32 + half, 0);
      const core = t > 0.55 ? `rgba(255,${200 + 55 * t | 0},${120 * t | 0},` : `rgba(255,${90 + 160 * t | 0},20,`;
      const a = Math.min(1, t * 1.6) * (t > 0.92 ? (1 - t) / 0.08 : 1);
      grad.addColorStop(0, core + '0)');
      grad.addColorStop(0.5, core + a + ')');
      grad.addColorStop(1, core + '0)');
      g.fillStyle = grad;
      g.fillRect(0, y, 64, 1);
    }
  }));
}

function smokeTexture() {
  return (smokeTex ??= tex(64, 64, (g) => {
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    grad.addColorStop(0, 'rgba(96,88,82,0.8)');
    grad.addColorStop(0.5, 'rgba(110,102,96,0.35)');
    grad.addColorStop(1, 'rgba(120,112,104,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }));
}

export interface FireSource {
  /** Point where the flames start (local to the group's parent). */
  x: number; y: number; z: number;
  /** Spread across x and z, and flame height. */
  sx: number; sz: number; h: number;
}

export function makeFire(sources: FireSource[], density = 1) {
  const group = new THREE.Group();
  group.userData.dynamic = true;
  group.userData.noAO = true; // keep the sprites out of the ambient-occlusion normal pass
  // the body of each tongue is drawn normally so it reads against a bright sky;
  // a smaller additive core on top gives the white-hot glow and feeds the bloom
  const bodyMat = new THREE.SpriteMaterial({ map: flameTexture(), depthWrite: false, transparent: true, color: '#ff8a3a' });
  const coreMat = new THREE.SpriteMaterial({ map: flameTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, color: '#ffd27a', opacity: 0.8 });
  const smokeMat = new THREE.SpriteMaterial({ map: smokeTexture(), depthWrite: false, transparent: true });
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  type Tongue = { s: THREE.Sprite; bx: number; by: number; bz: number; h: number; w: number; ph: number; sp: number };
  type Puff = { s: THREE.Sprite; bx: number; by: number; bz: number; h: number; t: number; life: number; drift: number; m: THREE.SpriteMaterial };
  const tongues: Tongue[] = [];
  const puffs: Puff[] = [];
  for (const src of sources) {
    const n = Math.max(3, Math.round(((src.sx + src.sz) / 3) * density));
    for (let i = 0; i < n; i++) {
      const bx = src.x + (rnd() - 0.5) * src.sx, bz = src.z + (rnd() - 0.5) * src.sz;
      const h = src.h * (0.6 + rnd() * 0.7);
      for (const core of [false, true]) {
        const s = new THREE.Sprite(core ? coreMat : bodyMat);
        s.center.set(0.5, 0.06); // grow up from the root
        const t: Tongue = { s, bx, by: src.y - 0.3, bz: bz + (core ? 0.15 : 0), h: core ? h * 0.55 : h, w: 0, ph: rnd() * 100, sp: 5 + rnd() * 6 };
        t.w = t.h * (core ? 0.5 : 0.8);
        tongues.push(t);
        group.add(s);
      }
    }
    const np = Math.max(3, Math.round(n * 1.1));
    for (let i = 0; i < np; i++) {
      const m = smokeMat.clone();
      const s = new THREE.Sprite(m);
      const p: Puff = { s, m, bx: src.x + (rnd() - 0.5) * src.sx, by: src.y + src.h * 0.5, bz: src.z + (rnd() - 0.5) * src.sz, h: src.h, t: rnd() * 8, life: 6 + rnd() * 4, drift: 0.5 + rnd() };
      puffs.push(p);
      group.add(s);
    }
  }
  let time = 0;
  const update = (dt: number) => {
    time += dt;
    for (const t of tongues) {
      const f = Math.sin(time * t.sp + t.ph) * 0.5 + Math.sin(time * t.sp * 2.3 + t.ph * 1.7) * 0.3;
      const h = t.h * (0.85 + 0.25 * f);
      t.s.scale.set(t.w * (1 - 0.15 * f), h, 1);
      t.s.position.set(t.bx + Math.sin(time * 3 + t.ph) * 0.3, t.by, t.bz + Math.cos(time * 2.6 + t.ph) * 0.3);
    }
    for (const p of puffs) {
      p.t += dt;
      if (p.t > p.life) p.t -= p.life;
      const k = p.t / p.life;
      const size = p.h * (0.5 + k * 1.6);
      p.s.scale.set(size, size, 1);
      p.s.position.set(p.bx + k * 12 * p.drift, p.by + k * p.h * 3, p.bz + k * 4 * p.drift);
      p.m.opacity = 0.45 * Math.sin(Math.min(1, k * 1.6) * Math.PI * 0.5 + (k > 0.6 ? 0 : 0)) * (1 - k);
    }
  };
  update(0);
  return { group, update };
}
