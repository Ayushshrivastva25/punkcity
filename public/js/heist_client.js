// ═══════════════════════════════════════════════════════════
// ROLE HEIST — client side: role tasks, HUD text, and the five city threats of the shared map.
//   Punk City   POLICE CRACKDOWN   heat spikes: cops everywhere (not for the police player)
//   Fog City    DEMODOGS + FOG     rift hounds (city_themes) and sudden fog banks
//   Titan City  THUNDER + TITANS   lightning strikes and the roaming Titan (city_themes / threats2)
//   Raven City  CROWS + MOVING ROADS   crow flocks that dive at you, barriers that swap every 40 s
//   Stone City  GANGS + BLACKOUT   armed gangs (city_themes) and city-wide blackouts
// ═══════════════════════════════════════════════════════════
var HZ = { blocks: [], slowT: 0, qHeld: false, role: null, intro: null, view: null, hold: 0, busy: 0, fogCur: 0, fogLast: 0, fogT: 40, fogOn: 0, crows: [], crowT: 15, bars: [], barT: 25, barSet: 0, barWarn: false, black: 0, blackOn: 0, blackT: 50, crackT: 45, manFoe: null, manIdx: -1, manT: 0, gemT: 0, zone: null, el: null, last: {} };
var CITY_OBJ = function (id) { return id === 'punk' ? OW.MAIN : OW.CITIES.filter(function (c) { return c.id === id; })[0]; };
var CITY_NAME = { punk: 'PUNK CITY', port: 'FOG CITY', chrome: 'STONE CITY', iron: 'RAVEN CITY', sunset: 'TITAN CITY' };

function heistStart(info) {
  HZ.role = mp.role; HZ.intro = info.intro || {}; HZ.view = null; HZ.hold = 0; HZ.busy = 0; HZ.manFoe = null; HZ.manIdx = -1; HZ.manT = 0; HZ.zone = null;
  HZ.fogCur = HZ.fogLast = 0; HZ.fogT = 35 + Math.random() * 20; HZ.fogOn = 0; HZ.crowT = 12; HZ.barT = 25; HZ.blackT = 40 + Math.random() * 20; HZ.blackOn = 0; HZ.black = 0; HZ.crackT = 40;
  HZ.crows.forEach(function (c) { W.root.remove(c.mesh); }); HZ.crows = []; HZ.blocks = []; HZ.slowT = 0;
  hazEnsure();
}
function hazEnsure() {
  if (HZ.root === W.root) return; HZ.root = W.root; HZ.crows = []; HZ.bars = [];
  if (!HZ.el) {
    var e = document.createElement('div'); e.id = 'hz-black';
    e.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;z-index:4;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 62%,rgba(0,0,0,0) 6%,rgba(0,0,0,.97) 30%)';
    document.body.appendChild(e); HZ.el = e;
  }
  if (!HZ.gunx) GUNX.push(function () { return HZ.crows.filter(function (c) { return !c.dead; }).map(function (c) { return { x: c.x, z: c.z, r: 2.6, hit: function () { c.dead = true; c.dieT = 0; G.money += 10; toast('CROW DOWN', 600, '#b070ff'); } }; }); });
  HZ.gunx = true;
  heistBuildBarriers();
}

// shared by solo mode: fog banks, crows, shifting roads and blackouts run in the open world whenever the story is live
function hazUpdate(dt) { if (!G.car || G.gm === 'heist') return; hazEnsure(); heistThreats(dt); }

// ───────── server messages ─────────
function heistOnView(v) { HZ.view = v; }
function heistOnRes(r) {
  HZ.busy = 0;
  var res = r.res || {};
  if (!res.ok) { if (res.why && res.why !== 'too far') toast(String(res.why).toUpperCase(), 1500, '#ff8844'); return; }
  playCoin();
  if (r.k === 'loot') { G.money += Math.round(res.got * 0.15); triggerDrama(res.what + ' ROBBED', '+$' + res.got, 'POLICE HAVE BEEN ALERTED (' + res.alarm + 's)', '#ff4466'); }
  else if (r.k === 'pick') toast('PARCEL LOADED. DELIVER IT!', 2000, '#ffcc00');
  else if (r.k === 'drop') { G.money += Math.round(res.got * 0.15); triggerDrama('DELIVERED', '+$' + res.got, '', '#ffcc00'); }
  else if (r.k === 'gem') triggerDrama('GEM FOUND', res.gems + ' / 12', '', '#ff44cc');
  else if (r.k === 'kill') triggerDrama('TARGET DOWN', 'CONTRACT ' + res.idx + ' / 5', '+$' + res.bounty, '#00ffcc');
}
function heistSend(k, id, idx) { if (!mp.socket) return; HZ.busy = 1.6; mp.socket.emit('hAct', { k: k, id: id, idx: idx }); }

// ───────── targets ─────────
function heistTargets() {
  var v = HZ.view, out = [], i;
  if (!v) return out;
  if (HZ.role === 'thief') {
    var cd = {}; (v.cd || []).forEach(function (c) { cd[c[0]] = c[1]; });
    (HZ.intro.banks || []).forEach(function (b) { if (!cd[b.id]) out.push({ id: b.id, x: b.x, z: b.z, label: 'BANK +$2,000', color: 0xff4466, secs: 4, text: 'HOLD E — ROB THE BANK', k: 'loot' }); });
    (HZ.intro.shops || []).forEach(function (b) { if (!cd[b.id]) out.push({ id: b.id, x: b.x, z: b.z, label: 'SHOP +$450', color: 0xffaa44, secs: 2.2, text: 'HOLD E — ROB THE SHOP', k: 'loot' }); });
  } else if (HZ.role === 'merchant' && v.job) {
    var j = v.job;
    if (j.stage === 0) out.push({ id: j.id, x: j.from.x, z: j.from.z, label: 'PICK UP PARCEL', color: 0xffcc00, secs: 1.4, text: 'HOLD E — LOAD THE PARCEL', k: 'pick' });
    else out.push({ id: j.id, x: j.to.x, z: j.to.z, label: 'DELIVER +$' + j.pay, color: 0x00ff88, secs: 1.4, text: 'HOLD E — DELIVER (+$' + j.pay + ')', k: 'drop' });
  } else if (HZ.role === 'queen' && v.gems) {
    v.gems.forEach(function (g) { out.push({ id: g[0], x: g[1], z: g[2], label: 'GEM', color: 0xff44cc, secs: 0, text: '', k: 'gem', auto: true }); });
  } else if (HZ.role === 'police' && v.thief) {
    out.push({ id: 'thief', x: v.thief.x, z: v.thief.z, label: 'THIEF (' + v.thief.left + 's)', color: 0xff3344, k: 'none' });
  }
  return out;
}
function heistNearest(list) {
  var best = null, bd = 1e9; list.forEach(function (t) { var d = Math.hypot(t.x - G.car.x, t.z - G.car.z); if (d < bd) { bd = d; best = t; } });
  if (best) best.dist = bd; return best;
}
function heistTarget() {
  if (!HZ.view || G.freeze) return null;
  if (HZ.role === 'man') {
    if (HZ.manFoe && !HZ.manFoe.dead && G.foes.indexOf(HZ.manFoe) >= 0) return { x: HZ.manFoe.car.x, z: HZ.manFoe.car.z, r: 10, label: HZ.view.contract ? HZ.view.contract.name : 'TARGET', color: 0xff3344 };
    var c = HZ.view.contract && CITY_OBJ(HZ.view.contract.city); return c ? { x: c.cx, z: c.cz, r: 30, label: CITY_NAME[c.id] || '', color: 0x00ffcc } : null;
  }
  var t = heistNearest(heistTargets());
  return t ? { x: t.x, z: t.z, r: 12, label: t.label, color: t.color } : null;
}
function heistTimer() { return (HZ.view && !G.freeze) ? HZ.view.t : null; }
function heistHudInfo() { var o = heistHudInfo0(); if (o) o.sub = (o.sub ? o.sub + '  |  ' : '') + heistHudTail(); return o; }
function heistHudInfo0() {
  var v = HZ.view, r = ROLE_INFO[HZ.role] || { name: '' };
  if (!v) return { title: r.name, sub: r.desc || '' };
  var m = '$' + v.money.toLocaleString();
  if (HZ.role === 'thief') return { title: 'THIEF · ' + m + ' / $12,000', sub: v.revealed ? 'POLICE CAN SEE YOU RIGHT NOW. MOVE!' : (v.policeNear !== null && v.policeNear < 220 ? 'POLICE ' + v.policeNear + ' m AWAY' : 'Rob banks (+$2,000) and shops (+$450). The alarm shows your position.') };
  if (HZ.role === 'police') return { title: 'POLICE · ARREST ' + Math.round(v.arrest * 100) + '%', sub: v.thief ? 'THIEF SPOTTED — STAY WITHIN 32 m!' : 'Thief is hidden. Next radio ping in ' + v.nextPing + 's. Watch for bank alarms.' };
  if (HZ.role === 'merchant') return { title: 'MERCHANT · ' + m + ' / $9,000', sub: v.job ? (v.job.stage === 0 ? 'Pick up the parcel in ' + (CITY_NAME[v.job.from.city] || '') : 'Deliver to ' + (CITY_NAME[v.job.to.city] || '') + ' for +$' + v.job.pay) : '' };
  if (HZ.role === 'queen') { var n = 12 - (v.gems ? v.gems.length : 12), t = heistNearest(heistTargets()); return { title: 'QUEEN · GEMS ' + n + ' / 12', sub: t ? 'Nearest gem ' + Math.round(t.dist) + ' m away' : '' }; }
  if (HZ.role === 'man') return { title: 'THE MAN · TARGET ' + Math.min(5, v.idx + 1) + ' / 5', sub: v.contract ? v.contract.name + ' in ' + (CITY_NAME[v.contract.city] || '') + (v.wait > 0 ? ' (contract opens in ' + v.wait + 's)' : '') : '' };
  return { title: '', sub: '' };
}
function heistHudTail() { var v = HZ.view; return v ? (v.mid ? 'MIDNIGHT PHASE. ' : '') + 'Q: ' + (XNAME[HZ.role] || '') + (v.xcd > 0 ? ' (' + v.xcd + 's)' : ' READY') : ''; }

// ───────── cross-role ability (Q) ─────────
var XNAME = { thief: 'JAM THE NEXT PING', police: 'ROADBLOCK', merchant: 'SPIKE STRIP ($300)', queen: 'FALSE MARKER', man: 'SEND A GANG WAVE' };
function heistAbility() {
  if (!HZ.view || !mp.socket || HZ.view.xcd > 0) { if (HZ.view && HZ.view.xcd > 0) toast('ABILITY RECHARGING: ' + HZ.view.xcd + 's', 1200, '#ff8844'); return; }
  var car = G.car, d = { x: 0, z: 0 };
  if (HZ.role === 'police') { d.x = car.x + Math.sin(car.a) * 70; d.z = car.z + Math.cos(car.a) * 70; }
  else if (HZ.role === 'queen') { var a = Math.random() * 6.28; d.x = car.x + Math.cos(a) * 260; d.z = car.z + Math.sin(a) * 260; }
  mp.socket.emit('hX', d);
}
function heistOnFx(e) {
  if (e.k === 'block') {
    var m = new THREE.Mesh(new THREE.BoxGeometry(12, 2.6, 3), new THREE.MeshBasicMaterial({ color: 0xff3344 })), y = OW.groundY(e.x, e.z) || 0;
    m.position.set(e.x, y + 1.3, e.z); W.root.add(m); HZ.blocks.push({ x: e.x, z: e.z, hx: 6, hz: 1.5, life: e.life, mesh: m });
    toast('POLICE ROADBLOCK ' + Math.round(Math.hypot(e.x - G.car.x, e.z - G.car.z)) + ' m AWAY', 2200, '#ff3344');
  } else if (e.k === 'spike') { HZ.slowT = e.secs; toast('SPIKE STRIP! YOUR CAR IS SLOWED', 2200, '#ff8844'); playTone(160, 0.3, 'sawtooth', 0.06); }
  else if (e.k === 'wave') { var C = themeCityAt(G.car.x, G.car.z) || OW.MAIN; for (var i = 0; i < (e.n || 3); i++) ctSpawnGang(C); toast('THE MAN SENT A GANG WAVE AFTER YOU!', 2600, '#ff8844'); }
}
function heistBlocks(dt) {
  for (var i = HZ.blocks.length - 1; i >= 0; i--) {
    var b = HZ.blocks[i]; b.life -= dt; if (b.life <= 0) { W.root.remove(b.mesh); HZ.blocks.splice(i, 1); continue; }
    var car = G.car, dx = car.x - b.x, dz = car.z - b.z, px = b.hx + 2 - Math.abs(dx), pz = b.hz + 2 - Math.abs(dz);
    if (px > 0 && pz > 0) { if (px < pz) { car.x += dx >= 0 ? px : -px; car.vx = -car.vx * 0.3; } else { car.z += dz >= 0 ? pz : -pz; car.vz = -car.vz * 0.3; } }
  }
  if ((HZ.slowT || 0) > 0) { HZ.slowT -= dt; var f = Math.max(0, 1 - 2.5 * dt); G.car.vx *= f; G.car.vz *= f; }
}
// minimap: leaders (70%+ of their goal) and roadblocks
function heistMapMarks(ctx, P, full, S) {
  if (!HZ.view || G.gm !== 'heist') return;
  (HZ.view.leaders || []).forEach(function (l) { var p = P(l.x, l.z), ri = ROLE_INFO[l.role] || {}; ctx.fillStyle = ri.css || '#ffcc00'; ctx.font = 'bold ' + (full ? S * 0.025 : S * 0.07) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', p[0], p[1]); });
  (HZ.view.blocks || []).forEach(function (b) { var p = P(b.x, b.z); ctx.fillStyle = '#ff3344'; ctx.fillRect(p[0] - 4, p[1] - 2, 8, 4); });
}

// ───────── per frame ─────────
function heistUpdate(dt) {
  if (!HZ.view || G.freeze || G.over) return;
  HZ.busy = Math.max(0, HZ.busy - dt);
  var car = G.car, kmh = Math.hypot(car.vx, car.vz) * Core.KMH, list = heistTargets(), z = null, i;
  // zone: closest target I can act on right now
  for (i = 0; i < list.length; i++) { var t = list[i], d = Math.hypot(t.x - car.x, t.z - car.z); if (d < (t.auto ? 9 : 14)) { z = t; break; } }
  HZ.zone = z;
  if (z && z.auto) { if (!HZ.busy) heistSend(z.k, z.id); }
  else if (z && z.k !== 'none') {
    if (kmh > 24) { G.interact = { text: 'SLOW DOWN — ' + z.label, act: null }; HZ.hold = 0; }
    else {
      var held = keys['e'] || IN.actHeld;
      HZ.hold = held ? HZ.hold + dt : Math.max(0, HZ.hold - dt * 2);
      G.interact = { text: z.text, short: 'HOLD', hold: true, act: function () {} }; G.holdProg = Math.min(1, HZ.hold / z.secs);
      if (HZ.hold >= z.secs && !HZ.busy) { HZ.hold = 0; heistSend(z.k, z.id); }
    }
  } else { HZ.hold = 0; if (G.holdProg) G.holdProg = 0; }
  if (HZ.role === 'man') heistMan(dt);
  var qd = !!keys['q']; if (qd && !HZ.qHeld) heistAbility(); HZ.qHeld = qd;
  heistBlocks(dt);
  heistThreats(dt * (HZ.view.mid ? 1.6 : 1));
}
function heistMan(dt) {
  var v = HZ.view, c = v.contract; if (!c) return;
  if (HZ.manIdx !== v.idx) { HZ.manIdx = v.idx; HZ.manFoe = null; HZ.manT = 0; }
  HZ.manT -= dt;
  var alive = HZ.manFoe && !HZ.manFoe.dead && G.foes.indexOf(HZ.manFoe) >= 0;
  if (alive || HZ.manT > 0 || v.wait > 0 || v.idx >= 5) return;
  var city = CITY_OBJ(c.city); if (!city || Math.max(Math.abs(car().x - city.cx), Math.abs(car().z - city.cz)) > city.ext + 120) return;
  HZ.manT = 2.5;
  var f = ctSpawnGang(city, 'boss'); if (!f) return;
  f.name = f.label = c.name; f.hp = c.hp; f.msn = true; var idx = v.idx;
  f.onDeath = function () { heistSend('kill', 'm', idx); };
  HZ.manFoe = f;
  comm('DISPATCH', c.name + ' is on the move in ' + (CITY_NAME[c.city] || '') + '. Wreck the convoy.', 3200);
}
function car() { return G.car; }

// ───────── city threats ─────────
function heistThreats(dt) {
  var c = themeCityAt(G.car.x, G.car.z), id = c ? c.id : (Math.max(Math.abs(G.car.x), Math.abs(G.car.z)) < OW.MAIN.ext ? 'punk' : null);
  // Fog City: sudden fog banks
  if (id === 'port') {
    HZ.fogT -= dt;
    if (HZ.fogT <= 0) { HZ.fogT = 45 + Math.random() * 25; HZ.fogOn = 16; toast('FOG BANK ROLLING IN — SLOW DOWN OR TAKE ANOTHER ROUTE', 3000, '#c9a8ff'); }
  }
  HZ.fogOn = Math.max(0, HZ.fogOn - dt);
  var wf = HZ.fogOn > 0 ? 0.017 : 0; HZ.fogCur += (wf - HZ.fogCur) * Math.min(1, dt * 0.9);
  if (W.fog) { W.fog.density = Math.max(0.0004, W.fog.density + HZ.fogCur - HZ.fogLast); HZ.fogLast = HZ.fogCur; }
  // Stone City: blackout
  if (id === 'chrome') {
    HZ.blackT -= dt;
    if (HZ.blackT <= 0) { HZ.blackT = 55 + Math.random() * 30; HZ.blackOn = 13; toast('BLACKOUT! THE POWER GRID IS DOWN', 2600, '#ff4455'); playTone(90, 0.5, 'sawtooth', 0.06); }
  }
  HZ.blackOn = Math.max(0, HZ.blackOn - dt);
  var wb = HZ.blackOn > 0 ? 1 : 0; HZ.black += (wb - HZ.black) * Math.min(1, dt * (wb ? 6 : 1.4));
  if (HZ.el) HZ.el.style.opacity = HZ.black.toFixed(2);
  // Punk City: police crackdown
  if (id === 'punk' && G.gm === 'heist' && mp.role !== 'police') {
    HZ.crackT -= dt;
    if (HZ.crackT <= 0) { HZ.crackT = 55; if (G.gm !== 'story' && G.stars < 2) { setStars(2); triggerDrama('CRACKDOWN', 'POLICE ROADBLOCKS ACROSS PUNK CITY', '', '#4d88ff'); } }
  } else HZ.crackT = Math.max(HZ.crackT, 20);
  // Raven City: crows + moving roads
  if (id === 'iron') {
    HZ.crowT -= dt;
    if (HZ.crowT <= 0 && HZ.crows.length < 4) { HZ.crowT = 16 + Math.random() * 10; for (var k = 0; k < 4; k++) heistCrow(); toast('A MURDER OF CROWS! SHOOT THEM (F) OR OUTRUN THEM', 2800, '#b070ff'); }
  }
  heistCrows(dt);
  heistBarriers(dt, id === 'iron');
}
function heistCrow() {
  var a = G.car.a + (Math.random() - 0.5) * 2.4, d = 90 + Math.random() * 30, g = new THREE.Group(), blk = new THREE.MeshBasicMaterial({ color: 0x0b0b12 });
  var body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 1.1), blk), wl = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.5), blk), wr = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.06, 0.5), blk);
  wl.position.x = -0.7; wr.position.x = 0.7; g.add(body); g.add(wl); g.add(wr); W.root.add(g);
  HZ.crows.push({ mesh: g, wl: wl, wr: wr, x: G.car.x + Math.sin(a) * d, z: G.car.z + Math.cos(a) * d, y: 9, vx: 0, vz: 0, t: Math.random() * 6, life: 22, cd: 0, dead: false, dieT: 0 });
}
function heistCrows(dt) {
  for (var i = HZ.crows.length - 1; i >= 0; i--) {
    var c = HZ.crows[i], m = c.mesh;
    if (c.dead) { c.dieT += dt; c.y -= dt * 12; m.position.set(c.x, Math.max(0.2, c.y), c.z); m.rotation.z += dt * 6; if (c.dieT > 1.2) { W.root.remove(m); HZ.crows.splice(i, 1); } continue; }
    c.life -= dt; c.t += dt; c.cd -= dt;
    var dx = G.car.x - c.x, dz = G.car.z - c.z, d = Math.hypot(dx, dz) || 1, sp = c.life > 0 ? 24 : 18, tx = c.life > 0 ? dx / d : -dx / d, tz = c.life > 0 ? dz / d : -dz / d;
    c.x += (tx * sp + Math.sin(c.t * 3 + i) * 5) * dt; c.z += (tz * sp + Math.cos(c.t * 2.6 + i) * 5) * dt;
    c.y += ((d < 22 ? 2.2 : 8) + Math.sin(c.t * 4) * 1.2 - c.y) * Math.min(1, dt * 2);
    m.position.set(c.x, c.y, c.z); m.rotation.y = Math.atan2(tx, tz) + Math.PI; var fl = Math.sin(c.t * 22) * 0.7; c.wl.rotation.z = fl; c.wr.rotation.z = -fl;
    if (c.life > 0 && d < 3.2 && c.cd <= 0) { c.cd = 0.8; applyDamage(3 + Math.random() * 2, 6); cameraShake(0.2, 0.2); G.car.vx *= 0.97; G.car.vz *= 0.97; playTone(700, 0.05, 'square', 0.03); }
    if (c.life < -8 || d > 400) { W.root.remove(m); HZ.crows.splice(i, 1); }
  }
}

// moving roads (Raven City): two sets of barriers; the active set swaps every 40 s after a 5 s warning
function heistBuildBarriers() {
  HZ.bars.forEach(function (b) { W.root.remove(b.mesh); }); HZ.bars = [];
  var c = CITY_OBJ('iron'); if (!c) return;
  var n = 0;
  [-90, 0, 90].forEach(function (v) { [-45, 45].forEach(function (mid) {
    [[c.cx + mid, c.cz + v, 1.6, 9], [c.cx + v, c.cz + mid, 9, 1.6]].forEach(function (p) {
      var mesh = new THREE.Mesh(new THREE.BoxGeometry(p[2] * 2, 3.2, p[3] * 2), new THREE.MeshBasicMaterial({ color: 0xff2a4a, transparent: true, opacity: 0.55 }));
      var y = OW.groundY(p[0], p[1]) || 0; mesh.position.set(p[0], y + 1.6, p[1]); W.root.add(mesh);
      HZ.bars.push({ x: p[0], z: p[1], hx: p[2], hz: p[3], set: n++ % 2, mesh: mesh });
    });
  }); });
}
function heistBarriers(dt, inCity) {
  HZ.barT -= dt;
  if (HZ.barT <= 5 && !HZ.barWarn) { HZ.barWarn = true; if (inCity) toast('THE ROADS ARE SHIFTING…', 2200, '#ff2a4a'); }
  if (HZ.barT <= 0) { HZ.barT = 40; HZ.barSet = 1 - HZ.barSet; HZ.barWarn = false; if (inCity) { toast('ROADS HAVE CHANGED — REMEMBER THE NEW ROUTE', 2600, '#ffcc00'); cameraShake(0.25, 0.5); } }
  var pulse = 0.5 + 0.2 * Math.sin(G.t * (HZ.barWarn ? 14 : 3));
  HZ.bars.forEach(function (b) {
    var on = b.set === HZ.barSet; b.mesh.visible = on || HZ.barWarn;
    b.mesh.material.opacity = on ? (HZ.barWarn ? pulse : 0.55) : pulse * 0.4;
    if (!on || !inCity) return;
    var car = G.car, dx = car.x - b.x, dz = car.z - b.z, px = b.hx + 2 - Math.abs(dx), pz = b.hz + 2 - Math.abs(dz);
    if (px > 0 && pz > 0) {
      if (px < pz) { car.x += (dx >= 0 ? px : -px); car.vx = -car.vx * 0.3; } else { car.z += (dz >= 0 ? pz : -pz); car.vz = -car.vz * 0.3; }
      var sp = Math.hypot(car.vx, car.vz); if (sp > 6 && car.hitCD <= 0) { car.hitCD = 0.4; applyDamage(4, 8); playBump(0.4); }
    }
  });
}
