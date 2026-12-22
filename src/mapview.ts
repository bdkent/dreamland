import { AIRSHIP, BLOCKS, CHUTES, LAGOON, PIER, TOWER } from './siteplan';
import { MINIRAIL } from './models/minirail';
import type { Player } from './player';
import aerialUrl from './map/aerial.webp';

// The park plan, drawn twice: the small corner minimap (click to jump) and a
// full-screen map (M, or the Map button) where hovering a place tells you
// about it and clicking takes you there. North is up; +z runs down the page.
// The picture behind both is the model itself seen from straight above, made by
// tools/map-aerial.cjs: run `npm run map` after moving or rebuilding buildings.

export const MAP = { x0: -320, x1: 460, z0: -80, z1: 1440 };

interface Place {
  name: string;
  note: string;
  x: number; z: number; w: number; d: number;
}

const CONF = {
  measured: 'Size from period sources',
  described: 'Position described in sources, size estimated',
  guess: 'Placement is a guess',
} as const;

const PLACES: Place[] = [
  ...BLOCKS.map((b) => ({
    name: b.name, note: `${b.note} <small>${CONF[b.confidence]}</small>`,
    x: b.x, z: b.z, w: b.w, d: b.d,
  })),
  {
    name: 'Beacon Tower', note: `${TOWER.height} ft, modeled on the Giralda in Seville, outlined in tens of thousands of bulbs. Elevators ran to an observation deck; press E at its foot to ride up.`,
    x: TOWER.x, z: TOWER.z, w: 50, d: 50,
  },
  {
    name: 'The Lagoon', note: 'The lake at the heart of the park, ringed by a raised walkway with globe lamps. The Chutes boats splash down at its south end.',
    x: LAGOON.x, z: LAGOON.z, w: LAGOON.w, d: LAGOON.d,
  },
  {
    name: 'Shoot-the-Chutes', note: 'Twin slides from a tower on the beach. Boats were hauled up, then shot down into the lagoon. The top deck is walkable; press R there to ride a boat down.',
    x: 0, z: (CHUTES.z0 + CHUTES.z1 + 35) / 2, w: 64, d: CHUTES.z1 + 35 - CHUTES.z0,
  },
  {
    name: 'The Air Ships', note: "Maxim's captive flying machines: cars hung from turning booms swing out about 70 ft over the park. Walk up to the station and press R to ride.",
    x: AIRSHIP.x, z: AIRSHIP.z, w: 56, d: 56,
  },
  {
    name: 'Miniature Railway', note: 'A live-steam miniature train on a loop down the east walk. Board at the station by the water column (press R).',
    x: (MINIRAIL.xEast + MINIRAIL.xWest) / 2, z: (MINIRAIL.z0 + MINIRAIL.z1) / 2, w: MINIRAIL.xEast - MINIRAIL.xWest + 4, d: MINIRAIL.z1 - MINIRAIL.z0 + 16,
  },
  {
    name: 'Palm Garden', note: 'A café of small round tables and bentwood chairs among palms in tubs, between the east walk and the Air Ships.',
    x: 47, z: 366, w: 34, d: 60,
  },
  {
    name: 'Dreamland Pier', note: 'The long steamboat pier, with the restaurant and ballroom built out over the sea.',
    x: PIER.x, z: (PIER.rampZ0 + PIER.z1) / 2, w: PIER.w, d: PIER.z1 - PIER.rampZ0,
  },
];

function placeAt(x: number, z: number): Place | null {
  // Buildings before the larger areas they sit beside, smallest first
  let best: Place | null = null;
  for (const p of PLACES) {
    if (Math.abs(x - p.x) <= p.w / 2 && Math.abs(z - p.z) <= p.d / 2 && (!best || p.w * p.d < best.w * best.d)) best = p;
  }
  return best;
}

const aerial = new Image();
aerial.src = aerialUrl;

/** The aerial view at the size a map needs it, scaled once rather than every frame. */
function scaledAerial() {
  let copy: HTMLCanvasElement | null = null;
  return (w: number, h: number) => {
    if (!aerial.complete || !aerial.naturalWidth) return null;
    w = Math.max(1, Math.round(w));
    h = Math.max(1, Math.round(h));
    if (copy && copy.width === w && copy.height === h) return copy;
    copy = document.createElement('canvas');
    copy.width = w;
    copy.height = h;
    const c = copy.getContext('2d')!;
    c.imageSmoothingQuality = 'high';
    c.drawImage(aerial, 0, 0, w, h);
    return copy;
  };
}

/** A place name over the aerial view: wrapped to its building, and turned to run along the long narrow ones. */
function drawLabel(ctx: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, h: number, size: number) {
  const turned = w < size * 5 && h > w * 2;
  if (turned) [w, h] = [h, w];
  const lines: string[] = [];
  for (const word of name.split(' ')) {
    const last = lines[lines.length - 1];
    if (last && ctx.measureText(`${last} ${word}`).width <= w) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  // No room: hovering still names it
  if (widest > w * 1.3 || lines.length * size > h * 1.3) return;
  ctx.save();
  ctx.translate(x, y);
  if (turned) ctx.rotate(-Math.PI / 2);
  lines.forEach((l, i) => {
    const ly = (i - (lines.length - 1) / 2) * size * 1.1;
    ctx.strokeText(l, 0, ly);
    ctx.fillText(l, 0, ly);
  });
  ctx.restore();
}

function drawPlan(ctx: CanvasRenderingContext2D, W: number, H: number, player: Player, picture: ReturnType<typeof scaledAerial>, ratio: number, big: boolean, hover: Place | null) {
  const s = Math.min(W / (MAP.x1 - MAP.x0), H / (MAP.z1 - MAP.z0));
  const ox = (W - (MAP.x1 - MAP.x0) * s) / 2, oz = (H - (MAP.z1 - MAP.z0) * s) / 2;
  const px = (x: number) => ox + (x - MAP.x0) * s;
  const pz = (z: number) => oz + (z - MAP.z0) * s;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(25,22,18,0.75)';
  ctx.fillRect(0, 0, W, H);
  const pic = picture((MAP.x1 - MAP.x0) * s, (MAP.z1 - MAP.z0) * s);
  if (pic) ctx.drawImage(pic, ox, oz);
  if (hover) {
    const x = px(hover.x - hover.w / 2), z = pz(hover.z - hover.d / 2);
    ctx.fillStyle = 'rgba(255,211,106,0.25)';
    ctx.fillRect(x, z, hover.w * s, hover.d * s);
    ctx.strokeStyle = '#ffd36a';
    ctx.lineWidth = 2 * ratio;
    ctx.strokeRect(x, z, hover.w * s, hover.d * s);
  }
  if (big) {
    const size = Math.max(11 * ratio, Math.round(s * 15));
    ctx.font = `bold ${size}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.3;
    ctx.strokeStyle = 'rgba(20,16,12,0.85)';
    ctx.fillStyle = '#fff4d8';
    const wide = (MAP.x1 - MAP.x0) * s;
    drawLabel(ctx, 'SURF AVENUE', px(-190), pz(-35), wide, size * 2, size);
    drawLabel(ctx, 'ATLANTIC OCEAN', px(285), pz(1380), wide, size * 2, size);
    for (const p of PLACES) drawLabel(ctx, p.name, px(p.x), pz(p.z), p.w * s, p.d * s, size);
  }
  // Player arrow
  const r = (big ? 11 : 6) * ratio;
  ctx.save();
  ctx.translate(px(player.pos.x), pz(player.pos.z));
  ctx.rotate(-player.yaw);
  ctx.fillStyle = '#ff4d3d';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = (big ? 2 : 1.2) * ratio;
  ctx.beginPath();
  ctx.moveTo(0, -r); ctx.lineTo(r * 0.7, r * 0.7); ctx.lineTo(-r * 0.7, r * 0.7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** Canvas pixel → park feet, matching drawPlan's fit and centering. */
function toWorld(canvas: HTMLCanvasElement, e: PointerEvent | MouseEvent) {
  const r = canvas.getBoundingClientRect();
  const W = canvas.width, H = canvas.height;
  const s = Math.min(W / (MAP.x1 - MAP.x0), H / (MAP.z1 - MAP.z0));
  const ox = (W - (MAP.x1 - MAP.x0) * s) / 2, oz = (H - (MAP.z1 - MAP.z0) * s) / 2;
  const cx = ((e.clientX - r.left) / r.width) * W, cy = ((e.clientY - r.top) / r.height) * H;
  return { x: (cx - ox) / s + MAP.x0, z: (cy - oz) / s + MAP.z0 };
}

export function createMaps(player: Player, say: (t: string) => void, onOpen: () => void) {
  const mini = document.getElementById('minimap') as HTMLCanvasElement;
  const mctx = mini.getContext('2d')!;
  const miniPicture = scaledAerial(), bigPicture = scaledAerial();
  let ratio = 1;
  const sizeMini = () => {
    ratio = Math.min(devicePixelRatio, 2);
    mini.width = Math.max(1, Math.round(mini.clientWidth * ratio));
    mini.height = Math.max(1, Math.round(mini.clientHeight * ratio));
  };
  sizeMini();
  addEventListener('resize', sizeMini);

  const go = (x: number, z: number, place: Place | null) => {
    if (!player.jumpTo(x, z)) { say('No room to stand there'); return false; }
    if (place) {
      // Face the place you asked for
      player.yaw = Math.atan2(-(place.x - player.pos.x), -(place.z - player.pos.z));
      player.pitch = 0.05;
    }
    say(place ? place.name : 'Jumped on the map');
    return true;
  };

  // Keep clicks on the maps from reaching the 3D view (pointer lock, tap-to-walk)
  const shield = (el: HTMLElement) => {
    for (const ev of ['click', 'dblclick', 'mousedown', 'mouseup', 'pointerup', 'touchstart', 'touchend']) {
      el.addEventListener(ev, (e) => e.stopPropagation());
    }
  };

  mini.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const { x, z } = toWorld(mini, e);
    go(x, z, null);
  });
  shield(mini);

  // --- Full-screen map ---
  const wrap = document.createElement('div');
  wrap.id = 'bigmap';
  wrap.className = 'hidden';
  wrap.innerHTML = `
    <canvas></canvas>
    <div class="bm-side">
      <div class="bm-head"><strong>Dreamland, c. 1907</strong><button class="bm-close" aria-label="Close map">✕</button></div>
      <div class="bm-info"><p>Hover over a place to learn about it, then click to go there. Click anywhere else to jump to that spot.</p></div>
      <button class="bm-go hidden">Go here</button>
    </div>`;
  document.body.appendChild(wrap);
  shield(wrap);
  const big = wrap.querySelector('canvas')!;
  const bctx = big.getContext('2d')!;
  const infoEl = wrap.querySelector('.bm-info')!;
  const goBtn = wrap.querySelector('.bm-go') as HTMLButtonElement;
  const intro = infoEl.innerHTML;
  let hover: Place | null = null;
  let selected: Place | null = null;

  const sizeBig = () => {
    const r = big.getBoundingClientRect();
    big.width = Math.max(1, Math.round(r.width * ratio));
    big.height = Math.max(1, Math.round(r.height * ratio));
  };
  const showPlace = (p: Place | null) => {
    infoEl.innerHTML = p ? `<h3>${p.name}</h3><p>${p.note}</p>` : intro;
    goBtn.classList.toggle('hidden', !p);
  };
  const isOpen = () => !wrap.classList.contains('hidden');
  const drawBig = () => drawPlan(bctx, big.width, big.height, player, bigPicture, ratio, true, selected ?? hover);
  const open = () => {
    onOpen();
    wrap.classList.remove('hidden');
    sizeBig();
    selected = hover = null;
    showPlace(null);
    drawBig();
  };
  const close = () => wrap.classList.add('hidden');
  const toggle = () => (isOpen() ? close() : open());

  big.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const { x, z } = toWorld(big, e);
    const p = placeAt(x, z);
    if (p !== hover) { hover = p; showPlace(p); drawBig(); }
  });
  big.addEventListener('pointerleave', (e) => {
    if (e.pointerType === 'mouse' && !selected) { hover = null; showPlace(null); }
  });
  big.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const { x, z } = toWorld(big, e);
    const p = placeAt(x, z);
    // Touch has no hover: the first tap shows the place, a second tap goes.
    if (e.pointerType !== 'mouse' && p && p !== selected) {
      selected = hover = p;
      showPlace(p);
      drawBig();
      return;
    }
    if (go(p ? p.x : x, p ? p.z : z, p)) close();
  });
  goBtn.addEventListener('click', () => {
    const p = selected ?? hover;
    if (p && go(p.x, p.z, p)) close();
  });
  wrap.querySelector('.bm-close')!.addEventListener('click', close);
  addEventListener('resize', () => { if (isOpen()) { sizeBig(); drawBig(); } });
  document.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    if (e.code === 'KeyM') toggle();
    if (e.code === 'Escape' && isOpen()) close();
  });

  // Toolbar button
  const btn = document.createElement('button');
  btn.id = 'map-btn';
  btn.textContent = 'Map';
  btn.addEventListener('click', (e) => { e.stopPropagation(); toggle(); });
  document.getElementById('toolbar')?.insertBefore(btn, document.getElementById('viewpoints'));

  return {
    isOpen,
    draw() {
      drawPlan(mctx, mini.width, mini.height, player, miniPicture, ratio, false, null);
      if (isOpen()) drawBig();
    },
  };
}
