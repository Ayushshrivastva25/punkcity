// ═══════════════════════════════════════════════════════════
// CITY INSTITUTIONS — every outer city gets the same set of buildings Punk City has, each with a job:
//   BANK       deposit your cash (fines and losses only touch your wallet) and earn interest
//   GARAGE     full repair, nitro refill
//   ARMORY     ammo and armour plating (-45% damage for 4 minutes)
//   SAFEHOUSE  save the game, sleep until morning, heal
// Drive up, slow down, press E. Gas/Pay'n'Spray is the existing "SERVICE" stop.
// ═══════════════════════════════════════════════════════════
var INST_DEF = [
  { id: 'bank', name: 'BANK', icon: '💰', css: '#ffcc00', col: 0xffcc00, dx: 150, dz: -90 },
  { id: 'garage', name: 'GARAGE', icon: '🔧', css: '#00d8ff', col: 0x00d8ff, dx: -150, dz: 90 },
  { id: 'armory', name: 'ARMORY', icon: '🔫', css: '#ff6644', col: 0xff6644, dx: -150, dz: -90 },
  { id: 'safe', name: 'SAFEHOUSE', icon: '🛏', css: '#b8ff9a', col: 0x9aff9a, dx: 0, dz: 150 }
];
var _instList = null;
function instList() {
  if (_instList) return _instList; _instList = [];
  [{ id: 'punk', name: 'PUNK CITY', cx: 0, cz: 0 }].forEach(function (c) { [['armory', 90, -150], ['safe', -150, 90]].forEach(function (a) { var d = INST_DEF.filter(function (q) { return q.id === a[0]; })[0]; _instList.push({ id: d.id + '-punk', kind: d.id, name: c.name + ' ' + d.name, icon: d.icon, css: d.css, col: d.col, x: a[1], z: a[2], r: 9, city: 'punk' }); }); });
  OW.CITIES.forEach(function (c) { INST_DEF.forEach(function (d) { _instList.push({ id: d.id + '-' + c.id, kind: d.id, name: c.name + ' ' + d.name, icon: d.icon, css: d.css, col: d.col, x: c.cx + d.dx, z: c.cz + d.dz, r: 9, city: c.id }); }); });
  return _instList;
}
function instBuild(root, c) {                       // a glowing pad, a beam and a sign for each institution of this city
  instList().filter(function (q) { return q.city === c.id; }).forEach(function (q) {
    var y = OW.groundY(q.x, q.z) || 0;
    var pad = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 0.12, 24), new THREE.MeshBasicMaterial({ color: q.col, transparent: true, opacity: 0.4 })); pad.position.set(q.x, y + 0.14, q.z); root.add(pad);
    var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 26, 8, 1, true), new THREE.MeshBasicMaterial({ color: q.col, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); beam.position.set(q.x, y + 13, q.z); root.add(beam);
    var nm = q.icon + ' ' + q.name.replace(c.name + ' ', ''), k = Math.max(1, nm.length / 7), lb = makeLabel(nm, q.css, 17 * k, 5.3); lb.position.set(q.x, y + 9, q.z); root.add(lb);
  });
}
function instNear(car) { var L = instList(); for (var i = 0; i < L.length; i++) if (Math.hypot(car.x - L[i].x, car.z - L[i].z) < L[i].r) return L[i]; return null; }
function instInteract(q, kmh) {
  if (kmh > 25) return { text: 'SLOW DOWN: ' + q.name, act: null };
  var car = G.car, bal = G.bank || 0;
  if (q.kind === 'bank') {
    if (G.money >= 200) return { text: q.name + ': DEPOSIT $' + Math.floor(G.money - 100) + '  (BALANCE $' + bal + ')', act: function () { var d = Math.floor(G.money - 100); G.money -= d; G.bank = bal + d; playCoin(); triggerDrama('DEPOSITED', 'BALANCE $' + G.bank, 'SAFE FROM FINES. +2% EVERY MINUTE', '#ffcc00'); } };
    if (bal > 0) return { text: q.name + ': WITHDRAW $' + Math.min(bal, 1000) + '  (BALANCE $' + bal + ')', act: function () { var w = Math.min(G.bank, 1000); G.bank -= w; G.money += w; playCoin(); toast('WITHDREW $' + w, 1400, '#ffcc00'); } };
    return { text: q.name + ': NOTHING TO DEPOSIT YET', act: null };
  }
  if (q.kind === 'garage') {
    var hp = Math.ceil(100 - car.health), cost = hp * 2 + Math.ceil((100 - (car.nitro === undefined ? 100 : car.nitro)) * 0.3);
    if (cost <= 0) return { text: q.name + ': CAR IS IN PERFECT SHAPE', act: null };
    return { text: q.name + ': REPAIR + NITRO REFILL  $' + cost, act: function () { if (G.money < cost) { toast('Need $' + cost, 1600, '#ff4433'); return; } G.money -= cost; car.health = 100; if (car.nitro !== undefined) car.nitro = 100; if (G.nitro !== undefined) G.nitro = 100; playTone(300, 0.08, 'sine', 0.04); setTimeout(function () { playTone(550, 0.14, 'sine', 0.05); }, 150); triggerDrama('REPAIRED', 'FULL HEALTH', '-$' + cost, '#00d8ff'); } };
  }
  if (q.kind === 'armory') {
    if ((G.armorT || 0) <= 0 && G.money >= 350) return { text: q.name + ': ARMOUR PLATING $350 (-45% DAMAGE, 4 MIN)', act: function () { G.money -= 350; G.armorT = 240; playCoin(); triggerDrama('ARMOURED', 'DAMAGE -45% FOR 4 MINUTES', '-$350', '#ff6644'); } };
    return { text: q.name + ': BUY AMMO $' + AMMO_PRICE + ' (+' + AMMO_PACK + ')', act: function () { buyAmmo(); } };
  }
  if (q.kind === 'safe') return { text: q.name + ': SAVE GAME + SLEEP UNTIL MORNING', act: function () { G.tod = 7.5; car.health = Math.min(100, car.health + 30); if (typeof WK !== 'undefined') WK.hp = 100; setStars(0); if (typeof saveGame === 'function') saveGame(true); triggerDrama('SAFEHOUSE', 'GAME SAVED. A NEW DAY BEGINS', '', '#b8ff9a'); } };
  return { text: q.name, act: null };
}
var _bankT = 0;
function updateInstitutions(dt) {                    // bank interest, armour timer
  if ((G.armorT || 0) > 0) G.armorT -= dt;
  _bankT += dt; if (_bankT >= 60) { _bankT = 0; if (G.bank > 0) { var i = Math.min(300, Math.round(G.bank * 0.02)); G.bank += i; if (i > 0) toast('BANK INTEREST +$' + i, 1600, '#ffcc00'); } }
}

// ═══════════ CITY PEDESTRIANS (outer cities) — same rules as Punk City: slow roll nudges, a hit kills (+$40, +heat) ═══════════
var CPEDS = [], _cpRoot = null, _cpT = 0;
function cityPedSpawn(c) {
  var L = OW.cityLines(c), li = L[1 + Math.floor(Math.random() * (L.length - 2))], alongX = Math.random() < 0.5, side = Math.random() < 0.5 ? -1 : 1;
  var m = Math.random() < 0.5 ? buildMale() : buildFemale(), u = (Math.random() - 0.5) * c.ext * 1.8;
  var p = { mesh: m, city: c.id, c: alongX ? li.z : li.x, ax: alongX, u: u, dir: Math.random() < 0.5 ? 1 : -1, off: side * 9, spd: 1.6 + Math.random() * 1.6, ext: c.ext, cx: c.cx, cz: c.cz, dead: false, deadT: 0, x: 0, z: 0 };
  W.root.add(m); cityPedPlace(p); CPEDS.push(p); return p;
}
function cityPedPlace(p) {
  if (p.ax) { p.x = p.cx + p.u; p.z = p.c + p.off; } else { p.x = p.c + p.off; p.z = p.cz + p.u; }
  p.mesh.position.set(p.x, 0.35, p.z);
  if (!p.dead) p.mesh.rotation.y = p.ax ? (p.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (p.dir > 0 ? 0 : Math.PI);
}
function updateCityPeds(dt) {
  if (_cpRoot !== W.root) { _cpRoot = W.root; CPEDS = []; }
  var car = G.car, c = themeCityAt(car.x, car.z), sp = Math.hypot(car.vx, car.vz), i;
  if (c) { _cpT -= dt; if (_cpT <= 0) { _cpT = 0.4; if (CPEDS.filter(function (p) { return p.city === c.id && !p.dead; }).length < 22) cityPedSpawn(c); } }
  for (i = CPEDS.length - 1; i >= 0; i--) {
    var p = CPEDS[i];
    if (p.dead) { p.deadT += dt; if (p.deadT > 9) { W.root.remove(p.mesh); CPEDS.splice(i, 1); } continue; }
    var dx = p.x - car.x, dz = p.z - car.z, d2 = dx * dx + dz * dz;
    if (d2 > 360 * 360) { W.root.remove(p.mesh); CPEDS.splice(i, 1); continue; }
    p.u += p.dir * p.spd * dt; if (Math.abs(p.u) > p.ext) p.dir = -p.dir; cityPedPlace(p);
    if (G.mode !== 'car' || G.grace > 1.5 || d2 > 30) continue;
    var s = Math.sin(car.a), co = Math.cos(car.a), lf = dx * s + dz * co, ll = dx * co - dz * s;
    if (Math.abs(ll) < Core.CAR_HW + 0.5 && Math.abs(lf) < Core.CAR_HL + 0.5) {
      if (sp < 7) { p.u += p.dir * 0.06; continue; }
      p.dead = true; p.deadT = 0; p.mesh.rotation.x = Math.PI / 2; p.mesh.position.y = 0.25; p.mesh.position.x += car.vx * 0.05; p.mesh.position.z += car.vz * 0.05;
      G.kills = (G.kills || 0) + 1; G.score += 100; addHeat(1); playPedHit();
    }
  }
}
