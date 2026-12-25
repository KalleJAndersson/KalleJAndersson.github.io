/* Sorted!: the street with the recycling lorry behind the title, and the sorting hall behind the belt. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, oval = S.oval, disc = S.disc, path = S.path, lin = S.lin;
  function at() { var a = document.getElementById('play').classList.contains('hidden') && document.getElementById('ruleCard').classList.contains('hidden') && document.getElementById('result').classList.contains('hidden') ? 'title' : 'hall'; if (document.body.dataset.at !== a) document.body.dataset.at = a; return a; }
  function block(c, x, y, w, h, col, r) {
    box(c, x, y - h, w, h + 6, 6, col); c.fillStyle = 'rgba(30,40,90,.13)'; c.fillRect(x + w * 0.74, y - h, w * 0.26, h); box(c, x - 4, y - h - 6, w + 8, 11, 5, 'rgba(255,255,255,.75)');
    for (var j = 0; j < Math.floor((h - 14) / 34); j++) for (var i = 0; i < Math.floor((w - 10) / 26); i++) { var wx = x + 10 + i * 26, wy = y - h + 18 + j * 34; box(c, wx, wy, 15, 20, 4, r(0, 1) > 0.3 ? '#d8f2ff' : '#ffe38f'); if (r(0, 1) > 0.72) { box(c, wx - 2, wy + 17, 19, 6, 3, '#e07b4a'); disc(c, wx + 4, wy + 15, 4, '#5fb548'); disc(c, wx + 11, wy + 14, 5, '#6fbf59'); } }
  }
  function still(c, w, h, s) {
    var r = S.rand(11), i, x;
    if (s === 'title') {
      var y = h * 0.86; c.fillStyle = lin(c, 0, y, ['#57bdf0', '#bdeaf6', '#fff1cd']); c.fillRect(0, 0, w, h);
      S.glow(c, w * 0.87, h * 0.08, 160, '255,238,170', 0.9); disc(c, w * 0.87, h * 0.08, 32, '#ffe07a'); [[0.12, 0.08, 0.8], [0.6, 0.05, 0.55], [0.95, 0.24, 0.6]].forEach(function (a) { S.cloud(c, w * a[0], h * a[1], a[2], '#fff', '#d5eef8'); });
      c.globalAlpha = 0.55; for (x = -10; x < w;) { var bw = r(60, 100); block(c, x, y - 60, bw, r(h * 0.2, h * 0.42), '#a9c9e8', r); x += bw + 6; } c.globalAlpha = 1;
      for (x = -20, i = 0; x < w; i++) { var bw2 = r(84, 130); block(c, x, y - 20, bw2, r(h * 0.12, h * 0.3), ['#ff9d7a', '#ffd06b', '#7fcfb8', '#b79be8', '#f48fb0'][i % 5], r); x += bw2 + 10; }
      for (i = 0; i < w / 110 + 1; i++) S.tree(c, i * 118 + r(-14, 14), y - 8, r(0.55, 0.75));
      c.fillStyle = '#8fd05f'; c.fillRect(0, y - 14, w, 16); box(c, -5, y, w + 10, 13, 0, '#e8e2d6'); c.fillStyle = '#5b6078'; c.fillRect(0, y + 13, w, h); for (i = 0; i < w / 70 + 1; i++) box(c, i * 74, y + 13 + (h - y - 13) * 0.62, 40, 5, 2, '#ffe38f');
      return;
    }
    // the hall: big windows with trees outside, a painted wall and a striped floor
    var f = h * 0.64; c.fillStyle = lin(c, 0, f, ['#ffd58a', '#ffe7b8']); c.fillRect(0, 0, w, f);
    c.fillStyle = 'rgba(200,120,50,.12)'; for (i = 0; i < f / 26; i++) c.fillRect(0, i * 26, w, 3);
    var n = Math.max(2, Math.round(w / 240)), gap = w / n; for (i = 0; i < n; i++) { var wx = gap * i + gap * 0.12, ww = gap * 0.76, wy = h * 0.13, wh = f * 0.62; box(c, wx - 8, wy - 8, ww + 16, wh + 16, 20, '#fff8e8'); c.save(); box(c, wx, wy, ww, wh, 14, '#9edcf5'); c.clip(); S.cloud(c, wx + ww * 0.3, wy + wh * 0.28, 0.7); S.hills(c, w, wy + wh, wy + wh * 0.76, 26, 150, '#a6dd80', i + 2); S.tree(c, wx + ww * 0.78, wy + wh + 6, 0.95); c.restore(); path(c, 'M' + (wx + ww / 2) + ' ' + wy + ' v' + wh + ' M' + wx + ' ' + (wy + wh * 0.45) + ' h' + ww, null, '#fff8e8', 7); }
    c.fillStyle = '#e88f4c'; c.fillRect(0, f - 34, w, 34); c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(0, f - 34, w, 5);
    c.fillStyle = lin(c, f, h, ['#8d95b5', '#6f7798']); c.fillRect(0, f, w, h); for (i = -1; i < w / 34 + 1; i++) path(c, 'M' + i * 34 + ' ' + (f + 14) + ' l17 -14 h17 l-17 14Z', i % 2 ? '#3a3f5c' : '#ffd257'); path(c, 'M0 ' + (f + 14) + ' H' + w, null, 'rgba(0,0,0,.15)', 3);
  }
  function lorry(c, x, y, k, t) {
    S.at(c, x, y - Math.abs(Math.sin(t * 9)) * 1.6, k, function () {
      oval(c, 0, 4, 104, 9, 'rgba(20,20,50,.25)'); path(c, 'M-98 -14 V-74 Q-96 -92 -76 -92 H34 V-14Z', '#3fae5f'); path(c, 'M-98 -14 V-40 H34 V-14Z', '#2f8f4c'); box(c, 38, -72, 58, 60, 12, '#fffaf0'); path(c, 'M54 -64 H82 Q90 -52 92 -40 H54Z', '#8fdcf7'); box(c, 86, -30, 13, 9, 4, '#ffd257'); c.fillStyle = '#e6dcc6'; c.fillRect(38, -20, 58, 8);
      c.save(); c.translate(-32, -58); for (var i = 0; i < 3; i++) { c.rotate(2.0944); path(c, 'M-9 -17 L10 -17', null, '#fff', 7); path(c, 'M8 -27 L22 -17 L8 -7Z', '#fff'); } c.restore();
      [-66, -34, 66].forEach(function (q) { disc(c, q, -6, 15, '#2c2f48'); disc(c, q, -6, 7, '#cfd6ea'); c.save(); c.translate(q, -6); c.rotate(t * 5); box(c, -6, -1.5, 12, 3, 1, '#8990ad'); c.restore(); });
    });
  }
  function live(c, w, h, t, s) {
    if (s !== 'title') return; var y = h * 0.86, k = Math.min(1.1, h / 760), sp = w + 260 * k, x = (t * 48 + w * 0.42) % sp - 120 * k;
    lorry(c, x, y + 13 + (h - y - 13) * 0.62, k, t);
    for (var i = 0; i < 2; i++) { var bx = ((t * 20 + i * w * 0.6) % (w + 60)) - 30, by = h * (0.16 + i * 0.1), f = Math.sin(t * 7 + i) * 5; path(c, 'M' + (bx - 11) + ' ' + (by - f) + ' Q' + (bx - 4) + ' ' + (by - 6) + ' ' + bx + ' ' + by + ' Q' + (bx + 4) + ' ' + (by - 6) + ' ' + (bx + 11) + ' ' + (by - f), null, '#fff', 3); }
  }
  S.mount({ still: still, live: live, scene: at });
})();
