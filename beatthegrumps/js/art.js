/* Beat the Grumps pictures, all drawn in code. One square is 1; things stand on y = 0.45. */
(function (root) {
  'use strict';
  var K = root.ActionKit, INK = '#241b3d', T = Math.PI * 2, c = null;
  function edge(e) { if (e === 0) return; c.strokeStyle = INK; c.lineWidth = e || 0.035; c.stroke(); }
  function O(x, y, r, col, ry, a, e) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, ry || r, a || 0, 0, T); c.fill(); edge(e); }
  function B(x, y, w, h, r, col, e) { c.fillStyle = col; K.box(c, x, y, w, h, r); c.fill(); edge(e); }
  function P(col, pts, e) { c.fillStyle = col; c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); edge(e); }
  function L(col, w, pts) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.stroke(); }
  function arc(col, w, x, y, r, a, b) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); }
  function use(fn) { return function (ctx) { c = ctx; fn(); }; }
  function eyes(x, y, g, r, on) { [-1, 1].forEach(function (k) { if (on) arc(INK, 0.03, x + k * g, y + 0.02, r, 3.4, 6); else { O(x + k * g, y, r, INK, r * 1.15, 0, 0); O(x + k * g - r * 0.3, y - r * 0.4, r * 0.36, '#fff', 0, 0, 0); } }); }
  function limb(col, w, pts) { L(INK, w + 0.06, pts); L(col, w, pts); }

  var COLOR = { drum: '#5fd16a', bells: '#ffd23e', trumpet: '#ff6a4d', bass: '#58b4ff', diva: '#ff7fd0', crash: '#b99bff' };
  // on = this moment they play: eyes shut, instrument moving
  var WHO = {
    drum: function (on) {
      O(-0.24, 0.36, 0.14, '#4db659', 0.07); O(0.24, 0.36, 0.14, '#4db659', 0.07); O(0, 0.08, 0.29, '#5fd16a', 0.28); O(0, -0.2, 0.31, '#6fdd79', 0.22);
      [-1, 1].forEach(function (k) { O(k * 0.17, -0.38, 0.115, '#6fdd79'); O(k * 0.17, -0.38, 0.075, '#fff', 0, 0, 0.02); }); if (on) [-1, 1].forEach(function (k) { O(k * 0.17, -0.38, 0.08, '#6fdd79', 0, 0, 0); L(INK, 0.03, [[k * 0.17 - 0.06, -0.37], [k * 0.17 + 0.06, -0.37]]); }); else eyes(0, -0.38, 0.17, 0.04);
      c.fillStyle = '#7a1f3a'; c.beginPath(); c.arc(0, -0.18, 0.13, 0.1, Math.PI - 0.1); c.closePath(); if (on) { c.fill(); edge(0.025); } else arc(INK, 0.03, 0, -0.24, 0.16, 0.5, 2.6);
      B(-0.32, 0.12, 0.64, 0.29, 0.05, '#e8402f'); O(0, 0.12, 0.32, '#fff4dc', 0.09); L('#ffd23e', 0.035, [[-0.3, 0.22], [-0.15, 0.38], [0, 0.22], [0.15, 0.38], [0.3, 0.22]]);
      var y = on ? 0.09 : -0.2; limb('#6fdd79', 0.06, [[-0.26, 0], [-0.42, y - 0.02]]); limb('#6fdd79', 0.06, [[0.26, 0], [0.42, y - 0.02]]); L(INK, 0.075, [[-0.44, y - 0.08], [-0.14, y + (on ? 0.02 : -0.14)]]); L(INK, 0.075, [[0.44, y - 0.08], [0.14, y + (on ? 0.02 : -0.14)]]); L('#e9b872', 0.04, [[-0.44, y - 0.08], [-0.14, y + (on ? 0.02 : -0.14)]]); L('#e9b872', 0.04, [[0.44, y - 0.08], [0.14, y + (on ? 0.02 : -0.14)]]);
    },
    bells: function (on) {
      c.strokeStyle = INK; c.lineWidth = 0.085; c.beginPath(); c.moveTo(0.2, 0.3); c.quadraticCurveTo(0.52, 0.32, 0.45, 0); c.stroke(); c.strokeStyle = '#ffb0b8'; c.lineWidth = 0.04; c.stroke();
      O(0, 0.14, 0.24, '#bfb6d6', 0.27); [-1, 1].forEach(function (k) { O(k * 0.24, -0.36, 0.17, '#bfb6d6'); O(k * 0.24, -0.36, 0.1, '#ffb0c4', 0, 0, 0); }); O(0, -0.18, 0.25, '#d2cae6', 0.22); eyes(0, -0.2, 0.1, 0.042, on); O(0, -0.1, 0.035, '#ff6f8f', 0, 0, 0); arc(INK, 0.022, 0, -0.08, 0.05, 0.4, 2.7);
      ['#ff5c6e', '#ffa63e', '#ffe14a', '#5fd16a', '#58b4ff'].forEach(function (col, i) { B(-0.37 + i * 0.15, 0.13 + i * 0.012, 0.135, 0.28 - i * 0.025, 0.03, col, 0.028); });
      var y = on ? 0.13 : -0.06; L(INK, 0.055, [[-0.22, -0.02], [-0.15, y]]); L(INK, 0.055, [[0.22, -0.02], [0.18, on ? -0.08 : 0.1]]); O(-0.15, y + 0.02, 0.05, '#fff', 0, 0, 0.022); O(0.18, on ? -0.06 : 0.12, 0.05, '#fff', 0, 0, 0.022);
    },
    trumpet: function (on) {
      L('#ff9a2e', 0.05, [[-0.1, 0.3], [-0.12, 0.42]]); L('#ff9a2e', 0.05, [[0.1, 0.3], [0.12, 0.42]]); P('#3f8f6f', [[-0.2, 0.05], [-0.52, -0.22], [-0.45, 0], [-0.56, 0.06], [-0.4, 0.15], [-0.45, 0.26], [-0.18, 0.24]]);
      O(0, 0.12, 0.28, '#fff', 0.26); O(-0.08, 0.14, 0.15, '#f3d9c0', 0.12, 0.3, 0.028); O(0.03, -0.22, 0.19, '#fff', 0.2); [[-0.07, -0.43, 0.08], [0.04, -0.47, 0.09], [0.14, -0.41, 0.07]].forEach(function (p) { O(p[0], p[1], p[2], '#e8402f', 0, 0, 0.028); }); O(0.12, -0.05, 0.055, '#e8402f', 0.08, 0, 0.028);
      if (on) arc(INK, 0.03, 0.07, -0.24, 0.04, 3.4, 6); else O(0.07, -0.26, 0.038, INK, 0, 0, 0); P('#ffb52e', [[0.17, -0.27], [0.28, -0.21], [0.17, -0.16]], 0.025);
      c.save(); c.translate(0.26, -0.2); c.rotate(on ? -0.42 : 0.12); L(INK, 0.1, [[0, 0], [0.24, 0]]); L('#ffd23e', 0.055, [[0, 0], [0.24, 0]]); P('#ffd23e', [[0.2, -0.03], [0.4, -0.15], [0.4, 0.15], [0.2, 0.03]]); O(0.4, 0, 0.05, '#e09a1c', 0.15); arc(INK, 0.03, 0.14, 0.05, 0.05, 0, Math.PI); c.restore();
      limb('#fff', 0.07, [[0.1, 0.08], [0.36, on ? -0.24 : -0.12]]);
    },
    bass: function (on) {
      O(-0.02, 0.12, 0.32, '#a8683d', 0.31); O(-0.24, -0.4, 0.09, '#a8683d'); O(0.14, -0.42, 0.09, '#a8683d'); O(-0.05, -0.22, 0.25, '#ba7848', 0.23); O(-0.05, -0.13, 0.115, '#efcf9d', 0.085, 0, 0); B(-0.23, -0.3, 0.16, 0.1, 0.03, INK, 0); B(-0.03, -0.3, 0.16, 0.1, 0.03, INK, 0); L(INK, 0.03, [[-0.1, -0.27], [0, -0.27]]); O(-0.05, -0.17, 0.04, INK, 0.028, 0, 0); arc(INK, 0.022, -0.05, -0.14, 0.05, 0.4, 2.7);
      c.save(); c.translate(0.2, 0.12); c.rotate(on ? 0.2 : 0.1); L(INK, 0.1, [[0, -0.1], [0, -0.62]]); L('#7a3f22', 0.055, [[0, -0.1], [0, -0.62]]); O(0, 0.14, 0.21, '#d9813a', 0.18); O(0, -0.08, 0.15, '#d9813a', 0.13); O(0, 0.03, 0.12, '#d9813a', 0.12, 0, 0); L('#fff4dc', 0.018, [[-0.02, 0.2], [-0.02, -0.6]]); L('#fff4dc', 0.018, [[0.025, 0.2], [0.025, -0.6]]); c.restore();
      limb('#ba7848', 0.09, [[-0.26, 0.02], [0.02, on ? 0.26 : 0.16], [0.18, on ? 0.2 : 0.12]]);
    },
    diva: function (on) {
      c.strokeStyle = INK; c.lineWidth = 0.13; c.beginPath(); c.moveTo(-0.2, 0.32); c.quadraticCurveTo(-0.55, 0.3, -0.44, -0.08); c.stroke(); c.strokeStyle = '#4a4470'; c.lineWidth = 0.075; c.stroke();
      P('#e0409f', [[-0.12, -0.02], [0.12, -0.02], [0.32, 0.42], [-0.32, 0.42]]); [[-0.12, 0.28], [0.05, 0.2], [0.15, 0.34], [-0.02, 0.35]].forEach(function (p) { O(p[0], p[1], 0.024, '#fff', 0, 0, 0); }); P('#4a4470', [[-0.24, -0.28], [-0.22, -0.52], [-0.05, -0.38]]); P('#4a4470', [[0.24, -0.28], [0.22, -0.52], [0.05, -0.38]]); O(0, -0.2, 0.25, '#4a4470', 0.21); O(0, -0.12, 0.13, '#efe9ff', 0.09, 0, 0); eyes(0, -0.23, 0.105, 0.045, on);
      if (on) O(0, -0.08, 0.06, '#7a1f3a', 0.075, 0, 0.022); else arc(INK, 0.022, 0, -0.14, 0.05, 0.4, 2.7); O(0, -0.155, 0.025, '#ff7fae', 0, 0, 0); P('#ffd23e', [[0.14, -0.45], [0.26, -0.5], [0.24, -0.38], [0.33, -0.32], [0.2, -0.32]], 0.022);
      limb('#4a4470', 0.07, [[0.12, 0.08], [0.26, on ? -0.02 : 0.05]]); if (on) limb('#4a4470', 0.07, [[-0.12, 0.06], [-0.38, -0.16]]); L(INK, 0.075, [[0.26, 0.06], [0.2, -0.05]]); O(0.17, -0.07, 0.07, '#c9d0e0', 0, 0, 0.028);
    },
    crash: function (on) {
      var i, a; c.fillStyle = '#7a5236'; c.beginPath(); for (i = 0; i <= 22; i++) { a = 2.5 + i / 22 * 4.42; var d = i % 2 ? 0.34 : 0.47; c.lineTo(Math.cos(a) * d, -0.06 + Math.sin(a) * d * 1.02); } c.closePath(); c.fill(); edge();
      O(-0.13, 0.41, 0.1, '#c98f5f', 0.05); O(0.13, 0.41, 0.1, '#c98f5f', 0.05); O(0, 0.16, 0.25, '#f2d3a6', 0.25); O(0, -0.13, 0.24, '#f7dfb9', 0.2); [-1, 1].forEach(function (k) { O(k * 0.2, -0.3, 0.07, '#c98f5f'); O(k * 0.15, -0.06, 0.045, 'rgba(255,110,120,.5)', 0.03, 0, 0); });
      eyes(0, -0.16, 0.095, 0.04, on); O(0, -0.08, 0.05, INK, 0.04, 0, 0); if (on) O(0, 0.0, 0.05, '#7a1f3a', 0.045, 0, 0.022); else arc(INK, 0.022, 0, -0.05, 0.05, 0.4, 2.7);
      [-1, 1].forEach(function (k) { var x = k * (on ? 0.09 : 0.36), y = on ? 0.17 : 0.1; limb('#f2d3a6', 0.07, [[k * 0.2, 0.08], [x, y]]); O(x, y, on ? 0.06 : 0.09, '#ffd23e', 0.24, k * 0.12); O(x, y, on ? 0.02 : 0.03, '#e09a1c', 0.07, k * 0.12, 0); });
      if (on) [[-0.3, -0.02], [0.3, -0.02], [-0.34, 0.2], [0.34, 0.2]].forEach(function (p) { L('#fff6c9', 0.035, [[p[0] * 0.8, 0.1 + (p[1] - 0.1) * 0.7], [p[0] * 1.35, 0.1 + (p[1] - 0.1) * 1.5]]); });
    }
  };
  function who(kind, on) { return K.sprite('who-' + kind + on, 1.3, use(function () { WHO[kind](on); }), 150); }

  // Grumps: grey and cross; `glad` is the same one in colour with a smile.
  function mood(x, y, s, glad) {
    if (glad) { [-1, 1].forEach(function (k) { arc(INK, 0.035 * s, x + k * 0.13 * s, y + 0.02, 0.06 * s, 3.3, 6.1); O(x + k * 0.22 * s, y + 0.1 * s, 0.05 * s, 'rgba(255,90,130,.5)', 0.03 * s, 0, 0); }); c.fillStyle = '#7a1f3a'; c.beginPath(); c.arc(x, y + 0.08 * s, 0.11 * s, 0, Math.PI); c.closePath(); c.fill(); edge(0.025); }
    else { [-1, 1].forEach(function (k) { O(x + k * 0.12 * s, y, 0.07 * s, '#fff', 0.075 * s, 0, 0.02); O(x + k * 0.11 * s, y + 0.02 * s, 0.035 * s, INK, 0, 0, 0); L(INK, 0.055 * s, [[x + k * 0.23 * s, y - 0.13 * s], [x + k * 0.04 * s, y - 0.055 * s]]); }); arc(INK, 0.035 * s, x, y + 0.23 * s, 0.09 * s, 3.6, 5.8); }
  }
  var GRUMP = {
    grump: function (g) { O(-0.12, 0.42, 0.09, INK, 0.05, 0, 0); O(0.12, 0.42, 0.09, INK, 0.05, 0, 0); c.beginPath(); c.moveTo(-0.29, 0.38); c.bezierCurveTo(-0.38, -0.5, 0.38, -0.5, 0.29, 0.38); c.closePath(); c.fillStyle = g ? '#ff9a4d' : '#8f8a9d'; c.fill(); edge(); O(-0.12, -0.14, 0.06, 'rgba(255,255,255,.3)', 0.035, -0.6, 0); mood(0, 0.02, 1, g); if (g) { L(INK, 0.05, [[-0.27, 0.12], [-0.42, -0.06]]); L(INK, 0.05, [[0.27, 0.12], [0.42, -0.06]]); } else { L(INK, 0.05, [[-0.27, 0.14], [-0.34, 0.27]]); L(INK, 0.05, [[0.27, 0.14], [0.34, 0.27]]); } },
    kid: function (g) { O(-0.09, 0.42, 0.07, INK, 0.045, 0, 0); O(0.09, 0.42, 0.07, INK, 0.045, 0, 0); O(0, 0.16, 0.24, g ? '#ffd84a' : '#a39eb0', 0.25); [-0.1, 0, 0.1].forEach(function (x) { L(INK, 0.04, [[x * 0.6, -0.08], [x * 1.4, -0.24]]); }); mood(0, 0.12, 0.85, g); },
    phones: function (g) { O(-0.12, 0.42, 0.09, INK, 0.05, 0, 0); O(0.12, 0.42, 0.09, INK, 0.05, 0, 0); B(-0.28, -0.22, 0.56, 0.62, 0.2, g ? '#5fd1c4' : '#7f8699'); mood(0, 0.06, 1, g); arc(INK, 0.1, 0, -0.03, 0.31, 3.35, 6.07); arc(g ? '#ff5c98' : '#d3433a', 0.055, 0, -0.03, 0.31, 3.35, 6.07); [-1, 1].forEach(function (k) { B(k * 0.32 - 0.075, -0.1, 0.15, 0.25, 0.06, g ? '#ff5c98' : '#d3433a'); }); },
    big: function (g) { O(-0.18, 0.43, 0.13, INK, 0.06, 0, 0); O(0.18, 0.43, 0.13, INK, 0.06, 0, 0); c.beginPath(); c.moveTo(-0.44, 0.38); c.bezierCurveTo(-0.6, -0.65, 0.6, -0.65, 0.44, 0.38); c.closePath(); c.fillStyle = g ? '#b07cf0' : '#746f85'; c.fill(); edge(0.045); O(0, 0.2, 0.26, g ? '#d9bcff' : '#908b9f', 0.17, 0, 0); mood(0, -0.08, 1.25, g); P('#fff', [[-0.12, 0.14], [-0.07, 0.03], [-0.03, 0.14]], g ? 0 : 0.02); },
    boss: function (g) { O(-0.16, 0.43, 0.13, '#7a4f3a', 0.06); O(0.16, 0.43, 0.13, '#7a4f3a', 0.06); P(g ? '#ff7fae' : '#8c7f94', [[-0.3, -0.12], [0.3, -0.12], [0.42, 0.4], [-0.42, 0.4]]); L('#fff', 0.03, [[0, -0.1], [0, 0.4]]); L(INK, 0.05, [[-0.32, 0.12], [0.32, 0.12]]); O(0, -0.28, 0.27, g ? '#ffcfa6' : '#b9b0b8', 0.25); mood(0, -0.3, 1.05, g); [[-0.2, -0.48], [0, -0.55], [0.2, -0.48]].forEach(function (p) { O(p[0], p[1], 0.1, g ? '#5fd16a' : '#6d6680', 0.075); }); P('#fff', [[-0.12, -0.2], [0, -0.23], [0.12, -0.2], [0.06, -0.15], [-0.06, -0.15]], 0.02); },
    // pushes a pram; the kids look out of it
    pram: function (g) { O(-0.2, 0.42, 0.07, INK, 0.045, 0, 0); O(-0.04, 0.42, 0.07, INK, 0.045, 0, 0); c.beginPath(); c.moveTo(-0.36, 0.38); c.bezierCurveTo(-0.42, -0.5, 0.14, -0.5, 0.1, 0.38); c.closePath(); c.fillStyle = g ? '#6fc7ff' : '#878399'; c.fill(); edge(); mood(-0.13, -0.06, 0.85, g); L(INK, 0.045, [[0, 0.12], [0.12, 0.04]]);
      [0.12, 0.23, 0.34].forEach(function (x, i) { O(x, 0.03 - (i % 2) * 0.05, 0.075, g ? '#ffd84a' : '#a39eb0', 0, 0, 0.025); O(x - 0.02, 0.02 - (i % 2) * 0.05, 0.013, INK, 0, 0, 0); O(x + 0.03, 0.02 - (i % 2) * 0.05, 0.013, INK, 0, 0, 0); });
      c.beginPath(); c.moveTo(0.02, 0.07); c.lineTo(0.46, 0.07); c.quadraticCurveTo(0.44, 0.32, 0.24, 0.32); c.quadraticCurveTo(0.04, 0.32, 0.02, 0.07); c.closePath(); c.fillStyle = g ? '#ff5c98' : '#8c4a63'; c.fill(); edge(); [0.12, 0.36].forEach(function (x) { O(x, 0.39, 0.065, '#fff', 0, 0, 0.03); }); },
    // top hat, monocle and nose in the air
    critic: function (g) { O(-0.1, 0.42, 0.09, INK, 0.05, 0, 0); O(0.1, 0.42, 0.09, INK, 0.05, 0, 0); B(-0.24, -0.24, 0.48, 0.64, 0.2, g ? '#58c48a' : '#6f7489'); P('#fff', [[-0.1, 0.2], [0.1, 0.2], [0, 0.4]], 0.025); P(g ? '#ff5c98' : '#3d3550', [[-0.12, 0.17], [0, 0.22], [0.12, 0.17], [0.12, 0.28], [0, 0.23], [-0.12, 0.28]], 0.022);
      mood(0, -0.04, 0.95, g); arc('#ffd23e', 0.032, 0.12, -0.04, 0.095, 0, T); L('#ffd23e', 0.02, [[0.21, -0.01], [0.23, 0.18]]); B(-0.33, -0.27, 0.66, 0.07, 0.03, '#2b2340', 0.03); B(-0.19, -0.54, 0.38, 0.3, 0.04, '#2b2340', 0.03); B(-0.19, -0.34, 0.38, 0.07, 0, g ? '#ff5c98' : '#a3334a', 0); },
    // a rain cloud on legs: its drops wash the good mood off the others
    moaner: function (g) { O(-0.1, 0.42, 0.08, INK, 0.045, 0, 0); O(0.1, 0.42, 0.08, INK, 0.045, 0, 0); L(INK, 0.05, [[-0.1, 0.25], [-0.1, 0.4]]); L(INK, 0.05, [[0.1, 0.25], [0.1, 0.4]]); var col = g ? '#a9e3ff' : '#5f6b8c', b = [[-0.24, 0.1, 0.17], [0.24, 0.1, 0.17], [-0.13, -0.12, 0.2], [0.14, -0.1, 0.19], [0, 0.1, 0.22]];
      b.forEach(function (p) { O(p[0], p[1], p[2], col); }); b.forEach(function (p) { O(p[0], p[1], p[2] - 0.018, col, 0, 0, 0); }); O(-0.16, -0.2, 0.08, 'rgba(255,255,255,.35)', 0.05, -0.5, 0); mood(0, 0.0, 1, g);
      if (!g) [[-0.35, 0.3], [0.35, 0.3], [-0.25, 0.4], [0.25, 0.4]].forEach(function (p) { P('#8fd0ff', [[p[0], p[1] - 0.09], [p[0] + 0.04, p[1]], [p[0], p[1] + 0.035], [p[0] - 0.04, p[1]]], 0.018); }); else [['#ff6a4d', 0.4], ['#ffd23e', 0.35], ['#5fd16a', 0.3]].forEach(function (q) { arc(q[0], 0.05, 0, -0.16, q[1], 3.7, 5.72); }); },
    baron: function (g) { P(g ? '#ff5c98' : '#57305c', [[-0.24, -0.14], [0.24, -0.14], [0.47, 0.42], [-0.47, 0.42]]); O(-0.14, 0.43, 0.12, INK, 0.05, 0, 0); O(0.14, 0.43, 0.12, INK, 0.05, 0, 0); B(-0.25, -0.12, 0.5, 0.5, 0.15, g ? '#8b7cf0' : '#4b4a63'); [0.05, 0.17, 0.29].forEach(function (y) { O(0, y, 0.03, '#ffd23e', 0, 0, 0.018); });
      [[-0.23, -0.1], [-0.08, -0.05], [0.08, -0.05], [0.23, -0.1]].forEach(function (p) { O(p[0], p[1], 0.095, '#fff', 0.075, 0, 0.025); }); O(0, -0.29, 0.25, g ? '#ffcfa6' : '#b3aebf', 0.23); mood(0, -0.31, 1, g); P('#fff', [[0, -0.21], [-0.24, -0.26], [-0.16, -0.16]], 0.022); P('#fff', [[0, -0.21], [0.24, -0.26], [0.16, -0.16]], 0.022);
      P('#ffd23e', [[-0.22, -0.46], [-0.24, -0.66], [-0.11, -0.56], [0, -0.69], [0.11, -0.56], [0.24, -0.66], [0.22, -0.46]], 0.03); O(0, -0.54, 0.035, '#e8402f', 0, 0, 0.018); }
  };
  var SIZE = { boss: 1.75, baron: 1.8, big: 1.12, kid: 0.85, pram: 1.1 };
  function grump(kind, glad) { return K.sprite('grump-' + kind + glad, 1.4, use(function () { GRUMP[kind](glad); }), SIZE[kind] > 1.5 ? 210 : 140); }
  function shadow() { return K.sprite('shade', 1.2, function (x) { x.fillStyle = 'rgba(15,8,35,.34)'; x.beginPath(); x.ellipse(0, 0, 0.36, 0.12, 0, 0, T); x.fill(); }, 60); }
  function glow(kind) { return K.sprite('glow-' + kind, 2.4, function (x) { var g = x.createRadialGradient(0, 0, 0.1, 0, 0, 1.15), n = parseInt((COLOR[kind] || '#ffffff').slice(1), 16), rgb = (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255); g.addColorStop(0, 'rgba(' + rgb + ',.55)'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = g; x.fillRect(-1.2, -1.2, 2.4, 2.4); }, 50); }
  function sound(kind) { return K.sprite('note-' + kind, 1, use(function () { L(INK, 0.17, [[0.12, 0.2], [0.12, -0.32], [0.34, -0.2]]); O(-0.02, 0.22, 0.19, COLOR[kind], 0.14, -0.35, 0.06); L(COLOR[kind], 0.08, [[0.12, 0.18], [0.12, -0.32], [0.34, -0.2]]); }), 70); }
  // the amplifier with its plug: what the grumps are after
  function amp(lit) { return K.sprite('amp' + lit, 3, use(function () {
    O(0, 0.42, 1.2, 'rgba(15,8,35,.35)', 0.16, 0, 0); [[-1.15, 0.62], [0.53, 0.62]].forEach(function (p) { B(p[0], -0.55, p[1], 0.98, 0.07, '#3d3260', 0.045); O(p[0] + 0.31, -0.28, 0.14, '#17102b', 0, 0, 0.03); O(p[0] + 0.31, 0.12, 0.23, '#17102b', 0, 0, 0.03); O(p[0] + 0.31, 0.12, lit ? 0.12 : 0.09, lit ? '#ff7fd0' : '#6d6190', 0, 0, 0); });
    B(-0.48, -0.26, 0.96, 0.68, 0.08, '#e8402f', 0.045); B(-0.38, -0.02, 0.76, 0.34, 0.04, '#7a1f2a', 0.03); [-0.27, -0.09, 0.09, 0.27].forEach(function (x, i) { O(x, -0.14, 0.05, ['#ffd23e', '#5fd16a', '#58b4ff', '#fff'][i], 0, 0, 0.02); }); P('#ffd23e', [[0.06, 0], [-0.13, 0.18], [-0.01, 0.18], [-0.07, 0.31], [0.13, 0.11], [0, 0.11]], 0.022);
  }), 100); }

  var LOOK = [   // ground, light spots, road edge, road, trees
    ['#3b2f66', '#4b3d80', '#251c47', '#6d5fa8', '#55c07a'], ['#1f4d52', '#2a6464', '#143539', '#c9a56b', '#4fbf76'], ['#2c3358', '#3a4370', '#1b2040', '#7d86ad', '#e07ab0'], ['#24543f', '#30694e', '#16382b', '#d6b878', '#7fd05a'],
    ['#4a2a55', '#5f386b', '#2e1838', '#b57f8f', '#ffb14a'], ['#1c4466', '#25577f', '#112c46', '#b9925f', '#5fd1c4'], ['#4b3b46', '#5f4b57', '#2f242c', '#a7a0b5', '#6fae5f'], ['#5a2350', '#742f66', '#371331', '#e0a24a', '#ff7fd0'],
    // on tour, and the world stars after that; the last word is what stands around there
    ['#2f5548', '#3b6a59', '#1d382f', '#c4a27e', '#ffb14a', 'books'], ['#c99d5e', '#dcb676', '#8f6a3b', '#f6e2b4', '#46b36a', 'palm'], ['#3a4152', '#485166', '#232834', '#9a8f8a', '#e0733d', 'bags'], ['#4a3038', '#5d3e47', '#2e1c22', '#b98d5c', '#6f9f6a', 'books'],
    ['#6f8fc4', '#86a5d6', '#49689b', '#eaf2ff', '#3f8f7a', 'pine'], ['#b5713f', '#c98552', '#7d4826', '#ecc48c', '#5f9f52', 'cactus'], ['#1d4a34', '#28603f', '#113022', '#b08a52', '#3fae55', 'fern'], ['#3f6fa8', '#4f86c2', '#294c7a', '#cfeaff', '#9fdcff', 'ice'],
    ['#1b3a5c', '#234a73', '#10253d', '#a9825a', '#ff8a5c', 'barrel'], ['#5b3a2e', '#70493a', '#3b241c', '#cda678', '#ff7a5c', 'stall'], ['#4a4a66', '#5a5a7a', '#2e2e44', '#d8cdb8', '#c9d0e0', 'vase'], ['#3b2466', '#4c3080', '#24143f', '#e29a5a', '#ff5ca8', 'tent'],
    ['#3a1f24', '#50292c', '#1f1013', '#8a6d6d', '#ff7a2e', 'lava'], ['#5a1a2a', '#722437', '#360e18', '#c98a4a', '#ffd23e', 'mask'], ['#2a2c44', '#363957', '#181a2c', '#8f93ad', '#c5c9de', 'crater'], ['#2a1a5e', '#3a2780', '#180e3a', '#ffcf5a', '#ff7fd0', 'speaker']];
  // What stands around, and on squares where nobody can play. k: the leaf colour of the place, v: 0..1 for variety.
  var PROP = {
    tree: function (k) { B(-0.06, 0.1, 0.12, 0.4, 0.03, '#5a3a45'); [[0, -0.2, 0.36], [-0.25, 0.02, 0.25], [0.25, 0.02, 0.25]].forEach(function (b) { O(b[0], b[1], b[2], k); }); [[0, -0.2, 0.34], [-0.25, 0.02, 0.23], [0.25, 0.02, 0.23]].forEach(function (b) { O(b[0], b[1], b[2], k, 0, 0, 0); }); O(-0.1, -0.32, 0.12, 'rgba(255,255,255,.22)', 0.08, -0.5, 0); },
    books: function (k, v) { ['#e8604c', '#ffd23e', '#58b4ff', '#5fd16a'].forEach(function (col, i) { var w = 0.62 - (i + Math.floor(v * 4)) % 3 * 0.09, x = -w / 2 + (i % 2 ? 0.04 : -0.04), y = 0.3 - i * 0.17; B(x, y, w, 0.17, 0.03, col); B(x + w - 0.1, y + 0.035, 0.08, 0.1, 0.01, '#fff4dc', 0.015); }); O(0.05, -0.3, 0.1, '#e8402f', 0.1); L('#4a7a3a', 0.035, [[0.05, -0.39], [0.1, -0.46]]); },
    palm: function (k) { L(INK, 0.15, [[-0.04, 0.46], [0, 0.1], [0.08, -0.24]]); L('#a8764a', 0.09, [[-0.04, 0.45], [0, 0.1], [0.08, -0.24]]); [-2.9, -2.2, -1.2, -0.4, 0.25, 2.95].forEach(function (a) { O(0.08 + Math.cos(a) * 0.22, -0.27 + Math.sin(a) * 0.17, 0.24, k, 0.085, a); }); O(0.02, -0.2, 0.06, '#7a4a2e', 0, 0, 0.022); O(0.14, -0.19, 0.06, '#7a4a2e', 0, 0, 0.022); },
    bags: function (k) { B(-0.36, 0, 0.44, 0.42, 0.06, '#3f8f9a'); L('#ffd23e', 0.05, [[-0.25, 0.02], [-0.25, 0.4]]); L('#ffd23e', 0.05, [[-0.04, 0.02], [-0.04, 0.4]]); B(0.04, 0.14, 0.32, 0.28, 0.05, k); arc(INK, 0.045, 0.2, 0.13, 0.08, Math.PI, T); B(-0.28, -0.24, 0.34, 0.23, 0.05, '#b5588f'); arc(INK, 0.045, -0.11, -0.25, 0.08, Math.PI, T); },
    pine: function (k) { B(-0.06, 0.28, 0.12, 0.18, 0.02, '#6a4632'); [[0.34, 0.34, 0], [0.28, 0.12, -0.2], [0.2, -0.1, -0.4]].forEach(function (p) { P(k, [[-p[0], p[1]], [0, p[2]], [p[0], p[1]]]); P('#fff', [[-p[0] * 0.5, (p[1] + p[2]) / 2], [0, p[2]], [p[0] * 0.5, (p[1] + p[2]) / 2], [p[0] * 0.2, (p[1] + p[2]) / 2 - 0.03], [0, (p[1] + p[2]) / 2 + 0.05], [-p[0] * 0.2, (p[1] + p[2]) / 2 - 0.03]], 0); }); },
    cactus: function (k) { O(0, 0.44, 0.3, 'rgba(60,25,10,.3)', 0.07, 0, 0); limb(k, 0.12, [[-0.02, 0.12], [-0.28, 0.12], [-0.28, -0.12]]); limb(k, 0.12, [[0.02, 0.02], [0.27, 0.02], [0.27, -0.2]]); limb(k, 0.22, [[0, 0.38], [0, -0.28]]); [[-0.05, -0.2], [0.05, 0], [-0.04, 0.2]].forEach(function (p) { L('rgba(255,255,255,.55)', 0.02, [[p[0], p[1]], [p[0], p[1] + 0.07]]); }); O(0.02, -0.42, 0.075, '#ff6f9f', 0, 0, 0.025); },
    fern: function (k) { [-2.7, -2.15, -1.57, -1, -0.45].forEach(function (a, i) { O(Math.cos(a) * 0.24, 0.28 + Math.sin(a) * 0.34, 0.31, i % 2 ? k : '#2f8f48', 0.1, a); }); [[-0.1, 0.14, '#ff6f5c'], [0.13, 0.05, '#ffd23e']].forEach(function (f) { [0, 1.26, 2.5, 3.77, 5].forEach(function (a) { O(f[0] + Math.cos(a) * 0.07, f[1] + Math.sin(a) * 0.07, 0.05, f[2], 0, 0, 0.018); }); O(f[0], f[1], 0.04, '#fff', 0, 0, 0); }); },
    ice: function (k) { P(k, [[-0.36, 0.4], [-0.3, 0], [-0.17, -0.12], [-0.08, 0.4]]); P('#e6f8ff', [[-0.16, 0.42], [-0.13, -0.28], [0.03, -0.5], [0.17, -0.22], [0.16, 0.42]]); P(k, [[0.12, 0.42], [0.19, 0.04], [0.29, -0.06], [0.37, 0.4]]); L('#fff', 0.045, [[-0.04, -0.28], [-0.05, 0.12]]); },
    barrel: function (k) { O(0, 0.12, 0.3, '#9a5f36', 0.33); L('#4a4458', 0.07, [[-0.28, 0], [0.28, 0]]); L('#4a4458', 0.07, [[-0.28, 0.26], [0.28, 0.26]]); O(0, -0.17, 0.22, '#c98a55', 0.07); O(0.03, -0.27, 0.15, k, 0.09, -0.3); O(-0.02, -0.29, 0.02, INK, 0, 0, 0); P(k, [[0.15, -0.3], [0.29, -0.42], [0.27, -0.22]], 0.028); },
    stall: function (k) { L(INK, 0.06, [[-0.32, 0.4], [-0.32, -0.2]]); L(INK, 0.06, [[0.32, 0.4], [0.32, -0.2]]); B(-0.36, 0.1, 0.72, 0.32, 0.04, '#a8683c'); ['#ff6a4d', '#ffd23e', '#5fd16a', '#ff9a4d'].forEach(function (col, i) { O(-0.24 + i * 0.16, 0.08, 0.085, col, 0, 0, 0.025); }); for (var i = 0; i < 5; i++) P(i % 2 ? '#fff' : k, [[-0.4 + i * 0.16, -0.16], [-0.32 + i * 0.128, -0.42], [-0.192 + i * 0.128, -0.42], [-0.24 + i * 0.16, -0.16]], 0.025); },
    vase: function (k, v) { B(-0.25, 0.2, 0.5, 0.23, 0.03, '#e9e2d2'); B(-0.3, 0.14, 0.6, 0.09, 0.02, '#fff'); var col = v < 0.5 ? '#4f86d9' : '#d9604f'; O(0, -0.1, 0.21, col, 0.24); B(-0.09, -0.42, 0.18, 0.13, 0.03, col); L('#ffe9a3', 0.04, [[-0.18, -0.12], [-0.09, -0.04], [0, -0.12], [0.09, -0.04], [0.18, -0.12]]); },
    tent: function (k) { P('#fff', [[-0.38, 0.42], [-0.34, 0], [0.34, 0], [0.38, 0.42]]); [-0.36, -0.08, 0.2].forEach(function (x) { P(k, [[x, 0.42], [x * 0.9, 0], [x * 0.9 + 0.14, 0], [x + 0.15, 0.42]], 0); }); P(INK, [[-0.09, 0.42], [0, 0.1], [0.09, 0.42]], 0); P(k, [[-0.42, 0.03], [0, -0.38], [0.42, 0.03]]); L(INK, 0.035, [[0, -0.38], [0, -0.52]]); P('#ffd23e', [[0, -0.52], [0.16, -0.47], [0, -0.42]], 0.02); },
    lava: function (k) { P('#4d3a40', [[-0.4, 0.42], [-0.3, 0.02], [-0.12, -0.24], [0.14, -0.26], [0.32, 0.04], [0.4, 0.42]]); P(k, [[-0.12, -0.24], [0.14, -0.26], [0.09, -0.06], [0.14, 0.18], [0.03, 0.06], [-0.05, 0.28], [-0.07, -0.04]], 0.025); O(0.01, -0.25, 0.13, '#ffd23e', 0.045, 0, 0.022); O(-0.14, -0.42, 0.05, k, 0, 0, 0.02); O(0.16, -0.46, 0.035, '#ffd23e', 0, 0, 0.018); },
    mask: function (k) { L(INK, 0.08, [[0, 0.42], [0, 0.1]]); O(0, 0.43, 0.2, '#6d3a2a', 0.05); [[-0.13, -0.16, '#fff4dc', 1], [0.15, -0.04, k, 0]].forEach(function (m) { c.beginPath(); c.moveTo(m[0] - 0.21, m[1] - 0.2); c.quadraticCurveTo(m[0], m[1] - 0.12, m[0] + 0.21, m[1] - 0.2); c.quadraticCurveTo(m[0] + 0.23, m[1] + 0.2, m[0], m[1] + 0.26); c.quadraticCurveTo(m[0] - 0.23, m[1] + 0.2, m[0] - 0.21, m[1] - 0.2); c.fillStyle = m[2]; c.fill(); edge(); [-1, 1].forEach(function (s) { O(m[0] + s * 0.09, m[1] - 0.03, 0.035, INK, 0.05, 0, 0); }); if (m[3]) arc(INK, 0.035, m[0], m[1] + 0.06, 0.09, 0.3, 2.84); else arc(INK, 0.035, m[0], m[1] + 0.19, 0.09, 3.5, 5.9); }); },
    crater: function (k, v) { if (v < 0.55) { O(0, 0.18, 0.4, k, 0.24); O(0, 0.14, 0.29, '#5a5e7a', 0.15); O(0.03, 0.18, 0.2, '#454963', 0.09, 0, 0); return; } O(0, 0.3, 0.36, k, 0.14); L(INK, 0.05, [[0, 0.28], [0, -0.44]]); P('#ff7fd0', [[0, -0.44], [0.32, -0.34], [0, -0.2]]); O(0.1, -0.33, 0.045, '#fff', 0, 0, 0); },
    speaker: function (k) { B(-0.28, -0.44, 0.56, 0.88, 0.07, '#2b2147', 0.045); O(0, -0.23, 0.13, '#6d5fa8', 0, 0, 0.03); O(0, -0.23, 0.05, '#fff', 0, 0, 0); O(0, 0.15, 0.21, '#6d5fa8', 0, 0, 0.03); O(0, 0.15, 0.1, k, 0, 0, 0.025); }
  };
  // The place of a level, painted once for each window size. o: left, top, tile, foot (where the board ends)
  function place(w, h, o, level, dpr) {
    var cv = K.canvas(w * dpr, h * dpr), x = cv.getContext('2d'), s = 11 + level, t = o.tile, R = root.Rules, l = R.LEVELS[level], k = LOOK[level], i, j, g;
    function rnd() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    x.scale(dpr, dpr); x.fillStyle = k[0]; x.fillRect(0, 0, w, h);
    for (i = 0; i < 40; i++) { x.fillStyle = k[1]; x.globalAlpha = 0.4; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, t * (0.5 + rnd() * 1.6), t * (0.2 + rnd() * 0.5), 0, 0, T); x.fill(); } x.globalAlpha = 1;
    // coloured lamps shine on the ground
    ['255,110,190', '90,190,255', '255,200,80', '120,240,150'].forEach(function (col, n) { var X = w * (n % 2 ? 0.86 : 0.12), Y = h * (0.12 + n * 0.25), r = Math.max(w * 0.4, 240); g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, 'rgba(' + col + ',.22)'); g.addColorStop(1, 'rgba(' + col + ',0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    x.save(); x.translate(o.left, o.top); x.scale(t, t); x.lineCap = x.lineJoin = 'round';
    var prop = PROP[k[5] || 'tree'], ways = l.way2 ? [l.way, l.way2] : [l.way];
    function way(col, wd, dy) { ways.forEach(function (w) { one(w, col, wd, dy); }); }
    function one(w, col, wd, dy) { x.strokeStyle = col; x.lineWidth = wd; x.beginPath(); w.forEach(function (p, n) { var q = p.slice(); if (!n) { if (q[0] < 0) q[0] = -20; if (q[0] > 8) q[0] = 28; if (q[1] < 0) q[1] = -4; } if (n) x.lineTo(q[0], q[1] + dy); else x.moveTo(q[0], q[1] + dy); }); x.stroke(); }
    way(k[2], 1.0, 0.05); way(k[3], 0.82, 0); x.globalAlpha = 0.22; way('#fff', 0.72, -0.02); x.globalAlpha = 0.35; way(k[3], 0.66, 0.01); x.globalAlpha = 1;
    for (i = 0; i < 90; i++) { var road = l.paths[i % l.paths.length], p = road.at(rnd() * road.length); x.fillStyle = i % 2 ? 'rgba(20,10,40,.16)' : 'rgba(255,255,255,.2)'; x.beginPath(); x.ellipse(p.x + (rnd() - 0.5) * 0.6, p.y + (rnd() - 0.5) * 0.6, 0.05 + rnd() * 0.06, 0.03 + rnd() * 0.03, 0, 0, T); x.fill(); }
    for (i = 0; i < R.COLS; i++) for (j = 0; j < R.ROWS; j++) if (!l.road[i + ',' + j] && !l.full[i + ',' + j]) { x.fillStyle = 'rgba(255,255,255,.075)'; K.box(x, i + 0.07, j + 0.07, 0.86, 0.86, 0.17); x.fill(); }
    (l.block || []).slice().sort(function (a, b) { return a[1] - b[1]; }).forEach(function (b) { c = x; x.save(); x.translate(b[0] + 0.5, b[1] + 0.48); O(0, 0.42, 0.4, 'rgba(15,8,35,.3)', 0.1, 0, 0); prop(k[4], rnd()); x.restore(); });
    x.restore();
    // trees and lamps beside the board where there is room
    var list = []; for (i = 0; i < w * h / 7000; i++) { var X = rnd() * w, Y = rnd() * h; if (X > o.left - t * 0.6 && X < o.left + t * (R.COLS + 0.6)) continue; if (ways.some(function (w) { var q = w[0], side = q[0] < 0 ? X < o.left : q[0] > 8 ? X > o.left : false; return side && Math.abs(Y + t * 0.3 - (o.top + q[1] * t)) < t * 1.2; })) continue; list.push([X, Y, rnd()]); }
    list.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (q) { c = x; x.save(); x.translate(q[0], q[1]); x.scale(t, t); O(0, 0.5, 0.36, 'rgba(15,8,35,.3)', 0.1, 0, 0); if (q[2] < 0.78) { prop(k[4], q[2] / 0.78); } else { L(INK, 0.09, [[0, 0.5], [0, -0.6]]); L('#6d6190', 0.045, [[0, 0.5], [0, -0.6]]); O(0, -0.7, 0.16, '#ffe9a3'); g = x.createRadialGradient(0, -0.7, 0.1, 0, -0.7, 0.9); g.addColorStop(0, 'rgba(255,230,150,.4)'); g.addColorStop(1, 'rgba(255,230,150,0)'); x.fillStyle = g; x.fillRect(-1, -1.7, 2, 2); } x.restore(); });
    // a string of lights along the top
    for (var a = -1; a < 3; a++) { x.strokeStyle = INK; x.lineWidth = 2.5; x.beginPath(); for (i = 0; i <= 20; i++) { var u = i / 20, sx = (a + u) * w / 2 + w * 0.1, sy = 56 + Math.sin(u * Math.PI) * 16; if (i) x.lineTo(sx, sy); else x.moveTo(sx, sy); } x.stroke(); }
    return cv;
  }
  root.Art = { who: who, grump: grump, SIZE: SIZE, COLOR: COLOR, shadow: shadow, glow: glow, note: sound, amp: amp, place: place };
})(window);
