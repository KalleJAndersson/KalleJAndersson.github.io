/* Faux Paws: how everything looks: the museum at night, the raccoon, the guard and the paintings. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, R = A.R, rnd = A.rnd, lin = A.lin, both = A.both, INK = '#2b2540';
  function glow(size, rgb, a) { return K.pic('gl' + rgb + a + Math.round(size), size, size, function (c) { var g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }, 1); }
  function line(pts, open) { var p = new Path2D(), i; p.moveTo(pts[0][0], pts[0][1]); for (i = 1; i < pts.length - 1; i++) p.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); if (pts.length > 1) p.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); if (!open) p.closePath(); return p; }
  // paper, with the colour of the painting's wall behind it (tint 0 to 1)
  function paper(c, back, tint) { c.fillStyle = '#fbf6ea'; c.fillRect(-8, -8, 116, 116); if (tint > 0) { c.globalAlpha = tint; c.fillStyle = back; c.fillRect(-8, -8, 116, 116); c.globalAlpha = tint * 0.5; c.fillStyle = 'rgba(255,255,255,.35)'; for (var i = 0; i < 9; i++) { c.save(); c.translate(rnd(i) * 100, rnd(i + 5) * 100); c.rotate(-0.6); c.fillRect(-22, -2.5, 44, 5); c.restore(); } c.globalAlpha = 1; } }
  // The original, in a 100 x 100 box.
  function original(c, s) { paper(c, s.back, 1); var p = new Path2D(s.d + 'Z'); c.save(); c.translate(1.6, 2.4); c.fillStyle = 'rgba(50,30,70,.18)'; c.fill(p); c.restore(); c.fillStyle = s.fill; c.fill(p); s.more(c, A); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke(p); }
  function box(p) { var a = [1e9, 1e9, -1e9, -1e9]; p.forEach(function (q) { a[0] = Math.min(a[0], q[0]); a[1] = Math.min(a[1], q[1]); a[2] = Math.max(a[2], q[0]); a[3] = Math.max(a[3], q[1]); }); return a; }
  // The player's copy: the line they drew, painted like the original as far as it goes. t: 0 only the line, 1 done.
  function copy(c, s, twist, pts, t) {
    var p = line(pts), a = box(s.pts), b = box(pts), sx = (b[2] - b[0]) / (a[2] - a[0]), sy = (b[3] - b[1]) / (a[3] - a[1]); paper(c, s.back, t);
    if (t > 0) {
      c.save(); c.beginPath(); c.rect(-8, b[1] - 6 + (b[3] - b[1] + 12) * (1 - Math.min(1, t * 1.6)), 116, 130); c.clip(); c.fillStyle = s.fill; c.fill(p); c.restore();
      if (t > 0.55) { c.save(); c.globalAlpha = Math.min(1, (t - 0.55) * 4); c.translate(b[0], b[1]); c.scale(sx, sy); if (twist === 'mirror') { c.translate(a[2] - a[0], 0); c.scale(-1, 1); } if (twist === 'flip') { c.translate(0, a[3] - a[1]); c.scale(1, -1); } c.translate(-a[0], -a[1]); s.more(c, A); c.restore(); }
    }
    c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 2.8; c.stroke(p);
  }
  // A gold frame whose picture is `size` wide; the picture itself is drawn on top, in the middle.
  function frame(size, plain) {
    var e = size * 0.09; return K.pic('frame' + Math.round(size) + plain, size + e * 2 + 12, size + e * 2 + 12, function (c) {
      var w = size + e * 2, i, x; c.translate(6, 6); R(c, 0, 4, w, w, e * 0.5, 'rgba(20,10,40,.35)'); R(c, 0, 0, w, w, e * 0.5, lin(c, 0, w, '#ffe08a', '#e0a035', '#b8741f')); R(c, e * 0.26, e * 0.26, w - e * 0.52, w - e * 0.52, e * 0.35, lin(c, 0, w, '#b8741f', '#e8b04a', '#ffe9a8')); R(c, e * 0.5, e * 0.5, w - e, w - e, e * 0.25, lin(c, 0, w, '#f7cd6a', '#cf8d2c')); R(c, e * 0.86, e * 0.86, w - e * 1.72, w - e * 1.72, 2, '#7d4a16');
      if (!plain) { for (i = 0; i < 4; i++) { c.save(); c.translate(w / 2, w / 2); c.rotate(i * 1.5708); c.translate(-w / 2 + e * 0.5, -w / 2 + e * 0.5); D(c, 0, 0, e * 0.72, '#d9962f'); D(c, 0, 0, e * 0.56, '#ffdf8a'); for (x = 0; x < 5; x++) O(c, Math.cos(x * 1.257) * e * 0.3, Math.sin(x * 1.257) * e * 0.3, e * 0.17, e * 0.17, '#d9962f'); D(c, 0, 0, e * 0.15, '#fff6d0'); c.restore(); } for (i = 1; i < 12; i++) both(function (s) { D(c, w * i / 12, s < 0 ? e * 0.5 : w - e * 0.5, e * 0.12, '#fff0bd'); D(c, s < 0 ? e * 0.5 : w - e * 0.5, w * i / 12, e * 0.12, '#fff0bd'); }); }
    });
  }
  // The room: wall, moonlight, lamp and floor. y: where the floor begins; the easel is at x, size s.
  function museum(w, h, L) {
    return function (c) {
      var i, x, y = L.floor, m; c.fillStyle = lin(c, 0, y, '#2b3f73', '#3c5a8f', '#4f78a3'); c.fillRect(0, 0, w, h);
      for (x = -20; x < w + 40; x += 44) for (i = 0; i * 52 < y; i++) { c.save(); c.translate(x + (i % 2) * 22, i * 52 + 20); P(c, 'M0 -9 Q7 0 0 9 Q-7 0 0 -9Z M-9 0 Q0 5 9 0 Q0 -5 -9 0Z', 'rgba(255,255,255,.045)'); c.restore(); }
      // pictures on the wall, seen where the window is wide
      if (w > 760) [0.12, 0.88, 0.27, 0.73].forEach(function (k, n) { if (n > 1 && w < 1180) return; var s = root.Shapes[[5, 13, 21, 9][n]], z = n > 1 ? 96 : 140, px = w * k - z / 2, py = h * (n > 1 ? 0.16 : 0.24); c.drawImage(frame(z, 1), px - z * 0.09 - 6, py - z * 0.09 - 6, z * 1.18 + 12, z * 1.18 + 12); c.save(); c.translate(px, py); c.scale(z / 100, z / 100); c.beginPath(); c.rect(0, 0, 100, 100); c.clip(); original(c, s); c.restore(); c.fillStyle = 'rgba(30,30,80,.32)'; c.fillRect(px, py, z, z); });
      c.fillStyle = '#e9d9b8'; c.fillRect(0, y - 74, w, 7); c.fillStyle = lin(c, y - 67, y, '#7c3f4c', '#5f2c3d'); c.fillRect(0, y - 67, w, 60); for (x = 6; x < w; x += 58) { c.strokeStyle = 'rgba(255,220,190,.16)'; c.lineWidth = 2; K.box(c, x, y - 58, 46, 42, 4); c.stroke(); } c.fillStyle = '#e9d9b8'; c.fillRect(0, y - 9, w, 9);
      c.fillStyle = lin(c, y, h, '#a8693f', '#5f3429'); c.fillRect(0, y, w, h - y); for (i = 1; i < 5; i++) { c.fillStyle = 'rgba(50,20,20,.18)'; c.fillRect(0, y + (h - y) * i * i / 25, w, 2); } for (i = -8; i < 9; i++) P(c, 'M' + (w / 2 + i * 48) + ' ' + y + ' L' + (w / 2 + i * 120) + ' ' + h, null, 'rgba(50,20,20,.14)', 2);
      O(c, w / 2, y + (h - y) * 0.42, Math.min(w * 0.47, 300), (h - y) * 0.27, '#b8324f'); O(c, w / 2, y + (h - y) * 0.42, Math.min(w * 0.47, 300) - 12, (h - y) * 0.27 - 9, null); c.strokeStyle = '#ffcf6a'; c.lineWidth = 3; c.beginPath(); c.ellipse(w / 2, y + (h - y) * 0.42, Math.min(w * 0.47, 300) - 10, (h - y) * 0.27 - 8, 0, 0, 7); c.stroke();
      // lamp light on the easel
      m = L.x + L.s / 2; var g = c.createLinearGradient(0, L.y - 60, 0, y + 60); g.addColorStop(0, 'rgba(255,240,190,.42)'); g.addColorStop(1, 'rgba(255,240,190,.04)'); P(c, 'M' + (m - 34) + ' ' + (L.y - 62) + ' L' + (m + 34) + ' ' + (L.y - 62) + ' L' + (m + L.s * 0.78) + ' ' + (y + 46) + ' L' + (m - L.s * 0.78) + ' ' + (y + 46) + 'Z', g);
      // the easel
      P(c, 'M' + (m - L.s * 0.2) + ' ' + (L.y + L.s * 0.6) + ' L' + (m - L.s * 0.42) + ' ' + (y + 52) + ' M' + (m + L.s * 0.2) + ' ' + (L.y + L.s * 0.6) + ' L' + (m + L.s * 0.42) + ' ' + (y + 52) + ' M' + m + ' ' + (L.y - 40) + ' V' + (y + 22), null, '#6d4024', 13); P(c, 'M' + (m - L.s * 0.2) + ' ' + (L.y + L.s * 0.6) + ' L' + (m - L.s * 0.42) + ' ' + (y + 52) + ' M' + (m + L.s * 0.2) + ' ' + (L.y + L.s * 0.6) + ' L' + (m + L.s * 0.42) + ' ' + (y + 52), null, '#a8683a', 7);
      R(c, L.x - L.s * 0.13, L.y + L.s * 1.09 + 4, L.s * 1.26, 13, 5, '#a8683a'); R(c, L.x - L.s * 0.13, L.y + L.s * 1.09 + 4, L.s * 1.26, 5, 3, '#cf935e');
    };
  }
  // The raccoon with beret and brush. mood: 'look', 'work', 'joy', 'oops'. Looks to the right; about 150 x 190.
  function raccoon(size, mood) {
    return A.unit('rac' + mood, 200, 220, size, function (c) {
      var F = ['#a9b3c6', '#7f8aa3', '#5a6480'], i; c.translate(-8, 14);
      P(c, 'M-34 78 Q-92 80 -84 30 Q-80 6 -62 8 Q-56 40 -32 52Z', F[1]); c.save(); c.clip(new Path2D('M-34 78 Q-92 80 -84 30 Q-80 6 -62 8 Q-56 40 -32 52Z')); for (i = 0; i < 4; i++) P(c, 'M-96 ' + (22 + i * 19) + ' Q-66 ' + (8 + i * 20) + ' -36 ' + (32 + i * 17), null, '#3d4560', 8); c.restore();
      O(c, 0, 58, 40, 38, lin(c, 20, 96, F[0], F[1])); O(c, 2, 64, 25, 27, '#e6eaf2'); both(function (s) { O(c, s * 22, 92, 17, 8, '#3d4560'); });
      // striped shirt
      c.save(); c.beginPath(); c.ellipse(0, 58, 40, 38, 0, 0, 7); c.clip(); c.fillStyle = '#fff'; c.fillRect(-44, 24, 88, 44); c.fillStyle = '#e0506a'; for (i = 0; i < 3; i++) c.fillRect(-44, 32 + i * 13, 88, 6); c.restore();
      var up = mood === 'joy' ? 'M30 44 Q56 30 58 2' : mood === 'oops' ? 'M30 46 Q48 40 34 12' : mood === 'work' ? 'M30 44 Q58 40 66 14' : 'M30 48 Q54 60 60 40', e = mood === 'joy' ? [58, 0] : mood === 'oops' ? [34, 10] : mood === 'work' ? [67, 11] : [61, 37];
      if (mood !== 'oops') { c.save(); c.translate(e[0], e[1]); c.rotate(mood === 'work' ? 0.5 : 0.2); R(c, -3, -44, 6, 54, 3, '#c98a4a'); R(c, -4.5, -52, 9, 12, 2, '#d0d6e2'); P(c, 'M-5 -51 Q-7 -64 0 -72 Q7 -64 5 -51Z', mood === 'joy' ? '#ffcf4a' : '#e0506a'); c.restore(); }
      P(c, up, null, F[1], 14); D(c, e[0], e[1], 9, '#3d4560'); P(c, mood === 'joy' ? 'M-30 44 Q-56 30 -56 4' : mood === 'oops' ? 'M-30 46 Q-48 40 -34 12' : 'M-30 46 Q-46 60 -30 72', null, F[1], 14); D(c, mood === 'joy' ? -56 : mood === 'oops' ? -34 : -28, mood === 'joy' ? 2 : mood === 'oops' ? 10 : 73, 9, '#3d4560');
      if (mood === 'look' || mood === 'work') { O(c, -14, 76, 23, 16, '#e8b06e', -0.2); O(c, -8, 80, 4, 3.4, '#a8683a'); [['#e0506a', -28, 72], ['#ffcf4a', -20, 66], ['#4fa8f0', -9, 67], ['#5cb85a', -1, 73]].forEach(function (d) { D(c, d[1], d[2], 4, d[0]); }); }
      // head
      both(function (s) { D(c, s * 34, -44, 17, F[2]); D(c, s * 34, -42, 9.5, '#f0c3c8'); }); P(c, 'M-52 -8 Q-50 -54 0 -56 Q50 -54 52 -8 Q44 24 0 28 Q-44 24 -52 -8Z', lin(c, -56, 28, F[0], F[1])); P(c, 'M-52 -6 Q-30 -24 -8 -12 L0 -40 L8 -12 Q30 -24 52 -6 Q40 24 0 28 Q-40 24 -52 -6Z', '#eef1f7'); both(function (s) { P(c, 'M' + s * 5 + ' -8 Q' + s * 16 + ' -26 ' + s * 36 + ' -18 Q' + s * 50 + ' -8 ' + s * 46 + ' 4 Q' + s * 24 + ' 14 ' + s * 9 + ' 6Z', '#3d4560'); });
      both(function (s) { var x = s * 22 + (mood === 'look' || mood === 'work' ? 2 : 0); if (mood === 'joy') P(c, 'M' + (x - 8) + ' -3 q8 -11 16 0', null, '#fff', 4.4); else { D(c, x, -6, mood === 'oops' ? 10.5 : 9, '#fff'); D(c, x + (mood === 'oops' ? 0 : 2.4), -6 - (mood === 'oops' ? 0 : 1), mood === 'oops' ? 3 : 5.4, INK); D(c, x, -9, 2, '#fff'); } });
      O(c, 0, 9, 7.5, 5.6, INK); O(c, -2, 7, 2.6, 1.6, 'rgba(255,255,255,.6)'); if (mood === 'oops') O(c, 0, 21, 5, 4.6, '#8c2f45'); else P(c, 'M-9 15 Q0 24 9 15', null, INK, 3);
      P(c, 'M-42 -42 Q-52 -74 2 -76 Q58 -76 44 -44 Q0 -58 -42 -42Z', '#d8344f'); P(c, 'M-42 -42 Q0 -60 44 -44', null, '#a8283f', 5); P(c, 'M4 -76 q2 -9 8 -10', null, '#a8283f', 5); O(c, -16, -62, 12, 5, 'rgba(255,255,255,.3)', -0.3);
    });
  }
  // The guard, a walrus. mood: 0 asleep on duty, 1 awake, 2 cross, 3 blowing the whistle
  function guard(size, mood) {
    return A.unit('gu' + mood, 190, 220, size, function (c) {
      c.translate(0, 14); P(c, 'M-52 96 Q-66 20 -30 10 H30 Q66 20 52 96Z', lin(c, 10, 96, '#3f5fae', '#2b407f')); O(c, 0, 66, 26, 30, '#34509a'); for (var i = 0; i < 3; i++) D(c, 0, 38 + i * 19, 4, '#ffcf4a'); P(c, 'M-46 78 H46', null, '#22315f', 9); R(c, -9, 72, 18, 12, 3, '#ffcf4a'); P(c, 'M24 26 l9 -6 l9 6 v8 q-9 9 -18 0Z', '#ffcf4a');
      both(function (s) { O(c, s * 22, 96, 18, 8, '#22264a'); P(c, 'M' + s * 44 + ' 32 Q' + s * 62 + ' 52 ' + s * 50 + ' 74', null, '#3f5fae', 16); });
      O(c, 0, -14, 46, 40, lin(c, -54, 26, '#c79a86', '#a3735f')); both(function (s) { P(c, 'M' + s * 12 + ' 10 Q' + s * 17 + ' 32 ' + s * 11 + ' 42 Q' + s * 6 + ' 32 ' + s * 5 + ' 12Z', '#fffaf0'); O(c, s * 15, 4, 20, 16, '#e3c0ae'); [[10, 0], [20, 3], [14, 9]].forEach(function (d) { D(c, s * d[0], d[1], 1.8, '#8a5a48'); }); P(c, 'M' + s * 20 + ' 14 q' + s * 6 + ' 8 ' + s * 12 + ' 8 M' + s * 26 + ' 10 q' + s * 6 + ' 5 ' + s * 12 + ' 4', null, '#f5e6d8', 3.4); }); O(c, 0, -8, 8.5, 6, '#4a2f35');
      both(function (s) { var x = s * 19, y = -24; if (mood === 0) P(c, 'M' + (x - 8) + ' ' + y + ' q8 7 16 0', null, INK, 4); else { D(c, x, y, 8.5, '#fff'); D(c, x - (mood > 1 ? 3 : 2), y + 1, mood > 1 ? 3.6 : 4.6, INK); } P(c, 'M' + (x - s * 11) + ' ' + (y - (mood > 1 ? 7 : 12)) + ' L' + (x + s * 11) + ' ' + (y - (mood > 1 ? 16 : 12)), null, '#6a4438', 6); });
      if (mood === 3) { R(c, -26, 14, 26, 14, 5, '#ffcf4a'); D(c, -5, 21, 11, '#ffcf4a'); D(c, -5, 21, 4, '#a8741f'); }
      P(c, 'M-44 -40 Q-46 -62 -34 -72 Q0 -86 34 -72 Q46 -62 44 -40 Q0 -54 -44 -40Z', '#2f4a92'); P(c, 'M-46 -39 Q0 -56 46 -39 Q30 -30 0 -40 Q-30 -30 -46 -39Z', '#1d2a55'); D(c, 0, -60, 7.5, '#ffcf4a');
    });
  }
  function stamp(pct, ok, great) { return A.unit('stamp' + pct + ok + great, 170, 90, 110, function (c) { var C = great ? '#e89f1c' : ok ? '#2f9e6e' : '#d8344f'; c.rotate(-0.12); c.globalAlpha = 0.93; R(c, -76, -34, 152, 68, 14, '#fff'); c.globalAlpha = 1; c.strokeStyle = C; c.lineWidth = 6; K.box(c, -70, -28, 140, 56, 10); c.stroke(); c.font = '900 46px ' + A.FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = C; c.fillText(pct + '%', 0, 3); }); }
  // What today's twist is, as a picture.
  function sign(twist, size) {
    return A.sticker('sign' + twist, size, function (c) {
      if (twist === 'mirror' || twist === 'flip') { D(c, 0, 0, 40, '#a874f0'); c.save(); if (twist === 'flip') c.rotate(1.5708); P(c, 'M0 -26 V26', null, 'rgba(255,255,255,.8)', 4); P(c, 'M-8 -15 V15 L-29 15Z', '#fff'); P(c, 'M8 -15 V15 L29 15Z', '#ffe27a'); c.restore(); }
      if (twist === 'ghost') { D(c, 0, 0, 40, '#3f7fd0'); P(c, 'M-20 24 V-6 Q-18 -28 0 -28 Q18 -28 20 -6 V24 L10 16 L0 25 L-10 16Z', '#fff'); D(c, -7, -8, 4, INK); D(c, 7, -8, 4, INK); }
      if (twist === 'torch') { D(c, 0, 0, 40, '#2b2540'); P(c, 'M-6 4 L-26 -22 Q0 -36 22 -18Z', 'rgba(255,235,150,.85)'); c.rotate(0.35); R(c, -8, 0, 16, 28, 4, '#e0506a'); R(c, -11, -5, 22, 11, 3, '#c9d2e2'); }
    }, '#fff');
  }
  root.Draw = { glow: glow, line: line, paper: paper, original: original, copy: copy, frame: frame, museum: museum, raccoon: raccoon, guard: guard, stamp: stamp, sign: sign };
})(window);
