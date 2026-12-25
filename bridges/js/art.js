/* The Lamplighter of Königsberg: the snowy river town behind the page, and the lamplighter on the title. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, oval = S.oval, disc = S.disc, path = S.path, lin = S.lin;
  function at() {
    var a = !document.getElementById('splash').classList.contains('hidden') ? 'title' : !document.getElementById('screen-walk').classList.contains('hidden') ? 'walk' : 'town';
    if (document.body.dataset.at !== a) document.body.dataset.at = a;
    return a;
  }
  var WALLS = ['#c8604e', '#e0a04a', '#7f9ed0', '#d98b5e', '#9b7cc4', '#5fa59b'];
  // One house standing on y; o picks its colour, roof and windows.
  function house(c, x, y, w, h, o) {
    var i, j, wall = WALLS[o % WALLS.length], roof = w * 0.62;
    box(c, x, y - h, w, h, 3, wall); c.fillStyle = 'rgba(20,20,70,.26)'; c.fillRect(x + w * 0.72, y - h, w * 0.28, h);
    if (o % 3 === 1) { path(c, 'M' + x + ' ' + (y - h) + ' h' + w * 0.18 + ' v' + -roof * 0.45 + ' h' + w * 0.18 + ' v' + -roof * 0.35 + ' h' + w * 0.28 + ' v' + roof * 0.35 + ' h' + w * 0.18 + ' v' + roof * 0.45 + ' h' + w * 0.18 + 'Z', wall); [[0, 0.02, 0.18], [0.18, 0.47, 0.18], [0.36, 0.82, 0.28], [0.64, 0.47, 0.18], [0.82, 0.02, 0.18]].forEach(function (a) { box(c, x + w * a[0] - 2, y - h - roof * a[1] - 5, w * a[2] + 4, 7, 3, '#f4f8ff'); }); }
    else { path(c, 'M' + (x - 5) + ' ' + (y - h + 3) + ' L' + (x + w / 2) + ' ' + (y - h - roof) + ' L' + (x + w + 5) + ' ' + (y - h + 3) + 'Z', '#6a3f5c'); path(c, 'M' + (x - 5) + ' ' + (y - h + 3) + ' L' + (x + w / 2) + ' ' + (y - h - roof) + ' L' + (x + w + 5) + ' ' + (y - h + 3) + ' q-5 5 -10 -2 q-7 6 -13 -5 L' + (x + w / 2) + ' ' + (y - h - roof + 15) + ' L' + (x + 14) + ' ' + (y - h - 6) + ' q-6 9 -12 5 Z', '#f4f8ff'); }
    for (j = 0; j < Math.floor(h / 30); j++) for (i = 0; i < 2; i++) { var on = (o * 7 + i * 3 + j * 5) % 4; box(c, x + w * (0.17 + i * 0.4), y - h + 10 + j * 30, w * 0.24, 16, 3, on ? '#ffd873' : '#3a3f70'); if (on) { c.fillStyle = 'rgba(120,60,20,.55)'; c.fillRect(x + w * (0.17 + i * 0.4) + w * 0.12 - 1, y - h + 10 + j * 30, 2, 16); } }
  }
  function row(c, w, y, k, seed) { var r = S.rand(seed), x = -20, i = seed; while (x < w + 20) { var hw = r(40, 60) * k; house(c, x, y, hw, r(48, 92) * k, i++); x += hw + 3 * k; } }
  function church(c, x, y, k) { S.at(c, x, y, k, function () { box(c, -20, -150, 40, 150, 2, '#a9553f'); c.fillStyle = 'rgba(20,20,70,.25)'; c.fillRect(6, -150, 14, 150); path(c, 'M-25 -148 L0 -232 L25 -148Z', '#4f7f86'); path(c, 'M-25 -148 L0 -232 L4 -205 L-8 -160Z', '#f4f8ff'); disc(c, 0, -122, 12, '#ffe9a8'); path(c, 'M0 -122 V-130 M0 -122 L6 -119', null, '#4a2c1a', 2.4); box(c, -6, -92, 12, 26, 6, '#ffd873'); box(c, -7, -30, 14, 30, 7, '#5a2f2a'); }); }

  function still(c, w, h, s) {
    var mx = w > 700 ? 0.83 : 0.86, my = w > 700 || s !== 'title' ? 0.13 : 0.31, y = s === 'title' ? h * 0.5 : s === 'town' ? h * 0.3 : h * 0.18, r = S.rand(5), i;
    c.fillStyle = lin(c, 0, y, ['#1c2466', '#4a4aa0', '#a56fb4', '#f0a58f']); c.fillRect(0, 0, w, h);
    for (i = 0; i < w * y / 5200; i++) disc(c, r(0, w), r(0, y * 0.75), r(0.8, 2), 'rgba(255,255,255,' + r(0.4, 0.95) + ')');
    S.glow(c, w * mx, h * my, 130, '255,240,200', 0.5); disc(c, w * mx, h * my, 26, '#fff3cf'); oval(c, w * mx - 8, h * my - 5, 5, 4, '#ecd9ae'); oval(c, w * mx + 8, h * my + 7, 7, 5, '#ecd9ae');
    c.globalAlpha = 0.45; row(c, w, y - 26, 0.62, 3); c.globalAlpha = 1;
    church(c, w * 0.2, y + 2, 0.85); row(c, w, y + 4, 0.95, 4);
    box(c, -10, y, w + 20, 16, 7, '#f4f8ff'); c.fillStyle = '#8f93c4'; c.fillRect(0, y + 12, w, 20); c.fillStyle = 'rgba(30,30,90,.25)'; for (i = 0; i < w / 30; i++) c.fillRect(i * 30 + (i % 2) * 4, y + 14, 2, 18);
    // the river with the light of the windows in it
    c.fillStyle = lin(c, y + 30, h, ['#46479c', '#2b3682', '#1a2260']); c.fillRect(0, y + 30, w, h);
    for (i = 0; i < w / 26; i++) { var wx = r(0, w); box(c, wx, y + 36, r(5, 11), r(20, Math.max(30, (h - y) * 0.28)), 5, 'rgba(255,208,110,' + r(0.08, 0.26) + ')'); }
    for (i = 0; i < 26; i++) { var vx = r(0, w), vy = y + 44 + r(0, 1) * (h - y - 40); path(c, 'M' + vx + ' ' + vy + ' q13 -6 26 0 t26 0', null, 'rgba(200,215,255,.2)', 3); }
    for (i = 0; i < 7; i++) { var k = r(0.5, 1.2); oval(c, r(0, w), y + 60 + r(0, 1) * (h - y), 42 * k, 9 * k, 'rgba(236,243,255,.5)'); }
    if (s === 'title') bridge(c, w, h);
  }
  // the bridge we stand on: three arches, and a lantern post over each pier
  function posts(w) { var n = w > 900 ? 6 : 4, a = []; for (var i = 0; i < n; i++) a.push(w * (i + 0.5) / n); return a; }
  function deck(w, h, x) { var t = (x / w - 0.5) * 2; return h * 0.765 + t * t * h * 0.045; }
  function bridge(c, w, h) {
    var p = posts(w), i, x, gap = p[1] - p[0], d = 'M-10 ' + deck(w, h, 0);
    for (x = 0; x <= w + 10; x += 20) d += ' L' + x + ' ' + deck(w, h, x);
    d += ' L' + (w + 10) + ' ' + h * 1.02 + ' L-10 ' + h * 1.02 + 'Z';
    path(c, d, '#a07b8f');
    c.save(); c.clip(new Path2D(d)); var r = S.rand(9); for (i = 0; i < h * 0.3 / 20; i++) for (x = -20; x < w + 40; x += 46) box(c, x + (i % 2) * 23, h * 0.765 + i * 20, 43, 17, 4, ['#b18a9c', '#a27d93', '#bd97a5'][Math.floor(r(0, 3))]); c.restore();
    for (i = -1; i < p.length; i++) { x = (i < 0 ? p[0] - gap : p[i]) + gap / 2; var top = deck(w, h, Math.min(w, Math.max(0, x))) + h * 0.075; path(c, 'M' + (x - gap * 0.36) + ' ' + (h + 9) + ' V' + (top + gap * 0.34) + ' A' + gap * 0.36 + ' ' + gap * 0.34 + ' 0 0 1 ' + (x + gap * 0.36) + ' ' + (top + gap * 0.34) + ' V' + (h + 9) + 'Z', '#232c78', '#d9b9bd', 7); }
    d = 'M-10 ' + deck(w, h, 0); for (x = 0; x <= w + 10; x += 20) d += ' L' + x + ' ' + deck(w, h, x); path(c, d, null, '#7d5f7c', 26); path(c, d.replace(/ (\d+\.?\d*)(?= L|$)/g, function (m, v) { return ' ' + (v - 9); }), null, '#f4f8ff', 13);
    p.forEach(function (px) { var py = deck(w, h, px) - 14; box(c, px - 4, py - 78, 8, 80, 3, '#2b2a55'); box(c, px - 9, py - 6, 18, 9, 3, '#2b2a55'); });
  }
  function lantern(c, x, y, on, t) {
    if (on > 0) S.glow(c, x, y, 62 + Math.sin(t * 5 + x) * 3, '255,205,90', 0.85 * on);
    path(c, 'M' + (x - 13) + ' ' + (y - 14) + ' h26 l-4 30 h-18Z', on > 0 ? '#ffe28a' : '#4a4f8c', '#2b2a55', 3.5); path(c, 'M' + (x - 17) + ' ' + (y - 13) + ' L' + x + ' ' + (y - 28) + ' L' + (x + 17) + ' ' + (y - 13) + 'Z', '#2b2a55');
    if (on > 0) path(c, 'M' + x + ' ' + (y - 8) + ' q8 10 0 18 q-8 -8 0 -18Z', '#ff9b2e');
  }
  function lamplighter(c, x, y, k, t, walk, flip) {
    c.save(); c.translate(x, y + (walk ? -Math.abs(Math.sin(t * 7)) * 4 * k : 0)); c.scale(flip ? -k : k, k);
    var l = walk ? Math.sin(t * 7) * 9 : 0; path(c, 'M-9 -20 L' + (-9 + l) + ' -2 M9 -20 L' + (9 - l) + ' -2', null, '#2b2a55', 12); oval(c, -6 + l, 0, 12, 6, '#1d1b40'); oval(c, 12 - l, 0, 12, 6, '#1d1b40');
    path(c, 'M-24 -20 Q-26 -66 0 -68 Q26 -66 24 -20 Q0 -10 -24 -20Z', '#2f8f8a'); path(c, 'M8 -66 Q27 -60 24 -20 L10 -17Z', 'rgba(10,40,70,.22)'); disc(c, 0, -44, 3, '#ffd873'); disc(c, 0, -31, 3, '#ffd873');
    path(c, 'M14 -52 L31 -58 M31 -58 L39 -148', null, '#8a5a34', 5); path(c, 'M12 -54 L30 -60', null, '#267570', 12); disc(c, 32, -61, 7, '#ffd2a8'); path(c, 'M39 -146 q9 -9 3 -20 q-12 9 -3 20Z', '#ffb33e'); path(c, 'M39 -147 q4 -5 2 -11 q-6 5 -2 11Z', '#fff2b8');
    disc(c, 0, -88, 27, '#ffd2a8'); path(c, 'M-24 -76 Q-20 -54 0 -54 Q20 -54 24 -76 Q12 -68 0 -73 Q-12 -68 -24 -76Z', '#fff'); S.face(c, 4, -90, 0.95, 'smile'); oval(c, 4, -80, 6, 5, '#f29a86');
    path(c, 'M-25 -64 Q0 -50 25 -64 L25 -54 Q0 -40 -25 -54Z', '#d8403c'); path(c, 'M-20 -58 L-30 -32 L-19 -31 L-10 -54Z', '#bf2f34');
    box(c, -33, -112, 66, 9, 4, '#23224a'); path(c, 'M-21 -110 L-23 -146 Q0 -153 23 -146 L21 -110Z', '#343269'); c.fillStyle = '#d8403c'; c.fillRect(-22, -119, 43, 8); oval(c, 0, -149, 23, 5, '#f4f8ff');
    c.restore();
  }
  var flakes = []; (function () { var r = S.rand(21); for (var i = 0; i < 70; i++) flakes.push([r(0, 1), r(0, 1), r(1.3, 3.6), r(18, 46), r(0, 6)]); })();
  function live(c, w, h, t, s) {
    if (s === 'title') {
      var p = posts(w), n = p.length, T = 2.1, u = (t + 3.4) % (T * (n + 2)), i, k = Math.min(1.25, h / 640);
      // the lamplighter walks from post to post and lights one after the other
      var here = Math.min(n, u / T), x = -40 + (w + 80) * 0 , a = Math.floor(here), f = here - a, stops = [-50].concat(p.map(function (v) { return v - 38 * k; }), [w + 80]), go = Math.min(1, f / 0.7);
      if (u >= T * (n + 1)) { a = n; go = 1; f = 1; } else if (u >= T * n) { a = n; f = (u - T * n) / T; go = f; }
      x = stops[a] + (stops[a + 1] - stops[a]) * go;
      p.forEach(function (px, j) { var lit = a > j || (a === j && f > 0.82) ? 1 : 0; lantern(c, px, deck(w, h, px) - 104, lit, t); });
      lamplighter(c, x, deck(w, h, Math.max(0, Math.min(w, x))) - 10, k, t, go < 1);
    }
    for (var q = 0; q < flakes.length; q++) { var F = flakes[q]; disc(c, ((F[0] * w + Math.sin(t * 0.6 + F[4]) * 22) % w + w) % w, (F[1] * h + t * F[3]) % h, F[2], 'rgba(255,255,255,.85)'); }
  }
  Scenery.mount({ still: still, live: live, scene: at });
})();
