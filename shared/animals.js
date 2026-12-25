/* Animal and people heads (Night Bus passengers, Ferry Tales passengers), drawn the same on every phone. Animals.svg('🐻') gives a head in a 100 x 100 box.
 * Animals.img('🐻') gives the same as a picture for a canvas. */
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

  function person(hair) { return (hair ? o(50, 40, 40, 34, hair) : '') + both(function () { return o(14, 56, 7, 9, '#f5bf94'); }) + o(50, 56, 35, 35, '#ffd2a8') + (hair ? p('M15 50Q18 18 50 18Q82 18 85 50Q70 32 50 34Q30 32 15 50Z', hair) : '') + eyes(56, 15) + o(50, 65, 4, 3, '#f0a77c') + p('M41 74Q50 83 59 74', null, INK, 3.4) + cheeks(68); }
  function glasses() { return both(function () { return '<circle cx="35" cy="56" r="11" fill="rgba(255,255,255,.25)" stroke="#7a5a8c" stroke-width="3.4"/>'; }) + p('M46 55Q50 52 54 55', null, '#7a5a8c', 3.4); }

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
    '🦔': function () { return p('M50 4L58 13L69 6L73 17L86 16L85 29L96 34L90 45L98 56L88 62L90 76L10 76L12 62L2 56L10 45L4 34L15 29L14 16L27 17L31 6L42 13Z', '#6a4630') + o(50, 60, 32, 30, '#f2cfa2') + eyes(56, 13) + o(50, 67, 6.4, 5, INK) + p('M42 76q8 7 16 0', null, INK, 3) + cheeks(68); },
    // ---------- Ferry Tales ----------
    '🐺': function () { return pointed('#6d7a92', '#d9a9b8') + head('#8592ab') + p('M12 56Q30 52 50 68Q70 52 88 56Q84 91 50 91Q16 91 12 56Z', '#eef1f8') + p('M50 20L42 40L50 48L58 40Z', '#6d7a92') + o(50, 68, 7.6, 5.6, INK) + mouth(76) + p('M41 80l3 6 3-5M59 80l-3 6-3-5', '#fff') + eyes(50, 18) + p('M24 40l13 4M76 40l-13 4', null, '#4a556c', 4); },
    '🐐': function () { return both(function () { return p('M36 24Q24 14 26 -2Q42 4 46 22Z', '#c9a26a') + o(10, 44, 15, 8, '#e9dcc8', 'transform="rotate(24 10 44)"') + o(10, 45, 9, 4, '#ffb7c0', 'transform="rotate(24 10 45)"'); }) + p('M42 84Q50 108 58 84Z', '#e9dcc8') + o(50, 52, 31, 35, '#fffaf0') + o(50, 24, 13, 9, '#e9dcc8') + o(50, 73, 19, 14, '#f3e3cc') + p('M44 67l6 6 6-6', null, '#a8705a', 4) + mouth(74) + eyes(49, 16) + cheeks(62); },
    '🐤': function () { return p('M44 20Q38 4 50 8Q52 -2 60 6Q66 12 56 20Z', '#ffb92e') + head('#ffd94a') + p('M38 60Q50 50 62 60Q50 74 38 60Z', '#ff8f2e') + p('M38 60Q50 64 62 60', null, '#c9601a', 2.4) + eyes(48, 20) + cheeks(62); },
    '🐕': function () { return both(function () { return p('M24 26Q2 24 6 52Q8 68 20 64Q30 50 32 34Z', '#8a4f2b'); }) + head('#c98347') + p('M50 18Q38 30 40 52Q50 60 60 52Q62 30 50 18Z', '#fff4e2') + snout('#fff4e2') + eyes(50, 20) + p('M44 80Q50 96 57 80Z', '#ff7f8f') + cheeks(66); },
    '🧑‍🌾': function () { return person('#7a4726') + p('M2 34Q50 10 98 34Q92 44 50 40Q8 44 2 34Z', '#e0a63a') + p('M24 28Q26 0 50 0Q74 0 76 28Q50 36 24 28Z', '#f4c65a') + p('M25 24Q50 32 75 24L76 30Q50 38 24 30Z', '#d9534a'); },
    '👴': function () { return both(function () { return o(17, 46, 10, 15, '#eef0f5'); }) + person(null) + p('M20 62Q26 98 50 98Q74 98 80 62Q66 72 50 68Q34 72 20 62Z', '#f7f8fc') + p('M32 68Q42 60 50 67Q58 60 68 68Q60 76 50 71Q40 76 32 68Z', '#dfe3ee') + glasses(); },
    '👵': function () { return o(50, 8, 17, 14, '#dfe3ee') + o(50, 34, 39, 30, '#eef0f5') + person(null) + p('M14 50Q14 20 50 20Q86 20 86 50Q74 30 50 34Q26 30 14 50Z', '#eef0f5') + glasses(); },
    '👧': function () { return both(function () { return o(10, 62, 13, 19, '#a35a26') + o(14, 46, 6, 5, '#ff5f8f'); }) + person('#a35a26'); },
    '👦': function () { return person('#4a2f22') + p('M20 34Q18 8 48 10Q66 -2 82 20Q86 30 82 40Q66 26 46 30Q30 28 20 34Z', '#5b3a29'); },
    '🥬': function () { return o(50, 56, 42, 38, '#4f9e3f') + p('M10 50Q20 18 48 22Q34 52 48 92Q12 88 10 50Z', '#74c355') + p('M90 50Q80 18 52 22Q66 52 52 92Q88 88 90 50Z', '#74c355') + p('M50 18Q80 34 74 66Q66 90 50 92Q34 90 26 66Q20 34 50 18Z', '#a8e07a') + p('M50 26V84M50 48L34 36M50 48L66 36M50 66L32 54M50 66L68 54', null, '#e6f8c8', 4) + eyes(60, 12, 5) + p('M44 71Q50 77 56 71', null, INK, 3); },
    '🧀': function () { return p('M8 56L70 20Q92 26 94 52L94 82L8 86Z', '#ffc93c') + p('M8 56L70 20Q92 26 94 52Z', '#ffe27a') + o(30, 72, 8, 7, '#e59a1e') + o(76, 72, 7, 6, '#e59a1e') + o(66, 38, 8, 4.6, '#f2b52e') + eyes(66, 9, 4.6) + p('M48 74Q53 79 58 74', null, INK, 3); },
    '🌽': function () { var m = p('M50 4Q76 22 72 62Q66 90 50 92Q34 90 28 62Q24 22 50 4Z', '#ffd23f'); for (var y = 0; y < 5; y++) for (var x = 0; x < 3; x++) m += o(39 + x * 11, 24 + y * 11, 4.4, 4, '#ffb52e'); return m + p('M48 96Q10 92 14 44Q38 58 48 96Z', '#5fae46') + p('M52 96Q90 92 86 44Q62 58 52 96Z', '#79c653') + eyes(44, 10, 4.6) + p('M45 53Q50 59 55 53', null, INK, 3); },
    '🥕': function () { return both(function () { return p('M50 28Q26 20 26 0Q44 2 50 22Z', '#5fae46'); }) + p('M50 26Q46 10 50 -4Q56 10 52 26Z', '#79c653') + p('M24 34Q50 18 76 34Q78 60 52 98Q48 98 46 96Q22 58 24 34Z', '#ff8a2e') + p('M28 62l12 0M72 54l-12 0M42 80l10 0', null, '#d9641a', 4) + eyes(44, 11, 5) + p('M44 54Q50 60 56 54', null, INK, 3); },
    '🍯': function () { return p('M22 22Q4 40 10 72Q14 94 32 94H68Q86 94 90 72Q96 40 78 22Z', '#f2a42a') + p('M20 26Q30 50 38 34Q46 60 54 34Q64 52 70 36Q76 44 82 28L78 20H22Z', '#ffe58a') + p('M16 10h68v14H16Z', '#a3683a', '#a3683a', 5) + eyes(62, 13, 5) + p('M43 73Q50 80 57 73', null, INK, 3) + cheeks(72); }
  };
  DRAW['🐈'] = DRAW['🐱']; DRAW['🐇'] = DRAW['🐰'];
  var pics = {};
  window.Animals = {
    has: function (a) { return !!DRAW[a]; },
    inner: function (a) { return DRAW[a] ? DRAW[a]() : ''; },
    img: function (a) {
      if (!pics[a]) { pics[a] = new Image(); pics[a].src = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="220" viewBox="0 -10 100 110">' + this.inner(a) + '</svg>'); }
      return pics[a];
    },
    svg: function (a) { return DRAW[a] ? '<svg class="an" viewBox="0 0 100 100" overflow="visible" aria-hidden="true">' + DRAW[a]() + '</svg>' : a; }
  };
})();
