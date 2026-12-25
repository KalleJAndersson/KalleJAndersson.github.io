/* Pop Post: the sorting room, inside the game and around it on wide screens, painted with shared/scenery.js. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, oval = S.oval, path = S.path, lin = S.lin;
  function parcel(c, x, y, w, h, i) { var P = [['#eab678', '#c98a50'], ['#ff9d8a', '#e06a5c'], ['#8fcdf0', '#5a9fd0'], ['#ffd778', '#e0a53a'], ['#b9a2ee', '#8f74d4']][i % 5]; box(c, x, y - h, w, h, 5, P[0]); c.fillStyle = P[1]; c.fillRect(x + w * 0.42, y - h, w * 0.16, h); if (i % 3 === 0) c.fillRect(x, y - h * 0.62, w, h * 0.16); if (i % 3 === 1) box(c, x + w * 0.62, y - h + 5, w * 0.28, h * 0.3, 2, '#fffaf0'); }
  function wall(c, w, y, seed, shelves) {
    c.fillStyle = lin(c, 0, y, ['#8fd6d0', '#bfe9da']); c.fillRect(0, 0, w, y); c.fillStyle = 'rgba(255,255,255,.2)'; for (var x = 0; x < w; x += 44) c.fillRect(x, 0, 22, y);
    var r = S.rand(seed), n = 0; shelves.forEach(function (q) { for (var px = 8; px < w - 20;) { var pw = r(28, 56); if (r(0, 1) > 0.16 && px + pw < w - 4) parcel(c, px, q, pw, r(24, 50), n++); px += pw + 5; } box(c, -6, q, w + 12, 11, 4, '#d98b4a'); c.fillStyle = 'rgba(120,60,20,.25)'; c.fillRect(0, q + 8, w, 5); });
  }
  function floor(c, w, h, y) { c.fillStyle = lin(c, y, h, ['#e8a565', '#cf8447']); c.fillRect(0, y, w, h - y); c.fillStyle = 'rgba(110,50,20,.14)'; for (var j = 0; j < 9; j++) { c.fillRect(0, y + 26 + j * 34, w, 3); for (var x = (j % 2) * 70; x < w; x += 140) c.fillRect(x, y + 29 + j * 34, 3, 31); } }
  // Behind the belt. Painted once per size, then copied.
  function room(c, W, H, beltY, boxTop) {
    if (!W || !H) return;
    var p = S.pic('post' + W + 'x' + H + 'x' + Math.round(beltY), W, H, function (d) { d.translate(-W / 2, -H / 2); var a = []; for (var q = Math.max(140, boxTop - 12); q > 96; q -= 82) a.push(q); wall(d, W, beltY + 30, 4, a); floor(d, W, H, beltY + 30); });
    S.put(c, p, W / 2, H / 2);
  }
  S.mount({ still: function (c, w, h) { if (w < 520) return; var y = h * 0.8, a = []; for (var q = y - 60; q > 50; q -= 112) a.push(q); wall(c, w, y, 9, a); floor(c, w, h, y); oval(c, w / 2, h * 0.985, 290, 16, 'rgba(90,40,20,.25)'); }, scene: function () { var a = document.getElementById('title').classList.contains('hidden') ? 'play' : 'title'; if (document.body.dataset.at !== a) document.body.dataset.at = a; return 'room'; } });
  window.PostArt = { room: room };
})();
