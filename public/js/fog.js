// ══ FOG CITY: an abandoned town under a red storm (original art, no film or book characters) ══
(function () {
  var done = false, city, flash = 0, sky = null, fogCol = null;
  var seed = 91; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  var batches = {};   // every piece is a box, drawn in one go per colour
  function B(col, x, y, z, sx, sy, sz, ry, rz, rx, glow) {
    var k = col + (glow ? 'g' : ''), e = new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ');
    (batches[k] = batches[k] || { col: col, glow: glow, m: [] }).m.push([x, y, z, sx, sy, sz, e]);
  }
  // a stick from one point to another
  function limb(col, a, b, th) {
    var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(d[0], d[1], d[2]);
    B(col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, th, th, len, Math.atan2(d[0], d[2]), 0, -Math.asin(d[1] / len));
  }
  function deadTree(x, z) {
    var bark = 0x2a1a1c, h = 9 + rnd() * 6, top = [x + rnd() * 2 - 1, h, z + rnd() * 2 - 1];
    limb(bark, [x, 0, z], top, 1.2);
    for (var i = 0; i < 6; i++) {
      var a = rnd() * 6.3, from = [x + (top[0] - x) * (0.5 + i * 0.09), h * (0.5 + i * 0.09), z + (top[2] - z) * (0.5 + i * 0.09)];
      var mid = [from[0] + Math.sin(a) * 2.4, from[1] + 0.8 + rnd() * 1.6, from[2] + Math.cos(a) * 2.4];
      limb(bark, from, mid, 0.5); limb(bark, mid, [mid[0] + Math.sin(a + 0.7) * 1.8, mid[1] + rnd() * 2 - 0.4, mid[2] + Math.cos(a + 0.7) * 1.8], 0.26);
    }
    for (var r = 0; r < 4; r++) { var t = r * 1.6 + rnd(); limb(bark, [x, 0.9, z], [x + Math.sin(t) * 3, 0.45, z + Math.cos(t) * 3], 0.35); }
    if (rnd() < 0.35) B(0xff2a2a, x + 0.55, 1.6 + rnd() * 2, z, 0.5, 0.8, 0.5, 0.6, 0.4, 0, true);
  }
  function root(x, z, a) {   // a crooked root crawling over the ground
    var p = [x, 0.5, z];
    for (var i = 0; i < 6; i++) { a += rnd() * 1.4 - 0.7; var q = [p[0] + Math.sin(a) * 2.2, 0.42, p[2] + Math.cos(a) * 2.2]; limb(0x153a19, p, q, 0.34 - i * 0.04); leaf(q); p = q; }
  }
  function vine(x, z, nx, nz) {   // climbing a wall that faces (nx, nz)
    var p = [x, 0.4, z];
    for (var i = 0; i < 9; i++) { var s = rnd() * 2.6 - 1.3, q = [p[0] + nz * s, p[1] + 1.3 + rnd(), p[2] + nx * s]; limb(0x153a19, p, q, 0.3 - i * 0.025); p = q; if (rnd() < 0.08) B(0xff3030, q[0] + nx * 0.2, q[1], q[2] + nz * 0.2, 0.6, 0.6, 0.6, 0.7, 0.7, 0, true); }
  }
  function wreck(x, z, ry, police) {
    var body = police ? 0x1c1f26 : [0x6b3f26, 0x5a5048, 0x4a3a30][Math.floor(rnd() * 3)];
    B(body, x, 0.9, z, 2.3, 0.8, 5, ry); B(police ? 0xc9c9c4 : body, x, 1.7, z, 2.1, 0.8, 2.4, ry); B(0x0c0e12, x, 1.75, z, 2.15, 0.55, 2.1, ry);
    [[-1.1, 1.6], [1.1, 1.6], [-1.1, -1.6], [1.1, -1.6]].forEach(function (w) { B(0x08080a, x + Math.cos(ry) * w[0] + Math.sin(ry) * w[1], 0.55, z - Math.sin(ry) * w[0] + Math.cos(ry) * w[1], 0.4, 0.9, 0.9, ry); });
    if (police) { B(0xff2233, x - 0.4, 2.2, z, 0.6, 0.2, 0.3, ry, 0, 0, true); B(0x2255ff, x + 0.4, 2.2, z, 0.6, 0.2, 0.3, ry, 0, 0, true); }
    W.cols.push(Core.box(x, z, Math.abs(Math.sin(ry)) > 0.7 ? 2.4 : 1.2, Math.abs(Math.sin(ry)) > 0.7 ? 1.2 : 2.4, 'wreck'));
  }
  function ruin(x, z, sx, sz) {
    var front = rnd() < 0.5, turn = front ? sx * Math.PI / 2 : (sz > 0 ? 0 : Math.PI);
    var wall = [0x8d857a, 0x6f6a66, 0x7a5448, 0x8a7a68][Math.floor(rnd() * 4)], trim = 0x4a382c, roof = [0x2c2a30, 0x3a2b2a][Math.floor(rnd() * 2)];
    function at(u, v) { return [x + Math.cos(turn) * u + Math.sin(turn) * v, z - Math.sin(turn) * u + Math.cos(turn) * v]; }
    function p(col, u, y, v, w, h, d, rz, rx, ry) { var q = at(u, v); B(col, q[0], y, q[1], w, h, d, turn + (ry || 0), rz || 0, rx || 0); }
    var h = 7 + rnd() * 2;
    p(0x3a3030, 0, 0.7, 0, 10.6, 1, 10.6);
    for (var i = 0; i < 4; i++) {   // each wall is a row of boards with broken, uneven tops
      for (var k = -4; k <= 4; k += 2) {
        var th = h - (rnd() < 0.3 ? rnd() * 3.5 : 0), u = i < 2 ? k : (i === 2 ? -5 : 5), v = i < 2 ? (i ? -5 : 5) : k;
        p(wall, u, 1 + th / 2, v, i < 2 ? 2.02 : 0.3, th, i < 2 ? 0.3 : 2.02);
      }
    }
    for (var y = 2.6; y < h; y += 1.1) p(trim, 0, y, 5.18, 10.2, 0.08, 0.06);
    [[-2.8, 3], [2.8, 3], [-2.8, 6.2], [2.8, 6.2]].forEach(function (w) {   // empty windows, boards and hanging shutters
      p(0x0a080a, w[0], w[1], 5.2, 1.9, 2, 0.12); p(trim, w[0], w[1] + 1.1, 5.3, 2.3, 0.18, 0.16);
      if (rnd() < 0.6) p(0x6b4a32, w[0], w[1] + rnd() * 0.6 - 0.3, 5.34, 2.5, 0.28, 0.1, rnd() * 0.8 - 0.4);
      if (rnd() < 0.5) p(0x3f5048, w[0] + 1.3, w[1] - 0.2, 5.34, 0.6, 2, 0.1, 0.25 + rnd() * 0.3);
    });
    p(0x120d0c, 0, 2.3, 5.22, 1.8, 3, 0.14);
    [-4.6, -1.7, 1.7, 4.6].forEach(function (u) { if (rnd() < 0.85) p(0x9a9288, u, 2.2, 7.3, 0.22, 3.2, 0.22, rnd() * 0.16 - 0.08); });
    p(roof, -0.3, 3.95, 6.4, 10.4, 0.22, 2.6, rnd() * 0.1 - 0.05, 0.22); p(0x5a4a40, 0, 1.3, 6.5, 10.4, 0.25, 2.4);
    var rise = 3.6, run = 5.6, len = Math.hypot(run, rise), ang = Math.atan2(rise, run), broken = rnd() < 0.5 ? -1 : 1;
    [-1, 1].forEach(function (s) {
      if (s !== broken) p(roof, s * run / 2, h + 1 + rise / 2, 0, len, 0.25, 11, -s * ang);
      else { p(roof, s * run / 2, h + 1 + rise / 2, -3.2, len, 0.25, 4.6, -s * ang); for (var r = -0.4; r <= 4.6; r += 1.6) p(trim, s * run / 2, h + 0.8 + rise / 2, r, len, 0.2, 0.2, -s * ang); p(roof, s * 3.2, h - 0.6, 3.4, 3.4, 0.2, 3, s * 0.9, 0.4); }
    });
    for (var g = 0; g < 4; g++) p(wall, 0, h + 1.4 + g * 0.8, 5, 9 - g * 2.4, 0.8, 0.25);
    p(0x0a080a, 0, h + 2.2, 5.16, 1.4, 1.4, 0.1);
    p(0x6a4038, -3, h + 3.6, -2, 1.1, 3.4, 1.1, rnd() * 0.14 - 0.07);
  }
  // ── green vines: every piece is drawn unlit so the colour shows at night ──
  function leaf(p) { for (var i = 0; i < 2; i++) B(i ? 0x1d4a20 : 0x153a19, p[0] + rnd() * 0.9 - 0.45, p[1] + rnd() * 0.3, p[2] + rnd() * 0.9 - 0.45, 0.55, 0.09, 0.4, rnd() * 6, rnd() * 0.8 - 0.4, 0, true); }
  function stem(a, b, th) { var d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]); B(0x123316, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, th, th, l, Math.atan2(d[0], d[2]), 0, -Math.asin(d[1] / (l || 1)), true); }
  function climb(x, z, nx, nz, h) {   // up a wall that faces (nx, nz)
    var p = [x, 0.4, z];
    while (p[1] < h) { var s = rnd() * 1.8 - 0.9, q = [p[0] + Math.abs(nz) * s, p[1] + 0.8 + rnd() * 0.6, p[2] + Math.abs(nx) * s]; stem(p, q, 0.16); leaf(q); if (rnd() < 0.4) { var t = [q[0] + Math.abs(nz) * (s > 0 ? 1.2 : -1.2), q[1] + 0.3, q[2] + Math.abs(nx) * (s > 0 ? 1.2 : -1.2)]; stem(q, t, 0.09); leaf(t); } p = q; }
  }
  function creep(x, z, a, n) {   // along the ground, across pavements and roads
    var p = [x, 0.5, z];
    for (var i = 0; i < n; i++) { var w = a + rnd() * 1.1 - 0.55, q = [p[0] + Math.sin(w) * 2.4, 0.2 + rnd() * 0.12, p[2] + Math.cos(w) * 2.4]; stem(p, q, 0.28 - i * 0.012); leaf(q); p = q; }
  }
  function overgrow() {
    OW.cityBlocks(city).forEach(function (b) {
      [[0, 1], [0, -1], [1, 0], [-1, 0]].forEach(function (f) {
        var u = rnd() * 22 - 11;
        climb(b.x + f[0] * 13.2 + f[1] * u, b.z + f[1] * 13.2 + f[0] * u, f[0], f[1], 5 + rnd() * 4);
        if (rnd() < 0.7) creep(b.x + f[0] * 18 + f[1] * u, b.z + f[1] * 18 + f[0] * u, Math.atan2(f[0], f[1]), 9);
      });
    });
    Object.keys(city.lots).forEach(function (k) {   // shops, bank, garage, petrol station and the rest
      var x = city.lots[k][0], z = city.lots[k][1];
      if (k === 'garage') [-9.6, -6, 5.5, 9.6].forEach(function (u) { climb(x + u, z - (Math.abs(u) > 8 ? 4 : 13.5), 0, 1, 9); });
      else if (k === 'pump') [[-11, 4], [-4, 1], [5, 1], [12, 4], [-9, 12], [9, 12]].forEach(function (p) { climb(x + p[0], z + p[1], 0, 1, 7); });
      else if (k !== 'depot') [7.1, 14.9].forEach(function (d) { [-9.6, -8.4, 8.2, 9.7].forEach(function (u) { climb(x + u, z + d, 0, 1, 9.5); }); for (var u = -9; u < 9; u += 1.5) { var p = [x + u, 9.4 + rnd() * 0.4, z + d]; stem(p, [x + u + 1.5, 9.5, z + d], 0.14); leaf(p); if (rnd() < 0.3) { stem(p, [x + u, 8 - rnd(), z + d], 0.08); leaf([x + u, 8, z + d]); } } });
      creep(x - 22, z - 8, 1.57, 12); creep(x + 20, z + 2, -1.57, 10); creep(x - 6, z - 22, 0, 9);
    });
  }
  function build() {
    city = OW.ALL_CITIES.filter(function (c) { return c.id === 'port'; })[0];
    if (!city || !cityLots(city)) return;
    var used = Object.keys(city.lots).map(function (k) { return city.lots[k].join(); });
    OW.cityBlocks(city).forEach(function (b, i) {
      if (used.indexOf(b.x + ',' + b.z) >= 0) return;
      var x = b.x, z = b.z;
      [[-19, -11], [19, 9], [-9, 19], [11, -19]].forEach(function (p, j) { if ((i + j) % 2 === 0) deadTree(x + p[0], z + p[1]); });
      for (var r = 0; r < 3; r++) { var s = r % 2 ? 1 : -1; root(x + s * 17, z + rnd() * 30 - 15, s * 1.57); root(x + rnd() * 30 - 15, z + s * 17, s > 0 ? 0 : 3.14); }
      if (i % 2 === 0) { vine(x - 10 + rnd() * 6, z + 14.4, 0, 1); vine(x + 14.4, z + rnd() * 16 - 8, 1, 0); vine(x + rnd() * 16 - 8, z - 14.4, 0, -1); }
      if (i % 3 === 0) wreck(x + 24.5, z + rnd() * 16 - 8, rnd() * 0.3 - 0.15, i % 9 === 0);
      if (i % 4 === 1) wreck(x + rnd() * 16 - 8, z - 24.5, 1.57 + rnd() * 0.3, i % 8 === 1);
      // leaning power pole with sagging wires to the next one
      var px = x - 20.5, pz = z + 20.5, lean = rnd() * 0.12 - 0.06;
      B(0x5a4636, px, 6, pz, 0.45, 12, 0.45, 0, lean); B(0x5a4636, px, 11.4, pz, 3.6, 0.3, 0.3, 0, lean); B(0xffb45a, px + 1.4, 9.6, pz, 0.7, 0.3, 0.7, 0, 0, 0, true);
      [-1.5, 1.5].forEach(function (o) { limb(0x09090b, [px + o, 11.5, pz], [px + o, 9.6, pz - 22], 0.07); limb(0x09090b, [px + o, 9.6, pz - 22], [px + o, 11.5, pz - 44], 0.07); });
    });
    // ruined houses: broken walls, fallen roofs, exposed rafters and sagging porches
    OW.cityBlocks(city).forEach(function (b) {
      if (used.indexOf(b.x + ',' + b.z) >= 0) return;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) { ruin(b.x + p[0] * 7.6, b.z + p[1] * 7.6, p[0], p[1]); });
      for (var d = 0; d < 7; d++) B([0x4a3a36, 0x35292a, 0x5c4638][d % 3], b.x + 18 + rnd() * 3, 0.6 + rnd() * 0.3, b.z - 18 + rnd() * 5, 0.5 + rnd() * 1.4, 0.4 + rnd() * 0.6, 0.5 + rnd(), rnd() * 3, rnd() * 0.6);
    });
    overgrow();
    // a black river and a rusty iron bridge past the south edge of town
    var bz = city.cz + 285;
    if (OW.surfaceAt(city.cx, bz) !== 'road') {
      B(0x0c1a22, city.cx, 0.25, bz, 260, 0.15, 36, 0, 0, 0, true);
      [-9, 9].forEach(function (s) {
        B(0x6a3522, city.cx + 30, 9, bz + s, 70, 0.8, 0.8); B(0x6a3522, city.cx + 30, 3, bz + s, 90, 1, 1);
        for (var k = -35; k < 35; k += 10) { limb(0x7a3e26, [city.cx + 30 + k, 3, bz + s], [city.cx + 35 + k, 9, bz + s], 0.55); limb(0x7a3e26, [city.cx + 35 + k, 9, bz + s], [city.cx + 40 + k, 3, bz + s], 0.55); }
      });
    }
    // old brick water tower with a rusty tank
    var tx = city.cx, tz = city.cz - 232;
    [[-5, -5], [5, -5], [-5, 5], [5, 5]].forEach(function (p) { limb(0x33261f, [tx + p[0], 0, tz + p[1]], [tx + p[0] * 0.6, 28, tz + p[1] * 0.6], 0.8); });
    [9, 19].forEach(function (y) { B(0x33261f, tx, y, tz - 4.4, 10, 0.4, 0.4); B(0x33261f, tx, y, tz + 4.4, 10, 0.4, 0.4); });
    [0, 0.524, 1.047].forEach(function (a) { B(0x6a3b28, tx, 33, tz, 11, 10, 11, a); }); B(0x3a2620, tx, 39, tz, 8, 2.4, 8, 0.78);
    var unit = new THREE.BoxGeometry(1, 1, 1);
    Object.keys(batches).forEach(function (k) {
      var t = batches[k], mat = t.glow ? new THREE.MeshBasicMaterial({ color: t.col }) : new THREE.MeshLambertMaterial({ color: t.col });
      var inst = new THREE.InstancedMesh(unit, mat, t.m.length), m = new THREE.Matrix4();
      t.m.forEach(function (p, i) { m.compose(new THREE.Vector3(p[0], p[1], p[2]), new THREE.Quaternion().setFromEuler(p[6]), new THREE.Vector3(p[3], p[4], p[5])); inst.setMatrixAt(i, m); });
      inst.frustumCulled = false; W.root.add(inst);
    });
  }
  // red storm sky and thick air, only while you are in Fog City
  function weather() {
    var real = W.renderer.render.bind(W.renderer);
    W.renderer.render = function (scene, cam) {
      var me = G.walk || G.car;
      if (city && scene === W.scene && !G.place && Math.hypot(me.x - city.cx, me.z - city.cz) < 330) {
        flash = flash > 0 ? flash - 1 : (Math.random() < 0.004 ? 7 : 0);
        sky = sky || new THREE.Color(); sky.setHex(flash > 3 ? 0xc48090 : 0x7a3442);
        var bg = scene.background, f = scene.fog, keep = f && { c: f.color.getHex(), n: f.near, x: f.far, d: f.density };
        scene.background = sky; if (f) { f.color.copy(sky); if (f.far !== undefined) { f.near = 70; f.far = 420; } else f.density = 0.0065; }
        var hidden = []; scene.children.concat(W.root.children).forEach(function (o) { if (o.isMesh && o.visible && o.geometry.parameters && o.geometry.parameters.radius > 300) { o.visible = false; hidden.push(o); } });
        real(scene, cam);
        scene.background = bg; if (f) { f.color.setHex(keep.c); if (keep.x !== undefined) { f.near = keep.n; f.far = keep.x; } else f.density = keep.d; }
        hidden.forEach(function (o) { o.visible = true; });
      } else real(scene, cam);
    };
  }
  var embers;
  function decay() {
    var v = new THREE.Vector3();
    W.root.children.forEach(function (o) {
      if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.material || !o.material.map) return;
      o.geometry.computeBoundingSphere(); v.copy(o.geometry.boundingSphere.center).add(o.position);
      if (Math.hypot(v.x - city.cx, v.z - city.cz) > 300 || o.geometry.boundingSphere.radius > 420) return;
      o.material = o.material.clone(); o.material.color.setHex(0x9a6e66);
    });
    var pts = [];
    for (var i = 0; i < 260; i++) pts.push(rnd() * 90 - 45, rnd() * 24, rnd() * 90 - 45);
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    embers = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xff5a3a, size: 0.28 })); W.root.add(embers);
  }
  var w = updateWalk;
  updateWalk = function (dt) {
    w(dt);
    if (embers) { var me = G.walk || G.car, t = G.t || 0; embers.position.set(me.x, (t * 0.8) % 3, me.z); embers.visible = Math.hypot(me.x - city.cx, me.z - city.cz) < 330; }
    if (done || !W.renderer) return; done = true;
    try { build(); weather(); decay(); } catch (e) { console.warn('fog city', e.message); }
  };
})();
