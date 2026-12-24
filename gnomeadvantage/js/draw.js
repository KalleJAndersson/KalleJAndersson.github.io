/* Gnome Advantage: how everything looks, and where a place in the garden is on the screen.
 * view: { x, y, k } made by game.js; Draw.spot(view, X, Y, Z) gives { x, y, s } (s: pixels per metre there). */
(function (root) {
  'use strict';
  var R = root.Rules, K = root.PlayKit, D = K.disc, O = K.oval;
  function P(c, d, fill, line, w) { var p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (line) { c.strokeStyle = line; c.lineWidth = w || 2; c.lineCap = c.lineJoin = 'round'; c.stroke(p); } }
  function B(c, x, y, w, h, r, color) { K.box(c, x, y, w, h, r); c.fillStyle = color; c.fill(); }
  function rnd(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function lin(c, y0, y1, list) { var g = c.createLinearGradient(0, y0, 0, y1); list.forEach(function (k, i) { g.addColorStop(i / (list.length - 1), k); }); return g; }
  function both(f) { f(-1); f(1); }
  // Draws a picture with its foot (bottom middle) at x, y.
  function stand(c, p, x, y, k, rot, sx) { var w = p.width / 2 * k, h = p.height / 2 * k; c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (sx) c.scale(sx, 1); c.drawImage(p, -w / 2, -h, w, h); c.restore(); }

  // ---------- the eye: behind the ball and a bit up ----------
  var BACK = 13.85, NEAR = (R.DEEP + BACK) / BACK;
  function view(w, h) {
    var W = Math.min(w, h * 0.64), goalS = W * 0.83 / (2 * R.GOAL), f = goalS * (R.DEEP + BACK), goalY = h * 0.415, ballY = h * 0.83, up = (ballY - goalY) / (goalS * NEAR - goalS);
    return { w: w, h: h, W: W, cx: w / 2, f: f, up: up, sky: goalY - up * goalS, goalS: goalS, goalY: goalY };
  }
  function spot(v, X, Y, Z) { var s = v.f / (Z + BACK); return { x: v.cx + X * s, y: v.sky + (v.up - Y) * s, s: s }; }
  // The other way for the goal line: a point on the screen to metres.
  function aimAt(v, x, y) { return { x: (x - v.cx) / v.goalS, y: v.up - (y - v.sky) / v.goalS }; }

  var LANDS = [
    { sky: ['#6fcaf4', '#c4eefb'], hedge: ['#3f9a4c', '#4fb058', '#6cc566'], grass: ['#74cc5e', '#66be54'], house: ['#fff1d6', '#e9d3ac', '#d9563f', '#b8432f'], sun: '#fff6c4', bed: ['#ff6b8f', '#ffd94f', '#fff', '#a98be8'] },
    { sky: ['#8fd9e8', '#e2f8ea'], hedge: ['#2f8a62', '#40a074', '#6abf8c'], grass: ['#8bd36a', '#7cc65e'], house: ['#cfe6f7', '#aac9e2', '#5a6f9e', '#465a86'], sun: '#fff', bed: ['#ff9a4f', '#fff', '#ffd94f', '#ff6b5e'] },
    { sky: ['#ffb98a', '#ffe9bd'], hedge: ['#6f9a3c', '#86b048', '#a9c85c'], grass: ['#a5cf5a', '#98c250'], house: ['#ffdcc9', '#eebfa5', '#8f5a9e', '#744684'], sun: '#fff3b8', bed: ['#e8505b', '#ffd94f', '#fff', '#ff9ac2'] },
    { sky: ['#f0885e', '#ffd9a0'], hedge: ['#c2662f', '#d98236', '#efa548'], grass: ['#cdb755', '#c0a94a'], house: ['#f3e2c4', '#d9c29c', '#6b8f5a', '#547346'], sun: '#fff0b0', bed: ['#e2542f', '#f8b13f', '#fff1c4', '#a8433a'] },
    { sky: ['#1a1f52', '#4a4a94'], hedge: ['#1f4a5c', '#28596b', '#35707f'], grass: ['#3a7a72', '#336e68'], house: ['#5a5a94', '#48487c', '#3a3264', '#2c264e'], sun: '#fdf4d0', bed: ['#bfe8ff', '#d9b8ff', '#fff3a8', '#ff9ac2'], night: true }
  ];

  function hedge(c, x0, x1, y, h, col, seed) {
    var i, n = Math.ceil((x1 - x0) / (h * 0.22)); c.fillStyle = col[0]; c.fillRect(x0, y - h * 0.86, x1 - x0, h * 0.86);
    for (i = 0; i <= n; i++) D(c, x0 + i * h * 0.22, y - h * 0.82 + rnd(seed + i) * h * 0.08, h * (0.14 + rnd(seed + i + 9) * 0.06), col[0]);
    for (i = 0; i < n * 6; i++) D(c, x0 + rnd(seed + i + 50) * (x1 - x0), y - rnd(seed + i + 350) * h * 0.92, h * (0.04 + rnd(i) * 0.06), col[1 + i % 2]);
  }
  function house(c, x, y, s, L) {
    c.save(); c.translate(x, y); c.scale(s, s);
    B(c, -62, -92, 124, 92, 4, L.house[0]); B(c, -62, -92, 22, 92, 4, L.house[1]); P(c, 'M-78 -88 L0 -146 L78 -88Z', L.house[2]); P(c, 'M-78 -88 L0 -146 L0 -132 L-60 -88Z', L.house[3]); B(c, 32, -146, 16, 40, 2, L.house[1]); B(c, 29, -150, 22, 8, 2, L.house[3]);
    var glow = L.night ? '#ffe28a' : '#bfe6f7';
    [[-34, -62], [34, -62]].forEach(function (q) { B(c, q[0] - 15, q[1] - 15, 30, 32, 4, '#fff'); B(c, q[0] - 12, q[1] - 12, 24, 26, 2, glow); c.fillStyle = '#fff'; c.fillRect(q[0] - 1.2, q[1] - 12, 2.4, 26); c.fillRect(q[0] - 12, q[1], 24, 2.4); B(c, q[0] - 17, q[1] + 16, 34, 7, 2, L.house[3]); for (var i = 0; i < 5; i++) D(c, q[0] - 13 + i * 6.5, q[1] + 14, 4.2, L.bed[i % 4]); });
    D(c, 0, -112, 9, '#fff'); D(c, 0, -112, 6.5, glow); c.restore();
  }
  function flowers(c, x, y, s, L, i) { var k; c.strokeStyle = L.hedge[0]; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s * 0.34); c.stroke(); for (k = 0; k < 6; k++) D(c, x + Math.cos(k * 1.05) * s * 0.1, y - s * 0.38 + Math.sin(k * 1.05) * s * 0.1, s * 0.075, L.bed[i % 4]); D(c, x, y - s * 0.38, s * 0.065, i % 4 === 1 ? '#c97f2a' : '#ffd23f'); }
  function backdrop(c, v, land) {
    var L = LANDS[land], w = v.w, h = v.h, i, x, y, a, b, back = spot(v, 0, 0, 23), hs = back.s, sunX = v.cx + v.W * 0.33;
    c.fillStyle = lin(c, 0, back.y, L.sky); c.fillRect(0, 0, w, h);
    if (L.night) { for (i = 0; i < 70; i++) { c.globalAlpha = 0.3 + rnd(i) * 0.7; D(c, rnd(i + 7) * w, rnd(i + 107) * back.y, 0.7 + rnd(i + 9) * 1.2, '#fff'); } c.globalAlpha = 1; }
    D(c, sunX, h * 0.115, v.W * 0.12, L.night ? 'rgba(255,250,220,.1)' : 'rgba(255,255,230,.3)'); D(c, sunX, h * 0.115, v.W * 0.075, L.sun);
    if (!L.night) for (i = 0; i < 3 + w / 350; i++) { x = rnd(i + 33) * w; y = h * (0.09 + rnd(i + 53) * 0.12); var q = 11 + rnd(i) * 12; c.globalAlpha = 0.8; [[-1.1, 0.15, 0.7], [0, -0.2, 1], [1.05, 0.1, 0.75], [0, 0.35, 0.8], [0.6, 0.35, 0.6], [-0.7, 0.38, 0.55]].forEach(function (k) { D(c, x + k[0] * q, y + k[1] * q, k[2] * q, '#fff'); }); c.globalAlpha = 1; }
    for (i = 0; i < w / 60 + 1; i++) { x = i * 66 + rnd(i) * 30; y = back.y - hs * 2.4; D(c, x, y - rnd(i + 5) * 26, 34 + rnd(i + 15) * 20, L.hedge[0]); D(c, x - 8, y - 10 - rnd(i + 5) * 26, 20 + rnd(i + 15) * 12, L.hedge[1]); }
    house(c, v.cx - v.W * 0.25, back.y - hs * 1.5, v.W / 330, L); if (w > v.W * 1.7) { house(c, v.cx + v.W * 1.0, back.y - hs * 1.5, v.W / 330, L); house(c, v.cx - v.W * 1.15, back.y - hs * 1.5, v.W / 350, L); }
    hedge(c, 0, w, back.y, hs * 3.1, L.hedge, 5);
    // the lawn, mown in stripes that get wider towards us
    for (i = 23; i > -14; i--) { a = spot(v, 0, 0, i); b = i > -13 ? spot(v, 0, 0, i - 1).y : h; c.fillStyle = L.grass[((i % 4) + 4) % 4 < 2 ? 0 : 1]; if (a.y < h) c.fillRect(0, a.y - 0.5, w, Math.min(h, b) - a.y + 1); }
    c.strokeStyle = 'rgba(255,255,255,.2)'; for (i = 0; i < 150; i++) { a = spot(v, (rnd(i) - 0.5) * 2 * w / v.goalS, 0, 22 - rnd(i + 200) * 32); if (a.y > h) continue; c.lineWidth = a.s * 0.02; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(a.x + a.s * 0.03, a.y - a.s * 0.09); c.stroke(); }
    // chalk: the goal line and the box
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineCap = 'butt'; line(c, v, -9, R.DEEP, 9, R.DEEP, 0.09); line(c, v, -5, R.DEEP, -5, 12.6, 0.09); line(c, v, 5, R.DEEP, 5, 12.6, 0.09); line(c, v, -5, 12.6, 5, 12.6, 0.09);
    // daisies in the grass, and flower beds along both sides, far ones first
    for (i = 0; i < 60; i++) { a = spot(v, (rnd(i + 3) - 0.5) * w / v.goalS * 1.05, 0, 17 - rnd(i + 90) * 26); if (a.y > h || Math.abs(a.x - v.cx) < a.s * 1.9 && a.y > h * 0.75) continue; for (x = 0; x < 5; x++) D(c, a.x + Math.cos(x * 1.257) * a.s * 0.045, a.y + Math.sin(x * 1.257) * a.s * 0.03, a.s * 0.03, i % 4 ? 'rgba(255,255,255,.9)' : L.bed[1]); D(c, a.x, a.y, a.s * 0.026, i % 4 ? '#ffcf4a' : '#fff'); }
    for (i = 0; i < 46; i++) both(function (m) { var z = 21 - i * 0.68, p = spot(v, 0, 0, z), side = Math.max(R.GOAL + 0.75, Math.min(6.4, w / 2 / p.s - 0.12)); if (z < 13 && z > 3 && i % 3) return; p = spot(v, m * (side - rnd(i + (m > 0 ? 7 : 3)) * 0.25), 0, z); if (p.y < h + 80) { O(c, p.x, p.y, p.s * 0.42, p.s * 0.13, 'rgba(30,60,30,.22)'); O(c, p.x + m * p.s * 0.1, p.y - p.s * 0.1, p.s * 0.3, p.s * 0.17, L.hedge[1]); flowers(c, p.x, p.y, p.s * (0.95 + rnd(i) * 0.5), L, i + (m > 0 ? 1 : 0)); flowers(c, p.x + m * p.s * 0.26, p.y + p.s * 0.06, p.s * 0.85, L, i + 2); } });
    if (w > v.W * 1.5) for (i = 0; i < 9; i++) both(function (m) { var p = spot(v, m * (11 + rnd(i + (m > 0 ? 70 : 30)) * 8), 0, 20 - i * 3), r = p.s * (0.9 + rnd(i) * 0.6); O(c, p.x, p.y, r * 1.1, r * 0.3, 'rgba(20,60,30,.2)'); D(c, p.x, p.y - r * 0.8, r, L.hedge[0]); D(c, p.x - r * 0.2, p.y - r, r * 0.7, L.hedge[1]); D(c, p.x - r * 0.35, p.y - r * 1.2, r * 0.35, L.hedge[2]); });
    goal(c, v);
  }
  function line(c, v, x0, z0, x1, z1, wide) { var a = spot(v, x0, 0, z0), b = spot(v, x1, 0, z1); c.lineWidth = wide * (a.s + b.s) / 2; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
  function goal(c, v) {
    var a = spot(v, -R.GOAL, 0, R.DEEP), b = spot(v, R.GOAL, R.BAR, R.DEEP), e = spot(v, -R.GOAL + 0.15, 0, R.DEEP + 1.7), f = spot(v, R.GOAL - 0.15, R.BAR - 0.35, R.DEEP + 1.4), i, k;
    c.fillStyle = 'rgba(20,50,40,.2)'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, a.y); c.lineTo(f.x, e.y); c.lineTo(e.x, e.y); c.fill(); c.fillRect(a.x, b.y, b.x - a.x, a.y - b.y);
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.beginPath();
    for (i = 0; i <= 24; i++) { k = i / 24; c.moveTo(a.x + (b.x - a.x) * k, b.y); c.lineTo(e.x + (f.x - e.x) * k, f.y); c.lineTo(e.x + (f.x - e.x) * k, e.y); }
    for (i = 0; i <= 9; i++) { k = f.y + (e.y - f.y) * i / 9; c.moveTo(e.x, k); c.lineTo(f.x, k); var q = b.y + (a.y - b.y) * i / 9; c.moveTo(a.x, q); c.lineTo(e.x, k); c.moveTo(b.x, q); c.lineTo(f.x, k); }
    c.stroke();
    var t = Math.max(4, a.s * 0.13); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(20,40,50,.25)'; c.lineWidth = t; c.beginPath(); c.moveTo(a.x + 3, a.y + 1); c.lineTo(a.x + 3, b.y + 3); c.lineTo(b.x + 3, b.y + 3); c.lineTo(b.x + 3, a.y + 1); c.stroke();
    c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(a.x, b.y); c.lineTo(b.x, b.y); c.lineTo(b.x, a.y); c.stroke(); c.strokeStyle = '#d5dfe8'; c.lineWidth = t * 0.3; c.beginPath(); c.moveTo(a.x + t * 0.3, a.y); c.lineTo(a.x + t * 0.3, b.y + t * 0.3); c.lineTo(b.x - t * 0.3, b.y + t * 0.3); c.stroke();
  }

  // ---------- the gnomes. 100 px per metre in these pictures, foot at the bottom ----------
  var COATS = [['#3f7fd0', '#2f63a8', '#e8443c', '#b92f2b'], ['#e8443c', '#b92f2b', '#3f9a4c', '#2c7538'], ['#4aa85a', '#35824a', '#f0a02e', '#c97a1c'], ['#8f62c4', '#6f479e', '#2f9fb8', '#227a90'], ['#f0a02e', '#c97a1c', '#d8487c', '#a93260']];
  // mood: 0 calm, 1 worried (the ball is coming), 2 hit, 3 glad
  function gnome(kind, who, mood) {
    var C = COATS[who % COATS.length], tall = kind === 't', wide = kind === 'w', hat = tall ? 146 : 62, H = 78 + hat + 14, W = wide ? 190 : 110;
    return K.pic('gn' + kind + who % 5 + mood, W, H, function (c) {
      c.translate(W / 2, H);
      if (!wide) { O(c, -13, -5, 13, 7, '#4a3328'); O(c, 13, -5, 13, 7, '#4a3328'); O(c, -13, -7, 10, 4, '#6b4c3a'); O(c, 13, -7, 10, 4, '#6b4c3a'); }
      P(c, 'M-27 -8 Q-34 -40 -22 -60 L22 -60 Q34 -40 27 -8 Q0 0 -27 -8Z', C[0]); P(c, 'M-27 -8 Q-34 -40 -22 -60 L-10 -60 Q-19 -34 -14 -5Z', C[1]);
      c.fillStyle = '#3b2a24'; c.fillRect(-28, -28, 56, 7); B(c, -7, -31, 14, 13, 3, '#ffcf4a'); B(c, -3.5, -27.5, 7, 6, 1, '#3b2a24');
      // arms: held in front, as in any wall
      if (mood === 3) { both(function (m) { P(c, 'M' + m * 24 + ' -52 Q' + m * 42 + ' -62 ' + m * 40 + ' -80', null, C[1], 13); D(c, m * 40, -84, 7.5, '#f7c9a0'); }); }
      else { both(function (m) { P(c, 'M' + m * 25 + ' -50 Q' + m * 34 + ' -28 ' + m * 8 + ' -18', null, C[1], 12); D(c, m * 5, -17, 7, '#f7c9a0'); }); }
      // face and beard
      D(c, 0, -72, 22, '#f7c9a0'); O(c, -21, -70, 5, 7, '#efb68a'); O(c, 21, -70, 5, 7, '#efb68a');
      P(c, 'M-23 -72 Q-28 -46 -12 -36 Q-6 -27 0 -25 Q6 -27 12 -36 Q28 -46 23 -72 Q12 -60 0 -61 Q-12 -60 -23 -72Z', '#fff'); P(c, 'M-23 -72 Q-28 -46 -12 -36 Q-6 -27 0 -25 Q-12 -42 -13 -62Z', '#e2e6ee');
      P(c, 'M-15 -61 Q-6 -69 0 -62 Q6 -69 15 -61 Q7 -53 0 -58 Q-7 -53 -15 -61Z', '#fff', '#dfe4ec', 1.5);
      if (mood === 2) { both(function (m) { P(c, 'M' + (m * 9 - 4) + ' -80 l8 7 m0 -7 l-8 7', null, '#3a2b2b', 3); }); O(c, 0, -51, 4, 5, '#8f3a34'); }
      else if (mood === 3) { P(c, 'M-14 -75 q5 -7 10 0 M4 -75 q5 -7 10 0', null, '#3a2b2b', 3); P(c, 'M-7 -55 Q0 -45 7 -55Z', '#8f3a34'); }
      else { both(function (m) { D(c, m * 9, -76, mood ? 6 : 5, '#fff'); D(c, m * 9, -76, mood ? 2.3 : 3, '#3a2b2b'); }); if (mood) O(c, 0, -52, 3.5, 4.5, '#8f3a34'); else P(c, 'M-15 -83 q6 -4 11 -1 M15 -83 q-6 -4 -11 -1', null, '#fff', 3.5); }
      D(c, 0, -67, 7.5, '#f0a07c'); D(c, -2, -69, 3, '#ffc4a4'); O(c, -15, -67, 5, 3.5, 'rgba(240,90,80,.35)'); O(c, 15, -67, 5, 3.5, 'rgba(240,90,80,.35)');
      // the hat
      var top = -78 - hat, lean = tall ? 10 : 7;
      P(c, 'M-27 -80 Q-14 ' + (top * 0.62 - 30) + ' ' + lean + ' ' + top + ' Q16 ' + (top * 0.62 - 26) + ' 27 -80 Q0 -92 -27 -80Z', C[2]); P(c, 'M-27 -80 Q-14 ' + (top * 0.62 - 30) + ' ' + lean + ' ' + top + ' Q-4 ' + (top * 0.6 - 20) + ' -11 -86Z', C[3]);
      if (tall) for (var i = 0; i < 4; i++) D(c, 2 + (i % 2 ? 5 : -4) * (1 - i * 0.18), -104 - i * 26, 5.5 - i * 0.9, '#fff');
      P(c, 'M-28 -79 Q0 -93 28 -79', null, C[3], 7);
      if (kind === 'j') { [-13, 13].forEach(function (x) { P(c, 'M' + (x - 9) + ' -3 q9 -6 18 0 q-9 5 -18 0', null, '#b8c2d4', 3); }); D(c, lean, top + 2, 7, '#fff'); D(c, lean - 2, top, 4, '#eef2fa'); }
      if (wide) {        // behind a barrow of flowers
        P(c, 'M-66 -48 L66 -48 L48 -12 L-48 -12Z', '#4f8fc9'); P(c, 'M-66 -48 L-48 -48 L-34 -12 L-48 -12Z', '#3c74aa'); B(c, -70, -53, 140, 8, 4, '#77b0e2');
        for (var k = 0; k < 9; k++) { var x = -56 + k * 14, y = -58 - rnd(k + 3) * 9; D(c, x, y + 6, 10, '#4fae5c'); for (var q = 0; q < 5; q++) D(c, x + Math.cos(q * 1.257) * 5.5, y + Math.sin(q * 1.257) * 5.5, 4.4, ['#ff6b8f', '#ffd94f', '#fff', '#ff9a4f'][k % 4]); D(c, x, y, 3.2, k % 4 === 1 ? '#c97f2a' : '#ffcf4a'); }
        D(c, 0, -10, 11, '#33333f'); D(c, 0, -10, 5, '#b8c2d4');
      }
    });
  }

  // ---------- the dog, 100 px per metre. pose: sit, run0, run1, leap, glad, sad ----------
  function dog(pose, pup) {
    var c1 = pup ? '#f3c78a' : '#fff', c2 = pup ? '#d99a58' : '#8a93a6', c3 = pup ? '#fff1dc' : '#dfe5ee', leap = pose === 'leap';
    return K.pic('dog' + pose + (pup ? 'p' : ''), 200, 190, function (c) {
      c.translate(100, 186); var i, run = pose === 'run0' || pose === 'run1', s = pose === 'run1' ? 1 : -1;
      if (leap) {        // stretched out, facing right; paws first
        c.translate(0, -62); P(c, 'M-52 -8 Q-78 -26 -86 -12', null, c2, 15); P(c, 'M-44 10 L-74 24 M-36 16 L-62 36', null, c3, 16); O(c, -12, 2, 46, 28, c2); O(c, -6, 8, 40, 22, c1); P(c, 'M26 6 L66 -2 M22 16 L62 16', null, c1, 17); glove(c, 72, -4); glove(c, 68, 19); face(c, 22, -20, 0.9); return;
      }
      // tail, body and legs, seen from the front
      P(c, 'M34 -34 Q62 -44 ' + (pose === 'glad' ? '58 -78' : '56 -58'), null, c2, 14);
      O(c, 0, -42, 40, 36, c2); O(c, 0, -36, 32, 32, c1); for (i = 0; i < 7; i++) D(c, -24 + i * 8, -18 + Math.abs(i - 3) * -2, 8, c3);
      both(function (m) { var up = run && m === s ? -10 : 0; B(c, m * 24 - 10, -34 + up, 20, 32, 10, c1); O(c, m * 24, -5 + up, 13, 7, c3); });
      if (pose === 'glad') both(function (m) { P(c, 'M' + m * 32 + ' -56 L' + m * 54 + ' -88', null, c1, 16); glove(c, m * 57, -94); });
      else both(function (m) { var y = run && m !== s ? -58 : -42; P(c, 'M' + m * 34 + ' -58 L' + m * 54 + ' ' + y, null, c1, 16); glove(c, m * 60, y + 1); });
      face(c, 0, pose === 'sad' ? -84 : -92, 1.05);
    });
    function glove(c, x, y) { D(c, x, y, 12.5, '#ffcf4a'); D(c, x - 2, y - 2, 8.5, '#ffe28a'); P(c, 'M' + (x - 5) + ' ' + (y - 9) + ' v7 M' + x + ' ' + (y - 11) + ' v8 M' + (x + 5) + ' ' + (y - 9) + ' v7', null, '#d99a1c', 2); }
    function face(c, x, y, k) {
      c.save(); c.translate(x, y); c.scale(k, k); var i, a;
      both(function (m) { P(c, 'M' + m * 24 + ' -20 Q' + m * 50 + ' -22 ' + m * 46 + ' 14 Q' + m * 34 + ' 18 ' + m * 26 + ' 2Z', c2); });
      for (i = 0; i < 16; i++) { a = i * 0.3927; D(c, Math.cos(a) * 28, Math.sin(a) * 26, 8, i > 8 && !pup ? c2 : c1); } O(c, 0, 0, 32, 29, c1); P(c, 'M-33 -4 Q-30 -36 0 -35 Q-6 -16 -10 -2 Q-22 6 -33 -4Z', c2);
      if (pose === 'glad') P(c, 'M-18 -5 q6 -8 12 0 M6 -5 q6 -8 12 0', null, '#2b2430', 4);
      else if (pose === 'sad') P(c, 'M-18 -8 q6 6 12 0 M6 -8 q6 6 12 0', null, '#2b2430', 4);
      else both(function (m) { D(c, m * 12, -6, 6.2, m < 0 && !pup ? '#fff' : '#2b2430'); D(c, m * 12, -6, 5, '#2b2430'); D(c, m * 12 + 1.7, -8, 1.9, '#fff'); });
      O(c, 0, 12, 15, 11, c3); O(c, 0, 6, 7.5, 5.5, '#2b2430'); O(c, -2, 4.4, 2.4, 1.5, '#7a7488');
      if (pose !== 'sit' && pose !== 'sad') { P(c, 'M-9 14 Q0 20 9 14 Q8 24 0 24 Q-8 24 -9 14Z', '#8f3a34'); P(c, 'M-3 20 Q0 32 6 20Z', '#ff8f9a'); } else P(c, 'M0 11 v4 M-8 15 q4 5 8 0 q4 5 8 0', null, '#2b2430', 2.6);
      P(c, 'M-22 26 Q0 38 22 26', null, pup ? '#3f7fd0' : '#e8443c', 6); D(c, 0, 33, 5, '#ffcf4a'); c.restore();
    }
  }
  function ball(c, x, y, r, spin) {
    D(c, x, y, r * 1.04, '#33405a'); D(c, x, y, r * 0.97, '#fff'); c.save(); c.beginPath(); c.arc(x, y, r * 0.97, 0, 7); c.clip(); D(c, x + r * 0.16, y + r * 0.2, r * 0.98, '#dde4f0'); D(c, x - r * 0.12, y - r * 0.14, r * 0.86, '#fff');
    c.translate(x, y); c.rotate(spin * 0.7); c.fillStyle = '#2b3350';
    for (var i = -1; i < 6; i++) { var a = i * 1.257, d = i < 0 ? 0 : r * 0.92, q = i < 0 ? 0.36 : 0.33, px = Math.cos(a) * d + (i < 0 ? 0 : 0), py = Math.sin(a) * d; c.beginPath(); for (var k = 0; k < 5; k++) c[k ? 'lineTo' : 'moveTo'](px + Math.cos(k * 1.257 + a) * r * q, py + Math.sin(k * 1.257 + a) * r * q); c.fill(); }
    c.restore();
  }
  function bell(c, x, y, s, swing, hang) {
    var p = K.pic('bell', 70, 80, function (g) { g.translate(35, 8); P(g, 'M-9 6 Q0 -9 9 6', null, '#8a5a1c', 5); P(g, 'M-15 6 L15 6 L25 52 Q0 60 -25 52Z', '#f2b52e'); P(g, 'M-15 6 L-5 6 L-10 55 L-25 52Z', '#d08f1a'); P(g, 'M6 14 L12 44', null, '#ffe59a', 5); O(g, 0, 54, 24, 6, '#a86a14'); D(g, 0, 59, 7, '#6b4312'); });
    c.save(); if (hang) { c.strokeStyle = '#f4ead2'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, hang); c.lineTo(x, y - s * 0.26); c.stroke(); } c.translate(x, y - s * 0.3); c.rotate(swing); var k = s * 0.62 / 66; c.drawImage(p, -35 * k, -4 * k, 70 * k, 80 * k); c.restore();
  }
  root.Draw = { LANDS: LANDS, view: view, spot: spot, aimAt: aimAt, backdrop: backdrop, gnome: gnome, dog: dog, ball: ball, bell: bell, stand: stand, P: P };
})(window);
