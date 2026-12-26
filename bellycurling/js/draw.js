/* Belly Curling: the rink seen from behind the penguin, and the animals. */
(function (root) {
  'use strict';
  var R = root.Rules, K = root.PlayKit;
  var RED = '#e8434f', BLUE = '#3f7fe8';

  // ---------- camera ----------
  // o: { x, h, z, tilt }; to(x, y, z) gives { x, y, u } with u = size of one unit there.
  function camera(w, h) {
    var U = Math.min(w / 390, h / 760), f = 470 * U, cam = { x: 0, h: 5, z: -5.5, tilt: 0.35, cs: 1, sn: 0, w: w, hgt: h, U: U };
    cam.aim = function () { cam.cs = Math.cos(cam.tilt); cam.sn = Math.sin(cam.tilt); cam.mid = h * 0.5; cam.sky = cam.mid - f * Math.tan(cam.tilt); };
    cam.to = function (x, y, z, out) {
      out = out || {};
      var dz = z - cam.z, dy = y - cam.h, deep = Math.max(0.4, dz * cam.cs - dy * cam.sn), up = dy * cam.cs + dz * cam.sn;
      out.u = f / deep; out.x = w / 2 + (x - cam.x) * out.u; out.y = cam.mid - up * out.u;
      return out;
    };
    cam.aim(); return cam;
  }

  // ---------- animals ----------
  // Lying on the belly, face towards you. 100 x 100, the ice is at y = 84.
  function eyes(c, x, y, gap, r, mood) {
    [-1, 1].forEach(function (k) {
      var ex = x + k * gap;
      if (mood === 'sleep' || mood === 'glee') {
        c.strokeStyle = '#1d2233'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath();
        if (mood === 'sleep') c.arc(ex, y - 1, r, 0.3, 2.84); else c.arc(ex, y + 2, r, 3.44, 5.98);
        c.stroke();
      } else { K.disc(c, ex, y, mood === 'ouch' ? r * 1.35 : r, '#1d2233'); K.disc(c, ex - r * 0.3, y - r * 0.35, r * 0.4, '#fff'); if (mood === 'ouch') { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(ex, y, r * 1.35, 0, 7); c.stroke(); } }
    });
  }
  function hat(c, x, y, s, color) {
    var dark = color === RED ? '#b92a37' : '#2a5bb8';
    c.fillStyle = color; c.beginPath(); c.moveTo(x - 17 * s, y); c.bezierCurveTo(x - 17 * s, y - 23 * s, x + 17 * s, y - 23 * s, x + 17 * s, y); c.fill();
    c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(x - 7 * s, y - 9 * s, 4 * s, 6 * s, 0.4, 0, 7); c.fill();
    c.fillStyle = dark; K.box(c, x - 19 * s, y - 5 * s, 38 * s, 9 * s, 4.5 * s); c.fill();
    K.disc(c, x, y - 19 * s, 6 * s, '#fff'); K.disc(c, x + 1.5 * s, y - 17.5 * s, 4.5 * s, '#e4e9f5');
  }
  function animal(c, who, color, mood) {
    var P = { bo: ['#2c3350', '#3b4468'], pip: ['#8f9bb8', '#a9b4cd'], berta: ['#232a45', '#333c5e'], twirl: ['#27304e', '#37426a'], puffin: ['#22263a', '#32384f'], seal: ['#8a97b0', '#a5b1c7'], walrus: ['#9a6248', '#b47a5c'], bear: ['#e6e3da', '#fbf9f2'], fox: ['#d9702c', '#f0924a'], owl: ['#d5dbea', '#f7f9ff'], king: ['#1d2a4f', '#2f4274'] }[who];
    var bird = !/seal|walrus|bear|fox/.test(who);
    // feet or tail, behind
    if (bird) { K.oval(c, 34, 33, 8, 6, '#f39a2c', -0.6); K.oval(c, 66, 33, 8, 6, '#f39a2c', 0.6); }
    else if (who === 'fox') { K.oval(c, 50, 26, 13, 20, P[0], 0.5); K.oval(c, 57, 14, 8, 10, '#fff6ea', 0.5); }
    else if (who !== 'bear') { K.oval(c, 38, 30, 11, 5.5, P[0], 0.7); K.oval(c, 62, 30, 11, 5.5, P[0], -0.7); }
    else { K.oval(c, 30, 38, 9, 8, P[0]); K.oval(c, 70, 38, 9, 8, P[0]); }
    // back and flippers
    var flip = mood === 'ouch' ? -0.5 : 0;
    K.oval(c, 14, 66, 15, 7, P[0], 0.45 + flip); K.oval(c, 86, 66, 15, 7, P[0], -0.45 - flip);
    K.oval(c, 50, 52, 33, 26, P[0]); K.oval(c, 47, 46, 24, 15, P[1]);
    // head
    K.oval(c, 50, 61, 27, 24, P[0]);
    if (who === 'twirl') { c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.lineCap = 'round'; [-1, 1].forEach(function (k) { for (var i = 0; i < 3; i++) { c.beginPath(); c.moveTo(50 + k * 16, 48); c.quadraticCurveTo(50 + k * 28, 43 - i * 2, 50 + k * (33 + i * 2), 53 - i * 9); c.stroke(); } }); }
    if (bird) {
      if (who === 'king') { K.oval(c, 28, 63, 7, 13, '#ffa92e', 0.15); K.oval(c, 72, 63, 7, 13, '#ffa92e', -0.15); }
      if (who === 'owl') { c.fillStyle = '#b9c2d8'; [[30, 40], [40, 34], [60, 34], [70, 40], [24, 52], [76, 52]].forEach(function (d) { K.oval(c, d[0], d[1], 3.4, 2, '#aab4cc'); }); }
      if (who === 'berta') { K.oval(c, 27, 62, 6, 9, '#ffc53d', 0.2); K.oval(c, 73, 62, 6, 9, '#ffc53d', -0.2); }
      K.oval(c, 41, 60, 12.5, 13, '#fff'); K.oval(c, 59, 60, 12.5, 13, '#fff'); K.oval(c, 50, 70, 19, 13, '#fff');
      if (who === 'owl' && (mood === 'ok' || mood === 'ouch')) { K.disc(c, 40, 59, 7.5, '#ffc93d'); K.disc(c, 60, 59, 7.5, '#ffc93d'); }
      eyes(c, 50, 59, 10, who === 'owl' ? 4.6 : 3.8, mood);
      K.oval(c, 32, 68, 5, 3.4, '#ffb3bd'); K.oval(c, 68, 68, 5, 3.4, '#ffb3bd');
      if (who === 'puffin') { c.fillStyle = '#ff8a2a'; c.beginPath(); c.moveTo(39, 62); c.quadraticCurveTo(50, 54, 61, 62); c.quadraticCurveTo(58, 80, 50, 82); c.quadraticCurveTo(42, 80, 39, 62); c.fill(); c.fillStyle = '#4b5a86'; c.beginPath(); c.moveTo(41, 61); c.quadraticCurveTo(50, 55, 59, 61); c.lineTo(57, 66); c.quadraticCurveTo(50, 62, 43, 66); c.fill(); }
      else if (who === 'owl') { if (mood === 'ouch' || mood === 'glee') K.oval(c, 50, 74, 5, 5, '#8a4a3a'); c.fillStyle = '#5a5168'; c.beginPath(); c.moveTo(45, 65); c.quadraticCurveTo(50, 61, 55, 65); c.lineTo(50, 76); c.fill(); }
      else {
        if (mood === 'ouch' || mood === 'glee') K.oval(c, 50, 71, 6.5, 5.5, '#c4562a');
        c.fillStyle = '#ffa22e'; c.beginPath(); c.moveTo(41, 65); c.quadraticCurveTo(50, 59, 59, 65); c.quadraticCurveTo(50, 74, 41, 65); c.fill(); K.oval(c, 48, 64.5, 4, 1.5, '#ffd08a');
      }
    } else {
      if (who === 'bear') { K.disc(c, 27, 44, 8, P[0]); K.disc(c, 73, 44, 8, P[0]); K.disc(c, 27, 45, 4.5, '#e9a9a9'); K.disc(c, 73, 45, 4.5, '#e9a9a9'); K.oval(c, 50, 61, 26, 23, P[1]); }
      else K.oval(c, 47, 54, 19, 13, P[1]);
      if (who === 'fox') { [-1, 1].forEach(function (k) { c.fillStyle = P[0]; c.beginPath(); c.moveTo(50 + k * 10, 44); c.lineTo(50 + k * 29, 22); c.lineTo(50 + k * 27, 54); c.fill(); c.fillStyle = '#4a2a2a'; c.beginPath(); c.moveTo(50 + k * 19, 40); c.lineTo(50 + k * 27, 28); c.lineTo(50 + k * 26, 45); c.fill(); K.oval(c, 50 + k * 17, 68, 12, 10, '#fff6ea', k * -0.4); }); }
      eyes(c, 50, 58, 12, 4.4, mood);
      var muzzle = { seal: '#d9e0ee', walrus: '#dba784', bear: '#fff', fox: '#fff6ea' }[who];
      if (who === 'walrus') { c.fillStyle = '#fff8e8'; [-1, 1].forEach(function (k) { c.beginPath(); c.moveTo(50 + k * 4, 73); c.lineTo(50 + k * 12, 73); c.quadraticCurveTo(50 + k * 10, 86, 50 + k * 6, 91); c.quadraticCurveTo(50 + k * 4, 84, 50 + k * 4, 73); c.fill(); }); }
      K.oval(c, 42, 70, 11, 8, muzzle); K.oval(c, 58, 70, 11, 8, muzzle); K.oval(c, 50, 64, 6, 4.4, '#2b2b3a'); K.oval(c, 48.5, 62.8, 2, 1.2, '#8a8fa5');
      c.fillStyle = 'rgba(60,60,80,.5)'; [[-13, 69], [-9, 72], [-13, 73]].forEach(function (d) { K.disc(c, 50 + d[0], d[1], 1.1, 'rgba(60,60,80,.5)'); K.disc(c, 50 - d[0], d[1], 1.1, 'rgba(60,60,80,.5)'); });
      K.oval(c, 29, 68, 5, 3.2, 'rgba(255,120,130,.4)'); K.oval(c, 71, 68, 5, 3.2, 'rgba(255,120,130,.4)');
    }
    hat(c, 50, 42, who === 'pip' ? 1.08 : 1, color);
    if (who === 'king') { c.fillStyle = '#ffd23f'; c.strokeStyle = '#d18f12'; c.lineWidth = 2; c.lineJoin = 'round'; c.beginPath(); c.moveTo(33, 31); c.lineTo(30, 10); c.lineTo(41, 19); c.lineTo(50, 5); c.lineTo(59, 19); c.lineTo(70, 10); c.lineTo(67, 31); c.closePath(); c.fill(); c.stroke(); [[30, 10], [50, 5], [70, 10]].forEach(function (d) { K.disc(c, d[0], d[1], 3, '#ff6a7a'); }); K.disc(c, 50, 24, 3.4, color); }
    if (mood === 'sleep') { c.fillStyle = '#6d7bb0'; c.font = '900 13px system-ui'; c.fillText('z', 80, 40); c.font = '900 9px system-ui'; c.fillText('z', 90, 31); }
  }
  function sprite(who, team, mood) { return K.pic(who + team + mood, 104, 100, function (c) { c.translate(2, 0); animal(c, who, team ? BLUE : RED, mood); }, 3); }

  function small(who, team, mood) { return K.pic('s' + who + team + mood, 104, 100, function (c) { c.translate(2, 0); animal(c, who, team ? BLUE : RED, mood); }, 0.9); }   // for the crowd

  // ---------- the place ----------
  // sky colours from the top down, haze over the sea, and the ice; 0 northern lights, 1 morning, 2 winter carnival
  var DAY = [
    { sky: ['#1b2a68', '#4a62b8', '#c99ad0', '#ffd2b8'], sea: '#2f5fa8', snow: '#e9f1fc', ice: '#c4e2f8' },
    { sky: ['#5fb2ea', '#a5d8f4', '#ffe9c9', '#ffcfa0'], sea: '#3f94c9', snow: '#fffaf0', ice: '#cdeefa' },
    { sky: ['#3a1758', '#8a2f7f', '#f0687f', '#ffc27a'], sea: '#5a4aa6', snow: '#f6e6f6', ice: '#d9d6fb' }
  ];
  function sky(w, h, U, no) {
    var col = DAY[no].sky;
    return K.pic('sky' + no, w * 1.2, h * 0.62, function (c) {
      var W = w * 1.2, H = h * 0.62, i, x, g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, col[0]); g.addColorStop(0.55, col[1]); g.addColorStop(0.85, col[2]); g.addColorStop(1, col[3]); c.fillStyle = g; c.fillRect(0, 0, W, H);
      if (no !== 1) for (i = 0; i < 90; i++) { var v = Math.sin(i * 91.7) * 9999, q = Math.sin(i * 37.3) * 9999; c.globalAlpha = 0.3 + (v * 7 % 1 + 1) % 1 * 0.7; K.disc(c, (v % 1 + 1) % 1 * W, (q % 1 + 1) % 1 * H * 0.55, 0.7 + i % 3 * 0.4, '#fff'); }
      if (no === 1) {                                 // a low sun and small clouds
        g = c.createRadialGradient(W * 0.62, H * 0.79, 4, W * 0.62, H * 0.79, 170 * U); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.17, 'rgba(255,246,205,1)'); g.addColorStop(0.2, 'rgba(255,240,190,.5)'); g.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        [[0.24, 0.8, 0.9], [0.42, 0.62, 0.8], [0.82, 0.66, 1], [0.7, 0.4, 0.7]].forEach(function (q) { [[-26, 0, 14], [-8, -8, 19], [14, -4, 16], [30, 2, 11]].forEach(function (b) { K.disc(c, W * q[0] + b[0] * q[2] * U, H * q[1] + b[1] * q[2] * U, b[2] * q[2] * U, 'rgba(255,255,255,.85)'); }); });
      }
      if (no === 2) {                                 // fireworks and balloons
        [[0.42, 0.68, '#ffe37a', 32], [0.56, 0.52, '#a8f4ff', 26], [0.72, 0.7, '#ffd0ea', 36], [0.26, 0.5, '#dcffa8', 24]].forEach(function (q) { for (i = 0; i < 18; i++) for (var k = 1; k < 5; k++) { var an = i * 0.349, d = q[3] * U * k / 4; c.globalAlpha = 0.25 + k * 0.18; K.disc(c, W * q[0] + Math.cos(an) * d, H * q[1] + Math.sin(an) * d + k * k * 0.5 * U, (0.7 + k * 0.35) * U, q[2]); } }); c.globalAlpha = 1;
        [[0.55, 0.8, '#7a4fe0'], [0.88, 0.8, '#3f7fe8'], [0.32, 0.79, '#ffb52e']].forEach(function (q) { var bx = W * q[0], by = H * q[1]; K.oval(c, bx, by, 15 * U, 18 * U, q[2]); K.oval(c, bx, by, 6 * U, 18 * U, 'rgba(255,255,255,.55)'); c.fillStyle = '#7a4a30'; c.fillRect(bx - 4 * U, by + 23 * U, 8 * U, 6 * U); c.strokeStyle = 'rgba(60,30,40,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(bx - 9 * U, by + 13 * U); c.lineTo(bx - 4 * U, by + 23 * U); c.moveTo(bx + 9 * U, by + 13 * U); c.lineTo(bx + 4 * U, by + 23 * U); c.stroke(); });
      }
      // northern lights
      if (!no) [['120,255,190', 0.34, 30], ['140,190,255', 0.46, 24], ['230,150,255', 0.26, 20]].forEach(function (a, k) {
        for (x = 0; x < W; x += 3) {
          var y = H * a[1] + Math.sin(x / (70 * U) + k * 2) * 26 * U + Math.sin(x / (29 * U) + k) * 8 * U, t = (95 + Math.sin(x / (24 * U) + k * 3) * 34) * U;
          var n = c.createLinearGradient(0, y - t, 0, y); n.addColorStop(0, 'rgba(' + a[0] + ',0)'); n.addColorStop(0.85, 'rgba(' + a[0] + ',.3)'); n.addColorStop(1, 'rgba(' + a[0] + ',0)');
          c.globalAlpha = 1; c.fillStyle = n; c.fillRect(x, y - t, 3, t);
        }
      });
      // icebergs
      [['#8a9ad8', 62, 0.3], ['#b7c6f0', 38, 1.7]].forEach(function (m) {
        c.fillStyle = m[0]; c.beginPath(); c.moveTo(0, H);
        for (i = 0, x = 0; x < W + 60 * U; i++, x += 34 * U) c.lineTo(x, H - (m[1] * (0.35 + 0.65 * Math.abs(Math.sin(i * 1.9 + m[2])))) * U);
        c.lineTo(W, H); c.fill();
        c.fillStyle = 'rgba(255,255,255,.45)';
        for (i = 0, x = 0; x < W + 60 * U; i++, x += 34 * U) { var t = m[1] * (0.35 + 0.65 * Math.abs(Math.sin(i * 1.9 + m[2]))) * U; if (t > m[1] * 0.7 * U) { c.beginPath(); c.moveTo(x, H - t); c.lineTo(x + 13 * U, H - t * 0.62); c.lineTo(x + 3 * U, H - t * 0.7); c.lineTo(x - 7 * U, H - t * 0.58); c.fill(); } }
      });
    }, Math.min(2, root.devicePixelRatio || 1));
  }
  var a = {}, b = {}, d = {}, e = {};
  function flat(c, cam, x0, z0, x1, z1, color) {
    cam.to(x0, 0, z0, a); cam.to(x1, 0, z0, b); cam.to(x1, 0, z1, d); cam.to(x0, 0, z1, e);
    c.fillStyle = color; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.lineTo(e.x, e.y); c.fill();
  }
  function ring(c, cam, x, z, r, color) {
    c.fillStyle = color; c.beginPath();
    for (var i = 0; i < 40; i++) { cam.to(x + Math.cos(i * 0.15708) * r, 0, z + Math.sin(i * 0.15708) * r, a); c[i ? 'lineTo' : 'moveTo'](a.x, a.y); }
    c.fill();
  }
  var FAR = R.BACK, NEAR = -4.2;
  function rink(c, cam, w, h, time, rinkData) {
    var top = Math.max(0, cam.sky), S = R.SIDE, i, z, no = rinkData.theme || 0, day = DAY[no];
    if (cam.sky > 0) { var s = sky(w, h, cam.U, no), sh = h * 0.62; c.drawImage(s, -w * 0.1 - cam.x * 6, cam.sky - sh + 1, w * 1.2, sh); if (cam.sky - sh > 0) { c.fillStyle = day.sky[0]; c.fillRect(0, 0, w, cam.sky - sh + 2); } }
    c.fillStyle = day.sea; c.fillRect(0, top, w, h - top);                    // the sea behind the rink
    c.fillStyle = 'rgba(255,220,220,.35)'; c.fillRect(0, top, w, 3 * cam.U);
    for (i = 0; i < 9; i++) { cam.to(-11 + i * 2.7 + Math.sin(time * 0.3 + i) * 0.3, 0, FAR + 3.4 + (i * 5) % 7, a); K.oval(c, a.x, a.y, a.u * 0.9, a.u * 0.26, '#dcebfb'); }
    flat(c, cam, -40, NEAR - 3, 40, FAR + 1.4, day.snow);                                        // snow
    flat(c, cam, -40, FAR + 1.4, 40, FAR + 1.75, '#a9c3e6');
    flat(c, cam, -S, NEAR, S, FAR, day.ice);                                         // ice
    for (i = 0; i < 9; i++) flat(c, cam, -S + 0.15 + (i * 37 % 50) / 10, i * 3 - 1, -S + 0.55 + (i * 37 % 50) / 10, i * 3 + 1.2, 'rgba(255,255,255,.32)');
    flat(c, cam, -0.03, NEAR, 0.03, FAR, 'rgba(80,120,190,.35)');
    flat(c, cam, -S, R.SHORT - 0.07, S, R.SHORT + 0.07, '#e8636d');
    ring(c, cam, 0, R.HOUSE, R.RING, '#4f8be8'); ring(c, cam, 0, R.HOUSE, 1.65, '#f6fbff'); ring(c, cam, 0, R.HOUSE, 0.95, '#ee5a63'); ring(c, cam, 0, R.HOUSE, 0.34, '#fff');
    flat(c, cam, -S, R.HOUSE - 0.025, S, R.HOUSE + 0.025, 'rgba(80,120,190,.35)');
    rinkData.things.forEach(function (o) {
      if (o.kind === 'snow') { ring(c, cam, o.x, o.z, o.r, '#fff'); ring(c, cam, o.x + 0.06, o.z - 0.06, o.r * 0.82, '#e6eefb'); ring(c, cam, o.x - 0.05, o.z + 0.1, o.r * 0.6, '#fff'); }
      if (o.kind === 'slick') {                       // like a mirror, with a glint that wanders over it
        ring(c, cam, o.x, o.z, o.r, '#f2fdff'); ring(c, cam, o.x, o.z, o.r * 0.93, '#86d3f2');
        var g = Math.sin(time * 0.8 + o.z) * o.r * 0.4; [[-0.12, 0.62], [0.16, 0.44]].forEach(function (k) { flat(c, cam, o.x + g + k[0] * o.r - 0.05, o.z - o.r * k[1], o.x + g + k[0] * o.r + 0.07, o.z + o.r * k[1], 'rgba(255,255,255,.75)'); });
      }
      if (o.kind === 'blow') {                        // arrows that run the way it pushes
        ring(c, cam, o.x, o.z, o.r, 'rgba(120,90,220,.28)'); ring(c, cam, o.x, o.z, o.r * 0.9, 'rgba(150,215,255,.75)');
        var way = o.push > 0 ? 1 : -1; for (var n = 0; n < 6; n++) {
          var u = ((time * 0.8 + n / 3 + (n > 2 ? 0.17 : 0)) % 1), ax = o.x + way * (u * 1.5 - 0.75) * o.r, az = o.z + (n > 2 ? 0.34 : -0.34) * o.r, q = 0.24;
          cam.to(ax - way * q, 0, az - q, a); cam.to(ax + way * q, 0, az, b); cam.to(ax - way * q, 0, az + q, d); c.globalAlpha = Math.sin(u * 3.14); c.strokeStyle = '#fff'; c.lineWidth = a.u * 0.1; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.stroke();
        }
        c.globalAlpha = 1;
      }
      if (o.kind === 'hole') { ring(c, cam, o.x, o.z, o.r + 0.12, '#f4fbff'); ring(c, cam, o.x, o.z, o.r, '#17407f'); ring(c, cam, o.x, o.z - 0.1, o.r * 0.8, '#245aa5'); }
    });
    // snowbanks along the sides
    [-1, 1].forEach(function (k) {
      cam.to(k * S, 0, NEAR, a); cam.to(k * S, 0, FAR, b); cam.to(k * S, 0.42, FAR, d); cam.to(k * S, 0.42, NEAR, e);
      c.fillStyle = '#a9c6ea'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.lineTo(e.x, e.y); c.fill();
      cam.to(k * (S + 0.7), 0.42, FAR, a); cam.to(k * (S + 0.7), 0.42, NEAR, b);
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(e.x, e.y); c.lineTo(b.x, b.y); c.lineTo(a.x, a.y); c.fill();
      for (z = 0; z < 7; z++) { var from = NEAR + z * 4.4; cam.to(k * S, 0.42, from, a); cam.to(k * S, 0.42, from + 2.2, b); cam.to(k * S, 0.24, from + 2.2, d); cam.to(k * S, 0.24, from, e); if (b.y > a.y) continue; c.fillStyle = z % 2 ? '#e8434f' : '#3f7fe8'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.lineTo(e.x, e.y); c.fill(); }
    });
  }
  function rock(c, x, y, u) {
    var p = K.pic('rock', 100, 100, function (g) {
      K.oval(g, 52, 80, 44, 13, 'rgba(40,70,130,.25)');
      g.fillStyle = '#66769f'; g.beginPath(); g.moveTo(10, 78); g.lineTo(18, 42); g.lineTo(42, 20); g.lineTo(70, 26); g.lineTo(90, 54); g.lineTo(90, 78); g.quadraticCurveTo(50, 92, 10, 78); g.fill();
      g.fillStyle = '#8495bd'; g.beginPath(); g.moveTo(18, 42); g.lineTo(42, 20); g.lineTo(70, 26); g.lineTo(56, 48); g.lineTo(30, 54); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(20, 40); g.lineTo(42, 18); g.lineTo(70, 24); g.lineTo(78, 36); g.quadraticCurveTo(66, 34, 60, 42); g.quadraticCurveTo(50, 34, 42, 44); g.quadraticCurveTo(30, 36, 20, 40); g.fill();
    }, 3), k = u * 1.05; c.drawImage(p, x - k / 2, y - k * 0.8, k, k);
  }
  // A drum: hop is 1 right after it kicked somebody away.
  function drum(c, x, y, u, hop) {
    var p = K.pic('drum', 100, 100, function (g) {
      K.oval(g, 52, 84, 44, 12, 'rgba(40,70,130,.25)'); g.fillStyle = '#d9364a'; g.beginPath(); g.moveTo(10, 36); g.lineTo(12, 78); g.quadraticCurveTo(50, 98, 88, 78); g.lineTo(90, 36); g.fill();
      g.strokeStyle = '#ffd94f'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); g.moveTo(11, 44); [[24, 82], [37, 52], [50, 88], [63, 52], [76, 82], [89, 44]].forEach(function (q) { g.lineTo(q[0], q[1]); }); g.stroke();
      K.oval(g, 50, 36, 42, 17, '#f2b93a'); K.oval(g, 50, 34, 38, 14, '#fff8ea'); K.oval(g, 50, 35, 15, 5.5, '#ffd9de');
    }, 3), k = u * 1.12, s = 1 + (hop || 0) * 0.22; c.drawImage(p, x - k * s / 2, y - k * (0.8 + (s - 1) * 0.5), k * s, k * (2 - s));
  }
  function ball(c, x, y, u, turn) {
    var p = K.pic('ball', 100, 100, function (g) {
      K.disc(g, 50, 50, 47, '#a9c3e6'); K.disc(g, 49, 48, 44, '#fff'); [[30, 34, 12, 8], [64, 28, 9, 6], [70, 60, 13, 9], [38, 68, 10, 7], [50, 48, 7, 5]].forEach(function (q) { K.oval(g, q[0], q[1], q[2], q[3], '#dce8f8', 0.4); });
      g.strokeStyle = '#8a6a4a'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(60, 74); g.lineTo(72, 84); g.moveTo(24, 48); g.lineTo(14, 42); g.stroke();
    }, 3), k = u * 1.15;
    K.oval(c, x, y, k * 0.5, k * 0.16, 'rgba(40,70,130,.28)'); c.save(); c.translate(x, y - k * 0.42); c.rotate(turn); c.drawImage(p, -k / 2, -k / 2, k, k); c.restore();
  }
  function fish(c, x, y, u, t) {
    var p = K.pic('fish', 100, 60, function (g) {
      g.fillStyle = '#ff9c3a'; g.beginPath(); g.moveTo(66, 30); g.lineTo(96, 8); g.lineTo(90, 30); g.lineTo(96, 52); g.fill();
      K.oval(g, 42, 30, 37, 21, '#ffb347'); K.oval(g, 40, 38, 29, 11, '#ffe0a6'); K.disc(g, 20, 25, 5.5, '#fff'); K.disc(g, 19, 25, 3, '#1d2233');
      g.strokeStyle = '#e8842a'; g.lineWidth = 3; g.beginPath(); g.arc(28, 30, 13, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(44, 30, 13, -0.9, 0.9); g.stroke();
    }, 3), k = u * 0.75, up = u * (0.2 + 0.08 * Math.sin(t * 3 + x));
    K.oval(c, x, y, k * 0.36, k * 0.1, 'rgba(40,70,130,.25)'); c.drawImage(p, x - k / 2, y - up - k * 0.5, k, k * 0.6);
  }
  function broom(c, x, y, u, tilt) {
    var p = K.pic('broom', 60, 130, function (g) { g.strokeStyle = '#c98a4b'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(30, 8); g.lineTo(30, 96); g.stroke(); g.fillStyle = '#e8434f'; K.box(g, 8, 92, 44, 16, 6); g.fill(); g.fillStyle = '#ffe08a'; K.box(g, 6, 104, 48, 20, 4); g.fill(); g.fillStyle = '#d9b04f'; for (var i = 0; i < 6; i++) g.fillRect(11 + i * 7, 108, 2, 15); }, 3);
    c.save(); c.translate(x, y); c.rotate(tilt); c.drawImage(p, -u * 0.42, -u * 1.75, u * 0.84, u * 1.82); c.restore();
  }
  root.Draw = { camera: camera, sprite: sprite, small: small, rink: rink, ring: ring, flat: flat, rock: rock, drum: drum, ball: ball, fish: fish, broom: broom, RED: RED, BLUE: BLUE };
})(window);
