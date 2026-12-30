// ══ TITAN CITY: medieval houses from "Modular Lowpoly Medieval Environment" by Satendra Saraswat (CC BY 4.0) ══
(function () {
  var done = false;
  var seed = 33; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function build() {
    var city = OW.ALL_CITIES.filter(function (c) { return c.id === 'sunset'; })[0];
    if (!city || !cityLots(city)) return;
    var used = Object.keys(city.lots).map(function (k) { return city.lots[k].join(); });
    // your textures: cobbled roads under the whole city, flagstones on every pavement block
    function lay(file, cx, cz, w, d, y, tile) {
      var tex = new THREE.TextureLoader().load('assets/' + file);
      tex.wrapS = tex.wrapT = THREE.MirroredRepeatWrapping; tex.repeat.set(w / tile, d / tile); tex.anisotropy = 8;
      var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: tex, color: file === 'titan_road.jpg' ? 0x6e6a66 : 0x9c8f78 }));
      m.rotation.x = -Math.PI / 2; m.position.set(cx, y, cz); W.root.add(m);
    }
    var all = OW.cityBlocks(city), xs = all.map(function (b) { return b.x; }), zs = all.map(function (b) { return b.z; });
    var x0 = Math.min.apply(null, xs) - 34, x1 = Math.max.apply(null, xs) + 34, z0 = Math.min.apply(null, zs) - 34, z1 = Math.max.apply(null, zs) + 34;
    lay('titan_road.jpg', (x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0.085, 7);
    all.forEach(function (b) { if (used.indexOf(b.x + ',' + b.z) < 0) lay('titan_walk.jpg', b.x, b.z, 44, 44, 0.44, 11); });
    new THREE.GLTFLoader().load('assets/titan_houses.glb', function (g) {
      g.scene.updateMatrixWorld(true);
      var houses = [], kit = {};
      g.scene.children.forEach(function (n) {
        var box = new THREE.Box3().setFromObject(n), s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), parts = [];
        var centre = new THREE.Matrix4().makeTranslation(-c.x, -box.min.y, -c.z);
        n.traverse(function (o) { if (o.isMesh) parts.push({ geo: o.geometry, mat: o.material, m: new THREE.Matrix4().multiplyMatrices(centre, o.matrixWorld), list: [] }); });
        kit[n.name] = { parts: parts, sx: s.x, sz: s.z, h: s.y };
        if (/^[RB]H/.test(n.name)) houses.push(n.name);
      });
      function place(name, x, z, scale, turn) {
        var k = kit[name]; if (!k) return;
        var at = new THREE.Matrix4().compose(new THREE.Vector3(x, 0.45, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(scale, scale, scale));
        k.parts.forEach(function (p) { p.list.push(new THREE.Matrix4().multiplyMatrices(at, p.m)); });
      }
      var n = 0, free = OW.cityBlocks(city).filter(function (b) { return used.indexOf(b.x + ',' + b.z) < 0; });
      var market = free.slice().sort(function (p, q) { return Math.hypot(p.x - city.cx, p.z - city.cz) - Math.hypot(q.x - city.cx, q.z - city.cz); })[0], yards = [];
      W.titanPlots = [];
      // the old square tower collision goes; every house gets its own
      W.cols = W.cols.filter(function (c) { return !(c.type === 'building' && free.some(function (b) { return Math.abs((c.minx + c.maxx) / 2 - b.x) < 1 && Math.abs((c.minz + c.maxz) / 2 - b.z) < 1; })); });
      function solid(x, z, hw, hd) { W.cols.push(Core.box(x, z, hw, hd, 'building')); W.titanPlots.push([x - hw, x + hw, z - hd, z + hd]); }
      // one row of houses along a side; (nx, nz) points to the street, the row runs from -half to +half
      function row(b, nx, nz, half) {
        var at = -half;
        for (var tries = 0; tries < 12 && at < half - 3; tries++) {
          var name = houses[n++ % houses.length], k = kit[name], longX = k.sx >= k.sz;
          var long = longX ? k.sx : k.sz, deep = longX ? k.sz : k.sx, sc = Math.min(2, 9 / deep, (half - at) / long);
          if (sc < 1.1) continue;
          var alongX = nz !== 0, turn = alongX === longX ? 0 : Math.PI / 2;
          if ((alongX && nz < 0) || (!alongX && nx < 0)) turn += Math.PI;
          var w = long * sc, d = deep * sc, mid = at + w / 2;
          var x = b.x + (alongX ? mid : nx * (21 - d / 2)), z = b.z + (alongX ? nz * (21 - d / 2) : mid);
          place(name, x, z, sc, turn); solid(x, z, (alongX ? w : d) / 2, (alongX ? d : w) / 2);
          at += w + 0.3;
        }
      }
      free.forEach(function (b) {
        if (b === market) {
          place('Tower', b.x, b.z - 12, 2.4, 0); solid(b.x, b.z - 12, kit.Tower.sx * 1.2, kit.Tower.sz * 1.2);
          [[-12, 6], [0, 10], [12, 6], [-12, -4], [12, -4]].forEach(function (p, i) {   // market stalls
            [-2.2, 2.2].forEach(function (u) { [-1.4, 1.4].forEach(function (v) { addBox(W.root, 0.25, 3, 0.25, b.x + p[0] + u, 1.9, b.z + p[1] + v, lam(0x5a3d28)); }); });
            for (var j = 0; j < 5; j++) addBox(W.root, 1, 0.2, 3.6, b.x + p[0] - 2 + j, 3.5, b.z + p[1], lam(j % 2 ? 0xe8dcc0 : [0xa83a32, 0x2f5f8a, 0x3f7a42][i % 3]));
            addBox(W.root, 4.4, 1.1, 2, b.x + p[0], 1, b.z + p[1], lam(0x7a5636)); solid(b.x + p[0], b.z + p[1], 2.4, 1.7);
          });
          return;
        }
        row(b, 0, -1, 21); row(b, 0, 1, 21);   // north and south fronts run corner to corner
        row(b, -1, 0, 11.5); row(b, 1, 0, 11.5);   // side rows fit between them
        yards.push({ x: b.x, z: b.z, y: 0.45, h: 7, style: 'cone' }, { x: b.x + 6, z: b.z + 4, y: 0.45, h: 5, style: 'cone' });
        place('Lamp2', b.x - 5, b.z - 4, 2.4, 0);
      });
      plantShapes(W.root, yards);
      Object.keys(kit).forEach(function (name) {
        kit[name].parts.forEach(function (p) {
          if (!p.list.length) return;
          var inst = new THREE.InstancedMesh(p.geo, p.mat, p.list.length);
          p.list.forEach(function (m, i) { inst.setMatrixAt(i, m); });
          inst.frustumCulled = false; W.root.add(inst);
        });
      });
    });
  }
  var w = updateWalk;
  updateWalk = function (dt) {
    w(dt);
    if (done || !THREE.GLTFLoader || !new THREE.GLTFLoader().load) return; done = true;
    try { build(); } catch (e) { console.warn('titan city', e.message); }
  };
})();
