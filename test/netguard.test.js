const G = require('../netguard.js'), Core = require('../public/js/core.js');
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('  FAIL: ' + m); } else console.log('  ok:   ' + m); };

console.log('1) names / codes');
ok(G.sanitizeName('<svg/onload=x>') === 'SVGONLOADX', 'markup characters stripped: ' + G.sanitizeName('<svg/onload=x>'));
ok(G.sanitizeName(undefined) === 'PLAYER' && G.sanitizeName('  ') === 'PLAYER', 'empty -> PLAYER');
ok(G.sanitizeName('averyveryverylongname').length === 12, 'max 12 chars');
ok(G.sanitizeName('Ivan_77') === 'IVAN_77', 'letters/digits/_ kept');
ok(G.sanitizeCode('__proto__') === 'PROTO' && G.sanitizeCode({}) === 'OBJEC', 'room code reduced to A-Z0-9');

console.log('2) movement payload');
const m = G.cleanMove({ x: 1e308, z: NaN, angle: 'a', vx: Infinity, hidden: 1 });
ok(m.x === G.WORLD_LIMIT && m.z === 0 && m.angle === 0 && m.vx === 0 && m.hidden === true, 'clamped / zeroed: ' + JSON.stringify(m));
ok(G.cleanMove(null).x === 0, 'null payload survives');

console.log('3) rate limiter');
const allow = G.makeLimiter(); let pass = 0;
for (let i = 0; i < 100; i++) if (allow('s:ev', 10, 20, 1000)) pass++;
ok(pass === 20, 'burst of 100 in one instant -> only 20 pass (' + pass + ')');
ok(allow('s:ev', 10, 20, 1500), 'tokens refill over time');

console.log('4) core helpers');
ok(Core.escapeHtml('<b a="1">&\'') === '&lt;b a=&quot;1&quot;&gt;&amp;&#39;', 'escapeHtml');
const s60 = Core.substeps(1 / 60), s30 = Core.substeps(1 / 30), s20 = Core.substeps(0.05), s144 = Core.substeps(1 / 144);
ok(s60.n === 1 && s144.n === 1 && s30.n === 2 && s20.n === 3, `substeps 60fps:${s60.n} 144:${s144.n} 30:${s30.n} 20:${s20.n}`);
ok(Math.abs(s20.h * s20.n - 0.05) < 1e-12 && s20.h <= 0.02 + 1e-9, 'sub-steps sum to dt and never exceed 20 ms');
console.log(fails ? '\n' + fails + ' FAILED' : '\nALL OK'); process.exit(fails ? 1 : 0);
