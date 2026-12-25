/* Ferry Tales: the painted river behind the page, and the title. The passengers are in shared/animals.js. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, oval = S.oval, path = S.path, lin = S.lin;
  // which picture is behind the page: the title, the pages or a puzzle (the CSS uses body[data-at])
  function at() {
    var a = !document.getElementById('splash').classList.contains('hidden') ? 'title' : !document.getElementById('play').classList.contains('hidden') ? 'play' : 'home';
    if (document.body.dataset.at !== a) document.body.dataset.at = a;
    return a;
  }
  function water(w, h) { return Math.min(h * 0.46, 420); }   // where the far bank meets the river
  function still(c, w, h, s) {
    var y = s === 'title' ? water(w, h) : h * 0.3, r = S.rand(4), i, x;
    c.fillStyle = lin(c, 0, y, ['#58b8ea', '#bfe9fa', '#fff3cf']); c.fillRect(0, 0, w, h);
    if (s === 'title') {   // nothing white behind the headings on the other pages
    S.glow(c, w * 0.84, h * 0.08, 150, '255,240,170', 0.9); S.disc(c, w * 0.84, h * 0.08, 32, '#ffe27a');
    [[0.14, 0.07, 0.8], [0.52, 0.04, 0.55], [0.62, 0.3, 0.6], [0.2, 0.33, 0.7]].forEach(function (a) { S.cloud(c, w * a[0], h * a[1], a[2], '#fff', '#d3e9f5'); });
    }
    S.hills(c, w, h, y - 60, 60, 220, '#a9dc9c', 5); S.hills(c, w, h, y - 28, 32, 170, '#86cc6b', 9);
    for (i = 0; i < w / 60; i++) S.pine(c, i * 60 + r(0, 40), y - 24 + r(-8, 8), r(0.5, 0.8));
    // the mill and the village on the far bank
    x = w * 0.2; box(c, x - 26, y - 74, 52, 66, 4, '#fff1d6'); path(c, 'M' + (x - 36) + ' ' + (y - 72) + ' L' + x + ' ' + (y - 110) + ' L' + (x + 36) + ' ' + (y - 72) + 'Z', '#e0605a'); box(c, x - 8, y - 36, 16, 28, 4, '#a3683a'); box(c, x - 20, y - 62, 12, 13, 2, '#8fd3f2'); box(c, x + 8, y - 62, 12, 13, 2, '#8fd3f2');
    x = w * 0.78; box(c, x - 22, y - 58, 44, 50, 4, '#ffe3e0'); path(c, 'M' + (x - 31) + ' ' + (y - 56) + ' L' + x + ' ' + (y - 88) + ' L' + (x + 31) + ' ' + (y - 56) + 'Z', '#5b8fc9'); box(c, x - 6, y - 32, 13, 24, 4, '#a3683a');
    S.tree(c, w * 0.95, y - 4, 1); S.tree(c, w * 0.04, y - 2, 0.9);
    c.fillStyle = '#6abb55'; c.fillRect(0, y - 12, w, 16); c.fillStyle = '#c99a62'; c.fillRect(0, y + 1, w, 7);
    c.fillStyle = lin(c, y + 6, h, ['#7fd3ee', '#3fa6d6', '#2378ae']); c.fillRect(0, y + 6, w, h);
    for (i = 0; i < 26; i++) { var k = r(0, 1), wx = r(0, w), wy = y + 24 + k * k * (h - y - 30); path(c, 'M' + wx + ' ' + wy + ' q' + (10 + k * 10) + ' -7 ' + (20 + k * 20) + ' 0 t' + (20 + k * 20) + ' 0', null, 'rgba(255,255,255,' + (0.2 + k * 0.25) + ')', 2.5 + k * 1.5); }
    if (s === 'title') { box(c, w * 0.5 - 34, y - 16, 68, 40, 4, '#b98250'); for (i = 0; i < 4; i++) box(c, w * 0.5 - 34 + i * 17.4, y - 16, 15, 40, 2, '#d29b64'); }
    for (i = 0; i < 9; i++) { x = i % 2 ? w - r(0, 70) : r(0, 70); path(c, 'M' + x + ' ' + (h + 4) + ' q-4 -50 ' + r(-12, 12) + ' -' + r(80, 130), null, '#4f9a4a', 6); }
  }
  var crew = [['🐺', -118, 1], ['🧑‍🌾', -44, 1.18], ['🐐', 40, 1.05], ['🥬', 112, 0.86]];
  function live(c, w, h, t, s) {
    if (s !== 'title') return;
    var y0 = water(w, h), k = Math.min(1.25, w / 350), x = w / 2 + Math.sin(t * 0.5) * 8, y = y0 + (h - y0) * 0.44 + Math.sin(t * 1.4) * 5;
    c.save(); c.translate(x, y); c.scale(k, k); c.rotate(Math.sin(t * 1.1) * 0.018);
    oval(c, 0, 66, 176, 17, 'rgba(15,60,100,.3)');
    path(c, 'M150 -10 L196 78', null, '#8a5a34', 9); oval(c, 199, 86, 11, 22, '#e0b47c', -0.45);
    path(c, 'M-160 -4 Q-150 -22 -128 -20 L128 -20 Q150 -22 160 -4Z', '#7a4a28');
    crew.forEach(function (a, i) { var z = 92 * a[2], b = Math.sin(t * 2.2 + i * 1.3) * 2.5; c.drawImage(Animals.img(a[0]), a[1] - z / 2, -z * 1.04 + 4 + b, z, z * 1.1); });
    path(c, 'M-168 -14 Q0 12 168 -14 Q160 62 104 68 L-104 68 Q-160 62 -168 -14Z', '#b9763f', '#6d4322', 5);
    path(c, 'M-160 12 Q0 38 160 12 M-148 38 Q0 58 148 38', null, '#96592c', 4); path(c, 'M-162 -9 Q0 17 162 -9', null, '#e6ad6c', 7);
    c.restore();
    path(c, 'M' + (x - 190 * k) + ' ' + (y + 70 * k) + ' q22 -9 44 0 t44 0 t44 0 t44 0 t44 0 t44 0 t44 0 t44 0', null, 'rgba(255,255,255,.7)', 4);
  }
  Scenery.mount({ still: still, live: live, scene: at });
})();
