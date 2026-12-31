/* © 2026 Yuriy Bronshteyn. All rights reserved. */
/* obgyn.js — the uterus, ovaries, early pregnancy and fetus, and the CASE that shapes them.

   Everything is authored in the torso frame (mm; +X patient's left, +Y anterior, +Z cranial; midline
   x = -12). Body.classify() asks this file about every point inside the abdominal wall first; what is
   not an ObGyn structure is handed on to Abdomen.classify() (FAST's kidneys, liver bed, bowel, coats).

   GROUND TRUTH DEFINES THE GEOMETRY. A gestational age is turned into a crown-rump length, a head, an
   abdomen and a femur by INVERTING the published dating formulas (Robinson; Hadlock 1984), the shapes
   are built to exactly those sizes, and Measure marks against them. Every number marked (tune) is a
   drawing choice, not a clinical claim. Exposes TEE.Ob. */
(function (G) {
  'use strict';
  var TEE = G.TEE, V = TEE.V, A = TEE.Anatomy, B = TEE.Body, Ab = TEE.Abdomen, Echo = TEE.Echo, MAT = A.MAT, SIDS = A.SIDS, SIDX = A.SIDX;
  var X0 = B.P.X0, PI = Math.PI;

  /* ---------- materials ---------- */
  var M = { FBONE: 45, PLAC: 46, FTIS: 47, FLUNG: 48, FLIV: 49, BRAIN: 50, ENDO: 51, DECID: 52, OVARY: 53, MEMB: 54, FIBR: 55, LACE: 56, CLOT: 57, CERV: 58, FMYO: 59, METAL: 60, SEROSA: 61, PARA: 62 };
  function mat(k, base, tex, pb, ps, pg) {
    MAT['OB_' + k] = M[k]; Echo.BASE[M[k]] = base; Echo.TEX[M[k]] = tex; Echo.PB[M[k]] = pb; Echo.PS[M[k]] = ps; Echo.PG[M[k]] = pg;
  }
  mat('FBONE', 0.92, 0.10, 0.85, 1.2, 0.4);     // fetal bone: bright, and (unlike adult bone) it does not blank the picture behind it
  mat('PLAC', 0.45, 0.22, 0.42, 0.3, 0.7);      // placenta: even, a little brighter than myometrium
  mat('FTIS', 0.40, 0.28, 0.36, 0.4, 0.8);
  mat('FLUNG', 0.36, 0.20, 0.32, 0.2, 0.7);
  mat('FLIV', 0.30, 0.20, 0.27, 0.2, 0.7);
  mat('BRAIN', 0.15, 0.40, 0.13, 0.1, 0.8);
  mat('ENDO', 0.70, 0.20, 0.62, 0.6, 0.6);
  mat('DECID', 0.76, 0.18, 0.68, 0.8, 0.6);     // the bright ring round a gestational sac
  mat('OVARY', 0.27, 0.30, 0.25, 0.3, 0.8);
  mat('MEMB', 0.75, 0.10, 0.60, 1.0, 0.4);
  mat('FIBR', 0.19, 0.35, 0.16, 0.4, 0.9);
  mat('LACE', 0.24, 0.50, 0.20, 0.2, 1.0);
  mat('CLOT', 0.33, 0.45, 0.30, 0.2, 1.0);
  mat('CERV', 0.37, 0.25, 0.33, 0.3, 0.7);
  mat('FMYO', 0.48, 0.20, 0.45, 0.5, 0.6);
  mat('SEROSA', 0.50, 0.20, 0.42, 0.7, 0.6);
  mat('PARA', 0.42, 0.40, 0.37, 0.15, 0.9);     // fat and loose tissue beside the uterus
  mat('METAL', 1.0, 0.05, 1.0, 1.6, 0.3);

  /* ---------- structures ---------- */
  var S = {};
  function reg(id, name, label, min) {
    if (!(id in SIDX)) { SIDX[id] = SIDS.length; SIDS.push(id); }
    S[id] = SIDX[id];
    if (name) A.NAMES[id] = name;
    if (label && Echo.LABELLED.indexOf(id) < 0) Echo.LABELLED.push(id);
    if (label && min) LMIN[id] = min;
  }
  var LMIN = {};
  [['UTERUS', 'Uterus', 1], ['UTERUS_W'], ['ENDO', 'Endometrium', 1], ['CAVF', 'Intracavitary fluid', 1], ['CERVIX', 'Cervix', 1], ['CERVIX_S'], ['VAGINA', 'Vagina', 1],
    ['GSAC', 'Gestational sac', 1], ['GSAC_W'], ['YOLK', 'Yolk sac', 1], ['YOLK_W'], ['EMB', 'Embryo', 1], ['EMB_W'], ['EHRT', 'Embryo heart', 0], ['AMN', 'Amnion', 0], ['SCH', 'Subchorionic hematoma', 1], ['MOLE', 'Cystic tissue', 1], ['MOLE_S'],
    ['OVR', 'R ovary', 1], ['OVR_S'], ['OVL', 'L ovary', 1], ['OVL_S'], ['ILIAC', 'Iliac vessel', 1], ['CYST', 'Ovarian cyst', 1], ['CYST_W'], ['ADN', 'Adnexal fat', 0], ['ADM', 'Adnexal mass', 1], ['ADM_W'], ['ADY', 'Extrauterine yolk sac', 1], ['ADY_W'], ['ADE', 'Extrauterine embryo', 1],
    ['FIB', 'Fibroid', 1], ['FIB_W'], ['IUD', 'IUD', 1], ['CLOTP', 'Clot', 1],
    ['PLAC', 'Placenta', 1], ['PLAC_S'], ['AMNI', 'Amniotic fluid', 1], ['CORD', 'Cord', 1], ['CORD_S'],
    ['FHEAD', 'Skull', 1], ['FBRAIN', 'Brain', 0], ['FALX', 'Midline echo', 1], ['CSP', 'Cavum', 1], ['THAL', 'Thalamus', 1], ['LVENT', 'Ventricle', 0], ['FFACE', 'Face', 0], ['CEREB', 'Cerebellum', 1],
    ['FBODY', 'Fetal body', 0], ['FSPINE', 'Fetal spine', 1], ['FRIBS', 'Fetal ribs', 0], ['FLUNG', 'Fetal lung', 0], ['FHRT', 'Fetal heart', 1], ['FCHAM', 'Heart chambers', 0], ['FLIVER', 'Fetal liver', 1], ['FSTOM', 'Stomach bubble', 1], ['FUV', 'Umbilical vein', 1], ['FBLAD', 'Fetal bladder', 1], ['FKID', 'Fetal kidney', 0],
    ['FEMUR', 'Femur', 1], ['FLIMB', 'Limb', 0], ['FLONG', 'Long bone', 0]
  ].forEach(function (s) { reg(s[0], s[1], s[2]); });
  function code(m, s) { return m * 256 + S[s]; }
  var FL = MAT.FLUID, GB = MAT.GBRIGHT, SOFTC = MAT.SOFT * 256 + SIDX.SOFT;

  /* ---------- dating and growth (published formulas; see SOURCES.md) ---------- */
  var Bio = {
    /* Hadlock 1984, cm -> weeks */
    gaBPD: function (mm) { var c = mm / 10; return 9.54 + 1.482 * c + 0.1676 * c * c; },
    gaHC: function (mm) { var c = mm / 10; return 8.96 + 0.540 * c + 0.0003 * c * c * c; },
    gaAC: function (mm) { var c = mm / 10; return 8.14 + 0.753 * c + 0.0036 * c * c; },
    gaFL: function (mm) { var c = mm / 10; return 10.35 + 2.460 * c + 0.170 * c * c; },
    /* Robinson 1975, mm -> weeks */
    gaCRL: function (mm) { return (8.052 * Math.sqrt(1.037 * mm) + 23.73) / 7; },
    invert: function (f, ga) { var lo = 0, hi = 420, i, m; for (i = 0; i < 50; i++) { m = (lo + hi) / 2; if (f(m) < ga) lo = m; else hi = m; } return (lo + hi) / 2; },
    fmt: function (w) { var d = Math.round(w * 7); return Math.floor(d / 7) + 'w' + (d % 7) + 'd'; }
  };
  /* piecewise-linear tables */
  function lin(t, x) { var i; if (x <= t[0][0]) return t[0][1]; for (i = 1; i < t.length; i++) if (x <= t[i][0]) { var a = t[i - 1], b = t[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return t[t.length - 1][1]; }
  var YOLK_D = [[5.5, 3], [6, 3.6], [7, 4.4], [8, 5], [10, 5.8], [11, 5.4], [12, 4.6]];
  /* corpus: length, half-width, half-depth by week (tune) */
  var CORP_L = [[0, 47], [5, 50], [6, 54], [7, 59], [8, 66], [9, 74], [10, 83], [11, 93], [12, 103], [14, 122], [16, 132], [20, 190], [24, 224], [28, 256], [32, 282], [36, 300]];
  var CORP_W = [[0, 24], [5, 26], [6, 29], [7, 33], [8, 37], [9, 41], [10, 45], [11, 50], [12, 55], [14, 60], [16, 64], [20, 78], [24, 89], [28, 99], [32, 107], [36, 114]];
  var CORP_D = [[0, 19], [5, 21], [6, 23], [7, 26], [8, 29], [9, 33], [10, 36], [11, 40], [12, 44], [14, 47], [16, 49], [20, 57], [24, 62], [28, 67], [32, 72], [36, 77]];

  /* ---------- the case ---------- */
  var CASE = { stage: 't1', ga: 8, finding: 'normal', version: 'ante', bladder: 'full', lie: 'cephalic', placenta: 'posterior', fluid: 'normal', fhr: 'normal', free: 'none' };
  var STAGES = {
    np: { name: 'Not pregnant', ga: [0], findings: ['normal', 'retro', 'iud', 'fibroid', 'thick', 'cyst', 'hemcyst', 'torsion'] },
    t1: { name: 'First trimester', ga: [5, 5.5, 6, 7, 8, 9, 10, 11, 12], findings: ['normal', 'sac', 'eplcrl', 'eplmsd', 'pul', 'ectopic', 'ruptured', 'interstitial', 'twins', 'sch', 'mole'] },
    t2: { name: 'Second and third trimester', ga: [16, 20, 24, 28, 32, 36], findings: ['normal'] }
  };
  var FINDINGS = {
    normal: 'Normal', retro: 'Retroverted uterus', iud: 'IUD', fibroid: 'Fibroid', thick: 'Thick endometrium', cyst: 'Simple ovarian cyst', hemcyst: 'Hemorrhagic cyst', torsion: 'Enlarged ovary (torsion pattern)',
    sac: 'Empty sac (probable IUP)', eplcrl: 'Embryo without cardiac activity', eplmsd: 'Large empty sac', pul: 'Nothing seen (PUL)', ectopic: 'Tubal ectopic', ruptured: 'Ectopic with free fluid', interstitial: 'Interstitial ectopic', twins: 'Twins', sch: 'Subchorionic hematoma', mole: 'Molar pregnancy'
  };

  /* ---------- the model (rebuilt by setCase) ---------- */
  var U = null;      // the uterus: curve, corpus, cervix
  var MD = {};       // everything else
  var PH = 0;        // heart phase 0..1 (display only; scoring always sees phase 0)

  function curve(p0, p1, p2, n) {                  // quadratic Bezier in the sagittal plane, resampled by arc length: points [y, z]
    var raw = [], i, t, len = [0];
    for (i = 0; i <= 80; i++) { t = i / 80; raw.push([(1 - t) * (1 - t) * p0[0] + 2 * t * (1 - t) * p1[0] + t * t * p2[0], (1 - t) * (1 - t) * p0[1] + 2 * t * (1 - t) * p1[1] + t * t * p2[1]]); if (i) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1])); }
    var L = len[80], out = [], k = 0;
    for (i = 0; i <= n; i++) { var s = L * i / n; while (k < 79 && len[k + 1] < s) k++; var f = (s - len[k]) / ((len[k + 1] - len[k]) || 1); out.push([raw[k][0] + (raw[k + 1][0] - raw[k][0]) * f, raw[k][1] + (raw[k + 1][1] - raw[k][1]) * f]); }
    return { p: out, L: L, n: n };
  }
  /* nearest point on a curve: q.s 0..1, q.dn signed distance (+ = the anterior side), q.over how far past an end */
  var Q = { s: 0, dn: 0, over: 0 };
  function project(C, y, z) {
    var p = C.p, n = C.n, best = 1e18, bi = 0, i, d, a, b;
    for (i = 0; i <= n; i++) { a = y - p[i][0]; b = z - p[i][1]; d = a * a + b * b; if (d < best) { best = d; bi = i; } }
    var i0 = bi === 0 ? 0 : bi === n ? n - 1 : null;
    if (i0 == null) { a = p[bi - 1]; b = p[bi + 1]; i0 = (y - a[0]) * (y - a[0]) + (z - a[1]) * (z - a[1]) < (y - b[0]) * (y - b[0]) + (z - b[1]) * (z - b[1]) ? bi - 1 : bi; }
    a = p[i0]; b = p[i0 + 1]; var ty = b[0] - a[0], tz = b[1] - a[1], l2 = ty * ty + tz * tz, l = Math.sqrt(l2), t = ((y - a[0]) * ty + (z - a[1]) * tz) / l2;
    Q.over = 0; if (bi === 0 && t < 0) Q.over = -t * l; if (bi === n && t > 1) Q.over = (t - 1) * l;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    Q.s = (i0 + t) / n; Q.dn = ((y - a[0]) * tz - (z - a[1]) * ty) / l;       // + toward the front when the curve runs upward
    return Q;
  }
  function onCurve(C, s) {                         // { p:[y,z], t:[ty,tz] }
    var f = Math.max(0, Math.min(0.9999, s)) * C.n, i = Math.floor(f), a = C.p[i], b = C.p[i + 1], g = f - i, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return { p: [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g], t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
  }
  /* egg profile: 1 at sm, 0 at both ends */
  function egg(s, sm) { if (s <= 0 || s >= 1) return 0; var e = s < sm ? (sm - s) / sm : (s - sm) / (1 - sm); return Math.sqrt(1 - e * e); }
  /* scaled radius of a shell `inset` mm inside the corpus surface (1 on it) */
  function corpQ(s, dx, dn, inset) {
    var L = U.C.L, t = (s * L - inset) / (L - 2 * inset), f = egg(t, U.sm); if (f <= 0) return 9;
    var w = (U.W - inset) * f, d = (U.D - inset) * f;
    var q = Math.sqrt(dx * dx / (w * w) + dn * dn / (d * d));
    return U.K ? q / hug(t, Math.atan2(dx / w, dn / d)) : q;
  }
  /* THE UTERUS HUGS ITS CONTENTS. With little fluid the wall does not stay an egg: it falls onto the fetus. U.K is a
     table over (length, angle) of how far the wall is drawn in from the egg (1 = not at all), built by conform() */
  var KS = 28, KA = 36;
  function hug(t, ang) {
    var a = (ang / (2 * PI) + 1) % 1 * KA, i = Math.max(0, Math.min(KS - 0.001, t * KS)), i0 = Math.floor(i), j0 = Math.floor(a) % KA, j1 = (j0 + 1) % KA, fi = i - i0, fj = a - Math.floor(a), K = U.K;
    var p = K[i0], q = K[i0 + 1]; return (p[j0] * (1 - fj) + p[j1] * fj) * (1 - fi) + (q[j0] * (1 - fj) + q[j1] * fj) * fi;
  }
  function conform(slack) {
    U.K = null; if (!F || slack == null) return;
    var i, j, k, R = [], base = [], x, s, L = U.C.L, w = U.wall;
    for (i = 0; i <= KS; i++) {
      R.push([]); base.push([]); s = Math.max(0.012, Math.min(0.988, i / KS)); var st = (w + s * (L - 2 * w)) / L, o = onCurve(U.C, st), f = egg(s, U.sm);
      for (j = 0; j < KA; j++) {
        var a = 2 * PI * j / KA, dx = (U.W - w) * f * Math.sin(a), dn = (U.D - w) * f * Math.cos(a), h = Math.hypot(dx, dn), hit = 0, add = 0;
        for (k = h; k > 0; k -= 2.5) { x = k / h; if (fetusHit(X0 + dx * x, o.p[0] + o.t[1] * dn * x, o.p[1] - o.t[0] * dn * x)) { hit = k; break; } }
        if (MD.pl) { var e2 = Math.pow(X0 + dx - MD.pl.c[0], 2) + Math.pow(o.p[0] + o.t[1] * dn - MD.pl.c[1], 2) + Math.pow(o.p[1] - o.t[0] * dn - MD.pl.c[2], 2); if (e2 < MD.pl.r2) add = MD.pl.th * Math.pow(1 - e2 / MD.pl.r2, 0.36); }
        R[i].push(hit + add); base[i].push(h);
      }
    }
    for (k = 0; k < 2; k++) {                      // the wall bridges hollows: widen, then smooth
      var g = R.map(function (r) { return r.slice(); });
      for (i = 0; i <= KS; i++) for (j = 0; j < KA; j++) { var m = 0; for (var u = -1; u <= 1; u++) for (var v = -2; v <= 2; v++) { var ii = i + u; if (ii < 0 || ii > KS) continue; m = Math.max(m, R[ii][(j + v + KA) % KA] - 3 * Math.abs(v) - 4 * Math.abs(u)); } g[i][j] = m; }
      R = g;
    }
    var K = R.map(function (r, i2) { return r.map(function (q, j2) { return Math.min(1, Math.max(0.34, (q + slack) / Math.max(1, base[i2][j2]))); }); });
    for (k = 0; k < 3; k++) K = K.map(function (r, i2) { return r.map(function (q, j2) { var a0 = K[Math.max(0, i2 - 1)][j2], b0 = K[Math.min(KS, i2 + 1)][j2]; return (2 * q + a0 + b0 + r[(j2 + 1) % KA] + r[(j2 + KA - 1) % KA]) / 6; }); });
    U.K = K;
  }
  function surfPt(s, ang, inset) {                 // a point on the shell `inset` mm inside the corpus; ang 0 = front, PI = back, PI/2 = patient's left
    var L = U.C.L, st = (inset + s * (L - 2 * inset)) / L, o = onCurve(U.C, st), f = egg(s, U.sm), w = (U.W - inset) * f, d = (U.D - inset) * f; if (U.K) { var kk = hug(s, ang); w *= kk; d *= kk; }
    var dn = d * Math.cos(ang), dx = w * Math.sin(ang);
    return [X0 + dx, o.p[0] + o.t[1] * dn, o.p[1] - o.t[0] * dn];
  }

  /* ellipsoids and rods */
  function ell(c, ax, r) { return { c: c, a: ax, r: r, b: Math.max(r[0], r[1], r[2]) + 0.01 }; }
  function eq(e, x, y, z) {
    var dx = x - e.c[0], dy = y - e.c[1], dz = z - e.c[2]; if (dx * dx + dy * dy + dz * dz > e.b * e.b) return 9;
    var a = e.a, p = (dx * a[0][0] + dy * a[0][1] + dz * a[0][2]) / e.r[0], q = (dx * a[1][0] + dy * a[1][1] + dz * a[1][2]) / e.r[1], s = (dx * a[2][0] + dy * a[2][1] + dz * a[2][2]) / e.r[2];
    return Math.sqrt(p * p + q * q + s * s);
  }
  function edep(e, x, y, z, q) { var d = Math.hypot(x - e.c[0], y - e.c[1], z - e.c[2]); return q < 1e-3 ? e.b : d * (1 / q - 1); }       // depth inside the surface
  var AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  function rodD(r, x, y, z) {                      // distance to a rod's axis; RT = position along it (0..1), outside the ends = beyond
    var px = x - r.a[0], py = y - r.a[1], pz = z - r.a[2], t = (px * r.d[0] + py * r.d[1] + pz * r.d[2]) / r.L2, u = t < 0 ? 0 : t > 1 ? 1 : t;
    RT = t; var ex = px - r.d[0] * u, ey = py - r.d[1] * u, ez = pz - r.d[2] * u; return Math.sqrt(ex * ex + ey * ey + ez * ez);
  }
  var RT = 0;
  function rod(a, b) { var d = V.sub(b, a); return { a: a, d: d, L2: V.dot(d, d) || 1e-6, end: b }; }
  function hash(i, j, k) { var h = (i * 374761393 + j * 668265263 + k * 1274126177) | 0; h = ((h ^ (h >>> 13)) * 1274126177) | 0; return ((h ^ (h >>> 16)) & 1023) / 1023; }
  function wob(x, y, z) { return Math.sin(0.19 * x + 1.3 * Math.sin(0.11 * z)) * 0.6 + Math.sin(0.23 * z + 0.16 * y) * 0.4; }

  /* bladder (FAST's three fillings; the pregnant uterus indents it) */
  var BL = null;

  var GROW = null, PL_TH = [[14, 16], [20, 21], [28, 28], [36, 34]];
  var DVP_GOAL = { oligo: 14, normal: 50, poly: 100 };                 // mm (tune): below 2 cm, within 2 to 8 cm, above 8 cm
  function growKey(c) { return [c.ga, c.lie, c.placenta, c.fluid].join('/'); }
  function growOf(c) { return GROW || (TEE.GROWTH && TEE.GROWTH[growKey(c)]) || [0.1, null]; }
  function buildUterus(c) {
    var ga = c.stage === 'np' ? 0 : c.ga, retro = c.stage !== 't2' && (c.version === 'retro' || c.finding === 'retro');
    var L = lin(CORP_L, ga), W = lin(CORP_W, ga), D = lin(CORP_D, ga), f;
    if (c.finding === 'pul' || c.finding === 'ectopic' || c.finding === 'ruptured' || c.finding === 'interstitial') { L = 52; W = 27; D = 21; }
    if (c.finding === 'twins') { W *= 1.35; L *= 1.05; }
    if (c.finding === 'mole') { L *= 1.25; W *= 1.2; D *= 1.2; }
    U = { ga: ga, W: W, D: D, sm: 0.62, wall: ga >= 14 ? lin([[14, 9], [20, 7], [36, 5]], ga) : 0 };
    var I, E, F, mid;
    if (ga >= 14) {
      /* the uterus is only as wide and deep as its contents: the fetus, the placenta and the fluid. How far it is
         stretched round them (g) is solved so that the deepest vertical pocket comes out at the case's value
         (js/growth.js, generated by tools/growth.js) */
      var b0 = Bio.invert(Bio.gaBPD, ga), r0 = Math.max(Bio.invert(Bio.gaAC, ga) / (2 * PI), b0 / 2 + 2), pt = c.placenta === 'anterior' || c.placenta === 'posterior' ? lin(PL_TH, ga) : 4;
      var gw = growOf(c), g = gw[0];
      U.W = (r0 * 1.50 + U.wall + 3) * (1 + 0.8 * g); U.D = (r0 + pt / 2 + U.wall + 3) * (1 + g); if (c.lie === 'transverse') U.W = Math.max(U.W, (1.08 * b0 + 0.06 * b0 + 0.86 * b0) + U.wall + 2);
      U.sm = 0.52;
      I = [-40, -374]; E = [-50, -407];
      var yc = -9 + U.D, top = I[1] + L * 0.95;
      F = [yc + 6, top]; mid = [yc + 0.10 * U.D, I[1] + 0.32 * (top - I[1])];
      U.C = curve(I, mid, F, 48);
    } else {
      var full = c.bladder === 'full', half = c.bladder === 'half';
      I = retro ? [-34, -373] : [-38, -373]; E = retro ? [-46, -401] : [-47, -401];
      var ang = retro ? -62 : full ? 17 : half ? 38 : 56;       // the corpus leans forward by this many degrees; a full bladder pushes it upright (tune)
      if (ga > 9 && !retro) ang = Math.min(ang, 56 - (ga - 9) * 9);
      if (retro && ga > 8) ang = -62 + (ga - 8) * 12;
      ang *= V.DEG; f = [Math.sin(ang), Math.cos(ang)];
      F = [I[0] + f[0] * L, I[1] + f[1] * L];
      mid = [I[0] + f[0] * L * 0.45 - (retro ? -1 : 1) * 3, I[1] + f[1] * L * 0.45 + 3];
      U.C = curve(I, mid, F, 24);
    }
    U.I = [X0, I[0], I[1]]; U.E = [X0, E[0], E[1]]; U.F = [X0, F[0], F[1]]; U.retro = retro;
    U.cv = rod([X0, E[0], E[1]], [X0, I[0] + (I[0] - E[0]) * 0.18, I[1] + (I[1] - E[1]) * 0.18]);
    // a box for quick rejection
    var y0 = 1e9, y1 = -1e9, z1 = -1e9; U.C.p.forEach(function (p) { y0 = Math.min(y0, p[0]); y1 = Math.max(y1, p[0]); z1 = Math.max(z1, p[1]); });
    U.box = [y0 - U.D, y1 + U.D, z1 + 6]; U.top = z1;
  }
  /* the pregnant belly: how far the skin must stand out to leave the abdominal wall in front of the uterus */
  function buildBulge(c) {
    if (U.ga < 14) { B.setBulge(null); return; }
    B.setBulge(null);
    var h = [], z0 = -404, st = 4, n = 90, i, j, s;
    for (i = 0; i < n; i++) h.push(0);
    for (s = 0.02; s < 1; s += 0.02) { var p = surfPt(s, 0, 0); i = Math.round((p[2] - z0) / st); if (i >= 0 && i < n) h[i] = Math.max(h[i], p[1] + 25 - (B.P.YC + B.by(p[2]))); }
    for (j = 0; j < 5; j++) for (i = 1; i < n - 1; i++) if (h[i] === 0) h[i] = Math.max(0, (h[i - 1] + h[i + 1]) / 2 - 1);
    var g = h.slice(), k;
    for (i = 0; i < n; i++) { var a = 0, w = 0; for (k = -8; k <= 8; k++) { j = i + k; if (j < 0 || j >= n) continue; var ww = Math.exp(-k * k / 24); a += ww * Math.max(0, h[j]); w += ww; } g[i] = Math.max(a / w, h[i] > 0 ? h[i] - 2 : 0); }
    for (j = 0; j < 2; j++) { h = g.slice(); for (i = 1; i < n - 1; i++) g[i] = (h[i - 1] + 2 * h[i] + h[i + 1]) / 4; }
    B.setBulge({ z0: z0, step: st, h: g });
  }

  function sacAt(cx, s, off, msd, long) {          // a gestational sac in the cavity: a flattened egg along the uterus
    var o = onCurve(U.C, s), T = [0, o.t[0], o.t[1]], N = [0, o.t[1], -o.t[0]], r = msd / 2;
    var c = [X0 + cx, o.p[0] + N[1] * off, o.p[1] + N[2] * off], lg = long || 1.22;
    return ell(c, [T, [1, 0, 0], N], [r * lg, r * 1.04, r * 3 / (1) - r * lg - r * 1.04]);      // the three diameters average exactly the MSD
  }
  /* an embryo / early fetus of a given CRL inside a sac; its long axis lies oblique to the uterus so that the CRL plane has to be found */
  function embryoIn(sac, crl, twist, act, ga) {
    var T = sac.a[0], X = sac.a[1], N = sac.a[2], a = twist * V.DEG;
    var d = V.norm(V.add(V.mul(T, Math.cos(a)), V.mul(X, Math.sin(a)))), w = V.cross(N, d);
    var e = { crl: crl, d: d, n: N, w: w, act: act, big: ga >= 9 }, c = V.add(sac.c, V.mul(N, -Math.max(0, sac.r[2] - Math.max(2.2, crl * 0.24)) * 0.35));
    e.c = c; var h = crl / 2;
    if (!e.big) {
      e.body = ell(c, [d, w, N], [h, Math.max(1.5, crl * 0.24), Math.max(1.4, crl * 0.23)]);
      e.heart = ell(V.add(c, V.mul(d, crl * 0.06)), [d, w, N], [Math.max(1, crl * 0.11), Math.max(0.9, crl * 0.1), Math.max(0.9, crl * 0.1)]);
      e.parts = [e.body];
    } else {
      var hr = crl * 0.21, tr = crl * 0.165;
      e.head = ell(V.add(c, V.mul(d, h - hr * 1.08)), [d, w, N], [hr * 1.08, hr * 1.0, hr * 0.92]);
      e.body = ell(V.add(c, V.mul(d, -h + crl * 0.32)), [d, w, N], [crl * 0.32, tr, tr]);
      e.heart = ell(V.add(c, V.add(V.mul(d, crl * 0.045), V.mul(w, crl * 0.03))), [d, w, N], [crl * 0.062, crl * 0.058, crl * 0.058]);
      e.parts = [e.head, e.body];
      e.limbs = [];
      [[-0.02, 1], [-0.30, 1]].forEach(function (q) {
        [1, -1].forEach(function (sg) {
          var p0 = V.add(c, V.add(V.mul(d, crl * q[0]), V.add(V.mul(w, crl * 0.10), V.mul(N, sg * crl * 0.09)))), p1 = V.add(p0, V.add(V.mul(w, crl * 0.17), V.add(V.mul(d, crl * 0.05), V.mul(N, sg * crl * 0.02))));
          e.limbs.push({ r: rod(p0, p1), t: crl * 0.035 });
        });
      });
    }
    if (ga >= 7 && ga < 12) e.amn = ell(V.add(c, V.mul(N, crl * 0.05)), [d, w, N], [Math.min(sac.r[0] * 0.92, h * 1.12 + 2.5), Math.min(sac.r[1] * 0.9, h * 0.75 + 2.5), Math.min(sac.r[2] * 0.93, h * 0.62 + 2)]);
    return e;
  }

  function buildEarly(c) {
    var ga = c.ga, F = c.finding, msd = Math.max(4, ga * 7 - 30), crl = ga >= 5.99 ? Bio.invert(Bio.gaCRL, ga) : 0, fhr = c.fhr;
    MD.sacs = []; MD.emb = []; MD.yolks = []; MD.endo = null;
    if (F === 'pul' || F === 'ectopic' || F === 'ruptured' || F === 'interstitial') { MD.endo = { half: 6.5, w: 12, fluid: F === 'ectopic' || F === 'ruptured' ? 2.0 : 0 }; }
    if (F === 'interstitial') {
      var o = onCurve(U.C, 0.80), R = 8 + (ga - 5) * 2.2, cx = -(U.W * 0.93), s1 = ell([X0 + cx, o.p[0], o.p[1]], AX, [R, R * 0.9, R]);
      s1.inter = true; MD.sacs.push(s1); MD.interR = R;
      if (ga >= 6) { MD.emb.push(embryoIn(s1, Math.min(crl, R * 1.2), 20, fhr !== 'absent', Math.min(ga, 8))); }
      MD.yolks.push(ell([s1.c[0] - R * 0.42, s1.c[1] + R * 0.3, s1.c[2] + R * 0.35], AX, [2.2, 2.2, 2.2]));
    } else if (F === 'mole') {
      var m = onCurve(U.C, 0.58); MD.mole = { inset: 11 }; MD.moleC = [X0, m.p[0], m.p[1]];
    } else if (F !== 'pul' && F !== 'ectopic' && F !== 'ruptured') {
      if (F === 'eplmsd') msd = Math.max(27, msd);
      if (F === 'sac') msd = Math.min(msd, 12);
      var off = msd < 14 ? -3.2 : 0, lg = ga >= 11 ? 1.42 : ga >= 9 ? 1.30 : 1.22, list = F === 'twins' ? [-1, 1] : [0];
      if (F === 'eplcrl' && crl < 8) crl = 8;
      list.forEach(function (sg) {
        var md = F === 'twins' ? msd * 0.86 : msd, sc = sacAt(sg * (md * 0.52 + 3.2), F === 'twins' ? 0.62 : 0.64, off, md, lg); MD.sacs.push(sc);
        if (F !== 'sac' && F !== 'eplmsd') {
          if (crl > 0) MD.emb.push(embryoIn(sc, crl, sg ? sg * 12 : 32, !(F === 'eplcrl' || fhr === 'absent'), ga));
          if (ga >= 5.5) {
            var yr = lin(YOLK_D, ga) / 2, e = MD.emb[MD.emb.length - 1], yc;
            if (e) yc = V.add(sc.c, V.add(V.mul(e.w, -(sc.r[1] - yr - 2.5) * (ga < 7 ? 0.55 : 0.84)), V.mul(e.d, (ga < 7 ? 0.55 : 0.2) * sc.r[0] * (ga < 7 ? 0.5 : 1))));
            else yc = V.add(sc.c, V.mul(sc.a[0], sc.r[0] * 0.3));
            if (ga < 11.5) MD.yolks.push(ell(yc, AX, [yr, yr, yr]));
          }
        }
      });
      if (F === 'sch') { var s0 = MD.sacs[0]; MD.sch = ell(V.add(s0.c, V.add(V.mul(s0.a[0], -s0.r[0] * 0.62), V.mul(s0.a[2], s0.r[2] * 0.55))), s0.a, [s0.r[0] * 0.75, s0.r[1] * 0.8, s0.r[2] * 0.62]); }
    }
    if (F === 'ectopic' || F === 'ruptured') {
      var ov = MD.ovR, mc = [X0 - U.W - 11, ov.c[1] + 2, ov.c[2] + 21], big = F === 'ruptured';
      MD.adm = big ? ell(mc, V.frame([0.9, 0.2, -0.3], [0, 1, 0]), [21, 14, 15]) : ell(mc, AX, [11.5, 10.5, 11]);
      MD.adm.kind = big ? 'complex' : 'ring';
      MD.adm.sac = ell(mc, AX, big ? [6, 5, 5.5] : [7.2, 6.3, 6.8]);
      if (!big) { MD.adm.y = ell([mc[0] - 2.6, mc[1] + 1.4, mc[2] + 1.6], AX, [2.1, 2.1, 2.1]); if (ga >= 6) MD.adm.e = embryoIn(ell(mc, AX, [6, 6, 6]), Math.min(crl, 8), 90, fhr !== 'absent', Math.min(ga, 8)); }
    }
  }

  /* ---------- the fetus from 14 weeks ---------- */
  var F = null;
  var TR = [[0, 0.40], [0.07, 0.72], [0.18, 0.88], [0.34, 0.96], [0.52, 1.0], [0.68, 0.98], [0.82, 0.86], [0.92, 0.62], [0.97, 0.38], [1, 0.0]];     // trunk radius along its length, x abdominal radius (tune)
  function buildFetus(c) {
    F = null; if (c.stage !== 't2') return;
    var ga = c.ga, bpd = Bio.invert(Bio.gaBPD, ga), hc = Bio.invert(Bio.gaHC, ga), ac = Bio.invert(Bio.gaAC, ga), fl = Bio.invert(Bio.gaFL, ga);
    var sk = 1.2 + 0.022 * bpd, sL = (bpd + sk) / 2, sA = hc / PI - sL, sC = bpd * 0.54, r = ac / (2 * PI), TL = 1.72 * bpd;
    var lie = c.lie, Cd, Ad;
    if (lie === 'breech') { Cd = [0.05, 0.06, 1]; Ad = [-1, 0, 0]; } else if (lie === 'transverse') { Cd = [-1, 0, 0.06]; Ad = [0, 0, -1]; } else { Cd = [0.05, -0.18, -1]; Ad = [-1, 0, 0]; }
    var o = V.norm(Cd), a = V.perp(Ad, o), l = V.cross(a, o);          // cranial, ventral, fetal left
    /* where it lies: on the back wall of the uterus (she is supine), head low when cephalic */
    var whole = 2 * sC + 0.12 * bpd + TL, cen;
    var m = onCurve(U.C, 0.52), hd = U.D - U.wall, pb = c.placenta === 'posterior' ? MD.pl.th : 0, pf = c.placenta === 'anterior' ? MD.pl.th : 0;
    /* she lies on her back: the fetus rests on whatever is behind it, a few mm of fluid between */
    var sink = Math.max(-0.2 * hd, Math.min(hd - pb - Math.max(r, sL) - 4, hd * 0.55));
    if (pf && hd - sink > 0) sink = Math.max(sink, Math.min(hd - r - 3, pf * 0.4));
    if (lie === 'transverse') { cen = [X0, m.p[0] - m.t[1] * sink, m.p[1] + 4]; }
    else cen = [X0, m.p[0] - m.t[1] * sink, m.p[1] + 1];
    var vertex = V.add(cen, V.mul(o, whole / 2)), Hc = V.sub(vertex, V.mul(o, sC));
    if (lie === 'cephalic') Hc[1] = Math.min(Hc[1], onCurve(U.C, 0.20).p[0] + 10);      // the head follows the lower segment backward
    var nk = V.sub(Hc, V.mul(o, sC * 0.92 + 0.10 * bpd));                // top of the trunk
    var top = V.sub(V.add(cen, V.mul(o, whole / 2 - 2 * sC - 0.12 * bpd)), V.mul(a, 0.10 * r)); top[0] += 0.06 * r;
    F = { ga: ga, bpd: bpd, hc: hc, ac: ac, fl: fl, sk: sk, sL: sL, sA: sA, sC: sC, r: r, TL: TL, C: o, A: a, L: l, Hc: Hc, T0: top, nk: rod(Hc, top), lie: lie };
    function at(t, av, lv) { var p = V.add(top, V.mul(o, -t * TL)); return V.add(p, V.add(V.mul(a, av * r), V.mul(l, lv * r))); }
    F.at = at; F.acT = 0.52; F.ac0 = at(0.52, 0, 0); F.hT = 0.30;
    // the heart: apex 45 degrees to the fetal left, filling about a third of the chest
    var h1 = V.norm(V.add(V.mul(a, 0.72), V.mul(l, 0.70))), h2 = V.cross(o, h1); if (V.dot(h2, l) < 0) h2 = V.mul(h2, -1);
    var hr = 0.47 * r; F.H = { c: at(0.30, 0.10, 0.12), h1: h1, h2: h2, h3: o, r: hr, b: hr * 1.3 };
    F.stom = ell(at(0.52, 0.02, 0.46), [a, l, o], [0.24 * r, 0.17 * r, 0.2 * r]);
    F.uv = [rod(at(0.525, 0.50, 0), at(0.52, 0.10, -0.04)), rod(at(0.52, 0.10, -0.04), at(0.52, -0.05, -0.28))];
    F.blad = ell(at(0.86, 0.22, 0), [a, l, o], [0.2 * r, 0.19 * r, 0.22 * r]);
    F.kid = [ell(at(0.67, -0.42, 0.36), [o, l, a], [0.36 * r, 0.2 * r, 0.2 * r]), ell(at(0.67, -0.42, -0.36), [o, l, a], [0.36 * r, 0.2 * r, 0.2 * r])];
    // limbs: thighs flexed on the belly, knees bent; arms folded in front of the chest
    F.bones = []; F.limbs = [];
    var lr = 0.026 * fl + 0.8;
    function limb(p, q, sid, th) { var k = rod(p, q); k.sid = sid; k.rad = sid === 'FEMUR' ? lr : lr * 0.85; F.bones.push(k); F.limbs.push({ r: rod(p, q), t: th }); return k; }
    [1, -1].forEach(function (sg) {
      var hip = at(0.88, 0.22, sg * 0.52), fd = V.norm(V.add(V.mul(a, 0.80), V.add(V.mul(o, 0.58), V.mul(l, sg * 0.05)))), knee = V.add(hip, V.mul(fd, fl));
      var fem = limb(hip, knee, 'FEMUR', 0.25 * r); if (sg < 0 === V.dot(l, [0, 1, 0]) < 0) F.fem = fem;      // the thigh nearer the mother's front is the one to measure
      var sh = V.norm(V.add(V.mul(a, -0.25), V.add(V.mul(o, -0.9), V.mul(l, -sg * 0.42)))), ank = V.add(knee, V.mul(sh, fl * 0.86)); limb(V.add(knee, V.mul(sh, 3)), ank, 'FLONG', 0.17 * r);
      F.limbs.push({ r: rod(ank, V.add(ank, V.mul(a, 0.42 * fl))), t: 0.11 * r });
      var sho = at(0.10, 0.12, sg * 0.86), el = V.add(sho, V.mul(V.norm(V.add(V.mul(o, -0.72), V.add(V.mul(a, 0.62), V.mul(l, sg * 0.18)))), fl * 0.92)); limb(sho, el, 'FLONG', 0.16 * r);
      var tw = V.sub(at(sg > 0 ? -0.05 : 0.10, sg > 0 ? 0.98 : 1.10, sg * 0.10), el), wr = V.add(el, V.mul(V.norm(tw), fl * 0.80)); limb(el, wr, 'FLONG', 0.13 * r);
      F.limbs.push({ r: rod(wr, V.add(wr, V.mul(V.norm(V.add(V.mul(o, 0.8), V.mul(l, -sg * 0.6))), 0.30 * r))), t: 0.15 * r });       // the hand, in front of the face and neck
    });
    var lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    F.limbs.forEach(function (g) { [g.r.a, g.r.end].forEach(function (p) { for (var i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i] - g.t - 1); hi[i] = Math.max(hi[i], p[i] + g.t + 1); } }); });
    F.lb = [lo, hi];
  }
  function heartHit(H, x, y, z) {                  // the fetal four-chamber heart, squeezing with PH
    var dx = x - H.c[0], dy = y - H.c[1], dz = z - H.c[2]; if (dx * dx + dy * dy + dz * dz > H.b * H.b) return 0;
    var p = (dx * H.h1[0] + dy * H.h1[1] + dz * H.h1[2]) / H.r, q = (dx * H.h2[0] + dy * H.h2[1] + dz * H.h2[2]) / H.r, s = (dx * H.h3[0] + dy * H.h3[1] + dz * H.h3[2]) / H.r;
    var w = H.act === false ? 0 : 0.5 - 0.5 * Math.cos(2 * PI * PH), v = 1 - 0.24 * w, at = 0.90 + 0.12 * w;     // ventricles squeeze while the atria fill
    var o = p * p / (1.16 * 1.16) + q * q / (0.92 * 0.92) + s * s / 0.81; if (o > (1 - 0.05 * w)) return 0;
    function cv(p0, q0, a, b, k) { var u = (p - p0) / (a * k), t = (q - q0) / (b * k), y2 = s / (0.42 * k); return u * u + t * t + y2 * y2 < 1; }
    if (cv(0.34, 0.33, 0.55, 0.26, v) || cv(0.28, -0.36, 0.50, 0.25, v) || cv(-0.55, 0.32, 0.33, 0.28, at) || cv(-0.55, -0.34, 0.33, 0.29, at)) return code(FL, 'FCHAM');
    if (Math.abs(p + 0.19) < 0.045 && Math.abs(q) < 0.55 && Math.abs(s) < 0.4) return code(M.MEMB, 'FHRT');       // the valves, level with each other at the crux
    return code(M.FMYO, 'FHRT');
  }
  function fetusHit(x, y, z) {
    var f = F, g, i, q, d;
    // head
    var dx = x - f.Hc[0], dy = y - f.Hc[1], dz = z - f.Hc[2], d2 = dx * dx + dy * dy + dz * dz, mx = f.sA + 6;
    if (d2 < mx * mx) {
      var c = dx * f.C[0] + dy * f.C[1] + dz * f.C[2], a = dx * f.A[0] + dy * f.A[1] + dz * f.A[2], l = dx * f.L[0] + dy * f.L[1] + dz * f.L[2], b = f.bpd;
      q = Math.sqrt(c * c / (f.sC * f.sC) + a * a / (f.sA * f.sA) + l * l / (f.sL * f.sL)); d = q < 1e-3 ? 99 : Math.sqrt(d2) * (1 / q - 1);
      if (q <= 1) {
        if (d <= f.sk) return code(M.FBONE, 'FHEAD');
        var an = a / f.sA, ln = Math.abs(l) / b, cn = c / b;
        if (cn > -0.16 && cn < 0.12 && an > 0.30 && an < 0.52 && ln < 0.052) return ln > 0.030 ? code(M.MEMB, 'FALX') : code(FL, 'CSP');
        if (Math.abs(cn) < 0.15) {
          var tu = (an + 0.05) / 0.27, tl = (ln - 0.105) / 0.092, tc = cn / 0.15;
          if (tu * tu + tl * tl + tc * tc < 1) return code(M.FIBR, 'THAL');
          if (Math.abs(an + 0.05) < 0.2 && ln < 0.014) return code(FL, 'LVENT');
        }
        if (cn > -0.02 && cn < 0.26 && an < -0.22 && an > -0.66) { var vl = ln - (0.17 + 0.10 * (-an - 0.22)); if (Math.abs(vl) < 0.045) return Math.abs(vl) < 0.028 && an > -0.5 ? code(M.DECID, 'FBRAIN') : code(FL, 'LVENT'); }
        if (cn < -0.16 && cn > -0.40) { var cu = (an + 0.52) / 0.26, cl = (ln - 0.13) / 0.14, cc = (cn + 0.27) / 0.11; if (cu * cu + cl * cl + cc * cc < 1) return code(M.FLIV, 'CEREB'); }
        if (ln * b < 0.7 && !(Math.abs(cn) < 0.15 && an > -0.30 && an < 0.30)) return code(M.MEMB, 'FALX');
        return code(M.BRAIN, 'FBRAIN');
      }
      if (-d <= 1.6 + 0.02 * b && d <= 0) return code(M.FTIS, 'FBODY');       // scalp
      var fu = (a - 0.62 * f.sA) / (0.42 * f.sA), fc = (c + 0.40 * b) / (0.30 * b), fw = l / (0.34 * b); if (fu * fu + fc * fc + fw * fw < 1) return code(M.FTIS, 'FFACE');
    }
    // trunk
    dx = x - f.T0[0]; dy = y - f.T0[1]; dz = z - f.T0[2];
    var t = -(dx * f.C[0] + dy * f.C[1] + dz * f.C[2]) / f.TL, r = f.r;
    if (t > 0 && t < 1) {
      var av = (dx * f.A[0] + dy * f.A[1] + dz * f.A[2]) / r, lv = (dx * f.L[0] + dy * f.L[1] + dz * f.L[2]) / r, R = lin(TR, t), rr = Math.sqrt(av * av + lv * lv);
      if (rr <= R) {
        var u = rr / R, th = Math.atan2(lv, av), bz = t * f.TL, pitch = 0.085 * f.TL * 0.55;
        if (u > 0.965) return code(M.MEMB, 'FBODY');
        // spine: the vertebral body and the two arches behind it, segmented
        if (av < -0.4 && t < 0.965) {
          var sv = -0.60 * R, ph = ((bz / pitch) % 1 + 1) % 1, sr = 0.085;
          if (ph < 0.68 && ((av - sv) * (av - sv) + lv * lv < sr * sr || (av - sv + 0.20) * (av - sv + 0.20) + (Math.abs(lv) - 0.15) * (Math.abs(lv) - 0.15) < sr * sr * 0.8)) return code(M.FBONE, 'FSPINE');
          if ((av - sv + 0.11) * (av - sv + 0.11) + lv * lv < 0.0049) return code(FL, 'FSPINE');       // the canal
        }
        if (t > 0.10 && t < 0.42) {
          if (u > 0.80 && u < 0.88 && Math.abs(th) > 0.5 && Math.abs(th) < 2.75) { var rp = ((bz + 0.10 * r * Math.cos(th)) / (pitch * 1.25) % 1 + 1) % 1; if (rp < 0.42) return code(M.FBONE, 'FRIBS'); }
          if (u < 0.80) { g = heartHit(f.H, x, y, z); if (g) return g; return code(M.FLUNG, 'FLUNG'); }
          return code(M.FTIS, 'FBODY');
        }
        if (t >= 0.42 && t < 0.80 && u < 0.90) {
          if (t < 0.434) return code(M.FIBR, 'FBODY');                       // the diaphragm: a dark line
          if (eq(f.stom, x, y, z) <= 1) return code(FL, 'FSTOM');
          for (i = 0; i < 2; i++) if (rodD(f.uv[i], x, y, z) < 0.065 * r) return code(FL, 'FUV');
          for (i = 0; i < 2; i++) if (eq(f.kid[i], x, y, z) <= 1) return code(M.FLIV, 'FKID');
          if (t < 0.62 && av > -0.5 && lv < 0.30 - (t - 0.42) * 1.2) return code(M.FLIV, 'FLIVER');
        }
        if (eq(f.blad, x, y, z) <= 1) return code(FL, 'FBLAD');
        return code(M.FTIS, 'FBODY');
      }
    }
    if (rodD(f.nk, x, y, z) < 0.40 * r) return code(M.FTIS, 'FBODY');
    var lb = f.lb;
    if (x > lb[0][0] && x < lb[1][0] && y > lb[0][1] && y < lb[1][1] && z > lb[0][2] && z < lb[1][2]) {
      for (i = 0; i < f.bones.length; i++) { d = rodD(f.bones[i], x, y, z); if (d < f.bones[i].rad && RT >= 0 && RT <= 1) return code(M.FBONE, f.bones[i].sid); }
      for (i = 0; i < f.limbs.length; i++) if (rodD(f.limbs[i].r, x, y, z) < f.limbs[i].t * (1 - 0.25 * Math.max(0, Math.min(1, RT)))) return code(M.FTIS, 'FLIMB');
    }
    return 0;
  }

  /* placenta: a disc on the inner wall, thickest in the middle. Its site is a point (s, ang) of the wall */
  function buildPlacenta(c) {
    MD.pl = null; if (U.ga < 14) return;
    var ga = U.ga, rad = lin([[14, 42], [20, 60], [28, 78], [36, 92]], ga), th = lin(PL_TH, ga), s, ang = PI, i, os = surfPt(0.0, 0, U.wall);
    os = innerOs();
    if (c.placenta === 'anterior') { s = 0.62; ang = 0; } else if (c.placenta === 'fundal') { s = 0.97; ang = PI; } else if (c.placenta === 'previa') { s = 0.10; ang = PI; } else if (c.placenta === 'low') {
      ang = PI; var lo = 0.05, hi = 0.8; for (i = 0; i < 30; i++) { s = (lo + hi) / 2; if (V.len(V.sub(surfPt(s, ang, U.wall), os)) < rad + 11) lo = s; else hi = s; }
    } else { s = 0.64; ang = PI; }
    if (c.placenta === 'anterior' || c.placenta === 'posterior') { for (i = 0; i < 40 && V.len(V.sub(surfPt(s, ang, U.wall), os)) < rad + 32; i++) s += 0.01; }
    MD.pl = { c: surfPt(s, ang, U.wall), R: rad, th: th, s: s, ang: ang };
    MD.pl.r2 = rad * rad;
  }
  function innerOs() { var o = onCurve(U.C, U.wall / U.C.L); return [X0, o.p[0], o.p[1]]; }
  function buildCord() {
    MD.cord = null; if (!F || !MD.pl) return;
    /* from the belly button to the middle of the placenta, looping through the fluid in front of the fetus */
    var p0 = F.at(0.66, 0.97, 0.05), p3 = V.lerp(MD.pl.c, onU(0.5), 0.10), m = onCurve(U.C, 0.55), pts = [], i, t, k = 34;
    var fr = [X0 + 0, m.p[0] + m.t[1] * (U.D - U.wall) * 0.72, m.p[1]], p1 = V.add(p0, V.mul(F.A, 0.55 * F.r)), p2 = V.add(fr, [F.A[0] * U.W * 0.45, 0, 10]);
    for (i = 0; i <= k; i++) {
      t = i / k; var a = (1 - t) * (1 - t) * (1 - t), b = 3 * t * (1 - t) * (1 - t), c = 3 * t * t * (1 - t), d = t * t * t, w = Math.sin(PI * t) * (4 + 0.1 * F.bpd);
      pts.push([a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0] + w * Math.sin(9 * t), a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1] + w * 0.4 * Math.cos(7 * t), a * p0[2] + b * p1[2] + c * p2[2] + d * p3[2] + w * Math.cos(9 * t)]);
    }
    var segs = [], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], rad = 2.6 + 0.09 * F.ga;
    for (i = 0; i < k; i++) segs.push(rod(pts[i], pts[i + 1]));
    pts.forEach(function (p) { for (var j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], p[j] - rad); hi[j] = Math.max(hi[j], p[j] + rad); } });
    MD.cord = { s: segs, r: rad, lo: lo, hi: hi, x: [] };
    /* coils of cord lying in the larger gaps (js/growth.js): fluid there is not a free pocket */
    (growOf(CASE)[2] || []).forEach(function (q) {
      var pts2 = [], n = Math.max(8, Math.round(q[3] / 3)), sg = [], i2; for (i2 = 0; i2 <= n; i2++) pts2.push([q[0] + 8.5 * Math.cos(i2 * 0.9), q[1] - q[3] / 2 + q[3] * i2 / n, q[2] + 8.5 * Math.sin(i2 * 0.9)]);
      for (i2 = 0; i2 < n; i2++) sg.push(rod(pts2[i2], pts2[i2 + 1])); MD.cord.x.push({ c: q, s: sg, b: 10 + rad, h: q[3] / 2 + rad });
    });
  }
  function onU(s) { var o = onCurve(U.C, s); return [X0, o.p[0], o.p[1]]; }

  /* ---------- ovaries, vessels, gynaecological findings ---------- */
  function buildAdnexa(c) {
    MD.ovR = MD.ovL = null; MD.cyst = MD.fib = MD.iud = MD.adm = MD.sch = MD.mole = null; MD.sacs = []; MD.emb = []; MD.yolks = []; MD.endo = null; MD.vess = [];
    if (U.ga >= 14) return;
    var off = Math.max(43, U.W + 19), T = c.finding === 'torsion', y = -40, z = -340;
    MD.ovR = ell([X0 - off, y, z], V.frame([0.75, 0.15, 0.6], [0, 1, 0]), T ? [27, 21, 19] : [16, 10, 11]);
    MD.ovL = ell([X0 + off, y - 1, z + 3], V.frame([-0.75, 0.1, 0.6], [0, 1, 0]), [16, 10, 11]);
    [MD.ovR, MD.ovL].forEach(function (o, k) {
      o.fol = []; var i, n = T && !k ? 16 : 7;
      for (i = 0; i < n; i++) {                    // follicles near the rim
        var u = -1 + 2 * (i + 0.5) / n, ph = i * 2.399 + k, s = Math.sqrt(1 - u * u), rr = T && !k ? 0.76 : 0.60, fr = T && !k ? 2.9 : 1.9 + 1.7 * hash(i, k, 5);
        o.fol.push({ p: V.add(o.c, V.add(V.mul(o.a[0], u * o.r[0] * rr), V.add(V.mul(o.a[1], s * Math.cos(ph) * o.r[1] * rr), V.mul(o.a[2], s * Math.sin(ph) * o.r[2] * rr)))), r2: fr * fr });
      }
      o.halo = ell(o.c, o.a, [o.r[0] + 13, o.r[1] + 13, o.r[2] + 13]);
      var sg = k ? 1 : -1;
      MD.vess.push(rod([X0 + sg * (off - 8), -57, -296], [X0 + sg * (off + 14), -61, -385]));
    });
    if (c.stage === 't1' && c.finding !== 'cyst') { MD.ovL.cl = ell(V.add(MD.ovL.c, [3, 2, 2]), AX, [7.5, 6.5, 7]); }        // corpus luteum
    if (c.finding === 'cyst' || c.finding === 'hemcyst') { var r = c.finding === 'cyst' ? 24 : 21; MD.cyst = ell([X0 - off - 4, y + 9, z + 13], AX, [r, r * 0.86, r * 0.92]); MD.cyst.kind = c.finding; }
    if (c.stage === 'np') {
      MD.endo = { half: c.finding === 'thick' ? 9.5 : 4, w: 14, fluid: 0 };
      if (c.finding === 'fibroid') { var p = surfPt(0.62, PI, 4); MD.fib = ell(p, AX, [17, 15, 16]); }
      if (c.finding === 'iud') { var a = onU(0.30), b = onU(0.80); MD.iud = { stem: rod(a, b), arm: rod([b[0] - 14, b[1], b[2]], [b[0] + 14, b[1], b[2]]) }; }
    }
  }

  /* free fluid: a coat behind and beside the uterus, deepest in the cul-de-sac (FAST's rule: never between bladder and uterus) */
  var FREE = { none: { t: 0, mL: 0, name: 'None' }, small: { t: 6, mL: 0, name: 'Small, pelvis only' }, moderate: { t: 14, mL: 480, name: 'Moderate, reaches the liver tip' }, large: { t: 24, mL: 1100, name: "Large, fills Morison's pouch" } };

  function setCase(c) {
    if (c) for (var k in c) if (c[k] !== undefined) CASE[k] = c[k];
    var st = STAGES[CASE.stage];
    if (st.findings.indexOf(CASE.finding) < 0) CASE.finding = 'normal';
    if (st.ga.indexOf(CASE.ga) < 0) CASE.ga = st.ga.reduce(function (a, b) { return Math.abs(b - CASE.ga) < Math.abs(a - CASE.ga) ? b : a; }, st.ga[0]);
    if (CASE.stage === 't2' && CASE.lie === 'transverse' && (CASE.fluid === 'oligo' || CASE.ga > 28)) CASE.lie = 'cephalic';      // a fetus lying across needs room
    if (CASE.stage === 't2') { CASE.free = 'none'; if (CASE.bladder === 'full') CASE.bladder = 'half'; }
    rebuild();
  }
  function rebuild() {
    var c = CASE, fr = FREE[c.free] || FREE.none;
    TR_CACHE = null;
    Ab.setCase({ volume: fr.mL, source: 'pelvis', sex: 'f', bladder: c.bladder, position: 'supine' });
    var og = Ab.organs(); og.UT.c = [0, 0, -9000];                       // FAST's own uterus is moved out of the way; this file draws the uterus
    og.UT.avoid = [0, 0, 1]; og.RECT.r = 8.5;
    BL = { c: og.BL.c.slice(), r: og.BL.r.slice(), w: og.BL.w };
    if (c.stage === 't2') { BL.c = [X0, 20, -376]; BL.r = c.bladder === 'empty' ? [22, 10, 14] : [42, 22, 24]; }
    buildUterus(c); buildAdnexa(c);
    if (c.stage === 't1') buildEarly(c);
    MD.free = fr.t;
    buildPlacenta(c); buildFetus(c);
    if (F) { conform(growOf(c)[1]); if (U.K) buildPlacenta(c); }
    buildCord(); buildBulge(c);
    if (F) F.H.act = c.fhr !== 'absent';
  }
  var FHR_BY = [[5.5, 100], [6, 115], [7, 135], [8, 155], [9, 172], [10, 170], [11, 164], [12, 160], [14, 152], [20, 144], [28, 140], [36, 134]];
  function rate(c) {                               // beats per minute; 0 = no cardiac activity; null = no embryo or fetus to have one
    c = c || CASE; if (c.stage === 'np') return null;
    if (c.stage === 't1' && !(MD.emb.length || (MD.adm && MD.adm.e))) return null;
    if (c.fhr === 'absent' || c.finding === 'eplcrl') return 0;
    if (c.fhr === 'brady') return c.stage === 't2' ? 84 : c.ga < 7 ? 82 : 96;
    if (c.fhr === 'tachy') return 188;
    return Math.round(lin(FHR_BY, c.ga));
  }

  /* ---------- classification ---------- */
  function embHit(e, x, y, z) {
    var i, q; if (V.dot(V.sub([x, y, z], e.c), V.sub([x, y, z], e.c)) > e.crl * e.crl * 0.5 + 12) return 0;
    var w = e.act ? 1 - 0.38 * (0.5 - 0.5 * Math.cos(2 * PI * PH)) : 1;
    q = eq(e.heart, x, y, z); if (q <= w) return code(FL, 'EHRT');
    for (i = 0; i < e.parts.length; i++) {
      q = eq(e.parts[i], x, y, z); if (q > 1) continue;
      if (e.big && i === 0) { if (q > 0.86) return code(M.FBONE, 'EMB_W'); if (q < 0.7 && Math.abs(V.dot(V.sub([x, y, z], e.head.c), e.w)) > 0.05 * e.crl) return code(M.BRAIN, 'EMB_W'); return code(M.FTIS, 'EMB_W'); }
      if (e.big && q < 0.9) { var p = V.sub([x, y, z], e.c), sp = V.dot(p, e.w) + 0.11 * e.crl; if (Math.abs(sp) < 0.016 * e.crl && Math.abs(V.dot(p, e.n)) < 0.02 * e.crl) return code(M.FBONE, 'EMB_W'); }
      return code(M.FMYO, 'EMB');
    }
    if (e.limbs) for (i = 0; i < e.limbs.length; i++) if (rodD(e.limbs[i].r, x, y, z) < e.limbs[i].t) return code(M.FMYO, 'EMB_W');
    return 0;
  }
  function sacHit(sc, i, x, y, z) {                // the sac, its contents and its ring
    var q = eq(sc, x, y, z), j, g, rim = sc.inter ? 3.5 : CASE.ga >= 9 ? 4 : 2.8;
    if (q <= 1) {
      for (j = 0; j < MD.yolks.length; j++) { var yq = eq(MD.yolks[j], x, y, z); if (yq <= 1) return (1 - yq) * MD.yolks[j].r[0] < 0.75 ? code(M.MEMB, 'YOLK_W') : code(FL, 'YOLK'); }
      for (j = 0; j < MD.emb.length; j++) {
        g = embHit(MD.emb[j], x, y, z); if (g) return g;
        var am = MD.emb[j].amn; if (am) { var aq = eq(am, x, y, z); if (aq <= 1 && edep(am, x, y, z, aq) < 0.8) return code(M.MEMB, 'AMN'); }
      }
      return code(FL, 'GSAC');
    }
    if (q < 9 && -edep(sc, x, y, z, q) <= rim) return code(M.DECID, 'GSAC_W');
    var dx = x - sc.c[0], dy = y - sc.c[1], dz = z - sc.c[2], bb = sc.b + rim; if (dx * dx + dy * dy + dz * dz > bb * bb) return 0;
    var e2 = sc._o || (sc._o = ell(sc.c, sc.a, [sc.r[0] + rim, sc.r[1] + rim, sc.r[2] + rim])); if (eq(e2, x, y, z) <= 1) return code(M.DECID, 'GSAC_W');
    return 0;
  }
  function moleTex(x, y, z) {                      // many small cysts in bright tissue
    var k = 7, i = Math.floor(x / k), j = Math.floor(y / k), l = Math.floor(z / k), h = hash(i, j, l), r = 1 + 2.3 * h;
    var a = x - (i + 0.5) * k - (hash(j, l, i) - 0.5) * 2, b = y - (j + 0.5) * k, c = z - (l + 0.5) * k - (hash(l, i, j) - 0.5) * 2;
    return a * a + b * b + c * c < r * r ? code(FL, 'MOLE') : code(M.DECID, 'MOLE_S');
  }
  function uterusHit(x, y, z) {
    var dx = x - X0, u = U, q, i, g;
    if (z > u.box[2] || y < u.box[0] || y > u.box[1]) return 0;
    if (MD.fib) { q = eq(MD.fib, x, y, z); if (q <= 1) return edep(MD.fib, x, y, z, q) < 1 ? code(M.DECID, 'FIB_W') : code(M.FIBR, 'FIB'); }
    if (MD.sacs.length && MD.sacs[0].inter) { g = sacHit(MD.sacs[0], 0, x, y, z); if (g) return g; }
    project(u.C, y, z); var s = Q.s, dn = Q.dn;
    if (Q.over === 0) {
      q = corpQ(s, dx, dn, 0);
      if (q <= 1) {
        var dep = (1 - q) * Math.hypot(dx, dn) / Math.max(q, 0.02);
        if (u.wall) {                              // from 14 weeks: wall, placenta, fluid, fetus
          var qi = corpQ(s, dx, dn, u.wall);
          if (qi > 1 && F && qi < 2.2) { g = fetusHit(x, y, z); if (g) return g; }        // the wall bridges over the fetus, it never cuts it
          if (qi > 1) return dep < 1 ? code(M.SEROSA, 'UTERUS_W') : code(MAT.UTERUS, 'UTERUS');
          if (F) { g = fetusHit(x, y, z); if (g) return g; }
          var pl = MD.pl;
          if (pl) {
            var L = u.C.L, st = (s * L - u.wall) / (L - 2 * u.wall), f = egg(st, u.sm), k = 1 / Math.max(qi, 0.02), o = onCurve(u.C, s);
            var wy = o.p[0] + o.t[1] * dn * k, wz = o.p[1] - o.t[0] * dn * k, wx = X0 + dx * k;            // the wall point this pixel sits over
            var e2 = (wx - pl.c[0]) * (wx - pl.c[0]) + (wy - pl.c[1]) * (wy - pl.c[1]) + (wz - pl.c[2]) * (wz - pl.c[2]);
            if (e2 < pl.r2) { var th = pl.th * Math.pow(1 - e2 / pl.r2, 0.36) * (1 + 0.05 * wob(x, y, z)), dw = Math.hypot(wx - x, wy - y, wz - z); if (dw < th) return dw < 1.8 ? code(M.FIBR, 'UTERUS') : th - dw < 1.1 ? code(M.MEMB, 'PLAC_S') : code(M.PLAC, 'PLAC'); }
          }
          var cd = MD.cord;
          if (cd && x > cd.lo[0] && x < cd.hi[0] && y > cd.lo[1] && y < cd.hi[1] && z > cd.lo[2] && z < cd.hi[2]) {
            var bd = 1e9; for (i = 0; i < cd.s.length; i++) { var d = rodD(cd.s[i], x, y, z); if (d < bd) bd = d; }
            if (bd < cd.r) return bd < cd.r * 0.55 ? code(FL, 'CORD') : code(M.FTIS, 'CORD_S');
          }
          if (cd) for (i = 0; i < cd.x.length; i++) {
            var cx = cd.x[i]; if (Math.abs(x - cx.c[0]) > cx.b || Math.abs(z - cx.c[2]) > cx.b || Math.abs(y - cx.c[1]) > cx.h) continue;
            var b2 = 1e9; for (var j = 0; j < cx.s.length; j++) { var d3 = rodD(cx.s[j], x, y, z); if (d3 < b2) b2 = d3; }
            if (b2 < cd.r) return b2 < cd.r * 0.55 ? code(FL, 'CORD') : code(M.FTIS, 'CORD_S');
          }
          return code(FL, 'AMNI');
        }
        if (MD.mole && corpQ(s, dx, dn, MD.mole.inset) <= 1) return moleTex(x, y, z);
        if (!(MD.sacs.length && MD.sacs[0].inter)) for (i = 0; i < MD.sacs.length; i++) { g = sacHit(MD.sacs[i], i, x, y, z); if (g) return g; }
        if (MD.sch) { q = eq(MD.sch, x, y, z); if (q <= 1) return code(M.LACE, 'SCH'); }
        if (MD.iud) { if (rodD(MD.iud.stem, x, y, z) < 1.3 || rodD(MD.iud.arm, x, y, z) < 1.2) return code(M.METAL, 'IUD'); }
        var en = MD.endo;
        if (en) {
          if (s > 0.06 && s < 0.88) { var es = (s - 0.06) / 0.82, wh = en.w * (0.30 + 0.9 * es) * Math.min(1, (1 - es) * 9), hh = en.half * Math.min(1, Math.sin(PI * Math.pow(es, 0.7)) * 1.6), ea = Math.abs(dn);
            if (en.fluid && ea < en.fluid * (es > 0.25 ? 1 : 0) && Math.abs(dx) < wh * 0.8 && es < 0.93) return code(FL, 'CAVF');
            if (hh > 0.4 && (dx * dx) / (wh * wh) + (ea * ea) / (hh * hh) < 1) return ea < 0.5 ? code(M.MEMB, 'ENDO') : code(M.ENDO, 'ENDO'); }
        } else if (s < 0.5 && Math.abs(dn) < 1.4 && Math.abs(dx) < 6 && MD.sacs.length) return code(M.ENDO, 'ENDO');
        return dep < 1 ? code(M.SEROSA, 'UTERUS_W') : code(MAT.UTERUS, 'UTERUS');
      }
    }
    return 0;
  }
  function cervixHit(x, y, z) {
    if (z > -355 || Math.abs(x - X0) > 18) return 0;
    var d = rodD(U.cv, x, y, z), t = RT, R = 12.5 + (U.ga >= 14 ? 2 : 0);
    if (t < 0) { var o = (-t) * Math.sqrt(U.cv.L2); if (o > 3) return vag(x, y, z); }
    if (t > 1 && (t - 1) * Math.sqrt(U.cv.L2) > 7) return 0;
    if (d < R) return d < 1.1 ? code(M.ENDO, 'CERVIX_S') : d < 3 ? code(M.FIBR, 'CERVIX_S') : code(M.CERV, 'CERVIX');
    return vag(x, y, z);
  }
  function vag(x, y, z) {                          // the collapsed vagina: a bright line between two dark walls, below the cervix
    if (z > U.E[2] + 2 || Math.abs(x - X0) > 17) return 0;
    var yv = U.E[1] + (U.E[2] - z) * 0.12, d = Math.abs(y - yv);
    return d < 0.9 ? code(M.MEMB, 'VAGINA') : d < 5.5 ? code(M.FIBR, 'VAGINA') : 0;
  }
  function ovHit(o, x, y, z, sid, sF) {
    var q = eq(o, x, y, z), i; if (q > 1) return 0;
    if (o.cl) { var c = eq(o.cl, x, y, z); if (c <= 1) return c > 0.66 ? code(M.CERV, sF) : code(FL, sF); }
    for (i = 0; i < o.fol.length; i++) { var f = o.fol[i], dx = x - f.p[0], dy = y - f.p[1], dz = z - f.p[2]; if (dx * dx + dy * dy + dz * dz < f.r2) return code(FL, sF); }
    return code(M.OVARY, sid);
  }
  function admHit(m, x, y, z) {
    var q = eq(m, x, y, z); if (q > 1) return 0;
    if (m.kind === 'complex') { var s0 = eq(m.sac, x, y, z); if (s0 <= 1) return code(FL, 'ADM'); if (s0 < 9 && s0 < 1.5) return code(M.DECID, 'ADM_W'); return wob(x * 1.7, y * 1.9, z * 1.8) > 0.35 ? code(M.CLOT, 'ADM') : code(M.CERV, 'ADM'); }
    if (eq(m.sac, x, y, z) <= 1) {
      if (m.y) { var y0 = eq(m.y, x, y, z); if (y0 <= 1) return y0 > 0.66 ? code(M.MEMB, 'ADY_W') : code(FL, 'ADY'); }
      if (m.e) { var e = m.e, w = e.act ? 1 - 0.38 * (0.5 - 0.5 * Math.cos(2 * PI * PH)) : 1; if (eq(e.heart, x, y, z) <= w) return code(FL, 'EHRT'); if (eq(e.body, x, y, z) <= 1) return code(M.FMYO, 'ADE'); }
      return code(FL, 'ADM');
    }
    return code(M.DECID, 'ADM_W');
  }
  function bladderHit(x, y, z) {
    var a = (x - BL.c[0]) / BL.r[0], b = (y - BL.c[1]) / BL.r[1], c = (z - BL.c[2]) / BL.r[2], q = Math.sqrt(a * a + b * b + c * c); if (q > 1) return 0;
    var d = Math.hypot(x - BL.c[0], y - BL.c[1], z - BL.c[2]) * (1 / Math.max(q, 0.01) - 1); return d < BL.w ? code(GB, 'BLADDER_W') : code(FL, 'BLADDER');
  }
  reg('BLADDER', 'Bladder', 0); reg('BLADDER_W'); reg('FF_PEL', 'Free fluid', 0);
  function freeHit(x, y, z) {                      // the pool behind and beside the uterus
    var t = MD.free, u = U; if (!t || z > u.top + t * 0.8 || z < -402 || Math.abs(x - X0) > u.W + t + 14) return 0;
    project(u.C, y, z); var s = Q.s, dx = x - X0, dn = Q.dn, f = Math.max(0.45, egg(Math.min(0.97, Math.max(0.03, s)), u.sm)), w = u.W * f, d = u.D * f, h = Math.hypot(dx, dn) || 1;
    var q = Math.sqrt(dx * dx / (w * w) + dn * dn / (d * d)), out = q <= 1 ? 0 : h * (1 - 1 / q); out = Math.hypot(out, Q.over);
    if (z < u.I[2] + 6) { var cd = rodD(u.cv, x, y, z) - 12.5; if (cd < out || Q.over > 0) out = Math.max(0, cd); }
    var back = u.retro ? 1 : -dn / h, k = back <= -0.15 ? 0 : back >= 0.5 ? 1 : (back + 0.15) / 0.65;
    k = k * k * (3 - 2 * k); if (z < -385) k *= Math.max(0, (z + 402) / 17);
    var lim = t * k * (1 + 0.12 * wob(x, y, z)); return out < lim ? 1 : 0;
  }
  function classify(x, y, z) {
    var g, i, d;
    if (z > -60 || !U) return Ab.classify(x, y, z);
    if (z < -60) {
      g = uterusHit(x, y, z); if (g) return g;
      g = cervixHit(x, y, z); if (g) return g;
      if (z < -270) {
        if (MD.adm) { g = admHit(MD.adm, x, y, z); if (g) return g; }
        if (MD.cyst) { d = eq(MD.cyst, x, y, z); if (d <= 1) { if (edep(MD.cyst, x, y, z, d) < 1.2) return code(M.MEMB, 'CYST_W'); if (MD.cyst.kind === 'cyst') return code(FL, 'CYST'); var lw = Math.sin(0.55 * x + 1.8 * Math.sin(0.33 * z)) + Math.sin(0.6 * z + 1.7 * Math.sin(0.35 * y + 0.2 * x)); return Math.abs(lw) < 0.16 ? code(M.MEMB, 'CYST_W') : code(M.LACE, 'CYST'); } }
        if (MD.ovR) { g = ovHit(MD.ovR, x, y, z, 'OVR', 'OVR_S') || ovHit(MD.ovL, x, y, z, 'OVL', 'OVL_S'); if (g) return g; }
        g = bladderHit(x, y, z); if (g) return g;
        if (MD.free && freeHit(x, y, z)) {
          g = Ab.classify(x, y, z); i = SIDS[g & 255];
          if (i && (i.indexOf('RECTUM') === 0 || i.indexOf('BOWEL') === 0)) return g;
          return MD.free > 12 && wob(x * 0.9 + 4, y * 0.8, z * 0.9) > 0.62 && y < U.I[1] - 8 ? code(M.CLOT, 'CLOTP') : code(FL, 'FF_PEL');
        }
        for (i = 0; i < MD.vess.length; i++) if (rodD(MD.vess[i], x, y, z) < 4.2) return code(FL, 'ILIAC');
        if (MD.ovR && (eq(MD.ovR.halo, x, y, z) <= 1 || eq(MD.ovL.halo, x, y, z) <= 1)) return code(M.PARA, 'ADN');
      }
      /* the pregnant uterus pushes the bowel up and aside: nothing gas-filled lies in front of it or beside its lower half */
      if (U.ga >= 14 && z < U.top + 12 && y > -30 && Math.abs(x - X0) < U.W + 22) return SOFTC;
    }
    return Ab.classify(x, y, z);
  }
  B.setAbdomen(classify);

  /* ---------- truth, for Measure and Read ---------- */
  var TR_CACHE = null;
  function dvp(st) {                                 // deepest vertical (front to back) pocket of fluid at least 1 cm wide, free of fetus and cord
    var best = { mm: 0 }, x, z, y, step = st || 5, cols = {}, z0 = -372, z1 = U.top;
    function runs(x, z) {
      var out = [], a = null; for (y = U.box[0]; y <= U.box[1] + 2; y += 2) { var f = (uterusHit(x, y, z) & 255) === S.AMNI; if (f && a == null) a = y; if (!f && a != null) { out.push([a, y]); a = null; } } return out;
    }
    for (x = X0 - U.W; x <= X0 + U.W; x += step) for (z = z0; z <= z1; z += step) cols[Math.round((x - X0) / step) + ',' + Math.round((z - z0) / step)] = { x: x, z: z, r: runs(x, z) };
    function ov(a, b) { var m = null; a.forEach(function (p) { b.forEach(function (q) { var lo = Math.max(p[0], q[0]), hi = Math.min(p[1], q[1]); if (hi - lo > (m ? m[1] - m[0] : 0)) m = [lo, hi]; }); }); return m ? [m] : []; }
    Object.keys(cols).forEach(function (k) {
      var p = k.split(',').map(Number), c = cols[k];
      [[1, 0], [0, 1]].forEach(function (d) { var a = cols[(p[0] - d[0]) + ',' + (p[1] - d[1])], b = cols[(p[0] + d[0]) + ',' + (p[1] + d[1])]; if (!a || !b) return; var m = ov(ov(a.r, c.r), b.r)[0]; if (m && m[1] - m[0] > best.mm) best = { mm: m[1] - m[0], x: c.x, z: c.z, y0: m[0], y1: m[1], along: d[0] ? 'x' : 'z' }; });
    });
    return best;
  }
  function osToPlacenta() {                        // along the inner wall from the internal os to the nearest placental edge (mm); 0 = covers it
    if (!MD.pl) return null; var best = 1e9;
    [PI, 0, PI / 2, -PI / 2].forEach(function (ang) { var d = 0, p = innerOs(), s; for (s = 0; s < 0.9; s += 0.004) { var q = surfPt(s, ang, U.wall + 0.05); d += V.len(V.sub(q, p)); p = q; if (V.len(V.sub(q, MD.pl.c)) < MD.pl.R * 0.985) { best = Math.min(best, d); break; } } });
    return best;
  }
  function truth() {
    if (TR_CACHE) return TR_CACHE;
    var c = CASE, t = { ga: c.stage === 'np' ? null : c.ga, fhr: rate(c) };
    if (F) { t.bpd = F.bpd; t.hc = F.hc; t.ac = F.ac; t.fl = F.fl; t.os = osToPlacenta(); t.dvp = dvp(); t.lie = c.lie; }
    if (MD.emb.length) t.crl = MD.emb[0].crl;
    if (MD.sacs.length) { var r = MD.sacs[0].r; t.msd = 2 * (r[0] + r[1] + r[2]) / 3; }
    if (MD.endo) t.endo = MD.endo.half * 2;
    t.free = c.free;
    return (TR_CACHE = t);
  }

  TEE.Ob = { M: M, S: S, Bio: Bio, STAGES: STAGES, FINDINGS: FINDINGS, FREE: FREE, setCase: setCase, getCase: function () { return JSON.parse(JSON.stringify(CASE)); },
    classify: classify, truth: truth, rate: rate, uterus: function () { return U; }, model: function () { return MD; }, fetus: function () { return F; }, bladder: function () { return BL; },
    surfPt: surfPt, onU: onU, innerOs: innerOs, growKey: growKey, DVP_GOAL: DVP_GOAL, dvp: dvp, setGrow: function (g) { GROW = g; }, setPhase: function (p) { PH = p; }, phase: function () { return PH; }, lin: lin, LMIN: LMIN };
  setCase();
})(typeof window !== 'undefined' ? window : globalThis);
