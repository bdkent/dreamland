// Dreamland site plan, summer 1906 (first blockout).
//
// Units are feet. Origin is the Surf Avenue curb on the centerline of the
// demapped West 8th Street. +x is east, +z is south (toward the ocean), +y is up.
//
// Each entry says how sure we are:
//   measured  - size published in a period or secondary source (see docs/research.md)
//   described - position or form described in a source, size estimated
//   guess     - placed to make the plan work until we trace the 1907 atlas plates

export type Confidence = 'measured' | 'described' | 'guess';

export type Shape =
  | 'box'
  | 'dome' // box with a dome on top
  | 'drum' // round building (cylinder)
  | 'gate' // walk-through arch
  | 'ship' // pointed hull with turrets
  | 'village' // cluster of small houses
  | 'pier'; // raised platform you can walk on

export interface Block {
  id: string;
  name: string;
  /** Center of the footprint. */
  x: number;
  z: number;
  /** Footprint size along x (east-west) and z (north-south). */
  w: number;
  d: number;
  /** Height of the walls (top of cornice). */
  h: number;
  /** Height the block sits at (0 = ground; pier buildings sit on the deck). */
  base?: number;
  shape: Shape;
  color: string;
  confidence: Confidence;
  note: string;
  /** Skip collision (decorative or walkable). */
  walkable?: boolean;
}

export const STAFF_WHITE = '#f1ece0';
export const GOLD = '#c9a23a';

/** Park extents. Two 262 ft lots plus the 60 ft street between them. */
export const PARK = { west: -292, east: 292, north: 0, beach: 880, water: 950 };

export const LAGOON = { x: 0, z: 640, w: 130, d: 320 };
export const FOOTBRIDGE = { z: 770, d: 24, h: 6 };

export const TOWER = {
  x: 0,
  z: 425,
  base: 50,
  height: 375,
  deckY: 260,
};

export const CHUTES = {
  /** Bottom of the slide, at the south end of the lagoon. */
  z0: 800,
  /** Top of the slide, out over the beach and water. */
  z1: 1105,
  top: 96,
  laneX: [-14, 14],
  laneW: 18,
};

export const PIER = { x: -225, z0: 880, z1: 1420, w: 110, deckY: 15, rampX: -194, rampZ0: 850, rampZ1: 905 };

export const BLOCKS: Block[] = [
  // --- Surf Avenue frontage -------------------------------------------------
  {
    id: 'incubators', name: 'Baby Incubators', x: -246, z: 60, w: 92, d: 90, h: 34,
    shape: 'box', color: '#b9775a', confidence: 'described',
    note: 'Northwest corner near Surf Ave. A German farmhouse: brick ground floor, half-timbered upper floor. Premature babies cared for in incubators.',
  },
  {
    id: 'boys-in-blue', name: 'Our Boys in Blue', x: -112, z: 60, w: 115, d: 100, h: 45,
    shape: 'box', color: '#8196bd', confidence: 'described',
    note: 'Left of the main entrance. A blue-painted, semi-medieval front with turreted walls.',
  },
  {
    id: 'creation', name: 'Creation', x: 25, z: 110, w: 150, d: 200, h: 60,
    shape: 'dome', color: STAFF_WHITE, confidence: 'measured',
    note: '1905. A show of the Creation story, brought from the 1904 St. Louis fair. 150 ft front, 200 ft deep, 90 ft to the top of the dome.',
  },
  {
    id: 'entrance', name: 'Main Entrance', x: 155, z: 75, w: 50, d: 150, h: 75,
    shape: 'gate', color: STAFF_WHITE, confidence: 'measured',
    note: 'From 1905 a huge pointed arch with a carved, scalloped border, and inside it a colossal winged woman about 40 ft tall with an 80 ft wingspan, cast from the St. Louis Creation figure. The vaulted passage behind was 50 ft wide, 75 ft high and 150 ft deep.',
  },
  {
    id: 'bostock', name: "Bostock's Arena", x: 248, z: 75, w: 88, d: 120, h: 50,
    shape: 'drum', color: STAFF_WHITE, confidence: 'described',
    note: 'Right of the main entrance, at the northeast corner. A semicircular Grecian building for Frank Bostock\'s trained-animal show.',
  },
  // --- East promenade -------------------------------------------------------
  {
    id: 'venice', name: 'Canals of Venice', x: 232, z: 300, w: 80, d: 250, h: 55,
    shape: 'box', color: '#efe3c8', confidence: 'measured',
    note: 'The largest building, 250 x 80 ft. Its front was a reduced copy of the Doge\'s Palace; inside, gondolas floated through Venice at night.',
  },
  {
    id: 'switzerland', name: 'Coasting Through Switzerland', x: 236, z: 500, w: 90, d: 120, h: 40,
    shape: 'box', color: STAFF_WHITE, confidence: 'described',
    note: 'Art Nouveau front with a golden proscenium arch 60 ft wide and 30 ft high. A scenic railway through painted Alpine scenery.',
  },
  {
    id: 'flames', name: 'Fighting the Flames', x: 238, z: 705, w: 104, d: 250, h: 40,
    shape: 'box', color: '#d9cdb5', confidence: 'measured',
    note: 'A 250 ft front at the south end of the east promenade. Inside, a street with a six-story iron "hotel" set on fire nightly, watched from bleachers for 1,500.',
  },
  {
    id: 'japanese', name: 'Japanese Tea Garden', x: 240, z: 872, w: 80, d: 56, h: 30,
    shape: 'box', color: '#e8dcc0', confidence: 'described',
    note: 'Southeast corner by the beach. A Japanese building with a central tower; Santos-Dumont\'s Airship No. 9 was shown here for a time.',
  },
  // --- West promenade -------------------------------------------------------
  {
    id: 'sea', name: 'Under and Over the Sea', x: -230, z: 235, w: 90, d: 130, h: 40,
    shape: 'ship', color: '#c8ccd0', confidence: 'described',
    note: 'On the west promenade near the tower. Built like a man-of-war with turrets, guns and lifeboats.',
  },
  {
    id: 'hellgate', name: 'Hell Gate', x: -230, z: 360, w: 90, d: 100, h: 50,
    shape: 'box', color: '#9a3b2e', confidence: 'described',
    note: '1905. An open front under a huge Satan with bat wings spanning the facade, and a 50 ft whirlpool that pulled boats underground. The 1911 fire began here.',
  },
  {
    id: 'electricity', name: 'Electricity Building', x: -230, z: 470, w: 90, d: 100, h: 45,
    shape: 'box', color: STAFF_WHITE, confidence: 'described',
    note: 'Its front was shaped like a dynamo armature and blazed with light at night. Palatial interior of electrical exhibits.',
  },
  {
    id: 'pompeii', name: 'Destruction of Pompeii', x: -230, z: 590, w: 90, d: 120, h: 45,
    shape: 'box', color: '#ece4d2', confidence: 'described',
    note: 'A classical Greek temple front. Inside, a staged show of Vesuvius erupting.',
  },
  {
    id: 'lilliputia', name: 'Lilliputia', x: -230, z: 757, w: 80, d: 175, h: 18,
    shape: 'village', color: '#d7b98f', confidence: 'measured',
    note: 'Midget City: a half-scale German-style village, 80 x 175 ft, home to some 300 little people for the season. Near the pier entrance.',
    walkable: true,
  },
  // --- Pier -----------------------------------------------------------------
  {
    id: 'restaurant', name: 'Ocean Breeze Restaurant', x: -248, z: 1020, w: 60, d: 240, h: 24, base: 15,
    shape: 'box', color: '#efe8d8', confidence: 'measured',
    note: 'On the pier just inland of the ballroom, 60 x 240 ft.',
  },
  {
    id: 'ballroom', name: 'Pier Ballroom', x: -225, z: 1280, w: 100, d: 250, h: 50, base: 15,
    shape: 'box', color: '#f4efe2', confidence: 'measured',
    note: '100 x 250 ft with a 50 ft ceiling and 10,000 bulbs, windows on three sides over the ocean, a seashell canopy over the orchestra. Arcades on the deck below.',
  },
];

/** Columns with glass globes around the lagoon. */
export function lagoonLamps(): { x: number; z: number }[] {
  const out: { x: number; z: number }[] = [];
  const x0 = LAGOON.x - LAGOON.w / 2 - 6;
  const x1 = LAGOON.x + LAGOON.w / 2 + 6;
  for (let z = LAGOON.z - LAGOON.d / 2; z <= LAGOON.z + LAGOON.d / 2; z += 32) {
    out.push({ x: x0, z }, { x: x1, z });
  }
  return out;
}

/** Named viewpoints for the 1-6 keys. Yaw 0 looks north (toward Surf Ave). */
export const VIEWPOINTS = [
  { name: 'Surf Avenue, outside the gate', x: 155, z: -40, y: 0, yaw: Math.PI },
  { name: 'Head of the lagoon', x: 0, z: 470, y: 0, yaw: Math.PI },
  { name: 'Footbridge over the lagoon', x: 0, z: 770, y: 6, yaw: 0 },
  { name: 'Top of the Chutes', x: 0, z: 1112, y: 96, yaw: 0 },
  { name: 'Pier, outside the ballroom', x: -194, z: 1125, y: 15, yaw: Math.PI },
  { name: 'Tower observation deck', x: 0, z: 443, y: 260, yaw: Math.PI },
];
