// Headless smoke test: runs the real game scripts against a stubbed THREE/DOM.
const fs = require('fs'), vm = require('vm'), path = require('path');
const errors = [];
function Gen(name) {                                   // permissive stand-in for anything not modelled
  const f = function () { return Gen(name + '()'); };
  return new Proxy(f, {
    get(t, k) { if (k === Symbol.toPrimitive) return () => 0; if (k === 'then') return undefined; if (k === 'length') return 0; if (!(k in t)) t[k] = Gen(name + '.' + String(k)); return t[k]; },
    set(t, k, v) { t[k] = v; return true; }, apply() { return Gen(name + '()'); }, construct() { return Gen('new ' + name); }
  });
}
class Vec { constructor(x = 0, y = 0, z = 0) { this.x = x; this.y = y; this.z = z; }
  set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; } copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; } add(v) { this.x += v.x; this.y += v.y; this.z += v.z; return this; }
  multiplyScalar(s) { this.x *= s; this.y *= s; this.z *= s; return this; } clone() { return new Vec(this.x, this.y, this.z); } project() { this.z = 0.5; return this; } setScalar(s) { return this.set(s, s, s); } }
class Col { constructor(c) { this.r = this.g = this.b = 1; } setRGB(r, g, b) { this.r = r; this.g = g; this.b = b; return this; } setHex() { return this; } setHSL() { return this; } set() { return this; } copy() { return this; } }
class Obj { constructor() { this.position = new Vec(); this.rotation = new Vec(); this.scale = new Vec(1, 1, 1); this.children = []; this.visible = true; this.userData = {}; this.matrix = {}; this.parent = null; }
  add(c) { this.children.push(c); c.parent = this; return this; } remove(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); }
  updateMatrix() {} lookAt() {} traverse(f) { f(this); this.children.forEach(c => c.traverse && c.traverse(f)); } setMatrixAt() {} updateProjectionMatrix() {} }
function Mat(opts) { const m = Object.assign({ color: new Col(), emissive: new Col(), opacity: 1, map: { dispose() {} }, dispose() {} }, opts || {}); if (typeof m.color === 'number') m.color = new Col(); if (typeof m.emissive === 'number') m.emissive = new Col(); return m; }
class Geo { constructor() { this.attributes = {}; } translate() { return this; } rotateX() { return this; } rotateY() { return this; } rotateZ() { return this; } setAttribute(k, v) { this.attributes[k] = v; } setIndex(i) { this.index = { array: i }; } dispose() {} clearGroups() {} }
class BoxGeo extends Geo { constructor() { super(); const n = 24; const mk = (c) => { const a = new Float32Array(n * c); return { count: n, array: a, getX: i => a[i * c], getY: i => a[i * c + 1], getZ: i => a[i * c + 2], setXY: (i, x, y) => { a[i * c] = x; a[i * c + 1] = y; } }; };
  this.attributes = { position: mk(3), normal: mk(3), uv: mk(2) }; this.index = { array: Uint16Array.from({ length: 36 }, (_, i) => i % 24) }; } }
class Attr { constructor(a, n) { this.array = a; this.count = a.length / n; this.n = n; } setXYZ(i, x, y, z) { this.array[i * 3] = x; this.array[i * 3 + 1] = y; this.array[i * 3 + 2] = z; } getY(i) { return this.array[i * 3 + 1]; } getX(i) { return this.array[i * 3]; } getZ(i) { return this.array[i * 3 + 2]; } }
class SphereGeo extends Geo { constructor() { super(); this.attributes.position = new Attr(new Float32Array(30), 3); } setAttribute(k, v) { this.attributes[k] = v; } }
const THREE = new Proxy({
  Vector3: Vec, Color: Col, Object3D: Obj, Group: Obj, Mesh: class extends Obj { constructor(g, m) { super(); this.geometry = g || new Geo(); this.material = m || Mat(); } },
  InstancedMesh: class extends Obj { constructor(g, m) { super(); this.geometry = g; this.material = m; this.instanceMatrix = {}; } },
  Sprite: class extends Obj { constructor(m) { super(); this.material = m || Mat(); } }, Points: class extends Obj { constructor(g, m) { super(); this.material = m; } },
  Scene: class extends Obj { constructor() { super(); this.fog = null; this.background = null; } },
  PerspectiveCamera: class extends Obj { constructor() { super(); this.fov = 62; this.aspect = 1; } },
  WebGLRenderer: class { constructor() { this.frames = 0; } setPixelRatio() {} setSize() {} render() { this.frames++; } },
  Clock: class { getDelta() { return 0.016; } },
  FogExp2: class { constructor(c) { this.color = new Col(); } }, Fog: class { constructor() { this.color = new Col(); } },
  HemisphereLight: class extends Obj { constructor() { super(); this.color = new Col(); } }, DirectionalLight: class extends Obj { constructor() { super(); this.color = new Col(); } }, PointLight: class extends Obj {},
  BoxGeometry: BoxGeo, SphereGeometry: SphereGeo, BufferGeometry: Geo, BufferAttribute: Attr, Float32BufferAttribute: class extends Attr { constructor(a, n) { super(a, n); } },
  Shape: class { moveTo() {} lineTo() {} closePath() {} },
  MeshLambertMaterial: Mat, MeshBasicMaterial: Mat, SpriteMaterial: Mat, PointsMaterial: Mat,
  CanvasTexture: class { constructor() { this.repeat = new Vec(); this.offset = new Vec(); } dispose() {} },
  AdditiveBlending: 1, RepeatWrapping: 1, BackSide: 1, DoubleSide: 1
}, { get(t, k) { if (k in t) return t[k]; const G = class extends Obj { constructor() { super(); this.material = Mat(); this.geometry = new Geo(); } rotateX() {} rotateY() {} rotateZ() {} translate() {} }; if (/Geometry$/.test(String(k))) return class extends Geo { constructor() { super(); this.attributes.position = new Attr(new Float32Array(30), 3); } }; return G; } });
const ctx2d = Gen('ctx');
const elements = {};
function el(id) {
  if (elements[id]) return elements[id];
  const cls = new Set(); const e = { id, style: {}, children: [], textContent: '', innerHTML: '', value: '', width: 256, height: 256, offsetWidth: 100,
    classList: { add: c => cls.add(c), remove: c => cls.delete(c), contains: c => cls.has(c), toggle: (c, f) => { (f === undefined ? !cls.has(c) : f) ? cls.add(c) : cls.delete(c); } },
    addEventListener() {}, appendChild() {}, setPointerCapture() {}, getContext: () => ctx2d, getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }), closest: () => null,
    parentNode: null, firstElementChild: { style: {} } };
  e.firstElementChild.style = {}; return elements[id] = e;
}
const sandbox = { console, Math, Date, performance: { now: () => Date.now() }, setTimeout: (f) => { return 0; }, clearTimeout() {}, setInterval() { return 0; }, clearInterval() {}, requestAnimationFrame() {},
  navigator: { userAgent: 'node' }, THREE, io: undefined, Float32Array, Uint16Array, Array, Object, JSON, Set, Map, Number, String, parseInt, isFinite, Infinity, NaN };
sandbox.window = sandbox; sandbox.globalThis = sandbox;
sandbox.innerWidth = 844; sandbox.innerHeight = 390; sandbox.devicePixelRatio = 2;
sandbox.matchMedia = () => ({ matches: false }); sandbox.addEventListener = () => {};
sandbox.document = { getElementById: el, createElement: (t) => { const e = el('_' + Math.random()); e.getContext = () => ctx2d; e.style = {}; return e; }, body: { classList: el('body').classList, appendChild() {} }, addEventListener() {} };
sandbox.document.body = el('body'); sandbox.AudioContext = undefined; sandbox.location = { reload() {} };
sandbox.NOSTORY = true;
vm.createContext(sandbox);
const dir = path.join(__dirname, '../public/js');
['core', 'openworld', 'audio', 'world', 'entities', 'interiors', 'game', 'hud', 'missions', 'foot', 'mp', 'city_detail', 'openworld_play', 'city_themes', 'story', 'meshes','threats2','landmarks2','look','walk','gun','institutions','style','heist_client','account', 'ads', 'openworld_build', 'fx', 'devtools', 'extras', 'props', 'gang', 'city', 'fog', 'raven', 'zones', 'titan', 'people'].forEach(f => {
  try { vm.runInContext(fs.readFileSync(path.join(dir, f + '.js'), 'utf8').replace(/\bvar (UPGRADES|G|IN|W|PLACES|MAIN|BONUS|keys|pad|look|mp|CAR_MODELS|Dev|OWB|Ads|OWMap|CT|CAMPAIGN|BEASTS|BALLOONS|SG)\b/g, 'var $1'), sandbox, { filename: f + '.js' }); }
  catch (e) { errors.push('LOAD ' + f + ': ' + e.stack.split('\n').slice(0, 3).join(' | ')); }
});
const run = (code, label) => { try { return vm.runInContext(code, sandbox); } catch (e) { errors.push(label + ': ' + e.stack.split('\n').slice(0, 8).join(' | ')); } };
const frames = (n, label, pre) => { for (let i = 0; i < n; i++) { try { if (pre) vm.runInContext(pre, sandbox); vm.runInContext('(function(){var dt=0.016; if(G.running&&!G.paused){G.t+=dt; if(G.mode==="car"){G.tod=(G.tod+dt*0.08)%24;updateCarMode(dt);updateCops(dt);updatePeds(dt);updateParticles(dt);updateMissions(dt);updateRival(dt);updateOpenPlay(dt);mpModeUpdate(dt);if(G.gm==="story"&&typeof updateWalk==="function")updateWalk(dt);updateCarCamera(dt);Fx.update(dt);updateSky(G.tod,W.camera.position);updateWorldFx(dt);}else{updateFoot(dt);} updateHUD(dt);} })()', sandbox); } catch (e) { errors.push(label + ' frame ' + i + ': ' + e.stack.split('\n').slice(0, 5).join(' | ')); return; } } };

run('window.addEventListener=function(){}; setupInput(); buildCarChips(); initHud();', 'setup');
run('G.fullCampaign=true', 'flag');
run('startGame()', 'startGame');
console.log('world built:', run('W.ready'), 'colliders:', run('W.cols.length'), 'peds:', run('G.peds.length'));
frames(120, 'idle');
run('keys["w"]=true', 'keys'); frames(300, 'drive'); run('keys["a"]=true', 'k'); frames(120, 'turn'); run('keys["a"]=false;keys["d"]=true', 'k'); frames(60, 'turn2'); run('keys["d"]=false;keys["shift"]=true', 'k'); frames(100, 'nitro'); run('keys={}', 'k');
console.log('after driving: speed km/h', run('Math.round(Math.hypot(G.car.vx,G.car.vz)*2)'), 'pos', run('Math.round(G.car.x)+","+Math.round(G.car.z)'), 'health', run('G.car.health'), 'fuel', run('G.car.fuel.toFixed(1)'));
// drive into a wall hard → damage only above 30 km/h
run('G.grace=0; G.car.x=30;G.car.z=60;G.car.a=Math.PI/2;G.car.vx=40;G.car.vz=0;G.car.health=100;', 'setup crash'); frames(60, 'crash');
console.log('after 80km/h crash health', run('G.car.health.toFixed(1)'));
run('G.car.x=38;G.car.z=60;G.car.a=Math.PI/2;G.car.vx=12;G.car.vz=0;G.car.health=100;', 'setup slow'); frames(60, 'slow');
console.log('after 24km/h bump health', run('G.car.health'));
// missions: fuel
run('G.car.x=PLACES.gas.svc.x;G.car.z=PLACES.gas.svc.z;G.car.vx=0;G.car.vz=0;G.car.a=0', 'tp'); frames(5, 'gas');
console.log('gas prompt:', run('G.interact&&G.interact.text')); run('actPress()', 'refuel'); frames(3, 'post'); console.log('mission now', run('G.m.cur'), run('ML()[G.m.cur].id'));
// kill peds → rampage
run('for(var i=0;i<5;i++){G.kills++; addHeat(1);}', 'kills'); frames(3, 'r'); console.log('mission now', run('ML()[G.m.cur].id'), 'stars', run('G.stars'));
frames(900, 'cops', 'G.car.vx=Math.sin(G.car.a)*30;G.car.vz=Math.cos(G.car.a)*30;'); console.log('cops spawned', run('G.cops.length'));
// interiors
console.log('player health after chase', run('G.car.health.toFixed(0)'), 'over', run('G.over')); run('G.car.health=100;G.over=false;G.running=true;G.grace=0;setStars(0);', 'revive');
for (const k of ['club', 'tune', 'bank']) {
  run(`G.car.x=PLACES.${k}.svc.x;G.car.z=PLACES.${k}.svc.z;G.car.vx=0;G.car.vz=0`, 'tp'); frames(3, 'near ' + k);
  console.log(k, 'prompt:', run('G.interact&&G.interact.text')); run('actPress()', 'enter ' + k);
  console.log('  mode', run('G.mode'), 'place', run('G.place'));
  run('keys["w"]=true', 'k'); frames(200, 'walk ' + k); run('keys["w"]=false;keys["a"]=true', 'k'); frames(100, 'walk2 ' + k); run('keys={}', 'k');
  const inside = run('(function(){var I=W.int[G.place],f=G.foot;return f.x>I.room.minx&&f.x<I.room.maxx&&f.z>I.room.minz&&f.z<I.room.maxz})()');
  const camIn = run('(function(){var I=W.int[G.place],c=W.camera.position;return c.x>I.room.minx&&c.x<I.room.maxx&&c.z>I.room.minz&&c.z<I.room.maxz&&c.y>0&&c.y<I.h})()');
  console.log('  player inside room:', inside, ' camera inside room:', camIn, ' health', run('G.car.health.toFixed(0)'));
  if (k === 'bank') {
    run('var I=W.int.bank;G.foot.x=I.guardPos.x;G.foot.z=I.guardPos.z+1.5', 'tp guard'); frames(2, 'g');
    for (let i = 0; i < 3; i++) { run('G.bank.cd=0;actPress()', 'punch'); frames(2, 'p'); }
    console.log('  guard down, stage', run('G.bank.stage'));
    run('G.foot.x=I.vaultPos.x;G.foot.z=I.vaultPos.z', 'tp vault'); run('keys["e"]=true', 'e'); frames(140, 'crack'); run('keys["e"]=false', 'e');
    console.log('  stage after crack', run('G.bank.stage')); run('G.foot.x=I.cashPos.x;G.foot.z=I.cashPos.z+1', 'tp cash'); frames(2, 'c'); run('actPress()', 'grab'); console.log('  loot', run('G.bank.loot'), 'stars', run('G.stars'), 'money', run('Math.floor(G.money)'));
    run('G.foot.x=I.door.x;G.foot.z=I.door.z', 'tp door'); frames(2, 'd'); console.log('  exit prompt:', run('G.interact&&G.interact.text'));
  }
  if (k === 'club') { run('G.foot.x=W.int.club.barZone.x;G.foot.z=W.int.club.barZone.z', 'tp'); frames(2, 'b'); console.log('  bar prompt:', run('G.interact&&G.interact.text')); }
  if (k === 'tune') { run('G.money=2000;G.foot.x=W.int.tune.pedestals[0].x;G.foot.z=W.int.tune.pedestals[0].z+1.5', 'tp'); frames(2, 't'); console.log('  prompt:', run('G.interact&&G.interact.text')); run('actPress()', 'buy'); console.log('  upgrade owned:', run('JSON.stringify(G.upg)')); }
  run('G.foot.x=W.int[G.place].door.x;G.foot.z=W.int[G.place].door.z', 'tp door'); frames(2, 'door'); run('actPress()', 'exit');
  console.log('  after exit mode', run('G.mode'), 'visible root', run('W.root.visible'));
  frames(60, 'after exit ' + k);
}
console.log('missions at', run('G.m.cur'), run('ML()[G.m.cur]&&ML()[G.m.cur].id'), 'flags', run('JSON.stringify(G.flags)'));
// force through all missions
run('for(var i=0;i<12;i++){ if(G.m.cur<ML().length){ var m=ML()[G.m.cur]; completeMission(m);} }', 'complete all');
console.log('won:', run('G.over'), 'cur', run('G.m.cur'));
run('resetGame()', 'reset'); frames(30, 'after reset');
run('pause=togglePause();toggleOverlay("map-ov");drawFullMap();buildMissionPanel();closeOverlays()', 'overlays');

// ───────── role heist (fake socket, real client code, real server rules) ─────────
console.log('\n[heist multiplayer]');
const H = require('../heist.js');
const ids = ['me', 'b', 'c', 'd', 'e'];
['thief', 'police', 'merchant', 'queen', 'man'].forEach((role, ri) => {
  const g = H.newGame(ids, Date.now(), 7), my = ids.filter(i => g.roles[i] === role)[0];
  run('G.over=false;G.running=true;keys={};mp.active=false;mp.ended=false;mp.socket={sent:[],emit:function(n,d){this.sent.push([n,d]);}}; mp.myId=' + JSON.stringify(my) + '; mp.players={};', 'setup ' + role);
  const pl = {}; ids.forEach(i => pl[i] = { name: i.toUpperCase(), color: '#fff', role: g.roles[i] });
  const info = { mode: 'heist', dur: g.dur, starts: g.starts || {}, roles: g.roles, intro: H.intro(g, my) };
  run('mpOnGameStart(' + JSON.stringify(pl) + ',' + JSON.stringify(info) + ')', role + ' start');
  run('mpOnCountdown(0)', 'go'); frames(60, role);
  const pos = {}; ids.forEach(i => pos[i] = { x: 0, z: 0 });
  const v = H.view(g, my, pos, Date.now(), pl);
  run('heistOnView(' + JSON.stringify(v) + ')', 'view');
  console.log('  ' + role + ': hud', run('JSON.stringify(heistHudInfo())'), '| timer', run('heistTimer()'), '| target', run('JSON.stringify(heistTarget())'));
  // stand on a target and act
  const tg = run('JSON.stringify(heistTargets()[0]||null)');
  if (tg && tg !== 'null') { const t = JSON.parse(tg); run('G.car.x=' + t.x + ';G.car.z=' + t.z + ';G.car.vx=0;G.car.vz=0;G.car.fuel=100', 'tp'); run('keys["e"]=true', 'e'); frames(400, 'hold'); run('keys={}', 'rel'); console.log('  sent:', run('JSON.stringify(mp.socket.sent.filter(function(x){return x[0]==="hAct"}).slice(0,2))')); }
  run('mpOnEnd({winner:null,board:[{id:"me",name:"ME",role:"' + role + '",pct:40,money:100}]})', 'end'); 
});
// city threats
run('mp.active=true;mp.ended=false;G.gm="heist";G.freeze=false;G.over=false;G.running=true;mp.role="thief";HZ.role="thief";G.car.x=-100;G.car.z=-1750;G.car.vx=G.car.vz=0;HZ.barT=0.1;HZ.crowT=0.1', 'raven');
frames(300, 'raven'); console.log('  raven: crows', run('HZ.crows.length'), 'barrier set', run('HZ.barSet'), 'bars', run('HZ.bars.length'));
run('G.car.x=1750;G.car.z=-100;HZ.blackT=0.1', 'stone'); frames(120, 'stone'); console.log('  stone: blackout on', run('HZ.blackOn.toFixed(1)'), 'overlay', run('HZ.el.style.opacity'));
run('G.car.x=0;G.car.z=1750;HZ.fogT=0.1', 'fog'); frames(120, 'fog'); console.log('  fog city: fogOn', run('HZ.fogOn.toFixed(1)'));
run('G.car.x=0;G.car.z=0;mp.role="thief";HZ.crackT=0.1;G.stars=0', 'punk'); frames(120, 'punk'); console.log('  punk crackdown stars', run('G.stars'));
run('G.gm="story";mp.active=false;mp.mode="story";document.body.classList.remove("gm-heist")', 'back');


// ───────── story: the 10 open-world missions, driven one after another ─────────
console.log('\n[story / open-world missions]');
run('G.gm="story"; mp.active=false; resetGame();', 'fresh story game');
const mid = () => run('G.m.cur<ML().length?ML()[G.m.cur].id:"WIN"');
const expectMission = (want) => { const got = mid(); console.log('  mission ->', got); if (got !== want) errors.push('expected mission ' + want + ' but at ' + got); };
const tp = (x, z) => run('G.car.x=' + x + ';G.car.z=' + z + ';G.car.vx=0;G.car.vz=0;G.car.health=100;G.grace=0;G.car.fuel=100', 'tp');
const treasure = (id) => {
  expectMission(id); const n = run('G.m.st.spots.length');
  for (let i = 0; i < n; i++) {
    run('var s=G.m.st.spots[' + i + ']; G.car.x=s.x;G.car.z=s.z;G.car.vx=G.car.vz=0;G.car.health=100;G.grace=0', 'dig spot');
    frames(150, 'digging', 'G.car.vx=G.car.vz=0;G.car.health=100;G.grace=0');
  }
  console.log('  shards:', run('G.story.shards'));
};
const cpsRun = (id) => {
  run('var c0=G.m.st.cps[0]; G.car.x=c0.x;G.car.z=c0.z;G.car.vx=G.car.vz=0', id + ' start'); frames(3, 'cs');
  console.log('  ' + id + ' stage', run('G.m.st.stage'), 'rival', run('!!G.rival'), 'cps', run('G.m.st.cps.length'));
  frames(60 * 4, id + ' run', 'var st=G.m.st; if(st.cps&&st.stage===1){var p=st.cps[Math.min(st.idx,st.cps.length-1)];G.car.x=p.x;G.car.z=p.z;G.car.vx=G.car.vz=0;G.car.health=100;G.stars=0;}');
};

const walkBot = (id) => {
  expectMission(id);
  for (let g = 0; g < 60 && mid() === id; g++) {
    const ty = run('var m=ML()[G.m.cur],s=m.steps[G.m.st.i]; s.type', 'step type');
    const need = run('(function(){var s=ML()[G.m.cur].steps[G.m.st.i]; var P=pPos(); var q=stepPos(s,G.m.st); return JSON.stringify({q:q,npc:s.npc||null,at:s.at||null})})()', 'step info');
    const info = JSON.parse(need);
    if (ty === 'goto') { run('var q=stepPos(ML()[G.m.cur].steps[G.m.st.i],G.m.st); if(G.walk){enterCar();} G.car.x=q.x+1;G.car.z=q.z+1;G.car.vx=G.car.vz=0;G.car.health=100;G.grace=0;G.stars=0', 'goto'); frames(3, 'goto'); }
    else if (ty === 'exitcar') { run('G.car.vx=G.car.vz=0;G.stars=0', 'stop'); frames(3, 'stopped'); const it = run('G.interact&&G.interact.text'); if (g < 3) console.log('  ' + id + ' exit prompt:', it); run('actPress()', 'exit car'); frames(3, 'out'); if (!run('!!G.walk')) errors.push(id + ': exitCar failed'); }
    else if (ty === 'talk') { if (!run('!!G.walk')) { run('exitCar()', 'ex'); frames(2, 'ex'); } run('var n=WK.npcs[ML()[G.m.cur].steps[G.m.st.i].npc]; G.walk.x=n.x+1.6;G.walk.z=n.z;G.walk.vx=G.walk.vz=0', 'near npc'); frames(3, 'near'); const it = run('G.interact&&G.interact.text'); if (!/TALK/.test(it || '')) { errors.push(id + ': talk prompt missing: ' + it + ' dbg ' + run('JSON.stringify({w:G.walk,n:(function(){var n=WK.npcs[ML()[G.m.cur].steps[G.m.st.i].npc];return [n.x,n.z]})(),p:G.paused,run:G.running,mode:G.mode,st:G.m.st.i})')); break; } run('actPress()', 'talk'); frames(3, 'talked'); }
    else if (ty === 'hold') { if (!run('!!G.walk')) { run('exitCar()', 'ex'); frames(2, 'ex'); } run('var q=stepPos(ML()[G.m.cur].steps[G.m.st.i],G.m.st); G.walk.x=q.x+0.5;G.walk.z=q.z;G.walk.vx=G.walk.vz=0;WK.autoHold=true', 'hold tp'); frames(200, 'holding', 'WK.hp=100;'); run('WK.autoHold=false', 'hold off'); }
    else if (ty === 'fight') { if (!run('!!G.walk')) { run('exitCar()', 'ex'); frames(2, 'ex'); } for (let k = 0; k < 40 && run('guardsAlive()') > 0; k++) { run('WK.hp=100;var g=WK.guards.filter(function(q){return !q.dead;})[0]; G.walk.x=g.x+1;G.walk.z=g.z;G.walk.vx=G.walk.vz=0;G.walk.yaw=-1.57', 'to guard'); frames(2, 'g'); run('actPress()', 'punch'); frames(1, 'p'); } frames(3, 'fight done'); }
    else if (ty === 'follow') { if (!run('!!G.walk')) { run('exitCar()', 'ex'); frames(2, 'ex'); } run('var s=ML()[G.m.cur].steps[G.m.st.i],n=WK.npcs[s.npc]; n.speed=60; G.walk.x=n.x+10;G.walk.z=n.z+10;G.walk.vx=G.walk.vz=0', 'tail'); frames(60 * 6, 'tailing', 'var s=ML()[G.m.cur].steps[G.m.st.i];if(s&&s.type==="follow"){var n=WK.npcs[s.npc];G.walk.x=n.x+9;G.walk.z=n.z+9;G.walk.vx=G.walk.vz=0;}'); }
    else if (ty === 'entercar') { run('if(G.walk){G.walk.x=G.car.x+3;G.walk.z=G.car.z;G.walk.vx=G.walk.vz=0}', 'to car'); frames(3, 'tc'); const it = run('G.interact&&G.interact.text'); if (g < 8) console.log('  ' + id + ' car prompt:', it); run('actPress()', 'enter'); frames(3, 'in'); }
    else errors.push('unknown step ' + ty);
  }
  console.log('  ' + id + ' finished ->', mid());
};
console.log('  campaign:', run('CAMPAIGN.map(function(m){return m.id;}).join(">")'));
expectMission('cash');
for (const b of run('CASH_BAGS')) { tp(b[0], b[1]); frames(2, 'bag'); }
walkBot('walkIntro');
expectMission('race1'); cpsRun('race1');
walkBot('courier');
expectMission('tail');
tp(210, 10); frames(3, 'near courier'); console.log('  courier moving:', run('!G.foes[0].hold'));
frames(60 * 75, 'tailing', 'var f=G.foes[0]; if(f){G.car.x=f.car.x-Math.sin(f.car.a)*40; G.car.z=f.car.z-Math.cos(f.car.a)*40; G.car.vx=G.car.vz=0; G.car.health=100;}');
treasure('trGarg');
expectMission('kingpin');
run('var C=owCity("chrome"); G.car.x=C.cx+20;G.car.z=C.cz;G.car.vx=G.car.vz=0', 'kingpin'); frames(5, 'king wakes'); console.log('  kingpin moving:', run('!G.foes[0].hold'));
run('var f=G.foes[0]; f.hp=0;f.dead=true;', 'kill kingpin'); frames(3, 'kp dead');
expectMission('warden');
run('G.surge=0.0001;var C=owCity("chrome"); G.car.x=C.cx;G.car.z=C.cz;G.car.vx=G.car.vz=0;G.car.health=100;G.grace=0', 'warden: stone city'); frames(10, 'phase1');
for (let i = 0; i < 40 && mid() === 'warden'; i++) { run('G.car.health=100;G.grace=0;G.foes.filter(function(f){return (f.msn||f.warden)&&!f.dead;}).forEach(function(f){f.hp=0;f.dead=true;if(f.onDeath)f.onDeath(f);});', 'wreck'); frames(70, 'warden step', 'G.car.health=100;G.grace=0;G.car.vx=G.car.vz=0;'); }
console.log('  warden phase reached:', run('G.m.cur>0&&ML()[G.m.cur-1].id'), 'EMP code present:', run('typeof updateWardenEMP'));
run('G.surge=1', 'surge');
run('G.surge=0.0001','calm'); walkBot('alley'); run('G.surge=1','surge');
expectMission('getaway');
run('var C=owCity("chrome"); G.car.x=C.cx+90;G.car.z=C.cz-90', 'job'); frames(3, 'job'); console.log('  stars after pickup:', run('G.stars'));
run('var sp=owService("svc-port"); G.car.x=sp.x;G.car.z=sp.z;G.car.vx=G.car.vz=0;G.money=500', 'spray'); frames(3, 'spray'); console.log('  spray prompt:', run('G.interact&&G.interact.text')); run('actPress()', 'spray act'); frames(3, 'sprayed');
expectMission('houndHunt');
console.log('  hounds at start:', run('houndsAlive()'));
for (let i = 0; i < 300 && mid() === 'houndHunt'; i++) { if (!run('houndsAlive()')) frames(60 * 5, 'hounds respawn', 'G.car.health=100;G.grace=0;'); run('clearZombies();T2.zT=999;var b=BEASTS.filter(function(q){return !q.dead;})[0]; if(b){G.car.x=b.x;G.car.z=b.z;G.car.vx=Math.sin(G.car.a)*20;G.car.vz=Math.cos(G.car.a)*20;G.car.vf=20;G.car.health=100;G.grace=0;}', 'ram hound'); frames(3, 'hound'); }
expectMission('outbreak');
run('G.surge=0.0001;storyClearBeasts();var P=owCity("port"); G.car.x=P.cx;G.car.z=P.cz;G.car.vx=G.car.vz=0;G.car.health=100;G.grace=0', 'outbreak: fog city'); frames(10, 'zombies');
console.log('  walkers at start:', run('zombiesAlive()'));
for (let i = 0; i < 80 && mid() === 'outbreak'; i++) { if (!run('zombiesAlive()')) { run('var P=owCity("port"); G.car.x=P.cx;G.car.z=P.cz;G.car.vx=G.car.vz=0;', 'back to town'); frames(60 * 4, 'horde spawn', 'G.car.health=100;G.grace=0;'); } run('var z=ZOMBS.filter(function(q){return !q.dead;})[0]; if(z){G.car.x=z.x;G.car.z=z.z;G.car.vx=Math.sin(G.car.a)*20;G.car.vz=Math.cos(G.car.a)*20;G.car.vf=20;G.car.health=100;G.grace=0;}', 'ram walker'); frames(3, 'walker'); if (i > 3 && i < 9) console.log('   it', i, run('JSON.stringify([ZOMBS.length,zombiesAlive(),G.zKills,Math.round(G.car.x),Math.round(G.car.z),Math.round(Math.hypot(G.car.vx,G.car.vz)),G.car.health,G.paused,G.over,G.running,G.mode,!!G.interior,!!(SG&&SG.open),ZOMBS.filter(function(q){return !q.dead;}).slice(0,2).map(function(q){return [Math.round(q.x),Math.round(q.z)];})])')); }
run('G.surge=1', 'surge');
run('G.surge=0.0001;clearZombies();T2.zT=999','calm'); walkBot('lab'); run('G.surge=1','surge');
treasure('trPine');
expectMission('armored');
run('G.surge=0.0001; storyClearBeasts(); clearBalloons(); G.story.prank=999;', 'calm'); run('var P=owCity("port"); G.car.x=P.cx+20;G.car.z=P.cz;G.car.vx=G.car.vz=0', 'port'); frames(5, 'truck wakes'); console.log('  truck moving:', run('!G.foes[0].hold'));
run('var f=G.foes[0]; G.car.x=f.car.x-8;G.car.z=f.car.z;G.car.a=Math.PI/2;G.car.vx=45;G.car.vz=0;G.grace=0;', 'ram'); frames(120, 'ramming', 'var f=G.foes[0]; if(f&&!f.dead){G.car.x=f.car.x-3.2;G.car.z=f.car.z;G.car.vx=40;G.car.vz=0;G.car.health=100;G.grace=0;}');
console.log('  truck hp left:', run('G.foes[0]?Math.round(G.foes[0].hp):"gone"'), 'dead', run('G.foes[0]&&G.foes[0].dead'));
for (let i = 0; i < 10 && mid() === 'armored'; i++) { run('var f=G.foes[0]; if(f&&!f.dead&&!G.m.st.loot){f.hp=0;f.dead=true;} var p=G.pickups.filter(function(q){return !q.taken;})[0]; if(p){G.car.x=p.x;G.car.z=p.z;G.car.vx=G.car.vz=0;}', 'truck/loot'); frames(4, 'loot'); }
run('G.surge=1', 'surge off'); treasure('trRaven');
expectMission('rally'); cpsRun('rally');
expectMission('stunts');
for (let i = 0; i < 3; i++) {
  run('var j=OW.JUMPS[' + i + ']; G.car.x=j.x-Math.sin(j.a)*6;G.car.z=j.z-Math.cos(j.a)*6;G.car.a=j.a;G.car.vx=Math.sin(j.a)*44;G.car.vz=Math.cos(j.a)*44;G.car.vf=44;G.car.health=100', 'jump setup');
  frames(60 * 4, 'jump ' + i, 'if(G.jump){G.car.vx=Math.sin(G.car.a)*44;G.car.vz=Math.cos(G.car.a)*44;}G.car.health=100;');
  console.log('  jump', i, 'done?', run('JSON.stringify(G.jumps)'), 'air', run('G.car.air'));
}
expectMission('hold');
run('var z=G.m.st.zone; G.car.x=z.x;G.car.z=z.z;G.car.vx=G.car.vz=0', 'temple'); frames(60 * 47, 'hold', 'G.car.health=100;G.grace=0;G.car.vx=G.car.vz=0;');
expectMission('titanFall');
run('G.surge=0.0001;var S=owCity("sunset"); G.car.x=S.cx;G.car.z=S.cz;G.car.vx=G.car.vz=0;G.car.health=100;G.grace=0', 'titan: city'); frames(10, 'titan spawns');
console.log('  titan spawned:', run('!!TITAN'), 'hp', run('TITAN&&TITAN.hp'));
for (let i = 0; i < 60 && mid() === 'titanFall'; i++) { run('if(TITAN&&TITAN.state!=="fall"){var f=titanFeet()[0];TITAN.hitCD=0;G.car.x=f.x;G.car.z=f.z;G.car.vx=Math.sin(G.car.a)*20;G.car.vz=Math.cos(G.car.a)*20;G.car.vf=20;}G.car.health=100;G.grace=0;', 'ram ankle'); frames(i<10?4:30, 'titan'); }
run('G.surge=1', 'surge');
treasure('trAegis');
run('G.surge=0.0001','calm'); walkBot('altar'); run('G.surge=1','surge');
expectMission('bank');
run('G.flags.bankDone=true', 'bank'); frames(2, 'b'); expectMission('lowlow');
run('setStars(0);G.clubSecs=10', 'lay low'); frames(2, 'l'); expectMission('bayChase');
tp(0, 300); frames(5, 'lt wakes'); console.log('  lieutenant moving:', run('!G.foes[0].hold'));
run('var f=G.foes[0]; f.hp=0;f.dead=true;', 'kill lt'); frames(3, 'lt dead'); expectMission('circuit'); cpsRun('circuit');
walkBot('finale');
expectMission('WIN');
console.log('  ending:', run('storyEnding().slice(0,60)'), '| shards', run('G.story.shards'));
run('G.foes.length', 'foes'); console.log('  foes cleaned:', run('G.foes.length===0'), ' pickups cleaned:', run('G.pickups.length===0'));
// off-road + water + map
run('resetGame(); G.car.x=-400;G.car.z=-700;G.car.vx=0;G.car.vz=45;G.car.a=0;', 'offroad'); frames(30, 'offroad'); console.log('offroad surface', run('G.surface'), 'speed', run('Math.round(Math.hypot(G.car.vx,G.car.vz))'));
run('G.car.x=700;G.car.z=900;G.car.vx=0;G.car.vz=0;', 'into the bay'); frames(20, 'bay'); console.log('after bay splash: at', run('Math.round(G.car.x)+","+Math.round(G.car.z)'), 'surface', run('G.surface'));
run('drawFullMap();drawMiniMap&&drawMiniMap()', 'maps');
run('Ads.flush()', 'ads flush'); console.log('ads:', run('Ads.slots.length'), 'slots; sample', run('Ads.slots[0].slot.id'), 'colliders', run('W.cols.length'));
// city threats
console.log('\n[gun]');
run('resetGame();G.ammo=5;storyClearBeasts();var h=spawnHound(G.car.x+Math.sin(G.car.a)*20,G.car.z+Math.cos(G.car.a)*20);', 'hound ahead'); frames(2, 'h');
run('fireGun()', 'fire'); console.log('  hound dead after shot:', run('BEASTS[0].dead'), 'ammo', run('G.ammo'));
if (!run('BEASTS[0].dead')) errors.push('gun did not kill the hound');
run('G.ammo=0;GUN.cd=0;fireGun()', 'dry'); run('G.money=500;G.ammo=0;buyAmmo()', 'buy'); console.log('  bought ammo ->', run('G.ammo'), 'money', run('G.money'));
console.log('\n[save + dealer]');
run('resetGame()', 'reset for save'); frames(5, 'sv');
run('G.m.cur=6;G.money=31000;G.owned=[0,5];G.selCar=5;G.story.shards=2;G.story.style="loud";G.story.rumour={echo:1};G.car.x=120;G.car.z=-40;G.car.a=1.2;G.flags.garage=true;', 'progress');
const sv = run('JSON.stringify(collectSave())', 'collect'); console.log('  save size', sv.length, 'bytes');
run('resetGame()', 'reset 2'); frames(3, 'sv2'); console.log('  after reset: mission', run('G.m.cur'), 'money', run('G.money'));
run('applySave(' + sv + ')', 'apply'); frames(5, 'applied');
console.log('  loaded: mission', run('G.m.cur+" "+ML()[G.m.cur].id'), 'money', run('G.money'), 'car', run('CAR_MODELS[G.selCar].name'), 'shards', run('G.story.shards'), 'style', run('G.story.style'), 'pos', run('Math.round(G.car.x)+","+Math.round(G.car.z)'));
if (run('G.m.cur') !== 6 || run('G.money') !== 31000 || run('G.selCar') !== 5 || run('G.story.shards') !== 2) errors.push('save round trip failed');
console.log('  WEDGE perf applied: top x' + run('(G.P.top/Core.defaultParams().top).toFixed(2)'));
run('setPlayerCar(0)', 'back to muscle'); console.log('  MUSCLE perf x' + run('(G.P.top/Core.defaultParams().top).toFixed(2)'));
frames(60, 'drive after load');

console.log('\n[city identities & threats]');
for (const [cid, want] of [['port', 'rift'], ['iron', 'storm'], ['sunset', 'wrath'], ['chrome', 'gang']]) {
  run('resetGame(); CT.said={}; var C=OW.CITIES.filter(function(c){return c.id==="' + cid + '";})[0]; G.car.x=C.cx;G.car.z=C.cz;G.car.vx=0;G.car.vz=0;G.car.a=0;G.car.health=100;', 'enter ' + cid);
  frames(60 * 14, 'threat ' + cid, 'G.car.health=100;G.grace=0;');
  console.log('  ' + cid + ': city=' + run('CT.cur&&CT.cur.theme.threat.id') + ' strikes=' + run('CT.strikes.length') + ' gangs=' + run('G.foes.filter(function(f){return f.gang;}).length') + ' fogBoost=' + run('CT.fogCur.toFixed(4)'));
  if (run('CT.cur&&CT.cur.theme.threat.id') !== want) errors.push('threat for ' + cid);
}
console.log('  port extras: hounds', run('BEASTS.length'), 'balloons', run('BALLOONS.length'));
console.log('\n[punk city threats + jester + hounds + dialogue]');
run('resetGame(); G.car.x=0;G.car.z=0;G.car.vx=G.car.vz=0;G.car.a=0;G.grace=0;G.stars=0;', 'punk');
let sawGang = false, sawRace = false;
for (let i = 0; i < 12; i++) { run('G.punkT=0; G.foes.length&&removeFoe(G.foes[0]); G.event&&endStreetRace();', 'punk tick'); frames(3, 'punk'); if (run('G.foes.some(function(f){return f.gang;})')) sawGang = true; if (run('!!G.event')) sawRace = true; }
console.log('  gang drive-by seen:', sawGang, ' street race seen:', sawRace);
run('G.event&&endStreetRace(); resetGame(); var P=owCity("port"); G.car.x=P.cx;G.car.z=P.cz;G.car.vx=G.car.vz=0;G.car.a=0;G.grace=0;', 'prank');
frames(60 * 8, 'prank', 'G.car.health=100;G.grace=0;G.car.vx=G.car.vz=0;'); console.log('  balloons spawned:', run('BALLOONS.length'));
run('var b=BALLOONS[0]; if(b){G.car.x=b.x;G.car.z=b.z;}', 'pop'); frames(3, 'pop'); console.log('  after pop: invert', run('G.prank.invert>0'), 'slow', run('G.prank.slow>0'), 'balloons', run('BALLOONS.length'));
run('NOSTORY=false; storyPlay([{narr:["K","T","text"]},{say:["NOVA","hello"]},{ask:["NOVA","pick",[{label:"a",set:{style:"loud"}},{label:"b"}]]}]);', 'dialogue');
console.log('  dialogue open:', run('SG.open'), 'paused', run('G.paused'), 'steps', run('SG.steps.length'));
run('storyAdvance(); storyAdvance();', 'adv'); console.log('  at choice mode:', run('SG.mode')); run('storyChoose(SG.choices[0], true);', 'choose');
console.log('  style:', run('G.story.style'), 'open', run('SG.open'), 'paused', run('G.paused')); run('NOSTORY=true; novaHint();', 'hint');
run('resetGame()', 'reset');
run('removeRival(); resetGame();', 'cleanup');

console.log('\n[style + powers + institutions]');
run('G.gm="story";mp.active=false;G.paused=false;G.freeze=false;G.over=false;resetGame();G.story.shards=4;NOSTORY=true;G.car.x=0;G.car.z=0;G.grace=0;', 'sp');
run('styleAdd(400);', 'sty'); console.log('  style x', run('STY.mult'), 'pts', run('Math.round(STY.pts)')); const m0 = run('G.money'); run('styleBankNow()', 'bank'); console.log('  banked: +$' + (run('G.money') - m0));
['1','2','3','4'].forEach((k, i) => { run('keys["' + k + '"]=true', 'k'); frames(2, 'pw'); run('keys={}', 'r'); frames(2, 'pw'); });
console.log('  powers cd', run('JSON.stringify(PW.cd.map(Math.ceil))'), 'ram', run('PW.ramT>0'), 'ghost', run('PW.ghostT>0'), 'sight', run('PW.sightT>0'), 'shield', run('PW.shieldT>0'));
run('var h=G.car.health; PW.shieldT=3; applyDamage(30, 10); window.__sh=(G.car.health===h);', 'shield'); console.log('  shield blocks damage:', run('window.__sh'));
const I = run('JSON.stringify(instList().filter(function(q){return q.city==="punk"}).map(function(q){return q.kind}))'); console.log('  punk institutions:', I);
run('G.money=900; var q=instList().filter(function(q){return q.kind==="bank"})[0]; G.car.x=q.x;G.car.z=q.z;G.car.vx=G.car.vz=0; instInteract(q,0).act(); if(G.place!=="bank"||G.bank.stage!==0) throw new Error("robbery did not start"); G.bank.stage=3; G.bank.loot=true; exitPlace(); if(G.place||!instInteract(q,0).text.match(/EMPTY/)) throw new Error("vault should be empty")', 'bank robbery');
run('G.car.x=0;G.car.z=0;resetGame();', 'cleanup2');
// the campaign that actually ships: shard missions before the bank, every mission starts cleanly
run('G.fullCampaign=false; buildCampaign()', 'ship');
console.log('SHIPPED', run('CAMPAIGN.map(function(m){return m.id}).join()'));
run('var L=CAMPAIGN.map(function(m){return m.id}), S=["trGarg","trPine","trRaven","trAegis"]; if(L.length!==14||!S.every(function(s){return L.indexOf(s)>=0&&L.indexOf(s)<L.indexOf("bank")})) throw new Error("shard order "+L)', 'order');
run('for(var i=0;i<CAMPAIGN.length;i++){G.m.cur=i; startMission(); updateMissions(0.02)}', 'shipped start');
run('G.m.cur=8; startMission(); var sv=JSON.parse(JSON.stringify({mid:CAMPAIGN[8].id,cur:0})); applySave(sv); if(G.m.cur!==8) throw new Error("save by name "+G.m.cur)', 'save');

console.log(errors.length ? '\nERRORS:\n' + errors.join('\n') : '\nNO RUNTIME ERRORS');
process.exit(errors.length ? 1 : 0);
