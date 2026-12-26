// ═══════════════════════════════════════════════
// HUD — bars, objective, prompts, minimap, full map, overlays
// ═══════════════════════════════════════════════
var MM = null, MMC = null, MAPC = null, MAPX = null;
var toastTO = null;

function initHud() {
  MM = $('mm'); MMC = MM.getContext('2d'); MAPC = $('map-cv'); MAPX = MAPC.getContext('2d');
  $('mm-wrap').addEventListener('click', function () { toggleOverlay('map-ov'); });
  $('btn-map').addEventListener('click', function () { toggleOverlay('map-ov'); });
  $('btn-missions').addEventListener('click', function () { toggleOverlay('ms-ov'); });
  $('btn-pause').addEventListener('click', togglePause);
  $('map-x').addEventListener('click', closeOverlays);
  $('ms-x').addEventListener('click', closeOverlays);
  $('p-resume').addEventListener('click', closeOverlays);
  $('p-unstuck').addEventListener('click', function () { closeOverlays(); unstuckCar(); });
  $('p-quit').addEventListener('click', function () { location.reload(); });
}

// ───────── toast / drama ─────────
function toast(msg, dur, col) {
  var el = $('toast'); if (!el) return;
  el.textContent = msg; el.style.borderColor = col || '#ffcc00'; el.style.color = col || '#ffcc00'; el.style.display = 'block';
  if (toastTO) clearTimeout(toastTO);
  toastTO = setTimeout(function () { el.style.display = 'none'; }, dur || 2000);
}
function triggerDrama(title, sub, reward, col) {
  var ov = $('drama'), fl = $('drama-flash'), tl = $('drama-title'), sb = $('drama-sub'), rw = $('drama-reward');
  ov.style.display = 'flex'; fl.style.background = col || '#fff'; fl.style.opacity = 0.35;
  tl.textContent = title; tl.style.color = col || '#fff'; tl.style.opacity = 0; tl.style.transform = 'scale(1.5)';
  sb.textContent = sub || ''; sb.style.color = col || '#ccc'; sb.style.opacity = 0;
  rw.textContent = reward || ''; rw.style.opacity = 0; rw.style.transform = 'translateY(20px)';
  setTimeout(function () { fl.style.opacity = 0; tl.style.opacity = 1; tl.style.transform = 'scale(1)'; sb.style.opacity = 1; rw.style.opacity = 1; rw.style.transform = 'translateY(0)'; }, 30);
  setTimeout(function () { tl.style.opacity = 0; sb.style.opacity = 0; rw.style.opacity = 0; }, 1900);
  setTimeout(function () { ov.style.display = 'none'; }, 2200);
}

// ───────── overlays ─────────
function anyOverlay() { return ['map-ov', 'ms-ov', 'pause-ov', 'shop-ov'].some(function (id) { return $(id).classList.contains('show'); }); }
function closeOverlays() {
  ['map-ov', 'ms-ov', 'pause-ov', 'shop-ov'].forEach(function (id) { $(id).classList.remove('show'); });
  G.paused = false; if (G.running) clock.getDelta();
}
function toggleOverlay(id) {
  if (!G.running || G.over) return;
  var was = $(id).classList.contains('show');
  closeOverlays();
  if (!was) {
    $(id).classList.add('show'); G.paused = true;
    if (id === 'ms-ov') buildMissionPanel();
    if (id === 'map-ov') drawFullMap();
    if (id === 'shop-ov' && typeof buildCarShop === 'function') buildCarShop();
    keys = {}; IN.gas = IN.brk = IN.nos = IN.hnd = false;
  }
}
function togglePause() { if (anyOverlay()) closeOverlays(); else toggleOverlay('pause-ov'); }

// ───────── per-frame HUD ─────────
function updateHUD(dt, force) {
  var car = G.car;
  var foot = G.mode === 'foot';
  var cl = document.body.classList; if (cl.contains('foot') !== foot) cl.toggle('foot', foot);
  var kmh = foot ? 0 : Math.round(Math.hypot(car.vx, car.vz) * Core.KMH);
  setT('hspeed', kmh);
  var topK = Math.max(120, Core.KMH * 62 * 1.3), pct = Math.min(100, Math.round(kmh / topK * 100));
  if (_tc.gauge !== pct) {
    _tc.gauge = pct; var ga = $('g-arc');
    if (ga) { ga.style.strokeDashoffset = 100 - pct; ga.style.stroke = pct > 82 ? '#ff4455' : pct > 55 ? '#ffcc33' : '#0ffcd4'; }
  }
  var gr = kmh < 3 ? 'N' : String(Math.min(6, 1 + Math.floor(kmh / (topK / 6))));
  setT('gear', (!foot && car.vf < -1) ? 'R' : gr);
  if (_tc.boost !== !!car.boosting) { _tc.boost = !!car.boosting; document.body.classList.toggle('boost', _tc.boost); }
  var lowH = car.health < 30; if (_tc.lowH !== lowH) { _tc.lowH = lowH; $('b-health').classList.toggle('low', lowH); }
  setW('b-health', car.health); setW('b-fuel', car.fuel); setW('b-nitro', car.nitro);
  var hb = $('b-health').firstElementChild, fb = $('b-fuel').firstElementChild;
  hb.style.background = car.health < 30 ? '#ff2222' : '#ff6644';
  fb.style.background = car.fuel < 20 ? '#ff4433' : car.fuel < 40 ? '#ffcc00' : '#00ffcc';
  setT('n-health', Math.round(car.health)); setT('n-fuel', Math.round(car.fuel)); setT('n-nitro', Math.round(car.nitro));
  var loc = 'OPEN ROAD', lcss = '#9ab', cm = CAR_MODELS[G.selCar];
  if (typeof OW !== 'undefined') { for (var li = 0; li < OW.ALL_CITIES.length; li++) { var lc = OW.ALL_CITIES[li]; if (Math.max(Math.abs(car.x - lc.cx), Math.abs(car.z - lc.cz)) < lc.ext) { loc = lc.name; lcss = lc.css; break; } } }
  setT('loc-name', loc); var ln = $('loc-name'); if (ln && ln.style.color !== lcss) ln.style.color = lcss;
  setT('loc-car', cm ? cm.name : '');
  setT('money', '$' + Math.floor(G.money));
  var st = ''; for (var i = 0; i < 5; i++) st += i < G.stars ? '<b>★</b>' : '☆';
  if (_tc.stars !== st) { _tc.stars = st; $('stars').innerHTML = st; }
  var ws = '';
  if (G.stars > 0) {
    if (G.bustT > 0.4) ws = 'BUSTED IN ' + Math.max(1, Math.ceil(3 - G.bustT)) + '…';
    else if (G.evadeT > 0.6) ws = 'LOSING THEM ' + Math.round(G.evadeT / 7 * 100) + '%';
    else ws = 'POLICE CHASE';
  }
  setT('wstatus', ws);
  var hrs = Math.floor(G.tod), mins = Math.floor((G.tod % 1) * 60);
  setT('clock', ((W.dayF !== undefined && W.dayF < 0.4) ? 'NIGHT ' : 'DAY ') + (hrs < 10 ? '0' : '') + hrs + ':' + (mins < 10 ? '0' : '') + mins);

  updateObjectiveHud();
  updatePromptHud();
  drawMiniMap();
  if (typeof mpUpdateHud === 'function') mpUpdateHud();
}

function updatePromptHud() {
  var it = G.interact, pr = $('prompt'), act = $('t-act');
  if (it && !G.paused) {
    var key = isTouchDevice ? 'ACT' : 'E';
    var txt = it.act ? (it.hold ? 'HOLD ' + key + ' — ' : (isTouchDevice ? 'TAP ACT — ' : 'PRESS E — ')) + it.text : it.text;
    setT('prompt-txt', txt);
    pr.style.display = 'block'; pr.classList.toggle('hold', !!it.hold);
    var bar = $('prompt-bar');
    if (it.hold && G.holdProg > 0) { bar.style.display = 'block'; bar.firstElementChild.style.width = Math.round(G.holdProg * 100) + '%'; } else bar.style.display = 'none';
    act.classList.toggle('ready', !!it.act);
    var short = it.short || (it.act ? 'GO' : '…'); setT('t-act', short);
  } else { pr.style.display = 'none'; act.classList.remove('ready'); setT('t-act', 'ACT'); }
}

function updateObjectiveHud() {
  var o = missionHudInfo();
  setT('obj-title', o.title); setT('obj-sub', o.sub);
  var tg = currentTarget(), d = '';
  var px = G.mode === 'foot' ? G.foot.x : (G.walk ? G.walk.x : G.car.x), pz = G.mode === 'foot' ? G.foot.z : (G.walk ? G.walk.z : G.car.z);
  var arrow = $('obj-arrow');
  if (tg && G.mode === 'car') {
    var dx = tg.x - px, dz = tg.z - pz, dist = Math.hypot(dx, dz);
    d = Math.round(dist) + ' m';
    var rel = Core.angDiff(G.camYaw, Math.atan2(dx, dz));
    arrow.firstElementChild.style.transform = 'rotate(' + (-rel * 180 / Math.PI).toFixed(1) + 'deg)';
    arrow.style.visibility = 'visible';
  } else arrow.style.visibility = 'hidden';
  setT('obj-dist', d);
  var tm = missionTimer(), te = $('timer');
  if (tm !== null) { te.style.display = 'block'; var ts = Math.max(0, Math.ceil(tm)); setT('timer', G.gm === 'heist' ? Math.floor(ts / 60) + ':' + ('0' + ts % 60).slice(-2) : ts + 's'); te.classList.toggle('warn', tm < 10); }
  else te.style.display = 'none';
}

// ───────── maps ─────────
function mapProject(S, cx, cz, scale, a) {
  var ca = Math.cos(a), sa = Math.sin(a);
  return function (x, z) {
    var dx = x - cx, dz = z - cz;
    var u = dx * ca - dz * sa, v = dx * sa + dz * ca;
    return [S / 2 - u * scale, S / 2 - v * scale];
  };
}
function renderMap(ctx, S, cx, cz, scale, a, full) {
  var P = mapProject(S, cx, cz, scale, a), i, p, q;
  ctx.clearRect(0, 0, S, S);
  ctx.fillStyle = full ? '#07080f' : 'rgba(6,8,16,0.92)'; ctx.fillRect(0, 0, S, S);
  // open world: terrain / roads / cities layer (pre-rendered once; skipped on the small map while inside Punk City)
  var owOn = typeof OWMap !== 'undefined' && OWMap.ready && (full || Math.abs(cx) > Core.CITY_HALF - 40 || Math.abs(cz) > Core.CITY_HALF - 40);
  if (owOn) OWMap.draw(ctx, S, cx, cz, scale, a);
  // city floor
  var H = Core.CITY_HALF;
  ctx.fillStyle = '#10121c'; ctx.beginPath();
  [[-H, -H], [H, -H], [H, H], [-H, H]].forEach(function (c, k) { var pp = P(c[0], c[1]); k ? ctx.lineTo(pp[0], pp[1]) : ctx.moveTo(pp[0], pp[1]); }); ctx.closePath(); ctx.fill();
  // roads
  ctx.strokeStyle = '#2a2d3e'; ctx.lineCap = 'butt';
  Core.ROAD_LINES.forEach(function (L) {
    ctx.lineWidth = (L === 0 ? 76 : 16) * scale;
    p = P(L, -H); q = P(L, H); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
    p = P(-H, L); q = P(H, L); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
  });
  // blocks (buildings)
  for (i = 0; i < W.cols.length; i++) {
    var b = W.cols[i]; if (b.type !== 'building') continue;
    ctx.fillStyle = b.ref ? '#3a3350' : '#1b1d2c';
    var c1 = P(b.minx, b.minz), c2 = P(b.maxx, b.minz), c3 = P(b.maxx, b.maxz), c4 = P(b.minx, b.maxz);
    ctx.beginPath(); ctx.moveTo(c1[0], c1[1]); ctx.lineTo(c2[0], c2[1]); ctx.lineTo(c3[0], c3[1]); ctx.lineTo(c4[0], c4[1]); ctx.closePath(); ctx.fill();
  }
  // street names (full map)
  if (full && scale > 0.5) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.font = (S * 0.016) + 'px Orbitron, sans-serif'; ctx.textAlign = 'center';
    p = P(0, -H + 14); ctx.fillText('PUNK AVENUE', p[0], p[1]);
    p = P(-H + 10, 0); ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(-Math.PI / 2); ctx.fillText('CENTRAL BLVD', 0, 0); ctx.restore();
    p = P(0, H - 8); ctx.fillText('RING ROAD', p[0], p[1]);
  }
  // places
  var fs = full ? S * 0.027 : S * 0.1;
  Object.keys(PLACES).forEach(function (k) {
    var pl = PLACES[k], pp = P(pl.cx, pl.cz);
    if (!full && (pp[0] < -20 || pp[0] > S + 20 || pp[1] < -20 || pp[1] > S + 20)) { drawEdgeIcon(ctx, S, pp, pl); return; }
    ctx.fillStyle = pl.css; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(pp[0], pp[1], fs * 0.8, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    ctx.font = fs + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(pl.icon, pp[0], pp[1] + 1);
    if (full) { ctx.font = 'bold ' + (S * 0.02) + 'px Orbitron, sans-serif'; ctx.fillStyle = '#fff'; ctx.textBaseline = 'top'; ctx.fillText(pl.name, pp[0], pp[1] + fs * 0.95); ctx.textBaseline = 'middle'; }
  });
  if (owOn) OWMap.overlay(ctx, P, S, full);
  // objective
  var tg = currentTarget();
  if (tg) {
    var tp = P(tg.x, tg.z), pulse = 1 + Math.sin(G.t * 5) * 0.18, r = (full ? S * 0.02 : S * 0.055) * pulse;
    var inside = tp[0] > 6 && tp[0] < S - 6 && tp[1] > 6 && tp[1] < S - 6;
    if (!inside) { var cxm = S / 2, cym = S / 2, vx = tp[0] - cxm, vy = tp[1] - cym, l = Math.hypot(vx, vy) || 1, ed = S / 2 - 10; tp = [cxm + vx / l * ed, cym + vy / l * ed]; }
    ctx.fillStyle = '#ffcc00'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tp[0], tp[1] - r); ctx.lineTo(tp[0] + r, tp[1]); ctx.lineTo(tp[0], tp[1] + r); ctx.lineTo(tp[0] - r, tp[1]); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (full) { ctx.font = 'bold ' + (S * 0.019) + 'px Orbitron, sans-serif'; ctx.fillStyle = '#ffcc00'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(tg.label || 'OBJECTIVE', tp[0], tp[1] + r + 3); }
  }
  if (G.rival) { var rp = P(G.rival.car.x, G.rival.car.z); ctx.fillStyle = '#cc66ff'; ctx.beginPath(); ctx.arc(rp[0], rp[1], full ? S * 0.011 : S * 0.03, 0, Math.PI * 2); ctx.fill(); }
  // police
  ctx.fillStyle = '#3355ff';
  var sight = (typeof PW !== 'undefined' && PW.sightT > 0) || G.gm !== 'story';
  if (typeof BEASTS !== 'undefined') { ctx.fillStyle = '#ff3a55'; BEASTS.forEach(function (b) { if (b.dead || (!sight && Math.hypot(b.x - G.car.x, b.z - G.car.z) > 90)) return; var bp = P(b.x, b.z); ctx.beginPath(); ctx.arc(bp[0], bp[1], full ? S * 0.007 : S * 0.02, 0, Math.PI * 2); ctx.fill(); }); }
  ctx.fillStyle = '#ff8844'; (G.foes || []).forEach(function (f) { if (f.dead || !f.gang || (!sight && Math.hypot(f.car.x - G.car.x, f.car.z - G.car.z) > 90)) return; var fp = P(f.car.x, f.car.z); ctx.fillRect(fp[0] - 2, fp[1] - 2, 4, 4); });
  if (typeof heistMapMarks === 'function') heistMapMarks(ctx, P, full, S);
  G.cops.forEach(function (c) { var cp = P(c.car.x, c.car.z); ctx.beginPath(); ctx.arc(cp[0], cp[1], full ? S * 0.008 : S * 0.022, 0, Math.PI * 2); ctx.fill(); });
  // other players
  if (typeof mpDrawMarkers === 'function') mpDrawMarkers(ctx, P, full ? S * 0.01 : S * 0.025);
  // player arrow
  var me = G.mode === 'foot' ? PLACES[G.place] : G.car, mx, mz, ang;
  if (G.mode === 'foot') { mx = me.cx; mz = me.cz; ang = 0; } else if (G.walk) { mx = G.walk.x; mz = G.walk.z; ang = G.walk.yaw; } else { mx = G.car.x; mz = G.car.z; ang = G.car.a; }
  var pp2 = P(mx, mz), al = full ? S * 0.022 : S * 0.065;
  var ca = ang - a;                                        // heading relative to the map rotation
  ctx.save(); ctx.translate(pp2[0], pp2[1]); ctx.rotate(-ca + (full ? 0 : 0));
  ctx.fillStyle = '#ff3355'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -al); ctx.lineTo(al * 0.7, al * 0.8); ctx.lineTo(0, al * 0.35); ctx.lineTo(-al * 0.7, al * 0.8); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}
function drawEdgeIcon(ctx, S, pp, pl) {
  var vx = pp[0] - S / 2, vy = pp[1] - S / 2, l = Math.hypot(vx, vy) || 1, ed = S / 2 - S * 0.07;
  var x = S / 2 + vx / l * ed, y = S / 2 + vy / l * ed;
  ctx.fillStyle = pl.css; ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(x, y, S * 0.045, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  ctx.font = (S * 0.06) + 'px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(pl.icon, x, y + 1);
}
function drawMiniMap() {
  var c = G.mode === 'foot' ? { x: PLACES[G.place].cx, z: PLACES[G.place].cz, a: 0 } : (G.walk ? { x: G.walk.x, z: G.walk.z, a: G.camYaw } : G.car);
  // clip to a circle once
  renderMap(MMC, 256, c.x, c.z, 0.52, G.mode === 'foot' ? Math.PI : c.a, false);
}
function drawFullMap() {
  var c = G.mode === 'foot' ? PLACES[G.place] : G.car;
  renderMap(MAPX, 900, 0, 0, 900 / (OW.WORLD * 2 + 200), Math.PI, true);   // the whole open world
}
function buildMapLegend() {
  var el = $('map-legend'), h = '';
  Object.keys(PLACES).forEach(function (k) { var p = PLACES[k]; h += '<div class="lg" style="border-color:' + p.css + '55"><i>' + p.icon + '</i><div style="color:' + p.css + '">' + p.name + '<small>' + p.info + '</small></div></div>'; });
  h += '<div class="lg"><i>⛽</i><div>FUEL STOPS<small>Every city and roadside outpost</small></div></div><div class="lg"><i>★</i><div>STUNT JUMPS<small>Gold = still to do</small></div></div>';
  h += '<div class="lg"><i style="color:#ffcc00">◆</i><div>OBJECTIVE<small>Your current mission</small></div></div>';
  h += '<div class="lg"><i style="color:#ff3355">▲</i><div>YOU</div></div>';
  h += '<div class="lg"><i style="color:#3355ff">●</i><div>POLICE</div></div>';
  el.innerHTML = h;
}

// ───────── mission list overlay ─────────
function buildMissionPanel() {
  var L = ML(), CH = { 1: 'PUNK CITY · NEW BLOOD', 2: 'STONE CITY · THE KINGPIN', 3: 'FOG CITY · THE HOLLOW', 4: 'RAVEN CITY · THE STORM', 5: 'TITAN CITY · THE OLD GODS', 6: 'PUNK CITY · THE MIDNIGHT KEY' }, lastCh = 0;
  var h = '<div class="mh">SHARDS OF THE NIGHT — ' + (G.story ? G.story.shards : 0) + ' / 4 SHARDS · ' + L.length + ' MISSIONS</div>';
  L.forEach(function (m, i) {
    if (m.ch && m.ch !== lastCh) { lastCh = m.ch; h += '<div class="mh" style="font-size:.7em;opacity:.8">CHAPTER ' + m.ch + ' — ' + CH[m.ch] + '</div>'; }
    var st = i < G.m.cur ? 'done' : i === G.m.cur ? 'active' : 'locked';
    h += '<div class="mrow ' + st + '"><div class="n">' + (st === 'done' ? '✓' : (i + 1)) + '</div><div><div class="t">' + m.title + '</div><div class="b">' + (st === 'locked' ? 'Locked — finish the previous mission' : m.brief) + '</div></div><div class="r">+$' + m.reward + '</div></div>';
  });
  h += '<div class="mh">BONUS CHALLENGES — OPTIONAL</div>';
  BONUS.forEach(function (b) {
    var done = G.bonus[b.id];
    h += '<div class="mrow ' + (done ? 'done' : '') + '"><div class="n">' + (done ? '✓' : '★') + '</div><div><div class="t">' + b.title + '</div><div class="b">' + b.brief + '</div></div><div class="r">+$' + b.reward + '</div></div>';
  });
  $('ms-box').innerHTML = h;
}

// ───────── COMMS: story dialogue (phone calls / radio) ─────────
var CAST = {
  RAZOR: { av: '📞', css: '#0ffcd4' },
  MAYA:  { av: '🔧', css: '#00d8ff' },
  VIPER: { av: '🐍', css: '#cc66ff' }
};
var commQ = [], commBusy = false;
function comm(who, text, ms) {
  commQ.push({ who: who, text: text, ms: ms || Math.max(3200, 1400 + text.length * 55) });
  if (!commBusy) commNext();
}
function commNext() {
  var el = $('comm');
  if (!commQ.length) { commBusy = false; el.classList.remove('show'); setTimeout(function () { if (!commBusy) el.style.display = 'none'; }, 280); return; }
  commBusy = true;
  var c = commQ.shift(), cast = CAST[c.who] || CAST.RAZOR;
  el.style.display = 'flex'; el.style.borderColor = cast.css;
  $('comm-av').textContent = cast.av; var n = $('comm-name'); n.textContent = c.who; n.style.color = cast.css; $('comm-txt').textContent = c.text;
  setTimeout(function () { el.classList.add('show'); }, 20);
  playTone(cast.css === '#cc66ff' ? 330 : 720, 0.08, 'sine', 0.04);
  setTimeout(commNext, c.ms);
}
function commClear() { commQ = []; commBusy = false; var el = $('comm'); if (el) { el.classList.remove('show'); el.style.display = 'none'; } }
