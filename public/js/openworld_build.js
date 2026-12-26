// ═══════════════════════════════════════════════════════════════
// OPEN WORLD — THREE builders for the data in openworld.js
//   terrain chunks (mountains, forests, beaches, snow) · road ribbons · bridges · tunnels
//   4 extra cities · roadside outposts · forest trees · rivers/ocean · minimap world layer
// Everything is chunked / instanced and distance-culled so phones stay smooth.
// ═══════════════════════════════════════════════════════════════
var OWB = { chunks: [], trees: [], cities: [], structs: [], ready: false, lastCull: -1, mapLayer: null };
var CHUNK = 400, CELL_SZ = 16, CH_N = CHUNK / CELL_SZ;

function _c3(r, g, b) { return [r, g, b]; }
function _mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

function terrainColor(h, g, x, z) {
  var n = OW.fbm(x / 60, z / 60, 2), c = _mix(_c3(0.17, 0.33, 0.14), _c3(0.26, 0.42, 0.18), n);
  var fo = OW.fbm(x / 520 + 3.1, z / 520 - 7.7, 3); if (fo > 0.5) c = _mix(c, _c3(0.09, 0.22, 0.10), Math.min(1, (fo - 0.5) * 6));
  var dry = Math.max(0, Math.min(1, (-x - 800) / 800)); if (dry > 0) c = _mix(c, _c3(0.58, 0.48, 0.28), dry * (0.5 + 0.5 * n));
  if (h < 2.6 && h > -1.5) c = _mix(c, _c3(0.76, 0.69, 0.47), Math.max(0, Math.min(1, (2.6 - h) / 2.2)) * (OW.riverDist(x, z) < 110 || x < OW.OCEAN_X + 110 || (z > 300 && z < 1500 && Math.abs(x) < 1560) ? 1 : 0.25));
  if (h < -0.6 && OW.isWater(x, z)) c = _mix(c, _c3(0.06, 0.12, 0.18), Math.min(1, (-0.6 - h) / 3));
  var rk = Math.max(0, Math.min(1, (g - 0.32) / 0.4)); if (rk > 0) c = _mix(c, _c3(0.40, 0.38, 0.36), rk);
  var sn = Math.max(0, Math.min(1, (h - 118 - 20 * n) / 30)); if (sn > 0) c = _mix(c, _c3(0.95, 0.97, 1.0), sn * (1 - rk * 0.5));
  return c;
}

function buildTerrainChunk(ix, iz) {
  var x0 = ix * CHUNK, z0 = iz * CHUNK, N = CH_N, M = N + 3, hs = new Float32Array(M * M), i, j;
  for (j = 0; j < M; j++) for (i = 0; i < M; i++) hs[j * M + i] = OW.heightAt(x0 + (i - 1) * CELL_SZ, z0 + (j - 1) * CELL_SZ);
  var pos = [], nor = [], col = [], idx = [], vi = 0, map = new Int32Array((N + 1) * (N + 1)).fill(-1);
  function vert(a, b) {
    var k = b * (N + 1) + a; if (map[k] >= 0) return map[k];
    var m = (b + 1) * M + (a + 1), h = hs[m], x = x0 + a * CELL_SZ, z = z0 + b * CELL_SZ;
    var dx = hs[m + 1] - hs[m - 1], dz = hs[m + M] - hs[m - M];
    var nx = -dx / (2 * CELL_SZ), nz = -dz / (2 * CELL_SZ), l = Math.sqrt(nx * nx + 1 + nz * nz);
    var c = terrainColor(h, Math.sqrt(dx * dx + dz * dz) / (2 * CELL_SZ), x, z);
    pos.push(x, h, z); nor.push(nx / l, 1 / l, nz / l); col.push(c[0], c[1], c[2]);
    map[k] = vi++; return map[k];
  }
  for (j = 0; j < N; j++) for (i = 0; i < N; i++) {
    var cxm = x0 + (i + 0.5) * CELL_SZ, czm = z0 + (j + 0.5) * CELL_SZ;
    if (OW.cityAt(cxm, czm, 6)) continue;                         // city ground plane takes over
    var a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1);
    idx.push(a, c, b, b, c, d);
  }
  if (!idx.length) return null;
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  return new THREE.Mesh(geo, OWB.terrainMat);
}

// ── trees (instanced per chunk, trunk colliders into W.cols) ──
function buildTreeChunk(root, ix, iz) {
  var list = OW.treesIn(ix * CHUNK, iz * CHUNK, CHUNK); if (!list.length) return null;
  var g = new THREE.Group(), d = new THREE.Object3D(), n = list.length;
  var trunk = new THREE.InstancedMesh(OWB.trunkGeo, OWB.trunkMat, n), top1 = new THREE.InstancedMesh(OWB.coneGeo, OWB.leafMat, n), top2 = new THREE.InstancedMesh(OWB.coneGeo, OWB.leafMat2, n);
  list.forEach(function (t, k) {
    var y = OW.groundY(t.x, t.z), s = t.s;
    d.rotation.set(0, t.k * 6, 0);
    d.position.set(t.x, y + 1.6 * s, t.z); d.scale.set(s, s, s); d.updateMatrix(); trunk.setMatrixAt(k, d.matrix);
    d.position.set(t.x, y + 5.2 * s, t.z); d.scale.set(s * 1.1, s * 1.05, s * 1.1); d.updateMatrix(); top1.setMatrixAt(k, d.matrix);
    d.position.set(t.x, y + 8.6 * s, t.z); d.scale.set(s * 0.75, s * 0.85, s * 0.75); d.updateMatrix(); top2.setMatrixAt(k, d.matrix);
    W.cols.push(Core.box(t.x, t.z, 0.7 * s, 0.7 * s, 'tree'));
  });
  [trunk, top1, top2].forEach(function (m) { m.frustumCulled = false; g.add(m); });
  g.userData = { cx: (ix + 0.5) * CHUNK, cz: (iz + 0.5) * CHUNK }; root.add(g);
  return g;
}

// ── road ribbons ──
function roadTexture() {
  return canvasTex(128, 256, function (x, w, h) {
    x.fillStyle = '#17171d'; x.fillRect(0, 0, w, h);
    for (var i = 0; i < 1400; i++) { var v = 20 + Math.floor(Math.random() * 14); x.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 4) + ')'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    x.fillStyle = '#dcdcdc'; x.fillRect(5, 0, 3, h); x.fillRect(w - 8, 0, 3, h);                          // edge lines
    x.fillStyle = '#d8b820'; x.fillRect(w / 2 - 4, 0, 2.5, h); x.fillRect(w / 2 + 1.5, 0, 2.5, h);          // double yellow
    x.fillStyle = '#cfcfcf'; for (var y = 0; y < h; y += 64) { x.fillRect(w * 0.25 - 1, y, 2.5, 26); x.fillRect(w * 0.75 - 1, y, 2.5, 26); }   // lane dashes
  }, [1, 1]);
}
function buildRoadMesh(rd, mat) {
  var S = rd.samples, pos = [], uv = [], idx = [], dist = 0, i;
  for (i = 0; i < S.length; i++) {
    var s = S[i], a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], tx = b.x - a.x, tz = b.z - a.z, l = Math.hypot(tx, tz) || 1;
    var nx = -tz / l, nz = tx / l; if (i) dist += Math.hypot(s.x - S[i - 1].x, s.z - S[i - 1].z);
    var y = s.y + 0.14;
    pos.push(s.x + nx * s.hw, y, s.z + nz * s.hw, s.x - nx * s.hw, y, s.z - nz * s.hw);
    uv.push(0, dist / 24, 1, dist / 24);
    if (i) { var k = (i - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return new THREE.Mesh(geo, mat);
}

// ── bridges & tunnels ──
function _along(f, a, p) { return f.axis === 'x' ? { x: a, z: f.c + p } : { x: f.c + p, z: a }; }
function buildBridge(root, f, rnd) {
  var mid = (f.a0 + f.a1) / 2, len = f.a1 - f.a0, r = OW.nearestRoad(_along(f, mid, 0).x, _along(f, mid, 0).z, 20), deckY = r ? r.y : 6, HW = OW.HW;
  var steel = lam(0x8a95a8), conc = lam(0x6c707a), red = lam(0xc0392b), dark = lam(0x2a2e38);
  function box(w, h, d, a, p, y, mat) {            // axis-aware box: a = along, p = across
    var m = f.axis === 'x' ? addBox(root, w, h, d, a, y, f.c + p, mat) : addBox(root, d, h, w, f.c + p, y, a, mat); return m;
  }
  // barriers (visual; collision boxes come from OW.colliders)
  [-1, 1].forEach(function (s) { box(len, 1.3, 1.2, mid, s * (HW + 0.9), deckY + 0.7, conc); });
  var piers = [], i;
  if (f.style === 'suspension') {
    var T = [640, 1260], H = 110, sag = 100, CP = HW + 1.7;   // cables sit right outside the deck rails
    for (i = f.a0 + 30; i < f.a1; i += 90) { var yy = OW.nearestRoad(_along(f, i, 0).x, _along(f, i, 0).z, 20); piers.push({ a: i, y: yy ? yy.y : deckY }); }
    T.forEach(function (ta) {
      var ty = (OW.nearestRoad(_along(f, ta, 0).x, _along(f, ta, 0).z, 20) || { y: deckY }).y;
      [-1, 1].forEach(function (s) { box(4, H + ty + 10, 4, ta, s * CP, (H + ty - 10) / 2, steel); });
      [0.35, 0.65, 0.98].forEach(function (q) { box(3, 3.5, CP * 2 + 4, ta, 0, ty + H * q + 4, steel); });
      var lamp = new THREE.Mesh(new THREE.SphereGeometry(1.2, 6, 6), bas(0xff2200)); var lp = _along(f, ta, 0); lamp.position.set(lp.x, ty + H + 6, lp.z); root.add(lamp); W.beacons.push(lamp);
    });
    // cables + hangers (instanced thin boxes)
    var segs = [], hangers = [];
    function ty0(a) { return (OW.nearestRoad(_along(f, a, 0).x, _along(f, a, 0).z, 20) || { y: deckY }).y; }
    function cableY(a) {
      if (a <= T[0]) return ty0(a) + 4 + (ty0(T[0]) + H - ty0(a) - 4) * Math.max(0, (a - f.a0 - 20)) / (T[0] - f.a0 - 20);
      if (a >= T[1]) return ty0(a) + 4 + (ty0(T[1]) + H - ty0(a) - 4) * Math.max(0, (f.a1 - 20 - a)) / (f.a1 - 20 - T[1]);
      var u = (a - T[0]) / (T[1] - T[0]) * 2 - 1; return ty0(T[0]) + H - sag * (1 - u * u) * (H - 4) / sag;
    }
    for (var a = f.a0 + 20; a < f.a1 - 20; a += 14) {
      var y1 = cableY(a), y2 = cableY(a + 14);
      [-1, 1].forEach(function (s) { segs.push({ a: a + 7, y: (y1 + y2) / 2, p: s * CP, len: Math.hypot(14, y2 - y1), pitch: Math.atan2(y2 - y1, 14) }); });
      if (Math.round((a - f.a0) / 14) % 2 === 0) [-1, 1].forEach(function (s) { var dy = y1 - (OW.nearestRoad(_along(f, a, 0).x, _along(f, a, 0).z, 20) || { y: deckY }).y - 1; if (dy > 2) hangers.push({ a: a, y: y1 - dy / 2, p: s * CP, h: dy }); });
    }
    var cm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), red, segs.length), d = new THREE.Object3D();
    segs.forEach(function (s, k) { var q = _along(f, s.a, s.p); d.position.set(q.x, s.y, q.z); d.rotation.set(0, 0, 0); d.scale.set(0.9, 0.9, s.len); d.rotation.order = 'YXZ'; d.rotation.y = f.axis === 'x' ? Math.PI / 2 : 0; d.rotation.x = f.axis === 'x' ? 0 : -s.pitch; d.rotation.z = f.axis === 'x' ? s.pitch : 0; d.updateMatrix(); cm.setMatrixAt(k, d.matrix); });
    cm.frustumCulled = false; root.add(cm);
    var hm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 1, 0.25), steel, hangers.length);
    hangers.forEach(function (h, k) { var q = _along(f, h.a, h.p); d.position.set(q.x, h.y, q.z); d.rotation.set(0, 0, 0); d.scale.set(1, h.h, 1); d.updateMatrix(); hm.setMatrixAt(k, d.matrix); });
    hm.frustumCulled = false; root.add(hm);
  } else if (f.style === 'truss') {
    for (i = f.a0 + 10; i < f.a1; i += 55) piers.push({ a: i, y: deckY });
    [-1, 1].forEach(function (s) { box(len, 1.2, 1.2, mid, s * (HW + 2), deckY + 11, steel); });
    var posts = []; for (i = f.a0 + 6; i <= f.a1 - 6; i += 12) [-1, 1].forEach(function (s) { posts.push({ a: i, p: s * (HW + 2) }); });
    var pm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 11, 0.8), steel, posts.length), d2 = new THREE.Object3D();
    posts.forEach(function (q, k) { var w = _along(f, q.a, q.p); d2.position.set(w.x, deckY + 5.5, w.z); d2.updateMatrix(); pm.setMatrixAt(k, d2.matrix); }); pm.frustumCulled = false; root.add(pm);
    [f.a0 + 4, f.a1 - 4].forEach(function (e) { box(1.2, 1.2, (HW + 2) * 2, e, 0, deckY + 11, steel); });
  } else {                                                       // arch
    var G = OW.GORGE; [-1, 1].forEach(function (s) { piers.push({ a: s * 52 + G.x, y: deckY, abs: true }); });
    var arcs = [], K = 18, bottom = -G.depth + 6;
    for (i = 0; i < K; i++) {
      var u0 = i / K * 2 - 1, u1 = (i + 1) / K * 2 - 1, y0 = bottom + (deckY - 2 - bottom) * u0 * u0, y1b = bottom + (deckY - 2 - bottom) * u1 * u1, xa = G.x + u0 * 58, xb = G.x + u1 * 58;
      [-1, 1].forEach(function (s) { arcs.push({ a: (xa + xb) / 2, p: s * (HW - 1), y: (y0 + y1b) / 2, len: Math.hypot(xb - xa, y1b - y0), pitch: Math.atan2(y1b - y0, xb - xa) }); });
    }
    var am = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), conc, arcs.length), d3 = new THREE.Object3D();
    arcs.forEach(function (q, k) { var w = _along(f, q.a, q.p); d3.position.set(w.x, q.y, w.z); d3.rotation.set(0, 0, 0); d3.rotation.z = q.pitch; d3.scale.set(q.len + 0.6, 3.2, 3.5); d3.updateMatrix(); am.setMatrixAt(k, d3.matrix); });
    am.frustumCulled = false; root.add(am);
    for (i = -50; i <= 50; i += 12.5) { var yb = bottom + (deckY - 2 - bottom) * Math.pow(i / 58, 2); [-1, 1].forEach(function (s) { var w = _along(f, G.x + i, s * (HW - 1)); addBox(root, 1.8, deckY - yb - 2, 1.8, w.x, (deckY - 2 + yb) / 2, w.z, conc); }); }
  }
  var pm2 = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), conc, Math.max(1, piers.length)), d4 = new THREE.Object3D();
  piers.forEach(function (p, k) { var y0 = -10, hgt = p.y - 2.2 - y0, w = p.abs ? _along(f, p.a, 0) : _along(f, p.a, 0); d4.position.set(w.x, y0 + hgt / 2, w.z); d4.scale.set(f.axis === 'x' ? 5 : HW * 1.4, hgt, f.axis === 'x' ? HW * 1.4 : 5); d4.updateMatrix(); pm2.setMatrixAt(k, d4.matrix); });
  if (f.style === 'arch') pm2.count = 0;
  pm2.frustumCulled = false; root.add(pm2);
  // deck lamps
  var lamps = []; for (i = f.a0 + 20; i < f.a1; i += 45) [-1, 1].forEach(function (s) { lamps.push({ a: i, p: s * (HW + 0.5) }); });
  var lm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), bas(0xffee99), lamps.length), d5 = new THREE.Object3D();
  lamps.forEach(function (q, k) { var w = _along(f, q.a, q.p), rr = OW.nearestRoad(w.x, w.z, 20); d5.position.set(w.x, (rr ? rr.y : deckY) + 4.2, w.z); d5.updateMatrix(); lm.setMatrixAt(k, d5.matrix); });
  lm.frustumCulled = false; root.add(lm);
}

function buildTunnel(root, f) {
  var HW = OW.HW, mid = (f.a0 + f.a1) / 2, len = f.a1 - f.a0, r = OW.nearestRoad(_along(f, mid, 0).x, _along(f, mid, 0).z, 20), y = r ? r.y : 8, T = 13;
  var conc = lam(0x4a4d56), lite = bas(0xfff2c0);
  function box(w, h, d, a, p, yy, mat) { return f.axis === 'x' ? addBox(root, w, h, d, a, yy, f.c + p, mat) : addBox(root, d, h, w, f.c + p, yy, a, mat); }
  [-1, 1].forEach(function (s) { box(len, T + 4, 2, mid, s * (HW + 1.6), y + (T + 4) / 2 - 1, conc); });
  box(len, 2, (HW + 3) * 2, mid, 0, y + T + 1, conc);
  var lights = []; for (var a = f.a0 + 8; a < f.a1; a += 14) lights.push(a);
  var lm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), lite, lights.length), d = new THREE.Object3D();
  lights.forEach(function (a2, k) { var w = _along(f, a2, 0); d.position.set(w.x, y + T - 0.3, w.z); d.scale.set(f.axis === 'x' ? 5 : 2.2, 0.3, f.axis === 'x' ? 2.2 : 5); d.updateMatrix(); lm.setMatrixAt(k, d.matrix); });
  lm.frustumCulled = false; root.add(lm);
  [-1, 1].forEach(function (s) { var e = s < 0 ? f.a0 : f.a1, o = s < 0 ? -2.2 : 2.2;      // portal frame + wing walls
    box(3, 30, 2 * 22, e + o, 0, y + 12, lam(0x5b5f6a)).visible = false;
    [-1, 1].forEach(function (q) { box(4, 34, 22 - HW - 2.2, e + o, q * ((HW + 2.2 + 22) / 2), y + 12, lam(0x6a6e7a)); });
    box(4, 22, (HW + 2.2) * 2, e + o, 0, y + T + 11, lam(0x6a6e7a));
    box(4.4, 1, (HW + 2.2) * 2 + 0.4, e + o, 0, y + T + 0.2, bas(0xffb020));
  });
}

// ── water: ocean + river ──
function buildWaters(root) {
  var mat = CD.water || new THREE.MeshBasicMaterial({ color: 0x0b2a4a });
  var og = new THREE.PlaneGeometry(900, 5600); og.rotateX(-Math.PI / 2);
  var oc = new THREE.Mesh(og, mat); oc.position.set(OW.OCEAN_X - 450 + 10, -0.02, 0); root.add(oc);
  var R = OW.RIVER, pos = [], uv = [], idx = [], dist = 0;
  var pts = []; for (var i = 0; i < R.pts.length - 1; i++) { var a = R.pts[i], b = R.pts[i + 1], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20); for (var k = 0; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
  pts.push(R.pts[R.pts.length - 1]);
  pts.forEach(function (p, i2) {
    var a2 = pts[Math.max(0, i2 - 1)], b2 = pts[Math.min(pts.length - 1, i2 + 1)], tx = b2[0] - a2[0], tz = b2[1] - a2[1], l = Math.hypot(tx, tz) || 1, nx = -tz / l, nz = tx / l, hw = R.w - 3;
    if (i2) dist += Math.hypot(p[0] - pts[i2 - 1][0], p[1] - pts[i2 - 1][1]);
    pos.push(p[0] + nx * hw, -0.45, p[1] + nz * hw, p[0] - nx * hw, -0.45, p[1] - nz * hw); uv.push(0, dist / 120, 1, dist / 120);
    if (i2) { var q = (i2 - 1) * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  });
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  root.add(new THREE.Mesh(g, mat));
}

// ── cities ──
var CITY_STYLE = {
  harbour:    { windowHue: 0, tall: 0.3 }, downtown: { tall: 1 }, industrial: { tall: 0.2 }, beach: { tall: 0.1 }
};
// ── per-city architecture: wall material, window shape, roofs, lamps, ground tint ──
var LOOKS = {
  port:   { wet: ['#ff9a40', '#b070ff', '#ff4a4a'], wall: 'brick',  roof: 'hip',    roofCol: 0x4a2a24, road: 0xb8a8b0, walk: 0xcfc0b8, lamp: 0xffa040, pole: 0x3a3a44, trim: 0x2a1a1a },
  chrome: { wet: ['#ff2a3a', '#9ab8ff', '#ffffff'], wall: 'deco',   roof: 'tier',   roofCol: 0x20242e, road: 0x9aa4b8, walk: 0x8f9ab4, lamp: 0xbfd8ff, pole: 0x1c1f28, trim: 0x0b0d14 },
  iron:   { wet: ['#b070ff', '#4bd67a', '#8aa0ff'], wall: 'gothic', roof: 'spire',  roofCol: 0x1d1830, road: 0x8a7fa0, walk: 0x7c6f9a, lamp: 0xb070ff, pole: 0x15131c, trim: 0x0a0812 },
  sunset: { wall: 'marble', roof: 'dome',   roofCol: 0xc8642e, road: 0xffffff, walk: 0xfff2d6, lamp: 0xffe08a, pole: 0xf0ece0, trim: 0xd9a63a }
};
function texCityBuilding(kind, hue, rnd) {
  var cw = 128, ch = 192;
  var map = document.createElement('canvas'); map.width = cw; map.height = ch;
  var emi = document.createElement('canvas'); emi.width = cw; emi.height = ch;
  var m = map.getContext('2d'), e = emi.getContext('2d'), r, c, x, y;
  e.fillStyle = '#000'; e.fillRect(0, 0, cw, ch);
  if (kind === 'brick') {                                                  // 80s brick, small square windows, white frames
    m.fillStyle = 'hsl(' + hue + ',38%,27%)'; m.fillRect(0, 0, cw, ch);
    m.fillStyle = 'rgba(0,0,0,0.28)'; for (y = 0; y < ch; y += 6) m.fillRect(0, y, cw, 1);
    for (r = 0; r < 6; r++) for (c = 0; c < 4; c++) {
      x = c * 32 + 7; y = r * 32 + 8; var lit = rnd() > 0.35, tv = rnd() > 0.8;
      m.fillStyle = '#d8d2c4'; m.fillRect(x - 2, y - 2, 22, 22);
      m.fillStyle = lit ? (tv ? '#3a6a8a' : '#a98a3c') : '#10131a'; m.fillRect(x, y, 18, 18);
      m.fillStyle = '#d8d2c4'; m.fillRect(x + 8, y, 2, 18); m.fillRect(x, y + 8, 18, 2);
      if (lit) { e.fillStyle = tv ? '#7fc6ff' : '#ffc060'; e.fillRect(x, y, 18, 18); }
    }
  } else if (kind === 'deco') {                                            // dark stone, tall narrow windows between light piers
    m.fillStyle = 'hsl(' + hue + ',14%,15%)'; m.fillRect(0, 0, cw, ch);
    for (c = 0; c < 8; c++) { m.fillStyle = 'rgba(180,195,230,0.10)'; m.fillRect(c * 16, 0, 3, ch); }
    for (r = 0; r < 8; r++) for (c = 0; c < 8; c++) {
      x = c * 16 + 5; y = r * 24 + 4; var lt = rnd() > 0.45, wt = rnd() > 0.7;
      m.fillStyle = lt ? (wt ? '#d8e4ff' : '#c9b46a') : '#080a12'; m.fillRect(x, y, 8, 17);
      if (lt) { e.fillStyle = wt ? '#d0e0ff' : '#ffd070'; e.fillRect(x, y, 8, 17); }
    }
    m.fillStyle = 'rgba(160,175,215,0.18)'; for (r = 0; r < 8; r++) m.fillRect(0, r * 24, cw, 2);
  } else if (kind === 'gothic') {                                          // dark stone, glowing pointed-arch windows
    m.fillStyle = 'hsl(' + hue + ',16%,14%)'; m.fillRect(0, 0, cw, ch);
    m.fillStyle = 'rgba(255,255,255,0.05)'; for (y = 0; y < ch; y += 12) m.fillRect(0, y, cw, 1);
    for (r = 0; r < 6; r++) for (c = 0; c < 4; c++) {
      x = c * 32 + 9; y = r * 32 + 5; var lg = rnd() > 0.4, gr = rnd() > 0.78;
      var col = lg ? (gr ? '#4bd67a' : '#f08a2a') : '#05060c';
      m.fillStyle = col; m.fillRect(x, y + 8, 14, 18); m.beginPath(); m.moveTo(x, y + 8); m.lineTo(x + 7, y - 2); m.lineTo(x + 14, y + 8); m.closePath(); m.fill();
      if (lg) { e.fillStyle = gr ? '#6dff9a' : '#ffa040'; e.fillRect(x, y + 8, 14, 18); e.beginPath(); e.moveTo(x, y + 8); e.lineTo(x + 7, y - 2); e.lineTo(x + 14, y + 8); e.closePath(); e.fill(); }
      m.fillStyle = '#05060c'; m.fillRect(x + 6, y + 6, 2, 20);
    }
  } else {                                                                 // marble: cream wall, teal shutters, terracotta bands
    m.fillStyle = 'hsl(' + hue + ',30%,72%)'; m.fillRect(0, 0, cw, ch);
    m.fillStyle = 'rgba(0,0,0,0.05)'; for (y = 0; y < ch; y += 24) m.fillRect(0, y, cw, 1);
    for (r = 0; r < 6; r++) {
      for (c = 0; c < 4; c++) {
        x = c * 32 + 8; y = r * 32 + 7; var lw = rnd() > 0.5;
        m.fillStyle = '#2c8aa0'; m.fillRect(x - 3, y - 1, 5, 20); m.fillRect(x + 14, y - 1, 5, 20);
        m.fillStyle = lw ? '#f0c870' : '#243a4a'; m.fillRect(x + 2, y, 12, 18);
        if (lw) { e.fillStyle = '#ffd890'; e.fillRect(x + 2, y, 12, 18); }
      }
      m.fillStyle = '#c0703c'; m.fillRect(0, r * 32 + 28, cw, 3);
    }
  }
  var t1 = new THREE.CanvasTexture(map), t2 = new THREE.CanvasTexture(emi);
  t1.wrapS = t1.wrapT = t2.wrapS = t2.wrapT = THREE.RepeatWrapping;
  return { map: t1, emi: t2 };
}

// which blocks of a city are reserved for services (same answer every time it is asked)
function cityLots(c) {
  if (c.lots) return c.lots;
  var near = OW.cityBlocks(c).slice().sort(function (p, q) { return Math.hypot(p.x - c.cx, p.z - c.cz) - Math.hypot(q.x - c.cx, q.z - c.cz); }), used = [];
  c.lots = {};
  ['bank', 'garage', 'pump', 'shop', 'armory', 'safe', 'depot'].forEach(function (k, i) {
    for (var j = (i * 3) % near.length, n = 0; n < near.length; n++, j = (j + 1) % near.length) if (used.indexOf(near[j]) < 0) { used.push(near[j]); c.lots[k] = [near[j].x, near[j].z]; break; }
  });
  return c.lots;
}
function buildExtraCity(root, c, rnd) {
  var ext = c.ext, blocks = OW.cityBlocks(c), L = OW.LINES, i, LK = LOOKS[c.id] || null;
  var gnd = new THREE.Mesh(new THREE.PlaneGeometry(ext * 2 + 16, ext * 2 + 16), new THREE.MeshBasicMaterial({ color: LK ? LK.road : 0xffffff, map: (function () { var t = (LK && LK.wet && typeof texWetAsphalt === 'function') ? texWetAsphalt(LK.wet, 14) : texAsphalt(); t.repeat.set(LK && LK.wet ? 14 : 36, LK && LK.wet ? 14 : 36); return t; })() }));
  gnd.rotation.x = -Math.PI / 2; gnd.position.set(c.cx, 0, c.cz); root.add(gnd);
  var sw = new THREE.InstancedMesh(new THREE.BoxGeometry(44, 0.35, 44), new THREE.MeshBasicMaterial({ color: LK ? LK.walk : 0xffffff, map: texSidewalk() }), blocks.length), dm = new THREE.Object3D();
  blocks.forEach(function (b, k) { dm.position.set(b.x, 0.175, b.z); dm.updateMatrix(); sw.setMatrixAt(k, dm.matrix); }); root.add(sw);
  var vars = c.hues.map(function (h) { var t = LK ? texCityBuilding(LK.wall, h, rnd) : texBuilding(h, rnd), m = new THREE.MeshLambertMaterial({ map: t.map, emissive: 0xffffff, emissiveMap: t.emi, emissiveIntensity: 0 }); W.nightMats.push(m); return { mat: m, list: [] }; });
  var extras = { containers: [], chimneys: [], tanks: [], palms: [], cranes: [], neon: [], roofs: [] }, towers = [];
  var lots = cityLots(c), used = Object.keys(lots).map(function (k) { return lots[k].join(); });
  blocks.forEach(function (b, bi) {
    if (used.indexOf(b.x + ',' + b.z) >= 0) return;
    var r0 = rnd();
    if (c.style === 'harbour' && r0 < 0.3) {                                   // container yard
      for (var cx = -9; cx <= 9; cx += 9) for (var cz = -9; cz <= 9; cz += 9) { var st = 1 + Math.floor(rnd() * 3); for (var s = 0; s < st; s++) extras.containers.push({ x: b.x + cx, y: 1.6 + s * 2.9 + 0.35, z: b.z + cz, r: (rnd() > 0.5 ? 0 : Math.PI / 2), c: Math.floor(rnd() * 5) }); }
      addCol(b.x, b.z, 13.5, 13.5, 'building'); return;
    }
    if (c.style === 'industrial' && r0 < 0.22) {                                // tank farm
      for (var tx = -7; tx <= 7; tx += 14) for (var tz = -7; tz <= 7; tz += 14) extras.tanks.push({ x: b.x + tx, z: b.z + tz, h: 9 + rnd() * 5 });
      addCol(b.x, b.z, 13.5, 13.5, 'building'); return;
    }
    var h = c.hMin + rnd() * (c.hMax - c.hMin), v = Math.floor(rnd() * vars.length);
    var top = tierTower(root, vars[v].list, b.x, b.z, h, Math.floor(rnd() * 4) / 4);
    addCol(b.x, b.z, 14, 14, 'building'); towers.push({ x: b.x, z: b.z, h: h, top: top });
    if (c.style === 'industrial' && rnd() > 0.55) extras.chimneys.push({ x: b.x + 8, z: b.z - 8, h: h + 22 + rnd() * 14 });
    if (c.style === 'gothic' && rnd() > 0.4) extras.chimneys.push({ x: b.x + 9, z: b.z - 9, h: h + 8 + rnd() * 8 });
    if (c.style === 'town' && rnd() > 0.5) extras.chimneys.push({ x: b.x - 9, z: b.z + 9, h: h + 4 + rnd() * 4 });
    if (LK) extras.roofs.push({ x: b.x, z: b.z, h: h, k: Math.floor(rnd() * 4), r: rnd() });
    if (c.style === 'downtown' && h > 95) extras.neon.push({ x: b.x, y: h + 1.2, z: b.z, ci: Math.floor(rnd() * 4) });
    if (c.style === 'beach') { [[-1, -1], [1, 1]].forEach(function (q) { if (rnd() > 0.5) extras.palms.push({ x: b.x + q[0] * 19.5, z: b.z + q[1] * 19.5 }); }); }
  });
  vars.forEach(function (vr) { if (vr.list.length) root.add(mergeBuildings(vr.list, vr.mat)); });
  towers.forEach(function (t) { var cap = new THREE.Mesh(new THREE.BoxGeometry(t.top + 0.6, 0.8, t.top + 0.6), lam(LK ? LK.trim : 0x0b0b14)); cap.position.set(t.x, t.h + 0.75, t.z); root.add(cap); });
  var BOX = new THREE.BoxGeometry(1, 1, 1);
  function inst(geo, mat, list, put) { var m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)), d = new THREE.Object3D(); list.forEach(function (it, k) { d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); put(d, it, k); d.updateMatrix(); m.setMatrixAt(k, d.matrix); }); m.frustumCulled = false; root.add(m); return m; }
  if (extras.containers.length) { var cc = [0xc0392b, 0x2471a3, 0xd68910, 0x1e8449, 0x7d3c98]; cc.forEach(function (col, ci) { var lst = extras.containers.filter(function (q) { return q.c === ci; }); if (lst.length) inst(BOX, lam(col), lst, function (d, q) { d.position.set(q.x, q.y, q.z); d.rotation.y = q.r; d.scale.set(8, 2.8, 3.2); }); }); }
  if (extras.chimneys.length) inst(new THREE.CylinderGeometry(1.4, 2.2, 1, 8), lam(0x55423a), extras.chimneys, function (d, q) { d.position.set(q.x, q.h / 2, q.z); d.scale.set(1, q.h, 1); });
  if (extras.tanks.length) inst(new THREE.CylinderGeometry(5.5, 5.5, 1, 14), lam(0x8d949e), extras.tanks, function (d, q) { d.position.set(q.x, q.h / 2 + 0.35, q.z); d.scale.set(1, q.h, 1); });
  if (extras.neon.length) NEON_COLORS.forEach(function (col, ci) { var lst = extras.neon.filter(function (q) { return q.ci === ci; }); if (lst.length) inst(BOX, _neonMat(col), lst, function (d, q) { d.position.set(q.x, q.y, q.z); d.scale.set(28.8, 0.9, 28.8); }); });
  if (LK && extras.roofs.length) {
    var rc = LK.roofCol, rl = extras.roofs, pyr = new THREE.CylinderGeometry(0, 1, 1, 4); pyr.rotateY(Math.PI / 4);
    if (LK.roof === 'hip') inst(pyr, lam(rc), rl, function (d, q) { d.position.set(q.x, q.h + 3.9, q.z); d.scale.set(20, 7, 20); });                 // low hipped roof
    if (LK.roof === 'spire') {
      inst(pyr, lam(rc), rl, function (d, q) { d.position.set(q.x, q.h + 8.5, q.z); d.scale.set(21, 17 + q.r * 9, 21); });                          // tall witch-hat roof
      inst(new THREE.CylinderGeometry(0, 1, 1, 8), lam(rc), rl.filter(function (q) { return q.k < 2; }), function (d, q) { d.position.set(q.x + 11, q.h + 5, q.z + 11); d.scale.set(3.6, 11, 3.6); });   // corner turret
    }
    if (LK.roof === 'tier') {
      var tall = rl.filter(function (q) { return q.h > 70; });
      inst(BOX, lam(rc), tall, function (d, q) { d.position.set(q.x, q.h + 9, q.z); d.scale.set(19, 17, 19); });                                  // setback tier
      inst(BOX, lam(rc), tall, function (d, q) { d.position.set(q.x, q.h + 22, q.z); d.scale.set(11, 10, 11); });
      inst(new THREE.CylinderGeometry(0, 0.7, 1, 6), lam(0x9aa4b8), tall, function (d, q) { d.position.set(q.x, q.h + 40, q.z); d.scale.set(1, 26, 1); });   // spire
    }
    if (LK.roof === 'dome') {
      var hs = new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
      inst(hs, lam(0xf2efe6), rl.filter(function (q) { return q.k < 2; }), function (d, q) { d.position.set(q.x, q.h + 0.9, q.z); d.scale.set(8, 7, 8); });          // marble dome
      inst(pyr, lam(rc), rl.filter(function (q) { return q.k >= 2; }), function (d, q) { d.position.set(q.x, q.h + 2.2, q.z); d.scale.set(30, 4, 30); });          // terracotta tile roof
      inst(new THREE.CylinderGeometry(0.3, 0.3, 1, 6), lam(LK.trim), rl.filter(function (q) { return q.k < 2; }), function (d, q) { d.position.set(q.x, q.h + 9.5, q.z); d.scale.set(1, 5, 1); });
    }
  }
  if (LK && c.style === 'beach' && extras.palms.length) {                      // cypress trees instead of palms
    inst(new THREE.CylinderGeometry(0, 1.4, 1, 6), lam(0x234a2c), extras.palms, function (d, q) { d.position.set(q.x, 5, q.z); d.scale.set(1, 10, 1); });
    extras.palms.forEach(function (q) { addCol(q.x, q.z, 0.5, 0.5, 'tree'); });
  }
  if (!LK && extras.palms.length) {
    inst(new THREE.CylinderGeometry(0.3, 0.45, 7, 6), lam(0x8a6a44), extras.palms, function (d, q) { d.position.set(q.x, 3.85, q.z); });
    inst(new THREE.SphereGeometry(2.6, 6, 5), lam(0x2e8b3d), extras.palms, function (d, q, k) { d.position.set(q.x, 7.6, q.z); d.scale.set(1.5, 0.45, 1.5); d.rotation.y = k; });
    extras.palms.forEach(function (q) { addCol(q.x, q.z, 0.5, 0.5, 'tree'); });
  }
  // road dashes + avenue lines
  var dashes = [], LL = OW.LINES.filter(function (v) { return v !== 0; });
  LL.forEach(function (v) { for (var t = -ext; t <= ext; t += 10) { if (OW.LINES.some(function (u) { return Math.abs(t - u) < (u === 0 ? 40 : 12); })) continue; dashes.push([c.cx + v, c.cz + t, 0]); dashes.push([c.cx + t, c.cz + v, 1]); } });
  var dg = new THREE.PlaneGeometry(0.7, 5); dg.rotateX(-Math.PI / 2);
  inst(dg, bas(0xdddddd), dashes, function (d, q) { d.position.set(q[0], 0.04, q[1]); d.rotation.y = q[2] ? Math.PI / 2 : 0; });
  [0, 1].forEach(function (ax) { [-0.6, 0.6].forEach(function (o) { var g2 = new THREE.PlaneGeometry(ax ? ext * 2 : 0.45, ax ? 0.45 : ext * 2); g2.rotateX(-Math.PI / 2); var m = new THREE.Mesh(g2, bas(0xd8b820)); m.position.set(c.cx + (ax ? 0 : o), 0.045, c.cz + (ax ? o : 0)); root.add(m); }); });
  // street lights (bulbs on poles, a few per city)
  var lights = []; for (i = 0; i < OW.LINES.length; i += 2) for (var j = 0; j < OW.LINES.length; j += 2) { var hx = OW.LINES[i] === 0 ? 39 : 9, hz = OW.LINES[j] === 0 ? 39 : 9; lights.push({ x: c.cx + OW.LINES[i] + hx, z: c.cz + OW.LINES[j] + hz }); }
  inst(new THREE.CylinderGeometry(0.15, 0.2, 7, 6), lam(LK ? LK.pole : 0x667788), lights, function (d, q) { d.position.set(q.x, 3.5, q.z); });
  inst(new THREE.SphereGeometry(0.5, 6, 6), bas(LK ? LK.lamp : 0xffee99), lights, function (d, q) { d.position.set(q.x - 1.2, 7, q.z); });
  // harbour cranes
  if (c.style === 'harbour') { var cr = []; for (var x = -180; x <= 180; x += 72) cr.push({ x: c.cx + x, z: c.cz - ext + 6 });
    inst(BOX, lam(0xd35400), cr, function (d, q) { d.position.set(q.x, 20, q.z); d.scale.set(3, 40, 3); });
    inst(BOX, lam(0xd35400), cr, function (d, q) { d.position.set(q.x, 40, q.z - 14); d.scale.set(3, 3, 36); });
    cr.forEach(function (q) { addCol(q.x, q.z, 1.6, 1.6, 'prop'); }); }
  // name label above the city
  var lab = makeLabel(c.name, c.css, 90, 28, c.theme.tag); lab.position.set(c.cx, 150, c.cz); root.add(lab);
  blocks.forEach(function (b) { W.blocks.push(b); });
  buildRoofClutter(root, towers, c, rnd); buildThemeProps(root, c, towers, rnd);
  if (typeof buildCityLandmarks2 === 'function') buildCityLandmarks2(root, c, towers, rnd);
  OWB.cities.push({ def: c, towers: towers });
  // sponsor panels: rooftops of the tallest towers, facades on the rest
  towers.slice().sort(function (a, b) { return b.h - a.h; }).forEach(function (t, k) {
    if (k < 5) Ads.add({ id: 'PC-' + c.id.slice(0, 3).toUpperCase() + '-R' + (k + 1), zone: c.style === 'downtown' ? 'downtown' : c.id, x: t.x, z: t.z + 8, y: t.h + 1.1, a: 0, w: 24, h: 8, kind: 'rooftop' });
    else if (k % 3 === 0) Ads.add({ id: 'PC-' + c.id.slice(0, 3).toUpperCase() + '-W' + k, zone: c.id, x: t.x, z: t.z + 14.35, y: Math.min(t.h * 0.5, 14), a: 0, w: 15, h: 5.5, kind: 'wall' });
  });
}


// ── per-city identity props: lab + funfair wheel (Fog City), gargoyles + searchlights (Stone City), castle (Raven City), temple + colossus (Titan City) ──
function _solid(root, w, h, d, x, y, z, mat, col) { var m = addBox(root, w, h, d, x, y, z, mat); if (col) addCol(x, z, w / 2, d / 2, 'building'); return m; }
function _found(root, x, z, w, d) { var y = OW.groundY(x, z); addBox(root, w + 6, 14, d + 6, x, y - 6.5, z, lam(0x30303a)); return y; }
function buildThemeProps(root, c, towers, rnd) {
  var id = c.id, cx = c.cx, cz = c.cz, E = c.ext, i, j;
  if (id === 'port') {                                                    // research lab, water tower, funfair wheel, arcade sign
    var lx = cx + E + 90, lz = cz, ly = _found(root, lx, lz, 70, 46);
    _solid(root, 64, 16, 40, lx, ly + 8, lz, lam(0x5d646d), true); _solid(root, 20, 26, 20, lx + 14, ly + 13, lz, lam(0x4b5159), true);
    var bc = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 8), bas(0xff2a2a)); bc.position.set(lx + 14, ly + 28, lz); root.add(bc); W.beacons.push(bc);
    var lab = makeLabel('HOLLOW LABS · NO ENTRY', '#ff4a4a', 34, 10); lab.position.set(lx, ly + 24, lz - 24); root.add(lab);
    var tx = cx - 150, tz = cz - E + 20; _solid(root, 1.2, 14, 1.2, tx - 3, 7, tz - 3, lam(0x6b4a33)); _solid(root, 1.2, 14, 1.2, tx + 3, 7, tz + 3, lam(0x6b4a33));
    var tank = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 9, 12), lam(0x7a5a40)); tank.position.set(tx, 18.5, tz); root.add(tank); addCol(tx, tz, 7, 7, 'prop');
    var wx = cx + 150, wz = cz + E + 70, wy = OW.groundY(wx, wz), g = buildFunfairWheel(root, wx, wz, wy); addCol(wx, wz, 12, 5, 'prop');
    CT.wheel = g; var al = makeLabel('ARCADE', '#ff2fb8', 26, 8); al.position.set(cx, 36, cz - 30); root.add(al);
  } else if (id === 'chrome') {                                           // gargoyles on the tallest towers + sweeping searchlights
    var tall = towers.slice().sort(function (a, b) { return b.h - a.h; }).slice(0, 14), gm = lam(0x3d4048);
    tall.forEach(function (t, k) { [[-13, -13], [13, 13]].forEach(function (q) {
      var e = ((t.top || 28) / 2 - 0.8) / 13, gx = t.x + q[0] * e, gz = t.z + q[1] * e, gy = t.h + 1.2; addBox(root, 2.4, 2.6, 1.8, gx, gy + 1.3, gz, gm); addBox(root, 1.3, 1.3, 1.3, gx, gy + 3.2, gz + 0.4, gm);
      var wl = addBox(root, 4.6, 0.3, 1.6, gx, gy + 2.4, gz - 0.3, gm); wl.rotation.z = 0.5; var h1 = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.9, 5), gm); h1.position.set(gx - 0.4, gy + 4.2, gz + 0.4); root.add(h1); var h2 = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.9, 5), gm); h2.position.set(gx + 0.4, gy + 4.2, gz + 0.4); root.add(h2); }); });
    for (i = 0; i < 4; i++) { var t2 = tall[i * 3 % tall.length], grp = new THREE.Group(); grp.position.set(t2.x, t2.h + 2, t2.z); var beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 9, 260, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xcfe0ff, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      beam.position.set(0, 130, 0); beam.rotation.x = 0.0; var arm = new THREE.Group(); arm.add(beam); arm.rotation.z = 0.5 + i * 0.1; beam.position.set(0, 130, 0); grp.add(arm); root.add(grp); CT.beams.push(grp); }
  } else if (id === 'iron') {                                             // castle on the rock north of the village
    var kx = cx - 30, kz = cz - E - 110, ky = _found(root, kx, kz, 150, 110); buildCastle(root, kx, kz, ky, 'RAVEN CITY ACADEMY');
  } else if (id === 'sunset') {                                           // marble temple + golden colossus
    var px = cx + 20, pz = cz - E - 100, py = _found(root, px, pz, 110, 60), mb = lam(0xe8e4da);
    addBox(root, 104, 3, 54, px, py + 1.5, pz, mb); addBox(root, 98, 2, 48, px, py + 4, pz, mb);
    for (i = 0; i < 10; i++) for (j = 0; j < 2; j++) { var col = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2, 24, 12), mb); col.position.set(px - 45 + i * 10, py + 17, pz + (j ? 20 : -20)); root.add(col); addCol(px - 45 + i * 10, pz + (j ? 20 : -20), 2, 2, 'prop'); }
    addBox(root, 100, 3, 50, px, py + 30.5, pz, mb); var ped = new THREE.Mesh(new THREE.ConeGeometry(30, 10, 3), mb); ped.rotation.x = Math.PI / 2; ped.rotation.z = Math.PI / 2; ped.position.set(px, py + 37, pz + 21); ped.scale.set(1, 1, 0.1); root.add(ped);
    addBox(root, 90, 0.3, 44, px, py + 4.6, pz, lam(0xd9b44a));
    var sx = cx + E + 60, sz = cz + 40, sy = _found(root, sx, sz, 32, 32); buildColossus(root, sx, sz, sy, mb);
    var sl = makeLabel('TITAN COLOSSUS', '#ffd060', 36, 10); sl.position.set(sx, sy + 108, sz); root.add(sl);
  }
}

// ── roadside outposts (diner + pumps; billboards come from OW.adSlots) ──
function buildOutposts(root) {
  OW.OUTPOSTS.forEach(function (o) {
    var g = new THREE.Group(); g.position.set(o.x, o.y, o.z); g.rotation.y = o.a; root.add(g); o.group = g;   // local +z points toward the road, spur runs along local z at x=0
    addBox(g, 50, 6, 44, 6, -3.1, 2, lam(0x3a3a44));                                               // foundation slab
    var DX = -22;
    addBox(g, 20, 6.5, 11, DX, 3.3, -9, lam(0xd9c8a0)); addBox(g, 21, 0.8, 12, DX, 6.9, -9, lam(0x9b2d20));
    addBox(g, 14, 2.2, 0.2, DX, 3.4, -3.35, bas(0x88ddff)); addBox(g, 8, 1.8, 0.4, DX, 8.4, -3.2, bas(0xffb020));
    var PX = 17;
    addBox(g, 12, 0.5, 10, PX, 6.2, 8, lam(0xdde8d0)); addBox(g, 12.2, 0.2, 10.2, PX, 5.9, 8, bas(0x00ffcc));
    [[-5, 4], [5, 4], [-5, 12], [5, 12]].forEach(function (p) { addBox(g, 0.5, 6, 0.5, PX + p[0], 3, p[1], lam(0x99aaaa)); });
    [-3, 3].forEach(function (x) { addBox(g, 1.1, 2.2, 0.9, PX + x, 1.1, 8, lam(0xee3311)); });
    var lab = makeLabel(o.name, '#ffb020', 26, 8); lab.position.set(o.x, o.y + 16, o.z); root.add(lab);
    // collider = axis-aligned bound of the rotated diner footprint (20 x 11)
    var sa = Math.sin(o.a), ca = Math.cos(o.a);
    var cx = o.x + ca * DX + sa * -9, cz = o.z - sa * DX + ca * -9;
    addCol(cx, cz, Math.abs(ca) * 10 + Math.abs(sa) * 5.5, Math.abs(sa) * 10 + Math.abs(ca) * 5.5, 'building');
    OWB.structs.push(o);
  });
}

// ── stunt-jump ramps + landing pads ──
function buildJumps(root) {
  OW.JUMPS.forEach(function (j) {
    var gy = OW.groundY(j.x, j.z), g = new THREE.Group(); g.position.set(j.x, gy, j.z); g.rotation.order = 'YXZ'; g.rotation.y = j.a; root.add(g);
    var ramp = new THREE.Mesh(new THREE.BoxGeometry(14, 0.8, 16), lam(0x3a3f4c)); ramp.position.set(0, 1.3, 0); ramp.rotation.x = -0.2; g.add(ramp);
    for (var k = 0; k < 3; k++) { var ch = new THREE.Mesh(new THREE.BoxGeometry(6 - k * 1.2, 0.12, 0.9), bas(0xffcc00)); ch.position.set(0, 1.55 + k * 0.16 - 0.1, -4 + k * 3.4); ch.rotation.x = -0.2; g.add(ch); }
    var pil = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 80, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xffcc00, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    pil.position.set(j.x, gy + 40, j.z); root.add(pil);
    var lab = makeLabel(j.name, '#ffcc00', 40, 12.5, 'STUNT JUMP'); lab.position.set(j.x, gy + 18, j.z); root.add(lab);
    var ly = OW.groundY(j.lx, j.lz), ring = new THREE.Mesh(new THREE.RingGeometry(9, 11, 32), new THREE.MeshBasicMaterial({ color: 0x00ff88, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(j.lx, ly + 0.3, j.lz); root.add(ring);
  });
}

// ── distance culling (called every frame) ──
function updateOpenWorld(dt) {
  if (!OWB.ready) return;
  var cam = W.camera.position, far = (W.camera.far || 1100) * 0.95, i, c;
  for (i = 0; i < OWB.chunks.length; i++) { c = OWB.chunks[i]; var d = Math.hypot(cam.x - c.cx, cam.z - c.cz) - CHUNK * 0.7; c.mesh.visible = d < far; }
  for (i = 0; i < OWB.trees.length; i++) { c = OWB.trees[i]; c.g.visible = Math.hypot(cam.x - c.cx, cam.z - c.cz) - CHUNK * 0.7 < Math.min(far, 760); }
  if (typeof Ads !== 'undefined') Ads.update(dt, cam);
  if (typeof updateLandmarks2 === 'function') updateLandmarks2(dt);
}

function buildOpenWorld(root, rnd, caps) {
  OW.init(); Ads.attach(root);
  OWB.terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  OWB.trunkGeo = new THREE.CylinderGeometry(0.35, 0.55, 3.4, 5); OWB.coneGeo = new THREE.ConeGeometry(3.4, 6.5, 6);
  OWB.trunkMat = lam(0x4a3322); OWB.leafMat = lam(0x1d5a30); OWB.leafMat2 = lam(0x256b38);
  // world-edge + bridge rails + tunnel walls
  OW.colliders().forEach(function (b) { W.cols.push(b); });
  // terrain + trees
  for (var ix = -7; ix < 7; ix++) for (var iz = -7; iz < 7; iz++) {
    var m = buildTerrainChunk(ix, iz);
    if (m) { root.add(m); OWB.chunks.push({ mesh: m, cx: (ix + 0.5) * CHUNK, cz: (iz + 0.5) * CHUNK }); }
    var tg = buildTreeChunk(root, ix, iz); if (tg) OWB.trees.push({ g: tg, cx: tg.userData.cx, cz: tg.userData.cz });
  }
  // roads
  var rmat = new THREE.MeshBasicMaterial({ map: roadTexture(), side: THREE.DoubleSide });
  OW.ROADS.forEach(function (rd) { root.add(buildRoadMesh(rd, rmat)); });
  OW.FEATURES.forEach(function (f) { if (f.kind === 'bridge') buildBridge(root, f, rnd); else buildTunnel(root, f); });
  buildWaters(root);
  OW.CITIES.forEach(function (c) { buildExtraCity(root, c, rnd); });
  if (typeof buildPunkLandmarks2 === 'function') buildPunkLandmarks2(root, caps, rnd);
  buildOutposts(root); buildJumps(root);
  // sponsor billboards from the pure slot generator
  OW.adSlots().forEach(function (s) { Ads.add(s); });
  // Punk City itself: rooftop panels on the tallest towers, facade panels on a few more
  (caps || []).slice().sort(function (a, c) { return c.h - a.h; }).forEach(function (t, k) {
    if (k < 8) Ads.add({ id: 'PC-DOW-' + (k < 9 ? '00' : '0') + (k + 1), zone: 'downtown', x: t.x, z: t.z + 8, y: t.y + 0.4, a: 0, w: 24, h: 8, kind: 'rooftop' });
    else if (k < 20 && k % 2 === 0) Ads.add({ id: 'PC-DOW-W' + (k < 10 ? '0' : '') + k, zone: 'downtown', x: t.x, z: t.z + 14.35, y: Math.min(t.h * 0.5, 14), a: 0, w: 15, h: 5.5, kind: 'wall' });
  });
  OWB.ready = true;
  OWMap.build();
}

// ═════ minimap / full-map world layer (rendered once to an offscreen canvas) ═════
var OWMap = {
  ready: false, S: 2048, R: 2700,
  build: function () {
    var S = OWMap.S, R = OWMap.R, k = S / (R * 2), cv = document.createElement('canvas'); cv.width = cv.height = S;
    var x = cv.getContext('2d'); if (!x || !x.fillRect) return;
    function P(wx, wz) { return [(wx + R) * k, (wz + R) * k]; }
    x.fillStyle = '#0a1d33'; x.fillRect(0, 0, S, S);
    var step = 40, i, j;                                                      // land / mountains / forest tint
    for (j = -R; j < R; j += step) for (i = -R; i < R; i += step) {
      var wx = i + step / 2, wz = j + step / 2, h = OW.heightAt(wx, wz), p = P(i, j), col;
      if (h < -0.8 && OW.isWater(wx, wz)) col = '#0d2b4a';
      else if (h < 2.2 && (OW.surfaceAt(wx, wz) === 'sand')) col = '#8a7d55';
      else { var f = OW.fbm(wx / 520 + 3.1, wz / 520 - 7.7, 3) > 0.5; var v = Math.max(0, Math.min(1, h / 190)); var r = Math.round(36 + v * 150), g = Math.round((f ? 62 : 82) + v * 120), b = Math.round(34 + v * 140); col = 'rgb(' + r + ',' + g + ',' + b + ')'; }
      x.fillStyle = col; x.fillRect(p[0], p[1], step * k + 1, step * k + 1);
    }
    x.lineCap = 'round'; x.lineJoin = 'round';
    OW.ROADS.forEach(function (rd) {
      [rd.spur ? 0 : 1, 0].forEach(function (pass, idx) {
        if (rd.spur && idx) return;
        x.strokeStyle = idx === 0 && !rd.spur ? '#0b0c14' : (rd.spur ? '#40455c' : '#7d86b0'); x.lineWidth = (idx === 0 && !rd.spur ? 30 : (rd.spur ? 10 : 20)) * k;
        x.beginPath(); rd.samples.forEach(function (s, n) { var q = P(s.x, s.z); n ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); x.stroke();
      });
    });
    OW.ALL_CITIES.forEach(function (c) { var a = P(c.cx - c.ext, c.cz - c.ext); x.fillStyle = '#12141f'; x.fillRect(a[0], a[1], c.ext * 2 * k, c.ext * 2 * k); x.strokeStyle = '#7d86b0'; x.lineWidth = 16 * k; (c.main ? Core.ROAD_LINES : OW.LINES).forEach(function (v) { var u = P(c.cx + v, c.cz - c.ext), w = P(c.cx + v, c.cz + c.ext); x.beginPath(); x.moveTo(u[0], u[1]); x.lineTo(w[0], w[1]); x.stroke(); u = P(c.cx - c.ext, c.cz + v); w = P(c.cx + c.ext, c.cz + v); x.beginPath(); x.moveTo(u[0], u[1]); x.lineTo(w[0], w[1]); x.stroke(); }); });
    OWMap.cv = cv; OWMap.k = k; OWMap.ready = true;
  },
  // draw the pre-rendered layer using the same transform as mapProject(S, cx, cz, scale, a)
  draw: function (ctx, S, cx, cz, scale, a) {
    var k = OWMap.k, R = OWMap.R, ca = Math.cos(a), sa = Math.sin(a), kk = 1 / k;
    ctx.save();
    ctx.setTransform(-scale * ca * kk * (ctx.canvas.width / S), -scale * sa * kk * (ctx.canvas.width / S), scale * sa * kk * (ctx.canvas.width / S), -scale * ca * kk * (ctx.canvas.width / S),
      (S / 2 - scale * ca * (-R - cx) + scale * sa * (-R - cz)) * (ctx.canvas.width / S), (S / 2 - scale * sa * (-R - cx) - scale * ca * (-R - cz)) * (ctx.canvas.width / S));
    ctx.drawImage(OWMap.cv, 0, 0); ctx.restore();
  },
  overlay: function (ctx, P, S, full) {
    var fs = full ? S * 0.017 : S * 0.05;
    OW.ALL_CITIES.forEach(function (c) { if (!full) return; var p = P(c.cx, c.cz); ctx.font = 'bold ' + (S * 0.02) + 'px Orbitron, sans-serif'; ctx.fillStyle = c.css; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(c.name, p[0], p[1] - (c.main ? S * 0.07 : S * 0.045)); });
    OW.services().forEach(function (s) { var p = P(s.x, s.z); if (!full && (p[0] < 0 || p[0] > S || p[1] < 0 || p[1] > S)) return; ctx.font = fs + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('⛽', p[0], p[1]); });
    if (typeof instList === 'function') instList().forEach(function (s) { var p = P(s.x, s.z); if (!full) return; ctx.font = (S * 0.013) + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(s.icon, p[0], p[1]); });
    OW.FEATURES.forEach(function (f) { if (!full) return; var m = (f.a0 + f.a1) / 2, p = f.axis === 'x' ? P(m, f.c) : P(f.c, m); ctx.font = (S * 0.016) + 'px serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(f.kind === 'tunnel' ? '⛰' : '🌉', p[0], p[1]); });
    if (full) OW.JUMPS.forEach(function (j) { var p = P(j.x, j.z), done = G.jumps && G.jumps[j.id]; ctx.font = (S * 0.015) + 'px serif'; ctx.textAlign = 'center'; ctx.fillStyle = done ? '#5f5' : '#fc0'; ctx.fillText('★', p[0], p[1]); });
  }
};
