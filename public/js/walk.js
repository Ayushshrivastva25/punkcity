// ═══════════════════════════════════════════════════════════
// v3.4  ON FOOT IN THE OPEN WORLD + STORY CHARACTERS
//  - press E next to a parked car to get out, E near it to get back in
//  - story NPCs: walk up, press E, talk (dialogue with choices)
//  - on-foot missions built from small steps (goto / talk / hold / fight / follow / exitcar / entercar)
// G.mode stays 'car' (the world keeps simulating); G.walk holds the hero while he is out of the car.
// ═══════════════════════════════════════════════════════════
var WK = { npcs: {}, list: [], guards: [], hp: 100, ready: false, bar: null };

function wkCity(id) { return id === 'punk' ? { cx: 0, cz: 0 } : owCity(id); }
function pPos() { return G.walk ? { x: G.walk.x, z: G.walk.z } : { x: G.car.x, z: G.car.z }; }
function wkFree(x, z) { return !Core.pointBlocked(x, z, W.cols, 0.9) && !OW.inWater(x, z); }
// nearest walkable spot to (x,z): spiral outwards
function walkSpot(x, z) {
  if (wkFree(x, z)) return { x: x, z: z };
  for (var r = 2; r < 40; r += 2) for (var k = 0; k < 12; k++) {
    var a = k / 12 * 6.2832, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    if (wkFree(px, pz)) return { x: px, z: pz };
  }
  return { x: x, z: z };
}
function wkY(x, z) { return OW.groundY(x, z); }
function wkLayout(arr) { return arr.map(function (p) { var q = walkSpot(p[0], p[1]); return [q.x, q.z]; }); }

// ───────── cast ─────────
var NPC_DEFS = [
  // story
  { id: 'razor', name: 'RAZOR', city: 'punk', dx: 14, dz: 10, top: 0x1a1a22, css: '#0ffcd4', av: '🕶️', lines: ["Keep the engine warm. Always.", "Nobody here owes you anything. Remember that."] },
  { id: 'maya', name: 'MAYA', city: 'punk', at: [-180, -126], female: true, top: 0x0b5f7a, css: '#00d8ff', av: '🔧', lines: ["Bring the car in if it starts smoking."] },
  { id: 'courier', name: 'VIPER COURIER', city: 'punk', at: [-90, -90], top: 0x5a1a8a, css: '#cc66ff', av: '📦', lines: ["Move along."], story: true },
  { id: 'vega', name: 'DR. VEGA', city: 'port', dx: 40, dz: -20, female: true, top: 0xe8e8f0, css: '#7dffb0', av: '🧪', lines: ["The rifts are not random. Something is pulling them open."], story: true },
  { id: 'warden', name: 'THE WARDEN', city: 'chrome', dx: -30, dz: 40, top: 0x15151a, css: '#ff4455', av: '🦇', lines: ["I watch. That is all."], story: true },
  { id: 'oracle', name: 'THE ORACLE', city: 'sunset', dx: 30, dz: 0, female: true, top: 0xfff4d0, css: '#ffd060', av: '🔮', lines: ["The gods were never gone. They were waiting for someone to drive here."], story: true },
  // bystanders with rumours
  { id: 'echo', name: 'DJ ECHO', city: 'punk', dx: -20, dz: 30, top: 0xff2a9a, css: '#ff44dd', av: '🎧', lines: ["Midnight Key? Every crew in town is whispering about it.", "Club Neon hides you from the cops. I'm not saying use it, I'm saying it works."] },
  { id: 'tomas', name: 'OLD TOMAS', city: 'punk', dx: 40, dz: -40, top: 0x7a5a2a, css: '#ffcc66', av: '🌭', lines: ["Forty years selling hot dogs on this corner. Seen four mayors and zero honest ones.", "Gas is cheap at the east pump. The fuel stops outside the cities cost more."] },
  { id: 'marlow', name: 'SISTER MARLOW', city: 'chrome', dx: 45, dz: 30, female: true, top: 0x2a2a3a, css: '#aab4ff', av: '🕯️', lines: ["The stone eyes see everything. Even the Kingpin's debts.", "If you hear a siren in the rain, it is not always the police."] },
  { id: 'griff', name: 'GRIFF', city: 'chrome', dx: -50, dz: -30, top: 0x8a2a2a, css: '#ff8888', av: '📰', lines: ["Extra! Vigilante in a car takes on the avenues!", "Somebody keeps leaving the Kingpin's thugs tied to lamp posts."] },
  { id: 'hale', name: 'DEPUTY HALE', city: 'port', dx: -30, dz: 30, top: 0x6a5a3a, css: '#d8c090', av: '⭐', lines: ["Missing kids, missing dogs, missing cats. Then the fog came.", "Walkers keep to the lab road. Stay on foot near them and they will find you."] },
  { id: 'mike', name: 'KID MIKE', city: 'port', dx: 20, dz: 50, top: 0xd04a2a, css: '#ff9a6a', av: '🚲', lines: ["I saw one in the arcade. It was not a dog. Or it was wearing one.", "Mum says stay inside after dark. Mum does not know about the tunnel."] },
  { id: 'crow', name: 'CROW', city: 'iron', dx: 20, dz: 30, top: 0x2a1a3a, css: '#b070ff', av: '🐦', lines: ["The corridors change when nobody is watching. Count your turns.", "Ravens remember faces. Be kind to them."] },
  { id: 'rook', name: 'MADAME ROOK', city: 'iron', dx: -30, dz: -20, female: true, top: 0x4a1a5a, css: '#d080ff', av: '🔔', lines: ["Lamplight is purple here because the old lamplighter was a poet.", "The castle bell rings when someone leaves with a secret."] },
  { id: 'petros', name: 'PETROS', city: 'sunset', dx: -35, dz: 35, top: 0xf0e8d8, css: '#ffe8a0', av: '🏛️', lines: ["Each column is older than your country. Do not lean on them.", "Fast cars? The gods raced chariots. They won."] },
  { id: 'ione', name: 'IONE', city: 'sunset', dx: 40, dz: -40, female: true, top: 0xf6efe0, css: '#fff0b0', av: '⚡', lines: ["When the sky goes white, count three and run for cover.", "The colossus is not asleep. It is patient."] }
];
var NPC_CAST = {};
NPC_DEFS.forEach(function (d) { NPC_CAST[d.name] = { av: d.av, css: d.css }; });
(function () { if (typeof CAST !== 'undefined') for (var k in NPC_CAST) CAST[k] = NPC_CAST[k]; })();

function npcBuild(d) {
  var c = wkCity(d.city), p = d.at ? walkSpot(d.at[0], d.at[1]) : walkSpot(c.cx + d.dx, c.cz + d.dz);
  var mesh = d.female ? buildFemale(d.top) : buildMale(d.top);
  mesh.position.set(p.x, wkY(p.x, p.z), p.z);
  var lab = makeLabel(d.name, d.css, 2.4, 0.75); lab.position.set(0, 2.6, 0); mesh.add(lab);
  var mk = makeLabel('!', '#ffcc00', 0.9, 0.55); mk.position.set(0, 3.4, 0); mk.visible = false; mesh.add(mk);
  W.root.add(mesh);
  var n = { id: d.id, name: d.name, def: d, mesh: mesh, x: p.x, z: p.z, hx: p.x, hz: p.z, yaw: 0, marker: mk, label: lab, told: 0, route: null, ri: 0, wait: false, walkT: 0 };
  WK.npcs[d.id] = n; WK.list.push(n);
  return n;
}
function initWalk() {
  if (WK.ready || typeof OW === 'undefined' || !W.root) return;
  WK.ready = true;
  NPC_DEFS.forEach(npcBuild);
  var b = document.createElement('div'); b.id = 'whp';
  b.style.cssText = 'position:fixed;left:50%;bottom:92px;transform:translateX(-50%);width:200px;height:10px;border:2px solid #fff6;border-radius:6px;background:#0008;display:none;z-index:6';
  b.innerHTML = '<i style="display:block;height:100%;width:100%;background:#ff3355;border-radius:4px"></i>';
  document.body.appendChild(b); WK.bar = b;
}
function npcResetAll() {
  WK.list.forEach(function (n) { n.x = n.hx; n.z = n.hz; n.route = null; n.wait = false; n.told = n.told || 0; n.mesh.position.set(n.x, wkY(n.x, n.z), n.z); n.mesh.visible = true; });
  clearGuards(); WK.hp = 100;
}

// ───────── talking ─────────
function npcTalk(n) {
  var st = G.m && G.m.st;
  if (st && st.talkNpc === n.id && st.talkStep) {
    var s = st.talkStep; st.talkNpc = null; st.talkBusy = true;
    storyPlay(s.say, function () { st.talkBusy = false; st.talkDone = true; });
    return;
  }
  var L = n.def.lines, line = L[n.told % L.length]; n.told++;
  var steps = [{ say: [n.name, line] }];
  if (!n.def.story && !(G.story.rumour && G.story.rumour[n.id])) {
    G.story.rumour = G.story.rumour || {}; G.story.rumour[n.id] = 1; G.money += 25;
    steps.push({ fn: function () { toast('RUMOUR HEARD  +$25', 1800, '#ffcc00'); } });
  }
  storyPlay(steps);
}

// ───────── exit / enter the car ─────────
function exitCar() {
  if (G.walk || G.over || G.gm !== 'story') return;
  if (G.m && G.m.cur < 1) { toast('FINISH MISSION 1 BEFORE LEAVING THE CAR', 1800, '#ffcc00'); return; }
  var car = G.car, ca = Math.cos(car.a), sa = Math.sin(car.a), best = null;
  [[-ca * 2.5, sa * 2.5], [ca * 2.5, -sa * 2.5], [sa * 3.8, ca * 3.8], [-sa * 3.8, -ca * 3.8]].forEach(function (o) { if (!best && wkFree(car.x + o[0], car.z + o[1])) best = { x: car.x + o[0], z: car.z + o[1] }; });
  if (!best) best = walkSpot(car.x + 3, car.z + 3);
  car.vx = car.vz = car.w = 0;
  G.walk = { x: best.x, z: best.z, yaw: car.a + 1.57, vx: 0, vz: 0, t: 0, punch: 0, y: wkY(best.x, best.z) };
  G.camYaw = car.a; G.camPitch = 0.28; G.lookIdle = 9; G.fT = 1; G.holdProg = 0; G.camT = 1;
  G.hero.visible = true; G.hero.position.set(best.x, G.walk.y, best.z); G.hero.rotation.y = G.walk.yaw;
  look.id = null; look.dx = look.dy = 0; G.interact = null;
  var cam = W.camera; if (cam.fov !== 62) { cam.fov = 62; cam.updateProjectionMatrix(); }
  if (WK.bar) WK.bar.style.display = 'none';
  mEvent('exitCar');
}
function enterCar() {
  if (!G.walk) return;
  G.walk = null; G.hero.visible = false; G.interact = null; G.holdProg = 0; setCarCameraSnap();
  if (WK.bar) WK.bar.style.display = 'none';
  mEvent('enterCar');
}

// ───────── guards (on-foot enemies) ─────────
function spawnGuard(x, z, o) {
  o = o || {};
  var m = buildMale(o.top || 0x5a1a1a); m.position.set(x, wkY(x, z), z); W.root.add(m);
  var g = { x: x, z: z, mesh: m, hp: o.hp || 3, cd: 0, dead: false, t: Math.random() * 6, rm: 0, speed: o.speed || 3.7, dmg: o.dmg || 12, yaw: 0, alert: o.alert || 15 };
  WK.guards.push(g); return g;
}
function clearGuards() { WK.guards.forEach(function (g) { if (g.mesh.parent) g.mesh.parent.remove(g.mesh); }); WK.guards.length = 0; }
function guardsAlive() { return WK.guards.filter(function (g) { return !g.dead; }).length; }
function hurtHero(n) {
  WK.hp -= n; cameraShake(0.25, 0.15);
  if (WK.hp <= 0) {
    WK.hp = 100; var st = G.m && G.m.st, cp = (st && st.cp) || { x: G.car.x + 3, z: G.car.z + 3 };
    G.money = Math.max(0, G.money - 100); var q = walkSpot(cp.x, cp.z);
    G.walk.x = q.x; G.walk.z = q.z; G.walk.vx = G.walk.vz = 0;
    toast('KNOCKED OUT. YOU WAKE UP AT THE LAST CHECKPOINT  -$100', 2600, '#ff4433');
    WK.guards.forEach(function (g) { if (!g.dead) { g.x += (Math.random() - 0.5) * 6; g.z += (Math.random() - 0.5) * 6; } });
  }
}
function updateGuards(dt) {
  var p = pPos();
  for (var i = WK.guards.length - 1; i >= 0; i--) {
    var g = WK.guards[i], m = g.mesh;
    if (g.dead) { g.rm -= dt; if (g.rm <= 0) { if (m.parent) m.parent.remove(m); WK.guards.splice(i, 1); } continue; }
    g.t += dt; g.cd -= dt;
    var dx = p.x - g.x, dz = p.z - g.z, d = Math.hypot(dx, dz);
    if (G.walk && d < g.alert) {
      if (d > 1.1) { var np = Core.moveCircle(g.x, g.z, 0.5, dx / d * g.speed * dt, dz / d * g.speed * dt, Core.near(W.cols, g.x - 3, g.z - 3, g.x + 3, g.z + 3)); g.x = np.x; g.z = np.z; animateWalk(m, g.t * 9, 1); }
      else if (g.cd <= 0) { g.cd = 0.9; hurtHero(g.dmg); }
      g.yaw = Math.atan2(dx, dz);
    } else animateWalk(m, 0, 0);
    m.position.set(g.x, wkY(g.x, g.z), g.z); m.rotation.y = g.yaw;
  }
}
function punchGuard(g) {
  if (!G.walk || g.dead) return;
  G.walk.punch = 0.3; g.hp--; g.x += Math.sin(G.walk.yaw) * 0.8; g.z += Math.cos(G.walk.yaw) * 0.8; playTone(140, 0.08, 'square', 0.06);
  g.mesh.rotation.x = -0.3;
  if (g.hp <= 0) { g.dead = true; g.rm = 3; g.mesh.rotation.x = -Math.PI / 2; toast('KNOCKED OUT', 900, '#ffcc00'); }
  else setTimeout(function () { if (!g.dead) g.mesh.rotation.x = 0; }, 150);
}

// ───────── the walking controller ─────────
function updateWalk(dt) {
  if (!WK.ready) initWalk();
  if (!WK.ready) return;
  // NPCs: face the player when near, follow their route, show quest markers
  var p = pPos(), stq = G.m && G.m.st, i;
  for (i = 0; i < WK.list.length; i++) {
    var n = WK.list[i], d = Math.hypot(n.x - p.x, n.z - p.z), m = n.mesh;
    m.visible = d < 170; n.label.visible = d < 28;
    n.marker.visible = d < 90 && !!(stq && stq.talkNpc === n.id);
    if (n.marker.visible) n.marker.position.y = 3.4 + Math.sin(G.t * 4) * 0.15;
    if (!m.visible) continue;
    if (n.route) { npcRoute(n, dt, d); }
    else if (d < 12 && G.walk) { n.yaw += Core.angDiff(n.yaw, Math.atan2(p.x - n.x, p.z - n.z)) * (1 - Math.exp(-5 * dt)); animateWalk(m, 0, 0); }
    m.position.set(n.x, wkY(n.x, n.z), n.z); m.rotation.y = n.yaw;
  }
  updateGuards(dt);
  if (!G.walk) { if (WK.bar) WK.bar.style.display = 'none'; return; }

  var f = G.walk, cam = W.camera; f.t += dt;
  var ix = ((keys['d'] || keys['arrowright']) ? 1 : 0) - ((keys['a'] || keys['arrowleft']) ? 1 : 0);
  var iz = ((keys['w'] || keys['arrowup']) ? 1 : 0) - ((keys['s'] || keys['arrowdown']) ? 1 : 0);
  if (pad.id !== null) { var px = Math.abs(pad.x) < 0.12 ? 0 : pad.x, py = Math.abs(pad.y) < 0.12 ? 0 : pad.y; if (px || py) { ix = px; iz = -py; } }
  var sprint = keys['shift'] || IN.spr;
  if (look.dx || look.dy) { G.camYaw -= look.dx * 0.0065; G.camPitch = Core.clamp(G.camPitch + look.dy * 0.0045, 0.05, 1.1); look.dx = look.dy = 0; G.lookIdle = 0; } else G.lookIdle += dt;
  var len = Math.hypot(ix, iz); if (len > 1) { ix /= len; iz /= len; }
  if (iz > 0.15 && G.lookIdle > 1.0) G.camYaw += Core.angDiff(G.camYaw, f.yaw) * (1 - Math.exp(-1.8 * dt)) * iz;
  var fx = Math.sin(G.camYaw), fz = Math.cos(G.camYaw), rx = -fz, rz = fx;
  var spd = sprint ? 8.2 : 5.2;
  f.vx = Core.damp(f.vx, (fx * iz + rx * ix) * spd, 13, dt); f.vz = Core.damp(f.vz, (fz * iz + rz * ix) * spd, 13, dt);
  var cols = Core.near(W.cols, f.x - 4, f.z - 4, f.x + 4, f.z + 4);
  var np = Core.moveCircle(f.x, f.z, 0.5, f.vx * dt, f.vz * dt, cols);
  if (!OW.inWater(np.x, np.z)) { f.x = np.x; f.z = np.z; } else { f.vx = f.vz = 0; }
  var cdx = f.x - G.car.x, cdz = f.z - G.car.z, cd = Math.hypot(cdx, cdz);           // the parked car is solid
  if (cd < 1.9 && cd > 0.01) { f.x = G.car.x + cdx / cd * 1.9; f.z = G.car.z + cdz / cd * 1.9; }
  var sp = Math.hypot(f.vx, f.vz);
  if (sp > 0.6) f.yaw += Core.angDiff(f.yaw, Math.atan2(f.vx, f.vz)) * (1 - Math.exp(-15 * dt));
  f.y = Core.damp(f.y, wkY(f.x, f.z), 18, dt);
  var h = G.hero; h.position.set(f.x, f.y, f.z); h.rotation.y = f.yaw;
  animateWalk(h, f.t * (sprint ? 13 : 9), sp / 5.2);
  if (f.punch > 0) { f.punch -= dt; h.userData.rArm.rotation.x = -1.6 * Math.sin(Math.min(1, (0.3 - f.punch) / 0.3) * Math.PI); }
  WK.hp = Math.min(100, WK.hp + dt * 2.5);
  if (WK.bar) { var show = WK.hp < 99 || guardsAlive() > 0; WK.bar.style.display = show ? 'block' : 'none'; WK.bar.firstElementChild.style.width = Math.max(0, WK.hp) + '%'; }
  if (G.stars > 0 && !G.said.walkCops) { G.said.walkCops = true; toast('WANTED! GET BACK TO THE CAR', 2600, '#ff4433'); }

  // interactions
  var it = null; G.holdProg = 0;
  var m2 = curMission(), sa = (m2 && m2.foot && stq) ? stq.act : null;
  if (sa) { it = sa; if (sa.prog) G.holdProg = sa.prog; }
  if (stq) stq.act = null;
  var gn = null, gd = 2.4, nn = null, nd = 3.4;
  WK.guards.forEach(function (g) { if (g.dead) return; var d2 = Math.hypot(g.x - f.x, g.z - f.z); if (d2 < gd) { gd = d2; gn = g; } });
  if (!it && gn) it = { text: 'PUNCH  (' + gn.hp + ' left)', short: 'PUNCH', act: function () { punchGuard(gn); } };
  if (!it) {
    WK.list.forEach(function (n2) { var d2 = Math.hypot(n2.x - f.x, n2.z - f.z); if (d2 < nd) { nd = d2; nn = n2; } });
    if (nn && !(WK.noTalk)) it = { text: 'TALK TO ' + nn.name, short: 'TALK', act: function () { npcTalk(nn); } };
  }
  if (!it && cd < 5.2) it = { text: 'GET IN THE CAR', short: 'CAR', act: enterCar };
  G.interact = it;
  walkCamera(dt);
}
function npcRoute(n, dt, dPlayer) {
  var r = n.route; if (n.wait || n.ri >= r.length) { animateWalk(n.mesh, 0, 0); return; }
  var t = r[n.ri], dx = t[0] - n.x, dz = t[1] - n.z, d = Math.hypot(dx, dz), sp = n.speed || 2.6;
  if (d < 0.8) { n.ri++; return; }
  n.x += dx / d * sp * dt; n.z += dz / d * sp * dt; n.yaw = Math.atan2(dx, dz); n.walkT += dt; animateWalk(n.mesh, n.walkT * 7, 0.6);
}
function walkCamera(dt) {
  var f = G.walk, cam = W.camera;
  var dist = 5.4, pitch = G.camPitch, hd = Math.cos(pitch) * dist, fx = Math.sin(G.camYaw), fz = Math.cos(G.camYaw);
  var cx = f.x - fx * hd, cz = f.z - fz * hd, y0 = f.y + 1.6, cy = y0 + Math.sin(pitch) * dist;
  var t = Core.armT(f.x, f.z, cx, cz, W.cols, 0.7); t = Math.max(0.25, t);
  G.fT = Core.damp(G.fT === undefined ? 1 : G.fT, t, t < G.fT ? 40 : 6, dt);
  var tt = Math.min(G.fT, t < 1 ? t : 1), px = f.x + (cx - f.x) * tt, pz = f.z + (cz - f.z) * tt, py = y0 + (cy - y0) * tt;
  py = Math.max(py, wkY(px, pz) + 0.9);
  cam.position.set(px, py, pz); cam.lookAt(f.x, f.y + 1.45, f.z);
  if (G.shakeT > 0) { G.shakeT -= dt; var a = G.shake * Math.min(1, G.shakeT * 4); cam.position.x += (Math.random() - 0.5) * a; cam.position.y += (Math.random() - 0.5) * a * 0.6; }
}

// ═══════════ ON-FOOT MISSIONS (step runner) ═══════════
function stepPos(s, st) {
  if (s.npc && WK.npcs[s.npc] && !s.at) { var n = WK.npcs[s.npc]; return { x: n.x, z: n.z }; }
  if (s.atNpc) { var n2 = WK.npcs[s.atNpc]; return { x: n2.x, z: n2.z }; }
  if (s.at) return { x: s.at[0], z: s.at[1] };
  return null;
}
function walkMission(def) {
  var M = { steps: def.steps, id: def.id, title: def.title, reward: def.reward, ch: def.ch, foot: true, brief: def.brief, intro: def.intro };
  function begin(st) {
    var s = def.steps[st.i]; st.hold = 0; G.said = G.said || {};
    if (s && s.at && typeof s.at[0] === 'number' && !s._snap) { var q0 = walkSpot(s.at[0], s.at[1]); s.at = [q0.x, q0.z]; s._snap = 1; } st.talkNpc = null; st.talkDone = false; st.talkBusy = false; st.act = null;
    if (!s) return;
    if (s.npc && s.type === 'talk') { st.talkNpc = s.npc; st.talkStep = s; }
    if (s.type === 'fight') { clearGuards(); (s.at || []).forEach(function (p) { var q = walkSpot(p[0], p[1]); spawnGuard(q.x, q.z, s.opt); }); }
    if (s.type === 'follow') { var n = WK.npcs[s.npc]; var r = wkLayout(s.route); n.route = r; n.ri = 0; n.speed = s.speed || 2.6; n.wait = false; st.spot = 0; }
    if (s.type === 'goto' || s.type === 'hold' || s.type === 'fight' || s.type === 'follow') { var q2 = stepPos(s, st); if (q2 && s.type !== 'follow') st.cp = q2; }
    if (s.say0) comm(s.say0[0], s.say0[1]);
    if (s.fn) s.fn(st);
  }
  M.start = function (st) {
    initWalk(); st.i = 0; st.cp = null; st.t = 0;
    if (def.setup) def.setup(st);
    begin(st);
  };
  M.target = function (st) {
    var s = def.steps[st.i]; if (!s) return null;
    if (s.type === 'exitcar') return null;
    if (s.type === 'entercar') return { x: G.car.x, z: G.car.z, r: 4, label: 'YOUR CAR', color: 0x0ffcd4 };
    if (s.type === 'fight') { var g = WK.guards.filter(function (q) { return !q.dead; })[0]; return g ? { x: g.x, z: g.z, r: 5, label: 'THUGS', color: 0xff3344 } : null; }
    var p = stepPos(s, st); if (!p) return null;
    return { x: p.x, z: p.z, r: s.r || 4, label: s.label || '', color: s.color || 0xffcc00 };
  };
  M.sub = function (st) { var s = def.steps[st.i]; if (!s) return ''; var t = s.sub || ''; if (s.type === 'fight') t += ' (' + guardsAlive() + ' left)'; return t; };
  M.hint = function (st) { var s = def.steps[st.i]; return (s && s.hint) || 'Follow the marker. Press E to interact.'; };
  M.done = function () { return false; };
  M.update = function (st, dt) {
    var s = def.steps[st.i]; if (!s) return true;
    var p = pPos(), foot = !!G.walk, ok = false, pos = stepPos(s, st);
    st.t += dt;
    if (s.type === 'goto') { ok = pos && Math.hypot(p.x - pos.x, p.z - pos.z) < (s.r || 6) && (!s.foot || foot); }
    else if (s.type === 'exitcar') { ok = foot; if (!foot && kmhNow() < 6) st.act = { text: 'GET OUT OF THE CAR', short: 'EXIT', act: exitCar }; }
    else if (s.type === 'entercar') { ok = !foot; }
    else if (s.type === 'talk') { ok = st.talkDone; if (!foot && !st.talkBusy && s.needFoot !== false && pos && Math.hypot(p.x - pos.x, p.z - pos.z) < 12 && !G.interact) { /* hint handled by exit prompt */ } }
    else if (s.type === 'hold') {
      if (foot && pos && Math.hypot(p.x - pos.x, p.z - pos.z) < (s.r || 3)) {
        var held = keys['e'] || IN.actHeld || WK.autoHold;
        st.hold = held ? st.hold + dt : Math.max(0, st.hold - dt * 1.5);
        st.act = { text: s.label || 'INTERACT', short: 'HOLD', hold: true, act: function () {}, prog: Math.min(1, st.hold / (s.secs || 2)) };
        ok = st.hold >= (s.secs || 2);
      } else st.hold = 0;
    }
    else if (s.type === 'fight') { ok = guardsAlive() === 0 && WK.guards.length >= 0 && st.t > 0.5; }
    else if (s.type === 'follow') {
      var n = WK.npcs[s.npc], dp = Math.hypot(n.x - p.x, n.z - p.z);
      n.wait = dp > (s.far || 38);
      if (n.wait && st.t % 6 < dt) toast('STAY CLOSE. HE IS WAITING', 1200, '#ffcc00');
      if (dp < 4 && n.ri < n.route.length && !s.allowClose) { st.spot += dt; if (st.spot > 1.2) { st.spot = 0; toast('HE SPOTTED YOU. BACK OFF', 1500, '#ff4433'); n.ri = 0; n.x = n.hx; n.z = n.hz; } } else st.spot = Math.max(0, st.spot - dt);
      ok = n.ri >= n.route.length;
      if (ok) { n.route = null; n.hx = n.x; n.hz = n.z; }
    }
    if (ok) {
      if (s.after) comm(s.after[0], s.after[1]);
      if (s.give) { G.story[s.give] = true; }
      st.i++; begin(st);
      return st.i >= def.steps.length;
    }
    return false;
  };
  M.onComplete = def.onComplete;
  return M;
}
function kmhNow() { return Math.hypot(G.car.vx, G.car.vz) * Core.KMH; }

function makeWalkMissions() {
  var P = owCity('port'), C = owCity('chrome'), S = owCity('sunset');
  var out = {};
  // 1. tutorial: meet Razor in person
  out.walkIntro = walkMission({ id: 'walkIntro', title: 'FACE TO FACE', reward: 250, ch: 1,
    brief: 'Razor wants to meet in person. Park, get out (E) and talk to him.',
    steps: [
      { type: 'goto', npc: 'razor', r: 16, label: 'RAZOR', sub: 'Drive to Razor, near the downtown plaza', hint: 'Razor is waiting just off the main plaza. Park close and press E to get out.' },
      { type: 'exitcar', sub: 'Stop the car and press E to get out', hint: 'Slow right down, then press E (or ACT).' },
      { type: 'talk', npc: 'razor', label: 'RAZOR', sub: 'Walk up to Razor and press E', say: [
        { say: ['RAZOR', "Good, you can walk too. Everybody forgets that. The Vipers hold the Midnight Key and I am done only hearing about it over the radio."] },
        { say: ['RAZOR', "Rule one: the car is your home. Rule two: from time to time, you leave it. People talk face to face and doors only open on foot."] },
        { ask: ['RAZOR', "So. What do I call you?", [
          { label: "Whatever pays.", set: { vibe: 'cash' }, reply: "Cash it is. I like honest." },
          { label: "Someone who finishes.", set: { vibe: 'steady' }, reply: "Finishers live longer. Good." }] ] }] },
      { type: 'entercar', sub: 'Walk back to your car and press E', hint: 'Your car is parked where you left it.' }
    ], intro: [{ say: ['NOVA', 'New feature unlocked: you can leave the car. Stop, press E, and walk. Press E again next to the car to get back in.'] }] });

  // 2. courier job in Punk City
  out.courier = walkMission({ id: 'courier', title: 'LIFT THE KEYCARD', reward: 600, ch: 1,
    brief: 'A Viper courier crosses downtown on foot. Shadow him, lift his keycard, then deal with his guards.',
    steps: [
      { type: 'goto', npc: 'courier', r: 90, label: 'COURIER', sub: 'Find the Viper courier in downtown' },
      { type: 'exitcar', sub: 'Park and get out. Do not follow him in the car' },
      { type: 'follow', npc: 'courier', route: [[-90, -45], [-90, 0], [-45, 0], [0, 0], [0, 45], [0, 90], [45, 90]], sub: 'Shadow the courier. Stay 5 to 35 metres back', hint: 'Do not walk right up to him. He gets spooked inside 4 metres. Stay behind.', far: 40, speed: 2.8 },
      { type: 'hold', atNpc: 'courier', r: 2.6, secs: 2.2, label: 'HOLD E — LIFT THE KEYCARD', sub: 'He has stopped. Sneak close and hold E', hint: 'Walk up behind him and hold E for two seconds.' },
      { type: 'fight', at: [[70, 90], [30, 90]], sub: 'His bodyguards noticed. Fight them', say0: ['NOVA', 'Guards! Two of them. Punch them (E) before they hit you.'], opt: { hp: 3 } },
      { type: 'entercar', sub: 'Run back to your car and press E', after: ['RAZOR', 'Keycard copied. Now tail the courier and see where the map goes.'] }
    ] });
  // 3. lab
  out.lab = walkMission({ id: 'lab', title: 'THE LAB LEAK', reward: 1100, ch: 3,
    brief: "Dr. Vega is hiding in the Fog City lab. Reach three data terminals on foot and walk out with the proof.",
    steps: [
      { type: 'goto', npc: 'vega', r: 18, label: 'LAB', sub: 'Drive to the Fog City lab' },
      { type: 'exitcar', sub: 'Park and get out' },
      { type: 'talk', npc: 'vega', sub: 'Talk to Dr. Vega', say: [
        { say: ['DR. VEGA', "You are the driver everybody talks about. Good. I need legs, not wheels. The lab keeps its records on three terminals and the Walkers sleep next to them."] },
        { say: ['DR. VEGA', "Copy the data from all three. Do not get bitten. I will wait here."] }] },
      { type: 'hold', at: [P.cx - 55, P.cz + 25], r: 3, secs: 2.4, label: 'HOLD E — COPY TERMINAL 1', sub: 'Terminal 1 of 3' },
      { type: 'fight', at: [[P.cx - 20, P.cz + 40], [P.cx - 12, P.cz + 52]], sub: 'Infected lab guards. Fight them', opt: { top: 0x2a5a2a, hp: 3 } },
      { type: 'hold', at: [P.cx + 10, P.cz + 70], r: 3, secs: 2.4, label: 'HOLD E — COPY TERMINAL 2', sub: 'Terminal 2 of 3' },
      { type: 'fight', at: [[P.cx + 45, P.cz + 50], [P.cx + 52, P.cz + 40], [P.cx + 38, P.cz + 30]], sub: 'More of them. Fight', opt: { top: 0x2a5a2a, hp: 3, speed: 3.9 } },
      { type: 'hold', at: [P.cx + 70, P.cz + 10], r: 3, secs: 2.4, label: 'HOLD E — COPY TERMINAL 3', sub: 'Terminal 3 of 3' },
      { type: 'talk', npc: 'vega', sub: 'Bring the data back to Dr. Vega', say: [
        { say: ['DR. VEGA', "It is all here. The lab did not open a rift by accident. Somebody paid it to. The money trail ends in Punk City, in the Vipers' bank."] },
        { say: ['NOVA', 'Noted. That is where the Midnight Key vault sits too. Everything points home.'] }] },
      { type: 'entercar', sub: 'Back to your car' }
    ] });
  // 4. alley
  out.alley = walkMission({ id: 'alley', title: 'THE MAN IN THE ALLEY', reward: 900, ch: 2,
    brief: 'The Night Warden wants to talk, face to face, in an alley in Stone City.',
    steps: [
      { type: 'goto', npc: 'warden', r: 20, label: 'ALLEY', sub: 'Drive to the Stone City alley' },
      { type: 'exitcar', sub: 'Park and get out' },
      { type: 'talk', npc: 'warden', sub: 'Meet the Warden on foot', say: [
        { say: ['THE WARDEN', "You wrecked the Kingpin's crews and left the Walkers alone. That tells me something about you."] },
        { ask: ['THE WARDEN', "I only ask one thing. When this ends, what happens to the Key?", [
          { label: "It opens the vault. Then it is gone.", set: { warden: 'destroy' }, reply: "Good. Things like that should not exist." },
          { label: "It buys my freedom.", set: { warden: 'sell' }, reply: "Then we will meet again. Not as friends." }] ] },
        { say: ['THE WARDEN', "The Kingpin's ledger is in the back office of the old diner. Ledger names a Viper banker. Bring it to me."] }] },
      { type: 'hold', at: [C.cx + 75, C.cz - 55], r: 3, secs: 2.5, label: 'HOLD E — SEARCH THE OFFICE', sub: 'Search the diner office for the ledger' },
      { type: 'fight', at: [[C.cx + 62, C.cz - 40], [C.cx + 80, C.cz - 38], [C.cx + 70, C.cz - 70]], sub: 'The Kingpin kept guards. Fight', opt: { top: 0x3a3a4a, hp: 3, speed: 4 } },
      { type: 'talk', npc: 'warden', sub: 'Return the ledger to the Warden', say: [
        { say: ['THE WARDEN', "The Viper banker is the man who holds your vault. We will not meet again, but the city will remember who stopped the Kingpin."] }] },
      { type: 'entercar', sub: 'Back to your car' }
    ] });
  // 5. altar
  out.altar = walkMission({ id: 'altar', title: 'THE ALTAR OF SHARDS', reward: 1300, ch: 5,
    brief: 'The Oracle will tell you what the Key really is. Place your shards on the altar in the Titan City temple.',
    steps: [
      { type: 'goto', npc: 'oracle', r: 20, label: 'TEMPLE', sub: 'Drive to the Titan City temple' },
      { type: 'exitcar', sub: 'Park and get out' },
      { type: 'talk', npc: 'oracle', sub: 'Speak with the Oracle', say: [
        { say: ['THE ORACLE', "Three shards in your pocket and one on the way. The gods split the Key so no single hand could carry it."] },
        { say: ['THE ORACLE', "Place what you have on the altar. It will show you the vault, and what waits in it."] }] },
      { type: 'hold', at: [S.cx + 8, S.cz - 5], r: 3, secs: 3, label: 'HOLD E — PLACE THE SHARDS', sub: 'Place the shards on the altar' },
      { type: 'fight', at: [[S.cx - 10, S.cz - 25], [S.cx + 20, S.cz - 25]], sub: 'Viper raiders followed you. Fight', opt: { top: 0x5a1a8a, hp: 3, speed: 4.1 } },
      { type: 'talk', npc: 'oracle', sub: 'Hear what the altar showed', say: [
        { say: ['THE ORACLE', "The vault is in Punk City, below the bank. Whoever opens it holds a map to every city. That is what the Vipers want."] },
        { say: ['NOVA', 'A map to every city? That is bigger than a payday. We rob that bank tonight.'] }] },
      { type: 'entercar', sub: 'Back to your car' }
    ] });
  // 6. finale
  out.finale = walkMission({ id: 'finale', title: 'LAST WORDS', reward: 2000, ch: 6,
    brief: 'Razor is waiting on the Punk City plaza. This has to be settled on foot.',
    steps: [
      { type: 'goto', npc: 'razor', r: 18, label: 'RAZOR', sub: 'Drive to the plaza' },
      { type: 'exitcar', sub: 'Park and get out' },
      { type: 'talk', npc: 'razor', sub: 'Face Razor', say: [
        { say: ['RAZOR', "You made it. Five cities, four shards, one Key. And you came here on your own."] },
        { say: ['RAZOR', "I did not tell you everything. The Vipers were never my enemy. I took the Key from them because they would have used it. I wanted it for me."] },
        { ask: ['RAZOR', "So here we are. Hand it over?", [
          { label: "No. It ends tonight.", set: { end: 'fight' }, reply: "Then do not make me do this the hard way." },
          { label: "Take it. I am done.", set: { end: 'give' }, reply: "I knew you were smarter than the rest. But I am not taking it. Not anymore." }] ] }] },
      { type: 'fight', at: [[8, 30], [-8, 34], [0, 40]], sub: "Razor's crew move in. Fight", opt: { top: 0x1a1a22, hp: 4, speed: 4.2, dmg: 14 } },
      { type: 'talk', npc: 'razor', sub: 'Finish it with Razor', say: [
        { say: ['RAZOR', "You win. The Key is yours. I will vanish and no one will chase me, because you are not going to chase me, right?"] },
        { say: ['NOVA', 'That was the last of them. Punk City is yours.'] }] }
    ] });
  return out;
}
