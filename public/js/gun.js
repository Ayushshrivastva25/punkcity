// ═══════════════════════════════════════════════════════════
// v3.4  GUN — F to fire straight ahead (car or on foot). Ammo is bought at gas stations and garages.
// Hits: Hollow Hounds, Walkers, wreckable foes (gangs, vans), on-foot thugs, and anything a mode registers in GUNX.
// ═══════════════════════════════════════════════════════════
var GUN = { cd: 0, tr: null, trT: 0, hud: null, btn: null };
var GUNX = [];                         // extra targets: functions returning [{x,z,r,hit:function()}]
var AMMO_PACK = 30, AMMO_PRICE = 60, AMMO_MAX = 120;

function gunCandidates() {
  var out = [];
  BEASTS.forEach(function (b) { if (!b.dead) out.push({ x: b.x, z: b.z, r: 1.9, hit: function () { b.dead = true; b.dieT = 0; G.score += 40; G.money += 30; G.houndKills = (G.houndKills || 0) + 1; toast('HOUND DOWN  +$30', 800, '#ff3a55'); } }); });
  if (typeof ZOMBS !== 'undefined') ZOMBS.forEach(function (z) { if (!z.dead) out.push({ x: z.x, z: z.z, r: 1.7, hit: function () { z.hp = (z.hp || 1) - 1; if (z.hp <= 0 || z.hp === undefined) { z.dead = true; z.dieT = 0; G.zKills = (G.zKills || 0) + 1; G.score += 15; G.money += 12; toast('WALKER DOWN  +$12', 600, '#9be37a'); } } }); });
  G.foes.forEach(function (f) { if (!f.dead && f.hp > 0) out.push({ x: f.car.x, z: f.car.z, r: 3.2, hit: function () { f.hp -= 24; f.boost = 1; if (f.hp <= 0) { f.hp = 0; f.dead = true; f.mesh.userData.wreckedAt = G.t; if (f.onDeath) f.onDeath(f); toast(((f.label && f.name) || 'TARGET') + ' WRECKED!', 1400, '#ff8844'); } } }); });
  if (typeof WK !== 'undefined') WK.guards.forEach(function (g) { if (!g.dead) out.push({ x: g.x, z: g.z, r: 1.2, hit: function () { g.hp -= 2; if (g.hp <= 0) { g.dead = true; g.rm = 3; g.mesh.rotation.x = -Math.PI / 2; toast('KNOCKED OUT', 800, '#ffcc00'); } } }); });
  GUNX.forEach(function (fn) { fn().forEach(function (t) { out.push(t); }); });
  return out;
}
function fireGun() {
  if (!G.running || G.paused || G.over || G.gm === 'race') return;
  if (GUN.cd > 0) return;
  if ((G.ammo | 0) <= 0) { toast('OUT OF AMMO. BUY MORE AT A GAS STATION OR GARAGE', 1800, '#ff4433'); GUN.cd = 0.5; return; }
  G.ammo--; GUN.cd = 0.17;
  var ox, oz, a;
  if (G.walk) { ox = G.walk.x; oz = G.walk.z; a = G.walk.yaw; } else { ox = G.car.x; oz = G.car.z; a = G.car.a; }
  var dx = Math.sin(a), dz = Math.cos(a), best = null, bt = G.walk ? 32 : 70;
  if (!G.walk) { ox += dx * 2.2; oz += dz * 2.2; }
  gunCandidates().forEach(function (t) {
    var rx = t.x - ox, rz = t.z - oz, along = rx * dx + rz * dz; if (along < 0 || along > bt) return;
    var lat = Math.abs(rx * dz - rz * dx); if (lat > t.r) return;
    if (!best || along < best.along) best = { t: t, along: along };
  });
  var len = best ? best.along : bt;
  if (!GUN.tr) { GUN.tr = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1), new THREE.MeshBasicMaterial({ color: 0xffee88 })); W.scene.add(GUN.tr); }
  var oy = G.walk ? G.walk.y + 1.25 : (G.carMesh && G.carMesh.position ? G.carMesh.position.y : 0) + 0.9;
  GUN.tr.position.set(ox + dx * len / 2, oy, oz + dz * len / 2); GUN.tr.rotation.y = a; GUN.tr.scale.set(1, 1, len); GUN.tr.visible = true; GUN.trT = 0.07;
  playTone(220, 0.05, 'square', 0.05);
  if (G.walk && G.walk.punch !== undefined) G.walk.punch = 0.15;
  if (best) best.t.hit();
}
function updateGun(dt) {
  GUN.cd = Math.max(0, GUN.cd - dt);
  if (GUN.tr && GUN.trT > 0) { GUN.trT -= dt; if (GUN.trT <= 0) GUN.tr.visible = false; }
  if (GUN.hud) { var show = G.running && G.gm !== 'race'; GUN.hud.style.display = show ? 'block' : 'none'; var t = '🔫 ' + (G.ammo | 0); if (GUN.hud.textContent !== t) GUN.hud.textContent = t; GUN.hud.style.color = (G.ammo | 0) > 0 ? '#ffee88' : '#ff4433'; }
}
function buyAmmo() {
  if ((G.ammo | 0) >= AMMO_MAX) { toast('AMMO FULL', 1200, '#00d8ff'); return; }
  if (G.money < AMMO_PRICE) { toast('Need $' + AMMO_PRICE, 1600, '#ff4433'); return; }
  G.money -= AMMO_PRICE; G.ammo = Math.min(AMMO_MAX, (G.ammo | 0) + AMMO_PACK); playCoin(); triggerDrama('AMMO', '+' + AMMO_PACK + ' ROUNDS', '-$' + AMMO_PRICE, '#ffee88');
}
window.addEventListener('load', function () {
  var h = document.createElement('div'); h.id = 'hammo';
  h.style.cssText = 'position:fixed;left:calc(var(--sl,0px) + 14px);top:calc(var(--st,0px) + 142px);z-index:6;font:bold 15px Orbitron,Arial,sans-serif;color:#ffee88;text-shadow:0 0 6px #000;display:none;pointer-events:none';
  document.body.appendChild(h); GUN.hud = h;
  var b = document.createElement('button'); b.id = 't-fire'; b.textContent = 'FIRE';
  b.style.cssText = 'position:fixed;right:calc(var(--sr,0px) + 120px);bottom:70px;z-index:7;width:64px;height:64px;border-radius:50%;border:2px solid #ffee88;background:#000a;color:#ffee88;font:bold 12px Orbitron,Arial,sans-serif;display:none';
  b.addEventListener('pointerdown', function (e) { e.preventDefault(); fireGun(); });
  document.body.appendChild(b); GUN.btn = b;
  setInterval(function () { b.style.display = (document.body.classList.contains('touch') && G.running && G.mode === 'car' && G.gm !== 'race') ? 'block' : 'none'; }, 500);
  document.addEventListener('keydown', function (e) { if (e.key && e.key.toLowerCase() === 'f' && !e.repeat) fireGun(); });
});
