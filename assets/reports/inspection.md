# Mesh inspection

| Structure | File | Triangles | Size (mm) | Colour | Watertight | Loose parts | Through holes |
|---|---|---|---|---|---|---|---|
| tympanic_membrane | TympanicMembrane.ply | 7960 | 9.5 x 5.9 x 8.7 | vertex_colour | True | 1 | 0 |
| malleus | Malleus.ply | 3996 | 7.3 x 3.2 x 3.8 | vertex_colour | True | 1 | 0 |
| incus | Incus.ply | 3996 | 6.3 x 3.7 x 5.0 | vertex_colour | True | 1 | 0 |
| stapes | Stapes.ply | 2000 | 2.4 x 4.0 x 3.5 | vertex_colour | True | 1 | 1 |
| chorda_tympani | ChordaTympani.ply | 5996 | 10.0 x 5.3 x 5.2 | vertex_colour | True | 1 | 0 |
| facial_nerve | FacialisT.obj | 19996 | 20.5 x 6.9 x 13.0 | uv | True | 1 | 0 |
| scala_vestibuli | ScalaVestibuli.ply | 20008 | 13.0 x 12.6 x 15.6 | vertex_colour | True | 1 | 3 |
| scala_tympani | ScalaTympani.ply | 15972 | 7.5 x 4.9 x 9.2 | vertex_colour | True | 1 | 0 |
| cochlear_nerve | CochlearNerve.ply | 15992 | 12.7 x 15.8 x 18.3 | vertex_colour | True | 1 | 0 |
| carotid_artery | Carotis.ply | 19996 | 15.2 x 9.6 x 12.8 | vertex_colour | True | 1 | 0 |
| dura | Dura.obj | 49948 | 65.9 x 72.0 x 49.2 | uv | True | 1 | 0 |
| external_auditory_canal | External_Auditory_Canal.ply | 55526 | 14.2 x 8.9 x 21.6 | none | False | 16 | None |
| temporal_bone | 12_Bone.ply | 3329230 | 75.2 x 75.6 x 59.5 | none | False | 408 | None |

## Neighbour gaps

| Pair | Gap (mm) | OK |
|---|---|---|
| facial_nerve / chorda_tympani | 0.011 | True |
| chorda_tympani / tympanic_membrane | 0.418 | True |
| tympanic_membrane / malleus | 0.025 | True |
| malleus / incus | 0.007 | True |
| incus / stapes | 0.094 | True |
| stapes / scala_vestibuli | 0.031 | True |
| scala_vestibuli / scala_tympani | 0.006 | True |
| scala_tympani / cochlear_nerve | 0.011 | True |
| cochlear_nerve / dura | 0.023 | True |
| dura / carotid_artery | 0.037 | True |
| tympanic_membrane / external_auditory_canal | 0.004 | True |
| external_auditory_canal / temporal_bone | 0.002 | True |

Missing files: none
