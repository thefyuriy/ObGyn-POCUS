/* © 2026 Yuriy Bronshteyn. All rights reserved. */
// test-phone.js — pairs the built page with the built phone page through the local mini broker, with synthetic motion events.
const path = require('path'), fs = require('fs'), http = require('http'), startBroker = require('./mini-broker'), DIST = path.join(__dirname, '..', 'dist');
let chromium; for (const m of ['playwright', '/opt/node22/lib/node_modules/playwright', '/opt/node-tools/node_modules/playwright']) { try { chromium = require(m).chromium; break; } catch (e) { /* next */ } }
if (!chromium) { console.log('Playwright not installed: phone test skipped'); process.exit(0); }
let fail = 0, n = 0; const ok = (m, c, d) => { n++; if (!c) { fail++; console.log('FAIL', m, d || ''); } }, near = (a, b, t) => Math.abs(a - b) <= (t || 1);
(async () => {
  const broker = await new Promise(r => startBroker(0, s => r(s))), relay = encodeURIComponent('ws://127.0.0.1:' + broker.address().port + '/mqtt'), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
  const web = http.createServer((q, s) => { const f = path.join(DIST, q.url.split('?')[0]); if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': T[path.extname(f)] || 'text/plain' }); s.end(fs.readFileSync(f)); });
  await new Promise(r => web.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + web.address().port + '/', br = await chromium.launch(), cx = await br.newContext({ viewport: { width: 1400, height: 1000 } }), errs = [];
  const app = await cx.newPage(), ph = await cx.newPage(); [app, ph].forEach(p => p.on('pageerror', e => errs.push(e.message)));
  await ph.addInitScript(() => { if (window.DeviceOrientationEvent) DeviceOrientationEvent.requestPermission = () => Promise.resolve('granted'); });   // a headless browser has no one to tap Allow
  await app.goto(base + 'index.html?relay=' + relay); await app.waitForTimeout(1500); await app.click('#btnPhone'); await app.waitForTimeout(500); const code = (await app.textContent('#phoneCode')).trim();
  ok('QR shown', await app.isVisible('#phoneQR')); await ph.setViewportSize({ width: 390, height: 844 }); await ph.goto(base + 'probe.html?relay=' + relay + '#' + code); await ph.waitForTimeout(500);
  const orient = (a, b, g) => ph.evaluate(v => { window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: v[0], beta: v[1], gamma: v[2], absolute: false })); }, [a, b, g]), st = () => app.evaluate(() => Object.assign({}, ObApp.state));
  await ph.click('#btnConnect'); await ph.waitForTimeout(300); await orient(0, 0, 0); await app.waitForFunction(() => !document.getElementById('phoneLinked').hidden, null, { timeout: 20000 }); await ph.waitForTimeout(500); await orient(0, 0, 0); await app.waitForTimeout(300);
  await app.keyboard.press('Escape'); ok('window name on the phone', (await ph.textContent('#winName')) === 'Transvaginal', await ph.textContent('#winName'));
  let s0 = await st(); ok('flat start', near(s0.fan, 0) && near(s0.rock, 0), JSON.stringify(s0));
  for (const [m, a, k, d] of [['tip the top edge up', [0, 20, 0], 'fan', -20], ['twist', [25, 0, 0], 'rock', -25], ['roll', [0, 0, 15], 'rot', -15]]) { await orient(0, 0, 0); await app.waitForTimeout(250); await orient(...a); await app.waitForTimeout(400); const s = await st(); ok(m, near(s[k], s0[k] + d, 1.5), JSON.stringify(s)); }
  await orient(0, 0, 0); await app.waitForTimeout(300); const b4 = await st(), bb = await app.locator('.pad-svg').boundingBox(); await app.mouse.move(bb.x + 59, bb.y + 59); await app.mouse.down(); await app.mouse.move(bb.x + 90, bb.y + 30, { steps: 4 }); await app.mouse.up(); await app.waitForTimeout(200); ok('mouse locked while linked', JSON.stringify(await st()) === JSON.stringify(b4)); ok('notice shown', await app.isVisible('#phoneDriveNote'));
  await app.evaluate(() => ObApp.setWindow('pelvis')); await app.waitForTimeout(600); ok('new window name', (await ph.textContent('#winName')) === 'Suprapubic'); await orient(0, 0, 0); await app.waitForTimeout(200);
  const u0 = await st(), pb = await ph.locator('#pad').boundingBox(), x = pb.x + pb.width / 2, y = pb.y + pb.height / 2; await ph.mouse.move(x, y); await ph.mouse.down(); await ph.mouse.move(x + 40, y, { steps: 5 }); await ph.mouse.up(); await app.waitForTimeout(300); ok('a finger on the pad slides', (await st()).u > u0.u + 4);
  await app.evaluate(() => document.getElementById('btnPhoneUnlink').click()); ok('unlinks', await app.isHidden('#phoneDriveNote')); ok('no page errors', !errs.length, errs.join(' | '));
  console.log('phone link: ' + (n - fail) + ' of ' + n + ' checks pass'); await br.close(); web.close(); broker.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.log('phone link CRASH ' + e.stack.slice(0, 700)); process.exit(1); });
