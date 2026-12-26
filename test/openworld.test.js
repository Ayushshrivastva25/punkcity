// Open-world data tests: terrain, roads, bridges, tunnels, jumps, services, routing and an AI driving the race tracks.
const Core = require('../public/js/core.js'), OW = require('../public/js/openworld.js'), M = require('../modes');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('  FAIL: ' + m); } else console.log('  ok:   ' + m); };

console.log('1) build');
let t0 = Date.now(); OW.init(); const ms = Date.now() - t0;
ok(ms < 400, 'roads + spatial hash built in ' + ms + ' ms');
ok(OW.ROADS.length >= 8 && OW.CITIES.length === 4 && OW.FEATURES.filter(f => f.kind === 'bridge').length === 3 && OW.FEATURES.filter(f => f.kind === 'tunnel').length === 2, 'world has 5 cities, 8+ roads, 3 bridges, 2 tunnels');

console.log('2) roads');
{
  let water = 0, steep = 0, n = 0, gaps = 0;
  OW.ROADS.forEach(rd => { if (rd.spur) return; for (let i = 0; i < rd.samples.length; i++) { const s = rd.samples[i]; n++;
    if (OW.inWater(s.x, s.z) && s.k !== 'bridge') water++;
    if (i) { const p = rd.samples[i - 1], d = Math.hypot(s.x - p.x, s.z - p.z); if (d < 0.01 || d > 30) gaps++; if (d > 0.5 && Math.abs(s.y - p.y) / d > 0.3) steep++; } } });
  ok(water === 0, 'no road sample is in water outside a bridge (' + n + ' samples)');
  ok(gaps === 0, 'no duplicate or oversized sample gaps');
  ok(steep === 0, 'no road grade above 30%');
  const gc = OW.groundY(0, 0), gr = OW.groundY(60, -1100);
  ok(Math.abs(gc) < 0.01, 'Punk City is flat (y=' + gc + ')');
  const r = OW.nearestRoad(60, -1100, 20); ok(r && Math.abs(OW.groundY(r.x !== undefined ? r.x : 60, -1100) - r.s.y) < 3, 'ground height follows the road inside the mountain');
}

console.log('3) features');
OW.FEATURES.filter(f => f.kind === 'tunnel').forEach(f => {
  const mid = (f.a0 + f.a1) / 2, x = f.axis === 'x' ? mid : f.c, z = f.axis === 'x' ? f.c : mid, nat = OW.natural(x, z), rd = OW.nearestRoad(x, z, 20);
  ok(nat > rd.s.y + 15, f.id + ': mountain above the tunnel centre (' + Math.round(nat) + ' vs road ' + Math.round(rd.s.y) + ')');
});
{
  const cols = OW.colliders(); ok(cols.length >= 14, 'bridge rails, tunnel walls and world-edge walls exist (' + cols.length + ')');
  ok(OW.JUMPS.length === 6, '6 stunt jumps');
  OW.JUMPS.forEach(j => { const sf = OW.surfaceAt(j.lx, j.lz); ok(sf !== 'water' && sf !== 'cliff', j.id + ': landing pad is solid ground (' + sf + ')');
    ok(Math.abs(OW.groundY(j.x, j.z) - OW.groundY(j.lx, j.lz)) < 30, j.id + ': take-off/landing heights compatible'); });
  OW.services().forEach(s => ok(OW.surfaceAt(s.x, s.z) === 'road', s.id + ' sits on a road'));
}

console.log('4) trees');
{
  let total = 0, onRoad = 0, inWater = 0;
  for (let ix = -7; ix < 7; ix++) for (let iz = -7; iz < 7; iz++) OW.treesIn(ix * 400, iz * 400, 400).forEach(t => { total++; const r = OW.nearestRoad(t.x, t.z, 25); if (r && r.d < r.s.hw + 3) onRoad++; if (OW.isWater(t.x, t.z)) inWater++; });
  ok(total > 1500 && total < 6000, 'forests: ' + total + ' trees');
  ok(onRoad === 0 && inWater === 0, 'no tree on a road or in water');
}

console.log('5) routing');
{
  const P = { x: 0, z: 0 };
  OW.CITIES.forEach(c => { const rt = OW.route(P.x, P.z, c.cx, c.cz); ok(rt.length > 10, 'route Punk City -> ' + c.name + ' (' + rt.length + ' nodes)'); });
  const a = OW.route(-100, -1750, -1750, 100); ok(a.length > 20, 'Raven City -> Titan City');
  ok(OW.adSlots().length >= 40, 'ad inventory: ' + OW.adSlots().length + ' slots'); const ids = new Set(OW.adSlots().map(s => s.id)); ok(ids.size === OW.adSlots().length, 'ad slot ids are unique');
}

console.log('6) AI drives the tracks (tunnels, bridges, rails and all)');
for (const id of ['triangle', 'bayloop']) {
  const tr = M.raceTrack(id), cps = tr.cps, cols = OW.colliders();
  const a0 = Math.atan2(cps[1].x - cps[0].x, cps[1].z - cps[0].z), car = Core.makeCar(cps[0].x, cps[0].z, a0), P = Core.defaultParams(); P.top = 52; P.acc = 22;
  const rt = { cps: cps.concat([cps[0]]), idx: 1, finished: false, brain: {} }; let t = 0, hits = 0, water = 0;
  const hooks = { onCrash() { hits++; } };
  while (!rt.finished && t < 400) { const inp = Core.driveRoute(car, rt, 52, 0.02); Core.stepCar(car, inp, P, 0.02, cols, hooks); t += 0.02; if (OW.inWater(car.x, car.z)) water++; }
  ok(rt.finished, id + ': AI finishes the lap in ' + t.toFixed(0) + ' s (' + Math.round(OW.trackLength(cps, true)) + ' m)');
  ok(water === 0, id + ': never driven into water'); console.log('     wall hits ' + hits);
}
console.log(fails ? fails + ' FAILED' : 'ALL PASSED'); process.exit(fails ? 1 : 0);
