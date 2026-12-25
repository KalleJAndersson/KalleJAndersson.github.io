/* Sixty-Four Golden Discs: the picture title, a temple with the golden tower at sunset, and the misty hills behind the game. Uses shared/scenery.js. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, disc = S.disc, oval = S.oval, path = S.path, lin = S.lin, F = Toons.folk;
  F.monk = { skin: '#e8b48a', hair: 'none', hc: '#c98', top: '#f2953a', kind: 'gown' }; F.novice = { skin: '#c98a5c', hair: 'none', hc: '#a75', top: '#c8433a', kind: 'gown' };
  function at() { var a = document.getElementById('modal').classList.contains('intro') ? 'title' : 'play'; if (document.body.dataset.at !== a) document.body.dataset.at = a; return a; }
  function roof(c, x, y, w, h, col) { path(c, 'M' + (x - w / 2 - 26) + ' ' + (y - 8) + ' Q' + (x - w * 0.36) + ' ' + (y - 8) + ' ' + (x - w * 0.26) + ' ' + (y - h) + ' H' + (x + w * 0.26) + ' Q' + (x + w * 0.36) + ' ' + (y - 8) + ' ' + (x + w / 2 + 26) + ' ' + (y - 8) + ' L' + (x + w / 2) + ' ' + (y + 6) + ' H' + (x - w / 2) + 'Z', col); box(c, x - w * 0.27, y - h - 6, w * 0.54, 9, 4, '#f7c64e'); }
  function lantern(c, x, y) { path(c, 'M' + x + ' ' + (y - 24) + ' V' + y, null, '#7a3a2a', 3); S.glow(c, x, y + 12, 44, '255,200,90', 0.6); oval(c, x, y + 12, 14, 16, '#ff6b4a'); box(c, x - 8, y - 6, 16, 5, 2, '#f7c64e'); box(c, x - 8, y + 26, 16, 5, 2, '#f7c64e'); }
  function temple(c, x, y, k) { S.at(c, x, y, k, function () {
    box(c, -190, -14, 380, 26, 8, '#cbb8ae'); box(c, -206, 4, 412, 24, 8, '#e0cfc4'); box(c, -150, -128, 300, 118, 4, '#c8433a'); box(c, -128, -112, 256, 102, 4, '#5a2436'); S.glow(c, 0, -50, 130, '255,205,110', 0.75); [-150, -92, 78, 136].forEach(function (q) { box(c, q, -130, 14, 120, 4, '#e2604a'); }); roof(c, 0, -126, 380, 62, '#4a5f9f'); box(c, -88, -222, 176, 36, 4, '#c8433a'); roof(c, 0, -218, 250, 58, '#5a70b4'); disc(c, 0, -290, 9, '#f7c64e');
    // the golden tower on its middle needle
    [-84, 0, 84].forEach(function (q) { box(c, q - 2.5, -112, 5, 100, 2, '#eaf6ff'); }); for (var i = 0; i < 9; i++) { var w = 76 - i * 7; box(c, -84 - w / 2, -22 - i * 9, w, 8.5, 4, i % 2 ? '#ffd24a' : '#f2b02e'); } box(c, -11, -22, 22, 9, 4, '#ffd24a'); box(c, 70, -22, 28, 9, 4, '#f2b02e'); lantern(c, -176, -98); lantern(c, 176, -98);
  }); }
  function blossom(c, x, y, k, r) { S.at(c, x, y, k, function () { path(c, 'M0 0 Q-8 -50 8 -96 M2 -52 Q26 -72 40 -92 M0 -60 Q-24 -80 -34 -96', null, '#7a4636', 11); for (var i = 0; i < 16; i++) disc(c, r(-62, 64), r(-150, -92), r(16, 27), ['#ffc4d8', '#ffa9c6', '#ffd9e6'][i % 3]); }); }
  function still(c, w, h, s) {
    var t = s === 'title', y = t ? h * 0.6 : h * 0.55, r = S.rand(7), i, wide = w > 700; c.fillStyle = lin(c, 0, y, ['#f58a6a', '#ffb98a', '#ffe2b0']); c.fillRect(0, 0, w, h); S.glow(c, w * 0.5, y - h * 0.16, Math.max(w, h) * 0.4, '255,244,200', 0.8); disc(c, w * (wide ? 0.7 : 0.8), h * 0.27, wide ? 54 : 34, '#fff3c4'); S.cloud(c, w * 0.12, h * 0.2, 0.7); S.cloud(c, w * 0.9, h * 0.37, 0.6);
    S.hills(c, w, h, y - 120, 70, 300, '#f0a08a', 3); S.hills(c, w, h, y - 70, 50, 240, '#d98a92', 6); S.hills(c, w, h, y - 26, 30, 200, '#a8859a', 9); S.hills(c, w, h, y, 12, 210, '#8fb86a', 4); c.fillStyle = lin(c, y + 14, h, ['#8fb86a', '#6f9f58']); c.fillRect(0, y + 14, w, h);
    if (!t) { S.hills(c, w, h, y + 60, 26, 260, '#7fae60', 2); return; }
    var k = wide ? 1.12 : w / 440; path(c, 'M' + (w / 2 - 60 * k) + ' ' + (y + 50) + ' L' + (w / 2 - 130 * k) + ' ' + h + ' H' + (w / 2 + 130 * k) + ' L' + (w / 2 + 60 * k) + ' ' + (y + 50) + 'Z', '#ecd9b4'); blossom(c, w / 2 - (wide ? 400 : w * 0.44), y + 48, wide ? 1.7 : 0.95, r); blossom(c, w / 2 + (wide ? 420 : w * 0.45), y + 60, wide ? 1.5 : 0.85, r); temple(c, w / 2, y + 26, k);
    Toons.person(c, 'monk', w / 2 - 120 * k, y + 108 * k, 118 * k); Toons.person(c, 'novice', w / 2 + 116 * k, y + 112 * k, 96 * k, { arms: 'up' }); for (i = 0; i < 26; i++) oval(c, r(0, w), r(h * 0.3, h), 5, 3, i % 2 ? '#ffc4d8' : '#fff0f4');
  }
  S.mount({ still: still, scene: at });
})();
