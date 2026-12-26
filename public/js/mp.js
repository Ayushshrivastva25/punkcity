// ═══════════════════════════════════════════════
// MULTIPLAYER — lobby, remote cars, round clock and results for ROLE HEIST (2 to 5 players).
// The role tasks themselves live in heist_client.js; the rules are checked on the server (heist.js).
// ═══════════════════════════════════════════════
var mp = { socket: null, active: false, mode: 'heist', code: null, myId: null, players: {}, remotes: {}, hidden: false, role: null, start: null, info: null, ended: false, lbT: 0, host: false };
var ROLE_INFO = {
  thief:    { name: 'THIEF',    css: '#ff4466', car: 3, desc: 'Rob banks and shops in all five cities until you hold $12,000. Police hunt you.' },
  police:   { name: 'POLICE',   css: '#4d88ff', car: 0, desc: 'Find the hidden thief and stay within 32 m of him for 8 seconds in total.' },
  merchant: { name: 'MERCHANT', css: '#ffcc00', car: 4, desc: 'Pick up parcels and deliver them across the cities. Earn $9,000.' },
  queen:    { name: 'QUEEN',    css: '#ff44cc', car: 5, desc: 'Find all 12 hidden gems spread across the five cities.' },
  man:      { name: 'THE MAN',  css: '#00ffcc', car: 1, desc: 'Bounty hunter. Take down 5 marked convoys, one after another.' }
};

function mpSetInside(b) { mp.hidden = !!b; }
function setupMpHud() { show('mp-hud', mp.active, 'block'); }
function mpErr(m) { var e = $('mp-error'); if (e) e.textContent = m || ''; }

// ───────── socket wiring ─────────
function mpConnect() {
  if (mp.socket) return true;
  if (typeof io === 'undefined') { mpErr('Multiplayer server not reachable'); return false; }
  var s = mp.socket = io();
  s.on('connect', function () { mp.myId = s.id; });
  s.on('roomCreated', function (code) { mp.code = code; mp.host = true; mpShowWaiting(); });
  s.on('joinOK', function (code, ci, players) { mp.code = code; mp.players = players; mp.host = false; mpShowWaiting(); mpRenderPlayers(); });
  s.on('joinFail', mpErr); s.on('startFail', mpErr);
  s.on('roomUpdate', function (players) { mp.players = players; mpRenderPlayers(); });
  s.on('roomClosed', function () { location.reload(); });
  s.on('gameStart', mpOnGameStart);
  s.on('playerMoved', mpRemoteUpdate);
  s.on('playerLeft', function (id) { mpRemoteRemove(id); delete mp.players[id]; });
  s.on('countdown', mpOnCountdown);
  s.on('hView', function (v) { if (typeof heistOnView === 'function') heistOnView(v); });
  s.on('hRes', function (r) { if (typeof heistOnRes === 'function') heistOnRes(r); });
  s.on('hEvent', function (e) { toast(e.txt, 3200, e.color || '#fff'); playTone(520, 0.12, 'square', 0.05); });
  s.on('hFx', function (e) { if (typeof heistOnFx === 'function') heistOnFx(e); });
  s.on('hEnd', mpOnEnd);
  return true;
}
function mpShowWaiting() {
  ['title-btns', 'mp-lobby', 'mp-join-row', 'menu-sum', 'title-help', 'auth-box'].forEach(function (id) { var e = $(id); if (e) e.style.display = 'none'; });
  $('mp-waiting').style.display = 'flex'; $('mp-room-code').textContent = mp.code; mpErr('');
  var t = $('mp-mode-tag'); t.style.color = '#ffcc00';
  t.innerHTML = 'ROLE HEIST · 15 MIN ROUND<br><small style="opacity:.7;letter-spacing:.12em">2 players: Thief + Police · 3: + Merchant · 4: + Queen · 5: + The Man</small>';
}
function mpRenderPlayers() {
  var h = '', n = Object.keys(mp.players).length;
  Object.keys(mp.players).forEach(function (id) { var p = mp.players[id]; h += '<div class="mp-player-row"><div class="mp-player-dot" style="background:' + p.color + '"></div><span>' + Core.escapeHtml(p.name) + (id === mp.myId ? ' (YOU)' : '') + '</span></div>'; });
  h += '<div style="opacity:.6;margin-top:.4em;letter-spacing:.12em">' + n + ' / 5 PLAYERS' + (n < 2 ? ' — NEED AT LEAST 2' : '') + '</div>';
  $('mp-players-list').innerHTML = h;
}

function mpOnGameStart(players, info) {
  mp.players = players; mp.info = info; mp.active = true; mp.ended = false;
  mp.role = players[mp.myId] ? players[mp.myId].role : null;
  mp.start = (info.starts && info.starts[mp.myId]) || null;
  G.gm = 'heist'; G.selCar = (ROLE_INFO[mp.role] || ROLE_INFO.man).car; G.ammo = 30; G.owned = [G.selCar];
  document.body.classList.remove('gm-story', 'gm-heist'); document.body.classList.add('gm-heist');
  startGame();
  G.money = 600; G.story = { shards: 0, seen: {}, style: 'steady', trust: 0, events: {} }; G.surge = 1;
  if (typeof heistStart === 'function') heistStart(info);
  G.freeze = true; mpBigText('YOU ARE THE ' + (ROLE_INFO[mp.role] || { name: '?' }).name, 2800);
  mpStartLoops();
}
function mpBigText(txt, ms) {
  var e = $('countdown'); e.textContent = txt; e.style.display = 'block';
  if (ms) setTimeout(function () { if (e.textContent === txt) e.style.display = 'none'; }, ms);
}
function mpOnCountdown(n) {
  if (n > 0) { mpBigText(String(n), 0); playTone(440, 0.12, 'square', 0.05); }
  else { G.freeze = false; mp.t0 = performance.now(); mpBigText('GO!', 900); playTone(880, 0.3, 'square', 0.06); }
}
function mpStartLoops() {
  if (mp._loop) return;
  mp._loop = setInterval(function () {
    if (!mp.socket || !G.car || !G.running) return;
    var c = G.car;
    mp.socket.emit('playerMove', { x: c.x, z: c.z, angle: c.a, vx: c.vx, vz: c.vz, hidden: mp.hidden, model: G.selCar });
  }, 100);
}

// per-frame (car mode): role task logic
function mpModeUpdate(dt) { if (mp.active && !mp.ended && typeof heistUpdate === 'function') heistUpdate(dt); }

function mpEndScreen(title, sub, listHtml) {
  mp.ended = true; G.running = false; G.over = true; stopSiren(); updateEngineSound(0, 0, false);
  $('countdown').style.display = 'none';
  $('mp-win-name').textContent = title; $('mp-win-sub').textContent = sub || ''; $('mp-win-list').innerHTML = listHtml || '';
  $('mp-winner').classList.add('show');
}
function mpOnEnd(r) {
  var medals = ['🥇', '🥈', '🥉'], me = r.winner === mp.myId;
  var h = (r.board || []).map(function (b, i) { var ri = ROLE_INFO[b.role] || {}; return '<div style="color:' + (b.id === r.winner ? '#ffcc00' : '#fff') + '">' + (medals[i] || (i + 1) + '.') + ' ' + Core.escapeHtml(b.name) + ' — <span style="color:' + (ri.css || '#fff') + '">' + (ri.name || b.role) + '</span> ' + b.pct + '%' + (b.money ? ' · $' + b.money : '') + '</div>'; }).join('');
  if (!r.winner) mpEndScreen('TIME IS UP', 'NOBODY FINISHED THEIR TASK. FINAL STANDINGS:', h);
  else mpEndScreen(me ? 'YOU WIN!' : (r.winnerName || 'SOMEONE') + ' WINS!', (r.reason || '') + (me ? '' : ' — YOU DID NOT FINISH FIRST'), h);
}

// car wrecked in the heist: lose a few seconds, get put back on the nearest road
function mpWrecked() { mpRespawn(); toast('WRECKED — BACK ON THE ROAD', 1800, '#ff4433'); }
function mpRespawn() {
  var c = G.car, p = OW.nearestRoadPoint(c.x, c.z);
  if (p) { c.x = p.x; c.z = p.z; c.a = p.a || c.a; } else if (mp.start) { c.x = mp.start.x; c.z = mp.start.z; c.a = mp.start.a; }
  c.vx = c.vz = c.w = 0; c.health = 100; G.grace = 3; setCarCameraSnap();
}

// ───────── HUD hooks used by missions.js when G.gm != 'story' ─────────
function mpHudInfo() { return (typeof heistHudInfo === 'function') ? heistHudInfo() : { title: '', sub: '' }; }
function mpTarget() { return (typeof heistTarget === 'function') ? heistTarget() : null; }
function mpTimer() { return (typeof heistTimer === 'function') ? heistTimer() : null; }
function mpMissionDone() {}

// ───────── remote players ─────────
function mpRemoteUpdate(id, d) {
  if (!G.built || !W.root) return;
  var r = mp.remotes[id];
  if (!r) {
    var pl = mp.players[id] || { name: d.name || 'PLAYER', color: '#ffffff' }, ri = ROLE_INFO[d.role] || ROLE_INFO.man, m = CAR_MODELS[ri.car] || CAR_MODELS[0];
    var mesh = d.role === 'police' ? buildCarMesh({ police: true, color: 0x15204a, accent: 0x0a0a18, roof: 0x0a0a14 }) : buildCarMesh({ wedge: m.wedge, glow: m.glow, color: m.color, accent: m.accent, roof: m.roof, stripe: m.stripe });
    W.root.add(mesh);
    var lb = document.createElement('div'); lb.className = 'other-label'; lb.style.color = ri.css; lb.style.borderColor = ri.css; lb.textContent = pl.name + ' · ' + ri.name; document.body.appendChild(lb);
    r = mp.remotes[id] = { mesh: mesh, car: Core.makeCar(d.x, d.z, d.angle), label: lb, color: ri.css, hidden: false, tx: d.x, tz: d.z, ta: d.angle, role: d.role };
    r.car.x = d.x; r.car.z = d.z;
  }
  r.tx = d.x; r.tz = d.z; r.ta = d.angle; r.hidden = !!d.hidden; r.car.vx = d.vx || 0; r.car.vz = d.vz || 0;
}
function mpRemoteRemove(id) {
  var r = mp.remotes[id]; if (!r) return;
  W.root.remove(r.mesh); if (r.label.parentNode) r.label.parentNode.removeChild(r.label); delete mp.remotes[id];
}
function mpUpdateRemotes(dt) {
  var ids = Object.keys(mp.remotes); if (!ids.length) return;
  var show = G.running && G.mode === 'car' && !G.paused, v = new THREE.Vector3(), t = G.t;
  ids.forEach(function (id) {
    var r = mp.remotes[id], c = r.car, k = 1 - Math.exp(-12 * dt);
    c.x += (r.tx - c.x) * k; c.z += (r.tz - c.z) * k; c.a += Core.angDiff(c.a, r.ta) * k;
    c.vf = c.vx * Math.sin(c.a) + c.vz * Math.cos(c.a); c.vl = 0;
    r.mesh.visible = !r.hidden;
    syncCarMesh(r.mesh, c, dt, W.dayF === undefined ? 0 : 1 - W.dayF);
    if (r.role === 'police' && r.mesh.userData.sirenL) { var on = Math.floor(t * 6) % 2 === 0; r.mesh.userData.sirenL.material.color.setHex(on ? 0xff1100 : 0x330000); r.mesh.userData.sirenR.material.color.setHex(on ? 0x0022ff : 0x000033); }
    var ok = show && !r.hidden;
    if (ok) { v.set(c.x, 3.6, c.z).project(W.camera); ok = v.z < 1; }
    r.label.style.display = ok ? 'block' : 'none';
    if (ok) { r.label.style.left = ((v.x * 0.5 + 0.5) * VW) + 'px'; r.label.style.top = ((-v.y * 0.5 + 0.5) * VH) + 'px'; }
  });
}
function mpCollide(dt) {
  for (var id in mp.remotes) {
    var r = mp.remotes[id]; if (r.hidden || G.grace > 0) continue;
    var rel = Core.collideCars(G.car, r.car, 1, 2.5);
    if (rel > 0 && G.car.hitCD <= 0) {
      G.car.hitCD = 0.25;
      var dmg = Core.crashDamage(rel, G.P.armor) * 0.7;
      if (dmg > 0) applyDamage(dmg, rel); else if (rel > 3) playBump(0.25);
    }
  }
}
function mpDrawMarkers(ctx, P, r) {
  for (var id in mp.remotes) { var q = mp.remotes[id]; if (q.hidden) continue; var p = P(q.car.x, q.car.z); ctx.fillStyle = q.color; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.fill(); }
}
function mpUpdateHud() {
  if (!mp.active) return;
  var now = performance.now(); if (now - mp.lbT < 400) return; mp.lbT = now;
  var v = (typeof HZ !== 'undefined') ? HZ.view : null, h = '';
  $('mp-hud').firstElementChild.textContent = 'ROLE HEIST · STANDINGS';
  if (v && v.board) h = v.board.map(function (b) { var ri = ROLE_INFO[b.role] || {}; return '<div class="mh-row"><div class="mh-dot" style="background:' + b.color + '"></div><span class="mh-name">' + Core.escapeHtml(b.name) + (b.id === mp.myId ? ' ★' : '') + '</span><span style="color:' + ri.css + '">' + (ri.name || '') + '</span><b>' + b.pct + '%</b></div>'; }).join('');
  $('mp-lb-rows').innerHTML = h;
}

window.addEventListener('load', function () {
  if (!$('btn-create-room')) return;
  $('btn-create-room').addEventListener('click', function () { var n = ($('mp-name').value || 'PLAYER').toUpperCase(); G.name = n; if (mpConnect()) mp.socket.emit('createRoom', { name: n }); });
  $('btn-show-join').addEventListener('click', function () { $('mp-join-row').style.display = 'flex'; });
  $('btn-join-room').addEventListener('click', function () { var n = ($('mp-name').value || 'PLAYER').toUpperCase(), c = ($('mp-code-input').value || '').toUpperCase().trim(); if (!c) { mpErr('Enter a room code'); return; } G.name = n; if (mpConnect()) mp.socket.emit('joinRoom', { name: n, code: c }); });
  $('btn-mp-start').addEventListener('click', function () { if (mp.socket) mp.socket.emit('startGame', { roomCode: mp.code }); });
  $('btn-mp-leave').addEventListener('click', function () { if (mp.socket) mp.socket.emit('leaveRoom'); location.reload(); });
});
