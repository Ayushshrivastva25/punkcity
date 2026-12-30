// ═══════════════════════════════════════════════════════════════
//  PUNK CITY v3.3 — landmarks drawn from the reference art
//   Punk City : brick viaduct + graffiti train, graffiti walls, neon signs, hanging tyres/banners,
//               burning barrels, fire escapes, holo-billboards, patrol drones
//   Fog City  : water tower, town-hall clock tower, hill mansion, purple lab lightning, autumn trees, marquee neon
//   Stone City: steel viaduct train, cathedral spire, red neon, steam vents, fire escapes
//   Raven City: stone arch tram viaduct with overhead wire, gothic clock tower, circling ravens
//   Titan City: marble aqueduct, golden rotundas, winged statues, cascade fountain, drifting clouds
//  All designs are original; the references only set mood and composition.
// ═══════════════════════════════════════════════════════════════
var LM2 = { on: false, trains: [], birds: [], flames: [], vents: [], drones: [], clouds: [], falls: [], bolts: [], t: 0, vt: 0 };
var _sigCache = {}, _clockM = null, _grafM = [];
function _safe(name, fn) { try { fn(); } catch (e) { if (typeof console !== 'undefined') console.error('LMERR ' + name + ' ' + (e && e.message)); } }
function _lmInst(root, geo, mat, list, put) {
  if (!list.length) return null;
  var m = new THREE.InstancedMesh(geo, mat, list.length), d = new THREE.Object3D();
  list.forEach(function (it, k) { try { d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); put(d, it, k); d.updateMatrix(); m.setMatrixAt(k, d.matrix); } catch (e) { console.error("INST " + e.message + " :: " + String(put).slice(0, 90)); throw e; } });
  root.add(m); return m;
}
var _FACE = [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]];   // normal x, normal z, plane yaw

// ── neon signs ──
function _signMat(text, col, vertical) {
  var key = text + col + (vertical ? 'v' : 'h'); if (_sigCache[key]) return _sigCache[key];
  var w = vertical ? 128 : 512, h = vertical ? 512 : 160;
  var tex = canvasTex(w, h, function (x, cw, ch) {
    x.fillStyle = '#07060c'; x.fillRect(0, 0, cw, ch); x.strokeStyle = col; x.lineWidth = 8; x.strokeRect(6, 6, cw - 12, ch - 12);
    x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = col; x.shadowBlur = 18;
    if (vertical) { var s = text.replace(/ /g, ''), fs = Math.min(76, (ch - 50) / s.length * 0.95); x.font = 'bold ' + fs + 'px Orbitron, Arial Black, sans-serif'; for (var i = 0; i < s.length; i++) x.fillText(s.charAt(i), cw / 2, 30 + (i + 0.5) * (ch - 60) / s.length); }
    else { x.font = 'bold ' + Math.min(92, 1100 / text.length) + 'px Orbitron, Arial Black, sans-serif'; x.fillText(text, cw / 2, ch / 2 + 4); }
  });
  var m = new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }); _sigCache[key] = m; return m;
}
function lmSign(root, text, col, vertical, x, y, z, yaw, w, h) {
  var p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), _signMat(text, col, vertical)); p.position.set(x, y, z); p.rotation.y = yaw; root.add(p); return p;
}
function lmFacadeSigns(root, towers, texts, cols, rnd, n) {
  var pick = towers.slice().sort(function () { return rnd() - 0.5; }).slice(0, n);
  pick.forEach(function (t, k) {
    var f = _FACE[2 + (k % 2)], vertical = k % 3 === 0, text = texts[k % texts.length], col = cols[k % cols.length];
    var off = 14.3, sz = (rnd() - 0.5) * 8;
    lmSign(root, text, col, vertical, t.x + f[0] * off, vertical ? 14 + rnd() * 6 : 6 + rnd() * 4, t.z + sz, f[2], vertical ? 2.6 : 11, vertical ? 10 : 3.4);
  });
}

// ── graffiti walls (Punk City) ──
function _grafMat(k) {
  if (_grafM[k]) return _grafM[k];
  var cols = ['#ff2fb8', '#00ffd0', '#ffb020', '#9dff3a', '#ff4433', '#6c7bff'], tags = ['NO GODS', 'NO MASTERS', 'ANARCHY', 'RIOT', 'PUNK', 'DEAD END'];
  var tex = canvasTex(512, 256, function (x, cw, ch) {
    x.fillStyle = 'rgba(20,14,12,0.55)'; x.fillRect(0, 0, cw, ch);
    for (var i = 0; i < 5; i++) { x.fillStyle = cols[(k + i) % cols.length]; x.globalAlpha = 0.55; x.fillRect(20 + i * 90, 30 + (i % 2) * 70, 120, 80); }
    x.globalAlpha = 1; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 8; x.strokeStyle = '#0a0a0e'; x.font = 'bold 84px Arial Black, sans-serif';
    x.strokeText(tags[k % tags.length], cw / 2, ch / 2); x.fillStyle = cols[(k + 2) % cols.length]; x.fillText(tags[k % tags.length], cw / 2, ch / 2);
    for (var j = 0; j < 14; j++) { x.fillStyle = cols[(k + j) % cols.length]; x.fillRect(30 + j * 33, ch / 2 + 40, 4, 30 + (j * 37) % 60); }       // paint drips
    x.strokeStyle = '#ff2a2a'; x.lineWidth = 6; x.beginPath(); x.arc(60, 60, 34, 0, 6.28); x.stroke(); x.beginPath(); x.moveTo(40, 90); x.lineTo(60, 32); x.lineTo(80, 90); x.stroke();   // anarchy A
  });
  _grafM[k] = new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false }); return _grafM[k];
}
function lmGraffiti(root, towers, rnd, n) {
  towers.slice().sort(function () { return rnd() - 0.5; }).slice(0, n).forEach(function (t, k) {
    var f = _FACE[Math.floor(rnd() * 4)], p = new THREE.Mesh(new THREE.PlaneGeometry(13, 6.5), _grafMat(k));
    p.position.set(t.x + f[0] * 14.12 + (f[0] ? 0 : (rnd() - 0.5) * 8), 3.6 + rnd() * 3, t.z + f[1] * 14.12 + (f[1] ? 0 : (rnd() - 0.5) * 8)); p.rotation.y = f[2]; root.add(p);
  });
}

// ── fire escapes ──
function lmFireEscapes(root, towers, rnd, n) {
  var plat = [], stair = [], rail = [], lm = new THREE.MeshLambertMaterial({ color: 0x1b1d22 });
  towers.slice().sort(function () { return rnd() - 0.5; }).slice(0, n).forEach(function (t) {
    var f = _FACE[Math.floor(rnd() * 4)], top = Math.min(t.h - 3, 10 + Math.floor(rnd() * 4) * 4);
    for (var y = 4; y <= top; y += 4) {
      var o = { x: t.x + f[0] * 15.1, z: t.z + f[1] * 15.1, y: y, ry: f[2] };
      plat.push(o); rail.push(o); if (y + 4 <= top + 0.1) stair.push({ x: o.x, z: o.z, y: y + 2, ry: f[2], s: (y / 4) % 2 ? 1 : -1 });
    }
  });
  _lmInst(root, new THREE.BoxGeometry(9, 0.25, 2.4), lm, plat, function (d, q) { d.position.set(q.x, q.y, q.z); d.rotation.y = q.ry; });
  _lmInst(root, new THREE.BoxGeometry(9, 1.0, 0.1), lm, rail, function (d, q) { var nx = Math.sin(q.ry), nz = Math.cos(q.ry); d.position.set(q.x + nx * 1.2, q.y + 0.6, q.z + nz * 1.2); d.rotation.y = q.ry; });
  _lmInst(root, new THREE.BoxGeometry(1.0, 0.18, 6.2), lm, stair, function (d, q) { d.rotation.order = 'YZX'; d.position.set(q.x, q.y, q.z); d.rotation.set(0, q.ry, q.s * 0.62); d.rotation.order = 'YZX'; });
}

// true when a point along a viaduct would stand on a cross street or avenue
function lmOnStreet(rel, pad) { return Core.ROAD_LINES.some(function (l) { return Math.abs(rel - l) < Core.roadHalf(l) + pad; }); }
// ── viaduct + train / tram ──
var VSTYLE = {
  brick:  { leg: 0x7a3b2e, deck: 0x2e2e34, arch: true },
  steel:  { leg: 0x39444e, deck: 0x242a31, arch: false },
  stone:  { leg: 0x6f6a78, deck: 0x2b2833, arch: true },
  marble: { leg: 0xece6d6, deck: 0xd8d0bc, arch: true, water: true }
};
function lmTrain(root, o) {
  var g = new THREE.Group(), n = o.n || 3, len = o.len || 9.6, i, k, lead = null;
  for (i = 0; i < n; i++) {
    var cg = new THREE.Group(); cg.position.z = (i - (n - 1) / 2) * (len + 0.6);
    addBox(cg, 3.0, 3.0, len, 0, 2.2, 0, lam(o.body));
    addBox(cg, 3.08, 0.95, len - 1.2, 0, 2.6, 0, bas(0xffe6a0));
    addBox(cg, 2.7, 0.4, len - 0.4, 0, 3.85, 0, lam(o.roof || 0x202228));
    addBox(cg, 2.6, 0.5, len, 0, 0.55, 0, lam(0x15151a));
    if (o.band) addBox(cg, 3.1, 0.3, len, 0, 1.55, 0, lam(o.band));
    if (o.graf) for (k = 0; k < 3; k++) { var gc = [0xff2fb8, 0x00ffd0, 0xffb020, 0x9dff3a][(i + k) % 4]; addBox(cg, 3.12, 0.5, 1.4 + (k % 2), 0, 1.75 + (k % 2) * 0.25, -len / 2 + 2 + k * 3, bas(gc)); }
    g.add(cg); if (i === n - 1) lead = cg;
  }
  addBox(lead, 0.7, 0.3, 0.12, -0.8, 1.7, len / 2, bas(0xffffff)); addBox(lead, 0.7, 0.3, 0.12, 0.8, 1.7, len / 2, bas(0xffffff));
  if (o.pole) addBox(g, 0.12, 4, 0.12, 0, 6.2, 0, lam(0x15151a));
  root.add(g);
  var tr = { g: g, axis: o.axis, c: o.c, a0: o.a0 + 20 + n * 5, a1: o.a1 - 20 - n * 5, y: o.y, s: o.a0 + (o.a1 - o.a0) * Math.random(), dir: Math.random() < 0.5 ? 1 : -1, speed: o.speed || 20, wait: 0 };
  LM2.trains.push(tr); return tr;
}
function lmViaduct(root, o) {
  var tv = OW.ALL_CITIES.filter(function (k) { return k.id === 'sunset'; })[0];
  if (tv && Math.abs(o.axis === 'x' ? o.c - tv.cz : o.c - tv.cx) < 240 && Math.abs((o.a0 + o.a1) / 2 - (o.axis === 'x' ? tv.cx : tv.cz)) < 300) return;
  var rv = OW.ALL_CITIES.filter(function (k) { return k.id === 'iron'; })[0];
  if (rv && Math.abs((o.axis === 'x' ? o.c - rv.cz : o.c - rv.cx)) < 240 && Math.abs((o.a0 + o.a1) / 2 - (o.axis === 'x' ? rv.cx : rv.cz)) < 300) return;
  OW.SHELTERS = OW.SHELTERS || []; OW.SHELTERS.push({ axis: o.axis, c: o.c, a0: o.a0, a1: o.a1, w: 8 });
  var st = VSTYLE[o.style] || VSTYLE.steel, y = o.y || 15, L = o.a1 - o.a0, mid = (o.a0 + o.a1) / 2, ax = o.axis === 'x', i;
  function P(a, h, c) { return ax ? { x: a, y: h, z: o.c + c } : { x: o.c + c, y: h, z: a }; }
  function B(len, hh, wd, a, h, c, mat) { var p = P(a, h, c); return addBox(root, ax ? len : wd, hh, ax ? wd : len, p.x, p.y, p.z, mat); }
  B(L, 1.4, 8, mid, y - 0.7, 0, lam(st.deck));                                    // deck
  if (st.water) { B(L, 0.9, 1, mid, y + 0.45, -3.6, lam(st.leg)); B(L, 0.9, 1, mid, y + 0.45, 3.6, lam(st.leg)); }
  else { B(L, 1.1, 0.25, mid, y + 0.55, -3.7, lam(0x15161a)); B(L, 1.1, 0.25, mid, y + 0.55, 3.7, lam(0x15161a)); B(L, 0.15, 0.25, mid, y + 0.08, -0.8, lam(0x8a8f99)); B(L, 0.15, 0.25, mid, y + 0.08, 0.8, lam(0x8a8f99)); }
  B(L, 0.8, 3, mid, y - 1.8, 0, lam(0x15161a));                                   // girder
  var S = st.arch ? 2 * (y - 1.4) + 2.4 : 30, archR = (S - 2.4) / 2, arches = [];
  for (var a = o.a0 + S / 2; a < o.a1 - S / 2 + 1; a += S) {
    if (!lmOnStreet(a - mid, 1.4)) [-11.6, 11.6].forEach(function (cc) { var at = P(a, 0, cc); if (OW.ALL_CITIES.some(function (k) { if (k.id === 'punk' || typeof cityLots !== 'function') return false; var L = cityLots(k); return Object.keys(L).some(function (n) { return Math.hypot(at.x - L[n][0], at.z - L[n][1]) < 46; }); })) return;   // no columns in front of a shop or garage
      B(2.4, y - 1.4, 2.4, a, (y - 1.4) / 2, cc, lam(st.leg)); var p = P(a, 0, cc); addCol(p.x, p.z, 1.3, 1.3, 'prop'); });
    if (!st.arch) B(2.2, 1.8, 24, a, y - 2.3, 0, lam(st.leg));
    else if (a + S < o.a1 - S / 2 + 1 && !lmOnStreet(a - mid, 1.4) && !lmOnStreet(a + S - mid, 1.4)) [-9, 9].forEach(function (cc) { var p = P(a + S / 2, 0, cc); arches.push({ x: p.x, z: p.z }); });
    if (o.wire) { B(0.2, 7, 0.2, a, y + 3.5, 5, lam(0x15161a)); }
  }
  if (arches.length) { var tg = new THREE.TorusGeometry(archR, 1.0, 5, 14, Math.PI); _lmInst(root, tg, lam(st.leg), arches, function (d, q) { d.position.set(q.x, 0, q.z); d.rotation.y = ax ? 0 : Math.PI / 2; }); }
  if (o.wire) { B(L, 0.08, 0.08, mid, y + 6.2, 5, lam(0x15161a)); }
  if (st.water) {                                                                // water channel (aqueduct)
    var wm = new THREE.MeshBasicMaterial({ map: LM2.waterTex(), transparent: true, opacity: 0.85 }), wp = new THREE.Mesh(new THREE.PlaneGeometry(ax ? L : 5.4, ax ? 5.4 : L), wm);
    wp.rotation.x = -Math.PI / 2; var pp = P(mid, y + 0.35, 0); wp.position.set(pp.x, pp.y, pp.z); root.add(wp); LM2.falls.push({ mat: wm, tex: wm.map, v: 0.0, u: ax ? 0.6 : 0 });
  } else if (o.train) lmTrain(root, { axis: o.axis, c: o.c, a0: o.a0, a1: o.a1, y: y, n: o.train.n, len: o.train.len, body: o.train.body, band: o.train.band, graf: o.train.graf, roof: o.train.roof, pole: !!o.wire, speed: o.train.speed });
}
// open marble arcade built over a road lane: a roof you can drive under (storm shelter)
function lmArcade(root, axis, c, a0, a1, y, col) {
  var tc = OW.ALL_CITIES.filter(function (k) { return k.id === 'sunset'; })[0]; if (tc && Math.abs(c - (axis === 'x' ? tc.cz : tc.cx)) < 240 && Math.abs((a0 + a1) / 2 - (axis === 'x' ? tc.cx : tc.cz)) < 300) return;
  var ax = axis === 'x', L = a1 - a0, mid = (a0 + a1) / 2, m = lam(col || 0xf4efe2), g = lam(0xd9a63a);
  function B(len, hh, wd, a, h, cc, mat) { var p = ax ? { x: a, z: c + cc } : { x: c + cc, z: a }; return addBox(root, ax ? len : wd, hh, ax ? wd : len, p.x, h, p.z, mat); }
  B(L, 1.2, 22, mid, y + 0.6, 0, m); B(L, 0.5, 23, mid, y + 1.4, 0, g);
  for (var a = a0 + 2; a <= a1 - 2; a += 7) if (!lmOnStreet(a - mid, 1)) [-1, 1].forEach(function (s) { B(1.6, y, 1.6, a, y / 2, s * 11.8, m); });
  OW.SHELTERS.push({ axis: axis, c: c, a0: a0, a1: a1, w: 11 });
}
function lmCanopy(root, x, z) {
  var m = lam(0xdddddd), r = lam(0xcc3344), y0 = OW.groundY(x, z) || 0;
  addBox(root, 26, 0.7, 16, x, y0 + 6, z, r); addBox(root, 26.2, 0.3, 16.2, x, y0 + 5.6, z, m);
  [[-11, -6], [11, -6], [-11, 6], [11, 6]].forEach(function (q) { addBox(root, 0.8, 6, 0.8, x + q[0], y0 + 3, z + q[1], m); });
  OW.SHELTERS.push({ x: x, z: z, hx: 13, hz: 8 });
}
LM2.waterTex = function () {
  if (LM2._wt) return LM2._wt;
  var t = canvasTex(64, 128, function (x, cw, ch) { x.fillStyle = '#5fb7e8'; x.fillRect(0, 0, cw, ch); for (var i = 0; i < 14; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,0.55)' : 'rgba(30,110,170,0.5)'; x.fillRect(i * 5, 0, 3, ch); } for (var j = 0; j < 9; j++) { x.fillStyle = 'rgba(255,255,255,0.35)'; x.fillRect(0, j * 15, cw, 2); } });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; LM2._wt = t; return t;
};

// ── rooftop landmarks ──
function lmClockFace() {
  if (_clockM) return _clockM;
  var t = canvasTex(256, 256, function (x) {
    x.fillStyle = '#ead9a8'; x.beginPath(); x.arc(128, 128, 118, 0, 6.28); x.fill(); x.strokeStyle = '#2a2018'; x.lineWidth = 10; x.stroke();
    for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; x.lineWidth = 6; x.beginPath(); x.moveTo(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); x.lineTo(128 + Math.sin(a) * 110, 128 - Math.cos(a) * 110); x.stroke(); }
    x.lineWidth = 9; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + 62, 128 - 36); x.stroke(); x.lineWidth = 7; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 - 6, 128 - 90); x.stroke();
  });
  _clockM = new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide }); return _clockM;
}
function lmClockTower(root, t, o) {
  var y0 = t.h + 1.2, H = o.h || 30, W = 11, m = lam(o.wall), tm = lam(o.trim), i;
  addBox(root, W, H, W, t.x, y0 + H / 2, t.z, m); addBox(root, W + 1.2, 1.2, W + 1.2, t.x, y0 + H, t.z, tm); addBox(root, W + 1.2, 1.2, W + 1.2, t.x, y0 + 1, t.z, tm);
  for (i = 0; i < 4; i++) {
    var f = _FACE[i], fy = y0 + H - 7; var cf = new THREE.Mesh(new THREE.CircleGeometry(4.1, 20), lmClockFace()); cf.position.set(t.x + f[0] * (W / 2 + 0.12), fy, t.z + f[1] * (W / 2 + 0.12)); cf.rotation.y = f[2] + 0; root.add(cf);
    addBox(root, f[0] ? 0.4 : 2.6, 6, f[0] ? 2.6 : 0.4, t.x + f[0] * (W / 2 + 0.1), y0 + H - 16, t.z + f[1] * (W / 2 + 0.1), lam(0x14121a));     // louvred slits
  }
  var bel = addBox(root, W - 1, 7, W - 1, t.x, y0 + H + 4.2, t.z, m);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { var pc = new THREE.Mesh(new THREE.ConeGeometry(0.9, 5, 6), tm); pc.position.set(t.x + q[0] * (W / 2), y0 + H + 9, t.z + q[1] * (W / 2)); root.add(pc); });
  var roof = new THREE.Mesh(new THREE.ConeGeometry(W * 0.78, o.spire || 16, o.sides || 4), lam(o.roof)); roof.position.set(t.x, y0 + H + 7.7 + (o.spire || 16) / 2, t.z); roof.rotation.y = Math.PI / 4; root.add(roof);
  var glow = new THREE.Mesh(new THREE.SphereGeometry(0.6, 6, 6), bas(o.glow || 0xffd27a)); glow.position.set(t.x, y0 + H + 7.7 + (o.spire || 16) + 0.6, t.z); root.add(glow);
}
function lmSpire(root, t) {                                                          // cathedral spire with flying buttresses
  var y0 = t.h + 1.2, m = lam(0x2e313a), tm = lam(0x1a1c22);
  addBox(root, 12, 16, 12, t.x, y0 + 8, t.z, m);
  var sp = new THREE.Mesh(new THREE.ConeGeometry(7, 44, 8), tm); sp.position.set(t.x, y0 + 16 + 22, t.z); root.add(sp);
  [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (q) { var bt = addBox(root, q[0] ? 1.2 : 1.2, 14, q[0] ? 1.2 : 1.2, t.x + q[0] * 7.4, y0 + 7, t.z + q[1] * 7.4, m); var pc = new THREE.Mesh(new THREE.ConeGeometry(1.1, 6, 5), tm); pc.position.set(t.x + q[0] * 7.4, y0 + 17, t.z + q[1] * 7.4); root.add(pc); });
  var rose = new THREE.Mesh(new THREE.CircleGeometry(2.6, 14), bas(0xffb06a)); rose.position.set(t.x, y0 + 11, t.z + 6.08); root.add(rose);
  var lt = new THREE.Mesh(new THREE.SphereGeometry(0.7, 6, 6), bas(0xff3a2a)); lt.position.set(t.x, y0 + 16 + 44 + 0.8, t.z); root.add(lt);
}
function lmRotunda(root, t) {                                                        // marble ring of columns + golden dome
  var tc = OW.ALL_CITIES.filter(function (k) { return k.id === 'sunset'; })[0]; if (tc && Math.hypot(t.x - tc.cx, t.z - tc.cz) < 300) return;
  var y0 = t.h + 1.2, mb = lam(0xefe9da), gold = lam(0xffc84a, { emissive: 0x3a2a00 }), cols = [], i;
  addBox(root, 18, 1.2, 18, t.x, y0 + 0.6, t.z, mb);
  for (i = 0; i < 10; i++) { var a = i * Math.PI * 2 / 10; cols.push({ x: t.x + Math.sin(a) * 7, z: t.z + Math.cos(a) * 7 }); }
  _lmInst(root, new THREE.CylinderGeometry(0.55, 0.6, 9, 8), mb, cols, function (d, q) { d.position.set(q.x, y0 + 5.7, q.z); });
  var ring = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.2, 1.1, 20), mb); ring.position.set(t.x, y0 + 10.8, t.z); root.add(ring);
  var dome = new THREE.Mesh(new THREE.SphereGeometry(7.8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), gold); dome.position.set(t.x, y0 + 11.3, t.z); root.add(dome);
  var fin = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.4, 4, 6), gold); fin.position.set(t.x, y0 + 11.3 + 8.4, t.z); root.add(fin);
}

// ── birds, drones, clouds, statues ──
function lmRaven(root, cx, cy, cz, r, sp) {
  var g = new THREE.Group(), blk = lam(0x0b0b12);
  addBox(g, 0.5, 0.35, 1.1, 0, 0, 0, blk); addBox(g, 0.28, 0.25, 0.4, 0, 0.1, 0.65, blk); addBox(g, 0.3, 0.06, 0.6, 0, 0, -0.8, blk);
  var wl = new THREE.Group(), wr = new THREE.Group(); wl.position.x = -0.25; wr.position.x = 0.25; g.add(wl); g.add(wr);
  addBox(wl, 1.7, 0.05, 0.6, -0.85, 0, 0, blk); addBox(wr, 1.7, 0.05, 0.6, 0.85, 0, 0, blk);
  g.scale.set(1.6, 1.6, 1.6); root.add(g); LM2.birds.push({ g: g, wl: wl, wr: wr, cx: cx, cy: cy, cz: cz, r: r, sp: sp, ph: Math.random() * 6.28, fl: Math.random() * 6 });
}
function lmDrone(root, cx, cz, r, y, sp) {
  var g = new THREE.Group();
  addBox(g, 2.2, 0.7, 4, 0, 0, 0, lam(0x1a1c26)); addBox(g, 3.4, 0.15, 1.1, 0, 0.1, -0.4, lam(0x0c0c14));
  addBox(g, 0.5, 0.25, 0.3, -0.8, -0.1, 2.05, bas(0x00ffd0)); addBox(g, 0.5, 0.25, 0.3, 0.8, -0.1, 2.05, bas(0xff2fb8)); addBox(g, 1.2, 0.12, 0.3, 0, 0.1, -2.05, bas(0xff3030));
  root.add(g); LM2.drones.push({ g: g, cx: cx, cz: cz, r: r, y: y, sp: sp, ph: Math.random() * 6.28 });
}
function lmCloud(root, x, y, z, sc) {
  var g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, fog: false, depthWrite: false });
  for (var i = 0; i < 6; i++) { var s = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), m); s.position.set((i - 2.5) * 11 * sc, (i % 2) * 3 * sc, (i % 3 - 1) * 7 * sc); s.scale.set(16 * sc, 7 * sc, 11 * sc); g.add(s); }
  g.position.set(x, y, z); root.add(g); LM2.clouds.push({ g: g, v: 2 + Math.random() * 3 });
}
function lmWingedStatue(root, x, z) {
  var gold = lam(0xffc84a, { emissive: 0x4a3a00 }), mb = lam(0xefe9da), g = new THREE.Group(); g.position.set(x, 0, z);
  addBox(g, 3.4, 8, 3.4, 0, 4, 0, mb); addBox(g, 4.2, 0.8, 4.2, 0, 8.4, 0, mb);
  var body = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 5, 8), gold); body.position.y = 11.4; g.add(body);
  var head = new THREE.Mesh(new THREE.SphereGeometry(0.8, 8, 6), gold); head.position.y = 14.4; g.add(head);
  [-1, 1].forEach(function (s) { var w = addBox(g, 0.25, 6.5, 2.2, s * 1.9, 13, -0.4, gold); w.rotation.z = -s * 0.45; });
  var sp = addBox(g, 0.2, 9, 0.2, 1.5, 12, 0.8, gold); root.add(g); addCol(x, z, 2.2, 2.2, 'prop');
}
function lmBarrel(root, x, z) {
  var br = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 1.3, 10), lam(0x6a3a22)); br.position.set(x, 0.65, z); root.add(br); addCol(x, z, 0.7, 0.7, 'prop');
  var fl = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.5, 6), bas(0xff8a20)); fl.position.set(x, 2.0, z); root.add(fl);
  var in2 = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.0, 5), bas(0xffe070)); in2.position.set(x, 1.8, z); root.add(in2);
  var gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: flareTex(), color: 0xff9a40, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); gl.position.set(x, 2.1, z); gl.scale.set(6, 6, 1); root.add(gl);
  LM2.flames.push({ fl: fl, in2: in2, gl: gl, ph: Math.random() * 6 });
}
function lmHanging(root, x, y, z, along, rnd) {                                       // rope across the street with tyres, boots and a banner
  var half = 8, rope = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, half * 2, 4), lam(0x1a1a1e)); rope.position.set(x, y, z); rope.rotation.z = along === 'x' ? Math.PI / 2 : 0; if (along === 'z') rope.rotation.x = Math.PI / 2; root.add(rope);
  var n = 2 + Math.floor(rnd() * 2);
  for (var i = 0; i < n; i++) {
    var u = (i + 1) / (n + 1) * 2 - 1, px = x + (along === 'x' ? u * half * 0.8 : 0), pz = z + (along === 'z' ? u * half * 0.8 : 0), k = Math.floor(rnd() * 3);
    if (k === 0) { var tr = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.28, 6, 12), lam(0x101014)); tr.position.set(px, y - 1.6, pz); root.add(tr); addBox(root, 0.04, 1.4, 0.04, px, y - 0.7, pz, lam(0x1a1a1e)); }
    else if (k === 1) { addBox(root, 0.04, 1.2, 0.04, px, y - 0.6, pz, lam(0x1a1a1e)); addBox(root, 0.5, 0.9, 0.5, px, y - 1.7, pz, lam(0x22222a)); addBox(root, 0.7, 0.3, 0.5, px, y - 2.2, pz + 0.2, lam(0x22222a)); }
    else { var bn = addBox(root, along === 'x' ? 2.6 : 0.06, 3.2, along === 'x' ? 0.06 : 2.6, px, y - 1.8, pz, lam([0x7a1c24, 0x1c3a6a, 0x2a2a2a][Math.floor(rnd() * 3)])); }
  }
}
function _distCar(x, z) { return G && G.car ? Math.hypot(G.car.x - x, G.car.z - z) : 1e9; }

// ═══════════ PUNK CITY HUB ═══════════
function buildPunkLandmarks2(root, caps, rnd) {
  var towers = (caps || []).map(function (t) { return { x: t.x, z: t.z, h: t.h }; }), i;
  LM2.on = true;
  _safe('punk-inst', function () { instBuild(root, OW.MAIN); });
  _safe('punk-viaduct', function () { lmViaduct(root, { axis: 'x', c: 150, a0: -215, a1: 215, y: 15, style: 'brick', train: { n: 3, body: 0x3b5a6a, band: 0x8a4a2a, graf: true, speed: 22 } }); });
  _safe('punk-viaduct2', function () { lmViaduct(root, { axis: 'z', c: -150, a0: -215, a1: 215, y: 15, style: 'brick', train: { n: 2, body: 0x6a3a3a, band: 0xaa8a4a, graf: true, speed: 18 } }); });
  _safe('punk-graffiti', function () { lmGraffiti(root, towers, rnd, 30); });
  _safe('punk-signs', function () { lmFacadeSigns(root, towers, ['ANARCHY CLUB', 'RIOT GEAR', 'REBEL RADIO', 'THE PIT', 'NO MASTERS', 'VOLT BAR', 'STATIC', 'NEON NIGHTS', 'DEAD END', 'SKULL ROOM'], ['#ff2fb8', '#00ffd0', '#ffb020', '#ff3b30', '#9dff3a'], rnd, 34); });
  _safe('punk-escapes', function () { lmFireEscapes(root, towers, rnd, 18); });
  _safe('punk-ropes', function () { var ys = [-180, -120, -60, 60, 120, 180]; for (i = 0; i < 14; i++) { var lx = [-90, 90, 150, -210, 210][i % 5]; lmHanging(root, lx, 12 + rnd() * 2, ys[Math.floor(rnd() * ys.length)] + (rnd() - 0.5) * 10, 'x', rnd); } });
  _safe('punk-barrels', function () { for (i = 0; i < 12; i++) { var a = rnd() * 6.28, r = 55 + rnd() * 150; lmBarrel(root, Math.sin(a) * r, Math.cos(a) * r); } });
  _safe('punk-holo', function () {
    towers.slice().sort(function (a, b) { return b.h - a.h; }).slice(0, 4).forEach(function (t, k) {
      lmSign(root, ['NEO PUNK', 'RIOT FM', 'VOLT', 'STATIC'][k], ['#ff2fb8', '#00ffd0', '#ffb020', '#9dff3a'][k], true, t.x + (t.h > 55 ? 12.4 : (t.top || 28) / 2 + 0.4), t.h * 0.72, t.z, Math.PI / 2, 4.5, 18);
    });
  });
  _safe('punk-drones', function () { for (i = 0; i < 8; i++) lmDrone(root, (rnd() - 0.5) * 120, (rnd() - 0.5) * 120, 120 + rnd() * 170, 65 + rnd() * 50, (0.1 + rnd() * 0.12) * (i % 2 ? 1 : -1)); });
}

// ═══════════ the four districts ═══════════
function buildCityLandmarks2(root, c, towers, rnd) {
  var id = c.id, cx = c.cx, cz = c.cz, E = c.ext, i, sorted = towers.slice().sort(function (a, b) { return b.h - a.h; });
  _safe(id + '-inst', function () { instBuild(root, c); });
  LM2.on = true;
  if (id === 'port') {                                                              // Fog City: small-town America, gone strange
    _safe('fog-signs', function () { lmFacadeSigns(root, towers, ['STARLIGHT', 'ARCADE', 'DINER', 'VIDEO', 'RADIO', 'MOTEL'], ['#ff2fb8', '#00ffd0', '#ffb020', '#ff3b30'], rnd, 18); });
    _safe('fog-clock', function () { lmClockTower(root, sorted[Math.min(2, sorted.length - 1)], { wall: 0x8a4a3a, trim: 0x3a2a24, roof: 0x3a7a64, h: 30, spire: 15, sides: 4 }); });
    _safe('fog-watertower', function () {
      var tx = cx - 120, tz = cz - E + 20, wd = lam(0x6b4a33);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { var lg = addBox(root, 0.6, 14, 0.6, tx + q[0] * 4.5, 7, tz + q[1] * 4.5, wd); lg.rotation.z = -q[0] * 0.08; lg.rotation.x = q[1] * 0.08; });
      for (var r = 0; r < 3; r++) { var rg = new THREE.Mesh(new THREE.CylinderGeometry(6.15, 6.15, 0.3, 14), lam(0x2a2018)); rg.position.set(tx, 15 + r * 3.2, tz); root.add(rg); }
      var rf = new THREE.Mesh(new THREE.ConeGeometry(6.8, 4, 12), lam(0x4a2a24)); rf.position.set(tx, 25.5, tz); root.add(rf);
      lmSign(root, 'FOG CITY', '#ffb020', false, tx, 18.5, tz + 6.3, 0, 8, 2.4);
    });
    _safe('fog-mansion', function () {
      var mx, mz, cand = [[-120, -280], [-280, -120], [160, -280], [-280, 120], [280, -120]], ok = false;
      cand.forEach(function (q) { if (ok) return; var x = cx + q[0], z = cz + q[1], good = true; [[0, 0], [-30, -25], [30, -25], [-30, 25], [30, 25]].forEach(function (o) { if ((OW.inWater && OW.inWater(x + o[0], z + o[1])) || (OW.groundY(x + o[0], z + o[1]) || 0) < -0.2) good = false; }); if (good) { ok = true; mx = x; mz = z; } });
      if (!ok) return;
      LM2.mans = { x: mx, z: mz };
      var my = _found(root, mx, mz, 60, 50), wd = lam(0x5a4a6a), tr = lam(0x33293f), gl = bas(0xffc870);
      addBox(root, 30, 13, 18, mx, my + 6.5, mz, wd); addBox(root, 12, 9, 12, mx + 16, my + 4.5, mz + 2, wd); addBox(root, 8, 30, 8, mx - 14, my + 15, mz - 2, wd);
      [-1, 1].forEach(function (s) { var rp = addBox(root, 32, 0.6, 12.5, mx, my + 16.5, mz + s * 5, tr); rp.rotation.x = -s * 0.62; });
      var tcone = new THREE.Mesh(new THREE.ConeGeometry(6.4, 10, 8), tr); tcone.position.set(mx - 14, my + 35, mz - 2); root.add(tcone);
      for (var k = 0; k < 6; k++) addBox(root, 1.6, 2.4, 0.1, mx - 11 + k * 4.4, my + 7.5, mz + 9.1, gl);
      addBox(root, 1.6, 2.4, 0.1, mx - 14, my + 22, mz + 4.1, gl); addBox(root, 1.6, 2.4, 0.1, mx - 14, my + 27, mz + 4.1, gl);
      for (k = -1; k <= 1; k += 2) addBox(root, 0.7, 5, 0.7, mx + k * 4, my + 2.5, mz + 11, lam(0xd8d0c0));
      addBox(root, 12, 0.5, 4, mx, my + 5.2, mz + 11, lam(0xd8d0c0));
      var gdn = new THREE.Mesh(new THREE.SphereGeometry(0.7, 6, 6), bas(0xb060ff)); gdn.position.set(mx - 14, my + 41, mz - 2); root.add(gdn);
    });
    _safe('fog-lightning', function () {
      var bt = canvasTex(128, 512, function (x, cw, ch) { x.strokeStyle = '#e6b8ff'; x.lineWidth = 7; x.shadowColor = '#b060ff'; x.shadowBlur = 20; x.beginPath(); x.moveTo(64, 0); var px = 64; for (var y = 40; y < ch; y += 40) { px += (y % 80 ? 1 : -1) * (14 + (y * 7) % 22); x.lineTo(px, y); } x.stroke(); });
      var bm = new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), lx = cx + E + 90, lz = cz;
      for (var k = 0; k < 2; k++) { var p = new THREE.Mesh(new THREE.PlaneGeometry(26, 110), bm); p.position.set(lx + (k ? 22 : -14), 95, lz + (k ? 12 : -9)); p.rotation.y = k * 1.2; p.visible = false; root.add(p); LM2.bolts.push({ m: p, t: 2 + Math.random() * 4, on: 0, x: lx, z: lz }); }
    });
    _safe('fog-trees', function () {
      var cols = [0xd2691e, 0xb03a2e, 0xd9a521], tl = [], k;
      for (k = 0; k < 90; k++) {
        var side = k % 4, u = (rnd() * 2 - 1) * (E + 40), o = E + 12 + rnd() * 40, x = cx + (side < 2 ? u : (side === 2 ? o : -o)), z = cz + (side < 2 ? (side === 0 ? o : -o) : u);
        if (Math.hypot(x - (cx + E + 90), z - cz) < 70 || Math.hypot(x - (cx + 150), z - (cz + E + 70)) < 40 || (typeof LM2.mans !== 'undefined' && Math.hypot(x - LM2.mans.x, z - LM2.mans.z) < 45)) continue;
        if (OW.inWater && OW.inWater(x, z)) continue; var rp = OW.nearestRoadPoint ? OW.nearestRoadPoint(x, z) : null; if (rp && Math.hypot(rp.x - x, rp.z - z) < 16) continue;
        tl.push({ x: x, z: z, y: OW.groundY(x, z) || 0, s: 0.8 + rnd() * 0.7, c: k % 3 });
      }
      _lmInst(root, new THREE.CylinderGeometry(0.35, 0.55, 5, 5), lam(0x4a3322), tl, function (d, q) { d.position.set(q.x, q.y + 2.5 * q.s, q.z); d.scale.set(q.s, q.s, q.s); });
      cols.forEach(function (col, ci) { var lst = tl.filter(function (q) { return q.c === ci; }); _lmInst(root, new THREE.SphereGeometry(3.4, 7, 6), lam(col), lst, function (d, q) { d.position.set(q.x, q.y + 7 * q.s, q.z); d.scale.set(q.s, q.s * 1.15, q.s); }); });
      tl.forEach(function (q) { addCol(q.x, q.z, 0.7, 0.7, 'tree'); });
    });
  } else if (id === 'chrome') {                                                     // Stone City: noir, deco and iron
    _safe('stone-viaduct', function () { lmViaduct(root, { axis: 'x', c: cz + 90, a0: cx - E, a1: cx + E, y: 15, style: 'steel', train: { n: 4, body: 0x263a34, band: 0xb89a4a, speed: 24 } }); });
    _safe('stone-viaduct2', function () { lmViaduct(root, { axis: 'z', c: cx - 90, a0: cz - E, a1: cz + E, y: 15, style: 'steel', train: { n: 3, body: 0x2a2f3c, band: 0x9aa4b8, speed: 20 } }); });
    _safe('stone-spire', function () { for (var k = 0; k < 2; k++) lmSpire(root, sorted[Math.min(4 + k * 5, sorted.length - 1)]); });
    _safe('stone-signs', function () { lmFacadeSigns(root, towers, ['HOTEL', 'DINER', 'PALACE CLUB', 'DRUG STORE', 'OPEN', 'BAR', 'JAZZ'], ['#ff3b30', '#ff3b30', '#ffb020', '#ff3b30'], rnd, 26); });
    _safe('stone-escapes', function () { lmFireEscapes(root, towers.filter(function (t) { return t.h < 90; }), rnd, 20); });
    _safe('stone-vents', function () { for (var k = 0; k < 14; k++) { var vx = cx + (rnd() - 0.5) * 380, vz = cz + [-150, -90, 0, 90, 150][k % 5] + (rnd() - 0.5) * 6; var g = addBox(root, 1.4, 0.06, 1.4, vx, 0.05, vz, lam(0x15161a)); LM2.vents.push({ x: vx, z: vz, t: rnd() }); } });
  } else if (id === 'iron') {                                                       // Raven City: gothic, moody, purple lamps
    _safe('raven-viaduct', function () { lmViaduct(root, { axis: 'x', c: cz + 90, a0: cx - E, a1: cx + E, y: 14, style: 'stone', wire: true, train: { n: 1, len: 12, body: 0x6a2a24, band: 0xe8dcb8, roof: 0x14121a, speed: 14 } }); });
    _safe('raven-clock', function () { lmClockTower(root, sorted[1], { wall: 0x3b3646, trim: 0x1a1724, roof: 0x1d1830, h: 34, spire: 26, sides: 8, glow: 0xb070ff }); lmClockTower(root, sorted[Math.min(6, sorted.length - 1)], { wall: 0x433c50, trim: 0x1a1724, roof: 0x241d3a, h: 20, spire: 16, sides: 6, glow: 0xb070ff }); });
    _safe('raven-signs', function () { lmFacadeSigns(root, towers, ['APOTHECARY', 'BOOKS', 'BLACKWOOD CAFE', 'TONICS', 'RAVEN INN'], ['#b070ff', '#ffb020', '#b070ff'], rnd, 14); });
    _safe('raven-birds', function () { for (var k = 0; k < 14; k++) lmRaven(root, cx - 30, 70 + rnd() * 40, cz - E - 110, 40 + rnd() * 70, (0.35 + rnd() * 0.25) * (k % 2 ? 1 : -1)); for (k = 0; k < 10; k++) lmRaven(root, cx, 55 + rnd() * 50, cz, 60 + rnd() * 140, (0.25 + rnd() * 0.2) * (k % 2 ? 1 : -1)); });
  } else if (id === 'sunset') {                                                     // Titan City: Olympian marble, gold and cloud
    _safe('titan-aqueduct', function () { lmViaduct(root, { axis: 'x', c: cz - 90, a0: cx - E, a1: cx + E, y: 22, style: 'marble' }); lmViaduct(root, { axis: 'z', c: cx + 90, a0: cz - E, a1: cz + E, y: 22, style: 'marble' }); });
    _safe('titan-arcades', function () { [[-130, -100], [70, 100]].forEach(function (q) { lmArcade(root, 'x', cz, cx + q[0], cx + q[1], 8); lmArcade(root, 'z', cx, cz + q[0], cz + q[1], 8); }); });
    _safe('titan-rotundas', function () { for (var k = 0; k < 6; k++) lmRotunda(root, sorted[Math.min(2 + k * 3, sorted.length - 1)]); });
    _safe('titan-statues', function () { [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { lmWingedStatue(root, cx + q[0] * (E + 10), cz + q[1] * (E + 10)); }); });
    _safe('titan-clouds', function () { for (var k = 0; k < 20; k++) lmCloud(root, cx + (rnd() - 0.5) * 900, 85 + rnd() * 70, cz + (rnd() - 0.5) * 900, 0.7 + rnd() * 0.8); });
    _safe('titan-cascade', function () {
      var fx = cx - 100, fz = cz - E - 90, fy = _found(root, fx, fz, 44, 40), mb = lam(0xefe9da), wt = LM2.waterTex(), k;
      for (k = 0; k < 6; k++) {
        var lv = 16 - k * 2.4; addBox(root, 22 - k * 1.5, 1.2, 7, fx, fy + lv, fz - 14 + k * 5.4, mb);
        var wm = new THREE.MeshBasicMaterial({ map: wt.clone ? wt : wt, transparent: true, opacity: 0.8 }), wp = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.4), wm); wp.position.set(fx, fy + lv - 1.3, fz - 10.6 + k * 5.4); root.add(wp);
        if (k === 0) LM2.falls.push({ mat: wm, tex: wm.map, v: -1.1, u: 0 });
      }
      var pool = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 1.2, 20), mb); pool.position.set(fx, fy + 0.6, fz + 24); root.add(pool);
      var pw = new THREE.Mesh(new THREE.CircleGeometry(11, 20), new THREE.MeshBasicMaterial({ color: 0x6fc8f0, transparent: true, opacity: 0.85 })); pw.rotation.x = -Math.PI / 2; pw.position.set(fx, fy + 1.25, fz + 24); root.add(pw);
      for (k = 0; k < 3; k++) { var ms = new THREE.Sprite(new THREE.SpriteMaterial({ map: flareTex(), color: 0xe8f6ff, transparent: true, opacity: 0.5, depthWrite: false, fog: false })); ms.position.set(fx + (k - 1) * 6, fy + 4, fz + 18); ms.scale.set(16, 12, 1); root.add(ms); }
    });
  }
}

// ═══════════ per-frame ═══════════
function updateLandmarks2(dt) {
  if (!LM2.on || typeof G === 'undefined' || !G.car) return;
  if (typeof updateCarDoors === 'function' && G.carMesh) updateCarDoors(G.carMesh, G.mode !== 'car' || !!G.walk, dt);
  LM2.t += dt; var t = LM2.t, i, cx = G.car.x, cz = G.car.z;
  for (i = 0; i < LM2.trains.length; i++) {
    var tr = LM2.trains[i], px = tr.axis === 'x' ? tr.s : tr.c, pz = tr.axis === 'x' ? tr.c : tr.s;
    var near = Math.hypot(px - cx, pz - cz) < 1000; tr.g.visible = near; if (!near) continue;
    if (tr.wait > 0) tr.wait -= dt; else { tr.s += tr.dir * tr.speed * dt; if (tr.s > tr.a1) { tr.s = tr.a1; tr.dir = -1; tr.wait = 3; } if (tr.s < tr.a0) { tr.s = tr.a0; tr.dir = 1; tr.wait = 3; } }
    if (tr.axis === 'x') { tr.g.position.set(tr.s, tr.y, tr.c); tr.g.rotation.y = tr.dir > 0 ? Math.PI / 2 : -Math.PI / 2; } else { tr.g.position.set(tr.c, tr.y, tr.s); tr.g.rotation.y = tr.dir > 0 ? 0 : Math.PI; }
  }
  for (i = 0; i < LM2.birds.length; i++) {
    var b = LM2.birds[i]; if (Math.hypot(b.cx - cx, b.cz - cz) > 700) { b.g.visible = false; continue; } b.g.visible = true;
    b.ph += dt * b.sp; var a = b.ph; b.g.position.set(b.cx + Math.sin(a) * b.r, b.cy + Math.sin(t * 0.7 + b.fl) * 4, b.cz + Math.cos(a) * b.r); b.g.rotation.y = a + (b.sp > 0 ? Math.PI / 2 : -Math.PI / 2); b.g.rotation.z = (b.sp > 0 ? -0.25 : 0.25);
    var fl = Math.sin(t * 9 + b.fl) * 0.7; b.wl.rotation.z = fl; b.wr.rotation.z = -fl;
  }
  for (i = 0; i < LM2.drones.length; i++) {
    var dr = LM2.drones[i]; dr.ph += dt * dr.sp; dr.g.position.set(dr.cx + Math.sin(dr.ph) * dr.r, dr.y + Math.sin(t + i) * 2, dr.cz + Math.cos(dr.ph) * dr.r); dr.g.rotation.y = dr.ph + (dr.sp > 0 ? Math.PI / 2 : -Math.PI / 2); dr.g.rotation.z = dr.sp > 0 ? -0.2 : 0.2;
  }
  for (i = 0; i < LM2.clouds.length; i++) { var cl = LM2.clouds[i]; cl.g.position.x += cl.v * dt; if (cl.g.position.x - cx > 520) cl.g.position.x -= 1040; }
  for (i = 0; i < LM2.falls.length; i++) { var fw = LM2.falls[i]; if (fw.tex) { fw.tex.offset.y += fw.v * dt; fw.tex.offset.x += (fw.u || 0) * dt; } }
  LM2.vt -= dt;
  if (LM2.flames.length) for (i = 0; i < LM2.flames.length; i++) { var fm = LM2.flames[i]; fm.ph += dt * 14; var fs = 0.85 + Math.sin(fm.ph) * 0.18 + Math.sin(fm.ph * 2.3) * 0.1; fm.fl.scale.set(fs, fs * 1.1, fs); fm.in2.scale.set(fs, fs, fs); fm.gl.material.opacity = 0.7 + Math.sin(fm.ph * 1.7) * 0.25; }
  if (LM2.vt <= 0 && LM2.vents.length) { LM2.vt = 0.45; var near2 = LM2.vents.filter(function (v) { return Math.hypot(v.x - cx, v.z - cz) < 110; }).slice(0, 5); near2.forEach(function (v) { spawnSmoke(v.x + (Math.random() - 0.5) * 0.5, 0.3, v.z + (Math.random() - 0.5) * 0.5); }); }
  for (i = 0; i < LM2.bolts.length; i++) {
    var bo = LM2.bolts[i]; if (Math.hypot(bo.x - cx, bo.z - cz) > 650) { bo.m.visible = false; continue; }
    if (bo.on > 0) { bo.on -= dt; bo.m.visible = Math.random() < 0.8; if (bo.on <= 0) bo.m.visible = false; } else { bo.t -= dt; if (bo.t <= 0) { bo.t = 2.5 + Math.random() * 5; bo.on = 0.18; bo.m.visible = true; if (i === 0 && typeof ctFlash === 'function' && Math.hypot(bo.x - cx, bo.z - cz) < 420) ctFlash(0.15, '#b070ff'); } }
  }
}
