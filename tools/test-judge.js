/* © 2026 Yuriy Bronshteyn. All rights reserved. */
// test-judge.js — Measure accepts a right number on the right view, and nothing else; the dating formulas invert to the case's age.
const { Coach: C, Ob, Views, TTE } = require('./load')(); let fail = 0, n = 0; const ok = (m, c) => { n++; if (!c) { fail++; console.log('FAIL', m); } };
const cases = [['np', { stage: 'np', ga: 0, bladder: 'empty' }], ['t1', { stage: 't1', ga: 8, bladder: 'empty' }], ['t2', { stage: 't2', ga: 28, bladder: 'half' }]];
for (const [s, c] of cases) { Ob.setCase(c); for (const k of C.kindsFor(s)) { const K = C.KINDS[k], t = K.truth(Ob.truth()), v = K.calc ? [t / Math.PI, t / Math.PI] : [t], cn = K.view && Views.canon(K.view).state, W = K.view && Views.BY[K.view].window;
  ok(s + ' ' + k + ' right number, right view', C.judge(k, v, cn, W).ok); ok(s + ' ' + k + ' 25 % too big', !C.judge(k, v.map(x => x * 1.25), cn, W).ok); ok(s + ' ' + k + ' 25 % too small', !C.judge(k, v.map(x => x * 0.75), cn, W).ok);
  if (K.view) ok(s + ' ' + k + ' right number, wrong view', !C.judge(k, v, Object.assign({}, cn, { rot: cn.rot + 55, fan: 35 }), W).ok); if (K.ga) ok(s + ' ' + k + ' dates the case', Math.abs(K.ga(t) - Ob.getCase().ga) < 0.5); } }
ok('fluid classes', C.fluidClass(19) === 'low' && C.fluidClass(20) === 'normal' && C.fluidClass(79.9) === 'normal' && C.fluidClass(80) === 'high');
console.log('measuring: ' + (n - fail) + ' of ' + n + ' checks pass'); process.exit(fail ? 1 : 0);
