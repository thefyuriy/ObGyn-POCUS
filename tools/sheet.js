/* © 2026 Yuriy Bronshteyn. All rights reserved. */
// sheet.js — render probe poses to a contact sheet (JSON, then tools/sheet.py makes the PNG).
// node tools/sheet.js out.json 'stage=t1 ga=8 finding=normal | tv:u,v,rot,fan,rock[,depth[,press]] | ...' '...'
const fs = require('fs'), T = require('./load')(process.env.NOVIEWS ? ['vec','anatomy','body','gastric','abdomen','echo','tte','windows','fluid','growth','obgyn'] : undefined);
const { TTE, Echo, Ob } = T, out = [];
if (process.env.PAINT) Echo.setOptions({ paint: process.env.PAINT });
const names = [];
process.argv.slice(3).forEach(row => {
  const parts = row.split('|').map(s => s.trim()), c = {};
  parts[0].split(/\s+/).filter(Boolean).forEach(kv => { const [k, v] = kv.split('='); c[k] = isNaN(+v) ? v : +v; });
  Ob.setCase(Object.assign({ stage: 't1', ga: 8, finding: 'normal', version: 'ante', bladder: 'full', lie: 'cephalic', placenta: 'posterior', fluid: 'normal', fhr: 'normal', free: 'none' }, c));
  parts.slice(1).forEach(p => {
    let win, st, d, name = p;
    if (p[0] === '@') { const v = T.Views.BY[p.slice(1)], cn = T.Views.canon(v.id); if (!cn) { console.log('no state', p); return; } win = v.window; st = cn.state; d = T.Views.depthOf(v); }
    else { const [w, nums] = p.split(':'), n = nums.split(',').map(Number); win = w; st = { u: n[0], v: n[1], rot: n[2], fan: n[3], rock: n[4], press: n[6] || 0 }; d = n[5] || TTE.WINDOWS[w].depth; }
    const pose = TTE.pose(win, st); if (!pose) { console.log('off torso', p); return; }
    const t0 = Date.now(), r = Echo.raster(pose, d, d / 260), t1 = Date.now(), img = Echo.shade(r);
    out.push({ name: parts[0].replace(/stage=|finding=|placenta=|=/g, ' ').slice(0, 30) + ' ' + name, W: r.W, H: r.H, px: r.px, yTop: r.yTop, R: r.R, half: r.half, D: r.D, img: Buffer.from(img).toString('base64'), labels: process.env.NOLAB ? [] : Echo.labels(r, 0.3) });
    const ar = Echo.areas(r); console.log(parts[0], '|', p, t1 - t0 + 'ms', Object.keys(ar).filter(k => ar[k] > 0.05 && !/^(SOFT|SKIN|FAT|MUSCLE)$/.test(k)).sort((a, b) => ar[b] - ar[a]).map(k => k + ':' + ar[k].toFixed(1)).join(' '));
  });
});
fs.writeFileSync(process.argv[2], JSON.stringify(out));
