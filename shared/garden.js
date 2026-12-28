/* 🌙 The moonlit garden outside the player's room (cabin.html): what there is to choose there and how it is drawn.
 *
 * Kalle, 27 Dec 2026: a second place to decorate, with a pond, lanterns and a treehouse, where the creatures play at night.
 * The gate opens at OPEN creatures of the week. Until then the player can look over the hedge and see a bit of it.
 *
 * shared/room.js needs this file first: it adds ITEMS to its own list, so winning, choosing and saving work as in the room.
 * In "mb.room": the SLOTS below, g_spots: what stands in the five places, gate: 1 when the gate has opened.
 * A NEW THING: one line in ITEMS, with its drawing. No DOM here. The garden's units are those of the room.
 * What moves is a piece of its own (pieces), so a phone never paints the whole garden again. */
(function (root) {
  'use strict';
  var OPEN = 5, WIDE = 1840;
  // Where the things stand: x from the middle, y from the edge of the grass.
  var SPOTS = [[-560, 74], [-352, 26], [86, 16], [742, 96], [430, 236]];
  var POND = { x: 0, y: 130, a: 300, b: 76 }, TREE = 440, HOUSE = -770;

  function r(x, y, w, h, fill, rx, more) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (rx ? ' rx="' + rx + '"' : '') + ' fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  function o(x, y, a, b, fill, more) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  function p(d, fill, stroke, w, more) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" stroke-linejoin="round"' : '') + (more ? ' ' + more : '') + '/>'; }
  function g(at, s) { return '<g transform="' + at + '">' + s + '</g>'; }
  function each(list, f) { return list.map(f).join(''); }
  function times(n, f) { var s = ''; for (var i = 0; i < n; i++) s += f(i); return s; }
  // The same scattered places every time, 0 to 1.
  function luck(i, k) { var v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }
  function star(x, y, s, fill) { return p('M0-10 2.900-3.500 10-3 4.600 1.700 6.200 8.700 0 5-6.200 8.700-4.600 1.700-10-3-2.900-3.500z', fill, null, 0, 'transform="translate(' + x + ' ' + y + ') scale(' + s + ')"'); }
  function glow(x, y, s, c, v) { return o(x, y, s, s, c, 'opacity="' + (v || .22) + '"') + o(x, y, s * .6, s * .6, c, 'opacity="' + (v || .22) + '"'); }
  function flame(x, y, k) { return g('translate(' + x + ' ' + y + ') scale(' + k + ')', '<g class="flame">' + p('M0 0Q-16-8-12-26-8-36 0-52 4-38 11-30 18-12 0 0z', '#ff7a2a') + p('M0 0Q-9-6-7-18-3-26 1-34 3-24 7-18 10-6 0 0z', '#ffd23f') + '</g>'); }
  function shade(w, h, a) { return o(w / 2, h - 6, a || w * .44, 8, 'rgba(4,8,30,.4)'); }

  // ---------- the sky, from the top down to the grass. w wide, h high, mid the middle ----------
  function moonAt(x, y, s) { return glow(x, y, s * 2, '#dfe6ff', .1) + o(x, y, s, s, '#fff8dc') + each([[-.4, -.3, .2], [.3, .2, .26], [-.2, .45, .13], [.42, -.42, .11]], function (a) { return o(x + a[0] * s, y + a[1] * s, a[2] * s, a[2] * s, '#e9dcae'); }); }
  function stars(w, h, n) { return times(n, function (i) { var x = Math.round(luck(i, 1) * w), y = Math.round(luck(i, 2) * h), s = 1 + luck(i, 3) * 1.8; return o(x, y, s.toFixed(1), s.toFixed(1), i % 5 ? '#fff' : '#ffe9a8', 'opacity="' + (.45 + luck(i, 4) * .5).toFixed(2) + '"'); }); }
  var SKIES = {
    moon: ['#0b1140', '#4a4fa3', function (w, h, m) { return stars(w, h * .8, 70) + moonAt(m - 170, h * .34, 74); }],
    crescent: ['#0a0f38', '#51408f', function (w, h, m) { return stars(w, h * .9, 150) + '<mask id="gs-m"><rect x="' + (m - 300) + '" y="0" width="300" height="' + h + '" fill="#fff"/><circle cx="' + (m - 138) + '" cy="' + (h * .34 - 20) + '" r="62" fill="#000"/></mask>' + glow(m - 170, h * .34, 130, '#dfe6ff', .08) + '<g mask="url(#gs-m)">' + o(m - 170, h * .34, 70, 70, '#fff3c4') + '</g>'; }],
    milky: ['#070a2c', '#33408c', function (w, h, m) { return g('rotate(-16 ' + m + ' ' + h * .4 + ')', each([[150, .1, '#8f7bff'], [95, .13, '#c78bff'], [45, .2, '#ffe3f4']], function (a) { return o(m, h * .4, w * .62, a[0], a[2], 'opacity="' + a[1] + '"'); }) + times(110, function (i) { return o(Math.round(luck(i, 5) * w), Math.round(h * .4 + (luck(i, 6) - .5) * 190), 1.8, 1.8, '#fff', 'opacity=".9"'); })) + stars(w, h * .9, 90) + moonAt(m - 330, h * .26, 40); }],
    aurora: ['#04142e', '#1c5a78', function (w, h, m) { return stars(w, h * .8, 90) + moonAt(m - 170, h * .3, 46); }],
    wishes: ['#141046', '#7a4f9c', function (w, h, m) { return stars(w, h * .8, 60) + moonAt(m - 170, h * .34, 60); }]
  };
  function skyArt(id, w, h, mid) {
    var a = SKIES[id], hill = function (y, c, k) { var d = 'M0 ' + h; for (var x = 0; x <= w + 60; x += 60) d += 'L' + x + ' ' + (h - y - 34 * Math.sin(x / 210 + k) - 14 * Math.sin(x / 83 + k * 2)).toFixed(0); return p(d + 'V' + (h + 4) + 'H0z', c); };
    var firs = times(Math.ceil(w / 52), function (i) { var s = .7 + luck(i, 7) * .8; return p('M0-60 14-36H7L20-14H9L26 10H-26L-9-14H-20L-7-36H-14z', i % 2 ? '#16224f' : '#1b2a5c', null, 0, 'transform="translate(' + (i * 52 + 20) + ' ' + (h - 8) + ') scale(' + s.toFixed(2) + ' ' + (s * 1.5).toFixed(2) + ')"'); });
    return '<linearGradient id="gs-' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a[0] + '"/><stop offset="1" stop-color="' + a[1] + '"/></linearGradient>' + r(0, 0, w, h + 2, 'url(#gs-' + id + ')') + a[2](w, h, mid) + hill(74, '#2f3b80', 1) + hill(34, '#243069', 3) + firs;
  }

  // ---------- the ground: [far, near, what grows there] ----------
  var GROUNDS = {
    grass: ['#2c6a5c', '#174a46', function (x, y, s, i) { return p('M0 0l-6-16M0 0v-20M0 0l7-15', null, i % 2 ? '#3f8a6c' : '#57a57c', 3); }],
    flowers: ['#33705a', '#1b4f48', function (x, y, s, i) { var c = ['#ffd6ea', '#cfe0ff', '#fff3b0', '#e3c8ff'][i % 4]; return p('M0 0v-16', null, '#57a57c', 3) + each([0, 72, 144, 216, 288], function (a) { return g('translate(0 -20) rotate(' + a + ')', o(0, -6, 4, 6, c)); }) + o(0, -20, 3.5, 3.5, '#ffb52e'); }],
    leaves: ['#7a4f4a', '#4a2f45', function (x, y, s, i) { return p('M-12 0Q0-14 12 0 0 8-12 0z', ['#e8743a', '#ffb52e', '#c8574f', '#d98a3a'][i % 4], null, 0, 'transform="rotate(' + i * 53 + ')"'); }],
    moss: ['#2a6a70', '#173f58', function (x, y, s, i) { return i % 3 ? o(0, 0, 16, 5, '#3f9a8a') : glow(0, -14, 24, '#8ff5e0', .16) + p('M-4 0q2-10 0-14h8q-2 6 0 14z', '#e9f7e6') + p('M-16-13Q-13-30 0-30T16-13z', '#5ce0cc') + o(-5, -20, 2.5, 2.5, '#fff') + o(6, -18, 2, 2, '#fff'); }],
    snow: ['#b9c9ee', '#8297d0', function (x, y, s, i) { return i % 4 ? o(0, 0, 26, 6, '#dce6ff', 'opacity=".8"') : star(0, -4, .5, '#fff'); }]
  };
  function groundArt(id, w, h, mid) {
    var a = GROUNDS[id], n = Math.round(w * h / 5200);
    return '<linearGradient id="gg-' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a[0] + '"/><stop offset="1" stop-color="' + a[1] + '"/></linearGradient>' + r(0, 0, w, h, 'url(#gg-' + id + ')') + o(mid - 170, 6, 520, 60, '#dfe6ff', 'opacity=".12"') +
      times(n, function (i) { var x = luck(i, 11) * w, y = 14 + luck(i, 12) * (h - 20), s = .55 + y / h * .7, dx = (x - mid - POND.x) / (POND.a + 30), dy = (y - POND.y) / (POND.b + 24); return dx * dx + dy * dy < 1 ? '' : g('translate(' + x.toFixed(0) + ' ' + y.toFixed(0) + ') scale(' + s.toFixed(2) + ')', a[2](x, y, s, i)); });
  }

  // ---------- the pond, 660 x 200, its middle at 330, 100. top: what stands up in it, 220 x 200, the bottom in the middle ----------
  function pad(x, y, s, f) { return g('translate(' + x + ' ' + y + ') scale(' + s + ')', p('M0 0 26-7A28 11 0 1 0 28 3z', '#4fae7a') + p('M0 0H-22M0 0-12-7M0 0-10 7', null, '#3a8a60', 2) + (f ? each([-60, -30, 0, 30, 60], function (a) { return g('rotate(' + a + ')', o(0, -11, 5, 11, a % 60 ? '#ffc4dc' : '#fff0f6')); }) + o(0, -4, 5, 3, '#ffd23f') : '')); }
  var PONDS = {
    lilies: function () { return pad(150, 86, 1.1, 1) + pad(214, 128, 1, 0) + pad(500, 82, 1, 1) + pad(452, 134, 1.2, 1) + pad(118, 116, .8, 0) + pad(540, 116, .8, 0); },
    boats: function () { return each([[160, 100, '#fff'], [300, 140, '#ffe3ec'], [490, 92, '#fff6c9']], function (a) { return g('translate(' + a[0] + ' ' + a[1] + ')', o(0, 4, 40, 6, 'rgba(255,255,255,.25)') + p('M-34-14H34L20 4H-20z', a[2]) + p('M-14-14 0-40 14-14z', '#dfe7f5') + glow(0, -18, 20, '#ffd97a', .3)); }); },
    koi: function () { return each([[170, 96, 1, '#ff8a3d'], [300, 136, -1, '#fff'], [470, 88, 1, '#ffd23f'], [520, 126, -1, '#ff6b4a'], [240, 72, -1, '#ffb0a0']], function (a) { return g('translate(' + a[0] + ' ' + a[1] + ') scale(' + a[2] + ' 1)', o(0, 0, 26, 9, a[3]) + p('M-22 0-42-9Q-36 0-42 9z', a[3]) + o(4, -1, 9, 5, '#e2405a', 'opacity=".7"') + o(18, -2, 2, 2, '#160a24')); }) + pad(110, 122, .8, 0) + pad(560, 100, .8, 1); },
    fountain: function () { return each([[120, 24], [90, 18], [170, 34]], function (a) { return o(330, 100, a[0], a[1], 'none', 'stroke="#cfe9ff" stroke-width="3" opacity=".4"'); }) + pad(120, 100, .9, 1) + pad(540, 104, .9, 1); },
    swans: function () { return pad(120, 118, .8, 1) + pad(550, 118, .8, 0) + each([[210, 1], [450, -1]], function (a) { return o(a[0], 128, 52, 8, 'rgba(255,255,255,.25)') + g('translate(' + a[0] + ' 124) scale(' + a[1] + ' 1)', p('M-46-18Q-30-34-8-24 8-16 28-20 38 4 6 6-36 8-46-18z', '#fff') + p('M22-10Q44-30 30-52 24-66 38-70', null, '#fff', 10) + p('M42-74l14 6-14 4z', '#ff8a3d') + o(39, -71, 2, 2, '#160a24') + p('M-34-16Q-14-4 10-12', null, '#cfd9f0', 3)); }); }
  };
  function pondArt(id, sky) {
    return times(26, function (i) { var a = i * Math.PI / 13; return o((330 + 312 * Math.cos(a)).toFixed(0), (104 + 84 * Math.sin(a)).toFixed(0), 26 + i % 3 * 5, 11 + i % 2 * 3, i % 3 ? '#5b6796' : '#6f7cac'); }) + o(330, 100, 300, 76, '#17306e') + o(330, 104, 284, 66, sky === 'aurora' ? '#1f6f86' : '#27509a') +
      o(200, 78, 50, 8, '#fff6d0', 'opacity=".75"') + o(206, 92, 36, 4, '#fff6d0', 'opacity=".5"') + o(196, 102, 24, 3, '#fff6d0', 'opacity=".35"') + p('M400 66h46M430 146h60M250 156h40M90 92h30', null, '#8fb8f0', 3, 'opacity=".5"') + PONDS[id]();
  }
  function fountain() { return o(110, 190, 62, 10, '#7f8bb8') + r(96, 110, 28, 78, '#8d98c4', 6) + o(110, 110, 56, 13, '#a9b4dc') + o(110, 107, 46, 8, '#5cb8f0') + r(103, 60, 14, 48, '#a9b4dc', 4) + '<g class="steam">' + p('M110 60Q104 6 62 26 40 50 44 100M110 60Q116 6 158 26 180 50 176 100M110 60Q108 18 86 34 74 60 76 104M110 60Q112 18 134 34 146 60 144 104', null, '#cfefff', 4, 'opacity=".85"') + '</g>' + o(110, 56, 10, 6, '#fff'); }

  // ---------- lights between poles, one piece of 340 wide and 190 high, the cord at the top ----------
  function along(n, f) { return times(n, function (i) { var x = 340 * (i + .5) / n; return f(x, 14 + 44 * Math.sin(Math.PI * x / 340), i); }); }
  var CORD = p('M0 14Q170 102 340 14', null, '#1a1f4a', 3);
  var LIGHTS = {
    paper: function () { return CORD + along(4, function (x, y, i) { var c = ['#ffb52e', '#ff7fa8', '#8fe0c0', '#ffd97a'][i]; return glow(x, y + 34, 48, c, .16) + r(x - 9, y + 2, 18, 7, '#7a4426', 2) + o(x, y + 34, 27, 26, c) + p('M' + (x - 13) + ' ' + (y + 12) + 'q-9 22 0 44M' + x + ' ' + (y + 9) + 'v50M' + (x + 13) + ' ' + (y + 12) + 'q9 22 0 44', null, 'rgba(120,40,20,.3)', 2) + r(x - 9, y + 57, 18, 7, '#7a4426', 2); }); },
    bulbs: function () { return CORD + along(9, function (x, y) { return glow(x, y + 12, 22, '#ffd97a', .2) + r(x - 3, y - 1, 6, 7, '#1a1f4a') + o(x, y + 13, 7, 9, '#fff0b8'); }); },
    jars: function () { return CORD + along(3, function (x, y, i) { return p('M' + x + ' ' + y + 'v18', null, '#c9b48a', 3) + glow(x, y + 48, 44, '#e9ff7a', .14) + r(x - 14, y + 16, 28, 8, '#b7a27a', 3) + r(x - 19, y + 23, 38, 48, '#cfeefb', 10, 'opacity=".5"') + each([[-8, 38], [7, 50], [-3, 60], [9, 33]], function (a) { return o(x + a[0], y + a[1], 4, 4, '#f3ff9a'); }); }); },
    stars: function () { return CORD + along(5, function (x, y, i) { var d = i % 2 * 26; return p('M' + x + ' ' + y + 'v' + (16 + d), null, '#8f9ad0', 2) + glow(x, y + 32 + d, 34, '#ffe27a', .16) + star(x, y + 32 + d, 1.9, '#ffe27a'); }); },
    moons: function () { return CORD + along(4, function (x, y, i) { var d = i % 2 * 22; return p('M' + x + ' ' + y + 'v' + (12 + d), null, '#8f9ad0', 2) + glow(x, y + 36 + d, 42, '#cfe0ff', .16) + p('M' + (x + 4) + ' ' + (y + 12 + d) + 'a24 24 0 1 0 16 40 20 20 0 1 1-16-40z', '#f4f1ff'); }); }
  };
  function lightsArt(id, w) { var s = ''; for (var x = -60; x < w; x += 340) s += g('translate(' + x + ' 0)', LIGHTS[id]()) + r(x - 5, 6, 10, 330, '#3a2a4a', 4) + o(x, 6, 8, 8, '#c98d14'); return s; }

  // ---------- the tree and its house, 460 x 620, the roots at the bottom ----------
  function windows(list) { return each(list, function (a) { return glow(a[0] + a[2] / 2, a[1] + a[3] / 2, 40, '#ffd97a', .18) + r(a[0], a[1], a[2], a[3], '#ffe08a', 5) + p('M' + (a[0] + a[2] / 2) + ' ' + a[1] + 'v' + a[3] + 'M' + a[0] + ' ' + (a[1] + a[3] / 2) + 'h' + a[2], null, '#7a4426', 4); }); }
  // Each stands on the floor of the platform, at y = 372, between x = 130 and 330.
  var HOUSES = {
    cabin: function () { return r(142, 248, 176, 124, '#a4633b', 4) + p('M142 278h176M142 308h176M142 338h176', null, '#8a5230', 3) + p('M120 256 230 172 340 256z', '#c8574f') + p('M120 256 230 172 340 256', null, '#8f3a3a', 8) + r(208, 300, 44, 72, '#6b3a1f', 5) + o(243, 338, 4, 4, '#ffd23f') + windows([[156, 292, 38, 38], [266, 292, 38, 38]]) + o(230, 224, 13, 13, '#ffe08a'); },
    nest: function () { return p('M124 300Q130 372 230 374T336 300Q230 336 124 300z', '#a9743f') + p('M130 312q90 40 200 0M136 332q90 34 188 0M152 352q80 20 156 0', null, '#c99a5a', 5) + each([[180, '#bfe4f7'], [230, '#ffd6ea'], [280, '#fff0b8']], function (a) { return o(a[0], 296, 25, 33, a[1]) + o(a[0] - 7, 284, 4, 5, '#fff', 'opacity=".7"'); }) + p('M124 304Q230 344 336 304', null, '#8a5a2c', 9); },
    mushroom: function () { return p('M176 372q14-60 0-110h108q-14 50 0 110z', '#f7ecd6') + p('M104 272Q112 156 230 156T356 272Q230 300 104 272z', '#e2405a') + each([[160, 226, 17], [226, 192, 20], [296, 224, 18], [250, 250, 12], [196, 258, 10]], function (a) { return o(a[0], a[1], a[2], a[2] * .8, '#fff'); }) + p('M208 372v-42q0-22 22-22t22 22v42z', '#8a5230') + o(244, 344, 4, 4, '#ffd23f') + windows([[190, 288, 1, 1]].slice(1)) + glow(230, 292, 26, '#ffd97a', .3); },
    ship: function () { return p('M112 300H352Q338 372 288 374H170Q126 366 112 300z', '#8a5230') + p('M120 320H346M130 344H334', null, '#a4633b', 5) + each([170, 230, 290], function (x) { return glow(x, 332, 24, '#ffd97a', .25) + o(x, 332, 12, 12, '#ffe08a', 'stroke="#5a2f1a" stroke-width="4"'); }) + r(225, 130, 10, 172, '#5a2f1a') + p('M240 146Q318 190 240 282z', '#fff3dc') + p('M220 160Q156 204 220 282z', '#ffd6e0') + p('M230 130l40-12-40-12z', '#e2405a') + p('M112 300h-20M352 300q20-6 22-26', null, '#5a2f1a', 8); },
    castle: function () { return r(150, 262, 160, 110, '#a9a3cc') + each([[126, 214], [286, 214]], function (a) { return r(a[0], a[1], 50, 158, '#bdb7de') + p('M' + (a[0] - 8) + ' ' + a[1] + 'l33-62 33 62z', '#7a4fc0') + p('M' + (a[0] + 25) + ' ' + (a[1] - 62) + 'v-22l22 8-22 8', '#ffd23f', '#ffd23f', 3); }) + r(196, 206, 68, 80, '#cbc6ea') + p('M186 206l44-72 44 72z', '#8f63d9') + p('M230 134v-26l26 9-26 9', '#ff5ab0', '#ff5ab0', 3) + p('M150 262v-14h18v14h18v-14h18v14M256 262v-14h18v14h18v-14h18v14', '#bdb7de') + p('M206 372v-38q0-24 24-24t24 24v38z', '#5a2f8a') + windows([[218, 228, 24, 30], [140, 244, 22, 28], [300, 244, 22, 28]]); }
  };
  function treeArt(id) {
    var leaf = function (list, c) { return each(list, function (a) { return o(a[0], a[1], a[2], a[2] * .82, c); }); };
    return o(230, 606, 170, 16, 'rgba(4,8,30,.4)') + leaf([[90, 190, 92], [370, 180, 94], [230, 100, 118], [60, 270, 62], [404, 262, 60]], '#1f4f52') + leaf([[110, 160, 74], [350, 150, 74], [230, 78, 96]], '#2c6e62') + leaf([[90, 128, 40], [196, 42, 52], [320, 116, 38]], '#4a9478') +
      p('M176 612Q206 560 196 380H266Q258 560 292 612 262 596 232 604 204 596 176 612z', '#5a3a3a') + p('M212 590Q222 500 214 392M246 590Q238 500 246 392', null, '#7a5048', 6) + p('M200 420Q140 400 112 366M262 420Q320 400 350 366', null, '#5a3a3a', 18) +
      r(98, 368, 266, 18, '#8a5230', 6) + r(98, 368, 266, 6, '#a9743f', 4) + HOUSES[id]() + p('M108 368v-34M352 368v-34M108 338h24M328 338h24', null, '#8a5230', 6) +
      p('M296 386 318 610M330 386 352 610', null, '#a9743f', 6) + times(7, function (i) { return p('M' + (300 + i * 3) + ' ' + (410 + i * 29) + 'h33', null, '#c99a5a', 6); });
  }

  // ---------- things to put out, [width, height, art] ----------
  var THINGS = {
    campfire: [180, 130, glow(90, 84, 86, '#ff9a3d', .12) + shade(180, 130, 76) + each([[24, 112], [48, 122], [90, 126], [132, 122], [156, 112]], function (a) { return o(a[0], a[1], 17, 10, '#7f8bb8'); }) + g('rotate(14 90 108)', r(48, 100, 84, 14, '#6b3a1f', 7)) + g('rotate(-14 90 108)', r(48, 100, 84, 14, '#8a5230', 7)) + flame(68, 106, 1) + flame(112, 106, 1) + flame(90, 108, 1.7) + p('M150 116 118 50', null, '#c99a5a', 4) + r(108, 36, 18, 16, '#fff', 6)],
    bench: [200, 120, shade(200, 120, 90) + p('M28 60v52M172 60v52M40 20v50M160 20v50', null, '#4a2f45', 10) + r(14, 62, 172, 14, '#a4633b', 5) + r(20, 14, 160, 12, '#b57247', 5) + r(20, 34, 160, 12, '#a4633b', 5) + g('rotate(-10 62 50)', r(42, 36, 38, 30, '#8fc9b4', 8)) + r(118, 48, 44, 12, '#e2576b', 4)],
    tulips: [190, 96, shade(190, 96, 84) + r(12, 60, 166, 30, '#8a5230', 6) + r(12, 60, 166, 8, '#a9743f', 4) + times(7, function (i) { var x = 28 + i * 22, h = 22 + i % 2 * 10; return p('M' + x + ' 62v-' + h, null, '#57a57c', 4) + p('M' + (x - 9) + ' ' + (50 - h) + 'l5 6 4-9 4 9 5-6v12q-9 10-18 0z', ['#ff7fa8', '#ffd23f', '#c78bff'][i % 3]); })],
    gnome: [110, 140, shade(110, 140, 40) + p('M55 4 88 66H22z', '#e2405a') + o(55, 74, 27, 22, '#ffd9b8') + p('M26 74Q55 130 84 74 80 118 55 124 30 118 26 74z', '#fff') + o(55, 74, 7, 6, '#ff9f8a') + o(45, 68, 3, 3, '#2b2038') + o(65, 68, 3, 3, '#2b2038') + p('M28 104Q55 134 82 104L88 128H22z', '#3b72e0') + p('M92 130V78', null, '#8a5230', 5) + glow(94, 70, 22, '#ffd97a', .3) + r(86, 60, 16, 20, '#ffd97a', 4)],
    picnic: [210, 100, o(105, 78, 100, 20, 'rgba(4,8,30,.25)') + p('M40 52H176L206 92H6z', '#fff3f0') + p('M86 52 70 92M130 52l12 40M28 66H187M16 80H197', null, '#e2576b', 7, 'opacity=".75"') + r(66, 34, 56, 34, '#c99a5a', 7) + p('M72 36q22-34 44 0', null, '#a9743f', 5) + r(62, 32, 64, 10, '#b57247', 4) + o(152, 66, 17, 6, '#fff') + o(152, 60, 11, 7, '#e2405a') + p('M152 54q2-6 7-6', null, '#57a57c', 3)],
    tent: [230, 170, shade(230, 170, 104) + p('M115 14 18 162H212z', '#ffb52e') + p('M115 14 18 162H70zM115 14 212 162H160z', '#ff8a3d') + p('M115 50 78 162h74z', '#5a2f4a') + glow(115, 128, 40, '#ffd97a', .35) + p('M115 50Q104 110 78 162H66zM115 50q11 60 37 112h12z', '#ffe3a8') + p('M104 0l22 26M126 0l-22 26', null, '#8a5230', 6) + star(52, 140, .8, '#fff3c4') + star(178, 140, .8, '#fff3c4')],
    pumpkins: [200, 110, shade(200, 110, 88) + each([[60, 72, 40], [140, 78, 32], [102, 90, 20]], function (a, i) { return p('M' + a[0] + ' ' + (a[1] - a[2] * .7) + 'q2-14 12-16', null, '#57a57c', 6) + o(a[0] - a[2] * .45, a[1], a[2] * .6, a[2] * .75, '#e8743a') + o(a[0] + a[2] * .45, a[1], a[2] * .6, a[2] * .75, '#e8743a') + o(a[0], a[1], a[2] * .55, a[2] * .8, '#ff9a3d') + (i > 1 ? '' : p('M' + (a[0] - 16) + ' ' + (a[1] - 4) + 'l7-10 7 10zM' + (a[0] + 2) + ' ' + (a[1] - 4) + 'l7-10 7 10zM' + (a[0] - 16) + ' ' + (a[1] + 6) + 'q16 16 32 0z', '#ffe27a')); })],
    swing: [210, 200, shade(210, 200, 90) + p('M40 22 14 192M40 22 66 192M170 22 144 192M170 22l26 170M40 22H170', null, '#8a5230', 9) + p('M72 26v112M138 26v112', null, '#e3cda6', 4) + r(60, 136, 90, 12, '#e2576b', 5) + each([[40, 22], [72, 20], [105, 20], [138, 20], [170, 22]], function (a, i) { return o(a[0], a[1], 9, 9, i % 2 ? '#ff9db0' : '#ffd6ea') + o(a[0], a[1], 3, 3, '#ffd23f'); })],
    well: [160, 200, shade(160, 200, 68) + r(26, 120, 108, 72, '#7f8bb8', 8) + each([[34, 128], [72, 128], [106, 128], [28, 150], [56, 150], [92, 150], [38, 172], [78, 172]], function (a) { return r(a[0], a[1], 28, 16, '#98a3cd', 4); }) + o(80, 122, 56, 12, '#a9b4dc') + o(80, 122, 44, 8, '#17306e') + r(30, 50, 9, 76, '#8a5230') + r(121, 50, 9, 76, '#8a5230') + p('M12 62 80 14l68 48z', '#c8574f') + p('M80 62v26', null, '#e3cda6', 4) + r(68, 86, 24, 22, '#a4633b', 4)],
    snowman: [140, 180, shade(140, 180, 52) + o(70, 136, 48, 40, '#f4f7ff') + o(70, 82, 34, 31, '#fff') + o(70, 42, 26, 25, '#fff') + o(61, 38, 3, 4, '#2b2038') + o(79, 38, 3, 4, '#2b2038') + p('M70 44l22 5-22 5z', '#ff8a3d') + r(46, 58, 48, 11, '#e2405a', 5) + r(82, 62, 12, 32, '#c42c46', 5) + p('M38 84 8 62M102 84l30-22', null, '#7a4a3a', 5) + r(46, 8, 48, 8, '#3a2a4a', 3) + r(54, -16, 32, 26, '#3a2a4a', 3) + o(70, 82, 3.5, 3.5, '#2b2038') + o(70, 122, 3.5, 3.5, '#2b2038')],
    windmill: [190, 260, shade(190, 260, 66) + p('M62 100h66l18 154H44z', '#f3e3cf') + p('M54 104Q95 54 136 104z', '#c8574f') + p('M82 254v-38q0-14 13-14t13 14v38z', '#8a5230') + glow(95, 150, 26, '#ffd97a', .25) + o(95, 150, 13, 13, '#ffe08a') + '<g class="turn">' + each([0, 90, 180, 270], function (a) { return g('rotate(' + (a + 20) + ' 95 96)', p('M95 96V4', null, '#8a5230', 5) + p('M97 12h24v62H97z', '#fff8e6', '#c9b48a', 2)); }) + '</g>' + o(95, 96, 8, 8, '#c98d14')],
    icecream: [210, 190, shade(210, 190, 92) + p('M30 104V44M180 104V44', null, '#dfe7f5', 6) + p('M14 48Q105-14 196 48z', '#ff9db0') + p('M60 48Q72 14 105 8 138 14 150 48z', '#fff') + r(20, 100, 170, 60, '#8fd9e8', 10) + r(20, 100, 170, 14, '#fff', 6) + p('M76 126h16l-8 26zM118 126h16l-8 26z', '#e8b36a') + o(84, 122, 12, 11, '#ffc4dc') + o(126, 122, 12, 11, '#fff3b0') + each([50, 160], function (x) { return o(x, 164, 20, 20, '#5a2f4a') + o(x, 164, 11, 11, '#dfe7f5'); })],
    telescope: [150, 180, shade(150, 180, 56) + p('M75 92 34 172M75 92l42 80M75 92v84', null, '#8a5230', 8) + g('rotate(-34 75 84)', r(20, 68, 84, 32, '#3b72e0', 6) + r(98, 62, 42, 44, '#5c93f5', 7) + r(134, 58, 12, 52, '#ffd23f', 5) + r(6, 74, 18, 20, '#ffd23f', 4) + r(56, 68, 9, 32, '#ffd23f')) + o(75, 94, 11, 11, '#c98d14') + star(24, 40, .7, '#fff3c4')],
    pavilion: [250, 230, glow(125, 140, 100, '#ffd97a', .12) + shade(250, 230, 116) + r(14, 196, 222, 24, '#dfe3fa', 6) + r(30, 186, 190, 12, '#fff', 4) + each([38, 90, 150, 202], function (x) { return r(x, 88, 11, 100, '#fff', 3); }) + p('M42 160h48M160 160h46M54 160v26M72 160v26M176 160v26M192 160v26', null, '#fff', 5) + p('M10 92Q30 84 60 60 100 44 125 14 150 44 190 60 220 84 240 92z', '#8f63d9') + p('M80 92Q112 60 125 14 138 60 170 92z', '#b08bf0') + r(10, 86, 230, 12, '#ffd23f', 5) + o(125, 12, 8, 8, '#ffd23f') + p('M44 98q20 24 40 0 20 24 41 0 20 24 41 0 20 24 40 0', null, '#57a57c', 5) + each([[64, 110], [105, 110], [146, 110], [186, 110]], function (a) { return o(a[0], a[1], 7, 7, '#ff9dc2') + o(a[0], a[1], 2.5, 2.5, '#ffd23f'); }) + p('M125 98v14', null, '#c98d14', 3) + glow(125, 124, 28, '#ffd97a', .3) + r(115, 112, 20, 24, '#ffe08a', 6)],
    balloon: [200, 290, shade(200, 290, 50) + glow(100, 100, 100, '#ffb347', .14) + p('M100 6C28 6 0 66 14 112 26 152 66 176 76 204H124C134 176 174 152 186 112 200 66 172 6 100 6z', '#e2576b') + p('M100 6C62 6 46 66 54 112 60 152 84 176 88 204H112C116 176 140 152 146 112 154 66 138 6 100 6z', '#ffd97a') + p('M100 6C86 6 82 66 84 112 86 152 96 176 97 204H103C104 176 114 152 116 112 118 66 114 6 100 6z', '#ff8fa3') + p('M14 112q22 20 40 2 20 20 46 2 26 18 46-2 18 18 40-2', null, '#fff', 6) + p('M78 204 82 240M122 204l-4 36', null, '#e3cda6', 3) + flame(100, 232, .6) + r(74, 236, 52, 44, '#a9743f', 8) + p('M76 250h48M76 264h48', null, '#8a5a2c', 3) + r(70, 232, 60, 10, '#c99a5a', 5) + each([72, 128], function (x) { return o(x, 262, 8, 11, '#e3cda6'); })],
    rocket: [180, 290, glow(90, 150, 110, '#a9c4ff', .1) + shade(180, 290, 72) + p('M44 190 8 252l6 22 44-28zM136 190l36 62-6 22-44-28z', '#e2405a') + p('M90 6C40 60 36 150 52 250H128C144 150 140 60 90 6z', '#f4f1ff') + p('M90 6C70 28 58 54 52 82H128C122 54 110 28 90 6z', '#e2405a') + p('M104 26C130 90 130 170 114 250H128C144 150 140 60 104 26z', 'rgba(110,100,170,.25)') + o(90, 122, 25, 25, '#ffd23f') + o(90, 122, 18, 18, '#5cc8e8') + o(83, 115, 6, 5, '#fff', 'opacity=".8"') + o(90, 180, 13, 13, '#ffd23f') + o(90, 180, 8, 8, '#ffe08a') + r(50, 214, 80, 12, '#ffd23f', 3) + r(62, 250, 56, 14, '#5a5f8f', 4) + p('M82 226h16l8 56H74z', '#e2405a') + star(90, 60, 1, '#ffd23f') + '<g class="steam">' + o(40, 276, 20, 9, '#fff', 'opacity=".45"') + o(142, 276, 22, 10, '#fff', 'opacity=".45"') + '</g>'],
    carousel: [250, 250, glow(125, 130, 130, '#ffd97a', .1) + shade(250, 250, 116) + r(14, 214, 222, 28, '#c42c5a', 10) + r(14, 214, 222, 9, '#ffd23f', 4) + r(116, 70, 18, 146, '#ffe3a8') + p('M6 82Q125 16 244 82z', '#ff5a8f') + p('M46 82Q70 44 125 34 104 54 96 82zM154 82Q146 54 125 34 180 44 204 82z', '#fff3f0') + r(6, 78, 238, 16, '#ffd23f', 6) + times(8, function (i) { return o(20 + i * 30, 86, 5, 5, i % 2 ? '#fff' : '#ff5ab0'); }) + p('M125 34v-24l24 8-24 8', '#5cc8e8', '#5cc8e8', 3) + each([[56, 156, '#fff', '#8f63d9'], [186, 172, '#c78bff', '#ffd23f']], function (a) { return p('M' + a[0] + ' 94v120', null, '#ffd23f', 5) + g('translate(' + a[0] + ' ' + a[1] + ')', o(0, 0, 30, 15, a[2]) + p('M20-6 32-34 46-28 40-18 30 2zM-18 8l-8 24M-6 12l-2 20M12 12l6 20M22 8l12 18', a[2], a[2], 7) + p('M-28-2q-14 6-10 22', null, a[3], 7) + r(-12, -16, 22, 10, a[3], 5) + p('M22-14 28-36', null, a[3], 7) + o(37, -27, 2, 2, '#2b2038')); })],
    dragon: [250, 160, shade(250, 160, 108) + p('M30 146Q0 130 14 108 22 98 34 108', null, '#3f9a78', 16) + p('M34 150Q24 78 110 66 196 62 214 118 220 150 180 152z', '#4fb88c') + p('M60 88q10-20 22-14M92 72q10-20 24-10M126 68q12-18 24-6', null, '#ffd23f', 9) + '<g class="breath">' + p('M104 92Q74 20 130 34 150 66 138 96z', '#3f9a78', '#2f7a5c', 4) + '</g>' + o(194, 122, 42, 30, '#5fcb9c') + o(222, 132, 20, 14, '#8fe0b8') + p('M184 116q8 6 16 0', null, '#1a4a3a', 4) + p('M172 98l-8-18 18 10M196 94l2-20 12 16', '#ffd23f', '#ffd23f', 3) + o(230, 128, 2.5, 2.5, '#1a4a3a') + p('M96 150q6-14 24-12M150 152q6-12 22-10', null, '#8fe0b8', 8) + '<g class="steam">' + o(244, 108, 7, 6, '#fff', 'opacity=".6"') + o(236, 90, 10, 8, '#fff', 'opacity=".45"') + '</g>']
  };

  // ---------- the garden's rows for the list in shared/room.js ----------
  var ITEMS = [
    ['g_sky', 'moon', 'Full moon'], ['g_sky', 'crescent', 'Little moon'], ['g_sky', 'milky', 'Milky Way', 'points', 150], ['g_sky', 'aurora', 'Northern lights', 'points', 600], ['g_sky', 'wishes', 'Wish lanterns', 'points', 1200],
    ['g_lights', 'paper', 'Paper lanterns'], ['g_lights', 'bulbs', 'Fairy lights'], ['g_lights', 'jars', 'Firefly jars', 'points', 75], ['g_lights', 'stars', 'Star lights', 'points', 250], ['g_lights', 'moons', 'Little moons', 'pets', 9],
    ['g_ground', 'grass', 'Meadow'], ['g_ground', 'flowers', 'Night flowers'], ['g_ground', 'leaves', 'Autumn leaves', 'points', 100], ['g_ground', 'moss', 'Glowing mushrooms', 'points', 350], ['g_ground', 'snow', 'Snow', 'days', 30],
    ['g_pond', 'lilies', 'Water lilies'], ['g_pond', 'boats', 'Paper boats'], ['g_pond', 'koi', 'Koi', 'points', 60], ['g_pond', 'fountain', 'Fountain', 'points', 300], ['g_pond', 'swans', 'Swans', 'pets', 7],
    ['g_tree', 'cabin', 'Cabin'], ['g_tree', 'nest', 'Nest'], ['g_tree', 'mushroom', 'Mushroom house', 'points', 200], ['g_tree', 'ship', 'Pirate ship', 'points', 500], ['g_tree', 'castle', 'Castle', 'points', 1500],
    ['g_pets', 'walk', 'Explore'], ['g_pets', 'swim', 'Go for a swim'], ['g_pets', 'nap', 'Sleep under the stars', 'points', 50], ['g_pets', 'dance', 'Moonlight dance', 'points', 125],
    ['g_sound', 'none', 'Quiet'], ['g_sound', 'night', 'Summer night'], ['g_sound', 'waves', 'Waves', 'points', 50], ['g_sound', 'fire', 'Crackling fire', 'games', 10], ['g_sound', 'box', 'Music box', 'points', 100],
    ['g_thing', 'campfire', 'Campfire'], ['g_thing', 'bench', 'Bench'], ['g_thing', 'tulips', 'Tulips'], ['g_thing', 'gnome', 'Garden gnome', 'points', 30], ['g_thing', 'picnic', 'Picnic', 'games', 15], ['g_thing', 'tent', 'Tent', 'points', 90], ['g_thing', 'pumpkins', 'Pumpkins', 'badges', 30], ['g_thing', 'swing', 'Swing', 'points', 175],
    ['g_thing', 'well', 'Wishing well', 'points', 275], ['g_thing', 'snowman', 'Snowman', 'days', 20], ['g_thing', 'telescope', 'Telescope', 'points', 400], ['g_thing', 'windmill', 'Windmill', 'points', 450], ['g_thing', 'pavilion', 'Pavilion', 'points', 700], ['g_thing', 'icecream', 'Ice cream cart', 'points', 800], ['g_thing', 'balloon', 'Hot air balloon', 'points', 1000], ['g_thing', 'carousel', 'Carousel', 'points', 2000], ['g_thing', 'rocket', 'Moon rocket', 'points', 2500], ['g_thing', 'dragon', 'Sleepy dragon', 'pets', 12]
  ];
  // A link has them in this order, so new ones go last.
  var SLOTS = ['g_sky', 'g_lights', 'g_ground', 'g_pond', 'g_tree', 'g_pets', 'g_sound'];
  var FIRST = { g_sky: 'moon', g_lights: 'paper', g_ground: 'grass', g_pond: 'lilies', g_tree: 'cabin', g_pets: 'walk', g_sound: 'none', g_spots: ['', 'bench', '', '', 'campfire'] };

  // ---------- putting it together ----------
  function svg(w, h, art, more) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true"' + (more ? ' ' + more : '') + '>' + art + '</svg>'; }
  function thing(id) { var t = THINGS[id]; return { w: t[0], h: t[1], svg: svg(t[0], t[1], t[2]) }; }
  // What stays where it is: { x, y: the bottom, w, h, z, art }, x from the middle and y from the edge of the grass.
  // Behind everything is backdrop(). The things to put out are placed by the page.
  function pieces(room) {
    var out = [{ x: POND.x, y: POND.y + 100, w: 660, h: 200, z: 2, art: pondArt(room.g_pond, room.g_sky) }, { x: TREE, y: 40, w: 460, h: 620, z: 38, art: treeArt(room.g_tree) }];
    if (room.g_pond === 'fountain') out.push({ x: POND.x, y: POND.y + 14, w: 220, h: 200, z: POND.y + 14, art: fountain() });
    return out;
  }
  function backdrop(room, w, h, edge, mid) { return skyArt(room.g_sky, w, edge, mid) + g('translate(0 ' + edge + ')', groundArt(room.g_ground, w, h - edge, mid)) + g('translate(' + ((mid + 60) % 340 - 340) + ' ' + (edge - 300) + ')', lightsArt(room.g_lights, w + 700)); }
  // What moves in the sky, by class (cabin.html): { cls, x, y, w, h, art }.
  function movers(room, w, edge, mid) {
    var out = [];
    if (room.g_sky === 'aurora') [['#5cf0b0', 40, 0], ['#5cb8f0', 90, 1], ['#c78bff', 10, 2]].forEach(function (a, i) {
      var top = '', low = '', x, y; for (x = 0; x <= w + 40; x += 40) { y = a[1] + 40 + 34 * Math.sin(x / 130 + i * 2) + 16 * Math.sin(x / 47 + i); top += (x ? 'L' : 'M') + x + ' ' + y.toFixed(0); low = 'L' + x + ' ' + (y + 210).toFixed(0) + low; }
      out.push({ cls: 'aurora ' + 'abc'[i], x: 0, y: 0, w: w, h: 440, art: '<linearGradient id="ga-' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a[0] + '" stop-opacity=".08"/><stop offset=".35" stop-color="' + a[0] + '" stop-opacity=".42"/><stop offset="1" stop-color="' + a[0] + '" stop-opacity="0"/></linearGradient>' + p(top + low + 'z', 'url(#ga-' + i + ')') });
    });
    if (room.g_sky === 'wishes') for (var i = 0; i < 14; i++) { var s = .5 + luck(i, 21) * .7; out.push({ cls: 'wish', x: Math.round(mid - 760 + i * 112 + luck(i, 22) * 50), y: Math.round(40 + luck(i, 23) * (edge - 330)), w: Math.round(64 * s), h: Math.round(80 * s), box: [64, 80], art: glow(32, 40, 32, '#ffb347', .22) + p('M16 18Q32 4 48 18L44 60H20z', '#ffb347') + p('M20 60h24', null, '#8a3a1a', 4) + o(32, 48, 9, 11, '#fff0b0') }); }
    return out;
  }
  // All of it in one still picture, w x h, with the edge of the grass at `edge`.
  function still(room, w, h, edge, mid) {
    var s = backdrop(room, w, h, edge, mid), put = function (x, y, a, b, art, bx) { return '<svg x="' + x + '" y="' + y + '" width="' + a + '" height="' + b + '" viewBox="0 0 ' + (bx || [a, b]).join(' ') + '" overflow="visible">' + art + '</svg>'; };
    movers(room, w, edge, mid).forEach(function (m) { s += put(m.x, m.y, m.w, m.h, m.art, m.box); });
    pieces(room).concat(room.g_spots.map(function (id, i) { var t = id && THINGS[id]; return t ? { x: SPOTS[i][0], y: SPOTS[i][1], w: t[0], h: t[1], z: SPOTS[i][1], art: t[2] } : null; }).filter(Boolean)).sort(function (a, b) { return a.z - b.z; })
      .forEach(function (e) { s += put(mid + e.x - e.w / 2, edge + e.y - e.h, e.w, e.h, e.art); });
    return s;
  }
  // Is that place on the water? x from the middle, y from the edge of the grass, both of the feet.
  function wet(x, y) { var a = (x - POND.x) / (POND.a - 26), b = (y - POND.y) / (POND.b - 12); return a * a + b * b < 1; }

  // The gate in the wall of the room, 230 x 340: glass, so a bit of the garden can be seen. n: creatures so far, one flower each.
  function gate(n) {
    var open = n >= OPEN, buds = times(OPEN, function (i) { var a = Math.PI * (1 - i / (OPEN - 1)), x = 115 + 104 * Math.cos(a), y = 112 - 100 * Math.sin(a), on = i < n; return on ? glow(x, y, 17, '#ffd6ea', .3) + each([0, 72, 144, 216, 288], function (k) { return g('translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + k + ')', o(0, -7, 5, 7, i % 2 ? '#ff9dc2' : '#ffe3f0')); }) + o(x, y, 4, 4, '#ffd23f') : o(x, y, 6, 8, '#4a9478') + o(x, y - 4, 3, 4, '#c98aa8'); });
    return '<defs><linearGradient id="gt-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#101650"/><stop offset="1" stop-color="#5a5fb8"/></linearGradient><clipPath id="gt-c"><path d="M27 340V112a88 88 0 0 1 176 0v228z"/></clipPath></defs>' + p('M10 340V112a105 105 0 0 1 210 0v228z', '#fff') + p('M10 340V112a105 105 0 0 1 210 0v228', null, 'rgba(60,30,90,.2)', 3) +
      '<g clip-path="url(#gt-c)">' + r(20, 10, 190, 330, 'url(#gt-s)') + moonAt(84, 90, 24) + each([[140, 60], [168, 104], [50, 150], [120, 130], [180, 150]], function (a) { return o(a[0], a[1], 2, 2, '#fff'); }) + p('M20 236Q70 196 120 226T210 214v130H20z', '#243069') + p('M20 262Q110 240 210 262v80H20z', '#2c6a5c') + o(100, 292, 60, 12, '#27509a') + o(84, 288, 16, 3, '#fff6d0', 'opacity=".8"') + r(168, 196, 14, 76, '#5a3a3a') + o(176, 176, 38, 32, '#2c6e62') + o(62, 214, 9, 11, '#ffb52e') + glow(62, 214, 22, '#ffb52e', .25) + o(136, 206, 9, 11, '#ff7fa8') + glow(136, 206, 22, '#ff7fa8', .25) + p('M50 330 100 60M64 336 112 78', null, '#fff', 7, 'opacity=".12"') + '</g>' +
      p('M115 24v316M27 180h176M27 262h176', null, '#fff', 8) + (open ? '' : p('M115 220q-30-22-58 4t-40 0M115 220q30-22 58 4t40 0M115 240q-26 20-54 2M115 240q26 20 54 2', null, '#3f8a6c', 7) + each([[70, 212], [40, 226], [160, 212], [190, 226], [78, 246], [152, 246]], function (a, i) { return p('M-11 0Q0-10 11 0 0 10-11 0z', '#57a57c', null, 0, 'transform="translate(' + a[0] + ' ' + a[1] + ') rotate(' + i * 40 + ')"'); }) + r(99, 216, 32, 28, '#ffd23f', 7, 'stroke="#b87a08" stroke-width="2"') + p('M106 217v-7q0-9 9-9t9 9v7', null, '#b87a08', 5) + o(115, 229, 4, 5, '#7a4a00')) + o(105, 200, 4, 7, '#c98d14') + o(125, 200, 4, 7, '#c98d14') + p('M10 340V112a105 105 0 0 1 210 0v228', null, '#4a9478', 6) + buds;
  }
  // The house, seen from the garden: 190 x 330, the way back in.
  function house() { return r(-600, -150, 790, 480, '#d98aa8') + p('M-640-140H214L150-290H-640z', '#7a3f5a') + p('M-600-60H190M-600 20H190M-600 100H190M-600 180H190M-600 260H190', null, '#c4789a', 3) + r(-600, 312, 790, 18, '#7f8bb8') + p('M14 330V96a81 81 0 0 1 162 0v234z', '#fff') + p('M28 330V98a67 67 0 0 1 134 0v232z', '#ffd98a') + p('M28 330v-60h134v60z', '#c98750') + r(56, 232, 78, 44, '#d93a52', 12) + r(48, 254, 94, 30, '#f05a70', 9) + p('M95 32v298M28 170h134', null, '#fff', 7) + glow(95, 180, 150, '#ffd97a', .08); }
  // The hedge the player looks over before it opens: leaves with a hole, 400 x 400 with a lot of leaves around it.
  function hedge() {
    var s = '<path fill-rule="evenodd" fill="#0f2f33" d="M-3000-3000H3400V3400H-3000zM200 44C320 40 372 118 364 206S290 352 198 356 32 300 36 196 90 48 200 44z"/>';
    return s + times(58, function (i) { var a = i * Math.PI / 29, k = 172 + luck(i, 31) * 34; return p('M-30 0Q0-24 30 0 0 24-30 0z', ['#1f5a4f', '#2c7560', '#17443f', '#3a8a6c'][i % 4], null, 0, 'transform="translate(' + (200 + k * Math.cos(a)).toFixed(0) + ' ' + (200 + k * Math.sin(a)).toFixed(0) + ') rotate(' + (i * 71 % 180) + ')"'); }) + times(120, function (i) { var a = luck(i, 32) * 7, k = 225 + luck(i, 33) * 480; return p('M-34 0Q0-26 34 0 0 26-34 0z', ['#17443f', '#1c5048', '#123a3a'][i % 3], null, 0, 'transform="translate(' + (200 + k * Math.cos(a)).toFixed(0) + ' ' + (200 + k * Math.sin(a)).toFixed(0) + ') rotate(' + (i * 53 % 180) + ')"'); });
  }
  // A ring to float in, over a creature's 128 x 126 drawing.
  function ring(i) { var c = ['#ff7fa8', '#ffd23f', '#5cc8e8', '#8be06a'][i % 4]; return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-3 -8 128 126" aria-hidden="true">' + o(60, 106, 66, 13, 'rgba(180,220,255,.4)') + p('M0 80a60 18 0 0 0 120 0v12a60 21 0 0 1-120 0z', c) + p('M16 91l-2 13 14 4 2-12zM52 98v14h16V98zM104 91l2 13-14 4-2-12z', '#fff') + p('M4 84a57 16 0 0 0 112 0', null, 'rgba(255,255,255,.45)', 3) + '</svg>'; }

  function sample(slot, id) {
    var fill = 'preserveAspectRatio="xMidYMid slice"';
    if (slot === 'g_sky') { var m = {}; m.g_sky = id; return svg(600, 450, skyArt(id, 600, 450, 420) + each(movers(m, 600, 640, 420), function (e) { return '<svg x="' + (e.cls === 'wish' ? (e.x + 340) % 560 : 0) + '" y="' + e.y + '" width="' + e.w + '" height="' + e.h + '" viewBox="0 0 ' + (e.box || [e.w, e.h]).join(' ') + '">' + e.art + '</svg>'; }), fill); }
    if (slot === 'g_ground') return svg(360, 270, g('translate(-600 0)', groundArt(id, 960, 270, -400)), fill);
    if (slot === 'g_lights') return svg(340, 255, r(0, 0, 340, 255, '#2a3580') + g('translate(0 60)', LIGHTS[id]()));
    if (slot === 'g_pond') return svg(660, 495, r(0, 0, 660, 495, '#1f5550') + g('translate(0 150)', pondArt(id, '')) + (id === 'fountain' ? g('translate(220 60)', fountain()) : ''));
    if (slot === 'g_tree') return svg(460, 345, r(0, 0, 460, 345, '#2a3580') + g('translate(0 -80)', treeArt(id)), fill);
    var t = THINGS[id], h = t[1] + 30, w = Math.max(h * 4 / 3, t[0] + 24);
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (t[0] - w) / 2 + ' -22 ' + w + ' ' + h + '" aria-hidden="true">' + r((t[0] - w) / 2, -22, w, h, '#24566a') + t[2] + '</svg>';
  }

  var api = { OPEN: OPEN, WIDE: WIDE, SPOTS: SPOTS, POND: POND, TREE: TREE, HOUSE: HOUSE, ITEMS: ITEMS, SLOTS: SLOTS, FIRST: FIRST, svg: svg, thing: thing, pieces: pieces, backdrop: backdrop, movers: movers, still: still, wet: wet, gate: gate, house: house, hedge: hedge, ring: ring, sample: sample };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Garden = api;
})(typeof self !== 'undefined' ? self : this);
