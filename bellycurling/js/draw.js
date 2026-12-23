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
    var P = { bo: ['#2c3350', '#3b4468'], pip: ['#8f9bb8', '#a9b4cd'], berta: ['#232a45', '#333c5e'], twirl: ['#27304e', '#37426a'], puffin: ['#22263a', '#32384f'], seal: ['#8a97b0', '#a5b1c7'], walrus: ['#9a6248', '#b47a5c'], bear: ['#e6e3da', '#fbf9f2'] }[who];
    var bird = !/seal|walrus|bear/.test(who);
    // feet or tail, behind
    if (bird) { K.oval(c, 34, 33, 8, 6, '#f39a2c', -0.6); K.oval(c, 66, 33, 8, 6, '#f39a2c', 0.6); }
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
      if (who === 'berta') { K.oval(c, 27, 62, 6, 9, '#ffc53d', 0.2); K.oval(c, 73, 62, 6, 9, '#ffc53d', -0.2); }
      K.oval(c, 41, 60, 12.5, 13, '#fff'); K.oval(c, 59, 60, 12.5, 13, '#fff'); K.oval(c, 50, 70, 19, 13, '#fff');
      eyes(c, 50, 59, 10, 3.8, mood);
      K.oval(c, 32, 68, 5, 3.4, '#ffb3bd'); K.oval(c, 68, 68, 5, 3.4, '#ffb3bd');
      if (who === 'puffin') { c.fillStyle = '#ff8a2a'; c.beginPath(); c.moveTo(39, 62); c.quadraticCurveTo(50, 54, 61, 62); c.quadraticCurveTo(58, 80, 50, 82); c.quadraticCurveTo(42, 80, 39, 62); c.fill(); c.fillStyle = '#4b5a86'; c.beginPath(); c.moveTo(41, 61); c.quadraticCurveTo(50, 55, 59, 61); c.lineTo(57, 66); c.quadraticCurveTo(50, 62, 43, 66); c.fill(); }
      else {
        if (mood === 'ouch' || mood === 'glee') K.oval(c, 50, 71, 6.5, 5.5, '#c4562a');
        c.fillStyle = '#ffa22e'; c.beginPath(); c.moveTo(41, 65); c.quadraticCurveTo(50, 59, 59, 65); c.quadraticCurveTo(50, 74, 41, 65); c.fill(); K.oval(c, 48, 64.5, 4, 1.5, '#ffd08a');
      }
    } else {
      if (who === 'bear') { K.disc(c, 27, 44, 8, P[0]); K.disc(c, 73, 44, 8, P[0]); K.disc(c, 27, 45, 4.5, '#e9a9a9'); K.disc(c, 73, 45, 4.5, '#e9a9a9'); K.oval(c, 50, 61, 26, 23, P[1]); }
      else K.oval(c, 47, 54, 19, 13, P[1]);
      eyes(c, 50, 58, 12, 4.4, mood);
      var muzzle = { seal: '#d9e0ee', walrus: '#dba784', bear: '#fff' }[who];
      if (who === 'walrus') { c.fillStyle = '#fff8e8'; [-1, 1].forEach(function (k) { c.beginPath(); c.moveTo(50 + k * 4, 73); c.lineTo(50 + k * 12, 73); c.quadraticCurveTo(50 + k * 10, 86, 50 + k * 6, 91); c.quadraticCurveTo(50 + k * 4, 84, 50 + k * 4, 73); c.fill(); }); }
      K.oval(c, 42, 70, 11, 8, muzzle); K.oval(c, 58, 70, 11, 8, muzzle); K.oval(c, 50, 64, 6, 4.4, '#2b2b3a'); K.oval(c, 48.5, 62.8, 2, 1.2, '#8a8fa5');
      c.fillStyle = 'rgba(60,60,80,.5)'; [[-13, 69], [-9, 72], [-13, 73]].forEach(function (d) { K.disc(c, 50 + d[0], d[1], 1.1, 'rgba(60,60,80,.5)'); K.disc(c, 50 - d[0], d[1], 1.1, 'rgba(60,60,80,.5)'); });
      K.oval(c, 29, 68, 5, 3.2, 'rgba(255,120,130,.4)'); K.oval(c, 71, 68, 5, 3.2, 'rgba(255,120,130,.4)');
    }
    hat(c, 50, 42, who === 'pip' ? 1.08 : 1, color);
    if (mood === 'sleep') { c.fillStyle = '#6d7bb0'; c.font = '900 13px system-ui'; c.fillText('z', 80, 40); c.font = '900 9px system-ui'; c.fillText('z', 90, 31); }
  }
  function sprite(who, team, mood) { return K.pic(who + team + mood, 104, 100, function (c) { c.translate(2, 0); animal(c, who, team ? BLUE : RED, mood); }, 3); }

  function small(who, team, mood) { return K.pic('s' + who + team + mood, 104, 100, function (c) { c.translate(2, 0); animal(c, who, team ? BLUE : RED, mood); }, 0.9); }   // for the crowd

  // ---------- the place ----------
  function sky(w, h, U) {
    return K.pic('sky', w * 1.2, h * 0.62, function (c) {
      var W = w * 1.2, H = h * 0.62, i, x, g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#1b2a68'); g.addColorStop(0.55, '#4a62b8'); g.addColorStop(0.85, '#c99ad0'); g.addColorStop(1, '#ffd2b8'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (i = 0; i < 90; i++) { var v = Math.sin(i * 91.7) * 9999, q = Math.sin(i * 37.3) * 9999; c.globalAlpha = 0.3 + (v * 7 % 1 + 1) % 1 * 0.7; K.disc(c, (v % 1 + 1) % 1 * W, (q % 1 + 1) % 1 * H * 0.55, 0.7 + i % 3 * 0.4, '#fff'); }
      // northern lights
      [['120,255,190', 0.34, 30], ['140,190,255', 0.46, 24], ['230,150,255', 0.26, 20]].forEach(function (a, k) {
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
    var top = Math.max(0, cam.sky), S = R.SIDE, i, z;
    if (cam.sky > 0) { var s = sky(w, h, cam.U), sh = h * 0.62; c.drawImage(s, -w * 0.1 - cam.x * 6, cam.sky - sh + 1, w * 1.2, sh); if (cam.sky - sh > 0) { c.fillStyle = '#1b2a68'; c.fillRect(0, 0, w, cam.sky - sh + 2); } }
    c.fillStyle = '#2f5fa8'; c.fillRect(0, top, w, h - top);                    // the sea behind the rink
    c.fillStyle = 'rgba(255,220,220,.35)'; c.fillRect(0, top, w, 3 * cam.U);
    for (i = 0; i < 9; i++) { cam.to(-11 + i * 2.7 + Math.sin(time * 0.3 + i) * 0.3, 0, FAR + 3.4 + (i * 5) % 7, a); K.oval(c, a.x, a.y, a.u * 0.9, a.u * 0.26, '#dcebfb'); }
    flat(c, cam, -40, NEAR - 3, 40, FAR + 1.4, '#e9f1fc');                                        // snow
    flat(c, cam, -40, FAR + 1.4, 40, FAR + 1.75, '#a9c3e6');
    flat(c, cam, -S, NEAR, S, FAR, '#c4e2f8');                                         // ice
    for (i = 0; i < 9; i++) flat(c, cam, -S + 0.15 + (i * 37 % 50) / 10, i * 3 - 1, -S + 0.55 + (i * 37 % 50) / 10, i * 3 + 1.2, 'rgba(255,255,255,.32)');
    flat(c, cam, -0.03, NEAR, 0.03, FAR, 'rgba(80,120,190,.35)');
    flat(c, cam, -S, R.SHORT - 0.07, S, R.SHORT + 0.07, '#e8636d');
    ring(c, cam, 0, R.HOUSE, R.RING, '#4f8be8'); ring(c, cam, 0, R.HOUSE, 1.65, '#f6fbff'); ring(c, cam, 0, R.HOUSE, 0.95, '#ee5a63'); ring(c, cam, 0, R.HOUSE, 0.34, '#fff');
    flat(c, cam, -S, R.HOUSE - 0.025, S, R.HOUSE + 0.025, 'rgba(80,120,190,.35)');
    rinkData.things.forEach(function (o) {
      if (o.kind === 'snow') { ring(c, cam, o.x, o.z, o.r, '#fff'); ring(c, cam, o.x + 0.06, o.z - 0.06, o.r * 0.82, '#e6eefb'); ring(c, cam, o.x - 0.05, o.z + 0.1, o.r * 0.6, '#fff'); }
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
  root.Draw = { camera: camera, sprite: sprite, small: small, rink: rink, ring: ring, flat: flat, rock: rock, fish: fish, broom: broom, RED: RED, BLUE: BLUE };
})(window);
