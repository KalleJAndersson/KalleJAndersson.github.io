/* Kernel Panic: the look. Four boards (cinema foyer, kitchen, fairground, drive-in at night) and corn cobs. Used by shared/mazekit/paint.js. */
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

  function star4(c, x, y, r) { c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill(); }
  // room: the wall, from top to bottom; rim: the frame; floor: the two tiles; bits(c, w, h): what lies about outside; mark: on every tile
  var LOOK = {
    foyer: { room: ['#5a1f46', '#3a1430', '#220c22'], rim: ['#7a1a22', '#ffc94a'], floor: ['#a8323f', '#b83c48'],
      bits: function (c, w, h) { c.globalAlpha = 0.12; for (var i = 0; i < 46; i++) pop(c, A.rnd(i) * w, A.rnd(i + 70) * h, 5 + A.rnd(i + 9) * 8, i); c.globalAlpha = 1; },
      mark: function (c, x, y, s) { c.fillStyle = 'rgba(255,205,110,.17)'; star4(c, x, y, s * 0.2); } },
    kitchen: { room: ['#2f8f83', '#1f6d68', '#134a4c'], rim: ['#0f3d40', '#e8f3ee'], floor: ['#efe6d2', '#cfdcd2'],
      bits: function (c, w, h) { c.strokeStyle = 'rgba(255,255,255,.09)'; c.lineWidth = 2; for (var y = 0, r = 0; y < h; y += 34, r++) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (var x = r % 2 ? 0 : 34; x < w; x += 68) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 34); c.stroke(); } } } },
    fair: { room: ['#4d3aa8', '#8a3f9e', '#e0725f'], rim: ['#5a2a6e', '#ffe27a'], floor: ['#7cbf5e', '#72b455'],
      bits: function (c, w, h) { for (var i = 0; i < 40; i++) A.D(c, A.rnd(i) * w, A.rnd(i + 90) * h, 1.5 + A.rnd(i + 4) * 3, ['rgba(255,226,122,.5)', 'rgba(255,255,255,.35)', 'rgba(255,133,207,.5)'][i % 3]); },
      mark: function (c, x, y, s, i) { if (A.rnd(i) < 0.35) { c.strokeStyle = 'rgba(40,110,40,.4)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - s * 0.1, y + s * 0.1); c.lineTo(x - s * 0.13, y - s * 0.06); c.moveTo(x, y + s * 0.1); c.lineTo(x + s * 0.02, y - s * 0.1); c.stroke(); } } },
    drivein: { room: ['#10183f', '#1b2350', '#0c1130'], rim: ['#0a0e26', '#6f7bb8'], floor: ['#4b5170', '#464c6a'],
      bits: function (c, w, h) { for (var i = 0; i < 60; i++) A.D(c, A.rnd(i) * w, A.rnd(i + 90) * h, 0.7 + A.rnd(i + 4) * 1.4, 'rgba(255,255,255,.6)'); },
      mark: function (c, x, y, s, i) { if (((i / M.W) | 0) % 2 === 0) return; c.fillStyle = 'rgba(255,255,255,.28)'; if (i % M.W % 2 === 0) c.fillRect(x - s * 0.04, y - s / 2, s * 0.08, s); } }
  };
  function look(place) { return LOOK[place] || LOOK.foyer; }
  // Where the walkway came from, to round off its corners.
  function belt(c, d, x, y, s, time) {
    var D = M.DIRS[d], step = (time * M.BELT) % 0.5;
    c.save(); c.beginPath(); c.rect(x - s / 2, y - s / 2, s + 0.5, s + 0.5); c.clip(); c.translate(x, y); c.rotate(Math.atan2(D[1], D[0]));
    c.fillStyle = '#3d4468'; c.fillRect(-s, -s, s * 2, s * 2); c.fillStyle = '#4c557f'; c.fillRect(-s, -s * 0.36, s * 2, s * 0.72);
    c.strokeStyle = '#ffd23f'; c.lineWidth = s * 0.09; c.lineCap = c.lineJoin = 'round';
    for (var k = -1.5; k < 1; k += 0.5) { var q = (k + step) * s; c.beginPath(); c.moveTo(q, -s * 0.17); c.lineTo(q + s * 0.15, 0); c.lineTo(q, s * 0.17); c.stroke(); }
    c.restore();
  }
  var night = null;
  function light(size) { return K.pic('light' + Math.round(size), size, size, function (c) { var r = size / 2, g = c.createRadialGradient(r, r, 0, r, r, r); g.addColorStop(0, '#000'); g.addColorStop(0.62, 'rgba(0,0,0,.95)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }, 1); }

  var CRATE = {
    foyer: { c: ['#1b7f86', '#35b9b4', '#5bd6cc', '#146a72', '#8fe8de'], top: function (c) { root.MazePaint.star(c, 0, -12, 24); } },
    kitchen: { c: ['#8a5429', '#b97a42', '#d79a5c', '#74431f', '#e8b67c'], top: function (c) {      // tomatoes
      [[-19, -20], [19, -20], [0, -4]].forEach(function (p) { A.D(c, p[0], p[1], 17, '#c92f2b'); A.D(c, p[0], p[1] - 1, 15, '#f0483e'); A.D(c, p[0] - 5, p[1] - 6, 4, 'rgba(255,255,255,.7)'); A.P(c, 'M' + (p[0] - 7) + ' ' + (p[1] - 11) + ' l7 4 l7 -4 l-3 8 h-8Z', '#3f9a45'); }); } },
    fair: { c: ['#c23a76', '#ff5f9e', '#ff8fbd', '#a32a60', '#ffd0e4'], top: function (c) {      // a target
      [[25, '#fff'], [18, '#e0333c'], [11, '#fff'], [5, '#e0333c']].forEach(function (r) { A.D(c, 0, -12, r[0], r[1]); }); } },
    drivein: { c: ['#3156a8', '#4f86e8', '#86b2ff', '#27468c', '#cfe0ff'], top: function (c) {      // an ice box
      A.P(c, 'M0 -34 V10 M-19 -23 L19 -1 M19 -23 L-19 -1', null, '#fff', 7); A.D(c, 0, -12, 6, '#fff'); } }
  };
  var PILLAR = {
    kitchen: function (c) {      // a big soup pot
      A.R(c, -54, -14, 14, 12, 5, '#6d7788'); A.R(c, 40, -14, 14, 12, 5, '#6d7788');
      A.P(c, 'M-43 -30 H43 V32 Q43 50 24 50 H-24 Q-43 50 -43 32Z', '#b9c3d1', '#55606f', 3); A.P(c, 'M16 -28 H42 V32 Q42 49 24 49 H16Z', 'rgba(50,60,90,.2)'); A.P(c, 'M-31 -14 V26', null, 'rgba(255,255,255,.75)', 7);
      A.O(c, 0, -31, 46, 16, '#55606f'); A.O(c, 0, -33, 44, 15, '#dfe6ee'); A.O(c, 0, -39, 32, 10, '#c5cfdb'); A.D(c, 0, -51, 9, '#e0333c'); A.O(c, -14, -41, 10, 3, '#fff');
    },
    fair: function (c, n) {      // a small striped tent
      var o = [['#e0333c', '#fff6e6'], ['#3d6fe0', '#fff6e6'], ['#8a4be0', '#ffe9a8']][n];
      A.P(c, 'M-40 -14 H40 V48 H-40Z', o[1], '#4a2a5a', 3); [-40, -8, 24].forEach(function (x) { A.R(c, x, -14, 16, 62, 0, o[0]); }); A.P(c, 'M-13 48 Q-12 8 0 0 Q12 8 13 48Z', '#4a2a5a');
      A.P(c, 'M0 -72 Q-14 -34 -50 -18 Q-46 -4 -34 -8 Q-24 0 -12 -8 Q0 0 12 -8 Q24 0 34 -8 Q46 -4 50 -18 Q14 -34 0 -72Z', o[0], '#4a2a5a', 3); A.P(c, 'M0 -70 Q-7 -34 -22 -7 Q-16 -4 -12 -8 Q0 0 12 -8 Q16 -4 22 -7 Q7 -34 0 -70Z', o[1]);
      A.P(c, 'M0 -70 V-88', null, '#4a2a5a', 4); A.P(c, 'M1 -89 L22 -82 L1 -75Z', '#ffd23f');
    },
    drivein: function (c, n) {      // a parked car, seen from the front
      var o = ['#e8534a', '#f2b632', '#3fb6a8'][n], d = root.MazePaint.dark(o, 0.6);
      A.R(c, -42, 28, 18, 22, 5, '#1a1c2c'); A.R(c, 24, 28, 18, 22, 5, '#1a1c2c');
      A.P(c, 'M-33 -14 L-25 -44 Q0 -53 25 -44 L33 -14Z', o, d, 3); A.P(c, 'M-26 -15 L-20 -38 Q0 -44 20 -38 L26 -15Z', '#9fd4f0'); A.P(c, 'M-15 -17 L-9 -38 L0 -40 L-6 -17Z', 'rgba(255,255,255,.55)');
      A.P(c, 'M-46 0 Q-44 -16 -30 -16 H30 Q44 -16 46 0 V34 Q46 40 40 40 H-40 Q-46 40 -46 34Z', o, d, 3); A.P(c, 'M-24 -7 Q0 -13 24 -7', null, 'rgba(255,255,255,.5)', 4);
      A.both(function (k) { A.D(c, k * 31, 8, 11, '#fff'); A.D(c, k * 31, 8, 8, '#ffe98a'); }); A.R(c, -17, 3, 34, 11, 5, d); A.R(c, -46, 24, 92, 9, 4, '#dfe3ee');
    }
  };

  root.Theme = {
    back: function (c, w, h, geo, place) {
      var s = geo.s, x0 = geo.ox - s / 2, y0 = geo.oy - s / 2, bw = M.W * s, bh = M.H * s, i, x, y, L = look(place);
      c.fillStyle = A.lin.apply(null, [c, 0, h].concat(L.room)); c.fillRect(0, 0, w, h); L.bits(c, w, h);
      A.R(c, x0 - 7, y0 - 7, bw + 14, bh + 14, 14, L.rim[0]); A.R(c, x0 - 4, y0 - 4, bw + 8, bh + 8, 11, L.rim[1]);
      A.R(c, x0, y0, bw, bh, 7, L.floor[0]);
      c.save(); K.box(c, x0, y0, bw, bh, 7); c.clip();
      for (i = 0; i < M.N; i++) {
        x = geo.ox + (i % M.W) * s; y = geo.oy + ((i / M.W) | 0) * s;
        if ((i % M.W + ((i / M.W) | 0)) % 2) { c.fillStyle = L.floor[1]; c.fillRect(x - s / 2, y - s / 2, s, s); }
        if (L.mark) L.mark(c, x, y, s, i);
      }
      c.restore();
    },
    ground: function (c, g, i, x, y, s, time) {
      var P = root.Rules.PLACES[g.place]; if (!P || g.t[i] === M.SOLID) return;
      if (P.belt[i] !== undefined) { belt(c, P.belt[i], x, y, s, g.ready > 0 ? 0 : time); return; }
      if (!P.hot[i]) return;
      A.put(c, A.unit('plate', 110, 110, s, function (q) { A.R(q, -47, -47, 94, 94, 14, '#59606e'); A.R(q, -43, -43, 86, 86, 11, '#2c3038'); [38, 27, 16].forEach(function (r, k) { A.ring(q, 0, 0, r, k % 2 ? '#ff9a2e' : '#ff5a2a', 7); }); A.D(q, 0, 0, 6, '#ffd23f'); }), x, y, 1);
      c.globalAlpha = 0.22 + 0.2 * Math.sin(time * 5 + i); A.D(c, x, y, s * 0.42, '#ffb03a'); c.globalAlpha = 1;
    },
    // The dark at the drive-in: holes of light round me, every cob and every pop.
    over: function (c, g, geo, me, off, time) {
      var dark = me >= 0 && g.P[me] && !g.P[me].out ? root.Rules.dark(g) : 0; if (dark <= 0) return;
      var s = geo.s, x0 = geo.ox - s * 0.5, y0 = geo.oy - s * 1.35, w = s * M.W, h = s * (M.H + 0.85), k = 0.5, p = g.P[me], o = off[me] || { x: 0, y: 0 };
      night = night || document.createElement('canvas'); var nw = Math.ceil(w * k), nh = Math.ceil(h * k); if (night.width !== nw || night.height !== nh) { night.width = nw; night.height = nh; }
      var q = night.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, nw, nh); q.fillStyle = 'rgba(8,10,32,' + 0.93 * dark + ')'; q.fillRect(0, s * 0.85 * k, nw, nh); q.globalCompositeOperation = 'destination-out';
      function hole(x, y, r) { var z = r * 2 * s * k; q.drawImage(light(Math.ceil(s * 3)), (geo.ox + x * s - x0) * k - z / 2, (geo.oy + y * s - y0) * k - z / 2, z, z); }
      hole(p.x + o.x, p.y + o.y - 0.2, 3.3);
      g.B.forEach(function (b) { hole(b.i % M.W + (b.ox || 0), ((b.i / M.W) | 0) + (b.oy || 0), 0.85 + Math.sin(time * 14 + b.i) * 0.08); });
      g.F.forEach(function (f) { f.cells.forEach(function (i) { hole(i % M.W, (i / M.W) | 0, 1.25); }); });
      c.drawImage(night, x0, y0, w, h);
    },
    pillar: function (c, place, n) {
      if (PILLAR[place]) { shade(c, 46); PILLAR[place](c, n); return; }
      // a striped bucket, full to the brim
      shade(c, 46);
      A.P(c, 'M-44 -34 L44 -34 L36 46 Q0 54 -36 46Z', '#fff6e6');
      [[-44, -26, -36, -21], [-9, 9, -7, 7], [26, 44, 21, 36]].forEach(function (p) { A.P(c, 'M' + p[0] + ' -34 L' + p[1] + ' -34 L' + p[3] + ' 48 L' + p[2] + ' 47Z', '#e0333c'); });
      A.P(c, 'M14 -34 L44 -34 L36 46 Q24 50 14 50Z', 'rgba(60,0,30,.16)');
      A.P(c, 'M-44 -34 L44 -34 L36 46 Q0 54 -36 46Z', null, '#8a1a26', 3);
      heap(c, [[-28, -44, 13], [28, -44, 13], [0, -48, 14], [-15, -56, 12], [15, -57, 12], [0, -38, 12], [-36, -37, 10], [36, -37, 10], [-18, -36, 11], [19, -36, 11]]);
    },
    crate: function (c, place) {      // a crate with something nice in it
      var o = CRATE[place] || CRATE.foyer; shade(c, 48);
      A.R(c, -46, -40, 92, 88, 10, o.c[0]); A.R(c, -46, -48, 92, 72, 10, o.c[1]); A.R(c, -38, -41, 76, 57, 7, o.c[2]);
      A.R(c, -46, 24, 92, 7, 2, o.c[3]); A.P(c, 'M-24 36 h48', null, o.c[4], 5);
      o.top(c);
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
