// Title-screen CITY GUIDE (cars are bought in-game at the Tune Shop dealer; modes are just Solo and Multiplayer).
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var ov = $('menu-ov'); if (!ov) return;
  // city guide (same data the game uses for fog, props and threats)
  var g = '';
  if (typeof OW !== 'undefined') {
    g += '<div style="border-color:#00ffd0;color:#00ffd0"><b>PUNK CITY</b><small>THE HUB · NEON CRIME CITY</small><p>Your home turf. Threats: GTA-style heat. Cops chase every crime, rival gangs launch drive-bys and street racers challenge you to a dash for cash.</p></div>';
    OW.CITIES.forEach(function (c) {
      g += '<div style="border-color:' + c.css + ';color:' + c.css + '"><b>' + c.name + '</b><small>' + c.theme.tag + '</small><p style="color:#fff">' + c.theme.vibe + '</p><p class="th">⚠ ' + c.theme.threat.name + ': ' + c.theme.threat.desc + '</p></div>';
    });
  }
  $('city-guide').innerHTML = g;
  function sum() {}
  $('btn-menu').addEventListener('click', function () { ov.style.display = 'flex'; sum(); });
  $('btn-menu-close').addEventListener('click', function () { ov.style.display = 'none'; sum(); });
  ov.addEventListener('click', function () { setTimeout(sum, 0); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov.style.display === 'flex') { ov.style.display = 'none'; sum(); } });
  sum(); setTimeout(sum, 400);
})();
