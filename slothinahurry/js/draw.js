/* Sloth in a Hurry: how everything looks. Pictures are made once and copied; game.js turns the jungle's units into pixels. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, rnd = A.rnd, lin = A.lin, both = A.both, LONG = 1200, INK = '#2b2430';
  var ZONES = [
    { sky: ['#4fc3d9', '#a7ead6', '#fff3c4'], far: ['#7fcfb8', '#63b9a2'], mid: ['#3f9d7b', '#2f8468'], near: ['#1f6a4d', '#2b8059', '#49a366'], water: ['#3fb7b5', '#1c7f8c'], sun: '#fffbe0', flower: ['#ff7aa8', '#ffcf4a', '#fff'] },
    { sky: ['#ff8a5c', '#ffb977', '#ffe9ac'], far: ['#e59a78', '#cf7f6b'], mid: ['#a85f62', '#8d4c57'], near: ['#5e3350', '#773f58', '#a85a5c'], water: ['#ee8f73', '#a5506a'], sun: '#fff4c2', flower: ['#ffd257', '#ff6b6b', '#fff0d6'] },
    { sky: ['#0f1c4d', '#2a3f86', '#5f77b8'], far: ['#33509a', '#294384'], mid: ['#1f3a70', '#182f5e'], near: ['#0f2347', '#163259', '#23507a'], water: ['#2a55a0', '#132a5e'], sun: '#fdf4d0', flower: ['#8fe3ff', '#d9a6ff', '#fff'], night: true },
    { sky: ['#5d8f93', '#93bdb4', '#d6e6cf'], far: ['#86b0a6', '#6f9c93'], mid: ['#4f8079', '#3f6e69'], near: ['#264f4e', '#33625c', '#4d8470'], water: ['#5b9a98', '#2d6468'], sun: '#f4f9e6', flower: ['#ffd257', '#fff', '#ff9ec4'], rain: true },
    { sky: ['#c98be0', '#f3b3d6', '#ffe6e2'], far: ['#d6a0d4', '#bd86c2'], mid: ['#93609f', '#7b4d8b'], near: ['#4c2f69', '#633d7c', '#8d58a0'], water: ['#b47fd0', '#6a4798'], sun: '#fff6ea', flower: ['#ffb7d9', '#fff', '#ffe27a'] }
  ];
  function zone(n) { return ZONES[n % ZONES.length]; }

  // ---------- the jungle, in strips that repeat every LONG pixels ----------
  function sky(n, w, h) {
    var Z = zone(n);
    return K.pic('sky' + n % ZONES.length, w, h, function (c) {
      var i, x = w * 0.72, y = h * 0.24, r = Math.min(w, h) * 0.09; c.fillStyle = lin(c, 0, h * 0.86, Z.sky[0], Z.sky[1], Z.sky[2]); c.fillRect(0, 0, w, h);
      if (Z.night) for (i = 0; i < 110; i++) { c.globalAlpha = 0.3 + rnd(i) * 0.7; D(c, rnd(i + 9) * w, rnd(i + 109) * h * 0.65, 0.6 + rnd(i + 5) * 1.3, '#fff'); } c.globalAlpha = 1;
      D(c, x, y, r * 2.4, 'rgba(255,255,230,.14)'); D(c, x, y, r * 1.6, 'rgba(255,255,230,.24)'); D(c, x, y, r, Z.sun); if (Z.night) { D(c, x - r * 0.3, y - r * 0.2, r * 0.18, '#e6d8a8'); D(c, x + r * 0.3, y + r * 0.35, r * 0.13, '#e6d8a8'); }
      if (!Z.night) for (i = 0; i < 6; i++) { c.save(); c.translate(x, y); c.rotate(1 + i * 0.32); c.globalAlpha = 0.09; P(c, 'M0 0 L' + h * 1.4 + ' -36 L' + h * 1.4 + ' 40Z', '#fff'); c.restore(); }
      if (!Z.night) for (i = 0; i < 5; i++) { c.globalAlpha = 0.45; var cx = rnd(i + 70) * w, cy = h * (0.08 + rnd(i + 80) * 0.3), s = 18 + rnd(i + 2) * 16; [[-1.2, 0.2, 0.7], [0, 0, 1], [1.1, 0.15, 0.8], [2, 0.35, 0.5]].forEach(function (q) { O(c, cx + q[0] * s, cy + q[1] * s, q[2] * s, q[2] * s * 0.62, '#fff'); }); } c.globalAlpha = 1;
    }, Math.min(2, root.devicePixelRatio || 1));
  }
  function wrap(f) { [-LONG, 0, LONG].forEach(f); }
  function strip(n, layer) {      // 0: far, 1: mid. 500 high
    var Z = zone(n);
    return K.pic('strip' + n % ZONES.length + layer, LONG, 500, function (c) {
      var i, x, y, r, C = layer ? Z.mid : Z.far;
      if (!layer) {
        wrap(function (o) { P(c, 'M' + o + ' 500 V230 Q' + (o + 150) + ' 120 ' + (o + 300) + ' 220 T' + (o + 600) + ' 200 Q' + (o + 760) + ' 60 ' + (o + 900) + ' 190 T' + (o + 1200) + ' 230 V500Z', C[1]); });
        for (i = 0; i < 60; i++) { x = i * 20 + rnd(i) * 12; r = 34 + rnd(i + 40) * 34; y = 260 + rnd(i + 90) * 70; wrap(function (o) { O(c, x + o, y, r, r * 0.8, C[i % 2]); }); } c.fillStyle = C[0]; c.fillRect(0, 300, LONG, 200);
      } else {
        for (i = 0; i < 11; i++) { x = i * 109 + rnd(i) * 40; r = 9 + rnd(i + 5) * 8; wrap(function (o) { P(c, 'M' + (x + o - r) + ' 500 Q' + (x + o - r * 0.4) + ' 300 ' + (x + o - r * 0.7) + ' 0 H' + (x + o + r * 0.7) + ' Q' + (x + o + r * 0.5) + ' 300 ' + (x + o + r * 1.4) + ' 500Z', C[1]); }); }
        for (i = 0; i < 70; i++) { x = i * 17.2 + rnd(i + 7) * 14; y = 396 + rnd(i + 27) * 50; r = 30 + rnd(i + 47) * 26; wrap(function (o) { O(c, x + o, y, r, r * 0.72, C[i % 2]); }); }
        for (i = 0; i < 18; i++) { x = i * 67 + rnd(i + 3) * 30; y = 398 + rnd(i + 60) * 36; wrap(function (o) { fern(c, x + o, y, 74 + rnd(i) * 40, C[i % 2 ? 1 : 0]); }); }
        c.fillStyle = C[1]; c.fillRect(0, 446, LONG, 54); for (i = 0; i < 46; i++) { x = i * 26 + rnd(i + 17) * 16; r = 20 + rnd(i + 4) * 20; wrap(function (o) { O(c, x + o, 484, r, r * 0.9, Z.near[i % 2]); }); } for (i = 0; i < 24; i++) { x = i * 50 + rnd(i + 23) * 30; wrap(function (o) { fern(c, x + o, 492, 34 + rnd(i) * 24, Z.near[1 + i % 2]); }); }
      }
    }, 1);
  }
  function fern(c, x, y, l, color) { for (var k = -3; k <= 3; k++) { var a = k * 0.42, ex = x + Math.sin(a) * l, ey = y - Math.cos(a) * l * 0.8, mx = x + Math.sin(a) * l * 0.5, my = y - l * 0.75; P(c, 'M' + x + ' ' + y + ' Q' + (mx - 9) + ' ' + my + ' ' + ex + ' ' + ey + ' Q' + (mx + 9) + ' ' + (my + 16) + ' ' + x + ' ' + y + 'Z', color); } }
  function leaf(c, x, y, l, a, color, vein) { c.save(); c.translate(x, y); c.rotate(a); P(c, 'M0 0 Q' + l * 0.3 + ' ' + -l * 0.34 + ' ' + l + ' 0 Q' + l * 0.3 + ' ' + l * 0.34 + ' 0 0Z', color); if (vein) P(c, 'M' + l * 0.08 + ' 0 H' + l * 0.85, null, vein, 1.6); c.restore(); }
  // The roof of leaves at the top (250 high) and the bank along the river (150 high).
  function roof(n) {
    var Z = zone(n);
    return K.pic('roof' + n % ZONES.length, LONG, 250, function (c) {
      var i, x, y; c.fillStyle = Z.near[0]; c.fillRect(0, 0, LONG, 70);
      wrap(function (o) { P(c, 'M' + o + ' 78 Q' + (o + 300) + ' 116 ' + (o + 600) + ' 84 T' + (o + 1200) + ' 78', null, Z.night ? '#2b2f55' : '#6b4634', 22); P(c, 'M' + o + ' 72 Q' + (o + 300) + ' 110 ' + (o + 600) + ' 78 T' + (o + 1200) + ' 72', null, Z.night ? '#424a7a' : '#8f6247', 7); });
      for (i = 0; i < 190; i++) { x = rnd(i) * LONG; y = 20 + rnd(i + 200) * 90; var l = 44 + rnd(i + 400) * 44, a = 0.5 + rnd(i + 600) * 2.1; wrap(function (o) { leaf(c, x + o, y, l, a, Z.near[i % 3], i % 3 === 2 ? 'rgba(255,255,255,.18)' : null); }); }
      for (i = 0; i < 15; i++) { x = i * 80 + rnd(i + 11) * 50; y = 100 + rnd(i + 31) * 30; var F = Z.flower[i % 3]; wrap(function (o) { for (var k = 0; k < 5; k++) O(c, x + o + Math.cos(k * 1.257) * 8, y + Math.sin(k * 1.257) * 8, 7.5, 6, F, k * 1.257); D(c, x + o, y, 5, '#ff9d2e'); }); }
    }, 1);
  }
  function bank(n) {
    var Z = zone(n);
    return K.pic('bank' + n % ZONES.length, LONG, 150, function (c) {
      var i, x; for (i = 0; i < 9; i++) { x = i * 134 + rnd(i + 15) * 70; wrap(function (o) { fern(c, x + o, 150, 74 + rnd(i) * 34, Z.near[i % 3]); if (i % 3 === 0) { P(c, 'M' + (x + o + 40) + ' 150 V70', null, Z.near[1], 5); O(c, x + o + 40, 58, 7, 20, '#a8683f'); } }); }
    }, 1);
  }
  function water(n, h) { var Z = zone(n); return K.pic('water' + n % ZONES.length, 8, h, function (c) { c.fillStyle = lin(c, 0, h, Z.water[0], Z.water[1]); c.fillRect(0, 0, 8, h); }, 1); }
  function lily(n, i) { var Z = zone(n); return K.pic('lily' + n % ZONES.length + i, 110, 50, function (c) { O(c, 52, 32, 44, 11, 'rgba(0,30,40,.2)'); P(c, 'M52 28 L92 20 A42 12 0 1 0 94 30Z', Z.near[2]); P(c, 'M52 28 L20 24 M52 28 L36 36 M52 28 L64 38', null, 'rgba(255,255,255,.25)', 2); if (i) { [-0.7, 0, 0.7].forEach(function (a) { O(c, 44 + a * 14, 18, 6, 12, Z.flower[0], a); }); O(c, 44, 22, 5, 4, '#ffe27a'); } }); }

  // ---------- vines ----------
  // The knot a vine hangs from, on a leafy branch. kind: vine, dry
  function knot(kind, n, size) {
    var Z = zone(n), dry = kind === 'dry';
    return A.unit('knot' + kind + n % ZONES.length, 220, 130, size, function (c) {
      P(c, 'M-92 -22 Q-40 -34 0 -14 Q44 0 94 -26', null, dry ? '#7a5a3e' : '#6b4634', 17); P(c, 'M-90 -26 Q-40 -38 0 -19 Q44 -5 92 -30', null, dry ? '#b08a60' : '#94674a', 6);
      if (dry) { P(c, 'M-8 -26 l7 9 l-7 8 l9 8 M16 -20 l5 9 l-4 7', null, '#3d2a1e', 4); [[-70, -26, 2.4], [62, -14, 0.6]].forEach(function (l) { leaf(c, l[0], l[1], 34, l[2], '#c08a3e', '#8f6226'); }); }
      else [[-78, -28, 2.5, 1], [-56, -34, -2.2, 2], [-34, -30, 1.9, 0], [44, -8, 1.1, 2], [66, -18, -0.9, 1], [80, -24, 0.7, 0], [22, -8, -1.2, 1]].forEach(function (l) { leaf(c, l[0], l[1], 40, l[2], Z.near[l[3]], 'rgba(255,255,255,.2)'); });
      D(c, 0, -4, 17, dry ? '#8f6f4a' : '#4f8f45'); D(c, 0, -6, 11, dry ? '#b8935f' : '#8fd06a'); D(c, 0, -6, 4.5, dry ? '#5f4326' : '#2f6b34');
    });
  }
  function monkey(size) {
    return A.unit('monkey', 140, 170, size, function (c) {
      P(c, 'M18 4 Q56 0 48 -34 Q42 -58 22 -48', null, '#7d4f35', 9); both(function (s) { P(c, 'M' + s * 16 + ' -22 Q' + s * 40 + ' -46 ' + s * 26 + ' -76', null, '#8a5a3c', 13); D(c, s * 26, -78, 8, '#e9b98f'); });
      O(c, 0, -4, 25, 28, lin(c, -30, 26, '#a56f4b', '#7d4f35')); O(c, 0, 2, 16, 19, '#e9b98f'); both(function (s) { O(c, s * 15, 26, 9, 12, '#7d4f35', -s * 0.4); D(c, s * 28, -44, 10, '#8a5a3c'); D(c, s * 28, -44, 5.5, '#e9b98f'); });
      O(c, 0, -44, 28, 25, lin(c, -70, -20, '#a56f4b', '#8a5a3c')); both(function (s) { O(c, s * 9, -46, 11, 12, '#f3cba4'); }); O(c, 0, -33, 18, 12, '#f3cba4'); both(function (s) { O(c, s * 9, -46, 4, 5, INK); D(c, s * 9 - 1.4, -48, 1.6, '#fff'); }); P(c, 'M-9 -32 Q0 -20 9 -32Z', '#8c2f45'); D(c, 0, -4, 0.1, '#fff');
    });
  }

  // ---------- the sloth in a tie ----------
  // mood: swing (hanging, hands at 0,-62), fly, sleepy (hanging), nap (falling asleep), eek
  function sloth(mood, size) {
    return A.sticker('sloth' + mood, size, function (c) {
      c.scale(0.62, 0.62); var hang = mood === 'swing' || mood === 'sleepy', fur = '#a88663', dark = '#7f6249', pale = '#f1dfc2', tired = mood === 'sleepy' || mood === 'nap';
      function arm(d, w) { P(c, d, null, dark, w + 5); P(c, d, null, fur, w); }
      function claws(x, y, a) { c.save(); c.translate(x, y); c.rotate(a); [-5, 0, 5].forEach(function (q) { P(c, 'M' + q + ' 0 q3 -9 0 -14', null, '#fff3d6', 4.4); }); c.restore(); }
      if (hang) { arm('M-20 -8 Q-28 -46 -5 -66', 13); arm('M20 -8 Q26 -46 5 -68', 13); claws(-4, -68, 0.2); claws(5, -70, -0.1); }
      else if (mood === 'fly') { arm('M14 -4 Q42 -18 66 -40', 13); claws(68, -42, 0.9); arm('M-16 4 Q-42 0 -56 14', 13); }
      else { arm('M18 -8 Q42 -34 34 -62', 13); claws(34, -64, 0); arm('M-18 -8 Q-44 -30 -38 -60', 13); claws(-38, -62, 0); }
      // legs
      if (mood === 'fly') { arm('M-12 40 Q-34 52 -56 46', 14); arm('M2 44 Q-16 64 -40 64', 14); claws(-58, 46, -1.5); claws(-42, 64, -1.5); }
      else { arm('M-14 40 Q-26 58 -16 70', 14); arm('M14 40 Q30 56 24 70', 14); claws(-15, 72, 3.1); claws(24, 72, 3.1); }
      // briefcase
      c.save(); if (mood === 'fly') c.translate(-60, 22); else c.translate(-24, 78); c.rotate(mood === 'fly' ? 0.5 : 0.06); P(c, 'M-7 -8 V-14 H7 V-8', null, '#4f2f22', 4); A.R(c, -20, -8, 40, 28, 5, '#8c4a2c'); A.R(c, -20, -8, 40, 11, 5, '#a95f3a'); A.R(c, -4, 0, 8, 7, 2, '#ffcf4a'); c.restore();
      O(c, 0, 20, 34, 38, lin(c, -18, 58, '#bd9b75', '#8d6e50')); O(c, 2, 26, 21, 27, '#dcc29b');
      // collar and tie
      P(c, 'M-15 0 L0 11 L15 0 L17 9 L0 18 L-17 9Z', '#fff'); if (mood === 'fly') P(c, 'M-3 12 Q-26 16 -46 4 L-44 18 Q-22 28 3 18Z', '#e8443c', '#b92f2b', 2); else P(c, 'M-6 11 L6 11 L3 18 L10 46 L0 56 L-10 46 L-3 18Z', '#e8443c', '#b92f2b', 2);
      // head
      c.save(); c.translate(mood === 'fly' ? 10 : 0, hang ? -16 : -18); if (tired) c.rotate(0.22); O(c, 0, 0, 35, 31, lin(c, -31, 31, '#bd9b75', '#94745a')); O(c, 2, 3, 28, 23, pale); P(c, 'M-14 -29 q4 -12 12 -12 q-2 6 2 8 q6 -8 13 -5 q-6 5 -5 10Z', dark);
      both(function (s) { O(c, 2 + s * 16, 2, 13, 7.5, '#7a5a48', s * 0.5); });
      both(function (s) { var x = 2 + s * 12; if (mood === 'nap') P(c, 'M' + (x - 6) + ' 0 q6 6 12 0', null, INK, 3.6); else { var r = mood === 'eek' ? 8.5 : 7; D(c, x, 0, r, '#fff'); D(c, x + (mood === 'fly' ? 1.8 : 0.8), 0.6, r * 0.56, INK); D(c, x - 0.6, -1.4, 1.7, '#fff'); if (mood === 'sleepy') P(c, 'M' + (x - 8) + ' 1 A8 8 0 0 1 ' + (x + 8) + ' 1Z', '#7a5a48'); } });
      O(c, 3, 8, 7.5, 5.4, '#4a332b'); O(c, 1, 6.6, 2.4, 1.4, 'rgba(255,255,255,.6)');
      if (mood === 'fly') { P(c, 'M-8 14 Q3 32 15 13Z', '#8c2f45'); O(c, 4, 21, 5, 3, '#ff8fa3'); } else if (mood === 'eek') O(c, 3, 20, 6, 6.5, '#8c2f45'); else if (tired) O(c, 4, 18, 4, 3.4, '#8c2f45'); else P(c, 'M-7 14 q10 9 20 -1', null, INK, 3.2);
      both(function (s) { O(c, 3 + s * 21, 11, 5, 3.2, 'rgba(255,110,120,.4)'); }); c.restore();
    }, '#fffaf0');
  }

  // ---------- on the way ----------
  function berry(size) { return A.unit('berry', 60, 60, size, function (c) { D(c, 0, 2, 27, 'rgba(255,240,170,.25)'); P(c, 'M-6 -6 Q0 -22 8 -22', null, '#4f8f45', 3.5); leaf(c, 6, -20, 17, 0.2, '#69b85a'); D(c, -8, 5, 11.5, '#c92f3a'); D(c, -9, 3, 9, '#ee4b4b'); D(c, 9, 7, 10.5, '#b22534'); D(c, 8, 5, 8.2, '#e23d4b'); O(c, -12, -1, 3, 2, 'rgba(255,255,255,.85)', -0.6); O(c, 5, 2, 2.6, 1.7, 'rgba(255,255,255,.8)', -0.6); }); }
  function hippo(size, down) {
    return A.unit('hippo' + down, 190, 120, size, function (c) {
      O(c, 0, 34, 84, 15, 'rgba(255,255,255,.35)'); P(c, 'M-78 34 Q-80 -24 -20 -30 Q8 -32 24 -22 Q74 -26 78 10 Q82 34 60 36Z', lin(c, -32, 36, '#a597c4', '#7a6b9e')); both(function (s) { O(c, -20 + s * 21, -33, 9, 11, '#8d7eb0', s * 0.4); O(c, -20 + s * 21, -32, 4.6, 6, '#f2a7b8', s * 0.4); });
      both(function (s) { D(c, 2 + s * 15, -21, 11, '#a597c4'); if (down) P(c, 'M' + (-5 + s * 15) + ' -20 q7 -8 14 0', null, INK, 3.6); else { D(c, 2 + s * 15, -21, 8, '#fff'); D(c, 4 + s * 15, -21, 4.4, INK); D(c, 2.6 + s * 15, -22.6, 1.6, '#fff'); } }); O(c, 50, 8, 31, 25, '#b8abd4'); O(c, 60, -6, 4, 3, '#5a4d7a'); O(c, 42, -8, 4, 3, '#5a4d7a'); P(c, 'M28 14 Q50 30 74 12', null, '#5a4d7a', 3.6); A.R(c, 36, 16, 7, 9, 2, '#fff'); A.R(c, 60, 15, 7, 9, 2, '#fff'); O(c, 20, 8, 7, 4.5, 'rgba(255,120,150,.4)');
      P(c, 'M-60 -8 q10 -14 26 -14', null, 'rgba(255,255,255,.35)', 5);
    });
  }
  function bees(size, beat) {
    return A.unit('bees' + beat, 120, 130, size, function (c) {
      P(c, 'M0 -62 V-40', null, '#6b4634', 5); [[0, -32, 19], [0, -17, 28], [0, 0, 32], [0, 17, 28], [0, 31, 18]].forEach(function (l, i) { O(c, l[0], l[1], l[2], 11.5, i % 2 ? '#e8a83c' : '#f7c65a'); O(c, l[0] - l[2] * 0.4, l[1] - 4, l[2] * 0.3, 3, 'rgba(255,255,255,.4)'); }); O(c, 0, 6, 11, 12, '#5a3420');
      [[-40, -22, 1], [40, 6, -1], [-34, 34, 1], [30, -38, -1]].forEach(function (b, i) { c.save(); c.translate(b[0], b[1]); c.scale(b[2], 1); O(c, -2, -9, 5, beat ? 9 : 4, 'rgba(235,248,255,.95)', -0.4); O(c, 0, 0, 11, 7.5, '#ffd23f'); P(c, 'M-3 -7 V7 M3 -7 V7', null, INK, 3); D(c, 8, -1.5, 1.8, INK); P(c, 'M4 -6 l8 3', null, INK, 2); c.restore(); });
    });
  }
  function croc(size) {
    return A.unit('croc', 200, 130, size, function (c) {
      O(c, 0, 46, 88, 12, 'rgba(255,255,255,.4)'); P(c, 'M-70 46 Q-74 6 -36 4 L70 -6 Q88 0 78 14 L-20 28 L84 34 Q86 46 60 46Z', '#5cae5a'); P(c, 'M-20 28 L78 14 M-20 28 L82 35', null, '#8c2f45', 6); [0, 1, 2, 3, 4].forEach(function (i) { P(c, 'M' + (4 + i * 16) + ' ' + (23 - i * 2.2) + ' l5 9 l5 -10Z M' + (0 + i * 16) + ' ' + (31 + i * 0.6) + ' l5 -8 l5 9Z', '#fff'); }); both(function (s) { D(c, -34 + s * 12, 0, 12, '#7ccc6a'); D(c, -34 + s * 12, 0, 8, '#fff'); D(c, -32 + s * 12, 1, 4.4, INK); }); O(c, 70, -4, 4, 3, '#2f6b34'); O(c, -44, 24, 7, 4, 'rgba(255,120,150,.45)');
    });
  }
  root.Draw = { ZONES: ZONES, zone: zone, LONG: LONG, sky: sky, strip: strip, roof: roof, bank: bank, water: water, lily: lily, knot: knot, monkey: monkey, sloth: sloth, berry: berry, hippo: hippo, bees: bees, croc: croc, leaf: leaf };
})(window);
