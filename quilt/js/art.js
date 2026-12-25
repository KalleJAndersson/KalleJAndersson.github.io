/* Grandma's Quilt: her living room behind the page, on a winter evening. */
(function (root) {
  'use strict';
  var S = root.Scenery, P = S.path, win = null, cat = null;
  function wall(c, w, h, floor) {
    c.fillStyle = S.lin(c, 0, floor, ['#8d5570', '#a5647c', '#c07f86']); c.fillRect(0, 0, w, h);
    for (var x = 0, i = 0; x < w + 60; x += 60, i++) {   // wallpaper: soft stripes with small roses
      if (i % 2) { c.fillStyle = 'rgba(255,225,215,.07)'; c.fillRect(x, 0, 60, floor); }
      for (var y = (i % 2 ? 40 : 80); y < floor - 46; y += 80) {
        S.oval(c, x + 24, y + 7, 7, 3, 'rgba(150,205,150,.28)', 0.5); S.oval(c, x + 37, y + 7, 7, 3, 'rgba(150,205,150,.28)', -0.5);
        S.disc(c, x + 30, y, 6, 'rgba(255,196,196,.34)'); S.disc(c, x + 30, y, 3, 'rgba(255,240,225,.36)');
      }
    }
    c.fillStyle = '#e9cdb4'; c.fillRect(0, floor - 26, w, 26); c.fillStyle = '#fbe7d1'; c.fillRect(0, floor - 26, w, 6); c.fillStyle = 'rgba(80,40,40,.2)'; c.fillRect(0, floor - 4, w, 4);
    c.fillStyle = S.lin(c, floor, h, ['#a86a44', '#8a5234', '#6b3d2a']); c.fillRect(0, floor, w, h);
    c.strokeStyle = 'rgba(60,28,20,.25)'; c.lineWidth = 2; c.beginPath();
    for (var yy = floor, k = 0, r = S.rand(4); yy < h; yy += 22 + k * 5, k++) { c.moveTo(0, yy); c.lineTo(w, yy); for (x = r(0, 160); x < w; x += r(120, 240)) { c.moveTo(x, yy); c.lineTo(x, yy + 22 + k * 5); } }
    c.stroke();
  }
  function windowPic(c, x, y, k) {
    win = { x: x, y: y, k: k };
    S.at(c, x, y, k, function () {
      S.box(c, -66, -84, 132, 168, 10, '#f6e2cb'); c.save(); S.box(c, -56, -74, 112, 148, 5); c.clip();
      c.fillStyle = S.lin(c, -74, 74, ['#2b2f6e', '#6a5ba0', '#e09a98']); c.fillRect(-60, -80, 120, 160);
      S.disc(c, 30, -46, 12, '#fff3c8'); S.hills(c, 70, 90, 46, 16, 60, '#cfd9f2', 3); S.at(c, -56, 0, 1, function () { S.hills(c, 120, 90, 46, 16, 60, '#cfd9f2', 3); });
      S.pine(c, -30, 58, 0.9, '#3c6b6b', '#2c5358', '#eef4ff'); S.pine(c, 26, 62, 0.6, '#3c6b6b', '#2c5358', '#eef4ff'); c.restore();
      c.fillStyle = '#f6e2cb'; c.fillRect(-4, -76, 8, 152); c.fillRect(-58, -4, 116, 8);
      S.box(c, -76, 80, 152, 14, 6, '#fff0dc'); S.box(c, -84, -98, 168, 10, 5, '#8a5a34');
      [-1, 1].forEach(function (s) { P(c, 'M' + s * 82 + ' -92 H' + s * 20 + ' Q' + s * 34 + ' -30 ' + s * 66 + ' -2 L' + s * 62 + ' 84 H' + s * 86 + 'Z', '#d8586c'); P(c, 'M' + s * 72 + ' -90 Q' + s * 70 + ' -30 ' + s * 76 + ' 80 M' + s * 48 + ' -90 Q' + s * 56 + ' -40 ' + s * 70 + ' -10', null, '#b9405a', 3); S.box(c, s * 68 - 11, -8, 22, 9, 4, '#ffd166'); });
      S.box(c, -46, 62, 22, 19, 4, '#c96a44'); S.flower(c, -35, 62, 1, '#ffb0c4', '#ffd166');
    });
  }
  function shelf(c, x, y, k) {
    S.at(c, x, y, k, function () {
      S.box(c, -78, 0, 156, 10, 4, '#7d4c30'); S.box(c, -60, 10, 8, 16, 2, '#6a3e27'); S.box(c, 52, 10, 8, 16, 2, '#6a3e27');
      [['#ff8fa3', -58], ['#7cc5b5', -28], ['#ffd166', 2]].forEach(function (b) { S.disc(c, b[1], -15, 15, b[0]); P(c, 'M' + (b[1] - 13) + ' -20 q13 -9 26 0 M' + (b[1] - 14) + ' -12 q14 -8 28 0 M' + (b[1] - 6) + ' -28 q-8 14 2 27', null, 'rgba(70,30,50,.28)', 2); });
      S.box(c, 28, -34, 34, 34, 5, 'rgba(230,245,255,.75)'); S.box(c, 26, -40, 38, 8, 3, '#c94f63'); [[36, -8, '#d8586c'], [46, -8, '#25406e'], [54, -10, '#ffd166'], [40, -18, '#2f6b3c'], [51, -19, '#6d3580']].forEach(function (b) { S.disc(c, b[0], b[1], 5, b[2]); S.disc(c, b[0], b[1], 1.6, '#fff'); });
    });
  }
  function lamp(c, x, y, k) {
    S.glow(c, x, y - 165 * k, 190 * k, '255,214,140', 0.55);
    S.at(c, x, y, k, function () { S.oval(c, 0, 0, 28, 7, '#5f3524'); S.box(c, -4, -140, 8, 140, 3, '#7d4c30'); P(c, 'M-22 -186 H22 L42 -132 H-42Z', '#ffe2a6'); P(c, 'M-42 -132 q7 9 14 0 q7 9 14 0 q7 9 14 0 q7 9 14 0 q7 9 14 0 q7 9 14 0', '#f0b45c'); });
  }
  function rug(c, x, y, rx) { [['#7b3550', 1], ['#e9b26a', 0.9], ['#c44e62', 0.78], ['#fbe7d1', 0.6], ['#4f7f86', 0.5], ['#e9b26a', 0.28]].forEach(function (b) { S.oval(c, x, y, rx * b[1], rx * 0.2 * b[1], b[0]); }); }
  function still(c, w, h, scene) {
    var play = scene === 'play', wide = w > 760, floor = play ? h * 0.8 : Math.max(h * 0.66, h - 270);
    wall(c, w, h, floor);
    if (wide) {
      windowPic(c, w * 0.15, h * 0.32, Math.min(1.5, w / 900)); shelf(c, w * 0.85, h * 0.32, 1.3); lamp(c, w * 0.94, floor + 40, 1.5);
      rug(c, w / 2, (floor + h) / 2 + 10, Math.min(520, w * 0.4)); S.bush(c, w * 0.05, floor + 14, 1.4, '#5fa070', '#3f7a58', '#8cc790'); S.box(c, w * 0.05 - 26, floor + 6, 52, 42, 8, '#c96a44');
    } else {
      win = null; S.glow(c, w / 2, h * 0.16, w * 0.75, '255,214,140', 0.28);
      if (!play) { rug(c, w / 2, floor + 74, w * 0.6); lamp(c, w - 26, floor + 34, 1); } else rug(c, w / 2, (floor + h) / 2 + 14, w * 0.62);
    }
  }
  function live(c, w, h, t, scene) {
    if (win) {   // snow outside
      c.save(); S.at(c, win.x, win.y, win.k, function () { c.beginPath(); c.rect(-56, -74, 112, 148); c.clip(); for (var i = 0; i < 26; i++) S.disc(c, -56 + (i * 37 + Math.sin(t + i) * 9 + 200) % 112, -74 + (i * 53 + t * (14 + i % 5 * 4)) % 148, 1.4 + i % 3 * 0.5, '#fff'); c.fillStyle = '#f6e2cb'; c.fillRect(-4, -76, 8, 152); c.fillRect(-58, -4, 116, 8); }); c.restore();
      cat = cat || S.pic('cat', 150, 90, function (d) {
        P(d, 'M-52 26 Q-62 -14 -10 -18 Q46 -22 56 12 Q60 30 40 32 H-40 Q-50 32 -52 26Z', '#e79a4c'); P(d, 'M46 26 Q72 30 58 36 Q20 42 -8 34', null, '#d07f34', 10);
        P(d, 'M-6 -18 l6 14 M12 -20 l4 14 M30 -16 l2 12', null, '#c4702b', 5); S.disc(d, -36, 10, 21, '#f0a95c'); P(d, 'M-54 0 L-54 -18 L-41 -9Z M-18 0 L-18 -18 L-31 -9Z', '#f0a95c'); P(d, 'M-47 10 q4 4 8 0 M-34 10 q4 4 8 0', null, '#5c2f1d', 2.4); P(d, 'M-39 16h5l-2.5 3Z', '#d8586c');
      });
      var y = (scene === 'play' ? h * 0.8 : Math.max(h * 0.66, h - 270)) + 30, br = 1 + Math.sin(t * 1.6) * 0.015;
      c.save(); c.translate(w * 0.8, y); c.scale(1, br); S.put(c, cat, 0, 0, 1.2); c.restore();
    }
    for (var i = 0; i < 12; i++) { var a = Math.sin(t * 0.7 + i * 2.3); if (a < 0) continue; c.globalAlpha = a * 0.35; S.disc(c, (i * 131 + t * 5) % w, h * 0.1 + (i * 89 + Math.sin(t * 0.4 + i) * 20) % (h * 0.6), 1.8, '#ffe6b8'); }   // dust in the lamplight
    c.globalAlpha = 1;
  }
  S.mount({ still: still, live: live });
})(window);
