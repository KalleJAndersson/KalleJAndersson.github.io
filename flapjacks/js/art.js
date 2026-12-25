/* Flapjack Weather: the painted parts. The view from the café window, the table and the pancakes.
 * The big pieces are painted once per weather and size and then copied, so the game stays quick on a phone. */
(function (root) {
  'use strict';
  var S = root.Scenery, box = S.box, oval = S.oval, disc = S.disc, path = S.path, lin = S.lin;
  var LAND = 460;            // height of the painted landscape
  var LINE = '#7a4115';

  // sky top, sky bottom, far hills, middle, near, tree light/mid/dark
  var MOOD = {
    sunny:   ['#4fb6ee', '#d9f3ff', '#a9dc9c', '#86cc6b', '#6abb55', '#a6e06c', '#62b84c', '#3f9146'],
    breezy:  ['#62bbe8', '#e4f6fd', '#aedaa0', '#8dca73', '#72b95c', '#b4df74', '#74b94f', '#4b9148'],
    gusty:   ['#86aece', '#e6eef4', '#a9c79c', '#8bb476', '#72a05e', '#d9b95c', '#b5903f', '#8a6a34'],
    drizzle: ['#7e93a8', '#d3dfe6', '#94b29a', '#76a07a', '#5f8c66', '#7fae78', '#5b8f62', '#406f50'],
    snow:    ['#a3bdd6', '#f3f8fc', '#e2ebf4', '#eef4fa', '#fbfdff', '#ffffff', '#dfeaf4', '#b4c8da'],
    storm:   ['#3d4963', '#94a2b8', '#5f7a73', '#4d6b5c', '#3f5b4c', '#5f8766', '#456a52', '#314f40']
  };

  function house(c, x, y, k, wall, roof, dark, lit) {
    S.at(c, x, y, k, function () {
      box(c, 16, -84, 11, 26, 2, '#b9785a');
      box(c, -34, -48, 68, 48, 2, wall); box(c, 14, -48, 20, 48, 0, 'rgba(90,50,30,.1)');
      path(c, 'M-42 -44 L0 -84 L42 -44Z', roof); path(c, 'M0 -84 L42 -44 L26 -44Z', dark);
      [-24, 10].forEach(function (a) { box(c, a, -36, 14, 15, 2, '#fff'); box(c, a + 2, -34, 10, 11, 1, lit ? '#ffd76a' : '#9fd8f2'); });
      box(c, -7, -26, 14, 26, 3, dark); disc(c, 4, -12, 1.4, '#ffe08a');
    });
  }

  var cache = {};
  function sheet(key, w, h, dpr, draw) {
    var id = key + '|' + Math.round(w) + '|' + Math.round(h) + '|' + dpr;
    if (cache[key] && cache[key].id === id) return cache[key].cv;
    var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * dpr)); cv.height = Math.max(1, Math.round(h * dpr));
    var c = cv.getContext('2d'); c.scale(dpr, dpr); draw(c);
    cache[key] = { id: id, cv: cv };
    return cv;
  }

  /** The valley outside the café. The near meadow starts 150 px above the bottom. */
  function paintLand(c, w, h, weather) {
    var m = MOOD[weather], snow = weather === 'snow', dim = weather === 'storm' || weather === 'drizzle', r = S.rand(11), i;
    S.hills(c, w, h, h - 250, 90, 190, m[2], 5);
    for (i = 0; i < w / 46; i++) S.pine(c, i * 46 + r(0, 26), h - 238 + r(-10, 12), r(0.45, 0.7), snow ? '#9fbccb' : m[6], snow ? '#86a6b8' : m[7], snow ? '#fff' : null);
    S.hills(c, w, h, h - 205, 46, 150, m[3], 9);
    // a village on the hill
    [[0.16, 0.72, '#fff1d6', '#e0605a', '#b8433f'], [0.33, 0.6, '#ffe3e0', '#5b8fc9', '#3f6ea6'], [0.8, 0.8, '#fff6e6', '#e58a3c', '#b9642a']].forEach(function (a, n) {
      house(c, w * a[0], h - 196 + (n === 1 ? 6 : 14), a[1], a[2], a[3], a[4], dim);
      if (snow) path(c, 'M' + (w * a[0] - 42 * a[1]) + ' ' + (h - 196 + (n === 1 ? 6 : 14) - 44 * a[1]) + ' l' + 42 * a[1] + ' ' + -40 * a[1] + ' l' + 42 * a[1] + ' ' + 40 * a[1], null, '#fff', 6);
    });
    S.tree(c, w * 0.56, h - 178, 0.75, m[5], m[6], m[7]);
    S.tree(c, w * 0.95, h - 172, 0.95, m[5], m[6], m[7]);
    S.tree(c, w * 0.02, h - 170, 0.9, m[5], m[6], m[7]);
    // the near meadow, a fence and flowers
    S.hills(c, w, h, h - 158, 22, 170, m[4], 3);
    c.fillStyle = snow ? '#e6eff7' : '#fff8ea'; c.strokeStyle = 'rgba(110,80,50,.25)'; c.lineWidth = 1;
    box(c, 0, h - 160, w, 6, 0, c.fillStyle); box(c, 0, h - 143, w, 6, 0, snow ? '#e6eff7' : '#fff8ea');
    for (i = 6; i < w; i += 23) { c.beginPath(); c.moveTo(i, h - 130); c.lineTo(i, h - 166); c.lineTo(i + 6, h - 174); c.lineTo(i + 12, h - 166); c.lineTo(i + 12, h - 130); c.closePath(); c.fillStyle = '#fffdf6'; c.fill(); c.stroke(); }
    if (!snow) for (i = 0; i < w / 15; i++) { var x = r(0, w), y = h - r(100, 134); S.flower(c, x, y, r(0.45, 0.7), ['#ff9ec1', '#fff', '#ffd45c', '#c5a3f2'][i % 4], '#ffb92e', m[7]); }
    if (dim) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = weather === 'storm' ? 'rgba(40,50,80,.28)' : 'rgba(80,100,130,.16)'; c.fillRect(0, 0, w, h); }
  }
  function land(ctx, w, base, dpr, weather) {
    ctx.drawImage(sheet('land' + weather, w, LAND, dpr, function (c) { paintLand(c, w, LAND, weather); }), 0, base + 130 - LAND, w, LAND);
  }

  /** The gingham cloth, 0 at the table's back edge. */
  function table(ctx, w, top, h, dpr) {
    ctx.drawImage(sheet('table', w, h, dpr, function (c) {
      c.fillStyle = '#fffaf2'; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(226,72,72,.5)';
      var n = 24, x, y;
      for (x = -n / 2 + (w / 2) % (2 * n); x < w; x += 2 * n) c.fillRect(x, 0, n, h);
      for (y = 10; y < h; y += 2 * n) c.fillRect(0, y, w, n);
      c.fillStyle = lin(c, 0, h, ['rgba(120,40,20,0)', 'rgba(120,40,20,.2)']); c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(0, 0, w, 4);
      c.fillStyle = 'rgba(110,40,20,.12)'; c.fillRect(0, 4, w, 5);
    }), 0, top, w, h);
  }

  function bottle(c) {
    oval(c, 0, 1, 21, 4, 'rgba(90,30,10,.2)');
    path(c, 'M12 -44 Q27 -44 24 -30 Q21 -20 13 -20', null, '#b8571c', 5);
    path(c, 'M-15 0 Q-18 -32 -7 -48 L-7 -58 L7 -58 L7 -48 Q18 -32 15 0Z', '#c8661f', LINE, 2.5);
    path(c, 'M-10 -4 Q-13 -30 -4 -46', null, 'rgba(255,215,140,.75)', 3.5);
    box(c, -9, -68, 18, 11, 3, '#e8483f'); box(c, -14, -29, 28, 18, 4, '#fff3d6');
    path(c, 'M0 -26 l2.6 4.4 5 -.8 -2 5 -5.6 3 -5.6 -3 -2 -5 5 .8Z', '#e0605a');
  }
  function mug(c) {
    oval(c, 0, 1, 22, 4, 'rgba(90,30,10,.2)');
    path(c, 'M15 -25 Q31 -26 29 -14 Q27 -5 14 -7', null, '#2f86b5', 5.5);
    path(c, 'M-17 -32 L17 -32 L15 -3 Q14 0 10 0 L-10 0 Q-14 0 -15 -3Z', '#4fb0dc', '#235f85', 2.5);
    oval(c, 0, -32, 17, 4.5, '#fff'); oval(c, 0, -31.5, 14, 3.2, '#7a4522');
    path(c, 'M-11 -25 L-10 -6', null, 'rgba(255,255,255,.6)', 3.5); S.face(c, 2, -18, 0.55, 'smile', '#1f4d6b');
  }
  function things(ctx, w, top) {
    S.put(ctx, S.pic('fj-bottle', 80, 150, function (c) { c.translate(0, 40); bottle(c); }), 32, top - 36, 1);
    S.put(ctx, S.pic('fj-mug', 80, 150, function (c) { c.translate(0, 40); mug(c); }), w - 38, top - 36, 1);
  }

  function plate(ctx, x, y, pw) {
    oval(ctx, x, y + 9, pw * 0.62, 8, 'rgba(100,30,15,.22)');
    oval(ctx, x, y + 5, pw * 0.4, 7, '#8fb6cf');
    oval(ctx, x, y + 1, pw * 0.57, 9, '#cfe1ec'); oval(ctx, x, y - 1, pw * 0.57, 8.5, '#ffffff');
    ctx.strokeStyle = '#5aa9d4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(x, y - 1, pw * 0.52, 7, 0, 0, 6.2832); ctx.stroke();
    oval(ctx, x, y - 1, pw * 0.42, 5, '#e9f2f8');
  }

  /** A fluffy pancake from the side, centred on 0, 0. */
  function pancake(c, w, h, glued) {
    var l = -w / 2, r = Math.min(h / 2, w / 2), e = Math.min(r * 0.9, 9);
    box(c, l, -h / 2, w, h, r, null);
    c.fillStyle = lin(c, -h / 2, h / 2, ['#d98a34', '#eeb055', '#ffe0a0', '#ffdc97', '#e49c42', '#b8691f']); c.fill();
    c.strokeStyle = LINE; c.lineWidth = Math.max(1.5, Math.min(2.4, h * 0.11)); c.stroke();
    c.fillStyle = 'rgba(255,244,205,.75)'; box(c, l + r, -h / 2 + h * 0.13, w * 0.42, Math.min(4, h * 0.13), 2, c.fillStyle);
    // little air holes along the soft middle
    c.fillStyle = 'rgba(196,120,45,.55)';
    [0.16, 0.29, 0.47, 0.6, 0.78, 0.88].forEach(function (k, i) { c.beginPath(); c.ellipse(l + w * k, (i % 2 ? 1 : -1) * h * 0.06, 1.9, 1.2, 0, 0, 6.2832); c.fill(); });
    if (glued) syrup(c, w * 0.94, -h / 2, h * 0.95, e);
  }
  function syrup(c, w, y, drop, e) {
    var l = -w / 2, ks = [0.1, 0.27, 0.5, 0.7, 0.9], ds = [0.5, 1, 0.42, 0.85, 0.55];
    c.fillStyle = '#93430e'; box(c, l, y - 2.4, w, 5.4, 2.7, c.fillStyle);
    ks.forEach(function (k, i) { box(c, l + w * k - e * 0.45, y - 1, e * 0.9, drop * ds[i] + 2, e * 0.45, '#93430e'); });
    box(c, l + 5, y - 1.4, w * 0.5, 1.7, 0.8, 'rgba(255,205,125,.85)');
  }
  function butter(c, k) {
    path(c, 'M' + -4.2 * k + ' ' + -2.4 * k + ' L' + -2.8 * k + ' ' + -3.8 * k + ' L' + 4.2 * k + ' ' + -3.8 * k + ' L' + 3 * k + ' ' + -2.4 * k + 'Z', '#fff6bd', '#b98419', 1.5);
    box(c, -4.2 * k, -2.4 * k, 7.2 * k, 2.5 * k, 1.5, '#ffe06a'); c.strokeStyle = '#b98419'; c.lineWidth = 1.5; c.stroke();
    path(c, 'M' + 3 * k + ' ' + -2.4 * k + ' L' + 4.2 * k + ' ' + -3.8 * k + ' L' + 4.2 * k + ' ' + -1.2 * k + ' L' + 3 * k + ' ' + 0.1 * k + 'Z', '#f2c53d', '#b98419', 1.5);
  }

  function pan(c, x, y, r, dir, k) {
    c.save(); c.translate(x, y); c.scale(dir, 1);
    path(c, 'M' + r * 0.9 + ' ' + 0.6 * k + ' L' + (r + 6 * k) + ' ' + -1.4 * k, null, '#26262e', 2.6 * k);
    path(c, 'M' + (r + 5 * k) + ' ' + -1.2 * k + ' L' + (r + 14 * k) + ' ' + -3.4 * k, null, '#6b3714', 4 * k);
    path(c, 'M' + (r + 5 * k) + ' ' + -1.4 * k + ' L' + (r + 14 * k) + ' ' + -3.6 * k, null, '#d9793a', 2.8 * k);
    path(c, 'M' + (r + 6 * k) + ' ' + -2.2 * k + ' L' + (r + 13 * k) + ' ' + -4 * k, null, 'rgba(255,225,180,.6)', 0.7 * k);
    c.beginPath(); c.moveTo(-r, 0); c.bezierCurveTo(-r * 0.95, 5.6 * k, -r * 0.7, 5.8 * k, 0, 5.8 * k); c.bezierCurveTo(r * 0.7, 5.8 * k, r * 0.95, 5.6 * k, r, 0); c.closePath();
    c.fillStyle = lin(c, 0, 6 * k, ['#5b5d6b', '#33343e', '#23232b']); c.fill(); c.strokeStyle = '#1b1b22'; c.lineWidth = 2; c.stroke();
    path(c, 'M' + -r * 0.82 + ' ' + 2.2 * k + ' Q' + -r * 0.7 + ' ' + 4 * k + ' ' + -r * 0.3 + ' ' + 4.4 * k, null, 'rgba(255,255,255,.28)', 0.8 * k);
    oval(c, 0, 0, r, 1.9 * k, '#7b7e8e'); oval(c, 0, 0.2 * k, r * 0.93, 1.4 * k, '#3b3c47');
    c.restore();
  }

  /** The café's striped awning along the top. */
  function awning(ctx, w, h, dpr) {
    ctx.drawImage(sheet('awning', w, h + 24, dpr, function (c) {
      var n = Math.max(6, Math.round(w / 48)) | 1, s = w / n, i;
      for (i = 0; i < n; i++) {
        c.fillStyle = 'rgba(60,40,60,.16)'; c.beginPath(); c.arc((i + 0.5) * s, h + 4, s / 2, 0, Math.PI); c.fill();
      }
      for (i = 0; i < n; i++) {
        c.fillStyle = i % 2 ? '#fff7e8' : '#ee5a52'; c.fillRect(i * s, 0, s + 0.6, h);
        c.beginPath(); c.arc((i + 0.5) * s, h, s / 2, 0, Math.PI); c.fillStyle = i % 2 ? '#f6e4c8' : '#d8433e'; c.fill();
      }
      c.fillStyle = lin(c, 0, h, ['rgba(90,20,30,.28)', 'rgba(90,20,30,0)', 'rgba(90,20,30,.14)']); c.fillRect(0, 0, w, h);
    }), 0, 0, w, h + 24);
  }

  function sun(ctx, x, y, t) {
    S.glow(ctx, x, y, 105, '255,236,150', 0.75);
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * 0.12); ctx.fillStyle = '#ffd85a';
    for (var i = 0; i < 12; i++) { ctx.rotate(6.2832 / 12); ctx.beginPath(); ctx.moveTo(-5, -38); ctx.lineTo(0, -51); ctx.lineTo(5, -38); ctx.fill(); }
    ctx.restore();
    disc(ctx, x, y, 33, '#ffc93c'); disc(ctx, x - 2, y - 2, 29, '#ffdf6e'); S.face(ctx, x, y - 2, 0.95, 'smile', '#8a4a12');
  }

  root.FJArt = { MOOD: MOOD, land: land, paintLand: paintLand, LAND: LAND, table: table, things: things, plate: plate, pancake: pancake, syrup: syrup, butter: butter, pan: pan, awning: awning, sun: sun };

  // wide windows: the same morning on both sides of the café
  Scenery.mount({ still: function (c, w, h) {
    c.fillStyle = lin(c, 0, h * 0.8, [MOOD.sunny[0], MOOD.sunny[1]]); c.fillRect(0, 0, w, h);
    if (w <= 520) return;
    [[0.08, 0.2, 1.1], [0.2, 0.42, 0.7], [0.82, 0.14, 0.9], [0.93, 0.38, 1.2]].forEach(function (a) { S.cloud(c, w * a[0], h * a[1], a[2], '#fff', '#d5eaf6'); });
    c.fillStyle = MOOD.sunny[4]; c.fillRect(0, h - 100, w, 100);
    c.save(); c.translate(0, h - LAND + 10); paintLand(c, w, LAND, 'sunny'); c.restore();
  } });
})(window);
