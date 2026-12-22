# Dreamland

A walkable 3D reconstruction of Dreamland, the Coney Island amusement park that stood from 1904 until it burned in 1911.

This is the first **blockout**: plain massing models at the sizes found in period sources, laid out around the lagoon as the park stood in summer 1906. Facades and detail come next.

- [Research notes and build plan](docs/research.md)
- Site plan data with a confidence level on every building: [`src/siteplan.ts`](src/siteplan.ts)

**Play it online:** https://bdkent.github.io/dreamland/ (rebuilt and deployed by GitHub Actions on every push to `main`, see `.github/workflows/pages.yml`).

## Run it

```sh
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/
npm run build:single   # one self-contained HTML file in dist-single/ (local use only: its inlined images fail the artifact sharing review, so publish dist/ as a multi-file artifact)
npm run map        # redraw the aerial picture behind the maps; run after moving or rebuilding buildings
npm run perf       # draw-call and triangle budget check (docs/performance.md)
```

## Controls

| Key | Action |
|---|---|
| Mouse | Look (click the view to capture the mouse; Esc frees it). If the browser refuses, drag to look. |
| Double-click | Walk to that spot |
| W A S D / arrows | Walk |
| Shift | Run |
| N | Day, dusk, night |
| L | Building labels |
| M | Map |
| E | Ride the Beacon Tower elevator (stand at the tower's foot) |
| R | Ride the attraction you are standing at (Chutes top deck, Air Ships station, Miniature Railway station, Hell Gate front, Creation doorway, Venice moorings inside the canal hall, Switzerland front); R again to get off. Go To → Rides boards from anywhere |
| 1–6 | Jump to a viewpoint |

On a phone or tablet: double-tap any spot to walk there, drag to look around, or steer with the joystick in the bottom-left corner.

## How it's built

- [three.js](https://threejs.org) with TypeScript and Vite. One unit is one foot. Origin is the Surf Avenue curb on the old West 8th Street centerline; +x is east, +z is south toward the ocean.
- `src/siteplan.ts` is the data: every building's footprint, height, color, a note from the sources, and whether its size is *measured*, *described* or a *guess*.
- `src/world.ts` turns the plan into geometry, outlines everything in bulbs for the night view (one point cloud), and defines the walkable floors (ground, footbridge, pier ramp and deck, top of the Chutes, tower deck).
- `src/player.ts` is the first-person walker with simple box collision.
- `src/look/` is the scene-wide look, applied after the world is built so building modules keep using plain `mat(color)` calls:
  - `surfaces.ts`: painted staff plaster (a world-space detail map, so no UVs are needed), gold leaf, and textured ground (boardwalk planks, Belgian block on Surf Avenue, sand, gravel). Ground materials opt in with `material.userData.surface`. At night every surface picks up warm light from a top-down map of the actual bulb positions.
  - `atmosphere.ts`: sky, sun and shadows for a July afternoon, a sunset with the bulbs coming on, and night; the sun's shadow box follows the viewer.
  - `water.ts`: the lake is a mirror (the tower and every bulb reflected), the ocean reflects the sky and has surf running up the beach.
  - `crowd.ts`, `boats.ts`, `flags.ts`: about 1,400 people in 1906 dress (450 on phones), the two Chutes boats running their full cycle with spray, and the 45-star flag of 1906 on every roof.
  - `batch.ts`: merges static meshes per material and map cell, which cuts draw calls about five-fold. **If a module animates something, set `userData.dynamic = true` on it** (or a parent) so it is not merged.
  - `lod.ts`, `adaptive.ts`, `idle.ts`: automatic level of detail for the merged world, adaptive resolution, and work deferred until after the first frame. See [docs/performance.md](docs/performance.md) for the budget (`npm run perf`) and rules of thumb.
  - `quality.ts`: phones get smaller shadow maps, a cheaper lake reflection, fewer people and half-resolution bloom. Force a tier with `?quality=low` or `?quality=high`.

Positions are still estimates. The next step is tracing building footprints from the 1907 Hyde and Bromley atlas plates and checking sightlines against period photographs.
