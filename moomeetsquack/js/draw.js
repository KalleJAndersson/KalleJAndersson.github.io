/* Moo Meets Quack: the animals (any head on any body), the customers and the farm. */
(function (root) {
  'use strict';
  var R = root.Rules, K = root.PlayKit;
  var INK = '#3a2c3f', DOTS = Math.min(2, root.devicePixelRatio || 1);     // pictures no sharper than the screen can show
  var COL = { cow: ['#fffaf2', '#ded3cc'], duck: ['#ffd64a', '#eeb02c'], pig: ['#ffb1c4', '#ee8aa6'], cat: ['#ffad5c', '#e9863a'], sheep: ['#fff6ea', '#dcd0cb'], frog: ['#86d45f', '#5cb04a'], elephant: ['#a9b9dd', '#8597c4'], bee: ['#ffd23f', '#eda92a'] };

  function stroke(c, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
  function curve(c, p, col, w) { c.beginPath(); c.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 4) c.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); stroke(c, col, w); }
  function wool(c, x, y, rx, ry, n, r, col) { K.oval(c, x, y, rx, ry, col); for (var i = 0; i < n; i++) K.disc(c, x + Math.cos(i / n * 6.283) * rx, y + Math.sin(i / n * 6.283) * ry, r, col); }

  // Bodies stand at y = 112 with the neck around (46, 66), in a box of 130 x 120.
  function body(c, k) {
    var A = COL[k][0], B = COL[k][1], i;
    function legs(col, w, foot, list) { (list || [48, 62, 86, 100]).forEach(function (x, n) { var s = n % 2 ? 0 : -3; c.beginPath(); c.moveTo(x, 82); c.lineTo(x, 107 + s); stroke(c, n % 2 ? col : foot[1], w); K.oval(c, x - 1, 109 + s, w * 0.62, 4.5, foot[0]); }); }
    function trunk(rx, ry) { K.oval(c, 74, 74, rx, ry, B); c.save(); c.beginPath(); c.ellipse(74, 74, rx, ry, 0, 0, 7); c.clip(); K.oval(c, 72, 69, rx, ry - 1, A); return function () { c.restore(); }; }
    var done;
    if (k === 'cow') {
      curve(c, [106, 66, 122, 66, 118, 88], B, 4); K.oval(c, 118, 91, 4.5, 7, '#5a4350'); legs(A, 11, ['#5a4350', B]); K.oval(c, 82, 96, 11, 7, '#ffb1c4'); K.disc(c, 78, 102, 2.4, '#ee8aa6'); K.disc(c, 86, 102, 2.4, '#ee8aa6');
      done = trunk(37, 25); K.oval(c, 90, 58, 17, 12, '#5a4350', 0.3); K.oval(c, 62, 82, 12, 8, '#5a4350', -0.4); K.oval(c, 106, 84, 10, 9, '#5a4350'); done();
    } else if (k === 'duck') {
      [66, 82].forEach(function (x, n) { c.beginPath(); c.moveTo(x, 92); c.lineTo(x, 106); stroke(c, '#f0842c', 5); c.fillStyle = '#ff9a3d'; c.beginPath(); c.moveTo(x - 13, 112); c.quadraticCurveTo(x - 6, 103, x + 1, 104); c.lineTo(x + 6, 112); c.fill(); });
      c.fillStyle = B; c.beginPath(); c.moveTo(98, 62); c.quadraticCurveTo(116, 58, 124, 44); c.quadraticCurveTo(128, 70, 106, 86); c.fill();
      done = trunk(37, 26); K.oval(c, 58, 88, 26, 12, '#ffe68a'); done(); c.fillStyle = B; c.beginPath(); c.moveTo(64, 66); c.quadraticCurveTo(84, 56, 106, 70); c.quadraticCurveTo(98, 90, 78, 86); c.quadraticCurveTo(66, 82, 64, 66); c.fill(); curve(c, [80, 80, 92, 82, 100, 73], '#d8952a', 2.5);
    } else if (k === 'pig') {
      curve(c, [108, 66, 120, 56, 118, 66, 112, 74, 122, 72], B, 4); legs(A, 11, ['#b5607c', B]); done = trunk(37, 26); K.oval(c, 88, 60, 13, 6, 'rgba(255,255,255,.35)', 0.2); done();
    } else if (k === 'cat') {
      curve(c, [104, 74, 126, 74, 118, 44], A, 9); curve(c, [119, 52, 120, 47, 118, 43], '#fff', 9); legs(A, 9.5, ['#fff', B]); done = trunk(35, 22); for (i = 0; i < 4; i++) curve(c, [70 + i * 11, 48, 73 + i * 11, 60, 69 + i * 11, 66], '#cf6a27', 4.5); K.oval(c, 60, 92, 26, 9, '#fff1dc'); done();
    } else if (k === 'sheep') {
      legs('#6b5560', 8, ['#4a3a44', '#5a4753']); wool(c, 75, 73, 32, 20, 13, 10, B); wool(c, 74, 70, 31, 18, 13, 9.5, A); [[62, 66], [80, 62], [94, 74], [72, 80]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], 5, 0.4, 3.6); stroke(c, '#dcd0cb', 2.4); }); K.disc(c, 112, 70, 8, A);
    } else if (k === 'frog') {
      K.oval(c, 100, 92, 19, 15, B, 0.4); K.oval(c, 104, 109, 17, 4.5, '#5cb04a'); done = trunk(35, 25); K.oval(c, 58, 90, 28, 15, '#e3f7b8'); [[80, 56, 5], [94, 64, 6], [84, 70, 3.5]].forEach(function (p) { K.disc(c, p[0], p[1], p[2], '#5cb04a'); }); done();
      K.oval(c, 98, 90, 17, 13, A, 0.4); curve(c, [86, 96, 98, 106, 112, 98], B, 2.6); curve(c, [56, 86, 52, 98, 50, 107], A, 8); [44, 50, 56].forEach(function (x) { K.oval(c, x, 109.5, 4.5, 3.2, A); }); [92, 100, 108].forEach(function (x) { K.oval(c, x, 110, 5, 3.2, A); });
    } else if (k === 'elephant') {
      curve(c, [108, 64, 120, 70, 117, 86], B, 4); K.oval(c, 117, 88, 3.5, 5, '#6476a6'); [47, 63, 86, 102].forEach(function (x, n) { var s = n % 2 ? 0 : -2; c.fillStyle = n % 2 ? A : B; K.box(c, x - 8.5, 78, 17, 34 + s, 6); c.fill(); [-4.5, 0.5, 5.5].forEach(function (d) { K.oval(c, x + d, 109.5 + s, 2.2, 2.4, '#fff'); }); }); done = trunk(39, 28); K.oval(c, 88, 58, 15, 6, 'rgba(255,255,255,.28)', 0.2); done();
    } else {
      c.save(); c.globalAlpha = 0.85; K.oval(c, 92, 40, 15, 23, '#dff4ff', 0.5); K.oval(c, 74, 40, 13, 22, '#f2fbff', -0.1); c.restore(); c.beginPath(); c.ellipse(74, 40, 13, 22, -0.1, 0, 7); stroke(c, 'rgba(120,170,210,.6)', 1.8);
      c.fillStyle = INK; c.beginPath(); c.moveTo(106, 66); c.lineTo(125, 76); c.lineTo(106, 84); c.fill(); [56, 72, 88].forEach(function (x) { curve(c, [x, 92, x - 1, 100, x - 5, 109], INK, 4.5); });
      done = trunk(37, 25); c.fillStyle = INK; [[62, 9], [82, 9], [101, 9]].forEach(function (s) { c.fillRect(s[0], 40, s[1], 70); }); K.oval(c, 72, 57, 28, 6, 'rgba(255,255,255,.3)'); done();
    }
  }

  function eyes(c, x, y, gap, mood) {
    [-1, 1].forEach(function (k) {
      if (mood === 'glee') { c.beginPath(); c.arc(x + k * gap, y + 1.5, 4.2, 3.4, 6.02); stroke(c, INK, 2.8); }
      else { K.oval(c, x + k * gap, y, 3.7, 4.5, INK); K.disc(c, x + k * gap - 1.2, y - 1.7, 1.5, '#fff'); }
    });
  }
  function blush(c, x, y, gap) { K.oval(c, x - gap, y, 4.6, 3, 'rgba(255,90,120,.4)'); K.oval(c, x + gap, y, 4.6, 3, 'rgba(255,90,120,.4)'); }
  // Heads sit around (38, 46), about 25 in radius, face to you.
  function head(c, k, mood) {
    var A = COL[k][0], B = COL[k][1], x = 38, y = 46;
    if (k === 'cow') {
      curve(c, [24, 24, 14, 20, 17, 9], '#e8cfa0', 6); curve(c, [52, 24, 62, 20, 59, 9], '#e8cfa0', 6); K.oval(c, 11, 36, 10, 6, B, 0.35); K.oval(c, 65, 36, 10, 6, B, -0.35); K.oval(c, 11, 37, 6, 3.4, '#ffb1c4', 0.35); K.oval(c, 65, 37, 6, 3.4, '#ffb1c4', -0.35);
      K.oval(c, x, y, 23, 25, B); K.oval(c, x, y - 1.5, 23, 24, A); c.save(); c.beginPath(); c.ellipse(x, y - 1.5, 23, 24, 0, 0, 7); c.clip(); K.oval(c, 53, 37, 13, 16, '#5a4350', 0.2); c.restore(); K.oval(c, 47, 42, 6, 6.5, A);
      K.oval(c, x, 60, 20, 12, '#ffc3d1'); K.oval(c, 31, 58, 2.6, 3.4, '#d9728f'); K.oval(c, 45, 58, 2.6, 3.4, '#d9728f'); eyes(c, x, 42, 9, mood); c.beginPath(); c.arc(x, 62, 5, 0.4, 2.7); stroke(c, '#d9728f', 2.2);
    } else if (k === 'duck') {
      curve(c, [38, 24, 34, 14, 42, 11], A, 5); curve(c, [38, 24, 42, 16, 48, 17], A, 4); K.disc(c, x, y + 1.5, 25, B); K.disc(c, x, y - 0.5, 25, A); eyes(c, x, 41, 11, mood); blush(c, x, 50, 18);
      if (mood === 'glee') K.oval(c, x, 60, 10, 7, '#c4502a'); c.fillStyle = '#ff9a3d'; c.beginPath(); c.moveTo(20, 54); c.quadraticCurveTo(38, 42, 56, 54); c.quadraticCurveTo(50, 62, 38, 60); c.quadraticCurveTo(26, 62, 20, 54); c.fill(); curve(c, [22, 55, 38, 61, 54, 55], '#d9701f', 2); K.oval(c, 34, 51, 1.6, 1, '#b85a18'); K.oval(c, 42, 51, 1.6, 1, '#b85a18');
    } else if (k === 'pig') {
      [[-1, 18], [1, 58]].forEach(function (e) { c.fillStyle = B; c.beginPath(); c.moveTo(e[1] - 9, 33); c.quadraticCurveTo(e[1] + e[0] * 7, 6, e[1] + 9, 30); c.fill(); c.fillStyle = '#f07c9b'; c.beginPath(); c.moveTo(e[1] - 5, 31); c.quadraticCurveTo(e[1] + e[0] * 5, 14, e[1] + 5, 29); c.fill(); });
      K.oval(c, x, y + 1.5, 27, 24, B); K.oval(c, x, y - 0.5, 27, 24, A); eyes(c, x, 40, 13, mood); blush(c, x, 51, 20); K.oval(c, x, 54, 12, 9, '#f58ba8'); K.oval(c, x, 53, 11, 8, '#ff9db6'); K.oval(c, 34, 53, 2.4, 3.6, '#b5506f'); K.oval(c, 42, 53, 2.4, 3.6, '#b5506f'); c.beginPath(); c.arc(x, 63, 4, 0.3, 2.8); stroke(c, '#b5506f', 2);
    } else if (k === 'cat') {
      [[-1, 20], [1, 56]].forEach(function (e) { c.fillStyle = A; c.beginPath(); c.moveTo(e[1] - 11, 36); c.lineTo(e[1] + e[0] * 5, 9); c.lineTo(e[1] + 11, 34); c.fill(); stroke(c, A, 4); c.fillStyle = '#ffb1b8'; c.beginPath(); c.moveTo(e[1] - 5, 31); c.lineTo(e[1] + e[0] * 4, 16); c.lineTo(e[1] + 5, 30); c.fill(); });
      K.oval(c, x, y + 1.5, 26, 23.5, B); K.oval(c, x, y - 0.5, 26, 23.5, A); [[38, 24, 38, 30, 38, 33], [30, 26, 31, 30, 32, 33], [46, 26, 45, 30, 44, 33]].forEach(function (p) { curve(c, p, '#cf6a27', 3.4); }); eyes(c, x, 43, 11.5, mood); K.oval(c, 32, 55, 9, 7, '#fff'); K.oval(c, 44, 55, 9, 7, '#fff');
      c.fillStyle = '#f0607c'; c.beginPath(); c.moveTo(34, 49); c.lineTo(42, 49); c.lineTo(38, 53.5); c.fill(); c.beginPath(); c.arc(34, 54, 4, 0.1, 2.4); stroke(c, INK, 1.8); c.beginPath(); c.arc(42, 54, 4, 0.7, 3); stroke(c, INK, 1.8); [[20, 52, 6, 49], [20, 56, 7, 58], [56, 52, 70, 49], [56, 56, 69, 58]].forEach(function (w) { c.beginPath(); c.moveTo(w[0], w[1]); c.lineTo(w[2], w[3]); stroke(c, 'rgba(90,60,60,.6)', 1.5); });
    } else if (k === 'sheep') {
      K.oval(c, 12, 46, 10, 5.5, '#e8c3b0', -0.4); K.oval(c, 64, 46, 10, 5.5, '#e8c3b0', 0.4); K.oval(c, x, 49, 20, 22, '#e8c3b0'); K.oval(c, x, 48, 19.5, 21, '#ffe0cd'); wool(c, x, 28, 17, 8, 10, 8, B); wool(c, x, 26, 17, 7, 10, 7.5, A); eyes(c, x, 47, 9, mood); blush(c, x, 56, 14); K.oval(c, x, 57, 4, 2.6, '#e58d9b'); c.beginPath(); c.moveTo(38, 59); c.lineTo(38, 62); stroke(c, '#c0707f', 1.8); c.beginPath(); c.arc(x, 60, 5, 0.5, 2.64); stroke(c, '#c0707f', 1.8);
    } else if (k === 'frog') {
      K.disc(c, 21, 27, 12, B); K.disc(c, 55, 27, 12, B); K.disc(c, 21, 26, 11.5, A); K.disc(c, 55, 26, 11.5, A); K.oval(c, x, 51, 30, 21, B); K.oval(c, x, 49, 30, 20.5, A); K.disc(c, 21, 26, 8, '#fff'); K.disc(c, 55, 26, 8, '#fff');
      if (mood === 'glee') eyes(c, x, 26, 17, mood); else { K.disc(c, 23, 27, 4.6, INK); K.disc(c, 53, 27, 4.6, INK); K.disc(c, 21.5, 25, 1.6, '#fff'); K.disc(c, 51.5, 25, 1.6, '#fff'); }
      K.oval(c, 34.5, 43, 1.4, 1.8, '#3f8f3a'); K.oval(c, 41.5, 43, 1.4, 1.8, '#3f8f3a'); blush(c, x, 54, 23); c.beginPath(); c.arc(x, 42, 17, 0.45, 2.7); stroke(c, '#33702f', 2.8);
    } else if (k === 'elephant') {
      K.oval(c, 8, 45, 17, 21, B, 0.1); K.oval(c, 68, 45, 17, 21, B, -0.1); K.oval(c, 8, 46, 11, 15, '#e9b6cc', 0.1); K.oval(c, 68, 46, 11, 15, '#e9b6cc', -0.1); K.oval(c, x, 45, 23, 25, B); K.oval(c, x, 43, 23, 24.5, A); c.fillStyle = '#fff'; [[27, -1], [49, 1]].forEach(function (t) { c.beginPath(); c.moveTo(t[0] - 3, 62); c.lineTo(t[0] + 3, 62); c.quadraticCurveTo(t[0] + t[1] * 5, 72, t[0] + t[1] * 5, 75); c.quadraticCurveTo(t[0] - 3, 72, t[0] - 3, 62); c.fill(); });
      curve(c, [38, 52, 38, 72, 34, 80, 30, 88, 22, 83], B, 14); curve(c, [38, 52, 38, 71, 34, 79, 30, 86, 23, 82], A, 11.5); [60, 67, 74].forEach(function (q) { curve(c, [33.5, q, 38, q + 2, 42, q], B, 1.8); }); eyes(c, x, 40, 12, mood); blush(c, x, 50, 16);
    } else {
      curve(c, [30, 26, 24, 14, 16, 12], INK, 3); curve(c, [46, 26, 52, 14, 60, 12], INK, 3); K.disc(c, 16, 12, 4.5, INK); K.disc(c, 60, 12, 4.5, INK); K.disc(c, x, y + 2, 25, B); K.disc(c, x, y, 25, A); K.oval(c, 30, 33, 9, 4, 'rgba(255,255,255,.45)', -0.3);
      if (mood === 'glee') eyes(c, x, 44, 11, mood); else [-1, 1].forEach(function (q) { K.oval(c, x + q * 11, 44, 6, 8, INK); K.oval(c, x + q * 11 - 1.8, 40.5, 2.2, 2.8, '#fff'); }); blush(c, x, 55, 17); c.beginPath(); c.arc(x, 54, 5, 0.3, 2.84); stroke(c, INK, 2.4);
    }
  }
  function draw(c, a, mood) { body(c, a.body); head(c, a.head, mood || 'ok'); }
  function pic(a, mood) { return K.pic(a.head + a.body + (mood || 'ok'), 140, 124, function (c) { c.translate(9, 4); draw(c, a, mood); }, DOTS * 0.85); }
  var SCALE = [0, 0.66, 0.77, 0.88, 1];
  // Feet at (x, y); wide: the width of the biggest size. squash 1 = normal.
  function put(c, a, x, y, wide, squash, mood, shadow) {
    var w = wide * SCALE[a.size], h = w * 124 / 140, s = squash || 1;
    if (shadow !== false) K.oval(c, x + w * 0.02, y - h * 0.03, w * 0.36, w * 0.075, 'rgba(20,70,30,.2)');
    c.drawImage(pic(a, mood), x - w * 0.53 * (2 - s), y - h * 0.96 * s, w * (2 - s), h * s);
  }
  var BADGE = ['', '#8fc7f0', '#6bcf8a', '#ffb52e', '#ef5f7f'];
  function badge(c, x, y, r, n) {
    var p = K.pic('badge' + n, 40, 40, function (g) { K.disc(g, 20, 20, 19, '#fff'); K.disc(g, 20, 20, 16, BADGE[n]); g.fillStyle = '#fff'; g.font = '900 23px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 20, 21.5); }, DOTS * 0.55);
    c.drawImage(p, x - r, y - r, r * 2, r * 2);
  }

  // This one has something to say: tap it.
  function note(c, x, y, r) {
    c.drawImage(K.pic('note', 48, 48, function (g) { K.disc(g, 24, 24, 23, '#fff'); K.disc(g, 24, 24, 19.5, '#a878e0'); K.oval(g, 18, 32, 5.5, 4.2, '#fff', -0.3); K.oval(g, 31, 29, 5.5, 4.2, '#fff', -0.3); g.beginPath(); g.moveTo(22, 32); g.lineTo(22, 15); g.lineTo(35, 12); g.lineTo(35, 29); g.lineJoin = 'round'; stroke(g, '#fff', 3.2); }, DOTS * 0.6), x - r, y - r, r * 2, r * 2);
  }
  // The bee's honey: the next customer pays double.
  function coin(c, x, y, r) {
    c.drawImage(K.pic('double', 48, 48, function (g) { K.disc(g, 24, 24, 23, '#a86410'); K.disc(g, 24, 24, 20, '#ffc63d'); g.fillStyle = '#7a4408'; g.font = '900 22px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('×2', 24, 25.5); }, DOTS * 0.6), x - r, y - r, r * 2, r * 2);
  }

  // ---------- customers ----------
  var SKIN = ['#ffd9b8', '#d99a6c', '#f3bd90', '#a86e48', '#ffe3cd', '#8a5636'], HAIR = ['#6a3d2a', '#2d2330', '#e0a23c', '#c8553d', '#b9b3c4', '#4a2f22', '#ff7fae'], CLOTH = ['#5b8def', '#ef6f6c', '#49b48a', '#a878e0', '#f2a03d', '#3fb3c8'];
  function guest(no, mood) {
    return K.pic('guest' + no % 42 + mood, 90, 84, function (c) {
      var s = SKIN[no % 6], h = HAIR[no % 7], t = CLOTH[(no * 5 + 1) % 6], kind = no % 5;
      c.fillStyle = t; K.box(c, 16, 62, 58, 40, 20); c.fill(); if (kind === 1 || kind === 3) wool(c, 45, 34, 27, 24, 12, 9, h); else if (kind === 2) { c.fillStyle = h; K.box(c, 17, 16, 56, 54, 24); c.fill(); }
      K.disc(c, 19, 42, 6, s); K.disc(c, 71, 42, 6, s); K.oval(c, 45, 42, 26, 27, s);
      c.save(); c.beginPath(); c.ellipse(45, 42, 26.5, 27.5, 0, 0, 7); c.clip(); c.fillStyle = h; if (kind === 0) { c.fillRect(15, 10, 60, 17); K.oval(c, 30, 26, 16, 8, h, -0.3); } else if (kind === 4) { K.oval(c, 45, 14, 30, 10, h); } else { c.beginPath(); c.moveTo(15, 34); c.quadraticCurveTo(45, 24, 75, 34); c.lineTo(75, 8); c.lineTo(15, 8); c.fill(); } c.restore();
      if (kind === 4) { c.fillStyle = t; K.oval(c, 45, 20, 36, 7, '#e9c46a'); c.fillStyle = '#f4d58a'; K.box(c, 25, 3, 40, 18, 9); c.fill(); c.fillStyle = t; c.fillRect(25, 14, 40, 5); }
      if (no % 4 === 2) { [-1, 1].forEach(function (k) { c.beginPath(); c.arc(45 + k * 10.5, 42, 8, 0, 7); stroke(c, INK, 2); }); c.beginPath(); c.moveTo(43, 42); c.lineTo(47, 42); stroke(c, INK, 2); }
      eyes(c, 45, 42, 10.5, mood === 'glee' ? 'glee' : 'ok'); blush(c, 45, 52, 16); c.beginPath();
      if (mood === 'cross') { c.arc(45, 62, 6, 3.6, 5.8); stroke(c, INK, 2.6); [-1, 1].forEach(function (k) { c.beginPath(); c.moveTo(45 + k * 16, 31); c.lineTo(45 + k * 6, 35); stroke(c, INK, 2.8); }); }
      else if (mood === 'glee') { c.fillStyle = INK; c.arc(45, 53, 7, 0, 3.1416); c.fill(); }
      else { c.arc(45, 52, 6, 0.3, 2.84); stroke(c, INK, 2.6); }
    }, DOTS * 0.9);
  }

  // ---------- the farm ----------
  function rnd(i) { var x = Math.sin(i * 73.31 + 5.7) * 43758.5453; return x - Math.floor(x); }
  function farm(c, w, h, sky, U) {        // sky: where the meadow starts
    var g = c.createLinearGradient(0, 0, 0, sky), i, x, y; g.addColorStop(0, '#58b7e6'); g.addColorStop(1, '#d8f3fb'); c.fillStyle = g; c.fillRect(0, 0, w, sky + 4);
    var sx = w * 0.84, sy = sky * 0.3; K.disc(c, sx, sy, 46 * U, 'rgba(255,240,160,.35)'); K.disc(c, sx, sy, 32 * U, '#ffe56b');
    for (i = 0; i < 3 + w / 260; i++) { x = (i * 0.37 + 0.08) % 1 * w; y = sky * (0.2 + 0.4 * rnd(i + 2)); [[0, 0, 20], [20, 5, 15], [-20, 6, 14], [36, 10, 9]].forEach(function (b) { K.disc(c, x + b[0] * U, y + b[1] * U, b[2] * U, 'rgba(255,255,255,.92)'); }); }
    [['#a5dc86', 44, 210, 0], ['#8bcf6d', 24, 150, 2]].forEach(function (l) { c.fillStyle = l[0]; c.beginPath(); c.moveTo(0, sky + 6); for (x = 0; x <= w + 10; x += 10) c.lineTo(x, sky - (l[1] * (0.6 + 0.4 * Math.sin(x / (l[2] * U) + l[3]))) * U); c.lineTo(w, sky + 6); c.fill(); });
    var bx = w * 0.12, by = sky - 14 * U; c.fillStyle = '#d9483f'; c.fillRect(bx - 24 * U, by - 30 * U, 48 * U, 34 * U); c.fillStyle = '#8b3a36'; c.beginPath(); c.moveTo(bx - 30 * U, by - 28 * U); c.lineTo(bx - 17 * U, by - 48 * U); c.lineTo(bx + 17 * U, by - 48 * U); c.lineTo(bx + 30 * U, by - 28 * U); c.fill(); c.fillStyle = '#fff'; c.fillRect(bx - 9 * U, by - 18 * U, 18 * U, 22 * U); c.fillStyle = '#b8392f'; c.fillRect(bx - 7 * U, by - 16 * U, 14 * U, 20 * U);
    g = c.createLinearGradient(0, sky, 0, h); g.addColorStop(0, '#93d66b'); g.addColorStop(1, '#5fb552'); c.fillStyle = g; c.fillRect(0, sky, w, h - sky);
    for (i = 0; i < w * (h - sky) / 2600; i++) { x = rnd(i + 11) * w; y = sky + 8 + rnd(i + 511) * (h - sky); if (i % 4) curve(c, [x, y, x + 1, y - 5, x + 3, y - 8], i % 2 ? 'rgba(255,255,220,.35)' : 'rgba(40,120,50,.28)', 2); else { var f = ['#fff', '#ffe27a', '#ffb1d0'][i % 3]; for (var k = 0; k < 5; k++) K.disc(c, x + Math.cos(k * 1.257) * 2.6, y + Math.sin(k * 1.257) * 2.6, 2, f); K.disc(c, x, y, 1.7, '#f7a823'); } }
  }
  function nest(c, x, y, w) {
    c.drawImage(K.pic('nest', 100, 60, function (g) { K.oval(g, 50, 40, 46, 17, 'rgba(20,70,30,.2)'); K.oval(g, 50, 34, 45, 18, '#b9803f'); K.oval(g, 50, 30, 38, 12, '#8a5a2b'); for (var i = 0; i < 60; i++) { var a = rnd(i) * 6.28, r = 0.86 + rnd(i + 90) * 0.2, px = 50 + Math.cos(a) * 42 * r, py = 34 + Math.sin(a) * 15 * r; g.beginPath(); g.moveTo(px - 6, py + rnd(i + 5) * 5 - 2); g.lineTo(px + 6, py - rnd(i + 6) * 5 + 2); stroke(g, ['#e8b765', '#d39a4a', '#f3cd84'][i % 3], 2.2); } }, DOTS), x - w / 2, y - w * 0.36, w, w * 0.6);
  }
  function gate(c, x, y, w, open) {
    var s = w / 80;
    c.drawImage(K.pic('gate' + (open ? 1 : 0), 80, 64, function (g) { g.translate(40, 55); drawGate(g, open); }, DOTS), x - 40 * s, y - 55 * s, 80 * s, 64 * s);
  }
  function drawGate(c, open) {
    K.oval(c, 0, 1, 36, 6, 'rgba(20,70,30,.2)'); c.fillStyle = '#a86f3c'; [-32, 26].forEach(function (p) { K.box(c, p, -50, 7, 52, 3); c.fill(); });
    c.fillStyle = open ? '#ffd98a' : '#d99a5a'; [-42, -28, -14].forEach(function (q) { K.box(c, -28, q, 57, 8, 3); c.fill(); }); c.beginPath(); c.moveTo(-24, -8); c.lineTo(25, -38); stroke(c, open ? '#ffd98a' : '#d99a5a', 6);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-4, -30); c.lineTo(8, -21); c.lineTo(-4, -12); c.fill();
  }
  root.Draw = { draw: draw, pic: pic, put: put, badge: badge, note: note, coin: coin, guest: guest, farm: farm, nest: nest, gate: gate, SCALE: SCALE };
})(window);
