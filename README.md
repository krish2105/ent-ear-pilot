# ent-ear-pilot

Interactive 3D human ear module for MBBS students. Educational prototype awaiting faculty validation.

The explorer works: turn, cut, measure and label one real scanned ear. Twelve lessons work too: seven diseases with real photographs, the journey of sound, and anatomy. A quiz has spotters on the scan and 25 draft questions. Read `START_HERE.md` first.

```
npm ci
npm run build
npm run preview
```
Then open the address it prints. Nothing is loaded from the internet. On a Mac you can also double-click `start-demo.command`. The five-minute demo is in [DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md).

![Explorer in dark mode](docs/screenshots/phase2/dark-1440.png)

![Acute otitis media lesson](docs/screenshots/phase3/disease-dark.png)

## Credit
Clinical photographs in `public/photos` and in the screenshots come from Wikimedia Commons, by Michael Hawke MD, James Heilman MD, Welleschik and Mustafakapadiya, under CC BY or CC BY-SA. We cropped and resized them. Each author, page and licence is listed in [LICENSING.md](docs/LICENSING.md).

3D anatomy in `public/models` and in the screenshots is adapted from "OpenEar color example from Visible Ear Simulator anatomy Delta" by D. M. Sieber, S. A. W. Andersen, M. S. Sørensen and P. T. Mikkelsen, [doi.org/10.5281/zenodo.4362584](https://doi.org/10.5281/zenodo.4362584), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The ear canal and temporal bone come from "The OpenEar library of 3D models of the human temporal bone based on computed tomography and micro-slicing" by D. M. Sieber et al., [doi.org/10.1038/sdata.2018.297](https://doi.org/10.1038/sdata.2018.297), [doi.org/10.5281/zenodo.1473724](https://doi.org/10.5281/zenodo.1473724), CC BY 4.0. Meshes were converted, centred and simplified, and the bone was cropped. No faculty member has reviewed them yet.
