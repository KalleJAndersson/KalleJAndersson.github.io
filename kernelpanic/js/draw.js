/* Kernel Panic: the look. A cinema carpet, popcorn buckets, candy crates and corn cobs. Used by shared/mazekit/paint.js. */
(function (root) {
  'use strict';
  var K = root.PlayKit, A = root.Art, M = root.Maze;
  function pop(c, x, y, r, n) {      // one piece of popcorn
    A.D(c, x, y + r * 0.18, r * 1.12, '#c98a2c');
    [[-0.5, -0.1], [0.5, -0.15], [0, -0.5], [-0.15, 0.4], [0.4, 0.35]].forEach(function (p, i) { A.D(c, x + p[0] * r, y + p[1] * r, r * 0.6, i % 2 === n % 2 ? '#fff8e2' : '#ffedb8'); });
    A.D(c, x + r * 0.1, y + r * 0.05, r * 0.24, '#eeb040');
  }
  function heap(c, list) { list.forEach(function (p, i) { pop(c, p[0], p[1], p[2], i); }); }
  function shade(c, w) { A.O(c, 0, 48, w, 11, 'rgba(20,4,20,.35)'); }

  root.Theme = {
    back: function (c, w, h, geo) {
      var s = geo.s, x0 = geo.ox - s / 2, y0 = geo.oy - s / 2, bw = M.W * s, bh = M.H * s, i, x, y;
      c.fillStyle = A.lin(c, 0, h, '#5a1f46', '#3a1430', '#220c22'); c.fillRect(0, 0, w, h);
      for (i = 0; i < 46; i++) { x = A.rnd(i) * w; y = A.rnd(i + 70) * h; c.globalAlpha = 0.12; pop(c, x, y, 5 + A.rnd(i + 9) * 8, i); } c.globalAlpha = 1;
      A.R(c, x0 - 7, y0 - 7, bw + 14, bh + 14, 14, '#7a1a22'); A.R(c, x0 - 4, y0 - 4, bw + 8, bh + 8, 11, '#ffc94a');
      A.R(c, x0, y0, bw, bh, 7, '#a8323f');
      c.save(); K.box(c, x0, y0, bw, bh, 7); c.clip();
      for (i = 0; i < M.N; i++) {
        x = geo.ox + (i % M.W) * s; y = geo.oy + ((i / M.W) | 0) * s;
        if ((i % M.W + ((i / M.W) | 0)) % 2) { c.fillStyle = '#b83c48'; c.fillRect(x - s / 2, y - s / 2, s, s); }
        c.fillStyle = 'rgba(255,205,110,.17)'; c.beginPath(); c.moveTo(x, y - s * 0.2); c.quadraticCurveTo(x, y, x + s * 0.2, y); c.quadraticCurveTo(x, y, x, y + s * 0.2); c.quadraticCurveTo(x, y, x - s * 0.2, y); c.quadraticCurveTo(x, y, x, y - s * 0.2); c.fill();
      }
      c.restore();
    },
    pillar: function (c) {      // a striped bucket, full to the brim
      shade(c, 46);
      A.P(c, 'M-44 -34 L44 -34 L36 46 Q0 54 -36 46Z', '#fff6e6');
      [[-44, -26, -36, -21], [-9, 9, -7, 7], [26, 44, 21, 36]].forEach(function (p) { A.P(c, 'M' + p[0] + ' -34 L' + p[1] + ' -34 L' + p[3] + ' 48 L' + p[2] + ' 47Z', '#e0333c'); });
      A.P(c, 'M14 -34 L44 -34 L36 46 Q24 50 14 50Z', 'rgba(60,0,30,.16)');
      A.P(c, 'M-44 -34 L44 -34 L36 46 Q0 54 -36 46Z', null, '#8a1a26', 3);
      heap(c, [[-28, -44, 13], [28, -44, 13], [0, -48, 14], [-15, -56, 12], [15, -57, 12], [0, -38, 12], [-36, -37, 10], [36, -37, 10], [-18, -36, 11], [19, -36, 11]]);
    },
    crate: function (c) {      // a candy crate
      shade(c, 48);
      A.R(c, -46, -40, 92, 88, 10, '#1b7f86'); A.R(c, -46, -48, 92, 72, 10, '#35b9b4'); A.R(c, -38, -41, 76, 57, 7, '#5bd6cc');
      A.R(c, -46, 24, 92, 7, 2, '#146a72'); A.P(c, 'M-24 36 h48', null, '#8fe8de', 5);
      root.MazePaint.star(c, 0, -12, 24);
    },
    solid: function (c) {      // a giant soda cup that has come down
      shade(c, 47);
      A.P(c, 'M-42 -46 L42 -46 L33 46 Q0 54 -33 46Z', '#7b4dff', '#3f1fa8', 3); A.P(c, 'M12 -46 L42 -46 L33 46 Q22 50 12 50Z', 'rgba(20,0,80,.22)');
      A.O(c, 0, 2, 22, 22, '#fff'); A.O(c, 0, 2, 15, 15, '#ff5a7a'); A.R(c, -48, -58, 96, 15, 7, '#efe8ff'); A.R(c, -40, -68, 80, 13, 6, '#fff'); A.P(c, 'M10 -66 L20 -92 L36 -96', null, '#ff5a7a', 7);
    },
    soft: function (c, n) {
      var L = [[[-26, -20, 14], [20, -26, 14], [-4, -4, 15], [30, 8, 13], [-30, 16, 14], [4, 26, 15], [30, 32, 11]], [[-22, -26, 14], [8, -24, 13], [30, -14, 13], [-32, 4, 13], [0, 6, 16], [27, 20, 14], [-16, 30, 14]],
        [[0, -28, 15], [-28, -16, 13], [28, -10, 14], [-10, 6, 14], [16, 16, 13], [-28, 26, 14], [6, 34, 12], [34, 32, 10]], [[-18, -28, 13], [16, -28, 14], [-32, -4, 13], [4, -4, 15], [32, 8, 13], [-18, 20, 15], [14, 28, 14]]][n];
      A.O(c, 0, 14, 45, 34, 'rgba(60,8,20,.22)'); heap(c, L);
    },
    bomb: function (c, color) {
      c.rotate(0.35);
      A.P(c, 'M0 -46 C22 -40 28 -10 24 12 C20 34 10 42 0 42 C-10 42 -20 34 -24 12 C-28 -10 -22 -40 0 -46Z', '#ffc21f', '#a4620c', 4);
      for (var y = 0; y < 7; y++) for (var x = -2; x < 3; x++) { var wide = [0.45, 0.75, 0.95, 1, 1, 0.9, 0.7][y]; if (y === 0 && Math.abs(x) > 1) continue; A.O(c, x * 9 * wide, -34 + y * 11, 4.4, 5, (x + y) % 2 ? '#ffe27a' : '#ffad1f'); }
      A.P(c, 'M-2 46 C-36 44 -40 12 -30 -8 C-26 14 -14 26 -2 46Z', color, '#2a1230', 3); A.P(c, 'M2 46 C36 44 40 12 30 -8 C26 14 14 26 2 46Z', color, '#2a1230', 3);
      A.O(c, -9, -24, 4, 10, 'rgba(255,255,255,.75)', 0.2);
    },
    flame: function (c, x, y, s, k, f, i) {
      var a = 1 - k; c.globalAlpha = a; c.fillStyle = '#ffdf6a'; c.fillRect(x - s / 2, y - s / 2, s, s); c.globalAlpha = Math.min(1, a * 1.6);
      A.D(c, x, y, s * 0.42 * (0.6 + a * 0.5), '#fff7d0'); c.globalAlpha = 1;
      var p = A.unit('pop', 60, 60, s * 0.62, function (q) { pop(q, 0, 0, 24, 0); });
      for (var n = 0; n < 4; n++) { var r = A.rnd(i * 4 + n), q = A.rnd(i * 4 + n + 500); A.put(c, p, x + (r - 0.5) * s * 0.8, y + (q - 0.5) * s * 0.7 - Math.sin(k * 3.14) * s * (0.35 + r * 0.6), 0.8 + r * 0.5, (r - 0.5) * k * 12); }
    },
    pop: pop
  };
})(window);
