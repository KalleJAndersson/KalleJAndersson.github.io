/* After Hours: a picture for every tiny game and boss, made of the arcade's own drawings (packs.js).
 * Paint[id](c, s) draws one moment of the state from micro.js on 360 x 520. The top 64 belong to the order ("Let go!"). */
(function (root) {
  'use strict';
  var K = root.PlayKit, A = root.Art, G = root.Packs, T = root.Toons, W = 360, H = 520, INK = '#22183f', S = {};
  var P = A.P, R = A.R, O = A.O, D = A.D, lin = A.lin, rnd = A.rnd, both = A.both, FONT = A.FONT;

  // ---------- small tools ----------
  function sin(v) { return Math.sin(v); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function after(s) { return s.done ? s.t - s.at : 0; }
  function won(s) { return s.done === 'win'; }
  function lost(s) { return s.done === 'lose'; }
  function mood(s, a, b, c) { return won(s) ? b : lost(s) ? c : a; }
  function hop(s, high) { return won(s) ? -Math.abs(sin(after(s) * 11)) * (high || 16) : 0; }
  // a picture whose longest side is `size`
  function fit(c, p, x, y, size, rot, flip, sx, sy) {
    var k = size / Math.max(p.width, p.height), w = p.width * k, h = p.height * k; c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale((flip ? -1 : 1) * (sx || 1), sy || 1); c.drawImage(p, -w / 2, -h / 2, w, h); c.restore();
  }
  function kit(c, spr, x, y, size, rot, flip) { root.ActionKit.put(c, spr, x, y, size / spr.size, rot || 0, flip); }
  // Backgrounds are big, so only the last few are kept (a phone runs out of room for pictures).
  var backs = [];
  function back(c, key, f) {
    var b = backs.filter(function (o) { return o.key === key; })[0], q;
    if (b) backs.splice(backs.indexOf(b), 1);
    else { b = backs.length > 3 ? backs.shift() : { cv: document.createElement('canvas') }; b.key = key; b.cv.width = W * 2; b.cv.height = H * 2; q = b.cv.getContext('2d'); q.setTransform(2, 0, 0, 2, 0, 0); f(q); }
    backs.push(b); c.drawImage(b.cv, 0, 0, W, H);
  }
  function fill(c, a, b, d) { c.fillStyle = d ? lin(c, 0, H, a, b, d) : lin(c, 0, H, a, b); c.fillRect(0, 0, W, H); }
  function shade(c, x, y, rx) { O(c, x, y, rx, rx * 0.26, 'rgba(20,10,40,.25)'); }
  function animal(c, e, x, y, size, rot) { var i = root.Animals.img(e); if (!i.complete || !i.naturalWidth) return; c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.drawImage(i, -size / 2, -size / 2, size, size); c.restore(); }
  function toon(c, e, x, y, size, rot) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); T.draw(c, e, 0, 0, size); c.restore(); }
  function label(c, t, x, y, size, color, rim) { A.put(c, A.word(t, size, color || '#fff', rim || INK), x, y); }
  function halo(c, x, y, size, rgb) {
    rgb = rgb || '255,240,160'; var p = K.pic('halo' + rgb, 160, 160, function (q) { var g = q.createRadialGradient(80, 80, 0, 80, 80, 80); g.addColorStop(0, 'rgba(' + rgb + ',.95)'); g.addColorStop(0.5, 'rgba(' + rgb + ',.45)'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); q.fillStyle = g; q.fillRect(0, 0, 160, 160); }, 1);
    c.drawImage(p, x - size / 2, y - size / 2, size, size); }
  // a tick or a cross on the thing that was chosen
  function mark(c, s, x, y) { if (!s.done) return; var k = ease(after(s) * 6); c.save(); c.translate(x, y); c.scale(k, k); D(c, 0, 0, 19, '#fff'); D(c, 0, 0, 16, won(s) ? '#2fbf71' : '#f0445c'); P(c, won(s) ? 'M-7 0 L-2 6 L8 -6' : 'M-6 -6 L6 6 M6 -6 L-6 6', null, '#fff', 4.5); c.restore(); }
  // when a choice was wrong, the right one shows itself
  function tell(c, s, x, y, size) { if (lost(s)) halo(c, x, y, size * (1 + 0.08 * sin(s.t * 12))); }
  function wood(c, y0, a, b, seed) { c.fillStyle = a; c.fillRect(0, y0, W, H - y0); for (var y = y0, i = 0; y < H; y += 40, i++) { c.fillStyle = 'rgba(0,0,0,.14)'; c.fillRect(0, y, W, 2.5); for (var x = -60 + rnd(i + seed) * 90; x < W; x += 150) c.fillRect(x, y, 2.5, 40); c.fillStyle = b; c.globalAlpha = 0.35; c.fillRect(rnd(i * 3 + seed) * 240, y + 14, 90, 3); c.fillRect(rnd(i * 5 + seed) * 260, y + 27, 60, 2); c.globalAlpha = 1; } }
  function cloud(c, x, y, k, a) { c.globalAlpha = a || 0.9; O(c, x, y, 38 * k, 13 * k, '#fff'); D(c, x - 14 * k, y - 8 * k, 13 * k, '#fff'); D(c, x + 8 * k, y - 13 * k, 17 * k, '#fff'); c.globalAlpha = 1; }
  function hill(c, y, h, step, color, seed) { var x = -step * rnd(seed), i = 0; c.fillStyle = color; c.beginPath(); c.moveTo(-60, H); c.lineTo(-60, y); while (x < W + 60) { c.quadraticCurveTo(x + step / 2, y - h * (0.6 + rnd(seed + i) * 0.8), x + step, y); x += step; i++; } c.lineTo(W + 60, H); c.closePath(); c.fill(); }
  function stars(c, n, y1, seed) { for (var i = 0; i < n; i++) { c.globalAlpha = 0.3 + rnd(i + seed) * 0.7; D(c, rnd(i + seed + 40) * W, rnd(i + seed + 90) * y1, 0.7 + rnd(i) * 1.2, '#fff'); } c.globalAlpha = 1; }

  // ---------- one touch at the right moment ----------
  S.sloth = function (c, s) {
    back(c, 'sloth', function (q) { q.drawImage(G.sloth.sky(0, W, H), 0, 0, W, H); hill(q, 330, 60, 130, '#63b9a2', 3); hill(q, 390, 50, 90, '#2f8468', 9); q.fillStyle = lin(q, 440, H, '#3fb7b5', '#1c7f8c'); q.fillRect(0, 440, W, 80); R(q, -20, 60, W + 40, 26, 13, '#6b4a2c'); R(q, -20, 62, W + 40, 8, 4, '#93683d'); for (var i = 0; i < 16; i++) O(q, i * 25, 58 + rnd(i) * 32, 22, 10, i % 2 ? '#2b8059' : '#49a366', rnd(i) - 0.5); });
    var px = 120, py = 84, L = 205, a = s.a * 0.92, out = s.done && s.a, x = px + sin(a) * L, y = py + Math.cos(a) * L, tx = 318, ty = 268, f = s.fly / 0.34;
    P(c, 'M' + tx + ' 80 Q' + (tx + 8) + ' 180 ' + tx + ' 330', null, '#2f7d3c', 7); P(c, 'M' + tx + ' 80 Q' + (tx + 8) + ' 180 ' + tx + ' 330', null, '#58b85a', 3); O(c, tx + 9, 170, 10, 5, '#58b85a', 0.5); O(c, tx - 8, 232, 10, 5, '#58b85a', -0.5);
    A.put(c, G.sloth.croc(86), 90 + sin(s.t * 0.9) * 40, 452 + sin(s.t * 2) * 3);
    if (!s.done) { c.globalAlpha = 0.5 + 0.3 * sin(s.t * 6); for (var i = 0; i < 4; i++) { var z = 0.5 + i * 0.13; D(c, px + sin(z) * L, py + Math.cos(z) * L + 34, 4, '#fff6b8'); } c.globalAlpha = 1; }
    P(c, 'M' + px + ' ' + py + ' L' + (out ? px + sin(a * 0.4) * L : x) + ' ' + (out ? py + L : y), null, '#2f7d3c', 7); P(c, 'M' + px + ' ' + py + ' L' + (out ? px + sin(a * 0.4) * L : x) + ' ' + (out ? py + L : y), null, '#58b85a', 3);
    if (!s.done) fit(c, G.sloth.sloth('swing', 96), x, y + 22, 118, -a);
    else if (won(s)) { var k = Math.min(1, f); if (k < 1) fit(c, G.sloth.sloth('fly', 96), x + (tx - x) * k, y + (ty - y) * k - sin(k * 3.14) * 46, 122, k * 0.4); else fit(c, G.sloth.sloth('swing', 96), tx - 4 + sin(s.fly * 7) * 7, ty + 20, 118, sin(s.fly * 7) * 0.12); }
    else { var fy = y + s.fly * 90 + s.fly * s.fly * 900; if (fy < 470) fit(c, G.sloth.sloth('eek', 96), x + s.fly * 60 * s.a, fy, 118, s.fly * 4); else for (var j = 0; j < 7; j++) D(c, x + (j - 3) * 14, 446 - Math.abs(sin(s.fly * 5 + j)) * 34, 6, '#d9fbff'); }
  };

  S.tower = function (c, s) {
    back(c, 'tower', function (q) { G.tower.sky(q, W, H, 2); cloud(q, 70, 150, 1); cloud(q, 300, 210, 0.8); hill(q, 455, 60, 120, '#7cc77d', 4); hill(q, 490, 30, 90, '#5fb264', 8); });
    var u = 44, base = 448, i, o, wob = won(s) ? sin(after(s) * 16) * 0.03 : 0;
    A.put(c, G.tower.stand(1, 1.1, 44), s.pile[0].x, base + 42);
    var KIND = ['cuddle', 'sleepy', 'cuddle']; for (i = 0; i < s.pile.length; i++) { o = s.pile[i]; var sq = i && s.t - o.t < 0.25 ? 1 - 0.18 * sin((s.t - o.t) / 0.25 * 3.14) : 1; G.tower.put(c, KIND[i], (i + s.need) % 6, won(s) ? 'joy' : 'ok', o.x, base - i * 58, u, 2 - sq, sq, wob * i); }
    var next = s.pile.length, topY = base - next * 58;
    if (s.drop && !s.done || lost(s) && s.drop) { var k = Math.min(1, s.drop.t), y = 150 + (topY - 150) * k * k, f = Math.max(0, s.drop.t - 1) * 0.3, side = s.off > 0 ? 1 : -1; G.tower.put(c, 'cuddle', (next + s.need) % 6, lost(s) ? 'eek' : 'ok', s.drop.x + (lost(s) ? side * f * 170 : 0), y + f * f * 900, u, 1, 1, lost(s) ? side * f * 4 : 0); }
    if (!s.done) { P(c, 'M' + s.x + ' 0 V98', null, '#6b4634', 5); if (!s.drop) G.tower.put(c, 'cuddle', (next + s.need) % 6, 'ok', s.x, 152, u, 1, 1, sin(s.t * 5) * 0.05); fit(c, G.tower.claw(80), s.x, 104, 86); }
  };

  S.pinball = function (c, s) {
    back(c, 'pinball', function (q) { fill(q, '#1d4a3a', '#2f7a4d', '#1c5a3c'); for (var i = 0; i < 40; i++) O(q, rnd(i) * W, 70 + rnd(i + 60) * 440, 14 + rnd(i) * 18, 8, i % 2 ? 'rgba(120,210,120,.13)' : 'rgba(10,50,40,.2)', rnd(i) * 3); P(q, 'M-10 300 L118 408', null, '#4a2c14', 26); P(q, 'M-10 296 L118 404', null, '#a8683a', 18); P(q, 'M-10 291 L118 399', null, '#d79a5c', 5); });
    var who = ['bear', 'frog', 'rabbit', 'owl', 'beaver', 'mole', 'fox', 'squirrel'][s.kind], u = clamp(s.u, -0.6, 1.4), x, y, hit = won(s) && s.hit !== undefined, a = 0.42 - 1.0 * (s.flip > 0.25 ? 1 : s.flip / 0.25);
    fit(c, G.pinball.shroom(70), 60, 160, 84); fit(c, G.pinball.shroom(70), 306, 214, 84);
    if (hit) { var b = after(s) * 3; fit(c, G.pinball.animal(who, b > 1 ? 'hey' : 'zz', 100), 185, 140 + (b > 1 ? hop(s, 22) : 0), 124); } else fit(c, G.pinball.animal(who, 'zz', 100), 185, 140, 124);
    if (!hit && !s.done) for (var i = 0; i < 2; i++) label(c, 'z', 236 + i * 14, 100 - i * 14 + sin(s.t * 3 + i) * 3, 17 + i * 5, '#d9f5ff');
    var fp = G.pinball.flipper(2.6, 0.42, 44); c.save(); c.translate(126, 410); c.rotate(a); c.drawImage(fp, -22, -fp.height / 4, fp.width / 2, fp.height / 2); c.restore();
    if (hit) { var h = Math.min(1, after(s) * 3), sx = 126 + s.hit * 118; x = sx + (185 - sx) * h; y = 400 + (190 - 400) * h; if (h >= 1) { x = 185 + (after(s) - 0.33) * 130; y = 190 + Math.pow(after(s) - 0.33, 2) * 500; } }
    else if (u < 0) { x = 116 + u * 200; y = 372 + u * 168; } else if (u <= 1) { x = 122 + u * 122; y = 382 + u * 50; } else { x = 244 + (u - 1) * 90; y = 432 + (u - 1) * 320; }
    fit(c, G.pinball.hog(70, 0, ''), x, y, 66, s.t * (hit ? 12 : 7));
  };

  function cake(c, x, y, d, sx) { // d: 0 raw to 1 burnt
    var g = clamp(d, 0, 1), top = g < 0.56 ? mixc('#fbe9bf', '#f0b964', g / 0.56) : g < 0.8 ? mixc('#f0b04c', '#c9742a', (g - 0.56) / 0.24) : mixc('#c9742a', '#2c1c18', (g - 0.8) / 0.18);
    O(c, x, y + 8, 58 * (sx || 1), 26, mixc('#d8a860', '#1c1210', g)); O(c, x, y, 58 * (sx || 1), 26, top); O(c, x - 14, y - 6, 22, 7, 'rgba(255,255,255,.18)');
  }
  function mixc(a, b, k) { k = clamp(k, 0, 1); function h(q, i) { return parseInt(q.substr(1 + i * 2, 2), 16); } return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(h(a, i) + (h(b, i) - h(a, i)) * k); }).join(',') + ')'; }
  S.flapjack = function (c, s) {
    back(c, 'flap', function (q) { fill(q, '#6cc3ee', '#d9f3ff'); cloud(q, 80, 120, 1); cloud(q, 280, 160, 1.2); hill(q, 270, 60, 130, '#a9dc9c', 2); hill(q, 300, 40, 100, '#6abb55', 7); wood(q, 292, '#c98a50', '#8a5428', 4); R(q, 0, 286, W, 12, 3, '#e8b27a'); });
    s.pans.forEach(function (o) {
      var up = o.ok ? Math.min(1, o.up / 0.62) : 0, y = o.y - sin(up * 3.14) * 160, two = s.pans.length > 1, k = two ? 0.82 : 1.25;
      c.save(); c.translate(o.x, o.y + 40); c.scale(k, k); shade(c, 0, 26, 92); R(c, -9, 26, 18, 92, 9, '#3a2a3a'); R(c, -5, 30, 5, 80, 3, '#6d5668'); O(c, 0, 6, 84, 42, '#1f1a2b'); O(c, 0, 0, 84, 42, '#4a4358'); O(c, 0, 2, 72, 34, '#2b2538');
      if (o.d > 0.5 && !o.ok) both(function (e) { c.globalAlpha = 0.35; P(c, 'M' + e * 26 + ' -38 q' + sin(s.t * 5 + e) * 12 + ' -16 0 -32', null, '#fff', 5); c.globalAlpha = 1; });
      c.translate(0, (y - o.y) / k); if (up > 0 && up < 1) { c.scale(1, Math.cos(up * 6.28)); } cake(c, 0, -4, o.ok ? 0.66 : o.d); if (won(s) && up >= 1) { R(c, -12, -16, 24, 13, 3, '#ffe680'); R(c, -12, -18, 24, 8, 3, '#fff6c0'); } c.restore();
      if (!o.ok && !s.done && o.d > 0.56) halo(c, o.x, o.y + 34, 210 * k * (0.9 + 0.1 * sin(s.t * 16)));
      if (o.burnt) for (var i = 0; i < 6; i++) { c.globalAlpha = Math.max(0, 0.7 - after(s)); D(c, o.x + (i - 2.5) * 16, o.y - 20 - after(s) * (70 + i * 20), 18 + i * 2, '#4a4453'); } c.globalAlpha = 1;
      if (o.raw) label(c, 'Raw!', o.x, o.y - 50, 34, '#fff');
    });
  };

  S.knight = function (c, s) {
    c.drawImage(G.knight.sky(s.night, W, H), 0, 0, W, H); var U = 44, y0 = 356, mx = 110;
    A.put(c, G.knight.cloud(s.night, 0, 90), ((W + 80 - s.x * 0.2) % 460 + 460) % 460 - 50, 170); A.put(c, G.knight.cloud(s.night, 1, 70), ((W - 160 - s.x * 0.3) % 460 + 460) % 460 - 50, 250);
    s.land.forEach(function (l) {
      var x = l.x - s.x + mx, w = l.to - l.x; if (x > W + 40 || x + w < -40) return; var real = l.k === 2 || l.k === s.night, len = Math.max(2, Math.round(w / U * 2) / 2), p = G.knight.island(l.k, Math.min(len, 9), real);
      if (!real) c.globalAlpha = 0.55; c.drawImage(p, x - 0.8 * U, y0 - 1.3 * U, p.width / 2, p.height / 2); c.globalAlpha = 1;
    });
    var ex = s.end - s.x + mx + 60; if (ex < W + 60) fit(c, G.knight.bell(80), ex, y0 - 44, 96);
    fit(c, G.knight.knight(84, lost(s) ? 'up' : Math.floor(s.t * 11) % 4, s.night), mx, y0 - 40 + s.y + hop(s, 12), 100, lost(s) ? s.y * 0.004 : 0);
    var sun = s.night ? '#cbbcff' : '#ffd34a'; c.globalAlpha = 0.9; R(c, 268, 440, 76, 38, 19, 'rgba(20,14,50,.45)'); D(c, s.night ? 324 : 288, 459, 15, sun); c.globalAlpha = 1;
  };

  S.basket = function (c, s) {
    var g = s.gap, y0 = 430, i, me = root.Micro.BY.basket;
    back(c, 'basket' + s.L + s.n, function (q) { fill(q, '#8fd45f', '#6abb55'); for (var j = 0; j < 40; j++) P(q, 'M' + rnd(j) * W + ' ' + rnd(j + 60) * H + ' q-2 -6 -4 -9 m4 9 q2 -6 5 -8', null, 'rgba(40,110,50,.4)', 2.5); for (var k = 0; k < s.n; k++) if (!s.lanes[k].verge) { var y = y0 - (k + 1) * g; q.fillStyle = '#58526e'; q.fillRect(0, y - g / 2, W, g + 0.5); q.fillStyle = '#cfc9dd'; q.fillRect(0, y - g / 2, W, 4); q.fillRect(0, y + g / 2 - 4, W, 4); for (var x = 10; x < W; x += 60) R(q, x, y + g / 2 - 3, 0, 0, 0, '#fff'); } });
    fit(c, G.basket.nest(80), 180, y0 - (s.n + 1) * g + 8, 92);
    var row = s.row, y = y0 - row * g + s.hop * g, up = sin((1 - s.hop) * 3.14) * 22 * (s.hop ? 1 : 0), flat = s.splat !== undefined;
    for (i = s.n - 1; i >= 0; i--) {
      var ly = y0 - (i + 1) * g; if (flat && i === s.splat) fit(c, G.basket.splat(80), 180, ly + 6, 92);
      var l = s.lanes[i]; if (!l.verge) me.at(s, i, s.t).forEach(function (x) { var p = G.basket.car('tractor', l.look, 1.5, 58); fit(c, p, x, ly - 4, 98, 0, l.d < 0); }); else both(function (e) { fit(c, G.basket.bush(0, 0, 50), 180 + e * 120, ly, 58); });
    }
    if (!flat) fit(c, G.basket.hen(0, s.hop ? 1 : 0, 60), 180, y - up - 6 + hop(s), 74); else { fit(c, G.basket.feather(50), 150, y - 20 - after(s) * 50, 40, s.t * 3); fit(c, G.basket.feather(50), 214, y - 40 - after(s) * 40, 34, -s.t * 3); }
  };

  S.ice = function (c, s) {
    back(c, 'ice', function (q) { G.ice.sky(W, H, 350, { x: 0 })(q); q.fillStyle = lin(q, 380, H, '#eaf6ff', '#b7d6f2'); q.beginPath(); q.moveTo(0, 400); q.quadraticCurveTo(180, 352, W, 400); q.lineTo(W, H); q.lineTo(0, H); q.fill(); });
    var k = s.hits / s.need, x = 180 + sin(s.shake * 26) * 7 * s.shake, y = 300;
    shade(c, 180, 404, 110); fit(c, G.ice.animal(s.kind, won(s) ? 'joy' : lost(s) ? 'cold' : 'ok', 150), won(s) ? 180 : x, y + 14 + hop(s, 34), 178);
    if (!won(s)) {
      c.save(); c.translate(x, y); c.globalAlpha = 0.72; K.box(c, -100, -100, 200, 200, 26); c.fillStyle = lin(c, -100, 100, '#dff6ff', '#8fd0f2', '#5aa9e0'); c.fill(); c.globalAlpha = 1; c.strokeStyle = '#fff'; c.lineWidth = 6; c.stroke(); P(c, 'M-78 -40 L-40 -78 M-78 -10 L-10 -78', null, 'rgba(255,255,255,.8)', 9);
      for (var i = 0; i < s.hits; i++) { var a = rnd(i + 3) * 6.28, px = (rnd(i + 9) - 0.5) * 120, py = (rnd(i + 19) - 0.5) * 120; P(c, 'M' + px + ' ' + py + ' l' + Math.cos(a) * 30 + ' ' + sin(a) * 30 + ' l' + Math.cos(a + 0.9) * 28 + ' ' + sin(a + 0.9) * 28 + ' M' + px + ' ' + py + ' l' + Math.cos(a + 2.4) * 34 + ' ' + sin(a + 2.4) * 34 + ' M' + px + ' ' + py + ' l' + Math.cos(a + 4.2) * 26 + ' ' + sin(a + 4.2) * 26, null, '#fff', 4); }
      c.restore();
    } else for (var j = 0; j < 10; j++) { var b = j * 0.628, q = after(s) * 420; if (q < 420) { c.save(); c.translate(180 + Math.cos(b) * q, y + sin(b) * q + q * q * 0.0012); c.rotate(b + s.t * 5); P(c, 'M-16 -12 L18 -6 L4 18Z', '#a5dcf7', '#fff', 3); c.restore(); } }
    R(c, 90, 446, 180, 16, 8, 'rgba(30,50,110,.3)'); if (k) R(c, 92, 448, 176 * Math.min(1, k), 12, 6, '#ffcf3a');
  };

  // ---------- press and hold ----------
  S.moose = function (c, s) {
    back(c, 'moose', function (q) { G.moose.sky(q, W, H, 0); q.drawImage(G.moose.strip(0, 0), -60, 170, 900, 330); q.fillStyle = lin(q, 420, H, '#ffffff', '#c3dcf5'); q.beginPath(); q.moveTo(0, 440); q.quadraticCurveTo(190, 415, W, 432); q.lineTo(W, H); q.lineTo(0, H); q.fill(); });
    var h = s.h === undefined ? 1 : s.h, y = 396 - h * 230 - sin((1 - h) * 3.14) * 24, a = s.a - s.need, down = s.done, p = G.moose.moose(down ? won(s) ? 'cheer' : 'dizzy' : 'tuck');
    for (var i = 0; i < 6; i++) { c.globalAlpha = 0.5; var ly = (i * 97 + s.t * 520) % 460; if (!down) P(c, 'M' + (30 + i * 62) + ' ' + (460 - ly) + ' v-30', null, '#fff', 3); } c.globalAlpha = 1;
    if (down) { shade(c, 180, 440, 70); if (won(s)) c.drawImage(p, 180 - 72, 440 - 138 + hop(s, 14), 154, 154); else { c.save(); c.translate(180, 408); c.rotate(clamp(a, -2, 2) || 2); c.drawImage(p, -72, -84, 154, 154); c.restore(); for (i = 0; i < 7; i++) D(c, 110 + i * 24, 442 - Math.abs(sin(after(s) * 5 + i)) * 30, 9, '#fff'); } }
    else { c.save(); c.translate(180, y); c.rotate(a); c.drawImage(p, -72, -88, 154, 154); c.restore(); var off = Math.abs(((a + Math.PI * 3) % 6.2832) - Math.PI) < s.room; c.globalAlpha = 0.9; P(c, 'M118 456 H242', null, off ? '#2fbf71' : '#f0445c', 8); c.globalAlpha = 1; }
  };

  S.drawbridge = function (c, s) {
    back(c, 'bridge', function (q) { fill(q, '#7fd0f0', '#ffeccb'); cloud(q, 80, 130, 1); cloud(q, 290, 170, 0.8); hill(q, 300, 60, 120, '#8fcf96', 5); q.fillStyle = lin(q, 330, H, '#3f9ade', '#1d5a9c'); q.fillRect(0, 330, W, 190); for (var i = 0; i < 18; i++) R(q, rnd(i) * W, 350 + rnd(i + 30) * 150, 26, 3, 2, 'rgba(255,255,255,.35)'); });
    var ships = s.go.filter(function (o) { return o.k === 'ship'; }), cars = s.go.filter(function (o) { return o.k === 'car'; }), me = root.Micro.BY.drawbridge, a = s.open * 1.1;
    ships.forEach(function (o) { var x = me.at(s, o), y = 402 + sin(s.t * 3) * 3; if (x < -90 || x > 450) return; c.save(); c.translate(x, y); if (o.crash) c.rotate(sin(after(s) * 9) * 0.12); P(c, 'M0 -20 V-168', null, '#7a4d2e', 7); P(c, 'M5 -164 Q62 -110 52 -40 L5 -40Z', '#fff', INK, 3); P(c, 'M-5 -150 Q-46 -100 -42 -40 L-5 -40Z', '#ff8aa0', INK, 3); P(c, 'M-66 -28 H66 Q58 18 30 20 H-34 Q-60 16 -66 -28Z', '#b5562f', INK, 4); P(c, 'M-60 -14 H62', null, '#ffcf4a', 5); c.restore(); });
    both(function (e) { R(c, e < 0 ? -20 : 268, 306, 112, 214, 6, '#8d86a8'); R(c, e < 0 ? -20 : 268, 306, 112, 14, 4, '#cfc9e2'); for (var i = 0; i < 8; i++) R(c, (e < 0 ? 6 : 280) + (i % 2) * 40, 334 + Math.floor(i / 2) * 44, 30, 14, 3, 'rgba(50,40,90,.2)'); c.save(); c.translate(180 + e * 88, 312); c.scale(-e, 1); c.rotate(-a); R(c, 0, -8, 89, 15, 4, '#7a4d2e'); R(c, 0, -10, 89, 6, 3, '#d79a5c'); c.restore(); D(c, 180 + e * 88, 314, 11, '#5b5374'); D(c, 180 + e * 88, 314, 5, '#cfc9e2'); });
    cars.forEach(function (o) { var x = me.at(s, o), y = 286; if (x < -90 || x > 450) return; if (o.crash) { y += after(s) * after(s) * 500; } fit(c, G.basket.car('tractor', 1, 1.5, 60), x, y - 6, 112, o.crash ? after(s) * 2 : 0); });
  };

  S.soup = function (c, s) {
    back(c, 'soup', function (q) { fill(q, '#ffb884', '#ffe2b0'); D(q, 270, 140, 44, '#fff2c0'); hill(q, 300, 70, 110, '#e88f70', 6); q.fillStyle = '#5b5374'; q.fillRect(0, 380, W, 140); q.fillStyle = '#cfc9e2'; q.fillRect(0, 380, W, 7); });
    for (var i = 0; i < 5; i++) { var x = ((i * 100 - s.t * 330) % 500 + 500) % 500 - 70; R(c, x, 446, 54, 9, 4, '#ffd97a'); } for (i = 0; i < 3; i++) { x = ((i * 190 - s.t * 170) % 570 + 570) % 570 - 100; toon(c, '🌳', x, 340, 92); }
    var a = s.a, gone = lost(s); c.save(); c.translate(180, 412); if (gone) { c.rotate(clamp(a, -1.5, 1.5) * 0.5); }
    R(c, -92, -40, 184, 50, 20, '#e2574c'); R(c, -92, -40, 184, 18, 12, '#ff8573'); both(function (e) { D(c, e * 58, 14, 25, INK); D(c, e * 58, 14, 12, '#dfe5ef'); }); R(c, -66, -52, 132, 16, 6, '#b03a3a'); c.restore();
    c.save(); c.translate(180, 362); c.rotate(a); if (gone) c.translate(a * 60, after(s) * 60); P(c, 'M-78 -76 H78 Q74 0 34 4 H-34 Q-74 0 -78 -76Z', '#5a7fd0', INK, 5); P(c, 'M-60 -40 Q0 -20 60 -40', null, 'rgba(255,255,255,.35)', 7); both(function (e) { P(c, 'M' + e * 76 + ' -58 q' + e * 26 + ' 4 ' + e * 10 + ' 26', null, INK, 9); });
    c.save(); c.translate(0, -76); c.rotate(-a * 0.9); O(c, 0, 0, 76, 17, '#f0a63c'); O(c, 0, -3, 66, 12, '#ffc862'); O(c, -22, -4, 12, 4, '#e2574c'); O(c, 24, -2, 11, 4, '#5fb548'); O(c, 6, -7, 8, 3, '#fff3c4'); c.restore(); c.restore();
    if (Math.abs(a) > 0.34 || gone) for (i = 0; i < 5; i++) { var e = a > 0 ? 1 : -1, q = (s.t * 2.4 + i * 0.2) % 1; D(c, 180 + Math.sin(a) * 90 + e * (62 + q * 44), 304 + q * q * 130 - q * 26, 7, '#ffc862'); }
    if (!s.done && s.push) { c.globalAlpha = 0.75; P(c, s.push > 0 ? 'M318 250 l18 16 l-18 16' : 'M42 250 l-18 16 l18 16', null, '#fff', 9); c.globalAlpha = 1; }
    if (won(s)) both(function (e) { P(c, 'M' + (180 + e * 24) + ' ' + (266 - after(s) * 20) + ' q14 -14 0 -28 q-14 -14 0 -28', null, 'rgba(255,255,255,.8)', 7); });
  };

  // ---------- pull and drag ----------
  S.putt = function (c, s) {
    back(c, 'putt', function (q) { fill(q, '#2f8f6f', '#1f6a4d'); for (var i = 0; i < 16; i++) toonTree(q, i % 2 ? 6 : 354, 60 + i * 32, 22); R(q, 20, 62, 320, 412, 26, '#d9a066'); R(q, 26, 66, 308, 402, 22, '#8a5a34'); K.box(q, 32, 72, 296, 390, 18); q.save(); q.clip(); q.fillStyle = '#7fd06a'; q.fillRect(0, 0, W, H); for (i = 0; i < 9; i++) if (i % 2) { q.fillStyle = 'rgba(255,255,255,.12)'; q.fillRect(0, 60 + i * 46, W, 46); } q.restore(); });
    var h = s.hole, b = s.ball; O(c, h.x, h.y, s.wide * 0.86, s.wide * 0.7, '#1d3b33'); O(c, h.x, h.y + 3, s.wide * 0.68, s.wide * 0.5, '#0c211d'); P(c, 'M' + h.x + ' ' + h.y + ' V' + (h.y - 74), null, '#fff', 5); P(c, 'M' + (h.x + 2) + ' ' + (h.y - 74) + ' q22 ' + (6 + sin(s.t * 6) * 4) + ' 44 12 q-22 4 -44 16Z', '#ff5a6e', INK, 2.5);
    if (s.aim) { var l = Math.hypot(s.aim.x, s.aim.y) || 1; for (var i = 1; i < 9; i++) D(c, b.x + s.aim.x / l * i * 24, b.y + s.aim.y / l * i * 24, 6 - i * 0.45, 'rgba(255,255,255,' + (1 - i * 0.09) + ')'); P(c, 'M' + b.x + ' ' + b.y + ' l' + -s.aim.x / l * 56 + ' ' + -s.aim.y / l * 56, null, 'rgba(255,207,74,.85)', 9); }
    if (won(s)) { var k = Math.max(0, 1 - after(s) * 5); if (k) { shade(c, h.x, h.y, 10 * k); D(c, h.x, h.y, 13 * k, '#fff'); } } else { O(c, b.x + 3, b.y + 7, 15, 9, 'rgba(10,50,30,.35)'); D(c, b.x, b.y, 15, '#33405a'); D(c, b.x, b.y, 13.4, '#fff'); D(c, b.x + 3, b.y + 4, 9, '#e3e9f4'); D(c, b.x - 3, b.y - 3, 8, '#fff'); }
  };
  function toonTree(c, x, y, r) { D(c, x, y + 4, r, '#1d5f3e'); D(c, x, y, r, '#3f9f5a'); D(c, x - r * 0.3, y - r * 0.3, r * 0.45, '#74c96f'); }

  S.paws = function (c, s) {
    back(c, 'paws', function (q) { G.paws.museum(W, H, { floor: 470, x: 0, y: 118, s: 290 })(q); });
    var f = G.paws.frame(330); fit(c, f, 180, 270, 336); c.save(); c.translate(35, 118); c.scale(2.9, 2.9); c.beginPath(); c.rect(-4, -4, 108, 108); c.clip();
    if (won(s)) G.paws.original(c, s.shape); else { c.fillStyle = '#fbf6ea'; c.fillRect(-8, -8, 116, 116); c.fillStyle = 'rgba(90,70,140,.10)'; c.fill(new Path2D(s.shape.d + 'Z')); } c.restore();
    if (!won(s)) { s.dots.forEach(function (d) { D(c, d.x, d.y, d.on ? 6 : 4.6, d.on ? '#ff6b8a' : '#8d7fb5'); }); if (s.line.length) { c.strokeStyle = '#ff6b8a'; c.lineWidth = 9; c.lineCap = c.lineJoin = 'round'; c.beginPath(); s.line.forEach(function (p, i) { if (!i || p[2]) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); }); c.stroke(); } }
    fit(c, G.paws.raccoon(100, mood(s, 'work', 'joy', 'oops')), 306, 452 + hop(s), 104); if (lost(s)) fit(c, G.paws.guard(100, 'look'), 60 - 60 * (1 - ease(after(s) * 4)), 440, 120);
  };

  S.line = function (c, s) {
    back(c, 'line', function (q) { fill(q, '#1f4f86', '#0f2c57'); for (var i = 0; i < 26; i++) R(q, rnd(i) * W, 80 + rnd(i + 40) * 420, 34, 3, 2, 'rgba(255,255,255,.12)'); });
    both(function (e) { var p = e < 0 ? s.a : s.b, x = e < 0 ? -40 : p.x - 26; c.save(); c.translate(0, p.y); O(c, e < 0 ? 20 : 340, 14, 96, 82, '#0a2142'); O(c, e < 0 ? 20 : 340, 6, 96, 82, '#d9b27a'); O(c, e < 0 ? 18 : 342, 0, 88, 74, '#7fd06a'); R(c, x, -17, 106, 34, 8, '#4a4460'); R(c, x + 6, -2, 94, 4, 2, '#ffe28a'); c.restore(); });
    s.rocks.forEach(function (r) { toon(c, '🪨', r.x, r.y, r.r * 2.4); });
    var n = s.line.length; if (n > 1) { c.lineCap = c.lineJoin = 'round'; [[32, '#2b2640'], [27, '#5b5478'], [3, '#ffe28a']].forEach(function (k) { c.strokeStyle = k[1]; c.lineWidth = k[0]; c.beginPath(); s.line.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.stroke(); }); }
    var x = s.a.x - 34, y = s.a.y, a = 0; if (won(s) && n > 1) { var k = s.car * (n - 1), i = Math.min(n - 2, Math.floor(k)), p = s.line[i], q = s.line[i + 1]; x = p[0] + (q[0] - p[0]) * (k - i); y = p[1] + (q[1] - p[1]) * (k - i); a = Math.atan2(q[1] - p[1], q[0] - p[0]); if (s.car >= 1) { x = s.b.x + Math.min(30, (after(s) - 0.66) * 90); y = s.b.y; a = 0; } }
    c.save(); c.translate(x, y); c.rotate(a); R(c, -24, -14, 48, 28, 10, INK); R(c, -21, -11, 42, 22, 8, '#ff5a6e'); R(c, -2, -9, 13, 18, 4, '#bfeaff'); R(c, -17, -8, 9, 16, 3, '#bfeaff'); both(function (e) { D(c, 20, e * 7, 3, '#fff3a0'); }); c.restore();
    toon(c, '🏁', s.b.x + 40, s.b.y - 44, 44);
    if (!s.on && !s.done) { c.globalAlpha = 0.5 + 0.4 * sin(s.t * 8); A.ring(c, s.a.x, s.a.y, 22, '#fff', 4); c.globalAlpha = 1; }
    if (s.bump && s.t - s.bump < 0.4) label(c, 'Bump!', 180, 420, 34, '#fff');
  };

  S.bang = function (c, s) {
    back(c, 'bang', function (q) { fill(q, '#0c0a2e', '#2a1a5e', '#4a2470'); stars(q, 120, H, 3); q.globalAlpha = 0.25; halo(q, 90, 380, 380, '255,120,200'); halo(q, 290, 160, 360, '90,180,255'); q.globalAlpha = 1; });
    s.list.forEach(function (o) { var twin = s.held && o !== s.held && o.k === s.held.k; if (twin) halo(c, o.x, o.y, o.r * 4 * (1 + 0.08 * sin(s.t * 14))); });
    s.list.slice().sort(function (a, b) { return (a === s.held) - (b === s.held); }).forEach(function (o) { G.bang.put(c, o.k, o.x, o.y + (won(s) ? hop(s, 20) : 0), (o.r + 4) * (1 + (o.pop || 0) * 0.3) * (won(s) ? 1.4 : 1), sin(s.t * 2 + o.r) * 0.08, 40, won(s) || o.pop ? 'glee' : 'ok'); if (o.pop) { c.globalAlpha = o.pop; A.ring(c, o.x, o.y, o.r * (2.4 - o.pop), '#fff', 5); c.globalAlpha = 1; } });
  };

  S.knock = function (c, s) {
    back(c, 'knock', function (q) { fill(q, '#3d2a5c', '#5b3b78'); for (var i = 0; i < 9; i++) { q.fillStyle = 'rgba(255,255,255,.05)'; q.fillRect(i * 44, 0, 20, H); } R(q, 52, 184, 272, 262, 18, 'rgba(10,5,30,.4)'); R(q, 44, 170, 272, 262, 18, '#8a5428'); R(q, 44, 166, 272, 254, 18, '#d79a5c'); for (i = 0; i < 6; i++) { q.fillStyle = 'rgba(120,70,30,.25)'; q.fillRect(58, 200 + i * 40, 244, 3); } R(q, 58, 176, 244, 8, 4, 'rgba(255,255,255,.3)'); });
    s.list.forEach(function (o) { var k = o.off ? Math.max(0, 1 - o.off * 1.7) : 1; if (!k) return; c.globalAlpha = Math.min(1, k * 1.6); G.knock.thing(c, o.k, o.x, o.y + (1 - k) * 50, o.r * (0.35 + 0.65 * k), o.a + (1 - k) * 4); c.globalAlpha = 1; });
    var look = s.paw ? [clamp((s.paw.x - 180) / 160, -1, 1), clamp((s.paw.y - 470) / 300, -1, 1)] : [0, -1]; if (s.paw) G.knock.arm(c, 1, 230, 500, s.paw.x, s.paw.y, 24, 0); G.knock.cat(c, 1, 180, 486 + hop(s), 124, won(s) ? 'glee' : lost(s) ? 'sad' : 'ok', look);
  };

  S.nest = function (c, s) {
    back(c, 'nest', function (q) { fill(q, '#6cc6ee', '#cdeffc', '#f3fbd8'); cloud(q, 90, 150, 1); cloud(q, 280, 230, 0.9); hill(q, 470, 50, 110, '#8fcf6f', 4); hill(q, 500, 30, 80, '#62b04e', 9); R(q, -20, 56, 400, 22, 11, '#7a4d2e'); for (var i = 0; i < 18; i++) O(q, i * 22, 54 + rnd(i) * 26, 20, 10, i % 2 ? '#3f9f5a' : '#74c96f', rnd(i) - 0.5); });
    G.nest.basket(c, 'back', s.x, 428 + hop(s, 8), 46);
    s.list.forEach(function (o, i) {
      if (o.in) { var j = s.list.filter(function (q, k) { return q.in && k < i; }).length; fit(c, G.nest.chick(o.kind, 'fly', 0), s.x + (j - (s.got - 1) / 2) * 24, 418 + hop(s, 26), 48); return; }
      if (s.t < o.t) { if (o.t - s.t < 0.6) { c.globalAlpha = 0.5 + 0.5 * sin(s.t * 18); P(c, 'M' + (o.x - 11) + ' 88 l11 13 l11 -13', null, '#fff', 6); c.globalAlpha = 1; } return; }
      if (o.miss && o.y > 470) fit(c, G.nest.chick(o.kind, 'oops', 0), o.x, 484, 58, 1.2); else fit(c, G.nest.chick(o.kind, 'fly', Math.floor(s.t * 14) % 2), o.x, o.y, 60, sin(s.t * 6 + i) * 0.2);
    }); G.nest.basket(c, 'front', s.x, 428 + hop(s, 8), 46);
  };

  S.bank = function (c, s) {
    var u = s.u, x0 = s.x0, base = 470; back(c, 'bank', function (q) { G.bank.sky(q, W, H, 0); cloud(q, 70, 130, 0.9, 0.7); cloud(q, 300, 190, 1.1, 0.7); R(q, 10, 60, 340, 430, 40, 'rgba(255,255,255,.22)'); R(q, 14, 340, 332, 146, 24, '#dfe7f3'); R(q, 20, 344, 320, 136, 18, '#34406a'); });
    s.fill.forEach(function (f, i) { if (!f) return; var one = i % 2; A.put(c, G.bank.bag(1, (i + s.look) % 4, u), x0 + (i + 0.5) * u, base - u, 1); });
    var k = s.y, y = 110 + (base - u - 110) * Math.min(1, k * (lost(s) ? 0.76 : 1)), x = x0 + (s.c + s.w / 2) * u, kind = [0, 1, 4, 5][s.w];
    if (lost(s)) y = Math.min(y, base - u * 3) + sin(after(s) * 14) * 3; if (!s.done) { c.fillStyle = 'rgba(255,255,255,.16)'; c.fillRect(x0 + s.c * u, 96, s.w * u, base - 96); } if (won(s)) y = base - u;
    A.put(c, G.bank.bag(kind, s.look, u), x, y, 1, lost(s) ? sin(after(s) * 14) * 0.12 : 0); if (won(s)) for (var i = 0; i < 6; i++) { c.globalAlpha = Math.max(0, 1 - after(s) * 2.4); D(c, x + (i - 2.5) * 20, base - 8 - after(s) * 40, 10, '#fff'); } c.globalAlpha = 1;
    fit(c, G.bank.pilot(0, lost(s) ? 1 : 0, 70), 316, 104, 66);
  };

  S.dust = function (c, s) {
    back(c, 'dust', function (q) { q.drawImage(floorOf(), 0, 0, 512, 512); q.drawImage(floorOf(), 0, 510, 512, 512); q.fillStyle = 'rgba(60,30,80,.18)'; q.fillRect(0, 0, W, 64); });
    [['teddy', 60, 470, 70], ['sock', 306, 120, 50], ['mug', 316, 420, 44]].forEach(function (i) { c.globalAlpha = 0.9; kit(c, G.dust.item(i[0]), i[1], i[2], i[3], i[1]); c.globalAlpha = 1; });
    s.list.forEach(function (o) { O(c, o.x + 3, o.y + 8, 36, 32, 'rgba(30,15,50,.28)'); kit(c, G.dust.hunter('robot'), o.x, o.y, 100, o.a); });
    var m = s.me, k = lost(s) ? Math.max(0, 1 - after(s) * 3) : 1 + (won(s) ? Math.abs(sin(after(s) * 11)) * 0.15 : 0); if (!k) return; O(c, m.x + 2, m.y + 10, 24 * k, 20 * k, 'rgba(30,15,50,.25)'); kit(c, G.dust.ears(), m.x, m.y - 4 * k, 96 * k, sin(s.t * 14) * 0.06); kit(c, G.dust.fluff(), m.x, m.y, 72 * k, s.t * 2); kit(c, G.dust.face(mood(s, 'calm', 'happy', 'scared')), m.x, m.y, 54 * k);
  };
  function floorOf() { return floorOf.p || (floorOf.p = G.dust.floor(0)); }

  S.fish = function (c, s) {
    back(c, 'fish', function (q) { q.drawImage(G.fish.water(0, W, H), 0, 0, W, H); for (var i = 0; i < 12; i++) P(q, 'M' + (i * 34) + ' 530 q-14 -30 0 -56 q12 -24 0 -' + (24 + rnd(i) * 30), null, i % 2 ? 'rgba(20,110,110,.55)' : 'rgba(60,170,130,.5)', 9); });
    for (var i = 0; i < 7; i++) { var y = 520 - ((s.t * 60 + i * 73) % 470); A.ring(c, 30 + i * 50 + sin(s.t * 2 + i) * 6, y, 4 + i % 3 * 2, 'rgba(255,255,255,.4)', 2); }
    function fish(kind, m, x, y, size, f) { c.save(); c.translate(x, y); c.scale(f, 1); kit(c, G.fish.tail(kind), -size * 0.36, 0, size * 0.52, sin(s.t * 12 + x * 0.02) * 0.3); kit(c, G.fish.body(kind, m), 0, 0, size); c.restore(); }
    s.list.forEach(function (o) { var near = !o.small && Math.hypot(o.x - s.me.x, o.y - s.me.y) < 130; fish(o.k, o.small ? 'calm' : s.eatenBy === o || near ? 'open' : 'mad', o.x, o.y, o.small ? 62 : 176, o.v > 0 ? 1 : -1); });
    if (lost(s) && s.eatenBy) return; var g = s.gulp && s.t - s.gulp < 0.2 ? 1.15 : 1; fish('me', g > 1 || won(s) ? 'open' : 'calm', s.me.x, s.me.y + hop(s), (92 + s.eaten * 7) * g, s.me.f);
  };

  // ---------- rub ----------
  S.curling = function (c, s) {
    back(c, 'curling', function (q) { fill(q, '#2b2f6b', '#6b7fd0'); stars(q, 40, 150, 8); hill(q, 170, 60, 90, '#d6e6fb', 5); q.fillStyle = '#e8f4ff'; q.beginPath(); q.moveTo(110, 160); q.lineTo(250, 160); q.lineTo(400, H); q.lineTo(-40, H); q.fill(); [[66, 20, '#4a8fe0'], [48, 14.5, '#fff'], [31, 9.5, '#f0505f'], [13, 4, '#fff']].forEach(function (r) { O(q, 180, 196, r[0], r[1], r[2]); }); P(q, 'M110 160 L-40 520 M250 160 L400 520', null, '#9fc3ea', 5); });
    var z = s.z, y = 420 - z * 224 + (won(s) ? 0 : 0), k = 1 - z * 0.62, w = sin((s.rub || 0) * 0.03) * 34 * k;
    if (!s.done || won(s)) for (var i = 0; i < 6; i++) { c.globalAlpha = 0.5; R(c, 180 - 40 * k + i * 15 * k, y - 60 * k - (i % 2) * 14, 7 * k, 18 * k, 3, '#fff'); } c.globalAlpha = 1;
    shade(c, 180, y + 30 * k, 56 * k); fit(c, G.curling.sprite(s.who, 0, won(s) ? 'glee' : 'ok'), 180, y + hop(s, 12), 150 * k, sin(s.t * 3) * 0.06);
    if (!s.done) { G.curling.broom(c, 180 + w - 26 * k, y - 34 * k, 62 * k, 0.35 + sin(s.rub * 0.03) * 0.2); G.curling.broom(c, 180 - w + 26 * k, y - 34 * k, 62 * k, -0.35 + sin(s.rub * 0.03) * 0.2); }
  };

  var BONES = [
    function (c) { P(c, 'M-110 60 Q-60 80 -20 30 Q30 -20 60 -50', null, '#c9a574', 24); P(c, 'M-110 60 Q-60 80 -20 30 Q30 -20 60 -50', null, '#fff6e0', 17); P(c, 'M30 -60 Q50 -104 92 -90 L126 -70 Q132 -52 110 -48 L60 -34Z', '#fff6e0', '#c9a574', 4); D(c, 76, -72, 8, '#7a4a34'); for (var i = 0; i < 5; i++) P(c, 'M' + (-44 + i * 20) + ' ' + (46 - i * 17) + ' q18 20 8 44', null, '#fff6e0', 8); P(c, 'M-30 40 L-40 96 H-22 M16 8 L22 74 H40', null, '#fff6e0', 12); },
    function (c) { P(c, 'M0 0 m4 0 a10 10 0 1 1 -16 -6 a26 26 0 1 1 6 40 a50 50 0 1 1 54 -52 a78 78 0 1 1 -120 84', null, '#c9a574', 32); P(c, 'M0 0 m4 0 a10 10 0 1 1 -16 -6 a26 26 0 1 1 6 40 a50 50 0 1 1 54 -52 a78 78 0 1 1 -120 84', null, '#fff0d0', 24); },
    function (c) { P(c, 'M-96 -20 Q-90 -92 0 -92 Q90 -92 96 -20 Q92 26 56 34 L50 84 H-50 L-56 34 Q-92 26 -96 -20Z', '#fff6e0', '#c9a574', 6); both(function (s) { O(c, s * 40, -18, 23, 26, '#7a4a34'); O(c, s * 11, 26, 6, 12, '#7a4a34', s * 0.3); }); for (var i = -2; i < 3; i++) P(c, 'M' + (i * 18 - 8) + ' 60 h16 l-8 26Z', '#fff', '#c9a574', 3); }];
  S.fossil = function (c, s) {
    back(c, 'fossil', function (q) { fill(q, '#ffcf96', '#e0a068'); R(q, 34, 128, 292, 292, 22, '#a86c3e'); R(q, 40, 136, 280, 280, 18, '#c98f58'); for (var i = 0; i < 60; i++) D(q, 45 + rnd(i) * 270, 140 + rnd(i + 80) * 270, 1.5 + rnd(i + 9) * 3, i % 2 ? 'rgba(90,50,25,.3)' : 'rgba(255,230,180,.35)'); });
    c.save(); c.translate(180, 275 + hop(s, 10)); c.rotate(s.turn); BONES[s.kind](c); c.restore();
    var m = S.fossil.mask || (S.fossil.mask = document.createElement('canvas')), q; if (S.fossil.of !== s) { S.fossil.of = s; S.fossil.n = 0; m.width = m.height = 300; q = m.getContext('2d'); q.fillStyle = '#8f5a34'; K.box(q, 4, 4, 292, 292, 20); q.fill(); for (var i = 0; i < 150; i++) D(q, 10 + rnd(i) * 280, 10 + rnd(i + 200) * 280, 2 + rnd(i + 5) * 6, i % 3 ? 'rgba(70,38,20,.35)' : 'rgba(235,180,120,.3)'); }
    q = m.getContext('2d'); q.globalCompositeOperation = 'destination-out'; for (; S.fossil.n < s.marks.length; S.fossil.n++) { var p = s.marks[S.fossil.n]; D(q, p[0] - 30, p[1] - 126, s.brush, '#000'); } q.globalCompositeOperation = 'source-over';
    c.globalAlpha = won(s) ? Math.max(0, 1 - after(s) * 4) : 1; c.drawImage(m, 30, 126); c.globalAlpha = 1;
    if (s.last && !s.done) { c.save(); c.translate(s.last.x, s.last.y); c.rotate(0.5); R(c, -8, -84, 16, 60, 7, '#d9574c'); R(c, -17, -30, 34, 12, 4, '#cfd6e4'); P(c, 'M-17 -18 H17 L22 14 H-22Z', '#e8c07a', '#8a5a2c', 3); c.restore(); }
    R(c, 90, 448, 180, 16, 8, 'rgba(110,60,20,.35)'); R(c, 92, 450, 176 * clamp((81 - s.left) / 65, 0.04, 1), 12, 6, '#ffcf3a');
  };

  // ---------- swipe ----------
  S.conga = function (c, s) {
    var u = s.c; back(c, 'conga', function (q) { fill(q, '#3b1a5e', '#6a2470'); R(q, s.x0 - 12, s.y0 - 12, s.w * u + 24, s.h * u + 24, 18, '#ffcf4a'); R(q, s.x0 - 7, s.y0 - 7, s.w * u + 14, s.h * u + 14, 14, '#4a1f6b'); for (var y = 0; y < s.h; y++) for (var x = 0; x < s.w; x++) R(q, s.x0 + x * u + 1, s.y0 + y * u + 1, u - 2, u - 2, 6, (x + y) % 2 ? '#ff9ac4' : '#ffc3d9'); });
    function at(p) { return { x: s.x0 + (p[0] + 0.5) * u, y: s.y0 + (p[1] + 0.5) * u }; } var beat = Math.floor(s.t * 5) % 2 ? 0 : 2, k = s.moved === undefined ? 1 : clamp((s.t - s.moved) / s.every, 0, 1), i, list = [];
    s.goal.forEach(function (g) { if (!g.got) { var p = at([g.x, g.y]); halo(c, p.x, p.y, 90 + sin(s.t * 9) * 8); list.push([p.y, function () { fit(c, G.conga.dancer(g.k, beat, false, 60), p.x, p.y - 12, 78); }]); } });
    for (i = 0; i <= s.got && i < s.way.length; i++) (function (i) { var a = at(s.way[i + 1] || s.way[i]), b = at(s.way[i]), x = a.x + (b.x - a.x) * k, y = a.y + (b.y - a.y) * k; if (i > 0 && !s.way[i]) return; list.push([y, function () { if (i) fit(c, G.conga.dancer(s.kinds[i - 1], beat, false, 60), x, y - 12 + hop(s, 12), 78); else fit(c, G.conga.leader(lost(s) ? 1 : beat, 60, lost(s)), x, y - 16 + hop(s, 12), 92); }]); })(i);
    list.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (o) { o[1](); });
    if (!s.done) { var h = at(s.way[0]), d = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }[s.want || s.d]; c.save(); c.translate(h.x + d[0] * 46, h.y + d[1] * 46); c.rotate(Math.atan2(d[1], d[0])); P(c, 'M-6 -10 L8 0 L-6 10Z', '#fff', INK, 3); c.restore(); }
  };

  S.crumbs = function (c, s) {
    var u = 42, x0 = 33, y0 = 118 - (s.pts[s.pts.length - 1][1]) * 21; function X(p) { return x0 + (p[0] + 0.5) * u; } function Y(p) { return y0 + (p[1] + 0.5) * u; }
    back(c, 'crumbs', function (q) { fill(q, '#1c1440', '#2b1f5c'); for (var i = 0; i < 60; i++) R(q, (i % 8) * 48 - 10, Math.floor(i / 8) * 66 + (i % 2) * 10, 44, 60, 6, 'rgba(255,255,255,.035)'); });
    c.lineCap = c.lineJoin = 'round'; [[50, '#0f0a28'], [44, '#7a5fc0'], [36, '#f0dcb8']].forEach(function (k) { c.strokeStyle = k[1]; c.lineWidth = k[0]; c.beginPath(); s.pts.forEach(function (p, i) { if (i) c.lineTo(X(p), Y(p)); else c.moveTo(X(p), Y(p)); }); c.stroke(); });
    function along(d) { for (var i = 0; i < s.len.length; i++) { if (d <= s.len[i] || i === s.len.length - 1) { var k = clamp(d / s.len[i], -0.4, 1), a = s.pts[i], b = s.pts[i + 1]; return { x: X(a) + (X(b) - X(a)) * k, y: Y(a) + (Y(b) - Y(a)) * k, f: b[0] < a[0] }; } d -= s.len[i]; } }
    for (var d = 0.7; d < s.all - 0.5; d += 0.8) if (d > s.run + 0.3) { var q = along(d); A.put(c, G.crumbs.crumb(Math.floor(d * 3), 26), q.x, q.y); }
    var end = s.pts[s.pts.length - 1]; if (!won(s) || after(s) < 0.15) fit(c, G.crumbs.cake(1, 60), X(end), Y(end) - 6, 66 + sin(s.t * 6) * 3);
    s.pts.slice(1, -1).forEach(function (p, i) { if (i < s.seg) return; var e = s.dirs[i + 1], r = { U: -1.57, L: 3.14, R: 0 }[e], first = i === s.seg && !s.want; c.save(); c.translate(X(p), Y(p)); c.rotate(r); c.scale(first ? 1.15 + sin(s.t * 12) * 0.12 : 0.8, first ? 1.15 + sin(s.t * 12) * 0.12 : 0.8); P(c, 'M-9 -10 L9 0 L-9 10Z', first ? '#ff5a6e' : '#b99be8', '#fff', 3); c.restore(); });
    var m = along(s.run), g = along(Math.max(0, s.cat)), st = Math.floor(s.t * 10) % 2; if (!lost(s)) fit(c, G.crumbs.mouse(st, 60, ''), m.x, m.y - 12 + hop(s), 70, 0, m.f);
    fit(c, G.crumbs.guard(0, st, 60, ''), g.x, g.y - 20 + (s.cat < 0 ? -s.cat * 30 : 0), 92);
  };

  S.gnome = function (c, s) {
    back(c, 'gnome', function (q) { fill(q, '#7ec8ee', '#c8ecf7', '#8fd45f'); cloud(q, 60, 100, 0.9); cloud(q, 310, 110, 0.7); hill(q, 210, 50, 100, '#6db96a', 3); q.fillStyle = lin(q, 210, H, '#8fd45f', '#4f9f45'); q.fillRect(0, 210, W, 310); for (var i = 0; i < 5; i++) { q.fillStyle = 'rgba(255,255,255,.12)'; q.beginPath(); q.moveTo(i * 80 - 10, 210); q.lineTo(i * 80 + 30, 210); q.lineTo(i * 150 - 90, H); q.lineTo(i * 150 - 170, H); q.fill(); } R(q, 24, 92, 312, 128, 4, 'rgba(255,255,255,.16)'); for (i = 0; i < 16; i++) P(q, 'M' + (30 + i * 20) + ' 94 V214', null, 'rgba(255,255,255,.5)', 1.6); for (i = 0; i < 6; i++) P(q, 'M26 ' + (100 + i * 20) + ' H334', null, 'rgba(255,255,255,.5)', 1.6); P(q, 'M26 220 V92 H334 V220', null, '#8f9ab5', 13); P(q, 'M26 220 V92 H334 V220', null, '#fff', 9); });
    var me = root.Micro.BY.gnome, i; for (i = 0; i < 5; i++) if (s.shut[i]) { var p = G.gnome.gnome('s', i, lost(s) ? 'joy' : 'ok'), sv = lost(s) && s.saved === i; A.put(c, p, me.x(s, i), 178 + (sv ? -Math.abs(sin(after(s) * 9)) * 18 : sin(s.t * 5 + i) * 2), 0.78); } else if (!s.ball) { c.globalAlpha = 0.45 + 0.35 * sin(s.t * 8); A.ring(c, me.x(s, i), 168, 24, '#fff6a0', 4); c.globalAlpha = 1; }
    var x = 180, y = 432, r = 28, k = s.ball ? s.ball.t : 0; if (s.ball) { var q = Math.min(1, k); x = 180 + (s.ball.to - 180) * q; y = 432 + (166 - 432) * q - sin(q * 3.14) * 30; r = 28 - 14 * q; if (k > 1 && lost(s)) { x += (k - 1) * 30; y += (k - 1) * 60; } if (k > 1 && won(s)) y = 166 + Math.min(1, (k - 1)) * 40; }
    shade(c, x, s.ball ? 462 - Math.min(1, k) * 250 : 462, r); G.gnome.ball(c, x, y, r, s.ball ? k * 9 : 0); if (!s.ball) { c.globalAlpha = 0.4 + 0.3 * sin(s.t * 9); P(c, 'M168 390 L180 374 L192 390 M168 370 L180 354 L192 370', null, '#fff', 6); c.globalAlpha = 1; }
  };

  S.sort = function (c, s) {
    back(c, 'sort', function (q) { fill(q, '#ffd9a0', '#ff9f7a'); q.fillStyle = '#8fd0a8'; q.fillRect(0, 0, 180, H); q.fillStyle = '#9db8f2'; q.fillRect(180, 0, 180, H); for (var i = 0; i < 14; i++) { q.fillStyle = 'rgba(255,255,255,.1)'; q.beginPath(); q.moveTo(180, 300); q.arc(180, 300, 700, i * 0.45, i * 0.45 + 0.22); q.fill(); } });
    both(function (e) { var x = 180 + e * 108; shade(c, x, 482, 70); P(c, 'M' + (x - 62) + ' 380 H' + (x + 62) + ' L' + (x + 50) + ' 484 H' + (x - 50) + 'Z', e < 0 ? '#3f9f6a' : '#4f6fd0', INK, 5); R(c, x - 68, 370, 136, 20, 9, e < 0 ? '#5fc48a' : '#7a98f0'); toon(c, e < 0 ? '🍕' : '🧸', x, 434, 60); });
    s.gone.forEach(function (o) { if (o.t > 1.2) return; var e = o.l ? -1 : 1, k = Math.min(1, o.t); toon(c, o.e, 180 + e * 108 * k, 230 + (380 - 230) * k * k - sin(k * 3.14) * 50, 118 * (1 - k * 0.55), e * k * 2); });
    var n = s.list.length; for (var j = Math.min(n - 1, s.i + 2); j >= s.i; j--) { var o = s.list[j]; if (lost(s) && j === s.i) continue; var q = j - s.i; c.globalAlpha = 1 - q * 0.3; R(c, 180 - 72 + q * 9, 158 - q * 14, 144 - q * 18, 144, 22, INK); R(c, 180 - 68 + q * 9, 162 - q * 14, 136 - q * 18, 136, 19, '#fffaf0'); if (!q) toon(c, o.e, 180, 230, 112, sin(s.t * 6) * 0.06); c.globalAlpha = 1; }
    if (!s.done) both(function (e) { var x = 180 + e * (112 + 6 * sin(s.t * 8)); P(c, 'M' + x + ' 214 l' + e * 16 + ' 16 l' + -e * 16 + ' 16', null, '#fff', 9); }); else if (lost(s)) mark(c, s, 180 + (s.gone[s.gone.length - 1] && s.gone[s.gone.length - 1].l ? -108 : 108), 350);
    if (won(s)) label(c, '✓', 180, 230, 110 * ease(after(s) * 5), '#2fbf71', '#fff');
  };

  // ---------- look and tap ----------
  S.bubble = function (c, s) {
    back(c, 'bubble', function (q) { fill(q, '#16384f', '#2c6f80'); for (var y = 0; y < 12; y++) for (var x = -1; x < 8; x++) R(q, x * 48 + (y % 2) * 24, y * 46, 45, 43, 6, 'rgba(255,255,255,' + (0.03 + rnd(x * 7 + y) * 0.05) + ')'); q.fillStyle = '#f3fbff'; for (x = 0; x < 9; x++) D(q, x * 46, 530, 34 + rnd(x) * 14, '#eaf8ff'); });
    var i, o, a; s.list.forEach(function (o, i) { if (s.done && o === s.chosen && s.fly >= 1) { if (won(s)) { for (var j = 0; j < 8; j++) { a = j * 0.785; D(c, o.x + Math.cos(a) * after(s) * 160, o.y + sin(a) * after(s) * 160, 7, '#fff'); } } else wobble(o, 1); return; } if (lost(s) && o.ok) halo(c, o.x, o.y, 150); wobble(o, 0); });
    function wobble(o, shake) { var x = o.x + (shake ? sin(s.t * 40) * 4 : 0), y = o.y + sin(s.t * 2 + o.a) * 5; fit(c, G.bubble.bubble(o.c, false, 40), x, y, 92); }
    if (!s.done) { c.globalAlpha = 0.5; for (i = 1; i < 5; i++) D(c, 180, 390 - i * 24, 4, '#fff'); c.globalAlpha = 1; } fit(c, G.bubble.hero(140, won(s) ? 'joy' : 'blow'), 104, 446 + hop(s), 150);
    var f = s.chosen ? s.fly : 0, t = s.chosen || { x: 180, y: 410 }; if (f < 1) { halo(c, 188 + (t.x - 188) * f, 420 + (t.y - 420) * f, 130); fit(c, G.bubble.bubble(s.c, false, 40), 188 + (t.x - 188) * f, 420 + (t.y - 420) * f, 90); }
  };

  S.wash = function (c, s) {
    back(c, 'wash', function (q) { G.wash.sky(q, W, H); });
    s.list.forEach(function (o, i) { var on = o.on, y = o.y + sin(s.t * 1.8 + i * 2) * 5, x = o.x, k = 1; if (won(s) && o.on) { k = ease(after(s) * 3); x += (180 + (o === s.first ? -34 : 34) - x) * k; y += (280 - y) * k; k = 1 + k * 0.4; } if (on || lost(s) && o.ok) halo(c, x, y, 130 * k); fit(c, G.wash.sock(o.k, 90), x, y, 92 * k * (on && !s.done ? 1.12 : 1), o.a + sin(s.t * 1.3 + i) * 0.1); });
    if (s.second) mark(c, s, won(s) ? 180 : s.second.x + 24, won(s) ? 210 : s.second.y - 26);
  };

  S.bear = function (c, s) {
    back(c, 'bear', function (q) { fill(q, '#3a2a52', '#5b3f38', '#7a5238'); stars(q, 30, 110, 4); R(q, 12, 118, 336, 336, 24, '#4a3026'); });
    s.list.forEach(function (o) {
      var show = !s.shut || o.dug || lost(s), u = 98; if (o.bear) { if (show) { if (o.dug) fit(c, G.bear.angry(0, 90), o.x + sin(s.t * 40) * 3, o.y, 116); else fit(c, G.bear.sleeper(o.i, 90), o.x, o.y, u); } } else if (show) { R(c, o.x - 44, o.y - 44, 88, 88, 16, '#6b4632'); if (o.dug) fit(c, G.bear.gem(90), o.x, o.y - ease((s.t - o.dug) * 5) * 6 + hop(s, 10), 62); }
      if (s.shut && !o.dug && !(lost(s) && o.bear)) A.put(c, G.bear.soil(0, o.i, 1, u), o.x, o.y);
    });
    if (s.shut && !s.done) { for (var i = 0; i < s.need; i++) { c.globalAlpha = i < s.got ? 1 : 0.35; fit(c, G.bear.gem(60), 180 + (i - (s.need - 1) / 2) * 46, 92, 42); } c.globalAlpha = 1; } else if (!s.done) label(c, 'Look!', 180, 92, 30, '#ffe27a');
  };

  S.doors = function (c, s) {
    back(c, 'doors', function (q) { fill(q, '#6b4632', '#4a2f2a'); for (var i = 0; i < 8; i++) { q.fillStyle = 'rgba(255,255,255,.04)'; q.fillRect(i * 48, 0, 22, 260); } wood(q, 262, '#8a5a3c', '#5c3826', 6); R(q, 0, 256, W, 12, 3, '#c98d5c'); });
    halo(c, 180, 168, 300, '255,225,140'); fit(c, G.doors.shade(s.target, 0, 160), 180, 168, 174);
    s.list.forEach(function (o) { if (o.ok) tell(c, s, o.x, o.y, 140); fit(c, G.doors.item(o.shape, 96), o.x, o.y + (o.ok ? hop(s, 12) : 0), s.list.length > 4 ? 90 : 98); }); if (s.chosen) mark(c, s, s.chosen.x + 34, s.chosen.y - 34);
  };

  S.dice = function (c, s) {
    back(c, 'dice', function (q) { fill(q, '#2fb5c4', '#1a7f9c'); R(q, 26, 150, 308, 350, 40, '#c98d52'); R(q, 36, 160, 288, 330, 32, '#1f8f6a'); R(q, 44, 168, 272, 314, 26, '#2aa87c'); both(function (e) { for (var i = 0; i < 4; i++) P(q, 'M' + (180 + e * 176) + ' 60 q' + -e * (30 + i * 18) + ' ' + (-6 + i * 14) + ' ' + -e * (52 + i * 10) + ' ' + (30 + i * 22), null, i % 2 ? '#3f9f5a' : '#74c96f', 11); }); });
    label(c, s.sum, 180, 112, 60, '#ffe27a');
    s.list.forEach(function (o) { var on = o.on; if (on) halo(c, o.x, o.y, 140); fit(c, G.dice.die(o.v, on, 90), o.x, o.y + (on ? -6 + hop(s) : 0), on ? 98 : 90, o.a); }); if (s.done) mark(c, s, 180, 170);
  };

  S.shore = function (c, s) {
    back(c, 'shore', function (q) { fill(q, '#ffe3a8', '#f0c078'); q.fillStyle = '#5fd0d6'; q.beginPath(); q.moveTo(0, 0); q.lineTo(W, 0); q.lineTo(W, 150); q.quadraticCurveTo(270, 186, 180, 160); q.quadraticCurveTo(90, 132, 0, 164); q.fill(); P(q, 'M0 164 Q90 132 180 160 Q270 186 360 150', null, '#fff', 9); for (var i = 0; i < 60; i++) D(q, rnd(i) * W, 190 + rnd(i + 70) * 320, 1.6, 'rgba(160,100,40,.35)'); });
    var n = s.word.length, w = Math.min(58, 310 / n), i; for (i = 0; i < n; i++) { R(c, 180 + (i - n / 2) * w + 3, 84, w - 6, 58, 10, 'rgba(10,60,90,.4)'); }
    s.list.forEach(function (o, j) { var k = o.on ? ease((s.t - o.on) * 7) : 0, at = o.on ? s.list.filter(function (q) { return q.on && q.on < o.on; }).length : 0, x = o.x + (180 + (at - n / 2 + 0.5) * w - o.x) * k, y = o.y + (113 - o.y) * k + (won(s) ? -Math.abs(sin(after(s) * 9 + at)) * 12 : 0); if (o.no && s.t - o.no < 0.3) x += sin(s.t * 60) * 6; fit(c, G.shore.tile(o.ch.toLowerCase(), 'dry', false, o.hue, 80), x, y, 92 + (w + 4 - 92) * k, o.a * (1 - k)); });
    fit(c, G.shore.crab(80, 0, 0), 316, 486 + hop(s), 62);
  };

  S.moo = function (c, s) {
    back(c, 'moo', function (q) { fill(q, '#8fd8f2', '#e2f7d8'); hill(q, 232, 40, 120, '#9ad86f', 3); q.fillStyle = lin(q, 232, H, '#86cc5b', '#5aa845'); q.fillRect(0, 232, W, 290); R(q, 172, 200, 16, 44, 3, '#8a5428'); R(q, 92, 76, 176, 136, 14, '#7a4d2e'); R(q, 100, 84, 160, 120, 10, '#ffe9c4'); });
    function pic(a, x, y, size, m) { fit(c, G.moo.pic({ head: a.head, body: a.body }, m), x, y, size); }
    c.save(); c.beginPath(); c.rect(100, 84, 160, 120); c.clip(); pic({ head: s.want[0], body: s.want[1] }, 180, 148, 126); c.restore();
    s.list.forEach(function (o, i) { if (o.ok) tell(c, s, o.x, o.y, 170); shade(c, o.x, o.y + 40, 44); pic(o, o.x, o.y + (o.ok ? hop(s) : 0) + sin(s.t * 4 + i) * 2, s.list.length > 4 ? 104 : 124, o === s.chosen && lost(s) ? 'ok' : 'ok'); }); if (s.chosen) mark(c, s, s.chosen.x + 42, s.chosen.y - 36);
  };

  S.grumps = function (c, s) {
    back(c, 'grumps', function (q) { fill(q, '#4a5a8a', '#6b7fae'); for (var i = 0; i < 9; i++) { var x = 76 + (i % 3) * 104, y = 214 + Math.floor(i / 3) * 112; O(q, x, y, 48, 17, 'rgba(20,20,60,.5)'); O(q, x, y - 3, 44, 14, '#2b2a52'); } });
    s.list.forEach(function (o) { if (s.t < o.t) return; var k = ease((s.t - o.t) * 6), g = o.glad ? s.t - o.glad : 0, y = o.y + (1 - k) * 60; c.save(); c.beginPath(); c.rect(o.x - 60, o.y - 90, 120, 126); c.clip(); kit(c, G.grumps.grump(o.k, o.glad ? 1 : 0), o.x, y - (o.glad ? Math.abs(sin(g * 9)) * 12 : 0), (o.k === 'big' ? 120 : 108) * k); c.restore(); if (o.glad && g < 0.5) { c.globalAlpha = 1 - g * 2; toon(c, '⭐', o.x + 26, o.y - 46 - g * 60, 30); toon(c, '⭐', o.x - 28, o.y - 36 - g * 50, 24); c.globalAlpha = 1; } });
  };

  S.bus = function (c, s) {
    back(c, 'bus', function (q) { fill(q, '#141a48', '#2b2f74'); stars(q, 50, 170, 5); D(q, 300, 110, 24, '#fdf4d0'); for (var i = 0; i < 6; i++) { R(q, i * 64 - 8, 150 + rnd(i) * 60, 56, 220, 4, '#1d2258'); for (var j = 0; j < 8; j++) if (rnd(i * 9 + j) < 0.5) R(q, i * 64 + (j % 2) * 22, 176 + rnd(i) * 60 + Math.floor(j / 2) * 28, 12, 16, 2, '#ffd97a'); } q.fillStyle = '#3a3a66'; q.fillRect(0, 352, W, 168); q.fillStyle = '#5b5b8c'; q.fillRect(0, 352, W, 8); });
    var n = s.on.length, go = s.ask ? 1 : 0, shake = sin(s.t * 20) * 1.5, w = Math.min(64, 300 / n), i, x; c.save(); c.translate(s.ask ? 0 : s.t < 0.35 ? -380 * (1 - ease(s.t / 0.35)) : 0, shake);
    R(c, 12, 176, 336, 158, 26, INK); R(c, 17, 181, 326, 148, 22, '#e8505b'); R(c, 17, 290, 326, 14, 0, '#ffcf4a'); R(c, 28, 194, 304, 78, 14, '#1b2350'); R(c, 32, 198, 296, 70, 11, '#ffe9b0'); [80, 280].forEach(function (x) { D(c, x, 332, 25, INK); D(c, x, 332, 11, '#dfe5ef'); });
    for (i = 0; i < n; i++) { x = 180 + (i - (n - 1) / 2) * w; if (s.ask && i === s.off && !s.done) { label(c, '?', x, 234, 46, '#ff5a6e', '#fff'); continue; } if (s.t > s.look && !s.ask) continue; animal(c, s.on[i], x, 236 + (won(s) ? hop(s, 8) : 0), w * 0.92); }
    if (s.t > s.look && !s.ask) { R(c, 32, 198, 296, 70, 11, '#1b2350'); } c.restore();
    if (s.ask) s.list.forEach(function (o) { if (o.ok) tell(c, s, o.x, o.y, 130); R(c, o.x - w * 0.56, o.y - 38, w * 1.12, 76, 16, 'rgba(255,255,255,.92)'); animal(c, o.e, o.x, o.y, w * 0.95); }); if (s.chosen) mark(c, s, s.chosen.x + 22, s.chosen.y - 34);
  };

  var CLOTH = ['#e8505b', '#4a8fe0', '#ffc43a', '#3fae7a', '#9a6be0'];
  function patch(c, o, x, y, u) {
    R(c, x - u / 2, y - u / 2, u, u, 5, CLOTH[o.c]); c.save(); K.box(c, x - u / 2, y - u / 2, u, u, 5); c.clip(); c.globalAlpha = 0.85; var i, j;
    if (o.f === 0) for (i = -1; i < 2; i++) for (j = -1; j < 2; j++) D(c, x + i * u * 0.3, y + j * u * 0.3, u * 0.075, '#fff'); else if (o.f === 1) for (i = -2; i < 3; i++) { c.fillStyle = '#fff'; c.fillRect(x + i * u * 0.24 - u * 0.045, y - u / 2, u * 0.09, u); } else if (o.f === 2) toonHeart(c, x, y, u * 0.3); else for (i = 0; i < 6; i++) D(c, x + Math.cos(i * 1.257) * u * 0.17 * (i < 5 ? 1 : 0), y + sin(i * 1.257) * u * 0.17 * (i < 5 ? 1 : 0), u * 0.12, i < 5 ? '#fff' : '#ffcf4a');
    c.restore(); c.setLineDash([6, 5]); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; K.box(c, x - u / 2 + 5, y - u / 2 + 5, u - 10, u - 10, 3); c.stroke(); c.setLineDash([]);
  }
  function toonHeart(c, x, y, r) { c.save(); c.translate(x, y); c.scale(r / 20, r / 20); P(c, 'M0 18 C-34 -4 -18 -28 0 -10 C18 -28 34 -4 0 18Z', '#fff'); c.restore(); }
  S.quilt = function (c, s) {
    back(c, 'quilt', function (q) { fill(q, '#8d5570', '#c07f86'); for (var i = 0; i < 9; i++) { q.fillStyle = 'rgba(255,225,215,.08)'; q.fillRect(i * 48, 0, 24, H); } R(q, 32, 78, 296, 296, 18, '#7a3f58'); R(q, 38, 82, 284, 284, 14, '#fbe7d1'); });
    var u = 88, k = s.chosen ? ease(after(s) * 5) : 0; s.cells.forEach(function (o, i) { var x = 180 + (i % 3 - 1) * (u + 3), y = 224 + (Math.floor(i / 3) - 1) * (u + 3); if (i === s.hole) { R(c, x - u / 2, y - u / 2, u, u, 5, '#5b2f45'); if (!s.done) { c.globalAlpha = 0.6 + 0.4 * sin(s.t * 8); A.ring(c, x, y, 24, '#fff', 5); c.globalAlpha = 1; } } else patch(c, o, x, y, u); });
    var hx = 180 + (s.hole % 3 - 1) * 91, hy = 224 + (Math.floor(s.hole / 3) - 1) * 91; s.list.forEach(function (o) { var a = o === s.chosen ? k : 0; if (o.ok) tell(c, s, o.x, o.y, 140); patch(c, o, o.x + (hx - o.x) * a, o.y + (hy - o.y) * a, 72 + 16 * a); }); if (s.chosen) mark(c, s, hx + 30, hy - 30);
  };

  S.scales = function (c, s) {
    back(c, 'scales', function (q) { fill(q, '#2c7a55', '#1a5038'); for (var i = 0; i < 8; i++) { q.fillStyle = i % 2 ? '#e8505b' : '#fff6e8'; q.beginPath(); q.moveTo(i * 45, 0); q.lineTo(i * 45 + 45, 0); q.lineTo(i * 45 + 45, 56); q.arc(i * 45 + 22.5, 56, 22.5, 0, 3.15); q.fill(); } wood(q, 394, '#b9783f', '#7d4a24', 3); R(q, 0, 388, W, 12, 3, '#e0a868'); });
    var two = s.on.length > 1; s.on.forEach(function (o, i) {
      var x = 180, y = two ? 172 + i * 128 : 220, k = two ? 0.82 : 1.15, a = o.d * -0.2 * ease(s.t * 3) + sin(s.t * 3 + i) * 0.015; c.save(); c.translate(x, y); c.scale(k, k); R(c, -6, -34, 12, 92, 4, '#c98a24'); R(c, -40, 52, 80, 14, 6, '#8f5a16');
      c.save(); c.translate(0, -30); c.rotate(a); R(c, -98, -5, 196, 10, 5, '#ffe08a'); c.restore(); D(c, 0, -30, 10, '#c98a24');
      both(function (e) { var px = e * 94 * Math.cos(a), py = -30 + e * 94 * sin(a); P(c, 'M' + px + ' ' + py + ' l-26 44 M' + px + ' ' + py + ' l26 44', null, '#ffe9b0', 2.5); P(c, 'M' + (px - 36) + ' ' + (py + 44) + ' H' + (px + 36) + ' Q' + (px + 26) + ' ' + (py + 62) + ' ' + px + ' ' + (py + 62) + ' Q' + (px - 26) + ' ' + (py + 62) + ' ' + (px - 36) + ' ' + (py + 44) + 'Z', '#e0a23a', '#8f5a16', 3); toon(c, e < 0 ? o.l : o.r, px, py + 20, 54); }); c.restore();
    });
    s.list.forEach(function (o) { if (o.ok) tell(c, s, o.x, o.y, 140); R(c, o.x - 45, o.y - 42, 90, 84, 20, INK); R(c, o.x - 41, o.y - 38, 82, 76, 17, '#fffaf0'); toon(c, o.e, o.x, o.y + (o.ok ? hop(s, 8) : 0), 62); }); if (s.chosen) mark(c, s, s.chosen.x + 34, s.chosen.y - 34);
  };

  S.duck = function (c, s) {
    back(c, 'duck', function (q) { fill(q, '#6fd3ea', '#2f9fc8'); for (var i = 0; i < 30; i++) R(q, rnd(i) * W, 70 + rnd(i + 50) * 440, 34, 4, 2, 'rgba(255,255,255,.28)'); });
    s.list.forEach(function (o) { var y = o.y + sin(s.t * 3 + o.d) * 3, odd = o.ok && s.how === 'kind', flip = o.ok && s.how === 'turn'; if (o.ok) tell(c, s, o.x, o.y, s.size * 1.8); O(c, o.x, y + s.size * 0.32, s.size * 0.44, s.size * 0.12, 'rgba(255,255,255,.4)'); if (odd) fit(c, G.moo.pic({ head: 'frog', body: 'duck' }, 'ok'), o.x, y + hop(s), s.size, 0, false); else fit(c, odd ? G.bubble.duck(90) : G.moo.pic({ head: 'duck', body: 'duck' }, 'ok'), o.x, y + (o.ok ? hop(s) : 0), s.size, 0, flip); }); if (s.chosen) mark(c, s, s.chosen.x + s.size * 0.34, s.chosen.y - s.size * 0.34);
  };

  S.dermot = function (c, s) {
    back(c, 'dermot', function (q) { fill(q, '#ffe3b0', '#f5c98a'); q.fillStyle = '#5fc6de'; q.fillRect(0, 0, W, 74); P(q, 'M0 74 Q45 86 90 74 T180 74 T270 74 T360 74', null, '#fff', 7); for (var i = 0; i < 70; i++) D(q, rnd(i) * W, 90 + rnd(i + 80) * 420, 1.6, 'rgba(150,90,40,.35)'); });
    var X = G.dermot; s.list.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (o) {
      if (o.ok && s.done) halo(c, o.x, o.y - 6, 130); var key = 'dm' + JSON.stringify(o.ok ? 'x' : o.look) + s.k, p = K.pic(key, 60 * s.k, 66 * s.k, function (q) { q.scale(s.k, s.k); q.translate(30, 58); var l = {}, src = o.ok ? X.rules.DERMOT_LOOK : o.look; Object.keys(src).forEach(function (k) { l[k] = src[k]; }); l.x = l.y = 0; X.drawPerson(q, l); });
      var x = o.x + (o.no && s.t - o.no < 0.35 ? sin(s.t * 50) * 5 : 0); c.drawImage(p, x - 30 * s.k, o.y - 34 * s.k + (o.ok ? hop(s) : 0), 60 * s.k, 66 * s.k);
    }); if (s.chosen) mark(c, s, s.chosen.x + 26, s.chosen.y - 40);
    if (!s.done) { D(c, 326, 92, 28, INK); D(c, 326, 92, 25, '#fff6e0'); c.save(); c.beginPath(); c.arc(326, 92, 24, 0, 7); c.clip(); var d = K.pic('dmhead', 60, 66, function (q) { q.translate(30, 58); var l = {}, src = X.rules.DERMOT_LOOK; Object.keys(src).forEach(function (k) { l[k] = src[k]; }); l.x = l.y = 0; X.drawPerson(q, l); }); c.drawImage(d, 326 - 42, 78, 84, 92); c.restore(); }
  };

  S.pipes = function (c, s) {
    back(c, 'pipes' + s.rows, function (q) { fill(q, '#8fd8a8', '#4f9f6a'); for (var i = 0; i < 26; i++) O(q, rnd(i) * W, rnd(i + 40) * H, 26, 12, 'rgba(255,255,255,.08)', rnd(i) * 3); var g = s.rows === 4 ? 88 : 100; for (i = 0; i < s.rows; i++) for (var j = 0; j < 3; j++) R(q, 80 + j * 100 - 43, 150 + i * g - 41, 86, 82, 14, 'rgba(20,70,50,.28)'); });
    var g = s.rows === 4 ? 88 : 100, last = s.list[s.list.length - 1], ax = 80 + s.from * 100, bx = 80 + s.to * 100, by = 150 + (s.rows - 1) * g;
    P(c, 'M' + ax + ' 84 V' + (150 - g / 2 + 4), null, '#8f4a1c', 28); P(c, 'M' + ax + ' 84 V' + (150 - g / 2 + 4), null, '#5fc6ff', 14); R(c, ax - 26, 74, 52, 18, 8, '#8f4a1c'); R(c, ax - 22, 77, 44, 8, 4, '#ffb46a');
    s.list.forEach(function (o, i) {
      c.save(); c.translate(o.x, o.y); c.rotate((o.t - o.turn) * Math.PI / 2 + (o.turn ? 0 : 0)); var r = 44, h = g / 2 > 46 ? 48 : 46, d = o.bend ? 'M0 ' + -h + ' Q0 0 ' + h + ' 0' : 'M0 ' + -h + ' V' + h, wet = i < s.flow - 0.3; P(c, d, null, '#7a3f18', 32); P(c, d, null, '#e08a4a', 25); P(c, d, null, wet ? '#5fc6ff' : '#5b3420', 13); if (wet) P(c, d, null, '#c9f0ff', 4); c.restore();
    });
    var y = by + g / 2 + 34, k = won(s) ? ease(after(s) * 3) : 0; P(c, 'M' + bx + ' ' + (y + 6) + ' V' + (y - 14 - k * 10), null, '#2f7d3c', 7); R(c, bx - 26, y + 2, 52, 28, 7, '#c9603a'); R(c, bx - 30, y - 2, 60, 11, 5, '#e88a5c');
    for (var j = 0; j < 6; j++) D(c, bx + Math.cos(j * 1.047) * (6 + k * 15), y - 22 - k * 14 + sin(j * 1.047) * (6 + k * 15), 6 + k * 8, k ? '#ff8ab0' : '#c9b08a'); D(c, bx, y - 22 - k * 14, 6 + k * 6, '#ffcf4a');
  };

  // ---------- the bosses ----------
  function arcadeDark(q) { fill(q, '#140c33', '#2a1650', '#1a0f3a'); for (var i = 0; i < 5; i++) { var x = i * 84 - 20; R(q, x, 170 + (i % 2) * 16, 70, 200, 10, '#0f0827'); R(q, x + 8, 186 + (i % 2) * 16, 54, 48, 6, ['#ff5ab0', '#4ad0ff', '#ffcf4a', '#8a6bff', '#4ae0a0'][i]); q.globalAlpha = 0.25; halo(q, x + 35, 210 + (i % 2) * 16, 170, ['255,90,176', '74,208,255', '255,207,74', '138,107,255', '74,224,160'][i]); q.globalAlpha = 1; } q.fillStyle = '#1c1140'; q.fillRect(0, 400, W, 120); for (i = 0; i < 8; i++) P(q, 'M' + (i * 70 - 60) + ' 520 L' + (90 + i * 26) + ' 400', null, 'rgba(255,90,200,.18)', 2); for (i = 0; i < 4; i++) P(q, 'M0 ' + (404 + i * i * 12) + ' H360', null, 'rgba(255,90,200,.18)', 2); }

  S.guard = function (c, s) {
    back(c, 'guard', arcadeDark); var y = 430, m = s.mode, x = 24 + s.x * 300, gx = 200, look = m === 'look' || lost(s), st = Math.floor(s.t * 9) % 2;
    R(c, 318, 270, 60, 190, 8, '#0c061f'); R(c, 324, 276, 54, 184, 6, '#ffd97a'); halo(c, 350, 360, 240, '255,217,122'); label(c, 'EXIT', 326, 254, 16, '#7dffb0');
    if (look) { c.globalAlpha = 0.45; P(c, 'M' + (gx - 20) + ' 236 L-60 380 L-60 520 L330 520 Z', '#fff3a0'); c.globalAlpha = 1; }
    var turn = m === 'turn' ? sin(s.t * 40) * 3 : 0; fit(c, G.crumbs.guard(0, m === 'away' ? st : 0, 100, look ? '' : ''), gx + turn, 250, 170, 0, !look); if (!look) { c.save(); c.translate(gx + turn, 0); O(c, 0, 224, 30, 32, '#1d2f7a'); R(c, -34, 188, 68, 16, 6, '#16245f'); c.restore(); }
    if (m === 'turn') label(c, '!', gx, 150, 58, '#ffcf4a'); if (lost(s)) label(c, '!!', gx, 150, 58, '#ff5a6e');
    var sheet = !s.go && !s.done; shade(c, x, y + 38, 34); if (sheet) { var p = G.crumbs.sheet(80); fit(c, p, x, y + 8, 88); } else fit(c, G.crumbs.mouse(st, 80, ''), x, y - 2 + hop(s), 94);
    R(c, 40, 478, 280, 12, 6, 'rgba(255,255,255,.18)'); R(c, 40, 478, 280 * clamp(s.x, 0.03, 1), 12, 6, '#7dffb0');
  };

  S.claw = function (c, s) {
    back(c, 'claw', function (q) { fill(q, '#3a1a6b', '#7a2f8f', '#ff7ab0'); for (var i = 0; i < 9; i++) { q.fillStyle = 'rgba(255,255,255,.05)'; q.fillRect(i * 44, 0, 20, H); } R(q, 0, 62, W, 16, 0, '#ffcf4a'); });
    var i; for (i = 0; i < 14; i++) toon(c, ['🧸', '🎁', '🎾', '⭐'][i % 4], 14 + i * 26, 502 + (i % 3) * 8, 50, rnd(i) * 1.6 - 0.8);
    var up = lost(s) ? Math.max(0, s.up - 0.25) * 420 : 0; if (!lost(s) || s.up < 0.02) { shade(c, s.x, 472, 34); }
    fit(c, G.crumbs.mouse(Math.floor(s.t * 10) % 2, 80, ''), s.x, 440 - up + hop(s), 82, lost(s) ? sin(s.t * 14) * 0.25 : 0, s.dir < 0);
    s.claws.forEach(function (o) {
      if (o.t < -0.4) return; var warn = o.t > 0.75 && o.t < 1.12, y = 122 + o.y * 274 - (s.by === o ? up : 0), x = o.x + (warn ? sin(s.t * 60) * 3 : 0), shut = o.t > 1.5 || lost(s) && s.by === o ? 0.55 : 1; if (warn) { c.globalAlpha = 0.28; c.fillStyle = '#ff3a5a'; c.fillRect(o.x - 41, 160, 82, 312); c.globalAlpha = 1; } else if (o.t < 1.12) { c.globalAlpha = 0.25; O(c, o.x, 470, 40, 10, '#200a3a'); c.globalAlpha = 1; }
      P(c, 'M' + x + ' 70 V' + (y - 20), null, '#4a3a6b', 9); P(c, 'M' + x + ' 70 V' + (y - 20), null, '#b9a8e0', 4); R(c, x - 30, y - 34, 60, 34, 12, INK); R(c, x - 26, y - 31, 52, 26, 9, warn ? '#ff5a6e' : '#8a94b8'); both(function (e) { D(c, x + e * 11, y - 18, 6, '#fff'); D(c, x + e * 11 + clamp((s.x - x) * 0.02, -2.5, 2.5), y - 16, 3, INK); P(c, 'M' + (x + e * 4) + ' ' + (y - 27) + ' l' + e * 13 + ' -5', null, INK, 3.5); });
      [-1, 0, 1].forEach(function (e) { P(c, 'M' + (x + e * 16) + ' ' + y + ' q' + e * 34 * shut + ' 22 ' + e * 12 * shut + ' 50', null, INK, 12); P(c, 'M' + (x + e * 16) + ' ' + y + ' q' + e * 34 * shut + ' 22 ' + e * 12 * shut + ' 50', null, '#dfe5f5', 6); });
    }); R(c, 60, 90, 240, 10, 5, 'rgba(0,0,0,.3)'); R(c, 60, 90, 240 * clamp(s.n / s.all, 0.03, 1), 10, 5, '#7dffb0');
  };

  S.jukebox = function (c, s) {
    back(c, 'jukebox', function (q) { arcadeDark(q); P(q, 'M22 500 V200 Q22 70 180 66 Q338 70 338 200 V500Z', '#5a2a14', INK, 6); P(q, 'M38 492 V204 Q38 86 180 82 Q322 86 322 204 V492Z', '#a8502c'); P(q, 'M50 492 V206 Q52 98 180 94 Q308 98 310 206 V492Z', '#3a1a38'); });
    c.lineCap = 'round'; for (var i = 0; i < 3; i++) { c.globalAlpha = 0.75; c.strokeStyle = 'hsl(' + ((s.t * 70 + i * 70) % 360) + ',90%,65%)'; c.lineWidth = 6; c.beginPath(); c.arc(180, 206, 150 - i * 11, 3.3, 6.12); c.stroke(); } c.globalAlpha = 1;
    var talk = !s.turn && !s.done, m = lost(s) ? 'mad' : talk ? 'sing' : 'wait', b = Math.abs(sin(s.t * 6)) * (talk ? 6 : 2); both(function (e) { O(c, 180 + e * 34, 134, 17, m === 'mad' ? 10 : 19, '#fff'); D(c, 180 + e * 34, 138, 8, INK); if (m === 'mad') P(c, 'M' + (180 + e * 16) + ' 122 l' + e * 34 + ' -9', null, '#ff5a6e', 6); }); if (won(s)) P(c, 'M160 160 Q180 184 200 160Z', '#ff8ab0', INK, 3); else O(c, 180, 166, 15, 5 + b, INK);
    s.pads.forEach(function (o) { var col = ['#ff5a7e', '#4ab8ff', '#ffc83a', '#4ae08a'][o.i], k = 1 + o.lit * 0.1; if (o.lit > 0.1) halo(c, o.x, o.y, 230, ['255,90,126', '74,184,255', '255,200,58', '74,224,138'][o.i]); c.save(); c.translate(o.x, o.y); c.scale(k, k); R(c, -68, -58, 136, 124, 26, INK); R(c, -63, -54, 126, 108, 23, col); c.globalAlpha = o.lit * 0.75 + (s.turn ? 0.08 : 0); R(c, -63, -54, 126, 108, 23, '#fff'); c.globalAlpha = 1; animal(c, ['🐸', '🐧', '🐤', '🐷'][o.i] === '🐧' ? '🐭' : ['🐸', '🐧', '🐤', '🐷'][o.i], 0, 0, 78); c.restore(); });
    if (!s.done) for (i = 0; i < s.tune.length; i++) D(c, 180 + (i - (s.tune.length - 1) / 2) * 19, 481, i < (s.turn ? s.i : s.shown) ? 7 : 5, s.turn ? i < s.i ? '#7dffb0' : 'rgba(255,255,255,.4)' : i < s.shown ? '#ffcf4a' : 'rgba(255,255,255,.4)');
  };

  S.laundry = function (c, s) {
    back(c, 'laundry', function (q) { G.wash.sky(q, W, H); }); var sh = s.hurt * 4 * sin(s.t * 60), k = s.hp / s.full, dead = won(s) ? Math.max(0, 1 - after(s) * 2.5) : 1;
    s.shots.forEach(function (o) { fit(c, G.wash.shot(40), o.x, o.y, 34); }); if (dead) { c.save(); c.translate(s.bx + sh, 134 + sin(s.t * 3) * 5); c.scale(dead * (1 + s.hurt * 0.04), dead * (2 - 1 - s.hurt * 0.04)); fit(c, G.wash.big(0, 150), 0, 0, 164); both(function (e) { O(c, e * 22, 6, 13, 12, '#fff'); D(c, e * 22 + clamp((s.x - s.bx) * 0.03, -4, 4), 9, 6, INK); P(c, 'M' + e * 8 + ' -8 l' + e * 28 + ' -9', null, INK, 6); }); P(c, 'M-16 32 Q0 ' + (22 + s.hurt * 12) + ' 16 32', null, INK, 6); c.restore(); }
    if (won(s)) for (var i = 0; i < 12; i++) { var a = i * 0.524, q = after(s) * 260; fit(c, G.wash.sock(i % 10, 60), s.bx + Math.cos(a) * q, 140 + sin(a) * q + q * q * 0.003, 58, s.t * 4 + i); }
    s.bad.forEach(function (o, i) { fit(c, i % 2 ? G.wash.iron(70) : G.wash.sock(6, 70), o.x, o.y, 66, sin(o.y * 0.03) * 0.6); }); if (!(s.safe && Math.floor(s.t * 14) % 2) || s.done) fit(c, G.wash.ship(90, lost(s)), s.x, 440 + (lost(s) ? after(s) * 120 : hop(s)), 96, lost(s) ? after(s) * 2 : 0);
    R(c, 70, 72, 220, 13, 7, 'rgba(0,0,0,.45)'); if (k > 0) R(c, 72, 74, 216 * k, 9, 5, '#ff5a7e'); for (var j = 0; j < 2; j++) { c.globalAlpha = j < s.lives ? 1 : 0.2; c.save(); c.translate(24 + j * 26, 477); c.scale(0.6, 0.6); P(c, 'M0 18 C-34 -4 -18 -28 0 -10 C18 -28 34 -4 0 18Z', '#ff5a6e', '#fff', 4); c.restore(); } c.globalAlpha = 1;
  };

  S.dragon = function (c, s) {
    back(c, 'dragon', function (q) { fill(q, '#2a0f3a', '#7a1f3f', '#ff8a4a'); stars(q, 40, 180, 6); hill(q, 330, 90, 120, '#4a1a3f', 4); q.fillStyle = '#2a1230'; q.beginPath(); q.moveTo(0, 390); q.quadraticCurveTo(180, 350, W, 390); q.lineTo(W, H); q.lineTo(0, H); q.fill(); P(q, 'M96 520 Q140 420 160 372 H200 Q220 420 264 520Z', '#5b3a52'); });
    var ow = s.ow || 0, ks = 1 + s.roar * 0.1, b = s.ball; c.save(); c.translate(180 + sin(s.t * 60) * ow * 5, 214 + sin(s.t * 2.4) * 6 - (won(s) ? after(s) * 160 : 0)); c.scale(ks, ks); fit(c, G.knight.dragon(200, 0, true), 0, 0, 268, ow * 0.12); c.restore();
    if (b) { var k = Math.max(0, b.k), side = b.side * 60 * sin(Math.min(1, k) * 3.14), x = 180 + side, y = 236 + (424 - 236) * k * k, r = 15 + 36 * k; halo(c, x, y, r * 5, b.back ? '120,220,255' : '255,150,60'); D(c, x, y, r, b.back ? '#5ad1ff' : '#ff5a2a'); D(c, x + sin(s.t * 20) * 2, y + r * 0.1, r * 0.72, b.back ? '#c9f3ff' : '#ffb03a'); D(c, x, y + r * 0.2, r * 0.4, '#fff6c0'); if (!b.back && k > 0.74) { c.globalAlpha = 0.9; A.ring(c, x, y, r + 14, '#fff', 6); c.globalAlpha = 1; } }
    var sw = s.swing / 0.32, burn = s.burn !== undefined && s.t - s.burn < 0.6; shade(c, 180, 492, 50); fit(c, G.knight.knight(130, sw ? 'jump' : 0, 0), 150, 448 + hop(s), 138, burn ? 0.3 : 0); c.save(); c.translate(196, 456); c.rotate(-1.9 + (sw ? (1 - sw) * 2.9 : 0.5)); R(c, 6, -7, 84, 14, 6, INK); R(c, 10, -4, 78, 8, 4, '#eef3ff'); R(c, 2, -18, 9, 36, 4, '#ffcf4a'); c.restore(); if (sw > 0.2) { c.globalAlpha = sw * 0.8; P(c, 'M112 372 Q190 318 276 394', null, '#fff', 13); c.globalAlpha = 1; }
    for (var i = 0; i < s.need; i++) { c.globalAlpha = i < s.need - s.hits ? 1 : 0.2; D(c, 180 + (i - (s.need - 1) / 2) * 20, 76, 7, '#ff8a4a'); } for (i = 0; i < 2; i++) { c.globalAlpha = i < s.lives ? 1 : 0.2; c.save(); c.translate(24 + i * 26, 477); c.scale(0.6, 0.6); P(c, 'M0 18 C-34 -4 -18 -28 0 -10 C18 -28 34 -4 0 18Z', '#ff5a6e', '#fff', 4); c.restore(); } c.globalAlpha = 1;
  };

  function friend(c, k, x, y, size, m) {
    if (k === 'sloth') fit(c, G.sloth.sloth('nap', 60), x, y, size * 1.15); else if (k === 'hog') fit(c, G.pinball.hog(60, 0, ''), x, y, size); else if (k === 'cat') G.knock.cat(c, 0, x, y + 2, size * 0.95, m, [0, 0]); else if (k === 'crab') fit(c, G.shore.crab(60, 0, 0), x, y, size); else if (k === 'duck') fit(c, G.bubble.duck(60), x, y, size); else if (k === 'chick') fit(c, G.nest.chick(0, 'fly', 0), x, y, size * 1.1); else if (k === 'mouse') animal(c, '🐭', x, y, size * 0.9); else if (k === 'hen') fit(c, G.basket.hen(0, 0, 60), x, y, size); else if (k === 'fish') kit(c, G.fish.body('gold', 'calm'), x, y, size * 1.3); else animal(c, '🐮', x, y, size * 0.9);
  }
  S.breakout = function (c, s) {
    back(c, 'breakout', arcadeDark);
    s.blocks.forEach(function (o) { c.save(); K.box(c, o.x - 32, o.y - 24, 64, 48, 9); c.fillStyle = '#2f5fb0'; c.fill(); c.clip(); friend(c, o.k, o.x, o.y + 2, 42, 'ok'); c.restore(); c.globalAlpha = 0.38; R(c, o.x - 32, o.y - 24, 64, 48, 9, '#bfe6ff'); c.globalAlpha = 1; K.box(c, o.x - 32, o.y - 24, 64, 48, 9); c.strokeStyle = '#e6f6ff'; c.lineWidth = 3; c.stroke(); P(c, 'M' + (o.x - 24) + ' ' + (o.y - 4) + ' l14 -14', null, '#fff', 4); });
    s.free.forEach(function (o) { friend(c, o.k, o.x, o.y - sin(Math.min(1, o.t * 1.4) * 3.14) * 40 + o.t * o.t * 260, 56, 'glee'); var q = o.t * 160; if (o.t < 0.35) for (var i = 0; i < 6; i++) R(c, o.x + Math.cos(i * 1.05) * q, o.y + sin(i * 1.05) * q, 9, 9, 2, '#dff4ff'); });
    s.balls.forEach(function (b) { halo(c, b.x, b.y, 60); D(c, b.x, b.y, 11, '#fff'); D(c, b.x, b.y, 7, '#ffcf4a'); }); if (s.t < s.start && s.balls[0]) { c.globalAlpha = 0.6; P(c, 'M' + (s.balls[0].x + 8) + ' 384 l22 -40', null, '#fff', 4); c.globalAlpha = 1; }
    R(c, s.x - s.wide, 452, s.wide * 2, 20, 10, INK); R(c, s.x - s.wide + 3, 455, s.wide * 2 - 6, 14, 7, '#ff5ab0'); R(c, s.x - s.wide + 9, 457, s.wide * 2 - 18, 4, 2, 'rgba(255,255,255,.7)');
    label(c, Math.min(s.got, s.need) + '/' + s.need, 318, 482, 20, '#7dffb0'); for (var i = 0; i < 2; i++) { c.globalAlpha = i < s.lives ? 1 : 0.2; D(c, 24 + i * 24, 482, 8, '#ffcf4a'); } c.globalAlpha = 1;
  };

  // Pictures that must be there before a game starts: the animal heads inside other pictures.
  function ready(then) {
    var left = 3, called = false; function one() { if (!--left && !called) { called = true; then(); } } G.conga.ready(one); G.crumbs.ready(one);
    var all = ['🐻', '🦊', '🐸', '🐰', '🐷', '🐼', '🐯', '🐔', '🐮', '🐵', '🐨', '🦁', '🐭', '🐤'], n = all.length; all.forEach(function (e) { var i = root.Animals.img(e); function ok() { if (!--n) one(); } if (i.complete && i.naturalWidth) ok(); else { i.addEventListener('load', ok); i.addEventListener('error', ok); } });
    setTimeout(function () { if (!called) { called = true; then(); } }, 2500);
  }
  root.Paint = { games: S, ready: ready, fit: fit, kit: kit, toon: toon, animal: animal, friend: friend, halo: halo, label: label, arcadeDark: arcadeDark, stars: stars };
})(window);
