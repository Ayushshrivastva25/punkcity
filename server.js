// ═══════════════════════════════════════════════
// PUNK CITY — Multiplayer Server
// Node.js + Express + Socket.IO  (deploy on Render free tier)
// Multiplayer: ROLE HEIST — 2 to 5 players, one timed round, a different task for each role (see heist.js)
// ═══════════════════════════════════════════════
const express  = require('express');
const http     = require('http');
const { Server } = require('socket.io');
const path     = require('path');
const H        = require('./heist');
const Guard    = require('./netguard');

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, { cors: { origin: process.env.CORS_ORIGIN || '*', methods: ['GET','POST'] }, pingTimeout: 20000, pingInterval: 10000 });

app.use(express.static(path.join(__dirname, 'public')));

// ───────── ad impressions (sponsor billboards) ─────────
// The game batches "seconds in view + views" per billboard slot and POSTs them here every ~30 s.
// GET /api/ads/report?key=<ADS_ADMIN_KEY>  → totals per slot / per sponsor / per zone (set ADS_ADMIN_KEY in the environment).
const fs = require('fs'), crypto = require('crypto');
const ADS_FILE = process.env.ADS_STATS_FILE || path.join(__dirname, 'data', 'ads-stats.json');
let adStats = { since: Date.now(), slots: {} }, adDirty = false;
try { adStats = JSON.parse(fs.readFileSync(ADS_FILE, 'utf8')); } catch (e) { /* first run */ }
function cleanImp(i) {
  if (!i || typeof i !== 'object' || !/^[A-Z0-9][A-Z0-9\-]{2,19}$/.test(String(i.id))) return null;
  const n = (v, max) => (typeof v === 'number' && isFinite(v)) ? Math.max(0, Math.min(max, v)) : 0;
  return { id: String(i.id), zone: String(i.zone || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 16), sponsor: String(i.sponsor || '').replace(/[^\p{L}\p{N} _.\-]/gu, '').slice(0, 32), sec: n(i.sec, 120), views: Math.floor(n(i.views, 60)) };
}
app.post('/api/ads/impressions', express.json({ limit: '24kb', type: () => true }), (req, res) => {
  try {
    if (!allow('ads:' + req.ip, 0.5, 8)) return res.status(429).end();
    const list = req.body && Array.isArray(req.body.imp) ? req.body.imp.slice(0, 150) : [];
    list.forEach(raw => {
      const i = cleanImp(raw); if (!i) return;
      const s = adStats.slots[i.id] || (adStats.slots[i.id] = { zone: i.zone, sponsor: '', sec: 0, views: 0 });
      s.sec = Math.round((s.sec + i.sec) * 10) / 10; s.views += i.views; if (i.zone) s.zone = i.zone; if (i.sponsor) s.sponsor = i.sponsor; adDirty = true;
    });
    res.status(204).end();
  } catch (e) { res.status(400).end(); }
});
app.get('/api/ads/report', (req, res) => {
  const key = process.env.ADS_ADMIN_KEY || '';
  const given = String(req.query.key || '');
  const ok = key.length >= 8 && given.length === key.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(key));
  if (!ok) return res.status(403).json({ error: key ? 'bad key' : 'ADS_ADMIN_KEY is not set on the server (min 8 chars)' });
  const bySponsor = {}, byZone = {};
  Object.keys(adStats.slots).forEach(id => {
    const s = adStats.slots[id], sp = s.sponsor || '(unsold)', z = s.zone || '?';
    (bySponsor[sp] = bySponsor[sp] || { sec: 0, views: 0 }); bySponsor[sp].sec += s.sec; bySponsor[sp].views += s.views;
    (byZone[z] = byZone[z] || { sec: 0, views: 0 }); byZone[z].sec += s.sec; byZone[z].views += s.views;
  });
  res.json({ since: adStats.since, slots: adStats.slots, bySponsor, byZone });
});
setInterval(() => {
  if (!adDirty) return; adDirty = false;
  try { fs.mkdirSync(path.dirname(ADS_FILE), { recursive: true }); fs.writeFileSync(ADS_FILE, JSON.stringify(adStats)); } catch (e) { /* read-only disk: stats stay in memory */ }
}, 60 * 1000).unref();


// ───────── accounts + saved games ─────────
// Username + password (scrypt). Each account keeps ONE solo save. Token = signed "user.expiry.sig" (30 days).
const USERS_FILE = process.env.USERS_FILE || path.join(__dirname, 'data', 'users.json');
let users = {}, usersDirty = false;
try { users = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8')); } catch (e) { /* first run */ }
const SECRET_FILE = path.join(path.dirname(USERS_FILE), 'secret.key');
let SECRET = process.env.AUTH_SECRET || '';
if (!SECRET) { try { SECRET = fs.readFileSync(SECRET_FILE, 'utf8'); } catch (e) { SECRET = crypto.randomBytes(32).toString('hex'); try { fs.mkdirSync(path.dirname(SECRET_FILE), { recursive: true }); fs.writeFileSync(SECRET_FILE, SECRET); } catch (e2) { /* read-only disk: tokens reset on restart */ } } }
function cleanUser(u) { return String(u || '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 16); }
function mkToken(u) { const exp = Date.now() + 30 * 864e5, body = u + '.' + exp; return body + '.' + crypto.createHmac('sha256', SECRET).update(body).digest('hex').slice(0, 32); }
function readToken(t) {
  const a = String(t || '').split('.'); if (a.length !== 3) return null;
  const body = a[0] + '.' + a[1], good = crypto.createHmac('sha256', SECRET).update(body).digest('hex').slice(0, 32);
  if (a[2].length !== good.length || !crypto.timingSafeEqual(Buffer.from(a[2]), Buffer.from(good))) return null;
  if (!(+a[1] > Date.now()) || !users[a[0]]) return null;
  return a[0];
}
function authed(req) { return readToken((req.headers.authorization || '').replace(/^Bearer /, '')); }
function hashPw(pw, salt) { return crypto.scryptSync(String(pw), salt, 32).toString('hex'); }
const jsonBody = express.json({ limit: '80kb' });
app.post('/api/register', jsonBody, (req, res) => {
  if (!allow('reg:' + req.ip, 0.1, 5)) return res.status(429).json({ error: 'Too many attempts, wait a minute' });
  const u = cleanUser(req.body && req.body.user), pw = String((req.body && req.body.pass) || '');
  if (u.length < 3) return res.status(400).json({ error: 'Username: 3-16 letters, numbers or _' });
  if (pw.length < 4 || pw.length > 64) return res.status(400).json({ error: 'Password: at least 4 characters' });
  if (users[u]) return res.status(409).json({ error: 'That username is taken' });
  const salt = crypto.randomBytes(16).toString('hex');
  users[u] = { salt, hash: hashPw(pw, salt), created: Date.now(), save: null }; usersDirty = true;
  res.json({ token: mkToken(u), user: u, hasSave: false });
});
app.post('/api/login', jsonBody, (req, res) => {
  if (!allow('log:' + req.ip, 0.3, 8)) return res.status(429).json({ error: 'Too many attempts, wait a minute' });
  const u = cleanUser(req.body && req.body.user), pw = String((req.body && req.body.pass) || ''), rec = users[u];
  if (!rec) return res.status(401).json({ error: 'Wrong username or password' });
  const h = Buffer.from(hashPw(pw, rec.salt)), g = Buffer.from(rec.hash);
  if (h.length !== g.length || !crypto.timingSafeEqual(h, g)) return res.status(401).json({ error: 'Wrong username or password' });
  res.json({ token: mkToken(u), user: u, hasSave: !!rec.save });
});
app.get('/api/save', (req, res) => {
  const u = authed(req); if (!u) return res.status(401).json({ error: 'Log in again' });
  res.json({ save: users[u].save || null });
});
app.post('/api/save', jsonBody, (req, res) => {
  const u = authed(req); if (!u) return res.status(401).json({ error: 'Log in again' });
  if (!allow('sav:' + u, 0.5, 6)) return res.status(429).json({ error: 'Saving too fast' });
  const sv = req.body && req.body.save;
  if (!sv || typeof sv !== 'object' || JSON.stringify(sv).length > 60000) return res.status(400).json({ error: 'Bad save' });
  users[u].save = { v: 1, at: Date.now(), data: sv }; usersDirty = true;
  res.json({ ok: true, at: users[u].save.at });
});
setInterval(() => {
  if (!usersDirty) return; usersDirty = false;
  try { fs.mkdirSync(path.dirname(USERS_FILE), { recursive: true }); fs.writeFileSync(USERS_FILE + '.tmp', JSON.stringify(users)); fs.renameSync(USERS_FILE + '.tmp', USERS_FILE); } catch (e) { /* read-only disk */ }
}, 5000).unref();
process.on('SIGTERM', () => { try { fs.writeFileSync(USERS_FILE, JSON.stringify(users)); } catch (e) {} process.exit(0); });

app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

const rooms = Object.create(null);          // no prototype keys ('__proto__' room codes)
const allow = Guard.makeLimiter();
// Every handler: payload coerced to an object, per-socket rate limit, exceptions contained (a bad packet must never kill the process).
function on(socket, ev, fn, rate, burst) {
  socket.on(ev, function () {
    try {
      if (!allow(socket.id + ':' + ev, rate || 5, burst || 10)) return;
      const a = Array.prototype.slice.call(arguments);
      a[0] = (a[0] && typeof a[0] === 'object') ? a[0] : {};
      fn.apply(null, a);
    } catch (e) { console.error('[handler ' + ev + ']', e && e.message); }
  });
}
const PLAYER_COLORS = ['#00ffcc', '#ff4433', '#ffcc00', '#ff44cc', '#8888ff'];
const MAX_PLAYERS = 5, MIN_PLAYERS = 2;
const ROOM_TIMEOUT_MS = 60 * 60 * 1000;
const GO_DELAY = 6000;

function genCode() { return Math.random().toString(36).substr(2, 5).toUpperCase(); }
function getRoomCode(id) { return Object.keys(rooms).find(c => rooms[c].players[id]); }
function broadcastRoom(code) { if (rooms[code]) io.to(code).emit('roomUpdate', rooms[code].players); }
function newPlayer(name, color) {
  return { name: Guard.sanitizeName(name), color, x: 4, z: 4, angle: 0, speed: 0, hidden: false, role: null, vx: 0, vz: 0 };
}
setInterval(() => {
  const now = Date.now();
  Object.keys(rooms).forEach(code => { if (now - rooms[code].createdAt > ROOM_TIMEOUT_MS) { io.to(code).emit('roomClosed', 'Room expired'); delete rooms[code]; } });
}, 10 * 60 * 1000);

function posOf(room) { const o = {}; Object.keys(room.players).forEach(id => { o[id] = { x: room.players[id].x, z: room.players[id].z }; }); return o; }
function endHeist(code) {
  const room = rooms[code]; if (!room || !room.h || room.ended) return;
  room.ended = true;
  const h = room.h, w = h.winner && room.players[h.winner];
  io.to(code).emit('hEnd', { winner: h.winner, winnerName: w ? w.name : null, role: h.winner ? (h.roles[h.winner] || null) : null, reason: h.reason, board: H.standings(h, room.players) });
}
function leaveRoom(socket, code) {
  const room = rooms[code]; if (!room) return;
  const wasStarted = room.started && room.h && !room.ended;
  delete room.players[socket.id]; socket.leave(code);
  io.to(code).emit('playerLeft', socket.id);
  if (wasStarted) { H.leave(room.h, socket.id); if (room.h.over) endHeist(code); }
  if (room.host === socket.id) room.host = Object.keys(room.players)[0] || null;
  broadcastRoom(code);
  if (Object.keys(room.players).length === 0) delete rooms[code];
}

// 4 Hz round loop: arrest meter, pings, private views, end of round
setInterval(() => {
  const now = Date.now();
  Object.keys(rooms).forEach(code => {
    const room = rooms[code]; if (!room.started || !room.h || !room.live || room.ended) return;
    const pos = posOf(room), evs = H.tick(room.h, 0.25, pos, now);
    evs.forEach(e => { if (e.k === 'jammed') Object.keys(room.players).forEach(id => { if (room.h.roles[id] === 'police') io.to(id).emit('hEvent', { txt: 'RADIO PING JAMMED BY THE THIEF', color: '#ff8844' }); }); });
    evs.forEach(e => { if (e.k === 'ping') Object.keys(room.players).forEach(id => { if (room.h.roles[id] === 'police') io.to(id).emit('hEvent', { txt: 'RADIO PING — THIEF POSITION REVEALED', color: '#4d88ff' }); }); });
    Object.keys(room.players).forEach(id => { if (room.h.roles[id]) io.to(id).emit('hView', H.view(room.h, id, pos, now, room.players)); });
    if (room.h.over) endHeist(code);
  });
}, 250);

io.on('connection', socket => {
  if (!process.env.ENABLE_MULTIPLAYER) return socket.disconnect(true);   // multiplayer is switched off
  on(socket, 'createRoom', ({ name }) => {
    const old = getRoomCode(socket.id); if (old) leaveRoom(socket, old);
    let code, tries = 0; do { code = genCode(); tries++; } while (rooms[code] && tries < 20);
    rooms[code] = { players: { [socket.id]: newPlayer(name, PLAYER_COLORS[0]) }, started: false, createdAt: Date.now(), host: socket.id, h: null, live: false, ended: false };
    socket.join(code);
    socket.emit('roomCreated', code, 0);
    broadcastRoom(code);
  });

  on(socket, 'joinRoom', ({ name, code }) => {
    code = Guard.sanitizeCode(code);
    const room = rooms[code];
    if (!room) { socket.emit('joinFail', 'Room not found'); return; }
    if (room.started) { socket.emit('joinFail', 'Game already started'); return; }
    const count = Object.keys(room.players).length;
    if (count >= MAX_PLAYERS) { socket.emit('joinFail', 'Room is full (max 5)'); return; }
    const old = getRoomCode(socket.id); if (old && old !== code) leaveRoom(socket, old);
    const used = Object.keys(room.players).map(i => room.players[i].color), color = PLAYER_COLORS.filter(c => used.indexOf(c) < 0)[0] || PLAYER_COLORS[count % 5];
    room.players[socket.id] = newPlayer(name, color);
    socket.join(code);
    socket.emit('joinOK', code, count, room.players);
    broadcastRoom(code);
  });

  on(socket, 'startGame', ({ roomCode }) => {
    const code = Guard.sanitizeCode(roomCode), room = rooms[code];
    if (!room || !room.players[socket.id] || room.started) return;
    if (room.host !== socket.id) { socket.emit('startFail', 'Only the host can start the round'); return; }
    const ids = Object.keys(room.players);
    if (ids.length < MIN_PLAYERS) { socket.emit('startFail', 'Role Heist needs at least 2 players'); return; }
    room.started = true;
    room.h = H.newGame(ids, Date.now() + GO_DELAY, 0);
    ids.forEach(id => { room.players[id].role = room.h.roles[id]; });
    const info = { mode: 'heist', dur: room.h.dur, starts: room.h.starts, roles: room.h.roles };
    ids.forEach(id => io.to(id).emit('gameStart', room.players, Object.assign({}, info, { intro: H.intro(room.h, id) })));
    [3, 2, 1].forEach((n, i) => setTimeout(() => { if (rooms[code]) io.to(code).emit('countdown', n); }, 3000 + i * 1000));
    setTimeout(() => { if (!rooms[code]) return; room.live = true; room.h.t0 = Date.now(); room.h.lastPing = Date.now(); io.to(code).emit('countdown', 0); }, GO_DELAY);
  });

  on(socket, 'playerMove', (data) => {
    const code = getRoomCode(socket.id); if (!code) return;
    const room = rooms[code], p = room.players[socket.id]; if (!p) return;
    const m = Guard.cleanMove(data);
    p.x = m.x; p.z = m.z; p.angle = m.angle; p.speed = m.speed; p.hidden = m.hidden; p.vx = m.vx; p.vz = m.vz;
    const pay = { x: p.x, z: p.z, angle: p.angle, vx: m.vx, vz: m.vz, hidden: p.hidden, model: 0, role: p.role, name: p.name };
    const now = Date.now();
    Object.keys(room.players).forEach(id => {
      if (id === socket.id) return;
      const q = room.players[id];
      // the police never see the thief unless he is pinged, on a job, or right next to them
      if (room.h && p.role === 'thief' && q.role === 'police' && now >= room.h.reveal && Math.hypot(q.x - p.x, q.z - p.z) > 70) { io.to(id).emit('playerMoved', socket.id, Object.assign({}, pay, { hidden: true })); return; }
      io.to(id).emit('playerMoved', socket.id, pay);
    });
  }, 40, 60);

  // role task: loot / pick / drop / gem / kill
  on(socket, 'hAct', ({ k, id, idx }) => {
    const code = getRoomCode(socket.id); if (!code) return;
    const room = rooms[code]; if (!room.h || !room.live || room.ended) return;
    const p = room.players[socket.id], now = Date.now();
    const res = H.act(room.h, socket.id, { k, id: String(id || '').slice(0, 12), idx }, { x: p.x, z: p.z }, now);
    socket.emit('hRes', { k, id, res });
    if (res.ok && k === 'loot') Object.keys(room.players).forEach(pid => { if (room.h.roles[pid] === 'police') io.to(pid).emit('hEvent', { txt: 'ALARM! ' + res.what + ' ROBBERY IN ' + String(res.city).toUpperCase(), color: '#ff4433' }); });
    if (room.h.over) endHeist(code);
  }, 4, 6);

  // cross-role ability (Q): jam / roadblock / spike strip / false marker / gang wave
  on(socket, 'hX', ({ x, z }) => {
    const code = getRoomCode(socket.id); if (!code) return;
    const room = rooms[code]; if (!room.h || !room.live || room.ended) return;
    const p = room.players[socket.id], now = Date.now(), res = H.ability(room.h, socket.id, { x, z }, { x: p.x, z: p.z }, now, posOf(room));
    socket.emit('hRes', { k: 'x', id: '', res });
    (res.fx || []).forEach(f => { (f.to === 'all' ? Object.keys(room.players) : f.to).forEach(pid => io.to(pid).emit('hFx', f.e)); });
    if (res.ok) Object.keys(room.players).forEach(pid => { if (pid !== socket.id && room.h.roles[pid]) { const r = room.h.roles[socket.id]; if (r === 'police' || r === 'man' || r === 'merchant') io.to(pid).emit('hEvent', { txt: res.what, color: '#ffcc00' }); } });
  }, 2, 3);

  on(socket, 'leaveRoom', () => { const c = getRoomCode(socket.id); if (c) leaveRoom(socket, c); });
  socket.on('disconnect', () => { const c = getRoomCode(socket.id); if (c) leaveRoom(socket, c); });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Punk City server running on :${PORT}`));
