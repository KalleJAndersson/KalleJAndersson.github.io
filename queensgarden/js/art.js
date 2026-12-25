/* The Queen's Garden: the palace park behind the page, with fountains playing on the title. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, oval = S.oval, disc = S.disc, path = S.path, lin = S.lin;
  function at() { var a = document.body.classList.contains('on-title') ? 'title' : 'garden'; if (document.body.dataset.at !== a) document.body.dataset.at = a; return a; }
  function palace(c, x, y, k) {
    S.at(c, x, y, k, function () {
      var i, j; function wing(l, w, h) { box(c, l, -h, w, h, 2, '#fff6e4'); for (j = 0; j < Math.floor(h / 40); j++) for (i = 0; i < Math.floor(w / 30); i++) { box(c, l + 9 + i * 30, -h + 14 + j * 40, 14, 22, 6, '#78b7e6'); c.fillStyle = '#fff'; c.fillRect(l + 15 + i * 30, -h + 14 + j * 40, 2, 22); } }
      wing(-210, 420, 92); path(c, 'M-218 -90 L-200 -124 H200 L218 -90Z', '#7f8fd0'); wing(-62, 124, 116); path(c, 'M-74 -114 L0 -156 L74 -114Z', '#fff6e4', '#e9cfa0', 5); disc(c, 0, -131, 9, '#ffd257');
      [-210, 154].forEach(function (l) { wing(l, 56, 128); path(c, 'M' + (l - 7) + ' -126 Q' + (l + 6) + ' -182 ' + (l + 28) + ' -192 Q' + (l + 50) + ' -182 ' + (l + 63) + ' -126Z', '#6f7fc4'); path(c, 'M' + (l + 28) + ' -192 v-28 l24 8 l-24 9', '#ff7fa5', '#d9a93c', 3); });
      box(c, -16, -44, 32, 46, 16, '#c9813f'); c.fillStyle = '#e9cfa0'; c.fillRect(-214, -6, 428, 8);
    });
  }
  function topiary(c, x, y, k) { S.at(c, x, y, k, function () { oval(c, 0, 2, 26, 6, 'rgba(20,60,40,.2)'); path(c, 'M-15 -20 H15 L11 2 H-11Z', '#d9825a'); box(c, -18, -26, 36, 9, 4, '#e99a70'); box(c, -3, -44, 6, 20, 2, '#8a5a34'); disc(c, 0, -52, 21, '#3b8f43'); disc(c, 0, -55, 18, '#5fb548'); oval(c, -6, -63, 7, 4, '#a4dc78', -0.4); disc(c, 0, -84, 14, '#3b8f43'); disc(c, 0, -87, 12, '#5fb548'); oval(c, -4, -92, 5, 3, '#a4dc78', -0.4); }); }
  function hedge(c, x, y, w, h) { box(c, x, y - h, w, h, 9, '#3b8f43'); box(c, x, y - h, w, h * 0.62, 9, '#5fb548'); for (var i = 0; i < w / 26; i++) oval(c, x + 13 + i * 26, y - h + 7, 9, 3.4, '#8fd45f'); }
  function bed(c, x, y, w, n, r) { oval(c, x, y, w, w * 0.2, '#8a5a3c'); for (var i = 0; i < n; i++) { var a = r(-0.88, 0.88), b = r(-0.6, 0.6); S.flower(c, x + a * w * Math.sqrt(1 - b * b), y + b * w * 0.2 + 6, r(0.75, 1.05), ['#ff7fa5', '#ffd23f', '#b98af0', '#fff', '#ff9a4d'][i % 5], i % 5 === 1 ? '#e8893a' : '#ffd23f'); } }
  function spots(w, h) { return w > 700 ? [[0.17, 0.74, 1.25], [0.83, 0.74, 1.25]] : [[0.13, 0.4, 0.62], [0.87, 0.4, 0.62]]; }
  function basin(c, x, y, k) { S.at(c, x, y, k, function () { oval(c, 0, 10, 76, 20, 'rgba(20,60,40,.2)'); oval(c, 0, 4, 72, 19, '#cfc6b8'); oval(c, 0, -3, 72, 19, '#f7f0e2'); oval(c, 0, -3, 62, 14, '#5db8e8'); path(c, 'M-7 -3 Q-4 -30 -9 -42 H9 Q4 -30 7 -3Z', '#f0e6d4'); oval(c, 0, -42, 30, 8, '#cfc6b8'); oval(c, 0, -46, 30, 8, '#f7f0e2'); oval(c, 0, -46, 24, 5.5, '#5db8e8'); }); }
  function still(c, w, h, s) {
    var y = s === 'title' ? h * 0.3 : h * 0.24, r = S.rand(15), i;
    c.fillStyle = lin(c, 0, y, ['#5fbdf0', '#c3ebf8', '#fff1d0']); c.fillRect(0, 0, w, h);
    S.glow(c, w * 0.88, h * 0.07, 150, '255,240,180', 0.9); disc(c, w * 0.88, h * 0.07, 28, '#ffe27a');
    [[0.12, 0.07, 0.7], [0.62, 0.035, 0.55], [0.95, 0.2, 0.6]].forEach(function (a) { S.cloud(c, w * a[0], h * a[1], a[2], '#fff', '#d6edf8'); });
    S.hills(c, w, h, y - 14, 46, 190, '#9bd49a', 4);
    for (i = 0; i < w / 60 + 1; i++) S.tree(c, i * 62 + r(-10, 10), y + 4, r(0.62, 0.85), '#a4dc78', '#6fbf59', '#4a9d4d');
    palace(c, w / 2, y + 8, Math.min(w / 500, 1.05));
    c.fillStyle = lin(c, y, h, ['#a8dd78', '#7fc65c', '#62b250']); c.fillRect(0, y + 6, w, h);
    for (i = 0; i < 9; i++) { c.fillStyle = 'rgba(255,255,255,.07)'; if (i % 2) path(c, 'M' + (w / 2 + (i - 4.5) * 34) + ' ' + (y + 6) + ' H' + (w / 2 + (i - 3.5) * 34) + ' L' + (w / 2 + (i - 3.5) * w * 0.34) + ' ' + h + ' H' + (w / 2 + (i - 4.5) * w * 0.34) + 'Z', 'rgba(255,255,255,.1)'); }
    path(c, 'M' + (w / 2 - 17) + ' ' + (y + 6) + ' H' + (w / 2 + 17) + ' L' + (w / 2 + Math.max(150, w * 0.17)) + ' ' + h + ' H' + (w / 2 - Math.max(150, w * 0.17)) + 'Z', '#f6e2b4');
    hedge(c, -10, y + 34, w * 0.5 - 34, 22); hedge(c, w * 0.5 + 44, y + 34, w * 0.5, 22);
    spots(w, h).forEach(function (a) { if (s === 'title') basin(c, w * a[0], h * a[1], a[2]); });
    if (w > 700) { [[0.1, 0.9, 120], [0.9, 0.9, 120], [0.24, 0.55, 90], [0.76, 0.55, 90]].forEach(function (a) { bed(c, w * a[0], h * a[1], a[2], 26, r); }); [[0.05, 0.66], [0.95, 0.66], [0.3, 0.98], [0.7, 0.98], [0.04, 0.99], [0.96, 0.99]].forEach(function (a) { topiary(c, w * a[0], h * a[1], 1.2); }); }
    else { bed(c, w * 0.02, h * 0.985, 84, 16, r); bed(c, w * 0.98, h * 0.985, 84, 16, r); topiary(c, w * 0.05, h * 0.62, 0.85); topiary(c, w * 0.95, h * 0.62, 0.85); }
  }
  function live(c, w, h, t, s) {
    if (s === 'title') spots(w, h).forEach(function (a, n) {
      c.save(); c.translate(w * a[0], h * a[1]); c.scale(a[2], a[2]);
      for (var i = 0; i < 7; i++) { var d = (i - 3) * 13, up = 74 - Math.abs(i - 3) * 8 + Math.sin(t * 3 + i + n) * 4; path(c, 'M' + d * 0.12 + ' -48 Q' + d * 0.6 + ' ' + (-54 - up) + ' ' + d * 1.55 + ' ' + -6, null, 'rgba(235,250,255,.85)', 3.4); for (var q = 0; q < 2; q++) { var u = (t * 0.9 + i * 0.13 + q * 0.5) % 1, X = 2 * (1 - u) * u * d * 0.6 + u * u * d * 1.55, Y = (1 - u) * (1 - u) * -48 + 2 * (1 - u) * u * (-54 - up) + u * u * -6; disc(c, X, Y, 3.4, '#fff'); } }
      c.restore();
    });
    for (var i = 0; i < 4; i++) { var x = (Math.sin(t * 0.23 + i * 2.1) * 0.46 + 0.5) * w, y = h * (0.5 + 0.34 * Math.sin(t * 0.31 + i * 1.7)), f = Math.abs(Math.sin(t * 9 + i)) * 0.8 + 0.2, k = ['#ff8fb5', '#ffd23f', '#fff', '#b98af0'][i]; oval(c, x - 6 * f, y - 3, 7 * f, 8, k, -0.4); oval(c, x + 6 * f, y - 3, 7 * f, 8, k, 0.4); oval(c, x, y, 1.8, 7, '#4a3550'); }
  }
  Scenery.mount({ still: still, live: live, scene: at });
})();
