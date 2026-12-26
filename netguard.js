// ═══════════════════════════════════════════════
// NETGUARD — input hygiene for the multiplayer server (pure, unit-tested)
// Lesson from data-driven engines: never trust a payload shape; validate at the edge.
// ═══════════════════════════════════════════════
'use strict';
const WORLD_LIMIT = 3000;                      // sanity bound only (open world is ±2600; interiors live outside the city)

function sanitizeName(n) {
  let s = String(n == null ? '' : n).toUpperCase().replace(/[^\p{L}\p{N} _.\-]/gu, '').trim().slice(0, 12);
  return s || 'PLAYER';
}
function sanitizeCode(c) { return String(c == null ? '' : c).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5); }
function num(v, lim) {
  if (typeof v !== 'number' || !isFinite(v)) return 0;
  return lim ? Math.max(-lim, Math.min(lim, v)) : v;
}
function cleanMove(d) {
  d = d && typeof d === 'object' ? d : {};
  return { x: num(d.x, WORLD_LIMIT), z: num(d.z, WORLD_LIMIT), angle: num(d.angle, 1e4), speed: num(d.speed, 500),
           vx: num(d.vx, 500), vz: num(d.vz, 500), hidden: !!d.hidden };
}
// Token bucket per (socket, event). rate = tokens/s, burst = bucket size.
function makeLimiter() {
  const buckets = new Map();
  return function allow(key, rate, burst, now) {
    now = now === undefined ? Date.now() : now;
    let b = buckets.get(key);
    if (!b) { b = { t: burst, last: now }; buckets.set(key, b); }
    b.t = Math.min(burst, b.t + (now - b.last) / 1000 * rate); b.last = now;
    if (b.t < 1) return false;
    b.t -= 1; return true;
  };
}
module.exports = { sanitizeName, sanitizeCode, cleanMove, makeLimiter, WORLD_LIMIT };
