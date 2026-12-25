/* Day for Knight: how everything looks, once by day and once by night. Pictures are made once and then copied. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, R = A.R, rnd = A.rnd, lin = A.lin, both = A.both, INK = '#2a2140', U = 44;   // U: dots per unit in the pictures of islands

  function glow(size, rgb, a) { return K.pic('gl' + rgb + a + Math.round(size), size, size, function (c) { var g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }, 1); }
  function star(c, x, y, r, fill) { P(c, 'M' + x + ' ' + (y - r) + ' Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + ' Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z', fill); }
  function rays(c, r, n, long, fill) { for (var i = 0; i < n; i++) { c.save(); c.rotate(i / n * 6.2832); P(c, 'M' + -r * 0.2 + ' ' + -r * 1.08 + ' L0 ' + -r * (i % 2 ? long : 1 + (long - 1) * 0.7) + ' L' + r * 0.2 + ' ' + -r * 1.08 + 'Z', fill, fill, 4); c.restore(); } }
  function sleepy(c, x, r, ink) { both(function (s) { P(c, 'M' + (x + s * r * 0.36 - r * 0.15) + ' ' + -r * 0.04 + ' q' + r * 0.15 + ' ' + r * 0.16 + ' ' + r * 0.3 + ' 0', null, ink, r * 0.075); }); }

  // ---------- sky ----------
  function sky(night, w, h) {
    return K.pic('sky' + night, w, h, function (c) {
      var i, r = Math.min(w * 0.17, h * 0.1, 84), x = w * (night ? 0.7 : 0.72), y = h * 0.25;
      c.fillStyle = night ? lin(c, 0, h, '#0d0b3a', '#2a1f70', '#5b3b9c', '#a35aa8') : lin(c, 0, h, '#38b2e6', '#8bdcea', '#ffeec2', '#ffc48f'); c.fillRect(0, 0, w, h);
      if (night) {
        P(c, 'M' + -20 + ' ' + h * 0.34 + ' Q' + w * 0.3 + ' ' + h * 0.05 + ' ' + (w + 20) + ' ' + h * 0.12 + ' L' + (w + 20) + ' ' + h * 0.24 + ' Q' + w * 0.4 + ' ' + h * 0.2 + ' -20 ' + h * 0.5 + 'Z', 'rgba(170,140,255,.13)');
        for (i = 0; i < 90; i++) D(c, rnd(i) * w, rnd(i + 200) * h * 0.72, 0.6 + rnd(i + 9) * 1.3, 'rgba(255,255,255,' + (0.35 + rnd(i + 40) * 0.6) + ')'); for (i = 0; i < 9; i++) star(c, rnd(i + 70) * w, rnd(i + 80) * h * 0.55, 5 + rnd(i) * 6, '#fff3c4');
        c.drawImage(glow(r * 6, '190,170,255', 0.5), x - r * 3, y - r * 3, r * 6, r * 6); c.save(); c.translate(x, y); D(c, 0, 0, r, lin(c, -r, r, '#fffbe6', '#ffe6a8')); D(c, -r * 0.5, r * 0.45, r * 0.15, 'rgba(214,170,100,.35)'); D(c, r * 0.55, -r * 0.35, r * 0.11, 'rgba(214,170,100,.35)'); D(c, -r * 0.6, -r * 0.3, r * 0.09, 'rgba(214,170,100,.3)');
        sleepy(c, 0, r, '#8a5f4a'); O(c, 0, r * 0.34, r * 0.1, r * 0.07, '#8a5f4a'); both(function (s) { O(c, s * r * 0.55, r * 0.22, r * 0.15, r * 0.09, 'rgba(255,130,120,.4)'); });
        P(c, 'M' + -r * 0.86 + ' ' + -r * 0.5 + ' Q0 ' + -r * 1.1 + ' ' + r * 0.86 + ' ' + -r * 0.5 + ' Q' + r * 0.9 + ' ' + -r * 1.7 + ' ' + r * 1.65 + ' ' + -r * 0.9 + ' Q' + r * 0.7 + ' ' + -r * 2.1 + ' ' + -r * 0.86 + ' ' + -r * 0.5 + 'Z', '#7b62e0'); P(c, 'M' + -r * 0.9 + ' ' + -r * 0.5 + ' Q0 ' + -r * 1.08 + ' ' + r * 0.9 + ' ' + -r * 0.5, null, '#fff', r * 0.22); D(c, r * 1.66, -r * 0.86, r * 0.19, '#fff'); c.restore();
      } else {
        c.drawImage(glow(r * 7, '255,250,210', 0.85), x - r * 3.5, y - r * 3.5, r * 7, r * 7); c.save(); c.translate(x, y); rays(c, r, 16, 1.5, '#ffd34d'); D(c, 0, 0, r, lin(c, -r, r, '#fff0a0', '#ffbf3a'));
        both(function (s) { O(c, s * r * 0.34, -r * 0.05, r * 0.1, r * 0.14, '#7a4a28'); D(c, s * r * 0.34 - r * 0.03, -r * 0.1, r * 0.04, '#fff'); O(c, s * r * 0.58, r * 0.2, r * 0.15, r * 0.1, 'rgba(255,110,80,.45)'); }); P(c, 'M' + -r * 0.26 + ' ' + r * 0.2 + ' Q0 ' + r * 0.6 + ' ' + r * 0.26 + ' ' + r * 0.2 + 'Z', '#a2452e'); c.restore();
      }
    }, 1.5);
  }
  function cloud(night, i, size) {
    return A.unit('cl' + night + i, 220, 100, size, function (c) {
      var B = [[-60, 14, 32], [-26, -4, 40], [22, -12, 46], [64, 12, 32], [0, 20, 44]]; B.forEach(function (b) { O(c, b[0], b[1] + 7, b[2], b[2] * 0.7, night ? '#4a3a94' : i ? '#ffd9b8' : '#cdeaf5'); }); B.forEach(function (b) { O(c, b[0], b[1] - 2, b[2] * 0.95, b[2] * 0.64, night ? '#6a56b8' : '#fff'); });
    });
  }
  // Far land, 900 wide and made so that it can be laid side by side. layer 0 is furthest away.
  var FAR = 900;
  function tower(c, x, y, w, h, C, lit, i) {
    R(c, x - w / 2, y - h, w, h + 60, 2, C[0]); c.fillStyle = 'rgba(0,0,30,.1)'; c.fillRect(x + w * 0.12, y - h, w * 0.38, h + 60); for (var k = 0; k < 3; k++) { c.fillStyle = C[0]; c.fillRect(x - w * 0.62 + k * w * 0.47, y - h - w * 0.2, w * 0.3, w * 0.24); } R(c, x - w * 0.62, y - h, w * 1.24, w * 0.22, 2, C[0]);
    if (i % 2) { P(c, 'M' + -0.68 * w + ' 0 L0 ' + -w * 1.6 + ' L' + 0.68 * w + ' 0Z', null); c.save(); c.translate(x, y - h - w * 0.12); P(c, 'M' + -0.72 * w + ' 0 Q' + -0.1 * w + ' ' + -w * 0.7 + ' 0 ' + -w * 1.9 + ' Q' + 0.1 * w + ' ' + -w * 0.7 + ' ' + 0.72 * w + ' 0Z', C[1]); P(c, 'M0 ' + -w * 1.85 + ' V' + -w * 2.5, null, C[2], 2); P(c, 'M0 ' + -w * 2.5 + ' l' + w * 0.7 + ' ' + w * 0.2 + ' l' + -w * 0.7 + ' ' + w * 0.22 + 'Z', C[2]); c.restore(); }
    P(c, 'M' + (x - w * 0.13) + ' ' + (y - h * 0.62) + ' v' + -w * 0.24 + ' a' + w * 0.13 + ' ' + w * 0.15 + ' 0 0 1 ' + w * 0.26 + ' 0 v' + w * 0.24 + 'Z', lit);
  }
  function far(night, layer, h) {
    return K.pic('far' + night + layer, FAR, h, function (c) {
      var i, x, y, C = night ? [['#3c2f86', '#2c2270', '#8f7bea'], ['#2a2168', '#1d164f', '#7f6be0']][layer] : [['#f7d3bd', '#ee9f98', '#ff7f7a'], ['#9fd6b0', '#f0a35e', '#ff7a5c']][layer], lit = night ? '#ffd879' : layer ? '#7fbf97' : '#eebba6', hill = night ? ['#453691', '#2f2574'][layer] : ['#f3cbb2', '#8fd0a0'][layer];
      function land(base, amp, fill, f) { var d = 'M0 ' + h; for (var q = 0; q <= FAR; q += 15) d += ' L' + q + ' ' + (base + Math.sin(q / FAR * 6.2832 * f) * amp + Math.sin(q / FAR * 6.2832 * (f + 2) + 1) * amp * 0.5); P(c, d + ' L' + FAR + ' ' + h + 'Z', fill); }
      if (!layer) { [[150, 34, 110], [196, 46, 170], [246, 32, 96], [610, 30, 90], [652, 42, 140], [690, 26, 74]].forEach(function (t, k) { tower(c, t[0], h * 0.55, t[1], t[2], C, lit, k + 1 - (k % 3 === 1 ? 1 : 0) + (k % 3 === 1 ? 1 : 0)); }); land(h * 0.46, 20, lin(c, h * 0.3, h, hill, night ? '#5a45a8' : '#ffe0c2'), 2); }
      else {
        land(h * 0.5, 26, lin(c, h * 0.35, h, hill, night ? '#42338c' : '#c8ebb9'), 3);
        for (i = 0; i < 26; i++) { x = 14 + i * 34 + rnd(i) * 14; y = h * (0.56 + rnd(i + 3) * 0.2); var s = 16 + rnd(i + 5) * 18; P(c, 'M' + x + ' ' + (y + s * 0.7) + ' V' + y, null, night ? '#1d164f' : '#a8714f', 4); if (i % 3) { O(c, x, y - s * 0.5, s * 0.55, s * 0.8, night ? '#241b5e' : ['#6fbf87', '#7ccb8e'][i % 2]); O(c, x - s * 0.14, y - s * 0.75, s * 0.2, s * 0.3, night ? 'rgba(150,130,255,.2)' : 'rgba(255,255,255,.28)'); } else P(c, 'M' + (x - s * 0.55) + ' ' + y + ' L' + x + ' ' + (y - s * 1.9) + ' L' + (x + s * 0.55) + ' ' + y + 'Z', night ? '#281e66' : '#5fb283'); }
      }
    }, 1.5);
  }

  // ---------- islands ----------
  // kind 0 sun, 1 moon, 2 castle wall; len in units, to the nearest half; real: false for the outline that shows where it will be
  var DEEP = 3.4, OVER = 1.3;
  function island(kind, len, real) {
    len = Math.max(2, Math.round(len * 2) / 2);
    return K.pic('is' + kind + len + real, (len + 1.6) * U, (DEEP + OVER) * U, function (c) {
      var w = len * U, i, x, n, d, s; c.translate(0.8 * U, OVER * U);
      if (kind === 2) {
        d = 'M-6 0 H' + (w + 6) + ' V22 H' + w + ' L' + (w - 14) + ' ' + U * 2.6 + ' Q' + w / 2 + ' ' + U * 3.3 + ' 14 ' + U * 2.6 + ' L0 22 H-6Z'; P(c, d, lin(c, 0, U * 3, '#d9d3e6', '#a99fc4', '#7f74a3')); c.save(); c.clip(new Path2D(d));
        for (i = 0; i < 7; i++) for (x = -(i % 2) * 22; x < w + 20; x += 44) if (rnd(x * 3 + i * 7 + len) < 0.62) R(c, x + 2, 24 + i * 17, 40, 14, 4, rnd(x + i) < 0.5 ? 'rgba(255,255,255,.2)' : 'rgba(70,50,110,.13)'); c.restore();
        R(c, -8, -2, w + 16, 20, 6, '#efeaf7'); R(c, -8, 12, w + 16, 7, 3, 'rgba(90,70,140,.28)'); for (x = 6; x < w - 20; x += 44) { R(c, x, U * 1.9, 0, 0, 0, '#000'); }
        for (i = 0; i < len / 3; i++) { x = 20 + rnd(i + len) * (w - 40); P(c, 'M' + x + ' 16 q-7 20 3 34 q8 12 0 26', null, '#6cae7c', 4); for (n = 0; n < 4; n++) O(c, x + (n % 2 ? 6 : -5), 26 + n * 13, 6, 3.6, '#86c98f', n % 2 ? 0.5 : -0.5); }
        both(function (q) { x = q < 0 ? w * 0.18 : w * 0.82; P(c, 'M' + (x - 13) + ' 34 h26 v36 l-13 -9 l-13 9Z', q < 0 ? '#ffbf3a' : '#8a72ee'); if (q < 0) { D(c, x, 48, 6, '#fff3c4'); } else P(c, 'M' + (x + 3) + ' 41 a7.5 7.5 0 1 0 5 11 a6 6 0 0 1 -5 -11Z', '#fff'); });
        return;
      }
      s = [['#ffe27a', '#7fce5e', '#4fa653', '#e79a62', '#c26a48', '#8d4640'], ['#8ff5ea', '#3fc0c9', '#2590ae', '#6a56c4', '#46379c', '#2b2170']][kind];
      d = 'M-10 8 Q-12 -2 4 -2 H' + (w - 4) + ' Q' + (w + 12) + ' -2 ' + (w + 10) + ' 8 Q' + (w + 4) + ' 26 ' + (w - 16) + ' 38'; n = Math.max(2, Math.round(len / 1.7)); for (i = n - 1; i > 0; i--) { x = w * i / n; d += ' Q' + (x + w / n * 0.35) + ' ' + (62 + rnd(i + len) * 60) + ' ' + x + ' ' + (44 + rnd(i * 3 + len) * 26); } d += ' Q14 60 14 38 Q-6 26 -10 8Z';
      if (!real) { c.globalAlpha = 0.16; P(c, d, kind ? '#8f7cff' : '#fff'); c.globalAlpha = 1; c.setLineDash([9, 9]); P(c, d, null, kind ? 'rgba(70,45,160,.75)' : 'rgba(255,226,140,.8)', 3.4); c.setLineDash([]); c.globalAlpha = 0.85; n = w / 2; if (kind) P(c, 'M' + (n + 4) + ' 12 a10 10 0 1 0 8 15 a8.5 8.5 0 0 1 -8 -15Z', 'rgba(70,45,160,.75)'); else { D(c, n, 22, 7, 'rgba(255,226,140,.9)'); c.save(); c.translate(n, 22); rays(c, 8, 8, 1.7, 'rgba(255,226,140,.9)'); c.restore(); } return; }
      P(c, d, lin(c, 0, 110, s[3], s[4], s[5])); c.save(); c.clip(new Path2D(d)); for (i = 0; i < len * 2.5; i++) O(c, rnd(i + len) * w, 34 + rnd(i + 30) * 60, 7 + rnd(i) * 8, 5 + rnd(i + 1) * 4, kind ? 'rgba(160,140,255,.22)' : 'rgba(255,220,170,.28)', rnd(i) * 2); c.restore();
      if (kind) for (i = 0; i < len / 2.2; i++) { x = 18 + rnd(i + 11 + len) * (w - 36); P(c, 'M' + (x - 7) + ' 44 L' + (x - 2) + ' 78 L' + (x + 5) + ' 44Z', '#a5f4ff'); P(c, 'M' + (x + 3) + ' 42 L' + (x + 9) + ' 64 L' + (x + 13) + ' 42Z', '#6fd4f0'); }
      // the grass on top
      var e = 'M-12 6 Q-12 -6 4 -6 H' + (w - 4) + ' Q' + (w + 12) + ' -6 ' + (w + 12) + ' 6'; for (x = w + 12, i = 0; x > -12; x -= 15, i++) e += ' Q' + (x - 3) + ' ' + (20 + rnd(i + len) * 11) + ' ' + Math.max(-12, x - 15) + ' ' + 11; P(c, e + 'Z', lin(c, -6, 26, s[1], s[2])); P(c, 'M-4 -4 H' + (w + 4), null, s[0], 5);
      for (i = 0; i < len * 1.4; i++) {
        x = 8 + rnd(i * 5 + len * 3) * (w - 16); n = rnd(i + 17 + len);
        if (n < 0.4) P(c, 'M' + (x - 5) + ' -5 q-2 -9 -5 -12 M' + x + ' -5 v-15 M' + (x + 5) + ' -5 q2 -8 5 -11', null, s[1], 3.4);
        else if (!kind) { if (n < 0.68) { var tu = n < 0.54 ? ['#ff6f8f', '#ffa3b5'] : ['#9a7bea', '#c3adff']; P(c, 'M' + x + ' -4 V-24', null, '#4fa653', 3.5); O(c, x + 6, -12, 7, 3, '#6cbf58', -0.6); P(c, 'M' + (x - 8) + ' -36 l4 5 l4 -7 l4 7 l4 -5 V-28 Q' + x + ' -16 ' + (x - 8) + ' -28Z', tu[0], tu[0], 2); O(c, x - 3, -28, 2, 4.5, tu[1]); } else { P(c, 'M' + x + ' -4 V-15', null, '#4fa653', 3); [0, 1, 2, 3, 4].forEach(function (q) { D(c, x + Math.cos(q * 1.257) * 4.6, -18 + Math.sin(q * 1.257) * 4.6, 3.6, n < 0.85 ? '#ff8fa8' : '#fff'); }); D(c, x, -18, 3, '#ffd34d'); } }
        else if (n < 0.72) { P(c, 'M' + (x - 4) + ' -4 Q' + (x - 1) + ' -14 ' + (x - 3) + ' -20 H' + (x + 3) + ' Q' + (x + 1) + ' -14 ' + (x + 4) + ' -4Z', '#e9ddff'); P(c, 'M' + (x - 14) + ' -18 Q' + (x - 12) + ' -37 ' + x + ' -37 Q' + (x + 12) + ' -37 ' + (x + 14) + ' -18 Q' + x + ' -12 ' + (x - 14) + ' -18Z', n < 0.55 ? '#ff7fd0' : '#67e6ff'); D(c, x - 5, -27, 3, 'rgba(255,255,255,.85)'); D(c, x + 5, -24, 2.3, 'rgba(255,255,255,.85)'); }
        else { P(c, 'M' + x + ' -4 Q' + (x + 4) + ' -18 ' + (x - 2) + ' -28', null, '#3fc0c9', 3); D(c, x - 2, -30, 5, '#a9fff4'); D(c, x - 2, -30, 9, 'rgba(140,255,240,.25)'); }
      }
    });
  }

  // ---------- the knight and the others ----------
  // pose: 0 to 3 running, 'up', 'down', 'ouch'. Feet at the lower edge of a 100 x 120 picture (y = 52).
  function knight(size, pose, night) {
    return A.sticker('kn' + pose + night, size, function (c) {
      c.translate(0, 2); var run = typeof pose === 'number', a = run ? pose * 1.5708 : 0, bob = run ? Math.abs(Math.sin(a)) * -3 : 0, M = night ? ['#cfd6ff', '#8f98dc', '#5b62a8'] : ['#ffffff', '#c9d2e2', '#8b97b0'], red = night ? '#8a6bff' : '#ff5a5a', red2 = night ? '#5b40c9' : '#c9333f';
      function leg(dx, lift, back) { P(c, 'M' + (back ? -5 : 6) + ' 20 L' + (dx + (back ? -5 : 6)) + ' ' + (38 - lift), null, back ? M[2] : M[1], 10); R(c, dx + (back ? -11 : 0), 36 - lift, 17, 9, 4, back ? '#4d3a5c' : '#66486f'); }
      if (run) { leg(-Math.sin(a) * 13, Math.max(0, Math.cos(a)) * 10, true); leg(Math.sin(a) * 13, Math.max(0, -Math.cos(a)) * 10); } else if (pose === 'up') { leg(-13, 2, true); leg(9, 13); } else { leg(-8, 9, true); leg(9, 3); }
      c.translate(0, bob);
      P(c, pose === 'down' ? 'M-8 -6 Q-34 -34 -44 -30 Q-30 -14 -34 -2 Q-20 6 -8 14Z' : pose === 'up' ? 'M-8 -6 Q-30 8 -36 30 Q-24 24 -14 32 Q-8 18 -4 14Z' : 'M-8 -6 Q-32 -4 -42 ' + (8 + bob * 2) + ' Q-32 10 -35 22 Q-20 14 -8 16Z', lin(c, -20, 30, red, red2));      // cape
      R(c, -15, -8, 30, 31, 12, lin(c, -8, 23, M[0], M[1])); P(c, 'M-14 12 Q0 20 14 12', null, red, 5); D(c, 3, 3, 5, night ? '#ffe27a' : '#ffc42e');
      // helmet, with a feather
      P(c, 'M-4 -42 Q-28 -58 -37 -36 Q-24 -40 -12 -30Z', red); P(c, 'M-6 -41 Q-24 -50 -32 -38', null, 'rgba(255,255,255,.4)', 3);
      R(c, -23, -45, 47, 40, 18, lin(c, -45, -5, M[0], M[1])); P(c, 'M-20 -17 Q0 -6 22 -17', null, M[2], 2.5); R(c, -4, -31, 30, 15, 7, '#2a2140'); D(c, 6, -23.5, pose === 'ouch' ? 2.2 : 4, night ? '#ffe27a' : '#fff'); D(c, 18, -23.5, pose === 'ouch' ? 2.2 : 4, night ? '#ffe27a' : '#fff'); O(c, -9, -37, 8, 3.6, 'rgba(255,255,255,.7)', -0.4); D(c, -13, -20, 2.6, M[2]);
      // arm with a small shield
      P(c, 'M9 2 L' + (pose === 'up' ? '26 -12' : pose === 'down' ? '25 -6' : '20 8'), null, M[1], 8); c.save(); c.translate(pose === 'up' ? 28 : pose === 'down' ? 27 : 21, pose === 'up' ? -12 : pose === 'down' ? -5 : 8); P(c, 'M-10 -11 H10 V0 Q8 11 0 15 Q-8 11 -10 0Z', night ? '#3b2f8c' : '#ffc42e', '#fff', 2.5); if (night) P(c, 'M2 -6 a6 6 0 1 0 4 9 a5 5 0 0 1 -4 -9Z', '#ffe27a'); else { D(c, 0, 0, 4, '#ff6b3d'); } c.restore();
    }, '#fff');
  }
  // The sun dragon is awake by day, the moon dragon by night.
  function dragon(size, kind, awake) {
    return A.sticker('dr' + kind + awake, size, function (c) {
      var C = kind ? ['#b79bff', '#7a56e0', '#4d31a8', '#e9dcff'] : ['#ffb27a', '#f2603a', '#b83426', '#ffe9b8']; c.translate(0, awake ? 4 : 12);
      P(c, 'M18 26 Q46 30 42 6 Q41 0 46 -6', null, C[1], 9); P(c, 'M46 -16 l7 11 l-14 1Z', C[2]);
      if (awake) both(function (s) { P(c, 'M' + s * 12 + ' -2 Q' + s * 30 + ' -40 ' + s * 48 + ' -28 Q' + s * 40 + ' -18 ' + s * 44 + ' -8 Q' + s * 34 + ' -10 ' + s * 32 + ' 2 Q' + s * 22 + ' -2 ' + s * 14 + ' 10Z', C[2]); }); else P(c, 'M4 6 Q30 -14 36 14 Q24 8 10 22Z', C[2]);
      O(c, 2, 20, 27, awake ? 21 : 15, lin(c, 0, 40, C[0], C[1])); O(c, -4, 26, 16, awake ? 14 : 8, C[3]); if (awake) { O(c, -13, 39, 9, 5, C[1]); O(c, 13, 39, 9, 5, C[1]); }
      c.save(); c.translate(-6, awake ? -10 : 12); both(function (s) { P(c, 'M' + s * 9 + ' -17 L' + s * 18 + ' -33 L' + s * 21 + ' -12Z', '#fff3d0'); }); P(c, 'M-4 -22 l5 -9 l5 9Z', C[2]); O(c, 0, 0, 27, 21, lin(c, -21, 21, C[0], C[1])); O(c, -7, 9, 18, 10, C[3]); D(c, -14, 5, 2, C[2]); D(c, -4, 5, 2, C[2]);
      if (awake) { both(function (s) { O(c, s * 11 - 3, -6, 6.5, 7.5, '#fff'); D(c, s * 11 - 5, -5, 3.4, INK); P(c, 'M' + (s * 11 - 3 - s * 7) + ' ' + -10 + ' L' + (s * 11 - 3 + s * 7) + ' ' + -16, null, C[2], 4); }); P(c, 'M-20 12 Q-7 19 6 12', null, C[2], 3); P(c, 'M-16 13 l3 6 l3 -5Z M-4 14 l3 5 l3 -6Z', '#fff'); }
      else { both(function (s) { P(c, 'M' + (s * 11 - 9) + ' -4 q6 6 12 0', null, INK, 3.4); }); O(c, -8, 13, 3.5, 3, C[2]); } c.restore();
    }, '#fff');
  }
  function coin(size, night, faint) {
    return A.unit('co' + night + faint, 100, 100, size, function (c) {
      if (faint) c.globalAlpha = 0.38;
      if (night) { P(c, 'M14 -40 A42 42 0 1 0 38 24 A34 34 0 0 1 14 -40Z', lin(c, -40, 40, '#fffbe0', '#c9b8ff'), faint ? null : '#5b40c9', 5); if (!faint) star(c, 22, -8, 15, '#fff'); }
      else { rays(c, 26, 10, 1.7, '#ffb52e'); D(c, 0, 0, 28, faint ? '#ffd34d' : '#ff9a1f'); D(c, 0, -1, 24, lin(c, -24, 24, '#fff3a8', '#ffc42e')); O(c, -8, -10, 8, 5, 'rgba(255,255,255,.8)', -0.5); }
    });
  }
  function bell(size) { return A.sticker('bell', size, function (c) { P(c, 'M-34 44 V-30 Q-34 -42 -20 -42 H24', null, '#8a5a3c', 9); c.translate(14, 2); P(c, 'M0 -40 V-26', null, '#6b4634', 4); P(c, 'M-22 16 Q-15 8 -15 -8 Q-14 -27 0 -27 Q14 -27 15 -8 Q15 8 22 16Z', lin(c, -27, 16, '#ffe98a', '#f0a52a')); D(c, 0, 20, 6, '#b8741a'); P(c, 'M-22 16 H22', null, '#ffd34d', 6); P(c, 'M-7 -17 Q-10 -6 -10 2', null, 'rgba(255,255,255,.7)', 4); }); }
  function heart(size, full) { return A.unit('he' + full, 60, 56, size, function (c) { P(c, 'M0 24 C-38 0 -22 -28 0 -12 C22 -28 38 0 0 24Z', full ? lin(c, -20, 24, '#ff8fa0', '#f0374f') : 'rgba(255,255,255,.18)', full ? '#fff' : 'rgba(255,255,255,.5)', 4); if (full) O(c, -11, -7, 5, 3.5, 'rgba(255,255,255,.8)', -0.5); }); }
  function owl(size, f) { return A.sticker('owl' + f, size, function (c) { both(function (s) { P(c, f ? 'M' + s * 14 + ' -4 Q' + s * 40 + ' -40 ' + s * 48 + ' -22 Q' + s * 40 + ' -2 ' + s * 16 + ' 14Z' : 'M' + s * 14 + ' -8 Q' + s * 44 + ' -4 ' + s * 44 + ' 26 Q' + s * 30 + ' 22 ' + s * 14 + ' 12Z', '#8a5f48'); }); O(c, 0, 0, 23, 28, lin(c, -28, 28, '#b98663', '#94664b')); O(c, 0, 10, 15, 16, '#f3dcbd'); both(function (s) { P(c, 'M' + s * 8 + ' -22 L' + s * 20 + ' -36 L' + s * 21 + ' -16Z', '#94664b'); D(c, s * 9.5, -10, 10.5, '#fff6e6'); D(c, s * 9, -9, 5.4, INK); D(c, s * 9 - 2, -11, 2, '#fff'); P(c, 'M' + s * 8 + ' 28 v9', null, '#ffb02e', 5); }); P(c, 'M-4 -3 H4 L0 6Z', '#ffb02e'); }); }

  root.Draw = { U: U, DEEP: DEEP, OVER: OVER, FAR: FAR, sky: sky, cloud: cloud, far: far, island: island, knight: knight, dragon: dragon, coin: coin, bell: bell, heart: heart, owl: owl, glow: glow, star: star };
})(window);
