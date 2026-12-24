/* Spice Shelf: grandma's kitchen behind the cabinet, and what each spice looks like in the jar. */
(function () {
  'use strict';
  var S = Scenery, P = S.path, O = S.oval, D = S.disc, Q = S.box, T = Toons;

  // ---------- the spices: a square that repeats in every direction ----------
  var N = 48, made = {};
  // Draws the same grain on all sides it sticks out of, so the squares join without a seam.
  function strew(c, seed, many, gap, draw) {
    var r = S.rand(seed), spots = [], tries = 0;
    while (spots.length < many && tries++ < many * 40) {
      var x = r(0, N), y = r(0, N), ok = spots.every(function (q) { var a = Math.abs(q[0] - x), b = Math.abs(q[1] - y); a = Math.min(a, N - a); b = Math.min(b, N - b); return a * a + b * b > gap * gap; });
      if (ok) spots.push([x, y, r(0, 6.28), r(0, 1)]);
    }
    spots.forEach(function (q) { for (var i = -1; i < 2; i++) for (var j = -1; j < 2; j++) { c.save(); c.translate(q[0] + i * N, q[1] + j * N); c.rotate(q[2]); draw(c, q[3]); c.restore(); } });
  }
  function powder(light, dark) {
    return function (c, id) {
      strew(c, id * 9 + 3, 90, 3.2, function (d, v) { D(d, 0, 0, 0.6 + v * 0.9, v > 0.5 ? light : dark); });
      strew(c, id * 9 + 4, 7, 12, function (d) { O(d, 0, 0, 5, 1.8, light); });
    };
  }
  var LOOK = [
    powder('rgba(255,140,100,.55)', 'rgba(120,10,10,.35)'),
    powder('rgba(255,240,130,.7)', 'rgba(190,110,0,.35)'),
    function (c, id) { strew(c, 21, 26, 7.5, function (d, v) { O(d, 0.6, 0.8, 7, 3.9, '#476b22'); O(d, 0, 0, 6.6, 3.5, v > 0.5 ? '#a5c95f' : '#8db64c'); P(d, 'M-5 0H5M-4 -1.6H4', null, '#5f8a30', 0.8); }); },
    function (c) { strew(c, 31, 46, 5.4, function (d, v) { O(d, 0, 0.6, 4.4, 2.3, '#6d52a3'); O(d, 0, 0, 4, 2, v > 0.5 ? '#c3a8ee' : '#a98cdb'); D(d, 3, 0, 1, '#6f9a5a'); }); },
    function (c) { strew(c, 41, 15, 9.5, function (d, v) { Q(d, -10, -2.6, 20, 6.4, 3, '#5a2c12'); Q(d, -10, -3.4, 20, 6, 3, v > 0.5 ? '#c07a42' : '#a86232'); P(d, 'M-8 -.6H8', null, '#7a3f1c', 1.1); D(d, 9, -0.4, 2, '#6b3416'); }); },
    function (c) { strew(c, 51, 48, 5.2, function (d, v) { d.fillStyle = '#c3cfdc'; d.fillRect(-2.2, -1.8, 5, 5); d.fillStyle = v > 0.6 ? '#eef6ff' : '#fff'; d.fillRect(-2.4, -2.4, 4.6, 4.6); }); },
    function (c) { strew(c, 61, 46, 4.6, function (d, v) { P(d, 'M-7 1.4Q0 -4 7 .6', null, '#b83c08', 2.4); P(d, 'M-7 .8Q0 -4.6 7 0', null, v > 0.55 ? '#ffb03a' : '#ff8420', 1.5); }); },
    function (c) { strew(c, 71, 40, 6.2, function (d, v) { D(d, 0.4, 0.8, 3.9, '#171416'); D(d, 0, 0, 3.6, v > 0.5 ? '#5d5557' : '#4a4346'); d.rotate(-0.6); O(d, -1, -1.3, 1.3, 0.8, 'rgba(255,255,255,.4)'); }); },
    function (c) { strew(c, 81, 100, 3.4, function (d, v) { D(d, 0.2, 0.4, 1.8, '#30486b'); D(d, 0, 0, 1.6, v > 0.5 ? '#93b2d8' : '#6f91bd'); }); },
    function (c) { strew(c, 91, 24, 7.6, function (d, v) { P(d, 'M-6 3Q-8 -5 0 -5Q8 -5 6 3Q0 7 -6 3Z', '#b85a78'); P(d, 'M-6 2Q-8 -6 0 -6Q8 -6 6 2Q0 5.6 -6 2Z', v > 0.5 ? '#ffc6d6' : '#f3a5bb'); P(d, 'M0 3Q-1 -1 0 -4', null, 'rgba(190,80,110,.5)', 0.8); }); },
    powder('rgba(210,80,110,.6)', 'rgba(50,0,15,.45)')
  ];
  window.Art = {
    grain: function (id, color) {
      if (made[id]) return made[id];
      var cv = document.createElement('canvas'); cv.width = cv.height = N * 2;
      var c = cv.getContext('2d'); c.scale(2, 2); c.fillStyle = color; c.fillRect(0, 0, N, N);
      if (LOOK[id]) LOOK[id](c, id);
      return (made[id] = 'url(' + cv.toDataURL() + ')');
    }
  };

  // ---------- the kitchen ----------
  function pan(c, x, y, k, color, dark) { S.at(c, x, y, k, function () { P(c, 'M0 -58V0', null, '#4a4358', 8); D(c, 0, -60, 6, '#4a4358'); D(c, 0, -60, 2.4, '#e8d9b8'); D(c, 0, 26, 33, dark); D(c, 0, 24, 31, color); D(c, 0, 24, 23, dark); O(c, -10, 12, 9, 5, 'rgba(255,255,255,.3)', -0.6); }); }
  function herbs(c, x, y, k, a, b) { S.at(c, x, y, k, function () { P(c, 'M0 -40V0', null, '#c9a06a', 3); for (var i = -3; i <= 3; i++) { P(c, 'M0 0Q' + i * 6 + ' 24 ' + i * 11 + ' 58', null, '#5a8a4a', 3); for (var j = 1; j < 6; j++) O(c, i * 2.1 * j + 2, j * 10, 6, 3.4, j % 2 ? a : b, i * 0.3 + j); } Q(c, -9, -4, 18, 9, 4, '#e2574c'); }); }
  function kitchen(c, w, h) {
    var r = S.rand(12), i, j, s = 46, top = h - Math.max(66, h * 0.1), mid = w / 2;
    c.fillStyle = '#2f8a86'; c.fillRect(0, 0, w, h);
    for (j = 0; j * s < top; j++) for (i = -1; i * s < w; i++) {
      var x = i * s + (j % 2 ? s / 2 : 0), v = r();
      Q(c, x + 1.5, j * s + 1.5, s - 3, s - 3, 6, v < 0.3 ? '#4db3a6' : v < 0.65 ? '#45a89d' : '#3f9f96');
      O(c, x + 14, j * s + 9, 8, 2.4, 'rgba(255,255,255,.22)');
      if (v > 0.93) S.at(c, x + s / 2, j * s + s / 2, 1, function () { for (var q = 0; q < 4; q++) { c.rotate(1.5708); O(c, 0, -8, 4, 7, '#ffe2a8'); } D(c, 0, 0, 4, '#ff8a5a'); });
    }
    S.glow(c, mid, h * 0.1, Math.max(w, h) * 0.6, '255,232,170', 0.5);
    if (w > 940) {
      // window with the garden outside
      var wx = mid - 480, wy = h * 0.14; S.at(c, wx, wy, Math.min(1, h / 760), function () {
        Q(c, -100, -10, 200, 236, 12, '#7d4a26'); Q(c, -90, 0, 180, 216, 6, S.lin(c, 0, 216, ['#7fd0f5', '#e2f6ff']));
        c.save(); c.beginPath(); c.rect(-90, 0, 180, 216); c.clip(); S.hills(c, 400, 216, 150, 30, 90, '#8ad08a', 4); c.translate(-200, 0); S.hills(c, 400, 216, 180, 20, 120, '#5fb548', 8); S.tree(c, 250, 196, 1); c.restore();
        Q(c, -4, 0, 8, 216, 0, '#a8683a'); Q(c, -90, 100, 180, 8, 0, '#a8683a'); Q(c, -116, 222, 232, 16, 6, '#a8683a');
        [-1, 1].forEach(function (d) { P(c, 'M' + d * 106 + ' -14H' + d * 6 + 'Q' + d * 30 + ' 70 ' + d * 92 + ' 128L' + d * 106 + ' 128Z', '#fff3da'); P(c, 'M' + d * 14 + ' 24Q' + d * 44 + ' 78 ' + d * 96 + ' 112', null, '#e2574c', 5); }); Q(c, -118, -22, 236, 12, 6, '#5a3216');
        T.draw(c, '🌷', -60, 196, 56); T.draw(c, '🐈', 44, 190, 74);
      });
      Q(c, mid + 350, h * 0.13, 270, 9, 4, '#5a3216'); pan(c, mid + 390, h * 0.13 + 66, 1.05, '#e58a4a', '#a8522a'); pan(c, mid + 476, h * 0.13 + 66, 0.85, '#7d8aa3', '#4f5a74'); herbs(c, mid + 566, h * 0.13 + 42, 1.2, '#7dbb5a', '#a98cdb');
    }
    // worktop
    c.fillStyle = 'rgba(20,50,60,.28)'; c.fillRect(0, top - 12, w, 12);
    Q(c, -10, top, w + 20, h, 0, S.lin(c, top, h, ['#d99a5a', '#b06f38'])); c.fillStyle = '#f0c08a'; c.fillRect(0, top, w, 5);
    for (i = 0; i < w / 60; i++) P(c, 'M' + r(0, w) + ' ' + r(top + 12, h) + 'h' + r(30, 110), null, 'rgba(110,60,20,.25)', 2);
    if (w > 940) {
      T.draw(c, '🍲', mid + 440, top - 48, 130); T.draw(c, '🍯', mid + 560, top - 32, 84); T.draw(c, '🥖', mid - 540, top - 14, 110); T.draw(c, '🍋', mid - 440, top - 12, 48); T.draw(c, '🍋', mid - 398, top - 10, 42);
    }
  }
  S.mount({
    scene: function () { return 'kitchen'; },
    still: kitchen,
    live: function (c, w, h, t) {   // dust in the lamp light
      for (var i = 0; i < 14; i++) { var a = 0.25 + 0.25 * Math.sin(t * 0.9 + i * 2); D(c, (i * 97 + Math.sin(t * 0.3 + i) * 30) % w, h - ((t * 9 + i * 71) % h), 1.8, 'rgba(255,240,190,' + a.toFixed(2) + ')'); }
    }
  });
  T.fill(document);
  [].forEach.call(document.querySelectorAll('canvas.granny'), function (cv) { cv.width = cv.height = 260; var c = cv.getContext('2d'); c.scale(2, 2); T.person(c, '👵', 65, 124, 86, { arms: 'up' }); });
})();
