/* Odd Duck Out: the pond behind every screen, painted with shared/scenery.js, and the drawn duck in the logo. */
(function () {
  'use strict';
  var S = Scenery, oval = S.oval, disc = S.disc, path = S.path, lin = S.lin;
  function shore(h, s) { return h * (s === 'home' ? 0.36 : 0.11); }
  function at() { var a = document.getElementById('home').classList.contains('hidden') ? 'play' : 'home'; if (document.body.dataset.at !== a) document.body.dataset.at = a; return a; }
  function reeds(c, x, y, k, r) {
    for (var i = 0; i < 7; i++) { var a = r(-26, 26), h = r(46, 92) * k; path(c, 'M' + x + ' ' + y + ' q' + a * 0.3 + ' ' + -h * 0.6 + ' ' + a + ' ' + -h, null, i % 2 ? '#3f9a5f' : '#56b56e', 6 * k); if (i % 2) { c.save(); c.translate(x + a, y - h); c.rotate(a * 0.012); S.box(c, -5 * k, -15 * k, 10 * k, 27 * k, 5 * k, '#9a5f34'); c.restore(); } }
  }
  function pad(c, x, y, k, lily) {
    oval(c, x, y + 5 * k, 34 * k, 12 * k, 'rgba(10,70,100,.28)'); path(c, 'M' + x + ' ' + y + ' L' + (x + 33 * k) + ' ' + (y - 5 * k) + ' A34 12 0 1 0 ' + (x + 27 * k) + ' ' + (y + 8 * k) + 'Z'.replace(/34 12/, '34 12'), '#5fc06a');
    oval(c, x - 4 * k, y, 28 * k, 10 * k, '#5fc06a'); oval(c, x - 9 * k, y - 2 * k, 15 * k, 4.5 * k, '#83d57f');
    if (lily) { for (var i = -2; i < 3; i++) { c.save(); c.translate(x - 4 * k, y - 4 * k); c.rotate(i * 0.5); oval(c, 0, -10 * k, 5.5 * k, 12 * k, i % 2 ? '#ffc0d9' : '#ff9ec4'); c.restore(); } disc(c, x - 4 * k, y - 7 * k, 4 * k, '#ffe07a'); }
  }
  function still(c, w, h, s) {
    var y = shore(h, s), r = S.rand(8), i;
    c.fillStyle = lin(c, 0, y, ['#5cc6f2', '#c0eef8', '#fff3cf']); c.fillRect(0, 0, w, y + 4); S.glow(c, w * 0.9, h * 0.07, 150, '255,240,170', 0.9); disc(c, w * 0.9, h * 0.07, 34, '#ffe07a'); S.cloud(c, w * 0.16, h * 0.08, 0.75); S.cloud(c, w * 0.66, h * 0.15, 0.5);
    S.hills(c, w, y + 4, y - 40, 34, 210, '#a6dd8a', 2); for (i = 0; i < w / 90; i++) S.tree(c, i * 96 + r(-20, 20), y - 14, r(0.5, 0.75)); S.hills(c, w, y + 4, y - 12, 14, 160, '#7fcb62', 5);
    c.fillStyle = lin(c, y, h, ['#7fdcee', '#38b0d4', '#1f8fb8', '#1a749c']); c.fillRect(0, y, w, h - y); path(c, 'M0 ' + y + ' H' + w, null, '#f3dfa6', 8);
    for (i = 0; i < 26; i++) { var x = r(0, w), v = y + 18 + r(0, 1) * (h - y - 30), k = r(12, 30); path(c, 'M' + (x - k) + ' ' + v + ' q' + k / 2 + ' -5 ' + k + ' 0 t' + k + ' 0', null, 'rgba(255,255,255,.3)', 3); }
    if (w > 700) [[0.07, 0.5, 1.2, 1], [0.17, 0.68, 1], [0.05, 0.84, 1.5, 1], [0.92, 0.46, 1, 1], [0.84, 0.72, 1.3], [0.95, 0.88, 1.5, 1]].forEach(function (a) { pad(c, w * a[0], Math.max(y + 30, h * a[1]), a[2], a[3]); });
    else [[0.1, 0.93, 1, 1], [0.86, 0.96, 1.2, 1], [0.6, 0.985, 0.8]].forEach(function (a) { pad(c, w * a[0], h * a[1], a[2], a[3]); });
    reeds(c, w * 0.02, y + 16, 1, r); reeds(c, w * 0.97, y + 18, 1.1, r); if (w > 700) { reeds(c, w * 0.2, y + 8, 0.8, r); reeds(c, w * 0.01, h + 10, 2, r); reeds(c, w * 0.99, h + 10, 2.1, r); }
  }
  function duck(c, x, y, k, t, dir, body, head) {
    S.at(c, x, y + Math.sin(t * 2.2 + x * 0.01) * 2, k, function () {
      c.scale(dir, 1); oval(c, 0, 9, 40, 7, 'rgba(255,255,255,.45)'); path(c, 'M-36 -14 Q-42 -24 -30 -20 Q-14 -14 4 -16 Q30 -16 30 -4 Q28 10 0 10 Q-28 10 -36 -14Z', body); path(c, 'M-20 -8 Q-4 -18 12 -6 Q2 6 -14 2 Q-20 0 -20 -8Z', 'rgba(160,90,20,.2)');
      disc(c, 24, -27, 14, head); path(c, 'M35 -31 Q49 -31 50 -25 Q44 -20 35 -21Z', '#ff9b3d'); disc(c, 28, -31, 3.2, '#2b2350'); disc(c, 29, -32, 1.1, '#fff');
    });
  }
  function live(c, w, h, t, s) {
    var y = shore(h, s), n = w > 700 ? 4 : 3, sp = w + 200;
    for (var i = 0; i < n; i++) { var odd = i === n - 1; duck(c, (t * 22 + w * 0.62 - i * 74) % sp - 60, y + 30, i ? 0.62 : 0.85, t, 1, odd ? '#ff9ec4' : i ? '#ffe07a' : '#fffaf0', odd ? '#ffb7d4' : i ? '#ffe89a' : '#fffaf0'); }
  }
  S.mount({ still: still, live: live, scene: at });
  // the drawn duck for the logos
  var pic = null; window.OddDuck = function () { if (!pic) { var cv = document.createElement('canvas'); cv.width = cv.height = 200; var c = cv.getContext('2d'); c.translate(92, 128); duck(c, 0, 0, 1.75, 0, 1, '#ffe07a', '#ffe89a'); pic = cv.toDataURL(); } return '<img src="' + pic + '" alt="">'; };
  Toons.fill(document.getElementById('home'));
})();
