// ═══════════════════════════════════════════════════════════════
// CITY DETAIL — everything that makes the streets feel alive.
// Skyline ring, bay + piers, tiered tower crowns, roof props, neon shop signs,
// street trees (with trunk colliders), working traffic lights, zebra crossings, clouds.
// Everything is instanced: the whole layer adds ~25 draw calls.
// Placement lives in Core.* (pure, unit-tested); this file only turns spots into meshes.
// ═══════════════════════════════════════════════════════════════
var CD = { neon: [], clouds: [], lightA: null, lightB: null, water: null, waterTex: null, last: { f: -1, ph: '' } };

var NEON_COLORS = [0x00ffd0, 0xff2fb8, 0xffb020, 0x9dff3a];

function _inst(geo, mat, list, put) {                // build an InstancedMesh from a list + a per-item matrix writer
  var m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)), d = new THREE.Object3D();
  list.forEach(function (it, i) {
    d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1);
    put(d, it, i); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
  });
  m.frustumCulled = false;                           // spread over the whole city; one cheap draw each
  return m;
}
function _neonMat(hex) {
  var mat = new THREE.MeshBasicMaterial({ color: hex }), r = ((hex >> 16) & 255) / 255, g = ((hex >> 8) & 255) / 255, b = (hex & 255) / 255;
  CD.neon.push({ mat: mat, r: r, g: g, b: b }); return mat;
}

// towers: [{x,z,h}] (non-special blocks).  rnd: seeded RNG so every player sees the same city.
function buildCityDetail(root, towers, rnd) {
  var i, g;

  // ── roofs: tiered crowns with neon band, AC units, water tanks, antennas ──
  var crowns = [], bands = [[], [], [], []], acs = [], tanks = [], masts = [];
  towers.forEach(function (t) {
    var top = t.h + 1.15;
    if (t.h > 55) {
      var ch = Math.min(15, t.h * 0.17), ci = Math.floor(rnd() * 4);
      crowns.push({ x: t.x, y: top + ch / 2, z: t.z, w: 19, h: ch, d: 19 });
      bands[ci].push({ x: t.x, y: top + 0.5, z: t.z, w: 19.5, h: 0.55, d: 19.5 });
      top += ch;
      if (rnd() > 0.35) var mh = 12 + rnd() * 8; masts.push({ x: t.x + (rnd() - 0.5) * 6, y: top + mh / 2, z: t.z + (rnd() - 0.5) * 6, h: mh });
    }
    var n = 1 + Math.floor(rnd() * 3);
    for (var k = 0; k < n; k++) {
      var px = (t.h === 11 ? 1e5 : t.x) + (rnd() - 0.5) * ((t.top || 28) - 6), pz = t.z + (rnd() - 0.5) * ((t.top || 28) - 6);
      if (t.h > 55 && Math.abs(px - t.x) < 10.5 && Math.abs(pz - t.z) < 10.5) continue;   // keep clear of the crown
      acs.push({ x: px, y: t.h + 1.15 + 0.7, z: pz, r: rnd() * 3 });
    }
    if (t.h < 55 && rnd() > 0.55) tanks.push({ x: t.x + (rnd() - 0.5) * 16, y: t.h + 1.15 + 2.6, z: t.z + (rnd() - 0.5) * 16 });
  });
  root.add(_inst(new THREE.BoxGeometry(1, 1, 1), lam(0x1b2233), crowns, function (d, c) { d.position.set(c.x, c.y, c.z); d.scale.set(c.w, c.h, c.d); }));
  bands.forEach(function (list, ci) {
    if (!list.length) return;
    root.add(_inst(new THREE.BoxGeometry(1, 1, 1), _neonMat(NEON_COLORS[ci]), list, function (d, c) { d.position.set(c.x, c.y, c.z); d.scale.set(c.w, c.h, c.d); }));
  });
  root.add(_inst(new THREE.BoxGeometry(2.4, 1.4, 1.8), lam(0x59606e), acs, function (d, c) { d.position.set(c.x, c.y, c.z); d.rotation.y = c.r; }));
  root.add(_inst(new THREE.CylinderGeometry(1.5, 1.5, 2.6, 10), lam(0x5a3d2b), tanks, function (d, c) { d.position.set(c.x, c.y, c.z); }));
  root.add(_inst(new THREE.CylinderGeometry(0.12, 0.2, 1, 5), lam(0x8a93a3), masts, function (d, c) { d.position.set(c.x, c.y, c.z); d.scale.set(1, c.h, 1); }));

  // ── neon shop signs on the street faces of the towers ──
  var signs = [[], [], [], []], awnings = [];
  towers.forEach(function (t) {
    for (var f = 0; f < 4; f++) {
      if (rnd() > 0.62) continue;
      var ci = Math.floor(rnd() * 4), w = 7 + rnd() * 9, off = (rnd() - 0.5) * 8, nx = [1, -1, 0, 0][f], nz = [0, 0, 1, -1][f];
      var item = { x: t.x + nx * 14.18 + (nx ? 0 : off), z: t.z + nz * 14.18 + (nz ? 0 : off), y: 4.4, w: nx ? 0.3 : w, d: nz ? 0.3 : w };
      signs[ci].push(item);
      awnings.push({ x: item.x + nx * 0.9, z: item.z + nz * 0.9, y: 3.4, w: nx ? 2 : w + 1, d: nz ? 2 : w + 1 });
    }
  });
  signs.forEach(function (list, ci) {
    if (!list.length) return;
    root.add(_inst(new THREE.BoxGeometry(1, 1.5, 1), _neonMat(NEON_COLORS[ci]), list, function (d, c) { d.position.set(c.x, c.y, c.z); d.scale.set(c.w, 1, c.d); }));
  });
  root.add(_inst(new THREE.BoxGeometry(1, 0.35, 1), lam(0x14141c), awnings, function (d, c) { d.position.set(c.x, c.y, c.z); d.scale.set(c.w, 1, c.d); }));

  // ── street trees (trunk collider so cars can't ghost through them) ──
  var spots = Core.treeSpots(W.blocks);
  spots.forEach(function (s) { addCol(s.x, s.z, 0.45, 0.45, 'tree'); });
  root.add(_inst(new THREE.CylinderGeometry(0.28, 0.4, 3, 6), lam(0x4a3322), spots, function (d, s) { d.position.set(s.x, 1.5 + 0.35, s.z); }));
  var cg = new THREE.SphereGeometry(2.1, 7, 6);
  root.add(_inst(cg, lam(0x1f6b45), spots, function (d, s, k) { var j = (k * 7) % 5; d.position.set(s.x, 4.6 + j * 0.15, s.z); d.scale.set(1 + j * 0.06, 0.9 + (k % 3) * 0.12, 1 + j * 0.06); }));

  // ── traffic lights (two phase groups, colours swapped by updateCityDetail) ──
  var poles = Core.signalPoles().filter(function (p) { return !Core.pointBlocked(p.x, p.z, W.cols, 0.6); });
  root.add(_inst(new THREE.CylinderGeometry(0.13, 0.17, 6, 6), lam(0x2d3340), poles, function (d, p) { d.position.set(p.x, 3.35, p.z); }));
  root.add(_inst(new THREE.BoxGeometry(0.7, 1.9, 0.7), lam(0x0e1016), poles, function (d, p) { d.position.set(p.x, 6.2, p.z); }));
  [0, 1].forEach(function (grp) {
    var list = poles.filter(function (p) { return p.group === grp; });
    var mat = new THREE.MeshBasicMaterial({ color: 0x00ff55 });
    var m = _inst(new THREE.SphereGeometry(0.42, 6, 6), mat, list, function (d, p) { d.position.set(p.x, 6.2, p.z); });
    root.add(m); CD[grp ? 'lightB' : 'lightA'] = mat;
  });

  // ── zebra crossings everywhere ──
  var stripes = Core.crosswalkStripes();
  var zg = new THREE.PlaneGeometry(0.9, 3.8); zg.rotateX(-Math.PI / 2);
  root.add(_inst(zg, bas(0xdadada), stripes, function (d, s) { d.position.set(s.x, 0.032, s.z); d.rotation.y = s.axis ? Math.PI / 2 : 0; }));

  buildSkylineAndBay(root, rnd);
  buildClouds(root, rnd);
}

// ── distant skyline on 3 sides + a bay with piers on the south side ──
function buildSkylineAndBay(root, rnd) {
  var tex = texBuilding(215, rnd);
  var mat = new THREE.MeshLambertMaterial({ map: tex.map, emissive: 0xffffff, emissiveMap: tex.emi, emissiveIntensity: 0 });
  W.nightMats.push(mat);
  var far = [];
  for (var i = 0; i < 150; i++) {
    var a = rnd() * Math.PI * 2, r = 400 + rnd() * 240, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z > 330 || (Math.abs(x) < 390 && Math.abs(z) < 390)) continue;   // south stays open for the bay; never overlap the city
    far.push({ x: x, z: z, w: 22 + rnd() * 30, d: 22 + rnd() * 30, h: 50 + rnd() * 120 + (r - 400) * 0.35 });
  }
  root.add(_inst(new THREE.BoxGeometry(1, 1, 1), mat, far, function (d, t) { d.position.set(t.x, t.h / 2, t.z); d.scale.set(t.w, t.h, t.d); }));

  // water
  CD.waterTex = canvasTex(256, 256, function (x, w, h) {
    x.fillStyle = '#0b2a4a'; x.fillRect(0, 0, w, h);
    for (var i = 0; i < 260; i++) { x.fillStyle = 'rgba(150,210,255,' + (0.04 + Math.random() * 0.12).toFixed(2) + ')'; x.fillRect(Math.random() * w, Math.random() * h, 6 + Math.random() * 26, 1.5); }
  }, [50, 18]);
  CD.water = new THREE.MeshBasicMaterial({ map: CD.waterTex });
  var wg = new THREE.PlaneGeometry(3000, 1100); wg.rotateX(-Math.PI / 2);
  var water = new THREE.Mesh(wg, CD.water); water.position.set(0, -0.02, 345 + 550); root.add(water);
  // quay edge + piers with lamps
  addBox(root, 700, 1.4, 8, 0, -0.1, 349, lam(0x2a2a36));
  for (var p = 0; p < 4; p++) {
    var px = -240 + p * 160;
    addBox(root, 7, 0.9, 70, px, 0.1, 384, lam(0x2f3040));
    addBox(root, 0.5, 5, 0.5, px - 3, 3, 410, lam(0x667788)); addBox(root, 0.5, 5, 0.5, px + 3, 3, 410, lam(0x667788));
    var lamp = new THREE.Mesh(new THREE.SphereGeometry(0.7, 6, 6), _neonMat(NEON_COLORS[p % 4])); lamp.position.set(px, 5.6, 418); root.add(lamp);
  }
}

// ── drifting clouds (sprites, hidden at night) ──
function buildClouds(root, rnd) {
  var tex = canvasTex(256, 128, function (x, w, h) {
    for (var i = 0; i < 9; i++) {
      var cx = 40 + rnd() * 176, cy = 52 + rnd() * 30, r = 26 + rnd() * 26, gr = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    }
  });
  for (var i = 0; i < 14; i++) {
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0.5 }));
    var s = 160 + rnd() * 140; sp.scale.set(s, s * 0.5, 1);
    sp.position.set((rnd() - 0.5) * 1100, 170 + rnd() * 90, (rnd() - 0.5) * 1100);
    sp.userData.drift = 2 + rnd() * 3;
    root.add(sp); CD.clouds.push(sp);
  }
}

// per-frame: traffic light phases, neon strength, clouds, water shimmer
function updateCityDetail(dt) {
  if (!W.ready || !CD.lightA) return;
  var ph = Core.signalPhase(G.t), key = ph.a + '' + ph.b;
  if (key !== CD.last.ph) {
    CD.last.ph = key; var C = [0x00ff55, 0xffcc00, 0xff2222];
    CD.lightA.color.setHex(C[ph.a]); CD.lightB.color.setHex(C[ph.b]);
  }
  var f = W.dayF === undefined ? 1 : W.dayF;
  if (Math.abs(f - CD.last.f) > 0.01) {
    CD.last.f = f; var k = 0.3 + 0.7 * (1 - f);                      // neon is dim by day, blazing at night
    CD.neon.forEach(function (n) { n.mat.color.setRGB(n.r * k, n.g * k, n.b * k); });
    if (CD.water) CD.water.color.setRGB(0.25 + 0.75 * f, 0.3 + 0.7 * f, 0.4 + 0.6 * f);
    CD.clouds.forEach(function (c) { c.material.opacity = 0.08 + 0.5 * f; });
  }
  if (CD.waterTex && CD.waterTex.offset) { CD.waterTex.offset.x += dt * 0.004; CD.waterTex.offset.y += dt * 0.0015; }
  for (var i = 0; i < CD.clouds.length; i++) { var c = CD.clouds[i]; c.position.x += c.userData.drift * dt; if (c.position.x > 600) c.position.x = -600; }
}
