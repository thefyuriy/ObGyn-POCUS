/* © 2026 Yuriy Bronshteyn. All rights reserved. */
/* modes.js — the Acquire, Measure and Read panels. The words and the arithmetic are coach.js and reading.js, the score is views.js.

   Calipers live in the frozen picture's own millimetres (the image plane at true scale), so a measurement never depends on the
   picture's resolution or the window size. Leaving a mode puts the learner's own Explore case back. */
(function (G) {
  'use strict';
  if (!G.document) return;
  var TEE = G.TEE, app = G.ObApp, Ob = TEE.Ob, Views = TEE.Views, TTE = TEE.TTE, C = TEE.Coach, RD = TEE.Reading, Cine = TEE.Cine, Profile = TEE.Profile, H = app.hooks, starStr = H.starStr;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function rnd(x, d) { var m = Math.pow(10, d || 0); return Math.round(x * m) / m; }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  function box(el, title, lines, cls) { el.hidden = false; el.className = 'result-box ' + (cls || ''); el.innerHTML = '<div class="rh">' + esc(title) + '</div>' + lines.filter(Boolean).map(function (l) { return '<p class="rp">' + esc(l) + '</p>'; }).join(''); }
  function segBtns(host, items, on, fn) { host.innerHTML = ''; items.forEach(function (o) { var b = document.createElement('button'); b.type = 'button'; b.textContent = o[1]; b.setAttribute('data-v', o[0]); b.setAttribute('aria-pressed', o[0] === on); b.onclick = function () { fn(o[0]); }; host.appendChild(b); }); }
  var echoCv = $('echo'), saved = null, MODES = ['explore', 'acquire', 'measure', 'read'], STAGES = [['np', 'Not pregnant'], ['t1', 'First trimester'], ['t2', 'Second or third']];
  function merge(o) { var d = { stage: 't1', ga: 8, finding: 'normal', version: 'ante', bladder: 'empty', lie: 'cephalic', placenta: 'posterior', fluid: 'normal', fhr: 'normal', free: 'none' }; for (var k in o) d[k] = o[k]; return d; }

  /* ================= mode switching ================= */
  function setMode(m) {
    if (MODES.indexOf(m) < 0 || m === app.mode) return;
    if (app.frozen) app.unfreeze();
    H.cancelAnim(); Cine.setMmode(false);
    var from = app.mode;
    if (from === 'explore') saved = { c: Ob.getCase(), win: app.win, states: JSON.parse(JSON.stringify(app.states)), depth: app.imgDepth };
    if (from === 'read') leaveRead();
    if (from === 'measure') { app.hideCase = false; cal.active = -1; cursor(); }
    app.mode = m;
    MODES.forEach(function (k) { $(k + 'Body').hidden = k !== m; document.body.classList.toggle('mode-' + k, k === m); });
    document.querySelectorAll('#modeTabs button').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-mode') === m); });
    if (m === 'explore' && saved) { var s = saved; saved = null; app.win = s.win; app.states = s.states; app.imgDepth = s.depth; H.applyCase(s.c); H.setFeedbackView(null); H.setResult(''); H.updateNearest(); }
    if (m === 'acquire') startTarget(acq.id || Views.LIST[0].id);
    if (m === 'measure') newMeasure();
    if (m === 'read') enterRead();
  }
  app.setMode = setMode;
  document.querySelectorAll('#modeTabs button').forEach(function (b) { b.onclick = function () { setMode(b.getAttribute('data-mode')); }; });

  /* ================= ACQUIRE ================= */
  var acq = { id: 'iup', stage: 't1', hints: 0, shown: false, extra: null }, NORMAL = { np: { stage: 'np', ga: 0 }, t1: { stage: 't1', ga: 8 }, t2: { stage: 't2', ga: 24, bladder: 'half' } };
  function rec(id) { return Profile.data().acquire[id] || { best: 0, tries: 0, passes: 0 }; }
  function acqList() {
    segBtns($('acqStage'), STAGES, acq.stage, function (s) { acq.stage = s; acq.extra = null; startTarget(s === 't2' ? 'os' : 'ut-sag'); });
    var bx = $('acqList'); bx.innerHTML = '';
    Views.list().forEach(function (v) {
      var a = rec(v.id), b = document.createElement('button'); b.type = 'button'; b.className = 'tgt' + (v.id === acq.id ? ' on' : ''); b.setAttribute('data-target', v.id); b.setAttribute('aria-pressed', v.id === acq.id);
      b.innerHTML = '<span class="tn">' + esc(v.short) + '</span><span class="ts" title="' + (a.tries ? a.tries + ' tries, best ' + a.best + ' stars' : 'not tried') + '">' + (a.best ? starStr(a.best) : a.tries ? '☆☆☆' : '') + '</span>';
      b.onclick = function () { startTarget(v.id); }; bx.appendChild(b);
    });
  }
  function startTarget(id) {
    var v = Views.BY[id]; acq.id = id; acq.hints = 0; acq.shown = false; if (app.frozen) app.unfreeze(); H.cancelAnim();
    var c = merge(acq.extra || NORMAL[acq.stage]); if (v.bladder && c.stage !== 't2') c.bladder = v.bladder;
    H.applyCase(c); app.states[v.window] = TTE.clampState(v.window, TTE.WINDOWS[v.window].home); app.setWindow(v.window); app.imgDepth = Views.depthOf(v);
    $('acqName').textContent = v.name;
    var need = Views.reqs(v).map(function (r) { return Views.reqKey(r); });
    $('acqReq').textContent = 'Must be in the picture: ' + C.join(C.names(need)) + '.' + (v.bladder && acq.stage !== 't2' ? ' Bladder ' + v.bladder + '.' : '');
    $('acqHint').hidden = true; $('acqResult').hidden = true; H.setFeedbackView(v); H.setResult(''); acqList();
  }
  function acqCheck() {
    var s = Views.score(acq.id, app.state, acq.hints > 0), w = app.win === Views.BY[acq.id].window;
    if (!w) { box($('acqResult'), 'Other window', ['This view is found from the ' + TTE.WINDOWS[Views.BY[acq.id].window].name.toLowerCase() + ' window.'], 'fail'); return; }
    var t = C.acquire(acq.id, s), stars = acq.shown ? 0 : s.stars;
    if (!acq.shown) Profile.update(function (d) { var a = d.acquire[acq.id] || (d.acquire[acq.id] = { best: 0, tries: 0, passes: 0 }); a.tries++; if (s.pass) { a.passes++; a.best = Math.max(a.best, stars); } });
    box($('acqResult'), t.title + (s.pass ? ' ' + starStr(s.stars) : ''), [t.text, s.pass && acq.shown ? 'You were shown this one, so it is not counted. Reset the probe and find it yourself.' : s.pass && acq.hints ? 'A hint was used: two stars at most.' : ''], s.pass ? 'pass' : 'fail');
    H.setResult(t.title + (s.pass ? ', ' + s.stars + ' stars' : '')); acqList();
  }
  $('btnAcqCheck').onclick = acqCheck;
  $('btnAcqHint').onclick = function () { acq.hints++; $('acqHint').hidden = false; $('acqHint').textContent = 'Working it out…'; setTimeout(function () { $('acqHint').textContent = C.hint(acq.id, app.win, app.state); }, 30); };
  $('btnAcqShow').onclick = function () { acq.shown = true; $('acqResult').hidden = true; H.goToView(acq.id, 1800); };
  $('btnAcqNext').onclick = function () { var l = Views.list(), i = l.map(function (v) { return v.id; }).indexOf(acq.id), k; for (k = 1; k <= l.length; k++) if (!rec(l[(i + k) % l.length].id).best) return startTarget(l[(i + k) % l.length].id); startTarget(l[(i + 1) % l.length].id); };
  $('btnAcqCase').onclick = function () { var c = C.randomCase(acq.stage); if (acq.stage === 'np') { c.finding = 'normal'; c.version = C.pick(['ante', 'ante', 'retro']); } acq.extra = c; Ob.setCase(merge(c)); startTarget(Views.applicable(Views.BY[acq.id]) ? acq.id : Views.list()[0].id); };

  /* ================= MEASURE ================= */
  var msr = { stage: 't2', kind: 'bpd', done: false }, cal = { slots: [], active: -1, hover: null, drag: null, fid: 0 };
  app.calipersArmed = function () { return app.mode === 'measure' && !!app.frozen && cal.active >= 0; };
  function cursor() { echoCv.style.cursor = app.calipersArmed() ? 'crosshair' : Cine.state.on ? 'ew-resize' : ''; }
  function kinds() { var T = Ob.truth(); return C.kindsFor(msr.stage).filter(function (k) { return (k !== 'fhr' || T.fhr) && (k !== 'crl' || T.crl); }); }
  function newMeasure(keep) {
    if (app.frozen) app.unfreeze(); H.cancelAnim(); app.hideCase = true;
    if (!keep) H.applyCase(merge(C.randomCase(msr.stage)));
    var ks = kinds(); if (ks.indexOf(msr.kind) < 0) msr.kind = ks[0];
    if (!keep) { var w = (Views.BY[C.KINDS[msr.kind].view] || Views.BY[msr.stage === 't2' ? 'heart' : 'crl']).window; app.states[w] = TTE.clampState(w, TTE.WINDOWS[w].home); app.setWindow(w); }
    segBtns($('msrStage'), STAGES, msr.stage, function (s) { msr.stage = s; newMeasure(); });
    segBtns($('msrKind'), ks.map(function (k) { return [k, C.KINDS[k].name]; }), msr.kind, function (k) { setKind(k); });
    setKind(msr.kind);
  }
  function setKind(k) {
    msr.kind = k; msr.done = false; cal.slots = []; cal.active = -1; cal.hover = null; if (app.frozen) app.unfreeze();
    var K = C.KINDS[k]; $('msrKind').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === k); });
    $('msrHow').textContent = K.how; $('msrResult').hidden = true; Cine.setMmode(!!K.mm); H.setResult(''); H.setFeedbackView(K.view ? Views.BY[K.view] : null); slots(); cursor();
  }
  app.setMeasureKind = setKind;
  function slotVal(i) { var s = cal.slots[i]; return s && s.b ? dist(s.a, s.b) : null; }
  function values() { var K = C.KINDS[msr.kind]; return K.mm ? [Cine.beat()] : K.slots.map(function (n, i) { return slotVal(i); }); }
  function slots() {
    var K = C.KINDS[msr.kind], h = $('msrSlots'), vals = values(); h.innerHTML = '';
    K.slots.forEach(function (n, i) {
      var d = document.createElement('div'), s = document.createElement('span'), v = document.createElement('span'), b = document.createElement('button'); d.className = 'slot' + (cal.active === i ? ' on' : ''); s.className = 'sl'; s.textContent = n; v.className = 'sv'; v.textContent = vals[i] ? rnd(vals[i], K.mm ? 0 : 1) + (K.mm ? ' bpm' : ' mm') : '—';
      d.appendChild(s); d.appendChild(v);
      if (!K.mm) { b.type = 'button'; b.className = 'btn'; b.textContent = vals[i] ? 'Again' : 'Measure'; b.setAttribute('data-slot', i); b.onclick = function () { arm(i); }; d.appendChild(b); }
      h.appendChild(d);
    });
    var all = vals.every(function (v) { return v != null; }); $('btnMsrSubmit').disabled = !all || msr.done;
    $('msrEst').textContent = K.calc && all ? 'Circumference ' + rnd(K.calc(vals)) + ' mm' : '';
    $('msrStatus').textContent = K.mm ? 'Drag the amber line on the picture through the heart, then click two neighbouring beats on the strip.' : cal.active < 0 ? (all ? 'Submit, or measure again.' : 'Find the view, then press Measure.') : cal.slots[cal.active] && !cal.slots[cal.active].b ? 'Click the second point.' : cal.slots[cal.active] ? 'Drag either end to adjust, or submit.' : 'Click the first point.';
  }
  app.onBeat = function () { if (app.mode === 'measure' && C.KINDS[msr.kind].mm) slots(); };
  function arm(i) { if (!app.frozen) { app.freeze(); cal.slots = []; } cal.fid = app.frozen.id; delete cal.slots[i]; cal.active = i; cal.hover = null; msr.done = false; $('msrResult').hidden = true; slots(); cursor(); H.redraw(); }
  function toMM(e) { var g = H.geo(), rc = echoCv.getBoundingClientRect(); return [(e.clientX - rc.left - g.ax) / g.s, (e.clientY - rc.top - g.ay) / g.sy]; }
  echoCv.addEventListener('pointerdown', function (e) {
    if (!app.calipersArmed()) return; e.preventDefault(); var p = toMM(e), g = H.geo(), s = cal.slots[cal.active], tol = 14 / g.s;
    if (s && s.b) { cal.drag = dist(p, s.a) < tol ? 'a' : dist(p, s.b) < tol ? 'b' : null; if (cal.drag) { echoCv.setPointerCapture(e.pointerId); return; } cal.slots[cal.active] = { a: p }; }
    else if (s) { s.b = p; var n = C.KINDS[msr.kind].slots.length; if (cal.active + 1 < n && !cal.slots[cal.active + 1]) cal.active++; }
    else cal.slots[cal.active] = { a: p };
    cal.hover = null; slots(); H.redraw();
  });
  echoCv.addEventListener('pointermove', function (e) { if (!app.calipersArmed()) return; var s = cal.slots[cal.active]; if (cal.drag) { s[cal.drag] = toMM(e); slots(); H.redraw(); } else if (s && !s.b) { cal.hover = toMM(e); H.redraw(); } });
  ['pointerup', 'pointercancel'].forEach(function (k) { echoCv.addEventListener(k, function () { cal.drag = null; }); });
  app.overlay = function (ctx, g) {
    Cine.overlay(ctx, g); if (app.mode !== 'measure' || !app.frozen || !g || cal.fid !== app.frozen.id) return;
    function px(p) { return [g.ax + p[0] * g.s, g.ay + p[1] * g.sy]; }
    cal.slots.forEach(function (s, i) {
      if (!s) return; var a = px(s.a), b = s.b ? px(s.b) : i === cal.active && cal.hover ? px(cal.hover) : null, col = i === cal.active ? '#f2ae2e' : '#7ee2ff'; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.6;
      [a, b].forEach(function (q) { if (!q) return; ctx.beginPath(); ctx.moveTo(q[0] - 7, q[1]); ctx.lineTo(q[0] + 7, q[1]); ctx.moveTo(q[0], q[1] - 7); ctx.lineTo(q[0], q[1] + 7); ctx.stroke(); });
      if (b) { ctx.save(); ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.restore(); var t = rnd(dist(s.a, s.b || cal.hover), 1) + ' mm'; ctx.font = '600 12px ui-monospace, Menlo, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(t, b[0] + 10, b[1] - 10); ctx.fillText(t, b[0] + 10, b[1] - 10); }
    });
  };
  var unf = app.unfreeze; app.unfreeze = function () { unf(); };
  $('btnMsrSubmit').onclick = function () {
    var K = C.KINDS[msr.kind], v = values(), fz = app.frozen, j = C.judge(msr.kind, v, K.mm ? null : fz ? fz.state : app.state, fz ? fz.win : app.win), u = K.unit, fx = u === 'mm' && j.truth < 100 ? 1 : 0;
    msr.done = true; Profile.update(function (d) { d.measure = d.measure || {}; var m = d.measure[msr.kind] || (d.measure[msr.kind] = { n: 0, passed: 0, last: null }); m.n++; if (j.ok) m.passed++; m.last = j.err; });
    box($('msrResult'), j.ok ? 'Accepted' : 'Not accepted', ['You measured ' + rnd(j.value, fx) + ' ' + u + '. The model holds ' + rnd(j.truth, fx) + ' ' + u + ' (' + (j.err >= 0 ? '+' : '−') + Math.abs(j.err).toFixed(0) + ' %).'].concat(j.lines), j.ok ? 'pass' : 'fail');
    H.setResult(K.name + ' ' + rnd(j.value, 1) + ' against ' + rnd(j.truth, 1)); slots();
  };
  $('btnMsrNew').onclick = function () { newMeasure(); };
  $('btnMsrGo').onclick = function () { var K = C.KINDS[msr.kind], id = K.view || (msr.stage === 't2' ? 'heart' : 'crl'); cal.slots = []; cal.active = -1; slots(); cursor(); H.goToView(id, 1500, function () { if (K.mm) setTimeout(function () { Cine.setMmode(true); }, 400); }); };

  /* ================= READ ================= */
  var rd = { list: [], i: 0, item: null, ans: [], token: 0, labels: true };
  function enterRead() { rd.labels = app.labels; H.setLabels(false); app.blank = true; H.redraw(); $('readStart').hidden = false; $('readRun').hidden = true; $('readDone').hidden = true; hist(); }
  function leaveRead() { rd.token++; app.locked = false; app.blank = false; app.hideCase = false; H.setLabels(rd.labels); }
  function hist() { var r = Profile.data().rounds || []; $('readHist').textContent = r.length ? 'Your last rounds: ' + r.slice(-5).map(function (x) { return x.score + ' of 10'; }).join(', ') + '.' : ''; }
  function startRound() { rd.list = RD.plan(); rd.i = 0; rd.ans = []; $('readStart').hidden = true; $('readDone').hidden = true; $('readRun').hidden = false; nextItem(); }
  $('btnReadStart').onclick = startRound;
  function nextItem() {
    var my = ++rd.token, kind = rd.list[rd.i], n = 0; rd.item = null; app.blank = true; app.locked = true; app.hideCase = true; Cine.stop(); H.redraw();
    $('rdProg').textContent = 'Image ' + (rd.i + 1) + ' of ' + rd.list.length + (rd.ans.length ? ' · ' + rd.ans.filter(function (a) { return a.ok; }).length + ' right so far' : ''); $('rdTitle').textContent = RD.KINDS[kind].title; $('rdAsk').textContent = ''; $('rdAnswers').innerHTML = ''; $('rdResult').hidden = true; $('btnRdNext').hidden = true; $('rdWait').hidden = false; H.setLabels(false); H.setFeedbackView(null);
    (function attempt() { if (my !== rd.token) return; var it = RD.make(kind); if (!it && ++n < 25) return setTimeout(attempt, 10); if (!it) { rd.i++; return rd.i < rd.list.length ? nextItem() : finish(); } show(it); })();
  }
  app.readShow = show;                                     // the browser test uses it
  function show(it) {
    rd.item = it; app.locked = false; app.win = it.window; app.states[it.window] = TTE.clampState(it.window, it.state); app.imgDepth = it.depth; H.applyCase(it.cs); app.locked = true; app.blank = false; H.render(true);
    $('rdWait').hidden = true; $('rdAsk').textContent = it.ask;
    it.opts.forEach(function (o, i) { var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-a', o[0]); b.innerHTML = '<span class="kb">' + (i + 1) + '</span>' + esc(o[1]); b.onclick = function () { answer(o[0]); }; $('rdAnswers').appendChild(b); });
  }
  function answer(a) {
    var it = rd.item; if (!it || it.done) return; it.done = true; var j = RD.judge(it, a); rd.ans.push({ kind: it.kind, ok: j.ok, a: a, key: it.key, title: it.title });
    $('rdAnswers').querySelectorAll('button').forEach(function (b) { var k = b.getAttribute('data-a'); b.disabled = true; if (k === it.key) b.classList.add('right'); if (k === a) b.classList.add('mine'); });
    var lab = it.opts.filter(function (o) { return o[0] === it.key; })[0][1], extra = '';
    if (it.kind === 'os' && it.truth.os != null && it.key !== 'previa') extra = 'Distance to the internal os in this case: ' + rnd(it.truth.os / 10, 1) + ' cm.';
    if (it.kind === 'fluid') extra = 'Deepest pocket in this case: ' + rnd(it.truth.dvp.mm / 10, 1) + ' cm.';
    if (it.kind === 'early' && it.key === 'epl') extra = it.truth.crl ? 'This embryo is ' + rnd(it.truth.crl) + ' mm long.' : 'Mean sac diameter in this case: ' + rnd(it.truth.msd) + ' mm.';
    box($('rdResult'), j.ok ? 'Right' : 'The answer: ' + lab, [j.text, extra], j.ok ? 'pass' : 'fail'); H.setLabels(true); H.setResult((j.ok ? 'right' : 'wrong') + ', answered ' + a + ', key ' + it.key);
    Profile.update(function (d) { var o = d.identify['read:' + it.kind] || (d.identify['read:' + it.kind] = { seen: 0, correct: 0 }); o.seen++; if (j.ok) o.correct++; });
    $('btnRdNext').hidden = false; $('btnRdNext').textContent = rd.i + 1 < rd.list.length ? 'Next →' : 'See the round';
  }
  $('btnRdNext').onclick = function () { rd.i++; if (rd.i < rd.list.length) nextItem(); else finish(); };
  function finish() {
    var ok = rd.ans.filter(function (a) { return a.ok; }).length, h; app.blank = true; H.redraw(); $('readRun').hidden = true; $('readDone').hidden = false;
    Profile.update(function (d) { d.rounds = d.rounds || []; d.rounds.push({ when: new Date().toISOString(), score: ok, of: rd.ans.length }); });
    h = '<div class="rd-sum"><div class="rd-big">' + ok + ' of ' + rd.ans.length + '</div><table><tbody>' + rd.ans.map(function (a) { return '<tr><td>' + (a.ok ? '✓' : '✗') + '</td><td>' + esc(a.title) + '</td><td>' + esc(RD.KINDS[a.kind].opts.filter(function (o) { return o[0] === a.key; })[0][1]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    $('readDone').innerHTML = h; var b = document.createElement('button'); b.className = 'btn primary wide'; b.type = 'button'; b.textContent = 'Another round'; b.onclick = startRound; $('readDone').appendChild(b);
  }
  app.readState = rd;
  document.addEventListener('keydown', function (e) {
    var t = e.target && e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || e.metaKey || e.ctrlKey) return; if (document.querySelector('.modal:not([hidden])')) return;
    if (app.mode === 'read' && rd.item) { if (/^[1-9]$/.test(e.key)) { var o = rd.item.opts[+e.key - 1]; if (o) answer(o[0]); } else if (e.key === 'Enter' && rd.item.done && t !== 'BUTTON') $('btnRdNext').click(); }
    else if (app.mode === 'acquire' && e.key === 'Enter' && t !== 'BUTTON') acqCheck();
  });
  document.body.classList.add('mode-explore');
})(typeof window !== 'undefined' ? window : globalThis);
