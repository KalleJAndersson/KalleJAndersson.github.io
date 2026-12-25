/* Burrow: the cut-away picture on the title, a cottage with the shelter under it, and the warm earth behind the game. Uses shared/scenery.js. */
(function () {
  'use strict';
  var S = Scenery, box = S.box, disc = S.disc, oval = S.oval, path = S.path, lin = S.lin;
  function at() { var a = document.getElementById('title').classList.contains('hidden') ? 'play' : 'title'; if (document.body.dataset.at !== a) document.body.dataset.at = a; return a; }
  function earth(c, w, y, h) { var r = S.rand(3), i; c.fillStyle = lin(c, y, h, ['#b5764a', '#8f5a3c', '#6f4434']); c.fillRect(0, y, w, h - y); for (i = 0; i < w * (h - y) / 5200; i++) { var k = r(4, 13); oval(c, r(0, w), r(y + 24, h), k, k * 0.65, i % 2 ? 'rgba(60,30,30,.2)' : 'rgba(255,220,170,.14)'); } }
  function room(c, x, y, w, h, wall) { box(c, x, y, w, h, 12, '#5a3a34'); box(c, x + 5, y + 5, w - 10, h - 10, 8, wall); c.fillStyle = 'rgba(90,50,40,.35)'; c.fillRect(x + 5, y + h - 16, w - 10, 11); S.glow(c, x + w / 2, y + 16, w * 0.42, '255,240,180', 0.65); path(c, 'M' + (x + w / 2) + ' ' + (y + 5) + ' v7', null, '#5a3a34', 3); disc(c, x + w / 2, y + 16, 5.5, '#ffe07a'); }
  function bunker(c, x, y, k) { S.at(c, x, y, k, function () {
    // the hatch and its ladder, then four rooms
    box(c, -22, -46, 44, 62, 4, '#5a3a34'); path(c, 'M-9 -44 V120 M9 -44 V120', null, '#d8b98a', 4); room(c, -176, 10, 146, 96, '#ffd9a0'); room(c, 30, 10, 146, 96, '#a9dce8'); room(c, -176, 116, 146, 96, '#c9e6a8'); room(c, 30, 116, 146, 96, '#f3bcc8'); box(c, -26, 8, 52, 204, 8, '#5a3a34'); box(c, -21, 13, 42, 194, 6, '#d9b08c'); path(c, 'M-9 -44 V204 M9 -44 V204', null, '#8a5a34', 4); for (var i = 0; i < 16; i++) path(c, 'M-9 ' + (-36 + i * 15) + ' H9', null, '#8a5a34', 4); box(c, -28, -54, 56, 12, 6, '#7fa860');
    // the pantry, the water, the garden, the bunks
    [[-164, 40], [-164, 66]].forEach(function (q) { box(c, q[0], q[1] + 14, 70, 5, 2, '#8a5a34'); for (var j = 0; j < 5; j++) box(c, q[0] + 3 + j * 13, q[1], 10, 14, 3, ['#ff7b6b', '#7fd07a', '#ffd257', '#b58ae8', '#ff9d5a'][(j + q[1]) % 5]); }); Toons.person(c, '👩‍🍳', -58, 96, 62); box(c, 112, 36, 50, 60, 9, '#4aa6de'); box(c, 116, 50, 42, 42, 6, '#7fd0f2'); path(c, 'M112 78 h-10 v8', null, '#5a6a8a', 5); Toons.person(c, '🧔', 66, 96, 64);
    box(c, -166, 178, 84, 20, 5, '#8a5a34'); for (i = 0; i < 4; i++) { path(c, 'M' + (-154 + i * 20) + ' 180 v-20', null, '#4c9a4a', 4); disc(c, -158 + i * 20, 160, 7, '#5fb860'); disc(c, -148 + i * 20, 157, 7, '#7fd07a'); disc(c, -152 + i * 20, 168, 4.5, '#ff6b58'); } Toons.person(c, '👵', -58, 202, 62); [150, 178].forEach(function (q) { box(c, 90, q, 76, 8, 3, '#8a5a34'); box(c, 94, q - 9, 70, 10, 5, q === 150 ? '#5cc6f2' : '#ff9d5a'); box(c, 146, q - 13, 18, 9, 4, '#fff'); }); path(c, 'M90 146 V200 M166 146 V200', null, '#8a5a34', 5); Toons.person(c, '🧒', 58, 202, 58, { arms: 'up' });
  }); }
  function house(c, x, y, k) { S.at(c, x, y, k, function () { box(c, 24, -120, 18, 40, 3, '#b5705a'); box(c, -56, -70, 112, 74, 6, '#fff0d8'); path(c, 'M-74 -64 L-34 -112 Q-28 -118 -20 -118 H20 Q28 -118 34 -112 L74 -64Z', '#d8604a'); box(c, -12, -40, 24, 44, 5, '#3f8fb0'); [-38, 36].forEach(function (q) { box(c, q - 12, -48, 24, 22, 4, '#fff'); box(c, q - 9, -45, 18, 16, 2, '#a9e0f2'); }); }); }
  function still(c, w, h, s) {
    if (s !== 'title') { earth(c, w, 0, h); path(c, 'M0 0 H' + w + ' V14 Q' + w * 0.75 + ' 26 ' + w * 0.5 + ' 16 T0 20Z', '#7fbf55'); return; }
    var wide = w > 700, y = h * (wide ? 0.3 : 0.4), k = Math.min(wide ? 1.2 : 9, (w - 24) / 356, h * (wide ? 0.0013 : 0.00108)), i; c.fillStyle = lin(c, 0, y, ['#5fbdf0', '#c6ecf6', '#fff0cc']); c.fillRect(0, 0, w, y + 4); S.glow(c, w * 0.86, h * 0.07, 130, '255,240,180', 0.9); disc(c, w * 0.86, h * 0.07, 26, '#ffe07a'); S.cloud(c, w * 0.12, h * 0.07, 0.6); S.hills(c, w, h, y - 34, 26, 220, '#a9dd8a', 4);
    var r = S.rand(6); for (i = 0; i < w / 90; i++) if (Math.abs(i * 94 - w / 2) > 70) S.tree(c, i * 94 + 20, y, r(0.5, 0.9)); earth(c, w, y, h); path(c, 'M0 ' + (y - 6) + ' H' + w + ' V' + (y + 12) + ' q-12 9 -24 0' + new Array(Math.ceil(w / 24)).join(' q-12 9 -24 0') + 'Z', '#7fbf55'); house(c, w / 2 - (wide ? 210 : w * 0.24), y + 2, wide ? 1.25 : 0.8); Toons.person(c, '🤠', w / 2 + (wide ? 130 : w * 0.22), y + 4, wide ? 110 : 78); bunker(c, w / 2, y + 46 * k, k);
  }
  S.mount({ still: still, scene: at });
})();
