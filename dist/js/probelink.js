/* ObGyn POCUS Simulator — © 2026 Yuriy Bronshteyn. All rights reserved. */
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
function _i8(x) { return x < -1 ? -1 : x > 1 ? 1 : x; }
 
function decompose(M) {
 
var n = [-M[1], -M[4], -M[7]], i = [M[0], M[3], M[6]];
 
var _bV = [n[0], n[2], -n[1]], _aa = [i[0], i[2], -i[1]];
var _eo = [_bV[1] * _aa[2] - _bV[2] * _aa[1], _bV[2] * _aa[0] - _bV[0] * _aa[2], _bV[0] * _aa[1] - _bV[1] * _aa[0]];
var fan = Math.asin(_i8(_eo[2]));
var rot = Math.atan2(-_eo[0], _eo[1]);
var _f5 = Math.cos(rot), sr = Math.sin(rot), _ba = Math.sin(fan), _i6 = Math.cos(fan);
var _bP = [_f5, sr, 0], n2 = [sr * _ba, -_f5 * _ba, _i6];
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
var _iR = [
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
 
function _ig(s) {
var out = [], i, c;
for (i = 0; i < s.length; i++) {
c = s.charCodeAt(i);
if (c < 128) out.push(c);
else if (c < 2048) out.push(192 | c >> 6, 128 | c & 63);
else out.push(224 | c >> 12, 128 | (c >> 6) & 63, 128 | c & 63);
}
return out;
}
function _dN(s) { var b = _ig(s); return [b.length >> 8, b.length & 255].concat(b); }
function _kX(n) { var out = []; do { var d = n % 128; n = Math.floor(n / 128); out.push(n ? d | 128 : d); } while (n); return out; }
function _cD(type, body) { return new Uint8Array([type].concat(_kX(body.length)).concat(body)); }
function _dq(url, _kB, _du, _kA) {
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
var _hm = 1, len = 0, pos = 1, d;
do {
if (pos >= _8.length) return;
d = _8[pos++]; len += (d & 127) * _hm; _hm *= 128;
} while (d & 128);
if (_8.length < pos + len) return;
var type = _8[0] >> 4, body = _8.subarray(pos, pos + len);
_8 = _8.slice(pos + len);
if (type === 2) {  
clearTimeout(_f3);
if (body[1] === 0) { self.ok = true; self.ping = setInterval(function () { try { ws.send(_cD(0xC0, [])); } catch (e) { } }, 25000); _kB(); }
else { self.close(); _du(); }
} else if (type === 3) {  
var tl = body[0] << 8 | body[1], _bC = '', i;
for (i = 0; i < tl; i++) _bC += String.fromCharCode(body[2 + i]);
var _hw = body.subarray(2 + tl), _ar = '';
try { _ar = decodeURIComponent(escape(String.fromCharCode.apply(null, _hw))); } catch (e) { _ar = String.fromCharCode.apply(null, _hw); }
_kA(_bC, _ar);
}
}
};
}
_dq.prototype.sub = function (_bC) {
var body = [this.pid >> 8, this.pid & 255].concat(_dN(_bC)).concat([0]); this.pid++;
try { this.ws.send(_cD(0x82, body)); } catch (e) { }
};
_dq.prototype.pub = function (_bC, text) {
var body = _dN(_bC).concat(_ig(text));
try { this.ws.send(_cD(0x30, body)); } catch (e) { }
};
_dq.prototype.close = function () {
this.closed = true; clearInterval(this.ping);
try { this.ws.send(_cD(0xE0, [])); } catch (e) { }
try { this.ws.close(); } catch (e) { }
};
 
var _hP = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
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
var brokers = (opts.brokers || _iR).slice(), _l = 0;
function _ic() {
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
_ic();
},
function (_bC, _ar) { self._recv(_ar); });
}
_ic();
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
function _gx(_I) {  
return new Promise(function (_p) {
if (_I.iceGatheringState === 'complete') return _p();
var t = setTimeout(_p, 2500);
_I.addEventListener('icegatheringstatechange', function () {
if (_I.iceGatheringState === 'complete') { clearTimeout(t); _p(); }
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
var _I = this._pc = new RTCPeerConnection(_hP);
this._wireDc(_I.createDataChannel('probe'));
_I.createOffer().then(function (_a) { return _I.setLocalDescription(_a); })
.then(function () { return _gx(_I); })
.then(function () { self._raw({ t: 'offer', sdp: _I.localDescription.sdp }); })
.catch(function () { });
} catch (e) { this._pc = null; }
};
_4.prototype._answer = function (sdp) {
var self = this;
if (!_d.RTCPeerConnection) return;
this._teardownRtc();
try {
var _I = this._pc = new RTCPeerConnection(_hP);
_I.ondatachannel = function (_C) { self._wireDc(_C.channel); };
_I.setRemoteDescription({ type: 'offer', sdp: sdp })
.then(function () { return _I.createAnswer(); })
.then(function (a) { return _I.setLocalDescription(a); })
.then(function () { return _gx(_I); })
.then(function () { self._raw({ t: 'answer', sdp: _I.localDescription.sdp }); })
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
if (!_d.document) return;  
var Z$ = _d.Z$, Motion = Z$.Motion, Link = Z$.Link;
function $(id) { return document.getElementById(id); }
var _cR = new Motion.Tracker();
var session = null, _hl = false, du = 0, dv = 0, _g8 = null;
var _h1 = 0.35;
 
var _j6 = { direct: 'direct link', relay: 'via relay' };
function status(state, detail) {
var dot = $('statusDot'), _ar = $('statusTxt');
dot.className = state === 'direct' ? 'direct' : state === 'relay' ? 'relay' : (state === 'failed' ? 'bad' : '');
_ar.textContent = state === 'direct' || state === 'relay' ? 'linked' :
state === 'searching' ? 'searching…' : state === 'connecting' ? 'connecting…' :
state === 'failed' ? 'failed' : 'not linked';
$('linkKind').textContent = _j6[state] || '';
var linked = state === 'direct' || state === 'relay';
$('probeUI').className = linked ? 'on' : '';
$('connectCard').style.display = linked ? 'none' : '';
if (detail) $('connectMsg').textContent = detail;
}
 
function _lz(then) {
function _ha() {
_d.addEventListener('deviceorientation', function (_C) {
var ang = (_d.screen && _d.screen.orientation && _d.screen.orientation.angle) || _d.orientation || 0;
_cR.feed(_C.alpha, _C.beta, _C.gamma, ang);
_hl = true;
});
then();
}
if (_d.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') {
DeviceOrientationEvent.requestPermission().then(function (r) {
if (r === 'granted') _ha();
else { $('connectMsg').textContent = 'Motion access was declined — allow it to steer the probe by tilting.'; then(); }
}).catch(function () { $('connectMsg').textContent = 'Motion sensors need the online (https) version of this page.'; then(); });
} else if (_d.DeviceOrientationEvent) _ha();
else { $('connectMsg').textContent = 'No motion sensor on this device — the drag pad still slides the probe.'; then(); }
if (navigator.wakeLock && navigator.wakeLock.request) {  
navigator.wakeLock.request('screen').catch(function () { });
document.addEventListener('visibilitychange', function () {
if (!document.hidden) navigator.wakeLock.request('screen').catch(function () { });
});
}
}
 
function _f2() {
var code = $('codeIn').value.toUpperCase().replace(/[^A-Z2-9]/g, '');
if (code.length !== 5) { $('connectMsg').textContent = 'The code has 5 characters.'; return; }
$('btnConnect').disabled = true;
$('connectMsg').textContent = '';
_lz(function () {
if (session) session.close();
session = Link.join(code, { brokers: _iS() });
var _ir = false;
session.onstatus = function (s, d) {
status(s, d); $('btnConnect').disabled = false;
 
 
if ((s === 'relay' || s === 'direct') && !_ir) { _ir = true; _cR.zero(); du = dv = 0; }
};
session.onmessage = function (m) {
if (m.t === 'win') {
$('winName').textContent = m.name || '—';
$('pressWrap').classList.toggle('on', !!m.press);
if (!m.press) $('press').value = 0;
_cR.zero(); du = dv = 0;  
}
};
});
}
function _iS() {  
try {
var m = location.search.match(/[?&]relay=([^&]+)/);
return m ? [decodeURIComponent(m[1])] : undefined;
} catch (e) { return undefined; }
}
 
var pad = $('pad'), touch = null;
pad.addEventListener('pointerdown', function (_C) { touch = { x: _C.clientX, y: _C.clientY }; pad.classList.add('touching'); pad.setPointerCapture(_C.pointerId); _C.preventDefault(); });
pad.addEventListener('pointermove', function (_C) {
if (!touch) return;
du += (_C.clientX - touch.x) * _h1;  
dv -= (_C.clientY - touch.y) * _h1;  
touch = { x: _C.clientX, y: _C.clientY };
});
function _gk() { touch = null; pad.classList.remove('touching'); }
pad.addEventListener('pointerup', _gk); pad.addEventListener('pointercancel', _gk);
 
$('btnConnect').onclick = _f2;
$('codeIn').addEventListener('keydown', function (_C) { if (_C.key === 'Enter') _f2(); });
$('btnZero').onclick = function () { _cR.zero(); du = dv = 0; if (session) session.send({ t: 'z' }); };
$('btnUnlink').onclick = function () { if (session) { session.close(); session = null; } status('idle'); };
if (navigator.vibrate) $('btnZero').addEventListener('click', function () { navigator.vibrate(30); });
 
var h = (location.hash || '').replace('#', '');
if (h) { $('codeIn').value = h.toUpperCase(); }
 
setInterval(function () {
if (!session || (session.state !== 'direct' && session.state !== 'relay')) return;
var a = _hl ? _cR.read() : null;
 
 
 
 
var _ay = {
t: 'p',
rot: a ? Math.round(a.rot * 10) / 10 : 0,
fan: a ? -Math.round(a.fan * 10) / 10 : 0,
rock: a ? -Math.round(a.rock * 10) / 10 : 0,
du: Math.round(du * 10) / 10, dv: Math.round(dv * 10) / 10,
press: $('pressWrap').classList.contains('on') ? (+$('press').value) / 100 : null,
m: !!a
};
du = dv = 0;
var key = JSON.stringify([_ay.rot, _ay.fan, _ay.rock, _ay.press]);
if (!_ay.du && !_ay.dv && key === _g8) return;  
_g8 = key;
session.send(_ay);
$('aRot').textContent = Math.round(_ay.rot) + '°';
$('aFan').textContent = Math.round(_ay.fan) + '°';
$('aRock').textContent = Math.round(_ay.rock) + '°';
}, 40);
})(typeof window !== 'undefined' ? window : globalThis);

