/* Odd Duck Out: the fairground duck booth behind every screen, painted with shared/scenery.js, and the drawn duck in the logo. */
(function () {
  'use strict';
  var S = Scenery, oval = S.oval, disc = S.disc, path = S.path, lin = S.lin;
  // home: the menu (yellow), app: one device (yellow), party: playing (red, for white text)
  function at() { var a = 'party'; ['home', 'app'].forEach(function (id) { if (!document.getElementById(id).classList.contains('hidden')) a = id; }); if (document.body.dataset.at !== a) document.body.dataset.at = a; return a; }
  function deep(h) { return h < 700 ? 62 : 84; }      // the booth at the bottom, where the ducks go by
  function still(c, w, h, s) {
    var red = s === 'party', x0 = w / 2, y0 = h * (red ? 0.5 : 0.3), far = Math.hypot(w, h), i, r, q, d = deep(h), y = h - d;
    c.fillStyle = red ? '#b3283a' : '#ffc928'; c.fillRect(0, 0, w, h);
    c.fillStyle = red ? '#c43345' : '#ffdc55'; for (i = 0; i < 16; i++) { q = i / 16 * 6.2832 + 0.1; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + Math.cos(q) * far, y0 + Math.sin(q) * far); c.lineTo(x0 + Math.cos(q + 0.196) * far, y0 + Math.sin(q + 0.196) * far); c.fill(); }
    S.glow(c, x0, y0, Math.max(w, h) * 0.45, red ? '255,140,110' : '255,250,205', red ? 0.35 : 0.85);
    c.fillStyle = red ? 'rgba(90,10,30,.16)' : 'rgba(240,120,20,.2)'; for (r = Math.max(w, h) * 0.34, i = 0; r < far * 0.75; r += 24, i++) for (q = i % 2 * 0.5; q < Math.floor(r / 4); q++) { var a = q / Math.floor(r / 4) * 6.2832, x = x0 + Math.cos(a) * r, v = y0 + Math.sin(a) * r; if (x < -9 || x > w + 9 || v < -9 || v > h) continue; c.beginPath(); c.arc(x, v, Math.min(7, 1.5 + i * 0.4), 0, 6.2832); c.fill(); }
    // the booth: blue back wall, striped awning edge
    c.fillStyle = lin(c, y, h, ['#24508f', '#3c78c4']); c.fillRect(0, y, w, d);
    var n = Math.ceil(w / 34 / 2) * 2 + 1, b = w / n; for (i = 0; i < n; i++) { c.fillStyle = i % 2 ? '#fff6e2' : '#e23b4a'; c.fillRect(i * b, y - 12, b + 0.6, 15); c.beginPath(); c.arc((i + 0.5) * b, y + 3, b / 2, 0, 3.1416); c.fill(); } c.fillStyle = 'rgba(70,10,20,.35)'; c.fillRect(0, y - 14, w, 3);
  }
  function rail(c, w, h, t) {      // the shelf in front, with light bulbs
    c.fillStyle = '#8f1f30'; c.fillRect(0, h - 19, w, 19); c.fillStyle = '#e23b4a'; c.fillRect(0, h - 19, w, 13);
    for (var i = 0; i * 28 < w + 14; i++) { var on = (i + Math.floor(t * 2.5)) % 3 === 0; if (on) disc(c, i * 28 + 8, h - 12, 7.5, 'rgba(255,240,150,.45)'); disc(c, i * 28 + 8, h - 12, 4.2, on ? '#fffbd0' : '#ffc23a'); }
  }
  function duck(c, x, y, k, t, dir, body, head) {
    S.at(c, x, y + Math.sin(t * 2.2 + x * 0.01) * 2, k, function () {
      c.scale(dir, 1); path(c, 'M-36 -14 Q-42 -24 -30 -20 Q-14 -14 4 -16 Q30 -16 30 -4 Q28 10 0 10 Q-28 10 -36 -14Z', body, 'rgba(90,30,20,.85)', 3); disc(c, 24, -27, 15.5, 'rgba(90,30,20,.85)'); path(c, 'M-20 -8 Q-4 -18 12 -6 Q2 6 -14 2 Q-20 0 -20 -8Z', 'rgba(160,90,20,.2)');
      disc(c, 24, -27, 14, head); path(c, 'M35 -31 Q49 -31 50 -25 Q44 -20 35 -21Z', '#ff9b3d'); disc(c, 28, -31, 3.2, '#2b2350'); disc(c, 29, -32, 1.1, '#fff');
    });
  }
  function live(c, w, h, t) {
    var k = h < 700 ? 0.62 : 0.84, gap = 104 * k, n = Math.ceil(w / gap) + 2, y = h - 20 - 10 * k;
    for (var i = 0; i < n; i++) {
      var go = t * 26 + i * gap, x = go % (n * gap) - gap, odd = i % 7 === 3;      // every seventh duck is odd: pink, and it hops
      var hop = odd ? Math.abs(Math.sin(t * 3.4)) * 15 * k : 0; duck(c, x, y - hop, k, t, odd ? -1 : 1, odd ? '#ff8fbd' : '#ffd84d', odd ? '#ffabd0' : '#ffe27a');
    }
    rail(c, w, h, t);
  }
  S.mount({ still: still, live: live, scene: at });
  // the drawn duck for the logos
  var pic = null; window.OddDuck = function () { if (!pic) { var cv = document.createElement('canvas'); cv.width = cv.height = 200; var c = cv.getContext('2d'); c.translate(92, 128); duck(c, 0, 0, 1.75, 0, 1, '#ffe07a', '#ffe89a'); pic = cv.toDataURL(); } return '<img src="' + pic + '" alt="">'; };
  Toons.fill(document.getElementById('home'));
})();
