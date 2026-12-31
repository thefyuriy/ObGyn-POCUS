# ObGyn POCUS Simulator: context for continuing this work
© 2026 Yuriy Bronshteyn. All rights reserved. Read SPEC.md, SOURCES.md and STATUS.md first.

Owner: Yuriy Bronshteyn, MD, FASE, the clinical authority. Never teach him ultrasound; ask him to rule on conventions and thresholds. Non-technical: never ask him to run a command. He uses two Macs. Deliver `obgyn-simulator-vX.Y.zip` (never reuse a name), same-named folder inside, version and month in the footer.

Rules
1. Plain scripts on `window.TEE`, ES5, no frameworks, no template literals, runs from file://. `tools/build.js` writes `dist/`, which is what Netlify serves. The word "TEE" must not appear in any string, markup or CSS.
2. One model: image, scores, truth and Read keys all come from js/obgyn.js (with abdomen, gastric, body, anatomy). If a view looks wrong, fix the anatomy or the view, never the pixels.
3. Engine files shared with the other simulators: vec, anatomy, body, echo, tte, gastric, abdomen. Stamp 2026-12-29.1: body.js adds an opt-in gravid bulge (setBulge), echo.js an opt-in beam for tight-curve probes (psfEndo). Both off unless asked for.
4. js/growth.js is generated: run `node tools/growth.js` after any change to the fetus, uterus or placenta (it sizes the uterus so the deepest pocket lands in its class).
5. Views are defined in the body and solved at run time for each case. `clear` lists points that must not be in shadow.
6. Before delivery: `node tools/check.js`, and look at the pictures (`tools/sheet.js` then `tools/sheet.py`; `tools/test-app.js` leaves screenshots in .checks).
7. Heart motion and M-mode (js/cine.js) are display only.
8. Say "a finger", never "thumb". Terms follow the SRU 2024 lexicon.
