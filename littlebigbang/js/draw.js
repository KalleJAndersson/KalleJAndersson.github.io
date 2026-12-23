/* Little Big Bang: the sky and the things in it. Every planet is drawn once and then copied. */
(function (root) {
  'use strict';
  var R = root.Rules, K = root.PlayKit;
  var SKIES = [['#120c38', '#3b1f78', '#7a3fb0', '#ff7ab8'], ['#04203a', '#0f4f70', '#1d8f94', '#7dffcf'], ['#2c0b2c', '#7a1f4a', '#d2554f', '#ffd27a'], ['#2a0716', '#6e1236', '#d23c62', '#ff9aa8'], ['#0a1445', '#27409a', '#5b7de0', '#c9a6ff']];   // calm, spin, ice, beat, twins
  function rnd(i) { var x = Math.sin(i * 91.17 + 3.1) * 43758.5453; return x - Math.floor(x); }

  function sky(c, w, h, no, cx, cy, u) {
    var C = SKIES[no < 2 ? 0 : 1 + (no - 2) % 4], i, g, far = Math.max(w, h);
    g = c.createRadialGradient(cx, cy, 0, cx, cy, far * 0.75); g.addColorStop(0, C[1]); g.addColorStop(1, C[0]); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (i = 0; i < 9; i++) {         // clouds of dust
      var x = rnd(i + 4) * w, y = rnd(i + 44) * h, r = far * (0.16 + rnd(i + 9) * 0.2);
      g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, C[i % 3 ? 2 : 3]); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.2; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (i = 0; i < w * h / 2600; i++) { c.globalAlpha = 0.25 + rnd(i) * 0.6; K.disc(c, rnd(i + 100) * w, rnd(i + 3100) * h, 0.5 + rnd(i + 7) * rnd(i + 8) * 1.7, i % 7 ? '#fff' : C[3]); }
    c.globalAlpha = 1;
    // the ring everything must stay inside
    g = c.createRadialGradient(cx, cy, 0, cx, cy, R.LIMIT * u); g.addColorStop(0, 'rgba(255,255,255,.17)'); g.addColorStop(0.75, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(255,255,255,.12)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R.LIMIT * u, 0, 7); c.fill();
  }

  function face(c, r, mood, dark) {
    var ink = dark || '#2b2140', e = r * 0.3, s = r * 0.115, k;
    for (k = -1; k < 2; k += 2) {
      if (mood === 'glee') { c.strokeStyle = ink; c.lineWidth = r * 0.075; c.lineCap = 'round'; c.beginPath(); c.arc(k * e, r * 0.03, s * 1.05, 3.4, 6.02); c.stroke(); }
      else { K.oval(c, k * e, 0, s, s * 1.25, ink); K.disc(c, k * e - s * 0.3, -s * 0.45, s * 0.42, '#fff'); }
      K.oval(c, k * r * 0.5, r * 0.2, r * 0.12, r * 0.075, 'rgba(255,90,120,.4)');
    }
    if (mood === 'worry') { K.oval(c, 0, r * 0.24, r * 0.07, r * 0.09, ink); return; }
    if (mood === 'glee') { c.fillStyle = ink; c.beginPath(); c.arc(0, r * 0.13, r * 0.17, 0, 3.1416); c.fill(); K.oval(c, 0, r * 0.24, r * 0.09, r * 0.05, '#ff7a8e'); return; }
    c.strokeStyle = ink; c.lineWidth = r * 0.065; c.lineCap = 'round'; c.beginPath(); c.arc(0, r * 0.1, r * 0.13, 0.35, 2.8); c.stroke();
  }
  function ball(c, r, light, mid, dark) {
    var g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05); g.addColorStop(0, light); g.addColorStop(0.55, mid); g.addColorStop(1, dark);
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  }
  function shine(c, r) { c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-r * 0.42, -r * 0.58, r * 0.24, r * 0.12, -0.65, 0, 7); c.fill(); }
  function spot(c, x, y, a, b, col, t) { K.oval(c, x, y, a, b, col, t); }
  function glow(c, r, col, wide) { var g = c.createRadialGradient(0, 0, r * 0.8, 0, 0, r * wide); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,160,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * wide, 0, 7); c.fill(); }

  // Drawn with radius r around 0,0; fits in 3 r x 3 r.
  function body(c, kind, r, mood) {
    var i;
    function inside(f) { c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); f(); c.restore(); }
    if (kind === R.COMET) {
      glow(c, r, 'rgba(255,230,120,.8)', 1.5); c.fillStyle = '#ffd84a'; c.strokeStyle = '#ff9d2e'; c.lineWidth = r * 0.14; c.lineJoin = 'round'; c.beginPath();
      for (i = 0; i < 10; i++) { var a = i * 0.6283 - 1.5708, q = r * (i % 2 ? 0.62 : 1.08); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.stroke(); c.fill(); face(c, r * 0.95, mood); return;
    }
    if (kind === 0) { ball(c, r, '#d9c3b0', '#a98a78', '#6f5850'); inside(function () { spot(c, -r * 0.55, -r * 0.45, r * 0.22, r * 0.18, 'rgba(80,55,50,.35)'); spot(c, r * 0.6, r * 0.55, r * 0.26, r * 0.2, 'rgba(80,55,50,.35)'); }); }
    if (kind === 1) { ball(c, r, '#fff', '#c6ecff', '#6fb4ea'); inside(function () { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = r * 0.08; for (i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-r, r * (0.2 + i * 0.35)); c.quadraticCurveTo(0, r * (0.55 + i * 0.35), r, r * (0.1 + i * 0.35)); c.stroke(); } }); }
    if (kind === 2) { ball(c, r, '#fffdf0', '#e6dfc4', '#a49b8c'); inside(function () { [[-0.6, -0.5, 0.2], [0.55, -0.62, 0.16], [0.66, 0.5, 0.24], [-0.5, 0.66, 0.17], [0.08, -0.74, 0.1]].forEach(function (d) { spot(c, d[0] * r, d[1] * r, d[2] * r, d[2] * r, 'rgba(120,110,100,.3)'); spot(c, d[0] * r + r * 0.03, d[1] * r + r * 0.04, d[2] * r * 0.8, d[2] * r * 0.8, 'rgba(255,255,245,.35)'); }); }); }
    if (kind === 3) { ball(c, r, '#ffc08a', '#f0703f', '#a93826'); inside(function () { spot(c, 0, -r * 0.98, r * 0.5, r * 0.22, '#fff1e2'); spot(c, -r * 0.7, r * 0.5, r * 0.4, r * 0.16, 'rgba(140,40,30,.35)', 0.3); spot(c, r * 0.6, r * 0.65, r * 0.4, r * 0.13, 'rgba(140,40,30,.35)', -0.4); spot(c, r * 0.75, -r * 0.4, r * 0.25, r * 0.1, 'rgba(140,40,30,.3)', 0.5); }); }
    if (kind === 4) { ball(c, r, '#dcffee', '#58dcae', '#1c8f86'); inside(function () { c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = r * 0.1; c.lineCap = 'round'; [[-0.55, 0.7], [0.5, 0.55], [0.55, -0.6]].forEach(function (d, k) { c.beginPath(); for (i = 0; i < 26; i++) { var t = i * 0.35, q = r * 0.012 * i; c[i ? 'lineTo' : 'moveTo'](d[0] * r + Math.cos(t + k) * q, d[1] * r + Math.sin(t + k) * q); } c.stroke(); }); }); }
    if (kind === 5) { ball(c, r, '#a8ecff', '#3aa7ee', '#2059b8'); inside(function () { c.fillStyle = '#69d06a'; [[-0.72, -0.42, 0.42, 0.26, 0.6], [-0.42, -0.72, 0.3, 0.16, 0], [0.75, 0.35, 0.3, 0.42, 0.3], [0.62, -0.72, 0.26, 0.16, 0.5], [-0.5, 0.8, 0.4, 0.17, 0.2]].forEach(function (d) { spot(c, d[0] * r, d[1] * r, d[2] * r, d[3] * r, '#69d06a', d[4]); }); spot(c, r * 0.5, -r * 0.42, r * 0.34, r * 0.08, 'rgba(255,255,255,.85)'); spot(c, -r * 0.6, r * 0.5, r * 0.3, r * 0.07, 'rgba(255,255,255,.85)'); spot(c, 0, -r, r * 0.36, r * 0.13, '#fff'); }); }
    if (kind === 6) {
      var tilt = -0.35, ring = function (a0, a1) { c.save(); c.rotate(tilt); [[1.36, '#ffe3a8', 0.13], [1.2, '#d99a5c', 0.09]].forEach(function (l) { c.strokeStyle = l[1]; c.lineWidth = r * l[2]; c.beginPath(); c.ellipse(0, 0, r * l[0], r * l[0] * 0.3, 0, a0, a1); c.stroke(); }); c.restore(); };
      ring(3.1416, 6.2832); ball(c, r, '#fff0bd', '#f3bf62', '#b8752f'); inside(function () { c.rotate(tilt); [-0.62, 0.5, 0.8].forEach(function (y) { c.fillStyle = 'rgba(190,110,50,.28)'; c.fillRect(-r, y * r, r * 2, r * 0.14); }); }); face(c, r * 0.92, mood); ring(0.25, 2.9); shine(c, r); return;
    }
    if (kind === 7) { ball(c, r, '#ffe0f0', '#f38bbd', '#9c3f97'); inside(function () { c.rotate(0.2); [[-0.8, 0.16, '#fff'], [-0.5, 0.1, '#b04ea3'], [0.42, 0.16, '#fff'], [0.68, 0.12, '#b04ea3']].forEach(function (b) { c.globalAlpha = 0.38; c.fillStyle = b[2]; c.fillRect(-r, b[0] * r, r * 2, b[1] * r); }); c.globalAlpha = 1; spot(c, r * 0.55, r * 0.5, r * 0.24, r * 0.13, '#e2458c'); spot(c, r * 0.55, r * 0.5, r * 0.15, r * 0.07, '#ffb0cf'); }); }
    if (kind === 8) { glow(c, r, 'rgba(255,90,50,.6)', 1.22); ball(c, r, '#ffc470', '#fb5a35', '#a3162e'); inside(function () { c.strokeStyle = 'rgba(255,210,120,.45)'; c.lineWidth = r * 0.07; c.lineCap = 'round'; for (i = 0; i < 7; i++) { var a = i * 0.9 + 0.3; c.beginPath(); c.arc(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, r * 0.18, a, a + 2.6); c.stroke(); } }); }
    if (kind === 9) {
      glow(c, r, 'rgba(255,210,70,.75)', 1.35); c.fillStyle = '#ffb52e'; c.beginPath();
      for (i = 0; i < 32; i++) { var b = i * 0.19635, p = r * (i % 2 ? 0.98 : 1.14); c[i ? 'lineTo' : 'moveTo'](Math.cos(b) * p, Math.sin(b) * p); } c.fill();
      ball(c, r, '#fffbd0', '#ffdc4a', '#ff9f1c');
    }
    shine(c, r); face(c, r, mood);
  }
  // One picture per kind and mood, sharp enough for the size it has on this screen.
  function pic(kind, u, mood) {
    var r = R.radius(kind) * u;
    return K.pic(kind + mood, r * 3, r * 3, function (c) { c.translate(r * 1.5, r * 1.5); body(c, kind, r, mood); }, Math.min(2, root.devicePixelRatio || 1));
  }
  function put(c, kind, x, y, r, angle, u, mood) {
    var p = pic(kind, u, mood), d = r * 3;
    if (angle) { c.save(); c.translate(x, y); c.rotate(angle); c.drawImage(p, -d / 2, -d / 2, d, d); c.restore(); } else c.drawImage(p, x - d / 2, y - d / 2, d, d);
  }
  function hole(c, x, y, r, t) {
    var p = K.pic('hole', 400, 400, function (g) {
      var i, q; g.translate(200, 200);
      for (i = 0; i < 5; i++) { g.strokeStyle = ['rgba(255,120,60,.55)', 'rgba(255,200,90,.6)', 'rgba(255,240,200,.75)', 'rgba(255,120,200,.5)', 'rgba(140,120,255,.5)'][i]; g.lineWidth = 16 - i * 2; g.lineCap = 'round'; for (q = 0; q < 3; q++) { g.beginPath(); for (var k = 0; k < 40; k++) { var a = k * 0.075 + q * 2.0944 + i * 0.4, d = 92 + k * 2.3 + i * 5; g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } g.stroke(); } }
      K.disc(g, 0, 0, 96, '#fff1c9'); K.disc(g, 0, 0, 88, '#0a0418');
    }, 2);
    c.save(); c.translate(x, y); c.rotate(-t * 3); c.drawImage(p, -r * 2, -r * 2, r * 4, r * 4); c.restore();
  }
  // What people have built on Home: drawn around a planet of radius r, standing on its edge.
  function town(c, stage, x, y, r, angle, u) {
    var full = R.radius(R.HOME) * u, p = K.pic('town' + stage, full * 3.2, full * 3.2, function (g) {
      var i, w = full, n = [0, 7, 9, 11][stage];
      g.translate(w * 1.6, w * 1.6);
      function hut(col, roof, a, b) { g.fillStyle = col; g.fillRect(-a / 2, -b, a, b + w * 0.05); g.fillStyle = roof; g.beginPath(); g.moveTo(-a * 0.68, -b); g.lineTo(0, -b - a * 0.65); g.lineTo(a * 0.68, -b); g.fill(); g.fillStyle = '#ffe27a'; g.fillRect(-a * 0.16, -b * 0.7, a * 0.32, b * 0.42); }
      function person(col) { K.disc(g, 0, -w * 0.17, w * 0.055, '#ffd9b0'); K.oval(g, 0, -w * 0.06, w * 0.055, w * 0.075, col); }
      function tower(col, b) { K.box(g, -w * 0.09, -b, w * 0.18, b + w * 0.05, w * 0.03); g.fillStyle = col; g.fill(); g.fillStyle = '#ffe27a'; for (var k = 0; k < 3; k++) { g.fillRect(-w * 0.055, -b + w * (0.05 + k * 0.09), w * 0.04, w * 0.045); g.fillRect(w * 0.015, -b + w * (0.05 + k * 0.09), w * 0.04, w * 0.045); } }
      for (i = 0; i < n; i++) {
        g.save(); g.rotate(i / n * 6.2832); g.translate(0, -w * 0.97);
        if (stage === 3 && i === 0) { g.translate(0, -w * 0.02); g.fillStyle = '#8b93b8'; g.fillRect(-w * 0.14, -w * 0.02, w * 0.28, w * 0.07); rocketShape(g, w * 0.4); }
        else if (stage === 3 && i % 3) tower(['#8fd0ff', '#ff9ad0', '#c9b4ff'][i % 3], w * (0.28 + rnd(i) * 0.12));
        else if (stage > 1 && i % 2 || stage === 1 && i % 3 === 0) hut(['#fff3dc', '#ffd2c0'][i & 1], ['#ff6b5e', '#ff9d2e', '#7a5cff'][i % 3], w * 0.2, w * 0.14);
        else person(['#ff5a6e', '#ffcf4a', '#7a5cff', '#ff9d2e'][i % 4]);
        g.restore();
      }
    }, Math.min(2, root.devicePixelRatio || 1)), d = r * 3.2;
    c.save(); c.translate(x, y); c.rotate(angle); c.drawImage(p, -d / 2, -d / 2, d, d); c.restore();
  }
  // Standing with its feet at 0,0, h high.
  function rocketShape(g, h) {
    g.fillStyle = '#ff5a6e'; g.beginPath(); g.moveTo(-h * 0.3, 0); g.lineTo(0, -h * 0.4); g.lineTo(h * 0.3, 0); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -h); g.quadraticCurveTo(h * 0.34, -h * 0.5, h * 0.15, -h * 0.05); g.lineTo(-h * 0.15, -h * 0.05); g.quadraticCurveTo(-h * 0.34, -h * 0.5, 0, -h); g.fill();
    K.disc(g, 0, -h * 0.5, h * 0.1, '#3aa7ee'); g.fillStyle = '#ff5a6e'; g.beginPath(); g.moveTo(0, -h); g.quadraticCurveTo(h * 0.13, -h * 0.88, h * 0.16, -h * 0.76); g.lineTo(-h * 0.16, -h * 0.76); g.quadraticCurveTo(-h * 0.13, -h * 0.88, 0, -h); g.fill();
  }
  function rocket(c, x, y, h, angle) {
    var p = K.pic('rocket', 80, 100, function (g) { g.translate(40, 76); g.fillStyle = '#ffcf4a'; g.beginPath(); g.moveTo(-9, -4); g.lineTo(0, 22); g.lineTo(9, -4); g.fill(); rocketShape(g, 70); }, 2), k = h / 70;
    c.save(); c.translate(x, y); c.rotate(angle); c.drawImage(p, -40 * k, -45 * k, 80 * k, 100 * k); c.restore();
  }
  // The coat of ice around a planet that stands still.
  function ice(c, x, y, r) {
    var p = K.pic('ice', 120, 120, function (g) {
      g.translate(60, 60); g.beginPath(); for (var i = 0; i < 16; i++) { var a = i * 0.3927, q = i % 2 ? 46 : 55; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath();
      g.fillStyle = 'rgba(190,235,255,.42)'; g.fill(); g.strokeStyle = '#eafaff'; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-28, -10); g.lineTo(-12, -28); g.moveTo(-26, 4); g.lineTo(-18, -4); g.stroke();
    }, 2), d = r * 2.35;
    c.drawImage(p, x - d / 2, y - d / 2, d, d);
  }
  // The flick button: fills up from the bottom, and turns when it is ready.
  function swirl(c, x, y, r, full, t, on) {
    function face(ready) {
      return K.pic(ready ? 'flick1' : 'flick0', 80, 80, function (g) {
        g.translate(40, 40); K.disc(g, 0, 0, 37, ready ? '#ffcf4a' : 'rgba(10,6,40,.55)'); g.strokeStyle = g.fillStyle = ready ? '#3a2466' : 'rgba(255,255,255,.55)'; g.lineWidth = 6; g.lineCap = 'round';
        for (var k = 0; k < 2; k++) { g.beginPath(); g.arc(0, 0, 18, 0.5, 2.7); g.stroke(); g.beginPath(); g.moveTo(-27, 7); g.lineTo(-16.5, -6); g.lineTo(-7, 9); g.fill(); g.rotate(3.1416); }
      }, 2);
    }
    var k = r / 37 * 40;
    if (full >= 1) {
      var beat = 1 + Math.sin(t * 6) * 0.05; k *= beat;
      c.strokeStyle = on ? '#fff' : 'rgba(255,207,74,' + (0.5 + 0.4 * Math.sin(t * 6)) + ')'; c.lineWidth = on ? 5 : 4; c.beginPath(); c.arc(x, y, r * beat + 5, 0, 7); c.stroke();
      c.save(); c.translate(x, y); c.rotate(t * 1.6); c.drawImage(face(true), -k, -k, k * 2, k * 2); c.restore(); return;
    }
    c.drawImage(face(false), x - k, y - k, k * 2, k * 2);
    if (full > 0.01) { c.strokeStyle = '#ffcf4a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r - 2, -1.5708, -1.5708 + full * 6.2832); c.stroke(); c.lineCap = 'butt'; }
  }
  // All pictures at once, before the round, so none has to be made in the middle of it.
  function ready(u) { for (var k = R.COMET; k <= R.SUN; k++) ['ok', 'glee', 'worry'].forEach(function (m) { pic(k, u, m); }); var c = K.pic('spare', 4, 4, function () { /* only to draw on */ }).getContext('2d'); [1, 2, 3].forEach(function (n) { town(c, n, 0, 0, 1, 0, u); }); rocket(c, 0, 0, 1, 0); ice(c, 0, 0, 1); hole(c, 0, 0, 1, 0); swirl(c, 0, 0, 1, 0, 0); swirl(c, 0, 0, 1, 1, 0); }
  root.Draw = { ready: ready, sky: sky, body: body, put: put, hole: hole, town: town, rocket: rocket, ice: ice, swirl: swirl };
})(window);
