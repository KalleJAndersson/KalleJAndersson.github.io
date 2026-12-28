/* Tiny Truss Co.: the world seen from down where the ants live. Painted once per job and window size.
 * x runs from x0 to x1 (wider than the 960 the rules know about when the window is wide). */
(function (root) {
  'use strict';
  var S = root.Scenery, box = S.box, oval = S.oval, disc = S.disc, path = S.path, lin = S.lin;
  var PLACES = {
    sidewalk: { sky: ['#6cc4ee', '#c8ecfa', '#fff3cf'], ground: ['#d6d3ca', '#aaa79e'], speck: '#8f8c84', top: '#efece2', lip: '#8a877f', deep: ['#6b5946', '#2d2420'] },
    puddle:   { sky: ['#7fc3e6', '#cfeaf3', '#e9f6e0'], ground: ['#a87447', '#6d4527'], speck: '#5b381f', top: '#86c44a', lip: '#4f8a2c', deep: ['#7fb6cc', '#2f6d92'], water: ['#8fd6ef', '#3d8fbe'] },
    garden:   { sky: ['#7fd0f0', '#d6f3e0', '#fdf6cf'], ground: ['#96653c', '#5f3c22'], speck: '#4b2d18', top: '#7cc043', lip: '#4a8a2c', deep: ['#6fae7c', '#28563d'], water: ['#86dccd', '#33908c'] },
    kitchen:  { sky: ['#ffeccb', '#ffe2b4', '#ffd79b'], ground: ['#e0a765', '#b67a3e'], speck: '#9c6430', top: '#f6cf94', lip: '#a06a35', deep: ['#8a97a6', '#3b4452'], water: ['#bfe3f2', '#6fa7c4'] }
  };

  function blade(c, x, y, h, lean, w, fill) { c.fillStyle = fill; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x + lean * 0.25 - w * 0.6, y - h * 0.6, x + lean, y - h); c.quadraticCurveTo(x + lean * 0.25 + w * 0.8, y - h * 0.55, x + w, y); c.fill(); }
  function daisy(c, x, y, h, k, petal, eye) {
    path(c, 'M' + x + ' ' + (y + h) + ' Q' + (x + 14) + ' ' + (y + h / 2) + ' ' + x + ' ' + y, null, '#5fa83c', 9 * k);
    for (var i = 0; i < 12; i++) { var a = i * 0.5236; oval(c, x + Math.cos(a) * 34 * k, y + Math.sin(a) * 34 * k, 25 * k, 10 * k, petal, a); }
    disc(c, x, y, 21 * k, '#e99b1e'); disc(c, x - 2, y - 3, 18 * k, eye || '#ffc93c');
  }
  function mushroom(c, x, y, k) {
    S.at(c, x, y, k, function () {
      path(c, 'M-20 0 Q-12 -50 -16 -90 L16 -90 Q12 -50 22 0Z', '#fff4df'); path(c, 'M6 0 Q6 -50 6 -90 L16 -90 Q12 -50 22 0Z', '#ecd9ba');
      path(c, 'M-82 -84 Q-76 -168 0 -172 Q76 -168 82 -84 Q0 -64 -82 -84Z', '#ee5a52'); path(c, 'M-82 -84 Q0 -64 82 -84 Q60 -72 0 -70 Q-60 -72 -82 -84Z', '#b93a3a');
      oval(c, -36, -122, 15, 11, '#fff4ea', -0.4); oval(c, 14, -142, 17, 12, '#fff4ea'); oval(c, 50, -108, 11, 9, '#fff4ea', 0.4); oval(c, -2, -98, 9, 6, '#fff4ea');
    });
  }

  function lawn(c, x0, x1, y, r, tall) {
    var w = x1 - x0, i, x;
    c.save(); c.translate(x0, 0); S.hills(c, w, 700, y - 110, 70, 260, '#bfe3a0', 5); S.tree(c, w * 0.17, y - 96, 1.25, '#c3e88e', '#97cf74', '#79b863'); S.tree(c, w * 0.86, y - 90, 1.5, '#c3e88e', '#97cf74', '#79b863'); S.hills(c, w, 700, y - 60, 40, 220, '#a5d880', 12); c.restore();
    for (i = 0; i < w / 17; i++) { x = x0 + r() * w; blade(c, x, y + 60, 90 + r() * 110 * tall, (r() - 0.5) * 70, 7 + r() * 5, ['#8fcf66', '#7cc256', '#9bd873'][i % 3]); }
  }

  function kitchen(c, x0, x1, y, y0) {
    var i, j, w = x1 - x0;
    for (i = Math.floor(x0 / 96) * 96; i < x1; i += 96) for (j = -20 - Math.ceil(-y0 / 192) * 192; j < y; j += 96) box(c, i + 3, j + 3, 90, 90, 9, (i / 96 + Math.abs(j + 20) / 96) % 2 ? '#fff1d6' : '#ffe8c2');
    // a window with the garden outside
    var a = x0 + w * 0.5 - 130; box(c, a, 40, 260, 180, 14, '#fff'); box(c, a + 12, 52, 236, 156, 8, '#9adcf5'); c.save(); c.beginPath(); c.rect(a + 12, 52, 236, 156); c.clip(); S.cloud(c, a + 80, 100, 0.7); c.translate(a, 0); S.hills(c, 260, 208, 176, 34, 130, '#8fce66', 3); c.restore(); box(c, a + 125, 46, 10, 166, 0, '#fff'); box(c, a - 14, 212, 288, 16, 6, '#fff'); box(c, a - 14, 224, 288, 5, 2, 'rgba(150,90,40,.25)');
    // giant jam jar and mug on the counter
    S.at(c, x0 + w * 0.1, y, 1.2, function () { oval(c, 0, 0, 62, 8, 'rgba(120,60,20,.2)'); box(c, -50, -128, 100, 128, 22, '#f2738a'); box(c, -50, -128, 100, 36, 18, '#ffe3e6'); box(c, -54, -152, 108, 28, 8, '#e8483f'); for (i = 0; i < 4; i++) box(c, -46 + i * 27, -152, 13, 28, 3, '#fff'); box(c, -34, -82, 68, 50, 10, '#fff8ea'); disc(c, 0, -54, 14, '#e8483f'); path(c, 'M-10 -66 L0 -60 L10 -66', null, '#5fa83c', 5); path(c, 'M-40 -110 L-40 -30', null, 'rgba(255,255,255,.6)', 6); });
    S.at(c, x0 + w * 0.9, y, 1.2, function () { oval(c, 0, 0, 62, 8, 'rgba(120,60,20,.2)'); path(c, 'M46 -84 Q92 -88 86 -50 Q80 -22 42 -28', null, '#3a94c4', 13); path(c, 'M-52 -108 L52 -108 L46 -8 Q44 0 34 0 L-34 0 Q-44 0 -46 -8Z', '#59b8e2'); path(c, 'M-40 -94 L-36 -20', null, 'rgba(255,255,255,.55)', 7); S.face(c, 4, -58, 1.5, 'smile', '#1f4d6b'); oval(c, 0, -108, 52, 9, '#fff'); });
  }

  function backdrop(c, level, x0, x1, H, r, y0) {
    var P = PLACES[level.place], w = x1 - x0, low = Math.max(level.left.y, level.right.y), i;
    c.fillStyle = lin(c, 0, low + 40, P.sky); c.fillRect(x0, y0, w, H - y0);
    if (level.place === 'kitchen') kitchen(c, x0, x1, Math.min(level.left.y, level.right.y) - 2, y0);
    else {
      S.glow(c, x0 + w * 0.84, 110, 190, '255,240,170', 0.9); disc(c, x0 + w * 0.84, 110, 40, '#ffe27a');
      [[0.12, 90, 1.1], [0.42, 150, 0.7], [0.63, 80, 0.9]].forEach(function (a) { S.cloud(c, x0 + w * a[0], a[1], a[2], '#fff', '#d9edf5'); });
      for (i = 0; i * 130 < -y0 - 40; i++) S.cloud(c, x0 + w * [0.7, 0.25, 0.55, 0.85][i % 4], -60 - i * 130, [0.8, 1.1, 0.7][i % 3], '#fff', '#d9edf5'); // held upright: more sky
      lawn(c, x0, x1, low - 20, r, level.place === 'sidewalk' ? 0.35 : 1);
      if (level.place === 'puddle') { mushroom(c, x0 + w * 0.07, low + 10, 1.15); mushroom(c, x0 + w * 0.155, low + 10, 0.65); mushroom(c, x0 + w * 0.94, low + 10, 0.95); }
      else if (level.place === 'garden') { daisy(c, x0 + w * 0.06, low - 190, 220, 1, '#fff'); daisy(c, x0 + w * 0.15, low - 110, 140, 0.7, '#ffb3d0'); daisy(c, x0 + w * 0.93, low - 170, 220, 0.9, '#c9a9f2'); }
      else { daisy(c, x0 + w * 0.05, low - 130, 140, 0.8, '#ffd23f', '#ffb52e'); daisy(c, x0 + w * 0.94, low - 110, 120, 0.7, '#ffd23f', '#ffb52e'); }
    }
    // a pale haze, so twigs and dots stand out
    c.fillStyle = 'rgba(255,252,240,.34)'; c.fillRect(x0, y0, w, H - y0);
    // the gap
    var L = level.left.x - 2, R = level.right.x + 2, t = Math.max(level.left.y, level.right.y);
    c.fillStyle = lin(c, t, H, P.deep); c.globalAlpha = 0.5; c.fillRect(L, t + 40, R - L, H); c.globalAlpha = 1;
    var fade = lin(c, t - 10, t + 150, ['rgba(255,255,255,0)', P.deep[0]]); c.globalAlpha = 0.8; c.fillStyle = fade; c.fillRect(L, t - 10, R - L, H); c.globalAlpha = 1;
    c.fillStyle = lin(c, t + 110, H, ['rgba(20,20,30,0)', P.deep[1]]); c.fillRect(L, t + 110, R - L, H);
    if (P.water) {
      c.fillStyle = lin(c, 528, H, P.water); c.beginPath(); c.moveTo(L, H); c.lineTo(L, 536);
      for (i = L; i < R; i += 32) c.quadraticCurveTo(i + 8, 528, i + 16, 535), c.quadraticCurveTo(i + 24, 542, i + 32, 535);
      c.lineTo(R + 32, H); c.fill();
      for (i = 0; i < (R - L) / 40; i++) { var wx = L + r() * (R - L - 30), wy = 552 + r() * 36; path(c, 'M' + wx + ' ' + wy + ' q8 -5 16 0 t16 0', null, 'rgba(255,255,255,.65)', 3); }
    }
  }

  function ledge(c, place, side, poly, x0, x1, H, r) {
    var P = PLACES[place], left = side === 0, e = left ? poly[1][0] : poly[0][0], y = poly[0][1], a = left ? x0 : e, b = left ? e : x1, i, w = b - a;
    c.save();
    // cut out exactly the shape the ants walk on, with a soft outer corner drawn as light
    c.beginPath(); c.rect(a, y, w, H - y); c.clip();
    c.fillStyle = lin(c, y, H, P.ground); c.fillRect(a, y, w, H);
    for (i = 0; i < w / 7; i++) { var px = a + r() * w, py = y + 20 + r() * (H - y), k = 1.5 + r() * 3.5; oval(c, px, py, k * 1.3, k, r() < 0.55 ? P.speck : 'rgba(255,255,255,.4)', r() * 3); }
    if (place === 'sidewalk') { for (i = left ? e - 250 : e + 250; i > x0 && i < x1; i += left ? -250 : 250) { c.fillStyle = 'rgba(70,66,60,.4)'; c.fillRect(i - 3, y, 6, H); c.fillStyle = 'rgba(255,255,255,.45)'; c.fillRect(i + 3, y, 3, H); } }
    else if (place === 'kitchen') { for (i = y + 34; i < H; i += 40) { path(c, 'M' + a + ' ' + i + ' Q' + (a + w * 0.3) + ' ' + (i + 10) + ' ' + (a + w * 0.6) + ' ' + i + ' T' + b + ' ' + i, null, 'rgba(120,70,25,.35)', 3); } }
    else for (i = 0; i < w / 75; i++) { var sx = a + 14 + r() * (w - 28), sy = y + 50 + r() * 150, sr = 8 + r() * 14; oval(c, sx, sy + 2, sr, sr * 0.75, 'rgba(50,25,10,.35)'); oval(c, sx, sy, sr, sr * 0.72, '#cdb9a0'); oval(c, sx - sr * 0.25, sy - sr * 0.25, sr * 0.45, sr * 0.2, 'rgba(255,255,255,.6)', -0.3); }
    c.fillStyle = P.lip; c.fillRect(a, y, w, 15); c.fillStyle = P.top; c.fillRect(a, y, w, 11);
    if (place === 'garden' || place === 'puddle') for (i = a + 5; i < b; i += 13) { c.fillStyle = P.top; c.beginPath(); c.arc(i, y + 11, 7 + (i * 7 % 5), 0, Math.PI); c.fill(); }
    var g = c.createLinearGradient(left ? e - 46 : e, 0, left ? e : e + 46, 0); g.addColorStop(left ? 0 : 1, 'rgba(40,20,10,0)'); g.addColorStop(left ? 1 : 0, 'rgba(40,20,10,.32)'); c.fillStyle = g; c.fillRect(left ? e - 46 : e, y + 11, 46, H);
    c.restore();
    // small grass on top, away from the edge and never in the ants' way
    if (place !== 'kitchen') for (i = a + 20; i < b - 20; i += 38 + r() * 46) if (place !== 'sidewalk' || r() < 0.4) S.tuft(c, i, y + 3, 0.5 + r() * 0.3, place === 'sidewalk' ? '#7cb352' : P.lip);
  }

  function pebble(c, poly, H) {
    c.beginPath(); poly.forEach(function (p, i) { var y = p[1] === 600 ? H : p[1]; if (i) c.lineTo(p[0], y); else c.moveTo(p[0], y); }); c.closePath();
    var top = Math.min.apply(null, poly.map(function (p) { return p[1]; })), mid = (poly[0][0] + poly[poly.length - 1][0]) / 2;
    c.save(); c.fillStyle = lin(c, top, top + 186, ['#d9d5cc', '#8b877e']); c.fill(); c.clip();
    oval(c, mid - 14, top + 22, 20, 8, 'rgba(255,255,255,.6)', -0.35); [[20, 56, 7], [-20, 86, 9], [12, 126, 8]].forEach(function (a) { oval(c, mid + a[0], top + a[1], a[2], a[2] * 0.6, 'rgba(90,85,78,.4)'); });
    c.restore(); c.strokeStyle = '#6f6b63'; c.lineWidth = 3; c.stroke();
  }
  function shelf(c, poly, place, y0) {
    var x = Math.min(poly[0][0], poly[1][0]), y = Math.min(poly[0][1], poly[2][1]), w = Math.abs(poly[1][0] - poly[0][0]), h = Math.abs(poly[2][1] - poly[0][1]);
    if (place !== 'kitchen') box(c, x + w / 2 - 4, y0, 8, y + 4 - y0, 3, '#8a5a34');
    box(c, x, y, w, h, 7, place === 'kitchen' ? '#9fb0bf' : '#a96f3f'); box(c, x + 3, y + 3, w - 6, 6, 3, 'rgba(255,255,255,.45)');
    c.strokeStyle = place === 'kitchen' ? '#5f7181' : '#6d4322'; c.lineWidth = 2.5; box(c, x, y, w, h, 7); c.stroke();
  }

  function nest(c, x, y) {
    path(c, 'M' + (x - 46) + ' ' + (y + 1) + ' Q' + (x - 26) + ' ' + (y - 34) + ' ' + x + ' ' + (y - 36) + ' Q' + (x + 26) + ' ' + (y - 34) + ' ' + (x + 46) + ' ' + (y + 1) + 'Z', '#b07a48', '#6d4322', 2.5);
    path(c, 'M' + (x - 15) + ' ' + (y + 1) + ' Q' + (x - 14) + ' ' + (y - 20) + ' ' + x + ' ' + (y - 21) + ' Q' + (x + 14) + ' ' + (y - 20) + ' ' + (x + 15) + ' ' + (y + 1) + 'Z', '#3a2012');
    path(c, 'M' + (x - 2) + ' ' + (y - 35) + ' l0 -24', null, '#6d4322', 3); path(c, 'M' + (x - 1) + ' ' + (y - 60) + ' l20 6 l-20 7Z', '#ee5a52');
  }
  function sugar(c, x, y) {
    S.glow(c, x + 9, y - 22, 62, '255,250,210', 0.95);
    [[-14, 0, 1], [18, 0, 1], [3, -27, 0.95]].forEach(function (a) {
      S.at(c, x + a[0], y + a[1], a[2], function () { path(c, 'M-15 -26 L-8 -33 L22 -33 L15 -26Z', '#fff', '#b9b2cc', 2); path(c, 'M15 -26 L22 -33 L22 -6 L15 0Z', '#d9d5ea', '#b9b2cc', 2); box(c, -15, -26, 30, 26, 3, '#f8f6ff'); c.strokeStyle = '#b9b2cc'; c.lineWidth = 2; c.stroke(); [[-8, -18], [4, -20], [8, -9], [-5, -7]].forEach(function (p) { c.fillStyle = '#dcd8ee'; c.fillRect(p[0], p[1], 3, 3); }); });
    });
    path(c, 'M' + (x + 34) + ' ' + (y - 58) + ' l3 -8 3 8 8 3 -8 3 -3 8 -3 -8 -8 -3Z', '#ffd23f');
  }

  // y0 and H are the top and bottom of what is painted, end where the nest and the sugar stand (all optional but H).
  function scene(c, level, x0, x1, H, y0, end) {
    y0 = y0 || 0; end = end || { nest: root.TT.nestX(level), goal: root.TT.goalX(level) };
    var r = S.rand(level.id.length * 977 + level.left.x), polys = root.TT.solidsOf(level);
    backdrop(c, level, x0, x1, H, r, y0);
    if (level.id === 'stem') (level.anchors || []).forEach(function (a) { daisy(c, a.x, a.y - 22, Math.max(460, H - a.y + 22), 0.95, a.x < 480 ? '#ff9ec1' : '#fff'); });
    polys.forEach(function (poly, i) { if (i < 2) ledge(c, level.place, i, poly, x0, x1, H, r); else if (poly[0][1] < 300) shelf(c, poly, level.place, y0); else pebble(c, poly, H); });
    nest(c, end.nest, level.left.y); sugar(c, end.goal, level.right.y);
  }
  root.TrussArt = { scene: scene };
})(window);
