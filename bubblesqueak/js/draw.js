/* Bubble & Squeak: how everything looks. Pictures are drawn once in code and copied from then on. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, R = A.R, rnd = A.rnd, lin = A.lin, both = A.both, INK = '#2b2540';
  // pink heart, yellow star, green leaf, blue drop, purple moon: light, full, dark
  var HUES = [['#ffd3e4', '#ff6fa5', '#d12f72'], ['#fff3b8', '#ffc42e', '#d98a08'], ['#d5f7cf', '#5fd07a', '#1f9551'], ['#c9ecff', '#3fa9f5', '#1767c4'], ['#e8d6ff', '#a874f0', '#6a35c0']];
  var FUR = ['#f3ecf4', '#cfc3d6', '#9a8aa6'];

  function emblem(c, k, fill) {
    if (k === 0) P(c, 'M0 21 C-34 -2 -17 -27 0 -10 C17 -27 34 -2 0 21Z', fill);
    if (k === 1) { var d = '', i, a, r; for (i = 0; i < 10; i++) { a = i * 0.6283 - 1.57; r = i % 2 ? 10 : 22; d += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); } P(c, d + 'Z', fill, fill, 5); }
    if (k === 2) { P(c, 'M-17 17 Q-24 -16 19 -20 Q20 20 -17 17Z', fill); P(c, 'M-22 23 L6 -7', null, fill, 4.5); }
    if (k === 3) P(c, 'M0 -25 Q23 4 14 15 Q0 29 -14 15 Q-23 4 0 -25Z', fill);
    if (k === 4) P(c, 'M8 -22 A22 22 0 1 0 22 9 A17 17 0 0 1 8 -22Z', fill);
  }
  function mouseFace(c, k, face) {
    c.save(); c.scale(k, k); both(function (s) { D(c, s * 21, -17, 15, FUR[1]); D(c, s * 21, -16, 9.5, '#ffb3c7'); }); O(c, 0, 3, 24, 21, lin(c, -18, 24, FUR[0], FUR[1])); O(c, 0, 12, 13, 9, '#fff');
    both(function (s) { if (face === 'joy') P(c, 'M' + (s * 9 - 5) + ' 2 q5 -7 10 0', null, INK, 3); else { D(c, s * 9, 0, face === 'eek' ? 5.4 : 4.2, INK); D(c, s * 9 - 1.2, -1.6, 1.6, '#fff'); } O(c, s * 16, 8, 4, 2.6, 'rgba(255,120,150,.5)'); P(c, 'M' + s * 9 + ' 11 l' + s * 15 + ' -2 M' + s * 9 + ' 13.5 l' + s * 14 + ' 2', null, 'rgba(90,70,110,.4)', 1.2); });
    O(c, 0, 8, 3.6, 2.8, '#ff7f9f'); if (face === 'eek') O(c, 0, 16, 3, 4, '#8c2f45'); else P(c, 'M-4.5 13 q2.3 3 4.5 0 q2.2 3 4.5 0', null, INK, 1.8); c.restore();
  }
  function soap(c, C, solid) {
    var g = c.createRadialGradient(-10, -14, 6, 0, 0, 48); g.addColorStop(0, C[0]); g.addColorStop(0.62, C[1]); g.addColorStop(1, C[2]); c.globalAlpha = solid; D(c, 0, 0, 46.5, g); c.globalAlpha = 1;
    A.ring(c, 0, 0, 45.5, 'rgba(255,255,255,.55)', 2.4); P(c, 'M-34 20 A40 40 0 0 0 12 38', null, 'rgba(255,255,255,.55)', 5); P(c, 'M30 -26 A40 40 0 0 1 39 6', null, 'rgba(255,230,160,.4)', 4);
  }
  function shine(c) { O(c, -17, -25, 14, 8, 'rgba(255,255,255,.88)', -0.6); D(c, -32, -8, 4, 'rgba(255,255,255,.75)'); }
  // kind: a colour 0 to 4, 'soot' or 'cheese'; inside: a mouse sits in it. u: its radius on the screen
  function bubble(kind, inside, u) {
    return A.unit('b' + kind + (inside ? 'm' : ''), 100, 100, u * 2, function (c) {
      if (kind === 'cheese') { soap(c, ['#fff6c8', '#ffd24a', '#e08f10'], 0.9); P(c, 'M-28 14 L22 -20 Q32 -8 30 14 V22 H-28Z', '#ffb52e', '#c97a10', 3); P(c, 'M-28 14 H30', null, '#c97a10', 3); D(c, -4, 6, 5, '#e8930f'); D(c, 16, -5, 5, '#e8930f'); D(c, 12, 17, 4, '#e8930f'); shine(c); return; }
      if (kind === 'soot') { soap(c, ['#8c8a99', '#5b5a6b', '#34333f'], 0.95); both(function (s) { P(c, 'M' + s * 21 + ' -11 L' + s * 7 + ' -4', null, '#1d1c26', 5); D(c, s * 13, 2, 4.5, '#1d1c26'); }); P(c, 'M-12 21 Q0 11 12 21', null, '#1d1c26', 4); O(c, -17, -28, 12, 6, 'rgba(255,255,255,.4)', -0.6); return; }
      var C = HUES[kind]; soap(c, C, 0.9);
      if (inside) { D(c, 0, 3, 35, 'rgba(255,255,255,.38)'); mouseFace(c, 1.12, 'ok'); } else { c.save(); c.translate(0, 3); c.scale(0.95, 0.95); emblem(c, kind, 'rgba(255,255,255,.72)'); c.restore(); }
      shine(c);
    });
  }
  function letter(ch, kind, size) { return A.unit('l' + ch + kind, 100, 100, size, function (c) { soap(c, HUES[kind], 0.95); c.font = '900 66px ' + A.FONT; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = HUES[kind][2]; c.strokeText(ch, 0, 25); c.fillStyle = '#fff'; c.fillText(ch, 0, 25); O(c, -22, -29, 12, 6, 'rgba(255,255,255,.85)', -0.6); }); }
  // a freed mouse under its little umbrella
  function flier(kind, size) {
    return A.unit('flier' + kind, 100, 130, size, function (c) {
      var C = HUES[kind]; P(c, 'M0 -44 V10', null, '#8a5c3c', 3.5); P(c, 'M-44 -20 Q-38 -60 0 -62 Q38 -60 44 -20 Q34 -30 22 -20 Q11 -30 0 -20 Q-11 -30 -22 -20 Q-34 -30 -44 -20Z', C[1], '#fff', 3); P(c, 'M-22 -20 Q-16 -54 0 -62 Q16 -54 22 -20 Q11 -30 0 -20 Q-11 -30 -22 -20Z', C[0]);
      O(c, 0, 44, 15, 15, lin(c, 28, 60, FUR[0], FUR[1])); O(c, 0, 47, 9, 9, '#fff'); both(function (s) { P(c, 'M' + s * 10 + ' 36 Q' + s * 16 + ' 20 ' + s * 2 + ' 8', null, FUR[1], 6); O(c, s * 8, 60, 6, 4, '#ffb3c7'); }); c.save(); c.translate(0, 20); mouseFace(c, 0.78, 'joy'); c.restore();
    });
  }
  // The one who blows the bubbles: sits in the suds, looks to the right. pose: 'aim', 'blow', 'joy', 'eek'
  function hero(size, pose) {
    return A.unit('hero' + pose, 170, 200, size, function (c) {
      c.translate(-6, 20); P(c, 'M-42 62 Q-84 60 -72 20 Q-66 6 -74 -6', null, '#ffb3c7', 7);
      P(c, 'M-40 74 Q-46 6 0 2 Q46 6 40 74Z', lin(c, 0, 74, '#6fb8f5', '#3f7fd0')); for (var i = 0; i < 4; i++) P(c, 'M' + (-39 + i) + ' ' + (22 + i * 14) + ' Q0 ' + (32 + i * 14) + ' ' + (39 - i) + ' ' + (22 + i * 14), null, 'rgba(255,255,255,.75)', 5);
      if (pose === 'joy') both(function (s) { P(c, 'M' + s * 32 + ' 22 Q' + s * 62 + ' 4 ' + s * 56 + ' -28', null, '#5aa2e6', 15); D(c, s * 56, -32, 9, FUR[0]); });
      else { P(c, 'M30 26 Q58 34 56 8', null, '#5aa2e6', 15); P(c, 'M-28 28 Q-6 52 22 38', null, '#5aa2e6', 14); }
      c.save(); c.translate(0, -26); mouseFace(c, 1.75, pose === 'joy' ? 'joy' : pose === 'eek' ? 'eek' : 'ok');
      P(c, 'M-37 -23 Q-30 -66 6 -62 Q44 -58 66 -30 Q46 -40 38 -23 Q0 -40 -37 -23Z', lin(c, -66, -20, '#ff8fb8', '#e0558c')); P(c, 'M-22 -46 Q0 -56 34 -46 M2 -62 Q30 -58 52 -40', null, 'rgba(255,255,255,.55)', 4); P(c, 'M-38 -23 Q0 -40 39 -23', null, '#fff', 12); D(c, 67, -27, 10, '#fff');
      if (pose === 'blow') { both(function (s) { D(c, s * 21, 16, 8, 'rgba(255,190,205,.95)'); }); D(c, 0, 24, 4.5, '#8c2f45'); } c.restore();
      if (pose !== 'joy') { P(c, 'M5 2 Q30 16 54 4', null, '#1f8f9f', 9); P(c, 'M5 2 Q30 16 54 4', null, '#5fd6d6', 5); P(c, 'M43 -9 H70 L66 12 Q56 19 47 12Z', '#5fd6d6', '#1f8f9f', 3); D(c, 52, 1, 2.6, '#fff'); D(c, 61, 6, 2.6, '#fff'); O(c, 56.5, -9, 13.5, 4.5, '#d9fbf8'); D(c, 51, 14, 8, FUR[0]); }
    });
  }
  function duck(size) { return A.unit('duck', 120, 110, size, function (c) { P(c, 'M-46 4 Q-52 42 -6 42 Q46 42 46 6 Q47 -4 38 -8 Q30 8 8 4 Q-22 2 -46 4Z', lin(c, 0, 42, '#ffe04a', '#ffb81f')); P(c, 'M-20 16 Q0 34 22 14 Q6 10 -20 16Z', '#ffa51f'); D(c, -16, -14, 24, lin(c, -38, 10, '#ffe96a', '#ffcc2e')); P(c, 'M-38 -14 Q-58 -14 -56 -4 Q-44 2 -34 -4Z', '#ff8a2e'); D(c, -23, -19, 4.6, INK); D(c, -24.5, -21, 1.7, '#fff'); O(c, -8, -28, 8, 4, 'rgba(255,255,255,.6)', 0.4); }); }
  function suds(w, h, no) {
    return K.pic('suds' + no, w, h, function (c) {
      var n = Math.ceil(w / 15), i; for (i = 0; i < n * 2; i++) { var x = (i % n) * 15 + rnd(i + no * 50) * 14, y = 30 + rnd(i * 3 + no) * 18 + Math.sin(i * 0.33 + no * 2) * 8, r = 13 + rnd(i + 9) * 14; D(c, x, y + 3, r, no ? '#c3d3ee' : '#d3e2f5'); }
      c.fillStyle = no ? '#d5e2f6' : '#f4f9ff'; c.fillRect(0, 50, w, h); for (i = 0; i < n * 2; i++) { x = (i % n) * 15 + rnd(i + no * 50) * 14; y = 30 + rnd(i * 3 + no) * 18 + Math.sin(i * 0.33 + no * 2) * 8; r = 12 + rnd(i + 9) * 13; D(c, x, y, r, no ? '#dbe7f8' : '#f4f9ff'); }
      for (i = 0; i < n; i++) { x = rnd(i + 200) * w; y = 34 + rnd(i + 77) * (h - 40); r = 4 + rnd(i) * 8; A.ring(c, x, y, r, ['rgba(160,190,235,.6)', 'rgba(240,170,210,.5)', 'rgba(150,215,225,.6)'][i % 3], 1.8); D(c, x - r * 0.35, y - r * 0.35, r * 0.22, '#fff'); }
    });
  }

  // ---------- the bathroom at night ----------
  // field: { x, y, w, h } where the bubbles hang; tub: where the bath begins
  function room(w, h, f, tub) {
    return function (c) {
      var i, j, s = 46, x, y; c.fillStyle = lin(c, 0, h, '#16384f', '#235a72', '#2c6f80'); c.fillRect(0, 0, w, h);
      for (j = 0; j * s < h; j++) for (i = -1; i * s < w; i++) { x = i * s + (j % 2) * s / 2; y = j * s; R(c, x + 1.5, y + 1.5, s - 3, s - 3, 5, 'rgba(255,255,255,' + (0.025 + rnd(i * 7 + j * 13) * 0.05) + ')'); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x + 6, y + 5, s - 18, 2); }
      var wx = f.x + f.w * 0.5, wy = f.y + f.h * 0.62, wr = Math.min(f.w * 0.3, 128); if (w > 760) { wx = f.x - 170; wy = h * 0.34; wr = 104; } window_(c, wx, wy, wr);
      if (w > 760) { shelf(c, f.x + f.w + 60, h * 0.36); towel(c, f.x + f.w + 90, h * 0.5); lamp(c, f.x + f.w + 165, 0, h * 0.13); plant(c, f.x - 262, tub + 6, 1.25); }
      c.fillStyle = 'rgba(10,28,48,.28)'; c.fillRect(f.x, 0, f.w, h);
      if (w > f.w + 30) both(function (k) { x = f.x + (k > 0 ? f.w : 0); R(c, x - 5, 0, 10, h, 5, '#b07a35'); R(c, x - 3, 0, 4, h, 2, '#f2cf84'); for (y = 120; y < h; y += 210) { R(c, x - 9, y, 18, 12, 4, '#d6a552'); R(c, x - 9, y, 18, 4, 2, '#f8e0a4'); } });
    };
  }
  function window_(c, x, y, r) {
    c.save(); c.translate(x, y); D(c, 0, 4, r + 13, 'rgba(0,15,30,.3)'); D(c, 0, 0, r + 10, '#e9d9c0'); D(c, 0, 0, r + 4, '#b99a72'); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); c.fillStyle = lin(c, -r, r, '#141c4a', '#3b3f8f', '#8a62b0'); c.fillRect(-r, -r, r * 2, r * 2);
    for (var i = 0; i < 34; i++) { c.globalAlpha = 0.4 + rnd(i) * 0.6; D(c, (rnd(i + 3) - 0.5) * r * 2, (rnd(i + 60) - 0.6) * r * 2, 0.7 + rnd(i + 8) * 1.3, '#fff'); } c.globalAlpha = 1; D(c, r * 0.35, -r * 0.36, r * 0.24, '#fff3cf'); D(c, r * 0.28, -r * 0.42, r * 0.05, '#ecd9a8'); D(c, r * 0.43, -r * 0.28, r * 0.035, '#ecd9a8');
    for (i = 0; i < 9; i++) { var X = -r + i * r * 0.25, H = r * (0.3 + rnd(i + 2) * 0.34); c.fillStyle = i % 2 ? '#232a5c' : '#1b2150'; c.fillRect(X, r - H, r * 0.24, H); P(c, 'M' + (X - 3) + ' ' + (r - H) + ' L' + (X + r * 0.12) + ' ' + (r - H - r * 0.13) + ' L' + (X + r * 0.24 + 3) + ' ' + (r - H) + 'Z', '#2f3672'); for (var j = 0; j < 3; j++) if (rnd(i * 4 + j) > 0.35) R(c, X + r * 0.05 + (j % 2) * r * 0.09, r - H + r * 0.07 + j * r * 0.1, r * 0.055, r * 0.065, 1, '#ffd977'); }
    c.restore(); c.save(); c.translate(x, y); P(c, 'M0 ' + -r + ' V' + r + ' M' + -r + ' 0 H' + r, null, '#e9d9c0', 6); P(c, 'M' + -r * 0.62 + ' ' + -r * 0.3 + ' L' + -r * 0.2 + ' ' + -r * 0.75, null, 'rgba(255,255,255,.18)', 9); c.restore();
  }
  function shelf(c, x, y) { R(c, x - 6, y + 8, 236, 6, 3, 'rgba(0,15,30,.3)'); R(c, x - 10, y, 240, 12, 5, '#c98d52'); R(c, x - 10, y, 240, 4, 2, '#e6b06e'); [['#ff9ec4', 30, 64], ['#7fd6c4', 24, 84], ['#ffcf4a', 34, 48], ['#a98cf0', 26, 72]].forEach(function (b, i) { var X = x + 6 + i * 42; R(c, X, y - b[2], b[1], b[2], 7, b[0]); R(c, X + b[1] / 2 - 5, y - b[2] - 12, 10, 14, 3, '#fff3df'); R(c, X + 3, y - b[2] + b[2] * 0.4, b[1] - 6, b[2] * 0.32, 3, 'rgba(255,255,255,.75)'); R(c, X + 4, y - b[2] + 6, 4, b[2] - 16, 2, 'rgba(255,255,255,.45)'); }); c.save(); c.translate(x + 200, y); plantTop(c, 0.55); c.restore(); }
  function plantTop(c, k) { c.scale(k, k); for (var i = -3; i <= 3; i++) P(c, 'M0 -30 Q' + i * 16 + ' ' + (-92 + Math.abs(i) * 8) + ' ' + i * 25 + ' ' + (-94 + Math.abs(i) * 20) + ' Q' + i * 22 + ' ' + (-56) + ' ' + (i * 4 + 5) + ' -28Z', ['#3f9f6e', '#56bd80', '#2f8258'][(i + 3) % 3]); P(c, 'M-24 -34 H24 L18 0 H-18Z', '#f08a5a'); R(c, -27, -38, 54, 11, 4, '#ff9f6e'); }
  function plant(c, x, y, k) { c.save(); c.translate(x, y); plantTop(c, k * 1.3); c.restore(); }
  function towel(c, x, y) { R(c, x - 20, y, 150, 8, 4, '#d6a552'); R(c, x, y - 2, 104, 128, 8, '#ff8fb0'); R(c, x, y - 2, 104, 12, 6, '#ffb3c7'); R(c, x, y + 84, 104, 12, 0, '#fff'); R(c, x, y + 102, 104, 6, 0, '#fff'); for (var i = 0; i < 13; i++) R(c, x + i * 8 + 1, y + 124, 5, 9, 2, '#ff8fb0'); }
  function lamp(c, x, y, l) { c.drawImage(glow(420, '255,214,130', 0.5), x - 210, l - 160, 420, 420); P(c, 'M' + x + ' ' + y + ' V' + l, null, '#122c40', 4); P(c, 'M' + (x - 48) + ' ' + (l + 40) + ' Q' + (x - 38) + ' ' + (l - 4) + ' ' + x + ' ' + (l - 6) + ' Q' + (x + 38) + ' ' + (l - 4) + ' ' + (x + 48) + ' ' + (l + 40) + 'Z', '#ffcf6a'); D(c, x, l + 42, 13, '#fffbe0'); }
  function glow(size, rgb, a) { return K.pic('glow' + rgb + a + Math.round(size), size, size, function (c) { var h = size / 2, g = c.createRadialGradient(h, h, 0, h, h, h); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }); }
  // the shower pipe the bubbles hang from
  function pipe(w, u) { return K.pic('pipe', w + 24, u * 2.4, function (c) { var y = u * 0.55; R(c, 0, y - u * 0.34, w + 24, u * 0.86, u * 0.4, '#9a6a2c'); R(c, 0, y - u * 0.34, w + 24, u * 0.62, u * 0.3, '#e2b45c'); R(c, 4, y - u * 0.24, w + 16, u * 0.17, u * 0.08, '#fff0c0'); for (var i = 0; i < 7; i++) { var x = 12 + (i + 0.5) * w / 7; P(c, 'M' + (x - u * 0.42) + ' ' + (y + u * 0.4) + ' h' + u * 0.84 + ' l' + u * 0.24 + ' ' + u * 0.5 + ' h' + -u * 1.32 + 'Z', '#c9953f'); } }); }
  function tub(c, w, h, y) { c.fillStyle = lin(c, y, h, '#ffffff', '#dbe6f2', '#a9bdd3'); c.fillRect(0, y + 16, w, h - y); R(c, -20, y, w + 40, 26, 13, '#fff'); c.fillStyle = 'rgba(90,120,160,.28)'; c.fillRect(0, y + 26, w, 5); }

  root.Draw = { HUES: HUES, bubble: bubble, letter: letter, flier: flier, hero: hero, duck: duck, suds: suds, room: room, pipe: pipe, tub: tub, glow: glow };
})(window);
