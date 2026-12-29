# Five-minute demo for the dean

## The day before, on the demo laptop
- [ ] Node 22.12 or newer and Google Chrome are installed. Only Chrome was tested.
- [ ] With internet, once: `npm ci`
- [ ] Double-click `start-demo.command` (Mac). On Windows: `npm run build`, then `npm run preview -- --open`. Windows was not tested.
- [ ] Switch Wi-Fi off, start again, and go through the script once.
- [ ] Charger in, notifications off, browser full screen (Ctrl + Cmd + F on a Mac).
- [ ] Quiz page: "Clear results".
- [ ] Copy the backup video to the laptop. Make it with `npm run demo:record`. It is in `demo/out/`.
- [ ] Ask the college if photographs of real patients may be shown. If not, use the second path below.

## The script
| Time | Do | Say |
|---|---|---|
| 0:00 | Turn the model slowly with the mouse | "This is one real human ear, scanned and sliced. We did not draw any of its anatomy. It is a prototype. Faculty has not reviewed it yet." |
| 0:35 | Pick **Stapes**, then **Focus**, then **Reset**. **Spread apart**, then **Reset** | "A student can bring the smallest bones close, one by one. Each text shows its source." |
| 1:15 | **Lessons**, **Acute otitis media**. **Next** three times | "The model stays healthy. The disease is shown in real photographs. The bulging eardrum is the key sign. What the scan does not contain is a drawing, and it says so." |
| 2:15 | **All lessons**, **Cholesteatoma**. **Next** to step 5 | "Here a student sees why it is dangerous: look how close the facial nerve and the inner ear are." |
| 3:00 | **All lessons**, **The journey of sound**. **Next** twice, **Play** | "Sound moves the eardrum, then the three bones. The movement is enlarged for teaching." |
| 3:40 | **Quiz**, **Find the structure**. Answer one wrong on purpose | "A wrong answer is explained at once. This is practice only. It does not certify a skill." |
| 4:15 | **Leave quiz**, **Sources**. Scroll slowly | "Every source and licence is here, and also what we do not know yet." |
| 4:40 | Stop | "We ask for one thing: a faculty member who reviews it with us." |

Keys that help: `Page Down` and `Page Up` move through a lesson. `F` focuses, `R` resets, `Esc` goes back.

**Second path, without photographs:** skip the two disease lessons and the disease quiz. Use **The ossicles up close** and all of **The journey of sound** instead.

## If something goes wrong
| Problem | Do |
|---|---|
| The model does not load | Reload the page. The lists and texts work even without it |
| The picture is slow | Press Reset, then hide the temporal bone and the dura |
| The browser cannot show 3D | Use Chrome. If that fails, play the backup video |
| The laptop fails | Play the backup video on any device |

## Questions the dean may ask
| Question | Honest answer |
|---|---|
| Is it medically approved? | No. Every text is a draft, and no faculty member has reviewed it yet |
| Does it improve marks? | We have not tested that. We could measure it in a pilot with students |
| Does something like this exist? | Yes. OtoVIS shows a 3D ear in a browser. Ours adds NMC codes to each lesson, a visible review status, and works offline |
| Can it replace dissection? | No. It supports teaching |
| Does it follow the NMC curriculum? | Each lesson names its NMC codes. We mapped them ourselves. NMC does not endorse it |
| Does it use Dhingra? | Only the order of the chapters. No text and no figure. Those need written permission from the publisher |
| Whose ear and whose photographs? | An openly licensed research specimen, OpenEar Delta. The photographs come from Wikimedia Commons, with credit. We hold no record of patient consent |
| What data does it keep on students? | No name and no account. Quiz scores stay in that browser, and a button clears them |
| What does it cost to run? | The software and the ear data have no licence fee. It runs on one laptop. Faculty time is the real cost |

## Open medical questions
These need a faculty member. The full form is `FACULTY_REVIEW_PACKET.md`. `npm run demo:packet` prints it as a PDF with all pictures and texts.

1. Is the specimen a left or a right ear, and which way is up?
2. Does the model named scala vestibuli also hold the vestibule and the semicircular canals?
3. What exactly do the cochleovestibular nerve and dura models include? Is the blue tube the sigmoid sinus?
4. Which segment of the internal carotid artery is shown?
5. Is the text of the seven disease lessons correct, and do the management principles fit the teaching here?
6. Do the photographs show each disease well? Are "chronic mesotympanic otitis media" pictures good examples of the mucosal type?
7. May photographs of real patients be used in the college without a record of their consent?
8. Is the turning axis in the hearing animation acceptable for teaching?
9. In the 25 quiz questions, could any other option also be right?
