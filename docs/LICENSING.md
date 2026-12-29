# Licences and rights

This is a working register, not legal advice. The college should confirm it before public release.

| Item | Licence | We may | We must |
|---|---|---|---|
| OpenEar and Delta colour set | CC BY 4.0 | Use, adapt and share, including commercially | Credit the authors, link the licence, state that we changed the files |
| HUTUBS head meshes | CC BY 4.0 | Same | Same |
| SPL atlases | 3D Slicer licence, Part B | Use, adapt and distribute | Include Part B of the licence with the files |
| StatPearls | CC BY-NC-ND 4.0 | Link and cite | Not adapt its text or use it commercially |
| Clinical photographs from Wikimedia Commons, and one from an open access article, see below | CC BY or CC BY-SA, one by one | Use, adapt and share, including commercially | Name the author, link the licence and the page, say what we changed. Cropped copies of the SA photographs stay under the same SA licence |
| OpenStax Biology page | Page states Creative Commons terms with a non-commercial limit | Link and cite | Not load it into any AI system without permission |
| Dhingra, 9th edition | All rights reserved, Elsevier | Refer to a chapter by number and title | Get written permission before using any text, table or figure |
| NMC curriculum | Government document | Cite codes and link | Not imply that NMC endorses the product |
| Archivo and Literata fonts | OFL 1.1 | Bundle in the app | Keep the licence file |
| `reference/quality-reference.png` | Owned by others | Look at it for quality targets | Never ship, copy or trace it. It is git-ignored |

## Credit text for the Sources page
> 3D anatomy adapted from "OpenEar color example from Visible Ear Simulator anatomy Delta" by D. M. Sieber, S. A. W. Andersen, M. S. Sørensen and P. T. Mikkelsen, doi.org/10.5281/zenodo.4362584, CC BY 4.0. Meshes were converted, centred and simplified.

DELTA.zip is in use since 29 December 2026, for the ear canal and temporal bone. Add:
> "The OpenEar library of 3D models of the human temporal bone based on computed tomography and micro-slicing" by D. M. Sieber et al., Scientific Data 2019, doi.org/10.1038/sdata.2018.297, CC BY 4.0.

## Clinical photographs
The owner approved these on 29 December 2026. They show real patients. No name is given, and no face can be seen. We cropped and resized them with `pipeline/prepare_photos.py` and changed nothing else. The list the app uses is `data/photos.json`, with a checksum of each original.

On 30 December 2026 four more were added for the wax and fungal lessons, which the owner asked for. `otomycosis.jpg` is Figure 1 of an article under CC BY 4.0, taken from the PubMed Central open access files. That article states written patient consent. For all the others no record of consent is known.

| File in `public/photos` | Title and page | Author | Licence |
|---|---|---|---|
| `normal.jpg` | [Healthy eardrum](https://commons.wikimedia.org/wiki/File:Normal_Left_Tympanic_Membrane.jpg) | Michael Hawke MD | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `otitis_externa.jpg` | [Otitis externa](https://commons.wikimedia.org/wiki/File:OtitisExterna10.JPG) | James Heilman, MD | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| `aom_early.jpg` | [Acute otitis media, early](https://commons.wikimedia.org/wiki/File:Otitis_media_incipient.jpg) | Welleschik | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `aom.jpg` | [Acute otitis media, bulging](https://commons.wikimedia.org/wiki/File:Acute_Otitis_Media_Stage_of_Resolution.jpg) | Michael Hawke MD | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| `ome.jpg` | [Otitis media with effusion](https://commons.wikimedia.org/wiki/File:Adult_Serous_Otitis_Media.jpg) | Michael Hawke MD | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `csom_small.jpg` | [Chronic otitis media, small perforation](https://commons.wikimedia.org/wiki/File:Otitis_chron_mesotymp_4.jpg) | Welleschik | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `csom_large.jpg` | [Chronic otitis media, large perforation](https://commons.wikimedia.org/wiki/File:Otitis_chron_mesotymp_3.jpg) | Welleschik | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `trauma.jpg` | [Perforation after an injury](https://commons.wikimedia.org/wiki/File:Traumatic_Perforation_of_the_Tympanic_Membrane.jpg) | Michael Hawke MD | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| `chole_attic.jpg` | [Attic cholesteatoma](https://commons.wikimedia.org/wiki/File:Attic_Cholesteatoma.jpg) | Michael Hawke MD | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| `chole_large.jpg` | [Cholesteatoma with a large perforation](https://commons.wikimedia.org/wiki/File:Cholesteatoma_and_large_perforation_left_ear.jpg) | Michael Hawke MD | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| `stapedotomy.jpg` | [Stapedotomy, seen through an endoscope](https://commons.wikimedia.org/wiki/File:Endoscopic_view_of_Stapedotomy.jpg) | Mustafakapadiya | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `piston.jpg` | [Piston in place, seen through an endoscope](https://commons.wikimedia.org/wiki/File:View_of_Piston.jpg) | Mustafakapadiya | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| `ink_1_week.jpg` | [Ink after one week](https://commons.wikimedia.org/wiki/File:Ink_Dot_on_the_surface_of_the_tympanic_membrane_1_week_later.jpg) | Michael Hawke MD | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| `ink_8_weeks.jpg` | [Ink after eight weeks](https://commons.wikimedia.org/wiki/File:Glenda_INK_DOT_8_WEEKS_PerfectlyClear.jpg) | Michael Hawke MD | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| `wax.jpg` | [Plug of wax](https://commons.wikimedia.org/wiki/File:BouchonCerumen.jpg) | Didier Descouens | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| `otomycosis.jpg` | [Fungal infection of the canal](https://doi.org/10.1002/jgf2.70103) | Kento Koda | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |

A licence from the author does not prove that the patient agreed. The page details we saved say nothing about consent. The college should decide if that is enough before wider use.

## If the college wants Dhingra content
Elsevier says permission is needed to reuse its content in educational materials. Requests go through its [permission form](https://www.elsevier.support/elsevierebooksplus/answer/can-i-use-content-from-elsevier-ebooks-in-a-presentation-poster-publication-or-for-any-other-similar-use). Keep the written licence in this folder.
