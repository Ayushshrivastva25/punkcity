// ══ PUNK CITY: your models on their own blocks ══
// Set to false before publishing: trees.glb looks taken from a commercial game, snackshop.glb is non-commercial only.
var PRIVATE_TEST_MODELS = true;
(function () {
  var done = false;
  function put(name, size, x, z, turn, after) {
    loadProp(name, size, false, function (o) { o.position.set(x, 0.36, z); o.rotation.y = turn || 0; W.root.add(o); if (after) after(o); });
  }
  function hide(list) { list.forEach(function (c) { c.visible = false; }); }
  function clearCols(x, z, r) { W.cols = W.cols.filter(function (b) { return !(Math.abs((b.minx + b.maxx) / 2 - x) < r && Math.abs((b.minz + b.maxz) / 2 - z) < r && b.maxx - b.minx < 30); }); }
  function build() {
    if (PRIVATE_TEST_MODELS) {
      [[-180, -180], [180, -180]].forEach(function (b) { addBox(W.root, 42, 0.12, 42, b[0], 0.4, b[1], lam(0x2f5d34)); });
      plantTrees([{ x: -180, z: -180, r: 18, n: 14, h: 9, flat: 0.45 }, { x: 180, z: -180, r: 18, n: 14, h: 9, flat: 0.45 }]);
      put('snackshop', 16, -120, -124); W.cols.push(Core.box(-120, -124, 7, 6, 'building'));
    }
    // garage: smaller, and set back from where you stop the car
    clearCols(PLACES.garage.cx, PLACES.garage.cz, 20);
    put('garage', 14, PLACES.garage.cx, PLACES.garage.cz - 12, 0, function (o) { if (W.oldGarage) W.oldGarage.visible = false; garageRoof(W.root, o, PLACES.garage.cx, PLACES.garage.cz - 12); });
    // petrol station: one full-size station instead of the old canopy, kiosk and pumps
    clearCols(PLACES.gas.cx, PLACES.gas.cz, 20);
    put('petrol-pump', 44, PLACES.gas.cx, PLACES.gas.cz - 6, 0, function () { if (W.oldGas) W.oldGas.visible = false; W.pumps.forEach(function (p) { p.group.visible = false; p.alive = false; }); });
    // merchant depot and gem displays
    put('containers', 24, 180, 112); put('truck', 22, 180, 134, Math.PI / 2); put('mine_cart_gem', 6, 166, 134);
    put('diamond_holder_with_gems', 4, PLACES.bank.svc.x - 10, PLACES.bank.svc.z - 3);
  }
  var w6 = updateWalk;
  updateWalk = function (dt) { w6(dt); if (!done && window.loadProp && W.pumps) { done = true; build(); } if (W.oldGas && !W.oldGas.visible) W.pumps.forEach(function (p) { if (p.alive) { p.alive = false; p.group.visible = false; var i = W.cols.indexOf(p.col); if (i >= 0) W.cols.splice(i, 1); } }); };
})();

// ══ forests in the empty land, highway stations, garage roof, shop drinks and garage upgrades ══
// a roofed bay around a garage model: four posts, back wall and roof
window.garageRoof = function (parent, model, x, z) {
  var b = new THREE.Box3().setFromObject(model), s = b.getSize(new THREE.Vector3()), w = s.x + 3, d = s.z + 6, h = s.y + 1;
  [-1, 1].forEach(function (side) { var p = [side, z > 0 ? 1 : -1]; addBox(parent, 0.6, h, 0.6, x + p[0] * w / 2, h / 2, z + p[1] * d / 2, lam(0x8890a0)); });
  addBox(parent, w, h, 0.4, x, h / 2, z - (z > 0 ? -1 : 1) * d / 2, lam(0x3c4256));
  addBox(parent, w + 1, 0.6, d + 1, x, h + 0.3, z, lam(0x00a8cc));
};
(function () {
  var started = false;
  W.forests = [];
  var SIZE = 190;
  function clear(x, z) {   // checked every 10 m, so no road or water can slip through
    var h = SIZE / 2 + 8;
    for (var i = -h; i <= h; i += 10) for (var j = -h; j <= h; j += 10) { var s = OW.surfaceAt(x + i, z + j); if (s === 'road' || s === 'water') return false; }
    return !W.cols.some(function (b) { return b.maxx > x - h && b.minx < x + h && b.maxz > z - h && b.minz < z + h; });
  }
  W.findForests = function () {
    var C = OW.ALL_CITIES, out = [];
    C.forEach(function (p, i) {
      C.slice(i + 1).forEach(function (q) {
        var dx = (q.cx || 0) - (p.cx || 0), dz = (q.cz || 0) - (p.cz || 0), len = Math.hypot(dx, dz) || 1, made = 0;
        [0.5, 0.4, 0.6].forEach(function (t) {
          [130, -130, 260, -260, 390, -390].forEach(function (off) {
            var x = (p.cx || 0) + dx * t - dz / len * off, z = (p.cz || 0) + dz * t + dx / len * off;
            if (made < 2 && out.length < 12 && !out.some(function (f) { return Math.hypot(f.x - x, f.z - z) < SIZE + 20; }) && clear(x, z)) { out.push({ x: x, z: z }); made++; }
          });
        });
      });
    });
    return out;
  };
  function forests() {
    if (!PRIVATE_TEST_MODELS) return;
    W.forests = W.findForests();
    plantTrees(W.forests.map(function (f) { return { x: f.x, z: f.z, r: 92, n: 110, h: 14 }; }));
  }
  function stations() {
    loadProp('petrol-pump', 36, false, function (o) {
      OW.OUTPOSTS.forEach(function (op) {
        if (!op.group) return;
        op.group.children.forEach(function (c) { if (c.position.x > 8) c.visible = false; });
        var t = o.clone(); t.position.set(18, 0, -8); t.scale.setScalar(30 / 36); op.group.add(t);
        op.group.updateMatrixWorld(true);
        var at = op.group.localToWorld(new THREE.Vector3(18, 0, -8)), near = null, best = 60;
        OW.services().forEach(function (v) { var d = Math.hypot(v.x - op.x, v.z - op.z); if (d < best) { best = d; near = v; } });
        if (near) (W.stations = W.stations || []).push({ x: at.x, z: at.z, svc: near });
      });
    });
  }
  var inst1 = instInteract;
  instInteract = function (q, kmh) {
    if (kmh <= 25 && q.kind === 'shop') return { text: q.name + ': ENERGY DRINK $30', act: function () { if (G.money < 30) { toast('Need $30', 1500, '#ff4433'); return; } G.money -= 30; WK.hp = 100; G.car.nitro = 100; playCoin(); toast('ENERGY DRINK: HEALTH AND NITRO FULL', 2000, '#88ff88'); } };
    var r = inst1(q, kmh);
    return r;
  };
  var near0 = serviceNear;
  serviceNear = function (car) {
    var hit = (W.stations || []).filter(function (p) { return Math.hypot(car.x - p.x, car.z - p.z) < 24; })[0];
    return hit ? hit.svc : near0(car);
  };
  var w7 = updateWalk;
  updateWalk = function (dt) {
    w7(dt);
    if (!started && window.loadProp) { started = true; forests(); stations(); }
  };
})();

// ══ energy drinks in your bag, ammo at the armory, a truck you can buy, container yards ══
(function () {
  var bag, truck, yards = false;
  function drink() {
    if (!(G.upg.drinks > 0)) { toast('NO DRINKS. BUY SOME AT A SHOP', 1500, '#ffcc00'); return; }
    if (WK.hp >= 100 && G.car.health >= 100) { toast('HEALTH IS ALREADY FULL', 1500); return; }
    G.upg.drinks--; WK.hp = 100; G.car.health = Math.min(100, G.car.health + 40); playCoin(); toast('ENERGY DRINK: HEALTH RESTORED', 1800, '#88ff88');
  }
  function pay(cost) { if (G.money < cost) { toast('Need $' + cost, 1500, '#ff4433'); return false; } G.money -= cost; playCoin(); return true; }
  var inst2 = instInteract;
  instInteract = function (q, kmh) {
    if (kmh <= 25 && q.kind === 'shop') return { text: q.name + ': ENERGY DRINK FOR YOUR BAG $30', act: function () { if (pay(30)) G.upg.drinks = (G.upg.drinks || 0) + 1; } };
    if (kmh <= 25 && q.kind === 'armory') return { text: q.name + ': BUY AMMO $' + AMMO_PRICE + ' (+' + AMMO_PACK + ')', act: buyAmmo };
    var r = inst2(q, kmh);
    return r;
  };
  var place1 = placeAction;
  placeAction = function (k) { place1(k); if (k === 'tune') truckChoice(); };
  // buy the truck at the car upgrade shop, then switch between car and truck there
  var tbtn;
  function truckChoice() {
    if (!tbtn) { tbtn = document.createElement('button'); tbtn.style.cssText = 'position:fixed;left:50%;top:14%;transform:translateX(-50%);z-index:21;padding:10px 16px'; document.body.appendChild(tbtn); }
    tbtn.style.display = 'block'; tbtn.textContent = !G.upg.truck ? 'BUY TRUCK $800' : G.upg.driving ? 'SWITCH TO CAR' : 'DRIVE THE TRUCK';
    tbtn.onclick = function () { if (!G.upg.truck) { if (!pay(800)) return; G.upg.truck = true; G.upg.driving = true; } else G.upg.driving = !G.upg.driving; tbtn.style.display = 'none'; };
  }
  function wearTruck() {
    var m = G.carMesh; if (!truck || !m) return;
    var on = !!G.upg.driving;
    if (on === !!m.userData.truckOn) return;
    m.userData.truckOn = on;
    if (!m.userData.truckModel) { m.userData.truckModel = truck.clone(); m.add(m.userData.truckModel); m.userData.body = m.children.filter(function (c) { return c !== m.userData.truckModel && c.visible; }); }
    m.userData.body.forEach(function (c) { c.visible = !on; }); m.userData.truckModel.visible = on;
  }
  var w8 = updateWalk;
  updateWalk = function (dt) {
    w8(dt);
    if (tbtn && Math.abs(G.car.vf || 0) > 4) tbtn.style.display = 'none';
    if (!bag) { bag = document.createElement('button'); bag.style.cssText = 'position:fixed;right:12px;top:36%;z-index:8;padding:8px 12px'; bag.onclick = drink; document.body.appendChild(bag); window.addEventListener('keydown', function (e) { if (e.code === 'KeyH' && !e.repeat && !G.paused) drink(); }); }
    bag.style.display = G.upg.drinks > 0 ? 'block' : 'none'; var t = 'BAG: DRINK x' + (G.upg.drinks || 0) + ' (H)'; if (bag.textContent !== t) bag.textContent = t;
    if (!yards && window.loadProp) {
      yards = true;
      loadProp('truck', Core.CAR_HL * 3.8, false, function (o) { if (o.userData.longX) o.children[0].rotation.y = Math.PI / 2; truck = o; });
      loadProp('containers', 30, false, function (o) { OW.ALL_CITIES.forEach(function (c) { if (!c.lots || !c.lots.depot) return; var y = o.clone(); y.position.set(c.lots.depot[0], 0.36, c.lots.depot[1]); W.root.add(y); W.cols.push(Core.box(y.position.x, y.position.z, 14, 9, 'building')); }); });
    }
    wearTruck();
  };
})();

// ══ trees only: each one is planted on your own ground, so no model floor, cliffs or floating ══
function plantTrees(areas) {
  if (!THREE.GLTFLoader || !new THREE.GLTFLoader().load) return;
  new THREE.GLTFLoader().load('assets/trees.glb', function (g) {
    g.scene.updateMatrixWorld(true);
    var kinds = g.scene.children.map(function (t) { var parts = []; t.traverse(function (o) { if (o.isMesh) parts.push(o); }); return parts; });
    var seed = 7; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function open(x, z) { return [[0, 0], [8, 0], [-8, 0], [0, 8], [0, -8]].every(function (o) { var s = OW.surfaceAt(x + o[0], z + o[1]); return s !== 'road' && s !== 'water'; }); }
    areas.forEach(function (a) {
      var spots = kinds.map(function () { return []; });
      for (var i = 0, made = 0; i < a.n * 3 && made < a.n; i++) {
        var an = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * a.r, x = a.x + Math.sin(an) * d, z = a.z + Math.cos(an) * d;
        if (!a.flat && !open(x, z)) continue;
        var y = a.flat || OW.groundY(x, z) - 0.3, h = a.h * (0.8 + rnd() * 0.5);
        var m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.3), new THREE.Vector3(h, h, h));
        spots[made % kinds.length].push(m); made++;
      }
      kinds.forEach(function (parts, k) {
        parts.forEach(function (part) {
          if (!spots[k].length) return;
          var mat = part.material; mat.transparent = false; mat.alphaTest = 0.4; mat.side = THREE.DoubleSide; mat.depthWrite = true;
          var inst = new THREE.InstancedMesh(part.geometry, mat, spots[k].length);
          spots[k].forEach(function (m, i) { inst.setMatrixAt(i, new THREE.Matrix4().multiplyMatrices(m, part.matrixWorld)); });
          inst.frustumCulled = false; W.root.add(inst);
        });
      });
    });
  });
}
