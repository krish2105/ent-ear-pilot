# Build state

Last updated: 29 December 2026
Current phase: 4 complete, all 3 exit checks passed. Phase 1 still has one check only partly met (names, needs faculty). Next: Phase 5, after the owner's go-ahead.

## Done and tested
- Setup on macOS: Node 26.10, Python 3.14.7, `npm ci`, 16 of 16 pipeline tests.
- Real download from Zenodo. It stalled once, so the script now fetches four files at a time and resumes by itself.
- 13 meshes inspected and rendered. 39 GLB files built. Medium set is 7.16 MB, target 8.
- Ear canal and cropped temporal bone added from DELTA.zip (52 MB copied, not 14 GB). They fit the colour set without any movement.
- Units are millimetres. Checked against the CT and the paper.
- Dura and facial nerve now carry their texture inside the GLB. Before, it was dropped.
- Dark mode research and mockups: `docs/design/DARK_MODE.md`.
- The explorer app: dark "Theatre stage" and light mode, specimen and study look, list with search, labels, focus, isolate, hide, see through, six numbered views, three cuts, measuring in mm, spread apart, classroom mode, phone layout, Sources page.
- 12 lessons with 54 steps: 7 diseases, the journey of sound, 4 anatomy lessons. 12 photographs of real patients and healthy ears, 10 drawings of our own.
- Hearing movement on the real scans, computed from their shape. Pitch slider drives only the drawing.
- Quiz: two spotters on the real scan (name a marked part, find a named part) and 25 MCQs, 17 of them on the seven diseases, four with photographs. Rounds of up to 10. Wrong answers link to the lesson or the part.
- Tests: 34 unit, 16 pipeline, 74 browser. All passed. No request leaves the machine.
- Speed on an Apple M4 Pro, see `TECH_STACK.md`. Not measured on the demo laptop.

## Found in the data
- ScalaVestibuli.ply also shows a chamber and three loops, which look like the vestibule and semicircular canals. Label now says "name under review".
- The dura is a solid block with a painted texture and reversed numbers. Side is still unverified. The layout fits a right ear only if the data is not mirrored.
- The canal is a cast of the space, and the bone has no colour of its own. Sigmoid sinus and dura are one mesh.
- Details in `ASSET_PROVENANCE.md`.

## Partly met
- File names against content: scala vestibuli, dura and cochlear nerve need faculty.

## For later phases
- Lesson L3 says that the scala vestibuli model may include more than its name. Correct it once faculty settles the name.
- Scala vestibuli, dura and cochleovestibular nerve have `no_spotter` in `data/structures.json`. Remove it for each one once faculty confirms the name.

## Choices made in Phase 2
- "Up" on the screen follows the malleus from handle to head. This is only a viewing choice. It is not a confirmed orientation.
- Bone, ear canal, dura, carotid and cochleovestibular nerve are hidden at the start, because they cover the small parts.
- Cut faces are painted in one flat colour, the average of the surface. They show no inner structure, because the data has none.
- Labels disappear while the model turns and come back when it stops, so that they never point at the wrong part.
- Soft focus was tried and removed: it painted the background black.
- Measuring and spread apart never run together, because distances would be wrong.
- Structure texts are in `data/explanations.draft.json`. All are drafts.

## Choices made in Phase 3
- The model is never changed to look diseased. Every disease lesson says that the model is healthy.
- The hearing movement moves the drum, malleus, incus and stapes away from their scanned places, under a permanent label. The plan asked for this. The turning axis is only for illustration.
- A step is always seen from the same side, however one arrives at it.
- See-through parts are drawn darker in light mode. Before, they shone white and vanished.
- Photographs are shown as the author describes them. Nothing more was read into them.

## Choices made in Phase 4
- Only the first answer counts. Escape does not end a round.
- A photograph in a question shows its author and licence at once, but its title and page link only after the answer, because they give the answer away.
- The 17 new questions use only facts already given in the lessons, with the same sources.
- Results hold the quiz, the score and the time. No name. They stay in the browser until cleared.
- On a phone, "Find the structure" works by pressing the part. The letters are left out, because they cover each other.

## Not tested
- Safari, Firefox, Windows, a real phone, a real projector, a screen reader.

## Not started
- Auricle. Viva practice and fictional cases from the brief. Diseases not covered yet: Ménière's disease, vertigo, tumours, wax, fungal infection.

## Decisions by the owner
| Date | Decision |
|---|---|
| 29 Dec 2026 | First demo: ear explorer plus hearing |
| 29 Dec 2026 | Dhingra for chapter order, content original |
| 29 Dec 2026 | Demo date not fixed |
| 29 Dec 2026 | GitHub repository stays public |
| 29 Dec 2026 | Demo on a laptop screen |
| 29 Dec 2026 | Yes to using DELTA.zip |
| 29 Dec 2026 | Wants a new dark design with the quality of the reference image |
| 29 Dec 2026 | Dark look: option 1, Theatre stage |
| 29 Dec 2026 | Diseases are the main priority |
| 29 Dec 2026 | Yes to real photographs from Wikimedia Commons, with credit, also in the public repository |
| 29 Dec 2026 | Treatment: "All". Built as general principles for each disease, with sources, without doses |

## Waiting for the owner
| Item | Needed by |
|---|---|
| Name of an ENT or anatomy reviewer | Before student use, ideally before the demo |
| Is it fine to show photographs of real patients in the college? Consent is not documented to us | Before the demo |
| Which laptop | Phase 5 |
| Permission to use the college name and logo | Phase 5 |

## Research gaps
- The web otoscopy trial (S16) was not read.
- S7 was seen only as a search extract.
- Curriculum table needs one human check against the PDF pages.

## Session log
| Date | Work | Result |
|---|---|---|
| 29 Dec 2026 | Research and starter pack | This folder |
| 29 Dec 2026 | Phase 1: assets, plus dark mode mockups | GLB files, reports, screenshots |
| 29 Dec 2026 | Ear canal and temporal bone from DELTA.zip | Two more structures, frame and units proved |
| 29 Dec 2026 | Phase 2: explorer app | `src/`, `tests/`, screenshots |
| 29 Dec 2026 | Phase 3: lessons, diseases, hearing journey | `src/lessons/`, `public/photos/`, screenshots |
| 29 Dec 2026 | Phase 4: spotters and MCQs | `src/assessment/`, screenshots |
