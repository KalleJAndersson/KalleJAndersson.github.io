/* Little Big Bang: the sky and the things in it. Every planet is drawn once and then copied. */
(function (root) {
  'use strict';
  var R = root.Rules, K = root.PlayKit;
  var SKIES = [['#120c38', '#3b1f78', '#7a3fb0', '#ff7ab8'], ['#04203a', '#0f4f70', '#1d8f94', '#7dffcf'], ['#2c0b2c', '#7a1f4a', '#d2554f', '#ffd27a'], ['#0a1445', '#27409a', '#5b7de0', '#c9a6ff']];
  function rnd(i) { var x = Math.sin(i * 91.17 + 3.1) * 43758.5453; return x - Math.floor(x); }

  function sky(c, w, h, no, cx, cy, u) {
    var C = SKIES[(no - 1) % SKIES.length], i, g, far = Math.max(w, h);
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
  // All pictures at once, before the round, so none has to be made in the middle of it.
  function ready(u) { for (var k = R.COMET; k <= R.SUN; k++) ['ok', 'glee', 'worry'].forEach(function (m) { pic(k, u, m); }); }
  root.Draw = { ready: ready, sky: sky, body: body, put: put, hole: hole };
})(window);
