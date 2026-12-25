/* Flea Market Crates: a market square with stalls and bunting behind the page, painted with shared/scenery.js. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, disc = S.disc, oval = S.oval, path = S.path, lin = S.lin;
  function at() { var a = document.getElementById('title').classList.contains('show') ? 'title' : 'play'; if (document.body.dataset.at !== a) document.body.dataset.at = a; return a; }
  function bunting(c, w, y, sag, n) { var C = ['#ff7b6b', '#ffd257', '#5cc6f2', '#7fd07a', '#b58ae8'], f = function (t) { return y + sag * 4 * t * (1 - t); }; path(c, 'M-10 ' + y + ' Q' + w / 2 + ' ' + (y + sag * 2) + ' ' + (w + 10) + ' ' + y, null, '#fffaf0', 4); for (var i = 0; i < n; i++) { var t = (i + 0.5) / n, x = t * w, v = f(t); path(c, 'M' + (x - 12) + ' ' + v + ' h24 l-12 25Z', C[i % 5]); } }
  function house(c, x, y, w, h, col, r) { c.fillStyle = col; c.fillRect(x, y - h, w, h + 4); path(c, 'M' + (x - 8) + ' ' + (y - h + 2) + ' L' + (x + w / 2) + ' ' + (y - h - w * 0.42) + ' L' + (x + w + 8) + ' ' + (y - h + 2) + 'Z', r); for (var j = 0; j < h / 46 - 0.6; j++) for (var i = 0; i < 2; i++) { box(c, x + w * (0.18 + i * 0.4), y - h + 14 + j * 44, w * 0.24, 26, 5, '#fffaf0'); box(c, x + w * (0.18 + i * 0.4) + 3, y - h + 17 + j * 44, w * 0.24 - 6, 20, 3, '#a9e0f2'); } }
  function stall(c, x, y, k, a, b) { S.at(c, x, y, k, function () {
    oval(c, 0, 4, 88, 10, 'rgba(70,40,60,.2)'); c.fillStyle = '#a8602c'; c.fillRect(-72, -112, 8, 114); c.fillRect(64, -112, 8, 114); box(c, -80, -48, 160, 50, 7, '#d98b4a'); c.fillStyle = 'rgba(110,50,20,.22)'; c.fillRect(-80, -26, 160, 4); box(c, -86, -56, 172, 13, 6, '#f2b06a');
    for (var i = 0; i < 6; i++) { path(c, 'M' + (-90 + i * 30) + ' -100 L' + (-72 + i * 24) + ' -140 h24 L' + (-60 + i * 30) + ' -100 a15 13 0 0 1 -30 0Z', i % 2 ? '#fffaf0' : a); }
    disc(c, -54, -66, 11, '#ff7b6b'); disc(c, -36, -64, 9, '#7fd07a'); box(c, -16, -86, 22, 30, 4, b); box(c, 14, -76, 26, 20, 4, '#b58ae8'); path(c, 'M52 -57 V-80 M44 -80 h18', null, '#7a4a2a', 5); disc(c, 53, -84, 9, '#ffe07a');
  }); }
  function still(c, w, h, s) {
    var y = s === 'title' ? h * 0.44 : h * 0.2, r = S.rand(12), i, x, wide = w > 700; c.fillStyle = lin(c, 0, y, ['#5fc3f2', '#c4ecf6', '#fff1cd']); c.fillRect(0, 0, w, y + 4); S.glow(c, w * 0.9, h * 0.06, 130, '255,240,180', 0.9); disc(c, w * 0.9, h * 0.06, 26, '#ffe07a'); S.cloud(c, w * 0.1, h * 0.05, 0.7);
    var C = ['#ff9d7a', '#ffd778', '#8fd6c4', '#c3a9ee', '#f7a8bd', '#8fc3f0'], R = ['#c94a3c', '#a8602c', '#5b6393']; for (x = -12, i = 0; x < w; i++) { var bw = r(66, 100); house(c, x, y, bw, r(70, 130), C[i % 6], R[i % 3]); x += bw + 2; }
    c.fillStyle = lin(c, y, h, ['#f3d6a4', '#e2b377']); c.fillRect(0, y, w, h - y); for (i = 0; i < w * (h - y) / 5200; i++) { var a = r(0, 1); oval(c, r(0, w), y + 16 + a * (h - y), 14 + a * 14, 5 + a * 5, 'rgba(160,100,50,.13)'); }
    bunting(c, w, h * 0.02, 22, Math.round(w / 34)); if (wide) bunting(c, w, y - 110, 30, Math.round(w / 40));
    if (wide) { stall(c, w * 0.12, h * 0.62, 1.35, '#ff7b6b', '#5cc6f2'); stall(c, w * 0.88, h * 0.62, 1.35, '#5cc6f2', '#ffd257'); stall(c, w * 0.17, h * 0.95, 1.7, '#7fd07a', '#ff7b6b'); stall(c, w * 0.83, h * 0.95, 1.7, '#b58ae8', '#7fd07a'); [[0.27, '👵'], [0.72, '🧔'], [0.3, '🧒'], [0.695, '👩‍🍳']].forEach(function (q, k) { Toons.person(c, q[1], w * q[0], h * (k < 2 ? 0.66 : 0.97), k < 2 ? 130 : 160); }); }
    else if (s === 'title') { stall(c, w * 0.06, y + 26, 0.62, '#ff7b6b', '#5cc6f2'); stall(c, w * 0.94, y + 26, 0.62, '#5cc6f2', '#ffd257'); }
  }
  S.mount({ still: still, scene: at });
})();
