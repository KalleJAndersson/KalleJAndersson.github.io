/* Moles in Disguise: how everything looks. A walled kitchen garden with a tiled yard, the morning before the garden show. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, C = root.Critters, P = A.P, D = A.D, O = A.O, B = A.R, lin = A.lin, both = A.both, rnd = A.rnd, INK = C.INK;
  var FUR = { dog: '#f0c790', cat: '#f7a850', pig: '#ffb0c6', sheep: '#f3cfb0', owl: '#9a6d48', bear: '#b97848', duck: '#ffdc4e' }, COAT = { dog: ['#3f7fd8', '#2a559e'], cat: ['#f7a850', '#d9812a'], pig: ['#fff', '#d5dcec'], sheep: ['#b58ae0', '#8458b5'], owl: ['#3a3f78', '#252850'], bear: ['#4f8fb8', '#33678c'], duck: ['#ff8fb0', '#d95f88'] }, MOLE = '#6d5a86';
  function line(c, d, f, w) { P(c, d, f, INK, w || 4.6); }

  // ---------- the yard: places for the pots and the bench with the vegetables ----------
  function room(w, h) {
    var wide = w > h * 1.05, cols = wide ? 4 : 3, rows = 12 / cols, top = h < 620 && !wide ? 142 : wide ? Math.max(150, h * 0.23) : Math.max(168, h * 0.25), all = Math.min(w - 8, wide ? h * 1.32 : 560), cw = all / cols, ch = (h - top - 6) / rows, q = { w: w, h: h, wide: wide, cols: cols, rows: rows, top: top, cw: cw, ch: ch, size: Math.min(cw * 0.94, ch * 0.92), left: (w - all) / 2 };
    q.at = function (i) { var c = i % cols, r = Math.floor(i / cols); return { x: q.left + cw * (c + 0.5) + (wide ? (r % 2 ? 1 : -1) * cw * 0.1 : 0), y: top + ch * (r + 1) - q.size * (wide ? 0.52 : 0.47) }; };      // the middle of the rim of a pot
    q.spot = function (x, y) { var best = -1, bd = 1e9; for (var i = 0; i < 12; i++) { var p = q.at(i), dx = (x - p.x) / cw, dy = (y - (p.y - q.size * 0.14)) / ch, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } } return bd < 0.42 ? best : -1; };
    q.shelf = top - (wide ? 26 : 30); q.veg = Math.min(74, (q.shelf - 58) * 0.98); return q;
  }
  function leaf(c, x, y, r, a, f) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = f; c.beginPath(); c.moveTo(-r, 0); c.quadraticCurveTo(0, -r * 0.8, r, 0); c.quadraticCurveTo(0, r * 0.8, -r, 0); c.fill(); c.restore(); }
  function yard(c, q) {
    var w = q.w, h = q.h, wy = q.top - 16, i, r, g, bh = 13, bw = 30;
    c.fillStyle = lin(c, 0, 60, '#ffd2b8', '#ffb7a0'); c.fillRect(0, 0, w, h); c.fillStyle = '#8f3f3a'; c.fillRect(0, 26, w, wy - 26);
    for (r = 0; 26 + r * bh < wy; r++) for (i = -1; i * bw < w + bw; i++) { var t = rnd(r * 41 + i * 7); B(c, i * bw + (r % 2 ? bw / 2 : 0) + 1, 26 + r * bh + 1, bw - 2, bh - 2, 2, t < 0.2 ? '#d9795c' : t < 0.55 ? '#c9674f' : t < 0.85 ? '#bf5b48' : '#e08d6c'); }
    B(c, -4, 14, w + 8, 16, 3, '#8f5a50'); for (i = 0; i * 44 < w + 44; i++) B(c, i * 44 - 20, 12, 42, 14, 3, i % 2 ? '#f2d3b0' : '#e8c199');
    // pears trained along the wall
    var arms = w > 700 ? [w * 0.09, w * 0.24, w * 0.76, w * 0.91] : [w * 0.03, w * 0.97]; arms.forEach(function (x, n) { P(c, 'M' + x + ' ' + (wy + 6) + ' V34', null, '#6b4034', 7); for (r = 0; r < 4; r++) { var y = wy - 22 - r * Math.max(20, (wy - 60) / 4); both(function (s) { P(c, 'M' + x + ' ' + (y + 6) + ' Q' + (x + s * 14) + ' ' + y + ' ' + (x + s * 62) + ' ' + y, null, '#6b4034', 4.4); for (i = 0; i < 7; i++) leaf(c, x + s * (12 + i * 8), y + (i % 2 ? -6 : 6), 8, s * (0.5 + rnd(i + r)), i % 3 ? '#6aa356' : '#4c8a4e'); if (rnd(n * 5 + r + s) < 0.6) { var px = x + s * (28 + rnd(r + n) * 26); P(c, 'M' + px + ' ' + (y + 2) + ' q-3 7 -6 11 q-3 9 6 9 q9 0 6 -9 q-3 -4 -6 -11Z', '#ffe06a', '#8a5a2a', 1.6); } }); } });
    // the yard of terracotta tiles, a little lighter towards the player
    c.fillStyle = '#c79a94'; c.fillRect(0, wy, w, h - wy); var y0 = wy, th = Math.max(15, h * 0.028), k = 0, far = wy - h * 1.1;
    while (y0 < h) { var y1 = Math.min(h + 60, y0 + th), s0 = (y0 - far) / (h - far), s1 = (y1 - far) / (h - far), tw = Math.max(74, Math.min(120, w * 0.2)), n = Math.ceil(w / 2 / tw / s0) + 1; for (i = -n; i < n; i++) { t = rnd(k * 31 + i * 3 + 400); c.fillStyle = (i + k) & 1 ? (t < 0.5 ? '#ffeed4' : '#fbe5c6') : (t < 0.5 ? '#f0bfa8' : '#eab49e'); c.beginPath(); c.moveTo(w / 2 + i * tw * s0 + 1, y0 + 1); c.lineTo(w / 2 + (i + 1) * tw * s0 - 1, y0 + 1); c.lineTo(w / 2 + (i + 1) * tw * s1 - 1, y1 - 1); c.lineTo(w / 2 + i * tw * s1 + 1, y1 - 1); c.fill(); if (t > 0.94) { var fx = w / 2 + i * tw * s0; D(c, fx, y0, 4.4, '#7fae5c'); D(c, fx + 5, y0 + 1, 3.4, '#9cc873'); D(c, fx + 1, y0 - 3, 2, '#fff'); D(c, fx + 6, y0 - 2, 1.7, '#ffcf4a'); } } y0 = y1; th *= 1.13; k++; }
    g = c.createLinearGradient(0, wy, 0, wy + 26); g.addColorStop(0, 'rgba(90,20,50,.45)'); g.addColorStop(1, 'rgba(90,20,50,0)'); c.fillStyle = g; c.fillRect(0, wy, w, 26);
    if (w > 900) both(function (s) { side(c, w / 2 + s * (w / 2 + q.cw * q.cols * 0.5) * 0.5 + s * 14, h, s, wy); });
    g = c.createRadialGradient(w * 0.3, 0, 40, w * 0.3, 0, Math.hypot(w, h)); g.addColorStop(0, 'rgba(255,240,190,.4)'); g.addColorStop(0.45, 'rgba(255,220,170,0)'); g.addColorStop(1, 'rgba(90,20,70,.3)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    // the bench and the sign of the show
    var bw2 = Math.min(w - 26, 470), x0 = w / 2 - bw2 / 2, sy = q.shelf; B(c, x0 + 8, sy + 5, bw2 - 16, 24, 2, 'rgba(70,15,40,.35)'); [0.08, 0.92].forEach(function (f) { B(c, x0 + bw2 * f - 6, sy + 6, 12, 26, 2, INK); B(c, x0 + bw2 * f - 3.4, sy + 6, 6.8, 23, 1, '#a9673e'); }); B(c, x0 - 2, sy - 3, bw2 + 4, 15, 5, INK); B(c, x0, sy - 1, bw2, 10, 4, '#d9925a'); B(c, x0 + 3, sy, bw2 - 6, 3, 1.5, '#f2b97e');
  }
  // What stands beside the pots on a wide screen: a greenhouse and a scarecrow, a cart and tools.
  function side(c, x, h, s, wy) {
    c.save(); c.translate(x, wy); if (s < 0) { O(c, 0, 250, 120, 16, 'rgba(80,20,40,.25)'); line(c, 'M-104 246 V70 L0 -6 L104 70 V246Z', '#fff3dc', 6); [[-94, 80, 58], [-29, 80, 58], [36, 80, 58]].forEach(function (p) { B(c, p[0], p[1], p[2], 158, 3, lin(c, 80, 240, '#c4f0e4', '#7fc9bd')); }); P(c, 'M-88 68 L-29 26 V68Z M29 68 V26 L88 68Z M-20 68 V20 L0 8 L20 20 V68Z', '#c4f0e4'); for (var i = 0; i < 26; i++) { var px = -88 + rnd(i) * 176, py = 150 + rnd(i + 30) * 84; leaf(c, px, py, 13, rnd(i) * 6, i % 2 ? '#3f8f5f' : '#5fb06a'); if (i % 3 === 0) D(c, px, py, 6, '#ff5a4a'); } P(c, 'M-92 118 L-60 84 M40 200 L90 146', null, 'rgba(255,255,255,.7)', 5); P(c, 'M-32 246 V74 M32 246 V74 M-104 158 H104', null, '#fff3dc', 6); P(c, 'M-104 246 V70 L0 -6 L104 70 V246Z', null, INK, 5); }
    else { O(c, 0, 250, 110, 16, 'rgba(80,20,40,.25)'); P(c, 'M0 250 V40 M-86 96 H86', null, INK, 15); P(c, 'M0 250 V40 M-86 96 H86', null, '#a9673e', 8); line(c, 'M-62 78 H62 L70 108 L34 112 L40 182 H-40 L-34 112 L-70 108Z', '#4f8fb8', 5); P(c, 'M-20 128 h18 v18 h-18Z', '#ffcf4a', INK, 3); P(c, 'M12 86 V178 M-36 150 H36', null, 'rgba(255,255,255,.35)', 5); both(function (d) { for (i = 0; i < 5; i++) P(c, 'M' + d * 70 + ' 94 l' + d * (14 + i * 2) + ' ' + (i * 8 - 16), null, '#f2c35a', 5); }); C.ball(c, 0, 44, 32, 30, '#f7dca8'); both(function (d) { P(c, 'M' + (d * 12 - 5) + ' 35 l10 10 m0 -10 l-10 10', null, INK, 4); }); P(c, 'M-14 58 q14 8 28 0 M-7 57 v7 M0 59 v7 M7 57 v7', null, INK, 3); line(c, 'M-52 26 Q0 8 52 26 Q0 36 -52 26Z', '#e8b04a', 5); line(c, 'M-28 22 L-20 -14 Q0 -24 20 -14 L28 22 Q0 14 -28 22Z', '#f2c35a', 5); P(c, 'M-27 14 Q0 6 27 14', null, '#e0506a', 7); C.ball(c, 78, 76, 10, 8, '#4a4466'); C.ball(c, 88, 70, 6, 6, '#4a4466'); P(c, 'M93 70 l8 2 l-8 3Z', '#ffb52e', INK, 2); }
    c.restore();
  }

  // ---------- things to pop up behind; the rim is at y = 0 ----------
  var POTS = [0, 1, 2, 3, 1, 2, 3, 0, 2, 0, 1, 3];
  function pot(i, size, front) {
    var k = POTS[i]; return A.unit('pot' + k + front, 120, 130, size, function (c) {
      if (!front) { O(c, 0, 45, 50, 11, 'rgba(70,15,40,.28)'); O(c, 0, 0, 45, 11, INK); O(c, 0, 0, 42, 8.6, '#4a2436'); return; }
      if (k === 0) { line(c, 'M-40 6 L-30 44 Q0 54 30 44 L40 6Z', lin(c, 0, 48, '#f08a5a', '#c4553c')); P(c, 'M-34 24 Q0 34 34 24', null, '#ffd9a8', 5); for (var j = -2; j < 3; j++) D(c, j * 13, 37 - Math.abs(j), 3, '#ffd9a8'); line(c, 'M-46 -1 Q0 14 46 -1 V9 Q0 25 -46 9Z', '#f79c6a'); }
      if (k === 1) { line(c, 'M-42 0 Q-48 26 -36 46 Q0 56 36 46 Q48 26 42 0 Q0 15 -42 0Z', lin(c, 0, 50, '#5ab8b0', '#2f8088')); P(c, 'M-22 9 Q-26 30 -20 49 M0 12 V52 M22 9 Q26 30 20 49', null, 'rgba(20,50,70,.35)', 3); P(c, 'M-44 15 Q0 30 44 15 M-42 37 Q0 50 42 37', null, INK, 9); P(c, 'M-44 15 Q0 30 44 15 M-42 37 Q0 50 42 37', null, '#ffcf4a', 4.6); }
      if (k === 2) { line(c, 'M-41 0 L-32 46 Q0 55 32 46 L41 0 Q0 14 -41 0Z', lin(c, 0, 50, '#f0c06a', '#c98a3c')); c.save(); c.clip(new Path2D('M-41 0 L-32 46 Q0 55 32 46 L41 0 Q0 14 -41 0Z')); for (j = 0; j < 5; j++) for (var n = -5; n < 6; n++) P(c, 'M' + (n * 11 + (j % 2 ? 5 : 0) - 5) + ' ' + (13 + j * 9) + ' q5 -5 10 0', null, 'rgba(110,55,20,.5)', 3); c.restore(); P(c, 'M-43 0 Q0 16 43 0', null, INK, 11); P(c, 'M-43 0 Q0 16 43 0', null, '#ffd98a', 6); }
      if (k === 3) { line(c, 'M-42 4 Q-54 30 -34 46 Q0 58 34 46 Q54 30 42 4 Q0 18 -42 4Z', lin(c, 0, 52, '#c4dc7a', '#6fa352')); P(c, 'M0 12 V52 M0 30 Q-20 22 -34 28 M0 30 Q20 22 34 28 M0 44 Q-14 38 -28 42 M0 44 Q14 38 28 42', null, '#eef8c4', 3); both(function (s) { line(c, 'M' + s * 44 + ' 0 Q' + s * 62 + ' 20 ' + s * 36 + ' 40 Q' + s * 30 + ' 20 ' + s * 22 + ' 10Z', '#8fc062', 4); }); line(c, 'M-46 0 Q-36 12 -24 5 Q-12 18 0 9 Q12 18 24 5 Q36 12 46 0 Q30 26 0 24 Q-30 26 -46 0Z', '#dcec9a', 4); }
    });
  }

  // ---------- who pops up; the rim at y = 0, the head about 46 above it ----------
  var HAT = {
    dog: function (c) { line(c, 'M-30 -20 Q-34 -44 0 -46 Q34 -44 30 -20 Q0 -30 -30 -20Z', '#3f7fd8'); line(c, 'M-31 -20 Q0 -34 31 -20 Q0 -8 -31 -20Z', '#25365e', 4); B(c, -10, -41, 20, 13, 2, '#fff'); P(c, 'M-10 -41 L0 -33 L10 -41', null, '#d9534a', 2.6); },
    cat: function (c) { P(c, 'M-3 -34 L-22 -46 V-24Z M3 -34 L22 -46 V-24Z', '#ff5a7a', INK, 4); C.ball(c, 0, -34, 5.5, 5.5, '#ffcf4a'); },
    pig: function (c) { line(c, 'M-22 -24 V-38 Q-38 -44 -30 -56 Q-22 -66 -10 -60 Q0 -72 12 -61 Q26 -66 31 -54 Q36 -43 22 -38 V-24 Q0 -32 -22 -24Z', '#fff'); P(c, 'M-10 -36 V-46 M2 -36 V-48 M13 -36 V-45', null, '#c9d2e4', 3); },
    sheep: function (c) { C.ball(c, 0, -40, 13, 11, '#fff8ea'); P(c, 'M-14 -33 L18 -48', null, INK, 5); P(c, 'M-14 -33 L18 -48', null, '#5ad1c4', 2.4); both(function (s) { c.strokeStyle = INK; c.lineWidth = 3; c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(s * 12, 4, 10, 0, 7); c.fill(); c.stroke(); }); P(c, 'M-3 3 Q0 0 3 3', null, INK, 3); },
    owl: function (c) { line(c, 'M-34 -26 Q-40 -46 0 -50 Q40 -46 34 -26 Q0 -36 -34 -26Z', '#3a3f78'); line(c, 'M-28 -25 Q0 -36 28 -25 Q0 -12 -28 -25Z', '#1f2140', 4); P(c, 'M0 -46 l3 6 6.4 .6 -4.8 4.4 1.4 6.4 -6 -3.4 -6 3.4 1.4 -6.4 -4.8 -4.4 6.4 -.6Z', '#ffcf4a', INK, 2); },
    bear: function (c) { line(c, 'M-50 -18 Q0 -36 50 -18 Q0 -4 -50 -18Z', '#e8b04a'); line(c, 'M-26 -23 L-19 -48 Q0 -56 19 -48 L26 -23 Q0 -32 -26 -23Z', '#f2c35a'); P(c, 'M-25 -28 Q0 -37 25 -28', null, '#e0506a', 6); },
    duck: function (c) { line(c, 'M-44 -20 Q0 -36 44 -20 Q0 -6 -44 -20Z', '#ff8fb0'); line(c, 'M-24 -24 Q-20 -50 0 -50 Q20 -50 24 -24 Q0 -33 -24 -24Z', '#ffb3ca'); for (var i = 0; i < 5; i++) D(c, 15 + Math.cos(i * 1.257) * 6, -31 + Math.sin(i * 1.257) * 6, 4.6, '#fff'); D(c, 15, -31, 4, '#ffcf4a'); }
  };
  function stache(c, y) { line(c, 'M0 ' + y + ' Q-8 ' + (y - 6) + ' -16 ' + (y + 1) + ' Q-22 ' + (y + 6) + ' -27 ' + (y - 1) + ' Q-24 ' + (y + 13) + ' -12 ' + (y + 10) + ' Q-3 ' + (y + 9) + ' 0 ' + (y + 5) + ' Q3 ' + (y + 9) + ' 12 ' + (y + 10) + ' Q24 ' + (y + 13) + ' 27 ' + (y - 1) + ' Q22 ' + (y + 6) + ' 16 ' + (y + 1) + ' Q8 ' + (y - 6) + ' 0 ' + y + 'Z', '#3a2420', 3); }
  function carrot(c, x, y, a, k) { c.save(); c.translate(x, y); c.rotate(a); c.scale(k, k); P(c, 'M0 -12 Q-12 -20 -10 -32 M0 -12 Q0 -26 2 -36 M0 -12 Q12 -20 12 -30', null, INK, 8); P(c, 'M0 -12 Q-12 -20 -10 -32 M0 -12 Q0 -26 2 -36 M0 -12 Q12 -20 12 -30', null, '#6fbf5a', 4.4); line(c, 'M-11 -11 Q0 -18 11 -11 Q10 14 0 30 Q-10 14 -11 -11Z', '#ff8a2e', 4.4); P(c, 'M-8 -2 h7 M8 6 h-7', null, '#d9601a', 2.4); c.restore(); }
  function paws(c, kind, claws) { both(function (s) { if (claws) { O(c, s * 30, 0, 12.5, 9.5, INK); O(c, s * 30, 0, 10, 7, '#ff9db4'); for (var i = -1; i < 2; i++) P(c, 'M' + (s * 30 + i * 7) + ' 3 l' + i * 1.5 + ' 9', null, INK, 6.6); for (i = -1; i < 2; i++) P(c, 'M' + (s * 30 + i * 7) + ' 3 l' + i * 1.5 + ' 9', null, '#fff3dc', 3.2); } else { O(c, s * 30, 1, 11, 8.4, INK); O(c, s * 30, 0.4, 8.6, 6, FUR[kind]); } }); }
  // state: '' up, 'hit' bopped, 'away' a mole that has got a vegetable, 'glow' a mole seen through the magnifying glass
  function who(o, size, state) {
    var tells = o.tells.join(), helm = o.pot && o.hp > 1 && !state; return A.unit('who' + o.kind + (o.mole ? 'm' + o.q + tells : '') + state + (helm ? 'p' : ''), 150, 210, size, function (c) {
      var k = o.kind, q = COAT[k], mole = o.mole, bare = mole && (state === 'hit' || state === 'away'); c.translate(0, 30);
      line(c, 'M-30 34 Q-36 -8 0 -10 Q36 -8 30 34Z', lin(c, -10, 34, q[0], q[1]));
      if (k === 'pig') { P(c, 'M-12 -4 V30 M12 -4 V30', null, '#ff7a5c', 5); } if (k === 'bear') both(function (s) { P(c, 'M' + s * 16 + ' -6 V24', null, '#ffcf4a', 6); }); if (k === 'owl') [4, 16].forEach(function (y) { D(c, 0, y, 3, '#ffcf4a'); }); if (k === 'dog') P(c, 'M-20 -2 L18 26', null, '#8f5530', 7); if (k === 'duck') [[-14, 6], [10, 3], [0, 18], [18, 18]].forEach(function (p) { D(c, p[0], p[1], 3.6, '#fff'); });
      if (!bare && tells.indexOf('loot') >= 0) carrot(c, 40, -14, 0.5, 0.82);
      c.save(); c.translate(0, -42); if (state === 'hit') c.rotate(0.1); c.scale(0.84, 0.84);
      if (bare) { C.head(c, 'mole', state === 'hit' ? 'dizzy' : ''); if (state === 'hit') { for (var i = 0; i < 3; i++) { var a = i * 2.1 + 0.4; star(c, Math.cos(a) * 34, -40 + Math.sin(a) * 9, 9); } } }
      else if (mole && o.q === 0) { C.head(c, 'mole', ''); if (k !== 'sheep') stache(c, 17); HAT[k](c); }
      else if (mole && o.q === 1) { C.head(c, 'mole', ''); P(c, 'M-38 -6 L-24 2 M38 -6 L24 2', null, '#fff', 3); c.save(); c.translate(-3, 1); c.rotate(-0.09); c.scale(0.7, 0.7); C.ball(c, 0, 4, 44, 41, '#fff'); C.head(c, k, ''); c.restore(); C.ball(c, 0, 11, 9, 7, '#ff7fa0'); O(c, -3, 9, 3, 1.6, '#fff'); HAT[k](c); }
      else {
        if (tells.indexOf('chin') >= 0) { O(c, 13, 14, 33, 31, INK); O(c, 13, 14, 30, 28, MOLE); P(c, 'M20 38 l3 7 M30 33 l6 6', null, INK, 3); }
        if (k === 'sheep' || k !== 'cat') C.head(c, k, !mole && state === 'hit' ? 'cross' : ''); else C.head(c, 'cat', !mole && state === 'hit' ? 'cross' : ''); HAT[k](c);
        if (tells.indexOf('teeth') >= 0) { var ty = k === 'duck' ? 23 : k === 'owl' ? 19 : 26; P(c, 'M-7.5 ' + ty + ' h7 v11 h-7Z M0.5 ' + ty + ' h7 v11 h-7Z', '#fff', INK, 2.6); }
        if (tells.indexOf('nose') >= 0) { var ny = k === 'owl' || k === 'duck' ? 9 : 12; C.ball(c, 0, ny, 13, 10, '#ff7fa0'); O(c, -4, ny - 3.6, 4.4, 2.4, 'rgba(255,255,255,.85)', -0.3); P(c, 'M-15 ' + (ny + 5) + ' l-19 1 M15 ' + (ny + 5) + ' l19 1', null, INK, 2.4); }
      }
      if (!mole && state === 'hit') { C.ball(c, 14, -33, 10, 8, '#ff9d8a'); P(c, 'M7 -36 l14 6 M8 -29 l12 -7', null, '#fff', 3); }
      if (helm) { line(c, 'M-34 -14 L-25 -56 H25 L34 -14 Q0 -4 -34 -14Z', lin(c, -56, -10, '#f08a5a', '#c4553c'), 5); line(c, 'M-40 -21 Q0 -8 40 -21 V-10 Q0 4 -40 -10Z', '#f79c6a', 5); P(c, 'M-16 -48 L-20 -26', null, 'rgba(255,255,255,.5)', 5); }
      c.restore();
      if (state === 'away') { carrot(c, 32, -30, 0.35, 1); O(c, 30, -8, 9, 8, INK); O(c, 30, -8, 6.6, 5.6, '#ff9db4'); }
    });
  }
  function hands(o, size) { var claws = o.mole && (o.q < 2 || o.tells.indexOf('claws') >= 0); return A.unit('hands' + (claws ? 'c' : o.kind), 110, 44, size, function (c) { paws(c, o.kind, claws); }); }
  function star(c, x, y, r) { var d = 'M', i; for (i = 0; i < 10; i++) { var a = i * 0.6283 - 1.5708, q = i % 2 ? r * 0.45 : r; d += (i ? 'L' : '') + (x + Math.cos(a) * q) + ' ' + (y + Math.sin(a) * q); } P(c, d + 'Z', '#ffd75e', INK, 2.6); }
  function boss(size, state) {
    return A.unit('boss' + state, 180, 230, size, function (c) {
      c.translate(0, 34); line(c, 'M-42 34 Q-50 -12 0 -14 Q50 -12 42 34Z', lin(c, -14, 34, '#3d3558', '#262040')); for (var i = -3; i < 4; i++) P(c, 'M' + i * 11 + ' -6 V34', null, 'rgba(255,255,255,.28)', 2); line(c, 'M-14 -13 L0 22 L14 -13Z', '#fff', 4); line(c, 'M-5 -10 h10 l3 24 l-8 8 l-8 -8Z', '#e0405a', 3.4); D(c, -28, 6, 7, INK); D(c, -28, 6, 5, '#ff5a7a');
      c.save(); c.translate(0, -48); c.scale(1.04, 1.04); C.head(c, 'mole', state ? 'dizzy' : ''); if (!state) both(function (s) { P(c, 'M' + s * 25 + ' -15 L' + s * 7 + ' -8', null, INK, 5); }); stache(c, 18); c.save(); c.rotate(state ? 0.3 : -0.07); line(c, 'M-52 -20 Q0 -38 52 -20 Q0 -6 -52 -20Z', '#4a4070', 5); line(c, 'M-29 -24 L-25 -52 Q-10 -46 0 -54 Q12 -46 25 -52 L29 -24 Q0 -34 -29 -24Z', '#5d5290', 5); P(c, 'M-28 -28 Q0 -38 28 -28', null, '#ffcf4a', 6); c.restore(); if (state) [0, 1, 2].forEach(function (i) { star(c, Math.cos(i * 2.1) * 44, -50 + Math.sin(i * 2.1) * 9, 10); }); c.restore();
    });
  }

  // ---------- the prize vegetables ----------
  function veg(i, size) {
    return A.unit('veg' + i, 110, 110, size, function (c) {
      function eyes(y, d) { C.eyes(c, d || 10, y, '', 4.2); P(c, 'M-6 ' + (y + 9) + ' q6 6 12 0', null, INK, 3); both(function (s) { O(c, s * ((d || 10) + 9), y + 7, 4.6, 3, 'rgba(255,80,90,.4)'); }); }
      if (i === 0) { P(c, 'M0 -24 Q-2 -40 10 -44', null, INK, 12); P(c, 'M0 -24 Q-2 -40 10 -44', null, '#5a8f4a', 6.4); both(function (s) { line(c, 'M' + s * 8 + ' -24 Q' + s * 50 + ' -34 ' + s * 48 + ' 10 Q' + s * 44 + ' 48 ' + s * 10 + ' 44Z', '#f07f2c'); }); line(c, 'M0 -27 Q24 -26 24 10 Q22 46 0 46 Q-22 46 -24 10 Q-24 -26 0 -27Z', '#ff9a3e'); P(c, 'M-34 -12 Q-40 8 -34 26 M34 -12 Q40 8 34 26', null, 'rgba(160,60,10,.4)', 4); eyes(8); }
      if (i === 1) { [[-14, -34, -0.5], [0, -40, 0], [14, -34, 0.5]].forEach(function (p) { c.save(); c.translate(0, -12); c.rotate(p[2]); line(c, 'M0 0 Q-14 -18 0 -38 Q14 -18 0 0Z', '#6fbf5a', 4); c.restore(); }); line(c, 'M-30 -10 Q0 -26 30 -10 Q30 24 0 52 Q-30 24 -30 -10Z', lin(c, -14, 50, '#d9407a', '#a02860')); P(c, 'M-20 24 h12 M20 30 h-10', null, 'rgba(255,255,255,.4)', 3); eyes(4); }
      if (i === 2) { C.ball(c, 0, 12, 42, 34, '#f2483e'); O(c, -18, -6, 10, 6, 'rgba(255,255,255,.6)', -0.5); line(c, 'M0 -20 L-20 -30 L-10 -14 L-26 -8 L-6 -8 L0 4 L6 -8 L26 -8 L10 -14 L20 -30Z', '#5fae52', 4); eyes(16); }
      if (i === 3) { c.save(); c.rotate(0.12); line(c, 'M-16 -26 Q0 -40 16 -26 Q30 -14 24 16 Q26 48 0 48 Q-26 48 -24 16 Q-30 -14 -16 -26Z', lin(c, -30, 48, '#8a5ad0', '#5a3498')); O(c, -13, -4, 4, 16, 'rgba(255,255,255,.4)', 0.1); line(c, 'M-18 -22 Q-8 -46 4 -44 Q0 -36 6 -32 Q18 -30 18 -20 Q6 -26 0 -16 Q-6 -26 -18 -22Z', '#6fbf5a', 4); eyes(16); c.restore(); }
      if (i === 4) { c.save(); c.scale(1.35, 1.35); c.translate(0, 2); carrot(c, 0, 0, 0, 1.12); C.eyes(c, 5, -6, '', 2.8); P(c, 'M-3 0 q3 3 6 0', null, INK, 2); c.restore(); }
    });
  }
  function rosette(size, n) { return A.unit('ros' + n, 60, 70, size, function (c) { line(c, 'M-8 6 L-13 30 L-4 24 L2 30 L2 6Z M8 6 L13 30 L4 24 L-2 30Z', '#e0405a', 3); for (var i = 0; i < 10; i++) D(c, Math.cos(i * 0.628) * 13, -4 + Math.sin(i * 0.628) * 13, 6, INK); for (i = 0; i < 10; i++) D(c, Math.cos(i * 0.628) * 13, -4 + Math.sin(i * 0.628) * 13, 4, '#ff6a7e'); D(c, 0, -4, 11, '#fff3dc'); c.fillStyle = INK; c.font = '900 14px ' + A.FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('1', 0, -3.4); }); }
  function mound(size, n) { return A.unit('mound' + n, 110, 60, size, function (c) { O(c, 0, 16, 38, 9, 'rgba(80,20,40,.3)'); c.save(); [[-24, 4, -0.35], [0, -6, 0.08], [24, 4, 0.4]].forEach(function (p, i) { c.save(); c.translate(p[0], p[1] + (n + i) % 2 * 2); c.rotate(p[2]); B(c, -16, -9, 32, 18, 4, INK); B(c, -13.4, -6.6, 26.8, 13.2, 3, i % 2 ? '#ffc09a' : '#f7a985'); c.restore(); }); [[-34, 12, 6], [-13, 14, 7], [11, 14, 7], [33, 12, 6]].forEach(function (p) { D(c, p[0], p[1], p[2] + 2, INK); D(c, p[0], p[1], p[2], '#8a5238'); }); c.restore(); }); }
  function mallet(size) { return A.unit('mallet', 130, 130, size, function (c) { P(c, 'M8 8 L52 52', null, INK, 15); P(c, 'M8 8 L52 52', null, '#d9a066', 8); P(c, 'M34 34 L52 52', null, '#e0405a', 8); c.save(); c.rotate(0.785); line(c, 'M-20 -36 H20 V8 H-20Z', lin(c, -36, 8, '#ff8a9a', '#e0405a'), 5); line(c, 'M-26 -46 H26 V-32 H-26Z', '#ffcf4a', 5); line(c, 'M-26 2 H26 V16 H-26Z', '#ffcf4a', 5); O(c, -10, -20, 3, 9, 'rgba(255,255,255,.6)'); c.restore(); }); }
  function lens(size, part, on) { return A.unit('lens' + part + on, 90, 90, size, function (c) { P(c, 'M16 16 L34 34', null, INK, 16); P(c, 'M16 16 L34 34', null, '#d9a066', 9); D(c, -6, -6, 29, INK); D(c, -6, -6, 25, '#fff3dc'); D(c, -6, -6, 20, '#4a5a78'); if (part) { c.fillStyle = on ? '#ff7fa0' : '#8fe0d0'; c.save(); c.beginPath(); c.arc(-6, -6, 20, 0, 7); c.clip(); c.fillRect(-26, 14 - 40 * part / 6, 40, 42); c.restore(); } O(c, -14, -15, 7, 4, 'rgba(255,255,255,.75)', -0.6); }); }
  function hat(kind, size) { return A.unit('hat' + kind, 110, 110, size, function (c) { c.translate(0, 34); HAT[kind](c); }); }
  function ring(size, good) { return A.unit('ring' + good, 130, 130, size, function (c) { A.ring(c, 0, 0, 54, INK, 11); A.ring(c, 0, 0, 54, good ? '#7dffa8' : '#ff5a7a', 6); }); }

  root.Draw = { room: room, yard: yard, pot: pot, who: who, hands: hands, boss: boss, veg: veg, rosette: rosette, mound: mound, mallet: mallet, lens: lens, hat: hat, ring: ring, carrot: carrot };
})(window);
