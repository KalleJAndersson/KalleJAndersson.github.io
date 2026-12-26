/* Sofa So Good. How it looks: the living room (drawn once), the cushions, and everyone who hops on them. */
(function (root) {
  'use strict';
  var K = root.PlayKit;
  function rnd(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  var SOFT = [['#ff8fa8', '#d95a78', '#ffc0cd'], ['#7fc8f0', '#3f8fc4', '#bfe6fb'], ['#ffd166', '#d69a24', '#ffe9ae'], ['#9ad99a', '#55a35c', '#cdf0c8'], ['#c9a2ee', '#8c62ba', '#e5d0fa'], ['#ffb27a', '#d5763a', '#ffd8b8']];

  // ---------- cushions, 100 wide; the top is 100 x 78 with its middle at 0, 0 ----------
  function cushion(c, n) {
    var L = SOFT[n];
    K.box(c, -46, -24, 92, 70, 24); c.fillStyle = L[1]; c.fill();
    K.box(c, -47, -37, 94, 70, 25); c.fillStyle = L[0]; c.fill();
    K.box(c, -40, -32, 80, 56, 20); c.fillStyle = L[2]; c.globalAlpha = 0.45; c.fill(); c.globalAlpha = 1;
    c.save(); K.box(c, -44, -34, 88, 63, 22); c.clip(); c.lineCap = 'round';
    var i, x, y;
    if (n % 3 === 0) for (i = 0; i < 12; i++) K.disc(c, -36 + (i % 4) * 24 + ((i / 4 | 0) % 2) * 12, -24 + (i / 4 | 0) * 22, 5, 'rgba(255,255,255,.75)');
    if (n % 3 === 1) { c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 7; for (i = -3; i < 4; i++) { c.beginPath(); c.moveTo(i * 24 - 30, 40); c.lineTo(i * 24 + 30, -44); c.stroke(); } }
    if (n % 3 === 2) { c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 4; for (i = 0; i < 3; i++) { y = -20 + i * 18; c.beginPath(); for (x = -50; x < 51; x += 12) c.lineTo(x, y + (((x + 50) / 12) & 1 ? 5 : -4)); c.stroke(); } }
    c.restore();
    K.disc(c, 0, -2, 5.5, L[1]); K.disc(c, 0, -3.5, 4.5, L[0]);
    [[-41, -30], [41, -30], [-41, 28], [41, 28]].forEach(function (p) { K.disc(c, p[0], p[1], 5, L[1]); K.disc(c, p[0], p[1] - 1, 3.5, L[2]); });
  }
  function chair(c) {
    K.box(c, -48, -50, 96, 98, 20); c.fillStyle = '#2f7f7b'; c.fill();
    K.box(c, -48, -62, 96, 62, 22); c.fillStyle = '#3f9d97'; c.fill(); K.box(c, -40, -56, 80, 46, 16); c.fillStyle = '#5cbcb3'; c.fill();
    [[-18, -38], [0, -38], [18, -38]].forEach(function (p) { K.disc(c, p[0], p[1], 3.5, '#2f7f7b'); });
    K.box(c, -34, -20, 68, 52, 16); c.fillStyle = '#7ed8cc'; c.fill(); K.box(c, -28, -15, 56, 38, 12); c.fillStyle = '#a5ebe0'; c.fill();
    [-50, 32].forEach(function (x) { K.box(c, x, -28, 18, 66, 9); c.fillStyle = '#2f7f7b'; c.fill(); K.box(c, x, -32, 18, 60, 9); c.fillStyle = '#4fb0a8'; c.fill(); K.box(c, x + 4, -28, 10, 18, 5); c.fillStyle = 'rgba(255,255,255,.3)'; c.fill(); });
  }
  function trampoline(c) {
    c.strokeStyle = '#7a8498'; c.lineWidth = 6; c.lineCap = 'round'; [[-34, 10], [34, 10], [-16, 24], [16, 24]].forEach(function (p) { c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] * 1.05, p[1] + 24); c.stroke(); });
    K.oval(c, 0, 4, 48, 36, '#2756a8'); K.oval(c, 0, -2, 48, 36, '#3f7fe8'); K.oval(c, 0, -2, 37, 27, '#d8e2f4'); K.oval(c, 0, -1, 33, 23.5, '#2b3350');
    c.strokeStyle = '#ffcf4a'; c.lineWidth = 6; c.lineJoin = 'round'; [6, -7].forEach(function (y) { c.beginPath(); c.moveTo(-12, y + 3); c.lineTo(0, y - 6); c.lineTo(12, y + 3); c.stroke(); });
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 4; c.beginPath(); c.ellipse(0, -2, 43, 32, 0, 3.5, 4.6); c.stroke();
  }
  // A stack of books, a little crooked: it falls over when you hop off.
  function books(c) {
    [[-43, 22, 84, 22, '#c8434f', '#8e2633'], [-38, 8, 80, 20, '#3f8fc4', '#27618c'], [-45, -6, 82, 20, '#6cbf6a', '#3f8546']].forEach(function (b) {
      K.box(c, b[0], b[1], b[2], b[3], 5); c.fillStyle = b[5]; c.fill(); K.box(c, b[0] + 5, b[1] + 4, b[2] - 3, b[3] - 8, 3); c.fillStyle = '#fff3d8'; c.fill();
      c.fillStyle = 'rgba(120,90,60,.35)'; c.fillRect(b[0] + 8, b[1] + 9, b[2] - 10, 2); c.fillStyle = b[4]; c.fillRect(b[0], b[1] + 1, 8, b[3] - 2);
    });
    c.save(); c.rotate(-0.05); K.box(c, -42, -34, 86, 46, 6); c.fillStyle = '#7a4aa8'; c.fill(); K.box(c, -42, -38, 86, 46, 6); c.fillStyle = '#a06be0'; c.fill();
    c.fillStyle = '#7a4aa8'; c.fillRect(-35, -38, 4, 46); K.box(c, -22, -30, 56, 30, 4); c.strokeStyle = '#ffd94f'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#ffd94f'; c.beginPath(); for (var i = 0; i < 10; i++) { var a = i * 0.628 - 1.57, r = i & 1 ? 4.5 : 10; c.lineTo(6 + Math.cos(a) * r, -15 + Math.sin(a) * r); } c.fill(); c.restore();
    c.fillStyle = '#e8434f'; c.beginPath(); c.moveTo(24, 4); c.lineTo(32, 4); c.lineTo(32, 26); c.lineTo(28, 21); c.lineTo(24, 26); c.fill();
  }
  // A stone table: nobody can push it.
  function table(c) {
    K.box(c, -30, 6, 60, 42, 9); c.fillStyle = '#6d7484'; c.fill(); K.box(c, -24, 6, 14, 38, 6); c.fillStyle = '#8b93a4'; c.fill();
    K.box(c, -50, -26, 100, 48, 15); c.fillStyle = '#7a8294'; c.fill(); K.box(c, -50, -36, 100, 48, 15); c.fillStyle = '#c3cad6'; c.fill(); K.box(c, -43, -31, 86, 37, 11); c.fillStyle = '#dbe0e9'; c.fill();
    c.strokeStyle = 'rgba(122,130,148,.55)'; c.lineWidth = 2.5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-36, -18); c.lineTo(-24, -12); c.lineTo(-18, -2); c.moveTo(24, -30); c.lineTo(29, -20); c.lineTo(40, -16); c.stroke();
    [[-8, -22], [10, -5], [2, -14], [-30, -26], [33, -3]].forEach(function (p) { K.disc(c, p[0], p[1], 2, 'rgba(122,130,148,.5)'); });
  }
  var KIND = [null, null, ['chair', chair], ['jump', trampoline], ['books', books], ['table', table]];
  function tile(c, kind, n, x, y, s, turn, scale) {
    var key = kind === 1 ? 'soft' + n : KIND[kind][0], p = K.pic(key, 120, 124, function (d) { d.translate(60, 68); if (kind === 1) cushion(d, n); else KIND[kind][1](d); }, s / 100 * 2.1), k = s / 100 * (scale || 1);
    if (!turn) { c.drawImage(p, x - 60 * k, y - 68 * k, 120 * k, 124 * k); return; }
    c.save(); c.translate(x, y); c.rotate(turn); c.drawImage(p, -60 * k, -68 * k, 120 * k, 124 * k); c.restore();
  }
  function ring(c, x, y, s, color, grow) {
    c.strokeStyle = color; c.lineWidth = s * 0.07; K.box(c, x - s * (0.5 + grow), y - s * (0.4 + grow), s * (1 + grow * 2), s * (0.76 + grow * 2), s * 0.28); c.stroke();
  }

  // ---------- everyone: 110 wide, 150 high, feet at 0, 0 ----------
  var WHO = {
    you:     { skin: '#ffd9b8', hair: '#7a4526', cut: 'mop', top: '#ff8a2f', legs: '#3f5fa8', cape: '#e8434f' },
    pal:     { skin: '#c98d62', hair: '#2d2230', cut: 'puffs', top: '#3f8fe0', legs: '#5a4a8a', cape: '#8a5ce0' },
    milo:    { skin: '#ffd9b8', hair: '#e2b04a', cut: 'bowl', top: '#4fb46a', legs: '#7a5a3a' },
    fia:     { skin: '#f3c39a', hair: '#c4502a', cut: 'pigtails', top: '#f07ab0', legs: '#6a4a9a' },
    grandpa: { skin: '#ffd2b0', hair: '#eef0f4', cut: 'bald', top: '#8a6a4a', legs: '#5a6070', specs: 1, tash: 1 },
    twin:    { skin: '#8d5a3c', hair: '#241a22', cut: 'bob', top: '#ffd23f', legs: '#2f7f7b' },
    sitter:  { skin: '#ffe0c6', hair: '#4a2f6a', cut: 'bun', top: '#5cc8c0', legs: '#2d3350', phones: 1 },
    dad:     { skin: '#f3c39a', hair: '#4a3222', cut: 'short', top: '#c8434f', legs: '#54607a', beard: 1 },
    granny:  { skin: '#ffd9c0', hair: '#d9dbe6', cut: 'bun', top: '#b06ad0', legs: '#7a4a90', specs: 1, pearls: 1 },
    lou:     { skin: '#e0533d', hair: '#ffb52e', cut: 'fire', top: '#3a2030', legs: '#241420', horns: 1 },
    teddy:   { animal: 'bear', fur: '#b98052', dark: '#8f5c38', light: '#f0d3ac' },
    dog:     { animal: 'dog', fur: '#d99a5a', dark: '#8a5528', light: '#fff0dc' },
    cat:     { animal: 'cat', fur: '#8d95a3', dark: '#646c7b', light: '#fff' },
    robot:   { animal: 'robot' },
    postie:  { skin: '#e8b48a', hair: '#5a3a28', cut: 'short', top: '#3f6fd0', legs: '#2a3a68', hat: 'post', bag: 1 },
    duck:    { animal: 'duck', fur: '#ffd84a', dark: '#e0a020', light: '#fff3b8' },
    gus:     { skin: '#f3c39a', hair: '#a8683a', cut: 'short', top: '#5c9e4a', legs: '#4a6aa0', hat: 'straw', tash: 1 },
    bunny:   { animal: 'bunny', fur: '#f4eef2', dark: '#cdbfd0', light: '#fff' },
    gnome:   { skin: '#ffd2b0', hair: '#f4f2ea', cut: 'bald', top: '#3f7fd8', legs: '#6a4a34', hat: 'gnome', beard: 1 },
    aunt:    { skin: '#ffd9c0', hair: '#e0603a', cut: 'curls', top: '#2fa58c', legs: '#8a3a6a', shades: 1, pearls: 1 },
    ghost:   { animal: 'ghost' },
    raccoon: { animal: 'raccoon', fur: '#9a9cab', dark: '#3f4152', light: '#eef0f5' },
    pirate:  { skin: '#d99a6a', hair: '#2d2230', cut: 'short', top: '#a8324a', legs: '#2d3350', hat: 'pirate', beard: 1, patch: 1 },
    knight:  { skin: '#aab4c6', hair: '#aab4c6', cut: 'helm', top: '#8e99ae', legs: '#5f6a80', cape: '#c8434f' },
    witch:   { skin: '#cfe6a8', hair: '#6a3fb0', cut: 'bob', top: '#3a2a5e', legs: '#2a1f44', hat: 'witch' },
    mia:     { skin: '#f0643c', hair: '#ffcf3a', cut: 'fire', top: '#5a1a3a', legs: '#2a1020', crown: 1, cape: '#ff8a1f' }
  };
  function eyes(c, y, gap, mood, r) {
    [-1, 1].forEach(function (s) {
      var x = s * gap;
      if (mood === 'glee') { c.strokeStyle = '#33263a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(x, y + 2, r * 0.9, 3.4, 6.02); c.stroke(); }
      else if (mood === 'worry') { K.disc(c, x, y, r * 1.25, '#fff'); K.disc(c, x, y, r * 0.55, '#33263a'); c.strokeStyle = '#33263a'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - s * 7, y - r * 2.1); c.lineTo(x + s * 6, y - r * 1.5); c.stroke(); }
      else { K.oval(c, x, y, r * 0.82, r, '#33263a'); K.disc(c, x - 2, y - r * 0.35, r * 0.32, '#fff'); }
    });
  }
  function person(c, L, mood) {
    var up = mood === 'glee', i;
    if (L.cape) { c.fillStyle = L.cape; c.beginPath(); c.moveTo(-15, -62); c.quadraticCurveTo(-40, -30, -36, -8); c.quadraticCurveTo(0, -20, 36, -8); c.quadraticCurveTo(40, -30, 15, -62); c.fill(); }
    // legs, body, arms
    c.lineCap = 'round'; c.strokeStyle = L.legs; c.lineWidth = 15; [-9, 9].forEach(function (x) { c.beginPath(); c.moveTo(x, -24); c.lineTo(x, -8); c.stroke(); });
    [-11, 11].forEach(function (x) { K.oval(c, x, -4, 11, 6.5, '#fff'); K.oval(c, x, -2, 11, 4, '#e6dfe8'); });
    K.box(c, -21, -64, 42, 45, 17); c.fillStyle = L.top; c.fill(); K.box(c, -21, -32, 42, 13, 6); c.fillStyle = 'rgba(0,0,0,.14)'; c.fill();
    c.strokeStyle = L.top; c.lineWidth = 12;
    [-1, 1].forEach(function (s) { var hx = s * (up ? 36 : mood === 'worry' ? 24 : 30), hy = up ? -86 : mood === 'worry' ? -70 : -36; c.strokeStyle = L.top; c.beginPath(); c.moveTo(s * 17, -54); c.quadraticCurveTo(s * 33, -52, hx, hy); c.stroke(); K.disc(c, hx, hy, 7.5, L.skin); });
    if (L.pearls) for (i = -3; i < 4; i++) K.disc(c, i * 5, -58 + (9 - i * i) * 0.8, 3, '#fff');
    if (L.cape) { K.disc(c, 0, -46, 9, '#ffd94f'); c.fillStyle = L.cape; c.beginPath(); c.moveTo(1, -53); c.lineTo(-5, -45); c.lineTo(0, -45); c.lineTo(-2, -39); c.lineTo(5, -47); c.lineTo(0, -47); c.fill(); }
    // head
    var y = -92, h = L.hair;
    if (L.cut === 'puffs') { K.disc(c, -30, y - 20, 17, h); K.disc(c, 30, y - 20, 17, h); }
    if (L.cut === 'pigtails') { K.oval(c, -39, y + 4, 10, 18, h, 0.35); K.oval(c, 39, y + 4, 10, 18, h, -0.35); }
    if (L.cut === 'bun') K.disc(c, 0, y - 36, 14, h);
    if (L.cut === 'bob') { K.box(c, -37, y - 26, 74, 58, 22); c.fillStyle = h; c.fill(); }
    if (L.cut === 'fire') [[-20, -30, 0.5], [0, -40, 0], [20, -30, -0.5], [-32, -12, 0.9], [32, -12, -0.9]].forEach(function (f) { K.oval(c, f[0], y + f[1], 11, 21, h, -f[2]); K.oval(c, f[0] * 0.9, y + f[1] + 6, 6, 13, '#ffe066', -f[2]); });
    K.disc(c, -33, y + 5, 8, L.skin); K.disc(c, 33, y + 5, 8, L.skin); K.oval(c, 0, y, 34, 32, L.skin);
    c.save(); c.beginPath(); c.ellipse(0, y - 1, 36, 34, 0, 0, 7); c.clip(); c.fillStyle = h;
    if (L.cut === 'mop' || L.cut === 'short') { K.oval(c, 0, y - 29, 38, L.cut === 'mop' ? 19 : 14, h); if (L.cut === 'mop') [[-22, 0.5], [-6, 0.1], [12, -0.3], [26, -0.7]].forEach(function (q) { K.oval(c, q[0], y - 15, 8, 12, h, q[1]); }); K.disc(c, -36, y - 9, 8, h); K.disc(c, 36, y - 9, 8, h); }
    if (L.cut === 'bowl' || L.cut === 'bob') { K.box(c, -40, y - 40, 80, 29, 6); c.fillStyle = h; c.fill(); }
    if (L.cut === 'puffs' || L.cut === 'bun' || L.cut === 'pigtails') { K.oval(c, -17, y - 27, 26, 16, h, -0.35); K.oval(c, 17, y - 27, 26, 16, h, 0.35); }
    if (L.cut === 'bald') { K.disc(c, -36, y, 11, h); K.disc(c, 36, y, 11, h); }
    if (L.beard) { K.oval(c, 0, y + 27, 34, 17, h); K.disc(c, -34, y + 10, 8, h); K.disc(c, 34, y + 10, 8, h); K.oval(c, 0, y + 14, 15, 9, L.skin); }
    c.restore();
    if (L.cut === 'mop') { K.oval(c, -8, y - 34, 6, 10, h, -0.5); K.oval(c, 6, y - 35, 6, 11, h, 0.4); }
    if (L.horns) [-1, 1].forEach(function (s) { c.fillStyle = '#fff3d6'; c.beginPath(); c.moveTo(s * 16, y - 26); c.quadraticCurveTo(s * 30, y - 34, s * 27, y - 47); c.quadraticCurveTo(s * 40, y - 32, s * 28, y - 16); c.fill(); });
    if (L.cut === 'curls') [[-30, -10], [-26, -25], [-13, -34], [3, -37], [18, -32], [29, -22], [33, -7], [-35, 6], [36, 8]].forEach(function (p) { K.disc(c, p[0], y + p[1], 12, h); });
    if (L.hat) hat(c, L.hat, y);
    if (L.crown) { c.fillStyle = '#ffe36a'; c.beginPath(); c.moveTo(-22, y - 22); c.lineTo(-25, y - 42); c.lineTo(-12, y - 32); c.lineTo(0, y - 48); c.lineTo(12, y - 32); c.lineTo(25, y - 42); c.lineTo(22, y - 22); c.fill(); K.disc(c, 0, y - 29, 4, '#e8434f'); K.disc(c, -13, y - 27, 3, '#3f8fe0'); K.disc(c, 13, y - 27, 3, '#3f8fe0'); }
    if (L.cut === 'helm') { helmet(c, y, mood); return; }
    if (L.bag) { c.strokeStyle = '#8a5a34'; c.lineWidth = 5; c.beginPath(); c.moveTo(-15, -60); c.lineTo(17, -34); c.stroke(); K.box(c, 8, -40, 24, 20, 5); c.fillStyle = '#a86e42'; c.fill(); K.box(c, 12, -46, 15, 12, 2); c.fillStyle = '#fff'; c.fill(); K.box(c, 8, -40, 24, 10, 5); c.fillStyle = '#c08552'; c.fill(); }
    K.oval(c, -21, y + 11, 6.5, 4.5, 'rgba(240,90,90,.35)'); K.oval(c, 21, y + 11, 6.5, 4.5, 'rgba(240,90,90,.35)');
    eyes(c, y + 1, 13, mood, 6);
    if (L.specs) { c.strokeStyle = '#5a4a5a'; c.lineWidth = 2.5; c.beginPath(); c.arc(-13, y + 1, 10.5, 0, 7); c.stroke(); c.beginPath(); c.arc(13, y + 1, 10.5, 0, 7); c.stroke(); }
    if (L.patch) { c.strokeStyle = '#241a22'; c.lineWidth = 3; c.beginPath(); c.moveTo(-30, y - 12); c.lineTo(31, y + 2); c.stroke(); K.oval(c, 13, y + 1, 9.5, 9, '#241a22'); }
    if (L.shades) { c.fillStyle = '#4a2a5a'; [-14, 14].forEach(function (x) { K.oval(c, x, y, 11.5, 10, '#ffd94f'); K.oval(c, x, y, 9, 7.5, '#4a2a5a'); K.oval(c, x - 3, y - 3, 3, 2, 'rgba(255,255,255,.7)'); }); c.strokeStyle = '#ffd94f'; c.lineWidth = 3; c.beginPath(); c.moveTo(-4, y - 1); c.lineTo(4, y - 1); c.stroke(); }
    if (L.phones) { c.strokeStyle = '#ff6f91'; c.lineWidth = 5; c.beginPath(); c.arc(0, y - 2, 37, 3.35, 6.07); c.stroke(); K.box(c, -43, y - 5, 13, 22, 6); c.fillStyle = '#ff6f91'; c.fill(); K.box(c, 30, y - 5, 13, 22, 6); c.fill(); }
    if (up) { c.fillStyle = '#8a2f3d'; c.beginPath(); c.moveTo(-9, y + 12); c.lineTo(9, y + 12); c.quadraticCurveTo(7, y + 25, 0, y + 25); c.quadraticCurveTo(-7, y + 25, -9, y + 12); c.fill(); }
    else if (mood === 'worry') K.oval(c, 0, y + 18, 5, 6, '#8a2f3d');
    else { c.strokeStyle = '#7a3a40'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(0, y + 10, 7, 0.5, 2.64); c.stroke(); }
    if (L.tash) { K.oval(c, -7, y + 12, 9, 4.5, h, -0.2); K.oval(c, 7, y + 12, 9, 4.5, h, 0.2); }
  }
  function hat(c, kind, y) {
    if (kind === 'post') { K.box(c, -31, y - 42, 62, 25, 12); c.fillStyle = '#2f56a8'; c.fill(); K.oval(c, 0, y - 17, 33, 6, '#1d3568'); K.box(c, -31, y - 25, 62, 7, 2); c.fillStyle = '#e8434f'; c.fill(); K.disc(c, 0, y - 30, 6, '#ffd94f'); }
    if (kind === 'straw') { K.oval(c, 0, y - 17, 50, 11, '#c9982f'); K.oval(c, 0, y - 19, 50, 10, '#f0cb62'); K.box(c, -25, y - 45, 50, 28, 13); c.fillStyle = '#f7da84'; c.fill(); K.box(c, -25, y - 27, 50, 8, 2); c.fillStyle = '#d8502f'; c.fill(); }
    if (kind === 'gnome') { c.fillStyle = '#d8383a'; c.beginPath(); c.moveTo(-35, y - 13); c.quadraticCurveTo(-20, y - 40, 8, y - 58); c.quadraticCurveTo(20, y - 40, 35, y - 13); c.quadraticCurveTo(0, y - 25, -35, y - 13); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-19, y - 26); c.quadraticCurveTo(-8, y - 40, 3, y - 47); c.stroke(); K.disc(c, 9, y - 54, 6, '#fff'); }
    if (kind === 'pirate') { c.fillStyle = '#2a2436'; c.beginPath(); c.moveTo(-46, y - 14); c.quadraticCurveTo(-32, y - 50, 0, y - 48); c.quadraticCurveTo(32, y - 50, 46, y - 14); c.quadraticCurveTo(0, y - 30, -46, y - 14); c.fill(); c.strokeStyle = '#ffd94f'; c.lineWidth = 3; c.beginPath(); c.moveTo(-44, y - 16); c.quadraticCurveTo(0, y - 31, 44, y - 16); c.stroke(); K.disc(c, 0, y - 37, 7, '#fff'); K.box(c, -4, y - 33, 8, 6, 2); c.fillStyle = '#fff'; c.fill(); K.disc(c, -2.6, y - 37, 1.9, '#2a2436'); K.disc(c, 2.6, y - 37, 1.9, '#2a2436'); }
    if (kind === 'witch') { K.oval(c, 0, y - 18, 48, 10, '#241a38'); c.fillStyle = '#3f2d66'; c.beginPath(); c.moveTo(-27, y - 20); c.quadraticCurveTo(-12, y - 38, 14, y - 58); c.quadraticCurveTo(16, y - 40, 27, y - 20); c.quadraticCurveTo(0, y - 11, -27, y - 20); c.fill(); c.strokeStyle = '#8fe04a'; c.lineWidth = 6; c.beginPath(); c.moveTo(-23, y - 24); c.quadraticCurveTo(0, y - 16, 24, y - 25); c.stroke(); }
  }
  function helmet(c, y, mood) {
    K.oval(c, 0, y - 42, 8, 17, '#e8434f', 0.3); K.oval(c, 0, y, 36, 35, '#8e99ae'); K.oval(c, 0, y - 3, 34, 32, '#c3ccda'); K.oval(c, -12, y - 17, 11, 7, 'rgba(255,255,255,.6)', -0.5);
    K.box(c, -29, y - 11, 58, 21, 9); c.fillStyle = '#2b3244'; c.fill();
    [-13, 13].forEach(function (x) { if (mood === 'glee') { c.strokeStyle = '#ffe36a'; c.lineWidth = 4; c.beginPath(); c.arc(x, y + 2, 5, 3.4, 6.02); c.stroke(); } else K.disc(c, x, y, mood === 'worry' ? 6.5 : 4.5, '#ffe36a'); });
    c.fillStyle = '#6d778c'; c.fillRect(-2, y - 35, 4, 24); [-12, -4, 4, 12].forEach(function (x) { K.box(c, x - 1.5, y + 15, 3, 10, 1.5); c.fillStyle = '#5f6a80'; c.fill(); });
  }
  function ghost(c, mood) {
    var i, up = mood === 'glee'; K.oval(c, 0, -2, 24, 5, 'rgba(60,30,80,.25)');
    c.fillStyle = '#fff'; [-1, 1].forEach(function (s) { K.oval(c, s * 35, up ? -78 : -48, 9, 15, '#e9e6f6', s * (up ? 0.5 : -0.6)); });
    c.fillStyle = '#fbfaff'; c.beginPath(); c.moveTo(-36, -8); c.quadraticCurveTo(-42, -112, 0, -114); c.quadraticCurveTo(42, -112, 36, -8); for (i = 0; i < 4; i++) c.quadraticCurveTo(27 - i * 18, i & 1 ? 2 : -20, 18 - i * 18, -8); c.fill();
    c.save(); c.clip(); K.oval(c, 30, -40, 14, 70, 'rgba(150,140,200,.22)'); K.box(c, -30, -46, 18, 17, 3); c.fillStyle = '#ffb27a'; c.fill(); c.strokeStyle = '#d5763a'; c.lineWidth = 2; c.setLineDash([4, 3]); c.stroke(); c.setLineDash([]); c.restore();
    [-13, 13].forEach(function (x) { if (up) { c.strokeStyle = '#33263a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(x, -80, 7, 3.4, 6.02); c.stroke(); } else { K.oval(c, x, -82, mood === 'worry' ? 9 : 6.5, mood === 'worry' ? 12 : 9.5, '#33263a'); K.disc(c, x - 2, -86, 2.4, '#fff'); } });
    K.oval(c, -24, -68, 6, 4, 'rgba(240,120,160,.4)'); K.oval(c, 24, -68, 6, 4, 'rgba(240,120,160,.4)');
    if (mood === 'ok') { c.strokeStyle = '#33263a'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(0, -69, 6, 0.4, 2.74); c.stroke(); } else K.oval(c, 0, -62, 7, up ? 9 : 5, '#33263a');
  }
  function animal(c, L, mood) {
    var y = -72, up = mood === 'glee', cat = L.animal === 'cat', i;
    c.lineCap = 'round'; c.strokeStyle = L.fur; c.lineWidth = 9; c.beginPath();
    if (L.animal === 'bunny' || L.animal === 'duck') K.disc(c, 25, -18, 9, L.dark); else { c.moveTo(20, -18); c.quadraticCurveTo(48, -20, 42, up ? -58 : -44); c.stroke(); }
    K.oval(c, 0, -24, 26, 25, L.fur); K.oval(c, 0, -19, 15, 17, L.light);
    [-13, 13].forEach(function (x) { K.oval(c, x, -5, 11, 7, L.light); }); c.strokeStyle = L.fur; c.lineWidth = 10;
    if (up) [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * 18, -34); c.lineTo(s * 33, -52); c.stroke(); K.disc(c, s * 33, -52, 7, L.light); });
    if (L.animal === 'bunny') [-1, 1].forEach(function (s) { var a = s * (mood === 'worry' ? 1.1 : up ? 0.12 : 0.3), x = s * (mood === 'worry' ? 34 : 17); K.oval(c, x, y - (mood === 'worry' ? 26 : 46), 11, 27, L.fur, a); K.oval(c, x, y - (mood === 'worry' ? 26 : 44), 5.5, 19, '#f4a6b6', a); });
    if (L.animal === 'raccoon') [-1, 1].forEach(function (s) { K.disc(c, s * 27, y - 24, 12, L.dark); K.disc(c, s * 27, y - 22, 6.5, L.light); });
    if (L.animal === 'duck') { K.oval(c, -4, y - 34, 5, 12, L.fur, -0.6); K.oval(c, 5, y - 35, 5, 13, L.fur, 0.2); }
    if (cat) [-1, 1].forEach(function (s) { c.fillStyle = L.fur; c.beginPath(); c.moveTo(s * 12, y - 24); c.lineTo(s * 33, y - 44); c.lineTo(s * 36, y - 6); c.fill(); c.fillStyle = '#f4a6a6'; c.beginPath(); c.moveTo(s * 19, y - 24); c.lineTo(s * 30, y - 35); c.lineTo(s * 31, y - 15); c.fill(); });
    if (L.animal === 'bear') [-1, 1].forEach(function (s) { K.disc(c, s * 27, y - 24, 14, L.fur); K.disc(c, s * 27, y - 23, 8, L.light); });
    K.oval(c, 0, y, 37, 32, L.fur);
    if (L.animal === 'duck') { duckFace(c, L, y, mood); return; }
    if (L.animal === 'bunny') { K.oval(c, 0, y - 26, 9, 7, L.fur); K.oval(c, -21, y + 9, 6, 4, 'rgba(240,120,150,.45)'); K.oval(c, 21, y + 9, 6, 4, 'rgba(240,120,150,.45)'); if (!up) { K.box(c, -5, y + 17, 10, 11, 2); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = L.dark; c.lineWidth = 1.5; c.stroke(); } }
    else if (L.animal === 'raccoon') { K.oval(c, 0, y - 13, 30, 7, L.light); K.oval(c, -16, y - 1, 15, 11, L.dark, 0.35); K.oval(c, 16, y - 1, 15, 11, L.dark, -0.35); K.oval(c, 0, y - 20, 5, 13, L.dark); [-14, 14].forEach(function (x) { K.disc(c, x, y - 3, 8.5, L.light); }); }
    else if (L.animal === 'bear') { c.strokeStyle = L.dark; c.lineWidth = 3; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(0, y - 31); c.lineTo(0, y - 12); c.stroke(); c.setLineDash([]); }
    else if (!cat) { [-1, 1].forEach(function (s) { K.oval(c, s * 34, y - 2, 11, 24, L.dark, s * (up ? -0.75 : -0.22)); }); K.oval(c, 14, y - 6, 13, 14, L.dark); }
    else { c.strokeStyle = L.dark; c.lineWidth = 5; [[0, -30, 0, -17], [-11, -28, -9, -18], [11, -28, 9, -18]].forEach(function (l) { c.beginPath(); c.moveTo(l[0], y + l[1]); c.lineTo(l[2], y + l[3]); c.stroke(); }); }
    K.oval(c, 0, y + 14, 20, 13, L.light); eyes(c, y - 3, 14, mood, 6.5);
    K.oval(c, 0, y + 8, cat ? 4 : 7, cat ? 3 : 5, cat ? '#e8747c' : '#33263a');
    if (up) { c.fillStyle = '#8a2f3d'; c.beginPath(); c.arc(0, y + 15, 8, 0, 3.15); c.fill(); K.oval(c, 0, y + 22, 5, 6, '#f08a92'); } else { c.strokeStyle = '#5a3a40'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-8, y + 16); c.quadraticCurveTo(-4, y + 20, 0, y + 13); c.quadraticCurveTo(4, y + 20, 8, y + 16); c.stroke(); }
    if (cat) { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.8; [-1, 1].forEach(function (s) { for (i = 0; i < 2; i++) { c.beginPath(); c.moveTo(s * 20, y + 11 + i * 6); c.lineTo(s * 44, y + 7 + i * 11); c.stroke(); } }); }
    else { K.box(c, -20, y + 27, 40, 8, 4); c.fillStyle = '#e8434f'; c.fill(); K.disc(c, 0, y + 37, 5, '#ffd94f'); }
  }
  function duckFace(c, L, y, mood) {
    eyes(c, y - 4, 15, mood, 6.5); K.oval(c, -23, y + 9, 6, 4, 'rgba(255,120,60,.4)'); K.oval(c, 23, y + 9, 6, 4, 'rgba(255,120,60,.4)');
    if (mood !== 'ok') { K.oval(c, 0, y + 18, 13, 8, '#c65a1a'); K.oval(c, 0, y + 15, 10, 5, '#8a2f3d'); }
    K.oval(c, 0, y + 10, 18, 8, '#f08a2a'); K.oval(c, 0, y + 7, 15, 4, '#ffad5a'); K.disc(c, -4, y + 7, 1.6, '#a84f14'); K.disc(c, 4, y + 7, 1.6, '#a84f14');
    [-1, 1].forEach(function (s) { K.oval(c, s * 24, mood === 'glee' ? -38 : -26, 9, 16, L.dark, s * (mood === 'glee' ? 1.1 : -0.35)); });
  }
  function robot(c, mood) {
    K.oval(c, 0, -10, 46, 17, '#2d3444'); K.oval(c, 0, -20, 46, 22, '#4c566c'); K.oval(c, 0, -25, 44, 21, '#e9eef6'); K.oval(c, 0, -29, 33, 14, '#fff');
    c.strokeStyle = '#4c566c'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -34); c.lineTo(0, -58); c.stroke();
    K.box(c, -31, -100, 62, 44, 16); c.fillStyle = '#4c566c'; c.fill(); K.box(c, -26, -95, 52, 34, 12); c.fillStyle = '#1d2333'; c.fill();
    var g = mood === 'worry' ? '#ff6f6f' : '#6ff0c8'; c.strokeStyle = g; c.lineWidth = 5;
    [-12, 12].forEach(function (x) { if (mood === 'glee') { c.beginPath(); c.arc(x, -78, 6, 3.4, 6.02); c.stroke(); } else { K.box(c, x - 4, -87, 8, mood === 'worry' ? 6 : 13, 3); c.fillStyle = g; c.fill(); } });
    c.beginPath(); if (mood === 'worry') c.arc(0, -64, 6, 3.6, 5.8); else c.arc(0, -72, 6, 0.4, 2.74); c.lineWidth = 3; c.stroke();
    c.strokeStyle = '#4c566c'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -100); c.lineTo(0, -112); c.stroke(); K.disc(c, 0, -114, 5, g);
    [-1, 1].forEach(function (s) { c.strokeStyle = '#4c566c'; c.lineWidth = 7; c.beginPath(); c.moveTo(s * 40, -26); c.lineTo(s * 48, mood === 'glee' ? -52 : -36); c.stroke(); K.disc(c, s * 48, mood === 'glee' ? -55 : -38, 6, '#ffcf4a'); });
  }
  function figure(c, who, mood) { var L = WHO[who]; if (L.animal === 'robot') robot(c, mood); else if (L.animal === 'ghost') ghost(c, mood); else if (L.animal) animal(c, L, mood); else person(c, L, mood); }
  function sprite(who, mood, s) { return K.pic(who + mood, 120, 160, function (d) { d.translate(60, 152); figure(d, who, mood); }, s / 100 * 2.1); }
  // s: size of a cushion; sx, sy: squash
  function put(c, who, mood, x, y, s, sx, sy, turn) {
    var k = s / 100 * 0.94; c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.scale(k * (sx || 1), k * (sy || 1)); c.drawImage(sprite(who, mood, s), -60, -152, 120, 160); c.restore();
  }

  // ---------- the living room, drawn once ----------
  function room(c, w, h, line, u, place) {
    if (place === 'garden') garden(c, w, line, u); else if (place === 'attic') attic(c, w, line, u); else living(c, w, line, u);
    glow(c, w, line, u, place === 'garden' ? 1.1 : 2.2); lava(c, w, h, line, u);
    if (place === 'garden') { for (var x = -u * 0.1, i = 0; x < w; x += u * 0.16, i++) { c.fillStyle = i & 1 ? '#3f8a4a' : '#2f6f45'; c.beginPath(); c.moveTo(x, line + 2); c.lineTo(x + u * (0.02 + rnd(i) * 0.1), line - u * (0.2 + rnd(i + 40) * 0.16)); c.lineTo(x + u * 0.16, line + 2); c.fill(); } }
    else { c.fillStyle = place === 'attic' ? '#4a2c1c' : '#6a3a28'; c.fillRect(0, line - u * 0.14, w, u * 0.14); }
    c.fillStyle = '#ffe28a'; c.fillRect(0, line, w, 4);
  }
  function glow(c, w, line, u, up) { var g = c.createLinearGradient(0, line - u * up, 0, line); g.addColorStop(0, 'rgba(255,120,30,0)'); g.addColorStop(1, 'rgba(255,120,30,.5)'); c.fillStyle = g; c.fillRect(0, line - u * up, w, u * up); }
  // Out in the garden at dusk: a fence, a tree house and a string of lanterns.
  function garden(c, w, line, u) {
    var i, x, g = c.createLinearGradient(0, 0, 0, line), m = w / 2; g.addColorStop(0, '#2c3f7a'); g.addColorStop(0.6, '#8a5a9a'); g.addColorStop(1, '#f0906a'); c.fillStyle = g; c.fillRect(0, 0, w, line);
    for (i = 0; i < w / 14; i++) K.disc(c, rnd(i + 60) * w, rnd(i + 90) * line * 0.5, 0.8 + rnd(i) * 1.1, 'rgba(255,255,255,.8)');
    x = Math.max(u * 0.8, m - u * 2.6); K.disc(c, x, line - u * 1.95, u * 0.34, '#fff3c4'); K.disc(c, x + u * 0.13, line - u * 2.02, u * 0.29, '#4a4a88');
    for (i = -1; i < w / u + 1; i++) K.oval(c, i * u * 1.1, line - u * 0.6, u * (0.7 + rnd(i + 5) * 0.4), u * (0.7 + rnd(i + 9) * 0.45), i & 1 ? '#33527a' : '#3d5f80');
    for (i = 0, x = 0; x < w; x += u * 0.36, i++) { K.box(c, x + 1, line - u * 0.95, u * 0.31, u, [u * 0.14, u * 0.14, 0, 0]); c.fillStyle = i & 1 ? '#a8714c' : '#b87f58'; c.fill(); }
    c.fillStyle = '#8f5c3c'; c.fillRect(0, line - u * 0.68, w, u * 0.1);
    var t = Math.min(w - u * 1.2, m + u * 2.3); c.fillStyle = '#6a4430'; c.fillRect(t - u * 0.2, line - u * 1.5, u * 0.4, u * 1.5);
    [[-0.75, -1.75, 0.62], [0.75, -1.8, 0.62], [0, -2.25, 0.8], [-0.4, -1.5, 0.5], [0.45, -1.5, 0.5]].forEach(function (b) { K.disc(c, t + b[0] * u, line + b[1] * u, b[2] * u, '#3f8a55'); }); [[-0.7, -1.95, 0.4], [0.1, -2.5, 0.45], [0.8, -2, 0.35]].forEach(function (b) { K.disc(c, t + b[0] * u, line + b[1] * u, b[2] * u, '#57a868'); });
    K.box(c, t - u * 0.55, line - u * 2.05, u * 1.1, u * 0.8, 5); c.fillStyle = '#c98a5a'; c.fill(); c.fillStyle = '#d8502f'; c.beginPath(); c.moveTo(t - u * 0.72, line - u * 2); c.lineTo(t, line - u * 2.55); c.lineTo(t + u * 0.72, line - u * 2); c.fill(); K.box(c, t - u * 0.18, line - u * 1.85, u * 0.36, u * 0.36, 4); c.fillStyle = '#ffe9a0'; c.fill();
    c.strokeStyle = '#3a2a4a'; c.lineWidth = 2; for (i = 0; i * u * 2.2 < w; i++) { var a = i * u * 2.2, y0 = Math.max(60, line - u * 1.7); c.beginPath(); c.moveTo(a, y0); c.quadraticCurveTo(a + u * 1.1, y0 + u * 0.7, a + u * 2.2, y0); c.stroke(); [0.25, 0.5, 0.75].forEach(function (k, n) { var lx = a + u * 2.2 * k, ly = y0 + u * 0.7 * 2 * k * (1 - k); K.disc(c, lx, ly + u * 0.1, u * 0.2, 'rgba(255,220,120,.22)'); K.oval(c, lx, ly + u * 0.1, u * 0.1, u * 0.12, SOFT[(i * 3 + n) % 6][0]); }); }
  }
  // Up in the attic: beams, a round window, and everything the family forgot.
  function attic(c, w, line, u) {
    var i, m = w / 2, y; c.fillStyle = '#6b4a3a'; c.fillRect(0, 0, w, line); for (i = 0, y = 0; y < line; y += u * 0.36, i++) { c.fillStyle = i & 1 ? '#74513f' : '#6b4a3a'; c.fillRect(0, y, w, u * 0.34); c.fillStyle = 'rgba(40,20,20,.3)'; c.fillRect(0, y + u * 0.34, w, 2); }
    K.disc(c, m, line - u * 1.6, u * 0.88, '#4a2c1c'); K.disc(c, m, line - u * 1.6, u * 0.75, '#2c3a70'); K.disc(c, m + u * 0.25, line - u * 1.85, u * 0.2, '#fff3c4'); [[-0.4, -1.9], [-0.15, -1.3], [0.4, -1.35], [-0.5, -1.5]].forEach(function (p) { K.disc(c, m + p[0] * u, line + p[1] * u, 1.8, '#fff'); });
    c.fillStyle = '#4a2c1c'; c.fillRect(m - u * 0.04, line - u * 2.35, u * 0.08, u * 1.5); c.fillRect(m - u * 0.75, line - u * 1.64, u * 1.5, u * 0.08);
    c.strokeStyle = '#4f3022'; c.lineWidth = u * 0.26; c.lineCap = 'butt'; [-1, 1].forEach(function (s) { for (var k = 1.7; k * u < m + u * 2; k += 2.6) { c.beginPath(); c.moveTo(m + s * u * k, line); c.lineTo(m + s * u * (k - 0.9), 0); c.stroke(); } });
    // boxes, a trunk, a rocking horse's cousin and a lampshade
    var l = Math.max(u * 0.15, m - u * 3.1), r = Math.min(w - u * 1.75, m + u * 1.5);
    K.box(c, l, line - u * 0.8, u * 1.15, u * 0.8, 4); c.fillStyle = '#c99a62'; c.fill(); c.fillStyle = '#e6c08a'; c.fillRect(l + u * 0.47, line - u * 0.8, u * 0.2, u * 0.8); K.box(c, l + u * 0.15, line - u * 1.35, u * 0.8, u * 0.56, 4); c.fillStyle = '#b5834e'; c.fill(); c.fillStyle = '#dcb27a'; c.fillRect(l + u * 0.47, line - u * 1.35, u * 0.14, u * 0.56);
    K.box(c, r, line - u * 0.95, u * 1.6, u * 0.95, [u * 0.35, u * 0.35, 0, 0]); c.fillStyle = '#8a3f3a'; c.fill(); c.fillStyle = '#d9a441'; [0.18, 1.3].forEach(function (k) { c.fillRect(r + u * k, line - u * 0.95, u * 0.12, u * 0.95); }); c.fillRect(r, line - u * 0.58, u * 1.6, u * 0.07); K.box(c, r + u * 0.68, line - u * 0.66, u * 0.24, u * 0.26, 4); c.fillStyle = '#ffd94f'; c.fill();
    c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = 1.4; [0, w].forEach(function (x0) { var s = x0 ? -1 : 1; for (i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + s * u * (1.5 - i * 0.35), u * (0.25 + i * 0.4)); c.stroke(); } for (var k = 1; k < 4; k++) { c.beginPath(); c.moveTo(x0 + s * u * 0.45 * k, u * 0.07 * k); c.quadraticCurveTo(x0 + s * u * 0.25 * k, u * 0.25 * k, x0 + s * u * 0.12 * k, u * 0.42 * k); c.stroke(); } });
  }
  function living(c, w, line, u) {
    var i, x, y;
    c.fillStyle = '#8f5a9e'; c.fillRect(0, 0, w, line); c.fillStyle = '#985fa8'; for (x = 0; x < w; x += u * 0.9) c.fillRect(x, 0, u * 0.45, line);
    c.fillStyle = 'rgba(255,230,255,.16)'; for (i = 0; i * u * 0.9 < w; i++) for (y = u * 0.3; y < line; y += u * 0.8) K.disc(c, i * u * 0.9 + u * 0.67, y + (i & 1) * u * 0.4, u * 0.05, 'rgba(255,230,255,.25)');
    // window, picture, lamp: behind the players, so they stay calm in colour
    var m = w / 2, wx = Math.max(u * 0.4, m - u * 3.4), wy = Math.max(u * 0.35, line - u * 2.55), ws = u * 1.55;
    K.box(c, wx - 6, wy - 6, ws + 12, ws + 12, 12); c.fillStyle = '#fff2dc'; c.fill(); K.box(c, wx, wy, ws, ws, 8); c.fillStyle = '#2c3566'; c.fill(); K.disc(c, wx + ws * 0.68, wy + ws * 0.32, ws * 0.15, '#fff3c4'); [[0.2, 0.25], [0.35, 0.6], [0.8, 0.7], [0.15, 0.8]].forEach(function (p) { K.disc(c, wx + ws * p[0], wy + ws * p[1], 2, '#fff'); });
    c.fillStyle = '#fff2dc'; c.fillRect(wx + ws / 2 - 3, wy, 6, ws); c.fillRect(wx, wy + ws / 2 - 3, ws, 6);
    var px = Math.min(w - u * 2, m + u * 1.9); K.box(c, px, wy + u * 0.05, u * 1.5, u * 1.15, 8); c.fillStyle = '#d9a441'; c.fill(); K.box(c, px + 7, wy + u * 0.05 + 7, u * 1.5 - 14, u * 1.15 - 14, 4); c.fillStyle = '#bfe6fb'; c.fill();
    c.save(); K.box(c, px + 7, wy + u * 0.05 + 7, u * 1.5 - 14, u * 1.15 - 14, 4); c.clip(); K.oval(c, px + u * 0.5, wy + u * 1.25, u * 0.7, u * 0.5, '#6cbf6a'); K.oval(c, px + u * 1.2, wy + u * 1.3, u * 0.7, u * 0.45, '#57a85c'); K.disc(c, px + u * 1.1, wy + u * 0.4, u * 0.13, '#ffd94f'); c.restore();
    if (w > u * 13) [[m - u * 7.4, 0], [m + u * 6.2, 1]].forEach(function (b) {       // bookcases on a wide screen
      var bw = u * 2.4, bh = Math.min(line - 10, u * 3.6), by = line - bh; K.box(c, b[0], by, bw, bh + 10, 8); c.fillStyle = '#5c3226'; c.fill();
      for (var s = 0; s < 3; s++) { var sy = by + 8 + s * bh / 3; c.fillStyle = '#3f2019'; c.fillRect(b[0] + 8, sy, bw - 16, bh / 3 - 12); for (var q = 0, bx = b[0] + 10; bx < b[0] + bw - 24; q++) { var tw = 9 + rnd(q + s * 20 + b[1] * 90) * 10, th = (bh / 3 - 16) * (0.65 + rnd(q * 3 + s + b[1]) * 0.35); c.fillStyle = SOFT[(q + s) % 6][1]; c.fillRect(bx, sy + bh / 3 - 12 - th, tw, th); bx += tw + 2; } }
    });
  }
  function lava(c, w, h, line, u) {
    var i, x, y, g = c.createLinearGradient(0, line, 0, h); g.addColorStop(0, '#ffb52e'); g.addColorStop(0.25, '#ff7a22'); g.addColorStop(0.7, '#f0451f'); g.addColorStop(1, '#c72a1c'); c.fillStyle = g; c.fillRect(0, line, w, h - line);
    c.lineCap = 'round';
    for (i = 0; i < 90; i++) { x = rnd(i) * w; y = line + 10 + Math.pow(rnd(i + 300), 1.3) * (h - line); var k = 0.4 + (y - line) / (h - line); K.oval(c, x, y, u * (0.4 + rnd(i + 7)) * k, u * (0.09 + rnd(i + 17) * 0.13) * k, i % 3 ? 'rgba(255,190,60,.38)' : 'rgba(150,20,20,.22)'); }
  }
  root.Draw = { SOFT: SOFT, tile: tile, ring: ring, put: put, sprite: sprite, room: room, rnd: rnd };
})(window);
