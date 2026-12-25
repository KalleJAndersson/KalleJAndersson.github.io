/* One Plank Short: the canyon behind the start screen and the hills behind every bridge, painted with shared/scenery.js. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, oval = S.oval, disc = S.disc, path = S.path, lin = S.lin;
  function at() { var a = document.getElementById('home').classList.contains('hidden') ? 'in' : 'home'; if (document.body.dataset.at !== a) document.body.dataset.at = a; return a; }
  function far(c, w, y, k) { S.hills(c, w, y + 4, y - 70 * k, 46 * k, 230 * k, '#b6dfc4', 3); S.hills(c, w, y + 4, y - 34 * k, 30 * k, 190 * k, '#93d28a', 6); for (var i = 0; i < w / (62 * k); i++) S.tree(c, i * 66 * k + (i % 3) * 14 * k, y - 18 * k + (i % 2) * 8 * k, 0.42 * k); }
  function cliff(c, x, y, w, h, side) {
    c.fillStyle = '#b98058'; c.fillRect(x, y, w, h); var r = S.rand(5 + side); for (var i = 0; i < w * h / 2600; i++) { var a = r(x + 8, x + w - 8), b = r(y + 34, y + h), k = r(8, 17); oval(c, a, b, k, k * 0.6, 'rgba(110,60,50,.35)'); oval(c, a, b - 3, k * 0.85, k * 0.45, 'rgba(255,220,180,.32)'); }
    c.fillStyle = 'rgba(70,30,60,.13)'; c.fillRect(x, y + h * 0.4, w, h); c.fillStyle = '#7fcf58'; box(c, x - 14, y - 8, w + 28, 24, 12, '#7fcf58'); for (i = 0; i < w / 20 + 1; i++) disc(c, x + i * 20, y + 14, 8 + i % 3 * 2, '#7fcf58');
  }
  function G(w, h) { var gap = Math.min(w * 0.5, 460); return { y: h * 0.39, l: w / 2 - gap / 2, r: w / 2 + gap / 2, gap: gap }; }
  function still(c, w, h, s) {
    var y = s === 'home' ? h * 0.39 : h * 0.3; c.fillStyle = lin(c, 0, y, ['#57bdf0', '#bdeaf8', '#fff1cd']); c.fillRect(0, 0, w, h); S.glow(c, w * 0.86, h * 0.07, 140, '255,238,170', 0.9); disc(c, w * 0.86, h * 0.07, 30, '#ffe07a'); S.cloud(c, w * 0.14, h * 0.09, 0.75); S.cloud(c, w * 0.62, h * 0.2, 0.5); S.cloud(c, w * 0.95, h * 0.24, 0.6);
    far(c, w, y + 30, 1); if (s !== 'home') { c.fillStyle = lin(c, y, h, ['#93d28a', '#7cc46c']); c.fillRect(0, y + 28, w, h); return; }
    var g = G(w, h); c.fillStyle = lin(c, y, h, ['#a7dbe8', '#5f9fd0', '#4a6fb8']); c.fillRect(0, y + 26, w, h); cliff(c, -20, y, g.l + 20, h - y, 0); cliff(c, g.r, y, w - g.r + 20, h - y, 1); c.fillStyle = '#3fb6e6'; c.fillRect(g.l, h * 0.93, g.gap, h); c.fillStyle = 'rgba(255,255,255,.5)'; for (var i = 0; i < 6; i++) box(c, g.l + 12 + i * g.gap / 6, h * 0.95 + (i % 2) * 12, 26, 4, 2, 'rgba(255,255,255,.55)');
    // the bridge: every plank but one
    var n = 7, pw = (g.gap + 26) / n; for (i = 0; i < n; i++) { if (i === 4) continue; var x = g.l - 13 + i * pw; box(c, x + 2, y - 7, pw - 4, 17, 6, '#a8602c'); box(c, x + 2, y - 9, pw - 4, 14, 6, i % 2 ? '#f4c07a' : '#e8a95f'); disc(c, x + 9, y - 2, 2, '#8a4a20'); disc(c, x + pw - 9, y - 2, 2, '#8a4a20'); }
    path(c, 'M' + (g.l - 10) + ' ' + (y + 6) + ' L' + (g.l + g.gap * 0.28) + ' ' + (y + 6) + ' M' + (g.l + 2) + ' ' + (y + 60) + ' L' + (g.l + g.gap * 0.3) + ' ' + (y + 8) + ' M' + (g.r - 2) + ' ' + (y + 60) + ' L' + (g.r - g.gap * 0.22) + ' ' + (y + 8), null, '#a8602c', 9);
    path(c, 'M' + (g.r + 46) + ' ' + (y - 6) + ' V' + (y - 62), null, '#8a4a20', 6); path(c, 'M' + (g.r + 46) + ' ' + (y - 62) + ' L' + (g.r + 84) + ' ' + (y - 48) + ' L' + (g.r + 46) + ' ' + (y - 34) + 'Z', '#ffd257');
  }
  function live(c, w, h, t, s) {
    if (s !== 'home') return; var g = G(w, h), pw = (g.gap + 26) / 7, goal = g.l - 13 + pw * 3.6, x = Math.min(goal, g.l - 40 + (t % 9) * 42);
    var stop = x >= goal; Draw.walker(c, x, g.y - 9, 74, stop ? 0 : t, stop ? 'oh' : 'happy');
    if (stop) { var q = g.l - 13 + 4 * pw; c.globalAlpha = 0.5 + 0.5 * Math.sin(t * 4); c.setLineDash([9, 7]); path(c, 'M' + (q + 3) + ' ' + (g.y - 9) + ' h' + (pw - 6) + ' v15 h' + (6 - pw) + 'Z', null, '#fff', 3); c.setLineDash([]); c.globalAlpha = 1; }
  }
  // sky and hills behind a level, painted once per size, then copied
  function backdrop(g, x, y, w, h, s) { var p = S.pic('plank' + Math.round(w) + 'x' + Math.round(h), Math.ceil(w), Math.ceil(h), function (c) { c.translate(-w / 2, -h / 2); c.fillStyle = lin(c, 0, h * 0.5, ['#6cc8f3', '#d3f1fb', '#fff3d3']); c.fillRect(0, 0, w, h); S.cloud(c, w * 0.2, s * 0.9, s / 60); S.cloud(c, w * 0.72, s * 1.3, s / 80); far(c, w, s * 4.2, s / 34); c.fillStyle = '#93d28a'; c.fillRect(0, s * 4.2, w, h); }); S.put(g, p, x + w / 2, y + h / 2); }
  window.PlankArt = { backdrop: backdrop };
  addEventListener('load', function () { S.mount({ still: still, live: live, scene: at }); });
})();
