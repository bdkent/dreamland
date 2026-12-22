import { BLOCKS, VIEWPOINTS, type Block } from './siteplan';
import { facingFor } from './models/common';
import { SHOW_FRONTS, showCentre } from './models/eastside';
import { SWING_FLOOR } from './models/hauntedswing';
import type { Spot } from './rides';

// The Go To menu's places, besides the viewpoints and the rides: the front of
// every attraction, the smaller shows on the walks, and the interiors that can
// be walked into. Spots are worked out from each block's footprint and the way
// it faces, so they follow the site plan when it changes.

export interface Place extends Spot { name: string }

/** Outward unit vector of a block's front (blocks are modeled facing local +z; see models/frame.ts). */
function outward(b: Block) {
  switch (facingFor(b)) {
    case 'south': return { x: 0, z: 1, half: b.d / 2 };
    case 'north': return { x: 0, z: -1, half: b.d / 2 };
    case 'east': return { x: 1, z: 0, half: b.w / 2 };
    case 'west': return { x: -1, z: 0, half: b.w / 2 };
  }
}

const block = (id: string) => BLOCKS.find((b) => b.id === id)!;

/**
 * A spot `out` ft in front of block `id` (negative: inside), `along` ft along
 * the front from its middle (toward the right as you face it), facing the building.
 */
function front(id: string, out: number, along = 0, y?: number): Spot {
  const b = block(id);
  const n = outward(b);
  // right-hand direction for someone facing the building (looking along -n)
  const rx = -n.z, rz = n.x;
  return {
    x: b.x + n.x * (n.half + out) - rx * along,
    z: b.z + n.z * (n.half + out) - rz * along,
    y: y ?? b.base ?? 0,
    yaw: Math.atan2(n.x, n.z),
  };
}

/** Looking the other way (into a hall from its door). */
const turn = (s: Spot): Spot => ({ ...s, yaw: s.yaw + Math.PI });

/** World z of show front i: the row faces the walk, its facade running along the footprint's depth, north end first. */
const showZ = (i: number) => {
  const b = block('shows');
  return b.z - b.d / 2 + b.d * showCentre(i);
};

/** Facing the point (x, z) from (fx, fz). */
const toward = (fx: number, fz: number, x: number, z: number) => Math.atan2(fx - x, fz - z);

/** Fronts of the attractions, in park order: Surf Avenue, west walk, lagoon, east walk, beach, pier. */
export const FRONTS: Place[] = [
  { name: 'Main Entrance and Creation', ...front('entrance', -110, 0) },
  { name: "Bostock's Arena", ...front('bostock', 18) },
  { name: 'Baby Incubators', ...front('incubators', 18) },
  // the Office stands in front of it on the atlas, leaving a narrow lane
  { name: 'Our Boys in Blue', ...front('boys-in-blue', 7) },
  { name: 'Hell Gate', ...front('hellgate', 30, -30) },
  { name: 'Electricity Building', ...front('electricity', 22) },
  { name: 'End of the World', ...front('end-of-world', 26) },
  { name: "Ellis' Orient", ...front('lilliputia', 24, 55) },
  { name: 'Lilliputia', ...front('lilliputia', 24) },
  { name: 'Palm Garden café', x: 47, y: 0, z: 404, yaw: 0 },
  // the shows row, north to south (names as on their signs)
  ...['Baltimore Fire', 'Illusions', "Pharaoh's Daughter", 'Mowgli the Missing Link', 'Haunted Swing'].map((name, i) => {
    const b = block('shows');
    return { name, x: b.x - b.w / 2 - 20, y: 0, z: showZ(Math.min(i, SHOW_FRONTS.length - 1)), yaw: -Math.PI / 2 };
  }),
  { name: 'Canals of Venice', ...front('venice', 24) },
  // the shed's entrance is its park end (its round end is on Surf Avenue, behind Creation)
  { name: "Pike's Peak Railway", ...front('pikes-peak', 24) }, // the Canals of Venice block starts about 30 ft in front
  { name: 'Coasting Through Switzerland', ...front('switzerland', 22) },
  { name: 'San Francisco Earthquake', ...front('flames', 24) },
  // the mountain stands behind the Earthquake building; seen from the corner by the Tea Garden
  { name: 'The Great Divide', x: 230, y: 0, z: 680, yaw: toward(230, 680, 305, 640) },
  { name: 'Japanese Tea Garden', ...front('japanese', 26) },
  // the Scenic Railway runs behind the west-walk shows; seen down the gap south of the End of the World
  { name: 'Scenic Railway', x: -228, y: 0, z: 590, yaw: Math.PI / 2 },
  { name: 'Roller Skating', x: 326, y: 0, z: 760, yaw: Math.PI },
  { name: 'Bathing Pavilion', ...front('bathing', 24) },
  { name: 'Ocean Breeze Restaurant (pier)', x: -166, y: 15, z: 900, yaw: toward(-166, 900, -215, 960) },
  { name: 'Pier Ballroom', ...front('ballroom', 20) },
];

/** Interiors modeled to walk into (from photographs where they survive, else from written accounts). */
export const INSIDE: Place[] = [
  { name: 'Inside Creation', ...turn(front('creation', -40, 0)) },
  { name: "Inside Bostock's Arena", ...turn(front('bostock', -30)) },
  { name: 'Inside the Baby Incubators', ...turn(front('incubators', -14)) },
  // on the ledge beside the boats' channel, looking along it to the scenes
  { name: 'The caverns of Hell Gate', ...turn(front('hellgate', -48, -20)), y: 4.8 },
  { name: 'Inside The End of the World', ...turn(front('end-of-world', -22)), z: 506 },
  { name: 'Lilliputia, the little streets', ...turn(front('lilliputia', -28)), z: 686 },
  { name: 'Inside the Canals of Venice', ...turn(front('venice', -28)), z: 379 },
  { name: 'Our Boys in Blue, the drill', x: -160, y: 0, z: 178, yaw: 0 },
  { name: "Belshazzar's Feast at Ellis' Orient", x: -178, y: 0, z: 608.5, yaw: Math.PI / 2 },
  { name: 'The Baltimore Fire', x: 126, y: 0, z: showZ(0), yaw: -Math.PI / 2 },
  { name: 'Ariel at the Illusions', x: 131, y: 0, z: showZ(1), yaw: -Math.PI / 2 },
  { name: 'Mowgli the Missing Link, the cage', x: 128, y: 0, z: showZ(3), yaw: -Math.PI / 2 },
  { name: "Pike's Peak station", x: 221, y: 0, z: 276, yaw: 0 },
  { name: 'St. Anthony, the picture', x: 128, y: 0, z: 744, yaw: -Math.PI / 2 },
  { name: 'The skating rink', x: 327, y: 0, z: 779, yaw: Math.PI },
  { name: 'Inside the Haunted Swing', x: 124.5, y: SWING_FLOOR, z: showZ(4), yaw: -Math.PI / 2 },
  { name: 'The Japanese tea room', x: 113, y: 0, z: 696, yaw: -Math.PI / 2 },
  { name: "Santos-Dumont's airship", x: 152, y: 0, z: 733, yaw: -2.2 },
  { name: 'The dining room on the pier', ...turn(front('restaurant', -42)) },
  { name: 'The Ballroom', ...turn(front('ballroom', -60)) },
];

export { VIEWPOINTS };
