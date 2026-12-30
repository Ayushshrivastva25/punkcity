// extras: mission rules panel, reactive rivals, more shops, BOLT the companion robot
(function () {
  var R = {
    cash: 'Drive through all 6 cash bags.', walkIntro: 'Park near the marker, press E, walk to Razor and talk.',
    courier: 'On foot: stay over 5 m behind the courier, take the keycard, beat the guards.',
    tail: 'Stay 15–150 m from the courier. Out of range too long restarts the tail.',
    trGarg: 'Follow each clue, stop on the spot and dig. 3 caches.', trPine: 'Solve 3 riddles and dig at each spot.',
    trRaven: 'Follow the riddles, stop on each spot and dig.', trAegis: 'Solve 3 visions, one spot at a time.',
    kingpin: 'Ram the van until wrecked, before it escapes.', warden: 'Follow the marker and beat the Night Warden’s test.',
    alley: 'Park, walk into the alley and talk.', getaway: 'Pick up the crew, then stop at Fog City Pay’n’Spray to clear the cops.',
    houndHunt: 'Ram 6 hounds at speed.', outbreak: 'Run over 12 Walkers.', lab: 'On foot: use 3 terminals, then walk out.',
    armored: 'Ram the truck until it stops, then collect the loot.', rally: 'Cross START, beat Viper to the finish before the timer ends.',
    stunts: '3 ramps at 56+ km/h, following the arrow.', hold: 'Stay near the temple for 45 seconds.',
    titanFall: 'Attack the Titan’s ankles. Dodge the boulders.', altar: 'On foot: climb to the altar and place the shards.',
    bank: 'Knock out guard, crack vault, grab cash, escape before police arrive.', lowlow: 'Get into Club Neon and wait until the stars are gone.',
    bayChase: 'Wreck the sedan before it crosses the bridge.', circuit: 'One lap. Beat Viper before the timer ends.', finale: 'Walk to the plaza and meet Razor.'
  };
  // ── new places in every city ──
  INST_DEF.push({ id: 'pump', name: 'PETROL PUMP', icon: '⛽', css: '#ffee55', col: 0xffee55, dx: 90, dz: 150 },
    { id: 'shop', name: 'SHOP', icon: '🛒', css: '#ff88dd', col: 0xff88dd, dx: -90, dz: -150 });
  var list0 = instList, added = false;
  instList = function () {
    var L = list0();
    if (!added) {
      added = true;
      [['bank', 150, 90], ['garage', -90, -150], ['pump', 90, 150], ['shop', -150, -90]].forEach(function (a) {
        var d = INST_DEF.filter(function (q) { return q.id === a[0]; })[0];
        L.push({ id: a[0] + '-punk', kind: a[0], city: 'punk', name: 'PUNK CITY ' + d.name, icon: d.icon, css: d.css, col: d.col, x: a[1], z: a[2], r: L[0].r });
      });
    }
    return L;
  };
  function pay(c, fn) { return function () { if (G.money < c) { toast('Need $' + c, 1600, '#ff4433'); return; } G.money -= c; fn(); playCoin(); }; }
  var inst0 = instInteract;
  instInteract = function (q, kmh) {
    if (kmh <= 25 && q.kind === 'pump') { var c = Math.ceil((100 - G.car.fuel) * 2); return c > 0 ? { text: q.name + ': FILL TANK $' + c, act: pay(c, function () { G.car.fuel = 100; }) } : { text: q.name + ': TANK IS FULL', act: null }; }
    if (kmh <= 25 && q.kind === 'shop') return { text: q.name + ': REPAIR KIT + NITRO $150', act: pay(150, function () { G.car.health = Math.min(100, G.car.health + 40); G.car.nitro = 100; if (typeof WK !== 'undefined') WK.hp = 100; }) };
    return inst0(q, kmh);
  };
  // ── rivals notice you: a short side-swipe, then a cooldown ──
  function engage(o, dt) {
    if (o.dirg || o.fled !== undefined || (o.gang && (!o.asked || window.gangWaiting))) return;
    var f = o.car, dx = G.car.x - f.x, dz = G.car.z - f.z, d = Math.hypot(dx, dz) || 1;
    o.cool = Math.max(0, (o.cool || 0) - dt);
    if (G.mode !== 'car' || G.walk || G.grace > 0 || o.cool > 0 || d > 30) { o.atk = 0; return; }
    if (!o.atk) comm(o.name || 'VIPER', 'Out of my way!', 1500);
    o.atk = (o.atk || 0) + dt;
    f.a += Core.clamp(Core.angDiff(f.a, Math.atan2(dx, dz)), -dt, dt);
    f.vx += dx / d * 9 * dt; f.vz += dz / d * 9 * dt;
    if (o.atk > 2) { o.atk = 0; o.cool = 6; }
  }
  var foes0 = updateFoes;
  updateFoes = function (dt) {
    foes0(dt); var m = curMission();
    if (m && m.id === 'tail') return;   // the courier must not notice the tail
    
  };
  var rival0 = updateRival;
  updateRival = function (dt) { rival0(dt); };
  // ── NOVA's body: follows on foot, talks, listens ──
  var bot = null, wasFoot = false, panel, mic, shown = '', min = false;
  var comm0 = comm;   // everything NOVA says, including hints, is spoken in the robot voice
  comm = function (who, t, ms) { comm0(who, t, ms); if (who === 'NOVA' && t !== 'Listening…') speak(t); };
  function say(t) { comm('NOVA', t, 4000); }
  function speak(t) {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.pitch = 0.3; u.rate = 1.05; u.volume = 0.7; speechSynthesis.speak(u);
  }
  function rule() { var m = curMission(); return m ? (R[m.id] || m.brief || m.title) : 'No mission right now.'; }
  function answer(q) {
    if (/mission|what|do|help|how|objective/.test(q)) return rule();
    if (/money|cash|bank/.test(q)) return 'You have ' + Math.floor(G.money) + ' dollars.';
    if (/fuel|health|car/.test(q)) return 'Fuel ' + Math.round(G.car.fuel) + ' percent. Car health ' + Math.round(G.car.health) + ' percent.';
    if (/hello|hi|hey/.test(q)) return 'Hello, driver.';
    return 'I did not get that. Ask about the mission, money or your car.';
  }
  function listen() {
    var S = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!S) { say('This browser cannot hear you. ' + rule()); return; }
    var r = new S(); r.lang = 'en-IN';
    r.onresult = function (e) { say(answer(e.results[0][0].transcript.toLowerCase())); };
    r.onerror = function () { say('I could not hear you. Check the microphone.'); };
    try { r.start(); comm('NOVA', 'Listening…', 2500); } catch (e) { /* already listening */ }
  }
  function mesh() {
    var g = new THREE.Group(), m = lam(0x9fb4c8), e = bas(0x00ffd0);
    addBox(g, 0.7, 0.7, 0.5, 0, 0.8, 0, m); addBox(g, 0.55, 0.4, 0.45, 0, 1.4, 0, m);
    addBox(g, 0.38, 0.1, 0.05, 0, 1.43, 0.24, e); addBox(g, 0.05, 0.3, 0.05, 0, 1.75, 0, e);
    addBox(g, 0.18, 0.45, 0.2, -0.2, 0.23, 0, m); addBox(g, 0.18, 0.45, 0.2, 0.2, 0.23, 0, m);
    W.root.add(g);
    if (THREE.GLTFLoader && new THREE.GLTFLoader().load) new THREE.GLTFLoader().load('assets/stylized_robot.glb', function (q) {
      var r = q.scene, box = new THREE.Box3().setFromObject(r), k = 1.2 / (box.max.y - box.min.y);
      r.scale.multiplyScalar(k); r.position.y = -box.min.y * k;
      g.children.forEach(function (c) { c.visible = false; }); g.add(r);
      if (q.animations[0]) { g.userData.mix = new THREE.AnimationMixer(r); g.userData.mix.clipAction(q.animations[0]).play(); }
    });
    return g;
  }
  function dom() {
    panel = document.createElement('div'); mic = document.createElement('button');
    panel.style.cssText = 'position:fixed;left:8px;top:38%;max-width:min(300px,40vw);padding:8px 10px;background:#000a;border:1px solid #0fb8;border-radius:6px;color:#fff;font:14px/1.4 sans-serif;z-index:5;cursor:pointer;white-space:pre-line';
    panel.onclick = function () { min = !min; shown = ''; };
    mic.textContent = '🎤 TALK (V)'; mic.style.cssText = 'position:fixed;left:8px;top:calc(38% - 44px);padding:8px 12px;z-index:5;display:none'; mic.onclick = listen;
    document.body.appendChild(panel); document.body.appendChild(mic);
    window.addEventListener('keydown', function (e) { if (e.code === 'KeyV' && G.walk && !G.paused) listen(); });
  }
  var mis0 = updateMissions;
  updateMissions = function (dt) {
    mis0(dt);
    var m = curMission(), story = G.gm === 'story' && !G.over;
    if (!panel) dom();
    var t = !story || !m ? '' : min ? '📋 RULES' : '📋 ' + m.title + '\n' + rule();
    if (t !== shown) { shown = t; panel.textContent = t; panel.style.display = t ? 'block' : 'none'; }
    var foot = story && !!G.walk && !G.place, p = G.walk;
    mic.style.display = foot ? 'block' : 'none';
    if (foot) {
      if (!bot) bot = mesh();
      var dx = p.x - bot.position.x, dz = p.z - bot.position.z, d = Math.hypot(dx, dz);
      if (!wasFoot || d > 25) { bot.position.set(p.x + 1.5, p.y, p.z + 1.5); if (!wasFoot) say('Nova here, walking with you. Press V to talk to me.'); }
      else if (d > 2.5) { var k = Math.min(d - 2.5, 7 * dt) / d; bot.position.x += dx * k; bot.position.z += dz * k; }
      bot.position.y = p.y; bot.rotation.y = Math.atan2(dx, dz);
    }
    if (bot) bot.visible = foot;
    if (foot && bot.userData.mix) bot.userData.mix.update(dt);
    wasFoot = foot;
  };
})();

// ── round 3 ──
(function () {
  // short campaign, grouped city by city (Punk, Stone, Fog, Raven, Titan)
  var order = ['cash', 'walkIntro', 'stunts', 'tail', 'trGarg', 'getaway', 'outbreak', 'trPine', 'rally', 'trRaven', 'titanFall', 'trAegis', 'bank', 'finale'];
  var keep = order.map(function (id) { return CAMPAIGN.filter(function (m) { return m.id === id; })[0]; }).filter(Boolean);
  CAMPAIGN.splice.apply(CAMPAIGN, [0, CAMPAIGN.length].concat(keep));
  // institutions sit beside the road, never on it
  var list1 = instList, moved = false;
  function off(v, c) { var rel = v - c; Core.ROAD_LINES.forEach(function (l) { var h = Core.roadHalf(l); if (Math.abs(rel - l) < h + 6) rel = l + h + 6; }); return c + rel; }
  instList = function () {
    var L = list1();
    if (!moved) { moved = true; L.forEach(function (q) { var c = OW.CITIES.filter(function (k) { return k.id === q.city; })[0] || { cx: 0, cz: 0 }; q.x = off(q.x, c.cx); q.z = off(q.z, c.cz); q.r = Math.max(q.r, 10); }); }
    return L;
  };
  // water: go back to where you just were, not a far road point
  var trail = [], splash0 = splashRecover;
  splashRecover = function (car) {
    var p = trail[0]; if (!p) return splash0(car);
    car.x = p.x; car.z = p.z; car.a = p.a; car.vx = car.vz = car.vf = car.vl = 0; if (G.carMesh) G.carMesh.userData.gy = undefined;
  };
  // crows glow so they can be seen at night
  if (typeof heistCrow === 'function') {
    var crow0 = heistCrow;
    heistCrow = function () {
      var n = W.root.children.length, r = crow0.apply(this, arguments);
      W.root.children.slice(n).forEach(function (o) { o.scale.multiplyScalar(1.6); o.traverse(function (c) { if (c.isMesh) c.material = bas(0xff3355); }); });
      return r;
    };
  }
  // gang ransom: pay with Y, or they attack
  var demand = null, btn;
  function payUp() { if (!demand) return; if (G.money < demand.cost) { toast('NOT ENOUGH CASH', 1500, '#ff4433'); return; } G.money -= demand.cost; if (demand.onPay) demand.onPay(); demand = null; comm('VIPER', 'Smart. Drive on.', 2500); }
  window.gangDemand = function (spawn) {
    var n = G.foes.length; spawn();
    G.foes.slice(n).forEach(function (f) { f.gang = true; });
  };
  function drop(list) { list.forEach(function (f) { var i = G.foes.indexOf(f); if (i >= 0) G.foes.splice(i, 1); if (f.mesh && f.mesh.parent) f.mesh.parent.remove(f.mesh); }); }
  function gangTalk() {
    var me = G.walk || G.car, all = G.foes.filter(function (f) { return f.gang && !f.dead; });
    var near = function (r) { return all.some(function (f) { return Math.hypot(f.car.x - me.x, f.car.z - me.z) < r; }); };
    if (!demand) {
      if (!(G.walk && G.place) && all.some(function (f) { return !f.asked; }) && near(35)) {
        all.forEach(function (f) { f.asked = true; });
        demand = { cost: 100, t: 10, gang: all, onPay: function () { drop(all); } };
        comm('VIPER', 'Pay us $100 or we attack! Press Y. Or try to outrun us.', 5000);
      }
    } else if (!near(90)) { drop(demand.gang); demand = null; toast('YOU OUTRAN THE GANG', 2000, '#88ff88'); }
    if (demand) demand.gang.forEach(function (f) { if (Math.hypot(f.car.x - me.x, f.car.z - me.z) < 10) { f.car.vx *= 0.8; f.car.vz *= 0.8; } });
  }
  function buyCar() {
    if (!G.towed || !G.walk || G.money < 500) { if (G.towed) toast('A NEW CAR COSTS $500', 1500, '#ff4433'); return; }
    G.money -= 500; G.towed = false; var p = OW.nearestRoadPoint(G.walk.x, G.walk.z); G.car.x = p.x; G.car.z = p.z; G.car.a = p.a; G.car.health = 100; toast('NEW CAR DELIVERED', 2000, '#88ff88');
  }
  bust = function () {
    G.bustT = 0; setStars(0); removeCops(); stopSiren(); G.grace = 3;
    if (G.walk) {                                                   // you are not in the car: it gets towed, your cash is safe
      G.towed = true; var p = OW.nearestRoadPoint(G.car.x + 60, G.car.z + 60); G.car.x = p.x; G.car.z = p.z; G.car.a = p.a; G.car.vx = G.car.vz = 0;
      triggerDrama('CAR TOWED', 'BUY ONE ($500, KEY B) OR STEAL THE PARKED CAR', '', '#ffcc00'); return;
    }
    var fine = Math.min(G.money, Math.max(100, Math.floor(G.money * 0.4))); G.money -= fine;
    triggerDrama('BUSTED!', 'POLICE FINE', '-$' + fine, '#ffcc00');
  };
  var enter0 = enterCar;
  enterCar = function () { var stolen = G.towed; enter0.apply(this, arguments); if (stolen && !G.walk) { G.towed = false; G.car.health = 70; addHeat(2); toast('CAR STOLEN!', 2000, '#ff8844'); } };
  window.addEventListener('keydown', function (e) { if (e.code === 'KeyY') payUp(); if (e.code === 'KeyB') buyCar(); });
  var hitCD = 0, mis1 = updateMissions;
  updateMissions = function (dt) {
    mis1(dt);
    var m = curMission();
    if (!G.walk && G.surface && G.surface !== 'water') { trail.push({ x: G.car.x, z: G.car.z, a: G.car.a }); if (trail.length > 60) trail.shift(); }
    // Razor is only around when a mission needs him
    var rz = typeof WK !== 'undefined' && WK.npcs && WK.npcs.razor; if (rz) rz.mesh.visible = !!m && (m.id === 'walkIntro' || m.id === 'finale');
    if (demand) { demand.t -= dt; if (demand.t <= 0) { demand = null; toast('THE GANG ATTACKS!', 2200, '#ff4433'); } }
    gangTalk(); window.gangWaiting = !!demand;
    if (!btn) { btn = document.createElement('button'); btn.style.cssText = 'position:fixed;left:50%;bottom:22%;transform:translateX(-50%);padding:10px 16px;z-index:6;display:none'; btn.onclick = function () { if (demand) payUp(); else buyCar(); }; document.body.appendChild(btn); }
    var label = demand ? 'PAY $' + demand.cost + ' (Y)' : G.towed && G.walk ? 'BUY CAR $500 (B)' : '';
    btn.style.display = label ? 'block' : 'none'; if (btn.textContent !== label) btn.textContent = label;
    // on foot and in the open, the gang comes for you, not the car
    hitCD -= dt;
    G.foes.slice().forEach(function (f) {
      var me = G.walk || G.car, dx = f.car.x - me.x, dz = f.car.z - me.z, d = Math.hypot(dx, dz) || 1;
      if (f.dirg) return;
      if (f.fled > 0) {   // drive straight away from the player, then disappear
        f.fled -= dt; f.car.x += dx / d * 20 * dt; f.car.z += dz / d * 20 * dt; f.car.a = Math.atan2(dx, dz); f.car.vx = f.car.vz = 0; f.mesh.position.x = f.car.x; f.mesh.position.z = f.car.z;
        if (f.fled <= 0) { G.foes.splice(G.foes.indexOf(f), 1); if (f.mesh.parent) f.mesh.parent.remove(f.mesh); }
        return;
      }
      if (!G.walk || G.place || f.dead || f.hold || !(f.gang || f.chase) || d > 40) return;
      f.car.a = Math.atan2(-dx, -dz); f.car.vx = -dx / d * 10; f.car.vz = -dz / d * 10;
      if (d < 3.5) {
        var take = Math.min(100, G.money); G.money -= take; WK.hp = Math.max(10, WK.hp - 15); cameraShake(0.5, 0.3);
        G.foes.forEach(function (o) { if (o.gang || o.chase) { o.fled = 4; o.chase = false; o.asked = true; } });
        toast('THE GANG TOOK $' + take + ' AND FLED', 2500, '#ff4433');
      }
    });
  };
})();

// ── your car models ──
(function () {
  var models = {}, started = false;
  function prep(name, body, wheel) {
    new THREE.FBXLoader().load('assets/' + name + '.fbx', function (o) {
      var box = new THREE.Box3().setFromObject(o), k = Core.CAR_HL * 2 / (box.max.x - box.min.x);
      var inner = new THREE.Group(), outer = new THREE.Group();
      o.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
      inner.add(o); inner.rotation.y = Math.PI / 2; inner.scale.setScalar(k); outer.add(inner);   // the model's nose points along -x
      o.traverse(function (c) {
        if (!c.isMesh) return;
        var isW = /^whell/i.test(c.name), mat = new THREE.MeshLambertMaterial({ color: isW ? 0x15151a : body[0] }); c.material = mat;
        new THREE.TextureLoader().load('assets/' + (isW ? wheel : body[1]), function (t) { mat.map = t; mat.color.set(0xffffff); mat.needsUpdate = true; }, undefined, function () {});
      });
      models[name] = outer;
    });
  }
  function skin(mesh, name, police) {
    if (!mesh || !models[name] || mesh.userData.skin) return;
    mesh.userData.skin = true; mesh.children.forEach(function (c) { c.visible = false; });
    mesh.add(models[name].clone());
    if (police) mesh.userData.bar = [[-0.35, 0xff2233], [0.35, 0x2266ff]].map(function (l) { return addBox(mesh, 0.5, 0.18, 0.3, l[0], Core.CAR_HL * 0.78, 0, bas(l[1])); });
  }
  var mis2 = updateMissions;
  updateMissions = function (dt) {
    mis2(dt);
    if (!started && THREE.FBXLoader && new THREE.FBXLoader().load) { started = true; prep('player_car', [0xd62f3a, 'car1.png'], 'car1.png'); prep('police_car', [0xe8ecf4, 'polic3.png'], 'poliv.png'); }
    skin(G.carMesh, 'player_car');
    G.cops.forEach(function (c) {
      skin(c.mesh, 'police_car', true);
      var bar = c.mesh.userData.bar, on = Math.floor(G.t * 4) % 2;
      if (bar) { bar[0].visible = !!on; bar[1].visible = !on; }
    });
  };
})();

// ── player model + all the actions, outdoors and inside buildings ──
(function () {
  var started, hero3d, mixer, gun, acts = {}, cur, shot = null, left = 0, prevPunch = 0, aimKey = false, ui;
  function load(hero) {
    started = true;
    if (!THREE.GLTFLoader || !THREE.FBXLoader || !new THREE.GLTFLoader().load) return;
    var tall = new THREE.Box3().setFromObject(hero), H = Math.min(2.4, Math.max(1.4, (tall.max.y - tall.min.y) || 1.8));
    new THREE.GLTFLoader().load('assets/teen-boy.glb', function (g) {
      var m = g.scene, bones = {}, hand, lo = Infinity, hi = -Infinity, v = new THREE.Vector3();
      m.updateMatrixWorld(true);
      m.traverse(function (o) {
        if (o.isMesh) o.frustumCulled = false;
        var n = /mixamorig:?([A-Za-z0-9]+?)(_\d+)?$/.exec(o.name); if (n) { bones[n[1]] = o.name; if (n[1] === 'RightHand') hand = o; }
        if (o.isBone) { o.getWorldPosition(v); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); }
      });
      var k = H / ((hi - lo) || 1) / (hero.scale.y || 1);
      m.scale.multiplyScalar(k); m.position.y = -lo * k;
      hero.children.forEach(function (c) { c.visible = false; }); hero.add(m); hero3d = m; mixer = new THREE.AnimationMixer(m);
      if (hand) {
        hero.remove(m); m.updateMatrixWorld(true);
        var at = hand.getWorldPosition(new THREE.Vector3()), fore = m.getObjectByName(bones.RightForeArm);
        var f = fore ? at.clone().sub(fore.getWorldPosition(new THREE.Vector3())).normalize() : new THREE.Vector3(-1, 0, 0);
        var u = new THREE.Vector3(0, 0, 1).addScaledVector(f, -f.z).normalize();
        gun = new THREE.Group(); gun.visible = false;
        gun.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(u, f), u, f));
        gun.position.copy(at).addScaledVector(f, 0.05 * H); gun.scale.setScalar(0.17 * H / 364);
        hand.attach(gun); hero.add(m);
        new THREE.GLTFLoader().load('assets/desert_eagle_gun.glb', function (q) { q.scene.position.set(0, 20, 105); gun.add(q.scene); });   // origin at the grip
      }
      var files = { idle: 'Idle', walk: 'Walking', run: 'Running', punch: 'Punch Combo', kick: 'Mma Kick', draw: 'Drawing Gun', aim: 'Aiming', shoot: 'Shooting', gunwalk: 'Walking With gun', gunrun: 'Pistol Run' };
      Object.keys(files).forEach(function (n) {
        new THREE.FBXLoader().load('assets/' + encodeURIComponent(files[n]) + '.fbx', function (f) {
          var clip = f.animations[0]; if (!clip) return;
          clip.tracks = clip.tracks.filter(function (t) { var q = /mixamorig:?([A-Za-z0-9]+)\.quaternion$/.exec(t.name); if (!q || !bones[q[1]]) return false; t.name = bones[q[1]] + '.quaternion'; return true; });
          acts[n] = mixer.clipAction(clip);
        });
      });
    });
  }
  function use(name) {
    var a = acts[name]; if (!a || a === cur) return;
    if (cur) cur.fadeOut(0.12);
    cur = a.reset().setEffectiveTimeScale(1).fadeIn(0.12).play();
  }
  // a full action, start to finish
  function once(name, speed) {
    var a = acts[name]; if (!a) return;
    if (cur) cur.fadeOut(0.08);
    a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.setEffectiveTimeScale(speed).fadeIn(0.08).play();
    cur = a; shot = name; left = a.getClip().duration / speed;
  }
  function fall(mesh, ms) { mesh.rotation.x = -Math.PI / 2; if (ms) setTimeout(function () { mesh.rotation.x = 0; }, ms); }
  function people() {
    var out = [];
    (G.peds || []).forEach(function (q) { if (!q.dead) out.push({ x: q.x, z: q.z, r: 1.2, hit: function () { if (q.dead) return; q.dead = true; q.deadT = 0; fall(q.mesh); addHeat(1); playPedHit(); } }); });
    (WK.list || []).forEach(function (n) { if (n.mesh.visible) out.push({ x: n.x, z: n.z, r: 1.2, hit: function () { fall(n.mesh, 2500); playPedHit(); toast('OUCH!', 900, '#ffcc00'); } }); });
    return out;
  }
  function indoors() {
    var I = W.int[G.place] || {};
    return (I.dancers || []).concat(I.npcs || []).map(function (e) { var o = e.mesh || e; return { x: o.position.x, z: o.position.z, r: 1.2, hit: function () { fall(o, 3000); playPedHit(); } }; });
  }
  // nearest person or enemy in front of the player, within range
  function hitFront(range) {
    var p = actor(), fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), best = null, bd = range, cone = range > 5 ? 0.97 : 0.4;
    function scan(list) { list.forEach(function (t) {
      var dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz);
      if (t.r <= 2 && d < bd && (d < 0.8 || (dx * fx + dz * fz) / d > cone)) { bd = d; best = t; }
    }); }
    scan(G.place ? indoors() : gunCandidates()); if (!best && !G.place) scan(people());   // enemies first
    if (best) best.hit();
    return best;
  }
  function actor() { return G.walk || (G.place ? G.foot : null); }
  function busy() { return shot === 'punch' || shot === 'kick' || shot === 'draw'; }
  function strike(kind) {
    var p = actor(); if (!p || G.armed || busy()) return;
    once(kind, kind === 'kick' ? 1.4 : 1.6); playTone(140, 0.08, 'square', 0.06);
    if (G.place === 'bank' && G.bank.stage === 0 && W.int.bank.guardPos && Math.hypot(p.x - W.int.bank.guardPos.x, p.z - W.int.bank.guardPos.z) < 2.8) bankPunch();
    var t = hitFront(2.8); if (t && kind === 'kick') t.hit();
    prevPunch = p.punch = 0;
  }
  function toggleGun() { if (!actor() || busy()) return; G.armed = !G.armed; if (G.armed) once('draw', 1.5); else { shot = null; left = 0; } }
  var fire0 = fireGun;
  fireGun = function () {
    if (!actor()) return fire0();                  // in the car
    if (!G.armed) return strike('punch');
    if (busy()) return;
    if (G.place) { if ((G.ammo | 0) > 0) { G.ammo--; playTone(220, 0.05, 'square', 0.05); once('shoot', 1.5); hitFront(30); } else toast('OUT OF AMMO', 1200, '#ff4433'); return; }
    var n = G.ammo | 0, p = actor();
    var enemy = gunCandidates().some(function (t) { var dx = t.x - p.x, dz = t.z - p.z, al = dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw); return al > 0 && al < 32 && Math.abs(dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) <= t.r; });
    fire0(); if ((G.ammo | 0) < n) { once('shoot', 1.5); if (!enemy) hitFront(30); }
  };
  function animate(dt) {
    if (G.hero && !started) load(G.hero);
    var p = actor();
    if (ui) ui.style.display = p && G.running && !G.paused ? 'flex' : 'none';
    if (!p) { G.armed = false; shot = null; prevPunch = 0; }
    if (!mixer || !p) return;
    if ((p.punch || 0) > prevPunch + 0.01 && !shot) once(G.armed ? 'shoot' : 'punch', 1.6);   // hits made with E
    prevPunch = p.punch || 0;
    if (shot) { left -= dt; if (left <= 0) shot = null; }
    if (gun) gun.visible = !!G.armed;
    if (!shot) {
      var moving = Math.hypot(p.vx, p.vz) > 0.6, run = keys['shift'] || IN.spr;
      var n = moving ? (G.armed ? (run ? 'gunrun' : 'gunwalk') : (run ? 'run' : 'walk')) : (G.armed ? 'aim' : 'idle');
      use(n);
      if (cur) cur.paused = !moving && n === 'aim' && !aimKey;
    }
    mixer.update(dt);
  }
  var w0 = updateWalk; updateWalk = function (dt) { w0(dt); if (!G.place) animate(dt); };
  var f0 = updateFoot; updateFoot = function (dt) { f0(dt); if (G.place) animate(dt); };
  window.addEventListener('keydown', function (e) {
    if (e.repeat || G.paused) return;
    if (e.code === 'KeyG') toggleGun(); if (e.code === 'KeyK') strike('kick'); if (e.code === 'KeyQ') aimKey = true;
  });
  window.addEventListener('keyup', function (e) { if (e.code === 'KeyQ') aimKey = false; });
  window.addEventListener('load', function () {
    ui = document.createElement('div'); ui.style.cssText = 'position:fixed;right:12px;top:45%;z-index:8;display:none;flex-direction:column;gap:8px';
    [['GUN (G)', toggleGun], ['PUNCH / FIRE (F)', function () { fireGun(); }], ['KICK (K)', function () { strike('kick'); }]].forEach(function (d) {
      var b = document.createElement('button'); b.textContent = d[0]; b.style.cssText = 'padding:10px 14px';
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); d[1](); }); ui.appendChild(b);
    });
    document.body.appendChild(ui);
  });
})();

// ── your drone: a police drone that follows you while you are wanted ──
(function () {
  var drone, t = 0, cool = 2, shots = [], walk2 = updateWalk;
  updateWalk = function (dt) {
    walk2(dt); t += dt;
    for (var i = shots.length - 1; i >= 0; i--) {   // bullets fly to you in a quarter of a second
      var s = shots[i], me = G.walk || G.car; s.t += dt * 4;
      s.mesh.position.set(s.from.x + (me.x - s.from.x) * s.t, s.from.y + (1 - s.from.y) * s.t, s.from.z + (me.z - s.from.z) * s.t);
      if (s.t >= 1) { W.root.remove(s.mesh); shots.splice(i, 1); }
    }
    if (!drone && THREE.GLTFLoader && new THREE.GLTFLoader().load) {
      drone = new THREE.Group(); drone.visible = false; W.root.add(drone);
      new THREE.GLTFLoader().load('assets/scific_drone.glb', function (q) { q.scene.scale.multiplyScalar(0.55); drone.add(q.scene); });
    }
    if (!drone) return;
    var p = G.walk || G.car, on = G.stars > 0 && !G.place;
    if (on && !drone.visible) drone.position.set(p.x + 25, 20, p.z + 25);
    drone.visible = on; if (!on) return;
    var k = Math.min(1, dt * 1.8);
    drone.position.x += (p.x + Math.sin(t) * 4 - drone.position.x) * k;
    drone.position.z += (p.z + Math.cos(t) * 4 - drone.position.z) * k;
    drone.position.y += (6 + Math.sin(t * 3) * 0.3 - drone.position.y) * k;
    drone.rotation.y = Math.atan2(p.x - drone.position.x, p.z - drone.position.z);
    cool -= dt;
    if (cool <= 0 && !(G.grace > 0) && Math.hypot(p.x - drone.position.x, p.z - drone.position.z) < 14) {
      cool = 1.4; playTone(320, 0.05, 'square', 0.05);
      [-0.9, 0.9].forEach(function (side) {
        var from = new THREE.Vector3(side, -0.4, 0); from.applyQuaternion(drone.quaternion); from.add(drone.position);
        var b = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 1.2), new THREE.MeshBasicMaterial({ color: 0xffdd33 }));
        b.position.copy(from); b.lookAt(p.x, 1, p.z); W.root.add(b); shots.push({ mesh: b, from: from, t: 0 });
      });
      if (G.walk) WK.hp = Math.max(10, WK.hp - 4); else G.car.health = Math.max(10, G.car.health - 3);
    }
  };
})();

// ── short campaign (applied after the game builds its list) and a bank you can rob again ──
(function () {
  var order = ['cash', 'walkIntro', 'stunts', 'tail', 'trGarg', 'getaway', 'outbreak', 'trPine', 'rally', 'trRaven', 'titanFall', 'trAegis', 'bank', 'finale'];
  var build0 = buildCampaign;
  buildCampaign = function () {
    build0.apply(this, arguments); if (G.fullCampaign) return;   // the flag is for the automated tests
    var keep = order.map(function (id) { return CAMPAIGN.filter(function (m) { return m.id === id; })[0]; }).filter(Boolean);
    CAMPAIGN.splice.apply(CAMPAIGN, [0, CAMPAIGN.length].concat(keep));
  };
  var closed = 0, w5 = updateWalk;
  updateWalk = function (dt) {
    w5(dt);
    if (G.bank && G.bank.done && !G.place) { closed += dt; if (closed > 180) { closed = 0; G.bank = { stage: 0, vaultT: 0, alarmT: 0, loot: false, done: false, cd: 0 }; toast('THE BANK HAS RESTOCKED', 2200, '#ffcc00'); } }
  };
})();
