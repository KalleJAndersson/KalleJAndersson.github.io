/* 🪜 Upstairs in the player's room (cabin.html): more places for things, things to hang on the wall, and all the trophies.
 *
 * Kalle, 28 Dec 2026: "make our room even bigger, or somehow make room for more decoration and trophies". The room itself is
 * a long walk on a phone already, so there is a second floor. The room below is as it was, also in links that were sent before.
 *
 * shared/room.js needs this file first, as it needs shared/garden.js: it adds ITEMS to its own list.
 * In "mb.room": the SLOTS below, l_spots: what stands in the PLACES, l_hangs: what hangs in the HOOKS, up: how far the player is (cabin.html).
 * It opens at OPEN badges (Kalle, 28 Dec 2026): with fewer they all fit downstairs.
 * The things, walls, floors, rugs, lamps and views are those of the room. A NEW THING TO HANG: one line in ITEMS, with its
 * drawing in HANGS. No DOM here. The units are those of the room. */
(function (root) {
  'use strict';
  function r(x, y, w, h, fill, rx, more) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (rx ? ' rx="' + rx + '"' : '') + ' fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  function o(x, y, a, b, fill, more) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  function p(d, fill, stroke, w, more) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" stroke-linejoin="round"' : '') + (more ? ' ' + more : '') + '/>'; }
  function g(at, s) { return '<g transform="' + at + '">' + s + '</g>'; }
  function each(list, f) { return list.map(f).join(''); }
  function star(x, y, s, fill) { return p('M0-10 2.900-3.500 10-3 4.600 1.700 6.200 8.700 0 5-6.200 8.700-4.600 1.700-10-3-2.900-3.500z', fill, null, 0, 'transform="translate(' + x + ' ' + y + ') scale(' + s + ')"'); }

  // ---------- what can hang on the wall: 160 x 160 ----------
  var HEART = 'M80 136C8 86 24 26 56 26 70 26 78 36 80 46 82 36 90 26 104 26 136 26 152 86 80 136z';
  var HANGS = {
    clock: o(83, 85, 68, 68, 'rgba(20,8,40,.25)') + o(80, 80, 68, 68, '#ff53a6') + o(80, 80, 56, 56, '#fffdf7') + each([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], function (i) { return g('rotate(' + i * 30 + ' 80 80)', r(78, 28, 4, i % 3 ? 7 : 13, '#2a2470', 2)); }) + p('M80 80V46M80 80l24 14', null, '#2a2470', 6) + o(80, 80, 6, 6, '#ff53a6'),
    map: p('M12 30l44-12 48 12 44-12v112l-44 12-48-12-44 12z', '#f3ddb0') + p('M56 18v112M104 30v112', null, '#d9b980', 3) + p('M30 60q20-20 34 0t36 6 28-22', null, '#6cbf8b', 14, 'opacity=".5"') + p('M30 108q18-26 40-12t42-18', null, '#c8574f', 5, 'stroke-dasharray="3 11"') + p('M112 66l18 18M130 66l-18 18', null, '#e0245e', 7),
    plants: each([[34, 20], [80, 0], [126, 28]], function (a) { return p('M' + a[0] + ' 0V' + (54 + a[1]), null, '#a9743f', 3) + g('translate(' + a[0] + ' ' + (62 + a[1]) + ')', p('M0 0Q-26 6-22 42M0 0Q24 10 18 50M0 0q-6 20-2 40', null, '#3f9a55', 7) + each([[-22, 24], [-21, 40], [18, 30], [18, 48], [-3, 40]], function (l) { return o(l[0], l[1], 9, 6, '#5cc070'); }) + p('M-20-14h40l-6 26h-28z', '#e8804a') + r(-22, -18, 44, 8, '#f39a62', 3)); }),
    dartboard: o(83, 85, 70, 70, 'rgba(20,8,40,.25)') + o(80, 80, 70, 70, '#2b2340') + each([[60, '#fff3dc'], [46, '#e2405a'], [32, '#fff3dc'], [18, '#2fa866'], [8, '#e2405a']], function (a) { return o(80, 80, a[0], a[0], a[1]); }) + p('M84 78l34-30', null, '#ffd23f', 5) + p('M114 40l14-4-4 14-8 8-10-10z', '#3b72e0') + p('M58 96l-24 26', null, '#ffd23f', 5) + p('M38 128l-14 4 4-14 8-8 10 10z', '#8f56d8'),
    kite: p('M80 6l46 52-46 62-46-62z', '#ffd23f') + p('M80 6l46 52H80z', '#ff7a5c') + p('M80 58v62L34 58z', '#5cb8f0') + p('M80 6v114M34 58h92', null, '#fff', 3) + p('M80 120q26 10 6 22t18 16', null, '#8f56d8', 3) + p('M88 132l16-6-2 14zM84 148l-14-6 2 14z', '#ff53a6'),
    guitar: g('rotate(24 80 80)', r(73, 0, 14, 84, '#6b3a1f', 3) + r(68, -8, 24, 22, '#8a5230', 4) + p('M56 78q24-14 48 0 8 18 2 26 16 22-2 42-24 14-48 0-18-20-2-42-6-8 2-26z', '#e8743a') + o(80, 110, 15, 15, '#4a2412') + r(64, 134, 32, 7, '#4a2412', 2) + p('M76 4v132M80 4v132M84 4v132', null, '#fff3dc', 1.200)),
    neon: r(2, 14, 156, 136, '#1d1240', 14) + p(HEART, null, '#ff2d95', 16, 'opacity=".28"') + p(HEART, null, '#ff8fc8', 6, 'class="glow"') + star(26, 34, .9, '#fff36b') + star(134, 128, .9, '#8ff5ff'),
    fish: r(4, 40, 152, 88, '#8a5230', 40) + r(10, 46, 140, 76, '#a4683f', 34) + p('M106 82l34-22q-8 22 0 44z', '#2f8fc0') + o(76, 82, 46, 25, '#5cb8f0') + p('M48 98q26 12 56-4-24 18-56 4z', '#cfeeff') + p('M66 58q16-14 30 2z', '#2f8fc0') + o(48, 76, 8, 8, '#fff') + o(46, 76, 4, 4, '#2a2470') + p('M34 90q8 6 14 0', null, '#1f6f98', 4),
    cuckoo: p('M80 8L6 64h148z', '#8f3a2a') + r(28, 58, 104, 74, '#c98345', 4) + p('M80 8L6 64h14L80 20l60 44h14z', '#b5513a') + r(64, 30, 32, 26, '#4a2412', 12) + p('M70 48q0-12 12-12 10 0 10 12z', '#ffd23f') + p('M68 44l-10 3 10 4z', '#ff7a2a') + o(80, 45, 2, 2, '#2a2470') + o(80, 96, 28, 28, '#fff6e0') + p('M80 96V78M80 96l12 6', null, '#4a2412', 5) + p('M56 132v16M104 132v22', null, '#8a6a3a', 3) + o(56, 152, 6, 8, '#6b7a3a') + o(104, 154, 6, 6, '#6b7a3a'),
    wreath: each([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], function (i) { return g('rotate(' + i * 360 / 14 + ' 80 80)', o(80, 26, 22, 17, i % 2 ? '#2f9a55' : '#3fae66') + (i % 2 ? o(80, 28, 6, 6, '#e2405a') : '')); }) + p('M80 132q-28-22-36-2t36 6q28 14 36-6t-36 2z', '#e2405a') + p('M74 136l-12 22M86 136l12 22', null, '#c42c46', 8) + o(80, 134, 8, 8, '#ff7a8f'),
    moon: o(80, 80, 78, 78, '#ffe9a8', 'opacity=".2" class="glow"') + p('M104 16A66 66 0 1 0 142 108 54 54 0 0 1 104 16z', '#ffe27a') + p('M52 78q6 6 12 0M84 88q6 6 12 0', null, '#b8860b', 4) + p('M64 106q8 8 18 4', null, '#b8860b', 4) + star(124, 50, 1.300, '#fff6d0') + star(140, 78, .7, '#fff6d0'),
    joystick: r(6, 6, 148, 148, '#b87a08', 14) + r(13, 13, 134, 134, '#3b2a7a', 10) + o(80, 116, 50, 14, '#8f5a00') + r(30, 94, 100, 22, '#f6c02c', 8) + r(73, 52, 14, 46, '#ffe98f', 4) + o(80, 44, 22, 22, '#f6c02c') + o(73, 37, 7, 6, '#fff6d0') + star(34, 38, 1, '#ffe98f') + star(126, 38, 1, '#ffe98f'),
    portal: o(80, 80, 76, 76, '#8f7bff', 'opacity=".3" class="glow"') + o(80, 80, 66, 66, '#2a1a7a') + p('M80 20A60 60 0 1 1 22 92 48 48 0 1 1 116 100 34 34 0 1 1 58 70 22 22 0 0 1 92 78', null, '#6ff0ff', 8) + p('M80 30A50 50 0 0 1 126 96', null, '#ff8fe0', 7) + star(48, 44, .8, '#fff') + star(122, 116, .8, '#fff') + star(80, 82, .7, '#fff'),
    dragon: p('M16 16q32 12 64-8 32 20 64 8 8 88-64 142Q8 104 16 16z', '#b8860b') + p('M26 28q28 8 54-8 26 16 54 8 4 72-54 116-58-44-54-116z', '#a3241f') + p('M50 96q-8-40 28-50l-6-14 18 12q26 6 26 28l-20 8q18 8 14 28-8 20-34 18 18-10 10-22-14-10-22 4 2-16 10-22-16 0-24 10z', '#ffd23f') + o(92, 58, 4, 4, '#a3241f')
  };
  var ITEMS = [
    ['clock', 'Wall clock'], ['map', 'Treasure map'], ['plants', 'Hanging plants'], ['dartboard', 'Dartboard', 'games', 10], ['kite', 'Kite', 'days', 3], ['guitar', 'Guitar', 'mins', 45], ['neon', 'Neon heart', 'points', 40],
    ['wreath', 'Christmas wreath', 'xmas', 1], ['fish', 'The big fish', 'badges', 15], ['cuckoo', 'Cuckoo clock', 'points', 90], ['moon', 'Moon lamp', 'points', 175], ['joystick', 'Golden joystick', 'points', 350], ['portal', 'Magic portal', 'points', 800], ['dragon', 'Dragon shield', 'points', 1500]
  ].map(function (a) { return ['hang'].concat(a); });
  // Each of them chooses among what the room has in the slot to the right.
  var OF = { l_wall: 'wall', l_floor: 'floor', l_rug: 'rug', l_lights: 'lights', l_view: 'view' }, SLOTS = Object.keys(OF), PLACES = 9, HOOKS = 4, OPEN = 25;
  var FIRST = { l_wall: 'flowers', l_floor: 'wood', l_rug: 'sheep', l_lights: 'flags', l_view: 'space', l_spots: ['', '', '', 'fireplace', '', 'armchair', '', '', ''], l_hangs: ['', 'clock', 'map', ''] };

  // ---------- how wide it is: it grows with what the player has won ----------
  var ROWS = 3, PINS = 48, STAIRS = 250, MID = 1120, BOARD = 648;
  // n: { cups, records, pets, badges, titles }, least: how wide the screen is. All x are the middle, but for cups, records, pets, badges and titles (0: none up here): where they begin.
  function plan(n, least) {
    var b = { cupCols: Math.max(6, Math.ceil(n.cups / ROWS)), recCols: Math.max(4, Math.ceil(n.records / 2)), petCols: Math.max(3, Math.ceil(n.pets / 2)), boards: Math.max(1, Math.ceil(n.badges / PINS)), titleCols: n.titles ? Math.max(2, Math.ceil(n.titles / 2)) : 0 };
    var cw = b.cupCols * 72 + 60, rw = b.recCols * 96 + 50, pw = b.petCols * 118 + 50, bw = b.boards * (BOARD + 30) + 30, tw = b.titleCols ? b.titleCols * 104 + 76 : 0, w = STAIRS + cw + rw + MID + pw + bw + tw;
    b.pad = Math.max(0, (least - w) / 2); b.w = w + 2 * b.pad;
    b.stairs = b.pad + STAIRS / 2; b.cups = b.pad + STAIRS; b.records = b.cups + cw; var m0 = b.records + rw; b.mid = m0 + MID / 2; b.pets = m0 + MID; b.badges = b.pets + pw; b.titles = tw && b.badges + bw; b.r1 = b.badges + bw + tw;
    b.spots = [b.cups + cw / 2 - 120, b.cups + cw / 2 + 120, b.records + rw / 2, b.mid - 390, b.mid, b.mid + 390, b.pets + pw / 2, b.badges + 170, b.badges + 510];
    b.hooks = [b.mid - 440, b.mid - 245, b.mid + 245, b.mid + 440];
    b.posts = [b.cups, b.records, m0, b.pets, b.badges].concat(tw ? b.titles : []);
    return b;
  }

  // ---------- drawings ----------
  // Hangs across the stairs until they open, 200 x 330.
  function rope() { return r(14, 96, 172, 226, 'rgba(24,12,48,.42)') + each([22, 178], function (x) { return r(x - 6, 196, 12, 126, '#c98d14', 4) + o(x, 192, 12, 12, '#ffd65a') + r(x - 14, 314, 28, 10, '#a3700c', 5); }) + p('M22 214Q100 292 178 214', null, '#8a1238', 17) + p('M22 211Q100 288 178 211', null, '#e0245e', 9); }
  function svg(w, h, art) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true">' + art + '</svg>'; }
  // The stairs, seen through an arch in the wall: 200 x 330. up: from the room, else from here down to it.
  function stairs(up) {
    var s = p('M0 330V96Q0 0 100 0t100 96v234z', '#8f5427') + p('M14 330V98Q14 14 100 14t86 84v232z', up ? '#ffe2a0' : '#2b1a4a'), n = 8;
    for (var i = n - 1; i >= 0; i--) {
      var k = i / n, w = 172 - 74 * k, y = up ? 330 - 30 * i - 30 + i * i * .9 : 330 - (n - i) * 14, h = up ? 34 : 14, c = ['#c98345', '#b87238'][i % 2];
      if (up) s += r((100 - w / 2).toFixed(1), y.toFixed(1), w.toFixed(1), h, c) + r((100 - w / 2).toFixed(1), y.toFixed(1), w.toFixed(1), 7, '#eab078');
      else s += r((100 - (98 + 74 * k) / 2).toFixed(1), y.toFixed(1), (98 + 74 * k).toFixed(1), h, c) + r((100 - (98 + 74 * k) / 2).toFixed(1), y.toFixed(1), (98 + 74 * k).toFixed(1), 5, '#eab078');
    }
    return s + (up ? o(100, 66, 60, 44, '#fff6d0', 'opacity=".55"') : r(14, 196, 172, 9, '#eab078', 4) + each([24, 58, 92, 126, 160], function (x) { return r(x, 200, 9, 130, '#c98345', 3); })) + r(0, 322, 200, 8, 'rgba(40,16,8,.35)');
  }
  // Wooden beams under the roof and between the parts of the wall.
  function beams(w, wall, posts) {
    var post = function (x) { return r(x - 11, 20, 22, wall - 20, '#9a5f33') + r(x - 11, 20, 6, wall - 20, '#b87a45') + p('M' + (x - 9) + ' 96L' + (x - 68) + ' 26h22L' + (x - 9) + ' 70zM' + (x + 9) + ' 96L' + (x + 68) + ' 26h-22L' + (x + 9) + ' 70z', '#9a5f33'); };
    return each(posts, post) + r(0, 0, w, 28, '#8a5230') + r(0, 0, w, 7, '#b87a45') + r(0, 28, w, 5, 'rgba(40,16,8,.25)');
  }
  // The cupboard behind the cups: w wide, 262 high, its shelves at 84, 168 and 252.
  function cupboard(w) { return r(4, 8, w, 262, 'rgba(20,8,40,.25)', 8) + r(0, 0, w, 262, '#8a5230', 8) + each([0, 1, 2], function (i) { return r(10, 9 + i * 84, w - 20, 75, '#5e3520') + r(10, 9 + i * 84, w - 20, 9, 'rgba(0,0,0,.25)') + r(4, 83 + i * 84, w - 8, 10, '#c98345', 2); }); }
  // A monthly trophy: a star in gold, silver or bronze, 92 x 106.
  function month(place) { var c = [['#ffd54a', '#fff3b0', '#c98d14'], ['#cfd4e2', '#fff', '#8389a0'], ['#d9935c', '#ffd9b8', '#93562a']][place - 1]; return svg(92, 106, p('M46 5 57 30 84 33 64 51 70 78 46 64 22 78 28 51 8 33 35 30z', c[0], c[2], 3) + p('M46 14 54 35 46 58 28 68 33 49 19 37 38 35z', c[1], null, 0, 'opacity=".6"') + p('M41 66h10v14H41z', c[2]) + r(18, 79, 56, 24, '#4a2a63', 5)); }
  // On the button in the room: stairs going up, or down.
  function sign(up) { return svg(48, 48, p(up ? 'M10 37h8v-8h8v-8h8v-8h6' : 'M10 13h8v8h8v8h8v8h6', null, '#fff', 5) + p(up ? 'M14 20v-9M9 15l5-5 5 5' : 'M35 10v9M30 15l5 5 5-5', null, '#fff36b', 4)); }

  var api = { ITEMS: ITEMS, OF: OF, SLOTS: SLOTS, PLACES: PLACES, HOOKS: HOOKS, FIRST: FIRST, HANGS: HANGS, PINS: PINS, BOARD: BOARD, ROWS: ROWS, plan: plan, svg: svg, OPEN: OPEN, stairs: stairs, rope: rope, beams: beams, cupboard: cupboard, month: month, sign: sign };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Loft = api;
})(typeof self !== 'undefined' ? self : this);
