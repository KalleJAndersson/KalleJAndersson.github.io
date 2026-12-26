/* Bear Minimum: how everything looks. Tiles, bears and the mole are ready-made pictures. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, B = A.R, lin = A.lin, both = A.both, INK = '#2b1a18';
  // The layers of the ground, from the grass down: light, middle, dark, the tunnel, what lies in the soil
  var LAYERS = [
    ['#d59a5c', '#b9763f', '#8a5230', '#3a2118', 'leaf'], ['#dd7f5f', '#bd5746', '#8a3a36', '#35191b', 'stone'], ['#7fc08c', '#4f9670', '#33694f', '#142c26', 'shroom'],
    ['#7fb6f0', '#4c82c9', '#335a9b', '#13203f', 'crystal'], ['#c08cf0', '#8d5dcb', '#613c99', '#231540', 'gem'], ['#ffb05c', '#e07a36', '#a64e22', '#3c1810', 'bone']
  ];
  function layer(n) { return LAYERS[n % LAYERS.length]; }

  function decor(c, kind, i, L) {
    var x = -24 + A.rnd(i * 3) * 48, y = -18 + A.rnd(i * 5 + 1) * 40, r = A.rnd(i * 7 + 2) * 6;
    c.save(); c.translate(x, y); c.rotate(r);
    if (kind === 'leaf') { P(c, 'M0 -11 Q12 -4 0 13 Q-12 -4 0 -11Z', i % 2 ? '#f0a03c' : '#d9552e'); P(c, 'M0 -8 V13', null, 'rgba(90,40,20,.45)', 2); }
    if (kind === 'stone') { P(c, 'M-12 6 Q-13 -7 -2 -9 Q11 -9 12 2 Q10 9 -2 9Z', '#e8b49c'); O(c, -3, -3, 5, 3, 'rgba(255,255,255,.4)'); }
    if (kind === 'shroom') { c.rotate(-r + 0.2); P(c, 'M-4 0 Q-5 12 -6 15 H6 Q5 12 4 0Z', '#fff2d9'); P(c, 'M-15 2 Q-12 -14 0 -14 Q12 -14 15 2 Q0 6 -15 2Z', '#ff7a6e'); D(c, -5, -6, 2.8, '#fff'); D(c, 6, -4, 2.2, '#fff'); }
    if (kind === 'crystal') { c.rotate(-r + 0.3); P(c, 'M-7 12 L-12 -2 L-6 -14 L0 -2 L0 12Z', '#d2ecff'); P(c, 'M0 12 L0 -2 L7 -10 L12 0 L8 12Z', '#9fd0ff'); }
    if (kind === 'gem') { P(c, 'M0 12 L-12 -3 L-6 -11 H6 L12 -3Z', '#ffb0ee'); P(c, 'M0 12 L-5 -3 L0 -11 L5 -3Z', '#ffe0fa'); }
    if (kind === 'bone') { P(c, 'M-9 0 H9', null, '#fff0d4', 6); both(function (s) { D(c, s * 11, -3.5, 4.4, '#fff0d4'); D(c, s * 11, 3.5, 4.4, '#fff0d4'); }); }
    c.restore();
  }
  // near: can be dug now (bright, with a lit edge); otherwise it lies in the dark.
  function soil(n, i, near, u) {
    return K.pic('soil' + n % 6 + '.' + i + near + Math.round(u), u, u, function (c) {
      var L = layer(n), e = u * 0.035, r = u * 0.2; c.save();
      B(c, e, e + u * 0.05, u - e * 2, u - e * 2 - u * 0.05, r, L[2]); K.box(c, e, e, u - e * 2, u - e * 2 - u * 0.09, r); c.fillStyle = lin(c, 0, u, L[0], L[1]); c.fill(); c.clip();
      c.translate(u / 2, u / 2); c.scale(u / 100, u / 100);
      for (var k = 0; k < 6; k++) O(c, -45 + A.rnd(i * 11 + k) * 90, -42 + A.rnd(i * 13 + k * 3) * 84, 3 + A.rnd(k + i) * 4, 2.6, k % 2 ? 'rgba(255,255,255,.2)' : 'rgba(40,10,10,.16)', A.rnd(k) * 3);
      if (i % 4 === 1) decor(c, L[4], i, L); if (i % 4 === 3) P(c, 'M-50 ' + (-20 + i * 3) + ' Q-10 ' + (-30 + i * 6) + ' 0 0 T50 ' + (10 + i), null, 'rgba(60,20,10,.18)', 5);
      P(c, 'M-34 -40 H20', null, 'rgba(255,255,255,.45)', 6); c.restore();
      if (!near) { K.box(c, e, e, u - e * 2, u - e * 2, r); c.fillStyle = 'rgba(30,14,24,.42)'; c.fill(); }
    });
  }
  var NUM = ['', '#8fe0ff', '#9be88a', '#ffd84d', '#ff9f52', '#ff6f6f', '#ff8ad8', '#d6a2ff', '#fff'];
  function digit(n, u) { return A.word(n, u * 0.56, NUM[n], 'rgba(15,6,10,.75)'); }

  // A bear from the front, drawn in 100 x 100. mood: 'zz' asleep, 'grr' awake and cross
  var FUR = [['#b27748', '#8f5a34', '#f0cfa4'], ['#8a5a44', '#6a4132', '#e8c3a0'], ['#d9a066', '#b87f48', '#fff0d2'], ['#7f7488', '#5f556a', '#e9dcea']];
  function head(c, look, mood) {
    var F = FUR[look % 4]; both(function (s) { D(c, s * 25, -23, 13, F[1]); D(c, s * 25, -22, 7, '#e9a08c'); });
    O(c, 0, 0, 36, 31, lin(c, -30, 32, F[0], F[0], F[1])); O(c, 0, 12, 18, 13, F[2]); O(c, 0, 5, 7.5, 5.4, INK); O(c, -2, 3.4, 2.4, 1.4, 'rgba(255,255,255,.6)');
    both(function (s) { O(c, s * 25, 9, 6, 4, 'rgba(255,110,110,.35)'); });
    if (mood === 'zz') { both(function (s) { P(c, 'M' + (s * 16 - 6) + ' -5 q6 6 12 0', null, INK, 3.4); }); P(c, 'M-5 15 Q0 19 5 15', null, INK, 3); }
    else { both(function (s) { D(c, s * 15, -6, 8, '#fff'); D(c, s * 13.5, -5, 4.2, INK); P(c, 'M' + s * 26 + ' -19 L' + s * 7 + ' -12', null, INK, 5); }); P(c, 'M-13 14 Q0 8 13 14 Q14 29 0 30 Q-14 29 -13 14Z', '#7c1f2c'); P(c, 'M-10 14 l4 6 l4 -7Z M10 14 l-4 6 l-4 -7Z', '#fff'); O(c, 0, 26, 7, 4, '#ff7a8e'); }
  }
  function cap(c, color) { P(c, 'M-26 -17 Q-18 -46 14 -47 Q36 -44 41 -22 Q30 -31 25 -17 Q0 -27 -26 -17Z', color); P(c, 'M-28 -15 Q0 -28 28 -15', null, '#fff', 9); D(c, 41, -19, 7, '#fff'); }
  var CLOTH = [['#ff7a8e', '#ffd0d8'], ['#5aa9f0', '#cfe8ff'], ['#7ac96b', '#e2f7cf'], ['#b98af0', '#ecdcff'], ['#ffb52e', '#fff0c2']];
  function blanketOn(c, i) { var q = CLOTH[i % 5]; c.save(); P(c, 'M-44 16 Q-22 9 0 14 Q22 19 44 13 V48 H-44Z', q[0]); c.beginPath(); c.moveTo(-44, 16); c.quadraticCurveTo(-22, 9, 0, 14); c.quadraticCurveTo(22, 19, 44, 13); c.lineTo(44, 48); c.lineTo(-44, 48); c.closePath(); c.clip(); for (var x = -40; x < 50; x += 20) for (var y = 24; y < 50; y += 14) D(c, x + (y % 28 ? 10 : 0), y, 4, q[1]); c.restore(); P(c, 'M-44 17 Q-22 10 0 15 Q22 20 44 14', null, q[1], 7); }
  function sleeper(i, u) { return A.unit('sleep' + i % 20, 100, 100, u, function (c) { K.box(c, -44, -44, 88, 88, 18); c.save(); c.clip(); c.fillStyle = 'rgba(255,220,160,.16)'; c.fillRect(-50, -50, 100, 100); c.save(); c.translate(0, -2); c.scale(0.94, 0.94); head(c, i, 'zz'); cap(c, CLOTH[i % 5][0]); c.restore(); blanketOn(c, i); c.restore(); }); }
  function angry(i, u) { return A.unit('grr' + i % 4, 120, 120, u * 1.2, function (c) { both(function (s) { O(c, s * 40, 26, 12, 13, FUR[i % 4][0], s * 0.4); P(c, 'M' + s * 34 + ' 16 l' + s * 1 + ' -7 M' + s * 41 + ' 14 l' + s * 2 + ' -7 M' + s * 48 + ' 18 l' + s * 4 + ' -5', null, '#fff', 3.4); }); head(c, i, 'grr'); }); }
  function zed(u) { return A.word('z', u * 0.4, '#fff', 'rgba(40,20,60,.6)'); }

  // The mole with its helmet lamp. pose 0/1: paws
  function mole(pose, u, look) {
    return A.unit('mole' + pose + (look || ''), 120, 130, u * 1.12, function (c) {
      O(c, 0, 48, 34, 7, 'rgba(0,0,0,.3)'); P(c, 'M-30 44 Q-38 -10 -22 -26 Q0 -40 22 -26 Q38 -10 30 44 Q0 54 -30 44Z', lin(c, -34, 50, '#6d6484', '#453d5c')); O(c, 0, 28, 19, 20, '#8f86a8');
      both(function (s) { var q = pose ? s * 6 : -s * 6; O(c, s * 31, 14 + q, 12, 10, '#ffb39c', s * 0.5); for (var i = -1; i < 2; i++) P(c, 'M' + (s * 36 + i * 5) + ' ' + (20 + q - Math.abs(i) * 2) + ' l' + s * 3 + ' 8', null, '#fff4e6', 4); O(c, s * 13, 48, 11, 5.5, '#ffb39c'); });
      both(function (s) { if (look === 'eek') { D(c, s * 11, -9, 7, '#fff'); D(c, s * 11, -9, 3, INK); } else { D(c, s * 11, -8, 4.6, INK); D(c, s * 11 - 1.4, -9.6, 1.6, '#fff'); } O(c, s * 20, 1, 5, 3.4, 'rgba(255,120,140,.45)'); });
      O(c, 0, 2, 10, 7.5, '#ff8f9c'); O(c, -3, -1, 3.4, 2, 'rgba(255,255,255,.75)'); if (look === 'eek') O(c, 0, 16, 5, 6, '#4a2030'); else P(c, 'M-6 12 Q0 18 6 12', null, INK, 3);
      P(c, 'M-26 -20 Q-26 -50 0 -51 Q26 -50 26 -20 Q0 -28 -26 -20Z', lin(c, -50, -18, '#ffe07a', '#f0a52a')); P(c, 'M-30 -18 Q0 -29 30 -18', null, '#cf7d14', 6); D(c, 0, -35, 10, '#8a5a34'); D(c, 0, -35, 7.5, '#fffbe0');
    });
  }
  function gem(u) { return A.unit('honey', 80, 80, u * 0.72, function (c) { P(c, 'M-22 -14 C-36 -2 -34 28 -18 30 H18 C34 28 36 -2 22 -14Z', lin(c, -14, 30, '#ffcf4a', '#e58a1a')); P(c, 'M-26 -4 Q-16 8 -10 -2 Q-3 14 4 0 Q12 10 18 -2 Q23 4 26 -5 L22 -16 H-22Z', '#fff0ae'); B(c, -24, -27, 48, 13, 5, '#9a5f38'); O(c, -19, 10, 3.4, 9, 'rgba(255,255,255,.6)', 0.15); }); }
  function fly(u) { return A.unit('jar', 80, 90, u * 0.78, function (c) { B(c, -22, -22, 44, 54, 13, 'rgba(255,240,150,.35)'); K.box(c, -22, -22, 44, 54, 13); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); B(c, -20, -34, 40, 13, 5, '#c98d52'); [[-7, 2], [9, -7], [3, 17]].forEach(function (q) { D(c, q[0], q[1], 9, 'rgba(255,240,120,.5)'); D(c, q[0], q[1], 4.6, '#fff59a'); }); }); }
  function heart(size) { return A.unit('heart', 60, 56, size, function (c) { P(c, 'M0 22 C-36 -4 -20 -30 0 -11 C20 -30 36 -4 0 22Z', '#ff5a6e', '#fff', 4); }); }
  function claw(size) { return A.unit('claw', 80, 90, size, function (c) { c.rotate(0.5); P(c, 'M0 -34 V8', null, '#6d4030', 12); P(c, 'M0 -34 V8', null, '#c98d52', 7); P(c, 'M-11 -37 H11', null, '#6d4030', 12); P(c, 'M-11 -37 H11', null, '#e5b26a', 7); P(c, 'M-15 4 H15 V20 Q13 36 0 42 Q-13 36 -15 20Z', '#dfe7f2', '#4d5a70', 4); P(c, 'M0 10 V32', null, '#9fb0c4', 4); }); }
  function quilt(size) { return A.unit('quilt', 90, 80, size, function (c) { c.save(); c.rotate(-0.1); B(c, -34, -22, 68, 50, 9, '#c94b62'); B(c, -34, -26, 68, 50, 9, '#ff7a8e'); for (var i = 0; i < 8; i++) D(c, -25 + (i % 4) * 17, -2 + Math.floor(i / 4) * 15, 4, '#ffe3e8'); B(c, -34, -26, 68, 14, 7, '#fff'); c.restore(); }); }
  function lantern(size) { return A.unit('lantern', 76, 90, size, function (c) { D(c, 0, 4, 34, 'rgba(255,220,110,.35)'); P(c, 'M-12 -30 Q0 -44 12 -30', null, '#fff', 4); P(c, 'M-20 -18 L-10 -30 H10 L20 -18Z', '#5a3a2a', '#fff', 3); B(c, -17, -17, 34, 38, 6, '#ffe98f'); P(c, 'M0 18 Q-15 9 -1 -13 Q15 7 0 18Z', '#ff7a2e'); P(c, 'M0 17 Q-7 11 0 1 Q7 11 0 17Z', '#fff3b0'); B(c, -23, 19, 46, 12, 5, '#5a3a2a'); }); }

  // ---------- above the ground ----------
  function tree(c, x, y, k, a, b, d) { c.save(); c.translate(x, y); c.scale(k, k); P(c, 'M-7 4 Q-4 -30 -7 -60 H7 Q4 -30 9 4Z', '#6b4028'); P(c, 'M0 -30 L18 -52 M0 -40 L-16 -58', null, '#6b4028', 6); [[-24, -66, 23], [24, -66, 23], [0, -88, 32], [0, -62, 24]].forEach(function (q) { D(c, q[0], q[1] + 5, q[2], d); }); [[-24, -70, 21], [24, -70, 21], [0, -92, 30], [0, -66, 22]].forEach(function (q) { D(c, q[0], q[1], q[2], b); }); [[-28, -78, 10], [-9, -104, 13], [20, -78, 9]].forEach(function (q) { O(c, q[0], q[1], q[2], q[2] * 0.7, a, -0.5); }); c.restore(); }
  function hill(c, w, y, high, n, fill, h) { c.fillStyle = fill; c.beginPath(); c.moveTo(0, h); c.lineTo(0, y); for (var i = 0; i < n; i++) c.quadraticCurveTo(w * (i + 0.5) / n, y - high * (0.6 + A.rnd(i + n)), w * (i + 1) / n, y); c.lineTo(w, h); c.fill(); }
  // y: where the grass begins
  function above(c, w, h, y) {
    c.fillStyle = lin(c, 0, y, '#6fb7e8', '#ffd9a0', '#ff9f6b'); c.fillRect(0, 0, w, y + 4); var s = Math.min(w, 700); D(c, w * 0.5 + s * 0.3, y * 0.55, s * 0.13, 'rgba(255,245,200,.4)'); D(c, w * 0.5 + s * 0.3, y * 0.55, s * 0.085, '#fff3c4');
    hill(c, w, y - 34, 60, Math.ceil(w / 260), '#e39a7a', y); hill(c, w, y - 12, 44, Math.ceil(w / 190), '#c9704f', y);
    var n = Math.ceil(w / 74), C = [['#ffd36b', '#f5a03a', '#d07a24'], ['#ff9f6b', '#e8623c', '#b8432c'], ['#ffe27a', '#f0b83a', '#c98d1f'], ['#ff7a5c', '#cf4136', '#9c2c2c']];
    for (var i = 0; i < n; i++) { var q = C[i % 4]; tree(c, (i + 0.5 + (A.rnd(i) - 0.5) * 0.5) * w / n, y + 4, 0.62 + A.rnd(i + 9) * 0.4, q[0], q[1], q[2]); }
  }
  function grass(c, w, y, k) { c.fillStyle = '#7fae4a'; c.fillRect(0, y - 4 * k, w, 15 * k); c.fillStyle = '#5f8f3a'; for (var x = 0; x < w; x += 22 * k) { c.beginPath(); c.arc(x + 11 * k, y + 10 * k, 12 * k, 0, 3.15); c.fill(); } c.fillStyle = '#a3cf62'; c.fillRect(0, y - 4 * k, w, 5 * k); for (x = 4; x < w; x += 31 * k) { P(c, 'M' + x + ' ' + (y - 3 * k) + ' q-2 -8 -6 -11 M' + (x + 5) + ' ' + (y - 3 * k) + ' q1 -9 5 -13', null, '#a3cf62', 3 * k); } }
  // The soil beside the shaft on a wide screen, 2 rows high at a time.
  function wall(c, x, y, w, h, n, seed) { var L = layer(n); c.fillStyle = L[2]; c.fillRect(x, y, w, h + 1); c.fillStyle = 'rgba(20,6,16,.34)'; c.fillRect(x, y, w, h + 1); for (var i = 0; i < w * h / 5200; i++) { var a = x + A.rnd(seed * 9 + i) * w, b = y + A.rnd(seed * 5 + i * 3) * h; O(c, a, b, 5 + A.rnd(i) * 12, 4 + A.rnd(i + 4) * 6, i % 2 ? 'rgba(255,255,255,.06)' : 'rgba(20,0,10,.16)', A.rnd(i + 2) * 3); if (i % 5 === 0) { c.save(); c.globalAlpha = 0.55; c.translate(a, b); decor(c, L[4], i, L); c.restore(); } } }

  // The picture on the title: a cut through the ground with bears asleep in their dens.
  function den(c, x, y, k, i, flip) {
    c.save(); c.translate(x, y); c.scale(k, k); O(c, 0, 4, 92, 60, 'rgba(20,6,10,.35)'); O(c, 0, 0, 90, 58, '#3a2118'); O(c, 0, 8, 84, 48, '#4d2c1f'); var F = FUR[i % 4]; if (flip) c.scale(-1, 1);
    O(c, 0, 46, 74, 10, '#c98d52'); for (var j = 0; j < 12; j++) P(c, 'M' + (-66 + j * 12) + ' 48 l' + (j % 2 ? 9 : -7) + ' -9', null, '#e5b26a', 4);
    P(c, 'M-62 44 Q-70 -16 -14 -22 Q50 -24 62 20 Q68 40 58 46Z', lin(c, -24, 46, F[0], F[1])); c.save(); c.translate(-6, 0); P(c, 'M-56 46 Q-62 -8 -20 -20 Q30 -28 34 46Z', CLOTH[i % 5][0]); for (j = 0; j < 9; j++) D(c, -40 + (j % 3) * 24 + (j > 2 && j < 6 ? 10 : 0), -2 + Math.floor(j / 3) * 17, 4.6, CLOTH[i % 5][1]); P(c, 'M-22 -20 Q30 -28 34 46', null, CLOTH[i % 5][1], 8); c.restore();
    c.translate(48, 20); c.rotate(0.12); c.scale(0.86, 0.86); head(c, i, 'zz'); cap(c, CLOTH[(i + 1) % 5][0]); c.restore();
  }
  function cover(c, w, h) {
    var y = h * 0.36, i, n = 5, k = Math.min(1.25, w / 430, h / 720), cx = w / 2; above(c, w, h, y);
    for (i = 0; i < n; i++) { var L = layer(i), a = y + (h - y) * i / n; c.fillStyle = L[1]; c.fillRect(0, a, w, h); if (i) { c.beginPath(); c.moveTo(0, a); for (var x = 0; x < w; x += 60) c.quadraticCurveTo(x + 30, a + (x / 60 % 2 ? 16 : -16), x + 60, a); c.lineTo(w, a + 40); c.lineTo(0, a + 40); c.fill(); } for (x = 0; x < w / 34; x++) { c.save(); c.translate(A.rnd(x + i * 40) * w, a + 14 + A.rnd(x * 3 + i) * (h - y) / n); O(c, 0, 0, 4 + A.rnd(x) * 7, 3 + A.rnd(x + 2) * 4, x % 2 ? 'rgba(255,255,255,.16)' : 'rgba(30,5,10,.17)'); if (x % 4 === 0) { c.scale(0.9, 0.9); decor(c, L[4], x, L); } c.restore(); } }
    grass(c, w, y, 1.2);
    // the mole's tunnel between the dens
    c.lineCap = c.lineJoin = 'round'; [['rgba(20,6,10,.3)', 50], ['#3a2118', 42]].forEach(function (s) { P(c, 'M' + (cx - 4 * k) + ' ' + y + ' V' + (y + 66 * k) + ' Q' + (cx - 4 * k) + ' ' + (y + 108 * k) + ' ' + (cx - 20 * k) + ' ' + (y + 150 * k) + ' T' + (cx + 8 * k) + ' ' + (y + 250 * k), null, s[0], s[1] * k); });
    den(c, cx - 118 * k, y + 92 * k, k, 0, true); den(c, cx + 118 * k, y + 128 * k, k, 1); den(c, cx - 112 * k, y + 226 * k, k * 0.95, 2, true); den(c, cx + 122 * k, y + 258 * k, k * 0.95, 3);
    if (w > 760) { den(c, cx - 350 * k, y + 170 * k, k, 3); den(c, cx + 355 * k, y + 190 * k, k, 2, true); } if (w > 1150) { den(c, cx - 540 * k, y + 80 * k, k * 0.9, 1); den(c, cx + 545 * k, y + 90 * k, k * 0.9, 0, true); }
    return { x: cx - 4 * k, y: y, k: k, zz: [[cx - 160 * k, y + 60 * k], [cx + 165 * k, y + 96 * k], [cx - 150 * k, y + 196 * k], [cx + 168 * k, y + 226 * k]] };
  }

  root.Draw = { LAYERS: LAYERS, layer: layer, soil: soil, digit: digit, sleeper: sleeper, angry: angry, zed: zed, mole: mole, gem: gem, fly: fly, heart: heart, claw: claw, quilt: quilt, lantern: lantern, above: above, grass: grass, wall: wall, cover: cover, den: den };
})(window);
