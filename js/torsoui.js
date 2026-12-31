/* © 2026 Yuriy Bronshteyn. All rights reserved. */
/* torsoui.js — the probe controls on the body, for the ObGyn exam (from the FAST and Renal-GU simulators).

     TorsoUI   the torso from the front: the windows of the stage in force, the uterus, ovaries, bladder and fetus of
               the case, the probe's place and its rotation
     RingUI    the cross-section at the probe's height, for the right flank window and the pregnant abdomen
     SideUI    the body from the side, cut at the probe: the drawing that explains a transvaginal
               or a sagittal picture. It is drawn from the same model the image is computed from.

   Nothing here is a picture beside the model: every outline is found with the model's own functions.
   Torso frame: x = patient's left (drawn to the viewer's RIGHT), z = cranial (up). Exposes TEE.TorsoUI. */
(function (G) {
  'use strict';
  if (!G.document) return;                     // browser page only — skipped headless
  var TEE = G.TEE, V = TEE.V, B = TEE.Body, TTE = TEE.TTE, P = B.P, DEG = V.DEG;
  var NS = 'http://www.w3.org/2000/svg';
  var WIN_LABEL = { ruq: 'Right flank', pelvis: 'Suprapubic', abdomen: 'Pregnant abdomen', tv: 'Transvaginal' };
  var WIN_SHORT = { ruq: 'RUQ', pelvis: 'Pelvis', abdomen: 'Abdomen', tv: 'TV' };
  function zOf(w, st) { var q = skin(w, st.u, st.v); return q ? q.p[2] : st.v; }                 // height on the body (a transvaginal probe's v is its depth of insertion)
  function vOf(w, z) { return TTE.WINDOWS[w].cavity ? z + 407 : z; }
  function windowsNow() { return TEE.Ob.getCase().stage === 't2' ? ['abdomen'] : ['pelvis', 'ruq', 'tv']; }
  var POS_LABEL = { supine: 'Supine', trend: 'Trendelenburg' };

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function pts(list) { return list.map(function (p) { return p[0].toFixed(1) + ',' + (-p[1]).toFixed(1); }).join(' '); }
  function wrap180(a) { return ((a + 180) % 360 + 360) % 360 - 180; }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }

  /* WHERE THE INDICATOR POINTS, IN WORDS — ONE function, used by the front view, the
     cross-section and the readout, so the three can never say different things about the same
     probe. v0.7 shipped a front view that disagreed with the model; this is the other half of
     that fix (the first half was refusing to draw an angle the projection does not have).
     `i` is a unit vector in the body frame: +X patient's left, +Y anterior, +Z cranial. Name
     the dominant axis, and the second one when it carries real weight. */
  function indicatorSay(i, short) {
    var ax = [
      { k: Math.abs(i[2]), s: i[2] > 0 ? 'head' : 'feet' },
      { k: Math.abs(i[1]), s: i[1] > 0 ? 'anterior' : 'posterior' },
      { k: Math.abs(i[0]), s: i[0] > 0 ? (short ? 'pt. left' : "patient's left") : (short ? 'pt. right' : "patient's right") }
    ].sort(function (a, b) { return b.k - a.k; });
    return ax[1].k > 0.45 ? ax[0].s + ' + ' + ax[1].s : ax[0].s;
  }

  /* the skin point for a window state, in the torso frame (body.js's own walk) */
  function skin(w, u, v) { return B.surface(u, v, TTE.WINDOWS[w]); }
  /* inverse of that walk: which u puts the footprint at this angle around the body?
     phi is monotone in u along a window's strip, so a bisection on the model's own
     surface() is exact to the step it is asked for — no second copy of the geometry. */
  function uForPhi(w, phi, v) {
    var W = TTE.WINDOWS[w], lo = W.u[0], hi = W.u[1];
    function phiAt(u) { var s = skin(w, u, v); return s ? s.phi : null; }
    var pLo = phiAt(lo), pHi = phiAt(hi);
    if (pLo == null || pHi == null) return null;
    var inc = pHi > pLo;
    if (inc ? phi <= pLo : phi >= pLo) return lo;
    if (inc ? phi >= pHi : phi <= pHi) return hi;
    for (var k = 0; k < 40; k++) {
      var mid = (lo + hi) / 2, pm = phiAt(mid);
      if (pm == null) return null;
      if (inc ? pm < phi : pm > phi) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  /* ---------- organ outlines, taken from the model's own containment tests ----------
     Front view: the silhouette of an ellipsoid projected onto the x–z plane is itself an
     ellipse, and its boundary point in a direction d is c + Σ aᵢ rᵢ²(aᵢ·d)/h with
     h = √Σ(rᵢ(aᵢ·d))² — exact, no meshing.
     Cross-section: the shapes that matter here (a kidney behind the peritoneum, a spleen
     under the diaphragm, the liver) are not all ellipsoids in a slice, so the outline is
     found by marching out from an interior point in 28 directions and bisecting on the
     model's own test. Both are drawings OF the model, never a picture beside it. */
  var AXES = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  function projOutline(E, n) {
    var ax = E.ax || AXES, r = E.r, c = E.c, out = [], k, i;
    for (k = 0; k < (n || 40); k++) {
      var a = 2 * Math.PI * k / (n || 40), dx = Math.cos(a), dz = Math.sin(a);
      var w = [], h = 0;
      for (i = 0; i < 3; i++) { w[i] = ax[i][0] * dx + ax[i][2] * dz; h += r[i] * r[i] * w[i] * w[i]; }
      h = Math.sqrt(h) || 1e-9;
      var px = c[0], pz = c[2];
      for (i = 0; i < 3; i++) { var t = r[i] * r[i] * w[i] / h; px += ax[i][0] * t; pz += ax[i][2] * t; }
      out.push([px, pz]);
    }
    return out;
  }
  function sliceOutline(test, v, seedFn) {
    var b = B.by(v), cx = P.X0, cy = P.YC, seed = null, gx, gy;
    if (seedFn) { var s0 = seedFn(v); if (s0 && test(s0[0], s0[1], v)) seed = s0; }
    for (gx = -0.9; gx <= 0.9 && !seed; gx += 0.1) for (gy = -0.9; gy <= 0.9; gy += 0.1) {
      var x = cx + P.AX * gx, y = cy + b * gy;
      if (test(x, y, v)) { seed = [x, y]; break; }
    }
    if (!seed) return null;
    var out = [], n = 28;
    for (var k = 0; k < n; k++) {
      var a = 2 * Math.PI * k / n, dx = Math.cos(a), dy = Math.sin(a);
      var lo = 0, hi = 4;
      while (hi < 260 && test(seed[0] + dx * hi, seed[1] + dy * hi, v)) { lo = hi; hi *= 1.7; }
      if (hi >= 260) hi = 260;
      for (var s = 0; s < 14; s++) { var m = (lo + hi) / 2; if (test(seed[0] + dx * m, seed[1] + dy * m, v)) lo = m; else hi = m; }
      out.push([seed[0] + dx * lo, seed[1] + dy * lo]);
    }
    return out;
  }
  /* the organs worth drawing: the uterus with what is in it, the ovaries, the bladder; in later pregnancy the fetus and
     the placenta. Outlines come from obgyn.js; slices ask Ob.classify, the function the image is made with. */
  function sidTest(names) {
    var X = TEE.Anatomy.SIDX, set = {}; names.forEach(function (n) { if (X[n] != null) set[X[n]] = 1; });
    return function (x, y, z) { var c = TEE.Ob.classify(x, y, z); return c && !!set[c & 255]; };
  }
  var IN_UT = ['UTERUS', 'UTERUS_W', 'ENDO', 'CAVF', 'GSAC', 'GSAC_W', 'YOLK', 'YOLK_W', 'EMB', 'EMB_W', 'EHRT', 'AMN', 'SCH', 'MOLE', 'MOLE_S', 'FIB', 'FIB_W', 'IUD', 'PLAC', 'PLAC_S', 'AMNI', 'CORD', 'CORD_S',
    'FHEAD', 'FBRAIN', 'FALX', 'CSP', 'THAL', 'LVENT', 'FFACE', 'CEREB', 'FBODY', 'FSPINE', 'FRIBS', 'FLUNG', 'FHRT', 'FCHAM', 'FLIVER', 'FSTOM', 'FUV', 'FBLAD', 'FKID', 'FEMUR', 'FLIMB', 'FLONG'];
  var FET = IN_UT.slice(IN_UT.indexOf('FHEAD'));
  function tubeOutline() {
    var Ob = TEE.Ob, U = Ob.uterus(), a = [], b = [], s0, p;
    for (s0 = 0.015; s0 < 1; s0 += 0.035) { p = Ob.surfPt(s0, Math.PI / 2, 0); a.push([p[0], p[2]]); p = Ob.surfPt(s0, -Math.PI / 2, 0); b.push([p[0], p[2]]); }
    if (U.retro) return null;
    return a.concat(b.reverse());
  }
  function organList() {
    var O = TEE.Abdomen.organs(), Ob = TEE.Ob, M = Ob.model(), f = Ob.fetus(), bl = Ob.bladder(), U = Ob.uterus(), mid = Ob.onU(0.5), list = [
      { id: 'LIVER', name: f ? '' : 'liver', cls: 'liver ctx', ell: [P.liver, P.liverL, P.liverR2], test: function (x, y, z) { return B.insideLiver(x, y, z); } },
      { id: 'RKID', name: f ? '' : 'R kidney', cls: 'kidney ctx', dy: 30, ell: [O.RKID], anchor: O.RKID.c, test: sidTest(['RKID', 'RKID_S', 'RKID_C']), seed: function (v) { return Math.abs(v - O.RKID.c[2]) < 50 ? [O.RKID.c[0], O.RKID.c[1]] : null; } }];
    list.push({ id: 'BLADDER', name: 'bladder', cls: 'bladder', dy: f ? 22 : 14, anchor: bl.c, front: projOutline({ c: bl.c, r: bl.r }, 32), test: sidTest(['BLADDER', 'BLADDER_W']), seed: function () { return [bl.c[0], bl.c[1]]; } });
    list.push({ id: 'UTERUS', name: f ? '' : 'uterus', cls: 'uterus', dy: -2, anchor: mid, front: tubeOutline() || projOutline({ c: mid, r: [U.W, U.D, U.C.L * 0.35] }, 32), test: sidTest(IN_UT), seed: function (v) { return [mid[0], mid[1]]; } });
    if (M.ovR) [M.ovR, M.ovL].forEach(function (o, k) { list.push({ id: k ? 'OVL' : 'OVR', name: k ? 'L ovary' : 'R ovary', cls: 'ovary', dy: 3, anchor: [o.c[0] + (k ? 30 : -30), o.c[1], o.c[2]], front: projOutline({ c: o.c, ax: o.a, r: o.r }, 28), test: sidTest(k ? ['OVL', 'OVL_S'] : ['OVR', 'OVR_S', 'CYST', 'CYST_W']), seed: function (v) { return Math.abs(v - o.c[2]) < 12 ? [o.c[0], o.c[1]] : null; } }); });
    if (f) {
      var t, tr = [], tl = [], R; for (t = 0.02; t < 1; t += 0.06) { R = t < 0.1 ? 0.7 : t > 0.88 ? 0.7 : 1; var a = f.at(t, R, 0), b = f.at(t, -R, 0); if (Math.abs(f.A[1]) > 0.7) { a = f.at(t, 0, R); b = f.at(t, 0, -R); } tr.push([a[0], a[2]]); tl.push([b[0], b[2]]); }
      list.push({ id: 'FETUS', name: 'fetus', cls: 'fetus', dy: 4, anchor: f.ac0, front: tr.concat(tl.reverse()), test: sidTest(FET), seed: function (v) { return null; } });
      list.push({ id: 'HEAD', name: 'head', cls: 'fetus', dy: 4, anchor: f.Hc, front: projOutline({ c: f.Hc, ax: [f.C, f.A, f.L], r: [f.sC, f.sA, f.sL] }, 32), test: function () { return false; } });
    }
    return list;
  }
  function circle(cx, cz, r, n) { var out = []; for (var k = 0; k < n; k++) { var a = 2 * Math.PI * k / n; out.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } return out; }
  /* march out from an interior point in n directions and bisect on a 2-D test (the model's own) */
  function marchOutline(test2, seed, n) {
    if (!test2(seed[0], seed[1])) return null;
    var out = [];
    for (var k = 0; k < n; k++) {
      var a = 2 * Math.PI * k / n, dx = Math.cos(a), dy = Math.sin(a), lo = 0, hi = 4;
      while (hi < 260 && test2(seed[0] + dx * hi, seed[1] + dy * hi)) { lo = hi; hi *= 1.7; }
      if (hi >= 260) hi = 260;
      for (var s = 0; s < 14; s++) { var m = (lo + hi) / 2; if (test2(seed[0] + dx * m, seed[1] + dy * m)) lo = m; else hi = m; }
      out.push([seed[0] + dx * lo, seed[1] + dy * lo]);
    }
    return out;
  }
  /* The drawings are cached against the CASE: every control changes the model, so the whole case is the key.
     A partial key is how a drawing silently goes stale the moment an adjuster is touched. */
  function caseSig() { return JSON.stringify(TEE.Ob.getCase()); }

  /* ================= the front view ================= */
  function TorsoUI(host, app) {
    this.app = app; this.host = host;
    var X0 = P.X0, AX = P.AX;
    /* the drawing covers the costal margin down to below the pubis — the band the three
       windows live in — rather than the whole trunk, so that a millimetre on the body is
       about a pixel on the screen and the footprint is big enough to grab. */
    var zTop = -30, zBot = P.zPubis - 34;
    /* the side margin is wide enough (58 mm) for a flank footprint drawn unrolled and pointing outward — the
       foot and its knob reach about 48 mm past the skin edge — so the knob can always be grabbed */
    var vb = [X0 - AX - 58, -zTop - 16, 2 * AX + 116, (zTop - zBot) + 32].map(function (n) { return Math.round(n); });
    this.vb = vb;                                              // kept: the labels are clamped to it
    var svg = this.svg = el('svg', { viewBox: vb.join(' '), class: 'torso-svg', role: 'img', 'aria-label': 'The torso from the front, with the probe windows, the uterus and what is in it, and the probe' });
    host.appendChild(svg);
    var defs = el('defs', {}, svg);
    var m = el('marker', { id: 'aimHead', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M0 0 L10 5 L0 10 z', class: 'aim-head' }, m);

    this.gBody = el('g', { class: 'body' }, svg);
    this.gOrgans = el('g', { class: 'organs' }, svg);
    this.gWins = el('g', { class: 'windows' }, svg);
    this.gProbe = el('g', { class: 'probe' }, svg);
    this.drawBody();
    this.drawOrgans();
    this.drawWindows();
    this.drawProbe();
    this.bindPointer();
  }

  TorsoUI.prototype.drawBody = function () {
    var g = this.gBody, X0 = P.X0, AX = P.AX, k, side, d, z;
    // silhouette: the model's own ellipse seen from the front is a band of half-width AX,
    // closed at the pubis; the shoulders are off the top of this drawing.
    var outline = [[X0 - AX, -18], [X0 - AX, P.zPubis + 28], [X0 - AX * 0.72, P.zPubis], [X0 + AX * 0.72, P.zPubis], [X0 + AX, P.zPubis + 28], [X0 + AX, -18]];
    el('polygon', { points: pts(outline), class: 'skin' }, g);
    // ribs: the same formula boneAt() uses, clipped at the costal margin
    var ribs = [];
    for (k = 0; k < P.ribN; k++) for (side = -1; side <= 1; side += 2) {
      var run = [];
      for (d = P.sternHalf; d <= AX; d += 4) {
        z = P.ribZ0 - k * P.ribPitch - P.ribSlope * d;
        if (z < B.costalMargin(d) || z > -18) { if (run.length > 1) ribs.push(run); run = []; continue; }
        run.push([X0 + side * d, z]);
      }
      if (run.length > 1) ribs.push(run);
    }
    ribs.forEach(function (run) { el('polyline', { points: pts(run), class: 'rib-edge' }, g); });
    ribs.forEach(function (run) { el('polyline', { points: pts(run), class: 'bone rib' }, g); });
    // lower sternum and xiphoid
    el('rect', { x: X0 - P.sternHalf, y: 18, width: 2 * P.sternHalf, height: -18 - P.xiphoid, rx: 7, class: 'bone sternum' }, g);
    el('path', { d: 'M' + (X0 - 9) + ' ' + (-P.xiphoid) + ' L' + X0 + ' ' + (-P.xiphoid + 18) + ' L' + (X0 + 9) + ' ' + (-P.xiphoid) + ' z', class: 'bone sternum' }, g);
    // costal margin
    var cm = [];
    for (d = 0; d <= AX; d += 6) cm.push([X0 - d, B.costalMargin(d)]);
    el('polyline', { points: pts(cm.slice().reverse().concat(cm.map(function (p) { return [2 * X0 - p[0], p[1]]; }).slice(1))), class: 'costal' }, g);
    // the pubis and the iliac blades, from the model's own numbers (P.pubis, P.ilium)
    var pb = P.pubis, il = P.ilium;
    el('rect', { x: X0 - 16, y: -pb.z[1], width: 32, height: pb.z[1] - pb.z[0], rx: 5, class: 'bone sternum' }, g);
    [-1, 1].forEach(function (s) {
      // the blade spans P.ilium.deg of the way round the body, between its two heights; on a
      // front view that is a band from where the blade starts laterally out to the flank
      var x0 = X0 + s * AX * Math.sin(il.deg[0] * DEG), x1 = X0 + s * AX;
      el('polyline', { points: pts([[x0, il.z[0]], [x1, il.z[1]]]), class: 'bone thin' }, g);
      el('polyline', { points: pts([[x0, il.z[0]], [X0 + s * 26, pb.z[1] - 4]]), class: 'bone thin' }, g);
    });
    // midline and umbilicus
    el('line', { x1: X0, y1: -P.xiphoid + 18, x2: X0, y2: -(P.zPubis + 24), class: 'midline' }, g);
    el('circle', { cx: X0, cy: 200, r: 3.5, class: 'navel' }, g);
    var t1 = el('text', { x: X0 + 8, y: 203, class: 'tag' }, g); t1.textContent = 'umbilicus';
    var t2 = el('text', { x: X0 + 12, y: -P.xiphoid + 2, class: 'tag' }, g); t2.textContent = 'xiphoid';
    var t3 = el('text', { x: X0 + 22, y: -pb.z[1] + 4, class: 'tag' }, g); t3.textContent = 'pubis';
    // which side is which — the single most common mix-up on a body drawing
    var rl = el('text', { x: X0 - P.AX + 4, y: 12, class: 'tag side-tag' }, g); rl.textContent = "patient's right";
    var ll = el('text', { x: X0 + P.AX - 4, y: 12, class: 'tag side-tag', 'text-anchor': 'end' }, g); ll.textContent = "patient's left";
    this.posTag = el('text', { x: X0 - P.AX + 4, y: -P.zPubis + 24, class: 'tag' }, g);
    this.posTag.textContent = '';
  };

  /* organ outlines under the skin, projected onto this view. Redrawn when the case changes,
     because the bladder's size is part of the case. */
  TorsoUI.prototype.drawOrgans = function () {
    var g = this.gOrgans, sig = caseSig();
    if (this.organSig === sig) return;
    this.organSig = sig;
    while (g.firstChild) g.removeChild(g.firstChild);
    organList().forEach(function (o) {
      if (o.front) { if (o.front.length) el('polygon', { points: pts(o.front), class: 'organ ' + o.cls }, g); }
      else o.ell.forEach(function (E) { if (E) el('polygon', { points: pts(projOutline(E, 40)), class: 'organ ' + o.cls }, g); });
      var c = o.anchor || (o.ell && o.ell[0] && o.ell[0].c);
      if (c && o.name) { var t = el('text', { x: c[0], y: -c[2] + (o.dy || 0), class: 'organ-lbl' + (/ctx/.test(o.cls) ? ' ctx' : ''), 'text-anchor': 'middle' }, g); t.textContent = o.name; }
    });
  };

  /* the three windows. The suprapubic window is a patch on the front and is drawn where it
     is; the flank windows are edge-on to this view, so each is a strip at its silhouette
     edge covering the heights it spans. */
  TorsoUI.prototype.drawWindows = function () {
    var self = this, g = this.gWins, X0 = P.X0, AX = P.AX;
    this.winEls = {};
    while (g.firstChild) g.removeChild(g.firstChild);
    this.stageSig = windowsNow().join();
    windowsNow().forEach(function (w) {
      var W = TTE.WINDOWS[w], r;
      if (W.cavity) {
        r = el('rect', { x: X0 - 26, y: -P.zPubis + 6, width: 52, height: 15, rx: 7, class: 'win', 'data-win': w }, g);
        var t0 = el('text', { x: X0 + 32, y: -P.zPubis + 17, class: 'win-lbl' }, g); t0.textContent = WIN_LABEL[w];
      } else if (!W.side || W.side === 'front') {
        r = el('rect', { x: W.u[0] - 7, y: -W.v[1] - 7, width: W.u[1] - W.u[0] + 14, height: W.v[1] - W.v[0] + 14, rx: 9, class: 'win', 'data-win': w }, g);
        var t = el('text', { x: W.u[1] + 10, y: -W.v[0] + 18, class: 'win-lbl' }, g);
        t.textContent = WIN_LABEL[w];
        if (w === 'abdomen') { t.setAttribute('x', X0); t.setAttribute('y', -W.v[1] - 12); t.setAttribute('text-anchor', 'middle'); }
      } else {
        var s = W.side === 'right' ? -1 : 1, x = X0 + s * AX;
        r = el('rect', { x: x - (s < 0 ? 0 : 22), y: -W.v[1], width: 22, height: W.v[1] - W.v[0], rx: 7, class: 'win flank', 'data-win': w }, g);
        var t2 = el('text', { x: x - s * 8, y: -W.v[1] - 8, class: 'win-lbl', 'text-anchor': s < 0 ? 'start' : 'end' }, g);
        t2.textContent = WIN_LABEL[w];
      }
      r.setAttribute('tabindex', '0'); r.setAttribute('role', 'button');
      r.setAttribute('aria-label', WIN_LABEL[w] + ' window: tap to put the probe there');
      self.winEls[w] = r;
    });
  };

  TorsoUI.prototype.drawProbe = function () {
    var g = this.gProbe, R = TTE.PROBE.R, half = TTE.PROBE.fov / 2 * DEG, hl = R * Math.sin(half);
    this.aim = el('line', { x1: 0, y1: 0, x2: 0, y2: 0, class: 'aim', 'marker-end': 'url(#aimHead)' }, g);
    this.gRot = el('g', {}, g);
    this.ring = el('circle', { cx: 0, cy: 0, r: hl + 9, class: 'ring' }, this.gRot);
    this.gFoot = el('g', {}, this.gRot);
    // an invisible grab pad a little larger than the drawn footprint: the footprint itself is
    // to scale (15 mm) and would be a hard target with a finger
    el('rect', { x: -hl - 4, y: -14, width: 2 * hl + 8, height: 28, rx: 8, fill: 'transparent', class: 'foot-grab' }, this.gFoot);
    el('rect', { x: -hl, y: -7.5, width: 2 * hl, height: 15, rx: 5, class: 'foot' }, this.gFoot);
    el('line', { x1: -hl + 6, y1: 0, x2: hl - 12, y2: 0, class: 'foot-line' }, this.gFoot);
    this.indDot = el('ellipse', { cx: hl - 6, cy: 0, rx: 2.8, ry: 2.8, class: 'indicator' }, this.gFoot);   // an ellipse: the foot is foreshortened along its length, and the dot must still look round
    this.knob = el('circle', { cx: hl + 9, cy: 0, r: 7, class: 'knob' }, this.gFoot);   // on the foot, in line with the indicator dot: they turn together
    this.gFoot.setAttribute('tabindex', '0'); this.gFoot.setAttribute('role', 'img');
    this.gFoot.setAttribute('aria-label', 'Probe footprint. Drag up and down to slide along the body; drag the knob to rotate.');
    /* OUT-OF-PLANE INDICATOR. On a flank window the indicator often points at the viewer
       (anterior) or away (posterior) — straight through this drawing. Its projection onto the
       page is then short or exactly zero, and the in-plane angle computed from it is
       meaningless: at the right flank's home it is atan2(0,0), which silently draws the marker
       lying flat across the body and says something the model never said. So when the
       indicator is mostly out of the page, the flat marker is hidden and the radiological
       convention is drawn instead, at the centre of the footprint:
         ⊙  a dot in a ring  — coming TOWARD you, anterior
         ⊗  a cross in a ring — going AWAY from you, posterior          */
    this.gOut = el('g', { class: 'ind-out' }, this.gRot);
    el('circle', { cx: 0, cy: 0, r: 8.5, class: 'ind-ring' }, this.gOut);
    this.outDot = el('circle', { cx: 0, cy: 0, r: 3.4, class: 'ind-fill' }, this.gOut);
    this.outX1 = el('line', { x1: -5.6, y1: -5.6, x2: 5.6, y2: 5.6, class: 'ind-x' }, this.gOut);
    this.outX2 = el('line', { x1: -5.6, y1: 5.6, x2: 5.6, y2: -5.6, class: 'ind-x' }, this.gOut);
    this.gOut.style.display = 'none';
    /* AND THE SAME THING IN WORDS, on this drawing, under the probe. The ⊙ / ⊗ glyph above is
       correct but it is a convention, and a learner reading this picture should not have to
       know the convention — nor look down at the cross-section, which people do not do — to
       find out whether the indicator points to the patient's front or back. Two lines: the
       direction, and (only when the indicator leaves the page) which way through it.
       These go in `gProbe`, not `gRot`, so they are placed in the drawing's own coordinates
       and can be clamped to it: the flank footprints sit ON the silhouette edge, where a
       label centred on the probe would hang half outside the picture. They must also never
       rotate with the footprint — a rotating sentence is unreadable, and this sentence is the
       one thing in the panel that has to stay legible. */
    this.indLbl = el('text', { x: 0, y: 0, class: 'tag ind-lbl', 'text-anchor': 'middle' }, g);
    this.indNote = el('text', { x: 0, y: 0, class: 'tag ind-lbl ind-note', 'text-anchor': 'middle' }, g);
  };

  /* centre a label at (cx, cy) but keep it inside the drawing. The width comes from
     getComputedTextLength — the browser's own measurement of the string that is actually
     there — so the clamp cannot drift when the wording changes. An unrendered or hidden SVG
     measures 0, which fails safe: the label is simply centred. */
  TorsoUI.prototype.place = function (t, cx, cy) {
    /* the margin clears the halo stroke too: getComputedTextLength measures the glyphs,
       not the 3-unit outline painted around them */
    var vb = this.vb, x0 = vb[0] + 8, x1 = vb[0] + vb[2] - 8, y1 = vb[1] + vb[3] - 4;
    var w = 0;
    try { w = t.getComputedTextLength(); } catch (e) { }
    var half = w / 2;
    t.setAttribute('x', clamp(cx, x0 + half, Math.max(x0 + half, x1 - half)).toFixed(1));
    t.setAttribute('y', Math.min(cy, y1).toFixed(1));
  };

  TorsoUI.prototype.update = function (pose) {
    var app = this.app, st = app.state, w = app.win, self = this, Wn = TTE.WINDOWS[w];
    if (!pose) pose = TTE.pose(w, st);
    var pos = TTE.position();
    this.drawOrgans();
    if (this.stageSig !== windowsNow().join()) this.drawWindows();
    Object.keys(this.winEls).forEach(function (k) { self.winEls[k].classList.toggle('active', k === w); });
    var s = skin(w, st.u, st.v), x = s ? s.p[0] : st.u, zz = s ? s.p[2] : st.v; if (Wn.cavity) zz = P.zPubis - 14;
    this.gRot.setAttribute('transform', 'translate(' + x.toFixed(1) + ',' + (-zz).toFixed(1) + ')' + (Wn.cavity ? ' scale(0.42)' : ''));
    if (pose) {
      /* THE FLANK WINDOWS ARE DRAWN UNFOLDED (Yuriy, 1 Oct 2026). A flank footprint seen from the front is
         edge-on: the beam lies in the page, so turning the probe about it tips the indicator toward or
         away from the viewer and its drawn angle becomes ill-conditioned (120° of drawn swing for 16° of
         turn, a 180° flip for 4°) — and, drawn that way, anterior and posterior fall on the wrong sides
         of the footprint for anyone who thinks of the flank as wrapping round the body. So on a flank
         the footprint is drawn as if the strip of skin were unrolled into the page, the way the
         flank lies on the drawing: UP is the head, and the horizontal is front-to-back, with the front
         toward the middle of the body — on the right flank anterior is screen RIGHT and posterior screen
         LEFT; on the left flank anterior is screen LEFT and posterior screen RIGHT. The beam is then the
         one direction that goes into the page, the indicator is always in it (the in-page part is
         ≥ 0.77 at every ordinary state), and turning the probe about its beam is a true in-plane turn:
         the drawn angle is 90° + the rotation, to within a few degrees, in every window. The suprapubic
         window faces the viewer and is drawn as it always was (patient's left = screen right). */
      var flank = !!(Wn.side && Wn.side !== 'front'), sgn = Wn.side === 'left' ? -1 : 1;
      var px = flank ? sgn * pose.i[1] : pose.i[0], pz = pose.i[2], out = flank ? pose.i[0] : pose.i[1];
      var ip = Math.hypot(px, pz);
      var ang = ip >= 0.3 || this.lastAng == null ? Math.atan2(pz, px) / DEG : this.lastAng;   // only at an extreme tilt does the in-page part vanish: hold the last good angle
      this.lastAng = ang;
      /* an extreme beam tilt foreshortens the footprint along its length, as a real rectangle would */
      var sx = Math.max(0.3, Math.min(1, ip / 0.7));
      this.gFoot.setAttribute('transform', 'rotate(' + (-ang).toFixed(1) + ') scale(' + sx.toFixed(3) + ',1)');
      this.indDot.setAttribute('rx', (2.8 / sx).toFixed(2));
      /* only the suprapubic window can have its indicator through the page (an extreme tilt); on a flank the
         page is the unrolled skin and the indicator is always in it */
      var edgeOn = !flank && Math.abs(out) > ip;
      this.gOut.style.display = edgeOn ? '' : 'none';
      this.indDot.style.opacity = edgeOn ? 0 : 1;
      if (edgeOn) {
        var toward = out > 0;                                    // +Y is anterior: toward the viewer
        this.outDot.style.display = toward ? '' : 'none';
        this.outX1.style.display = this.outX2.style.display = toward ? 'none' : '';
        this.gOut.setAttribute('aria-label', 'indicator pointing ' + (toward ? 'anteriorly, toward you' : 'posteriorly, away from you'));
      }
      /* the words. Under the footprint, clamped into the viewBox by the label's MEASURED
         width — not an estimate of it, because the estimate is what would silently push half
         the sentence off the picture the day the wording changes. */
      this.indLbl.textContent = 'indicator → ' + indicatorSay(pose.i);
      var un = document.getElementById('unrollNote');
      if (un) { un.hidden = !flank; un.textContent = flank ? 'The flank is drawn unrolled: up is the head, and toward the middle of the body is the front — ' + (Wn.side === 'left' ? 'front is on the left of the drawing, back on the right.' : 'front is on the right of the drawing, back on the left.') : ''; }
      this.indNote.textContent = edgeOn ? (out > 0 ? '(toward you, out of this page)' : '(away from you, into this page)') : '';
      this.place(this.indLbl, x, -zz + (Wn.cavity ? 20 : 34));
      this.place(this.indNote, x, -zz + (Wn.cavity ? 20 : 47)); if (Wn.cavity) this.indNote.textContent = '';
      var k = 58, nx = pose.n[0], nz = pose.n[2];
      this.aim.setAttribute('x1', x); this.aim.setAttribute('y1', -zz);
      this.aim.setAttribute('x2', x + nx * k); this.aim.setAttribute('y2', -(zz + nz * k));
      this.aim.style.opacity = Math.hypot(nx, nz) < 0.08 ? 0 : 1;
    }
    this.gProbe.classList.toggle('pressed', (st.press || 0) > 8);
    this.posTag.textContent = '';
    if (this.ringUI && !this.ringUI.host.closest('[hidden]')) this.ringUI.update(pose);
    if (this.sideUI) this.sideUI.update(pose);
    if (this.pad) this.pad.update();
    if (this.gauge) this.gauge.update();
  };

  TorsoUI.prototype.mm = function (e) {
    var pt = this.svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    var p = pt.matrixTransform(this.svg.getScreenCTM().inverse());
    return { x: p.x, z: -p.y };
  };
  /* Dragging the footprint slides it ALONG the body (v). On the suprapubic window the
     horizontal drag is u, because there u really is x; on a flank window it is not — u runs
     around the body, which is what the cross-section ring is for. */
  TorsoUI.prototype.bindPointer = function () {
    var self = this, app = this.app, svg = this.svg, drag = null;
    function anterior(w) { var W = TTE.WINDOWS[w]; return !W.side || W.side === 'front'; }
    svg.addEventListener('pointerdown', function (e) {
      if (app.locked) return;
      var t = e.target, m = self.mm(e), st = app.state;
      /* while a phone drives the probe, only a click on a window strip does anything here:
         a slide or a turn by mouse would be overwritten by the next phone frame (app.js) */
      var phoneDrives = app.pointerLocked && app.pointerLocked() && !app.locked;
      if (t === self.knob || t === self.ring) {
        if (phoneDrives) return;
        var s = skin(app.win, st.u, st.v), cx = s ? s.p[0] : st.u, cz = TTE.WINDOWS[app.win].cavity ? P.zPubis - 14 : st.v;
        drag = { kind: 'rotate', rot0: st.rot, a0: Math.atan2(m.z - cz, m.x - cx) / DEG, cx: cx, cz: cz };
      } else if (self.gFoot.contains(t)) {
        if (phoneDrives) return;
        drag = { kind: 'slide', dv: st.v - m.z, cav: TTE.WINDOWS[app.win].cavity, du: anterior(app.win) ? st.u - m.x : 0 };
      } else if (t.classList && t.classList.contains('win')) {
        drag = { kind: 'place', win: t.getAttribute('data-win'), moved: false, x0: e.clientX, y0: e.clientY };
      } else return;
      svg.setPointerCapture(e.pointerId); e.preventDefault();
      app.beginInteraction();
    });
    svg.addEventListener('pointermove', function (e) {
      if (!drag) return;
      var m = self.mm(e), st = app.state;
      if (drag.kind === 'slide') {
        app.set(drag.cav ? { u: m.x + drag.du } : anterior(app.win) ? { u: m.x + drag.du, v: m.z + drag.dv } : { v: m.z + drag.dv });
      } else if (drag.kind === 'rotate') {
        var a = Math.atan2(m.z - drag.cz, m.x - drag.cx) / DEG, da = wrap180(a - drag.a0);
        drag.rot0 = wrap180(drag.rot0 + da); drag.a0 = a;
        app.set({ rot: drag.rot0 });
      } else if (drag.kind === 'place') {
        if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 4) drag.moved = true;
        if (drag.moved && drag.win === app.win && !TTE.WINDOWS[app.win].cavity) app.set(anterior(app.win) ? { u: m.x, v: m.z } : { v: m.z });
      }
    });
    function end(e) {
      if (!drag) return;
      if (drag.kind === 'place') {
        var m = self.mm(e);
        if (drag.win !== app.win) app.setWindow(drag.win, TTE.WINDOWS[drag.win].cavity ? null : anterior(drag.win) ? { u: m.x, v: m.z } : { v: m.z });
        else if (!drag.moved && !TTE.WINDOWS[app.win].cavity) app.set(anterior(app.win) ? { u: m.x, v: m.z } : { v: m.z });
      }
      drag = null; app.endInteraction();
    }
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    Object.keys(this.winEls).forEach(function (w) {
      self.winEls[w].addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { app.setWindow(w); e.preventDefault(); }
      });
    });
  };

  /* ================= the cross-section ring =================
     The torso at the probe's height, seen from above: anterior up, the patient's left to the
     viewer's right. The outline is body.js's ellipse (AX, by(v)); the probe sits at the phi
     that B.surface() gives it, and dragging around the ring picks a new u through the same
     function. This is the control that makes "mid-axillary" and "posterior axillary" mean
     something, and the only honest way to show a flank footprint moving. */
  function RingUI(host, app) {
    this.app = app; this.host = host;
    var svg = this.svg = el('svg', { viewBox: "-215 -212 430 378", class: "ring-svg", role: 'img', 'aria-label': 'Cross-section of the body at the probe, seen from above' });
    host.appendChild(svg);
    this.gBody = el('g', { class: 'body' }, svg);
    this.outline = el('polygon', { points: '', class: 'skin' }, this.gBody);
    this.spine = el('circle', { cx: 0, cy: 0, r: 20, class: 'bone' }, this.gBody);
    this.frontLbl = null; var fr = this.frontLbl = el('text', { x: 0, y: -P.BY - 14, class: 'tag', 'text-anchor': 'middle' }, this.gBody); fr.textContent = 'front';
    var bk = el('text', { x: 0, y: P.BY + 26, class: 'tag', 'text-anchor': 'middle' }, this.gBody); bk.textContent = 'back';
    var rt = el('text', { x: -P.AX - 36, y: 4, class: 'tag side-tag', 'text-anchor': 'middle' }, this.gBody); rt.textContent = 'right';
    var lt = el('text', { x: P.AX + 36, y: 4, class: 'tag side-tag', 'text-anchor': 'middle' }, this.gBody); lt.textContent = 'left';
    var sp = el('text', { x: 0, y: 0, class: 'tag', 'text-anchor': 'middle' }, this.gBody); sp.textContent = 'spine'; this.spineLbl = sp;
    this.gOrgans = el('g', { class: 'organs' }, svg);
    this.gWins = el('g', { class: 'windows' }, svg);
    this.arcs = {};
    var self = this;
    ['pelvis', 'abdomen', 'ruq'].forEach(function (w) { self.arcs[w] = el('path', { d: '', class: 'ring-win', 'data-win': w }, self.gWins); });
    this.gProbe = el('g', { class: 'probe' }, svg);
    this.beam = el('line', { x1: 0, y1: 0, x2: 0, y2: 0, class: 'aim' }, this.gProbe);
    /* THE INDICATOR LIVES HERE. This cut is the only drawing in which "anterior" and
       "posterior" are directions on the page — front is up — so on a flank window it is the
       only place the indicator can be shown truthfully. The front view can only ever show
       it end-on. */
    this.ind = el('line', { x1: 0, y1: 0, x2: 0, y2: 0, class: 'ind-arm', 'marker-end': 'url(#indHead)' }, this.gProbe);
    var defs = el('defs', {}, svg);
    var m = el('marker', { id: 'indHead', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 4.5, markerHeight: 4.5, orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M0 0 L10 5 L0 10 z', class: 'ind-head' }, m);
    this.dot = el('circle', { cx: 0, cy: 0, r: 9, class: 'ring-dot' }, this.gProbe);
    this.indLbl = el('text', { x: 0, y: 0, class: 'tag ind-lbl', 'text-anchor': 'middle' }, this.gProbe);
    this.bindPointer();
  }
  /* the ring is drawn in the transverse plane: x to the right, y (anterior) UP, so a torso
     point (x, y) lands at (x − X0, −(y − YC)) in the SVG */
  RingUI.prototype.pt = function (x, y) { return [x - P.X0, -(y - P.YC)]; };
  /* a window's arc is drawn only at the heights that window actually covers: the suprapubic
     window does not exist up at the level of the liver, and drawing it there would teach the
     wrong thing. */
  RingUI.prototype.arcPath = function (w, v) {
    var W = TTE.WINDOWS[w], n = 26, d = [], self = this;
    if (v > W.v[1] || v < W.v[0]) return '';
    for (var k = 0; k <= n; k++) {
      var u = W.u[0] + (W.u[1] - W.u[0]) * k / n, s = skin(w, u, v);
      if (!s) continue;
      var p = self.pt(s.p[0], s.p[1]);
      d.push((d.length ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1));
    }
    return d.join(' ');
  };
  /* the organs cut by this slice. Recomputed only when the height moves by more than 3 mm or
     the case changes, so a drag stays smooth. */
  RingUI.prototype.drawSliceOrgans = function (v) {
    var sig = Math.round(v / 3) + '|' + caseSig();
    if (this.sliceSig === sig) return;
    this.sliceSig = sig;
    var g = this.gOrgans, self = this;
    while (g.firstChild) g.removeChild(g.firstChild);
    organList().forEach(function (o) {
      var poly = sliceOutline(o.test, v, o.seed);
      if (!poly) return;
      var d = poly.map(function (q) { var p = self.pt(q[0], q[1]); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
      el('polygon', { points: d, class: 'organ ' + o.cls }, g);
      var cx = 0, cy = 0;
      poly.forEach(function (q) { cx += q[0]; cy += q[1]; });
      var pc = self.pt(cx / poly.length, cy / poly.length);
      if (!o.name) return;
      var t = el('text', { x: pc[0].toFixed(1), y: (pc[1] + 5).toFixed(1), class: 'organ-lbl' + (/ctx/.test(o.cls) ? ' ctx' : ''), 'text-anchor': 'middle' }, g);
      t.textContent = o.name;
    });
  };
  RingUI.prototype.update = function (pose) {
    var app = this.app, st = app.state, w = app.win, self = this;
    var v = st.v, s0 = skin(w, st.u, v);
    // the ellipse at this height: the x semi-axis is fixed, the y one tapers below the ribs
    var op = [], a0; for (a0 = 0; a0 < 72; a0++) { var q0 = B.surfaceAt((a0 * 5 - 180) * DEG, v), p0 = this.pt(q0.p[0], q0.p[1]); op.push(p0[0].toFixed(1) + ',' + p0[1].toFixed(1)); }
    this.outline.setAttribute('points', op.join(' '));
    this.frontLbl.setAttribute('y', (-(B.by(v) + B.bulge(v)) - 12).toFixed(1));
    // the spine, drawn from its own front face: below the sacrum's top it moves forward
    var sf = v < P.sacrumTop ? B.sacrumFront(v) : B.spineFront(v);
    var scy = -(sf - 20 - P.YC);
    this.spine.setAttribute('cy', scy.toFixed(1));
    this.spineLbl.setAttribute('y', (scy + 38).toFixed(1));
    this.drawSliceOrgans(v);
    var ok = windowsNow(); Object.keys(self.arcs).forEach(function (k) { self.arcs[k].setAttribute('d', ok.indexOf(k) < 0 ? '' : self.arcPath(k, v)); self.arcs[k].classList.toggle('active', k === w); });
    if (s0) {
      var p = this.pt(s0.p[0], s0.p[1]);
      this.dot.setAttribute('cx', p[0].toFixed(1)); this.dot.setAttribute('cy', p[1].toFixed(1));
      if (pose) {
        var L = 70;
        this.beam.setAttribute('x1', p[0]); this.beam.setAttribute('y1', p[1]);
        this.beam.setAttribute('x2', (p[0] + pose.n[0] * L).toFixed(1));
        this.beam.setAttribute('y2', (p[1] - pose.n[1] * L).toFixed(1));
        /* the indicator, in this cut's own plane: x to the patient's left, y anterior (up).
           Its length shrinks as the indicator turns out of this plane toward the head or the
           feet, so a short arm is itself the honest signal that the answer is elsewhere. */
        var ix = pose.i[0], iy = pose.i[1], inCut = Math.hypot(ix, iy);
        var A = 52 * inCut;
        this.ind.setAttribute('x1', p[0]); this.ind.setAttribute('y1', p[1]);
        this.ind.setAttribute('x2', (p[0] + ix * A).toFixed(1));
        this.ind.setAttribute('y2', (p[1] - iy * A).toFixed(1));
        this.ind.style.opacity = inCut < 0.12 ? 0 : 1;
        /* the same sentence the front view shows, from the same function — the two drawings
           may never word the same probe differently */
        var say = 'indicator → ' + indicatorSay(pose.i);
        this.indLbl.textContent = say;
        /* keep the label inside the viewBox (x from -215 to 215): at the flanks the arm ends
           near the edge and a centred label runs off the drawing. Clamp on the MEASURED width
           rather than on a guess at where the text will reach — the old guess was tuned to a
           shorter wording and clipped this one. */
        var lx = p[0] + ix * (A + 30), ly = p[1] - iy * (A + 30) + 5, lw = 0;
        try { lw = this.indLbl.getComputedTextLength(); } catch (e) { }
        this.indLbl.setAttribute('text-anchor', 'middle');
        this.indLbl.setAttribute('x', clamp(lx, -207 + lw / 2, Math.max(-207 + lw / 2, 207 - lw / 2)).toFixed(1));
        this.indLbl.setAttribute('y', clamp(ly, -200, 155).toFixed(1));
        this.say = say;
      }
    }
    this.svg.setAttribute('aria-label', 'Cross-section at the probe: ' + WIN_LABEL[w] + ', ' +
      Math.round(st.u) + ' mm ' + (st.u >= 0 ? 'toward the front' : 'toward the back') + ' of the window centre line');
  };
  RingUI.prototype.bindPointer = function () {
    var self = this, app = this.app, svg = this.svg, drag = false;
    function from(e) {
      var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      var q = pt.matrixTransform(svg.getScreenCTM().inverse());
      var dx = q.x, dy = -q.y;                       // back to torso-frame offsets from the centre
      var phi = Math.atan2(dx / P.AX, dy / (B.by(app.state.v) + (dy > 0 ? B.bulge(app.state.v) : 0)));
      var W = TTE.WINDOWS[app.win];
      if (!W.side || W.side === 'front') {
        app.set({ u: clamp(P.X0 + P.AX * Math.sin(phi), W.u[0], W.u[1]) });
      } else {
        var u = uForPhi(app.win, phi, app.state.v);
        if (u != null) app.set({ u: u });
      }
    }
    svg.addEventListener('pointerdown', function (e) {
      if (app.locked) return;
      var t = e.target;
      if (t.classList && t.classList.contains('ring-win')) {
        var w = t.getAttribute('data-win');
        if (w !== app.win) { app.setWindow(w); return; }
      }
      if (app.pointerLocked && app.pointerLocked()) return;    // the phone is driving (app.js)
      drag = true; svg.setPointerCapture(e.pointerId); app.beginInteraction(); from(e); e.preventDefault();
    });
    svg.addEventListener('pointermove', function (e) { if (drag) from(e); });
    function end() { if (drag) { drag = false; app.endInteraction(); } }
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  };

  /* ================= from the side =================
     The body cut front-to-back at the probe's own distance from the midline, coloured from the model (Ob.classify). The front
     of the body is on the left, the head at the top. The fan is where the ultrasound plane crosses, or lies in, this cut. */
  var PAL = { skin: [226, 196, 172], fat: [240, 220, 180], muscle: [196, 120, 108], bone: [238, 232, 214], gas: [190, 190, 196], fluid: [40, 92, 150], urine: [214, 190, 70], ut: [206, 112, 118], endo: [240, 176, 170], cerv: [190, 92, 110], ov: [226, 164, 90], plac: [150, 58, 72], amn: [120, 178, 214], fetus: [244, 206, 178], fbone: [250, 248, 240], org: [170, 120, 100], soft: [228, 206, 190], blood: [196, 60, 60], ff: [180, 30, 40] };
  function tint(code) {
    var A = TEE.Anatomy, m = code >> 8, n = A.SIDS[code & 255] || '', M = TEE.Ob.M;
    if (!code) return null;
    if (n.indexOf('FF_') === 0 || n === 'CLOTP') return PAL.ff;
    if (n.indexOf('BLADDER') === 0) return PAL.urine; if (n === 'AMNI') return PAL.amn; if (n.indexOf('PLAC') === 0) return PAL.plac;
    if (m === M.FBONE) return PAL.fbone; if (FET.indexOf(n) >= 0 || n === 'EMB' || n === 'EMB_W' || n === 'EHRT' || n.indexOf('CORD') === 0) return PAL.fetus;
    if (n.indexOf('CERVIX') === 0 || n === 'VAGINA') return PAL.cerv; if (n === 'ENDO' || n.indexOf('GSAC_W') === 0) return PAL.endo; if (n.indexOf('UTERUS') === 0 || n.indexOf('FIB') === 0) return PAL.ut;
    if (n === 'GSAC' || n === 'YOLK' || n === 'CAVF' || n === 'CYST' || n === 'AMN') return PAL.amn; if (n.indexOf('OV') === 0) return PAL.ov; if (n.indexOf('AD') === 0 && n !== 'ADN') return PAL.plac;
    if (n === 'SKIN') return PAL.skin; if (n === 'FAT') return PAL.fat; if (n === 'MUSCLE' || n === 'PSOAS') return PAL.muscle;
    if (m === TEE.Anatomy.MAT.BONE) return PAL.bone; if (m === TEE.Anatomy.MAT.AIR) return PAL.gas; if (m === TEE.Anatomy.MAT.BLOOD || n === 'IVC' || n === 'DAO' || n === 'ILIAC') return PAL.blood;
    if (n.indexOf('LIVER') === 0 || n === 'LTIP' || n.indexOf('KID') === 1 || n.indexOf('SPLEEN') === 0) return PAL.org;
    return PAL.soft;
  }
  function SideUI(host, app) {
    this.app = app; this.host = host; var cv = this.cv = document.createElement('canvas'); cv.className = 'side-cv'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'The body from the side, cut at the probe'); host.appendChild(cv);
    this.img = document.createElement('canvas'); this.sig = ''; this.timer = 0;
  }
  SideUI.prototype.box = function () { var t2 = TEE.Ob.getCase().stage === 't2'; return t2 ? { y0: -118, y1: 190, z0: -424, z1: -70, px: 2.2 } : { y0: -118, y1: 112, z0: -424, z1: -248, px: 1.5 }; };
  SideUI.prototype.paint = function (x) {
    var b = this.box(), W = Math.round((b.y1 - b.y0) / b.px), H = Math.round((b.z1 - b.z0) / b.px), im = new ImageData(W, H), i, j, A = TEE.Anatomy;
    for (j = 0; j < H; j++) for (i = 0; i < W; i++) { var c = tint(A.classify(x, b.y1 - (i + 0.5) * b.px, b.z1 - (j + 0.5) * b.px)), k = (j * W + i) * 4; if (c) { im.data[k] = c[0]; im.data[k + 1] = c[1]; im.data[k + 2] = c[2]; im.data[k + 3] = 255; } }
    this.img.width = W; this.img.height = H; this.img.getContext('2d').putImageData(im, 0, 0); this.b = b;
  };
  SideUI.prototype.update = function (pose) {
    if (this.host.closest('[hidden]') || !pose) return; var self = this, x = Math.round(pose.tip[0] / 4) * 4, sig = caseSig() + x;
    if (sig !== this.sig) { clearTimeout(this.timer); if (!this.b || this.csig !== caseSig()) { this.paint(x); this.sig = sig; this.csig = caseSig(); } else this.timer = setTimeout(function () { self.paint(x); self.sig = sig; self.draw(self.pose); }, 160); }
    this.pose = pose; this.draw(pose);
  };
  SideUI.prototype.draw = function (pose) {
    var cv = this.cv, b = this.b, dpr = window.devicePixelRatio || 1, w = cv.clientWidth; if (!w || !b) return; var h = Math.round(w * (b.z1 - b.z0) / (b.y1 - b.y0));
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + 'px'; }
    var c = cv.getContext('2d'), s = w / (b.y1 - b.y0), X = function (p) { return (b.y1 - p[1]) * s; }, Y = function (p) { return (b.z1 - p[2]) * s; };
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.imageSmoothingEnabled = true; c.drawImage(this.img, 0, 0, w, h);
    var R = pose.R, half = pose.fov / 2 * DEG, D = this.app.imgDepth, k, a, q; c.beginPath();
    for (k = 0; k <= 20; k++) { a = -half + 2 * half * k / 20; q = V.comb(pose.apex, pose.n, Math.cos(a) * (R + D), pose.L, Math.sin(a) * (R + D)); if (k) c.lineTo(X(q), Y(q)); else c.moveTo(X(q), Y(q)); }
    for (k = 20; k >= 0; k--) { a = -half + 2 * half * k / 20; q = V.comb(pose.apex, pose.n, Math.cos(a) * R, pose.L, Math.sin(a) * R); c.lineTo(X(q), Y(q)); }
    c.closePath(); c.fillStyle = 'rgba(227,154,18,.16)'; c.fill(); c.strokeStyle = 'rgba(20,20,20,.85)'; c.lineWidth = 3; c.stroke(); c.strokeStyle = '#f2ae2e'; c.lineWidth = 1.5; c.stroke();
    var f0 = V.comb(pose.apex, pose.n, Math.cos(half) * R, pose.i, -Math.sin(half) * R), f1 = V.comb(pose.apex, pose.n, Math.cos(half) * R, pose.i, Math.sin(half) * R); c.strokeStyle = '#1c2026'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(f0), Y(f0)); c.lineTo(X(f1), Y(f1)); c.stroke();
    c.fillStyle = '#f2ae2e'; c.beginPath(); c.arc(X(f1), Y(f1), 4.5, 0, 2 * Math.PI); c.fill();
    c.font = '600 10px system-ui, sans-serif'; c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.85)'; c.fillStyle = '#1c2026'; [['front', 5, h - 6, 'left'], ['back', w - 5, h - 6, 'right'], ['head', w - 5, 12, 'right']].forEach(function (t) { c.textAlign = t[3]; c.strokeText(t[0], t[1], t[2]); c.fillText(t[0], t[1], t[2]); });
  };

  /* ---------- tilt pad: fan (up/down) and rock (left/right) ---------- */
  function TiltPad(host, app) {
    this.app = app;
    var svg = this.svg = el('svg', { viewBox: '0 0 100 100', class: 'pad-svg', role: 'slider', 'aria-label': 'Tilt pad: left-right rocks the beam toward the feet or the head, up-down fans the plane', tabindex: '0' });
    host.appendChild(svg);
    el('rect', { x: 4, y: 4, width: 92, height: 92, rx: 10, class: 'pad-bg' }, svg);
    el('line', { x1: 50, y1: 8, x2: 50, y2: 92, class: 'pad-axis' }, svg);
    el('line', { x1: 8, y1: 50, x2: 92, y2: 50, class: 'pad-axis' }, svg);
    [20, 35, 65, 80].forEach(function (p) {
      el('line', { x1: p, y1: 47, x2: p, y2: 53, class: 'pad-tick' }, svg);
      el('line', { x1: 47, y1: p, x2: 53, y2: p, class: 'pad-tick' }, svg);
    });
    var tf = el('text', { x: 50, y: 15, class: 'pad-lbl', 'text-anchor': 'middle' }, svg); tf.textContent = 'fan';
    var tr = el('text', { x: 90, y: 46, class: 'pad-lbl', 'text-anchor': 'end' }, svg); tr.textContent = 'rock ▶';
    var tl = el('text', { x: 10, y: 46, class: 'pad-lbl' }, svg); tl.textContent = '◀ rock';
    this.dot = el('circle', { cx: 50, cy: 50, r: 7, class: 'pad-dot' }, svg);
    var drag = false;
    function from(e) {
      var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; var p = pt.matrixTransform(svg.getScreenCTM().inverse());
      var lim = TTE.WINDOWS[app.win].lim;
      app.set({ rock: clamp((p.x - 50) / 42, -1, 1) * lim.rock, fan: clamp((50 - p.y) / 42, -1, 1) * lim.fan });
    }
    svg.addEventListener('pointerdown', function (e) { if (app.pointerLocked ? app.pointerLocked() : app.locked) return; drag = true; svg.setPointerCapture(e.pointerId); app.beginInteraction(); from(e); e.preventDefault(); });
    svg.addEventListener('pointermove', function (e) { if (drag) from(e); });
    function end() { if (drag) { drag = false; app.endInteraction(); } }
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    svg.addEventListener('dblclick', function () { if (!app.locked) app.set({ fan: 0, rock: 0 }, true); });
    svg.addEventListener('keydown', function (e) {
      var f = e.shiftKey ? 0.5 : 2, k = e.key;
      if (k === 'ArrowUp') app.nudge('fan', f); else if (k === 'ArrowDown') app.nudge('fan', -f);
      else if (k === 'ArrowRight') app.nudge('rock', f); else if (k === 'ArrowLeft') app.nudge('rock', -f); else return;
      e.preventDefault(); e.stopPropagation();
    });
  }
  TiltPad.prototype.update = function () {
    var st = this.app.state, lim = TTE.WINDOWS[this.app.win].lim;
    this.dot.setAttribute('cx', 50 + 42 * st.rock / lim.rock);
    this.dot.setAttribute('cy', 50 - 42 * st.fan / lim.fan);
    this.svg.setAttribute('aria-valuetext', 'fan ' + Math.round(st.fan) + ' degrees, rock ' + Math.round(st.rock) + ' degrees');
  };

  /* ---------- press gauge (the suprapubic window only) ---------- */
  function PressGauge(host, app) {
    this.app = app; this.host = host;
    var svg = this.svg = el('svg', { viewBox: '0 0 36 100', class: 'gauge-svg', role: 'slider', 'aria-label': 'Press: how hard the probe is pushed in above the pubis', tabindex: '0' });
    host.appendChild(svg);
    el('rect', { x: 12, y: 6, width: 12, height: 84, rx: 6, class: 'gauge-bg' }, svg);
    this.fill = el('rect', { x: 12, y: 90, width: 12, height: 0, rx: 6, class: 'gauge-fill' }, svg);
    this.handle = el('rect', { x: 6, y: 84, width: 24, height: 10, rx: 4, class: 'gauge-handle' }, svg);
    var drag = false;
    function from(e) {
      var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; var p = pt.matrixTransform(svg.getScreenCTM().inverse());
      var W = TTE.WINDOWS[app.win]; if (!W.press) return;
      app.set({ press: W.press[0] + clamp((90 - p.y) / 84, 0, 1) * (W.press[1] - W.press[0]) });
    }
    svg.addEventListener('pointerdown', function (e) { if (app.pointerLocked ? app.pointerLocked() : app.locked) return; drag = true; svg.setPointerCapture(e.pointerId); app.beginInteraction(); from(e); e.preventDefault(); });
    svg.addEventListener('pointermove', function (e) { if (drag) from(e); });
    function end() { if (drag) { drag = false; app.endInteraction(); } }
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
    svg.addEventListener('keydown', function (e) {
      var f = e.shiftKey ? 1 : 4;
      if (e.key === 'ArrowUp') app.nudge('press', f); else if (e.key === 'ArrowDown') app.nudge('press', -f); else return;
      e.preventDefault(); e.stopPropagation();
    });
  }
  PressGauge.prototype.update = function () {
    var W = TTE.WINDOWS[this.app.win], on = !!W.press;
    this.host.hidden = !on; if (!on) return;
    var f = ((this.app.state.press || 0) - W.press[0]) / (W.press[1] - W.press[0]), h = 84 * f;
    this.fill.setAttribute('y', 90 - h); this.fill.setAttribute('height', h);
    this.handle.setAttribute('y', 84 - h);
    this.svg.setAttribute('aria-valuetext', Math.round(this.app.state.press || 0) + ' mm');
  };

  /* ---------- keyboard ----------
     Arrows slide (up = toward the head; left/right = around the body on a flank window, or
     across the abdomen on the suprapubic one). Q/E rotate, W/S fan, A/D rock, Z/X press,
     1/2/3 pick a window, P position, R reset, L labels, F freeze, [ ] depth. Shift = fine.
     Ignored while typing. */
  function keys(app) {
    document.addEventListener('keydown', function (e) {
      var t = e.target, tag = t && t.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'BUTTON' && e.key === ' ') || (t && t.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var f = e.shiftKey ? 0.5 : 2, k = e.key, handled = true;
      switch (k) {
        case 'ArrowUp': app.nudge('v', f); break;
        case 'ArrowDown': app.nudge('v', -f); break;
        case 'ArrowRight': app.nudge('u', f); break;
        case 'ArrowLeft': app.nudge('u', -f); break;
        case 'q': case 'Q': app.nudge('rot', -f); break;
        case 'e': case 'E': app.nudge('rot', f); break;
        case 'w': case 'W': app.nudge('fan', f); break;
        case 's': case 'S': app.nudge('fan', -f); break;
        case 'a': case 'A': app.nudge('rock', -f); break;
        case 'd': case 'D': app.nudge('rock', f); break;
        case 'z': case 'Z': app.nudge('press', -(e.shiftKey ? 1 : 4)); break;
        case 'x': case 'X': app.nudge('press', e.shiftKey ? 1 : 4); break;
        case '1': case '2': case '3': var wk = windowsNow()[+k - 1]; if (wk) app.setWindow(wk); break;
        case 'm': case 'M': if (app.toggleMmode) app.toggleMmode(); break;
        case 'p': case 'P': if (app.togglePosition) app.togglePosition(); break;
        case 'r': case 'R': app.resetProbe(); break;
        case 'l': case 'L': if (app.toggleLabels) app.toggleLabels(); break;
        case 'f': case 'F': if (app.keyFreeze) app.keyFreeze(); break;
        case '[': case '-': if (app.nudgeDepth) app.nudgeDepth(-10); break;
        case ']': case '=': if (app.nudgeDepth) app.nudgeDepth(10); break;
        case ' ': if (app.keyFreeze) app.keyFreeze(); break;
        default: handled = false;
      }
      if (handled) e.preventDefault();
    });
  }

  TEE.TorsoUI = { TorsoUI: TorsoUI, RingUI: RingUI, SideUI: SideUI, windowsNow: windowsNow, TiltPad: TiltPad, PressGauge: PressGauge, keys: keys,
    WIN_LABEL: WIN_LABEL, WIN_SHORT: WIN_SHORT, POS_LABEL: POS_LABEL, uForPhi: uForPhi,
    indicatorSay: indicatorSay };
})(typeof window !== 'undefined' ? window : globalThis);
