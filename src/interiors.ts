import * as THREE from 'three';
import { BuildCtx } from './kit';
import { BLOCKS } from './siteplan';
import { Frame } from './models/frame';
import { facingFor } from './models/common';
import { showCentre } from './models/eastside';

// What lies behind each attraction's doorway.
//
// Where photographs of an interior survive, the interior is modeled in that
// building's own file (the canal in Venice, the stage set in Switzerland, the
// ballroom, Lilliputia's streets, Bostock's arena, the pier dining room). Where
// none survive, the doorway gets a placard saying so, with what written
// accounts tell us and where that comes from. Walking up to one shows the full
// text in the info box. The research behind these is in docs/interiors.md.

export interface InteriorNote {
  /** Shown as the placard's heading, e.g. "Inside Creation". */
  title: string;
  /** The written description; empty when none has been found. */
  text: string;
  /** Where the description comes from. */
  source?: string;
  /** The interior is modeled anyway, as an interpretation of the written accounts. */
  interpreted?: boolean;
  /** Nothing is recorded but the name: what is built is a guess. */
  guess?: boolean;
  /** The italic line under the heading, where it isn't "No imaging of the inside remains". */
  lead?: string;
  /** Said in the info box only (keys to press here). */
  hint?: string;
}

export const INTERPRETED_LINE = 'What you see here is our interpretation of the written accounts.';
export const GUESS_LINE = 'What you see here is our guess.';
/** What to add to the text about how far to trust what is built. */
export const builtLine = (n: InteriorNote) => (n.interpreted ? ' ' + INTERPRETED_LINE : n.guess ? ' ' + GUESS_LINE : '');

const NOTES: Record<string, InteriorNote> = {
  'tower-base': {
    title: 'Under the Beacon Tower',
    lead: 'Photographed only from outside',
    text: 'The tower stood on open arches: the 1905 photographs look straight through from the lake to the cafe tables beyond, between pale piers under a vault lined with bulbs. Two elevators, and no stairs, carried visitors to the deck. Where the elevators opened is not recorded, so the gates here are a guess.',
    source: 'Detroit Publishing Co. photographs, 1905 (Library of Congress); J. Stanton, Coney Island History (westland.net)',
    hint: 'Press <b>E</b> (or <b>Lift</b>) to ride up.',
  },
  creation: {
    title: 'Inside Creation',
    text: 'Visitors sat in boats that glided round the inside of the domed hall along a canal of about 1,000 ft, past painted scenes running back through "sixty centuries". Then, under the dome, a lecturer told the six days of Genesis with light, thunder, an erupting volcano and at last Adam and Eve. A show ran every twenty minutes. The stage was "a circle of stages" on a wheel turned by electricity, each brought round in turn behind the huge proscenium arch.',
    source: 'Harper\'s Weekly, 8 July 1905; Smith\'s Magazine, Sept. 1905; J. Stanton, Coney Island History (westland.net); souvenir book p.54',
    interpreted: true,
  },
  hellgate: {
    title: 'The caverns of Hell Gate',
    interpreted: true,
    text: 'Boats circled down the whirlpool, "a spiral trough made of wood and iron", and slipped under its rim into caverns of red papier-mache with stalactites. Maxim Gorky saw Satan on a rock, demons dragging sinners into a pit (a girl admiring her new hat, a man drinking whiskey, a girl stealing from a purse), red paper flames and steam, a weary sermon, and an angel. The boats then shot back up into a fountain of spray.',
    source: 'Theodore Waters, Harper\'s Weekly, 8 July 1905; Maxim Gorky, The Independent, 1907; The Sun, 28 May 1905',
  },
  'end-of-world': {
    title: 'Inside The End of the World',
    text: 'Two halls of 1,200 seats each. On a rocky stage a chorus of a hundred sang; Gabriel blew the Trumpet of Doom; thunder, lightning and darkness fell, then fire and brimstone; skeletons rose from their graves; the good flew up to heaven and the wicked slid down chutes into a lake of red fire. The audience then moved to the second hall, Purgatory, for a finale of Jacob\'s Ladder with angels playing golden harps.',
    source: 'J. Stanton, Coney Island History (westland.net); Bowery Boys, "Coney Island\'s death and destruction amusements"',
    interpreted: true,
  },
  electricity: {
    title: 'Inside the Electricity Building',
    text: 'The park\'s own power plant, fitted out like a palace: dynamos enamelled white and gold, oil paintings of the age of Franklin and Morse in jewel-studded frames, tables laid with tools and oil cups, and an engineer in white gloves and a brass-buttoned duck jacket who explained the machinery. Visitors to Hell Gate walked out through it.',
    source: 'J. Stanton, Coney Island History (westland.net); Smith\'s Magazine, Sept. 1905',
    interpreted: true,
  },
  incubators: {
    title: 'Inside the Baby Incubators',
    text: 'A small hospital run by Dr. Martin Couney. Premature babies lay in glass-and-metal incubators warmed by filtered air blown over hot-water pipes, with blue ribbons for boys and pink for girls. Nurses and wet nurses cared for them while visitors filed past for 10 cents.',
    source: 'J. Stanton, Coney Island History (westland.net); Immerso, Coney Island (2002)',
  },
  pompeii: {
    title: 'Inside the Fall of Pompeii',
    text: 'Visitors sat facing E. C. Boyce\'s great painted panorama of Pompeii under Vesuvius. With scenic and mechanical effects the volcano erupted, raining lava, smoke, rocks and ash on the city, and the show ended in an electrical display. It cost $200,000.',
    source: 'J. Stanton, Coney Island History (westland.net)',
  },
  japanese: {
    title: 'Inside the Air Ship building',
    interpreted: true,
    text: 'Japanese staff served tea in the two-storey tea house. Behind it, in a hangar, hung Santos-Dumont\'s Airship No. 9: a 60 ft cigar-shaped balloon with a 35 ft gondola, driven by a three-horsepower petrol motor.',
    source: 'J. Stanton, Coney Island History (westland.net)',
  },
  flames: {
    title: 'Fighting the Flames',
    lead: 'One photograph of the inside survives',
    text: 'From stands for about 1,500, visitors looked down on a city square: houses, streets and a six-storey hotel in the foreground. The alarm sounded and the fire companies galloped in: four engines and hose wagons, an extension ladder truck, a water tower, an ambulance and the battalion chief\'s wagon. The fire drove the hotel\'s inmates up floor by floor; there was an explosion, the roof fell in, and the firemen brought them down by scaling ladders and nets. In 1906 the show was rebuilt as the San Francisco Earthquake. The street set here follows the 1905 photograph taken from the stands.',
    source: 'Smith\'s Magazine, Sept. 1905 (photograph); The History of Coney Island (1904)',
  },
  'boys-in-blue': { title: 'Inside Our Boys in Blue', text: 'A spectacle of army life, from the opening season of 1904. It showed the branches of the service at work: infantry, artillery and coastal defense. Here the infantry drills before its camp, a field gun fires, and a great coast gun rises over its parapet to answer enemy ships.', source: 'J. Stanton, Coney Island History (westland.net)', interpreted: true },
  'pikes-peak': { title: "Inside Pike's Peak Railway", text: 'A scenic railway of 1906. The train climbed up and round a great mountain, ran through caverns and over steep crags, and swung out over grades toward the sea and back. Below was a second attraction, the Whirlpool Rapids. The course of the line and the painted Rockies are ours.', source: 'J. Stanton, Coney Island History (westland.net)', interpreted: true, hint: 'Go through to the platform and press <b>R</b> (or <b>Ride</b>) to take the train.' },
  skating: { title: 'Inside the Roller Skating rink', text: 'A roller-skating rink, named on the 1907 atlas and mentioned in 1907. Nothing is recorded of the inside, so this is a rink of the common kind of those years: a maple floor, a rail, benches and a band.', source: 'Hyde atlas, 1907; J. Stanton, Coney Island History (westland.net)', guess: true },
  'baltimore-fire': { title: 'Inside Baltimore Fire', text: 'Only the name on the front is known. The great fire of February 1904 burned much of downtown Baltimore, and disasters were often staged as working models. This one shows the harbor and the city, with the fire spreading from block to block.', guess: true },
  illusions: { title: 'Inside Illusions', text: 'In 1904 the park advertised Ben Morris and his Wonderful Illusions, magic brought from Paris and London. Its star was Ariel, a hypnotized girl who floated about the stage and out over the audience. We can\'t be sure that this front, which says only ILLUSIONS, was his.', source: 'J. Stanton, Coney Island History (westland.net)', interpreted: true },
  mowgli: { title: 'Inside Mowgli the Missing Link', text: 'The Missing Link was "actually a giant orangutan". The jungle setting, the cage and the lecturer are ours.', source: 'J. Stanton, Coney Island History (westland.net)', interpreted: true },
  'pharaohs-daughter': { title: "On the Pharaoh's Daughter stage", text: "Roltair's Dramatic Illusion, as its front says. Pharaoh\'s daughter means to drown herself in the Nile as a sacrifice, and finds the baby Moses there. The c.1906 souvenir book shows the open stage on the front; how the scene was set is ours.", source: 'J. Stanton, Coney Island History (westland.net); souvenir book, p.72', interpreted: true },
  'ellis-orient': { title: "Inside Ellis' Orient", text: 'Its theatre played the Feast of Belshazzar and the Destruction of Babylon: guests, slaves with peacock-plume fans, dancers and guards in brazen armor; then lightning, and a glowing hand that wrote "Mene, Mene, Tekel, Upharsin" on the wall. Daniel read it, Darius broke in, and the palace fell.', source: 'J. Stanton, Coney Island History (westland.net); panorama from the Chutes, 1907 (Library of Congress); Staley\'s Views, 1908', interpreted: true },
  'st-anthony': { title: 'Inside Temptations of St. Anthony', text: 'A curtain was drawn back in a small room to show a large oil painting: the saint at prayer, and behind him, where he could not see her, a lightly draped woman. The ticket seller gave the lecture. When a crowd grew restless, the panel was changed for one with a brunette in place of the blonde. Our picture keeps her in a full gown.', source: 'J. Stanton, Coney Island History (westland.net); Detroit Publishing Co. photographs, c.1905', interpreted: true },
  'haunted-swing': {
    title: 'Inside the Haunted Swing',
    text: 'A popular illusion of the day. A party sat in a big swing hung in a furnished room. It barely moved: an attendant outside rocked the room itself, wider and wider, until it turned right over, and the riders felt they had gone head over heels. Chairs, tables, pictures, a baby carriage, an iron safe and a piano were fixed to the floor and walls. The front is named in the H. C. White stereograph of about 1904; what Dreamland\'s room looked like is not recorded.',
    source: 'US patent 508,227 (1893); R. W. Wood, Psychological Review, 1895',
    interpreted: true,
    hint: 'Go in and press <b>R</b> (or <b>Ride</b>) to take a seat.',
  },
};

/**
 * Doorway placards, in each block's local frame (see models/frame.ts): x along
 * the facade, y up, `back` = how far behind the front face (z = D/2) the
 * placard stands, w x h its size in feet.
 */
interface Door { block: string; note: string; x: number; y: number; back: number; w: number; h: number; /** turn about y (default: facing out of the front) */ ry?: number }

const showX = (i: number) => {
  const b = BLOCKS.find((k) => k.id === 'shows')!;
  // the row faces the walk, so its facade runs along the footprint's depth
  return -b.d / 2 + b.d * showCentre(i);
};

const DOORS: Door[] = [
  { block: 'hellgate', note: 'hellgate', x: -30 - 12.2, y: 7.5, back: 10, w: 9, h: 9.5, ry: Math.PI / 2 },
  { block: 'end-of-world', note: 'end-of-world', x: -152 * 0.16, y: 0.6, back: 5.9, w: 20, h: 18 },
  { block: 'end-of-world', note: 'end-of-world', x: 152 * 0.2, y: 0.6, back: 5.9, w: 15, h: 13 },
  { block: 'electricity', note: 'electricity', x: 0, y: 0.4, back: -0.12, w: 11, h: 11 },
  { block: 'japanese', note: 'japanese', x: 0, y: 0.6, back: 8.2, w: 13, h: 8 },
  { block: 'boys-in-blue', note: 'boys-in-blue', x: 0, y: 0.6, back: 5.0, w: 11, h: 12 },
  { block: 'pikes-peak', note: 'pikes-peak', x: 0, y: 0.6, back: 7.9, w: 16, h: 14 },
  { block: 'flames', note: 'flames', x: 0, y: 0.6, back: -1.4, w: 8, h: 10 },
  { block: 'skating', note: 'skating', x: 0, y: 0.4, back: -0.06, w: 8, h: 8.5 },
  { block: 'shows', note: 'baltimore-fire', x: showX(0) - 7, y: 0.6, back: 6.4, w: 8, h: 10 },
  { block: 'shows', note: 'illusions', x: showX(1), y: 0.6, back: 6.4, w: 12, h: 12 },
  { block: 'shows', note: 'pharaohs-daughter', x: showX(2), y: 0.6, back: 6.4, w: 12, h: 12 },
  { block: 'lilliputia', note: 'ellis-orient', x: BLOCKS.find((k) => k.id === 'lilliputia')!.d / 2 - 11, y: 0.6, back: 0, w: 11, h: 12 },
  { block: 'shows', note: 'mowgli', x: showX(3), y: 0.6, back: 6.4, w: 13, h: 13 },
  { block: 'japanese', note: 'st-anthony', x: 24, y: 0.6, back: 8.2, w: 12, h: 8 },
  { block: 'shows', note: 'haunted-swing', x: showX(4), y: 0.6, back: 6.4, w: 12, h: 8 },
];

/** Placards set straight in world space (doorways that aren't on a block's front). */
const WORLD_DOORS: { note: string; x: number; y: number; z: number; ry: number; w: number; h: number }[] = [
  // Creation's placard, beside its doorway in the east wall of the entrance passage
  { note: 'creation', x: 117.8, y: 1.5, z: 98.5, ry: -Math.PI / 2, w: 10, h: 11 },
  // on one of the piers inside the tower's open base, facing the lake
  { note: 'tower-base', x: 7.25, y: 8.4, z: 438.6, ry: 0, w: 5.2, h: 6 },
];

/** Where each placard stands, for the info box. */
export const PLACARDS: { x: number; y: number; z: number; yaw: number; note: InteriorNote }[] = [];

const FACE = '#efe3c2', GOLDEN = '#d8b25a';

function wrap(g: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const t = line ? line + ' ' + word : word;
    if (g.measureText(t).width > width && line) { lines.push(line); line = word; } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

function placardTexture(n: InteriorNote, aspect: number) {
  const W = 1024, H = Math.round(W / aspect);
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  // deep red cloth with a gilt border
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#3b1612'); grad.addColorStop(1, '#22100d');
  g.fillStyle = grad; g.fillRect(0, 0, W, H);
  g.strokeStyle = GOLDEN; g.lineWidth = 14; g.strokeRect(14, 14, W - 28, H - 28);
  g.lineWidth = 3; g.strokeRect(38, 38, W - 76, H - 76);
  const pad = 80, tw = W - pad * 2;
  g.textAlign = 'center'; g.textBaseline = 'top';
  // Fit the body: shrink the type until the whole placard fits
  const body = (n.text || 'No written description of the inside has been found either.') + builtLine(n);
  for (let size = 46; size >= 16; size -= 2) {
    const head = Math.round(size * 1.45), lead = size * 1.32;
    g.font = `bold ${head}px Georgia, serif`;
    const headLines = wrap(g, n.title.toUpperCase(), tw);
    g.font = `italic ${Math.round(size * 1.15)}px Georgia, serif`;
    const noneLines = wrap(g, n.lead ?? 'No imaging of the inside remains', tw);
    g.font = `${size}px Georgia, serif`;
    const bodyLines = wrap(g, body, tw);
    g.font = `italic ${Math.round(size * 0.72)}px Georgia, serif`;
    const srcLines = n.source ? wrap(g, 'Source: ' + n.source, tw) : [];
    const total = headLines.length * head * 1.15 + 16 + noneLines.length * size * 1.4 + 34 + bodyLines.length * lead + (srcLines.length ? 24 + srcLines.length * size * 0.95 : 0);
    if (total > H - pad * 1.6 && size > 16) continue;
    let y = (H - total) / 2;
    g.fillStyle = GOLDEN; g.font = `bold ${head}px Georgia, serif`;
    for (const l of headLines) { g.fillText(l, W / 2, y); y += head * 1.15; }
    y += 16;
    g.fillStyle = '#ffffff'; g.font = `italic ${Math.round(size * 1.15)}px Georgia, serif`;
    for (const l of noneLines) { g.fillText(l, W / 2, y); y += size * 1.4; }
    g.fillStyle = GOLDEN; g.fillRect(W / 2 - 90, y + 10, 180, 3); y += 34;
    g.fillStyle = FACE; g.font = `${size}px Georgia, serif`;
    for (const l of bodyLines) { g.fillText(l, W / 2, y); y += lead; }
    if (srcLines.length) {
      y += 24;
      g.fillStyle = '#c9b48a'; g.font = `italic ${Math.round(size * 0.72)}px Georgia, serif`;
      for (const l of srcLines) { g.fillText(l, W / 2, y); y += size * 0.95; }
    }
    break;
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function placard(n: InteriorNote, w: number, h: number) {
  const tex = placardTexture(n, w / h);
  // lit softly from within the doorway so it reads in the dark opening, day or night
  const face = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: '#ffffff', emissiveIntensity: 0.55, roughness: 0.9 });
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), face);
  m.position.set(0, h / 2, 0.08);
  g.add(m);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, h + 0.5, 0.12), new THREE.MeshStandardMaterial({ color: '#8a6a2a', metalness: 0.6, roughness: 0.4 }));
  frame.position.set(0, h / 2, 0);
  g.add(frame);
  g.userData.dynamic = true; // keep out of the static merge: it has its own texture
  return g;
}

/**
 * A reading stand set out in front of a doorway: a sloping board on a post,
 * low enough not to hide the doorway and clear of any arch, column or post.
 */
function lectern(n: InteriorNote) {
  const w = 5.8, h = 3.8, tilt = 0.6;
  const g = new THREE.Group();
  const brass = new THREE.MeshStandardMaterial({ color: '#8a6a2a', metalness: 0.6, roughness: 0.4 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 2.9, 8), brass);
  post.position.y = 1.45;
  g.add(post);
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 0.25, 12), brass);
  foot.position.y = 0.12;
  g.add(foot);
  const board = placard(n, w, h);
  board.children.forEach((c) => (c.position.y -= h / 2)); // pivot at the board's middle
  board.position.set(0, 2.75 + (h / 2) * Math.cos(tilt), (h / 2) * Math.sin(tilt) * -1 + 0.4);
  board.rotation.x = -tilt;
  g.add(board);
  g.userData.dynamic = true;
  return g;
}

/** Put a placard in every doorway that has no surviving imaging. */
export function buildPlacards(ctx: BuildCtx) {
  for (const d of DOORS) {
    const b = BLOCKS.find((k) => k.id === d.block);
    const n = NOTES[d.note];
    if (!b || !n) continue;
    const f = Frame.forBlock(ctx, b, d.block === 'creation' ? 'north' : facingFor(b));
    // A plaque on a wall (ry given) or a reading stand out in front of the doorway
    const onWall = d.ry !== undefined;
    const p = onWall ? placard(n, d.w, d.h) : lectern(n);
    const z = onWall ? f.D / 2 - d.back : f.D / 2 + 5;
    // stands go beside the doorway, not in its path
    const x = onWall ? d.x : d.x + d.w * 0.55 + 1;
    p.position.set(x, onWall ? d.y : 0, z);
    p.rotation.y = d.ry ?? 0;
    f.add(p, true);
    if (!onWall) f.solid(x, z, 1.6, 1.6, 0, 4);
    ctx.root.add(f.g);
    const nx = Math.sin(d.ry ?? 0) * 6, nz = Math.cos(d.ry ?? 0) * 6;
    const wp = f.w(x + nx, 4, z + nz), w0 = f.w(x, 0, z);
    PLACARDS.push({ ...wp, yaw: Math.atan2(wp.x - w0.x, wp.z - w0.z), note: n });
  }
  for (const d of WORLD_DOORS) {
    const n = NOTES[d.note];
    const p = placard(n, d.w, d.h);
    p.position.set(d.x, d.y, d.z);
    p.rotation.y = d.ry;
    ctx.root.add(p);
    PLACARDS.push({ x: d.x + Math.sin(d.ry) * 6, y: d.y + d.h / 2, z: d.z + Math.cos(d.ry) * 6, yaw: d.ry, note: n });
  }
}

/** The placard nearest (x, z) within reach, for the info box. */
export function placardNear(x: number, z: number, reach = 24) {
  let best: (typeof PLACARDS)[number] | null = null, bd = reach;
  for (const p of PLACARDS) {
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
