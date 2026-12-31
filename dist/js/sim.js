/* ObGyn POCUS Simulator — © 2026 Yuriy Bronshteyn. All rights reserved. */
(function (_d) {
'use strict';
var Z$ = _d.Z$ || (_d.Z$ = {});
Z$.ENGINE = { version: '2026-12-29.1', files: ['vec', 'anatomy', 'body', 'echo', 'tte'], since: '' };
var V = {
v: function (x, y, z) { return [x, y, z]; },
add: function (a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; },
sub: function (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; },
mul: function (a, s) { return [a[0] * s, a[1] * s, a[2] * s]; },
dot: function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; },
cross: function (a, b) {
return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
},
len: function (a) { return Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]); },
norm: function (a) { var l = V.len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
lerp: function (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; },
 
comb: function (a, b, s, c, t) {
return [a[0] + b[0] * s + c[0] * t, a[1] + b[1] * s + c[1] * t, a[2] + b[2] * s + c[2] * t];
},
 
perp: function (a, n) { var d = V.dot(a, n); return V.norm([a[0] - n[0] * d, a[1] - n[1] * d, a[2] - n[2] * d]); },
 
rot: function (a, k, th) {
var c = Math.cos(th), s = Math.sin(th), d = V.dot(k, a) * (1 - c), x = V.cross(k, a);
return [a[0] * c + x[0] * s + k[0] * d, a[1] * c + x[1] * s + k[1] * d, a[2] * c + x[2] * s + k[2] * d];
},
angle: function (a, b) {
var d = V.dot(V.norm(a), V.norm(b));
return Math.acos(Math.max(-1, Math.min(1, d)));
},
 
frame: function (a, hint) {
var e1 = V.norm(a), e2 = V.perp(hint, e1), _jq = V.cross(e1, e2);
return [e1, e2, _jq];
},
DEG: Math.PI / 180
};
Z$.V = V;
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
var Z$ = _d.Z$, V = Z$.V;
 
var U = V.norm([0.576, 0.754, -0.314]);  
var LH = V.norm(V.cross([0, 0, -1], U));  
var TH = V.cross(LH, U);  
function H(a, l, h) { return [a * U[0] + l * LH[0] + h * TH[0], a * U[1] + l * LH[1] + h * TH[1], a * U[2] + l * LH[2] + h * TH[2]]; }
function Hd(a, l, h) { return V.norm(H(a, l, h)); }
 
function ell(c, _jp, e1, r) {  
var a0 = V.norm(_jp), _a0 = V.perp(e1, a0), _be = V.cross(a0, _a0);
return { t: 'E', c: c, ax: [a0, _a0, _be], r: r, br: Math.max(r[0], r[1], r[2]) };
}
function _cn(E, w) { return ell(E.c, E.ax[0], E.ax[1], [E.r[0] + w, E.r[1] + w, E.r[2] + w]); }
function _ah(pts, rads) {  
var segs = [], i, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
for (i = 0; i < pts.length - 1; i++) {
var a = pts[i], b = pts[i + 1], d = V.sub(b, a), L2 = V.dot(d, d);
var mid = V.lerp(a, b, 0.5), _t = Math.max(rads[i], rads[i + 1]);
segs.push({ a: a, d: d, L2: L2, r0: rads[i], r1: rads[i + 1], m: mid, br: Math.sqrt(L2) / 2 + _t });
}
pts.forEach(function (p, k) { for (var j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], p[j] - rads[k]); hi[j] = Math.max(hi[j], p[j] + rads[k]); } });
var c = V.lerp(lo, hi, 0.5);
return { t: 'T', pts: pts, rads: rads, segs: segs, c: c, br: V.len(V.sub(hi, lo)) / 2 };
}
function _lL(T, w) { return _ah(T.pts, T.rads.map(function (r) { return r + w; })); }
 
function spline(_al, n) {
var out = [], i, k;
for (i = 0; i < _al.length - 1; i++) {
var _r = _al[Math.max(0, i - 1)], _ae = _al[i], _aC = _al[i + 1], _bW = _al[Math.min(_al.length - 1, i + 2)];
for (k = 0; k < n; k++) {
var t = k / n, t2 = t * t, _fy = t2 * t, _a = [];
for (var j = 0; j < 3; j++) {
_a[j] = 0.5 * ((2 * _ae[j]) + (-_r[j] + _aC[j]) * t + (2 * _r[j] - 5 * _ae[j] + 4 * _aC[j] - _bW[j]) * t2 + (-_r[j] + 3 * _ae[j] - 3 * _aC[j] + _bW[j]) * _fy);
}
out.push(_a);
}
}
out.push(_al[_al.length - 1]);
return out;
}
function _bQ(E, x, y, z) {
var _b = x - E.c[0], dy = y - E.c[1], _e = z - E.c[2], a = E.ax;
var _aD = (_b * a[0][0] + dy * a[0][1] + _e * a[0][2]) / E.r[0];
var _cI = (_b * a[1][0] + dy * a[1][1] + _e * a[1][2]) / E.r[1];
var _a8 = (_b * a[2][0] + dy * a[2][1] + _e * a[2][2]) / E.r[2];
return _aD * _aD + _cI * _cI + _a8 * _a8 <= 1;
}
function _j5(T, x, y, z) {
var s = T.segs;
for (var i = 0; i < s.length; i++) {
var g = s[i], _ap = x - g.m[0], my = y - g.m[1], _a5 = z - g.m[2];
if (_ap * _ap + my * my + _a5 * _a5 > g.br * g.br) continue;
var px = x - g.a[0], _F = y - g.a[1], _u = z - g.a[2];
var t = (px * g.d[0] + _F * g.d[1] + _u * g.d[2]) / g.L2;
t = t < 0 ? 0 : t > 1 ? 1 : t;
var _z = px - g.d[0] * t, _x = _F - g.d[1] * t, _D = _u - g.d[2] * t, r = g.r0 + (g.r1 - g.r0) * t;
if (_z * _z + _x * _x + _D * _D <= r * r) return true;
}
return false;
}
function inside(S, x, y, z) { return S.t === 'E' ? _bQ(S, x, y, z) : _j5(S, x, y, z); }
function _lK(T, x, y, z) {
var s = T.segs, best = 1e9;
for (var i = 0; i < s.length; i++) {
var g = s[i], _ap = x - g.m[0], my = y - g.m[1], _a5 = z - g.m[2];
if (_ap * _ap + my * my + _a5 * _a5 > g.br * g.br) continue;
var px = x - g.a[0], _F = y - g.a[1], _u = z - g.a[2];
var t = (px * g.d[0] + _F * g.d[1] + _u * g.d[2]) / g.L2;
t = t < 0 ? 0 : t > 1 ? 1 : t;
var _z = px - g.d[0] * t, _x = _F - g.d[1] * t, _D = _u - g.d[2] * t, r = g.r0 + (g.r1 - g.r0) * t;
var d = Math.sqrt(_z * _z + _x * _x + _D * _D) - r;
if (d < best) best = d;
}
return best;
}
 
var M = [0, 0, 0];
var APEX = H(82, 0, 0);
var MV_RIDGE = Hd(0, 0.5, 0.866);  
var A0 = H(-3, -12, 19);  
var AR = Hd(-0.196, -0.63, 0.75);  
var TVC = H(6, -46, -2);  
var PVC = H(11, -2, 43);  
var LA_C = H(-26, -2, 14), RA_C = H(-8, -26, -2);
var SVC_J = H(-11, -28, 15), SVC_U = V.add(SVC_J, [-4, -5, 40]), _l8 = V.add(SVC_J, [-6, -8, 80]);
var IVC_J = H(-8, -27, -19), IVC_D = V.add(IVC_J, [0, -14, -30]), _j7 = V.add(IVC_J, [2, -30, -70]);
var _cC = V.norm([0.3, -0.55, 0.78]);
var PA_BIF = V.add(PVC, V.mul(_cC, 34));
 
var parts = [];
function part(_a) { _a.i = parts.length; parts.push(_a); return _a; }
 
 
var _jf = V.lerp(TVC, IVC_J, 0.38);
part({ sid: 'CS', cav: _ah([H(4, 24, -4), H(1, 14, -14), H(-1, 2, -18), _jf], [4, 4.2, 4.2, 4.5]), w: 1.3, conn: ['RA'] });
 
var _d5 = [V.add(A0, V.mul(AR, -6)), A0, V.add(A0, V.mul(AR, 10)), V.add(A0, V.mul(AR, 23)),
[-27, 28, 62], [-22, 20, 86], [-8, 0, 99], [5, -25, 101], [7, -45, 88], [-1, -56, 64],
[-7, -58, 20], [-6, -57, -40], [-4, -46, -95], [2, -40, -130], [8, -41, -165], [8, -41, -215]];
var _cY = [9.5, 11.5, 15.5, 12.8, 14, 13.5, 13, 12.5, 12, 11.5, 11, 11, 11, 10.5, 10, 9.5];
var _bg = spline(_d5, 6), _bH = [];
(function () {  
var n = 6;
for (var i = 0; i < _bg.length; i++) { var k = Math.min(_d5.length - 1, Math.floor(i / n)), f = (i % n) / n; _bH.push(k >= _d5.length - 1 ? _cY[k] : _cY[k] + (_cY[k + 1] - _cY[k]) * f); }
})();
 
function sub(pts, r, i0, _bP) { return _ah(pts.slice(i0, _bP + 1), r.slice(i0, _bP + 1)); }
var _iF = sub(_bg, _bH, 0, 18), _iD = sub(_bg, _bH, 18, 30), _iC = sub(_bg, _bH, 30, 54), _iE = sub(_bg, _bH, 54, _bg.length - 1);
part({ sid: 'AOROOT', cav: _iF, w: 2.2, conn: ['LVOT', 'AOASC'] });
part({ sid: 'AOASC', cav: _iD, w: 2.2, conn: ['AOROOT', 'ARCH'] });
part({ sid: 'ARCH', cav: _iC, w: 2.2, conn: ['AOASC', 'DAO'] });
part({ sid: 'DAO', cav: _iE, w: 2.4, conn: ['ARCH'] });
 
var _l7 = H(20, -24, 18);
part({ sid: 'MPA', cav: _ah([V.add(PVC, V.mul(_cC, -4)), PVC, V.add(PVC, V.mul(_cC, 18)), PA_BIF], [10.5, 11, 12.5, 12]), w: 2, conn: ['RVOT', 'RPA', 'LPA'] });
part({ sid: 'RPA', cav: _ah(spline([PA_BIF, [-4, -12, 64], [-28, -17, 61], [-52, -16, 57]], 4), [9, 8.5, 8, 7.5, 7.5, 7.5, 7.5, 7, 7, 7, 7, 7, 7]), w: 1.8, conn: ['MPA'] });
part({ sid: 'LPA', cav: _ah(spline([PA_BIF, [38, -12, 62], [52, -28, 52]], 4), [9, 8.5, 8, 8, 7.5, 7.5, 7, 7, 7]), w: 1.8, conn: ['MPA'] });
 
 
part({ sid: 'IVC', cav: _ah([V.add(IVC_J, [0, 0, 4]), IVC_J, IVC_D, _j7, [-36, -20, -120], [-38, -18, -165], [-38, -18, -215]], [9.5, 10, 10, 9.5, 9.5, 9, 9]), w: 1.6, conn: ['RA'] });
 
function vein(sid, a, l, h, d, len) {
var dir = V.norm(d), _a = V.add(H(a, l, h), V.mul(dir, 11)), e = V.add(_a, V.mul(dir, len));
return part({ sid: sid, cav: _ah([_a, V.add(_a, V.mul(dir, len * 0.5)), e], [7, 6.5, 6]), w: 1.4, conn: ['LA'] });
}
vein('LUPV', -30, 19, 16, V.add(V.mul(U, -0.3), V.add(V.mul(LH, 0.8), V.mul(TH, 0.5))), 32);
vein('LLPV', -32, 20, -6, V.add(V.mul(U, -0.35), V.add(V.mul(LH, 0.85), V.mul(TH, -0.3))), 30);
vein('RUPV', -34, -12, 16, V.add(V.mul(U, -0.7), V.add(V.mul(LH, -0.55), V.mul(TH, 0.35))), 32);
vein('RLPV', -36, -10, -6, V.add(V.mul(U, -0.75), V.add(V.mul(LH, -0.5), V.mul(TH, -0.3))), 30);
var _g6 = Hd(0.8, 0.12, 0.6), _kb = V.add(H(-12, 6, 20), V.mul(_g6, 10));
 
 
 
var _hS = ell(H(28, -33, 6), U, LH, [46, 31, 29]);
 
part({ sid: 'LVOT', cav: _ah([H(15, -8, 10), H(7, -10, 14), V.add(A0, V.mul(AR, -5))], [9, 10, 10]), w: 2.5, conn: ['LV', 'AOROOT'] });
part({ sid: 'RVOT', cav: _ah(spline([H(18, -28, 10), H(16, -24, 20), H(14, -17, 30), V.add(PVC, V.mul(_cC, -4))], 5),
[30, 28, 26, 24, 22, 20.5, 19, 18, 17, 16, 15, 14.4, 13.8, 13.2, 12.6, 12]), w: 4.5, conn: ['RV', 'MPA'] });
 
part({ sid: 'LAFUN', cav: _ah([LA_C, H(-2, 1, 0)], [16, 14]), w: 2.5, conn: ['LA', 'LV'], clip: { p: [0, 0, 0], n: V.mul(U, -1) } });
part({ sid: 'RAFUN', cav: _ah([RA_C, TVC], [15, 14]), w: 2.5, conn: ['RA', 'RV'], clip: { p: TVC, n: V.mul(U, -1) } });
 
var _hf = ell(H(30, 0, 0), U, LH, [52, 24, 24]);
var _eR = ell(H(30, 0, 0), U, LH, [61, 33, 33]);
part({ sid: 'LV', cav: _hf, out: _eR, conn: ['LAFUN', 'LVOT'], clip: { p: [0, 0, 0], n: U }, wallSid: 'LVMYO' });
part({ sid: 'RV', cav: _hS, out: _cn(_hS, 4.5), conn: ['RAFUN', 'RVOT'], clip: { p: TVC, n: U }, wallSid: 'RVMYO' });
 
var _ka = ell(LA_C, U, LH, [17, 22, 22]);
part({ sid: 'LA', cav: _ka, w: 2.5, conn: ['LAFUN', 'LAA', 'LUPV', 'LLPV', 'RUPV', 'RLPV'] });
var _kW = ell(RA_C, U, LH, [14, 15, 19]);
part({ sid: 'RA', cav: _kW, w: 2.5, conn: ['RAFUN', 'SVC', 'IVC'] });
 
var bySid = {};
parts.forEach(function (p) { bySid[p.sid] = p; });
parts.forEach(function (p) {
if (!p.out) { p.out = p.cav.t === 'E' ? _cn(p.cav, p.w) : _lL(p.cav, p.w); if (p.cav.t === 'T') p.tubeW = p.w; }
p.connMask = 0;
p.conn.forEach(function (s) { if (bySid[s]) p.connMask |= (1 << bySid[s].i); });
p.connMask |= (1 << p.i);
p.c = p.out.c; p.br = p.out.br;
});
 
var paps = [
{ sid: 'PAPAL', e: ell(H(52, 11, 11), U, LH, [13, 6.5, 6.5]) },  
{ sid: 'PAPPM', e: ell(H(50, -6, -14), U, LH, [13, 6.5, 6.5]) }  
];
 
function av(sid, c, ax, R, _ji) {  
var a = V.norm(ax), e1 = V.perp(_ji, a), e2 = V.cross(a, e1);
return { sid: sid, kind: 'semi', c: c, a: a, e1: e1, e2: e2, R: R, br: R + 8 };
}
function _fN(sid, c, n, _k4, Rv, Rw, dome) {  
var a = V.norm(n), e1 = V.perp(_k4, a), e2 = V.cross(a, e1);
return { sid: sid, kind: 'av', c: c, a: a, e1: e1, e2: e2, Rv: Rv, Rw: Rw, dome: dome, br: Math.max(Rv, Rw) + 8 };
}
var valves = [
_fN('MV', [0, 0, 0], U, MV_RIDGE, 17, 13, 9),
_fN('TV', TVC, Hd(1, 0.15, -0.1), Hd(0, 0.2, 1), 14, 12, 5),
av('AV', A0, AR, 11.5, Hd(0.8, -0.4, 0)),  
av('PV', PVC, _cC, 11, V.mul(U, -1))
];
 
var _k6 = { RV: 1, RA: 1, RAFUN: 1, MPA: 1 };
var _k5 = { RVOT: 1 };
var MAT = { BG: 0, BLOOD: 1, MYO: 2, WALL: 3, VALVE: 4, PERI: 5, PAP: 6, LIVER: 7 };
var _km = _cn(_hf, 6);
parts.forEach(function (p) { p.rs = !!_k6[p.sid]; p.ro = !!_k5[p.sid]; });
var LIVER = ell([-55, 15, -115], [1, 0, 0], [0, 1, 0], [85, 70, 55]);
var _kI = _cn(_eR, 3.5), _kJ = _cn(parts[bySid.RV.i].out, 1.5);
function _lT(v, x, y, z) {
var _b = x - v.c[0], dy = y - v.c[1], _e = z - v.c[2];
var ax = _b * v.a[0] + dy * v.a[1] + _e * v.a[2];
if (ax < -4 || ax > 9) return false;
var p = _b * v.e1[0] + dy * v.e1[1] + _e * v.e1[2], q = _b * v.e2[0] + dy * v.e2[1] + _e * v.e2[2];
if (v.kind === 'av') {
var _t = (p / v.Rv) * (p / v.Rv) + (q / v.Rw) * (q / v.Rw);
if (_t > 1.12) return false;
if (_t > 0.86 && ax > -2.5 && ax < 2.5) return true;  
if (_t > 1) return false;
var s = v.dome * (1 - Math.abs(q) / v.Rw * 1.0);  
return Math.abs(ax - s * Math.sqrt(Math.max(0, 1 - (p / v.Rv) * (p / v.Rv)))) < 1.3;
}
var r = Math.sqrt(p * p + q * q), f = r / v.R;
if (f > 1.08) return false;
if (f > 0.94 && ax > -4 && ax < 3) return true;  
if (f > 1) return false;
var surf = 2 - 6 * f * f;
if (Math.abs(ax - surf) < 1.0) return true;  
if (ax >= -2.2 && ax <= 2.2) {  
var ang = Math.atan2(q, p), k;
for (k = 0; k < 3; k++) {
var th = Math.PI / 3 + k * 2 * Math.PI / 3, _H = Math.abs(-Math.sin(th) * p + Math.cos(th) * q);
if (_H < 1.1 && (Math.cos(th) * p + Math.sin(th) * q) > 0) return true;
}
}
return false;
}
var SIDS = [], SIDX = {};
function _aF(s) { if (!(s in SIDX)) { SIDX[s] = SIDS.length; SIDS.push(s); } return SIDX[s]; }
_aF('BG');
parts.forEach(function (p) { p.sidI = _aF(p.sid); p.wallI = _aF(p.wallSid || 'WALL'); });
_aF('IVS'); paps.forEach(function (p) { p.sidI = _aF(p.sid); });
valves.forEach(function (v) { v.sidI = _aF(v.sid); });
_aF('PERI'); _aF('LIVER');
var IVS_I = SIDX.IVS, _la = parts[bySid.RV.i].out;
function near(_a, x, y, z) { var _b = x - _a.c[0], dy = y - _a.c[1], _e = z - _a.c[2]; return _b * _b + dy * dy + _e * _e <= _a.br * _a.br; }
function _f0(p, x, y, z) { var c = p.clip; return !c || ((x - c.p[0]) * c.n[0] + (y - c.p[1]) * c.n[1] + (z - c.p[2]) * c.n[2]) >= 0; }
function classify(x, y, z, act) {
var i, n, v, p;
if (_cu) { var _ct = _cu(x, y, z); if (_ct) return _ct; }  
var _cU = act ? act.valves : valves;
for (i = 0; i < _cU.length; i++) { v = _cU[i]; if (near(v, x, y, z) && _lT(v, x, y, z)) return MAT.VALVE * 256 + v.sidI; }
var pl = act ? act.parts : parts, _dJ = 0, firstShell = -1;
for (i = 0, n = pl.length; i < n; i++) {
p = pl[i];
if (!near(p, x, y, z) || !_f0(p, x, y, z)) continue;  
if (p.rs && _bQ(_eR, x, y, z)) continue;
if (p.ro && _bQ(_km, x, y, z)) continue;
var _eI;
if (p.cav.t === 'T' && p.tubeW != null) { var td = _lK(p.cav, x, y, z); if (td > p.tubeW) continue; _eI = td <= 0; }
else { if (!inside(p.out, x, y, z)) continue; _eI = inside(p.cav, x, y, z); }
if (_eI) {
if ((_dJ & ~p.connMask) === 0) {
if (p.sid === 'LV') { for (var k = 0; k < paps.length; k++) if (_bQ(paps[k].e, x, y, z)) return MAT.PAP * 256 + paps[k].sidI; }
return MAT.BLOOD * 256 + p.sidI;
}
break;
}
_dJ |= (1 << p.i);
if (firstShell < 0) firstShell = i;
}
if (firstShell >= 0 || i < n) {
var _cB = pl[firstShell >= 0 ? firstShell : i];
if (_cB.sid === 'LV') return MAT.MYO * 256 + (inside(_la, x, y, z) ? IVS_I : _cB.wallI);
if (_cB.sid === 'RV') return MAT.MYO * 256 + _cB.wallI;
return MAT.WALL * 256 + _cB.wallI;
}
if (_bQ(_kI, x, y, z) && ((x) * U[0] + y * U[1] + z * U[2]) > -2) return MAT.PERI * 256 + SIDX.PERI;
if (inside(_kJ, x, y, z) && _f0(parts[bySid.RV.i], x, y, z)) return MAT.PERI * 256 + SIDX.PERI;
if (_cg) return _cg(x, y, z, true);  
if (_bQ(LIVER, x, y, z)) return MAT.LIVER * 256 + SIDX.LIVER;
return 0;
}
var _cg = null, _cu = null;
function setBackground(_P) { _cg = _P; }
function setForeground(_P) { _cu = _P; }
var _jR = -72;  
function blocking(x, y, z) {
if (_cu) { var _ct = _cu(x, y, z); if (_ct) return _ct >> 8; }
var m = z > _jR ? classify(x, y, z) >> 8 : (_cg ? _cg(x, y, z, true) >> 8 : 0);
return m === MAT.AIR || m === MAT.BONE ? m : 0;
}
 
function cull(_a, _eZ, pad) {
pad = pad || 0;
function _cw(s) { return Math.abs((s.c[0] - _a[0]) * _eZ[0] + (s.c[1] - _a[1]) * _eZ[1] + (s.c[2] - _a[2]) * _eZ[2]) <= s.br + pad; }
return { parts: parts.filter(_cw), valves: valves.filter(_cw) };
}
var NAMES = {
AOROOT: 'Ao root', AOASC: 'Asc Ao', ARCH: 'Arch', DAO: 'Desc Ao', MPA: 'MPA', RPA: 'RPA', LPA: 'LPA',
SVC: 'SVC', IVC: 'IVC', CS: 'Coronary sinus', LUPV: 'LUPV', LLPV: 'LLPV', RUPV: 'RUPV', RLPV: 'RLPV', LAA: 'LAA',
LVOT: 'LVOT', RVOT: 'RVOT', LAFUN: 'LA', RAFUN: 'RA', LV: 'LV', RV: 'RV', LA: 'LA', RA: 'RA',
MV: 'MV', TV: 'TV', AV: 'AV', PV: 'PV', PAPAL: 'AL pap', PAPPM: 'PM pap', IVS: 'IVS', LVMYO: 'LV wall', RVMYO: 'RV wall', LIVER: 'Liver'
};
Z$.Anatomy = {
U: U, LH: LH, TH: TH, H: H, Hd: Hd, MAT: MAT, SIDS: SIDS, SIDX: SIDX, NAMES: NAMES,
parts: parts, bySid: bySid, valves: valves, paps: paps, classify: classify, blocking: blocking, cull: cull, inside: inside, setBackground: setBackground, setForeground: setForeground,
spline: spline,
L: { M: M, APEX: APEX, A0: A0, AR: AR, TVC: TVC, PVC: PVC, LA_C: LA_C, RA_C: RA_C, PA_BIF: PA_BIF,
SVC_J: SVC_J, SVC_U: SVC_U, IVC_J: IVC_J, IVC_D: IVC_D, LAA: V.add(_kb, V.mul(_g6, 14)), MV_RIDGE: MV_RIDGE },
aorta: { pts: _bg, r: _bH }
};
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
var Z$ = _d.Z$, V = Z$.V, A = Z$.Anatomy, MAT = A.MAT, SIDS = A.SIDS, SIDX = A.SIDX;
 
MAT.AIR = 8; MAT.BONE = 9; MAT.SOFT = 10; MAT.DIAPH = 11; MAT.SHADOW = 12;
MAT.FLUID = 13; MAT.FLUIDB = 14; MAT.SOLID = 15; MAT.PANC = 16; MAT.GBRIGHT = 17; MAT.GDARK = 18;
MAT.FATR = 19; MAT.MUSCLE = 20; MAT.FAT = 21;
MAT.RFAT = 22;  
MAT.KCORTEX = 23; MAT.KSINUS = 24; MAT.SPLEEN = 25; MAT.PFAT = 26; MAT.UTERUS = 27; MAT.PROST = 28;  
function sid(s) { if (!(s in SIDX)) { SIDX[s] = SIDS.length; SIDS.push(s); } return SIDX[s]; }
var _jZ = sid('SKIN'), _jW = sid('FAT'), _jX = sid('MUSCLE'), _dm = sid('RIB'),
_gU = sid('STERNUM'), _gS = sid('LUNG'), _gO = sid('DIAPHRAGM'), _gP = sid('HEPV'),
_jY = sid('SHADOW'), _eE = sid('SOFT'), _eF = sid('SPINE'),
_eD = sid('RFAT'), I_LTIP = sid('LTIP'), _eC = sid('PUBIS'), _gQ = sid('ILIUM'), _gT = sid('SACRUM');
var _gR = SIDX.LIVER;
 
var P = {
X0: -12, YC: -12, AX: 160, BY: 118,  
taperZ: [-220, -380], taperBY: 90,  
zPubis: -412,  
dSkin: 3, dFat: 9, dMusc: 21,  
sternHalf: 15, sternTop: 105, xiphoid: -62, sternDeep: 23,
ribZ0: 75, ribPitch: 30, ribN: 6, ribHalf: 5, ribSlope: 0.35, ribDeep: 19,
ribLowN: 5, ribTilt: 0.6, ribEndDeg: [55, 70, 88, 100, 135],  
costalSlope: 0.62,  
diaBase: -56, diaRise: 30, diaPeak: -60, diaWidth: 2400, diaHalf: 3.5,  
diaLatFrom: 105, diaLatDrop: 145,  
diaPostFrom: 0.35, diaPostDrop: 120,  
lungRecess: 60,  
lungTop: 150,
medHalf: 15, medZmin: -55,  
notchPS: { x: [-4, 46], z: [-30, 48], y: 12 },  
notchAP: { x: [26, 82], z: [-62, -8], y: 45 },  
liver: { c: [-48, 15, -84], r: [92, 75, 58] },  
liverL: { c: [4, 62, -92], r: [74, 22, 48] },  
liverR2: { c: [-100, -22, -150], r: [52, 50, 85] }, liverTipZ: 25,  
liverSplitX: -20, liverSplitZ: -62,  
aoClear: 8, aoClearZmax: 15,  
spineHalf: 18, spineFront: -70, spineBack: -112, spinePitch: 30, spineDisc: 4,
lumbarFront: -40, lumbarHalf: 24, lumbarZ: [-75, -125],  
sacrumTop: -300, sacrumDrop: 90, sacrumPow: 1.2, sacrumHalf: 45, sacrumThick: 32,  
pubis: { z: [-412, -378], halfW: 70, d0: 9, d1: 34, ramiDeg: [35, 80], ramiZ: [-412, -386] },  
ilium: { z: [-400, -270], deg: [80, 170], d0: 17, d1: 51 },  
decub: [0, 0]  
};
var _aA = [0, 0], _hF = 'supine';
function setPosition(p) { _hF = p || 'supine'; _aA = [0, 0]; }
function position() { return _hF; }
 
function by(z) {  
if (z >= P.taperZ[0]) return P.BY;
if (z <= P.taperZ[1]) return P.taperBY;
return P.BY + (P.taperBY - P.BY) * (P.taperZ[0] - z) / (P.taperZ[0] - P.taperZ[1]);
}
var _aH = null;  
function setBulge(b) { _aH = b || null; }
function bulge(z) {
if (!_aH) return 0;
var f = (z - _aH.z0) / _aH.step, i = Math.floor(f); if (i < 0 || i >= _aH.h.length - 1) return 0;
return _aH.h[i] + (_aH.h[i + 1] - _aH.h[i]) * (f - i);
}
function _ch(dy, z) { return dy > 0 ? by(z) + bulge(z) : by(z); }  
function _i1(dy, z) { return _i2(z) + (dy > 0 && _aH ? (bulge(z + 1) - bulge(z - 1)) / 2 : 0); }
function _i2(z) { return (z < P.taperZ[0] && z > P.taperZ[1]) ? (P.BY - P.taperBY) / (P.taperZ[0] - P.taperZ[1]) : 0; }
function skinY(x, z) {  
var q = (x - P.X0) / P.AX; if (Math.abs(q) >= 0.995) return null;
z = z == null ? 0 : z; return P.YC + (by(z) + bulge(z)) * Math.sqrt(1 - q * q);
}
 
function _eJ(_b, dy, z) {
var b = _ch(dy, z), _aM = 2 * _b / (P.AX * P.AX), _aN = 2 * dy / (b * b), _dk = -2 * dy * dy / (b * b * b) * _i1(dy, z);
return V.norm([-_aM, -_aN, -_dk]);
}
function inwardN(x) { return _eJ(x - P.X0, skinY(x, 0) - P.YC, 0); }
function phiOf(_b, dy, z) { return Math.atan2(_b / P.AX, dy / _ch(dy, z)); }  
function surfaceAt(phi, z) {  
var b = _ch(Math.cos(phi), z), _b = P.AX * Math.sin(phi), dy = b * Math.cos(phi);
return { p: [P.X0 + _b - _aA[0], P.YC + dy - _aA[1], z], n: _eJ(_b, dy, z), t: [0, 0, 1], phi: phi };
}
function surface(u, v, W) {
if (v < P.zPubis) return null;
if (!W || !W.side || W.side === 'front') {
var y = skinY(u, v); if (y == null) return null;
return { p: [u - _aA[0], y - _aA[1], v], n: _eJ(u - P.X0, y - P.YC, v), t: [0, 0, 1], phi: phiOf(u - P.X0, y - P.YC, v) };
}
var phi = W.phi0 * V.DEG, _fu = W.side === 'left' ? -1 : 1, s = 0, step = 1;
var arc = Math.abs(u), dir = (u >= 0 ? 1 : -1) * _fu;
while (s < arc) {  
var r = Math.hypot(P.AX * Math.cos(phi), _ch(Math.cos(phi), v) * Math.sin(phi)), _gh = Math.min(step, arc - s);
phi += dir * _gh / r; s += _gh;
}
return surfaceAt(phi, v);
}
function costalMargin(_b) { return P.xiphoid - P.costalSlope * Math.abs(_b); }
function smooth(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
function diaZ(_b) {  
var t = _b - P.diaPeak;
return P.diaBase + P.diaRise * Math.exp(-t * t / P.diaWidth);
}
 
function diaZ2(_b, dy) {
var _kf = (Math.abs(_b) - P.diaLatFrom) / (P.AX - P.diaLatFrom);
var _kP = (-dy / P.BY - P.diaPostFrom) / (1 - P.diaPostFrom);
var _jn = Math.max(P.diaLatDrop * smooth(_kf), P.diaPostDrop * smooth(_kP));
return diaZ(_b) - _jn;
}
 
function spineFront(z) {
var z0 = P.lumbarZ[0], z1 = P.lumbarZ[1];
if (z >= z0) return P.spineFront; if (z <= z1) return P.lumbarFront;
return P.spineFront + (P.lumbarFront - P.spineFront) * (z0 - z) / (z0 - z1);
}
function _lx(z) { return z < P.lumbarZ[1] ? P.lumbarHalf : z > P.lumbarZ[0] ? P.spineHalf : P.spineHalf + (P.lumbarHalf - P.spineHalf) * (P.lumbarZ[0] - z) / (P.lumbarZ[0] - P.lumbarZ[1]); }
function sacrumFront(z) {  
var f = (P.sacrumTop - z) / (P.sacrumTop - P.zPubis); f = f < 0 ? 0 : f > 1 ? 1 : f;
return P.lumbarFront - P.sacrumDrop * Math.pow(f, P.sacrumPow || 1.5);
}
function _gV(b, x, y, z) { return x >= b.x[0] && x <= b.x[1] && z >= b.z[0] && z <= b.z[1] && y >= b.y; }
function _gj(E, x, y) {
var c = E.c, r = E.r;
var t = 1 - ((x - c[0]) / r[0]) * ((x - c[0]) / r[0]) - ((y - c[1]) / r[1]) * ((y - c[1]) / r[1]);
return t <= 0 ? -1e9 : c[2] + r[2] * Math.sqrt(t);
}
function liverTopZ(x, y) { return Math.max(_gj(P.liver, x, y), _gj(P.liverR2, x, y)); }  
function inEll(E, x, y, z) {
var c = E.c, r = E.r, a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2];
return a * a + b * b + d * d <= 1;
}
function insideLiver(x, y, z) {
if (inEll(P.liverL, x, y, z)) return true;
if (inEll(P.liverR2, x, y, z)) return true;
if (!inEll(P.liver, x, y, z)) return false;
return z >= P.liverSplitZ || x <= P.liverSplitX;
}
function isLiverTip(x, y, z) { return z < P.liverR2.c[2] - P.liverR2.r[2] + P.liverTipZ && inEll(P.liverR2, x, y, z); }
var _g1 = A.L.IVC_J, _g0 = A.L.IVC_D, _dl = V.lerp(_g1, _g0, 0.6);
var _gL = V.norm(V.sub(_g0, _g1));
var _gM = V.perp([1, 0, 0], _gL);  
var _jU = V.norm(V.cross(_gL, _gM));  
function _ez(a, b, len) {
return V.add(_dl, V.mul(V.norm(V.add(V.mul(_gM, a), V.mul(_jU, b))), len));
}
var _eA = [[_dl, _ez(-1, 0.3, 66)],  
[_dl, _ez(-0.4, -0.92, 58)],  
[_dl, _ez(0.88, -0.45, 52)]];  
function _j4(x, y, z) {
for (var i = 0; i < _eA.length; i++) {
var a = _eA[i][0], b = _eA[i][1];
var _b = b[0] - a[0], dy = b[1] - a[1], _e = b[2] - a[2];
var px = x - a[0], _F = y - a[1], _u = z - a[2];
var t = (px * _b + _F * dy + _u * _e) / (_b * _b + dy * dy + _e * _e);
t = t < 0 ? 0 : t > 1 ? 1 : t;
var _z = px - _b * t, _x = _F - dy * t, _D = _u - _e * t;
var r = 7.0 - 3.2 * t;
if (_z * _z + _x * _x + _D * _D <= r * r) return true;
}
return false;
}
var _bf = A.aorta, _d4 = [];
(function () {
for (var i = 0; i < _bf.pts.length - 1; i++) {
if (_bf.pts[i][2] > P.aoClearZmax && _bf.pts[i + 1][2] > P.aoClearZmax) continue;
var a = _bf.pts[i], b = _bf.pts[i + 1], d = V.sub(b, a);
_d4.push({ a: a, d: d, L2: V.dot(d, d) || 1e-6, r: Math.max(_bf.r[i], _bf.r[i + 1]) + 2.4 + P.aoClear });
}
})();
function nearAorta(x, y, z) {
if (z > P.aoClearZmax + 30 || Math.abs(x + 10) > 60 || y > 20) return false;  
for (var i = 0; i < _d4.length; i++) {
var g = _d4[i], px = x - g.a[0], _F = y - g.a[1], _u = z - g.a[2];
var t = (px * g.d[0] + _F * g.d[1] + _u * g.d[2]) / g.L2; t = t < 0 ? 0 : t > 1 ? 1 : t;
var _z = px - g.d[0] * t, _x = _F - g.d[1] * t, _D = _u - g.d[2] * t;
if (_z * _z + _x * _x + _D * _D <= g.r * g.r) return true;
}
return false;
}
var _hz = Math.acos(-30 / P.BY) / V.DEG;  
function ribAt(k, _b, _cG) {
var _as = Math.abs(_cG);
if (k < P.ribN) {  
var _jo = P.AX * Math.sin(_hz * V.DEG);
return P.ribZ0 - k * P.ribPitch - P.ribSlope * _jo + P.ribTilt * (_as - _hz);
}
return P.ribZ0 - k * P.ribPitch - P.ribSlope * P.AX + P.ribTilt * (_as - 90);  
}
var _cP = { t: 0, n: [0, 0, 0] };
function setSlab(n, t) { _cP.t = t || 0; if (n) _cP.n = n; }
function _h4(x, y, z, _b) {
var _ba = spineFront(z), _gN = _lx(z), _em = P.spineFront - P.spineBack;
if (!(Math.abs(_b) <= _gN && y <= _ba && y >= _ba - _em && ((z % P.spinePitch) + P.spinePitch) % P.spinePitch > P.spineDisc)) return false;
var _x = (y - (_ba - _em / 2)) / (_em / 2), _z = _b / _gN;
return z > P.lumbarZ[0] || _x < 0 || _z * _z + _x * _x <= 1;
}
function boneAt(x, y, z, _b, depth) {
 
if (z < P.sacrumTop) {
var _hZ = sacrumFront(z), _br = P.sacrumHalf + (z > P.sacrumTop - 40 ? 15 * (1 - (P.sacrumTop - z) / 40) : 0);  
if (Math.abs(_b) <= _br && y <= _hZ && y >= _hZ - P.sacrumThick) return MAT.BONE * 256 + _gT;
} else {
if (_h4(x, y, z, _b)) return MAT.BONE * 256 + _eF;
if (_cP.t > 0 && z < P.lumbarZ[0] && Math.abs(_b) < 40 && y > -100 && y < -20) {
var _ad = _cP.n;
for (var _dK = -2; _dK <= 2; _dK++) { if (!_dK) continue; var _ds = _cP.t * _dK / 2;
if (_h4(x + _ad[0] * _ds, y + _ad[1] * _ds, z + _ad[2] * _ds, _b + _ad[0] * _ds)) return MAT.BONE * 256 + _eF; }
}
}
var dy = y - P.YC, _cG = phiOf(_b, dy, z) / V.DEG, _as = Math.abs(_cG);
 
if (z <= P.pubis.z[1] && z >= P.pubis.z[0]) {
if (dy > 0 && Math.abs(_b) <= P.pubis.halfW && depth >= P.pubis.d0 && depth <= P.pubis.d1) return MAT.BONE * 256 + _eC;
if (_as >= P.pubis.ramiDeg[0] && _as <= P.pubis.ramiDeg[1] && z >= P.pubis.ramiZ[0] && z <= P.pubis.ramiZ[1] && depth >= P.dMusc && depth <= P.dMusc + 20) return MAT.BONE * 256 + _eC;
}
if (z <= P.ilium.z[1] && z >= P.ilium.z[0] && _as >= P.ilium.deg[0] && _as <= P.ilium.deg[1] && depth >= P.ilium.d0 && depth <= P.ilium.d1) return MAT.BONE * 256 + _gQ;
if (depth >= P.dFat && depth <= P.sternDeep && Math.abs(_b) <= P.sternHalf && dy > -30 &&
z >= P.xiphoid && z <= P.sternTop) return MAT.BONE * 256 + _gU;
if (depth < P.dFat || depth > P.ribDeep) return 0;
var k;
if (dy > -30) {  
if (Math.abs(_b) > P.sternHalf && z >= costalMargin(_b)) {
var _lq = P.ribSlope * Math.abs(_b);
for (k = 0; k < P.ribN; k++) {
if (Math.abs(z - (P.ribZ0 - k * P.ribPitch - _lq)) <= P.ribHalf) return MAT.BONE * 256 + _dm;
}
}
} else if (_as <= 165) {  
for (k = 0; k < P.ribN; k++) if (Math.abs(z - ribAt(k, _b, _cG)) <= P.ribHalf) return MAT.BONE * 256 + _dm;
}
 
if (_as <= 165) {
for (k = 0; k < P.ribLowN; k++) {
if (_as < P.ribEndDeg[k]) continue;
if (Math.abs(z - ribAt(P.ribN + k, _b, _cG)) <= P.ribHalf) return MAT.BONE * 256 + _dm;
}
}
return 0;
}
 
function depthOf(_b, dy, z) {
var b = _ch(dy, z == null ? 0 : z), _hK = _b / P.AX, _hL = dy / b, _a8 = _hK * _hK + _hL * _hL;
if (_a8 >= 1) return -1;
var q = Math.sqrt(_a8);
if (q < 1e-3) return b;
return (1 / q - 1) * Math.hypot(_b, dy);
}
function foreground(_ak, _c3, bz) {
var x = _ak + _aA[0], y = _c3 + _aA[1], z = bz;
if (z < P.zPubis) return 0;
var _b = x - P.X0, dy = y - P.YC, depth = depthOf(_b, dy, z);
if (depth < 0) return 0;
return boneAt(x, y, z, _b, depth);
}
 
var _d0 = null;
function setAbdomen(_P) { _d0 = _P; }
 
var _ej = null, _ek = null;
function setDomeTop(_P, _lo) { _ej = _P; _ek = _lo || null; }  
function floorZ(x, y) {  
var f = Math.max(diaZ2(x - P.X0, y - P.YC), liverTopZ(x, y));
if (_ej) { var d = _ej(x, y); if (d > f) f = d; }
return f;
}
 
function classify(_ak, _c3, bz, _iR) {
var x = _ak + _aA[0], y = _c3 + _aA[1], z = bz;
if (z < P.zPubis) return 0;  
var _b = x - P.X0, dy = y - P.YC, depth = depthOf(_b, dy, z);
if (depth < 0) return 0;  
if (!_iR) { var _fQ = boneAt(x, y, z, _b, depth); if (_fQ) return _fQ; }
if (depth <= P.dSkin) return MAT.SOFT * 256 + _jZ;
if (depth <= P.dFat) return MAT.FAT * 256 + _jW;
if (depth <= P.dMusc) return MAT.MUSCLE * 256 + _jX;
var _1 = floorZ(x, y);  
if (Math.abs(z - _1) <= P.diaHalf && !(_ek && _ek(x, y))) return MAT.DIAPH * 256 + _gO;
if (z > _1) {  
var _kr = Math.abs(_b) <= P.medHalf && z >= P.medZmin;
if (z < diaZ(_b) - P.lungRecess) return MAT.SOFT * 256 + _eE;  
if (!_kr && z < P.lungTop && !_gV(P.notchPS, x, y, z) && !_gV(P.notchAP, x, y, z))
return MAT.AIR * 256 + _gS;
if (nearAorta(x, y, z)) return MAT.RFAT * 256 + _eD;
return MAT.SOFT * 256 + _eE;
}
if (_d0) { var g = _d0(x, y, z); if (g) return g; }  
if (_j4(_ak, _c3, bz)) return MAT.BLOOD * 256 + _gP;  
if (nearAorta(x, y, z)) return MAT.RFAT * 256 + _eD;  
if (insideLiver(x, y, z)) return MAT.LIVER * 256 + (isLiverTip(x, y, z) ? I_LTIP : _gR);
return MAT.SOFT * 256 + _eE;
}
Z$.Body = {
P: P, classify: classify, foreground: foreground, boneAt: boneAt, surface: surface, surfaceAt: surfaceAt, skinY: skinY, inwardN: inwardN, by: by, phiOf: phiOf,
costalMargin: costalMargin, diaZ: diaZ, diaZ2: diaZ2, spineFront: spineFront, sacrumFront: sacrumFront, depthOf: depthOf, insideLiver: insideLiver, isLiverTip: isLiverTip, liverTopZ: liverTopZ, inEll: inEll, nearAorta: nearAorta, ribAt: ribAt,
setPosition: setPosition, position: position, setAbdomen: setAbdomen, setSlab: setSlab, setBulge: setBulge, bulge: bulge, setDomeTop: setDomeTop, floorZ: floorZ, liverTopZ2: liverTopZ,
offset: function () { return _aA; },
SID: { RIB: _dm, STERNUM: _gU, LUNG: _gS, DIAPHRAGM: _gO, HEPV: _gP, SHADOW: _jY, LIVER: _gR, SPINE: _eF, RFAT: _eD, LTIP: I_LTIP, PUBIS: _eC, ILIUM: _gQ, SACRUM: _gT }
};
 
A.NAMES.LUNG = 'Lung'; A.NAMES.RIB = 'Rib'; A.NAMES.STERNUM = 'Sternum';
A.NAMES.DIAPHRAGM = 'Diaphragm'; A.NAMES.HEPV = 'Hepatic v'; A.NAMES.LIVER = 'Liver'; A.NAMES.LTIP = 'Liver tip';
A.NAMES.SKIN = 'Skin'; A.NAMES.FAT = 'Fat'; A.NAMES.MUSCLE = 'Muscle'; A.NAMES.SOFT = 'Soft tissue';
A.NAMES.SHADOW = 'Shadow'; A.NAMES.SPINE = 'Vertebra'; A.NAMES.RFAT = 'Retroperitoneal fat';
A.NAMES.PUBIS = 'Pubis'; A.NAMES.ILIUM = 'Iliac bone'; A.NAMES.SACRUM = 'Sacrum';
})(typeof window !== 'undefined' ? window : globalThis);
 
(function (_d) { _d.Z$.Anatomy.setBackground(_d.Z$.Body.classify); _d.Z$.Anatomy.setForeground(_d.Z$.Body.foreground); })(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
var Z$ = _d.Z$, V = Z$.V, A = Z$.Anatomy, _f = Z$.Body, MAT = A.MAT, SIDS = A.SIDS, SIDX = A.SIDX;
function sid(s) { if (!(s in SIDX)) { SIDX[s] = SIDS.length; SIDS.push(s); } return SIDX[s]; }
var S = {};
['ANTRUM', 'ANTRUM_W', 'GBODY', 'GBODY_W', 'FUNDUS', 'FUNDUS_W', 'PYLORUS', 'PYLORUS_W', 'DUOD', 'DUOD_W',
'PANC', 'SMA', 'FATRING', 'CELIAC', 'SPLV', 'GB', 'GB_W', 'COLON', 'COLON_W'].forEach(function (s) { S[s] = sid(s); });
var _i = A.NAMES;
_i.ANTRUM = 'Antrum'; _i.GBODY = 'Gastric body'; _i.FUNDUS = 'Fundus'; _i.PYLORUS = 'Pylorus'; _i.DUOD = 'Duodenum';
_i.PANC = 'Pancreas'; _i.SMA = 'SMA'; _i.CELIAC = 'Celiac'; _i.SPLV = 'Splenic v'; _i.GB = 'Gallbladder'; _i.COLON = 'Colon';
_i.DAO = 'Aorta'; _i.IVC = 'IVC';
 
var K = {
FLOOR: 3.0,  
GRADE_CSA: 10,  
SUP_FRAC: 2 / 3,  
RISK: 1.5,  
FORMULA: { a: 27.0, b: 14.6, c: 1.28 },  
SOLID_ML: { small: 100, moderate: 200, large: 400 },
WALL_EMPTY: 5.0, WALL_FULL: 3.0,  
RA0: 3, RC0: 7, FA: 0.85,  
RLD_SHIFT: [-8, 0, -3],  
AIR_CAP: { supine: 0.35, rld: 0.0 },  
ANT_AIR_SOLID: { supine: 0.35, rld: 0.12 }  
};
function csaFromVolume(_lV, age) { var f = K.FORMULA; return Math.max(K.FLOOR, (_lV - f.a + f.c * age) / f.b); }
function volumeFromCSA(_aI, age) { var f = K.FORMULA; return f.a + f.b * _aI - f.c * age; }
 
var _h = { contents: 'fluid', volume: 100, size: 'moderate', age: 40, weight: 70, bubbles: false };
function getCase() { return Object.assign({}, _h); }
function targets(c) {
c = c || _h;
var t = { contents: c.contents, age: c.age, weight: c.weight };
if (c.contents === 'empty' || (c.contents === 'fluid' && !(c.volume > 0))) {
t.volume = 0; t.csaRLD = K.FLOOR; t.csaSup = K.FLOOR; t.grade = 0; t.floor = true;
} else if (c.contents === 'solid') {
var _hj = K.SOLID_ML[c.size] || K.SOLID_ML.moderate;
t.volume = null; t.size = c.size; t.csaRLD = csaFromVolume(_hj, c.age); t.csaSup = t.csaRLD; t.grade = 2; t.floor = false; t.solidML = _hj;
} else {
t.volume = c.volume; t.csaRLD = csaFromVolume(c.volume, c.age);
t.floor = ((c.volume - K.FORMULA.a + K.FORMULA.c * c.age) / K.FORMULA.b) < K.FLOOR;
t.grade = t.csaRLD < K.GRADE_CSA ? 1 : 2;
t.csaSup = t.grade === 2 ? K.SUP_FRAC * t.csaRLD : K.FLOOR;
}
t.mlPerKg = t.volume == null ? null : t.volume / c.weight;
return t;
}
function csaFor(pos, c) { var t = targets(c); return pos === 'rld' ? t.csaRLD : t.csaSup; }
 
function wallFor(delta) { return Math.max(K.WALL_FULL, K.WALL_EMPTY - (K.WALL_EMPTY - K.WALL_FULL) * Math.max(0, delta) / 25); }
function areaEstimate(delta) {  
var w = wallFor(delta);
return Math.PI * (K.RA0 + K.FA * delta + w) * (K.RC0 + delta + w) * 1.04 / 100;
}
function deltaFor(_aI, pos) {
var T = Z$.CASES && Z$.CASES.table, j = pos === 'supine' ? 2 : 1;
if (T && T.length > 1) {  
if (_aI <= T[0][j]) return T[0][0];
for (var i = 1; i < T.length; i++) if (_aI <= T[i][j]) {
var f = (_aI - T[i - 1][j]) / (T[i][j] - T[i - 1][j]); return T[i - 1][0] + (T[i][0] - T[i - 1][0]) * f;
}
var a = T[T.length - 2], b = T[T.length - 1];
return b[0] + (_aI - b[j]) / (b[j] - a[j]) * (b[0] - a[0]);
}
var lo = -3, hi = 60;  
for (var k = 0; k < 40; k++) { var m = (lo + hi) / 2; if (areaEstimate(m) < _aI) lo = m; else hi = m; }
return (lo + hi) / 2;
}
 
function _bM(_al, _ce, n) {
var pts = A.spline(_al, n), smp = [], i;
for (i = 0; i < pts.length; i++) {
var k = Math.min(_al.length - 2, Math.floor(i / n)), f = Math.min(1, (i - k * n) / n);
var a0 = _ce[k], _a0 = _ce[k + 1], _a = { c: pts[i] };
['rA', 'rC', 'w', 'kA'].forEach(function (key) { _a[key] = a0[key] + (_a0[key] - a0[key]) * f; });
_a.seg = f < 0.5 ? a0.seg : _a0.seg;
_a.cap = ((f < 0.5 ? a0.cap : _a0.cap) || 0);
smp.push(_a);
}
var segs = [];
for (i = 0; i < smp.length - 1; i++) {
var a = smp[i].c, b = smp[i + 1].c, d = V.sub(b, a), L2 = V.dot(d, d) || 1e-6, dn = V.norm(d);
var n1 = V.perp([0, 1, 0], dn);  
if (Math.abs(V.dot(dn, [0, 1, 0])) > 0.98) n1 = V.perp([0, 0, 1], dn);
var n2 = V.cross(dn, n1);
segs.push({ a: a, d: d, L2: L2, n1: n1, n2: n2, m: V.lerp(a, b, 0.5), hl: Math.sqrt(L2) / 2, i: i });
}
return { smp: smp, segs: segs, cur: null };
}
 
function _kR(T, _P) {
var cur = T.smp.map(function (s, i) { return _P ? _P(s, i) : { rA: s.rA, rC: s.rC, w: s.w }; });
T.cur = cur;
T.segs.forEach(function (g) {
var r0 = cur[g.i], r1 = cur[g.i + 1];
g.br = g.hl + Math.max(r0.rA + r0.w, r0.rC + r0.w, r1.rA + r1.w, r1.rC + r1.w) + 1;
});
}
 
function _bO(T, x, y, z) {
var s = T.segs, cur = T.cur;
for (var i = 0; i < s.length; i++) {
var g = s[i], _ap = x - g.m[0], my = y - g.m[1], _a5 = z - g.m[2];
if (_ap * _ap + my * my + _a5 * _a5 > g.br * g.br) continue;
var px = x - g.a[0], _F = y - g.a[1], _u = z - g.a[2];
var t = (px * g.d[0] + _F * g.d[1] + _u * g.d[2]) / g.L2;
t = t < 0 ? 0 : t > 1 ? 1 : t;
var _z = px - g.d[0] * t, _x = _F - g.d[1] * t, _D = _u - g.d[2] * t;
var e1 = _z * g.n1[0] + _x * g.n1[1] + _D * g.n1[2], e2 = _z * g.n2[0] + _x * g.n2[1] + _D * g.n2[2];
var r0 = cur[g.i], r1 = cur[g.i + 1];
var rA = r0.rA + (r1.rA - r0.rA) * t, rC = r0.rC + (r1.rC - r0.rC) * t, w = r0.w + (r1.w - r0.w) * t;
var qo = (e1 / (rA + w)) * (e1 / (rA + w)) + (e2 / (rC + w)) * (e2 / (rC + w));
if (qo > 1) continue;
var ql = (e1 / rA) * (e1 / rA) + (e2 / rC) * (e2 / rC);
var smp = T.smp[t < 0.5 ? g.i : g.i + 1];
return { seg: smp.seg, cap: smp.cap, kA: smp.kA, e1: e1, e2: e2, rA: rA, rC: rC, w: w, ql: ql, qo: qo, t: t, i: g.i };
}
return null;
}
 
function _lX(h) {
var sl = 1 / Math.sqrt(h.ql), so = 1 / Math.sqrt(h.qo);
return Math.max(0, Math.min(1, (1 - sl) / Math.max(1e-6, so - sl)));
}
function layer(k, _kv) {  
if (k < 0.12) return _kv ? MAT.GDARK : MAT.GBRIGHT;  
if (k < 0.36) return MAT.GDARK;  
if (k < 0.56) return MAT.GBRIGHT;  
if (k < 0.88) return MAT.GDARK;  
return MAT.GBRIGHT;  
}
 
var _dM = [
[76, 12, -58], [70, 26, -84], [58, 40, -110], [40, 50, -130],
[22, 55, -136], [0, 55, -132], [-24, 51, -126], [-40, 46, -121],
[-52, 40, -118], [-62, 32, -120], [-68, 18, -140], [-66, 8, -166]];
var _lz = [
{ seg: 'FUNDUS', rA: 24, rC: 26, w: 3, kA: 0 }, { seg: 'FUNDUS', rA: 24, rC: 27, w: 3, kA: 0 },
{ seg: 'GBODY', rA: 15, rC: 22, w: 4, kA: 0, cap: 1 }, { seg: 'GBODY', rA: 10, rC: 16, w: 4, kA: 0, cap: 1 },
{ seg: 'ANTRUM', rA: K.RA0, rC: K.RC0, w: K.WALL_EMPTY, kA: 0.7 }, { seg: 'ANTRUM', rA: K.RA0, rC: K.RC0, w: K.WALL_EMPTY, kA: 1 },
{ seg: 'ANTRUM', rA: K.RA0, rC: K.RC0, w: K.WALL_EMPTY, kA: 1 }, { seg: 'ANTRUM', rA: K.RA0, rC: K.RC0, w: K.WALL_EMPTY, kA: 0.6 },
{ seg: 'PYLORUS', rA: 1.5, rC: 3, w: 6, kA: 0 }, { seg: 'DUOD', rA: 7, rC: 9, w: 2.5, kA: 0 },
{ seg: 'DUOD', rA: 6, rC: 7, w: 2.5, kA: 0 }, { seg: 'DUOD', rA: 6, rC: 7, w: 2.5, kA: 0 }];
var STOMACH = _bM(_dM, _lz, 4);
 
function fixed(rA, rC, w, seg) { return { seg: seg, rA: rA, rC: rC, w: w, kA: 0 }; }
var PANC = _bM([[-50, 22, -142], [-26, 26, -132], [-8, 25, -127], [18, 21, -118], [52, 10, -102]],
[fixed(8.5, 13, 0, 'PANC'), fixed(7, 11, 0, 'PANC'), fixed(7, 11, 0, 'PANC'), fixed(6.5, 10, 0, 'PANC'), fixed(6, 9, 0, 'PANC')], 4);
var SMA = _bM([[-12, -18, -108], [-12, -6, -116], [-12, 0, -130], [-12, 2, -150], [-12, 2, -190]],
[fixed(3.5, 3.5, 3, 'SMA'), fixed(3.5, 3.5, 3, 'SMA'), fixed(3.5, 3.5, 3, 'SMA'), fixed(3.2, 3.2, 3, 'SMA'), fixed(3, 3, 3, 'SMA')], 3);
var CELIAC = _bM([[-12, -18, -96], [-12, -6, -92], [-12, 4, -90]],
[fixed(3.5, 3.5, 2, 'CELIAC'), fixed(3.5, 3.5, 2, 'CELIAC'), fixed(3, 3, 2, 'CELIAC')], 3);
var SPLV = _bM([[50, 4, -102], [20, 10, -118], [-4, 12, -127], [-22, 14, -132]],
[fixed(3.5, 3.5, 0, 'SPLV'), fixed(4, 4, 0, 'SPLV'), fixed(4, 4, 0, 'SPLV'), fixed(4.5, 4.5, 0, 'SPLV')], 4);
var COLON = _bM([[-78, 48, -168], [-40, 56, -176], [0, 58, -178], [40, 55, -174], [72, 42, -160]],
[fixed(15, 17, 2, 'COLON'), fixed(15, 17, 2, 'COLON'), fixed(15, 17, 2, 'COLON'), fixed(15, 17, 2, 'COLON'), fixed(14, 16, 2, 'COLON')], 4);
var GB = { c: [-62, 46, -124], r: [12, 10, 28], w: 1.5 };
[PANC, SMA, CELIAC, SPLV, COLON].forEach(function (T) { _kR(T); });
 
var _eh = { supine: 0, rld: 0 }, _a7 = { supine: null, rld: null, src: null }, _cj = { supine: 'empty', rld: 'empty' };
function _dz() {
var t = targets();
_a7.src = Z$.CASES && Z$.CASES.table ? 'table' : 'estimate';
_c9 = '';
['supine', 'rld'].forEach(function (pos) {
var _aI = pos === 'rld' ? t.csaRLD : t.csaSup, d = deltaFor(_aI, pos);
_eh[pos] = d;
var _fR = 1 + 0.5 * Math.max(0, d) / 25, w = wallFor(d);
_a7[pos] = STOMACH.smp.map(function (s) {
if (s.seg === 'ANTRUM') return { rA: s.rA + K.FA * d * s.kA, rC: s.rC + d * s.kA, w: s.w + (w - K.WALL_EMPTY) * s.kA };
if (s.seg === 'GBODY') return { rA: s.rA * _fR, rC: s.rC * _fR, w: s.w };
return { rA: s.rA, rC: s.rC, w: s.w };
});
 
if (t.contents === 'solid') _cj[pos] = 'solid';
else if (t.contents === 'empty' || t.volume === 0) _cj[pos] = 'empty';
else _cj[pos] = (pos === 'rld' || t.grade === 2) ? 'fluid' : 'empty';
});
}
function setCase(c) {
if (c) for (var k in c) if (c[k] !== undefined) _h[k] = c[k];
if (_h.contents === 'empty') _h.volume = 0;
_dz();
}
function setDelta(pos, d) {  
_dz();
_eh[pos] = d; _c9 = '';
var w = wallFor(d);
_a7[pos] = STOMACH.smp.map(function (s) {
if (s.seg === 'ANTRUM') return { rA: s.rA + K.FA * d * s.kA, rC: s.rC + d * s.kA, w: s.w + (w - K.WALL_EMPTY) * s.kA };
return { rA: s.rA, rC: s.rC, w: s.w };
});
}
 
var _c9 = '';
function _lQ(pos) {
if (pos === _c9) return;
_c9 = pos;
STOMACH.cur = _a7[pos] || _a7.supine;
STOMACH.segs.forEach(function (g) {
var r0 = STOMACH.cur[g.i], r1 = STOMACH.cur[g.i + 1];
g.br = g.hl + Math.max(r0.rA + r0.w, r0.rC + r0.w, r1.rA + r1.w, r1.rC + r1.w) + 1;
});
}
function _kl(seg, h, pos, content, x, y, z) {
var cap;
if (seg === 'FUNDUS') return MAT.AIR;
if (seg === 'PYLORUS') return MAT.GBRIGHT;
if (seg === 'DUOD') return h.i >= STOMACH.segs.length - 6 ? MAT.AIR : MAT.FLUID;  
if (seg === 'GBODY') {
if (content === 'empty') return h.ql < 0.3 ? MAT.GBRIGHT : MAT.GDARK;
cap = K.AIR_CAP[pos] || 0;
if (cap && h.e1 / h.rA > 1 - 2 * cap) return MAT.AIR;
return content === 'solid' ? MAT.SOLID : MAT.FLUID;
}
 
if (content === 'empty') return h.ql < 0.3 ? MAT.GBRIGHT : MAT.GDARK;
if (content === 'solid') {
cap = K.ANT_AIR_SOLID[pos] || 0;
if (cap && h.e1 / h.rA > 1 - 2 * cap) return MAT.AIR;
return MAT.SOLID;
}
return _h.bubbles ? MAT.FLUIDB : MAT.FLUID;
}
function classify(x, y, z) {
if (z > -40 || z < -215 || y < -30 || x < -110 || x > 115) return 0;
var pos = _f.position() === 'rld' ? 'rld' : 'supine';
if (!_a7.supine || (_a7.src === 'estimate' && Z$.CASES && Z$.CASES.table)) _dz();  
_lQ(pos);
var _5 = pos === 'rld' ? K.RLD_SHIFT : null;
var h = _bO(STOMACH, _5 ? x - _5[0] : x, _5 ? y - _5[1] : y, _5 ? z - _5[2] : z);
if (h) {
var seg = h.seg, content = _cj[pos];
if (h.ql <= 1) return _kl(seg, h, pos, content, x, y, z) * 256 + S[seg];
var dark = (seg === 'ANTRUM' || seg === 'GBODY') && content === 'empty';
return layer(_lX(h), dark) * 256 + S[seg + '_W'];
}
 
var _aM = (x - GB.c[0]) / GB.r[0], _aN = (y - GB.c[1]) / GB.r[1], _dk = (z - GB.c[2]) / GB.r[2], _jL = _aM * _aM + _aN * _aN + _dk * _dk;
if (_jL <= 1) {
var gi = (x - GB.c[0]) / (GB.r[0] - GB.w), _dj = (y - GB.c[1]) / (GB.r[1] - GB.w), _gA = (z - GB.c[2]) / (GB.r[2] - GB.w);
return (gi * gi + _dj * _dj + _gA * _gA <= 1 ? MAT.FLUID * 256 + S.GB : MAT.GBRIGHT * 256 + S.GB_W);
}
h = _bO(COLON, x, y, z);
if (h) return h.ql <= 1 ? MAT.AIR * 256 + S.COLON : MAT.GBRIGHT * 256 + S.COLON_W;
h = _bO(SMA, x, y, z);
if (h) return h.ql <= 1 ? MAT.BLOOD * 256 + S.SMA : MAT.FATR * 256 + S.FATRING;
h = _bO(CELIAC, x, y, z);
if (h) return h.ql <= 1 ? MAT.BLOOD * 256 + S.CELIAC : MAT.FATR * 256 + S.FATRING;
h = _bO(SPLV, x, y, z);
if (h) return MAT.BLOOD * 256 + S.SPLV;
h = _bO(PANC, x, y, z);
if (h) return MAT.PANC * 256 + S.PANC;
return 0;
}
_f.setAbdomen(classify);
 
function _c0(T, x) {  
var s = T.smp, best = null, _Z = 1e9;
for (var i = 0; i < s.length - 1; i++) {
var a = s[i].c, b = s[i + 1].c;
if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) { var f = (x - a[0]) / (b[0] - a[0]); return V.lerp(a, b, f); }
var d = Math.abs(a[0] - x); if (d < _Z) { _Z = d; best = a; }
}
return best;
}
function _d6(z) {
var p = A.aorta.pts, best = p[0];
for (var i = 0; i < p.length; i++) if (Math.abs(p[i][2] - z) < Math.abs(best[2] - z)) best = p[i];
return best;
}
var X0 = _f.P.X0;
var L = {
ANT_MID: _c0(STOMACH, X0), ANT_L: _c0(STOMACH, X0 + 22), ANT_R: _c0(STOMACH, X0 - 20),
PANC_MID: _c0(PANC, X0), SMA_MID: [X0, 0, -130], CELIAC_O: [X0, -10, -93],
AO_MID: _d6(-128), AO_CAUD: _d6(-170), AO_CRAN: _d6(-95),
LIVER_L: [X0, 66, -96], SPINE_MID: [X0, -46, -128], GB_C: GB.c.slice(), PYL: _dM[8].slice(),
BODY_C: _dM[3].slice(), FUNDUS_C: _dM[1].slice(), COLON_MID: [X0, 58, -178]
};
Z$.Gastric = {
K: K, S: S, L: L, csaFromVolume: csaFromVolume, volumeFromCSA: volumeFromCSA,
getCase: getCase, setCase: setCase, targets: targets, csaFor: csaFor, deltaFor: deltaFor, areaEstimate: areaEstimate,
delta: function (pos) { return _eh[pos === 'rld' ? 'rld' : 'supine']; }, setDelta: setDelta, wallFor: wallFor,
content: function (pos) { return _cj[pos === 'rld' ? 'rld' : 'supine']; },
classify: classify, STOMACH: STOMACH, PANC: PANC, SMA: SMA, COLON: COLON, GB: GB, prepared: function (pos) { return _a7[pos]; }
};
_dz();
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
var Z$ = _d.Z$, V = Z$.V, A = Z$.Anatomy, _f = Z$.Body, _gG = Z$.Gastric, MAT = A.MAT, SIDS = A.SIDS, SIDX = A.SIDX;
function sid(s) { if (!(s in SIDX)) { SIDX[s] = SIDS.length; SIDS.push(s); } return SIDX[s]; }
var S = {};
['RKID', 'RKID_S', 'RKID_C', 'RPFAT', 'LKID', 'LKID_S', 'LKID_C', 'LPFAT', 'SPLEEN', 'SPLEEN_C', 'SDIA',
'BLADDER', 'BLADDER_W', 'UTERUS', 'UTERUS_S', 'PROST', 'SEMV', 'RECTUM', 'RECTUM_W', 'BOWEL', 'BOWEL_W',
'SIGMOID', 'SIGMOID_W', 'ASCCOL', 'ASCCOL_W', 'DESCCOL', 'DESCCOL_W', 'PSOAS', 'POUCH',
'FF_TIP', 'FF_MOR', 'FF_RSUB', 'FF_LSUB', 'FF_SPR', 'FF_PEL', 'FF_LOOP'].forEach(function (s) { S[s] = sid(s); });
var _i = A.NAMES;
_i.RKID = 'R kidney'; _i.LKID = 'L kidney'; _i.RPFAT = 'Perinephric fat'; _i.LPFAT = 'Perinephric fat'; _i.SPLEEN = 'Spleen'; _i.SDIA = 'Diaphragm';
_i.BLADDER = 'Bladder'; _i.UTERUS = 'Uterus'; _i.PROST = 'Prostate'; _i.SEMV = 'Seminal vesicle'; _i.RECTUM = 'Rectum';
_i.BOWEL = 'Bowel'; _i.SIGMOID = 'Sigmoid'; _i.ASCCOL = 'Asc colon'; _i.DESCCOL = 'Desc colon'; _i.PSOAS = 'Psoas'; _i.POUCH = 'Pouch';
_i.FF_TIP = 'Free fluid'; _i.FF_MOR = 'Free fluid'; _i.FF_RSUB = 'Free fluid'; _i.FF_LSUB = 'Free fluid'; _i.FF_SPR = 'Free fluid'; _i.FF_PEL = 'Free fluid'; _i.FF_LOOP = 'Free fluid';
var FF = { FF_TIP: 1, FF_MOR: 1, FF_RSUB: 1, FF_LSUB: 1, FF_SPR: 1, FF_PEL: 1, FF_LOOP: 1 };
var RECESS_NAMES = { TIP: 'around the caudal liver tip', MOR: "Morison's pouch (hepatorenal)", RSUB: 'right subphrenic', LSUB: 'left subphrenic (splenodiaphragmatic)', SPR: 'splenorenal', PEL: 'pelvis', LOOP: 'between bowel loops' };
var X0 = _f.P.X0, GBRIGHT = MAT.GBRIGHT, GDARK = MAT.GDARK;
function smooth(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
 
var K = {
MIN_STRIPE: 2,  
VMAX: 2000,  
HIDDEN: { diffuse: 150, ruq: 100, luq: 100, pelvis: 100 },  
THRESH: {  
PEL: { diffuse: 150, ruq: 200, luq: 300, pelvis: 100 },
TIP: { diffuse: 250, ruq: 100, luq: 400, pelvis: 400 },  
MOR: { diffuse: 600, ruq: 350, luq: 800, pelvis: 800 },  
RSUB: { diffuse: 800, ruq: 600, luq: 1000, pelvis: 900 },
LSUB: { diffuse: 600, ruq: 800, luq: 100, pelvis: 700 },
SPR: 'max',  
LOOP: { diffuse: 1000, ruq: 1000, luq: 1000, pelvis: 1000 }
},
WEIGHT: { PEL: 2, TIP: 1, MOR: 1, RSUB: 1, LSUB: 1, SPR: 0.5, LOOP: 1 },  
TMAX: { PEL: 42, TIP: 16, MOR: 16, RSUB: 30, LSUB: 24, SPR: 8, LOOP: 60 },  
TMIN: { LOOP: 12, RSUB: 6, SPR: 5 },  
TREND_SHIFT: 200,  
TREND_FLOOR: { TIP: 50, MOR: 120, RSUB: 200, LSUB: 50, LOOP: 400 },  
PFAT: 3, CAPSULE: 1,  
BLEND: 10, MARGIN: 2.2,  
SHELL: 6, SPL_SHIFT: 1, GAP: 14,  
BLADDER: {  
empty: { c: [X0, 34, -392], r: [20, 12, 18], w: 5, mL: 18 },
half: { c: [X0, 14, -372], r: [40, 27, 32], w: 3.5, mL: 145 },
full: { c: [X0, 12, -362], r: [55, 30, 45], w: 3, mL: 311 }
},
LOOP_BLOB: { c: [X0, 28, -262], r: [72, 30, 48] }  
};
 
function frame(a0, hint) { a0 = V.norm(a0); var _be = V.perp(hint, a0), _a0 = V.cross(_be, a0); return [a0, _a0, _be]; }
var _bI = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];  
function E(c, ax, r) { return { c: c, ax: ax, r: r, br: Math.max(r[0], r[1], r[2]) }; }
 
function _K(e, x, y, z) {
var _b = x - e.c[0], dy = y - e.c[1], _e = z - e.c[2], a = e.ax;
var _aD = (_b * a[0][0] + dy * a[0][1] + _e * a[0][2]) / e.r[0];
var _cI = (_b * a[1][0] + dy * a[1][1] + _e * a[1][2]) / e.r[1];
var _a8 = (_b * a[2][0] + dy * a[2][1] + _e * a[2][2]) / e.r[2];
return Math.sqrt(_aD * _aD + _cI * _cI + _a8 * _a8);
}
function near(e, x, y, z, pad) { var _b = x - e.c[0], dy = y - e.c[1], _e = z - e.c[2], b = e.br + (pad || 0); return _b * _b + dy * dy + _e * _e <= b * b; }
 
function _H(e, x, y, z, q) { var d = Math.hypot(x - e.c[0], y - e.c[1], z - e.c[2]); return q >= 1 ? d * (1 - 1 / q) : -d * (1 / q - 1); }
function _lH(e, x, y) {  
var _b = x - e.c[0], dy = y - e.c[1], a = 0, b = 0, c = 0;
for (var i = 0; i < 3; i++) { var p = (_b * e.ax[i][0] + dy * e.ax[i][1]) / e.r[i], s = e.ax[i][2] / e.r[i]; a += s * s; b += p * s; c += p * p; }
var _gc = b * b - a * (c - 1); if (_gc < 0) return -1e9;
return e.c[2] + (-b + Math.sqrt(_gc)) / a;
}
function _mb(e) { var s = 0; for (var i = 0; i < 3; i++) s += e.r[i] * e.ax[i][2] * e.r[i] * e.ax[i][2]; return e.c[2] + Math.sqrt(s); }
 
var RKID = E([-84, -62, -175], frame([0.36, -0.15, 0.92], [0.45, 0.89, 0]), [55, 27, 15]);
var LKID = E([60, -62, -155], frame([-0.36, -0.15, 0.92], [-0.45, 0.89, 0]), [55, 27, 15]);
var _k8 = E(RKID.c, RKID.ax, [36, 13, 7]), _hd = E(LKID.c, LKID.ax, [36, 13, 7]);
var RFAT = E(RKID.c, RKID.ax, [55 + K.PFAT, 27 + K.PFAT, 15 + K.PFAT]), _a4 = E(LKID.c, LKID.ax, [55 + K.PFAT, 27 + K.PFAT, 15 + K.PFAT]);
var _h5 = [85, -48, -138];
var SPL = E(_h5.slice(), frame([-0.2, -0.25, 0.95], [-0.725, 0.689, 0]), [60, 35, 20]);
var SDIA_DIR = V.norm([0.5, -0.45, 0.7]);  
var _he = Math.cos(70 * V.DEG), _le = Math.cos(80 * V.DEG);
var _fb = { a: [X0 - 40, -58, -130], b: [X0 - 58, -44, -330], r: 20 }, _dA = { a: [X0 + 40, -58, -130], b: [X0 + 58, -44, -330], r: 20 };
var ASC = { pts: [[-112, 8, -300], [-110, 12, -240], [-104, 20, -190], [-90, 40, -172]], r: 15 };
var DESC = { pts: [[104, 18, -175], [108, 8, -220], [106, 2, -270], [98, 0, -305]], r: 14 };
var SIG = { pts: [[98, 0, -305], [78, -14, -318], [52, -36, -322], [X0 + 8, -50, -318]], r: 13 };
var RECT = { pts: [[X0, -56, -322], [X0, -70, -372], [X0, -78, -412]], r: 11 };
function _if(T, x, y, z) {  
var p = T.pts, best = 1e9;
for (var i = 0; i < p.length - 1; i++) {
var a = p[i], b = p[i + 1], _b = b[0] - a[0], dy = b[1] - a[1], _e = b[2] - a[2];
var px = x - a[0], _F = y - a[1], _u = z - a[2], t = (px * _b + _F * dy + _u * _e) / (_b * _b + dy * dy + _e * _e);
t = t < 0 ? 0 : t > 1 ? 1 : t;
var _z = px - _b * t, _x = _F - dy * t, _D = _u - _e * t, d = Math.sqrt(_z * _z + _x * _x + _D * _D);
if (d < best) best = d;
}
return best;
}
var LOOPS = [
E([X0 - 55, 38, -215], frame([1, 0.2, 0.3], [0, 1, 0]), [22, 14, 13]), E([X0 - 10, 44, -232], frame([0.7, 0, 1], [0, 1, 0]), [20, 12, 14]),
E([X0 + 40, 36, -218], frame([1, -0.2, 0.5], [0, 1, 0]), [21, 13, 13]), E([X0 - 62, 30, -262], frame([0.3, 0.1, 1], [0, 1, 0]), [19, 13, 12]),
E([X0 + 8, 40, -280], frame([1, 0, 0.2], [0, 1, 0]), [24, 13, 13]), E([X0 + 55, 32, -268], frame([0.4, 0, 1], [0, 1, 0]), [18, 12, 12]),
E([X0 - 28, 16, -250], frame([1, 0.3, 0], [0, 1, 0]), [20, 12, 12]), E([X0 + 30, 14, -246], frame([0.8, 0, 0.6], [0, 1, 0]), [19, 12, 12]),
E([X0 - 40, 46, -300], frame([1, 0, 0.4], [0, 1, 0]), [20, 12, 12]), E([X0 + 26, 48, -304], frame([1, 0, -0.4], [0, 1, 0]), [19, 12, 12])
];
var _kG = [E([X0 - 20, 20, -340], frame([1, 0, 0.3], [0, 1, 0]), [22, 13, 13]), E([X0 + 24, 28, -352], frame([1, 0, -0.3], [0, 1, 0]), [20, 12, 12]), E([X0 + 2, 34, -376], frame([1, 0.2, 0], [0, 1, 0]), [18, 11, 11])];
var _gd = [E([X0 - 42, 30, -308], frame([1, 0, 0.25], [0, 1, 0]), [18, 11, 10]), E([X0 + 36, 36, -312], frame([1, 0.15, -0.2], [0, 1, 0]), [17, 10, 9]),
E([X0 + 6, 22, -294], frame([1, -0.1, 0.2], [0, 1, 0]), [14, 9, 8])];
var _kj = 2.5;
 
var BL = null, UT = null, _fE = null, PR = null, SV = null;
function _fT(c) {
var b = K.BLADDER[c.bladder] || K.BLADDER.full;
BL = E(b.c.slice(), _bI, b.r.slice()); BL.w = b.w; BL.mL = b.mL;
if (c.sex === 'f') {
var d = V.norm([0, -0.85, 0.53]);  
var _hM = 1 / Math.sqrt((d[1] / BL.r[1]) * (d[1] / BL.r[1]) + (d[2] / BL.r[2]) * (d[2] / BL.r[2]));
var p = [X0, BL.c[1] + d[1] * _hM, BL.c[2] + d[2] * _hM];
var n = V.norm([0, (p[1] - BL.c[1]) / (BL.r[1] * BL.r[1]), (p[2] - BL.c[2]) / (BL.r[2] * BL.r[2])]);  
var a0 = V.norm([0, n[2], -n[1]]);  
var _bJ = V.add(p, V.mul(n, 15 + 1)), ax = frame(a0, [0, 1, 0]);
UT = E(_bJ, ax, [40, 25, 15]); _fE = E(_bJ, ax, [26, 7, 2.5]);
UT.avoid = V.norm(V.sub(BL.c, _bJ));  
PR = null; SV = null;
} else {
UT = null; _fE = null;
PR = E([X0, BL.c[1] - 6, BL.c[2] - BL.r[2] + 4], _bI, [20, 14, 11]);  
SV = [E([X0 - 16, BL.c[1] - BL.r[1] - 4, BL.c[2] - BL.r[2] + 14], frame([0.8, -0.3, 0.5], [0, 1, 0]), [16, 6, 7]),
E([X0 + 16, BL.c[1] - BL.r[1] - 4, BL.c[2] - BL.r[2] + 14], frame([-0.8, -0.3, 0.5], [0, 1, 0]), [16, 6, 7])];
}
}
 
var _kh = { c: _f.P.liverR2.c, ax: _bI, r: _f.P.liverR2.r, br: 85 };  
var COATS = {
TIP: { sid: S.FF_TIP, parts: [{ kind: 'cap', e: _kh, dir: V.norm([0.12, -0.30, -0.95]), cosEdge: Math.cos(92 * V.DEG), zMax: -175, noLiver: true }], t: 0 },
MOR: { sid: S.FF_MOR, parts: [{ kind: 'cap', e: RFAT, dir: V.norm([-0.5, 0.6, 0.5]), cosEdge: Math.cos(92 * V.DEG),
wideDir: V.mul(RKID.ax[0], -1), wideDeg: 132 }], t: 0 },
RSUB: { sid: S.FF_RSUB, parts: [{ kind: 'sheet', cx: -110, cy: -8, rho: 72 }], t: 0 },
LSUB: { sid: S.FF_LSUB, parts: [{ kind: 'spleen' }], t: 0 },  
SPR: { sid: S.FF_SPR, parts: [{ kind: 'cap', e: _a4, dir: V.norm([0.75, 0.45, 0.45]), cosEdge: Math.cos(62 * V.DEG) }], t: 0 },
PEL: { sid: S.FF_PEL, parts: [{ kind: 'cap', e: null, which: 'bladder', dir: V.norm([0, -1, 0.35]), cosEdge: Math.cos(88 * V.DEG), sex: 'm' },
{ kind: 'cap', e: null, which: 'uterus', avoidDeg: [46, 62] }], t: 0 },
LOOP: { sid: S.FF_LOOP, parts: [{ kind: 'blob' }], t: 0 }
};
var ORDER = ['PEL', 'TIP', 'MOR', 'RSUB', 'LSUB', 'SPR', 'LOOP'];
ORDER.forEach(function (id) { COATS[id].parts.forEach(_kS); });
var _jM = { TIP: ['MOR'], MOR: ['TIP'], PEL: ['LOOP'], LOOP: ['PEL'] };
function _ls(a, b, k) { var h = Math.max(0, k - Math.abs(a - b)) / k; return Math.max(a, b) + h * h * k * 0.25; }
function _b8(x, y, z) {
return 0.62 * Math.sin(0.091 * x + 0.7) * Math.cos(0.113 * y - 0.3) * Math.sin(0.077 * z + 1.1)
+ 0.38 * Math.sin(0.205 * y + 2.1) * Math.cos(0.187 * z) * Math.sin(0.169 * x - 0.6);
}
function margin(t, x, y, z) { return t > 0 ? Math.min(K.MARGIN, 0.25 * t) * _b8(x, y, z) : 0; }
function _i4(part, e, nx, _aS, nz, _aR) {
if (part.dir) {
var c = (nx * part.dir[0] + _aS * part.dir[1] + nz * part.dir[2]) / _aR, _c5 = part.cosEdge;
if (part.wide) {  
var _ai = nx / _aR - c * part.dir[0], _bD = _aS / _aR - c * part.dir[1], _bE = nz / _aR - c * part.dir[2];
var tl = Math.hypot(_ai, _bD, _bE);
if (tl > 1e-9) {
var w = part.wide.t, _iB = (_ai * w[0] + _bD * w[1] + _bE * w[2]) / tl;  
_c5 += (part.wide.cos - _c5) * smooth(_iB);  
}
}
return smooth((c - _c5) / (1 - _c5));
}
var av = e.avoid; if (!av) return 1;
var ang = Math.acos(Math.max(-1, Math.min(1, (nx * av[0] + _aS * av[1] + nz * av[2]) / _aR))) / V.DEG;
return smooth((ang - part.avoidDeg[0]) / (part.avoidDeg[1] - part.avoidDeg[0]));
}
 
function _kS(part) {
if (!part.wideDir) return part;
part.wide = { t: V.perp(part.wideDir, part.dir), cos: Math.cos(part.wideDeg * V.DEG) };
return part;
}
 
function _fW(part, e, t, x, y, z) {
if (!e || t <= 0) return -1e9;
if (part.sex && part.sex !== _h.sex) return -1e9;
if (part.zMax != null && z > part.zMax) return -1e9;
if (!near(e, x, y, z, t + K.BLEND + 4)) return -1e9;
var q = _K(e, x, y, z); if (q <= 1) return -1e9;  
if (part.noLiver && _f.insideLiver(x, y, z)) return -1e9;  
var nx = x - e.c[0], _aS = y - e.c[1], nz = z - e.c[2], _aR = Math.hypot(nx, _aS, nz) || 1;
var T = t * Math.sqrt(_i4(part, e, nx, _aS, nz, _aR));  
if (T <= 0) return -1e9;
return T - _H(e, x, y, z, q) + margin(T, x, y, z);
}
function _l5(part, e, t, x, y, z) { return _fW(part, e, t, x, y, z) > 0; }
function spleenComplex(x, y, z) {
var t = COATS.LSUB.t;
if (!near(SPL, x, y, z, t + K.SHELL + K.GAP + 2)) return 0;
var q = _K(SPL, x, y, z);
if (q <= 1) return (-_H(SPL, x, y, z, q) <= 1 ? GBRIGHT * 256 + S.SPLEEN_C : MAT.SPLEEN * 256 + S.SPLEEN);
var d = _H(SPL, x, y, z, q); if (d > t + K.SHELL + K.GAP) return 0;
var nx = x - SPL.c[0], _aS = y - SPL.c[1], nz = z - SPL.c[2], _aR = Math.hypot(nx, _aS, nz) || 1;
var _f4 = (nx * SDIA_DIR[0] + _aS * SDIA_DIR[1] + nz * SDIA_DIR[2]) / _aR;
if (_f4 < _le) return 0;
var tl = t * Math.sqrt(smooth((_f4 - _he) / (1 - _he)));
if (d > tl + K.SHELL + K.GAP) return 0;
if (kidney(LKID, _hd, _a4, x, y, z, 1, 1, 1, 1) || _cS(_dA, x, y, z)) return 0;
if (d <= tl && inRetroZone(x, y, z)) return 0;  
return d <= tl ? MAT.FLUID * 256 + S.FF_LSUB : d <= tl + K.SHELL ? MAT.DIAPH * 256 + S.SDIA : MAT.SOFT * 256 + SIDX.SOFT;  
}
function _kk(x, y, z) { return (spleenComplex(x, y, z) & 255) === S.FF_LSUB; }
function _hD() {  
var s = K.SPL_SHIFT * COATS.LSUB.t;
for (var i = 0; i < 3; i++) SPL.c[i] = _h5[i] - SDIA_DIR[i] * s;
}
function _lj(part, t, x, y, z) {
if (t <= 0) return -1e9;
var r2 = ((x - part.cx) * (x - part.cx) + (y - part.cy) * (y - part.cy)) / (part.rho * part.rho);
if (r2 >= 1) return -1e9;
var f = _f.floorZ(x, y) - _f.P.diaHalf;  
if (z >= f) return -1e9;
var tl = t * Math.sqrt(smooth(1 - r2)); if (tl <= 0) return -1e9; tl += margin(tl, x, y, z);
return z - (f - tl);
}
var _bj = null;
function _iP(t, x, y, z) {
if (t <= 0) return -1e9;
if (!_bj || _bj.t !== t) { var s = t / 40, b = K.LOOP_BLOB; _bj = E(b.c, _bI, [b.r[0] * s, b.r[1] * s, b.r[2] * s]); _bj.t = t; }
if (!near(_bj, x, y, z, K.BLEND + 4)) return -1e9;
if (BL && _K(BL, x, y, z) <= 1 + 2 / BL.br) return -1e9;  
return -_H(_bj, x, y, z, _K(_bj, x, y, z)) + margin(t, x, y, z);
}
var _dF = null, _iz = null;
var _R = { x0: -160, x1: 140, z0: -350, z1: -80, step: 2, yFrom: 0, yTo: -140 };
function _k0(x, y, z) {
return _K(RFAT, x, y, z) <= 1 || _K(_a4, x, y, z) <= 1 ||
_cS(_fb, x, y, z) || _cS(_dA, x, y, z);
}
function _k1() {
var out = [{ cx: RFAT.c[0], cz: RFAT.c[2], r: RFAT.br + 2 }, { cx: _a4.c[0], cz: _a4.c[2], r: _a4.br + 2 }];
[_fb, _dA].forEach(function (T) {
var _jV = (T.a[0] + T.b[0]) / 2, hz = (T.a[2] + T.b[2]) / 2;
var half = Math.hypot(T.a[0] - T.b[0], T.a[2] - T.b[2]) / 2;
out.push({ cx: _jV, cz: hz, r: half + T.r + 2 });
});
return out;
}
function _k2() {
if (_dF) return _dF;
var st = _R.step, nx = Math.floor((_R.x1 - _R.x0) / st) + 1, nz = Math.floor((_R.z1 - _R.z0) / st) + 1;
var g = new Float32Array(nx * nz), _M = _k1();
for (var i = 0; i < nx * nz; i++) g[i] = -1e9;
for (var _V = 0; _V < nx; _V++) {
var x = _R.x0 + _V * st;
for (var _ay = 0; _ay < nz; _ay++) {
var z = _R.z0 + _ay * st, _hg = false;
for (var k = 0; k < _M.length; k++) {
var _b = x - _M[k].cx, _e = z - _M[k].cz;
if (_b * _b + _e * _e <= _M[k].r * _M[k].r) { _hg = true; break; }
}
if (!_hg) continue;  
var top = -1e9;
for (var y = _R.yFrom; y >= _R.yTo; y -= st) {
if (_k0(x, y, z)) { top = y; break; }  
}
g[_V * nz + _ay] = top;
}
}
_dF = { g: g, nx: nx, nz: nz };
return _dF;
}
function inRetroZone(x, y, z) {
if (x < _R.x0 || x > _R.x1 || z < _R.z0 || z > _R.z1) return false;
var R = _k2(), st = _R.step;
var _V = Math.round((x - _R.x0) / st), _ay = Math.round((z - _R.z0) / st);
if (_V < 0) _V = 0; else if (_V >= R.nx) _V = R.nx - 1;
if (_ay < 0) _ay = 0; else if (_ay >= R.nz) _ay = R.nz - 1;
return y < R.g[_V * R.nz + _ay];
}
_iz = inRetroZone;  
function coatField(id, x, y, z) {
var c = COATS[id], t = c.t; if (t <= 0) return -1e9;
if (inRetroZone(x, y, z)) return -1e9;  
var best = -1e9;
for (var i = 0; i < c.parts.length; i++) {
var p = c.parts[i], f;
if (p.kind === 'cap') f = _fW(p, p.e || (p.which === 'bladder' ? BL : UT), t, x, y, z);
else if (p.kind === 'sheet') f = _lj(p, t, x, y, z);
else if (p.kind === 'spleen') f = _kk(x, y, z) ? 1 : -1e9;
else f = _iP(t, x, y, z);
if (f > best) best = f;
}
return best;
}
function coatHit(id, x, y, z) {
var f = coatField(id, x, y, z), g = _jM[id];
if (!g) return f > 0;
var other = -1e9;
for (var i = 0; i < g.length; i++) { var _a = coatField(g[i], x, y, z); if (_a > other) other = _a; }
if (f < other) return false;  
return _ls(f, other, K.BLEND) > 0;  
}
 
var _h = { volume: 0, source: 'diffuse', sex: 'f', bladder: 'full', position: 'supine' };
function getCase() { return Object.assign({}, _h); }
function thresholds(c) {
var out = {}, trend = c.position === 'trend';
ORDER.forEach(function (id) {
if (K.THRESH[id] === 'max') { out[id] = K.VMAX; return; }  
var T = K.THRESH[id][c.source] != null ? K.THRESH[id][c.source] : K.THRESH[id].diffuse;
if (trend) T = id === 'PEL' ? T + K.TREND_SHIFT : Math.max(K.TREND_FLOOR[id] || 50, T - K.TREND_SHIFT);
out[id] = T;
});
return out;
}
 
function tableFor(id) {
var F = Z$.FLUID && Z$.FLUID.tables; if (!F) return null;
var key = id === 'PEL' ? 'PEL_' + _h.bladder + '_' + _h.sex : id === 'LOOP' ? 'LOOP_' + _h.bladder : id;
return F[key] || F[id] || null;
}
var _jy = { TIP: 40, MOR: 60, RSUB: 110, LSUB: 75, SPR: 45, PEL: 90, LOOP: 60 };  
function volumeOfT(id, t) {
var T = tableFor(id);
if (T && T.length > 1) {
if (t <= T[0][0]) return T[0][1];
for (var i = 1; i < T.length; i++) if (t <= T[i][0]) { var f = (t - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); return T[i - 1][1] + (T[i][1] - T[i - 1][1]) * f; }
var a = T[T.length - 2], b = T[T.length - 1]; return b[1] + (t - b[0]) / (b[0] - a[0]) * (b[1] - a[1]);
}
return _jy[id] * 0.5 * t / 10;  
}
function tOfVolume(id, mL) {
var lo = 0, hi = 80;
for (var k = 0; k < 40; k++) { var m = (lo + hi) / 2; if (volumeOfT(id, m) < mL) lo = m; else hi = m; }
return (lo + hi) / 2;
}
function targets(c) {
c = c || _h;
var _b7 = c.volume || 0, H = Math.min(_b7, K.HIDDEN[c.source] != null ? K.HIDDEN[c.source] : K.HIDDEN.diffuse), D = _b7 - H;
var T = thresholds(c), pos = ORDER.filter(function (id) { return _b7 > 0 && _b7 >= T[id]; });
var out = { volume: _b7, hidden: H, drawn: D, thresholds: T, recesses: {}, positive: pos.slice(), overflow: 0 };
ORDER.forEach(function (id) { out.recesses[id] = { id: id, name: RECESS_NAMES[id], threshold: T[id], positive: pos.indexOf(id) >= 0, share: 0, t: 0, mL: 0 }; });
if (!pos.length || D <= 0) return out;
 
 
 
 
var fixed = {}, _jN = 0, left, flexW;
function _di(id) { return K.WEIGHT[id] * (_b7 - T[id]); }
while (_jN++ < 12) {
var _bl = false; left = D; flexW = 0;
pos.forEach(function (id) { if (fixed[id] != null) left -= fixed[id]; else flexW += _di(id); });
pos.forEach(function (id) {
if (fixed[id] != null) return;
var s = flexW > 0 ? Math.max(0, left) * _di(id) / flexW : 0;
var _iq = volumeOfT(id, K.TMIN[id] || K.MIN_STRIPE), _ip = volumeOfT(id, K.TMAX[id]);
if (s < _iq) { fixed[id] = _iq; _bl = true; }
else if (s > _ip) { fixed[id] = _ip; _bl = true; }
});
if (!_bl) break;
}
left = D; flexW = 0;
pos.forEach(function (id) { if (fixed[id] != null) left -= fixed[id]; else flexW += _di(id); });
var _bX = 0;
pos.forEach(function (id) {
var r = out.recesses[id];
r.share = fixed[id] != null ? fixed[id] : (flexW > 0 ? Math.max(0, left) * _di(id) / flexW : 0);
r.t = Math.min(K.TMAX[id], Math.max(K.TMIN[id] || K.MIN_STRIPE, tOfVolume(id, r.share)));
r.mL = volumeOfT(id, r.t);
_bX += r.mL;
});
 
 
var _aU = D - _bX, _jO = 0;
while (_aU > 0.5 && _jO++ < 4) {
var _dG = 0; pos.forEach(function (id) { _dG += Math.max(0, volumeOfT(id, K.TMAX[id]) - out.recesses[id].mL); });
if (_dG <= 0.5) break;
var take = Math.min(_aU, _dG);
pos.forEach(function (id) {
var r = out.recesses[id], cap = volumeOfT(id, K.TMAX[id]), free = Math.max(0, cap - r.mL); if (free <= 0) return;
r.share = r.mL + take * free / _dG;
r.t = Math.min(K.TMAX[id], Math.max(K.TMIN[id] || K.MIN_STRIPE, tOfVolume(id, r.share)));
r.mL = volumeOfT(id, r.t);
});
_bX = 0; pos.forEach(function (id) { _bX += out.recesses[id].mL; }); _aU = D - _bX;
}
out.overflow = Math.max(0, D - _bX);
return out;
}
function apply() {
var t = targets();
ORDER.forEach(function (id) { COATS[id].t = t.recesses[id].t; });
_hD();
_fT(_h);
return t;
}
function setCase(c) {
if (c) for (var k in c) if (c[k] !== undefined) _h[k] = c[k];
if (!(_h.volume > 0)) _h.volume = 0;
_f.setPosition(_h.position);
return apply();
}
function setCoat(id, t) { COATS[id].t = t; _hD(); }  
function coatT(id) { return COATS[id].t; }
 
function _dJ(e, x, y, z, wall, inner, outer, _lk, sOuter) {  
var q = _K(e, x, y, z); if (q > 1) return 0;
var d = -_H(e, x, y, z, q);
return d <= wall ? outer * 256 + sOuter : inner * 256 + _lk;
}
function kidney(e, sin, fat, x, y, z, _ll, _ly, sC, _cM) {
if (!near(e, x, y, z, K.PFAT + 1)) return 0;
var q = _K(e, x, y, z);
if (q <= 1) {
if (_K(sin, x, y, z) <= 1) return MAT.KSINUS * 256 + _ly;
return (-_H(e, x, y, z, q) <= K.CAPSULE ? GBRIGHT * 256 + sC : MAT.KCORTEX * 256 + _ll);
}
if (_K(fat, x, y, z) <= 1) return MAT.PFAT * 256 + _cM;
return 0;
}
function _eQ(e, x, y, z) {
if (!near(e, x, y, z)) return 0;
var q = _K(e, x, y, z); if (q > 1) return 0;
return -_H(e, x, y, z, q) <= _kj ? GBRIGHT * 256 + S.BOWEL_W : MAT.AIR * 256 + S.BOWEL;
}
function _dS(T, x, y, z, _lg, sW, wall) {
var d = _if(T, x, y, z); if (d > T.r) return 0;
return d > T.r - (wall || 2.5) ? GBRIGHT * 256 + sW : MAT.AIR * 256 + _lg;
}
function _cS(T, x, y, z) {
var d = _if({ pts: [T.a, T.b] }, x, y, z); return d <= T.r;
}
var _e9 = 16;
function classify(x, y, z) {
if (z > -20 || y < -135 || x < -175 || x > 150) return 0;
if (!BL) _fT(_h);
var g, i;
g = _gG.classify(x, y, z); if (g) return g;  
 
if (z < -150) {
if (x < -70) { g = _dS(ASC, x, y, z, S.ASCCOL, S.ASCCOL_W); if (g) return g; }
if (x > 70) { g = _dS(DESC, x, y, z, S.DESCCOL, S.DESCCOL_W); if (g) return g; }
if (z < -280 && y < 40) { g = _dS(SIG, x, y, z, S.SIGMOID, S.SIGMOID_W); if (g) return g; g = _dS(RECT, x, y, z, S.RECTUM, S.RECTUM_W, 3); if (g) return g; }
if (y > 0) {
for (i = 0; i < LOOPS.length; i++) { g = _eQ(LOOPS[i], x, y, z); if (g) return g; }
if (_h.bladder !== 'full' && z < -320) { var n = _h.bladder === 'empty' ? 3 : 1; for (i = 0; i < n; i++) { g = _eQ(_kG[i], x, y, z); if (g) return g; } }
if (z > -330 && z < -280) for (i = 0; i < _gd.length; i++) { g = _eQ(_gd[i], x, y, z); if (g) return g; }
}
}
 
 
if (coatHit('RSUB', x, y, z)) return MAT.FLUID * 256 + S.FF_RSUB;
if (coatHit('SPR', x, y, z)) return MAT.FLUID * 256 + S.FF_SPR;
 
g = kidney(RKID, _k8, RFAT, x, y, z, S.RKID, S.RKID_S, S.RKID_C, S.RPFAT); if (g) return g;
g = kidney(LKID, _hd, _a4, x, y, z, S.LKID, S.LKID_S, S.LKID_C, S.LPFAT); if (g) return g;
g = spleenComplex(x, y, z); if (g) return g;  
 
if (z < -280) {
g = _dJ(BL, x, y, z, BL.w, MAT.FLUID, GBRIGHT, S.BLADDER, S.BLADDER_W); if (g) return g;
if (UT) {
if (near(UT, x, y, z)) {
if (_K(_fE, x, y, z) <= 1) return GBRIGHT * 256 + S.UTERUS_S;  
var _hJ = _K(UT, x, y, z);
if (_hJ <= 1) return (-_H(UT, x, y, z, _hJ) <= 1.2 ? GBRIGHT * 256 + S.UTERUS_S : MAT.UTERUS * 256 + S.UTERUS);  
}
if (coatHit('PEL', x, y, z)) return MAT.FLUID * 256 + S.FF_PEL;  
} else {
if (coatHit('PEL', x, y, z)) return MAT.FLUID * 256 + S.FF_PEL;  
if (PR && near(PR, x, y, z) && _K(PR, x, y, z) <= 1) return MAT.PROST * 256 + S.PROST;
if (SV) for (i = 0; i < 2; i++) if (near(SV[i], x, y, z) && _K(SV[i], x, y, z) <= 1) return GDARK * 256 + S.SEMV;
}
}
 
if (coatHit('TIP', x, y, z)) return MAT.FLUID * 256 + S.FF_TIP;
if (coatHit('MOR', x, y, z)) return MAT.FLUID * 256 + S.FF_MOR;
if (coatHit('LOOP', x, y, z)) return MAT.FLUID * 256 + S.FF_LOOP;
if (z < -120 && y < -20) { if (_cS(_fb, x, y, z) || _cS(_dA, x, y, z)) return MAT.MUSCLE * 256 + S.PSOAS; }
if (z < -280) {
if (UT) {
var _hI = _K(UT, x, y, z);
if (_hI > 1 && near(UT, x, y, z, _e9 + 2) && _H(UT, x, y, z, _hI) <= _e9) {
var _ii = x - UT.c[0], _ij = y - UT.c[1], _ik = z - UT.c[2], ul = Math.hypot(_ii, _ij, _ik) || 1;
var _lO = Math.acos(Math.max(-1, Math.min(1, (_ii * UT.avoid[0] + _ij * UT.avoid[1] + _ik * UT.avoid[2]) / ul))) / V.DEG;
if (_lO > 55) return MAT.SOFT * 256 + S.POUCH;
}
} else if (BL && _K(BL, x, y, z) > 1) {
var _kV = _K(BL, x, y, z), _jk = _H(BL, x, y, z, _kV);
if (_jk <= _e9 && (y - BL.c[1]) < 0) return MAT.SOFT * 256 + S.POUCH;
}
}
return 0;
}
_f.setAbdomen(classify);
var _db = { t: -1, EG: null };
function _ge(x, y) {
var t = COATS.LSUB.t, _cr = t + K.SHELL + K.GAP;  
if (Math.abs(x - SPL.c[0]) > SPL.br + _cr || Math.abs(y - SPL.c[1]) > SPL.br + _cr) return -1e9;
if (_db.t !== t) {  
_db.t = t;
_db.EG = E(SPL.c, SPL.ax, [SPL.r[0] + _cr, SPL.r[1] + _cr, SPL.r[2] + _cr]);
}
return _lH(_db.EG, x, y);
}
_f.setDomeTop(_ge, function (x, y) {  
var d = _ge(x, y);
return d > -1e8 && d >= _f.diaZ2(x - _f.P.X0, y - _f.P.YC) && d >= _f.liverTopZ(x, y);
});
_gG.setCase({ contents: 'empty', volume: 0, age: 40, weight: 70 });  
 
function along(e, dir, k) { return V.add(e.c, V.mul(V.norm(dir), k)); }
function _h7(e, dir, pad) {  
var d = V.norm(dir), q = _K(e, e.c[0] + d[0], e.c[1] + d[1], e.c[2] + d[2]);  
return V.add(e.c, V.mul(d, 1 / q + (pad || 0)));
}
var L = {
RKID_C: RKID.c.slice(), RKID_UP: along(RKID, RKID.ax[0], 40), RKID_LO: along(RKID, RKID.ax[0], -40),
MOR: along(RFAT, [-0.5, 0.6, 0.5], 22 + 6),  
LTIP: [_f.P.liverR2.c[0] - 10, _f.P.liverR2.c[1] + 5, _f.P.liverR2.c[2] - _f.P.liverR2.r[2] + 12],
TIP_LO: [_f.P.liverR2.c[0] - 8, _f.P.liverR2.c[1] + 2, _f.P.liverR2.c[2] - _f.P.liverR2.r[2] - 6],  
RDOME: [-118, -6, 0], RDIA_LAT: [-150, -10, 0],  
LKID_C: LKID.c.slice(), LKID_UP: along(LKID, LKID.ax[0], 40), LKID_LO: along(LKID, LKID.ax[0], -40),
SPL_C: SPL.c.slice(), SPL_UP: along(SPL, SPL.ax[0], 45), SPL_LO: along(SPL, SPL.ax[0], -45),
SDIA: _h7(SPL, SDIA_DIR, K.SHELL / 2),  
SDIA_UP: _h7(SPL, V.norm(V.add(SDIA_DIR, V.mul(SPL.ax[0], 1.2))), K.SHELL / 2),  
SPR: along(_a4, [0.6, 0.5, 0.6], 22 + 8), LDIA: [98, -50, 0],
BL_C: function () { return BL.c.slice(); }, BL_DOME: function () { return [BL.c[0], BL.c[1], BL.c[2] + BL.r[2]]; }, BL_BASE: function () { return [BL.c[0], BL.c[1], BL.c[2] - BL.r[2]]; },
BL_R: function () { return [BL.c[0] - BL.r[0], BL.c[1], BL.c[2]]; }, BL_L: function () { return [BL.c[0] + BL.r[0], BL.c[1], BL.c[2]]; },
 
POUCH: function () { return UT ? V.sub(UT.c, V.mul(UT.avoid, 15 + 8)) : [BL.c[0], BL.c[1] - BL.r[1] - 8, BL.c[2]]; },
POUCH_L: function () { return UT ? [UT.c[0] + 40 + 8, UT.c[1], UT.c[2]] : [BL.c[0] + BL.r[0] + 8, BL.c[1], BL.c[2]]; },
POUCH_R: function () { return UT ? [UT.c[0] - 40 - 8, UT.c[1], UT.c[2]] : [BL.c[0] - BL.r[0] - 8, BL.c[1], BL.c[2]]; },
UT_C: function () { return UT ? UT.c.slice() : [X0, BL.c[1] - BL.r[1] - 10, BL.c[2] + 20]; },
RECT: [X0, -58, -372], PR_C: function () { return PR ? PR.c.slice() : [X0, -6, -412]; }
};
L.RDOME[2] = _f.floorZ(L.RDOME[0], L.RDOME[1]); L.RDIA_LAT[2] = _f.floorZ(L.RDIA_LAT[0], L.RDIA_LAT[1]); L.LDIA[2] = _f.floorZ(L.LDIA[0], L.LDIA[1]);
 
function traceRecesses(log) {
var name = function (c) { return SIDS[c & 255] || '?'; };
function _S(title, _r, dir, len) {
var d = V.norm(dir), out = [], last = null, start = 0;
for (var s = 0; s <= len; s += 1) { var m = name(A.classify(_r[0] + d[0] * s, _r[1] + d[1] * s, _r[2] + d[2] * s)); if (m !== last) { if (last) out.push(last + ':' + start); last = m; start = s; } }
out.push(last + ':' + start + '-'); log('  ' + title.padEnd(34) + out.join(' '));
}
var t = targets();
log('\nRECESSES  case ' + JSON.stringify(_h) + '  hidden ' + t.hidden + ' mL, drawn ' + t.drawn.toFixed(0) + ' mL');
ORDER.forEach(function (id) { var r = t.recesses[id]; log('  ' + id.padEnd(5) + (r.positive ? 'positive' : 'negative').padEnd(9) + 'threshold ' + String(r.threshold).padStart(5) + '  share ' + r.share.toFixed(0).padStart(5) + ' mL  coat t ' + r.t.toFixed(1) + ' mm  (table: ' + (tableFor(id) ? 'yes' : 'estimate') + ')'); });
log('  material sequences (mm from the start point):');
_S("Morison's: R kidney centre → liver", RKID.c, [-0.5, 0.6, 0.5], 90);
_S("Morison's: R kidney centre → lateral", RKID.c, [-1, 0, 0], 90);
_S('liver tip: liver tip landmark → down', L.LTIP, [-0.2, 0.1, -0.97], 60);
_S('liver tip: liver tip landmark → lateral', L.LTIP, [-1, 0, 0], 60);
_S('R subphrenic: lateral liver → up', [-110, -8, -120], [0, 0, 1], 120);
_S('L subphrenic: spleen centre → diaphragm', SPL.c, SDIA_DIR, 90);
_S('L subphrenic: spleen centre → up', SPL.c, [0, 0, 1], 120);
_S('splenorenal: L kidney centre → spleen', LKID.c, [0.6, 0.5, 0.6], 90);
_S('pelvis: bladder centre → back', BL.c, [0, -1, 0.35], 90);
_S('pelvis: bladder centre → down/back', BL.c, [0, -0.6, -0.8], 90);
if (UT) { _S('pelvis: uterus centre → back', UT.c, [0, -1, 0], 60); _S('pelvis: uterus centre → left', UT.c, [1, 0, 0], 70); _S('pelvis: uterus centre → bladder', UT.c, UT.avoid, 60); }
_S('loops: blob centre → up', K.LOOP_BLOB.c, [0, 0, 1], 80);
_S('suprapubic: skin → bladder', [X0, _f.skinY(X0, -350), -350], [0, -1, 0], 160);
}
Z$.Abdomen = {
K: K, S: S, L: L, FF: FF, ORDER: ORDER, RECESS_NAMES: RECESS_NAMES, COATS: COATS,
getCase: getCase, setCase: setCase, targets: targets, thresholds: thresholds, setCoat: setCoat, coatT: coatT,
volumeOfT: volumeOfT, tOfVolume: tOfVolume, tableFor: tableFor, apply: apply,
classify: classify, coatHit: coatHit, coatField: coatField, traceRecesses: traceRecesses, spleenComplex: spleenComplex, SDIA_DIR: SDIA_DIR,
inRetroZone: function (x, y, z) { return inRetroZone(x, y, z); },
organs: function () { return { RKID: RKID, LKID: LKID, SPL: SPL, BL: BL, UT: UT, PR: PR, SV: SV, LOOPS: LOOPS, ASC: ASC, DESC: DESC, SIG: SIG, RECT: RECT }; },
isFluid: function (_aF) { return !!FF[SIDS[_aF]]; }
};
setCase();
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
var Z$ = _d.Z$, A = Z$.Anatomy, MAT = A.MAT;
function geom(pose, D) {
var R = pose.R || 0, half = ((pose.fov || 90) / 2) * Math.PI / 180;
return { R: R, half: half, yTop: R * Math.cos(half), yBot: R + D, xMax: (R + D) * Math.sin(half), apex: pose.apex || pose.tip };
}
function _iQ(pose, D, nb, step, g) {
var _a = g.apex, n = pose.n, L = pose.L, R = g.R, half = g.half;
var d = new Float64Array(nb), k = new Uint8Array(nb), b, t;
for (b = 0; b < nb; b++) {
var ang = -half + (b / (nb - 1)) * 2 * half, _ag = Math.sin(ang), _9 = Math.cos(ang);
d[b] = D + 1;
for (t = 1.5; t < D; t += step) {
var _t = R + t, _fH = _ag * _t, _cb = _9 * _t;
var m = A.blocking(_a[0] + n[0] * _cb + L[0] * _fH, _a[1] + n[1] * _cb + L[1] * _fH, _a[2] + n[2] * _cb + L[2] * _fH);
if (m) { d[b] = t; k[b] = m === MAT.AIR ? 1 : 2; break; }
}
}
return { d: d, k: k, nb: nb };
}
var _dL = null;  
function rasterBegin(pose, _ei, px, _Q) {
_Q = _Q || {};
var D = _ei, g = geom(pose, D), R = g.R, half = g.half;
var W = Math.ceil(2 * g.xMax / px) + 1, _I = Math.ceil((g.yBot - g.yTop) / px) + 1;
if (Z$.Body && Z$.Body.setSlab) Z$.Body.setSlab(pose.N, OPT.spineSlab);
var blk = _Q.noBlock ? null : _iQ(pose, D, _Q.bins || 161, _Q.step || 1, g);
if (_dL == null) _dL = MAT.SOFT * 256 + (A.SIDX.SKIN || 0);
var codes = new Uint16Array(W * _I), inS = new Uint8Array(W * _I);
var _e0 = A.SIDS.length, cnt = new Float64Array(_e0), sx = new Float64Array(_e0), sy = new Float64Array(_e0);
var act = A.cull(g.apex, pose.N, px);
return { W: W, H: _I, px: px, D: D, R: R, half: half, yTop: g.yTop, codes: codes, inS: inS, cnt: cnt, sx: sx, sy: sy, pose: pose, blk: blk,
act: act, apex: g.apex, yBot: g.yBot, binIdx: _Q.keepBins && blk ? new Uint16Array(W * _I) : null };
}
function rasterRows(r, _ab, _y) {
if (Z$.Body && Z$.Body.setSlab) Z$.Body.setSlab(r.pose.N, OPT.spineSlab);
var _b0 = MAT.SHADOW * 256 + A.SIDX.SHADOW, _fw = 2.5;
var W = r.W, px = r.px, R = r.R, half = r.half, blk = r.blk, codes = r.codes, inS = r.inS, cnt = r.cnt, sx = r.sx, sy = r.sy;
var pose = r.pose, _a = r.apex, n = pose.n, L = pose.L, act = r.act;
var halfW = W * px / 2, _fk = r.yBot * r.yBot, _fg = R * R, _fz = Math.tan(half), i, j;
if (_y > r.H) _y = r.H;
for (j = _ab; j < _y; j++) {
var y = r.yTop + (j + 0.5) * px;
var _ak = _a[0] + n[0] * y, by = _a[1] + n[1] * y, bz = _a[2] + n[2] * y;
for (i = 0; i < W; i++) {
var x = (i + 0.5) * px - halfW;
if (Math.abs(x) > y * _fz) continue;
var r2 = x * x + y * y;
if (r2 > _fk || r2 < _fg) continue;
var k = j * W + i;
inS[k] = 1;
var rho = Math.sqrt(r2), c;
if (blk) {
var _l = Math.round((Math.atan2(x, y) + half) / (2 * half) * (blk.nb - 1));
if (_l < 0) _l = 0; else if (_l >= blk.nb) _l = blk.nb - 1;
if (r.binIdx) r.binIdx[k] = _l;
if (rho - R > blk.d[_l] + _fw) { codes[k] = _b0; cnt[_b0 & 255]++; continue; }  
}
c = A.classify(_ak + L[0] * x, by + L[1] * x, bz + L[2] * x, act);
 
 
if (!c && R > 0 && rho - R < 14) c = _dL;
codes[k] = c;
if (c) { var s = c & 255; cnt[s]++; sx[s] += x; sy[s] += y; }
}
}
}
function raster(pose, _ei, px, _Q) {
var r = rasterBegin(pose, _ei, px, _Q);
rasterRows(r, 0, r.H);
return r;
}
var _cZ = null;
function _iK() {
_cZ = new Float64Array(4098);
for (var i = 0; i <= 4097; i++) _cZ[i] = Math.atan((i / 2048) - 1);
return _cZ;
}
function rasterRefineRows(r, r2, _ab, _y) {
if (Z$.Body && Z$.Body.setSlab) Z$.Body.setSlab(r.pose.N, OPT.spineSlab);
var _b0 = MAT.SHADOW * 256 + A.SIDX.SHADOW, _fw = 2.5;
var W = r.W, px = r.px, R = r.R, half = r.half, blk = r.blk, codes = r.codes, inS = r.inS, cnt = r.cnt, _lD = r.sx, _lE = r.sy;
var pose = r.pose, _a = r.apex, n = pose.n, L = pose.L, act = r.act;
var halfW = W * px / 2, _fk = r.yBot * r.yBot, _fg = R * R, _fz = Math.tan(half);
var _dT = r2.W, _jP = r2.H, _f1 = r2.codes, _j3 = r2.inS, _fd = r2.px, _jQ = _dT * _fd / 2, _l1 = r2.yTop;
var at = _cZ || _iK(), _eV = blk ? blk.nb - 1 : 0, _iJ = _eV / (2 * half);
if (_y > r.H) _y = r.H;
for (var j = _ab; j < _y; j++) {
var y = r.yTop + (j + 0.5) * px;
var _ak = _a[0] + n[0] * y, by = _a[1] + n[1] * y, bz = _a[2] + n[2] * y;
var _an = Math.floor((y - _l1) / _fd);
for (var i = 0; i < W; i++) {
var x = (i + 0.5) * px - halfW;
if (Math.abs(x) > y * _fz) continue;
var _dD = x * x + y * y;
if (_dD > _fk || _dD < _fg) continue;
var k = j * W + i;
inS[k] = 1;
var c;
if (blk) {
var _fC = ((x / y) + 1) * 2048;  
var _l = Math.round((at[_fC < 0 ? 0 : _fC > 4096 ? 4096 : Math.round(_fC)] + half) * _iJ);
if (_l < 0) _l = 0; else if (_l > _eV) _l = _eV;
if (r.binIdx) r.binIdx[k] = _l;
var _Z = R + blk.d[_l] + _fw;
if (_dD > _Z * _Z) { codes[k] = _b0; cnt[_b0 & 255]++; continue; }
}
 
var _A = Math.floor((x + _jQ) / _fd), _bk = -1;
if (_A > 0 && _A < _dT - 1 && _an > 0 && _an < _jP - 1) {
_bk = _f1[_an * _dT + _A];
for (var _av = -1; _av <= 1 && _bk >= 0; _av++) for (var _au = -1; _au <= 1; _au++) {
var _3 = (_an + _av) * _dT + (_A + _au);
if (!_j3[_3] || _f1[_3] !== _bk) { _bk = -1; break; }
}
}
if (_bk >= 0 && _bk !== _b0) c = _bk;
else {
c = A.classify(_ak + L[0] * x, by + L[1] * x, bz + L[2] * x, act);
if (!c && R > 0 && Math.sqrt(_dD) - R < 14) c = _dL;
}
codes[k] = c;
if (c) { var s = c & 255; cnt[s]++; _lD[s] += x; _lE[s] += y; }
}
}
}
var _gt = { LAFUN: 'LA', RAFUN: 'RA' };
var _cX = { LTIP: 'LIVER', SDIA: 'DIAPHRAGM' };  
function foldName(sid) {
if (_gt[sid]) return _gt[sid];
if (sid.length > 2 && sid.charAt(sid.length - 2) === '_') { var t = sid.slice(-1); if (t === 'W' || t === 'S' || t === 'C') return sid.slice(0, -2); }
return sid;
}
function areas(r) {
var out = {}, a = r.px * r.px / 100;
for (var s = 1; s < A.SIDS.length; s++) {
if (!r.cnt[s]) continue;
var _w = A.SIDS[s], name = foldName(_w);
out[name] = (out[name] || 0) + r.cnt[s] * a;
if (_cX[_w]) out[_cX[_w]] = (out[_cX[_w]] || 0) + r.cnt[s] * a;
}
return out;
}
var LABELLED = ['LV', 'RV', 'LA', 'RA', 'AOROOT', 'AOASC', 'ARCH', 'DAO', 'MPA', 'RPA', 'LPA', 'IVC', 'HEPV', 'CS', 'SPINE',
'LUPV', 'LLPV', 'RUPV', 'RLPV', 'LVOT', 'RVOT', 'MV', 'TV', 'AV', 'PV', 'PAPAL', 'PAPPM', 'IVS', 'LIVER',
'ANTRUM', 'GBODY', 'FUNDUS', 'PYLORUS', 'DUOD', 'PANC', 'SMA', 'CELIAC', 'SPLV', 'GB', 'COLON', 'RECTUS',
 
'LTIP', 'DIAPHRAGM', 'RKID', 'LKID', 'SPLEEN', 'BLADDER', 'UTERUS', 'PROST', 'SEMV', 'RECTUM', 'BOWEL', 'SIGMOID', 'ASCCOL', 'DESCCOL', 'PSOAS',
'FF_TIP', 'FF_MOR', 'FF_RSUB', 'FF_LSUB', 'FF_SPR', 'FF_PEL', 'FF_LOOP', 'PUBIS', 'ILIUM', 'SACRUM', 'LUNG'];
 
var _g7 = { DIAPHRAGM: 0.6, SDIA: 0.3, LUNG: 3, RIB: 1, PSOAS: 1.5, FF_TIP: 0.15, FF_MOR: 0.15, FF_RSUB: 0.15, FF_LSUB: 0.15, FF_SPR: 0.15, FF_PEL: 0.15, FF_LOOP: 0.3 };
function _ks(sid) {  
var out = [];
for (var s = 1; s < A.SIDS.length; s++) { var _w = A.SIDS[s]; if (foldName(_w) === sid || (_cX[_w] === sid && LABELLED.indexOf(_w) < 0)) out.push(s); }
return out;
}
function labels(r, _hi) {
var _p = [], a = r.px * r.px / 100, halfW = r.W * r.px / 2;
LABELLED.forEach(function (sid) {
var _bU = _ks(sid); if (!_bU.length) return;
var c = 0, _h9 = 0, _ia = 0, _gY = {};
_bU.forEach(function (s) { c += r.cnt[s]; _h9 += r.sx[s]; _ia += r.sy[s]; _gY[s] = 1; });
var min = (sid === 'MV' || sid === 'TV' || sid === 'AV' || sid === 'PV') ? 0.08 : (_g7[sid] != null ? Math.max(_g7[sid], _hi || 0) : (_hi || 0.5));
if (c * a < min) return;
var cx = _h9 / c, cy = _ia / c;
 
var gi = Math.round((cx + halfW) / r.px - 0.5), _dj = Math.round((cy - r.yTop) / r.px - 0.5), best = null, _Z = 1e9;
for (var rad = 0; rad < 60 && !best; rad += 2) {
for (var _av = -rad; _av <= rad; _av += 1) for (var _au = -rad; _au <= rad; _au += 1) {
if (Math.max(Math.abs(_au), Math.abs(_av)) !== rad && rad) continue;
var _2 = gi + _au, _aO = _dj + _av; if (_2 < 0 || _aO < 0 || _2 >= r.W || _aO >= r.H) continue;
var code = r.codes[_aO * r.W + _2] & 255;
if (_gY[code]) { var d = _au * _au + _av * _av; if (d < _Z) { _Z = d; best = [_2, _aO]; } }
}
}
if (!best) return;
_p.push({ sid: sid, name: A.NAMES[sid] || sid, x: (best[0] + 0.5) * r.px - halfW, y: r.yTop + (best[1] + 0.5) * r.px, area: c * a });
});
return _p;
}
 
var BASE = [], TEX = [];
function _g(m, base, _fB) { if (m == null) return; BASE[m] = base; TEX[m] = _fB; }
_g(MAT.BG, 0.075, 0.5); _g(MAT.BLOOD, 0.012, 0.6); _g(MAT.MYO, 0.47, 0.28); _g(MAT.WALL, 0.58, 0.2);
_g(MAT.VALVE, 0.97, 0.05); _g(MAT.PERI, 0.85, 0.15); _g(MAT.PAP, 0.52, 0.25); _g(MAT.LIVER, 0.28, 0.3);
_g(MAT.AIR, 0.98, 0.08); _g(MAT.BONE, 0.95, 0.1); _g(MAT.SOFT, 0.42, 0.4); _g(MAT.DIAPH, 0.82, 0.18); _g(MAT.SHADOW, 0.085, 0.55);  
 
_g(MAT.FLUID, 0.012, 0.6);  
_g(MAT.FLUIDB, 0.012, 0.6);  
_g(MAT.SOLID, 0.62, 0.55);  
_g(MAT.PANC, 0.5, 0.3);  
_g(MAT.GBRIGHT, 0.86, 0.12);  
_g(MAT.GDARK, 0.2, 0.3);  
_g(MAT.FATR, 0.9, 0.1);  
_g(MAT.MUSCLE, 0.3, 0.45);  
_g(MAT.FAT, 0.42, 0.4);  
_g(MAT.RFAT, 0.5, 0.3);  
 
_g(MAT.KCORTEX, 0.25, 0.35);  
_g(MAT.KSINUS, 0.78, 0.2);  
_g(MAT.SPLEEN, 0.33, 0.22);  
_g(MAT.PFAT, 0.6, 0.25);  
_g(MAT.UTERUS, 0.30, 0.3);  
_g(MAT.PROST, 0.4, 0.3);  
var OPT = { spineSlab: 0, enhance: false, enhanceGain: 0.55, enhanceLen: 40 };  
function setOptions(_a) { for (var k in _a) if (_a[k] !== undefined) OPT[k] = _a[k]; }
function _ax(x, y, z) {
var h = (x * 374761393 + y * 668265263 + z * 1274126177) | 0;
h = (h ^ (h >>> 13)) * 1274126177 | 0;
return ((h ^ (h >>> 16)) & 1023) / 511.5 - 1;
}
 
function _b6(x, y, z) {
var _aX = Math.floor(x), _aY = Math.floor(y), _aZ = Math.floor(z), _T = x - _aX, _aK = y - _aY, _1 = z - _aZ;
_T = _T * _T * (3 - 2 * _T); _aK = _aK * _aK * (3 - 2 * _aK); _1 = _1 * _1 * (3 - 2 * _1);
var a = _ax(_aX, _aY, _aZ), b = _ax(_aX + 1, _aY, _aZ), c = _ax(_aX, _aY + 1, _aZ), d = _ax(_aX + 1, _aY + 1, _aZ);
var e = _ax(_aX, _aY, _aZ + 1), f = _ax(_aX + 1, _aY, _aZ + 1), g = _ax(_aX, _aY + 1, _aZ + 1), h = _ax(_aX + 1, _aY + 1, _aZ + 1);
var x1 = a + (b - a) * _T, x2 = c + (d - c) * _T, _iw = e + (f - e) * _T, _lZ = g + (h - g) * _T;
var y1 = x1 + (x2 - x1) * _aK, y2 = _iw + (_lZ - _iw) * _aK;
return y1 + (y2 - y1) * _1;
}
 
function _jD(r) {
var W = r.W, _I = r.H, px = r.px, R = r.R || 0, half = r.half || Math.PI / 4, yTop = r.yTop || 0, halfW = W * px / 2;
var nb = Math.max(64, Math.round(W * 1.2)), nd = Math.ceil(r.D / px) + 1, f = new Float32Array(nb * nd);
for (var b = 0; b < nb; b++) {
var ang = -half + (b / (nb - 1)) * 2 * half, _ag = Math.sin(ang), _9 = Math.cos(ang), _bG = 0;
for (var d = 0; d < nd; d++) {
var _t = R + d * px, i = Math.floor((_ag * _t + halfW) / px), j = Math.floor((_9 * _t - yTop) / px);
if (i >= 0 && j >= 0 && i < W && j < _I) { var m = r.codes[j * W + i] >> 8; if (m === MAT.FLUID || m === MAT.FLUIDB) _bG += px; }
f[b * nd + d] = _bG;
}
}
return { f: f, nb: nb, nd: nd };
}
var _dy = null;
function _kQ() {  
_dy = new Float64Array(4098);
for (var i = 0; i <= 4097; i++) _dy[i] = Math.pow(i / 2730.6667, 0.85) * 255;
return _dy;
}
function shadeRows(r, img, _ab, _y, gain, _Q) {
if (OPT.paint === 'physical') return _li(r, img, _ab, _y, gain);  
var W = r.W, p = r.pose, _a = p.apex || p.tip, n = p.n, L = p.L;
var R = r.R || 0, half = r.half || Math.PI / 4, yTop = r.yTop || 0;
var halfW = W * r.px / 2, g = gain == null ? 1 : gain;
var _a2 = OPT.enhance ? (r._fp || (r._fp = _jD(r))) : null;
var grid = _Q && _Q.noiseGrid >= 2 ? Math.round(_Q.noiseGrid) : 0;
var _dB = grid ? (_dy || _kQ()) : null, binIdx = grid ? r.binIdx : null;
var _cv = 0, _bA = null, _bB = null;
if (grid) _cv = Math.floor(W / grid) + 2;
function _hq(j) {  
var out = new Float64Array(_cv), y = yTop + (j + 0.5) * r.px;
for (var gi = 0; gi < _cv; gi++) {
var x = (gi * grid + 0.5) * r.px - halfW;
var _6 = _a[0] + n[0] * y + L[0] * x, _Y = _a[1] + n[1] * y + L[1] * x, _7 = _a[2] + n[2] * y + L[2] * x;
out[gi] = _b6(_6 / 1.4, _Y / 1.4, _7 / 1.4) * 0.7 + _b6(_6 / 3.7 + 17, _Y / 3.7, _7 / 3.7) * 0.5;
}
return out;
}
if (_y > r.H) _y = r.H;
for (var j = _ab; j < _y; j++) {
var y = yTop + (j + 0.5) * r.px;
var _aK = 0;
if (grid) {  
var _bR = Math.floor(j / grid) * grid;
if (!_bA || _bA.j !== _bR) { _bA = _hq(_bR); _bA.j = _bR; _bB = null; }
if (!_bB) { _bB = _hq(_bR + grid); _bB.j = _bR + grid; }
_aK = (j - _bR) / grid;
}
for (var i = 0; i < W; i++) {
var k = j * W + i, q = k * 4;
if (!r.inS[k]) { img[q + 3] = 0; continue; }
var x = (i + 0.5) * r.px - halfW, c = r.codes[k], m = c >> 8;
var rho = Math.sqrt(x * x + y * y), depth = rho - R, _bh = 1.05 - 0.4 * (depth / r.D);
if (_a2) {
var fb = Math.round((Math.atan2(x, y) + half) / (2 * half) * (_a2.nb - 1)), _bo = Math.floor(depth / r.px);
if (fb < 0) fb = 0; else if (fb >= _a2.nb) fb = _a2.nb - 1;
if (_bo < 0) _bo = 0; else if (_bo >= _a2.nd) _bo = _a2.nd - 1;
var fl = _a2.f[fb * _a2.nd + _bo];
if (fl > 0 && m !== MAT.FLUID && m !== MAT.FLUIDB && m !== MAT.SHADOW) _bh *= 1 + OPT.enhanceGain * Math.min(1, fl / OPT.enhanceLen);
}
var _6 = _a[0] + n[0] * y + L[0] * x, _Y = _a[1] + n[1] * y + L[1] * x, _7 = _a[2] + n[2] * y + L[2] * x;
var _ai;
if (grid) {
var _gz = i / grid, _bp = Math.floor(_gz), _T = _gz - _bp;
var _ho = _bA[_bp] + (_bA[_bp + 1] - _bA[_bp]) * _T;
var _kx = _bB[_bp] + (_bB[_bp + 1] - _bB[_bp]) * _T;
_ai = _ho + (_kx - _ho) * _aK;
} else _ai = _b6(_6 / 1.4, _Y / 1.4, _7 / 1.4) * 0.7 + _b6(_6 / 3.7 + 17, _Y / 3.7, _7 / 3.7) * 0.5;
var v = (BASE[m] || 0) * (1 + (TEX[m] || 0) * _ai);
if (m === MAT.BLOOD || m === MAT.FLUID) v = 0.012 + 0.012 * _ai;
else if (m === MAT.FLUIDB) { v = 0.012 + 0.012 * _ai; var _cf = _b6(_6 / 1.1 + 31, _Y / 1.1, _7 / 1.1); if (_cf > 0.62) v = 0.55 + (_cf - 0.62) * 2; }
else if (m === MAT.SOLID) { var cs = _b6(_6 / 2.6 + 7, _Y / 2.6, _7 / 2.6); v = 0.5 + 0.28 * cs + 0.12 * _ai; }
else if (m === MAT.MUSCLE) { v = 0.28 + 0.1 * _ai + 0.08 * Math.sin((_Y) * 1.3 + _ai * 2); }
if (m === MAT.SHADOW && r.blk) {  
var _L;
if (binIdx) _L = binIdx[k];
else {
_L = Math.round((Math.atan2(x, y) + half) / (2 * half) * (r.blk.nb - 1));
if (_L < 0) _L = 0; else if (_L >= r.blk.nb) _L = r.blk.nb - 1;
}
if (r.blk.k[_L] === 1) {  
var _t = depth / r.blk.d[_L], _ad = Math.round(_t);
if (_ad >= 2 && Math.abs(_t - _ad) * r.blk.d[_L] < 1.3) v = 0.34 / _ad;
else v += 0.05 * Math.max(0, _ai);  
}
}
if (depth < 2.5) v = Math.max(v, 0.5 - depth * 0.1);  
var edge = Math.abs(Math.atan2(x, y)) / half; if (edge > 0.92) v *= 1 - (edge - 0.92) * 5;
v = Math.max(0, v * _bh * g);
var _aL;
if (_dB) { var _bd = v * 2730.6667; if (_bd > 4096) _bd = 4096; var v0 = _bd | 0; _aL = _dB[v0] + (_dB[v0 + 1] - _dB[v0]) * (_bd - v0); }
else _aL = Math.pow(v, 0.85) * 255;
img[q] = _aL; img[q + 1] = _aL * 0.985; img[q + 2] = _aL * 0.95; img[q + 3] = 255;
}
}
return img;
}
function shade(r, gain) { return shadeRows(r, new Uint8ClampedArray(r.W * r.H * 4), 0, r.H, gain); }
var PB = [], PS = [], PG = [];  
function _q(m, base, _lw, grain) { if (m == null) return; PB[m] = base; PS[m] = _lw; PG[m] = grain; }
_q(MAT.BG, 0.075, 0.1, 1.0); _q(MAT.BLOOD, 0.03, 0, 0.5); _q(MAT.MYO, 0.47, 0.3, 0.8); _q(MAT.WALL, 0.58, 0.6, 0.7);
_q(MAT.VALVE, 0.9, 1.4, 0.4); _q(MAT.PERI, 0.8, 1.4, 0.5); _q(MAT.PAP, 0.52, 0.3, 0.8); _q(MAT.LIVER, 0.32, 0.25, 0.9);
_q(MAT.AIR, 0.95, 1.2, 0.6); _q(MAT.BONE, 0.9, 1.4, 0.5); _q(MAT.SOFT, 0.33, 0.15, 0.9); _q(MAT.DIAPH, 0.55, 1.6, 0.6);
_q(MAT.SHADOW, 0.04, 0, 1.0);  
_q(MAT.FLUID, 0.03, 0, 0.5); _q(MAT.FLUIDB, 0.03, 0, 0.5);  
_q(MAT.SOLID, 0.62, 0.3, 1.0); _q(MAT.PANC, 0.48, 0.2, 0.8); _q(MAT.GBRIGHT, 0.55, 1.0, 0.6); _q(MAT.GDARK, 0.2, 0.2, 0.8);
_q(MAT.FATR, 0.85, 0.9, 0.6); _q(MAT.MUSCLE, 0.27, 0.2, 0.9); _q(MAT.FAT, 0.36, 0.15, 1.0); _q(MAT.RFAT, 0.5, 0.4, 0.7);
_q(MAT.KCORTEX, 0.21, 0.25, 0.85); _q(MAT.KSINUS, 0.42, 0.5, 0.8); _q(MAT.SPLEEN, 0.33, 0.25, 0.75);
_q(MAT.PFAT, 0.55, 1.0, 0.7);  
_q(MAT.UTERUS, 0.23, 0.35, 0.55); _q(MAT.PROST, 0.35, 0.3, 0.7);
OPT.paint = 'blob';
OPT.psf = { th: 0.55, rho: 0.6 };  
OPT.psfPhased = { th: 0.8, rho: 0.4 };  
OPT.psfEndo = null;
OPT.dyn = 20; OPT.gain = 0.40; OPT.grain = 0.6; OPT.specGain = 7; OPT.cell = 0.3;
OPT.physStep = 0.6; OPT.speckleTail = 100;  
OPT.physEnhanceGain = 0.85; OPT.physEnhanceLen = 80;  
 
function _fS(src, _a1, n, _dO, count, _jg, rad) {
var w = 2 * rad + 1;
for (var c = 0; c < count; c++) {
var base = c * _jg, s = 0, i;
for (i = -rad; i <= rad; i++) s += src[base + Math.min(n - 1, Math.max(0, i)) * _dO];
for (i = 0; i < n; i++) {
_a1[base + i * _dO] = s / w;
var _j0 = Math.min(n - 1, i + rad + 1), _j6 = Math.max(0, i - rad);
s += src[base + _j0 * _dO] - src[base + _j6 * _dO];
}
}
}
function _c2(a, _lG, nr, nt, _by, _bz) {  
var src = a, _a1 = _lG, p, t;
for (p = 0; p < 3 && _by > 0; p++) { _fS(src, _a1, nr, nt, nt, 1, _by); t = src; src = _a1; _a1 = t; }
for (p = 0; p < 3 && _bz > 0; p++) { _fS(src, _a1, nt, 1, nr, nt, _bz); t = src; src = _a1; _a1 = t; }
if (src !== a) a.set(src);
return a;
}
function _kN(r) {
var W = r.W, _I = r.H, px = r.px, R = r.R || 0, half = r.half || Math.PI / 4, yTop = r.yTop || 0, D = r.D, halfW = W * px / 2;
var p = r.pose, _a = p.apex || p.tip, n = p.n, L = p.L, codes = r.codes, inS = r.inS;
var step = OPT.physStep;
var rho0 = yTop, nr = Math.ceil(_I * px / step) + 1, dth = step / (R + D), nt = Math.ceil(2 * half / dth) + 1, N = nr * nt;
var psf = R > 0 ? (R < 20 && OPT.psfEndo ? OPT.psfEndo : OPT.psf) : OPT.psfPhased;  
var _by = Math.max(0, Math.round(psf.rho / step)), _bz = Math.max(0, Math.round(psf.th * Math.PI / 180 / dth));
var M = new Float32Array(N), _bY = new Float32Array(N), _fv = new Float32Array(N), _gD = new Float32Array(N), _dZ = new Float32Array(N), _dY = new Float32Array(N);
var _co = new Float32Array(N), FL = new Uint8Array(N), q = OPT.cell, _jt = OPT.enhance ? OPT.physEnhanceGain : 0, _c = OPT.physEnhanceLen;
var it, _N, k;
for (it = 0; it < nt; it++) {
var th = -half + it * dth, _ag = Math.sin(th), _9 = Math.cos(th), _bG = 0;
for (_N = 0; _N < nr; _N++) {
var rho = rho0 + _N * step, x = rho * _ag, y = rho * _9, _bt = _N * nt + it;
var i = Math.floor((x + halfW) / px), j = Math.floor((y - yTop) / px), m = MAT.SOFT;
if (i >= 0 && j >= 0 && i < W && j < _I && inS[j * W + i]) m = codes[j * W + i] >> 8;
var fluid = m === MAT.FLUID || m === MAT.FLUIDB || m === MAT.BLOOD;
FL[_bt] = fluid ? 1 : m === MAT.SHADOW ? 2 : 0;
 
var depth = rho - R, _bh = 1.05 - 0.4 * depth / D; if (_bh < 0.35) _bh = 0.35;
if (!fluid && m !== MAT.SHADOW && _bG > 0) _bh *= 1 + _jt * Math.min(1, _bG / _c);
if (fluid) _bG += step;
_co[_bt] = _bh;
_bY[_bt] = PB[m] != null ? PB[m] : 0.3; _fv[_bt] = PS[m] || 0; _gD[_bt] = PG[m] != null ? PG[m] : 0.9;
 
var _6 = _a[0] + n[0] * y + L[0] * x, _Y = _a[1] + n[1] * y + L[1] * x, _7 = _a[2] + n[2] * y + L[2] * x;
var cx = Math.round(_6 / q), cy = Math.round(_Y / q), cz = Math.round(_7 / q);
_dZ[_bt] = _ax(cx, cy, cz); _dY[_bt] = _ax(cx + 7919, cy - 104729, cz + 1299709);
}
}
var _dP = new Float32Array(N);
for (k = 0; k < N; k++) M[k] = _bY[k];
_c2(M, _dP, nr, nt, Math.round(_by * 0.7), Math.round(_bz * 0.7));
_c2(_dZ, _dP, nr, nt, _by, _bz); _c2(_dY, _dP, nr, nt, _by, _bz);
var A = new Float32Array(N), sum = 0;
for (k = 0; k < N; k++) { A[k] = _dZ[k] * _dZ[k] + _dY[k] * _dY[k]; sum += A[k]; }
var mean = sum / N || 1, _ib = OPT.speckleTail;
for (k = 0; k < N; k++) if (A[k] > _ib * mean) A[k] = _ib * mean;
 
var _h3 = new Float32Array(N), _ev = 1e-6;
for (_N = 1; _N < nr - 1; _N++) {
var _k3 = rho0 + _N * step;
for (it = 1; it < nt - 1; it++) {
k = _N * nt + it;
var _bN = (_bY[k + nt] - _bY[k - nt]) / (2 * step), gt = (_bY[k + 1] - _bY[k - 1]) / (2 * _k3 * dth);
var g = Math.sqrt(_bN * _bN + gt * gt); if (g < 1e-9) continue;
var _eq = Math.abs(_bN) / g;
var v = g * _eq * _eq * _eq * 0.5 * (_fv[k] + _fv[k - nt]);
_h3[k] = v; if (v > _ev) _ev = v;
}
}
var _lv = _c2(_h3, _dP, nr, nt, Math.max(0, Math.round(_by * 1.2)), Math.max(0, Math.round(_bz * 0.8)));
var I = new Float32Array(N), dyn = OPT.dyn, gain = OPT.gain, _gB = OPT.grain, _k = OPT.specGain, _aP = Math.log(1 + dyn);
var fl = PB[MAT.FLUID], _5 = PB[MAT.SHADOW];
var _gF = _gB / 0.6;
for (k = 0; k < N; k++) {
var an = A[k] / mean, _bb = 1 + _gB * _gD[k] * (an - 1); if (_bb < 0) _bb = 0;
var _aG;
if (FL[k] === 1) _aG = fl * (1 + 0.4 * _gF * (an - 1)) * _co[k];  
else if (FL[k] === 2) _aG = _5 * (1 + 0.8 * _gF * (an - 1)) * _co[k];
else _aG = M[k] * _bb * _co[k] + _lv[k] / _ev * _k * _co[k];
if (_aG < 0) _aG = 0;
I[k] = Math.log(1 + dyn * gain * _aG) / _aP;
}
return { I: I, nr: nr, nt: nt, rho0: rho0, step: step, dth: dth };
}
function _li(r, img, _ab, _y, gain) {
var P = r._phys || (r._phys = _kN(r));
var W = r.W, px = r.px, R = r.R || 0, half = r.half || Math.PI / 4, yTop = r.yTop || 0, halfW = W * px / 2, g = gain == null ? 1 : gain;
var I = P.I, nr = P.nr, nt = P.nt, rho0 = P.rho0, step = P.step, dth = P.dth;
if (_y > r.H) _y = r.H;
for (var j = _ab; j < _y; j++) {
var y = yTop + (j + 0.5) * px;
for (var i = 0; i < W; i++) {
var k = j * W + i, q = k * 4;
if (!r.inS[k]) { img[q + 3] = 0; continue; }
var x = (i + 0.5) * px - halfW, rho = Math.sqrt(x * x + y * y), th = Math.atan2(x, y), depth = rho - R;
var fr = (rho - rho0) / step - 0.5, _gv = (th + half) / dth - 0.5;
var _N = Math.floor(fr), it = Math.floor(_gv), _m = fr - _N, at = _gv - it;
if (_N < 0) { _N = 0; _m = 0; } else if (_N >= nr - 1) { _N = nr - 2; _m = 1; }
if (it < 0) { it = 0; at = 0; } else if (it >= nt - 1) { it = nt - 2; at = 1; }
var _aj = _N * nt + it, _il = I[_aj], _lR = I[_aj + 1], _im = I[_aj + nt], _lS = I[_aj + nt + 1];
var v = (_il + (_lR - _il) * at) * (1 - _m) + (_im + (_lS - _im) * at) * _m;
var m = r.codes[k] >> 8;
if (m === MAT.SHADOW && r.blk) {  
var _L = r.binIdx ? r.binIdx[k] : Math.round((th + half) / (2 * half) * (r.blk.nb - 1));
if (_L < 0) _L = 0; else if (_L >= r.blk.nb) _L = r.blk.nb - 1;
if (r.blk.k[_L] === 1) {
var _t = depth / r.blk.d[_L], _ad = Math.round(_t);
if (_ad >= 2 && Math.abs(_t - _ad) * r.blk.d[_L] < 1.3) v = Math.max(v, 0.34 / _ad);
}
}
if (depth < 2.5) v = Math.max(v, 0.5 - depth * 0.1);  
var edge = Math.abs(th) / half; if (edge > 0.92) v *= 1 - (edge - 0.92) * 5;
v = Math.max(0, Math.min(1, v * g));
var _aL = Math.pow(v, 0.95) * 255;
img[q] = _aL; img[q + 1] = _aL * 0.985; img[q + 2] = _aL * 0.95; img[q + 3] = 255;
}
}
return img;
}
function outline(r, _kw) {
var pts = [], R = r.R || 0, half = r.half || Math.PI / 4, D = r.D, k, ang, n = _kw || 24;
for (k = 0; k <= n; k++) { ang = -half + (2 * half) * k / n; pts.push([Math.sin(ang) * (R + D), Math.cos(ang) * (R + D)]); }
if (R > 0) for (k = n; k >= 0; k--) { ang = -half + (2 * half) * k / n; pts.push([Math.sin(ang) * R, Math.cos(ang) * R]); }
else pts.push([0, 0]);
return pts;
}
Z$.Echo = { raster: raster, rasterBegin: rasterBegin, rasterRows: rasterRows, rasterRefineRows: rasterRefineRows,
areas: areas, labels: labels, shade: shade, shadeRows: shadeRows, outline: outline, foldName: foldName, geom: geom,
BASE: BASE, TEX: TEX, PB: PB, PS: PS, PG: PG, HALF: Math.PI / 4, setOptions: setOptions, OPT: OPT, LABELLED: LABELLED };
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
var Z$ = _d.Z$, V = Z$.V, _f = Z$.Body, DEG = V.DEG;
var _ee = 'abdominal';
function setConvention(c) { _ee = c === 'cardiac' ? 'cardiac' : 'abdominal'; }
function convention() { return _ee; }
var _bx = 'supine';
function setPosition(p) { _bx = p || 'supine'; _f.setPosition(_bx); }
function positionFor() { return _bx; }
function position() { return _bx; }
var PROBE = { R: 60, fov: 65 };  
var WINDOWS = {}, ORDER = [];
function setWindows(table, order) {
WINDOWS = table; ORDER = order || Object.keys(table);
TTE.WINDOWS = WINDOWS; TTE.ORDER = ORDER;
}
function clampState(w, st) {
var W = WINDOWS[w], _a = {};
_a.u = Math.max(W.u[0], Math.min(W.u[1], st.u));
_a.v = Math.max(W.v[0], Math.min(W.v[1], st.v));
_a.rot = Math.max(-W.lim.rot, Math.min(W.lim.rot, st.rot || 0));
_a.fan = Math.max(-W.lim.fan, Math.min(W.lim.fan, st.fan || 0));
_a.rock = Math.max(-W.lim.rock, Math.min(W.lim.rock, st.rock || 0));
if (W.press) _a.press = Math.max(W.press[0], Math.min(W.press[1], st.press || 0));
return _a;
}
function pose(w, state) {
var W = WINDOWS[w]; if (!W) return null;
var st = clampState(w, state);
_f.setPosition(_bx);
var S = _f.surface(st.u, st.v, W); if (!S) return null;
var _a6 = S.n, base = S.p;
if (W.press && st.press) {
base = V.add(S.p, V.mul(_a6, st.press));  
var _dQ = W.pressTilt ? (W.tiltV ? Math.max(0, Math.min(1, (st.v - W.tiltV[0]) / (W.tiltV[1] - W.tiltV[0]))) : 1) : 0;
if (_dQ > 0) {
var ax = V.norm(V.cross(_a6, [0, 0, 1]));
_a6 = V.norm(V.rot(_a6, ax, _dQ * (st.press / W.press[1]) * W.pressTilt * DEG));
}
}
var i = V.perp(W.i0 || [0, 0, 1], _a6);  
i = V.rot(i, _a6, st.rot * DEG);  
var e = V.cross(_a6, i);  
var n = V.rot(_a6, i, st.fan * DEG);  
e = V.rot(e, i, st.fan * DEG);
n = V.rot(n, e, st.rock * DEG);  
i = V.rot(i, e, st.rock * DEG);
var L = _ee === 'cardiac' ? i : V.mul(i, -1);
var N = V.norm(V.cross(L, n)), Nc = V.norm(V.cross(i, n));
n = V.norm(n);
var tip = V.add(base, V.mul(n, 2)), _fa = W.probe || PROBE;
return { tip: tip, apex: V.sub(tip, V.mul(n, _fa.R)), R: _fa.R, fov: _fa.fov, n: n, L: V.norm(L), N: N, Nc: Nc, i: V.norm(i), t: V.norm(e),
state: st, win: w, surf: S.p, pos: _bx };
}
 
function centreBlock(p, depth) {
var A = Z$.Anatomy, _a = p.tip, n = p.n;
for (var t = 1.5; t < depth; t += 1) {
if (A.blocking(_a[0] + n[0] * t, _a[1] + n[1] * t, _a[2] + n[2] * t)) return t;
}
return null;
}
var TTE = Z$.TTE = {
WINDOWS: WINDOWS, ORDER: ORDER, PROBE: PROBE, setWindows: setWindows, pose: pose, clampState: clampState, centreBlock: centreBlock,
setConvention: setConvention, convention: convention,
setPosition: setPosition, positionFor: positionFor, position: position, positionOverride: function () { return _bx; }
};
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
var Z$ = _d.Z$, _f = Z$.Body, _eg = { R: 60, fov: 65 }, ENDO = { R: 10, fov: 130 };
var WINDOWS = {
pelvis: {
id: 'pelvis', name: 'Suprapubic', pos: 'supine', side: 'front',
home: { u: -12, v: -358, rot: 0, fan: 0, rock: 0, press: 4 },
u: [-72, 48], v: [-392, -300], press: [0, 30], pressTilt: 0,
i0: [0, 0, 1], lim: { rot: 180, fan: 60, rock: 60 },
depth: 140, depthRange: [60, 240], probe: _eg,
hint: 'Just above the pubic bone in the midline, indicator toward the head. A full bladder is the window.'
},
abdomen: {
id: 'abdomen', name: 'Pregnant abdomen', pos: 'supine', side: 'front',
home: { u: -12, v: -270, rot: 0, fan: 0, rock: 0 },
u: [-112, 88], v: [-385, -110],
i0: [0, 0, 1], lim: { rot: 180, fan: 60, rock: 60 },
depth: 170, depthRange: [80, 240], probe: _eg,
hint: 'On the pregnant abdomen, anywhere from the pubic bone to the top of the uterus.'
},
ruq: {
id: 'ruq', name: 'Right flank', pos: 'supine', side: 'right', phi0: -90,
home: { u: 0, v: -200, rot: 0, fan: 0, rock: 0, press: 0 },
u: [-55, 40], v: [-270, -150],
i0: [0, 0, 1], lim: { rot: 180, fan: 60, rock: 60 },
depth: 160, depthRange: [80, 240], probe: _eg,
hint: 'Right mid-axillary line, between the lower ribs, indicator toward the head.'
},
tv: {
id: 'tv', name: 'Transvaginal', pos: 'supine', side: 'front', cavity: true,
home: { u: -12, v: 0, rot: 0, fan: 0, rock: 0 },
u: [-30, 6], v: [-6, 8],
i0: [0, 1, 0], lim: { rot: 180, fan: 60, rock: 45 },
depth: 90, depthRange: [50, 150], probe: ENDO,
hint: 'Endocavitary probe in the vagina, bladder empty, indicator toward the ceiling.'
}
};
var _lC = _f.surface;
_f.surface = function (u, v, W) {
if (!W || !W.cavity) return _lC(u, v, W);
return { p: [u, -48 + 0.2 * v, -407 + v], n: Z$.V.norm([0, 0.12, 1]), t: [0, 1, 0], phi: 0 };
};
Z$.TTE.setWindows(WINDOWS, ['pelvis', 'abdomen', 'ruq', 'tv']);
Z$.Echo.setOptions({ enhance: true, spineSlab: 6, paint: 'physical', grain: 0.2, speckleTail: 2.5, psfEndo: { th: 1.5, rho: 0.4 } });
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) { (_d.Z$ || (_d.Z$ = {})).FLUID = JSON.parse(atob("eyJnZW5lcmF0ZWQiOiIyMDI2LTA5LTIyVDE4OjUxOjE0LjMxMFoiLCJweCI6MiwibGFkZGVyIjpbMiwzLDQsNSw2LDgsMTAsMTIsMTUsMTgsMjIsMjYsMzAsMzYsNDIsNTAsNjBdLCJ0YWJsZXMiOnsiVElQIjpbWzAsMF0sWzIsMTYuNTldLFszLDI1LjM0XSxbNCwzMy45Nl0sWzUsNDIuNTZdLFs2LDUxLjc3XSxbOCw3MC4wMV0sWzEwLDg4LjddLFsxMiwxMDcuOTZdLFsxNSwxMzguMzJdLFsxOCwxNzAuMThdLFsyMiwyMTUuMDZdLFsyNiwyNjMuMjddLFszMCwzMTQuOTNdLFszNiwzOTguMjldLFs0Miw0ODkuMzVdLFs1MCw1OThdLFs2MCw3MDIuMjhdXSwiTU9SIjpbWzAsMF0sWzIsNi4yMV0sWzMsOS42OV0sWzQsMTMuOTddLFs1LDE4LjExXSxbNiwyMi44NV0sWzgsMzMuNF0sWzEwLDQ0Ljc1XSxbMTIsNTcuN10sWzE1LDc5LjddLFsxOCwxMDQuNDRdLFsyMiwxNDIuNTRdLFsyNiwxODUuNjFdLFszMCwyMzIuMzZdLFszNiwzMTAuMzFdLFs0MiwzOTUuN10sWzUwLDUxNy43NF0sWzYwLDY3Mi43NF1dLCJSU1VCIjpbWzAsMF0sWzIsMTcuNTddLFszLDI2LjVdLFs0LDM0Ljk0XSxbNSw0My41Nl0sWzYsNTIuMzldLFs4LDY5LjQyXSxbMTAsODYuNjJdLFsxMiwxMDQuMTNdLFsxNSwxMzAuMjRdLFsxOCwxNTUuOV0sWzIyLDE5MC42OF0sWzI2LDIyNS4xOV0sWzMwLDI1OS44NF0sWzM2LDMxMS44Nl0sWzQyLDM2My4xM10sWzUwLDQzMi4wNF0sWzYwLDUxOC4zOF1dLCJMU1VCIjpbWzAsMF0sWzIsNi4yM10sWzMsOS40OV0sWzQsMTMuMDFdLFs1LDE2LjM4XSxbNiwyMC4wMV0sWzgsMjcuNDZdLFsxMCwzNS4yNV0sWzEyLDQzLjM0XSxbMTUsNTUuOTRdLFsxOCw2OS42N10sWzIyLDg5LjAxXSxbMjYsMTA5LjcxXSxbMzAsMTMxLjcxXSxbMzYsMTY4Ljg4XSxbNDIsMjExLjM1XSxbNTAsMjc3LjRdLFs2MCwzNzguMDFdXSwiU1BSIjpbWzAsMF0sWzIsMy4wOV0sWzMsNC43XSxbNCw2LjQ2XSxbNSw4LjQzXSxbNiwxMC41XSxbOCwxNC45M10sWzEwLDE5Ljk0XSxbMTIsMjUuNTRdLFsxNSwzNS4yNF0sWzE4LDQ2LjM4XSxbMjIsNjMuNThdLFsyNiw4My4zNl0sWzMwLDEwNS4xOV0sWzM2LDEzOS40OF0sWzQyLDE3NC45Nl0sWzUwLDIyNC4zNF0sWzYwLDI4Ni41NF1dLCJQRUxfZW1wdHlfZiI6W1swLDBdLFsyLDExLjc4XSxbMywxOC4zXSxbNCwyNS4zMl0sWzUsMzIuMzFdLFs2LDM5Ljg2XSxbOCw1NS45N10sWzEwLDczLjldLFsxMiw5My4wOF0sWzE1LDEyNS42MV0sWzE4LDE2My43XSxbMjIsMjIzLjk0XSxbMjYsMjk2LjNdLFszMCwzODAuODddLFszNiw1MzIuNTNdLFs0Miw3MTMuODVdLFs1MCw5OTQuMjZdLFs2MCwxMzMyLjRdXSwiUEVMX2VtcHR5X20iOltbMCwwXSxbMiwxLjQ3XSxbMywyLjM4XSxbNCwzLjI1XSxbNSw0LjQxXSxbNiw1LjQ2XSxbOCw4LjIyXSxbMTAsMTEuNjVdLFsxMiwxNS41Nl0sWzE1LDIyLjkyXSxbMTgsMzEuOV0sWzIyLDQ2LjM0XSxbMjYsNjQuMDRdLFszMCw4NC43M10sWzM2LDEyMS41Nl0sWzQyLDE2NS40OF0sWzUwLDIzNS42Nl0sWzYwLDM0OC43NF1dLCJMT09QX2VtcHR5IjpbWzAsMF0sWzIsMC4wNl0sWzMsMC4xNl0sWzQsMC4zNV0sWzUsMC44N10sWzYsMS40NF0sWzgsMy40N10sWzEwLDYuNzZdLFsxMiwxMS4yMl0sWzE1LDIwLjk0XSxbMTgsMzQuMzVdLFsyMiw1OS42Ml0sWzI2LDk2LjU4XSxbMzAsMTQ1LjU2XSxbMzYsMjUwLjM3XSxbNDIsNDEwLjI5XSxbNTAsNzI0LjI0XSxbNjAsMTI5Ny4xNF1dLCJQRUxfaGFsZl9mIjpbWzAsMF0sWzIsMTMuODFdLFszLDIxLjNdLFs0LDMwLjAyXSxbNSwzOC42Nl0sWzYsNDguMTVdLFs4LDY4LjkyXSxbMTAsOTIuMTRdLFsxMiwxMTguMjZdLFsxNSwxNjAuNjZdLFsxOCwyMDcuNDldLFsyMiwyNzcuNV0sWzI2LDM1NS41Nl0sWzMwLDQzOS4wOF0sWzM2LDU3MS4xM10sWzQyLDcxMC4zOV0sWzUwLDg5OS4wNF0sWzYwLDExMDAuMDZdXSwiUEVMX2hhbGZfbSI6W1swLDBdLFsyLDcuMThdLFszLDExLjNdLFs0LDE1LjUyXSxbNSwxOS44N10sWzYsMjQuODddLFs4LDM0LjYyXSxbMTAsNDUuODJdLFsxMiw1Ny43N10sWzE1LDc3LjUyXSxbMTgsOTkuOV0sWzIyLDEzMy4zMV0sWzI2LDE3MS41NF0sWzMwLDIxNS4yOV0sWzM2LDI5MC42NF0sWzQyLDM3OC42NF0sWzUwLDUwMi4zXSxbNjAsNjQ1LjM0XV0sIkxPT1BfaGFsZiI6W1swLDBdLFsyLDAuMDZdLFszLDAuMTZdLFs0LDAuMzVdLFs1LDAuODddLFs2LDEuNDRdLFs4LDMuNDddLFsxMCw2Ljc2XSxbMTIsMTEuMjJdLFsxNSwyMC45NF0sWzE4LDM0LjM1XSxbMjIsNTkuNjJdLFsyNiw5Ni41OF0sWzMwLDE0NS41Nl0sWzM2LDI1MC4zN10sWzQyLDQxMC4yOV0sWzUwLDcyNC4yNF0sWzYwLDEyOTcuMTRdXSwiUEVMX2Z1bGxfZiI6W1swLDBdLFsyLDEzLjM5XSxbMywyMC43OF0sWzQsMjguNDZdLFs1LDM2LjQ5XSxbNiw0NC44Nl0sWzgsNjMuMjldLFsxMCw4My42OV0sWzEyLDEwNS45NF0sWzE1LDE0Mi44NF0sWzE4LDE4My41OV0sWzIyLDI0MS4xMV0sWzI2LDMwMi42Nl0sWzMwLDM2Ni40Nl0sWzM2LDQ3MS41M10sWzQyLDU4My44Ml0sWzUwLDczNy4yNF0sWzYwLDkwNy41NV1dLCJQRUxfZnVsbF9tIjpbWzAsMF0sWzIsMTIuNTNdLFszLDE5LjE4XSxbNCwyNS40OV0sWzUsMzIuNjNdLFs2LDM5LjczXSxbOCw1NC44NF0sWzEwLDcxLjI1XSxbMTIsODguNTRdLFsxNSwxMTcuMjZdLFsxOCwxNDguMTNdLFsyMiwxOTMuMDldLFsyNiwyNDMuNjddLFszMCwyOTkuMjVdLFszNiwzOTAuMDNdLFs0Miw0ODMuNDFdLFs1MCw2MDMuMzRdLFs2MCw3MzYuOF1dLCJMT09QX2Z1bGwiOltbMCwwXSxbMiwwLjA2XSxbMywwLjE2XSxbNCwwLjM1XSxbNSwwLjg3XSxbNiwxLjQ0XSxbOCwzLjQ3XSxbMTAsNi43Nl0sWzEyLDExLjIyXSxbMTUsMjAuOTRdLFsxOCwzNC4zNV0sWzIyLDU5LjYyXSxbMjYsOTYuNThdLFszMCwxNDUuNTZdLFszNiwyNTAuMzddLFs0Miw0MTAuMjldLFs1MCw3MjMuMzFdLFs2MCwxMjgxLjc0XV19fQ==")); if (_d.Z$.Abdomen) _d.Z$.Abdomen.apply(); })(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) { (_d.Z$ || (_d.Z$ = {})).GROWTH = JSON.parse(atob("eyIzNi9jZXBoYWxpYy9wb3N0ZXJpb3IvcG9seSI6WzAsbnVsbF0sIjM2L2NlcGhhbGljL2FudGVyaW9yL3BvbHkiOlswLG51bGxdLCIzNi9jZXBoYWxpYy9mdW5kYWwvcG9seSI6WzAsbnVsbF0sIjM2L2NlcGhhbGljL2xvdy9wb2x5IjpbMC4xNixudWxsXSwiMzYvY2VwaGFsaWMvcHJldmlhL3BvbHkiOlswLjA4LG51bGxdLCIzNi9jZXBoYWxpYy9wb3N0ZXJpb3Ivbm9ybWFsIjpbMC4wOCwxLFtbLTU3LDgyLC0yMDIsODhdLFstMzIsNTksLTI2Miw4Nl0sWy02Miw3MywtMjIyLDc4XV1dLCIzNi9jZXBoYWxpYy9hbnRlcmlvci9ub3JtYWwiOlswLjA4LDEsW1stNTcsNDgsLTIwNyw4MF0sWy0zMiwyOCwtMjYyLDY4XV1dLCIzNi9jZXBoYWxpYy9mdW5kYWwvbm9ybWFsIjpbMC4wOCwxLFtbLTU3LDU0LC0xOTcsODhdLFstNDIsMzUsLTI1Miw3MF1dXSwiMzYvY2VwaGFsaWMvbG93L25vcm1hbCI6WzAuMDgsMV0sIjM2L2NlcGhhbGljL3ByZXZpYS9ub3JtYWwiOlswLjA4LDEsW1stNTcsNTIsLTIwMiw4NF0sWy00MiwzNCwtMjUyLDcyXV1dLCIzNi9icmVlY2gvcG9zdGVyaW9yL3BvbHkiOlswLG51bGxdLCIzNi9icmVlY2gvYW50ZXJpb3IvcG9seSI6WzAsbnVsbF0sIjM2L2JyZWVjaC9mdW5kYWwvcG9seSI6WzAsbnVsbF0sIjM2L2JyZWVjaC9sb3cvcG9seSI6WzAuMTYsbnVsbF0sIjM2L2JyZWVjaC9wcmV2aWEvcG9seSI6WzAsbnVsbF0sIjM2L2JyZWVjaC9wb3N0ZXJpb3Ivbm9ybWFsIjpbMC4wOCwxLFtbLTYyLDUyLC0yNzcsOTJdLFstMTIsOSwtMzY3LDg2XV1dLCIzNi9icmVlY2gvYW50ZXJpb3Ivbm9ybWFsIjpbMC4wOCwxLFtbLTYyLDM1LC0yODcsOThdLFstNjIsMzksLTI3Miw3OF0sWy0xMiw2LC0zNzIsNzJdLFstNTcsMjEsLTM0Miw3MF1dXSwiMzYvYnJlZWNoL2Z1bmRhbC9ub3JtYWwiOlswLjA4LDEsW1stNTcsMzMsLTI3Nyw5MF0sWy0zMiw0NSwtMjEyLDc0XV1dLCIzNi9icmVlY2gvbG93L25vcm1hbCI6WzAuMDgsMSxbWy01Nyw0MywtMjc3LDcwXV1dLCIzNi9icmVlY2gvcHJldmlhL25vcm1hbCI6WzAuMDgsMSxbWy01NywzOSwtMjc3LDc4XSxbLTMyLDQ2LC0yMTIsNzJdXV0sIjMyL2NlcGhhbGljL3Bvc3Rlcmlvci9ub3JtYWwiOlswLjA4LDEsW1stNTIsNzEsLTIxNyw3NF1dXSwiMzIvY2VwaGFsaWMvYW50ZXJpb3Ivbm9ybWFsIjpbMC4wOCwxLFtbLTUyLDQ1LC0yMTcsNzBdXV0sIjMyL2NlcGhhbGljL2Z1bmRhbC9ub3JtYWwiOlswLjA4LDEsW1stNTIsNDgsLTIwNyw3OF1dXSwiMzIvY2VwaGFsaWMvbG93L25vcm1hbCI6WzAuMDgsMV0sIjMyL2NlcGhhbGljL3ByZXZpYS9ub3JtYWwiOlswLjA4LDEsW1stNTIsNDgsLTIxMiw3NF1dXSwiMzIvY2VwaGFsaWMvcG9zdGVyaW9yL3BvbHkiOlswLG51bGxdLCIzMi9jZXBoYWxpYy9hbnRlcmlvci9wb2x5IjpbMC4wOCxudWxsXSwiMzIvY2VwaGFsaWMvZnVuZGFsL3BvbHkiOlswLjA4LG51bGxdLCIzMi9jZXBoYWxpYy9sb3cvcG9seSI6WzAuMzIsbnVsbF0sIjMyL2NlcGhhbGljL3ByZXZpYS9wb2x5IjpbMC4xNixudWxsXSwiMzIvY2VwaGFsaWMvcG9zdGVyaW9yL29saWdvIjpbLTAuMDIsMSxbWy0zMSw0NywtMjY3LDY4XSxbLTUxLDY0LC0yMjIsNjJdLFstMTEsLTgsLTM2Nyw1NF0sWy0xMSw2NCwtMTI3LDUwXSxbLTUxLDU3LC0yMzcsNDRdLFstNDEsNjcsLTE0Miw0MF0sWzE0LDQ1LC0yNzIsNDBdLFs5LDY0LC0xMzIsMzhdLFstNTEsNzMsLTE2MiwzNl0sWy02MSw2OSwtMTg3LDMyXSxbLTQ2LDQxLC0yNzIsMzJdLFstMzEsLTIsLTM2MiwzMF0sWy00MSwzNSwtMjUyLDI4XSxbLTI2LDY1LC0xMjcsMjhdLFstMTEsMjIsLTI2MiwyNl0sWzE0LDAsLTM2MiwyNl0sWy01MSw4NiwtMjAyLDIyXSxbLTU2LDQ1LC0yNTcsMjBdLFstNTYsMjAsLTI3NywxOF0sWy0zMSw1MiwtMjgyLDE4XSxbLTExLC0yOCwtMzUyLDE4XSxbNCwtMTgsLTM2MiwxOF1dXSwiMzIvY2VwaGFsaWMvYW50ZXJpb3Ivb2xpZ28iOlstMC4wMiwxLFtbLTUxLDQxLC0yMjIsNjBdLFstMzEsMjUsLTI2Nyw1Nl0sWy0xMSwtOCwtMzY3LDU0XSxbLTUxLDYxLC0xNTcsNDhdLFstMjEsNTksLTEzMiw0OF0sWy00Niw0MCwtMjQ3LDQyXSxbLTQxLDYwLC0xNDIsNDJdLFsxOSwyNywtMjcyLDQwXSxbNCw1NSwtMTMyLDMyXSxbLTUxLDI4LC0yNzIsMzBdLFstMzEsLTIsLTM2MiwzMF0sWy02MSw0OCwtMTkyLDI2XSxbMTQsMCwtMzYyLDI2XSxbLTU2LDQ4LC0xNzIsMjJdLFstMTYsNTYsLTI3MiwyMl0sWy0xNiwyLC0yNjcsMjJdLFstNiw4NCwtMTQyLDIyXSxbLTQxLDcsLTIzNywyMF0sWy0xMSwtMjgsLTM1MiwxOF0sWzQsLTE4LC0zNjIsMThdXV0sIjMyL2NlcGhhbGljL2Z1bmRhbC9vbGlnbyI6Wy0wLjAyLDEsW1stNTEsNDMsLTIxMiw2Nl0sWy0zNiwyOCwtMjYyLDU2XSxbLTExLC0xMiwtMzYyLDQ4XSxbLTUxLDMzLC0yMzIsNDJdLFsxOSwyNywtMjY3LDM4XSxbMzksNDEsLTE5MiwzMF0sWy01MSwyNCwtMjcyLDI0XSxbLTIxLDQ4LC0yNzIsMjRdLFstMjEsNSwtMjYyLDIyXSxbOSwtOSwtMzYyLDIyXSxbLTYxLDMyLC0xOTIsMjBdLFstNTEsNjYsLTE5MiwyNF0sWy0zMSwtNywtMzYyLDE4XV1dLCIzMi9jZXBoYWxpYy9sb3cvb2xpZ28iOlstMC4wMiwxLFtbLTM2LDM0LC0yNjIsNDhdLFstNTYsNDEsLTIyNyw0Nl0sWy0yMSwtMTIsLTM2Miw0NF0sWy0xLC0xMSwtMzYyLDQyXSxbLTE2LDUwLC0xMjcsNDBdLFstNjEsNDUsLTE4NywzOF0sWy01MSw1MSwtMTU3LDM4XSxbLTUxLDYwLC0yMDcsMzJdLFstNTEsMjIsLTIwMiwyOF0sWy00Niw1MCwtMTQyLDI4XSxbNCw1MCwtMTI3LDI4XSxbLTQ2LDMzLC0yNDIsMjZdLFstMTYsNTgsLTI2NywyMF0sWzE0LDIwLC0yNjcsMjBdXV0sIjMyL2NlcGhhbGljL3ByZXZpYS9vbGlnbyI6Wy0wLjAyLDEsW1stNDEsMjUsLTI1Nyw2Ml0sWy01MSw0NiwtMjEyLDYwXSxbMTksMjIsLTI2Nyw0OF0sWy0xNiw1MCwtMTI3LDQwXSxbLTUxLDE5LC0yNzIsMzhdLFstNTEsNTEsLTE1NywzOF0sWy02MSw0NywtMTgyLDMwXSxbLTQ2LDUwLC0xNDIsMjhdLFstMjYsNDIsLTI3MiwyOF0sWzQsNTAsLTEyNywyOF0sWy00Niw1NCwtMjM3LDI0XSxbLTUxLDY3LC0xOTIsMjJdLFszNCwxMywtMjc3LDIyXSxbLTQxLDgsLTIzNywyMF0sWy01MSwyOSwtMjQyLDE4XSxbLTYsNTcsLTI2NywxOF1dXSwiMzYvYnJlZWNoL3Bvc3Rlcmlvci9vbGlnbyI6Wy0wLjAyLDEsW1stNjAsMzksLTI3Nyw4MF0sWy0xMCwyLC0zNjIsNzBdLFstNjAsMjksLTI5Nyw2NF0sWy01NSw2NywtMjU3LDU2XSxbLTMwLDgzLC0yMTIsNDhdLFsyMCw3MywtMjEyLDQ4XSxbLTE1LC0zLC0zNDcsNDRdLFstMTAsNzEsLTEwMiw0NF0sWy0zMCw3MSwtMTA3LDQwXSxbLTUwLDc3LC0yMDcsMzZdLFstNDUsMTEsLTI4MiwzNl0sWzUsOSwtMzU3LDM2XSxbLTQ1LDEwLC0zMDcsMzRdLFstMzUsMjQsLTM1NywzNF0sWy0zMCwzLC0zMzcsMzJdLFs0NSw1MSwtMjkyLDMyXSxbLTEwLC0yLC0zMzIsMzBdLFstNDAsNSwtMzIyLDI4XSxbLTQwLDk0LC0yMjcsMjZdLFstMTUsOTgsLTIxMiwyNl0sWy01NSw5LC0zMjIsMjRdLFstMzAsMywtMjg3LDI0XSxbNSwzLC0zMzcsMjRdLFsyMCwxMywtMzQyLDI0XSxbLTY1LDcyLC0xNzcsMjJdLFstNjAsMjgsLTMzNywyMl1dXSwiMzYvYnJlZWNoL2FudGVyaW9yL29saWdvIjpbLTAuMDIsMSxbWy02MCwzMiwtMjg3LDkwXSxbLTYwLDM2LC0yNzIsNzhdLFstMzUsMzksLTIxNyw2MF0sWy0xMCwtMywtMzY3LDYwXSxbLTYwLDM5LC0yNTcsNTZdLFstNTUsMTYsLTM0Miw1MF0sWy01MCwzMCwtMjM3LDQ2XSxbLTc1LDM0LC0zMDIsMzhdLFstMzUsMTQsLTM2MiwzOF0sWzIwLDMzLC0yMTIsMzZdLFstNTAsMzMsLTIwNywzMl0sWy0xMCw2NSwtMTAyLDMyXSxbLTY1LDMzLC0zMjIsMjhdLFstMjAsNjcsLTIxMiwyOF0sWy0zMCw2NCwtMTA3LDI2XSxbLTU1LC01LC0zMDIsMjRdLFstNDUsLTExLC0yODIsMjRdLFstNSwtMTUsLTM1MiwyNF0sWzEwLDY3LC0xMDcsMjRdLFstNDUsNjgsLTI0MiwyMl0sWy0xNSwxMCwtMjEyLDIyXSxbLTEwLDk0LC0xMjcsMjJdLFstNSw3MiwtMjEyLDIyXSxbMTAsNCwtMzYyLDIyXSxbLTgwLDYxLC0yNjcsMjBdLFstNjAsNjUsLTMwMiwyMF1dXSwiMzYvYnJlZWNoL2Z1bmRhbC9vbGlnbyI6Wy0wLjAyLDEsW1stMzAsNDQsLTIxMiw3Nl0sWy00NSw0NiwtMjE3LDY0XSxbLTU1LDM1LC0yNjIsNThdLFsyMCw0MywtMjA3LDU4XSxbLTYwLDExLC0yOTIsNTRdLFstMTUsLTYsLTM2Miw1Ml0sWy01MCwzMywtMjM3LDUwXSxbLTY1LDQwLC0xODIsMzZdLFstNTUsOCwtMzM3LDM2XSxbLTYwLDEwLC0yNzcsMzJdLFszNSw0MCwtMTk3LDMyXSxbMCwtMTEsLTM1NywzMF0sWzUwLDQ1LC0xNzcsMzBdLFstNTUsMzYsLTIwMiwyOF0sWy00MCw0LC0zNTIsMjhdLFstMTUsNzQsLTIwNywyOF0sWy00NSwtOSwtMjkyLDI2XSxbLTE1LDEwLC0yMDcsMjRdLFstNDUsNzEsLTIzNywyMl0sWy00MCwtMTMsLTMxMiwyMl0sWzAsNzMsLTIwNywyMl0sWy00MCwtMTAsLTI3MiwyMF0sWy0yMCwtMTYsLTM0NywyMF0sWzAsMTAsLTIwNywyMF0sWy02MCwyNSwtMzE3LDE4XV1dLCIzNi9icmVlY2gvbG93L29saWdvIjpbLTAuMDIsMSxbWy0zMCw0OSwtMjEyLDY2XSxbLTQ1LDQ3LC0yMTcsNThdLFstMTUsLTYsLTM2Miw1Ml0sWzIwLDQ0LC0yMDcsNTJdLFstNTUsNDEsLTIwMiwzOF0sWy0xNSw1NywtMTAyLDM0XSxbMzUsMzYsLTE5NywzMl0sWy01NSwxMSwtMzM3LDMwXSxbLTY1LDM2LC0yNDIsMjhdLFstNjAsMjQsLTI5MiwyOF0sWy00MCw0LC0zNTIsMjhdLFs1LC0yLC0zNTcsMjhdLFstMTUsNzMsLTIwNywyNl0sWy01NSwyNSwtMjYyLDIyXSxbLTU1LDU5LC0yNTIsMjJdLFswLDczLC0yMDcsMjJdLFszNSwzOSwtMjE3LDIyXSxbLTcwLDMwLC0zMDcsMjBdLFstNDAsNzQsLTIzMiwyMF0sWy01MCwyNSwtMjM3LDE4XSxbNSw1NywtMTAyLDE4XV1dLCIzNi9icmVlY2gvcHJldmlhL29saWdvIjpbLTAuMDIsMSxbWy0zMCw0NSwtMjEyLDc0XSxbLTQ1LDQ2LC0yMTcsNjBdLFstNTAsMjksLTIzNyw1OF0sWzIwLDQzLC0yMDcsNTRdLFstNjAsMjYsLTI4Nyw0NF0sWy02NSwxMywtMjU3LDM0XSxbLTE1LDU3LC0xMDIsMzRdLFstNjAsMTYsLTI3MiwzMl0sWy01NSw0MywtMjAyLDMwXSxbLTE1LDczLC0yMDcsMjZdLFstNTUsNTYsLTI1NywyNF0sWy00NSw3MSwtMjM3LDIyXSxbMCw3MywtMjA3LDIyXSxbLTcwLDI2LC0zMDIsMjBdLFstNDUsMCwtMjQ3LDIwXSxbLTc1LDE1LC0yODIsMThdLFstMTUsMTMsLTIwNywxOF0sWzUsNTcsLTEwMiwxOF1dXSwiMzYvY2VwaGFsaWMvcG9zdGVyaW9yL29saWdvIjpbLTAuMDIsMSxbWy0zMCw1NSwtMjYyLDg0XSxbLTU1LDcwLC0yMTIsNzBdLFstNDUsNjAsLTI1Miw2Nl0sWy0xNSw3MSwtMTA3LDU2XSxbLTEwLC0zLC0zNzIsNTZdLFstNjAsNjUsLTIyNyw1Ml0sWy01MCw0MCwtMjY3LDQ2XSxbMjAsNTAsLTI2Nyw0Nl0sWy00NSw3MSwtMTIyLDQ0XSxbNSw3MiwtMTA3LDQyXSxbLTcwLDc1LC0xNzcsNDBdLFstNTUsODAsLTE0MiwzOF0sWy03MCw2NSwtMjA3LDM2XSxbLTMwLDcyLC0xMDcsMzBdLFstNjAsNDksLTI1MiwyOF0sWy0zNSwxLC0zNjcsMjhdLFstMzAsNjEsLTI3NywyOF0sWy0xMCwyMywtMjU3LDI4XSxbNDUsNzAsLTE4NywyNl0sWzQ1LDY5LC0xNjcsMjRdLFstNTUsMTAwLC0xOTIsMjJdLFstNDUsMzQsLTIzMiwyMl0sWy03MCw3NywtMTU3LDIwXSxbLTQ1LDk3LC0yMzcsMjBdLFstMTAsLTI5LC0zNTcsMjBdLFstMTAsODksLTI2NywyMF1dXSwiMzYvY2VwaGFsaWMvYW50ZXJpb3Ivb2xpZ28iOlstMC4wMiwxLFtbLTMwLDMyLC0yNjIsNzRdLFstNTUsNDMsLTIxMiw3Ml0sWy00NSwzMSwtMjUyLDYwXSxbLTU1LDY4LC0xNDIsNThdLFstMTAsLTMsLTM3Miw1Nl0sWzIwLDMyLC0yNjcsNTRdLFstMjUsNjYsLTExMiw1MF0sWy02NSw0NywtMjI3LDQ0XSxbLTUwLDMzLC0yNjcsNDRdLFstNDUsNjgsLTEyMiw0Ml0sWy01LDY1LC0xMDcsNDBdLFstMzUsMSwtMzY3LDI4XSxbLTcwLDU5LC0xODIsMjRdLFstNTAsNjEsLTIzMiwyNF0sWy0xNSwxLC0yNjIsMjRdLFstMTAsNjUsLTI2NywyNF0sWy02MCwyNiwtMjM3LDIyXSxbLTU1LDc2LC0xODIsMjJdLFstNDUsOCwtMjMyLDIyXSxbLTUsMTAyLC0xMzIsMjJdLFstNzUsNTksLTIxMiwyMF0sWy0xMCwtMjksLTM1NywyMF0sWzAsMSwtMjYyLDIwXSxbMTAsMywtMzcyLDIwXSxbMTUsNjIsLTExMiwxOF0sWzI1LDUwLC0yODIsMThdXV0sIjM2L2NlcGhhbGljL2Z1bmRhbC9vbGlnbyI6Wy0wLjAyLDEsW1stNTUsNDcsLTIwNyw3NF0sWy0zNSwzNCwtMjU3LDcyXSxbLTUwLDUyLC0yMzIsNTZdLFsyMCwzMiwtMjYyLDUyXSxbLTE1LC0xMiwtMzY3LDQ4XSxbNDUsNTAsLTE3Nyw0MF0sWy02MCwzMywtMTg3LDM0XSxbLTUwLDQ0LC0yNTIsMzJdLFstNTUsMjUsLTI2NywyNl0sWy0yMCw1OSwtMjY3LDI2XSxbLTIwLDUsLTI1NywyNl0sWzUsLTksLTM2NywyNl0sWy02MCw3MiwtMTg3LDI0XSxbLTQ1LDksLTIyMiwyMl0sWy01LDIsLTI1NywyMF0sWy03MCw0MywtMTcyLDE4XSxbLTM1LC0xMSwtMzYyLDE4XSxbLTE1LDU3LC0yODIsMThdLFswLDY1LC0yNjIsMThdXV0sIjM2L2NlcGhhbGljL2xvdy9vbGlnbyI6Wy0wLjAyLDEsW1stMzUsNDAsLTI1Nyw2MF0sWy01MCw1MiwtMjMyLDU2XSxbLTYwLDQ1LC0yMTcsNTRdLFstMTUsLTEzLC0zNjcsNTBdLFstMTUsNTcsLTEwNyw0Nl0sWy02MCw1NiwtMTQ3LDQwXSxbLTUwLDU2LC0xMjcsMzZdLFstNjAsMzEsLTE4NywzNF0sWy0zNSw1NywtMTEyLDM0XSxbNSw1NywtMTA3LDM0XSxbLTY1LDM4LC0yMzcsMjhdLFstNjUsMjYsLTIwMiwyOF0sWzUsLTEwLC0zNjcsMjhdLFsyMCwyNiwtMjYyLDI4XSxbNDUsMzIsLTIwNywyOF0sWy02MCw2NywtMTk3LDI2XSxbLTIwLDU5LC0yNjcsMjZdLFstMzUsLTEzLC0zNjIsMjJdLFstNTUsNzgsLTE3NywyMF0sWy03NSwyNywtMjE3LDE4XSxbLTY1LDQxLC0xNjcsMThdLFstNTAsMzcsLTI1MiwxOF0sWy0xNSw1NywtMjgyLDE4XSxbMCw2NSwtMjYyLDE4XV1dLCIzNi9jZXBoYWxpYy9wcmV2aWEvb2xpZ28iOlstMC4wMiwxLFtbLTQ1LDMyLC0yNDcsNzZdLFstNDUsMjcsLTI2Miw1OF0sWzIwLDI5LC0yNjIsNThdLFstMTUsNTcsLTEwNyw0Nl0sWy02MCw1NiwtMTQ3LDQwXSxbLTU1LDY1LC0yMDcsMzhdLFstMzAsNTEsLTI2MiwzOF0sWy02MCwzNCwtMjI3LDM2XSxbLTUwLDU2LC0xMjcsMzZdLFstMzUsNTcsLTExMiwzNF0sWzUsNTcsLTEwNywzNF0sWzM1LDE4LC0yNzIsMzJdLFstNjAsMTksLTI3NywzMF0sWy01NSwyNywtMjAyLDMwXSxbLTYwLDM1LC0xNzIsMjZdLFstNjAsNzAsLTE4NywyNF0sWy01MCw2NiwtMjI3LDI0XSxbLTY1LDIzLC0yOTcsMjJdLFstNjAsMTUsLTI1NywyMl0sWy00NSw5LC0yMjcsMjJdLFstMjUsNTMsLTI3NywyMl0sWy0xMCw2NywtMjYyLDIyXSxbLTI1LDgsLTI1MiwyMF0sWy01NSwyNSwtMTgyLDE4XSxbLTUsNTcsLTI4MiwxOF1dXSwiMzIvYnJlZWNoL3Bvc3Rlcmlvci9ub3JtYWwiOlswLjA4LDEsW1stNTIsNDMsLTI5Miw4Ml0sWy0xMiw4LC0zNjIsODBdXV0sIjMyL2JyZWVjaC9hbnRlcmlvci9ub3JtYWwiOlswLjA4LDEsW1stNTIsMjgsLTI5Miw4OF1dXSwiMzIvYnJlZWNoL2Z1bmRhbC9ub3JtYWwiOlswLjA4LDEsW1stNTIsMjYsLTI4Nyw3OF1dXSwiMzIvYnJlZWNoL2xvdy9ub3JtYWwiOlswLjA4LDZdLCIzMi9icmVlY2gvcHJldmlhL25vcm1hbCI6WzAuMDgsMSxbWy01MiwzMywtMjgyLDY4XV1dLCIzMi9icmVlY2gvcG9zdGVyaW9yL3BvbHkiOlswLG51bGxdLCIzMi9icmVlY2gvYW50ZXJpb3IvcG9seSI6WzAuMDgsbnVsbF0sIjMyL2JyZWVjaC9mdW5kYWwvcG9seSI6WzAuMDgsbnVsbF0sIjMyL2JyZWVjaC9sb3cvcG9seSI6WzAuMjQsbnVsbF0sIjMyL2JyZWVjaC9wcmV2aWEvcG9seSI6WzAuMDgsbnVsbF0sIjI4L2NlcGhhbGljL3Bvc3Rlcmlvci9ub3JtYWwiOlswLjA4LDFdLCIyOC9jZXBoYWxpYy9hbnRlcmlvci9ub3JtYWwiOlswLjA4LDFdLCIyOC9jZXBoYWxpYy9mdW5kYWwvbm9ybWFsIjpbMC4wOCwxXSwiMjgvY2VwaGFsaWMvbG93L25vcm1hbCI6WzAuMDgsMTFdLCIyOC9jZXBoYWxpYy9wcmV2aWEvbm9ybWFsIjpbMC4wOCwxMSxbWy0zNywyOSwtMjY3LDY4XV1dLCIyOC9jZXBoYWxpYy9wb3N0ZXJpb3IvcG9seSI6WzAuMTYsbnVsbF0sIjI4L2NlcGhhbGljL2FudGVyaW9yL3BvbHkiOlswLjI0LG51bGxdLCIyOC9jZXBoYWxpYy9mdW5kYWwvcG9seSI6WzAuMjQsbnVsbF0sIjI4L2NlcGhhbGljL2xvdy9wb2x5IjpbMC40LG51bGxdLCIyOC9jZXBoYWxpYy9wcmV2aWEvcG9seSI6WzAuMzIsbnVsbF0sIjMyL2JyZWVjaC9wb3N0ZXJpb3Ivb2xpZ28iOlstMC4wMiwxLFtbLTExLDIsLTM2Miw2Nl0sWy01NiwzMiwtMjgyLDYyXSxbLTUxLDIxLC0zMDIsNDhdLFstNTEsNjMsLTI2Miw0NF0sWy0yNiw2MywtMTI3LDQ0XSxbLTExLC0zLC0zNDcsNDRdLFstNiw2NCwtMTIyLDQyXSxbLTMxLDc1LC0yMjcsMzZdLFstMjYsMywtMzUyLDMyXSxbNCw1LC0zNDcsMzJdLFsxOSw2NywtMjIyLDMyXSxbLTQxLDEwLC0yODcsMzBdLFstNTEsMjUsLTMzNywyOF0sWy0yNiwzLC0zMzcsMjhdLFstNDEsODIsLTI0MiwyNl0sWy0zNiw2LC0zMjIsMjZdLFstMTYsODYsLTIyMiwyNl0sWy02LDAsLTMzMiwyNl0sWy0zMSw2LC0zMDIsMjJdLFstMTYsMSwtMzE3LDIwXSxbLTE2LDEsLTI5MiwyMF0sWzE5LDE1LC0zMzcsMjBdLFstNTEsMzQsLTI2NywxOF0sWy01MSw3MCwtMjE3LDE4XSxbLTEsODYsLTIyMiwxOF1dXSwiMzIvYnJlZWNoL2FudGVyaW9yL29saWdvIjpbLTAuMDIsMSxbWy01MSwyNywtMjgyLDc2XSxbLTExLC0yLC0zNjcsNThdLFstNTYsMzUsLTI2Miw1Ml0sWy01MSwxNSwtMzM3LDUyXSxbLTMxLDM1LC0yMjcsNTJdLFstNjEsMjEsLTI5Nyw0MF0sWy00MSwxMiwtMzUyLDM4XSxbLTExLDYxLC0xMjcsMzZdLFstNTEsNTgsLTMwMiwyNl0sWy00NiwtNiwtMzAyLDI2XSxbLTE2LDYyLC0yMjIsMjZdLFstNiwtMTAsLTM1MiwyNl0sWy02MSwyOSwtMzE3LDI0XSxbLTQ2LDM1LC0yNDcsMjRdLFsxOSwyNywtMjIyLDI0XSxbLTQ2LDI4LC0yMjcsMjJdLFstMTEsODIsLTE0MiwyMl0sWy00MSw2MSwtMjUyLDIwXSxbLTM2LC0xMSwtMjc3LDIwXSxbLTMxLDU1LC0xMjcsMjBdLFstMjYsLTExLC0zNTcsMjBdLFs5LDU5LC0xMjcsMjBdLFstNzEsNTAsLTI4MiwxOF1dXSwiMzIvYnJlZWNoL2Z1bmRhbC9vbGlnbyI6Wy0wLjAyLDEsW1stMzEsMzksLTIyMiw2Ml0sWy0xMSwtNiwtMzU3LDQ4XSxbLTUxLDE3LC0yNzcsNDZdLFsxOSwzNywtMjIyLDQ2XSxbLTUxLDM4LC0yNTcsNDRdLFstNTEsMywtMjk3LDM4XSxbLTQ2LDMwLC0yMzIsMjhdLFstMzEsMywtMzUyLDI2XSxbLTUxLDcsLTMzNywyMl0sWy0xMSw2NSwtMjIyLDIyXSxbLTE2LDEwLC0yMTcsMjRdLFstNjEsNTEsLTE4NywxOF0sWy00MSwtMTEsLTMxMiwxOF0sWy0zNiwtMTEsLTI5MiwxOF0sWy0xMSwtMTMsLTM0MiwxOF0sWy0xLDksLTIxNywxOF0sWzQsLTUsLTM1MiwxOF1dXSwiMzIvYnJlZWNoL2xvdy9vbGlnbyI6Wy0wLjAyLDEsW1stMzEsNDMsLTIyMiw1NF0sWzE5LDM5LC0yMjIsNDJdLFstMTEsLTIsLTM1Nyw0MF0sWy0xMSw0OSwtMTIyLDM0XSxbLTUxLDM3LC0yMTcsMzBdLFstNDYsMzUsLTIzNywyMl0sWy0zMSw1LC0zNTIsMjJdLFstMTEsNjUsLTIyMiwyMl0sWy00MSw2MiwtMjQ3LDIwXSxbLTUxLDIzLC0zMjcsMThdLFstNTEsMTksLTI4MiwxOF1dXSwiMzIvYnJlZWNoL3ByZXZpYS9vbGlnbyI6Wy0wLjAyLDEsW1stMzEsNDAsLTIyMiw2MF0sWzE5LDM4LC0yMjIsNDRdLFstMTEsNDksLTEyMiwzNF0sWy01NiwyMCwtMjg3LDMyXSxbLTUxLDQyLC0yNTIsMzJdLFstNTYsMTEsLTI2NywzMF0sWy00NiwzMCwtMjMyLDI4XSxbLTExLDY1LC0yMjIsMjJdLFstNDEsMiwtMjUyLDIwXSxbLTQxLDYzLC0yNTIsMThdLFstMTYsMTMsLTIxNywxOF1dXSwiMjgvYnJlZWNoL3Bvc3Rlcmlvci9ub3JtYWwiOlswLjA4LDEsW1stMTIsMiwtMzYyLDY4XV1dLCIyOC9icmVlY2gvYW50ZXJpb3Ivbm9ybWFsIjpbMC4wOCwxLFtbLTQ3LDIzLC0yOTcsNzRdXV0sIjI4L2JyZWVjaC9mdW5kYWwvbm9ybWFsIjpbMC4wOCwxXSwiMjgvYnJlZWNoL2xvdy9ub3JtYWwiOlswLjA4LDZdLCIyOC9icmVlY2gvcHJldmlhL25vcm1hbCI6WzAuMDgsMV0sIjI4L2NlcGhhbGljL3Bvc3Rlcmlvci9vbGlnbyI6Wy0wLjAyLDEsW1stMzcsNDIsLTI2Nyw1MF0sWy0xMiwtOCwtMzYyLDUwXSxbLTQ3LDU4LC0yMzcsNDZdLFstMTcsNjQsLTE1NywzOF0sWy0yMiw0NSwtMjgyLDMyXSxbLTQ3LDY0LC0xODIsMzBdLFstMzcsNTksLTE2MiwyOF0sWzMsNTksLTE1NywyOF0sWzEzLDM3LC0yODIsMjRdLFstMjIsMTYsLTI3NywyMl0sWy01Nyw2MywtMjA3LDIwXSxbLTEyLDU3LC0xNDIsMjBdLFstNDcsMzgsLTI1MiwxOF1dXSwiMjgvY2VwaGFsaWMvYW50ZXJpb3Ivb2xpZ28iOlstMC4wMiwxLFtbLTEyLC04LC0zNjIsNTBdLFstMTIsNTMsLTE1Nyw0OF0sWy00NywzMCwtMjQyLDQ2XSxbLTM3LDIwLC0yNjcsNDJdLFstNDcsNTAsLTE4MiwzOF0sWy0zMiw1MiwtMTYyLDM4XSxbLTU3LDQxLC0yMTIsMjRdLFsxOCwyMywtMjgyLDI0XSxbLTQ3LDI5LC0yMjIsMjBdLFstMjIsMywtMjc3LDIwXV1dLCIyOC9jZXBoYWxpYy9mdW5kYWwvb2xpZ28iOlstMC4wMiwxLFtbLTQ3LDM3LC0yMjIsNTRdLFstMzIsMjEsLTI3Miw1MF0sWy0xMiwtMTQsLTM2Miw0MF0sWzEzLDIyLC0yNzcsMzZdLFstNDIsMjcsLTI1MiwyMl0sWy0xNywtMSwtMjc3LDE4XSxbOCwtMTEsLTM1NywxOF1dXSwiMjgvY2VwaGFsaWMvbG93L29saWdvIjpbLTAuMDIsMSxbWy0xMiwtMTMsLTM2MiwzOF0sWy00NywzMywtMjQyLDM0XSxbLTI3LDQzLC0xNTcsMzRdLFstNDcsNDIsLTE3NywzMl0sWy03LDQzLC0xNTIsMzBdLFstMzIsLTEyLC0zNTcsMjhdLFs4LC0xNCwtMzU3LDI0XSxbLTQ3LDUzLC0yMjIsMjJdLFstNDcsMjMsLTIxNywyMl0sWy0zNywyMSwtMjY3LDIyXSxbMTMsMTksLTI3NywxOF1dXSwiMjgvY2VwaGFsaWMvcHJldmlhL29saWdvIjpbLTAuMDIsMSxbWy0zNywyMSwtMjY3LDUwXSxbMTMsMTksLTI3Nyw0Ml0sWy0yNyw0MywtMTU3LDM0XSxbLTQ3LDQyLC0xNzcsMzJdLFstNyw0MywtMTUyLDMwXSxbLTQ3LDQ5LC0yMzIsMjZdLFstNDcsNTUsLTIxMiwyMl0sWy0yMiwzOCwtMjgyLDIwXSxbLTUyLDcsLTI4MiwxOF1dXSwiMjgvYnJlZWNoL3Bvc3Rlcmlvci9wb2x5IjpbMC4xNixudWxsXSwiMjgvYnJlZWNoL2FudGVyaW9yL3BvbHkiOlswLjI0LG51bGxdLCIyOC9icmVlY2gvZnVuZGFsL3BvbHkiOlswLjMyLG51bGxdLCIyOC9icmVlY2gvbG93L3BvbHkiOlswLjQ4LG51bGxdLCIyOC9icmVlY2gvcHJldmlhL3BvbHkiOlswLjMyLG51bGxdLCIyOC90cmFuc3ZlcnNlL3Bvc3Rlcmlvci9wb2x5IjpbMCxudWxsXSwiMjgvdHJhbnN2ZXJzZS9hbnRlcmlvci9wb2x5IjpbMCxudWxsXSwiMjgvdHJhbnN2ZXJzZS9mdW5kYWwvcG9seSI6WzAuMDgsbnVsbF0sIjI4L3RyYW5zdmVyc2UvbG93L3BvbHkiOlswLjI0LG51bGxdLCIyOC90cmFuc3ZlcnNlL3ByZXZpYS9wb2x5IjpbMC4xNixudWxsXSwiMjgvYnJlZWNoL3Bvc3Rlcmlvci9vbGlnbyI6Wy0wLjAyLDEsW1stMTIsMywtMzU3LDY0XSxbLTQ3LDI4LC0yOTcsNThdLFstNDcsNDgsLTI3Nyw0Ml0sWy0xMiwtMiwtMzQyLDM0XSxbLTEyLDYwLC0xNTIsMzRdLFsxMyw1NywtMjM3LDMyXSxbLTM3LDY1LC0yNDcsMjhdLFstMjcsNCwtMzQ3LDI2XSxbMyw2LC0zNDcsMjZdLFstMzcsOSwtMzEyLDI0XSxbLTQyLDIwLC0zNDIsMjJdLFstMjIsNzIsLTIzNywyMl0sWy0xMiwwLC0zMjcsMjJdLFstNDcsMjUsLTI4MiwyMF0sWy0zNyw3LC0zMjcsMjBdXV0sIjI4L2JyZWVjaC9hbnRlcmlvci9vbGlnbyI6Wy0wLjAyLDEsW1stNDcsMjEsLTI5Nyw2NF0sWy0xMiwtMywtMzYyLDU2XSxbLTQ3LDI5LC0yNzcsNDhdLFstNDcsMTIsLTMzNyw0Ml0sWy0zNywyOCwtMjQ3LDM4XSxbLTEyLDUwLC0xNTIsMzhdLFstMzcsOCwtMzUyLDMwXSxbLTU3LDI0LC0zMTIsMjZdLFstMTcsNzEsLTE2NywyMF0sWy00MiwtNiwtMzA3LDE4XSxbLTIyLDQ4LC0yMzcsMThdLFstMTcsLTE0LC0zNDcsMThdXV0sIjI4L2JyZWVjaC9mdW5kYWwvb2xpZ28iOlstMC4wMiwxLFtbLTM3LDMzLC0yNDcsNTBdLFstMTIsLTksLTM1Nyw0Ml0sWy00Nyw5LC0yOTcsMzhdLFsxOCwzMCwtMjMyLDMyXSxbLTMyLC0xLC0zNDcsMjJdLFstMjIsNTEsLTIzNywyMl0sWy01NywzMiwtMjEyLDIwXSxbLTQ3LDUsLTMzNywxOF0sWy00NywxMSwtMjc3LDE4XSxbLTQyLC01LC0zMDcsMThdLFstMjIsMTEsLTIzNywxOF0sWy0xMiwtMTMsLTM0MiwxOF1dXSwiMjgvYnJlZWNoL2xvdy9vbGlnbyI6Wy0wLjAyLDEsW1stMzcsMzYsLTI0Nyw0NF0sWy0xMiwtNCwtMzU3LDMyXSxbLTEyLDQxLC0xNDcsMjZdLFsxOCwzMiwtMjM3LDI0XSxbLTIyLDUxLC0yMzcsMjJdLFstMTIsLTIxLC0zNjIsMThdXV0sIjI4L2JyZWVjaC9wcmV2aWEvb2xpZ28iOlstMC4wMiwxLFtbLTM3LDMzLC0yNDcsNTBdLFstNDcsMTksLTI5NywzNF0sWzE4LDMwLC0yMzIsMjhdLFstMTIsNDEsLTE0NywyNl0sWy0yMiw1MSwtMjM3LDIyXSxbLTUyLDgsLTI3NywyMF1dXSwiMjQvY2VwaGFsaWMvcG9zdGVyaW9yL29saWdvIjpbLTAuMDIsMSxbWy0yOCwyOSwtMjg3LDQyXSxbLTEzLC0xMiwtMzYyLDQwXSxbLTEzLDU0LC0xODcsMjhdLFstMzgsNTQsLTIwMiwyNF0sWy0yOCw1MSwtMTg3LDIyXV1dLCIyNC9jZXBoYWxpYy9hbnRlcmlvci9vbGlnbyI6Wy0wLjAyLDEsW1stMTMsLTEyLC0zNjIsNDBdLFstMTMsNDMsLTE4NywzOF0sWy0zOCw0MywtMjAyLDMwXSxbLTI4LDEzLC0yODcsMzBdLFstMzgsMTYsLTI2MiwyMF1dXSwiMjQvY2VwaGFsaWMvZnVuZGFsL29saWdvIjpbLTAuMDIsMSxbWy0xMywtMTYsLTM2MiwzMl0sWy0zOCwyMywtMjYyLDMwXSxbLTMzLDI0LC0yODIsMjBdLFsxMiwxOCwtMjg3LDIwXSxbLTM4LDQ5LC0yNDIsMThdLFsyMiwyNywtMjM3LDE4XV1dLCIyNC9jZXBoYWxpYy9sb3cvb2xpZ28iOlstMC4wMiwxLFtbLTEzLC0xOCwtMzYyLDM2XSxbLTM4LDM2LC0yMDIsMjhdLFstMjMsMzcsLTE4NywyNl0sWy0zLDM2LC0xODcsMjBdLFstMzgsNDcsLTI0NywxOF1dXSwiMjQvY2VwaGFsaWMvcHJldmlhL29saWdvIjpbLTAuMDIsMSxbWzEyLDEzLC0yODcsMzBdLFstMzgsMzYsLTIwMiwyOF0sWy0yMywzNywtMTg3LDI2XSxbLTMzLDI0LC0yODIsMjBdLFstMywzNiwtMTg3LDIwXSxbLTM4LDQ3LC0yNDcsMThdXV0sIjI0L2NlcGhhbGljL3Bvc3Rlcmlvci9wb2x5IjpbMC4yNCxudWxsXSwiMjQvY2VwaGFsaWMvYW50ZXJpb3IvcG9seSI6WzAuMzIsbnVsbF0sIjI0L2NlcGhhbGljL2Z1bmRhbC9wb2x5IjpbMC40LG51bGxdLCIyNC9jZXBoYWxpYy9sb3cvcG9seSI6WzAuNjQsbnVsbF0sIjI0L2NlcGhhbGljL3ByZXZpYS9wb2x5IjpbMC40OCxudWxsXSwiMjQvY2VwaGFsaWMvcG9zdGVyaW9yL25vcm1hbCI6WzAuMDgsNl0sIjI0L2NlcGhhbGljL2FudGVyaW9yL25vcm1hbCI6WzAuMDgsNl0sIjI0L2NlcGhhbGljL2Z1bmRhbC9ub3JtYWwiOlswLjA4LDZdLCIyNC9jZXBoYWxpYy9sb3cvbm9ybWFsIjpbMC4wOCwxNl0sIjI0L2NlcGhhbGljL3ByZXZpYS9ub3JtYWwiOlswLjA4LDE2XSwiMjQvYnJlZWNoL3Bvc3Rlcmlvci9vbGlnbyI6Wy0wLjAyLDEsW1stMTMsMCwtMzU3LDUyXSxbLTQzLDIwLC0zMTIsMzZdLFstMTMsLTMsLTM0MiwzMF0sWy0zOCw0MywtMjgyLDI2XSxbLTEzLDQ2LC0xNzcsMjRdLFstNDMsMTgsLTI5NywyMF0sWy0yOCw0LC0zNDIsMjBdLFstMjMsNTYsLTI1NywyMF0sWzIsNiwtMzQ3LDIwXSxbLTMzLDcsLTMyMiwxOF0sWy0xMywtMSwtMzI3LDE4XV1dLCIyNC9icmVlY2gvYW50ZXJpb3Ivb2xpZ28iOlstMC4wMiwxLFtbLTQzLDE4LC0zMDIsNDRdLFstMTMsLTksLTM2Miw0Ml0sWy0xMyw0MywtMTgyLDMwXSxbLTM4LDcsLTM0NywyMl0sWy0zOCwxNiwtMzQyLDIwXSxbLTQ4LDE5LC0zMjIsMThdLFstMzgsLTEsLTMxMiwxOF0sWy0yOCwtMSwtMzUyLDE4XV1dLCIyNC9icmVlY2gvZnVuZGFsL29saWdvIjpbLTAuMDIsMSxbWy0yOCwyNiwtMjU3LDQwXSxbLTEzLC0xMSwtMzU3LDM0XSxbLTM4LDI1LC0yODIsMzBdLFstNDMsNiwtMzA3LDIwXSxbMTIsMjUsLTI1MiwxOF1dXSwiMjQvYnJlZWNoL2xvdy9vbGlnbyI6Wy0wLjAyLDEsW1stMjgsMzAsLTI1NywzMl0sWy0xMywtNSwtMzU3LDI2XSxbLTEzLDM0LC0xODIsMjRdLFstMTMsLTI2LC0zNjIsMjBdXV0sIjI0L2JyZWVjaC9wcmV2aWEvb2xpZ28iOlstMC4wMiwxLFtbLTI4LDI2LC0yNTcsNDBdLFstMTMsMzQsLTE4MiwyNF0sWy0zOCwyOCwtMjc3LDIwXSxbLTQzLDExLC0zMDcsMThdLFstNDMsNywtMjg3LDE4XV1dLCIyNC9icmVlY2gvcG9zdGVyaW9yL25vcm1hbCI6WzAuMDgsMV0sIjI0L2JyZWVjaC9hbnRlcmlvci9ub3JtYWwiOlswLjA4LDZdLCIyNC9icmVlY2gvZnVuZGFsL25vcm1hbCI6WzAuMDgsMTFdLCIyNC9icmVlY2gvbG93L25vcm1hbCI6WzAuMDgsMzFdLCIyNC9icmVlY2gvcHJldmlhL25vcm1hbCI6WzAuMDgsMTFdLCIyNC9icmVlY2gvcG9zdGVyaW9yL3BvbHkiOlswLjMyLG51bGxdLCIyNC9icmVlY2gvYW50ZXJpb3IvcG9seSI6WzAuMzIsbnVsbF0sIjI0L2JyZWVjaC9mdW5kYWwvcG9seSI6WzAuNCxudWxsXSwiMjQvYnJlZWNoL2xvdy9wb2x5IjpbMC41NixudWxsXSwiMjQvYnJlZWNoL3ByZXZpYS9wb2x5IjpbMC40LG51bGxdLCIyMC9jZXBoYWxpYy9wb3N0ZXJpb3Ivb2xpZ28iOlstMC4wMiwxLFtbLTE0LDQzLC0yMjIsMjBdLFstMTQsLTE4LC0zNjIsMThdXV0sIjIwL2NlcGhhbGljL2FudGVyaW9yL29saWdvIjpbLTAuMDIsMSxbWy0xNCwzNSwtMjIyLDMyXSxbLTI5LDM0LC0yMjcsMThdLFstMTQsLTE4LC0zNjIsMThdXV0sIjIwL2NlcGhhbGljL2Z1bmRhbC9vbGlnbyI6Wy0wLjAyLDEsW1stMTQsLTEzLC0zNTcsMjZdXV0sIjIwL2NlcGhhbGljL2xvdy9vbGlnbyI6Wy0wLjAyLDEsW1stMTQsLTksLTM1NywzMF0sWy05LC0yMCwtMzYyLDIwXSxbLTI5LDMxLC0yMjcsMThdLFstMTQsMzEsLTIxNywxOF1dXSwiMjAvY2VwaGFsaWMvcHJldmlhL29saWdvIjpbLTAuMDIsMSxbWy0yOSwzMSwtMjI3LDE4XSxbLTE0LDMxLC0yMTcsMThdXV0sIjI0L3RyYW5zdmVyc2UvcG9zdGVyaW9yL3BvbHkiOlswLG51bGxdLCIyNC90cmFuc3ZlcnNlL2FudGVyaW9yL3BvbHkiOlswLjA4LG51bGxdLCIyNC90cmFuc3ZlcnNlL2Z1bmRhbC9wb2x5IjpbMC4yNCxudWxsXSwiMjQvdHJhbnN2ZXJzZS9sb3cvcG9seSI6WzAuNDgsbnVsbF0sIjI0L3RyYW5zdmVyc2UvcHJldmlhL3BvbHkiOlswLjMyLG51bGxdLCIyNC90cmFuc3ZlcnNlL3Bvc3Rlcmlvci9ub3JtYWwiOlswLjA4LDEsW1stMzMsMzksLTMwNyw3Nl0sWy0yOCw1NSwtMjUyLDc2XSxbLTE4LDM1LC0zMTcsNzZdLFsyLDM2LC0zMTcsNzRdLFstMzMsNTUsLTIzNyw2OF0sWzE3LDM3LC0zMTIsNjhdXV0sIjI0L3RyYW5zdmVyc2UvYW50ZXJpb3Ivbm9ybWFsIjpbMC4wOCwxLFtbMiwxNywtMzA3LDcyXSxbMTcsMjAsLTMxNyw3MF0sWy0yOCwxNSwtMzAyLDY4XV1dLCIyNC90cmFuc3ZlcnNlL2Z1bmRhbC9ub3JtYWwiOlswLjA4LDEsW1stMywyMSwtMzAyLDc4XSxbLTI4LDM0LC0yNDcsNzZdLFstMjgsMjEsLTI5Nyw3NF0sWzEyLDE5LC0zMDcsNzBdLFstMTMsMzIsLTIzNyw2OF1dXSwiMjQvdHJhbnN2ZXJzZS9sb3cvbm9ybWFsIjpbMC4wOCwxXSwiMjQvdHJhbnN2ZXJzZS9wcmV2aWEvbm9ybWFsIjpbMC4wOCwxLFtbLTI4LDM0LC0yNDcsNzZdLFstMTMsMzIsLTIzNyw2OF1dXSwiMjAvY2VwaGFsaWMvcG9zdGVyaW9yL3BvbHkiOlswLjQsbnVsbF0sIjIwL2NlcGhhbGljL2FudGVyaW9yL3BvbHkiOlswLjQ4LG51bGxdLCIyMC9jZXBoYWxpYy9mdW5kYWwvcG9seSI6WzAuNTYsbnVsbF0sIjIwL2NlcGhhbGljL2xvdy9wb2x5IjpbMC44LG51bGxdLCIyMC9jZXBoYWxpYy9wcmV2aWEvcG9seSI6WzAuNjQsbnVsbF0sIjIwL2NlcGhhbGljL3Bvc3Rlcmlvci9ub3JtYWwiOlswLjA4LDExXSwiMjAvY2VwaGFsaWMvYW50ZXJpb3Ivbm9ybWFsIjpbMC4wOCwxMV0sIjIwL2NlcGhhbGljL2Z1bmRhbC9ub3JtYWwiOlswLjA4LDZdLCIyMC9jZXBoYWxpYy9sb3cvbm9ybWFsIjpbMC4wOCwxNl0sIjIwL2NlcGhhbGljL3ByZXZpYS9ub3JtYWwiOlswLjA4LDE2XSwiMjAvYnJlZWNoL3Bvc3Rlcmlvci9vbGlnbyI6Wy0wLjAyLDEsW1stMTQsLTIsLTM1MiwzOF0sWy0zNCwxOCwtMzE3LDIyXSxbLTE0LC0xLC0zMzcsMjBdLFstMzQsMjgsLTMxMiwxOF1dXSwiMjAvYnJlZWNoL2FudGVyaW9yL29saWdvIjpbLTAuMDIsMSxbWy0xNCwtNSwtMzU3LDM2XSxbLTE0LDM1LC0yMTcsMjRdXV0sIjIwL2JyZWVjaC9mdW5kYWwvb2xpZ28iOlstMC4wMiwxLFtbLTE0LC03LC0zNTIsMjZdLFstMjksMTUsLTI4MiwxOF1dXSwiMjAvYnJlZWNoL2xvdy9vbGlnbyI6Wy0wLjAyLDMsW1stMTQsMjksLTIxNywyMl1dXSwiMjAvYnJlZWNoL3ByZXZpYS9vbGlnbyI6Wy0wLjAyLDMsW1stMzQsMTUsLTMxMiwzMF0sWy0xNCwyOSwtMjE3LDIyXSxbLTI5LDE0LC0yODIsMjBdXV0sIjIwL2JyZWVjaC9wb3N0ZXJpb3Ivbm9ybWFsIjpbMC4wOCw2XSwiMjAvYnJlZWNoL2FudGVyaW9yL25vcm1hbCI6WzAuMDgsNl0sIjIwL2JyZWVjaC9mdW5kYWwvbm9ybWFsIjpbMC4wOCw2XSwiMjAvYnJlZWNoL2xvdy9ub3JtYWwiOlswLjA4LDIxXSwiMjAvYnJlZWNoL3ByZXZpYS9ub3JtYWwiOlswLjA4LDE2XSwiMjAvYnJlZWNoL3Bvc3Rlcmlvci9wb2x5IjpbMC40LG51bGxdLCIyMC9icmVlY2gvYW50ZXJpb3IvcG9seSI6WzAuNDgsbnVsbF0sIjIwL2JyZWVjaC9mdW5kYWwvcG9seSI6WzAuNTYsbnVsbF0sIjIwL2JyZWVjaC9sb3cvcG9seSI6WzAuOCxudWxsXSwiMjAvYnJlZWNoL3ByZXZpYS9wb2x5IjpbMC42NCxudWxsXSwiMjAvdHJhbnN2ZXJzZS9wb3N0ZXJpb3IvcG9seSI6WzAuMTYsbnVsbF0sIjIwL3RyYW5zdmVyc2UvYW50ZXJpb3IvcG9seSI6WzAuMjQsbnVsbF0sIjIwL3RyYW5zdmVyc2UvZnVuZGFsL3BvbHkiOlswLjQsbnVsbF0sIjIwL3RyYW5zdmVyc2UvbG93L3BvbHkiOlswLjY0LG51bGxdLCIyMC90cmFuc3ZlcnNlL3ByZXZpYS9wb2x5IjpbMC41NixudWxsXSwiMjAvdHJhbnN2ZXJzZS9wb3N0ZXJpb3Ivbm9ybWFsIjpbMC4wOCwxLFtbLTE5LDI5LC0zMjIsNjRdLFsxLDMwLC0zMjIsNjJdLFstMjQsMzksLTMwMiw2MF1dXSwiMjAvdHJhbnN2ZXJzZS9hbnRlcmlvci9ub3JtYWwiOlswLjA4LDFdLCIyMC90cmFuc3ZlcnNlL2Z1bmRhbC9ub3JtYWwiOlswLjA4LDEsW1stMjQsMTcsLTMxMiw2Ml0sWy00LDE3LC0zMTIsNjJdLFstMjQsMjYsLTI2Nyw2MF1dXSwiMjAvdHJhbnN2ZXJzZS9sb3cvbm9ybWFsIjpbMC4wOCwxXSwiMjAvdHJhbnN2ZXJzZS9wcmV2aWEvbm9ybWFsIjpbMC4wOCwxLFtbLTI0LDI2LC0yNjcsNjBdXV0sIjE2L2NlcGhhbGljL3Bvc3Rlcmlvci9vbGlnbyI6Wy0wLjAyLDcsW1stMTUsLTEwLC0zNjcsMzhdLFstMzUsLTEsLTM0MiwyMF1dXSwiMTYvY2VwaGFsaWMvYW50ZXJpb3Ivb2xpZ28iOlstMC4wMiw3LFtbLTE1LC0xMCwtMzY3LDM4XSxbLTE1LDI3LC0yNzIsMjRdLFstMzUsLTEsLTM0MiwyMF1dXSwiMTYvY2VwaGFsaWMvZnVuZGFsL29saWdvIjpbLTAuMDIsNSxbWy0xMCwtMTcsLTM2NywyMF1dXSwiMTYvY2VwaGFsaWMvbG93L29saWdvIjpbLTAuMDIsNSxbWy0xMCwtMTgsLTM2NywyMl1dXSwiMTYvY2VwaGFsaWMvcHJldmlhL29saWdvIjpbLTAuMDIsNV0sIjE2L2NlcGhhbGljL3Bvc3Rlcmlvci9ub3JtYWwiOlswLjA4LDExXSwiMTYvY2VwaGFsaWMvYW50ZXJpb3Ivbm9ybWFsIjpbMC4wOCwxMV0sIjE2L2NlcGhhbGljL2Z1bmRhbC9ub3JtYWwiOlswLjA4LDIxXSwiMTYvY2VwaGFsaWMvbG93L25vcm1hbCI6WzAuMjQsbnVsbF0sIjE2L2NlcGhhbGljL3ByZXZpYS9ub3JtYWwiOlswLjA4LDIxXSwiMTYvY2VwaGFsaWMvcG9zdGVyaW9yL3BvbHkiOlswLjU2LG51bGxdLCIxNi9jZXBoYWxpYy9hbnRlcmlvci9wb2x5IjpbMC43MixudWxsXSwiMTYvY2VwaGFsaWMvZnVuZGFsL3BvbHkiOlswLjgsbnVsbF0sIjE2L2NlcGhhbGljL2xvdy9wb2x5IjpbMC45NixudWxsXSwiMTYvY2VwaGFsaWMvcHJldmlhL3BvbHkiOlswLjg4LG51bGxdLCIyOC90cmFuc3ZlcnNlL3Bvc3Rlcmlvci9ub3JtYWwiOlswLjA4LDEsW1stMjksNTMsLTI3Miw5NF0sWzEsNDUsLTI5Nyw5NF0sWy0yOSw0NiwtMjk3LDkyXSxbLTI5LDYzLC0yMzIsOTBdLFstMTQsNDMsLTMwNyw5MF0sWzYsNDEsLTMxMiw4Nl0sWzIxLDQ1LC0zMDIsODZdLFstMzksNjQsLTIxNyw4NF0sWy0xOSwzNCwtMzIyLDg0XSxbLTQ0LDQ1LC0zMDIsODJdLFsxLDMxLC0zMjcsODJdLFstMTksNjcsLTIxNyw3OF0sWy0zOSw0MCwtMzE3LDc2XSxbMjEsMzgsLTMyMiw3Nl1dXSwiMjgvdHJhbnN2ZXJzZS9hbnRlcmlvci9ub3JtYWwiOlswLjA4LDEsW1stMjksMjIsLTI3Nyw5Ml0sWzExLDIyLC0yOTcsOTJdLFsyMSwyOSwtMzE3LDkwXSxbLTM0LDIzLC0yOTIsODZdLFstNCwyMiwtMzAyLDg0XSxbMSwyNiwtMzIyLDg0XSxbMzYsMzAsLTMxMiw4NF0sWy0yOSwyOSwtMjMyLDc4XSxbLTY0LDMyLC0zMDIsNzZdLFstNDksMjksLTMwMiw3NF0sWy0xOSwyNSwtMzE3LDc0XSxbLTM5LDM0LC0yMTcsNzJdLFszNiwyOCwtMzI3LDcyXSxbMTYsMjMsLTMzMiw3MF1dXSwiMjgvdHJhbnN2ZXJzZS9mdW5kYWwvbm9ybWFsIjpbMC4wOCwxLFtbLTI5LDI4LC0yNzIsOTRdLFstMzQsNDAsLTIyNyw5MF0sWy0zNCwyNywtMjg3LDg4XSxbMTEsMjMsLTI5Nyw4OF0sWy0xOSwzOSwtMjE3LDg0XSxbLTksMjUsLTI5Nyw4NF0sWzMxLDIzLC0zMDIsODBdLFstNDQsNDAsLTIxMiw3OF0sWy00OSwyNywtMjk3LDc2XSxbLTI5LDI3LC0zMDIsNzZdLFs2LDIxLC0zMTIsNzZdLFsxMSwzNywtMjEyLDcyXSxbLTE0LDI0LC0zMTIsNzBdXV0sIjI4L3RyYW5zdmVyc2UvbG93L25vcm1hbCI6WzAuMDgsMSxbWy00NCw0MCwtMjEyLDc4XSxbLTM0LDQ4LC0yMjcsNzRdLFstMjQsMzgsLTIwNyw3NF0sWy0zOSwzMywtMjkyLDcyXSxbMTEsMzEsLTI5Nyw3Ml0sWy0yOSwzOCwtMjc3LDcwXSxbLTQsMzYsLTIwNyw3MF0sWzIxLDM2LC0yMTIsNzBdXV0sIjI4L3RyYW5zdmVyc2UvcHJldmlhL25vcm1hbCI6WzAuMDgsMSxbWy0zNCw0MCwtMjI3LDkwXSxbLTE5LDM5LC0yMTcsODRdLFstMjksMzQsLTI3Miw4Ml0sWy00NCw0MCwtMjEyLDc4XSxbMzEsMjgsLTI5Miw3OF0sWy0zNCwzMywtMjg3LDc2XSxbMSwzNywtMjEyLDc2XSxbNiwzMCwtMjk3LDc0XSxbLTU0LDMwLC0yOTcsNzBdLFsyMSwyNiwtMzA3LDcwXSxbMjEsMzYsLTIxMiw3MF0sWy0zNCwzMSwtMzAyLDY4XSxbLTI5LDM3LC0yMDIsNjhdXV0sIjE2L2JyZWVjaC9wb3N0ZXJpb3Ivb2xpZ28iOlstMC4wMiwxLFtbLTEwLC02LC0zNTcsMjZdXV0sIjE2L2JyZWVjaC9hbnRlcmlvci9vbGlnbyI6Wy0wLjAyLDNdLCIxNi9icmVlY2gvZnVuZGFsL29saWdvIjpbLTAuMDIsNSxbWzUsMTEsLTMyNywyMF1dXSwiMTYvYnJlZWNoL2xvdy9vbGlnbyI6Wy0wLjAyLDksW1stMTAsLTE0LC0zNjIsMzRdLFstMTUsMjQsLTI2NywxOF1dXSwiMTYvYnJlZWNoL3ByZXZpYS9vbGlnbyI6Wy0wLjAyLDVdLCIxNi9icmVlY2gvcG9zdGVyaW9yL25vcm1hbCI6WzAuMDgsMTFdLCIxNi9icmVlY2gvYW50ZXJpb3Ivbm9ybWFsIjpbMC4wOCwxMV0sIjE2L2JyZWVjaC9mdW5kYWwvbm9ybWFsIjpbMC4wOCwxMV0sIjE2L2JyZWVjaC9sb3cvbm9ybWFsIjpbMC4wOCwxMV0sIjE2L2JyZWVjaC9wcmV2aWEvbm9ybWFsIjpbMC4wOCwyMV0sIjE2L2JyZWVjaC9wb3N0ZXJpb3IvcG9seSI6WzAuNDgsbnVsbF0sIjE2L2JyZWVjaC9hbnRlcmlvci9wb2x5IjpbMC43MixudWxsXSwiMTYvYnJlZWNoL2Z1bmRhbC9wb2x5IjpbMC44LG51bGxdLCIxNi9icmVlY2gvbG93L3BvbHkiOlswLjk2LG51bGxdLCIxNi9icmVlY2gvcHJldmlhL3BvbHkiOlswLjk2LG51bGxdLCIxNi90cmFuc3ZlcnNlL3Bvc3Rlcmlvci9ub3JtYWwiOlswLjA4LDFdLCIxNi90cmFuc3ZlcnNlL2FudGVyaW9yL25vcm1hbCI6WzAuMDgsMV0sIjE2L3RyYW5zdmVyc2UvZnVuZGFsL25vcm1hbCI6WzAuMDgsMV0sIjE2L3RyYW5zdmVyc2UvbG93L25vcm1hbCI6WzAuMDgsNl0sIjE2L3RyYW5zdmVyc2UvcHJldmlhL25vcm1hbCI6WzAuMDgsMV0sIjE2L3RyYW5zdmVyc2UvcG9zdGVyaW9yL3BvbHkiOlswLjMyLG51bGxdLCIxNi90cmFuc3ZlcnNlL2FudGVyaW9yL3BvbHkiOlswLjU2LG51bGxdLCIxNi90cmFuc3ZlcnNlL2Z1bmRhbC9wb2x5IjpbMC41NixudWxsXSwiMTYvdHJhbnN2ZXJzZS9sb3cvcG9seSI6WzAuOCxudWxsXSwiMTYvdHJhbnN2ZXJzZS9wcmV2aWEvcG9seSI6WzAuOCxudWxsXX0=")); })(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
var Z$ = _d.Z$, V = Z$.V, A = Z$.Anatomy, _f = Z$.Body, _cd = Z$.Abdomen, Echo = Z$.Echo, MAT = A.MAT, SIDS = A.SIDS, SIDX = A.SIDX;
var X0 = _f.P.X0, PI = Math.PI;
 
var M = { FBONE: 45, PLAC: 46, FTIS: 47, FLUNG: 48, FLIV: 49, BRAIN: 50, ENDO: 51, DECID: 52, OVARY: 53, MEMB: 54, FIBR: 55, LACE: 56, CLOT: 57, CERV: 58, FMYO: 59, METAL: 60, SEROSA: 61, PARA: 62 };
function _g(k, base, _fB, _aT, _kT, _kK) {
MAT['OB_' + k] = M[k]; Echo.BASE[M[k]] = base; Echo.TEX[M[k]] = _fB; Echo.PB[M[k]] = _aT; Echo.PS[M[k]] = _kT; Echo.PG[M[k]] = _kK;
}
_g('FBONE', 0.92, 0.10, 0.85, 1.2, 0.4);  
_g('PLAC', 0.45, 0.22, 0.42, 0.3, 0.7);  
_g('FTIS', 0.40, 0.28, 0.36, 0.4, 0.8);
_g('FLUNG', 0.36, 0.20, 0.32, 0.2, 0.7);
_g('FLIV', 0.30, 0.20, 0.27, 0.2, 0.7);
_g('BRAIN', 0.15, 0.40, 0.13, 0.1, 0.8);
_g('ENDO', 0.70, 0.20, 0.62, 0.6, 0.6);
_g('DECID', 0.76, 0.18, 0.68, 0.8, 0.6);  
_g('OVARY', 0.27, 0.30, 0.25, 0.3, 0.8);
_g('MEMB', 0.75, 0.10, 0.60, 1.0, 0.4);
_g('FIBR', 0.19, 0.35, 0.16, 0.4, 0.9);
_g('LACE', 0.24, 0.50, 0.20, 0.2, 1.0);
_g('CLOT', 0.33, 0.45, 0.30, 0.2, 1.0);
_g('CERV', 0.37, 0.25, 0.33, 0.3, 0.7);
_g('FMYO', 0.48, 0.20, 0.45, 0.5, 0.6);
_g('SEROSA', 0.50, 0.20, 0.42, 0.7, 0.6);
_g('PARA', 0.42, 0.40, 0.37, 0.15, 0.9);  
_g('METAL', 1.0, 0.05, 1.0, 1.6, 0.3);
 
var S = {};
function _dE(id, name, label, min) {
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
].forEach(function (s) { _dE(s[0], s[1], s[2]); });
function code(m, s) { return m * 256 + S[s]; }
var FL = MAT.FLUID, GB = MAT.GBRIGHT, _lu = MAT.SOFT * 256 + SIDX.SOFT;
 
var Bio = {
 
gaBPD: function (mm) { var c = mm / 10; return 9.54 + 1.482 * c + 0.1676 * c * c; },
gaHC: function (mm) { var c = mm / 10; return 8.96 + 0.540 * c + 0.0003 * c * c * c; },
gaAC: function (mm) { var c = mm / 10; return 8.14 + 0.753 * c + 0.0036 * c * c; },
gaFL: function (mm) { var c = mm / 10; return 10.35 + 2.460 * c + 0.170 * c * c; },
 
gaCRL: function (mm) { return (8.052 * Math.sqrt(1.037 * mm) + 23.73) / 7; },
invert: function (f, ga) { var lo = 0, hi = 420, i, m; for (i = 0; i < 50; i++) { m = (lo + hi) / 2; if (f(m) < ga) lo = m; else hi = m; } return (lo + hi) / 2; },
fmt: function (w) { var d = Math.round(w * 7); return Math.floor(d / 7) + 'w' + (d % 7) + 'd'; }
};
 
function lin(t, x) { var i; if (x <= t[0][0]) return t[0][1]; for (i = 1; i < t.length; i++) if (x <= t[i][0]) { var a = t[i - 1], b = t[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return t[t.length - 1][1]; }
var _l0 = [[5.5, 3], [6, 3.6], [7, 4.4], [8, 5], [10, 5.8], [11, 5.4], [12, 4.6]];
 
var _jd = [[0, 47], [5, 50], [6, 54], [7, 59], [8, 66], [9, 74], [10, 83], [11, 93], [12, 103], [14, 122], [16, 132], [20, 190], [24, 224], [28, 256], [32, 282], [36, 300]];
var _je = [[0, 24], [5, 26], [6, 29], [7, 33], [8, 37], [9, 41], [10, 45], [11, 50], [12, 55], [14, 60], [16, 64], [20, 78], [24, 89], [28, 99], [32, 107], [36, 114]];
var _jc = [[0, 19], [5, 21], [6, 23], [7, 26], [8, 29], [9, 33], [10, 36], [11, 40], [12, 44], [14, 47], [16, 49], [20, 57], [24, 62], [28, 67], [32, 72], [36, 77]];
 
var _h = { stage: 't1', ga: 8, finding: 'normal', version: 'ante', bladder: 'full', lie: 'cephalic', placenta: 'posterior', fluid: 'normal', fhr: 'normal', free: 'none' };
var STAGES = {
np: { name: 'Not pregnant', ga: [0], findings: ['normal', 'retro', 'iud', 'fibroid', 'thick', 'cyst', 'hemcyst', 'torsion'] },
t1: { name: 'First trimester', ga: [5, 5.5, 6, 7, 8, 9, 10, 11, 12], findings: ['normal', 'sac', 'eplcrl', 'eplmsd', 'pul', 'ectopic', 'ruptured', 'interstitial', 'twins', 'sch', 'mole'] },
t2: { name: 'Second and third trimester', ga: [16, 20, 24, 28, 32, 36], findings: ['normal'] }
};
var FINDINGS = {
normal: 'Normal', retro: 'Retroverted uterus', iud: 'IUD', fibroid: 'Fibroid', thick: 'Thick endometrium', cyst: 'Simple ovarian cyst', hemcyst: 'Hemorrhagic cyst', torsion: 'Enlarged ovary (torsion pattern)',
sac: 'Empty sac (probable IUP)', eplcrl: 'Embryo without cardiac activity', eplmsd: 'Large empty sac', pul: 'Nothing seen (PUL)', ectopic: 'Tubal ectopic', ruptured: 'Ectopic with free fluid', interstitial: 'Interstitial ectopic', twins: 'Twins', sch: 'Subchorionic hematoma', mole: 'Molar pregnancy'
};
 
var U = null;  
var MD = {};  
var _cF = 0;  
function curve(_r, _ae, _aC, n) {  
var _w = [], i, t, len = [0];
for (i = 0; i <= 80; i++) { t = i / 80; _w.push([(1 - t) * (1 - t) * _r[0] + 2 * t * (1 - t) * _ae[0] + t * t * _aC[0], (1 - t) * (1 - t) * _r[1] + 2 * t * (1 - t) * _ae[1] + t * t * _aC[1]]); if (i) len.push(len[i - 1] + Math.hypot(_w[i][0] - _w[i - 1][0], _w[i][1] - _w[i - 1][1])); }
var L = len[80], out = [], k = 0;
for (i = 0; i <= n; i++) { var s = L * i / n; while (k < 79 && len[k + 1] < s) k++; var f = (s - len[k]) / ((len[k + 1] - len[k]) || 1); out.push([_w[k][0] + (_w[k + 1][0] - _w[k][0]) * f, _w[k][1] + (_w[k + 1][1] - _w[k][1]) * f]); }
return { p: out, L: L, n: n };
}
 
var Q = { s: 0, dn: 0, over: 0 };
function _hG(C, y, z) {
var p = C.p, n = C.n, best = 1e18, _l = 0, i, d, a, b;
for (i = 0; i <= n; i++) { a = y - p[i][0]; b = z - p[i][1]; d = a * a + b * b; if (d < best) { best = d; _l = i; } }
var i0 = _l === 0 ? 0 : _l === n ? n - 1 : null;
if (i0 == null) { a = p[_l - 1]; b = p[_l + 1]; i0 = (y - a[0]) * (y - a[0]) + (z - a[1]) * (z - a[1]) < (y - b[0]) * (y - b[0]) + (z - b[1]) * (z - b[1]) ? _l - 1 : _l; }
a = p[i0]; b = p[i0 + 1]; var _bD = b[0] - a[0], _bE = b[1] - a[1], _g5 = _bD * _bD + _bE * _bE, l = Math.sqrt(_g5), t = ((y - a[0]) * _bD + (z - a[1]) * _bE) / _g5;
Q.over = 0; if (_l === 0 && t < 0) Q.over = -t * l; if (_l === n && t > 1) Q.over = (t - 1) * l;
t = t < 0 ? 0 : t > 1 ? 1 : t;
Q.s = (i0 + t) / n; Q.dn = ((y - a[0]) * _bE - (z - a[1]) * _bD) / l;  
return Q;
}
function _aq(C, s) {  
var f = Math.max(0, Math.min(0.9999, s)) * C.n, i = Math.floor(f), a = C.p[i], b = C.p[i + 1], g = f - i, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
return { p: [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g], t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] };
}
 
function _cm(s, sm) { if (s <= 0 || s >= 1) return 0; var e = s < sm ? (sm - s) / sm : (s - sm) / (1 - sm); return Math.sqrt(1 - e * e); }
 
function _ef(s, _b, dn, inset) {
var L = U.C.L, t = (s * L - inset) / (L - 2 * inset), f = _cm(t, U.sm); if (f <= 0) return 9;
var w = (U.W - inset) * f, d = (U.D - inset) * f;
var q = Math.sqrt(_b * _b / (w * w) + dn * dn / (d * d));
return U.K ? q / _gK(t, Math.atan2(_b / w, dn / d)) : q;
}
var _bu = 28, _ao = 36;
function _gK(t, ang) {
var a = (ang / (2 * PI) + 1) % 1 * _ao, i = Math.max(0, Math.min(_bu - 0.001, t * _bu)), i0 = Math.floor(i), _ab = Math.floor(a) % _ao, _y = (_ab + 1) % _ao, _gp = i - i0, _dh = a - Math.floor(a), K = U.K;
var p = K[i0], q = K[i0 + 1]; return (p[_ab] * (1 - _dh) + p[_y] * _dh) * (1 - _gp) + (q[_ab] * (1 - _dh) + q[_y] * _dh) * _gp;
}
function _jb(_h1) {
U.K = null; if (!F || _h1 == null) return;
var i, j, k, R = [], base = [], x, s, L = U.C.L, w = U.wall;
for (i = 0; i <= _bu; i++) {
R.push([]); base.push([]); s = Math.max(0.012, Math.min(0.988, i / _bu)); var st = (w + s * (L - 2 * w)) / L, _a = _aq(U.C, st), f = _cm(s, U.sm);
for (j = 0; j < _ao; j++) {
var a = 2 * PI * j / _ao, _b = (U.W - w) * f * Math.sin(a), dn = (U.D - w) * f * Math.cos(a), h = Math.hypot(_b, dn), _cw = 0, add = 0;
for (k = h; k > 0; k -= 2.5) { x = k / h; if (_es(X0 + _b * x, _a.p[0] + _a.t[1] * dn * x, _a.p[1] - _a.t[0] * dn * x)) { _cw = k; break; } }
if (MD.pl) { var e2 = Math.pow(X0 + _b - MD.pl.c[0], 2) + Math.pow(_a.p[0] + _a.t[1] * dn - MD.pl.c[1], 2) + Math.pow(_a.p[1] - _a.t[0] * dn - MD.pl.c[2], 2); if (e2 < MD.pl.r2) add = MD.pl.th * Math.pow(1 - e2 / MD.pl.r2, 0.36); }
R[i].push(_cw + add); base[i].push(h);
}
}
for (k = 0; k < 2; k++) {  
var g = R.map(function (r) { return r.slice(); });
for (i = 0; i <= _bu; i++) for (j = 0; j < _ao; j++) { var m = 0; for (var u = -1; u <= 1; u++) for (var v = -2; v <= 2; v++) { var _2 = i + u; if (_2 < 0 || _2 > _bu) continue; m = Math.max(m, R[_2][(j + v + _ao) % _ao] - 3 * Math.abs(v) - 4 * Math.abs(u)); } g[i][j] = m; }
R = g;
}
var K = R.map(function (r, _A) { return r.map(function (q, _an) { return Math.min(1, Math.max(0.34, (q + _h1) / Math.max(1, base[_A][_an]))); }); });
for (k = 0; k < 3; k++) K = K.map(function (r, _A) { return r.map(function (q, _an) { var a0 = K[Math.max(0, _A - 1)][_an], _aj = K[Math.min(_bu, _A + 1)][_an]; return (2 * q + a0 + _aj + r[(_an + 1) % _ao] + r[(_an + _ao - 1) % _ao]) / 6; }); });
U.K = K;
}
function surfPt(s, ang, inset) {  
var L = U.C.L, st = (inset + s * (L - 2 * inset)) / L, _a = _aq(U.C, st), f = _cm(s, U.sm), w = (U.W - inset) * f, d = (U.D - inset) * f; if (U.K) { var _g4 = _gK(s, ang); w *= _g4; d *= _g4; }
var dn = d * Math.cos(ang), _b = w * Math.sin(ang);
return [X0 + _b, _a.p[0] + _a.t[1] * dn, _a.p[1] - _a.t[0] * dn];
}
 
function ell(c, ax, r) { return { c: c, a: ax, r: r, b: Math.max(r[0], r[1], r[2]) + 0.01 }; }
function _B(e, x, y, z) {
var _b = x - e.c[0], dy = y - e.c[1], _e = z - e.c[2]; if (_b * _b + dy * dy + _e * _e > e.b * e.b) return 9;
var a = e.a, p = (_b * a[0][0] + dy * a[0][1] + _e * a[0][2]) / e.r[0], q = (_b * a[1][0] + dy * a[1][1] + _e * a[1][2]) / e.r[1], s = (_b * a[2][0] + dy * a[2][1] + _e * a[2][2]) / e.r[2];
return Math.sqrt(p * p + q * q + s * s);
}
function _de(e, x, y, z, q) { var d = Math.hypot(x - e.c[0], y - e.c[1], z - e.c[2]); return q < 1e-3 ? e.b : d * (1 / q - 1); }  
var AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
function _af(r, x, y, z) {  
var px = x - r.a[0], _F = y - r.a[1], _u = z - r.a[2], t = (px * r.d[0] + _F * r.d[1] + _u * r.d[2]) / r.L2, u = t < 0 ? 0 : t > 1 ? 1 : t;
_aV = t; var _z = px - r.d[0] * u, _x = _F - r.d[1] * u, _D = _u - r.d[2] * u; return Math.sqrt(_z * _z + _x * _x + _D * _D);
}
var _aV = 0;
function _X(a, b) { var d = V.sub(b, a); return { a: a, d: d, L2: V.dot(d, d) || 1e-6, end: b }; }
function hash(i, j, k) { var h = (i * 374761393 + j * 668265263 + k * 1274126177) | 0; h = ((h ^ (h >>> 13)) * 1274126177) | 0; return ((h ^ (h >>> 16)) & 1023) / 1023; }
function _b8(x, y, z) { return Math.sin(0.19 * x + 1.3 * Math.sin(0.11 * z)) * 0.6 + Math.sin(0.23 * z + 0.16 * y) * 0.4; }
 
var BL = null;
var _gE = null, _hC = [[14, 16], [20, 21], [28, 28], [36, 34]];
var DVP_GOAL = { oligo: 14, normal: 50, poly: 100 };  
function growKey(c) { return [c.ga, c.lie, c.placenta, c.fluid].join('/'); }
function _ew(c) { return _gE || (Z$.GROWTH && Z$.GROWTH[growKey(c)]) || [0.1, null]; }
function _i0(c) {
var ga = c.stage === 'np' ? 0 : c.ga, retro = c.stage !== 't2' && (c.version === 'retro' || c.finding === 'retro');
var L = lin(_jd, ga), W = lin(_je, ga), D = lin(_jc, ga), f;
if (c.finding === 'pul' || c.finding === 'ectopic' || c.finding === 'ruptured' || c.finding === 'interstitial') { L = 52; W = 27; D = 21; }
if (c.finding === 'twins') { W *= 1.35; L *= 1.05; }
if (c.finding === 'mole') { L *= 1.25; W *= 1.2; D *= 1.2; }
U = { ga: ga, W: W, D: D, sm: 0.62, wall: ga >= 14 ? lin([[14, 9], [20, 7], [36, 5]], ga) : 0 };
var I, E, F, mid;
if (ga >= 14) {
var _aj = Bio.invert(Bio.gaBPD, ga), r0 = Math.max(Bio.invert(Bio.gaAC, ga) / (2 * PI), _aj / 2 + 2), pt = c.placenta === 'anterior' || c.placenta === 'posterior' ? lin(_hC, ga) : 4;
var _cv = _ew(c), g = _cv[0];
U.W = (r0 * 1.50 + U.wall + 3) * (1 + 0.8 * g); U.D = (r0 + pt / 2 + U.wall + 3) * (1 + g); if (c.lie === 'transverse') U.W = Math.max(U.W, (1.08 * _aj + 0.06 * _aj + 0.86 * _aj) + U.wall + 2);
U.sm = 0.52;
I = [-40, -374]; E = [-50, -407];
var _ca = -9 + U.D, top = I[1] + L * 0.95;
F = [_ca + 6, top]; mid = [_ca + 0.10 * U.D, I[1] + 0.32 * (top - I[1])];
U.C = curve(I, mid, F, 48);
} else {
var full = c.bladder === 'full', half = c.bladder === 'half';
I = retro ? [-34, -373] : [-38, -373]; E = retro ? [-46, -401] : [-47, -401];
var ang = retro ? -62 : full ? 17 : half ? 38 : 56;  
if (ga > 9 && !retro) ang = Math.min(ang, 56 - (ga - 9) * 9);
if (retro && ga > 8) ang = -62 + (ga - 8) * 12;
ang *= V.DEG; f = [Math.sin(ang), Math.cos(ang)];
F = [I[0] + f[0] * L, I[1] + f[1] * L];
mid = [I[0] + f[0] * L * 0.45 - (retro ? -1 : 1) * 3, I[1] + f[1] * L * 0.45 + 3];
U.C = curve(I, mid, F, 24);
}
U.I = [X0, I[0], I[1]]; U.E = [X0, E[0], E[1]]; U.F = [X0, F[0], F[1]]; U.retro = retro;
U.cv = _X([X0, E[0], E[1]], [X0, I[0] + (I[0] - E[0]) * 0.18, I[1] + (I[1] - E[1]) * 0.18]);
 
var y0 = 1e9, y1 = -1e9, z1 = -1e9; U.C.p.forEach(function (p) { y0 = Math.min(y0, p[0]); y1 = Math.max(y1, p[0]); z1 = Math.max(z1, p[1]); });
U.box = [y0 - U.D, y1 + U.D, z1 + 6]; U.top = z1;
}
 
function _iW(c) {
if (U.ga < 14) { _f.setBulge(null); return; }
_f.setBulge(null);
var h = [], z0 = -404, st = 4, n = 90, i, j, s;
for (i = 0; i < n; i++) h.push(0);
for (s = 0.02; s < 1; s += 0.02) { var p = surfPt(s, 0, 0); i = Math.round((p[2] - z0) / st); if (i >= 0 && i < n) h[i] = Math.max(h[i], p[1] + 25 - (_f.P.YC + _f.by(p[2]))); }
for (j = 0; j < 5; j++) for (i = 1; i < n - 1; i++) if (h[i] === 0) h[i] = Math.max(0, (h[i - 1] + h[i + 1]) / 2 - 1);
var g = h.slice(), k;
for (i = 0; i < n; i++) { var a = 0, w = 0; for (k = -8; k <= 8; k++) { j = i + k; if (j < 0 || j >= n) continue; var _iu = Math.exp(-k * k / 24); a += _iu * Math.max(0, h[j]); w += _iu; } g[i] = Math.max(a / w, h[i] > 0 ? h[i] - 2 : 0); }
for (j = 0; j < 2; j++) { h = g.slice(); for (i = 1; i < n - 1; i++) g[i] = (h[i - 1] + 2 * h[i] + h[i + 1]) / 4; }
_f.setBulge({ z0: z0, step: st, h: g });
}
function _lb(cx, s, off, msd, long) {  
var _a = _aq(U.C, s), T = [0, _a.t[0], _a.t[1]], N = [0, _a.t[1], -_a.t[0]], r = msd / 2;
var c = [X0 + cx, _a.p[0] + N[1] * off, _a.p[1] + N[2] * off], _do = long || 1.22;
return ell(c, [T, [1, 0, 0], N], [r * _do, r * 1.04, r * 3 / (1) - r * _do - r * 1.04]);  
}
 
function _ep(sac, crl, twist, act, ga) {
var T = sac.a[0], X = sac.a[1], N = sac.a[2], a = twist * V.DEG;
var d = V.norm(V.add(V.mul(T, Math.cos(a)), V.mul(X, Math.sin(a)))), w = V.cross(N, d);
var e = { crl: crl, d: d, n: N, w: w, act: act, big: ga >= 9 }, c = V.add(sac.c, V.mul(N, -Math.max(0, sac.r[2] - Math.max(2.2, crl * 0.24)) * 0.35));
e.c = c; var h = crl / 2;
if (!e.big) {
e.body = ell(c, [d, w, N], [h, Math.max(1.5, crl * 0.24), Math.max(1.4, crl * 0.23)]);
e.heart = ell(V.add(c, V.mul(d, crl * 0.06)), [d, w, N], [Math.max(1, crl * 0.11), Math.max(0.9, crl * 0.1), Math.max(0.9, crl * 0.1)]);
e.parts = [e.body];
} else {
var _bq = crl * 0.21, tr = crl * 0.165;
e.head = ell(V.add(c, V.mul(d, h - _bq * 1.08)), [d, w, N], [_bq * 1.08, _bq * 1.0, _bq * 0.92]);
e.body = ell(V.add(c, V.mul(d, -h + crl * 0.32)), [d, w, N], [crl * 0.32, tr, tr]);
e.heart = ell(V.add(c, V.add(V.mul(d, crl * 0.045), V.mul(w, crl * 0.03))), [d, w, N], [crl * 0.062, crl * 0.058, crl * 0.058]);
e.parts = [e.head, e.body];
e.limbs = [];
[[-0.02, 1], [-0.30, 1]].forEach(function (q) {
[1, -1].forEach(function (_k) {
var _r = V.add(c, V.add(V.mul(d, crl * q[0]), V.add(V.mul(w, crl * 0.10), V.mul(N, _k * crl * 0.09)))), _ae = V.add(_r, V.add(V.mul(w, crl * 0.17), V.add(V.mul(d, crl * 0.05), V.mul(N, _k * crl * 0.02))));
e.limbs.push({ r: _X(_r, _ae), t: crl * 0.035 });
});
});
}
if (ga >= 7 && ga < 12) e.amn = ell(V.add(c, V.mul(N, crl * 0.05)), [d, w, N], [Math.min(sac.r[0] * 0.92, h * 1.12 + 2.5), Math.min(sac.r[1] * 0.9, h * 0.75 + 2.5), Math.min(sac.r[2] * 0.93, h * 0.62 + 2)]);
return e;
}
function _iY(c) {
var ga = c.ga, F = c.finding, msd = Math.max(4, ga * 7 - 30), crl = ga >= 5.99 ? Bio.invert(Bio.gaCRL, ga) : 0, fhr = c.fhr;
MD.sacs = []; MD.emb = []; MD.yolks = []; MD.endo = null;
if (F === 'pul' || F === 'ectopic' || F === 'ruptured' || F === 'interstitial') { MD.endo = { half: 6.5, w: 12, fluid: F === 'ectopic' || F === 'ruptured' ? 2.0 : 0 }; }
if (F === 'interstitial') {
var _a = _aq(U.C, 0.80), R = 8 + (ga - 5) * 2.2, cx = -(U.W * 0.93), _bZ = ell([X0 + cx, _a.p[0], _a.p[1]], AX, [R, R * 0.9, R]);
_bZ.inter = true; MD.sacs.push(_bZ); MD.interR = R;
if (ga >= 6) { MD.emb.push(_ep(_bZ, Math.min(crl, R * 1.2), 20, fhr !== 'absent', Math.min(ga, 8))); }
MD.yolks.push(ell([_bZ.c[0] - R * 0.42, _bZ.c[1] + R * 0.3, _bZ.c[2] + R * 0.35], AX, [2.2, 2.2, 2.2]));
} else if (F === 'mole') {
var m = _aq(U.C, 0.58); MD.mole = { inset: 11 }; MD.moleC = [X0, m.p[0], m.p[1]];
} else if (F !== 'pul' && F !== 'ectopic' && F !== 'ruptured') {
if (F === 'eplmsd') msd = Math.max(27, msd);
if (F === 'sac') msd = Math.min(msd, 12);
var off = msd < 14 ? -3.2 : 0, _do = ga >= 11 ? 1.42 : ga >= 9 ? 1.30 : 1.22, list = F === 'twins' ? [-1, 1] : [0];
if (F === 'eplcrl' && crl < 8) crl = 8;
list.forEach(function (_k) {
var _hh = F === 'twins' ? msd * 0.86 : msd, sc = _lb(_k * (_hh * 0.52 + 3.2), F === 'twins' ? 0.62 : 0.64, off, _hh, _do); MD.sacs.push(sc);
if (F !== 'sac' && F !== 'eplmsd') {
if (crl > 0) MD.emb.push(_ep(sc, crl, _k ? _k * 12 : 32, !(F === 'eplcrl' || fhr === 'absent'), ga));
if (ga >= 5.5) {
var _dX = lin(_l0, ga) / 2, e = MD.emb[MD.emb.length - 1], _ca;
if (e) _ca = V.add(sc.c, V.add(V.mul(e.w, -(sc.r[1] - _dX - 2.5) * (ga < 7 ? 0.55 : 0.84)), V.mul(e.d, (ga < 7 ? 0.55 : 0.2) * sc.r[0] * (ga < 7 ? 0.5 : 1))));
else _ca = V.add(sc.c, V.mul(sc.a[0], sc.r[0] * 0.3));
if (ga < 11.5) MD.yolks.push(ell(_ca, AX, [_dX, _dX, _dX]));
}
}
});
if (F === 'sch') { var _n = MD.sacs[0]; MD.sch = ell(V.add(_n.c, V.add(V.mul(_n.a[0], -_n.r[0] * 0.62), V.mul(_n.a[2], _n.r[2] * 0.55))), _n.a, [_n.r[0] * 0.75, _n.r[1] * 0.8, _n.r[2] * 0.62]); }
}
if (F === 'ectopic' || F === 'ruptured') {
var ov = MD.ovR, _bw = [X0 - U.W - 11, ov.c[1] + 2, ov.c[2] + 21], big = F === 'ruptured';
MD.adm = big ? ell(_bw, V.frame([0.9, 0.2, -0.3], [0, 1, 0]), [21, 14, 15]) : ell(_bw, AX, [11.5, 10.5, 11]);
MD.adm.kind = big ? 'complex' : 'ring';
MD.adm.sac = ell(_bw, AX, big ? [6, 5, 5.5] : [7.2, 6.3, 6.8]);
if (!big) { MD.adm.y = ell([_bw[0] - 2.6, _bw[1] + 1.4, _bw[2] + 1.6], AX, [2.1, 2.1, 2.1]); if (ga >= 6) MD.adm.e = _ep(ell(_bw, AX, [6, 6, 6]), Math.min(crl, 8), 90, fhr !== 'absent', Math.min(ga, 8)); }
}
}
 
var F = null;
var _lI = [[0, 0.40], [0.07, 0.72], [0.18, 0.88], [0.34, 0.96], [0.52, 1.0], [0.68, 0.98], [0.82, 0.86], [0.92, 0.62], [0.97, 0.38], [1, 0.0]];  
function _iZ(c) {
F = null; if (c.stage !== 't2') return;
var ga = c.ga, bpd = Bio.invert(Bio.gaBPD, ga), hc = Bio.invert(Bio.gaHC, ga), ac = Bio.invert(Bio.gaAC, ga), fl = Bio.invert(Bio.gaFL, ga);
var sk = 1.2 + 0.022 * bpd, sL = (bpd + sk) / 2, sA = hc / PI - sL, sC = bpd * 0.54, r = ac / (2 * PI), TL = 1.72 * bpd;
var lie = c.lie, _c4, _cW;
if (lie === 'breech') { _c4 = [0.05, 0.06, 1]; _cW = [-1, 0, 0]; } else if (lie === 'transverse') { _c4 = [-1, 0, 0.06]; _cW = [0, 0, -1]; } else { _c4 = [0.05, -0.18, -1]; _cW = [-1, 0, 0]; }
var _a = V.norm(_c4), a = V.perp(_cW, _a), l = V.cross(a, _a);  
 
var whole = 2 * sC + 0.12 * bpd + TL, _c6;
var m = _aq(U.C, 0.52), _U = U.D - U.wall, _aT = c.placenta === 'posterior' ? MD.pl.th : 0, _hy = c.placenta === 'anterior' ? MD.pl.th : 0;
 
var _cO = Math.max(-0.2 * _U, Math.min(_U - _aT - Math.max(r, sL) - 4, _U * 0.55));
if (_hy && _U - _cO > 0) _cO = Math.max(_cO, Math.min(_U - r - 3, _hy * 0.4));
if (lie === 'transverse') { _c6 = [X0, m.p[0] - m.t[1] * _cO, m.p[1] + 4]; }
else _c6 = [X0, m.p[0] - m.t[1] * _cO, m.p[1] + 1];
var _lU = V.add(_c6, V.mul(_a, whole / 2)), Hc = V.sub(_lU, V.mul(_a, sC));
if (lie === 'cephalic') Hc[1] = Math.min(Hc[1], _aq(U.C, 0.20).p[0] + 10);  
var nk = V.sub(Hc, V.mul(_a, sC * 0.92 + 0.10 * bpd));  
var top = V.sub(V.add(_c6, V.mul(_a, whole / 2 - 2 * sC - 0.12 * bpd)), V.mul(a, 0.10 * r)); top[0] += 0.06 * r;
F = { ga: ga, bpd: bpd, hc: hc, ac: ac, fl: fl, sk: sk, sL: sL, sA: sA, sC: sC, r: r, TL: TL, C: _a, A: a, L: l, Hc: Hc, T0: top, nk: _X(Hc, top), lie: lie };
function at(t, av, _ac) { var p = V.add(top, V.mul(_a, -t * TL)); return V.add(p, V.add(V.mul(a, av * r), V.mul(l, _ac * r))); }
F.at = at; F.acT = 0.52; F.ac0 = at(0.52, 0, 0); F.hT = 0.30;
 
var h1 = V.norm(V.add(V.mul(a, 0.72), V.mul(l, 0.70))), h2 = V.cross(_a, h1); if (V.dot(h2, l) < 0) h2 = V.mul(h2, -1);
var _bq = 0.47 * r; F.H = { c: at(0.30, 0.10, 0.12), h1: h1, h2: h2, h3: _a, r: _bq, b: _bq * 1.3 };
F.stom = ell(at(0.52, 0.02, 0.46), [a, l, _a], [0.24 * r, 0.17 * r, 0.2 * r]);
F.uv = [_X(at(0.525, 0.50, 0), at(0.52, 0.10, -0.04)), _X(at(0.52, 0.10, -0.04), at(0.52, -0.05, -0.28))];
F.blad = ell(at(0.86, 0.22, 0), [a, l, _a], [0.2 * r, 0.19 * r, 0.22 * r]);
F.kid = [ell(at(0.67, -0.42, 0.36), [_a, l, a], [0.36 * r, 0.2 * r, 0.2 * r]), ell(at(0.67, -0.42, -0.36), [_a, l, a], [0.36 * r, 0.2 * r, 0.2 * r])];
 
F.bones = []; F.limbs = [];
var lr = 0.026 * fl + 0.8;
function limb(p, q, sid, th) { var k = _X(p, q); k.sid = sid; k.rad = sid === 'FEMUR' ? lr : lr * 0.85; F.bones.push(k); F.limbs.push({ r: _X(p, q), t: th }); return k; }
[1, -1].forEach(function (_k) {
var _gJ = at(0.88, 0.22, _k * 0.52), _bo = V.norm(V.add(V.mul(a, 0.80), V.add(V.mul(_a, 0.58), V.mul(l, _k * 0.05)))), _eM = V.add(_gJ, V.mul(_bo, fl));
var fem = limb(_gJ, _eM, 'FEMUR', 0.25 * r); if (_k < 0 === V.dot(l, [0, 1, 0]) < 0) F.fem = fem;  
var _5 = V.norm(V.add(V.mul(a, -0.25), V.add(V.mul(_a, -0.9), V.mul(l, -_k * 0.42)))), _d3 = V.add(_eM, V.mul(_5, fl * 0.86)); limb(V.add(_eM, V.mul(_5, 3)), _d3, 'FLONG', 0.17 * r);
F.limbs.push({ r: _X(_d3, V.add(_d3, V.mul(a, 0.42 * fl))), t: 0.11 * r });
var _h0 = at(0.10, 0.12, _k * 0.86), _c = V.add(_h0, V.mul(V.norm(V.add(V.mul(_a, -0.72), V.add(V.mul(a, 0.62), V.mul(l, _k * 0.18)))), fl * 0.92)); limb(_h0, _c, 'FLONG', 0.16 * r);
var _lN = V.sub(at(_k > 0 ? -0.05 : 0.10, _k > 0 ? 0.98 : 1.10, _k * 0.10), _c), _fG = V.add(_c, V.mul(V.norm(_lN), fl * 0.80)); limb(_c, _fG, 'FLONG', 0.13 * r);
F.limbs.push({ r: _X(_fG, V.add(_fG, V.mul(V.norm(V.add(V.mul(_a, 0.8), V.mul(l, -_k * 0.6))), 0.30 * r))), t: 0.15 * r });  
});
var lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
F.limbs.forEach(function (g) { [g.r.a, g.r.end].forEach(function (p) { for (var i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i] - g.t - 1); hi[i] = Math.max(hi[i], p[i] + g.t + 1); } }); });
F.lb = [lo, hi];
}
function _jS(H, x, y, z) {  
var _b = x - H.c[0], dy = y - H.c[1], _e = z - H.c[2]; if (_b * _b + dy * dy + _e * _e > H.b * H.b) return 0;
var p = (_b * H.h1[0] + dy * H.h1[1] + _e * H.h1[2]) / H.r, q = (_b * H.h2[0] + dy * H.h2[1] + _e * H.h2[2]) / H.r, s = (_b * H.h3[0] + dy * H.h3[1] + _e * H.h3[2]) / H.r;
var w = H.act === false ? 0 : 0.5 - 0.5 * Math.cos(2 * PI * _cF), v = 1 - 0.24 * w, at = 0.90 + 0.12 * w;  
var _a = p * p / (1.16 * 1.16) + q * q / (0.92 * 0.92) + s * s / 0.81; if (_a > (1 - 0.05 * w)) return 0;
function cv(_r, _aD, a, b, k) { var u = (p - _r) / (a * k), t = (q - _aD) / (b * k), y2 = s / (0.42 * k); return u * u + t * t + y2 * y2 < 1; }
if (cv(0.34, 0.33, 0.55, 0.26, v) || cv(0.28, -0.36, 0.50, 0.25, v) || cv(-0.55, 0.32, 0.33, 0.28, at) || cv(-0.55, -0.34, 0.33, 0.29, at)) return code(FL, 'FCHAM');
if (Math.abs(p + 0.19) < 0.045 && Math.abs(q) < 0.55 && Math.abs(s) < 0.4) return code(M.MEMB, 'FHRT');  
return code(M.FMYO, 'FHRT');
}
function _es(x, y, z) {
var f = F, g, i, q, d;
 
var _b = x - f.Hc[0], dy = y - f.Hc[1], _e = z - f.Hc[2], _f7 = _b * _b + dy * dy + _e * _e, _ap = f.sA + 6;
if (_f7 < _ap * _ap) {
var c = _b * f.C[0] + dy * f.C[1] + _e * f.C[2], a = _b * f.A[0] + dy * f.A[1] + _e * f.A[2], l = _b * f.L[0] + dy * f.L[1] + _e * f.L[2], b = f.bpd;
q = Math.sqrt(c * c / (f.sC * f.sC) + a * a / (f.sA * f.sA) + l * l / (f.sL * f.sL)); d = q < 1e-3 ? 99 : Math.sqrt(_f7) * (1 / q - 1);
if (q <= 1) {
if (d <= f.sk) return code(M.FBONE, 'FHEAD');
var an = a / f.sA, _aP = Math.abs(l) / b, _at = c / b;
if (_at > -0.16 && _at < 0.12 && an > 0.30 && an < 0.52 && _aP < 0.052) return _aP > 0.030 ? code(M.MEMB, 'FALX') : code(FL, 'CSP');
if (Math.abs(_at) < 0.15) {
var _ie = (an + 0.05) / 0.27, tl = (_aP - 0.105) / 0.092, tc = _at / 0.15;
if (_ie * _ie + tl * tl + tc * tc < 1) return code(M.FIBR, 'THAL');
if (Math.abs(an + 0.05) < 0.2 && _aP < 0.014) return code(FL, 'LVENT');
}
if (_at > -0.02 && _at < 0.26 && an < -0.22 && an > -0.66) { var _cU = _aP - (0.17 + 0.10 * (-an - 0.22)); if (Math.abs(_cU) < 0.045) return Math.abs(_cU) < 0.028 && an > -0.5 ? code(M.DECID, 'FBRAIN') : code(FL, 'LVENT'); }
if (_at < -0.16 && _at > -0.40) { var _bJ = (an + 0.52) / 0.26, cl = (_aP - 0.13) / 0.14, _fY = (_at + 0.27) / 0.11; if (_bJ * _bJ + cl * cl + _fY * _fY < 1) return code(M.FLIV, 'CEREB'); }
if (_aP * b < 0.7 && !(Math.abs(_at) < 0.15 && an > -0.30 && an < 0.30)) return code(M.MEMB, 'FALX');
return code(M.BRAIN, 'FBRAIN');
}
if (-d <= 1.6 + 0.02 * b && d <= 0) return code(M.FTIS, 'FBODY');  
var _gw = (a - 0.62 * f.sA) / (0.42 * f.sA), _gn = (c + 0.40 * b) / (0.30 * b), _gx = l / (0.34 * b); if (_gw * _gw + _gn * _gn + _gx * _gx < 1) return code(M.FTIS, 'FFACE');
}
 
_b = x - f.T0[0]; dy = y - f.T0[1]; _e = z - f.T0[2];
var t = -(_b * f.C[0] + dy * f.C[1] + _e * f.C[2]) / f.TL, r = f.r;
if (t > 0 && t < 1) {
var av = (_b * f.A[0] + dy * f.A[1] + _e * f.A[2]) / r, _ac = (_b * f.L[0] + dy * f.L[1] + _e * f.L[2]) / r, R = lin(_lI, t), _t = Math.sqrt(av * av + _ac * _ac);
if (_t <= R) {
var u = _t / R, th = Math.atan2(_ac, av), bz = t * f.TL, _hB = 0.085 * f.TL * 0.55;
if (u > 0.965) return code(M.MEMB, 'FBODY');
 
if (av < -0.4 && t < 0.965) {
var sv = -0.60 * R, _dv = ((bz / _hB) % 1 + 1) % 1, sr = 0.085;
if (_dv < 0.68 && ((av - sv) * (av - sv) + _ac * _ac < sr * sr || (av - sv + 0.20) * (av - sv + 0.20) + (Math.abs(_ac) - 0.15) * (Math.abs(_ac) - 0.15) < sr * sr * 0.8)) return code(M.FBONE, 'FSPINE');
if ((av - sv + 0.11) * (av - sv + 0.11) + _ac * _ac < 0.0049) return code(FL, 'FSPINE');  
}
if (t > 0.10 && t < 0.42) {
if (u > 0.80 && u < 0.88 && Math.abs(th) > 0.5 && Math.abs(th) < 2.75) { var rp = ((bz + 0.10 * r * Math.cos(th)) / (_hB * 1.25) % 1 + 1) % 1; if (rp < 0.42) return code(M.FBONE, 'FRIBS'); }
if (u < 0.80) { g = _jS(f.H, x, y, z); if (g) return g; return code(M.FLUNG, 'FLUNG'); }
return code(M.FTIS, 'FBODY');
}
if (t >= 0.42 && t < 0.80 && u < 0.90) {
if (t < 0.434) return code(M.FIBR, 'FBODY');  
if (_B(f.stom, x, y, z) <= 1) return code(FL, 'FSTOM');
for (i = 0; i < 2; i++) if (_af(f.uv[i], x, y, z) < 0.065 * r) return code(FL, 'FUV');
for (i = 0; i < 2; i++) if (_B(f.kid[i], x, y, z) <= 1) return code(M.FLIV, 'FKID');
if (t < 0.62 && av > -0.5 && _ac < 0.30 - (t - 0.42) * 1.2) return code(M.FLIV, 'FLIVER');
}
if (_B(f.blad, x, y, z) <= 1) return code(FL, 'FBLAD');
return code(M.FTIS, 'FBODY');
}
}
if (_af(f.nk, x, y, z) < 0.40 * r) return code(M.FTIS, 'FBODY');
var lb = f.lb;
if (x > lb[0][0] && x < lb[1][0] && y > lb[0][1] && y < lb[1][1] && z > lb[0][2] && z < lb[1][2]) {
for (i = 0; i < f.bones.length; i++) { d = _af(f.bones[i], x, y, z); if (d < f.bones[i].rad && _aV >= 0 && _aV <= 1) return code(M.FBONE, f.bones[i].sid); }
for (i = 0; i < f.limbs.length; i++) if (_af(f.limbs[i].r, x, y, z) < f.limbs[i].t * (1 - 0.25 * Math.max(0, Math.min(1, _aV)))) return code(M.FTIS, 'FLIMB');
}
return 0;
}
 
function _fU(c) {
MD.pl = null; if (U.ga < 14) return;
var ga = U.ga, rad = lin([[14, 42], [20, 60], [28, 78], [36, 92]], ga), th = lin(_hC, ga), s, ang = PI, i, os = surfPt(0.0, 0, U.wall);
os = innerOs();
if (c.placenta === 'anterior') { s = 0.62; ang = 0; } else if (c.placenta === 'fundal') { s = 0.97; ang = PI; } else if (c.placenta === 'previa') { s = 0.10; ang = PI; } else if (c.placenta === 'low') {
ang = PI; var lo = 0.05, hi = 0.8; for (i = 0; i < 30; i++) { s = (lo + hi) / 2; if (V.len(V.sub(surfPt(s, ang, U.wall), os)) < rad + 11) lo = s; else hi = s; }
} else { s = 0.64; ang = PI; }
if (c.placenta === 'anterior' || c.placenta === 'posterior') { for (i = 0; i < 40 && V.len(V.sub(surfPt(s, ang, U.wall), os)) < rad + 32; i++) s += 0.01; }
MD.pl = { c: surfPt(s, ang, U.wall), R: rad, th: th, s: s, ang: ang };
MD.pl.r2 = rad * rad;
}
function innerOs() { var _a = _aq(U.C, U.wall / U.C.L); return [X0, _a.p[0], _a.p[1]]; }
function _iX() {
MD.cord = null; if (!F || !MD.pl) return;
 
var _r = F.at(0.66, 0.97, 0.05), _bW = V.lerp(MD.pl.c, onU(0.5), 0.10), m = _aq(U.C, 0.55), pts = [], i, t, k = 34;
var fr = [X0 + 0, m.p[0] + m.t[1] * (U.D - U.wall) * 0.72, m.p[1]], _ae = V.add(_r, V.mul(F.A, 0.55 * F.r)), _aC = V.add(fr, [F.A[0] * U.W * 0.45, 0, 10]);
for (i = 0; i <= k; i++) {
t = i / k; var a = (1 - t) * (1 - t) * (1 - t), b = 3 * t * (1 - t) * (1 - t), c = 3 * t * t * (1 - t), d = t * t * t, w = Math.sin(PI * t) * (4 + 0.1 * F.bpd);
pts.push([a * _r[0] + b * _ae[0] + c * _aC[0] + d * _bW[0] + w * Math.sin(9 * t), a * _r[1] + b * _ae[1] + c * _aC[1] + d * _bW[1] + w * 0.4 * Math.cos(7 * t), a * _r[2] + b * _ae[2] + c * _aC[2] + d * _bW[2] + w * Math.cos(9 * t)]);
}
var segs = [], lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], rad = 2.6 + 0.09 * F.ga;
for (i = 0; i < k; i++) segs.push(_X(pts[i], pts[i + 1]));
pts.forEach(function (p) { for (var j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], p[j] - rad); hi[j] = Math.max(hi[j], p[j] + rad); } });
MD.cord = { s: segs, r: rad, lo: lo, hi: hi, x: [] };
 
(_ew(_h)[2] || []).forEach(function (q) {
var _fc = [], n = Math.max(8, Math.round(q[3] / 3)), _k = [], _A; for (_A = 0; _A <= n; _A++) _fc.push([q[0] + 8.5 * Math.cos(_A * 0.9), q[1] - q[3] / 2 + q[3] * _A / n, q[2] + 8.5 * Math.sin(_A * 0.9)]);
for (_A = 0; _A < n; _A++) _k.push(_X(_fc[_A], _fc[_A + 1])); MD.cord.x.push({ c: q, s: _k, b: 10 + rad, h: q[3] / 2 + rad });
});
}
function onU(s) { var _a = _aq(U.C, s); return [X0, _a.p[0], _a.p[1]]; }
 
function _iV(c) {
MD.ovR = MD.ovL = null; MD.cyst = MD.fib = MD.iud = MD.adm = MD.sch = MD.mole = null; MD.sacs = []; MD.emb = []; MD.yolks = []; MD.endo = null; MD.vess = [];
if (U.ga >= 14) return;
var off = Math.max(43, U.W + 19), T = c.finding === 'torsion', y = -40, z = -340;
MD.ovR = ell([X0 - off, y, z], V.frame([0.75, 0.15, 0.6], [0, 1, 0]), T ? [27, 21, 19] : [16, 10, 11]);
MD.ovL = ell([X0 + off, y - 1, z + 3], V.frame([-0.75, 0.1, 0.6], [0, 1, 0]), [16, 10, 11]);
[MD.ovR, MD.ovL].forEach(function (_a, k) {
_a.fol = []; var i, n = T && !k ? 16 : 7;
for (i = 0; i < n; i++) {  
var u = -1 + 2 * (i + 0.5) / n, _dv = i * 2.399 + k, s = Math.sqrt(1 - u * u), _t = T && !k ? 0.76 : 0.60, fr = T && !k ? 2.9 : 1.9 + 1.7 * hash(i, k, 5);
_a.fol.push({ p: V.add(_a.c, V.add(V.mul(_a.a[0], u * _a.r[0] * _t), V.add(V.mul(_a.a[1], s * Math.cos(_dv) * _a.r[1] * _t), V.mul(_a.a[2], s * Math.sin(_dv) * _a.r[2] * _t)))), r2: fr * fr });
}
_a.halo = ell(_a.c, _a.a, [_a.r[0] + 13, _a.r[1] + 13, _a.r[2] + 13]);
var _k = k ? 1 : -1;
MD.vess.push(_X([X0 + _k * (off - 8), -57, -296], [X0 + _k * (off + 14), -61, -385]));
});
if (c.stage === 't1' && c.finding !== 'cyst') { MD.ovL.cl = ell(V.add(MD.ovL.c, [3, 2, 2]), AX, [7.5, 6.5, 7]); }  
if (c.finding === 'cyst' || c.finding === 'hemcyst') { var r = c.finding === 'cyst' ? 24 : 21; MD.cyst = ell([X0 - off - 4, y + 9, z + 13], AX, [r, r * 0.86, r * 0.92]); MD.cyst.kind = c.finding; }
if (c.stage === 'np') {
MD.endo = { half: c.finding === 'thick' ? 9.5 : 4, w: 14, fluid: 0 };
if (c.finding === 'fibroid') { var p = surfPt(0.62, PI, 4); MD.fib = ell(p, AX, [17, 15, 16]); }
if (c.finding === 'iud') { var a = onU(0.30), b = onU(0.80); MD.iud = { stem: _X(a, b), arm: _X([b[0] - 14, b[1], b[2]], [b[0] + 14, b[1], b[2]]) }; }
}
}
 
var FREE = { none: { t: 0, mL: 0, name: 'None' }, small: { t: 6, mL: 0, name: 'Small, pelvis only' }, moderate: { t: 14, mL: 480, name: 'Moderate, reaches the liver tip' }, large: { t: 24, mL: 1100, name: "Large, fills Morison's pouch" } };
function setCase(c) {
if (c) for (var k in c) if (c[k] !== undefined) _h[k] = c[k];
var st = STAGES[_h.stage];
if (st.findings.indexOf(_h.finding) < 0) _h.finding = 'normal';
if (st.ga.indexOf(_h.ga) < 0) _h.ga = st.ga.reduce(function (a, b) { return Math.abs(b - _h.ga) < Math.abs(a - _h.ga) ? b : a; }, st.ga[0]);
if (_h.stage === 't2' && _h.lie === 'transverse' && (_h.fluid === 'oligo' || _h.ga > 28)) _h.lie = 'cephalic';  
if (_h.stage === 't2') { _h.free = 'none'; if (_h.bladder === 'full') _h.bladder = 'half'; }
_kX();
}
function _kX() {
var c = _h, fr = FREE[c.free] || FREE.none;
_dR = null;
_cd.setCase({ volume: fr.mL, source: 'pelvis', sex: 'f', bladder: c.bladder, position: 'supine' });
var _aB = _cd.organs(); _aB.UT.c = [0, 0, -9000];  
_aB.UT.avoid = [0, 0, 1]; _aB.RECT.r = 8.5;
BL = { c: _aB.BL.c.slice(), r: _aB.BL.r.slice(), w: _aB.BL.w };
if (c.stage === 't2') { BL.c = [X0, 20, -376]; BL.r = c.bladder === 'empty' ? [22, 10, 14] : [42, 22, 24]; }
_i0(c); _iV(c);
if (c.stage === 't1') _iY(c);
MD.free = fr.t;
_fU(c); _iZ(c);
if (F) { _jb(_ew(c)[1]); if (U.K) _fU(c); }
_iX(); _iW(c);
if (F) F.H.act = c.fhr !== 'absent';
}
var _jz = [[5.5, 100], [6, 115], [7, 135], [8, 155], [9, 172], [10, 170], [11, 164], [12, 160], [14, 152], [20, 144], [28, 140], [36, 134]];
function rate(c) {  
c = c || _h; if (c.stage === 'np') return null;
if (c.stage === 't1' && !(MD.emb.length || (MD.adm && MD.adm.e))) return null;
if (c.fhr === 'absent' || c.finding === 'eplcrl') return 0;
if (c.fhr === 'brady') return c.stage === 't2' ? 84 : c.ga < 7 ? 82 : 96;
if (c.fhr === 'tachy') return 188;
return Math.round(lin(_jz, c.ga));
}
 
function _jv(e, x, y, z) {
var i, q; if (V.dot(V.sub([x, y, z], e.c), V.sub([x, y, z], e.c)) > e.crl * e.crl * 0.5 + 12) return 0;
var w = e.act ? 1 - 0.38 * (0.5 - 0.5 * Math.cos(2 * PI * _cF)) : 1;
q = _B(e.heart, x, y, z); if (q <= w) return code(FL, 'EHRT');
for (i = 0; i < e.parts.length; i++) {
q = _B(e.parts[i], x, y, z); if (q > 1) continue;
if (e.big && i === 0) { if (q > 0.86) return code(M.FBONE, 'EMB_W'); if (q < 0.7 && Math.abs(V.dot(V.sub([x, y, z], e.head.c), e.w)) > 0.05 * e.crl) return code(M.BRAIN, 'EMB_W'); return code(M.FTIS, 'EMB_W'); }
if (e.big && q < 0.9) { var p = V.sub([x, y, z], e.c), _bb = V.dot(p, e.w) + 0.11 * e.crl; if (Math.abs(_bb) < 0.016 * e.crl && Math.abs(V.dot(p, e.n)) < 0.02 * e.crl) return code(M.FBONE, 'EMB_W'); }
return code(M.FMYO, 'EMB');
}
if (e.limbs) for (i = 0; i < e.limbs.length; i++) if (_af(e.limbs[i].r, x, y, z) < e.limbs[i].t) return code(M.FMYO, 'EMB_W');
return 0;
}
function _hT(sc, i, x, y, z) {  
var q = _B(sc, x, y, z), j, g, rim = sc.inter ? 3.5 : _h.ga >= 9 ? 4 : 2.8;
if (q <= 1) {
for (j = 0; j < MD.yolks.length; j++) { var _ix = _B(MD.yolks[j], x, y, z); if (_ix <= 1) return (1 - _ix) * MD.yolks[j].r[0] < 0.75 ? code(M.MEMB, 'YOLK_W') : code(FL, 'YOLK'); }
for (j = 0; j < MD.emb.length; j++) {
g = _jv(MD.emb[j], x, y, z); if (g) return g;
var _d2 = MD.emb[j].amn; if (_d2) { var _fL = _B(_d2, x, y, z); if (_fL <= 1 && _de(_d2, x, y, z, _fL) < 0.8) return code(M.MEMB, 'AMN'); }
}
return code(FL, 'GSAC');
}
if (q < 9 && -_de(sc, x, y, z, q) <= rim) return code(M.DECID, 'GSAC_W');
var _b = x - sc.c[0], dy = y - sc.c[1], _e = z - sc.c[2], _cf = sc.b + rim; if (_b * _b + dy * dy + _e * _e > _cf * _cf) return 0;
var e2 = sc._o || (sc._o = ell(sc.c, sc.a, [sc.r[0] + rim, sc.r[1] + rim, sc.r[2] + rim])); if (_B(e2, x, y, z) <= 1) return code(M.DECID, 'GSAC_W');
return 0;
}
function _kt(x, y, z) {  
var k = 7, i = Math.floor(x / k), j = Math.floor(y / k), l = Math.floor(z / k), h = hash(i, j, l), r = 1 + 2.3 * h;
var a = x - (i + 0.5) * k - (hash(j, l, i) - 0.5) * 2, b = y - (j + 0.5) * k, c = z - (l + 0.5) * k - (hash(l, i, j) - 0.5) * 2;
return a * a + b * b + c * c < r * r ? code(FL, 'MOLE') : code(M.DECID, 'MOLE_S');
}
function _ig(x, y, z) {
var _b = x - X0, u = U, q, i, g;
if (z > u.box[2] || y < u.box[0] || y > u.box[1]) return 0;
if (MD.fib) { q = _B(MD.fib, x, y, z); if (q <= 1) return _de(MD.fib, x, y, z, q) < 1 ? code(M.DECID, 'FIB_W') : code(M.FIBR, 'FIB'); }
if (MD.sacs.length && MD.sacs[0].inter) { g = _hT(MD.sacs[0], 0, x, y, z); if (g) return g; }
_hG(u.C, y, z); var s = Q.s, dn = Q.dn;
if (Q.over === 0) {
q = _ef(s, _b, dn, 0);
if (q <= 1) {
var _bL = (1 - q) * Math.hypot(_b, dn) / Math.max(q, 0.02);
if (u.wall) {  
var _dC = _ef(s, _b, dn, u.wall);
if (_dC > 1 && F && _dC < 2.2) { g = _es(x, y, z); if (g) return g; }  
if (_dC > 1) return _bL < 1 ? code(M.SEROSA, 'UTERUS_W') : code(MAT.UTERUS, 'UTERUS');
if (F) { g = _es(x, y, z); if (g) return g; }
var pl = MD.pl;
if (pl) {
var L = u.C.L, st = (s * L - u.wall) / (L - 2 * u.wall), f = _cm(st, u.sm), k = 1 / Math.max(_dC, 0.02), _a = _aq(u.C, s);
var _Y = _a.p[0] + _a.t[1] * dn * k, _7 = _a.p[1] - _a.t[0] * dn * k, _6 = X0 + _b * k;  
var e2 = (_6 - pl.c[0]) * (_6 - pl.c[0]) + (_Y - pl.c[1]) * (_Y - pl.c[1]) + (_7 - pl.c[2]) * (_7 - pl.c[2]);
if (e2 < pl.r2) { var th = pl.th * Math.pow(1 - e2 / pl.r2, 0.36) * (1 + 0.05 * _b8(x, y, z)), _en = Math.hypot(_6 - x, _Y - y, _7 - z); if (_en < th) return _en < 1.8 ? code(M.FIBR, 'UTERUS') : th - _en < 1.1 ? code(M.MEMB, 'PLAC_S') : code(M.PLAC, 'PLAC'); }
}
var _G = MD.cord;
if (_G && x > _G.lo[0] && x < _G.hi[0] && y > _G.lo[1] && y < _G.hi[1] && z > _G.lo[2] && z < _G.hi[2]) {
var _Z = 1e9; for (i = 0; i < _G.s.length; i++) { var d = _af(_G.s[i], x, y, z); if (d < _Z) _Z = d; }
if (_Z < _G.r) return _Z < _G.r * 0.55 ? code(FL, 'CORD') : code(M.FTIS, 'CORD_S');
}
if (_G) for (i = 0; i < _G.x.length; i++) {
var cx = _G.x[i]; if (Math.abs(x - cx.c[0]) > cx.b || Math.abs(z - cx.c[2]) > cx.b || Math.abs(y - cx.c[1]) > cx.h) continue;
var _bi = 1e9; for (var j = 0; j < cx.s.length; j++) { var _f8 = _af(cx.s[j], x, y, z); if (_f8 < _bi) _bi = _f8; }
if (_bi < _G.r) return _bi < _G.r * 0.55 ? code(FL, 'CORD') : code(M.FTIS, 'CORD_S');
}
return code(FL, 'AMNI');
}
if (MD.mole && _ef(s, _b, dn, MD.mole.inset) <= 1) return _kt(x, y, z);
if (!(MD.sacs.length && MD.sacs[0].inter)) for (i = 0; i < MD.sacs.length; i++) { g = _hT(MD.sacs[i], i, x, y, z); if (g) return g; }
if (MD.sch) { q = _B(MD.sch, x, y, z); if (q <= 1) return code(M.LACE, 'SCH'); }
if (MD.iud) { if (_af(MD.iud.stem, x, y, z) < 1.3 || _af(MD.iud.arm, x, y, z) < 1.2) return code(M.METAL, 'IUD'); }
var en = MD.endo;
if (en) {
if (s > 0.06 && s < 0.88) { var _cp = (s - 0.06) / 0.82, _fF = en.w * (0.30 + 0.9 * _cp) * Math.min(1, (1 - _cp) * 9), _ex = en.half * Math.min(1, Math.sin(PI * Math.pow(_cp, 0.7)) * 1.6), _dd = Math.abs(dn);
if (en.fluid && _dd < en.fluid * (_cp > 0.25 ? 1 : 0) && Math.abs(_b) < _fF * 0.8 && _cp < 0.93) return code(FL, 'CAVF');
if (_ex > 0.4 && (_b * _b) / (_fF * _fF) + (_dd * _dd) / (_ex * _ex) < 1) return _dd < 0.5 ? code(M.MEMB, 'ENDO') : code(M.ENDO, 'ENDO'); }
} else if (s < 0.5 && Math.abs(dn) < 1.4 && Math.abs(_b) < 6 && MD.sacs.length) return code(M.ENDO, 'ENDO');
return _bL < 1 ? code(M.SEROSA, 'UTERUS_W') : code(MAT.UTERUS, 'UTERUS');
}
}
return 0;
}
function _i7(x, y, z) {
if (z > -355 || Math.abs(x - X0) > 18) return 0;
var d = _af(U.cv, x, y, z), t = _aV, R = 12.5 + (U.ga >= 14 ? 2 : 0);
if (t < 0) { var _a = (-t) * Math.sqrt(U.cv.L2); if (_a > 3) return _in(x, y, z); }
if (t > 1 && (t - 1) * Math.sqrt(U.cv.L2) > 7) return 0;
if (d < R) return d < 1.1 ? code(M.ENDO, 'CERVIX_S') : d < 3 ? code(M.FIBR, 'CERVIX_S') : code(M.CERV, 'CERVIX');
return _in(x, y, z);
}
function _in(x, y, z) {  
if (z > U.E[2] + 2 || Math.abs(x - X0) > 17) return 0;
var _l2 = U.E[1] + (U.E[2] - z) * 0.12, d = Math.abs(y - _l2);
return d < 0.9 ? code(M.MEMB, 'VAGINA') : d < 5.5 ? code(M.FIBR, 'VAGINA') : 0;
}
function _hv(_a, x, y, z, sid, _cM) {
var q = _B(_a, x, y, z), i; if (q > 1) return 0;
if (_a.cl) { var c = _B(_a.cl, x, y, z); if (c <= 1) return c > 0.66 ? code(M.CERV, _cM) : code(FL, _cM); }
for (i = 0; i < _a.fol.length; i++) { var f = _a.fol[i], _b = x - f.p[0], dy = y - f.p[1], _e = z - f.p[2]; if (_b * _b + dy * dy + _e * _e < f.r2) return code(FL, _cM); }
return code(M.OVARY, sid);
}
function _iA(m, x, y, z) {
var q = _B(m, x, y, z); if (q > 1) return 0;
if (m.kind === 'complex') { var _n = _B(m.sac, x, y, z); if (_n <= 1) return code(FL, 'ADM'); if (_n < 9 && _n < 1.5) return code(M.DECID, 'ADM_W'); return _b8(x * 1.7, y * 1.9, z * 1.8) > 0.35 ? code(M.CLOT, 'ADM') : code(M.CERV, 'ADM'); }
if (_B(m.sac, x, y, z) <= 1) {
if (m.y) { var y0 = _B(m.y, x, y, z); if (y0 <= 1) return y0 > 0.66 ? code(M.MEMB, 'ADY_W') : code(FL, 'ADY'); }
if (m.e) { var e = m.e, w = e.act ? 1 - 0.38 * (0.5 - 0.5 * Math.cos(2 * PI * _cF)) : 1; if (_B(e.heart, x, y, z) <= w) return code(FL, 'EHRT'); if (_B(e.body, x, y, z) <= 1) return code(M.FMYO, 'ADE'); }
return code(FL, 'ADM');
}
return code(M.DECID, 'ADM_W');
}
function _iO(x, y, z) {
var a = (x - BL.c[0]) / BL.r[0], b = (y - BL.c[1]) / BL.r[1], c = (z - BL.c[2]) / BL.r[2], q = Math.sqrt(a * a + b * b + c * c); if (q > 1) return 0;
var d = Math.hypot(x - BL.c[0], y - BL.c[1], z - BL.c[2]) * (1 / Math.max(q, 0.01) - 1); return d < BL.w ? code(GB, 'BLADDER_W') : code(FL, 'BLADDER');
}
_dE('BLADDER', 'Bladder', 0); _dE('BLADDER_W'); _dE('FF_PEL', 'Free fluid', 0);
function _jF(x, y, z) {  
var t = MD.free, u = U; if (!t || z > u.top + t * 0.8 || z < -402 || Math.abs(x - X0) > u.W + t + 14) return 0;
_hG(u.C, y, z); var s = Q.s, _b = x - X0, dn = Q.dn, f = Math.max(0.45, _cm(Math.min(0.97, Math.max(0.03, s)), u.sm)), w = u.W * f, d = u.D * f, h = Math.hypot(_b, dn) || 1;
var q = Math.sqrt(_b * _b / (w * w) + dn * dn / (d * d)), out = q <= 1 ? 0 : h * (1 - 1 / q); out = Math.hypot(out, Q.over);
if (z < u.I[2] + 6) { var _G = _af(u.cv, x, y, z) - 12.5; if (_G < out || Q.over > 0) out = Math.max(0, _G); }
var back = u.retro ? 1 : -dn / h, k = back <= -0.15 ? 0 : back >= 0.5 ? 1 : (back + 0.15) / 0.65;
k = k * k * (3 - 2 * k); if (z < -385) k *= Math.max(0, (z + 402) / 17);
var lim = t * k * (1 + 0.12 * _b8(x, y, z)); return out < lim ? 1 : 0;
}
function classify(x, y, z) {
var g, i, d;
if (z > -60 || !U) return _cd.classify(x, y, z);
if (z < -60) {
g = _ig(x, y, z); if (g) return g;
g = _i7(x, y, z); if (g) return g;
if (z < -270) {
if (MD.adm) { g = _iA(MD.adm, x, y, z); if (g) return g; }
if (MD.cyst) { d = _B(MD.cyst, x, y, z); if (d <= 1) { if (_de(MD.cyst, x, y, z, d) < 1.2) return code(M.MEMB, 'CYST_W'); if (MD.cyst.kind === 'cyst') return code(FL, 'CYST'); var _bT = Math.sin(0.55 * x + 1.8 * Math.sin(0.33 * z)) + Math.sin(0.6 * z + 1.7 * Math.sin(0.35 * y + 0.2 * x)); return Math.abs(_bT) < 0.16 ? code(M.MEMB, 'CYST_W') : code(M.LACE, 'CYST'); } }
if (MD.ovR) { g = _hv(MD.ovR, x, y, z, 'OVR', 'OVR_S') || _hv(MD.ovL, x, y, z, 'OVL', 'OVL_S'); if (g) return g; }
g = _iO(x, y, z); if (g) return g;
if (MD.free && _jF(x, y, z)) {
g = _cd.classify(x, y, z); i = SIDS[g & 255];
if (i && (i.indexOf('RECTUM') === 0 || i.indexOf('BOWEL') === 0)) return g;
return MD.free > 12 && _b8(x * 0.9 + 4, y * 0.8, z * 0.9) > 0.62 && y < U.I[1] - 8 ? code(M.CLOT, 'CLOTP') : code(FL, 'FF_PEL');
}
for (i = 0; i < MD.vess.length; i++) if (_af(MD.vess[i], x, y, z) < 4.2) return code(FL, 'ILIAC');
if (MD.ovR && (_B(MD.ovR.halo, x, y, z) <= 1 || _B(MD.ovL.halo, x, y, z) <= 1)) return code(M.PARA, 'ADN');
}
 
if (U.ga >= 14 && z < U.top + 12 && y > -30 && Math.abs(x - X0) < U.W + 22) return _lu;
}
return _cd.classify(x, y, z);
}
_f.setAbdomen(classify);
 
var _dR = null;
function dvp(st) {  
var best = { mm: 0 }, x, z, y, step = st || 5, _M = {}, z0 = -372, z1 = U.top;
function runs(x, z) {
var out = [], a = null; for (y = U.box[0]; y <= U.box[1] + 2; y += 2) { var f = (_ig(x, y, z) & 255) === S.AMNI; if (f && a == null) a = y; if (!f && a != null) { out.push([a, y]); a = null; } } return out;
}
for (x = X0 - U.W; x <= X0 + U.W; x += step) for (z = z0; z <= z1; z += step) _M[Math.round((x - X0) / step) + ',' + Math.round((z - z0) / step)] = { x: x, z: z, r: runs(x, z) };
function ov(a, b) { var m = null; a.forEach(function (p) { b.forEach(function (q) { var lo = Math.max(p[0], q[0]), hi = Math.min(p[1], q[1]); if (hi - lo > (m ? m[1] - m[0] : 0)) m = [lo, hi]; }); }); return m ? [m] : []; }
Object.keys(_M).forEach(function (k) {
var p = k.split(',').map(Number), c = _M[k];
[[1, 0], [0, 1]].forEach(function (d) { var a = _M[(p[0] - d[0]) + ',' + (p[1] - d[1])], b = _M[(p[0] + d[0]) + ',' + (p[1] + d[1])]; if (!a || !b) return; var m = ov(ov(a.r, c.r), b.r)[0]; if (m && m[1] - m[0] > best.mm) best = { mm: m[1] - m[0], x: c.x, z: c.z, y0: m[0], y1: m[1], along: d[0] ? 'x' : 'z' }; });
});
return best;
}
function _kE() {  
if (!MD.pl) return null; var best = 1e9;
[PI, 0, PI / 2, -PI / 2].forEach(function (ang) { var d = 0, p = innerOs(), s; for (s = 0; s < 0.9; s += 0.004) { var q = surfPt(s, ang, U.wall + 0.05); d += V.len(V.sub(q, p)); p = q; if (V.len(V.sub(q, MD.pl.c)) < MD.pl.R * 0.985) { best = Math.min(best, d); break; } } });
return best;
}
function truth() {
if (_dR) return _dR;
var c = _h, t = { ga: c.stage === 'np' ? null : c.ga, fhr: rate(c) };
if (F) { t.bpd = F.bpd; t.hc = F.hc; t.ac = F.ac; t.fl = F.fl; t.os = _kE(); t.dvp = dvp(); t.lie = c.lie; }
if (MD.emb.length) t.crl = MD.emb[0].crl;
if (MD.sacs.length) { var r = MD.sacs[0].r; t.msd = 2 * (r[0] + r[1] + r[2]) / 3; }
if (MD.endo) t.endo = MD.endo.half * 2;
t.free = c.free;
return (_dR = t);
}
Z$.Ob = { M: M, S: S, Bio: Bio, STAGES: STAGES, FINDINGS: FINDINGS, FREE: FREE, setCase: setCase, getCase: function () { return JSON.parse(JSON.stringify(_h)); },
classify: classify, truth: truth, rate: rate, uterus: function () { return U; }, model: function () { return MD; }, fetus: function () { return F; }, bladder: function () { return BL; },
surfPt: surfPt, onU: onU, innerOs: innerOs, growKey: growKey, DVP_GOAL: DVP_GOAL, dvp: dvp, setGrow: function (g) { _gE = g; }, setPhase: function (p) { _cF = p; }, phase: function () { return _cF; }, lin: lin, LMIN: LMIN };
setCase();
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
var Z$ = _d.Z$, V = Z$.V, A = Z$.Anatomy, Ob = Z$.Ob, TTE = Z$.TTE, Echo = Z$.Echo;
var UP = [0, 0, 1], _aV = [-1, 0, 0], _jG = [0, 1, 0], X0 = -12;
var TOL = { pass: { plane: 25, anchor: 14 }, two: { plane: 12, anchor: 6 }, three: { plane: 6, anchor: 3 } };
function early(c) { return c.stage !== 't2'; }
function _bv(c) { return c.stage === 't2'; }
function _gZ() { var m = Ob.model(); return m.sacs.length > 0 && !m.sacs[0].inter; }
function _l4(s) { var U = Ob.uterus(), a = Ob.onU(s - 0.04), b = Ob.onU(s + 0.04); return V.norm(V.sub(b, a)); }
function _eu() { var f = Ob.fetus(); return { plane: [18, 10, 6], anchor: [Math.min(9, 0.12 * f.bpd), Math.min(5, 0.07 * f.bpd), 2.5] }; }
function _bS(k) { return function (c) { return Math.round((Ob.lin([[16, 130], [20, 140], [28, 160], [36, 180]], c.ga) + (k || 0)) / 10) * 10; }; }
 
function _fZ(d) { var r = Ob.uterus().cv; return V.add(Ob.innerOs(), V.mul(V.norm(r.d), -d)); }
 
function hidden(pose, q) { var r = V.sub(q, pose.apex), l = V.len(r), t; r = V.mul(r, 1 / l); for (t = pose.R + 1.5; t < l - 2; t += 1.5) { var _a = pose.apex; if (A.blocking(_a[0] + r[0] * t, _a[1] + r[1] * t, _a[2] + r[2] * t)) return t - pose.R; } return null; }
function _gI(v, pose, n) { return v.clear ? v.clear().slice(0, n || 9).filter(function (q) { return hidden(pose, q) != null; }).length : 0; }
function _er(n) { return Math.abs(n[0]) > 0.75 ? UP : _aV; }
var LIST = [
{ id: 'ut-sag', group: 'ta', name: 'Uterus, sagittal', short: 'Uterus · sagittal', window: 'pelvis', scoreDepth: 140, when: early, bladder: 'full', loose: true, starts: [{ u: -12, v: -358, rot: 0, fan: 0, rock: -4, press: 4 }],
def: function () { return { N: [1, 0, 0], I: UP, anchor: Ob.onU(Ob.uterus().retro ? 0.15 : 0.45) }; }, req: ['UTERUS', 'CERVIX', 'BLADDER'], bonus: ['ENDO', 'FF_PEL'], want: { UTERUS: 8, CERVIX: 2.5, BLADDER: 8, ENDO: 1, FF_PEL: 1 },
how: 'Just above the pubic bone in the midline, indicator toward the head. The full bladder is the window: the uterus lies behind it, fundus on the left of the screen, cervix on the right.',
teach: 'Uterus, sagittal: fundus, body and cervix in one plane behind the bladder, with the cul-de-sac behind the cervix.' },
{ id: 'ut-trans', group: 'ta', name: 'Uterus, transverse', short: 'Uterus · transverse', window: 'pelvis', scoreDepth: 140, when: early, bladder: 'full',
def: function () { var c = Ob.onU(0.55); return { N: V.norm(V.cross(V.sub(c, [X0, 76, -350]), [-1, 0, 0])), I: _aV, anchor: c }; }, req: ['UTERUS', 'BLADDER'], bonus: ['OVR', 'OVL', 'ENDO', 'GSAC'], want: { UTERUS: 7, BLADDER: 8, OVR: 1, OVL: 1, ENDO: 1, GSAC: 1 },
how: 'From the sagittal view turn a quarter turn so that the indicator points to the patient\'s right, then tilt until the body of the uterus is cut straight across.',
teach: 'Uterus, transverse: the body in cross-section, a round or oval shape in the midline, with an ovary to each side when the bladder is full.' },
{ id: 'tv-sag', group: 'tv', name: 'Uterus, transvaginal sagittal', short: 'TV · sagittal', window: 'tv', scoreDepth: function (c) { return c.stage === 'np' ? 90 : Math.round(Ob.lin([[5, 90], [8, 100], [12, 140]], c.ga) / 10) * 10; }, when: early, bladder: 'empty',
def: function () { return { N: [1, 0, 0], I: _jG, anchor: Ob.onU(0.45) }; }, req: ['UTERUS', 'CERVIX'], bonus: ['ENDO', 'GSAC'], want: { UTERUS: 8, CERVIX: 4, ENDO: 1, GSAC: 1 },
how: 'Bladder empty, indicator toward the ceiling. Sweep from side to side until the cervix and the whole length of the uterus lie in one plane.',
teach: 'Transvaginal sagittal: the cervix is nearest the probe, the body of the uterus leans toward the bladder (left of the screen) when it is anteverted.' },
{ id: 'tv-cor', group: 'tv', name: 'Uterus, transvaginal coronal', short: 'TV · coronal', window: 'tv', scoreDepth: function (c) { return c.stage === 'np' ? 90 : Math.round(Ob.lin([[5, 90], [8, 100], [12, 140]], c.ga) / 10) * 10; }, when: early, bladder: 'empty',
def: function () { var c = Ob.onU(0.55), tip = [X0, -48, -405], q = V.norm(V.sub(c, tip)); return { N: V.norm(V.cross(q, [-1, 0, 0])), I: _aV, anchor: c }; }, req: ['UTERUS'], bonus: ['ENDO', 'GSAC', 'OVR', 'OVL'], want: { UTERUS: 6, ENDO: 1, GSAC: 1, OVR: 1, OVL: 1 },
how: 'From the sagittal view turn a quarter turn so that the indicator points to the patient\'s right, then tilt through the body of the uterus.',
teach: 'Transvaginal coronal: the body of the uterus cut across. Sweep from here to each side for the ovaries.' },
{ id: 'ov-r', group: 'tv', name: 'Right ovary', short: 'R ovary', window: 'tv', scoreDepth: 90, when: early, bladder: 'empty', tolA: [10, 6, 3],
def: function () { return { anchor: Ob.model().ovR.c }; }, req: ['OVR'], bonus: ['ILIAC', 'ADM', 'CYST'], want: { OVR: 2.4, ILIAC: 0.3, ADM: 1, CYST: 2 },
how: 'Transvaginal, aim to the patient\'s right beside the uterus. The ovary is the oval with small dark follicles, lying in front of the iliac vessels.',
teach: 'Right ovary: an oval with small round follicles beside the uterus. Look between the ovary and the uterus for an extra mass.' },
{ id: 'ov-l', group: 'tv', name: 'Left ovary', short: 'L ovary', window: 'tv', scoreDepth: 90, when: early, bladder: 'empty', tolA: [10, 6, 3],
def: function () { return { anchor: Ob.model().ovL.c }; }, req: ['OVL'], bonus: ['ILIAC'], want: { OVL: 2.4, ILIAC: 0.3 },
how: 'Transvaginal, aim to the patient\'s left beside the uterus.',
teach: 'Left ovary: the same search on the other side. Both sides belong in every early pregnancy examination.' },
{ id: 'iup', group: 'tv', name: 'Gestational sac and its contents', short: 'Gestational sac', window: 'tv', scoreDepth: function (c) { return Math.round(Ob.lin([[5, 90], [8, 100], [12, 140]], c.ga) / 10) * 10; }, when: function (c) { return c.stage === 't1' && _gZ(); }, bladder: 'empty', tolA: [6, 4, 2],
def: function (c) { var m = Ob.model(); return { anchor: m.yolks.length && c.ga < 11.5 ? m.yolks[0].c : m.emb.length ? m.emb[0].c : m.sacs[0].c }; },
req: function (c) { var m = Ob.model(); return m.yolks.length ? ['GSAC', 'YOLK'] : m.emb.length ? ['GSAC', 'EMB'] : ['GSAC']; }, bonus: ['EMB'], want: { GSAC: function () { var r = Ob.model().sacs[0].r; return 1.6 * r[1] * r[2] / 100; }, YOLK: function () { var y = Ob.model().yolks[0]; return y ? 2.2 * y.r[0] * y.r[0] / 100 : 0.1; }, EMB: function () { var e = Ob.model().emb[0]; return e ? 0.12 * e.crl * e.crl / 100 : 0.1; } },
how: 'Fan slowly through the sac from edge to edge. A yolk sac or an embryo inside it is what makes this an intrauterine pregnancy.',
teach: 'The sac lies within the uterus with myometrium all round it, and contains a yolk sac or an embryo.' },
{ id: 'crl', group: 'tv', name: 'Embryo, longest axis', short: 'Embryo · CRL', window: 'tv', scoreDepth: function (c) { return Math.round(Ob.lin([[5, 90], [8, 100], [12, 140]], c.ga) / 10) * 10; }, when: function (c) { return c.stage === 't1' && _gZ() && Ob.model().emb.length > 0; }, bladder: 'empty', tolA: [5, 3, 1.8], measure: 'crl',
def: function () { var e = Ob.model().emb[0]; return { d: e.d, len: e.crl, anchor: e.c }; }, req: ['EMB'], bonus: ['GSAC'], want: { EMB: function () { var e = Ob.model().emb[0]; return (e.big ? 0.20 : 0.30) * e.crl * e.crl / 100; }, GSAC: 1 },
how: 'Find the embryo, then turn the probe until it is at its longest, crown at one end and rump at the other.',
teach: 'The crown-rump length is measured with the embryo at its longest. A plane that cuts it obliquely makes the pregnancy look younger.' },
{ id: 'ruq', group: 'ruq', name: "Morison's pouch", short: "Morison's pouch", window: 'ruq', scoreDepth: 160, when: early,
def: function () { return { N: [0.4654, 0.882, -0.0738], I: UP, anchor: Z$.Abdomen.L.MOR }; }, seed: { u: 1.1, v: -172.8, rot: -4.8, fan: -27, rock: 7.8 }, req: ['LIVER', 'RKID'], bonus: ['LTIP', 'FF_MOR', 'FF_TIP'], want: { LIVER: 6, RKID: 5, LTIP: 1, FF_MOR: 0.6, FF_TIP: 0.6 },
how: 'Right flank, mid-axillary line, indicator toward the head: liver and right kidney with the space between them, and the lower tip of the liver.',
teach: "Free fluid here, with a positive pregnancy test and no pregnancy in the uterus, points to a ruptured ectopic." },
{ id: 'os', group: 'ob', name: 'Lower uterus and cervix, sagittal', short: 'Lower uterus', window: 'abdomen', scoreDepth: function () { var _a = Ob.innerOs(), y = Z$.Body.skinY(X0, -355); return Math.max(140, Math.ceil((Math.hypot(y - _a[1], -355 - _a[2]) + 38) / 10) * 10); }, when: _bv, tolA: [12, 6, 3], loose: true, clear: function () { return [Ob.innerOs(), _fZ(14), _fZ(24)]; }, starts: [{ u: -12, v: -338, rot: 0, fan: 0, rock: -20 }, { u: -12, v: -345, rot: 0, fan: 0, rock: -16 }, { u: -12, v: -362, rot: 0, fan: 0, rock: -14 }, { u: -12, v: -352, rot: 0, fan: 0, rock: -22 }],
def: function () { return { N: [1, 0, 0], I: UP, anchor: Ob.innerOs() }; }, req: ['CERVIX', ['FHEAD', 'FBODY', 'AMNI', 'PLAC']], bonus: ['BLADDER'], want: { CERVIX: 2.5, FHEAD: 1, FBODY: 6, AMNI: 4, PLAC: 4, BLADDER: 2 },
how: 'Sagittal in the midline just above the pubic bone, aimed toward the feet behind the bladder: the cervix, the internal os, and whatever lies over it.',
teach: 'Two questions in one view: which part of the fetus is lowest, and how far the edge of the placenta lies from the internal os.' },
{ id: 'plac', group: 'ob', name: 'Placenta', short: 'Placenta', window: 'abdomen', scoreDepth: _bS(0), when: _bv,
def: function () { var p = Ob.model().pl, _a = Ob.onU(p.s); return { anchor: V.lerp(p.c, _a, Math.min(0.5, p.th * 0.5 / Math.max(1, V.len(V.sub(_a, p.c))))) }; }, req: ['PLAC'], bonus: ['CORD'], want: { PLAC: 14, CORD: 0.3 },
how: 'Sweep the uterus from side to side and top to bottom until the placenta fills the picture, then follow its lower edge toward the cervix.',
teach: 'The placenta is an even grey layer on the inside of the uterine wall. Name its side, then find its lower edge.' },
{ id: 'pocket', group: 'ob', name: 'Deepest pocket of fluid', short: 'Fluid pocket', window: 'abdomen', scoreDepth: _bS(0), when: _bv, tolA: [8, 5, 3], plumb: 25, measure: 'dvp',
def: function () { var d = Ob.truth().dvp; return { anchor: [d.x, (d.y0 + d.y1) / 2, d.z], beam: [0, -1, 0] }; }, req: ['AMNI'], bonus: [], want: { AMNI: 3 },
how: 'Hold the probe upright, straight down to the floor, and slide over the whole uterus looking for the deepest black pocket with no cord or limb in it.',
teach: 'The deepest vertical pocket is measured straight up and down, at least 1 cm wide, free of cord and limbs.' },
{ id: 'bpd', group: 'ob', name: 'Fetal head, transthalamic', short: 'Head · BPD', window: 'abdomen', scoreDepth: _bS(0), when: _bv, tol: _eu, measure: 'bpd',
def: function () { var f = Ob.fetus(); return { N: f.C, I: _er(f.C), anchor: f.Hc }; }, req: ['FHEAD', 'THAL', ['CSP', 'FALX']], bonus: [], excl: ['CEREB'], want: { FHEAD: function () { return 0.022 * Ob.fetus().hc * 1; }, THAL: function () { var b = Ob.fetus().bpd; return 0.0004 * b * b; }, CSP: 0.1, FALX: 0.12 },
how: 'Find the head, turn until it is an oval with a midline, then slide to the level of the thalami and the cavum. The cerebellum must not be in the picture.',
teach: 'Biparietal diameter plane: an oval skull, a midline interrupted by the cavum in front, the two thalami level with each other.' },
{ id: 'ac', group: 'ob', name: 'Fetal abdomen', short: 'Abdomen · AC', window: 'abdomen', scoreDepth: _bS(0), when: _bv, tol: _eu, measure: 'ac',
def: function () { var f = Ob.fetus(); return { N: f.C, I: _er(f.C), anchor: f.ac0 }; }, req: ['FSTOM', 'FLIVER', 'FSPINE'], bonus: ['FUV'], excl: ['FCHAM'], want: { FSTOM: function () { var r = Ob.fetus().r; return 0.0009 * r * r; }, FLIVER: function () { var r = Ob.fetus().r; return 0.006 * r * r; }, FSPINE: 0.15, FUV: 0.2 },
how: 'From the head slide along the spine to the abdomen and square the plane to it: a round section with the stomach bubble and the umbilical vein, no heart.',
teach: 'Abdominal circumference plane: round, with the stomach bubble, the short curve of the umbilical vein and one spine.' },
{ id: 'femur', group: 'ob', name: 'Femur', short: 'Femur · FL', window: 'abdomen', scoreDepth: _bS(0), when: _bv, tol: function () { var f = Ob.fetus(); return { plane: [12, 7, 4], anchor: [Math.max(3, 0.07 * f.fl), 2.6, 1.6] }; }, measure: 'fl', square: 45,
def: function () { var b = Ob.fetus().fem; return { d: V.norm(b.d), len: Ob.fetus().fl, anchor: V.lerp(b.a, b.end, 0.5) }; }, req: ['FEMUR'], bonus: [], want: { FEMUR: function () { var f = Ob.fetus(); return f.fl * 2 * f.fem.rad * 0.92 / 100; } },
how: 'From the abdomen slide to the rump, find a thigh, then turn until the bone is at its longest and lies across the screen.',
teach: 'Femur length: the whole shaft in one plane, both ends seen, lying across the beam and not along it.' },
{ id: 'heart', group: 'ob', name: 'Fetal heart, four-chamber', short: 'Heart · 4 chambers', window: 'abdomen', scoreDepth: _bS(0), when: _bv, tol: _eu, mmode: true,
def: function () { var f = Ob.fetus(); return { N: f.C, I: _er(f.C), anchor: f.H.c }; }, req: ['FHRT', 'FCHAM'], bonus: ['FSPINE'], want: { FHRT: function () { var r = Ob.fetus().H.r; return 0.010 * r * r; }, FCHAM: function () { var r = Ob.fetus().H.r; return 0.007 * r * r; }, FSPINE: 0.1 },
how: 'From the abdomen slide toward the head into the chest, square to the spine, until the four chambers meet at the centre.',
teach: 'Four-chamber plane: the heart fills about a third of the chest and points to the left. Here it serves to show cardiac activity and to place the M-mode line.' }
];
var BY = {}; LIST.forEach(function (v) { BY[v.id] = v; });
var GROUPS = [{ id: 'ta', name: 'Through the abdomen' }, { id: 'tv', name: 'Transvaginal' }, { id: 'ruq', name: 'Right flank' }, { id: 'ob', name: 'Pregnant abdomen' }];
function depthOf(v) { return typeof v.scoreDepth === 'function' ? v.scoreDepth(Ob.getCase()) : v.scoreDepth; }
function applicable(v) { return !!v.when(Ob.getCase()); }
function list() { var c = Ob.getCase(); return LIST.filter(function (v) { return v.when(c); }); }
function reqs(v) { return typeof v.req === 'function' ? v.req(Ob.getCase()) : v.req; }
function want(v, s) { var w = v.want && v.want[s]; if (typeof w === 'function') w = w(); return w != null ? w : 1; }
function tol(v) {
var t = v.tol ? v.tol() : { plane: [TOL.pass.plane, TOL.two.plane, TOL.three.plane], anchor: [TOL.pass.anchor, TOL.two.anchor, TOL.three.anchor] };
return v.tolA ? { plane: t.plane, anchor: v.tolA } : t;
}
 
function match(v, pose, def) {
var d = def || v.def(Ob.getCase()), rel = V.sub(d.anchor, pose.apex), Nc = pose.Nc, _H = Math.abs(V.dot(rel, Nc)), ax = V.dot(rel, pose.L), ay = V.dot(rel, pose.n), rho = Math.hypot(ax, ay), half = pose.fov / 2 * V.DEG;
var m = { anchor: _H, x: ax, depth: rho - pose.R, plane: 0, reversed: false, beam: 0 };
m.inSector = rho > pose.R + 3 && Math.abs(Math.atan2(ax, ay)) < half * 0.95 && rho < pose.R + depthOf(v);
if (d.N) { m.plane = Math.acos(Math.min(1, Math.abs(V.dot(Nc, d.N)))) / V.DEG; m.reversed = V.dot(pose.i, d.I) < 0 && Math.abs(V.dot(V.norm(pose.i), d.I)) > 0.2; }
if (d.d) { m.plane = Math.asin(Math.min(1, Math.abs(V.dot(Nc, d.d)))) / V.DEG; m.cross = Math.acos(Math.min(1, Math.abs(V.dot(pose.n, d.d)))) / V.DEG; }
if (d.beam) m.beam = V.angle(pose.n, d.beam) / V.DEG;
return m;
}
function reqArea(_m, r) { if (!Array.isArray(r)) return _m[r] || 0; var b = 0; r.forEach(function (s) { b = Math.max(b, _m[s] || 0); }); return b; }
function reqOK(v, _m, r) { return (Array.isArray(r) ? r : [r]).some(function (s) { return (_m[s] || 0) >= 0.30 * want(v, s); }); }
function reqKey(r) { return Array.isArray(r) ? r.join('|') : r; }
function blockedFraction(r) { var _5 = A.SIDX.SHADOW, tot = 0, k; for (k = 0; k < r.inS.length; k++) if (r.inS[k]) tot++; return tot ? r.cnt[_5] / tot : 0; }
function structureCheck(v, pose, _Q) {
var D = depthOf(v), px = D / 125, r = Echo.raster(pose, D, px, _Q || { bins: 121, step: 1.2 }), _m = Echo.areas(r), miss = [], extra = [];
reqs(v).forEach(function (s) { if (!reqOK(v, _m, s)) miss.push(reqKey(s)); });
(v.excl || []).forEach(function (s) { if ((_m[s] || 0) > 0.25) extra.push(s); });
if (_gI(v, pose, 2) && miss.indexOf('CERVIX') < 0 && !(_Q && _Q.noBlock)) miss.push('CERVIX');
return { ok: !miss.length && !extra.length, missing: miss, unwanted: extra, areas: _m, blocked: blockedFraction(r), raster: r };
}
function _d7(_P) { var p = Ob.phase(); Ob.setPhase(0); try { return _P(); } finally { Ob.setPhase(p); } }
function score(id, state, _ey) { return _d7(function () { return _ld(id, state, _ey); }); }
function _ld(id, state, _ey) {
var v = BY[id], pose = TTE.pose(v.window, state); if (!pose) return { pass: false, stars: 0, offTorso: true };
if (!applicable(v)) return { pass: false, stars: 0, notHere: true };
var m = match(v, pose), t = tol(v), s = structureCheck(v, pose), plumb = v.plumb && m.beam > v.plumb, along = v.square && m.cross < v.square;
var geom = m.plane <= t.plane[0] && m.anchor <= t.anchor[0] && m.inSector && !m.reversed && !plumb && !along;
var cb = v.window === 'tv' ? null : TTE.centreBlock(pose, 80), _hs = cb != null && cb < 40, pass = geom && s.ok && !_hs, stars = 0;
if (pass) { stars = 1; if (m.plane <= t.plane[1] && m.anchor <= t.anchor[1]) stars = 2; if (m.plane <= t.plane[2] && m.anchor <= t.anchor[2]) stars = 3; if (_ey && stars > 2) stars = 2; }
var blockedWindow = false;
if (geom && !s.ok && s.missing.length) { var _iI = structureCheck(v, pose, { bins: 121, step: 1.4, noBlock: true }).areas; blockedWindow = reqs(v).every(function (r) { return reqOK(v, _iI, r); }); }
return { pass: pass, stars: stars, match: m, tol: t, structures: s, pose: pose, state: pose.state, reversed: m.reversed, tilted: !!plumb, along: !!along, blockedWindow: blockedWindow, centreBlocked: _hs ? cb : null };
}
 
var _g3 = ['u', 'v', 'rot', 'fan', 'rock'];
function _jJ(v, d, D, st) {
var p = TTE.pose(v.window, st); if (!p) return 1e9;
var m = match(v, p, d), c = m.anchor * m.anchor * 4, half = p.fov / 2 * V.DEG, s = p.state;
c += 1.6 * m.plane * m.plane;
if (d.N) { var io = V.dot(V.norm(p.i), d.I); c += io < 0.3 ? 4000 * (0.3 - io) : 0; }
if (d.d) c += 0.5 * Math.pow(Math.max(0, 75 - m.cross), 2);
if (d.beam) c += 3 * Math.max(0, m.beam - 4) * Math.max(0, m.beam - 4);
if (v.window !== 'tv' && s.v < -372) c += Math.pow(-372 - s.v, 2) * 3;  
c += Math.pow(m.x / (v.loose ? 25 : 6), 2) + 2 * Math.pow(Math.max(0, Math.abs(s.rock) - 30), 2) * (v.window === 'tv' ? 0.05 : 1) + Math.pow(Math.max(0, m.depth - D * 0.72), 2) + Math.pow(Math.max(0, 22 - m.depth), 2) * (v.window === 'tv' ? 0 : 1);
c += 0.004 * s.fan * s.fan + 0.006 * s.rock * s.rock + 0.0006 * s.rot * s.rot * (d.N ? 0 : 1);
return c;
}
function _gb(f, st, steps, W, rounds) {
var best = f(st), k, i, _k, it;
for (it = 0; it < rounds; it++) {
var moved = false;
for (k = 0; k < _g3.length; k++) for (_k = -1; _k <= 1; _k += 2) for (i = 0; i < 3; i++) {
var t = {}; for (var q in st) t[q] = st[q]; t[_g3[k]] += _k * steps[k] * (i === 0 ? 1 : i === 1 ? 0.3 : 0.08); t = TTE.clampState(W, t);
var c = f(t); if (c < best - 1e-9) { best = c; st = t; moved = true; }
}
if (!moved) break;
}
return { st: st, c: best };
}
function _fM(v, st, D) {
var p = TTE.pose(v.window, st); if (!p) return 1e6;
var r = Echo.raster(p, D, D / 52, { bins: 61, step: 2 }), _m = Echo.areas(r), c = 0;
reqs(v).forEach(function (q) { var a = Array.isArray(q) ? q : [q], w = 0; a.forEach(function (s) { w = Math.max(w, Math.min(1, (_m[s] || 0) / want(v, s))); }); c += 220 * (1 - w) * (1 - w) + (w < 0.45 ? 200 : 0); });
(v.bonus || []).forEach(function (s) { c += 6 * (1 - Math.min(1, (_m[s] || 0) / want(v, s))); });
(v.excl || []).forEach(function (s) { c += 400 * Math.min(1, _m[s] || 0); });
c += 260 * _gI(v, p);
if (v.window !== 'tv') { var cb = TTE.centreBlock(p, 60); if (cb != null) c += 6 * (60 - cb); c += 70 * blockedFraction(r); }
return c;
}
function solve(v) {
var d = v.def(Ob.getCase()), W = TTE.WINDOWS[v.window], D = depthOf(v), f = function (s) { return _jJ(v, d, D, s); }, starts = [], out = [], a, b, r;
if (v.seed) starts.push(v.seed);
(v.starts || []).forEach(function (s) { starts.push(s); });
var _b5 = v.window === 'tv' ? 1 : 3, _ir = v.window === 'tv' ? 1 : 4, _hP = d.N ? [0, 90, -90] : [0, 45, 90, -45];
if (!v.seed) for (a = 0; a < _b5; a++) for (b = 0; b < _ir; b++) for (r = 0; r < _hP.length; r++) {
var u = _b5 === 1 ? W.home.u : Math.max(W.u[0], Math.min(W.u[1], d.anchor[0] + (a - 1) * 30)), _lW = _ir === 1 ? 0 : Math.max(W.v[0], Math.min(W.v[1], d.anchor[2] + (b - 1) * 26));
starts.push({ u: u, v: _lW, rot: _hP[r], fan: 0, rock: 0, press: W.home.press || 0 });
}
starts.forEach(function (s) { out.push(_gb(f, s, [18, 18, 24, 16, 16], v.window, 28)); });
out.sort(function (x, y) { return x.c - y.c; });
var keep = []; out.forEach(function (_a) { if (keep.length < 6 && !keep.some(function (k) { return Math.abs(k.st.u - _a.st.u) < 8 && Math.abs(k.st.v - _a.st.v) < 8 && Math.abs(k.st.rot - _a.st.rot) < 12; })) keep.push(_a); });
keep.forEach(function (k) { k.t = k.c + _fM(v, k.st, D); }); keep.sort(function (x, y) { return x.t - y.t; });
var g = function (s) { var c = f(s); return c > 900 ? c + 2000 : c + _fM(v, s, D); }, best = keep[0];
if (best.t > 25 && !(best.t < 60 && best.c < 20)) { best = _gb(g, best.st, [10, 10, 5, 7, 7], v.window, 3); }
var st = {}; for (var q in best.st) st[q] = Math.round(best.st[q] * 10) / 10;
var p = TTE.pose(v.window, st);
return { state: st, N: p.Nc, n: p.n, anchor: d.anchor, cost: best.t != null ? best.t : best.c };
}
var _ec = {};
function _i5() { return JSON.stringify(Ob.getCase()); }
function canon(id) { var v = BY[id]; if (!v || !applicable(v)) return null; var k = id + _i5(); if (!_ec[k]) _ec[k] = _d7(function () { return solve(v); }); return _ec[k]; }
function health(id) { var c = canon(id); if (!c) return { ok: false, missing: ['not in this case'] }; var s = score(id, c.state, false); return { ok: s.pass && s.stars === 3, self: s, missing: s.structures ? s.structures.missing : [] }; }
function nearestPose(pose) {
return _d7(function () {
var c = [], i; list().forEach(function (v) { if (v.window !== pose.win) return; var m = match(v, pose), t = tol(v); if (m.reversed || (v.plumb && m.beam > v.plumb) || (v.square && m.cross < v.square)) return; c.push({ v: v, m: m, t: t, cost: m.plane / t.plane[0] + m.anchor / t.anchor[0] + (m.inSector ? 0 : 3) + (v.def(Ob.getCase()).N || v.def(Ob.getCase()).d ? 0 : 0.8) }); });
c.sort(function (a, b) { return a.cost - b.cost; });
for (i = 0; i < Math.min(4, c.length); i++) { var b = c[i]; if (b.m.plane <= b.t.plane[0] && b.m.anchor <= b.t.anchor[0] && b.m.inSector && structureCheck(b.v, pose).ok) return { view: b.v, quality: b.m.plane <= b.t.plane[2] && b.m.anchor <= b.t.anchor[2] ? 3 : b.m.plane <= b.t.plane[1] && b.m.anchor <= b.t.anchor[1] ? 2 : 1, cost: b.cost }; }
return { view: null, closest: c[0] && c[0].v, cost: c[0] && c[0].cost };
});
}
function nearest(win, state) { var p = TTE.pose(win, state); return p ? nearestPose(p) : { view: null }; }
Z$.Views = { LIST: LIST, BY: BY, GROUPS: GROUPS, TOL: TOL, list: list, applicable: applicable, depthOf: depthOf, reqs: reqs, want: want, tol: tol, match: match, structureCheck: structureCheck, score: score, canon: canon, solve: solve, health: health,
nearest: nearest, nearestPose: nearestPose, blockedFraction: blockedFraction, reqArea: reqArea, reqKey: reqKey, reqOK: reqOK };
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
var Z$ = _d.Z$, V = Z$.V, Ob = Z$.Ob, Views = Z$.Views, Bio = Ob.Bio, A = Z$.Anatomy;
function wrap(a) { return ((a + 180) % 360 + 360) % 360 - 180; }
function names(_a3) { return _a3.map(function (k) { return k.split('|').map(function (s) { return (A.NAMES[s] || s).toLowerCase().replace(/^l ovary/, 'left ovary').replace(/^r ovary/, 'right ovary').replace(/^r kidney/, 'right kidney'); }).join(' or '); }); }
function join(a) { return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
 
function acquire(id, s) {
if (s.offTorso) return { title: 'Off the body', text: 'The probe is not on the skin.' };
var v = Views.BY[id];
if (s.pass) return { title: ['', 'Adequate', 'Good', 'Excellent'][s.stars], text: v.teach };
if (s.centreBlocked != null) return { title: 'Blocked window', text: 'The middle of the beam stops at bone or gas ' + Math.round(s.centreBlocked) + ' mm deep. Slide off it, then look again.' };
if (s.blockedWindow) return { title: 'Right plane, blocked window', text: 'The plane is right, but ' + join(names(s.structures.missing)) + ' lies in shadow. Slide the probe and keep the same aim.' };
if (s.reversed) return { title: 'Turned around', text: 'The plane is there but the indicator points the opposite way, so the picture is a mirror image. Turn the probe half a turn.' };
if (s.tilted) return { title: 'Not upright', text: 'A vertical pocket is measured with the probe held straight up and down. Level the probe and slide instead.' };
if (s.along) return { title: 'Along the beam', text: 'The bone runs away from the probe. Move until it lies across the screen.' };
if (s.structures.unwanted.length && s.match.plane <= s.tol.plane[0]) return { title: 'Too far', text: 'This level shows the ' + join(names(s.structures.unwanted)) + ', which does not belong in this view. Slide a little.' };
if (s.match.plane > s.tol.plane[0]) return { title: 'Plane is off', text: 'The plane is ' + Math.round(s.match.plane) + '° from this view.' + (s.structures.missing.length ? ' Not seen yet: ' + join(names(s.structures.missing)) + '.' : '') };
if (s.match.anchor > s.tol.anchor[0]) return { title: 'Wrong level', text: 'The angle is right but the plane passes ' + Math.round(s.match.anchor) + ' mm from the target.' + (s.structures.missing.length ? ' Not seen yet: ' + join(names(s.structures.missing)) + '.' : '') };
if (!s.match.inSector) return { title: 'Off the picture', text: 'The target is in this plane but outside the picture. Slide or rock until it comes into view.' };
return { title: 'Not yet', text: 'Not seen yet: ' + join(names(s.structures.missing)) + '.' };
}
 
function hint(id, win, state) {
var v = Views.BY[id], c = Views.canon(id); if (!c) return ''; if (win !== v.window) return 'Go to the ' + Z$.TTE.WINDOWS[v.window].name.toLowerCase() + ' window. ' + v.how;
var d = { u: c.state.u - state.u, v: c.state.v - state.v, rot: wrap(c.state.rot - state.rot), fan: c.state.fan - state.fan, rock: c.state.rock - state.rock }, k, best = null, W = { u: 12, v: 12, rot: 15, fan: 8, rock: 10 }, flank = Z$.TTE.WINDOWS[win].side !== 'front', cav = Z$.TTE.WINDOWS[win].cavity;
for (k in d) { var w = Math.abs(d[k]) / W[k]; if (!best || w > best.w) best = { k: k, w: w, d: d[k] }; }
if (best.w < 0.5) return v.how + ' You are within a few degrees and millimetres of it.';
var n = Math.round(Math.abs(best.d)), up = best.d > 0, t = { u: flank ? 'Slide about ' + n + ' mm toward the ' + (up ? 'front' : 'back') : 'Slide about ' + n + ' mm toward the patient\'s ' + (up ? 'left' : 'right'), v: cav ? (up ? 'Advance' : 'Withdraw') + ' the probe about ' + n + ' mm' : 'Slide about ' + n + ' mm toward the ' + (up ? 'head' : 'feet'),
rot: 'Rotate about ' + n + '° ' + (up ? 'counter-clockwise (E)' : 'clockwise (Q)'), fan: 'Fan about ' + n + '° ' + (up ? 'up on the tilt pad (W)' : 'down on the tilt pad (S)'), rock: 'Rock about ' + n + '° ' + (up ? 'to the right on the tilt pad (D)' : 'to the left on the tilt pad (A)') }[best.k];
return v.how + ' Next move: ' + t + '.';
}
 
function _e6(a, b) { return 100 * (a - b) / b; }
var KINDS = {
endo: { name: 'Endometrium', view: 'tv-sag', slots: ['Thickness'], unit: 'mm', stage: ['np'], ok: function (e, t) { return Math.abs(e) <= 1.8; }, how: 'Sagittal view of the uterus. Measure the bright stripe at its thickest, outer edge to outer edge, straight across.', truth: function (T) { return T.endo; } },
crl: { name: 'Crown-rump length', view: 'crl', slots: ['Crown to rump'], unit: 'mm', stage: ['t1'], ok: function (e, t) { return Math.abs(e) <= Math.max(1.5, 0.10 * t); }, how: 'The embryo at its longest. One caliper on the crown, one on the rump. Leave out the yolk sac.', truth: function (T) { return T.crl; }, ga: Bio.gaCRL, src: 'Robinson' },
fhr: { name: 'Heart rate, M-mode', view: null, slots: ['One beat'], unit: 'bpm', stage: ['t1', 't2'], ok: function (e, t) { return Math.abs(e) <= 0.06 * t; }, how: 'Put the M-mode line through the beating heart. On the strip mark the same point on two neighbouring beats.', truth: function (T) { return T.fhr; }, mm: true },
bpd: { name: 'Biparietal diameter', view: 'bpd', slots: ['Outer edge to inner edge'], unit: 'mm', stage: ['t2'], ok: function (e, t) { return Math.abs(e) <= Math.max(2, 0.05 * t); }, how: 'Transthalamic plane. From the outer edge of the near skull to the inner edge of the far skull, at right angles to the midline.', truth: function (T) { return T.bpd; }, ga: Bio.gaBPD, src: 'Hadlock 1984' },
ac: { name: 'Abdominal circumference', view: 'ac', slots: ['Front to back of the fetus', 'Side to side'], unit: 'mm', stage: ['t2'], ok: function (e, t) { return Math.abs(e) <= 0.065 * t; }, how: 'Round section with the stomach bubble. Two diameters at right angles, skin to skin. The circumference is worked out from the two.', calc: function (m) { return Math.PI * (m[0] + m[1]) / 2; }, truth: function (T) { return T.ac; }, ga: Bio.gaAC, src: 'Hadlock 1984' },
fl: { name: 'Femur length', view: 'femur', slots: ['End to end of the shaft'], unit: 'mm', stage: ['t2'], ok: function (e, t) { return Math.abs(e) <= Math.max(2, 0.08 * t); }, how: 'The whole shaft, lying across the screen. One caliper on each end of the bone.', truth: function (T) { return T.fl; }, ga: Bio.gaFL, src: 'Hadlock 1984' },
dvp: { name: 'Deepest vertical pocket', view: 'pocket', slots: ['Straight up and down'], unit: 'mm', stage: ['t2'], ok: function (e, t) { return Math.abs(e) <= Math.max(6, 0.15 * t); }, how: 'Search the whole uterus with the probe upright. Measure the deepest pocket, at least 1 cm wide, free of cord and limbs, straight up and down.', truth: function (T) { return T.dvp.mm; } }
};
function fluidClass(mm) { return mm < 20 ? 'low' : mm >= 80 ? 'high' : 'normal'; }
function judge(kind, _bc, state, win) {  
var K = KINDS[kind], T = Ob.truth(), t = K.truth(T), m = K.calc ? K.calc(_bc) : _bc[0], e = m - t, ok = K.ok(e, t), out = { value: m, truth: t, err: _e6(m, t), ok: ok, lines: [] };
if (K.view && state) {
var sc = win === Views.BY[K.view].window ? Views.score(K.view, state) : { pass: false }; out.view = sc.pass;
if (!sc.pass) out.lines.push(ok ? 'The number is close, but this picture is not the ' + Views.BY[K.view].name.toLowerCase() + ' view, so it does not count.' : 'This picture is not the ' + Views.BY[K.view].name.toLowerCase() + ' view. ' + (win === Views.BY[K.view].window ? acquire(K.view, sc).text : ''));
out.ok = ok && sc.pass;
}
if (K.ga && m > 0) out.lines.push('Your measurement dates the pregnancy at ' + Bio.fmt(K.ga(m)) + ' (' + K.src + '). The case is ' + Bio.fmt(T.ga) + '.');
if (kind === 'dvp') out.lines.push('Your pocket is ' + (m / 10).toFixed(1) + ' cm: ' + fluidClass(m) + ' fluid. The deepest pocket in this uterus is ' + (t / 10).toFixed(1) + ' cm: ' + fluidClass(t) + '.');
if (kind === 'fhr') out.lines.push('Name the rate against the age: this case is ' + Bio.fmt(T.ga) + '.');
return out;
}
function kindsFor(stage) { return Object.keys(KINDS).filter(function (k) { return KINDS[k].stage.indexOf(stage) >= 0; }); }
 
function pick(a, _s) { return a[Math.floor((_s || Math.random)() * a.length) % a.length]; }
function randomCase(stage, _s) {
var c = { stage: stage, finding: 'normal', version: 'ante', bladder: stage === 't2' ? 'half' : 'empty', free: 'none', fhr: 'normal', fluid: 'normal', lie: 'cephalic', placenta: 'posterior' };
if (stage === 'np') { c.ga = 0; c.finding = pick(['normal', 'thick', 'normal'], _s); }
if (stage === 't1') { c.ga = pick([6, 7, 8, 9, 10, 11, 12], _s); c.fhr = pick(['normal', 'normal', 'normal', 'brady'], _s); }
if (stage === 't2') { c.ga = pick([16, 20, 24, 28, 32, 36], _s); c.lie = pick(['cephalic', 'cephalic', 'breech', 'transverse'], _s); c.placenta = pick(['posterior', 'anterior', 'fundal'], _s); c.fluid = pick(['normal', 'normal', 'oligo', 'poly'], _s); c.fhr = pick(['normal', 'normal', 'brady', 'tachy'], _s); }
return c;
}
Z$.Coach = { acquire: acquire, hint: hint, KINDS: KINDS, kindsFor: kindsFor, judge: judge, randomCase: randomCase, pick: pick, fluidClass: fluidClass, names: names, join: join };
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
var Z$ = _d.Z$, Ob = Z$.Ob, Views = Z$.Views, TTE = Z$.TTE, Echo = Z$.Echo, C = Z$.Coach, A = Z$.Anatomy;
var _ga = { stage: 't1', ga: 8, finding: 'normal', version: 'ante', bladder: 'empty', lie: 'cephalic', placenta: 'posterior', fluid: 'normal', fhr: 'normal', free: 'none' };
function area(_m, l) { var s = 0; l.forEach(function (k) { s += _m[k] || 0; }); return s; }
var _cl = [['iup', 'Definite intrauterine pregnancy'], ['sac', 'Probable intrauterine pregnancy (sac only)'], ['epl', 'Early pregnancy loss, criteria met'], ['ect', 'Definite ectopic pregnancy'], ['none', 'No pregnancy seen (unknown location)']];
var KINDS = {
early: { title: 'Early pregnancy', ask: 'Positive pregnancy test. What does this transvaginal clip show?', opts: _cl,
why: { iup: 'A yolk sac or an embryo with cardiac activity lies within the uterus. That makes it definite.', sac: 'A round sac within the uterus, with nothing in it yet. Probable, not definite: follow it up.',
epl: 'Criteria met on a transvaginal scan: an embryo of 7 mm or more without cardiac activity, or a sac of 25 mm or more (mean diameter) without an embryo.', ect: 'A ring with a yolk sac or embryo lies outside the uterus, beside the ovary. The yolk sac or embryo makes it definite; an empty ring would be probable.', none: 'Positive test, and no pregnancy seen in or outside the uterus: a pregnancy of unknown location. That is a holding label, not a diagnosis.' } },
ruq: { title: 'Right upper quadrant', ask: 'Positive pregnancy test, abdominal pain. Is there free fluid in this picture?', opts: [['yes', 'Free fluid'], ['no', 'No free fluid']],
why: { yes: "Black fluid lies round the lower tip of the liver or between the liver and the kidney (Morison's pouch).", no: 'Liver and kidney touch, and nothing black lies round the tip of the liver.' } },
lie: { title: 'Presentation', ask: 'Lower uterus, sagittal. Which part of the fetus lies over the cervix?', opts: [['cephalic', 'Head (cephalic)'], ['breech', 'Buttocks or feet (breech)'], ['transverse', 'Neither (transverse lie)']],
why: { cephalic: 'The round bright skull lies just above the cervix.', breech: 'No skull lies above the cervix: the rump does. The head is at the top of the uterus.', transverse: 'Neither the skull nor the rump lies over the cervix.' } },
os: { title: 'Placenta and cervix', ask: 'Lower uterus, sagittal. Where does the placenta end?', opts: [['previa', 'Reaches or covers the internal os (previa)'], ['low', 'Under 2 cm from the os, not reaching it (low-lying)'], ['clear', '2 cm or more from the os']],
why: { previa: 'Placental tissue reaches or lies across the internal os.', low: 'The lower edge ends under 2 cm from the internal os without reaching it.', clear: 'No placental edge comes within 2 cm of the internal os.' } },
fluid: { title: 'Amniotic fluid', ask: 'This is the deepest vertical pocket in the uterus. Read it against the centimetre scale.', opts: [['low', 'Low (under 2 cm)'], ['normal', 'Normal (2 cm to under 8 cm)'], ['high', 'High (8 cm or more)']],
why: { low: 'The deepest pocket is under 2 cm.', normal: 'The deepest pocket is 2 cm or more and under 8 cm.', high: 'The deepest pocket is 8 cm or more.' } },
gyn: { title: 'Pelvis, not pregnant', ask: 'Negative pregnancy test. What does this transvaginal picture show?', opts: [['normal', 'Normal'], ['iud', 'IUD in the uterus'], ['fibroid', 'Fibroid'], ['cyst', 'Simple ovarian cyst'], ['hemcyst', 'Hemorrhagic cyst'], ['torsion', 'Enlarged ovary with follicles at its rim']],
why: { normal: 'Uterus with a thin bright endometrium and no added finding.', iud: 'A very bright straight line lies along the cavity.', fibroid: 'A round, darker, solid mass lies in the wall of the uterus.', cyst: 'Black, thin-walled and round, bright behind.', hemcyst: 'A thin-walled cyst filled with a fine net of strands.', torsion: 'A large ovary with small follicles pushed to its edge. In the right story that is torsion until proven otherwise, whatever the flow shows.' } }
};
var PLAN = ['early', 'early', 'early', 'early', 'ruq', 'gyn', 'lie', 'os', 'fluid', 'gyn'];
function make(kind, _s) {
var P = function (a) { return C.pick(a, _s); }, c = {}, view, want = null, need = [], key, avoid = [];
if (kind === 'early') {
key = P(['iup', 'iup', 'sac', 'epl', 'ect', 'none']);
if (key === 'iup') { c.ga = P([5.5, 6, 7, 8, 9, 10]); view = c.ga >= 7 && P([0, 1]) ? 'crl' : 'iup'; need = view === 'crl' ? [['EMB', 0.12], ['EHRT', 0.004]] : [['YOLK', 0.03]]; }
if (key === 'sac') { c.ga = 5; c.finding = 'sac'; view = 'iup'; need = [['GSAC', 0.12]]; avoid = ['YOLK', 'EMB']; }
if (key === 'epl') { if (P([0, 1])) { c.finding = 'eplcrl'; c.ga = P([8, 9]); view = 'crl'; need = [['EMB', 0.3]]; } else { c.finding = 'eplmsd'; c.ga = 8; view = 'iup'; need = [['GSAC', 4]]; avoid = ['YOLK', 'EMB']; } }
if (key === 'ect') { c.finding = 'ectopic'; c.ga = P([6, 7, 8]); view = 'adm'; need = [['ADM', 0.8], ['ADY', 0.03]]; }
if (key === 'none') { c.finding = 'pul'; c.ga = 6; view = P(['tv-sag', 'tv-sag', 'tv-cor']); need = [['UTERUS', 5], ['ENDO', 0.8]]; avoid = ['GSAC', 'ADM']; }
} else if (kind === 'ruq') { key = P(['yes', 'no']); c.finding = key === 'yes' ? 'ruptured' : 'pul'; c.free = key === 'yes' ? P(['moderate', 'large']) : 'none'; c.ga = 7; view = 'ruq'; if (key === 'yes') need = [[['FF_TIP', 'FF_MOR'], 0.8]]; else avoid = ['FF_TIP', 'FF_MOR']; }
else if (kind === 'gyn') { c.stage = 'np'; c.ga = 0; key = P(['normal', 'iud', 'fibroid', 'cyst', 'hemcyst', 'torsion']); c.finding = key; view = { normal: 'tv-sag', iud: 'tv-sag', fibroid: 'tv-sag' }[key] || 'ov-r'; if (key === 'cyst' || key === 'hemcyst') view = 'cyst'; need = { normal: [['ENDO', 0.8], ['UTERUS', 6]], iud: [['IUD', 0.2]], fibroid: [['FIB', 3]], cyst: [['CYST', 8]], hemcyst: [['CYST', 6]], torsion: [['OVR', 8]] }[key]; if (key === 'normal') avoid = ['CYST', 'FIB', 'IUD']; }
else {
c.stage = 't2'; c.bladder = 'half'; c.ga = P([20, 24, 28, 32]);
if (kind === 'lie') { key = P(['cephalic', 'cephalic', 'breech', 'transverse']); c.lie = key; if (key === 'transverse') c.ga = P([20, 24, 28]); c.placenta = P(['anterior', 'fundal', 'posterior']); view = 'os'; need = key === 'cephalic' ? [['FHEAD', 0.6], ['CERVIX', 1]] : key === 'breech' ? [[['FBODY', 'FLIMB'], 2.5], ['CERVIX', 1]] : [['AMNI', 4], ['CERVIX', 1]]; if (key === 'breech') avoid = ['FHEAD']; }
if (kind === 'os') { key = P(['previa', 'low', 'clear']); c.placenta = key === 'clear' ? P(['anterior', 'posterior', 'fundal']) : key; c.lie = P(['cephalic', 'breech']); view = 'os'; need = key === 'clear' ? [['CERVIX', 1.2]] : [['CERVIX', 1.2], ['PLAC', 4]]; }
if (kind === 'fluid') { key = P(['low', 'normal', 'high']); c.fluid = { low: 'oligo', normal: 'normal', high: 'poly' }[key]; c.lie = P(['cephalic', 'breech']); c.placenta = P(['anterior', 'posterior', 'fundal']); view = 'pocket'; need = [['AMNI', 0.5]]; }
}
var cs = {}; for (var k in _ga) cs[k] = _ga[k]; for (k in c) cs[k] = c[k];
Ob.setCase(cs); cs = Ob.getCase();
 
var T = Ob.truth();
if (kind === 'os') key = T.os < 1 ? 'previa' : T.os < 20 ? 'low' : 'clear';
if (kind === 'fluid') { key = C.fluidClass(T.dvp.mm); if (Math.abs(T.dvp.mm - 20) < 2 || Math.abs(T.dvp.mm - 80) < 5) return null; }
if (kind === 'lie') key = cs.lie;
if (kind === 'early' && key === 'epl' && !(T.crl >= 7 && T.fhr === 0) && !(T.msd >= 25 && !Ob.model().emb.length)) return null;
var _b1 = shot(view); if (!_b1) return null;
var D = _b1.depth, pose = TTE.pose(_b1.window, _b1.state), r = Echo.raster(pose, D, D / 180), _m = Echo.areas(r);
var ok = need.every(function (n) { return area(_m, Array.isArray(n[0]) ? n[0] : [n[0]]) >= n[1]; }) && avoid.every(function (a) { return (_m[a] || 0) < 0.02; });
if (!ok) return null;
return { kind: kind, title: KINDS[kind].title, ask: KINDS[kind].ask, opts: KINDS[kind].opts, key: key, why: KINDS[kind].why[key], cs: cs, window: _b1.window, state: _b1.state, depth: D, areas: _m, truth: T };
}
 
function shot(view) {
var m = Ob.model(), v;
if (view === 'adm' || view === 'cyst') {
var e = view === 'adm' ? m.adm : m.cyst; if (!e) return null;
v = { id: '_' + view, window: 'tv', scoreDepth: 90, tolA: [8, 4, 2], when: function () { return true; }, def: function () { return { anchor: view === 'adm' && e.y ? Z$.V.lerp(e.y.c, e.c, 0.3) : e.c }; }, req: view === 'adm' ? ['ADM', 'ADY'] : ['CYST'], bonus: ['OVR', 'UTERUS'], want: { ADM: 1.2, ADY: 0.08, CYST: 9, OVR: 1.5, UTERUS: 3 } };
var s = Views.solve(v); return { window: 'tv', state: s.state, depth: 90 };
}
v = Views.BY[view]; if (!Views.applicable(v)) return null; var c = Views.canon(view), sc = Views.score(view, c.state); if (!sc.pass) return null;
return { window: v.window, state: c.state, depth: Views.depthOf(v) };
}
function item(kind, _s, tries) { var i, it; for (i = 0; i < (tries || 8); i++) { it = make(kind, _s); if (it) return it; } return null; }
function plan(_s) { var p = PLAN.slice(), i, j, t; for (i = p.length - 1; i > 0; i--) { j = Math.floor((_s || Math.random)() * (i + 1)); t = p[i]; p[i] = p[j]; p[j] = t; } return p; }
function judge(it, ans) { return { ok: ans === it.key, key: it.key, text: it.why }; }
Z$.Reading = { KINDS: KINDS, PLAN: PLAN, make: make, item: item, plan: plan, judge: judge, shot: shot };
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
if (!_d.document) return;  
var Z$ = _d.Z$, V = Z$.V, _f = Z$.Body, TTE = Z$.TTE, P = _f.P, DEG = V.DEG;
var _kA = 'http://www.w3.org/2000/svg';
var WIN_LABEL = { ruq: 'Right flank', pelvis: 'Suprapubic', abdomen: 'Pregnant abdomen', tv: 'Transvaginal' };
var WIN_SHORT = { ruq: 'RUQ', pelvis: 'Pelvis', abdomen: 'Abdomen', tv: 'TV' };
function _ma(w, st) { var q = skin(w, st.u, st.v); return q ? q.p[2] : st.v; }  
function _l9(w, z) { return TTE.WINDOWS[w].cavity ? z + 407 : z; }
function windowsNow() { return Z$.Ob.getCase().stage === 't2' ? ['abdomen'] : ['pelvis', 'ruq', 'tv']; }
var POS_LABEL = { supine: 'Supine', trend: 'Trendelenburg' };
function _c(tag, _ce, _hw) {
var e = document.createElementNS(_kA, tag);
for (var k in _ce) e.setAttribute(k, _ce[k]);
if (_hw) _hw.appendChild(e);
return e;
}
function pts(list) { return list.map(function (p) { return p[0].toFixed(1) + ',' + (-p[1]).toFixed(1); }).join(' '); }
function _bF(a) { return ((a + 180) % 360 + 360) % 360 - 180; }
function _bm(x, a, b) { return x < a ? a : x > b ? b : x; }
function indicatorSay(i, short) {
var ax = [
{ k: Math.abs(i[2]), s: i[2] > 0 ? 'head' : 'feet' },
{ k: Math.abs(i[1]), s: i[1] > 0 ? 'anterior' : 'posterior' },
{ k: Math.abs(i[0]), s: i[0] > 0 ? (short ? 'pt. left' : "patient's left") : (short ? 'pt. right' : "patient's right") }
].sort(function (a, b) { return b.k - a.k; });
return ax[1].k > 0.45 ? ax[0].s + ' + ' + ax[1].s : ax[0].s;
}
 
function skin(w, u, v) { return _f.surface(u, v, TTE.WINDOWS[w]); }
function uForPhi(w, phi, v) {
var W = TTE.WINDOWS[w], lo = W.u[0], hi = W.u[1];
function _e7(u) { var s = skin(w, u, v); return s ? s.phi : null; }
var pLo = _e7(lo), pHi = _e7(hi);
if (pLo == null || pHi == null) return null;
var _eH = pHi > pLo;
if (_eH ? phi <= pLo : phi >= pLo) return lo;
if (_eH ? phi >= pHi : phi <= pHi) return hi;
for (var k = 0; k < 40; k++) {
var mid = (lo + hi) / 2, _e8 = _e7(mid);
if (_e8 == null) return null;
if (_eH ? _e8 < phi : _e8 > phi) lo = mid; else hi = mid;
}
return (lo + hi) / 2;
}
var _bI = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
function _cH(E, n) {
var ax = E.ax || _bI, r = E.r, c = E.c, out = [], k, i;
for (k = 0; k < (n || 40); k++) {
var a = 2 * Math.PI * k / (n || 40), _b = Math.cos(a), _e = Math.sin(a);
var w = [], h = 0;
for (i = 0; i < 3; i++) { w[i] = ax[i][0] * _b + ax[i][2] * _e; h += r[i] * r[i] * w[i] * w[i]; }
h = Math.sqrt(h) || 1e-9;
var px = c[0], _u = c[2];
for (i = 0; i < 3; i++) { var t = r[i] * r[i] * w[i] / h; px += ax[i][0] * t; _u += ax[i][2] * t; }
out.push([px, _u]);
}
return out;
}
function _lp(test, v, _hV) {
var b = _f.by(v), cx = P.X0, cy = P.YC, seed = null, _aM, _aN;
if (_hV) { var _n = _hV(v); if (_n && test(_n[0], _n[1], v)) seed = _n; }
for (_aM = -0.9; _aM <= 0.9 && !seed; _aM += 0.1) for (_aN = -0.9; _aN <= 0.9; _aN += 0.1) {
var x = cx + P.AX * _aM, y = cy + b * _aN;
if (test(x, y, v)) { seed = [x, y]; break; }
}
if (!seed) return null;
var out = [], n = 28;
for (var k = 0; k < n; k++) {
var a = 2 * Math.PI * k / n, _b = Math.cos(a), dy = Math.sin(a);
var lo = 0, hi = 4;
while (hi < 260 && test(seed[0] + _b * hi, seed[1] + dy * hi, v)) { lo = hi; hi *= 1.7; }
if (hi >= 260) hi = 260;
for (var s = 0; s < 14; s++) { var m = (lo + hi) / 2; if (test(seed[0] + _b * m, seed[1] + dy * m, v)) lo = m; else hi = m; }
out.push([seed[0] + _b * lo, seed[1] + dy * lo]);
}
return out;
}
function _cN(names) {
var X = Z$.Anatomy.SIDX, set = {}; names.forEach(function (n) { if (X[n] != null) set[X[n]] = 1; });
return function (x, y, z) { var c = Z$.Ob.classify(x, y, z); return c && !!set[c & 255]; };
}
var _eG = ['UTERUS', 'UTERUS_W', 'ENDO', 'CAVF', 'GSAC', 'GSAC_W', 'YOLK', 'YOLK_W', 'EMB', 'EMB_W', 'EHRT', 'AMN', 'SCH', 'MOLE', 'MOLE_S', 'FIB', 'FIB_W', 'IUD', 'PLAC', 'PLAC_S', 'AMNI', 'CORD', 'CORD_S',
'FHEAD', 'FBRAIN', 'FALX', 'CSP', 'THAL', 'LVENT', 'FFACE', 'CEREB', 'FBODY', 'FSPINE', 'FRIBS', 'FLUNG', 'FHRT', 'FCHAM', 'FLIVER', 'FSTOM', 'FUV', 'FBLAD', 'FKID', 'FEMUR', 'FLIMB', 'FLONG'];
var _go = _eG.slice(_eG.indexOf('FHEAD'));
function _lM() {
var Ob = Z$.Ob, U = Ob.uterus(), a = [], b = [], _n, p;
for (_n = 0.015; _n < 1; _n += 0.035) { p = Ob.surfPt(_n, Math.PI / 2, 0); a.push([p[0], p[2]]); p = Ob.surfPt(_n, -Math.PI / 2, 0); b.push([p[0], p[2]]); }
if (U.retro) return null;
return a.concat(b.reverse());
}
function _hu() {
var _cA = Z$.Abdomen.organs(), Ob = Z$.Ob, M = Ob.model(), f = Ob.fetus(), bl = Ob.bladder(), U = Ob.uterus(), mid = Ob.onU(0.5), list = [
{ id: 'LIVER', name: f ? '' : 'liver', cls: 'liver ctx', ell: [P.liver, P.liverL, P.liverR2], test: function (x, y, z) { return _f.insideLiver(x, y, z); } },
{ id: 'RKID', name: f ? '' : 'R kidney', cls: 'kidney ctx', dy: 30, ell: [_cA.RKID], anchor: _cA.RKID.c, test: _cN(['RKID', 'RKID_S', 'RKID_C']), seed: function (v) { return Math.abs(v - _cA.RKID.c[2]) < 50 ? [_cA.RKID.c[0], _cA.RKID.c[1]] : null; } }];
list.push({ id: 'BLADDER', name: 'bladder', cls: 'bladder', dy: f ? 22 : 14, anchor: bl.c, front: _cH({ c: bl.c, r: bl.r }, 32), test: _cN(['BLADDER', 'BLADDER_W']), seed: function () { return [bl.c[0], bl.c[1]]; } });
list.push({ id: 'UTERUS', name: f ? '' : 'uterus', cls: 'uterus', dy: -2, anchor: mid, front: _lM() || _cH({ c: mid, r: [U.W, U.D, U.C.L * 0.35] }, 32), test: _cN(_eG), seed: function (v) { return [mid[0], mid[1]]; } });
if (M.ovR) [M.ovR, M.ovL].forEach(function (_a, k) { list.push({ id: k ? 'OVL' : 'OVR', name: k ? 'L ovary' : 'R ovary', cls: 'ovary', dy: 3, anchor: [_a.c[0] + (k ? 30 : -30), _a.c[1], _a.c[2]], front: _cH({ c: _a.c, ax: _a.a, r: _a.r }, 28), test: _cN(k ? ['OVL', 'OVL_S'] : ['OVR', 'OVR_S', 'CYST', 'CYST_W']), seed: function (v) { return Math.abs(v - _a.c[2]) < 12 ? [_a.c[0], _a.c[1]] : null; } }); });
if (f) {
var t, tr = [], tl = [], R; for (t = 0.02; t < 1; t += 0.06) { R = t < 0.1 ? 0.7 : t > 0.88 ? 0.7 : 1; var a = f.at(t, R, 0), b = f.at(t, -R, 0); if (Math.abs(f.A[1]) > 0.7) { a = f.at(t, 0, R); b = f.at(t, 0, -R); } tr.push([a[0], a[2]]); tl.push([b[0], b[2]]); }
list.push({ id: 'FETUS', name: 'fetus', cls: 'fetus', dy: 4, anchor: f.ac0, front: tr.concat(tl.reverse()), test: _cN(_go), seed: function (v) { return null; } });
list.push({ id: 'HEAD', name: 'head', cls: 'fetus', dy: 4, anchor: f.Hc, front: _cH({ c: f.Hc, ax: [f.C, f.A, f.L], r: [f.sC, f.sA, f.sL] }, 32), test: function () { return false; } });
}
return list;
}
function circle(cx, cz, r, n) { var out = []; for (var k = 0; k < n; k++) { var a = 2 * Math.PI * k / n; out.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); } return out; }
 
function _l6(_fA, seed, n) {
if (!_fA(seed[0], seed[1])) return null;
var out = [];
for (var k = 0; k < n; k++) {
var a = 2 * Math.PI * k / n, _b = Math.cos(a), dy = Math.sin(a), lo = 0, hi = 4;
while (hi < 260 && _fA(seed[0] + _b * hi, seed[1] + dy * hi)) { lo = hi; hi *= 1.7; }
if (hi >= 260) hi = 260;
for (var s = 0; s < 14; s++) { var m = (lo + hi) / 2; if (_fA(seed[0] + _b * m, seed[1] + dy * m)) lo = m; else hi = m; }
out.push([seed[0] + _b * lo, seed[1] + dy * lo]);
}
return out;
}
function _ci() { return JSON.stringify(Z$.Ob.getCase()); }
 
function TorsoUI(host, app) {
this.app = app; this.host = host;
var X0 = P.X0, AX = P.AX;
var _iy = -30, _l3 = P.zPubis - 34;
var vb = [X0 - AX - 58, -_iy - 16, 2 * AX + 116, (_iy - _l3) + 32].map(function (n) { return Math.round(n); });
this.vb = vb;  
var svg = this.svg = _c('svg', { viewBox: vb.join(' '), class: 'torso-svg', role: 'img', 'aria-label': 'The torso from the front, with the probe windows, the uterus and what is in it, and the probe' });
host.appendChild(svg);
var defs = _c('defs', {}, svg);
var m = _c('marker', { id: 'aimHead', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, defs);
_c('path', { d: 'M0 0 L10 5 L0 10 z', class: 'aim-head' }, m);
this.gBody = _c('g', { class: 'body' }, svg);
this.gOrgans = _c('g', { class: 'organs' }, svg);
this.gWins = _c('g', { class: 'windows' }, svg);
this.gProbe = _c('g', { class: 'probe' }, svg);
this.drawBody();
this.drawOrgans();
this.drawWindows();
this.drawProbe();
this.bindPointer();
}
TorsoUI.prototype.drawBody = function () {
var g = this.gBody, X0 = P.X0, AX = P.AX, k, side, d, z;
 
 
var outline = [[X0 - AX, -18], [X0 - AX, P.zPubis + 28], [X0 - AX * 0.72, P.zPubis], [X0 + AX * 0.72, P.zPubis], [X0 + AX, P.zPubis + 28], [X0 + AX, -18]];
_c('polygon', { points: pts(outline), class: 'skin' }, g);
 
var ribs = [];
for (k = 0; k < P.ribN; k++) for (side = -1; side <= 1; side += 2) {
var run = [];
for (d = P.sternHalf; d <= AX; d += 4) {
z = P.ribZ0 - k * P.ribPitch - P.ribSlope * d;
if (z < _f.costalMargin(d) || z > -18) { if (run.length > 1) ribs.push(run); run = []; continue; }
run.push([X0 + side * d, z]);
}
if (run.length > 1) ribs.push(run);
}
ribs.forEach(function (run) { _c('polyline', { points: pts(run), class: 'rib-edge' }, g); });
ribs.forEach(function (run) { _c('polyline', { points: pts(run), class: 'bone rib' }, g); });
 
_c('rect', { x: X0 - P.sternHalf, y: 18, width: 2 * P.sternHalf, height: -18 - P.xiphoid, rx: 7, class: 'bone sternum' }, g);
_c('path', { d: 'M' + (X0 - 9) + ' ' + (-P.xiphoid) + ' L' + X0 + ' ' + (-P.xiphoid + 18) + ' L' + (X0 + 9) + ' ' + (-P.xiphoid) + ' z', class: 'bone sternum' }, g);
 
var cm = [];
for (d = 0; d <= AX; d += 6) cm.push([X0 - d, _f.costalMargin(d)]);
_c('polyline', { points: pts(cm.slice().reverse().concat(cm.map(function (p) { return [2 * X0 - p[0], p[1]]; }).slice(1))), class: 'costal' }, g);
 
var _aT = P.pubis, _dn = P.ilium;
_c('rect', { x: X0 - 16, y: -_aT.z[1], width: 32, height: _aT.z[1] - _aT.z[0], rx: 5, class: 'bone sternum' }, g);
[-1, 1].forEach(function (s) {
 
 
var x0 = X0 + s * AX * Math.sin(_dn.deg[0] * DEG), x1 = X0 + s * AX;
_c('polyline', { points: pts([[x0, _dn.z[0]], [x1, _dn.z[1]]]), class: 'bone thin' }, g);
_c('polyline', { points: pts([[x0, _dn.z[0]], [X0 + s * 26, _aT.z[1] - 4]]), class: 'bone thin' }, g);
});
 
_c('line', { x1: X0, y1: -P.xiphoid + 18, x2: X0, y2: -(P.zPubis + 24), class: 'midline' }, g);
_c('circle', { cx: X0, cy: 200, r: 3.5, class: 'navel' }, g);
var t1 = _c('text', { x: X0 + 8, y: 203, class: 'tag' }, g); t1.textContent = 'umbilicus';
var t2 = _c('text', { x: X0 + 12, y: -P.xiphoid + 2, class: 'tag' }, g); t2.textContent = 'xiphoid';
var _fy = _c('text', { x: X0 + 22, y: -_aT.z[1] + 4, class: 'tag' }, g); _fy.textContent = 'pubis';
 
var rl = _c('text', { x: X0 - P.AX + 4, y: 12, class: 'tag side-tag' }, g); rl.textContent = "patient's right";
var _ki = _c('text', { x: X0 + P.AX - 4, y: 12, class: 'tag side-tag', 'text-anchor': 'end' }, g); _ki.textContent = "patient's left";
this.posTag = _c('text', { x: X0 - P.AX + 4, y: -P.zPubis + 24, class: 'tag' }, g);
this.posTag.textContent = '';
};
TorsoUI.prototype.drawOrgans = function () {
var g = this.gOrgans, sig = _ci();
if (this.organSig === sig) return;
this.organSig = sig;
while (g.firstChild) g.removeChild(g.firstChild);
_hu().forEach(function (_a) {
if (_a.front) { if (_a.front.length) _c('polygon', { points: pts(_a.front), class: 'organ ' + _a.cls }, g); }
else _a.ell.forEach(function (E) { if (E) _c('polygon', { points: pts(_cH(E, 40)), class: 'organ ' + _a.cls }, g); });
var c = _a.anchor || (_a.ell && _a.ell[0] && _a.ell[0].c);
if (c && _a.name) { var t = _c('text', { x: c[0], y: -c[2] + (_a.dy || 0), class: 'organ-lbl' + (/ctx/.test(_a.cls) ? ' ctx' : ''), 'text-anchor': 'middle' }, g); t.textContent = _a.name; }
});
};
TorsoUI.prototype.drawWindows = function () {
var self = this, g = this.gWins, X0 = P.X0, AX = P.AX;
this.winEls = {};
while (g.firstChild) g.removeChild(g.firstChild);
this.stageSig = windowsNow().join();
windowsNow().forEach(function (w) {
var W = TTE.WINDOWS[w], r;
if (W.cavity) {
r = _c('rect', { x: X0 - 26, y: -P.zPubis + 6, width: 52, height: 15, rx: 7, class: 'win', 'data-win': w }, g);
var _b4 = _c('text', { x: X0 + 32, y: -P.zPubis + 17, class: 'win-lbl' }, g); _b4.textContent = WIN_LABEL[w];
} else if (!W.side || W.side === 'front') {
r = _c('rect', { x: W.u[0] - 7, y: -W.v[1] - 7, width: W.u[1] - W.u[0] + 14, height: W.v[1] - W.v[0] + 14, rx: 9, class: 'win', 'data-win': w }, g);
var t = _c('text', { x: W.u[1] + 10, y: -W.v[0] + 18, class: 'win-lbl' }, g);
t.textContent = WIN_LABEL[w];
if (w === 'abdomen') { t.setAttribute('x', X0); t.setAttribute('y', -W.v[1] - 12); t.setAttribute('text-anchor', 'middle'); }
} else {
var s = W.side === 'right' ? -1 : 1, x = X0 + s * AX;
r = _c('rect', { x: x - (s < 0 ? 0 : 22), y: -W.v[1], width: 22, height: W.v[1] - W.v[0], rx: 7, class: 'win flank', 'data-win': w }, g);
var t2 = _c('text', { x: x - s * 8, y: -W.v[1] - 8, class: 'win-lbl', 'text-anchor': s < 0 ? 'start' : 'end' }, g);
t2.textContent = WIN_LABEL[w];
}
r.setAttribute('tabindex', '0'); r.setAttribute('role', 'button');
r.setAttribute('aria-label', WIN_LABEL[w] + ' window: tap to put the probe there');
self.winEls[w] = r;
});
};
TorsoUI.prototype.drawProbe = function () {
var g = this.gProbe, R = TTE.PROBE.R, half = TTE.PROBE.fov / 2 * DEG, hl = R * Math.sin(half);
this.aim = _c('line', { x1: 0, y1: 0, x2: 0, y2: 0, class: 'aim', 'marker-end': 'url(#aimHead)' }, g);
this.gRot = _c('g', {}, g);
this.ring = _c('circle', { cx: 0, cy: 0, r: hl + 9, class: 'ring' }, this.gRot);
this.gFoot = _c('g', {}, this.gRot);
 
 
_c('rect', { x: -hl - 4, y: -14, width: 2 * hl + 8, height: 28, rx: 8, fill: 'transparent', class: 'foot-grab' }, this.gFoot);
_c('rect', { x: -hl, y: -7.5, width: 2 * hl, height: 15, rx: 5, class: 'foot' }, this.gFoot);
_c('line', { x1: -hl + 6, y1: 0, x2: hl - 12, y2: 0, class: 'foot-line' }, this.gFoot);
this.indDot = _c('ellipse', { cx: hl - 6, cy: 0, rx: 2.8, ry: 2.8, class: 'indicator' }, this.gFoot);  
this.knob = _c('circle', { cx: hl + 9, cy: 0, r: 7, class: 'knob' }, this.gFoot);  
this.gFoot.setAttribute('tabindex', '0'); this.gFoot.setAttribute('role', 'img');
this.gFoot.setAttribute('aria-label', 'Probe footprint. Drag up and down to slide along the body; drag the knob to rotate.');
this.gOut = _c('g', { class: 'ind-out' }, this.gRot);
_c('circle', { cx: 0, cy: 0, r: 8.5, class: 'ind-ring' }, this.gOut);
this.outDot = _c('circle', { cx: 0, cy: 0, r: 3.4, class: 'ind-fill' }, this.gOut);
this.outX1 = _c('line', { x1: -5.6, y1: -5.6, x2: 5.6, y2: 5.6, class: 'ind-x' }, this.gOut);
this.outX2 = _c('line', { x1: -5.6, y1: 5.6, x2: 5.6, y2: -5.6, class: 'ind-x' }, this.gOut);
this.gOut.style.display = 'none';
this.indLbl = _c('text', { x: 0, y: 0, class: 'tag ind-lbl', 'text-anchor': 'middle' }, g);
this.indNote = _c('text', { x: 0, y: 0, class: 'tag ind-lbl ind-note', 'text-anchor': 'middle' }, g);
};
TorsoUI.prototype.place = function (t, cx, cy) {
var vb = this.vb, x0 = vb[0] + 8, x1 = vb[0] + vb[2] - 8, y1 = vb[1] + vb[3] - 4;
var w = 0;
try { w = t.getComputedTextLength(); } catch (e) { }
var half = w / 2;
t.setAttribute('x', _bm(cx, x0 + half, Math.max(x0 + half, x1 - half)).toFixed(1));
t.setAttribute('y', Math.min(cy, y1).toFixed(1));
};
TorsoUI.prototype.update = function (pose) {
var app = this.app, st = app.state, w = app.win, self = this, _aW = TTE.WINDOWS[w];
if (!pose) pose = TTE.pose(w, st);
var pos = TTE.position();
this.drawOrgans();
if (this.stageSig !== windowsNow().join()) this.drawWindows();
Object.keys(this.winEls).forEach(function (k) { self.winEls[k].classList.toggle('active', k === w); });
var s = skin(w, st.u, st.v), x = s ? s.p[0] : st.u, _cc = s ? s.p[2] : st.v; if (_aW.cavity) _cc = P.zPubis - 14;
this.gRot.setAttribute('transform', 'translate(' + x.toFixed(1) + ',' + (-_cc).toFixed(1) + ')' + (_aW.cavity ? ' scale(0.42)' : ''));
if (pose) {
var flank = !!(_aW.side && _aW.side !== 'front'), _fu = _aW.side === 'left' ? -1 : 1;
var px = flank ? _fu * pose.i[1] : pose.i[0], _u = pose.i[2], out = flank ? pose.i[0] : pose.i[1];
var _eK = Math.hypot(px, _u);
var ang = _eK >= 0.3 || this.lastAng == null ? Math.atan2(_u, px) / DEG : this.lastAng;  
this.lastAng = ang;
 
var sx = Math.max(0.3, Math.min(1, _eK / 0.7));
this.gFoot.setAttribute('transform', 'rotate(' + (-ang).toFixed(1) + ') scale(' + sx.toFixed(3) + ',1)');
this.indDot.setAttribute('rx', (2.8 / sx).toFixed(2));
var _df = !flank && Math.abs(out) > _eK;
this.gOut.style.display = _df ? '' : 'none';
this.indDot.style.opacity = _df ? 0 : 1;
if (_df) {
var toward = out > 0;  
this.outDot.style.display = toward ? '' : 'none';
this.outX1.style.display = this.outX2.style.display = toward ? 'none' : '';
this.gOut.setAttribute('aria-label', 'indicator pointing ' + (toward ? 'anteriorly, toward you' : 'posteriorly, away from you'));
}
this.indLbl.textContent = 'indicator → ' + indicatorSay(pose.i);
var _b5 = document.getElementById('unrollNote');
if (_b5) { _b5.hidden = !flank; _b5.textContent = flank ? 'The flank is drawn unrolled: up is the head, and toward the middle of the body is the front — ' + (_aW.side === 'left' ? 'front is on the left of the drawing, back on the right.' : 'front is on the right of the drawing, back on the left.') : ''; }
this.indNote.textContent = _df ? (out > 0 ? '(toward you, out of this page)' : '(away from you, into this page)') : '';
this.place(this.indLbl, x, -_cc + (_aW.cavity ? 20 : 34));
this.place(this.indNote, x, -_cc + (_aW.cavity ? 20 : 47)); if (_aW.cavity) this.indNote.textContent = '';
var k = 58, nx = pose.n[0], nz = pose.n[2];
this.aim.setAttribute('x1', x); this.aim.setAttribute('y1', -_cc);
this.aim.setAttribute('x2', x + nx * k); this.aim.setAttribute('y2', -(_cc + nz * k));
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
TorsoUI.prototype.bindPointer = function () {
var self = this, app = this.app, svg = this.svg, drag = null;
function anterior(w) { var W = TTE.WINDOWS[w]; return !W.side || W.side === 'front'; }
svg.addEventListener('pointerdown', function (e) {
if (app.locked) return;
var t = e.target, m = self.mm(e), st = app.state;
var _hA = app.pointerLocked && app.pointerLocked() && !app.locked;
if (t === self.knob || t === self.ring) {
if (_hA) return;
var s = skin(app.win, st.u, st.v), cx = s ? s.p[0] : st.u, cz = TTE.WINDOWS[app.win].cavity ? P.zPubis - 14 : st.v;
drag = { kind: 'rotate', rot0: st.rot, a0: Math.atan2(m.z - cz, m.x - cx) / DEG, cx: cx, cz: cz };
} else if (self.gFoot.contains(t)) {
if (_hA) return;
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
var a = Math.atan2(m.z - drag.cz, m.x - drag.cx) / DEG, _jj = _bF(a - drag.a0);
drag.rot0 = _bF(drag.rot0 + _jj); drag.a0 = a;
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
function RingUI(host, app) {
this.app = app; this.host = host;
var svg = this.svg = _c('svg', { viewBox: "-215 -212 430 378", class: "ring-svg", role: 'img', 'aria-label': 'Cross-section of the body at the probe, seen from above' });
host.appendChild(svg);
this.gBody = _c('g', { class: 'body' }, svg);
this.outline = _c('polygon', { points: '', class: 'skin' }, this.gBody);
this.spine = _c('circle', { cx: 0, cy: 0, r: 20, class: 'bone' }, this.gBody);
this.frontLbl = null; var fr = this.frontLbl = _c('text', { x: 0, y: -P.BY - 14, class: 'tag', 'text-anchor': 'middle' }, this.gBody); fr.textContent = 'front';
var _iN = _c('text', { x: 0, y: P.BY + 26, class: 'tag', 'text-anchor': 'middle' }, this.gBody); _iN.textContent = 'back';
var _k9 = _c('text', { x: -P.AX - 36, y: 4, class: 'tag side-tag', 'text-anchor': 'middle' }, this.gBody); _k9.textContent = 'right';
var lt = _c('text', { x: P.AX + 36, y: 4, class: 'tag side-tag', 'text-anchor': 'middle' }, this.gBody); lt.textContent = 'left';
var _bb = _c('text', { x: 0, y: 0, class: 'tag', 'text-anchor': 'middle' }, this.gBody); _bb.textContent = 'spine'; this.spineLbl = _bb;
this.gOrgans = _c('g', { class: 'organs' }, svg);
this.gWins = _c('g', { class: 'windows' }, svg);
this.arcs = {};
var self = this;
['pelvis', 'abdomen', 'ruq'].forEach(function (w) { self.arcs[w] = _c('path', { d: '', class: 'ring-win', 'data-win': w }, self.gWins); });
this.gProbe = _c('g', { class: 'probe' }, svg);
this.beam = _c('line', { x1: 0, y1: 0, x2: 0, y2: 0, class: 'aim' }, this.gProbe);
this.ind = _c('line', { x1: 0, y1: 0, x2: 0, y2: 0, class: 'ind-arm', 'marker-end': 'url(#indHead)' }, this.gProbe);
var defs = _c('defs', {}, svg);
var m = _c('marker', { id: 'indHead', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 4.5, markerHeight: 4.5, orient: 'auto-start-reverse' }, defs);
_c('path', { d: 'M0 0 L10 5 L0 10 z', class: 'ind-head' }, m);
this.dot = _c('circle', { cx: 0, cy: 0, r: 9, class: 'ring-dot' }, this.gProbe);
this.indLbl = _c('text', { x: 0, y: 0, class: 'tag ind-lbl', 'text-anchor': 'middle' }, this.gProbe);
this.bindPointer();
}
RingUI.prototype.pt = function (x, y) { return [x - P.X0, -(y - P.YC)]; };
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
RingUI.prototype.drawSliceOrgans = function (v) {
var sig = Math.round(v / 3) + '|' + _ci();
if (this.sliceSig === sig) return;
this.sliceSig = sig;
var g = this.gOrgans, self = this;
while (g.firstChild) g.removeChild(g.firstChild);
_hu().forEach(function (_a) {
var poly = _lp(_a.test, v, _a.seed);
if (!poly) return;
var d = poly.map(function (q) { var p = self.pt(q[0], q[1]); return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
_c('polygon', { points: d, class: 'organ ' + _a.cls }, g);
var cx = 0, cy = 0;
poly.forEach(function (q) { cx += q[0]; cy += q[1]; });
var _J = self.pt(cx / poly.length, cy / poly.length);
if (!_a.name) return;
var t = _c('text', { x: _J[0].toFixed(1), y: (_J[1] + 5).toFixed(1), class: 'organ-lbl' + (/ctx/.test(_a.cls) ? ' ctx' : ''), 'text-anchor': 'middle' }, g);
t.textContent = _a.name;
});
};
RingUI.prototype.update = function (pose) {
var app = this.app, st = app.state, w = app.win, self = this;
var v = st.v, _n = skin(w, st.u, v);
 
var _ht = [], a0; for (a0 = 0; a0 < 72; a0++) { var _aD = _f.surfaceAt((a0 * 5 - 180) * DEG, v), _r = this.pt(_aD.p[0], _aD.p[1]); _ht.push(_r[0].toFixed(1) + ',' + _r[1].toFixed(1)); }
this.outline.setAttribute('points', _ht.join(' '));
this.frontLbl.setAttribute('y', (-(_f.by(v) + _f.bulge(v)) - 12).toFixed(1));
 
var _ba = v < P.sacrumTop ? _f.sacrumFront(v) : _f.spineFront(v);
var _hU = -(_ba - 20 - P.YC);
this.spine.setAttribute('cy', _hU.toFixed(1));
this.spineLbl.setAttribute('y', (_hU + 38).toFixed(1));
this.drawSliceOrgans(v);
var ok = windowsNow(); Object.keys(self.arcs).forEach(function (k) { self.arcs[k].setAttribute('d', ok.indexOf(k) < 0 ? '' : self.arcPath(k, v)); self.arcs[k].classList.toggle('active', k === w); });
if (_n) {
var p = this.pt(_n.p[0], _n.p[1]);
this.dot.setAttribute('cx', p[0].toFixed(1)); this.dot.setAttribute('cy', p[1].toFixed(1));
if (pose) {
var L = 70;
this.beam.setAttribute('x1', p[0]); this.beam.setAttribute('y1', p[1]);
this.beam.setAttribute('x2', (p[0] + pose.n[0] * L).toFixed(1));
this.beam.setAttribute('y2', (p[1] - pose.n[1] * L).toFixed(1));
var _V = pose.i[0], _eL = pose.i[1], _gW = Math.hypot(_V, _eL);
var A = 52 * _gW;
this.ind.setAttribute('x1', p[0]); this.ind.setAttribute('y1', p[1]);
this.ind.setAttribute('x2', (p[0] + _V * A).toFixed(1));
this.ind.setAttribute('y2', (p[1] - _eL * A).toFixed(1));
this.ind.style.opacity = _gW < 0.12 ? 0 : 1;
var say = 'indicator → ' + indicatorSay(pose.i);
this.indLbl.textContent = say;
var _kn = p[0] + _V * (A + 30), _ko = p[1] - _eL * (A + 30) + 5, _bT = 0;
try { _bT = this.indLbl.getComputedTextLength(); } catch (e) { }
this.indLbl.setAttribute('text-anchor', 'middle');
this.indLbl.setAttribute('x', _bm(_kn, -207 + _bT / 2, Math.max(-207 + _bT / 2, 207 - _bT / 2)).toFixed(1));
this.indLbl.setAttribute('y', _bm(_ko, -200, 155).toFixed(1));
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
var _b = q.x, dy = -q.y;  
var phi = Math.atan2(_b / P.AX, dy / (_f.by(app.state.v) + (dy > 0 ? _f.bulge(app.state.v) : 0)));
var W = TTE.WINDOWS[app.win];
if (!W.side || W.side === 'front') {
app.set({ u: _bm(P.X0 + P.AX * Math.sin(phi), W.u[0], W.u[1]) });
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
if (app.pointerLocked && app.pointerLocked()) return;  
drag = true; svg.setPointerCapture(e.pointerId); app.beginInteraction(); from(e); e.preventDefault();
});
svg.addEventListener('pointermove', function (e) { if (drag) from(e); });
function end() { if (drag) { drag = false; app.endInteraction(); } }
svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
};
var _E = { skin: [226, 196, 172], fat: [240, 220, 180], muscle: [196, 120, 108], bone: [238, 232, 214], gas: [190, 190, 196], fluid: [40, 92, 150], urine: [214, 190, 70], ut: [206, 112, 118], endo: [240, 176, 170], cerv: [190, 92, 110], ov: [226, 164, 90], plac: [150, 58, 72], amn: [120, 178, 214], fetus: [244, 206, 178], fbone: [250, 248, 240], org: [170, 120, 100], soft: [228, 206, 190], blood: [196, 60, 60], ff: [180, 30, 40] };
function _lF(code) {
var A = Z$.Anatomy, m = code >> 8, n = A.SIDS[code & 255] || '', M = Z$.Ob.M;
if (!code) return null;
if (n.indexOf('FF_') === 0 || n === 'CLOTP') return _E.ff;
if (n.indexOf('BLADDER') === 0) return _E.urine; if (n === 'AMNI') return _E.amn; if (n.indexOf('PLAC') === 0) return _E.plac;
if (m === M.FBONE) return _E.fbone; if (_go.indexOf(n) >= 0 || n === 'EMB' || n === 'EMB_W' || n === 'EHRT' || n.indexOf('CORD') === 0) return _E.fetus;
if (n.indexOf('CERVIX') === 0 || n === 'VAGINA') return _E.cerv; if (n === 'ENDO' || n.indexOf('GSAC_W') === 0) return _E.endo; if (n.indexOf('UTERUS') === 0 || n.indexOf('FIB') === 0) return _E.ut;
if (n === 'GSAC' || n === 'YOLK' || n === 'CAVF' || n === 'CYST' || n === 'AMN') return _E.amn; if (n.indexOf('OV') === 0) return _E.ov; if (n.indexOf('AD') === 0 && n !== 'ADN') return _E.plac;
if (n === 'SKIN') return _E.skin; if (n === 'FAT') return _E.fat; if (n === 'MUSCLE' || n === 'PSOAS') return _E.muscle;
if (m === Z$.Anatomy.MAT.BONE) return _E.bone; if (m === Z$.Anatomy.MAT.AIR) return _E.gas; if (m === Z$.Anatomy.MAT.BLOOD || n === 'IVC' || n === 'DAO' || n === 'ILIAC') return _E.blood;
if (n.indexOf('LIVER') === 0 || n === 'LTIP' || n.indexOf('KID') === 1 || n.indexOf('SPLEEN') === 0) return _E.org;
return _E.soft;
}
function SideUI(host, app) {
this.app = app; this.host = host; var cv = this.cv = document.createElement('canvas'); cv.className = 'side-cv'; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', 'The body from the side, cut at the probe'); host.appendChild(cv);
this.img = document.createElement('canvas'); this.sig = ''; this.timer = 0;
}
SideUI.prototype.box = function () { var t2 = Z$.Ob.getCase().stage === 't2'; return t2 ? { y0: -118, y1: 190, z0: -424, z1: -70, px: 2.2 } : { y0: -118, y1: 112, z0: -424, z1: -248, px: 1.5 }; };
SideUI.prototype.paint = function (x) {
var b = this.box(), W = Math.round((b.y1 - b.y0) / b.px), H = Math.round((b.z1 - b.z0) / b.px), _am = new ImageData(W, H), i, j, A = Z$.Anatomy;
for (j = 0; j < H; j++) for (i = 0; i < W; i++) { var c = _lF(A.classify(x, b.y1 - (i + 0.5) * b.px, b.z1 - (j + 0.5) * b.px)), k = (j * W + i) * 4; if (c) { _am.data[k] = c[0]; _am.data[k + 1] = c[1]; _am.data[k + 2] = c[2]; _am.data[k + 3] = 255; } }
this.img.width = W; this.img.height = H; this.img.getContext('2d').putImageData(_am, 0, 0); this.b = b;
};
SideUI.prototype.update = function (pose) {
if (this.host.closest('[hidden]') || !pose) return; var self = this, x = Math.round(pose.tip[0] / 4) * 4, sig = _ci() + x;
if (sig !== this.sig) { clearTimeout(this.timer); if (!this.b || this.csig !== _ci()) { this.paint(x); this.sig = sig; this.csig = _ci(); } else this.timer = setTimeout(function () { self.paint(x); self.sig = sig; self.draw(self.pose); }, 160); }
this.pose = pose; this.draw(pose);
};
SideUI.prototype.draw = function (pose) {
var cv = this.cv, b = this.b, dpr = window.devicePixelRatio || 1, w = cv.clientWidth; if (!w || !b) return; var h = Math.round(w * (b.z1 - b.z0) / (b.y1 - b.y0));
if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + 'px'; }
var c = cv.getContext('2d'), s = w / (b.y1 - b.y0), X = function (p) { return (b.y1 - p[1]) * s; }, _b9 = function (p) { return (b.z1 - p[2]) * s; };
c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h); c.imageSmoothingEnabled = true; c.drawImage(this.img, 0, 0, w, h);
var R = pose.R, half = pose.fov / 2 * DEG, D = this.app.imgDepth, k, a, q; c.beginPath();
for (k = 0; k <= 20; k++) { a = -half + 2 * half * k / 20; q = V.comb(pose.apex, pose.n, Math.cos(a) * (R + D), pose.L, Math.sin(a) * (R + D)); if (k) c.lineTo(X(q), _b9(q)); else c.moveTo(X(q), _b9(q)); }
for (k = 20; k >= 0; k--) { a = -half + 2 * half * k / 20; q = V.comb(pose.apex, pose.n, Math.cos(a) * R, pose.L, Math.sin(a) * R); c.lineTo(X(q), _b9(q)); }
c.closePath(); c.fillStyle = 'rgba(227,154,18,.16)'; c.fill(); c.strokeStyle = 'rgba(20,20,20,.85)'; c.lineWidth = 3; c.stroke(); c.strokeStyle = '#f2ae2e'; c.lineWidth = 1.5; c.stroke();
var _gl = V.comb(pose.apex, pose.n, Math.cos(half) * R, pose.i, -Math.sin(half) * R), _dg = V.comb(pose.apex, pose.n, Math.cos(half) * R, pose.i, Math.sin(half) * R); c.strokeStyle = '#1c2026'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(_gl), _b9(_gl)); c.lineTo(X(_dg), _b9(_dg)); c.stroke();
c.fillStyle = '#f2ae2e'; c.beginPath(); c.arc(X(_dg), _b9(_dg), 4.5, 0, 2 * Math.PI); c.fill();
c.font = '600 10px system-ui, sans-serif'; c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.85)'; c.fillStyle = '#1c2026'; [['front', 5, h - 6, 'left'], ['back', w - 5, h - 6, 'right'], ['head', w - 5, 12, 'right']].forEach(function (t) { c.textAlign = t[3]; c.strokeText(t[0], t[1], t[2]); c.fillText(t[0], t[1], t[2]); });
};
 
function TiltPad(host, app) {
this.app = app;
var svg = this.svg = _c('svg', { viewBox: '0 0 100 100', class: 'pad-svg', role: 'slider', 'aria-label': 'Tilt pad: left-right rocks the beam toward the feet or the head, up-down fans the plane', tabindex: '0' });
host.appendChild(svg);
_c('rect', { x: 4, y: 4, width: 92, height: 92, rx: 10, class: 'pad-bg' }, svg);
_c('line', { x1: 50, y1: 8, x2: 50, y2: 92, class: 'pad-axis' }, svg);
_c('line', { x1: 8, y1: 50, x2: 92, y2: 50, class: 'pad-axis' }, svg);
[20, 35, 65, 80].forEach(function (p) {
_c('line', { x1: p, y1: 47, x2: p, y2: 53, class: 'pad-tick' }, svg);
_c('line', { x1: 47, y1: p, x2: 53, y2: p, class: 'pad-tick' }, svg);
});
var _dQ = _c('text', { x: 50, y: 15, class: 'pad-lbl', 'text-anchor': 'middle' }, svg); _dQ.textContent = 'fan';
var tr = _c('text', { x: 90, y: 46, class: 'pad-lbl', 'text-anchor': 'end' }, svg); tr.textContent = 'rock ▶';
var tl = _c('text', { x: 10, y: 46, class: 'pad-lbl' }, svg); tl.textContent = '◀ rock';
this.dot = _c('circle', { cx: 50, cy: 50, r: 7, class: 'pad-dot' }, svg);
var drag = false;
function from(e) {
var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; var p = pt.matrixTransform(svg.getScreenCTM().inverse());
var lim = TTE.WINDOWS[app.win].lim;
app.set({ rock: _bm((p.x - 50) / 42, -1, 1) * lim.rock, fan: _bm((50 - p.y) / 42, -1, 1) * lim.fan });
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
 
function PressGauge(host, app) {
this.app = app; this.host = host;
var svg = this.svg = _c('svg', { viewBox: '0 0 36 100', class: 'gauge-svg', role: 'slider', 'aria-label': 'Press: how hard the probe is pushed in above the pubis', tabindex: '0' });
host.appendChild(svg);
_c('rect', { x: 12, y: 6, width: 12, height: 84, rx: 6, class: 'gauge-bg' }, svg);
this.fill = _c('rect', { x: 12, y: 90, width: 12, height: 0, rx: 6, class: 'gauge-fill' }, svg);
this.handle = _c('rect', { x: 6, y: 84, width: 24, height: 10, rx: 4, class: 'gauge-handle' }, svg);
var drag = false;
function from(e) {
var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; var p = pt.matrixTransform(svg.getScreenCTM().inverse());
var W = TTE.WINDOWS[app.win]; if (!W.press) return;
app.set({ press: W.press[0] + _bm((90 - p.y) / 84, 0, 1) * (W.press[1] - W.press[0]) });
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
function keys(app) {
document.addEventListener('keydown', function (e) {
var t = e.target, tag = t && t.tagName;
if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'BUTTON' && e.key === ' ') || (t && t.isContentEditable)) return;
if (e.metaKey || e.ctrlKey || e.altKey) return;
var f = e.shiftKey ? 0.5 : 2, k = e.key, _gH = true;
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
case '1': case '2': case '3': var _it = windowsNow()[+k - 1]; if (_it) app.setWindow(_it); break;
case 'm': case 'M': if (app.toggleMmode) app.toggleMmode(); break;
case 'p': case 'P': if (app.togglePosition) app.togglePosition(); break;
case 'r': case 'R': app.resetProbe(); break;
case 'l': case 'L': if (app.toggleLabels) app.toggleLabels(); break;
case 'f': case 'F': if (app.keyFreeze) app.keyFreeze(); break;
case '[': case '-': if (app.nudgeDepth) app.nudgeDepth(-10); break;
case ']': case '=': if (app.nudgeDepth) app.nudgeDepth(10); break;
case ' ': if (app.keyFreeze) app.keyFreeze(); break;
default: _gH = false;
}
if (_gH) e.preventDefault();
});
}
Z$.TorsoUI = { TorsoUI: TorsoUI, RingUI: RingUI, SideUI: SideUI, windowsNow: windowsNow, TiltPad: TiltPad, PressGauge: PressGauge, keys: keys,
WIN_LABEL: WIN_LABEL, WIN_SHORT: WIN_SHORT, POS_LABEL: POS_LABEL, uForPhi: uForPhi,
indicatorSay: indicatorSay };
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
var Z$ = _d.Z$;
var _g2 = 'obsim.profiles.v1', _f6 = 'obsim.current.v1', GUEST = 'guest';
var _ju = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,24}$/i;
var _bU = null;  
function blank() { return { created: new Date().toISOString(), acquire: {}, measure: { n: 0, passed: 0, best: null, last: null }, identify: {}, explored: {}, rounds: [] }; }
function _cK() {
try { var s = localStorage.getItem(_g2); return s ? JSON.parse(s) : {}; } catch (e) { return _bU || (_bU = {}); }
}
function _dW(all) {
try { localStorage.setItem(_g2, JSON.stringify(all)); } catch (e) { _bU = all; }
}
function current() { try { return localStorage.getItem(_f6) || GUEST; } catch (e) { return GUEST; } }
function _fr(id) { try { localStorage.setItem(_f6, id); } catch (e) {   } }
var P = {
GUEST: GUEST,
valid: function (email) { return _ju.test(String(email || '').trim()); },
id: function () { return current(); },
isGuest: function () { return current() === GUEST; },
list: function () { return Object.keys(_cK()).filter(function (k) { return k !== GUEST; }).sort(); },
data: function () {
var all = _cK(), id = current();
if (!all[id]) { all[id] = blank(); _dW(all); }
if (!all[id].measure) all[id].measure = { n: 0, passed: 0, best: null, last: null };
return all[id];
},
update: function (_P) {
var all = _cK(), id = current();
if (!all[id]) all[id] = blank();
_P(all[id]);
_dW(all);
return all[id];
},
signIn: function (email) {
var id = String(email).trim().toLowerCase(), all = _cK();
if (!all[id]) {
all[id] = blank();
 
if (all[GUEST] && current() === GUEST) { var g = all[GUEST]; all[id] = g; all[id].created = new Date().toISOString(); delete all[GUEST]; }
}
_dW(all); _fr(id);
},
signOut: function () { _fr(GUEST); },
exportJSON: function () {
return JSON.stringify({ app: 'ObGyn POCUS Simulator', exported: new Date().toISOString(), profile: current(), data: P.data() }, null, 2);
},
erase: function () {
var all = _cK(), id = current();
delete all[id]; _dW(all); _fr(GUEST);
},
 
summary: function (views) {
var d = P.data(), stars = 0, passed = 0, idN = 0, idOK = 0;
views.forEach(function (v) {
var a = d.acquire[v.id]; if (a && a.best) { stars += a.best; passed++; }
var i = d.identify[v.id]; if (i) { idN += i.seen; idOK += i.correct; }
});
return { stars: stars, passed: passed, idN: idN, idOK: idOK };
}
};
Z$.Profile = P;
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
var Z$ = _d.Z$, FORM = 'view-feedback';
function isLocal() { return _d.location && _d.location.protocol === 'file:'; }
function _jw(p) {
var u = new URLSearchParams();
u.set('form-name', FORM);
u.set('viewId', p.viewId || '');
u.set('viewName', p.viewName || '');
u.set('mode', p.mode || '');
u.set('probeState', p.probeState || '');
u.set('result', p.result || '');
u.set('profile', p.profile || '');
u.set('comment', p.comment || '');
u.set('bot-field', '');
return u.toString();
}
function asText(p) {
return ['ObGyn POCUS Simulator — view feedback', 'View:   ' + p.viewName + ' [' + p.viewId + ']', 'Mode:   ' + p.mode,
'Probe:  ' + p.probeState, p.result ? 'Result: ' + p.result : '', 'When:   ' + new Date().toISOString(), '', p.comment].filter(Boolean).join('\n');
}
function copy(text) {
if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
return new Promise(function (_p, _kY) {
try { var t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); document.execCommand('copy'); document.body.removeChild(t); _p(); } catch (e) { _kY(e); }
});
}
function submit(p) {
if (isLocal()) return Promise.reject({ reason: 'local', message: 'Sending needs the published site — this copy is running from a file on your computer.' });
return fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: _jw(p) })
.then(function (r) { if (!r.ok) throw 0; return true; })
.catch(function () { throw { reason: 'unavailable', message: 'Could not send right now.' }; });
}
Z$.Feedback = { submit: submit, asText: asText, copy: copy, isLocal: isLocal, FORM: FORM };
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
var Z$ = _d.Z$ || (_d.Z$ = {});
var _da = Math.PI / 180, _fh = 180 / Math.PI;
 
function quatFromEuler(alpha, beta, gamma) {
var a = (alpha || 0) * _da / 2, b = (beta || 0) * _da / 2, g = (gamma || 0) * _da / 2;
var _9 = Math.cos(a), _ag = Math.sin(a), cb = Math.cos(b), _dH = Math.sin(b), _c7 = Math.cos(g), _k = Math.sin(g);
return [  
_dH * _9 * _c7 - cb * _ag * _k,
cb * _9 * _k + _dH * _ag * _c7,
cb * _ag * _c7 + _dH * _9 * _k,
cb * _9 * _c7 - _dH * _ag * _k
];
}
 
function adjustForScreen(q, _fn) {
var h = -(_fn || 0) * _da / 2, c = Math.cos(h), s = Math.sin(h);
return [  
q[0] * c + q[1] * s,
q[1] * c - q[0] * s,
q[2] * c + q[3] * s,
q[3] * c - q[2] * s
];
}
function matFromQuat(q) {
var x = q[0], y = q[1], z = q[2], w = q[3];
return [
1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y),
2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)
];
}
function matT(m) { return [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]]; }
function matMul(a, b) {
var _a = new Array(9);
for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++)
_a[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
return _a;
}
function _ja(x) { return x < -1 ? -1 : x > 1 ? 1 : x; }
 
function decompose(M) {
 
var n = [-M[1], -M[4], -M[7]], i = [M[0], M[3], M[6]];
 
var _bV = [n[0], n[2], -n[1]], _aa = [i[0], i[2], -i[1]];
var _eo = [_bV[1] * _aa[2] - _bV[2] * _aa[1], _bV[2] * _aa[0] - _bV[0] * _aa[2], _bV[0] * _aa[1] - _bV[1] * _aa[0]];
var fan = Math.asin(_ja(_eo[2]));
var rot = Math.atan2(-_eo[0], _eo[1]);
var _f5 = Math.cos(rot), sr = Math.sin(rot), _ba = Math.sin(fan), _i8 = Math.cos(fan);
var _bP = [_f5, sr, 0], n2 = [sr * _ba, -_f5 * _ba, _i8];
var rock = Math.atan2(-(_aa[0] * n2[0] + _aa[1] * n2[1] + _aa[2] * n2[2]),
_aa[0] * _bP[0] + _aa[1] * _bP[1] + _aa[2] * _bP[2]);
return { rot: rot * _fh, fan: fan * _fh, rock: rock * _fh };
}
function Tracker() {
this.q = null; this.M0T = null;
}
Tracker.prototype.feed = function (alpha, beta, gamma, _fn) {
if (alpha == null && beta == null && gamma == null) return;
this.q = adjustForScreen(quatFromEuler(alpha, beta, gamma), _fn);
if (!this.M0T) this.zero();  
};
Tracker.prototype.zero = function () {
if (this.q) this.M0T = matT(matFromQuat(this.q));
};
Tracker.prototype.read = function () {
if (!this.q || !this.M0T) return null;
return decompose(matMul(this.M0T, matFromQuat(this.q)));
};
Z$.Motion = { quatFromEuler: quatFromEuler, adjustForScreen: adjustForScreen, matFromQuat: matFromQuat,
matT: matT, matMul: matMul, decompose: decompose, Tracker: Tracker };
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
var Z$ = _d.Z$ || (_d.Z$ = {});
var _iT = [
'wss://broker.emqx.io:8084/mqtt',
'wss://broker.hivemq.com:8884/mqtt',
'wss://test.mosquitto.org:8081/mqtt'
];
var _d1 = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';  
function makeCode(n) {
var s = '', i, A = _d1.length;
if (_d.crypto && _d.crypto.getRandomValues) {
var b = new Uint8Array(n); _d.crypto.getRandomValues(b);
for (i = 0; i < n; i++) s += _d1[b[i] % A];
} else for (i = 0; i < n; i++) s += _d1[Math.floor(Math.random() * A)];
return s;
}
 
function _ih(s) {
var out = [], i, c;
for (i = 0; i < s.length; i++) {
c = s.charCodeAt(i);
if (c < 128) out.push(c);
else if (c < 2048) out.push(192 | c >> 6, 128 | c & 63);
else out.push(224 | c >> 12, 128 | (c >> 6) & 63, 128 | c & 63);
}
return out;
}
function _dN(s) { var b = _ih(s); return [b.length >> 8, b.length & 255].concat(b); }
function _kZ(n) { var out = []; do { var d = n % 128; n = Math.floor(n / 128); out.push(n ? d | 128 : d); } while (n); return out; }
function _cD(type, body) { return new Uint8Array([type].concat(_kZ(body.length)).concat(body)); }
function _dq(url, _kD, _du, _kC) {
var self = this;
this.ok = false; this.closed = false; this.pid = 1;
var ws;
try { ws = new WebSocket(url, 'mqtt'); } catch (e) { setTimeout(_du, 0); return; }
this.ws = ws;
ws.binaryType = 'arraybuffer';
var _8 = new Uint8Array(0);
var _f3 = setTimeout(function () { self.close(); _du(); }, 6000);
ws.onopen = function () {
var body = _dN('MQTT').concat([4, 2, 0, 60]).concat(_dN('pcs-' + makeCode(8).toLowerCase()));
ws.send(_cD(0x10, body));
};
ws.onclose = ws.onerror = function () { if (self.closed) return; self.closed = true; clearTimeout(_f3); clearInterval(self.ping); _du(); };
ws.onmessage = function (_C) {
var _e1 = new Uint8Array(_8.length + _C.data.byteLength);
_e1.set(_8); _e1.set(new Uint8Array(_C.data), _8.length); _8 = _e1;
for (; ;) {  
if (_8.length < 2) return;
var _hn = 1, len = 0, pos = 1, d;
do {
if (pos >= _8.length) return;
d = _8[pos++]; len += (d & 127) * _hn; _hn *= 128;
} while (d & 128);
if (_8.length < pos + len) return;
var type = _8[0] >> 4, body = _8.subarray(pos, pos + len);
_8 = _8.slice(pos + len);
if (type === 2) {  
clearTimeout(_f3);
if (body[1] === 0) { self.ok = true; self.ping = setInterval(function () { try { ws.send(_cD(0xC0, [])); } catch (e) { } }, 25000); _kD(); }
else { self.close(); _du(); }
} else if (type === 3) {  
var tl = body[0] << 8 | body[1], _bC = '', i;
for (i = 0; i < tl; i++) _bC += String.fromCharCode(body[2 + i]);
var _hx = body.subarray(2 + tl), _ar = '';
try { _ar = decodeURIComponent(escape(String.fromCharCode.apply(null, _hx))); } catch (e) { _ar = String.fromCharCode.apply(null, _hx); }
_kC(_bC, _ar);
}
}
};
}
_dq.prototype.sub = function (_bC) {
var body = [this.pid >> 8, this.pid & 255].concat(_dN(_bC)).concat([0]); this.pid++;
try { this.ws.send(_cD(0x82, body)); } catch (e) { }
};
_dq.prototype.pub = function (_bC, text) {
var body = _dN(_bC).concat(_ih(text));
try { this.ws.send(_cD(0x30, body)); } catch (e) { }
};
_dq.prototype.close = function () {
this.closed = true; clearInterval(this.ping);
try { this.ws.send(_cD(0xE0, [])); } catch (e) { }
try { this.ws.close(); } catch (e) { }
};
 
var _hQ = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
function _4(role, code, opts) {
var self = this;
opts = opts || {};
this.code = code;
this.state = 'connecting';
this.onstatus = null; this.onmessage = null;
this._mine = role === 'host' ? '/c2h' : '/h2c';  
this._theirs = role === 'host' ? '/h2c' : '/c2h';
this._base = 'obg1/' + code;  
this._role = role;
this._peerSeen = 0; this._dc = null; this._pc = null; this._mq = null;
this._closed = false;
var brokers = (opts.brokers || _iT).slice(), _l = 0;
function _id() {
if (self._closed) return;
if (_l >= brokers.length) { self._set('failed', 'No pairing server reachable — check the internet connection.'); return; }
var url = brokers[_l++];
var _eU = new _dq(url,
function () {  
self._mq = _eU;
_eU.sub(self._base + self._mine);
self._set(role === 'host' ? 'waiting' : 'searching');
if (role === 'join') self._hello();
},
function () {  
if (self._closed) return;
if (self._mq === _eU) { self._mq = null; if (self.state !== 'direct') self._set('connecting'); }
_id();
},
function (_bC, _ar) { self._recv(_ar); });
}
_id();
this._hb = setInterval(function () {
if (self._closed) return;
self._raw({ t: 'hb' });
if (self._peerSeen && Date.now() - self._peerSeen > 15000 && (self.state === 'relay' || self.state === 'direct')) {
self._peerSeen = 0;
self._teardownRtc();
self._set(role === 'host' ? 'waiting' : 'searching', 'Connection to the other device lost.');
if (role === 'join') self._hello();
}
}, 5000);
}
_4.prototype._set = function (s, d) { this.state = s; if (this.onstatus) try { this.onstatus(s, d); } catch (e) { } };
_4.prototype._hello = function () {
var self = this;
self._raw({ t: 'hello' });
clearInterval(self._helloT);
self._helloT = setInterval(function () {
if (self._closed || self.state === 'relay' || self.state === 'direct') { clearInterval(self._helloT); return; }
self._raw({ t: 'hello' });
}, 2000);
};
_4.prototype._raw = function (_dt) {  
if (this._mq && this._mq.ok) this._mq.pub(this._base + this._theirs, JSON.stringify(_dt));
};
_4.prototype.send = function (_dt) {  
if (this._dc && this._dc.readyState === 'open') { try { this._dc.send(JSON.stringify(_dt)); return; } catch (e) { } }
this._raw(_dt);
};
_4.prototype._alive = function () {
var first = !this._peerSeen;
this._peerSeen = Date.now();
if (first || (this.state !== 'relay' && this.state !== 'direct')) {
this._set('relay');
if (this._role === 'host' && !this._pc) this._offer();
}
};
_4.prototype._recv = function (_ar) {
var m; try { m = JSON.parse(_ar); } catch (e) { return; }
if (!m || !m.t) return;
var self = this;
this._alive();
if (m.t === 'hb' || m.t === 'hi') return;
if (m.t === 'hello' && this._role === 'host') { this._raw({ t: 'hi' }); this._teardownRtc(); this._offer(); return; }
if (m.t === 'offer' && this._role === 'join') { this._answer(m.sdp); return; }
if (m.t === 'answer' && this._role === 'host' && this._pc) {
this._pc.setRemoteDescription({ type: 'answer', sdp: m.sdp }).catch(function () { });
return;
}
if (this.onmessage) try { this.onmessage(m); } catch (e) { }
};
function _gy(_J) {  
return new Promise(function (_p) {
if (_J.iceGatheringState === 'complete') return _p();
var t = setTimeout(_p, 2500);
_J.addEventListener('icegatheringstatechange', function () {
if (_J.iceGatheringState === 'complete') { clearTimeout(t); _p(); }
});
});
}
_4.prototype._wireDc = function (_bK) {
var self = this;
this._dc = _bK;
_bK.onopen = function () { self._set('direct'); };
_bK.onmessage = function (_C) { self._recv(_C.data); };
_bK.onclose = _bK.onerror = function () {
if (self._closed) return;
if (self._dc === _bK) { self._dc = null; if (self.state === 'direct') self._set(self._peerSeen ? 'relay' : (self._role === 'host' ? 'waiting' : 'searching')); }
};
};
_4.prototype._offer = function () {
var self = this;
if (!_d.RTCPeerConnection) return;  
try {
var _J = this._pc = new RTCPeerConnection(_hQ);
this._wireDc(_J.createDataChannel('probe'));
_J.createOffer().then(function (_a) { return _J.setLocalDescription(_a); })
.then(function () { return _gy(_J); })
.then(function () { self._raw({ t: 'offer', sdp: _J.localDescription.sdp }); })
.catch(function () { });
} catch (e) { this._pc = null; }
};
_4.prototype._answer = function (sdp) {
var self = this;
if (!_d.RTCPeerConnection) return;
this._teardownRtc();
try {
var _J = this._pc = new RTCPeerConnection(_hQ);
_J.ondatachannel = function (_C) { self._wireDc(_C.channel); };
_J.setRemoteDescription({ type: 'offer', sdp: sdp })
.then(function () { return _J.createAnswer(); })
.then(function (a) { return _J.setLocalDescription(a); })
.then(function () { return _gy(_J); })
.then(function () { self._raw({ t: 'answer', sdp: _J.localDescription.sdp }); })
.catch(function () { });
} catch (e) { this._pc = null; }
};
_4.prototype._teardownRtc = function () {
if (this._dc) { try { this._dc.close(); } catch (e) { } this._dc = null; }
if (this._pc) { try { this._pc.close(); } catch (e) { } this._pc = null; }
};
_4.prototype.close = function () {
this._closed = true;
clearInterval(this._hb); clearInterval(this._helloT);
this._teardownRtc();
if (this._mq) this._mq.close();
this._set('closed');
};
Z$.Link = {
host: function (opts) { return new _4('host', (opts && opts.code) || makeCode(5), opts); },
join: function (code, opts) { return new _4('join', String(code || '').toUpperCase().replace(/[^A-Z2-9]/g, ''), opts); },
makeCode: makeCode
};
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
var Z$ = _d.Z$ || (_d.Z$ = {});
 
var _cQ = [null,
[26, 7, 1, 19, 0, 0], [44, 10, 1, 34, 0, 0], [70, 15, 1, 55, 0, 0], [100, 20, 1, 80, 0, 0], [134, 26, 1, 108, 0, 0],
[172, 18, 2, 68, 0, 0], [196, 20, 2, 78, 0, 0], [242, 24, 2, 97, 0, 0], [292, 30, 2, 116, 0, 0], [346, 18, 2, 68, 2, 69]];
var _fK = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
 
var _cq = new Uint8Array(512), _eO = new Uint8Array(256);
(function () {
var x = 1;
for (var i = 0; i < 255; i++) { _cq[i] = x; _eO[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
for (i = 255; i < 512; i++) _cq[i] = _cq[i - 255];
})();
function _gC(a, b) { return a && b ? _cq[_eO[a] + _eO[b]] : 0; }
function _jI(n) {
var p = [1];
for (var i = 0; i < n; i++) {
var q = new Array(p.length + 1).fill(0);
for (var j = 0; j < p.length; j++) { q[j] ^= _gC(p[j], _cq[i]); q[j + 1] ^= p[j]; }
p = q;
}
return p;
}
function rs(data, n) {
var g = _jI(n), _aU = new Array(n).fill(0);
for (var i = 0; i < data.length; i++) {
var f = data[i] ^ _aU[0];
_aU.shift(); _aU.push(0);
if (f) for (var j = 0; j < n; j++) _aU[j] ^= _gC(g[n - 1 - j], f);
}
return _aU;
}
function _i3(text) {
var out = [], i, c;
for (i = 0; i < text.length; i++) {
c = text.charCodeAt(i);
if (c < 128) out.push(c);
else if (c < 2048) out.push(192 | c >> 6, 128 | c & 63);
else out.push(224 | c >> 12, 128 | (c >> 6) & 63, 128 | c & 63);
}
return out;
}
function matrix(text) {
var data = _i3(text), v;
for (v = 1; v <= 10; v++) {
var cap = _cQ[v][2] * _cQ[v][3] + _cQ[v][4] * _cQ[v][5];
if (cap - 2 >= data.length + (v > 9 ? 1 : 0)) break;  
}
if (v > 10) return null;
var T = _cQ[v], _f9 = T[2] * T[3] + T[4] * T[5];
 
var _0 = [], push = function (_aG, n) { for (var b = n - 1; b >= 0; b--) _0.push((_aG >> b) & 1); };
push(4, 4); push(data.length, v <= 9 ? 8 : 16);
for (var i = 0; i < data.length; i++) push(data[i], 8);
for (i = 0; i < 4 && _0.length < _f9 * 8; i++) _0.push(0);
while (_0.length % 8) _0.push(0);
var _ck = [];
for (i = 0; i < _0.length; i += 8) { var _ea = 0; for (var b = 0; b < 8; b++) _ea = _ea << 1 | _0[i + b]; _ck.push(_ea); }
for (i = 0; _ck.length < _f9; i++) _ck.push(i % 2 ? 17 : 236);
 
var _c1 = [], _gi = [], p = 0, _l;
for (_l = 0; _l < T[2]; _l++) { _c1.push(_ck.slice(p, p + T[3])); p += T[3]; }
for (_l = 0; _l < T[4]; _l++) { _c1.push(_ck.slice(p, p + T[5])); p += T[5]; }
_c1.forEach(function (blk) { _gi.push(rs(blk, T[1])); });
var _fq = [], _kq = Math.max(T[3], T[5]);
for (i = 0; i < _kq; i++) _c1.forEach(function (blk) { if (i < blk.length) _fq.push(blk[i]); });
for (i = 0; i < T[1]; i++) _gi.forEach(function (_jr) { _fq.push(_jr[i]); });
var N = 17 + 4 * v;
var m = [], _p = [];  
for (i = 0; i < N; i++) { m.push(new Uint8Array(N)); _p.push(new Uint8Array(N)); }
function set(x, y, _aG) { m[y][x] = _aG ? 1 : 0; _p[y][x] = 1; }
function _et(cx, cy) {
for (var dy = -1; dy <= 7; dy++) for (var _b = -1; _b <= 7; _b++) {
var x = cx + _b, y = cy + dy;
if (x < 0 || y < 0 || x >= N || y >= N) continue;
var on = _b >= 0 && _b <= 6 && dy >= 0 && dy <= 6 &&
(_b === 0 || _b === 6 || dy === 0 || dy === 6 || (_b >= 2 && _b <= 4 && dy >= 2 && dy <= 4));
set(x, y, on);
}
}
_et(0, 0); _et(N - 7, 0); _et(0, N - 7);
_fK[v].forEach(function (cy) {
_fK[v].forEach(function (cx) {
if (_p[cy][cx]) return;  
for (var dy = -2; dy <= 2; dy++) for (var _b = -2; _b <= 2; _b++)
set(cx + _b, cy + dy, Math.max(Math.abs(_b), Math.abs(dy)) !== 1);
});
});
for (i = 8; i < N - 8; i++) { if (!_p[6][i]) set(i, 6, i % 2 === 0); if (!_p[i][6]) set(6, i, i % 2 === 0); }
set(8, N - 8, 1);  
 
for (i = 0; i < 9; i++) { if (!_p[8][i]) _p[8][i] = 1; if (!_p[i][8]) _p[i][8] = 1; }
for (i = 0; i < 8; i++) { _p[8][N - 1 - i] = 1; _p[N - 1 - i][8] = 1; }
if (v >= 7) for (i = 0; i < 6; i++) for (var j = 0; j < 3; j++) { _p[i][N - 11 + j] = 1; _p[N - 11 + j][i] = 1; }
 
var _d9 = [];
_fq.forEach(function (c) { for (var b = 7; b >= 0; b--) _d9.push((c >> b) & 1); });
var _bs = 0, col, row, up = true;
for (col = N - 1; col > 0; col -= 2) {
if (col === 6) col--;
for (var r0 = 0; r0 < N; r0++) {
row = up ? N - 1 - r0 : r0;
for (var _eb = 0; _eb < 2; _eb++) {
var x = col - _eb;
if (_p[row][x]) continue;
m[row][x] = _bs < _d9.length ? _d9[_bs++] : 0;
}
}
up = !up;
}
 
function _kp(k, x, y) {
switch (k) {
case 0: return (x + y) % 2 === 0; case 1: return y % 2 === 0; case 2: return x % 3 === 0;
case 3: return (x + y) % 3 === 0; case 4: return (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0;
case 5: return (x * y) % 2 + (x * y) % 3 === 0; case 6: return ((x * y) % 2 + (x * y) % 3) % 2 === 0;
default: return ((x + y) % 2 + (x * y) % 3) % 2 === 0;
}
}
function _iH(k) {
var out = [];
for (var y = 0; y < N; y++) { out.push(new Uint8Array(N)); for (var x = 0; x < N; x++) out[y][x] = _p[y][x] ? m[y][x] : (m[y][x] ^ (_kp(k, x, y) ? 1 : 0)); }
return out;
}
function _kH(g) {
var s = 0, x, y, run, dark = 0;
for (y = 0; y < N; y++) {  
for (x = 0, run = 1; x < N; x++) { dark += g[y][x]; if (x && g[y][x] === g[y][x - 1]) { if (++run === 5) s += 3; else if (run > 5) s++; } else run = 1; }
for (x = 0, run = 1; x < N; x++) { if (x && g[x][y] === g[x - 1][y]) { if (++run === 5) s += 3; else if (run > 5) s++; } else run = 1; }
}
for (y = 0; y < N - 1; y++) for (x = 0; x < N - 1; x++)
if (g[y][x] === g[y][x + 1] && g[y][x] === g[y + 1][x] && g[y][x] === g[y + 1][x + 1]) s += 3;
var _e5 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], _hO = _e5.slice().reverse();
for (y = 0; y < N; y++) for (x = 0; x + 11 <= N; x++) {
var a = true, b = true, c = true, d = true;
for (var _3 = 0; _3 < 11; _3++) {
if (g[y][x + _3] !== _e5[_3]) a = false; if (g[y][x + _3] !== _hO[_3]) b = false;
if (g[x + _3][y] !== _e5[_3]) c = false; if (g[x + _3][y] !== _hO[_3]) d = false;
}
s += 40 * ((a ? 1 : 0) + (b ? 1 : 0) + (c ? 1 : 0) + (d ? 1 : 0));
}
var _e6 = dark * 100 / (N * N), _jm = Math.floor(Math.abs(_e6 - 50) / 5);
return s + _jm * 10;
}
var best = null, _fO = 1e9, _d8 = 0;
for (var k = 0; k < 8; k++) { var g = _iH(k), sc = _kH(g); if (sc < _fO) { _fO = sc; best = g; _d8 = k; } }
 
var fmt = (1 << 3 | _d8) << 10, _jK = 0x537;
var r = fmt;
for (i = 14; i >= 10; i--) if (r >> i & 1) r ^= _jK << (i - 10);
fmt = ((fmt | r) ^ 0x5412) & 0x7fff;
function _bn(_A) { return fmt >> _A & 1; }
for (i = 0; i < 6; i++) best[8][i] = _bn(14 - i);  
best[8][7] = _bn(8); best[8][8] = _bn(7); best[7][8] = _bn(6);
for (i = 0; i < 6; i++) best[5 - i][8] = _bn(5 - i);
for (i = 0; i < 7; i++) best[N - 1 - i][8] = _bn(14 - i);  
for (i = 0; i < 8; i++) best[8][N - 8 + i] = _bn(7 - i);
best[N - 8][8] = 1;  
if (v >= 7) {  
var _bd = v << 12, r2 = _bd;
for (i = 17; i >= 12; i--) if (r2 >> i & 1) r2 ^= 0x1f25 << (i - 12);
_bd |= r2;
for (i = 0; i < 18; i++) {
var _fP = _bd >> i & 1, _be = Math.floor(i / 3), _bi = N - 11 + i % 3;
best[_be][_bi] = _fP; best[_bi][_be] = _fP;
}
}
return { size: N, version: v, mask: _d8, get: function (x, y) { return best[y][x] === 1; } };
}
function draw(canvas, text, _kU) {
var q = matrix(text);
if (!q) return null;
var px = _kU || 4, _ff = 4, S = (q.size + _ff * 2) * px;
canvas.width = S; canvas.height = S;
var ctx = canvas.getContext('2d');
ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, S, S);
ctx.fillStyle = '#000';
for (var y = 0; y < q.size; y++) for (var x = 0; x < q.size; x++)
if (q.get(x, y)) ctx.fillRect((x + _ff) * px, (y + _ff) * px, px, px);
return q;
}
Z$.QR = { matrix: matrix, draw: draw };
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
if (!_d.document) return;  
var Z$ = _d.Z$, Views = Z$.Views, TTE = Z$.TTE, Echo = Z$.Echo, Ob = Z$.Ob,
Profile = Z$.Profile, Feedback = Z$.Feedback, V = Z$.V;
function $(id) { return document.getElementById(id); }
function _O(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function starStr(n) { return '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n); }
var POS_LABEL = Z$.TorsoUI.POS_LABEL, WIN_LABEL = Z$.TorsoUI.WIN_LABEL;
 
var app = {
win: 'tv', states: {}, mode: 'explore', imgDepth: TTE.WINDOWS.tv.depth, labels: true,
interacting: 0, locked: false, anim: null, frozen: null, blank: false
};
TTE.ORDER.forEach(function (w) { app.states[w] = TTE.clampState(w, TTE.WINDOWS[w].home); });
Object.defineProperty(app, 'state', { get: function () { return app.states[app.win]; }, set: function (s) { app.states[app.win] = s; } });
_d.ObApp = app;
 
var _aJ = $('echo'), _js = _aJ.getContext('2d');
var off = document.createElement('canvas'), _hr = off.getContext('2d');
var last = { raster: null, pose: null }, _fi = 0, _dU = false, _hY = 0;
var geo = null;  
function _ft(D) { return Math.max(0.5, D / 300); }
function _aE(fine) {
_dU = _dU || !!fine;
if (_fi) return;
_fi = requestAnimationFrame(function () { _fi = 0; var f = _dU; _dU = false; render(f); });
}
function paint(cv, cx, r) {
cv.width = r.W; cv.height = r.H;
cx.putImageData(new ImageData(Echo.shade(r), r.W, r.H), 0, 0);
}
function render(fine) {
_fV(); if (app.cine) app.cine.stop();
if (app.frozen) { _aw(); return; }
var pose = TTE.pose(app.win, app.state), D = app.imgDepth;
if (!pose) { $('offTorso').hidden = false; return; }
$('offTorso').hidden = true;
 
 
var r = fine ? Echo.raster(pose, D, _ft(D), { bins: 161, step: 1 })
: Echo.raster(pose, D, D / 130, { bins: 91, step: 1.6 });
paint(off, _hr, r);
last.raster = r; last.pose = pose;
_aw();
readouts(pose);
if (fine) { last.settled = r; _j1(); if (app.cine) app.cine.start(r); _lA(pose, D); }
}
var _U = { gen: 0, ms2: null };
app.detail = (function () { try { var d = localStorage.getItem('obsim.detail'); if (d === 'auto' || d === '2' || d === '4' || d === 'off') return d; } catch (e) { } return 'auto'; })();
function _fV() { _U.gen++; }
function _lA(pose, D) {
if (app.detail === 'off' || app.frozen) return;
var gen = ++_U.gen;
var _ke = app.detail === '2' ? [2] : [2, 4];
var r2 = null;  
_hR(0);
function _hR(_bs) {
var F = _ke[_bs];
if (!F || gen !== _U.gen) return;
 
if (F === 4 && app.detail === 'auto' && !(_U.ms2 != null && _U.ms2 < 500)) return;
var r = Echo.rasterBegin(pose, D, _ft(D) / F, { bins: 161 * F, step: 1, keepBins: true });
var img = new Uint8ClampedArray(r.W * r.H * 4);
var j = 0, phase = 0, _iM = Math.max(4, Math.round(r.H / 48)), _b4 = performance.now();
(function slice() {
if (gen !== _U.gen) return;
var _lJ = performance.now();
while (phase < 2 && performance.now() - _lJ < 12) {
var _y = Math.min(r.H, j + _iM);
if (phase === 0) { if (F === 4 && r2) Echo.rasterRefineRows(r, r2, j, _y); else Echo.rasterRows(r, j, _y); }
else Echo.shadeRows(r, img, j, _y, 1, { noiseGrid: F });
j = _y;
if (j >= r.H) { phase++; j = 0; }
}
if (phase < 2) { setTimeout(slice, 0); return; }
if (gen !== _U.gen || app.frozen) return;
if (F === 2) { _U.ms2 = performance.now() - _b4; r2 = r; }
app.hdLast = { W: r.W, H: r.H, F: F, ms: Math.round(performance.now() - _b4) };
off.width = r.W; off.height = r.H;
_hr.putImageData(new ImageData(img, r.W, r.H), 0, 0);
last.raster = r;
_aw();
_hR(_bs + 1);
})();
}
}
app.setDetail = function (d) {
if (d !== 'auto' && d !== '2' && d !== '4' && d !== 'off') return;
app.detail = d;
try { localStorage.setItem('obsim.detail', d); } catch (e) {   }
var lbl = { auto: 'Auto', 2: 'High', 4: 'Max', off: 'Off' };
var b = $('btnDetail'); if (b) { b.textContent = 'Detail: ' + lbl[d]; b.setAttribute('aria-pressed', d !== 'off'); }
if (!app.frozen) _aE(true);
};
function _jB(cv) {
var dpr = _d.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
return { w: w, h: h, dpr: dpr };
}
function _gr() { return app.tvDown && !!TTE.WINDOWS[app.frozen ? app.frozen.win : app.win].cavity; }
function _kO(r, W, _I) {
var top = 22, bot = 28, _fm = r.R || 0, half = r.half || Math.PI / 4, yTop = r.yTop || 0;
var _lY = 2 * (_fm + r.D) * Math.sin(half), _jT = _fm + r.D - yTop;
var s = Math.min((W - 66) / _lY, (_I - top - bot) / _jT);
var dn = _gr();
return { ax: W / 2, ay: dn ? _I - bot + yTop * s : top - yTop * s, s: s, sy: dn ? -s : s, R: _fm, half: half, yTop: yTop, D: r.D, top: top };
}
function _gg(ctx, img, r, W, _I) {
var g = _kO(r, W, _I), ax = g.ax, ay = g.ay, s = g.s, sy = g.sy, halfW = r.W * r.px / 2;
geo = g;
ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
ctx.save(); ctx.translate(ax, ay); ctx.scale(1, sy < 0 ? -1 : 1);
ctx.drawImage(img, -halfW * s, g.yTop * s, r.W * r.px * s, r.H * r.px * s);
if (app.cine && !app.frozen) app.cine.draw(ctx, g);  
ctx.restore();
var _kB = Echo.outline(r, 40);
ctx.strokeStyle = 'rgba(160,170,180,.28)'; ctx.lineWidth = 1;
ctx.beginPath(); _kB.forEach(function (q, k) { if (k) ctx.lineTo(ax + q[0] * s, ay + q[1] * sy); else ctx.moveTo(ax + q[0] * s, ay + q[1] * sy); }); ctx.closePath(); ctx.stroke();
var sx = Math.min(W - 28, ax + (g.R + g.D) * Math.sin(g.half) * s + 10);
ctx.fillStyle = '#8a929c'; ctx.font = '10px ui-monospace, Menlo, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
for (var cm = 0; cm * 10 <= g.D; cm++) {
var y = ay + (g.R + cm * 10) * sy, _eS = cm % 5 === 0;
ctx.fillRect(sx, y - 0.5, _eS ? 8 : 4, _eS ? 1.5 : 1);
if (_eS && cm) ctx.fillText(cm, sx + 10, y);
}
 
var side = TTE.convention() === 'cardiac' ? 1 : -1, an = g.half * 0.8, _t = g.R + g.D * 0.06;
ctx.fillStyle = '#f2ae2e';
ctx.beginPath(); ctx.arc(ax + side * (Math.sin(an) * _t * s + 8), ay + Math.cos(an) * _t * sy + (sy < 0 ? -4 : 4), 4.5, 0, Math.PI * 2); ctx.fill();
if (app.labels) {
var _kd = Echo.labels(r, 0.8);
ctx.font = '600 12px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
_kd.forEach(function (l) {
var x = ax + l.x * s, _cb = ay + l.y * sy;
ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(l.name, x, _cb);
ctx.fillStyle = '#9fe3ff'; ctx.fillText(l.name, x, _cb);
});
}
}
function _aw() {
var r = app.frozen ? app.frozen.raster : last.raster; if (!r) return;
var img = app.frozen ? app.frozen.canvas : off;
var c = _jB(_aJ), ctx = _js;
if (c.w < 80 || c.h < 90) return;  
ctx.setTransform(c.dpr, 0, 0, c.dpr, 0, 0);
ctx.fillStyle = '#050607'; ctx.fillRect(0, 0, c.w, c.h);
if (app.blank) return;
_gg(ctx, img, r, c.w, c.h);
if (app.overlay) app.overlay(ctx, geo, r);  
}
function _jE(f) { return Math.abs(f) < 0.5 ? '0°' : (f > 0 ? '↺ ' : '↻ ') + Math.abs(f).toFixed(0) + '°'; }
function _j2(i) { return Z$.TorsoUI.indicatorSay(i, true); }
function _gs(f, pos, _ky) { return Math.abs(f) < 0.5 ? '0°' : (f > 0 ? pos : _ky) + ' ' + Math.abs(f).toFixed(0) + '°'; }
function _hE(s) {
var W = TTE.WINDOWS[app.win], x = Math.round(s.u - Z$.Body.P.X0);
if (W.cavity) return 'probe tip ' + x + ' mm from the midline (+ = patient left), ' + (s.v >= 0 ? 'advanced ' : 'withdrawn ') + Math.abs(Math.round(s.v)) + ' mm from its home position';
if (W.side !== 'front') return 'footprint ' + Math.round(Math.abs(s.u)) + ' mm ' + (s.u >= 0 ? 'in front of' : 'behind') + ' the window centre line, ' + Math.round(-s.v - 62) + ' mm below the xiphoid';
return 'footprint ' + x + ' mm from the midline (+ = patient left), ' + Math.round(s.v + 395) + ' mm above the top of the pubic bone';
}
function readouts(pose) {
var s = app.state, W = TTE.WINDOWS[app.win];
var flank = W.side && W.side !== 'front', across = Math.round(s.u - Z$.Body.P.X0), side = Math.abs(across) < 1 ? 'midline' : Math.abs(across) + (across > 0 ? ' to pt\'s left' : ' to pt\'s right');
$('roPos').textContent = W.cavity ? side : flank ? (s.u >= 0 ? '+' : '') + Math.round(s.u) + ' fwd · ' + Math.round(-s.v - 62) + ' ↓xiph' : side + ' · ' + Math.round(s.v + 395) + ' ↑pubis';
$('roPos').title = _hE(s);
$('roInd').textContent = pose ? _j2(pose.i) : '—';
$('roRot').textContent = _jE(s.rot);
$('roFan').textContent = _gs(s.fan, '+', '−');
$('roRock').textContent = _gs(s.rock, '+', '−');
$('roPress').textContent = Math.round(s.press || 0) + ' mm';
$('roPressWrap').hidden = !W.press;
$('scrPos').textContent = POS_LABEL[TTE.position()] + ' · ' + WIN_LABEL[app.win];
$('scrImgDepth').textContent = (app.imgDepth / 10).toFixed(0) + ' cm';
$('scrConv').textContent = TTE.convention() === 'cardiac' ? 'indicator right ▶' : '◀ indicator left';
$('scrCase').textContent = app.hideCase ? '' : _i6();  
torso.update(pose);
}
 
var _dV = { bladder: { empty: 'bladder empty', half: 'bladder half full', full: 'bladder full' }, fluid: { oligo: 'low fluid', normal: 'normal fluid', poly: 'high fluid' }, placenta: { posterior: 'posterior placenta', anterior: 'anterior placenta', fundal: 'fundal placenta', low: 'low-lying placenta', previa: 'placenta previa' },
fhr: { normal: '', brady: 'slow heart rate', tachy: 'fast heart rate', absent: 'no cardiac activity' }, free: { none: '', small: 'small free fluid', moderate: 'moderate free fluid', large: 'large free fluid' } };
function weeks(ga) { return ga + ' weeks'; }
function _fX(long) {
var c = Ob.getCase(), b = [], T = Ob.truth();
if (c.stage === 'np') b.push('Not pregnant'); else b.push((long && c.stage === 't1' ? 'Dates ' : '') + weeks(c.ga));
if (c.stage === 't2') { b.push(c.lie, _dV.placenta[c.placenta], _dV.fluid[c.fluid]); }
else { if (c.finding !== 'normal' || long) b.push(Ob.FINDINGS[c.finding]); b.push(c.version === 'retro' ? 'retroverted' : long ? 'anteverted' : ''); b.push(_dV.free[c.free]); }
if (T.fhr != null) b.push(T.fhr ? T.fhr + ' bpm' : 'no cardiac activity');
b.push(_dV.bladder[c.bladder]);
return b.filter(Boolean);
}
function caseLong() { return _fX(true).join(', ') + '.'; }
function _i6() { return _fX(false).join(' · '); }
app.caseLine = caseLong;
 
var torso = new Z$.TorsoUI.TorsoUI($('torsoHost'), app);
torso.ringUI = new Z$.TorsoUI.RingUI($('ringHost'), app);
torso.sideUI = new Z$.TorsoUI.SideUI($('sideHost'), app);
torso.pad = new Z$.TorsoUI.TiltPad($('padHost'), app);
torso.gauge = new Z$.TorsoUI.PressGauge($('gaugeHost'), app);
function _bF(a) { return ((a + 180) % 360 + 360) % 360 - 180; }
app.nudge = function (k, dv) {
if (app.locked) return;
var _a = {}; _a[k] = (app.state[k] || 0) + dv; app.set(_a);
};
app.set = function (_cE, _lf) {
if (app.locked) return;
cancelAnim();
var s = Object.assign({}, app.state, _cE);
if (_cE.rot != null) s.rot = _bF(s.rot);
app.state = TTE.clampState(app.win, s);
_bl();
if (_lf) app.settleSoon();
};
app.setWindow = function (w, _cE) {
if (app.locked || !TTE.WINDOWS[w]) return;
var _i9 = w !== app.win;
app.win = w;
if (_cE) app.states[w] = TTE.clampState(w, Object.assign({}, app.states[w], _cE));
app.imgDepth = TTE.WINDOWS[w].depth;
windowButtons();
if (_i9 && phone.session) _dw();
_bl(); app.settleSoon();
};
function windowButtons() {
var seg = $('winSeg'), now = Z$.TorsoUI.windowsNow(), key = now.join();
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
try { localStorage.setItem('obsim.convention', TTE.convention()); } catch (e) {   }
document.querySelectorAll('#convSeg button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-conv') === TTE.convention()); });
if (app.frozen) unfreeze();
_aE(true);
};
app.setTvDown = function (on, _iS) {  
app.tvDown = !!on;
if (!_iS) try { localStorage.setItem('obsim.tvdown', app.tvDown ? '1' : ''); } catch (e) {   }
document.querySelectorAll('#tvSeg button').forEach(function (b) { b.setAttribute('aria-pressed', (b.getAttribute('data-tv') === 'bottom') === app.tvDown); });
_aw();
};
app.beginInteraction = function () { app.interacting++; };
app.endInteraction = function () { app.interacting = Math.max(0, app.interacting - 1); app.settleSoon(); };
app.settleSoon = function () { clearTimeout(_hY); _hY = setTimeout(settled, 150); };
app.resetProbe = function () { if (app.locked) return; app.set(Object.assign({}, TTE.WINDOWS[app.win].home), true); };
app.toggleLabels = function () { setLabels(!app.labels); _aw(); };
function _bl() {
_aE(false);
app.settleSoon();
}
function settled() {
if (app.interacting || app.anim) return;
_aE(true);
setTimeout(updateNearest, 0);
}
function cancelAnim() { if (app.anim) { cancelAnimationFrame(app.anim.raf); app.anim = null; $('sweepCaption').textContent = ''; } }
function animateTo(target, ms, done, tick) {
cancelAnim();
var from = Object.assign({}, app.state), _b4 = performance.now(), a = { raf: 0 }, w = app.win;
if (target.rot != null) { var d = _bF(target.rot - from.rot); target = Object.assign({}, target, { rot: from.rot + d }); }
app.anim = a;
function step(now) {
if (app.anim !== a) return;
var f = Math.min(1, (now - _b4) / ms), e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2, s = {};
for (var k in from) s[k] = from[k] + ((target[k] == null ? from[k] : target[k]) - from[k]) * e;
s.rot = _bF(s.rot);
app.states[w] = TTE.clampState(w, s);
render(false);
if (tick) tick(f);
if (f < 1) a.raf = requestAnimationFrame(step);
else { app.anim = null; _aE(true); updateNearest(); if (done) done(); }
}
a.raf = requestAnimationFrame(step);
}
function goToView(id, ms, done) {
var v = Views.BY[id]; if (!v || !Views.applicable(v)) return;
if (app.frozen) unfreeze();
cancelAnim(); $('scrNearest').innerHTML = '<span class="nv none">finding the view…</span>';
var token = goToView.t = (goToView.t || 0) + 1;
setTimeout(function () {
if (token !== goToView.t || !Views.applicable(v)) return;
var note = needBladder(v), c = Views.canon(id); if (!c) return;
if (v.window !== app.win) { app.win = v.window; windowButtons(); if (phone.session) _dw(); }
app.imgDepth = Views.depthOf(v);
animateTo(c.state, ms || 1500, done);
if (note) caption(note);
}, 30);
}
function needBladder(v) {
var c = Ob.getCase(); if (!v.bladder || c.bladder === v.bladder || c.stage === 't2') return '';
Ob.setCase({ bladder: v.bladder }); _fj();
return v.bladder === 'full' ? 'Bladder set to full: it is the window for this view.' : 'Bladder set to empty, as it should be for a transvaginal examination.';
}
app.goToView = goToView;
 
document.querySelectorAll('#convSeg button').forEach(function (b) { b.onclick = function () { app.setConvention(b.getAttribute('data-conv')); }; });
app.nudgeDepth = function (dv) {
if (app.frozen) unfreeze();
var _gf = TTE.WINDOWS[app.win].depthRange || [80, 240];
var d = Math.max(_gf[0], Math.min(_gf[1], app.imgDepth + dv));
if (d === app.imgDepth) return;
app.imgDepth = d; $('scrImgDepth').textContent = (d / 10).toFixed(0) + ' cm';
_aE(true);
};
$('btnDepthMinus').onclick = function () { app.nudgeDepth(-10); };
$('btnDepthPlus').onclick = function () { app.nudgeDepth(10); };
$('btnFreezeAny').onclick = function () { _ic(); };
$('btnSave').onclick = function () { saveImage(); };
$('btnLabels').onclick = function () { app.toggleLabels(); };
$('btnDetail').onclick = function () {
var next = { auto: '2', 2: '4', 4: 'off', off: 'auto' };
app.setDetail(next[app.detail] || 'auto');
};
app.setDetail(app.detail);  
var _eP = { realistic: { paint: 'physical', grain: 0.2, speckleTail: 2.5, label: 'Realistic' }, grainy: { paint: 'physical', grain: 0.6, speckleTail: 100, label: 'Grainy' }, classic: { paint: 'blob', label: 'Classic' } };
app.look = (function () { try { var d = localStorage.getItem('obsim.look'); if (_eP[d]) return d; } catch (e) { } return 'classic'; })();
app.setLook = function (k) {
if (!_eP[k]) return;
app.look = k; var _a = _eP[k]; Echo.setOptions({ paint: _a.paint, grain: _a.grain != null ? _a.grain : Echo.OPT.grain, speckleTail: _a.speckleTail != null ? _a.speckleTail : Echo.OPT.speckleTail });
try { localStorage.setItem('obsim.look', k); } catch (e) {   }
var b = $('btnLook'); if (b) { b.textContent = 'Look: ' + _a.label; b.setAttribute('aria-pressed', k !== 'classic'); }
if (app.frozen) unfreeze(); else _aE(true);
};
$('btnLook').onclick = function () { app.setLook({ realistic: 'grainy', grainy: 'classic', classic: 'realistic' }[app.look]); };
app.setLook(app.look);  
$('btnResetProbe').onclick = function () { app.resetProbe(); };
function setLabels(on) { app.labels = on; $('btnLabels').setAttribute('aria-pressed', on); }
var _eY = function (c) { return c.stage !== 't2'; }, _fx = function (c) { return c.stage === 't2'; };
var _jh = [
{ k: 'stage', name: 'Stage', opts: function () { return [['np', 'Not pregnant'], ['t1', 'First trimester'], ['t2', 'Second or third']]; } },
{ k: 'ga', name: 'Gestational age, weeks', when: function (c) { return c.stage !== 'np'; }, num: true, opts: function (c) { return Ob.STAGES[c.stage].ga.map(function (g) { return [g, String(g)]; }); } },
{ k: 'finding', name: 'Finding', wrap: true, when: _eY, opts: function (c) { return Ob.STAGES[c.stage].findings.filter(function (f) { return f !== 'retro'; }).map(function (f) { return [f, Ob.FINDINGS[f]]; }); } },
{ k: 'lie', name: 'Fetal lie', when: _fx, opts: function (c) { return [['cephalic', 'Head down'], ['breech', 'Breech']].concat(c.ga <= 28 ? [['transverse', 'Transverse']] : []); } },
{ k: 'placenta', name: 'Placenta', wrap: true, when: _fx, opts: function () { return [['posterior', 'Posterior'], ['anterior', 'Anterior'], ['fundal', 'Fundal'], ['low', 'Low-lying'], ['previa', 'Previa']]; } },
{ k: 'fluid', name: 'Amniotic fluid', when: _fx, opts: function () { return [['oligo', 'Low'], ['normal', 'Normal'], ['poly', 'High']]; } },
{ k: 'fhr', name: 'Heart rate', when: function (c) { return c.stage !== 'np' && c.finding !== 'eplcrl' && (Ob.truth().fhr != null || c.fhr === 'absent'); }, opts: function () { return [['normal', 'Normal'], ['brady', 'Slow'], ['tachy', 'Fast'], ['absent', 'None']]; } },
{ k: 'version', name: 'Uterus leans', when: _eY, opts: function () { return [['ante', 'Forward (anteverted)'], ['retro', 'Back (retroverted)']]; } },
{ k: 'free', name: 'Free fluid', when: _eY, opts: function () { return [['none', 'None'], ['small', 'Small'], ['moderate', 'Moderate'], ['large', 'Large']]; } },
{ k: 'bladder', name: 'Bladder', opts: function (c) { return [['empty', 'Empty'], ['half', 'Half']].concat(c.stage === 't2' ? [] : [['full', 'Full']]); } }
];
function _fj() {
var c = Ob.getCase(), box = $('caseCtl'); box.innerHTML = '';
_jh.forEach(function (R) {
if (R.when && !R.when(c)) return;
var h = document.createElement('div'), g = document.createElement('div'); h.className = 'sub-lbl'; h.textContent = R.name; g.className = 'seg full' + (R.wrap || (R.k === 'ga' && c.stage === 't1') ? ' wrap' : '') + (R.k === 'ga' ? ' ga' : ''); g.setAttribute('role', 'group'); g.setAttribute('aria-label', R.name); g.setAttribute('data-ctl', R.k);
R.opts(c).forEach(function (_a) { var b = document.createElement('button'); b.type = 'button'; b.textContent = _a[1]; b.setAttribute('data-v', _a[0]); b.setAttribute('aria-pressed', String(c[R.k]) === String(_a[0])); b.onclick = function () { setCtl(R.k, _a[0]); }; g.appendChild(b); });
box.appendChild(h); box.appendChild(g);
});
$('caseLine').textContent = caseLong();
var _dI = $('gotoSelect'), was = _dI.value; _dI.innerHTML = '';
Views.GROUPS.forEach(function (_bN) { var l = Views.list().filter(function (v) { return v.group === _bN.id; }); if (!l.length) return; var _aB = document.createElement('optgroup'); _aB.label = _bN.name; l.forEach(function (v) { var _a = document.createElement('option'); _a.value = v.id; _a.textContent = v.name; _aB.appendChild(_a); }); _dI.appendChild(_aB); });
if (was && Views.list().some(function (v) { return v.id === was; })) _dI.value = was;
document.querySelectorAll('[data-sweep]').forEach(function (b) { b.hidden = !_h8[b.getAttribute('data-sweep')].when(c); });
}
function _jA() { var l = Views.list(), c = Ob.getCase(); return c.stage === 't2' ? 'heart' : c.stage === 'np' ? 'tv-sag' : l.some(function (v) { return v.id === 'crl'; }) ? 'crl' : 'tv-sag'; }
function setCtl(k, v) {
var _a = {}, was = Ob.getCase(); _a[k] = v;
if (k === 'stage') { _a.finding = 'normal'; _a.free = 'none'; _a.fhr = 'normal'; _a.ga = v === 't2' ? 20 : 8; _a.bladder = v === 't2' ? 'half' : 'empty'; }
if (k === 'finding') { if (v === 'ruptured') _a.free = 'large'; else if (was.finding === 'ruptured') _a.free = 'none'; if (v === 'sac') _a.ga = 5; if ((v === 'eplcrl' || v === 'eplmsd') && was.ga < 8) _a.ga = 8; }
cancelAnim(); caption(''); Ob.setCase(_a); afterCase();
if (k === 'stage' && was.stage !== v) goToView(_jA(), 500);
}
app.setCtl = setCtl;
 
function _jC() { var now = Z$.TorsoUI.windowsNow(); if (now.indexOf(app.win) < 0) { app.win = now[0]; app.imgDepth = TTE.WINDOWS[app.win].depth; if (phone.session) _dw(); } windowButtons(); }
function afterCase() { _jC(); _fj(); if (app.frozen) unfreeze(); _bl(); }
$('btnCaseReset').onclick = function () { var c = Ob.getCase(); Ob.setCase({ finding: 'normal', version: 'ante', free: 'none', fhr: 'normal', lie: 'cephalic', placenta: 'posterior', fluid: 'normal', bladder: c.stage === 't2' ? 'half' : 'empty' }); afterCase(); };
 
function updateNearest() {
var _p = Views.nearest(app.win, app.state), v = _p.view, name, teach, stars = '';
if (v) { name = v.name; teach = v.teach; stars = starStr(_p.quality); }
else { name = 'No standard view'; teach = _p.closest ? 'Closest: ' + _p.closest.name + ' — ' + _p.closest.how : ''; }
$('nearName').textContent = name;
$('nearStars').textContent = stars;
$('nearTeach').textContent = teach;
$('scrNearest').innerHTML = v ? '<span class="nv">≈ ' + _O(v.short) + ' ' + stars + '</span>' : '<span class="nv none">no standard view</span>';
if (v && app.mode === 'explore') Profile.update(function (d) { d.explored[v.id] = true; });
if (app.mode === 'explore') _hX(v);
}
 
var _ln = { SHADOW: 1, SKIN: 1, FAT: 1, SOFT: 1, MUSCLE: 1, BOWEL: 1, GAS: 1 };
function _j1() {
var r = last.settled || last.raster; if (!r) return;
var _m = Echo.areas(r), tot = 0, k, parts = [];
for (k in _m) tot += _m[k];
Echo.LABELLED.filter(function (s) { return !_ln[s] && (_m[s] || 0) > 0.15 && Z$.Anatomy.NAMES[s]; }).sort(function (a, b) { return _m[b] - _m[a]; }).slice(0, 5).forEach(function (s) { parts.push(Z$.Anatomy.NAMES[s] + ' ' + _m[s].toFixed(1) + ' cm²'); });
parts.push(Math.round(100 * (tot ? (_m.SHADOW || 0) / tot : 0)) + ' % in shadow');
$('imgLine').innerHTML = '<b>In this image:</b> ' + _O(parts.join(' · '));
}
$('btnGoto').onclick = function () { goToView($('gotoSelect').value, 1500); };
function caption(t) { $('sweepCaption').textContent = t; }
function _c8(_a3, _cx, _e3, gap) {
caption(_cx);
(function next(i) {
if (i >= _a3.length) { caption(_e3); return; }
goToView(_a3[i], i ? (gap || 2200) : 900, function () { setTimeout(function () { next(i + 1); }, 550); });
})(0);
}
function has(id) { return Views.applicable(Views.BY[id]); }
function _kF(id, d, ms, _cx, _e3) { caption(_cx); goToView(id, 800, function () { var _n = Object.assign({}, app.state), a = {}, b = {}; for (var k in d) { a[k] = (_n[k] || 0) - d[k]; b[k] = (_n[k] || 0) + d[k]; } animateTo(a, ms / 3, function () { caption(_cx); animateTo(b, ms, function () { caption(_e3); }); }); caption(_cx); }); }
var _cl = function (c) { return c.stage !== 't2'; }, _ha = function (c) { return c.stage === 't2'; };
var _h8 = {
ta: { when: _cl, run: function () { _c8(['ut-sag', 'ut-trans', 'ruq'], 'Through the abdomen: the uterus in two planes behind a full bladder, then the right flank…', 'That is the transabdominal part. The bladder is still full.'); } },
tv: { when: _cl, run: function () { _c8(['tv-sag', 'tv-cor', 'ov-r', 'ov-l'], 'Transvaginal: the uterus in two planes, then each ovary…', 'That is the transvaginal part.'); } },
sac: { when: function (c) { return c.stage === 't1' && has('iup'); }, run: function () { _kF('iup', { fan: 16 }, 6000, 'Sweeping through the uterus from side to side…', 'Every sac deserves the whole sweep: a second one, or a bleed beside it, is easy to miss in a single plane.'); } },
adnexa: { when: function (c) { return _cl(c); }, run: function () { caption('From the uterus out to the right adnexa…'); goToView('tv-cor', 800, function () { goToView('ov-r', 5200, function () { caption('The right ovary. Look between it and the uterus.'); }); }); } },
six: { when: _ha, run: function () { _c8(['os', 'heart', 'pocket', 'plac', 'bpd', 'femur'], 'The limited obstetric examination: presentation, cardiac activity, number and fluid, placenta, then dating…', 'That is the limited obstetric examination.'); } },
spine: { when: _ha, run: function () { _c8(['bpd', 'heart', 'ac', 'femur'], 'Along the fetus: head, heart, abdomen, femur…', 'Head, heart, abdomen and femur, in the order the probe meets them.'); } }
};
document.querySelectorAll('[data-sweep]').forEach(function (b) { b.onclick = function () { var f = _h8[b.getAttribute('data-sweep')]; if (f) f.run(); }; });
 
app.keyFreeze = function () { _ic(); };
function _ic() { if (app.frozen) unfreeze(); else freeze(); }
function _lc(a, b) {
return Math.abs(a.tip[0] - b.tip[0]) + Math.abs(a.tip[1] - b.tip[1]) + Math.abs(a.tip[2] - b.tip[2]) < 1e-6 &&
Math.abs(a.n[0] - b.n[0]) + Math.abs(a.n[1] - b.n[1]) + Math.abs(a.n[2] - b.n[2]) +
Math.abs(a.L[0] - b.L[0]) + Math.abs(a.L[1] - b.L[1]) + Math.abs(a.L[2] - b.L[2]) < 1e-9;
}
var _jH = 0;  
function freeze() {
if (!last.raster) return;
cancelAnim(); _fV();
var pose = TTE.pose(app.win, app.state), D = app.imgDepth, _hH = _ft(D), r, cv;
if (!pose) return;
if (last.raster.px <= _hH + 1e-9 && last.raster.D === D && last.pose && _lc(last.pose, pose)) {
r = last.raster; cv = document.createElement('canvas'); cv.width = off.width; cv.height = off.height; cv.getContext('2d').drawImage(off, 0, 0);
} else {
r = Echo.raster(pose, D, _hH, { bins: 161, step: 1 });
cv = document.createElement('canvas'); paint(cv, cv.getContext('2d'), r);
}
app.frozen = { id: ++_jH, raster: r, canvas: cv, pose: pose, position: TTE.position(), state: Object.assign({}, app.state), depth: D, win: app.win, mode: app.mode };
app.locked = true;
$('freezeTag').hidden = false;
$('btnFreezeAny').textContent = 'Unfreeze'; $('btnFreezeAny').setAttribute('aria-pressed', 'true');
_aw();
}
function unfreeze() {
app.frozen = null; app.locked = false;
$('freezeTag').hidden = true;
$('btnFreezeAny').textContent = 'Freeze'; $('btnFreezeAny').setAttribute('aria-pressed', 'false');
_aE(true);
}
app.freeze = freeze; app.unfreeze = unfreeze;
function saveImage() {
var r = app.frozen ? app.frozen.raster : last.raster; if (!r) return;
var W = 1200, _I = 900, top = 34, bot = 30, S = 2;
var cv = document.createElement('canvas'); cv.width = W * S; cv.height = (_I + top + bot) * S;
var ctx = cv.getContext('2d'); ctx.setTransform(S, 0, 0, S, 0, 0);
ctx.fillStyle = '#050607'; ctx.fillRect(0, 0, W, _I + top + bot);
ctx.save(); ctx.translate(0, top);
var keep = geo;
_gg(ctx, app.frozen ? app.frozen.canvas : off, r, W, _I);
geo = keep;  
ctx.restore();
var _hl = '600 15px ui-monospace, Menlo, monospace';
ctx.font = _hl; ctx.textBaseline = 'middle';
ctx.fillStyle = '#f2ae2e'; ctx.textAlign = 'left'; ctx.fillText($('scrPos').textContent, 14, 12);
ctx.fillStyle = '#9aa3ad'; ctx.font = '13px ui-monospace, Menlo, monospace'; ctx.fillText($('scrCase').textContent, 14, 26);
ctx.textAlign = 'right'; ctx.fillStyle = '#e6e8eb'; ctx.font = _hl; ctx.fillText($('scrConv').textContent, W - 14, 12);
ctx.font = '13px ui-monospace, Menlo, monospace'; ctx.fillStyle = '#9aa3ad';
ctx.fillText('depth ' + $('scrImgDepth').textContent + (app.frozen ? ' · frozen' : ''), W - 14, 26);
var y = _I + top + bot / 2, near = $('scrNearest').textContent.trim();
ctx.textAlign = 'left'; ctx.fillStyle = '#9fe3ff'; ctx.fillText(near, 14, y);
ctx.textAlign = 'right'; ctx.fillStyle = '#6f7780'; ctx.font = '12px system-ui, sans-serif';
ctx.fillText('ObGyn POCUS Simulator · teaching model, not a diagnostic image · © 2026 Yuriy Bronshteyn, MD', W - 14, y);
var _b2 = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
var name = 'obgyn-sim-' + app.mode + '-' + app.win + '-' + _b2.getFullYear() + pad(_b2.getMonth() + 1) + pad(_b2.getDate()) +
'-' + pad(_b2.getHours()) + pad(_b2.getMinutes()) + pad(_b2.getSeconds()) + '.png';
app.lastSaved = name;  
cv.toBlob(function (blob) {
if (!blob) return;
var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
}, 'image/png');
}
app.saveImage = saveImage;
 
var _cs = null, _g8 = '';
function _hX(v) { _cs = v; $('fbView').textContent = v ? v.short : 'this image'; }
function _jl(st) {
var W = TTE.WINDOWS[app.win], _0 = [_hE(st)];
_0.push('rotated ' + Math.round(st.rot) + '°');
_0.push(Math.abs(st.fan) < 3 ? 'no fan' : 'fanned ' + Math.round(st.fan) + '°');
_0.push(Math.abs(st.rock) < 3 ? 'no rock' : 'rocked ' + Math.round(st.rock) + '°');
if (W.press) _0.push('pressed ' + Math.round(st.press || 0) + ' mm');
return _0.join(', ');
}
$('btnFb').onclick = function () {
var f = $('fbForm'), open = f.hidden; f.hidden = !open; this.setAttribute('aria-expanded', open);
if (open) { $('fbStatus').hidden = true; $('btnFbCopy').hidden = true; $('fbText').focus(); }
};
function _gm() {
return { viewId: _cs ? _cs.id : 'free-explore', viewName: _cs ? _cs.name : 'Free explore', mode: app.mode,
probeState: TTE.position() + ', ' + WIN_LABEL[app.win] + ', ' + _jl(app.state) + ', image depth ' + app.imgDepth + ' mm, ' +
TTE.convention() + ' orientation, ' + (_gr() ? 'probe at the bottom, ' : '') + 'case: ' + caseLong(),
result: _g8, profile: Profile.isGuest() ? 'guest' : 'signed-in', comment: $('fbText').value.trim() };
}
$('fbForm').onsubmit = function (e) {
e.preventDefault();
var p = _gm(), st = $('fbStatus');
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
Feedback.copy(Feedback.asText(_gm())).then(
function () { $('fbStatus').textContent = 'Copied to the clipboard with the view reference.'; },
function () { $('fbStatus').textContent = 'Copy failed — select the text and copy it manually.'; });
};
 
function _cT() {
var b = $('btnUser'), d = Profile.data();
$('userLabel').textContent = Profile.isGuest() ? 'Guest · sign in' : Profile.id();
b.classList.toggle('signed', !Profile.isGuest());
var seen = Views.LIST.filter(function (v) { return d.explored[v.id]; }).length;
b.title = 'Seen ' + seen + ' of ' + Views.LIST.length + ' standard views';
}
function _e2(id) { var m = $(id); m.hidden = false; var f = m.querySelector('input, button'); if (f) f.focus(); }
function _ed() { document.querySelectorAll('.modal').forEach(function (m) { m.hidden = true; }); }
document.querySelectorAll('.modal').forEach(function (m) {
m.addEventListener('click', function (e) { if (e.target === m || e.target.hasAttribute('data-close')) _ed(); });
});
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') _ed(); });
$('btnHelp').onclick = function () { _e2('helpModal'); };
$('btnUser').onclick = function () { _cL(); _e2('userModal'); };
function _cL() {
$('eraseConfirm').hidden = true;
$('signinMsg').textContent = Profile.isGuest() ? 'You are working as a guest.' : 'Signed in as ' + Profile.id() + '.';
var list = Profile.list(), h = '';
if (list.length) h = '<span class="small muted">Profiles on this device:</span> ' + list.map(function (p) { return '<button data-p="' + _O(p) + '" class="' + (p === Profile.id() ? 'on' : '') + '">' + _O(p) + '</button>'; }).join('');
$('profileList').innerHTML = h;
$('profileList').querySelectorAll('button').forEach(function (b) { b.onclick = function () { Profile.signIn(b.getAttribute('data-p')); _cL(); _cT(); }; });
var d = Profile.data(), rows = Views.LIST.map(function (v) {
var a = d.acquire[v.id], _j = a && a.tries ? (a.best ? starStr(a.best) + ' · ' : 'not yet · ') + a.tries + (a.tries === 1 ? ' try' : ' tries') : '—';
return '<tr><td>' + _O(v.name) + '</td><td>' + (d.explored[v.id] ? '✓ seen' : '—') + '</td><td>' + _O(_j) + '</td></tr>';
}).join(''), m = d.measure || {}, KD = Z$.Coach.KINDS, RK = Z$.Reading.KINDS, rs = d.rounds || [], idn = d.identify || {};
var _ku = Object.keys(KD).map(function (k) { var _a = m[k]; return '<tr><td>' + _O(KD[k].name) + '</td><td colspan="2">' + (_a && _a.n ? _a.passed + ' of ' + _a.n + ' accepted · last error ' + (_a.last >= 0 ? '+' : '−') + Math.abs(_a.last).toFixed(0) + ' %' : '—') + '</td></tr>'; }).join('');
var _k7 = Object.keys(RK).map(function (k) { var _a = idn['read:' + k]; return '<tr><td>' + _O(RK[k].title) + '</td><td colspan="2">' + (_a && _a.seen ? _a.correct + ' of ' + _a.seen + ' right' : '—') + '</td></tr>'; }).join('');
$('progressTable').innerHTML = '<table><thead><tr><th>Standard view</th><th>Explored</th><th>Acquire</th></tr></thead><tbody>' + rows + '</tbody><thead><tr><th colspan="3">Measure</th></tr></thead><tbody>' + _ku + '</tbody>' +
'<thead><tr><th colspan="3">Read' + (rs.length ? ' — ' + rs.length + (rs.length === 1 ? ' round' : ' rounds') + ', last ' + rs[rs.length - 1].score + ' of 10' : '') + '</th></tr></thead><tbody>' + _k7 + '</tbody></table>';
$('btnErase').disabled = false;
}
$('signinForm').onsubmit = function (e) {
e.preventDefault();
var v = $('emailInput').value;
if (!Profile.valid(v)) { $('signinMsg').textContent = 'That does not look like an email address.'; return; }
Profile.signIn(v); $('emailInput').value = ''; _cL(); _cT();
};
$('btnSignOut').onclick = function () { Profile.signOut(); _cL(); _cT(); };
$('btnExport').onclick = function () {
var blob = new Blob([Profile.exportJSON()], { type: 'application/json' }), a = document.createElement('a');
a.href = URL.createObjectURL(blob); a.download = 'obgyn-simulator-progress-' + Profile.id().replace(/[^a-z0-9]+/gi, '_') + '.json';
document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
};
$('btnErase').onclick = function () { $('eraseWho').textContent = Profile.isGuest() ? 'the guest profile' : Profile.id(); $('eraseConfirm').hidden = false; };
$('btnEraseNo').onclick = function () { $('eraseConfirm').hidden = true; };
$('btnEraseYes').onclick = function () { Profile.erase(); _cL(); _cT(); };
var phone = { session: null, base: null, unseen: true };
function phoneRebase(_lt) {
var st = app.state, W = TTE.WINDOWS[app.win];
var _r = TTE.pose(app.win, { u: st.u, v: st.v, rot: 0, fan: 0, rock: 0, press: st.press || 0 });
var _fl = 0;
if (_r) {
var flank = !!(W.side && W.side !== 'front');
var X = flank ? [0, W.side === 'left' ? -1 : 1, 0] : [1, 0, 0], n = _r.n;
var _w = V.sub(X, V.mul(n, V.dot(X, n)));  
if (Math.hypot(_w[0], _w[1], _w[2]) > 0.15) {
var T = V.norm(_w);
_fl = Math.atan2(V.dot(V.cross(_r.i, T), n), V.dot(_r.i, T)) / V.DEG;
}
}
phone.base = { rot: _fl, fan: 0, rock: 0 };
if (_lt !== false) app.set({ rot: _fl, fan: 0, rock: 0 }, true);
}
app.phoneRebase = phoneRebase;  
function phoneLinked() { return !!(phone.session && (phone.session.state === 'direct' || phone.session.state === 'relay')); }
app.pointerLocked = function () { return !!app.locked || phoneLinked(); };
function _kL(linked) {
document.body.classList.toggle('phone-drives', linked);
var n = $('phoneDriveNote'); if (n) n.hidden = !linked;
var n2 = $('phoneDriveNote2'); if (n2) n2.hidden = !linked;
}
function _dw() {
if (!phone.session) return;
phoneRebase();
phone.session.send({ t: 'win', name: WIN_LABEL[app.win] || 'Probe', press: !!TTE.WINDOWS[app.win].press });
}
function _dx(s, d) {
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
_kL(linked);
}
function _kM() {
if (phone.session && phone.session.state !== 'failed' && phone.session.state !== 'closed') return;
var brokers;
try { var m = location.search.match(/[?&]relay=([^&]+)/); if (m) brokers = [decodeURIComponent(m[1])]; } catch (e) { }
phone.unseen = true;  
var s = phone.session = Z$.Link.host({ brokers: brokers });
$('phoneCode').textContent = s.code;
var _gX = /^https?:$/.test(location.protocol);
$('phoneWhere').innerHTML = _gX
? 'On the phone, scan the code or open <b>' + _O(location.host) + '/probe.html</b> and enter:'
: 'This offline copy can still pair: on the phone, open the <b>online simulator</b>, add <b>/probe.html</b>, and enter:';
var _fe = $('phoneQR');
if (_gX && Z$.QR) {
var url = new URL('probe.html#' + s.code, location.href).toString();
Z$.QR.draw(_fe, url, 4); _fe.hidden = false;
} else _fe.hidden = true;
s.onstatus = function (st, d) {
_dx(st, d);
 
 
 
if (st === 'relay' || st === 'direct') { if (phone.unseen) { phone.unseen = false; _dw(); } }
};
s.onmessage = function (m) {
if (m.t === 'z') { phoneRebase(); return; }
if (m.t !== 'p' || app.locked) return;
if (!phone.base) phoneRebase();
var st = app.state, _a = {};
if (m.m) {  
_a.rot = _bF(phone.base.rot + m.rot);
_a.fan = phone.base.fan + m.fan;
_a.rock = phone.base.rock + m.rock;
}
if (m.du) _a.u = st.u + m.du;
if (m.dv) _a.v = st.v + m.dv;
if (m.press != null && TTE.WINDOWS[app.win].press) _a.press = m.press * TTE.WINDOWS[app.win].press[1];
app.set(_a, true);
};
_dx(s.state);
}
$('btnPhone').onclick = function () {
_e2('phoneModal');
if (!Z$.Link) return;
if (phoneLinked()) _dx(phone.session.state);
else _kM();
};
$('btnPhoneUnlink').onclick = function () {
if (phone.session) { phone.session.close(); phone.session = null; }
_dx('closed');
$('phonePairing').hidden = false; $('phoneLinked').hidden = true;
_ed();
};
app.hooks = {
redraw: function () { _aw(); }, render: _aE, animateTo: animateTo, goToView: goToView,
geo: function () { return geo; }, last: function () { return last; },
applyCase: function (c) { Ob.setCase(c); afterCase(); }, needBladder: needBladder, starStr: starStr,
afterCase: afterCase, updateNearest: updateNearest, settleSoon: function () { app.settleSoon(); },
setFeedbackView: function (v) { _hX(v); }, setResult: function (t) { _g8 = t || ''; },
caseLong: caseLong, windowButtons: windowButtons, cancelAnim: cancelAnim, setLabels: function (on) { setLabels(on); _aw(); }
};
 
$('btnTheme').onclick = function () {
var cur = document.documentElement.getAttribute('data-theme');
var dark = cur ? cur === 'dark' : _d.matchMedia('(prefers-color-scheme: dark)').matches;
var next = dark ? 'light' : 'dark';
document.documentElement.setAttribute('data-theme', next);
try { localStorage.setItem('obsim.theme', next); } catch (e) {   }
};
 
Z$.TorsoUI.keys(app);
if (_d.ResizeObserver) new ResizeObserver(function () { _aw(); }).observe($('screen'));
else _d.addEventListener('resize', function () { _aw(); });
document.querySelectorAll('#tvSeg button').forEach(function (b) { b.onclick = function () { app.setTvDown(b.getAttribute('data-tv') === 'bottom'); }; });
try { app.setTvDown(localStorage.getItem('obsim.tvdown') === '1', true); } catch (e) {   }
try { var conv = localStorage.getItem('obsim.convention'); if (conv) TTE.setConvention(conv); } catch (e) {   }
document.querySelectorAll('#convSeg button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-conv') === TTE.convention()); });
_cT();
TTE.setPosition('supine');
setLabels(true);
Ob.setCase({ stage: 't1', ga: 8, finding: 'normal', bladder: 'empty' });
_fj();
windowButtons();
 
(function () { var c = Views.canon('crl'); app.states.tv = TTE.clampState('tv', c.state); app.imgDepth = Views.depthOf(Views.BY.crl); })();
_aE(true);
app.settleSoon();  
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
if (!_d.document) return;
var Z$ = _d.Z$, app = _d.ObApp, Ob = Z$.Ob, A = Z$.Anatomy, Echo = Z$.Echo, H = app.hooks, _dr = 8, SPAN = 2.5;
function $(id) { return document.getElementById(id); }
var gen = 0, clip = null, raf = 0, shown = -1;
function rate() { return Ob.rate(Ob.getCase()) || 0; }
function start(r) {
var my = ++gen; clip = null;
_el(r);
if (!rate()) return;
var S = A.SIDX, _a3 = [S.EHRT, S.FHRT, S.FCHAM], x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, k, i, j;
for (j = 0; j < r.H; j++) for (i = 0; i < r.W; i++) { k = r.codes[j * r.W + i]; if (k && _a3.indexOf(k & 255) >= 0) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; } }
if (x1 < 0) return;
 
var F = Echo.OPT.paint === 'physical' ? 1 : 2, px = r.px / F, b = Echo.rasterBegin(r.pose, r.D, px, { bins: 161, step: 1 }), pad = Math.ceil(2 / r.px), _br = b.W * px / 2, _eB = r.W * r.px / 2;
var X0 = Math.max(0, Math.floor(((x0 - pad) * r.px - _eB + _br) / px)), _iv = Math.min(b.W - 1, Math.ceil(((x1 + pad + 1) * r.px - _eB + _br) / px)), _cV = Math.max(0, (y0 - pad) * F), _fI = Math.min(b.H - 1, (y1 + pad + 1) * F);
for (j = 0; j < b.H; j++) for (i = 0; i < b.W; i++) {
var _2 = Math.floor(((i + 0.5) * px - _br + _eB) / r.px), _aO = Math.floor((j + 0.5) / F); if (_2 < 0 || _aO < 0 || _2 >= r.W || _aO >= r.H) continue;
b.codes[j * b.W + i] = r.codes[_aO * r.W + _2]; b.inS[j * b.W + i] = r.inS[_aO * r.W + _2];
}
var _gu = [], f = 0, _lh = S.SHADOW, _lm = S.SKIN;
(function next() {
if (my !== gen) return;
var fr = Object.assign({}, b), _a = b.apex, n = r.pose.n, L = r.pose.L, cv = document.createElement('canvas'), img = new Uint8ClampedArray(b.W * b.H * 4);
fr.codes = b.codes.slice(); fr._fp = b._fp; Ob.setPhase(f / _dr);
try {
for (var j = _cV; j <= _fI; j++) { var y = b.yTop + (j + 0.5) * px; for (var i = X0; i <= _iv; i++) { var k = j * b.W + i, s = b.codes[k] & 255; if (!b.inS[k] || s === _lh || s === _lm) continue; var x = (i + 0.5) * px - _br; fr.codes[k] = A.classify(_a[0] + n[0] * y + L[0] * x, _a[1] + n[1] * y + L[1] * x, _a[2] + n[2] * y + L[2] * x, b.act); } }
} finally { Ob.setPhase(0); }
Echo.shadeRows(fr, img, _cV, _fI + 1); b._fp = fr._fp;
cv.width = _iv - X0 + 1; cv.height = _fI - _cV + 1; cv.getContext('2d').putImageData(new ImageData(img, b.W, b.H), -X0, -_cV);
_gu.push(cv);
if (++f < _dr) setTimeout(next, 0);
else { clip = { f: _gu, x: X0 * px - _br, y: b.yTop + _cV * px, w: cv.width * px, h: cv.height * px, hz: rate() / 60 }; shown = -1; if (!raf) raf = requestAnimationFrame(tick); }
})();
}
function _bs(now) { return Math.floor(((now / 1000 * clip.hz) % 1) * _dr) % _dr; }
function tick(now) { if (!clip || app.frozen) { raf = 0; return; } var i = _bs(now); if (i !== shown) { shown = i; H.redraw(); } raf = requestAnimationFrame(tick); }
function stop() { gen++; clip = null; }
function draw(ctx, g) { if (!clip) return; var c = clip.f[Math.max(0, shown)]; ctx.drawImage(c, clip.x * g.s, clip.y * g.s, clip.w * g.s, clip.h * g.s); }
 
var mm = { on: false, ang: 0, marks: [], drag: false }, cv = $('mmStrip'), base = document.createElement('canvas'), _cz = 32;
function _hp(a, b) { var h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); }
function current() { return app.frozen ? app.frozen.raster : H.last().settled || H.last().raster; }
function _el(r) {
r = r || current(); if (!mm.on || !r) return;
var _aQ = 220, W = 900, pose = r.pose, _M = [], p, d, a = mm.ang * r.half, _9 = Math.cos(a), _ag = Math.sin(a), blk = 1e9;
if (r.blk) blk = r.blk.d[Math.max(0, Math.min(r.blk.nb - 1, Math.round((a + r.half) / (2 * r.half) * (r.blk.nb - 1))))];
function scan(z0, z1) {
_M = [];
for (p = 0; p < _cz; p++) {
Ob.setPhase(p / _cz); var col = new Uint8Array(_aQ);
for (d = 0; d < _aQ; d++) { var _bL = z0 + (d + 0.5) / _aQ * (z1 - z0), y = (r.R + _bL) * _9, x = (r.R + _bL) * _ag, _a = r.apex; col[d] = _bL > blk + 2.5 ? A.MAT.SHADOW : A.classify(_a[0] + pose.n[0] * y + pose.L[0] * x, _a[1] + pose.n[1] * y + pose.L[1] * x, _a[2] + pose.n[2] * y + pose.L[2] * x) >> 8; }
_M.push(col);
}
Ob.setPhase(0);
}
 
scan(0, r.D); var _dp = 1e9, _cy = -1, q;
for (d = 0; d < _aQ; d++) for (q = 1; q < _cz; q++) if (_M[q][d] !== _M[0][d]) { _dp = Math.min(_dp, d); _cy = Math.max(_cy, d); break; }
mm.moves = _cy >= 0; mm.z = [0, r.D];
if (mm.moves) { var mid = (_dp + _cy) / 2 / _aQ * r.D, h = Math.max(11, (_cy - _dp) / _aQ * r.D * 0.9); mm.z = [Math.max(0, mid - h), Math.min(r.D, mid + h)]; scan(mm.z[0], mm.z[1]); }
var hz = rate() / 60, _am = new ImageData(W, _aQ), M = A.MAT;
for (var i = 0; i < W; i++) { var c = _M[Math.floor(((i / W * SPAN * hz) % 1) * _cz) % _cz]; for (d = 0; d < _aQ; d++) { var m = c[d], fluid = m === M.FLUID || m === M.FLUIDB || m === M.BLOOD, v = fluid ? 0.02 : (Echo.BASE[m] || 0) * (0.72 + 0.56 * _hp(d, 1) + 0.3 * (_hp(d, 3 + Math.floor(i / 3)) - 0.5)); v = Math.pow(Math.max(0, v), 0.85) * 255; var k = (d * W + i) * 4; _am.data[k] = v; _am.data[k + 1] = v * 0.985; _am.data[k + 2] = v * 0.95; _am.data[k + 3] = 255; } }
base.width = W; base.height = _aQ; base.getContext('2d').putImageData(_am, 0, 0);
_e4();
}
function _e4() {
if (!mm.on) return; var dpr = _d.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight; if (!w) return;
cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); var c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.drawImage(base, 0, 0, w, h);
c.shadowColor = '#000'; c.shadowBlur = 3; c.fillStyle = '#e6e8eb'; c.font = '10px ui-monospace, Menlo, monospace'; for (var t = 0; t <= SPAN; t += 0.5) { var x = t / SPAN * w; c.fillRect(x, h - 6, 1, 6); if (t && t < SPAN) c.fillText(t.toFixed(1) + ' s', x + 3, h - 3); }
if (mm.moves) { c.textAlign = 'right'; c.fillText((mm.z[0] / 10).toFixed(1) + ' cm', w - 4, 11); c.fillText((mm.z[1] / 10).toFixed(1) + ' cm', w - 4, h - 12); c.textAlign = 'left'; }
c.strokeStyle = '#f2ae2e'; c.lineWidth = 1.5; mm.marks.forEach(function (q) { c.beginPath(); c.moveTo(q * w, 0); c.lineTo(q * w, h); c.stroke(); });
var b = beat(), _ar = !mm.moves ? 'No movement on this line. Drag the amber line on the picture through the heart.' : b ? 'One beat = ' + (60 / b).toFixed(2) + ' s, ' + b + ' beats per minute.' : mm.marks.length ? 'Now click the same point on the next beat.' : 'Click the same point on two neighbouring beats to get the rate.';
$('mmSay').textContent = _ar;
}
function beat() { if (mm.marks.length < 2) return null; var dt = Math.abs(mm.marks[1] - mm.marks[0]) * SPAN; return dt > 0.05 ? Math.round(60 / dt) : null; }
function overlay(ctx, g) { if (!mm.on || !g) return; var a = mm.ang * g.half; ctx.save(); ctx.strokeStyle = '#f2ae2e'; ctx.lineWidth = 1.4; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(g.ax + Math.sin(a) * g.R * g.s, g.ay + Math.cos(a) * g.R * g.sy); ctx.lineTo(g.ax + Math.sin(a) * (g.R + g.D) * g.s, g.ay + Math.cos(a) * (g.R + g.D) * g.sy); ctx.stroke(); ctx.restore(); }
function setMmode(on) { mm.on = !!on; mm.marks = []; $('mmWrap').hidden = !mm.on; $('btnMmode').setAttribute('aria-pressed', mm.on); $('echo').style.cursor = mm.on ? 'ew-resize' : ''; if (mm.on) { aim(); _el(); } H.redraw(); if (app.onBeat) app.onBeat(null); }
 
function aim() { var r = current(); if (!r) return; var S = A.SIDX, _a3 = [S.EHRT, S.FCHAM], sx = 0, sy = 0, n = 0; _a3.forEach(function (s) { sx += r.sx[s]; sy += r.sy[s]; n += r.cnt[s]; }); if (app.mode === 'explore' && n) mm.ang = Math.max(-0.95, Math.min(0.95, Math.atan2(sx / n, sy / n) / r.half)); else mm.ang = 0; }
var echo = $('echo');
function _hW(e) { var g = H.geo(), _a9 = echo.getBoundingClientRect(); if (!g) return; mm.ang = Math.max(-0.97, Math.min(0.97, Math.atan2(e.clientX - _a9.left - g.ax, Math.max(10, (e.clientY - _a9.top - g.ay) * (g.sy < 0 ? -1 : 1))) / g.half)); mm.marks = []; H.redraw(); _el(); if (app.onBeat) app.onBeat(null); }
echo.addEventListener('pointerdown', function (e) { if (!mm.on || (app.calipersArmed && app.calipersArmed())) return; mm.drag = true; echo.setPointerCapture(e.pointerId); _hW(e); e.preventDefault(); });
echo.addEventListener('pointermove', function (e) { if (mm.drag) _hW(e); });
['pointerup', 'pointercancel'].forEach(function (k) { echo.addEventListener(k, function () { mm.drag = false; }); });
cv.addEventListener('pointerdown', function (e) { var _a9 = cv.getBoundingClientRect(), q = Math.max(0, Math.min(1, (e.clientX - _a9.left) / _a9.width)); if (mm.marks.length >= 2) mm.marks = []; mm.marks.push(q); _e4(); if (app.onBeat) app.onBeat(beat()); });
$('btnMmode').onclick = function () { app.toggleMmode(); };
app.toggleMmode = function () { if (app.mode === 'read') return; setMmode(!mm.on); };
_d.addEventListener('resize', _e4);
var _iG = { start: start, stop: stop, draw: draw, overlay: overlay, setMmode: setMmode, beat: beat, state: mm, playing: function () { return !!clip; }, SPAN: SPAN };
app.cine = Z$.Cine = _iG;
app.overlay = function (ctx, g) { overlay(ctx, g); };
H.render(true);
})(typeof window !== 'undefined' ? window : globalThis);

;
(function (_d) {
'use strict';
if (!_d.document) return;
var Z$ = _d.Z$, app = _d.ObApp, Ob = Z$.Ob, Views = Z$.Views, TTE = Z$.TTE, C = Z$.Coach, _cJ = Z$.Reading, Cine = Z$.Cine, Profile = Z$.Profile, H = app.hooks, starStr = H.starStr;
function $(id) { return document.getElementById(id); }
function _O(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function _s(x, d) { var m = Math.pow(10, d || 0); return Math.round(x * m) / m; }
function _H(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }
function box(_c, title, lines, cls) { _c.hidden = false; _c.className = 'result-box ' + (cls || ''); _c.innerHTML = '<div class="rh">' + _O(title) + '</div>' + lines.filter(Boolean).map(function (l) { return '<p class="rp">' + _O(l) + '</p>'; }).join(''); }
function _fo(host, items, on, _P) { host.innerHTML = ''; items.forEach(function (_a) { var b = document.createElement('button'); b.type = 'button'; b.textContent = _a[1]; b.setAttribute('data-v', _a[0]); b.setAttribute('aria-pressed', _a[0] === on); b.onclick = function () { _P(_a[0]); }; host.appendChild(b); }); }
var _aJ = $('echo'), saved = null, _hk = ['explore', 'acquire', 'measure', 'read'], STAGES = [['np', 'Not pregnant'], ['t1', 'First trimester'], ['t2', 'Second or third']];
function _eT(_a) { var d = { stage: 't1', ga: 8, finding: 'normal', version: 'ante', bladder: 'empty', lie: 'cephalic', placenta: 'posterior', fluid: 'normal', fhr: 'normal', free: 'none' }; for (var k in _a) d[k] = _a[k]; return d; }
 
function setMode(m) {
if (_hk.indexOf(m) < 0 || m === app.mode) return;
if (app.frozen) app.unfreeze();
H.cancelAnim(); Cine.setMmode(false);
var from = app.mode;
if (from === 'explore') saved = { c: Ob.getCase(), win: app.win, states: JSON.parse(JSON.stringify(app.states)), depth: app.imgDepth };
if (from === 'read') _kg();
if (from === 'measure') { app.hideCase = false; cal.active = -1; cursor(); }
app.mode = m;
_hk.forEach(function (k) { $(k + 'Body').hidden = k !== m; document.body.classList.toggle('mode-' + k, k === m); });
document.querySelectorAll('#modeTabs button').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-mode') === m); });
if (m === 'explore' && saved) { var s = saved; saved = null; app.win = s.win; app.states = s.states; app.imgDepth = s.depth; H.applyCase(s.c); H.setFeedbackView(null); H.setResult(''); H.updateNearest(); }
if (m === 'acquire') _b3(_j.id || Views.LIST[0].id);
if (m === 'measure') _eW();
if (m === 'read') _jx();
}
app.setMode = setMode;
document.querySelectorAll('#modeTabs button').forEach(function (b) { b.onclick = function () { setMode(b.getAttribute('data-mode')); }; });
 
var _j = { id: 'iup', stage: 't1', hints: 0, shown: false, extra: null }, _kz = { np: { stage: 'np', ga: 0 }, t1: { stage: 't1', ga: 8 }, t2: { stage: 't2', ga: 24, bladder: 'half' } };
function _hN(id) { return Profile.data().acquire[id] || { best: 0, tries: 0, passes: 0 }; }
function acqList() {
_fo($('acqStage'), STAGES, _j.stage, function (s) { _j.stage = s; _j.extra = null; _b3(s === 't2' ? 'os' : 'ut-sag'); });
var _ak = $('acqList'); _ak.innerHTML = '';
Views.list().forEach(function (v) {
var a = _hN(v.id), b = document.createElement('button'); b.type = 'button'; b.className = 'tgt' + (v.id === _j.id ? ' on' : ''); b.setAttribute('data-target', v.id); b.setAttribute('aria-pressed', v.id === _j.id);
b.innerHTML = '<span class="tn">' + _O(v.short) + '</span><span class="ts" title="' + (a.tries ? a.tries + ' tries, best ' + a.best + ' stars' : 'not tried') + '">' + (a.best ? starStr(a.best) : a.tries ? '☆☆☆' : '') + '</span>';
b.onclick = function () { _b3(v.id); }; _ak.appendChild(b);
});
}
function _b3(id) {
var v = Views.BY[id]; _j.id = id; _j.hints = 0; _j.shown = false; if (app.frozen) app.unfreeze(); H.cancelAnim();
var c = _eT(_j.extra || _kz[_j.stage]); if (v.bladder && c.stage !== 't2') c.bladder = v.bladder;
H.applyCase(c); app.states[v.window] = TTE.clampState(v.window, TTE.WINDOWS[v.window].home); app.setWindow(v.window); app.imgDepth = Views.depthOf(v);
$('acqName').textContent = v.name;
var need = Views.reqs(v).map(function (r) { return Views.reqKey(r); });
$('acqReq').textContent = 'Must be in the picture: ' + C.join(C.names(need)) + '.' + (v.bladder && _j.stage !== 't2' ? ' Bladder ' + v.bladder + '.' : '');
$('acqHint').hidden = true; $('acqResult').hidden = true; H.setFeedbackView(v); H.setResult(''); acqList();
}
function _fJ() {
var s = Views.score(_j.id, app.state, _j.hints > 0), w = app.win === Views.BY[_j.id].window;
if (!w) { box($('acqResult'), 'Other window', ['This view is found from the ' + TTE.WINDOWS[Views.BY[_j.id].window].name.toLowerCase() + ' window.'], 'fail'); return; }
var t = C.acquire(_j.id, s), stars = _j.shown ? 0 : s.stars;
if (!_j.shown) Profile.update(function (d) { var a = d.acquire[_j.id] || (d.acquire[_j.id] = { best: 0, tries: 0, passes: 0 }); a.tries++; if (s.pass) { a.passes++; a.best = Math.max(a.best, stars); } });
box($('acqResult'), t.title + (s.pass ? ' ' + starStr(s.stars) : ''), [t.text, s.pass && _j.shown ? 'You were shown this one, so it is not counted. Reset the probe and find it yourself.' : s.pass && _j.hints ? 'A hint was used: two stars at most.' : ''], s.pass ? 'pass' : 'fail');
H.setResult(t.title + (s.pass ? ', ' + s.stars + ' stars' : '')); acqList();
}
$('btnAcqCheck').onclick = _fJ;
$('btnAcqHint').onclick = function () { _j.hints++; $('acqHint').hidden = false; $('acqHint').textContent = 'Working it out…'; setTimeout(function () { $('acqHint').textContent = C.hint(_j.id, app.win, app.state); }, 30); };
$('btnAcqShow').onclick = function () { _j.shown = true; $('acqResult').hidden = true; H.goToView(_j.id, 1800); };
$('btnAcqNext').onclick = function () { var l = Views.list(), i = l.map(function (v) { return v.id; }).indexOf(_j.id), k; for (k = 1; k <= l.length; k++) if (!_hN(l[(i + k) % l.length].id).best) return _b3(l[(i + k) % l.length].id); _b3(l[(i + 1) % l.length].id); };
$('btnAcqCase').onclick = function () { var c = C.randomCase(_j.stage); if (_j.stage === 'np') { c.finding = 'normal'; c.version = C.pick(['ante', 'ante', 'retro']); } _j.extra = c; Ob.setCase(_eT(c)); _b3(Views.applicable(Views.BY[_j.id]) ? _j.id : Views.list()[0].id); };
 
var _v = { stage: 't2', kind: 'bpd', done: false }, cal = { slots: [], active: -1, hover: null, drag: null, fid: 0 };
app.calipersArmed = function () { return app.mode === 'measure' && !!app.frozen && cal.active >= 0; };
function cursor() { _aJ.style.cursor = app.calipersArmed() ? 'crosshair' : Cine.state.on ? 'ew-resize' : ''; }
function _j9() { var T = Ob.truth(); return C.kindsFor(_v.stage).filter(function (k) { return (k !== 'fhr' || T.fhr) && (k !== 'crl' || T.crl); }); }
function _eW(keep) {
if (app.frozen) app.unfreeze(); H.cancelAnim(); app.hideCase = true;
if (!keep) H.applyCase(_eT(C.randomCase(_v.stage)));
var _eN = _j9(); if (_eN.indexOf(_v.kind) < 0) _v.kind = _eN[0];
if (!keep) { var w = (Views.BY[C.KINDS[_v.kind].view] || Views.BY[_v.stage === 't2' ? 'heart' : 'crl']).window; app.states[w] = TTE.clampState(w, TTE.WINDOWS[w].home); app.setWindow(w); }
_fo($('msrStage'), STAGES, _v.stage, function (s) { _v.stage = s; _eW(); });
_fo($('msrKind'), _eN.map(function (k) { return [k, C.KINDS[k].name]; }), _v.kind, function (k) { _fs(k); });
_fs(_v.kind);
}
function _fs(k) {
_v.kind = k; _v.done = false; cal.slots = []; cal.active = -1; cal.hover = null; if (app.frozen) app.unfreeze();
var K = C.KINDS[k]; $('msrKind').querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === k); });
$('msrHow').textContent = K.how; $('msrResult').hidden = true; Cine.setMmode(!!K.mm); H.setResult(''); H.setFeedbackView(K.view ? Views.BY[K.view] : null); slots(); cursor();
}
app.setMeasureKind = _fs;
function _lr(i) { var s = cal.slots[i]; return s && s.b ? _H(s.a, s.b) : null; }
function _io() { var K = C.KINDS[_v.kind]; return K.mm ? [Cine.beat()] : K.slots.map(function (n, i) { return _lr(i); }); }
function slots() {
var K = C.KINDS[_v.kind], h = $('msrSlots'), _bc = _io(); h.innerHTML = '';
K.slots.forEach(function (n, i) {
var d = document.createElement('div'), s = document.createElement('span'), v = document.createElement('span'), b = document.createElement('button'); d.className = 'slot' + (cal.active === i ? ' on' : ''); s.className = 'sl'; s.textContent = n; v.className = 'sv'; v.textContent = _bc[i] ? _s(_bc[i], K.mm ? 0 : 1) + (K.mm ? ' bpm' : ' mm') : '—';
d.appendChild(s); d.appendChild(v);
if (!K.mm) { b.type = 'button'; b.className = 'btn'; b.textContent = _bc[i] ? 'Again' : 'Measure'; b.setAttribute('data-slot', i); b.onclick = function () { arm(i); }; d.appendChild(b); }
h.appendChild(d);
});
var all = _bc.every(function (v) { return v != null; }); $('btnMsrSubmit').disabled = !all || _v.done;
$('msrEst').textContent = K.calc && all ? 'Circumference ' + _s(K.calc(_bc)) + ' mm' : '';
$('msrStatus').textContent = K.mm ? 'Drag the amber line on the picture through the heart, then click two neighbouring beats on the strip.' : cal.active < 0 ? (all ? 'Submit, or measure again.' : 'Find the view, then press Measure.') : cal.slots[cal.active] && !cal.slots[cal.active].b ? 'Click the second point.' : cal.slots[cal.active] ? 'Drag either end to adjust, or submit.' : 'Click the first point.';
}
app.onBeat = function () { if (app.mode === 'measure' && C.KINDS[_v.kind].mm) slots(); };
function arm(i) { if (!app.frozen) { app.freeze(); cal.slots = []; } cal.fid = app.frozen.id; delete cal.slots[i]; cal.active = i; cal.hover = null; _v.done = false; $('msrResult').hidden = true; slots(); cursor(); H.redraw(); }
function _fD(e) { var g = H.geo(), _a9 = _aJ.getBoundingClientRect(); return [(e.clientX - _a9.left - g.ax) / g.s, (e.clientY - _a9.top - g.ay) / g.sy]; }
_aJ.addEventListener('pointerdown', function (e) {
if (!app.calipersArmed()) return; e.preventDefault(); var p = _fD(e), g = H.geo(), s = cal.slots[cal.active], tol = 14 / g.s;
if (s && s.b) { cal.drag = _H(p, s.a) < tol ? 'a' : _H(p, s.b) < tol ? 'b' : null; if (cal.drag) { _aJ.setPointerCapture(e.pointerId); return; } cal.slots[cal.active] = { a: p }; }
else if (s) { s.b = p; var n = C.KINDS[_v.kind].slots.length; if (cal.active + 1 < n && !cal.slots[cal.active + 1]) cal.active++; }
else cal.slots[cal.active] = { a: p };
cal.hover = null; slots(); H.redraw();
});
_aJ.addEventListener('pointermove', function (e) { if (!app.calipersArmed()) return; var s = cal.slots[cal.active]; if (cal.drag) { s[cal.drag] = _fD(e); slots(); H.redraw(); } else if (s && !s.b) { cal.hover = _fD(e); H.redraw(); } });
['pointerup', 'pointercancel'].forEach(function (k) { _aJ.addEventListener(k, function () { cal.drag = null; }); });
app.overlay = function (ctx, g) {
Cine.overlay(ctx, g); if (app.mode !== 'measure' || !app.frozen || !g || cal.fid !== app.frozen.id) return;
function px(p) { return [g.ax + p[0] * g.s, g.ay + p[1] * g.sy]; }
cal.slots.forEach(function (s, i) {
if (!s) return; var a = px(s.a), b = s.b ? px(s.b) : i === cal.active && cal.hover ? px(cal.hover) : null, col = i === cal.active ? '#f2ae2e' : '#7ee2ff'; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.6;
[a, b].forEach(function (q) { if (!q) return; ctx.beginPath(); ctx.moveTo(q[0] - 7, q[1]); ctx.lineTo(q[0] + 7, q[1]); ctx.moveTo(q[0], q[1] - 7); ctx.lineTo(q[0], q[1] + 7); ctx.stroke(); });
if (b) { ctx.save(); ctx.setLineDash([3, 4]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.restore(); var t = _s(_H(s.a, s.b || cal.hover), 1) + ' mm'; ctx.font = '600 12px ui-monospace, Menlo, monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(t, b[0] + 10, b[1] - 10); ctx.fillText(t, b[0] + 10, b[1] - 10); }
});
};
var _lP = app.unfreeze; app.unfreeze = function () { _lP(); };
$('btnMsrSubmit').onclick = function () {
var K = C.KINDS[_v.kind], v = _io(), _1 = app.frozen, j = C.judge(_v.kind, v, K.mm ? null : _1 ? _1.state : app.state, _1 ? _1.win : app.win), u = K.unit, _T = u === 'mm' && j.truth < 100 ? 1 : 0;
_v.done = true; Profile.update(function (d) { d.measure = d.measure || {}; var m = d.measure[_v.kind] || (d.measure[_v.kind] = { n: 0, passed: 0, last: null }); m.n++; if (j.ok) m.passed++; m.last = j.err; });
box($('msrResult'), j.ok ? 'Accepted' : 'Not accepted', ['You measured ' + _s(j.value, _T) + ' ' + u + '. The model holds ' + _s(j.truth, _T) + ' ' + u + ' (' + (j.err >= 0 ? '+' : '−') + Math.abs(j.err).toFixed(0) + ' %).'].concat(j.lines), j.ok ? 'pass' : 'fail');
H.setResult(K.name + ' ' + _s(j.value, 1) + ' against ' + _s(j.truth, 1)); slots();
};
$('btnMsrNew').onclick = function () { _eW(); };
$('btnMsrGo').onclick = function () { var K = C.KINDS[_v.kind], id = K.view || (_v.stage === 't2' ? 'heart' : 'crl'); cal.slots = []; cal.active = -1; slots(); cursor(); H.goToView(id, 1500, function () { if (K.mm) setTimeout(function () { Cine.setMmode(true); }, 400); }); };
 
var rd = { list: [], i: 0, item: null, ans: [], token: 0, labels: true };
function _jx() { rd.labels = app.labels; H.setLabels(false); app.blank = true; H.redraw(); $('readStart').hidden = false; $('readRun').hidden = true; $('readDone').hidden = true; hist(); }
function _kg() { rd.token++; app.locked = false; app.blank = false; app.hideCase = false; H.setLabels(rd.labels); }
function hist() { var r = Profile.data().rounds || []; $('readHist').textContent = r.length ? 'Your last rounds: ' + r.slice(-5).map(function (x) { return x.score + ' of 10'; }).join(', ') + '.' : ''; }
function _h6() { rd.list = _cJ.plan(); rd.i = 0; rd.ans = []; $('readStart').hidden = true; $('readDone').hidden = true; $('readRun').hidden = false; _eX(); }
$('btnReadStart').onclick = _h6;
function _eX() {
var my = ++rd.token, kind = rd.list[rd.i], n = 0; rd.item = null; app.blank = true; app.locked = true; app.hideCase = true; Cine.stop(); H.redraw();
$('rdProg').textContent = 'Image ' + (rd.i + 1) + ' of ' + rd.list.length + (rd.ans.length ? ' · ' + rd.ans.filter(function (a) { return a.ok; }).length + ' right so far' : ''); $('rdTitle').textContent = _cJ.KINDS[kind].title; $('rdAsk').textContent = ''; $('rdAnswers').innerHTML = ''; $('rdResult').hidden = true; $('btnRdNext').hidden = true; $('rdWait').hidden = false; H.setLabels(false); H.setFeedbackView(null);
(function _iL() { if (my !== rd.token) return; var it = _cJ.make(kind); if (!it && ++n < 25) return setTimeout(_iL, 10); if (!it) { rd.i++; return rd.i < rd.list.length ? _eX() : _gq(); } show(it); })();
}
app.readShow = show;  
function show(it) {
rd.item = it; app.locked = false; app.win = it.window; app.states[it.window] = TTE.clampState(it.window, it.state); app.imgDepth = it.depth; H.applyCase(it.cs); app.locked = true; app.blank = false; H.render(true);
$('rdWait').hidden = true; $('rdAsk').textContent = it.ask;
it.opts.forEach(function (_a, i) { var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-a', _a[0]); b.innerHTML = '<span class="kb">' + (i + 1) + '</span>' + _O(_a[1]); b.onclick = function () { answer(_a[0]); }; $('rdAnswers').appendChild(b); });
}
function answer(a) {
var it = rd.item; if (!it || it.done) return; it.done = true; var j = _cJ.judge(it, a); rd.ans.push({ kind: it.kind, ok: j.ok, a: a, key: it.key, title: it.title });
$('rdAnswers').querySelectorAll('button').forEach(function (b) { var k = b.getAttribute('data-a'); b.disabled = true; if (k === it.key) b.classList.add('right'); if (k === a) b.classList.add('mine'); });
var _kc = it.opts.filter(function (_a) { return _a[0] === it.key; })[0][1], extra = '';
if (it.kind === 'os' && it.truth.os != null && it.key !== 'previa') extra = 'Distance to the internal os in this case: ' + _s(it.truth.os / 10, 1) + ' cm.';
if (it.kind === 'fluid') extra = 'Deepest pocket in this case: ' + _s(it.truth.dvp.mm / 10, 1) + ' cm.';
if (it.kind === 'early' && it.key === 'epl') extra = it.truth.crl ? 'This embryo is ' + _s(it.truth.crl) + ' mm long.' : 'Mean sac diameter in this case: ' + _s(it.truth.msd) + ' mm.';
box($('rdResult'), j.ok ? 'Right' : 'The answer: ' + _kc, [j.text, extra], j.ok ? 'pass' : 'fail'); H.setLabels(true); H.setResult((j.ok ? 'right' : 'wrong') + ', answered ' + a + ', key ' + it.key);
Profile.update(function (d) { var _a = d.identify['read:' + it.kind] || (d.identify['read:' + it.kind] = { seen: 0, correct: 0 }); _a.seen++; if (j.ok) _a.correct++; });
$('btnRdNext').hidden = false; $('btnRdNext').textContent = rd.i + 1 < rd.list.length ? 'Next →' : 'See the round';
}
$('btnRdNext').onclick = function () { rd.i++; if (rd.i < rd.list.length) _eX(); else _gq(); };
function _gq() {
var ok = rd.ans.filter(function (a) { return a.ok; }).length, h; app.blank = true; H.redraw(); $('readRun').hidden = true; $('readDone').hidden = false;
Profile.update(function (d) { d.rounds = d.rounds || []; d.rounds.push({ when: new Date().toISOString(), score: ok, of: rd.ans.length }); });
h = '<div class="rd-sum"><div class="rd-big">' + ok + ' of ' + rd.ans.length + '</div><table><tbody>' + rd.ans.map(function (a) { return '<tr><td>' + (a.ok ? '✓' : '✗') + '</td><td>' + _O(a.title) + '</td><td>' + _O(_cJ.KINDS[a.kind].opts.filter(function (_a) { return _a[0] === a.key; })[0][1]) + '</td></tr>'; }).join('') + '</tbody></table></div>';
$('readDone').innerHTML = h; var b = document.createElement('button'); b.className = 'btn primary wide'; b.type = 'button'; b.textContent = 'Another round'; b.onclick = _h6; $('readDone').appendChild(b);
}
app.readState = rd;
document.addEventListener('keydown', function (e) {
var t = e.target && e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || e.metaKey || e.ctrlKey) return; if (document.querySelector('.modal:not([hidden])')) return;
if (app.mode === 'read' && rd.item) { if (/^[1-9]$/.test(e.key)) { var _a = rd.item.opts[+e.key - 1]; if (_a) answer(_a[0]); } else if (e.key === 'Enter' && rd.item.done && t !== 'BUTTON') $('btnRdNext').click(); }
else if (app.mode === 'acquire' && e.key === 'Enter' && t !== 'BUTTON') _fJ();
});
document.body.classList.add('mode-explore');
})(typeof window !== 'undefined' ? window : globalThis);

