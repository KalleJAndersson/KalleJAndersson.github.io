/* Cat Tower: how everything looks. A cat is drawn once per mood, coat and face, and copied from then on. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, R = root.Rules, P = A.P, D = A.D, O = A.O, rnd = A.rnd, lin = A.lin, both = A.both, INK = '#2b2233';
  // light, middle, dark, tummy, stripes
  var COATS = [['#ffc27a', '#f59a45', '#d1732a', '#fff0d9', '#d9782c'], ['#b9c0d0', '#8f98ad', '#6b7389', '#eef1f7', '#69718a'], ['#fffaf0', '#f0e4d4', '#cdb9a4', '#ffffff', '#e0ccb4'], ['#5d5570', '#423b54', '#2d273c', '#8d84a3', '#352f45'], ['#e6c39a', '#cda172', '#a67a4e', '#fff3e0', '#8f6540'], ['#ffd0dc', '#f3a5ba', '#cf7690', '#fff2f5', '#e38ba4']];

  // face: 'zz', 'ok', 'joy', 'eek'
  function faceOf(c, face, kind, pale) {
    var e = 11.5;
    both(function (s) {
      var x = s * e;
      if (face === 'zz') P(c, 'M' + (x - 6) + ' -1 q6 6 12 0', null, pale ? '#fff' : INK, 3.2);
      else if (face === 'joy') P(c, 'M' + (x - 6) + ' 2 q6 -8 12 0', null, pale ? '#fff' : INK, 3.4);
      else { var r = face === 'eek' ? 8 : 6.6; D(c, x, 0, r, face === 'eek' ? '#fff' : '#ffe27a'); O(c, x, 0, face === 'eek' ? 2.6 : 3, face === 'eek' ? 2.6 : 5.2, INK); D(c, x - 2, -2, 1.7, '#fff'); if (kind === 'push' && face === 'ok') P(c, 'M' + (x - 9 * s - 1) + ' -5 L' + (x + 8 * s) + ' -10', null, INK, 3.6); }
      O(c, s * 20, 8, 5, 3, 'rgba(255,110,130,.42)'); P(c, 'M' + s * 21 + ' 6 l' + s * 13 + ' -2 M' + s * 21 + ' 10 l' + s * 13 + ' 2', null, pale ? 'rgba(255,255,255,.55)' : 'rgba(60,40,60,.45)', 1.7);
    });
    P(c, 'M-4 6 h8 l-4 4.6Z', '#f0798c'); if (face === 'eek') O(c, 0, 16, 5, 6, '#8c2f45'); else if (face === 'joy') P(c, 'M-7 12 Q0 23 7 12Z', '#8c2f45'); else P(c, 'M-7 12 q3.5 4.5 7 0 q3.5 4.5 7 0', null, pale ? '#fff' : INK, 2.5);
  }
  function head(c, C, face, kind, k) {
    c.save(); c.scale(k, k); both(function (s) { P(c, 'M' + s * 8 + ' -20 L' + s * 27 + ' -36 Q' + s * 33 + ' -18 ' + s * 28 + ' -4Z', C[1]); P(c, 'M' + s * 15 + ' -20 L' + s * 25 + ' -29 Q' + s * 28 + ' -18 ' + s * 25 + ' -10Z', '#f7a9b4'); });
    O(c, 0, 0, 32, 26, lin(c, -26, 26, C[0], C[1])); P(c, 'M-7 -24 v8 M0 -26 v10 M7 -24 v8', null, C[4], 4); O(c, 0, 11, 14, 10, C[3]); faceOf(c, face, kind, C === COATS[3]);
    if (kind === 'cuddle') { c.save(); c.translate(0, -31); c.scale(0.8, 0.8); P(c, 'M0 8 C-20 -6 -9 -20 0 -9 C9 -20 20 -6 0 8Z', '#ff5a7e', '#fff', 3); c.restore(); }
    if (kind === 'zoom') { both(function (s) { D(c, s * 11.5, -1, 11, '#33405a'); D(c, s * 11.5, -1, 8, face === 'eek' ? '#fff' : '#9fe6f7'); O(c, s * 11.5, 0, 3, 4, INK); }); P(c, 'M-32 -5 L-22 -2 M32 -5 L22 -2', null, '#33405a', 5); }
    c.restore();
  }
  // Drawn 50 pixels to the unit with its feet at 0, 0; look: the coat. A cat lies like a loaf, its head to one side.
  function paint(c, kind, look, face) {
    var m = R.MOODS[kind], w = m.w * 50, h = m.h * 50, C = COATS[look % 6], x = w / 2, b = h * 0.86, long = kind === 'stretchy', side = 1;
    if (long) { w = 150; x = 75; }
    // tail
    P(c, 'M' + (-x + 12) + ' -10 Q' + (-x - 16) + ' -8 ' + (-x - 12) + ' ' + (-h * 0.55) + ' Q' + (-x - 8) + ' ' + (-h * 0.8) + ' ' + (-x + 1) + ' ' + (-h * 0.62), null, C[2], 11); P(c, 'M' + (-x + 12) + ' -11 Q' + (-x - 14) + ' -9 ' + (-x - 11) + ' ' + (-h * 0.55), null, C[1], 7);
    // body
    P(c, 'M' + (-x + 4) + ' -2 Q' + (-x - 5) + ' ' + -b + ' ' + (-x * 0.35) + ' ' + -b + ' L' + x * 0.4 + ' ' + -b + ' Q' + (x + 5) + ' ' + -b + ' ' + (x - 2) + ' -2 Q0 4 ' + (-x + 4) + ' -2Z', lin(c, -b, 0, C[0], C[1], C[2])); O(c, x * 0.1, -5, x * 0.62, h * 0.2, C[3]);
    for (var i = 0; i < 4; i++) { var q = -x * 0.72 + i * x * 0.3; P(c, 'M' + q + ' ' + (-b * (i ? 0.98 : 0.8)) + ' q-4 ' + h * 0.2 + ' 1 ' + h * 0.34, null, C[4], 5.5); }
    O(c, -x * 0.3, -b * 0.82, x * 0.4, h * 0.1, 'rgba(255,255,255,.22)');
    if (kind === 'cuddle') { both(function (s) { P(c, 'M' + s * (x - 12) + ' -14 q' + s * 12 + ' 8 ' + s * 6 + ' 24', null, C[2], 13); P(c, 'M' + s * (x - 12) + ' -14 q' + s * 12 + ' 8 ' + s * 6 + ' 24', null, C[0], 9); }); }
    else if (long) { P(c, 'M' + (x - 26) + ' -10 H' + (x + 6), null, C[2], 15); P(c, 'M' + (x - 26) + ' -11 H' + (x + 6), null, C[0], 11); }
    else { O(c, x * 0.36, -5, 12, 7, C[0]); O(c, x * 0.7, -5, 12, 7, C[0]); P(c, 'M' + x * 0.33 + ' -5 v5 M' + x * 0.67 + ' -5 v5', null, C[2], 2); }
    c.save(); c.translate(kind === 'kitten' ? x * 0.2 : long ? x * 0.5 : x * 0.38, -h * (kind === 'big' ? 0.6 : 0.62)); if (face === 'zz') c.rotate(0.1); head(c, C, face, kind, kind === 'big' ? 1.12 : kind === 'kitten' ? 0.78 : 0.88); c.restore();
    if (kind === 'stretch') { c.save(); c.translate(-x * 0.42, -b - 1); P(c, 'M-15 0 H15 M-15 0 l6 -5 M-15 0 l6 5 M15 0 l-6 -5 M15 0 l-6 5', null, '#fff', 7); P(c, 'M-15 0 H15 M-15 0 l6 -5 M-15 0 l6 5 M15 0 l-6 -5 M15 0 l-6 5', null, '#4b8fe0', 3.6); c.restore(); }
    if (kind === 'push') { P(c, 'M' + (x - 14) + ' -16 L' + (x + 7) + ' -5', null, C[2], 14); P(c, 'M' + (x - 14) + ' -16 L' + (x + 7) + ' -5', null, C[0], 10); }
  }
  // One picture: 4 x 2.6 units with the feet a bit above the lower edge.
  function cat(kind, look, face, u) {
    return K.pic('cat' + kind + look + face + Math.round(u), u * 4, u * 2.6, function (c) {
      var a = document.createElement('canvas'), b = document.createElement('canvas'), q, i, e = u * 0.07;
      a.width = b.width = Math.ceil(u * 8); a.height = b.height = Math.ceil(u * 5.2); q = a.getContext('2d'); q.scale(2, 2); q.translate(u * 2, u * 2.3); q.scale(u / 50, u / 50); paint(q, kind, look, face);
      q = b.getContext('2d'); q.drawImage(a, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fffdf6'; q.fillRect(0, 0, a.width, a.height);
      c.setTransform(1, 0, 0, 1, 0, 0); for (i = 0; i < 14; i++) c.drawImage(b, Math.cos(i * 0.449) * e, Math.sin(i * 0.449) * e); c.drawImage(a, 0, 0);
    });
  }
  // x, y: where the feet are. flip: -1 looks to the left
  function put(c, kind, look, face, x, y, u, sx, sy, rot, flip) { var p = cat(kind, look, face, u); c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sx * (flip || 1), sy); c.drawImage(p, -u * 2, -u * 2.3, u * 4, u * 2.6); c.restore(); }

  // ---------- what hangs and stands ----------
  function balloon(size) {
    return A.unit('balloon', 150, 230, size, function (c) {
      P(c, 'M-34 14 L-17 74 M34 14 L17 74 M0 20 V74', null, '#8a5c3c', 3); P(c, 'M0 26 Q-66 -16 -56 -62 Q-46 -108 0 -108 Q46 -108 56 -62 Q66 -16 0 26Z', '#ff7a8e'); P(c, 'M0 26 Q-34 -16 -30 -62 Q-24 -108 0 -108 Q24 -108 30 -62 Q34 -16 0 26Z', '#fff3df'); P(c, 'M0 26 Q-13 -16 -11 -62 Q-8 -108 0 -108 Q8 -108 11 -62 Q13 -16 0 26Z', '#ff7a8e'); O(c, -30, -76, 9, 20, 'rgba(255,255,255,.4)', 0.4);
      P(c, 'M-22 72 H22 L17 98 Q0 104 -17 98Z', '#c98d52'); P(c, 'M-20 80 H20 M-18 88 H18 M-10 73 V100 M0 73 V101 M10 73 V100', null, '#9a6534', 2.2); A.R(c, -25, 68, 50, 8, 4, '#e6b06e');
    });
  }
  function claw(size) { return A.unit('claw', 100, 60, size, function (c) { P(c, 'M0 -28 V-6 M0 -8 Q-30 -8 -34 20 M0 -8 Q30 -8 34 20', null, '#6b4634', 9); P(c, 'M0 -28 V-6 M0 -8 Q-30 -8 -34 20 M0 -8 Q30 -8 34 20', null, '#ffcf4a', 5); D(c, 0, -8, 7, '#e8443c'); }); }
  // What the tower stands on: half = half its width in units. It gets narrower, and stranger.
  function stand(n, half, u) {
    return K.pic('stand' + n + '@' + Math.round(u), u * 5, u * 2.4, function (c) {
      var w = half * 50; c.scale(u / 50, u / 50); c.translate(125, 10); O(c, 0, 98, w + 26, 11, 'rgba(40,20,60,.25)'); var k = (n - 1) % 5;
      if (k === 0) { P(c, 'M' + (-w - 6) + ' 14 Q' + (-w - 22) + ' 0 ' + -w + ' 0 H' + w + ' Q' + (w + 22) + ' 0 ' + (w + 6) + ' 14 L' + (w + 12) + ' 92 Q0 106 ' + (-w - 12) + ' 92Z', lin(c, 0, 98, '#ff8fab', '#d9577f')); P(c, 'M' + (-w - 6) + ' 40 H' + (w + 6) + ' M' + (-w - 8) + ' 68 H' + (w + 8), null, 'rgba(255,255,255,.35)', 5); both(function (s) { D(c, s * (w + 8), 6, 8, '#ffcf4a'); }); A.R(c, -w - 2, -2, w * 2 + 4, 13, 6, '#ffd6e0'); }
      if (k === 1) { P(c, 'M' + (-w + 8) + ' 10 L' + (-w - 6) + ' 98 M' + (w - 8) + ' 10 L' + (w + 6) + ' 98 M' + (-w - 1) + ' 64 H' + (w + 1), null, '#a8683a', 11); A.R(c, -w - 4, -2, w * 2 + 8, 18, 8, '#e0a260'); P(c, 'M' + (-w + 8) + ' 5 H' + w * 0.5, null, 'rgba(255,255,255,.4)', 3); }
      if (k === 2) { [['#4b9fe0', -4, 70, 9], ['#ffcf4a', 6, 44, 0], ['#e8576b', -5, 20, -7], ['#7fcf8a', 0, -2, 0]].forEach(function (b) { A.R(c, -w + b[3] - 5, b[2], w * 2 + 10, 25, 5, b[0]); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(-w + b[3] + 3, b[2] + 8, w * 1.2, 4); }); }
      if (k === 3) { P(c, 'M-10 40 L-26 98 M10 40 L26 98 M0 40 V98', null, '#5d6b8a', 9); P(c, 'M0 12 V44', null, '#8a97b5', 16); A.R(c, -w, -2, w * 2, 17, 8, '#ffb347'); A.R(c, -w + 4, 0, w * 2 - 8, 6, 3, 'rgba(255,255,255,.4)'); }
      if (k === 4) { D(c, 0, 58, 40, '#6cc7e8'); P(c, 'M-34 36 Q0 62 36 40 M-40 60 Q0 88 40 62 M-10 20 Q-30 60 0 98', null, '#fff', 4); O(c, -14, 36, 11, 7, 'rgba(255,255,255,.5)', -0.5); A.R(c, -w, -2, w * 2, 14, 7, '#b98ae0'); P(c, 'M-12 12 L0 22 L12 12Z', '#9a6cc4'); }
    });
  }
  function milk(size, full) { return A.unit('milk' + full, 80, 60, size, function (c) { P(c, 'M-34 -8 H34 Q30 24 0 24 Q-30 24 -34 -8Z', full ? '#ff7a8e' : '#6b6480'); O(c, 0, -8, 34, 14, full ? '#ffb0bf' : '#857d9c'); O(c, 0, -8, 28, 10.5, full ? '#fff' : '#57506c'); if (full) P(c, 'M-24 6 Q-18 14 -8 17', null, 'rgba(255,255,255,.6)', 4); }); }
  function bird(size, f) { return A.unit('bird' + f, 70, 50, size, function (c) { O(c, 0, 4, 18, 13, '#fff'); D(c, 15, -5, 9, '#fff'); P(c, 'M22 -6 l12 3 l-11 4Z', '#ffb02e'); D(c, 17, -6, 2, INK); P(c, f ? 'M-8 2 Q-14 -24 6 -22 Q8 -8 6 2Z' : 'M-8 4 Q-16 24 4 24 Q8 12 6 4Z', '#cfe3f5'); P(c, 'M-15 2 L-30 -4 L-28 8Z', '#cfe3f5'); }); }

  // ---------- from the garden up to the stars ----------
  // t: 0 on the ground, 1 above the clouds, 2 among the stars
  var SKY = [['#5fb8f0', '#b5e3f7', '#ffeccb'], ['#7f86e0', '#c9a4e6', '#ffc9d2'], ['#2c2a78', '#5a469c', '#a56cc0'], ['#0d0f3a', '#1f1f5c', '#3d3685']];
  function mix(a, b, k) { function h(s, i) { return parseInt(s.substr(1 + i * 2, 2), 16); } return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(h(a, i) + (h(b, i) - h(a, i)) * k); }).join() + ')'; }
  function sky(c, w, h, up) { var t = Math.min(2.999, up / 11), i = Math.floor(t), g = c.createLinearGradient(0, 0, 0, h * 0.85); [0, 1, 2].forEach(function (k) { g.addColorStop(k / 2, mix(SKY[i][k], SKY[i + 1][k], t - i)); }); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  function cloud(size, i) { return A.unit('cloud' + i, 220, 100, size, function (c) { [[-60, 14, 32], [-26, -6, 40], [20, -14, 46], [62, 12, 34], [0, 20, 44]].forEach(function (b) { O(c, b[0], b[1] + 6, b[2], b[2] * 0.7, i ? '#e9cdf0' : '#e4eefb'); }); [[-60, 10, 30], [-26, -12, 38], [20, -20, 44], [62, 8, 31], [0, 10, 42]].forEach(function (b) { O(c, b[0], b[1], b[2], b[2] * 0.66, '#fff'); }); }); }
  // Houses and hills far behind, w wide; the bottom line is the ground.
  function town(w, h) {
    return K.pic('town', w, h, function (c) {
      var i, x, n = Math.ceil(w / 62) + 1; P(c, 'M0 ' + h * 0.42 + ' Q' + w * 0.25 + ' ' + h * 0.2 + ' ' + w * 0.5 + ' ' + h * 0.4 + ' T' + w + ' ' + h * 0.32 + ' V' + h + ' H0Z', '#b9a7dd');
      for (i = 0; i < n; i++) {
        x = i * 62 - 14 + rnd(i) * 12; var t = h * (0.3 + rnd(i + 5) * 0.28), b = 46 + rnd(i + 9) * 16, col = ['#f7c7a3', '#f2a5a0', '#ffe0ad', '#b7d8c4', '#c9b8ea'][i % 5]; c.fillStyle = col; c.fillRect(x, t, b, h - t); c.fillStyle = 'rgba(80,40,90,.12)'; c.fillRect(x + b * 0.72, t, b * 0.28, h - t);
        P(c, 'M' + (x - 6) + ' ' + (t + 3) + ' L' + (x + b / 2) + ' ' + (t - 30) + ' L' + (x + b + 6) + ' ' + (t + 3) + 'Z', ['#a8506a', '#7a5aa8', '#c9684f'][i % 3]); if (i % 2) { c.fillStyle = '#8f5a55'; c.fillRect(x + b * 0.7, t - 34, 9, 22); }
        for (var r = 0; r < 3; r++) for (var q = 0; q < 2; q++) { A.R(c, x + 8 + q * (b - 27), t + 16 + r * 32, 12, 17, 3, rnd(i * 7 + r * 2 + q) < 0.65 ? '#fff3b0' : '#8a86b8'); }
      }
    }, Math.min(2, root.devicePixelRatio || 1));
  }
  function garden(w, h) {
    return K.pic('garden', w, h, function (c) {
      var i, x; for (i = 0; i < w / 26 + 1; i++) { x = i * 26; P(c, 'M' + (x + 3) + ' ' + h * 0.62 + ' V' + 24 + ' L' + (x + 12) + ' 10 L' + (x + 21) + ' 24 V' + h * 0.62 + 'Z', i % 2 ? '#fff6e6' : '#ffeccf'); } c.fillStyle = '#e8cfae'; c.fillRect(0, 36, w, 8); c.fillRect(0, h * 0.42, w, 8);
      P(c, 'M0 ' + h * 0.52 + ' Q' + w * 0.3 + ' ' + h * 0.44 + ' ' + w * 0.6 + ' ' + h * 0.52 + ' T' + w + ' ' + h * 0.5 + ' V' + h + ' H0Z', lin(c, h * 0.45, h, '#a5dc82', '#5fb06a'));
      for (i = 0; i < w / 13; i++) { x = rnd(i) * w; var y = h * (0.6 + rnd(i + 90) * 0.36); P(c, 'M' + (x - 5) + ' ' + (y - 8) + ' L' + x + ' ' + y + ' L' + (x + 1) + ' ' + (y - 11) + ' M' + x + ' ' + y + ' L' + (x + 6) + ' ' + (y - 7), null, '#4b9a5a', 2.4); }
      for (i = 0; i < w / 34; i++) { x = rnd(i + 300) * w; y = h * (0.62 + rnd(i + 390) * 0.32); P(c, 'M' + x + ' ' + y + ' v14', null, '#4b9a5a', 3); for (var k = 0; k < 5; k++) D(c, x + Math.cos(k * 1.257) * 5.5, y + Math.sin(k * 1.257) * 5.5, 4.6, ['#ff7a8e', '#fff', '#b98ae0', '#ffd257'][i % 4]); D(c, x, y, 3.8, '#ffb02e'); }
    }, Math.min(2, root.devicePixelRatio || 1));
  }
  function planet(size) { return A.unit('planet', 160, 120, size, function (c) { c.save(); c.rotate(-0.3); P(c, 'M-70 0 A70 18 0 0 1 70 0', null, '#ffe3a8', 8); c.restore(); D(c, 0, 0, 40, '#ff9ec4'); c.save(); c.beginPath(); c.arc(0, 0, 40, 0, 7); c.clip(); O(c, 14, 16, 46, 40, 'rgba(150,60,140,.25)'); O(c, -4, -20, 40, 6, 'rgba(255,255,255,.4)'); O(c, 0, 8, 44, 5, 'rgba(200,80,150,.35)'); c.restore(); c.save(); c.rotate(-0.3); P(c, 'M-70 0 A70 18 0 0 0 70 0', null, '#ffe3a8', 8); c.restore(); }); }
  root.Draw = { COATS: COATS, cat: cat, put: put, balloon: balloon, claw: claw, stand: stand, milk: milk, bird: bird, sky: sky, cloud: cloud, town: town, garden: garden, planet: planet };
})(window);
