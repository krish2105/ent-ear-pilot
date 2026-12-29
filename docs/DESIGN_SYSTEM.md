# Design system

## Idea
An anatomy plate you can turn, under theatre light. The background is a cool grey-green, taken from surgical drapes, which surgeons use because it rests the eye against red tissue. The specimen has the only warm colour on the screen, so the eye goes to it.

## Colour tokens
| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#E3E7E5` | `#0E1514` | Page and stage |
| `panel` | `#F4F6F5` | `#18211F` | Panels |
| `ink` | `#16211F` | `#E6ECEA` | Text |
| `muted` | `#4C5B57` | `#A3B1AD` | Secondary text |
| `accent` | `#0F6B5E` | `#6FC3B2` | Selection, primary button |
| `line` | `#B9C3BF` | `#34423F` | Dividers |
| `warn` | `#8A4B08` | `#E8B26A` | Prototype and schematic labels |

Calculated contrast for ink, muted, accent and warn on `bg` and `panel` is at least 5.1 to 1 in both modes. Text on the accent button: white in light mode (6.4 to 1), `#0E1514` in dark mode (8.9 to 1).

**Dark column under review.** New proposals with screenshots are in `docs/design/DARK_MODE.md`. The dark `line` colour has only 1.6 to 1 contrast on `panel`, so use it for dividers, never for a button or input border.

Structure colours for study mode are in `data/structures.json`. Colour is never the only cue: a selected structure also gets a label and leader line.

## Type
- **Archivo Variable** for headings, labels and controls. Use its narrower widths for structure labels.
- **Literata Variable** for lesson text.
- Lesson text 17 px, controls 15 px, nothing under 13 px. Classroom mode scales text by 1.5.
- Sentence case everywhere. Import `@fontsource-variable/archivo` and `@fontsource-variable/literata` so fonts load offline.

## Layout
- Desktop: model fills the window. Structure tree on the left, explanation on the right; both fold away. Tools sit in one row under the model.
- Phone: model on top, one bottom sheet for tree or explanation.
- Classroom: model, one large label, previous and next. Nothing else.

No card grids, gradients, glass panels, glow, particles or decorative toolbars.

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
