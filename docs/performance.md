# Performance

The walkthrough has to stay smooth on a laptop (the target is a recent MacBook
at 50+ fps) while every thread keeps adding detail. This page says where the
frame time goes, what the engine does to keep it down, and the budget every
change should stay inside.

## The budget check

```sh
npm run perf        # builds, then runs tools/perf.cjs
```

`tools/perf.cjs` opens the built site in headless Chromium, renders six
viewpoints by day and by night, and prints draw calls and triangles per frame,
split by pass (sun shadow map, lake reflection, main scene, AO normals, post).
It exits with an error if any view goes over `tools/perf-budget.json`. The
budget is for the default (medium) level; high and ultra are meant to go over
it (`node tools/perf.cjs --query quality=ultra` to see by how much: about 18 M
triangles at the busiest view).

| Budget | Limit | Typical now (Dec 2026) |
|---|---|---|
| Draw calls per frame | 4,000 | 300 (pier) to 3,200 (gate, Chutes top) |
| Triangles per frame, all passes | 11 M | 1.7 M (pier) to 8.8 M (bridge) |
| Shader programs | 160 | about 120 |

Draw calls and triangles don't depend on the machine, so the check is
repeatable anywhere. The milliseconds it prints come from a software GPU and
are only good for before/after comparisons on the same machine.

**Run it before pushing anything that adds geometry, materials, lights or
render passes.** If you go over, look at which pass grew.

## Rules of thumb for model code

- **Repeated things: share one geometry, or use `InstancedMesh`.** Static
  meshes are merged per material and map cell by `src/look/batch.ts`, so many
  small static meshes are fine, but each distinct material in a cell is one more
  draw call in every pass. Reuse materials (`mat(color)` caches by color)
  rather than making a new one per mesh.
- **Keep segment counts sane.** A 64-segment cylinder 200 ft away is wasted.
  Curved ornament far from the walks doesn't need more than 12 to 16 segments.
  Far-off copies are simplified automatically (below), but the near copy is
  drawn in full in the shadow map, the reflection and the AO pass too.
- **Anything animated needs `userData.dynamic = true`** (on it or a parent),
  or the batcher merges it and it stops moving.
- **Don't add lights.** Every `PointLight` is evaluated for every pixel of every
  lit material, and switching lights on or off recompiles every shader (the
  pause on N). The night glow is a baked map of the bulb positions instead
  (`src/look/surfaces.ts`).
- **Slow procedural textures** (per-pixel noise on a canvas) go in
  `later()` from `src/look/idle.ts`: return the texture at once and paint it
  after the first frame. See `alpsPanorama()` in `src/models/switzerland.ts`.
- **Load-time sculpting** (marching cubes, SDFs) should be cached per
  resolution and kept under ~300 ms in the headless profile.

## What the engine does

| Where | What |
|---|---|
| `src/look/batch.ts` | Merges static meshes per material per 220-ft map cell, so frustum culling still works and draw calls drop several-fold. |
| `src/look/lod.ts` | Each merged cell over 2,500 triangles becomes a `THREE.LOD` with two copies simplified by meshoptimizer (0.35 ft and 1.6 ft error), switched at about 1.5 px of on-screen error. Made after the first frame in idle time. |
| `src/look/crowd.ts`, `src/look/figures.ts` | Four figures (man, woman, boy, girl) at four detail levels: about 11,000 triangles within 24 ft, 2,800 to 80 ft, 650 to 270 ft, 200 to 950 ft, none beyond. That is at most 16 draw calls per pass for the whole crowd: hats, whiskers, canes and parasols are all part of the figure, and each person hides the ones they don't have. People past 270 ft cast no shadow. |
| `src/look/water.ts` | The lake mirror is drawn once per frame (not again in the AO pass), and only objects whose mirror image can fall on the lagoon from where you stand are drawn into it. Its resolution is capped near one texel per CSS pixel. |
| `src/look/index.ts` | The sun's shadow map is drawn once per frame (three.js would otherwise redraw it for the AO pass). |
| `src/look/sky.ts` | The clouds are ray-marched into a sky map one small tile per frame (a full refresh takes about a second), never per screen pixel. The dome, the sea and the stars just look the map up. |
| `src/look/rain.ts` | All rain is one instanced draw call and all splashes another, only while it rains. A roof map (heights seen from above, drawn once after load) keeps rain and wet ground out from under roofs. |
| `src/look/adaptive.ts` | Adaptive resolution: under ~48 fps it lowers the pixel ratio, at 1x it turns off AO, and below that it goes down to 0.65x; it creeps back up when there is headroom. `?fps` shows frame time and resolution; `?res=fixed` turns it off. |
| `src/look/quality.ts` | Four graphics levels, chosen in the toolbar's Graphics menu and remembered in localStorage (or `?quality=low|medium|high|ultra`). Auto picks low on phones, medium on computers. High and ultra raise shadow resolution and area, AO samples and buffer size, reflection resolution, texture size, crowd size and the LOD switch distances; ultra also supersamples. |
| `src/main.ts` | Shaders are compiled with `compileAsync` (parallel where the browser allows) before the first frame. |

## Profiling tips

- `?fps` on the live site for frame time and the current resolution.
- `?nobatch` turns the batcher off (and so LOD) to compare.
- Chrome DevTools > Performance, with "Screenshots" off, shows whether a slow
  frame is JavaScript (crowd and flag updates, LOD selection) or GPU.
- The test hook `window.dreamland.settle()` (with `?static`) waits for the
  deferred work, so render scripts see the finished LODs and textures.
