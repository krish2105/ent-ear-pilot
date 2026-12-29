# ENT Ear Pilot: working rules

A browser-based, interactive 3D ear for MBBS students, to be shown live to a medical college dean. It is an educational prototype awaiting faculty validation.

## Read first
1. `docs/BUILD_STATE.md`: where the work stands. Update it at the end of every session.
2. `docs/IMPLEMENTATION_PLAN.md`: phases, scope, and what is deferred.
3. The other files in `docs/` when a task touches them. `docs/ORIGINAL_BRIEF.md` is the owner's full brief. Where a later document narrows the scope, the later document wins.

## Rules that are never relaxed
- **Never invent anatomy.** Every 3D structure comes from a file listed in `docs/ASSET_PROVENANCE.md`. No primitives, no generated meshes, no text-to-3D. Test shapes stay inside tests.
- **If a structure is `unavailable` in `data/structures.json`, the app says so.** Do not model it by hand. A 2D schematic is allowed when labelled "Schematic, not to scale".
- **One specimen.** All ear structures come from OpenEar Delta. Never move one structure on its own, except in the exploded view, which carries a permanent "Displaced educational view" label.
- **The auricle is from another person.** Always show the composite label with it.
- **Never mirror a mesh.** It swaps left and right. Side and orientation stay "unverified" until a person confirms them.
- **No fabricated facts, references, sign-offs, test results or performance numbers.** Report only what was run.
- **Medical text starts as `draft_needs_faculty_review`.** Only a named faculty member changes that status, never you.
- **Dhingra is a chapter map only.** Do not copy, closely paraphrase, scan, or load its text or figures. Do not fetch online copies.
- **No patient data. No diagnosis or treatment advice in the app.**
- **No paid APIs or services.** Everything must run offline once built.
- **No fake controls.** If a control is not working, it is not in the UI.

## Ask the owner before
- Any download over 500 MB (OpenEar Delta is 14 GB)
- Adding a dataset whose licence is not already in `docs/LICENSING.md`
- Deploying, publishing, or creating a public repository
- Any medical decision that the sources do not settle

## Technical facts already tested (29 Dec 2026)
- The versions in `package.json` install and build together on Node 22. **Keep `three` on 0.187**: `postprocessing` 6.39.6 does not accept 0.188.
- `useGLTF` reads Meshopt files without a network. Avoid Draco, because drei loads its decoder from a CDN by default.
- 1 scene unit = 1 mm. Camera near/far must suit an object a few centimetres wide.
- The pipeline converts vertex colours to linear for glTF. Do not convert again in the app.

## Commands
```
npm ci
python3 -m venv .venv && source .venv/bin/activate
pip install -r pipeline/requirements.txt
npm run assets:test      # pipeline tests
python pipeline/download_assets.py delta-colour
npm run assets:inspect   # what is really in the files
npm run assets:build     # GLB + manifest
npm run dev | typecheck | build | test | test:e2e
```
The pack ships without `src/`, `vite.config.ts` or `tsconfig.json`. Create them in Phase 2.

## How to work
- One phase at a time. Finish its exit checks in `docs/ACCEPTANCE_CRITERIA.md`, then stop and report.
- Judge visuals from real screenshots in light and dark mode, not from code.
- Commit after each working step.
- Reply to the owner in short, simple English or Hinglish, matching his message.
