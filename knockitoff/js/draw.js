/* Knock It Off! How it looks: the kitchen and the table (drawn once), cats, paws and all the things. */
(function (root) {
  'use strict';
  var R = root.Rules, K = root.PlayKit;
  var CATS = [
    { fur: '#f2c98f', dark: '#d99b54', light: '#fff1da', eye: '#7cc46b', mark: 'plain' },
    { fur: '#8d95a3', dark: '#646c7b', light: '#ffffff', eye: '#ffd25a', mark: 'tabby' },
    { fur: '#3e3a4a', dark: '#26232f', light: '#5c566c', eye: '#b8ec5a', mark: 'plain' },
    { fur: '#fdf6ec', dark: '#e3d3bf', light: '#ffffff', eye: '#6fb9f2', mark: 'fluff' },
    { fur: '#ffffff', dark: '#e1e4ea', light: '#ffffff', eye: '#6cc7b0', mark: 'patch' },
    { fur: '#f59a45', dark: '#d06a1d', light: '#ffe9cc', eye: '#8fd06a', mark: 'tabby' },
    { fur: '#4a4656', dark: '#2d2a37', light: '#ffffff', eye: '#ffcf4a', mark: 'tux' },
    { fur: '#e8d5bb', dark: '#6b4a3a', light: '#fff6e8', eye: '#5aa9ee', mark: 'siam' },
    { fur: '#b98cc9', dark: '#8a5c9e', light: '#f3e4f8', eye: '#ffe066', mark: 'tabby' },
    { fur: '#6b5a4e', dark: '#42352d', light: '#d8c4ad', eye: '#ff8a4a', mark: 'boss' },
    { fur: '#ffc9a8', dark: '#ee9d76', light: '#fff3e6', eye: '#5fbf9a', mark: 'plain', wear: 'bow' },
    { fur: '#c9793f', dark: '#8f4d22', light: '#ffe6c9', eye: '#8fd06a', mark: 'tabby', wear: 'pirate' },
    { fur: '#e0613f', dark: '#a83a22', light: '#ffe0cc', eye: '#ffd94f', mark: 'tabby', wear: 'chef' },
    { fur: '#54506a', dark: '#35314a', light: '#8f8aa8', eye: '#5fe0d0', mark: 'plain', wear: 'phones' },
    { fur: '#cfe6f5', dark: '#93bcd8', light: '#ffffff', eye: '#4f8fe0', mark: 'fluff', wear: 'scarf' },
    { fur: '#a89a86', dark: '#75685a', light: '#f4ead8', eye: '#8fcf8a', mark: 'tabby', wear: 'glasses' },
    { fur: '#4a4f9a', dark: '#2f3370', light: '#8f94d8', eye: '#ffe27a', mark: 'plain', wear: 'moon' },
    { fur: '#ffffff', dark: '#d9d4cc', light: '#ffffff', eye: '#7cc46b', mark: 'patch', wear: 'rose' },
    { fur: '#8a8496', dark: '#5a5468', light: '#c9c4d4', eye: '#ff6a5c', mark: 'plain', wear: 'count' },
    { fur: '#e9c27a', dark: '#b88a3a', light: '#fff0cc', eye: '#3fc4d0', mark: 'plain', wear: 'crown' }
  ];
  // Hats and such, on top of the face. The head is 60 wide and 48 high around (0, 4).
  var WEAR = {
    bow: function (c) { [-1, 1].forEach(function (k) { K.oval(c, k * 15, -46, 15, 10, '#d9486a', k * 0.35); K.oval(c, k * 14, -47, 8, 4.5, '#ff8aa5', k * 0.35); }); K.disc(c, 0, -46, 7, '#a82f50'); },
    pirate: function (c) {
      c.strokeStyle = '#2b2436'; c.lineWidth = 5; c.beginPath(); c.moveTo(-54, -18); c.lineTo(56, 8); c.stroke(); K.oval(c, 26, -2, 17, 17, '#2b2436');
      c.fillStyle = '#2b2436'; c.beginPath(); c.moveTo(-52, -30); c.quadraticCurveTo(-46, -74, 0, -76); c.quadraticCurveTo(46, -74, 52, -30); c.quadraticCurveTo(0, -50, -52, -30); c.fill(); c.strokeStyle = '#ffcf4a'; c.lineWidth = 4; c.beginPath(); c.moveTo(-50, -31); c.quadraticCurveTo(0, -51, 50, -31); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(-11, -66); c.lineTo(11, -54); c.moveTo(11, -66); c.lineTo(-11, -54); c.stroke(); K.disc(c, 0, -62, 6.5, '#fff'); },
    chef: function (c) { [[-20, -62, 14], [20, -62, 14], [0, -68, 16]].forEach(function (b) { K.disc(c, b[0], b[1], b[2], '#d9d4cc'); K.disc(c, b[0], b[1] - 1, b[2] - 2, '#fff'); }); c.fillStyle = '#fff'; c.fillRect(-24, -62, 48, 20); c.fillStyle = '#e2523f'; K.box(c, -27, -46, 54, 9, 4); c.fill(); },
    phones: function (c) { c.strokeStyle = '#ff5c98'; c.lineWidth = 8; c.beginPath(); c.arc(0, 2, 61, 3.5, 5.92); c.stroke(); [-1, 1].forEach(function (k) { K.oval(c, k * 60, 4, 12, 19, '#c23470'); K.oval(c, k * 61, 4, 7, 13, '#ff9cc4'); }); },
    scarf: function (c) { c.fillStyle = '#e2523f'; K.box(c, -46, 42, 92, 17, 8); c.fill(); K.box(c, 16, 46, 17, 21, 5); c.fill(); c.fillStyle = '#fff'; [-34, -14, 6].forEach(function (x) { c.fillRect(x, 42, 8, 17); }); c.strokeStyle = '#fff'; c.lineWidth = 3.5; for (var i = 0; i < 3; i++) { var a = i * 1.047; c.beginPath(); c.moveTo(Math.cos(a) * 10, -32 + Math.sin(a) * 10); c.lineTo(-Math.cos(a) * 10, -32 - Math.sin(a) * 10); c.stroke(); } },
    glasses: function (c) { c.strokeStyle = '#4a2f2a'; c.lineWidth = 4.5; [-26, 26].forEach(function (x) { c.beginPath(); c.arc(x, -2, 20, 0, 7); c.stroke(); }); c.beginPath(); c.moveTo(-6, -4); c.quadraticCurveTo(0, -9, 6, -4); c.stroke(); c.fillStyle = '#2f3a5f'; c.beginPath(); c.moveTo(0, -78); c.lineTo(48, -62); c.lineTo(0, -46); c.lineTo(-48, -62); c.fill(); c.fillRect(-22, -58, 44, 15); c.strokeStyle = '#ffcf4a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -62); c.lineTo(38, -58); c.lineTo(38, -42); c.stroke(); K.disc(c, 38, -40, 4.5, '#ffcf4a'); },
    moon: function (c) { K.disc(c, 0, -31, 11, '#ffe27a'); K.disc(c, 5, -34, 9.5, CATS[16].fur); [[-38, -20, 3], [40, -22, 3.4], [-48, 14, 2.4], [50, 8, 2.4], [-22, -36, 2]].forEach(function (d) { K.disc(c, d[0], d[1], d[2], '#ffe9a8'); }); },
    rose: function (c) { K.disc(c, -42, -44, 14, '#b02040'); K.disc(c, -43, -46, 10, '#e2405a'); K.disc(c, -44, -47, 5, '#ff8a9a'); K.oval(c, -26, -40, 9, 4.5, '#4fa84c', 0.5); K.oval(c, -52, -30, 9, 4.5, '#4fa84c', 2); },
    count: function (c) { c.fillStyle = '#a81f38'; c.beginPath(); c.moveTo(-72, 14); c.lineTo(-42, 64); c.lineTo(42, 64); c.lineTo(72, 14); c.quadraticCurveTo(48, 46, 0, 52); c.quadraticCurveTo(-48, 46, -72, 14); c.fill(); c.fillStyle = '#2b2436'; c.beginPath(); c.moveTo(-44, -26); c.quadraticCurveTo(-30, -50, 0, -46); c.quadraticCurveTo(30, -50, 44, -26); c.quadraticCurveTo(20, -36, 0, -18); c.quadraticCurveTo(-20, -36, -44, -26); c.fill(); c.fillStyle = '#fff'; [-8, 8].forEach(function (x) { c.beginPath(); c.moveTo(x - 4, 29); c.lineTo(x + 4, 29); c.lineTo(x, 40); c.fill(); }); K.disc(c, 0, 56, 6, '#ffcf4a'); },
    crown: function (c) { c.fillStyle = '#ffd23f'; c.strokeStyle = '#c98a12'; c.lineWidth = 3; c.beginPath(); c.moveTo(-30, -40); c.lineTo(-36, -70); c.lineTo(-17, -56); c.lineTo(0, -78); c.lineTo(17, -56); c.lineTo(36, -70); c.lineTo(30, -40); c.quadraticCurveTo(0, -48, -30, -40); c.fill(); c.stroke(); K.disc(c, 0, -54, 6, '#e2405a'); K.disc(c, -19, -50, 4, '#3fc4d0'); K.disc(c, 19, -50, 4, '#3fc4d0'); c.strokeStyle = '#2f3a7a'; c.lineWidth = 4; [-1, 1].forEach(function (k) { c.beginPath(); c.moveTo(k * 40, -4); c.quadraticCurveTo(k * 52, -2, k * 57, -12); c.stroke(); }); }
  };
  function rnd(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function tri(c, a, color) { c.fillStyle = color; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[2], a[3], a[4], a[5]); c.lineTo(a[6], a[7]); c.closePath(); c.fill(); }

  // ---------- cats: a face 130 x 120, looking straight at you ----------
  function face(c, n, mood) {
    var L = CATS[n], s, i;
    c.lineJoin = c.lineCap = 'round';
    for (s = -1; s < 2; s += 2) {
      c.save(); c.scale(s, 1);
      tri(c, [18, -38, 38, -66, 50, -60, 58, -10], L.mark === 'siam' ? L.dark : L.fur); c.strokeStyle = L.mark === 'siam' ? L.dark : L.fur; c.lineWidth = 6; c.stroke();
      tri(c, [28, -38, 40, -54, 46, -50, 49, -20], '#f4a6a6');
      if (n === 9) { c.fillStyle = '#7fb3c2'; if (s > 0) { c.beginPath(); c.moveTo(56, -52); c.lineTo(44, -44); c.lineTo(57, -40); c.fill(); } }
      c.restore();
    }
    if (L.mark === 'fluff') for (i = 0; i < 14; i++) { var a = 0.2 + i / 13 * 2.74; K.oval(c, Math.cos(a) * 58, 8 + Math.sin(a) * 42, 13, 9, L.dark, a); }
    K.oval(c, 0, 4, 60, 48, L.fur);
    c.save(); c.beginPath(); c.ellipse(0, 4, 60, 48, 0, 0, 7); c.clip();
    c.strokeStyle = L.dark; c.lineWidth = 8;
    if (L.mark === 'tabby' || L.mark === 'boss') [[0, -50, 0, -24], [-16, -50, -13, -29], [16, -50, 13, -29], [-66, 2, -46, 5], [66, 2, 46, 5], [-64, 19, -46, 18], [64, 19, 46, 18]].forEach(function (l) { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.stroke(); });
    if (L.mark === 'patch') { K.oval(c, -32, -22, 34, 30, '#3f3b48', 0.4); K.oval(c, 46, -34, 24, 20, '#e8954a', 0); }
    if (L.mark === 'siam') K.oval(c, 0, 14, 36, 34, L.dark);
    if (L.mark === 'tux') { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -26); c.lineTo(34, 52); c.lineTo(-34, 52); c.fill(); }
    c.restore();
    if (L.mark !== 'siam') { K.oval(c, -12, 24, 18, 14, L.light); K.oval(c, 12, 24, 18, 14, L.light); }
    K.oval(c, -43, 21, 9, 6, 'rgba(240,110,110,.35)'); K.oval(c, 43, 21, 9, 6, 'rgba(240,110,110,.35)');
    // eyes; the pupils are added live, so they can follow the things on the table
    if (mood === 'glee') { c.strokeStyle = L.mark === 'siam' || n === 2 || n === 6 ? '#fff' : '#33293a'; c.lineWidth = 6; [-26, 26].forEach(function (x) { c.beginPath(); c.arc(x, 4, 11, 3.5, 5.92); c.stroke(); }); }
    else [-26, 26].forEach(function (x) {
      var big = mood === 'shock' ? 1.22 : 1;
      K.oval(c, x, -2, 15.5 * big, 16.5 * big, '#33293a'); K.oval(c, x, -2, 13 * big, 14 * big, mood === 'shock' ? '#fff' : L.eye);
      if (mood === 'cross' || n === 9 && mood === 'ok') { c.fillStyle = n === 9 ? L.dark : L.fur; c.save(); c.translate(x, -13); c.rotate(x < 0 ? 0.32 : -0.32); c.fillRect(-20, -11, 40, 13); c.restore(); }
    });
    // nose, mouth, whiskers
    c.fillStyle = L.mark === 'siam' ? '#2f1f18' : '#e8747c'; c.beginPath(); c.moveTo(-7, 14); c.lineTo(7, 14); c.quadraticCurveTo(5, 21, 0, 22); c.quadraticCurveTo(-5, 21, -7, 14); c.fill();
    c.strokeStyle = L.mark === 'siam' ? '#f0dcc8' : '#5a4650'; c.lineWidth = 3;
    if (mood === 'shock') K.oval(c, 0, 34, 7, 9, '#7a2f3d');
    else if (mood === 'glee') { c.fillStyle = '#7a2f3d'; c.beginPath(); c.moveTo(-13, 26); c.quadraticCurveTo(0, 30, 13, 26); c.quadraticCurveTo(9, 43, 0, 43); c.quadraticCurveTo(-9, 43, -13, 26); c.fill(); K.oval(c, 0, 39, 6, 4, '#f08a92'); }
    else { c.beginPath(); c.moveTo(-12, 27); c.quadraticCurveTo(-6, 33, 0, 23); c.quadraticCurveTo(6, 33, 12, 27); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2;
    [-1, 1].forEach(function (k) { [[-2, 16], [5, 22], [12, 28]].forEach(function (w) { c.beginPath(); c.moveTo(k * 34, w[1]); c.quadraticCurveTo(k * 56, w[1] - 4, k * 74, w[1] + w[0] - 6); c.stroke(); }); });
    if (n === 6) { c.strokeStyle = '#e9b93c'; c.lineWidth = 4; c.beginPath(); c.arc(26, -2, 18, 0, 7); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(40, 10); c.quadraticCurveTo(50, 30, 44, 50); c.stroke(); }
    if (n === 3) { [['-18', '#f07aa5']].forEach(function () { K.oval(c, -48, -46, 13, 8, '#f07aa5', 0.7); K.oval(c, -30, -56, 13, 8, '#f07aa5', -0.2); K.disc(c, -40, -50, 5, '#c94f7e'); }); }
    if (L.wear) WEAR[L.wear](c);
  }
  function cat(c, n, x, y, size, mood, look, turned) {
    var p = K.pic('cat' + n + mood, 164, 150, function (d) { d.translate(82, 82); face(d, n, mood); }, size / 164 * 2.2), k = size / 164;
    c.save(); c.translate(x, y); if (turned) c.rotate(Math.PI);
    c.drawImage(p, -82 * k, -82 * k, 164 * k, 150 * k);
    if (mood !== 'glee') {
      var a = Math.atan2(look[1] - y, look[0] - x) + (turned ? Math.PI : 0), dx = Math.cos(a) * 4 * k, dy = Math.sin(a) * 4 * k, r = mood === 'shock' ? 4.5 : 7.5;
      for (var s = -1; s < 2; s += 2) { if (CATS[n].wear === 'pirate' && s > 0) continue; K.oval(c, s * 26 * k + dx, -2 * k + dy, r * 0.8 * k, r * 1.15 * k, '#1f1826'); K.disc(c, s * 26 * k + dx - 3 * k, -6 * k + dy, 2.4 * k, '#fff'); }
    }
    c.restore();
  }
  // An arm from the edge of the table to the paw. Two lines and a picture, no more.
  function arm(c, n, x0, y0, x, y, r, side) {
    var L = CATS[n], dark = L.mark === 'siam', mx = (x0 + x) / 2 + (x - x0) * 0.12, my = (y0 + y) / 2;
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(40,20,20,.2)'; c.lineWidth = r * 1.35; c.beginPath(); c.moveTo(x0 + r * 0.25, y0 + r * 0.3); c.quadraticCurveTo(mx + r * 0.25, my + r * 0.3, x + r * 0.25, y + r * 0.3); c.stroke();
    c.strokeStyle = L.dark; c.lineWidth = r * 1.4; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x, y); c.stroke();
    c.strokeStyle = dark ? L.dark : L.fur; c.lineWidth = r * 1.18; c.stroke();
    var p = K.pic('paw' + n, 100, 100, function (d) {
      d.translate(50, 50); K.disc(d, 3, 6, 43, 'rgba(40,20,20,.2)');
      var f = dark ? L.dark : (L.mark === 'tux' || L.mark === 'tabby' || L.mark === 'boss') ? L.light : L.fur;
      K.disc(d, 0, 0, 43, dark ? '#4e3428' : L.dark); K.disc(d, 0, 0, 39.5, f);
      d.strokeStyle = dark ? '#4e3428' : L.dark; d.lineWidth = 4; d.lineCap = 'round';
      [-14, 0, 14].forEach(function (q) { d.beginPath(); d.moveTo(q * 1.05, -37 + Math.abs(q) * 0.25); d.lineTo(q, -17); d.stroke(); });
      K.oval(d, -8, -4, 17, 12, 'rgba(255,255,255,.22)', -0.4);
    }, r / 43 * 2.4), k = r / 43;
    c.save(); c.translate(x, y); c.rotate((side ? Math.PI : 0) + Math.max(-0.7, Math.min(0.7, (x - x0) / Math.max(60, Math.abs(y - y0)) * (side ? -1 : 1) * 0.8))); c.drawImage(p, -50 * k, -50 * k, 100 * k, 100 * k); c.restore();
  }

  // ---------- things, seen from above; 100 = the radius times two ----------
  var ART = {
    mug: function (c) {
      c.strokeStyle = '#2b7f9e'; c.lineWidth = 11; c.beginPath(); c.arc(46, 0, 15, -1.7, 1.7); c.stroke();
      K.disc(c, 0, 0, 48, '#2b7f9e'); K.disc(c, -2, -3, 45, '#49b3d4'); K.disc(c, 0, 0, 36, '#e9fbff'); K.disc(c, 0, 1, 32, '#5b3423'); K.disc(c, 0, 3, 29, '#7a4a30');
      c.fillStyle = '#f3dcc0'; c.beginPath(); c.moveTo(0, 18); c.bezierCurveTo(-28, -2, -12, -20, 0, -7); c.bezierCurveTo(12, -20, 28, -2, 0, 18); c.fill();
      K.oval(c, -32, -28, 9, 4, 'rgba(255,255,255,.8)', -0.8);
    },
    yarn: function (c) {
      K.disc(c, 0, 0, 48, '#b3315f'); K.disc(c, -2, -3, 45, '#e4558a'); c.strokeStyle = '#ff9cbf'; c.lineWidth = 4;
      c.save(); c.beginPath(); c.arc(0, 0, 46, 0, 7); c.clip();
      for (var i = -3; i < 4; i++) { c.beginPath(); c.arc(i * 13 - 50, 40, 70, -1.2, 0.2); c.stroke(); }
      c.strokeStyle = '#c23a6c'; for (i = -2; i < 3; i++) { c.beginPath(); c.arc(i * 15 + 46, 52, 74, 3.3, 4.6); c.stroke(); }
      c.restore(); c.strokeStyle = '#e4558a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(36, 28); c.quadraticCurveTo(58, 34, 50, 48); c.stroke();
    },
    jar: function (c) {
      K.disc(c, 0, 0, 49, '#6fa9b8'); K.disc(c, 0, 0, 46, '#d8f3f7');
      [[-18, -14], [16, -18], [-14, 18], [20, 14], [0, 0]].forEach(function (p, i) { K.disc(c, p[0], p[1], 17, '#a9662b'); K.disc(c, p[0] - 1, p[1] - 1, 15, '#d8954f'); K.disc(c, p[0] - 5 + i, p[1] - 4, 3, '#5a3318'); K.disc(c, p[0] + 5, p[1] + 3, 3, '#5a3318'); });
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 39, 3.4, 4.6); c.stroke();
      c.strokeStyle = '#e0533d'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 47, 0, 7); c.stroke();
    },
    cookie: function (c) {
      K.disc(c, 0, 0, 48, '#a9662b'); K.disc(c, -2, -3, 45, '#dc9a55'); K.disc(c, -4, -6, 36, '#e6ab69');
      [[-20, -16], [14, -22], [24, 10], [-6, 8], [-24, 18], [8, 28]].forEach(function (p) { K.oval(c, p[0], p[1], 8, 7, '#5a3318', p[0]); });
    },
    fish: function (c) {
      c.fillStyle = '#e07a1c'; c.beginPath(); c.moveTo(-24, 0); c.quadraticCurveTo(-52, -30, -56, -22); c.quadraticCurveTo(-46, 0, -56, 22); c.quadraticCurveTo(-52, 30, -24, 0); c.fill();
      K.oval(c, 0, -26, 16, 11, '#e07a1c', 0.5); K.oval(c, 0, 26, 16, 11, '#e07a1c', -0.5);
      K.oval(c, 8, 0, 42, 27, '#e8862a'); K.oval(c, 8, -2, 39, 23, '#ffb648'); K.oval(c, 0, -6, 26, 11, '#ffd98a');
      c.strokeStyle = '#e8862a'; c.lineWidth = 3; [-10, 2].forEach(function (x) { c.beginPath(); c.arc(x - 8, 0, 14, -1, 1); c.stroke(); });
      [-11, 11].forEach(function (y) { K.disc(c, 34, y, 8, '#fff'); K.disc(c, 36, y, 4.5, '#2a2030'); });
      c.strokeStyle = '#b3541a'; c.beginPath(); c.arc(50, 0, 4, 1.6, 4.7); c.stroke();
    },
    plant: function (c) {
      K.disc(c, 0, 0, 49, '#a34a2a'); K.disc(c, -1, -2, 46, '#d9704a'); K.disc(c, 0, 0, 37, '#5b3b2a');
      for (var i = 0; i < 9; i++) { var a = i * 0.7 + 0.2, d = i < 5 ? 25 : 12; if (i < 5) a = i * 1.257; K.oval(c, Math.cos(a) * d, Math.sin(a) * d, 22, 11, i % 2 ? '#3f9a4c' : '#57b85f', a); c.strokeStyle = 'rgba(20,80,40,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * (d + 16), Math.sin(a) * (d + 16)); c.stroke(); }
      K.disc(c, 0, 0, 9, '#ffd94f'); for (i = 0; i < 6; i++) K.disc(c, Math.cos(i * 1.05) * 12, Math.sin(i * 1.05) * 12, 6, '#fff'); K.disc(c, 0, 0, 6, '#ffc72e');
    },
    balloon: function (c) {
      c.strokeStyle = '#8a4a9a'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(34, 34); c.quadraticCurveTo(48, 40, 50, 54); c.stroke(); c.fillStyle = '#7a3fc0'; c.beginPath(); c.moveTo(28, 32); c.lineTo(42, 32); c.lineTo(32, 43); c.fill();
      K.disc(c, 0, 0, 48, '#7a3fc0'); K.disc(c, -2, -3, 45, '#a566ea'); K.disc(c, -8, -9, 34, '#b983f5'); K.oval(c, -20, -22, 13, 8, 'rgba(255,255,255,.75)', -0.7); K.disc(c, -4, -33, 4, 'rgba(255,255,255,.7)');
    },
    ice: function (c) {
      K.box(c, -42, -42, 84, 84, 18); c.fillStyle = '#6fb9dc'; c.fill(); K.box(c, -39, -40, 78, 77, 16); c.fillStyle = '#c4ecfa'; c.fill(); K.box(c, -26, -27, 52, 51, 10); c.fillStyle = '#e6faff'; c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-30, -12); c.lineTo(-12, -30); c.moveTo(-28, 6); c.lineTo(4, -28); c.stroke(); c.strokeStyle = '#8fd0ea'; c.lineWidth = 3; c.beginPath(); c.moveTo(14, 20); c.lineTo(28, 6); c.moveTo(20, 28); c.lineTo(32, 18); c.stroke();
    },
    cake: function (c) {
      K.disc(c, 0, 0, 49, '#b9c4d2'); K.disc(c, 0, 0, 46, '#f2f6fa'); K.disc(c, 0, 0, 39, '#d9789a'); K.disc(c, -1, -2, 36, '#ffb3cc'); K.disc(c, 0, 0, 25, '#ffd6e3');
      for (var i = 0; i < 8; i++) { var a = i * 0.785; K.disc(c, Math.cos(a) * 30, Math.sin(a) * 30, 7, '#fff'); K.disc(c, Math.cos(a) * 30, Math.sin(a) * 30 - 1, 4, i % 2 ? '#e2405a' : '#8a5ae0'); }
      c.font = '900 34px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#c2305a'; c.fillText('3', 0, 2);
    },
    mouse: function (c) {
      c.strokeStyle = '#e88a9a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-34, 0); c.quadraticCurveTo(-48, -14, -56, 2); c.stroke();
      [-22, 22].forEach(function (y) { c.fillStyle = '#4a4458'; K.box(c, -22, y > 0 ? 22 : -32, 24, 10, 4); c.fill(); }); c.fillStyle = '#6a7388'; c.beginPath(); c.moveTo(50, 0); c.quadraticCurveTo(30, -31, -10, -28); c.quadraticCurveTo(-40, -24, -40, 0); c.quadraticCurveTo(-40, 24, -10, 28); c.quadraticCurveTo(30, 31, 50, 0); c.fill();
      c.fillStyle = '#a3aec4'; c.beginPath(); c.moveTo(46, -1); c.quadraticCurveTo(28, -26, -10, -24); c.quadraticCurveTo(-36, -20, -36, 0); c.quadraticCurveTo(-36, 18, -10, 21); c.quadraticCurveTo(28, 23, 46, -1); c.fill(); [-18, 18].forEach(function (y) { K.disc(c, 12, y, 10, '#6a7388'); K.disc(c, 12, y, 6.5, '#f2a3b0'); }); K.disc(c, 48, 0, 5, '#e2405a'); [-8, 8].forEach(function (y) { K.disc(c, 31, y, 3.6, '#2a2030'); });
      K.disc(c, -14, 0, 5, '#c98a12'); K.oval(c, -14, -10, 6, 8, '#ffcf4a'); K.oval(c, -14, 10, 6, 8, '#ffcf4a'); K.disc(c, -14, -10, 2.6, '#a3aec4'); K.disc(c, -14, 10, 2.6, '#a3aec4');
    }
  };
  function thing(c, kind, x, y, r, a, scale) {
    var p = K.pic(kind, 130, 130, function (d) { d.translate(65, 65); ART[kind](d); }, r / 48 * 2.2), k = r / 48 * (scale || 1);
    if (!scale) { c.fillStyle = 'rgba(40,20,20,.22)'; c.beginPath(); c.arc(x + r * 0.16, y + r * 0.24, r, 0, 6.283); c.fill(); }
    c.save(); c.translate(x, y); c.rotate(a); c.drawImage(p, -65 * k, -65 * k, 130 * k, 130 * k); c.restore();
  }
  function cuke(c, x, y, u, a) {
    var p = K.pic('cuke', 160, 70, function (d) {
      d.translate(80, 32); K.box(d, -72, -14, 146, 38, 19); d.fillStyle = 'rgba(40,20,20,.22)'; d.fill();
      K.box(d, -74, -20, 148, 40, 20); d.fillStyle = '#2f7a35'; d.fill(); K.box(d, -71, -18, 142, 33, 16); d.fillStyle = '#4fa84c'; d.fill();
      d.fillStyle = '#7fcf72'; for (var i = 0; i < 5; i++) { K.box(d, -60 + i * 25, -12, 16, 5, 2.5); d.fill(); } d.fillStyle = '#2f7a35'; for (i = 0; i < 8; i++) K.disc(d, -58 + i * 16, 4 + (i % 2) * 5, 2, '#2f7a35');
      K.box(d, -82, -5, 14, 9, 4); d.fillStyle = '#8a7a3a'; d.fill();
    }, u / 50 * 2.2), k = 2.9 * u / 148;
    c.save(); c.translate(x, y); c.rotate(a); c.drawImage(p, -80 * k, -32 * k, 160 * k, 70 * k); c.restore();
  }
  function tuna(c, x, y, r, time) {
    var p = K.pic('tuna', 110, 110, function (d) {
      d.translate(55, 55); K.disc(d, 4, 7, 46, 'rgba(40,20,20,.22)'); K.disc(d, 0, 0, 47, '#8f9bab'); K.disc(d, 0, 0, 44, '#d6dee8'); K.disc(d, 0, 0, 37, '#a9b4c3'); K.disc(d, 0, 1, 34, '#f0a08c');
      d.strokeStyle = '#d97f6c'; d.lineWidth = 4; [-18, -4, 10, 22].forEach(function (y) { d.beginPath(); d.arc(0, y + 30, 38, -2, -1.1); d.stroke(); });
      K.oval(d, -14, -12, 10, 5, 'rgba(255,255,255,.5)', -0.5);
    }, r / 47 * 2.2), k = r / 47 * (1 + 0.07 * Math.sin(time * 6));
    c.strokeStyle = 'rgba(255,230,120,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r * (1.35 + 0.12 * Math.sin(time * 6)), 0, 6.283); c.stroke();
    c.drawImage(p, x - 55 * k, y - 55 * k, 110 * k, 110 * k);
  }

  // ---------- the room, drawn once ----------
  var ROOMS = [
    { floor: ['#dfeef0', '#79b5bd'], top: '#e0a868', side: '#9a6231', edge: '#f1c58e', kind: 'wood' },
    { floor: ['#f7e2c4', '#e2a878'], top: '#fbf6ee', side: '#b9a48c', edge: '#fff', kind: 'cloth', line: 'rgba(226,72,72,.5)' },
    { floor: ['#efe3f2', '#b594c9'], top: '#7a4632', side: '#4c281b', edge: '#a3664a', kind: 'wood' },
    { floor: ['#c98d5f', '#bd7f52'], top: '#bfe6ec', side: '#6da9b5', edge: '#ecfbff', kind: 'glass' },
    { floor: ['#8c2f3f', '#6f2231'], top: '#2f6b4d', side: '#c99a3a', edge: '#f0cd6d', kind: 'felt' },
    { floor: ['#8fcf6a', '#83c45f'], top: '#fffdf4', side: '#a8895a', edge: '#fff', kind: 'cloth', line: 'rgba(80,170,90,.42)', out: true },
    { floor: ['#4a7fa8', '#44769e'], top: '#b9783f', side: '#6e4320', edge: '#e0ab6a', kind: 'wood' },
    { floor: ['#fff0f3', '#ef9db0'], top: '#ffe08a', side: '#c98a2f', edge: '#fff3cf', kind: 'glass' },
    { floor: ['#2f2b5a', '#272350'], top: '#5a4a9a', side: '#2f2560', edge: '#9a86e0', kind: 'wood' },
    { floor: ['#f6e3b0', '#e6c67a'], top: '#7a2f6a', side: '#c99a3a', edge: '#ffdf7a', kind: 'felt' }
  ];
  function room(c, w, h, n, ox, oy, u, g, posts, susan) {
    var L = ROOMS[n], x, y, i, s = Math.max(46, u * 1.7), W = R.W * u, H = R.H * u, rim = u * 0.34;
    for (y = -1; y * s < h; y++) for (x = -1; x * s < w; x++) { c.fillStyle = L.floor[(x + y) & 1]; c.fillRect(x * s, y * s, s + 1, s + 1); }
    if (L.out) for (i = 0; i < 70; i++) { x = rnd(i + 3) * w; y = rnd(i + 80) * h; if (i % 3) { c.strokeStyle = 'rgba(50,120,50,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 4, y - 7); c.lineTo(x, y); c.lineTo(x + 4, y - 8); c.stroke(); } else { for (var j = 0; j < 5; j++) K.disc(c, x + Math.cos(j * 1.257) * 5, y + Math.sin(j * 1.257) * 5, 3.4, i % 2 ? '#fff' : '#ffd0e0'); K.disc(c, x, y, 3, '#ffc72e'); } }
    var v = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75); v.addColorStop(0, 'rgba(30,20,40,0)'); v.addColorStop(1, 'rgba(30,20,40,.42)'); c.fillStyle = v; c.fillRect(0, 0, w, h);
    if (ox > u * 4) {          // a wide screen has room for a rug, the food bowls and a ball
      K.oval(c, w / 2, h / 2 + 8, W * 1.32, H * 0.6, 'rgba(30,15,20,.16)'); K.oval(c, w / 2, h / 2, W * 1.3, H * 0.59, L.edge); K.oval(c, w / 2, h / 2, W * 1.24, H * 0.56, L.floor[1]); K.oval(c, w / 2, h / 2, W * 1.14, H * 0.52, L.edge); K.oval(c, w / 2, h / 2, W * 1.1, H * 0.505, L.floor[0]);
      [[ox * 0.42, h * 0.72, '#ee6a5f', '#b57a4a'], [ox * 0.42 + u * 3, h * 0.72 + u * 0.6, '#4fa3dc', '#a8dcf5']].forEach(function (b) { K.disc(c, b[0] + 4, b[1] + 8, u * 1.3, 'rgba(30,15,20,.2)'); K.disc(c, b[0], b[1], u * 1.3, b[2]); K.disc(c, b[0], b[1], u * 1.02, 'rgba(30,15,20,.25)'); K.disc(c, b[0], b[1] + 3, u * 0.95, b[3]); });
      thing(c, 'yarn', w - ox * 0.45, h * 0.24, u * 1.1, 0.4); thing(c, 'plant', w - ox * 0.36, h * 0.78, u * 2, 0.2); thing(c, 'plant', ox * 0.3, h * 0.2, u * 1.7, 1);
    }
    c.fillStyle = 'rgba(30,15,20,.13)'; for (i = 0; i < 4; i++) { K.box(c, ox - 6 - i * 5, oy + 4 - i * 3, W + 24 + i * 10, H + 18 + i * 8, 24 + i * 5); c.fill(); }
    // chairs that peek out on wide screens
    K.box(c, ox - rim, oy - rim + u * 0.3, W + rim * 2, H + rim * 2, u * 0.7); c.fillStyle = L.side; c.fill();
    K.box(c, ox - rim, oy - rim, W + rim * 2, H + rim * 2, u * 0.7); c.fillStyle = L.edge; c.fill();
    c.save(); K.box(c, ox - rim * 0.35, oy - rim * 0.35, W + rim * 0.7, H + rim * 0.7, u * 0.5); c.clip(); c.fillStyle = L.top; c.fillRect(ox - rim, oy - rim, W + rim * 2, H + rim * 2);
    if (L.kind === 'wood') {
      for (i = 0; i < 6; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(80,30,0,.06)'; c.fillRect(ox - rim + i * W / 5.6, oy - rim, W / 5.6, H + rim * 2); c.fillStyle = 'rgba(70,30,10,.28)'; c.fillRect(ox - rim + i * W / 5.6, oy - rim, 1.5, H + rim * 2); }
      c.strokeStyle = 'rgba(90,40,10,.13)'; c.lineWidth = 2;
      for (i = 0; i < 46; i++) { x = ox + rnd(i) * W; y = oy + rnd(i + 60) * H; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (rnd(i + 9) - 0.5) * u, y + u, x + (rnd(i + 19) - 0.5) * u * 0.4, y + u * (1.5 + rnd(i + 5) * 2.5)); c.stroke(); }
    }
    if (L.kind === 'cloth') { c.fillStyle = L.line; for (i = 0; i < 20; i++) { if (i % 2) continue; c.fillRect(ox + i * u - u * 0.5, oy - rim, u, H + rim * 2); c.fillRect(ox - rim, oy + i * u - u * 0.5, W + rim * 2, u); } }
    if (L.kind === 'glass') { c.fillStyle = 'rgba(255,255,255,.35)'; [[-3, 1.6], [0, 0.6], [4, 3], [9, 0.8]].forEach(function (b) { c.beginPath(); c.moveTo(ox + b[0] * u, oy + H + rim); c.lineTo(ox + (b[0] + b[1]) * u, oy + H + rim); c.lineTo(ox + (b[0] + b[1] + 9) * u, oy - rim); c.lineTo(ox + (b[0] + 9) * u, oy - rim); c.fill(); }); }
    if (L.kind === 'felt') { for (i = 0; i < 900; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; c.fillRect(ox + rnd(i) * W, oy + rnd(i + 999) * H, 3, 3); } }
    // the middle line, and which end is whose
    c.strokeStyle = L.kind === 'cloth' ? 'rgba(120,60,60,.45)' : 'rgba(255,255,255,.5)'; c.lineWidth = Math.max(2, u * 0.08); c.setLineDash([u * 0.35, u * 0.3]); c.lineCap = 'round'; c.beginPath(); c.moveTo(ox + u * 0.4, oy + H / 2); c.lineTo(ox + W - u * 0.4, oy + H / 2); c.stroke(); c.setLineDash([]);
    [[0, 'rgba(47,134,201,'], [1, 'rgba(232,98,47,']].forEach(function (q) { var y0 = q[0] ? oy + H + rim : oy - rim, gr = c.createLinearGradient(0, y0, 0, y0 + (q[0] ? -1 : 1) * u * 2.2); gr.addColorStop(0, q[1] + '.75)'); gr.addColorStop(1, q[1] + '0)'); c.fillStyle = gr; c.fillRect(ox + g[0] * u, q[0] ? y0 - u * 2.2 : y0, (g[1] - g[0]) * u, u * 2.2); });
    c.restore();
    if (susan) { x = ox + susan[0] * u; y = oy + susan[1] * u; K.disc(c, x + u * 0.08, y + u * 0.14, susan[2] * u * 1.03, 'rgba(30,15,20,.3)'); }
    // the rim in the corners
    [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(function (q) {
      var bw = g[0] * u + rim * 0.9, bx = q[0] ? ox + W + rim - bw : ox - rim, by = q[1] ? oy + H - u * 0.06 : oy - rim - u * 0.05, col = q[1] ? ['#a53f16', '#f08a4e'] : ['#1f6296', '#63b2ea'];
      K.box(c, bx, by + u * 0.1, bw, rim + u * 0.12, u * 0.18); c.fillStyle = col[0]; c.fill(); K.box(c, bx, by, bw, rim + u * 0.08, u * 0.18); c.fillStyle = col[1]; c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; K.box(c, bx + u * 0.15, by + u * 0.06, bw - u * 0.3, u * 0.09, u * 0.05); c.fill();
    });
    (posts || []).forEach(function (p) {     // salt and pepper, screwed to the table
      if (p[2] === 'jelly') return;           // moves, so it is drawn live
      x = ox + p[0] * u; y = oy + p[1] * u; K.disc(c, x + u * 0.1, y + u * 0.16, u * 0.64, 'rgba(40,20,20,.25)'); K.disc(c, x, y, u * 0.62, '#b03a3a'); K.disc(c, x, y, u * 0.55, '#ee6a5f'); K.disc(c, x, y, u * 0.38, '#fff3e2');
      for (i = 0; i < 6; i++) K.disc(c, x + Math.cos(i * 1.047) * u * 0.2, y + Math.sin(i * 1.047) * u * 0.2, u * 0.05, '#7a4a3a'); K.disc(c, x, y, u * 0.05, '#7a4a3a');
    });
  }
  // The turntable, turning: wood with a painted star.
  function susan(c, x, y, r, a) {
    var p = K.pic('susan', 200, 200, function (d) {
      d.translate(100, 100); K.disc(d, 0, 0, 99, '#8a5528'); K.disc(d, 0, 0, 95, '#e8b878'); d.strokeStyle = 'rgba(120,70,30,.35)'; d.lineWidth = 2.5; [84, 60, 34].forEach(function (q) { d.beginPath(); d.arc(0, 0, q, 0, 7); d.stroke(); });
      for (var i = 0; i < 6; i++) { d.save(); d.rotate(i * 1.0472); d.fillStyle = i % 2 ? '#d9583f' : '#3f8fa8'; d.beginPath(); d.moveTo(0, -76); d.quadraticCurveTo(24, -44, 0, -18); d.quadraticCurveTo(-24, -44, 0, -76); d.fill(); d.restore(); }
      K.disc(d, 0, 0, 13, '#8a5528'); K.disc(d, -1, -2, 10, '#ffcf4a');
    }, r / 100 * 2), k = r / 100;
    c.save(); c.translate(x, y); c.rotate(a); c.drawImage(p, -100 * k, -100 * k, 200 * k, 200 * k); c.restore();
  }
  // A jelly pudding: hop is 1 when something has just bounced off it.
  function jelly(c, x, y, r, hop, time) {
    var p = K.pic('jelly', 110, 110, function (d) {
      d.translate(55, 55); K.disc(d, 3, 6, 48, 'rgba(40,20,20,.22)'); K.disc(d, 0, 0, 49, '#e9eef5'); K.disc(d, 0, 0, 46, '#fff');
      for (var i = 0; i < 10; i++) K.disc(d, Math.cos(i * 0.628) * 31, Math.sin(i * 0.628) * 31, 11, '#2f9f5a'); K.disc(d, 0, 0, 33, '#2f9f5a'); for (i = 0; i < 10; i++) K.disc(d, Math.cos(i * 0.628) * 29, Math.sin(i * 0.628) * 29 - 1, 9, '#5fd98a'); K.disc(d, 0, -1, 30, '#5fd98a'); K.disc(d, 0, -2, 18, '#8ff0ae'); K.oval(d, -14, -16, 9, 5, 'rgba(255,255,255,.85)', -0.7); K.disc(d, 0, 0, 8, '#e2405a'); K.disc(d, -2, -3, 3, '#ff9aa8');
    }, r / 49 * 2.2), s = hop * 0.22 * Math.sin(time * 40), k = r / 49;
    c.save(); c.translate(x, y); c.scale(1 + hop * 0.12 + s, 1 + hop * 0.12 - s); c.drawImage(p, -55 * k, -55 * k, 110 * k, 110 * k); c.restore();
  }
  // The big number on each half of the table.
  function number(c, n, x, y, u, turned) {
    var p = K.pic('n' + n, 120, 120, function (d) { d.font = '900 112px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillStyle = '#fff'; d.fillText(n, 60, 66); d.globalCompositeOperation = 'destination-over'; d.fillStyle = 'rgba(70,30,20,.9)'; d.fillText(n, 60, 71); }, u * 3 / 120 * 2), s = u * 3;
    c.save(); c.translate(x, y); if (turned) c.rotate(Math.PI); c.globalAlpha = 0.42; c.drawImage(p, -s / 2, -s / 2, s, s); c.restore(); c.globalAlpha = 1;
  }
  root.Draw = { CATS: CATS, cat: cat, arm: arm, thing: thing, cuke: cuke, tuna: tuna, room: room, susan: susan, jelly: jelly, number: number };
})(window);
