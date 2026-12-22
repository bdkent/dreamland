# Dreamland (Coney Island, 1904–1911): research for a 3D walkthrough

**Bottom line:** There is enough surviving evidence to build a convincing, walkable Dreamland. The overall site, the lagoon, the Beacon Tower, the entrance, the Chutes and the pier have published dimensions, and nearly every major facade was photographed (many as high‑resolution 8x10 glass negatives). What is thin is (a) exact building footprints, which period fire‑insurance atlases can fill in, and (b) interiors, which we will have to interpret. The recommended build target is the park **as it stood in summer 1906**, as a **browser app built on three.js**.

---

## 1. Which Dreamland? Pick a year

Dreamland changed every season, so a model has to commit to one moment.

| Season | What changed | Notes |
|---|---|---|
| 1904 | Opens May 15. All white with gold trim. Submarine ride, Leap‑Frog Railway built but not running. | Best documented by the 1904 *Glimpses of the New Coney Island* viewbook. |
| 1905 | Creation (with the giant winged angel over the Surf Ave gate), Hell Gate replaces the submarine ride, Roman hippodrome track around the lagoon, Japanese theater, Hiram Maxim's Airships north of the tower. | Most Detroit Publishing photographs are c.1905. |
| 1906 | Pier rebuilt. San Francisco earthquake show, Moqui village, rebuilt Creation, "Touring New York". | **Recommended target**: has the iconic 1905 additions plus the rebuilt pier, and is well photographed. |
| 1907 | "The Orient" (a 200 ft staff arch) replaces the southwest‑corner shows. Administration building. | |
| 1909–10 | Big revamp: wisteria pergola replaces the hippodrome, circus ring near the tower, bathhouses. | |
| 1911 | Repainted red and cream. Ballroom moved to Surf Ave. Burned May 27, 1911. | A "fire night" mode is a possible later feature. |

## 2. The site

- **Boundaries:** Surf Avenue on the north, the Atlantic on the south. Two former McKane lots, each **262 ft** of Surf Avenue frontage, joined across the demapped **West 8th Street** (60 ft wide, ~850 ft deep, a rail terminal at the Surf Ave end and an iron pier at the ocean end). Combined frontage is therefore roughly **580–600 ft**.
- **Depth:** about **800–1,000 ft** from Surf Avenue to the beach, plus the pier and chutes out over the water.
- **Area:** about 14–15 acres (it was advertised as 39, which was promotion).
- **Today:** the New York Aquarium (1957) occupies most of the site, so modern satellite imagery and street geometry give a reliable base map for Surf Avenue, W 8th Street and the shoreline. (The 1904 shoreline was further inland than today's; check against the period atlas.)

## 3. Layout

A horseshoe of show buildings around a central rectangular court holding the **lagoon**, with the **Beacon Tower** at the north (land) end of the lagoon and the **Shoot‑the‑Chutes** at the south (ocean) end. Two promenades, **east** and **west**, run down either side of the lagoon from Surf Avenue to the beach.

```
                      SURF AVENUE  (north)
  +----------------------------------------------------------------+
  | Baby       Our Boys   [MAIN ENTRANCE   Bostock's      Creation  |
  | Incubators in Blue     arch 150 ft]    Arena (NE)     (1905)    |
  |                                                                 |
  |  W  Under & Over        [Airships 1905]                  E      |
  |  E  the Sea         +-----------------------+            A      |
  |  S  (man-of-war)    |   BEACON TOWER 375 ft  |   Canals of        |
  |  T                  +-----------------------+   Venice           |
  |     Hell Gate         |                    |   (250 x 80)  P     |
  |  P  Electricity       |      LAGOON        |               R     |
  |  R  Building          |   130 ft x 300 ft  |   Coasting    O     |
  |  O  Destruction       |                    |   Through     M     |
  |  M  of Pompeii        |  (footbridge, S)   |   Switzerland       |
  |     Lilliputia (SW)   +--------------------+   Fighting the      |
  |                        SHOOT-THE-CHUTES       Flames (S end)     |
  |  Pier entrance         (2 ramps, out to sea)  Japanese café (SE) |
  +---------------------------------------------------------------- +
        IRON PIER: ballroom    BEACH    Leap-Frog Railway
        (upper deck)                   (to New Iron Pier)
                         ATLANTIC OCEAN  (south)
```

This diagram is a schematic built from written descriptions, not a measured plan. Positions marked are stated in at least one source; spacing between them is a guess until we have the atlas plates (section 6).

### Working coordinates for a first blockout

Origin at the Surf Avenue curb on the centerline of old West 8th Street. +x east, +z south (toward the ocean). Feet.

| Element | Estimate | Confidence |
|---|---|---|
| Park frontage | x −292 … +292 | Good (two 262 ft lots + 60 ft street) |
| Beach line | z ≈ 850–900 | Medium |
| Main entrance arch | 50 w × 75 h × 150 deep, on Surf Ave | Good (dimensions); position medium |
| Beacon Tower | 50 × 50 base, centered near x 0, z ≈ 450 | Height good; position medium |
| Lagoon | 130 × 300, x −65…+65, z ≈ 500…800 | Size good; position medium |
| Chutes | 2 side‑by‑side ramps, ~280–316 ft long, top ~96 ft high, running from beyond the beach down north into the lagoon | Good |
| Pier | iron pier off the foot of W 8th, two decks; ballroom 100 × 250 ft, 50 ft ceiling, on the upper deck | Size good; length conflicting |

## 4. Buildings and attractions

| Attraction | Where | What it looked like | Size |
|---|---|---|---|
| **Beacon Tower** | North end of lagoon | Modeled on the Giralda in Seville. "French Renaissance" in some accounts. Pure white with gold; large arches, bas‑reliefs by Perry Hinton; ball‑and‑eagle finial; rotating searchlight on top; two elevators (no stairs) to an observation deck with a ~50‑mile view; held 600,000 gal water tanks for the Chutes and fire service. | 50 × 50 ft base; **375 ft** tall (370 and 275 also appear; 375 is the majority figure) |
| **Main entrance** | Surf Ave | 1904: proscenium‑style arch with gold‑decorated columns and a figure on top. From 1905 (per the 1908 photograph "Entrance to Dreamland, Coney Island"): a huge pointed arch with a carved, scalloped border; inside its left side a colossal winged woman (cast from the St. Louis *Creation* figure) with arms raised to her bowed head and wings sweeping up over the arch; carved clouds and a sunburst of electric rays with a DREAMLAND sign on the crown; a great curved shell behind. | Passage 150 deep × 50 wide × 75 high |
| **Creation** (1905) | Surf Ave, by the east promenade | Huge domed building for the Creation show. The winged figure cast from the St. Louis original stood in the main entrance arch (see above). | 150 × 200 ft, 90 ft tall; figure ~40 ft tall, ~80 ft wingspan |
| **Bostock's Arena** | Right of main entrance (NE) | Semicircular Grecian building; animal show. | — |
| **Our Boys in Blue** | Left of main entrance | Blue‑painted, semi‑medieval, turreted walls. | — |
| **Baby Incubators** | NW corner, near Surf Ave | German farmhouse: brick ground floor, half‑timbered upper floor. | — |
| **Canals of Venice** | East promenade | Largest building; facade a reduced Doge's Palace; inside, gondolas through a night‑time Venice. | 250 × 80 ft |
| **Fighting the Flames** | South end of east promenade | A street of facades and a six/seven‑story "hotel" of iron set on fire nightly; bleachers for 1,500. | 250 ft facade (one source: 520 × 250 ft lot) |
| **Coasting Through Switzerland** | East side | Art Nouveau front with a golden proscenium arch; scenic railway inside. | Arch 60 × 30 ft |
| **Japanese building / tea garden** | SE, on the beach | Building with a central tower; housed Santos‑Dumont Airship No. 9 for a time. | — |
| **Under and Over the Sea** (1904) | West promenade near the tower | Built like a man‑of‑war with turrets, guns and lifeboats. | — |
| **Hell Gate** (1905) | West side | Open front with a huge Satan figure whose bat wings span the full facade; a 50 ft whirlpool visible from the queue; dark‑red papier‑mâché interior. The 1911 fire started here. | Whirlpool 50 ft |
| **Electricity Building** | West side | Facade shaped like a dynamo armature, brilliantly lit. | — |
| **Destruction of Pompeii** | West side | Classical Greek temple front. | — |
| **Lilliputia** (Midget City) | SW corner, near the pier entrance | A half‑scale German‑style village. | 80 × 175 ft area |
| **Shoot‑the‑Chutes** | South end of lagoon | Double chute, two 20‑person boats, from a structure out over the beach down into the lagoon. | 316.5 ft long, 96 ft high |
| **Leap‑Frog Railway** (1905) | Over the ocean, between the Chutes and New Iron Pier | Two 40‑person cars on one track that pass over each other. | ~500 ft pier |
| **Pier ballroom & restaurant** | Iron pier, upper deck | Cream‑white with mahogany rails, windows on three sides, a seashell canopy over the orchestra, balcony all round; arcades ("Dreamland's Bowery") on the lower deck. Ocean Breeze restaurant just inland. | Ballroom 100 × 250 ft, 50 ft ceiling, 10,000 bulbs; restaurant 60–100 × 240 ft |
| **Lagoon furniture** | Around the lagoon | Ornate columns topped with glass globes; carved lions at each end; a wide arched footbridge at the south end. | — |

## 5. Look and lighting

- **Materials:** wood and lath frames covered with **staff** (plaster of Paris with hemp fiber), painted to read as stone; 1,700 tons of asbestos fireproofing.
- **Color (1904–1910):** predominantly **pure white with gold** accents, some green and yellow. Deliberately contrasted with Luna Park's red‑and‑white. 1911 went red and cream.
- **Night:** the park was famous for light. Claimed **1,000,000 bulbs** (Luna had 250,000); the tower alone carried 44,700 to 100,000 bulbs outlining every edge, plus a sweeping searchlight. Incandescent bulbs of the era were small, warm (around 2,000–2,400 K), and strung along cornices, arches and ribs. This is what makes Dreamland look like Dreamland at night, and it is very achievable in a real‑time engine (see section 7).

## 6. Sources worth pulling next

**Maps (for real footprints).** These are the single most important missing input.
- E. Belcher Hyde, *Atlas of the Borough of Brooklyn*, 1907, **Plate 29**, "Coney Island … (Dreamland & Steeplechase Park)". NYPL Digital Collections item `cece3980-c5f7-012f-ffa9-58d385a7bc34`.
- G. W. Bromley, *Atlas of the Borough of Brooklyn*, 1907, **Plate 28** (NYPL ID 1517413).
- Sanborn *Insurance Maps of Brooklyn*, 1904–1908 series, Library of Congress (`sanborn05791_*`; the Coney Island volume sheets need identifying).
- W. J. Ennisson, *Maps of Coney Island*, 1905, Brooklyn Historical Society (B A‑1905.Fl), with an attractions index.
- Blanchard Press, *Bird's‑Eye View of Coney Island*, c.1905, Museum of the City of New York X2011.34.2086.

**Photographs (for facades and massing).**
- Library of Congress / Detroit Publishing Co. 8x10 glass negatives, c.1903–1910 (high resolution, many reproduced on Shorpy).
- NYPL Digital Collections: many Dreamland postcards and stereoviews ("Entrance to Dreamland", "Dreamland, Coney Island", etc.).
- *Glimpses of the New Coney Island* viewbook, 1904 (NYU Brooklyn Historical Society and Columbia Avery Library copies; Coney Island History Project has page scans).
- Museum of the City of New York collections; The Henry Ford's "Coney Island, circa 1905" photographs; Brooklyn Public Library and Brooklyn Museum digital collections.
- Edison/Biograph actuality films from 1904–1905 (e.g. the Creation angel being installed, Coney Island at night) show movement and lighting.

**Books.** Immerso, *Coney Island: The People's Playground* (2002); Denson, *Coney Island Lost and Found* (2002); Kasson, *Amusing the Millions* (1978); Parascandola (2014); Berman / MCNY, *Coney Island* (2003); Register, *The Kid of Coney Island* (on Fred Thompson, for Luna context).

**Web summaries used here.** [Wikipedia: Dreamland (Coney Island, 1904)](https://en.wikipedia.org/wiki/Dreamland_(Coney_Island,_1904)); [Westland: Coney Island – Dreamland](https://www.westland.net/coneyisland/articles/dreamland.htm); [Heart of Coney Island: Dreamland](https://www.heartofconeyisland.com/dreamland-coney-island.html); [Coney Island History Project: The Tower at Dreamland](https://www.coneyislandhistory.org/node/262); [Princeton Graphic Arts: Dreamland's Big Statue](https://graphicarts.princeton.edu/2016/02/16/dreamlands-big-statue); [Themed Attraction: Coney Island sends guests to hell](https://www.themedattraction.com/coney-island-sends-guests-to-hell/); [Shorpy: Dreamland Twilight 1905](https://www.shorpy.com/node/7912); [NYPL: Coney Island maps](https://www.nypl.org/blog/2008/06/14/coney-island-maps); [Brooklyn Historical: Maps of Coney Island, 1905](https://mapcollections.brooklynhistory.org/?p=1377).

### Conflicts between sources

| Fact | Values found | Use |
|---|---|---|
| Tower height | 375, 370, 275 ft | **275** (Dec 2026 revision). Measured off the 1905 Detroit photographs the tower is about 4.5 times as tall as it is wide; with the atlas's 50 ft base that is 230–275 ft, so 375 cannot be right with that base. Was 375 (majority figure). |
| Tower bulbs | 44,700 / 100,000 | Doesn't matter visually; outline every edge |
| Tower position | "at north end of lagoon" / "in the center of the lagoon" / "fourth side of the court" | North end of lagoon, facing the Chutes across the water (matches photos) |
| Pier length | ~500 ft / "nearly half a mile" / "nearly 2,000 ft" | Check against the atlas |
| Chute length | 280, 300, 316.5 ft | 316.5 (most specific) |
| Main entrance location | near W 6th St / centered | Check against the atlas |

## 7. Technology recommendation

**Build it for the browser with three.js. The web is not too limiting for this.**

- **Engine:** [three.js](https://threejs.org) with its WebGPU renderer, which falls back to WebGL 2 automatically. WebGPU is now on by default in Chrome, Edge, Firefox and Safari 26, so a modern browser on a laptop can handle a scene of this size with good lighting. TypeScript + Vite for the app.
- **Modeling:** Blender. Dreamland's architecture is highly repetitive (columns, arches, cornices, domes, turrets, balustrades), so we build a **kit of reusable staff‑ornament pieces** and assemble buildings from them, partly with scripts. Export glTF/GLB with mesh and texture compression (meshopt/Draco, KTX2) so the whole park loads in tens of MB.
- **Walking:** first‑person controls (WASD + mouse with pointer lock; on‑screen joystick on phones), collision against simple proxy shapes, eye height ~5.5 ft, so the 375 ft tower feels as tall as it should.
- **Light:** day mode with a sun/sky and ocean shader; night mode where the bulbs are drawn as **GPU‑instanced emissive points** along building edges (hundreds of thousands are cheap this way) plus a bloom post‑effect and the tower searchlight. This is the signature feature.
- **Later options:** WebXR so it can be walked in a VR headset from the same URL; a narrated "guided tour" path; historical photo overlays at the spots they were taken from; a 1911 fire mode.

**Alternatives considered.**
- *Babylon.js*: equally capable; three.js has the larger ecosystem and more examples for this kind of scene. Either would work.
- *Unreal Engine 5 / Unity*: better for photoreal desktop or VR, but web export is weak (Unreal has none; Unity's WebGL builds are large and slow to load). Worth revisiting only if we later want a cinematic, photoreal desktop version; Blender assets would carry over.
- *Gaussian splatting / photogrammetry*: needs many photos of the same object from different angles, taken at the same time. Historic photos don't give us that, so it doesn't fit.
- *AI image‑to‑3D tools*: can rough out sculptural props (the Creation angel, lions, the Satan figure) from photos, but not accurate architecture. Useful as a helper, not as the base.

## 8. Proposed build plan

1. **Base map.** Georeference the 1907 Hyde/Bromley plates over a modern map; trace building footprints, the lagoon, pier and shoreline into a JSON site plan.
2. **Blockout walkthrough.** Gray boxes at the sourced sizes, the lagoon, tower and chutes, first‑person controls, day/night toggle. Walk it to check scale and sightlines against photos.
3. **Hero assets.** Beacon Tower, main entrance, lagoon and chutes first, since they appear in the most photos and define the place.
4. **Facade pass.** Each promenade building from its photos, using the ornament kit.
5. **Lighting and atmosphere.** Bulb outlines, bloom, searchlight, ocean, crowds and sound later.

## 9. What we need from you

- The NYPL, Library of Congress and Wikimedia Commons sites are blocked by this workspace's network settings, so I could read their catalog pages through search but could not download the map plates or full‑resolution photos. Either allow those hosts for the environment (`digitalcollections.nypl.org`, `iiif.nypl.org`, `www.loc.gov`, `tile.loc.gov`, `commons.wikimedia.org`, `upload.wikimedia.org`) or upload the images you already have.
- Any photos or books from your own collection would help, especially aerial views and anything showing the west promenade, which is the least photographed side.

## 10. Site plan from the 1907 atlas

The building outlines in `src/siteplan.ts` are now traced from E. Belcher Hyde, *Atlas of the Borough of Brooklyn*, 1907, Plate 29 ([NYPL](https://digitalcollections.nypl.org/items/cece3980-c5f7-012f-ffa9-58d385a7bc34)); the scan is in `docs/sources/hyde-1907-plate29.jpg` and the conversion in `tools/atlas_trace.py`.

- **Scale:** the plate's bar gives 100 ft ≈ 39.6 px in this scan, about 2.5 ft per pixel.
- **Grid:** the park's buildings sit on a grid turned about 7.5° from the scan's vertical. The model's x axis follows that grid, with x = 0 on the line through the tower and the lake. Surf Avenue runs about 6° off the park grid, so it is drawn at an angle.
- **What the plate shows (c. 1907):** Bostock's Arena, a round building about 165 ft across, at the north centre facing the tower; Creation on Surf Avenue to its east, with Pike's Peak Railway beyond; the Air Ship ride and the Tower on the central axis; the LAKE, about 115 × 250 ft of water, inside an oval track with a CIRCUS RING at its north end; on the west, Office, Hell Gate, Electricity (brick) and End of the World, with a Scenic Railway along the whole west edge; on the east, a row of SHOWS, Canals of Venice, Coasting Through Switzerland, Roller Skating and a Bathing Pavilion. Out over the water: the Ball Room pier with booths and restaurant, the Shoot-the-Chutes pier, the Leap-Frog Railroad, and the Iron Pier next door.
- **Checks against the written sources:** the tower comes out 428 ft from Surf Avenue (estimated 425 before), and the lake and Chutes line up on the same axis, as the photographs show.
- **Names the plate doesn't give:** some buildings are drawn but unnamed. Baby Incubators, Our Boys in Blue, Lilliputia, Fighting the Flames, Destruction of Pompeii and the Japanese Tea Garden are placed in unnamed footprints in the parts of the park where written sources put them. Each is marked `guess` in the site plan.
- **Around the park** (`src/models/town.ts`, `forecourt.ts`, `piers.ts`): the sidewalk, curb, telegraph poles and carved rockwork at the entrance follow the 1908 "Entrance to Dreamland" photograph; the low step round the angel's base is ours. The Leap-Frog station, its roofed walks and the roofed Iron Pier follow the 1907 panorama from the Chutes (LoC 6a12012); the Leap-Frog cars are interpreted from the description of bent rails over their roofs. The 300 ft Iron Tower is placed by sight lines from the 1904 and 1907 views from the Chutes. The buildings along Surf Avenue, the neighbors and the town are ordinary buildings of the period, not records of particular ones, and their signs name trades only. The park Office is a guess: no photograph shows it.
- **Main entrance:** the 1908 photograph shows the arch with hotels to its west and the ornate Creation front to its east, which fits the gap in the Surf Avenue frontage on the plate just west of CREATION.

## 11. Creation, Hell Gate and the Chutes (models)

- **Beacon Tower base** (`src/models/tower.ts`): open, not doored. The 1905 glass negatives taken square on from the Chutes and the lake (LoC 4a17571, 4a12418, 4a12420) look clean through the base to the café on the north side, between pale inner piers about 8 ft apart; the oblique views (4a12419, 4a12424) show a deep bulb-lined vault and daylight past the piers' outer sides. The opening is 0.42 of the tower's width and 1.4 times as tall as it is wide. The lake side has a bowed balcony, not steps. The stairs on the north and west sides and the elevator gates are guesses (a 1904 view shows stairs up to the terrace from the east walk).
- **Shoot-the-Chutes** (`src/models/chutes.ts`): two 18 ft slides on a braced timber trestle from a 96 ft station down into the south end of the lake, easing into a short dip at the foot; a cable incline between them returns the boats. The station has an arched mouth for each slide, SHOOT THE CHUTES across the front, a domed center tower and corner turrets. Two 20-passenger boats (about 24 x 7 ft, upturned bow, boatman at the stern) run a 53-second cycle: load, slide, skip across the lake, get towed back, hauled up. From the 1905 general views of the lake; the station's ornament is interpretation.
- **Hell Gate** (`src/models/hellgate.ts`): rebuilt from the souvenir book (*Coney Island: The People's Playground*, plates p.70 "Hell Gate" and p.55 "The West Walk"; the scans stay out of the repo) and the Bruce whirlpool patent (US 779,464). On the walk, a tall round-arched front with steps up into it and the bat-winged figure on top. Beside it, the whirlpool house: a rubble-faced drum with a moulded band, battlements, a shallow dome and a tapering lighthouse-like spire with a flag. A horseshoe arch lettered HELL GATE 10¢ opens on the raised, raked 50 ft whirlpool. Colors are interpretation, because the plates are black and white.
- **Creation** (`src/models/creation.ts`): the Surf Avenue end follows the 1908 "Entrance to Dreamland" photograph (plain tall wall, HUNTER RYE billboard, Zeller's pharmacy, Mutual Cigar Stores, Reid's ice cream at street level). The 90 ft ribbed dome and the CREATION lettering facing the park are interpretation of the published height.
- **Lake walkway** (`src/models/lakewalk.ts`): plates p.64 "Chutes and Bridge" and p.59 "The Tower from the Chutes" show that the atlas's footbridge is the south leg of a raised walkway on low arches that loops round the whole lake, with pipe railings and globe lamps. At the south end it spans the foot of the Chutes in two spans, with a pier between the slides, and the boats run under it. Modeled 12 ft wide with the deck at 12 ft and stairs up from the track (stair positions are a guess). `LAKE_WALK` in the site plan holds its size, and `FOOTBRIDGE` is now its south leg.

## 12. Interiors

What is known about the inside of each attraction (ride systems, routes, scene lists, sizes), two period patents that likely match Hell Gate and Creation, the enthusiast and period sources, and an image register with credits and rights for the in-world photo feature: see [`interiors.md`](interiors.md).

## 13. Real photographs in the walkthrough

The walkthrough shows the real images behind the model (toolbar **Photos**, or **P**): Library of Congress Detroit Publishing negatives (1904–05), H. C. White stereographs (1904), halftones from 1906–08 publications, Eugene Wemlinger's 1908 entrance photograph (Brooklyn Museum), the 1907 Hyde atlas plate, and two period patents that may explain the Hell Gate whirlpool and the Creation turntable.

- **Data:** `src/sources/catalog.ts` lists each image with title, date, creator, collection, reference, link and rights. Images are shrunk into `src/sources/img/` with `tools/prepare_source_image.py`.
- **In the park:** walking near a building with photos shows a chip ("2 real photos of Bostock's Arena"); camera markers stand where photographs were taken; "Stand where it was taken" moves you there and fades the photo over the 3D view with a slider. Camera spots and lenses are estimates read from the photographs.
- **Rights rule:** only public-domain images or ones marked "no known restrictions". The Wemlinger photograph is public domain: Brooklyn Public Library, which holds the Wemlinger collection with the Brooklyn Museum, marks those prints "Public domain". The Coney Island History Project scans of the 1906–07 souvenir book are watermarked and need permission, so they are left out.
- **Second image search (Dec 2026):** 12 more Library of Congress images added, including the only good views of the west walk (1908 halftone across the lake, c.1908 photo up the walk) and a c.1907 panorama of the whole park from the Chutes. Other finds and leads (Brooklyn Public Library's public-domain Eagle photographs, The Henry Ford's Detroit prints, *Staley's Views* 1908) are in the image register in `interiors.md`.
- **Fetching:** `tile.loc.gov` serves Library of Congress images directly (`.../pnp/det/4a10000/4a12000/4a12400/4a12418v.jpg`, ~1024 px) even though `www.loc.gov` blocks bots.
