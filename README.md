# Dreamland

A walkable 3D reconstruction of Dreamland, the Coney Island amusement park that stood from 1904 until it burned in 1911.

This is the first **blockout**: plain massing models at the sizes found in period sources, laid out around the lagoon as the park stood in summer 1906. Facades and detail come next.

- [Research notes and build plan](docs/research.md)
- Site plan data with a confidence level on every building: [`src/siteplan.ts`](src/siteplan.ts)

## Run it

```sh
npm install
npm run dev        # http://localhost:5173
npm run build      # static site in dist/
npm run build:single   # one self-contained HTML file in dist-single/
```

## Controls

| Key | Action |
|---|---|
| Mouse | Look (click the view to capture the mouse; Esc frees it). If the browser refuses, drag to look. |
| Double-click | Walk to that spot |
| W A S D / arrows | Walk |
| Shift | Run |
| N | Day / night |
| L | Building labels |
| M | Map |
| E | Ride the Beacon Tower elevator (stand at the tower's foot) |
| 1–6 | Jump to a viewpoint |

On a phone or tablet: double-tap any spot to walk there, drag to look around, or steer with the joystick in the bottom-left corner.

## How it's built

- [three.js](https://threejs.org) with TypeScript and Vite. One unit is one foot. Origin is the Surf Avenue curb on the old West 8th Street centerline; +x is east, +z is south toward the ocean.
- `src/siteplan.ts` is the data: every building's footprint, height, color, a note from the sources, and whether its size is *measured*, *described* or a *guess*.
- `src/world.ts` turns the plan into geometry, outlines everything in bulbs for the night view (one point cloud), and defines the walkable floors (ground, footbridge, pier ramp and deck, top of the Chutes, tower deck).
- `src/player.ts` is the first-person walker with simple box collision.

Positions are still estimates. The next step is tracing building footprints from the 1907 Hyde and Bromley atlas plates and checking sightlines against period photographs.
