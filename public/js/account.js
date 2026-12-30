// ═══════════════════════════════════════════════════════════
// v3.4  ACCOUNT · SAVED GAME · CAR DEALER
//  - username + password (server accounts) or guest (saves in this browser only)
//  - CONTINUE picks the solo story up at the mission you were on
//  - cars are bought at the Tune Shop dealer counter (no more car picker in the menu)
// ═══════════════════════════════════════════════════════════
var ACC = { user: null, token: null, guest: false, hasSave: false, saveT: 0, lastSave: 0, busy: false };
var SAVE_KEY = 'punkcity.save.v1', TOKEN_KEY = 'punkcity.token.v1';

function accMsg(t, bad) { var e = document.getElementById('au-msg'); if (e) { e.textContent = t || ''; e.style.color = bad ? '#ff7788' : '#7dff9a'; } }
function accApi(path, method, body) {
  var o = { method: method || 'GET', headers: { 'content-type': 'application/json' } };
  if (ACC.token) o.headers.authorization = 'Bearer ' + ACC.token;
  if (body) o.body = JSON.stringify(body);
  return fetch(path, o).then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'Server error'); return j; }); });
}

// ───────── what a save holds ─────────
function collectSave() {
  var s = G.story || {};
  return {
    v: 1, name: G.name, money: Math.round(G.money), bank: 0, score: Math.round(G.score), cur: G.m ? G.m.cur : 0, mid: G.m && CAMPAIGN[G.m.cur] ? CAMPAIGN[G.m.cur].id : null,
    owned: G.owned || [0], selCar: G.selCar, upg: G.upg || {}, ammo: G.ammo || 0,
    story: { style: s.style, shards: s.shards, seen: s.seen, trust: s.trust, events: s.events, rumour: s.rumour, vibe: s.vibe, warden: s.warden, end: s.end },
    flags: G.flags, bonus: G.bonus, jumps: G.jumps || {}, kills: G.kills, houndKills: G.houndKills || 0, tod: G.tod,
    car: { x: Math.round(G.car.x), z: Math.round(G.car.z), a: +G.car.a.toFixed(2), fuel: Math.round(G.car.fuel), health: Math.round(G.car.health), nitro: Math.round(G.car.nitro) },
    savedAt: Date.now()
  };
}
function applySave(sv) {
  if (!sv) return false;
  // saves name the mission; older ones only had a number from the 12-mission list
  var old = ['cash', 'walkIntro', 'stunts', 'tail', 'warden', 'getaway', 'outbreak', 'lab', 'trRaven', 'rally', 'titanFall', 'finale'];
  var wanted = sv.mid || old[sv.cur], at = CAMPAIGN.map(function (m) { return m.id; }).indexOf(wanted);
  if (at >= 0) sv = Object.assign({}, sv, { cur: at });
  G.money = (sv.money | 0) + (sv.bank | 0);   // old deposits come back as cash
  G.score = sv.score | 0; G.owned = sv.owned && sv.owned.length ? sv.owned.slice() : [0];
  G.selCar = G.owned.indexOf(sv.selCar) >= 0 ? sv.selCar : 0; G.upg = sv.upg || {}; G.ammo = sv.ammo | 0;
  G.flags = sv.flags || {}; G.bonus = sv.bonus || {}; G.jumps = sv.jumps || {}; G.kills = sv.kills | 0; G.houndKills = sv.houndKills | 0;
  if (sv.tod !== undefined) G.tod = sv.tod;
  var s = G.story; for (var k in (sv.story || {})) if (sv.story[k] !== undefined) s[k] = sv.story[k];
  s.shards = Math.max(0, Math.min(4, s.shards | 0));
  applyUpgrades(); if (W.int && W.int.tune) W.int.tune.refreshLabels();
  setPlayerCar(G.selCar);
  var c = sv.car || {}, car = G.car;
  car.x = c.x !== undefined ? c.x : car.x; car.z = c.z !== undefined ? c.z : car.z; car.a = c.a || 0; car.vx = car.vz = 0;
  car.fuel = Math.max(15, c.fuel || 60); car.health = Math.max(35, c.health || 100); car.nitro = c.nitro === undefined ? 100 : c.nitro;
  G.grace = 4; setCarCameraSnap();
  var n = Math.max(0, Math.min(ML().length - 1, sv.cur | 0));
  G.resuming = true; G.m.cur = n; startMission(); G.resuming = false;
  toast('GAME LOADED — MISSION ' + (n + 1) + ' / ' + ML().length, 2600, '#7dff9a');
  return true;
}
function setPlayerCar(i) {
  var m = CAR_MODELS[i]; G.selCar = i;
  if (G.carMesh) W.root.remove(G.carMesh);
  G.carMesh = buildCarMesh({ color: m.color, accent: m.accent, roof: m.roof, stripe: m.stripe, wedge: m.wedge, glow: m.glow });
  W.root.add(G.carMesh); applyUpgrades();
}

// ───────── saving ─────────
function saveGame(manual) {
  if (G.gm !== 'story' || !G.running || G.over || !G.m) return;
  var sv = collectSave();
  try { localStorage.setItem(SAVE_KEY + (ACC.user ? '.' + ACC.user : '.guest'), JSON.stringify(sv)); } catch (e) { /* private mode */ }
  ACC.lastSave = Date.now();
  if (ACC.user && ACC.token) {
    accApi('/api/save', 'POST', { save: sv }).then(function () { if (manual) toast('GAME SAVED', 1600, '#7dff9a'); })
      .catch(function (e) { if (manual) toast('SAVE FAILED: ' + e.message + ' (kept on this device)', 2600, '#ff4433'); });
  } else if (manual) toast('GAME SAVED ON THIS DEVICE (log in to save online)', 2200, '#7dff9a');
}
function readLocalSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY + (ACC.user ? '.' + ACC.user : '.guest')) || 'null'); } catch (e) { return null; } }

// ───────── title screen flow ─────────
function accShowMenu() {
  var $ = function (id) { return document.getElementById(id); };
  $('auth-box').style.display = 'none'; $('title-btns').style.display = 'flex'; $('mp-lobby').style.display = 'none';
  $('btn-continue').style.display = ACC.hasSave ? 'inline-block' : 'none';
  $('btn-logout').textContent = ACC.guest ? 'BACK' : 'LOG OUT (' + (ACC.user || '').toUpperCase() + ')';
  var ms = $('menu-sum'); ms.textContent = ACC.guest ? 'GUEST — PROGRESS IS SAVED ON THIS DEVICE ONLY' : 'LOGGED IN AS ' + ACC.user.toUpperCase();
  $('mp-name').value = (ACC.user || 'GUEST').toUpperCase();
}
function accGotUser(j) {
  ACC.user = j.user; ACC.token = j.token; ACC.guest = false; ACC.hasSave = !!j.hasSave;
  try { localStorage.setItem(TOKEN_KEY, JSON.stringify({ user: j.user, token: j.token })); } catch (e) {}
  accShowMenu();
}
function accSubmit(path) {
  var $ = function (id) { return document.getElementById(id); };
  var u = $('au-user').value.trim(), p = $('au-pass').value;
  if (!u || !p) { accMsg('Enter a username and password', true); return; }
  accMsg('…'); accApi(path, 'POST', { user: u, pass: p }).then(function (j) { accMsg(''); $('au-pass').value = ''; accGotUser(j); }).catch(function (e) { accMsg(e.message, true); });
}
function startSolo(loadSaved) {
  G.gm = 'story'; G.name = (document.getElementById('mp-name').value || 'PLAYER').toUpperCase();
  G.owned = [0]; G.selCar = 0; G.ammo = 30; G.armorT = 0;
  var sv = null;
  if (loadSaved) {
    if (ACC.user && ACC.token) {
      accApi('/api/save').then(function (j) { sv = j.save && j.save.data; var l = readLocalSave(); if (l && (!sv || (l.savedAt || 0) > (j.save.at || 0))) sv = l; begin(sv); }).catch(function () { begin(readLocalSave()); });
    } else begin(readLocalSave());
  } else begin(null);
  function begin(save) { startGame(); if (save) applySave(save); G.said = {}; }
}

window.addEventListener('load', function () {
  var $ = function (id) { return document.getElementById(id); };
  if (!$('btn-login')) return;
  $('btn-login').addEventListener('click', function () { accSubmit('/api/login'); });
  $('btn-register').addEventListener('click', function () { accSubmit('/api/register'); });
  $('au-pass').addEventListener('keydown', function (e) { if (e.key === 'Enter') accSubmit('/api/login'); });
  $('btn-guest').addEventListener('click', function () { ACC.user = null; ACC.token = null; ACC.guest = true; ACC.hasSave = !!readLocalSave(); accShowMenu(); });
  $('btn-logout').addEventListener('click', function () {
    try { localStorage.removeItem(TOKEN_KEY); } catch (e) {}
    ACC.user = null; ACC.token = null; ACC.guest = false; ACC.hasSave = false;
    $('title-btns').style.display = 'none'; $('auth-box').style.display = 'flex'; $('menu-sum').textContent = '';
  });
  $('btn-solo-play').addEventListener('click', function () { startSolo(false); });
  $('btn-continue').addEventListener('click', function () { startSolo(true); });
  $('btn-mp-open').addEventListener('click', function () { $('title-btns').style.display = 'none'; $('mp-lobby').style.display = 'flex'; });
  $('btn-mp-back').addEventListener('click', function () { $('mp-lobby').style.display = 'none'; $('mp-join-row').style.display = 'none'; $('title-btns').style.display = 'flex'; });
  $('p-save').addEventListener('click', function () { saveGame(true); });
  $('shop-close').addEventListener('click', function () { closeOverlays(); });
  // remembered login
  try {
    var t = JSON.parse(localStorage.getItem(TOKEN_KEY) || 'null');
    if (t && t.token) { ACC.token = t.token; accApi('/api/save').then(function (j) { ACC.user = t.user; ACC.hasSave = !!j.save || !!readLocalSave(); accShowMenu(); }).catch(function () { ACC.token = null; }); }
  } catch (e) {}
  // autosave every 40 s and when the tab is hidden
  setInterval(function () { if (G.running && !G.over && !G.paused && G.gm === 'story' && G.stars === 0) saveGame(false); }, 10000);
  window.addEventListener('pagehide', function () { saveGame(false); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) saveGame(false); });
});
// a new mission is a checkpoint
var _accMC = null;
function accCheckpoint() { if (G.gm === 'story' && G.m && _accMC !== G.m.cur) { _accMC = G.m.cur; if (G.m.cur > 0) saveGame(false); } }

// ───────── car dealer ─────────
function buildCarShop() {
  var g = document.getElementById('shop-grid'), h = '';
  document.getElementById('shop-cash').textContent = 'CASH  $' + G.money;
  G.owned = G.owned || [0];
  CAR_MODELS.forEach(function (m, i) {
    var own = G.owned.indexOf(i) >= 0, cur = G.selCar === i;
    h += '<div class="sh-card" style="border-color:' + m.css + ';color:' + m.css + '">' + carSvg(m) + '<b>' + m.name + '</b><small>' + (m.info || '') + '</small><small>TOP ×' + m.perf.top.toFixed(2) + ' · ACCEL ×' + m.perf.acc.toFixed(2) + '</small>' +
      (cur ? '<button class="mp-btn" disabled>DRIVING</button>' : own ? '<button class="mp-btn gold" data-sel="' + i + '">DRIVE THIS</button>' : '<button class="mp-btn" data-buy="' + i + '">BUY $' + m.price + '</button>') + '</div>';
  });
  g.innerHTML = h;
  Array.prototype.forEach.call(g.querySelectorAll('button[data-buy],button[data-sel]'), function (b) {
    b.addEventListener('click', function () {
      var buy = b.getAttribute('data-buy'), i = +(buy !== null ? buy : b.getAttribute('data-sel'));
      if (buy !== null) { if (G.money < CAR_MODELS[i].price) { toast('Need $' + CAR_MODELS[i].price, 1600, '#ff4433'); return; } G.money -= CAR_MODELS[i].price; G.owned.push(i); playCoin(); toast(CAR_MODELS[i].name + ' IS YOURS', 2000, '#ffcc00'); }
      var keep = { fuel: G.car.fuel, health: G.car.health };
      setPlayerCar(i); G.car.fuel = Math.max(keep.fuel, 50); G.car.health = 100;
      buildCarShop(); saveGame(false);
    });
  });
}
function openCarShop() { toggleOverlay('shop-ov'); }
