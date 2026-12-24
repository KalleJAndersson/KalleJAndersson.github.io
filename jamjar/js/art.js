/* Jam Jar Jumble: the farm kitchen behind the jar, the orchard behind the level path, and small pictures. */
(function () {
  'use strict';
  var S = Scenery, P = S.path, O = S.oval, D = S.disc, Q = S.box, INK = '#3a2030', T = Toons;
  function byId(n) { return document.getElementById(n); }

  // ---------- fruit that the shared set does not have ----------
  var more = {
    '🍒': function (c) { P(c, 'M-20 14Q-14 -20 14 -42M24 20Q22 -14 14 -42', null, '#5a8a34', 5); P(c, 'M14 -42Q38 -56 48 -34Q28 -26 14 -42Z', '#6cbf45'); [[-20, 22, 21], [24, 26, 19]].forEach(function (q) { D(c, q[0], q[1] + 2, q[2], '#9a1230'); D(c, q[0], q[1], q[2] - 1, '#e02a48'); O(c, q[0] - 7, q[1] - 8, 6, 4, 'rgba(255,255,255,.7)', -0.5); }); },
    '🍑': function (c) { D(c, 0, 8, 38, '#d9751a'); D(c, 0, 5, 37, '#ffa63f'); O(c, 14, 14, 20, 24, 'rgba(255,110,60,.4)'); P(c, 'M4 -30Q18 0 2 38', null, '#d9751a', 4); O(c, -16, -10, 10, 7, 'rgba(255,255,255,.6)', -0.6); P(c, 'M2 -30Q22 -52 40 -36Q26 -20 2 -30Z', '#6cbf45'); },
    '🟣': function (c) { O(c, 0, 8, 34, 38, '#4f2470'); O(c, 0, 5, 33, 37, '#8a4fb8'); P(c, 'M4 -30Q18 0 2 38', null, '#5f2f85', 4); O(c, -14, -10, 9, 7, 'rgba(255,255,255,.55)', -0.6); P(c, 'M0 -30V-44', null, '#7a4a28', 5); P(c, 'M2 -34Q20 -52 36 -38Q22 -24 2 -34Z', '#6cbf45'); },
    '🍐': function (c) { P(c, 'M0 -34Q18 -34 18 -12Q36 4 34 22Q30 46 0 46Q-30 46 -34 22Q-36 4 -18 -12Q-18 -34 0 -34Z', '#8fb52e'); P(c, 'M0 -33Q15 -32 15 -11Q32 5 30 20Q26 41 0 41Q-28 41 -31 20Q-32 5 -16 -11Q-16 -33 0 -33Z', '#c5dd55'); O(c, -14, 8, 7, 12, 'rgba(255,255,255,.55)', 0.2); P(c, 'M0 -32Q0 -44 6 -49', null, '#7a4a28', 5); P(c, 'M4 -40Q20 -54 34 -42Q22 -30 4 -40Z', '#6cbf45'); },
    '🟤': function (c) { P(c, 'M0 -40Q10 -24 26 -6Q42 16 28 34Q0 52 -28 34Q-42 16 -26 -6Q-10 -24 0 -40Z', '#5f2c42'); P(c, 'M0 -34Q8 -20 23 -4Q36 14 24 30Q0 44 -24 30Q-36 14 -23 -4Q-8 -20 0 -34Z', '#96506a'); P(c, 'M-8 -14Q-18 8 -10 34M8 -14Q18 8 10 34', null, '#7a3a54', 3); O(c, -16, 8, 5, 10, 'rgba(255,255,255,.4)', 0.3); P(c, 'M0 -34V-46', null, '#5a8a34', 6); },
    '🐝': function (c) { O(c, -8, -24, 14, 21, 'rgba(225,244,255,.95)', -0.5); O(c, 14, -24, 13, 19, 'rgba(225,244,255,.95)', 0.5); O(c, 2, 8, 38, 26, '#ffcb2e'); c.save(); c.beginPath(); c.ellipse(2, 8, 38, 26, 0, 0, 7); c.clip(); Q(c, -14, -20, 11, 60, 0, INK); Q(c, 8, -20, 11, 60, 0, INK); c.restore(); D(c, -30, 4, 17, '#ffdf6a'); D(c, -36, 0, 4, INK); D(c, -24, 0, 4, INK); P(c, 'M-36 9q6 6 11 0M-38 -11q-6 -10 -12 -10M-26 -12q0 -10 6 -14', null, INK, 3); P(c, 'M39 4L50 8L39 14Z', INK); },
    '🐌': function (c) { P(c, 'M-44 -14Q-46 34 -20 34H40Q50 34 42 26Q10 20 -24 10L-30 -14Z', '#f2d49a'); P(c, 'M-42 -14L-48 -32M-32 -14L-28 -32', null, '#f2d49a', 5); D(c, -48, -34, 5, INK); D(c, -28, -34, 5, INK); D(c, 10, 2, 28, '#a8562e'); D(c, 10, 0, 26, '#e08a4a'); P(c, 'M10 0Q18 -6 20 4Q16 16 4 12Q-8 4 0 -10Q12 -20 26 -8', null, '#a8562e', 5); P(c, 'M-40 2q4 4 8 1', null, INK, 2.6); },
    '🥄': function (c) { c.save(); c.rotate(0.7); Q(c, -5, -8, 10, 56, 5, '#c98a4b'); O(c, 0, -24, 16, 22, '#a8683a'); O(c, 0, -26, 14, 19, '#e0aa6a'); O(c, 0, -24, 9, 13, '#c98a4b'); c.restore(); },
    '↩': function (c) { P(c, 'M34 30Q44 -20 -10 -18', null, '#fff', 20); P(c, 'M34 30Q44 -20 -10 -18', null, '#4f9ad8', 13); P(c, 'M-6 -42L-42 -17L-4 8Z', '#4f9ad8', '#fff', 5); },
    '🌿': function (c) { P(c, 'M-34 40Q0 20 34 -40', null, '#5a3018', 8); P(c, 'M-20 44Q14 20 40 -26', null, '#7a4424', 5); S.flower(c, -14, 22, 2.2, '#fff6d8', '#ffd23f', false); },
    '🎪': function (c) { P(c, 'M0 -36V-50', null, '#7a4a28', 4); P(c, 'M0 -50L20 -44L0 -38Z', '#ffcf3a'); P(c, 'M-34 44V0H34V44Z', '#fff'); [-34, -8, 18].forEach(function (x) { Q(c, x, 0, 13, 44, 0, '#f0506a'); }); P(c, 'M-12 44V14Q0 2 12 14V44Z', '#6b2040'); P(c, 'M0 -38Q-18 -10 -46 0Q-40 12 -30 2Q-20 12 -10 2Q0 12 10 2Q20 12 30 2Q40 12 46 0Q18 -10 0 -38Z', '#e0304f'); P(c, 'M0 -38Q-6 -14 -14 4M0 -38Q6 -14 14 4', null, '#fff', 5); },
    '🔒': function (c) { P(c, 'M-17 -4V-20Q-17 -38 0 -38Q17 -38 17 -20V-4', null, '#fff', 9); Q(c, -28, -8, 56, 46, 12, '#fff'); D(c, 0, 10, 7, '#a59a90'); Q(c, -3, 10, 6, 15, 3, '#a59a90'); }
  };
  Object.keys(more).forEach(function (k) { if (!T.things[k]) T.things[k] = more[k]; });
  function face(c, x, y, r, mood) { [-1, 1].forEach(function (s) { D(c, x + s * r * 0.36, y, r * 0.13, INK); D(c, x + s * r * 0.33, y - r * 0.05, r * 0.05, '#fff'); O(c, x + s * r * 0.62, y + r * 0.2, r * 0.13, r * 0.08, 'rgba(255,120,130,.55)'); }); P(c, 'M' + (x - r * 0.15) + ' ' + (y + r * 0.13) + 'Q' + x + ' ' + (y + r * (mood === 'o' ? 0.13 : 0.32)) + ' ' + (x + r * 0.15) + ' ' + (y + r * 0.13), null, INK, r * 0.08); }

  // A finished jar: w wide, bottom at y.
  function jar(c, x, y, w, color, light, cloth) {
    S.at(c, x, y, w / 100, function () {
      O(c, 4, 2, 58, 9, 'rgba(70,25,10,.28)'); Q(c, -50, -112, 100, 113, 20, 'rgba(225,246,252,.85)'); Q(c, -44, -98, 88, 94, 15, S.lin(c, -98, -4, [light, color, color]));
      [[-24, -34], [10, -22], [24, -56], [-8, -66], [-28, -76], [26, -84]].forEach(function (q) { O(c, q[0], q[1], 9, 7, 'rgba(70,0,30,.16)', q[0]); });
      Q(c, -40, -96, 9, 80, 4.5, 'rgba(255,255,255,.55)'); Q(c, -26, -94, 4, 50, 2, 'rgba(255,255,255,.4)');
      Q(c, -30, -72, 60, 44, 8, '#fff6e4'); c.save(); c.setLineDash([4, 4]); c.lineWidth = 2; c.strokeStyle = cloth; S.box(c, -26, -68, 52, 36, 6); c.stroke(); c.restore(); P(c, 'M0 -38Q-22 -52 -10 -62Q-3 -66 0 -57Q3 -66 10 -62Q22 -52 0 -38Z', cloth);
      P(c, 'M-60 -106Q-50 -132 -34 -138H34Q50 -132 60 -106Q50 -98 40 -106Q30 -98 20 -106Q10 -98 0 -106Q-10 -98 -20 -106Q-30 -98 -40 -106Q-50 -98 -60 -106Z', cloth);
      [-34, -12, 12, 34].forEach(function (q) { P(c, 'M' + q * 0.8 + ' -138L' + q * 1.3 + ' -104', null, 'rgba(255,255,255,.6)', 5); }); P(c, 'M-42 -127H42M-52 -114H52', null, 'rgba(255,255,255,.6)', 5); Q(c, -46, -124, 92, 6, 3, '#ffe08a');
    });
  }
  function gingham(c, x, y, w, h, s) { c.fillStyle = '#fff6ee'; c.fillRect(x, y, w, h); c.fillStyle = 'rgba(228,56,80,.5)'; for (var i = x; i < x + w; i += s * 2) c.fillRect(i, y, s, h); for (var j = y; j < y + h; j += s * 2) c.fillRect(x, j, w, s); }
  function paper(c, w, h) {
    c.fillStyle = S.lin(c, 0, h, ['#fff0d2', '#ffe0b0']); c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(255,190,120,.28)'; for (var x = 0; x < w; x += 72) c.fillRect(x, 0, 36, h);
    for (var j = 0; j * 60 < h; j++) for (var i = 0; i * 72 < w + 72; i++) { var a = i * 72 + (j % 2 ? 54 : 18), b = j * 60 + 26; D(c, a - 3.5, b + 2, 4, '#f0808a'); D(c, a + 3.5, b + 3, 4, '#f0808a'); P(c, 'M' + (a - 3.5) + ' ' + b + 'q3 -9 6 -10M' + (a + 3.5) + ' ' + b + 'q0 -7 -1 -10', null, '#8fb86a', 1.6); }
  }
  function windowTo(c, x, y, w, h) {
    Q(c, x - 12, y - 12, w + 24, h + 24, 12, '#a8683a'); Q(c, x - 7, y - 7, w + 14, h + 14, 8, '#fff6e4');
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y);
    c.fillStyle = S.lin(c, 0, h * 0.7, ['#58bdf2', '#c5edfb', '#fff2cc']); c.fillRect(0, 0, w, h); S.glow(c, w * 0.78, h * 0.2, h * 0.5, '255,240,160', 0.9); D(c, w * 0.78, h * 0.2, h * 0.08, '#fff3b0');
    S.cloud(c, w * 0.28, h * 0.2, h / 380); S.hills(c, w, h, h * 0.6, h * 0.16, 170, '#a5dfae', 3); S.hills(c, w, h, h * 0.72, h * 0.12, 210, '#7ccb68', 8);
    for (var i = 0; i < 7; i++) { var tx = w * (0.07 + i * 0.145), ty = h * (0.76 + (i % 2) * 0.1), k = h / 420; S.tree(c, tx, ty, k); [[-14, -58], [10, -74], [18, -50], [-4, -46]].forEach(function (q) { D(c, tx + q[0] * k, ty + q[1] * k, 5 * k, '#f03a4a'); }); }
    c.fillStyle = '#63b955'; c.fillRect(0, h * 0.92, w, h); c.restore();
    Q(c, x + w / 2 - 5, y, 10, h, 0, '#fff6e4'); Q(c, x, y + h * 0.42, w, 9, 0, '#fff6e4');
    // curtains and sill
    [-1, 1].forEach(function (s) { c.save(); c.translate(s < 0 ? x - 14 : x + w + 14, y - 16); c.scale(-s, 1); c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.46, 0); c.quadraticCurveTo(w * 0.3, h * 0.42, w * 0.05, h * 0.62); c.lineTo(0, h * 0.62); c.closePath(); c.save(); c.clip(); gingham(c, 0, 0, w * 0.5, h * 0.7, 9); c.restore(); Q(c, -2, h * 0.56, w * 0.1, 9, 4, '#ffcf4a'); c.restore(); });
    Q(c, x - 24, y - 26, w + 48, 13, 6, '#8a5230'); Q(c, x - 26, y + h + 8, w + 52, 17, 6, '#8a5230'); Q(c, x - 26, y + h + 6, w + 52, 11, 5, '#c98a4b');
  }
  var JAMS = [['#d8283f', '#ff7a84', '#3f9a5a'], ['#f08a1e', '#ffcf6a', '#d8384f'], ['#7a3f9e', '#b985d8', '#e8a020'], ['#4f63d8', '#93a5ff', '#d8384f'], ['#a9c943', '#dcee8a', '#8a4fb8']];
  function shelfRow(c, x, y, w, k, from) { for (var i = 0, n = Math.floor(w / (72 * k)); i < n; i++) { var j = JAMS[(i + from) % 5]; jar(c, x + (i + 0.5) * w / n, y, 46 * k, j[0], j[1], j[2]); } Q(c, x - 6, y, w + 12, 15, 5, '#8a5230'); Q(c, x - 6, y - 1, w + 12, 10, 4, '#c98a4b'); }
  function kitchen(c, w, h, s) {
    paper(c, w, h);
    if (s === 'title') {
      var top = h * 0.72, ww = Math.min(w * 0.86, 560), t = byId('title').querySelector('.track').getBoundingClientRect(), end = t.bottom - 4; top = Math.min(top, end - 20);
      windowTo(c, (w - ww) / 2, Math.max(18, h * 0.05), ww, Math.max(200, top - h * 0.05 - 60));
      if (w > 900) { [[w * 0.03, 1], [w * 0.8, 3]].forEach(function (q) { shelfRow(c, q[0], h * 0.3, w * 0.17, 1.15, q[1]); shelfRow(c, q[0], h * 0.55, w * 0.17, 1.15, q[1] + 2); }); }
      c.fillStyle = 'rgba(90,40,10,.18)'; c.fillRect(0, top - 14, w, 14); gingham(c, 0, top, w, h - top, 26); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(0, top, w, 4);
      c.fillStyle = S.lin(c, top, h, ['rgba(120,20,40,0)', 'rgba(120,20,40,.22)']); c.fillRect(0, top, w, h - top);
      return;
    }
    if (w > 760) {
      var side = (w - 560) / 2, k = Math.min(1.15, side / 210); windowTo(c, side / 2 - Math.min(side * 0.34, 130), h * 0.1, Math.min(side * 0.68, 260), h * 0.3);
      shelfRow(c, side * 0.12, h * 0.68, side * 0.76, k, 0); shelfRow(c, w - side * 0.88, h * 0.28, side * 0.76, k, 2); shelfRow(c, w - side * 0.88, h * 0.52, side * 0.76, k, 4); T.draw(c, '🧺', w - side * 0.5, h * 0.84, Math.min(150, side * 0.6)); T.draw(c, '🍲', side * 0.5, h * 0.87, Math.min(150, side * 0.6));
      Q(c, 0, h * 0.93, w, h, 0, '#c98a4b'); c.fillStyle = '#f0c080'; c.fillRect(0, h * 0.93, w, 5);
    }
  }

  // ---------- the start screen: a jar where the fruit hops in ----------
  var FRUIT = ['🍓', '🫐', '🍑', '🍒', '🍐', '🟣'];
  S.mount({
    follow: true,
    scene: function () { return byId('title').classList.contains('hidden') ? 'play' : 'title'; },
    still: kitchen,
    live: function (c, w, h, t, s) {
      if (s !== 'title') return;
      var b = byId('title').querySelector('.track').getBoundingClientRect(), H = Math.min(b.height * 0.74, 250), W = H * 0.86, x = w / 2, y = b.bottom - 2, i;
      O(c, x + 8, y, W * 0.62, W * 0.09, 'rgba(110,20,30,.3)');
      Q(c, x - W / 2, y - H, W, H, W * 0.17, 'rgba(225,245,252,.75)');
      var spots = [[-0.27, 0.17], [0.03, 0.16], [0.3, 0.17], [-0.15, 0.42], [0.17, 0.43], [-0.29, 0.66], [0.02, 0.69], [0.3, 0.66]], cyc = S.calm ? 7 : (t + 2) % 9;
      spots.forEach(function (q, n) {
        var land = 0.4 + n * 0.42, a = Math.min(1, Math.max(0, (cyc - land + 0.45) / 0.45)), z = W * 0.36; if (cyc > 8.2) a = Math.max(0, 1 - (cyc - 8.2) * 2); if (a <= 0) return;
        var fx = x + q[0] * W, fy = y - q[1] * H, yy = cyc > 8.2 ? fy : fy - (1 - a * a) * H * 1.3, sq = cyc > land && cyc < land + 0.25 ? 0.88 : 1;
        c.save(); if (cyc > 8.2) c.globalAlpha = a; c.translate(fx, yy); c.scale(2 - sq, sq); T.draw(c, FRUIT[n % 6], 0, 0, z); face(c, 0, z * 0.1, z * 0.4, a < 1 ? 'o' : ''); c.restore();
      });
      Q(c, x - W * 0.43, y - H * 0.93, W * 0.07, H * 0.75, W * 0.035, 'rgba(255,255,255,.7)'); Q(c, x - W * 0.32, y - H * 0.92, W * 0.03, H * 0.4, W * 0.015, 'rgba(255,255,255,.55)');
      c.lineWidth = W * 0.035; c.strokeStyle = 'rgba(160,212,228,.95)'; S.box(c, x - W / 2, y - H, W, H, W * 0.17); c.stroke(); c.lineWidth = W * 0.011; c.strokeStyle = '#fff'; c.stroke();
      Q(c, x - W * 0.54, y - H * 1.02, W * 1.08, H * 0.075, H * 0.03, '#a5d5e2'); Q(c, x - W * 0.52, y - H * 1.012, W * 1.04, H * 0.028, H * 0.014, '#e8f9ff');
      var j = S.pic('jar1', 130, 160, function (d) { jar(d, 0, 74, 100, '#7a3f9e', '#b985d8', '#e8a020'); }), j2 = S.pic('jar2', 130, 160, function (d) { jar(d, 0, 74, 100, '#f08a1e', '#ffcf6a', '#3f9a5a'); }), k = H / 330;
      S.put(c, j, x - W * 0.86, y - 72 * k, k); S.put(c, j2, x + W * 0.88, y - 72 * k, k);
      var bx = x + Math.sin(t * 0.8) * W * 0.95, by = y - H * 1.15 + Math.sin(t * 2.3) * 12; S.put(c, S.pic('bee', 70, 70, function (d) { T.draw(d, '🐝', 0, 0, 62); }), bx, by, 0.62, 0, Math.cos(t * 0.8) > 0);
    }
  });

  window.Art = {
    face: face,
    // the orchard under the level path; pts are the level buttons
    orchard: function (W, H, pts) {
      var cv = document.createElement('canvas'), k = Math.min(1.5, window.devicePixelRatio || 1), c = cv.getContext('2d'), r = S.rand(27), i, n; cv.width = W * k; cv.height = H * k; cv.style.cssText = 'position:absolute;left:0;top:0;width:' + W + 'px;height:' + H + 'px'; c.scale(k, k);
      c.fillStyle = S.lin(c, 0, H, ['#a5e070', '#8bd05f', '#9bd968', '#7cc455']); c.fillRect(0, 0, W, H);
      for (i = 0; i < H / 40; i++) O(c, r(0, W), r(0, H), r(40, 110), r(16, 40), i % 2 ? 'rgba(210,250,140,.3)' : 'rgba(50,130,60,.12)');
      for (i = 0; i < W * H / 3600; i++) { if (i % 4) S.tuft(c, r(0, W), r(0, H), r(0.5, 0.9), i % 2 ? '#5aab48' : '#c0ee85'); else S.flower(c, r(0, W), r(0, H), r(0.5, 0.75), ['#fff', '#ff9ac0', '#ffd23f'][i % 3], '#ffb52e', false); }
      var d = 'M' + pts[0][0] + ' ' + (H + 20) + 'L' + pts[0][0] + ' ' + pts[0][1]; for (i = 1; i < pts.length; i++) d += 'C' + pts[i - 1][0] + ' ' + (pts[i - 1][1] - 48) + ' ' + pts[i][0] + ' ' + (pts[i][1] + 48) + ' ' + pts[i][0] + ' ' + pts[i][1];
      P(c, d, null, '#b98a4a', 40); P(c, d, null, '#efd092', 33); P(c, d, null, 'rgba(255,245,210,.55)', 15);
      function free(x, y, m) { return pts.every(function (p) { return Math.hypot(p[0] - x, (p[1] - y)) > m; }); }
      var all = []; for (n = 0; n < H / 9; n++) { var x = r(6, W - 6), y = r(60, H); if (free(x, y - 26, 78) && all.every(function (q) { return Math.hypot(q[0] - x, q[1] - y) > 66; })) all.push([x, y, Math.floor(r(0, 6))]); }
      all.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (q) {
        var x = q[0], y = q[1], col = ['#f03a4a', '#ffa63f', '#8a4fb8'][q[2] % 3];
        if (q[2] < 3) { S.tree(c, x, y, 0.72); [[-14, -58], [10, -76], [20, -52], [-4, -44], [-22, -44]].forEach(function (p) { D(c, x + p[0] * 0.72, y + p[1] * 0.72, 4.2, col); D(c, x + p[0] * 0.72 - 1.2, y + p[1] * 0.72 - 1.4, 1.2, 'rgba(255,255,255,.8)'); }); }
        else if (q[2] === 3) { S.bush(c, x, y, 0.75); [[-18, -14], [0, -24], [16, -12], [-4, -8]].forEach(function (p) { D(c, x + p[0] * 0.8, y + p[1] * 0.8, 4, '#5a74dc'); }); }
        else if (q[2] === 4) T.draw(c, '🧺', x, y - 20, 46); else { O(c, x, y, 20, 5, 'rgba(30,70,30,.25)'); jar(c, x, y, 28, JAMS[n % 5][0], JAMS[n % 5][1], JAMS[n % 5][2]); }
      });
      return cv;
    },
    // shelf with finished jars, tablecloth and basket: the parts of the jar screen that stand still
    room: function (g, w, h, tray) {
      Q(g, 0, 26, w, 13, 0, '#8a5230'); Q(g, 0, 26, w, 8, 0, '#d39a5c'); g.fillStyle = 'rgba(90,40,10,.14)'; g.fillRect(0, 39, w, 8);
      var t = tray; gingham(g, 0, t - 6, w, h - t + 6, 13); g.fillStyle = 'rgba(90,20,20,.18)'; g.fillRect(0, t - 6, w, 4);
      var bh = h - t - 12; g.save(); S.box(g, 6, t + 8, w - 12, bh, 22); g.clip(); g.fillStyle = S.lin(g, t, h, ['#8f5a2c', '#b87a3e', '#a86a32']); g.fillRect(0, t, w, h - t);
      for (var y = 0; y * 13 < bh + 13; y++) for (var x = -1; x * 22 < w + 22; x++) { Q(g, x * 22 + (y % 2 ? 11 : 0) + 1, t + 8 + y * 13, 20, 10, 5, y % 2 ? '#d9a05c' : '#cc924e'); Q(g, x * 22 + (y % 2 ? 11 : 0) + 4, t + 10 + y * 13, 13, 2.6, 1.3, 'rgba(255,240,200,.4)'); }
      g.fillStyle = S.lin(g, t, h, ['rgba(70,25,5,.45)', 'rgba(70,25,5,.12)', 'rgba(70,25,5,.12)']); g.fillRect(0, t, w, h - t); g.restore();
      g.lineWidth = 9; g.strokeStyle = '#7a4520'; S.box(g, 8, t + 9, w - 16, bh - 3, 22); g.stroke(); g.lineWidth = 5; g.strokeStyle = '#dba263'; g.stroke();
    },
    shelfJar: function (c, x, y, w, color, ok) { jar(c, x, y, w, color, 'rgba(255,255,255,.6)', ok ? '#e0a020' : '#9a9a9a'); },
    bee: function (c, x, y, s) { T.draw(c, '🐝', x, y, s); }, snail: function (c, x, y, s) { T.draw(c, '🐌', x, y, s); }
  };
  T.fill(document);
})();
