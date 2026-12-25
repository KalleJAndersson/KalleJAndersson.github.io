/* Chill Hill pictures, all drawn in code. One square of the hill is 1; things stand on y = 0.5. */
(function (root) {
  'use strict';
  var K = root.ActionKit, INK = '#2b3354', T = Math.PI * 2, c = null;
  function edge(e) { if (e === 0) return; c.strokeStyle = INK; c.lineWidth = e || 0.035; c.stroke(); }
  function O(x, y, r, col, ry, a, e) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, ry || r, a || 0, 0, T); c.fill(); edge(e); }
  function B(x, y, w, h, r, col, e) { c.fillStyle = col; K.box(c, x, y, w, h, r); c.fill(); edge(e); }
  function P(col, pts, e) { c.fillStyle = col; c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); edge(e); }
  function L(col, w, pts) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.stroke(); }
  function arc(col, w, x, y, r, a, b) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); }
  function use(fn) { return function (ctx) { c = ctx; fn(); }; }
  function snowball(x, y, r) { var g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(0.6, '#f0f7ff'); g.addColorStop(1, '#b4cdef'); O(x, y, r, g); }

  // ---------- snowmen: the body shrinks, the head and hat much less ----------
  var BULKY = { bucket: true, wally: true };
  function scarf(col) { c.strokeStyle = INK; c.lineWidth = 0.14; c.beginPath(); c.arc(0, -0.38, 0.23, 0.35, 2.8); c.stroke(); c.strokeStyle = col; c.lineWidth = 0.1; c.stroke(); }
  function buttons() { O(0, 0.08, 0.035, INK, 0, 0, 0); O(0, 0.22, 0.035, INK, 0, 0, 0); }
  function body(kind) { return K.sprite('body-' + kind, 1.7, use(function () {
    var big = BULKY[kind];
    if (!big) { L(INK, 0.075, [[-0.2, 0.02], [-0.52, -0.16]]); L('#8a5a3a', 0.045, [[-0.2, 0.02], [-0.52, -0.16]]); L(INK, 0.075, [[0.2, 0.02], [0.52, -0.16]]); L('#8a5a3a', 0.045, [[0.2, 0.02], [0.52, -0.16]]); }
    snowball(0, 0.2, big ? 0.42 : 0.33); snowball(0, -0.08, big ? 0.31 : 0.24);
    if (kind === 'bucket') { L('#e0503f', 0.11, [[-0.26, -0.24], [0.26, 0.06]]); O(0, 0.12, 0.045, INK, 0, 0, 0); O(0, 0.28, 0.045, INK, 0, 0, 0); }
    else if (kind === 'thrower') { scarf('#e0503f'); B(0.08, -0.2, 0.11, 0.26, 0.03, '#e0503f'); buttons(); }
    else if (kind === 'triplet') { scarf('#8a5fd0'); [[-0.13, 0.17], [0.13, 0.17], [0, 0.02]].forEach(function (p) { snowball(p[0], p[1], 0.1); }); }
    else if (kind === 'longshot') { scarf('#3f9a5c'); L(INK, 0.1, [[-0.23, -0.02], [0.22, 0.24]]); L('#a8703f', 0.065, [[-0.23, -0.02], [0.22, 0.24]]); L('#a8703f', 0.05, [[0.5, -0.12], [0.42, -0.36]]); L('#a8703f', 0.05, [[0.5, -0.12], [0.64, -0.34]]); L('#e0503f', 0.025, [[0.42, -0.36], [0.56, -0.24], [0.64, -0.34]]); }
    else if (kind === 'wally') { B(-0.4, -0.04, 0.8, 0.46, 0.05, '#a9dcf7'); L('#5d9fce', 0.03, [[-0.38, 0.19], [0.38, 0.19]]); [[-0.12, 0], [0.16, 0], [0.02, 1], [-0.26, 1], [0.27, 1]].forEach(function (p) { L('#5d9fce', 0.03, [[p[0], p[1] ? 0.21 : -0.02], [p[0], p[1] ? 0.4 : 0.17]]); }); L('rgba(255,255,255,.9)', 0.04, [[-0.33, 0.1], [-0.24, 0.01]]); }
    else if (kind === 'cloudia') { scarf('#ff8fb5'); L('#5aa9e6', 0.035, [[0, 0.03], [0, 0.29]]); L('#5aa9e6', 0.035, [[-0.11, 0.095], [0.11, 0.225]]); L('#5aa9e6', 0.035, [[0.11, 0.095], [-0.11, 0.225]]); }
    else if (kind === 'scoop') { scarf('#ffb52e'); buttons(); L(INK, 0.085, [[0.5, -0.36], [0.5, 0.2]]); L('#a8703f', 0.05, [[0.5, -0.36], [0.5, 0.2]]); P('#e0503f', [[0.38, 0.14], [0.62, 0.14], [0.6, 0.38], [0.5, 0.45], [0.4, 0.38]]); O(0.5, 0.17, 0.1, '#fff', 0.06, 0, 0.022); }
    else { P('#7fe0e8', [[0, -0.12], [0.09, 0.03], [0, 0.18], [-0.09, 0.03]], 0.025); }
  }), 130); }
  function head(kind, mood) { return K.sprite('head-' + kind + mood, 1.3, use(function () {
    snowball(0, 0, 0.23);
    var w = mood === 'worry';
    [-1, 1].forEach(function (k) { O(k * 0.085, -0.03, w ? 0.04 : 0.033, INK, 0, 0, 0); if (w) L(INK, 0.025, [[k * 0.15, -0.1], [k * 0.06, -0.135]]); else if (kind === 'bucket') L(INK, 0.03, [[k * 0.15, -0.12], [k * 0.04, -0.075]]); });
    P('#ff8c2e', [[-0.03, 0], [0.2, 0.055], [-0.02, 0.075]], 0.022);
    if (kind === 'breezy') O(0, 0.13, 0.06, '#5a7fb0', 0.05, 0, 0.02); else if (w) arc(INK, 0.022, 0, 0.17, 0.05, 3.5, 5.9); else arc(INK, 0.022, 0, 0.09, 0.07, 0.5, 2.6);
    hat(kind);
  }), 150); }
  function hat(kind) {
    if (kind === 'thrower') { c.fillStyle = '#3f7fd0'; c.beginPath(); c.arc(0, -0.09, 0.225, Math.PI, 0); c.closePath(); c.fill(); edge(); B(-0.25, -0.16, 0.5, 0.1, 0.05, '#fff'); O(0, -0.34, 0.075, '#fff'); }
    else if (kind === 'bucket') { P('#9fb0c6', [[-0.24, -0.1], [-0.17, -0.44], [0.17, -0.44], [0.24, -0.1]]); O(0, -0.44, 0.17, '#c9d5e4', 0.04); O(0, -0.1, 0.25, '#c9d5e4', 0.045); arc(INK, 0.03, 0, -0.42, 0.2, 3.3, 6.1); }
    else if (kind === 'triplet') { [[-0.33, -0.2, '#8a5fd0'], [0.33, -0.2, '#8a5fd0'], [0, -0.47, '#ffd34d']].forEach(function (p) { P(p[2], [[-0.2, -0.1], [p[0], p[1]], [0.2, -0.1]]); O(p[0], p[1], 0.05, '#fff', 0, 0, 0.025); }); B(-0.24, -0.16, 0.48, 0.09, 0.045, '#b793f0'); }
    else if (kind === 'longshot') { P('#3f9a5c', [[-0.19, -0.12], [-0.13, -0.36], [0.02, -0.31], [0.14, -0.37], [0.19, -0.12]]); O(0, -0.12, 0.31, '#3f9a5c', 0.055); L('#2b6e40', 0.05, [[-0.17, -0.18], [0.17, -0.18]]); P('#e0503f', [[0.1, -0.18], [0.27, -0.5], [0.2, -0.2]], 0.022); }
    else if (kind === 'wally') { c.fillStyle = '#ffc52e'; c.beginPath(); c.arc(0, -0.1, 0.23, Math.PI, 0); c.closePath(); c.fill(); edge(); B(-0.055, -0.38, 0.11, 0.26, 0.04, '#ffdc78', 0.025); B(-0.3, -0.14, 0.6, 0.075, 0.035, '#ffc52e'); }
    else if (kind === 'cloudia') { var puffs = [[-0.2, -0.22, 0.12], [0.2, -0.22, 0.12], [-0.07, -0.33, 0.14], [0.1, -0.32, 0.12], [0, -0.2, 0.14]]; puffs.forEach(function (p) { O(p[0], p[1], p[2] + 0.03, INK, 0, 0, 0); }); puffs.forEach(function (p) { O(p[0], p[1], p[2], '#8fb8ee', 0, 0, 0); }); O(-0.09, -0.36, 0.07, '#c4dcfa', 0.05, -0.4, 0); }
    else if (kind === 'scoop') { [-1, 1].forEach(function (k) { O(k * 0.23, 0, 0.065, '#8a5a3a', 0.13); }); c.fillStyle = '#e0503f'; c.beginPath(); c.arc(0, -0.13, 0.21, Math.PI, 0); c.closePath(); c.fill(); edge(); B(-0.26, -0.23, 0.52, 0.14, 0.07, '#a8744c'); }
    else { P('#bff3f7', [[-0.21, -0.08], [-0.25, -0.36], [-0.11, -0.22], [0, -0.45], [0.11, -0.22], [0.25, -0.36], [0.21, -0.08]]); O(0, -0.17, 0.045, '#4fc3d6', 0.06, 0, 0.02); }
  }
  // all that is left of a melted one
  function puddle(kind) { return K.sprite('puddle-' + kind, 1.4, use(function () { O(0, 0.34, 0.4, '#a9d4f2', 0.13, 0, 0.025); O(-0.12, 0.31, 0.12, 'rgba(255,255,255,.7)', 0.03, 0, 0); P('#ff8c2e', [[0.2, 0.28], [0.38, 0.34], [0.19, 0.37]], 0.022); O(-0.25, 0.38, 0.03, INK, 0, 0, 0); O(-0.15, 0.4, 0.03, INK, 0, 0, 0); c.save(); c.translate(-0.02, 0.32); c.rotate(0.12); hat(kind); c.restore(); }), 130); }

  // ---------- the hot things, facing us ----------
  function face(x, y, s, mood) {
    [-1, 1].forEach(function (k) { O(x + k * 0.1 * s, y, 0.062 * s, '#fff', 0.07 * s, 0, 0.018); O(x + k * 0.09 * s, y + 0.01, 0.033 * s, INK, 0, 0, 0); L(INK, 0.032 * s, [[x + k * 0.18 * s, y - 0.12 * s], [x + k * 0.05 * s, y - 0.07 * s]]); });
    if (mood === 'grin') { c.fillStyle = '#5b1530'; c.beginPath(); c.arc(x, y + 0.09 * s, 0.09 * s, 0, Math.PI); c.closePath(); c.fill(); edge(0.02); } else L(INK, 0.025 * s, [[x - 0.07 * s, y + 0.14 * s], [x, y + 0.11 * s], [x + 0.07 * s, y + 0.14 * s]]);
  }
  function feet(x, y) { O(-x, y, 0.09, INK, 0.05, 0, 0); O(x, y, 0.09, INK, 0.05, 0, 0); }
  function flame(x, y, s, f) { c.save(); c.translate(x, y); c.scale(s, s); c.rotate(f ? 0.13 : -0.1); [['#ff7a2a', 1], ['#ffd23e', 0.62], ['#fff6c8', 0.3]].forEach(function (q, i) { c.save(); c.scale(q[1], q[1]); c.fillStyle = q[0]; c.beginPath(); c.moveTo(0, -0.34); c.quadraticCurveTo(0.2, -0.1, 0.14, 0.04); c.quadraticCurveTo(0, 0.17, -0.14, 0.04); c.quadraticCurveTo(-0.2, -0.1, 0, -0.34); c.fill(); if (!i) edge(0.035); c.restore(); }); c.restore(); }
  var HOT = {
    candle: function (f) { feet(0.1, 0.42); flame(0, -0.28, 0.85, f); B(-0.17, -0.2, 0.34, 0.6, 0.07, '#ffe9c4'); P('#fff8e8', [[-0.17, -0.12], [-0.17, -0.2], [0.17, -0.2], [0.17, 0.02], [0.1, 0.03], [0.07, -0.1], [-0.06, -0.09], [-0.1, 0.03]], 0.02); face(0, 0.1, 0.85); },
    chili: function (f) { feet(0.09, 0.42); c.fillStyle = '#e5332a'; c.beginPath(); c.moveTo(-0.17, -0.2); c.quadraticCurveTo(0, -0.33, 0.18, -0.18); c.quadraticCurveTo(0.27, 0.16, 0.05, 0.36); c.quadraticCurveTo(-0.08, 0.46, -0.22, 0.35 + f * 0.04); c.quadraticCurveTo(-0.13, 0.12, -0.17, -0.2); c.fill(); edge(); O(0.09, -0.08, 0.04, 'rgba(255,255,255,.6)', 0.09, -0.3, 0); P('#4fa64a', [[-0.18, -0.19], [-0.08, -0.33], [0.1, -0.33], [0.19, -0.17], [0.06, -0.21], [0, -0.13], [-0.07, -0.21]]); L(INK, 0.09, [[0, -0.32], [0.07, -0.44]]); L('#4fa64a', 0.05, [[0, -0.32], [0.07, -0.44]]); face(0.02, 0.05, 0.8, 'grin'); },
    toaster: function (f) { feet(0.2, 0.42); B(-0.2, -0.4 - f * 0.05, 0.17, 0.32, 0.05, '#e8a955'); B(0.04, -0.36 + f * 0.05, 0.17, 0.32, 0.05, '#e8a955'); B(-0.36, -0.2, 0.72, 0.6, 0.15, '#d9e2ee'); B(-0.36, 0.24, 0.72, 0.16, 0.06, '#8fa0b8'); B(-0.25, -0.19, 0.5, 0.06, 0.03, '#ff7a2a', 0.02); B(0.33, -0.05, 0.1, 0.09, 0.02, INK, 0); face(0, 0.02, 1.05); },
    toast: function () { feet(0.1, 0.4); c.fillStyle = '#b9743a'; K.box(c, -0.24, -0.2, 0.48, 0.55, 0.08); c.fill(); edge(); O(-0.13, -0.16, 0.13, '#b9743a', 0.1, 0, 0); O(0.13, -0.16, 0.13, '#b9743a', 0.1, 0, 0); B(-0.18, -0.16, 0.36, 0.45, 0.06, '#f3c77f', 0); B(-0.08, -0.2, 0.16, 0.13, 0.03, '#ffe36b', 0.02); face(0, 0.03, 0.75, 'grin'); },
    dryer: function (f) { feet(0.08, 0.42); B(-0.08, 0.08, 0.17, 0.33, 0.06, '#a03f86'); L(INK, 0.05, [[0, 0.4], [0.2, 0.46], [0.36, 0.4 + f * 0.04]]); P('#e56bb9', [[-0.1, -0.33], [0.42, -0.24], [0.42, 0.06], [-0.1, 0.18]]); B(0.38, -0.27, 0.09, 0.36, 0.03, INK, 0); O(-0.12, -0.08, 0.29, '#e56bb9'); O(-0.12, -0.08, 0.2, '#ff9ed4', 0, 0, 0); face(-0.1, -0.08, 0.95); [-0.2, -0.09, 0.02].forEach(function (y) { L('rgba(255,140,60,.8)', 0.03, [[0.52, y], [0.62 + f * 0.05, y]]); }); },
    kettle: function (f) { feet(0.2, 0.43); arc(INK, 0.1, 0, -0.16, 0.3, 3.4, 6); arc('#6b4630', 0.055, 0, -0.16, 0.3, 3.4, 6); P('#d84a3f', [[0.24, 0.06], [0.52, -0.2], [0.58, -0.12], [0.34, 0.26]]); O(0, 0.12, 0.38, '#d84a3f', 0.31); O(-0.16, 0, 0.1, 'rgba(255,255,255,.4)', 0.06, -0.6, 0); O(0, -0.16, 0.2, '#e96d60', 0.06); O(0, -0.23, 0.05, INK, 0, 0, 0); face(-0.02, 0.1, 1.15); O(0.62, -0.32 - f * 0.05, 0.09, 'rgba(255,255,255,.85)', 0, 0, 0); O(0.7, -0.46 - f * 0.05, 0.06, 'rgba(255,255,255,.65)', 0, 0, 0); },
    dragon: function (f) { feet(0.22, 0.45); P('#7a4fb0', [[-0.25, -0.1], [-0.72, -0.4 + f * 0.12], [-0.66, 0.06], [-0.5, 0], [-0.44, 0.16], [-0.24, 0.18]]); P('#7a4fb0', [[0.25, -0.1], [0.72, -0.4 + f * 0.12], [0.66, 0.06], [0.5, 0], [0.44, 0.16], [0.24, 0.18]]); O(0, 0.15, 0.34, '#5fb562', 0.32); O(0, 0.22, 0.21, '#e4f0a8', 0.22, 0, 0.02); O(0, -0.23, 0.3, '#6fc672', 0.24); P('#ffd34d', [[-0.23, -0.38], [-0.27, -0.58], [-0.1, -0.45]], 0.025); P('#ffd34d', [[0.23, -0.38], [0.27, -0.58], [0.1, -0.45]], 0.025); O(0, -0.12, 0.19, '#9bdc92', 0.11, 0, 0.02); O(-0.06, -0.14, 0.022, INK, 0, 0, 0); O(0.06, -0.14, 0.022, INK, 0, 0, 0); face(0, -0.3, 1.15, ''); flame(0.24, -0.02, 0.5, f); }
  };
  var BIG = { dragon: 1.75, kettle: 1.12, toaster: 1.02, dryer: 1.05 };
  function hot(kind, frame) { return K.sprite('hot-' + kind + frame, 1.7, use(function () { HOT[kind](frame); }), kind === 'dragon' ? 200 : 130); }
  // the same one in ice: shown stronger and stronger as it cools
  function iced(kind) { return K.sprite('iced-' + kind, 1.7, function (x) {
    x.drawImage(hot(kind, 0).cv, -0.85, -0.85, 1.7, 1.7); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(150,215,255,.72)'; x.fillRect(-0.85, -0.85, 1.7, 1.7);
    x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 0.05; [-0.5, -0.1, 0.3].forEach(function (d) { x.beginPath(); x.moveTo(d, 0.5); x.lineTo(d + 0.5, -0.5); x.stroke(); });
  }, kind === 'dragon' ? 200 : 130); }
  function ball() { return K.sprite('ball', 0.6, use(function () { snowball(0, 0, 0.24); }), 130); }
  function shadow() { return K.sprite('shade', 1.2, function (x) { x.fillStyle = 'rgba(50,80,140,.26)'; x.beginPath(); x.ellipse(0, 0, 0.36, 0.13, 0, 0, T); x.fill(); }, 60); }
  function flake() { return K.sprite('flake', 2.4, function (x) { x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.arc(0, 0, 1, 0, T); x.fill(); x.strokeStyle = 'rgba(120,160,215,.5)'; x.lineWidth = 0.3; x.stroke(); }, 12); }
  function penguin(n) { return K.sprite('penguin' + n, 1.1, use(function () { O(-0.1, 0.42, 0.08, '#ff9a2e', 0.04); O(0.1, 0.42, 0.08, '#ff9a2e', 0.04); O(0, 0.08, 0.25, '#39456e', 0.34); O(0, 0.15, 0.17, '#fff', 0.25, 0, 0); [-1, 1].forEach(function (k) { O(k * 0.25, 0.08, 0.06, '#39456e', 0.18, k * (n ? 1.1 : 0.3)); O(k * 0.08, -0.08, 0.05, '#fff', 0, 0, 0); O(k * 0.075, -0.075, 0.028, INK, 0, 0, 0); }); P('#ff9a2e', [[-0.055, -0.03], [0.055, -0.03], [0, 0.05]], 0.02); }), 130); }
  function igloo() { return K.sprite('igloo', 3.4, use(function () {
    O(0, 0.62, 1.35, 'rgba(50,80,140,.2)', 0.24, 0, 0); c.beginPath(); c.moveTo(-1.18, 0.62); c.bezierCurveTo(-1.25, -1.12, 1.25, -1.12, 1.18, 0.62); c.closePath();
    var g = c.createLinearGradient(-1, -0.8, 1, 0.6); g.addColorStop(0, '#fff'); g.addColorStop(1, '#bcd9f5'); c.fillStyle = g; c.fill(); c.save(); c.clip();
    [-0.36, -0.04, 0.29].forEach(function (y, i) { L('#8db5df', 0.03, [[-1.3, y], [1.3, y]]); for (var x = -1.2 + i % 2 * 0.2; x < 1.3; x += 0.42) L('#8db5df', 0.03, [[x, y], [x, y + 0.33]]); }); c.restore();
    c.beginPath(); c.moveTo(-1.18, 0.62); c.bezierCurveTo(-1.25, -1.12, 1.25, -1.12, 1.18, 0.62); c.closePath(); edge(0.05);
    c.fillStyle = '#e4f1fc'; c.beginPath(); c.arc(0, 0.32, 0.46, Math.PI, 0); c.lineTo(0.46, 0.66); c.lineTo(-0.46, 0.66); c.closePath(); c.fill(); edge(0.045); c.fillStyle = '#39456e'; c.beginPath(); c.arc(0, 0.34, 0.32, Math.PI, 0); c.lineTo(0.32, 0.66); c.lineTo(-0.32, 0.66); c.closePath(); c.fill();
    L(INK, 0.05, [[0.5, -0.55], [0.5, -1.2]]); P('#ff6f91', [[0.52, -1.2], [0.98, -1.04], [0.52, -0.88]], 0.035);
  }), 110); }
  function pine(x, X, Y, s) { c = x; x.save(); x.translate(X, Y); x.scale(s, s); O(0, 0.5, 0.42, 'rgba(50,80,140,.22)', 0.11, 0, 0); B(-0.07, 0.25, 0.14, 0.27, 0.03, '#7a4f3a'); [[0.32, 0.42, -0.12], [0.06, 0.34, -0.4], [-0.2, 0.25, -0.68]].forEach(function (t) { P('#3f8f7f', [[-t[1], t[0]], [0, t[2]], [t[1], t[0]]]); P('#fff', [[-t[1] * 0.5, t[2] + (t[0] - t[2]) * 0.5], [0, t[2]], [t[1] * 0.5, t[2] + (t[0] - t[2]) * 0.5], [t[1] * 0.2, t[2] + (t[0] - t[2]) * 0.4], [-0.02, t[2] + (t[0] - t[2]) * 0.58], [-t[1] * 0.25, t[2] + (t[0] - t[2]) * 0.4]], 0); }); x.restore(); }

  // The whole hill, painted once for each window size. o: left, top, tile
  function hill(w, h, o, dpr) {
    var cv = K.canvas(w * dpr, h * dpr), x = cv.getContext('2d'), s = 5, t = o.tile, R = root.Rules, i, j;
    function rnd() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    x.scale(dpr, dpr); var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d3e6fb'); g.addColorStop(0.25, '#eef6ff'); g.addColorStop(1, '#dbe9fb'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (i = 0; i < 34; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.65)' : 'rgba(168,198,236,.28)'; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, t * (1 + rnd() * 2.2), t * (0.25 + rnd() * 0.4), 0, 0, T); x.fill(); }
    x.save(); x.translate(o.left, o.top); x.scale(t, t); x.lineCap = x.lineJoin = 'round';
    function way(col, wd, dy) { x.strokeStyle = col; x.lineWidth = wd; x.beginPath(); R.WAY.points.forEach(function (p, k) { var y = k ? p[1] : p[1] + 4; if (k) x.lineTo(p[0], y + dy); else x.moveTo(p[0], y + dy); }); x.stroke(); }
    way('#b7cdea', 1.06, -0.05); way('#fff', 1.02, 0.07); way('#cfa98a', 0.86, 0); way('#dcbb9b', 0.72, 0.02);
    for (i = 0; i < 150; i++) { var p = R.WAY.at(rnd() * R.WAY.length), a = rnd() - 0.5, b = rnd() - 0.5; x.fillStyle = i % 3 ? 'rgba(150,105,80,.4)' : 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(p.x + a * 0.6, p.y + b * 0.6, 0.03 + rnd() * 0.05, 0.025 + rnd() * 0.02, 0, 0, T); x.fill(); }
    // a faint dot in the middle of each place where a snowman can stand
    for (i = 0; i < R.COLS; i++) for (j = 0; j < R.ROWS; j++) if (!R.ON_WAY[i + ',' + j] && R.KEEP_OUT.indexOf(i + ',' + j) < 0) { x.fillStyle = 'rgba(110,150,205,.24)'; x.beginPath(); x.ellipse(i + 0.5, j + 0.72, 0.17, 0.065, 0, 0, T); x.fill(); }
    x.restore();
    // forest beside the hill where there is room for it
    var trees = []; for (i = 0; i < w * h / 5200; i++) { var X = rnd() * w, Y = rnd() * h; if (X > o.left - t * 0.45 && X < o.left + t * (R.COLS + 0.45) && Y > o.top - t * 0.1) continue; if (Y < 62 && X > w / 2 - 330 && X < w / 2 + 330) continue; trees.push([X, Y, t * (0.8 + rnd() * 0.6)]); }
    trees.sort(function (m, n) { return m[1] - n[1]; }).forEach(function (q) { pine(x, q[0], q[1], q[2]); });
    return cv;
  }
  root.Art = { BULKY: BULKY, body: body, head: head, puddle: puddle, hot: hot, iced: iced, BIG: BIG, ball: ball, shadow: shadow, flake: flake, penguin: penguin, igloo: igloo, hill: hill };
})(window);
