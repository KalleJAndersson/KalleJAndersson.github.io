/* Crumbs After Dark: how everything looks. The room is painted once, everybody in it is a ready-made picture. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, R = root.Rules, P = A.P, D = A.D, O = A.O, B = A.R, lin = A.lin, both = A.both, INK = '#241d3a', GOLD = '#f2c14e';
  var HEADS = ['🐶', '🐺', '🐕'], COATS = [['#3f5bb5', '#2c4189'], ['#8a4fb0', '#643585'], ['#2f8f7c', '#1f6659']];
  function ready(then) { var left = HEADS.length; HEADS.forEach(function (k) { var i = root.Animals.img(k); function ok() { if (!--left) then(); } if (i.complete && i.naturalWidth) ok(); else { i.addEventListener('load', ok); i.addEventListener('error', ok); } }); }

  // ---------- who runs about ----------
  // look: '' or 'eek' or 'ghost'; step 0/1
  function mouse(step, u, look) {
    return A.unit('mouse' + step + look, 130, 130, u * 1.28, function (c) {
      var q = step ? 5 : -5; O(c, 0, 50, 30, 7, 'rgba(20,10,40,.3)');
      if (look === 'ghost') {
        P(c, 'M-32 48 Q-36 -44 0 -48 Q36 -44 32 48 Q24 38 16 48 Q8 56 0 47 Q-8 40 -16 48 Q-24 56 -32 48Z', lin(c, -48, 52, '#fff', '#eef2ff', '#c4cef5')); both(function (s) { D(c, s * 26, -40, 15, '#eef2ff'); D(c, s * 26, -40, 8, '#d3dbf8'); O(c, s * 12, -14, 6.5, 9, INK); D(c, s * 12 - 2, -18, 2.4, '#fff'); O(c, s * 21, 0, 5, 3.5, 'rgba(255,130,160,.5)'); P(c, 'M' + s * 28 + ' 10 Q' + s * 44 + ' ' + (4 + q) + ' ' + s * 47 + ' ' + (-6 + q) + ' Q' + s * 44 + ' 24 ' + s * 30 + ' 28Z', '#eef2ff'); }); O(c, 0, 4, 6, 8, INK); return;
      }
      P(c, 'M18 40 Q48 44 46 18 Q45 4 56 2', null, '#f29bb0', 5);
      both(function (s) { O(c, s * 11, 48 - (s * q > 0 ? 3 : 0), 10, 5.5, '#f29bb0'); });
      P(c, 'M-22 44 Q-28 10 -14 2 H14 Q28 10 22 44 Q0 52 -22 44Z', '#fff'); c.save(); c.beginPath(); c.moveTo(-22, 44); c.quadraticCurveTo(-28, 10, -14, 2); c.lineTo(14, 2); c.quadraticCurveTo(28, 10, 22, 44); c.quadraticCurveTo(0, 52, -22, 44); c.clip(); for (var y = 8; y < 52; y += 13) B(c, -30, y, 60, 6, 0, '#e2475f'); c.restore();
      both(function (s) { P(c, 'M' + s * 18 + ' 12 Q' + s * 32 + ' ' + (18 + q * s) + ' ' + s * 30 + ' ' + (28 + q * s), null, '#fff', 9); D(c, s * 30, 30 + q * s, 5.6, '#f7c3b4'); });
      both(function (s) { D(c, s * 29, -36, 20, '#a99bb0'); D(c, s * 29, -35, 13, '#ffb3c6'); });
      O(c, 0, -12, 32, 26, lin(c, -38, 14, '#cfc3d4', '#a99bb0')); O(c, 0, 0, 20, 12, '#f4ecf4');
      P(c, 'M-33 -19 Q-18 -29 0 -21 Q18 -29 33 -19 Q32 -5 16 -6 Q6 -7 0 -13 Q-6 -7 -16 -6 Q-32 -5 -33 -19Z', INK); both(function (s) { var big = look === 'eek' ? 7.5 : 6; D(c, s * 14, -15, big, '#fff'); D(c, s * 13.4, -14.6, look === 'eek' ? 2.8 : 3.6, INK); });
      O(c, 0, -2, 5.5, 4.4, '#ff6f91'); if (look === 'eek') O(c, 0, 8, 5, 5.5, '#7c2342'); else P(c, 'M-6 4 Q0 11 6 4', null, INK, 2.8); both(function (s) { P(c, 'M' + s * 17 + ' 0 L' + s * 38 + ' -4 M' + s * 17 + ' 4 L' + s * 37 + ' 7', null, 'rgba(36,29,58,.5)', 1.8); });
    });
  }
  // A guard. mood: '' walks, 'run' has seen the mouse, 'boo' is scared, 'out' has fainted
  function guard(k, step, u, mood) {
    return A.unit('guard' + k + step + mood, 130, 150, u * 1.34, function (c) {
      var C = COATS[k], q = step ? 5 : -5, i = root.Animals.img(HEADS[k]); if (mood === 'out') { c.translate(0, 14); c.rotate(-1.45); c.translate(-6, 0); }
      else O(c, 0, 58, 34, 8, 'rgba(20,10,40,.32)');
      both(function (s) { P(c, 'M' + s * 10 + ' 36 L' + s * 11 + ' ' + (54 - (s * q > 0 ? 5 : 0)), null, C[1], 14); O(c, s * 13, 57 - (s * q > 0 ? 5 : 0), 11, 6, INK); });
      P(c, 'M-26 44 Q-32 8 -18 -2 H18 Q32 8 26 44 Q0 52 -26 44Z', lin(c, 0, 48, C[0], C[1])); B(c, -27, 30, 54, 8, 2, INK); B(c, -7, 28, 14, 12, 3, GOLD); P(c, 'M0 0 V28', null, 'rgba(255,255,255,.3)', 2); D(c, 6, 10, 2.4, GOLD); D(c, 6, 20, 2.4, GOLD); P(c, 'M-17 8 l4 3 l5 -1 l-2 5 l2 5 l-5 -1 l-4 3 l-1 -5 l-4 -3 l5 -2Z', GOLD);
      both(function (s) { var up = mood === 'boo' ? -26 : mood === 'run' ? -6 + s * q : s * q; P(c, 'M' + s * 21 + ' 8 Q' + s * 37 + ' 12 ' + s * 37 + ' ' + (24 + up), null, C[1], 12); D(c, s * 37, 26 + up, 6.5, '#fff'); });
      if (i.complete && i.naturalWidth) c.drawImage(i, -37, -69, 74, 81.4); else D(c, 0, -28, 30, '#c98d52');
      if (mood === 'boo') both(function (s) { D(c, s * 13, -31, 9, '#fff'); D(c, s * 13, -31, 3, INK); }); if (mood === 'out') both(function (s) { D(c, s * 13, -31, 9, '#fff'); P(c, 'M' + (s * 13 - 5) + ' -36 l10 10 m0 -10 l-10 10', null, INK, 3); }); if (mood === 'run') both(function (s) { P(c, 'M' + s * 26 + ' -46 L' + s * 7 + ' -38', null, INK, 5); });
      P(c, 'M-31 -50 Q-38 -72 0 -75 Q38 -72 31 -50 Q0 -60 -31 -50Z', C[0]); P(c, 'M-31 -50 Q0 -61 31 -50 L29 -43 Q0 -53 -29 -43Z', INK); P(c, 'M-22 -46 Q0 -54 22 -46 Q14 -37 0 -38 Q-14 -37 -22 -46Z', '#120e22'); D(c, 0, -62, 6.5, GOLD); D(c, 0, -62, 3, '#fff3c4');
    });
  }
  function cake(i, u) {
    return A.unit('cake' + i % 4, 100, 100, u * 1.0, function (c) {
      var S = [['#ff9ec4', '#ffe1ec', '#ff6f9f'], ['#8a5236', '#f7dcc0', '#5f3422'], ['#ffe27a', '#fff6d6', '#f0b52e'], ['#8fdcc0', '#eafff6', '#4fb596']][i % 4];
      O(c, 0, 32, 42, 11, 'rgba(20,10,40,.22)'); O(c, 0, 28, 42, 12, '#fff'); O(c, 0, 27, 34, 8, '#dfe7f5');
      P(c, 'M-32 0 L26 -12 L32 24 L-28 26Z', S[1]); P(c, 'M-31 9 L28 0 L29.5 8 L-30 16Z', S[2]); P(c, 'M-33 2 Q-14 -28 24 -30 Q34 -22 28 -8 Q22 -2 16 -7 Q8 4 0 -4 Q-8 8 -15 0 Q-24 10 -33 2Z', S[0]); P(c, 'M-20 -8 Q-4 -22 16 -23', null, 'rgba(255,255,255,.6)', 4);
      D(c, 8, -32, 9, '#e2334f'); D(c, 5, -35, 2.8, '#fff'); P(c, 'M9 -40 Q12 -48 20 -48', null, '#4f9e3f', 3);
    });
  }
  function crumb(i, u) { return A.unit('crumb' + i % 3, 40, 40, u * 1.3, function (c) { P(c, ['M-7 2 Q-6 -7 2 -6 Q9 -4 6 4 Q0 9 -7 2Z', 'M-6 -3 Q0 -9 6 -3 Q8 5 0 6 Q-8 6 -6 -3Z', 'M-5 5 Q-9 -4 0 -6 Q8 -5 7 2 Q3 8 -5 5Z'][i % 3], '#c4793a', '#7d4520', 2.4); D(c, -1, -2, 2, '#f4c78e'); }); }
  function sheet(u) { return A.unit('sheet', 100, 100, u * 0.98, function (c) { O(c, 0, 32, 36, 9, 'rgba(20,10,40,.25)'); P(c, 'M-34 30 Q-30 -4 -10 -10 Q4 -30 20 -8 Q34 0 36 30 Q0 40 -34 30Z', lin(c, -20, 34, '#fff', '#cdd6f7')); P(c, 'M-14 -4 Q-20 14 -16 30 M8 -12 Q12 10 8 32 M22 0 Q28 14 26 28', null, 'rgba(110,125,190,.4)', 3); O(c, -5, 7, 4, 6, INK); O(c, 9, 7, 4, 6, INK); }); }
  function icon(name, size) { return name === 'mouse' ? mouse(0, size, '') : A.unit('bulb', 80, 90, size, function (c) { P(c, 'M-11 18 Q-11 8 -18 0 Q-28 -14 -18 -28 Q0 -44 18 -28 Q28 -14 18 0 Q11 8 11 18Z', name === 'on' ? '#fff6cf' : '#39406e', '#3b2508', 4); B(c, -11, 19, 22, 14, 4, '#8a94a8'); P(c, 'M-11 26 H11', null, '#3b2508', 2.5); P(c, 'M-7 -8 L0 2 L7 -8 M0 2 V16', null, name === 'on' ? '#e59a12' : '#7f8ac0', 3.4); }); }

  // ---------- what stands on show, base at 0, 40 in a box of 100 x 130 ----------
  var SHOW = [
    function (c) { P(c, 'M-14 38 Q-34 12 -14 -12 Q-8 -20 -12 -34 H12 Q8 -20 14 -12 Q34 12 14 38Z', lin(c, -34, 38, '#6fb2f2', '#3a6fc4')); P(c, 'M-24 6 Q-12 -4 0 6 T24 6', null, '#fff', 4); P(c, 'M-22 17 Q-11 8 0 17 T22 17', null, '#ffe27a', 4); B(c, -15, -40, 30, 8, 4, '#8fc8ff'); },
    function (c) { B(c, -16, 24, 32, 14, 3, '#c9cfdd'); P(c, 'M-20 26 Q-22 8 -8 4 H8 Q22 8 20 26Z', '#f0f2f8'); D(c, 0, -14, 19, '#fff'); both(function (s) { D(c, s * 18, -30, 11, '#f0f2f8'); D(c, s * 18, -30, 6, '#d5dae8'); P(c, 'M' + (s * 8 - 4) + ' -15 q4 4 8 0', null, '#a5adc4', 2.6); }); P(c, 'M-6 -5 Q0 0 6 -5', null, '#a5adc4', 2.6); both(function (s) { P(c, 'M' + s * 19 + ' -12 Q' + s * 16 + ' -34 0 -36', null, '#8fd18a', 5); }); },
    function (c) { P(c, 'M-34 8 Q-36 -20 -8 -26 Q18 -30 24 -12 L38 2 Q40 14 26 14 L10 12 L6 20 H-22 Q-34 20 -34 8Z', '#fff3da'); P(c, 'M-16 24 L30 20 Q38 26 28 30 H-14 Q-24 30 -16 24Z', '#f0dcb8'); D(c, -10, -8, 8.5, '#6b5236'); O(c, 16, -6, 5, 3.6, '#6b5236'); for (var i = 0; i < 5; i++) P(c, 'M' + (-2 + i * 7) + ' 13 l3 8 l3 -8Z', '#fff', '#d9bf92', 1.4); B(c, -4, 28, 8, 10, 1, '#8a94a8'); },
    function (c) { O(c, 0, 30, 28, 10, '#a3233f'); O(c, 0, 26, 28, 10, '#d13c55'); P(c, 'M-22 24 L-26 -8 L-11 8 L0 -16 L11 8 L26 -8 L22 24 Q0 32 -22 24Z', lin(c, -14, 26, '#ffe88a', '#f0a52a'), '#a8650f', 2.6); D(c, 0, 14, 5, '#e2334f'); both(function (s) { D(c, s * 13, 14, 3.6, '#5ad1ff'); D(c, s * 26, -9, 3.6, '#fff3c4'); }); D(c, 0, -17, 4, '#fff3c4'); },
    function (c) { P(c, 'M0 38 V26 M-16 38 H16', null, '#8a5a34', 6); P(c, 'M-24 -18 Q-34 20 8 28', null, GOLD, 5); D(c, 0, -4, 25, '#4fa8e8'); P(c, 'M-20 -14 Q-8 -26 2 -20 Q6 -8 -6 -4 Q-14 4 -20 -2Z M4 2 Q16 -6 22 4 Q18 18 8 16Z M8 -20 q8 0 10 6 l-8 2Z', '#7fce6b'); O(c, -9, -14, 6, 3.4, 'rgba(255,255,255,.55)', -0.6); },
    function (c) { P(c, 'M-20 38 Q-26 10 -22 -8 Q-18 -34 0 -36 Q18 -34 22 -8 Q26 10 20 38Z', lin(c, -36, 38, '#dfe7f2', '#8d9bb5')); B(c, -20, -12, 40, 9, 3, INK); P(c, 'M0 -36 V38', null, '#6d7a96', 3); for (var i = 0; i < 3; i++) both(function (s) { P(c, 'M' + s * 6 + ' ' + (6 + i * 8) + ' H' + s * 14, null, '#5a6684', 3); }); P(c, 'M0 -36 Q6 -56 28 -48 Q16 -44 14 -32 Q8 -34 0 -36Z', '#e2475f'); },
    function (c) { P(c, 'M-18 38 L-6 -36 M18 38 L6 -36 M0 0 V38', null, '#8a5a34', 5); B(c, -29, -32, 58, 48, 3, GOLD); B(c, -24, -27, 48, 38, 1, '#fff6df'); D(c, 9, -16, 8, '#ff7a5c'); P(c, 'M-24 11 V-2 Q-12 -14 0 -2 T24 -4 V11Z', '#36a8b4'); P(c, 'M-24 11 V5 Q-8 -4 6 6 T24 4 V11Z', '#6a4fb8'); },
    function (c) { P(c, 'M-17 12 H17 L13 38 H-13Z', '#e07a4c'); B(c, -20, 7, 40, 9, 4, '#f09a68'); for (var i = 0; i < 7; i++) { var a = -2.7 + i * 0.38, x = Math.cos(a) * 34, y = Math.sin(a) * 42 + 4; P(c, 'M0 8 Q' + x * 0.3 + ' ' + y * 0.9 + ' ' + x + ' ' + y + ' Q' + x * 0.7 + ' ' + y * 0.3 + ' 0 8Z', i % 2 ? '#3fae6e' : '#2a8a58'); } },
    function (c) { P(c, 'M-15 38 L-23 -4 Q-22 -38 0 -38 Q22 -38 23 -4 L15 38Z', lin(c, -38, 38, '#ffd978', '#e59a2a')); for (var y = 6; y < 36; y += 9) P(c, 'M' + (-20 + y * 0.16) + ' ' + y + ' H' + (20 - y * 0.16), null, '#3a6fc4', 4); O(c, 0, -14, 13, 14, '#c98d52'); both(function (s) { P(c, 'M' + s * 3 + ' -17 h' + s * 7, null, INK, 3); P(c, 'M' + s * 17 + ' -26 Q' + s * 24 + ' -4 ' + s * 15 + ' 2', null, '#3a6fc4', 5); }); P(c, 'M-4 -6 Q0 -4 4 -6', null, INK, 2.4); },
    function (c) { B(c, -22, -34, 44, 72, 5, '#8a4a2e'); B(c, -18, -30, 36, 34, 4, '#6d3622'); D(c, 0, -13, 14, '#fff6df'); P(c, 'M0 -13 V-22 M0 -13 L7 -9', null, INK, 3); B(c, -14, 9, 28, 25, 3, '#3a1c14'); D(c, 0, 24, 6.5, GOLD); P(c, 'M0 9 V20', null, GOLD, 2.6); P(c, 'M-24 -34 L0 -50 L24 -34Z', '#a85f3c'); }
  ];
  function show(i, u) { return A.unit('show' + i % SHOW.length, 100, 130, u * 0.98, SHOW[i % SHOW.length]); }

  // ---------- the room ----------
  // bx, by: upper left corner of the floor; u: a tile
  function room(c, w, h, bx, by, u, g) {
    var W = R.W, H = R.H, fw = W * u, fh = H * u, x, y, i, n = g.room, side = bx - u * 0.35, T = [['#dff1ea', '#c6e2d8', '#9cc7ba'], ['#fde9cf', '#f5d3a8', '#d9a86c'], ['#e4e2fa', '#cbc7f0', '#a29bd6'], ['#ffe1e6', '#f7c3cd', '#dc93a3']][Math.floor((n - 1) / 2) % 4], WALL = [['#2b3a72', '#1f2a57'], ['#6a2f5c', '#4c1f43'], ['#1f5f63', '#154447'], ['#4a3580', '#33235e']][Math.floor((n - 1) / 2) % 4];
    c.fillStyle = lin(c, 0, h, WALL[0], WALL[1]); c.fillRect(0, 0, w, h);
    for (x = (bx % (u * 0.8)) - u; x < w; x += u * 0.8) { c.fillStyle = 'rgba(255,255,255,.035)'; c.fillRect(x, 0, u * 0.4, h); }
    // on a wide screen: paintings on the walls beside the room
    if (side > 90) { var s = Math.min(150, side * 0.62); [0, 1].forEach(function (q) { [0.2, 0.52, 0.84].forEach(function (f, j) { var X = q ? w - side / 2 : side / 2, Y = h * f; frame(c, X, Y, s, s * 0.9, (j + q * 3 + n) % 6); }); }); }
    c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 22; B(c, bx - u * 0.3, by - u * 0.95, fw + u * 0.6, fh + u * 1.3, u * 0.22, '#141a36'); c.restore();
    B(c, bx - u * 0.24, by - u * 0.9, fw + u * 0.48, fh + u * 1.18, u * 0.18, GOLD); B(c, bx - u * 0.16, by - u * 0.82, fw + u * 0.32, fh + u * 1.02, u * 0.12, WALL[0]);
    c.fillStyle = lin(c, by - u * 0.82, by, WALL[0], WALL[1]); c.fillRect(bx - u * 0.1, by - u * 0.8, fw + u * 0.2, u * 0.8); c.fillStyle = GOLD; c.fillRect(bx - u * 0.12, by - u * 0.1, fw + u * 0.24, u * 0.07);
    [0.9, 2.4, 6.6, 8.1].forEach(function (q, j) { frame(c, bx + q * u, by - u * 0.45, u * 0.92, u * 0.52, (j + n) % 6); });
    // terrazzo floor with a pale border
    c.fillStyle = T[0]; c.fillRect(bx, by, fw, fh);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { if ((x + y) % 2) { c.fillStyle = T[1]; c.fillRect(bx + x * u, by + y * u, u + 0.6, u + 0.6); } P(c, 'M' + (bx + x * u) + ' ' + (by + y * u - u * 0.1) + ' l' + u * 0.1 + ' ' + u * 0.1 + ' l' + -u * 0.1 + ' ' + u * 0.1 + ' l' + -u * 0.1 + ' ' + -u * 0.1 + 'Z', T[2]); }
    for (i = 0; i < 160; i++) O(c, bx + A.rnd(i) * fw, by + A.rnd(i * 3 + 1) * fh, u * 0.03, u * 0.02, ['rgba(255,120,120,.35)', 'rgba(80,110,190,.3)', 'rgba(255,255,255,.8)'][i % 3], i);
    c.fillStyle = lin(c, by, by + u * 0.5, 'rgba(20,20,60,.3)', 'rgba(20,20,60,0)'); c.fillRect(bx, by, fw, u * 0.5); c.fillStyle = 'rgba(20,20,60,.12)'; c.fillRect(bx, by, u * 0.12, fh); c.fillRect(bx + fw - u * 0.12, by, u * 0.12, fh);
    hole(c, bx + 4.5 * u, g.up ? by : by + fh, u, g.up, false);
  }
  function hole(c, x, y, u, up, open) {
    if (up) { P(c, 'M' + (x - u * 0.4) + ' ' + y + ' V' + (y - u * 0.36) + ' Q' + x + ' ' + (y - u * 0.96) + ' ' + (x + u * 0.4) + ' ' + (y - u * 0.36) + ' V' + y + 'Z', open ? '#fff3b0' : '#0d1024', open ? '#ffcf4a' : GOLD, u * 0.07); }
    else { P(c, 'M' + (x - u * 0.42) + ' ' + y + ' V' + (y + u * 0.2) + ' H' + (x + u * 0.42) + ' V' + y + 'Z', open ? '#fff3b0' : '#0d1024', open ? '#ffcf4a' : GOLD, u * 0.07); }
    if (!open) for (var i = -1; i < 2; i++) P(c, 'M' + (x + i * u * 0.2) + ' ' + (up ? y - u * 0.05 : y + u * 0.05) + ' V' + (up ? y - u * 0.5 : y + u * 0.18), null, '#8d9bb5', u * 0.05);
  }
  function frame(c, x, y, w, h, i) {
    c.save(); c.translate(x, y); B(c, -w / 2, -h / 2 + h * 0.05, w, h, w * 0.05, 'rgba(0,0,0,.35)'); B(c, -w / 2, -h / 2, w, h, w * 0.05, '#c98d2a'); B(c, -w / 2 + w * 0.03, -h / 2 + w * 0.03, w - w * 0.06, h - w * 0.06, w * 0.03, '#ffdf85'); var a = w * 0.09; c.beginPath(); c.rect(-w / 2 + a, -h / 2 + a, w - a * 2, h - a * 2); c.clip(); var k = Math.max(w, h) / 100; c.scale(k, k);
    if (i === 0) { c.fillStyle = '#9fdcf5'; c.fillRect(-60, -60, 120, 120); P(c, 'M-60 60 V10 L-20 -26 L10 8 L28 -10 L60 24 V60Z', '#4c78b8'); P(c, 'M-20 -26 L-33 -13 L-20 -16 L-9 -13Z', '#fff'); D(c, 28, -26, 8, '#ffe27a'); }
    if (i === 1) { c.fillStyle = '#ffd98a'; c.fillRect(-60, -60, 120, 120); O(c, 0, 14, 22, 26, '#e2475f'); D(c, 0, -14, 15, '#ffd2a8'); P(c, 'M-15 -16 Q0 -38 15 -16Z', '#5b3a29'); D(c, -5, -14, 2, INK); D(c, 5, -14, 2, INK); P(c, 'M-4 -7 Q0 -4 4 -7', null, INK, 2); }
    if (i === 2) { c.fillStyle = '#fff6df'; c.fillRect(-60, -60, 120, 120); D(c, -16, -6, 17, '#e2475f'); B(c, 0, -20, 30, 26, 0, '#3a6fc4'); P(c, 'M-34 26 L0 -8 L24 28Z', '#ffcf4a'); P(c, 'M-44 -24 L42 24', null, INK, 3); }
    if (i === 3) { c.fillStyle = '#22306b'; c.fillRect(-60, -60, 120, 120); for (var q = 0; q < 5; q++) { A.ring(c, -30 + q * 16, -14 + (q % 2) * 16, 7, '#ffe27a', 3); D(c, -30 + q * 16, -14 + (q % 2) * 16, 3, '#fff'); } P(c, 'M-60 40 Q-20 10 20 30 T60 24 V60 H-60Z', '#3f8f6b'); }
    if (i === 4) { c.fillStyle = '#d9f0c4'; c.fillRect(-60, -60, 120, 120); P(c, 'M-14 30 H14 L10 8 H-10Z', '#3a6fc4'); [[-14, -8, '#ff7a8e'], [0, -18, '#ffcf4a'], [14, -8, '#c08cff']].forEach(function (f) { P(c, 'M0 8 L' + f[0] + ' ' + f[1], null, '#4f9e3f', 3); D(c, f[0], f[1], 9, f[2]); D(c, f[0], f[1], 3.4, '#fff'); }); }
    if (i === 5) { c.fillStyle = '#ff9d84'; c.fillRect(-60, -60, 120, 120); D(c, 10, -6, 16, '#ffe9a8'); c.fillStyle = '#31508f'; c.fillRect(-60, 12, 120, 60); P(c, 'M-26 12 L-14 -24 L-2 12Z', '#fff'); P(c, 'M-30 12 H4 L-4 22 H-22Z', '#7a3b28'); }
    c.restore();
  }
  // The stands: seen a little from the front, so each has a top and a front side.
  function stands(c, g, bx, by, u) {
    var x, y, w = g.wall, lift = u * 0.24; function is(a, b) { return R.inside(a, b) && w[R.at(a, b)]; }
    for (y = 0; y < R.H; y++) for (x = 0; x < R.W; x++) if (is(x, y)) { var l = is(x - 1, y) ? 0 : 0.1, r = is(x + 1, y) ? 0 : 0.1, b = is(x, y + 1) ? 0 : 0.08; B(c, bx + (x + l) * u, by + (y + 0.12) * u, u * (1 - l - r) + 0.6, u * (0.92 - b) + u * 0.06, (l || r) ? u * 0.12 : 0, 'rgba(30,20,70,.22)'); }
    for (y = 0; y < R.H; y++) for (x = 0; x < R.W; x++) if (is(x, y)) {
      l = is(x - 1, y) ? 0 : 0.08; r = is(x + 1, y) ? 0 : 0.08; var t = is(x, y - 1) ? 0 : 0.06, d = is(x, y + 1), X = bx + (x + l) * u, V = u * (1 - l - r) + 0.6, top = by + (y + t) * u - (t ? lift : lift + 0.6), hi = u * (d ? 1 : 0.9) - t * u + (t ? 0 : 0.6), rr = u * 0.13;
      if (!d) { B(c, X, top + hi - u * 0.2, V, lift + u * 0.2, [0, 0, r ? rr : 0, l ? rr : 0], '#5b3f8c'); B(c, X, top + hi + lift - u * 0.09, V, u * 0.09, [0, 0, r ? rr * 0.6 : 0, l ? rr * 0.6 : 0], '#3f2a69'); }
      B(c, X, top, V, hi, [t && l ? rr : 0, t && r ? rr : 0, !d && r ? rr : 0, !d && l ? rr : 0], '#efeaff'); B(c, X + (l ? u * 0.07 : 0), top + (t ? u * 0.07 : 0), V - (l ? u * 0.07 : 0) - (r ? u * 0.07 : 0), hi - (t ? u * 0.07 : 0) - (d ? 0 : u * 0.07), 0, '#8a6bc4');
    }
  }
  // What stands on a tile: big things on every other tile, a small glass case where two are joined.
  function thing(c, g, x, y, bx, by, u) {
    var X = bx + (x + 0.5) * u, Y = by + (y + 0.5) * u - u * 0.3, i = Math.floor(A.rnd(x * 13 + y * 29 + g.room * 7) * SHOW.length); if (x > 4) i = Math.floor(A.rnd((8 - x) * 13 + y * 29 + g.room * 7 + 3) * SHOW.length);
    if (x % 2 && y % 2) { O(c, X, Y + u * 0.31, u * 0.3, u * 0.08, 'rgba(30,15,70,.3)'); A.put(c, show(i, u), X, Y - u * 0.12, 1); }
    else A.put(c, box(i, u), X, Y + u * 0.06, 1);
  }
  function box(i, u) { return A.unit('box' + i % 4, 80, 70, u * 0.94, function (c) { B(c, -28, 10, 56, 14, 4, '#c98d2a'); B(c, -26, -20, 52, 34, 5, 'rgba(210,240,255,.4)'); i %= 4; if (i === 0) both(function (s) { O(c, s * 9, -5, 8, 10, '#ff8a3c', s * 0.5); O(c, s * 8, 5, 5, 6, '#ffcf4a', s * 0.3); }); if (i === 1) { D(c, 0, -2, 11, '#d9a06a'); P(c, 'M0 -2 m-7 0 a7 7 0 1 1 7 7 a4 4 0 1 1 -2 -7', null, '#8a5230', 3); } if (i === 2) P(c, 'M0 9 L-13 -5 L-7 -13 H7 L13 -5Z', '#8fe3ff', '#fff', 2); if (i === 3) { D(c, -8, 0, 8, GOLD); D(c, 7, 2, 8, '#f7d97a'); D(c, -1, -7, 7, '#ffe9a8'); } P(c, 'M-20 -14 L-8 -14', null, 'rgba(255,255,255,.9)', 3); K.box(c, -26, -20, 52, 34, 5); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.4; c.stroke(); }); }

  // ---------- the title ----------
  function hall(c, w, h) {
    var i, m = w / 2, fl = h * 0.7; c.fillStyle = lin(c, 0, fl, '#1a2148', '#2b3670', '#3a4688'); c.fillRect(0, 0, w, fl); var n = Math.max(1, Math.round(w / 420)), gap = w / n;
    for (i = 0; i <= n; i++) { var x = i * gap - (n % 2 ? 0 : gap / 2) + (n === 1 ? 0 : 0), ww = Math.min(150, w * 0.32); [x].forEach(function (q) { P(c, 'M' + (q - ww / 2) + ' ' + h * 0.56 + ' V' + h * 0.27 + ' Q' + (q - ww / 2) + ' ' + h * 0.15 + ' ' + q + ' ' + h * 0.13 + ' Q' + (q + ww / 2) + ' ' + h * 0.15 + ' ' + (q + ww / 2) + ' ' + h * 0.27 + ' V' + h * 0.56 + 'Z', lin(c, h * 0.13, h * 0.56, '#5468c4', '#93a5f0'), '#151b3c', 9); if (i === (n > 1 ? 1 : 0)) D(c, q + ww * (n > 1 ? -0.24 : 0.14), h * 0.25, ww * 0.16, '#fff6cf'); for (var s = 0; s < 7; s++) D(c, q - ww * 0.4 + A.rnd(s + i) * ww * 0.8, h * (0.2 + A.rnd(s * 3) * 0.3), 1.6, '#fff'); P(c, 'M' + q + ' ' + h * 0.13 + ' V' + h * 0.56 + ' M' + (q - ww / 2) + ' ' + h * 0.38 + ' H' + (q + ww / 2), null, '#151b3c', 6); }); }
    c.fillStyle = '#151b3c'; c.fillRect(0, fl - 26, w, 26); c.fillStyle = GOLD; c.fillRect(0, fl - 30, w, 5); c.fillStyle = lin(c, fl, h, '#51609f', '#262e5c', '#151b3c'); c.fillRect(0, fl, w, h - fl);
    for (i = -14; i < 15; i++) P(c, 'M' + (m + i * w * 0.07) + ' ' + fl + ' L' + (m + i * w * 0.2) + ' ' + h, null, 'rgba(255,255,255,.07)', 2); for (i = 1; i < 6; i++) P(c, 'M0 ' + (fl + i * i * h * 0.012) + ' H' + w, null, 'rgba(255,255,255,.07)', 2);
  }
  // A big cake on a stand; a slice is missing.
  function grandCake(size) {
    return A.unit('grand', 260, 320, size, function (c) {
      P(c, 'M-86 150 L-74 74 H74 L86 150Z', lin(c, 74, 150, '#e8e2ff', '#a294d4')); B(c, -92, 60, 184, 22, 8, '#fff'); B(c, -98, 142, 196, 18, 6, '#8a7cc0'); B(c, -34, 96, 68, 30, 5, GOLD); P(c, 'M-22 106 H22 M-14 116 H14', null, '#8a5a12', 4);
      O(c, 0, 56, 88, 16, '#dfe7f5'); O(c, 0, 52, 88, 16, '#fff');
      [[72, 6, 48, '#8a5236', '#f7dcc0'], [54, -44, 44, '#ff9ec4', '#ffe1ec'], [35, -88, 40, '#ffe27a', '#fff6d6']].forEach(function (t, n) { B(c, -t[0], t[1], t[0] * 2, t[2], 8, t[4]); B(c, -t[0], t[1] + t[2] * 0.52, t[0] * 2, 8, 0, t[3]); O(c, 0, t[1], t[0], 12, t[3]); for (var i = 0; i < 6; i++) { var x = -t[0] + (i + 0.5) * t[0] / 3; O(c, x, t[1] + 8, t[0] / 6.2, 9 + (i % 2) * 5, t[3]); } for (i = 0; i < 5; i++) D(c, -t[0] * 0.8 + i * t[0] * 0.4, t[1] - 3 + (i % 2) * 3, 4.6, n === 1 ? '#fff' : '#e2475f'); });
      P(c, 'M8 6 L72 0 V52 L34 56Z', '#5f3422'); P(c, 'M8 6 L34 14 V56Z', '#f7dcc0'); P(c, 'M8 25 L34 34 V42 L8 32Z', '#8a5236');
      D(c, 0, -104, 13, '#e2334f'); D(c, -4, -108, 4, '#fff'); P(c, 'M2 -116 Q6 -130 18 -130', null, '#4f9e3f', 4);
    });
  }

  root.Draw = { ready: ready, mouse: mouse, guard: guard, cake: cake, crumb: crumb, sheet: sheet, icon: icon, room: room, hole: hole, stands: stands, thing: thing, hall: hall, grandCake: grandCake, frame: frame };
})(window);
