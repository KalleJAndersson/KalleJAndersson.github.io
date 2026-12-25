/* To Dye For: the look. White tiles that take colour, paint tins, parcels and balloons. Used by shared/mazekit/paint.js. */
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
  root.Theme = {
    back: function (c, w, h, geo) {
      var s = geo.s, x0 = geo.ox - s / 2, y0 = geo.oy - s / 2, bw = M.W * s, bh = M.H * s, i;
      c.fillStyle = A.lin(c, 0, h, '#38b3bd', '#1f7f8c', '#155a72'); c.fillRect(0, 0, w, h);
      for (i = 0; i < 16; i++) { c.globalAlpha = 0.2; c.save(); c.translate(A.rnd(i) * w, (i + A.rnd(i + 40)) / 16 * h); var k = 0.4 + A.rnd(i + 80) * 0.9; c.scale(k, k); splat(c, P.COLORS[i % 6], i); c.restore(); } c.globalAlpha = 1;
      A.R(c, x0 - 7, y0 - 7, bw + 14, bh + 16, 14, '#0f4a60'); A.R(c, x0 - 5, y0 - 5, bw + 10, bh + 10, 12, '#fff'); A.R(c, x0, y0, bw, bh, 7, '#f4f1ea');
      for (i = 0; i < M.N; i++) if ((i % M.W + ((i / M.W) | 0)) % 2) { c.fillStyle = '#e9e5db'; c.fillRect(geo.ox + (i % M.W - 0.5) * s, geo.oy + (((i / M.W) | 0) - 0.5) * s, s, s); }
    },
    ground: function (c, g, i, x, y, s) {
      var by = g.paint[i], h = s / 2, col = i % M.W, row = (i / M.W) | 0; if (by < 0) return;
      function same(dx, dy) { var a = col + dx, b = row + dy; return a >= 0 && b >= 0 && a < M.W && b < M.H && g.paint[b * M.W + a] === by; }
      var u = same(0, -1), d = same(0, 1), l = same(-1, 0), r = same(1, 0), q = s * 0.36;
      K.box(c, x - h, y - h, s + 0.5, s + 0.5, [u || l ? 0 : q, u || r ? 0 : q, d || r ? 0 : q, d || l ? 0 : q]); c.fillStyle = P.COLORS[by]; c.fill();
      if ((col + row) % 2) { c.fillStyle = 'rgba(0,0,40,.07)'; c.fillRect(x - h, y - h, s, s); }
      if (A.rnd(i) > 0.45) { K.oval(c, x + (A.rnd(i + 3) - 0.5) * s * 0.5, y + (A.rnd(i + 5) - 0.5) * s * 0.5, s * 0.13, s * 0.06, 'rgba(255,255,255,.38)', -0.5); }
    },
    pillar: function (c) {      // a paint tin with a rainbow running over
      shade(c, 46);
      A.P(c, 'M-42 -36 V34 Q-42 48 0 50 Q42 48 42 34 V-36Z', A.lin(c, -36, 50, '#dfe6f2', '#a9b5cb'), '#59657f', 3); A.P(c, 'M18 -30 V49 Q42 46 42 34 V-36Z', 'rgba(40,50,90,.16)');
      A.R(c, -42, -4, 84, 28, 0, '#fff'); P.COLORS.forEach(function (o, i) { A.R(c, -36 + i * 12, 2, 12.4, 16, 0, o); });
      A.O(c, 0, -36, 44, 17, '#59657f'); A.O(c, 0, -37, 41, 15, '#cfd8e8'); A.O(c, 0, -36, 35, 11.5, '#a65bff');
      A.P(c, 'M-32 -34 Q-34 -8 -27 -8 Q-21 -8 -22 -28 Q-18 -14 -13 -16 Q-9 -18 -11 -26Z', '#a65bff'); A.O(c, -8, -39, 12, 3.5, 'rgba(255,255,255,.55)');
    },
    crate: function (c) {      // a parcel
      shade(c, 48);
      A.R(c, -46, -40, 92, 88, 7, '#b27a3e'); A.R(c, -46, -48, 92, 70, 7, '#e2ab69'); A.R(c, -40, -42, 80, 58, 4, '#eebb7c');
      A.R(c, -9, -48, 18, 70, 0, '#ff85cf'); A.R(c, -9, 22, 18, 26, 0, '#d45aa4'); A.R(c, -46, -22, 92, 16, 0, '#ff9ed8');
      A.P(c, 'M0 -16 C-30 -44 -34 -8 0 -14 C34 -8 30 -44 0 -16Z', '#fff', '#d45aa4', 3);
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
