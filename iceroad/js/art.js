/* Ice Road: the frozen lake on the title, and the hills, rock and snow of every lake in the game. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, oval = S.oval, disc = S.disc, path = S.path, lin = S.lin;
  function peak(c, x, y, w, h, col, shade, snow) {
    path(c, 'M' + (x - w) + ' ' + y + ' L' + (x - w * 0.12) + ' ' + (y - h * 0.94) + ' Q' + x + ' ' + (y - h * 1.04) + ' ' + (x + w * 0.12) + ' ' + (y - h * 0.94) + ' L' + (x + w) + ' ' + y + 'Z', col); path(c, 'M' + (x + w * 0.04) + ' ' + (y - h) + ' L' + (x + w * 0.12) + ' ' + (y - h * 0.94) + ' L' + (x + w) + ' ' + y + ' H' + (x + w * 0.3) + 'Z', shade);
    if (snow) path(c, 'M' + (x - w * 0.36) + ' ' + (y - h * 0.68) + ' L' + (x - w * 0.12) + ' ' + (y - h * 0.94) + ' Q' + x + ' ' + (y - h * 1.04) + ' ' + (x + w * 0.12) + ' ' + (y - h * 0.94) + ' L' + (x + w * 0.38) + ' ' + (y - h * 0.66) + ' L' + (x + w * 0.2) + ' ' + (y - h * 0.72) + ' L' + (x + w * 0.06) + ' ' + (y - h * 0.58) + ' L' + (x - w * 0.12) + ' ' + (y - h * 0.72) + 'Z', snow);
  }
  function cabin(c, x, y, k, snow) { S.at(c, x, y, k, function () { box(c, 14, -62, 11, 22, 2, '#8a5a4a'); box(c, -30, -32, 60, 34, 3, '#d8503f'); for (var i = 0; i < 4; i++) { c.fillStyle = 'rgba(90,10,30,.2)'; c.fillRect(-30, -26 + i * 8, 60, 2); } path(c, 'M-40 -29 L0 -60 L40 -29Z', snow ? '#fff' : '#6a4a5c'); box(c, -7, -21, 14, 23, 3, '#fff3da'); box(c, -24, -23, 12, 11, 2, '#ffe28a'); box(c, 12, -23, 12, 11, 2, '#ffe28a'); }); }
  // The sky and hills behind a lake: winter, thaw or spring. Painted once, then copied.
  function backdrop(season, W, H) {
    return S.pic('ice' + season, W, H, function (c) {
      c.translate(-W / 2, -H / 2); var r = S.rand(3 + season), i, green = season === 2;
      c.fillStyle = lin(c, 0, H, [['#7fb6ee', '#d7e6fb', '#ffe9ea'], ['#79c4ee', '#d3eefa', '#fff3d3'], ['#5cc0f0', '#c4ecf6', '#fff3cc']][season]); c.fillRect(0, 0, W, H);
      S.glow(c, W * 0.78, 50, 110, '255,240,190', 0.9); disc(c, W * 0.78, 50, 20, '#ffe48a'); S.cloud(c, 130, 44, 0.6); S.cloud(c, 420, 74, 0.45); S.cloud(c, 590, 34, 0.5);
      for (i = 0; i < 6; i++) peak(c, 40 + i * 122, H, 120 + r(0, 30), 116 + r(0, 62), green ? '#8fb6c9' : '#a9bfe6', green ? '#7ea7bd' : '#97aeda', green && i % 2 ? null : '#fff');
      S.hills(c, W, H, H - 44, 26, 120, green ? '#9bd57c' : season ? '#dcebd8' : '#eef4ff', 5); for (i = 0; i < 22; i++) S.pine(c, r(0, W), H - 32 + r(0, 14), r(0.22, 0.36), green ? '#5fb573' : '#6fae9c', green ? '#48a060' : '#579786', green ? null : '#fff');
      cabin(c, 520, H - 30, 0.5, !green); S.hills(c, W, H, H - 18, 16, 170, green ? '#7fc65c' : season ? '#eef4e6' : '#fff', 9);
    });
  }
  // The rock of a shore, with stones in it
  function stones(c, x0, x1, top, H) {
    var r = S.rand(17 + Math.round(x0)); c.save(); c.beginPath(); c.rect(x0, top + 6, x1 - x0, H - top); c.clip();
    c.fillStyle = 'rgba(90,40,50,.13)'; c.fillRect(x0, top + 46, x1 - x0, H); c.fillRect(x0, top + 98, x1 - x0, H);
    for (var i = 0; i < (x1 - x0) * (H - top) / 1700; i++) { var x = r(x0, x1), y = r(top + 18, H), k = r(6, 13); oval(c, x, y, k, k * 0.66, 'rgba(110,60,50,.38)'); oval(c, x, y - 2, k * 0.86, k * 0.5, 'rgba(255,220,180,.32)'); }
    c.restore();
  }
  // Snow or grass on top, with a wavy edge
  function cap(c, x0, x1, top, col) { var d = 'M' + x0 + ' ' + (top - 3) + ' H' + x1 + ' V' + (top + 7), n = Math.max(1, Math.round((x1 - x0) / 22)), s = (x1 - x0) / n; for (var i = 0; i < n; i++) d += ' q' + -s / 2 + ' ' + (i % 2 ? 11 : 6) + ' ' + -s + ' 0'; path(c, d + 'Z', col); }

  function at() { var a = !document.getElementById('title').classList.contains('hidden') ? 'title' : !document.getElementById('lakes').classList.contains('hidden') ? 'lakes' : 'page'; if (document.body.dataset.at !== a) document.body.dataset.at = a; return a; }
  function road(w, h) { return { y: h * 0.545, half: Math.min(w * 0.36, 330) }; }
  function still(c, w, h, s) {
    var title = s === 'title', y = title ? h * 0.52 : h * 0.4, r = S.rand(7), i;
    c.fillStyle = lin(c, 0, y, ['#4f8fe0', '#a9d0f7', '#ffdfe6']); c.fillRect(0, 0, w, h); S.glow(c, w * 0.84, h * 0.12, 160, '255,240,200', 0.9); disc(c, w * 0.84, h * 0.12, 30, '#fff0b0');
    [[0.12, 0.07, 0.75], [0.6, 0.29, 0.5], [0.97, 0.24, 0.6]].forEach(function (a) { S.cloud(c, w * a[0], h * a[1], a[2], '#fff', '#d3e2f8'); });
    for (i = 0; i < w / 150 + 1; i++) peak(c, i * 160 + r(-20, 20), y, r(120, 170), r(110, 200), '#9db9ea', '#8aa6dc', '#fff');
    S.hills(c, w, h, y - 26, 40, 200, '#e3edff', 4); for (i = 0; i < w / 22; i++) S.pine(c, r(0, w), y - 6 + r(-10, 14), r(0.4, 0.66), '#4f9f8c', '#3b8374', '#fff');
    if (!title) { S.hills(c, w, h, y + 18, 26, 260, '#fff', 8); c.fillStyle = lin(c, y + 26, h, ['#fff', '#cfe0fa']); c.fillRect(0, y + 26, w, h); return; }
    var R = road(w, h), a = w / 2 - R.half, b = w / 2 + R.half;
    cabin(c, w > 700 ? w * 0.09 : w * 0.1, R.y + 2, w > 700 ? 1.1 : 0.78, true);
    // the lake: ice at the shores, open water in the middle
    var L = R.y + 62; c.fillStyle = lin(c, L, h, ['#8ed4f0', '#4aa3dc', '#2e79c0']); c.fillRect(0, L, w, h); path(c, 'M-5 ' + L + ' H' + (w + 5) + ' V' + (L + 20) + ' Q' + w * 0.8 + ' ' + (L + 44) + ' ' + w * 0.62 + ' ' + (L + 20) + ' Q' + w * 0.5 + ' ' + (L + 8) + ' ' + w * 0.36 + ' ' + (L + 24) + ' Q' + w * 0.2 + ' ' + (L + 46) + ' -5 ' + (L + 18) + 'Z', '#e6f5ff');
    for (i = 0; i < 9; i++) { var ix = r(0, w), iy = L + 70 + r(0, 1) * (h - L - 80), k = r(20, 46); oval(c, ix, iy + 5, k, k * 0.28, '#7cc0e8'); oval(c, ix, iy, k, k * 0.28, '#eef8ff'); } for (i = 0; i < 16; i++) { var vx = r(0, w), vy = L + 50 + r(0, 1) * (h - L - 60); path(c, 'M' + vx + ' ' + vy + ' q12 -6 24 0 t24 0', null, 'rgba(255,255,255,.4)', 3); }
    [[-20, a], [b, w + 20]].forEach(function (q) { c.fillStyle = '#a9785a'; c.fillRect(q[0], R.y, q[1] - q[0], 92); stones(c, q[0], q[1], R.y, R.y + 92); cap(c, q[0], q[1], R.y, '#fff'); });
    // the truss bridge
    var n = 6, sp = (b - a) / n, top = R.y - 58; function beam(x1, y1, x2, y2, t) { path(c, 'M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2, null, '#6b3a1c', t + 4); path(c, 'M' + x1 + ' ' + y1 + ' L' + x2 + ' ' + y2, null, '#e09a55', t); }
    for (i = 0; i < n; i++) { var x = a + i * sp; beam(x, R.y + 4, x + sp / 2, R.y + 46, 6); beam(x + sp / 2, R.y + 46, x + sp, R.y + 4, 6); } beam(a + sp / 2, R.y + 46, b - sp / 2, R.y + 46, 7); beam(a - 6, R.y + 4, b + 6, R.y + 4, 9); beam(w / 2, R.y + 46, w / 2, L + 56, 10); path(c, 'M' + (a - 6) + ' ' + (R.y - 2) + ' H' + (b + 6), null, '#fff', 4);
    for (i = 0; i <= n; i++) { disc(c, a + i * sp, R.y + 4, 5, '#fff3da'); if (i < n) disc(c, a + (i + 0.5) * sp, R.y + 46, 5, '#fff3da'); }
    S.pine(c, w * 0.97, R.y + 3, 1, '#4f9f8c', '#3b8374', '#fff');
  }
  function truck(c, x, y, k, t) {
    S.at(c, x, y - Math.abs(Math.sin(t * 8)) * 1.5, k, function () {
      [[-46, -26], [-26, -26], [-6, -26], [-36, -42], [-16, -42], [-26, -57]].forEach(function (a) { disc(c, a[0], a[1], 10.5, '#9a5f34'); disc(c, a[0], a[1], 8, '#f0c08a'); disc(c, a[0], a[1], 3.4, '#d99a5c'); }); box(c, -62, -16, 78, 9, 3, '#4a4f75'); box(c, 14, -58, 44, 50, 11, '#e8503f'); path(c, 'M28 -51 H46 Q53 -41 54 -31 H28Z', '#a9e2fa'); box(c, 50, -22, 11, 8, 3, '#ffe28a'); c.fillStyle = '#b93430'; c.fillRect(14, -18, 44, 7);
      [-44, -20, 38].forEach(function (q) { disc(c, q, -6, 11.5, '#2c2f48'); disc(c, q, -6, 5, '#d5dcf0'); });
    });
  }
  var flakes = []; (function () { var r = S.rand(21); for (var i = 0; i < 60; i++) flakes.push([r(0, 1), r(0, 1), r(1.3, 3.6), r(18, 46), r(0, 6)]); })();
  function live(c, w, h, t, s) {
    if (s === 'title') { var R = road(w, h), sp = w + 200; truck(c, (t * 42 + w * 0.56) % sp - 100, R.y - 2, w > 700 ? 1.15 : 0.95, t); }
    for (var q = 0; q < flakes.length; q++) { var F = flakes[q]; disc(c, ((F[0] * w + Math.sin(t * 0.6 + F[4]) * 22) % w + w) % w, (F[1] * h + t * F[3]) % h, F[2], 'rgba(255,255,255,.9)'); }
  }
  S.mount({ still: still, live: live, scene: at });
  window.IceArt = { backdrop: backdrop, stones: stones, cap: cap };
})();
