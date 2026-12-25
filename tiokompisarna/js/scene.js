/* Tiokompisarna: kvällshimlen med byn bakom startsidan, målad med shared/scenery.js. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, disc = S.disc, path = S.path, lin = S.lin;
  function house(c, x, y, k, wall, roof) { S.at(c, x, y, k, function () { box(c, -40, -52, 80, 56, 6, wall); path(c, 'M-54 -46 L-6 -88 Q0 -92 6 -88 L54 -46Z', roof); [-20, 14].forEach(function (q) { S.glow(c, q + 4, -28, 26, '255,225,130', 0.6); box(c, q - 5, -38, 18, 18, 4, '#ffe07a'); }); }); }
  function still(c, w, h) {
    var y = h * 0.62, r = S.rand(9), i, wide = w > 700; c.fillStyle = lin(c, 0, y, ['#4f5bc4', '#8f72dc', '#f09ac0', '#ffc890']); c.fillRect(0, 0, w, h); for (i = 0; i < w * h / 7000; i++) disc(c, r(0, w), r(0, h * 0.36), r(1, 2.4), 'rgba(255,250,220,.85)'); S.glow(c, w * 0.9, h * 0.08, 100, '255,245,200', 0.6); path(c, 'M' + (w * 0.9 - 2) + ' ' + (h * 0.08 - 26) + ' a26 26 0 1 0 26 32 a21 21 0 0 1 -26 -32Z', '#fff3c4'); S.cloud(c, w * 0.12, h * 0.16, 0.6); S.cloud(c, w * 0.86, h * 0.3, 0.7);
    S.hills(c, w, h, y - 50, 40, 260, '#a77fc4', 3); S.hills(c, w, h, y, 26, 230, '#6fae8c', 6); if (wide) [[0.04, 0, '#fff0d8', '#d8604a'], [0.11, 30, '#ffd9b8', '#5b6fc0'], [0.9, 24, '#ffe9a8', '#b0508a'], [0.97, 0, '#dcefd0', '#d8604a']].forEach(function (q) { house(c, w * q[0], y + 30 + q[1], 1.5, q[2], q[3]); });
    S.hills(c, w, h, h * 0.8, 24, 240, '#569a74', 2); for (i = 0; i < w / 26; i++) S.flower(c, r(0, w), r(h * 0.86, h), r(0.7, 1.3), ['#ff8fb1', '#ffd257', '#fff'][i % 3]); for (i = 0; i < w / 40; i++) { var fx = r(0, w), fy = r(y, h); S.glow(c, fx, fy, 14, '255,240,140', 0.8); disc(c, fx, fy, 2.4, '#fff6b0'); }
  }
  S.mount({ still: still });
})();
