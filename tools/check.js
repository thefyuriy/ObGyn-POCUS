/* © 2026 Yuriy Bronshteyn. All rights reserved. */
// check.js — the whole checklist: build, then every check, the published bundle included. node tools/check.js
const cp = require('child_process'), path = require('path'), run = (a, env) => new Promise(r => cp.execFile(process.execPath, a.map((x, i) => i ? x : path.join(__dirname, x)), { maxBuffer: 1e8, env: Object.assign({}, process.env, env) }, (e, o, s) => { console.log((e ? 'FAILED ' : 'ok     ') + a.join(' ') + (env ? ' (published bundle)' : '') + ' : ' + o.trim().split('\n').slice(e ? -8 : -1).join('\n  ')); if (e && s) console.log(s.slice(0, 800)); r(!e); })), B = { OB_BUNDLE: 'dist/js/sim.js' };
(async () => { const r = []; r.push(await run(['build.js'])); if (!r[0]) process.exit(1);
  r.push(...await Promise.all([run(['test-judge.js']), run(['test-judge.js'], B), run(['test-reading.js', '12']), run(['test-motion.js']), run(['test-link.js']), run(['test-phone.js'])]));
  r.push(await run(['verify-views.js'])); r.push(await run(['verify-views.js'], B)); r.push(await run(['test-app.js', 'all', 'dist']));
  const bad = r.filter(x => !x).length; console.log(bad ? bad + ' CHECK(S) FAILED' : 'ALL CHECKS PASS'); process.exit(bad ? 1 : 0); })();
