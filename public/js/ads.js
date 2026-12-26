// ═══════════════════════════════════════════════════════════════
// SPONSOR BILLBOARDS  (ad inventory you can sell)
//
// Every billboard in the world is an "ad slot" with a stable id (e.g. PC-HIG-007), a zone
// (downtown, highway, forest, mountain, tunnel, bridge, port, chrome, iron, sunset, city …) and a size.
// Until a sponsor is booked each slot shows a "YOUR AD HERE" placeholder.
//
// To book a sponsor edit  public/ads.json  — no code change, no rebuild:
//   { "zones": { "highway": { "text": "NITRO COLA", "sub": "TASTE THE SPEED", "bg": "#c0392b", "fg": "#fff" } },
//     "slots": { "PC-HIG-007": { "image": "ads/acme.png" } } }
// A slot entry beats its zone entry, a zone entry beats "default".
// Fields: text, sub, bg, fg, image (url, drawn "cover"), sponsor (name used in reports; defaults to text).
//
// Impressions (seconds in view + view count per slot) are batched and POSTed to /api/ads/impressions;
// read them back with  GET /api/ads/report?key=ADS_ADMIN_KEY  (see README → Selling ads).
// ═══════════════════════════════════════════════════════════════
var Ads = {
  slots: [], cfg: { default: {}, zones: {}, slots: {} }, loaded: false, loading: false,
  mats: {}, stats: {}, acc: 0, flushT: 0, group: null, zoneHue: {},
  VIEW_DIST: 140, DRAW_DIST: 760, FLUSH_EVERY: 30, contact: ''
};
var _adStructMat = null;
Ads.ZONE_STYLE = {
  downtown: ['#ff2fb8', '#1a0a2a'], highway: ['#ffb020', '#1a1405'], forest: ['#3adf8a', '#07170f'], mountain: ['#8fd0ff', '#0a1520'],
  tunnel: ['#ff7a30', '#1a0d05'], bridge: ['#00ffd0', '#051a17'], port: ['#4aa3ff', '#07121f'], chrome: ['#c0d0ff', '#0d1020'],
  iron: ['#ff6a3a', '#1a0c07'], sunset: ['#ffd060', '#1f1205'], city: ['#00ffd0', '#06141a']
};

Ads.root = function () {
  if (Ads.group) return Ads.group;
  Ads.group = new THREE.Group();
  if (W && W.scene) W.scene.add(Ads.group); else if (typeof root !== 'undefined' && root.add) root.add(Ads.group);
  return Ads.group;
};
Ads.attach = function (parent) { Ads.group = new THREE.Group(); parent.add(Ads.group); };

// merge boxes {w,h,d,x,y,z} into one Lambert mesh (local space of the ad group)
function _mergeAdBoxes(list, mat) {
  var pos = [], nor = [], idx = [], off = 0;
  list.forEach(function (b) {
    var g = new THREE.BoxGeometry(b.w, b.h, b.d); g.translate(b.x, b.y, b.z);
    var p = g.attributes.position, n = g.attributes.normal, i;
    for (i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); }
    var ix = g.index.array; for (i = 0; i < ix.length; i++) idx.push(ix[i] + off); off += p.count;
  });
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx);
  return new THREE.Mesh(geo, mat);
}

Ads.resolve = function (slot) {
  var c = Ads.cfg, d = c.default || {}, z = (c.zones || {})[slot.zone] || {}, s = (c.slots || {})[slot.id] || {};
  var o = {}; [d, z, s].forEach(function (src) { for (var k in src) if (src[k] !== undefined && src[k] !== '') o[k] = src[k]; });
  return o;
};

// the picture on the panel (canvas texture).  Cached per sponsor look + aspect.
Ads.texFor = function (slot) {
  var r = Ads.resolve(slot), sponsored = !!(r.text || r.image), asp = slot.w / slot.h, key = JSON.stringify([r, sponsored ? 0 : slot.zone, Math.round(asp * 4)]);
  if (Ads.mats[key]) return Ads.mats[key];
  var zs = Ads.ZONE_STYLE[slot.zone] || Ads.ZONE_STYLE.city, cw = 768, ch = Math.max(128, Math.round(cw / asp));
  var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  var x = cv.getContext('2d');
  function draw(img) {
    var bg = sponsored ? (r.bg || '#101018') : zs[1], fg = sponsored ? (r.fg || '#ffffff') : zs[0];
    x.fillStyle = bg; x.fillRect(0, 0, cw, ch);
    if (img) { var s = Math.max(cw / img.width, ch / img.height), w = img.width * s, h = img.height * s; x.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h); }
    else {
      var g = x.createLinearGradient(0, 0, cw, ch); g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0.25)'); x.fillStyle = g; x.fillRect(0, 0, cw, ch);
      x.strokeStyle = fg; x.lineWidth = Math.max(4, ch * 0.03); x.strokeRect(ch * 0.06, ch * 0.06, cw - ch * 0.12, ch - ch * 0.12);
      x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
      var title = sponsored ? (r.text || '') : 'YOUR AD HERE', sub = sponsored ? (r.sub || '') : ('SPONSOR THIS ' + slot.zone.toUpperCase() + ' BILLBOARD'), fs = Math.min(ch * (sub ? 0.34 : 0.42), cw / Math.max(6, title.length) * 1.55);
      x.font = 'bold ' + fs + 'px Orbitron, Arial Black, sans-serif'; x.fillText(title, cw / 2, sub ? ch * 0.40 : ch * 0.5);
      if (sub) { x.font = (ch * 0.11) + 'px Orbitron, Arial, sans-serif'; x.fillStyle = sponsored ? fg : '#ffffff'; x.fillText(sub, cw / 2, ch * 0.70); }
      if (!sponsored && Ads.contact) { x.font = (ch * 0.075) + 'px Arial, sans-serif'; x.globalAlpha = 0.8; x.fillText(Ads.contact, cw / 2, ch * 0.86); x.globalAlpha = 1; }
    }
  }
  draw(null);
  var tex = new THREE.CanvasTexture(cv);
  if (r.image && typeof Image !== 'undefined') {
    var im = new Image(); im.crossOrigin = 'anonymous';
    im.onload = function () { try { draw(im); tex.needsUpdate = true; } catch (e) { } };
    im.src = r.image;
  }
  var m = new THREE.MeshBasicMaterial({ map: tex, fog: false });
  Ads.mats[key] = m; return m;
};

// build the physical sign for a slot.  Local +z of the group = the face of the panel.
Ads.add = function (s) {
  var rec = { slot: s, group: new THREE.Group(), sponsorKey: null, inView: false, sec: 0, views: 0, x: s.x, z: s.z, nx: Math.sin(s.a), nz: Math.cos(s.a) };
  var g = rec.group; g.position.set(s.x, s.y, s.z); g.rotation.y = s.a;
  var kind = s.kind || 'billboard', w = s.w, h = s.h, struct = [], panelY, panelZ = 0.28;
  if (kind === 'billboard') {                                              // two steel posts + frame, panel on top
    var postH = 7 + h * 0.5; panelY = postH + h / 2;
    struct.push({ w: 1.2, h: postH + 1, d: 1.2, x: -w * 0.32, y: (postH + 1) / 2 - 0.5, z: -0.6 }, { w: 1.2, h: postH + 1, d: 1.2, x: w * 0.32, y: (postH + 1) / 2 - 0.5, z: -0.6 });
    struct.push({ w: w + 1.4, h: h + 1.4, d: 0.6, x: 0, y: panelY, z: 0 }, { w: w + 2, h: 0.5, d: 1.4, x: 0, y: panelY + h / 2 + 0.9, z: 0.2 });
    rec.cols = [[-w * 0.32, -0.6], [w * 0.32, -0.6]];
  } else if (kind === 'rooftop') {                                         // frame standing on a roof
    var legs = 3; panelY = legs + h / 2;
    struct.push({ w: 0.8, h: legs + 1, d: 0.8, x: -w * 0.4, y: legs / 2, z: -0.4 }, { w: 0.8, h: legs + 1, d: 0.8, x: w * 0.4, y: legs / 2, z: -0.4 }, { w: w + 1.2, h: h + 1.2, d: 0.6, x: 0, y: panelY, z: 0 });
  } else if (kind === 'wall') {                                            // flat panel on a facade
    struct.push({ w: w + 0.8, h: h + 0.8, d: 0.4, x: 0, y: h / 2, z: -0.1 }); panelY = h / 2; panelZ = 0.18;
  } else {                                                                 // 'banner': tunnel portal board / bridge gantry
    var span = (OW.HW + 2.5);
    if (s.zone === 'bridge') {
      panelY = 13 + h / 2;
      struct.push({ w: 1.4, h: 14 + h, d: 1.4, x: -span, y: (14 + h) / 2, z: 0 }, { w: 1.4, h: 14 + h, d: 1.4, x: span, y: (14 + h) / 2, z: 0 }, { w: span * 2, h: 0.8, d: 1.2, x: 0, y: 13 + h + 0.4, z: 0 }, { w: w + 0.8, h: h + 0.8, d: 0.5, x: 0, y: panelY, z: -0.1 });
    } else {                                                               // tunnel: panel on the portal face, pushed clear of the wall
      g.position.x += Math.sin(s.a) * 4.5; g.position.z += Math.cos(s.a) * 4.5;
      panelY = 13 + 9; struct.push({ w: w + 0.8, h: h + 0.8, d: 0.5, x: 0, y: panelY, z: -0.1 });
    }
  }
  if (!_adStructMat) _adStructMat = new THREE.MeshLambertMaterial({ color: 0x3a3f4c });
  g.add(_mergeAdBoxes(struct, _adStructMat));
  var pg = new THREE.PlaneGeometry(w, h), pm = new THREE.Mesh(pg, Ads.texFor(s)); pm.position.set(0, panelY, panelZ); g.add(pm); rec.panel = pm;
  Ads.root().add(g);
  // solid posts so cars can't drive through highway billboards
  if (rec.cols && typeof addCol === 'function') rec.cols.forEach(function (c) {
    var ca = Math.cos(s.a), sa = Math.sin(s.a), wx = s.x + ca * c[0] + sa * c[1], wz = s.z - sa * c[0] + ca * c[1];
    addCol(wx, wz, 1.1, 1.1, 'prop');
  });
  rec.sponsor = Ads.resolve(s); Ads.slots.push(rec); Ads.stats[s.id] = Ads.stats[s.id] || { sec: 0, views: 0, zone: s.zone };
  if (!Ads.loaded && !Ads.loading) Ads.load();
  return rec;
};

// load / hot-reload public/ads.json
Ads.load = function () {
  if (typeof fetch !== 'function') { Ads.loaded = true; return; }
  Ads.loading = true;
  fetch('ads.json?_=' + Date.now()).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    Ads.loading = false; Ads.loaded = true; if (!j) return;
    Ads.cfg = { default: j.default || {}, zones: j.zones || {}, slots: j.slots || {} }; Ads.contact = j.contact || '';
    Ads.slots.forEach(function (r) { r.panel.material = Ads.texFor(r.slot); r.sponsor = Ads.resolve(r.slot); });
  }).catch(function () { Ads.loading = false; Ads.loaded = true; });
};

// per-frame: distance culling + impression counting
Ads.update = function (dt, cam) {
  Ads.acc += dt; Ads.flushT += dt;
  var i, r, dx, dz, d;
  if (Ads.acc < 0.4) return;
  var step = Ads.acc; Ads.acc = 0;
  var fx = 0, fz = 0, haveFwd = false;
  if (W.camera && typeof W.camera.getWorldDirection === 'function') { var v = W.camera.getWorldDirection(new THREE.Vector3()); fx = v.x; fz = v.z; haveFwd = true; }
  for (i = 0; i < Ads.slots.length; i++) {
    r = Ads.slots[i]; dx = cam.x - r.x; dz = cam.z - r.z; d = Math.sqrt(dx * dx + dz * dz);
    r.group.visible = d < Ads.DRAW_DIST;
    var seen = false;
    if (d < Ads.VIEW_DIST + r.slot.w * 2 && d > 1) {
      var facing = (dx * r.nx + dz * r.nz) / d > 0.25, ahead = !haveFwd || ((-dx) * fx + (-dz) * fz) / d > 0.35;
      seen = facing && ahead;
    }
    if (seen) { r.sec += step; var st = Ads.stats[r.slot.id]; if (st) st.sec += step; if (!r.inView) { r.views++; if (st) st.views++; } }
    r.inView = seen;
  }
  if (Ads.flushT > Ads.FLUSH_EVERY) Ads.flush();
};

// send accumulated impressions (batched; resets counters)
Ads.flush = function () {
  Ads.flushT = 0;
  var imp = [], id, st, keep = {};
  for (id in Ads.stats) { st = Ads.stats[id]; if (st.sec > 0.5 || st.views > 0) { imp.push({ id: id, zone: st.zone, sec: Math.round(st.sec * 10) / 10, views: st.views, sponsor: (Ads.resolve(_slotById(id)).sponsor || Ads.resolve(_slotById(id)).text || '') }); st.sec = 0; st.views = 0; } }
  if (!imp.length) return;
  var body = JSON.stringify({ t: Date.now(), imp: imp });
  try {
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) navigator.sendBeacon('/api/ads/impressions', new Blob([body], { type: 'application/json' }));
    else if (typeof fetch === 'function') fetch('/api/ads/impressions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).catch(function () { });
  } catch (e) { }
};
function _slotById(id) { for (var i = 0; i < Ads.slots.length; i++) if (Ads.slots[i].slot.id === id) return Ads.slots[i].slot; return { id: id, zone: '' }; }
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('pagehide', function () { Ads.flush(); });
  window.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') Ads.flush(); });
}
