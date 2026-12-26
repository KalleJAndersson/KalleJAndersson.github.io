/* Milky Wash: how everything looks. The sky is painted once, everything that floats is a ready-made picture. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, B = A.R, lin = A.lin, both = A.both, INK = '#241a4e';
  function outline(c, d, fill, w) { P(c, d, fill, INK, w || 5); }

  // ---------- the sky: a milky way of foam, with planets that turn out to be laundry things ----------
  function blob(c, x, y, r, rgb, a) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  function bubble(c, x, y, r, a) { c.globalAlpha = a; D(c, x, y, r, 'rgba(190,235,255,.16)'); A.ring(c, x, y, r, 'rgba(225,245,255,.75)', Math.max(1, r * 0.07)); c.strokeStyle = 'rgba(255,170,230,.55)'; c.lineWidth = r * 0.1; c.beginPath(); c.arc(x, y, r * 0.82, 0.3, 1.5); c.stroke(); O(c, x - r * 0.38, y - r * 0.42, r * 0.24, r * 0.13, 'rgba(255,255,255,.9)', -0.7); c.globalAlpha = 1; }
  function sky(c, w, h) {
    var i, m = Math.min(w, h), k; c.fillStyle = lin(c, 0, h, '#1b1450', '#33237a', '#1d4a7c'); c.fillRect(0, 0, w, h);
    var L = Math.hypot(w, h), a = -0.62; function along(t, off) { return [w / 2 + Math.cos(a) * (t - 0.5) * L * 1.1 - Math.sin(a) * off, h / 2 + Math.sin(a) * (t - 0.5) * L * 1.1 + Math.cos(a) * off]; }
    [['255,120,200', 0.34, 0.55], ['120,200,255', 0.4, 0.42], ['190,150,255', 0.4, 0.5], ['255,250,240', 0.16, 0.26]].forEach(function (q, n) { for (i = 0; i < 9; i++) { var p = along((i + 0.5) / 9 + (A.rnd(i + n * 9) - 0.5) * 0.08, (A.rnd(i + n * 31) - 0.5) * m * 0.42); blob(c, p[0], p[1], m * q[2] * (0.6 + A.rnd(i + n * 5) * 0.7), q[0], q[1] * 0.62); } });
    for (i = 0; i < 190 * w * h / 5e5 + 60; i++) { c.globalAlpha = 0.25 + A.rnd(i) * 0.75; D(c, A.rnd(i + 0.3) * w, A.rnd(i + 0.7) * h, 0.5 + A.rnd(i + 0.1) * 1.3, i % 7 ? '#fff' : '#ffd9f2'); } c.globalAlpha = 1;
    for (i = 0; i < 30; i++) { var p = along(A.rnd(i + 3), (A.rnd(i + 60) + A.rnd(i + 90) - 1) * m * 0.34); bubble(c, p[0], p[1], 4 + A.rnd(i + 11) * A.rnd(i + 12) * m * 0.05, 0.2); }
    // a button planet, a yarn planet and a moon of soap
    c.globalAlpha = 0.9; k = m / 100; c.save(); c.translate(w * 0.86, h * 0.24); c.scale(k * 0.9, k * 0.9); D(c, 0, 0, 15, '#e0508f'); D(c, -1, -1, 13.5, '#ff7fb5'); A.ring(c, 0, 0, 9.5, '#e0508f', 1.4); both(function (s) { both(function (t) { D(c, s * 3.2, t * 3.2, 1.7, '#7a2560'); }); }); P(c, 'M-3.2 -3.2 L3.2 3.2 M3.2 -3.2 L-3.2 3.2', null, '#fff3c9', 1); O(c, -6, -8, 4, 2, 'rgba(255,255,255,.5)', -0.6); c.restore();
    c.save(); c.translate(w * 0.12, h * 0.78); c.scale(k, k); D(c, 0, 0, 13, '#2f9fb0'); c.beginPath(); c.arc(0, 0, 13, 0, 7); c.clip(); for (i = -4; i < 5; i++) { P(c, 'M-15 ' + (i * 4 - 5) + ' Q0 ' + (i * 4 + 6) + ' 15 ' + (i * 4 - 5), null, i % 2 ? '#7fe6dc' : '#48c2c4', 1.7); } for (i = 0; i < 4; i++) P(c, 'M' + (-10 + i * 5) + ' -14 Q' + (i * 5 - 1) + ' 0 ' + (-8 + i * 5) + ' 14', null, 'rgba(255,255,255,.35)', 1.2); blob(c, 6, 7, 16, '20,20,80', 0.55); c.restore();
    c.save(); c.translate(w * 0.2, h * 0.13); c.rotate(-0.3); c.scale(k * 0.6, k * 0.6); B(c, -13, -8, 26, 16, 7, '#d9a53a'); B(c, -12.4, -8.4, 25, 14.6, 6.6, '#ffe08a'); B(c, -8, -5, 16, 7, 3.4, '#f0bd55'); [[13, -10, 4], [17, -5, 2.6], [-13, 8, 3.6]].forEach(function (q) { bubble(c, q[0], q[1], q[2], 0.9); }); c.restore(); c.globalAlpha = 1;
    var g = c.createRadialGradient(w / 2, h / 2, m * 0.4, w / 2, h / 2, L * 0.6); g.addColorStop(0, 'rgba(15,8,50,0)'); g.addColorStop(1, 'rgba(15,8,50,.6)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  }

  // ---------- socks: a colour and a pattern each, so nobody has to tell colours apart ----------
  var SOCKS = [['#ff5a6e', '#fff', 'stripes'], ['#ffd23f', '#e0568a', 'dots'], ['#3fb8ff', '#fff', 'stars'], ['#58cf7a', '#1d6b4a', 'zigzag'], ['#b47aff', '#ffe27a', 'hearts'], ['#ff9438', '#5a2f8f', 'checks'], ['#fff', '#ff5a6e', 'plain'], ['#2f4fc0', '#ffd23f', 'moons'], ['#ff9ad1', '#c43f8a', 'diamonds'], ['#4a4460', '#7fe6dc', 'bones']];
  var FOOT = 'M-13 -31 H11 Q14 -31 14 -27 V-2 Q15 4 24 9 Q35 16 31 26 Q28 33 17 32 L-2 29 Q-16 27 -16 13 V-27 Q-16 -31 -13 -31Z';
  function star(c, x, y, r, f) { var d = 'M', i; for (i = 0; i < 10; i++) { var a = i * 0.6283 - 1.5708, q = i % 2 ? r * 0.45 : r; d += (i ? 'L' : '') + (x + Math.cos(a) * q) + ' ' + (y + Math.sin(a) * q); } P(c, d + 'Z', f); }
  function sockArt(c, kind) {
    var q = SOCKS[kind], i, p2 = q[1]; P(c, FOOT, null, '#fff', 11); P(c, FOOT, q[0], INK, 5); c.save(); c.clip(new Path2D(FOOT));
    if (q[2] === 'stripes') for (i = 0; i < 5; i++) P(c, 'M-20 ' + (-17 + i * 11) + ' H38', null, p2, 4.6);
    if (q[2] === 'dots') [[-7, -13], [6, -8], [-5, 2], [6, 10], [-7, 16], [17, 17], [8, 25]].forEach(function (o) { D(c, o[0], o[1], 3.5, p2); });
    if (q[2] === 'stars') [[-1, -11], [-6, 6], [8, 14], [22, 22]].forEach(function (o) { star(c, o[0], o[1], 6.5, p2); });
    if (q[2] === 'zigzag') for (i = 0; i < 4; i++) P(c, 'M-18 ' + (-12 + i * 12) + ' l7 -6 7 6 7 -6 7 6 7 -6 7 6 7 -6', null, p2, 3.6);
    if (q[2] === 'hearts') [[-1, -10], [-6, 6], [7, 13], [21, 20]].forEach(function (o) { P(c, 'M' + o[0] + ' ' + (o[1] + 6) + ' c-11 -7 -5 -14 0 -8 c5 -6 11 1 0 8Z', p2); });
    if (q[2] === 'checks') { for (i = 0; i < 8; i++) for (var n = 0; n < 8; n++) if ((i + n) % 2) { c.fillStyle = p2; c.fillRect(-20 + i * 8, -24 + n * 8, 8, 8); } }
    if (q[2] === 'moons') [[-1, -11], [-6, 7], [9, 15], [23, 22]].forEach(function (o) { D(c, o[0], o[1], 5.5, p2); D(c, o[0] + 2.6, o[1] - 1.6, 4.6, q[0]); });
    if (q[2] === 'diamonds') for (i = 0; i < 4; i++) { P(c, 'M' + (-8 + (i > 1 ? (i - 1) * 13 : 7)) + ' ' + (-20 + i * 13) + ' l7 8 -7 8 -7 -8Z', p2); }
    if (q[2] === 'bones') [[-1, -10], [-3, 7], [14, 18]].forEach(function (o) { P(c, 'M' + (o[0] - 5) + ' ' + (o[1] + 2) + ' l10 -4', null, p2, 3.4); [[-6, 0], [-5, 4], [5, -4], [6, 0]].forEach(function (z) { D(c, o[0] + z[0], o[1] + z[1], 2.3, p2); }); });
    P(c, 'M-18 14 Q-8 18 -4 32 H-20Z M36 10 Q22 14 21 34 H40Z', q[2] === 'plain' ? p2 : 'rgba(255,255,255,.35)'); B(c, -18, -33, 34, 10, 0, q[2] === 'plain' ? p2 : 'rgba(255,255,255,.55)'); c.restore(); P(c, FOOT, null, INK, 4.5);
  }
  function sock(kind, size) { return A.unit('sock' + kind, 80, 80, size, function (c) { c.translate(-6, 0); sockArt(c, kind); }); }
  function halo(ok, size) { return A.unit('halo' + ok, 120, 120, size, function (c) { var g = c.createRadialGradient(0, 0, 20, 0, 0, 58); g.addColorStop(0, ok ? 'rgba(255,226,122,.75)' : 'rgba(255,70,90,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); D(c, 0, 0, 58, g); A.ring(c, 0, 0, 44, ok ? '#ffe27a' : '#ff6a7a', 4); }); }

  // ---------- laundry ----------
  var CLOTH = [['#ff8f7a', '#d95a52', '#ffe0c9'], ['#6fc7ff', '#3a86d0', '#e6f6ff'], ['#9be08a', '#4fa85c', '#f1ffe0'], ['#d6a4ff', '#9660d6', '#fff0ff']];
  function big(look, size) {      // a round bag full of washing, tied with a string
    return A.unit('big' + look, 124, 124, size, function (c) {
      var q = CLOTH[look], i; outline(c, 'M-14 -42 Q-30 -60 -16 -60 Q-4 -50 0 -58 Q6 -50 18 -60 Q30 -58 14 -42Z', q[2]); outline(c, 'M0 -44 C34 -44 54 -18 50 14 C48 42 24 52 0 52 C-24 52 -48 42 -50 14 C-54 -18 -34 -44 0 -44Z', lin(c, -44, 52, q[0], q[0], q[1]));
      c.save(); c.clip(new Path2D('M0 -44 C34 -44 54 -18 50 14 C48 42 24 52 0 52 C-24 52 -48 42 -50 14 C-54 -18 -34 -44 0 -44Z')); for (i = 0; i < 13; i++) D(c, -46 + A.rnd(i + look) * 92, -34 + A.rnd(i + 30) * 84, 5.5, q[2]); O(c, 14, 40, 52, 22, 'rgba(40,10,80,.16)'); c.restore(); P(c, 'M-16 -36 Q-34 -26 -38 -4 M4 -34 Q14 -26 16 -12 M20 -32 Q34 -24 40 -6', null, q[1], 4); P(c, 'M-24 -20 Q-34 -8 -34 8', null, 'rgba(255,255,255,.7)', 5); P(c, 'M-17 -42 Q0 -34 17 -42', null, '#ffe27a', 7); P(c, 'M8 -40 Q22 -34 20 -24', null, '#ffe27a', 4);
      c.save(); c.translate(-20, 48); c.rotate(0.5); c.scale(0.5, 0.5); sockArt(c, look); c.restore();
    });
  }
  function small(look, size) {      // a crumpled heap of clothes
    return A.unit('small' + look, 84, 84, size, function (c) {
      var q = CLOTH[look]; outline(c, 'M-34 -4 Q-40 -24 -20 -28 Q-10 -40 6 -33 Q26 -38 31 -19 Q42 -4 33 12 Q34 32 13 31 Q-2 40 -16 31 Q-37 30 -34 10 Q-40 4 -34 -4Z', lin(c, -36, 36, q[0], q[1])); P(c, 'M-28 -18 Q-6 -8 8 -30 M-32 4 Q-6 0 2 -14 Q12 4 32 -6 M-22 26 Q-4 10 14 28 M6 6 Q18 10 28 22', null, 'rgba(50,15,90,.4)', 4); P(c, 'M-20 -22 Q-10 -20 -4 -28 M10 -24 Q22 -26 26 -16', null, 'rgba(255,255,255,.7)', 4.5); outline(c, 'M-12 2 Q2 -4 10 6 L4 20 Q-8 22 -16 14Z', q[2], 4); D(c, -2, 9, 3, q[1]);
    });
  }
  function white(pic) { return K.pic('w' + pic.width + pic.key, pic.width / 2, pic.height / 2, function (c) { c.drawImage(pic, 0, 0, pic.width / 2, pic.height / 2); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#fff'; c.fillRect(0, 0, pic.width, pic.height); }); }

  // ---------- the ship: a washing machine with a cat behind the glass, pointing up ----------
  function ship(size, sad) {
    return A.unit('ship' + (sad ? 's' : ''), 120, 130, size, function (c) {
      both(function (s) { outline(c, 'M' + s * 26 + ' 2 L' + s * 50 + ' 26 L' + s * 48 + ' 44 L' + s * 26 + ' 34Z', '#ff7a8e'); outline(c, 'M' + (s * 17 - 10) + ' 34 h20 l4 14 h-28Z', '#7a86a8'); }); outline(c, 'M-11 -34 L-8 -58 H8 L11 -34Z', '#ffd23f'); B(c, -11, -62, 22, 9, 4, INK); B(c, -8, -60, 16, 5, 2, '#5ad1ff');
      outline(c, 'M-24 -40 H24 Q34 -40 34 -30 V30 Q34 40 24 40 H-24 Q-34 40 -34 30 V-30 Q-34 -40 -24 -40Z', lin(c, -40, 40, '#fff', '#eef4ff', '#b9c6e6')); P(c, 'M-33 -22 H33', null, '#c4cfe6', 3.5); B(c, -28, -35, 18, 8, 3, '#5ad1ff'); D(c, 14, -31, 4, '#ff5a6e'); D(c, 25, -31, 4, '#ffd23f');
      D(c, 0, 8, 27, INK); D(c, 0, 8, 24, '#cfd9ee'); D(c, 0, 8, 19.5, INK); c.save(); c.beginPath(); c.arc(0, 8, 17.5, 0, 7); c.clip(); c.fillStyle = '#7fd4ff'; c.fillRect(-20, -12, 40, 42); O(c, 0, 28, 24, 9, '#fff');
      both(function (s) { P(c, 'M' + s * 13 + ' 4 L' + s * 13 + ' -10 L' + s * 3 + ' -4Z', '#8a7fb0', INK, 2.4); }); O(c, 0, 9, 14, 12, INK); O(c, 0, 9, 12.4, 10.4, '#a99bd0'); O(c, 0, 14, 7, 5, '#fff'); both(function (s) { if (sad) P(c, 'M' + (s * 5.5 - 2.5) + ' 4 l5 5 m0 -5 l-5 5', null, INK, 2); else { O(c, s * 5.5, 6.5, 2.7, 3.4, INK); D(c, s * 5.5 - 0.8, 5.3, 1, '#fff'); } }); O(c, 0, 12, 2, 1.5, '#ff7a8e'); if (sad) O(c, 0, 17, 2.4, 2, INK); else P(c, 'M-3.4 14.5 q1.7 2.4 3.4 0 q1.7 2.4 3.4 0', null, INK, 1.5); c.restore(); O(c, -8, -1, 5, 3, 'rgba(255,255,255,.75)', -0.7);
    });
  }
  function flame(size, n) { return A.unit('flame' + n, 60, 80, size, function (c) { var l = [30, 22, 36][n]; P(c, 'M-10 -26 H10 Q14 -6 0 ' + l + ' Q-14 -6 -10 -26Z', '#ff9438'); P(c, 'M-6 -26 H6 Q8 -10 0 ' + (l - 16) + ' Q-8 -10 -6 -26Z', '#fff3b0'); }); }
  function shot(size) { return A.unit('shot', 60, 60, size, function (c) { D(c, 0, 0, 24, 'rgba(120,220,255,.55)'); bubble(c, 0, 0, 24, 1); D(c, 0, 0, 12, 'rgba(255,255,255,.7)'); }); }
  function shield(size) { return A.unit('shield', 120, 120, size, function (c) { bubble(c, 0, 0, 55, 0.95); }); }
  function moth(pose, size) {
    return A.unit('moth' + pose, 120, 100, size, function (c) {
      both(function (s) { var up = pose ? 10 : -6; outline(c, 'M' + s * 6 + ' 0 Q' + s * 26 + ' ' + (-44 - up) + ' ' + s * 52 + ' ' + (-28 + up) + ' Q' + s * 56 + ' 4 ' + s * 8 + ' 10Z', '#e8d3ff'); outline(c, 'M' + s * 6 + ' 8 Q' + s * 40 + ' ' + (8 + up * 0.6) + ' ' + s * 34 + ' ' + (32 + up * 0.4) + ' Q' + s * 16 + ' 40 ' + s * 5 + ' 18Z', '#c9a8f0'); D(c, s * 33, -18 + up * 0.5, 7, '#8a5fd0'); D(c, s * 33, -18 + up * 0.5, 3.4, '#ffe27a'); P(c, 'M' + s * 5 + ' -18 Q' + s * 10 + ' -36 ' + s * 20 + ' -36', null, INK, 3.4); });
      outline(c, 'M0 -14 Q13 -10 12 10 Q10 34 0 38 Q-10 34 -12 10 Q-13 -10 0 -14Z', '#fff0c9'); P(c, 'M-10 12 H10 M-9 22 H9', null, '#c79a5a', 3.4); D(c, 0, -12, 15, INK); D(c, 0, -12, 12, '#fff6e4'); both(function (s) { D(c, s * 5.5, -13, 4.4, INK); D(c, s * 5.5 - 1.2, -14.6, 1.5, '#fff'); }); P(c, 'M-4 -5 L-2 -1 L0 -5 L2 -1 L4 -5Z', '#fff', INK, 1.6);
    });
  }
  function iron(size) { return A.unit('iron', 130, 100, size, function (c) { var g = c.createRadialGradient(0, 20, 5, 0, 20, 62); g.addColorStop(0, 'rgba(255,130,60,.8)'); g.addColorStop(1, 'rgba(255,90,40,0)'); D(c, 0, 14, 48, g); outline(c, 'M-48 26 Q-50 -10 -10 -14 H14 Q48 -8 56 26Z', lin(c, -14, 26, '#ff6a7a', '#c43350')); P(c, 'M-40 -4 Q-46 -36 -16 -36 H16 Q34 -34 30 -10', null, INK, 17); P(c, 'M-40 -4 Q-46 -36 -16 -36 H16 Q34 -34 30 -10', null, '#4f4a78', 8); outline(c, 'M-52 26 H60 L56 36 H-48Z', '#ffd9b0'); both(function (s) { D(c, s * 11, 4, 6, '#fff'); D(c, s * 11 + 2, 5, 3.2, INK); }); P(c, 'M-20 -6 L-5 0 M20 -6 L5 0', null, INK, 4); P(c, 'M-7 16 Q0 11 7 16', null, INK, 3); }); }
  function warn(size) { return A.unit('warn', 90, 90, size, function (c) { P(c, 'M0 -34 L38 32 H-38Z', '#ffd23f', INK, 8); P(c, 'M0 -12 V10', null, INK, 8); D(c, 0, 21, 4.6, INK); }); }
  function box(size) { return A.unit('box', 90, 100, size, function (c) { var g = c.createRadialGradient(0, 0, 10, 0, 0, 46); g.addColorStop(0, 'rgba(120,230,255,.8)'); g.addColorStop(1, 'rgba(120,230,255,0)'); D(c, 0, 0, 46, g); outline(c, 'M-24 -30 H24 V34 H-24Z', lin(c, -30, 34, '#ffd23f', '#ff9438')); outline(c, 'M-24 -30 L-14 -40 H34 L24 -30Z', '#fff0b0'); outline(c, 'M24 -30 L34 -40 V24 L24 34Z', '#d9701e'); D(c, 0, 2, 17, '#fff'); [[-6, 0, 6], [5, -3, 7], [2, 8, 5]].forEach(function (q) { D(c, q[0], q[1], q[2], '#5ad1ff'); D(c, q[0] - 1.6, q[1] - 1.8, 1.8, '#fff'); }); }); }
  function peg(size, on) { return A.unit('peg' + (on ? 1 : 0), 30, 50, size, function (c) { outline(c, 'M-7 -18 H7 L5 16 H1 V-2 H-1 V16 H-5Z', on ? '#f0b26a' : '#a997d6', 4); P(c, 'M-6 -4 H6', null, '#cfd6e4', 3); }); }
  function heart(size) { return A.unit('heart', 60, 56, size, function (c) { P(c, 'M0 22 C-36 -4 -20 -30 0 -11 C20 -30 36 -4 0 22Z', '#ff5a6e', '#fff', 4); }); }

  root.Draw = { sky: sky, SOCKS: SOCKS, sock: sock, halo: halo, big: big, small: small, white: white, ship: ship, flame: flame, shot: shot, shield: shield, moth: moth, iron: iron, warn: warn, box: box, peg: peg, heart: heart };
})(window);
