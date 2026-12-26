/* All in One Basket: how everything looks. Rows are painted once per kind and look, everything that moves is a ready-made picture. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, B = A.R, lin = A.lin, both = A.both, INK = '#33224a';
  // One look per stretch of road: field and its stripe, flowers and their stems, bushes, soil of the yard, tarmac, edge of the road
  var LOOK = [
    { field: '#c9a9ec', row: '#a67fd9', bloom: ['#7a4fc4', '#9468dc', '#b48cf0'], stem: '#6f9a6a', bush: ['#8a5fd0', '#6a44ad'], soil: '#f3d9a8', soil2: '#e6c48a', road: '#6d6285', line: '#fff0c9', kerb: '#e9dcf5' },
    { field: '#ffd45e', row: '#f0b52e', bloom: ['#ff9a1f', '#ffb52e', '#fff0a8'], stem: '#7f9a3a', bush: ['#e8902a', '#b8651a'], soil: '#ffe9bd', soil2: '#f2cf92', road: '#7a6a72', line: '#fff', kerb: '#fff3cf' },
    { field: '#f29a7a', row: '#dd7a5c', bloom: ['#e0403f', '#ff6a55', '#ffd0a0'], stem: '#8f7a3a', bush: ['#c94b3a', '#98322c'], soil: '#ffdcb8', soil2: '#f0bd8c', road: '#6f5a68', line: '#ffe7b8', kerb: '#ffe0cc' },
    { field: '#e3f0fb', row: '#c9def2', bloom: ['#fff', '#b9d6f2', '#8fbde8'], stem: '#7fa0c0', bush: ['#7fb0cf', '#4f86ad'], soil: '#f5efe4', soil2: '#dccfbb', road: '#5f6d8c', line: '#fff', kerb: '#fff' },
    { field: '#4d58a8', row: '#3f4892', bloom: ['#8fa0ff', '#c9b3ff', '#ffe27a'], stem: '#2f5a7a', bush: ['#33408a', '#232d6b'], soil: '#8f86b8', soil2: '#7a70a5', road: '#2f3260', line: '#ffe27a', kerb: '#6f78c4' }
  ];
  function look(s) { return LOOK[Math.floor(s / 2) % LOOK.length]; }
  function outline(c, d, fill, w) { P(c, d, fill, INK, w || 5); }

  // ---------- rows: a strip `w` wide with place 0 at x = left; n makes each one a little different ----------
  function strip(kind, s, w, left, u, n, first, last) {
    var li = Math.floor(s / 2) % LOOK.length, key = [kind, li, n % 5, first ? 1 : 0, last ? 1 : 0, u, Math.round(w)].join('-');
    return K.pic('row' + key, w, u + 2, function (c) {
      var q = LOOK[li], i, x, r = function (k) { return A.rnd(k + (n % 5) * 71); };
      if (kind === 'road') {
        c.fillStyle = q.road; c.fillRect(0, 0, w, u + 2); for (i = 0; i < w / 26; i++) { c.globalAlpha = 0.1; O(c, r(i) * w, r(i + 50) * u, 5 + r(i + 9) * 16, 2, i % 2 ? '#fff' : '#000'); } c.globalAlpha = 1;
        c.fillStyle = q.kerb; if (last) c.fillRect(0, 0, w, u * 0.07); else for (x = (left % (u * 1.1)) - u * 1.1; x < w; x += u * 1.1) { c.globalAlpha = 0.55; B(c, x, 3, u * 0.55, u * 0.055, 1, q.line); } c.globalAlpha = 1; if (first) { c.fillStyle = q.kerb; c.fillRect(0, u * 0.93, w, u * 0.07 + 2); }
      } else if (kind === 'rail') {
        c.fillStyle = '#a7937f'; c.fillRect(0, 0, w, u + 2); for (i = 0; i < w / 5; i++) O(c, r(i) * w, r(i + 80) * u, 2.2, 1.6, i % 3 ? '#8a7766' : '#c9b8a2');
        for (x = (left % (u * 0.42)) - u; x < w; x += u * 0.42) B(c, x, u * 0.1, u * 0.2, u * 0.8, u * 0.04, '#6b4a35'); [0.24, 0.68].forEach(function (y) { c.fillStyle = INK; c.fillRect(0, u * (y + 0.07), w, u * 0.05); c.fillStyle = '#cfd6e4'; c.fillRect(0, u * y, w, u * 0.08); });
      } else if (kind === 'verge') {
        c.fillStyle = q.field; c.fillRect(0, 0, w, u + 2); c.fillStyle = q.row; c.fillRect(0, u * 0.82, w, u * 0.2 + 2); flowers(c, w, u, q, r, 0.5);
      } else {      // the farmyard and its mat: trodden soil between two fields
        c.fillStyle = q.field; c.fillRect(0, 0, w, u + 2); flowers(c, w, u, q, r, 1.6); var a = left - u * 0.25, z = 9.5 * u; c.fillStyle = q.soil; c.fillRect(a, 0, z, u + 2);
        for (i = 0; i < 16; i++) O(c, a + r(i) * z, r(i + 30) * u, 3 + r(i + 60) * 7, 2, q.soil2); for (i = 0; i < 9; i++) P(c, 'M' + (a + r(i + 11) * z) + ' ' + r(i + 41) * u + ' l' + (r(i) * 14 - 7) + ' ' + (r(i + 5) * 6 - 3), null, '#d9a441', 1.6);
        if (kind === 'mat') { B(c, left, u * 0.1, 9 * u, u * 0.84, u * 0.08, 'rgba(60,30,60,.25)'); for (i = 0; i < 18; i++) { c.fillStyle = i % 2 ? '#fff6e4' : '#ff6a5a'; c.fillRect(left + i * u / 2, u * 0.05, u / 2 + 0.5, u * 0.82); } c.strokeStyle = '#fff6e4'; c.lineWidth = u * 0.06; c.strokeRect(left + u * 0.05, u * 0.09, 8.9 * u, u * 0.74); }
      }
      // outside the nine places it is a little darker, so the way is easy to see
      if (kind !== 'mat' && kind !== 'yard') { c.fillStyle = 'rgba(40,20,70,.2)'; c.fillRect(0, 0, left, u + 2); c.fillRect(left + 9 * u, 0, w, u + 2); }
    });
  }
  function flowers(c, w, u, q, r, much) {
    for (var i = 0, n = w / u * 5 * much; i < n; i++) { var x = r(i + 3) * w, y = (0.2 + 0.75 * r(i + 200)) * u, h = u * (0.16 + 0.12 * r(i + 90)); P(c, 'M' + x + ' ' + y + ' v' + -h, null, q.stem, 1.4); for (var k = 0; k < 3; k++) D(c, x + (k % 2 ? 1 : -1) * u * 0.02, y - h + k * u * 0.055, u * 0.042, q.bloom[(i + k) % 3]); }
  }
  function bush(kind, s, u) {
    var q = look(s); return A.unit('bush' + kind + '-' + LOOK.indexOf(q), 110, 120, u, function (c) {
      O(c, 0, 42, 44, 10, 'rgba(50,20,60,.25)');
      if (kind === 1) { [[-20, 14, 28], [20, 14, 28], [0, -10, 32]].forEach(function (b) { D(c, b[0], b[1] + 6, b[2] + 2.5, INK); }); [[-20, 14, 28], [20, 14, 28], [0, -10, 32]].forEach(function (b) { D(c, b[0], b[1] + 6, b[2] - 1.5, q.bush[1]); D(c, b[0] - 3, b[1], b[2] - 7, q.bush[0]); }); for (var i = 0; i < 12; i++) D(c, -34 + A.rnd(i) * 68, -30 + A.rnd(i + 20) * 60, 4, q.bloom[i % 3]); }
      else if (kind === 2) { outline(c, 'M-42 -18 Q0 -34 42 -18 V34 Q0 46 -42 34Z', lin(c, -30, 40, '#ffe08a', '#f0b84a', '#c98a2a')); P(c, 'M-42 -2 Q0 -14 42 -2 M-42 18 Q0 8 42 18', null, '#a8651a', 4); O(c, 0, -20, 40, 11, '#ffeaa8'); for (i = 0; i < 9; i++) P(c, 'M' + (-34 + i * 8) + ' ' + (-20 + (i % 3) * 3) + ' l5 -5', null, '#d9a441', 2.4); }
      else { both(function (d) { B(c, d * 26 - 6, -26, 12, 66, 3, INK); B(c, d * 26 - 3.5, -23, 7, 60, 2, '#fff6e4'); }); [-8, 14].forEach(function (y) { B(c, -46, y - 2, 92, 15, 4, INK); B(c, -43, y + 1, 86, 9, 3, '#fff6e4'); }); D(c, -10, -16, 9, INK); D(c, -10, -16, 6.5, q.bloom[1]); D(c, 14, -20, 7, INK); D(c, 14, -20, 4.8, q.bloom[0]); }
    });
  }
  function egg(size, gold) { return A.unit('egg' + (gold ? 'g' : ''), 60, 72, size, function (c) { var d = 'M0 -30 C20 -30 25 2 24 10 C22 28 -22 28 -24 10 C-25 2 -20 -30 0 -30Z'; P(c, d, gold ? lin(c, -30, 26, '#fff2a0', '#ffc62e', '#d98a16') : lin(c, -30, 26, '#fff', '#fff6e6', '#e6cfae'), INK, 4.5); O(c, -9, -12, 5, 9, 'rgba(255,255,255,.9)', 0.3); if (gold) P(c, 'M8 -4 l3 7 7 1 -5 5 1 7 -6 -4 -6 4 1 -7 -5 -5 7 -1Z', '#fff8cf'); else [[8, -8], [13, 6], [-4, 12]].forEach(function (q) { D(c, q[0], q[1], 2, '#e0bf94'); }); }); }
  function nest(u) { return A.unit('nest', 100, 60, u, function (c) { O(c, 0, 8, 42, 18, 'rgba(60,30,40,.25)'); O(c, 0, 4, 40, 17, INK); O(c, 0, 4, 36.5, 14, '#c98a3a'); O(c, 0, 0, 26, 8, '#8a5a24'); for (var i = 0; i < 18; i++) { var a = i * 0.35; P(c, 'M' + Math.cos(a) * 30 + ' ' + (4 + Math.sin(a) * 12) + ' l' + (Math.cos(a + 1.2) * 14) + ' ' + Math.sin(a + 1.2) * 6, null, i % 2 ? '#ffd98a' : '#e6b050', 3); } }); }
  function corn(u) { return A.unit('corn', 80, 100, u, function (c) { O(c, 0, 40, 24, 7, 'rgba(60,30,40,.25)'); outline(c, 'M0 -42 Q22 -30 20 4 Q18 34 0 36 Q-18 34 -20 4 Q-22 -30 0 -42Z', '#ffcf3a'); for (var y = 0; y < 7; y++) for (var x = -1; x < 2; x++) D(c, x * 10, -28 + y * 9, 4.3, y % 2 ? '#ffe88a' : '#ffb52e'); outline(c, 'M-2 40 Q-34 30 -28 -8 Q-10 4 -2 40Z', '#66b84a', 4); outline(c, 'M2 40 Q34 30 28 -8 Q10 4 2 40Z', '#4f9e3c', 4); }); }

  // ---------- the hen, seen from behind (dir 0), from the front (2) or from the side (1, 3) ----------
  function hen(dir, pose, u) {      // pose: 0 standing, 1 in the air, 2 landing
    return A.unit('hen' + dir + pose, 130, 130, u * 1.06, function (c) {
      var side = dir === 1 || dir === 3; if (dir === 3) c.scale(-1, 1); if (pose === 2) { c.translate(0, 6); c.scale(1.07, 0.9); } if (pose === 1) { c.translate(0, -4); c.scale(0.96, 1.05); }
      var w = '#fffaf0', sh = '#e8d3c4', red = '#f0453f', or = '#ffa52e';
      both(function (s) { if (side) P(c, 'M' + s * 9 + ' 30 V44 h8', null, or, 5.5); else P(c, 'M' + s * 13 + ' 30 V44 m-7 3 l7 -3 7 3', null, or, 5.5); });
      if (side) {
        outline(c, 'M-26 4 Q-56 -10 -52 -32 Q-40 -30 -30 -18 Q-36 -34 -24 -36 Q-14 -24 -8 -12Z', sh); outline(c, 'M-34 6 Q-30 -20 0 -14 Q6 -44 24 -44 Q44 -42 40 -14 Q44 34 4 38 Q-34 38 -34 6Z', lin(c, -44, 38, w, w, sh));
        outline(c, pose === 1 ? 'M-20 2 Q-46 -14 -44 -30 Q-10 -28 8 4 Q0 16 -20 2Z' : 'M-22 4 Q-2 -6 12 6 Q8 26 -14 24 Q-26 20 -22 4Z', '#fff', 4); outline(c, 'M12 -42 Q8 -58 18 -56 Q20 -66 28 -56 Q38 -60 36 -44Z', red, 4); outline(c, 'M39 -30 L56 -23 L39 -16Z', or, 4); O(c, 38, -9, 5, 8, red); D(c, 29, -28, 5, INK); D(c, 28, -30, 1.7, '#fff'); O(c, 22, -17, 6, 4, 'rgba(255,120,120,.4)');
      } else {
        both(function (s) { outline(c, pose === 1 ? 'M' + s * 26 + ' -4 Q' + s * 62 + ' -34 ' + s * 58 + ' -6 Q' + s * 54 + ' 14 ' + s * 26 + ' 20Z' : 'M' + s * 28 + ' -8 Q' + s * 48 + ' 4 ' + s * 38 + ' 28 Q' + s * 28 + ' 30 ' + s * 24 + ' 20Z', w, 4.5); });
        outline(c, 'M0 -44 Q26 -44 27 -18 Q42 -4 38 16 Q34 38 0 38 Q-34 38 -38 16 Q-42 -4 -27 -18 Q-26 -44 0 -44Z', lin(c, -44, 38, w, w, sh)); outline(c, 'M-15 -41 Q-18 -56 -8 -53 Q0 -66 8 -53 Q18 -56 15 -41 Q0 -47 -15 -41Z', red, 4);
        if (dir === 0) { outline(c, 'M0 30 Q-22 22 -20 0 Q-8 4 0 -4 Q8 4 20 0 Q22 22 0 30Z', sh, 4); P(c, 'M0 26 V4 M-9 20 Q-12 12 -11 6 M9 20 Q12 12 11 6', null, '#cdb4a4', 3); }
        else { both(function (s) { D(c, s * 12, -22, 5, INK); D(c, s * 12 - 1.5, -24, 1.7, '#fff'); O(c, s * 20, -13, 5, 3.4, 'rgba(255,120,120,.45)'); }); outline(c, 'M-8 -17 H8 L0 -5Z', or, 4); O(c, 0, 0, 4.5, 6, red); }
      }
    });
  }
  function basket(u, back) {      // it sits on the hen: the rear half behind the eggs, the front half before them
    return A.unit('basket' + (back ? 'b' : 'f'), 100, 60, u, function (c) {
      if (back) { O(c, 0, -10, 35, 11, INK); O(c, 0, -10, 31, 8, '#8a4f24'); return; }
      outline(c, 'M-36 -10 Q0 8 36 -10 L28 20 Q0 28 -28 20Z', '#d9924a', 4.5); for (var i = -2; i <= 2; i++) P(c, 'M' + i * 13 + ' ' + (0 - Math.abs(i) * 3.4) + ' L' + i * 10 + ' 21', null, '#a8622a', 3); P(c, 'M-32 5 Q0 19 32 5', null, '#ffc98a', 3.4); P(c, 'M-36 -10 Q0 8 36 -10', null, '#f0b26a', 7);
    });
  }
  function fox(pose, u) {
    return A.unit('fox' + pose, 150, 150, u * 1.25, function (c) {
      var or = '#f07b2c', dk = '#b8501a'; O(c, 0, 54, 40, 9, 'rgba(50,20,60,.28)'); outline(c, 'M20 34 Q66 ' + (pose ? 34 : 20) + ' 62 ' + (pose ? -8 : -20) + ' Q40 -6 14 16Z', or); P(c, 'M62 ' + (pose ? -8 : -20) + ' Q50 0 48 10 Q58 16 62 ' + (pose ? 6 : 0) + 'Z', '#fff');
      both(function (s) { var up = (pose ? s : -s) * 5; P(c, 'M' + s * 17 + ' 34 V' + (50 + up), null, INK, 17); P(c, 'M' + s * 17 + ' 34 V' + (49 + up), null, '#5a2b1c', 9); });
      outline(c, 'M-26 10 Q-32 44 0 46 Q32 44 26 10Z', lin(c, 0, 46, or, dk)); O(c, 0, 28, 13, 14, '#ffe9d0');
      both(function (s) { outline(c, 'M' + s * 14 + ' -34 L' + s * 40 + ' -62 L' + s * 42 + ' -16Z', or); P(c, 'M' + s * 24 + ' -34 L' + s * 36 + ' -49 L' + s * 37 + ' -26Z', '#5a2b1c'); }); outline(c, 'M-44 -18 Q-34 -44 0 -42 Q34 -44 44 -18 Q36 0 14 10 L0 22 L-14 10 Q-36 0 -44 -18Z', or); P(c, 'M-40 -13 Q-20 -14 0 6 Q20 -14 40 -13 Q32 0 13 8 L0 19 L-13 8 Q-32 0 -40 -13Z', '#fff3e2');
      both(function (s) { P(c, 'M' + s * 8 + ' -20 L' + s * 28 + ' -28 Q' + s * 28 + ' -14 ' + s * 14 + ' -13Z', '#ffe27a', INK, 3); O(c, s * 17, -19, 3, 5, INK); P(c, 'M' + s * 6 + ' -25 L' + s * 28 + ' -33', null, INK, 5); }); O(c, 0, 14, 6.5, 5, INK); P(c, 'M-12 14 L-8 22 L-4 18 M12 14 L8 22 L4 18', '#fff', INK, 2.4);
    });
  }

  // ---------- traffic, driving to the right, len places long ----------
  var PAINT = [['#ff5a5a', '#c4343f'], ['#36b5a8', '#1f8079'], ['#ffc23a', '#d08a16'], ['#5a9cf0', '#2f68b8']];
  function wheel(c, x, y, r) { D(c, x, y, r, INK); D(c, x, y, r * 0.55, '#dfe5ef'); D(c, x, y, r * 0.2, INK); }
  function driver(c, x, y, k, color, kind) { c.save(); c.translate(x, y); c.scale(k, k); both(function (s) { if (kind) P(c, 'M' + s * 13 + ' -4 L' + s * 13 + ' -20 L' + s * 3 + ' -13Z', color, INK, 3); else { D(c, s * 11, -11, 6.5, INK); D(c, s * 11, -11, 4, color); } }); D(c, 0, 0, 15.5, INK); D(c, 0, 0, 12.5, color); O(c, 3, 5, 7, 5, '#fff3e2'); both(function (s) { D(c, 3 + s * 5, -2, 2.2, INK); }); O(c, 3, 3, 2.4, 1.8, INK); c.restore(); }
  var MADE = {
    moped: function (c, q) { wheel(c, -30, 28, 13); wheel(c, 32, 28, 13); outline(c, 'M-44 20 Q-42 0 -22 2 H2 L8 18 H16 L20 -14 H30 L38 22 H24 L16 26 H-20 L-26 16Z', q[0]); B(c, -49, -24, 30, 25, 4, INK); B(c, -46, -21, 24, 19, 3, '#fff6e4'); D(c, -34, -12, 5, q[0]); P(c, 'M4 -2 L22 -14', null, INK, 9); outline(c, 'M-14 2 Q-14 -22 0 -22 Q12 -20 10 2Z', '#7a6cf0', 4); driver(c, 2, -34, 0.95, '#c9c4d9'); P(c, 'M-12 -38 Q-12 -53 3 -53 Q17 -52 17 -38Z', q[0], INK, 4); P(c, 'M18 -16 H32', null, INK, 5); D(c, 37, -4, 5, '#fff6b0'); },
    car: function (c, q) { outline(c, 'M-80 24 Q-86 -6 -58 -8 Q-44 -42 -10 -42 H14 Q36 -40 46 -10 Q82 -8 80 24 Q78 30 70 30 H-72Z', lin(c, -42, 30, q[0], q[0], q[1])); outline(c, 'M-44 -9 Q-34 -32 -8 -32 V-9Z M2 -32 H12 Q26 -30 34 -9 H2Z', '#cdeffa', 4); c.save(); c.beginPath(); c.rect(3, -32, 30, 22); c.clip(); driver(c, 15, -14, 0.85, '#f7a857', 1); c.restore(); P(c, 'M-72 10 H72', null, 'rgba(255,255,255,.35)', 4); D(c, 74, 4, 6, '#fff6b0'); D(c, -77, 4, 5, '#ff9a8a'); wheel(c, -46, 30, 16); wheel(c, 46, 30, 16); },
    tractor: function (c, q) { outline(c, 'M-6 -4 H60 Q80 -2 80 14 V24 H-6Z', lin(c, -4, 24, q[0], q[1])); B(c, 50, -36, 9, 34, 3, INK); outline(c, 'M-56 -52 H4 L10 14 H-60Z', q[0]); outline(c, 'M-46 -43 H-4 L0 -6 H-46Z', '#cdeffa', 4); driver(c, -22, -16, 1, '#ffa9c1'); B(c, -62, -58, 72, 11, 5, INK); B(c, -58, -55, 64, 6, 3, '#fff'); P(c, 'M18 6 H68 M18 14 H68', null, 'rgba(0,0,0,.25)', 3); D(c, 79, 6, 5, '#fff6b0'); wheel(c, -48, 14, 34); for (var i = 0; i < 8; i++) { c.save(); c.translate(-48, 14); c.rotate(i * 0.785); B(c, -4, -37, 8, 9, 2, INK); c.restore(); } wheel(c, 56, 30, 17); },
    van: function (c, q) { outline(c, 'M-104 30 V-44 Q-104 -56 -92 -56 H44 Q72 -54 82 -14 Q106 -10 106 8 V30Z', lin(c, -56, 30, '#fff6e4', '#fff6e4', '#e0c9b0')); P(c, 'M-102 6 H104 V28 H-102Z', q[0]); outline(c, 'M46 -44 Q62 -40 70 -14 H46Z', '#cdeffa', 4); driver(c, 54, -20, 0.75, '#66c556'); outline(c, 'M-86 -40 H22 V-8 H-86Z', '#5a3a4a', 4); for (var i = 0; i < 6; i++) { P(c, 'M' + (-90 + i * 19.5) + ' -46 h19.5 v12 q-9.7 9 -19.5 0Z', i % 2 ? '#fff' : q[0], INK, 2.5); } [[-62, '#ff9ad1'], [-32, '#fff0a8'], [-2, '#9be8d0']].forEach(function (e) { P(c, 'M' + (e[0] - 8) + ' -18 L' + e[0] + ' -4 L' + (e[0] + 8) + ' -18Z', '#e6a75a'); D(c, e[0], -21, 8.5, e[1]); }); P(c, 'M-50 -58 l9 -14 9 14Z', '#e6a75a', INK, 3); D(c, -41, -74, 9, INK); D(c, -41, -74, 6.5, '#ff9ad1'); D(c, 100, 8, 6, '#fff6b0'); wheel(c, -64, 30, 17); wheel(c, 64, 30, 17); },
    bus: function (c, q) { outline(c, 'M-162 30 V-46 Q-162 -58 -148 -58 H138 Q160 -56 163 -20 V30Z', lin(c, -58, 30, q[0], q[0], q[1])); P(c, 'M-160 -4 H161 V6 H-160Z', '#fff6e4'); for (var i = 0; i < 6; i++) { outline(c, 'M' + (-148 + i * 45) + ' -44 h35 v32 h-35Z', '#cdeffa', 4); c.save(); c.beginPath(); c.rect(-146 + i * 45, -42, 31, 28); c.clip(); driver(c, -131 + i * 45, -18, 0.82, ['#fff', '#a96b40', '#ffa9c1', '#a3b1c4', '#ffb93c', '#66c556'][i], i % 2); c.restore(); } outline(c, 'M126 -44 H138 Q148 -42 151 -10 H126Z', '#cdeffa', 4); D(c, 157, 10, 6, '#fff6b0'); D(c, -156, 14, 5, '#ff9a8a'); wheel(c, -104, 30, 18); wheel(c, 98, 30, 18); },
    racer: function (c, q) { outline(c, 'M-84 20 L-88 -22 H-66 L-58 2 H-20 Q-4 -20 22 -2 L82 12 Q90 26 76 28 H-76Z', lin(c, -22, 28, q[0], q[1])); B(c, -92, -30, 36, 11, 3, INK); B(c, -89, -27, 30, 5, 2, '#fff'); driver(c, 0, -14, 1, '#ffb93c', 1); P(c, 'M-15 -18 Q-14 -34 1 -34 Q17 -33 16 -18Z', '#fff', INK, 4); D(c, 40, 13, 12, '#fff'); c.fillStyle = INK; c.font = '900 17px ' + A.FONT; c.textAlign = 'center'; c.fillText('1', 40, 19); P(c, 'M-56 10 H-14', null, '#fff', 5); wheel(c, -54, 28, 18); wheel(c, 60, 29, 16); }
  };
  function car(name, lk, len, u) { return A.unit('car' + name + lk, len * 100 + 24, 180, u, function (c) { O(c, 0, 45, len * 50, 7, 'rgba(30,10,50,.3)'); MADE[name](c, PAINT[lk]); }); }
  function train(lk, u, part) {      // part 0: the engine, 1: a wagon; four places each, driving to the right
    return A.unit('train' + lk + part, 430, 190, u, function (c) {
      var q = PAINT[(lk + 1) % 4], i; O(c, 0, 45, 200, 7, 'rgba(30,10,50,.3)');
      if (!part) { outline(c, 'M-196 30 V-60 H-86 V-34 H96 Q188 -34 196 30Z', lin(c, -60, 30, q[0], q[0], q[1])); B(c, -206, -74, 130, 16, 6, INK); B(c, -202, -71, 122, 9, 4, '#ffc23a'); outline(c, 'M-176 -48 H-108 V-14 H-176Z', '#cdeffa', 4); driver(c, -140, -22, 1, '#fff', 0); outline(c, 'M66 -36 L58 -72 H104 L94 -36Z', INK); B(c, 60, -80, 42, 12, 4, '#ffc23a'); outline(c, 'M-20 -34 Q0 -60 22 -34Z', '#ffc23a', 4); P(c, 'M-84 -6 H170', null, '#ffc23a', 7); D(c, 182, -6, 10, INK); D(c, 182, -6, 7, '#fff6b0'); outline(c, 'M150 30 L214 44 H150Z', '#ffc23a', 4); }
      else { outline(c, 'M-196 30 V-56 Q-196 -64 -186 -64 H186 Q196 -64 196 -56 V30Z', lin(c, -64, 30, '#fff6e4', '#e6d0b8')); P(c, 'M-194 2 H194 V28 H-194Z', q[0]); for (i = 0; i < 5; i++) { outline(c, 'M' + (-178 + i * 73) + ' -48 h58 v40 h-58Z', '#cdeffa', 4); if (i !== 2) driver(c, -149 + i * 73, -18, 1, ['#f7a857', '#a96b40', '', '#ffa9c1', '#a3b1c4'][i], i % 2); } }
      for (i = 0; i < 4; i++) wheel(c, -140 + i * 92, 32, 17); if (!part) P(c, 'M-140 32 H136', null, '#dfe5ef', 6);
    });
  }
  function signal(lit, u) { return A.unit('signal' + lit, 70, 150, u, function (c) { B(c, -5, -30, 10, 92, 3, INK); outline(c, 'M-26 -64 H26 V-28 H-26Z', '#4a3a5e'); D(c, -12, -46, 9.5, lit === 1 ? '#ff4a3a' : '#7a3a4a'); D(c, 12, -46, 9.5, lit === 2 ? '#ff4a3a' : '#7a3a4a'); P(c, 'M-22 -14 L22 4 M22 -14 L-22 4', null, INK, 13); P(c, 'M-22 -14 L22 4 M22 -14 L-22 4', null, '#fff', 7); }); }
  function stall(u) {      // the farm shop beside the mat
    return A.unit('stall', 250, 260, u, function (c) {
      O(c, 0, 92, 105, 14, 'rgba(50,20,60,.28)'); both(function (s) { B(c, s * 86 - 7, -60, 14, 150, 3, INK); B(c, s * 86 - 4, -58, 8, 146, 2, '#e6b87a'); }); outline(c, 'M-100 24 H100 V90 H-100Z', '#d9924a'); P(c, 'M-98 46 H98 M-98 68 H98', null, '#a8622a', 4); B(c, -108, 14, 216, 16, 5, INK); B(c, -104, 17, 208, 9, 3, '#f0b26a');
      for (var i = 0; i < 8; i++) P(c, 'M' + (-112 + i * 28) + ' -100 h28 v44 q-14 14 -28 0Z', i % 2 ? '#fff6e4' : '#ff6a5a', INK, 4); B(c, -114, -108, 228, 14, 5, INK);
      c.save(); c.translate(0, -14); both(function (s) { D(c, s * 17, -24, 10, INK); D(c, s * 17, -24, 7, '#a96b40'); }); D(c, 0, 0, 29, INK); D(c, 0, 0, 25, '#a96b40'); O(c, 0, 9, 13, 10, '#efc89c'); O(c, 0, 4, 5, 3.6, INK); both(function (s) { D(c, s * 10, -5, 3.6, INK); }); P(c, 'M-26 -13 Q0 -42 26 -13 Q0 -22 -26 -13Z', '#fff', INK, 4); c.restore();
      [-66, -44, 50, 72].forEach(function (x, n) { A.put(c, egg(44), x, 4 - n % 2 * 3, 1); });
    });
  }
  function splat(u) { return A.unit('splat', 110, 80, u, function (c) { P(c, 'M-40 4 Q-46 -22 -18 -20 Q-4 -34 16 -22 Q46 -26 42 0 Q50 22 22 20 Q0 32 -18 20 Q-42 26 -40 4Z', '#fff', 'rgba(60,30,60,.25)', 3); D(c, 2, -2, 14, '#ffb52e'); O(c, -3, -7, 5, 3.4, '#fff3b0'); }); }
  function feather(u) { return A.unit('feather', 60, 60, u, function (c) { P(c, 'M-18 20 Q-20 -10 14 -22 Q22 4 -10 16Z', '#fff', INK, 3); P(c, 'M-20 24 Q-4 6 10 -16', null, '#d9c0b0', 2.6); }); }
  function heart(size) { return A.unit('heart', 60, 56, size, function (c) { P(c, 'M0 22 C-36 -4 -20 -30 0 -11 C20 -30 36 -4 0 22Z', '#ff5a6e', '#fff', 4); }); }

  root.Draw = { LOOK: LOOK, look: look, strip: strip, bush: bush, egg: egg, nest: nest, corn: corn, hen: hen, basket: basket, fox: fox, car: car, train: train, signal: signal, stall: stall, splat: splat, feather: feather, heart: heart };
})(window);
