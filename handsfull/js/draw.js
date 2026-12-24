/* Hands Full: the sea, the ready-made pictures and the octopus (the only thing drawn anew every frame). */
(function (root) {
  'use strict';
  var K = root.PlayKit, T = root.Things, P = T.P, R = T.R, O = T.O;
  var FONT = 'ui-rounded, "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif';

  function unit(key, size, f, pad) { pad = pad || 1.14; return K.pic(key + '@' + Math.round(size), size * pad, size * pad, function (c) { c.translate(size * pad / 2, size * pad / 2); c.scale(size / 100, size / 100); f(c); }); }
  function put(c, pic, x, y, k, rot) { var w = pic.width / 2 * (k || 1), h = pic.height / 2 * (k || 1); if (rot) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(pic, -w / 2, -h / 2, w, h); c.restore(); } else c.drawImage(pic, x - w / 2, y - h / 2, w, h); }
  // A treasure with a pale rim like a sticker, so it stands out from the one below. look: '' free, 'dim' covered, 'dark' covered in the deep.
  function thing(kind, size, look) {
    return K.pic('t' + kind + (look || '') + '@' + Math.round(size), size * 1.2, size * 1.2, function (c) {
      var n = Math.round(size * 2.4), a = document.createElement('canvas'), b = document.createElement('canvas'), q, i; a.width = b.width = a.height = b.height = n;
      q = a.getContext('2d'); q.translate(n / 2, n / 2); q.scale(size * 2 / 100, size * 2 / 100); T.list[kind][1](q);
      q = b.getContext('2d'); q.drawImage(a, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fff'; q.fillRect(0, 0, n, n);
      c.setTransform(1, 0, 0, 1, 0, 0);
      var rim = size * 0.075; c.globalAlpha = 0.16; c.filter = 'none';
      for (i = 0; i < 14; i++) c.drawImage(b, Math.cos(i * 0.449) * rim, Math.sin(i * 0.449) * rim); c.globalAlpha = 1;
      for (i = 0; i < 14; i++) c.drawImage(b, Math.cos(i * 0.449) * rim, Math.sin(i * 0.449) * rim);
      c.drawImage(a, 0, 0);
      if (look) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = look === 'dark' ? '#16304e' : 'rgba(14,44,84,.58)'; c.fillRect(0, 0, c.canvas.width, c.canvas.height); if (look === 'dark') { c.fillStyle = 'rgba(120,190,230,.10)'; c.fillRect(0, 0, c.canvas.width, c.canvas.height / 2); } }
    });
  }
  function shadow(size) { return unit('sh', size, function (c) { var g = c.createRadialGradient(0, 0, 10, 0, 0, 50); g.addColorStop(0, 'rgba(4,20,46,.5)'); g.addColorStop(1, 'rgba(4,20,46,0)'); c.fillStyle = g; c.fillRect(-50, -50, 100, 100); }); }
  function dull(c, dim) { if (dim) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(14,44,84,.58)'; c.fillRect(-60, -60, 120, 120); } }
  function clam(size, open, dim) { return unit('clam' + open + dim, size, function (c) { T.clam(c, open); dull(c, dim); }); }
  function clamBack(size, dim) { return unit('clamb' + dim, size, function (c) { T.clamBack(c); dull(c, dim); }); }
  function crab(size) { return unit('crab', size, T.crab); }
  function bubble(size) { return unit('bub', size, function (c) { K.disc(c, 0, 0, 40, 'rgba(255,255,255,.12)'); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.stroke(); O(c, -14, -16, 10, 6, 'rgba(255,255,255,.75)', -0.6); }); }
  function word(t, size, color) { return K.pic('w' + t + color + Math.round(size), size * (0.75 * t.length + 1), size * 1.5, function (c) { c.font = '900 ' + size + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; var x = size * (0.75 * t.length + 1) / 2, y = size * 0.75; c.lineJoin = 'round'; c.lineWidth = size * 0.26; c.strokeStyle = '#16304e'; c.strokeText(t, x, y); c.fillStyle = color; c.fillText(t, x, y); }); }

  // ---------- the five seas ----------
  var SEAS = [
    { top: '#5fe0e6', low: '#1479b8', sand: '#ffe2a6', sand2: '#e8b872', far: '#2f9fc9', deco: 'reef' },
    { top: '#8fe6b8', low: '#146a6e', sand: '#d9d58c', sand2: '#a8a45c', far: '#2f9488', deco: 'kelp' },
    { top: '#7fb4e8', low: '#25407f', sand: '#d8c4a0', sand2: '#a38a68', far: '#3f63a3', deco: 'wreck' },
    { top: '#d8f4ff', low: '#3f7fc4', sand: '#f2fbff', sand2: '#b4d8f0', far: '#8fc4e8', deco: 'ice' },
    { top: '#2f4fa0', low: '#0d1440', sand: '#4a4f94', sand2: '#2c2f68', far: '#232f70', deco: 'deep' }
  ];
  function rnd(i) { var a = Math.sin(i * 127.1 + 3.7) * 43758.5; return a - Math.floor(a); }
  function weed(c, x, y, h, color, w) { for (var i = -1; i < 2; i++) { var bend = i * w * 0.7; P(c, 'M' + (x + i * w * 0.4) + ' ' + y + ' C' + (x + bend - w) + ' ' + (y - h * 0.35) + ' ' + (x + bend + w) + ' ' + (y - h * 0.6) + ' ' + (x + bend * 1.4) + ' ' + (y - h * (1 - Math.abs(i) * 0.25)), null, color, w * 0.42); } }
  function coral(c, x, y, k, color, light) { c.save(); c.translate(x, y); c.scale(k, k); P(c, 'M0 0 V-34 M0 -14 C-20 -18 -22 -34 -20 -48 M0 -20 C18 -22 22 -40 18 -56 M-19 -34 C-32 -38 -32 -46 -32 -54 M19 -38 C30 -40 32 -48 32 -56 M0 -34 C-4 -50 4 -56 0 -68', null, color, 11); P(c, 'M-2 -4 V-30 M-20 -36 V-46 M18 -44 V-54', null, light, 3); c.restore(); }
  function rock(c, x, y, w, h, a, b) { P(c, 'M' + (x - w) + ' ' + y + ' C' + (x - w) + ' ' + (y - h * 0.8) + ' ' + (x - w * 0.4) + ' ' + (y - h) + ' ' + x + ' ' + (y - h * 0.92) + ' C' + (x + w * 0.6) + ' ' + (y - h * 0.95) + ' ' + (x + w) + ' ' + (y - h * 0.5) + ' ' + (x + w) + ' ' + y + 'Z', a); P(c, 'M' + (x - w * 0.7) + ' ' + (y - h * 0.5) + ' C' + (x - w * 0.5) + ' ' + (y - h * 0.8) + ' ' + (x - w * 0.2) + ' ' + (y - h * 0.86) + ' ' + x + ' ' + (y - h * 0.8), null, b, 5); }
  function sea(c, w, h, zone, floor) {
    var s = SEAS[zone], i, x;
    c.fillStyle = T.lin(c, 0, h, s.top, s.low); c.fillRect(0, 0, w, h);
    for (i = 0; i < 6; i++) { x = w * (i + 0.3) / 6; var g = c.createLinearGradient(0, 0, 0, h * 0.75); g.addColorStop(0, 'rgba(255,255,255,' + (zone === 4 ? 0.05 : 0.16) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 26 + i * 9, 0); c.lineTo(x + 26 + i * 9 - h * 0.22, h * 0.75); c.lineTo(x - h * 0.3 - 20, h * 0.75); c.fill(); }
    // far hills
    c.globalAlpha = 0.55; c.fillStyle = s.far; c.beginPath(); c.moveTo(0, h); for (x = 0; x <= w + 40; x += 40) c.lineTo(x, floor - 46 - rnd(x / 40 + zone * 9) * 70); c.lineTo(w, h); c.fill(); c.globalAlpha = 1;
    if (s.deco === 'wreck') { c.save(); c.translate(w * 0.5 + Math.min(240, w * 0.1), floor + 10); c.rotate(-0.14); c.globalAlpha = 0.8; P(c, 'M-170 0 C-160 -60 -150 -80 -190 -130 L-120 -96 L120 -96 L190 -140 C170 -60 150 -20 120 0Z', '#4a3550'); P(c, 'M-150 -30 H150 M-150 -60 H158', null, '#5f4664', 5); P(c, 'M-30 -96 V-270 M60 -96 V-230', null, '#4a3550', 11); P(c, 'M-24 -262 C20 -240 26 -200 18 -150 L-24 -160Z', '#8f86a8'); [-100, -50, 0, 50, 100].forEach(function (q) { K.disc(c, q, -44, 9, '#2a2140'); }); c.globalAlpha = 1; c.restore(); }
    if (s.deco === 'ice') for (i = 0; i < Math.ceil(w / 70); i++) P(c, 'M' + (i * 70 - 10) + ' 0 L' + (i * 70 + 26) + ' ' + (60 + rnd(i) * 110) + ' L' + (i * 70 + 64) + ' 0Z', i % 2 ? 'rgba(255,255,255,.55)' : 'rgba(210,240,255,.7)');
    c.fillStyle = T.lin(c, floor - 20, h, s.sand, s.sand2); c.beginPath(); c.moveTo(0, h); c.lineTo(0, floor); c.quadraticCurveTo(w * 0.25, floor - 22, w * 0.5, floor - 4); c.quadraticCurveTo(w * 0.8, floor + 16, w, floor - 10); c.lineTo(w, h); c.fill();
    c.fillStyle = 'rgba(255,255,255,.22)'; for (i = 0; i < 40; i++) O(c, rnd(i) * w, floor + 14 + rnd(i + 50) * (h - floor), 3 + rnd(i + 9) * 5, 1.6, i % 2 ? 'rgba(255,255,255,.2)' : 'rgba(80,40,0,.10)');
    var n = Math.max(2, Math.round(w / 190)), a = zone === 1 ? '#1f8a5a' : zone === 4 ? '#2f3f96' : '#2fae8a', e, side;
    for (i = 0; i <= n; i++) for (side = 0; side < 2; side++) {      // more towards the edges, so the pile stays clear
      e = i * 95 * (0.6 + rnd(i + side * 7) * 0.5) - 6; if (e > w * (w > 700 ? 0.36 : 0.13)) continue; x = side ? w - e : e; var y = floor + 6 + rnd(i * 3 + side) * 26;
      if (s.deco === 'reef') { if ((i + side) % 2) coral(c, x, y, 1.1, '#ff7f9c', '#ffc2d0'); else { weed(c, x, y, 110, a, 15); coral(c, x + (side ? -26 : 26), y + 12, 0.7, '#ffb03f', '#ffe0a0'); } }
      if (s.deco === 'kelp') { weed(c, x, y, h * (0.35 + rnd(i + side) * 0.3), i % 2 ? '#1f8a5a' : '#3fae5f', 20); }
      if (s.deco === 'wreck') { rock(c, x, y + 6, 44, 40, '#5f5378', '#8a7ca6'); weed(c, x + 10, y, 80, '#4f8a7a', 12); }
      if (s.deco === 'ice') { P(c, 'M' + (x - 34) + ' ' + y + ' L' + (x - 16) + ' ' + (y - 80 - rnd(i) * 50) + ' L' + (x + 6) + ' ' + y + 'Z', '#bfe6fb'); P(c, 'M' + (x - 8) + ' ' + y + ' L' + (x + 14) + ' ' + (y - 60) + ' L' + (x + 34) + ' ' + y + 'Z', '#e6f8ff'); }
      if (s.deco === 'deep') { rock(c, x, y + 8, 40, 46, '#1c2358', '#3f4a96'); [[-18, 40, '#7ff0ff'], [6, 62, '#ff8fe0'], [24, 34, '#c8ff8f']].forEach(function (m) { P(c, 'M' + (x + m[0]) + ' ' + (y - 20) + ' V' + (y - m[1]), null, m[2], 4); var gl = c.createRadialGradient(x + m[0], y - m[1], 0, x + m[0], y - m[1], 26); gl.addColorStop(0, m[2]); gl.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.45; c.fillStyle = gl; c.fillRect(x + m[0] - 26, y - m[1] - 26, 52, 52); c.globalAlpha = 1; O(c, x + m[0], y - m[1], 9, 6, m[2]); }); }
    }
    for (i = 0; i < 16; i++) { x = rnd(i + 20) * w; var by = rnd(i + 70) * floor, r = 2 + rnd(i + 5) * 5; c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, by, r, 0, 7); c.stroke(); }
  }

  // ---------- the octopus ----------
  // o: { x, y (middle of the head), k (size), hands: [{ x, y, sleep }], mood: 'calm' | 'happy' | 'worried' | 'panic', time, look: [x, y] }
  function arm(c, x0, y0, x1, y1, bend, w, color, rim) {
    var mx = (x0 + x1) / 2 + bend, my = Math.max(y0, y1) + Math.abs(x1 - x0) * 0.1 + w * 1.2;
    c.lineCap = 'round'; c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo(mx, my + w, x1 + (x1 > x0 ? w : -w) * 0.9, y1 + w * 3.4, x1, y1 + w * 0.5);
    c.strokeStyle = rim; c.lineWidth = w + 5; c.stroke(); c.strokeStyle = color; c.lineWidth = w; c.stroke();
    c.strokeStyle = '#ffd9cc'; c.lineWidth = w * 0.36; c.setLineDash([0.1, w * 0.72]); c.stroke(); c.setLineDash([]);
  }
  function octopus(c, o) {
    var k = o.k, t = o.time, i, n = o.hands.length, body = '#ff7a5c', dark = '#d94f3c', mood = o.mood, hop = mood === 'happy' ? Math.abs(Math.sin(t * 9)) * 8 * k : Math.sin(t * 2) * 2 * k, x = o.x, y = o.y - hop;
    // two legs that stay on the ground
    [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(x + s * 24 * k, y + 30 * k); c.bezierCurveTo(x + s * 60 * k, y + 74 * k, x + s * 92 * k, y + 40 * k + Math.sin(t * 2 + s) * 4, x + s * 104 * k, y + 72 * k); c.lineCap = 'round'; c.strokeStyle = dark; c.lineWidth = 19 * k; c.stroke(); c.strokeStyle = body; c.lineWidth = 14 * k; c.stroke(); });
    var order = []; for (i = 0; i < n; i++) order.push(i); order.sort(function (a, b) { return Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2); });
    order.forEach(function (j) { var h = o.hands[j], q = (j - (n - 1) / 2), wob = Math.sin(t * 2.2 + j * 1.3) * 5; arm(c, x + q * 12 * k, y + 22 * k, h.x, h.y, wob, 13 * k, h.sleep ? '#c98a9c' : body, h.sleep ? '#a06a80' : dark); });
    c.save(); c.translate(x, y); c.scale(k, k);
    put(c, head(mood), 0, -14, 1);
    var lx = Math.max(-4, Math.min(4, (o.look[0] - x) / 40)), ly = Math.max(-4, Math.min(4, (o.look[1] - y) / 60)), shut = mood !== 'happy' && (t % 4.2) < 0.13;
    [-1, 1].forEach(function (s) {
      if (mood === 'happy' || shut) { c.strokeStyle = T.INK; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(s * 21, shut ? -8 : 0, 10, shut ? 0.3 : 3.5, shut ? 2.84 : 5.9); c.stroke(); return; }
      K.disc(c, s * 21, -4, mood === 'panic' ? 18 : 15.5, '#fff'); K.disc(c, s * 21 + lx, -4 + ly, mood === 'panic' ? 6 : 9, T.INK); K.disc(c, s * 21 + lx - 3, -8 + ly, 3.2, '#fff');
    });
    c.restore();
  }
  function head(mood) {
    return K.pic('head' + mood, 150, 170, function (c) {
      c.translate(75, 99);
      P(c, 'M0 -92 C48 -92 62 -58 58 -28 C56 -8 60 14 52 30 C40 48 20 46 0 46 C-20 46 -40 48 -52 30 C-60 14 -56 -8 -58 -28 C-62 -58 -48 -92 0 -92Z', '#d94f3c'); P(c, 'M0 -88 C44 -88 58 -56 54 -28 C52 -8 56 12 48 27 C38 42 20 41 0 41 C-20 41 -38 42 -48 27 C-56 12 -52 -8 -54 -28 C-58 -56 -44 -88 0 -88Z', T.lin(c, -88, 41, '#ff9d7a', '#ff6f55'));
      O(c, -26, -58, 13, 18, 'rgba(255,255,255,.35)', 0.5); [[20, -66, 6], [32, -50, 4.5], [10, -52, 4]].forEach(function (s) { K.disc(c, s[0], s[1], s[2], '#e85a45'); });
      T.both(function (s) { O(c, s * 38, 24, 9, 6, '#ff9db0'); });
      if (mood === 'happy') { P(c, 'M-15 18 Q0 40 15 18Z', '#8c1f33'); P(c, 'M-8 27 Q0 34 8 27 Q0 22 -8 27Z', '#ff8fa0'); }
      else if (mood === 'worried') P(c, 'M-10 26 Q-5 20 0 25 Q5 30 10 24', null, T.INK, 4.4);
      else if (mood === 'panic') { O(c, 0, 26, 9, 11, '#8c1f33'); O(c, 0, 31, 6, 4, '#ff8fa0'); T.both(function (s) { P(c, 'M' + s * 52 + ' -40 q' + s * 9 + ' 14 0 17 q' + s * -9 + ' -3 0 -17Z', '#9fe6ff'); }); }
      else P(c, 'M-11 21 Q0 32 11 21', null, T.INK, 4.4);
      if (mood === 'worried' || mood === 'panic') T.both(function (s) { P(c, 'M' + s * 32 + ' -23 L' + s * 13 + ' -30', null, '#c4412f', 5); });
    }, 3);
  }
  root.Draw = { put: function (c, p, x, y, k, r) { put(c, p, x, y, k, r); }, thing: thing, shadow: shadow, clam: clam, clamBack: clamBack, crab: crab, bubble: bubble, word: word, sea: sea, octopus: octopus, SEAS: SEAS };
  // head() is made at three dots per pixel, so it needs its own size
  var plain = put; put = function (c, p, x, y, k, r) { if (p.pk3) plain(c, p, x, y, (k || 1) * 2 / 3, r); else plain(c, p, x, y, k, r); };
  var made = head; head = function (m) { var p = made(m); p.pk3 = true; return p; };
})(window);
