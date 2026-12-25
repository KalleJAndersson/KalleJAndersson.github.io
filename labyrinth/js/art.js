/* The Labyrinth of Daedalus: a bright Cretan bay behind the page, and Asterion with his ball of thread on the title. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, oval = S.oval, disc = S.disc, path = S.path, lin = S.lin;
  function at() {
    var a = !document.getElementById('splash').classList.contains('hidden') ? 'title' : !document.getElementById('screen-room').classList.contains('hidden') ? 'room' : 'home';
    if (document.body.dataset.at !== a) document.body.dataset.at = a;
    return a;
  }
  function villa(c, x, y, k, o) {
    S.at(c, x, y, k, function () {
      box(c, -30, -44, 60, 46, 3, '#fffaf0'); c.fillStyle = 'rgba(60,110,190,.16)'; c.fillRect(12, -44, 18, 46);
      if (o % 2) { path(c, 'M-24 -43 A24 24 0 0 1 24 -43Z', '#2f86d0'); path(c, 'M-15 -50 A17 17 0 0 1 0 -62', null, '#8cc6f2', 4); path(c, 'M0 -66 V-78 M-5 -73 H5', null, '#2f86d0', 3); } else box(c, -34, -49, 68, 8, 3, '#e6dcc6');
      box(c, -8, -24, 16, 26, 8, '#2f86d0'); box(c, -24, -34, 10, 12, 4, '#2f86d0'); box(c, 14, -34, 10, 12, 4, '#2f86d0');
    });
  }
  function olive(c, x, y, k) { S.tree(c, x, y, k, '#c5d98a', '#93b25c', '#6c8f4a'); }
  function column(c, x, top, bottom, cw) {
    var i; box(c, x - cw * 0.72, bottom - cw * 0.4, cw * 1.44, cw * 0.4, 4, '#d9b98a'); path(c, 'M' + (x - cw * 0.42) + ' ' + top + ' L' + (x + cw * 0.42) + ' ' + top + ' L' + (x + cw * 0.36) + ' ' + (bottom - cw * 0.36) + ' L' + (x - cw * 0.36) + ' ' + (bottom - cw * 0.36) + 'Z', '#c9503a');
    c.fillStyle = 'rgba(255,190,140,.35)'; c.fillRect(x - cw * 0.3, top, cw * 0.14, bottom - top - cw * 0.36); c.fillStyle = 'rgba(90,20,40,.22)'; c.fillRect(x + cw * 0.12, top, cw * 0.22, bottom - top - cw * 0.36);
    box(c, x - cw * 0.62, top - cw * 0.2, cw * 1.24, cw * 0.44, cw * 0.2, '#2c3f78'); box(c, x - cw * 0.72, top - cw * 0.44, cw * 1.44, cw * 0.28, 4, '#f7e3bb');
  }
  function still(c, w, h, s) {
    var i, r = S.rand(12), y = s === 'title' ? h * 0.42 : h * 0.3;
    if (s === 'room') {   // inside: a warm stone wall, lit from the middle
      c.fillStyle = '#8a5648'; c.fillRect(0, 0, w, h);
      for (var row = 0; row < h / 46 + 1; row++) for (i = -1; i < w / 92 + 1; i++) box(c, i * 92 + (row % 2) * 46, row * 46, 88, 42, 7, ['#a4695a', '#9a6152', '#ad7261', '#955c4f'][Math.floor(r(0, 4))]);
      S.glow(c, w / 2, h * 0.45, Math.max(w, h) * 0.75, '255,205,130', 0.42);
      var cw = Math.max(30, Math.min(64, w * 0.1)); if (w > 700) [0.06, 0.22, 0.78, 0.94].forEach(function (a) { column(c, w * a, 70, h, cw); });
      box(c, -5, 0, w + 10, 16, 0, '#f7e3bb'); c.fillStyle = '#2c3f78'; c.fillRect(0, 16, w, 8);
      return;
    }
    c.fillStyle = lin(c, 0, y, ['#4aa8ea', '#a5dcf5', '#fff0cc']); c.fillRect(0, 0, w, h);
    S.glow(c, w * 0.16, h * 0.1, 170, '255,240,180', 0.9); disc(c, w * 0.16, h * 0.1, 32, '#ffe27a');
    [[0.72, 0.07, 0.75], [0.4, 0.27, 0.55], [0.93, 0.22, 0.65]].forEach(function (a) { S.cloud(c, w * a[0], h * a[1], a[2], '#fff', '#d3ecf8'); });
    S.hills(c, w, h, y - 24, 60, 230, '#a9b7dc', 3); S.hills(c, w, h, y - 6, 26, 170, '#8fa6d2', 6);
    c.fillStyle = lin(c, y, h, ['#4cc8dc', '#1f94c4', '#15689f']); c.fillRect(0, y, w, h);
    for (i = 0; i < 30; i++) { var wx = r(0, w), wy = y + 10 + r(0, 1) * h * 0.4; path(c, 'M' + wx + ' ' + wy + ' q12 -6 24 0 t24 0', null, 'rgba(255,255,255,.35)', 3); }
    // the shore with the white village
    var g = y + h * (s === 'title' ? 0.1 : 0.16), left = Math.min(w * 0.36, 330);
    path(c, 'M-10 ' + (g + 60) + ' Q0 ' + (g - 46) + ' ' + left * 0.55 + ' ' + (g - 26) + ' Q' + left + ' ' + (g - 4) + ' ' + left * 1.15 + ' ' + (g + 60) + 'Z', '#f0d59a'); path(c, 'M-10 ' + (g + 60) + ' Q0 ' + (g - 60) + ' ' + left * 0.5 + ' ' + (g - 36) + ' Q' + left * 0.9 + ' ' + (g - 14) + ' ' + left + ' ' + (g + 60) + 'Z', '#b9cc76');
    villa(c, left * 0.18, g - 36, 0.72, 1); villa(c, left * 0.5, g - 26, 0.62, 2); villa(c, left * 0.75, g - 8, 0.56, 1); olive(c, left * 0.33, g - 22, 0.5); olive(c, left * 0.93, g + 14, 0.5);
    if (s !== 'title') { S.hills(c, w, h, h * 0.9, 34, 240, '#b9cc76', 9); S.hills(c, w, h, h * 0.96, 24, 180, '#9fb860', 2); olive(c, w * 0.05, h * 0.95, 1); olive(c, w * 0.95, h * 0.94, 1.15); return; }
    // the gate of the labyrinth
    var k = gate(w, h), x = w / 2, top = h * 0.41, ground = h * 0.83, half = 150 * k;
    c.fillStyle = lin(c, h * 0.76, h, ['#f3dba6', '#dcb679']); path(c, 'M-10 ' + h * 0.8 + ' Q' + x + ' ' + h * 0.73 + ' ' + (w + 10) + ' ' + h * 0.8 + ' V' + (h + 10) + ' H-10Z', '#efd29a');
    for (i = 0; i < 16; i++) oval(c, r(0, w), h * 0.85 + r(0, 1) * h * 0.14, r(4, 11), r(2, 5), '#d6b077');
    olive(c, x - half - 74 * k, ground - 10, 1.15 * k); olive(c, x + half + 74 * k, ground - 4, 1.25 * k); if (w > 900) { olive(c, w * 0.1, h * 0.84, 1.3); olive(c, w * 0.9, h * 0.85, 1.4); olive(c, w * 0.22, h * 0.8, 0.9); }
    box(c, x - half, top, half * 2, ground - top, 6, '#f3d9a8'); c.save(); c.beginPath(); c.rect(x - half, top, half * 2, ground - top); c.clip(); for (i = 0; i < 12; i++) for (var j = -1; j < 7; j++) box(c, x - half + j * 54 * k + (i % 2) * 27 * k, top + i * 32 * k, 51 * k, 29 * k, 5, ['#f6e0b4', '#edd09b', '#f3d9a8'][Math.floor(r(0, 3))]); c.restore();
    path(c, 'M' + (x - 84 * k) + ' ' + ground + ' V' + (top + 120 * k) + ' A84 84 0 0 1 ' + (x + 84 * k) + ' ' + (top + 120 * k) + ' V' + ground + 'Z', '#402448'); path(c, 'M' + (x - 50 * k) + ' ' + ground + ' V' + (top + 134 * k) + ' H' + (x + 50 * k) + ' V' + ground + 'Z', '#5c3358');
    column(c, x - 112 * k, top + 38 * k, ground + 4, 44 * k); column(c, x + 112 * k, top + 38 * k, ground + 4, 44 * k);
    box(c, x - half - 14 * k, top - 22 * k, half * 2 + 28 * k, 40 * k, 7, '#f7e3bb'); box(c, x - half - 4 * k, top - 14 * k, half * 2 + 8 * k, 24 * k, 4, '#2c3f78');
    for (i = -4; i <= 4; i++) path(c, 'M' + (x + i * 32 * k - 11 * k) + ' ' + (top + 5 * k) + ' v' + -13 * k + ' h' + 20 * k + ' v' + 9 * k + ' h' + -11 * k + ' v' + -4 * k, null, '#ffd257', 3 * k);
  }
  function gate(w, h) { return Math.min(w / 372, h / 760, 1.2); }
  // Asterion: a friendly calf with short horns.
  function asterion(c, x, y, k, t) {
    c.save(); c.translate(x, y); c.scale(k, k); var b = Math.sin(t * 2) * 2.5;
    path(c, 'M-46 78 Q-50 22 0 20 Q50 22 46 78Z', '#2f86d0'); path(c, 'M-30 27 Q0 50 32 27 L24 78 L-8 78Z', '#fffaf0'); 
    c.translate(0, b); c.rotate(Math.sin(t * 1.1) * 0.05);
    [-1, 1].forEach(function (s) { c.save(); c.scale(s, 1); path(c, 'M26 -62 Q52 -62 54 -92 Q38 -84 20 -78Z', '#fff0cf'); path(c, 'M44 -72 Q52 -78 54 -92 Q46 -88 38 -84Z', '#d9b27a'); c.save(); c.translate(46, -40); c.rotate(0.35 + Math.sin(t * 3 + s) * 0.08); oval(c, 14, 0, 21, 12, '#7a452c'); oval(c, 15, 1, 13, 6.5, '#f3a48f'); c.restore(); c.restore(); });
    oval(c, 0, -30, 47, 46, '#9c5c38'); oval(c, 0, -62, 25, 15, '#7a452c'); disc(c, -11, -72, 10, '#7a452c'); disc(c, 9, -75, 11, '#7a452c'); oval(c, 0, -8, 35, 25, '#f6d3ae'); oval(c, -12, -11, 4, 5.5, '#8a4a3a'); oval(c, 12, -11, 4, 5.5, '#8a4a3a'); path(c, 'M-13 2 Q0 13 13 2', null, '#5a2c26', 3.6);
    [-1, 1].forEach(function (s) { if (t % 4.2 < 0.14) path(c, 'M' + (s * 20 - 7) + ' -36 q7 5 14 0', null, '#2b1d2e', 3.5); else { oval(c, s * 20, -36, 7.5, 9.5, '#2b1d2e'); disc(c, s * 20 - 2.4, -39.6, 3, '#fff'); } oval(c, s * 34, -20, 7, 4.5, 'rgba(255,110,110,.45)'); });
    c.restore();
  }
  function live(c, w, h, t, s) {
    if (s !== 'title') return;
    var k = gate(w, h), x = w / 2, ground = h * 0.83, i;
    asterion(c, x, ground - 74 * k, 1.02 * k, t);
    // the red thread runs from his ball of wool out of the picture
    var bx = x + 34 * k, by = ground + 8 * k, wave = Math.sin(t * 1.4) * 5;
    path(c, 'M' + bx + ' ' + (by + 12 * k) + ' C' + (bx + 70 * k) + ' ' + (by + 44 * k + wave) + ' ' + (x - 90 * k) + ' ' + (by + 20 * k - wave) + ' ' + (x - 120 * k) + ' ' + (by + 52 * k) + ' S' + (x - 60 * k) + ' ' + (h - 20) + ' ' + (x - 175 * k) + ' ' + (h + 12), null, '#c3202e', 8 * k);
    path(c, 'M' + bx + ' ' + (by + 11 * k) + ' C' + (bx + 70 * k) + ' ' + (by + 43 * k + wave) + ' ' + (x - 90 * k) + ' ' + (by + 19 * k - wave) + ' ' + (x - 120 * k) + ' ' + (by + 51 * k) + ' S' + (x - 60 * k) + ' ' + (h - 21) + ' ' + (x - 175 * k) + ' ' + (h + 11), null, '#f0454c', 4.5 * k);
    c.save(); c.translate(bx, by - 8 * k); c.scale(k, k); c.rotate(Math.sin(t * 1.4) * 0.12); disc(c, 0, 0, 25, '#c3202e'); disc(c, 0, -2, 23, '#f0454c'); path(c, 'M-20 -8 Q0 -24 18 -12 M-22 2 Q0 -16 22 -2 M-18 12 Q2 -6 20 10 M-8 -22 Q12 0 2 21', null, '#ff8a84', 3.2); c.restore();
    [-1, 1].forEach(function (q) { oval(c, x + 6 * k + q * 34 * k, ground - 18 * k, 12 * k, 9 * k, '#7a452c'); });
    // gulls and a boat
    for (i = 0; i < 3; i++) { var gx = ((t * 16 + i * 170) % (w + 80)) - 40, gy = h * (0.3 + i * 0.03), f = Math.sin(t * 6 + i * 2) * 5; path(c, 'M' + (gx - 13) + ' ' + (gy - f) + ' Q' + (gx - 5) + ' ' + (gy - 7) + ' ' + gx + ' ' + gy + ' Q' + (gx + 5) + ' ' + (gy - 7) + ' ' + (gx + 13) + ' ' + (gy - f), null, '#fff', 3.5); }
  }
  Scenery.mount({ still: still, live: live, scene: at });
})();
