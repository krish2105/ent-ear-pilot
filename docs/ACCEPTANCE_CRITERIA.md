# Acceptance criteria

Mark each: passed, failed, or not tested. Add evidence (test name, screenshot path, or measurement).

## Phase 1: assets
Checked on 29 December 2026.
- [x] Pipeline tests pass on the owner's machine. **Passed:** 16 of 16, macOS, Python 3.14.7
- [x] Every downloaded file matches its published checksum. **Passed:** colour set 13 of 13 by MD5. DELTA.zip parts 21 of 21 by the CRC-32 in the archive, because the published MD5 covers only the whole file
- [ ] Every file was opened and looked at; its name matches what it shows. **Partly:** all opened and rendered. ScalaVestibuli.ply shows more than its name. Dura and cochlear nerve need faculty. Table in `ASSET_PROVENANCE.md`
- [x] Neighbour gaps are plausible, so the files share one frame. **Passed:** 12 pairs, largest 0.418 mm, `assets/reports/inspection.md`. Both sets have the same coordinates
- [x] Units checked against overall size and the source documents. **Passed:** the CT in DELTA.zip is stored at 0.1252 per voxel, and the paper gives 125 micrometres, so 1 unit is 1 mm
- [x] Simplified meshes stay inside the deviation limit, and side-by-side renders were compared. **Passed:** medium 0.020 mm at most (limit 0.05), low 0.049 mm at most (limit 0.12). The cropped bone has its own limits, see `ASSET_PROVENANCE.md`
- [x] Original files are unchanged and kept in `assets/source`. **Passed:** MD5 checked after the build
- [x] Provenance table filled in, side marked unknown unless confirmed. **Passed**

## Phase 2: explorer
Checked on 29 December 2026 in installed Chrome on macOS: `npm run test:e2e`, 33 of 33 passed. Pictures: `docs/screenshots/phase2/`.

- [x] Clicking each available structure selects the right one (automated test for every ID). `selection.spec.ts` clicks the 3D picture for all 13
- [x] Model, tree, label and explanation always show the same selection. Checked in the same 13 tests, and from label, list and search
- [x] Every visible control does something, tested one by one. `controls.spec.ts` also fails if a button appears that the tests do not list
- [x] Changing look does not change geometry, scale or camera. Every label point stays within 0.01 pixel
- [x] Unavailable structures are listed as unavailable, with the reason. All 10 checked
- [x] Exploded view shows its label the whole time. Checked after 11 other actions, classroom included
- [x] Light, dark, phone (390 px) and projector (1920 x 1080) screenshots reviewed. Reviewed by Claude, not yet by the owner. The phone was an emulated size, not a real phone
- [x] Works without WebGL as tree and text. Chrome was started with 3D switched off
- [x] One missing model file does not break the page. Also checked with all model files missing

## Phase 3: learning
- [x] Each lesson has an objective, NMC code, source and review status. All 12 lessons and 54 steps checked, in the data (`lessons.test.ts`) and on the screen (`lessons.spec.ts`)
- [x] "Schematic motion" label is visible throughout the animation. Sampled 12 times during play, over the three steps where the model moves
- [x] No number or claim without a source. Every step names at least one source with a link, and the app refuses to start if one is missing. That the sources are read correctly still needs a faculty member
- [x] Reduced-motion version works. A still moved position replaces the animation, and two pictures 0.4 s apart were identical

## Phase 4: assessment
- [x] Spotters never ask about an unavailable structure. 1,000 random rounds checked in `quiz.test.ts`. Scala vestibuli, dura and cochleovestibular nerve are left out too, because their names are not confirmed. A model file that fails to load is not asked for either
- [x] Scoring tested, including all wrong and all right. All four quizzes in unit tests, the disease questions also on the screen
- [x] Every MCQ has one correct answer, an explanation and a source. 25 questions checked by test for four different options, one marked answer, explanation and source link. That no other option could also be right was judged by Claude from the sources, and needs faculty

## Phase 5: demo
- [x] Runs with Wi-Fi off, and no request leaves the machine. Tested with every outside address blocked by macOS (`demo/offline.sb`). In the same block, two outside addresses could not be reached. Still try it once with Wi-Fi really off on the demo laptop
- [ ] Frame rate and load time measured on the demo machine and written down. **Partly:** 60 frames/s and 1.5 s on a MacBook Pro M4 Pro, 30 Dec 2026. The owner has not said yet if this is the demo laptop
- [x] Keyboard-only run completed; axe shows no serious issues. The whole demo path by keyboard in `demo.spec.ts`. Axe finds nothing in dark and light mode. No screen reader was tried
- [x] Credits page matches `LICENSING.md`. Checked by test, photograph by photograph. Font and software licences were missing and are now shipped with the app
- [x] Prototype label visible; no words such as certified, validated or approved without a named reviewer. All 54 lesson steps and each main screen read by test
- [x] Build and all tests pass from a clean checkout. 30 Dec 2026, fresh clone with `npm ci` and a new Python environment: 36 unit, 16 pipeline, 78 browser
- [x] Open medical questions listed for the dean. In `DEMO_SCRIPT.md`
