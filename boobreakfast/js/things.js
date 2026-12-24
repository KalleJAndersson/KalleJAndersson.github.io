/* Boo & Breakfast: pictures of everything on the board and of the guests. Each is drawn around 0, 0 in a box of
 * 100 x 100; draw.js turns them into ready-made pictures, so nothing here runs during play. */
(function (root) {
  'use strict';
  var K = root.PlayKit, INK = '#2b1f3d';
  function P(c, d, fill, stroke, w) { var p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w || 3; c.lineCap = c.lineJoin = 'round'; c.stroke(p); } }
  function R(c, x, y, w, h, r, fill) { K.box(c, x, y, w, h, r); c.fillStyle = fill; c.fill(); }
  function O(c, x, y, rx, ry, fill, rot) { K.oval(c, x, y, rx, ry, fill, rot); }
  function lin(c, y0, y1, a, b) { var g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  function glow(c, x, y, r, rgb, a) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  function both(f) { f(-1); f(1); }
  function face(c, x, y, k, mood) {     // the small face that says "this one is a bit haunted"
    c.save(); c.translate(x, y); c.scale(k, k);
    both(function (s) { O(c, s * 9, 0, 4, 5.4, INK); K.disc(c, s * 9 - 1.4, -2, 1.6, '#fff'); O(c, s * 15, 7, 4, 2.6, 'rgba(255,90,120,.4)'); });
    if (mood === 'o') O(c, 0, 8, 3.2, 4, INK); else P(c, 'M-5 6 Q0 12 5 6', null, INK, 2.4);
    c.restore();
  }
  function flame(c, x, y, k) { glow(c, x, y, 26 * k, '255,190,80', 0.55); c.save(); c.translate(x, y); c.scale(k, k); P(c, 'M0 -17 C9 -6 11 1 7 8 C4 13 -4 13 -7 8 C-11 1 -5 -4 0 -17Z', '#ff9d2e'); P(c, 'M0 -7 C5 0 6 4 3 8 C1 10 -2 10 -4 7 C-6 3 -2 0 0 -7Z', '#fff0a0'); c.restore(); }

  var THINGS = [
    [ // breakfast: egg, toast, croissant, pancakes, cake
      function (c) { P(c, 'M0 -36 C21 -36 31 -2 31 11 C31 30 17 38 0 38 C-17 38 -31 30 -31 11 C-31 -2 -21 -36 0 -36Z', lin(c, -36, 38, '#fffaf0', '#ead3b5')); O(c, -12, -14, 6, 10, 'rgba(255,255,255,.9)', 0.4); [[14, -8, 3], [20, 12, 2.4], [-18, 20, 2.6], [6, 28, 2]].forEach(function (s) { K.disc(c, s[0], s[1], s[2], '#d9b48a'); }); face(c, 0, 6, 1); },
      function (c) { P(c, 'M-34 -14 C-42 -34 -18 -40 0 -36 C18 -40 42 -34 34 -14 L33 30 Q32 38 24 38 L-24 38 Q-32 38 -33 30Z', '#b8722f'); P(c, 'M-28 -14 C-35 -29 -15 -34 0 -30 C15 -34 35 -29 28 -14 L27 27 Q26 32 21 32 L-21 32 Q-26 32 -27 27Z', lin(c, -30, 32, '#ffe0a3', '#f6bf72')); P(c, 'M-19 -4 C-24 -18 -6 -22 2 -17 C14 -24 26 -12 20 2 C26 14 12 24 2 19 C-10 26 -24 14 -19 -4Z', '#fff'); K.disc(c, 0, 0, 11, '#ffb52e'); O(c, -4, -4, 4, 3, '#ffe28a', 0.5); },
      function (c) { P(c, 'M-44 18 C-46 -8 -26 -32 0 -32 C26 -32 46 -8 44 18 C43 28 34 29 29 21 C22 9 12 5 0 5 C-12 5 -22 9 -29 21 C-34 29 -43 28 -44 18Z', lin(c, -32, 28, '#f7b656', '#cf7626')); P(c, 'M-15 -29 L-10 5 M15 -29 L10 5 M-33 -16 L-23 11 M33 -16 L23 11', null, '#a85a18', 4); P(c, 'M-30 -14 Q-24 -22 -18 -25 M-8 -27 Q0 -29 8 -27', null, '#ffe0a0', 4); face(c, 0, -13, 0.85); },
      function (c) { O(c, 0, 33, 44, 9, '#dfe6f5'); O(c, 0, 30, 38, 7, '#bcc8e0'); [22, 9, -4].forEach(function (y, i) { O(c, i % 2 ? 1 : -1, y + 5, 35, 12, '#b8692a'); O(c, i % 2 ? 1 : -1, y, 35, 12, i === 2 ? '#f5bd6c' : '#e5a04c'); }); P(c, 'M-27 -7 C-20 -16 20 -17 28 -6 C31 0 27 8 25 18 C23 24 18 22 18 14 C17 4 10 6 8 12 C6 18 1 17 0 10 C-2 2 -9 4 -12 8 C-17 14 -21 6 -21 2 C-22 -2 -30 -2 -27 -7Z', '#8a3d12'); P(c, 'M-20 -8 Q-6 -13 6 -12', null, '#d98a4a', 3); P(c, 'M-11 -21 L8 -24 L14 -14 L-6 -10Z', '#fff3b0'); P(c, 'M-6 -10 L14 -14 L14 -9 L-6 -5Z', '#f2cf5c'); },
      function (c) { O(c, 0, 38, 44, 7, '#cdd8ee'); R(c, -36, 8, 72, 28, 8, '#7b4a8f'); R(c, -26, -16, 52, 26, 8, '#8f58a6'); P(c, 'M-36 14 Q-36 6 -28 6 L28 6 Q36 6 36 14 Q32 24 27 15 Q22 26 17 15 Q12 23 7 15 Q1 27 -5 15 Q-11 23 -16 15 Q-21 25 -26 15 Q-31 23 -36 14Z', '#ffe9f2'); P(c, 'M-26 -9 Q-26 -18 -18 -18 L18 -18 Q26 -18 26 -9 Q22 0 17 -8 Q12 2 6 -8 Q0 1 -6 -8 Q-12 2 -17 -8 Q-22 0 -26 -9Z', '#ffe9f2'); [-24, 0, 24].forEach(function (x) { K.disc(c, x, 30, 3.4, '#ffcf4a'); }); face(c, 0, 2, 0.62); R(c, -3, -34, 6, 17, 2, '#7fd0ff'); flame(c, 0, -40, 0.55); both(function (s) { K.disc(c, s * 16, -21, 5, '#e2445c'); }); }
    ],
    [ // light: match, candle, lantern, candelabra, chandelier
      function (c) { c.save(); c.rotate(0.5); R(c, -4, -14, 8, 54, 3, '#e8c48e'); R(c, 1, -14, 3, 54, 1, '#c99a5c'); c.restore(); flame(c, 11, -20, 1.15); O(c, 7, -10, 6, 7, '#b3312f', 0.4); },
      function (c) { O(c, 0, 33, 32, 9, '#c98f24'); O(c, 0, 30, 32, 9, '#ffcf4a'); P(c, 'M30 28 C46 22 46 42 30 36', null, '#e8ad2c', 5); R(c, -14, -14, 28, 44, 7, lin(c, -14, 30, '#fff7e6', '#e7cfae')); P(c, 'M-14 -8 Q-14 -16 0 -16 Q14 -16 14 -8 L14 2 Q10 8 7 0 Q3 -6 0 4 Q-4 14 -8 2 Q-11 -4 -14 2Z', '#fffdf6'); face(c, 0, 13, 0.75); P(c, 'M0 -15 L0 -22', null, INK, 3); flame(c, 0, -30, 0.95); },
      function (c) { P(c, 'M-14 -34 C-14 -50 14 -50 14 -34', null, '#8791b5', 5); P(c, 'M-22 -22 L-14 -35 L14 -35 L22 -22Z', '#5d668c'); R(c, -26, -24, 52, 8, 4, '#7a84ab'); R(c, -21, -16, 42, 42, 5, '#ffe28a'); glow(c, 0, 6, 34, '255,150,40', 0.75); flame(c, 0, 8, 1.05); P(c, 'M-21 -16 L-21 26 M21 -16 L21 26', null, '#5d668c', 5); R(c, -28, 25, 56, 12, 5, '#7a84ab'); R(c, -28, 32, 56, 5, 3, '#5d668c'); P(c, 'M-13 -10 L-15 14', null, 'rgba(255,255,255,.8)', 4); },
      function (c) { P(c, 'M0 30 L0 -14 M0 14 C-32 14 -32 4 -32 -4 M0 14 C32 14 32 4 32 -4', null, '#d59a22', 7); P(c, 'M-1.5 28 L-1.5 -10 M-3 12 C-28 12 -30 4 -31 -4', null, '#ffdf7a', 2.5); O(c, 0, 36, 24, 7, '#b87d14'); O(c, 0, 32, 20, 6, '#ffcf4a'); K.disc(c, 0, 14, 7, '#ffcf4a'); [[-32, -4], [0, -13], [32, -4]].forEach(function (p) { O(c, p[0], p[1], 9, 4, '#ffcf4a'); R(c, p[0] - 5, p[1] - 19, 10, 18, 3, '#fff2dc'); flame(c, p[0], p[1] - 27, 0.68); }); },
      function (c) { P(c, 'M0 -46 L0 -22', null, '#b87d14', 5); P(c, 'M0 -26 C-14 -14 -34 -6 -38 6 M0 -26 C14 -14 34 -6 38 6 M0 -26 C-5 -10 -14 4 -14 12 M0 -26 C5 -10 14 4 14 12', null, '#e8ad2c', 4); P(c, 'M-40 8 Q0 30 40 8 L36 18 Q0 40 -36 18Z', lin(c, 6, 36, '#ffe28a', '#d59a22')); [[-37, 4], [-14, 13], [14, 13], [37, 4]].forEach(function (p) { R(c, p[0] - 4, p[1] - 14, 8, 14, 2, '#fff2dc'); flame(c, p[0], p[1] - 21, 0.6); }); [[-28, 26], [-10, 33], [10, 33], [28, 26]].forEach(function (p) { P(c, 'M' + p[0] + ' ' + (p[1] - 3) + ' l5 8 l-5 9 l-5 -9Z', '#a8ecff'); P(c, 'M' + p[0] + ' ' + (p[1] - 3) + ' l-5 8 l5 9Z', '#e6fbff'); }); K.disc(c, 0, -26, 6, '#ffcf4a'); }
    ],
    [ // linen: button, thread, pillow, quilt, bed
      function (c) { K.disc(c, 0, 3, 30, '#a8335a'); K.disc(c, 0, 0, 30, '#f2638f'); K.disc(c, 0, 0, 21, '#d94674'); K.disc(c, 0, 1.5, 20, '#ee5a87'); both(function (s) { both(function (t) { K.disc(c, s * 7, t * 7, 4, '#7a1f3f'); }); }); P(c, 'M-7 -7 L7 7 M7 -7 L-7 7', null, '#fff', 2.4); P(c, 'M-21 -13 Q-15 -23 -4 -25', null, 'rgba(255,255,255,.75)', 4); },
      function (c) { O(c, 0, 30, 27, 9, '#b57638'); O(c, 0, 26, 27, 9, '#e5a860'); R(c, -20, -22, 40, 48, 7, '#3fb6b0'); for (var y = -17; y < 26; y += 7) P(c, 'M-20 ' + y + ' Q0 ' + (y + 7) + ' 20 ' + y, null, y % 2 ? '#2b918d' : '#7ce0d9', 2.6); O(c, 0, -23, 27, 9, '#b57638'); O(c, 0, -27, 27, 9, '#f3c283'); O(c, 0, -27, 7, 2.6, '#7a4a1c'); P(c, 'M20 14 C40 18 28 34 42 36', null, '#7ce0d9', 3); P(c, 'M30 -36 L38 20', null, '#e6ecf8', 3.5); },
      function (c) { P(c, 'M-38 -24 Q-44 -34 -32 -31 Q0 -24 32 -31 Q44 -34 38 -24 Q32 2 38 24 Q44 36 32 32 Q0 24 -32 32 Q-44 36 -38 24 Q-32 2 -38 -24Z', lin(c, -32, 34, '#e9e4ff', '#b3a7e6')); P(c, 'M-30 -23 Q0 -17 30 -23 Q26 2 30 23 Q0 17 -30 23 Q-26 2 -30 -23Z', null, '#fff', 2.4); face(c, 0, -2, 1.05); },
      function (c) { var cols = ['#f2638f', '#ffcf4a', '#3fb6b0', '#8f6be0']; [[26, 0], [12, 1], [-2, 2]].forEach(function (r) { var y = r[0]; P(c, 'M-38 ' + (y - 6) + ' Q-46 ' + (y + 1) + ' -38 ' + (y + 9) + ' L38 ' + (y + 9) + ' L38 ' + (y - 6) + 'Z', '#e9e0f5'); for (var i = 0; i < 5; i++) { c.fillStyle = cols[(i + r[1]) % 4]; c.fillRect(-34 + i * 15, y - 5, 13.5, 13); } }); P(c, 'M-38 -8 L-26 -29 L30 -29 L38 -8Z', '#fff5e6'); for (var i = 0; i < 4; i++) for (var j = 0; j < 2; j++) { c.fillStyle = cols[(i + j * 2 + 1) % 4]; c.beginPath(); var x = -30 + i * 15.4 + j * -2.5, y = -27 + j * 10; c.moveTo(x + 2.5, y); c.lineTo(x + 15, y); c.lineTo(x + 13.5, y + 8.5); c.lineTo(x, y + 8.5); c.fill(); } P(c, 'M0 -30 C-20 -48 -24 -26 0 -30 C20 -48 24 -26 0 -30', '#e2445c'); K.disc(c, 0, -30, 4, '#a81f3c'); },
      function (c) { R(c, -42, -36, 84, 46, 12, '#5b3a78'); R(c, -36, -30, 72, 36, 9, '#7b52a0'); P(c, 'M0 -26 l4 6 l12 -5 l-4 12 l-12 4 l-12 -4 l-4 -12 l12 5Z', '#ffcf4a'); R(c, -32, -6, 29, 17, 7, '#fff'); R(c, 3, -6, 29, 17, 7, '#fff'); R(c, -42, 6, 84, 26, 8, '#e2445c'); R(c, -42, 4, 84, 10, 5, '#ffe9f2'); [-28, -10, 8, 26].forEach(function (x, i) { P(c, 'M' + x + ' 18 l5 5 l-5 5 l-5 -5Z', i % 2 ? '#ffcf4a' : '#ff9db4'); }); both(function (s) { R(c, s * 38 - 5, 24, 10, 18, 3, '#4a2d63'); K.disc(c, s * 40, -38, 6, '#ffcf4a'); }); face(c, 0, 24, 0.01); }
    ],
    [ // potion: mushroom, cup, flask, cauldron, crystal ball
      function (c) { P(c, 'M-12 2 C-10 16 -16 34 -8 37 Q0 40 8 37 C16 34 10 16 12 2Z', '#fdf0dc'); P(c, 'M-37 6 C-38 -24 -18 -37 0 -37 C18 -37 38 -24 37 6 C34 14 -34 14 -37 6Z', lin(c, -37, 12, '#9ae65c', '#4fa83c')); O(c, 0, 8, 31, 5, '#3d8a35'); [[-17, -14, 7], [8, -24, 6], [21, -6, 6.5], [-2, -6, 4.5]].forEach(function (s) { O(c, s[0], s[1], s[2], s[2] * 0.85, '#f4ffd8'); }); face(c, 0, 22, 0.72); },
      function (c) { O(c, 0, 32, 38, 8, '#8e7fd0'); O(c, 0, 29, 38, 8, '#c9bff5'); P(c, 'M26 -4 C46 -8 44 20 22 18', null, '#c9bff5', 7); P(c, 'M-28 -12 L28 -12 C29 12 18 28 0 28 C-18 28 -29 12 -28 -12Z', lin(c, -12, 28, '#f1edff', '#b3a7e6')); O(c, 0, -12, 28, 8, '#dcd4fb'); O(c, 0, -11, 23, 5.6, '#7bd14a'); K.disc(c, -8, -12, 3, '#c8f78f'); K.disc(c, 6, -10, 2.2, '#c8f78f'); P(c, 'M-10 -22 C-18 -30 -4 -34 -10 -44 M8 -22 C0 -30 14 -34 8 -42', null, 'rgba(200,247,143,.8)', 4); face(c, 0, 5, 0.9); },
      function (c) { glow(c, 0, 14, 46, '120,230,90', 0.3); P(c, 'M-9 -30 L9 -30 L9 -10 C26 -4 34 8 32 20 C30 34 18 39 0 39 C-18 39 -30 34 -32 20 C-34 8 -26 -4 -9 -10Z', 'rgba(222,244,255,.85)'); P(c, 'M-27 12 Q-14 6 0 12 Q14 18 27 12 C31 26 20 34 0 34 C-20 34 -31 26 -27 12Z', lin(c, 8, 34, '#a8f06a', '#4bb03f')); K.disc(c, -11, 22, 3.4, '#e2ffc2'); K.disc(c, 10, 26, 4.4, '#e2ffc2'); K.disc(c, 3, 18, 2.4, '#e2ffc2'); P(c, 'M-21 2 C-26 8 -27 16 -25 22', null, '#fff', 4); R(c, -12, -34, 24, 7, 3, '#bcd3e6'); R(c, -8, -45, 16, 13, 4, '#c58a4c'); K.disc(c, 0, -50, 2.6, '#a8f06a'); },
      function (c) { both(function (s) { P(c, 'M' + s * 18 + ' 30 L' + s * 24 + ' 42', null, '#2c2740', 8); }); P(c, 'M-34 -10 C-46 8 -36 36 0 36 C36 36 46 8 34 -10Z', lin(c, -10, 36, '#5b5578', '#332d4c')); O(c, 0, -10, 39, 11, '#6f6892'); O(c, 0, -10, 32, 7.5, '#63c94a'); [[-16, -15, 7], [-2, -20, 9], [14, -15, 7.5], [24, -26, 4.5], [-24, -28, 3.6], [4, -37, 4]].forEach(function (b) { K.disc(c, b[0], b[1], b[2], '#8fe86a'); K.disc(c, b[0] - b[2] * 0.3, b[1] - b[2] * 0.3, b[2] * 0.3, '#e9ffd6'); }); P(c, 'M-28 4 C-32 14 -28 22 -22 27', null, 'rgba(255,255,255,.28)', 5); c.save(); c.translate(0, 13); c.scale(1.05, 1.05); both(function (s) { O(c, s * 9, 0, 4.4, 6, '#c8f78f'); O(c, s * 9, 1, 2, 4, INK); }); P(c, 'M-7 9 Q0 15 7 9', null, '#c8f78f', 3); c.restore(); },
      function (c) { glow(c, 0, -6, 50, '170,120,255', 0.5); P(c, 'M-26 40 C-26 26 -14 24 0 24 C14 24 26 26 26 40Z', '#c98f24'); P(c, 'M-20 26 Q0 34 20 26 L16 20 L-16 20Z', '#ffcf4a'); var g = c.createRadialGradient(-10, -18, 4, 0, -6, 34); g.addColorStop(0, '#f3dcff'); g.addColorStop(0.45, '#b377f2'); g.addColorStop(1, '#5a2ba8'); c.fillStyle = g; c.beginPath(); c.arc(0, -7, 32, 0, 7); c.fill(); P(c, 'M-22 2 C-10 -10 6 12 22 -2 M-16 -16 C-4 -26 10 -8 20 -16', null, 'rgba(255,255,255,.35)', 4); P(c, 'M4 -20 l2.6 7 l7 2.6 l-7 2.6 l-2.6 7 l-2.6 -7 l-7 -2.6 l7 -2.6Z', '#fff'); O(c, -13, -23, 8, 5, 'rgba(255,255,255,.75)', -0.6); }
    ]
  ];

  function boxPantry(c, open) {      // a fridge that grins
    R(c, -38, -44, 76, 86, 13, '#2f7f8f'); R(c, -38, -46, 76, 84, 13, lin(c, -46, 38, '#7fe0dd', '#3ba3ae')); R(c, -38, -10, 76, 5, 1, '#2f7f8f'); R(c, 24, -34, 6, 16, 3, '#eafcff'); R(c, 24, 0, 6, 16, 3, '#eafcff');
    both(function (s) { O(c, s * 13 - 4, -27, 8.5, 9.5, '#fff'); O(c, s * 13 - 3, -25, 4, 5.6, INK); });
    P(c, 'M-26 2 Q-4 ' + (open ? 40 : 30) + ' 18 2 Z', '#22314f'); P(c, 'M-22 3 l5 8 l5 -8Z M-10 3 l5 8 l5 -8Z M2 3 l5 8 l5 -8Z', '#fff'); O(c, -4, open ? 19 : 14, 9, 4, '#f2638f'); P(c, 'M-30 -30 Q-32 -38 -24 -41', null, 'rgba(255,255,255,.8)', 4);
  }
  function boxTrunk(c, open) {       // a trunk that is a mimic
    var up = open ? -10 : 0;
    R(c, -42, -2, 84, 42, 8, '#6e3b1d'); R(c, -42, -2, 84, 36, 8, lin(c, 0, 36, '#b56a35', '#8c4c22')); P(c, 'M-36 -4 L36 -4 L32 10 L-32 10Z', '#3a1626'); O(c, 6, 9, 17, 7, '#f2638f');
    P(c, 'M-34 10 l6 -9 l6 9Z M-18 10 l6 -9 l6 9Z M12 10 l6 -9 l6 9Z M26 10 l5 -9 l5 9Z', '#fff');
    c.save(); c.translate(0, up); P(c, 'M-44 -6 C-46 -34 -30 -42 0 -42 C30 -42 46 -34 44 -6Z', lin(c, -42, -6, '#d98a4c', '#a85d2b')); R(c, -44, -11, 88, 8, 3, '#ffcf4a'); both(function (s) { R(c, s * 30 - 4, -39, 8, 34, 2, '#ffcf4a'); }); both(function (s) { O(c, s * 11, -23, 8.5, 9.5, '#fff'); O(c, s * 10, -21, 4, 5.6, INK); }); P(c, 'M-34 -4 l5 8 l5 -8Z M-10 -4 l5 8 l5 -8Z M8 -4 l5 8 l5 -8Z M24 -4 l5 8 l5 -8Z', '#fff'); c.restore();
    both(function (s) { R(c, s * 30 - 4, 12, 8, 24, 2, '#ffcf4a'); });
  }
  function cat(c) {
    O(c, 0, 26, 42, 12, 'rgba(20,10,40,.35)'); P(c, 'M34 20 C50 10 44 -12 32 -8', null, '#2e2742', 10); O(c, 4, 10, 36, 22, '#3a3252'); O(c, 6, 5, 30, 14, '#463d63');
    P(c, 'M-40 -10 L-36 -34 L-20 -22 L-6 -24 L6 -36 L10 -10Z', '#3a3252'); O(c, -15, -3, 25, 21, '#3a3252'); P(c, 'M-34 -28 L-32 -17 L-24 -21Z M3 -29 L3 -18 L-4 -22Z', '#f2638f');
    P(c, 'M-29 -4 Q-24 1 -19 -4 M-11 -4 Q-6 1 -1 -4', null, '#ffe28a', 3); O(c, -15, 4, 3, 2.2, '#f2638f'); P(c, 'M-19 8 Q-15 11 -11 8', null, '#8b80b0', 2.4); O(c, -22, 20, 10, 6, '#463d63'); O(c, 2, 22, 10, 6, '#463d63');
  }

  // ---------- guests: head and shoulders, about 100 wide, the chin near 20 ----------
  function eyes(c, y, gap, r, iris) { both(function (s) { O(c, s * gap, y, r, r * 1.12, '#fff'); O(c, s * gap, y + 1, r * 0.55, r * 0.72, iris || INK); K.disc(c, s * gap - r * 0.2, y - r * 0.3, r * 0.24, '#fff'); }); }
  function smile(c, y, w, col) { P(c, 'M' + -w + ' ' + y + ' Q0 ' + (y + w * 1.1) + ' ' + w + ' ' + y, null, col || INK, 3); }
  function blush(c, y, gap) { both(function (s) { O(c, s * gap, y, 6, 4, 'rgba(255,80,110,.35)'); }); }
  var GUESTS = [
    function (c) { // vampire
      P(c, 'M-46 50 C-52 20 -40 4 -30 4 L30 4 C40 4 52 20 46 50Z', '#3a1f4d'); P(c, 'M-40 14 L-26 -4 L0 30 L26 -4 L40 14 L14 50 L-14 50Z', '#c22745'); P(c, 'M-13 22 L0 32 L13 22 L10 50 L-10 50Z', '#fff'); P(c, 'M0 32 l-9 -6 v12Z M0 32 l9 -6 v12Z', '#c22745');
      both(function (s) { P(c, 'M' + s * 27 + ' -20 L' + s * 42 + ' -28 L' + s * 30 + ' -4Z', '#d8d0f2'); }); O(c, 0, -12, 30, 34, '#e9e4fb'); P(c, 'M-31 -14 C-36 -52 36 -52 31 -14 C24 -26 14 -28 0 -14 C-14 -28 -24 -26 -31 -14Z', '#2b1f3d'); eyes(c, -9, 12, 7.5, '#c22745'); blush(c, 3, 20); smile(c, 6, 10); P(c, 'M-7 9 l3 7 l3 -6Z M7 9 l-3 7 l-3 -6Z', '#fff');
    },
    function (c) { // witch
      P(c, 'M-42 50 C-44 24 -30 12 0 12 C30 12 44 24 42 50Z', '#6a3fa0'); P(c, 'M-34 -14 C-48 14 -40 32 -30 36 L30 36 C40 32 48 14 34 -14Z', '#ff8a3c'); O(c, 0, -4, 27, 29, '#b9e07a'); eyes(c, -6, 11, 7.5, '#6a3fa0'); O(c, 0, 5, 4.5, 6, '#9cc85c'); K.disc(c, 13, 10, 2.6, '#7fae45'); smile(c, 12, 9); blush(c, 6, 19); P(c, 'M-27 -12 C-20 -26 -8 -24 0 -20 C8 -24 20 -26 27 -12 L27 -24 L-27 -24Z', '#ff8a3c');
      O(c, 0, -23, 48, 9, '#3a1f5d'); P(c, 'M-28 -24 C-20 -40 -14 -58 10 -62 C6 -50 20 -40 28 -24 Q0 -15 -28 -24Z', '#4d2a7a'); P(c, 'M-27 -27 Q0 -18 27 -27 L24 -34 Q0 -26 -24 -34Z', '#ffcf4a');
    },
    function (c) { // mummy
      P(c, 'M-40 50 C-42 24 -28 14 0 14 C28 14 42 24 40 50Z', '#e6d9bd'); O(c, 0, -14, 32, 36, '#f4ead2'); P(c, 'M-28 -16 Q0 -26 29 -14 L29 2 Q0 -6 -29 2Z', '#3b2c46'); both(function (s) { O(c, s * 12, -9, 6.5, 7, '#ffe28a'); O(c, s * 12, -8, 3, 4.6, INK); });
      P(c, 'M-30 -30 Q0 -20 27 -34 M-22 -44 Q4 -34 24 -40 M-31 8 Q0 0 31 10 M-26 16 Q2 10 26 20 M-38 34 Q0 22 40 36 M-40 46 Q0 34 40 46', null, '#cdbb94', 3.4); smile(c, 6, 7, '#8a7650'); P(c, 'M27 -34 C42 -40 40 -20 50 -26', null, '#f4ead2', 7);
    },
    function (c) { // werewolf
      P(c, 'M-44 50 C-46 22 -30 12 0 12 C30 12 46 22 44 50Z', '#c23b3b'); P(c, 'M-44 34 H44 M-20 14 V50 M20 14 V50', null, '#8f2525', 5); both(function (s) { P(c, 'M' + s * 12 + ' -36 L' + s * 34 + ' -58 L' + s * 34 + ' -20Z', '#7a5236'); P(c, 'M' + s * 20 + ' -38 L' + s * 31 + ' -48 L' + s * 31 + ' -28Z', '#f0a58a'); });
      P(c, 'M-34 -20 L-42 -6 L-34 -4 L-40 10 L-28 10 Q-20 26 0 26 Q20 26 28 10 L40 10 L34 -4 L42 -6 L34 -20 C30 -44 -30 -44 -34 -20Z', '#96684a'); O(c, 0, 8, 18, 14, '#d9ae86'); eyes(c, -13, 13, 7.5, '#d98a1c'); O(c, 0, 1, 7, 5, INK); smile(c, 10, 9); P(c, 'M-7 13 l3 6 l3 -5Z M7 13 l-3 6 l-3 -5Z', '#fff'); P(c, 'M-8 -38 L-2 -26 L2 -36 L8 -26 L10 -39Z', '#7a5236');
    },
    function (c) { // skeleton in a bow tie
      P(c, 'M-40 50 C-40 26 -28 16 0 16 C28 16 40 26 40 50Z', '#27405f'); P(c, 'M-12 20 L0 34 L12 20 L10 50 L-10 50Z', '#fff'); P(c, 'M0 28 l-15 -9 v18Z M0 28 l15 -9 v18Z', '#3fb6b0'); K.disc(c, 0, 28, 4.5, '#2b918d'); P(c, 'M-32 -20 C-32 -54 32 -54 32 -20 C32 -6 24 -2 20 0 L18 14 Q0 20 -18 14 L-20 0 C-24 -2 -32 -6 -32 -20Z', lin(c, -46, 16, '#ffffff', '#d9dcea')); both(function (s) { O(c, s * 13, -16, 9.5, 10.5, INK); K.disc(c, s * 12, -14, 3.6, '#7ce0ff'); }); P(c, 'M0 -7 l4 7 h-8Z', INK); P(c, 'M-13 7 H13 M-7 3 V12 M0 3 V12 M7 3 V12', null, '#8d90a8', 2.4);
      P(c, 'M-26 -38 C-30 -62 26 -66 26 -40 Q0 -48 -26 -38Z', '#27405f'); O(c, 0, -39, 34, 5.5, '#1c3049');
    },
    function (c) { // stitched one
      P(c, 'M-46 50 C-48 22 -32 14 0 14 C32 14 48 22 46 50Z', '#4c566f'); P(c, 'M-14 14 L0 30 L14 14Z', '#e8d9a0'); both(function (s) { R(c, s * 34 - 6, -4, 12, 8, 2, '#a8b0c4'); }); R(c, -31, -44, 62, 66, 14, '#8fcf86'); P(c, 'M-32 -26 L-32 -40 Q-32 -50 -20 -50 L20 -50 Q32 -50 32 -40 L32 -26 L22 -33 L14 -25 L4 -33 L-6 -25 L-16 -33Z', INK); eyes(c, -10, 13, 8); P(c, 'M-24 -20 L-6 -18 M6 -18 L24 -20', null, '#4f8a4c', 4); smile(c, 8, 10); blush(c, 3, 23); P(c, 'M12 -22 L26 -8 M15 -12 L23 -20 M21 -7 L28 -14', null, '#4f8a4c', 2.4);
    },
    function (c) { // yeti
      O(c, 0, 44, 48, 28, '#dfeefb'); for (var i = 0; i < 13; i++) { var a = 2.4 + i / 12 * 4.6; K.disc(c, Math.cos(a) * 34, -10 + Math.sin(a) * 34, 12, i % 2 ? '#fff' : '#e6f2fd'); } K.disc(c, 0, -10, 34, '#fff'); O(c, 0, -5, 24, 23, '#8cc4ee'); eyes(c, -9, 10, 7.5); O(c, 0, 0, 5, 3.6, '#4a86b8'); smile(c, 6, 9); P(c, 'M-6 9 l3 6 l3 -5Z', '#fff'); blush(c, 3, 18); both(function (s) { P(c, 'M' + s * 22 + ' -38 C' + s * 26 + ' -54 ' + s * 40 + ' -52 ' + s * 38 + ' -60', null, '#d9b48a', 8); }); P(c, 'M-30 24 Q0 38 30 24 L30 34 Q0 48 -30 34Z', '#e2445c'); P(c, 'M14 34 L20 54 L32 50 L26 32Z', '#e2445c');
    },
    function (c) { // a ghost with a suitcase tag and pearls
      P(c, 'M-36 50 L-36 -14 C-36 -56 36 -56 36 -14 L36 50 Q28 40 20 50 Q10 40 0 50 Q-10 40 -20 50 Q-28 40 -36 50Z', lin(c, -46, 50, '#ffffff', '#b9c8f5')); eyes(c, -13, 13, 8); blush(c, 0, 22); O(c, 0, 4, 6, 7, INK); O(c, 0, 7, 3.6, 3, '#f2638f'); for (var i = 0; i < 9; i++) { var t = -1 + i / 4; K.disc(c, t * 27, 28 - t * t * 11, 4.4, '#ffe9f2'); K.disc(c, t * 27 - 1, 27 - t * t * 11, 1.5, '#fff'); } P(c, 'M-18 -46 C-30 -66 -4 -60 0 -48 C4 -60 30 -66 18 -46 Q0 -40 -18 -46Z', '#e2445c'); K.disc(c, 0, -48, 6, '#a81f3c');
    },
    function (c) { // pumpkin head
      P(c, 'M-42 50 C-42 26 -28 16 0 16 C28 16 42 26 42 50Z', '#2f5d3a'); P(c, 'M-24 20 L0 34 L24 20 L16 40 L0 34 L-16 40Z', '#7bd14a'); both(function (s) { O(c, s * 22, -10, 19, 30, '#e8752a'); O(c, s * 11, -10, 18, 32, '#f58a34'); }); O(c, 0, -10, 13, 33, '#ff9d45'); P(c, 'M-2 -40 C-4 -54 6 -58 12 -56 L10 -48 C4 -48 5 -42 5 -39Z', '#4f8a3c'); both(function (s) { P(c, 'M' + s * 6 + ' -10 L' + s * 15 + ' -26 L' + s * 24 + ' -10Z', '#5a2408'); P(c, 'M' + s * 10 + ' -11 L' + s * 15 + ' -20 L' + s * 20 + ' -11Z', '#ffe28a'); }); P(c, 'M-22 1 Q0 24 22 1 L15 5 L10 1 L3 7 L-4 3 L-10 7 L-15 3Z', '#5a2408'); P(c, 'M-12 9 Q0 17 12 9 L4 11 L-4 9Z', '#ffe28a');
    }
  ];

  root.Things = { list: THINGS, pantry: boxPantry, trunk: boxTrunk, cat: cat, guests: GUESTS, P: P, R: R, O: O, lin: lin, glow: glow, both: both, flame: flame, face: face, INK: INK };
})(window);
