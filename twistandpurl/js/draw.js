/* Twist & Purl: every picture. Uses shared/playkit.js and shared/artkit.js.
 *   Draw.room(c, w, h, zone)              the wall behind it all
 *   Draw.panel(c, m, zone)                the knitted panel, m = where things are (Draw.measure)
 *   Draw.wool(c, b, x, run, m, turn)      strands, buttons, dye, holes and pins; turn: { r, g, t } a crossing on its way
 *   Draw.pom(c, x, y, r, color, happy, t) a pompom with a face
 *   Draw.garment(b, x, run, zone)         what it became, a canvas for the result card */
(function (root) {
  'use strict';
  var K = root.PlayKit, A = root.Art, P = A.P;
  // [wool, dark, light]: red, blue, yellow, green, white, purple, black. Every colour also has a sign, for those who mix colours up.
  var C = [['#e2434b', '#8f1d2b', '#ff8a85'], ['#2f86dd', '#12477f', '#83c2ff'], ['#f8c02c', '#a06d00', '#ffe68a'], ['#3fae5a', '#1a642f', '#93e09f'], ['#fdf6ea', '#a8917a', '#ffffff'], ['#9a5bd0', '#532682', '#d0a2f5'], ['#454358', '#1c1a29', '#7f7c98']];
  var SIGN = ['M0 8C-14-2-7-10 0-4 7-10 14-2 0 8z', 'M0-9Q8 1 6 5A6.500 6.500 0 0 1-6 5Q-8 1 0-9z', 'M0-10 2.900-3.500 10-2.800 4.700 1.800 6.200 8.800 0 5-6.200 8.800-4.700 1.800-10-2.800-2.900-3.500z', 'M-7 8Q-10-8 8-8 9 9-5 6zM-8 9 3-3', 'M0-9V9M-8-4.500 8 4.500M8-4.500-8 4.500', 'M3-9A9 9 0 1 0 8 5 8 8 0 0 1 3-9z', 'M-7-7H7V7H-7z'];
  var WALL = [['#8c3b4a', '#6d2838'], ['#3d6a8a', '#28506c'], ['#4b7a63', '#335a47'], ['#a0567a', '#7d3c5c'], ['#a8683a', '#824b25'], ['#5b4a8c', '#41336b']];
  var CLOTH = [['#f4e6cc', '#dcc7a0'], ['#dcebf3', '#b4cedb'], ['#e3efd9', '#bdd2ae'], ['#fbe1e2', '#e3bcc0'], ['#ece4da', '#cdc0b1'], ['#f7e3b0', '#dcbf78']];

  function sign(c, i, x, y, r, color) { c.save(); c.translate(x, y); c.scale(r / 10, r / 10); P(c, SIGN[i], i === 4 ? null : color, color, i === 4 ? 3.6 : i === 3 ? 1.6 : 0.8); c.restore(); }
  function ink(i) { return i === 4 || i === 2 ? '#5a4632' : '#fff'; }

  function room(c, w, h, zone) {
    var a = WALL[zone], i, s = 46;
    c.fillStyle = A.lin(c, 0, h, a[0], a[1]); c.fillRect(0, 0, w, h);
    // knitted wallpaper: rows of soft Vs
    c.strokeStyle = 'rgba(255,255,255,.06)'; c.lineWidth = 9; c.lineCap = 'round'; c.beginPath();
    for (var y = 0; y < h + s; y += 26) for (i = -1; i < w / s + 1; i++) { var x = i * s + (Math.round(y / 26) % 2 ? s / 2 : 0); c.moveTo(x + 6, y); c.lineTo(x + s / 2, y + 13); c.lineTo(x + s - 6, y); }
    c.stroke();
    var g = c.createRadialGradient(w / 2, h * 0.42, 40, w / 2, h * 0.42, Math.max(w, h) * 0.75); g.addColorStop(0, 'rgba(255,214,150,.30)'); g.addColorStop(1, 'rgba(30,8,20,.38)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  }

  // Where things are. top..low: the height there is for the board, w: the width of the window.
  function measure(b, w, top, low) {
    var h = low - top, m = {}, head = Math.min(48, h * 0.11), foot = Math.min(66, h * 0.15), big = Math.max(1, Math.min(1.5, h / 560, w / 480));   // more room, bigger wool
    m.gy = Math.min(78 * big, (h - head - foot) / b.rows); m.gx = Math.min(84 * big, (Math.min(w, 620 * big) - 64) / (b.n - 1 + 0.5), m.gy * 1.55);
    m.x = w / 2 - m.gx * (b.n - 1) / 2; m.y = top + head + (h - head - foot - m.gy * b.rows) * 0.4;
    m.end = m.y + m.gy * b.rows; m.w = Math.min(26 * big, m.gx * 0.42, m.gy * 0.52); m.pom = Math.min(27 * big, m.gx * 0.46, foot * 0.42); m.n = b.n; m.rows = b.rows;
    m.side = Math.min(m.gx * 0.62, 40);
    return m;
  }

  function panel(c, m, zone) {
    var a = CLOTH[zone], x = m.x - m.side, w = m.gx * (m.n - 1) + m.side * 2, y = m.y - 6, h = m.end - m.y + 12, i, j;
    K.box(c, x + 3, y + 7, w, h, 14); c.fillStyle = 'rgba(30,8,20,.3)'; c.fill();
    c.save(); K.box(c, x, y, w, h, 14); c.fillStyle = a[0]; c.fill(); c.clip();
    c.strokeStyle = a[1]; c.lineWidth = 2; c.lineCap = 'round'; c.globalAlpha = 0.75; c.beginPath();
    var s = 13, off = (w % s) / 2;
    for (i = -1; i < w / s + 1; i++) for (j = -1; j < h / 9 + 1; j++) { var u = x + off + i * s, v = y + j * 9; c.moveTo(u + 1.5, v); c.lineTo(u + s / 2, v + 7); c.lineTo(u + s - 1.5, v); }
    c.stroke(); c.globalAlpha = 1; c.restore();
    // the needle
    var ny = m.y - 14, r = Math.min(9, m.w * 0.42);
    K.box(c, x - 16, ny - r + 3, w + 32, r * 2, r); c.fillStyle = 'rgba(30,8,20,.3)'; c.fill();
    K.box(c, x - 16, ny - r, w + 32, r * 2, r); c.fillStyle = A.lin(c, ny - r, ny + r, '#f3c98a', '#d59a50', '#a56a2a'); c.fill();
    K.disc(c, x - 16, ny, r * 1.7, '#8f1d2b'); K.disc(c, x - 17, ny - 1, r * 1.35, '#e2434b'); K.disc(c, x - 20, ny - 5, r * 0.45, '#ffb0ab');
  }

  // One knitted stitch, a V, pointing down.
  function stitch(i, w) {
    return K.pic('st' + i + '@' + Math.round(w * 4), w * 1.1, w * 0.95, function (c) {
      c.translate(w * 0.55, w * 0.47); c.lineCap = 'round';
      A.both(function (s) {
        c.strokeStyle = C[i][1]; c.lineWidth = w * 0.41; c.beginPath(); c.moveTo(s * w * 0.29, -w * 0.21); c.lineTo(s * w * 0.13, w * 0.19); c.stroke();
        c.strokeStyle = C[i][0]; c.lineWidth = w * 0.33; c.stroke();
        c.strokeStyle = C[i][2]; c.lineWidth = w * 0.09; c.globalAlpha = 0.8; c.beginPath(); c.moveTo(s * w * 0.33, -w * 0.2); c.lineTo(s * w * 0.2, w * 0.1); c.stroke(); c.globalAlpha = 1;
      });
    });
  }
  // A strand through one row, from x0 down to x1.
  function cord(c, i, x0, x1, y, h, w, over) {
    var n = Math.max(2, Math.round(h * (x0 === x1 ? 1 : 1.12) / (w * 0.6))), k, bend = h * 0.5, pic = stitch(i, w);
    function path() { c.beginPath(); c.moveTo(x0, y - 0.5); if (x0 === x1) c.lineTo(x1, y + h + 0.5); else c.bezierCurveTo(x0, y + bend, x1, y + h - bend, x1, y + h + 0.5); }
    c.lineCap = 'butt';
    if (over) { path(); c.strokeStyle = 'rgba(40,14,26,.33)'; c.lineWidth = w + 8; c.stroke(); }
    path(); c.strokeStyle = C[i][1]; c.lineWidth = w + 1.5; c.stroke();
    for (k = 0; k < n; k++) {
      var t = (k + 0.5) / n, u = 1 - t, px = x0 * (u * u * u + 3 * u * u * t) + x1 * (3 * u * t * t + t * t * t), py = y + 3 * u * u * t * bend + 3 * u * t * t * (h - bend) + t * t * t * h;
      var dx = 6 * u * t * (x1 - x0), dy = 3 * u * u * bend + 6 * u * t * (h - 2 * bend) + 3 * t * t * bend;
      A.put(c, pic, px, py, 1, Math.atan2(-dx, dy));
    }
  }

  function wool(c, b, x, run, m, turn) {
    var r, i, y, at = function (i) { return m.x + i * m.gx; };
    // the loops on the needle, with their sign
    for (i = 0; i < b.n; i++) cord(c, b.top[i], at(i), at(i), m.y - 14, 15, m.w);
    for (r = 0; r < b.rows; r++) {
      y = m.y + r * m.gy; var low = [], high = [], col = run.color[r];
      for (i = 0; i < b.n; i++) {
        var right = i < b.n - 1 && root.Rules.crossed(b, x, r, i), left = i > 0 && root.Rules.crossed(b, x, r, i - 1), to = right ? i + 1 : left ? i - 1 : i, end = at(to);
        if (turn && turn.r === r && (turn.g === i || turn.g === i - 1)) { var o = turn.g === i ? i + 1 : i - 1; end = at(i) + (at(o) - at(i)) * (turn.on ? turn.t : 1 - turn.t); if (turn.on ? turn.t < 0.5 : turn.t > 0.5) { if (Math.abs(end - at(i)) < 1) end = at(i); } }
        (right || (turn && turn.r === r && turn.g === i) ? high : low).push([col[i], at(i), end]);
      }
      low.forEach(function (s) { cord(c, s[0], s[1], s[2], y, m.gy, m.w); });
      high.forEach(function (s) { cord(c, s[0], s[1], s[2], y, m.gy, m.w, true); });
    }
    for (i = 0; i < b.n; i++) cord(c, run.color[b.rows][i], at(i), at(i), m.end, m.pom * 0.8, m.w);
    for (i = 0; i < b.n; i++) { K.disc(c, at(i), m.y - 14, Math.min(15, m.w * 0.72) + 2, C[b.top[i]][1]); K.disc(c, at(i), m.y - 14, Math.min(15, m.w * 0.72), C[b.top[i]][0]); sign(c, b.top[i], at(i), m.y - 14, Math.min(15, m.w * 0.72) * 0.6, ink(b.top[i])); }
    b.holes.forEach(function (h) { hole(c, at(h[1]) + m.gx / 2, m.y + (h[0] + 0.5) * m.gy, Math.min(m.gx - m.w, m.gy) * 0.46); });
    b.pins.forEach(function (p) { pin(c, at(p[1]) + m.gx / 2, m.y + (p[0] + 0.5) * m.gy, m.gx * 0.62); });
    b.dyes.forEach(function (d) { drop(c, at(d[1]), m.y + (d[0] + 1) * m.gy, m.w * 0.88, d[2]); });
    b.buttons.forEach(function (q, k) { button(c, at(q[1]), m.y + (q[0] + 1) * m.gy, m.w * 0.86, q[2], run.buttons[k]); });
  }
  function button(c, x, y, r, i, ok) {
    K.disc(c, x + 1, y + 3, r + 3, 'rgba(30,8,20,.4)'); K.disc(c, x, y, r + 3, ok ? '#ffd23f' : '#fff'); K.disc(c, x, y, r + 0.5, C[i][1]); K.disc(c, x, y, r - 1, C[i][0]);
    A.ring(c, x, y, r * 0.78, C[i][1], 1.3); sign(c, i, x, y, r * 0.52, ink(i));
    if (ok) { K.disc(c, x + r * 0.85, y - r * 0.85, r * 0.48, '#2f9e4e'); c.save(); c.translate(x + r * 0.85, y - r * 0.85); c.scale(r / 14, r / 14); P(c, 'M-3.500 0-1 3 4-3', null, '#fff', 2.4); c.restore(); }
  }
  function drop(c, x, y, r, i) {
    c.save(); c.translate(x, y); c.scale(r / 14, r / 14);
    P(c, 'M-20 6Q-24-3-14-4-15-13-5-10 0-18 6-10 16-13 14-4 24-2 19 6 20 14 11 12 6 20 0 14-8 20-11 12-20 14-20 6z', C[i][0], C[i][1], 2);
    P(c, 'M0-15Q11-1 9 5A9.500 9.500 0 0 1-9 5Q-11-1 0-15z', C[i][2], '#fff', 2.5); c.restore();
    sign(c, i, x, y + r * 0.22, r * 0.42, i === 4 ? '#5a4632' : C[i][1]);
  }
  function hole(c, x, y, r) {
    c.save(); c.translate(x, y); c.scale(r / 20, r / 20);
    P(c, 'M-19-3Q-17-15-6-15 2-21 10-15 21-12 18-1 22 9 12 13 5 21-4 16-17 17-17 7-22 3-19-3z', '#4a2338', '#fff8ea', 2.5);
    // the moth, full and happy
    P(c, 'M0-2Q-16-14-14 2-12 10-1 5zM0-2Q16-14 14 2 12 10 1 5z', '#d9c3a0', '#8a6c48', 1.6); A.O(c, 0, 2, 3.8, 7.5, '#a58660'); K.disc(c, 0, -6, 4.6, '#c7a97f'); K.disc(c, -1.8, -6.6, 1.1, '#2b1a20'); K.disc(c, 1.8, -6.6, 1.1, '#2b1a20'); P(c, 'M-2-10Q-5-14-8-13M2-10Q5-14 8-13M-1.500-4.300Q0-3 1.500-4.300', null, '#6b4c33', 1.2); c.restore();
  }
  function pin(c, x, y, w) {
    c.save(); c.translate(x, y); c.scale(w / 60, w / 60);
    ['rgba(40,14,26,.4)', '#8a6a1c', '#ffe08a'].forEach(function (s, i) { c.save(); if (!i) c.translate(1.5, 4); P(c, 'M26-6H-22A6 6 0 1 0-22 6L26 1', null, s, i === 2 ? 3 : 6); P(c, 'M24-9Q36-9 36-2T24 6z', s, i === 1 ? s : null, 3); c.restore(); });
    c.restore();
  }
  function spot(c, x, y, r, hot) { K.disc(c, x, y, r, hot ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.72)'); A.ring(c, x, y, r, hot ? '#e2434b' : 'rgba(110,60,70,.55)', hot ? 2.5 : 1.6); P(c, 'M' + (x - r * 0.42) + ' ' + (y - r * 0.42) + 'l' + r * 0.84 + ' ' + r * 0.84 + 'M' + (x + r * 0.42) + ' ' + (y - r * 0.42) + 'l' + -r * 0.84 + ' ' + r * 0.84, null, hot ? '#e2434b' : 'rgba(110,60,70,.7)', 1.8); }

  function ball(i, r) {
    return K.pic('pom' + i + '@' + Math.round(r * 2), r * 2.7, r * 2.7, function (c) {
      c.translate(r * 1.35, r * 1.35); c.lineCap = 'round';
      for (var ring = 0; ring < 3; ring++) for (var k = 0; k < 34; k++) {
        var a = k / 34 * 6.283 + ring * 0.09, q = r * [1.2, 1.02, 0.74][ring] * (0.93 + A.rnd(k + ring * 40) * 0.12);
        c.strokeStyle = C[i][[1, 0, 0][ring]]; if (ring === 2 && k % 3 === 0) c.strokeStyle = C[i][2]; c.lineWidth = r * 0.17; c.beginPath(); c.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2); c.lineTo(Math.cos(a) * q, Math.sin(a) * q); c.stroke();
      }
      K.disc(c, 0, 0, r * 0.72, C[i][0]);
    });
  }
  function pom(c, x, y, r, i, happy, time) {
    var hop = happy ? Math.abs(Math.sin(time * 4 + x)) * r * 0.16 : 0, eye = i === 4 || i === 2 ? '#3a2430' : '#fff';
    c.save(); c.translate(x, y - hop); A.put(c, ball(i, r), 0, 0);
    sign(c, i, 0, -r * 0.5, r * 0.27, ink(i));
    c.scale(r / 20, r / 20);
    if (happy) P(c, 'M-10 3q3.500-5 7 0M3 3q3.500-5 7 0', null, eye, 2.4); else { var shut = (time + x * 0.07) % 4 > 3.85; [-6, 6].forEach(function (q) { if (shut) P(c, 'M' + (q - 3) + ' 2h6', null, eye, 2); else { K.disc(c, q, 2, 3.6, '#fff'); K.disc(c, q, 1, 2, '#2b1a20'); } }); }
    P(c, happy ? 'M-5 8Q0 15 5 8z' : 'M-4 12Q0 8 4 12', happy ? eye : null, eye, 2); c.restore();
  }

  // What the piece became, one kind for every six patterns.
  var SHAPE = ['M52 4H188V146H52z', 'M70 150V62Q70 8 112 8T154 58Q160 44 178 50 194 60 180 84L152 118V150z', 'M42 146Q40 26 120 24T198 146z', 'M78 4H150V84L196 112Q212 132 190 146H120Q78 146 78 104z', 'M82 10Q120 26 158 10L208 38 224 112 194 120 182 74V148H58V74L46 120 16 112 32 38z', 'M22 12H218V140H22z'];
  function garment(b, x, run, zone) {
    var cv = document.createElement('canvas'), c = cv.getContext('2d'), a = CLOTH[zone], p = new Path2D(SHAPE[zone]); cv.width = 480; cv.height = 316; cv.style.width = '240px'; c.scale(2, 2);
    c.fillStyle = A.lin(c, 0, 158, WALL[zone][0], WALL[zone][1]); c.fillRect(0, 0, 240, 158);
    if (zone === 0 || zone === 5) for (var i = 0; i < 15; i++) { var fx = zone ? 26 + i * 13.4 : 56 + i * 9.1; P(c, 'M' + fx + ' 138v17', null, C[b.goal[i % b.n]][0], 5); }
    c.save(); c.clip(p); c.fillStyle = a[0]; c.fillRect(0, 0, 240, 160);
    var wide = [128, 84, 150, 76, 118, 196][zone], mid = [120, 112, 120, 114, 120, 120][zone], gx = wide / b.n, gy = 158 / b.rows, m = { x: mid - gx * (b.n - 1) / 2, y: 0, gx: gx, gy: gy, w: Math.min(gx * 0.62, gy * 0.8), pom: 10, end: 158 };
    var bare = { n: b.n, rows: b.rows, top: b.top, pins: b.pins, holes: [], buttons: [], dyes: [] }; wool(c, bare, x, run, m); c.restore();
    c.strokeStyle = '#fff8ea'; c.lineWidth = 4; c.lineJoin = 'round'; c.stroke(p);
    if (zone === 2) { c.fillStyle = a[1]; K.box(c, 34, 124, 172, 26, 12); c.fill(); c.strokeStyle = '#fff8ea'; c.lineWidth = 3; for (i = 0; i < 14; i++) { c.beginPath(); c.moveTo(45 + i * 11.6, 129); c.lineTo(45 + i * 11.6, 145); c.stroke(); } A.put(c, ball(b.goal[0], 15), 120, 20); }
    return cv;
  }

  // The orange cat, asleep in the wool basket.
  function basket(c, x, y, k) {
    c.save(); c.translate(x, y); c.scale(k, k);
    [[-34, -46, 0], [32, -48, 1], [2, -40, 3], [-12, -58, 5]].forEach(function (q) { K.disc(c, q[0], q[1], 19, C[q[2]][1]); K.disc(c, q[0], q[1], 17, C[q[2]][0]); P(c, 'M' + (q[0] - 14) + ' ' + (q[1] - 4) + 'q14-12 28 0M' + (q[0] - 15) + ' ' + (q[1] + 5) + 'q15-12 30 0', null, C[q[2]][2], 2.5); });
    P(c, 'M8-46Q6-76 14-78L22-69H32L41-78Q48-74 45-46z', '#f09a45', '#a85a1c', 2.5); P(c, 'M17-56q4 4 8 0M30-56q4 4 8 0M25.500-50l2 2 2-2', null, '#6b3410', 2.2); P(c, 'M24-69v7M28-69v7', null, '#c9702a', 2.5);
    P(c, 'M-56-44H56L46 0Q0 8-46 0z', '#c98345', '#6e3c1c', 3); for (var i = 0; i < 3; i++) P(c, 'M' + (-52 + i * 3) + ' ' + (-32 + i * 13) + 'Q0 ' + (-24 + i * 13) + ' ' + (52 - i * 3) + ' ' + (-32 + i * 13), null, '#9a5a2e', 3); P(c, 'M-58-44H58', null, '#e3a566', 8); c.restore();
  }

  root.Draw = { COLORS: C, room: room, measure: measure, panel: panel, wool: wool, spot: spot, pom: pom, garment: garment, basket: basket };
})(window);
