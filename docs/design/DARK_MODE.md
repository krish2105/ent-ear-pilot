# Dark mode: proposal

Status: **the owner chose option 1, Theatre stage, on 29 December 2026.** It is built, see `docs/screenshots/phase2/`. One change: soft focus was dropped, because it painted the background black. The pictures below are the mockups.

## Options
| | Picture | Character |
|---|---|---|
| **1. Theatre stage** (recommended) | `cinematic-overview.jpg`, `cinematic-closeup.jpg` | Model fills the screen. Warm lamp from the front, cool green edge light, moist highlight, soft focus in close-up |
| 2. Theatre green-black | `dark-theatre.jpg` | Side panels, calm and flat |
| 3. Neutral charcoal | `dark-charcoal.jpg` | Same layout, no tint |
| 4. Deep blue-black | `dark-blue.jpg` | Same layout, blue tint |

Option 1 answers the reference image. It takes its quality targets only: depth, moisture, focus and thin labels. Layout, labels and artwork are our own.

## Colours for option 1
| Token | Value | Contrast on stage / panel | Use |
|---|---|---|---|
| `bg` | `#070A0A` | | Page. The stage gets lighter behind the model |
| `panel` | `#131A19` | | Search, tools |
| `ink` | `#EDF1EF` | 17.4 / 15.5 | Text |
| `muted` | `#A9B6B2` | 9.5 / 8.4 | Secondary text |
| `accent` | `#7FD6C3` | 11.6 / 10.3 | Selected structure |
| `warn` | `#EDB971` | 11.1 / 9.9 | Prototype and draft labels |
| `edge` | `#6B7D78` | 4.6 / 4.1 | Borders of controls, 3 to 1 needed |

## Rules
- **Edge light in dark mode.** On options 2 to 4 we measured the model's outline against the background. Without edge light, 48% of the outline was under 3 to 1. With it, 24%.
- The selected structure gets an outline, a label and a line, so colour is never the only cue.
- Labels that cross the model need a dark backing or shadow.
- Only light, lens and surface shine are designed. No bumps, wetness maps or pink recolouring: that would invent detail.
- Keep the text "Prepared specimen, illustrative lighting".
- Soft focus only in close-up, never while measuring or in a quiz.
- Light mode stays, and the user can switch. Reading research favours light mode for small text, so lesson text stays at 17 px or more.
- `DESIGN_SYSTEM.md` bans gradients. Option 1 needs one exception: the light falloff behind the model.

## Not possible yet
The reference image also shows an outer ear. We do not have one yet.

Ear canal and cut bone are now in the model set, but these mockups were drawn before that. See `docs/screenshots/phase1/check-bone.jpg`.

## To check in Phase 2
Frame rate with shadows, ambient occlusion and soft focus on the demo laptop. Not measured yet. Turn soft focus off first if it is slow.

Redraw the pictures: `node pipeline/review/render.mjs dark-mode` and `node pipeline/review/render.mjs cinematic`.
