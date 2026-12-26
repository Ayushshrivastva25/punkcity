// ═══════════════════════════════════════════════════════════
// PUNK CITY — ROLE HEIST (multiplayer rules, server side, no sockets in here so it is unit-testable)
// 2 to 5 players, one timed round (15 min). Roles are given in this order by player count:
//   2: THIEF + POLICE   3: + MERCHANT   4: + QUEEN   5: + MAN
// Every role has its own independent task. First to finish wins; the round clock running out is a draw.
//   THIEF     loot banks and shops in all five cities until $12,000.  Hunted by police.
//   POLICE    find the hidden thief and hold him inside 32 m for 8 s in total (the arrest meter fills while close, drains while away).
//   MERCHANT  pick up parcels and deliver them across the map until $9,000.
//   QUEEN     find 12 hidden gems spread over the five cities.
//   MAN       bounty hunter: take down 5 marked convoys, one after another.
// ═══════════════════════════════════════════════════════════
const Core = require('./public/js/core.js');
const OW = require('./public/js/openworld.js');
let inited = false;
function ensure() { if (!inited) { OW.init(); inited = true; } }

const ROLES = ['thief', 'police', 'merchant', 'queen', 'man'];
const START_CITY = { thief: 'chrome', police: 'punk', merchant: 'sunset', queen: 'iron', man: 'port' };
const CFG = { dur: 900, thiefGoal: 12000, merchGoal: 9000, gems: 12, manN: 5, arrestNeed: 8, arrestR: 32, pingEvery: 25, pingLen: 6,
  bank: { pay: 2000, cd: 100, alarm: 12 }, shop: { pay: 450, cd: 50, alarm: 6 }, actR: 16, manGap: 35 };
CFG.xcd = 75; CFG.xcdMid = 37; CFG.spikeCost = 300; CFG.leader = 0.7; CFG.midnight = 180; CFG.blockLife = 25; CFG.blockRange = 150; CFG.decoyLen = 10;
const CITY_IDS = ['punk', 'port', 'chrome', 'iron', 'sunset'];
function cityOf(id) { return id === 'punk' ? OW.MAIN : OW.CITIES.filter(c => c.id === id)[0]; }
function mulberry(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// a point on a road, somewhere inside a city
function poi(city, rnd, minR, maxR) {
  const c = cityOf(city);
  for (let k = 0; k < 20; k++) {
    const a = rnd() * 6.2832, r = minR + rnd() * (maxR - minR), x = c.cx + Math.cos(a) * r, z = c.cz + Math.sin(a) * r, p = OW.nearestRoadPoint(x, z);
    if (p && Math.hypot(p.x - c.cx, p.z - c.cz) < c.ext * 0.8) return { x: Math.round(p.x), z: Math.round(p.z), a: p.a || 0 };
  }
  return { x: Math.round(c.cx), z: Math.round(c.cz), a: 0 };
}

function newGame(ids, now, seed) {
  ensure();
  const rnd = mulberry(seed || (Date.now() & 0x7fffffff)), n = ids.length;
  const order = ids.slice(); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const g = { t0: now, dur: CFG.dur, over: false, winner: null, reason: '', roles: {}, p: {}, starts: {}, lastPing: now, reveal: 0, arrest: 0, arrestPeak: 0,
    banks: [], shops: [], gems: [], jobs: [], job: null, jobN: 0, jam: false, blocks: [], decoy: null, man: { idx: 0, last: now, list: [] }, seed: seed || 0 };
  order.forEach((id, i) => { g.roles[id] = ROLES[i]; g.p[id] = { role: ROLES[i], money: 0, gems: 0, loot: 0, lastAct: 0, xcd: 0 }; });
  const has = r => Object.values(g.roles).indexOf(r) >= 0;
  // starts: a different city for every role
  ids.forEach(id => { const r = g.roles[id], p = poi(START_CITY[r], rnd, 20, 90); g.starts[id] = { x: p.x, z: p.z, a: p.a }; });
  if (has('thief')) {
    CITY_IDS.forEach(cid => { const b = poi(cid, rnd, 30, 110); g.banks.push({ id: 'b-' + cid, city: cid, x: b.x, z: b.z, cd: 0 }); for (let i = 0; i < 4; i++) { const s = poi(cid, rnd, 40, 170); g.shops.push({ id: 's-' + cid + i, city: cid, x: s.x, z: s.z, cd: 0 }); } });
  }
  if (has('queen')) {
    const per = [3, 3, 2, 2, 2]; CITY_IDS.forEach((cid, k) => { for (let i = 0; i < per[k]; i++) { const q = poi(cid, rnd, 30, 190); g.gems.push({ id: 'g-' + cid + i, city: cid, x: q.x, z: q.z, got: false }); } });
  }
  if (has('merchant')) { for (let i = 0; i < 40; i++) g.jobs.push(makeJob(g, rnd, i)); g.job = g.jobs[0]; }
  if (has('man')) {
    const cs = ['chrome', 'iron', 'sunset', 'port', 'punk'], nm = ['THE SMUGGLER', 'THE COUNTERFEITER', 'THE WARLORD', 'THE FIXER', 'THE KINGPIN'];
    g.man.list = cs.map((c, i) => ({ city: c, name: nm[i], hp: 90 + i * 25 }));
  }
  return g;
}
function makeJob(g, rnd, i) {
  const a = CITY_IDS[Math.floor(rnd() * 5)]; let b = a; while (b === a) b = CITY_IDS[Math.floor(rnd() * 5)];
  const from = poi(a, rnd, 20, 120), to = poi(b, rnd, 20, 120), d = Math.hypot(from.x - to.x, from.z - to.z);
  return { id: 'j' + i, from: { x: from.x, z: from.z, city: a }, to: { x: to.x, z: to.z, city: b }, pay: 800 + Math.round(d / 4), stage: 0 };
}

function goalOf(g, id) {
  const r = g.roles[id];
  return r === 'thief' ? CFG.thiefGoal : r === 'merchant' ? CFG.merchGoal : r === 'queen' ? CFG.gems : r === 'man' ? CFG.manN : CFG.arrestNeed;
}
function progress(g, id) {
  const r = g.roles[id], p = g.p[id];
  if (r === 'thief' || r === 'merchant') return Math.min(1, p.money / goalOf(g, id));
  if (r === 'queen') return Math.min(1, p.gems / CFG.gems);
  if (r === 'man') return Math.min(1, g.man.idx / CFG.manN);
  return Math.min(1, g.arrestPeak / CFG.arrestNeed);
}
function standings(g, players) {
  return Object.keys(g.roles).map(id => ({ id, name: players && players[id] ? players[id].name : '?', color: players && players[id] ? players[id].color : '#fff', role: g.roles[id], pct: Math.round(progress(g, id) * 100), money: Math.round(g.p[id].money) }))
    .sort((a, b) => b.pct - a.pct);
}
function finish(g, winnerId, reason) { if (g.over) return; g.over = true; g.winner = winnerId || null; g.reason = reason; }
// time up: the highest percentage of their own goal wins, equal best = a draw
function timeUp(g) {
  const ids = Object.keys(g.roles); if (!ids.length) return finish(g, null, 'TIME IS UP');
  const sc = ids.map(i => ({ i, p: progress(g, i) })).sort((a, b) => b.p - a.p);
  if (sc.length > 1 && Math.abs(sc[0].p - sc[1].p) < 1e-9) finish(g, null, 'TIME IS UP: IT IS A DRAW');
  else finish(g, sc[0].i, 'TIME IS UP: ' + g.roles[sc[0].i].toUpperCase() + ' LED WITH ' + Math.round(sc[0].p * 100) + '%');
}
const midnight = (g, now) => now - g.t0 >= (g.dur - CFG.midnight) * 1000;
function checkWin(g) {
  Object.keys(g.roles).forEach(id => { if (!g.over && g.roles[id] !== 'police' && progress(g, id) >= 1) finish(g, id, g.roles[id] === 'thief' ? 'THE THIEF GOT AWAY WITH IT' : g.roles[id] === 'merchant' ? 'THE MERCHANT MADE HIS FORTUNE' : g.roles[id] === 'queen' ? 'THE QUEEN FOUND ALL THE GEMS' : 'THE MAN TOOK DOWN ALL FIVE TARGETS'); });
}
const near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) <= r;

// ───────── player action ─────────
function act(g, id, a, pos, now) {
  if (g.over) return { ok: false, why: 'over' };
  const role = g.roles[id], p = g.p[id]; if (!role || !p || !pos) return { ok: false, why: 'no role' };
  const k = String(a.k || ''), tid = String(a.id || '');
  if (now - p.lastAct < 800) return { ok: false, why: 'slow down' };
  let res = { ok: false, why: 'nothing here' };
  if (k === 'loot' && role === 'thief') {
    const t = g.banks.concat(g.shops).filter(x => x.id === tid)[0];
    if (!t) res = { ok: false, why: 'unknown target' };
    else if (!near(pos, t, CFG.actR)) res = { ok: false, why: 'too far' };
    else if (now < t.cd) res = { ok: false, why: 'cleaned out. Come back later' };
    else { const bank = tid[0] === 'b', c = bank ? CFG.bank : CFG.shop; t.cd = now + c.cd * 1000; p.money += c.pay; p.loot++; g.reveal = Math.max(g.reveal, now + c.alarm * 1000);
      res = { ok: true, got: c.pay, alarm: c.alarm, what: bank ? 'BANK' : 'SHOP', city: t.city, thiefPos: { x: t.x, z: t.z } }; }
  } else if (k === 'pick' && role === 'merchant') {
    const j = g.job; if (!j || j.id !== tid) res = { ok: false, why: 'wrong job' };
    else if (j.stage !== 0) res = { ok: false, why: 'already loaded' };
    else if (!near(pos, j.from, CFG.actR)) res = { ok: false, why: 'too far' };
    else { j.stage = 1; res = { ok: true, loaded: true }; }
  } else if (k === 'drop' && role === 'merchant') {
    const j = g.job; if (!j || j.id !== tid || j.stage !== 1) res = { ok: false, why: 'no parcel' };
    else if (!near(pos, j.to, CFG.actR)) res = { ok: false, why: 'too far' };
    else { p.money += j.pay; res = { ok: true, got: j.pay }; g.jobN++; g.job = g.jobs[g.jobN % g.jobs.length]; g.job = Object.assign({}, g.job, { id: 'j' + (g.jobN + 1000), stage: 0 }); }
  } else if (k === 'gem' && role === 'queen') {
    const gm = g.gems.filter(x => x.id === tid)[0];
    if (!gm || gm.got) res = { ok: false, why: 'gone' };
    else if (!near(pos, gm, CFG.actR)) res = { ok: false, why: 'too far' };
    else { gm.got = true; p.gems++; res = { ok: true, gems: p.gems }; }
  } else if (k === 'kill' && role === 'man') {
    const idx = a.idx | 0;
    if (idx !== g.man.idx) res = { ok: false, why: 'wrong contract' };
    else if (now - g.man.last < CFG.manGap * 1000) res = { ok: false, why: 'too soon' };
    else { g.man.idx++; g.man.last = now; res = { ok: true, idx: g.man.idx, bounty: 1500 }; p.money += 1500; }
  }
  if (res.ok) { p.lastAct = now; checkWin(g); }
  return res;
}

// ───────── cross-role ability (one per role, shared 75 s cooldown, halved in the midnight phase) ─────────
// returns { ok, why?, fx:[{to:[ids]|'all', e:{...}}] }
function ability(g, id, a, pos, now, posBy) {
  if (g.over) return { ok: false, why: 'over' };
  const role = g.roles[id], p = g.p[id]; if (!role || !p || !pos) return { ok: false, why: 'no role' };
  if (now < p.xcd) return { ok: false, why: 'ability recharging (' + Math.ceil((p.xcd - now) / 1000) + 's)' };
  const rivals = Object.keys(g.roles).filter(i => i !== id && posBy[i]);
  const nearest = rivals.sort((x, y) => Math.hypot(posBy[x].x - pos.x, posBy[x].z - pos.z) - Math.hypot(posBy[y].x - pos.x, posBy[y].z - pos.z))[0];
  let res = null;
  if (role === 'thief') { if (g.jam) return { ok: false, why: 'already jamming' }; g.jam = true; res = { ok: true, what: 'NEXT POLICE PING JAMMED', fx: [] }; }
  else if (role === 'police') {
    const x = +a.x, z = +a.z; if (!isFinite(x) || !isFinite(z)) return { ok: false, why: 'bad spot' };
    if (Math.hypot(x - pos.x, z - pos.z) > CFG.blockRange + 5) return { ok: false, why: 'too far (max 150 m)' };
    const b = { id: 'blk' + now, x: Math.round(x), z: Math.round(z), until: now + CFG.blockLife * 1000 }; g.blocks.push(b);
    res = { ok: true, what: 'ROADBLOCK PLACED', fx: [{ to: 'all', e: { k: 'block', x: b.x, z: b.z, life: CFG.blockLife } }] };
  } else if (role === 'merchant') {
    if (p.money < CFG.spikeCost) return { ok: false, why: 'needs $' + CFG.spikeCost };
    if (!nearest) return { ok: false, why: 'no rival' };
    p.money -= CFG.spikeCost; res = { ok: true, what: 'SPIKE STRIP LAID', fx: [{ to: [nearest], e: { k: 'spike', secs: 5 } }] };
  } else if (role === 'queen') {
    const x = +a.x, z = +a.z; if (!isFinite(x) || !isFinite(z)) return { ok: false, why: 'bad spot' };
    g.decoy = { id, x: Math.round(x), z: Math.round(z), until: now + CFG.decoyLen * 1000 };
    res = { ok: true, what: 'FALSE MARKER SET', fx: [] };
  } else if (role === 'man') {
    if (!nearest) return { ok: false, why: 'no rival' };
    res = { ok: true, what: 'GANG WAVE SENT', fx: [{ to: [nearest], e: { k: 'wave', n: 3 } }] };
  }
  p.xcd = now + (midnight(g, now) ? CFG.xcdMid : CFG.xcd) * 1000;
  return res;
}

// ───────── 4 Hz tick: arrest meter, pings, clock ─────────
function tick(g, dt, posBy, now) {
  const ev = [];
  if (g.over) return ev;
  if (now - g.t0 >= g.dur * 1000) { timeUp(g); return ev; }
  if (now - g.lastPing >= CFG.pingEvery * 1000) { g.lastPing = now; if (g.jam) { g.jam = false; ev.push({ k: 'jammed' }); } else { g.reveal = Math.max(g.reveal, now + CFG.pingLen * 1000); ev.push({ k: 'ping' }); } }
  g.blocks = g.blocks.filter(b => b.until > now);
  const th = Object.keys(g.roles).filter(i => g.roles[i] === 'thief')[0], pol = Object.keys(g.roles).filter(i => g.roles[i] === 'police')[0];
  if (th && pol && posBy[th] && posBy[pol]) {
    if (near(posBy[th], posBy[pol], CFG.arrestR)) g.arrest += dt; else g.arrest = Math.max(0, g.arrest - dt * 1.2);
    g.arrestPeak = Math.max(g.arrestPeak, g.arrest);
    if (g.arrest >= CFG.arrestNeed) finish(g, pol, 'THE THIEF WAS ARRESTED');
  }
  return ev;
}

// what one player is told (private view)
function view(g, id, posBy, now, players) {
  const r = g.roles[id], v = { role: r, t: Math.max(0, Math.round(g.dur - (now - g.t0) / 1000)), board: standings(g, players), money: Math.round(g.p[id].money), pct: Math.round(progress(g, id) * 100) };
  v.mid = midnight(g, now); v.xcd = Math.max(0, Math.ceil((g.p[id].xcd - now) / 1000)); v.blocks = g.blocks.map(b => ({ x: b.x, z: b.z, left: Math.round((b.until - now) / 1000) }));
  v.leaders = Object.keys(g.roles).filter(i => i !== id && progress(g, i) >= CFG.leader && posBy[i]).map(i => {
    const dc = g.decoy && g.decoy.id === i && g.decoy.until > now, q = dc ? g.decoy : posBy[i];
    return { id: i, name: players && players[i] ? players[i].name : '?', role: g.roles[i], x: Math.round(q.x), z: Math.round(q.z) };
  });
  const th = Object.keys(g.roles).filter(i => g.roles[i] === 'thief')[0];
  if (r === 'thief') {
    v.cd = g.banks.concat(g.shops).filter(t => t.cd > now).map(t => [t.id, Math.round((t.cd - now) / 1000)]);
    let nd = 1e9; Object.keys(g.roles).forEach(i => { if (g.roles[i] === 'police' && posBy[i] && posBy[id]) nd = Math.min(nd, Math.hypot(posBy[i].x - posBy[id].x, posBy[i].z - posBy[id].z)); });
    v.policeNear = nd < 1e9 ? Math.round(nd) : null; v.revealed = now < g.reveal;
  } else if (r === 'police') {
    v.arrest = +(g.arrest / CFG.arrestNeed).toFixed(2);
    if (th && now < g.reveal && posBy[th]) v.thief = { x: Math.round(posBy[th].x), z: Math.round(posBy[th].z), left: Math.round((g.reveal - now) / 1000) };
    v.nextPing = Math.max(0, Math.round(CFG.pingEvery - (now - g.lastPing) / 1000));
  } else if (r === 'merchant') v.job = g.job;
  else if (r === 'queen') v.gems = g.gems.filter(x => !x.got).map(x => [x.id, x.x, x.z]);
  else if (r === 'man') { v.idx = g.man.idx; v.contract = g.man.list[Math.min(g.man.idx, g.man.list.length - 1)]; v.wait = Math.max(0, Math.round(CFG.manGap - (now - g.man.last) / 1000)); }
  return v;
}
// what a player gets once, at the start
function intro(g, id) {
  const r = g.roles[id], o = { role: r, dur: g.dur, goal: goalOf(g, id) };
  if (r === 'thief') { o.banks = g.banks; o.shops = g.shops; }
  if (r === 'queen') o.gemCount = CFG.gems;
  if (r === 'man') o.contracts = g.man.list;
  return o;
}
function leave(g, id) {
  if (g.over) return;
  const left = Object.keys(g.roles).filter(i => i !== id);
  delete g.roles[id]; delete g.p[id];
  const th = left.filter(i => g.roles[i] === 'thief')[0];
  if (left.length < 2) finish(g, left[0] || null, 'THE OTHER PLAYERS LEFT');
  else if (g.roles[id] === undefined) { /* role gone: nothing else to do, round continues */ }
  if (!g.over && !th && Object.values(g.roles).indexOf('police') >= 0 && !left.some(i => g.roles[i] === 'thief')) { /* thief left: police win */ const pol = left.filter(i => g.roles[i] === 'police')[0]; if (pol) finish(g, pol, 'THE THIEF LEFT THE CITY'); }
}

module.exports = { CFG, ROLES, START_CITY, newGame, act, ability, midnight, timeUp, tick, view, intro, standings, progress, leave, finish, goalOf };
