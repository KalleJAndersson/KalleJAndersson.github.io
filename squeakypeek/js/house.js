/* Squeaky Peek and its two party games: the house front behind every screen, with a window cleaner, painted with shared/scenery.js.
 * The start screen is #title or #home. body.night turns the lights down. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, oval = S.oval, disc = S.disc, path = S.path, lin = S.lin;
  var start = document.getElementById('title') || document.getElementById('home');
  function at() { var a = start.classList.contains('hidden') ? 'in' : 'home'; if (document.body.dataset.at !== a) document.body.dataset.at = a; return document.body.classList.contains('night') ? 'night' : a; }
  function roof(h, s) { return s === 'home' ? h * 0.2 : h * 0.08; }
  var WHO = ['👵', '👨', '👧', '👴', '👩', '👦'];
  function pane(c, x, y, w, h, i, who) {
    box(c, x - 9, y - 9, w + 18, h + 18, 16, '#fffaf0'); c.save(); box(c, x, y, w, h, 10, null); c.clip(); c.fillStyle = lin(c, y, y + h, [['#ffe6b0', '#ffc98a'], ['#cdeefb', '#93d3f0'], ['#e6d6ff', '#bda2ee']][i % 3]); c.fillRect(x, y, w, h);
    if (who && Toons.has(who)) Toons.person(c, who, x + w / 2, y + h * 1.3, h * 0.98); path(c, 'M' + x + ' ' + y + ' h' + w * 0.26 + ' q0 ' + h * 0.4 + ' ' + -w * 0.26 + ' ' + h * 0.6 + 'Z M' + (x + w) + ' ' + y + ' h' + -w * 0.26 + ' q0 ' + h * 0.4 + ' ' + w * 0.26 + ' ' + h * 0.6 + 'Z', ['#ff8f7a', '#ffd257', '#7fd0b4'][i % 3]);
    if (i % 2) { c.fillStyle = 'rgba(190,165,130,.42)'; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(255,255,255,.35)'; c.save(); c.translate(x + w * 0.4, y); c.rotate(0.35); c.fillRect(0, -20, w * 0.26, h * 1.5); c.restore(); } c.restore();
    box(c, x - 16, y + h + 5, w + 32, 13, 5, '#fff'); for (var k = 0; k < 4; k++) { var fx = x + 8 + k * (w - 16) / 3; disc(c, fx, y + h - 1, 11, '#5fb558'); disc(c, fx, y + h - 7, 6, ['#ff7f9f', '#ffd257', '#fff'][(k + i) % 3]); } box(c, x - 4, y + h + 2, w + 8, 15, 5, '#c9673f');
  }
  function still(c, w, h, s) {
    var y = roof(h, s), r = S.rand(6), i, j; c.fillStyle = lin(c, 0, y + 30, ['#57bdf0', '#c8eefa']); c.fillRect(0, 0, w, y + 40); S.glow(c, w * 0.12, h * 0.05, 120, '255,240,180', 0.9); disc(c, w * 0.12, h * 0.05, 26, '#ffe07a'); S.cloud(c, w * 0.72, h * 0.1, 0.8); S.cloud(c, w * 0.3, h * 0.15, 0.5);
    c.fillStyle = '#ffb48c'; c.fillRect(0, y, w, h - y); c.fillStyle = 'rgba(210,90,60,.16)'; for (j = 0; j < (h - y) / 26; j++) for (i = 0; i < w / 90 + 1; i++) if (r(0, 1) > 0.62) box(c, i * 90 + (j % 2 ? 0 : 44) - 30, y + 34 + j * 26, 38, 15, 5, 'rgba(210,90,60,.18)');
    for (i = 0; i < w / 34 + 1; i++) { path(c, 'M' + (i * 34 - 17) + ' ' + (y - 4) + ' h34 v18 a17 13 0 0 1 -34 0Z', i % 2 ? '#e8604c' : '#fffaf0'); } box(c, -5, y - 16, w + 10, 16, 0, '#c94a3c');
    if (w > 900) { var ww = Math.min(150, w * 0.115), hh = ww * 1.18, n = 0; [0.085, 0.225, 0.775, 0.915].forEach(function (q, col) { for (var v = y + 62; v + hh < h - 30; v += hh + 62) pane(c, w * q - ww / 2, v, ww, hh, n + col, WHO[n++ % WHO.length]); }); }
    else if (s === 'home') [[-0.06, 0.4], [0.92, 0.36], [-0.04, 0.66], [0.9, 0.7]].forEach(function (a, k) { pane(c, w * a[0], h * a[1], 62, 78, k, null); });
    if (s === 'night') { c.fillStyle = 'rgba(28,26,84,.66)'; c.fillRect(0, 0, w, h); disc(c, w * 0.82, h * 0.045, 18, '#fff3c4'); }
  }
  function live(c, w, h, t, s) {
    if (w <= 900) { if (s === 'home') return; }
    if (w > 900) { var y = h * 0.5 + Math.sin(t * 0.35) * h * 0.2, x = w * 0.705, k = 1; path(c, 'M' + (x - 44) + ' ' + roof(h, s) + ' V' + (y + 6) + ' M' + (x + 44) + ' ' + roof(h, s) + ' V' + (y + 6), null, '#6a4a5c', 3); Toons.person(c, '🧔', x, y + 12, 104 * k, { mood: 'happy' }); box(c, x - 56, y - 20, 112, 34, 8, '#ffd257'); box(c, x - 56, y - 20, 112, 9, 5, '#fff0b0'); var a = Math.sin(t * 4) * 12; path(c, 'M' + (x + 26) + ' ' + (y - 34) + ' L' + (x + 48 + a * 0.3) + ' ' + (y - 66 + a), null, '#8a93b5', 6); box(c, x + 34 + a * 0.3, y - 76 + a, 34, 11, 5, '#4fb8e8'); }
  }
  S.mount({ still: still, live: live, scene: at });
})();
