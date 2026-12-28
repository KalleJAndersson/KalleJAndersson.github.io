/* Brass Dismissed: how everything looks. An old theatre in teal, gold and coral; the hall is painted once, everybody in it is a ready-made picture. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, C = root.Critters, P = A.P, D = A.D, O = A.O, B = A.R, lin = A.lin, both = A.both, INK = C.INK, GOLD = '#ffc94a', DEEP = '#d08a1e';
  var LOOK = { trumpet: ['fox', '#e8404e', '#a8213a'], drum: ['panda', '#3f86e8', '#2456b0'], tuba: ['pig', '#3fae6a', '#23784a'], cymbal: ['raccoon', '#9a62dc', '#6537a6'], trombone: ['dog', '#ff8f33', '#c65a14'], flute: ['frog', '#ff7fae', '#cc4480'] };
  function line(c, d, f, w) { P(c, d, f, INK, w || 5); }
  function tube(c, d, w, col, hi) { P(c, d, null, INK, w + 6); P(c, d, null, col || '#f2b52e', w); P(c, d, null, hi || '#ffe58a', w * 0.35); }

  // ---------- where things are: lane and row on a staircase that gets wider towards the player ----------
  function room(w, h) {
    var short = h < 620, y0 = short ? h * 0.265 : Math.max(168, h * 0.25), y1 = h - (short ? 112 : Math.min(190, h * 0.24)), lane = Math.min(w * 0.192, (y1 - y0) * 0.26), q = { w: w, h: h, cx: w / 2, y0: y0, y1: y1, lane: lane, size: Math.min(lane * 1.12, (y1 - y0) * 0.2) };
    q.at = function (l, r) { var u = r / 9, k = 0.68 + 0.32 * u; return { x: q.cx + (l - 2) * lane * k, y: y0 + (y1 - y0) * (u * 0.82 + u * u * 0.18), k: k }; };
    q.pad = function (l) { return { x: q.cx + (l - 2) * lane * 1.02, y: y1 + (h - y1) * 0.2 }; };
    q.laneAt = function (x) { return Math.max(0, Math.min(4, Math.round((x - q.cx) / (lane * 0.95) + 2))); };
    return q;
  }

  // ---------- the hall ----------
  function fan(c, x, y, r, a) { c.save(); c.globalAlpha = a; for (var i = 0; i < 5; i++) { c.strokeStyle = GOLD; c.lineWidth = 1.4; c.beginPath(); c.arc(x, y, r * (1 - i * 0.2), Math.PI, 0); c.stroke(); } for (i = 1; i < 6; i++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(Math.PI + i * 0.5236) * r, y + Math.sin(Math.PI + i * 0.5236) * r); c.stroke(); } c.restore(); }
  function hall(c, q) {
    var w = q.w, h = q.h, i, r, top = q.at(2, -0.6), cx = q.cx, L = q.lane, g, door = Math.min(L * 1.75, w * 0.3), dh = Math.min(top.y - 6, door * 1.25);
    c.fillStyle = lin(c, 0, h, '#0a4a55', '#0f6a70', '#0c4650'); c.fillRect(0, 0, w, h);
    var s = Math.max(34, Math.min(60, w * 0.09)); for (r = 0; r * s * 0.5 < h; r++) for (i = -1; i * s < w + s; i++) fan(c, i * s + (r % 2 ? s / 2 : 0), r * s * 0.5, s * 0.5, 0.13);
    // rays behind the door
    c.save(); c.beginPath(); c.rect(0, 0, w, top.y + 4); c.clip(); var R = Math.max(w * 0.5, top.y * 1.15); for (i = 0; i < 26; i++) { var a = Math.PI + (i + 0.5) / 26 * Math.PI - Math.PI / 52, b = a + Math.PI / 26; if (i % 2) continue; g = c.createRadialGradient(cx, top.y, door * 0.4, cx, top.y, R); g.addColorStop(0, 'rgba(255,201,74,.75)'); g.addColorStop(1, 'rgba(255,201,74,.05)'); c.fillStyle = g; c.beginPath(); c.moveTo(cx, top.y); c.lineTo(cx + Math.cos(a) * R * 1.3, top.y + Math.sin(a) * R * 1.3); c.lineTo(cx + Math.cos(b) * R * 1.3, top.y + Math.sin(b) * R * 1.3); c.fill(); } c.restore();
    // columns and lamps where there is room
    var edge = L * 2.5 * 1.02 + L * 0.42, col = Math.min(74, L * 0.8), xs = []; for (i = 0; cx + edge + col * 1.2 + i * col * 3.4 < w + col; i++) xs.push(cx + edge + col * 1.1 + i * col * 3.4);
    both(function (d) { xs.forEach(function (x0, n) {
      var x = cx + (x0 - cx) * d; B(c, x - col / 2, 0, col, h, 0, lin(c, 0, h, '#f9e2bd', '#e9b98f', '#a86a63')); for (var k = -1; k < 2; k++) B(c, x + k * col * 0.27 - col * 0.05, 0, col * 0.1, h, 0, 'rgba(120,50,60,.22)'); B(c, x - col * 0.68, h * 0.12, col * 1.36, col * 0.2, 4, GOLD); B(c, x - col * 0.6, h * 0.12 + col * 0.2, col * 1.2, col * 0.12, 3, DEEP); B(c, x - col * 0.7, h - col * 1.1, col * 1.4, col * 1.2, 4, '#f2cda2'); B(c, x - col * 0.7, h - col * 1.1, col * 1.4, col * 0.16, 3, GOLD);
      var y = h * 0.36; g = c.createRadialGradient(x, y, 2, x, y, col * 1.9); g.addColorStop(0, 'rgba(255,240,190,.75)'); g.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g; c.fillRect(x - col * 2, y - col * 2, col * 4, col * 4); P(c, 'M' + (x - col * 0.3) + ' ' + (y + col * 0.36) + ' L' + x + ' ' + (y + col * 0.95) + ' L' + (x + col * 0.3) + ' ' + (y + col * 0.36) + 'Z', GOLD, DEEP, 2); D(c, x, y, col * 0.42, '#fff6d8'); A.ring(c, x, y, col * 0.42, DEEP, 3);
      if (n % 2 === 0 && x0 + col * 1.7 < w + col) mask(c, cx + (x0 + col * 1.7 - cx) * d, h * 0.42, col * 0.017, n + (d > 0)); }); });
    // the door the band comes from
    c.fillStyle = DEEP; arch(c, cx, top.y + 6, door + 22, dh + 14); c.fill(); c.fillStyle = GOLD; arch(c, cx, top.y + 6, door + 14, dh + 9); c.fill(); c.fillStyle = lin(c, top.y - dh, top.y, '#471233', '#6e1a3e', '#2a0c26'); arch(c, cx, top.y + 6, door, dh); c.fill();
    c.save(); arch(c, cx, top.y + 6, door, dh); c.clip(); both(function (d) { for (i = 0; i < 4; i++) { var x = cx + d * (door / 2 - i * door * 0.07); P(c, 'M' + x + ' ' + (top.y - dh - 5) + ' Q' + (x - d * door * (0.2 - i * 0.03)) + ' ' + (top.y - dh * 0.5) + ' ' + (x + d * door * 0.02) + ' ' + (top.y + 8) + ' H' + (cx + d * door) + ' V' + (top.y - dh - 5) + 'Z', ['#a82545', '#d63b55', '#f0596a', '#d63b55'][i]); } }); g = c.createRadialGradient(cx, top.y, 0, cx, top.y, door * 0.5); g.addColorStop(0, 'rgba(255,220,140,.65)'); g.addColorStop(1, 'rgba(255,220,140,0)'); c.fillStyle = g; c.fillRect(cx - door, top.y - door, door * 2, door * 2); c.restore();
    stairs(c, q); floor(c, q);
    g = c.createRadialGradient(cx, h * 0.5, Math.min(w, h) * 0.45, cx, h * 0.5, Math.hypot(w, h) * 0.62); g.addColorStop(0, 'rgba(8,20,40,0)'); g.addColorStop(1, 'rgba(8,20,40,.55)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
  function arch(c, x, y, w, h) { var r = w / 2; c.beginPath(); c.moveTo(x - r, y); c.lineTo(x - r, y - h + r); c.arc(x, y - h + r, r, Math.PI, 0); c.lineTo(x + r, y); c.closePath(); }
  function mask(c, x, y, k, sad) { c.save(); c.translate(x, y); c.scale(k, k); c.rotate(sad ? 0.12 : -0.12); line(c, 'M-34 -34 Q0 -22 34 -34 Q40 20 0 42 Q-40 20 -34 -34Z', lin(c, -34, 42, '#ffe08a', '#e8a534'), 4); both(function (s) { P(c, 'M' + (s * 15 - 8) + ' ' + (sad ? -6 : -9) + ' q8 ' + (sad ? 8 : -8) + ' 16 0 q-8 6 -16 0Z', INK); }); P(c, sad ? 'M-15 22 Q0 6 15 22 Q0 14 -15 22Z' : 'M-17 10 Q0 32 17 10 Q0 18 -17 10Z', INK); c.restore(); }
  function stairs(c, q) {
    var r, i, L = q.lane, cx = q.cx, half = 2.5, side = 0.34;
    for (r = -1; r < 9; r++) {
      var a = q.at(2, r + 0.42), b = q.at(2, r + 1.42), wa = L * a.k, wb = L * b.k, th = (b.y - a.y) * 0.56, x0 = half + side, y = a.y, m = y + th;
      if (r < 0) { y = q.at(2, -0.6).y; m = b.y - (b.y - a.y) * 0.44; }
      quad(c, cx, wa * x0, y, (wa + (wb - wa) * 0.56) * x0, m, lin(c, y, m, '#fff3da', '#f6dcb4')); quad(c, cx, wb * x0, m, wb * x0, b.y, lin(c, m, b.y, '#c98f78', '#96566a'));
      // the runner: five strips, so a lane is easy to follow
      for (i = 0; i < 5; i++) { var l = i - 2.5, wm = wa + (wb - wa) * 0.56; strip(c, cx + l * wa, cx + (l + 1) * wa, y, cx + l * wm, cx + (l + 1) * wm, m, i % 2 ? '#ff7d6e' : '#f4626a'); strip(c, cx + l * wb, cx + (l + 1) * wb, m, cx + l * wb, cx + (l + 1) * wb, b.y, i % 2 ? '#b93b56' : '#a42f52'); }
      both(function (s) { strip(c, cx + s * wa * 2.5, cx + s * wa * 2.56, y, cx + s * wb * 2.5, cx + s * wb * 2.56, m, GOLD); strip(c, cx + s * wb * 2.5, cx + s * wb * 2.56, m, cx + s * wb * 2.5, cx + s * wb * 2.56, b.y, DEEP); });
      B(c, cx - wb * x0, m - 1.5, wb * x0 * 2, 3, 1.5, '#ffe9b0');
    }
    both(function (s) {      // the banisters
      var a = q.at(2, -0.6), b = q.at(2, 9.2), x1 = cx + s * L * a.k * 2.88, x2 = cx + s * L * b.k * 2.9, i, t, up = L * 0.5;
      for (i = 0; i <= 14; i++) { t = i / 14; var x = x1 + (x2 - x1) * t, y = a.y + (b.y - a.y) * (t * 0.86 + t * t * 0.14), k = 0.7 + 0.3 * t; B(c, x - 2.6 * k, y - up * k, 5.2 * k, up * k, 2, DEEP); D(c, x, y - up * k * 0.5, 4.4 * k, GOLD); }
      P(c, 'M' + x1 + ' ' + (a.y - up * 0.7) + ' Q' + (x1 + (x2 - x1) * 0.5) + ' ' + (a.y + (b.y - a.y) * 0.46 - up * 0.86) + ' ' + x2 + ' ' + (b.y - up), null, '#7a3a2e', L * 0.14); P(c, 'M' + x1 + ' ' + (a.y - up * 0.7 - 2) + ' Q' + (x1 + (x2 - x1) * 0.5) + ' ' + (a.y + (b.y - a.y) * 0.46 - up * 0.86 - 2) + ' ' + x2 + ' ' + (b.y - up - 2), null, '#c9764a', L * 0.05);
      B(c, x2 - L * 0.13, b.y - up * 1.25, L * 0.26, up * 1.35, 4, lin(c, b.y - up, b.y, '#f9d9a6', '#c4896a')); D(c, x2, b.y - up * 1.42, L * 0.16, DEEP); D(c, x2 - 1, b.y - up * 1.44, L * 0.135, '#ffe08a'); });
  }
  function quad(c, x, w0, y0, w1, y1, f) { strip(c, x - w0, x + w0, y0, x - w1, x + w1, y1, f); }
  function strip(c, a, b, y0, d, e, y1, f) { c.fillStyle = f; c.beginPath(); c.moveTo(a, y0); c.lineTo(b, y0); c.lineTo(e, y1); c.lineTo(d, y1); c.fill(); }
  function floor(c, q) {
    var y = q.at(2, 9.42).y, w = q.w, h = q.h, i, r; c.fillStyle = lin(c, y, h, '#174f5c', '#0b2f3e'); c.fillRect(0, y, w, h - y);
    c.save(); c.beginPath(); c.rect(0, y, w, h - y); c.clip(); for (r = 0; r < 7; r++) for (i = -12; i < 12; i++) { if ((i + r) % 2) continue; var y0 = y + (h - y) * (r / 7) * (0.6 + r * 0.06), y1 = y + (h - y) * ((r + 1) / 7) * (0.6 + (r + 1) * 0.06), k0 = 60 + r * 11, k1 = 71 + r * 11; strip(c, q.cx + i * k0, q.cx + (i + 1) * k0, y0, q.cx + i * k1, q.cx + (i + 1) * k1, y1, 'rgba(255,220,150,.13)'); } c.restore();
    var ry = (h - y) * 0.36, ey = h - ry * 0.62; O(c, q.cx, ey + 3, ry * 2.5, ry, '#7a1f40'); O(c, q.cx, ey, ry * 2.5, ry, '#f4626a'); O(c, q.cx, ey, ry * 2.24, ry * 0.86, GOLD); O(c, q.cx, ey, ry * 2.1, ry * 0.79, '#f58a6e'); }

  // ---------- the band ----------
  function hat(c, col, dark) { line(c, 'M-17 -47 L-20 -74 Q0 -82 20 -74 L17 -47 Q0 -54 -17 -47Z', lin(c, -78, -47, col, dark), 4.6); P(c, 'M-18 -52 Q0 -59 18 -52', null, GOLD, 5); D(c, 0, -65, 5.4, GOLD); P(c, 'M-2 -78 Q-12 -92 0 -102 Q12 -92 4 -78Z', '#fff', INK, 4); line(c, 'M-20 -47 Q0 -57 20 -47 Q0 -40 -20 -47Z', '#33243f', 3); }
  function hand(c, x, y, col) { C.ball(c, x, y, 5.6, 5.6, col || '#fff'); }
  // kind, pose 0 or 1 (the legs), state: '' playing, 'closed' (the cymbals), 'sleep'
  function man(kind, size, pose, state) {
    return A.unit('m' + kind + pose + state, 150, 200, size, function (c) {
      var q = LOOK[kind], col = q[1], dark = q[2], s = pose ? 1 : -1; c.translate(0, 12);
      O(c, 0, 80, 34, 8, 'rgba(60,10,40,.28)'); both(function (t) { var up = t === s ? 9 : 0; P(c, 'M' + t * 10 + ' 50 L' + t * 11 + ' ' + (72 - up), null, INK, 17); P(c, 'M' + t * 10 + ' 50 L' + t * 11 + ' ' + (71 - up), null, '#fff', 11); line(c, 'M' + (t * 12 - 9) + ' ' + (72 - up) + ' h18 q3 9 -2 9 h-15 q-4 -1 -1 -9Z', '#3a2747', 3.4); });
      if (kind === 'tuba' && state !== 'sleep') { tube(c, 'M34 30 Q44 -8 30 -44', 12); }
      line(c, 'M-23 6 Q0 -4 23 6 L27 54 Q0 63 -27 54Z', lin(c, 0, 58, col, dark)); P(c, 'M-20 12 L16 50', null, '#fff', 6); [14, 27, 40].forEach(function (y) { D(c, 1, y, 3, GOLD); }); both(function (t) { O(c, t * 23, 10, 11, 6.5, INK, t * 0.3); O(c, t * 23, 10, 8.6, 4.4, GOLD, t * 0.3); });
      c.save(); c.translate(0, -26); c.scale(0.86, 0.86); C.head(c, q[0], state === 'sleep' ? 'sleep' : kind === 'drum' || kind === 'cymbal' ? 'shout' : ''); c.restore(); c.save(); c.translate(0, -3); hat(c, col, dark); c.restore();
      if (state === 'sleep') { both(function (t) { P(c, 'M' + t * 24 + ' 14 Q' + t * 34 + ' 28 ' + t * 18 + ' 40', null, INK, 15); P(c, 'M' + t * 24 + ' 14 Q' + t * 34 + ' 28 ' + t * 18 + ' 40', null, col, 9); }); return; }
      ({
        trumpet: function () { P(c, 'M-22 14 L-6 14 M24 14 L26 6', null, INK, 15); P(c, 'M-22 14 L-6 14 M24 14 L26 6', null, col, 9); tube(c, 'M2 -10 L34 14', 6); tube(c, 'M10 2 Q8 16 20 18 Q30 18 26 8', 4); line(c, 'M30 6 Q42 8 56 6 Q56 30 40 36 Q38 24 28 16Z', lin(c, 4, 36, '#ffe58a', '#f2a92a'), 4.6); hand(c, 12, 4); hand(c, 24, 14); },
        drum: function () { line(c, 'M-30 22 V46 Q0 60 30 46 V22Z', '#fff'); for (var i = -2; i < 3; i++) P(c, 'M' + (i * 12 - 6) + ' ' + (29 - Math.abs(i) * 1.5) + ' l6 20 l6 -20', null, '#e8404e', 4); O(c, 0, 22, 31.5, 11, INK); O(c, 0, 22, 29, 8.6, '#fff6e0'); O(c, 0, 22, 23, 6, '#f1dfc0'); both(function (t) { var d = t === s ? -12 : 2; P(c, 'M' + t * 24 + ' 12 L' + t * 30 + ' ' + (4 + d * 0.5), null, INK, 14); P(c, 'M' + t * 24 + ' 12 L' + t * 30 + ' ' + (4 + d * 0.5), null, col, 8); P(c, 'M' + t * 32 + ' ' + (2 + d * 0.6) + ' L' + t * 9 + ' ' + (17 + d), null, INK, 7); P(c, 'M' + t * 32 + ' ' + (2 + d * 0.6) + ' L' + t * 9 + ' ' + (17 + d), null, '#e0a05a', 3.6); hand(c, t * 31, 3 + d * 0.5); }); },
        tuba: function () { tube(c, 'M-22 28 Q-26 54 2 54 Q34 54 34 30 Q34 8 6 10 Q-22 10 -22 28Z', 13); tube(c, 'M0 -8 Q12 -4 8 12', 6); line(c, 'M12 -50 Q30 -34 56 -60 Q54 -82 34 -84 Q10 -80 12 -50Z', lin(c, -84, -44, '#ffe58a', '#f2a92a'), 5); O(c, 33, -70, 23, 13, INK, -0.25); O(c, 33, -70, 20, 10.4, '#c9801a', -0.25); O(c, 33, -68, 12, 5, '#7a4310', -0.25); both(function (t) { hand(c, t * 12 + 4, 32); }); },
        cymbal: function () { var shut = state === 'closed'; both(function (t) { var x = shut ? t * 6 : t * 46, y = shut ? 18 : 4; P(c, 'M' + t * 23 + ' 14 Q' + t * 34 + ' 30 ' + x + ' ' + (y + 4), null, INK, 14); P(c, 'M' + t * 23 + ' 14 Q' + t * 34 + ' 30 ' + x + ' ' + (y + 4), null, col, 8); }); if (shut) { O(c, 0, 16, 34, 34, INK); O(c, 0, 16, 31, 31, '#e8a02a'); O(c, 0, 14, 29, 28, '#ffd75e'); [22, 15].forEach(function (r) { A.ring(c, 0, 15, r, 'rgba(180,110,20,.5)', 2); }); D(c, 0, 15, 8, '#f2a92a'); O(c, -11, 2, 9, 4, 'rgba(255,255,255,.75)', -0.6); } else both(function (t) { O(c, t * 50, 4, 14, 29, INK, t * 0.15); O(c, t * 50, 4, 11.4, 26, '#ffd75e', t * 0.15); O(c, t * 50, 4, 5, 9, '#f2a92a', t * 0.15); O(c, t * 53, -8, 2.4, 8, 'rgba(255,255,255,.75)', t * 0.15); hand(c, t * 40, 8); }); },
        trombone: function () { P(c, 'M-22 14 L-24 24 M22 14 L18 6', null, INK, 15); P(c, 'M-22 14 L-24 24 M22 14 L18 6', null, col, 9); tube(c, 'M0 -8 L-44 ' + (pose ? 48 : 38) + ' M8 -2 L-36 ' + (pose ? 54 : 44), 4.6); tube(c, 'M-44 ' + (pose ? 48 : 38) + ' L-36 ' + (pose ? 54 : 44), 4.6); tube(c, 'M4 -4 Q24 -16 34 -2', 5); line(c, 'M28 -10 Q44 -12 56 -24 Q66 -2 54 14 Q42 2 30 4Z', lin(c, -24, 14, '#ffe58a', '#f2a92a'), 4.6); hand(c, -24, pose ? 28 : 22); hand(c, 12, -2); },
        flute: function () { P(c, 'M-22 14 L4 6 M22 14 L36 2', null, INK, 15); P(c, 'M-22 14 L4 6 M22 14 L36 2', null, col, 9); tube(c, 'M-12 -6 L58 -14', 6, '#b9c6dd', '#fff'); [18, 27, 36, 45].forEach(function (x) { D(c, x, -10 - x * 0.1, 2, '#5a6a88'); }); hand(c, 10, -3); hand(c, 38, -6); }
      })[kind]();
    });
  }
  // The little signs that tell which parts are playing.
  function sign(kind, size, on) {
    return A.unit('sign' + kind + on, 100, 100, size, function (c) {
      var q = LOOK[kind]; D(c, 0, 0, 46, on ? '#fff3da' : 'rgba(10,30,45,.55)'); D(c, 0, 0, 40, on ? q[1] : 'rgba(255,255,255,.08)'); c.globalAlpha = on ? 1 : 0.35; c.save();
      ({ trumpet: function () { c.scale(1.05, 1.05); c.translate(-26, -8); tube(c, 'M0 -10 L34 14', 6); line(c, 'M30 6 Q42 8 54 4 Q56 28 38 36 Q38 24 28 16Z', '#ffd75e', 4.6); }, drum: function () { line(c, 'M-24 -8 V14 Q0 26 24 14 V-8Z', '#fff'); P(c, 'M-18 0 l7 16 l7 -16 l7 18 l7 -18', null, '#e8404e', 4); O(c, 0, -8, 25, 9, INK); O(c, 0, -8, 22, 6.6, '#fff6e0'); P(c, 'M-20 -28 L-4 -10 M20 -28 L4 -10', null, INK, 6); },
        tuba: function () { tube(c, 'M-12 6 Q-14 24 4 24 Q22 24 20 6 L18 -12', 9); tube(c, 'M-12 6 Q-10 -8 0 -4', 6); O(c, 18, -18, 17, 9, INK, -0.2); O(c, 18, -18, 14, 6.4, '#ffd75e', -0.2); }, cymbal: function () { both(function (t) { O(c, t * 13, 0, 10, 26, INK, t * 0.2); O(c, t * 13, 0, 7.4, 23, '#ffd75e', t * 0.2); }); },
        trombone: function () { c.translate(4, 0); tube(c, 'M8 -8 L-30 16 M12 0 L-26 24 M-30 16 L-26 24', 4.4); line(c, 'M4 -10 Q18 -14 26 -24 Q36 -8 26 8 Q16 0 8 0Z', '#ffd75e', 4.4); }, flute: function () { tube(c, 'M-30 12 L30 -12', 8, '#b9c6dd', '#fff'); [-6, 5, 16].forEach(function (x) { D(c, x, -x * 0.4, 2.6, '#5a6a88'); }); } })[kind](); c.restore();
      c.globalAlpha = 1; if (!on) P(c, 'M-24 24 L24 -24', null, '#ff8a80', 7);
    });
  }

  // ---------- the ones who want it quiet ----------
  function usher(size, mood, pose) {
    return A.unit('usher' + mood + pose, 130, 160, size, function (c) {
      var up = mood === 'throw'; O(c, 0, 66, 30, 8, 'rgba(0,0,0,.3)'); both(function (t) { P(c, 'M' + t * 9 + ' 40 L' + t * (10 + (pose ? 3 : 0)) + ' 58', null, INK, 15); P(c, 'M' + t * 9 + ' 40 L' + t * (10 + (pose ? 3 : 0)) + ' 58', null, '#3b2c66', 9); O(c, t * 13, 62, 10, 6, INK); });
      line(c, 'M-20 4 Q0 -6 20 4 L23 44 Q0 52 -23 44Z', lin(c, 0, 48, '#8a5cf0', '#5b35b8')); both(function (t) { [12, 24, 36].forEach(function (y) { D(c, t * 7, y, 2.6, GOLD); }); P(c, 'M' + t * 20 + ' 10 Q' + t * 36 + ' ' + (up ? -4 : 26) + ' ' + t * (up ? 30 : 16) + ' ' + (up ? -26 : 34), null, INK, 14); P(c, 'M' + t * 20 + ' 10 Q' + t * 36 + ' ' + (up ? -4 : 26) + ' ' + t * (up ? 30 : 16) + ' ' + (up ? -26 : 34), null, '#8a5cf0', 8); C.ball(c, t * (up ? 30 : 16), up ? -28 : 35, 5.4, 5.4, '#d2c3dc'); });
      c.save(); c.translate(0, -24); c.scale(0.92, 0.92); C.head(c, 'mouse', mood === 'oops' ? 'wow' : mood === 'throw' ? 'cross' : ''); c.restore(); c.save(); c.translate(2, -53); c.rotate(0.12); line(c, 'M-15 4 V-9 Q0 -15 15 -9 V4 Q0 -2 -15 4Z', '#8a5cf0', 4.4); P(c, 'M-15 1 Q0 -5 15 1', null, GOLD, 4); D(c, 0, -13, 3.6, GOLD); c.restore();
    });
  }
  function pillow(size, look) { return A.unit('pillow' + (look || ''), 110, 80, size, function (c) { if (look === 'quilt') { line(c, 'M-46 -22 Q0 -32 46 -22 Q52 0 46 24 Q0 32 -46 24 Q-52 0 -46 -22Z', '#ff7fae'); for (var i = 0; i < 4; i++) for (var j = 0; j < 2; j++) B(c, -41 + i * 21, -20 + j * 21, 18, 18, 4, ['#ffd75e', '#5ad1ff', '#fff', '#8fe08a'][(i + j * 3) % 4]); P(c, 'M-46 -22 Q0 -32 46 -22 Q52 0 46 24 Q0 32 -46 24 Q-52 0 -46 -22Z', null, INK, 5); return; }
    line(c, 'M-42 -26 Q0 -16 42 -26 Q34 0 42 26 Q0 16 -42 26 Q-34 0 -42 -26Z', lin(c, -26, 26, '#fff', '#d6e4ff')); P(c, 'M-26 -12 Q0 -6 26 -12', null, 'rgba(120,150,220,.55)', 3); both(function (t) { both(function (u) { D(c, t * 42, u * 25, 4.6, GOLD); }); }); P(c, 'M-10 6 q5 5 10 0 M6 2 q5 5 10 0', null, 'rgba(120,150,220,.6)', 3); }); }
  function pram(size, mood) {
    return A.unit('pram' + mood, 190, 170, size, function (c) {
      O(c, 0, 68, 68, 11, 'rgba(0,0,0,.32)'); both(function (t) { C.ball(c, t * 40, 52, 16, 16, '#fff3da'); A.ring(c, t * 40, 52, 11, DEEP, 3); for (var i = 0; i < 4; i++) P(c, 'M' + (t * 40 + Math.cos(i * 0.785) * 14) + ' ' + (52 + Math.sin(i * 0.785) * 14) + ' L' + (t * 40 - Math.cos(i * 0.785) * 14) + ' ' + (52 - Math.sin(i * 0.785) * 14), null, INK, 2); D(c, t * 40, 52, 4, GOLD); });
      line(c, 'M34 -10 Q34 -66 -18 -66 Q-66 -60 -66 -8Z', lin(c, -66, -8, '#ffd9e6', '#ff9cbd')); P(c, 'M-16 -64 Q-10 -34 -16 -10 M-44 -54 Q-30 -34 -40 -10 M10 -58 Q8 -34 10 -10', null, 'rgba(180,40,90,.35)', 4);
      line(c, 'M-60 -10 H72 Q70 36 30 40 H-30 Q-64 36 -66 -10Z', lin(c, -10, 40, '#2fb5b0', '#167a80')); O(c, 2, -8, 60, 9, INK); O(c, 2, -8, 57, 6.4, '#fff');
      c.save(); c.translate(mood === 'cry' ? -4 : 0, mood === 'cry' ? -26 : -19); c.rotate(mood === 'cry' ? -0.06 : 0.12); c.scale(0.86, 0.86); C.head(c, 'elephant', mood === 'cry' ? 'sad' : 'sleep'); line(c, 'M-26 -22 Q0 -58 28 -22 Q0 -34 -26 -22Z', '#fff', 4.4); D(c, 0, -42, 6, '#ff9cbd'); if (mood === 'cry') both(function (t) { P(c, 'M' + t * 20 + ' 6 q' + t * 10 + ' 10 ' + t * 6 + ' 22 q' + -t * 10 + ' 2 ' + -t * 10 + ' -8Z', '#7fdcff', INK, 2.4); }); c.restore();
      line(c, 'M-56 -2 Q0 14 66 -2 Q66 30 30 36 H-28 Q-56 30 -56 -2Z', '#fff0c4', 4.6); [[-34, 14], [-8, 20], [18, 19], [42, 12]].forEach(function (p, i) { D(c, p[0], p[1], 5, i % 2 ? '#5ad1ff' : '#ff7fae'); }); P(c, 'M70 -10 Q86 -20 84 -40', null, INK, 10); P(c, 'M70 -10 Q86 -20 84 -40', null, GOLD, 5);
    });
  }
  function dummy(size, on) { return A.unit('dummy' + on, 60, 60, size, function (c) { c.globalAlpha = on ? 1 : 0.3; A.ring(c, 0, 13, 9, INK, 9); A.ring(c, 0, 13, 9, '#5ad1ff', 4.4); line(c, 'M-20 2 Q-20 -8 0 -5 Q20 -8 20 2 Q12 13 0 10 Q-12 13 -20 2Z', on ? '#ff7fae' : '#8a93a8', 4); O(c, 0, -13, 8, 9, INK); O(c, 0, -13, 5.6, 6.6, '#ffe7c4'); }); }
  function bird(size, pose) { return A.unit('bird' + pose, 100, 90, size, function (c) { line(c, 'M-22 6 L-42 -4 L-38 14Z', '#f2b52e'); C.ball(c, 0, 2, 25, 22, '#ffe04a'); O(c, 2, 12, 15, 10, '#fff6c0'); line(c, pose ? 'M-10 0 Q-20 -34 6 -30 Q12 -12 6 0Z' : 'M-10 0 Q-20 28 6 26 Q12 10 6 0Z', '#ffb92e', 4.4); D(c, 13, -5, 3.8, INK); D(c, 12, -6.4, 1.3, '#fff'); line(c, 'M21 -8 L42 -12 L24 2Z M23 3 L38 8 L20 10Z', '#ff7d3a', 3.4); P(c, 'M-2 -22 q-4 -12 4 -14 q4 8 0 14Z', '#ff7d6e', INK, 3); }); }
  function pad(size, look) { return A.unit('pad' + look, 100, 70, size, function (c) { O(c, 0, 8, 40, 20, INK); O(c, 0, 5, 37, 17, DEEP); O(c, 0, 2, 37, 17, look ? '#fff6d8' : GOLD); O(c, 0, 2, 26, 11, look === 'gold' ? '#ffb52e' : look ? '#ffe58a' : '#ffe08a'); }); }
  function note(size, n) { return A.unit('note' + n, 60, 60, size, function (c) { var col = ['#ffe58a', '#ff9cbd', '#8fe8ff'][n % 3]; if (n % 2) { P(c, 'M-12 14 V-16 L14 -22 V8', null, INK, 9); P(c, 'M-12 14 V-16 L14 -22 V8', null, col, 4.4); [[-17, 15], [9, 9]].forEach(function (p) { O(c, p[0], p[1], 9, 7, INK, -0.3); O(c, p[0], p[1], 6.6, 4.8, col, -0.3); }); } else { P(c, 'M4 14 V-20 Q16 -16 16 -4', null, INK, 9); P(c, 'M4 14 V-20 Q16 -16 16 -4', null, col, 4.4); O(c, -2, 15, 10, 8, INK, -0.3); O(c, -2, 15, 7.4, 5.6, col, -0.3); } }); }
  function zed(size) { return A.unit('zed', 40, 40, size, function (c) { P(c, 'M-10 -11 H10 L-10 11 H10', null, INK, 11); P(c, 'M-10 -11 H10 L-10 11 H10', null, '#fff', 5.4); }); }

  root.Draw = { room: room, hall: hall, LOOK: LOOK, man: man, sign: sign, usher: usher, pillow: pillow, pram: pram, dummy: dummy, bird: bird, pad: pad, note: note, zed: zed };
})(window);
