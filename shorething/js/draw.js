/* Shore Thing: how everything looks. Pictures are drawn once in code and copied from then on. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, R = A.R, rnd = A.rnd, lin = A.lin, both = A.both;
  // Noon, golden hour, dusk, night: sky from top to bottom, far sea, hills, dune, sand from top to bottom, veil over it all
  var DAY = [
    { sky: ['#3fa9e8', '#8fd6f5', '#e4f7f4'], sea: '#2f9fc0', hill: ['#8fc7a6', '#6fb38a'], dune: '#f7e2ae', sand: ['#fbe9bd', '#f2d495'], veil: null, sun: '#fffbe0', cloud: '#fff' },
    { sky: ['#f08a5a', '#ffc27a', '#fff0c4'], sea: '#d98a6a', hill: ['#c79a7a', '#a9785f'], dune: '#f9d598', sand: ['#fbdca0', '#eebb7a'], veil: 'rgba(255,140,60,.10)', sun: '#fff3b8', cloud: '#ffe3c4' },
    { sky: ['#4a3f8f', '#b0609f', '#ffb08a'], sea: '#7a5a9f', hill: ['#6f5590', '#54407a'], dune: '#d9a896', sand: ['#dfb09a', '#c08f8c'], veil: 'rgba(110,60,150,.20)', sun: '#ffd9a0', cloud: '#e7a3b8' },
    { sky: ['#0d1a44', '#1f3a78', '#4a6fae'], sea: '#27508a', hill: ['#24407a', '#1b3064'], dune: '#7f93bd', sand: ['#8fa1c8', '#6f82b0'], veil: 'rgba(16,30,90,.34)', sun: '#f4f6ff', cloud: '#51699f' }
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
  function lighthouse(c, x, y, k, lit) {
    c.save(); c.translate(x, y); c.scale(k, k);
    if (lit) { P(c, 'M0 -104 L-330 -150 L-330 -66Z', 'rgba(255,240,170,.20)'); P(c, 'M0 -104 L240 -138 L240 -76Z', 'rgba(255,240,170,.16)'); }
    P(c, 'M-13 -92 H13 L20 0 H-20Z', '#fff8ee'); P(c, 'M-15 -70 H15 L16.7 -48 H-16.7Z M-18 -26 H18 L20 0 H-20Z', '#ee5a4e'); P(c, 'M4 -92 H13 L20 0 H8Z', 'rgba(60,30,60,.12)');
    R(c, -17, -96, 34, 6, 2, '#5a4a62'); R(c, -10, -116, 20, 20, 3, lit ? '#fff2a0' : '#bfeaf2'); P(c, 'M-14 -115 L0 -130 L14 -115Z', '#ee5a4e'); R(c, -4, -40, 8, 11, 4, '#5a4a62'); c.restore();
  }
  function cloud(c, x, y, k, color) { [[0, 0, 26], [24, 6, 20], [-26, 7, 19], [46, 13, 13], [-47, 13, 12]].forEach(function (b) { D(c, x + b[0] * k, y + b[1] * k, b[2] * k, color); }); R(c, x - 58 * k, y + 10 * k, 116 * k, 17 * k, 8 * k, color); }
  function starfish(c, x, y, r, color, dark) { var d = ''; for (var i = 0; i < 10; i++) { var a = i * 0.6283 - 1.57, q = i % 2 ? r * 0.46 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); } P(c, d + 'Z', color, color, r * 0.42); for (i = 0; i < 5; i++) { a = i * 1.2566 - 1.57; D(c, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.09, dark); } D(c, x, y, r * 0.12, dark); }
  function shell(c, x, y, r, color, rot) { c.save(); c.translate(x, y); c.rotate(rot); P(c, 'M0 ' + r * 0.7 + ' L' + -r + ' ' + -r * 0.2 + ' Q' + -r * 0.8 + ' ' + -r + ' 0 ' + -r + ' Q' + r * 0.8 + ' ' + -r + ' ' + r + ' ' + -r * 0.2 + 'Z', color, 'rgba(120,60,50,.25)', 1.5); for (var i = -2; i <= 2; i++) P(c, 'M0 ' + r * 0.6 + ' L' + i * r * 0.4 + ' ' + -r * 0.86, null, 'rgba(150,70,70,.3)', 1.6); c.restore(); }

  // The whole beach. hz: where the sky ends; dune: where the sand starts.
  function scene(w, h, hz, no) {
    return K.pic('scene' + no, w, h, function (c) {
      var T = DAY[no], i, x, cx = w / 2, half = Math.min(w / 2, 330), low = hz + 34;
      c.fillStyle = lin(c, 0, hz, T.sky[0], T.sky[1], T.sky[2]); c.fillRect(0, 0, w, hz + 2);
      if (no === 3) for (i = 0; i < 90; i++) { c.globalAlpha = 0.4 + rnd(i) * 0.6; D(c, rnd(i + 7) * w, rnd(i + 91) * hz * 0.8, 0.6 + rnd(i + 3) * 1.3, '#fff'); } c.globalAlpha = 1;
      var sx = cx + half * 0.44, sy = hz * [0.36, 0.6, 0.86, 0.34][no]; c.drawImage(glow(260, no === 3 ? '200,215,255' : '255,246,190', no === 3 ? 0.5 : 0.8), sx - 130, sy - 130, 260, 260); D(c, sx, sy, no === 3 ? 21 : 27, T.sun); if (no === 3) { D(c, sx - 7, sy - 5, 4.5, '#d5dcf2'); D(c, sx + 6, sy + 6, 3, '#d5dcf2'); }
      for (i = 0; i < Math.ceil(w / 210) + 1; i++) { c.globalAlpha = 0.9; cloud(c, i * 210 + rnd(i + 2) * 90 - 20, hz * (0.28 + rnd(i + 5) * 0.4), 0.45 + rnd(i) * 0.35, T.cloud); } c.globalAlpha = 1;
      c.fillStyle = T.sea; c.fillRect(0, hz - 26, w, 90); for (i = 0; i < w / 14; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.15 + rnd(i) * 0.35) + ')'; c.fillRect(rnd(i + 40) * w, hz - 23 + rnd(i + 80) * 28, 7 + rnd(i) * 22, 1.6); }
      // the far shore with the lighthouse
      P(c, 'M' + (cx - half - 400) + ' ' + (hz + 22) + ' V' + (hz - 44) + ' Q' + (cx - half - 60) + ' ' + (hz - 74) + ' ' + (cx - half * 0.72) + ' ' + (hz - 36) + ' Q' + (cx - half * 0.5) + ' ' + (hz - 14) + ' ' + (cx - half * 0.36) + ' ' + (hz + 22) + 'Z', lin(c, hz - 70, hz + 20, T.hill[0], T.hill[1])); lighthouse(c, cx - half * 0.7, hz - 34, 0.62, no > 1);
      // a sailing boat
      x = cx + half * 0.12; P(c, 'M' + (x - 17) + ' ' + (hz - 12) + ' h34 l-6 9 h-22Z', '#e8564a'); P(c, 'M' + x + ' ' + (hz - 14) + ' v-34 l20 30Z', '#fff'); P(c, 'M' + (x - 3) + ' ' + (hz - 14) + ' v-28 l-13 25Z', '#ffe3c4');
      // dunes
      P(c, 'M0 ' + (low + 10) + ' Q' + (cx - half * 0.6) + ' ' + (hz - 18) + ' ' + cx + ' ' + (hz + 14) + ' T' + w + ' ' + (hz + 2) + ' V' + (low + 70) + ' H0Z', T.dune);
      var g = c.createLinearGradient(0, low, 0, h); g.addColorStop(0, T.sand[0]); g.addColorStop(1, T.sand[1]); P(c, 'M0 ' + (low + 24) + ' Q' + cx * 0.6 + ' ' + (low - 8) + ' ' + cx + ' ' + (low + 14) + ' T' + w + ' ' + (low + 6) + ' V' + h + ' H0Z', g);
      for (i = 0; i < w * h / 900; i++) { x = rnd(i + 11) * w; var y = low + 26 + rnd(i + 300) * (h - low); c.fillStyle = i % 3 ? 'rgba(150,95,40,.16)' : 'rgba(255,255,255,.4)'; c.fillRect(x, y, 1.6, 1.6); }
      for (i = 0; i < h / 46; i++) { y = low + 60 + i * 46; x = rnd(i + 5) * w; P(c, 'M' + (x - 60) + ' ' + y + ' q30 -9 60 0 t60 0', null, 'rgba(170,110,50,.13)', 4); }
      // grass on the dunes, palms at the sides
      for (i = 0; i < w / 26; i++) { x = i * 26 + rnd(i) * 14; if (Math.abs(x - cx) < half * 0.5) continue; y = low + 12 + rnd(i + 9) * 10; for (var k = -2; k <= 2; k++) P(c, 'M' + x + ' ' + y + ' q' + k * 2 + ' -11 ' + k * 6 + ' ' + (-17 - rnd(i + k + 4) * 9), null, ['#5fa565', '#7fbf6a', '#4a8f5c'][(i + k + 3) % 3], 2.3); }
      palm(c, cx + half * 0.93, low + 44, Math.min(1.12, half / 190), -26); if (w > 700) { palm(c, cx - half * 1.12, low + 60, 1.25, 34); palm(c, cx + half * 1.5, low + 90, 1.5, -40); palm(c, cx - half * 1.62, low + 96, 1.4, 22); }
      // things in the sand, clear of the letters
      if (w > 620) { [[-1, 0.5], [1, 0.62], [-1.35, 0.72], [1.4, 0.44]].forEach(function (o, n) { var X = cx + o[0] * 330, Y = low + (h - low) * o[1]; if (n % 2) shell(c, X, Y, 22, ['#ffd0c4', '#ffe7c9'][n >> 1], 0.4 * o[0]); else starfish(c, X, Y, 24, '#ff8a5c', '#d9603a'); }); parasol(c, cx - 430, low + 210, 1.25); }
      if (T.veil) { c.fillStyle = T.veil; c.fillRect(0, hz, w, h); }
    }, Math.min(2, Math.sqrt(2.6e6 / (w * h))));
  }
  function parasol(c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); O(c, 10, 62, 74, 15, 'rgba(120,70,20,.2)'); P(c, 'M-52 40 L46 30 L66 56 L-34 68Z', '#4bb6d6'); P(c, 'M-46 48 L52 38 M-41 57 L58 47', null, '#fff', 4); P(c, 'M0 -60 L14 50', null, '#fff', 5); P(c, 'M-72 -22 Q-60 -86 -6 -92 Q54 -90 74 -36 Q48 -48 30 -32 Q6 -50 -14 -28 Q-40 -44 -72 -22Z', '#ff6f61'); P(c, 'M-14 -28 Q-26 -70 -6 -92 Q18 -76 30 -32 Q6 -50 -14 -28Z', '#fff3df'); c.restore(); }

  // ---------- letters ----------
  var STONE = [['#fffdf6', '#f1e2c8', '#b99a72'], ['#fff3e6', '#f7d3b6', '#c08a62'], ['#f5fbf2', '#d5e8cf', '#8fae8a'], ['#fdf2f4', '#f2cfd6', '#bd8794']];
  // look: 'dry', 3+ (safe for now), 2, 1 (gone with the next wave)
  function tile(ch, look, pearl, hue, s) {
    return K.pic('t' + ch + look + (pearl ? 'p' : '') + (look === 'dry' ? hue : '') + '@' + Math.round(s), s * 1.2, s * 1.24, function (c) {
      var wet = look !== 'dry', k = s / 100, C = pearl && !wet ? ['#ffffff', '#e6dcff', '#9a86cf'] : wet ? { 1: ['#7fd4ff', '#1f78d6', '#123f8c'], 2: ['#a5ecf7', '#33a9dc', '#1a6aa6'] }[look] || ['#c9f7f4', '#5fd0d6', '#2b8fa5'] : STONE[hue];
      c.scale(k, k); c.translate(60, 60);
      var body = 'M-28 -44 Q2 -49 30 -43 Q46 -39 45 -20 Q49 4 44 26 Q40 44 22 44 Q-6 48 -30 43 Q-46 40 -45 22 Q-49 -4 -44 -26 Q-42 -41 -28 -44Z';
      c.save(); c.translate(0, 9); P(c, body, 'rgba(110,65,20,.28)'); c.restore(); c.save(); c.translate(0, 5); P(c, body, C[2]); c.restore();
      P(c, body, lin(c, -46, 46, C[0], C[1])); P(c, 'M-32 -30 Q-20 -40 14 -38', null, 'rgba(255,255,255,.85)', 5);
      if (pearl) { P(c, 'M-36 24 Q-10 40 34 20', null, 'rgba(255,170,220,.5)', 6); P(c, 'M-38 12 Q-10 28 38 8', null, 'rgba(140,230,240,.5)', 6); }
      if (wet) { D(c, -31, 10, 4, 'rgba(255,255,255,.55)'); D(c, 34, -24, 5, 'rgba(255,255,255,.5)'); D(c, -27, 24, 2.6, 'rgba(255,255,255,.6)'); }
      var big = ch === 'q' ? 'Qu' : ch.toUpperCase(), size = ch === 'q' ? 46 : 60; c.font = '900 ' + size + 'px ' + A.FONT; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; var dark = wet && look < 3; if (dark) { c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = C[2]; c.strokeText(big, 0, 17); } c.fillStyle = dark ? '#fff' : '#23405c'; c.fillText(big, 0, 17);
      if (wet) for (var i = 0, n = Math.min(4, look); i < n; i++) drop(c, (i - (n - 1) / 2) * 17, 34, look === 1 ? 7.5 : 6, '#fff', C[2]);
      else { c.font = '800 17px ' + A.FONT; c.fillStyle = 'rgba(35,64,92,.6)'; c.fillText(root.Rules.WORTH[ch], 33, 36); }
      if (pearl) { D(c, 36, -36, 15, C[2]); D(c, 36, -37, 13, '#fff'); D(c, 38, -34, 9, '#efe3ff'); c.font = '900 14px ' + A.FONT; c.fillStyle = '#6a4fb0'; c.fillText('×2', 36, -32); }
    });
  }
  function drop(c, x, y, r, fill, rim) { P(c, 'M' + x + ' ' + (y - r * 1.5) + ' Q' + (x + r * 1.3) + ' ' + (y - r * 0.1) + ' ' + (x + r * 0.8) + ' ' + (y + r * 0.6) + ' Q' + x + ' ' + (y + r * 1.3) + ' ' + (x - r * 0.8) + ' ' + (y + r * 0.6) + ' Q' + (x - r * 1.3) + ' ' + (y - r * 0.1) + ' ' + x + ' ' + (y - r * 1.5) + 'Z', fill, rim, 2.4); }
  function hole(s) { return A.unit('hole', 120, 120, s, function (c) { P(c, 'M-28 -40 Q2 -45 30 -39 Q44 -35 43 -18 Q46 4 42 24 Q38 41 22 41 Q-6 44 -30 40 Q-44 37 -43 20 Q-46 -4 -42 -24 Q-40 -38 -28 -40Z', lin(c, -44, 44, 'rgba(120,70,25,.38)', 'rgba(150,95,45,.16)'), 'rgba(255,255,255,.35)', 3); }); }

  // ---------- the castle: n of its five towers stand ----------
  function castle(n, size) {
    return A.unit('castle' + n, 320, 210, size, function (c) {
      var S = ['#ffe6b0', '#f2c680', '#d39a54'], order = [2, 1, 3, 0, 4], up = order.slice(0, n); c.translate(0, 84);
      O(c, 0, 6, 156, 17, 'rgba(120,70,20,.22)');
      function side(x, w) { var g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, S[0]); g.addColorStop(0.55, S[1]); g.addColorStop(1, S[2]); return g; }
      function tower(x, w, h, i, flag) {
        if (up.indexOf(i) < 0) { P(c, 'M' + (x - w * 0.8) + ' 4 Q' + (x - w * 0.4) + ' -20 ' + x + ' -21 Q' + (x + w * 0.5) + ' -20 ' + (x + w * 0.85) + ' 4Z', lin(c, -24, 4, S[1], S[2])); D(c, x - 8, -16, 3, S[0]); D(c, x + 10, -10, 2.4, S[0]); P(c, 'M' + (x + 6) + ' -14 l17 -10', null, '#8f5f36', 2.6); return; }
        P(c, 'M' + (x - w / 2) + ' ' + -h + ' H' + (x + w / 2) + ' L' + (x + w * 0.58) + ' 4 H' + (x - w * 0.58) + 'Z', side(x, w));
        for (var k = 0; k < 3; k++) R(c, x - w * 0.6 + k * w * 0.45, -h - 11, w * 0.3, 14, 2, k === 2 ? S[2] : S[0]); R(c, x - w * 0.6, -h, w * 1.2, 7, 2, S[1]);
        R(c, x - 5, -h * 0.62, 10, 17, 5, '#8f5f36'); for (k = 0; k < 5; k++) D(c, x + (rnd(k + i) - 0.5) * w * 0.8, -h * rnd(k + 9 + i) * 0.8, 1.6, 'rgba(120,70,20,.3)');
        P(c, 'M' + x + ' ' + (-h - 8) + ' v-36', null, '#8f5f36', 3.4); P(c, 'M' + x + ' ' + (-h - 44) + ' q12 -5 22 3 q-8 3 -1 12 q-10 -5 -21 1Z', flag);
      }
      tower(-122, 40, 58, 0, '#ffcf4a'); tower(122, 40, 58, 4, '#7fcf8a'); P(c, 'M-124 -34 H124 V4 H-124Z', lin(c, -34, 4, S[0], S[1], S[2])); for (var i = -5; i <= 5; i++) R(c, i * 22 - 7, -44, 14, 13, 2, S[0]);
      tower(-66, 48, 88, 1, '#5fb8f0'); tower(66, 48, 88, 3, '#ff9ec4'); tower(0, 66, 122, 2, '#ff6f61');
      P(c, 'M-17 4 V-22 Q-17 -42 0 -42 Q17 -42 17 -22 V4Z', '#8f5f36'); P(c, 'M-17 -14 H17 M-9 4 V-38 M0 4 V-41 M9 4 V-38', null, 'rgba(50,25,10,.4)', 2); [-96, -42, 42, 96].forEach(function (x, k) { shell(c, x, -12, 9, ['#ffb8a8', '#fff', '#ffd98a', '#b8e8f0'][k], 0); });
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
  function gull(size, f) { return A.unit('gull' + f, 90, 50, size, function (c) { var y = f ? 12 : -14; P(c, 'M0 4 Q-16 ' + (y - 8) + ' -40 ' + y + ' Q-18 ' + (y + 2) + ' -4 10Z M0 4 Q16 ' + (y - 8) + ' 40 ' + y + ' Q18 ' + (y + 2) + ' 4 10Z', '#fff', 'rgba(60,80,110,.35)', 1.6); O(c, 2, 7, 13, 6, '#fff'); P(c, 'M14 5 l9 3 l-9 2Z', '#ffa83a'); D(c, 10, 5, 1.6, '#2b2233'); }); }
  function fish(size, color) { return A.unit('fish' + color, 80, 40, size, function (c) { P(c, 'M-34 -10 L-16 0 L-34 11 Q-29 0 -34 -10Z', color); O(c, 4, 0, 24, 9, color); }); }

  root.Draw = { glow: glow, scene: scene, tile: tile, hole: hole, castle: castle, crab: crab, gull: gull, fish: fish };
})(window);
