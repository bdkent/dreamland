// Dreamland site plan, c. 1907, traced from E. Belcher Hyde's 1907 atlas of
// Brooklyn, Plate 29 (scale 200 ft to the inch; about 2.5 ft per pixel in the
// scan the owner uploaded). See docs/research.md, "Site plan from the 1907 atlas".
//
// Units are feet. +x is east, +z is south (toward the ocean), +y is up. The x
// axis runs along the park's internal grid; x = 0 is the axis through the
// Beacon Tower and the lake, and z = 0 is the Surf Avenue curb on that axis.
// (Surf Avenue itself runs about 6 degrees off the park grid; see SURF.)
//
// Each entry says how sure we are:
//   measured  - footprint traced from the atlas, and named there or sized in sources
//   described - footprint traced from the atlas; which attraction it held comes
//               from written descriptions of where things were
//   guess     - footprint from the atlas, but the name is our best guess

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
  /** Which way the front faces, where the rule in models/common.ts facingFor guesses wrong. */
  facing?: 'north' | 'south' | 'east' | 'west';
}

export const STAFF_WHITE = '#f1ece0';
export const GOLD = '#c9a23a';

/** Park extents along the park grid. */
export const PARK = { west: -295, east: 400, north: 0, beach: 885, water: 905 };

/** Height of the sea at rest: the beach falls away to meet it. */
export const SEA_LEVEL = -1.2;
/** The foreshore: flat sand ends at z0 and slopes down into the sea; `water` is the waterline at rest. */
export const SHORE = { z0: 888, slope: 0.065, water: 888 + 1.2 / 0.065 };
/** Height of the sand at z, seaward of the flat beach. */
export const beachY = (z: number) => Math.min(0, -(z - SHORE.z0) * SHORE.slope);

/** Surf Avenue: its south curb passes through (x, z) and runs at `angle` radians off the park grid. */
export const SURF = { x: 95, z: 11, angle: 0.105, width: 70 };
/** z of the Surf Avenue south curb at a given x. */
export const surfZ = (x: number) => SURF.z + (x - SURF.x) * Math.tan(SURF.angle);

/** The lake (the atlas calls it LAKE): about 115 x 250 ft of water inside an oval track. */
export const LAGOON = { x: 0, z: 625, w: 115, d: 250 };
/** The circus ring at the lake's north end. */
export const CIRCUS_RING = { x: 0, z: 534, r: 24 };
/** The oval track around the lake (the 1905 hippodrome). */
export const COURT = { x: -10, z: 625, w: 200, d: 285 };
/**
 * The raised walkway on low arches that loops round the lake (souvenir book pp.59, 64).
 * Its centerline runs `offset` ft outside the water's edge; the Chutes boats pass under the south leg.
 */
export const LAKE_WALK = { offset: 0.5, width: 12, deckY: 12, corner: 18 };
/** The south leg of the walkway, where it bridges the foot of the Chutes. */
export const FOOTBRIDGE = { z: LAGOON.z + LAGOON.d / 2 + LAKE_WALK.offset, d: LAKE_WALK.width, h: LAKE_WALK.deckY };

export const TOWER = {
  x: 0,
  z: 428,
  base: 50,
  /**
   * 275 ft, one of the published figures (375 is the most repeated). Every 1905
   * photograph shows the tower about 4.5 times as tall as it is wide, which with
   * the atlas's 50 ft base gives 230-275 ft; 375 ft would make it twice as slender.
   */
  height: 275,
  /** The balcony round the stage above the shaft's crowning frieze (0.69 of the height). */
  deckY: 190,
};

export const AIRSHIP = { x: 2, z: 310 };

export const CHUTES = {
  /** Bottom of the slide, at the south end of the lake. */
  z0: 760,
  /** Top of the slide: the station on the Chutes pier, out over the water. */
  z1: 1125,
  top: 96,
  laneX: [-14, 14],
  laneW: 18,
};

/** Ballroom pier, west of the Chutes. */
export const PIER = { x: -208, z0: 870, z1: 1430, w: 124, deckY: 15, rampX: -170, rampZ0: 835, rampZ1: 890 };
/** Leap-Frog Railway trestle, between the Chutes and the (New) Iron Pier. */
export const LEAPFROG = { x: 150, z0: 885, z1: 1260 };
/** The Iron Pier east of the park (not part of Dreamland). */
export const IRON_PIER = { x: 420, z0: 880, z1: 1240, w: 30 };

export const BLOCKS: Block[] = [
  // --- North: Surf Avenue frontage ------------------------------------------
  {
    id: 'entrance', name: 'Main Entrance', x: 95, z: 86, w: 50, d: 150, h: 75,
    shape: 'gate', color: STAFF_WHITE, confidence: 'described',
    note: 'From 1905 a huge pointed arch with a carved, scalloped border, and inside it a colossal winged woman about 40 ft tall with an 80 ft wingspan, cast from the St. Louis Creation figure. The vaulted passage behind was 50 ft wide, 75 ft high and 150 ft deep.',
  },
  {
    id: 'creation', name: 'Creation', x: 160, z: 92, w: 76, d: 160, h: 60,
    shape: 'dome', color: STAFF_WHITE, confidence: 'measured',
    note: '1905. A show of the Creation story, brought from the 1904 St. Louis fair. On Surf Avenue beside the main entrance; the atlas labels this building CREATION.',
  },
  {
    id: 'surf-shops', name: 'Shops on Surf Avenue', x: 32, z: 20, w: 76, d: 22, h: 26,
    shape: 'box', color: STAFF_WHITE, confidence: 'described',
    note: 'From the 1908 Wemlinger photograph "Entrance to Dreamland" (looking south, not mirrored): just west of the entrance arch a two-storey row of shops, the Mutual Cigar Stores branch, Zeller\'s Coney Island Pharmacy and Reid\'s Ice Cream, under the big HUNTER RYE billboard. Bostock\'s arena stands back behind it. The row\'s length and depth are a guess.',
  },
  {
    id: 'bostock', name: "Bostock's Arena", x: -17, z: 136, w: 166, d: 166, h: 50,
    shape: 'drum', color: STAFF_WHITE, confidence: 'measured',
    note: 'A round Grecian arena about 165 ft across, facing the tower, for Frank Bostock\'s trained-animal show. Traced from the atlas.',
  },
  {
    id: 'incubators', name: 'Baby Incubators', x: -237, z: 166, w: 98, d: 159, h: 34,
    shape: 'box', color: '#b9775a', confidence: 'guess',
    note: 'A German farmhouse: brick ground floor, half-timbered upper floor, where premature babies were cared for in incubators. Sources put it in the northwest corner; the atlas leaves this building unnamed.',
  },
  {
    id: 'boys-in-blue', name: 'Our Boys in Blue', x: -160, z: 150, w: 51, d: 157, h: 45,
    shape: 'box', color: '#8196bd', confidence: 'guess',
    note: 'A blue-painted, semi-medieval front with turreted walls. Sources put it left of the 1904 entrance; the atlas leaves this building unnamed.',
  },
  {
    id: 'pikes-peak', name: "Pike's Peak Railway", x: 221, z: 166, w: 77, d: 280, h: 30, facing: 'south',
    shape: 'box', color: '#e6dcc4', confidence: 'measured',
    note: 'A scenic railway in a long round-ended shed east of Creation, named on the atlas.',
  },
  // --- West side ------------------------------------------------------------
  {
    id: 'office', name: 'Office', x: -172, z: 258, w: 81, d: 34, h: 24,
    shape: 'box', color: '#ece4d2', confidence: 'measured',
    note: 'The park office, named on the atlas, just north of Hell Gate.',
  },
  {
    id: 'hellgate', name: 'Hell Gate', x: -162, z: 328, w: 101, d: 100, h: 50,
    shape: 'box', color: '#9a3b2e', confidence: 'measured',
    note: '1905. On the walk, a tall arch with a bat-winged figure on top; beside it a round rubble tower with a dome and spire, holding a 50 ft whirlpool that drew boats down into red caverns. The 1911 fire began here.',
  },
  {
    id: 'electricity', name: 'Electricity Building', x: -161, z: 404, w: 107, d: 42, h: 45,
    shape: 'box', color: STAFF_WHITE, confidence: 'measured',
    note: 'Its front was shaped like a dynamo armature and blazed with light at night. Drawn pink (brick) on the atlas.',
  },
  {
    id: 'end-of-world', name: 'End of the World', x: -162, z: 508, w: 96, d: 152, h: 45,
    shape: 'box', color: '#d9cdb5', confidence: 'measured',
    note: 'A spectacle of the Last Judgment, a successor to Hell Gate\'s kind of show. Named on the atlas.',
  },
  {
    id: 'lilliputia', name: 'Lilliputia', x: -180, z: 687, w: 96, d: 179, h: 18,
    shape: 'village', color: '#d7b98f', confidence: 'guess',
    note: 'Midget City: a half-scale German-style village, home to some 300 little people for the season. Sources put it in the southwest corner near the pier entrance; the atlas shows an unnamed cluster of small buildings here.',
    walkable: true,
  },
  {
    id: 'scenic', name: 'Scenic Railway', x: -261, z: 553, w: 46, d: 575, h: 30,
    shape: 'box', color: '#e8dfca', confidence: 'measured',
    note: 'A long scenic railway shed down the whole west edge of the park, ending in a loop by the beach. Named on the atlas. Its north end is cut back to z 265 so it no longer covers the Infant Incubators front (1904 photo shows a clear walk in front of it).',
  },
  // --- East side ------------------------------------------------------------
  {
    id: 'shows', name: 'Shows', x: 145, z: 257, w: 73, d: 156, h: 35,
    shape: 'box', color: '#efe6d0', confidence: 'measured',
    note: 'A row of smaller shows on the east promenade north of Venice, labeled SHOWS on the atlas. The atlas strip runs on in front of Venice, but the c.1906 souvenir-book view of the east walk shows the Venice arcade itself on the walk, so the row stops at Venice.',
  },
  {
    id: 'venice', name: 'Canals of Venice', x: 245, z: 391, w: 274, d: 109, h: 55,
    shape: 'box', color: '#efe3c8', confidence: 'measured',
    note: 'Its front was a reduced copy of the Doge\'s Palace; inside, gondolas floated through Venice at night. Named on the atlas; its front is brought forward to the walk, where the souvenir-book plates (pp.58, 61) show it.',
  },
  {
    id: 'switzerland', name: 'Coasting Through Switzerland', x: 244, z: 503, w: 272, d: 52, h: 40,
    shape: 'box', color: STAFF_WHITE, confidence: 'measured',
    note: 'Art Nouveau front with a golden proscenium arch 60 ft wide and 30 ft high. A scenic railway through painted Alpine scenery. Named on the atlas; its front is brought forward to the walk, where the souvenir-book plates (pp.58, 63, 68) show it.',
  },
  {
    id: 'flames', name: 'San Francisco Earthquake', x: 177, z: 596, w: 137, d: 132, h: 40,
    shape: 'box', color: '#d9cdb5', confidence: 'guess',
    note: 'Fighting the Flames (1904-05): a street with a six-story iron "hotel" set on fire nightly, watched from bleachers for 1,500. In summer 1906 the show became the San Francisco Earthquake, and the c.1906-07 souvenir plate p.68 shows the same front relettered SAN FRANCISCO EARTHQUAKE, which the model follows. Sources put it at the south end of the east promenade; the atlas leaves this building unnamed. Its front is set back to the line of Venice and Switzerland, which leaves the broad walk seen in 4a12422.',
  },
  {
    id: 'great-divide', name: 'The Great Divide', x: 305, z: 640, w: 120, d: 200, h: 96,
    shape: 'box', color: '#cfc8bb', confidence: 'guess',
    note: 'A scenic railway through a range of papier-mache peaks with a stone viaduct across its face. The 1907 panorama from the Chutes and the 1908 view of the tea garden show it rising behind the Japanese pagoda; its outline here is sized from those views. It stands in the unnamed atlas footprint where the model once guessed the Fall of Pompeii, a 1905 show that 1905 photographs place on the west side and that seems to have closed by 1907.',
  },
  {
    id: 'skating', name: 'Roller Skating', x: 327, z: 822, w: 138, d: 100, h: 32, facing: 'north',
    shape: 'box', color: '#efe8d8', confidence: 'guess',
    note: 'A roller skating hall. The 1907 atlas labels the footprint at the lake\'s southeast corner Roller Skating, but photographs from 1904, 1907 and 1908 all show the Japanese tea house and pagoda there, so the rink is placed in the unnamed footprint to the southeast as a guess.',
  },
  {
    id: 'bathing', name: 'Bathing Pavilion', x: 169, z: 827, w: 176, d: 106, h: 28,
    shape: 'box', color: '#efe8d8', confidence: 'measured',
    note: 'Bathhouses on the beach, named on the atlas.',
  },
  {
    id: 'japanese', name: 'Japanese Tea Garden', x: 158, z: 720, w: 100, d: 96, h: 30,
    shape: 'box', color: '#e8dcc0', confidence: 'described',
    note: 'A Japanese tea house with a five-tier pagoda behind it; Santos-Dumont\'s Airship No. 9 was shown in the hall beside it. The 1904 view from the Chutes, the 1907 panorama and the 1908 tea garden view all put it on the walk at the lake\'s southeast corner, by the footbridge and just south of Fighting the Flames.',
  },
  // --- Pier -----------------------------------------------------------------
  {
    id: 'restaurant', name: 'Ocean Breeze Restaurant', x: -215, z: 1005, w: 60, d: 240, h: 24, base: 15,
    shape: 'box', color: '#efe8d8', confidence: 'measured',
    note: 'On the pier just inland of the ballroom, 60 x 240 ft; the atlas labels it BOOTHS & RESTAURANT.',
  },
  {
    id: 'ballroom', name: 'Pier Ballroom', x: -210, z: 1293, w: 100, d: 250, h: 50, base: 15,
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
  { name: 'Surf Avenue, outside the gate', x: 95, z: -50, y: 0, yaw: Math.PI },
  { name: 'Head of the lake', x: 0, z: 470, y: 0, yaw: Math.PI },
  { name: 'Footbridge over the lake', x: 0, z: 730, y: 14, yaw: 0 },
  { name: 'Top of the Chutes', x: 0, z: 1112, y: 96, yaw: 0 },
  { name: 'Pier, outside the ballroom', x: -165, z: 1150, y: 15, yaw: Math.PI },
  { name: 'Tower observation deck', x: 0, z: 446, y: TOWER.deckY, yaw: Math.PI },
];
