/* Germ Rocket: the five rooms and the title scene. Things and people come from shared/toons.js.
 * Art.wall(c, room, px, w, y0, time): the far wall, px scrolled. Each room is a strip that is painted once and repeated. */
(function (root) {
  'use strict';
  var S = root.Scenery, T = root.Toons, P = S.path, R = S.box, D = S.disc, O = S.oval, G = 560, SEG = 480, TOP = 760;
  var LOOK = {
    library: { wall: ['#f3dcae', '#d9b27a'], floor: ['#a9683a', '#6f4026'], line: 'rgba(60,25,10,.25)' },
    wedding: { wall: ['#fff3e4', '#f6d6cf'], floor: ['#e58aa8', '#b85a80'], line: 'rgba(255,255,255,.3)' },
    cinema: { wall: ['#2b1c40', '#4a2550'], floor: ['#8f2438', '#561424'], line: 'rgba(0,0,0,.25)' },
    royal: { wall: ['#a82a3e', '#7a1c34'], floor: ['#f1e6cf', '#c9b48c'], line: 'rgba(120,80,40,.28)' },
    exam: { wall: ['#d3e8dc', '#a9cdbd'], floor: ['#d0a06a', '#94683f'], line: 'rgba(70,35,10,.22)' }
  };
  var BOOK = ['#d9483b', '#3f8fd0', '#4fae58', '#e6a93a', '#8d6fe0', '#e86f9d'];
  function books(c, x, y, w, r) { for (var q = x; q < x + w - 9;) { var bw = r(8, 14), bh = r(34, 48); if (r() < 0.1) { q += 12; continue; } R(c, q, y - bh, bw - 1, bh, 2, BOOK[Math.floor(r(0, 6))]); c.fillStyle = 'rgba(255,245,210,.65)'; c.fillRect(q + 1.5, y - bh + 7, bw - 4, 3); q += bw; } }
  function win(c, x, y, w, h, colors) {   // a tall round-topped window
    P(c, 'M' + x + ' ' + (y + h) + ' V' + (y + w / 2) + ' A' + w / 2 + ' ' + w / 2 + ' 0 0 1 ' + (x + w) + ' ' + (y + w / 2) + ' V' + (y + h) + 'Z', '#fff'); c.save(); c.beginPath(); c.moveTo(x + 7, y + h - 7); c.lineTo(x + 7, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2 - 7, 3.1416, 0); c.lineTo(x + w - 7, y + h - 7); c.closePath(); c.clip();
    if (colors) { for (var j = 0; j < h / 44; j++) for (var i = 0; i < 3; i++) { c.fillStyle = colors[(i * 2 + j) % colors.length]; c.fillRect(x + i * w / 3, y + j * 44, w / 3, 44); } for (i = 1; i < 3; i++) P(c, 'M' + (x + i * w / 3) + ' ' + y + ' V' + (y + h), null, '#6d5a7a', 4); for (j = 1; j < h / 44; j++) P(c, 'M' + x + ' ' + (y + j * 44) + ' H' + (x + w), null, '#6d5a7a', 4); c.lineWidth = 5; c.strokeStyle = '#6d5a7a'; c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(x + w / 2, y + w * 0.62, w * 0.24, 0, 6.3); c.fill(); c.stroke(); }
    else { c.fillStyle = S.lin(c, y, y + h, ['#5fbcf0', '#d9f4ff']); c.fillRect(x, y, w, h); S.cloud(c, x + w * 0.6, y + h * 0.4, 0.55); S.bush(c, x + w * 0.3, y + h, 1.3); c.fillStyle = '#fff'; c.fillRect(x + w / 2 - 3, y, 6, h); c.fillRect(x, y + h * 0.5, w, 6); }
    c.restore();
  }
  function chandelier(c, x, y) { P(c, 'M' + x + ' -200V' + (y - 24), null, '#c98a24', 4); S.glow(c, x, y - 6, 120, '255,220,140', 0.5); P(c, 'M' + (x - 50) + ' ' + (y - 10) + ' Q' + (x - 40) + ' ' + (y + 22) + ' ' + x + ' ' + (y + 20) + ' Q' + (x + 40) + ' ' + (y + 22) + ' ' + (x + 50) + ' ' + (y - 10) + 'M' + (x - 25) + ' ' + (y - 8) + ' Q' + (x - 20) + ' ' + (y + 14) + ' ' + x + ' ' + (y + 14) + ' Q' + (x + 20) + ' ' + (y + 14) + ' ' + (x + 25) + ' ' + (y - 8), null, '#ffcf4a', 5); D(c, x, y - 18, 9, '#ffcf4a'); [-50, -25, 25, 50].forEach(function (d) { R(c, x + d - 3.5, y - 24, 7, 15, 2, '#fff6e2'); O(c, x + d, y - 30, 4, 7, '#ffb52e'); O(c, x + d, y - 28, 2, 4, '#fff6c0'); }); [-34, 0, 34].forEach(function (d) { D(c, x + d, y + 26, 4, '#dff5ff'); }); }
  var PAINT = {
    library: function (c, r) {
      [[8, 0], [318, 1]].forEach(function (q) {
        var x = q[0], s; R(c, x - 5, 92, 158, G - 92, 6, '#6d3f22'); R(c, x + 4, 104, 140, G - 104, 3, '#4a2814'); R(c, x - 11, 82, 170, 16, 5, '#8f5630');
        for (s = 0; s < 6; s++) { var y = 172 + s * 72; books(c, x + 8, y, 134, r); R(c, x + 2, y, 144, 9, 2, '#8f5630'); c.fillStyle = 'rgba(255,220,170,.25)'; c.fillRect(x + 2, y, 144, 2.4); }
        if (q[1]) { P(c, 'M' + (x + 30) + ' ' + G + ' L' + (x + 52) + ' 96M' + (x + 66) + ' ' + G + ' L' + (x + 86) + ' 96', null, '#d9a05b', 7); for (s = 0; s < 9; s++) P(c, 'M' + (x + 32 + s * 2.3) + ' ' + (520 - s * 48) + ' h36', null, '#d9a05b', 6); }
      });
      win(c, 194, 120, 92, 210); R(c, 178, 330, 124, 12, 4, '#8f5630'); T.draw(c, '🌵', 214, 306, 44); T.draw(c, '📚', 262, 308, 40);
      R(c, 174, 470, 132, 12, 4, '#8f5630'); R(c, 186, 482, 10, 78, 2, '#6d3f22'); R(c, 284, 482, 10, 78, 2, '#6d3f22'); P(c, 'M240 470V440', null, '#c98a24', 5); P(c, 'M212 442Q216 414 240 414Q264 414 268 442Z', '#3f9d5f'); S.glow(c, 240, 452, 60, '255,240,170', 0.6); T.draw(c, '📚', 198, 452, 34);
    },
    wedding: function (c) {
      [0, 240].forEach(function (x, i) { R(c, x + 4, 40, 34, G - 40, 4, '#efe0d6'); R(c, x + 9, 40, 9, G - 40, 3, '#fffaf5'); R(c, x - 4, 74, 50, 14, 5, '#e0cabf'); win(c, x + 78, 110, 122, 260, i ? ['#8fd0f2', '#c3a6ff', '#ffb5d4'] : ['#ffb5d4', '#ffd98a', '#a5e0b0']);
        P(c, 'M' + (x + 20) + ' 60Q' + (x + 140) + ' 130 ' + (x + 260) + ' 60', null, '#5fa84f', 9); for (var k = 0; k < 9; k++) { var u = k / 8, gx = x + 20 + u * 240, gy = 60 + 70 * 2 * u * (1 - u); D(c, gx, gy, 9, ['#ff94bf', '#fff', '#ffd98a'][k % 3]); D(c, gx, gy, 3.4, '#f2b01c'); }
        // pews
        R(c, x + 50, 452, 176, 22, 6, '#a8683a'); R(c, x + 54, 474, 168, 50, 3, '#c98a4b'); R(c, x + 46, 520, 184, 12, 4, '#a8683a'); R(c, x + 56, 532, 12, 28, 2, '#7d4a24'); R(c, x + 208, 532, 12, 28, 2, '#7d4a24'); T.draw(c, '💐', x + 60, 446, 42); });
      [90, 320].forEach(function (x, i) { T.person(c, i ? '🤵' : '👴', x + 60, 534, 118); T.person(c, i ? '👩‍🦰' : '👸', x + 118, 534, 112); R(c, x - 8, 474, 158, 50, 3, '#c98a4b'); R(c, x - 14, 462, 170, 16, 5, '#a8683a'); });
    },
    cinema: function (c) {
      var x, i; for (x = 0; x < SEG; x += 40) { c.fillStyle = 'rgba(255,255,255,.03)'; c.fillRect(x, -200, 20, G + 200); }
      [60, 300].forEach(function (q) { S.glow(c, q + 60, 420, 90, '255,190,110', 0.45); P(c, 'M' + (q + 46) + ' 420H' + (q + 74) + 'L' + (q + 68) + ' 444H' + (q + 52) + 'Z', '#ffcf6a'); });
      for (var row = 0; row < 2; row++) for (i = 0; i < 6; i++) { x = i * 80 + row * 40; if (row === 0 && i % 2) T.person(c, ['👩‍🍳', '🤠', '👵'][(i - 1) / 2], x + 36, 560, 104); R(c, x + 6, 478 + row * 34, 62, 90, 16, row ? '#8f1f38' : '#5e1428'); R(c, x + 12, 484 + row * 34, 50, 60, 12, row ? '#b52c48' : '#7a1c34'); }
    },
    royal: function (c) {
      var x, y; for (x = 0; x < SEG; x += 60) for (y = -160; y < 400; y += 60) { var ox = x + (y / 60 % 2 ? 30 : 0); P(c, 'M' + ox + ' ' + (y - 14) + 'q16 12 0 28q-16 -16 0 -28Z', 'rgba(255,205,110,.2)'); D(c, ox, y + 22, 3, 'rgba(255,205,110,.2)'); }
      c.fillStyle = '#5e1428'; c.fillRect(0, 408, SEG, G - 408); R(c, -10, 400, SEG + 20, 12, 0, '#ffcf4a'); for (x = 10; x < SEG; x += 80) R(c, x, 426, 62, 60, 4, '#7a1c34');
      ['👸', '🧙', '🤴', '👵'].forEach(function (who, i) { var fx = 30 + i * 120, fy = 214 + i % 2 * 18; R(c, fx - 8, fy - 8, 86, 112, 6, '#c98a24'); R(c, fx - 3, fy - 3, 76, 102, 4, '#ffd95e'); c.save(); c.beginPath(); c.rect(fx + 3, fy + 3, 64, 90); c.clip(); c.fillStyle = ['#4a6a8f', '#3f7a5f', '#6b4a7a', '#8a6a3f'][i]; c.fillRect(fx, fy, 70, 96); T.person(c, who, fx + 35, fy + 142, 126); c.restore(); });
      chandelier(c, 120, 130); chandelier(c, 360, 130);
      R(c, -10, 492, SEG + 20, 30, 0, '#fffaf0'); for (x = 0; x < SEG; x += 24) D(c, x + 12, 520, 12, '#fffaf0'); c.fillStyle = '#e6dcc6'; c.fillRect(-10, 498, SEG + 20, 3); [40, 200, 330].forEach(function (q, i) { T.draw(c, ['🕯️', '🍲', '🎂'][i], q, 472, 50); }); [110, 270, 420].forEach(function (q) { O(c, q, 491, 22, 5, '#dfe6f2'); O(c, q, 489, 14, 3, '#fff'); });
      [70, 240, 410].forEach(function (q) { R(c, q, 528, 13, 32, 3, '#8a5228'); });
    },
    exam: function (c) {
      R(c, 24, 150, 260, 160, 8, '#a8703a'); R(c, 33, 159, 242, 142, 4, S.lin(c, 159, 301, ['#3f7a5a', '#2c5a44'])); c.fillStyle = 'rgba(255,255,255,.92)'; c.textAlign = 'center'; c.font = '700 25px "Comic Sans MS", "Marker Felt", cursive'; c.fillText('x² + 2x − 8 = 0', 154, 200); c.font = '700 22px "Comic Sans MS", "Marker Felt", cursive'; c.fillText('NO SNEEZING!', 154, 250); P(c, 'M70 264q80 10 168 -2', null, 'rgba(255,255,255,.8)', 3); R(c, 24, 306, 260, 10, 4, '#c98a4b'); R(c, 60, 301, 30, 6, 2, '#fff'); R(c, 200, 299, 34, 8, 2, '#e2574c');
      win(c, 330, 130, 104, 190); D(c, 154, 100, 33, INK); D(c, 154, 100, 28, '#fff'); for (var i = 0; i < 12; i++) D(c, 154 + Math.cos(i * 0.5236) * 23, 100 + Math.sin(i * 0.5236) * 23, 1.8, INK); P(c, 'M154 100V82M154 100L166 106', null, INK, 4);
      c.fillStyle = 'rgba(60,110,90,.25)'; c.fillRect(0, 404, SEG, 5);
      [0, 160, 320].forEach(function (x, k) { T.person(c, ['👩‍🦰', '🧔', '🧑'][k], x + 80, 544, 106, { mood: 'shock' }); R(c, x + 24, 480, 112, 12, 4, '#e0ad72'); R(c, x + 24, 490, 112, 5, 2, '#a8703a'); R(c, x + 32, 494, 9, 66, 2, '#6b7687'); R(c, x + 119, 494, 9, 66, 2, '#6b7687'); c.save(); c.translate(x + 62, 477); c.rotate(-0.05); R(c, -18, -4, 36, 6, 1, '#fff'); c.restore(); T.draw(c, '🖊️', x + 106, 468, 26); });
    }
  };
  var INK = S.INK;
  function strip(id) { return S.pic('room' + id, SEG, TOP, function (c) { c.translate(-SEG / 2, -TOP / 2 + TOP - G); PAINT[id](c, S.rand(9)); }); }
  // y0: the top edge of the view in the same measure as the floor at 560.
  function wall(c, id, px, w, y0, time) {
    var L = LOOK[id], p = strip(id);
    c.fillStyle = L.wall[0]; c.fillRect(0, Math.min(y0, 0) - 40, w, G + 80 - Math.min(y0, 0)); c.fillStyle = S.lin(c, 0, G, L.wall); c.fillRect(0, 0, w, G);
    if (id === 'cinema') {
      var sx = 26 - px * 0.3 % 1200; if (sx < -700) sx += 1200;
      S.glow(c, sx + 280, 250, 420, '160,200,255', 0.28 + Math.sin(time * 5) * 0.04); R(c, sx - 10, 108, 580, 274, 8, '#17102a'); c.fillStyle = S.lin(c, 118, 372, ['#8fd3f2', '#ffe3b0']); c.fillRect(sx, 118, 560, 254); O(c, sx + 140, 384, 200, 60, '#7ab85a'); c.fillStyle = '#5f9a48'; c.fillRect(sx, 342, 560, 30); c.fillStyle = '#17102a'; c.fillRect(sx - 10, 372, 580, 12);
      T.draw(c, '🐔', sx + 200 + Math.sin(time) * 34, 266, 150); T.person(c, '🤠', sx + 400 + Math.sin(time * 1.3) * 26, 350, 90, { run: time * 2, mood: 'shock', arms: 'up' });
    }
    for (var x = -(((px % SEG) + SEG) % SEG); x < w; x += SEG) c.drawImage(p, x, G - TOP, SEG, TOP);
    c.fillStyle = 'rgba(40,20,40,.16)'; c.fillRect(0, G - 5, w, 5);
  }
  function floor(c, id, camX, w, h) {
    var L = LOOK[id], i, x; c.fillStyle = S.lin(c, G, G + 160, L.floor); c.fillRect(camX, G, w, h); c.fillStyle = L.line; c.fillRect(camX, G, w, 5);
    for (i = Math.floor(camX / 80); i * 80 < camX + w; i++) { x = i * 80; c.fillRect(x, G, 2.4, 52); c.fillRect(x + 40, G + 54, 2.4, 60); } c.fillRect(camX, G + 52, w, 2.4); c.fillRect(camX, G + 114, w, 2.4);
  }

  // ---------- title ----------
  var room = 'library';
  function line() { var b = document.querySelector('.track').getBoundingClientRect(); return b.height ? Math.round(b.bottom - 14) : Math.round(root.innerHeight * 0.4); }
  function still(c, w, h) {
    var y = line(), k = Math.max(0.8, Math.min(1, h / 900));
    c.save(); c.translate(0, y - G * k); c.scale(k, k); wall(c, room, 0, w / k, -(y / k), 1); floor(c, room, 0, w / k, h / k); c.restore();
    c.fillStyle = S.lin(c, y + 60, h, ['rgba(0,0,0,0)', 'rgba(30,14,30,.5)']); c.fillRect(0, y + 60, w, h);
  }
  function live(c, w, h, t, scene) {
    if (scene === 'play') return;
    var y = line() + 10, u = t % 4.2, x0 = w / 2 - Math.min(130, w * 0.32), go = Math.max(0, u - 1.7), k = 124, i, p = Math.min(1, u / 1.7);
    O(c, x0, y, 34, 7, 'rgba(40,20,20,.22)');
    if (go === 0) T.person(c, 'sneezer', x0, y, k, { mood: u > 0.5 ? 'strain' : undefined, rot: -p * 0.45, arms: p > 0.6 ? 'up' : undefined });
    else {
      var x = x0 + go * 260, yy = y - 70 - Math.sin(Math.min(1, go / 1.6) * 3.1416) * 90;
      for (i = 0; i < 9; i++) { var g = Math.min(1, go * 1.5 + i * 0.03); c.globalAlpha = Math.max(0, 1 - g); if (i % 3) D(c, x0 - g * (40 + i * 12), y - 80 + (i - 4) * g * 18, 5, '#a9dcff'); else T.draw(c, '🦠', x0 - g * (50 + i * 11), y - 80 + (i - 4) * g * 18, 28); } c.globalAlpha = 1;
      T.person(c, 'sneezer', x, yy + 60, k, { mood: 'sneeze', rot: go * 5, arms: 'up' });
    }
    for (i = 0; i < 3; i++) T.draw(c, '🦠', w * (0.12 + i * 0.38) + Math.sin(t * 0.8 + i * 2) * 14, y - 150 - i % 2 * 40 + Math.cos(t + i) * 10, 34);
  }
  var scene = S.mount({ still: still, live: live, follow: true });
  root.Art = { wall: wall, floor: floor, room: function (id) { room = id; scene.redraw(); } };
})(window);
