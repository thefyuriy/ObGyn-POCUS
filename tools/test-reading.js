/* © 2026 Yuriy Bronshteyn. All rights reserved. */
// test-reading.js — draws many Read items of each kind and checks that each can be made, with every answer reachable, and that the
// key agrees with what the picture shows. node tools/test-reading.js [n per kind]
const cp = require('child_process'), K = ['early', 'ruq', 'lie', 'os', 'fluid', 'gyn'];
if (process.argv[2] !== 'one') {
  const n = process.argv[2] || 14; let live = 0, bad = 0, q = K.slice(); const next = () => { if (!q.length) { if (!live) process.exit(bad ? 1 : 0); return; } const k = q.shift(); live++; cp.execFile(process.execPath, [__filename, 'one', k, n], { maxBuffer: 1e8 }, (e, so, se) => { live--; if (e) { bad++; console.log(se.slice(0, 800)); } console.log(so.trim()); next(); }); };
  for (let i = 0; i < 4; i++) next();
} else {
  const { Reading: R, Ob } = require('./load')(), k = process.argv[3], n = +process.argv[4]; let s = 7, miss = 0, tot = 0, t0 = Date.now(), max = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, keys = {};
  for (let i = 0; i < n; i++) { const t1 = Date.now(), it = R.item(k, rnd, 8); max = Math.max(max, Date.now() - t1); tot++; if (!it) { miss++; continue; } keys[it.key] = (keys[it.key] || 0) + 1;
    if (!R.judge(it, it.key).ok || it.opts.every(o => o[0] !== it.key)) { console.log('BAD KEY', k, it.key); process.exitCode = 1; } }
  const absent = R.KINDS[k].opts.map(o => o[0]).filter(o => !keys[o]);
  console.log(k.padEnd(6), JSON.stringify(keys), 'not made', miss, 'of', tot, 'mean', Math.round((Date.now() - t0) / n) + 'ms max ' + max + 'ms', absent.length ? 'NEVER: ' + absent.join() : '');
  if (miss) process.exitCode = 1;
}
