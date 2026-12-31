# ObGyn POCUS Simulator: context for continuing this work
© 2026 Yuriy Bronshteyn. All rights reserved. Read SPEC.md, SOURCES.md and STATUS.md first.

Owner: Yuriy Bronshteyn, MD. Never teach him general ultrasound. ObGyn questions (31 Dec 2026, his instruction): settle them from published literature and society guidance, cite them in SOURCES.md, and say where sources disagree. Never ask him to run a command.

How changes ship (31 Dec 2026, his instruction): through this GitHub repository, not zips. Work on a branch, bump the version and "Last updated: Month Year" in the footer, run `node tools/build.js` last and commit `dist/` already built, run the checks, open the pull request yourself. MERGING: whether to merge without asking is not settled yet; ask.

Rules
1. Plain scripts on `window.TEE`, ES5, no frameworks, no template literals, runs from file://. `tools/build.js` writes `dist/`, which is what Netlify serves. The word "TEE" must not appear in any string, markup or CSS.
2. One model: image, scores, truth and Read keys all come from js/obgyn.js (with abdomen, gastric, body, anatomy). If a view looks wrong, fix the anatomy or the view, never the pixels.
3. Engine files shared with the other simulators: vec, anatomy, body, echo, tte, gastric, abdomen. Stamp 2026-12-29.1: body.js adds an opt-in gravid bulge (setBulge), echo.js an opt-in beam for tight-curve probes (psfEndo). Both off unless asked for.
4. js/growth.js is generated: run `node tools/growth.js` after any change to the fetus, uterus or placenta (it sizes the uterus so the deepest pocket lands in its class).
5. Views are defined in the body and solved at run time for each case. `clear` lists points that must not be in shadow.
6. Before delivery: `node tools/check.js`, and look at the pictures (`tools/sheet.js` then `tools/sheet.py`; `tools/test-app.js` leaves screenshots in .checks).
7. Heart motion and M-mode (js/cine.js) are display only.
8. Say "a finger", never "thumb". Terms follow the SRU 2024 lexicon.
