/* © 2026 Yuriy Bronshteyn. All rights reserved. */
/* reading.js — Read's images, answer keys and marking (no page access).

   THE KEY COMES FROM THE PICTURE. An item is offered only if the structures that decide its answer are visible in the rendered
   image, shadow included; otherwise another case is drawn.  Exposes TEE.Reading. */
(function (G) {
  'use strict';
  var TEE = G.TEE, Ob = TEE.Ob, Views = TEE.Views, TTE = TEE.TTE, Echo = TEE.Echo, C = TEE.Coach, A = TEE.Anatomy;
  var DEF = { stage: 't1', ga: 8, finding: 'normal', version: 'ante', bladder: 'empty', lie: 'cephalic', placenta: 'posterior', fluid: 'normal', fhr: 'normal', free: 'none' };
  function area(ar, l) { var s = 0; l.forEach(function (k) { s += ar[k] || 0; }); return s; }

  var EARLY = [['iup', 'Definite intrauterine pregnancy'], ['sac', 'Probable intrauterine pregnancy (sac only)'], ['epl', 'Early pregnancy loss, criteria met'], ['ect', 'Definite ectopic pregnancy'], ['none', 'No pregnancy seen (unknown location)']];
  var KINDS = {
    early: { title: 'Early pregnancy', ask: 'Positive pregnancy test. What does this transvaginal clip show?', opts: EARLY,
      why: { iup: 'A yolk sac or an embryo with cardiac activity lies within the uterus. That makes it definite.', sac: 'A round sac within the uterus, with nothing in it yet. Probable, not definite: follow it up.',
        epl: 'Criteria met on a transvaginal scan: an embryo of 7 mm or more without cardiac activity, or a sac of 25 mm or more (mean diameter) without an embryo.', ect: 'A ring with a yolk sac or embryo lies outside the uterus, beside the ovary. The yolk sac or embryo makes it definite; an empty ring would be probable.', none: 'Positive test, and no pregnancy seen in or outside the uterus: a pregnancy of unknown location. That is a holding label, not a diagnosis.' } },
    ruq: { title: 'Right upper quadrant', ask: 'Positive pregnancy test, abdominal pain. Is there free fluid in this picture?', opts: [['yes', 'Free fluid'], ['no', 'No free fluid']],
      why: { yes: "Black fluid lies round the lower tip of the liver or between the liver and the kidney (Morison's pouch).", no: 'Liver and kidney touch, and nothing black lies round the tip of the liver.' } },
    lie: { title: 'Presentation', ask: 'Lower uterus, sagittal. Which part of the fetus lies over the cervix?', opts: [['cephalic', 'Head (cephalic)'], ['breech', 'Buttocks or feet (breech)'], ['transverse', 'Neither (transverse lie)']],
      why: { cephalic: 'The round bright skull lies just above the cervix.', breech: 'No skull lies above the cervix: the rump does. The head is at the top of the uterus.', transverse: 'Neither the skull nor the rump lies over the cervix.' } },
    os: { title: 'Placenta and cervix', ask: 'Lower uterus, sagittal. Where does the placenta end?', opts: [['previa', 'Reaches or covers the internal os (previa)'], ['low', 'Under 2 cm from the os, not reaching it (low-lying)'], ['clear', '2 cm or more from the os']],
      why: { previa: 'Placental tissue reaches or lies across the internal os.', low: 'The lower edge ends under 2 cm from the internal os without reaching it.', clear: 'No placental edge comes within 2 cm of the internal os.' } },
    fluid: { title: 'Amniotic fluid', ask: 'This is the deepest vertical pocket in the uterus. Read it against the centimetre scale.', opts: [['low', 'Low (under 2 cm)'], ['normal', 'Normal (2 cm to under 8 cm)'], ['high', 'High (8 cm or more)']],
      why: { low: 'The deepest pocket is under 2 cm.', normal: 'The deepest pocket is 2 cm or more and under 8 cm.', high: 'The deepest pocket is 8 cm or more.' } },
    gyn: { title: 'Pelvis, not pregnant', ask: 'Negative pregnancy test. What does this transvaginal picture show?', opts: [['normal', 'Normal'], ['iud', 'IUD in the uterus'], ['fibroid', 'Fibroid'], ['cyst', 'Simple ovarian cyst'], ['hemcyst', 'Hemorrhagic cyst'], ['torsion', 'Enlarged ovary with follicles at its rim']],
      why: { normal: 'Uterus with a thin bright endometrium and no added finding.', iud: 'A very bright straight line lies along the cavity.', fibroid: 'A round, darker, solid mass lies in the wall of the uterus.', cyst: 'Black, thin-walled and round, bright behind.', hemcyst: 'A thin-walled cyst filled with a fine net of strands.', torsion: 'A large ovary with small follicles pushed to its edge. In the right story that is torsion until proven otherwise, whatever the flow shows.' } }
  };
  var PLAN = ['early', 'early', 'early', 'early', 'ruq', 'gyn', 'lie', 'os', 'fluid', 'gyn'];

  function make(kind, rnd) {
    var P = function (a) { return C.pick(a, rnd); }, c = {}, view, want = null, need = [], key, avoid = [];
    if (kind === 'early') {
      key = P(['iup', 'iup', 'sac', 'epl', 'ect', 'none']);
      if (key === 'iup') { c.ga = P([5.5, 6, 7, 8, 9, 10]); view = c.ga >= 7 && P([0, 1]) ? 'crl' : 'iup'; need = view === 'crl' ? [['EMB', 0.12], ['EHRT', 0.004]] : [['YOLK', 0.03]]; }
      if (key === 'sac') { c.ga = 5; c.finding = 'sac'; view = 'iup'; need = [['GSAC', 0.12]]; avoid = ['YOLK', 'EMB']; }
      if (key === 'epl') { if (P([0, 1])) { c.finding = 'eplcrl'; c.ga = P([8, 9]); view = 'crl'; need = [['EMB', 0.3]]; } else { c.finding = 'eplmsd'; c.ga = 8; view = 'iup'; need = [['GSAC', 4]]; avoid = ['YOLK', 'EMB']; } }
      if (key === 'ect') { c.finding = 'ectopic'; c.ga = P([6, 7, 8]); view = 'adm'; need = [['ADM', 0.8], ['ADY', 0.03]]; }
      if (key === 'none') { c.finding = 'pul'; c.ga = 6; view = P(['tv-sag', 'tv-sag', 'tv-cor']); need = [['UTERUS', 5], ['ENDO', 0.8]]; avoid = ['GSAC', 'ADM']; }
    } else if (kind === 'ruq') { key = P(['yes', 'no']); c.finding = key === 'yes' ? 'ruptured' : 'pul'; c.free = key === 'yes' ? P(['moderate', 'large']) : 'none'; c.ga = 7; view = 'ruq'; if (key === 'yes') need = [[['FF_TIP', 'FF_MOR'], 0.8]]; else avoid = ['FF_TIP', 'FF_MOR']; }
    else if (kind === 'gyn') { c.stage = 'np'; c.ga = 0; key = P(['normal', 'iud', 'fibroid', 'cyst', 'hemcyst', 'torsion']); c.finding = key; view = { normal: 'tv-sag', iud: 'tv-sag', fibroid: 'tv-sag' }[key] || 'ov-r'; if (key === 'cyst' || key === 'hemcyst') view = 'cyst'; need = { normal: [['ENDO', 0.8], ['UTERUS', 6]], iud: [['IUD', 0.2]], fibroid: [['FIB', 3]], cyst: [['CYST', 8]], hemcyst: [['CYST', 6]], torsion: [['OVR', 8]] }[key]; if (key === 'normal') avoid = ['CYST', 'FIB', 'IUD']; }
    else {
      c.stage = 't2'; c.bladder = 'half'; c.ga = P([20, 24, 28, 32]);
      if (kind === 'lie') { key = P(['cephalic', 'cephalic', 'breech', 'transverse']); c.lie = key; if (key === 'transverse') c.ga = P([20, 24, 28]); c.placenta = P(['anterior', 'fundal', 'posterior']); view = 'os'; need = key === 'cephalic' ? [['FHEAD', 0.6], ['CERVIX', 1]] : key === 'breech' ? [[['FBODY', 'FLIMB'], 2.5], ['CERVIX', 1]] : [['AMNI', 4], ['CERVIX', 1]]; if (key === 'breech') avoid = ['FHEAD']; }
      if (kind === 'os') { key = P(['previa', 'low', 'clear']); c.placenta = key === 'clear' ? P(['anterior', 'posterior', 'fundal']) : key; c.lie = P(['cephalic', 'breech']); view = 'os'; need = key === 'clear' ? [['CERVIX', 1.2]] : [['CERVIX', 1.2], ['PLAC', 4]]; }
      if (kind === 'fluid') { key = P(['low', 'normal', 'high']); c.fluid = { low: 'oligo', normal: 'normal', high: 'poly' }[key]; c.lie = P(['cephalic', 'breech']); c.placenta = P(['anterior', 'posterior', 'fundal']); view = 'pocket'; need = [['AMNI', 0.5]]; }
    }
    var cs = {}; for (var k in DEF) cs[k] = DEF[k]; for (k in c) cs[k] = c[k];
    Ob.setCase(cs); cs = Ob.getCase();
    // the key is read back from the model as built
    var T = Ob.truth();
    if (kind === 'os') key = T.os < 1 ? 'previa' : T.os < 20 ? 'low' : 'clear';
    if (kind === 'fluid') { key = C.fluidClass(T.dvp.mm); if (Math.abs(T.dvp.mm - 20) < 2 || Math.abs(T.dvp.mm - 80) < 5) return null; }
    if (kind === 'lie') key = cs.lie;
    if (kind === 'early' && key === 'epl' && !(T.crl >= 7 && T.fhr === 0) && !(T.msd >= 25 && !Ob.model().emb.length)) return null;
    var sol = shot(view); if (!sol) return null;
    var D = sol.depth, pose = TTE.pose(sol.window, sol.state), r = Echo.raster(pose, D, D / 180), ar = Echo.areas(r);
    var ok = need.every(function (n) { return area(ar, Array.isArray(n[0]) ? n[0] : [n[0]]) >= n[1]; }) && avoid.every(function (a) { return (ar[a] || 0) < 0.02; });
    if (!ok) return null;
    return { kind: kind, title: KINDS[kind].title, ask: KINDS[kind].ask, opts: KINDS[kind].opts, key: key, why: KINDS[kind].why[key], cs: cs, window: sol.window, state: sol.state, depth: D, areas: ar, truth: T };
  }
  /* a probe state for the item: a standard view, or a free plane through a finding, nudged off perfect */
  function shot(view) {
    var m = Ob.model(), v;
    if (view === 'adm' || view === 'cyst') {
      var e = view === 'adm' ? m.adm : m.cyst; if (!e) return null;
      v = { id: '_' + view, window: 'tv', scoreDepth: 90, tolA: [8, 4, 2], when: function () { return true; }, def: function () { return { anchor: view === 'adm' && e.y ? TEE.V.lerp(e.y.c, e.c, 0.3) : e.c }; }, req: view === 'adm' ? ['ADM', 'ADY'] : ['CYST'], bonus: ['OVR', 'UTERUS'], want: { ADM: 1.2, ADY: 0.08, CYST: 9, OVR: 1.5, UTERUS: 3 } };
      var s = Views.solve(v); return { window: 'tv', state: s.state, depth: 90 };
    }
    v = Views.BY[view]; if (!Views.applicable(v)) return null; var c = Views.canon(view), sc = Views.score(view, c.state); if (!sc.pass) return null;
    return { window: v.window, state: c.state, depth: Views.depthOf(v) };
  }
  function item(kind, rnd, tries) { var i, it; for (i = 0; i < (tries || 8); i++) { it = make(kind, rnd); if (it) return it; } return null; }
  function plan(rnd) { var p = PLAN.slice(), i, j, t; for (i = p.length - 1; i > 0; i--) { j = Math.floor((rnd || Math.random)() * (i + 1)); t = p[i]; p[i] = p[j]; p[j] = t; } return p; }
  function judge(it, ans) { return { ok: ans === it.key, key: it.key, text: it.why }; }
  TEE.Reading = { KINDS: KINDS, PLAN: PLAN, make: make, item: item, plan: plan, judge: judge, shot: shot };
})(typeof window !== 'undefined' ? window : globalThis);
