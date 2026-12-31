/* © 2026 Yuriy Bronshteyn. All rights reserved. */
/* app.js — the ObGyn POCUS Simulator's Explore interface: free probe, rendering loop, high-detail pass, freeze and save,
   the case controls, sign-in, feedback and the phone link. Ported from the Renal-GU and FAST simulators.

   NOTHING HERE TOUCHES THE MODEL except through Ob.setCase. Every probe change goes through TTE.clampState + app.set. The
   high-detail pass and the beating heart (cine.js) are display only: every score renders its own raster at its own depth. */
(function (G) {
  'use strict';
  if (!G.document) return;                     // browser page only — skipped headless
  var TEE = G.TEE, Views = TEE.Views, TTE = TEE.TTE, Echo = TEE.Echo, Ob = TEE.Ob,
    Profile = TEE.Profile, Feedback = TEE.Feedback, V = TEE.V;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function starStr(n) { return '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n); }
  var POS_LABEL = TEE.TorsoUI.POS_LABEL, WIN_LABEL = TEE.TorsoUI.WIN_LABEL;

  /* ================= state ================= */
  var app = {
    win: 'tv', states: {}, mode: 'explore', imgDepth: TTE.WINDOWS.tv.depth, labels: true,
    interacting: 0, locked: false, anim: null, frozen: null, blank: false
  };
  TTE.ORDER.forEach(function (w) { app.states[w] = TTE.clampState(w, TTE.WINDOWS[w].home); });
  Object.defineProperty(app, 'state', { get: function () { return app.states[app.win]; }, set: function (s) { app.states[app.win] = s; } });
  G.ObApp = app;

  /* ================= rendering ================= */
  var echoCv = $('echo'), echoCtx = echoCv.getContext('2d');
  var off = document.createElement('canvas'), offCtx = off.getContext('2d');
  var last = { raster: null, pose: null }, rafId = 0, wantFine = false, settleTimer = 0;
  var geo = null;                                   // screen placement of the current raster

  function settledPx(D) { return Math.max(0.5, D / 300); }
  function requestRender(fine) {
    wantFine = wantFine || !!fine;
    if (rafId) return;
    rafId = requestAnimationFrame(function () { rafId = 0; var f = wantFine; wantFine = false; render(f); });
  }
  function paint(cv, cx, r) {
    cv.width = r.W; cv.height = r.H;
    cx.putImageData(new ImageData(Echo.shade(r), r.W, r.H), 0, 0);
  }
  function render(fine) {
    cancelHD(); if (app.cine) app.cine.stop();
    if (app.frozen) { drawScreen(); return; }
    var pose = TTE.pose(app.win, app.state), D = app.imgDepth;
    if (!pose) { $('offTorso').hidden = false; return; }
    $('offTorso').hidden = true;
    // coarse while the hand is moving, fine once it settles; the block scan is the other
    // half of the cost, so it is coarsened too
    var r = fine ? Echo.raster(pose, D, settledPx(D), { bins: 161, step: 1 })
      : Echo.raster(pose, D, D / 130, { bins: 91, step: 1.6 });
    paint(off, offCtx, r);
    last.raster = r; last.pose = pose;
    drawScreen();
    readouts(pose);
    /* the image line is measured on the SETTLED raster, so it is refreshed here, when one
       exists — not in updateNearest(), whose timer can fire before the next frame is drawn
       and would then describe the previous case */
    if (fine) { last.settled = r; imageReadout(); if (app.cine) app.cine.start(r); startHD(pose, D); }
  }

  /* ---------- progressive high-detail pass (FAST v0.6, ported unchanged) ----------
     Once the probe settles, the settled image is re-rendered at 2× and, when the machine is
     fast enough (or the Detail setting says always), 4× the pixel density, in ~12 ms slices
     so the page never freezes. Purely cosmetic: the scoring rasters (views.js) and the frozen
     image keep their own fixed resolution and never come through here. Any probe movement,
     freeze, window switch or case change cancels the pass. Posterior enhancement is on in this
     app (windows.js) and its table is built from the FINISHED raster, so every row band is
     rastered before any is shaded — the same order FAST uses, for the same reason. */
  var hd = { gen: 0, ms2: null };
  app.detail = (function () { try { var d = localStorage.getItem('obsim.detail'); if (d === 'auto' || d === '2' || d === '4' || d === 'off') return d; } catch (e) { } return 'auto'; })();
  function cancelHD() { hd.gen++; }
  function startHD(pose, D) {
    if (app.detail === 'off' || app.frozen) return;
    var gen = ++hd.gen;
    var ladder = app.detail === '2' ? [2] : [2, 4];
    var r2 = null;                                 // the finished 2× raster feeds the 4× refinement
    runPass(0);
    function runPass(idx) {
      var F = ladder[idx];
      if (!F || gen !== hd.gen) return;
      // in auto mode only climb to 4× when the 2× pass proved the machine fast (< 500 ms)
      if (F === 4 && app.detail === 'auto' && !(hd.ms2 != null && hd.ms2 < 500)) return;
      var r = Echo.rasterBegin(pose, D, settledPx(D) / F, { bins: 161 * F, step: 1, keepBins: true });
      var img = new Uint8ClampedArray(r.W * r.H * 4);
      var j = 0, phase = 0, band = Math.max(4, Math.round(r.H / 48)), t0 = performance.now();
      (function slice() {
        if (gen !== hd.gen) return;
        var tS = performance.now();
        while (phase < 2 && performance.now() - tS < 12) {
          var j1 = Math.min(r.H, j + band);
          if (phase === 0) { if (F === 4 && r2) Echo.rasterRefineRows(r, r2, j, j1); else Echo.rasterRows(r, j, j1); }
          else Echo.shadeRows(r, img, j, j1, 1, { noiseGrid: F });
          j = j1;
          if (j >= r.H) { phase++; j = 0; }
        }
        if (phase < 2) { setTimeout(slice, 0); return; }
        if (gen !== hd.gen || app.frozen) return;
        if (F === 2) { hd.ms2 = performance.now() - t0; r2 = r; }
        app.hdLast = { W: r.W, H: r.H, F: F, ms: Math.round(performance.now() - t0) };
        off.width = r.W; off.height = r.H;
        offCtx.putImageData(new ImageData(img, r.W, r.H), 0, 0);
        last.raster = r;
        drawScreen();
        runPass(idx + 1);
      })();
    }
  }
  app.setDetail = function (d) {
    if (d !== 'auto' && d !== '2' && d !== '4' && d !== 'off') return;
    app.detail = d;
    try { localStorage.setItem('obsim.detail', d); } catch (e) { /* ignore */ }
    var lbl = { auto: 'Auto', 2: 'High', 4: 'Max', off: 'Off' };
    var b = $('btnDetail'); if (b) { b.textContent = 'Detail: ' + lbl[d]; b.setAttribute('aria-pressed', d !== 'off'); }
    if (!app.frozen) requestRender(true);
  };

  function fitCanvas(cv) {
    var dpr = G.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    return { w: w, h: h, dpr: dpr };
  }
  /* the wedge on the screen: apex-based raster mm → screen px is (ax + x·s, ay + y·sy). sy is −s when the learner has chosen
     the transvaginal layout with the probe at the bottom: top and bottom swap, left and right stay. Display only. */
  function flipped() { return app.tvDown && !!TTE.WINDOWS[app.frozen ? app.frozen.win : app.win].cavity; }
  function placement(r, W, Hh) {
    var top = 22, bot = 28, Rr = r.R || 0, half = r.half || Math.PI / 4, yTop = r.yTop || 0;
    var wmm = 2 * (Rr + r.D) * Math.sin(half), hmm = Rr + r.D - yTop;
    var s = Math.min((W - 66) / wmm, (Hh - top - bot) / hmm);
    var dn = flipped();
    return { ax: W / 2, ay: dn ? Hh - bot + yTop * s : top - yTop * s, s: s, sy: dn ? -s : s, R: Rr, half: half, yTop: yTop, D: r.D, top: top };
  }
  function drawSector(ctx, img, r, W, Hh) {
    var g = placement(r, W, Hh), ax = g.ax, ay = g.ay, s = g.s, sy = g.sy, halfW = r.W * r.px / 2;
    geo = g;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.save(); ctx.translate(ax, ay); ctx.scale(1, sy < 0 ? -1 : 1);
    ctx.drawImage(img, -halfW * s, g.yTop * s, r.W * r.px * s, r.H * r.px * s);
    if (app.cine && !app.frozen) app.cine.draw(ctx, g);      // in the wedge's own frame: apex at the origin
    ctx.restore();
    var ol = Echo.outline(r, 40);
    ctx.strokeStyle = 'rgba(160,170,180,.28)'; ctx.lineWidth = 1;
    ctx.beginPath(); ol.forEach(function (q, k) { if (k) ctx.lineTo(ax + q[0] * s, ay + q[1] * sy); else ctx.moveTo(ax + q[0] * s, ay + q[1] * sy); }); ctx.closePath(); ctx.stroke();
    var sx = Math.min(W - 28, ax + (g.R + g.D) * Math.sin(g.half) * s + 10);
    ctx.fillStyle = '#8a929c'; ctx.font = '10px ui-monospace, Menlo, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    for (var cm = 0; cm * 10 <= g.D; cm++) {
      var y = ay + (g.R + cm * 10) * sy, major = cm % 5 === 0;
      ctx.fillRect(sx, y - 0.5, major ? 8 : 4, major ? 1.5 : 1);
      if (major && cm) ctx.fillText(cm, sx + 10, y);
    }
    // indicator marker: the side of the screen the probe's indicator points to
    var side = TTE.convention() === 'cardiac' ? 1 : -1, an = g.half * 0.8, rr = g.R + g.D * 0.06;
    ctx.fillStyle = '#f2ae2e';
    ctx.beginPath(); ctx.arc(ax + side * (Math.sin(an) * rr * s + 8), ay + Math.cos(an) * rr * sy + (sy < 0 ? -4 : 4), 4.5, 0, Math.PI * 2); ctx.fill();
    if (app.labels) {
      var labs = Echo.labels(r, 0.8);
      ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      labs.forEach(function (l) {
        var x = ax + l.x * s, yy = ay + l.y * sy;
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(l.name, x, yy);
        ctx.fillStyle = '#9fe3ff'; ctx.fillText(l.name, x, yy);
      });
    }
  }
  function drawScreen() {
    var r = app.frozen ? app.frozen.raster : last.raster; if (!r) return;
    var img = app.frozen ? app.frozen.canvas : off;
    var c = fitCanvas(echoCv), ctx = echoCtx;
    if (c.w < 80 || c.h < 90) return;                       // not laid out yet
    ctx.setTransform(c.dpr, 0, 0, c.dpr, 0, 0);
    ctx.fillStyle = '#050607'; ctx.fillRect(0, 0, c.w, c.h);
    if (app.blank) return;
    drawSector(ctx, img, r, c.w, c.h);
    if (app.overlay) app.overlay(ctx, geo, r);              // Measure's calipers (js/modes.js)
  }

  function fmtRot(f) { return Math.abs(f) < 0.5 ? '0°' : (f > 0 ? '↺ ' : '↻ ') + Math.abs(f).toFixed(0) + '°'; }
  /* One wording for the whole app: torsoui.js owns it, both body drawings print it, and this
     readout prints its short form. Three copies of "which way does the indicator point" is
     exactly how FAST v0.7's front view came to contradict the model. */
  function indicatorWords(i) { return TEE.TorsoUI.indicatorSay(i, true); }
  function fmtTilt(f, pos, neg) { return Math.abs(f) < 0.5 ? '0°' : (f > 0 ? pos : neg) + ' ' + Math.abs(f).toFixed(0) + '°'; }
  function placeWords(s) {
    var W = TTE.WINDOWS[app.win], x = Math.round(s.u - TEE.Body.P.X0);
    if (W.cavity) return 'probe tip ' + x + ' mm from the midline (+ = patient left), ' + (s.v >= 0 ? 'advanced ' : 'withdrawn ') + Math.abs(Math.round(s.v)) + ' mm from its home position';
    if (W.side !== 'front') return 'footprint ' + Math.round(Math.abs(s.u)) + ' mm ' + (s.u >= 0 ? 'in front of' : 'behind') + ' the window centre line, ' + Math.round(-s.v - 62) + ' mm below the xiphoid';
    return 'footprint ' + x + ' mm from the midline (+ = patient left), ' + Math.round(s.v + 395) + ' mm above the top of the pubic bone';
  }
  function readouts(pose) {
    var s = app.state, W = TTE.WINDOWS[app.win];
    var flank = W.side && W.side !== 'front', across = Math.round(s.u - TEE.Body.P.X0), side = Math.abs(across) < 1 ? 'midline' : Math.abs(across) + (across > 0 ? ' to pt\'s left' : ' to pt\'s right');
    $('roPos').textContent = W.cavity ? side : flank ? (s.u >= 0 ? '+' : '') + Math.round(s.u) + ' fwd · ' + Math.round(-s.v - 62) + ' ↓xiph' : side + ' · ' + Math.round(s.v + 395) + ' ↑pubis';
    $('roPos').title = placeWords(s);
    $('roInd').textContent = pose ? indicatorWords(pose.i) : '—';
    $('roRot').textContent = fmtRot(s.rot);
    $('roFan').textContent = fmtTilt(s.fan, '+', '−');
    $('roRock').textContent = fmtTilt(s.rock, '+', '−');
    $('roPress').textContent = Math.round(s.press || 0) + ' mm';
    $('roPressWrap').hidden = !W.press;
    $('scrPos').textContent = POS_LABEL[TTE.position()] + ' · ' + WIN_LABEL[app.win];
    $('scrImgDepth').textContent = (app.imgDepth / 10).toFixed(0) + ' cm';
    $('scrConv').textContent = TTE.convention() === 'cardiac' ? 'indicator right ▶' : '◀ indicator left';
    $('scrCase').textContent = app.hideCase ? '' : caseShort();   // Measure hides the case: the truth is what the learner is measuring
    torso.update(pose);
  }

  /* ================= the case, in words ================= */
  var WORD = { bladder: { empty: 'bladder empty', half: 'bladder half full', full: 'bladder full' }, fluid: { oligo: 'low fluid', normal: 'normal fluid', poly: 'high fluid' }, placenta: { posterior: 'posterior placenta', anterior: 'anterior placenta', fundal: 'fundal placenta', low: 'low-lying placenta', previa: 'placenta previa' },
    fhr: { normal: '', brady: 'slow heart rate', tachy: 'fast heart rate', absent: 'no cardiac activity' }, free: { none: '', small: 'small free fluid', moderate: 'moderate free fluid', large: 'large free fluid' } };
  function weeks(ga) { return ga + ' weeks'; }
  function caseBits(long) {
    var c = Ob.getCase(), b = [], T = Ob.truth();
    if (c.stage === 'np') b.push('Not pregnant'); else b.push((long && c.stage === 't1' ? 'Dates ' : '') + weeks(c.ga));
    if (c.stage === 't2') { b.push(c.lie, WORD.placenta[c.placenta], WORD.fluid[c.fluid]); }
    else { if (c.finding !== 'normal' || long) b.push(Ob.FINDINGS[c.finding]); b.push(c.version === 'retro' ? 'retroverted' : long ? 'anteverted' : ''); b.push(WORD.free[c.free]); }
    if (T.fhr != null) b.push(T.fhr ? T.fhr + ' bpm' : 'no cardiac activity');
    b.push(WORD.bladder[c.bladder]);
    return b.filter(Boolean);
  }
  function caseLong() { return caseBits(true).join(', ') + '.'; }
  function caseShort() { return caseBits(false).join(' · '); }
  app.caseLine = caseLong;

  /* ================= state changes ================= */
  var torso = new TEE.TorsoUI.TorsoUI($('torsoHost'), app);
  torso.ringUI = new TEE.TorsoUI.RingUI($('ringHost'), app);
  torso.sideUI = new TEE.TorsoUI.SideUI($('sideHost'), app);
  torso.pad = new TEE.TorsoUI.TiltPad($('padHost'), app);
  torso.gauge = new TEE.TorsoUI.PressGauge($('gaugeHost'), app);

  function wrap180(a) { return ((a + 180) % 360 + 360) % 360 - 180; }
  app.nudge = function (k, dv) {
    if (app.locked) return;
    var o = {}; o[k] = (app.state[k] || 0) + dv; app.set(o);
  };
  app.set = function (partial, settle) {
    if (app.locked) return;
    cancelAnim();
    var s = Object.assign({}, app.state, partial);
    if (partial.rot != null) s.rot = wrap180(s.rot);
    app.state = TTE.clampState(app.win, s);
    changed();
    if (settle) app.settleSoon();
  };
  /* Switching window moves the probe to another PLACE ON THE BODY, so the phone re-zeroes.
     Changing the case does not — the probe has not moved. */
  app.setWindow = function (w, partial) {
    if (app.locked || !TTE.WINDOWS[w]) return;
    var changedWin = w !== app.win;
    app.win = w;
    if (partial) app.states[w] = TTE.clampState(w, Object.assign({}, app.states[w], partial));
    app.imgDepth = TTE.WINDOWS[w].depth;
    windowButtons();
    if (changedWin && phone.session) phoneSendWin();
    changed(); app.settleSoon();
  };
  function windowButtons() {
    var seg = $('winSeg'), now = TEE.TorsoUI.windowsNow(), key = now.join();
    if (seg.getAttribute('data-now') !== key) {
      seg.setAttribute('data-now', key); seg.innerHTML = '';
      now.forEach(function (w, i) { var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-win', w); b.title = String(i + 1); b.textContent = WIN_LABEL[w]; b.onclick = function () { app.setWindow(w); }; seg.appendChild(b); });
    }
    seg.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-win') === app.win); });
    $('winHint').textContent = TTE.WINDOWS[app.win].hint;
    $('tvGroup').hidden = !TTE.WINDOWS[app.win].cavity;
    $('ringCol').hidden = app.win !== 'ruq'; $('sideCol').hidden = app.win === 'ruq';
  }
  app.setConvention = function (c) {
    TTE.setConvention(c);
    try { localStorage.setItem('obsim.convention', TTE.convention()); } catch (e) { /* ignore */ }
    document.querySelectorAll('#convSeg button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-conv') === TTE.convention()); });
    if (app.frozen) unfreeze();
    requestRender(true);
  };
  app.setTvDown = function (on, boot) {              // boot: reading the saved choice must not write one
    app.tvDown = !!on;
    if (!boot) try { localStorage.setItem('obsim.tvdown', app.tvDown ? '1' : ''); } catch (e) { /* ignore */ }
    document.querySelectorAll('#tvSeg button').forEach(function (b) { b.setAttribute('aria-pressed', (b.getAttribute('data-tv') === 'bottom') === app.tvDown); });
    drawScreen();
  };
  app.beginInteraction = function () { app.interacting++; };
  app.endInteraction = function () { app.interacting = Math.max(0, app.interacting - 1); app.settleSoon(); };
  app.settleSoon = function () { clearTimeout(settleTimer); settleTimer = setTimeout(settled, 150); };
  app.resetProbe = function () { if (app.locked) return; app.set(Object.assign({}, TTE.WINDOWS[app.win].home), true); };
  app.toggleLabels = function () { setLabels(!app.labels); drawScreen(); };
  function changed() {
    requestRender(false);
    app.settleSoon();
  }
  function settled() {
    if (app.interacting || app.anim) return;
    requestRender(true);
    setTimeout(updateNearest, 0);
  }

  function cancelAnim() { if (app.anim) { cancelAnimationFrame(app.anim.raf); app.anim = null; $('sweepCaption').textContent = ''; } }
  function animateTo(target, ms, done, tick) {
    cancelAnim();
    var from = Object.assign({}, app.state), t0 = performance.now(), a = { raf: 0 }, w = app.win;
    if (target.rot != null) { var d = wrap180(target.rot - from.rot); target = Object.assign({}, target, { rot: from.rot + d }); }
    app.anim = a;
    function step(now) {
      if (app.anim !== a) return;
      var f = Math.min(1, (now - t0) / ms), e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2, s = {};
      for (var k in from) s[k] = from[k] + ((target[k] == null ? from[k] : target[k]) - from[k]) * e;
      s.rot = wrap180(s.rot);
      app.states[w] = TTE.clampState(w, s);
      render(false);
      if (tick) tick(f);
      if (f < 1) a.raf = requestAnimationFrame(step);
      else { app.anim = null; requestRender(true); updateNearest(); if (done) done(); }
    }
    a.raf = requestAnimationFrame(step);
  }
  /* go to a view's standard position: set the bladder it needs, move to its window. The position is found from the
     anatomy of the case in force (views.js), which can take a second the first time, so the page says so. */
  function goToView(id, ms, done) {
    var v = Views.BY[id]; if (!v || !Views.applicable(v)) return;
    if (app.frozen) unfreeze();
    cancelAnim(); $('scrNearest').innerHTML = '<span class="nv none">finding the view…</span>';
    var token = goToView.t = (goToView.t || 0) + 1;
    setTimeout(function () {
      if (token !== goToView.t || !Views.applicable(v)) return;
      var note = needBladder(v), c = Views.canon(id); if (!c) return;
      if (v.window !== app.win) { app.win = v.window; windowButtons(); if (phone.session) phoneSendWin(); }
      app.imgDepth = Views.depthOf(v);
      animateTo(c.state, ms || 1500, done);
      if (note) caption(note);
    }, 30);
  }
  function needBladder(v) {
    var c = Ob.getCase(); if (!v.bladder || c.bladder === v.bladder || c.stage === 't2') return '';
    Ob.setCase({ bladder: v.bladder }); renderCase();
    return v.bladder === 'full' ? 'Bladder set to full: it is the window for this view.' : 'Bladder set to empty, as it should be for a transvaginal examination.';
  }
  app.goToView = goToView;

  /* ================= window / orientation controls ================= */
  document.querySelectorAll('#convSeg button').forEach(function (b) { b.onclick = function () { app.setConvention(b.getAttribute('data-conv')); }; });

  /* ================= bezel =================
     Image depth: bezel −/+ and the keys [ ] (or − =), 1 cm steps over each window's
     depthRange. Changing depth while frozen unfreezes first, because the frozen picture was
     rendered at its own depth. Depth is display only: every score renders at the view's own
     scoreDepth. */
  app.nudgeDepth = function (dv) {
    if (app.frozen) unfreeze();
    var DR = TTE.WINDOWS[app.win].depthRange || [80, 240];
    var d = Math.max(DR[0], Math.min(DR[1], app.imgDepth + dv));
    if (d === app.imgDepth) return;
    app.imgDepth = d; $('scrImgDepth').textContent = (d / 10).toFixed(0) + ' cm';
    requestRender(true);
  };
  $('btnDepthMinus').onclick = function () { app.nudgeDepth(-10); };
  $('btnDepthPlus').onclick = function () { app.nudgeDepth(10); };
  $('btnFreezeAny').onclick = function () { toggleFreeze(); };
  $('btnSave').onclick = function () { saveImage(); };
  $('btnLabels').onclick = function () { app.toggleLabels(); };
  $('btnDetail').onclick = function () {
    var next = { auto: '2', 2: '4', 4: 'off', off: 'auto' };
    app.setDetail(next[app.detail] || 'auto');
  };
  app.setDetail(app.detail);                       // reflect the saved setting on the button
  /* LOOK (v0.9): REALISTIC — the picture formed through a simulated beam (echo.js, ported from FAST v0.12) with soft speckle; GRAINY — the same at
     FAST's own speckle strength; CLASSIC — the earlier flat paint. Display only: the paint never sees a code, an area, a label or a score
     (tools/paintproof.js proves it). Yuriy, 2 Oct 2026, on FAST's strength: "weird blinking light / starry night phenomenon in the soft
     tissues" — measured: twice the local texture contrast of the classic paint, and the picture changed grain pattern between the moving,
     settled and high-detail passes. Realistic is a third of the grain with the bright tail clipped, one speckle pattern in every pass. */
  var LOOKS = { realistic: { paint: 'physical', grain: 0.2, speckleTail: 2.5, label: 'Realistic' }, grainy: { paint: 'physical', grain: 0.6, speckleTail: 100, label: 'Grainy' }, classic: { paint: 'blob', label: 'Classic' } };
  app.look = (function () { try { var d = localStorage.getItem('obsim.look'); if (LOOKS[d]) return d; } catch (e) { } return 'classic'; })();
  app.setLook = function (k) {
    if (!LOOKS[k]) return;
    app.look = k; var o = LOOKS[k]; Echo.setOptions({ paint: o.paint, grain: o.grain != null ? o.grain : Echo.OPT.grain, speckleTail: o.speckleTail != null ? o.speckleTail : Echo.OPT.speckleTail });
    try { localStorage.setItem('obsim.look', k); } catch (e) { /* ignore */ }
    var b = $('btnLook'); if (b) { b.textContent = 'Look: ' + o.label; b.setAttribute('aria-pressed', k !== 'classic'); }
    if (app.frozen) unfreeze(); else requestRender(true);
  };
  $('btnLook').onclick = function () { app.setLook({ realistic: 'grainy', grainy: 'classic', classic: 'realistic' }[app.look]); };
  app.setLook(app.look);                           // reflect the saved choice on the button and in the engine
  $('btnResetProbe').onclick = function () { app.resetProbe(); };
  function setLabels(on) { app.labels = on; $('btnLabels').setAttribute('aria-pressed', on); }

  /* ================= case controls (the right column) =================
     Built from this table. Each row shows only when it applies to the stage chosen. */
  var NOTT2 = function (c) { return c.stage !== 't2'; }, T2 = function (c) { return c.stage === 't2'; };
  var CTL = [
    { k: 'stage', name: 'Stage', opts: function () { return [['np', 'Not pregnant'], ['t1', 'First trimester'], ['t2', 'Second or third']]; } },
    { k: 'ga', name: 'Gestational age, weeks', when: function (c) { return c.stage !== 'np'; }, num: true, opts: function (c) { return Ob.STAGES[c.stage].ga.map(function (g) { return [g, String(g)]; }); } },
    { k: 'finding', name: 'Finding', wrap: true, when: NOTT2, opts: function (c) { return Ob.STAGES[c.stage].findings.filter(function (f) { return f !== 'retro'; }).map(function (f) { return [f, Ob.FINDINGS[f]]; }); } },
    { k: 'lie', name: 'Fetal lie', when: T2, opts: function (c) { return [['cephalic', 'Head down'], ['breech', 'Breech']].concat(c.ga <= 28 ? [['transverse', 'Transverse']] : []); } },
    { k: 'placenta', name: 'Placenta', wrap: true, when: T2, opts: function () { return [['posterior', 'Posterior'], ['anterior', 'Anterior'], ['fundal', 'Fundal'], ['low', 'Low-lying'], ['previa', 'Previa']]; } },
    { k: 'fluid', name: 'Amniotic fluid', when: T2, opts: function () { return [['oligo', 'Low'], ['normal', 'Normal'], ['poly', 'High']]; } },
    { k: 'fhr', name: 'Heart rate', when: function (c) { return c.stage !== 'np' && c.finding !== 'eplcrl' && (Ob.truth().fhr != null || c.fhr === 'absent'); }, opts: function () { return [['normal', 'Normal'], ['brady', 'Slow'], ['tachy', 'Fast'], ['absent', 'None']]; } },
    { k: 'version', name: 'Uterus leans', when: NOTT2, opts: function () { return [['ante', 'Forward (anteverted)'], ['retro', 'Back (retroverted)']]; } },
    { k: 'free', name: 'Free fluid', when: NOTT2, opts: function () { return [['none', 'None'], ['small', 'Small'], ['moderate', 'Moderate'], ['large', 'Large']]; } },
    { k: 'bladder', name: 'Bladder', opts: function (c) { return [['empty', 'Empty'], ['half', 'Half']].concat(c.stage === 't2' ? [] : [['full', 'Full']]); } }
  ];
  function renderCase() {
    var c = Ob.getCase(), box = $('caseCtl'); box.innerHTML = '';
    CTL.forEach(function (R) {
      if (R.when && !R.when(c)) return;
      var h = document.createElement('div'), g = document.createElement('div'); h.className = 'sub-lbl'; h.textContent = R.name; g.className = 'seg full' + (R.wrap || (R.k === 'ga' && c.stage === 't1') ? ' wrap' : '') + (R.k === 'ga' ? ' ga' : ''); g.setAttribute('role', 'group'); g.setAttribute('aria-label', R.name); g.setAttribute('data-ctl', R.k);
      R.opts(c).forEach(function (o) { var b = document.createElement('button'); b.type = 'button'; b.textContent = o[1]; b.setAttribute('data-v', o[0]); b.setAttribute('aria-pressed', String(c[R.k]) === String(o[0])); b.onclick = function () { setCtl(R.k, o[0]); }; g.appendChild(b); });
      box.appendChild(h); box.appendChild(g);
    });
    $('caseLine').textContent = caseLong();
    var sel = $('gotoSelect'), was = sel.value; sel.innerHTML = '';
    Views.GROUPS.forEach(function (gr) { var l = Views.list().filter(function (v) { return v.group === gr.id; }); if (!l.length) return; var og = document.createElement('optgroup'); og.label = gr.name; l.forEach(function (v) { var o = document.createElement('option'); o.value = v.id; o.textContent = v.name; og.appendChild(o); }); sel.appendChild(og); });
    if (was && Views.list().some(function (v) { return v.id === was; })) sel.value = was;
    document.querySelectorAll('[data-sweep]').forEach(function (b) { b.hidden = !SWEEPS[b.getAttribute('data-sweep')].when(c); });
  }
  function firstView() { var l = Views.list(), c = Ob.getCase(); return c.stage === 't2' ? 'heart' : c.stage === 'np' ? 'tv-sag' : l.some(function (v) { return v.id === 'crl'; }) ? 'crl' : 'tv-sag'; }
  function setCtl(k, v) {
    var o = {}, was = Ob.getCase(); o[k] = v;
    if (k === 'stage') { o.finding = 'normal'; o.free = 'none'; o.fhr = 'normal'; o.ga = v === 't2' ? 20 : 8; o.bladder = v === 't2' ? 'half' : 'empty'; }
    if (k === 'finding') { if (v === 'ruptured') o.free = 'large'; else if (was.finding === 'ruptured') o.free = 'none'; if (v === 'sac') o.ga = 5; if ((v === 'eplcrl' || v === 'eplmsd') && was.ga < 8) o.ga = 8; }
    cancelAnim(); caption(''); Ob.setCase(o); afterCase();
    if (k === 'stage' && was.stage !== v) goToView(firstView(), 500);
  }
  app.setCtl = setCtl;
  /* a case can take away the window the probe is in (the pregnant abdomen has only one) */
  function fixWindow() { var now = TEE.TorsoUI.windowsNow(); if (now.indexOf(app.win) < 0) { app.win = now[0]; app.imgDepth = TTE.WINDOWS[app.win].depth; if (phone.session) phoneSendWin(); } windowButtons(); }
  function afterCase() { fixWindow(); renderCase(); if (app.frozen) unfreeze(); changed(); }
  $('btnCaseReset').onclick = function () { var c = Ob.getCase(); Ob.setCase({ finding: 'normal', version: 'ante', free: 'none', fhr: 'normal', lie: 'cephalic', placenta: 'posterior', fluid: 'normal', bladder: c.stage === 't2' ? 'half' : 'empty' }); afterCase(); };

  /* ================= nearest standard view ================= */
  function updateNearest() {
    var res = Views.nearest(app.win, app.state), v = res.view, name, teach, stars = '';
    if (v) { name = v.name; teach = v.teach; stars = starStr(res.quality); }
    else { name = 'No standard view'; teach = res.closest ? 'Closest: ' + res.closest.name + ' — ' + res.closest.how : ''; }
    $('nearName').textContent = name;
    $('nearStars').textContent = stars;
    $('nearTeach').textContent = teach;
    $('scrNearest').innerHTML = v ? '<span class="nv">≈ ' + esc(v.short) + ' ' + stars + '</span>' : '<span class="nv none">no standard view</span>';
    if (v && app.mode === 'explore') Profile.update(function (d) { d.explored[v.id] = true; });
    if (app.mode === 'explore') setFb(v);
  }
  /* what is actually in THIS image, measured on the settled raster and never assumed from the case */
  var SKIP = { SHADOW: 1, SKIN: 1, FAT: 1, SOFT: 1, MUSCLE: 1, BOWEL: 1, GAS: 1 };
  function imageReadout() {
    var r = last.settled || last.raster; if (!r) return;
    var ar = Echo.areas(r), tot = 0, k, parts = [];
    for (k in ar) tot += ar[k];
    Echo.LABELLED.filter(function (s) { return !SKIP[s] && (ar[s] || 0) > 0.15 && TEE.Anatomy.NAMES[s]; }).sort(function (a, b) { return ar[b] - ar[a]; }).slice(0, 5).forEach(function (s) { parts.push(TEE.Anatomy.NAMES[s] + ' ' + ar[s].toFixed(1) + ' cm²'); });
    parts.push(Math.round(100 * (tot ? (ar.SHADOW || 0) / tot : 0)) + ' % in shadow');
    $('imgLine').innerHTML = '<b>In this image:</b> ' + esc(parts.join(' · '));
  }

  $('btnGoto').onclick = function () { goToView($('gotoSelect').value, 1500); };

  /* guided moves — driven through the normal path, so the drawings, the readouts and the
     nearest-view card follow them exactly as they follow a hand */
  function caption(t) { $('sweepCaption').textContent = t; }
  function chain(ids, intro, outro, gap) {
    caption(intro);
    (function next(i) {
      if (i >= ids.length) { caption(outro); return; }
      goToView(ids[i], i ? (gap || 2200) : 900, function () { setTimeout(function () { next(i + 1); }, 550); });
    })(0);
  }
  function has(id) { return Views.applicable(Views.BY[id]); }
  function pan(id, d, ms, intro, outro) { caption(intro); goToView(id, 800, function () { var s0 = Object.assign({}, app.state), a = {}, b = {}; for (var k in d) { a[k] = (s0[k] || 0) - d[k]; b[k] = (s0[k] || 0) + d[k]; } animateTo(a, ms / 3, function () { caption(intro); animateTo(b, ms, function () { caption(outro); }); }); caption(intro); }); }
  var EARLY = function (c) { return c.stage !== 't2'; }, LATE = function (c) { return c.stage === 't2'; };
  var SWEEPS = {
    ta: { when: EARLY, run: function () { chain(['ut-sag', 'ut-trans', 'ruq'], 'Through the abdomen: the uterus in two planes behind a full bladder, then the right flank…', 'That is the transabdominal part. The bladder is still full.'); } },
    tv: { when: EARLY, run: function () { chain(['tv-sag', 'tv-cor', 'ov-r', 'ov-l'], 'Transvaginal: the uterus in two planes, then each ovary…', 'That is the transvaginal part.'); } },
    sac: { when: function (c) { return c.stage === 't1' && has('iup'); }, run: function () { pan('iup', { fan: 16 }, 6000, 'Sweeping through the uterus from side to side…', 'Every sac deserves the whole sweep: a second one, or a bleed beside it, is easy to miss in a single plane.'); } },
    adnexa: { when: function (c) { return EARLY(c); }, run: function () { caption('From the uterus out to the right adnexa…'); goToView('tv-cor', 800, function () { goToView('ov-r', 5200, function () { caption('The right ovary. Look between it and the uterus.'); }); }); } },
    six: { when: LATE, run: function () { chain(['os', 'heart', 'pocket', 'plac', 'bpd', 'femur'], 'The limited obstetric examination: presentation, cardiac activity, number and fluid, placenta, then dating…', 'That is the limited obstetric examination.'); } },
    spine: { when: LATE, run: function () { chain(['bpd', 'heart', 'ac', 'femur'], 'Along the fetus: head, heart, abdomen, femur…', 'Head, heart, abdomen and femur, in the order the probe meets them.'); } }
  };
  document.querySelectorAll('[data-sweep]').forEach(function (b) { b.onclick = function () { var f = SWEEPS[b.getAttribute('data-sweep')]; if (f) f.run(); }; });

  /* ================= freeze anywhere ================= */
  app.keyFreeze = function () { toggleFreeze(); };
  function toggleFreeze() { if (app.frozen) unfreeze(); else freeze(); }
  function samePose(a, b) {
    return Math.abs(a.tip[0] - b.tip[0]) + Math.abs(a.tip[1] - b.tip[1]) + Math.abs(a.tip[2] - b.tip[2]) < 1e-6 &&
      Math.abs(a.n[0] - b.n[0]) + Math.abs(a.n[1] - b.n[1]) + Math.abs(a.n[2] - b.n[2]) +
      Math.abs(a.L[0] - b.L[0]) + Math.abs(a.L[1] - b.L[1]) + Math.abs(a.L[2] - b.L[2]) < 1e-9;
  }
  var frozenId = 0;                                  // which frozen picture a caliper belongs to (js/modes.js)
  function freeze() {
    if (!last.raster) return;
    cancelAnim(); cancelHD();
    var pose = TTE.pose(app.win, app.state), D = app.imgDepth, px1 = settledPx(D), r, cv;
    if (!pose) return;
    if (last.raster.px <= px1 + 1e-9 && last.raster.D === D && last.pose && samePose(last.pose, pose)) {
      r = last.raster; cv = document.createElement('canvas'); cv.width = off.width; cv.height = off.height; cv.getContext('2d').drawImage(off, 0, 0);
    } else {
      r = Echo.raster(pose, D, px1, { bins: 161, step: 1 });
      cv = document.createElement('canvas'); paint(cv, cv.getContext('2d'), r);
    }
    app.frozen = { id: ++frozenId, raster: r, canvas: cv, pose: pose, position: TTE.position(), state: Object.assign({}, app.state), depth: D, win: app.win, mode: app.mode };
    app.locked = true;
    $('freezeTag').hidden = false;
    $('btnFreezeAny').textContent = 'Unfreeze'; $('btnFreezeAny').setAttribute('aria-pressed', 'true');
    drawScreen();
  }
  function unfreeze() {
    app.frozen = null; app.locked = false;
    $('freezeTag').hidden = true;
    $('btnFreezeAny').textContent = 'Freeze'; $('btnFreezeAny').setAttribute('aria-pressed', 'false');
    requestRender(true);
  }
  app.freeze = freeze; app.unfreeze = unfreeze;

  /* ================= save image =================
     Exports the picture on the screen — frozen or live — as a PNG with the screen captions
     burned in and a credit line. PNG because it is lossless: no compression artefacts in the
     speckle or in a thin rim of hydronephrosis, which is the whole point of the picture. */
  function saveImage() {
    var r = app.frozen ? app.frozen.raster : last.raster; if (!r) return;
    var W = 1200, Hh = 900, top = 34, bot = 30, S = 2;
    var cv = document.createElement('canvas'); cv.width = W * S; cv.height = (Hh + top + bot) * S;
    var ctx = cv.getContext('2d'); ctx.setTransform(S, 0, 0, S, 0, 0);
    ctx.fillStyle = '#050607'; ctx.fillRect(0, 0, W, Hh + top + bot);
    ctx.save(); ctx.translate(0, top);
    var keep = geo;
    drawSector(ctx, app.frozen ? app.frozen.canvas : off, r, W, Hh);
    geo = keep;                                                    // keep the screen's placement
    ctx.restore();
    var mono = '600 15px ui-monospace, Menlo, monospace';
    ctx.font = mono; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f2ae2e'; ctx.textAlign = 'left'; ctx.fillText($('scrPos').textContent, 14, 12);
    ctx.fillStyle = '#9aa3ad'; ctx.font = '13px ui-monospace, Menlo, monospace'; ctx.fillText($('scrCase').textContent, 14, 26);
    ctx.textAlign = 'right'; ctx.fillStyle = '#e6e8eb'; ctx.font = mono; ctx.fillText($('scrConv').textContent, W - 14, 12);
    ctx.font = '13px ui-monospace, Menlo, monospace'; ctx.fillStyle = '#9aa3ad';
    ctx.fillText('depth ' + $('scrImgDepth').textContent + (app.frozen ? ' · frozen' : ''), W - 14, 26);
    var y = Hh + top + bot / 2, near = $('scrNearest').textContent.trim();
    ctx.textAlign = 'left'; ctx.fillStyle = '#9fe3ff'; ctx.fillText(near, 14, y);
    ctx.textAlign = 'right'; ctx.fillStyle = '#6f7780'; ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('ObGyn POCUS Simulator · teaching model, not a diagnostic image · © 2026 Yuriy Bronshteyn, MD', W - 14, y);
    var stamp = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var name = 'obgyn-sim-' + app.mode + '-' + app.win + '-' + stamp.getFullYear() + pad(stamp.getMonth() + 1) + pad(stamp.getDate()) +
      '-' + pad(stamp.getHours()) + pad(stamp.getMinutes()) + pad(stamp.getSeconds()) + '.png';
    app.lastSaved = name;                                          // for the browser test
    cv.toBlob(function (blob) {
      if (!blob) return;
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    }, 'image/png');
  }
  app.saveImage = saveImage;

  /* ================= feedback ================= */
  var fbTarget = null, lastResult = '';
  function setFb(v) { fbTarget = v; $('fbView').textContent = v ? v.short : 'this image'; }
  function describe(st) {
    var W = TTE.WINDOWS[app.win], bits = [placeWords(st)];
    bits.push('rotated ' + Math.round(st.rot) + '°');
    bits.push(Math.abs(st.fan) < 3 ? 'no fan' : 'fanned ' + Math.round(st.fan) + '°');
    bits.push(Math.abs(st.rock) < 3 ? 'no rock' : 'rocked ' + Math.round(st.rock) + '°');
    if (W.press) bits.push('pressed ' + Math.round(st.press || 0) + ' mm');
    return bits.join(', ');
  }
  $('btnFb').onclick = function () {
    var f = $('fbForm'), open = f.hidden; f.hidden = !open; this.setAttribute('aria-expanded', open);
    if (open) { $('fbStatus').hidden = true; $('btnFbCopy').hidden = true; $('fbText').focus(); }
  };
  function fbPayload() {
    return { viewId: fbTarget ? fbTarget.id : 'free-explore', viewName: fbTarget ? fbTarget.name : 'Free explore', mode: app.mode,
      probeState: TTE.position() + ', ' + WIN_LABEL[app.win] + ', ' + describe(app.state) + ', image depth ' + app.imgDepth + ' mm, ' +
        TTE.convention() + ' orientation, ' + (flipped() ? 'probe at the bottom, ' : '') + 'case: ' + caseLong(),
      result: lastResult, profile: Profile.isGuest() ? 'guest' : 'signed-in', comment: $('fbText').value.trim() };
  }
  $('fbForm').onsubmit = function (e) {
    e.preventDefault();
    var p = fbPayload(), st = $('fbStatus');
    if (!p.comment) { st.textContent = 'Write something first.'; st.hidden = false; return; }
    $('btnFbSend').disabled = true; st.textContent = 'Sending…'; st.hidden = false;
    Feedback.submit(p).then(function () {
      st.textContent = 'Thank you — sent to the author.'; $('fbText').value = '';
      setTimeout(function () { $('fbForm').hidden = true; $('btnFb').setAttribute('aria-expanded', false); }, 1800);
    }, function (err) {
      st.textContent = err.message + ' You can copy the comment instead.'; $('btnFbCopy').hidden = false;
    }).then(function () { $('btnFbSend').disabled = false; });
  };
  $('btnFbCopy').onclick = function () {
    Feedback.copy(Feedback.asText(fbPayload())).then(
      function () { $('fbStatus').textContent = 'Copied to the clipboard with the view reference.'; },
      function () { $('fbStatus').textContent = 'Copy failed — select the text and copy it manually.'; });
  };

  /* ================= user / progress ================= */
  function userChip() {
    var b = $('btnUser'), d = Profile.data();
    $('userLabel').textContent = Profile.isGuest() ? 'Guest · sign in' : Profile.id();
    b.classList.toggle('signed', !Profile.isGuest());
    var seen = Views.LIST.filter(function (v) { return d.explored[v.id]; }).length;
    b.title = 'Seen ' + seen + ' of ' + Views.LIST.length + ' standard views';
  }
  function openModal(id) { var m = $(id); m.hidden = false; var f = m.querySelector('input, button'); if (f) f.focus(); }
  function closeModals() { document.querySelectorAll('.modal').forEach(function (m) { m.hidden = true; }); }
  document.querySelectorAll('.modal').forEach(function (m) {
    m.addEventListener('click', function (e) { if (e.target === m || e.target.hasAttribute('data-close')) closeModals(); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModals(); });
  $('btnHelp').onclick = function () { openModal('helpModal'); };
  $('btnUser').onclick = function () { renderUser(); openModal('userModal'); };
  function renderUser() {
    $('eraseConfirm').hidden = true;
    $('signinMsg').textContent = Profile.isGuest() ? 'You are working as a guest.' : 'Signed in as ' + Profile.id() + '.';
    var list = Profile.list(), h = '';
    if (list.length) h = '<span class="small muted">Profiles on this device:</span> ' + list.map(function (p) { return '<button data-p="' + esc(p) + '" class="' + (p === Profile.id() ? 'on' : '') + '">' + esc(p) + '</button>'; }).join('');
    $('profileList').innerHTML = h;
    $('profileList').querySelectorAll('button').forEach(function (b) { b.onclick = function () { Profile.signIn(b.getAttribute('data-p')); renderUser(); userChip(); }; });
    var d = Profile.data(), rows = Views.LIST.map(function (v) {
      var a = d.acquire[v.id], acq = a && a.tries ? (a.best ? starStr(a.best) + ' · ' : 'not yet · ') + a.tries + (a.tries === 1 ? ' try' : ' tries') : '—';
      return '<tr><td>' + esc(v.name) + '</td><td>' + (d.explored[v.id] ? '✓ seen' : '—') + '</td><td>' + esc(acq) + '</td></tr>';
    }).join(''), m = d.measure || {}, KD = TEE.Coach.KINDS, RK = TEE.Reading.KINDS, rs = d.rounds || [], idn = d.identify || {};
    var mrows = Object.keys(KD).map(function (k) { var o = m[k]; return '<tr><td>' + esc(KD[k].name) + '</td><td colspan="2">' + (o && o.n ? o.passed + ' of ' + o.n + ' accepted · last error ' + (o.last >= 0 ? '+' : '−') + Math.abs(o.last).toFixed(0) + ' %' : '—') + '</td></tr>'; }).join('');
    var rrows = Object.keys(RK).map(function (k) { var o = idn['read:' + k]; return '<tr><td>' + esc(RK[k].title) + '</td><td colspan="2">' + (o && o.seen ? o.correct + ' of ' + o.seen + ' right' : '—') + '</td></tr>'; }).join('');
    $('progressTable').innerHTML = '<table><thead><tr><th>Standard view</th><th>Explored</th><th>Acquire</th></tr></thead><tbody>' + rows + '</tbody><thead><tr><th colspan="3">Measure</th></tr></thead><tbody>' + mrows + '</tbody>' +
      '<thead><tr><th colspan="3">Read' + (rs.length ? ' — ' + rs.length + (rs.length === 1 ? ' round' : ' rounds') + ', last ' + rs[rs.length - 1].score + ' of 10' : '') + '</th></tr></thead><tbody>' + rrows + '</tbody></table>';
    $('btnErase').disabled = false;
  }
  $('signinForm').onsubmit = function (e) {
    e.preventDefault();
    var v = $('emailInput').value;
    if (!Profile.valid(v)) { $('signinMsg').textContent = 'That does not look like an email address.'; return; }
    Profile.signIn(v); $('emailInput').value = ''; renderUser(); userChip();
  };
  $('btnSignOut').onclick = function () { Profile.signOut(); renderUser(); userChip(); };
  $('btnExport').onclick = function () {
    var blob = new Blob([Profile.exportJSON()], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'obgyn-simulator-progress-' + Profile.id().replace(/[^a-z0-9]+/gi, '_') + '.json';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  $('btnErase').onclick = function () { $('eraseWho').textContent = Profile.isGuest() ? 'the guest profile' : Profile.id(); $('eraseConfirm').hidden = false; };
  $('btnEraseNo').onclick = function () { $('eraseConfirm').hidden = true; };
  $('btnEraseYes').onclick = function () { Profile.erase(); renderUser(); userChip(); };

  /* ================= phone as probe (renal v0.4, ported unchanged from FAST v0.8) ========
     The phone streams {t:'p', rot, fan, rock, du, dv, press, m} (js/probepage.js). Angles are
     RELATIVE to the phone's zeroed grip and land on top of a flat-aligned base, so "phone
     lying flat" = the probe lying flat on the skin at that window. Slide arrives as mm
     increments. Scoring is untouched: frames go through the same TTE.clampState + app.set
     path as the keyboard, and are dropped while the image is frozen (app.locked). */
  var phone = { session: null, base: null, unseen: true };
  /* Flat-aligned start (FAST's rule, unchanged): a phone lying flat is the probe lying flat on its surface, indicator where the
     phone's amber edge points. On a window that faces forward, or looks toward the head (transvaginal), that is the patient's
     left; on the right flank it is the patient's front. From there one quarter turn gives the long axis. */
  function phoneRebase(snap) {
    var st = app.state, W = TTE.WINDOWS[app.win];
    var p0 = TTE.pose(app.win, { u: st.u, v: st.v, rot: 0, fan: 0, rock: 0, press: st.press || 0 });
    var rotFlat = 0;
    if (p0) {
      var flank = !!(W.side && W.side !== 'front');
      var X = flank ? [0, W.side === 'left' ? -1 : 1, 0] : [1, 0, 0], n = p0.n;
      var raw = V.sub(X, V.mul(n, V.dot(X, n)));          // the reference, projected onto the skin
      if (Math.hypot(raw[0], raw[1], raw[2]) > 0.15) {
        var T = V.norm(raw);
        rotFlat = Math.atan2(V.dot(V.cross(p0.i, T), n), V.dot(p0.i, T)) / V.DEG;
      }
    }
    phone.base = { rot: rotFlat, fan: 0, rock: 0 };
    if (snap !== false) app.set({ rot: rotFlat, fan: 0, rock: 0 }, true);
  }
  app.phoneRebase = phoneRebase;                            // exposed for the browser tests
  function phoneLinked() { return !!(phone.session && (phone.session.state === 'direct' || phone.session.state === 'relay')); }
  /* WHILE THE PHONE IS LINKED, THE MOUSE DOES NOT DRIVE THE PROBE (Yuriy, 28 Sep 2026: "they
     seem to compete with each other"). Every phone frame sets rot, fan and rock absolutely, so a
     drag on the tilt pad or the footprint was overwritten a few milliseconds later and the two
     inputs fought. The drawings ask this before starting a drag; window clicks still work,
     because switching window is not moving the probe (it re-zeroes the phone). The keyboard is
     left alone: a hand holding a phone is not on the arrow keys, and locking it would hide a
     shortcut a learner might reach for on purpose. */
  app.pointerLocked = function () { return !!app.locked || phoneLinked(); };
  function phoneDriveUI(linked) {
    document.body.classList.toggle('phone-drives', linked);
    var n = $('phoneDriveNote'); if (n) n.hidden = !linked;
    var n2 = $('phoneDriveNote2'); if (n2) n2.hidden = !linked;
  }
  function phoneSendWin() {
    if (!phone.session) return;
    phoneRebase();
    phone.session.send({ t: 'win', name: WIN_LABEL[app.win] || 'Probe', press: !!TTE.WINDOWS[app.win].press });
  }
  function phoneStatusText(s, d) {
    var map = {
      connecting: 'Reaching a pairing server…', waiting: 'Waiting for the phone… enter the code there.',
      relay: 'Linked (via relay).', direct: 'Linked (direct).',
      failed: d || 'No pairing server reachable — check the internet connection.', closed: 'Stopped.'
    };
    $('phoneStatus').textContent = map[s] || s;
    var linked = s === 'direct' || s === 'relay';
    $('phonePairing').hidden = linked;
    $('phoneLinked').hidden = !linked;
    $('phoneKind').textContent = s === 'direct' ? ' · direct' : s === 'relay' ? ' · via relay' : '';
    $('btnPhone').classList.toggle('phone-on', linked);
    phoneDriveUI(linked);
  }
  function phoneStart() {
    if (phone.session && phone.session.state !== 'failed' && phone.session.state !== 'closed') return;
    var brokers;
    try { var m = location.search.match(/[?&]relay=([^&]+)/); if (m) brokers = [decodeURIComponent(m[1])]; } catch (e) { }
    phone.unseen = true;                                   // a fresh session snaps flat once, on first link
    var s = phone.session = TEE.Link.host({ brokers: brokers });
    $('phoneCode').textContent = s.code;
    var isHttp = /^https?:$/.test(location.protocol);
    $('phoneWhere').innerHTML = isHttp
      ? 'On the phone, scan the code or open <b>' + esc(location.host) + '/probe.html</b> and enter:'
      : 'This offline copy can still pair: on the phone, open the <b>online simulator</b>, add <b>/probe.html</b>, and enter:';
    var qc = $('phoneQR');
    if (isHttp && TEE.QR) {
      var url = new URL('probe.html#' + s.code, location.href).toString();
      TEE.QR.draw(qc, url, 4); qc.hidden = false;
    } else qc.hidden = true;
    s.onstatus = function (st, d) {
      phoneStatusText(st, d);
      // the flat snap goes out on the FIRST link only: the relay→direct upgrade a few
      // seconds later fires this status again, and re-sending 'win' then made the phone
      // silently re-zero at whatever attitude it had drifted to (POCUS v0.20 fix).
      if (st === 'relay' || st === 'direct') { if (phone.unseen) { phone.unseen = false; phoneSendWin(); } }
    };
    s.onmessage = function (m) {
      if (m.t === 'z') { phoneRebase(); return; }
      if (m.t !== 'p' || app.locked) return;
      if (!phone.base) phoneRebase();
      var st = app.state, o = {};
      if (m.m) {                                            // motion sensor present
        o.rot = wrap180(phone.base.rot + m.rot);
        o.fan = phone.base.fan + m.fan;
        o.rock = phone.base.rock + m.rock;
      }
      if (m.du) o.u = st.u + m.du;
      if (m.dv) o.v = st.v + m.dv;
      if (m.press != null && TTE.WINDOWS[app.win].press) o.press = m.press * TTE.WINDOWS[app.win].press[1];
      app.set(o, true);
    };
    phoneStatusText(s.state);
  }
  $('btnPhone').onclick = function () {
    openModal('phoneModal');
    if (!TEE.Link) return;
    if (phoneLinked()) phoneStatusText(phone.session.state);
    else phoneStart();
  };
  $('btnPhoneUnlink').onclick = function () {
    if (phone.session) { phone.session.close(); phone.session = null; }
    phoneStatusText('closed');
    $('phonePairing').hidden = false; $('phoneLinked').hidden = true;
    closeModals();
  };

  /* ================= hooks for the Acquire and Measure modes (js/modes.js) =================
     modes.js owns those two panels; everything it needs from this file comes through here, so it
     drives the probe, the case and the picture by the same paths a hand does. */
  app.hooks = {
    redraw: function () { drawScreen(); }, render: requestRender, animateTo: animateTo, goToView: goToView,
    geo: function () { return geo; }, last: function () { return last; },
    applyCase: function (c) { Ob.setCase(c); afterCase(); }, needBladder: needBladder, starStr: starStr,
    afterCase: afterCase, updateNearest: updateNearest, settleSoon: function () { app.settleSoon(); },
    setFeedbackView: function (v) { setFb(v); }, setResult: function (t) { lastResult = t || ''; },
    caseLong: caseLong, windowButtons: windowButtons, cancelAnim: cancelAnim, setLabels: function (on) { setLabels(on); drawScreen(); }
  };

  /* ================= theme ================= */
  $('btnTheme').onclick = function () {
    var cur = document.documentElement.getAttribute('data-theme');
    var dark = cur ? cur === 'dark' : G.matchMedia('(prefers-color-scheme: dark)').matches;
    var next = dark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('obsim.theme', next); } catch (e) { /* ignore */ }
  };

  /* ================= boot ================= */
  TEE.TorsoUI.keys(app);
  if (G.ResizeObserver) new ResizeObserver(function () { drawScreen(); }).observe($('screen'));
  else G.addEventListener('resize', function () { drawScreen(); });
  document.querySelectorAll('#tvSeg button').forEach(function (b) { b.onclick = function () { app.setTvDown(b.getAttribute('data-tv') === 'bottom'); }; });
  try { app.setTvDown(localStorage.getItem('obsim.tvdown') === '1', true); } catch (e) { /* ignore */ }
  try { var conv = localStorage.getItem('obsim.convention'); if (conv) TTE.setConvention(conv); } catch (e) { /* ignore */ }
  document.querySelectorAll('#convSeg button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-conv') === TTE.convention()); });
  userChip();
  TTE.setPosition('supine');
  setLabels(true);
  Ob.setCase({ stage: 't1', ga: 8, finding: 'normal', bladder: 'empty' });
  renderCase();
  windowButtons();
  // start on a live intrauterine pregnancy: the picture this app is about
  (function () { var c = Views.canon('crl'); app.states.tv = TTE.clampState('tv', c.state); app.imgDepth = Views.depthOf(Views.BY.crl); })();
  requestRender(true);
  app.settleSoon();                                // names the nearest view on the first frame
})(typeof window !== 'undefined' ? window : globalThis);
