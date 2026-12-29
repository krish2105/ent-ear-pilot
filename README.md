# ent-ear-pilot

Interactive 3D human ear module for MBBS students. Educational prototype awaiting faculty validation.

The explorer works: turn, cut, measure and label one real scanned ear. Lessons, hearing journey and quiz come next. Read `START_HERE.md` first.

```
npm ci
npm run build
npm run preview
```
Then open the address it prints. Nothing is loaded from the internet.

![Explorer in dark mode](docs/screenshots/phase2/dark-1440.png)

## Credit
3D anatomy in `public/models` and in the screenshots is adapted from "OpenEar color example from Visible Ear Simulator anatomy Delta" by D. M. Sieber, S. A. W. Andersen, M. S. Sørensen and P. T. Mikkelsen, [doi.org/10.5281/zenodo.4362584](https://doi.org/10.5281/zenodo.4362584), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The ear canal and temporal bone come from "The OpenEar library of 3D models of the human temporal bone based on computed tomography and micro-slicing" by D. M. Sieber et al., [doi.org/10.1038/sdata.2018.297](https://doi.org/10.1038/sdata.2018.297), [doi.org/10.5281/zenodo.1473724](https://doi.org/10.5281/zenodo.1473724), CC BY 4.0. Meshes were converted, centred and simplified, and the bone was cropped. No faculty member has reviewed them yet.
