/* To Dye For: the look. A sunny dye yard seen from above: round vats, a big linen cloth that takes colour, baskets of yarn and balloons. Used by shared/mazekit/paint.js. */
(function (root) {
  'use strict';
  var K = root.PlayKit, A = root.Art, M = root.Maze, P = root.MazePaint;
  function shade(c, w) { A.O(c, 0, 48, w, 11, 'rgba(20,20,60,.25)'); }
  function balloon(c, color) {
    A.P(c, 'M0 40 L-8 50 L8 50Z', color, P.dark(color, 0.6), 3);
    A.P(c, 'M0 42 C-30 30 -38 4 -34 -14 C-28 -44 28 -44 34 -14 C38 4 30 30 0 42Z', color, P.dark(color, 0.6), 4);
    A.P(c, 'M-33 6 Q-16 -4 0 6 T33 6 C30 24 16 36 0 42 C-16 36 -30 24 -33 6Z', 'rgba(255,255,255,.22)');
    A.O(c, -14, -20, 7, 12, 'rgba(255,255,255,.8)', 0.5);
  }
  function splat(c, color, n) {      // a blot with drops round it
    n = n || 0;
    c.fillStyle = color; c.beginPath();
    for (var i = 0; i <= 40; i++) { var a = i / 40 * 6.2832, r = 30 + 9 * Math.sin(a * 5 + n) + 5 * Math.sin(a * 8 + n * 2); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill();
    for (i = 0; i < 5; i++) { a = i * 1.26 + n; A.D(c, Math.cos(a) * 45, Math.sin(a) * 45, 4 + A.rnd(i + n * 7) * 4, color); }
  }
  var DYES = ['#3a3f9f', '#c22f63', '#f0a81c', '#1f8f86', '#7a3a9f', '#e0552e', '#fdf3dc', '#8f2a3a'];
  function vat(c, x, y, r, color, n) {      // from straight above
    A.D(c, x + r * 0.05, y + r * 0.1, r * 1.04, 'rgba(110,40,10,.28)'); A.D(c, x, y, r, '#fbe3c2'); A.D(c, x, y, r * 0.87, '#b8683a'); A.D(c, x, y + r * 0.05, r * 0.8, color);
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = r * 0.07; c.lineCap = 'round'; c.beginPath(); var a = A.rnd(n) * 6; c.arc(x, y + r * 0.05, r * 0.52, a, a + 1.7); c.stroke(); c.beginPath(); c.arc(x, y + r * 0.05, r * 0.27, a + 2, a + 4); c.stroke();
  }
  root.Theme = {
    back: function (c, w, h, geo) {
      var s = geo.s, x0 = geo.ox - s / 2, y0 = geo.oy - s / 2, bw = M.W * s, bh = M.H * s, i, x, y, n = 0;
      c.fillStyle = A.lin(c, 0, h, '#f6cf94', '#eba763', '#d9824a'); c.fillRect(0, 0, w, h);
      // the vats, in rows like a honeycomb
      var r = Math.max(30, Math.min(50, w / 11)), dx = r * 2.25, dy = r * 1.98, row = 0;
      for (y = r * 0.4; y < h + r; y += dy, row++) for (x = row % 2 ? 0 : dx / 2; x < w + r; x += dx, n++) vat(c, x, y, r, DYES[(A.rnd(n * 3 + 1) * DYES.length) | 0], n);
      // the cloth: fringe at the sides, a pole at each end
      c.fillStyle = 'rgba(90,30,10,.3)'; K.box(c, x0 - 9, y0 - 6, bw + 18, bh + 24, 8); c.fill();
      c.strokeStyle = '#fff7e2'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); for (y = y0 + 3; y < y0 + bh; y += 6) { c.moveTo(x0, y); c.lineTo(x0 - 6, y + 2); c.moveTo(x0 + bw, y); c.lineTo(x0 + bw + 6, y + 2); } c.stroke();
      A.R(c, x0, y0, bw, bh, 0, '#fdf7e6');
      c.strokeStyle = 'rgba(190,160,110,.16)'; c.lineWidth = 1; c.beginPath(); for (y = y0 + 2; y < y0 + bh; y += 4) { c.moveTo(x0, y); c.lineTo(x0 + bw, y); } c.stroke();
      c.strokeStyle = 'rgba(176,130,80,.5)'; c.lineWidth = 1.4; c.setLineDash([s * 0.12, s * 0.13]); c.beginPath();      // stitches between the squares
      for (i = 1; i < M.W; i++) { c.moveTo(x0 + i * s, y0); c.lineTo(x0 + i * s, y0 + bh); } for (i = 1; i < M.H; i++) { c.moveTo(x0, y0 + i * s); c.lineTo(x0 + bw, y0 + i * s); } c.stroke(); c.setLineDash([]);
      [y0 - 5, y0 + bh + 5].forEach(function (q) { A.R(c, x0 - 12, q - 5, bw + 24, 11, 5, '#6b3a1c'); A.R(c, x0 - 12, q - 5, bw + 24, 5, 3, '#b87440'); for (i = 0; i <= M.W; i++) A.R(c, x0 + i * s - 2.5, q - 6, 5, 13, 2, '#fff1cf'); });
    },
    ground: function (c, g, i, x, y, s) {
      var by = g.paint[i], h = s / 2, col = i % M.W, row = (i / M.W) | 0; if (by < 0) return;
      function same(dx, dy) { var a = col + dx, b = row + dy; return a >= 0 && b >= 0 && a < M.W && b < M.H && g.paint[b * M.W + a] === by; }
      var u = same(0, -1), d = same(0, 1), l = same(-1, 0), r = same(1, 0), q = s * 0.36;
      K.box(c, x - h, y - h, s + 0.5, s + 0.5, [u || l ? 0 : q, u || r ? 0 : q, d || r ? 0 : q, d || l ? 0 : q]); c.fillStyle = P.COLORS[by]; c.fill();
      if ((col + row) % 2) { c.fillStyle = 'rgba(0,0,40,.07)'; c.fillRect(x - h, y - h, s, s); }
      if (A.rnd(i) > 0.5) { c.strokeStyle = 'rgba(255,255,255,.34)'; c.lineWidth = s * 0.07; c.beginPath(); c.arc(x, y, s * 0.27, 0, 6.2832); c.stroke(); K.oval(c, x, y, s * 0.09, s * 0.09, 'rgba(255,255,255,.34)'); }      // tie-dye rings
    },
    pillar: function (c, place, n) {      // a clay vat full of dye
      var o = ['#3a3f9f', '#c22f63', '#e08a14'][n || 0]; shade(c, 46);
      A.P(c, 'M-45 -30 Q-50 14 -30 44 Q0 56 30 44 Q50 14 45 -30Z', A.lin(c, -30, 50, '#f0a06a', '#b9572e'), '#74301a', 3);
      A.P(c, 'M20 -26 Q24 20 10 50 Q24 50 31 43 Q50 14 45 -30Z', 'rgba(90,25,10,.22)'); A.P(c, 'M-44 6 Q0 24 44 6', null, '#fff1cf', 5); A.P(c, 'M-32 -8 Q-34 12 -28 24', null, 'rgba(255,255,255,.4)', 6);
      A.O(c, 0, -31, 48, 19, '#74301a'); A.O(c, 0, -33, 46, 17, '#ffc79a'); A.O(c, 0, -32, 37, 12, P.dark(o, 0.7)); A.O(c, 0, -30, 35, 10, o); A.O(c, -12, -33, 12, 3, 'rgba(255,255,255,.55)');
      A.P(c, 'M26 -30 Q22 -12 28 2 Q34 6 36 -4 Q38 -18 36 -30Z', o);
    },
    crate: function (c) {      // a basket of yarn
      shade(c, 48);
      [[-22, -34, 18, '#fff3da'], [22, -34, 18, '#f7d9a8'], [0, -42, 19, '#ffffff']].forEach(function (q) { A.D(c, q[0], q[1], q[2] + 2, '#a8834e'); A.D(c, q[0], q[1], q[2], q[3]); A.P(c, 'M' + (q[0] - 13) + ' ' + (q[1] - 6) + ' q12 -10 24 -2 M' + (q[0] - 15) + ' ' + (q[1] + 2) + ' q14 -10 29 -2 M' + (q[0] - 8) + ' ' + (q[1] - 14) + ' q-6 14 2 26', null, 'rgba(150,105,50,.6)', 2.4); });
      A.P(c, 'M-47 -26 H47 L39 40 Q36 49 26 49 H-26 Q-36 49 -39 40Z', '#c98f45', '#7a4d1c', 3);
      for (var y = 0; y < 4; y++) for (var x = -4; x < 5; x++) if ((x + y) % 2) A.R(c, x * 9 - 5, -16 + y * 15, 10, 11, 4, '#e8b866');
      A.R(c, -50, -31, 100, 13, 6, '#7a4d1c'); A.R(c, -48, -30, 96, 9, 5, '#e8b866'); A.P(c, 'M-40 -30 l6 9 M-24 -30 l6 9 M-8 -30 l6 9 M8 -30 l6 9 M24 -30 l6 9', null, '#a8702c', 3);
    },
    hat: function (c) {      // a straw hat
      A.O(c, 0, 8, 37, 9, '#8a5a1c'); A.O(c, 0, 6, 36, 8, '#ffd98a'); A.P(c, 'M-20 6 Q-20 -18 0 -18 Q20 -18 20 6 Q0 12 -20 6Z', '#ffe3a3', '#8a5a1c', 2.5); A.P(c, 'M-20 0 Q0 7 20 0 V6 Q0 12 -20 6Z', '#d8433f');
    },
    solid: function (c) { root.Theme.pillar(c); }, soft: function () { /* not in this game */ },
    bomb: balloon, splat: splat,
    item: function (c, kind) {
      A.D(c, 0, 4, 40, 'rgba(20,20,60,.25)'); A.D(c, 0, 0, 39, '#2b2350'); A.D(c, 0, 0, 34, '#ffe27a');
      if (kind === 'bomb') A.at(c, 0, -2, 0.55, balloon, '#ff5a5f');
      else if (kind === 'power') { A.at(c, 0, 0, 0.62, splat, '#3d8bff'); A.P(c, 'M-10 0 H10 M0 -10 V10', null, '#fff', 6); }
      else { A.P(c, 'M-22 -8 L-8 -14 Q0 2 20 2 Q28 6 24 14 H-22Z', '#2fbf71', '#176b3e', 3); A.P(c, 'M-24 16 H26', null, '#fff', 6); A.P(c, 'M-34 -4 h-8 M-32 6 h-10', null, '#2b2350', 4); }
    },
    flame: function (c, x, y, s, k, f, i) {
      var col = P.COLORS[f.by], a = 1 - k, n;
      A.put(c, A.unit('sp' + f.by + i % 3, 120, 120, s, function (q) { splat(q, col, i % 3); }), x, y, 0.75 + Math.sin(Math.min(1, k * 1.4) * 3.14) * 0.6, i);
      c.globalAlpha = a * 0.75; A.D(c, x, y, s * 0.36 * a, '#fff'); c.globalAlpha = 1;
      for (n = 0; n < 3; n++) { var r = A.rnd(i * 3 + n), q = A.rnd(i * 3 + n + 400); A.D(c, x + (r - 0.5) * s * 1.1, y + (q - 0.5) * s * 0.6 - Math.sin(k * 3.14) * s * (0.4 + r * 0.5), s * 0.1 * (0.6 + q) * a, n ? col : '#fff'); }
    }
  };
})(window);
