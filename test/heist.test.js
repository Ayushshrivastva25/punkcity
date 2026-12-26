// Rules test for the role heist (server module, no sockets)
const H = require('../heist.js'); const assert = require('assert');
const ids = ['a', 'b', 'c', 'd', 'e'];
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
// roles by player count
[2, 3, 4, 5].forEach(k => { const g = H.newGame(ids.slice(0, k), 0, 11), rs = Object.values(g.roles).sort(); ok(rs.length === k && new Set(rs).size === k, 'unique roles ' + k); H.ROLES.slice(0, k).forEach(r => ok(rs.indexOf(r) >= 0, r + ' present at ' + k)); });
// different start city per role
const g5 = H.newGame(ids, 0, 3), by = r => ids.filter(i => g5.roles[i] === r)[0], P = (t) => ({ x: t.x, z: t.z });
ok(Object.keys(g5.starts).length === 5, 'starts');
// loot + cooldown + alarm
const th = by('thief'), bank = g5.banks[0];
let r = H.act(g5, th, { k: 'loot', id: bank.id }, { x: bank.x + 200, z: bank.z }, 1000); ok(!r.ok && r.why === 'too far', 'too far');
r = H.act(g5, th, { k: 'loot', id: bank.id }, P(bank), 2000); ok(r.ok && r.got === 2000, 'bank pays');
r = H.act(g5, th, { k: 'loot', id: bank.id }, P(bank), 4000); ok(!r.ok, 'cooldown');
ok(H.view(g5, th, { [th]: P(bank) }, 3000).revealed, 'alarm reveals thief');
// view privacy: police never see the thief position unless revealed
const pol = by('police'), now = 60000; g5.reveal = 0;
ok(!H.view(g5, pol, { [th]: { x: 5, z: 5 }, [pol]: { x: 0, z: 0 } }, now).thief, 'thief hidden from police');
ok(!('gems' in H.view(g5, th, {}, now)) && !('job' in H.view(g5, th, {}, now)), 'thief sees no queen/merchant data');
ok(!H.intro(g5, pol).banks, 'police intro has no bank list');
// arrest: 8 s within range wins for police, leaving range drains
const g2 = H.newGame(['x', 'y'], 0, 5), t2 = Object.keys(g2.roles).filter(i => g2.roles[i] === 'thief')[0], p2 = Object.keys(g2.roles).filter(i => g2.roles[i] === 'police')[0];
for (let i = 0; i < 16; i++) H.tick(g2, 0.25, { [t2]: { x: 0, z: 0 }, [p2]: { x: 100, z: 0 } }, 1000 + i * 250); ok(!g2.over && g2.arrest === 0, 'far away: no arrest');
for (let i = 0; i < 20; i++) H.tick(g2, 0.25, { [t2]: { x: 0, z: 0 }, [p2]: { x: 10, z: 0 } }, 5000 + i * 250); ok(g2.arrest > 4 && !g2.over, 'arrest meter fills');
for (let i = 0; i < 40; i++) H.tick(g2, 0.25, { [t2]: { x: 0, z: 0 }, [p2]: { x: 10, z: 0 } }, 10000 + i * 250); ok(g2.over && g2.winner === p2, 'police arrest wins');
// thief reaching the goal wins
const g3 = H.newGame(['x', 'y'], 0, 5), t3 = Object.keys(g3.roles).filter(i => g3.roles[i] === 'thief')[0];
for (let i = 0; i < 30 && !g3.over; i++) { const b = g3.banks[i % 5], c = g3.banks[i % 5]; c.cd = 0; H.act(g3, t3, { k: 'loot', id: b.id }, P(b), 1000 + i * 1000); }
ok(g3.over && g3.winner === t3, 'thief wins at the goal');
// timer end: nobody wins, standings still given
const g4 = H.newGame(ids, 0, 9); H.tick(g4, 0.25, {}, g4.dur * 1000 + 1); ok(g4.over && g4.winner === null, 'timeout = no winner');
ok(H.standings(g4, {}).length === 5, 'standings');
// queen gems and man contracts
const q = by('queen'); let gotN = 0; g5.gems.forEach((gm, i) => { const rr = H.act(g5, q, { k: 'gem', id: gm.id }, P(gm), 100000 + i * 1000); if (rr.ok) gotN++; }); ok(gotN === 12 && g5.over && g5.winner === q, 'queen finds all 12 gems first');
const g6 = H.newGame(ids, 0, 4), m = ids.filter(i => g6.roles[i] === 'man')[0];
ok(!H.act(g6, m, { k: 'kill', idx: 0 }, { x: 0, z: 0 }, 5000).ok, 'contract not open yet');
for (let i = 0; i < 5; i++) ok(H.act(g6, m, { k: 'kill', idx: i }, { x: 0, z: 0 }, 40000 + i * 40000).ok, 'contract ' + i);
ok(g6.over && g6.winner === m, 'man wins after 5 contracts');
// leaving
const g7 = H.newGame(['x', 'y'], 0, 2); H.leave(g7, 'x'); ok(g7.over, 'game ends when only one player is left');
// v4.1: time up = highest percentage wins, equal best = draw
const gA = H.newGame(['x', 'y', 'z'], 0, 5), thA = Object.keys(gA.roles).filter(i => gA.roles[i] === 'thief')[0];
gA.p[thA].money = 3000; H.tick(gA, 0.25, {}, gA.dur * 1000 + 1); ok(gA.over && gA.winner === thA && /LED/.test(gA.reason), 'time up: highest percent wins');
const gB = H.newGame(['x', 'y'], 0, 5); gB.p[Object.keys(gB.roles)[0]].money = 0; H.tick(gB, 0.25, {}, gB.dur * 1000 + 1); ok(gB.over && gB.winner === null && /DRAW/.test(gB.reason), 'time up: tie is a draw');
// abilities
const gC = H.newGame(ids, 0, 8), R = r => ids.filter(i => gC.roles[i] === r)[0], posC = {}; ids.forEach((i, k) => posC[i] = { x: k * 100, z: 0 });
let ab = H.ability(gC, R('thief'), {}, posC[R('thief')], 1000, posC); ok(ab.ok && gC.jam, 'thief jams');
ok(!H.ability(gC, R('thief'), {}, posC[R('thief')], 2000, posC).ok, 'ability cooldown');
H.tick(gC, 0.25, posC, 26000); ok(!gC.jam && gC.reveal < 26000, 'jammed ping reveals nothing');
ab = H.ability(gC, R('police'), { x: posC[R('police')].x + 100, z: 0 }, posC[R('police')], 1000, posC); ok(ab.ok && ab.fx[0].to === 'all' && gC.blocks.length === 1, 'police roadblock');
ok(!H.ability(gC, R('police'), { x: 9999, z: 0 }, posC[R('police')], 200000, posC).ok, 'roadblock range limit');
ok(!H.ability(gC, R('merchant'), {}, posC[R('merchant')], 1000, posC).ok, 'spike needs $300');
gC.p[R('merchant')].money = 1000; ab = H.ability(gC, R('merchant'), {}, posC[R('merchant')], 1000, posC); ok(ab.ok && gC.p[R('merchant')].money === 700 && ab.fx[0].e.k === 'spike', 'merchant spike');
ab = H.ability(gC, R('queen'), { x: 500, z: 500 }, posC[R('queen')], 1000, posC); ok(ab.ok && gC.decoy, 'queen decoy');
ab = H.ability(gC, R('man'), {}, posC[R('man')], 1000, posC); ok(ab.ok && ab.fx[0].e.k === 'wave', 'man gang wave');
// leader heat shows on other players views and the decoy moves the queen
gC.p[R('queen')].gems = 9; const vq = H.view(gC, R('thief'), posC, 2000, null), lq = vq.leaders.filter(l => l.role === 'queen')[0]; ok(lq && lq.x === 500, 'leader heat uses decoy position');
ok(!H.view(gC, R('queen'), posC, 2000, null).leaders.some(l => l.role === 'queen'), 'you do not see yourself as leader');
// midnight phase halves cooldowns
const gD = H.newGame(['x', 'y'], 0, 2), tD = Object.keys(gD.roles)[0], nowM = (gD.dur - 100) * 1000; ok(H.view(gD, tD, {}, nowM, null).mid, 'midnight flag'); H.ability(gD, tD, { x: 0, z: 0 }, { x: 0, z: 0 }, nowM, { x: { x: 0, z: 0 } }); ok(gD.p[tD].xcd - nowM === H.CFG.xcdMid * 1000, 'midnight halves cooldown');
console.log('heist.test: ' + n + ' checks passed');
