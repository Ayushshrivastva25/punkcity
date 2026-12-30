// ══ RAVEN CITY: a misty gothic village (original art) ══
(function () {
  var done = false, city, B = {}, crows = [];
  var seed = 57; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  // pieces are collected by shape and colour, then each batch is drawn in one go
  function P(shape, col, x, y, z, sx, sy, sz, ry, rz, rx, glow) {
    var k = shape + col + (glow ? 'g' : '');
    (B[k] = B[k] || { shape: shape, col: col, glow: glow, m: [] }).m.push([x, y, z, sx, sy, sz, new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')]);
  }
  function box(col, x, y, z, sx, sy, sz, ry, rz, rx, glow) { P('box', col, x, y, z, sx, sy, sz, ry, rz, rx, glow); }
  function limb(col, a, b, th) { var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]); box(col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, th, th, l, Math.atan2(d[0], d[2]), 0, -Math.asin(d[1] / l)); }
  var BEAM = 0x2a1f1c, STONE = 0x5d5c66, SLATE = 0x2b2f42, GLASS = 0xffc56b, IRON = 0x14141a;
  // timber house: stone ground floor, two overhanging floors, gabled roof facing the street, bay window
  function slim(x, z, sx, sz) {
    var plaster = [0xc2b59a, 0xa9a08f, 0xb59f8a, 0x969690][Math.floor(rnd() * 4)], slate = [0x2b2f42, 0x3d3450, 0x4a2f33, 0x2f3b3a][Math.floor(rnd() * 4)];
    var alongX = rnd() < 0.5, dx = alongX ? sx : 0, dz = alongX ? 0 : sz, turn = alongX ? sx * Math.PI / 2 : (sz > 0 ? 0 : Math.PI);   // front faces +turn
    // a point given in the house's own frame (u across the front, v out towards the street)
    function at(u, v) { return [x + Math.cos(turn) * u + Math.sin(turn) * v, z - Math.sin(turn) * u + Math.cos(turn) * v]; }
    function part(shape, col, u, y, v, w, h, d, rz, glow) { var q = at(u, v); P(shape, col, q[0], y, q[1], w, h, d, turn, rz || 0, 0, glow); }
    function win(u, y, v, w, h, col) { part('box', BEAM, u, y, v, w + 0.35, h + 0.35, 0.16); part('box', col || GLASS, u, y, v + 0.07, w, h, 0.1, 0, true); part('box', BEAM, u, y, v + 0.13, 0.1, h, 0.08); part('box', BEAM, u, y + h * 0.15, v + 0.13, w, 0.1, 0.08); }
    function timbers(y0, h, half) {
      var v = half + 0.06;
      [-half + 0.2, -half / 3, half / 3, half - 0.2].forEach(function (u) { part('box', BEAM, u, y0 + h / 2, v, 0.28, h, 0.14); });
      part('box', BEAM, 0, y0, v, half * 2 + 0.3, 0.34, 0.3); part('box', BEAM, -half * 0.66, y0 + h / 2, v, 0.22, h * 1.2, 0.12, 0.8); part('box', BEAM, half * 0.66, y0 + h / 2, v, 0.22, h * 1.2, 0.12, -0.8);
    }
    part('box', STONE, 0, 2.2, 0, 9.6, 4.4, 9.6);
    win(-2.6, 2.1, 4.85, 2.6, 2.2, rnd() < 0.3 ? 0x7fe0a8 : GLASS); part('box', BEAM, 2.4, 1.75, 4.85, 2, 3.5, 0.18); part('box', 0x4a2e22, 2.4, 1.7, 4.93, 1.5, 3.1, 0.12);
    part('box', 0x6a2f45, -2.6, 3.8, 5.4, 3.4, 0.18, 1.3);
    var floors = rnd() < 0.45 ? 2 : 1, y = 4.4, half = 4.8;
    for (var f = 0; f < floors; f++) {
      half += 0.35; part('box', plaster, 0, y + 1.7, 0, half * 2, 3.4, half * 2); timbers(y, 3.4, half);
      for (var k = -1; k <= 1; k += 2) part('box', BEAM, k * (half - 0.5), y - 0.25, half - 0.2, 0.3, 0.55, 0.8);
      if (f === 0) { part('box', BEAM, -1.6, y + 1.7, half + 0.4, 2.9, 2.6, 0.9); win(-1.6, y + 1.7, half + 0.9, 2.2, 1.8); part('gable', slate, -1.6, y + 3.45, half + 0.45, 3.4, 0.9, 1.3); win(2.5, y + 1.7, half + 0.05, 1.3, 1.6); }
      else { win(-2.2, y + 1.7, half + 0.08, 1.4, 1.6); win(2.2, y + 1.7, half + 0.08, 1.4, 1.6); }
      y += 3.4;
    }
    part('box', BEAM, 0, y, 0, half * 2 + 0.3, 0.35, half * 2 + 0.3);
    var rh = 5 + rnd() * 2.6, run = half + 0.7, len = Math.hypot(run, rh), ang = Math.atan2(rh, run);
    part('gable', plaster, 0, y + rh / 2, 0, half * 2, rh, half * 2);
    [-1, 1].forEach(function (k) { part('box', slate, k * run / 2, y + rh / 2 + 0.15, 0, len, 0.38, half * 2 + 1.3, -k * ang); part('box', BEAM, k * run / 2, y + rh / 2 + 0.05, half + 0.62, len, 0.26, 0.18, -k * ang); });
    part('box', BEAM, 0, y + rh * 0.45, half + 0.05, 0.28, rh * 0.9, 0.14); part('box', BEAM, 0, y + rh * 0.35, half + 0.05, run * 1.1, 0.24, 0.14); win(0, y + rh * 0.36 + 0.9, half + 0.1, 1.1, 1.2);
    part('box', 0x6a4038, -half * 0.55, y + rh * 0.75, -2, 1.1, rh * 0.8, 1.1); part('box', IRON, -half * 0.55, y + rh * 1.17, -2, 1.4, 0.35, 1.4);
  }
  // cobbled ground for a block
  var cobbleTex;
  function cobbles(x, z) {
    if (!cobbleTex) {
      var cv = document.createElement('canvas'); cv.width = cv.height = 256; var g = cv.getContext && cv.getContext('2d'); if (!g) return;
      g.fillStyle = '#23222a'; g.fillRect(0, 0, 256, 256);
      for (var j = 0; j < 12; j++) for (var i = -1; i < 12; i++) { var s = 62 + Math.floor(rnd() * 46); g.fillStyle = 'rgb(' + s + ',' + (s - 2) + ',' + (s + 8) + ')'; g.beginPath(); g.ellipse(i * 22 + (j % 2) * 11 + 11, j * 21.3 + 11, 9.5, 8.8, 0, 0, 6.3); g.fill(); }
      cobbleTex = new THREE.CanvasTexture(cv); cobbleTex.wrapS = cobbleTex.wrapT = THREE.RepeatWrapping; cobbleTex.repeat.set(6, 6); cobbleTex.anisotropy = 4;
    }
    var m = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), new THREE.MeshLambertMaterial({ map: cobbleTex })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.44, z); W.root.add(m);
  }
  function manor(x, z) { box(0x2e3b2c, x, 0.46, z, 40, 0.1, 40); loadProp('manor', 34, false, function (o) { o.position.set(x, 0.5, z); W.root.add(o); }); railing(x - 20, z, 40, false); railing(x + 20, z, 40, false); }
  // your trees, tree house, rocks, poles and birds
  var trees = [], houses = [], poles = [], rocks = [];
  function items() {
    if (!THREE.GLTFLoader || !new THREE.GLTFLoader().load) return;
    new THREE.GLTFLoader().load('assets/items.glb', function (g) {
      var kit = {};
      g.scene.updateMatrixWorld(true);
      g.scene.children.forEach(function (n) {
        var box3 = new THREE.Box3().setFromObject(n), s = box3.getSize(new THREE.Vector3()), c = box3.getCenter(new THREE.Vector3()), inner = new THREE.Group();
        n.position.set(-c.x, -box3.min.y, -c.z); inner.add(n); kit[n.name] = { o: inner, s: s };
        n.traverse(function (m) { if (m.isMesh && m.material.transparent) { m.material.transparent = false; m.material.alphaTest = 0.4; m.material.side = THREE.DoubleSide; } });
      });
      function put(name, x, z, h, ry) { var k = kit[name]; if (!k) return; var o = k.o.clone(); o.scale.setScalar(h / (k.s.y || 1)); o.position.set(x, 0.4, z); o.rotation.y = ry || 0; W.root.add(o); return o; }
      trees.forEach(function (t, i) { put(['oak', 'tall', 'pine'][i % 3], t[0], t[1], 11 + (i % 4), i); });
      houses.forEach(function (t) { put('treehouse', t[0], t[1], 12, 0); });
      rocks.forEach(function (t, i) { put('rock', t[0], t[1], 1.8, i); });
      poles.forEach(function (t) { put('pole', t[0], t[1], 7.5, t[2]); });
      crows.forEach(function (b) { if (window.wearBird) wearBird(b); });
    });
  }
  function lamp(x, z) { var c = rnd() < 0.5 ? 0x9a6bff : 0x5ab8ff; box(IRON, x, 2.5, z, 0.25, 5, 0.25); box(IRON, x, 5.1, z, 0.9, 0.2, 0.9); box(c, x, 5.6, z, 0.6, 0.8, 0.6, 0.78, 0, 0, true); P('pyr', IRON, x, 6.3, z, 1, 0.6, 1); }
  function willow(x, z) { trees.push([x, z]); return;
    limb(0x2c221e, [x, 0, z], [x + 0.6, 6, z - 0.4], 0.9);
    for (var i = 0; i < 9; i++) {
      var a = i * 0.7 + rnd(), e = [x + Math.sin(a) * 3.6, 7 + rnd() * 1.5, z + Math.cos(a) * 3.6];
      limb(0x2c221e, [x + 0.6, 5.6, z - 0.4], e, 0.3);
      for (var k = 0; k < 3; k++) { var u = e[0] + rnd() * 2 - 1, w = e[2] + rnd() * 2 - 1, len = 2 + rnd() * 3; box(k ? 0x44604a : 0x7a55a8, u, e[1] - len / 2, w, 0.3, len, 0.3); }
    }
  }
  function gargoyle(x, y, z) { box(0x3a3a44, x, y + 0.5, z, 0.9, 1, 1.1); box(0x3a3a44, x, y + 1.25, z + 0.25, 0.6, 0.6, 0.6); [-1, 1].forEach(function (s) { box(0x3a3a44, x + s * 0.9, y + 1, z - 0.2, 1.3, 0.9, 0.12, 0, s * 0.6); }); }
  function railing(x, z, len, alongX) { for (var u = -len / 2; u <= len / 2; u += 1.1) box(IRON, x + (alongX ? u : 0), 1.3, z + (alongX ? 0 : u), 0.16, 2.6, 0.16); box(IRON, x, 2.2, z, alongX ? len : 0.14, 0.14, alongX ? 0.14 : len); }
  function graveyard(x, z) {
    box(0x2e3b2c, x, 0.4, z, 40, 0.15, 40);
    [-20, 20].forEach(function (e) { railing(x + e, z, 40, false); }); railing(x, z - 20, 40, true); [-12, 12].forEach(function (u) { railing(x + u, z + 20, 16, true); });
    [-3.6, 3.6].forEach(function (u) { box(STONE, x + u, 3, z + 20, 1.6, 6, 1.6); gargoyle(x + u, 6, z + 20); box(GLASS, x + u, 4, z + 21, 0.5, 0.8, 0.3, 0, 0, 0, true); });
    for (var i = 0; i < 26; i++) { var gx = x - 16 + (i % 6) * 6.2 + rnd(), gz = z - 2 + Math.floor(i / 6) * 4.4; if (Math.abs(gx - x) < 3) continue; box(0x77777e, gx, 1, gz, 1.2, 1.7, 0.35, 0, rnd() * 0.24 - 0.12); box(0x77777e, gx, 1.9, gz, 0.85, 0.4, 0.34); }
    // chapel with a spire
    box(STONE, x, 5, z - 12, 12, 10, 9); P('pyr', SLATE, x, 13, z - 12, 14, 6, 11); box(STONE, x, 12, z - 8, 3.4, 8, 3.4); P('cone', SLATE, x, 20, z - 8, 4.4, 9, 4.4);
    box(0xb070ff, x, 6.5, z - 7.4, 2.4, 3.4, 0.2, 0, 0, 0, true); P('pyr', 0xb070ff, x, 8.9, z - 7.4, 2.4, 1.4, 0.2, 0, 0, 0, true); box(IRON, x, 1.8, z - 7.4, 2.6, 3.6, 0.25);
  }
  function square(x, z) {   // a paved square with a gargoyle fountain
    box(0x4a4852, x, 0.4, z, 40, 0.15, 40);
    for (var i = -18; i <= 18; i += 3) for (var j = -18; j <= 18; j += 3) if ((i * 7 + j * 3) % 2 === 0) box(0x57545f, x + i, 0.49, z + j, 2.6, 0.06, 2.6);
    P('cyl', STONE, x, 1.1, z, 9, 1.4, 9); P('cyl', 0x5ee0c8, x, 1.85, z, 8, 0.15, 8, 0, 0, 0, true); P('cyl', STONE, x, 3, z, 1.4, 3, 1.4); P('cyl', STONE, x, 4.6, z, 4, 0.5, 4); gargoyle(x, 4.9, z);
    [[-13, -13], [13, -13], [-13, 13], [13, 13]].forEach(function (p, i) { if (i % 3) willow(x + p[0], z + p[1]); else lamp(x + p[0], z + p[1]); });
  }
  function build() {
    city = OW.ALL_CITIES.filter(function (c) { return c.id === 'iron'; })[0];
    if (!city || !cityLots(city)) return;
    var used = Object.keys(city.lots).map(function (k) { return city.lots[k].join(); });
    OW.cityBlocks(city).forEach(function (b, i) {
      if (used.indexOf(b.x + ',' + b.z) >= 0) return;
      var x = b.x, z = b.z;
      cobbles(x, z);
      if (i % 11 === 8) return manor(x, z);
      if (i % 11 === 5) { trees.push([x - 15, z - 14], [x + 15, z - 14]); rocks.push([x - 14, z + 12], [x + 15, z + 6]); return graveyard(x, z); }
      if (i % 11 === 2) { houses.push([x, z - 13]); trees.push([x - 10, z - 14]); return square(x, z); }
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { slim(x + s[0] * 7.8, z + s[1] * 7.8, s[0], s[1]); });
      [[-18, -8], [18, 8], [-8, 18], [8, -18]].forEach(function (p, j) { if ((i + j) % 2) lamp(x + p[0], z + p[1]); });
      trees.push([x + 19, z - 19], [x - 19, z + 19]);
      if (i % 2 === 0) poles.push([x - 20.5, z, Math.PI / 2], [x, z + 20.5, 0]);
    });
    // canal with a stone arch bridge and rowing boats, south of the village
    function dry(x, z) { for (var i = -90; i <= 90; i += 8) for (var j = -20; j <= 20; j += 8) { var f = OW.surfaceAt(x + i, z + j); if (f === 'road' || f === 'water') return false; } return true; }
    var spot = null;
    [[60, 285], [140, 290], [-140, 290], [0, 350], [150, 350], [-150, 350], [330, 60], [-330, 60], [330, -100], [-330, -100]].some(function (o) { if (dry(city.cx + o[0], city.cz + o[1])) { spot = o; return true; } return false; });
    if (spot) {
      var bx = city.cx + spot[0], wz = city.cz + spot[1];
      box(0x14283a, bx, 0.25, wz, 170, 0.15, 30, 0, 0, 0, true);
      [-16, 16].forEach(function (s) { box(STONE, bx, 0.9, wz + s, 170, 1.6, 2); for (var u = -75; u <= 75; u += 25) lamp(bx + u, wz + s); });
      for (var a = 0; a <= 12; a++) { var t = a / 12, y = 1 + Math.sin(t * Math.PI) * 7, zz = wz - 18 + t * 36; box(STONE, bx, y, zz, 8, 1.2, 3.6, 0, 0, Math.cos(t * Math.PI) * -0.55); [-3.9, 3.9].forEach(function (s) { box(IRON, bx + s, y + 1.6, zz, 0.2, 2, 0.2); box(IRON, bx + s, y + 2.6, zz, 0.2, 0.2, 3.4, 0, 0, Math.cos(t * Math.PI) * -0.55); }); }
      [[-45, -6], [-20, 8], [30, -8], [55, 5]].forEach(function (p) { box(0x4a3020, bx + p[0], 0.8, wz + p[1], 6, 0.8, 2.2, 0.2); box(0x1c120c, bx + p[0], 1.25, wz + p[1], 5, 0.15, 1.6, 0.2); });
    }
    items();
    // draw the batches
    var geo = { box: new THREE.BoxGeometry(1, 1, 1), pyr: new THREE.ConeGeometry(0.7071, 1, 4), cone: new THREE.ConeGeometry(0.5, 1, 8), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 14), gable: null };
    var tri = new THREE.Shape(); tri.moveTo(-0.5, -0.5); tri.lineTo(0.5, -0.5); tri.lineTo(0, 0.5); tri.lineTo(-0.5, -0.5);
    geo.gable = new THREE.ExtrudeGeometry(tri, { depth: 1, bevelEnabled: false }); geo.gable.translate(0, 0, -0.5);
    geo.pyr.rotateY(Math.PI / 4);
    Object.keys(B).forEach(function (k) {
      var t = B[k], mat = t.glow ? new THREE.MeshBasicMaterial({ color: t.col }) : new THREE.MeshLambertMaterial({ color: t.col });
      var inst = new THREE.InstancedMesh(geo[t.shape], mat, t.m.length), m = new THREE.Matrix4();
      t.m.forEach(function (p, i) { m.compose(new THREE.Vector3(p[0], p[1], p[2]), new THREE.Quaternion().setFromEuler(p[6]), new THREE.Vector3(p[3], p[4], p[5])); inst.setMatrixAt(i, m); });
      inst.frustumCulled = false; W.root.add(inst);
    });
    // a flock circling the square
    var wing = new THREE.MeshBasicMaterial({ color: 0x0a0a10 });
    for (var c = 0; c < 14; c++) { var bird = new THREE.Group(), l = new THREE.Mesh(geo.box, wing), r = new THREE.Mesh(geo.box, wing); l.scale.set(1.1, 0.08, 0.45); r.scale.set(1.1, 0.08, 0.45); l.position.x = -0.55; r.position.x = 0.55; bird.add(l, r); bird.userData = { a: c * 0.9, r: 30 + c * 6, y: 28 + rnd() * 16 }; W.root.add(bird); crows.push(bird); }
    var real = W.renderer.render.bind(W.renderer), sky = new THREE.Color(0x6b6f88);
    W.renderer.render = function (scene, cam) {   // grey-blue mist, only in Raven City
      var me = G.walk || G.car;
      if (scene !== W.scene || G.place || Math.hypot(me.x - city.cx, me.z - city.cz) > 330) return real(scene, cam);
      var bg = scene.background, f = scene.fog, keep = f && [f.color.getHex(), f.near, f.far, f.density];
      scene.background = sky; if (f) { f.color.copy(sky); if (f.far !== undefined) { f.near = 45; f.far = 330; } else f.density = 0.006; }
      real(scene, cam);
      scene.background = bg; if (f) { f.color.setHex(keep[0]); if (keep[2] !== undefined) { f.near = keep[1]; f.far = keep[2]; } else f.density = keep[3]; }
    };
  }
  var w = updateWalk;
  updateWalk = function (dt) {
    w(dt);
    var t = G.t || 0;
    crows.forEach(function (b, i) { var d = b.userData, a = d.a + t * 0.25; b.position.set(city.cx + Math.sin(a) * d.r, d.y, city.cz + Math.cos(a) * d.r); b.rotation.y = a + 1.57; b.children[0].rotation.z = Math.sin(t * 8 + i) * 0.5; b.children[1].rotation.z = -b.children[0].rotation.z; });
    if (done || !W.renderer) return; done = true;
    try { build(); } catch (e) { console.warn('raven city', e.message); }
  };
})();

// your bird from birdy2 is used for the game's ravens and attack crows, with flapping wings
(function () {
  var bird = null, waiting = [], asked = false, geos = [];
  function wear(o) {
    if (!bird) { waiting.push(o); return; }
    o.children.forEach(function (c) { c.visible = false; });
    if (o.isMesh) { o.material = o.material.clone(); o.material.visible = false; }
    var b = bird.clone(); b.visible = true; o.add(b);
  }
  window.wearBird = wear;
  function load() {
    if (asked || !THREE.GLTFLoader || !new THREE.GLTFLoader().load) return; asked = true;
    new THREE.GLTFLoader().load('assets/items.glb', function (g) {
      g.scene.updateMatrixWorld(true);
      var n = g.scene.children.filter(function (c) { return c.name === 'bird'; })[0]; if (!n) return;
      var mat = new THREE.MeshLambertMaterial({ color: 0x17121c, emissive: 0x3a0c18, side: THREE.DoubleSide }), all = new THREE.Box3(), parts = [];
      n.traverse(function (m) { if (!m.isMesh) return; var geo = m.geometry.clone(); geo.applyMatrix4(m.matrixWorld); geo.computeBoundingBox(); all.union(geo.boundingBox); parts.push(geo); });
      var s = all.getSize(new THREE.Vector3()), c = all.getCenter(new THREE.Vector3()), out = new THREE.Group(), wide = s.x >= s.z;
      parts.forEach(function (geo) {
        geo.translate(-c.x, -c.y, -c.z); geo.scale(3 / Math.max(s.x, s.z), 3 / Math.max(s.x, s.z), 3 / Math.max(s.x, s.z));
        geos.push({ geo: geo, base: Float32Array.from(geo.attributes.position.array), axis: wide ? 0 : 2 });
        out.add(new THREE.Mesh(geo, mat));
      });
      bird = out; waiting.splice(0).forEach(wear);
    });
  }
  var w = updateWalk;
  updateWalk = function (dt) {
    w(dt); load();
    var beat = Math.sin((G.t || 0) * 11);
    geos.forEach(function (g) {
      var p = g.geo.attributes.position, a = p.array;
      for (var i = 0; i < p.count; i++) { var reach = Math.abs(g.base[i * 3 + g.axis]) - 0.35; a[i * 3 + 1] = g.base[i * 3 + 1] + (reach > 0 ? reach * beat * 0.85 : 0); }
      p.needsUpdate = true;
    });
  };
  ['heistCrow', 'lmRaven'].forEach(function (name) {
    var make = window[name]; if (!make) return;
    window[name] = function () {
      load();
      var root = name === 'lmRaven' ? arguments[0] : W.root, n = root.children.length, r = make.apply(this, arguments);
      root.children.slice(n).forEach(wear);
      return r;
    };
  });
})();
