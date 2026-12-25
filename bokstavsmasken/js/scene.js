/* Bokstavsmasken: trädgården bakom startsidan, målad med shared/scenery.js. */
(function () {
  'use strict';
  var S = Scenery, disc = S.disc, oval = S.oval, path = S.path, lin = S.lin;
  function still(c, w, h) {
    var y = h * 0.4, r = S.rand(4), i, wide = w > 700; c.fillStyle = lin(c, 0, y, ['#5fc3f2', '#c8eff8', '#fff3cf']); c.fillRect(0, 0, w, y + 4); S.glow(c, w * 0.1, h * 0.07, 130, '255,240,170', 0.95); disc(c, w * 0.1, h * 0.07, 30, '#ffe07a'); S.cloud(c, w * 0.7, h * 0.05, 0.7); S.cloud(c, w * 0.3, h * 0.2, 0.6); S.cloud(c, w * 0.92, h * 0.24, 0.8);
    S.hills(c, w, h, y - 40, 40, 240, '#b2e58c', 3); for (i = 0; i < w / 100; i++) S.tree(c, i * 104 + r(-20, 20), y - 6, r(0.6, 0.95)); S.hills(c, w, h, y, 18, 200, '#8fd65f', 7); S.hills(c, w, h, h * 0.66, 26, 260, '#7ecb52', 2);
    for (i = 0; i < w * h / 9000; i++) S.flower(c, r(0, w), r(y + 40, h), r(0.7, 1.4), ['#ff8fb1', '#ffd257', '#fff', '#b58ae8', '#ff9d5a'][i % 5]);
    // stora blad och äpplen längs kanterna på en bred skärm
    if (wide) [[0.06, 0.94, 1], [0.94, 0.94, -1]].forEach(function (q) { S.at(c, w * q[0], h * q[1], 1.6, function () { path(c, 'M0 0 Q' + q[2] * 18 + ' -90 ' + q[2] * 6 + ' -170', null, '#4c9a4a', 10); [[-50, 1], [-90, -1], [-130, 1]].forEach(function (b) { path(c, 'M' + q[2] * 10 + ' ' + b[0] + ' q' + b[1] * 40 + ' -44 ' + b[1] * 86 + ' -10 q' + b[1] * -40 + ' 34 ' + b[1] * -86 + ' 10Z', '#5fb860'); }); disc(c, q[2] * 6, -182, 26, '#ff6b58'); oval(c, q[2] * 6 - 9, -192, 7, 5, 'rgba(255,255,255,.6)'); path(c, 'M' + q[2] * 6 + ' -206 q4 -12 14 -14', null, '#7a4a2a', 5); }); });
  }
  S.mount({ still: still });
})();
