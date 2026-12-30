// ═══════════════════════════════════════════════════════════════
// OPEN WORLD — pure data + maths (no THREE, no DOM). Unit-tested in node.
// The world is a 5200 x 5200 map around Punk City:
//   4 extra cities · mountain range with a tunnel · forests · river · gorge · bay + ocean
//   expressways, bridges (suspension / truss / arch), tunnels, roadside outposts, jump sites.
// Everything is a function of (x,z): height, surface, water, nearest road.  Same on server and client.
// ═══════════════════════════════════════════════════════════════
(function (root) {
'use strict';
var Core = root.Core || (typeof require !== 'undefined' ? require('./core.js') : null);
var OW = {};

// ── noise ──────────────────────────────────────
function h2(ix, iz) { var n = (Math.imul(ix, 374761393) + Math.imul(iz, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
function sm(t) { return t * t * (3 - 2 * t); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function vn(x, z) { var ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, a = h2(ix, iz), b = h2(ix + 1, iz), c = h2(ix, iz + 1), d = h2(ix + 1, iz + 1), u = sm(fx), v = sm(fz); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
function fbm(x, z, o) { var s = 0, a = 0.5, f = 1, n = 0; for (var i = 0; i < o; i++) { s += a * vn(x * f, z * f); n += a; a *= 0.5; f *= 2.03; } return s / n; }
OW.h2 = h2; OW.fbm = fbm; OW.smooth = sm;

// ── layout ─────────────────────────────────────
OW.WORLD = 2600;                                   // terrain / world half-size
OW.LINES = [-210, -150, -90, 0, 90, 150, 210];     // local street lines of every extra city (same template as Punk City)
OW.CITY_EXT = 222;                                 // half-size incl. sidewalks
OW.HW = 11;                                        // expressway half-width (22 wide)
OW.MAIN = { id: 'punk', name: 'PUNK CITY', cx: 0, cz: 0, ext: 342, css: '#ffcc00', main: true };
OW.CITIES = [
  { id: 'port', name: 'FOG CITY', cx: 0, cz: 1750, ext: 222, style: 'town', css: '#ff4a4a', hues: [20, 30, 160, 10], hMin: 10, hMax: 30,
    theme: { tag: '1980s SMALL-TOWN MYSTERY', vibe: 'Fog rolls in off the lake, the arcade glows, a funfair wheel turns by itself, something is very wrong at the old research lab and a grinning Jester plays games with strangers.',
             threat: { id: 'rift', name: 'THE HOLLOW', desc: 'Rifts drag your car in and spit out fast Hollow Hounds that bite. The Jester floats balloons on the road: pop one and anything can happen. Shadow Stalkers hunt you too.' },
             fog: 0.0021, fogColor: [0.3, 0.13, 0.36], reach: 90, sky: { hor: [0.46, 0.24, 0.52], zen: [0.12, 0.05, 0.2], m: 0.78, hemi: [0.72, 0.5, 0.9], hemiI: 0.85, sun: [0.9, 0.6, 0.95], sunI: 0.5 } } },
  { id: 'chrome', name: 'STONE CITY', cx: 1750, cz: -100, ext: 222, style: 'downtown', css: '#9db4ff', hues: [225, 235, 215, 270], hMin: 55, hMax: 170,
    theme: { tag: 'GOTHIC CRIME METROPOLIS', vibe: 'Stone gargoyles on every tower, searchlights sweeping the rain clouds and gangs running the lower avenues and the old kitchen district.',
             threat: { id: 'gang', name: 'GANG AMBUSH', desc: 'Gang waves ram you through the avenues and get bigger the longer you stay. The Kingpin armored van joins in: take it down for $800.' },
             fog: 0.0012, fogColor: [0.18, 0.2, 0.3], reach: 60, sky: { hor: [0.33, 0.37, 0.5], zen: [0.07, 0.09, 0.17], m: 0.8, hemi: [0.55, 0.65, 0.95], hemiI: 0.9, sun: [0.7, 0.8, 1], sunI: 0.45 } } },
  { id: 'iron', name: 'RAVEN CITY', cx: -100, cz: -1750, ext: 222, style: 'gothic', css: '#b48cff', hues: [270, 280, 250, 30], hMin: 12, hMax: 34,
    theme: { tag: 'GOTHIC ACADEMY & WITCH VILLAGE', vibe: 'A castle on the black rock, crooked rooftops, ravens on every chimney and an eternal thunderstorm rolling over the village and the mountain roads.',
             threat: { id: 'storm', name: 'CURSED STORM', desc: 'Lightning rains on the road, with barrages and gale-force winds that shove your car sideways. Watch the yellow rings and keep moving.' },
             fog: 0.0026, fogColor: [0.16, 0.12, 0.26], reach: 260, sky: { hor: [0.28, 0.2, 0.4], zen: [0.05, 0.03, 0.11], m: 0.9, hemi: [0.6, 0.5, 0.9], hemiI: 0.8, sun: [0.7, 0.6, 0.95], sunI: 0.25 } } },
  { id: 'sunset', name: 'TITAN CITY', cx: -1750, cz: 100, ext: 222, style: 'beach', css: '#ffd060', hues: [45, 40, 200, 30], hMin: 10, hMax: 30,
    theme: { tag: 'MYTHIC COAST OF THE OLD GODS', vibe: 'White marble temples, golden colossi and a sea that is not as calm as it looks. The old gods are angry.',
             threat: { id: 'wrath', name: 'WRATH OF THE TITANS', desc: 'Fireballs and meteor showers leave burning ground, and a Titan stomp shakes the coast. Watch the orange and gold rings.' },
             fog: 0.0004, fogColor: [0.7, 0.83, 0.96], reach: 120, sky: { hor: [0.78, 0.89, 1.0], zen: [0.14, 0.4, 0.92], m: 0.5, hemi: [1, 0.97, 0.9], hemiI: 1.15, sun: [1, 0.96, 0.85], sunI: 1.4 } } }
];
OW.ALL_CITIES = [OW.MAIN].concat(OW.CITIES);
OW.BAY = { x0: -1500, x1: 1500, z0: 353, z1: 1445 };     // matches the existing water plane (z 345…1445)
OW.OCEAN_X = -2000;
OW.RIVER = { w: 35, pts: [[1050, -900], [1060, -500], [1068, -150], [1070, 150], [1090, 360]] };
OW.GORGE = { x: -1000, zc: -100, hz: 600, bottom: 14, rim: 45, depth: 50 };
OW.RIDGE = { zc: -1180, sig: 140, amp: 210 };
OW.HILL = { x: 1260, z: 0, r: 100, h: 125 };
OW.PITS = [
  { id: 'quarry',   x: -650,  z: -1560, r: 55, d: 25 },
  { id: 'borrow',   x: -1560, z: 400,   r: 50, d: 22 },
  { id: 'canal',    x: 1950,  z: 420,   r: 50, d: 22 },
  { id: 'sinkhole', x: 520,   z: -760,  r: 50, d: 24 }
];

// ── terrain ────────────────────────────────────
function cityMask(x, z) {
  var m = 1;
  for (var i = 0; i < OW.ALL_CITIES.length; i++) {
    var c = OW.ALL_CITIES[i], d = Math.max(Math.abs(x - c.cx), Math.abs(z - c.cz)) - c.ext;
    m = Math.min(m, sm(clamp((d - 30) / 220, 0, 1)));
  }
  return m;
}
function segDist(px, pz, ax, az, bx, bz) {
  var dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 > 0 ? clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1) : 0;
  var qx = ax + dx * t, qz = az + dz * t; return { d: Math.hypot(px - qx, pz - qz), t: t };
}
function riverDist(x, z) {
  var p = OW.RIVER.pts, best = 1e9;
  for (var i = 0; i < p.length - 1; i++) { var s = segDist(x, z, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]); if (s.d < best) best = s.d; }
  return best;
}
OW.riverDist = riverDist;
function bayDepthT(x, z) {                          // 0 on land … 1 deep inside the bay / ocean
  var B = OW.BAY, sd = Math.max(B.x0 - x, x - B.x1, B.z0 - z, z - B.z1);
  var t = sd < 0 ? clamp(-sd / 50, 0, 1) : 0;
  var o = clamp((OW.OCEAN_X - x) / 60, 0, 1);
  return Math.max(t, o);
}
function natural(x, z) {
  var m = cityMask(x, z);
  var h = Math.max(-1, (fbm(x / 420, z / 420, 3) - 0.38) * 62) + (fbm(x / 130 + 9, z / 130, 2) - 0.5) * 12;
  var R = OW.RIDGE, env = 1 - sm(clamp((Math.abs(x) - 800) / 500, 0, 1));
  var rz = (z - R.zc) / R.sig; h += R.amp * Math.exp(-rz * rz) * env * (0.78 + 0.45 * fbm(x / 200, z / 200, 2));
  var H = OW.HILL; h += H.h * Math.exp(-((x - H.x) * (x - H.x) + (z - H.z) * (z - H.z)) / (H.r * H.r));
  h *= m;
  var rd = riverDist(x, z); if (rd < OW.RIVER.w + 40) h += (-3 - h) * (1 - sm(clamp((rd - OW.RIVER.w) / 40, 0, 1)));
  var G = OW.GORGE, gdx = Math.abs(x - G.x);
  if (gdx < G.rim + 5) { var af = 1 - sm(clamp((Math.abs(z - G.zc) - (G.hz - 150)) / 150, 0, 1)); var pw = 1 - sm(clamp((gdx - G.bottom) / (G.rim - G.bottom), 0, 1)); h += (-G.depth - h) * pw * af; }
  for (var i = 0; i < OW.PITS.length; i++) { var P = OW.PITS[i], d = Math.hypot(x - P.x, z - P.z); if (d < P.r + 2) h += (-P.d - h) * (1 - sm(clamp((d - P.r * 0.6) / (P.r * 0.4), 0, 1))); }
  var bt = bayDepthT(x, z); if (bt > 0) h += (-8 - h) * sm(bt);
  return h;
}
OW.natural = natural;

// ── ROADS ──────────────────────────────────────
// pts: [x, z, y]   y = number (explicit) | null (follow natural terrain, smoothed)
var N = null;
OW.ROADS = [
  { id: 'north', name: 'NORTH EXPRESSWAY', pts: [[0, -342, 0], [0, -520, N], [0, -700, N], [30, -900, N], [60, -960, 16], [60, -1040, 22], [60, -1320, 22], [60, -1380, 18], [30, -1450, 8], [-100, -1528, 0]] },
  { id: 'east',  name: 'EAST EXPRESSWAY',  pts: [[342, 0, 0], [800, 0, 0], [1000, 0, 6], [1140, 0, 6], [1170, 0, 8], [1350, 0, 8], [1420, 0, 4], [1480, 0, 2], [1528, -100, 0]] },
  { id: 'bay',   name: 'BAY BRIDGE',       pts: [[0, 342, 0], [0, 450, 12], [0, 600, 28], [0, 1300, 28], [0, 1400, 22], [0, 1470, 6], [0, 1528, 0]] },
  { id: 'west',  name: 'WEST EXPRESSWAY',  pts: [[-342, 0, 0], [-600, 25, N], [-850, 0, 1], [-1000, 0, 2], [-1150, 0, 1], [-1350, 60, N], [-1528, 100, 0]] },
  { id: 'coast', name: 'COASTAL HIGHWAY',  pts: [[222, 1750, 0], [700, 1760, N], [1200, 1710, N], [1560, 1350, N], [1580, 700, N], [1680, 300, N], [1750, 122, 0]] },
  { id: 'neroad', name: 'NORTH-EAST ROAD', pts: [[1750, -322, 0], [1600, -700, N], [1300, -1100, N], [900, -1450, N], [500, -1700, N], [122, -1750, 0]] },
  { id: 'nwroad', name: 'NORTH-WEST ROAD', pts: [[-322, -1750, 0], [-800, -1700, N], [-1300, -1250, N], [-1600, -650, N], [-1750, -122, 0]] },
  { id: 'swroad', name: 'SOUTH-WEST ROAD', pts: [[-1750, 322, 0], [-1700, 700, N], [-1620, 1200, N], [-1560, 1560, N], [-1250, 1700, N], [-700, 1740, N], [-222, 1750, 0]] }
];
OW.FEATURES = [
  { kind: 'bridge', id: 'baybridge', name: 'BAY BRIDGE',        axis: 'z', c: 0, a0: 350,   a1: 1470,  style: 'suspension' },
  { kind: 'bridge', id: 'riverbr',   name: 'RIVERSIDE BRIDGE',  axis: 'x', c: 0, a0: 1010,  a1: 1130,  style: 'truss' },
  { kind: 'bridge', id: 'gorgebr',   name: "DEAD MAN'S GORGE",  axis: 'x', c: 0, a0: -1060, a1: -940,  style: 'arch' },
  { kind: 'tunnel', id: 'irontun',   name: 'RAVEN CITY TUNNEL', axis: 'z', c: 60, a0: -1300, a1: -1060 },
  { kind: 'tunnel', id: 'eagletun',  name: 'EAGLE HILL TUNNEL', axis: 'x', c: 0, a0: 1170,  a1: 1350 }
];
// Roadside outposts (diner + pumps + billboard) on short spur roads.  side ±1, f = fraction along the road
OW.OUTPOSTS = [
  { id: 'op1', name: 'PINEWOOD STOP',  road: 'north',  f: 0.30, side: 1 },
  { id: 'op2', name: 'EAST FORK DINER', road: 'east',   f: 0.30, side: -1 },
  { id: 'op3', name: 'WESTWIND GAS',   road: 'west',   f: 0.30, side: 1 },
  { id: 'op4', name: 'COAST ROAD CAFE', road: 'coast',  f: 0.55, side: -1 },
  { id: 'op5', name: 'HIGH PASS LODGE', road: 'neroad', f: 0.55, side: 1 },
  { id: 'op6', name: 'SALT FLATS GAS', road: 'nwroad', f: 0.45, side: -1 }
];

// chord-length Hermite spline (monotone on straight runs, so samples never bunch up or run backwards)
function tan(P, i, k) {
  var a = P[Math.max(0, i - 1)], b = P[i], c = P[Math.min(P.length - 1, i + 1)];
  var d0 = Math.hypot(b[0] - a[0], b[1] - a[1]), d1 = Math.hypot(c[0] - b[0], c[1] - b[1]), den = d0 + d1 || 1;
  return (c[k] - a[k]) / den;                           // change of channel k per metre of chord
}
function crSpline(P, i, t, k) {
  var p1 = P[i], p2 = P[i + 1], L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * p1[k] + (t3 - 2 * t2 + t) * L * tan(P, i, k) + (-2 * t3 + 3 * t2) * p2[k] + (t3 - t2) * L * tan(P, i + 1, k);
}
var SAMPLES = [], ROAD_BY_ID = {}, GRID = {}, CELL = 48, built = false;
function featureAt(x, z) {
  for (var i = 0; i < OW.FEATURES.length; i++) {
    var f = OW.FEATURES[i], a = f.axis === 'x' ? x : z, p = f.axis === 'x' ? z : x;
    if (a >= f.a0 && a <= f.a1 && Math.abs(p - f.c) < 3) return f;
  }
  return null;
}
function buildRoads() {
  if (built) return; built = true;
  var STEP = 12;
  OW.ROADS.forEach(function (rd) {
    var P = rd.pts.map(function (p) { return [p[0], p[1], p[2] === null ? null : p[2]]; });
    // natural heights for the free control points (averaged over a window so roads don't follow every bump)
    P.forEach(function (p) { if (p[2] === null) { var s = 0, n = 0; for (var a = -40; a <= 40; a += 20) for (var b = -40; b <= 40; b += 20) { s += natural(p[0] + a, p[1] + b); n++; } p[2] = Math.max(0, s / n); } });
    var pts = [];
    for (var i = 0; i < P.length - 1; i++) {
      var len = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), n = Math.max(1, Math.round(len / STEP));
      for (var k = 0; k < n; k++) { var t = k / n; pts.push({ x: crSpline(P, i, t, 0), z: crSpline(P, i, t, 1), y: crSpline(P, i, t, 2) }); }
    }
    var L = P[P.length - 1]; pts.push({ x: L[0], z: L[1], y: L[2] });
    pts.forEach(function (s, i2) { var f = featureAt(s.x, s.z); s.k = f ? f.kind : 'road'; s.f = f; s.hw = rd.spur ? (rd.hw || 7) : OW.HW; s.road = rd.id; s.i = i2; });
    // smooth y on plain-road samples (bridges / tunnels keep their authored deck height)
    for (var pass = 0; pass < 4; pass++) {
      var ys = pts.map(function (s) { return s.y; });
      for (var j = 1; j < pts.length - 1; j++) if (pts[j].k === 'road' && !pts[j].fixed) { var a2 = 0, c2 = 0; for (var w = -4; w <= 4; w++) { var q = ys[clamp(j + w, 0, pts.length - 1)]; a2 += q; c2++; } pts[j].y = a2 / c2; }
    }
    for (var m = 0; m < pts.length; m++) { pts[m].next = pts[m + 1] || null; pts[m].prev = pts[m - 1] || null; }
    rd.samples = pts; ROAD_BY_ID[rd.id] = rd; SAMPLES.push.apply(SAMPLES, pts);
  });
  // spurs for roadside outposts (need main roads first)
  OW.OUTPOSTS.forEach(function (op) {
    var rd = ROAD_BY_ID[op.road], idx = Math.floor(rd.samples.length * op.f), s = rd.samples[idx], nx = s.next || s, pv = s.prev || s;
    var dx = nx.x - pv.x, dz = nx.z - pv.z, l = Math.hypot(dx, dz) || 1, px = -dz / l * op.side, pz = dx / l * op.side;
    var bx = s.x + px * 14, bz = s.z + pz * 14, ex = s.x + px * 52, ez = s.z + pz * 52;
    op.x = ex; op.z = ez; op.hx = px; op.hz = pz; op.rx = s.x; op.rz = s.z; op.y = s.y; op.a = Math.atan2(-px, -pz);
    var spur = { id: 'spur-' + op.id, name: op.name, spur: true, hw: 8, pts: [[s.x, s.z, s.y], [bx, bz, s.y], [ex, ez, s.y], [ex + px * 16, ez + pz * 16, s.y]] };
    var P2 = spur.pts, pts2 = [];
    for (var i3 = 0; i3 < P2.length - 1; i3++) { var len2 = Math.hypot(P2[i3 + 1][0] - P2[i3][0], P2[i3 + 1][1] - P2[i3][1]), n2 = Math.max(1, Math.round(len2 / 8)); for (var k2 = 0; k2 < n2; k2++) { var t2 = k2 / n2; pts2.push({ x: P2[i3][0] + (P2[i3 + 1][0] - P2[i3][0]) * t2, z: P2[i3][1] + (P2[i3 + 1][1] - P2[i3][1]) * t2, y: s.y }); } }
    pts2.push({ x: P2[3][0], z: P2[3][1], y: s.y });
    pts2.forEach(function (q, i4) { q.k = 'road'; q.hw = 9; q.road = spur.id; q.i = i4; q.next = pts2[i4 + 1] || null; q.prev = pts2[i4 - 1] || null; });
    spur.samples = pts2; ROAD_BY_ID[spur.id] = spur; OW.ROADS.push(spur); SAMPLES.push.apply(SAMPLES, pts2);
  });
  SAMPLES.forEach(function (s) { var k = Math.floor(s.x / CELL) * 100003 + Math.floor(s.z / CELL); (GRID[k] || (GRID[k] = [])).push(s); });
}
OW.init = buildRoads;

// nearest road (point-to-segment, interpolated y) — null when nothing within 60
function nearestRoad(x, z, maxD) {
  buildRoads(); maxD = maxD || 60;
  var cx = Math.floor(x / CELL), cz = Math.floor(z / CELL), r = Math.ceil(maxD / CELL), best = null;
  for (var a = cx - r; a <= cx + r; a++) for (var b = cz - r; b <= cz + r; b++) {
    var cell = GRID[a * 100003 + b]; if (!cell) continue;
    for (var i = 0; i < cell.length; i++) {
      var s = cell[i], nx = s.next; if (!nx) { var dd = Math.hypot(x - s.x, z - s.z); if (!best || dd < best.d) best = { d: dd, y: s.y, s: s, t: 0 }; continue; }
      var sd = segDist(x, z, s.x, s.z, nx.x, nx.z);
      if (!best || sd.d < best.d) best = { d: sd.d, y: s.y + (nx.y - s.y) * sd.t, s: s, t: sd.t };
    }
  }
  if (best && best.d > maxD) return null;
  return best;
}
OW.nearestRoad = nearestRoad;

function cityAt(x, z, pad) {
  pad = pad || 0;
  for (var i = 0; i < OW.ALL_CITIES.length; i++) { var c = OW.ALL_CITIES[i]; if (Math.abs(x - c.cx) <= c.ext + pad && Math.abs(z - c.cz) <= c.ext + pad) return c; }
  return null;
}
OW.cityAt = cityAt;

function heightAt(x, z) {
  var h = natural(x, z), r = nearestRoad(x, z, 50);
  if (r) {
    var s = r.s, hw = s.hw, core = hw + 2, bl = 34, t = 1 - sm(clamp((r.d - core) / bl, 0, 1));
    if (t > 0 && s.k !== 'tunnel') { var target = s.k === 'bridge' ? Math.min(h, r.y - 2.5) : r.y - 0.7; h += (target - h) * t; }
  }
  return h;
}
OW.heightAt = heightAt;

// where the car sits (on the road surface when on a road, else terrain)
function groundY(x, z) {
  var c = cityAt(x, z, 4); if (c) return 0;
  var r = nearestRoad(x, z, 30);
  if (r) {
    var hw = r.s.hw;
    if (r.d < hw) return r.y;
    if (r.d < hw + 2.5 && r.s.k !== 'tunnel') { var t = (r.d - hw) / 2.5; return r.y + (heightAt(x, z) - r.y) * t; }
  }
  return heightAt(x, z);
}
OW.groundY = groundY;
OW.slopeAhead = function (x, z, a, len) {           // pitch angle of the ground along heading a
  var f = len / 2, y1 = groundY(x + Math.sin(a) * f, z + Math.cos(a) * f), y0 = groundY(x - Math.sin(a) * f, z - Math.cos(a) * f);
  return Math.atan2(y1 - y0, len);
};

function onDeck(x, z) { var r = nearestRoad(x, z, 14); return !!(r && r.s.k === 'bridge' && r.d < r.s.hw + 1.5); }
OW.onDeck = onDeck;
function isWater(x, z) {
  var B = OW.BAY;
  if (x > B.x0 && x < B.x1 && z > B.z0 && z < B.z1) return true;
  if (x < OW.OCEAN_X) return true;
  if (riverDist(x, z) < OW.RIVER.w - 4 && z < 345) return true;
  return false;
}
OW.isWater = isWater;
OW.inWater = function (x, z) {                       // water you sink in: not on a bridge deck and not on any road (shore ramps included)
  if (!isWater(x, z)) return false; var r = nearestRoad(x, z, 14); return !(r && r.d < r.s.hw + 1.5);
};

// 'road' | 'grass' | 'sand' | 'rock' | 'cliff' | 'water'
OW.surfaceAt = function (x, z) {
  if (cityAt(x, z, 4)) return 'road';
  if (OW.inWater(x, z)) return 'water';
  var r = nearestRoad(x, z, 20); if (r && r.d < r.s.hw + 1) return 'road';
  var g = Math.max(Math.abs(heightAt(x + 4, z) - heightAt(x - 4, z)), Math.abs(heightAt(x, z + 4) - heightAt(x, z - 4))) / 8;
  if (g > 0.85) return 'cliff'; if (g > 0.5) return 'rock';
  var h = heightAt(x, z); if (h < 2.5 && (bayDepthT(x, z) > 0 || x < OW.OCEAN_X + 90 || riverDist(x, z) < 90)) return 'sand';
  return 'grass';
};
OW.SURFACE_TOP = { road: 1, sand: 0.8, grass: 0.72, rock: 0.5, cliff: 0.22, water: 0.3 };    // speed cap factor

// ── forests ────────────────────────────────────
OW.forestDensity = function (x, z) {
  if (cityAt(x, z, 90)) return 0;
  if (Math.abs(x) > OW.WORLD - 120 || Math.abs(z) > OW.WORLD - 120) return 0;
  var B = OW.BAY; if (x > B.x0 - 40 && x < B.x1 + 40 && z > B.z0 - 40 && z < B.z1 + 40) return 0;
  if (x < OW.OCEAN_X + 80) return 0;
  var n = fbm(x / 520 + 3.1, z / 520 - 7.7, 3), d = sm(clamp((n - 0.46) / 0.16, 0, 1));
  if (d <= 0) return 0;
  var r = nearestRoad(x, z, 40); if (r && r.d < r.s.hw + 16) return 0;
  var h = natural(x, z); if (h < 1 || h > 105) return 0;
  var rd = riverDist(x, z); if (rd < OW.RIVER.w + 12) return 0;
  for (var i = 0; i < OW.PITS.length; i++) if (Math.hypot(x - OW.PITS[i].x, z - OW.PITS[i].z) < OW.PITS[i].r + 40) return 0;
  var G = OW.GORGE; if (Math.abs(x - G.x) < G.rim + 20 && Math.abs(z - G.zc) < G.hz) return 0;
  for (var k = 0; k < OW.OUTPOSTS.length; k++) { var o = OW.OUTPOSTS[k]; if (o.x !== undefined && Math.hypot(x - o.x, z - o.z) < 40) return 0; }
  return d * (h > 70 ? 0.4 : 1);
};
// trees inside a square chunk (deterministic; spacing 38 m, jittered)
OW.treesIn = function (x0, z0, size) {
  buildRoads();
  var out = [], S = 38, i0 = Math.floor(x0 / S), i1 = Math.floor((x0 + size) / S), j0 = Math.floor(z0 / S), j1 = Math.floor((z0 + size) / S);
  for (var i = i0; i <= i1; i++) for (var j = j0; j <= j1; j++) {
    var x = (i + 0.15 + 0.7 * h2(i * 7 + 1, j * 13 + 5)) * S, z = (j + 0.15 + 0.7 * h2(i * 11 + 3, j * 5 + 9)) * S;
    if (x < x0 || x >= x0 + size || z < z0 || z >= z0 + size) continue;
    var d = OW.forestDensity(x, z); if (d <= 0) continue;
    if (h2(i * 3 + 17, j * 29 + 2) > d * 0.95) continue;
    out.push({ x: x, z: z, s: 0.8 + h2(i + 99, j + 7) * 0.9, k: h2(i + 5, j + 51) });
  }
  return out;
};

// ── colliders (bridge rails, tunnel walls, world edge) ───
OW.colliders = function () {
  var out = [], W = OW.WORLD - 40;
  OW.FEATURES.forEach(function (f) {
    var off = OW.HW + 0.9, th = 0.6, mid = (f.a0 + f.a1) / 2, half = (f.a1 - f.a0) / 2;
    [-1, 1].forEach(function (s) {
      var p = f.c + s * off;
      out.push(f.axis === 'x' ? Core.box(mid, p, half, th, 'wall', f.id) : Core.box(p, mid, th, half, 'wall', f.id));
    });
  });
  out.push(Core.box(0, -W - 20, W + 60, 20, 'wall'), Core.box(0, W + 20, W + 60, 20, 'wall'), Core.box(-W - 20, 0, 20, W + 60, 'wall'), Core.box(W + 20, 0, 20, W + 60, 'wall'));
  return out;
};

// ── city grids / blocks ────────────────────────
OW.cityLines = function (c) { var L = c.main ? Core.ROAD_LINES : OW.LINES; return L.map(function (v) { return { x: c.cx + v, z: c.cz + v, v: v }; }); };
OW.cityBlocks = function (c) {
  var out = [], R = c.main ? 5 : 3;
  for (var bx = -R; bx <= R; bx++) for (var bz = -R; bz <= R; bz++) { if (!bx || !bz) continue; out.push({ x: c.cx + bx * 60, z: c.cz + bz * 60, city: c.id, special: null }); }
  return out;
};
// the central avenue of an extra city ends here (where the expressway joins)
OW.cityGate = function (c, side) { var e = (c.main ? 342 : OW.CITY_EXT) - 0; return side === 'n' ? { x: c.cx, z: c.cz - e } : side === 's' ? { x: c.cx, z: c.cz + e } : side === 'e' ? { x: c.cx + e, z: c.cz } : { x: c.cx - e, z: c.cz }; };

// ── services (fuel + repair + Pay'n'Spray) ─────
OW.services = function () {
  buildRoads();
  var out = [];
  OW.CITIES.forEach(function (c) { out.push({ id: 'svc-' + c.id, type: 'city', name: c.name + ' GARAGE', x: typeof cityLots === 'function' ? cityLots(c).garage[0] : c.cx + 150, z: typeof cityLots === 'function' ? cityLots(c).garage[1] : c.cz + 90, r: 9, spray: true }); });
  OW.OUTPOSTS.forEach(function (o) { out.push({ id: 'svc-' + o.id, type: 'outpost', name: o.name, x: o.x, z: o.z, r: 9, spray: false }); });
  return out;
};

// ── road graph + A* (cops, race tracks, unstuck) ─
var GR = null;
function graph() {
  if (GR) return GR; buildRoads();
  var nodes = [], adj = [];
  function add(x, z) { nodes.push({ x: x, z: z }); adj.push([]); return nodes.length - 1; }
  function link(a, b) { if (a === b || adj[a].indexOf(b) >= 0) return; adj[a].push(b); adj[b].push(a); }
  var gridNodes = [];
  OW.ALL_CITIES.forEach(function (c) {
    var L = OW.cityLines(c), ids = [];
    for (var i = 0; i < L.length; i++) { ids.push([]); for (var j = 0; j < L.length; j++) ids[i].push(add(L[i].x, L[j].z)); }
    for (i = 0; i < L.length; i++) for (j = 0; j < L.length; j++) { if (i + 1 < L.length) link(ids[i][j], ids[i + 1][j]); if (j + 1 < L.length) link(ids[i][j], ids[i][j + 1]); gridNodes.push(ids[i][j]); }
  });
  function nearestGrid(x, z) { var b = -1, bd = 1e9; gridNodes.forEach(function (id) { var d = Math.hypot(nodes[id].x - x, nodes[id].z - z); if (d < bd) { bd = d; b = id; } }); return { id: b, d: bd }; }
  OW.ROADS.forEach(function (rd) {
    if (rd.spur) return;
    var prev = -1, S = rd.samples;
    for (var i = 0; i < S.length; i++) { if (i % 3 !== 0 && i !== S.length - 1) continue; var id = add(S[i].x, S[i].z); if (prev >= 0) link(prev, id); prev = id; if (i === 0 || i === S.length - 1) { var g = nearestGrid(S[i].x, S[i].z); if (g.d < 90) link(id, g.id); } }
  });
  GR = { nodes: nodes, adj: adj, nearest: function (x, z) { var b = 0, bd = 1e18; for (var i = 0; i < nodes.length; i++) { var dx = nodes[i].x - x, dz = nodes[i].z - z, d = dx * dx + dz * dz; if (d < bd) { bd = d; b = i; } } return b; } };
  return GR;
}
OW.graph = graph;
// A* from the node nearest (x0,z0) to the node nearest (x1,z1).  Returns [{x,z}] excluding the start node.
OW.route = function (x0, z0, x1, z1, maxNodes) {
  var g = graph(), s = g.nearest(x0, z0), t = g.nearest(x1, z1), n = g.nodes.length;
  var gs = new Float64Array(n).fill(1e18), came = new Int32Array(n).fill(-1), open = [s], inOpen = new Uint8Array(n), closed = new Uint8Array(n);
  gs[s] = 0; inOpen[s] = 1;
  function hh(i) { return Math.hypot(g.nodes[i].x - g.nodes[t].x, g.nodes[i].z - g.nodes[t].z); }
  while (open.length) {
    var bi = 0, bf = 1e18; for (var k = 0; k < open.length; k++) { var f = gs[open[k]] + hh(open[k]); if (f < bf) { bf = f; bi = k; } }
    var cur = open.splice(bi, 1)[0]; inOpen[cur] = 0;
    if (cur === t) break; closed[cur] = 1;
    var A = g.adj[cur];
    for (var m = 0; m < A.length; m++) {
      var nb = A[m]; if (closed[nb]) continue;
      var ng = gs[cur] + Math.hypot(g.nodes[nb].x - g.nodes[cur].x, g.nodes[nb].z - g.nodes[cur].z);
      if (ng < gs[nb]) { gs[nb] = ng; came[nb] = cur; if (!inOpen[nb]) { inOpen[nb] = 1; open.push(nb); } }
    }
  }
  if (s !== t && came[t] < 0) return [];
  var path = [], c = t; while (c !== s) { path.push({ x: g.nodes[c].x, z: g.nodes[c].z }); c = came[c]; }
  path.reverse(); if (maxNodes) path = path.slice(0, maxNodes); return path;
};
OW.densify = function (pts, spacing) {
  var out = [pts[0]];
  for (var i = 1; i < pts.length; i++) {
    var a = pts[i - 1], b = pts[i], d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.floor(d / spacing);
    for (var k = 1; k <= n; k++) out.push({ x: a.x + (b.x - a.x) * k / (n + 1), z: a.z + (b.z - a.z) * k / (n + 1) });
    out.push({ x: b.x, z: b.z });
  }
  return out;
};
// ordered way-points → dense checkpoint list following real roads.  first element = first way-point.
OW.trackFrom = function (wps, spacing) {
  var path = [{ x: wps[0].x, z: wps[0].z }];
  for (var i = 1; i < wps.length; i++) { var seg = OW.route(wps[i - 1].x, wps[i - 1].z, wps[i].x, wps[i].z); path = path.concat(seg); path.push({ x: wps[i].x, z: wps[i].z }); }
  // remove consecutive duplicates / back-tracking nodes closer than 8
  var clean = [path[0]]; path.forEach(function (p) { var l = clean[clean.length - 1]; if (Math.hypot(p.x - l.x, p.z - l.z) > 8) clean.push(p); });
  var dense = OW.densify(clean, spacing), res = [dense[0]];
  dense.forEach(function (p) { var l = res[res.length - 1]; if (Math.hypot(p.x - l.x, p.z - l.z) >= spacing * 0.7) res.push(p); });
  return res.map(function (p) { return { x: Math.round(p.x), z: Math.round(p.z) }; });
};
OW.trackLength = function (cps, closed) { var s = 0; for (var i = 1; i < cps.length; i++) s += Math.hypot(cps[i].x - cps[i - 1].x, cps[i].z - cps[i - 1].z); if (closed) s += Math.hypot(cps[0].x - cps[cps.length - 1].x, cps[0].z - cps[cps.length - 1].z); return s; };

// nearest drivable point + heading (unstuck / water recovery)
OW.nearestRoadPoint = function (x, z) {
  var c = cityAt(x, z, 20);
  if (c) {
    var L = OW.cityLines(c), bx = L[0].x, bz = L[0].z, i;
    for (i = 0; i < L.length; i++) { if (Math.abs(L[i].x - x) < Math.abs(bx - x)) bx = L[i].x; if (Math.abs(L[i].z - z) < Math.abs(bz - z)) bz = L[i].z; }
    return { x: bx, z: bz, a: 0 };
  }
  buildRoads();
  var best = null; SAMPLES.forEach(function (s) { if (s.road.indexOf('spur') === 0) return; var d = Math.hypot(s.x - x, s.z - z); if (!best || d < best.d) best = { d: d, s: s }; });
  var s = best.s, n = s.next || s, p = s.prev || s;
  return { x: s.x, z: s.z, y: s.y, a: Math.atan2(n.x - p.x, n.z - p.z) };
};

// ── jump sites ─────────────────────────────────
OW.JUMPS = OW.PITS.map(function (p, i) {
  var names = { quarry: 'IRON QUARRY LEAP', borrow: 'SUNSET SINKHOLE', canal: 'CHROME CANAL JUMP', sinkhole: 'FOREST SINKHOLE' };
  var a = [Math.PI / 2, Math.PI / 2, -Math.PI / 2, 0][i], sx = Math.sin(a), sz = Math.cos(a), off = p.r + 10;
  return { id: p.id, name: names[p.id], x: p.x - sx * off, z: p.z - sz * off, a: a, len: 2 * off, lx: p.x + sx * off, lz: p.z + sz * off };
});
OW.JUMPS.unshift({ id: 'gorge', name: "DEAD MAN'S GORGE", x: -1075, z: -150, a: Math.PI / 2, len: 125, lx: -950, lz: -150 });
OW.JUMPS.splice(1, 0, { id: 'river', name: 'RIVER RUN-UP', x: 1005, z: -320, a: Math.PI / 2, len: 125, lx: 1130, lz: -320 });
OW.JUMP_MIN_SPEED = 28;

// ── ADS: pure slot generator (client adds city rooftop/facade panels) ───
OW.adSlots = function () {
  buildRoads();
  var out = [], n = 0;
  function push(zone, x, z, y, a, w, h, kind) { n++; out.push({ id: 'PC-' + zone.toUpperCase().slice(0, 3) + '-' + (n < 10 ? '00' : n < 100 ? '0' : '') + n, zone: zone, x: x, z: z, y: y, a: a, w: w, h: h, kind: kind }); }
  OW.ROADS.forEach(function (rd) {
    if (rd.spur) return;
    var S = rd.samples, side = 1, last = -999;
    for (var i = 8; i < S.length - 8; i += 1) {
      var s = S[i]; if (s.k !== 'road') continue;
      var d = 0; for (var j = i - 1; j >= 0 && j >= i - 60; j--) { d += Math.hypot(S[j + 1].x - S[j].x, S[j + 1].z - S[j].z); if (d > 460) break; }
      if (i - last < 36) continue; if (cityAt(s.x, s.z, 30)) continue;
      var nx = S[i + 1], pv = S[i - 1], dx = nx.x - pv.x, dz = nx.z - pv.z, l = Math.hypot(dx, dz) || 1;
      var px = -dz / l * side, pz = dx / l * side, off = s.hw + 15;
      var bx = s.x + px * off, bz = s.z + pz * off, wat = isWater(bx, bz);
      if (wat) { side = -side; continue; }
      var inForest = OW.forestDensity(bx, bz) > 0 || natural(bx, bz) > 3 && nearForest(bx, bz);
      var ground = heightAt(bx, bz), zone = s.y > 40 ? 'mountain' : (inForest ? 'forest' : 'highway');
      // panel faces the road: normal = -p
      push(zone, bx, bz, ground, Math.atan2(-px, -pz), 36, 12, 'billboard');
      last = i; side = -side;
    }
  });
  OW.FEATURES.forEach(function (f) {
    var mid = (f.a0 + f.a1) / 2, ends = f.kind === 'tunnel' ? [f.a0, f.a1] : [f.a0 + 14, f.a1 - 14];
    ends.forEach(function (e, k) {
      var dirn = k === 0 ? 1 : -1, x = f.axis === 'x' ? e : f.c, z = f.axis === 'x' ? f.c : e, a = f.axis === 'x' ? (dirn > 0 ? -Math.PI / 2 : Math.PI / 2) : (dirn > 0 ? Math.PI : 0);
      var r = nearestRoad(x, z, 12); push(f.kind === 'tunnel' ? 'tunnel' : 'bridge', x, z, r ? r.y : 0, a, 20, 5, 'banner');
    });
  });
  OW.OUTPOSTS.forEach(function (o) { push('forest', o.x - Math.sin(o.a || 0) * 34, o.z - Math.cos(o.a || 0) * 34, o.y, Math.atan2(-o.hx, -o.hz) + Math.PI / 2, 28, 10, 'billboard'); });
  return out;
};
function nearForest(x, z) { for (var a = -80; a <= 80; a += 40) for (var b = -80; b <= 80; b += 40) if (OW.forestDensity(x + a, z + b) > 0.3) return true; return false; }

// ── Street-race tracks (shared by the server and the client) ──
// wps: ordered way-points joined along real roads by A*.  laps: laps for the race.  closed: last way-point == first.
OW.TRACKS = {
  city:     { id: 'city', name: 'DOWNTOWN LOOP', desc: 'Classic 8-corner lap around Punk City', laps: 2, wps: null },
  triangle: { id: 'triangle', name: 'NORTH-WEST TRIANGLE', desc: 'Expressway, Raven City, mountain pass, Titan City and back', laps: 1,
              wps: [{ x: 0, z: -300 }, { x: -100, z: -1750 }, { x: -1750, z: 100 }, { x: -300, z: 0 }, { x: 0, z: -300 }] },
  bayloop:  { id: 'bayloop', name: 'BAY GRAND LOOP', desc: 'Stone City, the coast, Fog City and the Bay Bridge home', laps: 1,
              wps: [{ x: 300, z: 0 }, { x: 1750, z: -100 }, { x: 0, z: 1750 }, { x: 0, z: 300 }, { x: 300, z: 0 }] }
};
OW.trackCps = function (id, spacing) {
  var t = OW.TRACKS[id]; if (!t || !t.wps) return null;
  return OW.trackFrom(t.wps, spacing || 150);
};

root.OW = OW;
if (Core) Core.OW = OW;
if (typeof module !== 'undefined' && module.exports) module.exports = OW;
})(typeof window !== 'undefined' ? window : globalThis);
