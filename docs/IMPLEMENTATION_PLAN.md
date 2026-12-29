# Implementation plan

The owner chose: ear explorer plus hearing for the first demo, Dhingra as chapter map with original content, no fixed demo date. Exit checks are in `ACCEPTANCE_CRITERIA.md`.

## Phase 0: research. Done, with gaps
Open items are at the end of `RESEARCH.md` and in `BUILD_STATE.md`.

## Phase 1: assets
1. Set up Node and Python. Run the pipeline tests.
2. Download the Delta colour set (17.4 MB). Inspect every file.
3. Render each original mesh alone and all together. Check names, size and neighbours by eye.
4. Fill in `ASSET_PROVENANCE.md`. Correct `structures.json` if a file is not what its name says.
5. Build GLB files. Compare original and simplified renders side by side.
6. Ask the owner about DELTA.zip (14 GB), needed for bone, ear canal and CT. If yes, prepare the ear canal and a cropped temporal bone, and prove they share the frame.

Until step 6 is approved, the demo starts at the eardrum. That is acceptable and must be stated in the app.

## Phase 2: explorer
Build in this order, checking screenshots after each:
1. Scene, camera, both looks, light and dark.
2. Selection store. Click on the model, tree and search all select the same structure.
3. Show, hide, isolate, transparency, reset, focus, preset views. Name presets "View 1" and so on until orientation is confirmed; after that use lateral, superior and so on.
4. Labels with leader lines that do not overlap.
5. Three clipping planes. Call them X, Y and Z until orientation is confirmed; after that sagittal, coronal and axial.
6. Point-to-point measurement in mm, only after units are confirmed.
7. Exploded view with its permanent label.
8. Classroom mode, phone layout, text fallback, missing-asset and no-WebGL states.
9. Sources page.

## Phase 3: hearing journey and guided tour
Use `data/lessons.draft.json`. Rewrite only with a source.

| Step | Shown in 3D | Shown as 2D schematic |
|---|---|---|
| 1 Sound in the canal | Ear canal, if available | Pressure wave |
| 2 Eardrum moves | Tympanic membrane, small movement | |
| 3 Ossicles move | Malleus, incus, stapes as rigid bodies | |
| 4 Stapes at the oval window | Stapes and scala vestibuli | |
| 5 Fluid and basilar membrane | Scalae highlighted | Unrolled cochlea with travelling wave |
| 6 Pitch by place | Scalae highlighted | High pitch at base, low at apex |
| 7 Hair cells and nerve | Cochlear nerve highlighted | Hair cell sketch |

Controls: play, pause, previous, next, and a pitch slider that drives only the 2D schematic. Movement is exaggerated and labelled. Do not show displacement numbers. Sound is off by default; if added, use generated tones at a safe level.

### Added on 29 December 2026: diseases first
The owner made diseases the main priority, and approved real photographs and a management step.

- Seven disease lessons: otitis externa, acute otitis media, otitis media with effusion, chronic suppurative otitis media (mucosal), cholesteatoma, otosclerosis, facial nerve palsy.
- The model always shows a healthy ear, and says so. The disease appears only in photographs of real patients and in labelled drawings.
- Management is limited to general principles, with sources. No doses, and no advice for a patient.

## Phase 4: assessment
- Spotters made from the registry: "Name this structure" and "Find the incus". Only `available` structures.
- MCQs from `data/questions.draft.json` with explanation and source.
- Results stay in the browser, with a clear button. Show "Practice only. This does not certify a skill."

## Phase 5: demo
1. Full audit: function, visuals, keyboard, axe, performance on the real demo machine.
2. Offline test with Wi-Fi off.
3. A five-minute demo script, plus a screen recording as backup.
4. Send the faculty review packet. Put any answers into the app.

## Deferred, with the reason
| Item in the brief | Reason |
|---|---|
| Imaging Lab | Needs DELTA.zip volumes and more tooling |
| Clinical Lab | Needs faculty review and licensed disease data (S14, S15 are candidates) |
| AI Tutor | Needs approved sources first. Then a local, optional retrieval model with citations and structure IDs |
| Faculty Studio, Student Progress | Need accounts and a server |
| Semicircular canals, balance | Phase 1 found three loops inside ScalaVestibuli.ply that look like the canals. Wait for faculty to confirm the name |

Do not add empty pages for these. One "Planned" list on the Sources page is enough.
