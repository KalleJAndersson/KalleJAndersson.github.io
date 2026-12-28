/* Thimble Croft: the painted croft behind the page, and the crops and the cottage as drawings that look the same on every phone. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, oval = S.oval, disc = S.disc, path = S.path, lin = S.lin;
  function leaf(c, d, dark) { path(c, d, dark ? '#4a9d4d' : '#6fbf59'); }
  // Drawings in a 100 x 100 box around 0, 0
  var DRAW = {
    '🌱': function (c) { path(c, 'M0 40 Q3 12 0 -6', null, '#5aa845', 8); leaf(c, 'M0 -4 Q-8 -36 -42 -30 Q-36 2 0 -4Z'); leaf(c, 'M0 -4 Q8 -40 44 -36 Q38 2 0 -4Z', 1); path(c, 'M-6 -9 Q-20 -22 -32 -24', null, '#a4dc78', 4); },
    '🌿': function (c) { path(c, 'M0 44 Q4 10 0 -28', null, '#4a9d4d', 8); [[24, 1], [2, 0.92], [-16, 0.74]].forEach(function (a, i) { [-1, 1].forEach(function (s) { S.at(c, 0, a[0], a[1], function () { c.scale(s, 1); leaf(c, 'M0 8 Q8 -26 44 -22 Q40 12 0 8Z', s > 0); path(c, 'M8 2 Q20 -12 34 -15', null, '#a4dc78', 3.4); }); }); }); leaf(c, 'M0 -22 Q-16 -38 0 -50 Q16 -38 0 -22Z'); },
    '🪴': function (c) { DRAW['🌿'](c); [[-22, -30], [20, -34], [2, -50], [30, -4], [-31, 0]].forEach(function (a) { for (var i = 0; i < 5; i++) disc(c, a[0] + Math.cos(i * 1.257) * 6, a[1] + Math.sin(i * 1.257) * 6, 5, '#fff'); disc(c, a[0], a[1], 4.4, '#ffd23f'); }); },
    '🥬': function (c) { oval(c, 0, 8, 44, 38, '#4a9d4d'); path(c, 'M-44 8 Q-52 -22 -30 -30 Q-22 -48 0 -42 Q24 -50 32 -28 Q52 -20 44 10Z', '#6fbf59'); path(c, 'M-30 34 Q-48 0 -20 -18 Q-6 0 0 44Z M30 34 Q48 0 20 -18 Q6 0 0 44Z', '#8fd45f'); path(c, 'M0 44 Q-24 6 0 -28 Q24 6 0 44Z', '#c4ee92'); path(c, 'M0 38 V-10 M0 20 L-9 6 M0 20 L9 6', null, '#fff', 3.4); },
    '🌽': function (c) { path(c, 'M0 -48 Q26 -30 24 6 Q20 34 0 40 Q-20 34 -24 6 Q-26 -30 0 -48Z', '#ffcf3f'); for (var y = 0; y < 6; y++) for (var x = -1; x < 2; x++) oval(c, x * 13, -28 + y * 11, 5.4, 4.6, (x + y) % 2 ? '#ffe27a' : '#f2ae2c'); path(c, 'M0 48 Q-40 34 -38 -12 Q-14 0 -4 44Z', '#6fbf59'); path(c, 'M0 48 Q40 34 38 -12 Q14 0 4 44Z', '#4a9d4d'); path(c, 'M-32 0 Q-24 26 -6 42', null, '#a4dc78', 3.4); },
    '🎃': function (c) { path(c, 'M0 -26 Q-4 -40 8 -48', null, '#4a9d4d', 10); [[-27, 21], [27, 21]].forEach(function (a) { oval(c, a[0], 6, a[1], 32, '#e0701c'); }); [[-13, 21], [13, 21]].forEach(function (a) { oval(c, a[0], 6, a[1], 35, '#f58a2c'); }); oval(c, 0, 6, 14, 36, '#ffa644'); oval(c, -26, -8, 5, 10, 'rgba(255,255,255,.4)', 0.3); path(c, 'M4 -28 Q24 -46 38 -30 Q24 -20 4 -28Z', '#6fbf59'); },
    '💧': function (c) { path(c, 'M0 -46 Q34 -4 34 14 Q32 44 0 46 Q-32 44 -34 14 Q-34 -4 0 -46Z', '#49b3ee'); path(c, 'M-20 14 Q-18 32 -2 35', null, '#d2f0ff', 7); },
    '🌙': function (c) { path(c, 'M14 -46 A48 48 0 1 0 44 24 A40 40 0 0 1 14 -46Z', '#ffd257'); disc(c, 24, -18, 4, '#ffe79a'); disc(c, 38, -2, 3, '#ffe79a'); S.face(c, -12, 10, 0.9, 'sleep'); },
    '🐝': function (c) { path(c, 'M-34 34 Q-46 -10 0 -46 Q46 -10 34 34Z', '#f2b340'); [-22, -4, 14].forEach(function (y, i) { path(c, 'M' + (-24 - i * 6) + ' ' + y + ' Q0 ' + (y + 9) + ' ' + (24 + i * 6) + ' ' + y, null, '#c9801a', 4); }); disc(c, 0, 22, 9, '#6b3a1c'); box(c, -40, 34, 80, 10, 4, '#a8703a'); oval(c, 34, -26, 9, 7, '#ffd23f'); path(c, 'M33 -32 V-20', null, '#4a2c1a', 4); oval(c, 32, -36, 7, 5, '#e6f6ff'); },
    '🌹': function (c) { path(c, 'M-38 46 V-4 Q-36 -44 0 -44 Q36 -44 38 -4 V46', null, '#fffaf0', 9); path(c, 'M-38 46 V-4 Q-36 -44 0 -44 Q36 -44 38 -4 V46', null, '#5fb548', 5); [[-38, 26], [-38, 0], [-29, -26], [-8, -42], [16, -40], [33, -20], [38, 6], [38, 30]].forEach(function (a, i) { disc(c, a[0], a[1], 8.5, i % 2 ? '#ff7fa5' : '#e8415f'); disc(c, a[0] - 1, a[1] - 1, 4, '#ffc0d2'); }); },
    '🏮': function (c) { path(c, 'M-46 -34 Q0 -12 46 -34', null, '#7a4d2e', 4); [[-28, -24, '#f2564a'], [0, -20, '#ffb93c'], [28, -24, '#f2564a']].forEach(function (a) { box(c, a[0] - 5, a[1], 10, 6, 2, '#7a4d2e'); oval(c, a[0], a[1] + 22, 14, 17, a[2]); oval(c, a[0] - 4, a[1] + 20, 4, 10, 'rgba(255,255,255,.45)'); box(c, a[0] - 5, a[1] + 38, 10, 5, 2, '#7a4d2e'); }); },
    '🐦': function (c) { path(c, 'M-8 46 L-5 6 H5 L8 46Z', '#cfc6b8'); oval(c, 0, 46, 22, 6, '#cfc6b8'); oval(c, 0, 4, 38, 13, '#e9e1d2'); oval(c, 0, 0, 32, 8, '#5db8e8'); S.at(c, 6, -20, 1, function () { oval(c, 0, 0, 19, 15, '#4a9be0'); disc(c, 13, -13, 11, '#4a9be0'); path(c, 'M22 -14 l13 4 l-13 4Z', '#ffb33e'); disc(c, 16, -16, 2.6, '#2b2350'); oval(c, 2, 5, 11, 8, '#ffd9a0'); path(c, 'M-16 -4 L-34 -12 L-20 6Z', '#357fc4'); }); },
    '🪑': function (c) { box(c, -44, -22, 88, 11, 4, '#c9813f'); box(c, -44, -6, 88, 11, 4, '#c9813f'); box(c, -48, 12, 96, 12, 4, '#e09a55'); path(c, 'M-36 -22 V44 M36 -22 V44', null, '#8a5a34', 8); },
    '🌷': function (c) { box(c, -44, 12, 88, 26, 5, '#c9813f'); c.fillStyle = '#a8662c'; c.fillRect(-44, 30, 88, 8); [-30, -10, 10, 30].forEach(function (x, i) { path(c, 'M' + x + ' 14 V-14', null, '#5aa845', 5); path(c, 'M' + (x - 11) + ' -32 L' + (x - 5) + ' -22 L' + x + ' -34 L' + (x + 5) + ' -22 L' + (x + 11) + ' -32 Q' + (x + 12) + ' -8 ' + x + ' -8 Q' + (x - 12) + ' -8 ' + (x - 11) + ' -32Z', i % 2 ? '#ffd23f' : '#ff7fa5'); }); }
  };
  // The night visitors and the scarecrow
  DRAW.rabbit = function (c) { [-1, 1].forEach(function (q) { oval(c, q * 13, -30, 8.5, 21, '#d9b896', q * 0.14); oval(c, q * 13, -28, 4, 14, '#ffc0c8', q * 0.14); }); disc(c, 0, 12, 32, '#d9b896'); oval(c, 0, 25, 17, 12, '#fff6ea'); [-1, 1].forEach(function (q) { disc(c, q * 12, 6, 4.8, '#33241c'); disc(c, q * 12 + 1.6, 4, 1.7, '#fff'); }); path(c, 'M-5 17 H5 L0 23Z', '#f07c8c'); box(c, -5, 28, 10, 8, 2, '#fff'); path(c, 'M0 28 V36', null, '#c9b8a8', 1.6); };
  DRAW.crow = function (c) { path(c, 'M-8 -30 L-14 -46 L0 -38 L10 -48 L10 -30Z', '#3b3f5c'); disc(c, 0, 6, 36, '#3b3f5c'); path(c, 'M-34 10 Q-46 34 -26 36Z M34 10 Q46 34 26 36Z', '#2b2e45'); [-1, 1].forEach(function (q) { disc(c, q * 13, -2, 9.5, '#fff'); disc(c, q * 11, 0, 4.4, '#23243a'); }); path(c, 'M-11 11 H11 L0 31Z', '#ffb33e'); path(c, 'M-11 11 H11', null, '#d9861c', 3); };
  DRAW.hog = function (c) { var d = ''; for (var i = 0; i < 17; i++) { var a = 2.6 + i * 0.257, f = i % 2 ? 45 : 33; d += (i ? 'L' : 'M') + (Math.cos(a) * f).toFixed(1) + ' ' + (8 + Math.sin(a) * f).toFixed(1); } path(c, d + 'Z', '#7a5238'); oval(c, 0, 18, 31, 25, '#f3d6ae'); [-1, 1].forEach(function (q) { disc(c, q * 24, -1, 6.5, '#e2b988'); disc(c, q * 11, 12, 4.8, '#33241c'); disc(c, q * 11 + 1.6, 10, 1.7, '#fff'); }); disc(c, 0, 23, 6, '#33241c'); path(c, 'M-8 33 Q0 38 8 33', null, '#a5764a', 3); };
  DRAW['🧑‍🌾'] = function (c) { path(c, 'M0 0 V48', null, '#8a5a34', 7); path(c, 'M-44 6 H44', null, '#8a5a34', 7); path(c, 'M-34 -4 H34 L30 18 H18 V38 H-18 V18 H-30Z', '#d9524a'); path(c, 'M-18 24 H18 M-6 -4 V38 M8 -4 V38', null, 'rgba(255,255,255,.35)', 3); [-1, 1].forEach(function (q) { path(c, 'M' + q * 34 + ' 4 l' + q * 13 + ' -7 m' + -q * 13 + ' 9 l' + q * 14 + ' 2 m' + -q * 14 + ' 1 l' + q * 11 + ' 9', null, '#f2c14e', 4); }); disc(c, 0, -17, 17, '#f6dfb0'); path(c, 'M-30 -26 H30 L16 -31 L9 -49 H-9 L-16 -31Z', '#c98a2e'); [-1, 1].forEach(function (q) { path(c, 'M' + (q * 7 - 3) + ' -20 l6 6 m0 -6 l-6 6', null, '#4a2c1a', 2.6); }); path(c, 'M-8 -8 Q0 -3 8 -8', null, '#4a2c1a', 2.6); };
  var urls = {};
  function pic(e) {
    if (!e || !(DRAW[e] || Toons.has(e))) return e || '';
    if (!urls[e]) { var v = document.createElement('canvas'); v.width = v.height = 192; var c = v.getContext('2d'); c.translate(96, 96); c.scale(1.78, 1.78); if (DRAW[e]) DRAW[e](c); else Toons.draw(c, e, 0, 0, 96); urls[e] = v.toDataURL(); }
    return '<img class="ca" alt="' + e + '" src="' + urls[e] + '">';
  }
  // The cottage, standing on 0, 0
  function cottage(c, x, y, k, t) {
    S.at(c, x, y, k, function () {
      box(c, 34, -132, 20, 44, 3, '#c9705a'); box(c, 31, -137, 26, 9, 3, '#a8533f');
      box(c, -64, -66, 128, 68, 5, '#fff3da'); c.fillStyle = 'rgba(120,70,60,.14)'; c.fillRect(30, -66, 34, 66); c.fillStyle = '#d9c4a4'; c.fillRect(-64, -8, 128, 10);
      path(c, 'M-86 -58 Q-60 -72 -44 -112 Q0 -126 44 -112 Q60 -72 86 -58 Q60 -50 0 -52 Q-60 -50 -86 -58Z', '#e2a94a'); path(c, 'M-70 -60 Q-44 -78 -34 -110 M-36 -56 Q-20 -84 -14 -114 M0 -55 V-116 M36 -56 Q20 -84 14 -114 M70 -60 Q44 -78 34 -110', null, '#c4862e', 3); path(c, 'M-46 -110 Q0 -124 46 -110', null, '#c4862e', 8);
      box(c, -15, -44, 30, 46, 14, '#4f9e8f'); disc(c, 8, -20, 2.6, '#ffd257'); [-1, 1].forEach(function (s) { box(c, s * 40 - 13, -44, 26, 24, 5, '#7a4d2e'); box(c, s * 40 - 10, -41, 20, 18, 3, '#ffe28a'); path(c, 'M' + s * 40 + ' -41 V-23 M' + (s * 40 - 10) + ' -32 H' + (s * 40 + 10), null, '#7a4d2e', 2.4); box(c, s * 40 - 15, -20, 30, 7, 3, '#a8662c'); [-9, 0, 9].forEach(function (q, i) { disc(c, s * 40 + q, -22, 4.4, i % 2 ? '#fff' : '#ff7fa5'); }); });
      if (t !== undefined) for (var i = 0; i < 3; i++) { var u = (t * 0.22 + i / 3) % 1; disc(c, 44 + Math.sin(u * 5) * 8 + u * 16, -142 - u * 64, 5 + u * 13, 'rgba(255,255,255,' + 0.75 * (1 - u) + ')'); }
    });
  }
  function windmill(c, x, y, k) { S.at(c, x, y, k, function () { path(c, 'M-20 0 L-13 -84 H13 L20 0Z', '#fff3da'); path(c, 'M2 -84 H13 L20 0 H6Z', 'rgba(120,70,60,.14)'); path(c, 'M-18 -82 Q0 -112 18 -82Z', '#c9503f'); box(c, -6, -22, 12, 22, 6, '#4f9e8f'); box(c, -5, -60, 10, 12, 3, '#7a4d2e'); }); }
  function sails(c, x, y, k, t) { S.at(c, x, y, k, function () { c.translate(0, -86); c.rotate(t * 0.5); for (var i = 0; i < 4; i++) { c.rotate(1.5708); box(c, 0, -3, 58, 5, 2, '#7a4d2e'); box(c, 14, 2, 42, 13, 2, '#fffaf0'); } disc(c, 0, 0, 5, '#7a4d2e'); }); }
  function at() { var a = document.getElementById('title').classList.contains('gone') ? 'garden' : 'title'; if (document.body.dataset.at !== a) document.body.dataset.at = a; return a + (document.body.classList.contains('rain') ? 'rain' : ''); }
  function spot(w, h) { return { x: w / 2, y: h * 0.45, k: Math.min(w / 300, h / (w > h ? 730 : 560), 1.55) }; }
  function fence(c, w, y) { c.strokeStyle = '#fffaf0'; for (var x = 4; x < w + 20; x += 26) { box(c, x, y - 30, 10, 34, 4, '#fffaf0'); c.fillStyle = 'rgba(120,90,60,.16)'; c.fillRect(x + 6, y - 28, 4, 32); } box(c, -5, y - 22, w + 10, 6, 0, '#f1e2c4'); box(c, -5, y - 8, w + 10, 6, 0, '#f1e2c4'); }
  function still(c, w, h, s) {
    var title = s.indexOf('title') === 0, wet = /rain/.test(s) && !title, r = S.rand(4), i, y = title ? h * 0.36 : h * 0.22;
    c.fillStyle = lin(c, 0, y, wet ? ['#7f9ab8', '#b7c9d6', '#dbe4e2'] : ['#6cc4f0', '#c4ebf6', '#fff0cc']); c.fillRect(0, 0, w, h);
    if (!wet) { S.glow(c, w * 0.85, h * 0.09, 160, '255,238,170', 0.9); disc(c, w * 0.85, h * 0.09, 32, '#ffe07a'); }
    [[0.15, 0.06, 0.8], [0.55, 0.25, 0.55], [0.98, 0.21, 0.6]].forEach(function (a) { S.cloud(c, w * a[0], h * a[1], a[2], wet ? '#e4ebf0' : '#fff', wet ? '#b3c0cc' : '#d8eef6'); });
    S.hills(c, w, h, y - 10, 60, 250, '#a8dc9a', 3); if (title) windmill(c, w > 700 ? w * 0.22 : w * 0.16, y - 6, 0.8); S.hills(c, w, h, y + 16, 40, 210, '#8fcf6c', 8);
    for (i = 0; i < w / 90 + 1; i++) S.tree(c, i * 96 + r(-20, 20), y + 22, r(0.45, 0.7));
    S.hills(c, w, h, y + 46, 30, 320, '#7cc258', 5); c.fillStyle = '#7cc258'; c.fillRect(0, y + 54, w, h);
    if (title) {
      var p = spot(w, h); fence(c, w, p.y + 4); S.tree(c, p.x - 118 * p.k, p.y + 12, 1.05 * p.k); S.bush(c, p.x + 104 * p.k, p.y + 10, 0.8 * p.k);
      path(c, 'M' + (p.x - 13 * p.k) + ' ' + p.y + ' H' + (p.x + 13 * p.k) + ' Q' + (p.x + 20 * p.k) + ' ' + (p.y + 80) + ' ' + (p.x + 52 * p.k) + ' ' + h + ' H' + (p.x - 52 * p.k) + ' Q' + (p.x - 22 * p.k) + ' ' + (p.y + 80) + ' ' + (p.x - 13 * p.k) + ' ' + p.y + 'Z', '#f1dcae');
      // two beds, with a row of everything you can grow
      var crops = [['🥕', '🌽', '🌻'], ['🥬', '🍓', '🎃']], bw = Math.min(w * 0.4, 330);
      [-1, 1].forEach(function (q, n) { var bx = p.x + q * (w > 700 ? 250 : w * 0.275), by = h * 0.535; box(c, bx - bw / 2, by - 6, bw, 44, 16, '#6d4426'); box(c, bx - bw / 2, by - 12, bw, 44, 16, '#9a6540'); for (var j = 0; j < 3; j++) path(c, 'M' + (bx - bw / 2 + 12) + ' ' + (by - 2 + j * 12) + ' H' + (bx + bw / 2 - 12), null, '#7d4f30', 4);
        crops[n].forEach(function (e, j) { var sx = bx + (j - 1) * bw * 0.31; c.save(); c.translate(sx, by - 14); c.scale(0.5, 0.5); if (DRAW[e]) DRAW[e](c); else Toons.draw(c, e, 0, 0, 100); c.restore(); }); });
    }
    for (i = 0; i < w / 14; i++) { var fy = (title ? h * 0.62 : h * 0.4) + r(0, 1) * h * 0.6, fx = r(0, w); if (i % 3) S.tuft(c, fx, fy, 0.8, '#5fa844'); else S.flower(c, fx, fy, 0.8, ['#fff', '#ffd23f', '#ff9cc0'][i % 9 / 3], '#ffb33e'); }
    if (w > 900 && !title) { S.tree(c, w * 0.08, h * 0.8, 2); S.tree(c, w * 0.92, h * 0.78, 2.2); S.bush(c, w * 0.18, h * 0.93, 1.3); S.bush(c, w * 0.83, h * 0.95, 1.4); }
  }
  function live(c, w, h, t, s) {
    if (s.indexOf('title') === 0) { var p = spot(w, h); sails(c, w > 700 ? w * 0.22 : w * 0.16, h * 0.36 - 6, 0.8, t); cottage(c, p.x, p.y, p.k, t); Toons.draw(c, '🐔', p.x + Math.sin(t * 0.4) * 90 + 60, h * 0.6 - Math.abs(Math.sin(t * 5)) * 3, 38); }
    else if (/rain/.test(s)) { c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 2; c.beginPath(); for (var i = 0; i < 70; i++) { var x = (i * 137.5 + 9) % w, y = (i * 71 + t * 620) % (h + 30); c.moveTo(x, y); c.lineTo(x - 5, y + 18); } c.stroke(); }
    for (var q = 0; q < 3; q++) { var bx = (Math.sin(t * 0.2 + q * 2.2) * 0.46 + 0.5) * w, by = h * (0.56 + 0.3 * Math.sin(t * 0.33 + q)), f = Math.abs(Math.sin(t * 9 + q)) * 0.8 + 0.2, k = ['#ff9cc0', '#ffd23f', '#fff'][q]; oval(c, bx - 5 * f, by - 3, 6 * f, 7, k, -0.4); oval(c, bx + 5 * f, by - 3, 6 * f, 7, k, 0.4); oval(c, bx, by, 1.6, 6, '#4a3550'); }
  }
  S.mount({ still: still, live: live, scene: at });
  document.querySelectorAll('[data-art]').forEach(function (e) { e.innerHTML = pic(e.dataset.art); });
  (function () { var v = document.createElement('canvas'); v.width = 380; v.height = 320; var c = v.getContext('2d'); c.scale(2, 2); cottage(c, 95, 152, 1); document.getElementById('cottage').appendChild(v); })();
  window.CroftArt = { pic: pic };
})();
