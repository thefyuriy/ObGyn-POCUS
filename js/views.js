/* © 2026 Yuriy Bronshteyn. All rights reserved. */
/* views.js — the ObGyn views, their anatomic definitions, the solver that finds each one, and the score.

   A view is defined IN THE BODY, from the model of the case in force, never by a stored probe state:
     plane views   { N, anchor, I }   the plane's normal, a landmark in it, and where the indicator points
     line views    { d, anchor }      a line (the embryo, the femur) that the plane must contain
     free views    { anchor }         any plane through the landmark that shows the structure
   Because the fetus lies differently in every case, the state that shows a view is found when it is
   needed (solve, about a third of a second, remembered per case).

   SCORING is route-independent: the learner's physical plane against the definition.
     PASS = the required structures are visible (nothing behind bone or gas counts) AND the plane within
     25 degrees AND the landmark within 14 mm of the plane and inside the picture AND the centre of the beam not
     blocked within 40 mm. Small targets (fetal planes, embryo) carry tighter limits (view.tol).
     Two stars 12 degrees / 6 mm, three stars 6 degrees / 3 mm. Hints cap the score at two.  Exposes TEE.Views. */
(function (G) {
  'use strict';
  var TEE = G.TEE, V = TEE.V, A = TEE.Anatomy, Ob = TEE.Ob, TTE = TEE.TTE, Echo = TEE.Echo;
  var UP = [0, 0, 1], RT = [-1, 0, 0], FRONT = [0, 1, 0], X0 = -12;
  var TOL = { pass: { plane: 25, anchor: 14 }, two: { plane: 12, anchor: 6 }, three: { plane: 6, anchor: 3 } };

  function early(c) { return c.stage !== 't2'; }
  function late(c) { return c.stage === 't2'; }
  function iuSac() { var m = Ob.model(); return m.sacs.length > 0 && !m.sacs[0].inter; }
  function axisN(s) { var U = Ob.uterus(), a = Ob.onU(s - 0.04), b = Ob.onU(s + 0.04); return V.norm(V.sub(b, a)); }
  function fTol() { var f = Ob.fetus(); return { plane: [18, 10, 6], anchor: [Math.min(9, 0.12 * f.bpd), Math.min(5, 0.07 * f.bpd), 2.5] }; }
  function lateDepth(k) { return function (c) { return Math.round((Ob.lin([[16, 130], [20, 140], [28, 160], [36, 180]], c.ga) + (k || 0)) / 10) * 10; }; }
  /* a point some way (mm) down the cervix from the internal os */
  function cervixAt(d) { var r = Ob.uterus().cv; return V.add(Ob.innerOs(), V.mul(V.norm(r.d), -d)); }
  /* what hides a point from the probe: the depth (mm) at which the beam toward it stops, or null */
  function hidden(pose, q) { var r = V.sub(q, pose.apex), l = V.len(r), t; r = V.mul(r, 1 / l); for (t = pose.R + 1.5; t < l - 2; t += 1.5) { var o = pose.apex; if (A.blocking(o[0] + r[0] * t, o[1] + r[1] * t, o[2] + r[2] * t)) return t - pose.R; } return null; }
  function hiddenPoints(v, pose, n) { return v.clear ? v.clear().slice(0, n || 9).filter(function (q) { return hidden(pose, q) != null; }).length : 0; }
  function fetalI(n) { return Math.abs(n[0]) > 0.75 ? UP : RT; }

  var LIST = [
    { id: 'ut-sag', group: 'ta', name: 'Uterus, sagittal', short: 'Uterus · sagittal', window: 'pelvis', scoreDepth: 140, when: early, bladder: 'full', loose: true, starts: [{ u: -12, v: -358, rot: 0, fan: 0, rock: -4, press: 4 }],
      def: function () { return { N: [1, 0, 0], I: UP, anchor: Ob.onU(Ob.uterus().retro ? 0.15 : 0.45) }; }, req: ['UTERUS', 'CERVIX', 'BLADDER'], bonus: ['ENDO', 'FF_PEL'], want: { UTERUS: 8, CERVIX: 2.5, BLADDER: 8, ENDO: 1, FF_PEL: 1 },
      how: 'Just above the pubic bone in the midline, indicator toward the head. The full bladder is the window: the uterus lies behind it, fundus on the left of the screen, cervix on the right.',
      teach: 'Uterus, sagittal: fundus, body and cervix in one plane behind the bladder, with the cul-de-sac behind the cervix.' },
    { id: 'ut-trans', group: 'ta', name: 'Uterus, transverse', short: 'Uterus · transverse', window: 'pelvis', scoreDepth: 140, when: early, bladder: 'full',
      def: function () { var c = Ob.onU(0.55); return { N: V.norm(V.cross(V.sub(c, [X0, 76, -350]), [-1, 0, 0])), I: RT, anchor: c }; }, req: ['UTERUS', 'BLADDER'], bonus: ['OVR', 'OVL', 'ENDO', 'GSAC'], want: { UTERUS: 7, BLADDER: 8, OVR: 1, OVL: 1, ENDO: 1, GSAC: 1 },
      how: 'From the sagittal view turn a quarter turn so that the indicator points to the patient\'s right, then tilt until the body of the uterus is cut straight across.',
      teach: 'Uterus, transverse: the body in cross-section, a round or oval shape in the midline, with an ovary to each side when the bladder is full.' },
    { id: 'tv-sag', group: 'tv', name: 'Uterus, transvaginal sagittal', short: 'TV · sagittal', window: 'tv', scoreDepth: function (c) { return c.stage === 'np' ? 90 : Math.round(Ob.lin([[5, 90], [8, 100], [12, 140]], c.ga) / 10) * 10; }, when: early, bladder: 'empty',
      def: function () { return { N: [1, 0, 0], I: FRONT, anchor: Ob.onU(0.45) }; }, req: ['UTERUS', 'CERVIX'], bonus: ['ENDO', 'GSAC'], want: { UTERUS: 8, CERVIX: 4, ENDO: 1, GSAC: 1 },
      how: 'Bladder empty, indicator toward the ceiling. Sweep from side to side until the cervix and the whole length of the uterus lie in one plane.',
      teach: 'Transvaginal sagittal: the cervix is nearest the probe, the body of the uterus leans toward the bladder (left of the screen) when it is anteverted.' },
    { id: 'tv-cor', group: 'tv', name: 'Uterus, transvaginal coronal', short: 'TV · coronal', window: 'tv', scoreDepth: function (c) { return c.stage === 'np' ? 90 : Math.round(Ob.lin([[5, 90], [8, 100], [12, 140]], c.ga) / 10) * 10; }, when: early, bladder: 'empty',
      def: function () { var c = Ob.onU(0.55), tip = [X0, -48, -405], q = V.norm(V.sub(c, tip)); return { N: V.norm(V.cross(q, [-1, 0, 0])), I: RT, anchor: c }; }, req: ['UTERUS'], bonus: ['ENDO', 'GSAC', 'OVR', 'OVL'], want: { UTERUS: 6, ENDO: 1, GSAC: 1, OVR: 1, OVL: 1 },
      how: 'From the sagittal view turn a quarter turn so that the indicator points to the patient\'s right, then tilt through the body of the uterus.',
      teach: 'Transvaginal coronal: the body of the uterus cut across. Sweep from here to each side for the ovaries.' },
    { id: 'ov-r', group: 'tv', name: 'Right ovary', short: 'R ovary', window: 'tv', scoreDepth: 90, when: early, bladder: 'empty', tolA: [10, 6, 3],
      def: function () { return { anchor: Ob.model().ovR.c }; }, req: ['OVR'], bonus: ['ILIAC', 'ADM', 'CYST'], want: { OVR: 2.4, ILIAC: 0.3, ADM: 1, CYST: 2 },
      how: 'Transvaginal, aim to the patient\'s right beside the uterus. The ovary is the oval with small dark follicles, lying in front of the iliac vessels.',
      teach: 'Right ovary: an oval with small round follicles beside the uterus. Look between the ovary and the uterus for an extra mass.' },
    { id: 'ov-l', group: 'tv', name: 'Left ovary', short: 'L ovary', window: 'tv', scoreDepth: 90, when: early, bladder: 'empty', tolA: [10, 6, 3],
      def: function () { return { anchor: Ob.model().ovL.c }; }, req: ['OVL'], bonus: ['ILIAC'], want: { OVL: 2.4, ILIAC: 0.3 },
      how: 'Transvaginal, aim to the patient\'s left beside the uterus.',
      teach: 'Left ovary: the same search on the other side. Both sides belong in every early pregnancy examination.' },
    { id: 'iup', group: 'tv', name: 'Gestational sac and its contents', short: 'Gestational sac', window: 'tv', scoreDepth: function (c) { return Math.round(Ob.lin([[5, 90], [8, 100], [12, 140]], c.ga) / 10) * 10; }, when: function (c) { return c.stage === 't1' && iuSac(); }, bladder: 'empty', tolA: [6, 4, 2],
      def: function (c) { var m = Ob.model(); return { anchor: m.yolks.length && c.ga < 11.5 ? m.yolks[0].c : m.emb.length ? m.emb[0].c : m.sacs[0].c }; },
      req: function (c) { var m = Ob.model(); return m.yolks.length ? ['GSAC', 'YOLK'] : m.emb.length ? ['GSAC', 'EMB'] : ['GSAC']; }, bonus: ['EMB'], want: { GSAC: function () { var r = Ob.model().sacs[0].r; return 1.6 * r[1] * r[2] / 100; }, YOLK: function () { var y = Ob.model().yolks[0]; return y ? 2.2 * y.r[0] * y.r[0] / 100 : 0.1; }, EMB: function () { var e = Ob.model().emb[0]; return e ? 0.12 * e.crl * e.crl / 100 : 0.1; } },
      how: 'Fan slowly through the sac from edge to edge. A yolk sac or an embryo inside it is what makes this an intrauterine pregnancy.',
      teach: 'The sac lies within the uterus with myometrium all round it, and contains a yolk sac or an embryo.' },
    { id: 'crl', group: 'tv', name: 'Embryo, longest axis', short: 'Embryo · CRL', window: 'tv', scoreDepth: function (c) { return Math.round(Ob.lin([[5, 90], [8, 100], [12, 140]], c.ga) / 10) * 10; }, when: function (c) { return c.stage === 't1' && iuSac() && Ob.model().emb.length > 0; }, bladder: 'empty', tolA: [5, 3, 1.8], measure: 'crl',
      def: function () { var e = Ob.model().emb[0]; return { d: e.d, len: e.crl, anchor: e.c }; }, req: ['EMB'], bonus: ['GSAC'], want: { EMB: function () { var e = Ob.model().emb[0]; return (e.big ? 0.20 : 0.30) * e.crl * e.crl / 100; }, GSAC: 1 },
      how: 'Find the embryo, then turn the probe until it is at its longest, crown at one end and rump at the other.',
      teach: 'The crown-rump length is measured with the embryo at its longest. A plane that cuts it obliquely makes the pregnancy look younger.' },
    { id: 'ruq', group: 'ruq', name: "Morison's pouch", short: "Morison's pouch", window: 'ruq', scoreDepth: 160, when: early,
      def: function () { return { N: [0.4654, 0.882, -0.0738], I: UP, anchor: TEE.Abdomen.L.MOR }; }, seed: { u: 1.1, v: -172.8, rot: -4.8, fan: -27, rock: 7.8 }, req: ['LIVER', 'RKID'], bonus: ['LTIP', 'FF_MOR', 'FF_TIP'], want: { LIVER: 6, RKID: 5, LTIP: 1, FF_MOR: 0.6, FF_TIP: 0.6 },
      how: 'Right flank, mid-axillary line, indicator toward the head: liver and right kidney with the space between them, and the lower tip of the liver.',
      teach: "Free fluid here, with a positive pregnancy test and no pregnancy in the uterus, points to a ruptured ectopic." },

    { id: 'os', group: 'ob', name: 'Lower uterus and cervix, sagittal', short: 'Lower uterus', window: 'abdomen', scoreDepth: function () { var o = Ob.innerOs(), y = TEE.Body.skinY(X0, -355); return Math.max(140, Math.ceil((Math.hypot(y - o[1], -355 - o[2]) + 38) / 10) * 10); }, when: late, tolA: [12, 6, 3], loose: true, clear: function () { return [Ob.innerOs(), cervixAt(14), cervixAt(24)]; }, starts: [{ u: -12, v: -338, rot: 0, fan: 0, rock: -20 }, { u: -12, v: -345, rot: 0, fan: 0, rock: -16 }, { u: -12, v: -362, rot: 0, fan: 0, rock: -14 }, { u: -12, v: -352, rot: 0, fan: 0, rock: -22 }],
      def: function () { return { N: [1, 0, 0], I: UP, anchor: Ob.innerOs() }; }, req: ['CERVIX', ['FHEAD', 'FBODY', 'AMNI', 'PLAC']], bonus: ['BLADDER'], want: { CERVIX: 2.5, FHEAD: 1, FBODY: 6, AMNI: 4, PLAC: 4, BLADDER: 2 },
      how: 'Sagittal in the midline just above the pubic bone, aimed toward the feet behind the bladder: the cervix, the internal os, and whatever lies over it.',
      teach: 'Two questions in one view: which part of the fetus is lowest, and how far the edge of the placenta lies from the internal os.' },
    { id: 'plac', group: 'ob', name: 'Placenta', short: 'Placenta', window: 'abdomen', scoreDepth: lateDepth(0), when: late,
      def: function () { var p = Ob.model().pl, o = Ob.onU(p.s); return { anchor: V.lerp(p.c, o, Math.min(0.5, p.th * 0.5 / Math.max(1, V.len(V.sub(o, p.c))))) }; }, req: ['PLAC'], bonus: ['CORD'], want: { PLAC: 14, CORD: 0.3 },
      how: 'Sweep the uterus from side to side and top to bottom until the placenta fills the picture, then follow its lower edge toward the cervix.',
      teach: 'The placenta is an even grey layer on the inside of the uterine wall. Name its side, then find its lower edge.' },
    { id: 'pocket', group: 'ob', name: 'Deepest pocket of fluid', short: 'Fluid pocket', window: 'abdomen', scoreDepth: lateDepth(0), when: late, tolA: [8, 5, 3], plumb: 25, measure: 'dvp',
      def: function () { var d = Ob.truth().dvp; return { anchor: [d.x, (d.y0 + d.y1) / 2, d.z], beam: [0, -1, 0] }; }, req: ['AMNI'], bonus: [], want: { AMNI: 3 },
      how: 'Hold the probe upright, straight down to the floor, and slide over the whole uterus looking for the deepest black pocket with no cord or limb in it.',
      teach: 'The deepest vertical pocket is measured straight up and down, at least 1 cm wide, free of cord and limbs.' },
    { id: 'bpd', group: 'ob', name: 'Fetal head, transthalamic', short: 'Head · BPD', window: 'abdomen', scoreDepth: lateDepth(0), when: late, tol: fTol, measure: 'bpd',
      def: function () { var f = Ob.fetus(); return { N: f.C, I: fetalI(f.C), anchor: f.Hc }; }, req: ['FHEAD', 'THAL', ['CSP', 'FALX']], bonus: [], excl: ['CEREB'], want: { FHEAD: function () { return 0.022 * Ob.fetus().hc * 1; }, THAL: function () { var b = Ob.fetus().bpd; return 0.0004 * b * b; }, CSP: 0.1, FALX: 0.12 },
      how: 'Find the head, turn until it is an oval with a midline, then slide to the level of the thalami and the cavum. The cerebellum must not be in the picture.',
      teach: 'Biparietal diameter plane: an oval skull, a midline interrupted by the cavum in front, the two thalami level with each other.' },
    { id: 'ac', group: 'ob', name: 'Fetal abdomen', short: 'Abdomen · AC', window: 'abdomen', scoreDepth: lateDepth(0), when: late, tol: fTol, measure: 'ac',
      def: function () { var f = Ob.fetus(); return { N: f.C, I: fetalI(f.C), anchor: f.ac0 }; }, req: ['FSTOM', 'FLIVER', 'FSPINE'], bonus: ['FUV'], excl: ['FCHAM'], want: { FSTOM: function () { var r = Ob.fetus().r; return 0.0009 * r * r; }, FLIVER: function () { var r = Ob.fetus().r; return 0.006 * r * r; }, FSPINE: 0.15, FUV: 0.2 },
      how: 'From the head slide along the spine to the abdomen and square the plane to it: a round section with the stomach bubble and the umbilical vein, no heart.',
      teach: 'Abdominal circumference plane: round, with the stomach bubble, the short curve of the umbilical vein and one spine.' },
    { id: 'femur', group: 'ob', name: 'Femur', short: 'Femur · FL', window: 'abdomen', scoreDepth: lateDepth(0), when: late, tol: function () { var f = Ob.fetus(); return { plane: [12, 7, 4], anchor: [Math.max(3, 0.07 * f.fl), 2.6, 1.6] }; }, measure: 'fl', square: 45,
      def: function () { var b = Ob.fetus().fem; return { d: V.norm(b.d), len: Ob.fetus().fl, anchor: V.lerp(b.a, b.end, 0.5) }; }, req: ['FEMUR'], bonus: [], want: { FEMUR: function () { var f = Ob.fetus(); return f.fl * 2 * f.fem.rad * 0.92 / 100; } },
      how: 'From the abdomen slide to the rump, find a thigh, then turn until the bone is at its longest and lies across the screen.',
      teach: 'Femur length: the whole shaft in one plane, both ends seen, lying across the beam and not along it.' },
    { id: 'heart', group: 'ob', name: 'Fetal heart, four-chamber', short: 'Heart · 4 chambers', window: 'abdomen', scoreDepth: lateDepth(0), when: late, tol: fTol, mmode: true,
      def: function () { var f = Ob.fetus(); return { N: f.C, I: fetalI(f.C), anchor: f.H.c }; }, req: ['FHRT', 'FCHAM'], bonus: ['FSPINE'], want: { FHRT: function () { var r = Ob.fetus().H.r; return 0.010 * r * r; }, FCHAM: function () { var r = Ob.fetus().H.r; return 0.007 * r * r; }, FSPINE: 0.1 },
      how: 'From the abdomen slide toward the head into the chest, square to the spine, until the four chambers meet at the centre.',
      teach: 'Four-chamber plane: the heart fills about a third of the chest and points to the left. Here it serves to show cardiac activity and to place the M-mode line.' }
  ];
  var BY = {}; LIST.forEach(function (v) { BY[v.id] = v; });
  var GROUPS = [{ id: 'ta', name: 'Through the abdomen' }, { id: 'tv', name: 'Transvaginal' }, { id: 'ruq', name: 'Right flank' }, { id: 'ob', name: 'Pregnant abdomen' }];

  function depthOf(v) { return typeof v.scoreDepth === 'function' ? v.scoreDepth(Ob.getCase()) : v.scoreDepth; }
  function applicable(v) { return !!v.when(Ob.getCase()); }
  function list() { var c = Ob.getCase(); return LIST.filter(function (v) { return v.when(c); }); }
  function reqs(v) { return typeof v.req === 'function' ? v.req(Ob.getCase()) : v.req; }
  function want(v, s) { var w = v.want && v.want[s]; if (typeof w === 'function') w = w(); return w != null ? w : 1; }
  function tol(v) {
    var t = v.tol ? v.tol() : { plane: [TOL.pass.plane, TOL.two.plane, TOL.three.plane], anchor: [TOL.pass.anchor, TOL.two.anchor, TOL.three.anchor] };
    return v.tolA ? { plane: t.plane, anchor: v.tolA } : t;
  }

  /* ---------- geometry of a pose against a view ---------- */
  function match(v, pose, def) {
    var d = def || v.def(Ob.getCase()), rel = V.sub(d.anchor, pose.apex), Nc = pose.Nc, dist = Math.abs(V.dot(rel, Nc)), ax = V.dot(rel, pose.L), ay = V.dot(rel, pose.n), rho = Math.hypot(ax, ay), half = pose.fov / 2 * V.DEG;
    var m = { anchor: dist, x: ax, depth: rho - pose.R, plane: 0, reversed: false, beam: 0 };
    m.inSector = rho > pose.R + 3 && Math.abs(Math.atan2(ax, ay)) < half * 0.95 && rho < pose.R + depthOf(v);
    if (d.N) { m.plane = Math.acos(Math.min(1, Math.abs(V.dot(Nc, d.N)))) / V.DEG; m.reversed = V.dot(pose.i, d.I) < 0 && Math.abs(V.dot(V.norm(pose.i), d.I)) > 0.2; }
    if (d.d) { m.plane = Math.asin(Math.min(1, Math.abs(V.dot(Nc, d.d)))) / V.DEG; m.cross = Math.acos(Math.min(1, Math.abs(V.dot(pose.n, d.d)))) / V.DEG; }
    if (d.beam) m.beam = V.angle(pose.n, d.beam) / V.DEG;
    return m;
  }
  function reqArea(ar, r) { if (!Array.isArray(r)) return ar[r] || 0; var b = 0; r.forEach(function (s) { b = Math.max(b, ar[s] || 0); }); return b; }
  function reqOK(v, ar, r) { return (Array.isArray(r) ? r : [r]).some(function (s) { return (ar[s] || 0) >= 0.30 * want(v, s); }); }
  function reqKey(r) { return Array.isArray(r) ? r.join('|') : r; }
  function blockedFraction(r) { var sh = A.SIDX.SHADOW, tot = 0, k; for (k = 0; k < r.inS.length; k++) if (r.inS[k]) tot++; return tot ? r.cnt[sh] / tot : 0; }
  function structureCheck(v, pose, opt) {
    var D = depthOf(v), px = D / 125, r = Echo.raster(pose, D, px, opt || { bins: 121, step: 1.2 }), ar = Echo.areas(r), miss = [], extra = [];
    reqs(v).forEach(function (s) { if (!reqOK(v, ar, s)) miss.push(reqKey(s)); });
    (v.excl || []).forEach(function (s) { if ((ar[s] || 0) > 0.25) extra.push(s); });
    if (hiddenPoints(v, pose, 2) && miss.indexOf('CERVIX') < 0 && !(opt && opt.noBlock)) miss.push('CERVIX');
    return { ok: !miss.length && !extra.length, missing: miss, unwanted: extra, areas: ar, blocked: blockedFraction(r), raster: r };
  }
  function atRest(fn) { var p = Ob.phase(); Ob.setPhase(0); try { return fn(); } finally { Ob.setPhase(p); } }

  function score(id, state, hintsUsed) { return atRest(function () { return scoreIn(id, state, hintsUsed); }); }
  function scoreIn(id, state, hintsUsed) {
    var v = BY[id], pose = TTE.pose(v.window, state); if (!pose) return { pass: false, stars: 0, offTorso: true };
    if (!applicable(v)) return { pass: false, stars: 0, notHere: true };
    var m = match(v, pose), t = tol(v), s = structureCheck(v, pose), plumb = v.plumb && m.beam > v.plumb, along = v.square && m.cross < v.square;
    var geom = m.plane <= t.plane[0] && m.anchor <= t.anchor[0] && m.inSector && !m.reversed && !plumb && !along;
    var cb = v.window === 'tv' ? null : TTE.centreBlock(pose, 80), onGas = cb != null && cb < 40, pass = geom && s.ok && !onGas, stars = 0;
    if (pass) { stars = 1; if (m.plane <= t.plane[1] && m.anchor <= t.anchor[1]) stars = 2; if (m.plane <= t.plane[2] && m.anchor <= t.anchor[2]) stars = 3; if (hintsUsed && stars > 2) stars = 2; }
    var blockedWindow = false;
    if (geom && !s.ok && s.missing.length) { var ar2 = structureCheck(v, pose, { bins: 121, step: 1.4, noBlock: true }).areas; blockedWindow = reqs(v).every(function (r) { return reqOK(v, ar2, r); }); }
    return { pass: pass, stars: stars, match: m, tol: t, structures: s, pose: pose, state: pose.state, reversed: m.reversed, tilted: !!plumb, along: !!along, blockedWindow: blockedWindow, centreBlocked: onGas ? cb : null };
  }

  /* ---------- the solver ---------- */
  var KEYS = ['u', 'v', 'rot', 'fan', 'rock'];
  function geomCost(v, d, D, st) {
    var p = TTE.pose(v.window, st); if (!p) return 1e9;
    var m = match(v, p, d), c = m.anchor * m.anchor * 4, half = p.fov / 2 * V.DEG, s = p.state;
    c += 1.6 * m.plane * m.plane;
    if (d.N) { var io = V.dot(V.norm(p.i), d.I); c += io < 0.3 ? 4000 * (0.3 - io) : 0; }
    if (d.d) c += 0.5 * Math.pow(Math.max(0, 75 - m.cross), 2);
    if (d.beam) c += 3 * Math.max(0, m.beam - 4) * Math.max(0, m.beam - 4);
    if (v.window !== 'tv' && s.v < -372) c += Math.pow(-372 - s.v, 2) * 3;                    // low on the pubic bone there is no window
    c += Math.pow(m.x / (v.loose ? 25 : 6), 2) + 2 * Math.pow(Math.max(0, Math.abs(s.rock) - 30), 2) * (v.window === 'tv' ? 0.05 : 1) + Math.pow(Math.max(0, m.depth - D * 0.72), 2) + Math.pow(Math.max(0, 22 - m.depth), 2) * (v.window === 'tv' ? 0 : 1);
    c += 0.004 * s.fan * s.fan + 0.006 * s.rock * s.rock + 0.0006 * s.rot * s.rot * (d.N ? 0 : 1);
    return c;
  }
  function descend(f, st, steps, W, rounds) {
    var best = f(st), k, i, sg, it;
    for (it = 0; it < rounds; it++) {
      var moved = false;
      for (k = 0; k < KEYS.length; k++) for (sg = -1; sg <= 1; sg += 2) for (i = 0; i < 3; i++) {
        var t = {}; for (var q in st) t[q] = st[q]; t[KEYS[k]] += sg * steps[k] * (i === 0 ? 1 : i === 1 ? 0.3 : 0.08); t = TTE.clampState(W, t);
        var c = f(t); if (c < best - 1e-9) { best = c; st = t; moved = true; }
      }
      if (!moved) break;
    }
    return { st: st, c: best };
  }
  function areaCost(v, st, D) {
    var p = TTE.pose(v.window, st); if (!p) return 1e6;
    var r = Echo.raster(p, D, D / 52, { bins: 61, step: 2 }), ar = Echo.areas(r), c = 0;
    reqs(v).forEach(function (q) { var a = Array.isArray(q) ? q : [q], w = 0; a.forEach(function (s) { w = Math.max(w, Math.min(1, (ar[s] || 0) / want(v, s))); }); c += 220 * (1 - w) * (1 - w) + (w < 0.45 ? 200 : 0); });
    (v.bonus || []).forEach(function (s) { c += 6 * (1 - Math.min(1, (ar[s] || 0) / want(v, s))); });
    (v.excl || []).forEach(function (s) { c += 400 * Math.min(1, ar[s] || 0); });
    c += 260 * hiddenPoints(v, p);
    if (v.window !== 'tv') { var cb = TTE.centreBlock(p, 60); if (cb != null) c += 6 * (60 - cb); c += 70 * blockedFraction(r); }
    return c;
  }
  function solve(v) {
    var d = v.def(Ob.getCase()), W = TTE.WINDOWS[v.window], D = depthOf(v), f = function (s) { return geomCost(v, d, D, s); }, starts = [], out = [], a, b, r;
    if (v.seed) starts.push(v.seed);
    (v.starts || []).forEach(function (s) { starts.push(s); });
    var un = v.window === 'tv' ? 1 : 3, vn = v.window === 'tv' ? 1 : 4, rots = d.N ? [0, 90, -90] : [0, 45, 90, -45];
    if (!v.seed) for (a = 0; a < un; a++) for (b = 0; b < vn; b++) for (r = 0; r < rots.length; r++) {
      var u = un === 1 ? W.home.u : Math.max(W.u[0], Math.min(W.u[1], d.anchor[0] + (a - 1) * 30)), vv = vn === 1 ? 0 : Math.max(W.v[0], Math.min(W.v[1], d.anchor[2] + (b - 1) * 26));
      starts.push({ u: u, v: vv, rot: rots[r], fan: 0, rock: 0, press: W.home.press || 0 });
    }
    starts.forEach(function (s) { out.push(descend(f, s, [18, 18, 24, 16, 16], v.window, 28)); });
    out.sort(function (x, y) { return x.c - y.c; });
    var keep = []; out.forEach(function (o) { if (keep.length < 6 && !keep.some(function (k) { return Math.abs(k.st.u - o.st.u) < 8 && Math.abs(k.st.v - o.st.v) < 8 && Math.abs(k.st.rot - o.st.rot) < 12; })) keep.push(o); });
    keep.forEach(function (k) { k.t = k.c + areaCost(v, k.st, D); }); keep.sort(function (x, y) { return x.t - y.t; });
    var g = function (s) { var c = f(s); return c > 900 ? c + 2000 : c + areaCost(v, s, D); }, best = keep[0];
    if (best.t > 25 && !(best.t < 60 && best.c < 20)) { best = descend(g, best.st, [10, 10, 5, 7, 7], v.window, 3); }
    var st = {}; for (var q in best.st) st[q] = Math.round(best.st[q] * 10) / 10;
    var p = TTE.pose(v.window, st);
    return { state: st, N: p.Nc, n: p.n, anchor: d.anchor, cost: best.t != null ? best.t : best.c };
  }
  var cache = {};
  function caseKey() { return JSON.stringify(Ob.getCase()); }
  function canon(id) { var v = BY[id]; if (!v || !applicable(v)) return null; var k = id + caseKey(); if (!cache[k]) cache[k] = atRest(function () { return solve(v); }); return cache[k]; }
  function health(id) { var c = canon(id); if (!c) return { ok: false, missing: ['not in this case'] }; var s = score(id, c.state, false); return { ok: s.pass && s.stars === 3, self: s, missing: s.structures ? s.structures.missing : [] }; }

  function nearestPose(pose) {
    return atRest(function () {
      var c = [], i; list().forEach(function (v) { if (v.window !== pose.win) return; var m = match(v, pose), t = tol(v); if (m.reversed || (v.plumb && m.beam > v.plumb) || (v.square && m.cross < v.square)) return; c.push({ v: v, m: m, t: t, cost: m.plane / t.plane[0] + m.anchor / t.anchor[0] + (m.inSector ? 0 : 3) + (v.def(Ob.getCase()).N || v.def(Ob.getCase()).d ? 0 : 0.8) }); });
      c.sort(function (a, b) { return a.cost - b.cost; });
      for (i = 0; i < Math.min(4, c.length); i++) { var b = c[i]; if (b.m.plane <= b.t.plane[0] && b.m.anchor <= b.t.anchor[0] && b.m.inSector && structureCheck(b.v, pose).ok) return { view: b.v, quality: b.m.plane <= b.t.plane[2] && b.m.anchor <= b.t.anchor[2] ? 3 : b.m.plane <= b.t.plane[1] && b.m.anchor <= b.t.anchor[1] ? 2 : 1, cost: b.cost }; }
      return { view: null, closest: c[0] && c[0].v, cost: c[0] && c[0].cost };
    });
  }
  function nearest(win, state) { var p = TTE.pose(win, state); return p ? nearestPose(p) : { view: null }; }

  TEE.Views = { LIST: LIST, BY: BY, GROUPS: GROUPS, TOL: TOL, list: list, applicable: applicable, depthOf: depthOf, reqs: reqs, want: want, tol: tol, match: match, structureCheck: structureCheck, score: score, canon: canon, solve: solve, health: health,
    nearest: nearest, nearestPose: nearestPose, blockedFraction: blockedFraction, reqArea: reqArea, reqKey: reqKey, reqOK: reqOK };
})(typeof window !== 'undefined' ? window : globalThis);
