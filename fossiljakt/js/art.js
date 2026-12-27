/* Fossil Hunt: the title picture, a dinosaur skeleton in the ground under a sunny canyon, painted once with shared/scenery.js. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, disc = S.disc, oval = S.oval, path = S.path, lin = S.lin, W = 1400, H = 600, Y = 330;
  function mesa(c, x, w, h, a, b) { path(c, 'M' + (x - w) + ' ' + Y + ' L' + (x - w * 0.72) + ' ' + (Y - h) + ' Q' + (x - w * 0.68) + ' ' + (Y - h - 12) + ' ' + (x - w * 0.55) + ' ' + (Y - h - 12) + ' H' + (x + w * 0.55) + ' Q' + (x + w * 0.68) + ' ' + (Y - h - 12) + ' ' + (x + w * 0.72) + ' ' + (Y - h) + ' L' + (x + w) + ' ' + Y + 'Z', a); c.save(); c.globalAlpha = 0.5; for (var i = 1; i < 4; i++) path(c, 'M' + (x - w * (0.74 + i * 0.05)) + ' ' + (Y - h + i * h * 0.24) + ' H' + (x + w * (0.74 + i * 0.05)), null, b, 7); c.restore(); }
  function bone(c, d, w) { path(c, d, null, '#b98a5c', w + 5); path(c, d, null, '#fff6e0', w); }
  function skeleton(c, x, y, k) { S.at(c, x, y, k, function () {
    bone(c, 'M-250 34 Q-180 60 -110 14 Q-40 -34 40 -18 Q96 -8 128 -58 Q146 -84 176 -84', 13); for (var i = 0; i < 9; i++) { var t = i / 8, bx = -84 + t * 130; bone(c, 'M' + bx + ' ' + (-8 - Math.sin(t * 3) * 18) + ' q' + -10 + ' ' + (36 + Math.sin(t * 3.1) * 28) + ' ' + 12 + ' ' + (52 + Math.sin(t * 3.1) * 34), 7); }
    bone(c, 'M-84 6 L-104 58 L-76 100 L-104 108', 12); bone(c, 'M52 -4 L66 48 L48 88 L72 96', 11); bone(c, 'M-60 4 L-52 62 L-28 98 L-52 108', 12); for (i = 0; i < 7; i++) disc(c, -236 + i * 22, 38 + Math.sin(i * 0.6 + 0.4) * 9 - i * 1.5, 7, '#fff6e0');
    path(c, 'M160 -112 Q190 -136 226 -118 L274 -98 Q288 -90 280 -78 L232 -74 L272 -62 Q276 -50 262 -48 L196 -50 Q156 -58 156 -88Z', '#fff6e0', '#b98a5c', 5); disc(c, 198, -92, 13, '#7a4a34'); disc(c, 258, -92, 4, '#7a4a34'); for (i = 0; i < 5; i++) path(c, 'M' + (224 + i * 11) + ' -75 l5 11 l5 -11Z', '#fff');
  }); }
  function paint(c) {
    var r = S.rand(9), i; c.fillStyle = lin(c, 0, Y, ['#4fb5ee', '#bfeaf5', '#ffedc2']); c.fillRect(0, 0, W, Y); S.glow(c, 1120, 84, 190, '255,240,170', 0.95); disc(c, 1120, 84, 40, '#ffe07a'); S.cloud(c, 330, 90, 1); S.cloud(c, 930, 60, 0.7); S.cloud(c, 1260, 180, 0.9); S.cloud(c, 90, 170, 0.8);
    mesa(c, 180, 210, 130, '#f2a878', '#e08a5c'); mesa(c, 1250, 230, 150, '#f2a878', '#e08a5c'); mesa(c, 420, 120, 84, '#e88f60', '#cf744a'); mesa(c, 1000, 130, 90, '#e88f60', '#cf744a');
    // the ground, cut open in layers
    [['#f2c67c', 0], ['#e3a35c', 66], ['#cf8248', 138], ['#b5683e', 214]].forEach(function (q, k) { var d = 'M0 ' + (Y + q[1]); for (var x = 0; x < W; x += 100) d += ' q50 ' + (k % 2 ? 16 : -14) + ' 100 0'; path(c, d + ' V' + H + ' H0Z', q[0]); });
    for (i = 0; i < 90; i++) { var x = r(0, W), y = r(Y + 24, H), k = r(4, 12); oval(c, x, y, k, k * 0.6, i % 2 ? 'rgba(110,50,40,.22)' : 'rgba(255,235,190,.35)'); }
    [[300, 560], [1130, 548], [560, 575]].forEach(function (q) { disc(c, q[0], q[1], 20, '#fff0d0'); path(c, 'M' + q[0] + ' ' + q[1] + ' m0 -3 a5 5 0 1 1 -6 5 a11 11 0 1 1 15 8', null, '#b98a5c', 4); });
    skeleton(c, 690, 456, 1.02); [120, 262, 1150, 1330].forEach(function (x, k) { S.at(c, x, Y + 10, 0.8 + (k % 2) * 0.3, function () { box(c, -9, -74, 18, 78, 9, '#4faf6a'); path(c, 'M-9 -34 H-24 V-54 M9 -24 H25 V-46', null, '#4faf6a', 12); disc(c, 0, -76, 5, '#ff8fb1'); }); });
    Toons.person(c, '🤠', 372, Y + 18, 150); path(c, 'M398 ' + (Y - 28) + ' L446 ' + (Y + 12), null, '#5b6393', 6); oval(c, 452, Y + 16, 24, 7, '#ff7b6b'); Toons.person(c, '🧒', 1016, Y + 18, 140, { arms: 'up' });
  }
  var cv = document.createElement('canvas'), title = document.getElementById('title'); cv.width = W * 2; cv.height = H * 2; cv.className = 'titlePic'; var c = cv.getContext('2d'); c.scale(2, 2); paint(c); title.insertBefore(cv, title.firstChild);
})();
