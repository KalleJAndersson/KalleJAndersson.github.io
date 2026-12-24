/* Air Moose: how everything looks. Places are in pixels; game.js turns the hill's metres into them. */
(function (root) {
  'use strict';
  var K = root.PlayKit, D = K.disc, O = K.oval;
  function P(c, d, fill, line, w) { var p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (line) { c.strokeStyle = line; c.lineWidth = w || 2; c.lineCap = c.lineJoin = 'round'; c.stroke(p); } }
  function B(c, x, y, w, h, r, color) { K.box(c, x, y, w, h, r); c.fillStyle = color; c.fill(); }
  function rnd(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function lin(c, y0, y1, list) { var g = c.createLinearGradient(0, y0, 0, y1); list.forEach(function (k, i) { g.addColorStop(i / (list.length - 1), k); }); return g; }
  function put(c, p, x, y, k, rot, flip) { k = k || 1; var w = p.width / 2 * k, h = p.height / 2 * k; c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (flip) c.scale(-1, 1); c.drawImage(p, -w / 2, -h / 2, w, h); c.restore(); }

  var LANDS = [
    { sky: ['#4fb3ee', '#a8def8', '#eafaff'], peak: ['#a9cdea', '#8bb7dd', '#fff'], wood: ['#5f9db5', '#4c889f'], pine: ['#2f7f6a', '#3f9a7c', '#fff'], snow: ['#ffffff', '#dcebfa', '#b9d6f0', '#94bbe0'], sun: '#fff6c4' },
    { sky: ['#ff9f8a', '#ffc9a3', '#fff0cf'], peak: ['#e9a9b4', '#d38ea6', '#fff1e6'], wood: ['#a9708f', '#925d80'], pine: ['#5f5a7f', '#756f98', '#ffeef0'], snow: ['#fffaf4', '#ffe3d8', '#f4c4c4', '#dba3b2'], sun: '#fff3b8' },
    { sky: ['#5fc6c4', '#b2ebe0', '#f2fff6'], peak: ['#9fd6cf', '#7fc0bb', '#fff'], wood: ['#4c9a92', '#3d857f'], pine: ['#25706a', '#358a7e', '#f4fffb'], snow: ['#fcffff', '#d8f2ee', '#aedcd8', '#83bfbe'], sun: '#ffffff' },
    { sky: ['#6f86ad', '#a7b9d3', '#dde6ef'], peak: ['#93a6c4', '#7c91b3', '#eef3f9'], wood: ['#5d7296', '#4d6186'], pine: ['#34496f', '#445c86', '#f2f6fb'], snow: ['#f6f9fd', '#d5dfec', '#afbfd6', '#8a9dbb'], sun: '#eef3f9', falling: true },
    { sky: ['#0e1440', '#24306f', '#4b5aa3'], peak: ['#364584', '#2a3870', '#a9b8e8'], wood: ['#202c60', '#192350'], pine: ['#182a55', '#223a6c', '#b7c8f2'], snow: ['#dfe8ff', '#b3c4f0', '#8499d4', '#5f74b3'], sun: '#fdf4d0', night: true }
  ];
  function sky(c, w, h, land) {
    var L = LANDS[land], i, r = Math.min(w, h) * 0.075, x = w * 0.78, y = h * 0.17;
    c.fillStyle = lin(c, 0, h * 0.8, L.sky); c.fillRect(0, 0, w, h);
    if (L.night) {
      for (i = 0; i < 130; i++) { c.globalAlpha = 0.3 + rnd(i) * 0.7; D(c, rnd(i + 7) * w, rnd(i + 107) * h * 0.7, 0.7 + rnd(i + 9) * 1.3, '#fff'); } c.globalAlpha = 1;
      [['120,255,190', 0.16, 0], ['110,220,255', 0.24, 2], ['200,150,255', 0.1, 4]].forEach(function (a) { for (var q = 0; q < w; q += 5) { var t = h * a[1] + Math.sin(q / 90 + a[2]) * h * 0.045 + Math.sin(q / 37 + a[2] * 2) * h * 0.012, l = h * (0.15 + 0.05 * Math.sin(q / 23 + a[2])), g = c.createLinearGradient(0, t, 0, t + l); g.addColorStop(0, 'rgba(' + a[0] + ',0)'); g.addColorStop(0.75, 'rgba(' + a[0] + ',.3)'); g.addColorStop(1, 'rgba(' + a[0] + ',0)'); c.fillStyle = g; c.fillRect(q, t, 5.5, l); } });
    }
    if (!L.falling) { D(c, x, y, r * 2.2, L.night ? 'rgba(255,250,220,.06)' : 'rgba(255,255,230,.2)'); D(c, x, y, r * 1.5, L.night ? 'rgba(255,250,220,.1)' : 'rgba(255,255,230,.3)'); D(c, x, y, r, L.sun); if (L.night) { D(c, x - r * 0.3, y - r * 0.2, r * 0.2, '#ebdfb4'); D(c, x + r * 0.35, y + r * 0.3, r * 0.14, '#ebdfb4'); } }
  }
  var LONG = 1200;
  // A strip of far mountains (0) or woods (1) that repeats every LONG pixels.
  function strip(land, layer) {
    var L = LANDS[land];
    return K.pic('strip' + land + layer, LONG, 420, function (c) {
      var i, x, y, w;
      if (!layer) [[0, 120], [170, 60], [330, 140], [520, 20], [700, 110], [860, 50], [1030, 130]].forEach(function (m, k) {
        for (var o = -LONG; o <= LONG; o += LONG) { x = m[0] + o; y = m[1]; w = 210 + rnd(k) * 60; P(c, 'M' + (x - w) + ' 420 L' + (x - 30) + ' ' + (y + 40) + ' L' + x + ' ' + y + ' L' + (x + 40) + ' ' + (y + 60) + ' L' + (x + w) + ' 420Z', L.peak[0]); P(c, 'M' + x + ' ' + y + ' L' + (x + 40) + ' ' + (y + 60) + ' L' + (x + w) + ' 420 L' + (x + 30) + ' 420 L' + (x - 14) + ' ' + (y + 120) + ' L' + (x + 12) + ' ' + (y + 70) + 'Z', L.peak[1]); P(c, 'M' + (x - 48) + ' ' + (y + 66) + ' L' + (x - 30) + ' ' + (y + 40) + ' L' + x + ' ' + y + ' L' + (x + 40) + ' ' + (y + 60) + ' L' + (x + 54) + ' ' + (y + 84) + ' L' + (x + 30) + ' ' + (y + 72) + ' L' + (x + 12) + ' ' + (y + 96) + ' L' + (x - 10) + ' ' + (y + 64) + ' L' + (x - 28) + ' ' + (y + 88) + 'Z', L.peak[2]); }
      });
      else { c.fillStyle = L.snow[2]; c.beginPath(); c.moveTo(0, 420); for (x = 0; x <= LONG; x += 10) c.lineTo(x, 180 + Math.sin(x / LONG * 6.2832 * 2) * 46 + Math.sin(x / LONG * 6.2832 * 5) * 16); c.lineTo(LONG, 420); c.fill(); for (i = 0; i < 90; i++) { x = i * LONG / 90 + rnd(i) * 8; y = 186 + Math.sin(x / LONG * 6.2832 * 2) * 46 + Math.sin(x / LONG * 6.2832 * 5) * 16 + rnd(i + 30) * 60; w = 13 + rnd(i + 60) * 10; [0, LONG, -LONG].forEach(function (o) { P(c, 'M' + (x + o - w) + ' ' + y + ' L' + (x + o) + ' ' + (y - w * 3.2) + ' L' + (x + o + w) + ' ' + y + 'Z', L.wood[i % 2]); }); } }
    }, 1);
  }
  function roll(c, p, y, w, h, scroll, k) { var l = LONG * k, o = -(((scroll % l) + l) % l); for (; o < w; o += l) c.drawImage(p, o, y, l + 1, 420 * k); }

  function pine(land, i) {
    var L = LANDS[land];
    return K.pic('pine' + land + i, 90, 140, function (c) {
      c.translate(45, 136); B(c, -5, -20, 10, 20, 2, '#6b4a3c'); var n = 3 + i % 2, k, w, y;
      for (k = 0; k < n; k++) { w = 38 - k * (27 / n); y = -14 - k * (92 / n); P(c, 'M' + -w + ' ' + y + ' Q0 ' + (y + 9) + ' ' + w + ' ' + y + ' L0 ' + (y - 52) + 'Z', L.pine[0]); P(c, 'M' + -w + ' ' + y + ' Q' + -w * 0.4 + ' ' + (y + 6) + ' ' + -w * 0.1 + ' ' + (y + 4) + ' L0 ' + (y - 52) + 'Z', L.pine[1]); P(c, 'M' + (-w * 0.62) + ' ' + (y - 20) + ' L0 ' + (y - 53) + ' L' + w * 0.6 + ' ' + (y - 20) + ' Q' + w * 0.3 + ' ' + (y - 30) + ' ' + w * 0.12 + ' ' + (y - 19) + ' Q' + -w * 0.2 + ' ' + (y - 32) + ' ' + (-w * 0.62) + ' ' + (y - 20) + 'Z', L.pine[2]); }
    });
  }
  function snowman(hit) {
    return K.pic('snowman' + hit, 90, 120, function (c) {
      c.translate(45, 116);
      if (hit) { O(c, 0, -8, 40, 12, '#fff'); D(c, -16, -18, 14, '#fff'); D(c, 14, -15, 12, '#eaf2fb'); P(c, 'M-4 -20 l24 -12', null, '#ff9a2e', 6); c.save(); c.translate(-22, -34); c.rotate(-0.5); B(c, -13, -4, 26, 5, 2, '#33333f'); B(c, -9, -20, 18, 17, 2, '#33333f'); c.restore(); return; }
      P(c, 'M-22 -44 L-42 -62 M-36 -57 l-2 -10 M22 -44 L42 -62 M36 -57 l3 -10', null, '#6b4a3c', 4);
      D(c, 0, -24, 26, '#e2ecf8'); D(c, -3, -26, 23.5, '#fff'); D(c, 0, -60, 20, '#e2ecf8'); D(c, -2, -62, 18, '#fff'); P(c, 'M-17 -46 Q0 -38 17 -46', null, '#e8443c', 8); P(c, 'M9 -42 l6 17', null, '#c93a3a', 7);
      D(c, -7, -65, 2.8, '#33333f'); D(c, 7, -65, 2.8, '#33333f'); P(c, 'M0 -61 L-16 -56 L0 -54Z', '#ff9a2e'); P(c, 'M-6 -51 q6 4 11 -1', null, '#33333f', 2.4); D(c, 0, -30, 2.6, '#33333f'); D(c, 0, -20, 2.6, '#33333f'); B(c, -20, -82, 40, 6, 3, '#33333f'); B(c, -13, -104, 26, 24, 3, '#33333f'); B(c, -13, -88, 26, 6, 0, '#e8443c');
    });
  }
  function cloud(hit) {
    return K.pic('cloud' + hit, 150, 110, function (c) {
      c.translate(75, 48); var a = '#5c6788', b = '#7b88ab'; [[-38, 8, 24], [-16, -10, 28], [16, -12, 30], [42, 6, 24], [0, 14, 30], [24, 16, 24], [-24, 18, 22]].forEach(function (q) { D(c, q[0], q[1], q[2], a); }); [[-36, 4, 19], [-14, -14, 23], [17, -16, 25], [42, 1, 18], [2, 6, 26]].forEach(function (q) { D(c, q[0], q[1], q[2], b); });
      P(c, 'M-22 -8 l13 6 M22 -8 l-13 6', null, '#2b3050', 4.5); D(c, -13, 4, 4.5, '#2b3050'); D(c, 13, 4, 4.5, '#2b3050'); P(c, 'M-8 18 q8 -8 16 0', null, '#2b3050', 4);
      P(c, 'M-4 38 L-16 52 L-6 52 L-13 66 L8 47 L-2 47 L6 38Z', hit ? '#fff' : '#ffd23f'); P(c, 'M34 36 L28 45 L34 45 L30 54 L42 42 L36 42 L40 36Z', '#ffd23f');
    });
  }
  function puff() { return K.pic('puff', 60, 60, function (c) { var g = c.createRadialGradient(30, 30, 0, 30, 30, 29); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.6, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 60, 60); }); }

  // ---------- the birds ----------
  var BIRDS = [['#e8443c', '#ffd0c4', '#b92f2b'], ['#3f8fe0', '#d6ecff', '#2c6cb4'], ['#ffc93d', '#fff2c2', '#e09a1c'], ['#59b96a', '#dcf5d8', '#3b9150'], ['#a06ad0', '#ecdcfb', '#7b48ab']];
  // pose: 0 and 1 the two wing beats, 2 sitting with the scarf in the wind
  function bird(kind, pose) {
    var C = BIRDS[kind % 5];
    return K.pic('bird' + kind % 5 + pose, 80, 70, function (c) {
      c.translate(38, 38); P(c, 'M-16 2 L-34 -7 L-32 7Z', C[2]);
      if (pose === 1) P(c, 'M-10 -4 Q-20 -30 2 -32 Q8 -16 8 -2Z', C[2]);
      if (pose === 2) P(c, 'M-4 17 v7 M5 17 v7', null, '#e08a2c', 3);
      O(c, 0, 0, 20, 18, C[0]); O(c, 3, 7, 13, 10, C[1]); D(c, 10, -5, 7.4, '#fff'); D(c, 11.5, -5, 4.4, '#2b2430'); D(c, 13, -7, 1.6, '#fff'); P(c, 'M17 -3 L30 2 L17 6Z', '#ff9a2e'); P(c, 'M-3 -17 q-4 -8 -10 -8 q3 5 4 10Z', C[2]);
      if (pose === 0) P(c, 'M-10 0 Q-20 20 -2 28 Q8 14 8 2Z', C[2]); if (pose === 2) { P(c, 'M-12 -2 Q-18 12 -4 14 Q6 10 6 -1Z', C[2]); B(c, 3, -12, 18, 9, 4, '#33405a'); B(c, 6, -10.5, 12, 6, 3, '#bfe6f7'); P(c, 'M4 -8 L-16 -11', null, '#33405a', 3); }
    });
  }

  // ---------- the moose on skis, facing right. mood: 'glide', 'tuck', 'fly', 'dizzy', 'cheer' ----------
  function moose(mood) {
    return K.pic('moose' + mood, 230, 230, function (c) {
      c.translate(108, 206); var tuck = mood === 'tuck', fly = mood === 'fly', up = mood === 'cheer', b = '#8a5a3c', d = '#6d432c', l = '#a8734f', y = tuck ? 22 : 0;
      // skis
      P(c, 'M-62 14 L66 14 Q84 14 90 1', null, '#b92f2b', 8); P(c, 'M-62 11 L66 11 Q82 11 88 0', null, '#ff6b5e', 4); P(c, 'M-30 10 h16 M4 10 h16', null, '#ffcf4a', 5);
      // legs
      if (fly) { P(c, 'M-20 -36 Q-34 -16 -24 6 M8 -34 Q-2 -14 10 6', null, d, 17); } else { P(c, 'M-20 ' + (-40 + y) + ' Q-40 -18 -20 4', null, d, 17); P(c, 'M8 ' + (-38 + y) + ' Q-6 -14 14 4', null, b, 17); }
      B(c, -33, -1, 24, 13, 6, '#33405a'); B(c, 2, -1, 24, 13, 6, '#33405a');
      // the poles, held back in a tuck and out in the air
      if (tuck) P(c, 'M26 -34 L-52 -40', null, '#33405a', 4); else if (fly) P(c, 'M-34 -88 L-84 -112', null, '#33405a', 4); else if (up) P(c, 'M44 -120 L60 -176', null, '#33405a', 4); else P(c, 'M34 -56 L18 8', null, '#33405a', 4);
      c.save(); c.translate(0, y); if (tuck) c.rotate(0.28);
      // scarf, body with a knitted jumper, tail
      P(c, 'M-44 -52 q-13 -3 -15 6 q9 5 17 3Z', d);
      P(c, 'M-42 -44 Q-50 -78 -20 -90 Q14 -102 30 -82 Q42 -62 28 -38 Q0 -22 -42 -44Z', '#2f7fc4'); P(c, 'M-42 -44 Q-50 -78 -20 -90 Q-32 -64 -20 -35Z', '#2565a3');
      c.save(); c.clip(new Path2D('M-42 -44 Q-50 -78 -20 -90 Q14 -102 30 -82 Q42 -62 28 -38 Q0 -22 -42 -44Z')); P(c, 'M-50 -62 l9 -8 l9 8 l9 -8 l9 8 l9 -8 l9 8 l9 -8 l9 8 l9 -8 l9 8', null, '#fff', 4); P(c, 'M-50 -50 h100', null, '#ffcf4a', 4); c.restore();
      // arms
      if (tuck) P(c, 'M8 -72 Q22 -54 30 -48', null, '#2565a3', 15); else if (fly) { P(c, 'M0 -78 Q-20 -94 -34 -88', null, '#2565a3', 15); D(c, -37, -88, 9, '#ffcf4a'); } else if (up) { P(c, 'M10 -78 Q34 -92 44 -114', null, '#2565a3', 15); D(c, 45, -119, 9.5, '#ffcf4a'); } else P(c, 'M6 -74 Q24 -64 32 -58', null, '#2565a3', 15);
      if (tuck) D(c, 32, -46, 9, '#ffcf4a'); else if (!fly && !up) D(c, 34, -57, 9, '#ffcf4a');
      // neck, head
      P(c, 'M12 -84 Q20 -108 30 -112 L48 -98 Q40 -78 26 -72Z', b);
      P(c, 'M8 -88 Q22 -72 42 -82', null, '#e8443c', 11); P(c, 'M10 -86 Q-14 -98 -40 -84 Q-22 -80 -14 -74 Q-30 -72 -40 -66 Q-14 -66 12 -78Z', '#e8443c');
      O(c, 40, -116, 23, 20, b); O(c, 60, -104, 21, 17, l); O(c, 62, -96, 17, 9.5, '#c4926c'); P(c, 'M16 -118 Q2 -126 4 -112 Q12 -106 22 -110Z', d); P(c, 'M52 -90 q1 13 -4 17 q-6 -6 -5 -17Z', d);
      D(c, 70, -110, 3.4, '#4a2c1d'); D(c, 58, -112, 2.8, '#4a2c1d');
      if (mood === 'dizzy') P(c, 'M52 -95 q6 -6 12 0 q5 5 10 -1', null, '#4a2c1d', 3); else if (fly || up) P(c, 'M52 -97 Q62 -80 74 -96Z', '#8f3a34'); else P(c, 'M52 -96 Q62 -88 73 -97', null, '#4a2c1d', 3);
      // antlers (the birds sit up here), then the goggles
      var a = 'M34 -130 Q30 -148 14 -152 M22 -149 q-8 -4 -9 -15 M14 -152 q-12 2 -18 -8 M44 -132 Q50 -150 68 -154 M58 -151 q6 -6 6 -16 M68 -154 q13 1 18 -9';
      P(c, a, null, '#c9975a', 9); P(c, a, null, '#e8bf86', 4.5);
      P(c, 'M18 -124 Q36 -132 58 -124', null, '#33333f', 6); B(c, 34, -130, 30, 19, 9, '#ffcf4a'); B(c, 37, -127, 24, 13, 6, mood === 'dizzy' ? '#5a6a90' : '#54c2e8'); P(c, 'M42 -124 l5 0', null, '#fff', 3.5); if (mood === 'dizzy') P(c, 'M45 -124 l8 7 m0 -7 l-8 7', null, '#fff', 2.5);
      c.restore();
    });
  }
  // Where the birds sit on the picture above, from its middle line and ski height.
  var SEATS = [[-6, -170], [12, -174], [66, -176], [88, -172], [30, -160], [48, -160], [2, -192], [76, -196], [20, -190], [56, -190], [36, -184], [38, -206], [18, -212], [60, -212]];

  function lodge(land) {
    var L = LANDS[land];
    return K.pic('lodge' + land, 280, 250, function (c) {
      c.translate(140, 246); var i; B(c, -84, -96, 168, 96, 5, '#a8663c'); for (i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#8f5430' : '#b97548'; c.fillRect(-84, -96 + i * 12, 168, 3); } P(c, 'M-112 -86 L0 -176 L112 -86 L98 -78 L0 -156 L-98 -78Z', '#6b3f28'); P(c, 'M-116 -90 L0 -186 L116 -90 Q96 -96 84 -108 Q60 -118 48 -136 Q20 -150 0 -166 Q-20 -150 -46 -136 Q-60 -116 -86 -108 Q-96 -94 -116 -90Z', '#fff');
      B(c, 42, -178, 20, 44, 2, '#8a93a6'); O(c, 52, -179, 14, 5, '#fff'); B(c, -22, -62, 44, 62, 5, '#5f3a26'); B(c, -16, -56, 32, 56, 4, '#e8443c'); D(c, 9, -28, 3, '#ffcf4a'); [-56, 56].forEach(function (x) { B(c, x - 19, -72, 38, 34, 4, '#fff'); B(c, x - 15, -68, 30, 26, 2, '#ffe28a'); c.fillStyle = '#fff'; c.fillRect(x - 1.5, -68, 3, 26); c.fillRect(x - 15, -56, 30, 3); }); D(c, 0, -116, 15, '#fff'); D(c, 0, -116, 11, '#ffe28a');
      O(c, 0, 0, 130, 10, L.snow[0]);
    });
  }
  root.Draw = { LANDS: LANDS, sky: sky, strip: strip, roll: roll, pine: pine, snowman: snowman, cloud: cloud, puff: puff, bird: bird, moose: moose, SEATS: SEATS, lodge: lodge, put: put, P: P, rnd: rnd, LONG: LONG };
})(window);
