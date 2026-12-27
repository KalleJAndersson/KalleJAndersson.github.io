/* Axe Questions Later: every picture, drawn in code once and then only copied (shared/actionkit.js).
 * Sizes are in the world's own measure. Things that stand on the ground have their foot at 0, 0. */
(function () {
  'use strict';
  var K = window.ActionKit, INK = '#33233f', T = Math.PI * 2;
  function path(c, d, fill, line, w) { var p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (line !== 0) { c.strokeStyle = line || INK; c.lineWidth = w || 3; c.stroke(p); } }
  function oval(c, x, y, a, b, fill, line, turn, w) { c.beginPath(); c.ellipse(x, y, a, b, turn || 0, 0, T); if (fill) { c.fillStyle = fill; c.fill(); } if (line !== 0) { c.strokeStyle = line || INK; c.lineWidth = w || 3; c.stroke(); } }
  // A picture whose foot (0, 0) sits low in the square, so tall things fit.
  function stand(key, size, foot, paint) { var s = K.sprite(key, size, function (c) { c.translate(0, foot); paint(c); }, 2.4); s.foot = foot; return s; }
  function put(c, s, x, y, k, turn, flip) {
    if (!turn && !flip) { K.put(c, s, x, y - (s.foot || 0) * k, k); return; }
    c.save(); c.translate(x, y); if (turn) c.rotate(turn); if (flip) c.scale(-1, 1); K.put(c, s, 0, -(s.foot || 0) * k, k); c.restore();
  }

  // ---------- what grows ----------
  function trunk(c, w, h, a, b) { path(c, 'M' + -w + ' 0Q' + -w * 0.7 + ' ' + -h / 2 + ' ' + -w * 0.7 + ' ' + -h + 'L' + w * 0.7 + ' ' + -h + 'Q' + w * 0.7 + ' ' + -h / 2 + ' ' + w + ' 0Q0 6 ' + -w + ' 0Z', a); path(c, 'M' + w * 0.25 + ' ' + -h * 0.8 + 'L' + w * 0.4 + ' -3', 0, b, 3); }
  var PINE = 'M0 -104L22 -72L13 -73L31 -46L19 -47L38 -17Q0 -7 -38 -17L-19 -47L-31 -46L-13 -73L-22 -72Z';
  var ROUND = 'M-14 -26Q-40 -24 -39 -48Q-42 -70 -22 -76Q-12 -97 10 -91Q32 -90 33 -70Q46 -56 36 -40Q28 -24 8 -28Q-3 -20 -14 -26Z';
  var STONE = 'M-28 -2Q-35 -18 -22 -33Q-8 -46 9 -40Q28 -34 30 -15Q32 2 18 4Q-12 8 -28 -2Z';
  var BUSH = 'M-25 0Q-36 -12 -25 -23Q-20 -38 -3 -35Q14 -42 21 -27Q35 -19 26 -3Q14 6 0 3Q-14 7 -25 0Z';
  var GEM = 'M-25 0L-29 -22L-17 -34L-10 -20L-11 -46L1 -60L12 -45L11 -22L19 -36L29 -23L25 0Q0 9 -25 0Z';
  function thing(kind, look) {
    if (kind === 'tree') return look % 3 === 2
      ? stand('tree2', 124, 50, function (c) { trunk(c, 9, 34, '#b07a4f', '#7d5138'); path(c, ROUND, '#79b84a'); path(c, 'M-30 -52Q-28 -70 -14 -70Q-4 -86 10 -80', 0, '#a6d86a', 6); path(c, 'M-8 -40q8 6 16 0M12 -56q8 5 14 -1', 0, '#4f8f3b', 3); })
      : stand('tree' + look % 3, 124, 56, function (c) { var a = look % 3 ? ['#2f8a68', '#4db487', '#1f6a54'] : ['#3f9b55', '#69c46a', '#2b7747']; trunk(c, 8, 24, '#9a6745', '#6d452f'); path(c, PINE, a[0]); path(c, 'M-3 -92L-14 -76M-8 -66L-22 -49M-8 -40L-27 -20', 0, a[1], 6); path(c, 'M10 -72Q4 -67 -4 -68M16 -46Q6 -40 -4 -42', 0, a[2], 4); });
    if (kind === 'rock') return stand('rock' + look % 2, 84, 18, function (c) { if (look % 2) c.scale(-1, 0.92); path(c, STONE, '#97a1b5'); path(c, 'M-22 -20Q-14 -36 4 -35', 0, '#d0d7e4', 6); path(c, 'M8 -26L14 -16L9 -8M-10 -14L-15 -6', 0, '#667089', 3); });
    if (kind === 'bush') return stand('bush', 84, 18, function (c) { path(c, BUSH, '#4aa35a'); path(c, 'M-20 -20Q-14 -31 -3 -29', 0, '#86d07c', 5); [[-13, -12], [2, -22], [14, -10], [-1, -6], [17, -23]].forEach(function (b) { oval(c, b[0], b[1], 5.5, 5.5, '#e8406a', INK, 0, 2); oval(c, b[0] - 1.5, b[1] - 2, 1.6, 1.6, '#ffd0dc', 0); }); });
    return stand('crystal', 110, 26, function (c) { path(c, GEM, '#9d7bf0'); path(c, 'M1 -58L1 -8M-17 -32L-15 -4M19 -34L16 -4', 0, '#6e4fc9', 3); path(c, 'M-5 -44L-5 -18M-23 -22L-21 -8M13 -26L12 -12', 0, '#e2d4ff', 4); });
  }
  function left(kind) {
    if (kind === 'tree') return stand('ltree', 64, 10, function (c) { path(c, 'M-15 2L-12 -13L12 -13L15 2Q0 9 -15 2Z', '#9a6745'); oval(c, 0, -13, 12, 5.5, '#e7bd87'); oval(c, 0, -13, 5, 2.2, 0, '#b07a4f', 0, 2); });
    if (kind === 'rock') return stand('lrock', 64, 6, function (c) { oval(c, -11, -3, 9, 7, '#97a1b5'); oval(c, 9, -1, 11, 7, '#aeb7c8'); oval(c, 0, -9, 6, 5, '#c4ccd9'); });
    if (kind === 'bush') return stand('lbush', 64, 6, function (c) { path(c, 'M0 2L-12 -13M0 2L2 -17M0 2L14 -10M-7 -7L-14 -5M8 -5L11 -14', 0, INK, 6); path(c, 'M0 2L-12 -13M0 2L2 -17M0 2L14 -10M-7 -7L-14 -5M8 -5L11 -14', 0, '#8a6244', 3); });
    return stand('lcrystal', 64, 6, function (c) { path(c, 'M-15 1L-10 -10L-4 1ZM-1 3L5 -13L12 2Z', '#9d7bf0'); });
  }

  // ---------- ghosts ----------
  function eyes(c, y, gap, r, cross) {
    [-1, 1].forEach(function (s) { oval(c, s * gap, y, r, r * 1.15, '#fff', 0); oval(c, s * gap + 0.8, y + r * 0.2, r * 0.52, r * 0.6, '#2a1c49', 0); });
    c.strokeStyle = '#2a1c49'; c.lineWidth = r * 0.55; if (cross) [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * (gap + r * 1.1), y - r * 1.7); c.lineTo(s * (gap - r * 0.9), y - r * 0.85); c.stroke(); });
  }
  function mist(c, y0, y1, a, b) { var g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  function ghost(kind, hot) {
    var L = hot ? '#fff' : 0;
    return stand('g' + kind + (hot ? 'h' : ''), kind === 'oak' ? 230 : 124, kind === 'oak' ? 84 : 46, function (c) {
      if (kind === 'tree') { path(c, 'M0 -100L22 -70L14 -71L31 -44L22 -45L37 -14Q38 4 28 6Q20 -4 11 5Q0 14 -10 5Q-20 -4 -28 6Q-38 4 -37 -14L-22 -45L-31 -44L-14 -71L-22 -70Z', L || mist(c, -100, 8, '#a9ffd6', 'rgba(52,180,140,.75)'), '#e4fff3', 3); eyes(c, -36, 9, 6.5, true); path(c, 'M-8 -20Q0 -27 8 -20', 0, '#2a1c49', 3.5); }
      if (kind === 'rock') { path(c, 'M-28 -4Q-36 -22 -22 -40Q-6 -54 12 -46Q31 -38 31 -14Q31 4 18 4Q8 -4 0 5Q-10 12 -18 3Q-25 4 -28 -4Z', L || mist(c, -50, 8, '#d5e3ff', 'rgba(104,134,214,.8)'), '#f1f6ff', 3); path(c, 'M14 -40L20 -30L15 -24', 0, '#7c93cc', 3); eyes(c, -25, 10, 6.5, true); path(c, 'M-9 -9L-4 -13L0 -9L4 -13L9 -9', 0, '#2a1c49', 3); }
      if (kind === 'bush') { oval(c, 0, -13, 13, 13, L || mist(c, -26, 0, '#ffc0d4', '#ff5f93'), '#fff0f5', 0, 2.5); path(c, 'M0 -26Q4 -36 13 -34Q10 -26 0 -26Z', '#8ff0a8', '#e4fff3', 2); eyes(c, -14, 5, 4, true); path(c, 'M-4 -5Q0 -1 4 -5Z', '#2a1c49', 0); }
      if (kind === 'crystal') { path(c, 'M-22 -2L-28 -28L-15 -40L-9 -28L-8 -54L2 -68L12 -52L11 -28L19 -40L29 -27L24 -2Q14 8 8 -1Q0 10 -8 0Q-14 8 -22 -2Z', L || mist(c, -66, 6, '#f3dcff', 'rgba(160,92,255,.85)'), '#fdf4ff', 3); eyes(c, -22, 8, 6, true); oval(c, 0, -9, 3.5, 4, '#2a1c49', 0); }
      if (kind === 'wisp') { path(c, 'M0 -38Q3 -27 11 -20Q19 -8 12 0Q6 -4 0 4Q-6 -4 -12 0Q-19 -8 -11 -20Q-3 -27 0 -38Z', L || mist(c, -38, 4, '#f4ffff', '#7fdcff'), '#ffffff', 2.5); eyes(c, -13, 5, 3.8); }
      if (kind === 'oak') {
        path(c, 'M-40 2Q-26 -40 -36 -62Q-64 -58 -84 -80Q-62 -74 -52 -84Q-66 -110 -40 -120Q-30 -146 0 -138Q34 -148 44 -118Q70 -106 52 -84Q64 -74 86 -82Q66 -56 38 -62Q28 -40 42 2Q30 12 20 0Q10 14 0 3Q-10 14 -20 0Q-30 12 -40 2Z', L || mist(c, -140, 10, '#baffc9', 'rgba(38,140,112,.9)'), '#eafff2', 4);
        path(c, 'M-30 -110Q-14 -128 4 -124M18 -118Q34 -114 38 -102', 0, L || '#7fe8ad', 5); eyes(c, -62, 16, 11, true); path(c, 'M-22 -32L-14 -40L-7 -32L0 -40L7 -32L14 -40L22 -32Q0 -14 -22 -32Z', '#2a1c49', 0);
      }
    });
  }

  // ---------- the beaver and its things ----------
  function beaver(mood) {
    return stand('beaver' + mood, 96, 24, function (c) {
      path(c, 'M-10 -8Q-32 -16 -37 -2Q-36 12 -14 4Z', '#6b4630'); path(c, 'M-31 -7L-22 4M-23 -11L-15 0M-32 3L-20 -9', 0, '#4c2f22', 2);
      oval(c, -8, 0, 7, 4.5, '#6b4630'); oval(c, 9, 0, 7, 4.5, '#6b4630');
      path(c, 'M-18 -6Q-21 -34 0 -36Q21 -34 18 -6Q0 5 -18 -6Z', '#a96f45'); oval(c, 2, -11, 11, 9, '#e3b684', 0);
      oval(c, -14, -44, 5, 5, '#8a5737'); oval(c, 15, -44, 5, 5, '#8a5737');
      path(c, 'M-20 -30Q-21 -51 0 -51Q21 -51 21 -30Q17 -18 0 -18Q-17 -18 -20 -30Z', '#b87b4e');
      path(c, 'M-19 -40Q-18 -61 1 -61Q20 -61 20 -40Q0 -47 -19 -40Z', '#e2453c'); path(c, 'M-14 -53L16 -50M-7 -59L-9 -43M4 -61L4 -44M14 -57L13 -42', 0, '#a8272b', 2.5); path(c, 'M-20 -41Q0 -49 21 -41L25 -36Q3 -44 -20 -36Z', '#f7e6c8');
      if (mood === 'ouch') path(c, 'M-10 -34L-3 -30L-10 -27M15 -34L8 -30L15 -27', 0, INK, 3); else { oval(c, -6, -31, 3, 3.8, INK, 0); oval(c, 11, -31, 3, 3.8, INK, 0); oval(c, -5, -32.5, 1.1, 1.3, '#fff', 0); oval(c, 12, -32.5, 1.1, 1.3, '#fff', 0); }
      oval(c, 3, -23, 9, 5.5, '#e3b684', 0); path(c, 'M-0.5 -21L-0.5 -13L6.5 -13L6.5 -21Z', '#fffdf2', INK, 2); path(c, 'M3 -20L3 -14', 0, INK, 1.5); oval(c, 3, -26, 4.5, 3, INK, 0);
    });
  }
  // The handle starts at 0, 0 and points to the right; better axes get a finer blade.
  var BLADES = ['#b9c2cf', '#d9a066', '#dfe7f2', '#ffd34d', '#b18cff', '#62e6c8', '#ff7aa8'];
  function axe(level) {
    var n = Math.min(BLADES.length, level) - 1;
    return K.sprite('axe' + n, 110, function (c) { path(c, 'M-2 -3L42 -3L42 3L-2 3Z', '#a8703f', INK, 3); path(c, 'M30 -4Q28 -17 34 -20Q48 -15 48 0Q48 5 45 8Q38 3 30 4Z', BLADES[n], INK, 3); path(c, 'M43 -11Q45 -4 44 1', 0, '#ffffff', 2.5); }, 2.4);
  }
  function squirrel() {
    return stand('squirrel', 90, 26, function (c) {
      path(c, 'M-15 3L-12 -10L12 -10L15 3Q0 9 -15 3Z', '#9a6745'); oval(c, 0, -10, 12, 5, '#e7bd87');
      path(c, 'M-6 -12Q-28 -14 -25 -36Q-19 -51 -8 -42Q-17 -32 -4 -20Z', '#f09245'); path(c, 'M-8 -11Q-11 -31 3 -31Q14 -29 11 -11Z', '#e0752f'); oval(c, 4, -17, 5, 6, '#ffe3c2', 0);
      path(c, 'M-4 -43L-3 -52L3 -45ZM8 -45L13 -52L14 -42Z', '#e0752f'); oval(c, 5, -37, 11, 9.5, '#f09245'); oval(c, 9, -38, 2.2, 2.8, INK, 0); oval(c, 1, -38, 2.2, 2.8, INK, 0); oval(c, 6, -33, 2, 1.6, INK, 0);
    });
  }
  function cone() { return K.sprite('cone', 30, function (c) { oval(c, 0, 0, 7, 9, '#a8703f'); path(c, 'M-5 -3L0 1L5 -3M-5 2L0 6L5 2', 0, '#5e3b22', 2); }, 2.4); }
  function chest(open) {
    return stand('chest' + (open ? 1 : 0), 80, 18, function (c) {
      if (open) { path(c, 'M-21 -17L-24 -34Q0 -44 24 -34L21 -17Z', '#8f5a34'); path(c, 'M-21 2L-21 -17L21 -17L21 2Q0 7 -21 2Z', '#c07f45'); path(c, 'M-17 -15L17 -15L17 -11L-17 -11Z', '#4c2f22', 0); return; }
      path(c, 'M-21 2L-21 -16L21 -16L21 2Q0 7 -21 2Z', '#c07f45'); path(c, 'M-22 -15Q-22 -34 0 -34Q22 -34 22 -15Q0 -9 -22 -15Z', '#dd9a55'); path(c, 'M-13 -30L-13 3M13 -30L13 3', 0, '#ffd34d', 5); path(c, 'M-5 -17L5 -17L5 -7Q0 -3 -5 -7Z', '#ffd34d', INK, 2.5);
    });
  }
  function logs() { return stand('logs', 90, 12, function (c) { [[-20, 2], [-7, 7], [8, 7], [20, 2], [-14, -7], [14, -7], [0, -9]].forEach(function (p) { oval(c, p[0], p[1], 7.5, 6, '#8d94a5'); }); path(c, 'M-17 1L13 -9L16 -4L-13 6Z', '#a8703f'); path(c, 'M17 1L-13 -9L-16 -4L13 6Z', '#c08450'); }); }
  function flame(n) { return stand('flame' + n, 90, 30, function (c) { path(c, 'M0 -52Q6 -36 16 -25Q25 -8 13 2Q0 8 -13 2Q-25 -8 -15 -24Q-11 -18 -8 -20Q-9 -38 0 -52Z', ['#ff7a2e', '#ffb52e', '#fff0a0'][n], 0); }); }
  function shadow() { return K.sprite('shadow', 80, function (c) { oval(c, 0, 0, 30, 12, 'rgba(28,30,70,.24)', 0); }, 1); }
  function glow(name, color) { return K.sprite('glow' + name, 200, function (c) { var g = c.createRadialGradient(0, 0, 0, 0, 0, 100); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(-100, -100, 200, 200); }, 1); }
  function spark() { return K.sprite('spark', 40, function (c) { path(c, 'M0 -13L4 -4L13 0L4 4L0 13L-4 4L-13 0L-4 -4Z', '#f3dcff', '#a05cff', 3); }, 2.4); }
  // what lies on the ground
  function bit(n) {
    return stand('bit' + n, 44, 8, function (c) {
      if (n < 2) path(c, 'M-8 0Q-9 -8 -13 -11M-2 0Q-2 -10 0 -14M4 0Q6 -8 11 -10', 0, n ? '#5fae4e' : '#b2e07b', 3);
      else if (n < 5) { path(c, 'M0 0L0 -8', 0, '#4f9a49', 2.5); var col = ['#fff', '#ffd34d', '#ff9ec0'][n - 2]; for (var i = 0; i < 5; i++) oval(c, Math.cos(i * 1.257) * 4.4, -11 + Math.sin(i * 1.257) * 4.4, 3, 3, col, 0); oval(c, 0, -11, 2.4, 2.4, '#f2a33c', 0); }
      else if (n === 5) { oval(c, -5, -2, 5, 3.4, '#b9c2b0', 0); oval(c, 4, 0, 4, 2.6, '#a7b19f', 0); }
      else { path(c, 'M-3 0L-2 -7L3 -7L4 0Z', '#fff3dc', INK, 2); path(c, 'M-10 -6Q-8 -16 0 -16Q10 -15 11 -6Q0 -3 -10 -6Z', '#e8604f', INK, 2); oval(c, -3, -11, 1.7, 1.7, '#fff', 0); oval(c, 4, -9, 1.7, 1.7, '#fff', 0); }
    });
  }
  // small pictures in the top row and on the buttons
  function icon(name) {
    return K.sprite('i' + name, 40, function (c) {
      if (name === 'wood') { c.rotate(-0.35); path(c, 'M-13 -7L11 -7L11 7L-13 7Z', '#a8703f', INK, 2.5); oval(c, 11, 0, 5, 7, '#e7bd87', INK, 0, 2.5); oval(c, 11, 0, 2, 3, 0, '#b07a4f', 0, 1.5); }
      if (name === 'stone') { path(c, 'M-14 8Q-17 -3 -9 -10Q2 -16 11 -8Q18 2 13 9Q0 14 -14 8Z', '#a7b1c4', INK, 2.5); path(c, 'M-9 -3Q-5 -9 2 -9', 0, '#e3e8f1', 3.5); }
      if (name === 'berry') { oval(c, -6, 4, 7.5, 7.5, '#e8406a', INK, 0, 2.5); oval(c, 7, 5, 7.5, 7.5, '#f0567e', INK, 0, 2.5); path(c, 'M-5 -3Q0 -12 7 -2M0 -8Q5 -16 12 -11Q8 -5 0 -8Z', '#69c46a', INK, 2.5); }
      if (name === 'crystal') { path(c, 'M0 -15L9 -5L6 12L-6 12L-9 -5Z', '#a988f5', INK, 2.5); path(c, 'M-3 -7L-2 7', 0, '#eadfff', 3); }
      if (name === 'coin') { oval(c, 0, 0, 13, 13, '#ffcf3f', INK, 0, 2.5); oval(c, 0, 0, 7.5, 7.5, 0, '#c98a14', 0, 2.5); }
      if (name === 'heart' || name === 'noheart') path(c, 'M0 13Q-16 2 -14 -6Q-11 -15 -1 -8Q0 -7 1 -8Q11 -15 14 -6Q16 2 0 13Z', name === 'heart' ? '#ff4d63' : 'rgba(20,16,40,.55)', name === 'heart' ? INK : 'rgba(255,255,255,.6)', 2.5);
      if (name === 'pie') { path(c, 'M-16 1L-12 12L12 12L16 1Z', '#c9d2e0', INK, 2.5); path(c, 'M-17 2Q-14 -11 0 -11Q14 -11 17 2Q0 6 -17 2Z', '#f0b45f', INK, 2.5); path(c, 'M-6 -5L-3 0M0 -7L0 -1M6 -5L3 0', 0, '#d23d62', 3); }
    }, 3);
  }
  window.Pics = { put: put, thing: thing, left: left, ghost: ghost, beaver: beaver, axe: axe, squirrel: squirrel, cone: cone, chest: chest, logs: logs, flame: flame, shadow: shadow, glow: glow, spark: spark, bit: bit, icon: icon };
})();
