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
  function tile(c, kind, n, x, y, s, turn, scale) {
    var key = kind === 1 ? 'soft' + n : kind === 2 ? 'chair' : 'jump', p = K.pic(key, 120, 124, function (d) { d.translate(60, 68); if (kind === 1) cushion(d, n); else if (kind === 2) chair(d); else trampoline(d); }, s / 100 * 2.1), k = s / 100 * (scale || 1);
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
    robot:   { animal: 'robot' }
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
    K.oval(c, -21, y + 11, 6.5, 4.5, 'rgba(240,90,90,.35)'); K.oval(c, 21, y + 11, 6.5, 4.5, 'rgba(240,90,90,.35)');
    eyes(c, y + 1, 13, mood, 6);
    if (L.specs) { c.strokeStyle = '#5a4a5a'; c.lineWidth = 2.5; c.beginPath(); c.arc(-13, y + 1, 10.5, 0, 7); c.stroke(); c.beginPath(); c.arc(13, y + 1, 10.5, 0, 7); c.stroke(); }
    if (L.phones) { c.strokeStyle = '#ff6f91'; c.lineWidth = 5; c.beginPath(); c.arc(0, y - 2, 37, 3.35, 6.07); c.stroke(); K.box(c, -43, y - 5, 13, 22, 6); c.fillStyle = '#ff6f91'; c.fill(); K.box(c, 30, y - 5, 13, 22, 6); c.fill(); }
    if (up) { c.fillStyle = '#8a2f3d'; c.beginPath(); c.moveTo(-9, y + 12); c.lineTo(9, y + 12); c.quadraticCurveTo(7, y + 25, 0, y + 25); c.quadraticCurveTo(-7, y + 25, -9, y + 12); c.fill(); }
    else if (mood === 'worry') K.oval(c, 0, y + 18, 5, 6, '#8a2f3d');
    else { c.strokeStyle = '#7a3a40'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(0, y + 10, 7, 0.5, 2.64); c.stroke(); }
    if (L.tash) { K.oval(c, -7, y + 12, 9, 4.5, h, -0.2); K.oval(c, 7, y + 12, 9, 4.5, h, 0.2); }
  }
  function animal(c, L, mood) {
    var y = -72, up = mood === 'glee', cat = L.animal === 'cat', i;
    c.lineCap = 'round'; c.strokeStyle = L.fur; c.lineWidth = 9; c.beginPath(); c.moveTo(20, -18); c.quadraticCurveTo(48, -20, 42, up ? -58 : -44); c.stroke();
    K.oval(c, 0, -24, 26, 25, L.fur); K.oval(c, 0, -19, 15, 17, L.light);
    [-13, 13].forEach(function (x) { K.oval(c, x, -5, 11, 7, L.light); }); c.strokeStyle = L.fur; c.lineWidth = 10;
    if (up) [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * 18, -34); c.lineTo(s * 33, -52); c.stroke(); K.disc(c, s * 33, -52, 7, L.light); });
    if (cat) [-1, 1].forEach(function (s) { c.fillStyle = L.fur; c.beginPath(); c.moveTo(s * 12, y - 24); c.lineTo(s * 33, y - 44); c.lineTo(s * 36, y - 6); c.fill(); c.fillStyle = '#f4a6a6'; c.beginPath(); c.moveTo(s * 19, y - 24); c.lineTo(s * 30, y - 35); c.lineTo(s * 31, y - 15); c.fill(); });
    if (L.animal === 'bear') [-1, 1].forEach(function (s) { K.disc(c, s * 27, y - 24, 14, L.fur); K.disc(c, s * 27, y - 23, 8, L.light); });
    K.oval(c, 0, y, 37, 32, L.fur);
    if (L.animal === 'bear') { c.strokeStyle = L.dark; c.lineWidth = 3; c.setLineDash([5, 5]); c.beginPath(); c.moveTo(0, y - 31); c.lineTo(0, y - 12); c.stroke(); c.setLineDash([]); }
    else if (!cat) { [-1, 1].forEach(function (s) { K.oval(c, s * 34, y - 2, 11, 24, L.dark, s * (up ? -0.75 : -0.22)); }); K.oval(c, 14, y - 6, 13, 14, L.dark); }
    else { c.strokeStyle = L.dark; c.lineWidth = 5; [[0, -30, 0, -17], [-11, -28, -9, -18], [11, -28, 9, -18]].forEach(function (l) { c.beginPath(); c.moveTo(l[0], y + l[1]); c.lineTo(l[2], y + l[3]); c.stroke(); }); }
    K.oval(c, 0, y + 14, 20, 13, L.light); eyes(c, y - 3, 14, mood, 6.5);
    K.oval(c, 0, y + 8, cat ? 4 : 7, cat ? 3 : 5, cat ? '#e8747c' : '#33263a');
    if (up) { c.fillStyle = '#8a2f3d'; c.beginPath(); c.arc(0, y + 15, 8, 0, 3.15); c.fill(); K.oval(c, 0, y + 22, 5, 6, '#f08a92'); } else { c.strokeStyle = '#5a3a40'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-8, y + 16); c.quadraticCurveTo(-4, y + 20, 0, y + 13); c.quadraticCurveTo(4, y + 20, 8, y + 16); c.stroke(); }
    if (cat) { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.8; [-1, 1].forEach(function (s) { for (i = 0; i < 2; i++) { c.beginPath(); c.moveTo(s * 20, y + 11 + i * 6); c.lineTo(s * 44, y + 7 + i * 11); c.stroke(); } }); }
    else { K.box(c, -20, y + 27, 40, 8, 4); c.fillStyle = '#e8434f'; c.fill(); K.disc(c, 0, y + 37, 5, '#ffd94f'); }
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
  function figure(c, who, mood) { var L = WHO[who]; if (L.animal === 'robot') robot(c, mood); else if (L.animal) animal(c, L, mood); else person(c, L, mood); }
  function sprite(who, mood, s) { return K.pic(who + mood, 120, 160, function (d) { d.translate(60, 152); figure(d, who, mood); }, s / 100 * 2.1); }
  // s: size of a cushion; sx, sy: squash
  function put(c, who, mood, x, y, s, sx, sy, turn) {
    var k = s / 100 * 0.94; c.save(); c.translate(x, y); if (turn) c.rotate(turn); c.scale(k * (sx || 1), k * (sy || 1)); c.drawImage(sprite(who, mood, s), -60, -152, 120, 160); c.restore();
  }

  // ---------- the living room, drawn once ----------
  function room(c, w, h, line, u) {
    var i, x, y, g;
    c.fillStyle = '#8f5a9e'; c.fillRect(0, 0, w, line); c.fillStyle = '#985fa8'; for (x = 0; x < w; x += u * 0.9) c.fillRect(x, 0, u * 0.45, line);
    c.fillStyle = 'rgba(255,230,255,.16)'; for (i = 0; i * u * 0.9 < w; i++) for (y = u * 0.3; y < line; y += u * 0.8) K.disc(c, i * u * 0.9 + u * 0.67, y + (i & 1) * u * 0.4, u * 0.05, 'rgba(255,230,255,.25)');
    g = c.createLinearGradient(0, line - u * 2.2, 0, line); g.addColorStop(0, 'rgba(255,120,30,0)'); g.addColorStop(1, 'rgba(255,120,30,.6)'); c.fillStyle = g; c.fillRect(0, line - u * 2.2, w, u * 2.2);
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
    // the lava
    g = c.createLinearGradient(0, line, 0, h); g.addColorStop(0, '#ffb52e'); g.addColorStop(0.25, '#ff7a22'); g.addColorStop(0.7, '#f0451f'); g.addColorStop(1, '#c72a1c'); c.fillStyle = g; c.fillRect(0, line, w, h - line);
    c.lineCap = 'round';
    for (i = 0; i < 90; i++) { x = rnd(i) * w; y = line + 10 + Math.pow(rnd(i + 300), 1.3) * (h - line); var k = 0.4 + (y - line) / (h - line); K.oval(c, x, y, u * (0.4 + rnd(i + 7)) * k, u * (0.09 + rnd(i + 17) * 0.13) * k, i % 3 ? 'rgba(255,190,60,.38)' : 'rgba(150,20,20,.22)'); }
    c.fillStyle = '#6a3a28'; c.fillRect(0, line - u * 0.14, w, u * 0.14); c.fillStyle = '#ffe28a'; c.fillRect(0, line, w, 4);
  }
  root.Draw = { SOFT: SOFT, tile: tile, ring: ring, put: put, sprite: sprite, room: room, rnd: rnd };
})(window);
