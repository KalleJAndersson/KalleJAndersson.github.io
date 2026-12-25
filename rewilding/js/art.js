/* Rewild: the picture title and the living valley behind the reserves, painted with shared/scenery.js and animals from shared/toons.js. */
(function () {
  'use strict';
  var S = Scenery, disc = S.disc, oval = S.oval, path = S.path, lin = S.lin;
  function at() { var a = document.getElementById('splash').classList.contains('hidden') ? 'play' : 'title'; if (document.body.dataset.at !== a) document.body.dataset.at = a; return a; }
  function animal(c, e, x, y, s) { oval(c, x, y + s * 0.46, s * 0.42, s * 0.08, 'rgba(30,80,40,.25)'); if (Toons.has(e)) Toons.draw(c, e, x, y, s); else { c.fillStyle = '#000'; c.font = s + 'px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e, x, y); } }
  function reeds(c, x, y, k) { S.at(c, x, y, k, function () { for (var i = 0; i < 5; i++) { path(c, 'M' + (i * 9 - 18) + ' 0 q' + (i - 2) * 3 + ' -34 ' + (i - 2) * 6 + ' ' + (-50 - (i % 2) * 14), null, '#4c9a4a', 5); S.box(c, i * 9 - 22 + (i - 2) * 6, -66 - (i % 2) * 14, 8, 22, 4, '#9a5f34'); } }); }
  function still(c, w, h, s) {
    var t = s === 'title', y = t ? h * 0.42 : h * 0.24, r = S.rand(8), i, wide = w > 700; c.fillStyle = lin(c, 0, y, ['#58bdf0', '#c2ecf4', '#fff0c8']); c.fillRect(0, 0, w, y + 6); S.glow(c, w * 0.84, h * 0.09, 150, '255,240,180', 0.95); disc(c, w * 0.84, h * 0.09, 30, '#ffe07a'); S.cloud(c, w * 0.16, h * 0.08, 0.7); S.cloud(c, w * 0.62, h * 0.05, 0.5);
    S.hills(c, w, h, y - 60, 44, 260, '#a5cfe0', 3); S.hills(c, w, h, y - 26, 26, 220, '#a9dd8a', 6); for (i = 0; i < w / 44; i++) (i % 3 ? S.pine : S.tree)(c, i * 46 + r(-12, 12), y + r(-10, 4), r(0.5, 0.8)); S.hills(c, w, h, y + 4, 14, 190, '#86cd62', 9);
    // the river from the hills to the front
    var b = wide ? 0.32 : 0.42; path(c, 'M' + w * 0.5 + ' ' + (y + 6) + ' Q' + w * 0.78 + ' ' + (y + (h - y) * 0.2) + ' ' + w * 0.5 + ' ' + (y + (h - y) * 0.45) + ' T' + w * (0.5 - b) + ' ' + h + ' H' + w * (0.5 + b) + ' Q' + w * 0.92 + ' ' + (y + (h - y) * 0.5) + ' ' + w * 0.62 + ' ' + (y + (h - y) * 0.42) + ' Q' + w * 0.9 + ' ' + (y + (h - y) * 0.18) + ' ' + w * 0.55 + ' ' + (y + 6) + 'Z', lin(c, y, h, ['#8fdcf0', '#46b4e6']));
    for (i = 0; i < 16; i++) { var wy = r(y + (h - y) * 0.55, h - 14), wx = w * (0.5 + r(-0.12, 0.2)); path(c, 'M' + wx + ' ' + wy + ' q9 -6 18 0 t18 0', null, 'rgba(255,255,255,.6)', 3.4); }
    for (i = 0; i < w / 18; i++) { var fx = r(0, 1); if (fx > 0.24 && fx < 0.88) fx = fx < 0.5 ? r(0, 0.2) : r(0.9, 1); S.flower(c, fx * w, r(y + 40, h - 12), r(0.7, 1.3), ['#ff8fb1', '#ffd257', '#fff', '#b58ae8'][i % 4]); }
    reeds(c, w * (wide ? 0.25 : 0.12), h * 0.99, wide ? 1.3 : 0.9); reeds(c, w * (wide ? 0.85 : 0.95), h * 0.86, 1);
    if (t) (wide ? [['🦌', 0.17, 0.6, 150], ['🐺', 0.86, 0.56, 130], ['🦉', 0.3, 0.52, 90], ['🐝', 0.4, 0.55, 60], ['🐟', 0.52, 0.78, 84], ['🦫', 0.72, 0.68, 110]] : [['🦌', 0.22, 0.56, 112], ['🐺', 0.84, 0.56, 92], ['🐝', 0.5, 0.47, 46], ['🦫', 0.2, 0.75, 88], ['🐟', 0.62, 0.73, 62]]).forEach(function (q) { animal(c, q[0], w * q[1], h * q[2], q[3]); });
  }
  S.mount({ still: still, scene: at });
})();
