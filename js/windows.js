/* © 2026 Yuriy Bronshteyn. All rights reserved. */
/* windows.js — the ObGyn simulator's probe windows (app file; the engine's tte.js turns a window + state
   into a probe pose).

     pelvis   transabdominal, just above the pubic bone (curvilinear)
     abdomen  the pregnant belly, from the pubic bone to the fundus (curvilinear)
     ruq      right flank, for Morison's pouch (curvilinear; FAST's window)
     tv       transvaginal: the tip sits in the vaginal fornix just below the cervix and looks toward the
              head (endocavitary, tight curve, very wide field). u = slide to the patient's left, v = depth of
              insertion. Its surface is not skin, so Body.surface is answered here for any window
              carrying `cavity`; the engine file is untouched. */
(function (G) {
  'use strict';
  var TEE = G.TEE, B = TEE.Body, CURV = { R: 60, fov: 65 }, ENDO = { R: 10, fov: 130 };
  var WINDOWS = {
    pelvis: {
      id: 'pelvis', name: 'Suprapubic', pos: 'supine', side: 'front',
      home: { u: -12, v: -358, rot: 0, fan: 0, rock: 0, press: 4 },
      u: [-72, 48], v: [-392, -300], press: [0, 30], pressTilt: 0,
      i0: [0, 0, 1], lim: { rot: 180, fan: 60, rock: 60 },
      depth: 140, depthRange: [60, 240], probe: CURV,
      hint: 'Just above the pubic bone in the midline, indicator toward the head. A full bladder is the window.'
    },
    abdomen: {
      id: 'abdomen', name: 'Pregnant abdomen', pos: 'supine', side: 'front',
      home: { u: -12, v: -270, rot: 0, fan: 0, rock: 0 },
      u: [-112, 88], v: [-385, -110],
      i0: [0, 0, 1], lim: { rot: 180, fan: 60, rock: 60 },
      depth: 170, depthRange: [80, 240], probe: CURV,
      hint: 'On the pregnant abdomen, anywhere from the pubic bone to the top of the uterus.'
    },
    ruq: {
      id: 'ruq', name: 'Right flank', pos: 'supine', side: 'right', phi0: -90,
      home: { u: 0, v: -200, rot: 0, fan: 0, rock: 0, press: 0 },
      u: [-55, 40], v: [-270, -150],
      i0: [0, 0, 1], lim: { rot: 180, fan: 60, rock: 60 },
      depth: 160, depthRange: [80, 240], probe: CURV,
      hint: 'Right mid-axillary line, between the lower ribs, indicator toward the head.'
    },
    tv: {
      id: 'tv', name: 'Transvaginal', pos: 'supine', side: 'front', cavity: true,
      home: { u: -12, v: 0, rot: 0, fan: 0, rock: 0 },
      u: [-30, 6], v: [-6, 8],
      i0: [0, 1, 0], lim: { rot: 180, fan: 60, rock: 45 },
      depth: 90, depthRange: [50, 150], probe: ENDO,
      hint: 'Endocavitary probe in the vagina, bladder empty, indicator toward the ceiling.'
    }
  };
  var surf0 = B.surface;
  B.surface = function (u, v, W) {
    if (!W || !W.cavity) return surf0(u, v, W);
    return { p: [u, -48 + 0.2 * v, -407 + v], n: TEE.V.norm([0, 0.12, 1]), t: [0, 1, 0], phi: 0 };
  };
  TEE.TTE.setWindows(WINDOWS, ['pelvis', 'abdomen', 'ruq', 'tv']);
  TEE.Echo.setOptions({ enhance: true, spineSlab: 6, paint: 'physical', grain: 0.2, speckleTail: 2.5, psfEndo: { th: 1.5, rho: 0.4 } });
})(typeof window !== 'undefined' ? window : globalThis);
