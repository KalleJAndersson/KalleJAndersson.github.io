/* mazekit/paint.js: draws a bomb maze board with playkit.js, artkit.js and animals.js. The game gives a theme:
 *   back(c, w, h, geo)          everything that stands still: the room and the floor
 *   pillar, crate, solid(c)     a box in 100 units, standing on 0, 50 and up to about 0, -85
 *   soft(c, n)                  what lies on a SOFT tile; ground(c, g, i, x, y, s) for the floor under everything
 *   bomb(c, color)              in 100 units around 0, 0; flame(c, x, y, s, k, f, i): k runs from 0 to 1
 *   over(c, g, geo, me, off)   last, on top of everything (darkness)
 *   back, pillar and crate also get the id of the place, for games with several boards (rules.place, rules.PLACES)
 *   item(c, kind)               a thing to pick up
 *   hat(c)                      optional: what everybody wears, in 100 units, 0, 0 is where it rests on the head */
(function (root) {
  'use strict';
  var K = root.PlayKit, A = root.Art, M = root.Maze, N = root.Animals;
  var COLORS = ['#ff5a5f', '#3d8bff', '#ffbe1a', '#2fbf71', '#a65bff', '#ff85cf'];
  var LOOKS = ['🐻', '🐰', '🐸', '🦊', '🐼', '🐷', '🐯', '🐨', '🐱', '🐶', '🐵', '🦉'];
  function dark(hex, k) { var n = parseInt(hex.slice(1), 16); return 'rgb(' + [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.round(v * k); }).join() + ')'; }

  function head(look, s) {
    var img = N.img(look); if (!img.complete || !img.naturalWidth) return null;
    return K.pic('head' + look + Math.round(s), s, s * 1.1, function (c) { c.drawImage(img, 0, 0, s, s * 1.1); });
  }
  function body(color, s) {
    return A.unit('body' + color, 80, 70, s, function (c) {
      A.P(c, 'M-20 -22 Q0 -34 20 -22 Q30 6 22 24 Q0 34 -22 24 Q-30 6 -20 -22Z', color, dark(color, 0.62), 4);
      A.O(c, 0, 8, 13, 13, 'rgba(255,255,255,.38)');
    });
  }
  function limb(c, x, y, rx, ry, color) { K.oval(c, x, y, rx + 1.5, ry + 1.5, dark(color, 0.62)); K.oval(c, x, y, rx, ry, color); }

  // A player. o: { look, color, walk, face, stun, safe, me, bird, joy }
  function guy(c, x, y, s, o, time) {
    var step = o.walk ? Math.sin(time * 15) : 0, bob = o.walk ? Math.abs(step) * s * 0.05 : Math.sin(time * 3 + x) * s * 0.012, h;
    if (o.bird) {
      var up = s * 0.5 + Math.sin(time * 5) * s * 0.06, flap = Math.sin(time * 22) * 0.6;
      K.oval(c, x, y + s * 0.35, s * 0.2, s * 0.07, 'rgba(20,10,30,.25)');
      [-1, 1].forEach(function (k) { c.save(); c.translate(x + k * s * 0.24, y - up + s * 0.05); c.rotate(k * (0.3 + flap)); K.oval(c, k * s * 0.17, 0, s * 0.21, s * 0.1, '#fff'); K.oval(c, k * s * 0.17, 0, s * 0.16, s * 0.07, o.color); c.restore(); });
      h = head(o.look, s * 0.62); if (h) A.put(c, h, x, y - up, 1); return;
    }
    if (o.safe > 0 && !o.stun && Math.sin(time * 25) > 0.3) c.globalAlpha = 0.45;
    K.oval(c, x, y + s * 0.36, s * 0.34, s * 0.13, 'rgba(20,10,30,.28)');
    if (o.me) { c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, s * 0.06); c.beginPath(); c.ellipse(x, y + s * 0.36, s * 0.38, s * 0.16, 0, 0, 6.2832); c.stroke(); }
    var tilt = o.stun ? Math.sin(time * 9) * 0.16 : o.walk ? step * 0.05 : 0, side = o.face === 1 ? 1 : o.face === 3 ? -1 : 0;
    limb(c, x - s * 0.12, y + s * 0.34 - Math.max(0, step) * s * 0.09, s * 0.1, s * 0.065, '#5b4636');
    limb(c, x + s * 0.12, y + s * 0.34 - Math.max(0, -step) * s * 0.09, s * 0.1, s * 0.065, '#5b4636');
    c.save(); c.translate(x, y + s * 0.3 - bob); c.rotate(tilt);
    A.put(c, body(o.color, s * 0.82), 0, -s * 0.2, 1);
    var lift = o.joy ? -s * 0.3 : 0;
    limb(c, -s * 0.24, -s * 0.2 + step * s * 0.06 + lift, s * 0.075, s * 0.095, o.color); limb(c, s * 0.24, -s * 0.2 - step * s * 0.06 + lift, s * 0.075, s * 0.095, o.color);
    h = head(o.look, s * 0.86); if (h) A.put(c, h, side * s * 0.07, -s * 0.66 + (o.face === 2 ? -s * 0.03 : 0), 1, side * 0.05);
    if (o.hat) A.put(c, A.unit('hat', 110, 70, s, o.hat), side * s * 0.09, -s * 0.98 + (o.face === 2 ? -s * 0.03 : 0), 1, side * 0.05 - 0.06);
    if (o.stun) for (var i = 0; i < 3; i++) star(c, Math.cos(time * 6 + i * 2.1) * s * 0.42, -s * 1.12 + Math.sin(time * 6 + i * 2.1) * s * 0.1, s * 0.1);
    c.restore(); c.globalAlpha = 1;
    if (o.me) { h = y - s * 1.18 + Math.sin(time * 5) * s * 0.05; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - s * 0.15, h - s * 0.05); c.lineTo(x + s * 0.15, h - s * 0.05); c.lineTo(x, h + s * 0.13); c.fill(); c.fillStyle = o.color; c.beginPath(); c.moveTo(x - s * 0.09, h - s * 0.02); c.lineTo(x + s * 0.09, h - s * 0.02); c.lineTo(x, h + s * 0.08); c.fill(); }
  }
  function star(c, x, y, r) { c.fillStyle = '#ffe14d'; c.beginPath(); for (var i = 0; i < 10; i++) { var a = i * 0.6283 - 1.57, q = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }

  function block(c, T, name, x, y, s, drop, place, n) { A.put(c, A.unit(name + (place || '') + (n || 0), 110, 160, s, function (q) { q.translate(0, 22); T[name](q, place, n || 0); }), x, y - s * 0.22 - (drop || 0), 1); }

  /* geo: { s, ox, oy } (ox, oy: the middle of tile 0). seats: [{ look }], me: my seat, off: small corrections of where players are drawn */
  function board(c, T, g, geo, seats, me, off, time) {
    var s = geo.s, i, k, x, y, b, f, list = [];
    function X(v) { return geo.ox + v * s; } function Y(v) { return geo.oy + v * s; }
    if (T.ground) for (i = 0; i < M.N; i++) T.ground(c, g, i, X(i % M.W), Y((i / M.W) | 0), s, time);
    g.fall.forEach(function (q) { x = X(q.i % M.W); y = Y((q.i / M.W) | 0); k = 1 - Math.min(1, q.t / 1.6); c.fillStyle = 'rgba(20,0,20,' + (0.25 + 0.3 * k) + ')'; c.beginPath(); c.ellipse(x, y + s * 0.2, s * 0.5 * k + 2, s * 0.3 * k + 1, 0, 0, 6.2832); c.fill(); });
    for (i = 0; i < M.N; i++) {
      x = X(i % M.W); y = Y((i / M.W) | 0);
      if (g.t[i] === M.SOFT) A.put(c, A.unit('soft' + i % 4, 110, 110, s, function (q) { T.soft(q, i % 4); }), x, y, 1);
      if (g.I[i]) A.put(c, A.unit('item' + g.I[i], 100, 100, s, function (q) { T.item(q, g.I[i]); }), x, y - Math.abs(Math.sin(time * 3 + i)) * s * 0.08, 0.92);
    }
    g.F.forEach(function (q) { k = 1 - Math.max(0, q.t / g.rules.blast); q.cells.forEach(function (j) { T.flame(c, X(j % M.W), Y((j / M.W) | 0), s, k, q, j); }); });
    g.P.forEach(function (p, n) { if (!p.out || p.person || (seats[n] && seats[n].person)) list.push({ y: p.y + (off[n] ? off[n].y : 0) + (p.out ? 20 : 0), p: p, n: n }); });
    list.sort(function (a, z) { return a.y - z.y; });
    var next = 0;
    function guys(to) {
      for (; next < list.length && list[next].y < to; next++) {
        var o = list[next], p = o.p, seat = seats[o.n] || { look: LOOKS[o.n] };
        guy(c, X(p.x + (off[o.n] ? off[o.n].x : 0)), Y(o.y - (p.out ? 20 : 0)), s, { look: seat.look, color: COLORS[o.n], walk: p.walk, face: p.face, stun: p.stun > 0, safe: p.safe, me: o.n === me, bird: p.out, hat: T.hat, joy: g.over && g.winners.indexOf(o.n) >= 0 }, time);
      }
    }
    for (var row = 0; row < M.H; row++) {
      for (k = 0; k < g.B.length; k++) {
        b = g.B[k]; if (((b.i / M.W) | 0) !== row) continue;
        f = 1 + Math.sin(time * (b.t < 0.7 ? 26 : 11)) * (b.t < 0.7 ? 0.1 : 0.05);
        x = X(b.i % M.W + (b.ox || 0)); y = Y(row + (b.oy || 0)); K.oval(c, x, y + s * 0.32, s * 0.33, s * 0.12, 'rgba(20,10,30,.28)');
        A.put(c, A.unit('bomb' + b.by, 120, 120, s, function (q) { T.bomb(q, COLORS[b.by]); }), x, y - s * 0.04, f * (b.power === 1 ? 0.75 : 1), Math.sin(time * 8 + b.i) * 0.06);
      }
      for (i = row * M.W; i < (row + 1) * M.W; i++) {
        x = X(i % M.W); y = Y(row);
        if (g.t[i] === M.PILLAR) block(c, T, 'pillar', x, y, s, 0, g.place, i % 3); else if (g.t[i] === M.CRATE) block(c, T, 'crate', x, y, s, 0, g.place); else if (g.t[i] === M.SOLID) block(c, T, 'solid', x, y, s);
      }
      guys(row + 0.5);
      g.fall.forEach(function (q) { if (((q.i / M.W) | 0) === row && q.t < 0.45) block(c, T, 'solid', X(q.i % M.W), Y(row), s, q.t * s * 12); });
    }
    guys(99);
    if (T.over) T.over(c, g, geo, me, off, time);
  }
  root.MazePaint = { board: board, guy: guy, star: star, head: head, COLORS: COLORS, LOOKS: LOOKS, dark: dark };
})(window);
