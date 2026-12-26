// ═══════════════════════════════════════════════════════════════
//  PUNK CITY v3.2 — inspired threats
//   Fog City   : shambling Walkers (zombie hordes)         + OUTBREAK mission
//   Titan City : a colossal Titan (stomps, hurls boulders) + TITANFALL mission
//   Stone City : the Night Warden (armoured vigilante)     + THE NIGHT WARDEN mission
//  Original designs, inspired by the cities' moods.
// ═══════════════════════════════════════════════════════════════
var ZOMBS = [], TITAN = null, T2 = { zT: 10, wT: 25, tT: 60 };
var _BX = null, _zm = null, _tm = null;
CAST.WARDEN = { av: '🦇', css: '#ffb020' };
CAST.SURVIVOR = { av: '🧑‍🔬', css: '#9be37a' };
function _box() { return _BX || (_BX = new THREE.BoxGeometry(1, 1, 1)); }
function _bx(g, w, h, d, x, y, z, m) { var q = new THREE.Mesh(_box(), m); q.scale.set(w, h, d); q.position.set(x, y, z); g.add(q); return q; }
function _L(c, e) { return new THREE.MeshLambertMaterial(e ? { color: c, emissive: e } : { color: c }); }
function _B(c) { return new THREE.MeshBasicMaterial({ color: c }); }

// ═══════════ WALKERS (Fog City) ═══════════
function zombieMesh(v) {
  if (!_zm) _zm = { skin: _L(0x7d9a68), skin2: _L(0x5f7a50), shirt: [_L(0x3b3f55), _L(0x6a3030), _L(0x2f4a3a), _L(0x55503a)], pants: _L(0x24242c), blood: _B(0x8a1020), eye: _B(0xff3a30), bone: _L(0xd8d0b8) };
  var Z = _zm, g = new THREE.Group(), sh = Z.shirt[v % 4], s = 1 + (v % 3) * 0.07, p, i, sd;
  _bx(g, 0.56, 0.8, 0.32, 0, 1.3, 0, sh);                                   // torso
  _bx(g, 0.5, 0.26, 0.34, 0, 0.92, 0, sh);                                  // torn hem
  _bx(g, 0.3, 0.34, 0.03, 0.08, 1.35, 0.17, Z.blood);                       // blood
  _bx(g, 0.4, 0.05, 0.03, -0.06, 1.55, 0.17, Z.bone); _bx(g, 0.34, 0.05, 0.03, -0.06, 1.45, 0.17, Z.bone);   // exposed ribs
  _bx(g, 0.4, 0.42, 0.4, 0, 1.92, 0.06, Z.skin);                            // head, hanging forward
  _bx(g, 0.34, 0.12, 0.3, 0, 1.68, 0.1, Z.skin2);                           // slack jaw
  _bx(g, 0.07, 0.07, 0.03, -0.1, 1.97, 0.27, Z.eye); _bx(g, 0.07, 0.07, 0.03, 0.1, 1.97, 0.27, Z.eye);
  _bx(g, 0.42, 0.1, 0.42, 0, 2.15, 0.04, _L(0x2a2420));                     // matted hair
  var legs = [], arms = [];
  for (i = 0; i < 2; i++) { sd = i ? 1 : -1; p = new THREE.Group(); p.position.set(sd * 0.16, 0.9, 0); g.add(p); _bx(p, 0.22, 0.9, 0.24, 0, -0.45, 0, Z.pants); legs.push(p); }
  for (i = 0; i < 2; i++) { sd = i ? 1 : -1; p = new THREE.Group(); p.position.set(sd * 0.38, 1.62, 0); p.rotation.x = -1.35 + (v % 2) * 0.25 * sd; g.add(p); _bx(p, 0.17, 0.74, 0.17, 0, -0.32, 0, Z.skin2); _bx(p, 0.2, 0.14, 0.2, 0, -0.72, 0, Z.skin); arms.push(p); }
  g.scale.set(s, s, s); g.userData.legs = legs; g.userData.arms = arms;
  return g;
}
function spawnZombie(x, z, keep) {
  var v = Math.floor(Math.random() * 12), mesh = zombieMesh(v); mesh.position.set(x, OW.groundY(x, z) || 0, z); W.root.add(mesh);
  var runner = Math.random() < 0.16;
  var zb = { x: x, z: z, a: Math.random() * 6.28, mesh: mesh, spd: runner ? 8.8 + Math.random() * 1.5 : 4.6 + Math.random() * 2.2, ph: Math.random() * 6, dead: false, claw: 0, keep: !!keep, runner: runner };
  ZOMBS.push(zb); return zb;
}
function spawnHorde(n, cx, cz, rmin, rmax, keep) {
  for (var i = 0; i < n; i++) {
    var a = Math.random() * 6.28, r = rmin + Math.random() * (rmax - rmin), px = cx + Math.sin(a) * r, pz = cz + Math.cos(a) * r;
    var rp = OW.nearestRoadPoint ? OW.nearestRoadPoint(px, pz) : null; if (rp && Math.hypot(rp.x - px, rp.z - pz) < 34) { px = rp.x + (Math.random() - 0.5) * 7; pz = rp.z + (Math.random() - 0.5) * 7; }
    if ((OW.inWater && OW.inWater(px, pz)) || Core.pointBlocked(px, pz, W.cols, 1.2)) continue;
    spawnZombie(px, pz, keep);
  }
}
function zombiesAlive() { return ZOMBS.filter(function (q) { return !q.dead; }).length; }
function clearZombies() { while (ZOMBS.length) { var q = ZOMBS.pop(); if (q.mesh && W.root) W.root.remove(q.mesh); } }
function updateZombies(dt) {
  var car = G.car, sp = Math.hypot(car.vx, car.vz);
  for (var i = ZOMBS.length - 1; i >= 0; i--) {
    var z = ZOMBS[i];
    if (z.dead) { z.dieT = (z.dieT || 0) + dt; z.mesh.rotation.x = Math.min(1.5, z.mesh.rotation.x + dt * 7); if (z.dieT > 2.2) { z.mesh.position.y -= dt * 1.2; } if (z.dieT > 3.4) { W.root.remove(z.mesh); ZOMBS.splice(i, 1); } continue; }
    var dx = car.x - z.x, dz = car.z - z.z, d = Math.hypot(dx, dz) || 1;
    if (d > 250 && !z.keep) { W.root.remove(z.mesh); ZOMBS.splice(i, 1); continue; }
    if (OW.inWater && OW.inWater(z.x, z.z)) { z.dead = true; z.dieT = 2; continue; }
    var want = Math.atan2(dx, dz); z.a += Core.clamp(Core.angDiff(z.a, want), -dt * 3.2, dt * 3.2);
    var spd = z.spd * (d < 12 ? 1.2 : 1), sx = Math.sin(z.a) * spd * dt, sz = Math.cos(z.a) * spd * dt;
    var mvx = !Core.pointBlocked(z.x + sx, z.z, W.cols, 0.6), mvz = !Core.pointBlocked(z.x, z.z + sz, W.cols, 0.6);
    if (mvx) z.x += sx; if (mvz) z.z += sz;
    z.stk = (mvx || mvz) ? 0 : (z.stk || 0) + dt; if (z.stk > 2.5) { W.root.remove(z.mesh); ZOMBS.splice(i, 1); continue; }          // wedged against a wall: drop it
    z.mesh.position.set(z.x, OW.groundY(z.x, z.z) || 0, z.z); z.mesh.rotation.y = z.a;
    z.ph += dt * spd * 1.5; var L = z.mesh.userData.legs, A = z.mesh.userData.arms;
    if (L) { L[0].rotation.x = Math.sin(z.ph) * 0.6; L[1].rotation.x = -Math.sin(z.ph) * 0.6; }
    if (A) { A[0].rotation.z = Math.sin(z.ph * 0.5) * 0.12; A[1].rotation.z = -Math.sin(z.ph * 0.5 + 1) * 0.12; }
    z.mesh.rotation.z = Math.sin(z.ph * 0.5) * 0.06;
    if (G.mode !== 'car' || G.jump) continue;
    if (d < 3.2) {
      if (sp > 3) {
        z.dead = true; z.dieT = 0; G.zKills = (G.zKills || 0) + 1; G.score += 15; G.money += 12;
        toast('WALKER DOWN  +$12', 500, '#9be37a'); playBump(0.3); for (var q = 0; q < 2; q++) spawnSmoke(z.x, 0.8 + Math.random(), z.z);
        car.vx *= 0.985; car.vz *= 0.985; continue;
      }
      z.x = car.x - dx / d * 3.2; z.z = car.z - dz / d * 3.2; z.mesh.position.x = z.x; z.mesh.position.z = z.z;   // solid: cannot overlap the car
      z.claw -= dt; if (z.claw <= 0) { z.claw = 0.9; applyDamage(3, 7); car.vx *= 0.96; car.vz *= 0.96; toast('WALKERS CLAWING! Keep moving', 600, '#9be37a'); }
    }
  }
}

// ═══════════ THE TITAN (Titan City) ═══════════
function titanMesh() {
  if (!_tm) _tm = { skin: _L(0xb98a5c), cloth: _L(0x8b8b98), gold: _L(0xffc84a, 0x3a2a00), dark: _L(0x4a3a2a), eye: _B(0xfff0a0), stud: _L(0xd8d8e0) };
  var T = _tm, g = new THREE.Group(), legs = [], arms = [], i, sd, p;
  for (i = 0; i < 2; i++) {
    sd = i ? 1 : -1; p = new THREE.Group(); p.position.set(sd * 4, 17, 0); g.add(p);
    _bx(p, 4.8, 17, 4.8, 0, -8.5, 0, T.skin); _bx(p, 5.2, 4.2, 5.2, 0, -13.2, 0, T.gold); _bx(p, 5.6, 2, 9.5, 0, -16.9, 1.8, T.dark); legs.push(p);
  }
  _bx(g, 12.5, 6, 7.4, 0, 17.6, 0, T.cloth); _bx(g, 3, 5, 0.6, 0, 16, 3.9, T.cloth);               // loincloth + flap
  _bx(g, 12.4, 1.3, 7.8, 0, 19.6, 0, T.gold);                                                       // belt
  _bx(g, 12, 13, 7.4, 0, 26, 0, T.skin);                                                            // torso
  _bx(g, 9.6, 5.6, 0.7, 0, 29, 3.9, T.gold); _bx(g, 1.2, 12, 0.5, 0, 26, 3.8, T.dark);             // breast plate, sternum line
  _bx(g, 5.4, 4.6, 5.6, -8.4, 31.6, 0, T.gold); _bx(g, 5.4, 4.6, 5.6, 8.4, 31.6, 0, T.gold);        // pauldrons
  for (i = 0; i < 2; i++) {
    sd = i ? 1 : -1; p = new THREE.Group(); p.position.set(sd * 8.6, 30, 0); p.rotation.x = i ? -0.2 : -0.9; g.add(p);
    _bx(p, 3.8, 14, 3.8, 0, -7, 0, T.skin); _bx(p, 4.2, 3.4, 4.2, 0, -12.6, 0, T.gold);
    if (i) { var club = new THREE.Group(); club.position.set(0, -15, 1); club.rotation.x = 1.0; p.add(club); _bx(club, 2.8, 24, 2.8, 0, 8, 0, T.dark); for (var k = 0; k < 6; k++) _bx(club, 3.4, 0.8, 3.4, 0, 2 + k * 3.4, 0, T.stud); }
    arms.push(p);
  }
  _bx(g, 3.2, 2.6, 3.2, 0, 33.2, 0, T.skin);                                                        // neck
  _bx(g, 6.6, 7.2, 6.6, 0, 37, 0.2, T.skin); _bx(g, 5, 3, 1.8, 0, 34.6, 3.3, T.dark);              // head + beard
  _bx(g, 7.4, 1.1, 7.4, 0, 40.2, 0.2, T.gold); _bx(g, 1.2, 2.4, 1.2, 0, 41.8, 0.2, T.gold);         // laurel crown
  _bx(g, 1.6, 0.9, 0.4, -1.7, 37.6, 3.6, T.eye); _bx(g, 1.6, 0.9, 0.4, 1.7, 37.6, 3.6, T.eye);      // glowing eyes
  g.userData.legs = legs; g.userData.arms = arms;
  return g;
}
function spawnTitan(o) {
  o = o || {}; if (TITAN) return TITAN;
  var car = G.car, a = (o.ang !== undefined ? o.ang : Math.random() * 6.28), d = o.dist || 230;
  var x = car.x + Math.sin(a) * d, z = car.z + Math.cos(a) * d;
  var root = new THREE.Group(), inner = titanMesh(); root.add(inner); root.position.set(x, Math.max(0, OW.groundY(x, z) || 0), z); W.root.add(root);
  TITAN = { x: x, z: z, a: a + Math.PI, root: root, inner: inner, hp: o.hp || 6, maxHp: o.hp || 6, state: 'walk', ph: 0, stompCD: 3, throwCD: 4, wt: 0, ft: 0, hitCD: 0, life: o.life || 0, age: 0, mission: !!o.mission, reward: o.reward || 1500, down: false, throwAnim: 0 };
  triggerDrama('THE TITAN RISES', 'TITAN CITY', 'RAM ITS ANKLES', '#ffd060'); cameraShake(0.7, 1.2); ctFlash(0.35, '#ffcc66');
  comm('ORACLE', 'A Titan walks! Its ankles are mortal. Ram them, mortal. Six blows will topple it.', 4200);
  return TITAN;
}
function titanFeet() {
  var t = TITAN; if (!t) return [];
  var rx = Math.cos(t.a), rz = -Math.sin(t.a); return [{ x: t.x + rx * 4, z: t.z + rz * 4 }, { x: t.x - rx * 4, z: t.z - rz * 4 }];
}
function clearTitan() { if (TITAN) { W.root.remove(TITAN.root); TITAN = null; } }
function updateTitan(dt) {
  var t = TITAN; if (!t) return;
  var car = G.car, sp = Math.hypot(car.vx, car.vz), dx = car.x - t.x, dz = car.z - t.z, d = Math.hypot(dx, dz) || 1, L = t.inner.userData.legs, A = t.inner.userData.arms;
  t.age += dt; t.hitCD -= dt;
  if (t.state === 'fall') {
    t.ft += dt; t.inner.rotation.x = Math.min(1.5, t.ft * t.ft * 0.9);
    if (!t.landed && t.inner.rotation.x >= 1.49) { t.landed = true; cameraShake(1, 1.6); ctFlash(0.4, '#ffcc66'); for (var q = 0; q < 14; q++) spawnSmoke(t.x + (Math.random() - 0.5) * 30, 2 + Math.random() * 4, t.z + (Math.random() - 0.5) * 30); playBump(0.9);
      if (!t.paid) { t.paid = true; G.money += t.reward; G.score += t.reward; G.titanKills = (G.titanKills || 0) + 1; t.down = true; toast('TITAN TOPPLED!  +$' + t.reward, 3000, '#ffd060'); } }
    if (t.ft > 7) { t.root.position.y -= dt * 9; if (t.root.position.y < -50) clearTitan(); }
    return;
  }
  if (t.life && t.age > t.life) { t.root.position.y -= dt * 6; if (t.root.position.y < -50) clearTitan(); return; }     // ambient titan wades back into the sea
  var ang = Math.atan2(dx, dz); t.a += Core.clamp(Core.angDiff(t.a, ang), -dt * 0.7, dt * 0.7);
  var rage = 1 + (t.maxHp - t.hp) * 0.14, wind = t.state === 'wind' || t.state === 'throw';
  if (!wind) { var spd = 9.5 * rage; t.x += Math.sin(t.a) * spd * dt; t.z += Math.cos(t.a) * spd * dt; t.ph += dt * spd * 0.2; }
  t.root.position.set(t.x, Math.max(0, OW.groundY(t.x, t.z) || 0), t.z); t.root.rotation.y = t.a;
  if (!wind) { L[0].rotation.x = Math.sin(t.ph) * 0.55; L[1].rotation.x = -Math.sin(t.ph) * 0.55; A[0].rotation.x = -0.9 + Math.sin(t.ph) * 0.1; }
  if (t.hitCD > 0) t.inner.rotation.z = Math.sin(t.age * 40) * 0.03 * t.hitCD; else t.inner.rotation.z = 0;
  t.stompCD -= dt * rage; t.throwCD -= dt * rage;
  if (t.state === 'walk') {
    if (d < 75 && t.stompCD <= 0) {
      t.state = 'wind'; t.wt = 1.2; t.stompCD = 5.5; var side = Math.random() < 0.5 ? 0 : 1; t.side = side;
      toast('TITAN STOMP! Get out of the ring!', 1600, '#ffd060');
      ctMake('quake', car.x + car.vx * 0.9, car.z + car.vz * 0.9, { r: 24, delay: 1.5, life: 0.6, dmg: 38, color: 0xffd060 });
    } else if (d > 70 && d < 220 && t.throwCD <= 0) {
      t.state = 'throw'; t.wt = 0.9; t.throwCD = 6.5; toast('BOULDER INCOMING!', 1400, '#ff7a1a');
      ctMake('fire', car.x + car.vx * 1.3, car.z + car.vz * 1.3, { r: 13, delay: 1.7, life: 0.6, dmg: 30, color: 0xff7a1a, after: { life: 5, dps: 12, color: 0xff4400 } });
    }
  } else if (t.state === 'wind') {
    t.wt -= dt; L[t.side || 0].rotation.x = -1.0; if (t.wt <= 0) { t.state = 'walk'; cameraShake(0.8, 0.8); for (var s2 = 0; s2 < 5; s2++) spawnSmoke(t.x + Math.sin(t.a) * 6 + (Math.random() - 0.5) * 10, 1, t.z + Math.cos(t.a) * 6 + (Math.random() - 0.5) * 10); }
  } else if (t.state === 'throw') {
    t.wt -= dt; A[1].rotation.x = -2.6 + (0.9 - t.wt) * 3; if (t.wt <= 0) t.state = 'walk';
  }
  if (G.mode !== 'car' || G.jump) return;
  var feet = titanFeet();
  for (var f = 0; f < 2; f++) {
    var fd = Math.hypot(car.x - feet[f].x, car.z - feet[f].z);
    if (fd < 8.5 && sp > 12 && t.hitCD <= 0) {
      t.hitCD = 1.1; t.hp--; applyDamage(6, 12); car.vx *= 0.45; car.vz *= 0.45; cameraShake(0.7, 0.6); ctFlash(0.25, '#ffffff'); playBump(0.8);
      toast(t.hp > 0 ? 'ANKLE HIT!  ' + (t.maxHp - t.hp) + ' / ' + t.maxHp : 'THE TITAN FALLS!', 1400, '#ffd060');
      if (t.hp <= 0) { t.state = 'fall'; t.ft = 0; }
    } else if (fd < 5.5 && sp <= 12) { car.vx += (car.x - feet[f].x) * dt * 3; car.vz += (car.z - feet[f].z) * dt * 3; }       // too slow: you just bounce off the ankle
  }
}

// ═══════════ THE NIGHT WARDEN (Stone City) ═══════════
function wardenDress(f) {                                                  // matte-black armour, amber visor light, rear fins
  var m = f.mesh, bk = _L(0x07070b), am = _B(0xffb020);
  _bx(m, 2.4, 0.08, 0.3, 0, 1.62, 3.3, am); _bx(m, 0.1, 0.5, 2.2, -1.1, 1.9, -3.6, bk); _bx(m, 0.1, 0.5, 2.2, 1.1, 1.9, -3.6, bk);
  _bx(m, 0.5, 0.35, 0.05, 0, 1.45, 4.2, am);
}
function wardenAlive() { return G.foes.some(function (f) { return f.warden && !f.dead; }); }
function spawnWarden(city, mission) {
  var f = ctSpawnGang(city, 'warden'); if (!f) return null;
  f.warden = true; f.empT = 4; f.msn = !!mission; wardenDress(f);
  toast('THE NIGHT WARDEN IS HUNTING YOU', 2600, '#ffb020'); ctFlash(0.25, '#ffb020');
  return f;
}
function updateWardenEMP(dt) {
  for (var i = 0; i < G.foes.length; i++) {
    var f = G.foes[i]; if (!f.warden || f.dead) continue;
    var d = foeDist(f); f.empT -= dt;
    if (f.empT <= 0 && d < 34 && G.mode === 'car') {
      f.empT = 7.5; G.car.nitro = 0; if (G.prank) G.prank.slow = Math.max(G.prank.slow || 0, 2.2);
      ctFlash(0.55, '#ffb020'); cameraShake(0.5, 0.5); toast('EMP PULSE! Nitro dead, engine stuttering', 2000, '#ffb020');
    }
  }
}

// ═══════════ per-frame + hooks ═══════════
function clearThreats2() { clearZombies(); clearTitan(); G.foes.forEach(function (f) { if (f.warden) f.dead = true; }); }
function updateThreats2(dt) {
  updateZombies(dt); updateTitan(dt); updateWardenEMP(dt);
  if (G.mode !== 'car' || G.over) return;
  var c = themeCityAt(G.car.x, G.car.z); if (!c) return;
  var id = c.theme.threat.id, hf = (1 + (CT.heat || 0) * 1.3) * (G.surge || 1);
  if (id === 'rift') {                                                                           // Fog City: walkers
    T2.zT -= dt * hf;
    if (T2.zT <= 0) { T2.zT = 20 + Math.random() * 14; if (zombiesAlive() < 10) { spawnHorde(5 + (CT.heat > 0.5 ? 3 : 0), G.car.x, G.car.z, 90, 140); toast('THE DEAD WALK. A horde is shambling in!', 2400, '#9be37a'); } }
  }
  if (id === 'wrath' && !TITAN) { T2.tT -= dt * hf; if (T2.tT <= 0) { T2.tT = 100 + Math.random() * 40; spawnTitan({ life: 70, reward: 700, ang: Math.random() * 6.28 }); } }
  if (id === 'gang') {                                                                           // Stone City: the Warden punishes the wanted
    T2.wT -= dt * (G.surge || 1);
    if (T2.wT <= 0 && G.stars >= 3 && !wardenAlive()) { T2.wT = 80; spawnWarden(c, false); comm('WARDEN', 'Three stars is a loud night. I can hear you from the rooftops. Pull over.', 3600); }
  }
}

// ═══════════ missions ═══════════
function makeThreatMissions() {
  var P = owCity('port'), C = owCity('chrome'), S = owCity('sunset');
  var warden = { id: 'warden', title: 'THE NIGHT WARDEN', reward: 1300, ch: 2,
    brief: 'The Kingpin is down but his crews still prowl Stone City. A masked vigilante called the Night Warden hunts them. Prove yourself: wreck three gang cars. Then see what the Warden thinks of you.',
    start: function (st) { st.phase = 0; st.kills = 0; st.gt = 0; st.z = { x: C.cx, z: C.cz }; G.surge = 1; },
    target: function (st) {
      if (st.phase === 0) { var dd = dist2car(st.z); return dd > 150 ? { x: st.z.x, z: st.z.z, r: 150, label: 'STONE CITY', color: 0xffb020 } : null; }
      var best = null, bd = 1e9; G.foes.forEach(function (f) { if (f.dead || !(f.msn || f.warden)) return; var d = foeDist(f); if (d < bd) { bd = d; best = f; } });
      return best ? { x: best.car.x, z: best.car.z, r: 10, label: best.warden ? 'WARDEN' : 'GANG', color: best.warden ? 0xffb020 : 0xff8844 } : null;
    },
    sub: function (st) { return st.phase === 0 ? 'Head into Stone City' : st.phase === 1 ? 'Gang cars wrecked: ' + st.kills + ' / 3' : 'Disable the Night Warden. Beware his EMP pulse.'; },
    hint: function (st) { return st && st.phase === 2 ? 'His armour is thick. Ram him from the side again and again, and keep your distance when the amber ring flashes.' : 'Gang cars are marked on your radar. Ram them above 40 km/h.'; },
    update: function (st, dt) {
      if (st.phase === 0) { if (dist2car(st.z) <= 150) { st.phase = 1; comm('WARDEN', 'You drive like someone who does not know what city this is. Show me what you can do to the Kingpin\'s crews.', 4200); } return false; }
      if (st.phase === 1) {
        st.gt -= dt; var alive = G.foes.filter(function (f) { return f.msn && !f.dead; }).length;
        if (st.kills + alive < 3 && st.gt <= 0) {
          st.gt = 3; var f = ctSpawnGang(C, 'gang');
          if (f) { f.msn = true; var od = f.onDeath; f.onDeath = function (x) { if (od) od(x); st.kills++; var L = ['The Warden: "That one will think twice about that bumper."', 'The Warden: "Two. I am watching."', null][st.kills - 1]; if (L) toast(L, 2600, '#ffb020'); }; }
        }
        if (st.kills >= 3) { st.phase = 2; comm('WARDEN', 'Impressive. And that is exactly the problem. Four shards of a key that opens the whole city, in the hands of a driver. I cannot allow it.', 5200); var w = spawnWarden(C, true); st.w = w; if (w) w.msn = true; }
        return false;
      }
      if (!st.w || (G.foes.indexOf(st.w) < 0 && !st.w.dead)) { st.rt = (st.rt || 0) - dt; if (st.rt <= 0) { st.rt = 2; var w2 = spawnWarden(C, true); if (w2) st.w = w2; } return false; }
      if (st.w.dead) { comm('WARDEN', 'Enough. You are no Viper. Take what you need. The Hollow is leaking in Fog City. Someone has to close it.', 5400); return true; }
      return false;
    }, done: function () { return false; } };
  warden.intro = [{ narr: ['STONE CITY', 'THE NIGHT WARDEN', 'Some say he was a cop. Some say a ghost. He drives a black armoured car with an amber visor and he does not like noise.'] },
    { say: ['NOVA', 'Intel says a vigilante hunts the gangs here. Original ride, scary EMP pulses. Keep your nitro, he can drain it.'] }];

  var outbreak = { id: 'outbreak', title: 'OUTBREAK', reward: 1000, ch: 3,
    brief: 'The Hollow Hounds were only the start. A lab leak is turning Fog City residents into shambling Walkers. Clear twelve of them. Drive through the horde. Stay moving: they claw when you stop.',
    start: function (st) { st.need = 12; st.base = G.zKills || 0; st.killed = 0; st.cd = 0; st.z = { x: P.cx, z: P.cz }; clearZombies(); },
    target: function (st) {
      if (dist2car(st.z) > 240 && !zombiesAlive()) return { x: st.z.x, z: st.z.z, r: 200, label: 'FOG CITY', color: 0x9be37a };
      var best = null, bd = 1e9; ZOMBS.forEach(function (q) { if (q.dead) return; var d = Math.hypot(q.x - G.car.x, q.z - G.car.z); if (d < bd) { bd = d; best = q; } });
      return best ? { x: best.x, z: best.z, r: 8, label: 'HORDE', color: 0x9be37a } : null;
    },
    sub: function (st) { return dist2car(st.z) > 240 && !zombiesAlive() ? 'Drive into Fog City' : 'Walkers down: ' + st.killed + ' / ' + st.need; },
    hint: function () { return 'Plough through them above 25 km/h. When the horde closes in, floor it and make a loop.'; },
    update: function (st, dt) {
      st.killed = (G.zKills || 0) - st.base; st.cd -= dt;
      if (dist2car(st.z) <= 240 || zombiesAlive()) {
        if (st.killed + zombiesAlive() < st.need && st.cd <= 0 && zombiesAlive() < 9) { st.cd = 3.5; spawnHorde(4, G.car.x, G.car.z, 70, 110, true); if (!st.said) { st.said = 1; comm('SURVIVOR', 'They are coming out of the lab! Do not stop, whatever you do. Do not stop!', 3600); } }
      }
      if (st.killed >= st.need) { comm('SURVIVOR', 'The lab logs say the leak came from Viper research. The same data the Kingpin\'s courier carried. Everything is connected.', 5200); return true; }
      return false;
    }, done: function () { return false; } };
  outbreak.intro = [{ narr: ['FOG CITY', 'OUTBREAK', 'The thin place is wearing thinner. Fog City is not sleeping tonight. It is waking up.'] },
    { say: ['NOVA', 'Biohazard detected. They are slow in packs, quick in a pinch. Do not park. Walkers do not respect a handbrake.'] }];

  var titanFall = { id: 'titanFall', title: 'TITANFALL', reward: 1500, ch: 5,
    brief: 'A Titan has risen from the sea and is stomping down Titan City. It hurls boulders and shakes the ground. Its ankles are mortal: ram them six times above 45 km/h to bring it down.',
    start: function (st) { st.z = { x: S.cx, z: S.cz }; st.spawned = false; clearTitan(); G.surge = 1.1; },
    target: function (st) {
      if (!TITAN) return dist2car(st.z) > 220 ? { x: st.z.x, z: st.z.z, r: 220, label: 'TITAN CITY', color: 0xffd060 } : null;
      var f = titanFeet(), a = f[0], b = f[1], da = Math.hypot(a.x - G.car.x, a.z - G.car.z), db = Math.hypot(b.x - G.car.x, b.z - G.car.z), p = da < db ? a : b;
      return { x: p.x, z: p.z, r: 9, label: 'ANKLE', color: 0xffd060 };
    },
    sub: function (st) { return TITAN ? (TITAN.down ? 'The Titan is down' : 'Ankle hits: ' + (TITAN.maxHp - TITAN.hp) + ' / ' + TITAN.maxHp + '. Dodge the orange and gold rings.') : 'Drive into Titan City'; },
    hint: function () { return 'Circle the Titan, stay fast and watch its raised leg: that is a stomp. Dash in for the ankle and back out.'; },
    update: function (st, dt) {
      if (!TITAN && !st.spawned && dist2car(st.z) <= 220) { st.spawned = true; spawnTitan({ mission: true, reward: 1500 }); }
      if (!TITAN && st.spawned && !st.won) { st.rs = (st.rs || 0) + dt; if (st.rs > 3) { st.rs = 0; spawnTitan({ mission: true, reward: 1500 }); } }
      if (TITAN && TITAN.down && !st.won) { st.won = true; comm('ORACLE', 'The giant sleeps. The sea remembers you, driver. The last vision is yours.', 4800); }
      if (st.won) { st.wd = (st.wd || 0) + dt; if (st.wd > 2.5) { G.surge = 1; return true; } }
      return false;
    }, done: function () { return false; } };
  titanFall.intro = [{ narr: ['TITAN CITY', 'THE OLD GODS WAKE', 'The Oracle told you the sea remembers. Now the sea is standing up.'] },
    { say: ['ORACLE', 'The Titan is drawn to the Key. Bring it down before it brings the temple down.'] }];
  return { warden: warden, outbreak: outbreak, titanFall: titanFall };
}
