# Technology

## Versions
Exact versions are in `package.json` and `package-lock.json`. On 29 December 2026 they were installed together, type-checked, built, and used to render and click a small scene in headless Chrome. That scene used test shapes, not anatomy.

| Part | Choice | Reason |
|---|---|---|
| App | React 19.3, TypeScript 7.1, Vite 8.4 | Fast, static output that runs offline |
| 3D | Three.js **0.187**, React Three Fiber 9.8, Drei 10.7 | Requested. 0.188 conflicts with `postprocessing` 6.39.6 |
| State | Zustand | One selection store shared by model, tree, label and lesson |
| Data checks | Zod | Bad registry or lesson data fails at start-up, not in class |
| Effects | N8AO ambient occlusion, tone mapping | Depth cue only. No bloom |
| Tests | Vitest, Playwright, axe | Logic, real clicks, accessibility |
| Assets | Python with trimesh, fast-simplification, and manifold3d for the bone crop. glTF Transform with Meshopt only if size becomes a problem | Repeatable and measurable |
| Blender | Optional, for UV or normal-map baking | Not needed for Phase 1 |
| 3D Slicer | Needed only if we open the CT volumes | Not needed for Phase 1 |

## Code layout
`lessons/` came in Phase 3 and `assessment/` in Phase 4.
```
src/
  engine/       canvas, lighting, materials, quality levels
  registry/     loads and validates structures.json and manifest.json
  state/        selection, visibility, camera, clipping
  explorer/     tree, search, labels, controls
  lessons/      guided tour and hearing journey player
  assessment/   spotters and MCQ
  sources/      provenance and credits page
  ui/           tokens, buttons, panels
```
Rules: `engine` never imports lessons. Lessons refer to structures by ID only. Every selection goes through one store action.

## Asset steps
1. `download_assets.py`: checks size and MD5, resumes, refuses large files without approval.
2. `inspect_meshes.py`: size, holes, loose parts, neighbour gaps.
3. `build_assets.py`: one shared transform, three detail levels, sampled deviation limit.
4. `node pipeline/review/render.mjs` (`npm run assets:review`): original against GLB, light and dark, plus design mockups. Needs Chrome.
5. Optional compression. Not used so far, because medium is already under the target:
   `npx gltf-transform optimize in.glb out.glb --compress meshopt --simplify false --join false --flatten false --instance false --palette false`
   Node names survived this step in testing, and names are how the app finds structures. Quantisation puts a scale on the node, so use world matrices for measuring.

## Performance
Measured on 29 and 30 December 2026 on an Apple M4 Pro, in Chrome run by the test tool, from a server on the same machine: `SPEED=1 npx playwright test --project speed --workers 1`. The demo laptop still has to be measured.

| Target | Value |
|---|---|
| First view of the model on local network | Under 3 s. **Measured about 1.5 s**, same machine, no network |
| Total model download, Delta colour set, medium detail | Under 8 MB. **Measured 7.16 MB**, of which the bone is 2.99 MB |
| Orbit on the demo laptop | 60 fps. **On the M4 Pro: 60 fps**, also with all 13 structures and one cut, at 1440 x 900 (double density) and 1920 x 1080 |
| Orbit on a mid-range phone | 30 fps. Not measured |

Use `frameloop="demand"`, `dpr={[1, 2]}`, lazy routes, and dispose of unused geometry. Always write measured results next to these targets.

## Later, only when the college needs accounts
FastAPI, PostgreSQL and LMS integration. The pilot needs no server; quiz history stays in the browser.
