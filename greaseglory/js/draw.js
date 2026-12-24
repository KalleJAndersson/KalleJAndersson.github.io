/* Grease & Glory: the garage, the workbench and the ready-made pictures. */
(function (root) {
  'use strict';
  var K = root.PlayKit, A = root.Art, T = root.Things, P = A.P, R = A.R, O = A.O, D = A.D, lin = A.lin;
  function tile(c, t, size, rust) {      // a part on its little coloured tray, with dots for its size
    return A.unit('tile' + c + t + (rust ? 'r' : ''), 104, 104, size, function (q) {
      var a = rust ? ['#b08a6a', '#7a5034'] : T.TINT[c];
      R(q, -48, -44, 96, 94, 20, 'rgba(0,0,0,.35)'); R(q, -48, -48, 96, 94, 20, a[1]); R(q, -48, -48, 96, 88, 20, lin(q, -48, 40, a[0], a[1])); R(q, -41, -41, 82, 74, 15, 'rgba(255,255,255,.2)');
      if (t === 5) { q.save(); K.box(q, -41, -41, 82, 74, 15); q.clip(); for (var i = 0; i < 10; i++) { q.rotate(0.6283); P(q, 'M0 0 L-9 -70 H9Z', 'rgba(255,255,255,.22)'); } q.restore(); }
      A.at(q, 0, -4, 0.78, T.list[c][t - 1]);
      if (rust) A.at(q, 0, -2, 0.98, T.rust);
      for (i = 0; i < t; i++) D(q, (i - (t - 1) / 2) * 11, 40, 3.6, '#fff');
    });
  }
  function part(c, t, size) { return A.unit('part' + c + t, 104, 104, size, function (q) { A.at(q, 0, 0, 0.96, T.list[c][t - 1]); }); }
  function thing(k, size) { return A.unit('th' + k, 112, 112, size, k === 'henup' ? function (q) { T.hen(q, true); } : T[k]); }
  function smoke(size) { return A.glow(size, 'rgba(235,240,248,.7)'); }
  function tag(size, look) {      // a paper tag on a string; look: '' or 'done' or 'near'
    return A.unit('tag' + look, 100, 122, size, function (c) { P(c, 'M0 -44 C-4 -56 6 -58 2 -66', null, '#c9a46a', 3); R(c, -42, -42, 84, 98, 13, 'rgba(0,0,0,.3)'); P(c, 'M-26 -50 H26 L42 -34 V44 Q42 54 32 54 H-32 Q-42 54 -42 44 V-34Z', look === 'near' ? '#d9f7c4' : '#fff4dc'); P(c, 'M-26 -50 H26 L42 -34 V-28 H-42 V-34Z', look === 'near' ? '#6ac45a' : '#ff7a2c'); D(c, 0, -40, 5, '#2b2e37'); });
  }
  function car(i, on, paint, size, extra) {      // size: width; a still picture without wheels, those turn by themselves
    var k = size / 400, key = 'car' + i + on.map(Number).join('') + paint + (extra || '');
    return K.pic(key + '@' + Math.round(size), size * 1.06, size * 0.46, function (c) { c.scale(k, k); c.translate(212, 170); root.Cars.draw(c, i, on, { paint: paint, bare: true, lamp: extra === 'on' || extra === 'dog', dog: extra === 'dog' }); });
  }
  function wheel(r, nice) { return K.pic('wh' + r.toFixed(1) + nice, r * 2 + 2, r * 2 + 2, function (c) { c.translate(r + 1, r * 2 + 1); root.Cars.wheel(c, 0, r, 0, nice); }); }
  function dog(size, happy) { return A.unit('dog' + happy, 90, 80, size, function (c) { c.translate(0, 38); root.Cars.dog(c, happy); }); }
  // The car with turning wheels: x middle, y the ground, w wide.
  function whole(c, i, on, paint, x, y, w, o) {
    o = o || {}; var k = w / 400, pic = car(i, on, paint, w, o.look), up = o.up || 0;
    c.drawImage(pic, x - 212 * k, y - 170 * k + up, w * 1.06, w * 0.46);
    if (on[0]) root.Cars.list[i].wheels.forEach(function (v) { A.put(c, wheel(v[1] * k, on[4]), x + v[0] * k, y - v[1] * k, 1, o.spin || 0); });
  }

  // ---------- the garage ----------
  var WALLS = [['#36506a', '#1f2f42'], ['#3f5a4c', '#22342c'], ['#6a3a34', '#3a201f'], ['#5a4470', '#30243f'], ['#5c5644', '#33302a']];
  function neon(c, text, x, y, size, color) { c.save(); c.font = '900 ' + size + 'px ' + A.FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.shadowColor = color; c.shadowBlur = size * 0.7; c.strokeStyle = color; c.lineWidth = size * 0.09; c.strokeText(text, x, y); c.strokeText(text, x, y); c.shadowBlur = 0; c.strokeStyle = '#fff'; c.lineWidth = size * 0.035; c.strokeText(text, x, y); c.restore(); }
  function stack(c, x, y, n, r) { for (var i = 0; i < n; i++) { var b = y - i * r * 0.62; R(c, x - r, b - r * 0.6, r * 2, r * 0.6, r * 0.24, i % 2 ? '#1c1e25' : '#262932'); for (var k = -4; k < 5; k++) R(c, x + k * r * 0.21 - 1.5, b - r * 0.5, 3, r * 0.4, 1, '#3a3e4a'); } O(c, x, y - n * r * 0.62 + r * 0.02, r * 0.92, r * 0.2, '#33363f'); O(c, x, y - n * r * 0.62 + r * 0.02, r * 0.5, r * 0.1, '#121318'); }
  function shelf(c, x, y, w) { R(c, x, y, w, 7, 2, '#c98a4c'); R(c, x, y + 7, w, 3, 0, 'rgba(0,0,0,.3)'); var list = [[0, 14, 22, '#ff7a2c'], [20, 18, 15, '#5cc4f5'], [44, 13, 26, '#ffd23f'], [62, 20, 18, '#e8362c'], [88, 12, 22, '#7ae0b8'], [106, 17, 14, '#fff4dc']]; list.forEach(function (b) { if (b[0] + b[1] > w - 6) return; R(c, x + 6 + b[0], y - b[2], b[1], b[2], 3, b[3]); R(c, x + 6 + b[0], y - b[2] * 0.66, b[1], b[2] * 0.32, 0, 'rgba(255,255,255,.75)'); R(c, x + 8 + b[0], y - b[2] - 3, b[1] - 4, 4, 1, '#c3ccd8'); }); }
  function pegs(c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); R(c, -78, -46, 156, 96, 8, '#8a5a30'); R(c, -73, -41, 146, 86, 5, '#b8794a'); for (var i = 0; i < 13; i++) for (var j = 0; j < 7; j++) D(c, -66 + i * 11, -34 + j * 12, 1.4, 'rgba(60,30,10,.5)'); A.at(c, -48, 4, 0.72, T.spanner); A.at(c, -14, 8, 0.56, T.spanner); P(c, 'M18 34 V-4', null, '#e8362c', 8); P(c, 'M18 -4 V-30', null, '#dfe6f0', 4); P(c, 'M50 34 V-14', null, '#c98a4c', 6); R(c, 35, -32, 30, 17, 3, '#8e99aa'); c.restore(); }
  // The room between y0 and y0 + h, the floor from `floor`. wide things only where there is room.
  function garage(c, w, y0, h, floor, zone, title) {
    var q = WALLS[zone % 5], x, i, y, mid = w / 2; c.save(); c.beginPath(); c.rect(0, y0, w, h); c.clip();
    c.fillStyle = lin(c, y0, floor, q[1], q[0]); c.fillRect(0, y0, w, h);
    for (y = floor - 14, i = 0; y > y0 - 14; y -= 15, i++) for (x = (mid % 34) - 68 + (i % 2) * 17; x < w; x += 34) { var a = A.rnd(i * 31 + Math.round(x)); c.fillStyle = a > 0.6 ? 'rgba(255,255,255,.055)' : 'rgba(0,0,0,.09)'; c.fillRect(x, y, 32, 13); }
    c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(0, floor - 26, w, 26); c.fillStyle = '#ff7a2c'; c.fillRect(0, floor - 30, w, 4);
    // the floor, checked
    c.fillStyle = '#d9d2c2'; c.fillRect(0, floor, w, h); var rows = 7, fh = y0 + h - floor;
    for (i = 0; i < rows; i++) { var t0 = Math.pow(i / rows, 1.5), t1 = Math.pow((i + 1) / rows, 1.5), s0 = 0.55 + t0 * 1.1, s1 = 0.55 + t1 * 1.1; for (var k = -24; k < 24; k++) if ((k + i) % 2 === 0) P(c, 'M' + (mid + k * 62 * s0) + ' ' + (floor + fh * t0) + ' H' + (mid + (k + 1) * 62 * s0) + ' L' + (mid + (k + 1) * 62 * s1) + ' ' + (floor + fh * t1) + ' H' + (mid + k * 62 * s1) + 'Z', '#3a3f4b'); }
    c.fillStyle = lin(c, floor, floor + Math.min(60, fh), 'rgba(10,12,18,.6)', 'rgba(10,12,18,.12)'); c.fillRect(0, floor, w, fh);
    var big = title ? Math.min(1.25, w / 420) : Math.min(1, (floor - y0) / 190);
    // lamps
    (w > 700 ? [0.18, 0.5, 0.82] : [0.5]).forEach(function (f) {
      x = w * f; var ly = y0 + (title ? (floor - y0) * 0.36 : 16), g = c.createLinearGradient(0, ly, 0, floor + 20); g.addColorStop(0, 'rgba(255,232,170,.42)'); g.addColorStop(1, 'rgba(255,232,170,.04)');
      P(c, 'M' + (x - 26) + ' ' + ly + ' L' + (x - 210 * big) + ' ' + (floor + 40) + ' H' + (x + 210 * big) + ' L' + (x + 26) + ' ' + ly + 'Z', g); P(c, 'M' + x + ' ' + y0 + ' V' + (ly - 14), null, '#14161c', 4); P(c, 'M' + (x - 34) + ' ' + ly + ' Q' + (x - 28) + ' ' + (ly - 20) + ' ' + x + ' ' + (ly - 22) + ' Q' + (x + 28) + ' ' + (ly - 20) + ' ' + (x + 34) + ' ' + ly + 'Z', '#ff7a2c'); O(c, x, ly, 32, 6, '#fff3c4');
    });
    if (title) {
      var top = floor - 250 * big; pegs(c, mid - Math.min(w * 0.31, 330), top + 74 * big, big * 0.8); shelf(c, mid + Math.min(w * 0.12, 210), top + 62 * big, 128); shelf(c, mid + Math.min(w * 0.12, 210), top + 104 * big, 128);
      stack(c, mid - Math.min(w * 0.42, 400), floor + 6, 4, 26 * big); stack(c, mid + Math.min(w * 0.43, 420), floor + 4, 3, 24 * big);
      if (w > 900) { neon(c, 'OPEN', w * 0.12, floor - 330, 44, '#38e0ff'); neon(c, 'V8', w * 0.88, floor - 330, 54, '#ff4a8a'); stack(c, w * 0.06, floor + 10, 5, 34); stack(c, w * 0.94, floor + 10, 4, 34); }
    } else {
      if (h > 110) { pegs(c, mid - Math.min(w * 0.36, 250), floor - 92 * big - 6, big * 0.62); shelf(c, mid + Math.min(w * 0.2, 150), floor - 96 * big, 112); neon(c, 'G&G', mid + Math.min(w * 0.36, 250), floor - 66 * big, 20 * big, '#38e0ff'); }
      stack(c, mid - Math.min(w * 0.45, 330), floor + 4, 3, 17 * big); stack(c, mid + Math.min(w * 0.46, 330), floor + 4, 4, 16 * big);
      if (w > 900) { neon(c, 'OPEN', w * 0.12, y0 + (floor - y0) * 0.4, 34, '#38e0ff'); neon(c, 'V8', w * 0.88, y0 + (floor - y0) * 0.4, 40, '#ff4a8a'); stack(c, w * 0.05, floor + 6, 4, 26); stack(c, w * 0.95, floor + 6, 3, 26); }
    }
    c.restore();
  }
  function bench(c, p) {      // the workbench and the steel tray the parts slide on
    var w = p.bw, h = p.h, i, y = p.top, b = p.cell * 5, m = 9; c.save(); c.beginPath(); c.rect(p.left, 0, w, h); c.clip(); c.translate(p.left, 0);
    c.fillStyle = lin(c, y, h, '#a8683a', '#6b3d20'); c.fillRect(0, y, w, h - y); for (i = 0; i < 9; i++) { c.fillStyle = 'rgba(50,22,8,.28)'; c.fillRect(0, y + 14 + i * (h - y) / 9, w, 2); }
    for (i = 0; i < 26; i++) O(c, A.rnd(i) * w, y + 14 + A.rnd(i + 30) * (h - y - 14), 20 + A.rnd(i + 60) * 40, 1.4, 'rgba(50,22,8,.25)');
    c.fillStyle = '#c98a4c'; c.fillRect(0, y, w, 9); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, y + 9, w, 4); if (p.left) { c.fillStyle = '#c98a4c'; c.fillRect(0, 0, 9, h); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(9, 0, 4, h); }
    [[w * 0.03, h - 30, 26], [w * 0.95, p.by + 40, 20], [w * 0.98, h - 60, 30]].forEach(function (s) { D(c, s[0], s[1], s[2], 'rgba(20,12,10,.28)'); }); c.restore();
    R(c, p.bx - m, p.by - m + 5, b + m * 2, b + m * 2, 24, 'rgba(0,0,0,.4)'); R(c, p.bx - m, p.by - m, b + m * 2, b + m * 2, 24, lin(c, p.by - m, p.by + b + m, '#eef3f8', '#8e99aa', '#dfe6f0', '#7d8798')); R(c, p.bx - 3, p.by - 3, b + 6, b + 6, 19, '#262b36');
    for (i = 0; i < 25; i++) { var x = p.bx + (i % 5) * p.cell, z = p.by + Math.floor(i / 5) * p.cell; R(c, x + 3, z + 3, p.cell - 6, p.cell - 6, 13, '#1b1f28'); R(c, x + 3, z + 5, p.cell - 6, p.cell - 8, 13, '#343b49'); }
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { D(c, p.bx + b / 2 + s[0] * (b / 2 + 3), p.by + b / 2 + s[1] * (b / 2 + 3), 3.6, '#5b6474'); });
  }
  function dial(size) {      // the fuel gauge without its needle
    return A.unit('dial', 120, 84, size, function (c) {
      c.translate(0, 30); P(c, 'M-56 6 A56 56 0 0 1 56 6 Q56 12 50 12 H-50 Q-56 12 -56 6Z', '#14161c'); P(c, 'M-51 4 A51 51 0 0 1 51 4 Q51 8 47 8 H-47 Q-51 8 -51 4Z', '#fff4dc');
      [['#e8362c', 0, 0.2], ['#ffb52e', 0.2, 0.5], ['#5cc45a', 0.5, 1]].forEach(function (s) { c.strokeStyle = s[0]; c.lineWidth = 8; c.beginPath(); c.arc(0, 4, 44, Math.PI * (1 + s[1]), Math.PI * (1 + s[2])); c.stroke(); });
      for (var i = 0; i <= 8; i++) { var a = Math.PI * (1 + i / 8); P(c, 'M' + Math.cos(a) * 39 + ' ' + (4 + Math.sin(a) * 39) + ' L' + Math.cos(a) * 33 + ' ' + (4 + Math.sin(a) * 33), null, T.INK, i % 4 ? 1.6 : 3); }
    });
  }
  function star(size, on) { return A.unit('st' + on, 100, 100, size, function (c) { var p = '', i; for (i = 0; i < 10; i++) { var a = i * 0.6283 - 1.571, r = i % 2 ? 20 : 44; p += (i ? 'L' : 'M') + Math.cos(a) * r + ' ' + (Math.sin(a) * r + 3); } P(c, p + 'Z', on ? '#ffcf4a' : '#8e99aa', on ? '#8a5608' : '#3a3f4b', 9); P(c, p + 'Z', on ? '#ffcf4a' : '#8e99aa'); }); }
  function pump(size) { return A.unit('pump', 100, 100, size, function (c) { R(c, -26, -40, 44, 80, 6, '#e8362c'); R(c, -19, -32, 30, 22, 3, '#fff4dc'); P(c, 'M18 -14 H28 V20 Q28 28 34 28 Q40 28 40 20 V-14 L30 -28', null, '#23252e', 6); R(c, -32, 36, 56, 8, 2, '#23252e'); }); }
  function shut(c, w, h) { c.fillStyle = 'rgba(10,8,14,.35)'; c.fillRect(0, 0, w, h); }
  root.Draw = { tile: tile, part: part, thing: thing, smoke: smoke, tag: tag, car: car, wheel: wheel, dog: dog, whole: whole, garage: garage, bench: bench, dial: dial, star: star, pump: pump, shut: shut };
})(window);
