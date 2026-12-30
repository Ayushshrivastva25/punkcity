// ══ safe places: no lightning, zombies, demodogs or gangs inside bank, garage, petrol, shop, armory or safehouse ══
(function () {
  var R = 24, spots = null, hp = null;
  function list() {
    if (!spots) {
      spots = instList().map(function (q) { return [q.x, q.z]; });
      Object.keys(PLACES).forEach(function (k) { spots.push([PLACES[k].cx, PLACES[k].cz]); });
      OW.OUTPOSTS.forEach(function (o) { spots.push([o.x, o.z]); });
    }
    return spots;
  }
  function zone(x, z) { var L = list(); for (var i = 0; i < L.length; i++) if (Math.hypot(x - L[i][0], z - L[i][1]) < R) return L[i]; return null; }
  window.inSafeZone = function (x, z) { return !!zone(x, z); };
  var dmg = applyDamage;
  applyDamage = function () { if (G.gm === 'story' && zone(G.car.x, G.car.z)) return; return dmg.apply(this, arguments); };
  // anything hostile that wanders in is put back on the edge
  function keepOut(o, mesh) {
    var s = zone(o.x, o.z); if (!s) return;
    var dx = o.x - s[0], dz = o.z - s[1], d = Math.hypot(dx, dz); if (d < 0.1) { dx = 1; d = 1; }
    o.x = s[0] + dx / d * (R + 0.5); o.z = s[1] + dz / d * (R + 0.5);
    if (mesh) { mesh.position.x = o.x; mesh.position.z = o.z; }
  }
  function sweep() {
    if (G.gm !== 'story') return;
    (typeof ZOMBS !== 'undefined' ? ZOMBS : []).forEach(function (q) { keepOut(q, q.mesh); });
    (typeof BEASTS !== 'undefined' ? BEASTS : []).forEach(function (b) { keepOut(b, b.mesh); });
    (G.foes || []).forEach(function (f) { if (f.gang || f.dirg) { keepOut(f.car, f.mesh); } });
    if (typeof CT !== 'undefined' && CT.strikes) for (var i = CT.strikes.length - 1; i >= 0; i--) {
      var s = CT.strikes[i]; if (!zone(s.x, s.z)) continue;
      [s.ring, s.col].forEach(function (m) { if (m && m.parent) m.parent.remove(m); }); CT.strikes.splice(i, 1);
    }
    var me = G.walk || G.car;
    if (typeof WK !== 'undefined') { if (zone(me.x, me.z) && hp !== null && WK.hp < hp) WK.hp = hp; hp = WK.hp; }
  }
  var inst = instInteract;   // wanted? the garage works as the Pay'n'Spray
  instInteract = function (q, kmh) { if (q.kind === 'garage' && G.stars > 0) return null; return inst(q, kmh); };
  var w = updateWalk; updateWalk = function (dt) { w(dt); sweep(); };
})();
