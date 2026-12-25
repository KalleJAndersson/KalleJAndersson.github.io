/* The River Turtle: the painted valley behind the page, and the turtle on the title. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, oval = S.oval, disc = S.disc, path = S.path, lin = S.lin;
  // which picture is behind the page: the title, the pages or a puzzle (the CSS uses body[data-at])
  function at() {
    var a = !document.getElementById('splash').classList.contains('hidden') ? 'title' : !document.getElementById('play').classList.contains('hidden') ? 'play' : 'home';
    if (document.body.dataset.at !== a) document.body.dataset.at = a;
    return a;
  }
  function peak(c, x, y, w, h, fill, snow) { path(c, 'M' + (x - w) + ' ' + y + ' Q' + (x - w * 0.35) + ' ' + (y - h * 0.55) + ' ' + (x - w * 0.12) + ' ' + (y - h) + ' Q' + x + ' ' + (y - h * 1.12) + ' ' + (x + w * 0.14) + ' ' + (y - h * 0.96) + ' Q' + (x + w * 0.4) + ' ' + (y - h * 0.5) + ' ' + (x + w) + ' ' + y + 'Z', fill); if (snow) path(c, 'M' + (x - w * 0.2) + ' ' + (y - h * 0.86) + ' Q' + (x - w * 0.12) + ' ' + (y - h) + ' ' + x + ' ' + (y - h * 1.03) + ' Q' + (x + w * 0.14) + ' ' + (y - h) + ' ' + (x + w * 0.22) + ' ' + (y - h * 0.8) + ' Q' + (x + w * 0.08) + ' ' + (y - h * 0.9) + ' ' + x + ' ' + (y - h * 0.8) + ' Q' + (x - w * 0.08) + ' ' + (y - h * 0.9) + ' ' + (x - w * 0.2) + ' ' + (y - h * 0.86) + 'Z', snow); }
  function pagoda(c, x, y, k) {
    S.at(c, x, y, k, function () { for (var i = 0; i < 4; i++) { var w = 62 - i * 11, b = -i * 34; box(c, -w / 2, b - 26, w, 27, 2, '#fff1d6'); box(c, -5, b - 18, 10, 18, 4, '#c0453a'); path(c, 'M' + (-w / 2 - 17) + ' ' + (b - 21) + ' Q' + (-w / 2) + ' ' + (b - 26) + ' ' + (-w / 2 + 9) + ' ' + (b - 39) + ' L' + (w / 2 - 9) + ' ' + (b - 39) + ' Q' + (w / 2) + ' ' + (b - 26) + ' ' + (w / 2 + 17) + ' ' + (b - 21) + 'Z', '#e0524a'); } path(c, 'M0 -140 V-164', null, '#f2b92e', 5); });
  }
  function lily(c, x, y, k, bloom) { S.at(c, x, y, k, function () { path(c, 'M0 0 L34 -9 A36 17 0 1 1 26 -13Z', '#5fb85a'); path(c, 'M0 0 L-26 -5 M0 0 L-14 11 M0 0 L16 11', null, '#8fd97c', 2.5); if (bloom) [[-13, -10, -0.6], [13, -10, 0.6], [-7, -15, -0.25], [7, -15, 0.25], [0, -16, 0]].forEach(function (a, i) { oval(c, a[0], a[1], 6.5, 14, i < 2 ? '#ff8fb5' : '#ffc0d6', a[2]); }); }); }
  function still(c, w, h, s) {
    var y = s === 'play' ? -20 : s === 'title' ? h * 0.44 : h * 0.34, i, r = S.rand(6);
    if (s !== 'play') {
      c.fillStyle = lin(c, 0, y, ['#57b7de', '#bfeaf0', '#fff0cf']); c.fillRect(0, 0, w, h);
      S.glow(c, w * 0.8, h * 0.1, 160, '255,236,170', 0.9); disc(c, w * 0.8, h * 0.1, 34, '#ffdf74');
      [[0.16, 0.08, 0.8], [0.55, 0.05, 0.6], [0.9, 0.24, 0.8]].forEach(function (a) { S.cloud(c, w * a[0], h * a[1], a[2], '#fff', '#d6edf2'); });
      for (i = 0; i < Math.max(3, w / 170); i++) peak(c, i * 175 + 20 + (i % 2) * 40, y, 135 + (i % 3) * 20, 140 + (i * 53 % 80), i % 2 ? '#8dc0c9' : '#a3cfd3', '#eefaf8');
      S.hills(c, w, h, y - 34, 52, 200, '#93cf8f', 4); pagoda(c, w * 0.17, y - 44, 0.72); S.hills(c, w, h, y - 10, 30, 170, '#6fbd6b', 8);
      for (i = 0; i < 4; i++) path(c, 'M' + w * 0.6 + ' ' + (y - 36 + i * 11) + ' Q' + w * 0.8 + ' ' + (y - 62 + i * 12) + ' ' + (w + 10) + ' ' + (y - 46 + i * 12), null, i % 2 ? '#c6ea8c' : '#a5d873', 7);
      S.tree(c, w * 0.03, y + 6, 0.8, '#ffc4da', '#ff9dc0', '#e8759f'); S.tree(c, w * 0.96, y + 6, 0.95, '#ffc4da', '#ff9dc0', '#e8759f');
    }
    c.fillStyle = lin(c, y, h, ['#86dcd8', '#3fb0b8', '#1f7f92']); c.fillRect(0, y + 2, w, h);
    for (i = 0; i < 24; i++) { var k = r(0, 1), wx = r(0, w), wy = y + 24 + k * (h - y - 30); path(c, 'M' + wx + ' ' + wy + ' q14 -7 28 0 t28 0', null, 'rgba(255,255,255,.26)', 3); }
    var low = s === 'title' ? 0.86 : 0.93;
    [[0.07, low, 1, 1], [0.93, low - 0.05, 1.1, 1], [0.88, 0.97, 0.9, 0], [0.14, 0.975, 0.9, 0]].forEach(function (a) { lily(c, w * a[0], h * a[1], a[2], a[3]); });
  }

  var SQUARE = [4, 9, 2, 3, 5, 7, 8, 1, 6];
  function live(c, w, h, t, s) {
    if (s !== 'title') return;
    var k = Math.min(w / 330, h / 700, 1.25), x = w / 2, y = h * 0.565 + Math.sin(t * 1.3) * 5, paddle = Math.sin(t * 1.8) * 0.16, i;
    c.save(); c.translate(x, y); c.scale(k, k);
    oval(c, 0, 46, 158, 104, 'rgba(10,70,90,.22)');
    [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (a) { c.save(); c.translate(a[0] * 104, a[1] * 58 + 14); c.rotate(a[0] * a[1] * (0.65 + paddle)); oval(c, a[0] * 24, 0, 44, 23, '#4f9a5c'); oval(c, a[0] * 24, -4, 38, 17, '#7cc870'); c.restore(); });
    // the shell with its nine places
    oval(c, 0, 8, 132, 116, '#3f7a4a'); oval(c, 0, 0, 132, 114, '#a8703a'); oval(c, 0, -4, 121, 103, '#d79a50'); oval(c, 0, -10, 112, 92, '#e8b468');
    for (i = 0; i < 9; i++) {
      var cx = (i % 3 - 1) * 58, cy = (Math.floor(i / 3) - 1) * 50 - 12, gone = i === 2 || i === 3 || i === 7;
      box(c, cx - 26, cy - 22, 52, 45, 13, gone ? '#a8703a' : '#8a5a2c'); box(c, cx - 26, cy - 24, 52, 44, 13, gone ? '#c2853f' : '#fff6df');
      if (!gone) { c.fillStyle = '#6b3a1c'; c.font = '900 30px ui-rounded, "Arial Rounded MT Bold", "Trebuchet MS", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(SQUARE[i], cx, cy); }
    }
    // the head, nearest to us
    c.save(); c.translate(0, 122 + Math.sin(t * 1.3 + 0.6) * 3); oval(c, 0, 4, 50, 42, '#4f9a5c'); oval(c, 0, 0, 48, 40, '#8ad37b'); oval(c, -12, -22, 17, 7, 'rgba(255,255,255,.35)', -0.2); S.face(c, 0, -2, 1.75, 'smile', '#1f4a35'); c.restore();
    c.restore();
  }
  Scenery.mount({ still: still, live: live, scene: at });
})();
