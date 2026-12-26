/* Putt It There: how a hole looks. The course itself is drawn once per size; only the ball and
 * the moving things are drawn every frame. */
(function (root) {
  'use strict';
  var R = root.Rules, K = root.PlayKit;
  var LOOKS = [
    { out: ['#6fbf5b', '#5fae50'], floor: ['#a9e07c', '#9bd670'], top: '#3f9a4c', topSpot: ['#4fae58', '#368b45', '#58b95f'], side: '#256b39', edge: '#7fd07a', bits: ['#fff', '#ffd94f', '#ff9ac2'], tree: 'round', mover: '#e8673c' },
    { out: ['#f3d796', '#ebca82'], floor: ['#8fdcb0', '#80d2a4'], top: '#e6b872', topSpot: ['#edc583', '#dbaa62', '#f2d097'], side: '#a9743c', edge: '#fbe3b4', bits: ['#fff', '#ff8f7a', '#fff2cf'], tree: 'palm', mover: '#e2543f' },
    { out: ['#dcebf7', '#cfe2f2'], floor: ['#a6dcc6', '#97d1ba'], top: '#f4faff', topSpot: ['#fff', '#e3effa', '#fff'], side: '#8db4d6', edge: '#fff', bits: ['#cfe4f6', '#fff', '#b9d5ee'], tree: 'pine', mover: '#5a7fd0' },
    { out: ['#dfa95c', '#d39a4c'], floor: ['#c9d877', '#bccc68'], top: '#b5522f', topSpot: ['#cc6a35', '#9c4229', '#e08a3c'], side: '#6e2c22', edge: '#f0a355', bits: ['#ffd25e', '#e8623a', '#fff0c4'], tree: 'autumn', mover: '#7a4fb0' },
    { out: ['#2a2558', '#352e6b'], floor: ['#b9b4dc', '#aca6d3'], top: '#5a4c9c', topSpot: ['#6b5cb0', '#4c3f88', '#7d6fc2'], side: '#1f1a48', edge: '#a99bea', bits: ['#fff', '#ffe58a', '#8fe3ff'], tree: 'crater', mover: '#ff7d4d' }
  ];
  function look(n) { return LOOKS[n] || LOOKS[0]; }
  function rnd(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }

  // One outline for all tiles of a kind; corners are rounded where nothing is next to them.
  function shape(h, s, kinds, r, corners) {
    var p = new Path2D(), x, y;
    function is(a, b) { var c = h.at(a, b); return kinds.indexOf(c) >= 0 || (corners && !!R.CORNER[c]); }
    for (y = 0; y < R.H; y++) for (x = 0; x < R.W; x++) {
      var c = h.at(x, y);
      if (kinds.indexOf(c) >= 0) {
        var u = is(x, y - 1), d = is(x, y + 1), l = is(x - 1, y), g = is(x + 1, y), e = 0.6;
        var x0 = x * s - (l ? e : 0), y0 = y * s - (u ? e : 0), x1 = (x + 1) * s + (g ? e : 0), y1 = (y + 1) * s + (d ? e : 0);
        var a = u || l ? 0 : r, b = u || g ? 0 : r, m = d || g ? 0 : r, n = d || l ? 0 : r;
        p.moveTo(x0 + a, y0); p.arcTo(x1, y0, x1, y1, b); p.arcTo(x1, y1, x0, y1, m); p.arcTo(x0, y1, x0, y0, n); p.arcTo(x0, y0, x1, y0, a); p.closePath();
      } else if (corners && R.CORNER[c]) {
        R.CORNER[c].forEach(function (q, i) { p[i ? 'lineTo' : 'moveTo']((x + q[0]) * s, (y + q[1]) * s); }); p.closePath();
      }
    }
    return p;
  }

  function course(c, h, s, L) {
    var x, y, i, W = R.W * s, H = R.H * s;
    c.fillStyle = 'rgba(0,0,0,.18)'; K.box(c, s * 0.12, s * 0.22, W, H, s * 0.45); c.fill();
    c.save(); K.box(c, 0, 0, W, H, s * 0.4); c.clip();
    for (y = 0; y < R.H; y++) for (x = 0; x < R.W; x++) { c.fillStyle = L.floor[(x + y) % 2]; c.fillRect(x * s, y * s, s + 1, s + 1); }
    for (i = 0; i < 260; i++) {        // blades of grass
      c.fillStyle = i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(20,90,50,.12)';
      c.fillRect(rnd(i) * W, rnd(i + 500) * H, s * 0.035, s * 0.1);
    }
    // sand
    var p = shape(h, s, ':', s * 0.42);
    c.fillStyle = '#d9b36a'; c.fill(p); c.save(); c.clip(p); c.translate(0, s * 0.09); c.fillStyle = '#f6dd9c'; c.fill(p); c.restore();
    c.save(); c.clip(p); for (i = 0; i < 700; i++) { c.fillStyle = i % 2 ? 'rgba(170,120,50,.35)' : 'rgba(255,255,255,.5)'; c.fillRect(rnd(i + 40) * W, rnd(i + 900) * H, s * 0.045, s * 0.045); } c.restore();
    // water
    p = shape(h, s, '~', s * 0.42);
    c.fillStyle = '#2b83b8'; c.fill(p); c.save(); c.clip(p); c.translate(0, s * 0.13); c.fillStyle = '#49bdea'; c.fill(p); c.translate(0, s * 0.1); c.fillStyle = '#5fcdf3'; c.fill(p); c.restore();
    // ice
    p = shape(h, s, '*', s * 0.35);
    c.fillStyle = '#c3ecfb'; c.fill(p); c.save(); c.clip(p); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineCap = 'round';
    for (i = 0; i < 90; i++) { c.lineWidth = s * (0.03 + rnd(i) * 0.05); var ix = rnd(i + 70) * W, iy = rnd(i + 170) * H, il = s * (0.2 + rnd(i + 270) * 0.5); c.beginPath(); c.moveTo(ix, iy); c.lineTo(ix + il, iy - il); c.stroke(); }
    c.restore();
    // slopes
    for (y = 0; y < R.H; y++) for (x = 0; x < R.W; x++) {
      var v = R.SLOPE[h.at(x, y)];
      if (!v) continue;
      c.save(); c.translate((x + 0.5) * s, (y + 0.5) * s); c.rotate(Math.atan2(v[1], v[0]));
      var g = c.createLinearGradient(-s / 2, 0, s / 2, 0); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(10,70,60,.3)');
      c.fillStyle = g; c.fillRect(-s / 2 - 0.5, -s / 2 - 0.5, s + 1, s + 1);
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = s * 0.09; c.lineCap = c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-s * 0.1, -s * 0.2); c.lineTo(s * 0.12, 0); c.lineTo(-s * 0.1, s * 0.2); c.stroke(); c.restore();
    }
    // tee mat
    var tx = h.tee ? h.tee.x * s : 0, ty = h.tee ? h.tee.y * s : 0;
    if (h.tee) { c.fillStyle = 'rgba(0,60,40,.2)'; K.box(c, tx - s * 0.4, ty - s * 0.4, s * 0.8, s * 0.8, s * 0.16); c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = s * 0.05; c.stroke(); }
    if (h.cup) { K.disc(c, h.cup.x * s, h.cup.y * s, s * 0.36, 'rgba(255,255,255,.65)'); K.disc(c, h.cup.x * s, h.cup.y * s, s * 0.3, '#17392b'); c.save(); c.beginPath(); c.arc(h.cup.x * s, h.cup.y * s, s * 0.3, 0, 7); c.clip(); K.disc(c, h.cup.x * s, h.cup.y * s + s * 0.13, s * 0.3, '#2d5b46'); c.restore(); }
    h.tunnels.forEach(function (t) { K.disc(c, t.x * s, t.y * s, s * 0.44, '#a98be8'); K.disc(c, t.x * s, t.y * s, s * 0.35, '#5b3fa3'); K.disc(c, t.x * s, t.y * s + s * 0.05, s * 0.27, '#2a1a5c'); });
    // walls: shadow, side, top
    p = shape(h, s, '#', s * 0.3, true);
    c.save(); c.translate(s * 0.1, s * 0.17); c.fillStyle = 'rgba(10,50,40,.22)'; c.fill(p); c.restore();
    c.fillStyle = L.side; c.fill(p);
    c.save(); c.clip(p); c.translate(0, -s * 0.17); c.fillStyle = L.edge; c.fill(p); c.clip(p); c.save(); c.translate(s * 0.05, s * 0.06); c.fillStyle = L.top; c.fill(p); c.clip(p);
    for (i = 0; i < 900; i++) K.disc(c, rnd(i + 3) * W, rnd(i + 1300) * (H + s * 0.3), s * (0.05 + rnd(i + 77) * 0.1), L.topSpot[i % 3]);
    for (i = 0; i < 46; i++) {
      var fx = rnd(i + 210) * W, fy = rnd(i + 640) * H, col = L.bits[i % 3];
      for (var k = 0; k < 5; k++) K.disc(c, fx + Math.cos(k * 1.257) * s * 0.055, fy + Math.sin(k * 1.257) * s * 0.055, s * 0.045, col);
      K.disc(c, fx, fy, s * 0.035, i % 3 ? '#fff6c8' : '#ffc53d');
    }
    c.restore(); c.restore(); c.restore();
  }

  function tree(c, x, y, r, kind, i) {
    K.oval(c, x + r * 0.25, y + r * 0.35, r * 1.02, r * 0.95, 'rgba(0,40,20,.16)');
    var k, a;
    if (kind === 'crater') {
      if (i % 5 === 2) {       // a small planet with a ring
        K.disc(c, x, y, r * 0.62, '#e8804f'); K.disc(c, x - r * 0.14, y - r * 0.16, r * 0.42, '#ffa66b');
        c.strokeStyle = '#ffe0a8'; c.lineWidth = r * 0.13; c.beginPath(); c.ellipse(x, y, r, r * 0.28, -0.4, -0.35, 3.5); c.stroke(); return;
      }
      K.disc(c, x, y, r * 0.86, '#6d64a8'); K.disc(c, x + r * 0.05, y + r * 0.07, r * 0.7, '#3b3474'); K.disc(c, x + r * 0.1, y + r * 0.14, r * 0.52, '#474088');
    } else if (kind === 'round' || kind === 'autumn') {
      var g = kind === 'autumn' ? [['#c9512c', '#e06d33', '#f39149'], ['#d98a1f', '#eda72e', '#ffc95a'], ['#a83a2c', '#c44f36', '#dd6f4c']][i % 3] : i % 3 === 1 ? ['#3b8f47', '#4ba454', '#66bb63'] : ['#2f8044', '#409a50', '#59b060'];
      for (k = 0; k < 7; k++) K.disc(c, x + Math.cos(k * 0.9) * r * 0.6, y + Math.sin(k * 0.9) * r * 0.6, r * 0.46, g[0]);
      K.disc(c, x - r * 0.06, y - r * 0.08, r * 0.74, g[1]); K.disc(c, x - r * 0.2, y - r * 0.24, r * 0.42, g[2]);
    } else if (kind === 'palm') {
      if (i % 4 === 1) { for (k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#fff6e6' : '#ff7f6b'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r * 0.85, k * 0.785, (k + 1) * 0.785); c.fill(); } K.disc(c, x, y, r * 0.1, '#fff'); return; }
      for (k = 0; k < 8; k++) { a = k * 0.785 + i; K.oval(c, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.55, r * 0.17, k % 2 ? '#4fae66' : '#3c9a5a', a); }
      K.disc(c, x, y, r * 0.16, '#8a5a33');
    } else {
      [[1, '#5d8fa8'], [0.74, '#76a9be'], [0.46, '#a9d0de'], [0.2, '#fff']].forEach(function (l) {
        c.fillStyle = l[1]; c.beginPath();
        for (k = 0; k < 16; k++) { a = k * 0.3927 + i; var q = r * l[0] * (k % 2 ? 0.72 : 1); c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
        c.fill();
      });
    }
  }
  // Everything that stands still, in the size of the window. o: { s, x, y } from the game's layout.
  function backdrop(c, w, h, hole, o, L) {
    c.fillStyle = L.out[0]; c.fillRect(0, 0, w, h);
    var i, n = Math.ceil(w * h / 9000);
    for (i = 0; i < n / 2; i++) K.oval(c, rnd(i + 5) * w, rnd(i + 305) * h, 40 + rnd(i) * 70, 24 + rnd(i + 9) * 36, L.out[1]);
    for (i = 0; i < n * 3; i++) K.disc(c, rnd(i + 21) * w, rnd(i + 821) * h, 1.6 + rnd(i) * 1.6, L.bits[i % 3]);
    var bw = R.W * o.s, bh = R.H * o.s, spots = [];
    for (i = 0; i < n * 2; i++) {
      var r = o.s * (0.65 + rnd(i + 60) * 0.6), x = rnd(i + 400) * w, y = rnd(i + 1400) * h;
      if (x > o.x - r * 1.1 && x < o.x + bw + r * 1.1 && y > o.y - r * 1.1 && y < o.y + bh + r * 1.1) continue;
      if (spots.every(function (q) { return Math.hypot(q.x - x, q.y - y) > (q.r + r) * 0.95; })) spots.push({ x: x, y: y, r: r, i: i });
    }
    spots.sort(function (a, b) { return a.y - b.y; }).forEach(function (q) { tree(c, q.x, q.y, q.r, L.tree, q.i); });
    c.save(); c.translate(o.x, o.y); course(c, hole, o.s, L); c.restore();
  }

  // ---------- things that move ----------
  function ball(c, x, y, r) {
    var p = K.pic('ball', 32, 32, function (g) {
      K.disc(g, 16, 16, 14, '#fff');
      g.save(); g.beginPath(); g.arc(16, 16, 14, 0, 7); g.clip(); K.disc(g, 12, 11, 17, '#e3e8f2'); K.disc(g, 11, 10, 14.5, '#fff'); g.restore();
      [[10, 9], [16, 7], [21, 11], [8, 15], [14, 14], [20, 18], [12, 20], [17, 23], [24, 16]].forEach(function (d) { K.disc(g, d[0], d[1], 1.1, 'rgba(120,135,165,.35)'); });
      g.strokeStyle = 'rgba(40,60,80,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(16, 16, 13.7, 0, 7); g.stroke();
    }, 4);
    var d = r * 32 / 14; c.drawImage(p, x - d / 2, y - d / 2, d, d);
  }
  function mill(c, m, t, s) {
    var x = m.x * s, y = m.y * s, a = R.millAngle(m, t);
    var arm = K.pic('arm' + Math.round(s), s * 3, s * 0.5, function (g) {
      var l = m.len * s; g.translate(s * 1.5, s * 0.25);
      for (var k = -1; k < 2; k += 2) for (var i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#fff' : '#e8473f'; g.fillRect(k > 0 ? i * l / 4 : -(i + 1) * l / 4, -s * 0.1, l / 4 + 0.5, s * 0.2); }
      g.strokeStyle = '#7c2a2a'; g.lineWidth = s * 0.035; K.box(g, -l, -s * 0.1, l * 2, s * 0.2, s * 0.06); g.stroke();
    });
    c.save(); c.translate(x + s * 0.08, y + s * 0.16); c.rotate(a); c.fillStyle = 'rgba(10,50,40,.25)'; c.fillRect(-m.len * s, -s * 0.09, m.len * s * 2, s * 0.18); c.restore();
    c.save(); c.translate(x, y); c.rotate(a); c.drawImage(arm, -s * 1.5, -s * 0.25, s * 3, s * 0.5); c.restore();
    K.disc(c, x, y, s * 0.25, '#7c2a2a'); K.disc(c, x, y - s * 0.03, s * 0.21, '#ffcf4a'); K.disc(c, x - s * 0.05, y - s * 0.09, s * 0.07, '#fff3c4');
  }
  function mover(c, m, t, s, color) {
    var p = R.moverAt(m, t), x = p.x * s, y = p.y * s, k = s * 0.44, ex = Math.max(-1, Math.min(1, p.vx)) * s * 0.06, ey = Math.max(-1, Math.min(1, p.vy)) * s * 0.06;
    c.fillStyle = 'rgba(10,50,40,.24)'; K.box(c, x - k + s * 0.08, y - k + s * 0.14, k * 2, k * 2, s * 0.16); c.fill();
    c.fillStyle = color; K.box(c, x - k, y - k, k * 2, k * 2, s * 0.16); c.fill();
    c.fillStyle = 'rgba(0,0,0,.2)'; K.box(c, x - k, y + k - s * 0.2, k * 2, s * 0.2, [0, 0, s * 0.16, s * 0.16]); c.fill();
    c.fillStyle = 'rgba(255,255,255,.28)'; K.box(c, x - k + s * 0.07, y - k + s * 0.06, k * 2 - s * 0.14, s * 0.1, s * 0.05); c.fill();
    for (var e = -1; e < 2; e += 2) { K.disc(c, x + e * s * 0.16 + ex, y - s * 0.04 + ey, s * 0.13, '#fff'); K.disc(c, x + e * s * 0.16 + ex * 1.9, y - s * 0.04 + ey * 1.9, s * 0.065, '#2f2a3a'); }
  }
  function bumper(c, b, s, hit) {
    var p = K.pic('mush', 64, 64, function (g) {
      K.disc(g, 32, 34, 29, '#9d2b30'); K.disc(g, 32, 31, 28, '#ef4b45'); K.disc(g, 28, 26, 19, '#fa6a5c');
      [[32, 30, 7], [17, 22, 5], [44, 17, 5], [49, 36, 5], [20, 42, 5.5], [36, 49, 4.5]].forEach(function (d) { K.disc(g, d[0], d[1], d[2], '#fff'); });
    }, 3), d = s * 0.8 * (1 + (hit || 0) * 0.35);
    K.oval(c, b.x * s + s * 0.07, b.y * s + s * 0.13, s * 0.4, s * 0.38, 'rgba(10,50,40,.24)');
    c.drawImage(p, b.x * s - d / 2, b.y * s - d / 2, d, d);
  }
  function flag(c, cup, s, t, up) {
    var x = cup.x * s, y = cup.y * s - up * s * 1.4, a = 1 - up;
    if (a <= 0) return;
    c.globalAlpha = a; c.strokeStyle = 'rgba(10,50,40,.22)'; c.lineWidth = s * 0.07; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * 0.55, y - s * 0.35); c.stroke();
    c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s * 1.25); c.stroke();
    c.fillStyle = '#ff4f5e'; c.beginPath(); c.moveTo(x, y - s * 1.27);
    for (var i = 1; i <= 6; i++) c.lineTo(x + i * s * 0.12, y - s * 1.27 + i * s * 0.035 + Math.sin(t * 5 - i * 0.8) * s * 0.012 * i);
    for (i = 6; i >= 0; i--) c.lineTo(x + i * s * 0.12, y - s * 0.82 - i * s * 0.035 + Math.sin(t * 5 - i * 0.8) * s * 0.012 * i);
    c.fill(); c.globalAlpha = 1;
  }
  function water(c, hole, s, t) {            // slow glints on the water
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = s * 0.06; c.lineCap = 'round';
    for (var i = 0; i < hole.cells.length; i++) if (hole.cells[i] === '~' && (i * 7) % 5 < 2) {
      var x = i % R.W, y = Math.floor(i / R.W), k = Math.sin(t * 1.3 + i * 1.7);
      if (k < 0) continue;
      c.globalAlpha = k; var gx = (x + 0.3 + rnd(i) * 0.3) * s, gy = (y + 0.35 + rnd(i + 4) * 0.4) * s;
      c.beginPath(); c.moveTo(gx - s * 0.13 * k, gy); c.quadraticCurveTo(gx, gy - s * 0.07, gx + s * 0.13 * k, gy); c.stroke();
    }
    c.globalAlpha = 1;
  }
  root.Draw = { look: look, backdrop: backdrop, course: course, ball: ball, mill: mill, mover: mover, bumper: bumper, flag: flag, water: water };
})(window);
