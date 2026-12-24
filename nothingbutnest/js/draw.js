/* Nothing But Nest: how everything looks. Things that move are ready-made pictures (K.pic); the wood
 * behind them is drawn once per size. s: pixels per world unit. */
(function (root) {
  'use strict';
  var R = root.Rules, K = root.PlayKit, D = K.disc, O = K.oval;
  function P(c, d, fill, line, w) { var p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (line) { c.strokeStyle = line; c.lineWidth = w || 2; c.lineCap = c.lineJoin = 'round'; c.stroke(p); } }
  function rnd(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function lin(c, y0, y1, list) { var g = c.createLinearGradient(0, y0, 0, y1); list.forEach(function (k, i) { g.addColorStop(i / (list.length - 1), k); }); return g; }
  function put(c, p, x, y, k, rot) { k = k || 1; var w = p.width / 2 * k, h = p.height / 2 * k; if (rot) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(p, -w / 2, -h / 2, w, h); c.restore(); } else c.drawImage(p, x - w / 2, y - h / 2, w, h); }

  var LANDS = [
    { sky: ['#7fd3f7', '#c9f1f5', '#fdf6d0'], far: ['#a5dcc0', '#7cc7a0'], tree: ['#5fb57c', '#4a9f6c'], leaf: ['#4fae5c', '#6cc566', '#8fd873'], bark: ['#8a5a3a', '#a8734a', '#6d442c'], grass: ['#6cc25a', '#4fa24c'], bits: ['#fff', '#ffd94f', '#ff9ac2'], sun: '#fff6c4' },
    { sky: ['#ffb27d', '#ffd7a0', '#fff1c9'], far: ['#cfe0a0', '#a4cd86'], tree: ['#7fb866', '#66a256'], leaf: ['#4c9e4a', '#6db54f', '#93cc5c'], bark: ['#7d4f38', '#9c684a', '#5f3a2a'], grass: ['#86c653', '#66a847'], bits: ['#ff6b5e', '#fff', '#ffd94f'], sun: '#fff3b8' },
    { sky: ['#5fb8e0', '#9fdcea', '#e6f7e8'], far: ['#b9e2d2', '#8ccdb8'], tree: ['#58ad98', '#439581'], leaf: ['#2f9a80', '#4cb592', '#7fd0a4'], bark: ['#77604f', '#94796a', '#5a4639'], grass: ['#7ccf8a', '#58b276'], bits: ['#fff', '#fff', '#ffe37a'], sun: '#ffffff' },
    { sky: ['#f08a5d', '#f9b978', '#ffe7b0'], far: ['#e9b36c', '#d38f50'], tree: ['#cf7440', '#b85c36'], leaf: ['#d9572f', '#ee8236', '#f8b13f'], bark: ['#6b4232', '#875642', '#4f2f25'], grass: ['#c9a04a', '#a87f3a'], bits: ['#e2542f', '#f8b13f', '#fff1c4'], sun: '#fff0b0' },
    { sky: ['#1b1f55', '#343a86', '#6c5fae'], far: ['#3a3f86', '#2f3472'], tree: ['#2a3a70', '#22305f'], leaf: ['#27547a', '#30688a', '#3f8399'], bark: ['#3e3358', '#54476f', '#2c2442'], grass: ['#2f6b78', '#235463'], bits: ['#bfe8ff', '#fff3a8', '#d9b8ff'], sun: '#fdf4d0', night: true }
  ];

  // ---------- the wood ----------
  function blob(c, x, y, r, cols, seed) {
    var i; for (i = 0; i < 9; i++) D(c, x + Math.cos(i * 0.7) * r * 0.62, y + Math.sin(i * 0.7) * r * 0.5, r * (0.42 + rnd(seed + i) * 0.14), cols[0]);
    for (i = 0; i < 7; i++) D(c, x + (rnd(seed + i + 20) - 0.6) * r * 1.1, y + (rnd(seed + i + 40) - 0.72) * r * 0.8, r * (0.24 + rnd(seed + i + 60) * 0.16), cols[1]);
    if (cols[2]) for (i = 0; i < 8; i++) D(c, x + (rnd(seed + i + 80) - 0.75) * r * 1.1, y + (rnd(seed + i + 90) - 0.95) * r * 0.7, r * (0.07 + rnd(seed + i) * 0.08), cols[2]);
  }
  function backdrop(c, w, h, lay, land) {
    var L = LANDS[land], s = lay.s, floor = lay.y + R.FLOOR * s, i, x, y;
    c.fillStyle = lin(c, 0, floor, L.sky); c.fillRect(0, 0, w, h);
    var sx = w * 0.76, sy = h * 0.2, r = Math.min(w, h) * 0.085;
    if (L.night) {
      for (i = 0; i < 90; i++) { c.globalAlpha = 0.3 + rnd(i) * 0.7; D(c, rnd(i + 7) * w, rnd(i + 107) * h * 0.65, 0.7 + rnd(i + 9) * 1.3, '#fff'); } c.globalAlpha = 1;
      D(c, sx, sy, r * 1.9, 'rgba(255,250,220,.07)'); D(c, sx, sy, r * 1.4, 'rgba(255,250,220,.1)'); D(c, sx, sy, r, L.sun); D(c, sx - r * 0.3, sy - r * 0.2, r * 0.2, '#ebdfb4'); D(c, sx + r * 0.35, sy + r * 0.3, r * 0.14, '#ebdfb4'); D(c, sx + r * 0.2, sy - r * 0.45, r * 0.1, '#ebdfb4');
    } else {
      D(c, sx, sy, r * 2.3, 'rgba(255,255,230,.18)'); D(c, sx, sy, r * 1.6, 'rgba(255,255,230,.28)'); D(c, sx, sy, r, L.sun);
      for (i = 0; i < 4 + w / 300; i++) { x = rnd(i + 31) * w; y = h * (0.1 + rnd(i + 51) * 0.35); var q = 16 + rnd(i) * 20; c.globalAlpha = 0.75; [[-1.1, 0.15, 0.7], [0, -0.2, 1], [1.05, 0.1, 0.75], [0, 0.35, 0.8], [0.6, 0.35, 0.6], [-0.7, 0.38, 0.55]].forEach(function (b) { D(c, x + b[0] * q, y + b[1] * q, b[2] * q, '#fff'); }); c.globalAlpha = 1; }
    }
    // hills far away, then a row of rounder trees
    [[0.34, 0.13, L.far[0]], [0.24, 0.1, L.far[1]]].forEach(function (f, k) { c.fillStyle = f[2]; c.beginPath(); c.moveTo(0, h); for (x = 0; x <= w + 20; x += 20) c.lineTo(x, floor - h * f[0] + Math.sin(x / (130 + k * 50) + k * 2 + land) * h * f[1] * 0.5 + Math.sin(x / 53 + land * 3) * 6); c.lineTo(w + 20, h); c.fill(); });
    for (i = 0; i < w / 34; i++) { x = i * 38 + rnd(i) * 20; r = 24 + rnd(i + 5) * 24; y = floor - 26 - rnd(i + 15) * 50; c.fillStyle = L.tree[1]; c.fillRect(x - 3, y, 6, floor - y); blob(c, x, y, r, [L.tree[1], L.tree[0]], i * 3); }
    // the ground
    c.fillStyle = lin(c, floor - 10, h, [L.grass[0], L.grass[1]]); c.beginPath(); c.moveTo(0, h); for (x = 0; x <= w + 12; x += 12) c.lineTo(x, floor + 3 + Math.sin(x / 60) * 4); c.lineTo(w + 12, h); c.fill();
    c.strokeStyle = L.grass[0]; c.lineWidth = 2.5; c.lineCap = 'round'; for (i = 0; i < w / 5; i++) { x = rnd(i + 3) * w; y = floor + 7 + rnd(i + 2) * 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd(i) - 0.5) * 8, y - 9 - rnd(i + 1) * 7); c.stroke(); }
    // the two big trunks that make the walls
    trunk(c, lay.x, -1, s, w, h, L); trunk(c, lay.x + R.W * s, 1, s, w, h, L);
    for (i = 0; i < w / 14; i++) { x = rnd(i + 210) * w; y = floor + 14 + rnd(i + 310) * Math.max(6, h - floor - 18); for (var k = 0; k < 5; k++) D(c, x + Math.cos(k * 1.257) * 3, y + Math.sin(k * 1.257) * 3, 2.3, L.bits[i % 3]); D(c, x, y, 1.8, i % 3 === 1 ? '#fff' : '#ffc53d'); }
  }
  function trunk(c, x, side, s, w, h, L) {
    var wide = Math.min(2.6 * s, Math.max(side < 0 ? x : w - x, 10) + 30), a = side < 0 ? x - wide : x, i, y;
    c.fillStyle = L.bark[0]; c.fillRect(a, 0, wide, h); c.fillStyle = L.bark[1]; c.fillRect(side < 0 ? x - Math.min(wide, s * 0.55) : x, 0, Math.min(wide, s * 0.55), h); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(side < 0 ? x - 3 : x, 0, 3, h);
    c.strokeStyle = L.bark[2]; c.lineWidth = 2.5; for (i = 0; i < 26; i++) { var q = x + side * (4 + rnd(i + 3) * (wide - 8)); y = rnd(i + 40) * h; c.beginPath(); c.moveTo(q, y); c.quadraticCurveTo(q + 4, y + 14, q, y + 20 + rnd(i) * 40); c.stroke(); }
    for (i = 0; i < 5; i++) { y = h * (0.02 + i * 0.21) + rnd(i + (side > 0 ? 9 : 4)) * 40; blob(c, x + side * (wide * 0.75 + s * 0.2), y, s * (0.7 + rnd(i + 70) * 0.5), L.leaf, i * 7 + (side > 0 ? 50 : 0)); }
    if (wide > s * 1.5) for (i = 0; i < 3; i++) blob(c, x + side * (wide + s * 0.3), h * (0.12 + i * 0.3), s * 1.7, L.leaf, i * 11);
  }

  // ---------- the chicks ----------
  var FLUFF = [['#ffd84a', '#ffe98c', '#f2b72c'], ['#ffa35c', '#ffc48e', '#ea8036'], ['#8fd3ff', '#c2e8ff', '#5fb2ea'], ['#ff9fc0', '#ffc9da', '#ec739d'], ['#f7f1e4', '#ffffff', '#d9cdb6'], ['#b9a2f2', '#d8c9ff', '#9579dc']];
  // mood: 'sit', 'pull' (being stretched back), 'fly', 'joy', 'oops'
  function chick(kind, mood, wing) {
    kind %= FLUFF.length;
    return K.pic('chick' + kind + mood + wing, 120, 120, function (c) {
      var F = FLUFF[kind], i, a; c.translate(60, 62);
      if (mood === 'sit' || mood === 'pull') { P(c, 'M-11 36 v9 m-6 2 l6 -3 l6 3 M11 36 v9 m-6 2 l6 -3 l6 3', null, '#ef8a2c', 4); }
      for (i = 0; i < 22; i++) { a = i * 0.2856; D(c, Math.cos(a) * 34, Math.sin(a) * 34, 6.2, F[0]); }                  // fluffy edge
      D(c, 0, 0, 36.5, F[0]); O(c, 0, 16, 25, 19, F[1]); O(c, -13, -20, 13, 8, F[1], -0.5);
      P(c, 'M-4 -36 q-10 -10 -6 -17 q7 4 8 14 q2 -12 9 -15 q4 8 -4 18Z', F[2]);
      // wings
      var lift = wing === 1 ? -1.15 : wing === 2 ? 0.75 : 0.15;
      [-1, 1].forEach(function (m) { c.save(); c.translate(m * 31, 2); c.scale(m, 1); c.rotate(lift); P(c, 'M-6 -9 Q16 -14 24 0 Q19 2 20 6 Q13 7 12 11 Q2 12 -6 8Z', F[2]); P(c, 'M-5 -6 Q12 -10 18 -1 Q8 4 -5 4Z', F[0]); c.restore(); });
      // face
      if (mood === 'joy') P(c, 'M-21 -5 q7 -9 14 0 M7 -5 q7 -9 14 0', null, '#3a2b2b', 4);
      else if (mood === 'pull') P(c, 'M-20 -11 l10 5 l-10 5 M20 -11 l-10 5 l10 5', null, '#3a2b2b', 4);
      else [-1, 1].forEach(function (m) { D(c, m * 14, -6, 8.6, '#fff'); D(c, m * 14 + (mood === 'oops' ? 0 : 1.2), -6 + (mood === 'oops' ? 2 : -1), mood === 'oops' ? 4.2 : 5.8, '#3a2b2b'); D(c, m * 14 + 2.6, -9, 2.2, '#fff'); });
      O(c, -23, 7, 6, 4, 'rgba(255,90,80,.38)'); O(c, 23, 7, 6, 4, 'rgba(255,90,80,.38)');
      if (mood === 'fly' || mood === 'joy') { P(c, 'M-9 3 Q0 -4 9 3 Q0 7 -9 3Z', '#ff9a2e'); P(c, 'M-7 5 Q0 18 7 5 Q0 8 -7 5Z', '#d8502c'); }
      else if (mood === 'oops') { O(c, 0, 8, 5, 5.5, '#ff9a2e'); O(c, 0, 8, 2.6, 3, '#a8391f'); }
      else P(c, 'M-8 4 Q0 -4 8 4 Q0 14 -8 4Z', '#ff9a2e');
    });
  }

  // ---------- nest, hung in two ropes ----------
  function nest(part, s) {
    var hw = R.HALF * 60, w = 190, h = 130;       // 60 px per unit in this picture
    return K.pic('nest' + part, w, h, function (c) {
      c.translate(w / 2, 30); var i, a, x, y;
      if (part === 'back') { O(c, 0, 0, hw + 7, 13, '#5f3b22'); O(c, 0, 3, hw - 4, 9, '#3b2314'); c.strokeStyle = '#a87443'; c.lineWidth = 3; for (i = 0; i < 26; i++) { a = Math.PI + i / 25 * Math.PI; x = Math.cos(a) * (hw + 3); y = Math.sin(a) * 11; c.beginPath(); c.moveTo(x - 8, y + rnd(i) * 4 - 2); c.lineTo(x + 8, y - rnd(i + 5) * 5 + 2); c.stroke(); } return; }
      P(c, 'M' + (-hw - 8) + ' 0 Q' + (-hw - 2) + ' 34 -36 56 Q0 66 36 56 Q' + (hw + 2) + ' 34 ' + (hw + 8) + ' 0 Q0 24 ' + (-hw - 8) + ' 0Z', '#7d4e2a');
      c.save(); c.clip(new Path2D('M' + (-hw - 8) + ' 0 Q' + (-hw - 2) + ' 34 -36 56 Q0 66 36 56 Q' + (hw + 2) + ' 34 ' + (hw + 8) + ' 0 Q0 24 ' + (-hw - 8) + ' 0Z'));
      for (i = 0; i < 120; i++) { x = (rnd(i) - 0.5) * 150; y = rnd(i + 200) * 66; a = (rnd(i + 90) - 0.5) * 0.9 - x * 0.006; c.strokeStyle = ['#b98048', '#94602f', '#d9a462', '#6b4022'][i % 4]; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - Math.cos(a) * 15, y - Math.sin(a) * 15); c.lineTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15); c.stroke(); }
      c.restore();
      c.lineWidth = 4; for (i = 0; i < 24; i++) { x = -hw - 4 + i / 23 * (hw * 2 + 8); y = Math.sqrt(Math.max(0, 1 - Math.pow(x / (hw + 8), 2))) * 12; c.strokeStyle = i % 3 ? '#c48d52' : '#e6b878'; c.beginPath(); c.moveTo(x - 9, y + (rnd(i) - 0.5) * 6); c.lineTo(x + 9, y + (rnd(i + 3) - 0.5) * 6); c.stroke(); }
      [[-52, 9, -0.6, '#7fd06a'], [58, 6, 0.5, '#7fd06a'], [28, 38, 0.8, '#ff9ac2'], [-26, 34, -0.7, '#8fd3ff']].forEach(function (l) { c.save(); c.translate(l[0], l[1]); c.rotate(l[2]); P(c, 'M0 0 Q7 -8 18 0 Q7 8 0 0Z', l[3]); c.restore(); });
      D(c, -hw, 0, 7, '#8a5a30'); D(c, hw, 0, 7, '#8a5a30'); D(c, -hw - 1.5, -1.5, 3.4, '#e6b878'); D(c, hw - 1.5, -1.5, 3.4, '#e6b878');
    });
  }
  function ropes(c, x, y, s, top, land) {
    var hw = R.HALF * s; c.strokeStyle = LANDS[land].night ? '#8f86b8' : '#c9a36a'; c.lineWidth = Math.max(2, s * 0.06); c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - hw, y); c.lineTo(x - hw * 0.55, top); c.moveTo(x + hw, y); c.lineTo(x + hw * 0.55, top); c.stroke();
  }
  function basket(c, part, x, y, s) { var p = nest(part), k = s / 60; c.drawImage(p, x - 95 * k, y - 30 * k, 190 * k, 130 * k); }

  function branch(c, b, s, land) {
    var L = LANDS[land], x1 = b[0] * s, y1 = b[1] * s, x2 = b[2] * s, y2 = b[3] * s, r = 0.17 * s, i, side = x1 < x2 ? 1 : -1;
    c.lineCap = 'round'; c.strokeStyle = L.bark[2]; c.lineWidth = r * 2; c.beginPath(); c.moveTo(x1 - side * s * 0.3, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = L.bark[1]; c.lineWidth = r * 1.1; c.beginPath(); c.moveTo(x1 - side * s * 0.3, y1 - r * 0.35); c.lineTo(x2, y2 - r * 0.35); c.stroke();
    P(c, 'M' + (x1 - side * 4) + ' ' + (y1 - s * 0.45) + ' Q' + x1 + ' ' + (y1 - r) + ' ' + (x1 + side * s * 0.55) + ' ' + (y1 - r * 0.8) + ' L' + (x1 + side * s * 0.55) + ' ' + (y1 + r * 0.8) + ' Q' + x1 + ' ' + (y1 + r) + ' ' + (x1 - side * 4) + ' ' + (y1 + s * 0.45) + 'Z', L.bark[0]);
    for (i = 0; i < 5; i++) { var k = 0.35 + i * 0.155, x = x1 + (x2 - x1) * k, y = y1 + (y2 - y1) * k, up = i % 2 ? 1 : -1; c.save(); c.translate(x, y + up * r * 0.8); c.rotate(up * 1.1 * side + (side < 0 ? Math.PI : 0)); var q = s / 40; c.scale(q, q); P(c, 'M0 0 Q7 -8 18 0 Q7 8 0 0Z', L.leaf[i % 3]); c.restore(); }
  }
  function apple(c, m, s, top, hit) {
    var x = m[0] * s, y = m[1] * s, p = K.pic('apple', 80, 84, function (g) {
      g.translate(40, 46); P(g, 'M0 -26 C-14 -38 -36 -28 -34 -2 C-33 20 -16 34 0 29 C16 34 33 20 34 -2 C36 -28 14 -38 0 -26Z', '#d9363a'); P(g, 'M-6 -25 C-18 -32 -31 -22 -30 -3 C-29 12 -20 22 -10 23 C-22 6 -20 -14 -6 -25Z', '#f2604f'); O(g, -19, -10, 5, 9, 'rgba(255,255,255,.6)', 0.4);
      P(g, 'M0 -24 q-1 -10 3 -17', null, '#6d442c', 5); P(g, 'M3 -33 q12 -11 24 -3 q-11 11 -24 3Z', '#6cc566');
      D(g, -9, 1, 3.6, '#4a1518'); D(g, 11, 1, 3.6, '#4a1518'); P(g, 'M-4 8 q5 6 10 0', null, '#4a1518', 3);
    }), k = s * 1.1 / 68 * (1 + 0.25 * (hit || 0));
    c.strokeStyle = '#5d8f45'; c.lineWidth = Math.max(2, s * 0.055); c.beginPath(); c.moveTo(x, y - s * 0.6); c.quadraticCurveTo(x + s * 0.12, (y + top) / 2, x, top); c.stroke();
    put(c, p, x, y - s * 0.03, k, Math.sin((hit || 0) * 9) * 0.2);
  }
  function owl(c, x, y, s, t, dir) {
    var up = Math.sin(t * 7) > 0 ? 1 : 0, p = K.pic('owl' + up, 160, 110, function (g) {
      g.translate(80, 56);
      [-1, 1].forEach(function (m) { g.save(); g.scale(m, 1); g.translate(24, -4); g.rotate(up ? -0.45 : 0.3); P(g, 'M-6 -14 Q30 -26 52 0 Q46 2 46 8 Q36 6 33 14 Q22 9 18 17 Q6 14 -6 12Z', '#6d5a8f'); P(g, 'M-6 -9 Q22 -18 38 -2 Q20 4 -6 5Z', '#8f79b5'); g.restore(); });
      O(g, 0, 2, 31, 34, '#8f79b5'); O(g, 0, 14, 20, 20, '#e9dff5'); P(g, 'M-26 -22 L-29 -42 L-10 -31Z M26 -22 L29 -42 L10 -31Z', '#8f79b5');
      [[-8, 10], [0, 12], [8, 10], [-4, 19], [4, 19]].forEach(function (q) { P(g, 'M' + (q[0] - 3) + ' ' + q[1] + ' q3 4 6 0', null, '#a894c9', 2.5); });
      [-1, 1].forEach(function (m) { D(g, m * 12, -10, 13, '#fff'); D(g, m * 12, -10, 10, '#ffc93d'); D(g, m * 12, -10, 5.5, '#2b2440'); D(g, m * 12 + 2, -12.5, 2, '#fff'); }); P(g, 'M-5 -3 L5 -3 L0 7Z', '#ff9a2e');
    });
    put(c, p, x, y, s * 1.12 / 64, dir * 0.12);
  }
  // The slingshot, a forked twig. from: where the chick is (pixels from the fork), or null.
  function sling(c, x, y, s, pull, front) {
    var k = s / 40, a = -13 * k, b = 13 * k, top = 12 * k;
    if (!front) { c.lineCap = 'round'; c.strokeStyle = '#5f3b22'; c.lineWidth = 9 * k; c.beginPath(); c.moveTo(x, y + 74 * k); c.lineTo(x, y + 40 * k); c.moveTo(x + a, y + top); c.quadraticCurveTo(x + a, y + 36 * k, x, y + 42 * k); c.quadraticCurveTo(x + b, y + 36 * k, x + b, y + top); c.stroke(); c.strokeStyle = '#a8734a'; c.lineWidth = 4.5 * k; c.beginPath(); c.moveTo(x - 1.5 * k, y + 74 * k); c.lineTo(x - 1.5 * k, y + 42 * k); c.moveTo(x + a - k, y + top); c.quadraticCurveTo(x + a - k, y + 34 * k, x - 2 * k, y + 40 * k); c.moveTo(x + b - k, y + top); c.quadraticCurveTo(x + b - k, y + 34 * k, x + 2 * k, y + 39 * k); c.stroke(); }
    c.strokeStyle = front ? '#e8505b' : '#b83844'; c.lineWidth = 4.5 * k; c.beginPath(); var px = x + (pull ? pull.x : 0), py = y + top + (pull ? pull.y : 6 * k) + 8 * k;
    c.moveTo(x + (front ? a : b), y + top + 2 * k); c.lineTo(px, py); c.stroke();
    if (front) { D(c, x + a, y + top, 5 * k, '#e8505b'); D(c, x + b, y + top, 5 * k, '#e8505b'); }
  }
  root.Draw = { LANDS: LANDS, backdrop: backdrop, chick: chick, basket: basket, ropes: ropes, branch: branch, apple: apple, owl: owl, sling: sling, put: put, P: P, blob: blob, rnd: rnd };
})(window);
