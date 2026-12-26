// ═══════════════════════════════════════════════════════════
// v3.4  CITY LOOK — wet neon roads and weather, matched to the reference art
//   Punk City: wet neon streets + light drizzle   Fog City: purple storm   Stone City: heavy rain
//   Raven City: cold rain, purple glow            Titan City: bright, dry, blue sky
// ═══════════════════════════════════════════════════════════
function texWetAsphalt(cols, rep) {
  return canvasTex(256, 256, function (x, w, h) {
    x.fillStyle = '#0e0e15'; x.fillRect(0, 0, w, h);
    for (var i = 0; i < 3200; i++) { var v = 12 + Math.floor(Math.random() * 12); x.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 6) + ')'; x.fillRect(Math.random() * w, Math.random() * h, Math.random() * 3 + 1, Math.random() * 2 + 1); }
    // puddles that mirror neon: soft coloured ellipses with a bright core and a long vertical streak
    var P = [[50, 60, 46, 15], [180, 40, 36, 12], [120, 150, 54, 17], [210, 200, 40, 13], [40, 220, 34, 11]];
    P.forEach(function (p, k) {
      var c = cols[k % cols.length];
      x.save(); x.translate(p[0], p[1]); x.scale(1, p[3] / p[2]);
      var g = x.createRadialGradient(0, 0, 0, 0, 0, p[2]); g.addColorStop(0, c + '5a'); g.addColorStop(0.45, c + '24'); g.addColorStop(1, c + '00');
      x.fillStyle = g; x.beginPath(); x.arc(0, 0, p[2], 0, 6.2832); x.fill(); x.restore();
      var sg = x.createLinearGradient(0, p[1], 0, p[1] + 60); sg.addColorStop(0, c + '30'); sg.addColorStop(1, c + '00');
      x.fillStyle = sg; x.fillRect(p[0] - 2, p[1], 4, 60);
    });
  }, [rep || 24, rep || 24]);
}

// ───────── rain ─────────
var RN = { mesh: null, arr: null, attr: null, n: 900, k: 0, ready: false };
var RAIN_BY_CITY = { punk: 0.22, port: 0.4, chrome: 1, iron: 0.85, sunset: 0 };
function initRain() {
  RN.ready = true;
  RN.arr = new Float32Array(RN.n * 6);
  for (var i = 0; i < RN.n; i++) { var o = i * 6, x = (Math.random() - 0.5) * 70, y = Math.random() * 38, z = (Math.random() - 0.5) * 70; RN.arr[o] = x; RN.arr[o + 1] = y; RN.arr[o + 2] = z; RN.arr[o + 3] = x - 0.18; RN.arr[o + 4] = y + 1.5; RN.arr[o + 5] = z - 0.1; }
  RN.attr = new THREE.BufferAttribute(RN.arr, 3);
  var g = new THREE.BufferGeometry(); g.setAttribute('position', RN.attr);
  RN.mesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x9fb4d8, transparent: true, opacity: 0.0, fog: false, depthWrite: false }));
  RN.mesh.frustumCulled = false; RN.mesh.visible = false; W.scene.add(RN.mesh);
}
function updateRain(dt) {
  if (!W.camera || !W.scene) return;
  if (!RN.ready) initRain();
  var c = (typeof themeCityAt === 'function') ? themeCityAt(W.camera.position.x, W.camera.position.z) : null;
  var want = c ? (RAIN_BY_CITY[c.id] || 0) : (Math.abs(W.camera.position.x) < 360 && Math.abs(W.camera.position.z) < 360 ? RAIN_BY_CITY.punk : 0);
  RN.k += (want - RN.k) * Math.min(1, dt * 1.5);
  var on = RN.k > 0.03; RN.mesh.visible = on; if (!on) return;
  RN.mesh.material.opacity = 0.14 + RN.k * 0.32;
  var cam = W.camera.position; RN.mesh.position.set(cam.x, cam.y - 8, cam.z);
  var a = RN.arr, fall = 34 * dt, cnt = Math.floor(RN.n * Math.min(1, 0.25 + RN.k * 0.9));
  for (var i = 0; i < RN.n; i++) {
    var o = i * 6; a[o + 1] -= fall; a[o + 4] -= fall;
    if (a[o + 1] < -2) { var y = 36 + Math.random() * 4, x = (Math.random() - 0.5) * 70, z = (Math.random() - 0.5) * 70; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = x - 0.18; a[o + 4] = y + 1.5; a[o + 5] = z - 0.1; }
    if (i >= cnt) { a[o + 4] = a[o + 1]; }                       // zero-length streaks for the unused drops
  }
  RN.attr.needsUpdate = true;
}
