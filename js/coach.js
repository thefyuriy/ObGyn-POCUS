/* © 2026 Yuriy Bronshteyn. All rights reserved. */
/* coach.js — the wording and arithmetic behind Acquire and Measure (no page access, so it is tested headless).
   Exposes TEE.Coach. */
(function (G) {
  'use strict';
  var TEE = G.TEE, V = TEE.V, Ob = TEE.Ob, Views = TEE.Views, Bio = Ob.Bio, A = TEE.Anatomy;
  function wrap(a) { return ((a + 180) % 360 + 360) % 360 - 180; }
  function names(ids) { return ids.map(function (k) { return k.split('|').map(function (s) { return (A.NAMES[s] || s).toLowerCase().replace(/^l ovary/, 'left ovary').replace(/^r ovary/, 'right ovary').replace(/^r kidney/, 'right kidney'); }).join(' or '); }); }
  function join(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }

  /* ---------- Acquire ---------- */
  function acquire(id, s) {
    if (s.offTorso) return { title: 'Off the body', text: 'The probe is not on the skin.' };
    var v = Views.BY[id];
    if (s.pass) return { title: ['', 'Adequate', 'Good', 'Excellent'][s.stars], text: v.teach };
    if (s.centreBlocked != null) return { title: 'Blocked window', text: 'The middle of the beam stops at bone or gas ' + Math.round(s.centreBlocked) + ' mm deep. Slide off it, then look again.' };
    if (s.blockedWindow) return { title: 'Right plane, blocked window', text: 'The plane is right, but ' + join(names(s.structures.missing)) + ' lies in shadow. Slide the probe and keep the same aim.' };
    if (s.reversed) return { title: 'Turned around', text: 'The plane is there but the indicator points the opposite way, so the picture is a mirror image. Turn the probe half a turn.' };
    if (s.tilted) return { title: 'Not upright', text: 'A vertical pocket is measured with the probe held straight up and down. Level the probe and slide instead.' };
    if (s.along) return { title: 'Along the beam', text: 'The bone runs away from the probe. Move until it lies across the screen.' };
    if (s.structures.unwanted.length && s.match.plane <= s.tol.plane[0]) return { title: 'Too far', text: 'This level shows the ' + join(names(s.structures.unwanted)) + ', which does not belong in this view. Slide a little.' };
    if (s.match.plane > s.tol.plane[0]) return { title: 'Plane is off', text: 'The plane is ' + Math.round(s.match.plane) + '° from this view.' + (s.structures.missing.length ? ' Not seen yet: ' + join(names(s.structures.missing)) + '.' : '') };
    if (s.match.anchor > s.tol.anchor[0]) return { title: 'Wrong level', text: 'The angle is right but the plane passes ' + Math.round(s.match.anchor) + ' mm from the target.' + (s.structures.missing.length ? ' Not seen yet: ' + join(names(s.structures.missing)) + '.' : '') };
    if (!s.match.inSector) return { title: 'Off the picture', text: 'The target is in this plane but outside the picture. Slide or rock until it comes into view.' };
    return { title: 'Not yet', text: 'Not seen yet: ' + join(names(s.structures.missing)) + '.' };
  }
  /* the next move: the control that is furthest (for its range) from the standard position, in words */
  function hint(id, win, state) {
    var v = Views.BY[id], c = Views.canon(id); if (!c) return ''; if (win !== v.window) return 'Go to the ' + TEE.TTE.WINDOWS[v.window].name.toLowerCase() + ' window. ' + v.how;
    var d = { u: c.state.u - state.u, v: c.state.v - state.v, rot: wrap(c.state.rot - state.rot), fan: c.state.fan - state.fan, rock: c.state.rock - state.rock }, k, best = null, W = { u: 12, v: 12, rot: 15, fan: 8, rock: 10 }, flank = TEE.TTE.WINDOWS[win].side !== 'front', cav = TEE.TTE.WINDOWS[win].cavity;
    for (k in d) { var w = Math.abs(d[k]) / W[k]; if (!best || w > best.w) best = { k: k, w: w, d: d[k] }; }
    if (best.w < 0.5) return v.how + ' You are within a few degrees and millimetres of it.';
    var n = Math.round(Math.abs(best.d)), up = best.d > 0, t = { u: flank ? 'Slide about ' + n + ' mm toward the ' + (up ? 'front' : 'back') : 'Slide about ' + n + ' mm toward the patient\'s ' + (up ? 'left' : 'right'), v: cav ? (up ? 'Advance' : 'Withdraw') + ' the probe about ' + n + ' mm' : 'Slide about ' + n + ' mm toward the ' + (up ? 'head' : 'feet'),
      rot: 'Rotate about ' + n + '° ' + (up ? 'counter-clockwise (E)' : 'clockwise (Q)'), fan: 'Fan about ' + n + '° ' + (up ? 'up on the tilt pad (W)' : 'down on the tilt pad (S)'), rock: 'Rock about ' + n + '° ' + (up ? 'to the right on the tilt pad (D)' : 'to the left on the tilt pad (A)') }[best.k];
    return v.how + ' Next move: ' + t + '.';
  }

  /* ---------- Measure ---------- */
  function pct(a, b) { return 100 * (a - b) / b; }
  /* TOLERANCES (v0.2, SPEC). Published interobserver 95 % limits describe the gap between TWO people; one person's own error is that
     divided by the square root of 2. CRL 14.6 % (Pexsters 2011) -> 10 %; BPD 6.65 % (Napolitano 2014) -> 5 %; AC 9.1 % and FL 11.1 %
     (Sarris 2012) -> 6.5 % and 8 %; endometrium 1.02 +/- 0.82 mm between readers (PubMed 9660438) -> 1.8 mm. The mm floors for small structures, the pocket and the
     heart rate have no published basis. */
  var KINDS = {
    endo: { name: 'Endometrium', view: 'tv-sag', slots: ['Thickness'], unit: 'mm', stage: ['np'], ok: function (e, t) { return Math.abs(e) <= 1.8; }, how: 'Sagittal view of the uterus. Measure the bright stripe at its thickest, outer edge to outer edge, straight across.', truth: function (T) { return T.endo; } },
    crl: { name: 'Crown-rump length', view: 'crl', slots: ['Crown to rump'], unit: 'mm', stage: ['t1'], ok: function (e, t) { return Math.abs(e) <= Math.max(1.5, 0.10 * t); }, how: 'The embryo at its longest. One caliper on the crown, one on the rump. Leave out the yolk sac.', truth: function (T) { return T.crl; }, ga: Bio.gaCRL, src: 'Robinson' },
    fhr: { name: 'Heart rate, M-mode', view: null, slots: ['One beat'], unit: 'bpm', stage: ['t1', 't2'], ok: function (e, t) { return Math.abs(e) <= 0.06 * t; }, how: 'Put the M-mode line through the beating heart. On the strip mark the same point on two neighbouring beats.', truth: function (T) { return T.fhr; }, mm: true },
    bpd: { name: 'Biparietal diameter', view: 'bpd', slots: ['Outer edge to inner edge'], unit: 'mm', stage: ['t2'], ok: function (e, t) { return Math.abs(e) <= Math.max(2, 0.05 * t); }, how: 'Transthalamic plane. From the outer edge of the near skull to the inner edge of the far skull, at right angles to the midline.', truth: function (T) { return T.bpd; }, ga: Bio.gaBPD, src: 'Hadlock 1984' },
    ac: { name: 'Abdominal circumference', view: 'ac', slots: ['Front to back of the fetus', 'Side to side'], unit: 'mm', stage: ['t2'], ok: function (e, t) { return Math.abs(e) <= 0.065 * t; }, how: 'Round section with the stomach bubble. Two diameters at right angles, skin to skin. The circumference is worked out from the two.', calc: function (m) { return Math.PI * (m[0] + m[1]) / 2; }, truth: function (T) { return T.ac; }, ga: Bio.gaAC, src: 'Hadlock 1984' },
    fl: { name: 'Femur length', view: 'femur', slots: ['End to end of the shaft'], unit: 'mm', stage: ['t2'], ok: function (e, t) { return Math.abs(e) <= Math.max(2, 0.08 * t); }, how: 'The whole shaft, lying across the screen. One caliper on each end of the bone.', truth: function (T) { return T.fl; }, ga: Bio.gaFL, src: 'Hadlock 1984' },
    dvp: { name: 'Deepest vertical pocket', view: 'pocket', slots: ['Straight up and down'], unit: 'mm', stage: ['t2'], ok: function (e, t) { return Math.abs(e) <= Math.max(6, 0.15 * t); }, how: 'Search the whole uterus with the probe upright. Measure the deepest pocket, at least 1 cm wide, free of cord and limbs, straight up and down.', truth: function (T) { return T.dvp.mm; } }
  };
  function fluidClass(mm) { return mm < 20 ? 'low' : mm >= 80 ? 'high' : 'normal'; }
  function judge(kind, vals, state, win) {         // vals: the slot values (mm, or bpm)
    var K = KINDS[kind], T = Ob.truth(), t = K.truth(T), m = K.calc ? K.calc(vals) : vals[0], e = m - t, ok = K.ok(e, t), out = { value: m, truth: t, err: pct(m, t), ok: ok, lines: [] };
    if (K.view && state) {
      var sc = win === Views.BY[K.view].window ? Views.score(K.view, state) : { pass: false }; out.view = sc.pass;
      if (!sc.pass) out.lines.push(ok ? 'The number is close, but this picture is not the ' + Views.BY[K.view].name.toLowerCase() + ' view, so it does not count.' : 'This picture is not the ' + Views.BY[K.view].name.toLowerCase() + ' view. ' + (win === Views.BY[K.view].window ? acquire(K.view, sc).text : ''));
      out.ok = ok && sc.pass;
    }
    if (K.ga && m > 0) out.lines.push('Your measurement dates the pregnancy at ' + Bio.fmt(K.ga(m)) + ' (' + K.src + '). The case is ' + Bio.fmt(T.ga) + '.');
    if (kind === 'dvp') out.lines.push('Your pocket is ' + (m / 10).toFixed(1) + ' cm: ' + fluidClass(m) + ' fluid. The deepest pocket in this uterus is ' + (t / 10).toFixed(1) + ' cm: ' + fluidClass(t) + '.');
    if (kind === 'fhr') out.lines.push('Name the rate against the age: this case is ' + Bio.fmt(T.ga) + '.');
    return out;
  }
  function kindsFor(stage) { return Object.keys(KINDS).filter(function (k) { return KINDS[k].stage.indexOf(stage) >= 0; }); }

  /* ---------- random cases ---------- */
  function pick(a, rnd) { return a[Math.floor((rnd || Math.random)() * a.length) % a.length]; }
  function randomCase(stage, rnd) {
    var c = { stage: stage, finding: 'normal', version: 'ante', bladder: stage === 't2' ? 'half' : 'empty', free: 'none', fhr: 'normal', fluid: 'normal', lie: 'cephalic', placenta: 'posterior' };
    if (stage === 'np') { c.ga = 0; c.finding = pick(['normal', 'thick', 'normal'], rnd); }
    if (stage === 't1') { c.ga = pick([6, 7, 8, 9, 10, 11, 12], rnd); c.fhr = pick(['normal', 'normal', 'normal', 'brady'], rnd); }
    if (stage === 't2') { c.ga = pick([16, 20, 24, 28, 32, 36], rnd); c.lie = pick(['cephalic', 'cephalic', 'breech', 'transverse'], rnd); c.placenta = pick(['posterior', 'anterior', 'fundal'], rnd); c.fluid = pick(['normal', 'normal', 'oligo', 'poly'], rnd); c.fhr = pick(['normal', 'normal', 'brady', 'tachy'], rnd); }
    return c;
  }
  TEE.Coach = { acquire: acquire, hint: hint, KINDS: KINDS, kindsFor: kindsFor, judge: judge, randomCase: randomCase, pick: pick, fluidClass: fluidClass, names: names, join: join };
})(typeof window !== 'undefined' ? window : globalThis);
