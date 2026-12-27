/* No Pop Intended: every picture, drawn in code. The places are painted small and blown up, so they look like the
 * soft background of a close-up photo; the bear, the guests and the things that poke are sharp. */
(function (root) {
  'use strict';
  var K = root.PlayKit, A = root.Art, INK = '#2b1f4d';
  // colours of the light in each place: from above, from below, glow (0-1), and the ones used on the page
  var LIGHT = {
    garden: { top: [1, 0.95, 0.8], low: [0.62, 0.95, 0.6], glow: [1, 0.85, 0.5] }, kitchen: { top: [1, 0.86, 0.66], low: [1, 0.62, 0.36], glow: [1, 0.6, 0.25] },
    cactus: { top: [1, 0.8, 0.85], low: [1, 0.72, 0.5], glow: [1, 0.55, 0.5] }, cat: { top: [0.75, 0.75, 1], low: [1, 0.7, 0.5], glow: [1, 0.75, 0.4] },
    rain: { top: [0.7, 0.85, 1], low: [0.6, 0.7, 0.95], glow: [0.5, 0.8, 1] }, fair: { top: [0.85, 0.7, 1], low: [1, 0.65, 0.85], glow: [1, 0.4, 0.8] },
    winter: { top: [0.7, 1, 0.92], low: [0.75, 0.85, 1], glow: [0.4, 1, 0.8] }, sky: { top: [0.95, 0.85, 1], low: [1, 0.85, 0.7], glow: [1, 0.75, 0.55] }
  };

  // ---------- the places ----------
  function layer(w, h, k, f) { var c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w * k)); c.height = Math.max(2, Math.round(h * k)); var q = c.getContext('2d'); q.scale(c.width / w, c.height / h); f(q); return c; }
  function fill(c, w, h, colors) { c.fillStyle = A.lin.apply(null, [c, 0, h].concat(colors)); c.fillRect(0, 0, w, h); }
  function light(c, x, y, r, color, a) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = a === undefined ? 1 : a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }
  // A lamp out of focus: a soft disc with a brighter edge.
  function bokeh(c, x, y, r, color, a) { c.globalAlpha = a * 0.55; A.D(c, x, y, r, color); c.globalAlpha = a; c.strokeStyle = color; c.lineWidth = Math.max(1, r * 0.09); c.beginPath(); c.arc(x, y, r * 0.95, 0, 6.2832); c.stroke(); c.globalAlpha = 1; }
  function hill(c, w, h, y, amp, waves, color, seed) { c.fillStyle = color; c.beginPath(); c.moveTo(0, h); for (var x = 0; x <= w; x += w / 40) c.lineTo(x, y + Math.sin(x / w * 6.28 * waves + seed) * amp + Math.sin(x / w * 17 + seed * 3) * amp * 0.3); c.lineTo(w, h); c.fill(); }
  function tree(c, x, y, s, a, b) { c.fillStyle = '#6b4a35'; c.fillRect(x - s * 0.06, y - s * 0.4, s * 0.12, s * 0.5); [[0, -0.75, 0.42], [-0.3, -0.55, 0.32], [0.3, -0.55, 0.32]].forEach(function (q) { A.D(c, x + q[0] * s, y + q[1] * s, q[2] * s, a); }); A.D(c, x - s * 0.12, y - s * 0.88, s * 0.24, b); }
  function pine(c, x, y, s, a, b) { for (var i = 0; i < 4; i++) { var t = y - s + i * s * 0.2, r = s * (0.16 + i * 0.09); c.fillStyle = a; c.beginPath(); c.moveTo(x, t); c.lineTo(x + r, t + s * 0.36); c.lineTo(x - r, t + s * 0.36); c.fill(); c.fillStyle = b; c.beginPath(); c.moveTo(x, t); c.lineTo(x + r * 0.62, t + s * 0.2); c.lineTo(x - r * 0.62, t + s * 0.2); c.fill(); } }
  function bush(c, x, y, r, color) { for (var i = 0; i < 6; i++) A.D(c, x + (i - 2.5) * r * 0.42, y - Math.sin((i + 0.5) / 6 * 3.14) * r * 0.5, r * 0.45, color); }
  function flower(c, x, y, r, color, mid) { for (var i = 0; i < 6; i++) A.D(c, x + Math.cos(i * 1.047) * r * 0.6, y + Math.sin(i * 1.047) * r * 0.6, r * 0.42, color); A.D(c, x, y, r * 0.36, mid || '#ffd84a'); }
  function string(c, x0, y0, x1, y1, sag, n, f) { c.strokeStyle = 'rgba(60,40,60,.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1); c.stroke(); for (var i = 0; i < n; i++) { var t = (i + 0.5) / n; f((1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * (x0 + x1) / 2 + t * t * x1, (1 - t) * (1 - t) * y0 + 2 * t * (1 - t) * ((y0 + y1) / 2 + sag * 2) + t * t * y1, i); } }
  function cactus(c, x, y, s, pot, green, dark) {
    c.lineCap = 'round'; c.strokeStyle = green; c.lineWidth = s * 0.26; c.beginPath(); c.moveTo(x, y - s * 0.3); c.lineTo(x, y - s * 1.05); c.stroke(); c.lineWidth = s * 0.14; c.beginPath(); c.moveTo(x, y - s * 0.55); c.lineTo(x - s * 0.3, y - s * 0.55); c.lineTo(x - s * 0.3, y - s * 0.82); c.moveTo(x, y - s * 0.68); c.lineTo(x + s * 0.3, y - s * 0.68); c.lineTo(x + s * 0.3, y - s * 0.95); c.stroke();
    c.strokeStyle = dark; c.lineWidth = s * 0.025; [-0.06, 0.06].forEach(function (d) { c.beginPath(); c.moveTo(x + d * s, y - s * 0.35); c.lineTo(x + d * s, y - s * 1.08); c.stroke(); }); flower(c, x, y - s * 1.2, s * 0.12, '#ff6f9c');
    A.P(c, 'M' + (x - s * 0.26) + ' ' + (y - s * 0.34) + ' h' + s * 0.52 + ' l' + -s * 0.07 + ' ' + s * 0.36 + ' h' + -s * 0.38 + 'Z', pot); A.R(c, x - s * 0.3, y - s * 0.42, s * 0.6, s * 0.12, s * 0.03, pot);
  }
  var SCENE = {
    garden: {
      far: function (c, w, h, u) { fill(c, w, h, ['#4fa8e0', '#9ad8ee', '#ffe9b8', '#ffd190']); light(c, w * 0.76, h * 0.2, u * 0.75, '#fff3c0'); A.D(c, w * 0.76, h * 0.2, u * 0.09, '#fffbe6'); [[0.2, 0.14, 1], [0.5, 0.25, 0.7], [0.92, 0.34, 0.8]].forEach(function (q) { bush(c, w * q[0], h * q[1], u * 0.13 * q[2], 'rgba(255,255,255,.85)'); }); hill(c, w, h, h * 0.56, h * 0.03, 1.4, '#a8d483', 1); hill(c, w, h, h * 0.63, h * 0.025, 1, '#7cc06a', 3); },
      mid: function (c, w, h, u) {
        tree(c, w * 0.09, h * 0.72, u * 0.62, '#4f9e58', '#7cc774'); tree(c, w * 0.93, h * 0.7, u * 0.54, '#5aaa5f', '#8ed081'); fillLow(c, w, h, h * 0.7, '#6cbf5c', '#3f8f4e');
        A.R(c, w * 0.3, h * 0.735, w * 0.4, h * 0.03, 8, '#fff'); for (var i = 0; i < 7; i++) { A.D(c, w * (0.33 + i * 0.057), h * 0.765, w * 0.03, i % 2 ? '#ff8fa8' : '#fff'); } A.R(c, w * 0.45, h * 0.655, w * 0.1, h * 0.08, 6, '#ffb3c9'); A.R(c, w * 0.465, h * 0.62, w * 0.07, h * 0.04, 5, '#fff3dc'); [0.48, 0.5, 0.52].forEach(function (x) { c.fillStyle = '#5ac8fa'; c.fillRect(w * x - 1.5, h * 0.595, 3, h * 0.026); A.D(c, w * x, h * 0.59, 4, '#ffcf4a'); });
        string(c, 0, h * 0.13, w, h * 0.1, h * 0.05, 11, function (x, y, i) { c.fillStyle = ['#ff6b7f', '#ffcf4a', '#5ac8fa', '#8be08b'][i % 4]; c.beginPath(); c.moveTo(x - u * 0.03, y); c.lineTo(x + u * 0.03, y); c.lineTo(x, y + u * 0.075); c.fill(); });
        [[0.14, 0.45, '#ff6b7f'], [0.2, 0.4, '#5ac8fa'], [0.85, 0.42, '#ffcf4a']].forEach(function (b) { c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(w * b[0], h * b[1]); c.lineTo(w * b[0] + 8, h * 0.68); c.stroke(); A.O(c, w * b[0], h * b[1], u * 0.055, u * 0.07, b[2]); });
      },
      front: function (c, w, h, u) { for (var i = 0; i < 16; i++) flower(c, w * (i + 0.5) / 16 + (A.rnd(i) - 0.5) * 30, h * (0.93 + 0.07 * A.rnd(i + 3)), u * (0.05 + 0.04 * A.rnd(i + 8)), ['#ff8fb0', '#fff', '#c9a0ff', '#ffb45e'][i % 4]); }, dots: ['#fff3b0', '#ffffff', '#ffe08a'], n: 12
    },
    kitchen: {
      far: function (c, w, h, u) {
        fill(c, w, h, ['#ffd9a3', '#ffc184', '#f79a62']); var s = u * 0.12, x, y; for (y = 0; y < h * 0.7; y += s) for (x = 0; x < w; x += s) { c.fillStyle = (x / s + y / s | 0) % 3 ? '#ffe5bf' : '#ffd6a0'; c.fillRect(x + 2, y + 2, s - 4, s - 4); }
        A.R(c, w * 0.08, h * 0.12, w * 0.3, h * 0.27, 12, '#fff8ea'); A.R(c, w * 0.1, h * 0.135, w * 0.26, h * 0.24, 8, '#8fd3f5'); A.D(c, w * 0.3, h * 0.2, u * 0.05, '#fff6c8'); c.fillStyle = '#fff8ea'; c.fillRect(w * 0.225, h * 0.13, w * 0.012, h * 0.25); light(c, w * 0.23, h * 0.25, u * 0.6, 'rgba(255,250,220,.8)');
      },
      mid: function (c, w, h, u) {
        c.fillStyle = '#8c4a34'; c.fillRect(w * 0.44, h * 0.1, w * 0.56, h * 0.02); [['#d9563f', 0.52, 0.09], ['#3f9d8c', 0.68, 0.075], ['#f2b13d', 0.84, 0.085]].forEach(function (p) { c.strokeStyle = '#6b3a2c'; c.lineWidth = u * 0.014; c.beginPath(); c.moveTo(w * p[1], h * 0.11); c.lineTo(w * p[1], h * 0.19); c.stroke(); A.D(c, w * p[1], h * 0.19 + u * p[2], u * p[2], p[0]); A.D(c, w * p[1], h * 0.19 + u * p[2], u * p[2] * 0.72, 'rgba(255,255,255,.22)'); });
        fillLow(c, w, h, h * 0.76, '#c96a45', '#7e3428'); A.R(c, 0, h * 0.73, w, h * 0.04, 0, '#ffefd8'); A.R(c, w * 0.52, h * 0.79, w * 0.42, h * 0.3, 14, '#54303b'); A.R(c, w * 0.57, h * 0.84, w * 0.32, h * 0.12, 12, '#ff9b3d'); light(c, w * 0.73, h * 0.88, u * 0.6, '#ff9b3d', 0.9);
        A.R(c, w * 0.58, h * 0.62, w * 0.3, h * 0.11, 16, '#e3503f'); A.R(c, w * 0.56, h * 0.605, w * 0.34, h * 0.025, 8, '#ff7b63'); A.D(c, w * 0.73, h * 0.6, u * 0.022, '#ffcf4a'); [0.62, 0.7, 0.78, 0.85].forEach(function (x) { A.P(c, 'M' + w * x + ' ' + h * 0.752 + ' q' + -u * 0.03 + ' ' + -u * 0.02 + ' 0 ' + -u * 0.05 + ' q' + u * 0.03 + ' ' + u * 0.03 + ' 0 ' + u * 0.05, '#5ab7ff'); });
        [0.1, 0.17, 0.24].forEach(function (x, i) { A.R(c, w * x, h * (0.63 + i * 0.02), w * 0.055, h * (0.1 - i * 0.02), 8, ['#fff', '#ffe08a', '#a8dcc4'][i]); });
      },
      front: function (c, w, h, u) { [0.04, 0.13, 0.25].forEach(function (x, i) { A.D(c, w * x, h * (0.98 - i * 0.012), u * 0.11, ['#e8433a', '#f0584a', '#ff7a55'][i]); A.D(c, w * x - u * 0.03, h * 0.95, u * 0.02, '#fff'); }); }, dots: ['#fff0c0', '#ffb765', '#ffd98f'], n: 14
    },
    cactus: {
      far: function (c, w, h, u) { fill(c, w, h, ['#ff9fae', '#ffb99a', '#ffdca8']); A.R(c, w * 0.12, h * 0.07, w * 0.76, h * 0.63, 20, '#fff3e4'); c.save(); K.box(c, w * 0.15, h * 0.09, w * 0.7, h * 0.59, 12); c.clip(); fill(c, w, h * 0.72, ['#5b8fe0', '#a7b8f2', '#ffc2b0', '#ffe2a0']); A.D(c, w * 0.62, h * 0.47, u * 0.13, '#fff4c9'); light(c, w * 0.62, h * 0.47, u * 0.5, '#ffe9a0'); hill(c, w, h, h * 0.58, h * 0.03, 1.3, '#d9826f', 2); hill(c, w, h, h * 0.63, h * 0.02, 2, '#b8605f', 4); c.restore(); c.fillStyle = '#fff3e4'; c.fillRect(w * 0.49, h * 0.08, w * 0.02, h * 0.6); c.fillRect(w * 0.13, h * 0.33, w * 0.74, h * 0.014); },
      mid: function (c, w, h, u) { [[0, 1], [1, -1]].forEach(function (s) { c.fillStyle = '#f0647e'; c.beginPath(); c.moveTo(w * s[0], 0); c.lineTo(w * s[0] + s[1] * w * 0.24, 0); c.quadraticCurveTo(w * s[0] + s[1] * w * 0.2, h * 0.4, w * s[0] + s[1] * w * 0.05, h * 0.62); c.lineTo(w * s[0], h * 0.62); c.fill(); }); fillLow(c, w, h, h * 0.8, '#fff1dc', '#e8b78f'); [[0.07, 0.4, '#d9694a', '#4fa866'], [0.25, 0.27, '#5a8fd0', '#6cbf74'], [0.42, 0.2, '#ffcf4a', '#3f9a6a'], [0.62, 0.24, '#d9694a', '#5fb56a'], [0.79, 0.3, '#8a6fd0', '#4aa070'], [0.95, 0.42, '#e8804a', '#58ae62']].forEach(function (q) { cactus(c, w * q[0], h * 0.83, u * q[1] * 1.15, q[2], q[3], 'rgba(20,80,60,.5)'); }); },
      front: function (c, w, h, u) { cactus(c, w * 0.02, h * 1.12, u * 0.6, '#c9563c', '#37895a', 'rgba(10,60,50,.5)'); cactus(c, w * 0.99, h * 1.14, u * 0.55, '#c9563c', '#37895a', 'rgba(10,60,50,.5)'); }, dots: ['#ffe9c0', '#ffc0c8', '#fff'], n: 10
    },
    cat: {
      far: function (c, w, h, u) { fill(c, w, h, ['#3a2f6b', '#57448c', '#8a5a94']); for (var i = 0; i < 9; i++) { c.fillStyle = 'rgba(255,255,255,.035)'; c.fillRect(w * i / 9, 0, w / 18, h * 0.75); } A.R(c, w * 0.08, h * 0.12, w * 0.24, h * 0.2, 8, '#d9a05a'); A.R(c, w * 0.1, h * 0.135, w * 0.2, h * 0.17, 5, '#7fc4c9'); A.D(c, w * 0.24, h * 0.18, u * 0.03, '#fff0b8'); light(c, w * 0.83, h * 0.3, u * 0.95, '#ffcc7a', 0.95); },
      mid: function (c, w, h, u) {
        c.fillStyle = '#5a3a4f'; c.fillRect(w * 0.83 - 4, h * 0.3, 8, h * 0.5); c.fillStyle = '#ffdf9a'; c.beginPath(); c.moveTo(w * 0.77, h * 0.2); c.lineTo(w * 0.89, h * 0.2); c.lineTo(w * 0.95, h * 0.33); c.lineTo(w * 0.71, h * 0.33); c.fill();
        fillLow(c, w, h, h * 0.86, '#7a4a78', '#3d2857'); A.R(c, w * 0.02, h * 0.58, w * 0.78, h * 0.26, 40, '#2f9a94'); A.R(c, -w * 0.02, h * 0.66, w * 0.14, h * 0.2, 26, '#38aca4'); A.R(c, w * 0.7, h * 0.66, w * 0.14, h * 0.2, 26, '#38aca4'); A.R(c, w * 0.1, h * 0.72, w * 0.62, h * 0.1, 22, '#45beb4'); A.R(c, w * 0.12, h * 0.62, u * 0.18, u * 0.18, 16, '#ffb84a');
      },
      // the cat looks over the lower edge
      peek: function (c, w, h, u) { var x = w * 0.4, y = h * 0.97, s = u * 0.25, F = '#33284a'; c.strokeStyle = F; c.lineWidth = s * 0.3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + s * 1.9, h * 1.05); c.bezierCurveTo(x + s * 2.6, h * 0.97, x + s * 1.7, h * 0.9, x + s * 2.1, h * 0.83); c.stroke(); A.O(c, x, y + s * 0.15, s * 1.15, s * 0.95, F); A.both(function (d) { c.fillStyle = F; c.beginPath(); c.moveTo(x + d * s * 1.08, y); c.lineTo(x + d * s * 0.98, y - s * 1.3); c.lineTo(x + d * s * 0.2, y - s * 0.72); c.fill(); c.fillStyle = '#ff9ab5'; c.beginPath(); c.moveTo(x + d * s * 0.9, y - s * 0.5); c.lineTo(x + d * s * 0.88, y - s * 1.02); c.lineTo(x + d * s * 0.5, y - s * 0.72); c.fill(); A.O(c, x + d * s * 0.46, y - s * 0.12, s * 0.28, s * 0.32, '#d4ff70'); A.O(c, x + d * s * 0.42, y - s * 0.17, s * 0.15, s * 0.25, '#171022'); A.D(c, x + d * s * 0.42 + s * 0.06, y - s * 0.27, s * 0.06, '#fff'); }); A.P(c, 'M' + (x - s * 0.1) + ' ' + (y + s * 0.2) + ' h' + s * 0.2 + ' l' + -s * 0.1 + ' ' + s * 0.11 + 'Z', '#ff9ab5'); },
      front: function (c, w, h, u) { [[0.08, '#ff7f8f'], [0.9, '#ffb84a']].forEach(function (q) { var x = w * q[0], y = h * 0.97, r = u * 0.13; A.D(c, x, y, r, q[1]); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 3; for (var i = -3; i < 4; i++) { c.beginPath(); c.ellipse(x, y, r * 0.95, r * 0.28 * Math.abs(i) + 1, 0.6, i > 0 ? 0 : 3.14, i > 0 ? 3.14 : 6.28); c.stroke(); } }); }, dots: ['#ffd98f', '#ffb765', '#ffe9c0'], n: 14
    },
    rain: {
      far: function (c, w, h, u) { fill(c, w, h, ['#26365e', '#3f5a86', '#6d86a8', '#53698f']); for (var i = 0; i < 10; i++) { var x = w * i / 10, t = h * (0.18 + 0.2 * A.rnd(i + 2)); c.fillStyle = i % 2 ? '#33476f' : '#2b3c62'; c.fillRect(x, t, w / 10 + 2, h); for (var y = t + 16; y < h * 0.66; y += u * 0.075) for (var k = 0; k < 2; k++) if (A.rnd(i * 31 + y + k) > 0.42) { c.fillStyle = A.rnd(y + i) > 0.4 ? '#ffd98a' : '#9fd4f5'; c.fillRect(x + w * (0.02 + k * 0.042), y, w * 0.022, u * 0.038); } } },
      mid: function (c, w, h, u) {
        fillLow(c, w, h, h * 0.72, '#40557d', '#1f2c4e'); [[0.12, '#ff7a6b'], [0.36, '#ffd98a'], [0.62, '#6be0d0'], [0.88, '#ff9ad1']].forEach(function (q, i) { light(c, w * q[0], h * 0.4, u * 0.36, q[1], 0.8); A.R(c, w * q[0] - u * 0.09, h * 0.38, u * 0.18, u * 0.075, 8, q[1]); c.globalAlpha = 0.45; c.fillStyle = A.lin(c, h * 0.74, h, q[1], 'rgba(0,0,0,0)'); c.fillRect(w * q[0] - u * 0.05, h * 0.74, u * 0.1, h * 0.26); c.globalAlpha = 1; });
        [[0.22, '#ffcf4a', 1], [0.48, '#e8505f', 0.85], [0.76, '#5ab7ff', 1.1]].forEach(function (q) { var x = w * q[0], y = h * 0.66, s = u * 0.16 * q[2]; A.R(c, x - s * 0.22, y, s * 0.44, s * 0.95, 10, '#26304f'); c.fillStyle = q[1]; c.beginPath(); c.arc(x, y, s * 0.75, 3.14, 0); c.fill(); [-0.5, 0, 0.5].forEach(function (d) { A.D(c, x + d * s, y, s * 0.25, q[1]); }); });
      },
      front: function (c, w, h, u) { for (var i = 0; i < 5; i++) { c.strokeStyle = 'rgba(190,225,255,.35)'; c.lineWidth = 4; c.beginPath(); c.ellipse(w * (0.1 + i * 0.2), h * (0.9 + 0.05 * (i % 2)), u * 0.13, u * 0.03, 0, 0, 6.3); c.stroke(); } }, dots: ['#ffd98a', '#ff9a8a', '#8fe0ff', '#ff9ad1'], n: 24
    },
    fair: {
      far: function (c, w, h, u) { fill(c, w, h, ['#1d1450', '#4a2080', '#a03a8f', '#ff7a7a']); for (var i = 0; i < 60; i++) A.D(c, A.rnd(i) * w, A.rnd(i + 70) * h * 0.4, 1.6, '#fff'); var x = w * 0.7, y = h * 0.36, r = u * 0.33; c.strokeStyle = '#ffd1f0'; c.lineWidth = u * 0.014; c.beginPath(); c.arc(x, y, r, 0, 6.3); c.stroke(); c.lineWidth = u * 0.007; for (i = 0; i < 12; i++) { var a = i * 0.5236; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); } c.lineWidth = u * 0.018; c.beginPath(); c.moveTo(x - r * 0.6, h * 0.75); c.lineTo(x, y); c.lineTo(x + r * 0.6, h * 0.75); c.stroke(); for (i = 0; i < 12; i++) { a = i * 0.5236; light(c, x + Math.cos(a) * r, y + Math.sin(a) * r, u * 0.1, ['#ffe27a', '#7ff0ff', '#ff8fd0'][i % 3]); A.D(c, x + Math.cos(a) * r, y + Math.sin(a) * r, u * 0.034, ['#ffe27a', '#7ff0ff', '#ff8fd0'][i % 3]); } },
      mid: function (c, w, h, u) {
        fillLow(c, w, h, h * 0.8, '#5a2a78', '#2a1450'); [[0.16, 0.36, '#ff5d7d'], [0.52, 0.25, '#ffb03d'], [0.9, 0.32, '#4ac0e8']].forEach(function (q) { var x = w * q[0], s = u * q[1], y = h * 0.82, i; for (i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#fff4e4' : q[2]; c.beginPath(); c.moveTo(x, y - s * 1.25); c.lineTo(x + s * (i / 3 - 1), y - s * 0.62); c.lineTo(x + s * ((i + 1) / 3 - 1), y - s * 0.62); c.fill(); c.fillRect(x + s * 0.86 * (i / 3 - 1), y - s * 0.62, s * 0.29, s * 0.64); } c.fillStyle = q[2]; c.beginPath(); c.moveTo(x, y - s * 1.45); c.lineTo(x + s * 0.24, y - s * 1.37); c.lineTo(x, y - s * 1.28); c.fill(); });
        string(c, 0, h * 0.1, w * 0.55, h * 0.16, h * 0.05, 9, function (x, y, i) { light(c, x, y + 6, u * 0.07, '#ffe9a0'); A.D(c, x, y + 6, u * 0.017, '#fffbe0'); });
      },
      front: function () { /* only lights */ }, dots: ['#ff7ad0', '#ffe27a', '#7ff0ff', '#b98aff', '#ff9a6b'], n: 30
    },
    winter: {
      far: function (c, w, h, u) {
        fill(c, w, h, ['#071238', '#123062', '#2a5f86', '#7fb8c9']); for (var i = 0; i < 90; i++) A.D(c, A.rnd(i) * w, A.rnd(i + 70) * h * 0.55, 0.8 + A.rnd(i + 9) * 1.4, '#fff');
        [['#5effc0', 0.17, 0.5], ['#59d8ff', 0.25, 0.4], ['#b27aff', 0.1, 0.35]].forEach(function (q, k) { for (var x = 0; x < w; x += w / 90) { var y = h * (q[1] + 0.05 * Math.sin(x / w * 7 + k * 2) + 0.02 * Math.sin(x / w * 19 + k)), l = h * (0.2 + 0.06 * Math.sin(x / w * 31 + k)); c.fillStyle = A.lin(c, y - l, y + 10, 'rgba(0,0,0,0)', q[0], 'rgba(0,0,0,0)'); c.globalAlpha = q[2]; c.fillRect(x, y - l, w / 90 + 1, l + 10); } }); c.globalAlpha = 1; A.D(c, w * 0.16, h * 0.13, u * 0.06, '#fdfbe8'); light(c, w * 0.16, h * 0.13, u * 0.3, 'rgba(255,255,230,.6)'); hill(c, w, h, h * 0.62, h * 0.05, 1.2, '#9cc8dc', 2);
      },
      mid: function (c, w, h, u) { [0.04, 0.15, 0.27, 0.7, 0.83, 0.95].forEach(function (x, i) { pine(c, w * x, h * 0.76 + (i % 2) * h * 0.03, u * (0.42 + 0.12 * (i % 3)), '#1d4a5c', '#e8f6ff'); }); fillLow(c, w, h, h * 0.8, '#e4f2fb', '#9fc0e0'); var x = w * 0.5, y = h * 0.81, s = u * 0.2; light(c, x, y - s * 0.2, u * 0.45, '#ffc46b', 0.8); A.R(c, x - s * 0.7, y - s * 0.62, s * 1.4, s * 0.7, 4, '#7a4436'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - s * 0.95, y - s * 0.55); c.lineTo(x, y - s * 1.3); c.lineTo(x + s * 0.95, y - s * 0.55); c.fill(); A.R(c, x - s * 0.42, y - s * 0.4, s * 0.3, s * 0.28, 3, '#ffd76b'); A.R(c, x + s * 0.12, y - s * 0.4, s * 0.3, s * 0.28, 3, '#ffd76b'); },
      front: function (c, w, h, u) { hill(c, w, h, h * 0.95, h * 0.015, 1.5, '#fff', 5); }, dots: ['#d9f4ff', '#fff', '#ffe0a0'], n: 14
    },
    sky: {
      far: function (c, w, h, u) { fill(c, w, h, ['#1f2a78', '#6a5ac0', '#ff9ab0', '#ffd9a0', '#ffe9c8']); for (var i = 0; i < 50; i++) { c.globalAlpha = 1 - A.rnd(i + 70); A.D(c, A.rnd(i) * w, A.rnd(i + 70) * h * 0.35, 1.5, '#fff'); } c.globalAlpha = 1; light(c, w * 0.5, h * 0.62, u * 1.1, '#ffe7a0'); A.D(c, w * 0.5, h * 0.62, u * 0.17, '#fffbe0'); },
      mid: function (c, w, h, u) { [[0.66, '#ffc9b8', 0.2], [0.74, '#ffb0bd', 0.25], [0.83, '#e8a0cf', 0.3]].forEach(function (q, k) { for (var i = -1; i < 9; i++) bush(c, w * (i / 8 + 0.06 * (k % 2)), h * (q[0] + 0.03 * A.rnd(i + 5 + k * 9)), u * q[2], q[1]); c.fillStyle = q[1]; c.fillRect(0, h * (q[0] + 0.02), w, h); }); [[0.18, 0.3, 0.9], [0.84, 0.22, 0.7]].forEach(function (q) { bush(c, w * q[0], h * q[1], u * 0.16 * q[2], 'rgba(255,235,240,.8)'); }); },
      front: function (c, w, h, u) { for (var i = -1; i < 6; i++) bush(c, w * (i / 5), h * (0.99 + 0.02 * A.rnd(i + 5)), u * 0.3, '#fff3f2'); }, dots: ['#fff', '#ffe0c0', '#ffc8e0'], n: 12
    }
  };
  function fillLow(c, w, h, y, a, b) { c.fillStyle = A.lin(c, y, h, a, b); c.fillRect(0, y, w, h - y); }
  // One place as a picture a bit wider than the screen, so it can slide behind the bubble.
  function scene(id, w, h) {
    return K.pic('scene' + id, w, h, function (c) {
      var s = SCENE[id], u = Math.min(w, h), i, r; c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      function lay(k, f) { var one = layer(w, h, k * 2, function (q) { f(q, w, h, u); }), two = layer(w, h, k, function (q) { q.imageSmoothingQuality = 'high'; q.drawImage(one, 0, 0, w, h); }); c.drawImage(two, 0, 0, w, h); }
      var k = Math.min(0.2, 90 / u); lay(k, s.far); lay(k * 1.35, s.mid); lay(k * 0.55, s.front); if (s.peek) lay(k * 2.6, s.peek);
      for (i = 0; i < s.n; i++) { r = u * (0.018 + 0.05 * A.rnd(i + 21)); bokeh(c, A.rnd(i + 1) * w, h * (0.05 + 0.9 * A.rnd(i + 41)), r, s.dots[i % s.dots.length], 0.16 + 0.26 * A.rnd(i + 61)); }
      var g = c.createRadialGradient(w / 2, h * 0.46, u * 0.35, w / 2, h * 0.46, Math.hypot(w, h) * 0.6); g.addColorStop(0, 'rgba(20,8,50,0)'); g.addColorStop(1, 'rgba(20,8,50,.5)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    }, Math.min(1, 1100 / Math.max(w, h)));
  }
  // Small things in the air of a place: i is which one, t the time.
  function air(c, id, w, h, t, calm) {
    var i, x, y, n; if (calm) t *= 0.25;
    if (id === 'rain') { c.strokeStyle = 'rgba(205,230,255,.42)'; c.lineWidth = 1.6; c.beginPath(); for (i = 0; i < 60; i++) { x = (A.rnd(i) * 1.2 * w - t * 60) % (w * 1.2); if (x < 0) x += w * 1.2; y = (A.rnd(i + 90) * h + t * (620 + 260 * A.rnd(i + 5))) % (h + 40) - 20; c.moveTo(x, y); c.lineTo(x - 3, y + 17); } c.stroke(); return; }
    n = { winter: 46, fair: 24, garden: 14, sky: 16, cat: 14, kitchen: 12, cactus: 12 }[id];
    for (i = 0; i < n; i++) {
      var s = 0.5 + A.rnd(i + 7), up = id === 'garden' || id === 'kitchen' || id === 'cat' || id === 'cactus' ? -1 : 1, v = (id === 'winter' ? 46 : id === 'fair' ? 70 : 15) * s; x = (A.rnd(i) * w + Math.sin(t * 0.6 * s + i) * 26 + t * (id === 'fair' ? 46 : id === 'sky' ? 24 : 5)) % (w + 30) - 10; y = (A.rnd(i + 90) * h + up * t * v) % (h + 30); if (y < 0) y += h + 30; y -= 15;
      if (id === 'fair') { c.save(); c.translate(x, y); c.rotate(t * 2 * s + i); c.scale(1, Math.sin(t * 4 * s + i)); c.fillStyle = ['#ff7ad0', '#ffe27a', '#7ff0ff', '#9aff9a'][i % 4]; c.fillRect(-4, -3, 8, 6); c.restore(); }
      else if (id === 'winter') { c.globalAlpha = 0.5 + 0.4 * A.rnd(i + 3); A.D(c, x, y, 1.4 + 2.6 * A.rnd(i + 31), '#fff'); }
      else { c.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 0.9 + i * 1.7)); A.D(c, x, y, 1.2 + 1.8 * A.rnd(i + 31), id === 'kitchen' ? '#ffe9c0' : '#fffbe0'); }
    }
    c.globalAlpha = 1;
  }

  // ---------- the bear ----------
  var COATS = [['#ffb48f', '#f2866f', '#ffd9bf', '#ffd23f'], ['#9fe3c4', '#5fbf9a', '#d5f7e6', '#ff8fb0'], ['#c9b2ff', '#9a7fe6', '#e8deff', '#7fe0ff'], ['#ffe08a', '#e8b13f', '#fff3c9', '#ff7a6b']];
  // s: size, about its length. o: { look, dir, turn, walk (a phase, or null), load 0-1, mood, pour, sleep }
  function bear(c, x, y, s, o) {
    var q = COATS[(o.look || 0) % COATS.length], k = s / 100, w = o.walk, i, step = function (n) { return w === null || w === undefined ? 0 : Math.sin(w + n * 1.7); }, bob = w === null || w === undefined ? 0 : Math.abs(Math.sin(w)) * 3;
    c.save(); c.translate(x, y); c.rotate(o.turn || 0); c.scale(k * (o.dir < 0 ? -1 : 1), k); c.lineJoin = c.lineCap = 'round';
    function leg(px, n, color, back) { var a = step(n) * 8, l = Math.max(0, step(n + 1)) * 5; c.strokeStyle = INK; c.lineWidth = 19; c.beginPath(); c.moveTo(px, 12); c.lineTo(px + a, (back ? 25 : 30) - l); c.stroke(); c.strokeStyle = color; c.lineWidth = 12; c.stroke(); }
    [-30, -10, 10, 28].forEach(function (p, n) { leg(p + 5, n + 2.2, q[1], true); });
    c.translate(0, -bob);
    // the body: a row of soft bulges with one rim round them
    var B = [[-37, -1, 18], [-20, -7, 24], [2, -9, 26], [24, -8, 24], [41, -7, 20]];
    c.fillStyle = INK; B.forEach(function (b, n) { c.beginPath(); c.arc(b[0], b[1] + step(n) * 1, b[2] + 4, 0, 6.3); c.fill(); }); A.R(c, 51, -9, 18, 18, 8, INK);
    c.fillStyle = A.lin(c, -36, 18, q[2], q[0], q[1]); B.forEach(function (b, n) { c.beginPath(); c.arc(b[0], b[1] + step(n) * 1, b[2], 0, 6.3); c.fill(); });
    c.strokeStyle = q[1]; c.lineWidth = 2.5; c.globalAlpha = 0.6; [[-29, 15], [-9, 19], [13, 19]].forEach(function (b) { c.beginPath(); c.arc(b[0] - 9, -6, b[1], -0.75, 0.75); c.stroke(); }); c.globalAlpha = 1;
    c.translate(0, bob); [-28, -8, 12, 30].forEach(function (p, n) { leg(p, n, q[0]); }); c.translate(0, -bob);
    // snout, cheek, eye
    A.R(c, 54, -6, 12, 12, 6, q[2]); A.O(c, 65, 0, 3.6, 4.6, '#a5485a'); A.D(c, 38, 3, 6, 'rgba(255,90,120,.45)');
    if (o.mood === 'zz') { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(46, -13, 6, 0.3, 2.8); c.stroke(); }
    else if (o.mood === 'joy') { c.strokeStyle = INK; c.lineWidth = 3.4; c.beginPath(); c.arc(46, -10, 6.5, 3.4, 6); c.stroke(); }
    else { var e = o.mood === 'eek' ? 9.5 : 7.8, shut = o.blink ? 0.12 : 1; A.O(c, 46, -13, e, e * 1.1 * shut, '#fff'); c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.ellipse(46, -13, e, e * 1.1 * shut, 0, 0, 6.3); c.stroke(); if (!o.blink) { A.D(c, 48, -13, o.mood === 'eek' ? 3 : 4.6, INK); A.D(c, 49.5, -15, 1.7, '#fff'); } }
    // shower cap
    c.save(); c.translate(32, -26); c.rotate(0.16); A.P(c, 'M-21 5 C-28 -26 22 -32 22 3 Q0 -6 -21 5Z', q[3], INK, 4); [[-9, -9], [3, -15], [11, -5], [-1, -5]].forEach(function (d) { A.D(c, d[0], d[1], 2.7, '#fff'); }); c.strokeStyle = INK; c.lineWidth = 8; c.beginPath(); c.moveTo(-21, 5); c.quadraticCurveTo(0, -5, 23, 4); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 3.4; c.stroke(); c.restore();
    // the bottle on its back shows how much soap it carries
    c.save(); c.translate(-13, -45); c.rotate(-0.14 + (o.pour ? 0.55 : 0)); A.R(c, -17, -21, 34, 40, 12, INK); A.R(c, -13, -17, 26, 32, 9, '#e8fbff'); if (o.load > 0.02) { var hh = 32 * Math.min(1, o.load); c.save(); K.box(c, -13, -17, 26, 32, 9); c.clip(); c.fillStyle = A.lin(c, -17, 15, '#7ff0e0', '#6aa8ff', '#c98aff'); c.fillRect(-13, 15 - hh, 26, hh); c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(-13, 15 - hh, 26, 2.5); c.restore(); } A.R(c, -9, -27, 18, 9, 4, INK); A.R(c, -6, -25, 12, 5, 2, '#ffcf4a'); A.R(c, -9.5, -12, 4.5, 17, 2.2, 'rgba(255,255,255,.85)'); c.restore();
    c.restore();
  }

  // ---------- things that poke. Tip at 0, 0, the rest upwards; 100 = one unit of s ----------
  function out(c, path, color, w) { A.P(c, path, color, INK, w || 5); }
  var THING = {
    seed: function (c) { c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -20); c.lineTo(0, -62); c.stroke(); for (var i = -4; i <= 4; i++) { var a = i * 0.3; c.strokeStyle = 'rgba(43,31,77,.55)'; c.lineWidth = 4.5; c.beginPath(); c.moveTo(0, -60); c.lineTo(Math.sin(a) * 40, -60 - Math.cos(a) * 36); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 2.6; c.stroke(); A.D(c, Math.sin(a) * 40, -60 - Math.cos(a) * 36, 4.5, '#fff'); } out(c, 'M0 0 Q-10 -14 0 -30 Q10 -14 0 0Z', '#a8743f', 4); },
    pasta: function (c) { out(c, 'M0 0 L-32 -16 L-26 -30 L-32 -44 L-24 -58 L-30 -72 Q0 -60 30 -72 L24 -58 L32 -44 L26 -30 L32 -16Z', '#ffd873'); A.P(c, 'M-8 -12 L-5 -60 M8 -12 L5 -60', null, '#d99a2e', 4); },
    spine: function (c) { out(c, 'M0 0 Q9 -40 9 -84 Q0 -94 -9 -84 Q-9 -40 0 0Z', '#e9f0a0'); out(c, 'M-15 -78 Q0 -100 15 -78 Q12 -66 0 -68 Q-12 -66 -15 -78Z', '#5fb56a'); },
    feather: function (c) { out(c, 'M0 -14 C-34 -34 -26 -78 6 -98 C34 -72 28 -34 0 -14Z', '#ff9ec4'); A.P(c, 'M0 0 Q0 -46 6 -90 M1 -34 L-14 -48 M2 -34 L16 -50 M3 -52 L-10 -66 M4 -54 L16 -70', null, INK, 3.5); },
    leaf: function (c) { out(c, 'M0 -14 C-40 -22 -38 -66 0 -96 C38 -66 40 -22 0 -14Z', '#ff9a4a'); A.P(c, 'M0 0 V-80 M0 -34 L-17 -48 M0 -34 L17 -48 M0 -54 L-13 -66 M0 -54 L13 -66', null, '#b2521f', 4); },
    confetti: function (c) { out(c, 'M0 0 C-26 -14 22 -28 0 -44 C-24 -58 24 -72 2 -92 L18 -92 C40 -72 -6 -58 16 -44 C38 -28 -8 -14 14 -2Z', '#7ff0ff', 4); A.R(c, -30, -76, 13, 13, 2, '#ffe27a'); A.D(c, 34, -58, 7, '#ff7ad0'); },
    flake: function (c) { c.save(); c.translate(0, -44); [[INK, 14], ['#dff6ff', 7]].forEach(function (s) { c.strokeStyle = s[0]; c.lineWidth = s[1]; for (var i = 0; i < 6; i++) { c.save(); c.rotate(i * 1.0472); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 42); c.moveTo(0, 24); c.lineTo(-11, 34); c.moveTo(0, 24); c.lineTo(11, 34); c.stroke(); c.restore(); } }); c.restore(); },
    star: function (c) { [['#ff9ad1', -20], ['#ffcf4a', 0], ['#8fe8ff', 20]].forEach(function (t) { c.strokeStyle = t[0]; c.globalAlpha = 0.8; c.lineWidth = 9; c.beginPath(); c.moveTo(t[1] * 0.5, -46); c.lineTo(t[1], -112 + Math.abs(t[1])); c.stroke(); }); c.globalAlpha = 1; out(c, 'M0 0 L-11 -20 L-34 -20 L-18 -36 L-26 -58 L0 -46 L26 -58 L18 -36 L34 -20 L11 -20Z', '#ffe27a'); },
    finger: function (c) { out(c, 'M-22 -22 Q-22 0 0 0 Q22 0 22 -22 L24 -74 Q60 -78 66 -98 L70 -150 L-34 -150 L-26 -74Z', '#ffcaa0', 6); A.P(c, 'M-13 -14 Q0 -2 13 -14 Q12 -30 0 -30 Q-12 -30 -13 -14Z', '#ffe6d6', '#e09a78', 3); A.P(c, 'M26 -76 Q30 -92 26 -110 M46 -84 Q50 -98 46 -114', null, '#d98f68', 4); A.R(c, -40, -168, 116, 34, 8, INK); A.R(c, -35, -164, 106, 25, 6, '#5ac8fa'); },
    spoon: function (c) { A.R(c, -10, -168, 20, 100, 9, INK); A.R(c, -5, -166, 10, 96, 5, '#c98d52'); out(c, 'M0 0 C-42 0 -42 -80 0 -84 C42 -80 42 0 0 0Z', '#d9a066', 6); A.O(c, 0, -40, 19, 29, '#b5743c'); A.O(c, 0, -32, 17, 20, '#e3503f'); },
    cactus: function (c) { out(c, 'M-32 -34 Q-32 0 0 0 Q32 0 32 -34 L32 -160 L-32 -160Z', '#4fa866', 6); A.P(c, 'M-12 -10 V-156 M12 -10 V-156', null, '#2f7d4c', 5); for (var i = 0; i < 9; i++) { var s = i % 2 ? 1 : -1, y = -14 - i * 15; A.P(c, 'M' + s * 30 + ' ' + y + ' l' + s * 17 + ' 7', null, '#fff3c0', 4); } A.P(c, 'M0 -2 V12 M-14 -5 L-20 7 M14 -5 L20 7', null, '#fff3c0', 4.5); },
    paw: function (c) { out(c, 'M-36 -30 L-32 -160 L32 -160 L36 -30 Q38 0 0 0 Q-38 0 -36 -30Z', '#3d3150', 6); [-22, 0, 22].forEach(function (x, i) { out(c, 'M' + (x - 5) + ' -4 L' + x + ' ' + (i === 1 ? 15 : 11) + ' L' + (x + 5) + ' -4Z', '#fff', 3); A.O(c, x, -16, 8, 9, '#ffa0b8'); }); A.O(c, 0, -42, 19, 14, '#ffa0b8'); },
    umbrella: function (c) { out(c, 'M0 0 L-6 -34 H6Z', '#e6ebf5', 5); out(c, 'M0 -26 C-52 -40 -78 -92 -82 -140 Q-62 -124 -42 -140 Q-20 -122 0 -140 Q20 -122 42 -140 Q62 -124 82 -140 C78 -92 52 -40 0 -26Z', '#e8505f', 6); A.P(c, 'M0 -30 Q-34 -80 -42 -138 M0 -30 Q34 -80 42 -138', null, '#b22d44', 4); },
    candy: function (c) { out(c, 'M0 0 L-9 -70 H9Z', '#fff3dc', 5); [['#2b1f4d', 5], ['#ffa3d6', 0]].forEach(function (s) { [[0, -118, 40], [-30, -94, 29], [30, -94, 29], [-24, -130, 27], [25, -132, 27]].forEach(function (d) { A.D(c, d[0], d[1], d[2] + s[1], s[0]); }); }); A.P(c, 'M-34 -96 Q-10 -80 24 -96 M-22 -122 Q0 -108 30 -126', null, '#ff6fbd', 5); },
    icicle: function (c) { out(c, 'M0 0 Q-15 -60 -34 -150 H34 Q15 -60 0 0Z', '#bfeaff', 6); A.P(c, 'M-15 -138 Q-8 -80 -2 -34', null, '#fff', 7); out(c, 'M-52 -166 Q-46 -136 -24 -142 Q-10 -126 6 -140 Q28 -128 34 -142 Q52 -140 52 -166Z', '#fff', 5); },
    beak: function (c) { out(c, 'M-40 -86 Q-54 -160 0 -166 Q54 -160 40 -86 Q22 -58 0 -58 Q-22 -58 -40 -86Z', '#fff', 6); out(c, 'M0 0 Q-22 -34 -25 -70 Q0 -84 25 -70 Q22 -34 0 0Z', '#ff9a3d', 6); A.P(c, 'M0 -8 V-60', null, '#c9641f', 4); A.both(function (d) { A.D(c, d * 23, -104, 8, INK); A.D(c, d * 21, -107, 2.8, '#fff'); A.P(c, 'M' + d * 32 + ' -122 L' + d * 13 + ' -116', null, INK, 5); }); }
  };
  function thing(kind, s) { return A.unit('thing' + kind, 200, 200, s, function (c) { c.translate(0, 82); c.lineJoin = c.lineCap = 'round'; THING[kind](c); }); }
  // Puts it with its tip at x, y, pointing along `turn` (0 = down).
  function poke(c, kind, x, y, s, turn, k) { var p = thing(kind, Math.round(s)), z = s / 100 * (k || 1); c.save(); c.translate(x, y); c.rotate(turn); c.scale(z, z); c.drawImage(p, -100, -182, 200, 200); c.restore(); }

  // ---------- uninvited guests ----------
  function fluff(burr, s, i) {
    return A.unit('fluff' + (burr ? 1 : 0) + i, 130, 130, s, function (c) {
      c.lineJoin = c.lineCap = 'round'; var n = burr ? 13 : 16, k, a;
      if (burr) { c.fillStyle = '#7d9a3f'; c.strokeStyle = INK; c.lineWidth = 5; c.beginPath(); for (k = 0; k < n * 2; k++) { a = k * 3.1416 / n + i * 0.12; var r = k % 2 ? 32 : 54; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.stroke(); c.fill(); A.D(c, 0, 0, 27, '#9dbb52'); }
      else { [[INK, 7], ['#d9cfe8', 0]].forEach(function (s) { for (k = 0; k < n; k++) { a = k * 6.2832 / n + i * 0.14; A.D(c, Math.cos(a) * 28, Math.sin(a) * 28, 11 + (k % 3) * 2.5 + s[1] * 0.7, s[0]); } A.D(c, 0, 0, 30, s[0]); }); A.D(c, -6, -8, 20, '#ece5f6'); }
      A.both(function (d) { A.D(c, d * 12, -5, 9, '#fff'); A.D(c, d * 11, -3, 4.8, INK); if (burr) A.P(c, 'M' + d * 22 + ' -20 L' + d * 5 + ' -13', null, INK, 5); });
      if (burr) A.P(c, 'M-9 13 Q0 6 9 13', null, INK, 4.5); else { A.P(c, 'M3 13 L20 40 L23 52', null, INK, 9); A.P(c, 'M3 13 L20 40 L23 52', null, '#ff7a8f', 4.5); }
    });
  }
  function gift(kind, s) {
    return A.unit('gift' + kind, 110, 110, s, function (c) {
      c.lineJoin = c.lineCap = 'round';
      if (kind === 'bucket') { A.P(c, 'M-30 -16 Q0 -62 30 -16', null, INK, 5); out(c, 'M-36 -18 H36 L26 40 H-26Z', '#5ab7ff'); A.O(c, 0, -18, 35, 9, INK); A.O(c, 0, -18, 30, 6, '#7ff0e0'); }
      if (kind === 'feet') [-26, 0, 26].forEach(function (x, i) { out(c, 'M' + (x - 11) + ' -24 h15 v26 h10 q9 0 9 13 h-34Z', ['#ff7a6b', '#ffcf4a', '#7fd8a0'][i], 4.5); });
      if (kind === 'honey') { out(c, 'M-28 -22 H28 Q38 6 28 38 H-28 Q-38 6 -28 -22Z', '#ffb52e'); out(c, 'M-32 -38 H32 V-22 H-32Z', '#fff3dc'); A.R(c, -20, -4, 40, 24, 6, '#fff3dc'); A.D(c, 0, 8, 7, '#ffb52e'); }
      if (kind === 'cream') { out(c, 'M-26 -32 H26 L20 26 H-20Z', '#ffb3d0'); out(c, 'M-13 26 H13 V42 H-13Z', '#fff'); A.P(c, 'M0 -18 C-16 -2 -12 12 0 12 C12 12 16 -2 0 -18Z', '#fff'); }
      if (kind === 'brush') { out(c, 'M-6 -48 H6 V-8 H-6Z', '#c98d52'); out(c, 'M-34 -10 H34 V8 H-34Z', '#e3503f'); out(c, 'M-32 8 H32 L36 38 Q24 32 12 40 Q0 32 -12 40 Q-24 32 -36 38Z', '#fff3c0'); }
      if (kind === 'splash') { [[0, -30, 14], [-32, -10, 11], [32, -10, 11], [-20, 24, 9], [20, 24, 9]].forEach(function (d) { A.D(c, d[0], d[1], d[2] + 4.5, INK); A.D(c, d[0], d[1], d[2], '#7ff0e0'); }); A.D(c, 0, 4, 20.5, INK); A.D(c, 0, 4, 16, '#6aa8ff'); }
      if (kind === 'nerve') { A.D(c, 0, 0, 42, INK); A.D(c, 0, 0, 37, '#fff'); A.P(c, 'M0 0 L0 -37 A37 37 0 1 1 -32 19Z', '#8fd8ff'); A.P(c, 'M0 0 V-25 M0 0 L15 10', null, INK, 6); A.D(c, 0, 0, 5, INK); }
      if (kind === 'friend') bear(c, 0, 12, 82, { look: 1, dir: 1, load: 0.7, mood: 'joy', walk: null });
    });
  }
  function bucket(s, fillTo) { return A.unit('hudb' + Math.round(fillTo * 12), 100, 100, s, function (c) { c.lineJoin = 'round'; A.P(c, 'M-30 -14 Q0 -66 30 -14', null, '#fff', 6); var p = 'M-38 -16 H38 L28 42 H-28Z'; A.P(c, p, 'rgba(255,255,255,.28)', '#fff', 6); c.save(); c.clip(new Path2D(p)); var h = 54 * fillTo; c.fillStyle = A.lin(c, -14, 42, '#9ff7e6', '#6ab0ff', '#c98aff'); c.fillRect(-40, 42 - h, 80, h); c.restore(); }); }

  root.Draw = { LIGHT: LIGHT, scene: scene, air: air, bear: bear, poke: poke, thing: thing, fluff: fluff, gift: gift, bucket: bucket, COATS: COATS, INK: INK };
})(window);
