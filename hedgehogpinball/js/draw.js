/* Hedgehog Pinball: how everything looks. Animals are drawn in a box of 100 around 0, 0 and copied from then on. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, R = root.Rules, P = A.P, D = A.D, O = A.O, rnd = A.rnd, lin = A.lin, both = A.both;
  var INK = '#2a2233';

  // ---------- faces ----------
  // mood: 'zz' asleep, 'up' awake, 'hey' just hit
  function eyes(c, mood, dx, y, r, white) {
    both(function (s) {
      var x = s * dx;
      if (mood === 'zz') P(c, 'M' + (x - r) + ' ' + y + ' q' + r + ' ' + r * 0.95 + ' ' + r * 2 + ' 0', null, INK, 3.4);
      else if (mood === 'hey') P(c, 'M' + (x - r) + ' ' + (y + r * 0.4) + ' q' + r + ' ' + -r * 1.5 + ' ' + r * 2 + ' 0', null, INK, 3.8);
      else { if (white) D(c, x, y, r * 1.35, white); O(c, x, y, r * 0.82, r, INK); D(c, x - r * 0.25, y - r * 0.38, r * 0.34, '#fff'); }
    });
  }
  function mouth(c, mood, y, w) {
    if (mood === 'hey') { P(c, 'M' + -w + ' ' + y + ' Q0 ' + (y + w * 2.3) + ' ' + w + ' ' + y + 'Z', '#8c2f45'); O(c, 0, y + w * 0.75, w * 0.5, w * 0.3, '#ff8fa3'); }
    else if (mood === 'zz') O(c, 0, y + 3, 3, 3.6, '#7a3448');
    else P(c, 'M' + -w * 0.8 + ' ' + y + ' q' + w * 0.4 + ' ' + w * 0.6 + ' ' + w * 0.8 + ' 0 q' + w * 0.4 + ' ' + w * 0.6 + ' ' + w * 0.8 + ' 0', null, INK, 3);
  }
  function blush(c, dx, y) { both(function (s) { O(c, s * dx, y, 6.5, 4, 'rgba(255,100,120,.38)'); }); }
  function round(c, w, h, y, top, mid, low) { O(c, 0, y, w, h, lin(c, y - h, y + h, top, mid, low)); c.save(); c.beginPath(); c.ellipse(0, y, w, h, 0, 0, 7); c.clip(); O(c, -w * 0.3, y - h * 0.72, w * 0.5, h * 0.26, 'rgba(255,255,255,.2)', -0.25); c.restore(); }

  var ANIMALS = {
    frog: function (c, m) {
      both(function (s) { O(c, s * 34, 36, 15, 8, '#3f9a45', s * 0.3); D(c, s * 21, -29, 15.5, '#5cb850'); });
      round(c, 44, 34, 8, '#8fdc6a', '#5cb850', '#38913f'); O(c, 0, 24, 30, 15, '#d8f3a6');
      both(function (s) { D(c, s * 21, -29, 11, m === 'zz' ? '#7ccc62' : '#fff'); }); eyes(c, m, 21, -28, 8);
      if (m === 'hey') { P(c, 'M-24 4 Q0 38 24 4Z', '#8c2f45'); O(c, 0, 17, 11, 5, '#ff8fa3'); } else P(c, 'M-23 5 Q0 20 23 5', null, '#256b30', 3.6);
      blush(c, 32, 4); D(c, -5, -8, 1.8, '#256b30'); D(c, 5, -8, 1.8, '#256b30'); [[-30, 14, 4], [33, 18, 3], [-14, -17, 3]].forEach(function (d) { D(c, d[0], d[1], d[2], 'rgba(40,120,50,.45)'); });
    },
    rabbit: function (c, m) {
      both(function (s) { c.save(); c.rotate(s * (m === 'zz' ? 0.75 : 0.2)); O(c, s * 4, -46, 11, 27, '#e9dccb'); O(c, s * 4, -44, 5.6, 19, '#f7a9b4'); c.restore(); });
      round(c, 40, 36, 8, '#fffaf2', '#efe2d2', '#c9b49f'); both(function (s) { O(c, s * 11, 20, 13, 10, '#fffdf8'); });
      eyes(c, m, 17, 0, 7.5); P(c, 'M-5 10 h10 l-5 6Z', '#f0798c'); if (m === 'hey') mouth(c, m, 19, 9); else if (m === 'up') { A.R(c, -5, 20, 10, 10, 2, '#fff'); P(c, 'M0 20 v10 M-5 20 h10', null, '#c9b49f', 1.5); } else mouth(c, m, 19, 7);
      blush(c, 28, 13);
    },
    owl: function (c, m) {
      both(function (s) { P(c, 'M' + s * 12 + ' -34 L' + s * 34 + ' -47 L' + s * 34 + ' -18Z', '#7a573f'); O(c, s * 38, 14, 11, 24, '#6b4a35', s * 0.18); });
      round(c, 39, 42, 3, '#b58a63', '#91694a', '#66452f'); O(c, 0, 20, 26, 22, '#ecd3a8'); [[-12, 14], [0, 14], [12, 14], [-6, 24], [6, 24], [0, 34]].forEach(function (d) { P(c, 'M' + (d[0] - 5) + ' ' + d[1] + ' q5 7 10 0', null, '#b98c5c', 2.6); });
      both(function (s) { D(c, s * 15.5, -10, 17, '#f7e6c4'); A.ring(c, s * 15.5, -10, 16, '#d3ab77', 2.4); }); eyes(c, m, 15.5, -10, 9.5); P(c, 'M-6 -1 L6 -1 L0 11Z', '#ffb02e', '#d98a12', 1.6); if (m === 'hey') P(c, 'M-4 12 q4 7 8 0Z', '#8c2f45');
    },
    beaver: function (c, m) {
      O(c, 34, 30, 22, 12, '#5f4030', 0.5); P(c, 'M22 24 l24 14 M30 18 l18 16 M20 34 l18 10', null, '#8a6248', 2);
      both(function (s) { D(c, s * 28, -26, 10, '#7b4f33'); D(c, s * 28, -25, 5.5, '#c98d6d'); });
      round(c, 41, 38, 4, '#b5794f', '#96603c', '#6b4128'); both(function (s) { O(c, s * 12, 15, 15, 12, '#dfb086'); }); eyes(c, m, 17, -6, 7); O(c, 0, 5, 10, 7, '#33222a'); O(c, -3, 2.5, 3, 1.8, 'rgba(255,255,255,.55)');
      if (m === 'zz') mouth(c, m, 20, 8); else { P(c, 'M-12 21 Q0 ' + (m === 'hey' ? 42 : 27) + ' 12 21Z', '#7d2d3b'); A.R(c, -8, 20, 7.6, 14, 2, '#fff8e2'); A.R(c, 0.4, 20, 7.6, 14, 2, '#fff8e2'); } blush(c, 30, 8);
    },
    mole: function (c, m) {
      P(c, 'M-48 44 Q-44 22 -24 20 L24 20 Q44 22 48 44Z', '#6e4a31'); round(c, 38, 38, 2, '#7d7691', '#5d5673', '#403a55'); both(function (s) { P(c, 'M' + s * 22 + ' 30 q' + s * 5 + ' -10 ' + s * 14 + ' -7 q' + s * 9 + ' 5 ' + s * 6 + ' 15Z', '#f2a7a7'); P(c, 'M' + s * 27 + ' 36 l' + s * 1 + ' 8 M' + s * 34 + ' 36 l' + s * 2 + ' 7 M' + s * 40 + ' 34 l' + s * 4 + ' 6', null, '#fff', 3); });
      O(c, 0, 14, 20, 15, '#cfc4d6'); if (m === 'zz') eyes(c, m, 14, -6, 6); else { both(function (s) { D(c, s * 14, -8, 12, '#33405a'); D(c, s * 14, -8, 9, '#a7e4f5'); }); eyes(c, m, 14, -7, 5); P(c, 'M-4 -9 h8 M-26 -9 l-9 -4 M26 -9 l9 -4', null, '#33405a', 4); }
      O(c, 0, 7, 9, 7, '#ff8496'); O(c, -2.5, 4.5, 3, 1.8, '#ffd0d6'); mouth(c, m, 19, 7);
      P(c, 'M-54 48 Q-40 30 -26 38 Q-10 30 0 39 Q14 30 28 38 Q42 32 54 48Z', '#8a5f3f'); [[-30, 43], [8, 44], [34, 43]].forEach(function (d) { D(c, d[0], d[1], 2.6, '#5f3e28'); });
    },
    fox: function (c, m) {
      both(function (s) { P(c, 'M' + s * 10 + ' -26 L' + s * 34 + ' -52 Q' + s * 42 + ' -28 ' + s * 36 + ' -10Z', '#e8762c'); P(c, 'M' + s * 21 + ' -28 L' + s * 32 + ' -43 Q' + s * 36 + ' -28 ' + s * 33 + ' -18Z', '#5a3140'); });
      P(c, 'M-42 -6 Q-40 -34 0 -34 Q40 -34 42 -6 Q40 22 0 42 Q-40 22 -42 -6Z', lin(c, -34, 42, '#ffa050', '#ee7a2d', '#c4541d')); P(c, 'M-42 -2 Q-26 -2 -14 6 Q-6 14 0 14 Q6 14 14 6 Q26 -2 42 -2 Q38 24 0 42 Q-38 24 -42 -2Z', '#fff3e4');
      eyes(c, m, 18, -4, 7); O(c, 0, 24, 8, 6, INK); O(c, -2.5, 22, 2.6, 1.5, '#fff'); if (m === 'hey') P(c, 'M-8 31 Q0 44 8 31Z', '#8c2f45'); blush(c, 29, 9);
    },
    squirrel: function (c, m) {
      P(c, 'M22 40 Q58 34 50 -4 Q46 -40 20 -44 Q2 -42 8 -26 Q26 -30 26 -8 Q26 12 12 24Z', lin(c, -44, 40, '#f59a52', '#d9682c', '#a8441c')); P(c, 'M32 30 Q46 20 42 -4 Q38 -28 22 -35', null, '#ffc48a', 5);
      both(function (s) { P(c, 'M' + (s * 10 - 8) + ' -20 L' + (s * 25 - 8) + ' -45 L' + (s * 30 - 8) + ' -16Z', '#c9582a'); }); c.save(); c.translate(-8, 0);
      round(c, 35, 34, 8, '#f39a58', '#dc6f33', '#ae481e'); O(c, 0, 22, 22, 17, '#ffe6c4'); eyes(c, m, 14, 0, 7.5); O(c, 0, 10, 5, 4, INK); if (m === 'zz') mouth(c, m, 16, 7); else { if (m === 'hey') mouth(c, m, 16, 8); O(c, 0, 33, 10, 11, '#a8703a'); P(c, 'M-12 28 Q0 14 12 28 Q0 33 -12 28Z', '#6b4326'); P(c, 'M0 21 v-5', null, '#6b4326', 3); both(function (s) { O(c, s * 11, 33, 6, 5, '#dc6f33'); }); } blush(c, 24, 10); c.restore();
    },
    bear: function (c, m) {
      both(function (s) { D(c, s * 31, -30, 15, '#6d4530'); D(c, s * 31, -29, 8, '#b98362'); }); round(c, 46, 42, 4, '#a87050', '#855238', '#5d3724'); O(c, 0, 18, 23, 18, '#e2b98f'); eyes(c, m, 18, -6, 7); O(c, 0, 9, 11, 8, '#2e2028'); O(c, -3.5, 6, 3.6, 2, 'rgba(255,255,255,.55)'); mouth(c, m, 22, 9); blush(c, 34, 9);
      if (m === 'zz') { P(c, 'M-34 -26 Q-10 -48 28 -34 L46 -52 Q44 -28 30 -21 Q0 -30 -34 -17Z', '#4b7fd1'); P(c, 'M-36 -19 Q0 -34 32 -21', null, '#fff', 8); D(c, 47, -52, 7, '#fff'); }
    },
    firefly: function (c, m) {
      if (m !== 'zz') { c.fillStyle = A.lin(c, 0, 50, '#fff7b0', '#ffe14a'); D(c, 0, 14, 47, 'rgba(255,235,110,.25)'); }
      both(function (s) { O(c, s * 31, -2, 25, 13, 'rgba(210,240,255,.78)', s * -0.5); O(c, s * 28, 14, 18, 9, 'rgba(180,220,250,.7)', s * 0.3); });
      O(c, 0, 24, 22, 21, m === 'zz' ? '#a89b5a' : lin(c, 4, 45, '#ffe14a', '#fffbd0')); P(c, 'M-20 19 Q0 27 20 19 M-18 32 Q0 40 18 32', null, m === 'zz' ? '#867a42' : '#f0b92a', 3.4);
      P(c, 'M-8 -32 Q-14 -46 -24 -45 M8 -32 Q14 -46 24 -45', null, INK, 3); D(c, -24, -45, 4, '#ffcf4a'); D(c, 24, -45, 4, '#ffcf4a'); round(c, 27, 24, -10, '#7a64a8', '#58447f', '#3b2c5c'); eyes(c, m, 11, -11, 7.5, '#fff'); if (m === 'zz') mouth(c, m, 0, 5); else P(c, 'M-8 0 Q0 ' + (m === 'hey' ? 14 : 8) + ' 8 0' + (m === 'hey' ? 'Z' : ''), m === 'hey' ? '#ff8fa3' : null, '#fff', 2.6);
    }
  };
  function animal(kind, mood, size) {
    return A.sticker(kind + mood, size, function (c) { c.scale(0.84, 0.84); ANIMALS[kind](c, mood); }, mood === 'zz' ? '#33506b' : '#fff8dc', mood === 'zz' ? 'rgba(28,48,98,.38)' : '');
  }

  // ---------- the rolled-up hedgehog ----------
  function hog(size, little, mood) {
    return A.unit('hog' + (little ? 1 : 0) + (mood || ''), 120, 120, size, function (c) {
      var i, a, q, d = '', dark = little ? '#a8683f' : '#5d4037', light = little ? '#e0a06a' : '#9c7356';
      for (i = 0; i < 44; i++) { a = i * 0.1428; q = i % 2 ? 40 : 54; d += (i ? 'L' : 'M') + Math.cos(a) * q + ' ' + Math.sin(a) * q; } P(c, d + 'Z', dark, '#ffeccb', 7); P(c, d + 'Z', dark);
      for (i = 0; i < 26; i++) { a = i * 0.2417 + 0.1; P(c, 'M' + Math.cos(a) * 26 + ' ' + Math.sin(a) * 26 + ' L' + Math.cos(a) * 45 + ' ' + Math.sin(a) * 45, null, i % 2 ? light : '#7a5643', 4.5); }
      O(c, 3, 6, 30, 28, lin(c, -22, 34, '#ffe9cb', '#f3cc9c')); both(function (s) { D(c, 3 + s * 24, -14, 8, '#c98d66'); });
      if (mood === 'eek') both(function (s) { D(c, 3 + s * 11, 1, 8, '#fff'); D(c, 3 + s * 11, 1, 3.4, INK); }); else both(function (s) { O(c, 3 + s * 11, 1, 5, 6.2, INK); D(c, 1.6 + s * 11, -1.5, 2, '#fff'); });
      O(c, 3, 13, 6.5, 5, INK); O(c, 1, 11.4, 2, 1.3, '#fff'); if (mood === 'eek') O(c, 3, 25, 5, 5.5, '#8c2f45'); else P(c, 'M-4 21 q7 7 14 0', null, INK, 3); both(function (s) { O(c, 3 + s * 20, 13, 5, 3.4, 'rgba(255,100,120,.45)'); });
      both(function (s) { O(c, 3 + s * 12, 33, 7, 4.5, '#d99a6c'); });
    });
  }

  // ---------- small things ----------
  function shroom(size) {
    return A.unit('shroom', 120, 120, size, function (c) {
      O(c, 0, 44, 34, 9, 'rgba(0,10,20,.4)'); P(c, 'M-15 0 Q-20 40 -14 44 L14 44 Q20 40 15 0Z', lin(c, 0, 44, '#fff4dc', '#d9bf98')); P(c, 'M-48 8 Q-46 -44 0 -46 Q46 -44 48 8 Q0 24 -48 8Z', lin(c, -46, 14, '#ff7d6b', '#e23d4b', '#a81f3c')); [[-24, -12, 9], [6, -28, 10], [27, -6, 8], [0, 2, 6]].forEach(function (d) { O(c, d[0], d[1], d[2], d[2] * 0.8, '#fff'); });
      both(function (s) { O(c, s * 7, 24, 2.6, 3.4, INK); }); P(c, 'M-4 31 q4 4 8 0', null, INK, 2.4); O(c, -22, -30, 13, 5, 'rgba(255,255,255,.35)', -0.6);
    });
  }
  function acorn(size) { return A.unit('acorn', 70, 70, size, function (c) { D(c, 0, 0, 33, 'rgba(255,220,120,.22)'); O(c, 0, 7, 14, 17, lin(c, -8, 24, '#e8a85a', '#a8682e')); P(c, 'M-18 -2 Q-16 -20 0 -20 Q16 -20 18 -2 Q0 5 -18 -2Z', '#6b4326'); P(c, 'M0 -20 q1 -6 5 -8', null, '#6b4326', 4); O(c, -5, 8, 3, 7, 'rgba(255,255,255,.45)'); }); }
  function hole(size, open) { return A.unit('hole' + open, 130, 90, size, function (c) { P(c, 'M-56 20 Q-50 -12 -24 -14 Q0 -26 26 -14 Q52 -10 56 20 Q0 40 -56 20Z', '#7a5337'); O(c, 0, 8, 38, 17, '#5b3b26'); if (open) O(c, 0, 9, 32, 13, '#150d14'); [[-44, 14, 4], [40, 18, 5], [-20, -10, 3], [24, -8, 4]].forEach(function (d) { D(c, d[0], d[1], d[2], '#96694a'); }); }); }
  function dam(size) {
    return A.unit('dam', 150, 100, size, function (c) { [[-6, 20, 60, 9, 0.06], [4, 4, 52, 8.5, -0.1], [0, -12, 42, 8, 0.12], [2, -26, 28, 7, -0.14]].forEach(function (l, i) { c.save(); c.translate(l[0], l[1]); c.rotate(l[4]); A.R(c, -l[2], -l[3], l[2] * 2, l[3] * 2, l[3], i % 2 ? '#8a5c3c' : '#a06f49'); P(c, 'M' + (-l[2] + 14) + ' -3 h' + l[2] * 1.1, null, 'rgba(255,220,170,.3)', 2.4); both(function (s) { O(c, s * (l[2] - 4), 0, 5, l[3], '#e9c492'); A.ring(c, s * (l[2] - 4), 0, 2.6, '#b98a58', 1.6); }); c.restore(); }); P(c, 'M8 -30 q6 -14 16 -12 q-2 12 -16 12Z', '#69b85a'); });
  }
  function flipper(len, thick, u) {      // lies along +x from its pivot
    var w = (len + thick * 2) * u + 8, h = thick * 2.3 * u + 10;
    return K.pic('flip' + len.toFixed(2) + '@' + Math.round(u), w, h, function (c) {
      var t = thick * u, y = h / 2, l = len * u, x = t + 4, i;
      P(c, 'M' + x + ' ' + (y - t * 1.05) + ' L' + (x + l) + ' ' + (y - t * 0.85) + ' A' + t * 0.85 + ' ' + t * 0.85 + ' 0 0 1 ' + (x + l) + ' ' + (y + t * 0.85) + ' L' + x + ' ' + (y + t * 1.05) + ' A' + t * 1.05 + ' ' + t * 1.05 + ' 0 0 1 ' + x + ' ' + (y - t * 1.05) + 'Z', A.lin(c, y - t, y + t, '#ffd98a', '#f0a63c', '#b86a1c'), '#5a3216', 2.5);
      P(c, 'M' + (x + l * 0.2) + ' ' + (y - t * 0.45) + ' L' + (x + l * 0.92) + ' ' + (y - t * 0.38), null, 'rgba(255,255,255,.65)', t * 0.26); for (i = 0; i < 3; i++) P(c, 'M' + (x + l * (0.32 + i * 0.22)) + ' ' + (y + t * 0.1) + ' q3 ' + t * 0.3 + ' 0 ' + t * 0.6, null, 'rgba(110,60,20,.45)', 2);
      D(c, x, y, t * 0.62, '#7fd06a'); D(c, x, y, t * 0.3, '#e6ffd0');
    });
  }
  function star(size) { return A.unit('star', 60, 60, size, function (c) { var d = ''; for (var i = 0; i < 10; i++) { var a = i * 0.6283 - 1.5708, q = i % 2 ? 11 : 26; d += (i ? 'L' : 'M') + Math.cos(a) * q + ' ' + Math.sin(a) * q; } P(c, d + 'Z', '#ffe27a', '#ff9d2e', 4); }); }

  // ---------- the forest ----------
  var NIGHTS = [
    { sky: ['#0b1636', '#1c3a63', '#2f6a78'], moss: ['#2c6e63', '#1f5450', '#143a40'], leaf: ['#17483f', '#1f5d4c', '#2a755a'], glow: '#ffe9a8', bark: ['#7d5a43', '#523727'] },
    { sky: ['#1c0f3a', '#44296b', '#7a4a86'], moss: ['#54447f', '#3f3468', '#2a2450'], leaf: ['#2e2458', '#3e3070', '#554391'], glow: '#ffc7ef', bark: ['#70506e', '#46304c'] },
    { sky: ['#2b1020', '#6a2a35', '#b45f3c'], moss: ['#7c5236', '#623d30', '#432a2b'], leaf: ['#5b2a2a', '#7f3a2b', '#a85529'], glow: '#ffd27a', bark: ['#7a4d3a', '#4d2c26'] },
    { sky: ['#071e30', '#135068', '#36938f'], moss: ['#34788c', '#255d74', '#184259'], leaf: ['#123e52', '#1a546a', '#266f80'], glow: '#c9fff4', bark: ['#5f6670', '#3b414e'] }
  ];
  function leaves(c, x, y, r, L, seed, n) { for (var i = 0; i < n; i++) { var a = rnd(seed + i) * 6.3, q = Math.sqrt(rnd(seed + i + 50)) * r, s = r * (0.26 + rnd(seed + i + 90) * 0.24); O(c, x + Math.cos(a) * q, y + Math.sin(a) * q, s, s * 0.55, L.leaf[i % 3], rnd(seed + i + 7) * 3); } }
  function tree(c, x, y, k, L, seed) { P(c, 'M' + (x - 13 * k) + ' ' + y + ' Q' + (x - 5 * k) + ' ' + (y - 70 * k) + ' ' + (x - 9 * k) + ' ' + (y - 150 * k) + ' L' + (x + 9 * k) + ' ' + (y - 150 * k) + ' Q' + (x + 5 * k) + ' ' + (y - 70 * k) + ' ' + (x + 13 * k) + ' ' + y + 'Z', L.bark[1]); for (var i = 0; i < 4; i++) D(c, x + (rnd(seed + i) - 0.5) * 70 * k, y - (150 + i * 24) * k, (56 - i * 7) * k, L.leaf[i % 3]); leaves(c, x, y - 180 * k, 66 * k, L, seed, 26); }
  // ox, oy: where the table's corner is; u: pixels per unit
  function forest(c, w, h, night, ox, oy, u) {
    var L = NIGHTS[(night - 1) % NIGHTS.length], i, x, y, g, X = function (q) { return ox + q * u; }, Y = function (q) { return oy + q * u; };
    c.fillStyle = lin(c, 0, h, L.sky[0], L.sky[1], L.sky[2]); c.fillRect(0, 0, w, h);
    for (i = 0; i < 90; i++) { c.globalAlpha = 0.3 + rnd(i) * 0.6; D(c, rnd(i + 20) * w, rnd(i + 320) * h * 0.6, 0.6 + rnd(i + 5) * 1.3, '#fff'); } c.globalAlpha = 1;
    if (w > u * 13) { D(c, w * 0.86, h * 0.17, 74, 'rgba(255,250,215,.1)'); D(c, w * 0.86, h * 0.17, 46, '#fdf6d6'); D(c, w * 0.86 - 14, h * 0.17 - 8, 9, '#ebdfb4'); D(c, w * 0.86 + 15, h * 0.17 + 14, 6, '#ebdfb4'); }
    for (i = 0; i < w / 70 + 2; i++) { c.globalAlpha = 0.55; tree(c, i * 74 - 20 + rnd(i) * 40, h * 0.86, 1.1 + rnd(i + 3) * 0.7, L, i * 9); } c.globalAlpha = 1;
    P(c, 'M0 ' + h * 0.84 + ' Q' + w * 0.25 + ' ' + h * 0.8 + ' ' + w * 0.5 + ' ' + h * 0.85 + ' T' + w + ' ' + h * 0.83 + ' V' + h + ' H0Z', L.moss[2]);
    if (w > u * 13) for (i = 0; i < w / 60; i++) { x = i * 62 + rnd(i) * 30; leaves(c, x, h * (0.88 + rnd(i + 4) * 0.12), 30, L, i * 13, 9); }

    // the clearing
    var shape = new Path2D(), n = R.WALLS.length; shape.moveTo(X(R.LEFT), Y(R.SLOPE)); shape.lineTo(X(R.LEFT), Y(5.2)); shape.arc(X(5), Y(5.2), (R.RIGHT - R.LEFT) / 2 * u, Math.PI, 0); shape.lineTo(X(R.RIGHT), Y(R.SLOPE)); shape.lineTo(X(R.PIVOT[1]), Y(R.PY - 0.3)); shape.lineTo(X(R.PIVOT[1] + 0.1), Y(R.H + 3)); shape.lineTo(X(R.PIVOT[0] - 0.1), Y(R.H + 3)); shape.lineTo(X(R.PIVOT[0]), Y(R.PY - 0.3)); shape.closePath();
    c.save(); c.lineJoin = 'round'; c.strokeStyle = 'rgba(4,10,24,.5)'; c.lineWidth = u * 1.5; c.stroke(shape); c.strokeStyle = L.bark[1]; c.lineWidth = u * 1.02; c.stroke(shape); c.strokeStyle = L.bark[0]; c.lineWidth = u * 0.72; c.stroke(shape); c.setLineDash([u * 0.9, u * 0.35, u * 0.4, u * 0.5]); c.strokeStyle = 'rgba(255,225,180,.16)'; c.lineWidth = u * 0.5; c.stroke(shape); c.setLineDash([]);
    c.fillStyle = L.moss[2]; c.fill(shape); c.clip(shape);
    g = c.createRadialGradient(X(5), Y(6.5), u, X(5), Y(8), u * 10.5); g.addColorStop(0, L.moss[0]); g.addColorStop(0.55, L.moss[1]); g.addColorStop(1, L.moss[2]); c.fillStyle = g; c.fillRect(0, 0, w, h);
    // moonlight, a path of stepping stones, grass and flowers
    c.globalAlpha = 0.07; P(c, 'M' + X(6) + ' ' + Y(0) + ' L' + X(9.4) + ' ' + Y(0) + ' L' + X(5.6) + ' ' + Y(17) + ' L' + X(-0.5) + ' ' + Y(15) + 'Z', L.glow); c.globalAlpha = 1;
    [[5, 13.2, 0.7], [4.3, 12, 0.52], [5.5, 11.4, 0.45], [4.6, 8.3, 0.4], [5.5, 6.1, 0.4], [4.5, 5.6, 0.32], [2.7, 6.2, 0.33], [7.4, 6.1, 0.33], [8.2, 11.2, 0.4], [1.6, 11.1, 0.4]].forEach(function (s, k) { O(c, X(s[0]), Y(s[1]) + 3, s[2] * u, s[2] * u * 0.7, 'rgba(0,10,20,.22)', k); O(c, X(s[0]), Y(s[1]), s[2] * u, s[2] * u * 0.7, 'rgba(190,220,225,.17)', k); });
    for (i = 0; i < 120; i++) { x = X(0.5 + rnd(i + 11) * 9); y = Y(1.4 + rnd(i + 211) * 13); g = u * (0.1 + rnd(i + 3) * 0.14); P(c, 'M' + (x - g) + ' ' + (y - g) + ' L' + x + ' ' + y + ' L' + (x + g * 0.2) + ' ' + (y - g * 1.6) + ' M' + x + ' ' + y + ' L' + (x + g) + ' ' + (y - g), null, i % 3 ? 'rgba(10,40,45,.4)' : 'rgba(180,240,190,.18)', 2); }
    for (i = 0; i < 26; i++) { x = X(0.7 + rnd(i + 511) * 8.6); y = Y(2 + rnd(i + 611) * 11.5); for (var k = 0; k < 5; k++) D(c, x + Math.cos(k * 1.257) * u * 0.075, y + Math.sin(k * 1.257) * u * 0.075, u * 0.062, ['#ffd6ef', '#e6f2ff', '#ffe9a8'][i % 3]); D(c, x, y, u * 0.05, '#ffb52e'); }
    R.SLOTS.forEach(function (s) { O(c, X(s[0]), Y(s[1] + 0.55), u * 0.95, u * 0.42, 'rgba(0,14,24,.28)'); for (var q = 0; q < 9; q++) O(c, X(s[0]) + Math.cos(q * 0.7) * u * 0.78, Y(s[1] + 0.45) + Math.sin(q * 0.7) * u * 0.3, u * 0.24, u * 0.12, L.leaf[q % 3], q); });
    g = c.createLinearGradient(0, Y(14.6), 0, Y(R.H + 0.4)); g.addColorStop(0, 'rgba(4,8,20,0)'); g.addColorStop(1, 'rgba(4,8,20,.85)'); c.fillStyle = g; c.fillRect(X(2), Y(14.6), u * 6, h);
    c.restore();
    // hedges below the slopes, and leaves over the rim
    both(function (s) {
      var a = s < 0 ? R.LEFT : R.RIGHT, b = R.PIVOT[s < 0 ? 0 : 1], q, t;
      P(c, 'M' + X(a + s * 0.45) + ' ' + Y(R.SLOPE) + ' L' + X(a) + ' ' + Y(R.SLOPE + 0.12) + ' L' + X(b + s * 0.05) + ' ' + Y(R.PY - 0.2) + ' L' + X(b + s * 0.12) + ' ' + (h + 9) + ' L' + X(a + s * 0.6) + ' ' + (h + 9) + 'Z', lin(c, Y(R.SLOPE), h, L.leaf[2], L.leaf[0]));
      c.save(); c.clip(new Path2D('M' + X(a + s * 9) + ' ' + Y(R.SLOPE) + ' L' + X(a) + ' ' + Y(R.SLOPE + 0.1) + ' L' + X(b) + ' ' + Y(R.PY - 0.28) + ' L' + X(b) + ' ' + (h + 9) + ' L' + X(a + s * 9) + ' ' + (h + 9) + 'Z')); for (q = 0; q < 9; q++) { t = q / 8; leaves(c, X(a + (b - a) * t + s * 0.45), Y(R.SLOPE + (R.PY - R.SLOPE) * t + 0.55), u * 0.75, L, q * 17 + (s > 0 ? 400 : 0), 15); leaves(c, X(a + (b - a) * t * 0.8 + s * 0.4), Y(R.SLOPE + 2.6 + t * 2), u * 0.9, L, q * 23, 14); } c.restore();
      P(c, 'M' + X(a) + ' ' + Y(R.SLOPE + 0.05) + ' L' + X(b) + ' ' + Y(R.PY - 0.25), null, L.bark[1], u * 0.3); P(c, 'M' + X(a) + ' ' + Y(R.SLOPE) + ' L' + X(b) + ' ' + Y(R.PY - 0.3), null, L.bark[0], u * 0.16);
      for (q = 0; q < 8; q++) leaves(c, X(a + s * 0.5), Y(4.6 + q * 1.05), u * 0.42, L, q * 31 + (s > 0 ? 70 : 0), 7);
    });
    for (i = 0; i < 17; i++) { var a = Math.PI * (1 + i / 16), r = (R.RIGHT - R.LEFT) / 2 + 0.55; leaves(c, X(5 + Math.cos(a) * r), Y(5.2 + Math.sin(a) * r), u * 0.5, L, i * 37, 9); }
    return L;
  }
  function puff(size) { return A.glow(size, 'rgba(255,240,160,.85)'); }

  root.Draw = { animal: animal, hog: hog, shroom: shroom, acorn: acorn, hole: hole, dam: dam, flipper: flipper, star: star, forest: forest, NIGHTS: NIGHTS, puff: puff };
})(window);
