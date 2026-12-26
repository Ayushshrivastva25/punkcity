// ═══════════════════════════════════════════════
// STORY — "SHARDS OF THE NIGHT": one campaign that binds all five cities.
//  • narrator cards + guide (NOVA) dialogue with choices
//  • treasure hunts (clue → search zone → metal-detector signal → dig)
//  • city threats: Punk City (cops, gangsters, street races), Fog City (Hollow Hounds + the Jester),
//    plus hunts / hold-out missions
// Campaign order lives in CAMPAIGN (solo story only); MAIN stays the 10-step list used by multiplayer.
// ═══════════════════════════════════════════════
var NOSTORY; if (NOSTORY === undefined) NOSTORY = false;                    // tests set this to skip cutscenes
var CAMPAIGN = [];
var SG = { open: false, steps: [], cb: null, wait: null };                 // story engine state

CAST.NARRATOR = { av: '📖', css: '#ffd98a' };
CAST.NOVA = { av: '🛰️', css: '#7dffcf' };
CAST.KINGPIN = { av: '👑', css: '#ffcc00' };
CAST.JESTER = { av: '🎪', css: '#ff6fae' };
CAST.CROW = { av: '🐦‍⬛', css: '#b48cff' };
CAST.ORACLE = { av: '🏛️', css: '#ffd060' };

function ML() { return (G.gm === 'story' && CAMPAIGN.length) ? CAMPAIGN : MAIN; }
function initStory() { if (typeof clearThreats2 === 'function') clearThreats2(); G.story = { style: null, shards: 0, seen: {}, trust: null, events: 0, prank: 0 }; G.prank = { invert: 0, slow: 0 }; storyClearBeasts(); }

// ───────── cutscene / dialogue engine ─────────
function storyPlay(steps, done) {
  if (NOSTORY || !steps || !steps.length) { (steps || []).forEach(function (s) { if (s.ask) storyChoose(s.ask[2][0]); }); if (done) done(); return; }
  SG.steps = SG.steps.concat(steps.map(function (s) { return s; }));
  if (done) SG.cb = done;
  if (!SG.open) storyNext(true);
}
function storyPauseOn() { if (!SG.open) { SG.open = true; SG.prevPaused = G.paused; G.paused = true; keys = {}; IN.gas = IN.brk = IN.nos = IN.hnd = false; } }
function storyPauseOff() { SG.open = false; $('narr').classList.remove('show'); $('dlg').classList.remove('show'); G.paused = false; if (G.running && typeof clock !== 'undefined') clock.getDelta(); }
function storyNext(first) {
  clearTimeout(SG.wait);
  if (!SG.steps.length) { storyPauseOff(); var cb = SG.cb; SG.cb = null; if (cb) cb(); return; }
  storyPauseOn();
  var s = SG.steps.shift();
  if (s.narr) { storyNarr(s.narr); return; }
  if (s.say) { storyDlg(s.say[0], s.say[1], null); return; }
  if (s.ask) { storyDlg(s.ask[0], s.ask[1], s.ask[2]); return; }
  if (s.fn) { s.fn(); storyNext(); return; }
  storyNext();
}
function storyNarr(n) {
  $('dlg').classList.remove('show'); var box = $('narr');
  $('narr-kicker').textContent = n[0] || ''; $('narr-title').textContent = n[1] || ''; $('narr-text').textContent = n[2] || '';
  box.classList.add('show'); SG.mode = 'narr';
  SG.wait = setTimeout(storyNext, 3200 + (n[2] || '').length * 45);
  playTone(196, 0.5, 'sine', 0.05);
}
function storyDlg(who, text, choices) {
  $('narr').classList.remove('show'); var cast = CAST[who] || CAST.NOVA, el = $('dlg');
  el.style.borderColor = cast.css; $('dlg-av').textContent = cast.av; var nm = $('dlg-name'); nm.textContent = who; nm.style.color = cast.css;
  $('dlg-txt').textContent = text; var ch = $('dlg-choices'); ch.innerHTML = '';
  SG.choices = choices || null; SG.mode = choices ? 'ask' : 'say';
  $('dlg-hint').style.display = choices ? 'none' : 'block';
  if (choices) choices.forEach(function (c, i) {
    var b = document.createElement('button'); b.className = 'dlg-ch'; b.textContent = (i + 1) + '  ' + c.label; b.style.borderColor = cast.css;
    b.addEventListener('click', function (e) { e.stopPropagation(); storyChoose(c, true); }); ch.appendChild(b);
  });
  el.classList.add('show'); playTone(cast.css === '#cc66ff' ? 330 : 640, 0.07, 'sine', 0.04);
}
function storyChoose(c, advance) {
  if (c.set) { for (var k in c.set) G.story[k] = c.set[k]; }
  if (advance) { if (c.reply) { SG.steps.unshift({ say: [c.who || 'NOVA', c.reply] }); } storyNext(); }
}
function storyAdvance() { if (!SG.open) return; if (SG.mode === 'ask') return; storyNext(); }
window.addEventListener('keydown', function (e) {
  if (!SG.open) return; var k = e.key.toLowerCase();
  e.preventDefault(); e.stopImmediatePropagation();
  if (SG.mode === 'ask' && SG.choices && k >= '1' && k <= String(SG.choices.length)) storyChoose(SG.choices[+k - 1], true);
  else if (k === ' ' || k === 'enter' || k === 'e') storyAdvance();
}, true);
document.addEventListener('DOMContentLoaded', function () {
  ['narr', 'dlg'].forEach(function (id) { var e = $(id); if (e) e.addEventListener('click', function () { storyAdvance(); }); });
  var nb = $('btn-nova'); if (nb) nb.addEventListener('click', function () { novaHint(); });
});

// ───────── guide: NOVA hints (H key or NOVA button) ─────────
function novaHint() {
  if (!G.running || G.over || G.paused || G.gm !== 'story' || !G.m) return;
  var m = curMission(); if (!m) return;
  var cost = G.story && G.story.style === 'loud' ? 50 : 0;
  if (cost && G.money < cost) { comm('NOVA', "Hints cost $50 when we go loud, and you're short. Earn a little first.", 3200); return; }
  G.money -= cost;
  var h = m.hint ? m.hint(G.m.st) : null, tg = currentTarget();
  if (!h) h = tg ? ('Follow the marker. It is about ' + Math.round(dist2car(tg)) + ' metres away.') : 'Nothing to chase right now. Explore and enjoy the view.';
  comm('NOVA', h + (cost ? '  (-$50)' : ''), Math.max(3600, 1400 + h.length * 55));
}
window.addEventListener('keydown', function (e) { if (!SG.open && e.key && e.key.toLowerCase() === 'h' && !e.repeat) novaHint(); });

// ───────── city discovery (explorer feel) ─────────
var CITY_BLURB = {
  punk: ['NARRATOR', 'Punk City never sleeps. Cops, crews and street racers all want the same asphalt.'],
  chrome: ['NARRATOR', 'Stone City. Stone eyes watch every avenue, and the gangs watch you.'],
  port: ['NARRATOR', 'Fog City. The fog is too thick and the funfair wheel keeps turning with nobody on it.'],
  iron: ['NARRATOR', 'Raven City. A castle on the black rock, and a storm that never really leaves.'],
  sunset: ['NARRATOR', 'Titan City. White marble, golden gods and a sea holding its breath.']
};
function updateDiscovery() {
  if (G.mode !== 'car' || !G.story) return;
  for (var i = 0; i < OW.ALL_CITIES.length; i++) {
    var c = OW.ALL_CITIES[i];
    if (!G.story.seen[c.id] && Math.max(Math.abs(G.car.x - c.cx), Math.abs(G.car.z - c.cz)) < c.ext - 40) {
      G.story.seen[c.id] = true;
      var n = Object.keys(G.story.seen).length;
      if (n > 1) { G.money += 200; toast('DISCOVERED ' + c.name + '  +$200   (' + n + '/5 cities)', 2800, c.css); var b = CITY_BLURB[c.id]; if (b) comm(b[0], b[1], 4200); if (n === 5) { G.money += 1000; toast('EXPLORER BONUS  +$1000', 3000, '#ffd060'); } }
    }
  }
}

// ═══════════ beasts: Hollow Hounds (Fog City) ═══════════
var BEASTS = [];
var _hm = null;
function houndMesh() {
  if (!_hm) _hm = { body: new THREE.MeshLambertMaterial({ color: 0x2a1418 }), skin: new THREE.MeshLambertMaterial({ color: 0x4a1e24 }), maw: new THREE.MeshBasicMaterial({ color: 0xff3a55, side: THREE.DoubleSide }), eye: new THREE.MeshBasicMaterial({ color: 0xffe14a }),
    box: new THREE.BoxGeometry(1, 1, 1), petal: new THREE.PlaneGeometry(0.9, 0.55) };
  return buildHoundMesh(_hm);
}
function spawnHound(x, z, home) {
  var mesh = houndMesh(); mesh.position.set(x, OW.groundY(x, z) || 0, z); W.root.add(mesh);
  var b = { x: x, z: z, a: 0, mesh: mesh, hp: 1, cd: 0, lunge: 0, t: Math.random() * 6, dead: false, home: home || null, ph: 0 };
  BEASTS.push(b); return b;
}
function storyClearBeasts() { while (BEASTS.length) { var b = BEASTS.pop(); if (b.mesh && W.root) W.root.remove(b.mesh); } }
function houndsAlive() { return BEASTS.filter(function (b) { return !b.dead; }).length; }
function updateBeasts(dt) {
  var car = G.car, sp = Math.hypot(car.vx, car.vz);
  for (var i = BEASTS.length - 1; i >= 0; i--) {
    var b = BEASTS[i];
    if (b.dead) { b.mesh.scale.y = Math.max(0.05, b.mesh.scale.y - dt * 3); b.dieT = (b.dieT || 0) + dt; if (b.dieT > 1.2) { W.root.remove(b.mesh); BEASTS.splice(i, 1); } continue; }
    var dx = car.x - b.x, dz = car.z - b.z, d = Math.hypot(dx, dz) || 1;
    if (d > 260 && !b.keep) { b.dead = true; b.dieT = 9; continue; }
    if (OW.inWater && OW.inWater(b.x, b.z)) { b.dead = true; b.dieT = 9; continue; }                  // hounds cannot swim
    b.t += dt; b.cd -= dt; b.lunge -= dt;
    if (b.roam && d > 320) { b.dead = true; b.dieT = 9; continue; }
    var hunting = (!b.roam || b.hunt || d < 70) && !(typeof PW !== 'undefined' && PW.ghostT > 0), want;
    if (hunting) { want = Math.atan2(dx, dz); if (b.roam && d > 140) b.hunt = false; } else { b.wt -= dt; if (b.wt <= 0) { b.wt = 2 + Math.random() * 3; b.wa += (Math.random() - 0.5) * 2.4; } want = b.wa; }
    var da = Core.angDiff(b.a, want); b.a += Core.clamp(da, -dt * 7, dt * 7);
    var spd = (hunting ? 15 : 7) + Math.min(4, (G.story ? G.story.shards : 0) * 1.0);
    if (hunting && d < 14 && b.cd <= 0 && b.lunge <= 0) { b.lunge = 0.55; b.cd = 2.2; spd = 28; }
    if (b.lunge > 0) spd = 28;
    var sx = Math.sin(b.a) * spd * dt, sz = Math.cos(b.a) * spd * dt;
    if (!Core.pointBlocked(b.x + sx, b.z, W.cols, 0.8)) b.x += sx;
    if (!Core.pointBlocked(b.x, b.z + sz, W.cols, 0.8)) b.z += sz;
    b.mesh.position.set(b.x, OW.groundY(b.x, b.z) || 0, b.z); b.mesh.rotation.y = b.a;
    b.ph += dt * spd * 0.9; var legs = b.mesh.userData.legs; if (legs) for (var k = 0; k < 4; k++) legs[k].rotation.x = Math.sin(b.ph + (k % 3 ? 0 : Math.PI)) * 0.7;
    if (G.mode !== 'car' || G.jump) continue;
    if (d < 2.9) {
      if (sp > 8.5) { b.dead = true; b.dieT = 0; G.score += 40; G.money += 30; G.houndKills = (G.houndKills || 0) + 1; toast('HOUND DOWN  +$30', 900, '#ff3a55'); playBump(0.5); cameraShake(0.2, 0.2); for (var q = 0; q < 4; q++) spawnSmoke(b.x, 1 + Math.random(), b.z); if (b.onDeath) b.onDeath(b); continue; }
      if (b.biteCD === undefined || b.biteCD <= 0) { b.biteCD = 0.9; applyDamage(7, 14); car.vx *= 0.88; car.vz *= 0.88; toast('HOUND BITE!', 700, '#ff3a55'); }
    }
    if (b.biteCD > 0) b.biteCD -= dt;
  }
}

// ═══════════ the Jester's pranks (Fog City) ═══════════
var BALLOONS = [], _bm = null;
var BALLOON_COL = [0xff3b4a, 0xffd23b, 0x45c6ff, 0xb061ff, 0x5be37a];
function spawnBalloon() {
  var car = G.car, sp = Math.hypot(car.vx, car.vz), fx = sp > 3 ? car.vx / sp : Math.sin(car.a), fz = sp > 3 ? car.vz / sp : Math.cos(car.a);
  var d = 45 + sp * 1.4, x = car.x + fx * d + (Math.random() - 0.5) * 8, z = car.z + fz * d + (Math.random() - 0.5) * 8;
  var rp = OW.nearestRoadPoint ? OW.nearestRoadPoint(x, z) : null; if (rp && Math.hypot(rp.x - x, rp.z - z) < 40) { x = rp.x; z = rp.z; }
  if (!_bm) _bm = { s: new THREE.SphereGeometry(1.25, 10, 8), st: new THREE.BoxGeometry(0.08, 3.2, 0.08), stm: new THREE.MeshBasicMaterial({ color: 0xdddddd }) };
  var g = new THREE.Group(), col = BALLOON_COL[Math.floor(Math.random() * BALLOON_COL.length)];
  var s = new THREE.Mesh(_bm.s, new THREE.MeshBasicMaterial({ color: col })); s.scale.y = 1.2; s.position.y = 4.8; g.add(s);
  var st = new THREE.Mesh(_bm.st, _bm.stm); st.position.y = 1.6; g.add(st);
  g.position.set(x, OW.groundY(x, z) || 0, z); W.root.add(g);
  BALLOONS.push({ x: x, z: z, mesh: g, t: Math.random() * 6, age: 0 });
}
function clearBalloons() { while (BALLOONS.length) W.root.remove(BALLOONS.pop().mesh); }
function popBalloon(b) {
  var r = Math.floor(Math.random() * 5);
  for (var q = 0; q < 5; q++) spawnSmoke(b.x, 3 + Math.random() * 2, b.z);
  playTone(880, 0.12, 'square', 0.05); setTimeout(function () { playTone(440, 0.2, 'sawtooth', 0.04); }, 90);
  var P = G.prank;
  if (r === 0) { P.invert = 5; toast('FUNHOUSE MIRROR! Steering is flipped', 2600, '#ff6fae'); comm('JESTER', 'Left is right and right is wrong! Hee hee!', 2600); }
  else if (r === 1) { P.slow = 4.5; toast('FLAT TYRES! Speed is dragging', 2600, '#ff6fae'); comm('JESTER', 'Oops, did I pop something of yours?', 2600); }
  else if (r === 2) { applyDamage(8, 18); ctFlash(0.8, '#ffffff'); cameraShake(0.6, 0.5); toast('HONK SCARE!', 1600, '#ff6fae'); comm('JESTER', 'BOO! Did you jump?', 2200); }
  else if (r === 3 && false) { toast('THE JESTER SENDS HIS GOONS!', 2400, '#ff6fae'); comm('JESTER', 'Meet my friends. They love to hug!', 2600); ctSpawnGang(themeCityAt(b.x, b.z) || owCity('port'), 'goon'); ctSpawnGang(themeCityAt(b.x, b.z) || owCity('port'), 'goon'); }
  else { G.money += 150; toast('SURPRISE! $150 inside the balloon', 2200, '#ffd060'); comm('JESTER', 'A gift! Nobody ever says thank you.', 2400); }
}
function updateJester(dt) {
  var P = G.prank; if (!P) return;
  if (P.slow > 0) { P.slow -= dt; var k = Math.pow(0.5, dt); G.car.vx *= k; G.car.vz *= k; }
  if (P.invert > 0) P.invert -= dt;
  var c = (gmLive() && G.mode === 'car') ? themeCityAt(G.car.x, G.car.z) : null, on = c && c.id === 'port';
  if (!on) { if (BALLOONS.length) clearBalloons(); return; }
  G.story.prank = (G.story.prank || 0) - dt;
  if (G.story.prank <= 0 && BALLOONS.length < 3) { G.story.prank = 6 + Math.random() * 5; spawnBalloon(); }
  for (var i = BALLOONS.length - 1; i >= 0; i--) {
    var b = BALLOONS[i]; b.age += dt; b.t += dt; b.mesh.children[0].position.y = 4.8 + Math.sin(b.t * 2) * 0.35; b.mesh.rotation.y += dt * 0.6;
    var d = Math.hypot(G.car.x - b.x, G.car.z - b.z);
    if (d < 3.6) { popBalloon(b); W.root.remove(b.mesh); BALLOONS.splice(i, 1); }
    else if (d > 180 || b.age > 60) { W.root.remove(b.mesh); BALLOONS.splice(i, 1); }
  }
}

// ═══════════ Punk City threats (GTA style): gang drive-bys + street race challenges ═══════════
function updatePunkThreats(dt) {
  if (!gmLive() || G.mode !== 'car' || G.over) return;
  var M = OW.MAIN, inCity = Math.max(Math.abs(G.car.x - M.cx), Math.abs(G.car.z - M.cz)) < M.ext;
  var E = G.event;
  if (E) {                                                                   // running street race
    E.t -= dt;
    if (dist2car(E.flag) < 16) { var pay = Math.round(350 * storyMul()); G.money += pay; G.score += pay; playCoin(); triggerDrama('STREET RACE WON', 'You beat the racer to the flag', '+$' + pay, '#00ff88'); endStreetRace(); }
    else if (E.f.rt.finished || E.f.dead || E.t <= 0) { toast(E.f.dead ? 'THE RACER WRECKED OUT' : 'RACE LOST. Better luck next time.', 2600, '#ff8844'); endStreetRace(); }
    return;
  }
  if (!inCity) { G.punkT = 12; return; }
  G.punkT = (G.punkT === undefined ? 12 : G.punkT) - dt;
  if (G.punkT > 0) return;
  G.punkT = (G.turf && G.turf.calm > G.t ? 70 : 16) + Math.random() * 16;
  if (G.foes.length > 1 || G.stars > 1 || G.rival || G.grace > 0) { G.punkT = 6; return; }
  var m = curMission(); if (m && m.id && (m.id === 'race1' || m.id === 'circuit' || m.id === 'bank')) return;
}
// Viper soldiers: every wreck pays a bounty and pushes the gang off the streets for a while
function vipersHit(f) {
  if (!f) return; f.name = 'VIPER SOLDIER'; f.label = 'VIPER';
  var prev = f.onDeath;
  f.onDeath = function () {
    if (prev) prev.apply(this, arguments);
    G.turf = G.turf || { kills: 0, calm: 0 }; G.turf.kills++; var pay = Math.round(150 * storyMul()); G.money += pay; G.score += pay; playCoin(); toast('VIPER DOWN +$' + pay + '  (' + (G.turf.kills % 4) + '/4 to take the turf)', 1800, '#ffcc00');
    if (G.turf.kills % 4 === 0) { G.turf.calm = G.t + 180; G.money += 400; triggerDrama('TURF TAKEN', 'THE VIPERS RETREAT FROM PUNK CITY', '+$400  (3 quiet minutes)', '#00ff88'); comm('RAZOR', 'You just cost Viper four cars. He will cool off for a bit. Use the time.', 3200); }
  };
}
function storyMul() { return G.story && G.story.style === 'loud' ? 1.25 : 1; }
function startStreetRace() {
  var M = OW.MAIN, car = G.car, best = null, bd = 0;
  [[-250, -250], [250, -250], [250, 250], [-250, 250]].forEach(function (p) { var d = Math.hypot(p[0] - car.x, p[1] - car.z); if (d > 280 && d > bd) { bd = d; best = p; } });
  if (!best) return;
  var rp = OW.nearestRoadPoint(best[0], best[1]) || { x: best[0], z: best[1] };
  var start = { x: car.x + Math.sin(car.a) * 14, z: car.z + Math.cos(car.a) * 14 }, sp0 = OW.nearestRoadPoint(start.x, start.z) || start;
  var route = foeRoute({ x: sp0.x, z: sp0.z }, rp, 60);
  var f = spawnFoe({ route: route, top: 42, label: 'STREET RACER', css: '#ffcc00', look: { color: 0xffcc00, accent: 0x221a00, roof: 0x111100, stripe: true } });
  f.name = 'STREET RACER'; f.hold = false;
  G.event = { f: f, flag: { x: rp.x, z: rp.z, r: 14, label: 'FINISH', color: 0xffcc00 }, t: 70 };
  toast('STREET RACE! First to the flag wins $' + Math.round(350 * storyMul()), 3400, '#ffcc00'); comm('RAZOR', 'A racer is challenging you. Beat him to the gold flag!', 3200);
}
function endStreetRace() { var E = G.event; G.event = null; if (E && E.f) removeFoe(E.f); G.punkT = 40; }

// ═══════════ treasure hunt factory ═══════════
function compass(dx, dz) {
  var ns = Math.abs(dz) > 50 ? (dz < 0 ? 'north' : 'south') : '', ew = Math.abs(dx) > 50 ? (dx > 0 ? 'east' : 'west') : '';
  return ns && ew ? ns + '-' + ew : (ns || ew || 'the middle');
}
function makeTreasure(o) {
  return {
    id: o.id, title: o.title, reward: o.reward, ch: o.ch, shard: o.shard, brief: o.brief,
    start: function (st) {
      var C = owCity(o.city); st.i = 0; st.dig = 0; st.found = 0; st.pit = null;
      st.spots = o.spots.map(function (s, k) {
        var x = C.cx + s[0], z = C.cz + s[1], rp = OW.nearestRoadPoint(x, z) || { x: x, z: z };
        var a = k * 2.4 + 1, R = 85;
        return { x: rp.x, z: rp.z, R: R, zx: rp.x + Math.cos(a) * R * 0.4, zz: rp.z + Math.sin(a) * R * 0.4, rel: [s[0], s[1]] };
      });
      st.city = C; st.beepT = 0;
    },
    target: function (st) {
      var s = st.spots[st.i]; if (!s) return null;
      var d = Math.hypot(G.car.x - s.zx, G.car.z - s.zz);
      if (d < s.R * 0.9) return null;
      return { x: s.zx, z: s.zz, r: s.R, label: 'SEARCH AREA', color: o.color || 0xffd060 };
    },
    sub: function (st) {
      var s = st.spots[st.i]; if (!s) return '';
      var d = Math.hypot(G.car.x - s.x, G.car.z - s.z), clue = 'CLUE ' + (st.i + 1) + '/' + st.spots.length + ': ' + o.clues[st.i] + ' (' + compass(s.rel[0], s.rel[1]) + ' of the city centre)';
      if (d > s.R * 1.3) return clue;
      var lvl = d < 12 ? 5 : d < 28 ? 4 : d < 48 ? 3 : d < 70 ? 2 : 1, bar = ''; for (var q = 0; q < 5; q++) bar += q < lvl ? '▮' : '▯';
      return 'DETECTOR ' + bar + (lvl >= 4 ? '  HOT! stop and dig' : lvl >= 3 ? '  warm' : '  cold') + '   —   ' + clue;
    },
    hint: function (st) {
      var s = st.spots[st.i]; if (!s) return null; var d = Math.round(Math.hypot(G.car.x - s.x, G.car.z - s.z));
      return d > 150 ? 'The signal is ' + compass(s.rel[0], s.rel[1]) + ' of the city centre, about ' + d + ' metres from you.' : d > 30 ? 'Detector is waking up. Cruise the streets around the marker and watch the bars.' : 'Almost on top of it. Stop the car and wait for the dig.';
    },
    update: function (st, dt) {
      var s = st.spots[st.i]; if (!s) return true;
      var d = Math.hypot(G.car.x - s.x, G.car.z - s.z), kmh = Math.hypot(G.car.vx, G.car.vz) * Core.KMH;
      if (d < s.R * 1.1 && G.mode === 'car') {                                // metal detector beeps
        st.beepT -= dt; var gap = Core.clamp(d / 55, 0.12, 1.4); if (st.beepT <= 0) { st.beepT = gap; playTone(520 + (1 - Math.min(1, d / 90)) * 700, 0.05, 'square', 0.03); }
      }
      if (d < 45 && !st.pit) { st.pit = treasureGlow(s.x, s.z); }
      if (d < 7 && kmh < 12 && G.mode === 'car') {
        st.dig += dt / 1.6; G.interact = { text: 'DIGGING… ' + Math.round(Math.min(1, st.dig) * 100) + '%', act: null };
        if (Math.random() < dt * 6) spawnSmoke(s.x + (Math.random() - 0.5) * 3, 0.5, s.z + (Math.random() - 0.5) * 3);
        if (st.dig >= 1) {
          st.dig = 0; if (st.pit) { W.root.remove(st.pit); st.pit = null; }
          st.i++; st.found++; var pay = Math.round(120 * storyMul()); G.money += pay; G.score += pay; playCoin();
          if (st.i >= st.spots.length) return true;
          toast('FOUND A STASH!  +$' + pay + '   — next clue', 2600, '#ffd060'); var nx = o.after && o.after[st.i - 1]; if (nx) comm(nx[0], nx[1], 3600);
        }
      } else if (st.dig > 0) st.dig = Math.max(0, st.dig - dt * 0.7);
      return false;
    },
    done: function () { return false; }
  };
}
function treasureGlow(x, z) {
  var g = new THREE.Group(), y = (OW.groundY(x, z) || 0);
  var pil = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 70, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd060, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); pil.position.y = 35; g.add(pil);
  var ch = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1, 1.2), new THREE.MeshLambertMaterial({ color: 0x6a3d12 })); ch.position.y = 0.5; g.add(ch);
  var lid = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.3, 1.3), new THREE.MeshBasicMaterial({ color: 0xffc83a })); lid.position.y = 1.1; g.add(lid);
  g.position.set(x, y, z); W.root.add(g); return g;
}

// ═══════════ campaign build ═══════════
function buildCampaign() {
  var by = {}; MAIN.forEach(function (m) { by[m.id] = m; });
  function hold(id, extra) { var m = by[id]; for (var k in extra) m[k] = extra[k]; return m; }
  var P = owCity('port'), C = owCity('chrome'), I = owCity('iron'), S = owCity('sunset');

  // ── story text for the existing missions, re-aimed at the shard hunt ──
  STORY.cash = ['RAZOR', 'Welcome to Punk City, rookie. Six cash bags fell off a Viper truck downtown. Grab them. Money buys fuel, fuel buys time.', 'RAZOR', 'Good hands. Now let me see your wheels. There is a race with your name on it.'];
  STORY.tail = ['RAZOR', "A Viper courier is carrying the map to the first shard. The Kingpin of Stone City holds it. Tail him, stay between 15 and 150 metres.", 'NOVA', 'Map copied. The courier never knew. Stone City, here we come.'];
  STORY.getaway = ['MAYA', "You have the shard, but the Kingpin's crew called the cops on you! Pick up Maya's crew, then lose the heat at the Pay'n'Spray in Fog City.", 'MAYA', 'Fresh paint, clean slate. Fog City looks quiet. It is not.'];
  STORY.armored = ['RAZOR', "Viper's armoured truck is hauling the lab's research from Fog City to Punk City across the Bay Bridge. Wreck it and grab what falls out.", 'RAZOR', 'That research mentions a storm to the north. Raven City is next.'];
  STORY.rally = ['VIPER', 'You have been busy, rookie. Meet me at the quarry. First one back through the mountain tunnel to Punk City keeps the third shard.', 'VIPER', 'Lucky. It will not happen twice.'];
  STORY.stunts = ['MAYA', "The Oracle's riders will not talk to anyone who cannot fly. Hit three stunt jumps. Gorge, river, quarry, canal. Fast and straight.", 'MAYA', 'Three jumps and not a scratch. The riders bow. The Oracle will see you now.'];
  STORY.bank = ['RAZOR', 'Four shards, one Midnight Key. The vault under the BANK opens tonight. Guard, vault, cash, out. The alarm gives you a minute.', 'RAZOR', 'The vault is open and the Key is whole. The heat will be insane.'];
  STORY.bayChase = ['RAZOR', "Viper's lieutenant grabbed a vault case and is making a run for Fog City across the Bay Bridge. Ram him off the road before he reaches the other side.", 'RAZOR', 'Now Viper has no one left. One last race.'];
  STORY.circuit = ['VIPER', 'One race. Punk City, Stone City, the coast, Fog City, the Bay Bridge and home. Loser leaves town.', 'RAZOR', 'You own every street, kid. All five cities.'];

  // ── new missions ──
  var race1 = { id: 'race1', title: "RAZOR'S SPRINT", reward: 400, ch: 1,
    brief: "A Viper driver is waiting to race you around the downtown ring. Cross the START marker to begin.",
    start: function (st) { st.stage = 0; st.idx = 0; st.cps = RACE_CPS; st.limit = 75; },
    target: function (st) { return cpTarget(st, st.cps, 'SPRINT'); },
    sub: function (st) { return st.stage === 0 ? 'Drive to the START marker in the north-west of downtown' : 'Checkpoint ' + Math.min(st.idx, st.cps.length - 1) + ' / ' + (st.cps.length - 1); },
    timer: function (st) { return st.stage === 1 ? st.t : null; },
    hint: function () { return 'Quick lap: hit the marker, then take the four downtown corners in order. Nitro on the straights.'; },
    update: function (st, dt) { return rivalRun(st, dt, st.cps, st.limit, 18, 'SPRINT', 44); }, done: function () { return false; } };

  var trG = makeTreasure({ id: 'trGarg', title: "THE KINGPIN'S STASH", city: 'chrome', reward: 800, ch: 2, shard: 1, color: 0xffcc00,
    brief: "The map shows three of the Kingpin's hidden caches in Stone City. Follow the clues, find the spots, stop and dig. The last one holds the first shard.",
    spots: [[-150, -150], [120, -60], [0, 170]],
    clues: ['"Where the stone beasts never look down, the first fortune sleeps in their shadow."', '"Where the searchlights cross the avenue, the old kitchen cellar still smells of money."', '"Where the avenue ends and the tunnel starts to sing, the last cache waits."'],
    after: [['NOVA', 'Stash one: cash and a ledger. Next dig is where the searchlights cross.'], ['NOVA', 'Another stash. The Kingpin was greedy. One more to go.']] });
  var kingpin = { id: 'kingpin', title: 'TAKE DOWN THE KINGPIN', reward: 1000, ch: 2,
    brief: 'The Kingpin wants his shard back. His armoured van is running for Punk City. Wreck it before it escapes.',
    start: function (st) {
      st.route = foeRoute({ x: C.cx, z: C.cz }, { x: 300, z: 20 });
      st.mk = function () { st.f = spawnFoe({ route: st.route, top: 38, hp: 260, label: 'KINGPIN VAN', css: '#ffcc00', look: { color: 0x1c1c22, accent: 0xaa8800, roof: 0x050508, spoiler: false } }); st.f.name = 'KINGPIN'; st.f.hold = true; }; st.mk();
    },
    target: function (st) { return st.f ? { x: st.f.car.x, z: st.f.car.z, r: 10, label: 'KINGPIN', color: 0xffcc00 } : null; },
    sub: function (st) { return st.f.hold ? 'Find the Kingpin van in Stone City' : 'Van armour: ' + Math.max(0, Math.round(st.f.hp / st.f.maxHp * 100)) + '%'; },
    hint: function () { return 'The van is heavy: ram it from behind or the side at speed, again and again. Keep your health up.'; },
    update: function (st) { var f = st.f; foeHoldUntilNear(st, 80, ['KINGPIN', 'You took my stash? Then take my bumper!']); if (f.dead) return true; if (f.rt.finished) { toast('THE KINGPIN ESCAPED. He is back at his lair', 2800, '#ff4433'); removeFoe(f); st.mk(); } return false; },
    done: function () { return false; } };

  var hounds = { id: 'houndHunt', title: 'HOLLOW HOUND HUNT', reward: 900, ch: 3,
    brief: 'Rifts are spitting out Hollow Hounds across Fog City. Hunt down six of them. Ram them at speed: one hit does it. Their teeth hurt.',
    start: function (st) {
      st.need = 6; st.base = G.houndKills || 0; st.killed = 0; st.cd = 0;
      for (var i = 0; i < 4; i++) { var a = i * 1.6 + 0.4; var rp = OW.nearestRoadPoint(P.cx + Math.cos(a) * 110, P.cz + Math.sin(a) * 110) || { x: P.cx, z: P.cz }; var b = spawnHound(rp.x, rp.z); b.keep = true; }
    },
    target: function (st) { var b = BEASTS.filter(function (q) { return !q.dead; })[0]; var best = null, bd = 1e9; BEASTS.forEach(function (q) { if (q.dead) return; var d = Math.hypot(q.x - G.car.x, q.z - G.car.z); if (d < bd) { bd = d; best = q; } }); return best ? { x: best.x, z: best.z, r: 8, label: 'HOUND', color: 0xff3a55 } : null; },
    sub: function (st) { return 'Hollow Hounds down: ' + st.killed + ' / ' + st.need; },
    hint: function () { return 'They hunt you anyway. Drive at them above 30 km/h and keep moving: slow cars get bitten.'; },
    update: function (st, dt) {
      st.cd -= dt; st.killed = (G.houndKills || 0) - st.base;
      if (st.killed + houndsAlive() < st.need && st.cd <= 0) { st.cd = 4; var a = Math.random() * 6.28, rp = OW.nearestRoadPoint(G.car.x + Math.cos(a) * 120, G.car.z + Math.sin(a) * 120) || { x: G.car.x + 100, z: G.car.z }; var b = spawnHound(rp.x, rp.z); b.keep = true; }
      return st.killed >= st.need;
    }, done: function () { return false; } };
  var trP = makeTreasure({ id: 'trPine', title: "THE JESTER'S GAME", city: 'port', reward: 900, ch: 3, shard: 2, color: 0xff6fae,
    brief: 'The Jester will give up the second shard only if you win his treasure game. Three riddles, three digs. Watch out for his balloons.',
    spots: [[140, -100], [-120, 60], [40, 150]],
    clues: ['"I hid a coin where the great wheel turns, but never on the ground that burns."', '"Come play by the arcade glow, where the lights spell out what you owe."', '"Last one, friend, then we are through: dig beneath the water tower view."'],
    after: [['JESTER', 'Hee hee, you found it! Cheater! Try the next one.'], ['JESTER', 'Ooh, you are fun. The last one is the best one.']] });

  var trR = makeTreasure({ id: 'trRaven', title: "THE CROW'S RIDDLES", city: 'iron', reward: 1000, ch: 4, shard: 3, color: 0xb48cff,
    brief: 'The Crow of Raven City guards the third shard and speaks only in riddles. Follow them through the storm.',
    spots: [[100, 100], [-130, -60], [0, -150]],
    clues: ['"Where the ravens gather and the old bell is cracked, the first debt is buried."', '"Beneath the road to the castle, where lightning loves to land."', '"At the cold crossroads, under the highest chimney, the shard is waiting."'],
    after: [['CROW', 'Clever for a driver. The storm likes you. Do not trust it.'], ['CROW', 'Closer now. Mind the thunder.']] });

  var holdT = { id: 'hold', title: 'HOLD THE TEMPLE', reward: 1100, ch: 5,
    brief: "The Oracle's temple is under attack from the old gods themselves. Stay near the temple for 45 seconds while the storm of fire rages.",
    start: function (st) { st.t = 45; st.zone = { x: S.cx + 20, z: S.cz - S.ext - 40 }; G.surge = 1.8; },
    target: function (st) { var d = dist2car(st.zone); return d > 110 ? { x: st.zone.x, z: st.zone.z, r: 110, label: 'TEMPLE', color: 0xffd060 } : null; },
    sub: function (st) { return dist2car(st.zone) > 110 ? 'Get to the temple at the north edge of Titan City' : 'Survive! ' + Math.max(0, Math.ceil(st.t)) + ' s left. Leave the circle and the clock stops.'; },
    timer: function (st) { return dist2car(st.zone) <= 110 ? st.t : null; },
    hint: function () { return 'Keep moving inside the circle and watch the orange rings on the ground. Fireballs land where they flash.'; },
    update: function (st, dt) { if (dist2car(st.zone) <= 110) st.t -= dt; if (st.t <= 0) { G.surge = 1; return true; } return false; }, done: function () { return false; } };
  var trA = makeTreasure({ id: 'trAegis', title: "THE ORACLE'S TRIALS", city: 'sunset', reward: 1200, ch: 5, shard: 4, color: 0xffd060,
    brief: 'The Oracle offers the last shard to whoever solves her three visions.',
    spots: [[-100, 120], [130, -100], [-30, -150]],
    clues: ['"Where the white columns meet the sea wind, the first gift lies in the shade."', '"In the shadow of the golden colossus, the second gift is waiting."', '"Where the old gods\' ships once docked, the last gift greets the tide."'],
    after: [['ORACLE', 'The first vision is true. Go on, mortal.'], ['ORACLE', 'One more, and the Key is whole.']] });

  // ── tag chapters / hints on the reused missions ──
  hold('cash', { ch: 1, hint: function () { return 'Six gold cash bags around downtown. The marker points to the nearest one.'; } });
  hold('tail', { ch: 2, hint: function () { return 'Keep 15 to 150 metres from the courier. Too close and he bolts, too far and you lose him.'; } });
  hold('getaway', { ch: 2, hint: function () { return 'Pick up the crew in Stone City, then shake the cops at the Pay and Spray in Fog City.'; } });
  hold('armored', { ch: 3, hint: function () { return 'Ram the truck until it breaks down. Faster than 50 km/h does the most damage.'; } });
  hold('rally', { ch: 4, hint: function () { return 'Cross the start marker in Raven City, then follow the checkpoints through the tunnel to Punk City.'; } });
  hold('stunts', { ch: 5, hint: function () { return 'Ramps glow gold on the map. Hit them above 56 km/h and keep the nose straight.'; } });
  hold('bank', { ch: 6, hint: function () { return 'Park on the ring at the bank, press E, punch the guard, crack the vault, grab the cash, run.'; } });
  hold('lowlow', { ch: 6, hint: function () { return 'Get inside Club Neon and let the stars fade.'; } });
  hold('bayChase', { ch: 6, hint: function () { return 'He runs the Bay Bridge south. Cut him off or ram him from behind.'; } });
  hold('circuit', { ch: 6, hint: function () { return 'Hit every checkpoint and use nitro on the long straights.'; } });

  // ── chapter intros / outros (narrator + guide) ──
  race1.intro = [
    { narr: ['CHAPTER ONE', 'NEW BLOOD', 'Punk City sells everything: fuel, favours and secrets. Tonight it is selling a story about a broken key.'] },
    { say: ['NOVA', "Hey, driver. I'm NOVA, a nosy little AI riding your dash radio. I'll guide you, nudge you, and occasionally laugh at your driving."] },
    { ask: ['NOVA', 'Press H any time for a hint. How do you want to play this?', [
      { label: 'QUIET AND CLEVER. Hints are free.', set: { style: 'quiet' }, reply: 'Smart. I like quiet. Hints are on me.' },
      { label: 'LOUD AND FAST. +25% cash, hints cost $50.', set: { style: 'loud' }, reply: 'Oh, we are doing this loudly. Rewards go up 25%. Hints are $50 each, I have bills.' }] ] }
  ];
  by.cash.intro = [
    { narr: ['PROLOGUE', 'THE MIDNIGHT KEY', 'You are a driver with a clean record and an empty tank. Beneath Punk City sleeps a vault, and the only thing that opens it is the Midnight Key. Somebody broke it into four shards and scattered them across five cities.'] },
    { say: ['RAZOR', 'Name is Razor. I fix things for people the law does not like. The Viper gang stole the Key from my crew. Every Viper car you see is a soldier who wants you out of the way. Wreck them and I pay a bounty.'] },
    { say: ['NOVA', 'And I am NOVA, your dash AI. Your job: collect cash, earn the shards in the four outer cities, then crack the vault. Each city bites back. Fog City has hounds, Stone City has gangs, Raven City has storms, Titan City has the old gods. Watch the glowing rings on the road.'] },
    { say: ['RAZOR', 'Right now: six cash bags downtown. Money buys fuel and ammo. Finish this job before you leave the car. After that E gets you in and out. F fires, H is a hint. Go.'] }
  ];
  by.tail.intro = [{ narr: ['CHAPTER TWO', 'THE KINGPIN', 'Stone City, where stone eyes watch every avenue. Its lord counts his money in the dark.'] }, { say: ['NOVA', 'Threat report: gangs rule the avenues, they hunt in packs and they ram. Stay mobile. Wreck them for cash.'] }];
  by.houndHunt = hounds; hounds.intro = [{ narr: ['CHAPTER THREE', 'THE HOLLOW', 'Fog City. A small town, a research lab that should have stayed closed, and a thin place in the world.'] }, { say: ['NOVA', 'Alert! Rifts open here. Hounds crawl out of them, fast and hungry, and a trickster they call the Jester plays games with strangers. Ram the hounds, pop nothing you cannot afford.'] }, { say: ['JESTER', 'Ooh, a visitor! Let us play. I have a shard. Do you want to see it?'] }];
  trR.intro = [{ narr: ['CHAPTER FOUR', 'THE STORM', 'Raven City. A castle on black rock, a village of crooked roofs and a storm that has not stopped in years.'] }, { say: ['CROW', 'Visitors, in this weather? I keep the third shard. Ride my riddles through the lightning and I might let you leave.'] }, { say: ['NOVA', 'Lightning and gale winds. If you see a yellow ring, brake or swerve.'] }];
  by.stunts.intro = [{ narr: ['CHAPTER FIVE', 'THE OLD GODS', 'Titan City. Marble temples, golden colossi, and a coast that remembers when the gods walked it.'] }];
  by.bank.intro = [{ narr: ['CHAPTER SIX', 'THE MIDNIGHT KEY', 'Four shards. One vault. One long night.'] },
    { ask: ['NOVA', 'The Key is whole. Razor wants it. But who do you trust with it?', [
      { label: 'RAZOR. He kept his word so far.', set: { trust: 'razor' }, reply: "Razor it is. Let's hope he's as good as his word." },
      { label: 'NO ONE. We keep it ourselves.', set: { trust: 'self' }, reply: 'Bold. Lonely, but bold. I am in.' }] ] }];

  // ── v3.2 inspired-threat missions (threats2.js) ──
  var T2M = makeThreatMissions();
  var WM = makeWalkMissions();
  STORY.walkIntro = ['NOVA', 'Razor is waiting near the downtown plaza. Park close, press E and walk over.', 'RAZOR', 'Good. Now you know the drill.'];
  STORY.courier = ['RAZOR', 'A Viper courier is on foot downtown. Shadow him, do not get closer than five metres, then lift his keycard.', 'RAZOR', 'Keycard copied. Now tail the courier and see where the map goes.'];
  STORY.alley = ['NOVA', 'The Warden left a note on the windshield: an alley in Stone City, midnight. Park and go on foot.', 'THE WARDEN', 'The city is better with fewer Kingpins.'];
  STORY.lab = ['NOVA', 'Dr. Vega says she needs somebody who can walk into the lab. That is you.', 'DR. VEGA', 'Evidence secured. Thank you, driver.'];
  STORY.altar = ['NOVA', 'The Oracle wants the shards placed on the temple altar. Leave the car and walk up the steps.', 'THE ORACLE', 'The altar remembers.'];
  STORY.finale = ['NOVA', 'Razor asked for you at the plaza. Come alone. I do not like this.', 'NOVA', 'It is over. Punk City is yours.'];
  STORY.warden = ['WARDEN', 'You wrecked the Kingpin\'s crews. Now you answer to me.', 'WARDEN', 'Go. Fog City is leaking.'];
  STORY.outbreak = ['SURVIVOR', 'The lab leak is spreading. Clear the Walkers.', 'SURVIVOR', 'Fog City can breathe again. Barely.'];
  STORY.titanFall = ['ORACLE', 'Bring down the Titan.', 'ORACLE', 'The last vision is yours.'];
  // ── ordered campaign ──
  CAMPAIGN.length = 0;
  [by.cash, WM.walkIntro, race1, WM.courier, by.tail, trG, kingpin, T2M.warden, WM.alley, by.getaway, hounds, T2M.outbreak, WM.lab, trP, by.armored, trR, by.rally, by.stunts, holdT, T2M.titanFall, trA, WM.altar, by.bank, by.lowlow, by.bayChase, by.circuit, WM.finale].forEach(function (m) { CAMPAIGN.push(m); });
  // shard rewards on completion
  [trG, trP, trR, trA].forEach(function (m) { m.onComplete = function () { G.story.shards++; triggerDrama('SHARD ' + G.story.shards + ' / 4', 'MIDNIGHT KEY', '', '#ffd060'); storyPlay([{ narr: ['SHARD RECOVERED', G.story.shards + ' OF 4', ['The Kingpin\'s shard is yours.', 'The Jester grins. The second shard is yours.', 'The Crow bows. The third shard is yours.', 'The Oracle smiles. The fourth shard, and the Key, are yours.'][G.story.shards - 1]] }]); }; });
}
var _bcDone = false;
function ensureCampaign() { if (!_bcDone && typeof OW !== 'undefined') { _bcDone = true; buildCampaign(); } }

// ───────── hooks from missions.js ─────────
function storyOnMissionStart(m) {
  ensureCampaign();
  if (m.intro && !G.resuming) { var steps = m.intro; setTimeout(function () { if (G.m && curMission() === m) storyPlay(steps); }, 700); }
}
function storyOnMissionDone(m) { if (m.onComplete) m.onComplete(); }
function storyEnding() {
  var t = G.story && G.story.trust;
  return (t === 'self' ? 'You kept the Midnight Key for yourself. ' : t === 'razor' ? 'You handed the Key to Razor, and he kept his word. ' : '') +
    'Viper is out of the picture, the vault is open and five cities know your name. NOVA signs off: "Best driver I ever rode with. Keep the engine running, there are always more streets to burn."';
}

// ───────── per-frame ─────────
function storyBeforeMission() { storyClearBeasts(); clearBalloons(); if (typeof clearThreats2 === 'function') clearThreats2(); if (G.event) endStreetRace(); G.surge = 1; }
function ctRiftHounds(r) {
  if (!gmLive() || BEASTS.length >= 6) return;
  for (var i = 0; i < 1 + (Math.random() < 0.4 ? 1 : 0); i++) { var a = Math.random() * 6.28; spawnHound(r.x + Math.cos(a) * r.r * 0.6, r.z + Math.sin(a) * r.r * 0.6); }
}
function updateStory(dt) {
  if (!gmLive() || !G.story) return;
  updateBeasts(dt); updateThreats2(dt); updateJester(dt); updateDiscovery(); updatePunkThreats(dt);
  var s = $('shards'); if (s) setT('shards', '◆'.repeat(G.story.shards) + '◇'.repeat(4 - G.story.shards) + '  SHARDS');
}
