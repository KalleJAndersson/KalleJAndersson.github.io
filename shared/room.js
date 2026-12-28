/* 🛋️ Your own room (cabin.html): what there is to decorate it with, what each thing takes, and how it is drawn.
 *
 * Kalle, 26 Dec 2026. The player's games stand along the wall as arcade machines, what is won hangs above them and the
 * creatures of the week walk on the floor. Everything else is chosen by the player, and most of it is won by playing.
 *
 * Kalle, 27 Dec 2026: cozier, with more choices, some of them for points. Since then also the light in the room (mood), the
 * weather, curtains, something on the windowsill, something on the table, what the creatures do and a sound (shared/cozysound.js).
 *
 * Save: "mb.room" = { wall, floor, lights, rug, view, poster, mood, weather, curtains, sill, table, pets, sound: ids below, spots: [id or '', ...] what stands in the five places,
 *   games: [folder, ...] or null (the room picks them itself: auto, the ones it
 *   picked last time), have: [id, ...] what was won, which stays, seen: [id, ...]
 *   what the player has looked at, door: how far the secret door is (shared/secretdoor.js), and the garden's (shared/garden.js) and what is upstairs (shared/loft.js) }. It starts with "mb.", so it moves along with a progress code.
 *
 * Posters are the pictures everyone uncovered together (shared/posters.js); the mailbox tells which ones this player helped with.
 * A NEW POSTER: its id in the list of posters below. A NEW THING: one line in ITEMS, with its drawing. need: [what, how many], what is a key of NEED; without it it is free.
 * No DOM here, so Node can test it. Sizes are in the room's own units: a machine is 124 wide and 236 high. */
(function (root) {
  'use strict';
  // The garden outside has its own file, which must be loaded first. Its slots begin with g_.
  var GARDEN = root.Garden || (typeof require === 'function' ? require('./garden.js') : null);
  var LOFT = root.Loft || (typeof require === 'function' ? require('./loft.js') : null); // and so has the floor upstairs
  var WALL = root.TrophyWall || (typeof require === 'function' ? require('./trophywall.js') : null); // which trophy hangs where
  var GIFTS = root.Presents || (typeof require === 'function' ? require('./presents.js') : null) || { ITEMS: [], THINGS: {} }; // what only a friend can give
  var ASKS = root.Invites || (typeof require === 'function' ? require('./invites.js') : null) || { ITEMS: [], THINGS: {} }; // what inviting a friend gives
  if (!GARDEN || !LOFT || !WALL) return;
  var SPOTS = 5, MACHINES = 10, FOLDER = /^[A-Za-z0-9_-]{1,60}$/;

  // ---------- small helpers for the drawings ----------
  function r(x, y, w, h, fill, rx, more) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (rx ? ' rx="' + rx + '"' : '') + ' fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  function o(x, y, rx, ry, fill, more) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  function p(d, fill, stroke, w, more) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" stroke-linejoin="round"' : '') + (more ? ' ' + more : '') + '/>'; }
  function g(at, s) { return '<g transform="' + at + '">' + s + '</g>'; }
  function each(list, f) { return list.map(f).join(''); }
  function star(x, y, s, fill) { return p('M0-10 2.900-3.500 10-3 4.600 1.700 6.200 8.700 0 5-6.200 8.700-4.600 1.700-10-3-2.900-3.500z', fill, null, 0, 'transform="translate(' + x + ' ' + y + ') scale(' + s + ')"'); }
  function heart(x, y, s, fill) { return p('M0 9C-14-1-9-11-3-9-1-8 0-6 0-5 0-6 1-8 3-9 9-11 14-1 0 9z', fill, null, 0, 'transform="translate(' + x + ' ' + y + ') scale(' + s + ')"'); }
  // Repeats a tile over the wall or the floor.
  function tile(w, h, art, at) { return function (id) { return '<pattern id="' + id + '" width="' + w + '" height="' + h + '" patternUnits="userSpaceOnUse"' + (at ? ' patternTransform="' + at + '"' : '') + '>' + art + '</pattern>'; }; }

  // ---------- the wall and the floor ----------
  var leaf = function (x, y, a, c) { return g('translate(' + x + ' ' + y + ') rotate(' + a + ')', p('M0 0Q-20-26 0-62 20-26 0 0z', c) + p('M0-4V-52', null, 'rgba(0,0,0,.16)', 2)); };
  var WALLS = {
    stripes: tile(80, 80, r(0, 0, 80, 80, '#ffd3e4') + r(0, 0, 40, 80, '#ffc0d8')),
    sky: tile(90, 90, r(0, 0, 90, 90, '#a9dcf5') + p('M45 12 60 45 45 78 30 45z', '#bfe7fa') + o(0, 0, 5, 5, '#fff') + o(90, 0, 5, 5, '#fff') + o(0, 90, 5, 5, '#fff') + o(90, 90, 5, 5, '#fff')),
    bricks: tile(96, 60, r(0, 0, 96, 60, '#8f4a38') + r(2, 2, 44, 26, '#c26a50', 3) + r(50, 2, 44, 26, '#b8604a', 3) + r(-22, 32, 44, 26, '#b45c46', 3) + r(26, 32, 44, 26, '#c97258', 3) + r(74, 32, 44, 26, '#b45c46', 3)),
    dots: tile(70, 70, r(0, 0, 70, 70, '#a8e6cf') + o(18, 18, 9, 9, '#fff') + o(53, 53, 9, 9, '#ffe27a')),
    stars: tile(150, 150, r(0, 0, 150, 150, '#2f2a6b') + star(30, 34, 1, '#ffe27a') + star(108, 96, 1.300, '#ffe27a') + star(66, 122, .6, '#fff') + star(122, 26, .5, '#fff') + star(22, 92, .5, '#b9b1ff')),
    neon: tile(60, 60, r(0, 0, 60, 60, '#1d0c3c') + p('M0 0H60M0 0V60', null, '#8a2fc9', 3) + o(0, 0, 4, 4, '#38f0ff') + o(60, 0, 4, 4, '#38f0ff') + o(0, 60, 4, 4, '#38f0ff') + o(60, 60, 4, 4, '#38f0ff')),
    jungle: tile(170, 170, r(0, 0, 170, 170, '#0f5a45') + leaf(30, 84, -24, '#1f8a5f') + leaf(74, 100, 18, '#2ba56f') + leaf(128, 78, -8, '#17755a') + leaf(52, 166, 40, '#17755a') + leaf(112, 164, -34, '#2ba56f') + leaf(152, 158, 22, '#1f8a5f') + o(98, 30, 9, 9, '#ff8fb1') + o(98, 30, 4, 4, '#ffe27a')),
    flowers: tile(120, 120, r(0, 0, 120, 120, '#fff3dc') + each([[30, 32, '#f08aa4'], [90, 92, '#e8a13a']], function (f) { return p('M' + f[0] + ' ' + (f[1] + 6) + 'q4 14-4 26M' + f[0] + ' ' + (f[1] + 20) + 'q10-8 14-2', null, '#8cb87a', 4) + each([0, 72, 144, 216, 288], function (a) { return g('translate(' + f[0] + ' ' + f[1] + ') rotate(' + a + ')', o(0, -9, 6, 8, f[2])); }) + o(f[0], f[1], 5, 5, '#fffdf7'); }) + o(90, 30, 3, 3, '#c9dcb4') + o(30, 92, 3, 3, '#c9dcb4')),
    cabin: tile(300, 120, r(0, 0, 300, 120, '#8a5230') + each([[0, '#a9683f'], [40, '#b57247'], [80, '#a4633b']], function (a) { return r(0, a[0], 300, 36, a[1], 5) + p('M20 ' + (a[0] + 12) + 'h90M150 ' + (a[0] + 22) + 'h110', null, 'rgba(70,32,10,.22)', 3); }) + o(210, 58, 9, 6, '#8a5230') + o(210, 58, 4, 3, '#6b3a1f') + o(70, 100, 8, 5, '#8a5230')),
    knit: tile(96, 72, r(0, 0, 96, 72, '#b84c46') + each([0, 1, 2, 3], function (y) { return each([0, 1, 2, 3, 4, 5], function (x) { return p('M' + (x * 16 + 2) + ' ' + (y * 18 + 2) + 'l6 10 6-10', null, y === 1 && x % 3 === 1 || y === 2 && x % 3 !== 1 ? '#f7e6d0' : '#d4655c', 6); }); })),
    gold: tile(100, 120, r(0, 0, 100, 120, '#7c1f3a') + p('M50 14Q72 36 50 60 28 36 50 14zM50 60Q86 62 84 92 60 94 50 60zM50 60Q14 62 16 92 40 94 50 60z', '#e8b93f') + o(50, 104, 6, 6, '#e8b93f') + o(0, 30, 6, 6, '#e8b93f') + o(100, 30, 6, 6, '#e8b93f'))
  };
  var FLOORS = {
    wood: tile(320, 96, r(0, 0, 320, 96, '#b9773f') + r(0, 0, 200, 46, '#c98750') + r(203, 0, 117, 46, '#c07d46') + r(0, 49, 90, 46, '#bd7a43') + r(93, 49, 227, 46, '#cd8d56') + p('M20 16h70M240 28h50M30 70h30M140 76h90', null, 'rgba(90,45,10,.22)', 3)),
    checker: tile(120, 120, r(0, 0, 120, 120, '#fdf6e8') + r(0, 0, 60, 60, '#e2576b') + r(60, 60, 60, 60, '#e2576b'), 'skewX(-28) scale(1 .5)'),
    arcade: tile(180, 130, r(0, 0, 180, 130, '#33206b') + p('M16 30q16-22 32 0t32 0', null, '#38e0ff', 6) + p('M112 22l24 30h-48z', null, '#ffd23f', 6) + o(40, 92, 14, 12, 'none', 'stroke="#ff5ab0" stroke-width="6"') + p('M104 104l18-18 18 18 18-18', null, '#8be06a', 6)),
    carpet: tile(24, 16, r(0, 0, 24, 16, '#7a4fc0') + p('M4 4v5M16 10v5', null, '#8d63d3', 4)),
    grass: tile(140, 100, r(0, 0, 140, 100, '#6cbf4b') + p('M14 30l4-12 4 12M80 82l4-13 5 13M112 34l4-11 4 11', null, '#4e9c34', 4) + each([[52, 28, '#fff'], [30, 78, '#ffd6ea'], [124, 74, '#fff']], function (f) { return o(f[0] - 6, f[1], 5, 4, f[2]) + o(f[0] + 6, f[1], 5, 4, f[2]) + o(f[0], f[1] - 5, 5, 4, f[2]) + o(f[0], f[1] + 5, 5, 4, f[2]) + o(f[0], f[1], 4, 3, '#ffc83d'); })),
    lava: tile(200, 120, r(0, 0, 200, 120, '#ff8a1f') + r(0, 0, 200, 120, '#ffd23f', 0, 'opacity=".25"') + each(['M6 8 86 4 98 48 20 60z', 'M112 6 194 10 188 52 114 46z', 'M-40 70 60 66 72 114-30 116z', 'M86 62 156 60 178 112 88 116z', 'M170 66 260 70 270 114 190 112z'], function (d) { return p(d, '#4a3a4d', '#4a3a4d', 6) + p(d, '#5d4a61', null, 0, 'opacity=".5"'); }))
  };

  // ---------- lights along the ceiling, one piece of 400 wide, y = 0 at the ceiling ----------
  var BULBS = ['#ffd23f', '#ff5ab0', '#5cc8e8', '#8be06a', '#ff9a3d'];
  function along(f) { return each([0, 1, 2, 3, 4, 5, 6, 7], function (i) { var x = 25 + i * 50, y = 8 + 34 * Math.sin(Math.PI * x / 400); return f(x, Math.round(y), i); }); }
  var CORD = 'M0 8Q200 76 400 8';
  var LIGHTS = {
    bulbs: function () { return p(CORD, null, '#4a3a5c', 3) + along(function (x, y, i) { return o(x, y + 18, 22, 22, BULBS[i % 5], 'opacity=".22"') + r(x - 4, y, 8, 8, '#4a3a5c') + o(x, y + 17, 9, 11, BULBS[i % 5], 'class="glow"') + o(x - 3, y + 13, 2.500, 3.500, '#fff', 'opacity=".8"'); }); },
    flags: function () { return p(CORD, null, '#fff', 3) + along(function (x, y, i) { return p('M' + (x - 17) + ' ' + y + 'h34l-17 34z', BULBS[i % 5]); }); },
    lanterns: function () { return p(CORD, null, '#5a2a2a', 3) + each([[75, 26], [200, 42], [325, 26]], function (a, i) { var x = a[0], y = a[1], c = ['#ff6b4a', '#ffb52e', '#ff5a8f'][i]; return o(x, y + 32, 46, 44, c, 'opacity=".2"') + r(x - 10, y, 20, 8, '#5a2a2a', 2) + o(x, y + 32, 27, 25, c, 'class="glow"') + p('M' + (x - 12) + ' ' + (y + 10) + 'q-10 22 0 44M' + x + ' ' + (y + 8) + 'v48M' + (x + 12) + ' ' + (y + 10) + 'q10 22 0 44', null, 'rgba(120,20,10,.35)', 2.500) + r(x - 10, y + 55, 20, 6, '#5a2a2a', 2) + p('M' + x + ' ' + (y + 61) + 'v14', null, '#ffd23f', 4); }); },
    disco: function () { var s = ''; for (var i = 0; i < 6; i++) for (var j = 0; j < 6; j++) s += r(166 + i * 12, 40 + j * 12, 11, 11, ['#fff', '#c9d6ff', '#8fa2d9', '#ffc4e6', '#b7f0ff'][(i * 2 + j * 3) % 5]); return '<g opacity=".28">' + p('M200 76 20 330h90z', '#ff5ab0') + p('M200 76 160 360h80z', '#ffe27a') + p('M200 76 290 330h90z', '#5cc8e8') + '</g>' + p('M200 0V42', null, '#777', 4) + '<clipPath id="rm-disco"><circle cx="201" cy="75" r="34"/></clipPath><g clip-path="url(#rm-disco)">' + r(160, 36, 90, 90, '#5d6a9c') + s + '</g>' + o(188, 60, 8, 6, '#fff', 'opacity=".9"'); },
    crystal: function () { return p('M200 0V26', null, '#b8860b', 5) + p('M120 44Q200 96 280 44M150 36Q200 74 250 36', null, '#e0a92a', 6) + each([[120, 44], [160, 60], [200, 66], [240, 60], [280, 44]], function (a) { return o(a[0], a[1] - 30, 20, 20, '#ffe27a', 'opacity=".3"') + r(a[0] - 4, a[1] - 24, 8, 22, '#fffbe8', 2) + p('M' + a[0] + ' ' + (a[1] - 40) + 'q9 10 0 17-9-7 0-17z', '#ffb52e', null, 0, 'class="glow"') + p('M' + a[0] + ' ' + (a[1] + 6) + 'l7 12-7 14-7-14z', '#bff0ff', '#6cc6e0', 1.500); }); }
  };

  // ---------- rugs, 460 x 130, lying down ----------
  var RUGS = {
    round: function () { return each([[230, 65, '#ff8fb1'], [184, 51, '#fff3e0'], [138, 38, '#5cc8e8'], [92, 25, '#fff3e0'], [46, 12, '#ffd23f']], function (a) { return o(230, 65, a[0], a[1], a[2]); }); },
    stripes: function () { return p('M56 6H404L456 124H4z', '#3aa99f') + each([0, 1, 2, 3], function (i) { var y = 16 + i * 28, d = (y - 6) * .44; return p('M' + (56 - d) + ' ' + y + 'H' + (404 + d) + 'l5 11H' + (51 - d) + 'z', i % 2 ? '#ffd23f' : '#fff3e0'); }) + p('M4 124v5M80 124v5M156 124v5M230 124v5M304 124v5M380 124v5M456 124v5', null, '#2a7f78', 5); },
    heart: function () { return g('translate(230 72) scale(17 6.300)', p('M0 9C-14-1-9-11-3-9-1-8 0-6 0-5 0-6 1-8 3-9 9-11 14-1 0 9z', '#e0245e')) + g('translate(230 70) scale(13 4.700)', p('M0 9C-14-1-9-11-3-9-1-8 0-6 0-5 0-6 1-8 3-9 9-11 14-1 0 9z', '#ff7fa8')); },
    monster: function () { var s = ''; for (var i = 0; i < 26; i++) { var a = i * Math.PI / 13; s += o((230 + 205 * Math.cos(a)).toFixed(0), (65 + 50 * Math.sin(a)).toFixed(0), 27, 14, '#7a53c4'); } return s + o(230, 65, 206, 52, '#b592f0') + o(168, 48, 32, 15, '#fff') + o(292, 48, 32, 15, '#fff') + o(172, 51, 15, 8, '#2b2038') + o(288, 51, 15, 8, '#2b2038') + p('M168 78Q230 108 292 78Q290 104 230 106 170 104 168 78z', '#7a1f3c') + p('M186 84l12 13 10-9zM274 84l-12 13-10-9z', '#fff'); },
    galaxy: function () { return o(230, 65, 226, 63, '#1a1050') + o(230, 65, 206, 55, '#2c1a6b') + p('M120 74Q160 24 250 44T340 60 260 92 190 66 240 58', null, '#c78bff', 11, 'opacity=".75"') + p('M120 74Q160 24 250 44T340 60', null, '#ffc4f0', 4) + each([[90, 50, 1], [150, 100, .8], [350, 90, 1.100], [310, 26, .7], [390, 60, .8]], function (a) { return g('translate(' + a[0] + ' ' + a[1] + ') scale(1 .6)', star(0, 0, a[2], '#ffe27a')); }); }
  };

  RUGS.sheep = function () { return each([[60, 60, 52, 34], [120, 32, 62, 28], [220, 26, 80, 26], [320, 32, 70, 28], [398, 60, 54, 34], [340, 96, 74, 30], [230, 100, 90, 28], [120, 96, 72, 30]], function (a) { return o(a[0], a[1] + 5, a[2], a[3], '#d8cbb8'); }) + each([[60, 60, 52, 32], [120, 32, 62, 26], [220, 26, 80, 24], [320, 32, 70, 26], [398, 60, 54, 32], [340, 94, 74, 28], [230, 98, 90, 26], [120, 94, 72, 28], [230, 62, 170, 40]], function (a) { return o(a[0], a[1], a[2], a[3], '#fffaf0'); }) + p('M100 50q12-10 22 0M190 40q12-10 22 0M290 48q12-10 22 0M150 84q12-10 22 0M250 82q12-10 22 0M340 78q12-10 22 0', null, '#e6dac6', 4); };
  RUGS.patch = function () { var s = p('M52 4H408L458 126H2z', '#fffaf0'), c = ['#f08aa4', '#8fc9b4', '#ffd98a', '#9db8e8', '#e8a07a', '#c3a5e0']; for (var i = 0; i < 3; i++) for (var j = 0; j < 7; j++) { var a = 10 + i * 38, b = a + 34, x = function (k, y) { var d = (y - 4) * .41; return (58 - d + k * (344 + 2 * d) / 7).toFixed(1); }; s += p('M' + x(j, a) + ' ' + a + 'L' + x(j + .94, a) + ' ' + a + 'L' + x(j + .94, b) + ' ' + b + 'L' + x(j, b) + ' ' + b + 'z', c[(i * 2 + j) % 6]) + ((i + j) % 3 ? '' : o(x(j + .47, a + 17), a + 17, 11, 6, '#fffaf0', 'opacity=".8"')); } return s; };

  // ---------- what the window looks out on, 300 x 210 ----------
  function sky(a, b, id) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>' + r(0, 0, 300, 210, 'url(#' + id + ')'); }
  var dots = function (n, c, s) { return each(Array.apply(null, Array(n)).map(function (x, i) { return i; }), function (i) { return o((i * 97 + 23) % 300, (i * 61 + 13) % 150, s, s, c); }); };
  // hour: the clock where the player is.
  function town(hour) {
    var night = hour >= 20 || hour < 6, low = !night && (hour >= 16 || hour < 9);
    var back = night ? '#2a2a5c' : low ? '#c46a8a' : '#9cc7e8', front = night ? '#17173a' : low ? '#7a3f6b' : '#6f9fc8', lit = night || low ? '#ffd87a' : '#dff2ff';
    var house = function (x, w, h, c) { var s = r(x, 210 - h, w, h, c); for (var i = 0; i < 2; i++) for (var y = 210 - h + 12; y < 200; y += 24) if ((x + y + i * 7) % 3) s += r(x + 9 + i * (w / 2 - 3), y, w / 2 - 16, 12, lit); return s; };
    return (night ? sky('#12123a', '#3a2f7a', 'rm-n') + dots(16, '#fff', 1.500) + o(236, 46, 20, 20, '#fff6d0') + o(228, 41, 17, 17, '#1b1a48') : low ? sky('#7a5ac8', '#ffb37a', 'rm-l') + o(206, 128, 26, 26, '#ffe27a') : sky('#6cc5f5', '#d9f3ff', 'rm-d') + o(240, 46, 22, 22, '#ffe27a') + each([[60, 50], [150, 32]], function (c) { return o(c[0], c[1], 26, 11, '#fff') + o(c[0] - 14, c[1] + 6, 18, 9, '#fff') + o(c[0] + 16, c[1] + 5, 18, 9, '#fff'); })) +
      house(16, 52, 86, back) + house(108, 60, 104, back) + house(212, 54, 92, back) + house(-14, 56, 56, front) + house(62, 60, 66, front) + p('M58 144l34-26 34 26z', front) + house(160, 66, 58, front) + house(240, 66, 70, front);
  }
  var fir = function (x, y, s, c) { return p('M0-60 14-36H7L20-14H9L26 10H4V20H-4V10H-26L-9-14H-20L-7-36H-14z', c, null, 0, 'transform="translate(' + x + ' ' + y + ') scale(' + s + ')"'); };
  var VIEWS = {
    town: town,
    space: function () { return sky('#0b0a2a', '#3a1f7a', 'rm-s') + dots(34, '#fff', 1.500) + o(208, 92, 44, 44, '#f0719c') + p('M170 76q38 12 76 0M166 100q42 13 84 0', null, '#ffc98a', 7, 'opacity=".7"') + o(208, 92, 78, 15, 'none', 'stroke="#ffe3a8" stroke-width="6" transform="rotate(-16 208 92)"') + p('M168 104Q180 128 208 134 236 134 248 108 210 116 168 104z', '#b84a86') + o(56, 150, 22, 22, '#5cc8e8') + o(50, 144, 7, 5, '#8be06a') + o(64, 158, 8, 5, '#8be06a') + p('M60 60l40-22-10 26z', '#f4f1ff') + p('M60 60l-16 14 6-20z', '#ff9a3d'); },
    winter: function () { return sky('#0a1a36', '#3f7fa8', 'rm-w') + p('M0 40Q80 0 150 44T300 30V66Q220 90 150 66T0 80z', '#6df0c0', null, 0, 'opacity=".45"') + dots(18, '#fff', 1.500) + p('M0 150Q80 116 160 146T300 132V210H0z', '#7fb0d3') + fir(40, 150, .9, '#143a5c') + fir(76, 156, .7, '#1d5276') + fir(262, 146, 1, '#143a5c') + g('translate(150 124)', r(8, 26, 60, 34, '#6b3a2a') + p('M0 28 38 0 76 28z', '#f4faff') + r(18, 36, 15, 13, '#ffd87a') + r(44, 36, 14, 24, '#3f2018')) + p('M0 184Q90 160 190 182T300 170V210H0z', '#e6f3fb') + each([[30, 30], [90, 74], [130, 18], [200, 60], [250, 90], [280, 20], [20, 110], [180, 104]], function (a) { return o(a[0], a[1], 3.500, 3.500, '#fff'); }); },
    sea: function () { var fish = function (x, y, c, s) { return g('translate(' + x + ' ' + y + ') scale(' + s + ')', p('M24 0 44-14Q39 0 44 14z', c) + o(0, 0, 28, 15, c) + p('M-4-14q8 14 0 28h8q8-14 0-28z', '#fff', null, 0, 'opacity=".75"') + o(-15, -3, 4, 4, '#fff') + o(-16, -3, 2, 2, '#12233a')); }; return sky('#1fa3c4', '#04384f', 'rm-u') + p('M60 0h40L60 210H-20zM170 0h30l20 210h-60z', '#fff', null, 0, 'opacity=".1"') + fish(90, 66, '#ff9a3d', 1) + fish(206, 104, '#ffd84d', .8) + fish(60, 132, '#ff7fae', .6) + p('M30 200q-14-22 0-40t0-36M46 200q12-16 0-32t2-26', null, '#2fbf86', 8) + p('M252 200v-40M252 176l-16-16M252 172l17-18', null, '#ff7d8f', 9) + p('M0 192Q80 176 170 190T300 184V210H0z', '#d9b56b') + each([[140, 40, 6], [152, 22, 4], [238, 60, 5], [18, 80, 5]], function (a) { return o(a[0], a[1], a[2], a[2], 'none', 'stroke="#dff7ff" stroke-width="2"'); }); },
    forest: function () { var sh = function (x, y, s, c) { return g('translate(' + x + ' ' + y + ') scale(' + s + ')', o(0, -26, 40, 32, c, 'opacity=".22"') + p('M-7 0q4-16 1-28H6Q3-16 7 0z', '#e9f7e6') + p('M-28-24Q-24-54 0-54T28-24Q0-16-28-24z', c) + o(-10, -36, 4, 4, '#fff') + o(8, -43, 3, 3, '#fff') + o(14, -31, 3.500, 3.500, '#fff')); }; return sky('#08222e', '#1a6a58', 'rm-f') + o(216, 48, 24, 24, '#f5f7c8') + each([[20, 30], [92, 20], [172, 24], [262, 32]], function (a) { return r(a[0], 0, a[1], 210, '#0c3a3a'); }) + p('M0 176Q80 156 160 174T300 166V210H0z', '#07231f') + sh(66, 186, 1.200, '#e0559b') + sh(142, 182, .9, '#33c6d8') + sh(232, 184, 1.300, '#8d6bea') + each([[60, 60], [130, 90], [200, 110], [150, 50], [250, 80], [30, 120]], function (a) { return o(a[0], a[1], 7, 7, '#dcff78', 'opacity=".3"') + o(a[0], a[1], 2.500, 2.500, '#f8ffb4'); }); },
    retro: function () { var s = ''; for (var i = -8; i <= 8; i++) s += 'M' + (150 + i * 14) + ' 124L' + (150 + i * 60) + ' 210'; for (var y = 126, d = 5; y < 210; y += d, d += 5) s += 'M0 ' + y + 'H300'; return sky('#17062e', '#7a1a8c', 'rm-r') + o(150, 104, 58, 58, '#ffb03a') + o(150, 104, 58, 58, '#ff4fa3', 'opacity=".45"') + each([84, 98, 111], function (v, k) { return r(80, v, 140, 3 + k * 2, '#4a1068'); }) + r(0, 124, 300, 86, '#17062e') + p(s, null, '#ff4fd8', 1.800) + dots(12, '#38f0ff', 1.500); },
    dragon: function () { return sky('#2a0808', '#e0641e', 'rm-g') + p('M20 210 104 70h44L236 210z', '#3a1218') + p('M104 70q22 10 44 0l-8 30 6 40-14 70h-20l6-66-12-40z', '#ffb02e') + g('translate(206 66)', p('M0 0Q-40-46-74-14-46-14-34 10M0 0Q24-50 62-30 36-22 26 8', '#8f1f2f', '#5a0f1c', 3) + p('M-44 14Q-20-6 14 2 44 6 56-12 60-22 72-18 84-14 82-6L66-2Q50 22 10 20-24 20-44 14L-66 26z', '#d9342f', '#7a1420', 3) + o(70, -12, 2.500, 2.500, '#ffe27a') + p('M84-4q16 2 26-6-4 12-26 12z', '#ffd23f')) + p('M0 196Q90 172 190 192T300 184V210H0z', '#1a070d') + p('M30 190v-32h-5v-10h7v5h7v-5h7v5h7v-5h7v10h-5v32z', '#14060c') + r(40, 166, 7, 9, '#ffc83d'); }
  };

  // ---------- things that stand on the floor. Drawn [width, height, art], the bottom is on the floor ----------
  var shade = function (w, h, a) { return o(w / 2, h - 6, a || w * .44, 8, 'rgba(20,10,40,.28)'); };
  var THINGS = {
    sofa: [230, 130, shade(230, 130, 108) + r(26, 112, 14, 14, '#6b3a1f', 3) + r(190, 112, 14, 14, '#6b3a1f', 3) + r(22, 8, 186, 82, '#d93a52', 26) + p('M115 18v52', null, '#a81f38', 4) + r(24, 62, 182, 34, '#f05a70', 12) + r(18, 86, 194, 32, '#c42c46', 10) + r(4, 46, 40, 72, '#e24861', 18) + r(186, 46, 40, 72, '#e24861', 18) + g('rotate(-12 72 60)', r(52, 40, 40, 38, '#ffd23f', 9)) + heart(160, 40, 1, '#ff9db0')],
    plant: [130, 210, shade(130, 210, 46) + each([[-58, 100], [-30, 122], [0, 134], [30, 122], [58, 100]], function (a, i) { return g('translate(65 146) rotate(' + a[0] + ')', p('M0 0Q-26-' + a[1] * .5 + ' 0-' + a[1] + ' 26-' + a[1] * .5 + ' 0 0z', i % 2 ? '#3fae5a' : '#2c8f4a') + p('M0-6V-' + (a[1] - 14), null, '#1f6e38', 2.500)); }) + p('M28 142h74l-9 62H37z', '#e8804a') + r(22, 134, 86, 18, '#f59a62', 5) + p('M44 166q21 14 42 0', null, '#fff3e0', 5)],
    beanbag: [170, 130, shade(170, 130, 72) + p('M12 92Q8 60 34 44 44 8 78 6 118 4 130 44 160 58 158 94 154 124 85 124 16 124 12 92z', '#29a7c9') + o(84, 66, 44, 22, '#1b7f9c', 'opacity=".55"') + p('M40 62Q84 100 130 60', null, '#6fd3ea', 4) + p('M56 20q14-10 30-6', null, '#8fe0f2', 6) + star(120, 98, 1.200, '#ffe27a') + star(48, 100, 1, '#ffe27a') + star(86, 108, .8, '#ffe27a')],
    lamp: [110, 230, shade(110, 230, 38) + o(55, 60, 54, 54, '#fff3a8', 'opacity=".35"') + r(51, 84, 8, 132, '#c98d14') + o(55, 218, 32, 8, '#a87008') + p('M34 20h42l24 68H10z', '#ff9a3d') + p('M34 20h42l5 14H29zM15 74h80l5 14H10z', '#ffd23f') + p('M78 88v26', null, '#c98d14', 3) + o(78, 118, 5, 5, '#ffd23f')],
    jukebox: [150, 220, shade(150, 220, 66) + p('M10 212V82Q10 6 75 6t65 76v130z', '#a3241f') + p('M22 204V84Q22 20 75 20t53 64v120z', '#ffb52e', null, 0, 'class="glow"') + p('M33 204V86Q33 32 75 32t42 54v118z', '#5cc8e8', null, 0, 'class="glow"') + p('M43 204V88Q43 43 75 43t32 45v116z', '#5a1512') + r(43, 88, 64, 34, '#fff3d6') + p('M50 96h20M50 105h20M50 114h14M80 96h20M80 105h20M80 114h14', null, '#a3241f', 3) + o(75, 68, 17, 13, '#1d1024') + o(75, 68, 5, 4, '#ffd23f') + each([0, 1, 2, 3, 4], function (i) { return r(48 + i * 11.500, 134, 8, 8, BULBS[i], 2); }) + p('M52 154h46M52 164h46M52 174h46M52 184h46M52 194h46', null, '#ffb52e', 4)],
    popcorn: [150, 220, shade(150, 220, 62) + r(24, 120, 102, 88, '#d9342f', 6) + each([0, 1, 2], function (i) { return r(38 + i * 32, 120, 14, 88, '#fff3e0'); }) + r(16, 34, 118, 92, '#dff4ff', 6, 'opacity=".75"') + each([[30, 112], [46, 104], [62, 110], [80, 102], [98, 110], [116, 106], [38, 96], [56, 90], [74, 94], [94, 90], [110, 96], [66, 78], [86, 80], [118, 114], [50, 76], [102, 72]], function (a, i) { return o(a[0], a[1], 11, 9, i % 3 ? '#fff6d8' : '#ffe08a'); }) + p('M16 34h118v92H16z', null, '#c98d14', 6) + r(58, 38, 34, 20, '#8a8fa8', 5) + p('M8 34 24 8h102l16 26z', '#d9342f') + p('M40 34 48 8h16l-3 26zM89 34 86 8h16l8 26z', '#fff3e0')],
    gumball: [120, 210, shade(120, 210, 44) + p('M40 198l8-70h24l8 70z', '#b81f33') + o(60, 200, 36, 8, '#8a1424') + o(60, 66, 50, 50, '#dff4ff', 'opacity=".8"') + '<clipPath id="rm-gum"><circle cx="60" cy="66" r="46"/></clipPath><g clip-path="url(#rm-gum)">' + each([[24, 92], [44, 98], [64, 100], [84, 96], [100, 88], [32, 76], [52, 80], [72, 82], [90, 74], [42, 62], [62, 64], [80, 60], [20, 64], [102, 62]], function (a, i) { return o(a[0], a[1], 11, 11, BULBS[i % 5]); }) + '</g>' + o(42, 40, 12, 8, '#fff', 'opacity=".85" transform="rotate(-30 42 40)"') + p('M32 20h56l-9-14H41z', '#d92f46') + r(28, 108, 64, 30, '#d92f46', 8) + o(60, 122, 9, 9, '#ffd23f') + r(52, 146, 16, 14, '#5a0f1c', 3)],
    aquarium: [210, 190, shade(210, 190, 92) + r(12, 120, 186, 62, '#7a4a2a', 6) + r(24, 132, 76, 40, '#8f5a36', 4) + r(110, 132, 76, 40, '#8f5a36', 4) + o(92, 152, 4, 4, '#ffd23f') + o(118, 152, 4, 4, '#ffd23f') + r(10, 16, 190, 106, '#38b6dc', 6) + r(10, 16, 190, 20, '#bdeaf7', 6) + p('M10 104q50-12 96-2t94-3v23H10z', '#f0d08a') + p('M34 108q-9-18 0-34t0-26M50 108q9-14 0-28', null, '#2fae6b', 6) + p('M168 108V82M168 94l-11-9M168 90l12-11', null, '#ff7d8f', 6) + g('translate(96 60)', p('M18 0 34-11Q30 0 34 11z', '#ff9a3d') + o(0, 0, 22, 12, '#ff9a3d') + p('M-3-11q6 11 0 22h7q6-11 0-22z', '#fff') + o(-12, -2, 3, 3, '#12233a')) + g('translate(140 82) scale(-.7 .7)', p('M18 0 34-11Q30 0 34 11z', '#ffe14d') + o(0, 0, 22, 12, '#ffe14d') + o(-12, -2, 3, 3, '#12233a')) + o(70, 44, 4, 4, '#fff', 'opacity=".7"') + o(76, 34, 3, 3, '#fff', 'opacity=".7"') + r(6, 8, 198, 14, '#33304d', 5)],
    claw: [150, 236, shade(150, 236, 66) + r(12, 140, 126, 88, '#ff5ab0', 8) + r(24, 160, 46, 40, '#4a1638', 6) + o(104, 166, 11, 6, '#33304d') + r(101, 146, 6, 20, '#33304d') + o(104, 144, 9, 9, '#ffd23f') + o(124, 170, 6, 5, '#8be06a') + r(14, 38, 122, 106, '#cdeefb', 4, 'opacity=".85"') + each([[34, 128, '#8be06a'], [62, 124, '#ffd23f'], [92, 128, '#b592f0'], [118, 124, '#ff8a5c'], [48, 106, '#5cc8e8'], [78, 104, '#ff8fb1'], [106, 106, '#8be06a']], function (a) { return o(a[0], a[1], 17, 15, a[2]) + o(a[0] - 5, a[1] - 3, 2.500, 3, '#2b2038') + o(a[0] + 5, a[1] - 3, 2.500, 3, '#2b2038') + p('M' + (a[0] - 4) + ' ' + (a[1] + 4) + 'q4 4 8 0', null, '#2b2038', 2); }) + p('M75 38v24M75 62l-16 10 6 16M75 62l16 10-6 16', null, '#6d718c', 5) + p('M14 38h122v106H14z', null, '#d92f8a', 7) + r(8, 8, 134, 34, '#ffd23f', 8) + star(34, 25, 1, '#ff5ab0') + star(75, 25, 1.200, '#ff5ab0') + star(116, 25, 1, '#ff5ab0')],
    den: [190, 150, shade(190, 150, 86) + p('M12 142V74Q12 60 30 50L95 8l65 42q18 10 18 24v68z', '#8f63d9') + p('M2 78 95 14l93 64-9 13L95 34 11 91z', '#ffd23f') + p('M62 142V104q0-32 33-32t33 32v38z', '#2b1a4d') + o(82, 112, 8, 9, '#fff') + o(108, 112, 8, 9, '#fff') + o(83, 114, 4, 5, '#2b2038') + o(107, 114, 4, 5, '#2b2038') + heart(95, 52, 1.100, '#ff7fa8') + p('M46 142q49-16 98 0z', '#ff8fb1')],
    telescope: [150, 220, shade(150, 220, 56) + p('M76 118 36 210M76 118l40 92M76 118v88', null, '#8a5a2c', 8) + o(76, 118, 12, 12, '#c98d14') + g('rotate(-32 76 104)', r(16, 88, 90, 32, '#3b58c9', 6) + r(100, 82, 34, 44, '#4f70ea', 6) + r(128, 80, 10, 48, '#ffd23f', 3) + r(2, 94, 18, 20, '#ffd23f', 4) + r(52, 88, 9, 32, '#ffd23f') + star(80, 104, .7, '#fff'))],
    xmastree: [160, 236, shade(160, 236, 60) + r(70, 196, 20, 32, '#7a4a2a') + p('M80 22 118 82H98l36 54h-22l40 64H8l40-64H26l36-54H42z', '#2f9a55') + p('M52 82q28 16 58 2M34 136q46 22 92 2M16 192q64 26 126 4', null, '#ffe27a', 5) + each([[70, 66, 0], [96, 104, 1], [56, 120, 2], [84, 150, 4], [116, 168, 1], [44, 174, 0], [78, 190, 3], [92, 54, 2]], function (a) { return o(a[0], a[1], 8, 8, BULBS[a[2]], 'class="glow"') + o(a[0] - 2, a[1] - 3, 2, 2, '#fff'); }) + star(80, 18, 1.800, '#ffd23f')],
    throne: [170, 230, shade(170, 230, 70) + p('M30 220V60L22 22 52 40 85 6 118 40 148 22 140 60v160z', '#e8b93f') + p('M30 60h110', null, '#b8860b', 4) + r(48, 66, 74, 92, '#c42c46', 16) + each([[66, 88], [104, 88], [85, 112], [66, 136], [104, 136]], function (a) { return o(a[0], a[1], 4, 4, '#ffd98a'); }) + r(36, 146, 98, 36, '#e24861', 12) + r(14, 126, 28, 94, '#d9a32a', 10) + r(128, 126, 28, 94, '#d9a32a', 10) + r(36, 180, 98, 40, '#c98d14', 4) + o(85, 38, 9, 9, '#5cc8e8', 'stroke="#fff" stroke-width="2"') + o(28, 126, 12, 9, '#ffe08a') + o(142, 126, 12, 9, '#ffe08a')],
    statue: [160, 240, shade(160, 240, 62) + r(24, 186, 112, 46, '#8d93ab', 5) + r(34, 176, 92, 14, '#aab0c6', 4) + r(48, 198, 64, 20, '#ffd23f', 3) + p('M36 32H20q-6 52 38 62M124 32h16q6 52-38 62', null, '#d9a32a', 10) + p('M32 14h96q4 98-48 98T32 14z', '#ffcf3d') + p('M46 22q0 60 22 78-26-14-28-78z', '#fff3b0') + o(80, 15, 48, 8, '#fff0ad') + p('M72 110h16l6 44H66z', '#e8b93f') + r(54, 152, 52, 26, '#e0a92a', 4) + star(80, 58, 2.200, '#e08a1a')],
    battle: [170, 230, shade(170, 230, 64) + r(28, 176, 114, 46, '#6b3a1f', 5) + r(38, 164, 94, 16, '#8f5a36', 4) + r(54, 188, 62, 22, '#ffd23f', 3) +
      each([-1, 1], function (k) { return g('translate(85 84) rotate(' + k * 38 + ')', p('M-7 40V-66L0-80 7-66V40z', '#dfe7f5') + p('M0-74V40', null, '#a9b6d1', 3) + r(-22, 38, 44, 10, '#ffcf3d', 4) + r(-5, 46, 10, 26, '#7a3f1d', 3) + o(0, 76, 8, 8, '#ffcf3d')); }) +
      p('M85 40Q108 56 132 54 134 122 85 148 36 122 38 54 62 56 85 40z', '#ffcf3d') + p('M85 53Q104 66 121 65 121 114 85 134 49 114 49 65 66 66 85 53z', '#e2405a') + p('M85 53Q104 66 121 65 121 114 85 134z', '#c42c46') + star(85, 94, 2.300, '#fff36b')],
    rocket: [150, 240, shade(150, 240, 54) + p('M38 150 8 212l38-14zM112 150l30 62-38-14z', '#e2405a') + p('M75 4q46 50 40 142l-10 52H45l-10-52Q29 54 75 4z', '#f4f1ff') + p('M75 4q26 28 36 64H39Q49 32 75 4z', '#e2405a') + o(75, 106, 21, 21, '#3b58c9') + o(75, 106, 14, 14, '#8fe0f2') + o(70, 100, 5, 4, '#fff') + r(45, 160, 60, 10, '#ffd23f') + p('M54 198h42l8 20H46z', '#6d718c') + p('M56 218h38l-8 14H64z', '#ffb02e')],
    egg: [150, 170, shade(150, 170, 62) + o(75, 92, 74, 70, '#ffb02e', 'opacity=".28"') + p('M75 14q42 34 42 82t-42 48-42-48 42-82z', '#d9342f') + each([[75, 44], [56, 66], [94, 66], [75, 84], [48, 98], [102, 98], [75, 120]], function (a) { return p('M' + (a[0] - 11) + ' ' + (a[1] - 5) + 'q11 20 22 0-11-9-22 0z', '#ff7a4a'); }) + p('M8 152q8-26 34-22 32 14 68 0 28-4 32 22-66 26-134 0z', '#c98d14') + p('M18 146l34 8M44 138l20 18M132 146l-34 8M106 138l-20 18', null, '#8a5a0c', 5) + each([[34, 154], [64, 160], [92, 159], [120, 153]], function (a) { return o(a[0], a[1], 12, 7, '#ffd24a', 'stroke="#a86c08" stroke-width="2"'); })]
  };

  // ---------- 27 Dec: cozier ----------
  function flame(x, y, k) { return g('translate(' + x + ' ' + y + ') scale(' + k + ')', '<g class="flame">' + p('M0 0Q-16-8-12-26-8-36 0-52 4-38 11-30 18-12 0 0z', '#ff7a2a') + p('M0 0Q-9-6-7-18-3-26 1-34 3-24 7-18 10-6 0 0z', '#ffd23f') + '</g>'); }
  function candle(x, y, h, c) { return r(x - 7, y - h, 14, h, c || '#fff6e0', 3) + o(x, y - h - 10, 20, 20, '#ffd97a', 'opacity=".3"') + p('M' + x + ' ' + (y - h - 22) + 'q9 12 0 20-9-8 0-20z', '#ffb52e', null, 0, 'class="flame"'); }
  function mug(x, y, c) { return p('M' + (x + 9) + ' ' + (y - 17) + 'q12 0 8 9-3 5-9 4', null, c, 4) + r(x - 11, y - 22, 22, 22, c, 5) + o(x, y - 21, 10, 3, '#6b3a1f'); }
  function steam(x, y) { return p('M' + x + ' ' + y + 'q-7-8 0-15t0-15', null, '#fff', 4, 'class="steam" opacity=".7"'); }
  Object.assign(THINGS, {
    fireplace: [220, 226, shade(220, 226, 100) + o(110, 160, 108, 74, '#ffb347', 'opacity=".2"') + r(16, 46, 188, 176, '#a9523c', 4) + each([0, 1, 2, 3, 4, 5, 6, 7], function (i) { return each([0, 1, 2, 3, 4], function (j) { return r(20 + j * 38 - (i % 2) * 12 + (i % 2 && !j ? 12 : 0), 58 + i * 20, i % 2 && !j ? 22 : 34, 16, (i + j) % 3 ? '#c26a50' : '#b45c46', 2); }); }) + r(200, 46, 6, 176, '#8a3f2c') +
      p('M48 222V124q0-34 62-34t62 34v98z', '#2a1420') + o(110, 200, 54, 30, '#ff7a2a', 'opacity=".35"') + g('rotate(8 110 206)', r(66, 200, 88, 13, '#6b3a1f', 6)) + g('rotate(-8 110 206)', r(66, 200, 88, 13, '#8a5230', 6)) + flame(86, 204, 1) + flame(134, 204, .95) + flame(110, 206, 1.500) + r(4, 32, 212, 18, '#7a4426', 5) + r(4, 32, 212, 6, '#9a5c38', 5) + candle(38, 32, 18) + candle(60, 32, 11, '#f3b6c4') + r(142, 6, 46, 26, '#ffd23f', 3) + r(146, 10, 38, 18, '#8fd0e8') + heart(165, 19, .7, '#e2405a') + p('M96 32V16M88 18q8-14 16 0', null, '#3f9a55', 5) + r(86, 20, 20, 12, '#e8804a', 3)],
    armchair: [170, 172, shade(170, 172, 72) + r(28, 152, 12, 14, '#6b3a1f', 3) + r(130, 152, 12, 14, '#6b3a1f', 3) + p('M24 130V44Q24 8 85 8t61 36v86z', '#3f8f7a') + each([[62, 42], [108, 42], [85, 64], [62, 86], [108, 86]], function (a) { return o(a[0], a[1], 4, 4, '#2c6e5c'); }) + r(34, 98, 102, 30, '#55ab94', 12) + r(26, 122, 118, 34, '#35806c', 9) + r(6, 80, 34, 78, '#4a9d87', 16) + r(130, 80, 34, 78, '#4a9d87', 16) + p('M118 66 156 78 150 142 128 134z', '#f3e3cf') + p('M120 84l34 8M122 104l30 8M126 122l24 8', null, '#e2576b', 5) + r(60, 88, 40, 10, '#7a4fc0', 2) + r(64, 80, 34, 9, '#ffb52e', 2)],
    bookcase: [160, 236, shade(160, 236, 70) + r(8, 10, 144, 220, '#8a5230', 6) + each([20, 74, 128, 180], function (y, k) { return r(18, y, 124, k === 3 ? 42 : 46, '#5e3520') + (k === 3 ? r(24, y + 12, 50, 28, '#e8b98a', 4) + r(80, y + 12, 56, 28, '#a8c8e8', 4) : each([0, 1, 2, 3, 4, 5, 6], function (i) { if (k === 1 && i > 3) return ''; var h = [36, 30, 38, 33, 28, 37, 31][(i + k * 3) % 7]; return r(23 + i * 16, y + 46 - h, 13, h, ['#e2576b', '#ffd23f', '#5cc8e8', '#8be06a', '#c78bff', '#ff9a3d'][(i + k * 2) % 6], 2) + r(25 + i * 16, y + 52 - h, 9, 3, 'rgba(255,255,255,.6)'); })); }) + o(114, 108, 15, 14, '#e8804a') + p('M114 94q-16-14-22-4M114 94q0-20 4-20M114 94q14-16 22-6', null, '#3f9a55', 5) + p('M150 30q10 20 2 44t2 40', null, '#3f9a55', 4)],
    fort: [220, 184, shade(220, 184, 98) + p('M110 6 14 176H206z', '#f7d9b8') + p('M110 6 14 176H66z', '#f3a6b8') + p('M110 6 206 176H154z', '#f3a6b8') + each([[44, 150], [56, 116], [74, 84], [176, 150], [164, 116], [146, 84]], function (a) { return star(a[0], a[1], .8, '#fffaf0'); }) + p('M110 40 64 176H156z', '#4a2a55') + o(110, 150, 34, 24, '#ffd97a', 'opacity=".45"') + p('M70 176q8-24 40-24t40 24z', '#8fc9b4') + r(80, 146, 34, 18, '#fffaf0', 8) + p('M110 40Q92 110 60 176M110 40q18 70 50 136', null, '#fffaf0', 5) + p('M96 0 110 14 124 0', null, '#8a5230', 6) + each([[88, 74], [99, 86], [121, 86], [132, 74]], function (a, i) { return o(a[0], a[1], 5, 5, BULBS[i], 'class="glow"'); })],
    records: [170, 170, shade(170, 170, 70) + p('M30 118 22 164M140 118l8 46', null, '#6b3a1f', 8) + r(12, 78, 146, 48, '#a4633b', 6) + r(20, 88, 60, 30, '#5e3520', 3) + each([0, 1, 2, 3, 4, 5], function (i) { return r(24 + i * 9, 90, 7, 26, BULBS[i % 5]); }) + r(88, 88, 62, 30, '#8a5230', 3) + o(119, 103, 10, 10, '#5e3520') + r(28, 62, 114, 18, '#e2576b', 5) + o(76, 60, 42, 10, '#1d1530') + o(76, 59, 14, 4, '#ffd23f') + p('M128 60V46L96 54', null, '#dfe7f5', 5) + p('M44 34v-20l18-4v18', null, '#ffd97a', 4, 'class="steam"') + o(39, 35, 6, 5, '#ffd97a', 'class="steam"') + o(57, 30, 6, 5, '#ffd97a', 'class="steam"')],
    cattree: [150, 234, shade(150, 234, 60) + r(18, 210, 114, 18, '#c9a37a', 8) + r(38, 60, 14, 152, '#e8d2a8') + r(98, 110, 14, 102, '#e8d2a8') + p('M38 80h14M38 96h14M38 112h14M38 128h14M38 144h14M38 160h14M38 176h14M98 126h14M98 142h14M98 158h14M98 174h14', null, '#c9a37a', 3) + r(10, 54, 72, 14, '#8fc9b4', 7) + r(74, 104, 64, 14, '#8fc9b4', 7) + r(56, 160, 74, 52, '#a9d8c8', 12) + o(93, 188, 19, 19, '#3a2a4a') + p('M16 54q-4-30 20-32 28-4 40 14 6 12-2 18z', '#f0964a') + p('M20 28 18 12l14 10M36 22l12-10 2 16', '#f0964a', '#f0964a', 3) + p('M26 36q4 4 8 0M40 36q4 4 8 0M34 43l3 2 3-2', null, '#5a2f10', 2.500) + p('M52 26q4 8 0 16M62 30q4 8 0 14', null, '#c9702a', 4) + p('M74 52q16 2 14 22', null, '#f0964a', 8) + p('M126 118v18', null, '#fff', 2) + o(126, 142, 7, 7, '#e2576b')],
    piano: [220, 200, shade(220, 200, 98) + r(12, 18, 196, 176, '#7a3f2a', 6) + r(6, 10, 208, 14, '#96523a', 4) + r(24, 34, 172, 54, '#65311f', 4) + r(76, 40, 68, 44, '#fff8e6', 2) + p('M84 52h52M84 60h52M84 68h40', null, '#8a7a9a', 2) + r(4, 96, 212, 30, '#96523a', 4) + r(14, 98, 192, 20, '#fffdf7', 2) + each([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], function (i) { return r(27 + i * 14, 98, 1.500, 20, '#b9b0c8') + (i % 7 === 2 || i % 7 === 6 ? '' : r(24 + i * 14, 98, 8, 12, '#2b2038')); }) + r(16, 126, 14, 66, '#65311f') + r(190, 126, 14, 66, '#65311f') + r(98, 180, 24, 7, '#ffd23f', 3) + candle(36, 10, 0) + r(176, -10, 22, 20, '#5cc8e8', 4) + o(187, -14, 13, 9, '#ff9db0') + r(64, 156, 92, 14, '#e2576b', 6) + r(72, 170, 8, 26, '#4a2418') + r(140, 170, 8, 26, '#4a2418')],
    hammock: [250, 176, shade(250, 176, 112) + p('M34 170V34M216 170V34M12 170h46M192 170h46', null, '#8a5230', 11) + o(34, 28, 8, 8, '#c98d14') + o(216, 28, 8, 8, '#c98d14') + p('M34 48Q125 96 216 48', null, '#f3e3cf', 4) + g('rotate(20 82 82)', r(58, 62, 52, 26, '#ff9db0', 11)) + p('M50 58Q58 134 125 136T200 58Q180 104 125 106 70 104 50 58z', '#5cb8c8') + p('M62 82Q80 122 125 122T188 82', null, '#ffd98a', 6) + p('M128 105q34-4 56-28l10 6q-10 40-46 50-16 2-20-28z', '#f3e3cf') + p('M140 106l10 24M158 98l12 22M174 88l10 16', null, '#e2576b', 5) + p('M70 118v14M90 130v14M110 135v14M140 135v14M160 130v14M180 118v14', null, '#ffd98a', 3)],
    hottub: [250, 160, shade(250, 160, 112) + steam(70, 52) + steam(126, 44) + steam(184, 52) + o(125, 74, 114, 26, '#6b3a1f') + o(125, 74, 102, 20, '#4fc3dc') + each([[60, 72, 8], [82, 82, 6], [150, 80, 9], [178, 70, 7], [120, 66, 6], [196, 78, 6]], function (a) { return o(a[0], a[1], a[2], a[2] * .6, '#e6fbff'); }) + g('translate(112 74)', p('M-18 0q-4-14 10-14 0-14 12-14 12 2 10 14 4 14-10 14z', '#ffd23f') + o(6, -17, 2, 2.500, '#2b2038') + p('M13-16l10 3-9 4z', '#ff8a3d')) + p('M11 78q6 74 26 76h176q20-2 26-76-40 24-114 24T11 78z', '#b57247') + p('M46 96l8 56M84 102l4 52M125 103v52M166 102l-4 52M204 96l-8 56', null, '#8a5230', 4) + p('M18 118q107 34 214 0', null, '#dfe7f5', 6)]
  });

  // ---------- on the windowsill, 200 wide, standing at y = 0 ----------
  var SILLS = {
    none: function () { return ''; },
    candles: function () { return candle(70, 0, 26) + candle(98, 0, 40, '#f3b6c4') + candle(126, 0, 20) + r(56, -5, 84, 6, '#c98d14', 3); },
    cacti: function () { return each([[56, '#e8804a'], [100, '#5cc8e8'], [146, '#ffd23f']], function (a) { return p('M' + (a[0] - 15) + '-20h30l-5 20h-20z', a[1]); }) + r(47, -58, 18, 40, '#3f9a55', 9) + p('M66-34q12 2 11-14', null, '#3f9a55', 8) + o(100, -32, 16, 15, '#58b368') + o(100, -48, 6, 5, '#ff8fb1') + p('M146-20q-22-16-16-36 12 8 16 22 2-20 14-30 10 24-14 44z', '#2f9a7a'); },
    books: function () { return r(36, -14, 72, 14, '#e2576b', 2) + r(42, -26, 62, 12, '#3b72e0', 2) + r(38, -38, 58, 12, '#ffd23f', 2) + r(42, -11, 60, 3, '#fff', 0, 'opacity=".6"') + r(48, -23, 50, 3, '#fff', 0, 'opacity=".6"') + mug(140, 0, '#8fc9b4') + steam(140, -28); },
    radio: function () { return r(48, -52, 104, 52, '#c8574f', 10) + r(56, -44, 48, 36, '#f3e3cf', 6) + p('M62-36h36M62-27h36M62-18h36', null, '#b59a78', 3) + o(128, -30, 13, 13, '#ffe27a') + p('M128-30l6-8', null, '#5a2a2a', 3) + o(120, -8, 4, 4, '#fff') + o(136, -8, 4, 4, '#fff') + p('M138-52l22-34', null, '#b9b0c8', 3); },
    cat: function () { return p('M40 0Q36-40 84-42 146-44 156-14 158 0 140 0z', '#8a8fa8') + '<g class="breath">' + p('M60-38q20-12 50-6', null, '#6d718c', 5) + '</g>' + o(58, -20, 25, 20, '#9aa0ba') + p('M38-30 38-50 54-38zM64-40l14-10 2 20z', '#9aa0ba') + p('M44-20q5 5 10 0M62-20q5 5 10 0M56-12l3 2 3-2', null, '#3a3a55', 2.500) + p('M146-8q14 12-6 22', null, '#8a8fa8', 10) + p('M100-42q5 8 0 16M118-40q5 8 0 14', null, '#6d718c', 5); },
    globe: function () { return o(100, -44, 38, 38, '#cdeefb') + '<clipPath id="rm-globe"><circle cx="100" cy="-44" r="36"/></clipPath><g clip-path="url(#rm-globe)">' + r(60, -90, 80, 90, '#8fc4ea') + o(100, -8, 46, 20, '#fff') + fir(82, -24, .55, '#2f9a55') + r(98, -38, 26, 20, '#c8574f') + p('M94-36l17-16 17 16z', '#fff') + r(107, -30, 8, 12, '#ffe27a') + '<g class="fall slow">' + each([[70, -70], [90, -56], [116, -66], [128, -44], [76, -40], [106, -76]], function (a) { return o(a[0], a[1], 2.500, 2.500, '#fff'); }) + '</g></g>' + p('M88-74q-14 8-16 22', null, '#fff', 5, 'opacity=".8"') + p('M68-14h64l8 14H60z', '#7a4426') + star(100, -6, .5, '#ffd23f'); }
  };

  // ---------- the low table on the rug, 230 x 116, the bottom is on the floor. The top is at y = 60 ----------
  function desk(art) { return shade(230, 116, 92) + p('M36 66 28 108M194 66l8 42', null, '#7a4426', 10) + r(8, 58, 214, 14, '#a4633b', 7) + r(8, 58, 214, 5, '#c98750', 5) + art; }
  var TABLES = {
    none: function () { return ''; },
    tea: function () { return desk(o(92, 36, 26, 22, '#f3a6b8') + p('M116 38q18 0 18-18M66 28q-18 0-14 18 4 10 18 6', null, '#f3a6b8', 7) + o(92, 14, 10, 4, '#e2576b') + o(92, 9, 4, 4, '#e2576b') + heart(92, 38, .9, '#fff') + mug(160, 58, '#8fc9b4') + steam(160, 28) + o(200, 56, 20, 4, '#fff') + o(194, 50, 9, 5, '#c98750') + o(206, 50, 9, 5, '#b57247') + o(200, 43, 9, 5, '#d9a066')); },
    cocoa: function () { return desk(each([[66, '#e2576b'], [164, '#3b72e0']], function (a) { return p('M' + (a[0] + 20) + ' 28q20 0 14 16-4 8-14 6', null, a[1], 6) + r(a[0] - 22, 22, 44, 36, a[1], 7) + o(a[0], 22, 21, 6, '#5a2f1a') + o(a[0] - 7, 18, 8, 6, '#fff') + o(a[0] + 7, 17, 8, 6, '#ffe3ec') + star(a[0], 41, .9, '#fff') + steam(a[0], 6); }) + p('M108 58V38h12v20', '#e8b93f') + each([[108, 34], [120, 34], [114, 24]], function (a) { return r(a[0] - 6, a[1] - 6, 12, 11, '#fff', 4); })); },
    puzzle: function () { return desk(p('M30 40h92l8 18H22z', '#8fd0e8') + p('M30 40h40l-4 18H22z', '#8be06a') + p('M76 40l-2 18M104 40l4 18M27 49h100', null, '#3a6a8a', 2) + p('M122 46h10v8h-6z', '#fff') + each([[148, 52, '#8fd0e8'], [166, 54, '#ffd23f'], [142, 40, '#8be06a']], function (a) { return g('rotate(' + a[0] + ' ' + a[0] + ' ' + a[1] + ')', r(a[0] - 6, a[1] - 5, 12, 9, a[2], 2)); }) + r(176, 26, 36, 32, '#e2576b', 3) + r(180, 30, 28, 24, '#8fd0e8') + o(194, 42, 8, 8, '#ffe27a')); },
    cake: function () { return desk(o(115, 56, 62, 5, '#dfe7f5') + r(68, 26, 94, 30, '#f7c9d6', 6) + p('M68 34V26q0-8 8-8h78q8 0 8 8v8q-8 10-16 0-8 10-16 0-8 10-16 0-8 10-16 0-8 10-16 0-8 8-14 0z', '#fff8f0') + each([80, 98, 116, 134, 152], function (x, i) { return r(x - 3, 0, 6, 18, BULBS[i], 2) + p('M' + x + '-14q6 7 0 13-6-6 0-13z', '#ffb52e', null, 0, 'class="flame"'); }) + r(20, 38, 26, 20, '#5cc8e8', 3) + p('M33 38v20M20 47h26M33 38q-12-12-12-2M33 38q12-12 12-2', null, '#fff', 3)); },
    pizza: function () { return desk(o(100, 48, 78, 14, '#d9a066') + o(100, 45, 70, 11, '#ffd23f') + each([[60, 44], [84, 40], [92, 50], [118, 41], [128, 49], [146, 44]], function (a) { return o(a[0], a[1], 8, 4, '#d9342f'); }) + p('M100 45 60 53M100 45l30-9M100 45l34 9M100 45 72 36', null, '#e0a92a', 2.500) + p('M76 46l5-2M108 48l5 2M136 42l4 2', null, '#3f9a55', 4) + steam(90, 26) + steam(118, 26) + r(188, 18, 20, 40, '#5a2f1a', 5) + r(188, 30, 20, 14, '#e2576b')); },
    game: function () { return desk(p('M46 34h110l12 24H34z', '#fff8e6') + p('M52 37h98l8 17H44z', '#8fc9b4') + each([[56, 40, 0], [74, 40, 1], [92, 40, 2], [110, 40, 3], [128, 40, 4], [146, 44, 0], [150, 51, 1], [130, 51, 2], [110, 51, 3], [90, 51, 4], [70, 51, 0], [52, 51, 1]], function (a) { return o(a[0], a[1], 7, 3, BULBS[a[2]]); }) + each([[74, 38, '#e2405a'], [130, 48, '#3b72e0'], [100, 48, '#7a4fc0']], function (a) { return p('M' + (a[0] - 7) + ' ' + a[1] + 'l7-20 7 20z', a[2]) + o(a[0], a[1] - 20, 5, 5, a[2]); }) + g('rotate(12 190 48)', r(180, 38, 20, 20, '#fff', 4) + o(186, 44, 2.500, 2.500, '#2b2038') + o(194, 52, 2.500, 2.500, '#2b2038') + o(190, 48, 2.500, 2.500, '#2b2038'))); },
    feast: function () { return desk(o(115, 56, 70, 6, '#e8b93f') + p('M70 54q-4-34 40-36 46 0 48 34z', '#c9702a') + p('M84 34q14-12 34-10', null, '#e8a05a', 6) + p('M156 40l20-14', null, '#c9702a', 11) + o(178, 24, 8, 7, '#fff8e6') + each([[62, 52, '#8be06a'], [76, 55, '#e2405a'], [150, 55, '#ffd23f'], [166, 53, '#7a4fc0']], function (a) { return o(a[0], a[1], 8, 7, a[2]); }) + p('M20 58V46M14 46h12M14 46q-4-22-2-26h16q2 4-2 26z', '#ffcf3d', '#c98d14', 2) + candle(204, 58, 28) + candle(40, 58, 16)); }
  };

  // ---------- curtains round the window (332 x 246, see windowArt) ----------
  function drapes(main, dark, tie, extra) {
    var side = p('M-20-2H92Q86 74 28 138-2 150-4 170L6 262H-26Q-20 130-20-2z', main) + p('M4 0Q6 90-8 140M36 0Q32 80 2 132M66 0Q54 78 14 134M-12 170l4 90', null, dark, 5) + (extra || '') + r(-24, 138, 36, 13, tie, 6);
    return g('translate(0 0)', side) + g('translate(332 0) scale(-1 1)', side) + r(-34, -9, 400, 9, '#8a5230', 4) + o(-36, -5, 9, 9, '#c98d14') + o(368, -5, 9, 9, '#c98d14');
  }
  var CURTAINS = {
    none: function () { return ''; },
    linen: function () { return drapes('#fff3dc', '#e3cda6', '#f08aa4'); },
    checks: function () { return drapes('#f7e6d8', '#e2576b', '#c42c46', p('M-20 24H88M-20 56H76M-20 88H58M-20 118H36M-16 200H0M-14 232H4', null, '#e2576b', 5, 'opacity=".7"')); },
    velvet: function () { return drapes('#a8234a', '#7a1433', '#ffd23f'); },
    leaves: function () { return drapes('#5c9a78', '#3f7a5a', '#f3e3cf', each([[10, 30], [48, 22], [30, 66], [-6, 96], [62, 60], [-12, 210]], function (a) { return o(a[0], a[1], 9, 5, '#cfe8b8', 'transform="rotate(-35 ' + a[0] + ' ' + a[1] + ')"'); })); },
    stars: function () { return drapes('#2f2a6b', '#211c50', '#ffe27a', each([[8, 28, .8], [48, 20, 1], [28, 62, .7], [-8, 94, .8], [66, 54, .6], [-12, 214, .8]], function (a) { return star(a[0], a[1], a[2], '#ffe27a'); })); }
  };

  // ---------- the weather outside, over the view, 300 x 210. What falls is drawn twice, so it can go round ----------
  function falls(cls, art) { return '<g class="fall ' + cls + '">' + art + g('translate(0 -210)', art) + '</g>'; }
  function drops(n, f) { return each(Array.apply(null, Array(n)).map(function (x, i) { return i; }), function (i) { return f((i * 83 + 17) % 300, (i * 47 + 9) % 200, i); }); }
  var WEATHER = {
    clear: function () { return ''; },
    rain: function () { return r(0, 0, 300, 210, '#2a3a6a', 0, 'opacity=".3"') + falls('quick', drops(34, function (x, y) { return p('M' + x + ' ' + y + 'l-3 16', null, '#d5ecff', 2.500, 'opacity=".8"'); })) + drops(9, function (x, y) { return o(x, y, 3.500, 4.500, '#e6f6ff', 'opacity=".75"'); }); },
    snow: function () { return falls('', drops(30, function (x, y, i) { return o(x, y, 2.500 + i % 3, 2.500 + i % 3, '#fff', 'opacity=".9"'); })) + p('M0 210V196Q40 186 80 196T160 194 240 196 300 190V210z', '#fff'); },
    leaves: function () { return falls('', drops(16, function (x, y, i) { return p('M-9 0Q0-9 9 0 0 9-9 0z', ['#e8743a', '#ffb52e', '#c8574f'][i % 3], null, 0, 'transform="translate(' + x + ' ' + y + ') rotate(' + i * 47 + ')"'); })); },
    petals: function () { return falls('slow', drops(22, function (x, y, i) { return o(x, y, 6, 3.500, i % 2 ? '#ffc4dc' : '#ff9dc2', 'transform="rotate(' + i * 40 + ' ' + x + ' ' + y + ')"'); })) + p('M300 0Q240 6 196 34M258 8q-6 20-26 30', null, '#7a4a3a', 6) + each([[200, 34], [220, 22], [242, 12], [234, 36], [264, 6], [284, 12], [250, 26]], function (a) { return o(a[0], a[1], 11, 9, '#ffb3d1') + o(a[0], a[1], 3, 3, '#e2576b'); }); },
    rainbow: function () { return '<g opacity=".7">' + each(['#ff5a6e', '#ff9a3d', '#ffe04a', '#6fdc7a', '#5cb8f0', '#a97af0'], function (c, i) { return p('M' + (10 + i * 9) + ' 214A' + (140 - i * 9) + ' ' + (150 - i * 9) + ' 0 0 1 ' + (290 - i * 9) + ' 214', null, c, 9); }) + '</g>'; },
    shooting: function () { return r(0, 0, 300, 210, '#0c0a34', 0, 'opacity=".45"') + dots(26, '#fff', 1.500) + each([[60, 30, ''], [170, 60, ' b'], [230, 24, ' c']], function (a) { return '<g class="shoot' + a[2] + '">' + p('M' + a[0] + ' ' + a[1] + 'l46-22', null, '#fff6c9', 3, 'opacity=".7"') + star(a[0], a[1], .7, '#ffe27a') + '</g>'; }); }
  };

  // ---------- the light in the room ----------
  // hour: what time it looks like through the window. dim: [colour, how much] over the wall and the floor, behind everything.
  // edge: the same in the corners, in front of everything. beam: light through the window.
  var MOODS = {
    auto: {}, sunny: { hour: 12, beam: ['#fffbe0', .2] },
    candle: { hour: 21, dim: ['#3a1408', .4], edge: ['#2a0d12', .5], warm: ['#ffb347', .2] },
    golden: { hour: 18, dim: ['#ff7a2a', .2], edge: ['#a83a1a', .28], warm: ['#ffc45a', .16], beam: ['#ffd27a', .3] },
    moon: { hour: 23, dim: ['#101a5a', .42], edge: ['#080c34', .5], beam: ['#c9dcff', .2] },
    fireflies: { hour: 22, dim: ['#06281e', .42], edge: ['#04160f', .5], flies: '#e9ff7a' },
    aurora: { hour: 23, dim: ['#0a1440', .5], edge: ['#050a28', .45], sky: 1 }
  };
  function hourOf(room, hour) { var m = MOODS[room.mood].hour; return m === undefined ? hour : m; }
  // Over the wall, behind the lights and everything else.
  function dusk(room, w, h, hour) {
    var m = MOODS[room.mood], d = m.dim || (room.mood === 'auto' && evening(hour) ? ['#160a46', .34] : null);
    return d ? r(0, 0, w, h, d[0], 0, 'opacity="' + d[1] + '"') : '';
  }
  // The northern lights over the wall: three bands, w wide and 440 high. They and the fireflies move, so the page keeps
  // each in its own layer: then a phone doesn't paint the whole room again and again.
  function bands(room, w, id) {
    return !MOODS[room.mood].sky ? [] : [['#5cf0b0', 60, 0], ['#5cb8f0', 120, 1], ['#c78bff', 30, 2]].map(function (a, i) {
      var top = '', low = '', x, y; for (x = 0; x <= w + 40; x += 40) { y = a[1] + 34 * Math.sin(x / 130 + i * 2) + 16 * Math.sin(x / 47 + i); top += (x ? 'L' : 'M') + x + ' ' + y.toFixed(0); low = 'L' + x + ' ' + (y + 230).toFixed(0) + low; }
      return '<linearGradient id="' + id + 'a' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a[0] + '" stop-opacity=".1"/><stop offset=".35" stop-color="' + a[0] + '" stop-opacity=".5"/><stop offset="1" stop-color="' + a[0] + '" stop-opacity="0"/></linearGradient>' + p(top + low + 'z', 'url(#' + id + 'a' + i + ')');
    });
  }
  // In front of everything. mid: the middle of the window, wall: where the floor begins.
  function light(room, w, h, wall, mid, id) {
    var m = MOODS[room.mood], s = '', grad = function (k, c, a, b) { return '<radialGradient id="' + id + k + '" gradientUnits="userSpaceOnUse" cx="' + mid + '" cy="' + (wall - 40) + '" r="900"><stop offset="0" stop-color="' + c + '" stop-opacity="' + a + '"/><stop offset=".3" stop-color="' + c + '" stop-opacity="' + (a ? a * .5 : 0) + '"/><stop offset="1" stop-color="' + c + '" stop-opacity="' + b + '"/></radialGradient>' + r(0, 0, w, h, 'url(#' + id + k + ')'); };
    if (m.edge) s += grad('e', m.edge[0], 0, m.edge[1]);
    if (m.warm) s += grad('w', m.warm[0], m.warm[1], 0);
    if (m.beam) s += '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + m.beam[0] + '" stop-opacity="' + m.beam[1] + '"/><stop offset="1" stop-color="' + m.beam[0] + '" stop-opacity=".04"/></linearGradient>' + p('M' + (mid - 140) + ' ' + (wall - 396) + 'H' + (mid + 140) + 'L' + (mid + 400) + ' ' + h + 'H' + (mid - 60) + 'z', 'url(#' + id + 'b)');
    return s;
  }

  // Where the fireflies are, each 26 x 26.
  function flies(room, w, h) { var out = []; if (MOODS[room.mood].flies) for (var i = 0; i < 26; i++) out.push([(i * 197 + 60) % w, 90 + (i * 131) % (h - 160)]); return out; }
  function fly() { return o(13, 13, 13, 13, MOODS.fireflies.flies, 'opacity=".25"') + o(13, 13, 4.500, 4.500, MOODS.fireflies.flies); }
  // All of it in one still picture.
  function glimmer(room, w, h) { return each(flies(room, w, h), function (f) { return g('translate(' + (f[0] - 13) + ' ' + (f[1] - 13) + ')', fly()); }); }

  // ---------- everything there is to choose ----------
  // need: [what (NEED), how many]. The views that cost points cost the same as the look they belong to (shared/settings.js).
  var POSTERS = ['fireworks', 'lighthouse', 'balloons', 'treehouse', 'skywhale', 'train', 'robotgarden', 'moonarcade'];
  var ITEMS = [
    ['poster', 'none', 'Nothing'],
    ['wall', 'stripes', 'Pink stripes'], ['wall', 'sky', 'Blue diamonds'], ['wall', 'bricks', 'Bricks', 'games', 3], ['wall', 'dots', 'Mint dots', 'points', 10],
    ['wall', 'stars', 'Night stars', 'points', 50], ['wall', 'neon', 'Neon grid', 'points', 100], ['wall', 'jungle', 'Jungle', 'points', 200], ['wall', 'gold', 'Royal gold', 'points', 500],
    ['wall', 'flowers', 'Little flowers'], ['wall', 'cabin', 'Wooden cabin', 'points', 40], ['wall', 'knit', 'Knitted', 'points', 130],
    ['floor', 'wood', 'Wood'], ['floor', 'checker', 'Diner'], ['floor', 'arcade', 'Arcade carpet', 'games', 5], ['floor', 'carpet', 'Purple carpet', 'points', 25], ['floor', 'grass', 'Meadow', 'badges', 10], ['floor', 'lava', 'The floor is lava', 'points', 300],
    ['lights', 'bulbs', 'Party bulbs'], ['lights', 'flags', 'Flags'], ['lights', 'lanterns', 'Lanterns', 'days', 3], ['lights', 'disco', 'Disco ball', 'points', 75], ['lights', 'crystal', 'Chandelier', 'titles', 1],
    ['rug', 'round', 'Round rug'], ['rug', 'stripes', 'Striped rug'], ['rug', 'heart', 'Heart rug', 'fav', 3], ['rug', 'monster', 'Monster rug', 'pets', 1], ['rug', 'galaxy', 'Galaxy rug', 'points', 150],
    ['rug', 'sheep', 'Fluffy rug'], ['rug', 'patch', 'Patchwork rug', 'points', 35],
    ['view', 'town', 'Town'], ['view', 'space', 'Space'], ['view', 'winter', 'Winter night', 'points', 200], ['view', 'sea', 'Underwater', 'points', 400], ['view', 'forest', 'Magic forest', 'points', 750], ['view', 'retro', 'Retro sunset', 'points', 1000], ['view', 'dragon', 'Dragon land', 'points', 2000],
    ['thing', 'sofa', 'Sofa'], ['thing', 'plant', 'Big plant'], ['thing', 'beanbag', 'Beanbag', 'games', 3], ['thing', 'lamp', 'Floor lamp', 'games', 8], ['thing', 'popcorn', 'Popcorn machine', 'points', 25],
    ['thing', 'gumball', 'Gumball machine', 'badges', 5], ['thing', 'telescope', 'Telescope', 'days', 5], ['thing', 'jukebox', 'Jukebox', 'mins', 60], ['thing', 'claw', 'Claw machine', 'pets', 1], ['thing', 'xmastree', 'Christmas tree', 'xmas', 1],
    ['thing', 'aquarium', 'Aquarium', 'badges', 20], ['thing', 'rocket', 'Rocket', 'games', 20], ['thing', 'den', 'Monster house', 'pets', 3], ['thing', 'throne', 'Throne', 'firsts', 1], ['thing', 'statue', 'Giant cup', 'cups', 1], ['thing', 'battle', 'Battle trophy', 'battles', 1], ['thing', 'egg', 'Dragon egg', 'points', 500],
    ['thing', 'fireplace', 'Fireplace'], ['thing', 'armchair', 'Reading chair'], ['thing', 'bookcase', 'Bookcase', 'points', 15], ['thing', 'fort', 'Blanket fort', 'points', 60], ['thing', 'records', 'Record player', 'mins', 120], ['thing', 'cattree', 'Cat tree', 'pets', 2], ['thing', 'piano', 'Piano', 'points', 125], ['thing', 'hammock', 'Hammock', 'points', 250], ['thing', 'hottub', 'Hot tub', 'points', 400],
    ['mood', 'auto', 'Like outside'], ['mood', 'sunny', 'Sunny day'], ['mood', 'candle', 'Candlelight'], ['mood', 'golden', 'Golden hour', 'points', 30], ['mood', 'moon', 'Moonlight', 'points', 100], ['mood', 'fireflies', 'Fireflies', 'points', 300], ['mood', 'aurora', 'Northern lights', 'points', 600],
    ['weather', 'clear', 'Clear'], ['weather', 'rain', 'Rain'], ['weather', 'snow', 'Snow', 'days', 2], ['weather', 'leaves', 'Autumn leaves', 'points', 20], ['weather', 'petals', 'Cherry petals', 'points', 80], ['weather', 'rainbow', 'Rainbow', 'points', 150], ['weather', 'shooting', 'Shooting stars', 'points', 350],
    ['curtains', 'none', 'No curtains'], ['curtains', 'linen', 'Linen'], ['curtains', 'checks', 'Red checks', 'days', 4], ['curtains', 'velvet', 'Velvet', 'points', 60], ['curtains', 'leaves', 'Leaves', 'points', 110], ['curtains', 'stars', 'Starry night', 'points', 225],
    ['sill', 'none', 'Nothing'], ['sill', 'candles', 'Candles'], ['sill', 'cacti', 'Little cacti'], ['sill', 'books', 'Books and tea', 'games', 4], ['sill', 'cat', 'Sleeping cat', 'points', 20], ['sill', 'radio', 'Old radio', 'mins', 30], ['sill', 'globe', 'Snow globe', 'points', 90],
    ['table', 'none', 'No table'], ['table', 'tea', 'Tea and cookies'], ['table', 'cocoa', 'Hot chocolate'], ['table', 'puzzle', 'Jigsaw puzzle', 'games', 6], ['table', 'cake', 'Birthday cake', 'badges', 3], ['table', 'pizza', 'Pizza night', 'points', 45], ['table', 'game', 'Board game', 'games', 12], ['table', 'feast', 'Royal feast', 'points', 350],
    ['pets', 'walk', 'Explore'], ['pets', 'nap', 'Take a nap'], ['pets', 'tea', 'Sit on cushions', 'points', 25], ['pets', 'dance', 'Dance party', 'points', 75],
    ['sound', 'none', 'Quiet'], ['sound', 'fire', 'Crackling fire'], ['sound', 'rain', 'Rain on the window'], ['sound', 'purr', 'Purring', 'pets', 1], ['sound', 'waves', 'Waves', 'points', 50], ['sound', 'box', 'Music box', 'points', 100], ['sound', 'night', 'Summer night', 'points', 200]
  ].concat(POSTERS.map(function (id) { return ['poster', id, 'Poster', 'p_' + id, 1]; }), GARDEN.ITEMS, LOFT.ITEMS, GIFTS.ITEMS, ASKS.ITEMS, POSTERS.map(function (id) { return ['hang', id, 'Poster', 'p_' + id, 1]; })).map(function (a) { return { slot: a[0], id: a[1], key: a[0] + '.' + a[1], name: a[2], need: a[3] ? [a[3], a[4]] : null }; });
  var NEED = {
    points: function (n) { return 'Get ' + n + ' Hall of Fame points'; }, games: function (n) { return 'Play ' + n + ' different games'; },
    badges: function (n) { return 'Win ' + n + ' badges'; }, days: function (n) { return 'Play on ' + n + ' different days'; },
    mins: function (n) { return 'Play for ' + n + ' minutes'; }, fav: function (n) { return 'Play the same game on ' + n + ' different days'; },
    pets: function (n) { return n === 1 ? 'Win a creature of the week' : 'Win ' + n + ' creatures of the week'; }, xmas: function () { return 'Play on Christmas Eve or Christmas Day'; },
    firsts: function () { return 'Be number one in the world in a game'; }, cups: function () { return 'Win a weekly cup'; }, battles: function () { return 'Win a squad battle'; }, titles: function () { return 'Hold a title, such as Puzzler of the Arcade'; }
  };
  // Is it one of the pictures everyone uncovers together?
  function picture_(i) { return !!i.need && /^p_/.test(i.need[0]); }
  ITEMS.forEach(function (i) { if (picture_(i)) NEED[i.need[0]] = function () { return 'Help uncover this picture in the arcade'; }; });
  GIFTS.ITEMS.forEach(function (a) { NEED[a[3]] = function () { return 'A friend can give you this as a present'; }; });
  NEED.invited = function (n) { return n === 1 ? 'Invite a friend who then plays on 3 different days' : 'Invite ' + n + ' friends who then play on 3 different days'; };
  NEED.welcomed = function () { return 'Come here with a friend\u2019s invitation and play on 3 different days'; };
  Object.assign(THINGS, GIFTS.THINGS, ASKS.THINGS);
  // New ones go last, a link has them in this order: from before 26 Dec 2026 without a poster, before 27 Dec without mood and on.
  // What a room has until the player chooses (FIRST) is also what older rooms got.
  var SLOTS = ['wall', 'floor', 'lights', 'rug', 'view', 'poster', 'mood', 'weather', 'curtains', 'sill', 'table', 'pets', 'sound'], FIRST = { mood: 'auto', weather: 'clear', curtains: 'linen', sill: 'candles', table: 'tea', pets: 'walk', sound: 'none', poster: 'none', wall: 'stripes', floor: 'wood', lights: 'bulbs', rug: 'round', view: 'town', spots: ['', 'plant', 'sofa', '', ''] };
  Object.assign(FIRST, GARDEN.FIRST, LOFT.FIRST);
  function item(slot, id) { return ITEMS.filter(function (i) { return i.slot === slot && i.id === id; })[0] || null; }

  function folders(list) { return (Array.isArray(list) ? list : []).filter(function (f, i, a) { return FOLDER.test(f) && a.indexOf(f) === i; }).slice(0, MACHINES); }

  // Whatever was saved or came in a link, made whole.
  function clean(s) {
    s = s && typeof s === 'object' ? s : {};
    var out = {}, used = {};
    var keys = function (list) { return (Array.isArray(list) ? list : []).filter(function (k, i, a) { return ITEMS.some(function (x) { return x.key === k; }) && a.indexOf(k) === i; }); };
    SLOTS.concat(GARDEN.SLOTS).forEach(function (k) { out[k] = item(k, s[k]) ? s[k] : FIRST[k]; });
    LOFT.SLOTS.forEach(function (k) { out[k] = item(LOFT.OF[k], s[k]) ? s[k] : FIRST[k]; });
    [['spots', 'thing', SPOTS], ['g_spots', 'g_thing', SPOTS], ['l_spots', 'thing', LOFT.PLACES], ['l_hangs', 'hang', LOFT.HOOKS]].forEach(function (k) {
      used = {};
      out[k[0]] = (Array.isArray(s[k[0]]) ? s[k[0]] : FIRST[k[0]]).slice(0, k[2]).map(function (id) { var ok = item(k[1], id) && !used[id]; used[id] = 1; return ok ? id : ''; });
      while (out[k[0]].length < k[2]) out[k[0]].push('');
    });
    if (out.poster !== 'none') out.l_hangs = out.l_hangs.map(function (id) { return id === out.poster ? '' : id; }); // on one floor only
    out.hung = WALL.clean(s.hung);
    out.up = [1, 2, 3].indexOf(s.up) >= 0 ? s.up : 0; // the stairs, see loftOpen in cabin.html
    out.gate = s.gate === 1 ? 1 : 0;
    out.games = Array.isArray(s.games) ? folders(s.games) : null;
    out.tome = s.tome > 0 && s.tome < 100 ? Math.floor(s.tome) : 0; // pages in the strategy book when it was last read, 0: not found yet
    out.door = [1, 2, 3].indexOf(s.door) >= 0 ? s.door : 0;
    out.auto = folders(s.auto); out.have = keys(s.have); out.seen = keys(s.seen);
    return out;
  }
  // facts: { points, games, badges, ... } the keys of NEED. What is won once stays, also when points go down.
  function unlock(room, facts) {
    return ITEMS.filter(function (i) { return room.have.indexOf(i.key) >= 0 || !i.need || (Number(facts[i.need[0]]) || 0) >= i.need[1]; }).map(function (i) { return i.key; });
  }
  // How to get it, and how far the player is.
  function how(i, facts) {
    if (!i.need) return '';
    var n = Math.min(i.need[1], Math.floor(Number(facts[i.need[0]]) || 0));
    return NEED[i.need[0]](i.need[1]) + (i.need[1] > 1 ? ' · ' + n + ' / ' + i.need[1] : '');
  }
  // Puts a thing in a place. When it already stands somewhere else, the two change places.
  function place(spots, at, id) {
    var out = spots.slice(), was = id ? out.indexOf(id) : -1;
    if (was >= 0) out[was] = out[at];
    out[at] = id;
    return out;
  }
  // The machines, when the player has not chosen: the games of their own arcade, then the hearts, then the ones played last.
  function machines(room, hall, favs, last, can) {
    var out = [];
    (room.games || [].concat(hall, favs, last)).forEach(function (f) { if (f && out.indexOf(f) < 0 && (!can || can(f))) out.push(f); });
    return out.slice(0, MACHINES);
  }

  // The room's part of a link to a friend; the trophies come from shared/shelflink.js. list: [{ folder, place }]
  // badges: { folder: [badge, ...] } those won. Where the trophies hang is read by the page (WALL.unpack), which knows what was won.
  function pack(room, list, badges) {
    return 'rm=' + SLOTS.map(function (k) { return room[k]; }).join('.') + '&sp=' + room.spots.join('.') + '&gm=' + list.map(function (m) { return m.folder + '.' + (m.place || 0); }).join('~') +
      '&lf=' + LOFT.SLOTS.map(function (k) { return room[k]; }).join('.') + '&lt=' + room.l_spots.join('.') + '&lh=' + room.l_hangs.join('.') + WALL.pack(room.hung, badges) +
      (room.gate ? '&gd=' + GARDEN.SLOTS.map(function (k) { return room[k]; }).join('.') + '&gt=' + room.g_spots.join('.') : ''); // only a garden that has opened
  }
  // null when it is not a link to a room.
  function unpack(text) {
    var q = {}, s = {};
    String(text || '').replace(/^.*#/, '').split('&').forEach(function (x) { var i = x.indexOf('='); if (i > 0) q[x.slice(0, i)] = x.slice(i + 1); });
    if (!q.rm) return null;
    q.rm.split('.').forEach(function (id, i) { if (SLOTS[i]) s[SLOTS[i]] = id; });
    s.spots = (q.sp || '').split('.');
    if (q.gd) { s.gate = 1; q.gd.split('.').forEach(function (id, i) { if (GARDEN.SLOTS[i]) s[GARDEN.SLOTS[i]] = id; }); s.g_spots = (q.gt || '').split('.'); }
    // A link from before 28 Dec 2026 has no upstairs: it looks as it does before anyone has changed it.
    if (q.lf) { q.lf.split('.').forEach(function (id, i) { if (LOFT.SLOTS[i]) s[LOFT.SLOTS[i]] = id; }); s.l_spots = (q.lt || '').split('.'); s.l_hangs = (q.lh || '').split('.'); }
    var places = {};
    s.games = (q.gm || '').split('~').map(function (x) { var a = x.split('.'); places[a[0]] = /^\d{1,6}$/.test(a[1] || '') ? Number(a[1]) : 0; return a[0]; });
    var room = clean(s);
    return { room: room, list: room.games.map(function (f) { return { folder: f, place: places[f] }; }) };
  }

  // ---------- drawing ----------
  function evening(hour) { return hour >= 20 || hour < 6; }
  function svg(w, h, art, cls) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '"' + (cls ? ' class="' + cls + '"' : '') + ' aria-hidden="true">' + art + '</svg>'; }
  function thing(id) { var t = THINGS[id]; return { w: t[0], h: t[1], svg: svg(t[0], t[1], t[2]) }; }
  function windowArt(room, hour) {
    hour = hourOf(room, hour);
    return r(0, 0, 332, 246, '#fff', 10) + r(0, 0, 332, 246, 'rgba(60,30,90,.12)', 10) + r(5, 5, 322, 232, '#fff', 8) + '<svg x="16" y="16" width="300" height="210" viewBox="0 0 300 210">' + VIEWS[room.view](hour) + WEATHER[room.weather]() + '</svg>' +
      p('M166 16v210M16 118h300', null, '#fff', 9) + p('M30 96 96 30M46 110 110 46', null, '#fff', 7, 'opacity=".25"') + r(-12, 232, 356, 18, '#fff', 6) + r(-12, 244, 356, 6, 'rgba(60,30,90,.25)', 3) + CURTAINS[room.curtains]() + g('translate(66 234)', SILLS[room.sill]());
  }
  // The room upstairs, in the words of the one below.
  function above(room) { var out = Object.assign({}, room); LOFT.SLOTS.forEach(function (k) { out[LOFT.OF[k]] = room[k]; }); return out; }
  // The round window upstairs, 260 x 260.
  function porthole(room, hour) {
    hour = hourOf(room, hour);
    return o(134, 137, 126, 126, 'rgba(20,8,40,.25)') + o(130, 130, 126, 126, '#fff') + '<clipPath id="rm-port"><circle cx="130" cy="130" r="110"/></clipPath><g clip-path="url(#rm-port)"><svg x="-27" y="20" width="314" height="220" viewBox="0 0 300 210">' + VIEWS[room.l_view](hour) + WEATHER[room.weather]() + '</svg></g>' +
      p('M130 18v224M18 130h224', null, '#fff', 8) + o(130, 130, 115, 115, 'none', 'stroke="rgba(60,30,90,.18)" stroke-width="8"');
  }
  // What hangs on the wall upstairs, a picture or one of shared/loft.js.
  function hang(id) { return LOFT.HANGS[id] ? { w: 160, h: 160, svg: svg(160, 160, LOFT.HANGS[id]) } : { w: 190, h: 136, svg: svg(210, 150, poster(id)) }; }
  // The pictures everyone uncovers together: shared/posters.js, only needed to draw one.
  function posters() { return root.Posters || require('./posters.js'); }
  // A poster in its frame, 210 x 150.
  function poster(id) {
    return r(3, 7, 210, 150, 'rgba(20,8,40,.3)', 5) + r(0, 0, 210, 150, '#c98d14', 5) + r(3, 3, 204, 144, '#ffe68a', 3) + r(8, 8, 194, 134, '#fffdf7') + '<svg x="15" y="15" width="180" height="120" viewBox="0 0 600 400">' + posters().art(id) + '</svg>';
  }
  // The wall with its lights and the floor: w wide, `wall` high and `floor` deep. In the evening only the lights are bright.
  function shell(room, w, wall, floor, id, hour) {
    var s = '<defs>' + WALLS[room.wall](id + 'w') + FLOORS[room.floor](id + 'f') + '<linearGradient id="' + id + 's" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#140a32" stop-opacity=".38"/><stop offset=".3" stop-color="#140a32" stop-opacity="0"/></linearGradient></defs>';
    s += r(0, 0, w, wall, 'url(#' + id + 'w)') + g('translate(0 ' + wall + ')', r(0, 0, w, floor, 'url(#' + id + 'f)') + r(0, 0, w, floor, 'url(#' + id + 's)'));
    s += r(0, wall - 26, w, 26, '#fff') + r(0, wall - 5, w, 5, 'rgba(50,20,80,.25)') + r(0, 0, w, 12, '#fff') + r(0, 12, w, 4, 'rgba(50,20,80,.2)');
    s += dusk(room, w, wall + floor, hour);
    for (var x = 0; x < w; x += 400) s += g('translate(' + x + ' 14)', LIGHTS[room.lights]());
    return s;
  }
  var NONE = svg(120, 90, p('M42 27 78 63M78 27 42 63', null, '#8d63d3', 9));
  function g_(box, art) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + box + '" aria-hidden="true">' + art + '</svg>'; }
  // What can't be shown as it is: what the creatures do, and the sounds.
  var blob = function (x, y, c, shut) { return p('M' + (x - 22) + ' ' + y + 'Q' + (x - 22) + ' ' + (y - 40) + ' ' + x + ' ' + (y - 40) + 'T' + (x + 22) + ' ' + y + 'z', c) + (shut ? p('M' + (x - 11) + ' ' + (y - 20) + 'q4 4 8 0M' + (x + 3) + ' ' + (y - 20) + 'q4 4 8 0', null, '#2b2038', 2.500) : o(x - 7, y - 21, 3, 4, '#2b2038') + o(x + 7, y - 21, 3, 4, '#2b2038')) + p('M' + (x - 4) + ' ' + (y - 12) + 'q4 4 8 0', null, '#2b2038', 2); };
  var note = function (x, y, c) { return p('M' + (x + 4) + ' ' + y + 'v-18l12-4v18', null, c, 3) + o(x, y, 5, 4, c) + o(x + 12, y - 4, 5, 4, c); };
  var SIGNS = {
    swim: function () { return p('M8 74q13-10 26 0t26 0 26 0 26 0V90H8z', '#5cb8e8') + blob(60, 72, '#8be06a') + p('M28 66a32 10 0 0 0 64 0v7a32 11 0 0 1-64 0z', '#ff7fa8') + p('M42 72l3 9M76 72l-3 9', null, '#fff', 5) + p('M8 82q13-10 26 0t26 0 26 0 26 0', null, '#d5f0ff', 4); },
    walk: function () { return blob(44, 66, '#8be06a') + p('M74 58h26M90 48l12 10-12 10', null, '#8d63d3', 5); },
    nap: function () { return blob(56, 70, '#5cc8e8', 1) + r(28, 54, 56, 20, '#f08aa4', 8) + p('M82 34h10L82 46h10M98 16h14L98 32h14', null, '#8d63d3', 4); },
    tea: function () { return o(60, 72, 42, 11, '#e2576b') + o(60, 68, 38, 8, '#ff8fa3') + blob(60, 68, '#ffb52e'); },
    dance: function () { return g('rotate(-10 60 70)', blob(60, 70, '#c78bff')) + note(18, 44, '#e2576b') + note(88, 34, '#3b72e0'); },
    quiet: function () { return p('M36 36h12l16-14v46L48 54H36z', '#8d63d3') + p('M76 36l18 18M94 36 76 54', null, '#8d63d3', 6); },
    fire: function () { return flame(60, 76, 1.200) + p('M34 78 86 70M34 70l52 8', null, '#7a4426', 7); },
    rain: function () { return p('M34 46q-14 0-12-14 2-10 14-10 4-14 22-12 14 0 18 12 20-2 20 12 0 12-14 12z', '#8fa2d9') + p('M40 56l-5 16M60 56l-5 16M80 56l-5 16', null, '#3b72e0', 5); },
    purr: function () { return g('translate(6 78) scale(1.050)', SILLS.cat().replace(' class="breath"', '')); },
    waves: function () { return p('M10 40q12-14 25 0t25 0 25 0 25 0', null, '#3b9fd6', 7) + p('M10 60q12-14 25 0t25 0 25 0 25 0', null, '#1f7fb8', 7); },
    box: function () { return r(34, 48, 52, 28, '#c8574f', 4) + r(30, 42, 60, 9, '#ffd23f', 3) + p('M86 62h12v-8', null, '#8a5230', 4) + note(40, 32, '#7a4fc0') + note(66, 26, '#e2576b'); },
    night: function () { return r(0, 0, 120, 90, '#1d2a5c') + o(84, 28, 15, 15, '#fff6d0') + o(78, 24, 13, 13, '#1d2a5c') + star(30, 24, .5, '#fff') + star(52, 40, .4, '#fff') + p('M20 90q2-24-4-34M32 90q0-20 8-30M60 90q0-18-6-26M78 90q0-22 8-32M100 90q0-18-4-26', null, '#3f9a55', 5); }
  };
  // A small picture of one thing, for choosing it. 120 x 90
  function sample(i, hour) {
    var fill = function (w, h, art) { return svg(w, h, art).replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" '); };
    if (i.slot === 'wall') return fill(240, 180, '<defs>' + WALLS[i.id]('sm-' + i.id) + '</defs>' + r(0, 0, 240, 180, 'url(#sm-' + i.id + ')'));
    if (i.slot === 'floor') return fill(240, 180, '<defs>' + FLOORS[i.id]('sm-' + i.id) + '</defs>' + r(0, 0, 240, 180, 'url(#sm-' + i.id + ')'));
    if (i.slot === 'lights') return svg(400, 300, r(0, 0, 400, 300, '#54468f') + g('translate(0 60)', LIGHTS[i.id]()));
    if (i.slot === 'rug') return svg(500, 375, g('translate(20 122)', RUGS[i.id]()));
    if (i.slot === 'view') return fill(300, 210, VIEWS[i.id](hour));
    if (i.slot === 'hang' && !picture_(i)) return svg(200, 176, g('translate(20 8)', LOFT.HANGS[i.id]));
    if (i.slot === 'poster' || i.slot === 'hang') return i.id === 'none' ? NONE : fill(600, 400, posters().art(i.id));
    var on = function (o) { return Object.assign(clean(null), { curtains: 'none', sill: 'none', table: 'none' }, o); };
    if (i.slot === 'mood') { var m = on({ mood: i.id }); return svg(480, 360, shell(m, 480, 260, 100, 'sm-m' + i.id, hour) + bands(m, 480, 'sm-b').join('') + g('translate(74 26)', windowArt(m, hour)) + g('translate(150 200)', THINGS.sofa[2]) + light(m, 480, 360, 260, 240, 'sm-l' + i.id) + glimmer(m, 480, 360)); }
    if (i.slot === 'weather') return fill(300, 210, VIEWS.town(i.id === 'shooting' ? 22 : 12) + WEATHER[i.id]());
    if (i.slot === 'curtains') return svg(420, 315, g('translate(44 28)', windowArt(on({ curtains: i.id }), 12)));
    if (i.slot === 'sill') return svg(200, 120, r(0, 0, 200, 120, '#bfe4f7') + r(0, 104, 200, 16, '#fff') + g('translate(0 104)', SILLS[i.id]()));
    if (i.slot === 'table') return i.id === 'none' ? NONE : g_('0 -34 230 172', TABLES[i.id]());
    var what = i.slot.replace('g_', '');
    if (what === 'pets' || what === 'sound') return svg(120, 90, r(0, 0, 120, 90, what === 'pets' ? '#ffe3ec' : '#dfe9ff') + SIGNS[i.id === 'none' ? 'quiet' : i.id]());
    if (what !== i.slot) return GARDEN.sample(i.slot, i.id);
    var t = THINGS[i.id], h = t[1] + 16, w = Math.max(h * 4 / 3, t[0] + 16);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (t[0] - w) / 2 + ' -8 ' + w + ' ' + h + '" aria-hidden="true">' + t[2] + '</svg>';
  }
  // The room as one square picture, to send to a friend. pets: their drawings (shared/creatures.js), which are <svg>s.
  function picture(room, hour, pets) {
    var s = shell(room, 760, 500, 260, 'pc', hour) + bands(room, 760, 'pb').join(''), stand = function (id, x, y) { var t = id && THINGS[id]; return t ? '<svg x="' + (x - t[0] / 2) + '" y="' + (y - t[1]) + '" width="' + t[0] + '" height="' + t[1] + '" viewBox="0 0 ' + t[0] + ' ' + t[1] + '">' + t[2] + '</svg>' : ''; };
    s += g('translate(214 120)', windowArt(room, hour)) + (room.poster === 'none' ? '' : g('translate(22 176) scale(.82)', poster(room.poster))) + g('translate(150 580)', RUGS[room.rug]()) + stand(room.spots[1], 130, 550) + stand(room.spots[3], 630, 550) + stand(room.spots[2], 380, 560);
    (pets || []).slice(0, 4).forEach(function (a, i) { s += a.replace('<svg ', '<svg x="' + [170, 460, 310, 590][i] + '" y="' + [590, 600, 625, 580][i] + '" width="120" height="120" '); });
    if (room.table !== 'none') s += g('translate(288 584) scale(.8)', TABLES[room.table]());
    s += light(room, 760, 760, 500, 380, 'pl') + glimmer(room, 760, 760);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 760"><clipPath id="pc-c"><rect width="760" height="760" rx="60"/></clipPath><g clip-path="url(#pc-c)">' + s + '</g></svg>';
  }

  var api = { SPOTS: SPOTS, MACHINES: MACHINES, ITEMS: ITEMS, SLOTS: SLOTS, NEED: NEED, item: item, clean: clean, unlock: unlock, how: how, place: place, machines: machines, pack: pack, unpack: unpack,
    svg: svg, thing: thing, table: function (id) { return TABLES[id](); }, light: light, bands: bands, flies: flies, fly: fly, hourOf: hourOf, windowArt: windowArt, poster: poster, shell: shell, above: above, porthole: porthole, hang: hang, isPicture: picture_, rug: function (id) { return RUGS[id](); }, sample: sample, evening: evening, picture: picture };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Room = api;
})(typeof self !== 'undefined' ? self : this);
