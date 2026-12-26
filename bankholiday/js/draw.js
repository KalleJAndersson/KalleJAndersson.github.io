/* Bank Holiday: how everything looks. The plane, the sky and every bag are ready-made pictures. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, R = root.Rules, P = A.P, D = A.D, O = A.O, B = A.R, lin = A.lin, both = A.both, INK = '#2a2347';
  // Skies, one per flight: from top to bottom, clouds, stars or not, hills far below
  var SKY = [
    { c: ['#3fa7e8', '#8fd4f7', '#dff4ff'], cloud: '#fff', hill: '#7fc4e8' },
    { c: ['#5b6fd8', '#f5a3b5', '#ffe0b0'], cloud: '#fff0ea', hill: '#c98fc4' },
    { c: ['#2a2f7a', '#7a4f9e', '#f08a7a'], cloud: '#d9a6c9', hill: '#4f3a85', stars: 1 },
    { c: ['#0d1440', '#1f2a68', '#3d4f94'], cloud: '#5a6cae', hill: '#141c4e', stars: 2 },
    { c: ['#2f8f9e', '#8fe0cf', '#fff3c9'], cloud: '#fffdf0', hill: '#62bdb5' }
  ];
  var PORTS = ['Sunny Sands', 'Snowy Peaks', 'Coconut Bay', 'Old Harbour', 'Lemon Island', 'Windmill Town', 'Coral Reef', 'Moonlight City'];

  function sky(c, w, h, n) {
    var s = SKY[n % SKY.length], i, x; c.fillStyle = lin(c, 0, h, s.c[0], s.c[1], s.c[2]); c.fillRect(0, 0, w, h);
    if (s.stars) for (i = 0; i < 90 * s.stars; i++) { c.globalAlpha = 0.3 + A.rnd(i) * 0.7; D(c, A.rnd(i + 300) * w, A.rnd(i + 700) * h * 0.72, 0.7 + A.rnd(i + 90) * 1.3, '#fff'); }
    c.globalAlpha = 1;
    // islands and mountains far below
    [0.55, 0.9].forEach(function (a, k) {      // two rows of soft hills
      c.globalAlpha = a; c.fillStyle = s.hill; c.beginPath(); c.moveTo(0, h);
      for (x = 0; x <= w + 8; x += 8) c.lineTo(x, h * (0.88 + k * 0.05) - h * 0.045 * (Math.sin(x / (90 + k * 40) + n * 2 + k * 3) + Math.sin(x / (47 + k * 20) + n) * 0.5 + 0.6));
      c.lineTo(w + 8, h); c.fill();
    });
    c.globalAlpha = 1; c.fillStyle = lin(c, h * 0.8, h, 'rgba(255,255,255,0)', 'rgba(255,255,255,' + (s.stars ? 0.12 : 0.6) + ')'); c.fillRect(0, h * 0.8, w, h * 0.2);
  }
  function cloud(i, n, size) {
    var s = SKY[n % SKY.length];
    return A.unit('cloud' + i + '-' + n % SKY.length, 220, 110, size, function (c) {
      c.globalAlpha = s.stars > 1 ? 0.55 : 0.94;
      [[0, 8, 46], [-48, 20, 30], [46, 18, 34], [-22 + i * 14, -8, 32], [80, 30, 18], [-80, 32, 16]].forEach(function (q) { D(c, q[0], q[1], q[2], s.cloud); }); B(c, -92, 22, 186, 26, 13, s.cloud);
      c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.22; B(c, -110, 30, 220, 30, 0, s.c[0]);
    });
  }

  // ---------- the bags, each drawn w x h places of 100, middle at 0, 0, standing as it was packed ----------
  var CASE = [['#e8505b', '#b7323f', '#ffd9d0'], ['#2fa8a0', '#1b7a78', '#cdf5ea'], ['#f2a93b', '#c67c17', '#fff0c9'], ['#7a68d8', '#5446ac', '#e2dcff']];
  var HARD = [['#36a3e0', '#1d74b5', '#c9ebff'], ['#ef7a4d', '#c04f28', '#ffe0cc'], ['#59b56a', '#378a49', '#d9f5d6'], ['#e06aa6', '#b03f7d', '#ffd9ec']];
  var LEATHER = [['#a8693c', '#7b4522', '#ffd98a'], ['#8a4a52', '#5f2d38', '#ffc9a0'], ['#4f6f5a', '#33503f', '#ffe3a0'], ['#b5834a', '#85592a', '#fff0c9']];
  function outline(c, d, fill) { P(c, d, fill, INK, 5); }
  function rr(x, y, w, h, r) { return 'M' + (x + r) + ' ' + y + ' H' + (x + w - r) + ' Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r) + ' V' + (y + h - r) + ' Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w - r) + ' ' + (y + h) + ' H' + (x + r) + ' Q' + x + ' ' + (y + h) + ' ' + x + ' ' + (y + h - r) + ' V' + (y + r) + ' Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Z'; }
  function sticker(c, i, x, y, r) {
    if (i % 4 === 0) { D(c, x, y, r, '#fff'); D(c, x, y, r * 0.8, '#5ad1ff'); D(c, x, y + r * 0.1, r * 0.4, '#ffd23f'); B(c, x - r * 0.62, y + r * 0.3, r * 1.24, r * 0.26, 2, '#2f8f6f'); }
    else if (i % 4 === 1) { c.save(); c.translate(x, y); c.rotate(-0.25); B(c, -r, -r * 0.7, r * 2, r * 1.4, 4, '#fff'); B(c, -r * 0.8, -r * 0.5, r * 1.6, r * 0.5, 2, '#ff7a5c'); B(c, -r * 0.8, r * 0.05, r * 1.1, r * 0.2, 2, '#9fb0c4'); c.restore(); }
    else if (i % 4 === 2) { P(c, 'M' + x + ' ' + (y - r) + ' L' + (x + r) + ' ' + (y + r * 0.8) + ' H' + (x - r) + 'Z', '#ffd23f', '#fff', 4); P(c, 'M' + x + ' ' + (y - r * 0.35) + ' V' + (y + r * 0.25), null, INK, 4); D(c, x, y + r * 0.52, 2.6, INK); }
    else { P(c, 'M' + x + ' ' + (y + r * 0.9) + ' C' + (x - r * 1.7) + ' ' + (y - r * 0.3) + ' ' + (x - r * 0.7) + ' ' + (y - r * 1.2) + ' ' + x + ' ' + (y - r * 0.4) + ' C' + (x + r * 0.7) + ' ' + (y - r * 1.2) + ' ' + (x + r * 1.7) + ' ' + (y - r * 0.3) + ' ' + x + ' ' + (y + r * 0.9) + 'Z', '#ff5a7a', '#fff', 4); }
  }
  var BAG = {
    ball: function (c, k) {
      var col = [['#ff5a6e', '#ffd23f', '#36a3e0'], ['#7a68d8', '#ff9ad1', '#5ad1ff'], ['#2fa8a0', '#ffd23f', '#ff7a5c'], ['#ff8a2e', '#59b56a', '#ffd23f']][k];
      D(c, 0, 0, 45, '#fff'); c.save(); c.beginPath(); c.arc(0, 0, 45, 0, 7); c.clip();
      for (var i = 0; i < 6; i += 2) { var a = i * 1.0472 - 0.5; P(c, 'M-8 -10 Q' + Math.cos(a) * 34 + ' ' + Math.sin(a) * 34 + ' ' + Math.cos(a) * 60 + ' ' + Math.sin(a) * 60 + ' L' + Math.cos(a + 1.05) * 60 + ' ' + Math.sin(a + 1.05) * 60 + ' Q' + Math.cos(a + 0.9) * 30 + ' ' + Math.sin(a + 0.9) * 30 + ' -8 -10Z', col[i / 2]); }
      O(c, 6, 28, 46, 22, 'rgba(40,30,80,.13)'); c.restore(); D(c, -8, -10, 7, '#fff'); O(c, -20, -26, 10, 6, 'rgba(255,255,255,.8)', -0.6); A.ring(c, 0, 0, 45, INK, 5);
    },
    cabin: function (c, k) {      // a cabin bag on wheels
      var q = CASE[k]; both(function (s) { B(c, s * 26 - 9, 82, 18, 14, 5, INK); P(c, 'M' + s * 17 + ' -62 V-92', null, '#cfd6e4', 7); }); P(c, 'M-20 -92 H20', null, INK, 11);
      outline(c, rr(-45, -72, 90, 158, 18), lin(c, -72, 86, q[0], q[0], q[1])); P(c, 'M-22 -56 V70 M0 -56 V70 M22 -56 V70', null, q[1], 5); P(c, 'M-26 -56 V70 M-4 -56 V70 M18 -56 V70', null, 'rgba(255,255,255,.3)', 3);
      B(c, -37, -64, 74, 12, 6, 'rgba(255,255,255,.3)'); sticker(c, k + 1, -10, 6, 20); sticker(c, k + 2, 16, 48, 14);
    },
    board: function (c, k) {      // a surfboard
      var q = [['#ffe9b8', '#ff7a5c', '#2fa8a0'], ['#d9f5ff', '#36a3e0', '#ff9a3e'], ['#ffe0ee', '#e06aa6', '#7a68d8'], ['#e9ffd9', '#59b56a', '#ffb52e']][k], d = 'M0 -145 Q46 -94 45 -8 Q44 88 25 142 Q0 150 -25 142 Q-44 88 -45 -8 Q-46 -94 0 -145Z';
      outline(c, d, lin(c, -140, 140, '#fff', q[0])); c.save(); c.clip(new Path2D(d)); P(c, 'M-50 30 L50 -6 V26 L-50 62Z', q[1]); P(c, 'M-50 74 L50 38 V52 L-50 88Z', q[2]); P(c, 'M0 -145 V150', null, 'rgba(80,50,60,.18)', 4); P(c, 'M-30 -86 Q-36 -30 -34 10', null, 'rgba(255,255,255,.85)', 7); c.restore();
      for (var i = 0; i < 5; i++) { c.save(); c.translate(2, -66); c.rotate(i * 1.2566); O(c, 0, -14, 9, 13, q[1]); c.restore(); } D(c, 2, -66, 7, '#ffd23f'); P(c, d, null, INK, 5);
    },
    flamingo: function (c) {      // a blow-up flamingo: the neck stands in the upper left place
      P(c, 'M88 20 Q104 -4 84 -12 Q74 6 66 14Z', '#ff7fae', INK, 5);
      outline(c, 'M-94 40 Q-96 4 -54 6 H60 Q95 8 95 48 Q95 94 54 94 H-52 Q-94 92 -94 40Z', lin(c, 6, 94, '#ff9cc2', '#f0628f')); O(c, 6, 28, 62, 13, '#c43f70'); O(c, 6, 32, 58, 9, '#7a2350'); P(c, 'M-70 78 Q0 92 72 74', null, 'rgba(255,255,255,.45)', 7);
      P(c, 'M-62 46 C-94 6 -92 -36 -60 -60', null, INK, 39); P(c, 'M-62 46 C-94 6 -92 -36 -60 -60', null, '#ff9cc2', 29); P(c, 'M-60 62 C-90 24 -86 -10 -74 -34', null, 'rgba(255,255,255,.4)', 6);
      D(c, -48, -68, 27, INK); D(c, -48, -68, 22.5, '#ff9cc2'); P(c, 'M-30 -74 Q-4 -74 -10 -46 Q-20 -40 -24 -54Z', '#fff', INK, 4.5); P(c, 'M-15 -62 Q-6 -52 -11 -46 Q-20 -42 -22 -52Z', INK); D(c, -46, -73, 5.5, INK); D(c, -48, -75, 2, '#fff');
    },
    trunk: function (c, k) {      // an old leather trunk
      var q = LEATHER[k]; P(c, 'M-24 -80 Q-24 -97 0 -97 Q24 -97 24 -80', null, INK, 15); P(c, 'M-24 -80 Q-24 -95 0 -95 Q24 -95 24 -80', null, q[1], 8);
      outline(c, rr(-95, -82, 190, 177, 16), lin(c, -82, 95, q[0], q[0], q[1])); P(c, 'M-92 -18 H92', null, q[1], 6); P(c, 'M-92 -13 H92', null, 'rgba(255,255,255,.2)', 3);
      both(function (s) { B(c, s * 52 - 11, -80, 22, 173, 0, q[1]); P(c, 'M' + (s * 52 - 7) + ' -76 V90 M' + (s * 52 + 7) + ' -76 V90', null, 'rgba(255,255,255,.22)', 2); B(c, s * 52 - 15, -32, 30, 28, 5, q[2]); B(c, s * 52 - 7, -25, 14, 14, 2, q[1]); });
      both(function (s) { both(function (t) { P(c, 'M' + s * 92 + ' ' + (6 + t * 52) + ' Q' + s * 66 + ' ' + (6 + t * 54) + ' ' + s * 66 + ' ' + (6 + t * 86) + ' H' + s * 82 + ' Q' + s * 92 + ' ' + (6 + t * 86) + ' ' + s * 92 + ' ' + (6 + t * 76) + 'Z', q[2]); }); });
      sticker(c, k, -4, 34, 25); sticker(c, k + 3, 4, -46, 17); P(c, rr(-95, -82, 190, 177, 16), null, INK, 5);
    },
    family: function (c, k) {      // the big suitcase that is always too heavy
      var q = HARD[k]; P(c, 'M-40 -80 Q-40 -96 -20 -96 H20 Q40 -96 40 -80', null, INK, 15); P(c, 'M-38 -80 Q-38 -94 -20 -94 H20 Q38 -94 38 -80', null, '#cfd6e4', 7); both(function (s) { B(c, s * 100 - 14, 84, 28, 13, 5, INK); });
      outline(c, rr(-145, -80, 290, 168, 30), lin(c, -80, 88, q[0], q[0], q[1])); for (var i = -2; i <= 2; i++) { P(c, 'M' + i * 48 + ' -58 V66', null, q[1], 9); P(c, 'M' + (i * 48 - 6) + ' -58 V66', null, 'rgba(255,255,255,.28)', 4); }
      B(c, -128, -70, 256, 11, 5, 'rgba(255,255,255,.35)'); sticker(c, k + 1, -72, 10, 30); sticker(c, k + 2, 20, -14, 24); sticker(c, k + 3, 84, 30, 26); both(function (s) { B(c, s * 58 - 13, -84, 26, 16, 4, '#ffd98a'); });
    },
    giraffe: function (c) {      // a toy giraffe that would not fit in the suitcase: lies along the bottom, neck up at the left
      var y = '#ffc94a', sp = '#c97a2a'; P(c, 'M126 70 Q146 60 142 34', null, INK, 11); P(c, 'M126 70 Q144 60 141 36', null, y, 5); D(c, 141, 34, 7, sp);
      outline(c, 'M-104 -92 Q-60 -92 -58 -60 L-54 40 Q-50 54 -30 54 H90 Q144 56 144 100 Q144 145 96 145 H-92 Q-145 145 -145 92 L-140 -52 Q-140 -92 -104 -92Z', lin(c, -100, 145, '#ffdc7a', y));
      [[-120, -26, 12], [-84, 4, 13], [-116, 44, 14], [-74, 66, 14], [-104, 100, 17], [-40, 92, 19], [16, 80, 14], [26, 122, 15], [76, 92, 18], [112, 116, 12], [-60, 128, 11]].forEach(function (q) { O(c, q[0], q[1], q[2], q[2] * 0.86, sp, q[1]); });
      both(function (s) { P(c, 'M' + (-92 + s * 13) + ' -116 V-136', null, INK, 11); P(c, 'M' + (-92 + s * 13) + ' -116 V-136', null, y, 5); D(c, -92 + s * 13, -139, 7.5, sp); }); outline(c, 'M-126 -112 Q-124 -128 -96 -128 Q-66 -128 -62 -106 Q-48 -100 -52 -80 Q-56 -64 -80 -66 L-108 -72 Q-128 -80 -126 -112Z', '#ffdc7a'); P(c, 'M-126 -108 Q-148 -118 -145 -96 Q-138 -86 -124 -92Z', y, INK, 4.5);
      D(c, -88, -104, 6.5, INK); D(c, -90, -106.5, 2.3, '#fff'); D(c, -60, -90, 3, sp); P(c, 'M-76 -78 Q-68 -74 -60 -78', null, sp, 4);
      both(function (s) { P(c, 'M' + (44 + s * 34) + ' 142 q-4 -20 6 -30', null, sp, 5); });
    },
    parasol: function (c, k) {      // a beach parasol: wide above, a pole in the middle
      var q = [['#ff5a6e', '#fff6e4'], ['#36a3e0', '#fff6e4'], ['#ffb52e', '#fff6e4'], ['#59b56a', '#fff6e4']][k], d = 'M-145 -62 Q-128 -144 0 -145 Q128 -144 145 -62 Q121 -42 97 -60 Q72 -42 48 -60 Q24 -42 0 -60 Q-24 -42 -48 -60 Q-72 -42 -97 -60 Q-121 -42 -145 -62Z';
      P(c, 'M0 -70 V138', null, INK, 24); P(c, 'M0 -70 V138', null, '#f3dcae', 14); P(c, 'M-4 -40 V130', null, '#fff', 4); outline(c, rr(-32, 62, 64, 82, 14), lin(c, 62, 144, q[0], q[0])); B(c, -24, 74, 48, 10, 4, 'rgba(255,255,255,.4)'); D(c, 0, 112, 12, q[1]);
      P(c, d, q[1]); c.save(); c.clip(new Path2D(d)); P(c, 'M0 -148 Q-60 -110 -97 -40 H-150 V-80 Q-110 -140 0 -148Z M0 -148 Q-28 -110 -48 -40 H0Z M0 -148 Q74 -110 97 -40 H48 Q34 -110 0 -148Z', q[0]); O(c, -50, -122, 44, 10, 'rgba(255,255,255,.4)', -0.3); c.restore(); P(c, d, null, INK, 5);
    }
  };
  function bag(kind, look, u) {
    var k = R.KINDS[kind], s = R.SHAPES[kind][0];
    return A.unit('bag' + kind + '-' + look, s.w * 100 + 12, s.h * 100 + 12, u, function (c) { BAG[k.name](c, look); });
  }
  // Which way a bag lies: middle at x, y in pixels, lift: bigger while it is carried
  function put(c, b, x, y, u, k) { var s = R.SHAPES[b.kind][b.rot]; A.put(c, bag(b.kind, b.look, u), x + s.w * u / 2, y + s.h * u / 2, k === undefined ? 1 : k, b.rot * Math.PI / 2); }

  // ---------- the plane, seen from behind: 0, 0 is the upper left corner of the hold ----------
  var DOME = 2.05, RIM = 0.34;
  function hullPath(u, o, top) {      // o: how far outside the places, in places
    var w = R.W * u, h = R.H * u, r = (1.32 + o) * u, t = -top * u - o * u, tr = (2.1 + o) * u;
    return 'M' + -o * u + ' ' + (t + tr) + ' Q' + -o * u + ' ' + t + ' ' + (tr - o * u) + ' ' + t + ' H' + (w + o * u - tr) + ' Q' + (w + o * u) + ' ' + t + ' ' + (w + o * u) + ' ' + (t + tr) + ' V' + (h + o * u - r) + ' Q' + (w + o * u) + ' ' + (h + o * u) + ' ' + (w + o * u - r) + ' ' + (h + o * u) + ' H' + (r - o * u) + ' Q' + -o * u + ' ' + (h + o * u) + ' ' + -o * u + ' ' + (h + o * u - r) + 'Z';
  }
  function body(u) {
    var m = 1.2 * u, w = R.W * u, h = R.H * u;
    return K.pic('body' + u, w + m * 2, h + DOME * u + m * 2, function (c) {
      c.translate(m, m + DOME * u); var x, y, i;
      c.save(); c.shadowColor = 'rgba(20,20,60,.45)'; c.shadowBlur = u * 0.6; c.shadowOffsetY = u * 0.15; P(c, hullPath(u, RIM, DOME), '#f4f7fb'); c.restore();
      P(c, hullPath(u, RIM, DOME), (function () { var g = c.createLinearGradient(-RIM * u, 0, w + RIM * u, 0); g.addColorStop(0, '#c4cfdf'); g.addColorStop(0.12, '#fff'); g.addColorStop(0.75, '#f4f7fb'); g.addColorStop(1, '#a9b7cd'); return g; })());
      P(c, hullPath(u, RIM * 0.55, DOME), null, '#ff7a5c', u * 0.1);
      P(c, hullPath(u, 0.1, DOME), '#8fa0bd');
      // the hold: soft padding with ribs and rivets
      c.save(); c.clip(new Path2D('M' + -u * 0.05 + ' ' + -u * 0.05 + ' H' + (w + u * 0.05) + ' V' + (h + u * 0.05 - u * 1.3) + ' Q' + (w + u * 0.05) + ' ' + (h + u * 0.05) + ' ' + (w - u * 1.25) + ' ' + (h + u * 0.05) + ' H' + u * 1.25 + ' Q' + -u * 0.05 + ' ' + (h + u * 0.05) + ' ' + -u * 0.05 + ' ' + (h - u * 1.25) + 'Z')); c.fillStyle = lin(c, 0, h, '#38508a', '#2c3c70', '#232c58'); c.fillRect(-u, -u, w + u * 2, h + u * 2);
      for (y = 0; y < R.H; y++) for (x = 0; x < R.W; x++) if (R.hull(x, y)) { B(c, x * u + u * 0.05, y * u + u * 0.05, u * 0.9, u * 0.9, u * 0.17, (x + y) % 2 ? 'rgba(255,255,255,.055)' : 'rgba(255,255,255,.085)'); }
      for (i = 0; i < 4; i++) { B(c, (i * 2 + 1) * u - u * 0.03, -u, u * 0.06, h + u, 0, 'rgba(10,15,45,.16)'); }
      [0, 1].forEach(function (s) { P(c, 'M' + (s ? w + u * 0.05 : -u * 0.05) + ' ' + (h - u) + ' H' + (s ? w - u : u) + ' V' + (h + u * 0.1), '#8fa0bd'); P(c, 'M' + (s ? w - u * 0.12 : u * 0.12) + ' ' + (h - u * 0.9) + ' L' + (s ? w - u * 0.9 : u * 0.9) + ' ' + (h - u * 0.12), null, 'rgba(255,255,255,.35)', u * 0.06); });
      c.restore();
      // the flight deck above the hold
      c.save(); c.clip(new Path2D(hullPath(u, 0.05, DOME - 0.1))); c.fillStyle = lin(c, -DOME * u, 0, '#ffe7b8', '#ffd08a'); c.fillRect(-u, -DOME * u - u, w + 2 * u, (DOME + 1) * u); for (i = 0; i < 18; i++) B(c, i * u * 0.5, -DOME * u - u, u * 0.22, DOME * u + u, 0, 'rgba(255,255,255,.22)'); c.restore();
      B(c, -u * 0.08, -u * 0.13, w + u * 0.16, u * 0.17, u * 0.05, '#6b7a99'); for (i = 0; i < 16; i++) D(c, (i + 0.5) * u * 0.5, -u * 0.045, u * 0.03, '#c9d4e8');
      for (i = 0; i < 12; i++) both(function (s) { D(c, w / 2 + s * (w / 2 + RIM * u * 0.86), (i + 0.4) * u, u * 0.035, '#9aa9c2'); });
    });
  }
  function wing(u, long) {      // the left one, its root at the right edge
    return K.pic('wing' + u + Math.round(long), long + u, u * 5, function (c) {
      var L = long, y = u * 2.2; P(c, 'M' + (L + u) + ' ' + (y - u * 0.55) + ' L' + u * 0.5 + ' ' + (y + u * 0.02) + ' Q' + u * 0.1 + ' ' + (y + u * 0.2) + ' ' + u * 0.5 + ' ' + (y + u * 0.35) + ' L' + (L + u) + ' ' + (y + u * 0.75) + 'Z', lin(c, y - u * 0.5, y + u * 0.7, '#fff', '#dfe7f2', '#93a4c0'));
      P(c, 'M' + (L + u) + ' ' + (y + u * 0.5) + ' L' + u * 0.7 + ' ' + (y + u * 0.27), null, '#ff7a5c', u * 0.12); P(c, 'M' + u * 0.45 + ' ' + (y + u * 0.2) + ' L' + u * 0.2 + ' ' + (y - u * 0.75) + ' L' + u * 0.75 + ' ' + (y - u * 0.02) + 'Z', '#ff7a5c');
      if (L > u * 2.4) { var x = L - u * 1.7, r = u * 0.82, cy = y + u * 0.95; P(c, 'M' + (x - u * 0.25) + ' ' + y + ' L' + (x - u * 0.18) + ' ' + (cy - r * 0.6) + ' H' + (x + u * 0.18) + ' L' + (x + u * 0.25) + ' ' + y + 'Z', '#b9c6da'); D(c, x, cy, r, '#8496b5'); D(c, x, cy, r * 0.9, '#eef3fa'); D(c, x, cy, r * 0.7, '#3a4468'); D(c, x, cy, r * 0.6, '#ff9a3e'); D(c, x, cy, r * 0.42, '#ffe27a'); D(c, x, cy, r * 0.2, '#fff'); }
    });
  }
  // The pilot: a cat with a cap. look: -1, 0, 1 where it looks; fear: big eyes
  function pilot(look, fear, size) {
    return A.unit('pilot' + look + (fear ? 'f' : ''), 150, 150, size, function (c) {
      D(c, 0, 0, 74, '#c98a3a'); D(c, 0, 0, 68, '#8fd4f7'); c.save(); c.beginPath(); c.arc(0, 0, 68, 0, 7); c.clip();
      [[-50, 40, 22], [-20, 52, 26], [40, 44, 24]].forEach(function (q) { D(c, q[0], q[1], q[2], '#fff'); }); P(c, 'M-50 80 Q-46 30 0 30 Q46 30 50 80Z', '#2f3f7a'); P(c, 'M-14 32 L0 54 L14 32Z', '#fff'); P(c, 'M-4 40 h8 l5 30 h-18Z', '#ff5a6e');
      c.translate(look * 5, 4); both(function (s) { P(c, 'M' + s * 36 + ' -4 L' + s * 34 + ' -44 L' + s * 10 + ' -26Z', '#f09a4a'); P(c, 'M' + s * 31 + ' -12 L' + s * 30 + ' -34 L' + s * 16 + ' -22Z', '#ffc9b0'); }); O(c, 0, 4, 41, 34, '#f7a857'); O(c, look * 5, 18, 21, 15, '#fff4e4');
      both(function (s) { var e = fear ? 12 : 9.5; O(c, s * 17 + look * 5, 0, e, e * 1.1, '#fff'); O(c, s * 17 + look * 9, fear ? 0 : 1, fear ? 5 : 6.4, fear ? 5.5 : 7.6, INK); D(c, s * 17 + look * 9 - 2, -2, 2.1, '#fff'); P(c, 'M' + (s * 32 + look * 3) + ' 14 L' + s * 50 + ' 10 M' + (s * 32 + look * 3) + ' 20 L' + s * 49 + ' 23', null, INK, 2); });
      O(c, look * 6, 11, 5, 3.6, '#e2607a'); if (fear) O(c, look * 6, 24, 6, 7.5, '#7a2a3a'); else P(c, 'M' + (look * 6 - 9) + ' 17 q4.5 6 9 0 q4.5 6 9 0', null, INK, 2.6);
      P(c, 'M-34 -22 Q-46 -52 0 -56 Q46 -52 34 -22 Q0 -34 -34 -22Z', '#fff'); P(c, 'M-35 -21 Q0 -34 35 -21 L33 -12 Q0 -24 -33 -12Z', INK); P(c, 'M-30 -14 Q0 -26 30 -14 Q24 -3 0 -5 Q-24 -3 -30 -14Z', '#3b3560'); P(c, 'M-15 -34 L0 -29 L15 -34 M0 -40 V-28', null, '#ffc93f', 5); c.restore();
      A.ring(c, 0, 0, 71, '#ffd98a', 6);
    });
  }
  // The gauge: a little plane that leans the way it is going to bank, and a lamp for each bag left before that.
  function gauge(dir, left, of, size, lit) {
    return A.unit('gauge' + dir + left + '-' + of + (lit ? 'l' : ''), 150, 150, size, function (c) {
      var hot = left <= 1; D(c, 0, 0, 74, '#5a6787'); D(c, 0, 0, 67, INK); c.save(); c.beginPath(); c.arc(0, -4, 48, 0, 7); c.clip(); c.save(); c.translate(0, -4); c.rotate(dir * 0.42); c.fillStyle = hot ? '#ff9a5c' : '#5ac0f2'; c.fillRect(-80, -80, 160, 160); c.fillStyle = hot ? '#c94b3a' : '#a8743c'; c.fillRect(-80, 7, 160, 90); c.fillStyle = '#fff'; c.fillRect(-80, 5, 160, 4);
      P(c, 'M-42 0 H-13 A13 13 0 0 1 13 0 H42 V7 H12 A13 13 0 0 1 -12 7 H-42Z', '#fff', INK, 4); P(c, 'M-3 -12 L0 -29 L3 -12Z', '#fff', INK, 3); c.restore(); c.restore(); A.ring(c, 0, -4, 49, '#8fa0bd', 4);
      for (var i = 0; i < of; i++) { var a = Math.PI * 0.5 + (i - (of - 1) / 2) * 0.34; D(c, Math.cos(a) * 58, -2 + Math.sin(a) * 58, 7, i < left ? hot ? '#ff5a4a' : '#ffd23f' : '#4a4670'); }
      P(c, 'M' + dir * 44 + ' 30 L' + dir * 66 + ' 40 L' + dir * 50 + ' 58Z', lit ? '#fff' : hot ? '#ff5a4a' : '#ffd23f', INK, 4);
    });
  }
  function chevron(dir, u) { return A.unit('chev' + dir, 70, 100, u, function (c) { P(c, 'M' + -dir * 16 + ' -34 L' + dir * 16 + ' 0 L' + -dir * 16 + ' 34', null, '#ffb52e', 17); }); }
  function glass(u) { return A.unit('glass', 170, 170, u, function (c) { D(c, 0, 0, 80, '#c98a3a'); D(c, 0, 0, 74, '#6d4a2c'); D(c, 0, 0, 74, 'rgba(255,240,210,.2)'); A.ring(c, 0, 0, 77, '#ffd98a', 5); }); }

  root.Draw = { SKY: SKY, PORTS: PORTS, sky: sky, cloud: cloud, bag: bag, put: put, body: body, wing: wing, pilot: pilot, gauge: gauge, chevron: chevron, glass: glass, DOME: DOME, RIM: RIM, hullPath: hullPath };
})(window);
