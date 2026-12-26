// ═══════════════════════════════════════════════════════════
// SOLO HOOKS (plan v4.1): STYLE METER and SHARD POWERS
//   Style: drifts, jumps and near misses build points and a multiplier up to x5. After 3 s without style the combo banks:
//          cash and nitro. A crash wipes it.
//   Shard powers (keys 1-4, one per shard you own, 60 s cooldown each):
//          1 RAM    next solid hit wrecks a target and you take no damage for 1.5 s
//          2 GHOST  chasers lose you for 5 s
//          3 SIGHT  enemies and stashes show on the minimap for 10 s
//          4 SHIELD no damage for 3 s
// ═══════════════════════════════════════════════════════════
var STY = { pts: 0, mult: 1, idle: 0, last: 0, hp: 100, el: null, bank: 0 };
var PW = { cd: [0, 0, 0, 0], ramT: 0, ghostT: 0, sightT: 0, shieldT: 0, k: [false, false, false, false] };
var PW_DEF = [{ n: 'RAM', c: '#ff6644' }, { n: 'GHOST', c: '#b0b0ff' }, { n: 'SIGHT', c: '#ffd060' }, { n: 'SHIELD', c: '#00d8ff' }];

function styleReset() { STY.pts = 0; STY.mult = 1; STY.idle = 0; STY.hp = G.car ? G.car.health : 100; PW.cd = [0, 0, 0, 0]; PW.ramT = PW.ghostT = PW.sightT = PW.shieldT = 0; G.pw = PW; if (PW.bar) PW.bar.innerHTML = ''; if (STY.el) STY.el.style.opacity = 0; }
function styleAdd(p) { STY.pts += p; STY.idle = 0; STY.mult = Math.min(5, 1 + Math.floor(STY.pts / 150)); }
function styleBankNow() {
  if (STY.pts < 40) { STY.pts = 0; STY.mult = 1; return; }
  var cash = Math.round(STY.pts * STY.mult * 0.2), nit = STY.mult * 4;
  G.money += cash; G.score += cash; G.car.nitro = Math.min(100, G.car.nitro + nit);
  if (STY.mult >= 2) triggerDrama('STYLE x' + STY.mult, '+$' + cash, '+' + nit + ' NITRO', '#ff44cc'); else toast('STYLE +$' + cash, 1200, '#ff44cc');
  STY.pts = 0; STY.mult = 1;
}
function styleUi() {
  if (!STY.el) { var e = document.createElement('div'); e.id = 'style-meter'; e.style.cssText = 'position:fixed;left:50%;top:21%;transform:translateX(-50%);z-index:5;font:900 22px sans-serif;letter-spacing:3px;color:#ff44cc;text-shadow:0 0 12px #ff44cc;pointer-events:none;opacity:0;transition:opacity .25s;text-align:center'; document.body.appendChild(e); STY.el = e; }
  if (!PW.bar) { var b = document.createElement('div'); b.id = 'pw-bar'; b.style.cssText = 'position:fixed;left:12px;bottom:92px;z-index:5;font:700 12px sans-serif;letter-spacing:1px;pointer-events:none;display:flex;gap:6px'; document.body.appendChild(b); PW.bar = b; }
}
function updateStyle(dt) {
  if (!G.car || G.gm !== 'story' || G.over) return;
  styleUi();
  var car = G.car, sp = Math.hypot(car.vx, car.vz), i;
  if (G.mode === 'car' && !G.walk && !G.freeze) {
    // crash wipes the combo
    if (car.health < STY.hp - 2.5 && STY.pts > 0) { STY.pts = 0; STY.mult = 1; toast('COMBO LOST', 900, '#ff5544'); }
    STY.hp = car.health;
    if (sp > 10) {                                                        // drift: velocity far from the heading
      var vel = Math.atan2(car.vx, car.vz), slip = Math.abs(Core.angDiff(car.a, vel));
      if (slip > 0.35 && slip < 1.9) styleAdd(dt * (20 + sp));
    }
    if (G.jump) styleAdd(dt * 45);
    if (sp > 20) {                                                        // near misses with chasers and cops
      var nm = (G.foes || []).map(function (f) { return f.car && !f.dead ? f : null; }).concat((G.cops || []).map(function (c) { return c; }));
      nm.forEach(function (f) { if (!f || !f.car) return; var d = Math.hypot(f.car.x - car.x, f.car.z - car.z); if (d > 2.6 && d < 5.5 && (f.nm || 0) < G.t) { f.nm = G.t + 3; styleAdd(70); toast('NEAR MISS', 700, '#ff44cc'); } });
    }
    STY.idle += dt; if (STY.pts > 0 && STY.idle > 3) styleBankNow();
  }
  if (STY.el) { STY.el.style.opacity = STY.pts > 0 ? 1 : 0; STY.el.innerHTML = 'STYLE x' + STY.mult + '<br><span style="font-size:14px;color:#fff">' + Math.round(STY.pts) + ' pts</span>'; }
  // powers
  var own = G.story ? G.story.shards : 0;
  for (i = 0; i < 4; i++) {
    PW.cd[i] = Math.max(0, PW.cd[i] - dt);
    var kd = !!keys[String(i + 1)]; if (kd && !PW.k[i]) usePower(i, own); PW.k[i] = kd;
  }
  PW.ramT = Math.max(0, PW.ramT - dt); PW.ghostT = Math.max(0, PW.ghostT - dt); PW.sightT = Math.max(0, PW.sightT - dt); PW.shieldT = Math.max(0, PW.shieldT - dt);
  if (PW.ramT > 0) {                                                       // RAM: first solid contact wrecks the target
    (G.foes || []).forEach(function (f) {
      if (PW.ramT <= 0 || f.dead || !f.car || f.hp <= 0) return;
      if (Math.hypot(f.car.x - car.x, f.car.z - car.z) < 5.4 && sp > 9) { f.hp = 0; f.dead = true; f.mesh.userData.wreckedAt = G.t; if (f.onDeath) f.onDeath(f); toast('RAMMED!', 1200, '#ff6644'); cameraShake(0.5, 0.4); PW.ramT = 0; PW.shieldT = Math.max(PW.shieldT, 1.5); }
    });
  }
  if (PW.bar) {
    var h = '', set = false;
    for (i = 0; i < 4; i++) if (i < own) { var on = [PW.ramT, PW.ghostT, PW.sightT, PW.shieldT][i] > 0, c = PW.cd[i];
      h += '<span style="padding:4px 8px;border:1px solid ' + PW_DEF[i].c + ';border-radius:4px;background:rgba(0,0,0,.55);color:' + (c > 0 && !on ? '#777' : PW_DEF[i].c) + '">' + (i + 1) + ' ' + PW_DEF[i].n + (on ? ' ACTIVE' : (c > 0 ? ' ' + Math.ceil(c) + 's' : ' READY')) + '</span>'; }
    PW.bar.innerHTML = h;
  }
}
function usePower(i, own) {
  if (i >= own || PW.cd[i] > 0 || G.mode !== 'car' || G.walk) return;
  PW.cd[i] = 60;
  if (i === 0) { PW.ramT = 8; toast('RAM READY: HIT SOMETHING', 2200, PW_DEF[0].c); }
  if (i === 1) { PW.ghostT = 5; toast('GHOST: THEY LOST YOU', 2000, PW_DEF[1].c); }
  if (i === 2) { PW.sightT = 10; toast('SIGHT: ENEMIES REVEALED', 2000, PW_DEF[2].c); }
  if (i === 3) { PW.shieldT = 3; toast('SHIELD UP', 1600, PW_DEF[3].c); }
  playTone(420 + i * 120, 0.2, 'triangle', 0.06);
}
