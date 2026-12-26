// ═══════════════════════════════════════════════
// MISSIONS — a 10-step open-world story, one active at a time, each with a waypoint.
//  1 cash grab · 2 tail the courier · 3 getaway to Pay'n'Spray · 4 wreck the armoured truck · 5 stunt jumps
//  6 bank heist · 7 lay low · 8 Raven City tunnel rally · 9 Bay Bridge chase · 10 Grand Circuit vs Viper
// ═══════════════════════════════════════════════
var DELIVERY = { A: { x: -270, z: -30 }, B: { x: 270, z: 150 }, limit: 75 };
var RACE_CPS = [{ x: -210, z: -210 }, { x: 210, z: -210 }, { x: 210, z: 210 }, { x: -210, z: 210 }, { x: -210, z: -210 }];
var RING_CPS = [{ x: 0, z: -330 }, { x: 330, z: -330 }, { x: 330, z: 0 }, { x: 330, z: 330 }, { x: 0, z: 330 }, { x: -330, z: 330 }, { x: -330, z: 0 }, { x: -330, z: -330 }, { x: 0, z: -330 }];

function dist2car(p) { return Math.hypot(G.car.x - p.x, G.car.z - p.z); }

// Run through ordered checkpoints against the clock. Returns true when finished.
function runCheckpoints(st, cps, limit, R, dt, what) {
  if (st.stage === undefined) { st.stage = 0; st.idx = 0; }
  if (st.stage === 0) {
    if (dist2car(cps[0]) < R) { st.stage = 1; st.idx = 1; st.t = limit; toast(what + ' — GO!  ' + limit + 's', 1800, '#00ff88'); playCoin(); }
    return false;
  }
  st.t -= dt;
  if (dist2car(cps[st.idx]) < R) {
    st.idx++; playCoin();
    if (st.idx >= cps.length) return true;
    toast('CHECKPOINT ' + (st.idx - 1) + '/' + (cps.length - 1), 900, '#00ff88');
  }
  if (st.t <= 0) { st.stage = 0; st.idx = 0; toast(what + ' FAILED — drive back to the start', 2600, '#ff4433'); }
  return false;
}
function cpTarget(st, cps, label) {
  var p = (st.stage === 1) ? cps[st.idx] : cps[0];
  return { x: p.x, z: p.z, r: 14, label: st.stage === 1 ? label + ' ' + st.idx + '/' + (cps.length - 1) : label + ' START', color: 0x00ff88 };
}
function svcTarget(k, label) { var s = PLACES[k].svc; return { x: s.x, z: s.z, r: s.r, label: label || PLACES[k].name, color: PLACES[k].color }; }

var STORY = {
  cash: ["RAZOR", "Welcome to Punk City. Six cash bags fell off a Viper truck across downtown. Grab them before the street kids do.", "RAZOR", "Not bad, rookie. Now the real work starts."],
  tail: ["RAZOR", "A courier is carrying the Vipers' route map to Stone City. Stay close but not too close. Lose him and we lose the map.", "RAZOR", "Perfect. He never saw you. Stone City is our new playground."],
  getaway: ["MAYA", "The Stone City job went loud! Cops everywhere. Get to the Pay'n'Spray at Fog City. A new paint job and they forget your face.", "MAYA", "Fresh paint, clean slate. You drive like you were born in a getaway car."],
  armored: ["RAZOR", "Viper armoured truck is leaving Fog City for Punk City across the Bay Bridge. Wreck it and grab the loot.", "RAZOR", "That loot buys a lot of nitro. Back to the city, we have a bank to visit."],
  stunts: ["MAYA", "Four Eagles want proof you can fly. Hit three stunt jumps. Gorge, river, quarry, canal. Hit the ramps fast and straight.", "MAYA", "Three jumps and not a scratch. Okay, show off."],
  bank: ["RAZOR", "Time for the big one. The bank. Guard, vault, cash, out. The alarm gives you a minute.", "RAZOR", "Clean job. The heat is going to be insane."],
  lowlow: ["MAYA", "Every cop in town wants you. Get into Club Neon and stay there until it cools down.", "MAYA", "They lost you. Enjoy the music for a minute."],
  rally: ["VIPER", "You think you can beat me through Raven City? Meet me at the quarry. First one back through the mountain tunnel to Punk City wins.", "VIPER", "Lucky. It will not happen twice."],
  bayChase: ["RAZOR", "Viper's lieutenant is running for Fog City on the Bay Bridge in a reinforced sedan. Ram him off the road before he reaches the other side.", "RAZOR", "Now Viper has no one left. One last race."],
  circuit: ["VIPER", "One race. Punk City, Stone City, the coast, Fog City, the Bay Bridge and home. Loser leaves town.", "RAZOR", "You own the streets, kid. Punk City is yours."]
};
// Checkpoint run against VIPER: the rival appears when you cross the start line.
function rivalRun(st, dt, cps, limit, R, what, rivalTop) {
  if (st.stage === 1 && !G.rival) { spawnRival(cps, rivalTop); comm('VIPER', st.said ? 'Again? Fine.' : 'Eat my dust!', 2200); st.said = true; }
  var done = runCheckpoints(st, cps, limit, R, dt, what);
  if (done) { removeRival(); return true; }
  if (st.stage === 0 && G.rival) removeRival();
  if (G.rival && G.rival.finished) {
    st.stage = 0; st.idx = 0; removeRival();
    toast('VIPER BEAT YOU — drive back to the start', 3000, '#cc66ff'); comm('VIPER', 'Too slow, rookie. Try again.', 3000);
  }
  return false;
}
// ── open-world mission helpers ──
function owCity(id) { return OW.CITIES.filter(function (c) { return c.id === id; })[0]; }
function foeRoute(a, b, sp) { var p = OW.route(a.x, a.z, b.x, b.z); p.unshift({ x: a.x, z: a.z }); return OW.densify(p, sp || 60); }
function owService(id) { return OW.services().filter(function (s) { return s.id === id; })[0]; }
function nearestOf(list, f) { var b = null, bd = 1e18; list.forEach(function (it) { var d = dist2car(f(it)); if (d < bd) { bd = d; b = it; } }); return b; }
// foe waits at its start until the player arrives
function foeHoldUntilNear(st, R, line) {
  if (!st.f.hold) return false;
  if (foeDist(st.f) < R) { st.f.hold = false; if (line) comm(line[0], line[1], 2600); return true; }
  return false;
}
var CASH_BAGS = [[-150, -90], [90, -210], [210, 90], [150, 210], [-90, 150], [-210, 0]];

var MAIN = [
  { id: 'cash', title: 'CASH GRAB', reward: 200,
    brief: 'Six cash bags are lying around downtown. Collect them all. Fuel is low: the gas station is on the map.',
    start: function (st) { st.bags = CASH_BAGS.map(function (b) { return spawnPickup(b[0], b[1], 100, 0xffcc00, 'CASH BAG'); }); },
    target: function (st) { var left = st.bags.filter(function (b) { return !b.taken; }); var b = nearestOf(left, function (q) { return q; }); return b ? { x: b.x, z: b.z, r: 6, label: 'CASH', color: 0xffcc00 } : null; },
    sub: function (st) { return 'Cash bags: ' + st.bags.filter(function (b) { return b.taken; }).length + ' / ' + st.bags.length; },
    done: function (st) { return st.bags.every(function (b) { return b.taken; }); } },

  { id: 'tail', title: 'TAIL THE COURIER', reward: 350,
    brief: 'A courier leaves the east side of Punk City for Stone City. Follow him, but stay between 15 and 150 metres away.',
    start: function (st) {
      var A = { x: 210, z: 0 }, C = owCity('chrome');
      st.f = spawnFoe({ route: foeRoute(A, { x: C.cx, z: C.cz }), top: 33, label: 'COURIER', css: '#66ddff', look: { color: 0xe0d030, accent: 0x222200, roof: 0x111100 } });
      st.f.hold = true; st.lost = 0; st.close = 0; st.A = A;
    },
    target: function (st) { return st.f ? { x: st.f.car.x, z: st.f.car.z, r: 8, label: 'COURIER', color: 0x66ddff } : null; },
    sub: function (st) { if (st.f.hold) return 'Drive to the courier on the east avenue'; var d = Math.round(foeDist(st.f)); return 'Distance ' + d + ' m' + (st.lost > 0 ? '  —  CLOSE IN!' : ''); },
    update: function (st, dt) {
      var f = st.f; if (!f) return false;
      if (foeHoldUntilNear(st, 60, ['COURIER', 'Is that a tail? Not this time.'])) return false;
      if (f.hold) return false;
      var d = foeDist(f);
      st.lost = d > 150 ? st.lost + dt : 0; st.close = d < 15 ? st.close + dt : 0;
      if (st.close > 3) { st.close = 0; f.boost = 4; toast('YOU SPOOKED HIM — he is running!', 1800, '#ff8844'); }
      if (st.lost > 10) { toast('LOST THE COURIER — he is waiting at the start again', 2800, '#ff4433'); removeFoe(f); this.start(st); }
      return f.rt.finished && d < 90;
    },
    done: function () { return false; } },

  { id: 'getaway', title: "GETAWAY AT PAY'N'SPRAY", reward: 450,
    brief: "Pick up your crew in Stone City, then lose the cops at the Pay'n'Spray in Fog City.",
    start: function (st) { st.stage = 0; st.spot = { x: owCity('chrome').cx + 90, z: owCity('chrome').cz - 90 }; st.sp = owService('svc-port'); },
    target: function (st) {
      if (st.stage === 0) return { x: st.spot.x, z: st.spot.z, r: 10, label: 'CREW PICKUP', color: 0x66ddff };
      return { x: st.sp.x, z: st.sp.z, r: st.sp.r, label: "PAY'N'SPRAY", color: 0xff2fb8 };
    },
    sub: function (st) { return st.stage === 0 ? 'Meet your crew in Stone City' : (G.stars > 0 ? 'Wanted ' + G.stars + '★ — get to Fog City' : 'Clean — roll into the Pay\'n\'Spray'); },
    update: function (st, dt) {
      if (st.stage === 0) { if (dist2car(st.spot) < 10) { st.stage = 1; setStars(Math.max(G.stars, 2)); playCoin(); comm('MAYA', 'Cops are all over you! Fog City, go go go!', 3000); } return false; }
      return !!G.flags.sprayed || (G.stars === 0 && dist2car(st.sp) < st.sp.r + 6);
    },
    done: function () { return false; } },

  { id: 'armored', title: 'WRECK THE ARMOURED TRUCK', reward: 600,
    brief: 'A Viper armoured truck rolls out of Fog City toward Punk City. Ram it until it breaks down, then grab the loot.',
    start: function (st) {
      var P = owCity('port'), B = { x: 0, z: 300 };
      st.route = foeRoute({ x: P.cx, z: P.cz }, B);
      st.mk = function () { st.f = spawnFoe({ route: st.route, top: 35, hp: 130, label: 'ARMOURED TRUCK', css: '#ff6644', look: { color: 0x44505a, accent: 0x1a1d20, roof: 0x22262a } }); st.f.name = 'TRUCK'; st.f.hold = true; };
      st.mk(); st.loot = null;
    },
    target: function (st) {
      if (st.loot) { var b = nearestOf(st.loot.filter(function (q) { return !q.taken; }), function (q) { return q; }); return b ? { x: b.x, z: b.z, r: 6, label: 'LOOT', color: 0xffcc00 } : null; }
      return st.f ? { x: st.f.car.x, z: st.f.car.z, r: 9, label: 'TRUCK', color: 0xff6644 } : null;
    },
    sub: function (st) { if (st.loot) return 'Grab the loot: ' + st.loot.filter(function (q) { return !q.taken; }).length + ' left'; if (st.f.hold) return 'Find the truck in Fog City'; return 'Truck armour: ' + Math.max(0, Math.round(st.f.hp / st.f.maxHp * 100)) + '%'; },
    update: function (st, dt) {
      var f = st.f;
      if (!st.loot) {
        if (f) {
          foeHoldUntilNear(st, 70, ['RAZOR', 'Truck is moving! Ram it from behind, hit it hard.']);
          if (f.dead) { st.loot = [[-6, 0], [6, 0], [0, 8]].map(function (o) { return spawnPickup(f.car.x + o[0], f.car.z + o[1], 250, 0xffcc00, 'LOOT'); }); }
          else if (f.rt.finished) { toast('THE TRUCK GOT AWAY — it is back at Fog City', 2800, '#ff4433'); removeFoe(f); st.mk(); }
        }
        return false;
      }
      return st.loot.every(function (q) { return q.taken; });
    },
    done: function () { return false; } },

  { id: 'stunts', title: 'STUNT JUMPS', reward: 700,
    brief: 'Launch off 3 stunt ramps. Hit the glowing ramp at 56+ km/h, pointing the way the arrow shows.',
    sub: function () { var n = Object.keys(G.jumps).length; return 'Stunt jumps: ' + Math.min(3, n) + ' / 3  (' + OW.JUMPS.length + ' in the world)'; },
    target: function () { var left = OW.JUMPS.filter(function (j) { return !G.jumps[j.id]; }); var j = nearestOf(left, function (q) { return q; }); return j ? { x: j.x, z: j.z, r: 10, label: j.name, color: 0xffcc00 } : null; },
    done: function () { return Object.keys(G.jumps).length >= 3; } },

  { id: 'bank', title: 'THE BIG SCORE', reward: 0,
    brief: 'Rob the BANK: knock out the guard, crack the vault, grab the cash and get out before the alarm brings the police.',
    target: function () { return svcTarget('bank'); },
    sub: function () { return bankHint(); },
    timer: function () { return (G.bank.stage >= 2 && G.bank.alarmT > 0 && !G.bank.done) ? G.bank.alarmT : null; },
    done: function () { return !!G.flags.bankDone; } },

  { id: 'lowlow', title: 'LAY LOW', reward: 300,
    brief: 'The heat is on! Hide inside CLUB NEON until the police lose interest.',
    target: function () { return svcTarget('club', 'HIDE HERE'); },
    sub: function () { return G.stars > 0 ? 'Wanted: ' + G.stars + '★ — get to the club!' : (G.clubSecs >= 6 ? 'You are clean' : 'Spend a moment inside CLUB NEON'); },
    done: function () { return G.stars === 0 && G.clubSecs >= 6; } },

  { id: 'rally', title: 'RAVEN CITY TUNNEL RALLY', reward: 900,
    brief: 'Race Viper from Raven City back to Punk City through the mountain tunnel. Cross the START marker to begin.',
    start: function (st) {
      var C = owCity('iron'); st.stage = 0; st.idx = 0;
      st.cps = OW.trackFrom([{ x: C.cx, z: C.cz }, { x: 0, z: -300 }], 150); st.limit = Math.round(OW.trackLength(st.cps) / 36 + 25);
    },
    target: function (st) { return cpTarget(st, st.cps, 'RALLY'); },
    sub: function (st) { return st.stage === 0 ? 'Drive to the START marker in Raven City' : 'Checkpoint ' + Math.min(st.idx, st.cps.length - 1) + ' / ' + (st.cps.length - 1); },
    timer: function (st) { return st.stage === 1 ? st.t : null; },
    update: function (st, dt) { return rivalRun(st, dt, st.cps, st.limit, 22, 'RALLY', 50); },
    done: function () { return false; } },

  { id: 'bayChase', title: 'BAY BRIDGE CHASE', reward: 900,
    brief: "Viper's lieutenant is making a run for Fog City over the Bay Bridge. Wreck his car before he gets across.",
    start: function (st) {
      st.route = foeRoute({ x: 0, z: 300 }, { x: owCity('port').cx, z: owCity('port').cz });
      st.mk = function () { st.f = spawnFoe({ route: st.route, top: 44, hp: 100, label: 'LIEUTENANT', css: '#cc66ff', look: { color: 0x6a1bb0, accent: 0x15002a, roof: 0x0a0014, stripe: true } }); st.f.name = 'LIEUTENANT'; st.f.hold = true; };
      st.mk();
    },
    target: function (st) { return st.f ? { x: st.f.car.x, z: st.f.car.z, r: 9, label: 'LIEUTENANT', color: 0xcc66ff } : null; },
    sub: function (st) { return st.f.hold ? 'Drive to the south gate of Punk City' : 'His car: ' + Math.max(0, Math.round(st.f.hp / st.f.maxHp * 100)) + '%'; },
    update: function (st, dt) {
      var f = st.f; foeHoldUntilNear(st, 80, ['VIPER', 'You will never catch me!']);
      if (f.dead) { return true; }
      if (f.rt.finished) { toast('HE ESCAPED TO FOG CITY — try again', 2800, '#ff4433'); removeFoe(f); st.mk(); }
      return false;
    },
    done: function () { return false; } },

  { id: 'circuit', title: 'THE GRAND CIRCUIT', reward: 2000,
    brief: 'Final showdown. One lap: Stone City, the coast road, Fog City, Bay Bridge and home. Beat Viper. Use your nitro!',
    start: function (st) { st.stage = 0; st.idx = 0; st.cps = OW.trackCps('bayloop', 150); st.limit = Math.round(OW.trackLength(st.cps) / 40 + 30); },
    target: function (st) { return cpTarget(st, st.cps, 'CIRCUIT'); },
    sub: function (st) { return st.stage === 0 ? 'Drive to the start marker at the east gate' : 'Checkpoint ' + Math.min(st.idx, st.cps.length - 1) + ' / ' + (st.cps.length - 1); },
    timer: function (st) { return st.stage === 1 ? st.t : null; },
    update: function (st, dt) { return rivalRun(st, dt, st.cps, st.limit, 24, 'GRAND CIRCUIT', 56); },
    done: function () { return false; } }
];

var BONUS = [
  { id: 'pump', title: 'DEMOLITION', brief: 'Blow up a pump at the gas station.', reward: 200 },
  { id: 'rampage25', title: 'ROAD RAGE', brief: 'Run over 25 pedestrians in total.', reward: 300 },
  { id: 'speed150', title: 'SPEED DEMON', brief: 'Reach 150 km/h (needs the ENGINE upgrade or nitro).', reward: 250 },
  { id: 'survive', title: 'MOST WANTED', brief: 'Survive 30 seconds at 4+ stars.', reward: 400 },
  { id: 'jumps6', title: 'DAREDEVIL', brief: 'Land all ' + 6 + ' stunt jumps in the world.', reward: 1000 },
  { id: 'tunnels', title: 'MOLE RUN', brief: 'Drive through both mountain tunnels.', reward: 500 }
];


// ───────── runtime ─────────
function initMissions() {
  G.m = { cur: 0, st: {} }; G.flags = {}; G.bonus = {}; G.surv = 0;
  if (typeof initStory === 'function') { ensureCampaign(); initStory(); }
  startMission();
}
function curMission() { return ML()[G.m.cur] || null; }
function startMission() {
  var m = curMission(); if (!m) return;
  G.m.st = {}; if (typeof clearActors === 'function') clearActors(); if (typeof storyBeforeMission === 'function') storyBeforeMission();
  if (m.start) m.start.call(m, G.m.st);
  toast('MISSION ' + (G.m.cur + 1) + '/' + ML().length + ': ' + m.title, 2800, '#ffcc00');
  var sl = STORY[m.id]; if (sl && !m.intro) setTimeout(function () { if (G.m && curMission() === m && !(typeof SG !== 'undefined' && SG.open)) comm(sl[0], sl[1]); }, m.intro ? 9000 : 1200);
  if (typeof storyOnMissionStart === 'function') storyOnMissionStart(m);
  if (typeof accCheckpoint === 'function') accCheckpoint();
}
function mEvent(name) { G.flags[name] = true; }

function updateMissions(dt) {
  if (G.gm !== 'story') return;
  var m = curMission();
  if (m) {
    var fin = false;
    if (m.update) fin = m.update.call(m, G.m.st, dt);
    if (!fin && m.done) fin = m.done(G.m.st);
    if (fin) completeMission(m);
  }
  // reactive one-liners (each once)
  G.said = G.said || {};
  if (!G.said.low && G.car.fuel < 20 && G.car.fuel > 0) { G.said.low = true; comm('RAZOR', "Fuel's getting low. Gas station's marked on your map.", 3000); }
  if (!G.said.hurt && G.car.health < 40) { G.said.hurt = true; comm('MAYA', "That car's smoking! Bring it to the garage.", 3000); }
  if (!G.said.cops && G.stars > 0 && curMission() && curMission().id !== 'heat' && curMission().id !== 'rampage') { G.said.cops = true; comm('RAZOR', "Cops! Keep moving, break their line of sight.", 3000); }
  // bonus challenges
  if (!G.bonus.rampage25 && G.kills >= 25) bonusDone('rampage25');
  if (!G.bonus.speed150 && Math.hypot(G.car.vx, G.car.vz) * Core.KMH >= 150) bonusDone('speed150');
  if (!G.bonus.survive) { if (G.stars >= 4) { G.surv += dt; if (G.surv >= 30) bonusDone('survive'); } else G.surv = 0; }
}
function completeMission(m) {
  var rw = Math.round(m.reward * ((typeof storyMul === 'function' && G.gm === 'story') ? storyMul() : 1)); G.money += rw; G.score += rw;
  playCoin(); if (typeof storyOnMissionDone === 'function') storyOnMissionDone(m);
  var n = G.m.cur + 1;
  triggerDrama('MISSION COMPLETE', m.title, rw ? '+$' + rw : '', '#0ffcd4');
  var so = STORY[m.id]; if (so) comm(so[2], so[3]);
  if (typeof mpMissionDone === 'function') mpMissionDone(m.id, n);
  G.m.cur++;
  if (G.m.cur >= ML().length) { setTimeout(triggerWin, 1800); G.m.st = {}; if (typeof clearActors === 'function') clearActors(); return; }
  startMission();
}
function bonusDone(id) {
  if (G.bonus[id]) return; G.bonus[id] = true;
  var b = BONUS.filter(function (x) { return x.id === id; })[0];
  G.money += b.reward; G.score += b.reward; playCoin();
  toast('BONUS: ' + b.title + '  +$' + b.reward, 2600, '#ffcc00');
}

// ───────── HUD hooks ─────────
function currentTarget() {
  if (G.gm !== 'story') return mpTarget();
  if (G.event && G.event.flag) return G.event.flag;
  var m = curMission(); if (!m || !m.target || !G.m) return null;
  return m.target(G.m.st) || null;
}
function missionTimer() { if (G.gm !== 'story') return mpTimer(); var m = curMission(); return (m && m.timer) ? m.timer(G.m.st) : null; }
function missionHudInfo() {
  if (G.gm !== 'story') return mpHudInfo();
  var m = curMission();
  if (!m) return { title: 'ALL MISSIONS DONE', sub: '' };
  return { title: (G.m.cur + 1) + '/' + ML().length + ' · ' + m.title, sub: (m.sub ? m.sub(G.m.st) : m.brief) };
}
function bankHint() {
  if (G.mode !== 'foot' || G.place !== 'bank') return 'Park on the ring and press ACT to go inside';
  var b = G.bank;
  if (b.stage === 0) return 'Knock out the guard (punch him 3 times)';
  if (b.stage === 1) return 'Crack the vault at the back wall';
  if (b.stage === 2) return 'Grab the cash!';
  return 'GET OUT through the front door!';
}
