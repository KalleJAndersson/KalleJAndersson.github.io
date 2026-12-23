/* Dust Bunny pictures, all drawn in code. Every thing is painted once inside a circle of radius 1. */
(function (root) {
  'use strict';
  var K = root.ActionKit, INK = '#33284a', T = Math.PI * 2, c = null;
  // short names: every shape gets a fill and a dark edge (e = edge width, 0 = none)
  function edge(e) { if (e === 0) return; c.strokeStyle = INK; c.lineWidth = e || 0.075; c.stroke(); }
  function O(x, y, r, col, ry, a, e) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, ry || r, a || 0, 0, T); c.fill(); edge(e); }
  function B(x, y, w, h, r, col, e) { c.fillStyle = col; K.box(c, x, y, w, h, r); c.fill(); edge(e); }
  function P(col, pts, e) { c.fillStyle = col; c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); edge(e); }
  function L(col, w, pts) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.stroke(); }
  function C(col, w, x, y, r, a, b) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); }
  function shine(x, y, r, a) { O(x, y, r, 'rgba(255,255,255,.45)', r * 0.5, a == null ? -0.7 : a, 0); }
  function eyes(x, y, gap, r) { [-1, 1].forEach(function (k) { O(x + k * gap, y, r, INK, 0, 0, 0); O(x + k * gap - r * 0.3, y - r * 0.35, r * 0.35, '#fff', 0, 0, 0); }); }
  // a car from above, nose to the right
  function auto(col, len, wid, van) {
    [[-0.55, 1], [0.5, 1], [-0.55, -1], [0.5, -1]].forEach(function (w) { B(w[0] * len - 0.16, w[1] * wid - 0.09, 0.32, 0.18, 0.06, '#2a2733', 0); });
    B(-len, -wid, len * 2, wid * 2, 0.2, col);
    if (van) { B(-len * 0.88, -wid * 0.78, len * 1.25, wid * 1.56, 0.08, 'rgba(255,255,255,.55)', 0.04); B(len * 0.5, -wid * 0.78, len * 0.22, wid * 1.56, 0.08, '#bfe6f5', 0.04); }
    else { B(-len * 0.62, -wid * 0.76, len * 1.12, wid * 1.52, 0.16, '#bfe6f5', 0.05); B(-len * 0.4, -wid * 0.72, len * 0.62, wid * 1.44, 0.1, col, 0.04); }
    O(len * 0.93, -wid * 0.65, 0.09, '#fff3b0', 0, 0, 0); O(len * 0.93, wid * 0.65, 0.09, '#fff3b0', 0, 0, 0);
  }
  function roof(col, dark, x, y, w, h) { P(col, [[x - w, y], [x, y - h], [x + w, y]]); P(dark, [[x, y - h], [x + w, y], [x + w * 0.62, y]], 0); P('rgba(0,0,0,0)', [[x - w, y], [x, y - h], [x + w, y]]); }
  function win(x, y, w, h) { B(x - w / 2, y - h / 2, w, h, 0.03, '#ffe9a3', 0.045); L(INK, 0.03, [[x, y - h / 2], [x, y + h / 2]]); }
  function leaf(x, y, r, col) { [[0, 0, 1], [-0.62, 0.3, 0.68], [0.62, 0.32, 0.68], [-0.35, -0.5, 0.66], [0.42, -0.42, 0.66]].forEach(function (b) { O(x + b[0] * r, y + b[1] * r, r * b[2], col, 0, 0, 0.16); }); [[0, 0, 1], [-0.62, 0.3, 0.68], [0.62, 0.32, 0.68], [-0.35, -0.5, 0.66], [0.42, -0.42, 0.66]].forEach(function (b) { O(x + b[0] * r, y + b[1] * r, r * b[2], col, 0, 0, 0); }); O(x - r * 0.35, y - r * 0.45, r * 0.42, 'rgba(255,255,255,.2)', 0, 0, 0); }

  var A = {
    crumb: function () { P('#e3ad62', [[-0.8, 0.1], [-0.4, -0.7], [0.3, -0.8], [0.85, -0.1], [0.5, 0.7], [-0.3, 0.75]], 0.12); O(-0.2, -0.2, 0.17, '#c2863c', 0, 0, 0); O(0.3, 0.2, 0.14, '#c2863c', 0, 0, 0); },
    pea: function () { O(0, 0, 0.85, '#8fce4c', 0, 0, 0.12); shine(-0.3, -0.35, 0.28); },
    bead: function () { O(0, 0, 0.85, '#ff6fa8', 0, 0, 0.12); O(0, 0, 0.27, INK, 0, 0, 0); shine(-0.42, -0.45, 0.2); },
    button: function () { O(0, 0, 0.92, '#4bb7d8', 0, 0, 0.1); O(0, 0, 0.62, '#7bd3ea', 0, 0, 0.05); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (p) { O(p[0] * 0.2, p[1] * 0.2, 0.1, INK, 0, 0, 0); }); },
    die: function () { B(-0.75, -0.75, 1.5, 1.5, 0.28, '#fff', 0.1); [[-1, -1], [1, 1], [0, 0], [1, -1], [-1, 1]].forEach(function (p) { O(p[0] * 0.4, p[1] * 0.4, 0.14, '#e2483d', 0, 0, 0); }); },
    coin: function () { O(0, 0, 0.92, '#f2b430', 0, 0, 0.1); O(0, 0, 0.66, '#ffd766', 0, 0, 0.05); P('#e09a1c', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { var a = i * T / 10 - T / 4, r = i % 2 ? 0.2 : 0.45; return [Math.cos(a) * r, Math.sin(a) * r]; }), 0); shine(-0.45, -0.5, 0.24); },
    ladybird: function () { O(0.6, 0, 0.32, INK, 0, 0, 0); O(-0.08, 0, 0.75, '#e8402f', 0.66, 0, 0.09); L(INK, 0.08, [[-0.8, 0], [0.55, 0]]); [[-0.35, 0.3], [0.2, 0.33], [-0.35, -0.3], [0.2, -0.33]].forEach(function (p) { O(p[0], p[1], 0.13, INK, 0, 0, 0); }); O(0.72, -0.13, 0.07, '#fff', 0, 0, 0); O(0.72, 0.13, 0.07, '#fff', 0, 0, 0); },
    clip: function () { [[INK, 0.24], ['#c8d3e0', 0.12]].forEach(function (s) { c.strokeStyle = s[0]; c.lineWidth = s[1]; c.beginPath(); c.moveTo(-0.3, 0.45); c.lineTo(-0.3, -0.5); c.arc(0, -0.5, 0.3, Math.PI, 0); c.lineTo(0.3, 0.55); c.arc(-0.08, 0.55, 0.38, 0, Math.PI); c.lineTo(-0.46, -0.3); c.stroke(); }); },
    brick: function () { B(-0.95, -0.6, 1.9, 1.2, 0.12, '#e8402f', 0.09); for (var i = 0; i < 6; i++) O(-0.6 + (i % 3) * 0.6, i < 3 ? -0.27 : 0.27, 0.19, '#ff6d58', 0, 0, 0.05); },
    marble: function () { O(0, 0, 0.88, '#7cc4f0', 0, 0, 0.1); P('#2c62b8', [[-0.6, 0.25], [0, -0.35], [0.62, -0.3], [0.1, 0.3]], 0); P('#ffd04a', [[-0.4, 0.5], [0.05, 0.02], [0.55, 0.1], [0.05, 0.6]], 0); shine(-0.35, -0.45, 0.26); },
    key: function () { L(INK, 0.32, [[-0.2, 0], [0.9, 0]]); L(INK, 0.24, [[0.6, 0], [0.6, 0.35]]); L(INK, 0.24, [[0.85, 0], [0.85, 0.35]]); O(-0.5, 0, 0.45, '#f0c040', 0, 0, 0.09); O(-0.55, 0, 0.18, INK, 0, 0, 0); L('#f0c040', 0.17, [[-0.1, 0], [0.88, 0]]); L('#f0c040', 0.11, [[0.6, 0], [0.6, 0.32]]); L('#f0c040', 0.11, [[0.85, 0], [0.85, 0.32]]); },
    candy: function () { P('#ffb3d1', [[-0.45, 0], [-1, -0.42], [-0.92, 0.42]]); P('#ffb3d1', [[0.45, 0], [1, -0.42], [0.92, 0.42]]); O(0, 0, 0.54, '#ff5c98', 0, 0, 0.09); C('#fff', 0.12, 0, 0.1, 0.27, 3.4, 5.9); shine(-0.2, -0.28, 0.13); },
    crayon: function () { B(-0.9, -0.22, 1.35, 0.44, 0.08, '#8a5be0', 0.08); P('#b18cf5', [[0.45, -0.2], [0.95, 0], [0.45, 0.2]], 0.08); B(-0.66, -0.2, 0.8, 0.4, 0.02, '#e4d8ff', 0); L(INK, 0.05, [[-0.55, 0], [0.02, 0]]); },
    toycar: function () { auto('#ffb52e', 0.92, 0.5); }, car: function () { auto('#e5533d', 0.95, 0.46); }, car2: function () { auto('#3f8fd8', 0.95, 0.46); }, car3: function () { auto('#5bb974', 0.95, 0.46); },
    van: function () { auto('#8c6bd6', 0.96, 0.46, 1); },
    bus: function () { B(-1, -0.3, 2, 0.6, 0.1, '#e8402f', 0.05); B(-0.92, -0.23, 1.7, 0.46, 0.05, '#fff', 0.03); for (var i = 0; i < 6; i++) B(-0.85 + i * 0.27, -0.16, 0.18, 0.32, 0.03, '#ffd2c7', 0); B(0.82, -0.24, 0.13, 0.48, 0.03, '#bfe6f5', 0.03); },
    spoon: function () { L(INK, 0.24, [[-0.95, 0], [0.3, 0]]); L('#d5dde8', 0.13, [[-0.94, 0], [0.3, 0]]); O(0.58, 0, 0.4, '#d5dde8', 0.27, 0, 0.07); O(0.6, 0, 0.26, '#aebbcc', 0.16, 0, 0); },
    card: function () { B(-0.62, -0.88, 1.24, 1.76, 0.12, '#fff', 0.08); P('#e8402f', [[0, 0.42], [-0.4, -0.05], [-0.2, -0.32], [0, -0.14], [0.2, -0.32], [0.4, -0.05]], 0); O(-0.42, -0.65, 0.08, '#e8402f', 0, 0, 0); O(0.42, 0.65, 0.08, '#e8402f', 0, 0, 0); },
    mouse: function () { c.strokeStyle = '#d97f8f'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(-0.5, 0); c.quadraticCurveTo(-0.8, -0.35, -1.1, 0.05); c.stroke(); O(-0.05, 0, 0.6, '#a9a3b8', 0.42, 0, 0.08); O(0.3, -0.33, 0.2, '#f2b5c0', 0, 0, 0.07); O(0.3, 0.33, 0.2, '#f2b5c0', 0, 0, 0.07); O(0.6, 0, 0.09, '#e8637a', 0, 0, 0); O(0.42, -0.12, 0.05, INK, 0, 0, 0); O(0.42, 0.12, 0.05, INK, 0, 0, 0); },
    sock: function () { function shape() { c.beginPath(); c.moveTo(-0.32, -0.92); c.lineTo(0.35, -0.92); c.lineTo(0.35, 0.1); c.quadraticCurveTo(0.9, 0.25, 0.85, 0.62); c.quadraticCurveTo(0.75, 0.92, 0.3, 0.86); c.lineTo(-0.1, 0.72); c.quadraticCurveTo(-0.42, 0.5, -0.32, -0.92); c.closePath(); } shape(); c.fillStyle = '#4fc0a8'; c.fill(); c.save(); c.clip(); [-0.55, -0.15, 0.25].forEach(function (y) { B(-1, y, 2, 0.17, 0, '#fff', 0); }); O(0.75, 0.62, 0.35, '#ff8a5c', 0, 0, 0); B(-1, -1, 2, 0.24, 0, '#ff8a5c', 0); c.restore(); shape(); edge(0.08); },
    remote: function () { B(-0.95, -0.34, 1.9, 0.68, 0.16, '#3d3a52', 0.07); O(-0.68, 0, 0.12, '#ff5145', 0, 0, 0); for (var i = 0; i < 8; i++) O(-0.3 + (i % 4) * 0.28, i < 4 ? -0.13 : 0.13, 0.08, '#cfd0e4', 0, 0, 0); },
    mug: function () { C(INK, 0.32, 0.62, 0.05, 0.28, -1.5, 1.6); C('#ff8a5c', 0.17, 0.62, 0.05, 0.28, -1.5, 1.6); B(-0.72, -0.6, 1.3, 1.35, 0.25, '#ff8a5c'); O(-0.07, -0.55, 0.65, '#ffb494', 0.2); O(-0.07, -0.53, 0.5, '#6b3f2a', 0.13, 0, 0); P('#fff', [[-0.07, 0.45], [-0.36, 0.12], [-0.2, -0.06], [-0.07, 0.06], [0.06, -0.06], [0.22, 0.12]], 0); },
    ball: function () { O(0, 0, 0.92, '#fff', 0, 0, 0.08); ['#ff5145', '#ffc531', '#3f9fe0'].forEach(function (col, i) { c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 0.88, i * T / 3, i * T / 3 + T / 6); c.fill(); }); O(0, 0, 0.16, '#fff', 0, 0, 0.05); shine(-0.4, -0.5, 0.22); },
    plate: function () { O(0, 0, 0.95, '#f6f8ff', 0, 0, 0.06); O(0, 0, 0.78, '#7fb7ea', 0, 0, 0); O(0, 0, 0.7, '#f6f8ff', 0, 0, 0); O(0, 0, 0.5, '#e4e9f7', 0, 0, 0.03); },
    book: function () { B(-0.78, -0.95, 1.56, 1.9, 0.08, '#7a4fd0', 0.07); B(-0.78, -0.95, 0.26, 1.9, 0.05, '#5c36ab', 0); B(-0.36, -0.65, 0.98, 0.5, 0.05, '#ffe28a', 0.04); L('#c9b1ff', 0.07, [[-0.3, 0.35], [0.55, 0.35]]); L('#c9b1ff', 0.07, [[-0.3, 0.55], [0.3, 0.55]]); },
    slipper: function () { B(-0.95, -0.45, 1.9, 0.9, 0.45, '#e9a9c4'); B(-0.05, -0.45, 1, 0.9, 0.42, '#ff7bab'); O(0.95, 0, 0.17, '#fff', 0, 0, 0.05); O(0.45, -0.15, 0.07, INK, 0, 0, 0); O(0.45, 0.15, 0.07, INK, 0, 0, 0); },
    teddy: function () { [[-0.55, 0.65], [0.55, 0.65], [-0.62, 0.05], [0.62, 0.05]].forEach(function (p) { O(p[0], p[1], 0.27, '#b9793f'); }); O(0, 0.38, 0.55, '#c98a4d'); O(0, 0.42, 0.33, '#efcf9d', 0, 0, 0); O(-0.4, -0.72, 0.2, '#b9793f'); O(0.4, -0.72, 0.2, '#b9793f'); O(0, -0.38, 0.52, '#c98a4d', 0.46); O(0, -0.24, 0.22, '#efcf9d', 0.17, 0, 0); eyes(0, -0.45, 0.22, 0.08); O(0, -0.3, 0.08, INK, 0.06, 0, 0); },
    plant: function () { [[-0.9, 0], [-0.45, -0.7], [0, -0.95], [0.45, -0.7], [0.9, 0]].forEach(function (p) { c.save(); c.translate(0, 0.2); c.rotate(Math.atan2(p[1] - 0.2, p[0])); O(0.52, 0, 0.5, '#4fae5b', 0.17); L('#357f44', 0.04, [[0.1, 0], [0.9, 0]]); c.restore(); }); P('#e0774a', [[-0.45, 0.2], [0.45, 0.2], [0.32, 0.95], [-0.32, 0.95]]); B(-0.52, 0.1, 1.04, 0.22, 0.05, '#f08e60'); },
    cushion: function () { c.beginPath(); c.moveTo(-0.9, -0.9); c.quadraticCurveTo(0, -0.68, 0.9, -0.9); c.quadraticCurveTo(0.68, 0, 0.9, 0.9); c.quadraticCurveTo(0, 0.68, -0.9, 0.9); c.quadraticCurveTo(-0.68, 0, -0.9, -0.9); c.fillStyle = '#ffc94d'; c.fill(); edge(); [[-0.35, -0.35], [0.35, -0.35], [0, 0], [-0.35, 0.35], [0.35, 0.35]].forEach(function (p) { O(p[0], p[1], 0.13, '#ff8a5c', 0, 0, 0); }); },
    hedgehog: function () { P('#6d5240', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19].map(function (i) { var a = 0.7 + i * (T - 1.4) / 19, r = i % 2 ? 0.95 : 0.7; return [Math.cos(a) * r - 0.1, Math.sin(a) * r * 0.78]; }), 0.06); O(0.52, 0, 0.42, '#e8c79c', 0.32); O(0.93, 0, 0.1, INK, 0, 0, 0); O(0.62, -0.15, 0.06, INK, 0, 0, 0); O(0.62, 0.15, 0.06, INK, 0, 0, 0); },
    guitar: function () { L(INK, 0.23, [[0.1, 0], [0.98, 0]]); L('#7a4a2c', 0.14, [[0.1, 0], [0.96, 0]]); O(-0.5, 0, 0.46, '#e29a45', 0.44); O(0.02, 0, 0.32, '#e29a45', 0.31); B(-0.5, -0.24, 0.5, 0.48, 0.1, '#e29a45', 0); O(-0.16, 0, 0.15, INK, 0, 0, 0); L('#fff', 0.03, [[-0.7, 0], [0.96, 0]]); B(-0.76, -0.16, 0.1, 0.32, 0.02, '#7a4a2c', 0); },
    stool: function () { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (p) { L(INK, 0.24, [[0, 0], [p[0] * 0.72, p[1] * 0.72]]); }); O(0, 0, 0.72, '#d58f52'); O(0, 0, 0.5, '#e8ab6e', 0, 0, 0.04); },
    lamp: function () { L(INK, 0.16, [[0, 0], [0, 0.85]]); L('#c9a05c', 0.08, [[0, 0], [0, 0.85]]); O(0, 0.86, 0.42, '#c9a05c', 0.13); P('#ffe48c', [[-0.35, -0.95], [0.35, -0.95], [0.72, 0.1], [-0.72, 0.1]]); P('#fff3c4', [[-0.12, -0.92], [0.12, -0.92], [0.26, 0.07], [-0.26, 0.07]], 0); },
    armchair: function () { B(-0.85, -0.95, 1.7, 1.3, 0.35, '#3fa39a'); B(-0.98, -0.25, 0.45, 1.1, 0.2, '#55bdb3'); B(0.53, -0.25, 0.45, 1.1, 0.2, '#55bdb3'); B(-0.55, 0, 1.1, 0.72, 0.15, '#7ad6cc'); },
    flower: function () { L('#3f9448', 0.14, [[0, 0.1], [0, 0.95]]); O(0.25, 0.65, 0.26, '#5cbb62', 0.12, -0.6, 0.05); for (var i = 0; i < 6; i++) O(Math.cos(i * T / 6) * 0.42, -0.3 + Math.sin(i * T / 6) * 0.42, 0.28, '#ff86b6', 0, 0, 0.06); O(0, -0.3, 0.27, '#ffd34d', 0, 0, 0.06); },
    gnome: function () { B(-0.5, 0.15, 1, 0.8, 0.25, '#3f7fd0'); O(0, 0, 0.42, '#f6c9a0'); P('#fff', [[-0.45, 0.02], [0.45, 0.02], [0.3, 0.55], [0, 0.78], [-0.3, 0.55]], 0.06); O(0, 0.02, 0.13, '#f0a07a', 0, 0, 0.05); P('#e8402f', [[-0.52, -0.12], [0.08, -1], [0.52, -0.12]]); eyes(0, -0.05, 0.2, 0.06); },
    pot: function () { P('#d2693c', [[-0.62, -0.35], [0.62, -0.35], [0.42, 0.8], [-0.42, 0.8]]); B(-0.75, -0.62, 1.5, 0.36, 0.08, '#e8855a'); O(0, -0.6, 0.55, '#5a3a2a', 0.13, 0, 0.04); leaf(0, -0.75, 0.22, '#69bf5c'); },
    hen: function () { P('#e9ddcb', [[-0.4, -0.25], [-1, -0.42], [-0.85, 0], [-1, 0.42], [-0.4, 0.25]]); O(0, 0, 0.6, '#fffaf0', 0.48); O(-0.08, 0.2, 0.32, '#eadfcd', 0.18, 0.2, 0.04); O(0.55, 0, 0.27, '#fffaf0'); P('#f7a823', [[0.78, -0.12], [1.02, 0], [0.78, 0.12]], 0.05); L('#e8402f', 0.15, [[0.35, 0], [0.62, 0]]); O(0.65, -0.15, 0.05, INK, 0, 0, 0); O(0.65, 0.15, 0.05, INK, 0, 0, 0); },
    can: function () { C(INK, 0.22, -0.55, 0.05, 0.33, 1.4, 5); C('#58b0dd', 0.11, -0.55, 0.05, 0.33, 1.4, 5); P('#58b0dd', [[0.3, 0.3], [0.8, -0.5], [0.98, -0.38], [0.5, 0.6]]); O(0.88, -0.45, 0.2, '#8fd2f2', 0.1, 0.6); B(-0.52, -0.4, 0.95, 1.05, 0.1, '#58b0dd'); O(-0.05, -0.4, 0.47, '#2f6f97', 0.13); },
    bush: function () { leaf(0, 0.05, 0.6, '#57ad53'); [[-0.3, 0.1], [0.3, 0.35], [0.25, -0.35], [-0.45, -0.3]].forEach(function (p) { O(p[0], p[1], 0.1, '#ff6f91', 0, 0, 0.04); }); },
    barrow: function () { L(INK, 0.17, [[-0.95, -0.4], [0.2, 0.25]]); O(0.6, 0.55, 0.33, '#3b3548'); O(0.6, 0.55, 0.13, '#c9cfdb', 0, 0, 0); P('#e8402f', [[-0.7, -0.35], [0.95, -0.4], [0.55, 0.35], [-0.35, 0.35]]); leaf(0.1, -0.5, 0.26, '#b9854d'); L(INK, 0.13, [[-0.35, 0.35], [-0.5, 0.85]]); },
    grill: function () { L(INK, 0.12, [[-0.3, 0.2], [-0.6, 0.95]]); L(INK, 0.12, [[0.3, 0.2], [0.6, 0.95]]); O(0, 0, 0.8, '#454058', 0.6); O(0, -0.12, 0.72, '#f0703a', 0.36); [-0.4, -0.13, 0.14, 0.4].forEach(function (x) { L(INK, 0.05, [[x, -0.42], [x, 0.18]]); }); L('#a5522d', 0.16, [[-0.35, -0.1], [0.05, -0.2]]); L('#a5522d', 0.16, [[0.05, 0.05], [0.42, -0.08]]); },
    kennel: function () { B(-0.7, -0.15, 1.4, 1.05, 0.05, '#e8b06a'); O(0, 0.45, 0.33, INK, 0.42, 0, 0); roof('#d5483c', '#b0362c', 0, -0.08, 0.95, 0.8); P('#fff', [[-0.16, -0.32], [0.16, -0.32], [0.16, -0.22], [-0.16, -0.22]], 0); },
    bike: function () { [-0.58, 0.58].forEach(function (x) { C(INK, 0.09, x, 0.3, 0.38, 0, T); O(x, 0.3, 0.06, INK, 0, 0, 0); }); L('#e8402f', 0.11, [[-0.58, 0.3], [-0.22, -0.25], [0.35, -0.25], [0, 0.3], [-0.58, 0.3]]); L('#e8402f', 0.11, [[-0.22, -0.25], [0, 0.3]]); L('#e8402f', 0.11, [[0.58, 0.3], [0.3, -0.5]]); L(INK, 0.1, [[0.18, -0.52], [0.45, -0.5]]); L(INK, 0.13, [[-0.4, -0.42], [-0.1, -0.42]]); },
    pool: function () { O(0, 0, 0.95, '#ff9d5c', 0.88, 0, 0.06); O(0, 0, 0.82, '#ffe08a', 0.75, 0, 0); O(0, 0, 0.72, '#62c7ee', 0.65, 0, 0.04); C('rgba(255,255,255,.7)', 0.05, -0.2, 0, 0.25, 3.5, 5.8); C('rgba(255,255,255,.7)', 0.05, 0.3, 0.3, 0.2, 3.5, 5.8); O(0.2, -0.2, 0.18, '#ffd23e', 0.15, 0, 0.04); O(0.33, -0.33, 0.11, '#ffd23e', 0, 0, 0.04); },
    tree: function () { B(-0.14, 0.2, 0.28, 0.75, 0.06, '#8a5a35'); leaf(0, -0.2, 0.52, '#3f9a55'); },
    bin: function () { P('#5c8f6a', [[-0.55, -0.4], [0.55, -0.4], [0.42, 0.95], [-0.42, 0.95]]); B(-0.68, -0.65, 1.36, 0.3, 0.12, '#79b088'); B(-0.18, -0.85, 0.36, 0.2, 0.06, '#79b088'); [-0.22, 0, 0.22].forEach(function (x) { L('#3f6b4b', 0.06, [[x, -0.15], [x * 0.85, 0.7]]); }); },
    bench: function () { L(INK, 0.12, [[-0.7, 0.1], [-0.7, 0.7]]); L(INK, 0.12, [[0.7, 0.1], [0.7, 0.7]]); [-0.5, -0.22, 0.12].forEach(function (y) { B(-0.95, y, 1.9, 0.22, 0.05, '#c98246', 0.05); }); },
    hydrant: function () { B(-0.42, -0.45, 0.84, 1.3, 0.12, '#e8402f'); O(0, -0.45, 0.45, '#ff6a55', 0.4); O(0, -0.9, 0.12, '#ffd34d'); O(-0.52, 0, 0.18, '#ffd34d'); O(0.52, 0, 0.18, '#ffd34d'); B(-0.6, 0.75, 1.2, 0.2, 0.05, '#b8291c'); },
    kiosk: function () { B(-0.75, -0.3, 1.5, 1.22, 0.05, '#fff1d0'); B(-0.52, 0, 1.04, 0.4, 0.03, '#58405f', 0.04); O(-0.2, 0.2, 0.12, '#ff9d5c', 0, 0, 0); O(0.15, 0.22, 0.1, '#8fce4c', 0, 0, 0); for (var i = 0; i < 6; i++) P(i % 2 ? '#fff' : '#ff5c6e', [[-0.62 + i * 0.207, -0.8], [-0.413 + i * 0.207, -0.8], [-0.633 + (i + 1) * 0.32 - 0.32 + 0.0, -0.2], [-0.95 + i * 0.317, -0.2]], 0.03); },
    fountain: function () { O(0, 0, 0.95, '#c9c3d6', 0, 0, 0.05); O(0, 0, 0.78, '#6fcaf0', 0, 0, 0.04); O(0, 0, 0.4, '#c9c3d6', 0, 0, 0.05); O(0, 0, 0.27, '#a9e4fb', 0, 0, 0.03); for (var i = 0; i < 8; i++) O(Math.cos(i * T / 8) * 0.56, Math.sin(i * T / 8) * 0.56, 0.07, '#fff', 0, 0, 0); },
    house: function () { B(0.35, -0.92, 0.22, 0.5, 0.02, '#a5523f', 0.05); B(-0.72, -0.12, 1.44, 1.05, 0.03, '#ffe3b8', 0.05); roof('#d95a45', '#b84634', 0, -0.1, 0.95, 0.75); win(-0.4, 0.25, 0.32, 0.34); win(0.42, 0.25, 0.32, 0.34); B(-0.14, 0.4, 0.28, 0.53, 0.04, '#5a86b8', 0.04); },
    house2: function () { B(-0.72, -0.12, 1.44, 1.05, 0.03, '#c5e2f0', 0.05); roof('#5f6fa8', '#4c598c', 0, -0.1, 0.95, 0.75); win(-0.38, 0.25, 0.34, 0.34); win(0.4, 0.25, 0.34, 0.34); B(-0.14, 0.4, 0.28, 0.53, 0.04, '#e8804f', 0.04); },
    shop: function () { B(-0.85, -0.85, 1.7, 1.75, 0.05, '#f6b6a0', 0.05); [-0.5, 0, 0.5].forEach(function (x) { win(x, -0.5, 0.28, 0.34); }); B(-0.7, 0.2, 0.75, 0.5, 0.03, '#bfe6f5', 0.04); B(0.25, 0.2, 0.35, 0.7, 0.03, '#7a4f3a', 0.04); for (var i = 0; i < 8; i++) B(-0.92 + i * 0.23, -0.12, 0.23, 0.28, 0.05, i % 2 ? '#fff' : '#3fa66b', 0.03); },
    mill: function () { P('#fff4dc', [[-0.32, -0.35], [0.32, -0.35], [0.5, 0.95], [-0.5, 0.95]], 0.05); P('#b84634', [[-0.4, -0.32], [0, -0.72], [0.4, -0.32]], 0.05); win(0, 0.25, 0.2, 0.24); B(-0.13, 0.6, 0.26, 0.35, 0.04, '#7a4f3a', 0.04); c.save(); c.translate(0, -0.32); c.rotate(0.5); for (var i = 0; i < 4; i++) { c.rotate(T / 4); B(0.08, 0.02, 0.62, 0.2, 0.02, '#f4d58c', 0.035); L(INK, 0.05, [[0, 0], [0.72, 0]]); } O(0, 0, 0.08, INK, 0, 0, 0); c.restore(); },
    church: function () { B(-0.15, -0.05, 1, 0.98, 0.02, '#fff8ea', 0.05); roof('#7c6a94', '#655479', 0.35, -0.02, 0.62, 0.42); B(-0.72, -0.35, 0.55, 1.28, 0.02, '#fffdf5', 0.05); P('#7c6a94', [[-0.8, -0.33], [-0.445, -0.98], [-0.09, -0.33]], 0.05); O(-0.445, -0.08, 0.14, '#ffe08a', 0, 0, 0.04); win(0.35, 0.35, 0.22, 0.42); B(-0.57, 0.5, 0.25, 0.43, 0.1, '#8a5a35', 0.04); },
    ship: function () { P('#3b6fb0', [[-0.95, -0.28], [0.55, -0.28], [1, 0], [0.55, 0.28], [-0.95, 0.28]], 0.05); P('#e9d3a4', [[-0.86, -0.18], [0.48, -0.18], [0.78, 0], [0.48, 0.18], [-0.86, 0.18]], 0.03); B(-0.62, -0.13, 0.7, 0.26, 0.04, '#fff', 0.03); O(-0.38, 0, 0.08, '#e8402f', 0, 0, 0.03); O(-0.12, 0, 0.08, '#e8402f', 0, 0, 0.03); },
    castle: function () { B(-0.7, -0.15, 1.4, 1.08, 0.02, '#cfc6d8', 0.05); [[-0.75, 0.5], [0.75, 0.5]].forEach(function (p) { B(p[0] - 0.2, -0.5, 0.4, 1.43, 0.02, '#ded7e6', 0.05); P('#4f7ec9', [[p[0] - 0.27, -0.48], [p[0], -0.98], [p[0] + 0.27, -0.48]], 0.05); win(p[0], -0.15, 0.13, 0.22); }); [-0.4, -0.13, 0.14].forEach(function (x) { B(x, -0.32, 0.18, 0.2, 0.01, '#cfc6d8', 0.04); }); B(-0.22, 0.35, 0.44, 0.58, 0.2, '#6b4630', 0.04); },
    hill: function () { c.beginPath(); c.moveTo(-0.98, 0.75); c.quadraticCurveTo(-0.6, -0.85, 0.1, -0.8); c.quadraticCurveTo(0.75, -0.6, 0.98, 0.75); c.closePath(); c.fillStyle = '#7cc05f'; c.fill(); edge(0.04); O(-0.2, -0.2, 0.4, 'rgba(255,255,255,.18)', 0.25, -0.4, 0); [[0.3, 0.1], [-0.5, 0.4], [0.55, 0.5]].forEach(function (p) { leaf(p[0], p[1], 0.12, '#3f9a55'); }); },
    stadium: function () { O(0, 0, 0.98, '#d8d3e2', 0.8, 0, 0.04); O(0, 0, 0.84, '#e2674f', 0.66, 0, 0.02); O(0, 0, 0.7, '#f2efe6', 0.53, 0, 0.02); B(-0.5, -0.32, 1, 0.64, 0.02, '#5cb85f', 0.02); L('#fff', 0.025, [[0, -0.32], [0, 0.32]]); C('#fff', 0.025, 0, 0, 0.12, 0, T); },
    mountain: function () { P('#8d86a8', [[-0.98, 0.85], [-0.4, -0.25], [-0.2, 0], [0.2, -0.95], [0.98, 0.85]], 0.04); P('#766f93', [[0.2, -0.95], [0.98, 0.85], [0.35, 0.85]], 0); P('#fff', [[-0.04, -0.42], [0.2, -0.95], [0.45, -0.4], [0.28, -0.5], [0.18, -0.32], [0.08, -0.5]], 0); }
  };
  // the cleaners, nose to the right
  var H = {
    robot: function () { B(-0.2, -0.97, 0.4, 1.94, 0.12, '#2d2a3a', 0); O(0, 0, 0.92, '#e9edf6', 0, 0, 0.05); O(0, 0, 0.72, '#cdd5e6', 0, 0, 0.03); O(-0.15, 0, 0.27, '#3b3a50', 0, 0, 0.03); O(-0.15, 0, 0.12, '#58e08c', 0, 0, 0); c.strokeStyle = '#2d2a3a'; c.lineWidth = 0.13; c.beginPath(); c.arc(0, 0, 0.88, -0.75, 0.75); c.stroke(); },
    cat: function () { c.strokeStyle = INK; c.lineWidth = 0.27; c.beginPath(); c.moveTo(-0.6, 0); c.quadraticCurveTo(-0.95, -0.1, -0.85, -0.55); c.stroke(); c.strokeStyle = '#f0923d'; c.lineWidth = 0.18; c.stroke(); [[0.35, 0.42], [0.35, -0.42], [-0.45, 0.42], [-0.45, -0.42]].forEach(function (p) { O(p[0], p[1], 0.2, '#fff', 0.13, 0, 0.05); }); O(-0.15, 0, 0.68, '#f0923d', 0.45, 0, 0.05); [-0.5, -0.22, 0.06].forEach(function (x) { L('#c96a1e', 0.09, [[x, -0.38], [x + 0.05, 0.02]]); }); P('#f0923d', [[0.42, -0.4], [0.35, -0.72], [0.72, -0.46]], 0.05); P('#f0923d', [[0.42, 0.4], [0.35, 0.72], [0.72, 0.46]], 0.05); O(0.56, 0, 0.42, '#f0923d', 0.44, 0, 0.05); O(0.8, 0, 0.17, '#fff', 0.22, 0, 0); O(0.93, 0, 0.06, '#ff7b8f', 0, 0, 0); },
    mower: function () { [[-0.6, 0.62], [-0.6, -0.62], [0.55, 0.55], [0.55, -0.55]].forEach(function (p, i) { B(p[0] - (i < 2 ? 0.28 : 0.2), p[1] - 0.14, i < 2 ? 0.56 : 0.4, 0.28, 0.08, '#2d2a3a', 0); }); B(-0.35, -0.85, 0.65, 1.7, 0.12, '#f2b32c', 0.05); B(-0.9, -0.42, 1.8, 0.84, 0.2, '#3fa455', 0.05); B(0.3, -0.33, 0.55, 0.66, 0.15, '#58c26f', 0.04); B(-0.62, -0.27, 0.5, 0.54, 0.12, '#2d2a3a', 0); C('#2d2a3a', 0.07, 0.1, 0, 0.2, 0, T); },
    sweeper: function () { [[-0.6, 0.5], [-0.6, -0.5], [0.45, 0.5], [0.45, -0.5]].forEach(function (p) { B(p[0] - 0.2, p[1] - 0.1, 0.4, 0.2, 0.05, '#2d2a3a', 0); }); [-0.42, 0.42].forEach(function (y) { for (var i = 0; i < 12; i++) L('#4d79b8', 0.05, [[0.72, y], [0.72 + Math.cos(i * T / 12) * 0.3, y + Math.sin(i * T / 12) * 0.3]]); O(0.72, y, 0.13, '#f2b32c', 0, 0, 0.03); }); B(-0.95, -0.48, 1.6, 0.96, 0.12, '#ff9b2f', 0.05); B(-0.85, -0.38, 0.95, 0.76, 0.08, '#fff', 0.03); B(0.25, -0.4, 0.28, 0.8, 0.08, '#bfe6f5', 0.04); [-0.6, -0.35, -0.1].forEach(function (x) { L('#ff9b2f', 0.09, [[x - 0.1, 0.33], [x + 0.1, -0.33]]); }); },
    ufo: function () { O(0, 0, 0.97, '#8f9bd0', 0, 0, 0.04); O(0, 0, 0.78, '#b9c3ea', 0, 0, 0.02); for (var i = 0; i < 10; i++) O(Math.cos(i * T / 10) * 0.87, Math.sin(i * T / 10) * 0.87, 0.07, i % 2 ? '#ffe066' : '#ff6f91', 0, 0, 0.02); O(0, 0, 0.46, '#6ee0c4', 0, 0, 0.04); shine(-0.18, -0.2, 0.14); }
  };
  function face(mode) {     // the cleaner's face sits on top, upright: angry, aiming or scared
    return function () {
      var wide = mode === 'flee' ? 0.17 : 0.14;
      [-1, 1].forEach(function (k) {
        O(k * 0.22, 0, wide, '#fff', wide * 1.15, 0, 0.035); O(k * 0.22 + (mode === 'flee' ? k * 0.02 : -k * 0.03), 0.02, mode === 'flee' ? 0.05 : 0.075, mode === 'aim' ? '#e8291c' : INK, 0, 0, 0);
        if (mode !== 'flee') L(INK, 0.075, [[k * 0.4, -0.23], [k * 0.08, -0.1]]);
      });
      if (mode === 'flee') O(0, 0.32, 0.11, INK, 0.14, 0, 0); else L(INK, 0.06, [[-0.16, 0.34], [0, 0.26], [0.16, 0.34]]);
    };
  }

  var UPRIGHT = {}; 'mug lamp plant teddy flower gnome pot can bush barrow grill kennel bike tree bin bench hydrant kiosk house house2 shop mill church castle hill mountain armchair'.split(' ').forEach(function (k) { UPRIGHT[k] = 1; });
  function use(fn) { return function (ctx) { c = ctx; fn(); }; }
  var BIG = { castle: 1, hill: 1, stadium: 1, mountain: 1, house: 1, shop: 1, church: 1, bus: 1, tree: 1, pool: 1, armchair: 1 };
  function item(kind) { return K.sprite('item-' + kind, 2.4, use(A[kind]), BIG[kind] ? 180 : 110); }
  function hunter(kind) { return K.sprite('hunter-' + kind, 2.4, use(H[kind]), 200); }
  function look(mode) { return K.sprite('face-' + mode, 1.4, use(face(mode)), 160); }
  // the same shape in one dark colour, to lie under a thing as its shadow
  function under(kind) { return K.sprite('under-' + kind, 2.4, function (x) { x.drawImage(item(kind).cv, -1.2, -1.2, 2.4, 2.4); x.globalCompositeOperation = 'source-in'; x.fillStyle = 'rgba(30,12,45,.26)'; x.fillRect(-1.2, -1.2, 2.4, 2.4); }, 50); }
  function shadow() { return K.sprite('shadow', 2.6, function (x) { var g = x.createRadialGradient(0, 0, 0.5, 0, 0, 1.25); g.addColorStop(0, 'rgba(20,10,40,.36)'); g.addColorStop(1, 'rgba(20,10,40,0)'); x.fillStyle = g; x.fillRect(-1.3, -1.3, 2.6, 2.6); }, 50); }

  // the bunny: a ball of fluff, then ears and face on top
  function hairs(x, n, r0, r1, w, cols, seed) {
    x.lineWidth = w; x.lineCap = 'round';
    for (var i = 0; i < n; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0; var a = seed / 4294967296 * T; seed = (seed * 1664525 + 1013904223) >>> 0; var k = seed / 4294967296, r = r0 + (r1 - r0) * k, b = 0.25 + k * 0.4;
      x.strokeStyle = cols[i % cols.length]; x.beginPath(); x.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); x.quadraticCurveTo(Math.cos(a + b * 0.3) * r, Math.sin(a + b * 0.3) * r, Math.cos(a + b) * r * 1.02, Math.sin(a + b) * r * 1.02); x.stroke();
    }
  }
  function fluff() { return K.sprite('fluff', 2.7, function (x) {
    hairs(x, 150, 0.98, 1.17, 0.035, ['#6f6690', '#8d84ad', '#a79fc4'], 7);
    var g = x.createRadialGradient(-0.3, -0.35, 0.1, 0, 0, 1.05); g.addColorStop(0, '#d9d2ec'); g.addColorStop(0.55, '#aaa1c9'); g.addColorStop(1, '#7c739f');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, T); x.fill();
    hairs(x, 210, 0.1, 0.98, 0.022, ['rgba(255,255,255,.4)', 'rgba(90,78,130,.4)', 'rgba(220,212,240,.5)'], 99);
  }, 150); }
  function ears() { return K.sprite('ears', 3.4, function (x) {
    [-1, 1].forEach(function (k) { x.save(); x.translate(k * 0.42, -0.85); x.rotate(k * 0.28);
      x.fillStyle = '#8d84ad'; x.beginPath(); x.ellipse(0, -0.28, 0.24, 0.56, 0, 0, T); x.fill(); x.strokeStyle = '#6f6690'; x.lineWidth = 0.05; x.stroke();
      x.fillStyle = '#f3a9c4'; x.beginPath(); x.ellipse(0, -0.26, 0.11, 0.38, 0, 0, T); x.fill(); x.restore(); });
  }, 110); }
  function bunnyFace(mood) { return K.sprite('bunny-' + mood, 1.7, function (x) { c = x;
    [-1, 1].forEach(function (k) {
      if (mood === 'ouch') { L(INK, 0.075, [[k * 0.42, -0.24], [k * 0.22, -0.12], [k * 0.42, 0]]); }
      else { O(k * 0.31, -0.12, 0.2, '#fff', 0.24, 0, 0.03); O(k * 0.29, -0.09, 0.115, INK, 0.14, 0, 0); O(k * 0.29 - 0.04, -0.15, 0.045, '#fff', 0, 0, 0); }
      O(k * 0.54, 0.16, 0.12, 'rgba(255,120,160,.55)', 0.08, 0, 0);
    });
    if (mood === 'eat') { O(0, 0.32, 0.2, '#7c2742', 0.22, 0, 0.04); O(0, 0.42, 0.13, '#ff7b9c', 0.09, 0, 0); B(-0.09, 0.12, 0.18, 0.13, 0.03, '#fff', 0.025); }
    else if (mood === 'ouch') O(0, 0.32, 0.12, INK, 0.1, 0, 0);
    else { C(INK, 0.045, -0.09, 0.2, 0.09, 0.1, 2.9); C(INK, 0.045, 0.09, 0.2, 0.09, 0.1, 2.9); B(-0.075, 0.28, 0.15, 0.13, 0.03, '#fff', 0.025); O(0, 0.15, 0.06, '#ff7b9c', 0.045, 0, 0); }
  }, 160); }

  // floors: one tile of 512 dots that repeats
  function floor(n) {
    var cv = K.canvas(512, 512), x = cv.getContext('2d'), s = 11, i, j;
    function rnd() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    // things near the edge are drawn on the other side as well, so the tile repeats without a seam
    function all(px, py, r, fn) { for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) { var X = px + a * 512, Y = py + b * 512; if (X > -r && X < 512 + r && Y > -r && Y < 512 + r) { x.save(); x.translate(X, Y); fn(); x.restore(); } } }
    function blobs(count, r, cols) { for (var q = 0; q < count; q++) { var bx = rnd() * 512, by = rnd() * 512, br = r * (0.4 + rnd() * 0.6), col = cols[q % cols.length]; all(bx, by, br, function () { x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, br, br * 0.8, 0, 0, T); x.fill(); }); } }
    if (n === 0) {          // dark boards under the sofa
      for (i = 0; i < 4; i++) for (j = 0; j < 2; j++) {
        var off = i % 2 * 128; x.fillStyle = ['#a3694a', '#99603f', '#ad7350', '#9f6646'][(i * 3 + j) % 4];
        [j * 256 + off, j * 256 + off - 512].forEach(function (X) { x.fillRect(X, i * 128, 256, 128); });
      }
      for (i = 0; i < 4; i++) { x.fillStyle = 'rgba(50,20,20,.4)'; x.fillRect(0, i * 128, 512, 4); for (j = 0; j < 2; j++) x.fillRect(j * 256 + i % 2 * 128, i * 128, 4, 128);
        x.strokeStyle = 'rgba(70,30,20,.16)'; x.lineWidth = 3; for (j = 0; j < 4; j++) { x.beginPath(); x.moveTo(0, i * 128 + 25 + j * 26); x.bezierCurveTo(170, i * 128 + 10 + j * 28, 340, i * 128 + 42 + j * 24, 512, i * 128 + 25 + j * 26); x.stroke(); } }
    } else if (n === 1) {   // a woven rug
      x.fillStyle = '#d9785f'; x.fillRect(0, 0, 512, 512);
      for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) { x.save(); x.translate(128 + i * 256, 128 + j * 256); [[118, '#e9a26f'], [88, '#f6cf94'], [58, '#cf6350'], [28, '#f6cf94']].forEach(function (d) { x.fillStyle = d[1]; x.beginPath(); x.moveTo(0, -d[0]); x.lineTo(d[0], 0); x.lineTo(0, d[0]); x.lineTo(-d[0], 0); x.fill(); }); x.restore(); }
      x.fillStyle = 'rgba(90,20,30,.09)'; for (i = 0; i < 64; i++) { x.fillRect(0, i * 8, 512, 3); }
    } else if (n === 2) {   // the lawn
      x.fillStyle = '#7cc25a'; x.fillRect(0, 0, 512, 512); blobs(26, 80, ['#74ba52', '#84ca61', '#6fb44e']);
      for (i = 0; i < 90; i++) { var gx = rnd() * 512, gy = rnd() * 512; all(gx, gy, 20, function () { x.strokeStyle = 'rgba(50,120,50,.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-6, -7); x.lineTo(-2, 4); x.moveTo(1, -11); x.lineTo(0, 4); x.moveTo(8, -6); x.lineTo(3, 4); x.stroke(); }); }
      for (i = 0; i < 16; i++) { var fx = rnd() * 512, fy = rnd() * 512; all(fx, fy, 20, function () { x.fillStyle = '#fff'; for (var p = 0; p < 5; p++) { x.beginPath(); x.arc(Math.cos(p * T / 5) * 5, Math.sin(p * T / 5) * 5, 4, 0, T); x.fill(); } x.fillStyle = '#ffd34d'; x.beginPath(); x.arc(0, 0, 3.4, 0, T); x.fill(); }); }
    } else if (n === 3) {   // streets and pavements
      x.fillStyle = '#cfc7bd'; x.fillRect(0, 0, 512, 512);
      x.fillStyle = 'rgba(120,105,110,.25)'; for (i = 0; i < 16; i++) { x.fillRect(i * 32, 0, 2, 512); x.fillRect(0, i * 32, 512, 2); }
      x.fillStyle = '#9ccb74'; K.box(x, 190, 190, 280, 280, 40); x.fill();
      x.fillStyle = '#6c6878'; x.fillRect(0, 26, 512, 108); x.fillRect(26, 0, 108, 512);
      x.fillStyle = '#efe9df'; x.fillRect(0, 20, 26, 6); x.fillRect(134, 20, 378, 6); x.fillRect(0, 134, 26, 6); x.fillRect(134, 134, 378, 6); x.fillRect(20, 134, 6, 378); x.fillRect(134, 134, 6, 378); x.fillRect(20, 0, 6, 20); x.fillRect(134, 0, 6, 20);
      x.fillStyle = '#ffe28a'; for (i = 0; i < 6; i++) { x.fillRect(158 + i * 60, 77, 32, 6); x.fillRect(77, 158 + i * 60, 6, 32); }
    } else {                // fields seen from high up
      x.fillStyle = '#8cc76a'; x.fillRect(0, 0, 512, 512);
      [[12, 12, 220, 150, '#e6cf6b'], [252, 12, 248, 220, '#79b558'], [12, 182, 220, 180, '#a8d67a'], [252, 252, 150, 248, '#d9b95c'], [422, 252, 78, 248, '#6cab52'], [12, 382, 220, 118, '#c5dd7d']].forEach(function (f, k) {
        x.fillStyle = f[4]; K.box(x, f[0], f[1], f[2], f[3], 14); x.fill(); x.save(); x.clip(); x.fillStyle = 'rgba(80,90,30,.13)'; for (i = 0; i < 40; i++) { if (k % 2) x.fillRect(f[0] + i * 14, f[1], 5, f[3]); else x.fillRect(f[0], f[1] + i * 14, f[2], 5); } x.restore();
      });
    }
    return cv;
  }
  root.Art = { item: item, hunter: hunter, look: look, shadow: shadow, under: under, fluff: fluff, ears: ears, face: bunnyFace, floor: floor, upright: UPRIGHT, kinds: Object.keys(A) };
})(window);
