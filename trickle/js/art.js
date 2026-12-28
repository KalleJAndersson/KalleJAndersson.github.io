/* Trickle & Bloom: Granny Wren's garden (run-down first, one repair at a time), the greenhouse behind the page,
 * and the copper pipes. */
(function () {
  'use strict';
  var S = Scenery, P = S.path, O = S.oval, D = S.disc, Q = S.box, T = Toons, INK = S.INK;

  // ---------- the garden: a 400 x 250 drawing ----------
  function bee(c, x, y, k) { S.at(c, x, y, k, function () { O(c, -3, -7, 5, 7, 'rgba(230,248,255,.9)', -0.4); O(c, 4, -7, 5, 7, 'rgba(230,248,255,.9)', 0.4); O(c, 0, 0, 9, 6.5, '#ffc93a'); Q(c, -3, -6, 3, 12, 1, INK); Q(c, 3, -5.5, 2.6, 11, 1, INK); D(c, -7, -1, 1.4, INK); }); }
  function weeds(c, x, y, k) { S.at(c, x, y, k, function () { P(c, 'M0 0Q-4 -16 -14 -22M0 0Q0 -18 3 -30M0 0Q6 -12 16 -18M-3 0Q-14 -6 -20 -6M3 0Q12 -4 20 -5', null, '#8a8f4a', 3.4); O(c, -14, -23, 4, 3, '#a8764f'); O(c, 3, -32, 4.4, 5, '#a8764f'); O(c, 16, -19, 3.4, 3, '#a8764f'); }); }
  function cottage(c, whole) {
    S.at(c, 200, 118, 1, function () {
      O(c, 0, 2, 84, 9, 'rgba(30,60,30,.25)');
      Q(c, 34, -98, 17, 34, 2, '#b8705a'); Q(c, 31, -102, 23, 8, 2, '#96543f');
      Q(c, -62, -52, 124, 54, 4, S.lin(c, -52, 2, whole ? ['#fff6e0', '#f3dcb0'] : ['#e8dcc4', '#cdbd9c']));
      P(c, 'M-62 0V-50M-20 0V-50M20 0V-50M62 0V-50', null, '#9a6a3e', 5);
      P(c, 'M-82 -44Q-64 -52 -52 -88Q-48 -96 -38 -96H38Q48 -96 52 -88Q64 -52 82 -44Q40 -38 0 -44Q-40 -38 -82 -44Z', S.lin(c, -96, -40, whole ? ['#f0c46a', '#c98a3a'] : ['#c4b27a', '#8f7a4a']));
      for (var i = -5; i <= 5; i++) P(c, 'M' + i * 8 + ' -92Q' + i * 10 + ' -70 ' + i * 14 + ' -46', null, 'rgba(110,65,20,.3)', 2);
      P(c, 'M-50 -88Q0 -80 50 -88', null, 'rgba(255,240,190,.6)', 4);
      Q(c, -12, -36, 24, 37, 10, '#6b3f22'); Q(c, -9.5, -33, 19, 34, 8, whole ? '#3f9a8f' : '#7a8f86'); D(c, 5, -15, 2, '#ffd23f');
      [-41, 41].forEach(function (x) { Q(c, x - 12, -33, 24, 20, 3, '#fff'); Q(c, x - 9, -30, 18, 14, 2, whole ? '#ffe08a' : '#7f95a3'); P(c, 'M' + x + ' -31V-15M' + (x - 10) + ' -23H' + (x + 10), null, '#fff', 2.4); Q(c, x - 14, -13, 28, 6, 2, '#9a6a3e'); if (whole) [-9, -3, 3, 9].forEach(function (d, j) { D(c, x + d, -15, 4, j % 2 ? '#ff6a9a' : '#ffb0cc'); }); });
      if (!whole) { P(c, 'M46 -60l10 8M-54 -30l-6 8', null, 'rgba(70,50,30,.5)', 2); }
    });
  }
  var DO = {   // what each repair looks like: before (or nothing) and after
    path: function (c, ok) {
      var d = 'M190 119C186 150 214 168 200 196C192 214 176 230 168 252L246 252C246 232 250 214 240 194C230 172 216 150 212 119Z';
      P(c, d, ok ? '#e6cfa0' : '#a08a5e'); var r = S.rand(5), i;
      if (ok) for (i = 0; i < 44; i++) { var y = r(124, 248), m = 200 + Math.sin((y - 119) / 40) * 8 + (y > 190 ? (y - 190) * 0.06 : 0), s = 6 + (y - 119) * 0.2; O(c, m + r(-s, s), y, 3.6, 2.2, i % 2 ? '#fff0cc' : '#c9ab74'); }
      else [[196, 140], [214, 166], [208, 190], [190, 222], [226, 236], [214, 212]].forEach(function (q) { S.tuft(c, q[0], q[1], 0.6, '#7f9a4a'); });
    },
    roses: function (c, ok) {
      P(c, 'M42 168V116Q42 84 66 84Q90 84 90 116V168', null, ok ? '#fff' : '#a08a6a', 6);
      if (ok) { [[42, 160], [40, 140], [43, 120], [50, 98], [66, 86], [82, 98], [89, 120], [92, 140], [89, 160]].forEach(function (q) { D(c, q[0], q[1], 11, '#4fa345'); }); [[38, 154], [47, 144], [38, 130], [48, 114], [46, 100], [60, 88], [73, 84], [84, 96], [94, 110], [85, 124], [95, 138], [87, 150], [93, 162]].forEach(function (q, i) { D(c, q[0], q[1], 5.6, i % 3 ? '#e8325a' : '#ff8fb0'); P(c, 'M' + (q[0] - 2.6) + ' ' + q[1] + 'q2.6 -4 5 0q-2 4 -4 1', null, 'rgba(255,255,255,.6)', 1.3); }); }
      else P(c, 'M42 168Q28 140 46 118Q36 100 58 92M90 168Q104 150 88 130Q98 112 84 104M46 118l-12 -6M88 130l12 -4M58 92l-6 -10', null, '#7a6a44', 3);
    },
    bench: function (c, ok) { S.at(c, 116, 178, 0.85, function () { if (!ok) c.rotate(0.1); O(c, 0, 2, 36, 5, 'rgba(20,60,30,.22)'); P(c, 'M-26 0V-18M26 ' + (ok ? 0 : -8) + 'V-18M-26 -18V-42M26 -18V-42', null, ok ? '#7a4a28' : '#8a7a66', 5); var col = ok ? '#3fa0c4' : '#a89a84'; Q(c, -32, -42, 64, 7, 3, col); if (ok) Q(c, -32, -31, 64, 7, 3, col); Q(c, -34, -20, 68, 8, 3, ok ? '#58bce0' : '#b8aa92'); if (ok) { Q(c, -26, -34, 18, 16, 5, '#ffcf4a'); Q(c, 6, -34, 18, 16, 5, '#ff7a8a'); } }); },
    birdhouse: function (c, ok) { S.at(c, 330, 138, 1, function () { P(c, 'M0 0V-56', null, ok ? '#a8683a' : '#8a7a66', 5); if (!ok) { S.tuft(c, 0, 2, 0.6, '#7f9a4a'); return; } Q(c, -13, -78, 26, 26, 3, '#ff8a6a'); P(c, 'M-19 -75L0 -94L19 -75Z', '#7a4a28', '#7a4a28', 3); D(c, 0, -67, 5.5, INK); Q(c, -2, -58, 4, 3, 1, '#ffd23f'); O(c, 20, -90, 8, 6.5, '#4aa3e8'); D(c, 26, -95, 5, '#4aa3e8'); P(c, 'M30 -96l6 2l-6 2Z', '#ffb52e'); D(c, 27.5, -96, 1.2, INK); P(c, 'M13 -90L4 -94L10 -86Z', '#2f7fc0'); }); },
    sunflowers: function (c, ok) { [[348, 176, 52], [366, 182, 66], [384, 176, 56]].forEach(function (q) { if (ok) T.draw(c, '🌻', q[0], q[1] - q[2] / 2, q[2]); else weeds(c, q[0], q[1], 0.6); }); },
    pond: function (c, ok) {
      O(c, 296, 206, 52, 20, '#8a9a8a'); O(c, 296, 206, 46, 16, ok ? '#3f9fd8' : '#6b7a4a');
      for (var i = 0; i < 18; i++) { var a = i * 0.349; O(c, 296 + Math.cos(a) * 49, 206 + Math.sin(a) * 18, 7, 4.6, i % 2 ? '#c3c9d6' : '#a3abbc'); }
      if (ok) { O(c, 290, 201, 34, 7, 'rgba(255,255,255,.28)'); T.draw(c, '🪷', 320, 204, 20); T.draw(c, '🦆', 280, 192, 34); } else { [[276, 206], [306, 210], [318, 200]].forEach(function (q) { O(c, q[0], q[1], 9, 3.4, '#8a9a4a'); }); }
    },
    hive: function (c, ok) { S.at(c, 40, 226, 1, function () { O(c, 0, 2, 26, 5, 'rgba(20,60,30,.22)'); P(c, 'M-14 0V-14M14 0V-14', null, '#7a4a28', 5); Q(c, -22, -18, 44, 6, 2, '#a8683a'); var g = ok ? ['#f5c04a', '#e0a02e'] : ['#b8a884', '#a39470']; [[19, -24], [18, -33], [15, -42], [10, -50]].forEach(function (q, i) { Q(c, -q[0], q[1], q[0] * 2, 10, 5, g[i % 2]); }); O(c, 0, -20, 5, 4, INK); if (!ok) P(c, 'M-12 -46l8 8l-4 8', null, '#7a6a4a', 2); }); },
    lanterns: function (c, ok) { P(c, 'M98 108Q150 146 200 132Q252 146 322 90', null, ok ? '#7a4a28' : 'rgba(90,70,50,.0)', 2); if (ok) [[122, 122, '#ff6a5a'], [150, 131, '#ffcf4a'], [178, 134, '#6ac8e8'], [226, 136, '#ff8fb0'], [256, 131, '#8fd45f'], [288, 116, '#ffb04a']].forEach(function (q) { S.glow(c, q[0], q[1] + 10, 22, '255,225,130', 0.65); Q(c, q[0] - 3, q[1] - 1, 6, 3, 1, '#5a3a22'); O(c, q[0], q[1] + 10, 8, 9, q[2]); P(c, 'M' + q[0] + ' ' + (q[1] + 2) + 'V' + (q[1] + 18), null, 'rgba(255,255,255,.55)', 2); }); },
    tea: function (c, ok) { S.at(c, 268, 172, 0.9, function () { O(c, 0, 2, 26, 5, 'rgba(20,60,30,.22)'); if (!ok) c.rotate(-0.2); P(c, 'M0 0V-24M-12 2L0 -8L12 2', null, ok ? '#fff' : '#8a7a66', 4); O(c, 0, -26, 28, 9, ok ? '#e8d3ff' : '#8a7a66'); O(c, 0, -28, 28, 9, ok ? '#fff' : '#a89a84'); if (ok) { P(c, 'M-17 -34Q-20 -50 -4 -50Q10 -50 8 -34Q-4 -28 -17 -34ZM8 -44q9 -5 11 -7l2 3q-4 9 -12 12Z', '#ff8fb0'); P(c, 'M-17 -44q-10 0 -8 6q2 5 9 4', null, '#ff8fb0', 3); D(c, -4, -52, 3, '#ffd23f'); P(c, 'M10 -36h13q0 9 -6.5 9T10 -36Z', '#6ac8e8'); } }); },
    tree: function (c, ok) { if (ok) { S.tree(c, 24, 150, 1.05); [[6, 92], [26, 76], [44, 96], [18, 104], [36, 66]].forEach(function (q) { D(c, q[0], q[1], 4.6, '#e8323a'); O(c, q[0] - 1.4, q[1] - 1.6, 1.4, 1, 'rgba(255,255,255,.7)'); }); } else { Q(c, 12, 136, 22, 14, 3, '#8a6a4a'); O(c, 23, 136, 11, 4, '#c4a47a'); O(c, 23, 136, 6, 2, '#a07f58'); } },
    fountain: function (c, ok) { S.at(c, 142, 222, 0.95, function () { var a = ok ? '#e6ebf5' : '#a5a596', b = ok ? '#b5bfd2' : '#86866f'; O(c, 0, 0, 44, 13, b); Q(c, -44, -13, 88, 14, 4, b); O(c, 0, -13, 44, 12, a); O(c, 0, -13, 38, 9, ok ? '#4fb4ea' : '#7a7a5c'); Q(c, -5, -46, 10, 34, 3, b); O(c, 0, -44, 19, 6, a); if (ok) { P(c, 'M0 -46V-62M0 -62Q-14 -66 -17 -42M0 -62Q14 -66 17 -42M-17 -40Q-26 -38 -28 -16M17 -40Q26 -38 28 -16', null, '#bfe8ff', 3.6); } else { S.tuft(c, -8, -10, 0.6, '#7f9a4a'); P(c, 'M-20 -12l6 6l-3 5', null, '#6a6a55', 2); } }); }
  };
  function garden(c, done) {   // done: { path: true, ... }
    var n = Object.keys(done).length, f = n / 12, r = S.rand(8), i;
    c.fillStyle = S.lin(c, 0, 120, f > 0.4 ? ['#58bbf0', '#c9efff', '#fff3d0'] : ['#8fb4c9', '#cddfe4', '#ece6cf']); c.fillRect(0, 0, 400, 130);
    D(c, 344, 30, 17, '#fff2ac'); S.glow(c, 344, 30, 70, '255,240,170', 0.6);
    S.cloud(c, 88, 34, 0.55); S.cloud(c, 262, 22, 0.42);
    S.hills(c, 400, 250, 104, 26, 130, f > 0.4 ? '#a3ddb0' : '#b9cba0', 3);
    c.fillStyle = S.lin(c, 105, 250, f > 0.66 ? ['#a0e070', '#5fba50'] : f > 0.3 ? ['#aed472', '#7ab450'] : ['#c0c47c', '#93a058']); c.fillRect(0, 112, 400, 140);
    for (i = -1; i < 21; i++) if (i < 6 || i > 13) { var x = i * 20 + 4, y = 126, lean = done.weeds ? 0 : r(-0.12, 0.12); c.save(); c.translate(x + 6, y); c.rotate(lean); P(c, 'M-6 0V-26L0 -33L6 -26V0Z', done.weeds ? '#fff' : '#cfc4aa'); c.restore(); }
    c.fillStyle = done.weeds ? '#e9e4f0' : '#b5a98c'; c.fillRect(0, 108, 118, 4); c.fillRect(284, 108, 118, 4);
    cottage(c, n > 0);
    ['tree', 'path', 'lanterns', 'birdhouse', 'roses', 'bench', 'tea', 'sunflowers', 'pond', 'fountain', 'hive'].forEach(function (k) { DO[k](c, !!done[k]); });
    if (!done.weeds) [[64, 196, 1], [160, 160, 0.7], [250, 214, 1], [340, 238, 1.1], [90, 240, 1.1], [300, 160, 0.7], [16, 184, 0.9], [382, 214, 0.9]].forEach(function (q) { weeds(c, q[0], q[1], q[2]); });
    else for (i = 0; i < 20 + n * 5; i++) { var fx = r(4, 396), fy = r(190, 248); if (Math.abs(fx - 208) > 44 && Math.abs(fx - 296) > 58 && Math.abs(fx - 142) > 48) S.flower(c, fx, fy, r(0.4, 0.62), ['#fff', '#ff8fb0', '#ffd23f', '#a98cf0'][i % 4], '#ffb52e'); }
    if (done.hive) [[70, 196], [58, 176], [22, 168]].forEach(function (q) { bee(c, q[0], q[1], 0.7); });
  }
  // One repair on its own, for the list.
  var SPOT = { path: [212, 200, 90], roses: [66, 128, 96], bench: [116, 162, 64], birdhouse: [334, 96, 92], sunflowers: [366, 148, 78], pond: [296, 202, 104], hive: [40, 202, 68], lanterns: [152, 134, 78], tea: [268, 154, 66], tree: [24, 108, 98], fountain: [142, 196, 96] };

  window.Art = {
    garden: function (cv, bought) {
      var w = cv.clientWidth || 360, d = Math.min(2.5, Math.max(2, window.devicePixelRatio || 1)), done = {}; bought.forEach(function (k) { done[k] = true; });
      cv.width = w * d; cv.height = w * d * 0.625; var c = cv.getContext('2d'); c.scale(cv.width / 400, cv.width / 400); garden(c, done);
    },
    icon: function (id) {
      var cv = document.createElement('canvas'), c = cv.getContext('2d'), q = SPOT[id]; cv.width = cv.height = 104; cv.className = 'pic';
      if (!q) { c.scale(1.9, 1.9); weeds(c, 27, 48, 1.25); return cv; }
      c.scale(104 / q[2], 104 / q[2]); c.translate(q[2] / 2 - q[0], q[2] / 2 - q[1]);
      if (id === 'path') { c.beginPath(); c.arc(212, 200, 44, 0, 7); c.clip(); c.fillStyle = '#7cc55a'; c.fillRect(100, 100, 200, 200); }
      DO[id](c, true); return cv;
    },
    // One square of the bed, drawn once per size.
    soil: function (cell, odd) {
      return S.pic('soil' + cell + odd, cell, cell, function (c) {
        var h = cell / 2, r = S.rand(odd ? 5 : 9); c.fillStyle = odd ? '#7d5434' : '#87603d'; c.fillRect(-h, -h, cell, cell);
        for (var i = 0; i < 16; i++) { var q = i % 3; O(c, r(-h + 4, h - 4), r(-h + 4, h - 4), r(1, 3.4), r(0.8, 2.2), q === 0 ? '#a87c50' : q === 1 ? '#5f3e24' : '#94693f'); }
      });
    },
    // The pipe piece with the open sides m (1 up, 2 right, 4 down, 8 left), copper, with water in the glass window when wet.
    pipe: function (cell, m, wet) {
      return S.pic(['pipe', cell, m, wet].join(), cell, cell, function (c) {
        var h = cell / 2, u = cell / 60, arms = [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0]].filter(function (a) { return m & a[0]; });
        function arm(a, x0, x1, wide, fill) { c.save(); c.rotate(Math.atan2(a[2], a[1])); Q(c, x0, -wide / 2, x1 - x0, wide, 0, fill); c.restore(); }
        function tube(a) { var g = c.createLinearGradient(0, -9 * u, 0, 9 * u); [[0, '#8a4218'], [0.25, '#f0a060'], [0.42, '#ffd9ac'], [0.6, '#d9803c'], [1, '#7a3612']].forEach(function (s) { g.addColorStop(s[0], s[1]); }); c.save(); c.rotate(Math.atan2(a[2], a[1])); Q(c, 0, -9 * u, h, 18 * u, 0, g); Q(c, 9 * u, -5 * u, h - 17 * u, 10 * u, 5 * u, wet ? '#1f86cc' : '#5a3a26'); if (wet) { Q(c, 10 * u, -4 * u, h - 19 * u, 7 * u, 3.5 * u, '#48bdf5'); Q(c, 12 * u, -3 * u, h - 25 * u, 2 * u, u, 'rgba(255,255,255,.75)'); } var k = c.createLinearGradient(0, -12 * u, 0, 12 * u); k.addColorStop(0, '#9a4a1c'); k.addColorStop(0.35, '#ffc890'); k.addColorStop(1, '#7a3612'); Q(c, h - 7 * u, -12 * u, 7 * u, 24 * u, 2 * u, k); c.restore(); }
        c.save(); c.translate(0, 4 * u); arms.forEach(function (a) { arm(a, 0, h, 22 * u, 'rgba(35,15,5,.35)'); }); D(c, 0, 0, 15 * u, 'rgba(35,15,5,.35)'); c.restore();
        arms.forEach(tube);
        D(c, 0, 0, 14 * u, '#7a3612'); D(c, 0, -0.6 * u, 12.6 * u, '#e08a48'); O(c, -3 * u, -6 * u, 7 * u, 4 * u, 'rgba(255,230,195,.75)', -0.4);
        D(c, 0, 0, 7.6 * u, '#7a3612'); D(c, 0, 0, 6.2 * u, wet ? '#48bdf5' : '#5a3a26'); if (wet) O(c, -1.6 * u, -2.2 * u, 2.4 * u, 1.5 * u, 'rgba(255,255,255,.85)');
      });
    },
    well: function (c, x, y, cell) {
      S.put(c, S.pic('well' + cell, cell, cell, function (d) { S.at(d, 0, 0, cell / 60, function () {
        D(d, 0, 0, 23, '#5f6678'); for (var i = 0; i < 9; i++) { var a = i * 0.698; O(d, Math.cos(a) * 18.5, Math.sin(a) * 18.5, 6.6, 6, i % 2 ? '#c3c9d6' : '#a3abbc'); }
        D(d, 0, 0, 13.5, '#1a659e'); D(d, 0, 0, 12, '#3fb4f0'); O(d, -3, -4, 6, 3, 'rgba(255,255,255,.7)', -0.4);
        P(d, 'M-22 0H22', null, '#7a4a28', 4); P(d, 'M-22 -1H22', null, '#c98a4b', 1.6); O(d, 6, 4, 6, 5.6, '#a8683a'); O(d, 6, 3, 4.4, 3.8, '#8fdcff');
      }); }), x, y);
    },
    plant: function (c, x, y, cell, open, sway) {
      S.put(c, S.pic('mound' + cell, cell, cell, function (d) { var u = cell / 60; O(d, 0, 14 * u, 17 * u, 8 * u, '#4f3018'); O(d, 0, 12 * u, 15 * u, 6.4 * u, '#6b4526'); }), x, y);
      c.save(); c.translate(x, y + cell * 0.2); c.rotate(sway || 0); T.draw(c, open ? '🌷' : '🌱', 0, -cell * (open ? 0.27 : 0.2), cell * (open ? 0.74 : 0.5)); c.restore();
    }
  };

  // ---------- behind the page: an old greenhouse ----------
  var IRON = '#f7fbf8', SHADE = '#a9c6bd';
  function bar(c, d, w) { P(c, d, null, SHADE, w + 2.5); P(c, d, null, IRON, w); }
  function pot(c, x, y, k, kind) {
    S.at(c, x, y, k, function () {
      O(c, 0, 1, 26, 5, 'rgba(90,35,15,.3)');
      if (kind === 0) for (var i = 0; i < 9; i++) { var a = (i - 4) * 0.34; c.save(); c.translate(0, -34); c.rotate(a); P(c, 'M0 0Q-8 -30 0 -62Q8 -30 0 0Z', i % 2 ? '#3f9a5c' : '#2c7a49'); c.restore(); }
      else if (kind === 1) { D(c, 0, -62, 27, '#2c7a49'); D(c, -3, -66, 23, '#45a463'); Q(c, -3, -42, 6, 14, 2, '#7a4a28'); [[-14, -72], [8, -78], [14, -58], [-6, -54], [-20, -56]].forEach(function (q) { D(c, q[0], q[1], 5.4, '#ff9a2e'); O(c, q[0] - 1.5, q[1] - 2, 1.7, 1.1, '#ffe0b0'); }); }
      else { P(c, 'M-11 -32V-62Q-11 -74 0 -74Q11 -74 11 -62V-32Z', '#4fa865'); P(c, 'M-11 -48H-22V-60M11 -44H22V-58', null, '#4fa865', 8); P(c, 'M-4 -68V-36M4 -68V-36', null, '#2c7a49', 1.8); S.flower(c, 0, -76, 0.7, '#ff8fb0', '#ffd23f'); }
      P(c, 'M-19 -30H19L14 0H-14Z', '#c8643a'); P(c, 'M6 -30H19L14 0H4Z', 'rgba(110,40,15,.25)'); Q(c, -22, -38, 44, 10, 2, '#e0804f');
    });
  }
  function basket(c, x, drop, k) {
    P(c, 'M' + x + ' 0V' + drop, null, '#8a9c94', 2); S.at(c, x, drop, k, function () {
      P(c, 'M0 0L-20 26M0 0L20 26', null, '#8a9c94', 2); P(c, 'M-24 26H24Q20 48 0 48Q-20 48 -24 26Z', '#a86a38');
      for (var i = 0; i < 9; i++) { var q = (i - 4) * 6.5; P(c, 'M' + q + ' 28q' + q * 0.5 + ' 12 ' + q * 0.7 + ' ' + (30 + i * 13 % 24), null, i % 2 ? '#3f9a5c' : '#58b56e', 5); }
      for (i = 0; i < 7; i++) D(c, (i - 3) * 8, 25 - i % 2 * 5, 5.4, ['#ff7aa8', '#fff', '#b48cf0'][i % 3]);
    });
  }
  S.mount({
    scene: function () { return document.getElementById('home').classList.contains('hidden') ? 'play' : 'home'; },
    still: function (c, w, h) {
      var r = S.rand(3), fl = Math.round(h * 0.7), i, x, y, step = w > 700 ? 118 : 74, m = w / 2;
      // milky glass with green shapes behind it
      c.fillStyle = S.lin(c, 0, fl, ['#eefaf3', '#d3efe4', '#b4dfcf']); c.fillRect(0, 0, w, h);
      for (i = 0; i < w / 26; i++) O(c, r(0, w), fl - r(0, h * 0.26), r(24, 64), r(30, 84), i % 2 ? 'rgba(70,160,115,.16)' : 'rgba(120,195,130,.17)');
      c.fillStyle = 'rgba(255,255,255,.3)'; for (i = 0; i < w / 150 + 1; i++) { x = i * 190 - 40; c.beginPath(); c.moveTo(x + 90, 0); c.lineTo(x + 128, 0); c.lineTo(x + 128 - fl * 0.3, fl); c.lineTo(x + 90 - fl * 0.3, fl); c.fill(); }
      // white iron: posts, two rails, and arches that meet at the top
      var top = h * 0.17; for (i = -Math.ceil(m / step); i <= m / step + 1; i++) bar(c, 'M' + (m + i * step) + ' ' + top + 'V' + fl, 4);
      for (i = -Math.ceil(m / step); i <= m / step + 1; i++) { x = m + i * step; bar(c, 'M' + (x - step) + ' ' + top + 'Q' + (x - step) + ' ' + (top - step * 0.95) + ' ' + x + ' ' + (top - step * 1.12) + 'Q' + (x + step) + ' ' + (top - step * 0.95) + ' ' + (x + step) + ' ' + top, 3.2); }
      bar(c, 'M0 ' + top + 'H' + w, 6); bar(c, 'M0 ' + (fl - h * 0.2) + 'H' + w, 4);
      // a low brick wall with a copper pipe on it, and the tiled floor
      Q(c, 0, fl - 46, w, 48, 0, '#b9603c'); for (y = fl - 42, i = 0; y < fl; y += 14, i++) for (x = i % 2 ? -20 : 0; x < w; x += 40) Q(c, x, y, 37, 11.5, 2, (x / 20 + i) % 3 ? '#d07a50' : '#c46c44'); Q(c, 0, fl - 53, w, 9, 2, IRON); Q(c, 0, fl - 46, w, 3, 0, SHADE);
      Q(c, 0, fl - 30, w, 13, 0, S.lin(c, fl - 30, fl - 17, ['#8a4218', '#ffd0a0', '#d9803c', '#7a3612'])); for (x = 40; x < w; x += 150) Q(c, x, fl - 33, 13, 19, 3, S.lin(c, fl - 33, fl - 14, ['#9a4a1c', '#ffc890', '#7a3612']));
      c.fillStyle = '#e3a57c'; c.fillRect(0, fl, w, h - fl);
      var eye = fl - h * 0.3, k0, k1, y1, q = w > 700 ? 62 : 40; c.fillStyle = '#d18a60';      // tiles that run towards the wall
      for (y = fl, i = 0; y < h; i++, y = y1) { y1 = y + 11 + i * 5; k0 = (y - eye) / (fl - eye); k1 = (y1 - eye) / (fl - eye); for (x = -Math.ceil(m / q) - 1; x <= m / q + 1; x++) if ((x + i) & 1) { c.beginPath(); c.moveTo(m + x * q * k0, y); c.lineTo(m + (x + 1) * q * k0, y); c.lineTo(m + (x + 1) * q * k1, y1); c.lineTo(m + x * q * k1, y1); c.fill(); } }
      c.fillStyle = 'rgba(90,35,15,.2)'; c.fillRect(0, fl, w, 6);
      if (w > 800) { [[0.05, 0.86, 1.9, 0], [0.15, 0.8, 1.3, 1], [0.1, 0.97, 1.5, 2], [0.95, 0.88, 2, 1], [0.86, 0.8, 1.3, 0], [0.89, 0.98, 1.5, 0]].forEach(function (q) { pot(c, w * q[0], h * q[1], q[2], q[3]); }); [0.08, 0.21, 0.79, 0.92].forEach(function (q, k) { basket(c, w * q, h * (k % 3 ? 0.13 : 0.2), 1.2); }); }
      else [[0.09, 0.985, 1, 0], [0.91, 0.99, 1.05, 1], [0.72, 0.995, 0.8, 2]].forEach(function (q) { pot(c, w * q[0], h * q[1], q[2], q[3]); });
    },
    live: function (c, w, h, t) {
      var b = S.pic('bee', 40, 40, function (d) { bee(d, 0, 4, 1); });
      [0, 2.1].forEach(function (q, i) { S.put(c, b, w * 0.5 + Math.sin(t * 0.4 + q) * w * 0.52, h * (0.45 + i * 0.4) + Math.sin(t * 2.2 + q) * 16, 0.9, 0, Math.cos(t * 0.4 + q) > 0); });
      // the old pipe drips
      for (var x = 46, i = 0, fl = Math.round(h * 0.7); x < w; x += 300, i++) { var u = (t * 0.5 + i * 0.37) % 1; if (u < 0.4) O(c, x, fl - 14 + u, 2 + u * 4, 2.6 + u * 6, '#5cc4f0'); else if (u < 0.62) { var f = (u - 0.4) / 0.22; O(c, x, fl - 12 + f * f * 32, 3.4, 5, '#5cc4f0'); } else { c.globalAlpha = Math.max(0, 1 - (u - 0.62) * 4); O(c, x, fl + 20, 5 + (u - 0.62) * 50, 2 + (u - 0.62) * 14, '#8fdcff'); c.globalAlpha = 1; } }
    }
  });
})();
