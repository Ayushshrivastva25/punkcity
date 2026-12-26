// ═══════════════════════════════════════════════
// FX — driving feel: skid marks, tyre smoke, nitro flames, hit flash, speed vignette.
// Everything is pooled (no per-frame allocation, no per-particle materials left behind).
// ═══════════════════════════════════════════════
var Fx = (function () {
  var F = { ready: false, hurt: 0, skidI: 0, acc: 0, smokeAcc: 0, speedOp: -1, hurtOp: -1 };
  var MAX_SKID = 600, SMOKE_N = 56, FLAME_N = 36;
  var dummy = null, skid = null, smoke = [], flame = [];

  function sprite(tex, additive, r, g, b) {
    var m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: 0, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    if (m.color && m.color.setRGB) m.color.setRGB(r, g, b);
    var s = new THREE.Sprite(m); s.visible = false; W.root.add(s);
    return { s: s, life: 0, max: 1, vx: 0, vy: 0, vz: 0, s0: 1, s1: 1, a: 1 };
  }
  function spawn(pool, x, y, z, vx, vy, vz, life, s0, s1, a) {
    for (var i = 0; i < pool.length; i++) {
      var p = pool[i]; if (p.life > 0) continue;
      p.life = p.max = life; p.vx = vx; p.vy = vy; p.vz = vz; p.s0 = s0; p.s1 = s1; p.a = a;
      p.s.position.set(x, y, z); p.s.visible = true; return;
    }
  }
  function tick(pool, dt, grow) {
    for (var i = 0; i < pool.length; i++) {
      var p = pool[i]; if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.s.visible = false; p.s.material.opacity = 0; continue; }
      var k = 1 - p.life / p.max;                              // 0 → 1 over the particle's life
      p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt;
      var sz = p.s0 + (p.s1 - p.s0) * k; p.s.scale.set(sz, sz, 1);
      p.s.material.opacity = p.a * (grow ? (1 - k) * (1 - k) : 1 - k);
    }
  }

  F.init = function () {
    dummy = new THREE.Object3D();
    var g = new THREE.PlaneGeometry(0.55, 1.7); g.rotateX(-Math.PI / 2);
    skid = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0x060608, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), MAX_SKID);
    skid.frustumCulled = false;
    dummy.scale.set(0, 0, 0); dummy.updateMatrix();
    for (var i = 0; i < MAX_SKID; i++) skid.setMatrixAt(i, dummy.matrix);
    W.root.add(skid);
    var soft = texGlow(255, 255, 255), hot = texGlow(255, 150, 40);
    for (i = 0; i < SMOKE_N; i++) smoke.push(sprite(soft, false, 0.78, 0.78, 0.8));
    for (i = 0; i < FLAME_N; i++) flame.push(sprite(hot, true, 1, 0.7, 0.3));
    F.ready = true;
  };

  F.hit = function (dmg) { F.hurt = Math.min(1, Math.max(F.hurt, 0.35 + dmg / 30)); };
  F.reset = function () {
    F.hurt = 0; F.acc = 0;
    if (!F.ready) return;
    smoke.concat(flame).forEach(function (p) { p.life = 0; p.s.visible = false; });
    dummy.scale.set(0, 0, 0); dummy.updateMatrix();
    for (var i = 0; i < MAX_SKID; i++) skid.setMatrixAt(i, dummy.matrix);
    skid.instanceMatrix.needsUpdate = true;
  };

  function markAt(x, z, ang) {
    dummy.position.set(x, 0.045, z); dummy.rotation.set(0, ang, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
    skid.setMatrixAt(F.skidI, dummy.matrix); F.skidI = (F.skidI + 1) % MAX_SKID; skid.instanceMatrix.needsUpdate = true;
  }

  // call once per rendered frame (not per sub-step)
  F.update = function (dt) {
    if (typeof W === 'undefined' || !W.ready) return;
    if (!F.ready) F.init();
    var car = G.car, inCar = G.mode === 'car' && G.running;
    tick(smoke, dt, true); tick(flame, dt, false);
    if (inCar) {
      var sp = Math.hypot(car.vx, car.vz), inp = (typeof carInput === 'function') ? carInput() : {};
      var fx = Math.sin(car.a), fz = Math.cos(car.a), lx = fz, lz = -fx;
      var drift = Math.abs(car.vl || 0), slipping = sp > 10 && (drift > 7 || (inp.hand && sp > 14) || (car.braking && sp > 38));
      var ang = sp > 2 ? Math.atan2(car.vx, car.vz) : car.a;
      if (slipping) {
        F.acc += sp * dt;
        if (F.acc > 1.2) { F.acc = 0; [-1, 1].forEach(function (s) { markAt(car.x - fx * 2.7 + lx * s * 1.55, car.z - fz * 2.7 + lz * s * 1.55, ang); }); }
        F.smokeAcc += dt * 34;
        while (F.smokeAcc > 1) {
          F.smokeAcc -= 1; var sd = Math.random() < 0.5 ? -1 : 1;
          spawn(smoke, car.x - fx * 2.7 + lx * sd * 1.55, 0.5, car.z - fz * 2.7 + lz * sd * 1.55, (Math.random() - 0.5) * 2 + car.vx * 0.05, 0.9 + Math.random() * 0.8, (Math.random() - 0.5) * 2 + car.vz * 0.05, 0.9, 1.4, 4.2, 0.42);
        }
      } else F.acc = 0;
      if (car.boosting) {
        [-0.85, 0.85].forEach(function (s) {
          var ex = car.x - fx * 4.5 + lx * s, ez = car.z - fz * 4.5 + lz * s;
          spawn(flame, ex, 0.55, ez, -fx * 13 + car.vx * 0.5, 0.2, -fz * 13 + car.vz * 0.5, 0.26, 2.0, 0.35, 0.95);
          if (Math.random() < 0.5) spawn(flame, ex, 0.55, ez, -fx * 9 + car.vx * 0.5, 0.4, -fz * 9 + car.vz * 0.5, 0.4, 1.2, 0.2, 0.7);
        });
      }
    }
    // screen overlays
    var kmh = inCar ? Math.hypot(car.vx, car.vz) * Core.KMH : 0;
    var so = inCar ? Core.clamp((kmh - 75) / 110, 0, 1) * 0.55 + (car.boosting ? 0.35 : 0) : 0;
    so = Math.round(so * 25) / 25;
    if (so !== F.speedOp) { F.speedOp = so; var e1 = document.getElementById('fx-speed'); if (e1) e1.style.opacity = so; }
    F.hurt = Math.max(0, F.hurt - dt * 1.6);
    var ho = Math.round(F.hurt * 25) / 25;
    if (ho !== F.hurtOp) { F.hurtOp = ho; var e2 = document.getElementById('fx-hurt'); if (e2) e2.style.opacity = ho; }
  };
  return F;
})();
