// ═══════════════════════════════════════════════
// MESHES — richer landmark models and rooftop detail (built from primitives, instanced where it repeats).
// Used by openworld_build.js (landmarks, rooftops) and story.js (hound).
// ═══════════════════════════════════════════════
function mkInst(root, geo, mat, list, put) {
  var m = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)), d = new THREE.Object3D();
  list.forEach(function (it, k) { d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); put(d, it, k); d.updateMatrix(); m.setMatrixAt(k, d.matrix); });
  m.frustumCulled = false; root.add(m); return m;
}
function mkMesh(parent, geo, mat, x, y, z, sx, sy, sz) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (sx !== undefined) m.scale.set(sx, sy, sz); parent.add(m); return m; }

// ── Titan City: golden colossus (≈70 m) on a stepped plinth, spear in one hand, flame bowl in the other ──
function buildColossus(root, sx, sz, sy, marble) {
  var gold = lam(0xe0b030, { emissive: 0x2a1a00 }), dark = lam(0xb98a1c), flame = bas(0xffa030), g = new THREE.Group(); g.position.set(sx, sy, sz); g.rotation.y = -Math.PI / 2; root.add(g);
  var step = [[30, 3], [26, 3], [22, 3]], y = 0; step.forEach(function (s) { addBox(g, s[0], s[1], s[0], 0, y + s[1] / 2, 0, marble); y += s[1]; });
  addCol(sx, sz, 15, 15, 'building');
  var base = y;                                                             // 9
  [-1, 1].forEach(function (s) {                                            // legs: sandals, greaves, thighs
    mkMesh(g, new THREE.BoxGeometry(5, 1.2, 8), dark, s * 5, base + 0.6, 1, 1, 1, 1);
    mkMesh(g, new THREE.CylinderGeometry(2.2, 2.7, 15, 10), gold, s * 5, base + 8.7, 0, 1, 1, 1);
    mkMesh(g, new THREE.CylinderGeometry(3.1, 2.3, 12, 10), gold, s * 5, base + 21.8, 0, 1, 1, 1);
    mkMesh(g, new THREE.SphereGeometry(3.2, 10, 8), gold, s * 5, base + 15.5, 0.8, 1, 0.9, 1);   // knee
  });
  mkMesh(g, new THREE.CylinderGeometry(8.2, 10.2, 10, 14), dark, 0, base + 30.5, 0, 1, 1, 1);    // skirt
  for (var i = 0; i < 8; i++) { var a = i / 8 * Math.PI * 2; mkMesh(g, new THREE.BoxGeometry(2.2, 8, 0.5), gold, Math.sin(a) * 9.4, base + 30.5, Math.cos(a) * 9.4, 1, 1, 1).rotation.y = a; }
  mkMesh(g, new THREE.CylinderGeometry(9, 7.6, 15, 14), gold, 0, base + 43, 0, 1, 1, 1);        // torso
  mkMesh(g, new THREE.SphereGeometry(6.4, 12, 10), gold, -3.3, base + 46, 4.4, 1, 0.75, 0.6);    // chest
  mkMesh(g, new THREE.SphereGeometry(6.4, 12, 10), gold, 3.3, base + 46, 4.4, 1, 0.75, 0.6);
  mkMesh(g, new THREE.CylinderGeometry(7.6, 7.6, 1.3, 14), dark, 0, base + 35.8, 0, 1, 1, 1);    // belt
  [-1, 1].forEach(function (s) { mkMesh(g, new THREE.SphereGeometry(4.2, 10, 8), gold, s * 10.4, base + 49, 0, 1, 1, 1); });   // shoulders
  mkMesh(g, new THREE.CylinderGeometry(3, 3.6, 3.5, 10), gold, 0, base + 52, 0, 1, 1, 1);        // neck
  mkMesh(g, new THREE.SphereGeometry(4.6, 14, 12), gold, 0, base + 57, 0.3, 1, 1.1, 1);           // head
  mkMesh(g, new THREE.SphereGeometry(4.9, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), dark, 0, base + 58, 0.3, 1, 1, 1);   // helmet
  mkMesh(g, new THREE.BoxGeometry(0.9, 6.5, 10), gold, 0, base + 63, 0, 1, 1, 1);                // crest
  mkMesh(g, new THREE.BoxGeometry(1.3, 3.6, 0.9), dark, 0, base + 56.5, 4.8, 1, 1, 1);            // nose guard
  var cape = mkMesh(g, new THREE.BoxGeometry(17, 26, 0.7), lam(0x8c1d2c), 0, base + 40, -7, 1, 1, 1); cape.rotation.x = 0.07;
  // right arm: raised, spear
  var ra = mkMesh(g, new THREE.CylinderGeometry(2.1, 2.5, 15, 10), gold, 14, base + 55, 1, 1, 1, 1); ra.rotation.z = -0.25;
  mkMesh(g, new THREE.CylinderGeometry(0.55, 0.55, 58, 6), dark, 18, base + 52, 4, 1, 1, 1);
  mkMesh(g, new THREE.ConeGeometry(1.5, 7, 6), gold, 18, base + 84, 4, 1, 1, 1);
  mkMesh(g, new THREE.SphereGeometry(2.3, 8, 8), gold, 17.2, base + 62, 3.5, 1, 1, 1);           // fist
  // left arm: forward, flame bowl
  var la = mkMesh(g, new THREE.CylinderGeometry(2.1, 2.4, 15, 10), gold, -13, base + 47, 4, 1, 1, 1); la.rotation.x = -1.1; la.rotation.z = 0.35;
  mkMesh(g, new THREE.CylinderGeometry(3.2, 1.6, 2.6, 10), dark, -15.5, base + 49, 11, 1, 1, 1);
  mkMesh(g, new THREE.SphereGeometry(2.8, 8, 8), flame, -15.5, base + 52.8, 11, 1, 1.2, 1);
  var fl = new THREE.PointLight(0xffa030, 1.2, 90); fl.position.set(-15.5, base + 54, 11); g.add(fl);
  return g;
}

// ── Raven City: castle with crenellated curtain wall, gatehouse, round towers, conical roofs, banners ──
function buildCastle(root, kx, kz, ky, label) {
  var st = lam(0x4a4658), stD = lam(0x38344a), roof = lam(0x2a2140), glow = bas(0xffc060), flag = lam(0x7a1d3a, { side: THREE.DoubleSide });
  var i, k;
  // curtain walls (with colliders) + walkway
  _solid(root, 92, 24, 6, kx, ky + 12, kz + 48, st, true); _solid(root, 92, 24, 6, kx, ky + 12, kz - 48, st, true);
  _solid(root, 6, 24, 98, kx - 46, ky + 12, kz, st, true); _solid(root, 6, 24, 98, kx + 46, ky + 12, kz, st, true);
  // crenellations (instanced)
  var mer = [];
  for (i = -44; i <= 44; i += 4.4) { mer.push({ x: kx + i, z: kz + 48 + 2.2, r: 0 }); mer.push({ x: kx + i, z: kz - 48 - 2.2, r: 0 }); mer.push({ x: kx + i, z: kz + 48 - 2.2, r: 0 }); mer.push({ x: kx + i, z: kz - 48 + 2.2, r: 0 }); }
  for (i = -46; i <= 46; i += 4.6) { mer.push({ x: kx - 48.2, z: kz + i, r: 0 }); mer.push({ x: kx + 48.2, z: kz + i, r: 0 }); mer.push({ x: kx - 43.8, z: kz + i, r: 0 }); mer.push({ x: kx + 43.8, z: kz + i, r: 0 }); }
  mkInst(root, new THREE.BoxGeometry(2.2, 2.6, 2.2), st, mer, function (d, q) { d.position.set(q.x, ky + 25.3, q.z); });
  // gatehouse on the south wall with a dark archway and portcullis glow
  _solid(root, 20, 34, 12, kx, ky + 17, kz + 51, stD, true);
  addBox(root, 9, 15, 1, kx, ky + 7.5, kz + 57.2, lam(0x07060c)); mkMesh(root, new THREE.CylinderGeometry(4.5, 4.5, 1, 14, 1, false, 0, Math.PI), lam(0x07060c), kx, ky + 15, kz + 57.2, 1, 1, 1).rotation.x = Math.PI / 2;
  for (i = -3; i <= 3; i++) addBox(root, 0.35, 15, 0.35, kx + i * 1.2, ky + 7.5, kz + 57.4, bas(0x7a5a2a));
  [-1, 1].forEach(function (s) { addBox(root, 1.1, 5, 0.5, kx + s * 6.5, ky + 22, kz + 57.2, glow); });
  // keep + inner hall
  _solid(root, 36, 48, 32, kx, ky + 24, kz - 6, st, true); _solid(root, 24, 20, 22, kx + 20, ky + 10, kz + 22, stD, true);
  var rk = new THREE.Mesh(new THREE.CylinderGeometry(0, 1, 1, 4), roof); rk.rotation.y = Math.PI / 4; rk.position.set(kx, ky + 48 + 9, kz - 6); rk.scale.set(40, 18, 36); root.add(rk);
  // round towers with cones, finials, banners, lit slit windows
  [[-46, -48, 46], [46, -48, 46], [-46, 48, 40], [46, 48, 40], [0, -6, 70]].forEach(function (q, n) {
    var hh = q[2], r = n === 4 ? 9 : 7.5;
    mkMesh(root, new THREE.CylinderGeometry(r, r + 1.2, hh, 14), st, kx + q[0], ky + hh / 2, kz + q[1], 1, 1, 1);
    mkMesh(root, new THREE.CylinderGeometry(r + 1.5, r + 1.5, 2.2, 14), stD, kx + q[0], ky + hh + 1, kz + q[1], 1, 1, 1);           // corbel ring
    mkMesh(root, new THREE.ConeGeometry(r + 2.4, hh * 0.5, 14), roof, kx + q[0], ky + hh + 2.2 + hh * 0.25, kz + q[1], 1, 1, 1);
    mkMesh(root, new THREE.CylinderGeometry(0.2, 0.2, 7, 5), stD, kx + q[0], ky + hh + hh * 0.5 + 5, kz + q[1], 1, 1, 1);
    var fg = mkMesh(root, new THREE.PlaneGeometry(5, 2.6), flag, kx + q[0] + 2.5, ky + hh + hh * 0.5 + 6.6, kz + q[1], 1, 1, 1); fg.userData.flag = true;
    for (k = 0; k < 3; k++) mkMesh(root, new THREE.BoxGeometry(0.9, 3.2, 0.3), glow, kx + q[0], ky + hh * (0.3 + k * 0.22), kz + q[1] + r + 0.15, 1, 1, 1);
    if (n < 4) addCol(kx + q[0], kz + q[1], r, r, 'building');
  });
  // big rose window on the keep
  mkMesh(root, new THREE.CylinderGeometry(4, 4, 0.5, 16), glow, kx, ky + 34, kz + 10.3, 1, 1, 1).rotation.x = Math.PI / 2;
  // stone bridge ramp in front of the gate
  addBox(root, 12, 1.2, 26, kx, ky + 0.6, kz + 72, stD);
  var cl = makeLabel(label || 'RAVEN CITY ACADEMY', '#b48cff', 56, 14, 'EST. 1473'); cl.position.set(kx, ky + 108, kz); root.add(cl);
}

// ── Fog City: funfair wheel with A-frame, double rim, spokes, upright gondolas and string lights ──
function buildFunfairWheel(root, wx, wz, wy) {
  var g = new THREE.Group(); g.position.set(wx, wy + 24, wz); root.add(g);
  var steel = lam(0xb8bcc8), rimM = bas(0xffcc44), spoke = bas(0xff8844), i;
  [-1.6, 1.6].forEach(function (zz) { mkMesh(g, new THREE.TorusGeometry(20, 0.5, 6, 40), rimM, 0, 0, zz, 1, 1, 1); });
  mkMesh(g, new THREE.TorusGeometry(10, 0.35, 6, 28), spoke, 0, 0, 0, 1, 1, 1);
  mkMesh(g, new THREE.CylinderGeometry(2.4, 2.4, 4.2, 12), steel, 0, 0, 0, 1, 1, 1).rotation.x = Math.PI / 2;
  var bulbs = new THREE.SphereGeometry(0.35, 5, 5), bl = [];
  for (i = 0; i < 16; i++) {
    var a = i / 16 * Math.PI * 2, sp = mkMesh(g, new THREE.BoxGeometry(0.28, 20, 0.28), spoke, 0, 0, i % 2 ? 1.6 : -1.6, 1, 1, 1); sp.rotation.z = a; sp.position.set(-Math.sin(a) * 10, Math.cos(a) * 10, i % 2 ? 1.6 : -1.6);
    var cab = new THREE.Group(); cab.position.set(-Math.sin(a) * 20, Math.cos(a) * 20, 0); cab.userData.cab = true; g.add(cab);
    mkMesh(cab, new THREE.BoxGeometry(3.4, 2.4, 3.4), bas(i % 2 ? 0xff4a4a : 0x44ddff), 0, -1.6, 0, 1, 1, 1);
    mkMesh(cab, new THREE.ConeGeometry(2.7, 1.5, 4), lam(0xeeeeee), 0, 0.3, 0, 1, 1, 1).rotation.y = Math.PI / 4;
    mkMesh(cab, new THREE.CylinderGeometry(0.08, 0.08, 1.6, 4), steel, 0, 1.2, 0, 1, 1, 1);
  }
  for (i = 0; i < 40; i++) { var b = i / 40 * Math.PI * 2; bl.push({ x: -Math.sin(b) * 20.6, y: Math.cos(b) * 20.6, z: i % 2 ? 1.6 : -1.6 }); }
  mkInst(g, bulbs, bas(0xfff2a0), bl, function (d, q) { d.position.set(q.x, q.y, q.z); });
  // A-frame supports + base platform
  [-1, 1].forEach(function (s) { [-1, 1].forEach(function (t) { var leg = mkMesh(root, new THREE.CylinderGeometry(0.5, 0.7, 30, 6), steel, wx + t * 8, wy + 13, wz + s * 3.6, 1, 1, 1); leg.rotation.z = -t * 0.28; }); });
  addBox(root, 30, 1.2, 14, wx, wy + 0.6, wz, lam(0x3a3a46)); addBox(root, 8, 3, 6, wx + 20, wy + 1.5, wz + 4, lam(0xc03060));   // base + ticket booth
  mkMesh(root, new THREE.ConeGeometry(5.4, 2.6, 4), lam(0xffe14a), wx + 20, wy + 4.3, wz + 4, 1, 1, 1).rotation.y = Math.PI / 4;
  return g;
}

// ── rooftop detail: AC units, water tanks, antennas and cornice bands on every tower ──
function buildRoofClutter(root, towers, c, rnd) {
  if (!towers.length) return;
  var ac = [], tk = [], an = [], cor = [], k;
  towers.forEach(function (t) {
    var r = rnd();
    cor.push({ x: t.x, z: t.z, y: t.h });
    if (r < 0.4) { ac.push({ x: t.x + (rnd() - 0.5) * 12, z: t.z + (rnd() - 0.5) * 12, y: t.h, s: 2 + rnd() * 2 }); ac.push({ x: t.x + (rnd() - 0.5) * 12, z: t.z + (rnd() - 0.5) * 12, y: t.h, s: 2 + rnd() * 2 }); }
    else if (r < 0.62 && t.h > 20) tk.push({ x: t.x + 6 * (rnd() - 0.5), z: t.z + 6 * (rnd() - 0.5), y: t.h });
    else if (r < 0.85) an.push({ x: t.x + (rnd() - 0.5) * 10, z: t.z + (rnd() - 0.5) * 10, y: t.h, h: 6 + rnd() * 14 });
  });
  if (ac.length) mkInst(root, new THREE.BoxGeometry(1, 1, 1), lam(0x8a919c), ac, function (d, q) { d.position.set(q.x, q.y + q.s * 0.4, q.z); d.scale.set(q.s * 1.4, q.s * 0.8, q.s); });
  if (tk.length) {
    mkInst(root, new THREE.CylinderGeometry(2.6, 2.6, 4.2, 10), lam(0x6b4a33), tk, function (d, q) { d.position.set(q.x, q.y + 4.6, q.z); });
    mkInst(root, new THREE.ConeGeometry(2.9, 1.6, 10), lam(0x3a2a20), tk, function (d, q) { d.position.set(q.x, q.y + 7.5, q.z); });
    mkInst(root, new THREE.CylinderGeometry(0.15, 0.15, 3, 5), lam(0x444444), tk, function (d, q) { d.position.set(q.x, q.y + 1.5, q.z); });
  }
  if (an.length) {
    mkInst(root, new THREE.CylinderGeometry(0.12, 0.18, 1, 5), lam(0xbbbbbb), an, function (d, q) { d.position.set(q.x, q.y + q.h / 2, q.z); d.scale.set(1, q.h, 1); });
    mkInst(root, new THREE.SphereGeometry(0.45, 5, 5), bas(0xff2a2a), an, function (d, q) { d.position.set(q.x, q.y + q.h + 0.4, q.z); });
  }
  var cc = (c && c.id === 'sunset') ? 0xf2ede0 : (c && c.id === 'iron') ? 0x58506e : (c && c.id === 'port') ? 0xd8d0c4 : 0x7e8794;
  mkInst(root, new THREE.BoxGeometry(31.2, 0.9, 31.2), lam(cc), cor.filter(function (q) { return !(Math.abs(q.x) < 300 && Math.abs(q.z + 1750) < 300) && !(Math.abs(q.x) < 300 && Math.abs(q.z - 1750) < 300) && !OW.ALL_CITIES.some(function (k) { return k.id === 'sunset' && Math.abs(q.x - k.cx) < 300 && Math.abs(q.z - k.cz) < 300; }); }), function (d, q) { d.position.set(q.x, q.y - 0.1, q.z); });
}

// ── Hollow Hound: rounder body, long jaw with teeth, eight-petal maw, spines ──
function buildHoundMesh(M) {
  var g = new THREE.Group(), i;
  function part(geo, mat, x, y, z, sx, sy, sz) { return mkMesh(g, geo, mat, x, y, z, sx, sy, sz); }
  var sph = new THREE.SphereGeometry(1, 10, 8), cyl = new THREE.CylinderGeometry(1, 1, 1, 7), cone = new THREE.ConeGeometry(1, 1, 5);
  part(sph, M.body, 0, 1.25, 0, 0.95, 0.85, 1.8);                              // torso
  part(sph, M.skin, 0, 1.35, 1.2, 0.8, 0.75, 1.0);                              // shoulders/neck
  part(sph, M.skin, 0, 1.2, 2.15, 0.62, 0.58, 0.85);                            // skull
  part(cyl, M.skin, 0, 0.95, 2.85, 0.28, 0.5, 0.28).rotation.x = Math.PI / 2;  // jaw
  for (i = 0; i < 8; i++) {                                                     // blooming maw
    var a = i / 8 * Math.PI * 2, p = part(M.petal, M.maw, Math.cos(a) * 0.5, 1.15 + Math.sin(a) * 0.5, 3.0, 1, 1, 1); p.rotation.z = a; p.rotation.y = 0.55 * (i % 2 ? 1 : -1);
  }
  for (i = 0; i < 6; i++) { var b = i / 6 * Math.PI * 2; part(cone, M.eye, Math.cos(b) * 0.28, 1.15 + Math.sin(b) * 0.28, 3.05, 0.05, 0.3, 0.05).rotation.x = Math.PI / 2; }   // teeth
  part(sph, M.eye, -0.34, 1.55, 2.4, 0.14, 0.14, 0.14); part(sph, M.eye, 0.34, 1.55, 2.4, 0.14, 0.14, 0.14);
  for (i = 0; i < 5; i++) part(cone, M.skin, 0, 2.05 - i * 0.08, 1.2 - i * 0.55, 0.12, 0.5, 0.12);   // back spines
  g.userData.legs = [[-0.62, 1.0], [0.62, 1.0], [-0.62, -1.0], [0.62, -1.0]].map(function (l) { var leg = part(cyl, M.body, l[0], 0.55, l[1], 0.17, 0.6, 0.17); part(sph, M.skin, l[0], 0.08, l[1] + 0.12, 0.24, 0.13, 0.34); return leg; });
  part(cyl, M.skin, 0, 1.4, -2.0, 0.1, 0.8, 0.1).rotation.x = 1.2;                // tail
  return g;
}
