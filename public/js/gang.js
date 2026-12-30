// ══ GANG RULES: change these numbers to tune the rival gang ══
var GANG_RULES = {
  firstVisit: 120,   // seconds of play before the first visit
  cars: 2,
  price: 100,        // ransom in dollars
  answerTime: 10,    // seconds to pay or get away
  escapeDistance: 90,
  chaseTime: 25,     // seconds they attack before giving up
  hitDamage: 6,      // car or player health lost per hit
  hitGap: 2.5,       // seconds between hits
  hitsToRob: 3,      // hits before they take the money
  wreckReward: 150,
  cooldown: { paid: 240, escaped: 180, robbed: 300, gaveUp: 180, wrecked: 300 }
};
(function () {
  var R = GANG_RULES, wait = R.firstVisit, state = 'idle', cars = [], timer = 0, hits = 0, gap = 0, btn;
  var quiet = ['tail', 'warden', 'outbreak', 'lab', 'rally', 'titanFall', 'finale', 'getaway', 'walkIntro'];   // never interrupt these
  function note(t, c) { toast(t, 2500, c || '#ff8844'); }
  function leave(why, text) { state = 'leaving'; timer = 4; wait = R.cooldown[why]; note(text); }
  function remove() { cars.forEach(function (f) { var i = G.foes.indexOf(f); if (i >= 0) G.foes.splice(i, 1); if (f.mesh.parent) f.mesh.parent.remove(f.mesh); }); cars = []; state = 'idle'; }
  function pay() { if (state !== 'demand') return; if (G.money < R.price) { note('NOT ENOUGH CASH', '#ff4433'); return; } G.money -= R.price; leave('paid', 'RANSOM PAID. THE GANG LEAVES'); }
  function start() {
    var city = themeCityAt(G.car.x, G.car.z) || OW.MAIN, n = G.foes.length;
    for (var i = 0; i < R.cars; i++) ctSpawnGang(city);
    cars = G.foes.slice(n); if (!cars.length) { wait = 20; return; }
    cars.forEach(function (f) { f.dirg = true; f.gang = false; f.chase = false; });
    state = 'coming'; timer = 30; hits = 0;
  }
  // gang cars are steered only here, so no other code can ram, block or damage you with them
  function drive(dt) {
    var me = G.walk || G.car;
    cars.forEach(function (f, i) {
      if (f.dead) return;
      var dx = me.x - f.car.x, dz = me.z - f.car.z, d = Math.hypot(dx, dz) || 1, keep = state === 'attack' ? 4 : 9 + i * 3;
      var sp = state === 'leaving' ? -30 : state === 'demand' && d > 60 ? 14 : d > keep ? Math.min(34, (d - keep) * 2) : (d < keep - 1 ? -8 : 0);
      f.car.x += dx / d * sp * dt; f.car.z += dz / d * sp * dt; f.car.vx = f.car.vz = 0;
      f.car.a = Math.atan2(state === 'leaving' ? -dx : dx, state === 'leaving' ? -dz : dz);
      f.mesh.position.x = f.car.x; f.mesh.position.z = f.car.z; f.mesh.rotation.y = f.car.a;
      if (state === 'attack' && d < 5 && gap <= 0 && !(G.walk && G.place) && !(G.grace > 0)) {
        gap = R.hitGap; hits++; cameraShake(0.4, 0.2);
        if (G.walk) WK.hp = Math.max(10, WK.hp - R.hitDamage); else G.car.health = Math.max(10, G.car.health - R.hitDamage);
      }
    });
  }
  function step(dt) {
    if (!btn) { btn = document.createElement('button'); btn.textContent = 'PAY GANG $' + R.price + ' (Y)'; btn.style.cssText = 'position:fixed;left:50%;bottom:28%;transform:translateX(-50%);padding:10px 16px;z-index:9;display:none'; btn.onclick = pay; document.body.appendChild(btn); }
    btn.style.display = state === 'demand' ? 'block' : 'none';
    var m = curMission(), me = G.walk || G.car, busy = (m && quiet.indexOf(m.id) >= 0) || G.stars > 0 || G.place || (window.inSafeZone && inSafeZone(me.x, me.z));
    if (state === 'idle') { if (!busy) wait -= dt; if (wait <= 0) start(); return; }
    if (busy && state !== 'leaving') { wait = 60; remove(); return; }
    var alive = cars.filter(function (f) { return !f.dead; });
    if (!alive.length) { G.money += R.wreckReward; wait = R.cooldown.wrecked; note('GANG WRECKED +$' + R.wreckReward, '#88ff88'); remove(); return; }
    var near = Math.min.apply(null, alive.map(function (f) { return Math.hypot(f.car.x - me.x, f.car.z - me.z); }));
    timer -= dt; gap -= dt;
    if (state === 'coming') { if (near < 35) { state = 'demand'; timer = R.answerTime; comm('VIPER', 'Pay $' + R.price + ' or we attack. Press Y, or outrun us.', 5000); } else if (timer <= 0) { wait = 90; remove(); return; } }
    else if (state === 'demand') { if (near > R.escapeDistance) leave('escaped', 'YOU OUTRAN THE GANG'); else if (timer <= 0) { state = 'attack'; timer = R.chaseTime; note('THE GANG ATTACKS!', '#ff4433'); } }
    else if (state === 'attack') {
      if (near > R.escapeDistance) leave('escaped', 'YOU LOST THE GANG');
      else if (hits >= R.hitsToRob) { var take = Math.min(R.price, G.money); G.money -= take; leave('robbed', 'THE GANG TOOK $' + take + ' AND LEFT'); }
      else if (timer <= 0) leave('gaveUp', 'THE GANG GAVE UP');
    } else if (timer <= 0) { remove(); return; }
    drive(dt);
  }
  var foes1 = updateFoes;
  updateFoes = function (dt) {
    var mine = G.foes.filter(function (f) { return f.dirg; });
    mine.forEach(function (f) { G.foes.splice(G.foes.indexOf(f), 1); });
    foes1(dt);
    Array.prototype.push.apply(G.foes, mine);
  };
  var w3 = updateWalk; updateWalk = function (dt) { w3(dt); if (G.gm === 'story' && !G.over) step(dt); };
  window.addEventListener('keydown', function (e) { if (e.code === 'KeyY' && !G.paused) pay(); });

  // ══ services: their own plot and building inside a block, in every city ══
  var SPOT = { bank: [112, 112], garage: [-112, -112], pump: [112, -112], armory: [-112, 112], shop: [172, 112], safe: [-172, -112] };
  var PUNK = { armory: [-112, 112], shop: [-120, -118], safe: [112, -112] };
  var list2 = instList, placed = false, built = false, lots = [];
  instList = function () {
    var L = list2();
    if (!placed) { placed = true; for (var i = L.length - 1; i >= 0; i--) if (L[i].city === 'punk' && /^(bank|garage|pump)$/.test(L[i].kind)) L.splice(i, 1);   // Punk City already has these
      L.forEach(function (q) { var c = OW.ALL_CITIES.filter(function (k) { return k.id === q.city; })[0], s = q.city === 'punk' ? PUNK[q.kind] : SPOT[q.kind]; if (c && s) {
        if (c.id !== 'punk' && typeof cityLots === 'function') cityLots(c); if (c.lots && c.lots[q.kind]) { q.x = c.lots[q.kind][0]; q.z = c.lots[q.kind][1]; } else { q.x = c.cx + s[0]; q.z = c.cz + s[1]; } q.r = q.kind === 'pump' ? 20 : 11; lots.push(q); } }); }
    return L;
  };
  function inLot(x, z, pad) { return lots.some(function (q) { return Math.abs(x - q.x) < 14 + pad && z - q.z > -14 - pad && z - q.z < 16 + pad; }); }
  function buildLots() {
    built = true; instList();
    for (var i = W.cols.length - 1; i >= 0; i--) { var b = W.cols[i], x = (b.minx + b.maxx) / 2, z = (b.minz + b.maxz) / 2; if (inLot(x, z, 0) && b.maxx - b.minx < 40 && b.maxz - b.minz < 40) W.cols.splice(i, 1); }
    var m4 = new THREE.Matrix4(), p = new THREE.Vector3(), zero;
    W.root.traverse(function (o) {
      if (!o.isInstancedMesh) return;
      for (var i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); p.setFromMatrixPosition(m4); if (inLot(p.x, p.z, 2)) o.setMatrixAt(i, zero || (zero = new THREE.Matrix4().makeScale(0, 0, 0))); }
      o.instanceMatrix.needsUpdate = true;
    });
    W.root.children.forEach(function (o) { if (o.isMesh || o.isGroup) { var s = new THREE.Box3().setFromObject(o).getSize(p); if (s.x < 40 && s.z < 40 && inLot(o.position.x, o.position.z, 0)) o.visible = false; } });
    lots.forEach(function (q) {
      var g = new THREE.Group(); g.position.set(q.x, 0, q.z); W.root.add(g);
      addBox(g, 28, 0.1, 28, 0, 0.06, 0, lam(0x3a3a42));
      storefront(g, q);
      var sign = makeLabel(q.icon + ' ' + (q.kind === 'pump' ? 'PETROL' : q.kind === 'safe' ? 'SAFEHOUSE' : q.kind.toUpperCase()), q.css, 12, 3.8); sign.position.set(q.x, 14, q.z); W.root.add(sign);
      var wall = Core.box(q.x, q.z + 11, 10, 3.5, 'building'); W.cols.push(wall);
      // your models replace the plain building (one petrol station, not two)
      var model = q.kind === 'garage' ? ['garage', 16] : q.kind === 'pump' ? ['petrol-pump', 40] : q.kind === 'shop' && window.PRIVATE_TEST_MODELS ? ['snackshop', 18] : null;
      if (model && window.loadProp) { var plain = g.children.slice(1); loadProp(model[0], model[1], false, function (o) { plain.forEach(function (c) { c.visible = false; }); var w = W.cols.indexOf(wall); if (w >= 0) W.cols.splice(w, 1); var back = q.kind === 'pump' ? 4 : q.kind === 'garage' ? -9 : 9; o.position.set(0, 0.1, back); g.add(o); if (q.kind === 'garage') garageRoof(g, o, 0, back); }); }
    });
  }
  var w4 = updateWalk; updateWalk = function (dt) { if (!built) buildLots(); w4(dt); };
})();

// a real shop front on both street sides: glass, door, striped awning and roof details
function storefront(g, q) {
  var wall = lam({ bank: 0xb8a98a, armory: 0x5b6650, shop: 0x9c4f6e, safe: 0x6a5f86 }[q.kind] || 0x6d7288), dark = lam(0x20222a), glass = bas(0xffdf8a), trim = bas(q.col), white = lam(0xf0ece2);
  addBox(g, 20, 9, 7, 0, 4.5, 11, wall);
  addBox(g, 21, 0.7, 8, 0, 9.35, 11, dark); addBox(g, 6, 1.6, 4, -5, 10.5, 11, dark); addBox(g, 3, 1, 3, 5, 10.2, 11, white);
  [7.4, 14.6].forEach(function (z) {
    var out = z < 11 ? -1 : 1;
    addBox(g, 3, 4.6, 0.25, 0, 2.3, z, dark); addBox(g, 2.4, 4, 0.3, 0, 2.1, z, glass); addBox(g, 0.2, 4, 0.36, 0, 2.1, z, dark);
    [-6, 6].forEach(function (x) { addBox(g, 6.6, 3.8, 0.2, x, 2.5, z, dark); addBox(g, 6, 3.2, 0.26, x, 2.5, z, glass); addBox(g, 0.2, 3.2, 0.32, x, 2.5, z, dark); });
    for (var i = 0; i < 10; i++) addBox(g, 2, 0.35, 2, -9 + i * 2, 5.1, z + out * 0.9, i % 2 ? white : trim);
    addBox(g, 14, 2, 0.3, 0, 7.2, z, dark); addBox(g, 12.6, 0.35, 0.34, 0, 6.6, z, trim); addBox(g, 12.6, 0.35, 0.34, 0, 7.8, z, trim);
    [-9.4, 9.4].forEach(function (x) { addBox(g, 1.6, 1.2, 1.6, x, 0.6, z + out * 1.4, dark); addBox(g, 1.3, 1.6, 1.3, x, 1.9, z + out * 1.4, lam(0x3a8246)); });
  });
}
