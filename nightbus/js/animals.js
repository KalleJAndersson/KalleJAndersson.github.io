/* Night Bus: the passengers, drawn the same on every phone. Animals.svg('🐻') gives a head in a 100 x 100 box.
 * Used by bus.js, for the solo game and the party. */
(function () {
  'use strict';
  var INK = '#2a2038';
  function o(x, y, rx, ry, fill, more) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + (ry || rx) + '" fill="' + fill + '" ' + (more || '') + '/>'; }
  function p(d, fill, stroke, w) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + (w || 4) + '" stroke-linecap="round" stroke-linejoin="round"' : '') + '/>'; }
  function both(f) { return f(1) + '<g transform="matrix(-1 0 0 1 100 0)">' + f(-1) + '</g>'; }
  function round(c, inner, y, r) { return both(function () { return o(22, y || 24, r || 16, 0, c) + o(22, (y || 24) + 1, (r || 16) * 0.56, 0, inner); }); }
  function pointed(c, inner) { return both(function () { return p('M12 46L14 8Q30 12 44 28Z', c) + p('M19 34L20 18Q29 22 36 30Z', inner); }); }
  function eyes(y, d, r) { return both(function () { return o(50 - (d || 17), y || 50, r || 5.6, (r || 5.6) * 1.15, INK) + o(48 - (d || 17), (y || 50) - 2.4, (r || 5.6) * 0.36, 0, '#fff'); }); }
  function cheeks(y) { return both(function () { return o(21, y || 64, 7, 4.6, '#ff7f8f', 'opacity=".45"'); }); }
  function head(c) { return o(50, 54, 40, 37, c) + o(50, 36, 24, 10, '#fff', 'opacity=".14"'); }
  function snout(c, nose, y) { y = y || 67; return o(50, y, 18, 13, c) + o(50, y - 6, 6.6, 4.8, nose || INK) + p('M50 ' + (y - 2) + 'v4M42 ' + (y + 2) + 'q4 5 8 0q4 5 8 0', null, INK, 2.8); }
  function mouth(y) { return p('M42 ' + y + 'q4 5 8 0q4 5 8 0', null, INK, 3); }
  function whiskers() { return both(function () { return p('M22 64L4 60M22 69L5 72', null, INK, 2); }); }

  var DRAW = {
    '🐻': function () { return round('#9a5f38', '#e0a878') + head('#a96b40') + snout('#efc89c') + eyes() + cheeks(); },
    '🦊': function () { return pointed('#f07b2c', '#5a2b1c') + head('#f58a35') + p('M11 60Q30 54 50 72Q70 54 89 60Q82 91 50 91Q18 91 11 60Z', '#fff4e4') + o(50, 70, 6.6, 5, INK) + mouth(77) + eyes(50, 19) + cheeks(66); },
    '🐸': function () { return both(function () { return o(26, 26, 17, 0, '#58b64a'); }) + head('#66c556') + both(function () { return o(26, 25, 11.5, 0, '#fff') + o(28, 26, 6, 7, INK) + o(26, 23, 2.2, 0, '#fff'); }) + p('M24 64Q50 88 76 64', null, '#23572b', 4) + cheeks(62) + o(45, 52, 2, 0, '#23572b') + o(55, 52, 2, 0, '#23572b'); },
    '🐰': function () { return both(function () { return o(33, 22, 11, 23, '#f3ecf4', 'transform="rotate(-9 33 22)"') + o(33, 24, 5.6, 16, '#ffb0c4', 'transform="rotate(-9 33 24)"'); }) + o(50, 60, 37, 33, '#fbf6fb') + eyes(58) + o(50, 67, 5, 3.8, '#ff7f9c') + mouth(73) + p('M46 77h8v7h-8Z', '#fff', '#d8cbdc', 1.6) + cheeks(70); },
    '🐷': function () { return both(function () { return p('M14 34L16 12Q34 14 42 26Z', '#f07fa2'); }) + head('#ffa9c1') + o(50, 64, 17, 13, '#f57fa3') + o(44, 64, 3.4, 5, '#a83c63') + o(56, 64, 3.4, 5, '#a83c63') + eyes(47, 20) + p('M43 82q7 5 14 0', null, '#a83c63', 3); },
    '🐼': function () { return both(function () { return o(20, 24, 15, 0, '#2c2838'); }) + head('#fbfaf6') + both(function () { return o(31, 51, 12, 14, '#2c2838', 'transform="rotate(24 31 51)"'); }) + both(function () { return o(33, 50, 5.4, 6, '#fff') + o(34, 51, 3.4, 4, INK); }) + o(50, 65, 6.4, 4.6, INK) + mouth(72) + cheeks(72); },
    '🐯': function () { return round('#f4a62a', '#fff0d2') + head('#ffb93c') + both(function () { return p('M10 48l15 3M11 60l13 0M15 72l11-3', null, '#4a2a18', 5) + p('M40 19l3 11', null, '#4a2a18', 5); }) + p('M50 17v15', null, '#4a2a18', 5) + o(50, 70, 21, 15, '#fff6e2') + o(50, 63, 7, 5, '#e2607a') + mouth(71) + eyes(49, 17); },
    '🐔': function () { return p('M36 22Q32 4 43 9Q48 -3 54 8Q68 3 64 22Z', '#e6393f') + head('#fffdf6') + p('M37 58L50 50L63 58L50 72Z', '#ffb52e') + p('M37 58H63', null, '#d98516', 2.6) + o(50, 78, 6, 9, '#e6393f') + eyes(47, 20) + cheeks(60); },
    '🐮': function () { return both(function () { return p('M22 24Q12 14 18 4Q30 8 33 20Z', '#ecd9b4') + o(11, 36, 13, 8, '#3a3340', 'transform="rotate(20 11 36)"'); }) + o(50, 52, 34, 36, '#fdfaf4') + p('M19 38Q24 17 44 18Q46 44 30 56Q19 54 19 38Z', '#3a3340') + o(50, 74, 27, 16, '#ffb3bf') + o(41, 73, 3.6, 4.6, '#a84a5c') + o(59, 73, 3.6, 4.6, '#a84a5c') + both(function () { return o(34, 47, 7, 8, '#fff') + o(35, 48, 4.8, 6, INK); }); },
    '🐵': function () { return both(function () { return o(12, 52, 13, 0, '#7a4a2e') + o(13, 52, 7.6, 0, '#f0bf92'); }) + head('#8a5636') + p('M50 38Q38 24 26 36Q16 52 26 66Q22 90 50 90Q78 90 74 66Q84 52 74 36Q62 24 50 38Z', '#f6cda2') + eyes(50, 13) + o(46, 64, 2, 0, '#7a4a2e') + o(54, 64, 2, 0, '#7a4a2e') + p('M36 74Q50 86 64 74', null, '#7a4a2e', 3.6); },
    '🐨': function () { return both(function () { return o(15, 34, 19, 0, '#8d9bb0') + o(15, 36, 11, 0, '#f2dbe3'); }) + head('#a3b1c4') + eyes(50, 20) + o(50, 60, 9, 13, INK) + o(47, 53, 2.6, 4, '#fff', 'opacity=".45"') + p('M42 79q8 6 16 0', null, INK, 3) + cheeks(67); },
    '🦁': function () { var m = ''; for (var i = 0; i < 12; i++) m += o(50 + Math.cos(i * 0.5236) * 34, 52 + Math.sin(i * 0.5236) * 33, 14, 0, i % 2 ? '#b85a1e' : '#cc6a24'); return m + o(50, 54, 33, 31, '#ffc956') + snout('#fff0cf', '#7a3a1c', 68) + eyes(50, 14) + cheeks(62); },
    '🐶': function () { return head('#e9bd84') + p('M50 18Q66 18 68 38Q68 54 56 58Q50 40 50 18Z', '#fff3df') + both(function () { return p('M24 20Q2 18 3 48Q4 70 17 68Q27 54 30 28Z', '#8a5430'); }) + snout('#fff3df', INK, 69) + p('M46 78h8v6q-4 6-8 0Z', '#ff7a8c') + eyes(50, 15); },
    '🐱': function () { return pointed('#4b4470', '#ff9fb4') + head('#5a5285') + both(function () { return o(32, 51, 9, 10, '#d9f27c') + o(33, 51, 3.4, 8, INK); }) + p('M45 63h10l-5 6Z', '#ff9fb4') + p('M42 72q4 5 8 0q4 5 8 0', null, '#fff', 3) + both(function () { return p('M22 66L4 62M22 71L5 75', null, '#cfc8f0', 2); }); },
    '🐭': function () { return both(function () { return o(19, 26, 20, 0, '#b9a7c4') + o(19, 27, 12.5, 0, '#ffc2d2'); }) + o(50, 58, 34, 31, '#cdbdd6') + eyes(54, 14) + o(50, 68, 6, 5, '#ff6f91') + mouth(76) + whiskers(); },
    '🦉': function () { return both(function () { return p('M13 42L16 10Q32 14 44 26Z', '#6d4a8f'); }) + head('#7d57a3') + both(function () { return o(33, 48, 18, 0, '#f6e7ff') + o(34, 48, 10.5, 0, '#ffc93a') + o(34, 48, 6, 0, INK) + o(32, 45, 2, 0, '#fff'); }) + p('M43 57L57 57L50 72Z', '#ff9d2e') + p('M34 79l5 5 5-5M46 82l4 4 4-4M56 79l5 5 5-5', null, '#c9a6e8', 3); },
    '🦔': function () { return p('M50 4L58 13L69 6L73 17L86 16L85 29L96 34L90 45L98 56L88 62L90 76L10 76L12 62L2 56L10 45L4 34L15 29L14 16L27 17L31 6L42 13Z', '#6a4630') + o(50, 60, 32, 30, '#f2cfa2') + eyes(56, 13) + o(50, 67, 6.4, 5, INK) + p('M42 76q8 7 16 0', null, INK, 3) + cheeks(68); }
  };
  window.Animals = {
    has: function (a) { return !!DRAW[a]; },
    inner: function (a) { return DRAW[a] ? DRAW[a]() : ''; },
    svg: function (a) { return DRAW[a] ? '<svg class="an" viewBox="0 0 100 100" aria-hidden="true">' + DRAW[a]() + '</svg>' : a; }
  };
})();
