# Asset provenance

Machine-readable list: `data/structures.json`. Fields marked "after download" are filled in Phase 1 from `assets/reports/inspection.json`. Do not guess them.

## Dataset A: main specimen, colour set
| Field | Value |
|---|---|
| Source | OpenEar color example from Visible Ear Simulator anatomy Delta, Zenodo 4362584 |
| Authors | Daniel Manuel Sieber, Steven Arild Wuyts Andersen, Mads Sølvsten Sørensen, Peter Trier Mikkelsen |
| Specimen | OpenEar "Delta" |
| Licence | CC BY 4.0 |
| Acquisition | Parent dataset: cone beam CT plus micro-slicing |
| Side | Unknown. Not stated on the record page or in the paper |
| Units | Millimetres fit the overall size: the malleus measures 8.1 units along its longest side. The paper gives voxels and errors in mm but does not state the unit of the mesh files. Compare with DELTA.zip to settle it |
| Mesh resolution, checksum | Table below. All 13 files match the MD5 on the record page. SHA-256 of each mesh is in `public/models/manifest.json` |
| Colour | Shipped with the data as vertex colour or UV texture. It is post-mortem tissue colour prepared for a simulator. Do not call it living tissue colour. The two UV textures (dura, facial nerve) look painted: they show drawn vessels, and the dura texture has leftover reversed numbers |
| Review status | Pending |

| File | Structure ID |
|---|---|
| TympanicMembrane.ply | tympanic_membrane |
| Malleus.ply, Incus.ply, Stapes.ply | malleus, incus, stapes |
| ScalaVestibuli.ply, ScalaTympani.ply | scala_vestibuli, scala_tympani |
| ChordaTympani.ply, CochlearNerve.ply | chorda_tympani, cochlear_nerve |
| FacialisT.obj with Facialis.png | facial_nerve |
| Carotis.ply | carotid_artery |
| Dura.obj with Dura.png | dura |

### What each file really shows
Checked by eye on 29 December 2026. Pictures: `docs/screenshots/phase1`. "Matches" is a technical opinion, not a faculty review. After joining UV seams, all 11 meshes are closed and in one piece. Deviation is the largest sampled distance from the original, in mm.

| Structure | Vertices / triangles | Size, x y z (mm) | Colour | Medium (deviation) | Low (deviation) | Matches its name? |
|---|---|---|---|---|---|---|
| tympanic_membrane | 3982 / 7960 | 9.5 x 5.9 x 8.7 | vertex_colour | 3980 (0.008) | 1590 (0.026) | Yes. Cone-shaped sheet |
| malleus | 2000 / 3996 | 7.3 x 3.2 x 3.8 | vertex_colour | 1998 (0.013) | 798 (0.027) | Yes. Head and handle |
| incus | 2000 / 3996 | 6.3 x 3.7 x 5.0 | vertex_colour | 1998 (0.012) | 798 (0.037) | Yes. Body and two processes |
| stapes | 1000 / 2000 | 2.4 x 4.0 x 3.5 | vertex_colour | 1000 (0.017) | 398 (0.044) | Yes. One opening, as in a stirrup |
| chorda_tympani | 3000 / 5996 | 10.0 x 5.3 x 5.2 | vertex_colour | 2998 (0.009) | 1198 (0.031) | Yes. Thin cord that reaches the facial nerve mesh |
| facial_nerve | 10454 / 19996 | 20.5 x 6.9 x 13.0 | uv | 19996 (0.000) | 19996 (0.000) | Yes. Bent cord. Vessels on the texture look painted |
| scala_vestibuli | 10000 / 20008 | 13.0 x 12.6 x 15.6 | vertex_colour | 10004 (0.020) | 4000 (0.049) | **No, more than its name.** Spiral, central chamber and three loops in one mesh |
| scala_tympani | 7988 / 15972 | 7.5 x 4.9 x 9.2 | vertex_colour | 7986 (0.009) | 3194 (0.026) | Yes. Spiral channel |
| cochlear_nerve | 7998 / 15992 | 12.7 x 15.8 x 18.3 | vertex_colour | 7996 (0.013) | 7996 (0.013) | Unsure. Wide nerve with a second prong. Faculty to say what it includes |
| carotid_artery | 10000 / 19996 | 15.2 x 9.6 x 12.8 | vertex_colour | 9998 (0.008) | 3998 (0.020) | Plausible. Bent solid tube. Segment not known |
| dura | 26277 / 49948 | 65.9 x 72.0 x 49.2 | uv | 49948 (0.000) | 49948 (0.000) | Partly. Solid block with flat cut sides, painted texture, and a dark blue tube that may be the sigmoid sinus |

### Open questions from the files
1. **ScalaVestibuli.ply** has three loops and a chamber beside the stapes. They look like the semicircular canals and the vestibule. The OpenEar paper does not list these as segments, so the name needs faculty confirmation. The mesh is not cut.
2. **Reversed numbers in Dura.png.** The numbers read backwards in the picture file itself, so our pipeline did not cause it. It could come from the texture template or from a mirrored model. It does not prove either. Compare with DELTA.zip or ask the authors before any left or right claim.
3. **For the side check:** seen from the tip of the cochlea, the channel turns anticlockwise from base to tip in these files. See the third picture in `check-scala-vestibuli.jpg`. A reviewer can use this.

## Dataset B: same specimen, full archive
| Field | Value |
|---|---|
| Source | The OpenEar library, Zenodo 1473724, file DELTA.zip, 14.0 GB |
| MD5 | 40d10195f9c6022fd5ce8594d295fcc0 |
| Licence | CC BY 4.0 |
| Needed for | Temporal bone, external auditory canal, sigmoid sinus, registered CT |
| Published accuracy | Across specimens: mean geometric error 0.034 to 0.090 mm, maximum 0.288 to 0.951 mm |
| Status | Not downloaded. Needs the owner's yes |

Before combining A and B, compare the ossicles in both. If they are not in the same frame, solve one rigid transform for the whole set, record the matrix and the residual here, and never fit structures one by one.

## Dataset C: auricle
| Field | Value |
|---|---|
| Source | HUTUBS head meshes, TU Berlin, CC BY 4.0 |
| Relation to Delta | None. A different living person |
| Rule | Own toggle, own label: "Auricle from a different person. Position is illustrative." |
| Privacy | Crop to the ear region. Do not show the face |
| Status | Optional. Not downloaded |

## Not available, never to be invented
Scala media, basilar membrane, round window membrane, stapedius, tensor tympani, auditory tube. The semicircular canals and vestibule have no file of their own, but seem to be part of ScalaVestibuli.ply. See the open questions above.

## Processing log
| Date | Step | Tool and version | Result |
|---|---|---|---|
| 29 Dec 2026 | Download | `download_assets.py` | 13 files, 17.4 MB, MD5 correct before and after all work |
| 29 Dec 2026 | Inspect | trimesh 5.2.6, Python 3.14.7 | 11 meshes closed, one piece each. All 10 neighbour gaps 0.42 mm or less, so one shared frame |
| 29 Dec 2026 | Build GLB | trimesh, fast-simplification | 33 files. High 5.20 MB, medium 3.51 MB, low 2.74 MB. One shared shift, no rotation, no mirror. Simplified meshes stay closed. Dura and facial nerve keep all triangles, only their texture gets smaller |
| 29 Dec 2026 | Compare | `pipeline/review/render.mjs`, Three.js 0.187, Chrome | Medium looks the same as the original at normal distance. Low shows flat facets on ossicles when very close |
