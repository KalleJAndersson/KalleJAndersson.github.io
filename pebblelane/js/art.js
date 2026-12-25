/* Gossip on Pebble Lane: the lane with its cottages behind the page, and the neighbours' portraits, on shared/scenery.js and toons.js. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, disc = S.disc, oval = S.oval, path = S.path, lin = S.lin, F = Toons.folk;
  F.mabel = F['👵']; F.pip = F['🧒']; F.otto = { skin: '#e8b48a', hair: 'short', hc: '#d8d4e0', beard: '#d8d4e0', top: '#2f6f9f', legs: '#38466b' };
  F.rosa = { skin: '#d9a070', hair: 'long', hc: '#7a2436', top: '#e0405f', kind: 'gown' }; F.wendell = { skin: '#8a5a3c', hair: 'short', hc: '#2b2230', top: '#7a5fc0', legs: '#38466b', glasses: 1 }; F.juniper = { skin: '#f5c79c', hair: 'long', hc: '#a8602c', top: '#5fae5a', kind: 'dress' };
  function cottage(c, x, y, k, wall, roof, door) { S.at(c, x, y, k, function () {
    box(c, 26, -148, 20, 44, 4, '#b5705a'); box(c, -62, -82, 124, 86, 8, wall); path(c, 'M-80 -74 Q-70 -92 -44 -132 Q-38 -142 -26 -142 H26 Q38 -142 44 -132 Q70 -92 80 -74 Q82 -66 72 -66 H-72 Q-82 -66 -80 -74Z', roof); c.globalAlpha = 0.18; for (var i = 0; i < 3; i++) path(c, 'M' + (-46 - i * 11) + ' ' + (-124 + i * 20) + ' H' + (46 + i * 11), null, '#401030', 4); c.globalAlpha = 1;
    path(c, 'M-15 4 V-34 a15 15 0 0 1 30 0 V4Z', door); disc(c, 8, -16, 2.6, '#ffe07a'); [-42, 42].forEach(function (q) { box(c, q - 15, -52, 30, 28, 6, '#fffaf0'); box(c, q - 11, -48, 22, 20, 3, '#ffe9a0'); path(c, 'M' + q + ' -48 v20 M' + (q - 11) + ' -38 h22', null, '#fffaf0', 3); box(c, q - 16, -24, 32, 8, 3, '#a8602c'); for (var j = 0; j < 3; j++) disc(c, q - 9 + j * 9, -26, 5, ['#ff7f9f', '#ffd257', '#fff'][j]); });
  }); }
  function at() { var a = document.getElementById('welcome').classList.contains('hidden') ? 'play' : 'title'; if (document.body.dataset.at !== a) document.body.dataset.at = a; return a; }
  function still(c, w, h, s) {
    var t = s === 'title', y = t ? h * 0.5 : h * 0.17, wide = w > 700, r = S.rand(5), i; c.fillStyle = lin(c, 0, y, ['#5fc0f0', '#c8eef6', '#fff0cc']); c.fillRect(0, 0, w, y + 4); S.glow(c, w * 0.88, h * 0.08, 140, '255,240,180', 0.9); disc(c, w * 0.88, h * 0.08, 28, '#ffe07a'); S.cloud(c, w * 0.14, h * 0.1, 0.7); S.cloud(c, w * 0.6, h * 0.05, 0.5);
    S.hills(c, w, h, y - 34, 34, 210, '#a9dd8a', 2); for (i = 0; i < w / 80; i++) S.tree(c, i * 84 + r(-20, 20), y - 12, r(0.5, 0.75)); S.hills(c, w, h, y - 6, 12, 170, '#86cd62', 5);
    var L = [['#fff0d8', '#d8604a', '#3f8fb0'], ['#f7c9b0', '#5b7fc0', '#a8432c'], ['#dcefd0', '#a86bb8', '#c9801a'], ['#ffe9a8', '#4f9f8c', '#7a4ab0']];
    if (wide) { [0.07, 0.2, 0.8, 0.93].forEach(function (q, k) { cottage(c, w * q, (t ? y + 14 : h * 0.42) + (k % 2) * 16, 1.12, L[k][0], L[k][1], L[k][2]); }); if (t) { cottage(c, w * 0.36, y - 6, 0.85, L[2][0], L[1][1], L[0][2]); cottage(c, w * 0.64, y - 6, 0.85, L[1][0], L[0][1], L[3][2]); } }
    else if (t) { cottage(c, w * 0.16, y + 8, 0.72, L[0][0], L[0][1], L[0][2]); cottage(c, w * 0.52, y - 4, 0.64, L[2][0], L[2][1], L[2][2]); cottage(c, w * 0.87, y + 10, 0.72, L[1][0], L[1][1], L[1][2]); }
    // the lane
    var g = lin(c, y, h, ['#f3dfb8', '#e6c48c']); path(c, 'M' + w * 0.47 + ' ' + (y + 4) + ' Q' + w * 0.6 + ' ' + (y + (h - y) * 0.35) + ' ' + (w * 0.5 - (wide ? 340 : w * 0.42)) + ' ' + h + ' H' + (w * 0.5 + (wide ? 340 : w * 0.42)) + ' Q' + w * 0.68 + ' ' + (y + (h - y) * 0.35) + ' ' + w * 0.55 + ' ' + (y + 4) + 'Z', g); for (i = 0; i < 60; i++) { var a = r(0.1, 1); oval(c, w * 0.52 + r(-1, 1) * (wide ? 250 : w * 0.32) * a, y + (h - y) * a, 5 + 9 * a, 2.5 + 5 * a, i % 2 ? 'rgba(150,120,110,.35)' : 'rgba(255,255,255,.5)'); }
    for (i = 0; i < w / 26; i++) { var fx = r(0, w); if (Math.abs(fx - w / 2) < (wide ? 380 : w * 0.4)) continue; S.flower(c, fx, r(y + (wide ? h * 0.12 : 40), h - 10), r(0.7, 1.2), ['#ff8fb1', '#ffd257', '#fff', '#b58ae8'][i % 4]); }
    if (t && wide) ['mabel', 'otto', 'rosa', 'wendell'].forEach(function (p, k) { Toons.person(c, p, w * [0.13, 0.25, 0.75, 0.87][k], h * 0.86, 170); });
    else if (t) ['mabel', 'otto', 'rosa', 'wendell'].forEach(function (p, k) { Toons.person(c, p, w * [0.17, 0.39, 0.61, 0.83][k], h * (h < 640 ? 0.57 : 0.655), h < 640 ? 84 : 118); });
  }
  S.mount({ still: still, scene: at });
  var pics = {};
  window.LaneArt = { face: function (p) { if (!pics[p]) { var cv = document.createElement('canvas'); cv.width = cv.height = 168; var c = cv.getContext('2d'); c.scale(3, 3); Toons.person(c, p, 28, p === 'pip' ? 72 : 80, 82); pics[p] = cv.toDataURL(); } return '<img src="' + pics[p] + '" alt="">'; } };
})();
