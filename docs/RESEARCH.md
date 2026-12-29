# Research register

Accessed 29 December 2026 unless stated. "Read" says how much was actually read. Source IDs match `data/sources.json`.

## Anatomy data
| ID | Source | Read | Main finding | Limits |
|---|---|---|---|---|
| S1 | [OpenEar colour example, Visible Ear Simulator, Delta](https://zenodo.org/record/4362584) | Record page | 13 files, 17.4 MB: eardrum, three ossicles, two scalae, chorda tympani, facial and cochlear nerves, carotid, dura. Vertex colours or UV textures. CC BY 4.0 | No bone, ear canal or CT. Title says Delta; confirm against DELTA.zip |
| S2 | [OpenEar library](https://zenodo.org/records/1473724) and [paper](https://pmc.ncbi.nlm.nih.gov/articles/PMC6326113/) | Record page. Paper read in full on 29 Dec 2026 through PubMed Central | 8 temporal bones from 4 adults. CBCT plus micro-slicing, registered. PLY meshes, NRRD volumes. CC BY 4.0. DELTA.zip 14.0 GB, ZETA.zip 3.9 GB, total 59 GB | Post-mortem tissue, possible shrinkage, segmentation at 0.125 mm, limited fine cochlear detail. Side and mesh unit not stated. Delta: mean error 0.087 mm, maximum 0.627 mm. The paper does not list canals or vestibule as segments. No auricle |
| S18 | [MED-EL article on OpenEar](https://blog.medel.pro/openear-3d-temporal-bone-model-library/) | Page | Lists the modelled structures | Semicircular canals and vestibule are not on the list |
| S3 | HUTUBS head meshes, [mirror](https://huggingface.co/datasets/Emulated-Inc/hrtf-from-head-meshes), [paper](https://api-depositonce.tu-berlin.de/server/api/core/bitstreams/f5c05603-a44d-434c-a6ee-effaf5079923/content) | Search extracts | 58 head meshes; ears scanned with an Artec Space Spider. CC BY 4.0. meshes.zip about 149 MB | A different person. Outer surface only |
| S4 | [SPL Inner Ear Atlas](https://www.openanatomy.org/atlas-pages/atlas-spl-inner-ear.html) | Page | Flat-panel CT at about 140 µm, label maps and 3D models. 3D Slicer licence, section B | Page does not name the structures. Download and inspect before planning on it |
| S17 | [SPL Head and Neck Atlas](https://www.openanatomy.org/atlas-pages/atlas-spl-head-and-neck.html) | Page | Reduced-resolution CT, skull, muscles, vessels | Page does not mention the ear. Not planned |

## Education evidence
| ID | Source | Read | What it supports | What it does not |
|---|---|---|---|---|
| S11 | [Meta-analysis, BMC Medical Education 2024](https://pubmed.ncbi.nlm.nih.gov/38671399/) | Abstract | 39 RCTs, 2,959 learners. Moderate gains in scores, satisfaction and enjoyment | With Chinese studies removed, the score gain was no longer significant; satisfaction and enjoyment were. High heterogeneity |
| S12 | [OtoVIS validity study, 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC9948516/) | Paper summary | 23 residents rated realism and usefulness highly. Built from OpenEar Zeta | Measured opinion, not learning. No medical students. Some parts hand-modelled, head and ear bought commercially |
| S16 | [Web otoscopy simulation trial](https://pubmed.ncbi.nlm.nih.gov/27577536/) | **Not read.** Page could not be loaded | Nothing yet | Do not cite until read |

**Safe sentence for the dean:** "Studies suggest 3D tools help engagement and may help scores, but results vary, so we propose to measure learning here."

## Existing products (public pages only, no hands-on testing)
| ID | Product | Useful idea | Note |
|---|---|---|---|
| S13 | [OtoVIS](https://otovis.ca/) | Separate education and clinical areas for one organ | Runs in a modern browser on computer, tablet or phone. Closest comparison |
| S19 | [Complete Anatomy](https://www.elsevier.com/products/complete-anatomy) | Shareable custom views, LMS links, performance monitoring | Broad atlas |
| S20 | [Visible Body](https://www.visiblebody.com/) | Assigning lessons and tracking time | Broad courseware |
| S21 | [BioDigital Human](https://www.biodigital.com/) | Embeddable custom scenes | Broad platform |

These are inspiration only. Do not copy interfaces, artwork, text or models.

## Curriculum
| ID | Source | Read | Finding |
|---|---|---|---|
| S9 | [NMC CBME Curriculum 2024, official PDF, 12 Sept 2024](https://nmc.org.in/storage/cms/rules-regulation-nmc/YTW423v3EsCFdtPv3I5qZkaNNhuXfub42UZITDRM.pdf) | Ear entries | Replaces the version of 31 Aug 2024, withdrawn on 5 Sept 2024. Codes are in `CURRICULUM_MAP.md` |

**Warning:** some ENT websites use different numbers. One popular site lists hearing physiology as PY10.15 and otitis media with effusion as EN4.5; the official PDF has PY11.4 and EN4.4. Use the official PDF only.

## Physiology and anatomy text
| ID | Source | Read | Use |
|---|---|---|---|
| S5 | [OpenStax Biology 36.4](https://openstax.org/books/biology/pages/36-4-hearing-and-vestibular-sensation) | Page | Fact check and link only. The page asks that it not be fed to generative AI without permission, so never load it into the AI tutor |
| S6 | [StatPearls, Ear Ossicles](https://ncbi.nlm.nih.gov/books/NBK570549) | Page summary | Ossicle parts, joints, muscles, nerves. CC BY-NC-ND |
| S7 | [StatPearls, External Ear](https://www.ncbi.nlm.nih.gov/books/NBK557588/) | Search extract | External ear outline |
| S8 | [Middle ear review, Frontiers 2022](https://www.frontiersin.org/articles/10.3389/fbioe.2022.983510/full) | Search extract | Argues that impedance matching describes the middle ear better than simple gain |
| S10 | [Dhingra, 9th edition, Elsevier, July 2025](https://shop.elsevier.com/books/diseases-of-ear-nose-and-throat-and-head-and-neck-surgery/dhingra/978-81-312-7113-1) | Publisher's contents list only | Chapter order. The book itself was not read |

## Clinical material for later phases
| ID | Source | Finding |
|---|---|---|
| S14 | [Dresden middle ear OCT set](https://www.nature.com/articles/s41597-024-03000-0) | Healthy and diseased ears, segmented, CC BY 4.0 |
| S15 | [Otoscopy images on Figshare](https://doi.org/10.6084/m9.figshare.11886630) | Reported as CC BY 4.0. Confirm which images the licence covers before use |

## Sources of the disease and hearing lessons
Read on 29 December 2026. What was read of each (full text or abstract) is noted in `data/sources.json`. Texts were written in our own words.

| ID | Source | Used in |
|---|---|---|
| S14 | [The Dresden in vivo OCT dataset for automatic middle ear segmentation, Scientific Data, 2024](https://doi.org/10.1038/s41597-024-03000-0) | D4 |
| S22 | [Otitis media, Nature Reviews Disease Primers, 2016](https://doi.org/10.1038/nrdp.2016.63) | D2, D3, D4, L1 |
| S23 | [Acute Otitis Externa: Rapid Evidence Review, American Family Physician, 2023](https://pubmed.ncbi.nlm.nih.gov/36791445/) | D1 |
| S24 | [Approach to otitis externa, Canadian Family Physician, 2024](https://doi.org/10.46747/cfp.7010617) | D1 |
| S25 | [Otitis Externa, Deutsches Ärzteblatt International, 2019](https://doi.org/10.3238/arztebl.2019.0224) | D1 |
| S26 | [Chronic Suppurative Otitis Media: A Comprehensive Review, Cureus, 2023](https://doi.org/10.7759/cureus.43729) | D4 |
| S27 | [Topical antibiotics for chronic suppurative otitis media, Cochrane review, 2025](https://doi.org/10.1002/14651858.CD013051.pub3) | D4 |
| S28 | [Mechanistic and translational approaches to middle-ear cholesteatoma, Exploration of Targeted Anti-tumor Therapy, 2026](https://doi.org/10.37349/etat.2026.1002359) | D5 |
| S29 | [Update on stapes surgery, Acta Otorhinolaryngologica Italica, 2025](https://doi.org/10.14639/0392-100X-suppl.1_3-45-2025-A1336) | D6, L1 |
| S30 | [Degree of tinnitus improvement with stapes surgery, Brazilian Journal of Otorhinolaryngology, 2018](https://doi.org/10.1016/j.bjorl.2017.12.005) | D6 |
| S31 | [Bell's Palsy: A Review, Cureus, 2022](https://doi.org/10.7759/cureus.30186) | D7, L4 |
| S32 | [Hair Cell Transduction, Tuning, and Synaptic Transmission in the Mammalian Cochlea, Comprehensive Physiology, 2017](https://doi.org/10.1002/cphy.c160049) | L3, L5 |
| S33 | [Mass and Stiffness Impact on the Middle Ear and the Cochlear Partition, Journal of Audiology and Otology, 2015](https://doi.org/10.7874/jao.2015.19.1.1) | L3, L5 |
| S34 | [Microbiology of Active Mucosal Chronic Otitis Media, Idukki, Kerala, Indian Journal of Otolaryngology, 2023](https://doi.org/10.1007/s12070-023-03605-8) | D4 |
| S35 | [Unexplained Conductive Hearing Loss With Intact Tympanic Membrane: A Systematic Review, Ear, Nose and Throat Journal, 2024](https://doi.org/10.1177/01455613241262129) | D6 |
| S36 | [Systemic antibiotics for chronic suppurative otitis media, Cochrane review, 2021](https://doi.org/10.1002/14651858.CD013052.pub2) | D4 |

## Dark mode
| ID | Source | Read | Finding |
|---|---|---|---|
| D1 | [NN/g review of dark mode studies](https://www.nngroup.com/articles/dark-mode/) | Page | For normal vision, light mode reads better, more so with small text. Dark mode helps some people with cloudy eyes. Let the user choose |
| D2 | [WCAG 2.2, non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html) | Page | Controls and needed graphics: at least 3 to 1 |
| D3 | [Google dark theme codelab](https://codelabs.developers.google.com/codelabs/design-material-darktheme) | Page | Dark grey base, lighter raised surfaces, softer accents, text not pure white |

No study was found that compares dark and light backgrounds in a 3D anatomy viewer. Do not claim that dark mode improves learning.

## Still to research
- Read S16.
- An open, citable source for the middle ear area and lever ratios. Published values differ, so faculty should choose the figure to teach.
- The full text of S7 and S8 before any lesson is approved.
