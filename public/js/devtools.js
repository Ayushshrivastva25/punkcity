// ═══════════════════════════════════════════════
// DEV — debug overlay (F3) + quality presets (F4)
// Ideas taken from the City Racing study: a live stats HUD (active objects, colliders, draw
// calls, triangles) and a Video settings struct (Details / Distance / Traffic) that drives LOD.
// ═══════════════════════════════════════════════
var Dev = (function () {
  var PRESETS = {
    low:    { pr: 1,   far: 650,  fog: 0.0019, peds: 30 },
    medium: { pr: 1.5, far: 900,  fog: 0.0014, peds: 50 },
    high:   { pr: 2,   far: 1100, fog: 0.0011, peds: 70 }
  };
  var ORDER = ['low', 'medium', 'high'];
  var D = { level: 'high', on: false, el: null, acc: 0, frames: 0, fps: 0, ms: 0 };

  function load() { try { var v = localStorage.getItem('pc_quality'); if (PRESETS[v]) D.level = v; } catch (e) {} }
  function save() { try { localStorage.setItem('pc_quality', D.level); } catch (e) {} }
  D.q = function () { return PRESETS[D.level]; };

  D.apply = function () {
    var q = D.q();
    if (typeof W === 'undefined' || !W.renderer) return;
    W.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pr));
    W.renderer.setSize(window.innerWidth, window.innerHeight, false);
    if (W.camera) { W.camera.far = q.far; W.camera.updateProjectionMatrix(); }
    if (W.fog) W.fog.density = q.fog;
    if (typeof CD !== 'undefined') CD.clouds.forEach(function (c) { c.visible = D.level !== 'low'; });   // cheapest quality drops the cloud layer
    // pedestrians: show only the first N (cheap LOD, no respawn needed)
    if (typeof G !== 'undefined' && G.peds) G.peds.forEach(function (p, i) { if (p.mesh) p.mesh.visible = i < q.peds; });
  };
  D.cycle = function () {
    D.level = ORDER[(ORDER.indexOf(D.level) + 1) % ORDER.length]; save(); D.apply();
    D.label();
    if (typeof toast === 'function') toast('GRAPHICS: ' + D.level.toUpperCase(), 1500, '#00ffcc');
  };
  D.label = function () { var b = document.getElementById('p-quality'); if (b) b.textContent = 'GRAPHICS: ' + D.level.toUpperCase(); };
  D.init = function () {
    load(); D.label();
    var qb = document.getElementById('p-quality'); if (qb) qb.addEventListener('click', D.cycle);
    if (typeof window.addEventListener === 'function') window.addEventListener('keydown', function (e) {
      if (e.key === 'F3') { e.preventDefault(); D.on = !D.on; if (D.el) D.el.style.display = D.on ? 'block' : 'none'; }
      else if (e.key === 'F4') { e.preventDefault(); D.cycle(); }
    });
  };
  D.frame = function (dt) {
    D.frames++; D.acc += dt; D.ms = D.ms * 0.9 + dt * 1000 * 0.1;
    if (D.acc < 0.5) return;
    D.fps = D.frames / D.acc; D.frames = 0; D.acc = 0;
    if (!D.applied && W.renderer) { D.applied = true; D.apply(); }
    if (typeof G !== 'undefined' && G.running && !G.paused && D.fps > 0) {                    // plan 8.2: under 45 FPS for 5 s steps the quality down one level
      D.low = D.fps < 45 ? (D.low || 0) + 0.5 : 0;
      if (D.low >= 5 && D.level !== 'low') { D.low = 0; D.level = ORDER[Math.max(0, ORDER.indexOf(D.level) - 1)]; D.apply(); D.label(); if (typeof toast === 'function') toast('LOW FPS: GRAPHICS SET TO ' + D.level.toUpperCase(), 2200, '#ff8844'); }
    }
    if (!D.on) return;
    if (!D.el) {
      D.el = document.createElement('pre');
      D.el.style.cssText = 'position:fixed;left:6px;top:6px;z-index:99;margin:0;padding:6px 8px;background:rgba(0,0,0,.6);color:#0f8;font:11px/1.35 monospace;pointer-events:none;white-space:pre';
      document.body.appendChild(D.el);
    }
    var info = (W.renderer && W.renderer.info) || { render: {} };
    var vis = 0; if (G.peds) G.peds.forEach(function (p) { if (p.mesh && p.mesh.visible) vis++; });
    D.el.textContent =
      'FPS ' + D.fps.toFixed(0) + '  frame ' + D.ms.toFixed(1) + ' ms  sim ' + (G.simMs || 0).toFixed(2) + ' ms\n' +
      'draw calls ' + (info.render.calls || 0) + '  tris ' + (info.render.triangles || 0) + '\n' +
      'colliders ' + (W.cols ? W.cols.length : 0) + '  cops ' + (G.cops ? G.cops.length : 0) + '  peds ' + vis + '/' + (G.peds ? G.peds.length : 0) + '\n' +
      'speed ' + (G.car ? (Math.hypot(G.car.vx, G.car.vz) * Core.KMH).toFixed(0) : 0) + ' km/h  mode ' + G.mode + '\n' +
      'quality ' + D.level + '  (F3 stats · F4 quality)';
  };
  return D;
})();
