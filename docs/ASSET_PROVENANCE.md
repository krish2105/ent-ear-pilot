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
| Side | Unknown. Not stated in the sources read |
| Units | Assumed millimetres. Check overall size after download |
| Mesh resolution, checksum | After download |
| Colour | Shipped with the data as vertex colour or UV texture. It is post-mortem tissue colour prepared for a simulator. Do not call it living tissue colour |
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
Semicircular canals, vestibule, scala media, basilar membrane, round window membrane, stapedius, tensor tympani, auditory tube. For the semicircular canals, the SPL Inner Ear Atlas may support a separate scene after inspection.

## Processing log
| Date | Step | Tool and version | Result |
|---|---|---|---|
| | | | |
