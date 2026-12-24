/* Hedgelight: all pictures. The moonlit wood behind the start screen, the meadow underfoot,
 * the hedgehog and everything that wants its lantern. Each picture is drawn once and then copied. */
(function () {
  'use strict';
  var S = Scenery, P = S.path, O = S.oval, D = S.disc, Q = S.box, INK = '#1c1638';
  function pic(key, w, h, draw) { return S.pic('hl' + key, w, h, draw); }

  // The same picture almost white, for the moment something is hit.
  function lit(key, w, h, draw, flash) {
    return flash ? pic(key + 'lit', w, h, function (c) { draw(c); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,250,235,.8)'; c.fillRect(-w, -h, w * 2, h * 2); }) : pic(key, w, h, draw);
  }

  // ---------- the hedgehog, facing right; feet at y = 14; step moves the feet ----------
  function hedgehog(c, step, pole) {
    O(c, 0, 15, 20, 4, 'rgba(5,8,30,.4)');
    [-9, 5].forEach(function (x, i) { O(c, x + (i ? step : -step) * 3, 13, 5, 3, '#c08a5c'); });
    var i, a;
    c.fillStyle = '#3b2a4a'; c.beginPath(); c.moveTo(13, 11);          // spines: three rows, light tips
    for (i = 0; i <= 22; i++) { a = 0.35 - i * 0.165; c.lineTo(-3 + Math.cos(a) * (i % 2 ? 16 : 21.5), 1 + Math.sin(a) * (i % 2 ? 14 : 19)); }
    c.lineTo(-16, 12); c.closePath(); c.fill();
    c.fillStyle = '#6b4a5e'; c.beginPath(); for (i = 0; i <= 18; i++) { a = 0.2 - i * 0.19; c.lineTo(-3 + Math.cos(a) * (i % 2 ? 12 : 16.5), 1.5 + Math.sin(a) * (i % 2 ? 10 : 14.5)); } c.closePath(); c.fill();
    for (i = 0; i < 13; i++) { a = -0.5 - i * 0.21; P(c, 'M' + (-3 + Math.cos(a) * 9) + ' ' + (1 + Math.sin(a) * 8) + 'L' + (-3 + Math.cos(a) * 13.5) + ' ' + (1 + Math.sin(a) * 12), null, i % 2 ? '#b98f84' : '#e8c8a0', 1.6); }
    O(c, 6, 7, 11, 7.5, '#f0c896'); O(c, 9, 2.5, 9.5, 8, '#ffdcae');   // tummy, face
    P(c, 'M14 -1Q22 1 22 5Q20 8 13 8Z', '#ffdcae'); D(c, 21.5, 4, 2.5, INK); D(c, 20.8, 3.2, 0.8, '#fff');
    D(c, 3, -5, 3.6, '#e0a878'); D(c, 3, -5, 1.9, '#ff9a9a');
    D(c, 11.5, 0.5, 2.3, INK); D(c, 12.2, -0.3, 0.8, '#fff'); O(c, 9, 6, 2.6, 1.6, 'rgba(255,100,110,.5)'); P(c, 'M14 7q2.5 1.5 4 0', null, INK, 1);
    if (pole) {
      P(c, 'M12 12L20 -15Q22 -21 26 -18', null, '#8a5a34', 2.4); D(c, 13.5, 8, 2.8, '#f0c896');
      P(c, 'M26 -18V-15', null, '#c9a06a', 1); Q(c, 21.5, -15.5, 9, 2.4, 1, '#7a4a28'); Q(c, 22, -13, 8, 10, 2.5, '#fff3b8'); Q(c, 24, -11, 4, 7, 2, '#ffb83a'); P(c, 'M22.5 -13V-3M29.5 -13V-3', null, '#7a4a28', 1.2); Q(c, 21, -4, 10, 2.4, 1, '#7a4a28');
    }
  }
  function wing(c, R, big) {   // the right wing of a moth, hinge at 0, 0
    var a = big ? '#6a4fa8' : '#9a8cc8', b = big ? '#8f6fd6' : '#c3b6ea', d = big ? '#472f7d' : '#6f5fa0';
    P(c, 'M0 ' + -R * 0.2 + 'Q' + R * 0.5 + ' ' + -R * 1.3 + ' ' + R * 1.35 + ' ' + -R * 0.95 + 'Q' + R * 1.5 + ' ' + -R * 0.1 + ' ' + R * 0.8 + ' ' + R * 0.2 + 'Q' + R * 1.05 + ' ' + R * 0.95 + ' ' + R * 0.45 + ' ' + R * 0.95 + 'Q0 ' + R * 0.7 + ' 0 ' + R * 0.2 + 'Z', a, d, R * 0.08);
    P(c, 'M' + R * 0.1 + ' ' + -R * 0.2 + 'Q' + R * 0.5 + ' ' + -R + ' ' + R * 1.15 + ' ' + -R * 0.75 + 'Q' + R * 1.2 + ' ' + -R * 0.2 + ' ' + R * 0.2 + ' 0Z', b);
    D(c, R * 0.82, -R * 0.48, R * 0.26, big ? '#ffcf5a' : '#fff0c0'); D(c, R * 0.82, -R * 0.48, R * 0.13, d); D(c, R * 0.5, R * 0.52, R * 0.15, big ? '#ff8f6a' : '#e4dcff');
  }
  function mothBody(c, R, big) {
    P(c, 'M' + -R * 0.12 + ' ' + -R * 0.6 + 'Q' + -R * 0.5 + ' ' + -R * 1.15 + ' ' + -R * 0.7 + ' ' + -R * 1.05 + 'M' + R * 0.12 + ' ' + -R * 0.6 + 'Q' + R * 0.5 + ' ' + -R * 1.15 + ' ' + R * 0.7 + ' ' + -R * 1.05, null, big ? '#d8c8ff' : '#5a4a80', R * 0.09);
    O(c, 0, R * 0.25, R * 0.26, R * 0.68, big ? '#3a2766' : '#5a4a80'); [0.15, 0.4, 0.65].forEach(function (y) { P(c, 'M' + -R * 0.18 + ' ' + R * y + 'H' + R * 0.18, null, big ? '#8f6fd6' : '#8a7ab8', R * 0.08); });
    O(c, 0, -R * 0.32, R * 0.36, R * 0.3, big ? '#d8c8ff' : '#e4dcff'); D(c, 0, -R * 0.55, R * 0.3, big ? '#4a3480' : '#6f5fa0');
    [-1, 1].forEach(function (s) { D(c, s * R * 0.16, -R * 0.57, R * 0.13, big ? '#ff5a5a' : '#ffe27a'); D(c, s * R * 0.14, -R * 0.55, R * 0.06, INK); });
  }
  function beetle(c, r) {
    [-1, 1].forEach(function (s) { [-0.5, 0, 0.5].forEach(function (y) { P(c, 'M' + s * r * 0.6 + ' ' + r * y + 'L' + s * r * 1.25 + ' ' + r * (y * 1.5 + 0.1), null, '#0f2a33', r * 0.14); }); });
    O(c, 0, -r * 0.7, r * 0.55, r * 0.42, '#12303a'); P(c, 'M' + -r * 0.2 + ' ' + -r + 'L' + -r * 0.45 + ' ' + -r * 1.35 + 'M' + r * 0.2 + ' ' + -r + 'L' + r * 0.45 + ' ' + -r * 1.35, null, '#12303a', r * 0.12);
    O(c, 0, r * 0.1, r * 0.95, r * 0.92, '#0f3b47'); O(c, 0, r * 0.04, r * 0.86, r * 0.82, '#1f7f86'); O(c, -r * 0.3, -r * 0.25, r * 0.36, r * 0.3, '#59c9b8', -0.4); P(c, 'M0 ' + -r * 0.75 + 'V' + r, null, '#0f3b47', r * 0.12);
    [[-0.4, 0.35], [0.4, 0.3], [0.42, -0.2]].forEach(function (q) { D(c, r * q[0], r * q[1], r * 0.14, '#0f3b47'); });
    [-1, 1].forEach(function (s) { D(c, s * r * 0.25, -r * 0.82, r * 0.14, '#ffe27a'); });
  }
  function wisp(c, r) {
    S.glow(c, 0, 0, r * 2.4, '120,180,255', 0.75);
    P(c, 'M' + -r * 0.8 + ' ' + r * 0.2 + 'Q' + -r * 0.8 + ' ' + -r * 0.7 + ' ' + r * 0.1 + ' ' + -r * 1.6 + 'Q' + r * 0.1 + ' ' + -r * 0.9 + ' ' + r * 0.7 + ' ' + -r * 0.5 + 'Q' + r + ' ' + r * 0.2 + ' ' + r * 0.6 + ' ' + r * 0.7 + 'Q0 ' + r * 1.2 + ' ' + -r * 0.6 + ' ' + r * 0.7 + 'Z', '#7fb8ff');
    O(c, 0, r * 0.15, r * 0.55, r * 0.65, '#d5ecff'); D(c, -r * 0.2, r * 0.05, r * 0.12, INK); D(c, r * 0.22, r * 0.05, r * 0.12, INK); O(c, 0, r * 0.38, r * 0.12, r * 0.15, INK);
  }

  // ---------- things on the ground, night and dawn ----------
  var NIGHT = { a: '#1f4a55', b: '#28596a', blade: '#3f8a80', light: '#62b39a', stone: ['#5f7096', '#7f92b8'], leaf: '#2f7468' },
      DAWN = { a: '#7fb85c', b: '#92c869', blade: '#569a48', light: '#b8e57e', stone: ['#a9a3a8', '#cfc8c4'], leaf: '#5fa850' };
  var PROPS = [
    function (c, L) { S.tuft(c, -5, 8, 0.9, L.blade); S.tuft(c, 5, 10, 0.75, L.light); },
    function (c, L) { S.tuft(c, 0, 8, 1, L.blade); },
    function (c, L) { S.flower(c, 0, 12, 0.75, '#d9c2ff', '#ffe27a', L.blade); S.flower(c, 9, 13, 0.55, '#fff', '#ffe27a', L.blade); },
    function (c, L) { S.flower(c, 0, 12, 0.75, '#ffd98a', '#ff9a4a', L.blade); S.tuft(c, -8, 13, 0.6, L.light); },
    function (c, L) { O(c, 0, 9, 16, 4, 'rgba(5,10,30,.3)'); P(c, 'M-14 8Q-15 -6 -3 -9Q12 -10 14 8Q0 12 -14 8Z', L.stone[0]); P(c, 'M-10 0Q-8 -7 -1 -7Q6 -6 7 -2Q-2 -4 -10 0Z', L.stone[1]); O(c, 8, 5, 5, 2.4, L.leaf); },
    function (c, L) { O(c, 0, 12, 13, 3, 'rgba(5,10,30,.3)'); if (L === NIGHT) S.glow(c, -2, -3, 26, '120,255,230', 0.5); [[-3, 1], [8, 0.62]].forEach(function (m) { S.at(c, m[0], 11, m[1], function () { P(c, 'M-3 0Q-2 -6 -3 -10H3Q2 -6 3 0Z', '#fff0dc'); P(c, 'M-11 -9Q-9 -21 0 -21Q9 -21 11 -9Q0 -5 -11 -9Z', L === NIGHT ? '#4fd8c8' : '#ff6a5a'); D(c, -4, -14, 1.8, '#fff'); D(c, 3, -16, 1.5, '#fff'); D(c, 5, -11, 1.3, '#fff'); }); }); },
    function (c, L) { O(c, 0, 11, 15, 3, 'rgba(5,10,30,.3)'); for (var i = -3; i <= 3; i++) { P(c, 'M0 10Q' + i * 4 + ' ' + (-12 + Math.abs(i) * 2) + ' ' + i * 6.5 + ' ' + (-9 + Math.abs(i) * 4), null, i % 2 ? L.blade : L.light, 3); } },
    function (c, L) { O(c, 0, 9, 20, 4, 'rgba(5,10,30,.3)'); Q(c, -18, -4, 36, 12, 6, L === NIGHT ? '#4a3d5c' : '#96663f'); P(c, 'M-10 0H8M-4 4H12', null, L === NIGHT ? '#6a5a7d' : '#b98555', 1.6); O(c, 18, 2, 4, 6, L === NIGHT ? '#8a7794' : '#e0b480'); O(c, 18, 2, 2, 3, L === NIGHT ? '#6a5a7d' : '#b98555'); S.tuft(c, -12, 10, 0.6, L.light); }
  ];
  var C = 256;
  function ground(L, name) {   // a square that repeats: soft blobs and short grass
    return pic('ground' + name, C, C, function (c) {
      var r = S.rand(5), i;
      c.fillStyle = L.a; c.fillRect(-C / 2, -C / 2, C, C);
      function all(x, y, d) { for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) { c.save(); c.translate(x + a * C, y + b * C); d(); c.restore(); } }
      for (i = 0; i < 9; i++) (function (rx, ry) { all(r(-128, 128), r(-128, 128), function () { c.globalAlpha = 0.4; O(c, 0, 0, rx, ry, L.b); }); })(r(24, 56), r(16, 34));
      c.globalAlpha = 1;
      for (i = 0; i < 90; i++) (function (k, light) { all(r(-128, 128), r(-128, 128), function () { P(c, 'M-2 0q-1 -4 -3 -6M1 0q0 -4 1 -7M3 0q1 -3 4 -5', null, light ? L.blade : L.b, 1.3 * k); }); })(r(0.7, 1.2), i % 3 === 0);
    });
  }
  function hash(x, y) { var h = Math.imul(x, 374761393) + Math.imul(y, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  function moth(c, x, y, R, flap, big, flash) {
    var w = lit('wing' + big, 100, 90, function (d) { d.save(); d.translate(-36, 0); wing(d, 30, big); d.restore(); }, flash), b = lit('mb' + big, 60, 90, function (d) { mothBody(d, 30, big); }, flash), k = R / 30 / 2;
    [-1, 1].forEach(function (s) { c.save(); c.translate(x, y); c.scale(s * flap * k, k); c.drawImage(w, -28, -90); c.restore(); });
    S.put(c, b, x, y, R / 30);
  }
  window.Art = {
    // The meadow around (px, py), vw and vh are half the size of the view, dawn 0..1.
    field: function (c, px, py, vw, vh, dawn) {
      function carpet(p) { for (var x = Math.floor((px - vw) / C) * C; x < px + vw; x += C) for (var y = Math.floor((py - vh) / C) * C; y < py + vh; y += C) c.drawImage(p, x, y, C + 0.7, C + 0.7); }
      if (dawn < 1) carpet(ground(NIGHT, 'n'));
      if (dawn > 0) { c.globalAlpha = Math.min(1, dawn); carpet(ground(DAWN, 'd')); c.globalAlpha = 1; }
      var N = 62;
      for (var gy = Math.floor((py - vh) / N) - 1; gy <= Math.floor((py + vh) / N) + 1; gy++) for (var gx = Math.floor((px - vw) / N) - 1; gx <= Math.floor((px + vw) / N) + 1; gx++) {
        var r = hash(gx, gy); if (r > 0.86) continue;
        var i = r < 0.24 ? 0 : r < 0.42 ? 1 : r < 0.52 ? 2 : r < 0.6 ? 3 : r < 0.67 ? 4 : r < 0.73 ? 5 : r < 0.82 ? 6 : 7, k = 0.85 + hash(gx + 9, gy) * 0.4;
        var x = gx * N + hash(gy, gx) * N, y = gy * N + hash(gx + 31, gy + 7) * N;
        if (dawn < 1) S.put(c, pic('p' + i, 64, 60, function (d) { PROPS[i](d, NIGHT); }), x, y, k);
        if (dawn > 0) { c.globalAlpha = Math.min(1, dawn); S.put(c, pic('q' + i, 64, 60, function (d) { PROPS[i](d, DAWN); }), x, y, k); c.globalAlpha = 1; }
      }
    },
    hog: function (c, x, y, face, walk, t) {
      var step = walk ? Math.sin(t * 16) : 0, s = Math.round(step * 2);
      S.put(c, pic('halo', 90, 90, function (d) { S.glow(d, 0, 0, 44, '255,205,100', 0.95); }), x + face * 25, y - 9, 1 + Math.sin(t * 7) * 0.05);
      S.put(c, pic('hog' + s, 90, 60, function (d) { hedgehog(d, s / 2, true); }), x, y - Math.abs(step) * 1.6, 1, Math.sin(t * 16) * (walk ? 0.04 : 0), face < 0);
    },
    foe: function (c, f, t) {
      var flash = f.hit > 0;
      if (f.type === 'moth' || f.type === 'boss') { var big = f.type === 'boss'; O(c, f.x, f.y + f.r * 1.5, f.r * 0.8, f.r * 0.2, 'rgba(5,8,30,.25)'); moth(c, f.x, f.y, f.r * (big ? 1.05 : 1.2), 0.5 + 0.5 * Math.abs(Math.sin(t * (big ? 5 : 14) + f.id)), big, flash); return; }
      if (f.type === 'wisp') S.put(c, lit('wisp', 130, 130, function (d) { wisp(d, 24); }, flash), f.x, f.y + Math.sin(t * 5 + f.id) * 2, f.r / 24 * 1.15);
      else { O(c, f.x, f.y + f.r * 0.7, f.r * 1.1, f.r * 0.4, 'rgba(5,8,30,.35)'); S.put(c, lit('beetle', 90, 90, function (d) { beetle(d, 28); }, flash), f.x, f.y, f.r / 28 * 1.1, Math.sin(t * 12 + f.id) * 0.08); }
    },
    dew: function (c, x, y, big, t) { S.put(c, pic('dew', 40, 44, function (d) { S.glow(d, 0, 2, 19, '130,235,255', 0.6); P(d, 'M0 -13Q9 -1 9 5Q8 13 0 13Q-8 13 -9 5Q-9 -1 0 -13Z', '#4fc3f0'); P(d, 'M0 -10Q6 -1 6 4Q5 9 0 9Q-6 9 -6 4Q-6 -1 0 -10Z', '#a8efff'); O(d, -2.5, 3, 1.8, 3.4, '#fff', 0.3); }), x, y + Math.sin(t * 4 + x) * 1.5, big ? 0.85 : 0.55); },
    berry: function (c, x, y) { S.put(c, pic('berry', 40, 40, function (d) { S.glow(d, 0, 0, 19, '255,120,120', 0.6); Toons.draw(d, '🍓', 0, 0, 27); }), x, y, 0.85); },
    spark: function (c, x, y, a) { S.put(c, pic('spark', 60, 26, function (d) { S.glow(d, 14, 0, 13, '255,220,110', 0.95); P(d, 'M-28 0L12 -5Q20 0 12 5Z', 'rgba(255,205,90,.65)'); Toons.star(d, 13, 0, 7, '#fff8d8'); }), x, y, 0.95, a); },
    fly: function (c, x, y, t) { S.put(c, pic('fly', 50, 50, function (d) { S.glow(d, 0, 3, 23, '210,255,110', 0.95); O(d, -4, -4, 4, 6, 'rgba(240,255,255,.8)', -0.6); O(d, 4, -4, 4, 6, 'rgba(240,255,255,.8)', 0.6); O(d, 0, 0, 3.4, 5, '#3a3050'); O(d, 0, 5, 3.4, 4, '#f4ff9a'); }), x, y + Math.sin(t * 9 + x) * 1.5, 0.8); },
    // a hexagon-ish row of upgrade pictures
    icon: function (k) {
      var cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = cv.height = 112; c.scale(1.12, 1.12); c.translate(50, 50);
      if (k === '✨') { S.glow(c, 0, 0, 48, '255,220,110', 0.8); Toons.star(c, 0, 2, 27, '#ffcf3a', 4); Toons.star(c, 0, 2, 15, '#fff8d8', 4); Toons.star(c, 28, -25, 9, '#ffe27a', 4); Toons.star(c, -28, 24, 7, '#ffe27a', 4); }
      else if (k === '🔆') { S.glow(c, 0, 0, 50, '255,160,60', 1); S.at(c, -92, 34, 3.5, function () { c.beginPath(); c.rect(19, -20, 14, 20); c.clip(); hedgehog(c, 0, true); }); }
      else if (k === '🪲') { S.glow(c, 0, 14, 44, '210,255,110', 0.9); O(c, -17, -14, 14, 22, 'rgba(230,250,255,.9)', -0.7); O(c, 17, -14, 14, 22, 'rgba(230,250,255,.9)', 0.7); O(c, 0, -2, 12, 20, '#4a3f6a'); O(c, 0, 17, 13, 16, '#e8ff7a'); D(c, 0, -22, 10, '#4a3f6a'); D(c, -4, -23, 3, '#fff'); D(c, 4, -23, 3, '#fff'); }
      else if (k === '🔥' || k === '♨️') { P(c, 'M0 44Q-34 42 -30 10Q-28 -6 -14 -18Q-14 -4 -6 -4Q-10 -28 8 -44Q8 -26 22 -14Q34 0 30 16Q28 42 0 44Z', '#ff7a2e'); P(c, 'M0 42Q-20 40 -18 18Q-14 6 -8 2Q-4 12 2 8Q2 -8 10 -14Q12 0 18 10Q24 38 0 42Z', '#ffc93a'); O(c, 0, 32, 9, 10, '#fff3b8'); if (k === '♨️') { D(c, -20, 42, 9, '#4a3f5a'); D(c, 2, 44, 10, '#5a4d6a'); D(c, 22, 42, 9, '#4a3f5a'); D(c, 2, 42, 4, '#ff8a3a'); } }
      else if (k === '🐾') { [[-16, 14, -0.3], [18, -14, 0.3]].forEach(function (p) { S.at(c, p[0], p[1], 1, function () { O(c, 0, 8, 13, 11, '#ffc9a0'); [-13, -4.5, 4.5, 13].forEach(function (x) { O(c, x, -8 + Math.abs(x) * 0.5, 4.4, 6, '#ffc9a0'); }); }); }); }
      else if (k === '🦔') S.at(c, 0, 2, 2.1, function () { hedgehog(c, 0, false); });
      else if (k === '💧') { P(c, 'M0 -42Q30 -4 29 14Q26 42 0 42Q-26 42 -29 14Q-30 -4 0 -42Z', '#3fb0e8'); P(c, 'M0 -30Q20 -2 20 12Q18 30 0 30Q-18 30 -20 12Q-20 -2 0 -30Z', '#9fe9ff'); O(c, -8, 10, 5, 11, '#fff', 0.3); }
      else Toons.draw(c, k, 0, 0, 84);
      return cv;
    }
  };

  // ---------- the start screen: a clearing in the wood ----------
  function wood(c, w, h) {
    var r = S.rand(44), hz = h * 0.6, i, x, u = Math.min(1.3, Math.max(0.8, w / 480));
    c.fillStyle = S.lin(c, 0, hz + 40, ['#15164a', '#2f2f7d', '#5a55a8', '#a27fb8']); c.fillRect(0, 0, w, h);
    for (i = 0; i < w * h / 5200; i++) { c.globalAlpha = r(0.3, 1); D(c, r(0, w), r(0, hz * 0.8), r() < 0.12 ? 2 : 1.1, '#fff'); } c.globalAlpha = 1;
    var mx = w * 0.8, my = h * 0.13; S.glow(c, mx, my, 210 * u, '255,240,200', 0.75); D(c, mx, my, 40 * u, '#fff3cf'); [[-12, -8, 9], [12, 9, 7], [8, -17, 5], [-14, 15, 5]].forEach(function (q) { D(c, mx + q[0] * u, my + q[1] * u, q[2] * u, '#f0dcae'); });
    S.hills(c, w, h, hz - 34, 60, 230, '#4a4a94', 3);
    for (i = 0; i < w / 26 + 2; i++) S.pine(c, i * 28 + r(-8, 8), hz + r(4, 14), r(0.7, 1.25), '#3a4a8a', '#303e78');
    for (i = 0; i < w / 52 + 2; i++) S.pine(c, i * 58 + r(-10, 10), hz + 26 + r(0, 14), r(1.2, 1.9), '#27486e', '#1f3a60');
    c.fillStyle = S.lin(c, hz, h, ['#2f6f72', '#23565f', '#173c4c']); c.beginPath(); c.moveTo(0, hz + 30); c.quadraticCurveTo(w / 2, hz + 4, w, hz + 34); c.lineTo(w, h); c.lineTo(0, h); c.fill();
    S.glow(c, w * 0.5, h * 0.86, Math.max(210, w * 0.32), '255,200,100', 0.55);
    for (i = 0; i < w * (h - hz) / 2600; i++) { var y = r(hz + 40, h), k = 0.5 + (y - hz) / (h - hz) * 0.9; x = r(0, w); PROPS[[0, 1, 0, 6, 2, 1, 3, 0, 5, 4][i % 10]] && S.at(c, x, y, k, function () { PROPS[[0, 1, 0, 6, 2, 1, 3, 0, 5, 4][i % 10]](c, NIGHT); }); }
    // old trees frame the picture
    [[-14, 1], [w + 14, -1]].forEach(function (q) { S.at(c, q[0], h * 0.97, Math.max(1, h / 800), function () { c.scale(q[1], 1); P(c, 'M-40 0Q-6 -60 -14 -300L-20 -900H16Q18 -420 26 -250Q30 -60 70 0Z', '#1c2350'); P(c, 'M18 -430Q60 -470 92 -540M16 -560Q50 -600 60 -650', null, '#1c2350', 14); P(c, 'M8 -40Q14 -200 4 -400', null, '#2c3570', 5); O(c, 8, -230, 9, 15, '#0f1436'); D(c, 5, -233, 2.6, '#ffe27a'); D(c, 12, -233, 2.6, '#ffe27a'); [[92, -550, 36], [120, -530, 26], [64, -575, 30], [60, -662, 34], [30, -690, 40]].forEach(function (b) { D(c, b[0], b[1], b[2], '#1f3a60'); D(c, b[0] - 5, b[1] - 7, b[2] * 0.75, '#27486e'); }); }); });
  }
  S.mount({
    scene: function () { return document.getElementById('home').classList.contains('hidden') ? 'play' : 'home'; },
    still: function (c, w, h, s) { if (s === 'home') wood(c, w, h); },
    live: function (c, w, h, t, s) {
      if (s !== 'home') return;
      var k = Math.min(4.4, Math.max(2.6, h / 210)), x = w * 0.5 + Math.sin(t * 0.35) * Math.min(w * 0.16, 130), y = h * 0.885, face = Math.cos(t * 0.35) > 0 ? 1 : -1, i;
      for (i = 0; i < 16; i++) { var a = 0.5 + 0.5 * Math.sin(t * 1.7 + i * 2.1); if (a > 0.15) { c.globalAlpha = a; Art.fly(c, (i * 131 + Math.sin(t * 0.4 + i) * 40) % w, h * (0.5 + (i * 37 % 46) / 100) + Math.sin(t * 0.7 + i) * 20, t); } } c.globalAlpha = 1;
      c.save(); c.translate(x, y); c.scale(k, k); Art.hog(c, 0, 0, face, true, t * 0.55); c.restore();
      for (i = 0; i < 4; i++) { var o = t * 0.5 + i * 1.57; moth(c, x + Math.cos(o) * (w * 0.2 + 90), y - 70 + Math.sin(o * 1.3 + i) * 62, 15 + i * 2, 0.5 + 0.5 * Math.abs(Math.sin(t * 13 + i)), false); }
    }
  });
})();
