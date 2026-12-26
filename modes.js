// ═══════════════════════════════════════════════
// PUNK CITY — multiplayer game modes (pure logic, no sockets)
//   race  : everyone races the same laps; server validates checkpoints in order
//   chase : one robber vs police players; cops win by holding the robber, robber wins by surviving
// ═══════════════════════════════════════════════
const RACE_CPS = [               // index 0 = start/finish line. All points sit on real roads.
  { x: -210, z: -210 }, { x: 0, z: -210 }, { x: 210, z: -210 }, { x: 210, z: 0 },
  { x: 210, z: 210 }, { x: 0, z: 210 }, { x: -210, z: 210 }, { x: -210, z: 0 }
];
const OW = require('./public/js/openworld.js');
const RACE_LAPS = 2, CP_RADIUS = 20, CP_SLACK = 55;       // slack: server only has the last 10Hz position
const CHASE_TIME = 150, CHASE_TIME_OBJ = 240, OBJ_RADIUS = 28, BUST_RADIUS = 10, BUST_TIME = 5;

// ───────── TRACKS (open world) ─────────
// 'city' = the classic 8-corner downtown lap; the others are generated from real roads by openworld.js (same data on client and server).
const TRACK_CACHE = {};
function raceTrack(id) {
  const def = OW.TRACKS[id];
  if (!def || !def.wps) return { id: 'city', name: OW.TRACKS.city.name, cps: RACE_CPS, laps: RACE_LAPS, cpR: 18 };
  if (!TRACK_CACHE[id]) {
    const cps = OW.trackCps(id, 150);
    if (cps.length > 3 && dist(cps[cps.length - 1], cps[0]) < 60) cps.pop();          // closed loop: the finish line is cps[0]
    TRACK_CACHE[id] = { id, name: def.name, cps, laps: def.laps, cpR: 26 };
  }
  return TRACK_CACHE[id];
}
function trackList() { return Object.keys(OW.TRACKS).map(id => ({ id, name: OW.TRACKS[id].name, desc: OW.TRACKS[id].desc, laps: OW.TRACKS[id].laps })); }

function dist(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }

// ───────── RACE ─────────
function raceStarts(n, cps) {          // 2-wide grid behind the line, facing +x (city) or along the first leg (open-world tracks)
  const out = [];
  if (cps) {
    const a = Math.atan2(cps[1].x - cps[0].x, cps[1].z - cps[0].z), fx = Math.sin(a), fz = Math.cos(a), px = Math.cos(a), pz = -Math.sin(a);
    for (let i = 0; i < n; i++) { const back = 14 + Math.floor(i / 2) * 11, side = i % 2 ? 4 : -4; out.push({ x: cps[0].x - fx * back + px * side, z: cps[0].z - fz * back + pz * side, a }); }
    return out;
  }
  for (let i = 0; i < n; i++) out.push({ x: -234 - Math.floor(i / 2) * 11, z: -210 + (i % 2 ? 4 : -4), a: Math.PI / 2 });
  return out;
}
function newRace(ids, trackId) {
  const t = raceTrack(trackId), st = {}; ids.forEach(id => { st[id] = { c: 0, finishedAt: null, lastCpAt: 0 }; });
  return { cps: t.cps, laps: t.laps, total: t.laps * t.cps.length, track: t.id, trackName: t.name, cpR: t.cpR, st, startedAt: null, over: false, order: [] };
}
// client says "I passed checkpoint idx". Accept only the next one, and only if the last known position is near it.
function raceHit(race, id, idx, pos, now) {
  const s = race.st[id];
  if (!s || race.startedAt === null || race.over || s.finishedAt !== null) return { ok: false, why: 'inactive' };
  const want = (s.c + 1) % race.cps.length;
  if (idx !== want) return { ok: false, why: 'order' };
  if (!pos || dist(pos, race.cps[idx]) > (race.cpR || CP_RADIUS) + CP_SLACK) return { ok: false, why: 'far' };
  s.c++; s.lastCpAt = now;
  if (s.c >= race.total) { s.finishedAt = now - race.startedAt; race.order.push(id); }
  return { ok: true, c: s.c, finished: s.finishedAt !== null };
}
function raceStandings(race, now) {
  const rows = Object.keys(race.st).map(id => ({ id, c: race.st[id].c, finishedAt: race.st[id].finishedAt, lastCpAt: race.st[id].lastCpAt }));
  rows.sort((a, b) => {
    if (a.finishedAt !== null && b.finishedAt !== null) return a.finishedAt - b.finishedAt;
    if (a.finishedAt !== null) return -1; if (b.finishedAt !== null) return 1;
    return b.c - a.c || a.lastCpAt - b.lastCpAt;
  });
  rows.forEach((r, i) => { r.pos = i + 1; r.lap = Math.min(race.laps, Math.floor(r.c / race.cps.length) + 1); r.cp = r.c % race.cps.length; });
  return rows;
}
// race ends when all have finished, or 45s after the first finisher
function raceCheckEnd(race, now) {
  const ids = Object.keys(race.st), fin = ids.filter(id => race.st[id].finishedAt !== null);
  if (fin.length === ids.length) return true;
  if (fin.length) { const first = Math.min.apply(null, fin.map(id => race.st[id].finishedAt)); if (now - race.startedAt - first > 45000) return true; }
  return false;
}

// ───────── CHASE ─────────
function chaseStarts(copCount) {
  const cops = [{ x: 0, z: -150, a: Math.PI }, { x: 150, z: 0, a: -Math.PI / 2 }, { x: -150, z: 0, a: Math.PI / 2 }];
  return { robber: { x: 4, z: 4, a: 0 }, cops: cops.slice(0, copCount) };
}
// Objectives: the robber must grab 3 loot points in order and then reach a safehouse in another city.
const LOOT_SETS = [
  [[-150, -90], [150, -210], [210, 150]], [[-210, 150], [90, 90], [-90, -210]], [[150, 150], [-150, 210], [210, -90]]
];
function chasePlan(rnd) {
  rnd = rnd || Math.random;
  const set = LOOT_SETS[Math.floor(rnd() * LOOT_SETS.length)], c = OW.CITIES[Math.floor(rnd() * OW.CITIES.length)];
  return { loot: set.map(p => ({ x: p[0], z: p[1] })), escape: { x: c.cx, z: c.cz, name: c.name + ' SAFEHOUSE' } };
}
function newChase(robberId, copIds, plan) {
  return { robber: robberId, cops: copIds.slice(), t: plan ? CHASE_TIME_OBJ : CHASE_TIME, bust: 0, over: false, winner: null, reason: '', obj: plan || null, stage: 0 };
}
// pos: {id:{x,z}} (latest known). Returns the chase (mutated). Call at a fixed dt.
function chaseTick(ch, pos, dt, hidden) {
  if (ch.over) return ch;
  ch.t -= dt;
  const r = pos[ch.robber];
  let held = false;
  if (r) ch.cops.forEach(c => { if (pos[c] && dist(pos[c], r) < BUST_RADIUS) held = true; });
  if (held && !(hidden && hidden[ch.robber])) ch.bust = Math.min(BUST_TIME, ch.bust + dt); else ch.bust = Math.max(0, ch.bust - dt * 0.7);
  if (ch.bust >= BUST_TIME) { ch.over = true; ch.winner = 'cops'; ch.reason = 'THE ROBBER WAS BUSTED'; }
  else if (ch.obj && r) {                                    // objective mode: loot in order, then the safehouse
    const tgt = ch.stage < ch.obj.loot.length ? ch.obj.loot[ch.stage] : ch.obj.escape;
    if (dist(r, tgt) < OBJ_RADIUS) { ch.stage++; if (ch.stage > ch.obj.loot.length) { ch.over = true; ch.winner = 'robber'; ch.reason = 'THE ROBBER REACHED THE SAFEHOUSE'; } }
  }
  if (!ch.over && ch.t <= 0) { ch.over = true; if (ch.obj) { ch.winner = 'cops'; ch.reason = 'TIME RAN OUT — THE ROBBER FAILED THE JOB'; } else { ch.winner = 'robber'; ch.reason = 'THE ROBBER GOT AWAY'; } }
  return ch;
}
function chaseRobberWrecked(ch) { if (!ch.over) { ch.over = true; ch.winner = 'cops'; ch.reason = 'THE ROBBER WAS WRECKED'; } return ch; }
function chaseRobberLeft(ch) { if (!ch.over) { ch.over = true; ch.winner = 'cops'; ch.reason = 'THE ROBBER LEFT'; } return ch; }

module.exports = { RACE_CPS, RACE_LAPS, CHASE_TIME, CHASE_TIME_OBJ, OBJ_RADIUS, raceTrack, trackList, chasePlan, BUST_RADIUS, BUST_TIME, raceStarts, newRace, raceHit, raceStandings, raceCheckEnd, chaseStarts, newChase, chaseTick, chaseRobberWrecked, chaseRobberLeft };
