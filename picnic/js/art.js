/* Picnic Pack: the pictures. A meadow behind the start screen, short grass from above behind the blanket,
 * and the food on the tiles (drawn in shared/toons.js). */
(function () {
  'use strict';
  var S = Scenery, P = S.path, O = S.oval, D = S.disc, Q = S.box, T = Toons;
  function id(n) { return document.getElementById(n); }

  function small(px, draw) {   // drawn on a 100 x 100 square
    var c = document.createElement('canvas'), k = Math.min(3, window.devicePixelRatio || 1), x = c.getContext('2d');
    c.width = c.height = Math.round(px * k); c.style.width = c.style.height = '100%'; x.scale(c.width / 100, c.height / 100); draw(x); return c;
  }
  function ant(c) {
    c.lineCap = c.lineJoin = 'round';
    P(c, 'M44 60L30 50L20 58M50 62L46 80L36 86M57 60L68 78L80 82M42 44L28 36L20 40M58 42L74 34L84 40', null, '#fff', 11);
    [[36, 66, 20, 17], [52, 52, 13, 12], [66, 36, 19, 17]].forEach(function (b) { O(c, b[0], b[1], b[2] + 3.5, b[3] + 3.5, '#fff'); });
    P(c, 'M44 60L30 50L20 58M50 62L46 80L36 86M57 60L68 78L80 82M42 44L28 36L20 40M58 42L74 34L84 40', null, '#4a2438', 5);
    P(c, 'M60 22Q56 8 46 8M74 22Q78 8 90 10', null, '#4a2438', 4.5); D(c, 46, 8, 4, '#4a2438'); D(c, 90, 10, 4, '#4a2438');
    O(c, 36, 66, 20, 17, '#7a3350'); O(c, 52, 52, 13, 12, '#8f3f5e'); O(c, 66, 36, 19, 17, '#a34b6d'); O(c, 31, 60, 8, 5, 'rgba(255,255,255,.35)', -0.5);
    [59, 73].forEach(function (x) { D(c, x, 34, 5.5, '#fff'); D(c, x + 1, 35, 3, S.INK); }); P(c, 'M60 43Q66 48 72 43', null, S.INK, 2.6);
  }
  function hill(c) {
    O(c, 50, 84, 44, 10, 'rgba(80,30,20,.25)'); P(c, 'M8 84C22 78 28 34 42 26Q50 21 58 26C72 34 78 78 92 84Q50 98 8 84Z', '#8f5a32'); P(c, 'M14 82C26 74 32 38 44 30Q50 27 54 30C62 40 62 74 70 88Q40 92 14 82Z', '#b87a48');
    O(c, 50, 29, 11, 5.5, '#3d2018'); [[30, 70], [44, 58], [60, 72], [70, 62], [40, 80], [54, 44]].forEach(function (q) { D(c, q[0], q[1], 2.6, '#6e4124'); });
  }

  // One tile of food: a soft sweet-looking square with the drawing on it.
  window.Art = {
    ant: function (px) { return small(px, ant); },
    hill: function (px) { return small(px, hill); },
    tile: function (el, F, px) {
      el.style.setProperty('--c', F.color);
      el.textContent = '';
      if (!T.has(F.emoji)) { el.textContent = F.emoji; el.style.fontSize = px * 0.6 + 'px'; return; }
      var pic = T.el(F.emoji, Math.round(px * 0.86)); pic.className = 'pic'; el.appendChild(pic);
    }
  };

  // The blanket lies in the grass: wide in front, narrow at the back.
  function blanket(c, x, y, w, h) {
    var top = w * 0.36, i, j, n = 10, m = 6;
    function px(u, v) { var half = top + (w / 2 - top) * v; return [x + (u - 0.5) * 2 * half, y + h * (v * 0.75 + v * v * 0.25)]; }
    c.fillStyle = 'rgba(30,70,30,.28)'; c.beginPath(); [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(function (q) { var p = px(q[0], q[1]); c.lineTo(p[0], p[1] + 9); }); c.fill();
    for (i = 0; i < n; i++) for (j = 0; j < m; j++) {
      c.fillStyle = i % 2 && j % 2 ? '#e2453f' : i % 2 || j % 2 ? '#f58a80' : '#fff6ea';
      c.beginPath(); [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].forEach(function (q) { var p = px(q[0] / n, q[1] / m); c.lineTo(p[0], p[1]); }); c.closePath(); c.fill(); c.strokeStyle = c.fillStyle; c.lineWidth = 0.8; c.stroke();
    }
  }
  function basket(c, x, y, k) {
    S.at(c, x, y, k, function () {
      O(c, 0, 4, 74, 12, 'rgba(80,20,20,.25)');
      P(c, 'M-52 -56C-50 -130 50 -130 52 -56', null, '#7d4d22', 11); P(c, 'M-52 -56C-50 -130 50 -130 52 -56', null, '#c98a4b', 6);
      T.draw(c, '🥖', 22, -76, 74); T.draw(c, '🍇', -30, -72, 50); T.draw(c, '🥐', 0, -66, 46);
      P(c, 'M-66 -56H66L56 2Q0 12 -56 2Z', S.lin(c, -56, 8, ['#e0a862', '#b87838']));
      for (var r = 0; r < 4; r++) for (var i = -5; i <= 5; i++) P(c, 'M' + (i * 11.4 - 5) + ' ' + (-42 + r * 12) + ' q5 ' + ((i + r) % 2 ? -6 : 6) + ' 10 0', null, (i + r) % 2 ? '#8f5a28' : '#f0c587', 3.4);
      Q(c, -70, -62, 140, 13, 6.5, '#8f5a28'); Q(c, -70, -64, 140, 11, 5.5, '#d99a55');
      P(c, 'M-44 -63H18L10 -30L-4 -40L-14 -26L-28 -40L-38 -32Z', '#fff6ea'); P(c, 'M-36 -60L-30 -44M-18 -60L-14 -34M0 -60L-2 -44M-42 -54H14', null, '#e2453f', 3);
    });
  }
  function bear(c, x, y, k) {   // sits at the blanket with a napkin on
    S.at(c, x, y, k, function () {
      O(c, 0, 2, 52, 9, 'rgba(30,70,30,.25)');
      O(c, 0, -34, 38, 36, '#a8683a'); O(c, 0, -26, 24, 24, '#e2b483');
      [-1, 1].forEach(function (s) { O(c, s * 34, -5, 16, 12, '#8f5530'); O(c, s * 38, -6, 8, 7, '#e2b483'); D(c, s * 27, -112, 13, '#a8683a'); D(c, s * 27, -112, 7, '#e2b483'); });
      O(c, 0, -88, 36, 31, '#b97644'); O(c, 0, -78, 17, 13, '#f0cda3'); O(c, 0, -85, 6, 4.4, S.INK);
      [-1, 1].forEach(function (s) { D(c, s * 15, -94, 4.6, S.INK); D(c, s * 15 - 1.5, -96, 1.7, '#fff'); O(c, s * 25, -83, 6, 4, 'rgba(255,90,110,.45)'); });
      P(c, 'M-7 -77Q0 -69 7 -77', null, S.INK, 2.6);
      P(c, 'M-24 -60Q0 -52 24 -60L10 -26L0 -34L-10 -26Z', '#fff6ea'); P(c, 'M-10 -56L-5 -36M10 -56L5 -36M-19 -50H19', null, '#e2453f', 2.6);
      P(c, 'M-32 -46Q-46 -26 -20 -22M32 -46Q46 -26 20 -22', null, '#a8683a', 15);
      T.draw(c, '🥪', 0, -22, 40);
    });
  }
  function meadow(c, w, h) {
    var r = S.rand(31), hz = h * 0.3, i, u = Math.min(1.35, w / 390, h / 640 * 1.1);
    c.fillStyle = S.lin(c, 0, hz + 30, ['#4fb4ee', '#a5dcf7', '#fff3d2']); c.fillRect(0, 0, w, hz + 60);
    S.glow(c, w * 0.84, h * 0.08, h * 0.24, '255,240,170', 0.95); D(c, w * 0.84, h * 0.08, 27 * u, '#fff3b0');
    S.hills(c, w, h, hz + 4, 46, 190, '#a8dcc0', 5); S.hills(c, w, h, hz + 22, 34, 230, '#8ad08a', 9);
    for (i = 0; i < w / 90; i++) S.tree(c, i * 95 + r(0, 40), hz + 34 + r(0, 12), r(0.42, 0.62));
    c.fillStyle = S.lin(c, hz, h, ['#9be06a', '#6fc552', '#4aa548']); c.beginPath(); c.moveTo(0, hz + 42); c.quadraticCurveTo(w * 0.35, hz + 14, w, hz + 44); c.lineTo(w, h); c.lineTo(0, h); c.fill();
    S.tree(c, -6, hz + 122, 1.75 * u); S.tree(c, w + 8, hz + 96, 1.3 * u, '#ffc3dc', '#ff94bd', '#d8648f');
    for (i = 0; i < w * h / 7000; i++) { var y = r(hz + 60, h), x = r(0, w), k = 0.35 + (y - hz) / h * 0.7; if (r() < 0.62) S.tuft(c, x, y, k, r() < 0.5 ? '#4fa345' : '#8bd75c'); else S.flower(c, x, y, k * 0.8, ['#fff', '#ff9ac0', '#ffd23f', '#b79cff'][Math.floor(r(0, 4))], '#ffb52e'); }
  }
  function spread(c, w, h) {
    var bw = Math.min(w * 1.04, 760), k = bw / 420, bh = Math.min(h * 0.27, 210 * k), y = h - bh - 14;
    var m = Math.min(k, bh / 165);
    bear(c, w / 2 + bw * 0.29, y + 40 * m, 0.92 * m);
    blanket(c, w / 2, y, bw, bh);
    basket(c, w / 2 - bw * 0.23, y + 62 * m, 0.92 * m);
    [['🍉', 0.02, 0.36, 60], ['🍰', 0.2, 0.62, 54], ['🍓', -0.06, 0.74, 34], ['🥧', -0.27, 0.8, 62], ['🍋', 0.36, 0.42, 34], ['🫐', 0.37, 0.84, 38]].forEach(function (f) {
      var fx = w / 2 + bw * f[1], fy = y + bh * f[2]; O(c, fx, fy + f[3] * m * 0.4, f[3] * m * 0.56, f[3] * m * 0.17, '#fff'); O(c, fx, fy + f[3] * m * 0.38, f[3] * m * 0.44, f[3] * m * 0.11, '#dfe7f0'); T.draw(c, f[0], fx, fy, f[3] * m);
    });
  }
  function grass(c, w, h) {   // seen from above, behind the board
    var r = S.rand(77), i;
    c.fillStyle = S.lin(c, 0, h, ['#93d965', '#6cc050', '#58ad4a']); c.fillRect(0, 0, w, h);
    for (i = 0; i < w * h / 9000; i++) O(c, r(0, w), r(0, h), r(30, 90), r(16, 40), i % 2 ? 'rgba(190,240,120,.2)' : 'rgba(40,120,50,.12)', r(-0.5, 0.5));
    for (i = 0; i < w * h / 2600; i++) S.tuft(c, r(0, w), r(0, h), r(0.5, 0.95), r() < 0.5 ? '#4fa345' : '#a5e572');
    for (i = 0; i < w * h / 11000; i++) S.flower(c, r(0, w), r(0, h), r(0.6, 0.95), ['#fff', '#ff9ac0', '#ffd23f', '#b79cff'][Math.floor(r(0, 4))], '#ffb52e', false);
    for (i = 0; i < 9; i++) D(c, i % 2 ? r(-20, 40) : w - r(-20, 40), r(0, h * 0.35), r(30, 64), 'rgba(20,70,40,.14)');
  }

  function butterfly(c, x, y, k, t, a, b) {
    var f = 0.35 + 0.65 * Math.abs(Math.sin(t * 9));
    S.at(c, x, y, k, function () { [-1, 1].forEach(function (s) { O(c, s * 7 * f, -4, 8 * f, 8, a, s * 0.4); O(c, s * 5 * f, 5, 5.5 * f, 5.5, b, -s * 0.4); }); Q(c, -1.4, -8, 2.8, 17, 1.4, S.INK); });
  }
  function ants(c, w, y, t, load) {
    for (var i = 0; i < 6; i++) {
      var x = (t * 16 + i * 25) % (w + 190) - 30, b = Math.sin(t * 12 + i) * 0.8;
      [-3, 0, 3].forEach(function (q, j) { var s = Math.sin(t * 14 + j * 2 + i) * 2; P(c, 'M' + (x + q) + ' ' + (y + b) + 'l' + s + ' 5', null, S.INK, 1.2); });
      O(c, x - 5, y + b, 3.6, 2.8, S.INK); D(c, x, y + b, 2.1, S.INK); D(c, x + 4.6, y - 1 + b, 2.7, S.INK);
      if (load[i]) S.put(c, load[i], x, y - 8 + b, 1);
    }
  }
  var load = null;
  S.mount({
    scene: function () { return id('home').classList.contains('hidden') ? 'play' : 'home'; },
    still: function (c, w, h, s) { if (s === 'home') { meadow(c, w, h); spread(c, w, h); } else grass(c, w, h); },
    live: function (c, w, h, t, s) {
      load = load || ['🍓', 0, '🧀', 0, '🍇', 0].map(function (f) { return f && S.pic('ant' + f, 18, 18, function (d) { T.draw(d, f, 0, 0, 15); }); });
      if (s === 'home') {
        [[0.2, 0.09, 0.62, 5], [0.62, 0.19, 0.42, 3.4]].forEach(function (q) { S.put(c, S.pic('cl', 130, 70, function (d) { S.cloud(d, 0, 6, 1); }), (w * q[0] + t * q[3]) % (w + 160) - 80, h * q[1], q[2] * 1.3); });
        butterfly(c, w * 0.5 + Math.sin(t * 0.5) * w * 0.38, h * 0.62 + Math.sin(t * 1.3) * 26, 1, t, '#ff9ac0', '#ffd23f');
        ants(c, w, h - 9, t, load);
      } else {
        butterfly(c, w * 0.5 + Math.sin(t * 0.31) * w * 0.55, h * 0.5 + Math.sin(t * 0.23 + 1) * h * 0.45, 1, t, '#fff', '#ffd23f');
        ants(c, w, h - 7, t, load);
      }
    }
  });
  T.fill(document);
})();
