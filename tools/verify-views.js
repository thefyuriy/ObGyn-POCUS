/* © 2026 Yuriy Bronshteyn. All rights reserved. */
// verify-views.js — for a spread of cases, solve every view, and check that the solved state scores three stars.
// node tools/verify-views.js [quick]     (one process per case group)
const cp = require('child_process'), T = require('./load')(), { Ob, Views } = T;
const D = { stage: 't1', ga: 8, finding: 'normal', version: 'ante', bladder: 'full', lie: 'cephalic', placenta: 'posterior', fluid: 'normal', fhr: 'normal', free: 'none' };
const CASES = [];
Ob.STAGES.np.findings.forEach(f => CASES.push({ stage: 'np', ga: 0, finding: f }));
Ob.STAGES.t1.ga.forEach(g => CASES.push({ ga: g }));
Ob.STAGES.t1.findings.slice(1).forEach((f, i) => CASES.push({ finding: f, ga: [6, 7, 8, 9][i % 4], free: f === 'ruptured' ? 'large' : 'none' }));
const P = ['posterior', 'anterior', 'fundal', 'low', 'previa'], L = ['cephalic', 'breech', 'transverse'], FLU = ['normal', 'poly', 'oligo'];
Ob.STAGES.t2.ga.forEach((g, i) => L.forEach((l, j) => CASES.push({ stage: 't2', ga: g, lie: l, placenta: P[(i + j) % 5], fluid: l === 'transverse' ? FLU[i % 2] : FLU[(i + j) % 3], bladder: 'half' })));
if (process.argv[2] == null) {
  const n = require('os').cpus().length; let live = n, bad = 0, tot = 0, nopass = 0;
  for (let k = 0; k < n; k++) cp.execFile(process.execPath, [__filename, k + '/' + n], { maxBuffer: 1e8 }, (e, so, se) => { if (e) { console.log(se); bad++; } so.split('\n').forEach(l => { if (/^SUM/.test(l)) { const [, a, b] = l.split(' '); tot += +a; bad += +b; } else if (l) { console.log(l); if (/ stars 0 /.test(l)) nopass++; } }); if (!--live) { console.log(`${tot} view and case pairs, ${bad} below three stars, ${nopass} that do not pass`); process.exit(nopass || tot < 300 ? 1 : 0); } });
} else {
  const [k, n] = process.argv[2].split('/').map(Number); let tot = 0, bad = 0;
  CASES.forEach((c, i) => { if (i % n !== k) return;
    Views.LIST.forEach(v => {
      const cc = Object.assign({}, D, c, v.bladder ? { bladder: v.bladder } : {}); Ob.setCase(cc); if (!Views.applicable(v)) return;
      const t0 = Date.now(), cn = Views.canon(v.id), s = Views.score(v.id, cn.state); tot++;
      if (s.stars < 3) { bad++; console.log([cc.stage, cc.ga, cc.finding, cc.stage === 't2' ? cc.lie + ' ' + cc.placenta + ' ' + cc.fluid : '', v.id, 'stars', s.stars, 'plane', s.match.plane.toFixed(1), 'anch', s.match.anchor.toFixed(1), 'miss', s.structures.missing, 'extra', s.structures.unwanted, s.match.inSector ? '' : 'OUT', s.reversed ? 'REV' : '', s.tilted ? 'TILT ' + s.match.beam.toFixed(0) : '', s.along ? 'ALONG' : '', 'cb', s.centreBlocked, (Date.now() - t0) + 'ms', JSON.stringify(cn.state)].join(' ')); }
    });
  });
  console.log('SUM ' + tot + ' ' + bad);
}
