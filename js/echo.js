/* © 2026 Yuriy Bronshteyn. All rights reserved. */
/* echo.js — 2D ultrasound sector: rasterise the imaging plane through the anatomy.

   raster(pose, depthMM, px) samples the imaging plane and returns per-pixel material codes
   plus per-structure pixel counts and centroids. The same raster feeds the picture, the
   labels and the scoring engine. draw via shade(). Exposes TEE.Echo.

   PROBE GEOMETRY (gastric build, Sep 2026). Two probe shapes share one code path:
     curvilinear  pose.R > 0   the footprint is an arc of radius R; the scan lines fan out
                              from a VIRTUAL APEX R mm behind the skin. The image is a wedge
                              of a ring: radius R (the skin) to R + depth, within ± fov/2.
     phased       pose.R = 0   the classic pie slice with the apex at the skin (fov 90°).
   All raster coordinates (x along pose.L, y along pose.n) are measured from the APEX, so
   the world point of a pixel is always apex + n·y + L·x. The old tip-based sector is the
   special case R = 0. pose.R / pose.fov come from the window (tte.js). */
(function (G) {
  'use strict';
  var TEE = G.TEE, A = TEE.Anatomy, MAT = A.MAT;

  function geom(pose, D) {
    var R = pose.R || 0, half = ((pose.fov || 90) / 2) * Math.PI / 180;
    return { R: R, half: half, yTop: R * Math.cos(half), yBot: R + D, xMax: (R + D) * Math.sin(half), apex: pose.apex || pose.tip };
  }

  /* Acoustic blocking pre-pass. March each scan-line angle from the skin and record the
     first depth at which air or bone is met. Everything deeper is shadow: it is not merely
     dark, it is NOT SEEN, so it is excluded from the structure areas that drive scoring.
     Finding a clear window is therefore part of the skill being scored.
     d[b] is the blocked DEPTH below the skin (not the radius from the apex). */
  function blockScan(pose, D, nb, step, g) {
    var o = g.apex, n = pose.n, L = pose.L, R = g.R, half = g.half;
    var d = new Float64Array(nb), k = new Uint8Array(nb), b, t;
    for (b = 0; b < nb; b++) {
      var ang = -half + (b / (nb - 1)) * 2 * half, sa = Math.sin(ang), ca = Math.cos(ang);
      d[b] = D + 1;
      for (t = 1.5; t < D; t += step) {
        var rr = R + t, xx = sa * rr, yy = ca * rr;
        var m = A.blocking(o[0] + n[0] * yy + L[0] * xx, o[1] + n[1] * yy + L[1] * xx, o[2] + n[2] * yy + L[2] * xx);
        if (m) { d[b] = t; k[b] = m === MAT.AIR ? 1 : 2; break; }
      }
    }
    return { d: d, k: k, nb: nb };
  }

  var SKIN_CODE = null;   // resolved lazily: MAT.SOFT*256 + SIDX.SKIN (body.js registers SKIN)

  /* rasterBegin/rasterRows split the raster into row bands so the high-detail pass (v0.6,
     app.js) can run in short timeslices without freezing the page. raster() below is the
     same synchronous whole as before — begin + all rows — so every headless tool, the
     scoring and the Read answer key see identical numbers (checked byte for byte against
     the v0.5 engine on the six canonical states before this shipped).
     opt.keepBins stores each pixel's shadow-bin index (binIdx) so the HD shader can skip the
     per-pixel atan2. Display-only: the scoring rasters never ask for it. */
  function rasterBegin(pose, depthMM, px, opt) {
    opt = opt || {};
    var D = depthMM, g = geom(pose, D), R = g.R, half = g.half;
    var W = Math.ceil(2 * g.xMax / px) + 1, Hh = Math.ceil((g.yBot - g.yTop) / px) + 1;
    if (TEE.Body && TEE.Body.setSlab) TEE.Body.setSlab(pose.N, OPT.spineSlab);
    var blk = opt.noBlock ? null : blockScan(pose, D, opt.bins || 161, opt.step || 1, g);
    if (SKIN_CODE == null) SKIN_CODE = MAT.SOFT * 256 + (A.SIDX.SKIN || 0);
    var codes = new Uint16Array(W * Hh), inS = new Uint8Array(W * Hh);
    var nS = A.SIDS.length, cnt = new Float64Array(nS), sx = new Float64Array(nS), sy = new Float64Array(nS);
    var act = A.cull(g.apex, pose.N, px);
    return { W: W, H: Hh, px: px, D: D, R: R, half: half, yTop: g.yTop, codes: codes, inS: inS, cnt: cnt, sx: sx, sy: sy, pose: pose, blk: blk,
      act: act, apex: g.apex, yBot: g.yBot, binIdx: opt.keepBins && blk ? new Uint16Array(W * Hh) : null };
  }
  function rasterRows(r, j0, j1) {
    if (TEE.Body && TEE.Body.setSlab) TEE.Body.setSlab(r.pose.N, OPT.spineSlab);
    var SHAD = MAT.SHADOW * 256 + A.SIDX.SHADOW, SURF = 2.5;
    var W = r.W, px = r.px, R = r.R, half = r.half, blk = r.blk, codes = r.codes, inS = r.inS, cnt = r.cnt, sx = r.sx, sy = r.sy;
    var pose = r.pose, o = r.apex, n = pose.n, L = pose.L, act = r.act;
    var halfW = W * px / 2, Rmax2 = r.yBot * r.yBot, R2 = R * R, tanH = Math.tan(half), i, j;
    if (j1 > r.H) j1 = r.H;
    for (j = j0; j < j1; j++) {
      var y = r.yTop + (j + 0.5) * px;
      var bx = o[0] + n[0] * y, by = o[1] + n[1] * y, bz = o[2] + n[2] * y;
      for (i = 0; i < W; i++) {
        var x = (i + 0.5) * px - halfW;
        if (Math.abs(x) > y * tanH) continue;
        var r2 = x * x + y * y;
        if (r2 > Rmax2 || r2 < R2) continue;
        var k = j * W + i;
        inS[k] = 1;
        var rho = Math.sqrt(r2), c;
        if (blk) {
          var bi = Math.round((Math.atan2(x, y) + half) / (2 * half) * (blk.nb - 1));
          if (bi < 0) bi = 0; else if (bi >= blk.nb) bi = blk.nb - 1;
          if (r.binIdx) r.binIdx[k] = bi;
          if (rho - R > blk.d[bi] + SURF) { codes[k] = SHAD; cnt[SHAD & 255]++; continue; }   // counted, so blockedFraction() can see it
        }
        c = A.classify(bx + L[0] * x, by + L[1] * x, bz + L[2] * x, act);
        // a curved face on a flatter skin: the gap under the edges of the footprint is
        // coupling gel and indented skin, not air — drawn as skin, never as a void
        if (!c && R > 0 && rho - R < 14) c = SKIN_CODE;
        codes[k] = c;
        if (c) { var s = c & 255; cnt[s]++; sx[s] += x; sy[s] += y; }
      }
    }
  }
  function raster(pose, depthMM, px, opt) {
    var r = rasterBegin(pose, depthMM, px, opt);
    rasterRows(r, 0, r.H);
    return r;
  }

  /* Refinement pass for the 4× image: r has half the pixel size of r2 (same pose, depth and
     apex geometry, so the same yTop). A pixel deep inside a uniform region of the 2× raster
     keeps that code without another classify() — only pixels near a material boundary
     (where the 3×3 coarse neighbourhood disagrees) pay the full classification, which is
     what makes 4× affordable. Display-only: the scoring rasters never come through here.
     The shadow test is done on squared radii, and the bin index comes from an arctan lookup
     table (error well under one bin) and is kept for the shader. */
  var ATAN = null;
  function atanLUT() {
    ATAN = new Float64Array(4098);
    for (var i = 0; i <= 4097; i++) ATAN[i] = Math.atan((i / 2048) - 1);
    return ATAN;
  }
  function rasterRefineRows(r, r2, j0, j1) {
    if (TEE.Body && TEE.Body.setSlab) TEE.Body.setSlab(r.pose.N, OPT.spineSlab);
    var SHAD = MAT.SHADOW * 256 + A.SIDX.SHADOW, SURF = 2.5;
    var W = r.W, px = r.px, R = r.R, half = r.half, blk = r.blk, codes = r.codes, inS = r.inS, cnt = r.cnt, sxA = r.sx, syA = r.sy;
    var pose = r.pose, o = r.apex, n = pose.n, L = pose.L, act = r.act;
    var halfW = W * px / 2, Rmax2 = r.yBot * r.yBot, R2 = R * R, tanH = Math.tan(half);
    var W2 = r2.W, H2 = r2.H, codes2 = r2.codes, inS2 = r2.inS, px2 = r2.px, halfW2 = W2 * px2 / 2, yTop2 = r2.yTop;
    var at = ATAN || atanLUT(), nb1 = blk ? blk.nb - 1 : 0, aScale = nb1 / (2 * half);
    if (j1 > r.H) j1 = r.H;
    for (var j = j0; j < j1; j++) {
      var y = r.yTop + (j + 0.5) * px;
      var bx = o[0] + n[0] * y, by = o[1] + n[1] * y, bz = o[2] + n[2] * y;
      var j2 = Math.floor((y - yTop2) / px2);
      for (var i = 0; i < W; i++) {
        var x = (i + 0.5) * px - halfW;
        if (Math.abs(x) > y * tanH) continue;
        var r2v = x * x + y * y;
        if (r2v > Rmax2 || r2v < R2) continue;
        var k = j * W + i;
        inS[k] = 1;
        var c;
        if (blk) {
          var ti = ((x / y) + 1) * 2048;                       // atan via LUT: |err| ≪ one bin
          var bi = Math.round((at[ti < 0 ? 0 : ti > 4096 ? 4096 : Math.round(ti)] + half) * aScale);
          if (bi < 0) bi = 0; else if (bi > nb1) bi = nb1;
          if (r.binIdx) r.binIdx[k] = bi;
          var bd = R + blk.d[bi] + SURF;
          if (r2v > bd * bd) { codes[k] = SHAD; cnt[SHAD & 255]++; continue; }
        }
        // coarse 3×3 neighbourhood uniform → keep its code; anything near a boundary is re-classified
        var i2 = Math.floor((x + halfW2) / px2), c2 = -1;
        if (i2 > 0 && i2 < W2 - 1 && j2 > 0 && j2 < H2 - 1) {
          c2 = codes2[j2 * W2 + i2];
          for (var dj = -1; dj <= 1 && c2 >= 0; dj++) for (var di = -1; di <= 1; di++) {
            var k2 = (j2 + dj) * W2 + (i2 + di);
            if (!inS2[k2] || codes2[k2] !== c2) { c2 = -1; break; }
          }
        }
        if (c2 >= 0 && c2 !== SHAD) c = c2;
        else {
          c = A.classify(bx + L[0] * x, by + L[1] * x, bz + L[2] * x, act);
          if (!c && R > 0 && Math.sqrt(r2v) - R < 14) c = SKIN_CODE;
        }
        codes[k] = c;
        if (c) { var s = c & 255; cnt[s]++; sxA[s] += x; syA[s] += y; }
      }
    }
  }

  /* area (cm²) of each named structure in the sector. Sub-structures fold into their
     parent: the atrial funnels into the atria, and every '<sid>_W' wall into '<sid>', so a
     hollow organ's area is its outer (serosa-to-serosa) area — what a learner measures. */
  var FOLD = { LAFUN: 'LA', RAFUN: 'RA' };
  /* '_W' walls, '_S' sinus/stripe and '_C' capsule fold into their organ; the liver tip is
     counted twice on purpose: as liver (it IS liver) and as LTIP (the RUQ view requires it) */
  var ALSO = { LTIP: 'LIVER', SDIA: 'DIAPHRAGM' };   // the liver tip is also liver; the diaphragm drawn along the spleen is also diaphragm
  function foldName(sid) {
    if (FOLD[sid]) return FOLD[sid];
    if (sid.length > 2 && sid.charAt(sid.length - 2) === '_') { var t = sid.slice(-1); if (t === 'W' || t === 'S' || t === 'C') return sid.slice(0, -2); }
    return sid;
  }
  function areas(r) {
    var out = {}, a = r.px * r.px / 100;
    for (var s = 1; s < A.SIDS.length; s++) {
      if (!r.cnt[s]) continue;
      var raw = A.SIDS[s], name = foldName(raw);
      out[name] = (out[name] || 0) + r.cnt[s] * a;
      if (ALSO[raw]) out[ALSO[raw]] = (out[ALSO[raw]] || 0) + r.cnt[s] * a;
    }
    return out;
  }

  /* label anchors: centroid snapped to the nearest pixel that belongs to the structure.
     Coordinates are apex-based like everything else in the raster. */
  var LABELLED = ['LV', 'RV', 'LA', 'RA', 'AOROOT', 'AOASC', 'ARCH', 'DAO', 'MPA', 'RPA', 'LPA', 'IVC', 'HEPV', 'CS', 'SPINE',
    'LUPV', 'LLPV', 'RUPV', 'RLPV', 'LVOT', 'RVOT', 'MV', 'TV', 'AV', 'PV', 'PAPAL', 'PAPPM', 'IVS', 'LIVER',
    'ANTRUM', 'GBODY', 'FUNDUS', 'PYLORUS', 'DUOD', 'PANC', 'SMA', 'CELIAC', 'SPLV', 'GB', 'COLON', 'RECTUS',
    // FAST (abdomen.js): kidneys, spleen, pelvis, bowel, free fluid, bones
    'LTIP', 'DIAPHRAGM', 'RKID', 'LKID', 'SPLEEN', 'BLADDER', 'UTERUS', 'PROST', 'SEMV', 'RECTUM', 'BOWEL', 'SIGMOID', 'ASCCOL', 'DESCCOL', 'PSOAS',
    'FF_TIP', 'FF_MOR', 'FF_RSUB', 'FF_LSUB', 'FF_SPR', 'FF_PEL', 'FF_LOOP', 'PUBIS', 'ILIUM', 'SACRUM', 'LUNG'];
  /* label anchors that must not be drawn on structures too small to matter: per-label minimum area (cm²) */
  var LABEL_MIN = { DIAPHRAGM: 0.6, SDIA: 0.3, LUNG: 3, RIB: 1, PSOAS: 1.5, FF_TIP: 0.15, FF_MOR: 0.15, FF_RSUB: 0.15, FF_LSUB: 0.15, FF_SPR: 0.15, FF_PEL: 0.15, FF_LOOP: 0.3 };
  function members(sid) {             // all sid indices that fold into this label (and those counted ALSO as it, unless they carry their own label)
    var out = [];
    for (var s = 1; s < A.SIDS.length; s++) { var raw = A.SIDS[s]; if (foldName(raw) === sid || (ALSO[raw] === sid && LABELLED.indexOf(raw) < 0)) out.push(s); }
    return out;
  }
  function labels(r, minCm2) {
    var res = [], a = r.px * r.px / 100, halfW = r.W * r.px / 2;
    LABELLED.forEach(function (sid) {
      var mem = members(sid); if (!mem.length) return;
      var c = 0, sxv = 0, syv = 0, isMem = {};
      mem.forEach(function (s) { c += r.cnt[s]; sxv += r.sx[s]; syv += r.sy[s]; isMem[s] = 1; });
      var min = (sid === 'MV' || sid === 'TV' || sid === 'AV' || sid === 'PV') ? 0.08 : (LABEL_MIN[sid] != null ? Math.max(LABEL_MIN[sid], minCm2 || 0) : (minCm2 || 0.5));
      if (c * a < min) return;
      var cx = sxv / c, cy = syv / c;
      // snap
      var gi = Math.round((cx + halfW) / r.px - 0.5), gj = Math.round((cy - r.yTop) / r.px - 0.5), best = null, bd = 1e9;
      for (var rad = 0; rad < 60 && !best; rad += 2) {
        for (var dj = -rad; dj <= rad; dj += 1) for (var di = -rad; di <= rad; di += 1) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== rad && rad) continue;
          var ii = gi + di, jj = gj + dj; if (ii < 0 || jj < 0 || ii >= r.W || jj >= r.H) continue;
          var code = r.codes[jj * r.W + ii] & 255;
          if (isMem[code]) { var d = di * di + dj * dj; if (d < bd) { bd = d; best = [ii, jj]; } }
        }
      }
      if (!best) return;
      res.push({ sid: sid, name: A.NAMES[sid] || sid, x: (best[0] + 0.5) * r.px - halfW, y: r.yTop + (best[1] + 0.5) * r.px, area: c * a });
    });
    return res;
  }

  /* ---------- picture ---------- */
  var BASE = [], TEX = [];
  function mat(m, base, tex) { if (m == null) return; BASE[m] = base; TEX[m] = tex; }
  mat(MAT.BG, 0.075, 0.5); mat(MAT.BLOOD, 0.012, 0.6); mat(MAT.MYO, 0.47, 0.28); mat(MAT.WALL, 0.58, 0.2);
  mat(MAT.VALVE, 0.97, 0.05); mat(MAT.PERI, 0.85, 0.15); mat(MAT.PAP, 0.52, 0.25); mat(MAT.LIVER, 0.28, 0.3);
  mat(MAT.AIR, 0.98, 0.08); mat(MAT.BONE, 0.95, 0.1); mat(MAT.SOFT, 0.42, 0.4); mat(MAT.DIAPH, 0.82, 0.18); mat(MAT.SHADOW, 0.085, 0.55);     // FAST v0.7's tone: a shadow is noisy dark grey, never mistaken for fluid
  // abdominal materials (numbers assigned in gastric.js, which loads before this file)
  mat(MAT.FLUID, 0.012, 0.6);      // clear fluid: anechoic
  mat(MAT.FLUIDB, 0.012, 0.6);     // clear fluid with scattered bright dots (a recent drink)
  mat(MAT.SOLID, 0.62, 0.55);      // "frosted glass": bright, coarse, heterogeneous
  mat(MAT.PANC, 0.5, 0.3);        // pancreas: a little brighter and finer than liver
  mat(MAT.GBRIGHT, 0.86, 0.12);    // bright wall layers (serosa, submucosa, mucosal interface)
  mat(MAT.GDARK, 0.2, 0.3);        // dark wall layers (muscularis propria, mucosa)
  mat(MAT.FATR, 0.9, 0.1);         // the bright fat ring around the SMA
  mat(MAT.MUSCLE, 0.3, 0.45);      // abdominal wall muscle (rectus), striated
  mat(MAT.FAT, 0.42, 0.4);         // subcutaneous fat
  mat(MAT.RFAT, 0.5, 0.3);         // retroperitoneal fat / crura around the aorta (cardiac v0.9)
  // FAST materials (numbers assigned in body.js)
  mat(MAT.KCORTEX, 0.25, 0.35);    // renal cortex: darker than liver and spleen
  mat(MAT.KSINUS, 0.78, 0.2);      // renal sinus: bright fat and vessels
  mat(MAT.SPLEEN, 0.33, 0.22);     // spleen: like liver, finer and a touch brighter
  mat(MAT.PFAT, 0.6, 0.25);        // perinephric fat: bright rim
  mat(MAT.UTERUS, 0.30, 0.3);      // myometrium (FAST v0.7's tone)
  mat(MAT.PROST, 0.4, 0.3);        // prostate

  /* options shared by all apps; an app switches them on in its own files, so the default
     picture of the other apps is unchanged */
  var OPT = { spineSlab: 0, enhance: false, enhanceGain: 0.55, enhanceLen: 40 };   // posterior acoustic enhancement behind fluid
  function setOptions(o) { for (var k in o) if (o[k] !== undefined) OPT[k] = o[k]; }

  function hash3(x, y, z) {
    var h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0;
    h = (h ^ (h >>> 13)) * 1274126177 | 0;
    return ((h ^ (h >>> 16)) & 1023) / 511.5 - 1;
  }

  /* smooth value noise (trilinear), range about −1..1 */
  function vnoise(x, y, z) {
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), fx = x - xi, fy = y - yi, fz = z - zi;
    fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
    var a = hash3(xi, yi, zi), b = hash3(xi + 1, yi, zi), c = hash3(xi, yi + 1, zi), d = hash3(xi + 1, yi + 1, zi);
    var e = hash3(xi, yi, zi + 1), f = hash3(xi + 1, yi, zi + 1), g = hash3(xi, yi + 1, zi + 1), h = hash3(xi + 1, yi + 1, zi + 1);
    var x1 = a + (b - a) * fx, x2 = c + (d - c) * fx, x3 = e + (f - e) * fx, x4 = g + (h - g) * fx;
    var y1 = x1 + (x2 - x1) * fy, y2 = x3 + (x4 - x3) * fy;
    return y1 + (y2 - y1) * fz;
  }

  /* intensity image (Uint8ClampedArray RGBA, W×H) */
  /* posterior acoustic enhancement: fluid path length along each scan line, per angular bin
     and depth step, read back per pixel by shade() when OPT.enhance is on */
  function fluidPath(r) {
    var W = r.W, Hh = r.H, px = r.px, R = r.R || 0, half = r.half || Math.PI / 4, yTop = r.yTop || 0, halfW = W * px / 2;
    var nb = Math.max(64, Math.round(W * 1.2)), nd = Math.ceil(r.D / px) + 1, f = new Float32Array(nb * nd);
    for (var b = 0; b < nb; b++) {
      var ang = -half + (b / (nb - 1)) * 2 * half, sa = Math.sin(ang), ca = Math.cos(ang), acc = 0;
      for (var d = 0; d < nd; d++) {
        var rr = R + d * px, i = Math.floor((sa * rr + halfW) / px), j = Math.floor((ca * rr - yTop) / px);
        if (i >= 0 && j >= 0 && i < W && j < Hh) { var m = r.codes[j * W + i] >> 8; if (m === MAT.FLUID || m === MAT.FLUIDB) acc += px; }
        f[b * nd + d] = acc;
      }
    }
    return { f: f, nb: nb, nd: nd };
  }

  /* shadeRows paints a row band into a caller-held buffer, so the high-detail pass can be
     spread over several timeslices; shade() is the original synchronous whole and, without
     opt, runs the exact same per-pixel expressions as v0.5 (byte-identical output).
     opt.noiseGrid (pixels ≥ 2) samples the speckle noise on a coarse grid and interpolates
     bilinearly — visually identical at sub-half-millimetre pixel sizes, several times
     cheaper — and switches the gamma to a lookup table and the shadow-bin lookup to the
     raster's cached binIdx. Only the HD pass asks for it.
     The posterior-enhancement table depends only on the finished raster, so it is computed
     once and cached on r: band-by-band shading gets exactly what one whole-image call got. */
  var POW = null;
  function powLUT() {                              // Math.pow(v, .85)*255 tabulated for the HD pass
    POW = new Float64Array(4098);
    for (var i = 0; i <= 4097; i++) POW[i] = Math.pow(i / 2730.6667, 0.85) * 255;
    return POW;
  }
  function shadeRows(r, img, j0, j1, gain, opt) {
    if (OPT.paint === 'physical') return shadePhysRows(r, img, j0, j1, gain);   // v0.8 (from FAST v0.12): see the block below shade(); off unless an app asks
    var W = r.W, p = r.pose, o = p.apex || p.tip, n = p.n, L = p.L;
    var R = r.R || 0, half = r.half || Math.PI / 4, yTop = r.yTop || 0;
    var halfW = W * r.px / 2, g = gain == null ? 1 : gain;
    var FP = OPT.enhance ? (r._fp || (r._fp = fluidPath(r))) : null;
    var grid = opt && opt.noiseGrid >= 2 ? Math.round(opt.noiseGrid) : 0;
    var pw = grid ? (POW || powLUT()) : null, binIdx = grid ? r.binIdx : null;
    var gw = 0, rowA = null, rowB = null;
    if (grid) gw = Math.floor(W / grid) + 2;
    function noiseRow(j) {                       // world-space speckle sampled every `grid` pixels
      var out = new Float64Array(gw), y = yTop + (j + 0.5) * r.px;
      for (var gi = 0; gi < gw; gi++) {
        var x = (gi * grid + 0.5) * r.px - halfW;
        var wx = o[0] + n[0] * y + L[0] * x, wy = o[1] + n[1] * y + L[1] * x, wz = o[2] + n[2] * y + L[2] * x;
        out[gi] = vnoise(wx / 1.4, wy / 1.4, wz / 1.4) * 0.7 + vnoise(wx / 3.7 + 17, wy / 3.7, wz / 3.7) * 0.5;
      }
      return out;
    }
    if (j1 > r.H) j1 = r.H;
    for (var j = j0; j < j1; j++) {
      var y = yTop + (j + 0.5) * r.px;
      var fy = 0;
      if (grid) {                                // rows jg and jg+grid bracket this row
        var jg = Math.floor(j / grid) * grid;
        if (!rowA || rowA.j !== jg) { rowA = noiseRow(jg); rowA.j = jg; rowB = null; }
        if (!rowB) { rowB = noiseRow(jg + grid); rowB.j = jg + grid; }
        fy = (j - jg) / grid;
      }
      for (var i = 0; i < W; i++) {
        var k = j * W + i, q = k * 4;
        if (!r.inS[k]) { img[q + 3] = 0; continue; }
        var x = (i + 0.5) * r.px - halfW, c = r.codes[k], m = c >> 8;
        var rho = Math.sqrt(x * x + y * y), depth = rho - R, att = 1.05 - 0.4 * (depth / r.D);
        if (FP) {
          var fb = Math.round((Math.atan2(x, y) + half) / (2 * half) * (FP.nb - 1)), fd = Math.floor(depth / r.px);
          if (fb < 0) fb = 0; else if (fb >= FP.nb) fb = FP.nb - 1;
          if (fd < 0) fd = 0; else if (fd >= FP.nd) fd = FP.nd - 1;
          var fl = FP.f[fb * FP.nd + fd];
          if (fl > 0 && m !== MAT.FLUID && m !== MAT.FLUIDB && m !== MAT.SHADOW) att *= 1 + OPT.enhanceGain * Math.min(1, fl / OPT.enhanceLen);
        }
        var wx = o[0] + n[0] * y + L[0] * x, wy = o[1] + n[1] * y + L[1] * x, wz = o[2] + n[2] * y + L[2] * x;
        var tx;
        if (grid) {
          var gi2 = i / grid, g0 = Math.floor(gi2), fx = gi2 - g0;
          var na = rowA[g0] + (rowA[g0 + 1] - rowA[g0]) * fx;
          var nbv = rowB[g0] + (rowB[g0 + 1] - rowB[g0]) * fx;
          tx = na + (nbv - na) * fy;
        } else tx = vnoise(wx / 1.4, wy / 1.4, wz / 1.4) * 0.7 + vnoise(wx / 3.7 + 17, wy / 3.7, wz / 3.7) * 0.5;
        var v = (BASE[m] || 0) * (1 + (TEX[m] || 0) * tx);
        if (m === MAT.BLOOD || m === MAT.FLUID) v = 0.012 + 0.012 * tx;
        else if (m === MAT.FLUIDB) { v = 0.012 + 0.012 * tx; var bb = vnoise(wx / 1.1 + 31, wy / 1.1, wz / 1.1); if (bb > 0.62) v = 0.55 + (bb - 0.62) * 2; }
        else if (m === MAT.SOLID) { var cs = vnoise(wx / 2.6 + 7, wy / 2.6, wz / 2.6); v = 0.5 + 0.28 * cs + 0.12 * tx; }
        else if (m === MAT.MUSCLE) { v = 0.28 + 0.1 * tx + 0.08 * Math.sin((wy) * 1.3 + tx * 2); }
        if (m === MAT.SHADOW && r.blk) {                                 // reverberation / clean shadow
          var bi2;
          if (binIdx) bi2 = binIdx[k];
          else {
            bi2 = Math.round((Math.atan2(x, y) + half) / (2 * half) * (r.blk.nb - 1));
            if (bi2 < 0) bi2 = 0; else if (bi2 >= r.blk.nb) bi2 = r.blk.nb - 1;
          }
          if (r.blk.k[bi2] === 1) {                                       // air: A-lines at multiples of the blocked depth
            var rr = depth / r.blk.d[bi2], nn = Math.round(rr);
            if (nn >= 2 && Math.abs(rr - nn) * r.blk.d[bi2] < 1.3) v = 0.34 / nn;
            else v += 0.05 * Math.max(0, tx);                              // "dirty" gas shadow
          }
        }
        if (depth < 2.5) v = Math.max(v, 0.5 - depth * 0.1);            // transducer contact
        var edge = Math.abs(Math.atan2(x, y)) / half; if (edge > 0.92) v *= 1 - (edge - 0.92) * 5;
        v = Math.max(0, v * att * g);
        var gv;
        if (pw) { var vi = v * 2730.6667; if (vi > 4096) vi = 4096; var v0 = vi | 0; gv = pw[v0] + (pw[v0 + 1] - pw[v0]) * (vi - v0); }
        else gv = Math.pow(v, 0.85) * 255;
        img[q] = gv; img[q + 1] = gv * 0.985; img[q + 2] = gv * 0.95; img[q + 3] = 255;
      }
    }
    return img;
  }
  function shade(r, gain) { return shadeRows(r, new Uint8ClampedArray(r.W * r.H * 4), 0, r.H, gain); }

  /* ================= PHYSICAL PAINT (v0.12, FAST) =================
     The paint above decides what tissue a pixel is and colours it: a level per material, times
     one plus smooth 1.4–3.7 mm "blob" noise. Where the tissue changes, the level steps. A machine
     never sees a boundary; it sees the echo of a BEAM — thin along its length, a couple of
     millimetres across, wider with depth — and the picture is built from that:
       1. reflectivity per material, formed through a point-spread function in the probe's own
          polar geometry (a Gaussian, σ constant in ANGLE across the beam, so the lateral smear
          grows with depth by itself; ~0.5–0.8 mm along the beam);
       2. speckle = |PSF ⊛ a white scatterer field| — Rayleigh amplitude, grain = beam size. The
          scatterers live in the TISSUE (hashed from quantised world coordinates), so the grain
          slides with the anatomy as the probe moves, as it does in life; a noise fixed to the
          screen would look wrong;
       3. specular interfaces: the reflectivity gradient gives each interface's normal, and it is
          bright in proportion to how squarely it faces the beam (|n·beam|³) — a capsule blazes on
          top of the kidney and fades at its sides; a diaphragm is a curve, not a ring;
       4. shadowing and posterior enhancement along each ray; then log compression to the display.
     Tuned against real FAST clips (REALISM.md, sets 01–03): beam width, liver grain, the LOW
     organ contrast (cortex ≈ 0.85 × liver, sinus ≈ 1.2 ×), a rim keeping ¾ of its brightness at
     the sides, "anechoic" reading 20–60 of 255, enhancement ≈ 1.85 × behind a full bladder.
     DISPLAY ONLY. Codes, areas, labels, the fluid tally and the score never see this. It is off
     unless an app sets OPT.paint = 'physical' (FAST does, in windows.js); the other apps' pictures
     are byte-identical to before. */
  var PB = [], PS = [], PG = [];                   // per material: reflectivity, specular weight, speckle amplitude
  function pmat(m, base, spec, grain) { if (m == null) return; PB[m] = base; PS[m] = spec; PG[m] = grain; }
  pmat(MAT.BG, 0.075, 0.1, 1.0); pmat(MAT.BLOOD, 0.03, 0, 0.5); pmat(MAT.MYO, 0.47, 0.3, 0.8); pmat(MAT.WALL, 0.58, 0.6, 0.7);
  pmat(MAT.VALVE, 0.9, 1.4, 0.4); pmat(MAT.PERI, 0.8, 1.4, 0.5); pmat(MAT.PAP, 0.52, 0.3, 0.8); pmat(MAT.LIVER, 0.32, 0.25, 0.9);
  pmat(MAT.AIR, 0.95, 1.2, 0.6); pmat(MAT.BONE, 0.9, 1.4, 0.5); pmat(MAT.SOFT, 0.33, 0.15, 0.9); pmat(MAT.DIAPH, 0.55, 1.6, 0.6);
  pmat(MAT.SHADOW, 0.04, 0, 1.0);                  // a shadow is dark AND the noisiest thing in the frame (rib shadow: mean 25, CV 0.7)
  pmat(MAT.FLUID, 0.03, 0, 0.5); pmat(MAT.FLUIDB, 0.03, 0, 0.5);   // "anechoic" is 20–60 of 255 on a real machine, never 0
  pmat(MAT.SOLID, 0.62, 0.3, 1.0); pmat(MAT.PANC, 0.48, 0.2, 0.8); pmat(MAT.GBRIGHT, 0.55, 1.0, 0.6); pmat(MAT.GDARK, 0.2, 0.2, 0.8);
  pmat(MAT.FATR, 0.85, 0.9, 0.6); pmat(MAT.MUSCLE, 0.27, 0.2, 0.9); pmat(MAT.FAT, 0.36, 0.15, 1.0); pmat(MAT.RFAT, 0.5, 0.4, 0.7);
  pmat(MAT.KCORTEX, 0.21, 0.25, 0.85); pmat(MAT.KSINUS, 0.42, 0.5, 0.8); pmat(MAT.SPLEEN, 0.33, 0.25, 0.75);
  pmat(MAT.PFAT, 0.55, 1.0, 0.7);                  // perinephric fat: a thick scattering layer with a specular boost, ¾ as bright at the sides
  pmat(MAT.UTERUS, 0.23, 0.35, 0.55); pmat(MAT.PROST, 0.35, 0.3, 0.7);
  /* the machine: beam width per probe (deg across, mm along), display compression and gain,
     how much of fully developed speckle to show, the specular gain */
  OPT.paint = 'blob';
  /* beam widths, from the measured speckle cells (a cell is ≈ 3.3 σ across): the curvilinear's
     3.4 mm at 4.5 cm sits 10.5 cm from ITS apex → σ ≈ 0.55°; the phased array's 1.9 mm at 4 cm
     sits 4 cm from its apex at the skin → σ ≈ 0.8°. Same physical beam, different angle. */
  OPT.psf = { th: 0.55, rho: 0.6 };                // curvilinear (set 02: 3.4 mm lateral at 4.5 cm, 2.0 mm axial)
  OPT.psfPhased = { th: 0.8, rho: 0.4 };           // phased array (set 01: 1.9 mm lateral at 4 cm)
  OPT.psfEndo = null;
  OPT.dyn = 20; OPT.gain = 0.40; OPT.grain = 0.6; OPT.specGain = 7; OPT.cell = 0.3;
  OPT.physStep = 0.6; OPT.speckleTail = 100;       // v0.9: one polar step for every pass; the speckle-tail clip (× the mean; 100 = no clip) — renal's windows.js sets the values it uses
  OPT.physEnhanceGain = 0.85; OPT.physEnhanceLen = 80;   // ≈ 1.85 × behind a full bladder, to the bottom of the picture (set 02); separate
                                                          // from enhanceGain/enhanceLen so the blob paint stays byte-identical

  function box1D(src, dst, n, stride, count, cstride, rad) {
    /* running-sum box blur of radius rad along one axis (n samples, `stride` apart), for each of
       `count` lines `cstride` apart; edges replicate. Three passes ≈ a Gaussian of σ ≈ rad·1.0 */
    var w = 2 * rad + 1;
    for (var c = 0; c < count; c++) {
      var base = c * cstride, s = 0, i;
      for (i = -rad; i <= rad; i++) s += src[base + Math.min(n - 1, Math.max(0, i)) * stride];
      for (i = 0; i < n; i++) {
        dst[base + i * stride] = s / w;
        var iAdd = Math.min(n - 1, i + rad + 1), iSub = Math.max(0, i - rad);
        s += src[base + iAdd * stride] - src[base + iSub * stride];
      }
    }
  }
  function blur2(a, tmp, nr, nt, radR, radT) {    // 3-pass box in rho then theta; the result is left in `a`
    var src = a, dst = tmp, p, t;
    for (p = 0; p < 3 && radR > 0; p++) { box1D(src, dst, nr, nt, nt, 1, radR); t = src; src = dst; dst = t; }
    for (p = 0; p < 3 && radT > 0; p++) { box1D(src, dst, nt, 1, nr, nt, radT); t = src; src = dst; dst = t; }
    if (src !== a) a.set(src);
    return a;
  }
  function physBuild(r) {
    var W = r.W, Hh = r.H, px = r.px, R = r.R || 0, half = r.half || Math.PI / 4, yTop = r.yTop || 0, D = r.D, halfW = W * px / 2;
    var p = r.pose, o = p.apex || p.tip, n = p.n, L = p.L, codes = r.codes, inS = r.inS;
    /* v0.9 (renal): ONE polar step for every pass. FAST's step followed the pixel size (1.2 mm while the hand moves, 0.5 settled, 0.3 in the
       high-detail passes), so each pass drew a different speckle pattern at a different grain size — the picture "blinked" when the probe
       settled and again as the sharper passes landed (measured: grey-level rms change 28 on settling, 19 at the 2× pass). */
    var step = OPT.physStep;
    var rho0 = yTop, nr = Math.ceil(Hh * px / step) + 1, dth = step / (R + D), nt = Math.ceil(2 * half / dth) + 1, N = nr * nt;
    var psf = R > 0 ? (R < 20 && OPT.psfEndo ? OPT.psfEndo : OPT.psf) : OPT.psfPhased;   // ObGyn v0.1: an endocavitary probe (tight curve) has its own beam
    var radR = Math.max(0, Math.round(psf.rho / step)), radT = Math.max(0, Math.round(psf.th * Math.PI / 180 / dth));
    var M = new Float32Array(N), RF = new Float32Array(N), SPW = new Float32Array(N), GR = new Float32Array(N), ZR = new Float32Array(N), ZI = new Float32Array(N);
    var EN = new Float32Array(N), FL = new Uint8Array(N), q = OPT.cell, eg = OPT.enhance ? OPT.physEnhanceGain : 0, el = OPT.physEnhanceLen;
    var it, ir, k;
    for (it = 0; it < nt; it++) {
      var th = -half + it * dth, sa = Math.sin(th), ca = Math.cos(th), acc = 0;
      for (ir = 0; ir < nr; ir++) {
        var rho = rho0 + ir * step, x = rho * sa, y = rho * ca, k0 = ir * nt + it;
        var i = Math.floor((x + halfW) / px), j = Math.floor((y - yTop) / px), m = MAT.SOFT;
        if (i >= 0 && j >= 0 && i < W && j < Hh && inS[j * W + i]) m = codes[j * W + i] >> 8;
        var fluid = m === MAT.FLUID || m === MAT.FLUIDB || m === MAT.BLOOD;
        FL[k0] = fluid ? 1 : m === MAT.SHADOW ? 2 : 0;
        // attenuation with depth (gain curve), then the brightening BEHIND fluid along this ray
        var depth = rho - R, att = 1.05 - 0.4 * depth / D; if (att < 0.35) att = 0.35;
        if (!fluid && m !== MAT.SHADOW && acc > 0) att *= 1 + eg * Math.min(1, acc / el);
        if (fluid) acc += step;
        EN[k0] = att;
        RF[k0] = PB[m] != null ? PB[m] : 0.3; SPW[k0] = PS[m] || 0; GR[k0] = PG[m] != null ? PG[m] : 0.9;
        // the scatterer field: white noise hashed from the world position, quantised to `q` mm
        var wx = o[0] + n[0] * y + L[0] * x, wy = o[1] + n[1] * y + L[1] * x, wz = o[2] + n[2] * y + L[2] * x;
        var cx = Math.round(wx / q), cy = Math.round(wy / q), cz = Math.round(wz / q);
        ZR[k0] = hash3(cx, cy, cz); ZI[k0] = hash3(cx + 7919, cy - 104729, cz + 1299709);
      }
    }
    var T1 = new Float32Array(N);
    for (k = 0; k < N; k++) M[k] = RF[k];
    /* the mean picture: reflectivity formed through the beam. The mean intensity follows the
       PSF's POWER, which is narrower than the amplitude PSF by √2 — so tissue boundaries are
       softened a little less than the grain is sized. */
    blur2(M, T1, nr, nt, Math.round(radR * 0.7), Math.round(radT * 0.7));
    blur2(ZR, T1, nr, nt, radR, radT); blur2(ZI, T1, nr, nt, radR, radT);
    /* speckle INTENSITY (|z|², exponentially distributed), not amplitude. Tried against real liver
       side by side (REALISM.md): the amplitude field shows its null network as dark worms once
       log-compressed, while the intensity field — deep nulls that the display floor swallows,
       bright grains on a darker ground — is what a machine actually shows. */
    var A = new Float32Array(N), sum = 0;
    for (k = 0; k < N; k++) { A[k] = ZR[k] * ZR[k] + ZI[k] * ZI[k]; sum += A[k]; }
    var mean = sum / N || 1, tail = OPT.speckleTail;
    /* v0.9 (renal): fully developed speckle intensity is exponentially distributed — a long tail of grains several times brighter than the
       mean, which on screen are the white "stars" Yuriy objected to (2 Oct 2026: "weird blinking light / starry night phenomenon"). A
       machine's display has speckle reduction and a limited dynamic range; clip the tail. */
    for (k = 0; k < N; k++) if (A[k] > tail * mean) A[k] = tail * mean;
    // specular interfaces from the reflectivity gradient: axial vs. across the beam
    var SP = new Float32Array(N), gmax = 1e-6;
    for (ir = 1; ir < nr - 1; ir++) {
      var rho2 = rho0 + ir * step;
      for (it = 1; it < nt - 1; it++) {
        k = ir * nt + it;
        var gr = (RF[k + nt] - RF[k - nt]) / (2 * step), gt = (RF[k + 1] - RF[k - 1]) / (2 * rho2 * dth);
        var g = Math.sqrt(gr * gr + gt * gt); if (g < 1e-9) continue;
        var facing = Math.abs(gr) / g;
        var v = g * facing * facing * facing * 0.5 * (SPW[k] + SPW[k - nt]);
        SP[k] = v; if (v > gmax) gmax = v;
      }
    }
    var SPb = blur2(SP, T1, nr, nt, Math.max(0, Math.round(radR * 1.2)), Math.max(0, Math.round(radT * 0.8)));
    var I = new Float32Array(N), dyn = OPT.dyn, gain = OPT.gain, gmix = OPT.grain, sg = OPT.specGain, ln = Math.log(1 + dyn);
    var fl = PB[MAT.FLUID], sh = PB[MAT.SHADOW];
    var gs = gmix / 0.6;
    for (k = 0; k < N; k++) {
      var an = A[k] / mean, sp = 1 + gmix * GR[k] * (an - 1); if (sp < 0) sp = 0;
      var val;
      /* fluid and shadow are painted AFTER the beam blur, so their margins stay crisp against
         the softened tissue around them — which is how they look: a fluid edge is the sharpest
         thing in a real frame, and a rib shadow has a wall. (The prototype in REALISM.md did
         this; without it the picture reads as fogged.) */
      if (FL[k] === 1) val = fl * (1 + 0.4 * gs * (an - 1)) * EN[k];          // v0.9 (renal): the noise in fluid and in a shadow follows the same grain control as the tissue (gs = 1 at FAST's 0.6)
      else if (FL[k] === 2) val = sh * (1 + 0.8 * gs * (an - 1)) * EN[k];
      else val = M[k] * sp * EN[k] + SPb[k] / gmax * sg * EN[k];
      if (val < 0) val = 0;
      I[k] = Math.log(1 + dyn * gain * val) / ln;
    }
    return { I: I, nr: nr, nt: nt, rho0: rho0, step: step, dth: dth };
  }
  function shadePhysRows(r, img, j0, j1, gain) {
    var P = r._phys || (r._phys = physBuild(r));
    var W = r.W, px = r.px, R = r.R || 0, half = r.half || Math.PI / 4, yTop = r.yTop || 0, halfW = W * px / 2, g = gain == null ? 1 : gain;
    var I = P.I, nr = P.nr, nt = P.nt, rho0 = P.rho0, step = P.step, dth = P.dth;
    if (j1 > r.H) j1 = r.H;
    for (var j = j0; j < j1; j++) {
      var y = yTop + (j + 0.5) * px;
      for (var i = 0; i < W; i++) {
        var k = j * W + i, q = k * 4;
        if (!r.inS[k]) { img[q + 3] = 0; continue; }
        var x = (i + 0.5) * px - halfW, rho = Math.sqrt(x * x + y * y), th = Math.atan2(x, y), depth = rho - R;
        var fr = (rho - rho0) / step - 0.5, ft = (th + half) / dth - 0.5;
        var ir = Math.floor(fr), it = Math.floor(ft), ar = fr - ir, at = ft - it;
        if (ir < 0) { ir = 0; ar = 0; } else if (ir >= nr - 1) { ir = nr - 2; ar = 1; }
        if (it < 0) { it = 0; at = 0; } else if (it >= nt - 1) { it = nt - 2; at = 1; }
        var b0 = ir * nt + it, v00 = I[b0], v01 = I[b0 + 1], v10 = I[b0 + nt], v11 = I[b0 + nt + 1];
        var v = (v00 + (v01 - v00) * at) * (1 - ar) + (v10 + (v11 - v10) * at) * ar;
        var m = r.codes[k] >> 8;
        if (m === MAT.SHADOW && r.blk) {                                 // A-lines behind gas, as the blob paint draws them
          var bi2 = r.binIdx ? r.binIdx[k] : Math.round((th + half) / (2 * half) * (r.blk.nb - 1));
          if (bi2 < 0) bi2 = 0; else if (bi2 >= r.blk.nb) bi2 = r.blk.nb - 1;
          if (r.blk.k[bi2] === 1) {
            var rr = depth / r.blk.d[bi2], nn = Math.round(rr);
            if (nn >= 2 && Math.abs(rr - nn) * r.blk.d[bi2] < 1.3) v = Math.max(v, 0.34 / nn);
          }
        }
        if (depth < 2.5) v = Math.max(v, 0.5 - depth * 0.1);            // transducer contact
        var edge = Math.abs(th) / half; if (edge > 0.92) v *= 1 - (edge - 0.92) * 5;
        v = Math.max(0, Math.min(1, v * g));
        var gv = Math.pow(v, 0.95) * 255;
        img[q] = gv; img[q + 1] = gv * 0.985; img[q + 2] = gv * 0.95; img[q + 3] = 255;
      }
    }
    return img;
  }

  /* outline of the imaged region in raster (apex-based) coordinates, for the screen and
     the 3D inset: a list of [x, y] points, closed. */
  function outline(r, nArc) {
    var pts = [], R = r.R || 0, half = r.half || Math.PI / 4, D = r.D, k, ang, n = nArc || 24;
    for (k = 0; k <= n; k++) { ang = -half + (2 * half) * k / n; pts.push([Math.sin(ang) * (R + D), Math.cos(ang) * (R + D)]); }
    if (R > 0) for (k = n; k >= 0; k--) { ang = -half + (2 * half) * k / n; pts.push([Math.sin(ang) * R, Math.cos(ang) * R]); }
    else pts.push([0, 0]);
    return pts;
  }

  TEE.Echo = { raster: raster, rasterBegin: rasterBegin, rasterRows: rasterRows, rasterRefineRows: rasterRefineRows,
    areas: areas, labels: labels, shade: shade, shadeRows: shadeRows, outline: outline, foldName: foldName, geom: geom,
    BASE: BASE, TEX: TEX, PB: PB, PS: PS, PG: PG, HALF: Math.PI / 4, setOptions: setOptions, OPT: OPT, LABELLED: LABELLED };
})(typeof window !== 'undefined' ? window : globalThis);
