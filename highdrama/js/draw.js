/* High Drama: painted cardboard, ropes and gold. Ready-made pictures only; one metre of stage is 100 here. */
(function (root) {
  'use strict';
  var K = root.PlayKit, A = root.Art, P = A.P, R = A.R, O = A.O, D = A.D, lin = A.lin, both = A.both, rnd = A.rnd, INK = '#2b1a2e';
  // Each act: sky from the top down, three layers of cut-outs from the back, wood and its light edge
  var ACTS = [
    { name: 'The Enchanted Forest', sky: ['#ff9d7a', '#ffd08a', '#fff0c0'], cut: ['#8fc4a0', '#4f9c86', '#23706e'], wood: '#8a5230', top: '#ffcf7a' },
    { name: 'The Pirate Queen', sky: ['#1f9cb8', '#7ad8d0', '#fff0c4'], cut: ['#a4e4dc', '#e8a860', '#a8603a'], wood: '#7a4226', top: '#f4b45a' },
    { name: 'The Last Pharaoh', sky: ['#f0803a', '#ffb84a', '#ffe9a0'], cut: ['#f4c060', '#d98a3a', '#a85a2c'], wood: '#b0702f', top: '#ffe2a0' },
    { name: 'The Ice Palace', sky: ['#5aa4dc', '#b0def4', '#ffffff'], cut: ['#dcf4ff', '#8cc8ec', '#4f94cc'], wood: '#3f7cb4', top: '#ffffff' },
    { name: 'The Clown Prince', sky: ['#ffe07a', '#fff0b8', '#ffffff'], cut: ['#ff8a7a', '#e84a54', '#a82c48'], wood: '#c43a4c', top: '#fff0c0' },
    { name: 'The Man in the Moon', sky: ['#101c4a', '#2c4c94', '#f4a884'], cut: ['#4668b4', '#ffd98a', '#26387c'], wood: '#4a5aa0', top: '#ffe7a0' }
  ];

  // ---------- the painted cloth behind an act: w metres wide, 24 high, drawn once ----------
  function star(c, x, y, r, col) { var s = ''; for (var i = 0; i < 10; i++) { var a = -1.571 + i * 0.6283, q = i % 2 ? r * 0.45 : r; s += (i ? 'L' : 'M') + (x + Math.cos(a) * q) + ' ' + (y + Math.sin(a) * q); } P(c, s + 'Z', col); }
  function cloud(c, x, y, s, col, edge) { P(c, 'M' + (x - s) + ' ' + y + ' a' + s * 0.36 + ' ' + s * 0.36 + ' 0 0 1 ' + s * 0.42 + ' ' + -s * 0.4 + ' a' + s * 0.46 + ' ' + s * 0.46 + ' 0 0 1 ' + s * 0.84 + ' ' + -s * 0.06 + ' a' + s * 0.36 + ' ' + s * 0.36 + ' 0 0 1 ' + s * 0.5 + ' ' + s * 0.46 + 'Z', col, edge, 5); P(c, 'M' + (x - s * 0.36) + ' ' + (y - s * 0.12) + ' a' + s * 0.16 + ' ' + s * 0.16 + ' 0 1 1 ' + s * 0.2 + ' ' + s * 0.02, null, edge, 5); }
  function cloth(a, w, u) {
    var W = w * 100, H = 2400, act = ACTS[a];
    return K.pic('cloth' + a, w * u, 24 * u, function (c) {
      c.scale(u / 100, u / 100); c.fillStyle = lin.apply(null, [c, 0, H].concat(act.sky)); c.fillRect(0, 0, W, H); var i, x, y, s, C = act.cut;
      c.globalAlpha = 0.12; for (i = 0; i < 24; i++) { c.fillStyle = i % 2 ? '#fff' : '#000'; c.fillRect(rnd(i + a) * W, 0, 6 + rnd(i) * 26, H); } c.globalAlpha = 1;       // brush strokes
      if (a === 0) {
        D(c, W * 0.7, 700, 150, '#fff4cc'); A.ring(c, W * 0.7, 700, 178, 'rgba(255,255,255,.5)', 10);
        for (var l = 0; l < 3; l++) for (i = 0; i < 9 - l * 2; i++) { x = l === 2 ? (i % 2 ? W - rnd(i) * 40 : rnd(i) * 40) : (i + rnd(i + l * 9)) * W / (8 - l * 2); y = 200 + rnd(i * 3 + l) * 1500; s = 46 - l * 6; P(c, 'M' + (x - s * 0.5) + ' ' + H + ' L' + (x - s * 0.3) + ' ' + y + ' H' + (x + s * 0.3) + ' L' + (x + s * 0.5) + ' ' + H + 'Z', C[l]); for (var j = 0; j < 7; j++) O(c, x + (rnd(j + i) - 0.5) * 210, y + (rnd(j * 5 + i) - 0.7) * 230, 74 + rnd(j) * 40, 54 + rnd(j + 4) * 24, C[l]); for (j = 0; j < 5; j++) P(c, 'M' + (x - 70 + rnd(j) * 120) + ' ' + (y - 100 + rnd(j + 3) * 130) + ' q18 -16 36 0', null, 'rgba(255,255,255,.28)', 6); }
        for (l = 0; l < 3; l++) for (i = 0; i < 9; i++) O(c, (i + rnd(i + l * 4) * 0.6) * W / 8, H - 330 + l * 150, 130, 150, C[l]); c.fillStyle = C[2]; c.fillRect(0, H - 60, W, 60);
        for (i = 0; i < 16; i++) { x = rnd(i + 70) * W; y = rnd(i + 170) * H; both(function (q) { O(c, x + q * 13, y, 15, 10, ['#ff6f91', '#fff', '#ffd24a'][i % 3], q * -0.6); }); R(c, x - 2.5, y - 10, 5, 22, 2, INK); }
      } else if (a === 1) {
        for (i = 0; i < 9; i++) cloud(c, rnd(i) * W, 260 + i * 210, 120 + rnd(i + 5) * 60, '#f4fffb', C[0]);
        [[0.26, 500], [0.76, 120]].forEach(function (m, k) { x = W * m[0]; R(c, x - 17, m[1], 34, H, 6, C[2]); [300, 900, 1500].forEach(function (yy, q) { y = m[1] + yy; R(c, x - 230 + q * 14, y, 460 - q * 28, 20, 8, C[2]); P(c, 'M' + (x - 205) + ' ' + (y + 20) + ' H' + (x + 205) + ' Q' + (x + 260) + ' ' + (y + 190) + ' ' + (x + 215) + ' ' + (y + 370) + ' Q' + x + ' ' + (y + 310) + ' ' + (x - 215) + ' ' + (y + 370) + ' Q' + (x - 165) + ' ' + (y + 190) + ' ' + (x - 205) + ' ' + (y + 20) + 'Z', (q + k) % 2 ? '#ffe9c8' : '#f47a62', C[2], 6); if ((q + k) % 2 === 0) { D(c, x, y + 170, 48, '#fff'); D(c, x - 17, y + 164, 12, '#f47a62'); D(c, x + 17, y + 164, 12, '#f47a62'); P(c, 'M' + (x - 60) + ' ' + (y + 246) + ' L' + (x + 60) + ' ' + (y + 206) + ' M' + (x - 60) + ' ' + (y + 206) + ' L' + (x + 60) + ' ' + (y + 246), null, '#fff', 14); } }); P(c, 'M' + x + ' ' + m[1] + ' L' + (x + 90) + ' ' + (m[1] + 34) + ' L' + x + ' ' + (m[1] + 70) + 'Z', '#ffcf4a'); });
        for (i = 0; i < 8; i++) { x = rnd(i + 40) * W; y = rnd(i + 90) * H * 0.7; P(c, 'M' + (x - 40) + ' ' + y + ' q20 -26 40 0 q20 -26 40 0', null, '#fff', 9); }
      } else if (a === 2) {
        for (i = 0; i < 14; i++) { var an = i / 14 * 6.283; P(c, 'M' + W * 0.5 + ' 760 L' + (W * 0.5 + Math.cos(an) * 1900) + ' ' + (760 + Math.sin(an) * 1900) + ' L' + (W * 0.5 + Math.cos(an + 0.2) * 1900) + ' ' + (760 + Math.sin(an + 0.2) * 1900) + 'Z', 'rgba(255,240,170,.4)'); } D(c, W * 0.5, 760, 190, '#fff2b0'); D(c, W * 0.5, 760, 150, '#ffd24a');
        [[0.2, 1240, 380, 0], [0.86, 1120, 470, 0], [0.55, 1560, 560, 1]].forEach(function (q) { x = W * q[0]; P(c, 'M' + x + ' ' + q[1] + ' L' + (x + q[2]) + ' ' + H + ' H' + (x - q[2]) + 'Z', C[q[3]]); P(c, 'M' + x + ' ' + q[1] + ' L' + (x + q[2]) + ' ' + H + ' H' + (x + 40) + 'Z', 'rgba(120,50,20,.22)'); for (i = 1; i < 8; i++) P(c, 'M' + (x - q[2] * i / 8) + ' ' + (q[1] + (H - q[1]) * i / 8) + ' H' + (x + q[2] * i / 8), null, 'rgba(120,50,20,.18)', 5); });
        [0.03, 0.97].forEach(function (q, k) { x = W * q; R(c, x - 62, 0, 124, H, 0, C[2]); for (i = 0; i < 13; i++) { y = 60 + i * 185; R(c, x - 74, y - 40, 148, 24, 6, '#ffd98a'); P(c, 'M' + (x - 30) + ' ' + (y + 60) + ' q30 -44 60 0 q-30 34 -60 0Z', '#ffe9b0'); D(c, x, y + 58, 13, '#2a7a9c'); } });
        for (i = 0; i < 5; i++) cloud(c, rnd(i + 3) * W, 170 + i * 120, 90, '#fff4d0', '#f4c060');
      } else if (a === 3) {
        for (l = 0; l < 3; l++) for (i = 0; i < 8; i++) { x = (i + rnd(i + l * 5) * 0.7) * W / 7; y = 300 + l * 260 + rnd(i * 7 + l) * 900; s = 60 + rnd(i + l) * 60; P(c, 'M' + (x - s) + ' ' + H + ' V' + (y + s) + ' L' + x + ' ' + (y - s) + ' L' + (x + s) + ' ' + (y + s) + ' V' + H + 'Z', C[l]); P(c, 'M' + x + ' ' + (y - s) + ' L' + (x + s) + ' ' + (y + s) + ' V' + H + ' H' + (x + s * 0.2) + ' V' + (y + s * 0.8) + 'Z', 'rgba(255,255,255,.35)'); if (l === 2) { R(c, x - 17, y + s * 1.6, 34, 62, 17, '#fff2b0'); star(c, x, y - s - 20, 26, '#fff'); } }
        for (i = 0; i < 34; i++) { x = rnd(i + 60) * W; y = rnd(i + 260) * H; s = 12 + rnd(i) * 18; for (j = 0; j < 3; j++) { var q3 = j * 1.047; P(c, 'M' + (x - Math.cos(q3) * s) + ' ' + (y - Math.sin(q3) * s) + ' L' + (x + Math.cos(q3) * s) + ' ' + (y + Math.sin(q3) * s), null, '#fff', 5); } }
      } else if (a === 4) {
        for (i = 0; i < 12; i++) P(c, 'M' + W / 2 + ' -200 L' + (i * W / 6 - W * 0.5) + ' ' + H * 0.75 + ' H' + (i * W / 6 - W * 0.5 + W / 12) + 'Z', 'rgba(232,74,84,.82)'); for (i = 0; i < 7; i++) P(c, 'M' + (i * W / 6 - W / 12) + ' ' + H * 0.75 + ' q' + W / 12 + ' 130 ' + W / 6 + ' 0Z', i % 2 ? '#fff4d0' : C[1]);
        c.fillStyle = '#ffe9a8'; c.fillRect(0, H * 0.79, W, H); for (i = 0; i < 6; i++) { y = 200 + i * 290; P(c, 'M-10 ' + y + ' Q' + W / 2 + ' ' + (y + 170) + ' ' + (W + 10) + ' ' + y, null, '#7a2c48', 5); for (j = 1; j < 11; j++) { var t = j / 11, bx = t * W, by = y + 170 * 2 * t * (1 - t); P(c, 'M' + (bx - 24) + ' ' + by + ' h48 l-24 52Z', ['#2f9ab0', '#ffcf4a', '#fff', '#4fb07a'][(i + j) % 4]); } }
        for (i = 0; i < 11; i++) { x = rnd(i + 20) * W; y = rnd(i + 45) * H; P(c, 'M' + x + ' ' + (y + 40) + ' q12 60 -6 120', null, '#7a2c48', 4); O(c, x, y, 38, 46, ['#2f9ab0', '#ffb02e', '#4fb07a', '#ff7ab0'][i % 4]); O(c, x - 13, y - 16, 8, 13, 'rgba(255,255,255,.6)', 0.4); }
      } else {
        for (i = 0; i < 34; i++) { x = rnd(i) * W; y = rnd(i + 100) * H * 0.9; P(c, 'M' + x + ' ' + (y - 160) + ' V' + y, null, 'rgba(255,255,255,.22)', 2.5); star(c, x, y, 14 + rnd(i + 7) * 22, i % 4 ? '#ffe7a0' : '#fff'); }
        D(c, W * 0.3, 640, 210, '#ffe7a8'); D(c, W * 0.3 + 90, 590, 180, act.sky[1]); D(c, W * 0.3 - 88, 640, 12, INK); P(c, 'M' + (W * 0.3 - 100) + ' 720 q34 22 60 4', null, INK, 8);
        D(c, W * 0.78, 1150, 110, '#f4806a'); c.save(); c.translate(W * 0.78, 1150); c.rotate(-0.3); c.strokeStyle = '#ffe0b0'; c.lineWidth = 24; c.beginPath(); c.ellipse(0, 0, 180, 42, 0, 0, 7); c.stroke(); c.restore(); P(c, 'M' + (W * 0.78 - 106) + ' 1120 A110 110 0 0 1 ' + (W * 0.78 + 100) + ' 1105 Q' + W * 0.78 + ' 1160 ' + (W * 0.78 - 106) + ' 1120Z', '#f4806a');
        for (l = 0; l < 2; l++) for (i = 0; i < 7; i++) cloud(c, (i + rnd(i + l)) * W / 6, 1900 + l * 230 + rnd(i) * 90, 210, l ? C[2] : C[0], l ? '#4668b4' : '#7a98dc');
      }
      c.fillStyle = lin(c, 0, 260, 'rgba(30,10,40,.45)', 'rgba(30,10,40,0)'); c.fillRect(0, 0, W, 260);
    }, Math.min(1.5, root.devicePixelRatio || 1));
  }

  // ---------- the theatre round a wide stage, and the curtains at the sides ----------
  function house(c, w, h, x0, x1, u) {
    c.fillStyle = lin(c, 0, h, '#123c48', '#0c2430'); c.fillRect(0, 0, w, h);
    [[0, x0, 1], [x1, w, -1]].forEach(function (s, k) {
      var W = s[1] - s[0], n = Math.ceil(h / 230), i, j, x, y; if (W < 8) return;
      for (i = 0; i < W / 34; i++) { c.fillStyle = i % 2 ? 'rgba(255,214,140,.05)' : 'rgba(0,0,0,.08)'; c.fillRect(s[0] + i * 34, 0, 17, h); }
      if (W > 150) for (i = 0; i < n; i++) for (j = 0; j < Math.max(1, Math.floor(W / 230)); j++) {
        var bw = W / Math.max(1, Math.floor(W / 230)); x = s[0] + (j + 0.5) * bw; y = 40 + i * 230; P(c, 'M' + (x - 84) + ' ' + (y + 130) + ' V' + (y + 50) + ' Q' + (x - 84) + ' ' + y + ' ' + x + ' ' + y + ' Q' + (x + 84) + ' ' + y + ' ' + (x + 84) + ' ' + (y + 50) + ' V' + (y + 130) + 'Z', '#f0b84a'); P(c, 'M' + (x - 75) + ' ' + (y + 130) + ' V' + (y + 52) + ' Q' + (x - 75) + ' ' + (y + 10) + ' ' + x + ' ' + (y + 10) + ' Q' + (x + 75) + ' ' + (y + 10) + ' ' + (x + 75) + ' ' + (y + 52) + ' V' + (y + 130) + 'Z', '#2a1430');
        [-34, 30].forEach(function (q, m) { if (rnd(i * 3 + j + k * 7 + m) < 0.85) A.put(c, viewer(i * 2 + j + k * 3 + m, 0), x + q, y + 96, 0.95); });
        both(function (q) { P(c, 'M' + (x + q * 75) + ' ' + (y + 26) + ' Q' + (x + q * 22) + ' ' + (y + 40) + ' ' + (x + q * 62) + ' ' + (y + 128) + ' H' + (x + q * 75) + 'Z', '#b8384e'); });
        R(c, x - 92, y + 126, 184, 46, 10, lin(c, y + 126, y + 172, '#ffd98a', '#c4862c')); for (var g = 0; g < 7; g++) R(c, x - 80 + g * 24, y + 136, 13, 26, 6, '#b8384e'); R(c, x - 97, y + 120, 194, 11, 5, '#ffe9b0');
      }
    });
    c.fillStyle = 'rgba(10,6,24,.5)'; c.fillRect(x0 - 26, 0, 26, h); c.fillRect(x1, 0, 26, h);
  }
  // A curtain hanging at the side of the stage
  function drape(h) { return K.pic('drape', 46, h, function (c) { c.fillStyle = '#7a1c50'; c.fillRect(0, 0, 46, h); for (var i = 0; i < 4; i++) { var g = c.createLinearGradient(i * 12, 0, i * 12 + 12, 0); g.addColorStop(0, '#5a1240'); g.addColorStop(0.45, '#c43a7c'); g.addColorStop(1, '#6a1648'); c.fillStyle = g; c.fillRect(i * 12, 0, 12, h); } c.fillStyle = '#ffcf4a'; c.fillRect(42, 0, 4, h); }); }
  function viewer(i, clap) { return A.unit('view' + i + clap, 100, 140, 62, function (c) { var col = ['#d9a05a', '#8a9ab8', '#e8c8b0', '#7ab08a', '#c48a9a', '#f0e4d0'][i % 6]; both(function (s) { if (i % 3 === 0) D(c, s * 22, -26, 11, col); else if (i % 3 === 1) P(c, 'M' + s * 10 + ' -22 L' + s * 25 + ' -48 L' + s * 28 + ' -14Z', col); else O(c, s * 12, -42, 8, 24, col, s * 0.15); }); D(c, 0, -6, 30, col); P(c, 'M-34 50 Q-32 22 0 22 Q32 22 34 50Z', ['#2f6a8a', '#c4485a', '#4a8a5a'][i % 3]); both(function (s) { if (clap) P(c, 'M' + (s * 11 - 5) + ' -8 q5 -7 10 0', null, INK, 3.5); else D(c, s * 11, -9, 3.6, INK); D(c, s * (clap ? 7 : 22), clap ? 26 : 40, 8, '#fff'); }); O(c, 0, 5, clap ? 8 : 5, clap ? 7 : 2.5, INK); if (i % 4 === 1) { R(c, -17, -46, 34, 20, 3, INK); R(c, -25, -28, 50, 6, 3, INK); } }); }

  // ---------- what one stands on ----------
  function ledge(a, w, u) {
    return K.pic('ledge' + a + 'x' + w, w * u + 12, u * 0.72, function (c) {
      c.translate(6, 0); c.scale(u / 100, u / 100); var W = w * 100, T = ACTS[a], i;
      P(c, 'M4 24 H' + (W - 4) + ' L' + (W - 22) + ' 46 H22Z', 'rgba(30,10,40,.35)');
      if (a === 0) { P(c, 'M0 8 H' + W + ' Q' + (W + 6) + ' 24 ' + (W - 12) + ' 34 H12 Q-6 24 0 8Z', T.wood); for (i = 0; i < w * 3; i++) O(c, i * 33 + 16, 11, 24, 9 + rnd(i) * 7, i % 2 ? '#5cb074' : '#3f9468'); R(c, 0, 0, W, 9, 4, '#8fdc8a'); }
      else if (a === 3) { R(c, 0, 0, W, 26, 6, '#9cd8f8'); for (i = 0; i < w * 4; i++) P(c, 'M' + i * 25 + ' 20 h22 l-11 ' + (18 + rnd(i) * 26) + 'Z', '#cdefff'); R(c, 0, 0, W, 9, 4, '#fff'); }
      else if (a === 4) { R(c, 0, 0, W, 32, 8, '#fff4d0'); for (i = 0; i < w * 2; i++) P(c, 'M' + (i * 50 + 6) + ' 8 h22 l-12 24 h-22Z', '#e84a54'); R(c, 0, 0, W, 9, 4, '#ffcf4a'); }
      else if (a === 5) { R(c, 0, 0, W, 30, 14, '#d8dcf0'); for (i = 0; i < w * 2; i++) O(c, 25 + i * 50 + rnd(i) * 16, 19, 11, 5, '#a8b0d8'); R(c, 0, 0, W, 9, 4, '#fff'); }
      else { R(c, 0, 0, W, 32, 5, T.wood); for (i = 0; i <= w * 2; i++) { c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(i * 50 - 2, 8, 4, 24); if (a === 2) P(c, 'M' + (i * 50 + 14) + ' 24 l11 -11 l11 11Z', '#2a7a9c'); else D(c, i * 50 + 10, 18, 3, T.top); } R(c, 0, 0, W, 9, 4, T.top); }
    });
  }
  // The front of the stage, with footlights, and the heads of those who sit in front of it
  function apron(w, u) { return K.pic('apron', w, u * 7, function (c) { var i, n = 9; c.fillStyle = lin(c, 0, u * 7, '#8a4a2c', '#3a1a24'); c.fillRect(0, 0, w, u * 7); for (i = 0; i < 12; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.13)' : 'rgba(255,220,150,.07)'; c.fillRect(i * w / 12, 0, w / 12, u * 7); } c.fillStyle = '#ffcf7a'; c.fillRect(0, 0, w, 5); R(c, 0, u * 1.15, w, u * 0.24, 0, '#ffcf4a'); R(c, 0, u * 1.39, w, u * 7, 0, lin(c, u * 1.4, u * 4, '#2c1030', '#14081c'));
    for (i = 0; i < n; i++) { var x = (i + 0.5) * w / n; c.drawImage(A.glow(100, 'rgba(255,226,130,.75)'), x - u * 0.7, u * 0.05, u * 1.4, u * 1.4); P(c, 'M' + (x - u * 0.3) + ' ' + u * 1.15 + ' A' + u * 0.3 + ' ' + u * 0.3 + ' 0 0 1 ' + (x + u * 0.3) + ' ' + u * 1.15 + 'Z', '#fff2b8', '#e09a2c', 2.5); both(function (s) { P(c, 'M' + x + ' ' + u * 1.13 + ' L' + (x + s * u * 0.15) + ' ' + u * 0.9, null, '#e09a2c', 2); }); }
    for (var r = 0; r < 3; r++) for (i = 0; i < 6; i++) A.put(c, viewer(i * 5 + r * 2, 0), (i + (r % 2 ? 0.15 : 0.6)) * w / 5.6, u * (2.55 + r * 1.35), u / 46); c.fillStyle = 'rgba(20,6,30,.42)'; c.fillRect(0, u * 1.39, w, u * 6); }); }
  function balcony(u) { return K.pic('balcony', 9 * u + 12, u * 1.3, function (c) { c.translate(6, 0); c.scale(u / 100, u / 100); R(c, 0, 0, 900, 40, 8, lin(c, 0, 40, '#ffe9a8', '#d99a34')); for (var i = 0; i < 9; i++) { P(c, 'M' + i * 100 + ' 34 H' + (i * 100 + 100) + ' Q' + (i * 100 + 50) + ' 132 ' + i * 100 + ' 34Z', '#c43a7c'); P(c, 'M' + i * 100 + ' 34 Q' + (i * 100 + 50) + ' 132 ' + (i * 100 + 100) + ' 34', null, '#ffcf4a', 7); D(c, i * 100, 44, 12, '#ffcf4a'); D(c, i * 100 + 50, 20, 9, '#fff6d8'); } R(c, 0, 0, 900, 11, 5, '#fff6d8'); }); }

  // Things to build with, w x h metres, middle at 0, 0
  var THING = {
    trunk: function (c, l) {
      if (l === 0) { R(c, -48, -48, 96, 96, 12, INK); R(c, -44, -44, 88, 88, 9, lin(c, -44, 44, '#d98a4a', '#a85a2c')); R(c, -44, -14, 88, 9, 0, '#7a3c1c'); [-30, 22].forEach(function (x) { R(c, x, -44, 9, 88, 0, '#ffcf4a'); }); R(c, -11, -20, 22, 21, 4, '#ffcf4a'); D(c, 0, -9, 4, INK); }
      if (l === 1) { R(c, -48, -30, 96, 78, 20, INK); R(c, -44, -26, 88, 70, 16, lin(c, -26, 44, '#ff9ac0', '#e0608f')); for (var i = 0; i < 4; i++) R(c, -34 + i * 21, -10, 9, 52, 3, 'rgba(255,255,255,.55)'); R(c, -50, -48, 100, 30, 13, INK); R(c, -46, -44, 92, 22, 10, '#ffd0e0'); both(function (s) { P(c, 'M0 -34 C' + s * 12 + ' -56 ' + s * 36 + ' -46 ' + s * 28 + ' -28 Q' + s * 12 + ' -26 0 -34Z', '#4ab0c4', INK, 3); }); D(c, 0, -33, 6, '#fff'); }
      if (l === 2) { R(c, -48, -48, 96, 96, 6, INK); R(c, -44, -44, 88, 88, 4, '#f0b860'); [-44, -15, 14].forEach(function (y) { R(c, -44, y + 27, 88, 3.5, 0, '#a86a2c'); }); P(c, 'M-40 40 L40 -40', null, '#c4803a', 13); R(c, -44, -44, 13, 88, 2, '#d99a48'); R(c, 31, -44, 13, 88, 2, '#d99a48'); [[-37, -37], [38, -37], [-37, 37], [38, 37]].forEach(function (q) { D(c, q[0], q[1], 3.4, '#7a4a1c'); }); }
      if (l === 3) { P(c, 'M-15 -40 V-47 H15 V-40', null, INK, 9); R(c, -48, -40, 96, 88, 15, INK); R(c, -44, -36, 88, 80, 12, lin(c, -36, 44, '#4fc0b4', '#2a8a8a')); R(c, -44, -6, 88, 6, 0, '#1f6a70'); both(function (s) { R(c, s * 26 - 6, -14, 12, 21, 3, '#ffcf4a'); }); O(c, -20, 24, 14, 10, '#fff4d0', -0.2); R(c, 8, -28, 25, 16, 3, '#ff8a6a'); star(c, 22, 26, 10, '#ffcf4a'); }
    },
    sofa: function (c, l) { var a = ['#e8505f', '#3fa0c4', '#f0a030', '#8a62c8'][l], b = ['#ff8a90', '#7accea', '#ffcf70', '#b898ea'][l]; both(function (s) { R(c, s * 72 - 7, 36, 14, 14, 3, INK); }); R(c, -90, -49, 180, 74, 30, INK); R(c, -86, -45, 172, 68, 27, a); [-52, 0, 52].forEach(function (x) { D(c, x, -20, 4, '#ffe9a0'); }); both(function (s) { R(c, s < 0 ? -99 : 57, -22, 42, 64, 19, INK); R(c, s < 0 ? -95 : 61, -18, 34, 56, 16, b); }); R(c, -62, 2, 124, 39, 11, INK); R(c, -58, 6, 57, 31, 8, b); R(c, 1, 6, 57, 31, 8, b); },
    ladder: function (c) { both(function (s) { P(c, 'M' + s * 31 + ' 147 L' + s * 27 + ' -146', null, INK, 15); P(c, 'M' + s * 31 + ' 147 L' + s * 27 + ' -146', null, '#ff9a4a', 9); }); for (var y = -126; y < 140; y += 33) { P(c, 'M-28 ' + y + ' H28', null, INK, 13); P(c, 'M-28 ' + y + ' H28', null, '#ffd27a', 7); } },
    drum: function (c) { R(c, -48, -46, 96, 94, 14, INK); R(c, -44, -36, 88, 76, 8, lin(c, -36, 40, '#4a7ae0', '#2c4ca8')); P(c, 'M-44 -28 L-22 32 L0 -28 L22 32 L44 -28', null, '#fff', 5); R(c, -48, 32, 96, 14, 6, '#ffcf4a'); O(c, 0, -36, 47, 13, INK); O(c, 0, -37, 43, 10, '#fff6e4'); O(c, 0, -37, 25, 5, '#ffd9a0'); },
    piano: function (c) { both(function (s) { D(c, s * 72, 92, 9, INK); }); R(c, -98, -98, 196, 186, 12, INK); R(c, -93, -93, 186, 176, 9, lin(c, -93, 83, '#5a3a6a', '#36204a')); R(c, -80, -80, 160, 62, 7, '#7a5290'); both(function (s) { P(c, 'M' + s * 26 + ' -28 q' + s * 22 + ' -4 ' + s * 20 + ' -28 q' + s * -2 + ' -14 ' + s * -14 + ' -6', null, '#ffcf4a', 5); }); star(c, 0, -50, 13, '#ffcf4a'); R(c, -98, 2, 196, 34, 6, INK); R(c, -93, 6, 186, 24, 3, '#fff'); for (var i = 0; i < 14; i++) { c.fillStyle = INK; c.fillRect(-93 + i * 13.3, 6, 1.6, 24); if (i % 7 !== 2 && i % 7 !== 6) c.fillRect(-84 + i * 13.3, 6, 7, 14); } },
    cactus: function (c) { P(c, 'M-15 12 V-24 Q-15 -48 0 -48 Q15 -48 15 -24 V12Z', '#4fb060', INK, 4); P(c, 'M-15 -8 H-26 Q-34 -8 -34 -26', null, INK, 19); P(c, 'M-15 -8 H-26 Q-34 -8 -34 -26', null, '#4fb060', 12); P(c, 'M15 0 H26 Q34 0 34 -16', null, INK, 19); P(c, 'M15 0 H26 Q34 0 34 -16', null, '#4fb060', 12); [[-8, -36], [7, -30], [-6, -14], [8, -8], [0, -22], [-34, -20], [34, -12]].forEach(function (q) { P(c, 'M' + (q[0] - 4) + ' ' + (q[1] - 4) + ' l8 8 M' + (q[0] + 4) + ' ' + (q[1] - 4) + ' l-8 8', null, '#fff', 2.4); }); D(c, 0, -48, 8, '#ff6f9a'); P(c, 'M-27 8 H27 L20 48 H-20Z', '#e8503a', INK, 4); R(c, -31, 4, 62, 13, 4, '#ff7a5a'); both(function (s) { P(c, 'M' + s * 3 + ' 24 l' + s * 10 + ' -5', null, INK, 3.4); D(c, s * 8, 29, 3.2, INK); }); P(c, 'M-7 40 q7 -7 14 0', null, INK, 3); },
    anvil: function (c) { P(c, 'M-46 -26 H34 Q46 -26 46 -14 Q26 -4 18 2 L22 24 H36 V44 H-36 V24 H-20 L-16 2 Q-40 -4 -46 -26Z', '#4a5068', INK, 6); P(c, 'M-40 -23 H36', null, '#a8b0cc', 6); P(c, 'M-12 6 L-15 24', null, '#7a82a0', 6); both(function (s) { P(c, 'M' + s * 3 + ' 28 l' + s * 9 + ' -4', null, '#ff8a6a', 3.6); D(c, s * 8, 33, 3.4, '#ffcf4a'); }); },
    lamp: function (c) { P(c, 'M0 -50 V-26', null, '#c4862c', 9); P(c, 'M-128 -8 Q-120 26 0 28 Q120 26 128 -8 Q70 8 0 -30 Q-70 8 -128 -8Z', '#ffcf4a', INK, 5); [-126, -72, 0, 72, 126].forEach(function (x, i) { var y = [-14, 0, -2, 0, -14][i]; R(c, x - 8, y - 22, 16, 24, 3, '#fff6e4'); P(c, 'M' + x + ' ' + (y - 46) + ' q13 16 0 24 q-13 -8 0 -24Z', '#ff8a2e'); P(c, 'M' + x + ' ' + (y - 36) + ' q6 8 0 13 q-6 -5 0 -13Z', '#fff0a0'); }); for (var i = 0; i < 9; i++) P(c, 'M' + (-100 + i * 25) + ' ' + (24 - Math.abs(i - 4) * 4) + ' l6 14 l-6 10 l-6 -10Z', '#c4f0ff', INK, 2); }
  };
  function thing(kind, look, u) { var q = root.Rules.THINGS[kind], w = q.w * 100 + 8, h = kind === 'lamp' ? 116 : (q.h || 1) * 100 + 8; return A.unit('th' + kind + (look || 0), w, h, u, function (c) { THING[kind](c, look || 0); }); }
  function note(u, i) { return A.unit('note' + i, 90, 100, u, function (c) { D(c, 0, 4, 44, 'rgba(255,90,120,.28)'); var d = i ? 'M-16 26 V-28 L22 -36 V18' : 'M4 26 V-34 Q20 -26 24 -8'; P(c, d, null, INK, 16); if (i) P(c, 'M-16 -20 L22 -28', null, INK, 18); O(c, i ? -25 : -6, 27, 17, 13, INK, -0.3); if (i) O(c, 13, 19, 17, 13, INK, -0.3); P(c, d, null, '#ff5f86', 8); if (i) P(c, 'M-16 -20 L22 -28', null, '#ff5f86', 10); O(c, i ? -25 : -6, 27, 12.5, 9, '#ff5f86', -0.3); if (i) O(c, 13, 19, 12.5, 9, '#ff5f86', -0.3); }); }
  function rose(u) { return A.unit('rose', 60, 100, u, function (c) { P(c, 'M0 48 Q4 20 0 -8', null, '#3a8a50', 6); P(c, 'M2 26 q20 -4 24 -20 q-20 0 -24 20Z', '#4fb060'); D(c, 0, -20, 21, INK); D(c, 0, -20, 18, '#ff4f6a'); P(c, 'M-12 -22 q12 -16 24 0 M-7 -14 q7 10 15 -1 M0 -24 q-8 7 1 9', null, '#b81f44', 4); }); }

  // ---------- the frog, stagehand ----------
  // pose: 0 stands, 1 and 2 walks, 3 holds something up, 4 in the air, 5 hurt, 6 holds and walks, 7 climbs, 8 serves
  function frog(pose, u) {
    return A.unit('frog' + pose, 130, 160, u * 1.02, function (c) {
      var G = '#59c257', L = '#a6ea8e', DK = '#2f8a44', up = pose === 3 || pose === 6 || pose === 4, step = pose === 1 || pose === 6 ? 1 : pose === 2 ? -1 : 0, air = pose === 4 || pose === 7; c.translate(0, 22);
      // legs, with big feet
      if (air) { P(c, 'M-14 24 L-28 36 L-20 50 M14 24 L28 34 L24 50', null, INK, 15); P(c, 'M-14 24 L-28 36 L-20 50 M14 24 L28 34 L24 50', null, G, 9.5); O(c, -20, 52, 15, 6.5, DK, 0.5); O(c, 26, 52, 15, 6.5, DK, -0.3); }
      else { P(c, 'M-12 26 L' + (-14 - step * 8) + ' 47 M12 26 L' + (14 + step * 8) + ' 47', null, INK, 15); P(c, 'M-12 26 L' + (-14 - step * 8) + ' 47 M12 26 L' + (14 + step * 8) + ' 47', null, G, 9.5); O(c, -11 - step * 8, 51, 18, 7.5, INK); O(c, 18 + step * 8, 51, 18, 7.5, INK); O(c, -11 - step * 8, 50.5, 15.5, 5.5, DK); O(c, 18 + step * 8, 50.5, 15.5, 5.5, DK); }
      if (up) both(function (s) { P(c, 'M' + s * 21 + ' 0 Q' + s * 44 + ' -14 ' + s * 36 + ' -50', null, INK, 15); P(c, 'M' + s * 21 + ' 0 Q' + s * 44 + ' -14 ' + s * 36 + ' -50', null, G, 9.5); D(c, s * 36, -52, 8.5, L); });
      // body in a yellow boiler suit
      O(c, 0, 12, 29, 27, INK); O(c, 0, 12, 26, 24, G); O(c, 4, 6, 17, 17, L); P(c, 'M-26 12 Q-24 36 0 36 Q24 36 26 12 Q16 20 0 18 Q-16 20 -26 12Z', '#ffc52e', INK, 3); P(c, 'M-19 14 L-14 -6 M21 14 L19 -6', null, '#ffc52e', 7); R(c, -5, 21, 17, 11, 3, '#e8a010'); D(c, -17, 16, 3, '#fff'); D(c, 20, 16, 3, '#fff');
      if (!up && pose !== 8) { P(c, 'M-22 2 Q-38 12 -28 26 M23 2 Q38 10 33 24', null, INK, 14); P(c, 'M-22 2 Q-38 12 -28 26 M23 2 Q38 10 33 24', null, G, 8.5); }
      if (pose === 8) { P(c, 'M20 4 L46 -4', null, INK, 14); P(c, 'M20 4 L46 -4', null, G, 8.5); }
      // head
      both(function (s) { D(c, s * 18 + 2, -44, 17, INK); D(c, s * 18 + 2, -44, 14, G); }); O(c, 2, -24, 38, 25, INK); O(c, 2, -24, 35, 22, G); O(c, 6, -15, 27, 12, L);
      both(function (s) { var x = s * 18 + 4; D(c, x, -45, 11, '#fff'); if (pose === 5) P(c, 'M' + (x - 6) + ' -51 l12 12 M' + (x + 6) + ' -51 l-12 12', null, INK, 3.6); else { D(c, x + (up ? 0 : 3), -45 - (up ? 4 : 0), 6, INK); D(c, x + (up ? 2 : 5), -47 - (up ? 4 : 0), 2, '#fff'); } });
      if (pose === 5) O(c, 8, -16, 11, 9, INK); else if (up) { O(c, 8, -17, 12, 8, INK); O(c, 8, -13, 7, 3.6, '#ff7a8a'); } else P(c, 'M-16 -20 Q8 -4 30 -21', null, INK, 4); O(c, -16, -15, 6, 4, 'rgba(255,120,120,.5)'); O(c, 28, -14, 5, 4, 'rgba(255,120,120,.5)');
      // headset
      P(c, 'M-33 -30 Q-30 -66 2 -64', null, INK, 5); O(c, -33, -26, 7, 10, INK); P(c, 'M-32 -17 Q-22 -4 -8 -9', null, INK, 3.5); D(c, -7, -9, 4, '#ff5f86');
    });
  }
  function cup(u) { return A.unit('cup', 80, 60, u, function (c) { O(c, 0, 20, 34, 7, INK); O(c, 0, 18, 31, 5.4, '#fff'); P(c, 'M20 -4 q17 -2 13 9 q-5 8 -17 5', null, INK, 8); P(c, 'M20 -4 q17 -2 13 9 q-5 8 -17 5', null, '#ffd0e0', 4); P(c, 'M-24 -14 H24 Q22 18 0 18 Q-22 18 -24 -14Z', '#fff', INK, 3.5); P(c, 'M-20 -3 Q0 4 20 -3', null, '#ff7ab0', 5); O(c, 0, -14, 22, 5, '#b86a2c'); }); }

  // ---------- the diva on her crescent moon ----------
  // mood: 0 cross, 1 throwing, 2 singing, 3 sipping tea
  function diva(mood, u) {
    return A.unit('diva' + mood, 340, 300, u, function (c) {
      c.translate(0, 20); var S = '#a9a4c8', DK = '#7d779f', L = '#d3cee6', arm = mood === 1;
      P(c, 'M-118 -170 L-104 26 M118 -170 L104 26', null, '#e8c890', 6);
      P(c, 'M-138 -30 Q-120 108 0 110 Q120 108 138 -30 Q92 52 0 52 Q-92 52 -138 -30Z', lin(c, -30, 110, '#fff0b0', '#f0b030'), INK, 5); [[-86, 60], [-40, 84], [16, 88], [70, 72]].forEach(function (q) { star(c, q[0], q[1], 9, '#fff'); });
      // gown
      P(c, 'M-44 -14 Q-96 40 -88 66 Q-60 50 -46 74 Q-22 54 0 78 Q22 54 46 74 Q60 50 88 66 Q96 40 44 -14Z', lin(c, -14, 78, '#ff6fae', '#c42c78'), INK, 5); for (var i = 0; i < 9; i++) D(c, -60 + i * 15, 30 + (i % 2) * 18, 4, '#ffd9ec'); P(c, 'M-46 -6 Q0 24 46 -6 L40 -24 H-40Z', '#ff9ccb', INK, 4);
      // arms
      function hand(s, x, y, bend) { P(c, 'M' + s * 44 + ' -4 Q' + bend + ' ' + x + ' ' + y, null, INK, 27); P(c, 'M' + s * 44 + ' -4 Q' + bend + ' ' + x + ' ' + y, null, S, 20); D(c, x, y, 12, L); }
      if (mood === 3) hand(1, 54, -44, '92 -4'); else if (mood === 2) { hand(1, 96, -34, '86 2'); } else hand(1, 78, 30, '94 4'); if (arm) hand(-1, -92, -88, '-104 -24'); else if (mood === 2) hand(-1, -96, -34, '-86 2'); else hand(-1, -78, 30, '-94 4');
      // plaits behind, head, muzzle
      both(function (s) { [[58, -46], [64, -26], [66, -5], [64, 15]].forEach(function (q, i) { O(c, s * q[0], q[1], 13, 14, INK); O(c, s * q[0], q[1], 10, 11.5, i % 2 ? '#ffd24a' : '#ffe27a'); }); D(c, s * 63, 31, 8, '#ff4f6a'); });
      both(function (s) { D(c, s * 36, -108, 13, INK); D(c, s * 36, -108, 9.5, S); D(c, s * 36, -108, 5, '#ff9ccb'); }); O(c, 0, -76, 52, 42, INK); O(c, 0, -76, 48, 38, S); O(c, 0, -44, 60, 34, INK); O(c, 0, -44, 56, 30, L); both(function (s) { O(c, s * 20, -61, 6, 4.4, DK); });
      // eyes with lashes
      both(function (s) { if (mood >= 2) P(c, 'M' + (s * 20 - 11) + ' -84 q11 ' + (mood === 3 ? -13 : 10) + ' 22 0', null, INK, 5); else { O(c, s * 20, -86, 12, 13, '#fff'); D(c, s * 18 - 1, -83, 6.4, INK); P(c, 'M' + s * 5 + ' -92 L' + s * 34 + ' -103', null, INK, 6); } O(c, s * 20, -101, 13, 4.5, 'rgba(70,170,220,.8)'); P(c, 'M' + s * 31 + ' -89 l' + s * 9 + ' -6 M' + s * 32 + ' -83 l' + s * 10 + ' -1', null, INK, 3.5); O(c, s * 44, -54, 11, 7, 'rgba(255,90,130,.45)'); });
      if (mood === 3) { P(c, 'M-14 -34 q14 10 28 0', null, '#e02a5a', 7); A.at(c, 34, -40, 0.75, function () { O(c, 0, 20, 34, 7, '#fff'); P(c, 'M-24 -14 H24 Q22 18 0 18 Q-22 18 -24 -14Z', '#fff', INK, 4); P(c, 'M-20 -3 Q0 4 20 -3', null, '#ff7ab0', 5); }); }
      else { var o = mood === 2 ? [27, 24] : mood === 1 ? [22, 14] : [18, 6]; O(c, 0, -34, o[0] + 5, o[1] + 5, '#e02a5a'); O(c, 0, -34, o[0], o[1], '#5a1030'); if (mood) { O(c, 0, -34 + o[1] * 0.55, o[0] * 0.6, o[1] * 0.36, '#ff7a8a'); both(function (s) { R(c, s * 7 - 5, -34 - o[1] + 1, 10, 9, 3, '#fff'); }); } }
      // helmet with wings of gold
      both(function (s) { P(c, 'M' + s * 34 + ' -124 Q' + s * 66 + ' -128 ' + s * 72 + ' -166 Q' + s * 90 + ' -126 ' + s * 44 + ' -104Z', '#fff6dc', INK, 4.5); }); P(c, 'M-46 -102 Q-44 -146 0 -148 Q44 -146 46 -102 Q0 -118 -46 -102Z', lin(c, -148, -102, '#fff0b0', '#e8a52c'), INK, 5); P(c, 'M0 -148 V-112', null, '#c4801c', 7); D(c, 0, -151, 8, '#ff4f6a'); D(c, -25, -118, 4, '#fff'); D(c, 25, -118, 4, '#fff');
    });
  }

  // ---------- waves on sticks ----------
  function waves(k, w, u) { return K.pic('wave' + k, w + u * 2, u * 1.9, function (c) { var n = Math.ceil(w / u) + 3, s = '', i, col = ['#1a7f9c', '#22a0b4', '#4fc8cc'][k], top = u * 0.55; s = 'M0 ' + u * 2 + ' V' + top; for (i = 0; i < n; i++) s += ' Q' + (i + 0.35) * u + ' ' + (top - u * 0.1) + ' ' + (i + 0.55) * u + ' ' + (top - u * 0.42) + ' Q' + (i + 0.95) * u + ' ' + (top - u * 0.3) + ' ' + (i + 1) * u + ' ' + top; s += ' V' + u * 2 + 'Z'; P(c, s, col, '#0f4a64', 3); for (i = 0; i < n; i++) { P(c, 'M' + (i + 0.42) * u + ' ' + (top - u * 0.18) + ' q' + u * 0.28 + ' ' + -u * 0.22 + ' ' + u * 0.4 + ' ' + u * 0.1, null, '#fff', u * 0.075); P(c, 'M' + (i + 0.15) * u + ' ' + (top + u * 0.42) + ' q' + u * 0.22 + ' ' + -u * 0.14 + ' ' + u * 0.44 + ' 0', null, 'rgba(255,255,255,.35)', u * 0.05); } }); }
  function fish(u) { return A.unit('fish', 130, 130, u, function (c) { P(c, 'M0 10 V65', null, '#c4803a', 9); P(c, 'M-44 0 Q-10 -36 34 -4 L56 -26 V26 L34 4 Q-10 36 -44 0Z', '#ff8a4a', INK, 4); D(c, -22, -5, 7, '#fff'); D(c, -23, -4, 3.6, INK); P(c, 'M-2 -16 q12 16 0 32', null, '#fff', 5); }); }
  // A light from the flies: gold for something to catch, red for something to dodge
  function beam(bad) { return K.pic('beam' + bad, 120, 400, function (c) { var g = c.createLinearGradient(0, 0, 0, 400), q = bad ? '255,60,70' : '255,236,130'; g.addColorStop(0, 'rgba(' + q + ',.05)'); g.addColorStop(1, 'rgba(' + q + ',' + (bad ? 0.42 : 0.5) + ')'); P(c, 'M44 0 H76 L120 400 H0Z', g); }, 1); }
  function heart(size) { return K.pic('heart', size, size, function (c) { c.scale(size / 24, size / 24); P(c, 'M12 21 C2 14 1 9 3 6 C6 2 11 4 12 7 C13 4 18 2 21 6 C23 9 22 14 12 21Z', '#ff4f6a', '#fff', 1.6); }); }

  root.Draw = { ACTS: ACTS, cloth: cloth, house: house, drape: drape, viewer: viewer, ledge: ledge, apron: apron, balcony: balcony, thing: thing, note: note, rose: rose, frog: frog, cup: cup, diva: diva, waves: waves, fish: fish, beam: beam, heart: heart, INK: INK };
})(window);
