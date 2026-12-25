/* Doors & Snores: how everything looks: rooms, doors, things, the small guest and the troll. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, R = A.R, rnd = A.rnd, lin = A.lin, both = A.both, INK = '#2b2233';
  var HUE = { red: ['#ff7f7a', '#e5404e', '#a82438'], yellow: ['#ffe58a', '#ffc12e', '#c9820f'], green: ['#9be8a0', '#43b868', '#23824a'], blue: ['#9ad4ff', '#3f92ea', '#2361b5'], purple: ['#d6b3ff', '#9a5fe6', '#6233ad'] };
  var TINT = { heart: 'red', star: 'yellow', moon: 'purple', drop: 'blue', clover: 'green', crown: 'yellow' };
  // wall, its pattern, wood, wood in shade, floor, floor in shade
  var TONES = [['#5a7d9e', '#6a8fb0', '#8a5a3c', '#5f3a2a', '#b98152', '#7a4c35'], ['#8a5f7f', '#9c7092', '#7d4e38', '#553226', '#a8714c', '#6d4232'], ['#5f8a72', '#709b83', '#8a5a3c', '#5b3829', '#c08a58', '#80533a'], ['#a06b4f', '#b27c5f', '#6f4634', '#4a2c24', '#9c6a4a', '#65402f'], ['#665fa0', '#7870b3', '#85553f', '#57352b', '#b07a55', '#744a37'], ['#4f8a8f', '#609ba0', '#7f5239', '#533226', '#b5805a', '#784e3a']];

  function glow(size, rgb, a) { return K.pic('gl' + rgb + a + Math.round(size), size, size, function (c) { var g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }, 1); }
  // ---------- signs: heart, star, moon, drop, clover, crown; about 60 wide ----------
  function shape(c, s, fill, stroke, w) {
    var d = { heart: 'M0 27 C-42 0 -23 -33 0 -13 C23 -33 42 0 0 27Z', moon: 'M10 -29 A29 29 0 1 0 28 14 A23 23 0 0 1 10 -29Z', drop: 'M0 -32 Q28 4 17 19 Q0 36 -17 19 Q-28 4 0 -32Z', crown: 'M-29 -16 L-15 1 L0 -25 L15 1 L29 -16 L23 22 H-23Z' }[s], i, a, r;
    if (s === 'star') { d = ''; for (i = 0; i < 10; i++) { a = i * 0.6283 - 1.5708; r = i % 2 ? 13.5 : 31; d += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r + 2).toFixed(1); } d += 'Z'; }
    if (s === 'clover') { d = 'M-3 6 Q-2 22 -9 30 H9 Q2 22 3 6Z M0 -30 a14 14 0 0 1 11 22 a14 14 0 1 1 -10 20 h-2 a14 14 0 1 1 -10 -20 a14 14 0 0 1 11 -22Z'; }
    P(c, d, fill, stroke, w || 4);
  }
  function button(s, size, look) {      // look: '', 'lit', 'dark'
    return A.unit('bt' + s + look, 100, 100, size, function (c) { var H = HUE[TINT[s] || s]; R(c, -44, -38, 88, 84, 20, 'rgba(30,14,20,.5)'); R(c, -44, -44, 88, 84, 20, look === 'lit' ? '#fff3b8' : look === 'dark' ? '#3a3450' : lin(c, -44, 40, '#fff8e8', '#ecd9b8')); if (look === 'lit') { c.strokeStyle = '#ffc12e'; c.lineWidth = 7; K.box(c, -41, -41, 82, 78, 17); c.stroke(); } c.translate(0, -2); if (HUE[s]) { D(c, 0, 0, 27, H[2]); D(c, 0, -2, 25, lin(c, -27, 25, H[0], H[1])); O(c, -8, -12, 9, 5, 'rgba(255,255,255,.75)', -0.5); } else shape(c, s, look === 'dark' ? H[0] : H[1], look === 'dark' ? null : H[2], 4); });
  }
  function mark(s, size) { return A.unit('mark' + s, 130, 130, size, function (c) { c.drawImage(glow(130, '140,255,214', 0.75), -65, -65, 130, 130); shape(c, s, '#d6fff0', '#7dffd2', 5); }); }
  function key(s, tone, size) { return A.sticker('key' + s + tone, size, function (c) { var H = HUE[tone]; P(c, 'M0 0 V42 M0 41 H14 M0 28 H11', null, '#b8741a', 11); P(c, 'M0 0 V42 M0 41 H14 M0 28 H11', null, '#ffd34d', 6); c.translate(0, -15); c.scale(0.94, 0.94); shape(c, s, H[1], H[2], 5); O(c, -7, -7, 6, 3.6, 'rgba(255,255,255,.7)', -0.6); }); }
  function goldkey(size) { return A.sticker('gold', size, function (c) { c.rotate(0.6); P(c, 'M0 -6 V40 M0 39 H15 M0 26 H12', null, '#b8741a', 12); P(c, 'M0 -6 V40 M0 39 H15 M0 26 H12', null, '#ffd34d', 7); A.ring(c, 0, -20, 15, '#b8741a', 13); A.ring(c, 0, -20, 15, '#ffd34d', 8); }); }

  // ---------- things to look behind; 100 x 100, standing on y = 46 ----------
  var THING = {
    painting: function (c, i) { R(c, -42, -40, 84, 80, 8, '#b8741f'); R(c, -39, -40, 78, 74, 7, lin(c, -40, 34, '#ffe08a', '#d9962f')); R(c, -30, -31, 60, 56, 3, '#9fd3e8'); c.save(); c.beginPath(); c.rect(-30, -31, 60, 56); c.clip(); if (i % 2) { D(c, 12, -14, 9, '#ffe27a'); P(c, 'M-34 28 L-12 -6 L6 14 L18 2 L36 28Z', '#5f9f7a'); } else { O(c, 0, 24, 24, 20, '#6f8a4a'); O(c, 0, -2, 17, 18, '#9cc06a'); both(function (s) { D(c, s * 6, -5, 2.4, INK); O(c, s * 18, -3, 5, 4, '#9cc06a'); }); O(c, 0, 2, 5, 4, '#7fa352'); P(c, 'M-7 10 Q0 14 7 10', null, INK, 2.4); } c.restore(); },
    mirror: function (c) { O(c, 0, 2, 35, 44, '#8a4f2c'); O(c, 0, 0, 34, 43, lin(c, -43, 43, '#ffe9a8', '#cf8d2c')); O(c, 0, 0, 26, 35, lin(c, -35, 35, '#e3f6ff', '#8fc4e0')); P(c, 'M-16 6 L10 -24 M-8 16 L18 -14', null, 'rgba(255,255,255,.85)', 6); D(c, 0, -44, 7, '#e5404e'); },
    antlers: function (c) { P(c, 'M-24 -8 Q-18 40 0 42 Q18 40 24 -8 Q0 -22 -24 -8Z', '#8a5a3c'); both(function (s) { P(c, 'M' + s * 8 + ' 2 Q' + s * 34 + ' -4 ' + s * 32 + ' -40 M' + s * 26 + ' -8 L' + s * 44 + ' -26 M' + s * 31 + ' -20 L' + s * 18 + ' -38', null, '#c9a27a', 10); P(c, 'M' + s * 8 + ' 2 Q' + s * 34 + ' -4 ' + s * 32 + ' -40 M' + s * 26 + ' -8 L' + s * 44 + ' -26 M' + s * 31 + ' -20 L' + s * 18 + ' -38', null, '#f5e0c0', 6); }); D(c, 0, 16, 12, '#a06b45'); P(c, 'M-10 12 H10', null, '#e5404e', 6); },
    barrel: function (c) { P(c, 'M-30 -42 H30 Q44 2 30 46 H-30 Q-44 2 -30 -42Z', lin(c, -42, 46, '#d79a5c', '#99602f')); P(c, 'M-13 -42 Q-19 2 -13 46 M13 -42 Q19 2 13 46', null, 'rgba(80,40,20,.45)', 3); P(c, 'M-36 -22 H36 M-36 26 H36', null, '#5d6478', 9); O(c, 0, -42, 30, 8, '#e8b67a'); O(c, 0, -42, 23, 5, '#a86d3a'); },
    armour: function (c) { P(c, 'M-20 46 V20 H20 V46 H5 V30 H-5 V46Z', '#8b97b0'); P(c, 'M-26 -10 Q-32 26 -18 28 H18 Q32 26 26 -10Z', lin(c, -10, 28, '#e6ebf5', '#9aa5bd')); both(function (s) { D(c, s * 28, -4, 11, '#c9d2e2'); P(c, 'M' + s * 30 + ' 4 V24', null, '#aab4c9', 9); }); R(c, -18, -46, 36, 36, 14, lin(c, -46, -10, '#f3f6fb', '#aab4c9')); R(c, -13, -33, 26, 8, 4, INK); P(c, 'M0 -46 Q4 -62 22 -56', null, '#e5404e', 9); },
    vase: function (c, i) { var H = HUE[['blue', 'red', 'green'][i % 3]]; P(c, 'M-14 -26 Q-10 -14 -28 4 Q-40 30 -16 46 H16 Q40 30 28 4 Q10 -14 14 -26Z', lin(c, -26, 46, H[0], H[1])); R(c, -18, -34, 36, 11, 5, H[1]); P(c, 'M-31 14 q8 -9 15 0 t15 0 t15 0 t15 0', null, '#fff', 4.5); O(c, -16, 14, 5, 13, 'rgba(255,255,255,.35)', 0.2); [[-12, -48], [10, -52], [0, -40]].forEach(function (p, q) { P(c, 'M' + p[0] * 0.4 + ' -32 L' + p[0] + ' ' + p[1], null, '#43b868', 3.5); D(c, p[0], p[1], 8, ['#ffc12e', '#ff8fb0', '#fff'][q]); D(c, p[0], p[1], 3, '#b8741a'); }); },
    plant: function (c) { [[-30, -20, -0.7], [30, -22, 0.7], [-14, -38, -0.25], [14, -40, 0.25], [0, -28, 0]].forEach(function (l, i) { P(c, 'M0 14 L' + l[0] * 0.7 + ' ' + l[1] * 0.6, null, '#23824a', 4); O(c, l[0], l[1], 11, 20, i % 2 ? '#58c47a' : '#3fae62', l[2]); P(c, 'M' + l[0] * 0.75 + ' ' + (l[1] + 14) + ' L' + l[0] * 1.15 + ' ' + (l[1] - 14), null, 'rgba(255,255,255,.35)', 2); }); P(c, 'M-26 8 H26 L19 46 H-19Z', lin(c, 8, 46, '#e8875a', '#b8542f')); R(c, -30, 2, 60, 12, 5, '#f09a6c'); },
    chest: function (c) { R(c, -42, -8, 84, 50, 7, lin(c, -8, 42, '#b87842', '#7f4a28')); P(c, 'M-42 -4 Q-42 -36 0 -36 Q42 -36 42 -4Z', lin(c, -36, 0, '#d79a5c', '#a86a38')); P(c, 'M-42 -3 H42 M-26 -30 V42 M26 -30 V42', null, '#ffc93c', 7); R(c, -9, -12, 18, 20, 4, '#ffe08a'); D(c, 0, -4, 3.4, INK); },
    boots: function (c) { both(function (s) { c.save(); c.translate(s * 19, 0); P(c, 'M-13 -34 H13 V14 Q34 18 33 40 H-13Z', lin(c, -34, 40, '#a8683a', '#6f3f26')); R(c, -16, -40, 32, 13, 6, '#f5e6cf'); R(c, -14, 36, 48, 8, 3, '#4a2c22'); P(c, 'M-6 -10 H8 M-6 2 H8', null, '#ffd9a0', 3); c.restore(); }); },
    pumpkin: function (c) { P(c, 'M0 -28 Q-2 -42 10 -46', null, '#4f8f4a', 9); O(c, -20, 8, 24, 34, '#e8701f'); O(c, 20, 8, 24, 34, '#e8701f'); O(c, 0, 8, 22, 37, lin(c, -28, 44, '#ffab4a', '#f5822a')); both(function (s) { P(c, 'M' + s * 8 + ' 4 l' + s * 10 + ' -12 l' + s * 6 + ' 13Z', '#7a2f0f'); }); P(c, 'M-24 16 L-12 22 L-6 16 L0 22 L6 16 L12 22 L24 16 Q18 34 0 34 Q-18 34 -24 16Z', '#7a2f0f'); },
    basket: function (c) { P(c, 'M-34 -2 Q0 -62 34 -2', null, '#a86d3a', 8); P(c, 'M-42 -4 H42 L32 42 H-32Z', lin(c, -4, 42, '#e8b06e', '#b87a42')); for (var i = 0; i < 4; i++) P(c, 'M' + (-38 + i * 3) + ' ' + (6 + i * 10) + ' H' + (38 - i * 3), null, 'rgba(110,60,25,.4)', 3); [[-24, '#e5404e'], [0, '#ffc12e'], [22, '#43b868']].forEach(function (b) { D(c, b[0], -9, 13, b[1]); O(c, b[0] - 4, -14, 4, 2.6, 'rgba(255,255,255,.7)'); }); R(c, -46, -8, 92, 13, 6, '#f0c48a'); },
    rug: function (c) { c.scale(1, 0.5); O(c, 0, 8, 49, 46, '#7a2440'); O(c, 0, 0, 49, 46, '#d8405c'); O(c, 0, 0, 39, 36, '#ffd9a0'); O(c, 0, 0, 31, 28, '#e8576b'); shape(c, 'star', '#ffd9a0'); }
  };
  function thing(kind, i, size) { return A.sticker('th' + kind + (i % 6), size, function (c) { c.scale(0.92, 0.92); THING[kind](c, i); }, '#fff6e0'); }
  function critter(kind, size, f) {
    return A.sticker('cr' + kind + f, size, function (c) {
      if (kind === 'moth') { both(function (s) { c.save(); c.scale(s * (f ? 0.7 : 1), 1); P(c, 'M4 -8 Q30 -44 44 -22 Q48 0 6 6Z', '#ffd98a', '#c98a3a', 3); P(c, 'M4 4 Q38 6 30 28 Q16 34 4 10Z', '#ffb76a', '#c98a3a', 3); D(c, 28, -18, 7, '#e5704a'); c.restore(); }); O(c, 0, 2, 7, 22, '#8a5a3c'); both(function (s) { P(c, 'M' + s * 2 + ' -18 q' + s * 4 + ' -14 ' + s * 13 + ' -15', null, '#8a5a3c', 3); D(c, s * 3.4, -13, 2.6, '#fff'); }); }
      if (kind === 'spider') { both(function (s) { [[-22, -30], [-32, -8], [-32, 14], [-22, 34]].forEach(function (l, i) { P(c, 'M' + s * 12 + ' ' + (-4 + i * 5) + ' Q' + s * 30 + ' ' + (l[1] - 12) + ' ' + s * (-l[0] + 8 + (f ? 4 : 0)) + ' ' + (l[1] + 6), null, '#4a2f6e', 5); }); }); D(c, 0, 2, 23, lin(c, -20, 26, '#a874f0', '#6a3fc0')); both(function (s) { D(c, s * 8, -4, 8, '#fff'); D(c, s * 7, -3, 4, INK); }); P(c, 'M-6 11 Q0 17 6 11', null, '#fff', 3); }
      if (kind === 'frog') { both(function (s) { O(c, s * 26, 24, 13, 8, '#2f9a55'); D(c, s * 15, -20, 13, '#5fd07a'); D(c, s * 15, -21, 8.5, '#fff'); D(c, s * 15, f ? -23 : -20, 4.6, INK); }); O(c, 0, 10, 32, 25, lin(c, -14, 34, '#7fe08a', '#3fae62')); O(c, 0, 20, 20, 13, '#dff7c8'); P(c, 'M-18 6 Q0 18 18 6', null, '#1f6e3e', 4); }
      if (kind === 'snail') { P(c, 'M-40 34 Q-44 6 -34 -8 L-28 -8 Q-24 14 -14 20 H34 Q42 30 40 34Z', '#ffd9a8', '#c98a5a', 3); D(c, 10, 2, 26, '#c9506e'); D(c, 10, 2, 24, lin(c, -24, 26, '#ff8fa8', '#e0557a')); P(c, 'M12 4 q8 -4 8 4 q-4 12 -16 6 q-10 -10 0 -20 q12 -8 22 2', null, '#fff', 4.5); P(c, 'M-36 -8 L-42 -24 M-29 -8 L-26 -24', null, '#c98a5a', 3.5); D(c, -42, -26, 4.5, INK); D(c, -26, -26, 4.5, INK); }
    }, '#fff');
  }
  function bottle(col, i, size) { return A.unit('bo' + col + i, 100, 110, size, function (c) { var H = HUE[col], k = 0.5 + i * 0.125; c.translate(0, 50); c.scale(k, k); P(c, 'M-10 -74 V-50 Q-34 -40 -34 -14 Q-34 4 -18 4 H18 Q34 4 34 -14 Q34 -40 10 -50 V-74Z', '#e8f6ff', '#fff', 5); P(c, 'M-28 -26 Q-34 0 -18 0 H18 Q34 0 28 -26 Q0 -18 -28 -26Z', H[1]); R(c, -13, -86, 26, 15, 5, '#b87a42'); O(c, -16, -22, 5, 10, 'rgba(255,255,255,.7)', 0.3); }); }
  function book(col, i, size) { return A.unit('bk' + col + i, 60, 110, size, function (c) { var H = HUE[col], h = 74 + (i * 37 % 5) * 5; c.translate(0, 50); R(c, -23, -h, 46, h, 5, H[2]); R(c, -23, -h, 40, h, 5, lin(c, -h, 0, H[0], H[1])); R(c, -23, -h + 12, 40, 6, 0, 'rgba(255,255,255,.65)'); R(c, -23, -20, 40, 6, 0, 'rgba(255,255,255,.65)'); D(c, -3, -h / 2 - 2, 8, 'rgba(255,255,255,.8)'); }); }

  // ---------- the room: k pixels per unit, x0 and y0 its corner ----------
  function room(w, h, L, r) {
    var T = TONES[r.tone];
    return function (c) {
      var i, x, y, k = L.k, fl = L.y + 106 * k, X = function (v) { return L.x + v * k; }, Y = function (v) { return L.y + v * k; };
      c.fillStyle = lin(c, 0, fl, T[0], T[1]); c.fillRect(0, 0, w, fl + 2);
      for (x = L.x % (13 * k) - 13 * k; x < w + 20; x += 13 * k) for (i = 0, y = 0; y < fl; y += 13 * k, i++) { c.save(); c.translate(x + (i % 2) * 6.5 * k, y); c.scale(k / 9, k / 9); if (r.tone % 3 === 0) shape(c, 'clover', 'rgba(255,255,255,.07)', 'rgba(0,0,0,0)', 1); else if (r.tone % 3 === 1) shape(c, 'moon', 'rgba(255,255,255,.07)', 'rgba(0,0,0,0)', 1); else P(c, 'M0 -16 Q12 0 0 16 Q-12 0 0 -16Z', 'rgba(255,255,255,.07)'); c.restore(); }
      c.fillStyle = lin(c, Y(82), fl, T[2], T[3]); c.fillRect(0, Y(82), w, fl - Y(82)); for (x = L.x % (12 * k) - 12 * k; x < w; x += 12 * k) { c.fillStyle = 'rgba(30,10,10,.22)'; c.fillRect(x, Y(84), 2.5, fl - Y(84)); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x + 3, Y(84), 2, fl - Y(84)); } R(c, -5, Y(80.5), w + 10, 2.8 * k, 3, '#e8c391'); R(c, -5, Y(103.5), w + 10, 2.8 * k, 3, '#d3a873');
      c.fillStyle = lin(c, fl, Math.min(h, Y(150)), T[4], T[5]); c.fillRect(0, fl, w, h - fl); for (i = 1; i < 5; i++) { c.fillStyle = 'rgba(40,15,10,.2)'; c.fillRect(0, fl + 38 * k * i * i / 18, w, 2); } for (i = -9; i < 10; i++) P(c, 'M' + (w / 2 + i * 13 * k) + ' ' + fl + ' L' + (w / 2 + i * 24 * k) + ' ' + (fl + 60 * k), null, 'rgba(40,15,10,.13)', 2);
      c.fillStyle = 'rgba(30,10,30,.2)'; c.fillRect(0, 0, w, 0.5 * k);
      if (w > 100 * k + 260) both(function (s) {      // wide windows get a window with the moon on both sides
        var m = w / 2 + s * (50 * k + (w - 100 * k) / 4), z = Math.min(15 * k, (w - 100 * k) / 7); R(c, m - z - 10, Y(26) - 10, z * 2 + 20, z * 2.7 + 20, 12, '#e8c391'); R(c, m - z, Y(26), z * 2, z * 2.7, 6, lin(c, Y(26), Y(26) + z * 2.7, '#1f2257', '#5a4a94')); if (s > 0) { D(c, m + z * 0.2, Y(26) + z * 0.8, z * 0.4, '#fff1c0'); D(c, m + z * 0.42, Y(26) + z * 0.7, z * 0.34, '#2a2b63'); } for (i = 0; i < 9; i++) D(c, m - z + 8 + rnd(i + s * 3) * (z * 2 - 16), Y(26) + 8 + rnd(i + 20 + s) * z * 1.6, 1.6, '#fff'); R(c, m - 3, Y(26), 6, z * 2.7, 0, '#e8c391'); R(c, m - z, Y(26) + z * 1.3, z * 2, 6, 0, '#e8c391');
      });
      if (r.shelf) { R(c, X(9), Y(31), 82 * k, 3 * k, 5, '#6d4024'); R(c, X(9), Y(30), 82 * k, 2.6 * k, 5, '#c98d52'); both(function (s) { P(c, 'M' + X(50 + s * 34) + ' ' + Y(33) + ' q0 ' + 4 * k + ' ' + -s * 4 * k + ' ' + 4.4 * k, null, '#6d4024', 5); }); }
      // the frame around the door
      x = X(28); y = Y(36); i = 44 * k; c.fillStyle = 'rgba(30,10,20,.25)'; O(c, X(50), fl + 2, i * 0.72, 3 * k, 'rgba(30,10,20,.3)'); K.box(c, x - 3.4 * k, y - 3 * k, i + 6.8 * k, 74 * k, [15 * k, 15 * k, 2, 2]); c.fillStyle = lin(c, y, fl, '#d8cfe0', '#8f84a3'); c.fill(); for (i = 0; i < 7; i++) both(function (s) { R(c, X(50 + s * 23.6) - 1.7 * k, Y(50 + i * 8), 3.4 * k, 7 * k, 3, i % 2 ? 'rgba(255,255,255,.25)' : 'rgba(60,40,80,.14)'); });
      K.box(c, x, y, 44 * k, 71 * k, [12 * k, 12 * k, 0, 0]); c.fillStyle = '#1a1230'; c.fill();
    };
  }
  // The door leaf, 44 x 71 units.
  function leaf(k, tone) {
    return K.pic('leaf' + tone + Math.round(k * 10), 44 * k, 71 * k, function (c) {
      var i, C = [['#c9814a', '#8f4f2c'], ['#6fa3c9', '#3f6d94'], ['#d9705a', '#9c3f36'], ['#7fb06a', '#4c7a44'], ['#dba050', '#a0662a'], ['#a77fc4', '#6f4a90']][tone]; K.box(c, 0, 0, 44 * k, 71 * k, [12 * k, 12 * k, 0, 0]); c.save(); c.clip(); c.fillStyle = lin(c, 0, 71 * k, C[0], C[1]); c.fillRect(0, 0, 44 * k, 71 * k); for (i = 1; i < 5; i++) { c.fillStyle = 'rgba(40,10,20,.25)'; c.fillRect(i * 8.8 * k, 0, 2.5, 71 * k); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(i * 8.8 * k + 3, 0, 2, 71 * k); }
      [9, 64].forEach(function (y) { c.fillStyle = '#4a4660'; c.fillRect(0, y * k, 44 * k, 3.4 * k); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(0, y * k, 44 * k, 2); for (i = 0; i < 5; i++) D(c, (4 + i * 9) * k, (y + 1.7) * k, 1 * k, '#a9a4c2'); }); c.restore();
    });
  }
  function plate(k) { return K.pic('plate' + Math.round(k * 10), 41 * k, 50 * k, function (c) { R(c, 0, 1.2 * k, 41 * k, 48.5 * k, 4 * k, '#3a2c44'); R(c, 0, 0, 41 * k, 48.5 * k, 4 * k, lin(c, 0, 48 * k, '#8d86a8', '#5f5878')); R(c, 1.2 * k, 1.2 * k, 38.6 * k, 46 * k, 3.2 * k, '#4c4562'); [[2.7, 2.7], [38.3, 2.7], [2.7, 45.6], [38.3, 45.6]].forEach(function (p) { D(c, p[0] * k, p[1] * k, 0.7 * k, '#cfc8e6'); }); }); }

  // ---------- who is there ----------
  // The small guest: a gnome with a lantern. mood: 'wait', 'joy', 'eek'
  function guest(size, mood) {
    return A.sticker('gn' + mood, size, function (c) {
      both(function (s) { O(c, s * 9, 43, 10, 5, '#6f3f26'); }); P(c, 'M-20 40 Q-24 2 0 0 Q24 2 20 40Z', lin(c, 0, 40, '#4fa8e0', '#2f6fb5')); P(c, 'M-20 27 H20', null, '#6f3f26', 5); R(c, -4, 23, 8, 8, 2, '#ffd34d');
      if (mood === 'joy') { both(function (s) { P(c, 'M' + s * 16 + ' 10 L' + s * 32 + ' -10', null, '#3d8bc9', 9); D(c, s * 33, -12, 5.5, '#ffd9b8'); }); } else if (mood === 'eek') both(function (s) { P(c, 'M' + s * 16 + ' 12 L' + s * 20 + ' -8', null, '#3d8bc9', 9); D(c, s * 19, -10, 5.5, '#ffd9b8'); }); else { P(c, 'M-16 12 L-30 20', null, '#3d8bc9', 9); D(c, -31, 21, 5, '#ffd9b8'); P(c, 'M16 12 L30 8', null, '#3d8bc9', 9); D(c, 31, 7, 5, '#ffd9b8'); R(c, 24, 13, 16, 19, 4, '#ffe27a'); c.strokeStyle = '#6f3f26'; c.lineWidth = 3; K.box(c, 24, 13, 16, 19, 4); c.stroke(); D(c, 32, 23, 4, '#ff9a3d'); }
      D(c, 0, -10, 19, '#ffd9b8'); both(function (s) { O(c, s * 11, -4, 4.4, 3, 'rgba(255,110,110,.45)'); if (mood === 'joy') P(c, 'M' + (s * 7 - 4) + ' -10 q4 -6 8 0', null, INK, 3); else { D(c, s * 7, -11, mood === 'eek' ? 4.6 : 3.2, mood === 'eek' ? '#fff' : INK); if (mood === 'eek') D(c, s * 7, -11, 2, INK); } }); O(c, 0, -5, 5, 4, '#f5a98a'); P(c, 'M-15 -2 Q-13 16 0 22 Q13 16 15 -2 Q8 4 0 1 Q-8 4 -15 -2Z', '#fff'); if (mood === 'eek') O(c, 0, 6, 3.4, 4, '#8c2f45');
      P(c, 'M-22 -15 Q0 -26 22 -15 Q16 -40 6 -48 Q-14 -40 -22 -15Z', lin(c, -48, -15, '#ff7a72', '#d8344f')); P(c, 'M-22 -15 Q0 -26 22 -15', null, '#fff', 5);
    });
  }
  // The troll in its bed, from the front: 420 x 190. mood: 0 fast asleep, 1 stirring, 2 awake
  function troll(size, mood) {
    return A.unit('troll' + mood, 440, 220, size, function (c) {
      var G = ['#a8cc78', '#7fa858', '#587c42'], i; c.translate(0, 10);
      P(c, 'M-205 60 Q-214 -16 -150 -20 Q0 -44 150 -20 Q214 -16 205 60 Q200 100 0 100 Q-200 100 -205 60Z', lin(c, -30, 100, '#fffaf0', '#dccfe0')); P(c, 'M-190 40 Q-160 10 -120 8 M190 40 Q160 10 120 8', null, 'rgba(120,90,140,.25)', 5);
      both(function (s) { P(c, 'M' + s * 84 + ' 14 Q' + s * 140 + ' -26 ' + s * 150 + ' 14 Q' + s * 146 + ' 44 ' + s * 92 + ' 42Z', G[1]); P(c, 'M' + s * 96 + ' 18 Q' + s * 128 + ' -2 ' + s * 134 + ' 16 Q' + s * 128 + ' 32 ' + s * 98 + ' 32Z', '#d99a86'); });
      P(c, 'M-104 34 Q-108 -62 0 -66 Q108 -62 104 34 Q98 92 0 94 Q-98 92 -104 34Z', lin(c, -66, 94, G[0], G[1])); [[-74, 0, 7], [-64, 14, 4], [78, 4, 6], [70, -12, 4]].forEach(function (d) { D(c, d[0], d[1], d[2], 'rgba(70,105,50,.35)'); });
      // cap
      P(c, 'M-98 -14 Q-96 -84 0 -88 Q70 -88 100 -50 Q156 -66 170 -8 Q140 -34 102 -14 Q0 -46 -98 -14Z', lin(c, -88, -10, '#ff7f7a', '#d8344f')); for (i = 0; i < 3; i++) P(c, 'M' + (-62 + i * 52) + ' ' + (-70 - (i === 1 ? 12 : 0)) + ' Q' + (-50 + i * 48) + ' -44 ' + (-54 + i * 50) + ' -28', null, 'rgba(255,255,255,.7)', 9); P(c, 'M-100 -12 Q0 -46 102 -12', null, '#fff', 20); D(c, 170, -2, 17, '#fff');
      both(function (s) {
        var x = s * 42, y = 14; if (mood === 2) { D(c, x, y, 20, '#fff'); D(c, x, y, 8, INK); D(c, x - 3, y - 4, 3, '#fff'); P(c, 'M' + (x - 24) + ' ' + (y - 24 - s * -5) + ' L' + (x + 24) + ' ' + (y - 24 - s * 5), null, G[2], 11); }
        else if (mood === 1 && s > 0) { D(c, x, y + 2, 16, '#fff'); D(c, x - 3, y + 7, 6, INK); P(c, 'M' + (x - 18) + ' ' + (y + 1) + ' Q' + x + ' ' + (y - 24) + ' ' + (x + 18) + ' ' + (y + 1) + 'Z', G[2]); P(c, 'M' + (x - 22) + ' -10 L' + (x + 22) + ' -20', null, G[2], 9); }
        else { P(c, 'M' + (x - 18) + ' ' + y + ' q18 17 36 0', null, INK, 6); P(c, 'M' + (x - 20) + ' -10 q20 -9 40 0', null, G[2], 9); }
        O(c, s * 70, 40, 15, 9, 'rgba(240,110,100,.35)');
      });
      O(c, 0, 36, 31, 22, lin(c, 14, 58, '#c4dd92', '#8fb562')); O(c, -9, 27, 9, 5, 'rgba(255,255,255,.4)', -0.3); both(function (s) { O(c, s * 12, 47, 5.5, 4, G[2]); });
      if (mood === 2) { O(c, 0, 76, 26, 15, '#6e2538'); O(c, 0, 83, 15, 7, '#e0607e'); } else P(c, 'M-34 70 Q0 ' + (mood ? 74 : 86) + ' 34 70', null, G[2], 6); both(function (s) { P(c, 'M' + s * 30 + ' 74 L' + s * 26 + ' 54 L' + s * 17 + ' 76Z', '#fffaf0', '#d9cdb0', 2); });
    });
  }
  function lamp(size, on) { return A.unit('lamp' + on, 100, 130, size, function (c) { P(c, 'M0 -90 V-22', null, '#3a2c44', 5); if (on) c.drawImage(glow(130, '255,226,140', 0.8), -65, -30, 130, 130); D(c, 0, 24, 14, on ? '#fff6c8' : '#6b6480'); P(c, 'M-38 20 Q-34 -24 0 -26 Q34 -24 38 20Z', lin(c, -26, 20, on ? '#ff9a6b' : '#7d6a80', on ? '#e0554e' : '#574a66')); P(c, 'M-38 20 H38', null, on ? '#ffe27a' : '#8a7f9c', 6); }); }
  // A round patch of candle light with a shadow in it.
  function shade(s, turn, size) { return A.unit('sh' + s.id + turn, 110, 110, size, function (c) { D(c, 0, 0, 52, 'rgba(255,232,160,.35)'); D(c, 0, 0, 46, '#ffe9ae'); c.save(); c.rotate(turn * 1.5708); c.scale(0.68, 0.68); c.translate(-50, -50); c.fillStyle = '#3d2b4a'; c.fill(new Path2D(s.d + 'Z')); c.restore(); }); }
  function item(s, size) { return A.unit('it' + s.id, 100, 100, size, function (c) { R(c, -44, -38, 88, 84, 20, 'rgba(30,14,20,.5)'); R(c, -44, -44, 88, 84, 20, lin(c, -44, 40, '#fff8e8', '#ecd9b8')); c.translate(0, -2); c.scale(0.66, 0.66); c.translate(-50, -50); var p = new Path2D(s.d + 'Z'); c.fillStyle = s.fill; c.fill(p); s.more(c, A); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 4; c.stroke(p); }); }
  root.Draw = { HUE: HUE, glow: glow, shape: shape, button: button, mark: mark, key: key, goldkey: goldkey, thing: thing, critter: critter, bottle: bottle, book: book, room: room, leaf: leaf, plate: plate, guest: guest, troll: troll, lamp: lamp, shade: shade, item: item };
})(window);
