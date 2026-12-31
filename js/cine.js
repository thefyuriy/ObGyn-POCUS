/* © 2026 Yuriy Bronshteyn. All rights reserved. */
/* cine.js — the beating heart on the picture and the M-mode strip. Display only: scores always see the heart at rest.

   THE HEART. When the probe settles and the picture holds a beating heart, the few square centimetres around it are redrawn
   at eight phases of one beat from the same model, and played at the case's own rate over the still picture.
   M-MODE. One line of the sector over 2.5 seconds, computed from the model at 32 phases of the beat. Two marks one beat apart
   give the rate. Exposes TEE.Cine, app.cine. */
(function (G) {
  'use strict';
  if (!G.document) return;
  var TEE = G.TEE, app = G.ObApp, Ob = TEE.Ob, A = TEE.Anatomy, Echo = TEE.Echo, H = app.hooks, NF = 8, SPAN = 2.5;
  function $(id) { return document.getElementById(id); }
  var gen = 0, clip = null, raf = 0, shown = -1;
  function rate() { return Ob.rate(Ob.getCase()) || 0; }

  function start(r) {
    var my = ++gen; clip = null;
    drawStrip(r);
    if (!rate()) return;
    var S = A.SIDX, ids = [S.EHRT, S.FHRT, S.FCHAM], x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, k, i, j;
    for (j = 0; j < r.H; j++) for (i = 0; i < r.W; i++) { k = r.codes[j * r.W + i]; if (k && ids.indexOf(k & 255) >= 0) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; } }
    if (x1 < 0) return;
    // a finer raster whose codes are copied from the settled one, except in the box round the heart, which is classified afresh for each phase
    var F = Echo.OPT.paint === 'physical' ? 1 : 2, px = r.px / F, b = Echo.rasterBegin(r.pose, r.D, px, { bins: 161, step: 1 }), pad = Math.ceil(2 / r.px), hw = b.W * px / 2, hw1 = r.W * r.px / 2;
    var X0 = Math.max(0, Math.floor(((x0 - pad) * r.px - hw1 + hw) / px)), X1 = Math.min(b.W - 1, Math.ceil(((x1 + pad + 1) * r.px - hw1 + hw) / px)), Y0 = Math.max(0, (y0 - pad) * F), Y1 = Math.min(b.H - 1, (y1 + pad + 1) * F);
    for (j = 0; j < b.H; j++) for (i = 0; i < b.W; i++) {
      var ii = Math.floor(((i + 0.5) * px - hw + hw1) / r.px), jj = Math.floor((j + 0.5) / F); if (ii < 0 || jj < 0 || ii >= r.W || jj >= r.H) continue;
      b.codes[j * b.W + i] = r.codes[jj * r.W + ii]; b.inS[j * b.W + i] = r.inS[jj * r.W + ii];
    }
    var frames = [], f = 0, SH = S.SHADOW, SK = S.SKIN;
    (function next() {
      if (my !== gen) return;
      var fr = Object.assign({}, b), o = b.apex, n = r.pose.n, L = r.pose.L, cv = document.createElement('canvas'), img = new Uint8ClampedArray(b.W * b.H * 4);
      fr.codes = b.codes.slice(); fr._fp = b._fp; Ob.setPhase(f / NF);
      try {
        for (var j = Y0; j <= Y1; j++) { var y = b.yTop + (j + 0.5) * px; for (var i = X0; i <= X1; i++) { var k = j * b.W + i, s = b.codes[k] & 255; if (!b.inS[k] || s === SH || s === SK) continue; var x = (i + 0.5) * px - hw; fr.codes[k] = A.classify(o[0] + n[0] * y + L[0] * x, o[1] + n[1] * y + L[1] * x, o[2] + n[2] * y + L[2] * x, b.act); } }
      } finally { Ob.setPhase(0); }
      Echo.shadeRows(fr, img, Y0, Y1 + 1); b._fp = fr._fp;
      cv.width = X1 - X0 + 1; cv.height = Y1 - Y0 + 1; cv.getContext('2d').putImageData(new ImageData(img, b.W, b.H), -X0, -Y0);
      frames.push(cv);
      if (++f < NF) setTimeout(next, 0);
      else { clip = { f: frames, x: X0 * px - hw, y: b.yTop + Y0 * px, w: cv.width * px, h: cv.height * px, hz: rate() / 60 }; shown = -1; if (!raf) raf = requestAnimationFrame(tick); }
    })();
  }
  function idx(now) { return Math.floor(((now / 1000 * clip.hz) % 1) * NF) % NF; }
  function tick(now) { if (!clip || app.frozen) { raf = 0; return; } var i = idx(now); if (i !== shown) { shown = i; H.redraw(); } raf = requestAnimationFrame(tick); }
  function stop() { gen++; clip = null; }
  function draw(ctx, g) { if (!clip) return; var c = clip.f[Math.max(0, shown)]; ctx.drawImage(c, clip.x * g.s, clip.y * g.s, clip.w * g.s, clip.h * g.s); }

  /* ---------- M-mode ---------- */
  var mm = { on: false, ang: 0, marks: [], drag: false }, cv = $('mmStrip'), base = document.createElement('canvas'), NP = 32;
  function noise(a, b) { var h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); }
  function current() { return app.frozen ? app.frozen.raster : H.last().settled || H.last().raster; }
  function drawStrip(r) {
    r = r || current(); if (!mm.on || !r) return;
    var ND = 220, W = 900, pose = r.pose, cols = [], p, d, a = mm.ang * r.half, ca = Math.cos(a), sa = Math.sin(a), blk = 1e9;
    if (r.blk) blk = r.blk.d[Math.max(0, Math.min(r.blk.nb - 1, Math.round((a + r.half) / (2 * r.half) * (r.blk.nb - 1))))];
    function scan(z0, z1) {
      cols = [];
      for (p = 0; p < NP; p++) {
        Ob.setPhase(p / NP); var col = new Uint8Array(ND);
        for (d = 0; d < ND; d++) { var dep = z0 + (d + 0.5) / ND * (z1 - z0), y = (r.R + dep) * ca, x = (r.R + dep) * sa, o = r.apex; col[d] = dep > blk + 2.5 ? A.MAT.SHADOW : A.classify(o[0] + pose.n[0] * y + pose.L[0] * x, o[1] + pose.n[1] * y + pose.L[1] * x, o[2] + pose.n[2] * y + pose.L[2] * x) >> 8; }
        cols.push(col);
      }
      Ob.setPhase(0);
    }
    /* first the whole line; if something on it moves, zoom to that depth, as a machine's zoomed M-mode does */
    scan(0, r.D); var m0 = 1e9, m1 = -1, q;
    for (d = 0; d < ND; d++) for (q = 1; q < NP; q++) if (cols[q][d] !== cols[0][d]) { m0 = Math.min(m0, d); m1 = Math.max(m1, d); break; }
    mm.moves = m1 >= 0; mm.z = [0, r.D];
    if (mm.moves) { var mid = (m0 + m1) / 2 / ND * r.D, h = Math.max(11, (m1 - m0) / ND * r.D * 0.9); mm.z = [Math.max(0, mid - h), Math.min(r.D, mid + h)]; scan(mm.z[0], mm.z[1]); }
    var hz = rate() / 60, im = new ImageData(W, ND), M = A.MAT;
    for (var i = 0; i < W; i++) { var c = cols[Math.floor(((i / W * SPAN * hz) % 1) * NP) % NP]; for (d = 0; d < ND; d++) { var m = c[d], fluid = m === M.FLUID || m === M.FLUIDB || m === M.BLOOD, v = fluid ? 0.02 : (Echo.BASE[m] || 0) * (0.72 + 0.56 * noise(d, 1) + 0.3 * (noise(d, 3 + Math.floor(i / 3)) - 0.5)); v = Math.pow(Math.max(0, v), 0.85) * 255; var k = (d * W + i) * 4; im.data[k] = v; im.data[k + 1] = v * 0.985; im.data[k + 2] = v * 0.95; im.data[k + 3] = 255; } }
    base.width = W; base.height = ND; base.getContext('2d').putImageData(im, 0, 0);
    paintStrip();
  }
  function paintStrip() {
    if (!mm.on) return; var dpr = G.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.drawImage(base, 0, 0, w, h);
    c.shadowColor = '#000'; c.shadowBlur = 3; c.fillStyle = '#e6e8eb'; c.font = '10px ui-monospace, Menlo, monospace'; for (var t = 0; t <= SPAN; t += 0.5) { var x = t / SPAN * w; c.fillRect(x, h - 6, 1, 6); if (t && t < SPAN) c.fillText(t.toFixed(1) + ' s', x + 3, h - 3); }
    if (mm.moves) { c.textAlign = 'right'; c.fillText((mm.z[0] / 10).toFixed(1) + ' cm', w - 4, 11); c.fillText((mm.z[1] / 10).toFixed(1) + ' cm', w - 4, h - 12); c.textAlign = 'left'; }
    c.strokeStyle = '#f2ae2e'; c.lineWidth = 1.5; mm.marks.forEach(function (q) { c.beginPath(); c.moveTo(q * w, 0); c.lineTo(q * w, h); c.stroke(); });
    var b = beat(), txt = !mm.moves ? 'No movement on this line. Drag the amber line on the picture through the heart.' : b ? 'One beat = ' + (60 / b).toFixed(2) + ' s, ' + b + ' beats per minute.' : mm.marks.length ? 'Now click the same point on the next beat.' : 'Click the same point on two neighbouring beats to get the rate.';
    $('mmSay').textContent = txt;
  }
  function beat() { if (mm.marks.length < 2) return null; var dt = Math.abs(mm.marks[1] - mm.marks[0]) * SPAN; return dt > 0.05 ? Math.round(60 / dt) : null; }
  function overlay(ctx, g) { if (!mm.on || !g) return; var a = mm.ang * g.half; ctx.save(); ctx.strokeStyle = '#f2ae2e'; ctx.lineWidth = 1.4; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(g.ax + Math.sin(a) * g.R * g.s, g.ay + Math.cos(a) * g.R * g.sy); ctx.lineTo(g.ax + Math.sin(a) * (g.R + g.D) * g.s, g.ay + Math.cos(a) * (g.R + g.D) * g.sy); ctx.stroke(); ctx.restore(); }
  function setMmode(on) { mm.on = !!on; mm.marks = []; $('mmWrap').hidden = !mm.on; $('btnMmode').setAttribute('aria-pressed', mm.on); $('echo').style.cursor = mm.on ? 'ew-resize' : ''; if (mm.on) { aim(); drawStrip(); } H.redraw(); if (app.onBeat) app.onBeat(null); }
  /* start the line through the middle of the heart when it is in the picture */
  function aim() { var r = current(); if (!r) return; var S = A.SIDX, ids = [S.EHRT, S.FCHAM], sx = 0, sy = 0, n = 0; ids.forEach(function (s) { sx += r.sx[s]; sy += r.sy[s]; n += r.cnt[s]; }); if (app.mode === 'explore' && n) mm.ang = Math.max(-0.95, Math.min(0.95, Math.atan2(sx / n, sy / n) / r.half)); else mm.ang = 0; }
  var echo = $('echo');
  function setAng(e) { var g = H.geo(), rc = echo.getBoundingClientRect(); if (!g) return; mm.ang = Math.max(-0.97, Math.min(0.97, Math.atan2(e.clientX - rc.left - g.ax, Math.max(10, (e.clientY - rc.top - g.ay) * (g.sy < 0 ? -1 : 1))) / g.half)); mm.marks = []; H.redraw(); drawStrip(); if (app.onBeat) app.onBeat(null); }
  echo.addEventListener('pointerdown', function (e) { if (!mm.on || (app.calipersArmed && app.calipersArmed())) return; mm.drag = true; echo.setPointerCapture(e.pointerId); setAng(e); e.preventDefault(); });
  echo.addEventListener('pointermove', function (e) { if (mm.drag) setAng(e); });
  ['pointerup', 'pointercancel'].forEach(function (k) { echo.addEventListener(k, function () { mm.drag = false; }); });
  cv.addEventListener('pointerdown', function (e) { var rc = cv.getBoundingClientRect(), q = Math.max(0, Math.min(1, (e.clientX - rc.left) / rc.width)); if (mm.marks.length >= 2) mm.marks = []; mm.marks.push(q); paintStrip(); if (app.onBeat) app.onBeat(beat()); });
  $('btnMmode').onclick = function () { app.toggleMmode(); };
  app.toggleMmode = function () { if (app.mode === 'read') return; setMmode(!mm.on); };
  G.addEventListener('resize', paintStrip);
  var api = { start: start, stop: stop, draw: draw, overlay: overlay, setMmode: setMmode, beat: beat, state: mm, playing: function () { return !!clip; }, SPAN: SPAN };
  app.cine = TEE.Cine = api;
  app.overlay = function (ctx, g) { overlay(ctx, g); };
  H.render(true);
})(typeof window !== 'undefined' ? window : globalThis);
