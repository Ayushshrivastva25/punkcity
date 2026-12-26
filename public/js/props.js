// models: garage and petrol pump on the service plots; truck, containers and gems in the heist quests
(function () {
  // load a GLB, scale it so its height (or widest side) is `size`, centre it and stand it on the ground
  window.loadProp = function (name, size, byHeight, done) {
    if (!THREE.GLTFLoader || !new THREE.GLTFLoader().load) return;
    new THREE.GLTFLoader().load('assets/' + name + '.glb', function (g) {
      var m = g.scene, box = new THREE.Box3().setFromObject(m), s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      var k = size / (byHeight ? s.y : Math.max(s.x, s.z)), inner = new THREE.Group(), out = new THREE.Group();
      m.position.set(m.position.x - c.x, m.position.y - box.min.y, m.position.z - c.z); inner.add(m); inner.scale.setScalar(k); out.add(inner);
      out.userData.longX = s.x > s.z; done(out);
    });
  };
  var truck, box, gems = [], asked = false, placed = {};
  function tick() {
    requestAnimationFrame(tick);
    if (typeof HZ === 'undefined' || !HZ.view || !W.root) return;
    if (!asked) {
      asked = true;
      loadProp('truck', Core.CAR_HL * 3.8, false, function (o) { if (o.userData.longX) o.children[0].rotation.y = Math.PI / 2; truck = o; });
      loadProp('containers', 9, false, function (o) { box = o; W.root.add(o); });
      ['mine_cart_gem', 'diamond_holder_with_gems'].forEach(function (n, i) { loadProp(n, 2.2, true, function (o) { gems[i] = o; }); });
    }
    var v = HZ.view, merchant = HZ.role === 'merchant', car = G.carMesh;
    if (merchant && truck && car && !car.userData.truck) { car.userData.truck = true; car.children.forEach(function (c) { c.visible = false; }); car.add(truck.clone()); }
    if (box) { var j = merchant && v.job, at = j && (j.stage === 0 ? j.from : j.to); box.visible = !!at; if (at) box.position.set(at.x + 9, 0, at.z); }
    var seen = {};
    if (HZ.role === 'queen' && v.gems && gems[0] && gems[1]) v.gems.forEach(function (g, i) {
      var id = g[0]; seen[id] = true;
      if (!placed[id]) { placed[id] = gems[i % 2].clone(); placed[id].position.set(g[1], 0, g[2]); W.root.add(placed[id]); }
      placed[id].rotation.y += 0.02;
    });
    Object.keys(placed).forEach(function (id) { if (!seen[id]) { W.root.remove(placed[id]); delete placed[id]; } });
  }
  if (window.requestAnimationFrame) window.addEventListener('load', tick);
})();
