// The real images behind the model: period photographs, stereographs, prints and
// maps found during the research, each with its source and rights, so visitors
// can compare the reconstruction with the real thing.
//
// To add an image:
//   1. Use only images that are public domain or carry "no known restrictions"
//      (US works published before 1930 are public domain; Library of Congress
//      Detroit Publishing negatives are marked "No known restrictions on publication").
//   2. Shrink it into src/sources/img/<id>.jpg with tools/prepare_source_image.py.
//   3. Add an entry below. `near` ties it to BLOCKS ids in src/siteplan.ts (or the
//      landmarks 'tower', 'lagoon', 'chutes'); `from` is where the camera stood, as
//      best we can tell, for "Stand where it was taken". Leave `from` out if unknown.
// The viewer (src/sources/viewer.ts) picks entries up automatically.

export type SourceKind = 'photograph' | 'stereograph' | 'print' | 'postcard' | 'map' | 'drawing';

export interface SourceImage {
  /** File name in src/sources/img/ without .jpg; also the stable id. */
  id: string;
  /** Title as the archive catalogues it. Square brackets mean the archive supplied the title. */
  title: string;
  date: string;
  creator: string;
  kind: SourceKind;
  /** Holding institution and collection. */
  collection: string;
  /** Archive identifier (reproduction number, accession number, item id). */
  ref: string;
  /** Catalogue page for the item. */
  url: string;
  rights: string;
  /** False when the rights statement still needs checking against the archive record. */
  rightsConfirmed?: boolean;
  /** What to look at, and how the model uses it. */
  note: string;
  /** What the picture shows: BLOCKS ids or 'tower' | 'lagoon' | 'chutes'. */
  near: string[];
  /** Approximate camera position (feet, model coordinates) and heading; y is the floor height. */
  from?: { x: number; y: number; z: number; yaw: number; pitch?: number; fov?: number };
  /** Which part of the research it came from. */
  topic?: 'exteriors' | 'interiors' | 'layout';
}

const LOC_DET = 'Library of Congress, Prints & Photographs Division, Detroit Publishing Company Collection';
const LOC_DET_RIGHTS = 'No known restrictions on publication (Library of Congress). Public domain in the United States.';
const LOC_STEREO = 'Library of Congress, Prints & Photographs Division, Stereograph Cards';
const LOC_CPH = 'Library of Congress, Prints & Photographs Division';
const PUBLISHED_PD = 'Published before 1930; public domain in the United States. No known restrictions on publication (Library of Congress).';

const det = (id: string) => `https://www.loc.gov/resource/det.${id}/`;

// Headings: yaw 0 looks north (toward Surf Avenue), PI looks south (toward the ocean),
// -PI/2 looks east, PI/2 looks west.
const N = 0, S = Math.PI, E = -Math.PI / 2, W = Math.PI / 2;

export const SOURCES: SourceImage[] = [
  // --- Surf Avenue and the entrance -------------------------------------------
  {
    id: 'wemlinger-1908-entrance',
    title: 'Entrance to Dreamland, Coney Island',
    date: '1908',
    creator: 'Eugene Wemlinger',
    kind: 'photograph',
    collection: 'Brooklyn Museum / Brooklyn Public Library, Brooklyn Collection (cellulose nitrate negative)',
    ref: 'Brooklyn Museum 1996.164.10-26',
    url: 'https://brooklynmuseum.org/opencollection/print/object/181512',
    rights: 'Pre-1927 photograph shared by the Brooklyn Museum; believed to have no known copyright restrictions. The museum page gives no rights statement, so check before reusing it.',
    rightsConfirmed: false,
    note: 'The pointed arch with the colossal winged figure, the sunburst and DREAMLAND sign on the crown, and Creation’s plain wall with the HUNTER RYE billboard to the right. The model’s entrance, angel and Creation front follow this photograph.',
    near: ['entrance', 'creation'],
    from: { x: 30, y: 0, z: -38, yaw: S + 0.62, pitch: 0.12, fov: 52 },
    topic: 'exteriors',
  },
  {
    id: '4a17582',
    title: '[Dreamland, main entrance from Surf Avenue, Coney Island, N.Y.]',
    date: 'c. 1904',
    creator: 'Detroit Publishing Co.',
    kind: 'photograph',
    collection: LOC_DET,
    ref: 'LC-DIG-det-4a17582',
    url: det('4a17582'),
    rights: LOC_DET_RIGHTS,
    note: 'The first entrance (1904): a proscenium-like frontispiece with columns and a sculpture group on top, before the winged Creation arch replaced it in 1905. Title supplied here; the negative carries none.',
    near: ['entrance'],
    from: { x: 95, y: 0, z: -40, yaw: S, pitch: 0.1, fov: 50 },
    topic: 'exteriors',
  },
  {
    id: '4a12425',
    title: 'Bostock, Dreamland, Coney Island, N.Y.',
    date: '1905',
    creator: 'Detroit Publishing Co.',
    kind: 'photograph',
    collection: LOC_DET,
    ref: 'LC-DIG-det-4a12425 (negative 018322)',
    url: det('4a12425'),
    rights: LOC_DET_RIGHTS,
    note: 'Bostock’s animal show: a triumphal-arch front with a deep coffered half-dome, lion groups on top and elephants at the door. The model’s arena front is read from this view.',
    near: ['bostock'],
    from: { x: -17, y: 0, z: 285, yaw: N, pitch: 0.12, fov: 55 },
    topic: 'exteriors',
  },

  // --- The tower and the lake -------------------------------------------------
  {
    id: '4a12418',
    title: 'Dreamland at twilight, Coney Island, N.Y.',
    date: '1905',
    creator: 'Detroit Publishing Co.',
    kind: 'photograph',
    collection: LOC_DET,
    ref: 'LC-DIG-det-4a12418 (negative 018315)',
    url: det('4a12418'),
    rights: LOC_DET_RIGHTS,
    note: 'From the top of the Chutes looking north: the slides in the foreground, the lake, the footbridge, the Beacon Tower, the airship tower to its right and the Japanese pagoda on the right. The best single view of the park’s layout.',
    near: ['chutes', 'lagoon', 'tower'],
    from: { x: 0, y: 96, z: 1112, yaw: N, pitch: -0.12, fov: 45 },
    topic: 'exteriors',
  },
  {
    id: '4a17571',
    title: '[Dreamland Park, Coney Island, N.Y.]',
    date: 'c. 1905',
    creator: 'Detroit Publishing Co.',
    kind: 'photograph',
    collection: LOC_DET,
    ref: 'LC-DIG-det-4a17571',
    url: det('4a17571'),
    rights: LOC_DET_RIGHTS,
    note: 'Another view from the Chutes: the slide track runs down to the lake, with the tower beyond. The Pompeii colonnade and the bathing pavilion are at the edges.',
    near: ['chutes', 'lagoon', 'tower', 'pompeii', 'bathing'],
    from: { x: 10, y: 80, z: 1060, yaw: N, pitch: -0.18, fov: 45 },
    topic: 'exteriors',
  },
  {
    id: '1s07292',
    title: '"Dreamland" showing Boat returning to City, Shoot the Chutes, Circus Rings, Fire City, The "Pike," Dancing Pavilion and Landing, Coney Island, N.Y.',
    date: '1904',
    creator: 'H. C. White Co.',
    kind: 'stereograph',
    collection: LOC_STEREO,
    ref: 'LC-DIG-stereo-1s07292 (left image of the pair)',
    url: 'https://www.loc.gov/resource/stereo.1s07292/',
    rights: PUBLISHED_PD,
    note: 'Looking south from high on the tower in the first season: the lake, the Chutes running out over the beach, the pier with the ballroom, and the circus ring at the head of the lake.',
    near: ['tower', 'lagoon', 'chutes', 'ballroom'],
    from: { x: 0, y: 260, z: 446, yaw: S, pitch: -0.45, fov: 40 },
    topic: 'exteriors',
  },
  {
    id: '4a12419',
    title: 'In Dreamland, Coney Island, N.Y.',
    date: '1905',
    creator: 'Detroit Publishing Co.',
    kind: 'photograph',
    collection: LOC_DET,
    ref: 'LC-DIG-det-4a12419 (negative 018316)',
    url: det('4a12419'),
    rights: LOC_DET_RIGHTS,
    note: 'The west walk looking north to the Beacon Tower, with Lilliputia’s steep roofs on the left and the lakeside balustrade and globe lamps on the right.',
    near: ['tower', 'lilliputia', 'lagoon'],
    from: { x: -86, y: 0, z: 780, yaw: -0.2, pitch: 0.16, fov: 55 },
    topic: 'exteriors',
  },
  {
    id: '4a17572',
    title: '[Dreamland Park, Coney Island, N.Y.]',
    date: 'c. 1905',
    creator: 'Detroit Publishing Co.',
    kind: 'photograph',
    collection: LOC_DET,
    ref: 'LC-DIG-det-4a17572',
    url: det('4a17572'),
    rights: LOC_DET_RIGHTS,
    note: 'A wider view up the west walk to the tower: Lilliputia on the left, a carved lion on its ball at the right, and the Venice and Switzerland fronts far across the lake.',
    near: ['tower', 'lilliputia', 'venice', 'switzerland'],
    from: { x: -80, y: 0, z: 730, yaw: -0.22, pitch: 0.1, fov: 50 },
    topic: 'exteriors',
  },
  {
    id: '3c15624',
    title: '[Dreamland, Coney Island, N.Y.]',
    date: '1904',
    creator: 'Loeffler',
    kind: 'photograph',
    collection: LOC_CPH,
    ref: 'digital id cph.3c15624',
    url: 'https://www.loc.gov/resource/cph.3c15624/',
    rights: PUBLISHED_PD,
    note: 'The first season seen from the same walk: the tower, Lilliputia’s towers on the left and a lion on a globe at the balustrade.',
    near: ['tower', 'lilliputia'],
    from: { x: -75, y: 0, z: 700, yaw: -0.2, pitch: 0.12, fov: 50 },
    topic: 'exteriors',
  },
  {
    id: '4a12420',
    title: 'In Dreamland at night, Coney Island, N.Y.',
    date: '1905',
    creator: 'Detroit Publishing Co.',
    kind: 'photograph',
    collection: LOC_DET,
    ref: 'LC-DIG-det-4a12420 (negative 018317)',
    url: det('4a12420'),
    rights: LOC_DET_RIGHTS,
    note: 'The Beacon Tower outlined in bulbs and reflected in the lake. The night mode’s bulb lines and mirror lake are tuned against this exposure.',
    near: ['tower', 'lagoon'],
    from: { x: 0, y: 14, z: 730, yaw: N, pitch: 0.22, fov: 58 },
    topic: 'exteriors',
  },
  {
    id: '4a17573',
    title: '[Dreamland Park at night, Coney Island, N.Y.]',
    date: 'c. 1905',
    creator: 'Detroit Publishing Co.',
    kind: 'photograph',
    collection: LOC_DET,
    ref: 'LC-DIG-det-4a17573',
    url: det('4a17573'),
    rights: LOC_DET_RIGHTS,
    note: 'The tower and the long lit fronts of the west side at night, seen across the lake.',
    near: ['tower', 'lagoon'],
    from: { x: 45, y: 0, z: 760, yaw: 0.35, pitch: 0.12, fov: 50 },
    topic: 'exteriors',
  },
  {
    id: '4a12424',
    title: 'Cafe and outdoor vaudeville, Dreamland, Coney Island, N.Y.',
    date: '1905',
    creator: 'Detroit Publishing Co.',
    kind: 'photograph',
    collection: LOC_DET,
    ref: 'LC-DIG-det-4a12424 (negative 018321)',
    url: det('4a12424'),
    rights: LOC_DET_RIGHTS,
    note: 'Tables and parasols at the foot of the Beacon Tower, with the open-air stage. Shows how close the café crowd sat to the tower base.',
    near: ['tower'],
    from: { x: 30, y: 0, z: 510, yaw: 0.3, pitch: 0.2, fov: 55 },
    topic: 'exteriors',
  },

  // --- The Chutes -------------------------------------------------------------
  {
    id: '4a12421',
    title: 'Shooting the chutes, Dreamland, Coney Island, N.Y.',
    date: '1905',
    creator: 'Detroit Publishing Co.',
    kind: 'photograph',
    collection: LOC_DET,
    ref: 'LC-DIG-det-4a12421 (negative 018318)',
    url: det('4a12421'),
    rights: LOC_DET_RIGHTS,
    note: 'A boat hitting the water under the footbridge, the double slide behind and the landing stage in the foreground.',
    near: ['chutes', 'lagoon'],
    from: { x: 8, y: 0, z: 640, yaw: S, pitch: 0.05, fov: 45 },
    topic: 'exteriors',
  },
  {
    id: '4a17575',
    title: '[Dreamland Park, shooting the chutes, Coney Island, N.Y.]',
    date: 'c. 1905',
    creator: 'Detroit Publishing Co.',
    kind: 'photograph',
    collection: LOC_DET,
    ref: 'LC-DIG-det-4a17575',
    url: det('4a17575'),
    rights: LOC_DET_RIGHTS,
    note: 'The same view a moment apart: the pagoda on the left, the slide and the footbridge with its column lamps.',
    near: ['chutes', 'lagoon', 'japanese'],
    from: { x: 8, y: 0, z: 640, yaw: S, pitch: 0.05, fov: 45 },
    topic: 'exteriors',
  },

  // --- East side --------------------------------------------------------------
  {
    id: '4a17574',
    title: '[Dreamland Park, Coney Island, N.Y.]',
    date: 'c. 1905',
    creator: 'Detroit Publishing Co.',
    kind: 'photograph',
    collection: LOC_DET,
    ref: 'LC-DIG-det-4a17574',
    url: det('4a17574'),
    rights: LOC_DET_RIGHTS,
    note: 'The east walk’s small shows: a castle front, a Moorish front with onion domes and an open stage, with the airship tower rising behind.',
    near: ['shows', 'boys-in-blue', 'bostock'],
    from: { x: 75, y: 0, z: 400, yaw: N + 0.35, pitch: 0.1, fov: 55 },
    topic: 'exteriors',
  },
  {
    id: '3b47619',
    title: 'Along the walk in Dreamland',
    date: '1908',
    creator: 'Charles Francis Press',
    kind: 'print',
    collection: LOC_CPH,
    ref: 'digital id cph.3b47619',
    url: 'https://www.loc.gov/resource/cph.3b47619/',
    rights: PUBLISHED_PD,
    note: 'A halftone looking south down the east walk: show fronts on the left, the lake’s walk and the Chutes on the right, the pagoda and the sea beyond.',
    near: ['shows', 'flames', 'japanese', 'chutes'],
    from: { x: 105, y: 30, z: 450, yaw: S + 0.25, pitch: -0.15, fov: 50 },
    topic: 'exteriors',
  },
  {
    id: '4a12422',
    title: '"Fighting the Flames," Dreamland, Coney Island, N.Y.',
    date: '1905',
    creator: 'Detroit Publishing Co.',
    kind: 'photograph',
    collection: LOC_DET,
    ref: 'LC-DIG-det-4a12422 (negative 018319)',
    url: det('4a12422'),
    rights: LOC_DET_RIGHTS,
    note: 'Looking along the Fighting the Flames front from the footbridge: FLAMES in bulb letters, the globe-topped towers and awnings, with the lake on the left.',
    near: ['flames', 'lagoon'],
    from: { x: 50, y: 14, z: 730, yaw: -0.45, pitch: 0.05, fov: 50 },
    topic: 'exteriors',
  },
  {
    id: '4a17579',
    title: '[Fighting the Flames, Dreamland, Coney Island, N.Y.]',
    date: 'c. 1905',
    creator: 'Detroit Publishing Co.',
    kind: 'photograph',
    collection: LOC_DET,
    ref: 'LC-DIG-det-4a17579',
    url: det('4a17579'),
    rights: LOC_DET_RIGHTS,
    note: 'Inside the arena during the show: the painted street, the iron "hotel" with smoke pouring out, fire engines and horses, seen from the bleachers. Title supplied here.',
    near: ['flames'],
    topic: 'interiors',
  },
  {
    id: '4a17576',
    title: '[Dreamland Park, Air Ship Building, Coney Island, N.Y.]',
    date: 'c. 1905',
    creator: 'Detroit Publishing Co.',
    kind: 'photograph',
    collection: LOC_DET,
    ref: 'LC-DIG-det-4a17576',
    url: det('4a17576'),
    rights: LOC_DET_RIGHTS,
    note: 'The five-tier Japanese pagoda over the AIR SHIP entrance, with the south tower of Fighting the Flames at the left edge. This is why the model puts the Japanese building just south of Flames.',
    near: ['skating', 'japanese', 'flames'],
    from: { x: 35, y: 0, z: 716, yaw: E, pitch: 0.18, fov: 58 },
    topic: 'exteriors',
  },

  // --- West side --------------------------------------------------------------
  {
    id: '4a17577',
    title: '[Submarine Boat Bldg., Coney Island, N.Y.]',
    date: 'c. 1904',
    creator: 'Detroit Publishing Co.',
    kind: 'photograph',
    collection: LOC_DET,
    ref: 'LC-DIG-det-4a17577',
    url: det('4a17577'),
    rights: LOC_DET_RIGHTS,
    note: 'The 1904 Submarine Boat ride, built like a warship with turrets and guns. Hell Gate took over this spot in 1905, so the model shows Hell Gate here instead.',
    near: ['hellgate'],
    from: { x: -60, y: 0, z: 330, yaw: W, pitch: 0.12, fov: 55 },
    topic: 'exteriors',
  },
  {
    id: '3c12924',
    title: 'Entrance to "End of the World," Dreamland',
    date: '1906',
    creator: 'Unknown (halftone in a 1906 souvenir publication)',
    kind: 'print',
    collection: LOC_CPH,
    ref: 'digital id cph.3c12924',
    url: 'https://www.loc.gov/resource/cph.3c12924/',
    rights: PUBLISHED_PD,
    note: 'The End of the World front: a wall painted with storm clouds, a carved arch with an angel, and two grotto entrances. The caption describes the show inside, after Danté and Doré.',
    near: ['end-of-world'],
    from: { x: -70, y: 0, z: 470, yaw: W + 0.4, pitch: 0.1, fov: 50 },
    topic: 'exteriors',
  },

  // --- The pier ---------------------------------------------------------------
  {
    id: '4a12423',
    title: 'Ball room, Dreamland, Coney Island, N.Y.',
    date: '1905',
    creator: 'Detroit Publishing Co.',
    kind: 'photograph',
    collection: LOC_DET,
    ref: 'LC-DIG-det-4a12423',
    url: det('4a12423'),
    rights: LOC_DET_RIGHTS,
    note: 'Inside the pier ballroom by day: arcades along each side carrying a balcony, a beamed ceiling studded with bulbs, and the orchestra shell at the far end. The walkable ballroom interior follows it.',
    near: ['ballroom'],
    from: { x: -238, y: 15, z: 1180, yaw: S + 0.12, pitch: 0.12, fov: 55 },
    topic: 'interiors',
  },
  {
    id: '1s07297',
    title: 'The Ball Room at night, Dreamland, Coney Island, N.Y.',
    date: '1904',
    creator: 'H. C. White Co.',
    kind: 'stereograph',
    collection: LOC_STEREO,
    ref: 'LC-DIG-stereo-1s07297 (left image of the pair)',
    url: 'https://www.loc.gov/resource/stereo.1s07297/',
    rights: PUBLISHED_PD,
    note: 'The ballroom lit at night, looking down its length to the orchestra shell.',
    near: ['ballroom'],
    from: { x: -210, y: 15, z: 1175, yaw: S, pitch: 0.08, fov: 50 },
    topic: 'interiors',
  },

  // --- Patents that may show how the dark rides worked (from docs/interiors.md) ---
  {
    id: 'patent-us779464-whirlpool-1',
    title: 'J. A. Bruce, Whirlpool for public amusement, U.S. Patent 779,464, sheet 1',
    date: 'Filed 1904, granted January 1905',
    creator: 'James A. Bruce, Brooklyn (U.S. Patent Office drawing)',
    kind: 'drawing',
    collection: 'U.S. Patent and Trademark Office (via Google Patents)',
    ref: 'US 779,464',
    url: 'https://patents.google.com/patent/US779464',
    rights: 'U.S. government work; public domain.',
    note: 'A round building with an inverted cone inside: boats circle down a spiral trough into a pool and leave through an arched tunnel. Its date and Brooklyn inventor fit Hell Gate, but no source ties the patent to Dreamland; the model\u2019s whirlpool is an interpretation along these lines.',
    near: ['hellgate'],
    topic: 'interiors',
  },
  {
    id: 'patent-us754532-scenographic-1',
    title: 'Austen and Bradwell, Scenographic apparatus, U.S. Patent 754,532, sheet 1',
    date: 'Granted March 1904',
    creator: 'Austen (St. Louis) and H. A. Bradwell (Coney Island) (U.S. Patent Office drawing)',
    kind: 'drawing',
    collection: 'U.S. Patent and Trademark Office (via Google Patents)',
    ref: 'US 754,532',
    url: 'https://patents.google.com/patent/US754532',
    rights: 'U.S. government work; public domain.',
    note: 'A turning platform carrying four small auditoriums past a ring of painted scenery. Modern accounts mention a rotating platform in Creation, so this may be how the show worked. Suggestive, not proven.',
    near: ['creation'],
    topic: 'interiors',
  },

  // --- Maps ---------------------------------------------------------------------
  {
    id: 'hyde-1907-plate29',
    title: 'Atlas of the Borough of Brooklyn, Plate 29 (Coney Island: Dreamland and Steeplechase Park)',
    date: '1907',
    creator: 'E. Belcher Hyde',
    kind: 'map',
    collection: 'New York Public Library, Lionel Pincus and Princess Firyal Map Division',
    ref: 'NYPL cece3980-c5f7-012f-ffa9-58d385a7bc34',
    url: 'https://digitalcollections.nypl.org/items/cece3980-c5f7-012f-ffa9-58d385a7bc34',
    rights: 'Published 1907; public domain in the United States.',
    note: 'The fire-insurance atlas plate the whole site plan is traced from: every building outline, the lake, the piers and the shoreline.',
    near: [],
    topic: 'layout',
  },
];
