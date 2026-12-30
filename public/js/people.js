// every block person (street, mission, shop, indoors) is replaced by your rigged characters when near
(function () {
  var started = false, pool = [], people = [], q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), v = new THREE.Vector3();
  ['buildFemale', 'buildMale'].forEach(function (name) {
    var make = window[name]; if (!make) return;
    window[name] = function () { var g = make.apply(this, arguments); g.userData.female = name === 'buildFemale'; people.push(g); return g; };
  });
  function turn(b, rot) { b.bone.quaternion.copy(b.parent).invert().multiply(rot).multiply(b.parent).multiply(b.rest); }
  function load() {
    var tex = new THREE.TextureLoader().load('assets/people/Texture.png');
    [['Boy_6', false], ['Girl_12', true], ['Boy_12', false], ['Girl_6', true]].forEach(function (kind) {
      var fl = new THREE.FileLoader(); fl.setResponseType('arraybuffer');
      fl.load('assets/people/' + kind[0] + '.fbx', function (buf) {
        for (var n = 0; n < 7; n++) {
          var o = new THREE.FBXLoader().parse(buf, 'assets/people/'), bones = {}, g = new THREE.Group();
          o.traverse(function (c) { if (c.isBone) bones[c.name] = c; if (c.isMesh) { c.material = new THREE.MeshLambertMaterial({ map: tex, skinning: true, emissive: 0x333333, emissiveMap: tex }); c.frustumCulled = false; } });
          o.updateMatrixWorld(true);
          var box = new THREE.Box3().setFromObject(o); o.scale.multiplyScalar(2.5 / ((box.max.y - box.min.y) || 1)); o.updateMatrixWorld(true);
          var rec = {};
          ['UpperArmL', 'UpperArmR', 'UpperLegL', 'UpperLegR', 'LowerLegL', 'LowerLegR'].forEach(function (k) {
            var b = bones[k]; if (!b) return; var r = { bone: b, rest: b.quaternion.clone(), parent: new THREE.Quaternion() }; b.parent.getWorldQuaternion(r.parent); rec[k] = r;
            if (/Arm/.test(k) && b.children[0]) {
              var d = b.children[0].getWorldPosition(new THREE.Vector3()).sub(b.getWorldPosition(new THREE.Vector3())).normalize();
              turn(r, new THREE.Quaternion().setFromUnitVectors(d, new THREE.Vector3(d.x * 0.15, -1, 0).normalize())); r.rest.copy(b.quaternion);
            }
          });
          g.add(o); g.visible = false; pool.push({ g: g, b: rec, female: kind[1], who: null, phase: n, px: 0, pz: 0 });
        }
      });
    });
  }
  function top(o) { while (o.parent) o = o.parent; return o; }
  function shown(o) { for (; o; o = o.parent) if (o.visible === false) return false; return true; }
  function dress(who, on) { who.userData.skinned = on; who.children.forEach(function (c) { if (!c.isSprite) c.visible = !on; }); }
  function tick(dt) {
    if (!started && THREE.FBXLoader && THREE.FileLoader && new THREE.FBXLoader().load) { started = true; load(); }
    if (!pool.length || !W.camera) return;
    var cam = W.camera.position;
    var near = people.filter(function (p) {
      if (!p.parent || top(p) !== W.scene || !shown(p)) return false;
      p.getWorldPosition(v); p.userData.d = v.distanceTo(cam); return p.userData.d < 110;
    }).sort(function (a, b) { return a.userData.d - b.userData.d; }).slice(0, pool.length);
    pool.forEach(function (h) { if (h.who && near.indexOf(h.who) < 0) { dress(h.who, false); h.who = null; h.g.visible = false; } });
    near.forEach(function (p) {
      var h = pool.filter(function (x) { return x.who === p; })[0];
      if (!h) { h = pool.filter(function (x) { return !x.who && x.female === p.userData.female; })[0] || pool.filter(function (x) { return !x.who; })[0]; if (!h) return; h.who = p; dress(p, true); }
      if (h.g.parent !== W.scene) W.scene.add(h.g);
      p.getWorldPosition(h.g.position); p.getWorldQuaternion(h.g.quaternion); h.g.visible = true;
      var moved = Math.hypot(h.g.position.x - h.px, h.g.position.z - h.pz); h.px = h.g.position.x; h.pz = h.g.position.z;
      if (moved > 0.001 && moved < 3) h.phase += moved * 2.4;
      var s = moved > 0.001 ? Math.sin(h.phase) * 0.55 : 0;
      [['UpperLegL', s], ['UpperLegR', -s], ['LowerLegL', Math.max(0, -s)], ['LowerLegR', Math.max(0, s)], ['UpperArmL', -s * 0.7], ['UpperArmR', s * 0.7]].forEach(function (a) { if (h.b[a[0]]) turn(h.b[a[0]], q.setFromAxisAngle(X, a[1])); });
    });
  }
  var w = updateWalk; updateWalk = function (dt) { w(dt); if (!G.place) tick(dt); };
  var f = updateFoot; updateFoot = function (dt) { f(dt); if (G.place) tick(dt); };
})();
