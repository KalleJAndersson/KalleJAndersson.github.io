/* Conga-tulations: how everything looks. The ballroom is painted once; every dancer is a ready-made picture. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, R = root.Rules, P = A.P, D = A.D, O = A.O, B = A.R, lin = A.lin, both = A.both, INK = '#2b2140', GOLD = '#f2c14e', GOLD2 = '#b87a1e';
  // head, shirt, its shadow, trousers, fur of the paws
  var KIND = [['🐸', '#ffd23f', '#d99a1c', '#2f8f6f', '#66c556'], ['🦁', '#e8505b', '#b32f45', '#3b3f7a', '#ffc956'], ['🐨', '#ff9ad1', '#d9609f', '#5b4a9a', '#a3b1c4'], ['🐼', '#36c2b4', '#1f8a86', '#7a3b8f', '#3a3445'], ['🐷', '#7a6cf0', '#5446b8', '#274b7a', '#ffa9c1'], ['🦊', '#7fd957', '#4a9c35', '#6b3a2a', '#f58a35']];

  // The pictures of the heads load by themselves; until then a dancer has a plain head, and then everything is drawn again.
  function ready(then) { var left = KIND.length; KIND.forEach(function (k) { var i = root.Animals.img(k[0]); function ok() { if (!--left) then(); } if (i.complete && i.naturalWidth) ok(); else { i.addEventListener('load', ok); i.addEventListener('error', ok); } }); }
  function face(c, name, x, y, size) { var i = root.Animals.img(name); if (i.complete && i.naturalWidth) c.drawImage(i, x - size / 2, y - size * 0.56, size, size * 1.1); else D(c, x, y, size * 0.4, '#e8c9a0'); }

  // pose 0..3: step left, together, step right, kick. Drawn with the feet at 0, 40 in a box of 110 x 150.
  function body(c, k, pose) {
    var lean = pose === 0 ? -1 : pose === 2 ? 1 : 0, kick = pose === 3;
    P(c, 'M-9 14 L' + (-10 - lean * 3) + ' 36', null, k[3], 13);
    if (kick) P(c, 'M9 14 L25 27', null, k[3], 13); else P(c, 'M9 14 L' + (10 - lean * 3) + ' ' + (36 - Math.abs(lean) * 3), null, k[3], 13);
    O(c, -12 - lean * 3, 39, 10, 5.5, INK); if (kick) O(c, 31, 27, 9, 6, INK, -0.5); else O(c, 13 - lean * 3, 39 - Math.abs(lean) * 3, 10, 5.5, INK);
    P(c, 'M-20 20 Q-25 -10 -15 -18 H15 Q25 -10 20 20 Q0 27 -20 20Z', lin(c, -18, 24, k[1], k[1], k[2]));
    P(c, 'M0 -16 V22', null, 'rgba(255,255,255,.55)', 3); [-6, 4, 14].forEach(function (y) { D(c, 0, y, 2.2, '#fff'); });
    P(c, 'M-21 14 Q0 22 21 14', null, 'rgba(255,255,255,.35)', 5);
    both(function (s) {      // ruffled sleeves, paws in the air
      var up = s === lean ? -14 : lean ? 6 : -8;
      P(c, 'M' + s * 17 + ' -8 Q' + s * 31 + ' ' + (-4 + up * 0.4) + ' ' + s * 35 + ' ' + (-8 + up), null, k[4], 9); D(c, s * 36, -9 + up, 7, k[4]);
      P(c, 'M' + s * 13 + ' -15 Q' + s * 30 + ' -18 ' + s * 28 + ' -2 Q' + s * 20 + ' 4 ' + s * 14 + ' 1Z', '#fff'); P(c, 'M' + s * 13 + ' -15 Q' + s * 27 + ' -17 ' + s * 25 + ' -5 Q' + s * 19 + ' 0 ' + s * 14 + ' -2Z', k[1]);
    });
  }
  function dancer(kind, pose, star, u) {
    return A.unit('dancer' + kind + pose + (star ? 's' : ''), 110, 160, u * 1.12, function (c) {
      c.translate(0, 30); var k = KIND[kind], lean = pose === 0 ? -1 : pose === 2 ? 1 : 0; O(c, 0, 41, 30, 7, 'rgba(60,20,40,.24)'); body(c, k, pose);
      c.save(); c.translate(lean * 3, -40); c.rotate(lean * 0.13); face(c, k[0], 0, 0, 68);
      if (star) { P(c, 'M-24 -28 L-28 -54 L-13 -41 L0 -60 L13 -41 L28 -54 L24 -28 Q0 -20 -24 -28Z', lin(c, -60, -24, '#ffe88a', '#f5b52e'), '#a8650f', 3); D(c, 0, -39, 4.5, '#e8505b'); both(function (s) { D(c, s * 15, -34, 3, '#5ad1ff'); }); }
      c.restore();
    });
  }
  // The leader: a toucan in a top hat with two maracas.
  function leader(pose, u, dizzy) {
    return A.unit('leader' + pose + (dizzy ? 'd' : ''), 150, 180, u * 1.2, function (c) {
      c.translate(0, 36); var lean = pose === 0 ? -1 : pose === 2 ? 1 : 0, kick = pose === 3;
      O(c, 0, 41, 31, 7, 'rgba(60,20,40,.28)');
      P(c, 'M-8 20 L' + (-9 - lean * 3) + ' 38', null, '#ff8a2e', 6); P(c, kick ? 'M8 20 L24 30' : 'M8 20 L' + (9 - lean * 3) + ' 38', null, '#ff8a2e', 6); O(c, -12 - lean * 3, 39, 10, 4.5, '#ff8a2e'); if (kick) O(c, 29, 30, 9, 4.5, '#ff8a2e', -0.5); else O(c, 13 - lean * 3, 39, 10, 4.5, '#ff8a2e');
      both(function (s) {
        var up = s === lean ? -20 : lean ? 2 : -10; c.save(); c.translate(s * 20, -4); P(c, 'M0 0 Q' + s * 16 + ' 2 ' + s * 21 + ' ' + (up - 4), null, '#2b2a45', 12);
        P(c, 'M' + s * 21 + ' ' + (up - 2) + ' L' + s * 27 + ' ' + (up - 20), null, '#8a5a34', 4.5); O(c, s * 30, up - 30, 10, 13, '#e8505b', s * 0.3); O(c, s * 30, up - 30, 10, 3.5, '#ffe27a', s * 0.3); O(c, s * 27, up - 36, 3, 4, 'rgba(255,255,255,.6)', s * 0.3); c.restore();
      });
      P(c, 'M-22 24 Q-30 -20 -16 -40 H16 Q30 -20 22 24 Q0 34 -22 24Z', lin(c, -40, 28, '#3c3a5e', '#25233c')); P(c, 'M-13 22 Q-17 -16 0 -26 Q17 -16 13 22 Q0 28 -13 22Z', '#fff6df');
      P(c, 'M0 -12 L-13 -19 V-5Z M0 -12 L13 -19 V-5Z', '#e8505b'); D(c, 0, -12, 3.6, '#b32f45');
      c.save(); c.translate(lean * 3, -44); c.rotate(lean * 0.12);
      D(c, 0, 0, 27, '#2b2a45'); O(c, 0, 8, 20, 17, '#fff6df');
      both(function (s) { D(c, s * 13, -4, 9.5, '#5ad1ff'); if (dizzy) P(c, 'M' + (s * 13 - 5) + ' -9 l10 10 m0 -10 l-10 10', null, INK, 3); else { D(c, s * 13, -4, 6, INK); D(c, s * 13 - 2, -6.5, 2.2, '#fff'); } });
      P(c, 'M-15 4 Q0 -6 15 4 Q22 22 4 31 Q-14 26 -15 4Z', lin(c, 0, 31, '#ffd23f', '#ff8a2e', '#e8505b')); P(c, 'M-14 13 Q2 20 17 12', null, 'rgba(120,40,20,.55)', 2.4); P(c, 'M3 31 Q10 27 14 20 Q10 30 3 31Z', INK);
      O(c, 0, -22, 32, 7, INK); P(c, 'M-20 -24 L-23 -58 Q0 -65 23 -58 L20 -24 Q0 -18 -20 -24Z', lin(c, -62, -20, '#5b3a8f', '#38245f')); P(c, 'M-20.5 -30 Q0 -24 20.5 -30 L21.4 -39 Q0 -33 -21.4 -39Z', GOLD); P(c, 'M14 -34 Q20 -56 32 -58 Q30 -42 18 -32Z', '#ff7a5c'); O(c, -10, -50, 3.6, 8, 'rgba(255,255,255,.25)', 0.1);
      c.restore();
    });
  }
  function waiter(pose, u) {
    return A.unit('waiter' + pose, 130, 160, u * 1.12, function (c) {
      c.translate(0, 30); O(c, 0, 41, 30, 7, 'rgba(60,20,40,.24)'); var q = pose ? 5 : -5;
      P(c, 'M-8 16 L' + (-8 - q) + ' 36 M8 16 L' + (8 - q) + ' 36', null, '#23233a', 12); O(c, -11 - q, 39, 10, 5, '#111'); O(c, 11 - q, 39, 10, 5, '#111');
      P(c, 'M-20 22 Q-24 -10 -15 -18 H15 Q24 -10 20 22 Q0 28 -20 22Z', '#fff'); P(c, 'M-20 22 Q-24 -10 -15 -18 H-7 L0 6 L7 -18 H15 Q24 -10 20 22 Q0 28 -20 22Z', '#2b2b45'); P(c, 'M0 -13 L-9 -18 V-8Z M0 -13 L9 -18 V-8Z', '#e8505b');
      P(c, 'M-17 -6 Q-30 4 -20 14', null, '#2b2b45', 9); P(c, 'M17 -8 Q34 -8 34 -28', null, '#2b2b45', 9); D(c, 34, -31, 6, '#fff');
      face(c, '🐱', 0, -40, 62);
      O(c, 34, -40, 24, 6, '#9fb0c4'); O(c, 34, -42, 24, 6, '#e6eef7'); [[24, '#ffd23f'], [36, '#ff7a8e'], [47, '#7fe0c4']].forEach(function (g) { P(c, 'M' + (g[0] - 5) + ' -60 h10 l-4 9 v6 h4 h-10 h4 v-6Z', g[1], '#fff', 1.6); });
    });
  }
  function table(u) {
    return A.unit('table', 130, 140, u * 0.98, function (c) {
      O(c, 0, 48, 44, 12, 'rgba(60,20,40,.26)'); P(c, 'M-46 0 L-38 44 Q0 60 38 44 L46 0Z', lin(c, 0, 54, '#fff', '#f3dbe0', '#d9b4c4')); P(c, 'M-26 12 L-22 48 M0 14 V52 M26 12 L22 48', null, 'rgba(180,110,140,.35)', 3); O(c, 0, 0, 47, 22, '#fff'); O(c, 0, -1, 40, 17, '#ffe6ea');
      B(c, -22, -36, 10, 30, 5, '#2f8f6f'); B(c, -20, -48, 6, 16, 3, '#2f8f6f'); B(c, -22, -26, 10, 11, 2, '#fff2c9'); P(c, 'M8 -30 h16 l-6 13 v10 h5 h-14 h5 v-10Z', '#ffd98a', '#fff', 2.4);
      O(c, 0, 2, 10, 4, '#c94b62'); both(function (s) { D(c, s * 6, -8, 6, s < 0 ? '#ff7a8e' : '#ffd23f'); }); D(c, 0, -13, 6.5, '#fff'); D(c, 0, -13, 2.4, GOLD);
    });
  }
  // The taxi from the side, driving to the right.
  function taxi(u) {
    return A.unit('taxi', 230, 110, u * 0.98, function (c) {
      O(c, 0, 46, 100, 8, 'rgba(0,0,0,.35)'); P(c, 'M-100 40 Q-108 2 -80 0 L-58 -2 L-38 -34 Q0 -42 40 -34 L62 -4 Q100 0 104 18 V40Z', lin(c, -40, 42, '#ffe27a', '#ffc928', '#e59a12'));
      P(c, 'M-47 -4 L-31 -27 Q-14 -31 -4 -31 V-4Z M6 -31 Q24 -31 34 -27 L49 -4 H6Z', '#bfeaf5'); P(c, 'M-36 -6 L-20 -28 M18 -6 L30 -26', null, 'rgba(255,255,255,.75)', 5);
      for (var i = 0; i < 16; i++) B(c, -96 + i * 12, 14 + (i % 2) * 6, 12, 6, 0, INK); for (i = 0; i < 16; i++) B(c, -96 + i * 12, 14 + (i % 2 ? 0 : 6), 12, 6, 0, '#fff');
      B(c, -24, -53, 48, 17, 6, INK); B(c, -20, -50, 40, 11, 4, '#fff6cf'); c.fillStyle = INK; c.font = '900 11px ' + A.FONT; c.textAlign = 'center'; c.fillText('TAXI', 0, -40.5);
      D(c, 97, 14, 7, '#fffbe0'); D(c, -98, 15, 5, '#e8505b'); both(function (s) { D(c, s * 60, 38, 19, INK); D(c, s * 60, 38, 10, '#cfd6e4'); D(c, s * 60, 38, 4, INK); });
    });
  }
  function heart(on) { return A.unit('heart' + on, 60, 56, 70, function (c) { P(c, 'M0 22 C-36 -4 -20 -30 0 -11 C20 -30 36 -4 0 22Z', on ? '#ff5a6e' : 'rgba(255,255,255,.25)', on ? '#fff' : 'rgba(255,255,255,.4)', 4); }); }
  function cab(size) { return A.unit('cab', 100, 60, size, function (c) { P(c, 'M-44 18 Q-46 0 -32 0 L-22 -18 H16 L30 -1 Q46 0 45 18Z', '#4a2508'); P(c, 'M-18 -2 L-13 -12 H-2 V-2Z M4 -12 H12 L20 -2 H4Z', '#ffcf4a'); both(function (s) { D(c, s * 25, 18, 9, '#4a2508'); D(c, s * 25, 18, 4, '#ffcf4a'); }); }); }

  function spot(size, rgb) { return K.pic('spot' + rgb + Math.round(size), size, size, function (c) { var g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); g.addColorStop(0, 'rgba(' + rgb + ',.62)'); g.addColorStop(0.55, 'rgba(' + rgb + ',.36)'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }, 1); }

  // ---------- the ballroom ----------
  function fan(c, x, y, r, color, w) { for (var i = 1; i <= 4; i++) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.arc(x, y, r * i / 4, Math.PI, 0); c.stroke(); } for (i = 1; i < 6; i++) { var a = Math.PI + i * Math.PI / 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); } }
  function palm(c, x, y, k) {
    c.save(); c.translate(x, y); c.scale(k, k); O(c, 0, 4, 40, 9, 'rgba(0,20,30,.35)');
    for (var i = 0; i < 9; i++) { var a = -2.75 + i * 0.295, l = 78 - Math.abs(i - 4) * 5, ex = Math.cos(a) * l, ey = -46 + Math.sin(a) * l; P(c, 'M0 -44 Q' + ex * 0.55 + ' ' + (ey - 26) + ' ' + ex + ' ' + (ey + 14) + ' Q' + ex * 0.45 + ' ' + (ey + 6) + ' 0 -44Z', i % 2 ? '#2f9e6e' : '#1f7d5a'); }
    P(c, 'M-24 -46 H24 L17 2 Q0 9 -17 2Z', lin(c, -46, 4, '#ffd978', '#d08a1a')); B(c, -28, -52, 56, 11, 5, '#ffe7a0'); P(c, 'M-20 -28 H20', null, '#a8650f', 3); c.restore();
  }
  // bx, by: the upper left corner of the floor, u: a tile
  function room(c, w, h, bx, by, u) {
    var W = R.W, H = R.H, x, y, fw = W * u, fh = H * u, i, f = Math.max(46, u * 1.5);
    c.fillStyle = lin(c, 0, h, '#0f5c66', '#0b454f', '#08343f'); c.fillRect(0, 0, w, h);
    for (y = 0; y * f * 0.5 < h + f; y++) for (x = -1; x * f < w + f; x++) fan(c, x * f + (y % 2 ? f / 2 : 0), y * f * 0.5, f / 2 - 2, 'rgba(242,193,78,.17)', 1.4);
    // the street outside, above and below
    [[0, by - u * 0.28, -1], [by + fh + u * 0.28, h, 1]].forEach(function (s) { if (s[1] - s[0] < 4) return; c.fillStyle = '#26304d'; c.fillRect(bx - u * 0.3, s[2] < 0 ? Math.max(0, s[1] - u * 1.7) : s[0], fw + u * 0.6, Math.min(u * 1.7, s[1] - s[0]));
      var sy = s[2] < 0 ? s[1] - u * 0.98 : s[0] + u * 0.98; c.fillStyle = 'rgba(255,231,160,.35)'; for (i = 0; i < 9; i++) c.fillRect(bx + (i * 1.3 + 0.1) * u, sy, u * 0.6, u * 0.07); });
    // walls and the gold frame
    c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 24; B(c, bx - u * 0.36, by - u * 0.36, fw + u * 0.72, fh + u * 0.72, u * 0.34, GOLD2); c.restore();
    B(c, bx - u * 0.32, by - u * 0.32, fw + u * 0.64, fh + u * 0.64, u * 0.3, GOLD); B(c, bx - u * 0.2, by - u * 0.2, fw + u * 0.4, fh + u * 0.4, u * 0.2, '#a8324a'); B(c, bx - u * 0.07, by - u * 0.07, fw + u * 0.14, fh + u * 0.14, u * 0.1, '#ffe7a0');
    c.save(); c.beginPath(); c.rect(bx, by, fw, fh); c.clip();
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var px = bx + x * u, py = by + y * u, odd = (x + y) % 2, v = A.rnd(x * 7 + y * 31) * 0.07;
      c.fillStyle = odd ? '#ffc9b5' : '#fff0dc'; c.fillRect(px, py, u + 1, u + 1); c.fillStyle = 'rgba(190,90,80,' + v + ')'; c.fillRect(px, py, u + 1, u + 1);
      c.strokeStyle = odd ? 'rgba(255,255,255,.35)' : 'rgba(230,150,120,.22)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px + u * 0.2, py + u * A.rnd(x + y * 9)); c.lineTo(px + u * 0.8, py + u * A.rnd(x * 5 + y)); c.stroke();
    }
    // the star in the middle of the floor
    var mx = bx + fw / 2, my = by + fh / 2, r = u * 3.6;
    c.globalAlpha = 0.5; A.ring(c, mx, my, r, GOLD, u * 0.1); A.ring(c, mx, my, r * 0.86, GOLD, u * 0.05);
    for (i = 0; i < 16; i++) { c.save(); c.translate(mx, my); c.rotate(i * Math.PI / 8); P(c, 'M0 0 L' + r * 0.075 + ' ' + -r * 0.3 + ' L0 ' + -r * (i % 2 ? 0.6 : 0.84) + ' L' + -r * 0.075 + ' ' + -r * 0.3 + 'Z', i % 2 ? '#ff9d84' : '#f2c14e'); c.restore(); }
    D(c, mx, my, r * 0.14, '#fff0dc'); c.globalAlpha = 1;
    var g = c.createRadialGradient(mx, my, u * 2, mx, my, fh * 0.62); g.addColorStop(0, 'rgba(255,250,225,.4)'); g.addColorStop(0.6, 'rgba(255,230,190,0)'); g.addColorStop(1, 'rgba(150,40,70,.24)'); c.fillStyle = g; c.fillRect(bx, by, fw, fh); c.restore();
    // beside the floor on a wide screen
    var side = bx - u * 0.4; if (side > 110) { var k = Math.min(1.7, side / 170); [side * 0.5, w - side * 0.5].forEach(function (q) { palm(c, q, h - 30, k * 1.12); }); }
  }
  // The band beside the floor on a wide screen: who plays, hit = 1 just after a beat.
  var BAND = [['🐻', '#e8505b'], ['🐯', '#36c2b4'], ['🦉', '#ffd23f'], ['🐵', '#7a6cf0']];
  function drummer(i, size) {
    return A.unit('drum' + i, 120, 150, size, function (c) {
      var k = BAND[i % 4]; O(c, 0, 62, 48, 10, 'rgba(0,20,30,.35)'); P(c, 'M-28 40 Q-32 -4 -18 -12 H18 Q32 -4 28 40Z', k[1]); face(c, k[0], 0, -38, 66);
      P(c, 'M-30 12 L-22 58 Q0 66 22 58 L30 12Z', lin(c, 10, 62, '#c9743c', '#8a4526')); P(c, 'M-26 18 L-14 56 L-4 20 L6 58 L16 20 L22 54', null, '#ffe7a0', 2.6); O(c, 0, 12, 31, 11, '#fff3df'); c.strokeStyle = GOLD; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 12, 31, 11, 0, 0, 7); c.stroke();
      both(function (s) { P(c, 'M' + s * 22 + ' -4 Q' + s * 34 + ' 2 ' + s * 15 + ' 10', null, k[1], 11); O(c, s * 13, 10, 8, 6, '#fff'); });
    });
  }

  root.Draw = { spot: spot, KIND: KIND, ready: ready, dancer: dancer, leader: leader, waiter: waiter, table: table, taxi: taxi, heart: heart, cab: cab, room: room, palm: palm, drummer: drummer };
})(window);
