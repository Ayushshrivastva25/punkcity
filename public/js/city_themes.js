// ═══════════════════════════════════════════════════════════════
// CITY IDENTITIES & THREATS (story mode)
//   FOG CITY        1980s small-town mystery  → THE RIFT       red rifts drain your car, fog hides them
//   STONE CITY  gothic crime metropolis   → GANG AMBUSH    gang cruisers hunt you
//   RAVEN CITY         gothic academy + witches  → CURSED STORM   telegraphed lightning strikes
//   TITAN CITY         mythic coast, old gods    → WRATH OF TITANS telegraphed fireballs + burning ground
// Data (names, blurbs, fog) lives in OW.CITIES[i].theme so the menu guide and the game agree.
// ═══════════════════════════════════════════════════════════════
var CT = { skyM: 0, skyC: null, cur: null, strikes: [], gangs: 0, spawnT: 4, gangT: 12, fogLast: 0, fogCur: 0, said: {}, hitT: 0, beams: [], wheel: null, t: 0 };

function themeCityAt(x, z) {
  for (var i = 0; i < OW.CITIES.length; i++) { var c = OW.CITIES[i], m = Math.max(Math.abs(x - c.cx), Math.abs(z - c.cz)); if (m < c.ext + c.theme.reach) return c; }
  return null;
}

// ── a telegraphed strike / lingering zone ──
// kind: 'rift' (zone drains), 'bolt' (instant hit), 'fire' (instant hit then burning ground)
function ctMake(kind, x, z, o) {
  var col = o.color, y = (OW.groundY(x, z) || 0) + 0.35;
  var ring = new THREE.Mesh(new THREE.RingGeometry(o.r * 0.86, o.r, 36), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  ring.rotation.x = -Math.PI / 2; ring.position.set(x, y, z); W.root.add(ring);
  var col3 = new THREE.Mesh(new THREE.CylinderGeometry(o.r * (kind === 'bolt' ? 0.18 : 0.8), o.r * (kind === 'bolt' ? 0.18 : 0.8), 90, 10, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  col3.position.set(x, y + 45, z); W.root.add(col3);
  var s = { kind: kind, x: x, z: z, r: o.r, delay: o.delay, life: o.life, dmg: o.dmg, dps: o.dps || 0, age: 0, active: false, ring: ring, col: col3, tick: 0, col0: col, after: o.after };
  CT.strikes.push(s); return s;
}
function ctRemove(s) { W.root.remove(s.ring); W.root.remove(s.col); var i = CT.strikes.indexOf(s); if (i >= 0) CT.strikes.splice(i, 1); }
// covered spots (viaducts, aqueducts, arcades, service canopies): nothing falls on you there
OW.SHELTERS = OW.SHELTERS || [];
function ctSheltered(x, z) {
  for (var i = 0; i < OW.SHELTERS.length; i++) {
    var q = OW.SHELTERS[i];
    if (q.axis) { var a = q.axis === 'x' ? x : z, c = q.axis === 'x' ? z : x; if (a > q.a0 && a < q.a1 && Math.abs(c - q.c) < q.w) return true; }
    else if (Math.abs(x - q.x) < q.hx && Math.abs(z - q.z) < q.hz) return true;
  }
  return false;
}
function ctInside(s) { return G.mode === 'car' && !G.jump && !(s.kind !== 'rift' && ctSheltered(G.car.x, G.car.z)) && Math.hypot(G.car.x - s.x, G.car.z - s.z) < s.r + 1.5; }

function ctUpdateStrikes(dt) {
  for (var i = CT.strikes.length - 1; i >= 0; i--) {
    var s = CT.strikes[i]; s.age += dt;
    if (!s.active) {                                                    // telegraph: ring pulses and shrinks inwards
      var p = Math.min(1, s.age / s.delay); s.ring.material.opacity = 0.35 + 0.5 * Math.abs(Math.sin(s.age * (8 + p * 14)));
      if (s.age >= s.delay) {
        s.active = true; s.age = 0; s.col.material.opacity = 0.7; if (s.kind === 'rift' && typeof ctRiftHounds === 'function') ctRiftHounds(s);
        if (s.kind !== 'rift') {                                        // instant impact
          if (Math.hypot(G.car.x - s.x, G.car.z - s.z) < 140) ctFlash(s.kind === 'bolt' ? 0.85 : 0.35, s.kind === 'bolt' ? '#dfe8ff' : '#ffb060');
          if (ctInside(s)) { applyDamage(s.dmg, 22); cameraShake(0.5, 0.9); var m = Math.hypot(G.car.vx, G.car.vz) || 1; G.car.vx *= 0.55; G.car.vz *= 0.55; toast(s.kind === 'bolt' ? 'STRUCK BY LIGHTNING!' : s.kind === 'quake' ? 'TITAN STOMP!' : 'FIREBALL HIT!', 1200, '#ff6633'); }
          else if (Math.hypot(G.car.x - s.x, G.car.z - s.z) < s.r * 4) cameraShake(0.3, 0.35);
          if (typeof spawnSmoke === 'function') for (var k = 0; k < 4; k++) spawnSmoke(s.x + (Math.random() - 0.5) * s.r, 1 + Math.random() * 2, s.z + (Math.random() - 0.5) * s.r);
          if (s.after) { s.kind = 'zone'; s.life = s.after.life; s.dps = s.after.dps; s.ring.material.color.setHex(s.after.color); s.col.material.color.setHex(s.after.color); }
        }
      }
      continue;
    }
    // active
    s.col.material.opacity = Math.max(0, (s.kind === 'zone' || s.kind === 'rift' ? 0.18 + 0.08 * Math.sin(G.t * 6) : 0.7 * (1 - s.age / 0.35)));
    s.ring.material.opacity = 0.55 + 0.25 * Math.sin(G.t * 9);
    if (s.kind === 'rift' && G.mode === 'car' && !G.jump) {                   // the rift drags your car in
      var rdx = s.x - G.car.x, rdz = s.z - G.car.z, rdd = Math.hypot(rdx, rdz);
      if (rdd < s.r * 2.2 && rdd > 0.5) { var pw = (1 - rdd / (s.r * 2.2)) * 26 * dt; G.car.vx += rdx / rdd * pw; G.car.vz += rdz / rdd * pw; }
    }
    if (s.dps > 0 && ctInside(s)) { s.tick -= dt; if (s.tick <= 0) { s.tick = 0.5; applyDamage(s.dps * 0.5, 6); if (s.kind === 'rift') { G.car.fuel = Math.max(0, G.car.fuel - 0.6); cameraShake(0.2, 0.25); } } }
    if (s.age >= s.life || (s.kind === 'bolt' && s.age > 0.5)) ctRemove(s);
  }
}


// ── screen flash + escalation ──
function ctFlash(a, col) {
  try {
    if (!CT.flashEl) { var d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:14;opacity:0;'; document.body.appendChild(d); CT.flashEl = d; }
    CT.flashEl.style.background = col || '#fff'; CT.flash = Math.max(CT.flash || 0, a);
  } catch (e) { }
}
function ctBarrage(kind, n, spread, o, stagger) {                       // n strikes scattered ahead of the car
  var car = G.car, sp = Math.hypot(car.vx, car.vz), fx = sp > 3 ? car.vx / sp : Math.sin(car.a), fz = sp > 3 ? car.vz / sp : Math.cos(car.a);
  for (var i = 0; i < n; i++) {
    var d = 16 + sp * 0.9 + i * 9, ox = (Math.random() - 0.5) * spread, oz = (Math.random() - 0.5) * spread, oo = {};
    for (var k in o) oo[k] = o[k]; oo.delay = (o.delay || 1.2) + i * (stagger || 0.3);
    ctMake(kind, car.x + fx * d + ox, car.z + fz * d + oz, oo);
  }
}
function ctRing(kind, n, rmin, rmax, o) {                                // n strikes in a ring around the car
  for (var i = 0; i < n; i++) { var a = (i / n) * Math.PI * 2 + Math.random() * 0.5, d = rmin + Math.random() * (rmax - rmin); ctMake(kind, G.car.x + Math.sin(a) * d, G.car.z + Math.cos(a) * d, o); }
}

// ── gangs (Stone City) ──
function ctSpawnGang(city, kind) {
  var nodes = OW.graph().nodes, best = [], k;
  for (k = 0; k < nodes.length; k++) { var n = nodes[k], d = Math.hypot(n.x - G.car.x, n.z - G.car.z); if (d > 110 && d < 200 && Math.max(Math.abs(n.x - city.cx), Math.abs(n.z - city.cz)) < city.ext + 40) best.push(n); }
  if (!best.length) return;
  var T = { gang: { top: 41, hp: 70, label: 'GANG CAR', css: '#ff8844', pay: 150, look: { color: 0x5a1a1a, accent: 0x110505, roof: 0x0a0202 } },
            boss: { top: 38, hp: 260, label: 'KINGPIN VAN', css: '#ffcc00', pay: 800, look: { color: 0x1c1c22, accent: 0xaa8800, roof: 0x050508, spoiler: false } },
            goon: { top: 40, hp: 45, label: 'JESTER GOON', css: '#ff6fae', pay: 100, look: { color: 0xff5ab0, accent: 0xffe14a, roof: 0x45c6ff, spoiler: false } },
            warden: { top: 46, hp: 240, label: 'NIGHT WARDEN', css: '#ffb020', pay: 600, look: { color: 0x0a0a10, accent: 0xffb020, roof: 0x000000, spoiler: false, glow: 0xffb020 } },
            stalker: { top: 48, hp: 95, label: 'SHADOW STALKER', css: '#b040ff', pay: 250, look: { color: 0x0a0612, accent: 0x6010a0, roof: 0x000000, glow: 0xaa30ff } } }[kind || 'gang'];
  var n0 = best[Math.floor(Math.random() * best.length)], p = OW.route(n0.x, n0.z, G.car.x, G.car.z, 6); p.unshift({ x: n0.x, z: n0.z });
  var f = spawnFoe({ route: OW.densify(p, 30), top: T.top, hp: T.hp, label: T.label, css: T.css, look: T.look });
  f.name = T.label; f.chase = true; f.rrT = 0; f.gang = true; f.age = 0;
  f.onDeath = function () { G.money += T.pay; G.score += T.pay; playCoin(); toast(T.label + ' DOWN  +$' + T.pay, 1800, '#ffcc00'); };
  CT.gangs++;
  return f;
}

// a pack of roaming demodogs: they wander the avenues and only hunt you when you come within ~70 m
function ctHoundPack(city, n, hunt) {
  var nodes = OW.graph().nodes, best = [], k;
  for (k = 0; k < nodes.length; k++) { var q = nodes[k], d = Math.hypot(q.x - G.car.x, q.z - G.car.z); if (d > 85 && d < 170 && Math.max(Math.abs(q.x - city.cx), Math.abs(q.z - city.cz)) < city.ext) best.push(q); }
  if (!best.length) return;
  var q0 = best[Math.floor(Math.random() * best.length)];
  for (k = 0; k < n; k++) { var h = spawnHound(q0.x + (Math.random() - 0.5) * 14, q0.z + (Math.random() - 0.5) * 14); h.roam = true; h.keep = true; h.hunt = !!hunt; h.wa = Math.random() * 6.28; h.wt = 0; }
}

// ── per-frame ──
function updateCityThemes(dt) {
  CT.t += dt;
  if (CT.flash > 0) { CT.flash = Math.max(0, CT.flash - dt * 2.6); if (CT.flashEl) CT.flashEl.style.opacity = CT.flash; }
  if (CT.wheel) { CT.wheel.rotation.z += dt * 0.25; CT.wheel.children.forEach(function (ch) { if (ch.userData && ch.userData.cab) ch.rotation.z = -CT.wheel.rotation.z; }); }
  CT.beams.forEach(function (b, i) { b.rotation.y += dt * (0.35 + i * 0.07); });
  var inGame = G.running && gmLive() && G.mode === 'car' && !G.over;
  var c = inGame ? themeCityAt(G.car.x, G.car.z) : null;
  // fog identity (smooth)
  var wantFog = c ? c.theme.fog : 0; CT.fogCur += (wantFog - CT.fogCur) * Math.min(1, dt * 0.8);
  if (W.fog) { W.fog.density = Math.max(0.0004, W.fog.density - CT.fogLast + CT.fogCur); CT.fogLast = CT.fogCur; }
  // sky / light identity (read by updateSky in world.js)
  var sc = (G.running && G.mode === 'car') ? themeCityAt(G.car.x, G.car.z) : null;
  if (sc) CT.skyC = sc;
  CT.skyM += ((sc ? 1 : 0) - CT.skyM) * Math.min(1, dt * 0.7); if (CT.skyM < 0.003 && !sc) { CT.skyM = 0; }
  if (CT.skyC) { var sk = CT.skyC.theme.sky; W.skyTint = W.skyTint || {}; var T = W.skyTint; T.hor = sk.hor; T.zen = sk.zen; T.hemi = sk.hemi; T.hemiI = sk.hemiI; T.sun = sk.sun; T.sunI = sk.sunI; T.m = sk.m * CT.skyM; }
  if (c !== CT.cur) {
    if (c && (!CT.said[c.id] || G.t - CT.said[c.id] > 90)) { CT.said[c.id] = G.t; triggerDrama('WELCOME TO ' + c.name, c.theme.tag, 'THREAT: ' + c.theme.threat.name, c.css); toast(c.theme.threat.desc, 5200, c.css); CT.spawnT = 4; CT.gangT = 10; }
    CT.cur = c; CT.heat = 0; CT.evT = 18;
  }
  ctUpdateStrikes(dt);
  var sh = inGame && ctSheltered(G.car.x, G.car.z); if (sh && !CT.sh && c && (c.theme.threat.id === 'wrath' || c.theme.threat.id === 'storm')) toast('UNDER COVER: SAFE FROM STRIKES', 1800, '#66ffaa'); CT.sh = sh;
  if (!c) { if (CT.gangs) { /* gangs fade when you leave the city */ G.foes.forEach(function (f) { if (f.gang && foeDist(f) > 300) removeFoe(f); }); } return; }
  var id = c.theme.threat.id, car = G.car, sp = Math.hypot(car.vx, car.vz);
  CT.heat = Math.min(1, (CT.heat || 0) + dt / 70); var hf = Math.min(1.7, (1 + CT.heat * 0.7)) * Math.min(1.3, G.surge || 1) * ((G.gm === 'heist' && typeof HZ !== 'undefined' && HZ.view && HZ.view.mid) ? 1.6 : 1);      // the longer you stay, the worse it gets
  CT.spawnT -= dt * hf; CT.evT = (CT.evT === undefined ? 22 : CT.evT) - dt * hf;
  var big = CT.evT <= 0; if (big) CT.evT = (id === 'wrath' ? 55 : 50) + Math.random() * 25;
  if (typeof hazUpdate === 'function') hazUpdate(dt);                 // fog banks, crows, moving roads, blackouts (heist_client.js)
  if (id === 'rift') {                                                    // FOG CITY: demodogs roam the streets, fog rolls in
    CT.packT = (CT.packT === undefined ? 5 : CT.packT) - dt * hf;
    if (CT.packT <= 0 && houndsAlive() < 4) { CT.packT = 26 + Math.random() * 12; ctHoundPack(c, 3 + (CT.heat > 0.6 ? 1 : 0)); toast('DEMODOGS ARE ROAMING THE STREETS. LOSE THEM OR TAKE COVER', 2800, '#ff3040'); }
    if (big) { toast('THE PACK CAUGHT YOUR SCENT!', 2400, '#ff3040'); ctFlash(0.35, '#ff2030'); cameraShake(0.4, 0.8); ctHoundPack(c, 3, true); }
  }
  if (id === 'storm') {                                                   // RAVEN CITY: crows + the roads change (heist_client.js hazards)
    if (big) { toast('THE ROOKERY WAKES. CROWS INBOUND!', 2400, '#b070ff'); ctFlash(0.25, '#cfd8ff'); for (var cw = 0; cw < 4; cw++) heistCrow(); }
  }
  if (id === 'wrath') {                                                   // TITAN CITY: thunder strikes + roaming Titans
    if (CT.spawnT <= 0) { CT.spawnT = 6 + Math.random() * 5; ctBarrage('bolt', 1, 24, { r: 10, delay: 1.5, life: 0.6, dmg: 30, color: 0xfff2a0 }, 0.3); }
    if (big) {
      if (typeof spawnTitan === 'function' && !TITAN && G.surge > 0.5) { toast('A TITAN WALKS THE COAST. HIDE UNDER COVER UNTIL IT PASSES', 3000, '#ffd060'); spawnTitan({ life: 70, reward: 700 }); ctFlash(0.3, '#ffcc66'); cameraShake(0.7, 1.2); }
      else { toast('THUNDERSTORM! STRIKES ALL AROUND', 2200, '#fff2a0'); ctFlash(0.4, '#ffffff'); ctBarrage('bolt', 4, 40, { r: 10, delay: 1.4, life: 0.6, dmg: 30, color: 0xfff2a0 }, 0.45); }
    }
  }
  if (id === 'gang') {
    CT.gangT -= dt * hf; CT.gangs = G.foes.filter(function (f) { return f.gang && !f.dead; }).length;
    if (false && CT.gangs < 4 + (CT.heat > 0.5 ? 1 : 0)) { CT.gangT = 19; ctSpawnGang(c); ctSpawnGang(c); ctSpawnGang(c); toast('GANG CARS INBOUND!', 1800, '#ff8844'); }
    if (false && !G.foes.some(function (f) { return f.gang && f.maxHp > 200 && !f.dead; })) { ctSpawnGang(c, 'boss'); ctSpawnGang(c); ctSpawnGang(c); toast('THE KINGPIN IS ON YOUR TAIL! Take his van down for $800', 3000, '#ffcc00'); ctFlash(0.25, '#ffaa44'); }
  }
}
