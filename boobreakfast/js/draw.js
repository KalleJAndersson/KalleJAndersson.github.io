/* Boo & Breakfast: the scenery and the ready-made pictures. */
(function (root) {
  'use strict';
  var K = root.PlayKit, T = root.Things, H = root.House, P = T.P, R = T.R, O = T.O;
  var FONT = 'ui-rounded, "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif';

  function unit(key, size, f, pad) { pad = pad || 1.14; return K.pic(key + '@' + Math.round(size), size * pad, size * pad, function (c) { c.translate(size * pad / 2, size * pad / 2); c.scale(size / 100, size / 100); f(c); }); }
  function put(c, pic, x, y, k, rot) { var w = pic.width / 2 * (k || 1), h = pic.height / 2 * (k || 1); if (rot) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(pic, -w / 2, -h / 2, w, h); c.restore(); } else c.drawImage(pic, x - w / 2, y - h / 2, w, h); }
  function item(c, t, size) { return unit('i' + c + t, size, T.list[c][t - 1]); }
  function box(kind, size, open) { return unit('b' + kind + (open ? 'o' : ''), size, function (c) { (kind ? T.trunk : T.pantry)(c, open); }); }
  function cat(size) { return unit('cat', size, T.cat); }
  function web(size) { return unit('web', size, function (c) { c.strokeStyle = 'rgba(236,232,255,.8)'; c.lineWidth = 2.4; c.lineCap = 'round'; for (var i = 0; i < 8; i++) { var a = i * 0.785 + 0.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 52, Math.sin(a) * 52); c.stroke(); } [16, 30, 44].forEach(function (r) { c.beginPath(); for (var i = 0; i <= 8; i++) { var a = i * 0.785 + 0.2, b = a - 0.39; if (i) c.quadraticCurveTo(Math.cos(b) * r * 0.8, Math.sin(b) * r * 0.8, Math.cos(a) * r, Math.sin(a) * r); else c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); }); O(c, 24, -20, 7, 6, '#2b1f3d'); K.disc(c, 21, -22, 1.6, '#fff'); K.disc(c, 26, -22, 1.6, '#fff'); }); }
  function guest(i, size) { return K.pic('g' + i + '@' + Math.round(size), size * 1.2, size * 1.35, function (c) { c.translate(size * 0.6, size * 0.8); c.scale(size / 100, size / 100); T.guests[i](c); }); }
  function moon(size) { return unit('moon', size, function (c) { T.glow(c, 0, 0, 55, '255,236,170', 0.5); K.disc(c, 0, 0, 34, '#ffe9a0'); K.disc(c, -10, -8, 7, '#f2cf72'); K.disc(c, 12, 8, 5, '#f2cf72'); K.disc(c, 8, -16, 3.5, '#f2cf72'); }); }
  function ghost(size) { return unit('ghost', size, function (c) { P(c, 'M-30 40 L-30 -8 C-30 -46 30 -46 30 -8 L30 40 Q22 28 15 40 Q7 28 0 40 Q-7 28 -15 40 Q-22 28 -30 40Z', 'rgba(235,240,255,.92)'); P(c, 'M-28 4 C-44 2 -44 -14 -38 -16 M28 4 C44 2 44 -14 38 -16', null, 'rgba(235,240,255,.92)', 10); T.face(c, 0, -10, 1.3); P(c, 'M-20 -21 L-8 -17 M20 -21 L8 -17', null, T.INK, 3); }); }
  function heart(size) { return unit('heart', size, function (c) { P(c, 'M0 34 C-52 0 -34 -40 0 -16 C34 -40 52 0 0 34Z', '#ff5a7f'); O(c, -17, -12, 8, 6, '#ffb3c4', -0.6); }); }
  function tick(size) { return unit('tick', size, function (c) { K.disc(c, 0, 0, 40, '#fff'); K.disc(c, 0, 0, 34, '#3fae5a'); P(c, 'M-15 1 L-4 13 L17 -12', null, '#fff', 11); }); }
  function star(size, on) { return unit('star' + on, size, function (c) { c.beginPath(); for (var i = 0; i < 10; i++) { var a = -1.571 + i * 0.6283, r = i % 2 ? 18 : 40; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.lineJoin = 'round'; c.lineWidth = 10; c.strokeStyle = c.fillStyle = on ? '#ffc93a' : '#6d6594'; c.stroke(); c.fill(); }); }
  function word(t, size, color) { return K.pic('w' + t + color + Math.round(size), size * (0.75 * t.length + 1), size * 1.5, function (c) { c.font = '900 ' + size + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; var x = size * (0.75 * t.length + 1) / 2, y = size * 0.75; c.lineJoin = 'round'; c.lineWidth = size * 0.26; c.strokeStyle = '#2b1f3d'; c.strokeText(t, x, y); c.fillStyle = color; c.fillText(t, x, y); }); }

  function sky(c, w, h, horizon) {
    c.fillStyle = T.lin(c, 0, h, '#1b1746', '#6a4a9c'); c.fillRect(0, 0, w, h);
    for (var i = 0; i < 70; i++) { var a = Math.sin(i * 91.7) * 43758.5, b = Math.sin(i * 47.3) * 24634.6; K.disc(c, (a - Math.floor(a)) * w, (b - Math.floor(b)) * horizon, i % 7 ? 0.9 : 1.7, 'rgba(255,255,255,' + (0.35 + (i % 5) * 0.12) + ')'); }
    var mx = w * 0.82, my = h * 0.13, r = Math.min(46, w * 0.1); T.glow(c, mx, my, r * 3.4, '255,236,170', 0.4); K.disc(c, mx, my, r, '#fff0b8'); K.disc(c, mx - r * 0.3, my - r * 0.2, r * 0.2, '#f2d98a'); K.disc(c, mx + r * 0.36, my + r * 0.3, r * 0.14, '#f2d98a');
    c.fillStyle = 'rgba(255,255,255,.07)'; [[0.2, 0.2, 90], [0.7, 0.27, 120], [0.35, 0.34, 100]].forEach(function (q) { O(c, w * q[0], h * q[1], q[2], 12, 'rgba(255,255,255,.07)'); });
  }
  // The title: hills, stones, bare trees and the house. geo: { x, y, k } where the house is.
  function title(c, w, h, geo, has, papers) {
    var base = geo.y + 426 * geo.k;
    sky(c, w, h, base);
    c.fillStyle = '#3b2a66'; c.beginPath(); c.moveTo(0, h); c.lineTo(0, base - 70); c.quadraticCurveTo(w * 0.25, base - 130, w * 0.5, base - 60); c.quadraticCurveTo(w * 0.8, base - 140, w, base - 50); c.lineTo(w, h); c.fill();
    function tree(x, y, k, s) { c.save(); c.translate(x, y); c.scale(k * s, k); P(c, 'M0 0 C-4 -40 6 -60 0 -110 M0 -40 C20 -50 26 -70 40 -78 M0 -60 C-18 -70 -20 -90 -36 -94 M2 -80 C14 -90 14 -108 24 -118 M24 -66 C30 -80 28 -88 34 -100', null, '#241a45', 7); c.restore(); }
    tree(geo.x - 26 * geo.k - 20, base + 6, 1.1, 1); tree(geo.x + 390 * geo.k + 26, base + 8, 1.3, -1); if (w > 800) { tree(w * 0.1, base + 10, 1.7, 1); tree(w * 0.92, base + 20, 1.9, -1); tree(w * 0.22, base, 1, -1); }
    c.fillStyle = T.lin(c, base - 10, h, '#4c3a7d', '#1f1840'); c.beginPath(); c.moveTo(0, h); c.lineTo(0, base + 4); c.quadraticCurveTo(w / 2, base - 24, w, base + 4); c.lineTo(w, h); c.fill();
    c.save(); c.translate(geo.x, geo.y); c.scale(geo.k, geo.k); H.draw(c, has, papers); c.restore();
    [[-0.06, 24, 0.8], [1.03, 30, 1], [0.1, 40, 0.7]].forEach(function (g, i) { if (w < 500 && i === 2) return; c.save(); c.translate(geo.x + g[0] * 360 * geo.k, base + g[1]); c.scale(g[2], g[2]); O(c, 0, 0, 26, 6, 'rgba(10,5,30,.4)'); P(c, 'M-18 0 V-30 Q-18 -48 0 -48 Q18 -48 18 -30 V0Z', '#8d86b5'); P(c, 'M-14 -2 V-30 Q-14 -44 0 -44', null, '#aaa4cf', 3); P(c, 'M0 -36 V-14 M-7 -28 H7', null, '#665f91', 3.4); c.restore(); });
    for (var i = 0; i < 26; i++) { var x = (i * 137.5) % w; P(c, 'M' + x + ' ' + (base + 16 + (i * 29) % 50) + ' l-3 -8 M' + x + ' ' + (base + 16 + (i * 29) % 50) + ' l3 -9', null, '#6a55a0', 2); }
  }
  // The reception and the table the board lies on. P: places from game.js.
  function play(c, w, h, p) {
    var dy = p.deskY, x, i;
    c.fillStyle = '#4a3680'; c.fillRect(0, 0, w, dy); c.fillStyle = '#553f90'; for (x = (w / 2) % 34 - 34; x < w; x += 34) c.fillRect(x, 0, 17, dy);
    c.fillStyle = 'rgba(255,255,255,.05)'; for (i = 0; i < w / 34 + 1; i++) for (var y = 70; y < dy; y += 40) { x = (w / 2) % 34 - 34 + i * 34 + 8; P(c, 'M' + x + ' ' + (y - 7) + ' q7 7 0 14 q-7 -7 0 -14Z', 'rgba(255,220,255,.09)'); }
    T.glow(c, w / 2, dy * 0.55, Math.max(220, w * 0.4), '255,200,130', 0.35);
    if (w > 900) [[w / 2 - p.W / 2 - 170, 0], [w / 2 + p.W / 2 + 170, 1]].forEach(function (q) { c.save(); c.translate(q[0], dy - 20); c.scale(1.5, 1.5); H.rooms[q[1] ? 2 : 0].things[q[1] ? 1 : 4][1] && c.translate(q[1] ? -80 : -148, -118 + 12); H.rooms[q[1] ? 2 : 0].things[q[1] ? 1 : 4][1](c); c.restore(); });
    // table
    c.fillStyle = T.lin(c, dy, h, '#5a3524', '#2f1a18'); c.fillRect(0, dy, w, h - dy); c.fillStyle = '#8c5a34'; c.fillRect(0, dy - 6, w, 14); c.fillStyle = '#b07a48'; c.fillRect(0, dy - 6, w, 4); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, dy + 8, w, 5);
    for (i = 0; i < 9; i++) { c.fillStyle = 'rgba(0,0,0,.13)'; c.fillRect(0, dy + 50 + i * 78, w, 3); }
    // the board: a dark cloth with a lace edge
    var b = 9, bw = p.cell * 6 + b * 2, bh = p.cell * 7 + b * 2, bx = p.bx - b, by = p.by - b;
    c.fillStyle = 'rgba(0,0,0,.35)'; K.box(c, bx + 2, by + 6, bw, bh, 20); c.fill();
    for (x = bx + 10; x < bx + bw - 4; x += 13) { K.disc(c, x, by, 6, '#e9e2ff'); K.disc(c, x, by + bh, 6, '#e9e2ff'); } for (y = by + 10; y < by + bh - 4; y += 13) { K.disc(c, bx, y, 6, '#e9e2ff'); K.disc(c, bx + bw, y, 6, '#e9e2ff'); }
    R(c, bx, by, bw, bh, 16, T.lin(c, by, by + bh, '#8a74c9', '#6a55ad'));
    for (i = 0; i < 42; i++) { x = p.bx + i % 6 * p.cell; y = p.by + Math.floor(i / 6) * p.cell; R(c, x + 2, y + 2, p.cell - 4, p.cell - 4, 11, 'rgba(38,24,84,.42)'); R(c, x + 2, y + 4, p.cell - 4, p.cell - 6, 11, (i % 6 + Math.floor(i / 6)) % 2 ? 'rgba(255,255,255,.12)' : 'rgba(255,255,255,.18)'); }
  }
  root.Draw = { put: put, item: item, box: box, cat: cat, web: web, guest: guest, moon: moon, ghost: ghost, heart: heart, tick: tick, star: star, word: word, title: title, play: play };
})(window);
