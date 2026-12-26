/* Shore Thing: how everything looks. Pictures are drawn once in code and copied from then on. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, R = A.R, rnd = A.rnd, lin = A.lin, both = A.both;
  // Morning, golden hour, dusk, night: sky from top to bottom, lagoon far and near, volcano, jungle from back to front, sand from top to bottom, veil over it all
  var DAY = [
    { sky: ['#f7759f', '#ffa9a0', '#ffe6bd'], sea: ['#1fb5a8', '#5fe0c8'], rock: ['#a8547e', '#7a3a68'], leaf: ['#2f9a78', '#1f7f60', '#14604a'], sand: ['#fff3e2', '#f8dcc8'], veil: null, sun: '#fff8d8', cloud: '#ffd9dc' },
    { sky: ['#ef6a4a', '#ffab5a', '#ffe9a8'], sea: ['#2a9f92', '#7fd8a8'], rock: ['#8f4350', '#64303f'], leaf: ['#4a9058', '#2f7448', '#1d5638'], sand: ['#ffe6bd', '#f5c795'], veil: 'rgba(255,130,50,.08)', sun: '#fff3b8', cloud: '#ffd2a0' },
    { sky: ['#3d2a7a', '#a34a98', '#ff9a90'], sea: ['#3a5a9a', '#6f8ad0'], rock: ['#5a3470', '#3f2456'], leaf: ['#3a6470', '#2a4c60', '#1c364c'], sand: ['#e8b9b4', '#c79298'], veil: 'rgba(90,50,150,.18)', sun: '#ffd9a0', cloud: '#d98ab4' },
    { sky: ['#0a1238', '#17306a', '#2f6a94'], sea: ['#164a72', '#2a7a98'], rock: ['#26284f', '#181a38'], leaf: ['#1d4a56', '#153846', '#0d2634'], sand: ['#8fa3bf', '#6c82a6'], veil: 'rgba(10,26,80,.32)', sun: '#f4f6ff', cloud: '#3f5a8f' }
  ];

  // soft light in one colour, 'r,g,b'
  function glow(size, rgb, a) { return K.pic('glow' + rgb + a + Math.round(size), size, size, function (c) { var h = size / 2, g = c.createRadialGradient(h, h, 0, h, h, h); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }); }
  function palm(c, x, y, k, lean) {
    c.save(); c.translate(x, y); c.scale(k, k);
    P(c, 'M-6 0 Q' + (lean * 0.2 - 4) + ' -60 ' + (lean - 3) + ' -118 L' + (lean + 5) + ' -118 Q' + (lean * 0.3 + 10) + ' -60 9 0Z', lin(c, -118, 0, '#c08a54', '#8f5f36'));
    for (var i = 1; i < 9; i++) P(c, 'M' + (lean * Math.pow(i / 9, 1.7) - 5) + ' ' + (-13 * i) + ' q6 4 11 0', null, 'rgba(80,45,20,.4)', 2);
    c.translate(lean, -118);
    [[-74, 26, '#2f8f5f'], [74, 26, '#2f8f5f'], [-60, -26, '#3ba86c'], [60, -26, '#3ba86c'], [-24, -52, '#4cc07c'], [28, -52, '#4cc07c'], [-46, 52, '#287a52'], [46, 52, '#287a52']].forEach(function (l) {
      P(c, 'M0 0 Q' + l[0] * 0.5 + ' ' + (l[1] - 30) + ' ' + l[0] + ' ' + l[1] + ' Q' + l[0] * 0.45 + ' ' + (l[1] * 0.5 - 4) + ' 0 6Z', l[2]); P(c, 'M0 0 Q' + l[0] * 0.5 + ' ' + (l[1] - 24) + ' ' + l[0] * 0.92 + ' ' + l[1] * 0.95, null, 'rgba(255,255,255,.28)', 2);
    });
    D(c, -7, 6, 7, '#7a4a28'); D(c, 7, 8, 7, '#8f5a32'); D(c, 0, 12, 7, '#6b3f22'); c.restore();
  }
  function cloud(c, x, y, k, color) { [[0, 0, 26], [24, 6, 20], [-26, 7, 19], [46, 13, 13], [-47, 13, 12]].forEach(function (b) { D(c, x + b[0] * k, y + b[1] * k, b[2] * k, color); }); R(c, x - 58 * k, y + 10 * k, 116 * k, 17 * k, 8 * k, color); }
  function starfish(c, x, y, r, color, dark) { var d = ''; for (var i = 0; i < 10; i++) { var a = i * 0.6283 - 1.57, q = i % 2 ? r * 0.46 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); } P(c, d + 'Z', color, color, r * 0.42); for (i = 0; i < 5; i++) { a = i * 1.2566 - 1.57; D(c, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.09, dark); } D(c, x, y, r * 0.12, dark); }
  function shell(c, x, y, r, color, rot) { c.save(); c.translate(x, y); c.rotate(rot); P(c, 'M0 ' + r * 0.7 + ' L' + -r + ' ' + -r * 0.2 + ' Q' + -r * 0.8 + ' ' + -r + ' 0 ' + -r + ' Q' + r * 0.8 + ' ' + -r + ' ' + r + ' ' + -r * 0.2 + 'Z', color, 'rgba(120,60,50,.25)', 1.5); for (var i = -2; i <= 2; i++) P(c, 'M0 ' + r * 0.6 + ' L' + i * r * 0.4 + ' ' + -r * 0.86, null, 'rgba(150,70,70,.3)', 1.6); c.restore(); }

  // A volcano with its foot in the middle at x, y; it glows at dusk and at night.
  function volcano(c, x, y, k, T, no) {
    c.save(); c.translate(x, y); c.scale(k, k);
    if (no > 1) c.drawImage(glow(180, '255,120,50', 0.75), -90, -205, 180, 180);
    P(c, 'M-190 6 Q-80 -30 -30 -118 Q0 -108 30 -118 Q78 -34 190 6Z', lin(c, -118, 6, T.rock[0], T.rock[1])); P(c, 'M30 -118 Q78 -34 190 6 H60 Q30 -40 8 -112Z', 'rgba(30,0,40,.16)');
    P(c, 'M-30 -118 Q0 -108 30 -118 Q0 -127 -30 -118Z', '#4a1f38'); P(c, 'M-22 -116 Q-26 -92 -34 -78 Q-22 -84 -16 -98 Q-12 -76 -20 -46 Q-2 -66 -1 -96 Q8 -84 9 -70 Q18 -88 18 -114 Q0 -108 -22 -116Z', no > 1 ? '#ff7a3a' : '#ff9a4e'); P(c, 'M-12 -112 Q-10 -90 -14 -70 Q-4 -86 -4 -111Z', '#ffd76a'); c.restore();
  }
  function fern(c, x, y, k, color, lean) { for (var i = -3; i <= 3; i++) { var X = x + (i * 15 + lean) * k, Y = y - (44 - Math.abs(i) * 9) * k; P(c, 'M' + (x - 3 * k) + ' ' + y + ' Q' + (x + i * 5 * k) + ' ' + (Y - 6 * k) + ' ' + X + ' ' + Y + ' Q' + (x + i * 12 * k) + ' ' + (Y + 22 * k) + ' ' + (x + 3 * k) + ' ' + y + 'Z', color); } }
  function hibiscus(c, x, y, r, color) { for (var i = 0; i < 5; i++) { var a = i * 1.2566 - 1.3; O(c, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.55, r * 0.42, color, a); } D(c, x, y, r * 0.24, '#ffe07a'); P(c, 'M' + x + ' ' + y + ' l' + r * 0.5 + ' ' + -r * 0.6, null, '#ffe07a', 2.4); }
  function chest(c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); O(c, 0, 34, 56, 9, 'rgba(110,60,50,.22)'); P(c, 'M-44 -8 Q-44 -44 0 -44 Q44 -44 44 -8Z', '#8f4f2a'); O(c, 0, -8, 40, 10, '#ffd34a'); [-24, -8, 10, 26].forEach(function (q, i) { D(c, q, -12 - i % 2 * 5, 7, '#ffe58a'); }); R(c, -46, -6, 92, 40, 5, '#a8622f'); R(c, -46, -6, 92, 8, 3, '#e8b84e'); R(c, -34, -6, 8, 40, 0, '#e8b84e'); R(c, 26, -6, 8, 40, 0, '#e8b84e'); R(c, -9, 2, 18, 16, 4, '#ffd76a'); c.restore(); }
  function raft(c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); O(c, 0, 12, 74, 10, 'rgba(255,255,255,.4)'); for (var i = 0; i < 4; i++) R(c, -60 + i * 3, -6 + i * 5, 120 - i * 2, 7, 3.5, i % 2 ? '#b9783f' : '#cf9150'); P(c, 'M-4 -4 V-92', null, '#8f5f36', 5); P(c, 'M2 -90 Q52 -62 46 -18 L2 -14Z', '#fff3e0'); P(c, 'M20 -76 Q42 -56 42 -38 L4 -34 V-56Z', '#ff6f7f'); c.restore(); }

  // The whole island in its lagoon. hz: where the sky ends.
  function scene(w, h, hz, no) {
    return K.pic('scene' + no, w, h, function (c) {
      var T = DAY[no], i, x, y, k, cx = w / 2, half = Math.min(w / 2, 330), low = hz + 34, wide = w > 900, side = wide ? Math.min(cx - 60, 460) : cx + 40;
      c.fillStyle = lin(c, 0, hz, T.sky[0], T.sky[1], T.sky[2]); c.fillRect(0, 0, w, hz + 2);
      if (no === 3) for (i = 0; i < 90; i++) { c.globalAlpha = 0.4 + rnd(i) * 0.6; D(c, rnd(i + 7) * w, rnd(i + 91) * hz * 0.8, 0.6 + rnd(i + 3) * 1.3, '#fff'); } c.globalAlpha = 1;
      var sx = cx + half * 0.44, sy = hz * [0.62, 0.6, 0.8, 0.34][no]; c.drawImage(glow(260, no === 3 ? '200,215,255' : '255,240,190', no === 3 ? 0.5 : 0.8), sx - 130, sy - 130, 260, 260); D(c, sx, sy, no === 3 ? 21 : 27, T.sun); if (no === 3) { D(c, sx - 7, sy - 5, 4.5, '#d5dcf2'); D(c, sx + 6, sy + 6, 3, '#d5dcf2'); }
      for (i = 0; i < Math.ceil(w / 230) + 1; i++) { c.globalAlpha = 0.75; cloud(c, i * 230 + rnd(i + 2) * 90 - 20, hz * (0.3 + rnd(i + 5) * 0.4), 0.4 + rnd(i) * 0.35, T.cloud); } c.globalAlpha = 1;
      // the lagoon all around, paler near the island
      c.fillStyle = lin(c, hz - 26, h, T.sea[0], T.sea[1], T.sea[0]); c.fillRect(0, hz - 26, w, h); for (i = 0; i < w * h / 9000; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.12 + rnd(i) * 0.3) + ')'; y = hz - 22 + Math.pow(rnd(i + 80), 1.6) * (h - hz); c.fillRect(rnd(i + 40) * w, y, 8 + rnd(i) * 26, 2); }
      volcano(c, cx - half * (wide ? 0.6 : 0.52), hz + 6, Math.min(1.5, hz * 0.0068) * (wide ? 1.2 : 0.95), T, no);
      // the island: pale shallows, foam, sand
      function shape(o) { return 'M' + (cx - side * 0.8 - o) + ' ' + (low + 8 - o * 0.4) + ' Q' + cx + ' ' + (low - 26 - o) + ' ' + (cx + side * 0.8 + o) + ' ' + (low + 8 - o * 0.4) + ' C' + (cx + side * 1.06 + o) + ' ' + (low + 40) + ' ' + (cx + side * 0.98 + o) + ' ' + (low + (h - low) * 0.4) + ' ' + (cx + side + o) + ' ' + h + ' H' + (cx - side - o) + ' C' + (cx - side * 1.02 - o) + ' ' + (low + (h - low) * 0.5) + ' ' + (cx - side * 1.08 - o) + ' ' + (low + 50) + ' ' + (cx - side * 0.8 - o) + ' ' + (low + 8 - o * 0.4) + 'Z'; }
      if (wide) { P(c, shape(62), 'rgba(255,255,255,.14)'); P(c, shape(34), 'rgba(255,255,255,.2)'); P(c, shape(8), '#fff'); }
      var g = c.createLinearGradient(0, low, 0, h); g.addColorStop(0, T.sand[0]); g.addColorStop(1, T.sand[1]); P(c, shape(0), g);
      c.save(); c.clip(new Path2D(shape(0)));
      for (i = 0; i < w * h / 900; i++) { x = rnd(i + 11) * w; y = low + 16 + rnd(i + 300) * (h - low); c.fillStyle = i % 3 ? 'rgba(170,90,80,.15)' : 'rgba(255,255,255,.5)'; c.fillRect(x, y, 1.6, 1.6); }
      for (i = 0; i < h / 46; i++) { y = low + 60 + i * 46; x = rnd(i + 5) * w; P(c, 'M' + (x - 60) + ' ' + y + ' q30 -9 60 0 t60 0', null, 'rgba(190,100,90,.12)', 4); } c.restore();
      // the jungle, three rows deep
      [[-24, 30, 0.92], [-6, 24, 0.98], [12, 17, 0.88]].forEach(function (row, n) {
        var span = side * row[2], step = row[1] * 1.05; for (i = 0; i <= span * 2 / step; i++) { x = cx - span + i * step; k = 1 - Math.pow(Math.abs(x - cx) / span, 4); D(c, x, low + row[0] + rnd(i + n * 31) * 9 + (1 - k) * 16 - 6, row[1] * (0.6 + 0.4 * k) * (0.85 + rnd(i + n * 17) * 0.3), T.leaf[n]); }
        for (i = 0; i <= span * 2 / 74; i++) { x = cx - span + 26 + i * 74 + rnd(i + n) * 24; if (x > cx + span) break; fern(c, x, low + row[0] + 14, 0.8 + rnd(i + n * 5) * 0.3, T.leaf[Math.max(0, n - (i + n) % 2)], (rnd(i + 3) - 0.5) * 20); }
      });
      P(c, 'M' + (cx - side * 0.88) + ' ' + (low + 24) + ' Q' + cx + ' ' + (low + 16) + ' ' + (cx + side * 0.88) + ' ' + (low + 24), null, 'rgba(120,50,70,.13)', 9);
      for (i = 0; i < side / 34; i++) { x = cx - side * 0.8 + i * 68 + rnd(i + 8) * 30; if (x < cx + side * 0.84) hibiscus(c, x, low + 10 + rnd(i + 2) * 8, 9, ['#ff5f8a', '#fff', '#ffb52e'][i % 3]); }
      palm(c, cx + half * 0.93, low + 44, Math.min(1.12, half / 190), -26); if (wide) { palm(c, cx - side * 0.78, low + 64, 1.3, 38); palm(c, cx + side * 0.84, low + 84, 1.4, -44); }
      // things washed ashore, clear of the letters
      if (wide) { chest(c, cx - 350, low + (h - low) * 0.42, 1.15); starfish(c, cx + 345, low + (h - low) * 0.5, 24, '#ff7f6a', '#d9503f'); shell(c, cx - 330, low + (h - low) * 0.7, 20, '#ffd0dc', -0.4); shell(c, cx + 380, low + (h - low) * 0.68, 22, '#ffe7c9', 0.5); if (cx - side > 110) { raft(c, cx - side - 100, low + (h - low) * 0.5, 0.85); [[0, 0, 26], [30, 8, 18], [-26, 10, 15]].forEach(function (o) { O(c, cx + side + 100 + o[0], low + (h - low) * 0.36 + o[1], o[2], o[2] * 0.72, T.rock[1]); O(c, cx + side + 96 + o[0], low + (h - low) * 0.36 + o[1] - 5, o[2] * 0.7, o[2] * 0.4, T.rock[0]); }); } }
      if (T.veil) { c.fillStyle = T.veil; c.fillRect(0, hz, w, h); }
    }, Math.min(2, Math.sqrt(2.6e6 / (w * h))));
  }

  // ---------- letters ----------
  var WOOD = [['#ffeecb', '#efcb8f', '#a8743c'], ['#ffe0c0', '#ecb585', '#a0623a'], ['#f4f0c4', '#d2d18a', '#858a42'], ['#ffe2d8', '#ebbbaa', '#a56c58']];
  // look: 'dry', 3+ (safe for now), 2, 1 (gone with the next wave)
  function tile(ch, look, pearl, hue, s) {
    return K.pic('t' + ch + look + (pearl ? 'p' : '') + (look === 'dry' ? hue : '') + '@' + Math.round(s), s * 1.2, s * 1.24, function (c) {
      var wet = look !== 'dry', k = s / 100, C = pearl && !wet ? ['#ffffff', '#e6dcff', '#9a86cf'] : wet ? { 1: ['#7fd4ff', '#1f78d6', '#123f8c'], 2: ['#a5ecf7', '#33a9dc', '#1a6aa6'] }[look] || ['#c9f7f4', '#5fd0d6', '#2b8fa5'] : WOOD[hue];
      c.scale(k, k); c.translate(60, 60);
      var body = 'M-28 -44 Q2 -49 30 -43 Q46 -39 45 -20 Q49 4 44 26 Q40 44 22 44 Q-6 48 -30 43 Q-46 40 -45 22 Q-49 -4 -44 -26 Q-42 -41 -28 -44Z';
      c.save(); c.translate(0, 9); P(c, body, 'rgba(110,65,20,.28)'); c.restore(); c.save(); c.translate(0, 5); P(c, body, C[2]); c.restore();
      P(c, body, lin(c, -46, 46, C[0], C[1])); P(c, 'M-32 -30 Q-20 -40 14 -38', null, 'rgba(255,255,255,.85)', 5);
      if (!wet && !pearl) { c.save(); c.clip(new Path2D(body)); P(c, 'M-48 -18 Q-10 -26 48 -16 M-48 8 Q0 0 48 10 M-48 30 Q-8 24 48 32', null, 'rgba(130,75,30,.2)', 2.6); c.restore(); D(c, -36, -34, 3, 'rgba(110,60,25,.45)'); D(c, -36, 34, 3, 'rgba(110,60,25,.45)'); }
      if (pearl) { P(c, 'M-36 24 Q-10 40 34 20', null, 'rgba(255,170,220,.5)', 6); P(c, 'M-38 12 Q-10 28 38 8', null, 'rgba(140,230,240,.5)', 6); }
      if (wet) { D(c, -31, 10, 4, 'rgba(255,255,255,.55)'); D(c, 34, -24, 5, 'rgba(255,255,255,.5)'); D(c, -27, 24, 2.6, 'rgba(255,255,255,.6)'); }
      var big = ch === 'q' ? 'Qu' : ch.toUpperCase(), size = ch === 'q' ? 46 : 60; c.font = '900 ' + size + 'px ' + A.FONT; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; var dark = wet && look < 3; if (dark) { c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = C[2]; c.strokeText(big, 0, 17); } c.fillStyle = dark ? '#fff' : wet || pearl ? '#23405c' : '#4a2413'; c.fillText(big, 0, 17);
      if (wet) for (var i = 0, n = Math.min(4, look); i < n; i++) drop(c, (i - (n - 1) / 2) * 17, 34, look === 1 ? 7.5 : 6, '#fff', C[2]);
      else { c.font = '800 17px ' + A.FONT; c.fillStyle = pearl ? 'rgba(35,64,92,.6)' : 'rgba(74,36,19,.7)'; c.fillText(root.Rules.WORTH[ch], 33, 36); }
      if (pearl) { D(c, 36, -36, 15, C[2]); D(c, 36, -37, 13, '#fff'); D(c, 38, -34, 9, '#efe3ff'); c.font = '900 14px ' + A.FONT; c.fillStyle = '#6a4fb0'; c.fillText('×2', 36, -32); }
    });
  }
  function drop(c, x, y, r, fill, rim) { P(c, 'M' + x + ' ' + (y - r * 1.5) + ' Q' + (x + r * 1.3) + ' ' + (y - r * 0.1) + ' ' + (x + r * 0.8) + ' ' + (y + r * 0.6) + ' Q' + x + ' ' + (y + r * 1.3) + ' ' + (x - r * 0.8) + ' ' + (y + r * 0.6) + ' Q' + (x - r * 1.3) + ' ' + (y - r * 0.1) + ' ' + x + ' ' + (y - r * 1.5) + 'Z', fill, rim, 2.4); }
  function hole(s) { return A.unit('hole', 120, 120, s, function (c) { P(c, 'M-28 -40 Q2 -45 30 -39 Q44 -35 43 -18 Q46 4 42 24 Q38 41 22 41 Q-6 44 -30 40 Q-44 37 -43 20 Q-46 -4 -42 -24 Q-40 -38 -28 -40Z', lin(c, -44, 44, 'rgba(130,60,50,.34)', 'rgba(160,85,70,.14)'), 'rgba(255,255,255,.35)', 3); }); }

  // ---------- the bamboo fort: n of its five towers stand ----------
  function fort(n, size) {
    return A.unit('fort' + n, 320, 210, size, function (c) {
      var B = ['#f6dc8a', '#d9ad4a', '#9c6f28'], order = [2, 1, 3, 0, 4], up = order.slice(0, n); c.translate(0, 84);
      O(c, 0, 6, 156, 15, 'rgba(120,50,60,.2)');
      function pole(x, y0, y1, w) { var g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, B[0]); g.addColorStop(0.5, B[1]); g.addColorStop(1, B[2]); R(c, x - w / 2, y0, w, y1 - y0, 2, g); for (var y = y0 + 12; y < y1 - 3; y += 17) { c.fillStyle = 'rgba(90,55,15,.55)'; c.fillRect(x - w / 2 - 0.6, y, w + 1.2, 1.8); } }
      function thatch(x, y, w, h) {      // a grass roof, its edge on y
        P(c, 'M' + (x - w * 0.5) + ' ' + y + ' Q' + (x - w * 0.16) + ' ' + (y - h * 0.5) + ' ' + x + ' ' + (y - h) + ' Q' + (x + w * 0.16) + ' ' + (y - h * 0.5) + ' ' + (x + w * 0.5) + ' ' + y + 'Z', lin(c, y - h, y, '#5fae5a', '#2f8a56')); P(c, 'M' + (x + w * 0.06) + ' ' + (y - h * 0.8) + ' Q' + (x + w * 0.2) + ' ' + (y - h * 0.4) + ' ' + (x + w * 0.5) + ' ' + y + ' H' + (x + w * 0.1) + 'Z', 'rgba(10,60,50,.22)');
        for (var i = 0; i < 9; i++) { var q = x - w * 0.47 + i * w * 0.1175; P(c, 'M' + (q - w * 0.07) + ' ' + (y - 3) + ' h' + w * 0.14 + ' l' + -w * 0.07 + ' 11Z', i % 2 ? '#2f8a56' : '#4aa35c'); } P(c, 'M' + (x - w * 0.12) + ' ' + (y - h * 0.45) + ' L' + (x - w * 0.27) + ' ' + (y - h * 0.14) + ' M' + x + ' ' + (y - h * 0.62) + ' L' + (x - w * 0.02) + ' ' + (y - h * 0.16), null, 'rgba(255,255,255,.3)', 2.4);
      }
      function tower(x, w, h, i, flag) {
        var k, l = x - w * 0.42, r = x + w * 0.42, half = h * 0.42;
        if (up.indexOf(i) < 0) { pole(l, -17, 4, 7); pole(r, -10, 4, 7); c.save(); c.translate(x, 1); c.rotate(-0.16); pole(0, -13, -6, w * 1.1); c.restore(); R(c, x - w * 0.5, -5, w, 7, 3, B[2]); P(c, 'M' + (x - 6) + ' -9 l24 -8', null, B[1], 5); return; }
        pole(l, -h, 4, 8); pole(r, -h, 4, 8); P(c, 'M' + l + ' ' + (-half + 4) + ' L' + r + ' 0 M' + r + ' ' + (-half + 4) + ' L' + l + ' 0', null, B[2], 3.6);
        for (k = 0; k < 5; k++) pole(l + (r - l) * k / 4, -h + 6, -half, (r - l) / 4 + 0.5); R(c, x - w * 0.62, -half - 3, w * 1.24, 8, 3, '#a8622f'); R(c, x - w * 0.3, -h * 0.84, w * 0.6, h * 0.24, 5, '#5a2f22'); P(c, 'M' + (x - w * 0.3) + ' ' + -h * 0.84 + ' h' + w * 0.6 + ' q-' + w * 0.3 + ' 9 -' + w * 0.6 + ' 0Z', flag);
        P(c, 'M' + x + ' ' + (-h - w * 0.6) + ' v-22', null, B[2], 3); P(c, 'M' + x + ' ' + (-h - w * 0.6 - 22) + ' l20 6 l-20 7Z', flag); thatch(x, -h + 5, w * 1.7, w * 0.78);
      }
      // a rope bridge along the ground floor
      for (var i = -12; i <= 12; i++) pole(i * 10, -24 + Math.abs(i % 2) * 2, 3, 7); R(c, -126, -17, 252, 5, 2, '#a8622f');
      tower(-122, 38, 62, 0, '#ffc93a'); tower(122, 38, 62, 4, '#7a5ae0'); tower(-66, 44, 90, 1, '#25b8c8'); tower(66, 44, 90, 3, '#ff8a3a'); tower(0, 58, 122, 2, '#ff4f7f');
      P(c, 'M-15 4 V-22 Q-15 -38 0 -38 Q15 -38 15 -22 V4Z', '#5a2f22'); [-94, 94].forEach(function (x, k) { hibiscus(c, x, -10, 11, k ? '#ff5f8a' : '#fff'); });
    });
  }
  // mood: 0 calm, 1 happy, 2 worried; step: legs
  function crab(size, mood, step) {
    return A.unit('crab' + mood + step, 130, 100, size, function (c) {
      var C = ['#ff8a66', '#ef5a44', '#b9372c']; c.translate(0, 14); O(c, 0, 30, 46, 7, 'rgba(120,60,20,.25)');
      both(function (s) { for (var i = 0; i < 3; i++) P(c, 'M' + s * 24 + ' ' + (10 + i * 5) + ' q' + s * (17 - i * 3) + ' ' + (-6 + (step + i) % 2 * 5) + ' ' + s * (22 - i * 5) + ' ' + (18 - i), null, C[2], 5); var up = mood === 1 ? -44 : mood === 2 ? -8 : -24; P(c, 'M' + s * 28 + ' 2 Q' + s * 48 + ' 4 ' + s * 47 + ' ' + (up + 10), null, C[1], 8); c.save(); c.translate(s * 47, up); c.scale(s, 1); P(c, 'M-9 8 Q-17 -14 2 -19 Q-3 -8 3 -4 Q8 -10 9 -17 Q20 -5 9 9 Q0 15 -9 8Z', C[0], C[2], 2); c.restore(); P(c, 'M' + s * 11 + ' -14 V-28', null, C[1], 5); });
      P(c, 'M-34 6 Q-34 -18 0 -19 Q34 -18 34 6 Q28 27 0 28 Q-28 27 -34 6Z', lin(c, -19, 28, C[0], C[1], C[2])); O(c, -12, -9, 11, 4, 'rgba(255,255,255,.35)', -0.3); both(function (s) { D(c, s * 11, -31, 9, '#fff'); D(c, s * 11 + (mood === 2 ? 0 : 1.5), -30, 4.4, '#2b2233'); D(c, s * 11 - 1, -32, 1.6, '#fff'); O(c, s * 21, 8, 5, 3.4, 'rgba(255,190,170,.7)'); });
      if (mood === 1) P(c, 'M-10 4 Q0 20 10 4Z', '#7a1f28'); else if (mood === 2) O(c, 0, 10, 5, 6, '#7a1f28'); else P(c, 'M-9 6 Q0 14 9 6', null, '#7a1f28', 3);
    });
  }
  function parrot(size, f, hue) {
    return A.unit('parrot' + f + hue, 100, 80, size, function (c) {
      var C = [['#ff4a4a', '#c92a3e', '#ffd23f', '#2f8fe0'], ['#35c46a', '#1f9150', '#ffe05a', '#ff5a5a'], ['#2f9ae8', '#1f6fc0', '#ffd23f', '#ffb02e']][hue], y = f ? 26 : -30;
      P(c, 'M-14 4 L-46 12 L-38 4 L-47 0 L-14 -4Z', C[3]); P(c, 'M4 -4 Q-6 ' + y * 0.7 + ' -26 ' + y + ' Q-22 ' + y * 0.4 + ' -14 2Z', C[1]); O(c, 0, 0, 20, 10, C[0], -0.12); D(c, 18, -7, 10, C[0]); O(c, 21, -6, 6, 5, '#fff6e8'); D(c, 21, -8, 2.3, '#2b2233'); P(c, 'M26 -11 Q38 -8 30 3 Q28 -3 24 -3Z', '#3a2b3a');
      P(c, 'M6 -2 Q8 ' + y * 0.8 + ' -10 ' + y * 1.1 + ' Q-14 ' + y * 0.4 + ' -10 3Z', C[2]); P(c, 'M6 -2 Q6 ' + y * 0.5 + ' -6 ' + y * 0.66 + ' Q-10 ' + y * 0.2 + ' -8 3Z', C[0]);
    });
  }
  function fish(size, color) { return A.unit('fish' + color, 80, 40, size, function (c) { P(c, 'M-34 -10 L-16 0 L-34 11 Q-29 0 -34 -10Z', color); O(c, 4, 0, 24, 9, color); }); }

  root.Draw = { glow: glow, scene: scene, tile: tile, hole: hole, fort: fort, crab: crab, parrot: parrot, fish: fish };
})(window);
