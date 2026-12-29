# Build state

Last updated: 29 December 2026
Current phase: 1 complete, with two exit checks only partly met. Next: Phase 2, after the owner's go-ahead.

## Done and tested
- Setup on macOS: Node 26.10, Python 3.14.7, `npm ci`, 11 of 11 pipeline tests.
- Real download from Zenodo. It stalled once, so the script now fetches four files at a time and resumes by itself.
- 11 meshes inspected and rendered. 33 GLB files built. Medium set is 3.51 MB.
- Dura and facial nerve now carry their texture inside the GLB. Before, it was dropped.
- Dark mode research and mockups: `docs/design/DARK_MODE.md`.

## Found in the data
- ScalaVestibuli.ply also shows a chamber and three loops, which look like the vestibule and semicircular canals. Label now says "name under review".
- The dura is a solid block with a painted texture and reversed numbers. Side is still unknown.
- Details in `ASSET_PROVENANCE.md`.

## Partly met
- File names against content: scala vestibuli, dura and cochlear nerve need faculty.
- Units: size fits mm, but no document says so.

## For later phases
- Lesson L3 calls the two scala meshes "the upper and lower fluid channels". Correct it once faculty settles the name.
- Hide the dura by default. Add no quiz question on scala vestibuli yet.

## Not started
- The app. There is no `src/` folder yet.

## Decisions by the owner
| Date | Decision |
|---|---|
| 29 Dec 2026 | First demo: ear explorer plus hearing |
| 29 Dec 2026 | Dhingra for chapter order, content original |
| 29 Dec 2026 | Demo date not fixed |
| 29 Dec 2026 | GitHub repository stays public |
| 29 Dec 2026 | Demo on a laptop screen |
| 29 Dec 2026 | Wants a new dark design with the quality of the reference image |

## Waiting for the owner
| Item | Needed by |
|---|---|
| Yes or no to the 14 GB Delta download. Bone and ear canal views need it | Now |
| Choice of dark look, see `docs/design/DARK_MODE.md` | Start of Phase 2 |
| Name of an ENT or anatomy reviewer | Before student use, ideally before the demo |
| Which laptop | Phase 5 |
| Permission to use the college name and logo | Phase 5 |

## Research gaps
- The web otoscopy trial (S16) was not read.
- S7 and S8 were seen only as search extracts.
- Curriculum table needs one human check against the PDF pages.

## Session log
| Date | Work | Result |
|---|---|---|
| 29 Dec 2026 | Research and starter pack | This folder |
| 29 Dec 2026 | Phase 1: assets, plus dark mode mockups | GLB files, reports, screenshots |
