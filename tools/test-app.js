/* © 2026 Yuriy Bronshteyn. All rights reserved. */
// test-app.js — drives the app in Chromium. node tools/test-app.js [part|all] [dist]   parts: explore acquire measure read phone
// Each part runs in its own process; "all" runs them side by side. Screenshots go to .checks/.
const cp = require('child_process'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), PARTS = ['explore', 'acquire', 'measure', 'read', 'phone'];
const part = process.argv[2] || 'all', dist = process.argv[3] === 'dist', OUT = path.join(ROOT, '.checks'); fs.mkdirSync(OUT, { recursive: true });
if (part === 'all') { let bad = 0, live = PARTS.length; PARTS.forEach(p => cp.execFile(process.execPath, [__filename, p].concat(dist ? ['dist'] : []), { maxBuffer: 1e8 }, (e, so, se) => { console.log(so.trim()); if (e) { bad++; if (se) console.log(se.slice(0, 1500)); } if (!--live) { console.log(bad ? bad + ' PART(S) FAILED' : 'browser: all parts pass'); process.exit(bad ? 1 : 0); } })); }
else (async () => {
  const { chromium } = require(['playwright', '/opt/node22/lib/node_modules/playwright', '/opt/node-tools/node_modules/playwright'].find(m => { try { require.resolve(m); return true; } catch (e) { return false; } }));
  const br = await chromium.launch(), url = 'file://' + path.join(ROOT, dist ? 'dist' : '', 'index.html'), errs = []; let fails = 0, n = 0;
  const NS = dist ? 'Z$' : 'TEE';
  const ok = (c, m) => { n++; if (!c) { fails++; console.log(part + ' FAIL ' + m); } };
  const open = async (o) => { const cx = await br.newContext(Object.assign({ viewport: { width: 1440, height: 1000 } }, o)); const p = await cx.newPage(); p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push(m.text()); }); await p.goto(url); await p.waitForFunction(() => window.ObApp && ObApp.cine && !ObApp.anim); await p.evaluate(ns => { window.T = window[ns]; }, NS); return p; };
  const shot = (p, name, full) => p.screenshot({ path: path.join(OUT, name + (dist ? '-dist' : '') + '.png'), fullPage: !!full });
  const settle = p => p.waitForTimeout(1500), idle = p => p.waitForFunction(() => !ObApp.anim && !/finding/.test(document.getElementById('scrNearest').textContent), null, { timeout: 30000 });
  const go = async (p, id) => { await p.selectOption('#gotoSelect', id); await p.click('#btnGoto'); await p.waitForTimeout(60); await idle(p); await p.waitForTimeout(700); };
  // canvas point of a plane coordinate
  const at = (p, mm) => p.evaluate(m => { const g = ObApp.hooks.geo(), r = document.getElementById('echo').getBoundingClientRect(); return [r.left + g.ax + m[0] * g.s, r.top + g.ay + m[1] * g.sy]; }, mm);
  if (part === 'explore') {
    let p = await open(); await settle(p); ok(await p.evaluate(() => ObApp.cine.playing()), 'heart beats at start'); await shot(p, 'explore-light');
    ok(/Gestational sac/.test(await p.textContent('#nearName')) || /Embryo/.test(await p.textContent('#nearName')), 'nearest view at start: ' + await p.textContent('#nearName'));
    await p.click('#btnMmode'); await settle(p); ok(await p.isVisible('#mmStrip'), 'strip shows'); ok(/Click the same point/.test(await p.textContent('#mmSay')), 'line crosses the heart: ' + await p.textContent('#mmSay'));
    const hz = await p.evaluate(() => T.Ob.truth().fhr / 60), bb = await p.locator('#mmStrip').boundingBox(); await p.mouse.click(bb.x + 100, bb.y + 60); await p.mouse.click(bb.x + 100 + bb.width / 2.5 / hz, bb.y + 60);
    const bpm = await p.evaluate(() => ObApp.cine.beat()); ok(Math.abs(bpm - hz * 60) < 6, 'M-mode rate ' + bpm + ' vs ' + hz * 60); await shot(p, 'explore-mmode'); await p.click('#btnMmode');
    await p.click('#tvSeg [data-tv=bottom]'); await settle(p); ok(await p.evaluate(() => { const g = ObApp.hooks.geo(); return g.sy < 0 && g.ay > document.getElementById('echo').clientHeight / 2; }), 'transvaginal probe at the bottom'); await shot(p, 'explore-tv-bottom');
    { // remembered across a reload: tested over http, as the live site is served. As a local file on a busy machine Chromium now and then hands the reloaded page empty storage.
      const dir = path.join(ROOT, dist ? 'dist' : ''), srv = require('http').createServer((q, r) => { fs.readFile(path.join(dir, path.normalize(q.url.split('?')[0])), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': /css$/.test(q.url) ? 'text/css' : /js$/.test(q.url) ? 'text/javascript' : 'text/html' }); r.end(b); }); }); await new Promise(z => srv.listen(0, '127.0.0.1', z));
      const w = await (await br.newContext()).newPage(), up = () => w.waitForFunction(() => window.ObApp && ObApp.cine && ObApp.hooks.geo()); await w.goto('http://127.0.0.1:' + srv.address().port + '/index.html'); await up(); await w.click('#tvSeg [data-tv=bottom]'); await w.reload(); await up(); ok(await w.evaluate(() => ObApp.tvDown && ObApp.hooks.geo().sy < 0), 'the choice is remembered'); await w.close(); srv.close(); }
    await p.click('#tvSeg [data-tv=top]'); ok(await p.evaluate(() => ObApp.hooks.geo().sy > 0), 'back to the top');
    for (const s of ['np', 't2', 't1']) {
      await p.click('[data-ctl=stage] [data-v=' + s + ']'); await p.waitForTimeout(80); await idle(p); await settle(p); await shot(p, 'explore-' + s);
      ok((await p.locator('#winSeg button').count()) === (s === 't2' ? 1 : 3), 'windows for ' + s);
      for (const id of await p.evaluate(() => T.Views.list().map(v => v.id))) { await go(p, id); const r = await p.evaluate(i => T.Views.score(i, ObApp.state), id); ok(r.pass && r.stars === 3, s + ' ' + id + ' stars ' + r.stars); if (id === 'ruq') { ok(await p.isVisible('#ringHost') && !(await p.isVisible('#sideHost')), 'ring for the flank'); await shot(p, 'explore-ruq'); } }
      for (const c of await p.evaluate(() => [...document.querySelectorAll('#caseCtl .seg')].filter(g => g.getAttribute('data-ctl') !== 'stage').map(g => [g.getAttribute('data-ctl'), [...g.children].map(b => b.getAttribute('data-v'))]))) for (const v of c[1]) { const b = p.locator('[data-ctl=' + c[0] + '] [data-v="' + v + '"]'); if (await b.count()) { await b.click(); await p.waitForTimeout(30); } }
      await p.click('#btnCaseReset');
    }
    await p.click('#btnFreezeAny'); ok(await p.isVisible('#freezeTag'), 'freeze'); await p.click('#btnFreezeAny');
    await p.click('#btnTheme'); await p.click('#btnLook'); await settle(p); await shot(p, 'explore-dark-realistic'); await p.click('#btnHelp'); await shot(p, 'help'); await p.keyboard.press('Escape');
    await p.click('#btnUser'); await shot(p, 'user'); await p.keyboard.press('Escape');
    p = await open({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); await settle(p);
    for (const m of ['explore', 'acquire', 'measure', 'read']) { await p.click('#modeTabs [data-mode=' + m + ']'); await p.waitForTimeout(400); const w = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); ok(w[0] <= 390, 'no sideways scroll at 390 px in ' + m + ': ' + w); await shot(p, 'phone-' + m, true); }
    ok(!(await p.evaluate(() => document.body.innerText)).match(/renal|foley|thumb/i), 'no leftover words');
  }
  if (part === 'acquire') {
    const p = await open(); await p.click('#modeTabs [data-mode=acquire]');
    for (const s of ['np', 't1', 't2']) { await p.click('#acqStage [data-v=' + s + ']'); await p.waitForTimeout(200);
      for (const id of await p.evaluate(() => [...document.querySelectorAll('#acqList .tgt')].map(b => b.dataset.target))) {
        await p.click('[data-target=' + id + ']'); await p.click('#btnAcqCheck'); if (['ut-sag', 'tv-sag', 'plac'].indexOf(id) < 0) ok(!/pass/.test(await p.getAttribute('#acqResult', 'class')), s + ' ' + id + ' home position passes');
        await p.evaluate(i => ObApp.set(T.Views.canon(i).state, true), id); await p.click('#btnAcqCheck'); ok(/★★★/.test(await p.textContent('#acqResult')), s + ' ' + id + ' standard position: ' + await p.textContent('#acqResult'));
      } }
    await shot(p, 'acquire'); await p.click('[data-target=bpd]'); await p.click('#btnAcqHint'); await p.waitForTimeout(2500); ok(/Next move/.test(await p.textContent('#acqHint')), 'hint: ' + await p.textContent('#acqHint')); await p.click('#btnAcqCheck'); await shot(p, 'acquire-hint');
    await p.evaluate(() => ObApp.set(T.Views.canon('bpd').state, true)); await p.click('#btnAcqCheck'); ok(/★★☆/.test(await p.textContent('#acqResult')), 'a hint caps at two');
    await p.click('#btnAcqShow'); await p.waitForTimeout(100); await idle(p); await p.click('#btnAcqCheck'); ok(/shown/.test(await p.textContent('#acqResult')), 'shown does not count'); await p.click('#btnAcqCase'); await p.click('#btnAcqNext');
    await p.click('#modeTabs [data-mode=explore]'); await settle(p); ok(await p.evaluate(() => T.Ob.getCase().stage === 't1' && T.Ob.getCase().ga === 8), 'Explore case restored');
  }
  if (part === 'measure') {
    const p = await open(); await p.click('#modeTabs [data-mode=measure]');
    for (const s of ['np', 't1', 't2']) { await p.click('#msrStage [data-v=' + s + ']'); await p.waitForTimeout(300);
      if (s === 't1') { await p.click('#tvSeg [data-tv=bottom]'); ok(await p.evaluate(() => ObApp.hooks.geo().sy < 0), 'probe at the bottom'); }   // the whole first trimester is measured with the picture flipped
      if (s === 't2') ok(!(await p.isVisible('#tvGroup')) && await p.evaluate(() => ObApp.hooks.geo().sy > 0), 'no flip through the abdomen'); ok((await p.textContent('#scrCase')) === '', 'case hidden');
      for (const k of await p.evaluate(() => [...document.querySelectorAll('#msrKind button')].map(b => b.dataset.v))) {
        await p.click('#msrKind [data-v=' + k + ']'); await p.click('#btnMsrGo'); await p.waitForTimeout(100); await idle(p); await p.waitForTimeout(900);
        if (k === 'fhr') { const hz = await p.evaluate(() => T.Ob.truth().fhr / 60), e = await p.evaluate(() => { const c = ObApp.hooks.last().settled, S = T.Anatomy.SIDX, i = [S.EHRT, S.FCHAM]; let x = 0, y = 0, n = 0; i.forEach(q => { x += c.sx[q]; y += c.sy[q]; n += c.cnt[q]; }); return [x / n, y / n]; }), q = await at(p, e); await p.mouse.click(q[0], q[1]);
          ok(!/No movement/.test(await p.textContent('#mmSay')), s + ' line through the heart'); const bb = await p.locator('#mmStrip').boundingBox(); await p.mouse.click(bb.x + 40, bb.y + 60); await p.mouse.click(bb.x + 40 + bb.width / 2.5 / hz, bb.y + 60); }
        else {
          // the ends of each measurement, projected from the model onto the picture in front of us
          const pts = await p.evaluate(k => { const V = T.V, Ob = T.Ob, ps = T.TTE.pose(ObApp.win, ObApp.state), P = q => { const r = V.sub(q, ps.apex); return [V.dot(r, ps.L), V.dot(r, ps.n)]; }, f = Ob.fetus(), Tr = Ob.truth(); const span = (c, d, l) => { const t = V.norm(V.sub(d, V.mul(ps.Nc, V.dot(d, ps.Nc)))); return [P(V.add(c, V.mul(t, l / 2))), P(V.add(c, V.mul(t, -l / 2)))]; };
            if (k === 'crl') { const e = Ob.model().emb[0]; return [span(e.c, e.d, e.crl)]; } if (k === 'fl') { const b = f.fem; return [[P(b.a), P(b.end)]]; } if (k === 'dvp') { const d = Tr.dvp; return [[P([d.x, d.y0, d.z]), P([d.x, d.y1, d.z])]]; }
            if (k === 'bpd') return [span(f.Hc, f.L, f.bpd)]; if (k === 'ac') return [span(f.ac0, f.A, 2 * f.r), span(f.ac0, f.L, 2 * f.r)];
            const c = ObApp.hooks.last().settled, A = T.Anatomy; const o = P(Ob.onU(.62)), o2 = P(Ob.onU(.66)), t = [o2[0] - o[0], o2[1] - o[1]], l = Math.hypot(t[0], t[1]), q = [-t[1] / l, t[0] / l], m = Tr.endo / 2; return [[[o[0] + q[0] * m, o[1] + q[1] * m], [o[0] - q[0] * m, o[1] - q[1] * m]]]; }, k);
          for (let i = 0; i < pts.length; i++) { await p.click('[data-slot="' + i + '"]'); for (const m of pts[i]) { const q = await at(p, m); await p.mouse.click(q[0], q[1]); } }
        }
        await p.click('#btnMsrSubmit'); const t = await p.textContent('#msrResult'); ok(/^Accepted/.test(t), s + ' ' + k + ': ' + t); await shot(p, 'measure-' + s + '-' + k);
      } }
  }
  if (part === 'read') {
    const p = await open(); await p.click('#modeTabs [data-mode=read]'); await p.click('#btnReadStart'); let max = 0;
    for (let i = 0; i < 10; i++) { const t0 = Date.now(); await p.waitForFunction(() => ObApp.readState.item && !ObApp.readState.item.done, null, { timeout: 40000 }); max = Math.max(max, Date.now() - t0); await p.waitForTimeout(900); await shot(p, 'read-' + i);
      const key = await p.evaluate(() => ObApp.readState.item.key); ok(!(await p.isVisible('#torsoHost')) && !(await p.textContent('#scrCase')), 'case hidden in Read'); await p.click('#rdAnswers [data-a=' + key + ']'); ok(/^Right/.test(await p.textContent('#rdResult')), 'answer ' + key); if (i === 1) { await p.waitForTimeout(400); await shot(p, 'read-answered'); } await p.keyboard.press('Enter'); if (await p.isVisible('#btnRdNext') && await p.evaluate(j => ObApp.readState.i === j, i)) await p.click('#btnRdNext'); }
    ok(/10 of 10/.test(await p.textContent('#readDone')), 'round total'); await shot(p, 'read-done'); console.log('read: longest wait for an image ' + max + ' ms'); await p.click('#modeTabs [data-mode=explore]'); await settle(p); ok(await p.evaluate(() => !ObApp.locked && ObApp.cine.playing()), 'Explore restored');
  }
  if (part === 'phone') { const p = await open(); await p.click('#btnPhone'); ok((await p.textContent('#phoneCode')).length >= 4, 'pairing code'); await shot(p, 'pairing'); const q = await br.newPage({ viewport: { width: 390, height: 844 } }); q.on('pageerror', e => errs.push(String(e))); await q.goto(url.replace('index.html', 'probe.html')); await q.waitForTimeout(500); await q.screenshot({ path: path.join(OUT, 'probe.png') }); ok(!/renal/i.test(await q.evaluate(() => document.title + document.body.innerText)), 'probe page words');
    for (const w of ['tv', 'pelvis', 'ruq']) { const r = await p.evaluate(w => { document.querySelectorAll('.modal').forEach(m => m.hidden = true); ObApp.setWindow(w); ObApp.phoneRebase(); return T.TTE.pose(w, ObApp.state).i.map(x => +x.toFixed(2)); }, w); ok(w === 'ruq' ? r[1] > 0.9 : r[0] > 0.9, 'flat phone indicator in ' + w + ' ' + r); } }
  ok(!errs.length, 'page errors: ' + errs.slice(0, 4).join(' | ')); console.log(part + ': ' + (n - fails) + ' of ' + n + ' checks pass'); await br.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log(part + ' CRASH ' + e.stack.slice(0, 900)); process.exit(1); });
