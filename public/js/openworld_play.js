// ═══════════════════════════════════════════════════════════════
// OPEN-WORLD GAMEPLAY HELPERS
//  · foes      AI cars for missions (courier to tail, armoured truck / lieutenant to wreck)
//  · pickups   glowing cash bags / loot
//  · jumps     stunt-jump ramps over the gorge, river, quarries and canal
//  · services  fuel stops, Pay'n'Spray (clears the wanted level), tunnel bonus
// All additive: nothing here runs unless a mission or the world asks for it.
// ═══════════════════════════════════════════════════════════════
G.foes = []; G.pickups = []; G.jumps = {}; G.tunnels = {};

// ───────── foes ─────────
function spawnFoe(d) {
  var route = d.route, a = d.a !== undefined ? d.a : Math.atan2(route[1].x - route[0].x, route[1].z - route[0].z);
  var car = Core.makeCar(route[0].x, route[0].z, a);
  var mesh = buildCarMesh(d.look || { color: 0x8a8a92, accent: 0x222228, roof: 0x111116 });
  var lab = makeLabel(d.label || 'TARGET', d.css || '#ffcc00', 14, 4.4); lab.position.set(0, 7, 0); mesh.add(lab);
  W.root.add(mesh);
  var f = { id: d.id, car: car, mesh: mesh, label: lab, rt: { cps: route, idx: 1, finished: false, brain: {} }, top: d.top || 38, boost: 0, hp: d.hp || 0, maxHp: d.hp || 0, dead: false, hitCD: 0, smokeT: 0 };
  G.foes.push(f); return f;
}
function removeFoe(f) { var i = G.foes.indexOf(f); if (i < 0) return; W.root.remove(f.mesh); disposeCarMesh(f.mesh); G.foes.splice(i, 1); }
function clearActors() {
  while (G.foes.length) removeFoe(G.foes[0]);
  G.pickups.forEach(function (p) { W.root.remove(p.mesh); }); G.pickups = [];
}
function foeDist(f) { return Math.hypot(G.car.x - f.car.x, G.car.z - f.car.z); }
function updateFoes(dt) {
  for (var i = 0; i < G.foes.length; i++) {
    var f = G.foes[i], P = Core.defaultParams(); P.top = f.top + (f.boost > 0 ? 14 : 0); P.acc = 22; P.nitroTopMul = 1;
    f.boost = Math.max(0, f.boost - dt);
    if (f.chase && !f.dead && !(typeof PW !== 'undefined' && PW.ghostT > 0)) {                                                     // hunters re-plan towards the player
      f.age = (f.age || 0) + dt; f.rrT = (f.rrT || 0) - dt;
      if (f.rrT <= 0) { f.rrT = 1.2; var rp = OW.route(f.car.x, f.car.z, G.car.x, G.car.z, 6); rp.unshift({ x: f.car.x, z: f.car.z }); f.rt.cps = OW.densify(rp, 30); f.rt.idx = Math.min(1, f.rt.cps.length - 1); f.rt.finished = false; }
      if (f.age > 80 && foeDist(f) > 60) { removeFoe(f); i--; continue; }
    }
    var inp = (f.dead || f.hold) ? { throttle: 0, brake: 1, steer: 0, hand: false, nitro: false } : Core.driveRoute(f.car, f.rt, P.top, dt);
    Core.stepCar(f.car, inp, P, dt, W.cols, null);
    if (G.mode === 'car' && G.grace <= 0) {
      var rel = Core.collideCars(G.car, f.car, 1, 1.1);
      f.hitCD = Math.max(0, f.hitCD - dt);
      if (rel > 0 && f.hitCD <= 0) {
        f.hitCD = 0.3;
        var dmg = Core.crashDamage(rel, G.P.armor) * 0.8; if (dmg > 0) applyDamage(dmg, rel); else if (rel > 3) playBump(0.25);
        if (f.hp > 0 && !f.dead && rel > 3.5) {                                   // wreckable targets
          f.hp -= rel * 1.8; f.boost = 2; playBump(0.4);
          if (f.hp <= 0) { f.hp = 0; f.dead = true; f.mesh.userData.wreckedAt = G.t; if (f.onDeath) f.onDeath(f); toast(((f.label && f.name) || 'TARGET') + ' WRECKED!', 1600, '#ff8844'); }
        }
      }
    }
    if (f.dead || (f.hp > 0 && f.hp < f.maxHp * 0.4)) {
      f.smokeT -= dt; if (f.smokeT <= 0) { f.smokeT = 0.12; spawnSmoke(f.car.x, 1.6 + (OW.groundY(f.car.x, f.car.z) || 0), f.car.z); }
    }
    syncCarMesh(f.mesh, f.car, dt, W.dayF === undefined ? 0 : 1 - W.dayF);
  }
}

// ───────── pickups ─────────
function spawnPickup(x, z, val, color, label) {
  var m = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 1.8), new THREE.MeshBasicMaterial({ color: color || 0xffcc00 }));
  var y = (OW.groundY(x, z) || 0) + 1.8; m.position.set(x, y, z); W.root.add(m);
  var ring = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 60, 6, 1, true), new THREE.MeshBasicMaterial({ color: color || 0xffcc00, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
  ring.position.y = 30; m.add(ring);
  var p = { x: x, z: z, val: val || 100, mesh: m, taken: false, label: label || 'CASH' }; G.pickups.push(p); return p;
}
function updatePickups(dt) {
  for (var i = 0; i < G.pickups.length; i++) {
    var p = G.pickups[i]; if (p.taken) continue;
    p.mesh.rotation.y += dt * 2.4;
    if (p.mp) continue;                                   // multiplayer loot is collected on the server's say-so
    if (G.mode === 'car' && Math.hypot(G.car.x - p.x, G.car.z - p.z) < 5) {
      p.taken = true; W.root.remove(p.mesh); G.money += p.val; G.score += p.val; playCoin(); toast(p.label + '  +$' + p.val, 1200, '#ffcc00');
    }
  }
}

// ───────── stunt jumps ─────────
// Drive at a ramp (≥ 56 km/h, roughly along the arrow) and the car launches along a ballistic arc to the landing pad.
function updateJumps(dt) {
  var car = G.car, J = G.jump;
  if (J) {
    J.t += dt; var u = Math.min(1, J.t / J.T), arc = 4 * J.H * u * (1 - u), want = J.y0 + (J.y1 - J.y0) * u + arc, gy = OW.groundY(car.x, car.z);
    car.air = Math.max(0, want - gy); car.airPitch = (1 - 2 * u) * 0.35 * Math.min(1, J.len / 120);
    if (G.carMesh) G.carMesh.userData.gy = gy;
    if (u >= 1) {
      G.jump = null; car.air = 0; car.airPitch = 0;
      if (!G.jumps[J.id]) { G.jumps[J.id] = true; var n = Object.keys(G.jumps).length; triggerDrama('STUNT JUMP!', J.name + '  (' + n + '/' + OW.JUMPS.length + ')', '+$250', '#ffcc00'); G.money += 250; G.score += 250; playCoin(); if (n >= OW.JUMPS.length && !G.bonus.jumps6) bonusDone('jumps6'); }
      G.shake = 0.5; G.shakeT = 0.25; playBump(0.4);
    }
    return;
  }
  if (!gmLive()) return;
  var sp = Math.hypot(car.vx, car.vz); if (sp < OW.JUMP_MIN_SPEED) return;
  for (var i = 0; i < OW.JUMPS.length; i++) {
    var j = OW.JUMPS[i]; if (Math.hypot(car.x - j.x, car.z - j.z) > 9) continue;
    var hd = Math.abs(Core.angDiff(Math.atan2(car.vx, car.vz), j.a)); if (hd > 0.7) continue;
    G.jump = { id: j.id, name: j.name, t: 0, T: Math.max(0.9, j.len / sp), len: j.len, H: 5 + j.len * 0.09, y0: OW.groundY(j.x, j.z), y1: OW.groundY(j.lx, j.lz) + 0.6 };
    // keep the car on its way to the landing pad even if the player steers a little
    car.a = j.a; var s = Math.max(sp, OW.JUMP_MIN_SPEED + 4); car.vx = Math.sin(j.a) * s; car.vz = Math.cos(j.a) * s;
    G.jump.T = Math.max(0.9, j.len / s); toast('AIRBORNE!', 700, '#ffcc00'); break;
  }
}

// ───────── tunnels (bonus) ─────────
function updateTunnelBonus() {
  var car = G.car;
  OW.FEATURES.forEach(function (f) {
    if (f.kind !== 'tunnel' || G.tunnels[f.id]) return;
    var a = f.axis === 'x' ? car.x : car.z, p = f.axis === 'x' ? car.z : car.x;
    if (a > f.a0 + 40 && a < f.a1 - 40 && Math.abs(p - f.c) < OW.HW) {
      G.tunnels[f.id] = true;
      if (OW.FEATURES.filter(function (q) { return q.kind === 'tunnel'; }).every(function (q) { return G.tunnels[q.id]; }) && !G.bonus.tunnels) bonusDone('tunnels');
      else toast('TUNNEL RUN — ' + (f.name || f.id), 1600, '#ff7a30');
    }
  });
}

// ───────── services: fuel stops and Pay'n'Spray ─────────
function serviceNear(car) {
  var S = OW.services();
  for (var i = 0; i < S.length; i++) if (Math.hypot(car.x - S[i].x, car.z - S[i].z) < S[i].r + 2.5) return S[i];
  return null;
}
function serviceInteract(svc, kmh) {
  var car = G.car;
  if (kmh > 25) return { text: 'SLOW DOWN — ' + svc.name, act: null };
  if (svc.spray && G.stars > 0) return { text: "PAY'N'SPRAY — $200 (LOSE THE HEAT)", act: function () { sprayAction(svc); } };
  var need = 100 - car.fuel, hp = Math.ceil(100 - car.health);
  if (need < 3 && hp <= 0) return { text: svc.name + ' — TANK IS FULL', act: null };
  var cost = Math.ceil(need * 0.5) + (svc.spray ? hp * 2 : 0);
  return { text: (svc.spray ? 'FUEL + REPAIR' : 'REFUEL') + ' — $' + cost, act: function () { serviceAction(svc); } };
}
function serviceAction(svc) {
  var car = G.car, need = 100 - car.fuel, hp = svc.spray ? Math.ceil(100 - car.health) : 0, cost = Math.ceil(need * 0.5) + hp * 2;
  if (cost <= 0) return;
  if (G.money <= 0) { toast('No money!', 1600, '#ff4433'); return; }
  var f = Math.min(1, G.money / cost); G.money -= Math.floor(cost * f); car.fuel = Math.min(100, car.fuel + need * f); if (hp) car.health = Math.min(100, car.health + hp * f);
  playTone(500, 0.08, 'sine', 0.05); triggerDrama('SERVICED', 'FUEL ' + Math.round(car.fuel) + '%', '-$' + Math.floor(cost * f), '#00ffcc'); mEvent('refuel');
}
function sprayAction(svc) {
  if (G.money < 200) { toast("Pay'n'Spray costs $200", 1800, '#ff4433'); return; }
  G.money -= 200; removeCops(); setStars(0); G.flags.sprayed = true; stopSiren();
  triggerDrama("PAY'N'SPRAY", 'NEW PAINT — WANTED LEVEL CLEARED', '-$200', '#ff2fb8'); playCoin();
}

// ───────── per-step hook (called from the main loop sub-steps) ─────────
function updateOpenPlay(dt) {
  updateFoes(dt); updatePickups(dt); if (typeof updateInstitutions === 'function' && gmLive()) { updateInstitutions(dt); updateCityPeds(dt); if (G.gm === 'story' && typeof updateStyle === 'function') updateStyle(dt); } if (typeof updateCityThemes === 'function') updateCityThemes(dt); if (typeof updateStory === 'function') updateStory(dt);
  if (G.mode === 'car') { updateJumps(dt); G.tunT = (G.tunT || 0) - dt; if (G.tunT <= 0) { G.tunT = 0.5; updateTunnelBonus(); } }
}
