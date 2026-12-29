# Design system

## Idea
An anatomy plate you can turn, under theatre light. The background is a cool grey-green, taken from surgical drapes, which surgeons use because it rests the eye against red tissue. The specimen has the only warm colour on the screen, so the eye goes to it.

## Colour tokens
| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#E3E7E5` | `#070A0A` | Page and stage |
| `panel` | `#F4F6F5` | `#131A19` | Panels |
| `ink` | `#16211F` | `#EDF1EF` | Text |
| `muted` | `#4C5B57` | `#A9B6B2` | Secondary text |
| `accent` | `#0F6B5E` | `#7FD6C3` | Selection, primary button |
| `line` | `#B9C3BF` | `#2B3634` | Dividers only |
| `edge` | `#6C7A75` | `#6B7D78` | Borders of buttons and inputs |
| `warn` | `#8A4B08` | `#EDB971` | Prototype and schematic labels |

Dark column: option 1 in `docs/design/DARK_MODE.md`, chosen by the owner. The automated accessibility check (axe, WCAG 2.2 AA) finds no contrast problem in either mode. It cannot judge text that lies over the 3D picture, so that text has its own backing.

Structure colours for study mode are in `data/structures.json`. Colour is never the only cue: a selected structure also gets a label and leader line.

## Type
- **Archivo Variable** for headings, labels and controls. Use its narrower widths for structure labels.
- **Literata Variable** for lesson text.
- Lesson text 17 px, controls 15 px, nothing under 13 px. Classroom mode scales text by 1.5.
- Sentence case everywhere. Import `@fontsource-variable/archivo` and `@fontsource-variable/literata` so fonts load offline.

## Layout
- Desktop: model fills the window. Structure tree top left, name and explanation bottom left, tools in one row bottom right, status top right.
- Phone: model and tools stay on top, explanation and tree scroll below.
- Classroom: model, one large label, previous and next. Nothing else.

The stage gets slightly lighter behind the model, and darker behind the words so they stay readable. Otherwise: no card grids, gradients, glass panels, glow, particles or decorative toolbars.

## Two looks, one geometry
| | Realistic | Study |
|---|---|---|
| Colour | Specimen colour from the data | Registry colours |
| Material | Bone rough and matte. Moist lining with a soft, narrow highlight | Flat, even light |
| Light | Soft key, weak fill, contact shadow | Bright and even |

Switching looks never changes position, scale or camera. Compare realistic mode with `reference/quality-reference.png` for depth, moisture and focus. Do not copy its scenes, layouts or labels.

Start effects low. In testing, ambient occlusion with radius 1 and intensity 2 turned shaded sides almost black.

## Motion
- Camera moves 600 ms, eased. Panels 180 ms.
- With reduced motion on, cameras cut instead of glide, and the hearing journey becomes still steps.

## Keyboard and access
Tab order: tree, tools, explanation. Arrow keys orbit when the model has focus. `F` focuses, `H` hides, `I` isolates, `R` resets, `Esc` clears. The structure tree and text descriptions work fully without 3D.
