/* Made by afterhours/tools/pack.js from the drawings of the other games: change them there, not here. */
(function (root) {
'use strict';
var MAKE = {
_art: function (window) {
/* artkit.js: short drawing helpers on top of playkit.js, for games whose pictures are drawn in code
 * (greaseglory, lootbehold, outtolaunch). Load after playkit.js.
 *
 *   A.P(c, path, fill, stroke, width)   an SVG path          A.R / A.O / A.D   rounded box, oval, disc
 *   A.lin(c, y0, y1, a, b, ...)         gradient downwards    A.both(f)         f(-1), f(1): left and right alike
 *   A.unit(key, w, h, size, draw)       a picture made once: draw around 0, 0 in w x h, shown at `size` per 100
 *   A.put(c, pic, x, y, scale, turn)    copies a picture with its middle at x, y
 *   A.sticker(key, size, draw, rim, look)  the same with a pale rim, so it stands out from what lies under it
 *   A.word(text, size, color, rim)      big letters with a rim, as a picture
 *   A.glow(size, color)                 soft light                A.rnd(i)      the same "random" number every time
 * Pictures are made at 2 dots per pixel; A.put counts on that. */
(function (root) {
  'use strict';
  var K = root.PlayKit, FONT = 'ui-rounded, "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif';
  function P(c, d, fill, stroke, w) { var p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w || 3; c.lineCap = c.lineJoin = 'round'; c.stroke(p); } }
  function R(c, x, y, w, h, r, fill) { K.box(c, x, y, w, h, r); c.fillStyle = fill; c.fill(); }
  function O(c, x, y, rx, ry, fill, rot) { K.oval(c, x, y, rx, ry, fill, rot); }
  function D(c, x, y, r, fill) { K.disc(c, x, y, r, fill); }
  function ring(c, x, y, r, color, w) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.stroke(); }
  function lin(c, y0, y1) { var g = c.createLinearGradient(0, y0, 0, y1), n = arguments.length - 3; for (var i = 0; i < n; i++) g.addColorStop(n > 1 ? i / (n - 1) : 0, arguments[i + 3]); return g; }
  function both(f) { f(-1); f(1); }
  function at(c, x, y, k, f, a, b) { c.save(); c.translate(x, y); c.scale(k, k); f(c, a, b); c.restore(); }
  function rnd(i) { var a = Math.sin(i * 127.1 + 3.7) * 43758.5; return a - Math.floor(a); }
  function unit(key, w, h, size, f) { return K.pic(key + '@' + Math.round(size), w * size / 100, h * size / 100, function (c) { c.scale(size / 100, size / 100); c.translate(w / 2, h / 2); f(c); }); }
  function put(c, pic, x, y, k, rot) {
    var w = pic.width / 2 * (k === undefined ? 1 : k), h = pic.height / 2 * (k === undefined ? 1 : k);
    if (rot) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(pic, -w / 2, -h / 2, w, h); c.restore(); } else c.drawImage(pic, x - w / 2, y - h / 2, w, h);
  }
  function word(t, size, color, rim) {
    t = String(t);
    return K.pic('w' + t + color + rim + Math.round(size), size * (0.72 * t.length + 1), size * 1.5, function (c) {
      var x = size * (0.72 * t.length + 1) / 2, y = size * 0.75; c.font = '900 ' + size + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
      if (rim !== 'none') { c.lineJoin = 'round'; c.lineWidth = size * 0.26; c.strokeStyle = rim || '#22222e'; c.strokeText(t, x, y); }
      c.fillStyle = color; c.fillText(t, x, y);
    });
  }
  // look: a colour laid over the picture (for things that lie under others), or ''.
  function sticker(key, size, f, rim, look) {
    return K.pic('k' + key + (look || '') + '@' + Math.round(size), size * 1.2, size * 1.2, function (c) {
      var n = Math.round(size * 2.4), a = document.createElement('canvas'), b = document.createElement('canvas'), q, i, e = size * 0.07;
      a.width = b.width = a.height = b.height = n;
      q = a.getContext('2d'); q.translate(n / 2, n / 2); q.scale(size * 2 / 100, size * 2 / 100); f(q);
      q = b.getContext('2d'); q.drawImage(a, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = rim || '#fff'; q.fillRect(0, 0, n, n);
      c.setTransform(1, 0, 0, 1, 0, 0);
      for (i = 0; i < 14; i++) c.drawImage(b, Math.cos(i * 0.449) * e, Math.sin(i * 0.449) * e);
      c.drawImage(a, 0, 0);
      if (look) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = look; c.fillRect(0, 0, n, n); }
    });
  }
  function glow(size, color) { return K.pic('glow' + color + Math.round(size), size, size, function (c) { var g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }, 2); }

  root.Art = { FONT: FONT, P: P, R: R, O: O, D: D, ring: ring, lin: lin, both: both, at: at, rnd: rnd, unit: unit, put: put, word: word, sticker: sticker, glow: glow };
})(window);
},
_animals: function (window) {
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
},
_shapes: function (window) {
/* shapes.js: small pictures with one closed outline, for Faux Paws (the paintings) and Doors & Snores (the shadows). Each has one closed outline in a 100 x 100 box (d: only M L Q C, absolute), which the player
 * draws in one line. tier: 1 easy to 3 hard. turned: it looks different in a mirror. fill, back: colours of the thing and
 * of the wall behind it. more(c, A): the rest of the picture, painted for the player once the outline is done. */
(function (root) {
  'use strict';
  var INK = '#2b2540';
  function eye(c, A, x, y, r) { A.D(c, x, y, r, '#fff'); A.D(c, x + r * 0.15, y + r * 0.1, r * 0.58, INK); A.D(c, x - r * 0.1, y - r * 0.22, r * 0.2, '#fff'); }
  function dot(c, A, x, y, r) { A.D(c, x, y, r, INK); A.D(c, x - r * 0.3, y - r * 0.35, r * 0.35, '#fff'); }
  function blush(c, A, x, y, r) { A.O(c, x, y, r, r * 0.65, 'rgba(255,100,120,.45)'); }
  function smile(c, A, x, y, r) { A.P(c, 'M' + (x - r) + ' ' + y + ' Q' + x + ' ' + (y + r * 1.4) + ' ' + (x + r) + ' ' + y, null, INK, 2.4); }
  function face(c, A, x, y, k) { dot(c, A, x - 9 * k, y, 3.2 * k); dot(c, A, x + 9 * k, y, 3.2 * k); blush(c, A, x - 15 * k, y + 5 * k, 4 * k); blush(c, A, x + 15 * k, y + 5 * k, 4 * k); smile(c, A, x, y + 3 * k, 4.5 * k); }

  var LIST = [
    { id: 'heart', name: 'Queen of Hearts', tier: 1, d: 'M50 88 C10 62 6 40 10 27 C16 10 40 8 50 28 C60 8 84 10 90 27 C94 40 90 62 50 88', fill: '#f0506e', back: '#ffe0d6', more: function (c, A) { A.O(c, 28, 28, 8, 5, 'rgba(255,255,255,.6)', -0.6); face(c, A, 50, 46, 1.1); } },
    { id: 'moon', name: 'Night Shift', tier: 1, turned: true, d: 'M62 10 C34 14 18 34 20 56 C22 80 46 94 72 86 C80 83 86 78 88 74 C62 78 46 62 46 44 C46 28 54 16 62 10', fill: '#ffe27a', back: '#3b3a86', more: function (c, A) { A.P(c, 'M27 46 q5 5 9 0', null, INK, 2.4); A.O(c, 34, 57, 3, 4, '#a0703a'); blush(c, A, 28, 56, 4); [[78, 24], [88, 46], [14, 18], [66, 40]].forEach(function (p) { A.D(c, p[0], p[1], 1.8, '#fff'); }); } },
    { id: 'apple', name: 'Still Life, One Apple', tier: 1, turned: true, d: 'M50 28 C56 16 62 10 70 8 C71 16 66 22 58 26 C78 18 92 32 90 54 C88 76 72 94 60 92 C54 91 50 89 46 91 C30 96 10 74 10 52 C10 30 28 18 50 28', fill: '#e8463f', back: '#d9efd0', more: function (c, A) { A.P(c, 'M50 28 C56 16 62 10 70 8 C71 16 66 22 57 27Z', '#5cb85a'); A.P(c, 'M50 30 Q48 22 44 17', null, '#7a4a2c', 3.4); A.O(c, 27, 42, 6, 11, 'rgba(255,255,255,.5)', 0.4); face(c, A, 52, 56, 1.05); } },
    { id: 'fish', name: 'A Fish Called Nobody', tier: 1, turned: true, d: 'M8 50 C16 28 42 20 66 42 C74 36 82 26 92 24 C88 38 88 62 92 76 C82 74 74 64 66 58 C42 80 16 72 8 50', fill: '#ff9a3d', back: '#bfeaf2', more: function (c, A) { eye(c, A, 25, 45, 5.5); A.P(c, 'M38 34 Q46 50 38 66 M50 36 Q57 50 50 64', null, '#fff', 4); A.P(c, 'M12 56 q5 4 9 1', null, INK, 2.4); [[8, 28, 3], [14, 18, 2], [6, 14, 1.5]].forEach(function (b) { A.ring(c, b[0], b[1], b[2], '#fff', 1.6); }); } },
    { id: 'mushroom', name: 'Room for One', tier: 1, d: 'M36 54 C24 58 8 56 7 46 C8 22 28 10 50 10 C72 10 92 22 93 46 C92 56 76 58 64 54 C64 66 68 78 72 88 C60 93 40 93 28 88 C32 78 36 66 36 54', fill: '#f04f4a', back: '#d8ecc4', more: function (c, A) { A.P(c, 'M36 53 C36 66 32 78 28 88 C40 93 60 93 72 88 C68 78 64 66 64 53 Q50 48 36 53Z', '#fff1d8'); [[30, 30, 7], [56, 22, 6], [75, 38, 6], [50, 42, 4.5]].forEach(function (d) { A.D(c, d[0], d[1], d[2], '#fff'); }); face(c, A, 50, 68, 0.8); } },
    { id: 'cloud', name: 'Partly Forged', tier: 1, d: 'M22 78 C6 78 2 58 16 52 C14 36 34 30 41 38 C46 20 72 20 74 40 C90 36 98 52 90 62 C96 74 86 80 78 78 C62 80 40 80 22 78', fill: '#ffffff', back: '#7cc4ee', more: function (c, A) { face(c, A, 50, 57, 1.2); A.P(c, 'M30 86 l-3 7 M50 86 l-3 7 M70 86 l-3 7', null, '#fff', 3); } },
    { id: 'pear', name: 'A Perfect Pear', tier: 1, d: 'M50 10 C62 10 64 24 64 34 C66 46 84 54 82 74 C80 90 64 94 50 94 C36 94 20 90 18 74 C16 54 34 46 36 34 C36 24 38 10 50 10', fill: '#b9d63f', back: '#ffe3c0', more: function (c, A) { A.P(c, 'M50 11 Q50 4 55 2', null, '#7a4a2c', 3.4); A.O(c, 31, 66, 5, 10, 'rgba(255,255,255,.5)', 0.2); face(c, A, 52, 68, 1.05); } },
    { id: 'ghost', name: 'Boo Period', tier: 1, d: 'M20 88 C16 60 14 12 50 10 C86 12 84 60 80 88 L68 78 L59 90 L50 79 L41 90 L32 78 L20 88', fill: '#f6f2ff', back: '#6a5ab0', more: function (c, A) { A.O(c, 40, 38, 5, 7, INK); A.O(c, 60, 38, 5, 7, INK); A.O(c, 50, 54, 5, 6.5, '#e0607e'); blush(c, A, 30, 48, 5); blush(c, A, 70, 48, 5); } },
    { id: 'house', name: 'Open House', tier: 2, turned: true, d: 'M12 48 L50 14 L62 25 L62 12 L74 12 L74 36 L88 48 L80 48 L80 90 L20 90 L20 48 L12 48', fill: '#ffcf8a', back: '#bfe3f5', more: function (c, A) { A.P(c, 'M12 48 L50 14 L88 48 L80 48 L50 24 L20 48Z', '#d9534f'); A.R(c, 62, 12, 12, 6, 1, '#a8433f'); A.R(c, 42, 64, 16, 26, 7, '#7a4a2c'); A.D(c, 54, 78, 1.6, '#ffe27a'); [26, 63].forEach(function (x) { A.R(c, x, 54, 12, 12, 2, '#8fd8f5'); A.P(c, 'M' + (x + 6) + ' 54 v12 M' + x + ' 60 h12', null, '#fff', 2); }); } },
    { id: 'cat', name: 'Purrtrait', tier: 2, d: 'M16 12 C24 16 32 22 36 28 C44 25 56 25 64 28 C68 22 76 16 84 12 C88 28 90 42 88 56 C84 78 68 90 50 90 C32 90 16 78 12 56 C10 42 12 28 16 12', fill: '#f5a24b', back: '#d6d0f5', more: function (c, A) { A.P(c, 'M20 20 Q28 25 32 31 L18 40Z M80 20 Q72 25 68 31 L82 40Z', '#ffc7c0'); A.P(c, 'M42 28 v9 M50 27 v12 M58 28 v9', null, '#d1732a', 4); eye(c, A, 34, 54, 7); eye(c, A, 66, 54, 7); A.P(c, 'M46 65 h8 l-4 5Z', '#e0607e'); A.P(c, 'M42 73 q4 5 8 0 q4 5 8 0', null, INK, 2.4); A.P(c, 'M24 66 L6 62 M24 71 L7 74 M76 66 L94 62 M76 71 L93 74', null, INK, 1.8); } },
    { id: 'duck', name: 'The Quack of Dawn', tier: 2, turned: true, d: 'M8 36 C14 32 20 32 24 31 C24 16 38 8 50 14 C62 20 62 34 56 46 C66 50 78 48 92 40 C94 66 82 88 54 88 C28 88 18 70 32 50 C28 46 26 43 24 40 C18 42 12 41 8 36', fill: '#ffd23f', back: '#a8e0e6', more: function (c, A) { A.P(c, 'M8 36 C14 32 20 32 25 31 L25 40 C18 42 12 41 8 36Z', '#ff8a2e'); dot(c, A, 38, 26, 3.6); A.P(c, 'M46 60 Q62 72 78 58 Q74 78 58 76 Q48 73 46 60Z', '#f5b01f'); blush(c, A, 34, 37, 4); } },
    { id: 'icecream', name: 'Meltdown', tier: 2, d: 'M50 96 L27 52 C16 50 16 38 26 36 C24 16 38 6 50 6 C62 6 76 16 74 36 C84 38 84 50 73 52 L50 96', fill: '#ff9ec4', back: '#d9f2e6', more: function (c, A) { A.P(c, 'M27 52 L50 96 L73 52Z', '#e8a75a'); A.P(c, 'M35 53 L58 80 M48 53 L64 70 M65 53 L42 80 M52 53 L36 70', null, '#c27f38', 2); A.P(c, 'M25 48 Q32 60 38 51 Q44 62 50 51 Q56 62 62 51 Q68 60 75 48 Q50 44 25 48Z', '#ff9ec4'); A.D(c, 58, 14, 5, '#e8463f'); [[38, 22, '#fff'], [48, 34, '#8fe0fa'], [62, 30, '#ffe27a'], [34, 38, '#ffe27a']].forEach(function (s) { A.P(c, 'M' + s[0] + ' ' + s[1] + ' l4 3', null, s[2], 3); }); } },
    { id: 'cactus', name: 'Free Hugs', tier: 2, turned: true, d: 'M38 92 L38 68 C22 70 14 60 14 44 C14 34 26 34 26 44 C26 52 30 55 38 54 L38 22 C38 4 62 4 62 22 L62 44 C70 45 74 41 74 32 C74 22 86 22 86 32 C86 50 78 60 62 59 L62 92 L38 92', fill: '#4fb870', back: '#ffe2b0', more: function (c, A) { A.P(c, 'M45 18 V86 M55 18 V86', null, '#3a9a5a', 2.4); [[24, 60], [72, 51], [50, 74], [32, 60]].forEach(function (p) { A.P(c, 'M' + (p[0] - 3) + ' ' + p[1] + ' l6 0', null, '#fff', 1.6); }); [0, 1, 2, 3, 4].forEach(function (i) { A.D(c, 50 + Math.cos(i * 1.257) * 5, 9 + Math.sin(i * 1.257) * 5, 4, '#ff7fa0'); }); A.D(c, 50, 9, 3, '#ffe27a'); face(c, A, 50, 36, 0.75); } },
    { id: 'crown', name: 'Heavy Is the Head', tier: 2, d: 'M12 28 L32 50 L50 14 L68 50 L88 28 L80 82 L20 82 L12 28', fill: '#ffc93c', back: '#c5a5e8', more: function (c, A) { A.R(c, 20, 70, 60, 12, 2, '#e89f1c'); A.D(c, 50, 14, 5, '#e8463f'); A.D(c, 12, 28, 4.5, '#4fa8f0'); A.D(c, 88, 28, 4.5, '#4fa8f0'); [[34, 76, '#e8463f'], [50, 76, '#4fa8f0'], [66, 76, '#5cb85a']].forEach(function (d) { A.D(c, d[0], d[1], 3.6, d[2]); }); face(c, A, 50, 56, 0.9); } },
    { id: 'rocket', name: 'Exit Strategy', tier: 2, d: 'M50 4 C64 16 70 34 68 56 L86 74 L84 88 L62 78 L56 88 L44 88 L38 78 L16 88 L14 74 L32 56 C30 34 36 16 50 4', fill: '#f4f1fa', back: '#3c3f8f', more: function (c, A) { A.P(c, 'M50 4 C58 11 63 19 66 28 H34 C37 19 42 11 50 4Z', '#e8463f'); A.P(c, 'M32 56 L14 74 L16 88 L38 78Z M68 56 L86 74 L84 88 L62 78Z', '#e8463f'); A.D(c, 50, 46, 11, '#8b88b5'); A.D(c, 50, 46, 8, '#8fe0fa'); A.O(c, 47, 43, 3, 2, '#fff', -0.6); A.P(c, 'M44 89 Q50 104 56 89Z', '#ffb52e'); [[12, 20], [86, 30], [18, 46], [88, 56]].forEach(function (p) { A.D(c, p[0], p[1], 1.8, '#fff'); }); } },
    { id: 'umbrella', name: 'Singin’ in the Drain', tier: 2, turned: true, d: 'M53 14 C76 16 92 32 94 54 C84 46 74 46 67 54 C62 50 58 48 54 49 L54 80 C54 94 34 94 34 80 L40 80 C40 87 48 87 48 80 L48 49 C44 48 38 50 33 54 C26 46 16 46 6 54 C8 32 24 16 47 14 L50 6 L53 14', fill: '#5a8df0', back: '#cfd8e8', more: function (c, A) { A.P(c, 'M50 14 C38 24 34 38 33 54 C26 46 16 46 6 54 C8 32 24 16 50 14Z M50 14 C62 24 66 38 67 54 C62 50 56 48 51 49Z', 'rgba(255,255,255,.28)'); A.P(c, 'M51 50 V80 C51 90 37 90 37 80', null, '#7a4a2c', 4.5); [[14, 68], [24, 80], [74, 66], [86, 78], [68, 86]].forEach(function (p) { A.P(c, 'M' + p[0] + ' ' + p[1] + ' l-2 6', null, '#5a8df0', 2.8); }); } },
    { id: 'whale', name: 'Over Whalemed', tier: 2, turned: true, d: 'M8 54 C10 32 34 26 52 32 C66 37 72 50 82 46 C78 38 72 30 74 24 C82 24 86 28 88 33 C91 28 95 25 99 26 C99 38 95 46 90 49 C90 70 72 82 48 82 C24 82 8 72 8 54', fill: '#4f8fe0', back: '#d3f0f0', more: function (c, A) { A.P(c, 'M9 60 C14 76 30 82 48 82 C62 82 74 78 82 68 C60 74 30 70 9 60Z', '#e6f2ff'); dot(c, A, 26, 52, 3.8); A.P(c, 'M12 58 Q22 66 34 62', null, INK, 2.4); blush(c, A, 34, 57, 4.5); A.P(c, 'M42 28 Q42 16 34 14 M42 28 Q42 16 50 14', null, '#7cc4ee', 4); } },
    { id: 'tulip', name: 'Two Lips', tier: 2, turned: true, d: 'M47 52 C30 54 26 40 30 14 L40 26 L50 8 L60 26 L70 14 C74 40 70 54 53 52 L53 74 C60 60 74 56 84 58 C82 76 68 84 53 84 L53 96 L47 96 L47 52', fill: '#ff6f8f', back: '#fff0c4', more: function (c, A) { A.P(c, 'M47 52 L53 52 L53 74 C60 60 74 56 84 58 C82 76 68 84 53 84 L53 96 L47 96Z', '#5cb85a'); A.P(c, 'M40 26 Q36 40 47 51 M60 26 Q64 40 53 51', null, '#d9436a', 2.6); face(c, A, 50, 36, 0.8); } },
    { id: 'rabbit', name: 'Hare Today', tier: 3, d: 'M34 48 C22 30 20 6 31 5 C42 5 45 24 46 40 L54 40 C55 24 58 5 69 5 C80 6 78 30 66 48 C80 56 82 76 72 86 C62 95 38 95 28 86 C18 76 20 56 34 48', fill: '#f7f0ea', back: '#b9dfb4', more: function (c, A) { A.P(c, 'M31 12 C37 13 39 26 40 38 C34 34 28 18 31 12Z M69 12 C63 13 61 26 60 38 C66 34 72 18 69 12Z', '#ffb3c0'); dot(c, A, 38, 62, 4); dot(c, A, 62, 62, 4); blush(c, A, 30, 71, 5); blush(c, A, 70, 71, 5); A.O(c, 50, 69, 4, 3, '#ff7f9a'); A.P(c, 'M44 75 q3 4 6 0 q3 4 6 0', null, INK, 2.4); A.R(c, 47, 78, 6, 7, 1.5, '#fff'); } },
    { id: 'dino', name: 'Old Master', tier: 3, turned: true, d: 'M8 22 C10 8 32 6 40 14 C46 22 44 36 48 44 C58 40 72 46 80 58 C84 66 90 70 97 70 C92 80 82 80 76 76 L78 92 L66 92 L64 80 L50 80 L49 92 L37 92 L36 74 C28 62 28 46 26 34 C18 34 8 32 8 22', fill: '#6cc46a', back: '#ffe0c0', more: function (c, A) { dot(c, A, 26, 18, 3.6); A.P(c, 'M10 25 Q18 31 27 27', null, INK, 2.4); [[42, 22], [45, 36], [58, 47], [70, 52], [82, 65]].forEach(function (p, i) { A.P(c, 'M' + (p[0] - 3) + ' ' + (p[1] + 3) + ' L' + (p[0] + 5) + ' ' + (p[1] - 6) + ' L' + (p[0] + 4) + ' ' + (p[1] + 5) + 'Z', '#ff9a3d'); }); A.O(c, 50, 66, 11, 8, 'rgba(255,255,220,.5)'); blush(c, A, 30, 26, 3.6); } },
    { id: 'teapot', name: 'Tempest', tier: 3, turned: true, d: 'M4 34 L16 32 C22 42 26 46 30 44 C34 34 40 28 46 26 C44 18 56 18 54 26 C62 28 68 34 70 42 C80 30 97 38 94 54 C91 68 80 74 70 74 C66 82 62 86 60 88 L38 88 C30 82 26 74 24 64 C14 58 10 46 4 34', fill: '#5fc4c0', back: '#ffe3ea', more: function (c, A) { A.O(c, 81, 55, 7, 9, '#ffe3ea'); A.P(c, 'M31 43 Q50 50 69 42', null, '#fff', 3); [[38, 76], [50, 78], [62, 76]].forEach(function (p) { A.D(c, p[0], p[1], 3, '#ffe27a'); }); face(c, A, 48, 58, 1); A.P(c, 'M8 26 q-4 -6 1 -11 q4 -5 0 -10', null, '#fff', 3); } },
    { id: 'snail', name: 'Fast Art', tier: 3, turned: true, d: 'M4 88 C6 80 14 78 20 76 C18 62 16 52 10 40 L15 37 C18 42 20 46 22 50 C24 46 24 42 25 36 L30 37 C31 48 32 60 38 68 C32 44 46 24 64 24 C84 24 94 42 90 60 C88 70 84 76 80 79 C88 82 94 84 97 88 L4 88', fill: '#f0c48a', back: '#cfe8c0', more: function (c, A) { A.P(c, 'M38 68 C32 44 46 24 64 24 C84 24 94 42 90 60 C86 78 68 82 54 80 C46 79 40 75 38 68Z', '#e0705a'); A.P(c, 'M62 52 q6 -4 8 3 q0 9 -10 8 q-12 -3 -9 -16 q5 -13 20 -9 q15 6 11 24', null, '#ffe0c0', 4); dot(c, A, 12, 38, 3.4); dot(c, A, 28, 36, 3.4); A.P(c, 'M12 70 q5 4 9 0', null, INK, 2.2); } },
    { id: 'swan', name: 'Neck and Neck', tier: 3, turned: true, d: 'M10 30 C14 26 18 25 22 24 C22 8 44 6 46 24 C48 38 34 46 36 58 C46 44 66 46 74 54 C82 52 90 46 96 40 C98 64 84 86 54 86 C30 86 18 72 24 54 C28 44 36 36 33 28 C31 24 28 28 26 32 C20 34 14 34 10 30', fill: '#ffffff', back: '#7fb8d8', more: function (c, A) { A.P(c, 'M10 30 C14 26 18 25 23 24 L26 32 C20 34 14 34 10 30Z', '#ff8a2e'); dot(c, A, 31, 19, 2.8); A.P(c, 'M46 64 Q62 72 84 60 Q76 80 58 77 Q48 75 46 64Z', '#dbe6f2'); A.P(c, 'M23 16 Q34 4 45 16', null, '#ffc93c', 0.1); } },
    { id: 'elephant', name: 'In the Room', tier: 3, turned: true, d: 'M6 84 C4 60 6 40 16 28 C26 14 48 14 56 24 C74 18 94 30 94 54 L93 88 L78 88 L76 70 L58 70 L57 88 L42 88 L40 64 C32 66 26 62 22 56 C18 64 18 74 18 84 C14 88 9 88 6 84', fill: '#9fb0cc', back: '#ffe6a8', more: function (c, A) { A.P(c, 'M42 24 C58 22 64 36 60 50 C54 60 42 58 38 48 C36 40 38 28 42 24Z', '#c9a9bf'); dot(c, A, 25, 36, 3.6); blush(c, A, 28, 46, 4.5); A.P(c, 'M23 57 Q24 66 31 66', null, '#fff', 4.5); A.P(c, 'M94 50 q6 6 3 14', null, '#7d8fae', 3); } },
    { id: 'guitar', name: 'No Strings Attached', tier: 3, turned: true, d: 'M88 6 L96 14 L62 48 C68 56 64 62 58 64 C60 80 46 96 28 94 C10 92 4 76 10 62 C14 52 24 46 36 46 C38 38 46 34 54 40 L88 6', fill: '#e08a3c', back: '#b5dcd8', more: function (c, A) { A.P(c, 'M88 6 L96 14 L58 52 L50 44Z', '#7a4a2c'); A.D(c, 42, 60, 8, '#5a3320'); A.P(c, 'M92 10 L26 76', null, '#fff3d6', 2); A.P(c, 'M20 70 L32 82', null, '#5a3320', 5); A.O(c, 20, 62, 3, 6, 'rgba(255,255,255,.4)', 0.7); } },
    { id: 'castle', name: 'Mortgage', tier: 3, d: 'M10 92 L10 30 L16 30 L16 36 L22 36 L22 30 L28 30 L28 52 L38 52 L38 24 L50 6 L62 24 L62 52 L72 52 L72 30 L78 30 L78 36 L84 36 L84 30 L90 30 L90 92 L10 92', fill: '#c9b8dd', back: '#ffd9b0', more: function (c, A) { A.P(c, 'M36 25 L50 6 L64 25Z', '#e0607e'); A.R(c, 41, 66, 18, 26, 9, '#6a4a7a'); [[19, 50], [81, 50], [50, 38]].forEach(function (p) { A.R(c, p[0] - 3.5, p[1] - 5, 7, 11, 3.5, '#ffe27a'); }); } },
    { id: 'bear', name: 'Bear With Me', tier: 3, d: 'M22 34 C8 28 12 8 28 12 C33 14 35 17 36 20 C45 17 55 17 64 20 C65 17 67 14 72 12 C88 8 92 28 78 34 C84 46 82 58 76 64 C88 72 88 90 76 92 C68 93 62 90 60 88 L40 88 C38 90 32 93 24 92 C12 90 12 72 24 64 C18 58 16 46 22 34', fill: '#b8814f', back: '#cfe6f5', more: function (c, A) { A.D(c, 25, 21, 5, '#f0c9a0'); A.D(c, 75, 21, 5, '#f0c9a0'); A.O(c, 50, 52, 13, 10, '#f0d3b0'); A.O(c, 50, 47, 5, 3.6, INK); A.P(c, 'M44 54 q3 4 6 0 q3 4 6 0', null, INK, 2.4); dot(c, A, 37, 38, 3.6); dot(c, A, 63, 38, 3.6); A.O(c, 50, 78, 14, 9, '#f0d3b0'); } }
  ];

  // The outline as points, about every second unit.
  function trace(d) {
    var t = d.match(/[MLQC]|-?[\d.]+/g), i = 0, c = '', p = [], x = 0, y = 0;
    function curve(f, len) { var n = Math.max(2, Math.ceil(len / 2)); for (var k = 1; k <= n; k++) p.push(f(k / n)); x = p[p.length - 1][0]; y = p[p.length - 1][1]; }
    function n() { return +t[i++]; }
    while (i < t.length) {
      if (/[A-Z]/.test(t[i])) c = t[i++];
      (function (x0, y0) {
        var a, b, e, f, g, h;
        if (c === 'M') { x = n(); y = n(); p.push([x, y]); }
        else if (c === 'L') { a = n(); b = n(); curve(function (k) { return [x0 + (a - x0) * k, y0 + (b - y0) * k]; }, Math.hypot(a - x0, b - y0)); }
        else if (c === 'Q') { a = n(); b = n(); e = n(); f = n(); curve(function (k) { var m = 1 - k; return [m * m * x0 + 2 * m * k * a + k * k * e, m * m * y0 + 2 * m * k * b + k * k * f]; }, Math.hypot(a - x0, b - y0) + Math.hypot(e - a, f - b)); }
        else { a = n(); b = n(); e = n(); f = n(); g = n(); h = n(); curve(function (k) { var m = 1 - k; return [m * m * m * x0 + 3 * m * m * k * a + 3 * m * k * k * e + k * k * k * g, m * m * m * y0 + 3 * m * m * k * b + 3 * m * k * k * f + k * k * k * h]; }, Math.hypot(a - x0, b - y0) + Math.hypot(e - a, f - b) + Math.hypot(g - e, h - f)); }
      })(x, y);
    }
    return p;
  }
  LIST.forEach(function (s) { s.pts = trace(s.d); });
  if (typeof module === 'object' && module.exports) module.exports = LIST; else root.Shapes = LIST;
})(typeof window === 'undefined' ? this : window);
},
sloth: function (window) {
/* Sloth in a Hurry: how everything looks. Pictures are made once and copied; game.js turns the jungle's units into pixels. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, rnd = A.rnd, lin = A.lin, both = A.both, LONG = 1200, INK = '#2b2430';
  var ZONES = [
    { sky: ['#4fc3d9', '#a7ead6', '#fff3c4'], far: ['#7fcfb8', '#63b9a2'], mid: ['#3f9d7b', '#2f8468'], near: ['#1f6a4d', '#2b8059', '#49a366'], water: ['#3fb7b5', '#1c7f8c'], sun: '#fffbe0', flower: ['#ff7aa8', '#ffcf4a', '#fff'] },
    { sky: ['#ff8a5c', '#ffb977', '#ffe9ac'], far: ['#e59a78', '#cf7f6b'], mid: ['#a85f62', '#8d4c57'], near: ['#5e3350', '#773f58', '#a85a5c'], water: ['#ee8f73', '#a5506a'], sun: '#fff4c2', flower: ['#ffd257', '#ff6b6b', '#fff0d6'] },
    { sky: ['#0f1c4d', '#2a3f86', '#5f77b8'], far: ['#33509a', '#294384'], mid: ['#1f3a70', '#182f5e'], near: ['#0f2347', '#163259', '#23507a'], water: ['#2a55a0', '#132a5e'], sun: '#fdf4d0', flower: ['#8fe3ff', '#d9a6ff', '#fff'], night: true },
    { sky: ['#5d8f93', '#93bdb4', '#d6e6cf'], far: ['#86b0a6', '#6f9c93'], mid: ['#4f8079', '#3f6e69'], near: ['#264f4e', '#33625c', '#4d8470'], water: ['#5b9a98', '#2d6468'], sun: '#f4f9e6', flower: ['#ffd257', '#fff', '#ff9ec4'], rain: true },
    { sky: ['#c98be0', '#f3b3d6', '#ffe6e2'], far: ['#d6a0d4', '#bd86c2'], mid: ['#93609f', '#7b4d8b'], near: ['#4c2f69', '#633d7c', '#8d58a0'], water: ['#b47fd0', '#6a4798'], sun: '#fff6ea', flower: ['#ffb7d9', '#fff', '#ffe27a'] }
  ];
  function zone(n) { return ZONES[n % ZONES.length]; }

  // ---------- the jungle, in strips that repeat every LONG pixels ----------
  function sky(n, w, h) {
    var Z = zone(n);
    return K.pic('sky' + n % ZONES.length, w, h, function (c) {
      var i, x = w * 0.72, y = h * 0.24, r = Math.min(w, h) * 0.09; c.fillStyle = lin(c, 0, h * 0.86, Z.sky[0], Z.sky[1], Z.sky[2]); c.fillRect(0, 0, w, h);
      if (Z.night) for (i = 0; i < 110; i++) { c.globalAlpha = 0.3 + rnd(i) * 0.7; D(c, rnd(i + 9) * w, rnd(i + 109) * h * 0.65, 0.6 + rnd(i + 5) * 1.3, '#fff'); } c.globalAlpha = 1;
      D(c, x, y, r * 2.4, 'rgba(255,255,230,.14)'); D(c, x, y, r * 1.6, 'rgba(255,255,230,.24)'); D(c, x, y, r, Z.sun); if (Z.night) { D(c, x - r * 0.3, y - r * 0.2, r * 0.18, '#e6d8a8'); D(c, x + r * 0.3, y + r * 0.35, r * 0.13, '#e6d8a8'); }
      if (!Z.night) for (i = 0; i < 6; i++) { c.save(); c.translate(x, y); c.rotate(1 + i * 0.32); c.globalAlpha = 0.09; P(c, 'M0 0 L' + h * 1.4 + ' -36 L' + h * 1.4 + ' 40Z', '#fff'); c.restore(); }
      if (!Z.night) for (i = 0; i < 5; i++) { c.globalAlpha = 0.45; var cx = rnd(i + 70) * w, cy = h * (0.08 + rnd(i + 80) * 0.3), s = 18 + rnd(i + 2) * 16; [[-1.2, 0.2, 0.7], [0, 0, 1], [1.1, 0.15, 0.8], [2, 0.35, 0.5]].forEach(function (q) { O(c, cx + q[0] * s, cy + q[1] * s, q[2] * s, q[2] * s * 0.62, '#fff'); }); } c.globalAlpha = 1;
    }, Math.min(2, root.devicePixelRatio || 1));
  }
  function wrap(f) { [-LONG, 0, LONG].forEach(f); }
  function strip(n, layer) {      // 0: far, 1: mid. 500 high
    var Z = zone(n);
    return K.pic('strip' + n % ZONES.length + layer, LONG, 500, function (c) {
      var i, x, y, r, C = layer ? Z.mid : Z.far;
      if (!layer) {
        wrap(function (o) { P(c, 'M' + o + ' 500 V230 Q' + (o + 150) + ' 120 ' + (o + 300) + ' 220 T' + (o + 600) + ' 200 Q' + (o + 760) + ' 60 ' + (o + 900) + ' 190 T' + (o + 1200) + ' 230 V500Z', C[1]); });
        for (i = 0; i < 60; i++) { x = i * 20 + rnd(i) * 12; r = 34 + rnd(i + 40) * 34; y = 260 + rnd(i + 90) * 70; wrap(function (o) { O(c, x + o, y, r, r * 0.8, C[i % 2]); }); } c.fillStyle = C[0]; c.fillRect(0, 300, LONG, 200);
      } else {
        for (i = 0; i < 11; i++) { x = i * 109 + rnd(i) * 40; r = 9 + rnd(i + 5) * 8; wrap(function (o) { P(c, 'M' + (x + o - r) + ' 500 Q' + (x + o - r * 0.4) + ' 300 ' + (x + o - r * 0.7) + ' 0 H' + (x + o + r * 0.7) + ' Q' + (x + o + r * 0.5) + ' 300 ' + (x + o + r * 1.4) + ' 500Z', C[1]); }); }
        for (i = 0; i < 70; i++) { x = i * 17.2 + rnd(i + 7) * 14; y = 396 + rnd(i + 27) * 50; r = 30 + rnd(i + 47) * 26; wrap(function (o) { O(c, x + o, y, r, r * 0.72, C[i % 2]); }); }
        for (i = 0; i < 18; i++) { x = i * 67 + rnd(i + 3) * 30; y = 398 + rnd(i + 60) * 36; wrap(function (o) { fern(c, x + o, y, 74 + rnd(i) * 40, C[i % 2 ? 1 : 0]); }); }
        c.fillStyle = C[1]; c.fillRect(0, 446, LONG, 54); for (i = 0; i < 46; i++) { x = i * 26 + rnd(i + 17) * 16; r = 20 + rnd(i + 4) * 20; wrap(function (o) { O(c, x + o, 484, r, r * 0.9, Z.near[i % 2]); }); } for (i = 0; i < 24; i++) { x = i * 50 + rnd(i + 23) * 30; wrap(function (o) { fern(c, x + o, 492, 34 + rnd(i) * 24, Z.near[1 + i % 2]); }); }
      }
    }, 1);
  }
  function fern(c, x, y, l, color) { for (var k = -3; k <= 3; k++) { var a = k * 0.42, ex = x + Math.sin(a) * l, ey = y - Math.cos(a) * l * 0.8, mx = x + Math.sin(a) * l * 0.5, my = y - l * 0.75; P(c, 'M' + x + ' ' + y + ' Q' + (mx - 9) + ' ' + my + ' ' + ex + ' ' + ey + ' Q' + (mx + 9) + ' ' + (my + 16) + ' ' + x + ' ' + y + 'Z', color); } }
  function leaf(c, x, y, l, a, color, vein) { c.save(); c.translate(x, y); c.rotate(a); P(c, 'M0 0 Q' + l * 0.3 + ' ' + -l * 0.34 + ' ' + l + ' 0 Q' + l * 0.3 + ' ' + l * 0.34 + ' 0 0Z', color); if (vein) P(c, 'M' + l * 0.08 + ' 0 H' + l * 0.85, null, vein, 1.6); c.restore(); }
  // The roof of leaves at the top (250 high) and the bank along the river (150 high).
  function roof(n) {
    var Z = zone(n);
    return K.pic('roof' + n % ZONES.length, LONG, 250, function (c) {
      var i, x, y; c.fillStyle = Z.near[0]; c.fillRect(0, 0, LONG, 70);
      wrap(function (o) { P(c, 'M' + o + ' 78 Q' + (o + 300) + ' 116 ' + (o + 600) + ' 84 T' + (o + 1200) + ' 78', null, Z.night ? '#2b2f55' : '#6b4634', 22); P(c, 'M' + o + ' 72 Q' + (o + 300) + ' 110 ' + (o + 600) + ' 78 T' + (o + 1200) + ' 72', null, Z.night ? '#424a7a' : '#8f6247', 7); });
      for (i = 0; i < 190; i++) { x = rnd(i) * LONG; y = 20 + rnd(i + 200) * 90; var l = 44 + rnd(i + 400) * 44, a = 0.5 + rnd(i + 600) * 2.1; wrap(function (o) { leaf(c, x + o, y, l, a, Z.near[i % 3], i % 3 === 2 ? 'rgba(255,255,255,.18)' : null); }); }
      for (i = 0; i < 15; i++) { x = i * 80 + rnd(i + 11) * 50; y = 100 + rnd(i + 31) * 30; var F = Z.flower[i % 3]; wrap(function (o) { for (var k = 0; k < 5; k++) O(c, x + o + Math.cos(k * 1.257) * 8, y + Math.sin(k * 1.257) * 8, 7.5, 6, F, k * 1.257); D(c, x + o, y, 5, '#ff9d2e'); }); }
    }, 1);
  }
  function bank(n) {
    var Z = zone(n);
    return K.pic('bank' + n % ZONES.length, LONG, 150, function (c) {
      var i, x; for (i = 0; i < 9; i++) { x = i * 134 + rnd(i + 15) * 70; wrap(function (o) { fern(c, x + o, 150, 74 + rnd(i) * 34, Z.near[i % 3]); if (i % 3 === 0) { P(c, 'M' + (x + o + 40) + ' 150 V70', null, Z.near[1], 5); O(c, x + o + 40, 58, 7, 20, '#a8683f'); } }); }
    }, 1);
  }
  function water(n, h) { var Z = zone(n); return K.pic('water' + n % ZONES.length, 8, h, function (c) { c.fillStyle = lin(c, 0, h, Z.water[0], Z.water[1]); c.fillRect(0, 0, 8, h); }, 1); }
  function lily(n, i) { var Z = zone(n); return K.pic('lily' + n % ZONES.length + i, 110, 50, function (c) { O(c, 52, 32, 44, 11, 'rgba(0,30,40,.2)'); P(c, 'M52 28 L92 20 A42 12 0 1 0 94 30Z', Z.near[2]); P(c, 'M52 28 L20 24 M52 28 L36 36 M52 28 L64 38', null, 'rgba(255,255,255,.25)', 2); if (i) { [-0.7, 0, 0.7].forEach(function (a) { O(c, 44 + a * 14, 18, 6, 12, Z.flower[0], a); }); O(c, 44, 22, 5, 4, '#ffe27a'); } }); }

  // ---------- vines ----------
  // The knot a vine hangs from, on a leafy branch. kind: vine, dry
  function knot(kind, n, size) {
    var Z = zone(n), dry = kind === 'dry';
    return A.unit('knot' + kind + n % ZONES.length, 220, 130, size, function (c) {
      P(c, 'M-92 -22 Q-40 -34 0 -14 Q44 0 94 -26', null, dry ? '#7a5a3e' : '#6b4634', 17); P(c, 'M-90 -26 Q-40 -38 0 -19 Q44 -5 92 -30', null, dry ? '#b08a60' : '#94674a', 6);
      if (dry) { P(c, 'M-8 -26 l7 9 l-7 8 l9 8 M16 -20 l5 9 l-4 7', null, '#3d2a1e', 4); [[-70, -26, 2.4], [62, -14, 0.6]].forEach(function (l) { leaf(c, l[0], l[1], 34, l[2], '#c08a3e', '#8f6226'); }); }
      else [[-78, -28, 2.5, 1], [-56, -34, -2.2, 2], [-34, -30, 1.9, 0], [44, -8, 1.1, 2], [66, -18, -0.9, 1], [80, -24, 0.7, 0], [22, -8, -1.2, 1]].forEach(function (l) { leaf(c, l[0], l[1], 40, l[2], Z.near[l[3]], 'rgba(255,255,255,.2)'); });
      D(c, 0, -4, 17, dry ? '#8f6f4a' : '#4f8f45'); D(c, 0, -6, 11, dry ? '#b8935f' : '#8fd06a'); D(c, 0, -6, 4.5, dry ? '#5f4326' : '#2f6b34');
    });
  }
  function monkey(size) {
    return A.unit('monkey', 140, 170, size, function (c) {
      P(c, 'M18 4 Q56 0 48 -34 Q42 -58 22 -48', null, '#7d4f35', 9); both(function (s) { P(c, 'M' + s * 16 + ' -22 Q' + s * 40 + ' -46 ' + s * 26 + ' -76', null, '#8a5a3c', 13); D(c, s * 26, -78, 8, '#e9b98f'); });
      O(c, 0, -4, 25, 28, lin(c, -30, 26, '#a56f4b', '#7d4f35')); O(c, 0, 2, 16, 19, '#e9b98f'); both(function (s) { O(c, s * 15, 26, 9, 12, '#7d4f35', -s * 0.4); D(c, s * 28, -44, 10, '#8a5a3c'); D(c, s * 28, -44, 5.5, '#e9b98f'); });
      O(c, 0, -44, 28, 25, lin(c, -70, -20, '#a56f4b', '#8a5a3c')); both(function (s) { O(c, s * 9, -46, 11, 12, '#f3cba4'); }); O(c, 0, -33, 18, 12, '#f3cba4'); both(function (s) { O(c, s * 9, -46, 4, 5, INK); D(c, s * 9 - 1.4, -48, 1.6, '#fff'); }); P(c, 'M-9 -32 Q0 -20 9 -32Z', '#8c2f45'); D(c, 0, -4, 0.1, '#fff');
    });
  }

  // ---------- the sloth in a tie ----------
  // mood: swing (hanging, hands at 0,-62), fly, sleepy (hanging), nap (falling asleep), eek
  function sloth(mood, size) {
    return A.sticker('sloth' + mood, size, function (c) {
      c.scale(0.62, 0.62); var hang = mood === 'swing' || mood === 'sleepy', fur = '#a88663', dark = '#7f6249', pale = '#f1dfc2', tired = mood === 'sleepy' || mood === 'nap';
      function arm(d, w) { P(c, d, null, dark, w + 5); P(c, d, null, fur, w); }
      function claws(x, y, a) { c.save(); c.translate(x, y); c.rotate(a); [-5, 0, 5].forEach(function (q) { P(c, 'M' + q + ' 0 q3 -9 0 -14', null, '#fff3d6', 4.4); }); c.restore(); }
      if (hang) { arm('M-20 -8 Q-28 -46 -5 -66', 13); arm('M20 -8 Q26 -46 5 -68', 13); claws(-4, -68, 0.2); claws(5, -70, -0.1); }
      else if (mood === 'fly') { arm('M14 -4 Q42 -18 66 -40', 13); claws(68, -42, 0.9); arm('M-16 4 Q-42 0 -56 14', 13); }
      else { arm('M18 -8 Q42 -34 34 -62', 13); claws(34, -64, 0); arm('M-18 -8 Q-44 -30 -38 -60', 13); claws(-38, -62, 0); }
      // legs
      if (mood === 'fly') { arm('M-12 40 Q-34 52 -56 46', 14); arm('M2 44 Q-16 64 -40 64', 14); claws(-58, 46, -1.5); claws(-42, 64, -1.5); }
      else { arm('M-14 40 Q-26 58 -16 70', 14); arm('M14 40 Q30 56 24 70', 14); claws(-15, 72, 3.1); claws(24, 72, 3.1); }
      // briefcase
      c.save(); if (mood === 'fly') c.translate(-60, 22); else c.translate(-24, 78); c.rotate(mood === 'fly' ? 0.5 : 0.06); P(c, 'M-7 -8 V-14 H7 V-8', null, '#4f2f22', 4); A.R(c, -20, -8, 40, 28, 5, '#8c4a2c'); A.R(c, -20, -8, 40, 11, 5, '#a95f3a'); A.R(c, -4, 0, 8, 7, 2, '#ffcf4a'); c.restore();
      O(c, 0, 20, 34, 38, lin(c, -18, 58, '#bd9b75', '#8d6e50')); O(c, 2, 26, 21, 27, '#dcc29b');
      // collar and tie
      P(c, 'M-15 0 L0 11 L15 0 L17 9 L0 18 L-17 9Z', '#fff'); if (mood === 'fly') P(c, 'M-3 12 Q-26 16 -46 4 L-44 18 Q-22 28 3 18Z', '#e8443c', '#b92f2b', 2); else P(c, 'M-6 11 L6 11 L3 18 L10 46 L0 56 L-10 46 L-3 18Z', '#e8443c', '#b92f2b', 2);
      // head
      c.save(); c.translate(mood === 'fly' ? 10 : 0, hang ? -16 : -18); if (tired) c.rotate(0.22); O(c, 0, 0, 35, 31, lin(c, -31, 31, '#bd9b75', '#94745a')); O(c, 2, 3, 28, 23, pale); P(c, 'M-14 -29 q4 -12 12 -12 q-2 6 2 8 q6 -8 13 -5 q-6 5 -5 10Z', dark);
      both(function (s) { O(c, 2 + s * 16, 2, 13, 7.5, '#7a5a48', s * 0.5); });
      both(function (s) { var x = 2 + s * 12; if (mood === 'nap') P(c, 'M' + (x - 6) + ' 0 q6 6 12 0', null, INK, 3.6); else { var r = mood === 'eek' ? 8.5 : 7; D(c, x, 0, r, '#fff'); D(c, x + (mood === 'fly' ? 1.8 : 0.8), 0.6, r * 0.56, INK); D(c, x - 0.6, -1.4, 1.7, '#fff'); if (mood === 'sleepy') P(c, 'M' + (x - 8) + ' 1 A8 8 0 0 1 ' + (x + 8) + ' 1Z', '#7a5a48'); } });
      O(c, 3, 8, 7.5, 5.4, '#4a332b'); O(c, 1, 6.6, 2.4, 1.4, 'rgba(255,255,255,.6)');
      if (mood === 'fly') { P(c, 'M-8 14 Q3 32 15 13Z', '#8c2f45'); O(c, 4, 21, 5, 3, '#ff8fa3'); } else if (mood === 'eek') O(c, 3, 20, 6, 6.5, '#8c2f45'); else if (tired) O(c, 4, 18, 4, 3.4, '#8c2f45'); else P(c, 'M-7 14 q10 9 20 -1', null, INK, 3.2);
      both(function (s) { O(c, 3 + s * 21, 11, 5, 3.2, 'rgba(255,110,120,.4)'); }); c.restore();
    }, '#fffaf0');
  }

  // ---------- on the way ----------
  function berry(size) { return A.unit('berry', 60, 60, size, function (c) { D(c, 0, 2, 27, 'rgba(255,240,170,.25)'); P(c, 'M-6 -6 Q0 -22 8 -22', null, '#4f8f45', 3.5); leaf(c, 6, -20, 17, 0.2, '#69b85a'); D(c, -8, 5, 11.5, '#c92f3a'); D(c, -9, 3, 9, '#ee4b4b'); D(c, 9, 7, 10.5, '#b22534'); D(c, 8, 5, 8.2, '#e23d4b'); O(c, -12, -1, 3, 2, 'rgba(255,255,255,.85)', -0.6); O(c, 5, 2, 2.6, 1.7, 'rgba(255,255,255,.8)', -0.6); }); }
  function hippo(size, down) {
    return A.unit('hippo' + down, 190, 120, size, function (c) {
      O(c, 0, 34, 84, 15, 'rgba(255,255,255,.35)'); P(c, 'M-78 34 Q-80 -24 -20 -30 Q8 -32 24 -22 Q74 -26 78 10 Q82 34 60 36Z', lin(c, -32, 36, '#a597c4', '#7a6b9e')); both(function (s) { O(c, -20 + s * 21, -33, 9, 11, '#8d7eb0', s * 0.4); O(c, -20 + s * 21, -32, 4.6, 6, '#f2a7b8', s * 0.4); });
      both(function (s) { D(c, 2 + s * 15, -21, 11, '#a597c4'); if (down) P(c, 'M' + (-5 + s * 15) + ' -20 q7 -8 14 0', null, INK, 3.6); else { D(c, 2 + s * 15, -21, 8, '#fff'); D(c, 4 + s * 15, -21, 4.4, INK); D(c, 2.6 + s * 15, -22.6, 1.6, '#fff'); } }); O(c, 50, 8, 31, 25, '#b8abd4'); O(c, 60, -6, 4, 3, '#5a4d7a'); O(c, 42, -8, 4, 3, '#5a4d7a'); P(c, 'M28 14 Q50 30 74 12', null, '#5a4d7a', 3.6); A.R(c, 36, 16, 7, 9, 2, '#fff'); A.R(c, 60, 15, 7, 9, 2, '#fff'); O(c, 20, 8, 7, 4.5, 'rgba(255,120,150,.4)');
      P(c, 'M-60 -8 q10 -14 26 -14', null, 'rgba(255,255,255,.35)', 5);
    });
  }
  function bees(size, beat) {
    return A.unit('bees' + beat, 120, 130, size, function (c) {
      P(c, 'M0 -62 V-40', null, '#6b4634', 5); [[0, -32, 19], [0, -17, 28], [0, 0, 32], [0, 17, 28], [0, 31, 18]].forEach(function (l, i) { O(c, l[0], l[1], l[2], 11.5, i % 2 ? '#e8a83c' : '#f7c65a'); O(c, l[0] - l[2] * 0.4, l[1] - 4, l[2] * 0.3, 3, 'rgba(255,255,255,.4)'); }); O(c, 0, 6, 11, 12, '#5a3420');
      [[-40, -22, 1], [40, 6, -1], [-34, 34, 1], [30, -38, -1]].forEach(function (b, i) { c.save(); c.translate(b[0], b[1]); c.scale(b[2], 1); O(c, -2, -9, 5, beat ? 9 : 4, 'rgba(235,248,255,.95)', -0.4); O(c, 0, 0, 11, 7.5, '#ffd23f'); P(c, 'M-3 -7 V7 M3 -7 V7', null, INK, 3); D(c, 8, -1.5, 1.8, INK); P(c, 'M4 -6 l8 3', null, INK, 2); c.restore(); });
    });
  }
  function croc(size) {
    return A.unit('croc', 200, 130, size, function (c) {
      O(c, 0, 46, 88, 12, 'rgba(255,255,255,.4)'); P(c, 'M-70 46 Q-74 6 -36 4 L70 -6 Q88 0 78 14 L-20 28 L84 34 Q86 46 60 46Z', '#5cae5a'); P(c, 'M-20 28 L78 14 M-20 28 L82 35', null, '#8c2f45', 6); [0, 1, 2, 3, 4].forEach(function (i) { P(c, 'M' + (4 + i * 16) + ' ' + (23 - i * 2.2) + ' l5 9 l5 -10Z M' + (0 + i * 16) + ' ' + (31 + i * 0.6) + ' l5 -8 l5 9Z', '#fff'); }); both(function (s) { D(c, -34 + s * 12, 0, 12, '#7ccc6a'); D(c, -34 + s * 12, 0, 8, '#fff'); D(c, -32 + s * 12, 1, 4.4, INK); }); O(c, 70, -4, 4, 3, '#2f6b34'); O(c, -44, 24, 7, 4, 'rgba(255,120,150,.45)');
    });
  }
  root.Draw = { ZONES: ZONES, zone: zone, LONG: LONG, sky: sky, strip: strip, roof: roof, bank: bank, water: water, lily: lily, knot: knot, monkey: monkey, sloth: sloth, berry: berry, hippo: hippo, bees: bees, croc: croc, leaf: leaf };
})(window);
return window.Draw;
},
bubble: function (window) {
/* Bubble & Squeak: how everything looks. Pictures are drawn once in code and copied from then on. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, R = A.R, rnd = A.rnd, lin = A.lin, both = A.both, INK = '#2b2540';
  // pink heart, yellow star, green leaf, blue drop, purple moon: light, full, dark
  var HUES = [['#ffd3e4', '#ff6fa5', '#d12f72'], ['#fff3b8', '#ffc42e', '#d98a08'], ['#d5f7cf', '#5fd07a', '#1f9551'], ['#c9ecff', '#3fa9f5', '#1767c4'], ['#e8d6ff', '#a874f0', '#6a35c0']];
  var FUR = ['#f3ecf4', '#cfc3d6', '#9a8aa6'];

  function emblem(c, k, fill) {
    if (k === 0) P(c, 'M0 21 C-34 -2 -17 -27 0 -10 C17 -27 34 -2 0 21Z', fill);
    if (k === 1) { var d = '', i, a, r; for (i = 0; i < 10; i++) { a = i * 0.6283 - 1.57; r = i % 2 ? 10 : 22; d += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r).toFixed(1); } P(c, d + 'Z', fill, fill, 5); }
    if (k === 2) { P(c, 'M-17 17 Q-24 -16 19 -20 Q20 20 -17 17Z', fill); P(c, 'M-22 23 L6 -7', null, fill, 4.5); }
    if (k === 3) P(c, 'M0 -25 Q23 4 14 15 Q0 29 -14 15 Q-23 4 0 -25Z', fill);
    if (k === 4) P(c, 'M8 -22 A22 22 0 1 0 22 9 A17 17 0 0 1 8 -22Z', fill);
  }
  function mouseFace(c, k, face) {
    c.save(); c.scale(k, k); both(function (s) { D(c, s * 21, -17, 15, FUR[1]); D(c, s * 21, -16, 9.5, '#ffb3c7'); }); O(c, 0, 3, 24, 21, lin(c, -18, 24, FUR[0], FUR[1])); O(c, 0, 12, 13, 9, '#fff');
    both(function (s) { if (face === 'joy') P(c, 'M' + (s * 9 - 5) + ' 2 q5 -7 10 0', null, INK, 3); else { D(c, s * 9, 0, face === 'eek' ? 5.4 : 4.2, INK); D(c, s * 9 - 1.2, -1.6, 1.6, '#fff'); } O(c, s * 16, 8, 4, 2.6, 'rgba(255,120,150,.5)'); P(c, 'M' + s * 9 + ' 11 l' + s * 15 + ' -2 M' + s * 9 + ' 13.5 l' + s * 14 + ' 2', null, 'rgba(90,70,110,.4)', 1.2); });
    O(c, 0, 8, 3.6, 2.8, '#ff7f9f'); if (face === 'eek') O(c, 0, 16, 3, 4, '#8c2f45'); else P(c, 'M-4.5 13 q2.3 3 4.5 0 q2.2 3 4.5 0', null, INK, 1.8); c.restore();
  }
  function soap(c, C, solid) {
    var g = c.createRadialGradient(-10, -14, 6, 0, 0, 48); g.addColorStop(0, C[0]); g.addColorStop(0.62, C[1]); g.addColorStop(1, C[2]); c.globalAlpha = solid; D(c, 0, 0, 46.5, g); c.globalAlpha = 1;
    A.ring(c, 0, 0, 45.5, 'rgba(255,255,255,.55)', 2.4); P(c, 'M-34 20 A40 40 0 0 0 12 38', null, 'rgba(255,255,255,.55)', 5); P(c, 'M30 -26 A40 40 0 0 1 39 6', null, 'rgba(255,230,160,.4)', 4);
  }
  function shine(c) { O(c, -17, -25, 14, 8, 'rgba(255,255,255,.88)', -0.6); D(c, -32, -8, 4, 'rgba(255,255,255,.75)'); }
  // kind: a colour 0 to 4, 'soot' or 'cheese'; inside: a mouse sits in it. u: its radius on the screen
  function bubble(kind, inside, u) {
    return A.unit('b' + kind + (inside ? 'm' : ''), 100, 100, u * 2, function (c) {
      if (kind === 'cheese') { soap(c, ['#fff6c8', '#ffd24a', '#e08f10'], 0.9); P(c, 'M-28 14 L22 -20 Q32 -8 30 14 V22 H-28Z', '#ffb52e', '#c97a10', 3); P(c, 'M-28 14 H30', null, '#c97a10', 3); D(c, -4, 6, 5, '#e8930f'); D(c, 16, -5, 5, '#e8930f'); D(c, 12, 17, 4, '#e8930f'); shine(c); return; }
      if (kind === 'soot') { soap(c, ['#8c8a99', '#5b5a6b', '#34333f'], 0.95); both(function (s) { P(c, 'M' + s * 21 + ' -11 L' + s * 7 + ' -4', null, '#1d1c26', 5); D(c, s * 13, 2, 4.5, '#1d1c26'); }); P(c, 'M-12 21 Q0 11 12 21', null, '#1d1c26', 4); O(c, -17, -28, 12, 6, 'rgba(255,255,255,.4)', -0.6); return; }
      var C = HUES[kind]; soap(c, C, 0.9);
      if (inside) { D(c, 0, 3, 35, 'rgba(255,255,255,.38)'); mouseFace(c, 1.12, 'ok'); } else { c.save(); c.translate(0, 3); c.scale(0.95, 0.95); emblem(c, kind, 'rgba(255,255,255,.72)'); c.restore(); }
      shine(c);
    });
  }
  function letter(ch, kind, size) { return A.unit('l' + ch + kind, 100, 100, size, function (c) { soap(c, HUES[kind], 0.95); c.font = '900 66px ' + A.FONT; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 12; c.strokeStyle = HUES[kind][2]; c.strokeText(ch, 0, 25); c.fillStyle = '#fff'; c.fillText(ch, 0, 25); O(c, -22, -29, 12, 6, 'rgba(255,255,255,.85)', -0.6); }); }
  // a freed mouse under its little umbrella
  function flier(kind, size) {
    return A.unit('flier' + kind, 100, 130, size, function (c) {
      var C = HUES[kind]; P(c, 'M0 -44 V10', null, '#8a5c3c', 3.5); P(c, 'M-44 -20 Q-38 -60 0 -62 Q38 -60 44 -20 Q34 -30 22 -20 Q11 -30 0 -20 Q-11 -30 -22 -20 Q-34 -30 -44 -20Z', C[1], '#fff', 3); P(c, 'M-22 -20 Q-16 -54 0 -62 Q16 -54 22 -20 Q11 -30 0 -20 Q-11 -30 -22 -20Z', C[0]);
      O(c, 0, 44, 15, 15, lin(c, 28, 60, FUR[0], FUR[1])); O(c, 0, 47, 9, 9, '#fff'); both(function (s) { P(c, 'M' + s * 10 + ' 36 Q' + s * 16 + ' 20 ' + s * 2 + ' 8', null, FUR[1], 6); O(c, s * 8, 60, 6, 4, '#ffb3c7'); }); c.save(); c.translate(0, 20); mouseFace(c, 0.78, 'joy'); c.restore();
    });
  }
  // The one who blows the bubbles: sits in the suds, looks to the right. pose: 'aim', 'blow', 'joy', 'eek'
  function hero(size, pose) {
    return A.unit('hero' + pose, 170, 200, size, function (c) {
      c.translate(-6, 20); P(c, 'M-42 62 Q-84 60 -72 20 Q-66 6 -74 -6', null, '#ffb3c7', 7);
      P(c, 'M-40 74 Q-46 6 0 2 Q46 6 40 74Z', lin(c, 0, 74, '#6fb8f5', '#3f7fd0')); for (var i = 0; i < 4; i++) P(c, 'M' + (-39 + i) + ' ' + (22 + i * 14) + ' Q0 ' + (32 + i * 14) + ' ' + (39 - i) + ' ' + (22 + i * 14), null, 'rgba(255,255,255,.75)', 5);
      if (pose === 'joy') both(function (s) { P(c, 'M' + s * 32 + ' 22 Q' + s * 62 + ' 4 ' + s * 56 + ' -28', null, '#5aa2e6', 15); D(c, s * 56, -32, 9, FUR[0]); });
      else { P(c, 'M30 26 Q58 34 56 8', null, '#5aa2e6', 15); P(c, 'M-28 28 Q-6 52 22 38', null, '#5aa2e6', 14); }
      c.save(); c.translate(0, -26); mouseFace(c, 1.75, pose === 'joy' ? 'joy' : pose === 'eek' ? 'eek' : 'ok');
      P(c, 'M-37 -23 Q-30 -66 6 -62 Q44 -58 66 -30 Q46 -40 38 -23 Q0 -40 -37 -23Z', lin(c, -66, -20, '#ff8fb8', '#e0558c')); P(c, 'M-22 -46 Q0 -56 34 -46 M2 -62 Q30 -58 52 -40', null, 'rgba(255,255,255,.55)', 4); P(c, 'M-38 -23 Q0 -40 39 -23', null, '#fff', 12); D(c, 67, -27, 10, '#fff');
      if (pose === 'blow') { both(function (s) { D(c, s * 21, 16, 8, 'rgba(255,190,205,.95)'); }); D(c, 0, 24, 4.5, '#8c2f45'); } c.restore();
      if (pose !== 'joy') { P(c, 'M5 2 Q30 16 54 4', null, '#1f8f9f', 9); P(c, 'M5 2 Q30 16 54 4', null, '#5fd6d6', 5); P(c, 'M43 -9 H70 L66 12 Q56 19 47 12Z', '#5fd6d6', '#1f8f9f', 3); D(c, 52, 1, 2.6, '#fff'); D(c, 61, 6, 2.6, '#fff'); O(c, 56.5, -9, 13.5, 4.5, '#d9fbf8'); D(c, 51, 14, 8, FUR[0]); }
    });
  }
  function duck(size) { return A.unit('duck', 120, 110, size, function (c) { P(c, 'M-46 4 Q-52 42 -6 42 Q46 42 46 6 Q47 -4 38 -8 Q30 8 8 4 Q-22 2 -46 4Z', lin(c, 0, 42, '#ffe04a', '#ffb81f')); P(c, 'M-20 16 Q0 34 22 14 Q6 10 -20 16Z', '#ffa51f'); D(c, -16, -14, 24, lin(c, -38, 10, '#ffe96a', '#ffcc2e')); P(c, 'M-38 -14 Q-58 -14 -56 -4 Q-44 2 -34 -4Z', '#ff8a2e'); D(c, -23, -19, 4.6, INK); D(c, -24.5, -21, 1.7, '#fff'); O(c, -8, -28, 8, 4, 'rgba(255,255,255,.6)', 0.4); }); }
  function suds(w, h, no) {
    return K.pic('suds' + no, w, h, function (c) {
      var n = Math.ceil(w / 15), i; for (i = 0; i < n * 2; i++) { var x = (i % n) * 15 + rnd(i + no * 50) * 14, y = 30 + rnd(i * 3 + no) * 18 + Math.sin(i * 0.33 + no * 2) * 8, r = 13 + rnd(i + 9) * 14; D(c, x, y + 3, r, no ? '#c3d3ee' : '#d3e2f5'); }
      c.fillStyle = no ? '#d5e2f6' : '#f4f9ff'; c.fillRect(0, 50, w, h); for (i = 0; i < n * 2; i++) { x = (i % n) * 15 + rnd(i + no * 50) * 14; y = 30 + rnd(i * 3 + no) * 18 + Math.sin(i * 0.33 + no * 2) * 8; r = 12 + rnd(i + 9) * 13; D(c, x, y, r, no ? '#dbe7f8' : '#f4f9ff'); }
      for (i = 0; i < n; i++) { x = rnd(i + 200) * w; y = 34 + rnd(i + 77) * (h - 40); r = 4 + rnd(i) * 8; A.ring(c, x, y, r, ['rgba(160,190,235,.6)', 'rgba(240,170,210,.5)', 'rgba(150,215,225,.6)'][i % 3], 1.8); D(c, x - r * 0.35, y - r * 0.35, r * 0.22, '#fff'); }
    });
  }

  // ---------- the bathroom at night ----------
  // field: { x, y, w, h } where the bubbles hang; tub: where the bath begins
  function room(w, h, f, tub) {
    return function (c) {
      var i, j, s = 46, x, y; c.fillStyle = lin(c, 0, h, '#16384f', '#235a72', '#2c6f80'); c.fillRect(0, 0, w, h);
      for (j = 0; j * s < h; j++) for (i = -1; i * s < w; i++) { x = i * s + (j % 2) * s / 2; y = j * s; R(c, x + 1.5, y + 1.5, s - 3, s - 3, 5, 'rgba(255,255,255,' + (0.025 + rnd(i * 7 + j * 13) * 0.05) + ')'); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x + 6, y + 5, s - 18, 2); }
      var wx = f.x + f.w * 0.5, wy = f.y + f.h * 0.62, wr = Math.min(f.w * 0.3, 128); if (w > 760) { wx = f.x - 170; wy = h * 0.34; wr = 104; } window_(c, wx, wy, wr);
      if (w > 760) { shelf(c, f.x + f.w + 60, h * 0.36); towel(c, f.x + f.w + 90, h * 0.5); lamp(c, f.x + f.w + 165, 0, h * 0.13); plant(c, f.x - 262, tub + 6, 1.25); }
      c.fillStyle = 'rgba(10,28,48,.28)'; c.fillRect(f.x, 0, f.w, h);
      if (w > f.w + 30) both(function (k) { x = f.x + (k > 0 ? f.w : 0); R(c, x - 5, 0, 10, h, 5, '#b07a35'); R(c, x - 3, 0, 4, h, 2, '#f2cf84'); for (y = 120; y < h; y += 210) { R(c, x - 9, y, 18, 12, 4, '#d6a552'); R(c, x - 9, y, 18, 4, 2, '#f8e0a4'); } });
    };
  }
  function window_(c, x, y, r) {
    c.save(); c.translate(x, y); D(c, 0, 4, r + 13, 'rgba(0,15,30,.3)'); D(c, 0, 0, r + 10, '#e9d9c0'); D(c, 0, 0, r + 4, '#b99a72'); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); c.fillStyle = lin(c, -r, r, '#141c4a', '#3b3f8f', '#8a62b0'); c.fillRect(-r, -r, r * 2, r * 2);
    for (var i = 0; i < 34; i++) { c.globalAlpha = 0.4 + rnd(i) * 0.6; D(c, (rnd(i + 3) - 0.5) * r * 2, (rnd(i + 60) - 0.6) * r * 2, 0.7 + rnd(i + 8) * 1.3, '#fff'); } c.globalAlpha = 1; D(c, r * 0.35, -r * 0.36, r * 0.24, '#fff3cf'); D(c, r * 0.28, -r * 0.42, r * 0.05, '#ecd9a8'); D(c, r * 0.43, -r * 0.28, r * 0.035, '#ecd9a8');
    for (i = 0; i < 9; i++) { var X = -r + i * r * 0.25, H = r * (0.3 + rnd(i + 2) * 0.34); c.fillStyle = i % 2 ? '#232a5c' : '#1b2150'; c.fillRect(X, r - H, r * 0.24, H); P(c, 'M' + (X - 3) + ' ' + (r - H) + ' L' + (X + r * 0.12) + ' ' + (r - H - r * 0.13) + ' L' + (X + r * 0.24 + 3) + ' ' + (r - H) + 'Z', '#2f3672'); for (var j = 0; j < 3; j++) if (rnd(i * 4 + j) > 0.35) R(c, X + r * 0.05 + (j % 2) * r * 0.09, r - H + r * 0.07 + j * r * 0.1, r * 0.055, r * 0.065, 1, '#ffd977'); }
    c.restore(); c.save(); c.translate(x, y); P(c, 'M0 ' + -r + ' V' + r + ' M' + -r + ' 0 H' + r, null, '#e9d9c0', 6); P(c, 'M' + -r * 0.62 + ' ' + -r * 0.3 + ' L' + -r * 0.2 + ' ' + -r * 0.75, null, 'rgba(255,255,255,.18)', 9); c.restore();
  }
  function shelf(c, x, y) { R(c, x - 6, y + 8, 236, 6, 3, 'rgba(0,15,30,.3)'); R(c, x - 10, y, 240, 12, 5, '#c98d52'); R(c, x - 10, y, 240, 4, 2, '#e6b06e'); [['#ff9ec4', 30, 64], ['#7fd6c4', 24, 84], ['#ffcf4a', 34, 48], ['#a98cf0', 26, 72]].forEach(function (b, i) { var X = x + 6 + i * 42; R(c, X, y - b[2], b[1], b[2], 7, b[0]); R(c, X + b[1] / 2 - 5, y - b[2] - 12, 10, 14, 3, '#fff3df'); R(c, X + 3, y - b[2] + b[2] * 0.4, b[1] - 6, b[2] * 0.32, 3, 'rgba(255,255,255,.75)'); R(c, X + 4, y - b[2] + 6, 4, b[2] - 16, 2, 'rgba(255,255,255,.45)'); }); c.save(); c.translate(x + 200, y); plantTop(c, 0.55); c.restore(); }
  function plantTop(c, k) { c.scale(k, k); for (var i = -3; i <= 3; i++) P(c, 'M0 -30 Q' + i * 16 + ' ' + (-92 + Math.abs(i) * 8) + ' ' + i * 25 + ' ' + (-94 + Math.abs(i) * 20) + ' Q' + i * 22 + ' ' + (-56) + ' ' + (i * 4 + 5) + ' -28Z', ['#3f9f6e', '#56bd80', '#2f8258'][(i + 3) % 3]); P(c, 'M-24 -34 H24 L18 0 H-18Z', '#f08a5a'); R(c, -27, -38, 54, 11, 4, '#ff9f6e'); }
  function plant(c, x, y, k) { c.save(); c.translate(x, y); plantTop(c, k * 1.3); c.restore(); }
  function towel(c, x, y) { R(c, x - 20, y, 150, 8, 4, '#d6a552'); R(c, x, y - 2, 104, 128, 8, '#ff8fb0'); R(c, x, y - 2, 104, 12, 6, '#ffb3c7'); R(c, x, y + 84, 104, 12, 0, '#fff'); R(c, x, y + 102, 104, 6, 0, '#fff'); for (var i = 0; i < 13; i++) R(c, x + i * 8 + 1, y + 124, 5, 9, 2, '#ff8fb0'); }
  function lamp(c, x, y, l) { c.drawImage(glow(420, '255,214,130', 0.5), x - 210, l - 160, 420, 420); P(c, 'M' + x + ' ' + y + ' V' + l, null, '#122c40', 4); P(c, 'M' + (x - 48) + ' ' + (l + 40) + ' Q' + (x - 38) + ' ' + (l - 4) + ' ' + x + ' ' + (l - 6) + ' Q' + (x + 38) + ' ' + (l - 4) + ' ' + (x + 48) + ' ' + (l + 40) + 'Z', '#ffcf6a'); D(c, x, l + 42, 13, '#fffbe0'); }
  function glow(size, rgb, a) { return K.pic('glow' + rgb + a + Math.round(size), size, size, function (c) { var h = size / 2, g = c.createRadialGradient(h, h, 0, h, h, h); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }); }
  // the shower pipe the bubbles hang from
  function pipe(w, u) { return K.pic('pipe', w + 24, u * 2.4, function (c) { var y = u * 0.55; R(c, 0, y - u * 0.34, w + 24, u * 0.86, u * 0.4, '#9a6a2c'); R(c, 0, y - u * 0.34, w + 24, u * 0.62, u * 0.3, '#e2b45c'); R(c, 4, y - u * 0.24, w + 16, u * 0.17, u * 0.08, '#fff0c0'); for (var i = 0; i < 7; i++) { var x = 12 + (i + 0.5) * w / 7; P(c, 'M' + (x - u * 0.42) + ' ' + (y + u * 0.4) + ' h' + u * 0.84 + ' l' + u * 0.24 + ' ' + u * 0.5 + ' h' + -u * 1.32 + 'Z', '#c9953f'); } }); }
  function tub(c, w, h, y) { c.fillStyle = lin(c, y, h, '#ffffff', '#dbe6f2', '#a9bdd3'); c.fillRect(0, y + 16, w, h - y); R(c, -20, y, w + 40, 26, 13, '#fff'); c.fillStyle = 'rgba(90,120,160,.28)'; c.fillRect(0, y + 26, w, 5); }

  root.Draw = { HUES: HUES, bubble: bubble, letter: letter, flier: flier, hero: hero, duck: duck, suds: suds, room: room, pipe: pipe, tub: tub, glow: glow };
})(window);
return window.Draw;
},
tower: function (window) {
/* Cat Tower: rules with no DOM (node cattower/tests/rules.test.js).
 *
 * A cat swings from a balloon; drop() lets it fall on the pile. Up is +y, a cat is about 2 wide and 1 high.
 * Every cat holds points: more the higher it lies, and more for every `purr` (landing in the middle) in a row.
 * save() keeps the points and starts the next, harder tower, but only from goal() cats. Cats that fall take their
 * points with them and cost one of three bowls of milk. A tower of LIFE cats gives a bowl back. No highest score.
 * The pile is a chain: at each joint the weight above must stay over the part that touches (`load`, 1 = tips over).
 * The whole pile also sways: it moves by lean * height. */
(function (root) {
  'use strict';
  var STEP = 1 / 240, FALL = 0.36, PURR = 0.16, LIFE = 14, HANG = 4.2, REACH = 2.5;
  var MOODS = {
    sleepy: { w: 2, h: 1, m: 1 }, cuddle: { w: 2, h: 1, m: 1 }, stretch: { w: 2, h: 0.95, m: 1 }, push: { w: 1.9, h: 1.05, m: 1 },
    big: { w: 2.8, h: 1.35, m: 2.3 }, kitten: { w: 1.25, h: 0.72, m: 0.4 }, zoom: { w: 1.9, h: 0.95, m: 0.9 }
  };
  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function newGame(seed) {
    var g = { rand: rng(seed), t: 0, score: 0, tower: 1, left: 3, cats: [], lean: 0, leanV: 0, streak: 0, purrs: 0, most: 0, high: 0, saved: 0, id: 0, held: null, next: null, phase: 0, ready: 0, falling: null, load: 0, weak: -1, over: false, events: [], gust: 0, gustIn: 9, dropped: 0, pause: 0 };
    g.next = pick(g); g.held = pick(g); g.held = { kind: 'sleepy', dir: 1, look: g.held.look }; return g;
  }
  // The first cats are easy ones; moods come one by one.
  function pick(g) {
    var d = g.dropped, r = g.rand(), bag = ['sleepy', 'sleepy', 'sleepy'];
    if (d > 1) bag.push('cuddle', 'cuddle'); if (d > 3) bag.push('stretch', 'stretch'); if (d > 5) bag.push('kitten', 'big'); if (d > 7) bag.push('push', 'push'); if (d > 11) bag.push('zoom');
    if (g.tower > 2) bag.push('push', 'stretch', 'zoom');
    return { kind: bag[Math.floor(r * bag.length)], dir: g.rand() < 0.5 ? -1 : 1, look: Math.floor(g.rand() * 6) };
  }
  function goal(g) { return Math.min(12, 4 + g.tower); }
  function base(g) { return Math.max(0.95, 1.6 - 0.13 * (g.tower - 1)); }        // half the width of what the tower stands on
  function middle(g) { return Math.max(0.08, PURR - 0.007 * (g.tower - 1)); }      // how near the middle counts as a purr
  function height(g) { var c = g.cats[g.cats.length - 1]; return c ? c.y + c.h : 0; }
  function pot(g) { return g.cats.reduce(function (s, c) { return s + c.pts; }, 0); }
  function speed(g) { return (1.35 + 0.05 * g.cats.length + 0.2 * (g.tower - 1)) * (g.held && g.held.kind === 'zoom' ? 1.5 : 1); }
  function crane(g) { return REACH * Math.sin(g.phase); }
  function bend(g, y) { return g.lean * y; }          // how far to the side the pile is at a height
  function canSave(g) { return !g.over && !g.falling && !g.pause && g.cats.length >= goal(g) && g.t >= g.ready; }

  function drop(g) {
    if (g.over || g.falling || g.pause || g.t < g.ready) return false;
    var m = MOODS[g.held.kind];
    g.falling = { id: ++g.id, kind: g.held.kind, dir: g.held.dir, look: g.held.look, x: crane(g), y: height(g) + HANG - m.h, y0: height(g) + HANG - m.h, t: 0, w: m.w, h: m.h, m: m.m };
    g.held = null; g.dropped++; g.events.push({ type: 'drop' }); return true;
  }
  function refill(g) { g.held = g.next; g.next = pick(g); g.ready = g.t + 0.25; }

  function land(g) {
    var f = g.falling, top = g.cats[g.cats.length - 1], y = height(g), under = top ? top.x : 0, x = f.x - bend(g, y), dx = x - under, half = top ? top.w * 0.43 : base(g);
    g.falling = null;
    if (Math.abs(dx) > half + f.w * 0.3) { fell(g, [{ kind: f.kind, look: f.look, dir: f.dir, x: f.x, y: y, w: f.w, h: f.h }], dx > 0 ? 1 : -1); refill(g); return; }
    var purr = Math.abs(dx) <= middle(g), k = g.cats.length + 1;
    if (purr) { x = under; dx = 0; g.streak++; g.purrs++; g.most = Math.max(g.most, g.streak); g.leanV *= 0.4; } else g.streak = 0;
    var c = { id: f.id, kind: f.kind, dir: f.dir, look: f.look, x: x, y: y, w: f.w, h: f.h, m: f.m, mx: 0, t: 0, done: false, squash: 1, pts: 0 };
    c.pts = Math.round(10 * k * g.tower * (1 + 0.5 * g.streak) * (f.kind === 'kitten' ? 2 : f.kind === 'zoom' ? 1.5 : 1));
    g.cats.push(c); g.high = Math.max(g.high, g.cats.length); g.leanV += dx * 0.022 * f.m;
    g.events.push({ type: 'land', x: x, y: y, purr: purr, streak: g.streak, points: c.pts, kind: f.kind });
    refill(g);
  }
  // What a cat does a moment after it has landed.
  function act(g, c, i) {
    c.done = true; var b = g.cats[i - 1];
    if (c.kind === 'cuddle') { g.leanV *= 0.2; g.events.push({ type: 'cuddle', x: c.x, y: c.y }); }
    if (c.kind === 'stretch') { g.events.push({ type: 'stretch', x: c.x, y: c.y, dir: c.dir }); g.leanV += c.dir * 0.012; }
    if (c.kind === 'push') { if (b && b.kind !== 'cuddle' && b.kind !== 'big') { b.to = b.x + c.dir * 0.34; g.leanV += c.dir * 0.012; g.events.push({ type: 'push', x: b.x, y: b.y, dir: c.dir }); } else g.events.push({ type: 'calm', x: c.x, y: c.y }); }
  }
  // The heaviest strained joint: weight above against the middle of what touches.
  function strain(g) {
    var m = 0, mx = 0, my = 0, worst = 0, at = -1, side = 1;
    for (var i = g.cats.length - 1; i >= 0; i--) {
      var c = g.cats[i], b = g.cats[i - 1];
      m += c.m; mx += c.m * (c.x + c.mx); my += c.m * (c.y + c.h * 0.5);
      var bl = b ? b.x - b.w * 0.43 + Math.min(0, b.mx) : -base(g), br = b ? b.x + b.w * 0.43 + Math.max(0, b.mx) : base(g), l = Math.max(bl, c.x - c.w * 0.43 + Math.min(0, c.mx)), r = Math.min(br, c.x + c.w * 0.43 + Math.max(0, c.mx)), mid = (l + r) / 2, half = Math.max(0.05, (r - l) / 2);
      if (c.kind === 'cuddle' || b && b.kind === 'cuddle') half *= 1.3;
      var off = (mx / m + g.lean * (my / m - c.y) * 2.2 - mid) / half; c.load = Math.abs(off);
      if (Math.abs(off) > worst) { worst = Math.abs(off); at = i; side = off > 0 ? 1 : -1; }
    }
    g.load = worst; g.weak = at; g.side = side;
  }
  function fell(g, cats, side) {
    g.left--; g.streak = 0; g.events.push({ type: 'fall', cats: cats, side: side, left: g.left });
    if (g.left <= 0) { g.score += Math.floor(pot(g) / 2); g.over = true; g.events.push({ type: 'over', half: Math.floor(pot(g) / 2) }); }
  }
  function save(g) {
    if (!canSave(g)) return false;
    var p = pot(g), n = g.cats.length; g.score += p; g.saved++; g.events.push({ type: 'save', points: p, n: n, cats: g.cats });
    if (n >= LIFE && g.left < 3) { g.left++; g.events.push({ type: 'milk' }); }
    g.cats = []; g.lean = g.leanV = 0; g.tower++; g.pause = 1.5; g.load = 0; g.weak = -1; g.streak = 0; g.gust = 0; g.gustIn = 7;
    return true;
  }

  function step(g, dt) {
    if (g.over) return;
    var i, c, k = g.cats.length, y = height(g); g.t += dt;
    if (g.pause) { g.pause = Math.max(0, g.pause - dt); if (!g.pause) { g.ready = g.t + 0.2; g.events.push({ type: 'tower', n: g.tower }); } return; }
    g.phase += speed(g) * dt;
    // sway: slower and wider the higher the pile, drawn to the side it is heavy on; it never stops completely
    var bias = 0, m = 0; for (i = 0; i < k; i++) { c = g.cats[i]; bias += c.m * (c.x + c.mx); m += c.m; } bias = m ? bias / m : 0;
    var stiff = 16 / (1 + y / 9), rest = bias * 0.008 + Math.sin(g.t * 1.7) * 0.0011 * k * (1 + 0.15 * g.tower);
    if (g.tower > 2) {      // wind, from the third tower
      g.gustIn -= dt; if (g.gustIn < 0) { if (!g.gust) { g.gust = g.rand() < 0.5 ? -1 : 1; g.gustIn = 1.6; g.events.push({ type: 'wind', dir: g.gust }); } else { g.gust = 0; g.gustIn = 6 + g.rand() * 5; } }
      rest += g.gust * 0.011;
    }
    g.leanV += (-(g.lean - rest) * stiff - g.leanV * 1.3) * dt; g.lean += g.leanV * dt;
    for (i = 0; i < k; i++) {
      c = g.cats[i]; c.t += dt; c.squash = Math.max(0, c.squash - dt * 3);
      if (!c.done && c.t > 0.75) act(g, c, i);
      if (c.kind === 'cuddle' && c.done && i && c.t < 1.6) c.x += ((g.cats[i - 1].x) - c.x) * Math.min(1, dt * 2.2);
      if (c.kind === 'stretch' && c.done) c.mx += (c.dir * 0.5 - c.mx) * Math.min(1, dt * 6);
      if (c.to !== undefined) { c.x += (c.to - c.x) * Math.min(1, dt * 7); if (Math.abs(c.to - c.x) < 0.005) c.to = undefined; }
    }
    if (g.falling) { var f = g.falling; f.t += dt / FALL; f.y = f.y0 + (y - f.y0) * f.t * f.t; if (f.t >= 1) land(g); }
    strain(g);
    if (g.load > 1) { g.tip = (g.tip || 0) + dt; if (g.tip > 0.3) { g.tip = 0; var off = g.cats.splice(g.weak), yy = g.lean; fell(g, off.map(function (o) { return { kind: o.kind, look: o.look, dir: o.dir, x: o.x + yy * o.y, y: o.y, w: o.w, h: o.h }; }), g.side); g.leanV -= g.side * 0.02; strain(g); } }
    else g.tip = 0;
  }

  // Drops when the cat is over the middle, missing by more the lower `sharp` (0 to 1) is; saves at `stop` cats.
  function bot(g, sharp, rand, stop) {
    if (g.over || g.pause) return;
    if (canSave(g) && (g.cats.length >= Math.max(goal(g), stop) || g.load > 0.85)) { save(g); return; }
    if (g.falling || g.t < g.ready + 0.3 || (g.cats.length && g.cats[g.cats.length - 1].t < 1.2)) return;
    if (g.want === undefined) g.want = (rand() + rand() + rand() - 1.5) * (1 - sharp) * 0.9;
    var top = g.cats[g.cats.length - 1], at = (top ? top.x : 0) + bend(g, height(g)) + g.leanV * height(g) * FALL * 0.7 + g.want, x = crane(g);
    if (Math.abs(x - at) < 0.05) { drop(g); g.want = undefined; }
  }
  var api = { STEP: STEP, MOODS: MOODS, LIFE: LIFE, HANG: HANG, REACH: REACH, newGame: newGame, step: step, drop: drop, save: save, canSave: canSave, goal: goal, base: base, pot: pot, height: height, crane: crane, bend: bend, bot: bot, rng: rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(window);
/* Cat Tower: how everything looks. A cat is drawn once per mood, coat and face, and copied from then on. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, R = root.Rules, P = A.P, D = A.D, O = A.O, rnd = A.rnd, lin = A.lin, both = A.both, INK = '#2b2233';
  // light, middle, dark, tummy, stripes
  var COATS = [['#ffc27a', '#f59a45', '#d1732a', '#fff0d9', '#d9782c'], ['#b9c0d0', '#8f98ad', '#6b7389', '#eef1f7', '#69718a'], ['#fffaf0', '#f0e4d4', '#cdb9a4', '#ffffff', '#e0ccb4'], ['#5d5570', '#423b54', '#2d273c', '#8d84a3', '#352f45'], ['#e6c39a', '#cda172', '#a67a4e', '#fff3e0', '#8f6540'], ['#ffd0dc', '#f3a5ba', '#cf7690', '#fff2f5', '#e38ba4']];

  // face: 'zz', 'ok', 'joy', 'eek'
  function faceOf(c, face, kind, pale) {
    var e = 11.5;
    both(function (s) {
      var x = s * e;
      if (face === 'zz') P(c, 'M' + (x - 6) + ' -1 q6 6 12 0', null, pale ? '#fff' : INK, 3.2);
      else if (face === 'joy') P(c, 'M' + (x - 6) + ' 2 q6 -8 12 0', null, pale ? '#fff' : INK, 3.4);
      else { var r = face === 'eek' ? 8 : 6.6; D(c, x, 0, r, face === 'eek' ? '#fff' : '#ffe27a'); O(c, x, 0, face === 'eek' ? 2.6 : 3, face === 'eek' ? 2.6 : 5.2, INK); D(c, x - 2, -2, 1.7, '#fff'); if (kind === 'push' && face === 'ok') P(c, 'M' + (x - 9 * s - 1) + ' -5 L' + (x + 8 * s) + ' -10', null, INK, 3.6); }
      O(c, s * 20, 8, 5, 3, 'rgba(255,110,130,.42)'); P(c, 'M' + s * 21 + ' 6 l' + s * 13 + ' -2 M' + s * 21 + ' 10 l' + s * 13 + ' 2', null, pale ? 'rgba(255,255,255,.55)' : 'rgba(60,40,60,.45)', 1.7);
    });
    P(c, 'M-4 6 h8 l-4 4.6Z', '#f0798c'); if (face === 'eek') O(c, 0, 16, 5, 6, '#8c2f45'); else if (face === 'joy') P(c, 'M-7 12 Q0 23 7 12Z', '#8c2f45'); else P(c, 'M-7 12 q3.5 4.5 7 0 q3.5 4.5 7 0', null, pale ? '#fff' : INK, 2.5);
  }
  function head(c, C, face, kind, k) {
    c.save(); c.scale(k, k); both(function (s) { P(c, 'M' + s * 8 + ' -20 L' + s * 27 + ' -36 Q' + s * 33 + ' -18 ' + s * 28 + ' -4Z', C[1]); P(c, 'M' + s * 15 + ' -20 L' + s * 25 + ' -29 Q' + s * 28 + ' -18 ' + s * 25 + ' -10Z', '#f7a9b4'); });
    O(c, 0, 0, 32, 26, lin(c, -26, 26, C[0], C[1])); P(c, 'M-7 -24 v8 M0 -26 v10 M7 -24 v8', null, C[4], 4); O(c, 0, 11, 14, 10, C[3]); faceOf(c, face, kind, C === COATS[3]);
    if (kind === 'cuddle') { c.save(); c.translate(0, -31); c.scale(0.8, 0.8); P(c, 'M0 8 C-20 -6 -9 -20 0 -9 C9 -20 20 -6 0 8Z', '#ff5a7e', '#fff', 3); c.restore(); }
    if (kind === 'zoom') { both(function (s) { D(c, s * 11.5, -1, 11, '#33405a'); D(c, s * 11.5, -1, 8, face === 'eek' ? '#fff' : '#9fe6f7'); O(c, s * 11.5, 0, 3, 4, INK); }); P(c, 'M-32 -5 L-22 -2 M32 -5 L22 -2', null, '#33405a', 5); }
    c.restore();
  }
  // Drawn 50 pixels to the unit with its feet at 0, 0; look: the coat. A cat lies like a loaf, its head to one side.
  function paint(c, kind, look, face) {
    var m = R.MOODS[kind], w = m.w * 50, h = m.h * 50, C = COATS[look % 6], x = w / 2, b = h * 0.86, long = kind === 'stretchy', side = 1;
    if (long) { w = 150; x = 75; }
    // tail
    P(c, 'M' + (-x + 12) + ' -10 Q' + (-x - 16) + ' -8 ' + (-x - 12) + ' ' + (-h * 0.55) + ' Q' + (-x - 8) + ' ' + (-h * 0.8) + ' ' + (-x + 1) + ' ' + (-h * 0.62), null, C[2], 11); P(c, 'M' + (-x + 12) + ' -11 Q' + (-x - 14) + ' -9 ' + (-x - 11) + ' ' + (-h * 0.55), null, C[1], 7);
    // body
    P(c, 'M' + (-x + 4) + ' -2 Q' + (-x - 5) + ' ' + -b + ' ' + (-x * 0.35) + ' ' + -b + ' L' + x * 0.4 + ' ' + -b + ' Q' + (x + 5) + ' ' + -b + ' ' + (x - 2) + ' -2 Q0 4 ' + (-x + 4) + ' -2Z', lin(c, -b, 0, C[0], C[1], C[2])); O(c, x * 0.1, -5, x * 0.62, h * 0.2, C[3]);
    for (var i = 0; i < 4; i++) { var q = -x * 0.72 + i * x * 0.3; P(c, 'M' + q + ' ' + (-b * (i ? 0.98 : 0.8)) + ' q-4 ' + h * 0.2 + ' 1 ' + h * 0.34, null, C[4], 5.5); }
    O(c, -x * 0.3, -b * 0.82, x * 0.4, h * 0.1, 'rgba(255,255,255,.22)');
    if (kind === 'cuddle') { both(function (s) { P(c, 'M' + s * (x - 12) + ' -14 q' + s * 12 + ' 8 ' + s * 6 + ' 24', null, C[2], 13); P(c, 'M' + s * (x - 12) + ' -14 q' + s * 12 + ' 8 ' + s * 6 + ' 24', null, C[0], 9); }); }
    else if (long) { P(c, 'M' + (x - 26) + ' -10 H' + (x + 6), null, C[2], 15); P(c, 'M' + (x - 26) + ' -11 H' + (x + 6), null, C[0], 11); }
    else { O(c, x * 0.36, -5, 12, 7, C[0]); O(c, x * 0.7, -5, 12, 7, C[0]); P(c, 'M' + x * 0.33 + ' -5 v5 M' + x * 0.67 + ' -5 v5', null, C[2], 2); }
    c.save(); c.translate(kind === 'kitten' ? x * 0.2 : long ? x * 0.5 : x * 0.38, -h * (kind === 'big' ? 0.6 : 0.62)); if (face === 'zz') c.rotate(0.1); head(c, C, face, kind, kind === 'big' ? 1.12 : kind === 'kitten' ? 0.78 : 0.88); c.restore();
    if (kind === 'stretch') { c.save(); c.translate(-x * 0.42, -b - 1); P(c, 'M-15 0 H15 M-15 0 l6 -5 M-15 0 l6 5 M15 0 l-6 -5 M15 0 l-6 5', null, '#fff', 7); P(c, 'M-15 0 H15 M-15 0 l6 -5 M-15 0 l6 5 M15 0 l-6 -5 M15 0 l-6 5', null, '#4b8fe0', 3.6); c.restore(); }
    if (kind === 'push') { P(c, 'M' + (x - 14) + ' -16 L' + (x + 7) + ' -5', null, C[2], 14); P(c, 'M' + (x - 14) + ' -16 L' + (x + 7) + ' -5', null, C[0], 10); }
  }
  // One picture: 4 x 2.6 units with the feet a bit above the lower edge.
  function cat(kind, look, face, u) {
    return K.pic('cat' + kind + look + face + Math.round(u), u * 4, u * 2.6, function (c) {
      var a = document.createElement('canvas'), b = document.createElement('canvas'), q, i, e = u * 0.07;
      a.width = b.width = Math.ceil(u * 8); a.height = b.height = Math.ceil(u * 5.2); q = a.getContext('2d'); q.scale(2, 2); q.translate(u * 2, u * 2.3); q.scale(u / 50, u / 50); paint(q, kind, look, face);
      q = b.getContext('2d'); q.drawImage(a, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#fffdf6'; q.fillRect(0, 0, a.width, a.height);
      c.setTransform(1, 0, 0, 1, 0, 0); for (i = 0; i < 14; i++) c.drawImage(b, Math.cos(i * 0.449) * e, Math.sin(i * 0.449) * e); c.drawImage(a, 0, 0);
    });
  }
  // x, y: where the feet are. flip: -1 looks to the left
  function put(c, kind, look, face, x, y, u, sx, sy, rot, flip) { var p = cat(kind, look, face, u); c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(sx * (flip || 1), sy); c.drawImage(p, -u * 2, -u * 2.3, u * 4, u * 2.6); c.restore(); }

  // ---------- what hangs and stands ----------
  function balloon(size) {
    return A.unit('balloon', 150, 230, size, function (c) {
      P(c, 'M-34 14 L-17 74 M34 14 L17 74 M0 20 V74', null, '#8a5c3c', 3); P(c, 'M0 26 Q-66 -16 -56 -62 Q-46 -108 0 -108 Q46 -108 56 -62 Q66 -16 0 26Z', '#ff7a8e'); P(c, 'M0 26 Q-34 -16 -30 -62 Q-24 -108 0 -108 Q24 -108 30 -62 Q34 -16 0 26Z', '#fff3df'); P(c, 'M0 26 Q-13 -16 -11 -62 Q-8 -108 0 -108 Q8 -108 11 -62 Q13 -16 0 26Z', '#ff7a8e'); O(c, -30, -76, 9, 20, 'rgba(255,255,255,.4)', 0.4);
      P(c, 'M-22 72 H22 L17 98 Q0 104 -17 98Z', '#c98d52'); P(c, 'M-20 80 H20 M-18 88 H18 M-10 73 V100 M0 73 V101 M10 73 V100', null, '#9a6534', 2.2); A.R(c, -25, 68, 50, 8, 4, '#e6b06e');
    });
  }
  function claw(size) { return A.unit('claw', 100, 60, size, function (c) { P(c, 'M0 -28 V-6 M0 -8 Q-30 -8 -34 20 M0 -8 Q30 -8 34 20', null, '#6b4634', 9); P(c, 'M0 -28 V-6 M0 -8 Q-30 -8 -34 20 M0 -8 Q30 -8 34 20', null, '#ffcf4a', 5); D(c, 0, -8, 7, '#e8443c'); }); }
  // What the tower stands on: half = half its width in units. It gets narrower, and stranger.
  function stand(n, half, u) {
    return K.pic('stand' + n + '@' + Math.round(u), u * 5, u * 2.4, function (c) {
      var w = half * 50; c.scale(u / 50, u / 50); c.translate(125, 10); O(c, 0, 98, w + 26, 11, 'rgba(40,20,60,.25)'); var k = (n - 1) % 5;
      if (k === 0) { P(c, 'M' + (-w - 6) + ' 14 Q' + (-w - 22) + ' 0 ' + -w + ' 0 H' + w + ' Q' + (w + 22) + ' 0 ' + (w + 6) + ' 14 L' + (w + 12) + ' 92 Q0 106 ' + (-w - 12) + ' 92Z', lin(c, 0, 98, '#ff8fab', '#d9577f')); P(c, 'M' + (-w - 6) + ' 40 H' + (w + 6) + ' M' + (-w - 8) + ' 68 H' + (w + 8), null, 'rgba(255,255,255,.35)', 5); both(function (s) { D(c, s * (w + 8), 6, 8, '#ffcf4a'); }); A.R(c, -w - 2, -2, w * 2 + 4, 13, 6, '#ffd6e0'); }
      if (k === 1) { P(c, 'M' + (-w + 8) + ' 10 L' + (-w - 6) + ' 98 M' + (w - 8) + ' 10 L' + (w + 6) + ' 98 M' + (-w - 1) + ' 64 H' + (w + 1), null, '#a8683a', 11); A.R(c, -w - 4, -2, w * 2 + 8, 18, 8, '#e0a260'); P(c, 'M' + (-w + 8) + ' 5 H' + w * 0.5, null, 'rgba(255,255,255,.4)', 3); }
      if (k === 2) { [['#4b9fe0', -4, 70, 9], ['#ffcf4a', 6, 44, 0], ['#e8576b', -5, 20, -7], ['#7fcf8a', 0, -2, 0]].forEach(function (b) { A.R(c, -w + b[3] - 5, b[2], w * 2 + 10, 25, 5, b[0]); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(-w + b[3] + 3, b[2] + 8, w * 1.2, 4); }); }
      if (k === 3) { P(c, 'M-10 40 L-26 98 M10 40 L26 98 M0 40 V98', null, '#5d6b8a', 9); P(c, 'M0 12 V44', null, '#8a97b5', 16); A.R(c, -w, -2, w * 2, 17, 8, '#ffb347'); A.R(c, -w + 4, 0, w * 2 - 8, 6, 3, 'rgba(255,255,255,.4)'); }
      if (k === 4) { D(c, 0, 58, 40, '#6cc7e8'); P(c, 'M-34 36 Q0 62 36 40 M-40 60 Q0 88 40 62 M-10 20 Q-30 60 0 98', null, '#fff', 4); O(c, -14, 36, 11, 7, 'rgba(255,255,255,.5)', -0.5); A.R(c, -w, -2, w * 2, 14, 7, '#b98ae0'); P(c, 'M-12 12 L0 22 L12 12Z', '#9a6cc4'); }
    });
  }
  function milk(size, full) { return A.unit('milk' + full, 80, 60, size, function (c) { P(c, 'M-34 -8 H34 Q30 24 0 24 Q-30 24 -34 -8Z', full ? '#ff7a8e' : '#6b6480'); O(c, 0, -8, 34, 14, full ? '#ffb0bf' : '#857d9c'); O(c, 0, -8, 28, 10.5, full ? '#fff' : '#57506c'); if (full) P(c, 'M-24 6 Q-18 14 -8 17', null, 'rgba(255,255,255,.6)', 4); }); }
  function bird(size, f) { return A.unit('bird' + f, 70, 50, size, function (c) { O(c, 0, 4, 18, 13, '#fff'); D(c, 15, -5, 9, '#fff'); P(c, 'M22 -6 l12 3 l-11 4Z', '#ffb02e'); D(c, 17, -6, 2, INK); P(c, f ? 'M-8 2 Q-14 -24 6 -22 Q8 -8 6 2Z' : 'M-8 4 Q-16 24 4 24 Q8 12 6 4Z', '#cfe3f5'); P(c, 'M-15 2 L-30 -4 L-28 8Z', '#cfe3f5'); }); }

  // ---------- from the garden up to the stars ----------
  // t: 0 on the ground, 1 above the clouds, 2 among the stars
  var SKY = [['#5fb8f0', '#b5e3f7', '#ffeccb'], ['#7f86e0', '#c9a4e6', '#ffc9d2'], ['#2c2a78', '#5a469c', '#a56cc0'], ['#0d0f3a', '#1f1f5c', '#3d3685']];
  function mix(a, b, k) { function h(s, i) { return parseInt(s.substr(1 + i * 2, 2), 16); } return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(h(a, i) + (h(b, i) - h(a, i)) * k); }).join() + ')'; }
  function sky(c, w, h, up) { var t = Math.min(2.999, up / 11), i = Math.floor(t), g = c.createLinearGradient(0, 0, 0, h * 0.85); [0, 1, 2].forEach(function (k) { g.addColorStop(k / 2, mix(SKY[i][k], SKY[i + 1][k], t - i)); }); c.fillStyle = g; c.fillRect(0, 0, w, h); }
  function cloud(size, i) { return A.unit('cloud' + i, 220, 100, size, function (c) { [[-60, 14, 32], [-26, -6, 40], [20, -14, 46], [62, 12, 34], [0, 20, 44]].forEach(function (b) { O(c, b[0], b[1] + 6, b[2], b[2] * 0.7, i ? '#e9cdf0' : '#e4eefb'); }); [[-60, 10, 30], [-26, -12, 38], [20, -20, 44], [62, 8, 31], [0, 10, 42]].forEach(function (b) { O(c, b[0], b[1], b[2], b[2] * 0.66, '#fff'); }); }); }
  // Houses and hills far behind, w wide; the bottom line is the ground.
  function town(w, h) {
    return K.pic('town', w, h, function (c) {
      var i, x, n = Math.ceil(w / 62) + 1; P(c, 'M0 ' + h * 0.42 + ' Q' + w * 0.25 + ' ' + h * 0.2 + ' ' + w * 0.5 + ' ' + h * 0.4 + ' T' + w + ' ' + h * 0.32 + ' V' + h + ' H0Z', '#b9a7dd');
      for (i = 0; i < n; i++) {
        x = i * 62 - 14 + rnd(i) * 12; var t = h * (0.3 + rnd(i + 5) * 0.28), b = 46 + rnd(i + 9) * 16, col = ['#f7c7a3', '#f2a5a0', '#ffe0ad', '#b7d8c4', '#c9b8ea'][i % 5]; c.fillStyle = col; c.fillRect(x, t, b, h - t); c.fillStyle = 'rgba(80,40,90,.12)'; c.fillRect(x + b * 0.72, t, b * 0.28, h - t);
        P(c, 'M' + (x - 6) + ' ' + (t + 3) + ' L' + (x + b / 2) + ' ' + (t - 30) + ' L' + (x + b + 6) + ' ' + (t + 3) + 'Z', ['#a8506a', '#7a5aa8', '#c9684f'][i % 3]); if (i % 2) { c.fillStyle = '#8f5a55'; c.fillRect(x + b * 0.7, t - 34, 9, 22); }
        for (var r = 0; r < 3; r++) for (var q = 0; q < 2; q++) { A.R(c, x + 8 + q * (b - 27), t + 16 + r * 32, 12, 17, 3, rnd(i * 7 + r * 2 + q) < 0.65 ? '#fff3b0' : '#8a86b8'); }
      }
    }, Math.min(2, root.devicePixelRatio || 1));
  }
  function garden(w, h) {
    return K.pic('garden', w, h, function (c) {
      var i, x; for (i = 0; i < w / 26 + 1; i++) { x = i * 26; P(c, 'M' + (x + 3) + ' ' + h * 0.62 + ' V' + 24 + ' L' + (x + 12) + ' 10 L' + (x + 21) + ' 24 V' + h * 0.62 + 'Z', i % 2 ? '#fff6e6' : '#ffeccf'); } c.fillStyle = '#e8cfae'; c.fillRect(0, 36, w, 8); c.fillRect(0, h * 0.42, w, 8);
      P(c, 'M0 ' + h * 0.52 + ' Q' + w * 0.3 + ' ' + h * 0.44 + ' ' + w * 0.6 + ' ' + h * 0.52 + ' T' + w + ' ' + h * 0.5 + ' V' + h + ' H0Z', lin(c, h * 0.45, h, '#a5dc82', '#5fb06a'));
      for (i = 0; i < w / 13; i++) { x = rnd(i) * w; var y = h * (0.6 + rnd(i + 90) * 0.36); P(c, 'M' + (x - 5) + ' ' + (y - 8) + ' L' + x + ' ' + y + ' L' + (x + 1) + ' ' + (y - 11) + ' M' + x + ' ' + y + ' L' + (x + 6) + ' ' + (y - 7), null, '#4b9a5a', 2.4); }
      for (i = 0; i < w / 34; i++) { x = rnd(i + 300) * w; y = h * (0.62 + rnd(i + 390) * 0.32); P(c, 'M' + x + ' ' + y + ' v14', null, '#4b9a5a', 3); for (var k = 0; k < 5; k++) D(c, x + Math.cos(k * 1.257) * 5.5, y + Math.sin(k * 1.257) * 5.5, 4.6, ['#ff7a8e', '#fff', '#b98ae0', '#ffd257'][i % 4]); D(c, x, y, 3.8, '#ffb02e'); }
    }, Math.min(2, root.devicePixelRatio || 1));
  }
  function planet(size) { return A.unit('planet', 160, 120, size, function (c) { c.save(); c.rotate(-0.3); P(c, 'M-70 0 A70 18 0 0 1 70 0', null, '#ffe3a8', 8); c.restore(); D(c, 0, 0, 40, '#ff9ec4'); c.save(); c.beginPath(); c.arc(0, 0, 40, 0, 7); c.clip(); O(c, 14, 16, 46, 40, 'rgba(150,60,140,.25)'); O(c, -4, -20, 40, 6, 'rgba(255,255,255,.4)'); O(c, 0, 8, 44, 5, 'rgba(200,80,150,.35)'); c.restore(); c.save(); c.rotate(-0.3); P(c, 'M-70 0 A70 18 0 0 0 70 0', null, '#ffe3a8', 8); c.restore(); }); }
  root.Draw = { COATS: COATS, cat: cat, put: put, balloon: balloon, claw: claw, stand: stand, milk: milk, bird: bird, sky: sky, cloud: cloud, town: town, garden: garden, planet: planet };
})(window);
return window.Draw;
},
knight: function (window) {
/* Day for Knight: how everything looks, once by day and once by night. Pictures are made once and then copied. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, R = A.R, rnd = A.rnd, lin = A.lin, both = A.both, INK = '#2a2140', U = 44;   // U: dots per unit in the pictures of islands

  function glow(size, rgb, a) { return K.pic('gl' + rgb + a + Math.round(size), size, size, function (c) { var g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }, 1); }
  function star(c, x, y, r, fill) { P(c, 'M' + x + ' ' + (y - r) + ' Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + ' Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + ' Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z', fill); }
  function rays(c, r, n, long, fill) { for (var i = 0; i < n; i++) { c.save(); c.rotate(i / n * 6.2832); P(c, 'M' + -r * 0.2 + ' ' + -r * 1.08 + ' L0 ' + -r * (i % 2 ? long : 1 + (long - 1) * 0.7) + ' L' + r * 0.2 + ' ' + -r * 1.08 + 'Z', fill, fill, 4); c.restore(); } }
  function sleepy(c, x, r, ink) { both(function (s) { P(c, 'M' + (x + s * r * 0.36 - r * 0.15) + ' ' + -r * 0.04 + ' q' + r * 0.15 + ' ' + r * 0.16 + ' ' + r * 0.3 + ' 0', null, ink, r * 0.075); }); }

  // ---------- sky ----------
  function sky(night, w, h) {
    return K.pic('sky' + night, w, h, function (c) {
      var i, r = Math.min(w * 0.17, h * 0.1, 84), x = w * (night ? 0.7 : 0.72), y = h * 0.25;
      c.fillStyle = night ? lin(c, 0, h, '#0d0b3a', '#2a1f70', '#5b3b9c', '#a35aa8') : lin(c, 0, h, '#38b2e6', '#8bdcea', '#ffeec2', '#ffc48f'); c.fillRect(0, 0, w, h);
      if (night) {
        P(c, 'M' + -20 + ' ' + h * 0.34 + ' Q' + w * 0.3 + ' ' + h * 0.05 + ' ' + (w + 20) + ' ' + h * 0.12 + ' L' + (w + 20) + ' ' + h * 0.24 + ' Q' + w * 0.4 + ' ' + h * 0.2 + ' -20 ' + h * 0.5 + 'Z', 'rgba(170,140,255,.13)');
        for (i = 0; i < 90; i++) D(c, rnd(i) * w, rnd(i + 200) * h * 0.72, 0.6 + rnd(i + 9) * 1.3, 'rgba(255,255,255,' + (0.35 + rnd(i + 40) * 0.6) + ')'); for (i = 0; i < 9; i++) star(c, rnd(i + 70) * w, rnd(i + 80) * h * 0.55, 5 + rnd(i) * 6, '#fff3c4');
        c.drawImage(glow(r * 6, '190,170,255', 0.5), x - r * 3, y - r * 3, r * 6, r * 6); c.save(); c.translate(x, y); D(c, 0, 0, r, lin(c, -r, r, '#fffbe6', '#ffe6a8')); D(c, -r * 0.5, r * 0.45, r * 0.15, 'rgba(214,170,100,.35)'); D(c, r * 0.55, -r * 0.35, r * 0.11, 'rgba(214,170,100,.35)'); D(c, -r * 0.6, -r * 0.3, r * 0.09, 'rgba(214,170,100,.3)');
        sleepy(c, 0, r, '#8a5f4a'); O(c, 0, r * 0.34, r * 0.1, r * 0.07, '#8a5f4a'); both(function (s) { O(c, s * r * 0.55, r * 0.22, r * 0.15, r * 0.09, 'rgba(255,130,120,.4)'); });
        P(c, 'M' + -r * 0.86 + ' ' + -r * 0.5 + ' Q0 ' + -r * 1.1 + ' ' + r * 0.86 + ' ' + -r * 0.5 + ' Q' + r * 0.9 + ' ' + -r * 1.7 + ' ' + r * 1.65 + ' ' + -r * 0.9 + ' Q' + r * 0.7 + ' ' + -r * 2.1 + ' ' + -r * 0.86 + ' ' + -r * 0.5 + 'Z', '#7b62e0'); P(c, 'M' + -r * 0.9 + ' ' + -r * 0.5 + ' Q0 ' + -r * 1.08 + ' ' + r * 0.9 + ' ' + -r * 0.5, null, '#fff', r * 0.22); D(c, r * 1.66, -r * 0.86, r * 0.19, '#fff'); c.restore();
      } else {
        c.drawImage(glow(r * 7, '255,250,210', 0.85), x - r * 3.5, y - r * 3.5, r * 7, r * 7); c.save(); c.translate(x, y); rays(c, r, 16, 1.5, '#ffd34d'); D(c, 0, 0, r, lin(c, -r, r, '#fff0a0', '#ffbf3a'));
        both(function (s) { O(c, s * r * 0.34, -r * 0.05, r * 0.1, r * 0.14, '#7a4a28'); D(c, s * r * 0.34 - r * 0.03, -r * 0.1, r * 0.04, '#fff'); O(c, s * r * 0.58, r * 0.2, r * 0.15, r * 0.1, 'rgba(255,110,80,.45)'); }); P(c, 'M' + -r * 0.26 + ' ' + r * 0.2 + ' Q0 ' + r * 0.6 + ' ' + r * 0.26 + ' ' + r * 0.2 + 'Z', '#a2452e'); c.restore();
      }
    }, 1.5);
  }
  function cloud(night, i, size) {
    return A.unit('cl' + night + i, 220, 100, size, function (c) {
      var B = [[-60, 14, 32], [-26, -4, 40], [22, -12, 46], [64, 12, 32], [0, 20, 44]]; B.forEach(function (b) { O(c, b[0], b[1] + 7, b[2], b[2] * 0.7, night ? '#4a3a94' : i ? '#ffd9b8' : '#cdeaf5'); }); B.forEach(function (b) { O(c, b[0], b[1] - 2, b[2] * 0.95, b[2] * 0.64, night ? '#6a56b8' : '#fff'); });
    });
  }
  // Far land, 900 wide and made so that it can be laid side by side. layer 0 is furthest away.
  var FAR = 900;
  function tower(c, x, y, w, h, C, lit, i) {
    R(c, x - w / 2, y - h, w, h + 60, 2, C[0]); c.fillStyle = 'rgba(0,0,30,.1)'; c.fillRect(x + w * 0.12, y - h, w * 0.38, h + 60); for (var k = 0; k < 3; k++) { c.fillStyle = C[0]; c.fillRect(x - w * 0.62 + k * w * 0.47, y - h - w * 0.2, w * 0.3, w * 0.24); } R(c, x - w * 0.62, y - h, w * 1.24, w * 0.22, 2, C[0]);
    if (i % 2) { P(c, 'M' + -0.68 * w + ' 0 L0 ' + -w * 1.6 + ' L' + 0.68 * w + ' 0Z', null); c.save(); c.translate(x, y - h - w * 0.12); P(c, 'M' + -0.72 * w + ' 0 Q' + -0.1 * w + ' ' + -w * 0.7 + ' 0 ' + -w * 1.9 + ' Q' + 0.1 * w + ' ' + -w * 0.7 + ' ' + 0.72 * w + ' 0Z', C[1]); P(c, 'M0 ' + -w * 1.85 + ' V' + -w * 2.5, null, C[2], 2); P(c, 'M0 ' + -w * 2.5 + ' l' + w * 0.7 + ' ' + w * 0.2 + ' l' + -w * 0.7 + ' ' + w * 0.22 + 'Z', C[2]); c.restore(); }
    P(c, 'M' + (x - w * 0.13) + ' ' + (y - h * 0.62) + ' v' + -w * 0.24 + ' a' + w * 0.13 + ' ' + w * 0.15 + ' 0 0 1 ' + w * 0.26 + ' 0 v' + w * 0.24 + 'Z', lit);
  }
  function far(night, layer, h) {
    return K.pic('far' + night + layer, FAR, h, function (c) {
      var i, x, y, C = night ? [['#3c2f86', '#2c2270', '#8f7bea'], ['#2a2168', '#1d164f', '#7f6be0']][layer] : [['#f7d3bd', '#ee9f98', '#ff7f7a'], ['#9fd6b0', '#f0a35e', '#ff7a5c']][layer], lit = night ? '#ffd879' : layer ? '#7fbf97' : '#eebba6', hill = night ? ['#453691', '#2f2574'][layer] : ['#f3cbb2', '#8fd0a0'][layer];
      function land(base, amp, fill, f) { var d = 'M0 ' + h; for (var q = 0; q <= FAR; q += 15) d += ' L' + q + ' ' + (base + Math.sin(q / FAR * 6.2832 * f) * amp + Math.sin(q / FAR * 6.2832 * (f + 2) + 1) * amp * 0.5); P(c, d + ' L' + FAR + ' ' + h + 'Z', fill); }
      if (!layer) { [[150, 34, 110], [196, 46, 170], [246, 32, 96], [610, 30, 90], [652, 42, 140], [690, 26, 74]].forEach(function (t, k) { tower(c, t[0], h * 0.55, t[1], t[2], C, lit, k + 1 - (k % 3 === 1 ? 1 : 0) + (k % 3 === 1 ? 1 : 0)); }); land(h * 0.46, 20, lin(c, h * 0.3, h, hill, night ? '#5a45a8' : '#ffe0c2'), 2); }
      else {
        land(h * 0.5, 26, lin(c, h * 0.35, h, hill, night ? '#42338c' : '#c8ebb9'), 3);
        for (i = 0; i < 26; i++) { x = 14 + i * 34 + rnd(i) * 14; y = h * (0.56 + rnd(i + 3) * 0.2); var s = 16 + rnd(i + 5) * 18; P(c, 'M' + x + ' ' + (y + s * 0.7) + ' V' + y, null, night ? '#1d164f' : '#a8714f', 4); if (i % 3) { O(c, x, y - s * 0.5, s * 0.55, s * 0.8, night ? '#241b5e' : ['#6fbf87', '#7ccb8e'][i % 2]); O(c, x - s * 0.14, y - s * 0.75, s * 0.2, s * 0.3, night ? 'rgba(150,130,255,.2)' : 'rgba(255,255,255,.28)'); } else P(c, 'M' + (x - s * 0.55) + ' ' + y + ' L' + x + ' ' + (y - s * 1.9) + ' L' + (x + s * 0.55) + ' ' + y + 'Z', night ? '#281e66' : '#5fb283'); }
      }
    }, 1.5);
  }

  // ---------- islands ----------
  // kind 0 sun, 1 moon, 2 castle wall; len in units, to the nearest half; real: false for the outline that shows where it will be
  var DEEP = 3.4, OVER = 1.3;
  function island(kind, len, real) {
    len = Math.max(2, Math.round(len * 2) / 2);
    return K.pic('is' + kind + len + real, (len + 1.6) * U, (DEEP + OVER) * U, function (c) {
      var w = len * U, i, x, n, d, s; c.translate(0.8 * U, OVER * U);
      if (kind === 2) {
        d = 'M-6 0 H' + (w + 6) + ' V22 H' + w + ' L' + (w - 14) + ' ' + U * 2.6 + ' Q' + w / 2 + ' ' + U * 3.3 + ' 14 ' + U * 2.6 + ' L0 22 H-6Z'; P(c, d, lin(c, 0, U * 3, '#d9d3e6', '#a99fc4', '#7f74a3')); c.save(); c.clip(new Path2D(d));
        for (i = 0; i < 7; i++) for (x = -(i % 2) * 22; x < w + 20; x += 44) if (rnd(x * 3 + i * 7 + len) < 0.62) R(c, x + 2, 24 + i * 17, 40, 14, 4, rnd(x + i) < 0.5 ? 'rgba(255,255,255,.2)' : 'rgba(70,50,110,.13)'); c.restore();
        R(c, -8, -2, w + 16, 20, 6, '#efeaf7'); R(c, -8, 12, w + 16, 7, 3, 'rgba(90,70,140,.28)'); for (x = 6; x < w - 20; x += 44) { R(c, x, U * 1.9, 0, 0, 0, '#000'); }
        for (i = 0; i < len / 3; i++) { x = 20 + rnd(i + len) * (w - 40); P(c, 'M' + x + ' 16 q-7 20 3 34 q8 12 0 26', null, '#6cae7c', 4); for (n = 0; n < 4; n++) O(c, x + (n % 2 ? 6 : -5), 26 + n * 13, 6, 3.6, '#86c98f', n % 2 ? 0.5 : -0.5); }
        both(function (q) { x = q < 0 ? w * 0.18 : w * 0.82; P(c, 'M' + (x - 13) + ' 34 h26 v36 l-13 -9 l-13 9Z', q < 0 ? '#ffbf3a' : '#8a72ee'); if (q < 0) { D(c, x, 48, 6, '#fff3c4'); } else P(c, 'M' + (x + 3) + ' 41 a7.5 7.5 0 1 0 5 11 a6 6 0 0 1 -5 -11Z', '#fff'); });
        return;
      }
      s = [['#ffe27a', '#7fce5e', '#4fa653', '#e79a62', '#c26a48', '#8d4640'], ['#8ff5ea', '#3fc0c9', '#2590ae', '#6a56c4', '#46379c', '#2b2170']][kind];
      d = 'M-10 8 Q-12 -2 4 -2 H' + (w - 4) + ' Q' + (w + 12) + ' -2 ' + (w + 10) + ' 8 Q' + (w + 4) + ' 26 ' + (w - 16) + ' 38'; n = Math.max(2, Math.round(len / 1.7)); for (i = n - 1; i > 0; i--) { x = w * i / n; d += ' Q' + (x + w / n * 0.35) + ' ' + (62 + rnd(i + len) * 60) + ' ' + x + ' ' + (44 + rnd(i * 3 + len) * 26); } d += ' Q14 60 14 38 Q-6 26 -10 8Z';
      if (!real) { c.globalAlpha = 0.16; P(c, d, kind ? '#8f7cff' : '#fff'); c.globalAlpha = 1; c.setLineDash([9, 9]); P(c, d, null, kind ? 'rgba(70,45,160,.75)' : 'rgba(255,226,140,.8)', 3.4); c.setLineDash([]); c.globalAlpha = 0.85; n = w / 2; if (kind) P(c, 'M' + (n + 4) + ' 12 a10 10 0 1 0 8 15 a8.5 8.5 0 0 1 -8 -15Z', 'rgba(70,45,160,.75)'); else { D(c, n, 22, 7, 'rgba(255,226,140,.9)'); c.save(); c.translate(n, 22); rays(c, 8, 8, 1.7, 'rgba(255,226,140,.9)'); c.restore(); } return; }
      P(c, d, lin(c, 0, 110, s[3], s[4], s[5])); c.save(); c.clip(new Path2D(d)); for (i = 0; i < len * 2.5; i++) O(c, rnd(i + len) * w, 34 + rnd(i + 30) * 60, 7 + rnd(i) * 8, 5 + rnd(i + 1) * 4, kind ? 'rgba(160,140,255,.22)' : 'rgba(255,220,170,.28)', rnd(i) * 2); c.restore();
      if (kind) for (i = 0; i < len / 2.2; i++) { x = 18 + rnd(i + 11 + len) * (w - 36); P(c, 'M' + (x - 7) + ' 44 L' + (x - 2) + ' 78 L' + (x + 5) + ' 44Z', '#a5f4ff'); P(c, 'M' + (x + 3) + ' 42 L' + (x + 9) + ' 64 L' + (x + 13) + ' 42Z', '#6fd4f0'); }
      // the grass on top
      var e = 'M-12 6 Q-12 -6 4 -6 H' + (w - 4) + ' Q' + (w + 12) + ' -6 ' + (w + 12) + ' 6'; for (x = w + 12, i = 0; x > -12; x -= 15, i++) e += ' Q' + (x - 3) + ' ' + (20 + rnd(i + len) * 11) + ' ' + Math.max(-12, x - 15) + ' ' + 11; P(c, e + 'Z', lin(c, -6, 26, s[1], s[2])); P(c, 'M-4 -4 H' + (w + 4), null, s[0], 5);
      for (i = 0; i < len * 1.4; i++) {
        x = 8 + rnd(i * 5 + len * 3) * (w - 16); n = rnd(i + 17 + len);
        if (n < 0.4) P(c, 'M' + (x - 5) + ' -5 q-2 -9 -5 -12 M' + x + ' -5 v-15 M' + (x + 5) + ' -5 q2 -8 5 -11', null, s[1], 3.4);
        else if (!kind) { if (n < 0.68) { var tu = n < 0.54 ? ['#ff6f8f', '#ffa3b5'] : ['#9a7bea', '#c3adff']; P(c, 'M' + x + ' -4 V-24', null, '#4fa653', 3.5); O(c, x + 6, -12, 7, 3, '#6cbf58', -0.6); P(c, 'M' + (x - 8) + ' -36 l4 5 l4 -7 l4 7 l4 -5 V-28 Q' + x + ' -16 ' + (x - 8) + ' -28Z', tu[0], tu[0], 2); O(c, x - 3, -28, 2, 4.5, tu[1]); } else { P(c, 'M' + x + ' -4 V-15', null, '#4fa653', 3); [0, 1, 2, 3, 4].forEach(function (q) { D(c, x + Math.cos(q * 1.257) * 4.6, -18 + Math.sin(q * 1.257) * 4.6, 3.6, n < 0.85 ? '#ff8fa8' : '#fff'); }); D(c, x, -18, 3, '#ffd34d'); } }
        else if (n < 0.72) { P(c, 'M' + (x - 4) + ' -4 Q' + (x - 1) + ' -14 ' + (x - 3) + ' -20 H' + (x + 3) + ' Q' + (x + 1) + ' -14 ' + (x + 4) + ' -4Z', '#e9ddff'); P(c, 'M' + (x - 14) + ' -18 Q' + (x - 12) + ' -37 ' + x + ' -37 Q' + (x + 12) + ' -37 ' + (x + 14) + ' -18 Q' + x + ' -12 ' + (x - 14) + ' -18Z', n < 0.55 ? '#ff7fd0' : '#67e6ff'); D(c, x - 5, -27, 3, 'rgba(255,255,255,.85)'); D(c, x + 5, -24, 2.3, 'rgba(255,255,255,.85)'); }
        else { P(c, 'M' + x + ' -4 Q' + (x + 4) + ' -18 ' + (x - 2) + ' -28', null, '#3fc0c9', 3); D(c, x - 2, -30, 5, '#a9fff4'); D(c, x - 2, -30, 9, 'rgba(140,255,240,.25)'); }
      }
    });
  }

  // ---------- the knight and the others ----------
  // pose: 0 to 3 running, 'up', 'down', 'ouch'. Feet at the lower edge of a 100 x 120 picture (y = 52).
  function knight(size, pose, night) {
    return A.sticker('kn' + pose + night, size, function (c) {
      c.translate(0, 2); var run = typeof pose === 'number', a = run ? pose * 1.5708 : 0, bob = run ? Math.abs(Math.sin(a)) * -3 : 0, M = night ? ['#cfd6ff', '#8f98dc', '#5b62a8'] : ['#ffffff', '#c9d2e2', '#8b97b0'], red = night ? '#8a6bff' : '#ff5a5a', red2 = night ? '#5b40c9' : '#c9333f';
      function leg(dx, lift, back) { P(c, 'M' + (back ? -5 : 6) + ' 20 L' + (dx + (back ? -5 : 6)) + ' ' + (38 - lift), null, back ? M[2] : M[1], 10); R(c, dx + (back ? -11 : 0), 36 - lift, 17, 9, 4, back ? '#4d3a5c' : '#66486f'); }
      if (run) { leg(-Math.sin(a) * 13, Math.max(0, Math.cos(a)) * 10, true); leg(Math.sin(a) * 13, Math.max(0, -Math.cos(a)) * 10); } else if (pose === 'up') { leg(-13, 2, true); leg(9, 13); } else { leg(-8, 9, true); leg(9, 3); }
      c.translate(0, bob);
      P(c, pose === 'down' ? 'M-8 -6 Q-34 -34 -44 -30 Q-30 -14 -34 -2 Q-20 6 -8 14Z' : pose === 'up' ? 'M-8 -6 Q-30 8 -36 30 Q-24 24 -14 32 Q-8 18 -4 14Z' : 'M-8 -6 Q-32 -4 -42 ' + (8 + bob * 2) + ' Q-32 10 -35 22 Q-20 14 -8 16Z', lin(c, -20, 30, red, red2));      // cape
      R(c, -15, -8, 30, 31, 12, lin(c, -8, 23, M[0], M[1])); P(c, 'M-14 12 Q0 20 14 12', null, red, 5); D(c, 3, 3, 5, night ? '#ffe27a' : '#ffc42e');
      // helmet, with a feather
      P(c, 'M-4 -42 Q-28 -58 -37 -36 Q-24 -40 -12 -30Z', red); P(c, 'M-6 -41 Q-24 -50 -32 -38', null, 'rgba(255,255,255,.4)', 3);
      R(c, -23, -45, 47, 40, 18, lin(c, -45, -5, M[0], M[1])); P(c, 'M-20 -17 Q0 -6 22 -17', null, M[2], 2.5); R(c, -4, -31, 30, 15, 7, '#2a2140'); D(c, 6, -23.5, pose === 'ouch' ? 2.2 : 4, night ? '#ffe27a' : '#fff'); D(c, 18, -23.5, pose === 'ouch' ? 2.2 : 4, night ? '#ffe27a' : '#fff'); O(c, -9, -37, 8, 3.6, 'rgba(255,255,255,.7)', -0.4); D(c, -13, -20, 2.6, M[2]);
      // arm with a small shield
      P(c, 'M9 2 L' + (pose === 'up' ? '26 -12' : pose === 'down' ? '25 -6' : '20 8'), null, M[1], 8); c.save(); c.translate(pose === 'up' ? 28 : pose === 'down' ? 27 : 21, pose === 'up' ? -12 : pose === 'down' ? -5 : 8); P(c, 'M-10 -11 H10 V0 Q8 11 0 15 Q-8 11 -10 0Z', night ? '#3b2f8c' : '#ffc42e', '#fff', 2.5); if (night) P(c, 'M2 -6 a6 6 0 1 0 4 9 a5 5 0 0 1 -4 -9Z', '#ffe27a'); else { D(c, 0, 0, 4, '#ff6b3d'); } c.restore();
    }, '#fff');
  }
  // The sun dragon is awake by day, the moon dragon by night.
  function dragon(size, kind, awake) {
    return A.sticker('dr' + kind + awake, size, function (c) {
      var C = kind ? ['#b79bff', '#7a56e0', '#4d31a8', '#e9dcff'] : ['#ffb27a', '#f2603a', '#b83426', '#ffe9b8']; c.translate(0, awake ? 4 : 12);
      P(c, 'M18 26 Q46 30 42 6 Q41 0 46 -6', null, C[1], 9); P(c, 'M46 -16 l7 11 l-14 1Z', C[2]);
      if (awake) both(function (s) { P(c, 'M' + s * 12 + ' -2 Q' + s * 30 + ' -40 ' + s * 48 + ' -28 Q' + s * 40 + ' -18 ' + s * 44 + ' -8 Q' + s * 34 + ' -10 ' + s * 32 + ' 2 Q' + s * 22 + ' -2 ' + s * 14 + ' 10Z', C[2]); }); else P(c, 'M4 6 Q30 -14 36 14 Q24 8 10 22Z', C[2]);
      O(c, 2, 20, 27, awake ? 21 : 15, lin(c, 0, 40, C[0], C[1])); O(c, -4, 26, 16, awake ? 14 : 8, C[3]); if (awake) { O(c, -13, 39, 9, 5, C[1]); O(c, 13, 39, 9, 5, C[1]); }
      c.save(); c.translate(-6, awake ? -10 : 12); both(function (s) { P(c, 'M' + s * 9 + ' -17 L' + s * 18 + ' -33 L' + s * 21 + ' -12Z', '#fff3d0'); }); P(c, 'M-4 -22 l5 -9 l5 9Z', C[2]); O(c, 0, 0, 27, 21, lin(c, -21, 21, C[0], C[1])); O(c, -7, 9, 18, 10, C[3]); D(c, -14, 5, 2, C[2]); D(c, -4, 5, 2, C[2]);
      if (awake) { both(function (s) { O(c, s * 11 - 3, -6, 6.5, 7.5, '#fff'); D(c, s * 11 - 5, -5, 3.4, INK); P(c, 'M' + (s * 11 - 3 - s * 7) + ' ' + -10 + ' L' + (s * 11 - 3 + s * 7) + ' ' + -16, null, C[2], 4); }); P(c, 'M-20 12 Q-7 19 6 12', null, C[2], 3); P(c, 'M-16 13 l3 6 l3 -5Z M-4 14 l3 5 l3 -6Z', '#fff'); }
      else { both(function (s) { P(c, 'M' + (s * 11 - 9) + ' -4 q6 6 12 0', null, INK, 3.4); }); O(c, -8, 13, 3.5, 3, C[2]); } c.restore();
    }, '#fff');
  }
  function coin(size, night, faint) {
    return A.unit('co' + night + faint, 100, 100, size, function (c) {
      if (faint) c.globalAlpha = 0.38;
      if (night) { P(c, 'M14 -40 A42 42 0 1 0 38 24 A34 34 0 0 1 14 -40Z', lin(c, -40, 40, '#fffbe0', '#c9b8ff'), faint ? null : '#5b40c9', 5); if (!faint) star(c, 22, -8, 15, '#fff'); }
      else { rays(c, 26, 10, 1.7, '#ffb52e'); D(c, 0, 0, 28, faint ? '#ffd34d' : '#ff9a1f'); D(c, 0, -1, 24, lin(c, -24, 24, '#fff3a8', '#ffc42e')); O(c, -8, -10, 8, 5, 'rgba(255,255,255,.8)', -0.5); }
    });
  }
  function bell(size) { return A.sticker('bell', size, function (c) { P(c, 'M-34 44 V-30 Q-34 -42 -20 -42 H24', null, '#8a5a3c', 9); c.translate(14, 2); P(c, 'M0 -40 V-26', null, '#6b4634', 4); P(c, 'M-22 16 Q-15 8 -15 -8 Q-14 -27 0 -27 Q14 -27 15 -8 Q15 8 22 16Z', lin(c, -27, 16, '#ffe98a', '#f0a52a')); D(c, 0, 20, 6, '#b8741a'); P(c, 'M-22 16 H22', null, '#ffd34d', 6); P(c, 'M-7 -17 Q-10 -6 -10 2', null, 'rgba(255,255,255,.7)', 4); }); }
  function heart(size, full) { return A.unit('he' + full, 60, 56, size, function (c) { P(c, 'M0 24 C-38 0 -22 -28 0 -12 C22 -28 38 0 0 24Z', full ? lin(c, -20, 24, '#ff8fa0', '#f0374f') : 'rgba(255,255,255,.18)', full ? '#fff' : 'rgba(255,255,255,.5)', 4); if (full) O(c, -11, -7, 5, 3.5, 'rgba(255,255,255,.8)', -0.5); }); }
  function owl(size, f) { return A.sticker('owl' + f, size, function (c) { both(function (s) { P(c, f ? 'M' + s * 14 + ' -4 Q' + s * 40 + ' -40 ' + s * 48 + ' -22 Q' + s * 40 + ' -2 ' + s * 16 + ' 14Z' : 'M' + s * 14 + ' -8 Q' + s * 44 + ' -4 ' + s * 44 + ' 26 Q' + s * 30 + ' 22 ' + s * 14 + ' 12Z', '#8a5f48'); }); O(c, 0, 0, 23, 28, lin(c, -28, 28, '#b98663', '#94664b')); O(c, 0, 10, 15, 16, '#f3dcbd'); both(function (s) { P(c, 'M' + s * 8 + ' -22 L' + s * 20 + ' -36 L' + s * 21 + ' -16Z', '#94664b'); D(c, s * 9.5, -10, 10.5, '#fff6e6'); D(c, s * 9, -9, 5.4, INK); D(c, s * 9 - 2, -11, 2, '#fff'); P(c, 'M' + s * 8 + ' 28 v9', null, '#ffb02e', 5); }); P(c, 'M-4 -3 H4 L0 6Z', '#ffb02e'); }); }

  root.Draw = { U: U, DEEP: DEEP, OVER: OVER, FAR: FAR, sky: sky, cloud: cloud, far: far, island: island, knight: knight, dragon: dragon, coin: coin, bell: bell, heart: heart, owl: owl, glow: glow, star: star };
})(window);
return window.Draw;
},
doors: function (window) {
/* Doors & Snores: how everything looks: rooms, doors, things, the small guest and the troll. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, R = A.R, rnd = A.rnd, lin = A.lin, both = A.both, INK = '#2b2233';
  var HUE = { red: ['#ff7f7a', '#e5404e', '#a82438'], yellow: ['#ffe58a', '#ffc12e', '#c9820f'], green: ['#9be8a0', '#43b868', '#23824a'], blue: ['#9ad4ff', '#3f92ea', '#2361b5'], purple: ['#d6b3ff', '#9a5fe6', '#6233ad'] };
  var TINT = { heart: 'red', star: 'yellow', moon: 'purple', drop: 'blue', clover: 'green', crown: 'yellow' };
  // wall, its pattern, wood, wood in shade, floor, floor in shade
  var TONES = [['#5a7d9e', '#6a8fb0', '#8a5a3c', '#5f3a2a', '#b98152', '#7a4c35'], ['#8a5f7f', '#9c7092', '#7d4e38', '#553226', '#a8714c', '#6d4232'], ['#5f8a72', '#709b83', '#8a5a3c', '#5b3829', '#c08a58', '#80533a'], ['#a06b4f', '#b27c5f', '#6f4634', '#4a2c24', '#9c6a4a', '#65402f'], ['#665fa0', '#7870b3', '#85553f', '#57352b', '#b07a55', '#744a37'], ['#4f8a8f', '#609ba0', '#7f5239', '#533226', '#b5805a', '#784e3a']];

  function glow(size, rgb, a) { return K.pic('gl' + rgb + a + Math.round(size), size, size, function (c) { var g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }, 1); }
  // ---------- signs: heart, star, moon, drop, clover, crown; about 60 wide ----------
  function shape(c, s, fill, stroke, w) {
    var d = { heart: 'M0 27 C-42 0 -23 -33 0 -13 C23 -33 42 0 0 27Z', moon: 'M10 -29 A29 29 0 1 0 28 14 A23 23 0 0 1 10 -29Z', drop: 'M0 -32 Q28 4 17 19 Q0 36 -17 19 Q-28 4 0 -32Z', crown: 'M-29 -16 L-15 1 L0 -25 L15 1 L29 -16 L23 22 H-23Z' }[s], i, a, r;
    if (s === 'star') { d = ''; for (i = 0; i < 10; i++) { a = i * 0.6283 - 1.5708; r = i % 2 ? 13.5 : 31; d += (i ? 'L' : 'M') + (Math.cos(a) * r).toFixed(1) + ' ' + (Math.sin(a) * r + 2).toFixed(1); } d += 'Z'; }
    if (s === 'clover') { d = 'M-3 6 Q-2 22 -9 30 H9 Q2 22 3 6Z M0 -30 a14 14 0 0 1 11 22 a14 14 0 1 1 -10 20 h-2 a14 14 0 1 1 -10 -20 a14 14 0 0 1 11 -22Z'; }
    P(c, d, fill, stroke, w || 4);
  }
  function button(s, size, look) {      // look: '', 'lit', 'dark'
    return A.unit('bt' + s + look, 100, 100, size, function (c) { var H = HUE[TINT[s] || s]; R(c, -44, -38, 88, 84, 20, 'rgba(30,14,20,.5)'); R(c, -44, -44, 88, 84, 20, look === 'lit' ? '#fff3b8' : look === 'dark' ? '#3a3450' : lin(c, -44, 40, '#fff8e8', '#ecd9b8')); if (look === 'lit') { c.strokeStyle = '#ffc12e'; c.lineWidth = 7; K.box(c, -41, -41, 82, 78, 17); c.stroke(); } c.translate(0, -2); if (HUE[s]) { D(c, 0, 0, 27, H[2]); D(c, 0, -2, 25, lin(c, -27, 25, H[0], H[1])); O(c, -8, -12, 9, 5, 'rgba(255,255,255,.75)', -0.5); } else shape(c, s, look === 'dark' ? H[0] : H[1], look === 'dark' ? null : H[2], 4); });
  }
  function mark(s, size) { return A.unit('mark' + s, 130, 130, size, function (c) { c.drawImage(glow(130, '140,255,214', 0.75), -65, -65, 130, 130); shape(c, s, '#d6fff0', '#7dffd2', 5); }); }
  function key(s, tone, size) { return A.sticker('key' + s + tone, size, function (c) { var H = HUE[tone]; P(c, 'M0 0 V42 M0 41 H14 M0 28 H11', null, '#b8741a', 11); P(c, 'M0 0 V42 M0 41 H14 M0 28 H11', null, '#ffd34d', 6); c.translate(0, -15); c.scale(0.94, 0.94); shape(c, s, H[1], H[2], 5); O(c, -7, -7, 6, 3.6, 'rgba(255,255,255,.7)', -0.6); }); }
  function goldkey(size) { return A.sticker('gold', size, function (c) { c.rotate(0.6); P(c, 'M0 -6 V40 M0 39 H15 M0 26 H12', null, '#b8741a', 12); P(c, 'M0 -6 V40 M0 39 H15 M0 26 H12', null, '#ffd34d', 7); A.ring(c, 0, -20, 15, '#b8741a', 13); A.ring(c, 0, -20, 15, '#ffd34d', 8); }); }

  // ---------- things to look behind; 100 x 100, standing on y = 46 ----------
  var THING = {
    painting: function (c, i) { R(c, -42, -40, 84, 80, 8, '#b8741f'); R(c, -39, -40, 78, 74, 7, lin(c, -40, 34, '#ffe08a', '#d9962f')); R(c, -30, -31, 60, 56, 3, '#9fd3e8'); c.save(); c.beginPath(); c.rect(-30, -31, 60, 56); c.clip(); if (i % 2) { D(c, 12, -14, 9, '#ffe27a'); P(c, 'M-34 28 L-12 -6 L6 14 L18 2 L36 28Z', '#5f9f7a'); } else { O(c, 0, 24, 24, 20, '#6f8a4a'); O(c, 0, -2, 17, 18, '#9cc06a'); both(function (s) { D(c, s * 6, -5, 2.4, INK); O(c, s * 18, -3, 5, 4, '#9cc06a'); }); O(c, 0, 2, 5, 4, '#7fa352'); P(c, 'M-7 10 Q0 14 7 10', null, INK, 2.4); } c.restore(); },
    mirror: function (c) { O(c, 0, 2, 35, 44, '#8a4f2c'); O(c, 0, 0, 34, 43, lin(c, -43, 43, '#ffe9a8', '#cf8d2c')); O(c, 0, 0, 26, 35, lin(c, -35, 35, '#e3f6ff', '#8fc4e0')); P(c, 'M-16 6 L10 -24 M-8 16 L18 -14', null, 'rgba(255,255,255,.85)', 6); D(c, 0, -44, 7, '#e5404e'); },
    antlers: function (c) { P(c, 'M-24 -8 Q-18 40 0 42 Q18 40 24 -8 Q0 -22 -24 -8Z', '#8a5a3c'); both(function (s) { P(c, 'M' + s * 8 + ' 2 Q' + s * 34 + ' -4 ' + s * 32 + ' -40 M' + s * 26 + ' -8 L' + s * 44 + ' -26 M' + s * 31 + ' -20 L' + s * 18 + ' -38', null, '#c9a27a', 10); P(c, 'M' + s * 8 + ' 2 Q' + s * 34 + ' -4 ' + s * 32 + ' -40 M' + s * 26 + ' -8 L' + s * 44 + ' -26 M' + s * 31 + ' -20 L' + s * 18 + ' -38', null, '#f5e0c0', 6); }); D(c, 0, 16, 12, '#a06b45'); P(c, 'M-10 12 H10', null, '#e5404e', 6); },
    barrel: function (c) { P(c, 'M-30 -42 H30 Q44 2 30 46 H-30 Q-44 2 -30 -42Z', lin(c, -42, 46, '#d79a5c', '#99602f')); P(c, 'M-13 -42 Q-19 2 -13 46 M13 -42 Q19 2 13 46', null, 'rgba(80,40,20,.45)', 3); P(c, 'M-36 -22 H36 M-36 26 H36', null, '#5d6478', 9); O(c, 0, -42, 30, 8, '#e8b67a'); O(c, 0, -42, 23, 5, '#a86d3a'); },
    armour: function (c) { P(c, 'M-20 46 V20 H20 V46 H5 V30 H-5 V46Z', '#8b97b0'); P(c, 'M-26 -10 Q-32 26 -18 28 H18 Q32 26 26 -10Z', lin(c, -10, 28, '#e6ebf5', '#9aa5bd')); both(function (s) { D(c, s * 28, -4, 11, '#c9d2e2'); P(c, 'M' + s * 30 + ' 4 V24', null, '#aab4c9', 9); }); R(c, -18, -46, 36, 36, 14, lin(c, -46, -10, '#f3f6fb', '#aab4c9')); R(c, -13, -33, 26, 8, 4, INK); P(c, 'M0 -46 Q4 -62 22 -56', null, '#e5404e', 9); },
    vase: function (c, i) { var H = HUE[['blue', 'red', 'green'][i % 3]]; P(c, 'M-14 -26 Q-10 -14 -28 4 Q-40 30 -16 46 H16 Q40 30 28 4 Q10 -14 14 -26Z', lin(c, -26, 46, H[0], H[1])); R(c, -18, -34, 36, 11, 5, H[1]); P(c, 'M-31 14 q8 -9 15 0 t15 0 t15 0 t15 0', null, '#fff', 4.5); O(c, -16, 14, 5, 13, 'rgba(255,255,255,.35)', 0.2); [[-12, -48], [10, -52], [0, -40]].forEach(function (p, q) { P(c, 'M' + p[0] * 0.4 + ' -32 L' + p[0] + ' ' + p[1], null, '#43b868', 3.5); D(c, p[0], p[1], 8, ['#ffc12e', '#ff8fb0', '#fff'][q]); D(c, p[0], p[1], 3, '#b8741a'); }); },
    plant: function (c) { [[-30, -20, -0.7], [30, -22, 0.7], [-14, -38, -0.25], [14, -40, 0.25], [0, -28, 0]].forEach(function (l, i) { P(c, 'M0 14 L' + l[0] * 0.7 + ' ' + l[1] * 0.6, null, '#23824a', 4); O(c, l[0], l[1], 11, 20, i % 2 ? '#58c47a' : '#3fae62', l[2]); P(c, 'M' + l[0] * 0.75 + ' ' + (l[1] + 14) + ' L' + l[0] * 1.15 + ' ' + (l[1] - 14), null, 'rgba(255,255,255,.35)', 2); }); P(c, 'M-26 8 H26 L19 46 H-19Z', lin(c, 8, 46, '#e8875a', '#b8542f')); R(c, -30, 2, 60, 12, 5, '#f09a6c'); },
    chest: function (c) { R(c, -42, -8, 84, 50, 7, lin(c, -8, 42, '#b87842', '#7f4a28')); P(c, 'M-42 -4 Q-42 -36 0 -36 Q42 -36 42 -4Z', lin(c, -36, 0, '#d79a5c', '#a86a38')); P(c, 'M-42 -3 H42 M-26 -30 V42 M26 -30 V42', null, '#ffc93c', 7); R(c, -9, -12, 18, 20, 4, '#ffe08a'); D(c, 0, -4, 3.4, INK); },
    boots: function (c) { both(function (s) { c.save(); c.translate(s * 19, 0); P(c, 'M-13 -34 H13 V14 Q34 18 33 40 H-13Z', lin(c, -34, 40, '#a8683a', '#6f3f26')); R(c, -16, -40, 32, 13, 6, '#f5e6cf'); R(c, -14, 36, 48, 8, 3, '#4a2c22'); P(c, 'M-6 -10 H8 M-6 2 H8', null, '#ffd9a0', 3); c.restore(); }); },
    pumpkin: function (c) { P(c, 'M0 -28 Q-2 -42 10 -46', null, '#4f8f4a', 9); O(c, -20, 8, 24, 34, '#e8701f'); O(c, 20, 8, 24, 34, '#e8701f'); O(c, 0, 8, 22, 37, lin(c, -28, 44, '#ffab4a', '#f5822a')); both(function (s) { P(c, 'M' + s * 8 + ' 4 l' + s * 10 + ' -12 l' + s * 6 + ' 13Z', '#7a2f0f'); }); P(c, 'M-24 16 L-12 22 L-6 16 L0 22 L6 16 L12 22 L24 16 Q18 34 0 34 Q-18 34 -24 16Z', '#7a2f0f'); },
    basket: function (c) { P(c, 'M-34 -2 Q0 -62 34 -2', null, '#a86d3a', 8); P(c, 'M-42 -4 H42 L32 42 H-32Z', lin(c, -4, 42, '#e8b06e', '#b87a42')); for (var i = 0; i < 4; i++) P(c, 'M' + (-38 + i * 3) + ' ' + (6 + i * 10) + ' H' + (38 - i * 3), null, 'rgba(110,60,25,.4)', 3); [[-24, '#e5404e'], [0, '#ffc12e'], [22, '#43b868']].forEach(function (b) { D(c, b[0], -9, 13, b[1]); O(c, b[0] - 4, -14, 4, 2.6, 'rgba(255,255,255,.7)'); }); R(c, -46, -8, 92, 13, 6, '#f0c48a'); },
    rug: function (c) { c.scale(1, 0.5); O(c, 0, 8, 49, 46, '#7a2440'); O(c, 0, 0, 49, 46, '#d8405c'); O(c, 0, 0, 39, 36, '#ffd9a0'); O(c, 0, 0, 31, 28, '#e8576b'); shape(c, 'star', '#ffd9a0'); }
  };
  function thing(kind, i, size) { return A.sticker('th' + kind + (i % 6), size, function (c) { c.scale(0.92, 0.92); THING[kind](c, i); }, '#fff6e0'); }
  function critter(kind, size, f) {
    return A.sticker('cr' + kind + f, size, function (c) {
      if (kind === 'moth') { both(function (s) { c.save(); c.scale(s * (f ? 0.7 : 1), 1); P(c, 'M4 -8 Q30 -44 44 -22 Q48 0 6 6Z', '#ffd98a', '#c98a3a', 3); P(c, 'M4 4 Q38 6 30 28 Q16 34 4 10Z', '#ffb76a', '#c98a3a', 3); D(c, 28, -18, 7, '#e5704a'); c.restore(); }); O(c, 0, 2, 7, 22, '#8a5a3c'); both(function (s) { P(c, 'M' + s * 2 + ' -18 q' + s * 4 + ' -14 ' + s * 13 + ' -15', null, '#8a5a3c', 3); D(c, s * 3.4, -13, 2.6, '#fff'); }); }
      if (kind === 'spider') { both(function (s) { [[-22, -30], [-32, -8], [-32, 14], [-22, 34]].forEach(function (l, i) { P(c, 'M' + s * 12 + ' ' + (-4 + i * 5) + ' Q' + s * 30 + ' ' + (l[1] - 12) + ' ' + s * (-l[0] + 8 + (f ? 4 : 0)) + ' ' + (l[1] + 6), null, '#4a2f6e', 5); }); }); D(c, 0, 2, 23, lin(c, -20, 26, '#a874f0', '#6a3fc0')); both(function (s) { D(c, s * 8, -4, 8, '#fff'); D(c, s * 7, -3, 4, INK); }); P(c, 'M-6 11 Q0 17 6 11', null, '#fff', 3); }
      if (kind === 'frog') { both(function (s) { O(c, s * 26, 24, 13, 8, '#2f9a55'); D(c, s * 15, -20, 13, '#5fd07a'); D(c, s * 15, -21, 8.5, '#fff'); D(c, s * 15, f ? -23 : -20, 4.6, INK); }); O(c, 0, 10, 32, 25, lin(c, -14, 34, '#7fe08a', '#3fae62')); O(c, 0, 20, 20, 13, '#dff7c8'); P(c, 'M-18 6 Q0 18 18 6', null, '#1f6e3e', 4); }
      if (kind === 'snail') { P(c, 'M-40 34 Q-44 6 -34 -8 L-28 -8 Q-24 14 -14 20 H34 Q42 30 40 34Z', '#ffd9a8', '#c98a5a', 3); D(c, 10, 2, 26, '#c9506e'); D(c, 10, 2, 24, lin(c, -24, 26, '#ff8fa8', '#e0557a')); P(c, 'M12 4 q8 -4 8 4 q-4 12 -16 6 q-10 -10 0 -20 q12 -8 22 2', null, '#fff', 4.5); P(c, 'M-36 -8 L-42 -24 M-29 -8 L-26 -24', null, '#c98a5a', 3.5); D(c, -42, -26, 4.5, INK); D(c, -26, -26, 4.5, INK); }
    }, '#fff');
  }
  function bottle(col, i, size) { return A.unit('bo' + col + i, 100, 110, size, function (c) { var H = HUE[col], k = 0.5 + i * 0.125; c.translate(0, 50); c.scale(k, k); P(c, 'M-10 -74 V-50 Q-34 -40 -34 -14 Q-34 4 -18 4 H18 Q34 4 34 -14 Q34 -40 10 -50 V-74Z', '#e8f6ff', '#fff', 5); P(c, 'M-28 -26 Q-34 0 -18 0 H18 Q34 0 28 -26 Q0 -18 -28 -26Z', H[1]); R(c, -13, -86, 26, 15, 5, '#b87a42'); O(c, -16, -22, 5, 10, 'rgba(255,255,255,.7)', 0.3); }); }
  function book(col, i, size) { return A.unit('bk' + col + i, 60, 110, size, function (c) { var H = HUE[col], h = 74 + (i * 37 % 5) * 5; c.translate(0, 50); R(c, -23, -h, 46, h, 5, H[2]); R(c, -23, -h, 40, h, 5, lin(c, -h, 0, H[0], H[1])); R(c, -23, -h + 12, 40, 6, 0, 'rgba(255,255,255,.65)'); R(c, -23, -20, 40, 6, 0, 'rgba(255,255,255,.65)'); D(c, -3, -h / 2 - 2, 8, 'rgba(255,255,255,.8)'); }); }

  // ---------- the room: k pixels per unit, x0 and y0 its corner ----------
  function room(w, h, L, r) {
    var T = TONES[r.tone];
    return function (c) {
      var i, x, y, k = L.k, fl = L.y + 106 * k, X = function (v) { return L.x + v * k; }, Y = function (v) { return L.y + v * k; };
      c.fillStyle = lin(c, 0, fl, T[0], T[1]); c.fillRect(0, 0, w, fl + 2);
      for (x = L.x % (13 * k) - 13 * k; x < w + 20; x += 13 * k) for (i = 0, y = 0; y < fl; y += 13 * k, i++) { c.save(); c.translate(x + (i % 2) * 6.5 * k, y); c.scale(k / 9, k / 9); if (r.tone % 3 === 0) shape(c, 'clover', 'rgba(255,255,255,.07)', 'rgba(0,0,0,0)', 1); else if (r.tone % 3 === 1) shape(c, 'moon', 'rgba(255,255,255,.07)', 'rgba(0,0,0,0)', 1); else P(c, 'M0 -16 Q12 0 0 16 Q-12 0 0 -16Z', 'rgba(255,255,255,.07)'); c.restore(); }
      c.fillStyle = lin(c, Y(82), fl, T[2], T[3]); c.fillRect(0, Y(82), w, fl - Y(82)); for (x = L.x % (12 * k) - 12 * k; x < w; x += 12 * k) { c.fillStyle = 'rgba(30,10,10,.22)'; c.fillRect(x, Y(84), 2.5, fl - Y(84)); c.fillStyle = 'rgba(255,255,255,.07)'; c.fillRect(x + 3, Y(84), 2, fl - Y(84)); } R(c, -5, Y(80.5), w + 10, 2.8 * k, 3, '#e8c391'); R(c, -5, Y(103.5), w + 10, 2.8 * k, 3, '#d3a873');
      c.fillStyle = lin(c, fl, Math.min(h, Y(150)), T[4], T[5]); c.fillRect(0, fl, w, h - fl); for (i = 1; i < 5; i++) { c.fillStyle = 'rgba(40,15,10,.2)'; c.fillRect(0, fl + 38 * k * i * i / 18, w, 2); } for (i = -9; i < 10; i++) P(c, 'M' + (w / 2 + i * 13 * k) + ' ' + fl + ' L' + (w / 2 + i * 24 * k) + ' ' + (fl + 60 * k), null, 'rgba(40,15,10,.13)', 2);
      c.fillStyle = 'rgba(30,10,30,.2)'; c.fillRect(0, 0, w, 0.5 * k);
      if (w > 100 * k + 260) both(function (s) {      // wide windows get a window with the moon on both sides
        var m = w / 2 + s * (50 * k + (w - 100 * k) / 4), z = Math.min(15 * k, (w - 100 * k) / 7); R(c, m - z - 10, Y(26) - 10, z * 2 + 20, z * 2.7 + 20, 12, '#e8c391'); R(c, m - z, Y(26), z * 2, z * 2.7, 6, lin(c, Y(26), Y(26) + z * 2.7, '#1f2257', '#5a4a94')); if (s > 0) { D(c, m + z * 0.2, Y(26) + z * 0.8, z * 0.4, '#fff1c0'); D(c, m + z * 0.42, Y(26) + z * 0.7, z * 0.34, '#2a2b63'); } for (i = 0; i < 9; i++) D(c, m - z + 8 + rnd(i + s * 3) * (z * 2 - 16), Y(26) + 8 + rnd(i + 20 + s) * z * 1.6, 1.6, '#fff'); R(c, m - 3, Y(26), 6, z * 2.7, 0, '#e8c391'); R(c, m - z, Y(26) + z * 1.3, z * 2, 6, 0, '#e8c391');
      });
      if (r.shelf) { R(c, X(9), Y(31), 82 * k, 3 * k, 5, '#6d4024'); R(c, X(9), Y(30), 82 * k, 2.6 * k, 5, '#c98d52'); both(function (s) { P(c, 'M' + X(50 + s * 34) + ' ' + Y(33) + ' q0 ' + 4 * k + ' ' + -s * 4 * k + ' ' + 4.4 * k, null, '#6d4024', 5); }); }
      // the frame around the door
      x = X(28); y = Y(36); i = 44 * k; c.fillStyle = 'rgba(30,10,20,.25)'; O(c, X(50), fl + 2, i * 0.72, 3 * k, 'rgba(30,10,20,.3)'); K.box(c, x - 3.4 * k, y - 3 * k, i + 6.8 * k, 74 * k, [15 * k, 15 * k, 2, 2]); c.fillStyle = lin(c, y, fl, '#d8cfe0', '#8f84a3'); c.fill(); for (i = 0; i < 7; i++) both(function (s) { R(c, X(50 + s * 23.6) - 1.7 * k, Y(50 + i * 8), 3.4 * k, 7 * k, 3, i % 2 ? 'rgba(255,255,255,.25)' : 'rgba(60,40,80,.14)'); });
      K.box(c, x, y, 44 * k, 71 * k, [12 * k, 12 * k, 0, 0]); c.fillStyle = '#1a1230'; c.fill();
    };
  }
  // The door leaf, 44 x 71 units.
  function leaf(k, tone) {
    return K.pic('leaf' + tone + Math.round(k * 10), 44 * k, 71 * k, function (c) {
      var i, C = [['#c9814a', '#8f4f2c'], ['#6fa3c9', '#3f6d94'], ['#d9705a', '#9c3f36'], ['#7fb06a', '#4c7a44'], ['#dba050', '#a0662a'], ['#a77fc4', '#6f4a90']][tone]; K.box(c, 0, 0, 44 * k, 71 * k, [12 * k, 12 * k, 0, 0]); c.save(); c.clip(); c.fillStyle = lin(c, 0, 71 * k, C[0], C[1]); c.fillRect(0, 0, 44 * k, 71 * k); for (i = 1; i < 5; i++) { c.fillStyle = 'rgba(40,10,20,.25)'; c.fillRect(i * 8.8 * k, 0, 2.5, 71 * k); c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(i * 8.8 * k + 3, 0, 2, 71 * k); }
      [9, 64].forEach(function (y) { c.fillStyle = '#4a4660'; c.fillRect(0, y * k, 44 * k, 3.4 * k); c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(0, y * k, 44 * k, 2); for (i = 0; i < 5; i++) D(c, (4 + i * 9) * k, (y + 1.7) * k, 1 * k, '#a9a4c2'); }); c.restore();
    });
  }
  function plate(k) { return K.pic('plate' + Math.round(k * 10), 41 * k, 50 * k, function (c) { R(c, 0, 1.2 * k, 41 * k, 48.5 * k, 4 * k, '#3a2c44'); R(c, 0, 0, 41 * k, 48.5 * k, 4 * k, lin(c, 0, 48 * k, '#8d86a8', '#5f5878')); R(c, 1.2 * k, 1.2 * k, 38.6 * k, 46 * k, 3.2 * k, '#4c4562'); [[2.7, 2.7], [38.3, 2.7], [2.7, 45.6], [38.3, 45.6]].forEach(function (p) { D(c, p[0] * k, p[1] * k, 0.7 * k, '#cfc8e6'); }); }); }

  // ---------- who is there ----------
  // The small guest: a gnome with a lantern. mood: 'wait', 'joy', 'eek'
  function guest(size, mood) {
    return A.sticker('gn' + mood, size, function (c) {
      both(function (s) { O(c, s * 9, 43, 10, 5, '#6f3f26'); }); P(c, 'M-20 40 Q-24 2 0 0 Q24 2 20 40Z', lin(c, 0, 40, '#4fa8e0', '#2f6fb5')); P(c, 'M-20 27 H20', null, '#6f3f26', 5); R(c, -4, 23, 8, 8, 2, '#ffd34d');
      if (mood === 'joy') { both(function (s) { P(c, 'M' + s * 16 + ' 10 L' + s * 32 + ' -10', null, '#3d8bc9', 9); D(c, s * 33, -12, 5.5, '#ffd9b8'); }); } else if (mood === 'eek') both(function (s) { P(c, 'M' + s * 16 + ' 12 L' + s * 20 + ' -8', null, '#3d8bc9', 9); D(c, s * 19, -10, 5.5, '#ffd9b8'); }); else { P(c, 'M-16 12 L-30 20', null, '#3d8bc9', 9); D(c, -31, 21, 5, '#ffd9b8'); P(c, 'M16 12 L30 8', null, '#3d8bc9', 9); D(c, 31, 7, 5, '#ffd9b8'); R(c, 24, 13, 16, 19, 4, '#ffe27a'); c.strokeStyle = '#6f3f26'; c.lineWidth = 3; K.box(c, 24, 13, 16, 19, 4); c.stroke(); D(c, 32, 23, 4, '#ff9a3d'); }
      D(c, 0, -10, 19, '#ffd9b8'); both(function (s) { O(c, s * 11, -4, 4.4, 3, 'rgba(255,110,110,.45)'); if (mood === 'joy') P(c, 'M' + (s * 7 - 4) + ' -10 q4 -6 8 0', null, INK, 3); else { D(c, s * 7, -11, mood === 'eek' ? 4.6 : 3.2, mood === 'eek' ? '#fff' : INK); if (mood === 'eek') D(c, s * 7, -11, 2, INK); } }); O(c, 0, -5, 5, 4, '#f5a98a'); P(c, 'M-15 -2 Q-13 16 0 22 Q13 16 15 -2 Q8 4 0 1 Q-8 4 -15 -2Z', '#fff'); if (mood === 'eek') O(c, 0, 6, 3.4, 4, '#8c2f45');
      P(c, 'M-22 -15 Q0 -26 22 -15 Q16 -40 6 -48 Q-14 -40 -22 -15Z', lin(c, -48, -15, '#ff7a72', '#d8344f')); P(c, 'M-22 -15 Q0 -26 22 -15', null, '#fff', 5);
    });
  }
  // The troll in its bed, from the front: 420 x 190. mood: 0 fast asleep, 1 stirring, 2 awake
  function troll(size, mood) {
    return A.unit('troll' + mood, 440, 220, size, function (c) {
      var G = ['#a8cc78', '#7fa858', '#587c42'], i; c.translate(0, 10);
      P(c, 'M-205 60 Q-214 -16 -150 -20 Q0 -44 150 -20 Q214 -16 205 60 Q200 100 0 100 Q-200 100 -205 60Z', lin(c, -30, 100, '#fffaf0', '#dccfe0')); P(c, 'M-190 40 Q-160 10 -120 8 M190 40 Q160 10 120 8', null, 'rgba(120,90,140,.25)', 5);
      both(function (s) { P(c, 'M' + s * 84 + ' 14 Q' + s * 140 + ' -26 ' + s * 150 + ' 14 Q' + s * 146 + ' 44 ' + s * 92 + ' 42Z', G[1]); P(c, 'M' + s * 96 + ' 18 Q' + s * 128 + ' -2 ' + s * 134 + ' 16 Q' + s * 128 + ' 32 ' + s * 98 + ' 32Z', '#d99a86'); });
      P(c, 'M-104 34 Q-108 -62 0 -66 Q108 -62 104 34 Q98 92 0 94 Q-98 92 -104 34Z', lin(c, -66, 94, G[0], G[1])); [[-74, 0, 7], [-64, 14, 4], [78, 4, 6], [70, -12, 4]].forEach(function (d) { D(c, d[0], d[1], d[2], 'rgba(70,105,50,.35)'); });
      // cap
      P(c, 'M-98 -14 Q-96 -84 0 -88 Q70 -88 100 -50 Q156 -66 170 -8 Q140 -34 102 -14 Q0 -46 -98 -14Z', lin(c, -88, -10, '#ff7f7a', '#d8344f')); for (i = 0; i < 3; i++) P(c, 'M' + (-62 + i * 52) + ' ' + (-70 - (i === 1 ? 12 : 0)) + ' Q' + (-50 + i * 48) + ' -44 ' + (-54 + i * 50) + ' -28', null, 'rgba(255,255,255,.7)', 9); P(c, 'M-100 -12 Q0 -46 102 -12', null, '#fff', 20); D(c, 170, -2, 17, '#fff');
      both(function (s) {
        var x = s * 42, y = 14; if (mood === 2) { D(c, x, y, 20, '#fff'); D(c, x, y, 8, INK); D(c, x - 3, y - 4, 3, '#fff'); P(c, 'M' + (x - 24) + ' ' + (y - 24 - s * -5) + ' L' + (x + 24) + ' ' + (y - 24 - s * 5), null, G[2], 11); }
        else if (mood === 1 && s > 0) { D(c, x, y + 2, 16, '#fff'); D(c, x - 3, y + 7, 6, INK); P(c, 'M' + (x - 18) + ' ' + (y + 1) + ' Q' + x + ' ' + (y - 24) + ' ' + (x + 18) + ' ' + (y + 1) + 'Z', G[2]); P(c, 'M' + (x - 22) + ' -10 L' + (x + 22) + ' -20', null, G[2], 9); }
        else { P(c, 'M' + (x - 18) + ' ' + y + ' q18 17 36 0', null, INK, 6); P(c, 'M' + (x - 20) + ' -10 q20 -9 40 0', null, G[2], 9); }
        O(c, s * 70, 40, 15, 9, 'rgba(240,110,100,.35)');
      });
      O(c, 0, 36, 31, 22, lin(c, 14, 58, '#c4dd92', '#8fb562')); O(c, -9, 27, 9, 5, 'rgba(255,255,255,.4)', -0.3); both(function (s) { O(c, s * 12, 47, 5.5, 4, G[2]); });
      if (mood === 2) { O(c, 0, 76, 26, 15, '#6e2538'); O(c, 0, 83, 15, 7, '#e0607e'); } else P(c, 'M-34 70 Q0 ' + (mood ? 74 : 86) + ' 34 70', null, G[2], 6); both(function (s) { P(c, 'M' + s * 30 + ' 74 L' + s * 26 + ' 54 L' + s * 17 + ' 76Z', '#fffaf0', '#d9cdb0', 2); });
    });
  }
  function lamp(size, on) { return A.unit('lamp' + on, 100, 130, size, function (c) { P(c, 'M0 -90 V-22', null, '#3a2c44', 5); if (on) c.drawImage(glow(130, '255,226,140', 0.8), -65, -30, 130, 130); D(c, 0, 24, 14, on ? '#fff6c8' : '#6b6480'); P(c, 'M-38 20 Q-34 -24 0 -26 Q34 -24 38 20Z', lin(c, -26, 20, on ? '#ff9a6b' : '#7d6a80', on ? '#e0554e' : '#574a66')); P(c, 'M-38 20 H38', null, on ? '#ffe27a' : '#8a7f9c', 6); }); }
  // A round patch of candle light with a shadow in it.
  function shade(s, turn, size) { return A.unit('sh' + s.id + turn, 110, 110, size, function (c) { D(c, 0, 0, 52, 'rgba(255,232,160,.35)'); D(c, 0, 0, 46, '#ffe9ae'); c.save(); c.rotate(turn * 1.5708); c.scale(0.68, 0.68); c.translate(-50, -50); c.fillStyle = '#3d2b4a'; c.fill(new Path2D(s.d + 'Z')); c.restore(); }); }
  function item(s, size) { return A.unit('it' + s.id, 100, 100, size, function (c) { R(c, -44, -38, 88, 84, 20, 'rgba(30,14,20,.5)'); R(c, -44, -44, 88, 84, 20, lin(c, -44, 40, '#fff8e8', '#ecd9b8')); c.translate(0, -2); c.scale(0.66, 0.66); c.translate(-50, -50); var p = new Path2D(s.d + 'Z'); c.fillStyle = s.fill; c.fill(p); s.more(c, A); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 4; c.stroke(p); }); }
  root.Draw = { HUE: HUE, glow: glow, shape: shape, button: button, mark: mark, key: key, goldkey: goldkey, thing: thing, critter: critter, bottle: bottle, book: book, room: room, leaf: leaf, plate: plate, guest: guest, troll: troll, lamp: lamp, shade: shade, item: item };
})(window);
return window.Draw;
},
paws: function (window) {
/* Faux Paws: how everything looks: the museum at night, the raccoon, the guard and the paintings. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, R = A.R, rnd = A.rnd, lin = A.lin, both = A.both, INK = '#2b2540';
  function glow(size, rgb, a) { return K.pic('gl' + rgb + a + Math.round(size), size, size, function (c) { var g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }, 1); }
  function line(pts, open) { var p = new Path2D(), i; p.moveTo(pts[0][0], pts[0][1]); for (i = 1; i < pts.length - 1; i++) p.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); if (pts.length > 1) p.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); if (!open) p.closePath(); return p; }
  // paper, with the colour of the painting's wall behind it (tint 0 to 1)
  function paper(c, back, tint) { c.fillStyle = '#fbf6ea'; c.fillRect(-8, -8, 116, 116); if (tint > 0) { c.globalAlpha = tint; c.fillStyle = back; c.fillRect(-8, -8, 116, 116); c.globalAlpha = tint * 0.5; c.fillStyle = 'rgba(255,255,255,.35)'; for (var i = 0; i < 9; i++) { c.save(); c.translate(rnd(i) * 100, rnd(i + 5) * 100); c.rotate(-0.6); c.fillRect(-22, -2.5, 44, 5); c.restore(); } c.globalAlpha = 1; } }
  // The original, in a 100 x 100 box.
  function original(c, s) { paper(c, s.back, 1); var p = new Path2D(s.d + 'Z'); c.save(); c.translate(1.6, 2.4); c.fillStyle = 'rgba(50,30,70,.18)'; c.fill(p); c.restore(); c.fillStyle = s.fill; c.fill(p); s.more(c, A); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 2.6; c.stroke(p); }
  function box(p) { var a = [1e9, 1e9, -1e9, -1e9]; p.forEach(function (q) { a[0] = Math.min(a[0], q[0]); a[1] = Math.min(a[1], q[1]); a[2] = Math.max(a[2], q[0]); a[3] = Math.max(a[3], q[1]); }); return a; }
  // The player's copy: the line they drew, painted like the original as far as it goes. t: 0 only the line, 1 done.
  function copy(c, s, twist, pts, t) {
    var p = line(pts), a = box(s.pts), b = box(pts), sx = (b[2] - b[0]) / (a[2] - a[0]), sy = (b[3] - b[1]) / (a[3] - a[1]); paper(c, s.back, t);
    if (t > 0) {
      c.save(); c.beginPath(); c.rect(-8, b[1] - 6 + (b[3] - b[1] + 12) * (1 - Math.min(1, t * 1.6)), 116, 130); c.clip(); c.fillStyle = s.fill; c.fill(p); c.restore();
      if (t > 0.55) { c.save(); c.globalAlpha = Math.min(1, (t - 0.55) * 4); c.translate(b[0], b[1]); c.scale(sx, sy); if (twist === 'mirror') { c.translate(a[2] - a[0], 0); c.scale(-1, 1); } if (twist === 'flip') { c.translate(0, a[3] - a[1]); c.scale(1, -1); } c.translate(-a[0], -a[1]); s.more(c, A); c.restore(); }
    }
    c.lineJoin = c.lineCap = 'round'; c.strokeStyle = INK; c.lineWidth = 2.8; c.stroke(p);
  }
  // A gold frame whose picture is `size` wide; the picture itself is drawn on top, in the middle.
  function frame(size, plain) {
    var e = size * 0.09; return K.pic('frame' + Math.round(size) + plain, size + e * 2 + 12, size + e * 2 + 12, function (c) {
      var w = size + e * 2, i, x; c.translate(6, 6); R(c, 0, 4, w, w, e * 0.5, 'rgba(20,10,40,.35)'); R(c, 0, 0, w, w, e * 0.5, lin(c, 0, w, '#ffe08a', '#e0a035', '#b8741f')); R(c, e * 0.26, e * 0.26, w - e * 0.52, w - e * 0.52, e * 0.35, lin(c, 0, w, '#b8741f', '#e8b04a', '#ffe9a8')); R(c, e * 0.5, e * 0.5, w - e, w - e, e * 0.25, lin(c, 0, w, '#f7cd6a', '#cf8d2c')); R(c, e * 0.86, e * 0.86, w - e * 1.72, w - e * 1.72, 2, '#7d4a16');
      if (!plain) { for (i = 0; i < 4; i++) { c.save(); c.translate(w / 2, w / 2); c.rotate(i * 1.5708); c.translate(-w / 2 + e * 0.5, -w / 2 + e * 0.5); D(c, 0, 0, e * 0.72, '#d9962f'); D(c, 0, 0, e * 0.56, '#ffdf8a'); for (x = 0; x < 5; x++) O(c, Math.cos(x * 1.257) * e * 0.3, Math.sin(x * 1.257) * e * 0.3, e * 0.17, e * 0.17, '#d9962f'); D(c, 0, 0, e * 0.15, '#fff6d0'); c.restore(); } for (i = 1; i < 12; i++) both(function (s) { D(c, w * i / 12, s < 0 ? e * 0.5 : w - e * 0.5, e * 0.12, '#fff0bd'); D(c, s < 0 ? e * 0.5 : w - e * 0.5, w * i / 12, e * 0.12, '#fff0bd'); }); }
    });
  }
  // The room: wall, moonlight, lamp and floor. y: where the floor begins; the easel is at x, size s.
  function museum(w, h, L) {
    return function (c) {
      var i, x, y = L.floor, m; c.fillStyle = lin(c, 0, y, '#2b3f73', '#3c5a8f', '#4f78a3'); c.fillRect(0, 0, w, h);
      for (x = -20; x < w + 40; x += 44) for (i = 0; i * 52 < y; i++) { c.save(); c.translate(x + (i % 2) * 22, i * 52 + 20); P(c, 'M0 -9 Q7 0 0 9 Q-7 0 0 -9Z M-9 0 Q0 5 9 0 Q0 -5 -9 0Z', 'rgba(255,255,255,.045)'); c.restore(); }
      // pictures on the wall, seen where the window is wide
      if (w > 760) [0.12, 0.88, 0.27, 0.73].forEach(function (k, n) { if (n > 1 && w < 1180) return; var s = root.Shapes[[5, 13, 21, 9][n]], z = n > 1 ? 96 : 140, px = w * k - z / 2, py = h * (n > 1 ? 0.16 : 0.24); c.drawImage(frame(z, 1), px - z * 0.09 - 6, py - z * 0.09 - 6, z * 1.18 + 12, z * 1.18 + 12); c.save(); c.translate(px, py); c.scale(z / 100, z / 100); c.beginPath(); c.rect(0, 0, 100, 100); c.clip(); original(c, s); c.restore(); c.fillStyle = 'rgba(30,30,80,.32)'; c.fillRect(px, py, z, z); });
      c.fillStyle = '#e9d9b8'; c.fillRect(0, y - 74, w, 7); c.fillStyle = lin(c, y - 67, y, '#7c3f4c', '#5f2c3d'); c.fillRect(0, y - 67, w, 60); for (x = 6; x < w; x += 58) { c.strokeStyle = 'rgba(255,220,190,.16)'; c.lineWidth = 2; K.box(c, x, y - 58, 46, 42, 4); c.stroke(); } c.fillStyle = '#e9d9b8'; c.fillRect(0, y - 9, w, 9);
      c.fillStyle = lin(c, y, h, '#a8693f', '#5f3429'); c.fillRect(0, y, w, h - y); for (i = 1; i < 5; i++) { c.fillStyle = 'rgba(50,20,20,.18)'; c.fillRect(0, y + (h - y) * i * i / 25, w, 2); } for (i = -8; i < 9; i++) P(c, 'M' + (w / 2 + i * 48) + ' ' + y + ' L' + (w / 2 + i * 120) + ' ' + h, null, 'rgba(50,20,20,.14)', 2);
      O(c, w / 2, y + (h - y) * 0.42, Math.min(w * 0.47, 300), (h - y) * 0.27, '#b8324f'); O(c, w / 2, y + (h - y) * 0.42, Math.min(w * 0.47, 300) - 12, (h - y) * 0.27 - 9, null); c.strokeStyle = '#ffcf6a'; c.lineWidth = 3; c.beginPath(); c.ellipse(w / 2, y + (h - y) * 0.42, Math.min(w * 0.47, 300) - 10, (h - y) * 0.27 - 8, 0, 0, 7); c.stroke();
      // lamp light on the easel
      m = L.x + L.s / 2; var g = c.createLinearGradient(0, L.y - 60, 0, y + 60); g.addColorStop(0, 'rgba(255,240,190,.42)'); g.addColorStop(1, 'rgba(255,240,190,.04)'); P(c, 'M' + (m - 34) + ' ' + (L.y - 62) + ' L' + (m + 34) + ' ' + (L.y - 62) + ' L' + (m + L.s * 0.78) + ' ' + (y + 46) + ' L' + (m - L.s * 0.78) + ' ' + (y + 46) + 'Z', g);
      // the easel
      P(c, 'M' + (m - L.s * 0.2) + ' ' + (L.y + L.s * 0.6) + ' L' + (m - L.s * 0.42) + ' ' + (y + 52) + ' M' + (m + L.s * 0.2) + ' ' + (L.y + L.s * 0.6) + ' L' + (m + L.s * 0.42) + ' ' + (y + 52) + ' M' + m + ' ' + (L.y - 40) + ' V' + (y + 22), null, '#6d4024', 13); P(c, 'M' + (m - L.s * 0.2) + ' ' + (L.y + L.s * 0.6) + ' L' + (m - L.s * 0.42) + ' ' + (y + 52) + ' M' + (m + L.s * 0.2) + ' ' + (L.y + L.s * 0.6) + ' L' + (m + L.s * 0.42) + ' ' + (y + 52), null, '#a8683a', 7);
      R(c, L.x - L.s * 0.13, L.y + L.s * 1.09 + 4, L.s * 1.26, 13, 5, '#a8683a'); R(c, L.x - L.s * 0.13, L.y + L.s * 1.09 + 4, L.s * 1.26, 5, 3, '#cf935e');
    };
  }
  // The raccoon with beret and brush. mood: 'look', 'work', 'joy', 'oops'. Looks to the right; about 150 x 190.
  function raccoon(size, mood) {
    return A.unit('rac' + mood, 200, 220, size, function (c) {
      var F = ['#a9b3c6', '#7f8aa3', '#5a6480'], i; c.translate(-8, 14);
      P(c, 'M-34 78 Q-92 80 -84 30 Q-80 6 -62 8 Q-56 40 -32 52Z', F[1]); c.save(); c.clip(new Path2D('M-34 78 Q-92 80 -84 30 Q-80 6 -62 8 Q-56 40 -32 52Z')); for (i = 0; i < 4; i++) P(c, 'M-96 ' + (22 + i * 19) + ' Q-66 ' + (8 + i * 20) + ' -36 ' + (32 + i * 17), null, '#3d4560', 8); c.restore();
      O(c, 0, 58, 40, 38, lin(c, 20, 96, F[0], F[1])); O(c, 2, 64, 25, 27, '#e6eaf2'); both(function (s) { O(c, s * 22, 92, 17, 8, '#3d4560'); });
      // striped shirt
      c.save(); c.beginPath(); c.ellipse(0, 58, 40, 38, 0, 0, 7); c.clip(); c.fillStyle = '#fff'; c.fillRect(-44, 24, 88, 44); c.fillStyle = '#e0506a'; for (i = 0; i < 3; i++) c.fillRect(-44, 32 + i * 13, 88, 6); c.restore();
      var up = mood === 'joy' ? 'M30 44 Q56 30 58 2' : mood === 'oops' ? 'M30 46 Q48 40 34 12' : mood === 'work' ? 'M30 44 Q58 40 66 14' : 'M30 48 Q54 60 60 40', e = mood === 'joy' ? [58, 0] : mood === 'oops' ? [34, 10] : mood === 'work' ? [67, 11] : [61, 37];
      if (mood !== 'oops') { c.save(); c.translate(e[0], e[1]); c.rotate(mood === 'work' ? 0.5 : 0.2); R(c, -3, -44, 6, 54, 3, '#c98a4a'); R(c, -4.5, -52, 9, 12, 2, '#d0d6e2'); P(c, 'M-5 -51 Q-7 -64 0 -72 Q7 -64 5 -51Z', mood === 'joy' ? '#ffcf4a' : '#e0506a'); c.restore(); }
      P(c, up, null, F[1], 14); D(c, e[0], e[1], 9, '#3d4560'); P(c, mood === 'joy' ? 'M-30 44 Q-56 30 -56 4' : mood === 'oops' ? 'M-30 46 Q-48 40 -34 12' : 'M-30 46 Q-46 60 -30 72', null, F[1], 14); D(c, mood === 'joy' ? -56 : mood === 'oops' ? -34 : -28, mood === 'joy' ? 2 : mood === 'oops' ? 10 : 73, 9, '#3d4560');
      if (mood === 'look' || mood === 'work') { O(c, -14, 76, 23, 16, '#e8b06e', -0.2); O(c, -8, 80, 4, 3.4, '#a8683a'); [['#e0506a', -28, 72], ['#ffcf4a', -20, 66], ['#4fa8f0', -9, 67], ['#5cb85a', -1, 73]].forEach(function (d) { D(c, d[1], d[2], 4, d[0]); }); }
      // head
      both(function (s) { D(c, s * 34, -44, 17, F[2]); D(c, s * 34, -42, 9.5, '#f0c3c8'); }); P(c, 'M-52 -8 Q-50 -54 0 -56 Q50 -54 52 -8 Q44 24 0 28 Q-44 24 -52 -8Z', lin(c, -56, 28, F[0], F[1])); P(c, 'M-52 -6 Q-30 -24 -8 -12 L0 -40 L8 -12 Q30 -24 52 -6 Q40 24 0 28 Q-40 24 -52 -6Z', '#eef1f7'); both(function (s) { P(c, 'M' + s * 5 + ' -8 Q' + s * 16 + ' -26 ' + s * 36 + ' -18 Q' + s * 50 + ' -8 ' + s * 46 + ' 4 Q' + s * 24 + ' 14 ' + s * 9 + ' 6Z', '#3d4560'); });
      both(function (s) { var x = s * 22 + (mood === 'look' || mood === 'work' ? 2 : 0); if (mood === 'joy') P(c, 'M' + (x - 8) + ' -3 q8 -11 16 0', null, '#fff', 4.4); else { D(c, x, -6, mood === 'oops' ? 10.5 : 9, '#fff'); D(c, x + (mood === 'oops' ? 0 : 2.4), -6 - (mood === 'oops' ? 0 : 1), mood === 'oops' ? 3 : 5.4, INK); D(c, x, -9, 2, '#fff'); } });
      O(c, 0, 9, 7.5, 5.6, INK); O(c, -2, 7, 2.6, 1.6, 'rgba(255,255,255,.6)'); if (mood === 'oops') O(c, 0, 21, 5, 4.6, '#8c2f45'); else P(c, 'M-9 15 Q0 24 9 15', null, INK, 3);
      P(c, 'M-42 -42 Q-52 -74 2 -76 Q58 -76 44 -44 Q0 -58 -42 -42Z', '#d8344f'); P(c, 'M-42 -42 Q0 -60 44 -44', null, '#a8283f', 5); P(c, 'M4 -76 q2 -9 8 -10', null, '#a8283f', 5); O(c, -16, -62, 12, 5, 'rgba(255,255,255,.3)', -0.3);
    });
  }
  // The guard, a walrus. mood: 0 asleep on duty, 1 awake, 2 cross, 3 blowing the whistle
  function guard(size, mood) {
    return A.unit('gu' + mood, 190, 220, size, function (c) {
      c.translate(0, 14); P(c, 'M-52 96 Q-66 20 -30 10 H30 Q66 20 52 96Z', lin(c, 10, 96, '#3f5fae', '#2b407f')); O(c, 0, 66, 26, 30, '#34509a'); for (var i = 0; i < 3; i++) D(c, 0, 38 + i * 19, 4, '#ffcf4a'); P(c, 'M-46 78 H46', null, '#22315f', 9); R(c, -9, 72, 18, 12, 3, '#ffcf4a'); P(c, 'M24 26 l9 -6 l9 6 v8 q-9 9 -18 0Z', '#ffcf4a');
      both(function (s) { O(c, s * 22, 96, 18, 8, '#22264a'); P(c, 'M' + s * 44 + ' 32 Q' + s * 62 + ' 52 ' + s * 50 + ' 74', null, '#3f5fae', 16); });
      O(c, 0, -14, 46, 40, lin(c, -54, 26, '#c79a86', '#a3735f')); both(function (s) { P(c, 'M' + s * 12 + ' 10 Q' + s * 17 + ' 32 ' + s * 11 + ' 42 Q' + s * 6 + ' 32 ' + s * 5 + ' 12Z', '#fffaf0'); O(c, s * 15, 4, 20, 16, '#e3c0ae'); [[10, 0], [20, 3], [14, 9]].forEach(function (d) { D(c, s * d[0], d[1], 1.8, '#8a5a48'); }); P(c, 'M' + s * 20 + ' 14 q' + s * 6 + ' 8 ' + s * 12 + ' 8 M' + s * 26 + ' 10 q' + s * 6 + ' 5 ' + s * 12 + ' 4', null, '#f5e6d8', 3.4); }); O(c, 0, -8, 8.5, 6, '#4a2f35');
      both(function (s) { var x = s * 19, y = -24; if (mood === 0) P(c, 'M' + (x - 8) + ' ' + y + ' q8 7 16 0', null, INK, 4); else { D(c, x, y, 8.5, '#fff'); D(c, x - (mood > 1 ? 3 : 2), y + 1, mood > 1 ? 3.6 : 4.6, INK); } P(c, 'M' + (x - s * 11) + ' ' + (y - (mood > 1 ? 7 : 12)) + ' L' + (x + s * 11) + ' ' + (y - (mood > 1 ? 16 : 12)), null, '#6a4438', 6); });
      if (mood === 3) { R(c, -26, 14, 26, 14, 5, '#ffcf4a'); D(c, -5, 21, 11, '#ffcf4a'); D(c, -5, 21, 4, '#a8741f'); }
      P(c, 'M-44 -40 Q-46 -62 -34 -72 Q0 -86 34 -72 Q46 -62 44 -40 Q0 -54 -44 -40Z', '#2f4a92'); P(c, 'M-46 -39 Q0 -56 46 -39 Q30 -30 0 -40 Q-30 -30 -46 -39Z', '#1d2a55'); D(c, 0, -60, 7.5, '#ffcf4a');
    });
  }
  function stamp(pct, ok, great) { return A.unit('stamp' + pct + ok + great, 170, 90, 110, function (c) { var C = great ? '#e89f1c' : ok ? '#2f9e6e' : '#d8344f'; c.rotate(-0.12); c.globalAlpha = 0.93; R(c, -76, -34, 152, 68, 14, '#fff'); c.globalAlpha = 1; c.strokeStyle = C; c.lineWidth = 6; K.box(c, -70, -28, 140, 56, 10); c.stroke(); c.font = '900 46px ' + A.FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = C; c.fillText(pct + '%', 0, 3); }); }
  // What today's twist is, as a picture.
  function sign(twist, size) {
    return A.sticker('sign' + twist, size, function (c) {
      if (twist === 'mirror' || twist === 'flip') { D(c, 0, 0, 40, '#a874f0'); c.save(); if (twist === 'flip') c.rotate(1.5708); P(c, 'M0 -26 V26', null, 'rgba(255,255,255,.8)', 4); P(c, 'M-8 -15 V15 L-29 15Z', '#fff'); P(c, 'M8 -15 V15 L29 15Z', '#ffe27a'); c.restore(); }
      if (twist === 'ghost') { D(c, 0, 0, 40, '#3f7fd0'); P(c, 'M-20 24 V-6 Q-18 -28 0 -28 Q18 -28 20 -6 V24 L10 16 L0 25 L-10 16Z', '#fff'); D(c, -7, -8, 4, INK); D(c, 7, -8, 4, INK); }
      if (twist === 'torch') { D(c, 0, 0, 40, '#2b2540'); P(c, 'M-6 4 L-26 -22 Q0 -36 22 -18Z', 'rgba(255,235,150,.85)'); c.rotate(0.35); R(c, -8, 0, 16, 28, 4, '#e0506a'); R(c, -11, -5, 22, 11, 3, '#c9d2e2'); }
    }, '#fff');
  }
  root.Draw = { glow: glow, line: line, paper: paper, original: original, copy: copy, frame: frame, museum: museum, raccoon: raccoon, guard: guard, stamp: stamp, sign: sign };
})(window);
return window.Draw;
},
pinball: function (window) {
/* Hedgehog Pinball: rules with no DOM (node hedgehogpinball/tests/rules.test.js).
 *
 * The table is 10 wide and 17.5 high, y points down. The ball is a rolled-up hedgehog.
 * Six animals sleep on the table each night, picked and placed at random. A hit wakes one, and an animal
 * that is awake joins in and changes the table (KINDS). Every animal woken raises `mult`, which only falls back
 * to 1 when a hedgehog is lost, so there is no highest score. When all six are awake there is a party, and
 * the next night begins, with a stronger pull, shorter flippers and deeper sleepers.
 * The owl carries the hedgehog in, let_go() drops it. Three hedgehogs, one back at every party. */
(function (root) {
  'use strict';
  var W = 10, H = 17.5, R = 0.38, STEP = 1 / 300, FAST = 25, PIVOT = [2.7, 7.3], PY = 14.75, REST = 0.5, UP = -0.52, THICK = 0.22, LEFT = 0.35, RIGHT = 9.65, SLOPE = 12.4;
  var KINDS = {
    frog: 'jumps: a bumper with a real kick', rabbit: 'brings a little brother: two hedgehogs at once', owl: 'catches one hedgehog that falls out',
    beaver: 'builds a dam between the flippers', mole: 'digs a tunnel to another place', fox: 'trots back and forth',
    squirrel: 'throws acorns to collect', bear: 'stamps: everyone awake gives points', firefly: 'lights up: double points for a while'
  };
  var NAMES = Object.keys(KINDS), SLOTS = [[2.3, 4.7], [5, 3.6], [7.7, 4.7], [3.4, 7.3], [6.6, 7.3], [5, 9.8], [2.15, 9.5], [7.85, 9.5]], SIX = 6, SIZE = 0.76;
  var SHROOMS = [[2.35, 11.7], [7.65, 11.7]], DAM = [5, 16.1];

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function shuffle(list, rand) { list = list.slice(); for (var i = list.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), t = list[i]; list[i] = list[j]; list[j] = t; } return list; }
  // The walls: the dome, the sides and the two slopes down to the flippers.
  var WALLS = (function () {
    var w = [], i, n = 28, cy = 5.2, r = (RIGHT - LEFT) / 2, p = [LEFT, cy], q;
    for (i = 1; i <= n; i++) { var a = Math.PI + i / n * Math.PI; q = [5 + Math.cos(a) * r, cy + Math.sin(a) * r]; w.push([p[0], p[1], q[0], q[1]]); p = q; }
    w.push([LEFT, cy, LEFT, SLOPE], [RIGHT, cy, RIGHT, SLOPE], [LEFT, SLOPE, PIVOT[0], PY - 0.33], [RIGHT, SLOPE, PIVOT[1], PY - 0.33]);
    return w;
  })();

  function gravity(g) { return 12.5 * (1 + 0.09 * (g.night - 1)); }
  function reach(g) { return Math.max(1.45, 1.86 - 0.06 * (g.night - 1)); }
  function newGame(seed) {
    var g = { rand: rng(seed), t: 0, score: 0, night: 0, mult: 1, best: 1, left: 3, balls: [], animals: [], acorns: [], tunnel: null, dam: 0, glow: 0, chain: 0, woken: 0, state: 'carry', carry: 0, safe: 0, lit: -1, first: false,
      flip: [{ a: REST, on: false, v: 0 }, { a: REST, on: false, v: 0 }], events: [], over: false, party: 0, flips: 0 };
    night(g); return g;
  }
  function night(g) {
    g.night++;
    var places = shuffle(SLOTS, g.rand), kinds = shuffle(NAMES, g.rand).slice(0, SIX);
    g.animals = kinds.map(function (k, i) {
      var need = Math.min(4, g.night) + (k === 'bear' ? 1 : 0);
      return { kind: k, x: places[i][0], y: places[i][1], home: places[i][0], r: k === 'bear' ? SIZE * 1.12 : SIZE, need: need, hits: 0, awake: false, hot: 0, bump: 0, dir: i % 2 ? 1 : -1, used: false };
    });
    g.tunnel = { x: places[SIX][0], y: places[SIX][1], open: false };       // the way out of the mole's tunnel
    g.acorns = []; g.dam = 0; g.glow = 0; g.balls = []; carry(g);
  }
  function carry(g) {
    g.state = 'carry'; g.carry = 0; g.first = true;
    var asleep = g.animals.map(function (a, i) { return a.awake ? -1 : i; }).filter(function (i) { return i >= 0; });
    g.lit = asleep.length ? asleep[Math.floor(g.rand() * asleep.length)] : -1;
  }
  function carried(g) { return { x: 5 + 3.1 * Math.sin(g.carry * 1.5), y: 1.75 + 0.16 * Math.sin(g.carry * 4) }; }
  function ball(g, x, y, vx, vy, little) { var b = { x: x, y: y, vx: vx, vy: vy, a: 0, spin: 0, little: !!little, slow: 0, loose: 0, gone: false, under: 0, last: null, lastT: -9 }; g.balls.push(b); return b; }
  function let_go(g) {
    if (g.over || g.state !== 'carry' || g.carry < 0.25) return false;
    var p = carried(g); g.state = 'play'; ball(g, p.x, p.y, 3.1 * 1.5 * Math.cos(g.carry * 1.5) * 0.35, 0); g.safe = 7; g.events.push({ type: 'go' });
    return true;
  }
  function press(g, side, on) { var f = g.flip[side]; if (f.on === on) return; f.on = on; if (on) { g.flips++; g.events.push({ type: 'flip', side: side }); } }

  function pay(g, points, x, y, big) {
    points = Math.round(points * g.mult * (g.glow > 0 ? 2 : 1)); g.score += points;
    g.events.push({ type: 'points', points: points, x: x, y: y, big: !!big }); return points;
  }
  function awake(g) { return g.animals.filter(function (a) { return a.awake; }).length; }

  function wake(g, a) {
    a.awake = true; a.used = false; g.woken++; g.mult++; g.best = Math.max(g.best, g.mult);
    pay(g, 100, a.x, a.y - 0.6, true); g.events.push({ type: 'wake', kind: a.kind, x: a.x, y: a.y });
    if (a.kind === 'rabbit') brother(g, a);
    if (a.kind === 'beaver') g.dam = 14;
    if (a.kind === 'mole') g.tunnel.open = true;
    if (a.kind === 'squirrel') acorns(g, a, 6);
    if (a.kind === 'firefly') g.glow = 10;
    if (awake(g) === g.animals.length) { g.party = 2.6; g.state = 'party'; pay(g, 500, 5, 6, true); g.events.push({ type: 'party', night: g.night }); }
  }
  function brother(g, a) { if (g.balls.filter(function (b) { return !b.gone; }).length < 3) { ball(g, a.x, a.y - a.r - R - 0.05, a.x > 5 ? -4 : 4, -9, true); g.safe = Math.max(g.safe, 3); } }
  function acorns(g, a, n) {
    for (var i = 0; i < n && g.acorns.length < 14; i++) {
      var x = 1.2 + g.rand() * 7.6, y = 2.6 + g.rand() * 9;
      if (g.animals.some(function (o) { return Math.hypot(o.x - x, o.y - y) < 1.15; })) continue;
      g.acorns.push({ x: x, y: y, fx: a.x, fy: a.y, t: 0 });
    }
  }
  function hit(g, a, b) {
    a.bump = 1;
    if ((g.t - a.hot < 0.12 && a.hot) || b && b.loose > 14) return;      // the same touch, or a ball nobody plays
    a.hot = g.t; g.chain++;
    var lucky = g.first && g.animals.indexOf(a) === g.lit; g.first = false;
    if (!a.awake) {
      a.hits++; g.events.push({ type: 'nudge', x: a.x, y: a.y, left: a.need - a.hits });
      if (lucky) { pay(g, 250, a.x, a.y - 1.2, true); g.events.push({ type: 'lucky', x: a.x, y: a.y }); }
      if (a.hits >= a.need || lucky) wake(g, a); else pay(g, 10, a.x, a.y - 0.6);
      return;
    }
    pay(g, (a.kind === 'frog' ? 25 : 15) + 5 * Math.min(g.chain, 20), a.x, a.y - 0.6);
    a.hits++;
    g.events.push({ type: 'hit', kind: a.kind, x: a.x, y: a.y, chain: g.chain });
    if (a.kind === 'beaver') g.dam = Math.min(14, g.dam + 5);
    if (a.kind === 'squirrel') acorns(g, a, 3);
    if (a.kind === 'firefly') g.glow = 8;
    if (a.kind === 'rabbit' && a.hits % 5 === 0) brother(g, a);
    if (a.kind === 'bear' && a.hits % 2 === 0) { pay(g, 30 * awake(g), a.x, a.y - 1.2, true); g.events.push({ type: 'stamp', x: a.x, y: a.y }); g.animals.forEach(function (o) { if (o.awake) o.bump = 1; }); }
    if (a.kind === 'mole' && b && !b.gone) { b.under = 0.55; b.vx = b.vy = 0; g.events.push({ type: 'dig', x: a.x, y: a.y }); }
  }

  // Pushes a ball out of a round thing and sends it off with at least the speed `kick`.
  // A ball that has gone round for long without touching a flipper gets no more kicks, so it cannot be left to score by itself.
  function bounce(b, x, y, r, kick, soft) {
    if (b.loose > 8) { kick = Math.min(kick, 1.5); soft = 0.2; }
    var dx = b.x - x, dy = b.y - y, d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
    if (d >= r + R) return false;
    dx /= d; dy /= d; b.x = x + dx * (r + R); b.y = y + dy * (r + R);
    var v = b.vx * dx + b.vy * dy, out = Math.max(kick, -v * soft);
    if (v < out) { b.vx += (out - v) * dx; b.vy += (out - v) * dy; }
    return true;
  }
  function wall(b, s, keep) {
    var ex = s[2] - s[0], ey = s[3] - s[1], t = Math.max(0, Math.min(1, ((b.x - s[0]) * ex + (b.y - s[1]) * ey) / (ex * ex + ey * ey)));
    var dx = b.x - s[0] - ex * t, dy = b.y - s[1] - ey * t, d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
    if (d >= R) return 0;
    dx /= d; dy /= d; b.x += dx * (R - d); b.y += dy * (R - d);
    var v = b.vx * dx + b.vy * dy; if (v < 0) { b.vx -= (1 + keep) * v * dx; b.vy -= (1 + keep) * v * dy; }
    return Math.max(0.001, -v);
  }
  function tip(g, side) { var f = g.flip[side], l = reach(g), s = side ? -1 : 1; return [PIVOT[side], PY, PIVOT[side] + s * Math.cos(f.a) * l, PY + Math.sin(f.a) * l]; }
  function flipper(g, b, side) {
    var s = tip(g, side), ex = s[2] - s[0], ey = s[3] - s[1], t = Math.max(0, Math.min(1, ((b.x - s[0]) * ex + (b.y - s[1]) * ey) / (ex * ex + ey * ey)));
    var px = s[0] + ex * t, py = s[1] + ey * t, dx = b.x - px, dy = b.y - py, d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
    if (d >= R + THICK) return;
    dx /= d; dy /= d; b.x = px + dx * (R + THICK); b.y = py + dy * (R + THICK);
    var w = g.flip[side].v * (side ? -1 : 1), sx = -(py - s[1]) * w, sy = (px - s[0]) * w;      // how fast the flipper moves there
    var v = (b.vx - sx) * dx + (b.vy - sy) * dy;
    if (v < 0) { var keep = g.flip[side].v < -1 ? 0.42 : 0.24; b.vx -= (1 + keep) * v * dx; b.vy -= (1 + keep) * v * dy; if (g.flip[side].v < -1 && b.vy < -8) g.events.push({ type: 'shot', x: b.x, y: b.y }); }
    g.chain = 0; b.loose = 0;
  }

  function step(g, dt) {
    var i, j, k, a, b, f;
    g.t += dt; g.events.length > 200 && g.events.splice(0, 100);
    for (i = 0; i < 2; i++) { f = g.flip[i]; var goal = f.on ? UP : REST, was = f.a; f.a = f.on ? Math.max(goal, f.a - 15 * dt) : Math.min(goal, f.a + 11 * dt); f.v = (f.a - was) / dt; }
    if (g.over) return;
    if (g.state === 'carry') g.carry += dt;
    if (g.state === 'party') { g.party -= dt; if (g.party <= 0) { g.left = Math.min(3, g.left + 1); night(g); g.events.push({ type: 'night', night: g.night }); } return; }
    g.safe = Math.max(0, g.safe - (g.state === 'play' ? dt : 0)); g.dam = Math.max(0, g.dam - (g.state === 'play' ? dt : 0)); g.glow = Math.max(0, g.glow - (g.state === 'play' ? dt : 0));
    for (i = 0; i < g.animals.length; i++) {
      a = g.animals[i]; a.bump = Math.max(0, a.bump - dt * 4);
      if (a.kind === 'fox' && a.awake) { a.x += a.dir * 1.7 * dt; var lo = LEFT + a.r + 0.9, hi = RIGHT - a.r - 0.9; for (j = 0; j < g.animals.length; j++) { var o = g.animals[j]; if (o !== a && Math.abs(o.y - a.y) < 1.5) { if (o.x < a.x) lo = Math.max(lo, o.x + 1.6); else hi = Math.min(hi, o.x - 1.6); } } if (a.x < lo) a.dir = 1; if (a.x > hi) a.dir = -1; }
    }
    for (i = 0; i < g.acorns.length; i++) g.acorns[i].t = Math.min(1, g.acorns[i].t + dt * 2);
    var G = gravity(g), n = g.balls.length;
    for (i = 0; i < n; i++) {
      b = g.balls[i];
      if (b.under > 0) { b.under -= dt; if (b.under <= 0) { b.x = g.tunnel.x; b.y = g.tunnel.y - 0.3; b.vx = (g.rand() - 0.5) * 7; b.vy = -9; g.events.push({ type: 'pop', x: b.x, y: b.y }); } continue; }
      b.loose += dt; b.vy += G * dt; var v = Math.sqrt(b.vx * b.vx + b.vy * b.vy), top = FAST + g.night * 0.5; if (v > top) { b.vx *= top / v; b.vy *= top / v; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.spin += ((b.vx * 1.1) / R - b.spin) * Math.min(1, dt * 6); b.a += b.spin * dt * 0.6;
      for (k = 0; k < WALLS.length; k++) { var hard = wall(b, WALLS[k], 0.45); if (hard > 5) g.events.push({ type: 'wall', x: b.x, y: b.y, hard: hard }); }
      flipper(g, b, 0); flipper(g, b, 1);
      for (k = 0; k < 2; k++) if (bounce(b, SHROOMS[k][0], SHROOMS[k][1], 0.42, 8, 0.6)) { pay(g, 5, SHROOMS[k][0], SHROOMS[k][1] - 0.6); g.events.push({ type: 'shroom', n: k }); }
      if (g.dam > 0 && bounce(b, DAM[0], DAM[1], 0.75, 13, 0.5)) { b.vx += (g.rand() - 0.5) * 5; g.events.push({ type: 'dam' }); }
      for (k = 0; k < g.animals.length && g.state === 'play'; k++) {
        a = g.animals[k];
        if (bounce(b, a.x, a.y, a.r, !a.awake ? 4.5 : a.kind === 'frog' ? 14 : 7.5, 0.55)) hit(g, a, b);
      }
      for (k = g.acorns.length - 1; k >= 0; k--) { a = g.acorns[k]; if (a.t >= 1 && Math.abs(a.x - b.x) < 0.7 && Math.abs(a.y - b.y) < 0.7) { g.acorns.splice(k, 1); pay(g, 30, a.x, a.y - 0.4); g.events.push({ type: 'acorn', x: a.x, y: a.y }); } }
      for (j = i + 1; j < g.balls.length; j++) {
        var c = g.balls[j]; if (c.under > 0) continue; var dx = c.x - b.x, dy = c.y - b.y, d = Math.sqrt(dx * dx + dy * dy) || 1e-6; if (d >= R * 2) continue;
        dx /= d; dy /= d; var deep = (R * 2 - d) / 2; b.x -= dx * deep; b.y -= dy * deep; c.x += dx * deep; c.y += dy * deep;
        var rel = (c.vx - b.vx) * dx + (c.vy - b.vy) * dy; if (rel < 0) { b.vx += rel * dx; b.vy += rel * dy; c.vx -= rel * dx; c.vy -= rel * dy; }
      }
      // never lying still in a corner (a flipper that is held up may hold it)
      b.slow = v < 0.9 && b.y < 13.2 ? b.slow + dt : 0; if (b.slow > 1.2) { b.vx += b.x < 5 ? 4 : -4; b.vy -= 7; b.slow = 0; }
      if (b.y > H + 0.8) drain(g, b);
      if (g.state !== 'play') break;
    }
    g.balls = g.balls.filter(function (b) { return !b.gone; });
    if (g.state === 'play' && !g.balls.length) lost(g);
  }
  function drain(g, b) {
    var others = g.balls.some(function (o) { return o !== b && !o.gone; }), owl = g.animals.filter(function (a) { return a.kind === 'owl' && a.awake && !a.used; })[0];
    if (!others && g.safe > 0) { b.x = 5; b.y = H - 0.2; b.vx = (g.rand() - 0.5) * 3; b.vy = -21; g.safe = 0; g.events.push({ type: 'saved', by: 'spring' }); return; }
    b.gone = true;
    if (!others && owl) { owl.used = true; carry(g); g.events.push({ type: 'saved', by: 'owl' }); }
  }
  function lost(g) {
    g.left--; g.mult = 1; g.chain = 0; g.events.push({ type: 'lost', left: g.left });
    if (g.left <= 0) { g.over = true; g.events.push({ type: 'over' }); return; }
    carry(g);
  }

  // A player that presses when a ball comes near the end of a flipper. sharp: 0 to 1, how good its timing is.
  function bot(g, sharp, rand) {
    if (g.state === 'carry') { g.wait = g.wait || g.t + 0.4 + rand() * 1.5; if (g.t > g.wait) { g.wait = 0; let_go(g); } return; }
    for (var side = 0; side < 2; side++) {
      var s = side ? -1 : 1, want = false, f = g.flip[side];
      g.balls.forEach(function (b) {
        if (b.under > 0) return;
        var along = (b.x - PIVOT[side]) * s, above = PY + Math.max(0, along) * 0.546 - b.y;
        if (along > 0.35 && along < 2.25 && above < 0.75 + Math.max(0, b.vy) * 0.045 && above > -0.8) want = true;
      });
      f.think = want ? (f.think === undefined ? (rand() < (1 - sharp) * 0.3 ? 9 : (1 - sharp) * 0.16 * rand()) : f.think - 1 / 60) : undefined;
      if (want && f.think <= 0 && !f.on && !(f.rest > g.t)) { press(g, side, true); f.till = g.t + 0.16; }
      if (f.on && g.t > f.till) { press(g, side, false); f.rest = g.t + 0.12 + (1 - sharp) * 0.2; }
    }
  }

  var api = { W: W, H: H, R: R, STEP: STEP, PIVOT: PIVOT, PY: PY, THICK: THICK, LEFT: LEFT, RIGHT: RIGHT, SLOPE: SLOPE, KINDS: KINDS, NAMES: NAMES, SLOTS: SLOTS, SHROOMS: SHROOMS, DAM: DAM, WALLS: WALLS, UP: UP, REST: REST,
    newGame: newGame, step: step, press: press, let_go: let_go, carried: carried, tip: tip, awake: awake, hit: hit, bot: bot, rng: rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(window);
/* Hedgehog Pinball: how everything looks. Animals are drawn in a box of 100 around 0, 0 and copied from then on. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, R = root.Rules, P = A.P, D = A.D, O = A.O, rnd = A.rnd, lin = A.lin, both = A.both;
  var INK = '#2a2233';

  // ---------- faces ----------
  // mood: 'zz' asleep, 'up' awake, 'hey' just hit
  function eyes(c, mood, dx, y, r, white) {
    both(function (s) {
      var x = s * dx;
      if (mood === 'zz') P(c, 'M' + (x - r) + ' ' + y + ' q' + r + ' ' + r * 0.95 + ' ' + r * 2 + ' 0', null, INK, 3.4);
      else if (mood === 'hey') P(c, 'M' + (x - r) + ' ' + (y + r * 0.4) + ' q' + r + ' ' + -r * 1.5 + ' ' + r * 2 + ' 0', null, INK, 3.8);
      else { if (white) D(c, x, y, r * 1.35, white); O(c, x, y, r * 0.82, r, INK); D(c, x - r * 0.25, y - r * 0.38, r * 0.34, '#fff'); }
    });
  }
  function mouth(c, mood, y, w) {
    if (mood === 'hey') { P(c, 'M' + -w + ' ' + y + ' Q0 ' + (y + w * 2.3) + ' ' + w + ' ' + y + 'Z', '#8c2f45'); O(c, 0, y + w * 0.75, w * 0.5, w * 0.3, '#ff8fa3'); }
    else if (mood === 'zz') O(c, 0, y + 3, 3, 3.6, '#7a3448');
    else P(c, 'M' + -w * 0.8 + ' ' + y + ' q' + w * 0.4 + ' ' + w * 0.6 + ' ' + w * 0.8 + ' 0 q' + w * 0.4 + ' ' + w * 0.6 + ' ' + w * 0.8 + ' 0', null, INK, 3);
  }
  function blush(c, dx, y) { both(function (s) { O(c, s * dx, y, 6.5, 4, 'rgba(255,100,120,.38)'); }); }
  function round(c, w, h, y, top, mid, low) { O(c, 0, y, w, h, lin(c, y - h, y + h, top, mid, low)); c.save(); c.beginPath(); c.ellipse(0, y, w, h, 0, 0, 7); c.clip(); O(c, -w * 0.3, y - h * 0.72, w * 0.5, h * 0.26, 'rgba(255,255,255,.2)', -0.25); c.restore(); }

  var ANIMALS = {
    frog: function (c, m) {
      both(function (s) { O(c, s * 34, 36, 15, 8, '#3f9a45', s * 0.3); D(c, s * 21, -29, 15.5, '#5cb850'); });
      round(c, 44, 34, 8, '#8fdc6a', '#5cb850', '#38913f'); O(c, 0, 24, 30, 15, '#d8f3a6');
      both(function (s) { D(c, s * 21, -29, 11, m === 'zz' ? '#7ccc62' : '#fff'); }); eyes(c, m, 21, -28, 8);
      if (m === 'hey') { P(c, 'M-24 4 Q0 38 24 4Z', '#8c2f45'); O(c, 0, 17, 11, 5, '#ff8fa3'); } else P(c, 'M-23 5 Q0 20 23 5', null, '#256b30', 3.6);
      blush(c, 32, 4); D(c, -5, -8, 1.8, '#256b30'); D(c, 5, -8, 1.8, '#256b30'); [[-30, 14, 4], [33, 18, 3], [-14, -17, 3]].forEach(function (d) { D(c, d[0], d[1], d[2], 'rgba(40,120,50,.45)'); });
    },
    rabbit: function (c, m) {
      both(function (s) { c.save(); c.rotate(s * (m === 'zz' ? 0.75 : 0.2)); O(c, s * 4, -46, 11, 27, '#e9dccb'); O(c, s * 4, -44, 5.6, 19, '#f7a9b4'); c.restore(); });
      round(c, 40, 36, 8, '#fffaf2', '#efe2d2', '#c9b49f'); both(function (s) { O(c, s * 11, 20, 13, 10, '#fffdf8'); });
      eyes(c, m, 17, 0, 7.5); P(c, 'M-5 10 h10 l-5 6Z', '#f0798c'); if (m === 'hey') mouth(c, m, 19, 9); else if (m === 'up') { A.R(c, -5, 20, 10, 10, 2, '#fff'); P(c, 'M0 20 v10 M-5 20 h10', null, '#c9b49f', 1.5); } else mouth(c, m, 19, 7);
      blush(c, 28, 13);
    },
    owl: function (c, m) {
      both(function (s) { P(c, 'M' + s * 12 + ' -34 L' + s * 34 + ' -47 L' + s * 34 + ' -18Z', '#7a573f'); O(c, s * 38, 14, 11, 24, '#6b4a35', s * 0.18); });
      round(c, 39, 42, 3, '#b58a63', '#91694a', '#66452f'); O(c, 0, 20, 26, 22, '#ecd3a8'); [[-12, 14], [0, 14], [12, 14], [-6, 24], [6, 24], [0, 34]].forEach(function (d) { P(c, 'M' + (d[0] - 5) + ' ' + d[1] + ' q5 7 10 0', null, '#b98c5c', 2.6); });
      both(function (s) { D(c, s * 15.5, -10, 17, '#f7e6c4'); A.ring(c, s * 15.5, -10, 16, '#d3ab77', 2.4); }); eyes(c, m, 15.5, -10, 9.5); P(c, 'M-6 -1 L6 -1 L0 11Z', '#ffb02e', '#d98a12', 1.6); if (m === 'hey') P(c, 'M-4 12 q4 7 8 0Z', '#8c2f45');
    },
    beaver: function (c, m) {
      O(c, 34, 30, 22, 12, '#5f4030', 0.5); P(c, 'M22 24 l24 14 M30 18 l18 16 M20 34 l18 10', null, '#8a6248', 2);
      both(function (s) { D(c, s * 28, -26, 10, '#7b4f33'); D(c, s * 28, -25, 5.5, '#c98d6d'); });
      round(c, 41, 38, 4, '#b5794f', '#96603c', '#6b4128'); both(function (s) { O(c, s * 12, 15, 15, 12, '#dfb086'); }); eyes(c, m, 17, -6, 7); O(c, 0, 5, 10, 7, '#33222a'); O(c, -3, 2.5, 3, 1.8, 'rgba(255,255,255,.55)');
      if (m === 'zz') mouth(c, m, 20, 8); else { P(c, 'M-12 21 Q0 ' + (m === 'hey' ? 42 : 27) + ' 12 21Z', '#7d2d3b'); A.R(c, -8, 20, 7.6, 14, 2, '#fff8e2'); A.R(c, 0.4, 20, 7.6, 14, 2, '#fff8e2'); } blush(c, 30, 8);
    },
    mole: function (c, m) {
      P(c, 'M-48 44 Q-44 22 -24 20 L24 20 Q44 22 48 44Z', '#6e4a31'); round(c, 38, 38, 2, '#7d7691', '#5d5673', '#403a55'); both(function (s) { P(c, 'M' + s * 22 + ' 30 q' + s * 5 + ' -10 ' + s * 14 + ' -7 q' + s * 9 + ' 5 ' + s * 6 + ' 15Z', '#f2a7a7'); P(c, 'M' + s * 27 + ' 36 l' + s * 1 + ' 8 M' + s * 34 + ' 36 l' + s * 2 + ' 7 M' + s * 40 + ' 34 l' + s * 4 + ' 6', null, '#fff', 3); });
      O(c, 0, 14, 20, 15, '#cfc4d6'); if (m === 'zz') eyes(c, m, 14, -6, 6); else { both(function (s) { D(c, s * 14, -8, 12, '#33405a'); D(c, s * 14, -8, 9, '#a7e4f5'); }); eyes(c, m, 14, -7, 5); P(c, 'M-4 -9 h8 M-26 -9 l-9 -4 M26 -9 l9 -4', null, '#33405a', 4); }
      O(c, 0, 7, 9, 7, '#ff8496'); O(c, -2.5, 4.5, 3, 1.8, '#ffd0d6'); mouth(c, m, 19, 7);
      P(c, 'M-54 48 Q-40 30 -26 38 Q-10 30 0 39 Q14 30 28 38 Q42 32 54 48Z', '#8a5f3f'); [[-30, 43], [8, 44], [34, 43]].forEach(function (d) { D(c, d[0], d[1], 2.6, '#5f3e28'); });
    },
    fox: function (c, m) {
      both(function (s) { P(c, 'M' + s * 10 + ' -26 L' + s * 34 + ' -52 Q' + s * 42 + ' -28 ' + s * 36 + ' -10Z', '#e8762c'); P(c, 'M' + s * 21 + ' -28 L' + s * 32 + ' -43 Q' + s * 36 + ' -28 ' + s * 33 + ' -18Z', '#5a3140'); });
      P(c, 'M-42 -6 Q-40 -34 0 -34 Q40 -34 42 -6 Q40 22 0 42 Q-40 22 -42 -6Z', lin(c, -34, 42, '#ffa050', '#ee7a2d', '#c4541d')); P(c, 'M-42 -2 Q-26 -2 -14 6 Q-6 14 0 14 Q6 14 14 6 Q26 -2 42 -2 Q38 24 0 42 Q-38 24 -42 -2Z', '#fff3e4');
      eyes(c, m, 18, -4, 7); O(c, 0, 24, 8, 6, INK); O(c, -2.5, 22, 2.6, 1.5, '#fff'); if (m === 'hey') P(c, 'M-8 31 Q0 44 8 31Z', '#8c2f45'); blush(c, 29, 9);
    },
    squirrel: function (c, m) {
      P(c, 'M22 40 Q58 34 50 -4 Q46 -40 20 -44 Q2 -42 8 -26 Q26 -30 26 -8 Q26 12 12 24Z', lin(c, -44, 40, '#f59a52', '#d9682c', '#a8441c')); P(c, 'M32 30 Q46 20 42 -4 Q38 -28 22 -35', null, '#ffc48a', 5);
      both(function (s) { P(c, 'M' + (s * 10 - 8) + ' -20 L' + (s * 25 - 8) + ' -45 L' + (s * 30 - 8) + ' -16Z', '#c9582a'); }); c.save(); c.translate(-8, 0);
      round(c, 35, 34, 8, '#f39a58', '#dc6f33', '#ae481e'); O(c, 0, 22, 22, 17, '#ffe6c4'); eyes(c, m, 14, 0, 7.5); O(c, 0, 10, 5, 4, INK); if (m === 'zz') mouth(c, m, 16, 7); else { if (m === 'hey') mouth(c, m, 16, 8); O(c, 0, 33, 10, 11, '#a8703a'); P(c, 'M-12 28 Q0 14 12 28 Q0 33 -12 28Z', '#6b4326'); P(c, 'M0 21 v-5', null, '#6b4326', 3); both(function (s) { O(c, s * 11, 33, 6, 5, '#dc6f33'); }); } blush(c, 24, 10); c.restore();
    },
    bear: function (c, m) {
      both(function (s) { D(c, s * 31, -30, 15, '#6d4530'); D(c, s * 31, -29, 8, '#b98362'); }); round(c, 46, 42, 4, '#a87050', '#855238', '#5d3724'); O(c, 0, 18, 23, 18, '#e2b98f'); eyes(c, m, 18, -6, 7); O(c, 0, 9, 11, 8, '#2e2028'); O(c, -3.5, 6, 3.6, 2, 'rgba(255,255,255,.55)'); mouth(c, m, 22, 9); blush(c, 34, 9);
      if (m === 'zz') { P(c, 'M-34 -26 Q-10 -48 28 -34 L46 -52 Q44 -28 30 -21 Q0 -30 -34 -17Z', '#4b7fd1'); P(c, 'M-36 -19 Q0 -34 32 -21', null, '#fff', 8); D(c, 47, -52, 7, '#fff'); }
    },
    firefly: function (c, m) {
      if (m !== 'zz') { c.fillStyle = A.lin(c, 0, 50, '#fff7b0', '#ffe14a'); D(c, 0, 14, 47, 'rgba(255,235,110,.25)'); }
      both(function (s) { O(c, s * 31, -2, 25, 13, 'rgba(210,240,255,.78)', s * -0.5); O(c, s * 28, 14, 18, 9, 'rgba(180,220,250,.7)', s * 0.3); });
      O(c, 0, 24, 22, 21, m === 'zz' ? '#a89b5a' : lin(c, 4, 45, '#ffe14a', '#fffbd0')); P(c, 'M-20 19 Q0 27 20 19 M-18 32 Q0 40 18 32', null, m === 'zz' ? '#867a42' : '#f0b92a', 3.4);
      P(c, 'M-8 -32 Q-14 -46 -24 -45 M8 -32 Q14 -46 24 -45', null, INK, 3); D(c, -24, -45, 4, '#ffcf4a'); D(c, 24, -45, 4, '#ffcf4a'); round(c, 27, 24, -10, '#7a64a8', '#58447f', '#3b2c5c'); eyes(c, m, 11, -11, 7.5, '#fff'); if (m === 'zz') mouth(c, m, 0, 5); else P(c, 'M-8 0 Q0 ' + (m === 'hey' ? 14 : 8) + ' 8 0' + (m === 'hey' ? 'Z' : ''), m === 'hey' ? '#ff8fa3' : null, '#fff', 2.6);
    }
  };
  function animal(kind, mood, size) {
    return A.sticker(kind + mood, size, function (c) { c.scale(0.84, 0.84); ANIMALS[kind](c, mood); }, mood === 'zz' ? '#33506b' : '#fff8dc', mood === 'zz' ? 'rgba(28,48,98,.38)' : '');
  }

  // ---------- the rolled-up hedgehog ----------
  function hog(size, little, mood) {
    return A.unit('hog' + (little ? 1 : 0) + (mood || ''), 120, 120, size, function (c) {
      var i, a, q, d = '', dark = little ? '#a8683f' : '#5d4037', light = little ? '#e0a06a' : '#9c7356';
      for (i = 0; i < 44; i++) { a = i * 0.1428; q = i % 2 ? 40 : 54; d += (i ? 'L' : 'M') + Math.cos(a) * q + ' ' + Math.sin(a) * q; } P(c, d + 'Z', dark, '#ffeccb', 7); P(c, d + 'Z', dark);
      for (i = 0; i < 26; i++) { a = i * 0.2417 + 0.1; P(c, 'M' + Math.cos(a) * 26 + ' ' + Math.sin(a) * 26 + ' L' + Math.cos(a) * 45 + ' ' + Math.sin(a) * 45, null, i % 2 ? light : '#7a5643', 4.5); }
      O(c, 3, 6, 30, 28, lin(c, -22, 34, '#ffe9cb', '#f3cc9c')); both(function (s) { D(c, 3 + s * 24, -14, 8, '#c98d66'); });
      if (mood === 'eek') both(function (s) { D(c, 3 + s * 11, 1, 8, '#fff'); D(c, 3 + s * 11, 1, 3.4, INK); }); else both(function (s) { O(c, 3 + s * 11, 1, 5, 6.2, INK); D(c, 1.6 + s * 11, -1.5, 2, '#fff'); });
      O(c, 3, 13, 6.5, 5, INK); O(c, 1, 11.4, 2, 1.3, '#fff'); if (mood === 'eek') O(c, 3, 25, 5, 5.5, '#8c2f45'); else P(c, 'M-4 21 q7 7 14 0', null, INK, 3); both(function (s) { O(c, 3 + s * 20, 13, 5, 3.4, 'rgba(255,100,120,.45)'); });
      both(function (s) { O(c, 3 + s * 12, 33, 7, 4.5, '#d99a6c'); });
    });
  }

  // ---------- small things ----------
  function shroom(size) {
    return A.unit('shroom', 120, 120, size, function (c) {
      O(c, 0, 44, 34, 9, 'rgba(0,10,20,.4)'); P(c, 'M-15 0 Q-20 40 -14 44 L14 44 Q20 40 15 0Z', lin(c, 0, 44, '#fff4dc', '#d9bf98')); P(c, 'M-48 8 Q-46 -44 0 -46 Q46 -44 48 8 Q0 24 -48 8Z', lin(c, -46, 14, '#ff7d6b', '#e23d4b', '#a81f3c')); [[-24, -12, 9], [6, -28, 10], [27, -6, 8], [0, 2, 6]].forEach(function (d) { O(c, d[0], d[1], d[2], d[2] * 0.8, '#fff'); });
      both(function (s) { O(c, s * 7, 24, 2.6, 3.4, INK); }); P(c, 'M-4 31 q4 4 8 0', null, INK, 2.4); O(c, -22, -30, 13, 5, 'rgba(255,255,255,.35)', -0.6);
    });
  }
  function acorn(size) { return A.unit('acorn', 70, 70, size, function (c) { D(c, 0, 0, 33, 'rgba(255,220,120,.22)'); O(c, 0, 7, 14, 17, lin(c, -8, 24, '#e8a85a', '#a8682e')); P(c, 'M-18 -2 Q-16 -20 0 -20 Q16 -20 18 -2 Q0 5 -18 -2Z', '#6b4326'); P(c, 'M0 -20 q1 -6 5 -8', null, '#6b4326', 4); O(c, -5, 8, 3, 7, 'rgba(255,255,255,.45)'); }); }
  function hole(size, open) { return A.unit('hole' + open, 130, 90, size, function (c) { P(c, 'M-56 20 Q-50 -12 -24 -14 Q0 -26 26 -14 Q52 -10 56 20 Q0 40 -56 20Z', '#7a5337'); O(c, 0, 8, 38, 17, '#5b3b26'); if (open) O(c, 0, 9, 32, 13, '#150d14'); [[-44, 14, 4], [40, 18, 5], [-20, -10, 3], [24, -8, 4]].forEach(function (d) { D(c, d[0], d[1], d[2], '#96694a'); }); }); }
  function dam(size) {
    return A.unit('dam', 150, 100, size, function (c) { [[-6, 20, 60, 9, 0.06], [4, 4, 52, 8.5, -0.1], [0, -12, 42, 8, 0.12], [2, -26, 28, 7, -0.14]].forEach(function (l, i) { c.save(); c.translate(l[0], l[1]); c.rotate(l[4]); A.R(c, -l[2], -l[3], l[2] * 2, l[3] * 2, l[3], i % 2 ? '#8a5c3c' : '#a06f49'); P(c, 'M' + (-l[2] + 14) + ' -3 h' + l[2] * 1.1, null, 'rgba(255,220,170,.3)', 2.4); both(function (s) { O(c, s * (l[2] - 4), 0, 5, l[3], '#e9c492'); A.ring(c, s * (l[2] - 4), 0, 2.6, '#b98a58', 1.6); }); c.restore(); }); P(c, 'M8 -30 q6 -14 16 -12 q-2 12 -16 12Z', '#69b85a'); });
  }
  function flipper(len, thick, u) {      // lies along +x from its pivot
    var w = (len + thick * 2) * u + 8, h = thick * 2.3 * u + 10;
    return K.pic('flip' + len.toFixed(2) + '@' + Math.round(u), w, h, function (c) {
      var t = thick * u, y = h / 2, l = len * u, x = t + 4, i;
      P(c, 'M' + x + ' ' + (y - t * 1.05) + ' L' + (x + l) + ' ' + (y - t * 0.85) + ' A' + t * 0.85 + ' ' + t * 0.85 + ' 0 0 1 ' + (x + l) + ' ' + (y + t * 0.85) + ' L' + x + ' ' + (y + t * 1.05) + ' A' + t * 1.05 + ' ' + t * 1.05 + ' 0 0 1 ' + x + ' ' + (y - t * 1.05) + 'Z', A.lin(c, y - t, y + t, '#ffd98a', '#f0a63c', '#b86a1c'), '#5a3216', 2.5);
      P(c, 'M' + (x + l * 0.2) + ' ' + (y - t * 0.45) + ' L' + (x + l * 0.92) + ' ' + (y - t * 0.38), null, 'rgba(255,255,255,.65)', t * 0.26); for (i = 0; i < 3; i++) P(c, 'M' + (x + l * (0.32 + i * 0.22)) + ' ' + (y + t * 0.1) + ' q3 ' + t * 0.3 + ' 0 ' + t * 0.6, null, 'rgba(110,60,20,.45)', 2);
      D(c, x, y, t * 0.62, '#7fd06a'); D(c, x, y, t * 0.3, '#e6ffd0');
    });
  }
  function star(size) { return A.unit('star', 60, 60, size, function (c) { var d = ''; for (var i = 0; i < 10; i++) { var a = i * 0.6283 - 1.5708, q = i % 2 ? 11 : 26; d += (i ? 'L' : 'M') + Math.cos(a) * q + ' ' + Math.sin(a) * q; } P(c, d + 'Z', '#ffe27a', '#ff9d2e', 4); }); }

  // ---------- the forest ----------
  var NIGHTS = [
    { sky: ['#0b1636', '#1c3a63', '#2f6a78'], moss: ['#2c6e63', '#1f5450', '#143a40'], leaf: ['#17483f', '#1f5d4c', '#2a755a'], glow: '#ffe9a8', bark: ['#7d5a43', '#523727'] },
    { sky: ['#1c0f3a', '#44296b', '#7a4a86'], moss: ['#54447f', '#3f3468', '#2a2450'], leaf: ['#2e2458', '#3e3070', '#554391'], glow: '#ffc7ef', bark: ['#70506e', '#46304c'] },
    { sky: ['#2b1020', '#6a2a35', '#b45f3c'], moss: ['#7c5236', '#623d30', '#432a2b'], leaf: ['#5b2a2a', '#7f3a2b', '#a85529'], glow: '#ffd27a', bark: ['#7a4d3a', '#4d2c26'] },
    { sky: ['#071e30', '#135068', '#36938f'], moss: ['#34788c', '#255d74', '#184259'], leaf: ['#123e52', '#1a546a', '#266f80'], glow: '#c9fff4', bark: ['#5f6670', '#3b414e'] }
  ];
  function leaves(c, x, y, r, L, seed, n) { for (var i = 0; i < n; i++) { var a = rnd(seed + i) * 6.3, q = Math.sqrt(rnd(seed + i + 50)) * r, s = r * (0.26 + rnd(seed + i + 90) * 0.24); O(c, x + Math.cos(a) * q, y + Math.sin(a) * q, s, s * 0.55, L.leaf[i % 3], rnd(seed + i + 7) * 3); } }
  function tree(c, x, y, k, L, seed) { P(c, 'M' + (x - 13 * k) + ' ' + y + ' Q' + (x - 5 * k) + ' ' + (y - 70 * k) + ' ' + (x - 9 * k) + ' ' + (y - 150 * k) + ' L' + (x + 9 * k) + ' ' + (y - 150 * k) + ' Q' + (x + 5 * k) + ' ' + (y - 70 * k) + ' ' + (x + 13 * k) + ' ' + y + 'Z', L.bark[1]); for (var i = 0; i < 4; i++) D(c, x + (rnd(seed + i) - 0.5) * 70 * k, y - (150 + i * 24) * k, (56 - i * 7) * k, L.leaf[i % 3]); leaves(c, x, y - 180 * k, 66 * k, L, seed, 26); }
  // ox, oy: where the table's corner is; u: pixels per unit
  function forest(c, w, h, night, ox, oy, u) {
    var L = NIGHTS[(night - 1) % NIGHTS.length], i, x, y, g, X = function (q) { return ox + q * u; }, Y = function (q) { return oy + q * u; };
    c.fillStyle = lin(c, 0, h, L.sky[0], L.sky[1], L.sky[2]); c.fillRect(0, 0, w, h);
    for (i = 0; i < 90; i++) { c.globalAlpha = 0.3 + rnd(i) * 0.6; D(c, rnd(i + 20) * w, rnd(i + 320) * h * 0.6, 0.6 + rnd(i + 5) * 1.3, '#fff'); } c.globalAlpha = 1;
    if (w > u * 13) { D(c, w * 0.86, h * 0.17, 74, 'rgba(255,250,215,.1)'); D(c, w * 0.86, h * 0.17, 46, '#fdf6d6'); D(c, w * 0.86 - 14, h * 0.17 - 8, 9, '#ebdfb4'); D(c, w * 0.86 + 15, h * 0.17 + 14, 6, '#ebdfb4'); }
    for (i = 0; i < w / 70 + 2; i++) { c.globalAlpha = 0.55; tree(c, i * 74 - 20 + rnd(i) * 40, h * 0.86, 1.1 + rnd(i + 3) * 0.7, L, i * 9); } c.globalAlpha = 1;
    P(c, 'M0 ' + h * 0.84 + ' Q' + w * 0.25 + ' ' + h * 0.8 + ' ' + w * 0.5 + ' ' + h * 0.85 + ' T' + w + ' ' + h * 0.83 + ' V' + h + ' H0Z', L.moss[2]);
    if (w > u * 13) for (i = 0; i < w / 60; i++) { x = i * 62 + rnd(i) * 30; leaves(c, x, h * (0.88 + rnd(i + 4) * 0.12), 30, L, i * 13, 9); }

    // the clearing
    var shape = new Path2D(), n = R.WALLS.length; shape.moveTo(X(R.LEFT), Y(R.SLOPE)); shape.lineTo(X(R.LEFT), Y(5.2)); shape.arc(X(5), Y(5.2), (R.RIGHT - R.LEFT) / 2 * u, Math.PI, 0); shape.lineTo(X(R.RIGHT), Y(R.SLOPE)); shape.lineTo(X(R.PIVOT[1]), Y(R.PY - 0.3)); shape.lineTo(X(R.PIVOT[1] + 0.1), Y(R.H + 3)); shape.lineTo(X(R.PIVOT[0] - 0.1), Y(R.H + 3)); shape.lineTo(X(R.PIVOT[0]), Y(R.PY - 0.3)); shape.closePath();
    c.save(); c.lineJoin = 'round'; c.strokeStyle = 'rgba(4,10,24,.5)'; c.lineWidth = u * 1.5; c.stroke(shape); c.strokeStyle = L.bark[1]; c.lineWidth = u * 1.02; c.stroke(shape); c.strokeStyle = L.bark[0]; c.lineWidth = u * 0.72; c.stroke(shape); c.setLineDash([u * 0.9, u * 0.35, u * 0.4, u * 0.5]); c.strokeStyle = 'rgba(255,225,180,.16)'; c.lineWidth = u * 0.5; c.stroke(shape); c.setLineDash([]);
    c.fillStyle = L.moss[2]; c.fill(shape); c.clip(shape);
    g = c.createRadialGradient(X(5), Y(6.5), u, X(5), Y(8), u * 10.5); g.addColorStop(0, L.moss[0]); g.addColorStop(0.55, L.moss[1]); g.addColorStop(1, L.moss[2]); c.fillStyle = g; c.fillRect(0, 0, w, h);
    // moonlight, a path of stepping stones, grass and flowers
    c.globalAlpha = 0.07; P(c, 'M' + X(6) + ' ' + Y(0) + ' L' + X(9.4) + ' ' + Y(0) + ' L' + X(5.6) + ' ' + Y(17) + ' L' + X(-0.5) + ' ' + Y(15) + 'Z', L.glow); c.globalAlpha = 1;
    [[5, 13.2, 0.7], [4.3, 12, 0.52], [5.5, 11.4, 0.45], [4.6, 8.3, 0.4], [5.5, 6.1, 0.4], [4.5, 5.6, 0.32], [2.7, 6.2, 0.33], [7.4, 6.1, 0.33], [8.2, 11.2, 0.4], [1.6, 11.1, 0.4]].forEach(function (s, k) { O(c, X(s[0]), Y(s[1]) + 3, s[2] * u, s[2] * u * 0.7, 'rgba(0,10,20,.22)', k); O(c, X(s[0]), Y(s[1]), s[2] * u, s[2] * u * 0.7, 'rgba(190,220,225,.17)', k); });
    for (i = 0; i < 120; i++) { x = X(0.5 + rnd(i + 11) * 9); y = Y(1.4 + rnd(i + 211) * 13); g = u * (0.1 + rnd(i + 3) * 0.14); P(c, 'M' + (x - g) + ' ' + (y - g) + ' L' + x + ' ' + y + ' L' + (x + g * 0.2) + ' ' + (y - g * 1.6) + ' M' + x + ' ' + y + ' L' + (x + g) + ' ' + (y - g), null, i % 3 ? 'rgba(10,40,45,.4)' : 'rgba(180,240,190,.18)', 2); }
    for (i = 0; i < 26; i++) { x = X(0.7 + rnd(i + 511) * 8.6); y = Y(2 + rnd(i + 611) * 11.5); for (var k = 0; k < 5; k++) D(c, x + Math.cos(k * 1.257) * u * 0.075, y + Math.sin(k * 1.257) * u * 0.075, u * 0.062, ['#ffd6ef', '#e6f2ff', '#ffe9a8'][i % 3]); D(c, x, y, u * 0.05, '#ffb52e'); }
    R.SLOTS.forEach(function (s) { O(c, X(s[0]), Y(s[1] + 0.55), u * 0.95, u * 0.42, 'rgba(0,14,24,.28)'); for (var q = 0; q < 9; q++) O(c, X(s[0]) + Math.cos(q * 0.7) * u * 0.78, Y(s[1] + 0.45) + Math.sin(q * 0.7) * u * 0.3, u * 0.24, u * 0.12, L.leaf[q % 3], q); });
    g = c.createLinearGradient(0, Y(14.6), 0, Y(R.H + 0.4)); g.addColorStop(0, 'rgba(4,8,20,0)'); g.addColorStop(1, 'rgba(4,8,20,.85)'); c.fillStyle = g; c.fillRect(X(2), Y(14.6), u * 6, h);
    c.restore();
    // hedges below the slopes, and leaves over the rim
    both(function (s) {
      var a = s < 0 ? R.LEFT : R.RIGHT, b = R.PIVOT[s < 0 ? 0 : 1], q, t;
      P(c, 'M' + X(a + s * 0.45) + ' ' + Y(R.SLOPE) + ' L' + X(a) + ' ' + Y(R.SLOPE + 0.12) + ' L' + X(b + s * 0.05) + ' ' + Y(R.PY - 0.2) + ' L' + X(b + s * 0.12) + ' ' + (h + 9) + ' L' + X(a + s * 0.6) + ' ' + (h + 9) + 'Z', lin(c, Y(R.SLOPE), h, L.leaf[2], L.leaf[0]));
      c.save(); c.clip(new Path2D('M' + X(a + s * 9) + ' ' + Y(R.SLOPE) + ' L' + X(a) + ' ' + Y(R.SLOPE + 0.1) + ' L' + X(b) + ' ' + Y(R.PY - 0.28) + ' L' + X(b) + ' ' + (h + 9) + ' L' + X(a + s * 9) + ' ' + (h + 9) + 'Z')); for (q = 0; q < 9; q++) { t = q / 8; leaves(c, X(a + (b - a) * t + s * 0.45), Y(R.SLOPE + (R.PY - R.SLOPE) * t + 0.55), u * 0.75, L, q * 17 + (s > 0 ? 400 : 0), 15); leaves(c, X(a + (b - a) * t * 0.8 + s * 0.4), Y(R.SLOPE + 2.6 + t * 2), u * 0.9, L, q * 23, 14); } c.restore();
      P(c, 'M' + X(a) + ' ' + Y(R.SLOPE + 0.05) + ' L' + X(b) + ' ' + Y(R.PY - 0.25), null, L.bark[1], u * 0.3); P(c, 'M' + X(a) + ' ' + Y(R.SLOPE) + ' L' + X(b) + ' ' + Y(R.PY - 0.3), null, L.bark[0], u * 0.16);
      for (q = 0; q < 8; q++) leaves(c, X(a + s * 0.5), Y(4.6 + q * 1.05), u * 0.42, L, q * 31 + (s > 0 ? 70 : 0), 7);
    });
    for (i = 0; i < 17; i++) { var a = Math.PI * (1 + i / 16), r = (R.RIGHT - R.LEFT) / 2 + 0.55; leaves(c, X(5 + Math.cos(a) * r), Y(5.2 + Math.sin(a) * r), u * 0.5, L, i * 37, 9); }
    return L;
  }
  function puff(size) { return A.glow(size, 'rgba(255,240,160,.85)'); }

  root.Draw = { animal: animal, hog: hog, shroom: shroom, acorn: acorn, hole: hole, dam: dam, flipper: flipper, star: star, forest: forest, NIGHTS: NIGHTS, puff: puff };
})(window);
return window.Draw;
},
ice: function (window) {
/* Ice to Meet You: how everything looks. Pictures are made once in code and then copied. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, R = A.R, rnd = A.rnd, lin = A.lin, both = A.both, INK = '#26324f';

  function glow(size, rgb, a) { return K.pic('gl' + rgb + a + Math.round(size), size, size, function (c) { var g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }, 1); }
  function eyes(c, y, gap, mood, r) { both(function (s) { var x = s * gap; if (mood === 'cold') P(c, 'M' + (x - r) + ' ' + y + ' q' + r + ' ' + r + ' ' + r * 2 + ' 0', null, INK, 3); else if (mood === 'joy') P(c, 'M' + (x - r) + ' ' + (y + 2) + ' q' + r + ' ' + -r * 1.6 + ' ' + r * 2 + ' 0', null, INK, 3.6); else { D(c, x, y, r, INK); D(c, x - r * 0.3, y - r * 0.35, r * 0.36, '#fff'); } O(c, s * (gap + 7), y + 9, 5.5, 3.4, 'rgba(255,110,130,.45)'); }); }
  // An animal around 0, 0, about 90 high. mood: 'cold' (frozen), 'ok', 'joy'
  var BODY = {
    chick: function (c, m) {
      both(function (s) { O(c, s * 11, 40, 11, 5.5, '#ffa02e'); if (m === 'joy') P(c, 'M' + s * 24 + ' 8 Q' + s * 46 + ' -4 ' + s * 44 + ' -22 Q' + s * 30 + ' -16 ' + s * 20 + ' -4Z', '#5f6f96'); else P(c, 'M' + s * 24 + ' -2 Q' + s * 38 + ' 14 ' + s * 30 + ' 28 Q' + s * 22 + ' 20 ' + s * 20 + ' 8Z', '#5f6f96'); });
      O(c, 0, 8, 30, 33, lin(c, -24, 40, '#8fa0c8', '#6f80ab')); O(c, 0, 16, 21, 23, '#fff'); O(c, 0, -20, 27, 24, '#3c4a72'); both(function (s) { O(c, s * 10, -16, 13, 14, '#fff'); }); eyes(c, -18, 10, m, 5); P(c, 'M-7 -10 Q0 -15 7 -10 Q0 0 -7 -10Z', '#ffa02e'); P(c, 'M-6 -43 q2 -10 6 -3 q4 -9 6 3', null, '#3c4a72', 4);
    },
    fox: function (c, m) {
      P(c, 'M18 34 Q56 36 46 0 Q42 -10 34 -4 Q36 16 16 22Z', lin(c, -8, 36, '#fff', '#c9dcf2')); O(c, 0, 24, 22, 19, lin(c, 4, 44, '#fff', '#d5e4f5')); both(function (s) { O(c, s * 10, 41, 8, 5, '#fff'); P(c, 'M' + s * 9 + ' -30 L' + s * 27 + ' -50 Q' + s * 34 + ' -30 ' + s * 29 + ' -14Z', '#e6f0fb'); P(c, 'M' + s * 16 + ' -30 L' + s * 25 + ' -41 Q' + s * 28 + ' -30 ' + s * 25 + ' -20Z', '#ffb3c0'); });
      P(c, 'M-34 -14 Q-30 -36 0 -36 Q30 -36 34 -14 Q26 0 12 8 Q0 18 -12 8 Q-26 0 -34 -14Z', lin(c, -36, 14, '#fff', '#dce9f8')); eyes(c, -14, 14, m, 5); O(c, 0, 5, 5.5, 4, INK); if (m === 'joy') P(c, 'M-6 10 Q0 18 6 10', '#e0566f');
    },
    hare: function (c, m) {
      both(function (s) { c.save(); c.translate(s * 11, -28); c.rotate(s * (m === 'joy' ? 0.35 : m === 'cold' ? 0.62 : 0.12)); O(c, 0, -15, 9, 23, '#fff'); O(c, 0, -13, 4.6, 16, '#ffb3c0'); O(c, 0, -34, 5, 4, '#5a678c'); c.restore(); });
      O(c, 0, 22, 24, 21, lin(c, 0, 43, '#fff', '#dbe5f3')); both(function (s) { O(c, s * 13, 40, 12, 6, '#fff'); if (m === 'joy') O(c, s * 27, 6, 6, 11, '#fff', s * 0.7); }); O(c, 0, -12, 28, 24, lin(c, -36, 12, '#fff', '#e8f0fa')); eyes(c, -14, 12, m, 5); O(c, 0, -5, 4, 3, '#ff7f9a'); P(c, 'M-5 1 q2.5 3 5 0 q2.5 3 5 0', null, INK, 2.4); if (m !== 'cold') R(c, -4, 3, 8, 7, 2, '#fff');
      P(c, 'M-22 10 Q0 22 22 10', null, '#3fb5c9', 7); P(c, 'M12 13 l6 16', null, '#3fb5c9', 7);
    },
    seal: function (c, m) {
      P(c, 'M20 30 Q44 34 50 16 Q40 14 34 18 Q38 8 30 6 Q22 16 16 20Z', '#8fa3bd'); O(c, 0, 16, 31, 28, lin(c, -10, 44, '#c6d4e4', '#93a7c0')); O(c, 0, 24, 20, 19, '#edf4fb'); both(function (s) { P(c, m === 'joy' ? 'M' + s * 24 + ' 14 Q' + s * 46 + ' 8 ' + s * 45 + ' -8 Q' + s * 30 + ' -6 ' + s * 20 + ' 4Z' : 'M' + s * 24 + ' 16 Q' + s * 42 + ' 28 ' + s * 36 + ' 40 Q' + s * 24 + ' 38 ' + s * 18 + ' 26Z', '#8fa3bd'); });
      O(c, 0, -14, 29, 25, lin(c, -38, 10, '#d3dfec', '#a9bbd0')); [[-14, -31], [2, -35], [14, -29]].forEach(function (d) { O(c, d[0], d[1], 4, 2.8, 'rgba(90,110,145,.4)'); }); eyes(c, -16, 12, m, 5.6); both(function (s) { O(c, s * 6.5, -2, 8, 6.5, '#f7fbff'); P(c, 'M' + s * 11 + ' -3 l' + s * 17 + ' -3 M' + s * 11 + ' 0 l' + s * 16 + ' 3', null, 'rgba(60,80,115,.55)', 1.7); }); O(c, 0, -7, 5, 3.8, INK); if (m === 'joy') P(c, 'M-5 4 Q0 12 5 4', '#e0566f');
    }
  };
  function animal(kind, mood, size) { return A.sticker('an' + kind + mood, size, function (c) { c.scale(0.92, 0.92); BODY[kind](c, mood); }, '#fff'); }

  // ---------- blocks: 100 x 100, a hair of space between ----------
  function chip(c, d, C, w) { P(c, d, null, C, w); }
  function block(kind, worn, u) {
    return A.unit('bl' + kind + worn, 104, 104, u, function (c) {
      var i; c.translate(-50, -50);
      if (kind === 'snow') {
        R(c, 3, 5, 94, 92, 20, '#9fc3e6'); R(c, 3, 3, 94, 86, 20, lin(c, 0, 90, '#ffffff', '#ddeefc')); O(c, 26, 18, 14, 7, '#fff', -0.3); for (i = 0; i < 6; i++) O(c, 18 + rnd(i) * 64, 28 + rnd(i + 5) * 48, 5 + rnd(i) * 5, 3 + rnd(i) * 2, 'rgba(150,190,230,.32)'); return;
      }
      if (kind === 'box') {
        R(c, 4, 6, 92, 90, 12, '#8d2f4e'); R(c, 4, 4, 92, 85, 12, lin(c, 0, 90, '#ff7a7a', '#e23c5c')); c.fillStyle = '#ffd34d'; c.fillRect(42, 4, 16, 85); c.fillRect(4, 40, 92, 15); P(c, 'M50 47 Q24 20 20 40 Q18 56 50 47 Q82 56 80 40 Q76 20 50 47Z', '#ffe58a', '#d98a08', 3); [[22, 20], [78, 22], [24, 74], [78, 72]].forEach(function (s) { P(c, 'M' + s[0] + ' ' + (s[1] - 8) + ' l2.4 5.6 l5.6 2.4 l-5.6 2.4 l-2.4 5.6 l-2.4 -5.6 l-5.6 -2.4 l5.6 -2.4Z', '#fff'); }); return;
      }
      var full = kind === 'ice'; R(c, 3, 4, 94, 93, 16, full ? '#2f8fc4' : '#4aa9d6'); R(c, 3, 3, 94, 88, 16, full ? lin(c, 0, 92, '#a6ecff', '#58c3ee', '#3aa0dc') : lin(c, 0, 92, '#6cc4f2', '#3f9fe0', '#2f7fca'));
      if (!full) { c.save(); c.translate(50, 54); c.scale(0.86, 0.86); BODY[kind](c, 'cold'); c.restore(); c.globalAlpha = 0.16; R(c, 3, 3, 94, 88, 16, '#5fc8f5'); c.globalAlpha = 1; }
      P(c, 'M14 40 L40 12 H58 L14 58Z M14 72 L72 12 H80 L16 80Z', 'rgba(255,255,255,' + (full ? 0.4 : 0.3) + ')'); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; K.box(c, 6, 6, 88, 82, 13); c.stroke();
      if (worn) { chip(c, 'M52 4 L44 26 L60 42 L46 60 L54 90 M60 42 L84 50 M46 60 L18 66 M44 26 L24 22', '#fff', 5); chip(c, 'M52 4 L44 26 L60 42 L46 60 L54 90 M60 42 L84 50 M46 60 L18 66', 'rgba(30,100,160,.55)', 2); }
      if (!full) { P(c, 'M8 14 Q8 6 18 6 H82 Q92 6 92 14 Q84 22 76 14 Q68 26 58 15 Q48 24 40 14 Q30 24 22 15 Q14 22 8 14Z', '#fff'); }
    });
  }
  function ball(size, hot) { return A.unit('ball' + hot, 100, 100, size, function (c) { D(c, 0, 0, 46, hot ? '#ff8a1f' : '#8fb4da'); D(c, -2, -3, 42, hot ? lin(c, -45, 40, '#fff3a8', '#ffb52e') : lin(c, -45, 40, '#ffffff', '#dcebfa')); O(c, -14, -18, 13, 9, '#fff', -0.6); if (!hot) [[14, 8], [-8, 18], [18, -14]].forEach(function (d) { O(c, d[0], d[1], 6, 4, 'rgba(140,175,215,.35)'); }); }); }
  // The rubber boat, `wide` blocks at u; the middle of its upper edge is at 0, 0 of the picture.
  function boat(wide, u) {
    wide = Math.round(wide * 20) / 20; var W = wide * u + 20, H = u * 1.3;
    return K.pic('boat' + wide + '@' + Math.round(u), W, H, function (c) {
      var x = 10, w = wide * u, r = u * 0.25; R(c, x + r * 0.5, r, w - r, u * 0.62, r, '#a8283f'); P(c, 'M' + (x + 2) + ' ' + r * 1.4 + ' H' + (x + w - 2) + ' Q' + (x + w - u * 0.1) + ' ' + u * 0.86 + ' ' + (x + w - u * 0.45) + ' ' + u * 0.9 + ' H' + (x + u * 0.45) + ' Q' + (x + u * 0.1) + ' ' + u * 0.86 + ' ' + (x + 2) + ' ' + r * 1.4 + 'Z', lin(c, 0, u, '#ff5a5f', '#d8344f'));
      R(c, x, 0, w, r * 2, r, lin(c, 0, r * 2, '#ff9a8f', '#ff5a5f')); R(c, x + r, r * 0.35, w - r * 2, r * 0.45, r * 0.22, 'rgba(255,255,255,.65)'); c.fillStyle = '#ffe9b0'; c.fillRect(x + u * 0.3, u * 0.62, w - u * 0.6, u * 0.09);
      for (var i = 0; i < 3; i++) { D(c, x + w * (0.25 + i * 0.25), u * 0.62, u * 0.07, '#fff'); }
    });
  }
  // ---------- behind everything ----------
  function berg(c, x, y, s, i) { P(c, 'M' + (x - s) + ' ' + y + ' L' + (x - s * 0.72) + ' ' + (y - s * 0.5) + ' L' + (x - s * 0.35) + ' ' + (y - s * 0.62) + ' L' + (x - s * 0.1) + ' ' + (y - s * (1 + rnd(i) * 0.3)) + ' L' + (x + s * 0.3) + ' ' + (y - s * 0.7) + ' L' + (x + s * 0.55) + ' ' + (y - s * 0.75) + ' L' + (x + s) + ' ' + y + 'Z', lin(c, y - s, y, '#ffffff', '#c9e2f7')); P(c, 'M' + (x - s * 0.1) + ' ' + (y - s * (1 + rnd(i) * 0.3)) + ' L' + (x + s * 0.3) + ' ' + (y - s * 0.7) + ' L' + (x + s * 0.55) + ' ' + (y - s * 0.75) + ' L' + (x + s) + ' ' + y + ' H' + (x + s * 0.16) + ' L' + x + ' ' + (y - s * 0.5) + 'Z', 'rgba(120,150,215,.38)'); }
  function sky(w, h, sea, L) {
    return function (c) {
      var i, x, r = Math.min(70, w * 0.16); c.fillStyle = lin(c, 0, sea, '#3b4fae', '#7f78cf', '#f09fc0', '#ffd3b0'); c.fillRect(0, 0, w, h);
      for (i = 0; i < 60; i++) D(c, rnd(i) * w, rnd(i + 90) * sea * 0.45, 0.6 + rnd(i + 5), 'rgba(255,255,255,' + (0.3 + rnd(i + 7) * 0.5) + ')');
      for (i = 0; i < 3; i++) { x = sea * (0.14 + i * 0.1); var g = c.createLinearGradient(0, x - 60, 0, x + 110); g.addColorStop(0, 'rgba(120,255,214,0)'); g.addColorStop(0.55, ['rgba(120,255,214,.36)', 'rgba(150,220,255,.26)', 'rgba(210,150,255,.26)'][i]); g.addColorStop(1, 'rgba(120,255,214,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(-10, x); c.bezierCurveTo(w * 0.3, x - 90, w * 0.6, x + 70, w + 10, x - 40); c.lineTo(w + 10, x + 60); c.bezierCurveTo(w * 0.6, x + 170, w * 0.3, x + 10, -10, x + 100); c.fill(); }
      c.drawImage(glow(r * 7, '255,240,200', 0.8), w * 0.5 - r * 3.5, sea - r * 4, r * 7, r * 7); D(c, w * 0.5, sea - r * 0.3, r, '#fff4d0');
      var n = Math.ceil(w / 110) + 1; for (i = 0; i < n; i++) berg(c, i * 110 + rnd(i + 2) * 40 - 20, sea + 4, 54 + rnd(i + 20) * 46, i);
      if (L.x > 24) both(function (s) {      // a wide window: cliffs of ice stand on both sides
        var e = s < 0 ? L.x : L.x + L.w, room = L.x, n, q, z, low = sea + 70;
        [['#e6f7ff', '#8fcdf0', 0, 18], ['#c4e9fb', '#6fb4e4', 0.24, 26], ['#a3d6f3', '#5a9bd4', 0.5, 30], ['#86bfe8', '#4a82c0', 0.76, 30]].forEach(function (t, m) {      // one jagged step behind the other, darker outwards
          z = e + s * room * t[2]; if (m && room * 0.24 < 40) return; q = 'M' + (z + s * (room + 20)) + ' -10 L' + z + ' -10'; n = 8 + m; for (i = 0; i <= n; i++) q += ' L' + (z + s * (i % 2 ? 6 + rnd(i + m * 9 + s) * t[3] : 0)) + ' ' + low * i / n; P(c, q + ' L' + (z + s * (room + 20)) + ' ' + low + 'Z', lin(c, 0, sea, t[0], t[1]));
          for (i = 0; i < n; i++) { var y0 = low * i / n, y1 = low * (i + 1) / n, d = Math.min(90, room * 0.2) * (0.5 + rnd(i * 3 + m) * 0.5); P(c, 'M' + (z + s * (i % 2 ? 6 + rnd(i + m * 9 + s) * t[3] : 0)) + ' ' + y0 + ' L' + (z + s * (i % 2 ? 0 : 6 + rnd(i + 1 + m * 9 + s) * t[3])) + ' ' + y1 + ' L' + (z + s * (d + 24)) + ' ' + (y0 + (y1 - y0) * 0.45) + 'Z', i % 2 ? 'rgba(255,255,255,.42)' : 'rgba(255,255,255,.16)'); }
        });
      });
    };
  }
  // One band of waves, wide enough to slide sideways.
  function waves(w, h, i) { return K.pic('wave' + i, w + 160, h, function (c) { var d = 'M0 ' + h + ' V14', x; for (x = 0; x < w + 160; x += 40) d += ' q10 ' + -11 + ' 20 0 t20 0'; P(c, d + ' V' + h + 'Z', lin(c, 0, h, ['#4fc1d6', '#2f9fc4', '#2280ae'][i], ['#2f8fbe', '#1f6da3', '#174f86'][i])); P(c, d.replace('M0 ' + h + ' V14', 'M0 14'), null, 'rgba(255,255,255,.55)', 3); for (x = 0; x < 9; x++) R(c, rnd(x + i * 9) * w, 26 + rnd(x + 3) * h * 0.5, 24, 3, 1.5, 'rgba(255,255,255,.22)'); }, 1.5); }
  function flake(size) { return A.unit('flake', 60, 60, size, function (c) { for (var i = 0; i < 6; i++) { c.save(); c.rotate(i * 1.0472); P(c, 'M0 0 V-24 M0 -14 l-7 -7 M0 -14 l7 -7', null, '#fff', 4); c.restore(); } }); }
  root.Draw = { glow: glow, animal: animal, block: block, ball: ball, boat: boat, sky: sky, waves: waves, flake: flake };
})(window);
return window.Draw;
},
shore: function (window) {
/* Shore Thing: the rules, no page. Letters lie on a beach, 5 wide and 4 deep. Row 0 is the one by the sea.
 * Any letters may be used, in any order. After every word a wave comes: letters near the sea get wet and are counted down,
 * wet letters are worth more, and one that reaches 0 is taken by the sea together with a tower of the bamboo fort. */
(function (root) {
  'use strict';
  var W = 5, H = 4, TOWERS = 5, CRABS = 3;
  var BAG = 'eeeeeeeeeeeaaaaaaaaaiiiiiiiioooooooouuuunnnnnnrrrrrrrttttttttllllllssssssddddggghhhbbccccmmmppppffvwwyykjxzq';
  var VOWEL = /[aeiou]/, WORTH = { a: 1, e: 1, i: 1, o: 1, u: 1, n: 1, r: 1, t: 1, l: 1, s: 1, d: 2, g: 2, h: 2, b: 2, c: 2, m: 2, p: 2, f: 3, v: 3, w: 3, y: 3, k: 3, j: 6, x: 6, z: 6, q: 6 };
  var LONG = { 3: 1, 4: 1.5, 5: 2, 6: 3, 7: 4.5, 8: 6, 9: 8, 10: 10 };

  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function unpack(s) { var last = '', out = []; s.replace(/(\d)([a-z]+)/g, function (_, n, rest) { last = last.slice(0, +n) + rest; out.push(last); return ''; }); return out; }
  function dictionary(raw) {
    var common = unpack(raw.common), all = Object.create(null);
    common.forEach(function (w) { all[w] = 1; }); unpack(raw.more).forEach(function (w) { all[w] = 1; });
    return { has: function (w) { return all[w] === 1; }, common: common };
  }

  // The tide after word number n: how many letters get wet, how many waves they last, and how many rows the sea reaches.
  function tide(n) { return { wets: n < 3 ? 1 : n < 9 ? 2 : n < 17 ? 3 : n < 25 ? 4 : 5 + Math.max(0, Math.floor((n - 34) / 5)), rows: n < 25 ? 1 : n < 42 ? 2 : 3, lasts: n < 6 ? 4 : n < 22 ? 3 : n < 34 ? 2 : 1 }; }

  function newGame(seed, dict) {
    var g = { dict: dict, rnd: rng(seed), cols: [], n: 0, id: 0, score: 0, towers: TOWERS, crabs: CRABS, best: null, longest: '', most: 0, saved: 0, lost: 0, pearls: 0, over: false, last: 0 }, x;
    for (x = 0; x < W; x++) g.cols.push([]);
    fill(g); wet(g, 1, 4, 1);
    return g;
  }
  function tiles(g) { return [].concat.apply([], g.cols); }
  function where(g, t) { for (var x = 0; x < W; x++) { var y = g.cols[x].indexOf(t); if (y >= 0) return { x: x, y: y }; } return null; }
  function letter(g) {
    var all = tiles(g), vowels = all.filter(function (t) { return VOWEL.test(t.ch); }).length, left = W * H - all.length, ch, same, tries = 0;
    do {
      ch = BAG[Math.floor(g.rnd() * BAG.length)]; tries++;
      same = all.filter(function (t) { return t.ch === ch; }).length;
    } while (tries < 60 && ((vowels + left <= 7 && !VOWEL.test(ch)) || (vowels >= 9 && VOWEL.test(ch)) || same >= (ch === 'e' ? 3 : VOWEL.test(ch) || /[srtnl]/.test(ch) ? 2 : 1)));
    return ch;
  }
  function fill(g, pearl) {
    var fresh = [], x, y;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (g.cols[x].length <= y) { var t = { id: ++g.id, ch: letter(g), wet: 0, pearl: false }; g.cols[x].push(t); fresh.push(t); }
    if (pearl && fresh.length) fresh[Math.floor(g.rnd() * fresh.length)].pearl = true;
    return fresh;
  }
  function wet(g, n, lasts, rows) {
    var dry = [].concat.apply([], g.cols.map(function (c) { return c.slice(0, rows); })).filter(function (t) { return !t.wet; }), out = [];
    while (n-- > 0 && dry.length) { var t = dry.splice(Math.floor(g.rnd() * dry.length), 1)[0]; t.wet = lasts; out.push(t); }
    return out;
  }
  function text(list) { return list.map(function (t) { return t.ch === 'q' ? 'qu' : t.ch; }).join(''); }
  // What a word is worth now; 0 if it is no word.
  function points(g, list, any) {
    var w = text(list), sum = 0, pearls = 0;
    if (w.length < 3 || w.length > 10 || !(any || g.dict.has(w))) return 0;
    list.forEach(function (t) { sum += WORTH[t.ch] * (t.wet ? 3 : 1); if (t.pearl) pearls++; });
    return Math.round(sum * LONG[w.length] * Math.pow(2, pearls)) * 10;
  }
  function wave(g) {
    var gone = [], all = tiles(g), t;
    all.forEach(function (o) { if (o.wet && --o.wet === 0) gone.push(o); });
    gone.forEach(function (o) { g.cols.forEach(function (c) { var i = c.indexOf(o); if (i >= 0) c.splice(i, 1); }); });
    g.towers = Math.max(0, g.towers - gone.length); g.lost += gone.length;
    return gone;
  }
  // Plays a word. Returns null if it is no word, else what happened, for the picture.
  function play(g, list, crab) {
    var p = g.over ? 0 : points(g, list); if (!p) return null;
    var w = text(list), e = { type: 'word', word: w, used: list, points: crab ? Math.round(p / 20) * 10 : p, crab: !!crab, wet: list.filter(function (t) { return t.wet; }).length };
    g.score += e.points; g.n++; g.saved += e.wet; g.most = Math.max(g.most, e.wet); g.pearls += list.filter(function (t) { return t.pearl; }).length;
    if (!crab) { if (w.length > g.longest.length) g.longest = w; if (!g.best || e.points > g.best.points) g.best = { word: w, points: e.points }; }
    list.forEach(function (t) { var a = where(g, t); g.cols[a.x].splice(a.y, 1); });
    e.gone = wave(g);
    e.tower = w.length >= 7 && !crab && g.towers > 0 && g.towers < TOWERS; if (e.tower) g.towers++;
    end(g, e, w.length >= 5 && !crab);
    return e;
  }
  // New letters for the dry ones; the wave comes all the same.
  function dig(g) {
    if (g.over) return null;
    var e = { type: 'dig', used: tiles(g).filter(function (t) { return !t.wet; }), points: 0 };
    g.cols = g.cols.map(function (c) { return c.filter(function (t) { return t.wet; }); }); g.n++;
    e.gone = wave(g); end(g, e, false); return e;
  }
  function end(g, e, pearl) {
    e.fresh = fill(g, pearl); g.over = g.towers <= 0;
    if (!g.over) { var t = tide(g.n); e.wets = wet(g, t.wets, t.lasts, t.rows); }
  }

  // ---------- finding words: the crab, and the bot that tests the balance ----------
  // Which letters to take for a word: those that are wet and soonest gone come first. Null if they are not all there.
  function pick(all, w) {
    var out = [], used = {};
    for (var i = 0; i < w.length; i++) {
      var ch = w[i], hit = null;
      if (ch === 'q') i++;
      for (var k = 0; k < all.length; k++) { var t = all[k]; if (t.ch === ch && !used[t.id] && (!hit || worthTaking(t) > worthTaking(hit))) hit = t; }
      if (!hit) return null;
      used[hit.id] = 1; out.push(hit);
    }
    return out;
  }
  function worthTaking(t) { return (t.wet ? 10 - t.wet : 0) + (t.pearl ? 5 : 0); }
  function find(g, longest, sharp, rnd) {
    var all = tiles(g), have = {}, best = null, top = 0;
    all.forEach(function (t) { have[t.ch] = 1; });
    g.dict.common.forEach(function (w) {
      if (w.length > longest || (rnd && rnd() > sharp)) return;
      for (var i = 0; i < w.length; i++) if (!have[w[i]] && !(w[i] === 'u' && w[i - 1] === 'q')) return;
      var l = pick(all, w); if (!l) return;
      var v = points(g, l, true); l.forEach(function (t) { if (t.wet === 1) v += 3000; else if (t.wet) v += 260 / t.wet; });
      if (v > top) { top = v; best = l; }
    });
    return best;
  }

  var api = { W: W, H: H, TOWERS: TOWERS, CRABS: CRABS, WORTH: WORTH, rng: rng, dictionary: dictionary, tide: tide, newGame: newGame, tiles: tiles, where: where, text: text, points: points, play: play, dig: dig, pick: pick, find: find };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(window);
/* Shore Thing: how everything looks. Pictures are drawn once in code and copied from then on. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, R = A.R, rnd = A.rnd, lin = A.lin, both = A.both;
  // Morning, golden hour, dusk, night: sky from top to bottom, lagoon far and near, volcano, jungle from back to front, sand from top to bottom, veil over it all
  var DAY = [
    { sky: ['#f7759f', '#ffa9a0', '#ffe6bd'], sea: ['#1fb5a8', '#5fe0c8'], rock: ['#a8547e', '#7a3a68'], leaf: ['#2f9a78', '#1f7f60', '#14604a'], sand: ['#fff3e2', '#f8dcc8'], veil: null, sun: '#fff8d8', cloud: '#ffd9dc' },
    { sky: ['#ef6a4a', '#ffab5a', '#ffe9a8'], sea: ['#2a9f92', '#7fd8a8'], rock: ['#8f4350', '#64303f'], leaf: ['#4a9058', '#2f7448', '#1d5638'], sand: ['#ffe6bd', '#f5c795'], veil: 'rgba(255,130,50,.08)', sun: '#fff3b8', cloud: '#ffd2a0' },
    { sky: ['#3d2a7a', '#a34a98', '#ff9a90'], sea: ['#3a5a9a', '#6f8ad0'], rock: ['#5a3470', '#3f2456'], leaf: ['#3a6470', '#2a4c60', '#1c364c'], sand: ['#e8b9b4', '#c79298'], veil: 'rgba(90,50,150,.18)', sun: '#ffd9a0', cloud: '#d98ab4' },
    { sky: ['#0a1238', '#17306a', '#2f6a94'], sea: ['#164a72', '#2a7a98'], rock: ['#26284f', '#181a38'], leaf: ['#1d4a56', '#153846', '#0d2634'], sand: ['#8fa3bf', '#6c82a6'], veil: 'rgba(10,26,80,.32)', sun: '#f4f6ff', cloud: '#3f5a8f' }
  ];

  // soft light in one colour, 'r,g,b'
  function glow(size, rgb, a) { return K.pic('glow' + rgb + a + Math.round(size), size, size, function (c) { var h = size / 2, g = c.createRadialGradient(h, h, 0, h, h, h); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }); }
  function palm(c, x, y, k, lean) {
    c.save(); c.translate(x, y); c.scale(k, k);
    P(c, 'M-6 0 Q' + (lean * 0.2 - 4) + ' -60 ' + (lean - 3) + ' -118 L' + (lean + 5) + ' -118 Q' + (lean * 0.3 + 10) + ' -60 9 0Z', lin(c, -118, 0, '#c08a54', '#8f5f36'));
    for (var i = 1; i < 9; i++) P(c, 'M' + (lean * Math.pow(i / 9, 1.7) - 5) + ' ' + (-13 * i) + ' q6 4 11 0', null, 'rgba(80,45,20,.4)', 2);
    c.translate(lean, -118);
    [[-74, 26, '#2f8f5f'], [74, 26, '#2f8f5f'], [-60, -26, '#3ba86c'], [60, -26, '#3ba86c'], [-24, -52, '#4cc07c'], [28, -52, '#4cc07c'], [-46, 52, '#287a52'], [46, 52, '#287a52']].forEach(function (l) {
      P(c, 'M0 0 Q' + l[0] * 0.5 + ' ' + (l[1] - 30) + ' ' + l[0] + ' ' + l[1] + ' Q' + l[0] * 0.45 + ' ' + (l[1] * 0.5 - 4) + ' 0 6Z', l[2]); P(c, 'M0 0 Q' + l[0] * 0.5 + ' ' + (l[1] - 24) + ' ' + l[0] * 0.92 + ' ' + l[1] * 0.95, null, 'rgba(255,255,255,.28)', 2);
    });
    D(c, -7, 6, 7, '#7a4a28'); D(c, 7, 8, 7, '#8f5a32'); D(c, 0, 12, 7, '#6b3f22'); c.restore();
  }
  function cloud(c, x, y, k, color) { [[0, 0, 26], [24, 6, 20], [-26, 7, 19], [46, 13, 13], [-47, 13, 12]].forEach(function (b) { D(c, x + b[0] * k, y + b[1] * k, b[2] * k, color); }); R(c, x - 58 * k, y + 10 * k, 116 * k, 17 * k, 8 * k, color); }
  function starfish(c, x, y, r, color, dark) { var d = ''; for (var i = 0; i < 10; i++) { var a = i * 0.6283 - 1.57, q = i % 2 ? r * 0.46 : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); } P(c, d + 'Z', color, color, r * 0.42); for (i = 0; i < 5; i++) { a = i * 1.2566 - 1.57; D(c, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.09, dark); } D(c, x, y, r * 0.12, dark); }
  function shell(c, x, y, r, color, rot) { c.save(); c.translate(x, y); c.rotate(rot); P(c, 'M0 ' + r * 0.7 + ' L' + -r + ' ' + -r * 0.2 + ' Q' + -r * 0.8 + ' ' + -r + ' 0 ' + -r + ' Q' + r * 0.8 + ' ' + -r + ' ' + r + ' ' + -r * 0.2 + 'Z', color, 'rgba(120,60,50,.25)', 1.5); for (var i = -2; i <= 2; i++) P(c, 'M0 ' + r * 0.6 + ' L' + i * r * 0.4 + ' ' + -r * 0.86, null, 'rgba(150,70,70,.3)', 1.6); c.restore(); }

  // A volcano with its foot in the middle at x, y; it glows at dusk and at night.
  function volcano(c, x, y, k, T, no) {
    c.save(); c.translate(x, y); c.scale(k, k);
    if (no > 1) c.drawImage(glow(180, '255,120,50', 0.75), -90, -205, 180, 180);
    P(c, 'M-190 6 Q-80 -30 -30 -118 Q0 -108 30 -118 Q78 -34 190 6Z', lin(c, -118, 6, T.rock[0], T.rock[1])); P(c, 'M30 -118 Q78 -34 190 6 H60 Q30 -40 8 -112Z', 'rgba(30,0,40,.16)');
    P(c, 'M-30 -118 Q0 -108 30 -118 Q0 -127 -30 -118Z', '#4a1f38'); P(c, 'M-22 -116 Q-26 -92 -34 -78 Q-22 -84 -16 -98 Q-12 -76 -20 -46 Q-2 -66 -1 -96 Q8 -84 9 -70 Q18 -88 18 -114 Q0 -108 -22 -116Z', no > 1 ? '#ff7a3a' : '#ff9a4e'); P(c, 'M-12 -112 Q-10 -90 -14 -70 Q-4 -86 -4 -111Z', '#ffd76a'); c.restore();
  }
  function fern(c, x, y, k, color, lean) { for (var i = -3; i <= 3; i++) { var X = x + (i * 15 + lean) * k, Y = y - (44 - Math.abs(i) * 9) * k; P(c, 'M' + (x - 3 * k) + ' ' + y + ' Q' + (x + i * 5 * k) + ' ' + (Y - 6 * k) + ' ' + X + ' ' + Y + ' Q' + (x + i * 12 * k) + ' ' + (Y + 22 * k) + ' ' + (x + 3 * k) + ' ' + y + 'Z', color); } }
  function hibiscus(c, x, y, r, color) { for (var i = 0; i < 5; i++) { var a = i * 1.2566 - 1.3; O(c, x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.55, r * 0.42, color, a); } D(c, x, y, r * 0.24, '#ffe07a'); P(c, 'M' + x + ' ' + y + ' l' + r * 0.5 + ' ' + -r * 0.6, null, '#ffe07a', 2.4); }
  function chest(c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); O(c, 0, 34, 56, 9, 'rgba(110,60,50,.22)'); P(c, 'M-44 -8 Q-44 -44 0 -44 Q44 -44 44 -8Z', '#8f4f2a'); O(c, 0, -8, 40, 10, '#ffd34a'); [-24, -8, 10, 26].forEach(function (q, i) { D(c, q, -12 - i % 2 * 5, 7, '#ffe58a'); }); R(c, -46, -6, 92, 40, 5, '#a8622f'); R(c, -46, -6, 92, 8, 3, '#e8b84e'); R(c, -34, -6, 8, 40, 0, '#e8b84e'); R(c, 26, -6, 8, 40, 0, '#e8b84e'); R(c, -9, 2, 18, 16, 4, '#ffd76a'); c.restore(); }
  function raft(c, x, y, k) { c.save(); c.translate(x, y); c.scale(k, k); O(c, 0, 12, 74, 10, 'rgba(255,255,255,.4)'); for (var i = 0; i < 4; i++) R(c, -60 + i * 3, -6 + i * 5, 120 - i * 2, 7, 3.5, i % 2 ? '#b9783f' : '#cf9150'); P(c, 'M-4 -4 V-92', null, '#8f5f36', 5); P(c, 'M2 -90 Q52 -62 46 -18 L2 -14Z', '#fff3e0'); P(c, 'M20 -76 Q42 -56 42 -38 L4 -34 V-56Z', '#ff6f7f'); c.restore(); }

  // The whole island in its lagoon. hz: where the sky ends.
  function scene(w, h, hz, no) {
    return K.pic('scene' + no, w, h, function (c) {
      var T = DAY[no], i, x, y, k, cx = w / 2, half = Math.min(w / 2, 330), low = hz + 34, wide = w > 900, side = wide ? Math.min(cx - 60, 460) : cx + 40;
      c.fillStyle = lin(c, 0, hz, T.sky[0], T.sky[1], T.sky[2]); c.fillRect(0, 0, w, hz + 2);
      if (no === 3) for (i = 0; i < 90; i++) { c.globalAlpha = 0.4 + rnd(i) * 0.6; D(c, rnd(i + 7) * w, rnd(i + 91) * hz * 0.8, 0.6 + rnd(i + 3) * 1.3, '#fff'); } c.globalAlpha = 1;
      var sx = cx + half * 0.44, sy = hz * [0.62, 0.6, 0.8, 0.34][no]; c.drawImage(glow(260, no === 3 ? '200,215,255' : '255,240,190', no === 3 ? 0.5 : 0.8), sx - 130, sy - 130, 260, 260); D(c, sx, sy, no === 3 ? 21 : 27, T.sun); if (no === 3) { D(c, sx - 7, sy - 5, 4.5, '#d5dcf2'); D(c, sx + 6, sy + 6, 3, '#d5dcf2'); }
      for (i = 0; i < Math.ceil(w / 230) + 1; i++) { c.globalAlpha = 0.75; cloud(c, i * 230 + rnd(i + 2) * 90 - 20, hz * (0.3 + rnd(i + 5) * 0.4), 0.4 + rnd(i) * 0.35, T.cloud); } c.globalAlpha = 1;
      // the lagoon all around, paler near the island
      c.fillStyle = lin(c, hz - 26, h, T.sea[0], T.sea[1], T.sea[0]); c.fillRect(0, hz - 26, w, h); for (i = 0; i < w * h / 9000; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.12 + rnd(i) * 0.3) + ')'; y = hz - 22 + Math.pow(rnd(i + 80), 1.6) * (h - hz); c.fillRect(rnd(i + 40) * w, y, 8 + rnd(i) * 26, 2); }
      volcano(c, cx - half * (wide ? 0.6 : 0.52), hz + 6, Math.min(1.5, hz * 0.0068) * (wide ? 1.2 : 0.95), T, no);
      // the island: pale shallows, foam, sand
      function shape(o) { return 'M' + (cx - side * 0.8 - o) + ' ' + (low + 8 - o * 0.4) + ' Q' + cx + ' ' + (low - 26 - o) + ' ' + (cx + side * 0.8 + o) + ' ' + (low + 8 - o * 0.4) + ' C' + (cx + side * 1.06 + o) + ' ' + (low + 40) + ' ' + (cx + side * 0.98 + o) + ' ' + (low + (h - low) * 0.4) + ' ' + (cx + side + o) + ' ' + h + ' H' + (cx - side - o) + ' C' + (cx - side * 1.02 - o) + ' ' + (low + (h - low) * 0.5) + ' ' + (cx - side * 1.08 - o) + ' ' + (low + 50) + ' ' + (cx - side * 0.8 - o) + ' ' + (low + 8 - o * 0.4) + 'Z'; }
      if (wide) { P(c, shape(62), 'rgba(255,255,255,.14)'); P(c, shape(34), 'rgba(255,255,255,.2)'); P(c, shape(8), '#fff'); }
      var g = c.createLinearGradient(0, low, 0, h); g.addColorStop(0, T.sand[0]); g.addColorStop(1, T.sand[1]); P(c, shape(0), g);
      c.save(); c.clip(new Path2D(shape(0)));
      for (i = 0; i < w * h / 900; i++) { x = rnd(i + 11) * w; y = low + 16 + rnd(i + 300) * (h - low); c.fillStyle = i % 3 ? 'rgba(170,90,80,.15)' : 'rgba(255,255,255,.5)'; c.fillRect(x, y, 1.6, 1.6); }
      for (i = 0; i < h / 46; i++) { y = low + 60 + i * 46; x = rnd(i + 5) * w; P(c, 'M' + (x - 60) + ' ' + y + ' q30 -9 60 0 t60 0', null, 'rgba(190,100,90,.12)', 4); } c.restore();
      // the jungle, three rows deep
      [[-24, 30, 0.92], [-6, 24, 0.98], [12, 17, 0.88]].forEach(function (row, n) {
        var span = side * row[2], step = row[1] * 1.05; for (i = 0; i <= span * 2 / step; i++) { x = cx - span + i * step; k = 1 - Math.pow(Math.abs(x - cx) / span, 4); D(c, x, low + row[0] + rnd(i + n * 31) * 9 + (1 - k) * 16 - 6, row[1] * (0.6 + 0.4 * k) * (0.85 + rnd(i + n * 17) * 0.3), T.leaf[n]); }
        for (i = 0; i <= span * 2 / 74; i++) { x = cx - span + 26 + i * 74 + rnd(i + n) * 24; if (x > cx + span) break; fern(c, x, low + row[0] + 14, 0.8 + rnd(i + n * 5) * 0.3, T.leaf[Math.max(0, n - (i + n) % 2)], (rnd(i + 3) - 0.5) * 20); }
      });
      P(c, 'M' + (cx - side * 0.88) + ' ' + (low + 24) + ' Q' + cx + ' ' + (low + 16) + ' ' + (cx + side * 0.88) + ' ' + (low + 24), null, 'rgba(120,50,70,.13)', 9);
      for (i = 0; i < side / 34; i++) { x = cx - side * 0.8 + i * 68 + rnd(i + 8) * 30; if (x < cx + side * 0.84) hibiscus(c, x, low + 10 + rnd(i + 2) * 8, 9, ['#ff5f8a', '#fff', '#ffb52e'][i % 3]); }
      palm(c, cx + half * 0.93, low + 44, Math.min(1.12, half / 190), -26); if (wide) { palm(c, cx - side * 0.78, low + 64, 1.3, 38); palm(c, cx + side * 0.84, low + 84, 1.4, -44); }
      // things washed ashore, clear of the letters
      if (wide) { chest(c, cx - 350, low + (h - low) * 0.42, 1.15); starfish(c, cx + 345, low + (h - low) * 0.5, 24, '#ff7f6a', '#d9503f'); shell(c, cx - 330, low + (h - low) * 0.7, 20, '#ffd0dc', -0.4); shell(c, cx + 380, low + (h - low) * 0.68, 22, '#ffe7c9', 0.5); if (cx - side > 110) { raft(c, cx - side - 100, low + (h - low) * 0.5, 0.85); [[0, 0, 26], [30, 8, 18], [-26, 10, 15]].forEach(function (o) { O(c, cx + side + 100 + o[0], low + (h - low) * 0.36 + o[1], o[2], o[2] * 0.72, T.rock[1]); O(c, cx + side + 96 + o[0], low + (h - low) * 0.36 + o[1] - 5, o[2] * 0.7, o[2] * 0.4, T.rock[0]); }); } }
      if (T.veil) { c.fillStyle = T.veil; c.fillRect(0, hz, w, h); }
    }, Math.min(2, Math.sqrt(2.6e6 / (w * h))));
  }

  // ---------- letters ----------
  var WOOD = [['#ffeecb', '#efcb8f', '#a8743c'], ['#ffe0c0', '#ecb585', '#a0623a'], ['#f4f0c4', '#d2d18a', '#858a42'], ['#ffe2d8', '#ebbbaa', '#a56c58']];
  // look: 'dry', 3+ (safe for now), 2, 1 (gone with the next wave)
  function tile(ch, look, pearl, hue, s) {
    return K.pic('t' + ch + look + (pearl ? 'p' : '') + (look === 'dry' ? hue : '') + '@' + Math.round(s), s * 1.2, s * 1.24, function (c) {
      var wet = look !== 'dry', k = s / 100, C = pearl && !wet ? ['#ffffff', '#e6dcff', '#9a86cf'] : wet ? { 1: ['#7fd4ff', '#1f78d6', '#123f8c'], 2: ['#a5ecf7', '#33a9dc', '#1a6aa6'] }[look] || ['#c9f7f4', '#5fd0d6', '#2b8fa5'] : WOOD[hue];
      c.scale(k, k); c.translate(60, 60);
      var body = 'M-28 -44 Q2 -49 30 -43 Q46 -39 45 -20 Q49 4 44 26 Q40 44 22 44 Q-6 48 -30 43 Q-46 40 -45 22 Q-49 -4 -44 -26 Q-42 -41 -28 -44Z';
      c.save(); c.translate(0, 9); P(c, body, 'rgba(110,65,20,.28)'); c.restore(); c.save(); c.translate(0, 5); P(c, body, C[2]); c.restore();
      P(c, body, lin(c, -46, 46, C[0], C[1])); P(c, 'M-32 -30 Q-20 -40 14 -38', null, 'rgba(255,255,255,.85)', 5);
      if (!wet && !pearl) { c.save(); c.clip(new Path2D(body)); P(c, 'M-48 -18 Q-10 -26 48 -16 M-48 8 Q0 0 48 10 M-48 30 Q-8 24 48 32', null, 'rgba(130,75,30,.2)', 2.6); c.restore(); D(c, -36, -34, 3, 'rgba(110,60,25,.45)'); D(c, -36, 34, 3, 'rgba(110,60,25,.45)'); }
      if (pearl) { P(c, 'M-36 24 Q-10 40 34 20', null, 'rgba(255,170,220,.5)', 6); P(c, 'M-38 12 Q-10 28 38 8', null, 'rgba(140,230,240,.5)', 6); }
      if (wet) { D(c, -31, 10, 4, 'rgba(255,255,255,.55)'); D(c, 34, -24, 5, 'rgba(255,255,255,.5)'); D(c, -27, 24, 2.6, 'rgba(255,255,255,.6)'); }
      var big = ch === 'q' ? 'Qu' : ch.toUpperCase(), size = ch === 'q' ? 46 : 60; c.font = '900 ' + size + 'px ' + A.FONT; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; var dark = wet && look < 3; if (dark) { c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = C[2]; c.strokeText(big, 0, 17); } c.fillStyle = dark ? '#fff' : wet || pearl ? '#23405c' : '#4a2413'; c.fillText(big, 0, 17);
      if (wet) for (var i = 0, n = Math.min(4, look); i < n; i++) drop(c, (i - (n - 1) / 2) * 17, 34, look === 1 ? 7.5 : 6, '#fff', C[2]);
      else { c.font = '800 17px ' + A.FONT; c.fillStyle = pearl ? 'rgba(35,64,92,.6)' : 'rgba(74,36,19,.7)'; c.fillText(root.Rules.WORTH[ch], 33, 36); }
      if (pearl) { D(c, 36, -36, 15, C[2]); D(c, 36, -37, 13, '#fff'); D(c, 38, -34, 9, '#efe3ff'); c.font = '900 14px ' + A.FONT; c.fillStyle = '#6a4fb0'; c.fillText('×2', 36, -32); }
    });
  }
  function drop(c, x, y, r, fill, rim) { P(c, 'M' + x + ' ' + (y - r * 1.5) + ' Q' + (x + r * 1.3) + ' ' + (y - r * 0.1) + ' ' + (x + r * 0.8) + ' ' + (y + r * 0.6) + ' Q' + x + ' ' + (y + r * 1.3) + ' ' + (x - r * 0.8) + ' ' + (y + r * 0.6) + ' Q' + (x - r * 1.3) + ' ' + (y - r * 0.1) + ' ' + x + ' ' + (y - r * 1.5) + 'Z', fill, rim, 2.4); }
  function hole(s) { return A.unit('hole', 120, 120, s, function (c) { P(c, 'M-28 -40 Q2 -45 30 -39 Q44 -35 43 -18 Q46 4 42 24 Q38 41 22 41 Q-6 44 -30 40 Q-44 37 -43 20 Q-46 -4 -42 -24 Q-40 -38 -28 -40Z', lin(c, -44, 44, 'rgba(130,60,50,.34)', 'rgba(160,85,70,.14)'), 'rgba(255,255,255,.35)', 3); }); }

  // ---------- the bamboo fort: n of its five towers stand ----------
  function fort(n, size) {
    return A.unit('fort' + n, 320, 210, size, function (c) {
      var B = ['#f6dc8a', '#d9ad4a', '#9c6f28'], order = [2, 1, 3, 0, 4], up = order.slice(0, n); c.translate(0, 84);
      O(c, 0, 6, 156, 15, 'rgba(120,50,60,.2)');
      function pole(x, y0, y1, w) { var g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, B[0]); g.addColorStop(0.5, B[1]); g.addColorStop(1, B[2]); R(c, x - w / 2, y0, w, y1 - y0, 2, g); for (var y = y0 + 12; y < y1 - 3; y += 17) { c.fillStyle = 'rgba(90,55,15,.55)'; c.fillRect(x - w / 2 - 0.6, y, w + 1.2, 1.8); } }
      function thatch(x, y, w, h) {      // a grass roof, its edge on y
        P(c, 'M' + (x - w * 0.5) + ' ' + y + ' Q' + (x - w * 0.16) + ' ' + (y - h * 0.5) + ' ' + x + ' ' + (y - h) + ' Q' + (x + w * 0.16) + ' ' + (y - h * 0.5) + ' ' + (x + w * 0.5) + ' ' + y + 'Z', lin(c, y - h, y, '#5fae5a', '#2f8a56')); P(c, 'M' + (x + w * 0.06) + ' ' + (y - h * 0.8) + ' Q' + (x + w * 0.2) + ' ' + (y - h * 0.4) + ' ' + (x + w * 0.5) + ' ' + y + ' H' + (x + w * 0.1) + 'Z', 'rgba(10,60,50,.22)');
        for (var i = 0; i < 9; i++) { var q = x - w * 0.47 + i * w * 0.1175; P(c, 'M' + (q - w * 0.07) + ' ' + (y - 3) + ' h' + w * 0.14 + ' l' + -w * 0.07 + ' 11Z', i % 2 ? '#2f8a56' : '#4aa35c'); } P(c, 'M' + (x - w * 0.12) + ' ' + (y - h * 0.45) + ' L' + (x - w * 0.27) + ' ' + (y - h * 0.14) + ' M' + x + ' ' + (y - h * 0.62) + ' L' + (x - w * 0.02) + ' ' + (y - h * 0.16), null, 'rgba(255,255,255,.3)', 2.4);
      }
      function tower(x, w, h, i, flag) {
        var k, l = x - w * 0.42, r = x + w * 0.42, half = h * 0.42;
        if (up.indexOf(i) < 0) { pole(l, -17, 4, 7); pole(r, -10, 4, 7); c.save(); c.translate(x, 1); c.rotate(-0.16); pole(0, -13, -6, w * 1.1); c.restore(); R(c, x - w * 0.5, -5, w, 7, 3, B[2]); P(c, 'M' + (x - 6) + ' -9 l24 -8', null, B[1], 5); return; }
        pole(l, -h, 4, 8); pole(r, -h, 4, 8); P(c, 'M' + l + ' ' + (-half + 4) + ' L' + r + ' 0 M' + r + ' ' + (-half + 4) + ' L' + l + ' 0', null, B[2], 3.6);
        for (k = 0; k < 5; k++) pole(l + (r - l) * k / 4, -h + 6, -half, (r - l) / 4 + 0.5); R(c, x - w * 0.62, -half - 3, w * 1.24, 8, 3, '#a8622f'); R(c, x - w * 0.3, -h * 0.84, w * 0.6, h * 0.24, 5, '#5a2f22'); P(c, 'M' + (x - w * 0.3) + ' ' + -h * 0.84 + ' h' + w * 0.6 + ' q-' + w * 0.3 + ' 9 -' + w * 0.6 + ' 0Z', flag);
        P(c, 'M' + x + ' ' + (-h - w * 0.6) + ' v-22', null, B[2], 3); P(c, 'M' + x + ' ' + (-h - w * 0.6 - 22) + ' l20 6 l-20 7Z', flag); thatch(x, -h + 5, w * 1.7, w * 0.78);
      }
      // a rope bridge along the ground floor
      for (var i = -12; i <= 12; i++) pole(i * 10, -24 + Math.abs(i % 2) * 2, 3, 7); R(c, -126, -17, 252, 5, 2, '#a8622f');
      tower(-122, 38, 62, 0, '#ffc93a'); tower(122, 38, 62, 4, '#7a5ae0'); tower(-66, 44, 90, 1, '#25b8c8'); tower(66, 44, 90, 3, '#ff8a3a'); tower(0, 58, 122, 2, '#ff4f7f');
      P(c, 'M-15 4 V-22 Q-15 -38 0 -38 Q15 -38 15 -22 V4Z', '#5a2f22'); [-94, 94].forEach(function (x, k) { hibiscus(c, x, -10, 11, k ? '#ff5f8a' : '#fff'); });
    });
  }
  // mood: 0 calm, 1 happy, 2 worried; step: legs
  function crab(size, mood, step) {
    return A.unit('crab' + mood + step, 130, 100, size, function (c) {
      var C = ['#ff8a66', '#ef5a44', '#b9372c']; c.translate(0, 14); O(c, 0, 30, 46, 7, 'rgba(120,60,20,.25)');
      both(function (s) { for (var i = 0; i < 3; i++) P(c, 'M' + s * 24 + ' ' + (10 + i * 5) + ' q' + s * (17 - i * 3) + ' ' + (-6 + (step + i) % 2 * 5) + ' ' + s * (22 - i * 5) + ' ' + (18 - i), null, C[2], 5); var up = mood === 1 ? -44 : mood === 2 ? -8 : -24; P(c, 'M' + s * 28 + ' 2 Q' + s * 48 + ' 4 ' + s * 47 + ' ' + (up + 10), null, C[1], 8); c.save(); c.translate(s * 47, up); c.scale(s, 1); P(c, 'M-9 8 Q-17 -14 2 -19 Q-3 -8 3 -4 Q8 -10 9 -17 Q20 -5 9 9 Q0 15 -9 8Z', C[0], C[2], 2); c.restore(); P(c, 'M' + s * 11 + ' -14 V-28', null, C[1], 5); });
      P(c, 'M-34 6 Q-34 -18 0 -19 Q34 -18 34 6 Q28 27 0 28 Q-28 27 -34 6Z', lin(c, -19, 28, C[0], C[1], C[2])); O(c, -12, -9, 11, 4, 'rgba(255,255,255,.35)', -0.3); both(function (s) { D(c, s * 11, -31, 9, '#fff'); D(c, s * 11 + (mood === 2 ? 0 : 1.5), -30, 4.4, '#2b2233'); D(c, s * 11 - 1, -32, 1.6, '#fff'); O(c, s * 21, 8, 5, 3.4, 'rgba(255,190,170,.7)'); });
      if (mood === 1) P(c, 'M-10 4 Q0 20 10 4Z', '#7a1f28'); else if (mood === 2) O(c, 0, 10, 5, 6, '#7a1f28'); else P(c, 'M-9 6 Q0 14 9 6', null, '#7a1f28', 3);
    });
  }
  function parrot(size, f, hue) {
    return A.unit('parrot' + f + hue, 100, 80, size, function (c) {
      var C = [['#ff4a4a', '#c92a3e', '#ffd23f', '#2f8fe0'], ['#35c46a', '#1f9150', '#ffe05a', '#ff5a5a'], ['#2f9ae8', '#1f6fc0', '#ffd23f', '#ffb02e']][hue], y = f ? 26 : -30;
      P(c, 'M-14 4 L-46 12 L-38 4 L-47 0 L-14 -4Z', C[3]); P(c, 'M4 -4 Q-6 ' + y * 0.7 + ' -26 ' + y + ' Q-22 ' + y * 0.4 + ' -14 2Z', C[1]); O(c, 0, 0, 20, 10, C[0], -0.12); D(c, 18, -7, 10, C[0]); O(c, 21, -6, 6, 5, '#fff6e8'); D(c, 21, -8, 2.3, '#2b2233'); P(c, 'M26 -11 Q38 -8 30 3 Q28 -3 24 -3Z', '#3a2b3a');
      P(c, 'M6 -2 Q8 ' + y * 0.8 + ' -10 ' + y * 1.1 + ' Q-14 ' + y * 0.4 + ' -10 3Z', C[2]); P(c, 'M6 -2 Q6 ' + y * 0.5 + ' -6 ' + y * 0.66 + ' Q-10 ' + y * 0.2 + ' -8 3Z', C[0]);
    });
  }
  function fish(size, color) { return A.unit('fish' + color, 80, 40, size, function (c) { P(c, 'M-34 -10 L-16 0 L-34 11 Q-29 0 -34 -10Z', color); O(c, 4, 0, 24, 9, color); }); }

  root.Draw = { glow: glow, scene: scene, tile: tile, hole: hole, fort: fort, crab: crab, parrot: parrot, fish: fish };
})(window);
return window.Draw;
},
dice: function (window) {
/* Paradice: the rules, no page. Ten empty plots on a floating island, five dice, up to three rolls a day.
 * Every day one plot is built: each plot wants its own kind of roll. What is built next to finished plots is worth a
 * quarter more for each of them. A roll that does not fit brings a goat: no points, and no help to its neighbours.
 * The dice of a round come from its seed (day, throw, die), so two players with one seed have the same luck. */
(function (root) {
  'use strict';
  var DAYS = 10, THROWS = 3, WISHES = 3, WISH = 10;
  // Plots in rows of 3, 4 and 3; x and y in steps between plots.
  var SPOTS = [[-1, 0], [0, 0], [1, 0], [-1.5, 1], [-0.5, 1], [0.5, 1], [1.5, 1], [-1, 2], [0, 2], [1, 2]].map(function (p) { return { x: p[0], y: p[1] }; });
  var NEXT = SPOTS.map(function (a, i) { return SPOTS.map(function (b, j) { return j; }).filter(function (j) { var b = SPOTS[j]; return j !== i && Math.abs(a.y - b.y) <= 1 && Math.abs(a.x - b.x) <= (a.y === b.y ? 1 : 0.5); }); });
  var KINDS = {
    any: { name: 'Any dice', build: 'Flower garden' }, low: { name: '10 or less', build: 'Duck pond' }, high: { name: '22 or more', build: 'Star tower' }, pairs: { name: '2 pairs', build: 'Twin cottages' }, three: { name: '3 alike', build: 'Orchard' },
    four: { name: '4 alike', build: 'Windmill' }, full: { name: 'Full house', build: 'Grand house' }, run4: { name: '4 in a row', build: 'Stone bridge' }, run5: { name: '5 in a row', build: 'Rainbow falls' }, five: { name: '5 alike', build: 'Dragon castle' }
  };
  var LIST = Object.keys(KINDS);

  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function face(seed, day, n, die) { var r = rng((seed ^ (day * 7919 + n * 104729 + die * 1299709 + 17)) >>> 0); r(); return 1 + Math.floor(r() * 6); }

  // What five dice give on a plot of this kind, without neighbours.
  function value(kind, dice) {
    var n = [0, 0, 0, 0, 0, 0, 0], sum = 0, run = 0, best = 0, i, top, pairs = 0; dice.forEach(function (d) { n[d]++; sum += d; });
    for (i = 1; i <= 6; i++) { run = n[i] ? run + 1 : 0; best = Math.max(best, run); if (n[i] >= 2) pairs++; if (n[i] >= 4) pairs++; } top = Math.max.apply(null, n);
    if (kind === 'any') return sum;
    if (kind === 'low') return sum <= 10 ? 25 : 0;
    if (kind === 'high') return sum >= 22 ? 25 : 0;
    if (kind === 'pairs') return pairs >= 2 ? 20 : 0;
    if (kind === 'three') return top >= 3 ? 10 + sum : 0;
    if (kind === 'four') return top >= 4 ? 30 + sum : 0;
    if (kind === 'full') return (top === 3 && pairs >= 2) || top === 5 ? 35 : 0;
    if (kind === 'run4') return best >= 4 ? 30 : 0;
    if (kind === 'run5') return best >= 5 ? 45 : 0;
    return top === 5 ? 80 : 0;
  }

  function newGame(seed, players) {
    var r = rng(seed), kinds = LIST.slice(), i, j, t, g = { seed: seed, day: 1, turn: 0, players: [], over: false, throws: 0, dice: [] };
    for (i = kinds.length - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = kinds[i]; kinds[i] = kinds[j]; kinds[j] = t; }
    for (i = 0; i < (players || 1); i++) g.players.push({ score: 0, wishes: WISHES, goats: 0, most: 0, plots: kinds.map(function (k) { return { kind: k, built: false, goat: false, points: 0 }; }) });
    fresh(g); return g;
  }
  function me(g) { return g.players[g.turn]; }
  function fresh(g) { g.throws = 0; g.dice = [0, 1, 2, 3, 4].map(function () { return { v: 0, keep: false, n: 0 }; }); }
  // Throws the dice that are not kept. Returns which ones, or null.
  function roll(g) {
    if (g.over || g.throws >= THROWS) return null;
    var out = []; g.dice.forEach(function (d, i) { if (g.throws && d.keep) return; d.v = face(g.seed, g.day, g.throws + 1, i); d.keep = false; out.push(i); }); if (!out.length) return null;
    g.throws++; return out;
  }
  function keep(g, i) { if (!g.throws || g.over || g.throws >= THROWS) return false; g.dice[i].keep = !g.dice[i].keep; return true; }
  // A wish turns one die up by one (a six becomes a one).
  function wish(g, i) { var p = me(g); if (!g.throws || g.over || !p.wishes) return false; p.wishes--; g.dice[i].v = g.dice[i].v % 6 + 1; return true; }
  function helpers(p, i) { return NEXT[i].filter(function (j) { return p.plots[j].built; }).length; }
  function worth(p, i, dice) { return p.plots[i].built || p.plots[i].goat ? 0 : Math.round(value(p.plots[i].kind, dice) * (1 + 0.25 * helpers(p, i))); }
  function values(g) { return g.dice.map(function (d) { return d.v; }); }
  function build(g, i) {
    var p = me(g), q = p.plots[i]; if (!g.throws || g.over || q.built || q.goat) return null;
    var pts = worth(p, i, values(g)), e = { player: g.turn, plot: i, points: pts, helpers: helpers(p, i), kind: q.kind, day: g.day };
    q.points = pts; if (pts) q.built = true; else { q.goat = true; p.goats++; } p.score += pts; p.most = Math.max(p.most, pts);
    g.turn++; if (g.turn >= g.players.length) { g.turn = 0; g.day++; }
    if (g.day > DAYS) { g.over = true; g.turn = 0; g.day = DAYS; g.players.forEach(function (o) { o.bonus = o.wishes * WISH; o.score += o.bonus; }); } else fresh(g);
    return e;
  }

  // ---------- a player that thinks: the other islander, and the one that tests the balance ----------
  // All throws of five dice as sorted hands, and for each set of kept dice how likely every hand is.
  var hands = null, chance = {}, index = {};
  function prepare() {
    if (hands) return; hands = []; (function deal(l, from) { if (l.length === 5) { index[l.join('')] = hands.length; hands.push(l); return; } for (var i = from; i <= 6; i++) deal(l.concat(i), i); })([], 1);
  }
  function odds(kept) {
    var k = kept.join(''); if (chance[k]) return chance[k];
    var out = []; if (kept.length === 5) out = [[index[k], 1]]; else { var sum = {}; for (var v = 1; v <= 6; v++) odds(kept.concat(v).sort()).forEach(function (o) { sum[o[0]] = (sum[o[0]] || 0) + o[1] / 6; }); out = Object.keys(sum).map(function (i) { return [+i, sum[i]]; }); }
    return chance[k] = out;
  }
  var USUAL = { any: 21, low: 9, high: 12, pairs: 17, three: 20, four: 14, full: 15, run4: 20, run5: 14, five: 5 };       // about what a plot brings in the end
  function choice(p, dice) {
    var best = -1, top = -1e9, i; for (i = 0; i < p.plots.length; i++) { var q = p.plots[i]; if (q.built || q.goat) continue; var w = worth(p, i, dice), open = NEXT[i].filter(function (j) { return !p.plots[j].built && !p.plots[j].goat; }).length, v = w - USUAL[q.kind] * (1 + 0.25 * helpers(p, i)) * 0.9 + (w ? open * 3.2 : 0) - 0.35 * USUAL[q.kind] * open / 6; if (v > top) { top = v; best = i; } }
    return { plot: best, v: top };
  }
  function keeps(h) { var out = {}, m, l; for (m = 0; m < 32; m++) { l = h.filter(function (_, i) { return m >> i & 1; }); out[l.join('')] = l; } return Object.keys(out).map(function (k) { return out[k]; }); }
  function plan(p) {
    prepare(); var v0 = hands.map(function (h) { return choice(p, h).v; });
    function better(v) { var memo = {}; return hands.map(function (h) { var top = -1e9, best = null; keeps(h).forEach(function (l) { var k = l.join(''), e = memo[k]; if (e === undefined) { e = 0; odds(l).forEach(function (o) { e += o[1] * v[o[0]]; }); memo[k] = e; } if (e > top + 1e-9) { top = e; best = l; } }); return { v: top, keep: best }; }); }
    var one = better(v0), two = better(one.map(function (o) { return o.v; })); return { 1: two, 2: one };
  }
  // What to do now: { build: plot }, { wish: die } or { keep: [true, ...] } before the next throw.
  function think(g, sharp, rnd) {
    var p = me(g), d = values(g), h = d.slice().sort(), i; if (!g.plan || g.plan.day !== g.day || g.plan.turn !== g.turn) g.plan = { day: g.day, turn: g.turn, p: plan(p) };
    var now = choice(p, d);
    if (g.throws >= THROWS) {
      if (p.wishes) { var up = -1, gain = 13; d.forEach(function (v, k) { var e = d.slice(); e[k] = v % 6 + 1; var b = choice(p, e).v - now.v; if (b > gain) { gain = b; up = k; } }); if (up >= 0) return { wish: up }; }
      return { build: now.plot };
    }
    var o = g.plan.p[g.throws][index[h.join('')]], l = o.keep.slice(); if (l.length === 5) return { build: now.plot };
    var mask = d.map(function (v) { var k = l.indexOf(v); if (k < 0) return false; l.splice(k, 1); return true; }); if (rnd && rnd() > sharp) { i = Math.floor(rnd() * 5); mask[i] = !mask[i]; if (mask.every(Boolean)) mask[i] = false; }
    return { keep: mask };
  }

  var api = { DAYS: DAYS, THROWS: THROWS, WISHES: WISHES, WISH: WISH, SPOTS: SPOTS, NEXT: NEXT, KINDS: KINDS, LIST: LIST, rng: rng, face: face, value: value, newGame: newGame, me: me, roll: roll, keep: keep, wish: wish, helpers: helpers, worth: worth, values: values, build: build, choice: choice, think: think };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(window);
/* Paradice: how everything looks. Pictures are drawn once in code and copied from then on. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, R = A.R, rnd = A.rnd, lin = A.lin, both = A.both, INK = '#3a2d56';
  // from the first morning to the last night: sky from top to bottom, clouds with their shade, light on the island
  var SKY = [
    { sky: ['#7fa8f0', '#f7b8d2', '#ffe6c4'], cloud: ['#fff5f2', '#f3c9d8'], veil: null },
    { sky: ['#3f8ff0', '#86c8fa', '#dff4ff'], cloud: ['#ffffff', '#cfe3f7'], veil: null },
    { sky: ['#5a7be0', '#ffb98a', '#ffe9b0'], cloud: ['#fff1dc', '#f5bf9c'], veil: 'rgba(255,150,70,.10)' },
    { sky: ['#3a2f86', '#a858a8', '#ff9f8a'], cloud: ['#f3c2d8', '#b57bb8'], veil: 'rgba(120,60,160,.18)' },
    { sky: ['#0f1240', '#2b2f7a', '#5a56a8'], cloud: ['#8f93d0', '#5a5ea8'], veil: 'rgba(24,22,90,.30)' }
  ];
  function glow(size, rgb, a) { return K.pic('glow' + rgb + a + Math.round(size), size, size, function (c) { var h = size / 2, g = c.createRadialGradient(h, h, 0, h, h, h); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }); }
  function sky(w, h, no) {
    return K.pic('sky' + no, w, h, function (c) {
      var S = SKY[no], i, x = w * 0.5 + Math.min(w * 0.33, 330) * [-1, 0.9, 1, 1, 0.8][no], y = h * [0.34, 0.13, 0.3, 0.42, 0.15][no]; c.fillStyle = lin(c, 0, h, S.sky[0], S.sky[1], S.sky[2]); c.fillRect(0, 0, w, h);
      if (no > 2) for (i = 0; i < 150; i++) { c.globalAlpha = (no === 4 ? 0.9 : 0.5) * (0.3 + rnd(i) * 0.7); D(c, rnd(i + 5) * w, rnd(i + 77) * h * (no === 4 ? 0.95 : 0.45), 0.6 + rnd(i + 9) * 1.5, '#fff'); } c.globalAlpha = 1;
      c.drawImage(glow(360, no === 4 ? '190,200,255' : '255,240,190', no === 4 ? 0.4 : 0.8), x - 180, y - 180, 360, 360); D(c, x, y, no === 4 ? 27 : 31, no === 4 ? '#f6f4ff' : '#fffbe2'); if (no === 4) { D(c, x - 8, y - 6, 5, '#d8d8f0'); D(c, x + 8, y + 7, 3.6, '#d8d8f0'); }
    }, Math.min(1.5, Math.sqrt(2.2e6 / (w * h))));
  }
  function cloud(size, no, form) { return A.unit('cloud' + no + form, 220, 110, size, function (c) { var S = SKY[no].cloud, b = form ? [[-62, 14, 28], [-26, -6, 38], [20, -14, 44], [62, 10, 30]] : [[-70, 16, 24], [-38, -4, 34], [6, -2, 40], [44, 6, 32], [76, 18, 20]]; b.forEach(function (o) { D(c, o[0], o[1] + 5, o[2], S[1]); }); R(c, -92, 14, 184, 31, 15, S[1]); b.forEach(function (o) { D(c, o[0] - 2, o[1] - 2, o[2] * 0.95, S[0]); }); R(c, -90, 10, 178, 27, 13, S[0]); }); }
  // the soft bank of cloud the dice lie on
  function bank(w, h, no) { return K.pic('bank' + no, w, h, function (c) { var S = SKY[no].cloud, i, n = Math.ceil(w / 34) + 1; for (i = 0; i < n; i++) D(c, i * 34 + rnd(i) * 12, 44 + rnd(i + 4) * 16, 32 + rnd(i + 8) * 14, S[1]); for (i = 0; i < n; i++) D(c, i * 34 + rnd(i + 30) * 14, 54 + rnd(i + 14) * 14, 32 + rnd(i + 18) * 12, S[0]); c.fillStyle = S[0]; c.fillRect(0, 62, w, h); }); }

  // ---------- the island, 100 to the step between plots, v * 100 between rows; 0, 0 is the middle plot row ----------
  function island(p, no, v) {
    return A.unit('island' + no + '|' + v, 520, 570, p, function (c) {
      c.translate(0, -60); var i, x, y, k = v / 0.74; c.save(); c.translate(0, (k - 1) * 96);
      // rock
      P(c, 'M-222 10 Q-214 62 -168 88 Q-160 138 -112 150 Q-92 214 -44 220 Q-18 282 14 226 Q62 222 82 160 Q138 148 158 96 Q212 66 222 10Z', lin(c, 10, 270, '#a9775a', '#8a5c58', '#5d4263')); P(c, 'M-168 88 Q-120 100 -96 78 Q-100 130 -112 150 Q-158 136 -168 88Z M82 160 Q60 120 92 92 Q130 96 158 96 Q138 148 82 160Z M-44 220 Q-52 170 -20 150 Q10 176 14 226 Q-18 282 -44 220Z', 'rgba(60,30,70,.22)'); P(c, 'M-60 100 Q-30 128 6 112 Q-8 158 -46 168 Q-70 140 -60 100Z M110 60 Q150 74 176 58 Q172 80 142 92 Q118 88 110 60Z', 'rgba(255,220,180,.16)');
      for (i = 0; i < 9; i++) { x = -180 + i * 45; y = 80 + 60 * (1 - Math.abs(x) / 230); P(c, 'M' + x + ' ' + (y - 24) + ' q' + (rnd(i) * 14 - 7) + ' 18 ' + (rnd(i + 3) * 12 - 6) + ' ' + (30 + rnd(i + 6) * 26), null, '#6f9a55', 3); }
      c.restore();
      // grass with a hanging edge
      var top = 'M-226 0 Q-226 -84 -150 -108 Q-90 -132 0 -128 Q92 -132 152 -108 Q226 -84 226 0 Q222 70 160 96 Q90 122 0 120 Q-92 122 -160 96 Q-222 70 -226 0Z';
      c.save(); c.scale(1, k); c.save(); c.translate(0, 13); P(c, top, '#4f9a55'); c.restore(); for (i = 0; i < 25; i++) { var a = 0.12 + i * 0.121; x = Math.cos(a) * 220; y = 12 + Math.sin(a) * 112; O(c, x, y, 13, 13 + rnd(i) * 9, i % 2 ? '#4f9a55' : '#58a85c'); }
      P(c, top, lin(c, -128, 120, '#a8e07f', '#84cc6c', '#6dbb63')); c.save(); c.clip(new Path2D(top)); for (i = 0; i < 26; i++) O(c, (rnd(i) - 0.5) * 420, (rnd(i + 40) - 0.5) * 220, 20 + rnd(i + 3) * 30, 9 + rnd(i + 8) * 9, i % 2 ? 'rgba(255,255,190,.12)' : 'rgba(40,120,70,.09)');
      // paths between all plots
      var S = root.Rules.SPOTS; c.lineCap = 'round'; [['#d9b983', 17], ['#f0d9a6', 11]].forEach(function (q) { c.strokeStyle = q[0]; c.lineWidth = q[1]; root.Rules.NEXT.forEach(function (l, i) { l.forEach(function (j) { if (j > i) { c.beginPath(); c.moveTo(S[i].x * 100, (S[i].y - 1) * 74 + 6); c.lineTo(S[j].x * 100, (S[j].y - 1) * 74 + 6); c.stroke(); } }); }); }); c.scale(1, 1 / k);
      for (i = 0; i < 46; i++) { x = (rnd(i + 11) - 0.5) * 430; y = (rnd(i + 71) - 0.5) * 226; if (Math.pow(x / 214, 2) + Math.pow(y / 112, 2) > 1) continue; y *= k; if (S.some(function (s) { return Math.abs(s.x * 100 - x) < 44 && Math.abs((s.y - 1) * v * 100 + 4 - y) < 26; })) continue; if (i % 3) P(c, 'M' + (x - 4) + ' ' + (y - 6) + ' L' + x + ' ' + y + ' L' + (x + 3) + ' ' + (y - 8), null, '#4f9a55', 2); else { both(function (k) { D(c, x + k * 3, y, 2.6, ['#fff', '#ffb3d0', '#ffe27a'][i % 9 / 3]); }); D(c, x, y - 3, 2.6, ['#fff', '#ffb3d0', '#ffe27a'][i % 9 / 3]); D(c, x, y, 1.8, '#ffb52e'); } } c.restore(); c.restore();
      if (SKY[no].veil) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = SKY[no].veil; c.fillRect(-300, -300, 600, 700); }
    });
  }
  function plot(p, look) { return A.unit('plot' + look, 100, 66, p, function (c) { O(c, 0, 4, 42, 25, 'rgba(70,50,20,.22)'); O(c, 0, 1, 41, 24, look === 'on' ? '#fff2b8' : '#e3c48c'); O(c, 0, 2, 36, 20, look === 'on' ? '#ffe07a' : '#cfa96c'); for (var i = 0; i < 12; i++) O(c, Math.cos(i * 0.5236) * 39, 1 + Math.sin(i * 0.5236) * 22, 6, 4.4, look === 'on' ? '#fffbe6' : i % 2 ? '#f3ead8' : '#dccfba'); }); }

  // ---------- what the dice build. Feet at 0, 0, about 96 wide ----------
  function roof(c, x, y, w, h, color, dark) { P(c, 'M' + (x - w / 2) + ' ' + y + ' L' + x + ' ' + (y - h) + ' L' + (x + w / 2) + ' ' + y + 'Z', lin(c, y - h, y, color, dark), dark, 2); }
  function pane(c, x, y, w, h) { R(c, x - w / 2 - 1.5, y - 1.5, w + 3, h + 3, 3, '#8a5a3a'); R(c, x - w / 2, y, w, h, 2, '#ffe89a'); P(c, 'M' + x + ' ' + y + ' v' + h, null, '#8a5a3a', 1.4); }
  function tree(c, x, y, k, a, b, dot) { c.save(); c.translate(x, y); c.scale(k, k); O(c, 0, 1, 17, 6, 'rgba(40,80,40,.28)'); P(c, 'M-4 0 L-3 -22 H3 L4 0Z', '#8f5f3a'); D(c, -10, -28, 14, b); D(c, 11, -28, 13, b); D(c, 0, -38, 17, b); D(c, -11, -31, 11, a); D(c, 8, -32, 11, a); D(c, -2, -42, 14, a); if (dot) [[-13, -26], [4, -30], [13, -24], [-3, -44], [8, -40]].forEach(function (d) { D(c, d[0], d[1], 3.6, dot); D(c, d[0] - 1, d[1] - 1, 1.2, '#fff'); }); c.restore(); }
  var MADE = {
    any: function (c) { P(c, 'M-40 -2 V-15 M-24 3 V-11 M-8 6 V-9 M8 6 V-9 M24 3 V-11 M40 -2 V-15 M-42 -9 L-24 -5 L-8 -2 H8 L24 -5 L42 -9', null, '#fff', 4); for (var i = 0; i < 15; i++) { var x = (i % 5 - 2) * 15 + (Math.floor(i / 5) % 2) * 6 - 3, y = -28 + Math.floor(i / 5) * 9, k = ['#ff6fa5', '#ffcf4a', '#a874f0', '#ff8a5c', '#5fb8f0'][(i * 3) % 5]; P(c, 'M' + x + ' ' + (y + 12) + ' V' + y, null, '#3f8f4f', 2.4); for (var j = 0; j < 5; j++) D(c, x + Math.cos(j * 1.257) * 4.4, y + Math.sin(j * 1.257) * 4.4, 3.7, k); D(c, x, y, 2.8, '#fff3b0'); } P(c, 'M-30 -30 Q-28 -66 0 -66 Q28 -66 30 -30', null, '#fff', 5); for (i = 0; i < 9; i++) { var a = 3.3 + i * 0.35; D(c, Math.cos(a) * 30, -36 + Math.sin(a) * 30, 5, ['#ff9ec4', '#ff6fa5', '#fff'][i % 3]); } },
    low: function (c) { O(c, 0, -4, 44, 24, '#e9d3a0'); O(c, 0, -5, 39, 20, '#3fa6d8'); O(c, -3, -8, 34, 14, '#6fcbee'); P(c, 'M-22 -10 h13 M4 -2 h16 M10 -15 h9', null, 'rgba(255,255,255,.8)', 2.4); [[-4, -10, 1], [17, -9, 0.72], [-22, -4, 0.62]].forEach(function (d) { c.save(); c.translate(d[0], d[1]); c.scale(d[2], d[2]); P(c, 'M-14 -2 Q-16 9 0 9 Q17 8 16 -5 Q9 2 -14 -2Z', '#fff'); D(c, -9, -10, 7.4, '#fff'); P(c, 'M-15 -11 l-8 3 l8 3Z', '#ff9a2e'); D(c, -11, -12, 1.6, INK); c.restore(); }); P(c, 'M31 -12 V-40 M37 -9 V-32 M-36 -14 V-34', null, '#4f9a55', 2.6); R(c, 28.5, -47, 5, 14, 2.5, '#8a5a3a'); R(c, 34.5, -38, 5, 12, 2.5, '#8a5a3a'); R(c, -38.5, -41, 5, 13, 2.5, '#8a5a3a'); O(c, 6, 6, 9, 4, '#5fb86a'); D(c, 7, 3, 3, '#ff9ec4'); },
    high: function (c) { O(c, 0, 0, 30, 11, 'rgba(40,60,60,.25)'); P(c, 'M-18 0 L-13 -62 H13 L18 0Z', lin(c, -62, 0, '#fff8ea', '#e6d3c4')); P(c, 'M3 -62 H13 L18 0 H6Z', 'rgba(90,50,110,.13)'); R(c, -19, -69, 38, 9, 4, '#8a6fd8'); P(c, 'M-17 -69 A17 17 0 0 1 17 -69Z', '#6fb8f0'); P(c, 'M-17 -69 A17 17 0 0 1 -4 -85.500 V-69Z', 'rgba(255,255,255,.35)'); P(c, 'M2 -76 L26 -94', null, '#4b3a7a', 11); P(c, 'M2 -76 L25 -93', null, '#ffcf4a', 6); P(c, 'M-6 0 V-13 Q0 -20 6 -13 V0Z', '#8a5a3a'); pane(c, 0, -46, 9, 12); [[-30, -74, 5], [-24, -96, 3.6], [34, -70, 4]].forEach(function (s) { P(c, 'M' + s[0] + ' ' + (s[1] - s[2] * 1.6) + ' L' + (s[0] + s[2] * 0.4) + ' ' + (s[1] - s[2] * 0.4) + ' L' + (s[0] + s[2] * 1.6) + ' ' + s[1] + ' L' + (s[0] + s[2] * 0.4) + ' ' + (s[1] + s[2] * 0.4) + ' L' + s[0] + ' ' + (s[1] + s[2] * 1.6) + ' L' + (s[0] - s[2] * 0.4) + ' ' + (s[1] + s[2] * 0.4) + ' L' + (s[0] - s[2] * 1.6) + ' ' + s[1] + ' L' + (s[0] - s[2] * 0.4) + ' ' + (s[1] - s[2] * 0.4) + 'Z', '#ffe27a'); }); },
    pairs: function (c) { [[-22, -6, '#ff7f7a', '#d9524e'], [21, 0, '#5fb8f0', '#2f86c4']].forEach(function (h) { var x = h[0], y = h[1]; O(c, x, y + 1, 25, 8, 'rgba(40,60,40,.25)'); R(c, x + 6, y - 53, 7, 16, 1, '#b98a6a'); R(c, x - 17, y - 26, 34, 27, 2, lin(c, y - 26, y, '#fffaf0', '#f0dfc6')); roof(c, x, y - 24, 46, 25, h[2], h[3]); R(c, x - 11, y - 15, 10, 16, 4, '#8a5a3a'); pane(c, x + 8, y - 17, 9, 9); }); P(c, 'M-22 -31 q-6 -6 0 -9 M21 -57', null, 'rgba(255,255,255,0)', 1); D(c, 0, 5, 5, '#5fb86a'); D(c, -42, -1, 6, '#5fb86a'); D(c, 43, 4, 6, '#5fb86a'); D(c, 0, 2, 2, '#ff9ec4'); D(c, 43, 1, 2, '#ffe27a'); },
    three: function (c) { tree(c, -26, -6, 1.02, '#8fd96f', '#5fb558', '#ff5a5a'); tree(c, 25, -8, 1.08, '#8fd96f', '#5fb558', '#ff5a5a'); tree(c, -1, 5, 1.22, '#a5e57f', '#6cc062', '#ff5a5a'); R(c, 24, -5, 17, 11, 2, '#c98d52'); [[28, -6], [34, -7], [38, -5]].forEach(function (a) { D(c, a[0], a[1], 3.6, '#ff5a5a'); }); P(c, 'M24 0 h17', null, '#9a6534', 1.6); },
    four: function (c) { O(c, 0, 0, 27, 9, 'rgba(40,60,40,.25)'); P(c, 'M-19 0 L-12 -52 H12 L19 0Z', lin(c, -52, 0, '#fffaf0', '#f0d9c0')); P(c, 'M4 -52 H12 L19 0 H7Z', 'rgba(120,70,60,.14)'); P(c, 'M-16 -50 Q0 -82 16 -50Z', '#ff8a5c', '#d9603a', 2); P(c, 'M-6 0 V-14 Q0 -21 6 -14 V0Z', '#8a5a3a'); pane(c, 0, -40, 8, 9); [[-32, 0], [31, 3]].forEach(function (w) { for (var i = -2; i <= 2; i++) { P(c, 'M' + (w[0] + i * 3.4) + ' ' + w[1] + ' v-13', null, '#d9a53a', 2); O(c, w[0] + i * 3.4, w[1] - 15, 2.2, 4.6, '#ffcf4a'); } }); },
    full: function (c) { O(c, 0, 1, 46, 12, 'rgba(40,60,40,.25)'); R(c, -41, -31, 27, 32, 2, lin(c, -31, 0, '#ffe9d6', '#efc9ae')); R(c, 14, -31, 27, 32, 2, lin(c, -31, 0, '#ffe9d6', '#e6bca2')); R(c, -18, -48, 36, 50, 2, lin(c, -48, 0, '#fff6ea', '#f5d9c2')); R(c, 24, -62, 8, 20, 1, '#b98a6a'); roof(c, -28, -29, 36, 20, '#a874f0', '#6a35c0'); roof(c, 28, -29, 36, 20, '#a874f0', '#6a35c0'); roof(c, 0, -45, 48, 29, '#b98af5', '#7a45d0'); D(c, 0, -57, 5, '#ffe89a'); pane(c, -8, -38, 9, 11); pane(c, 8, -38, 9, 11); pane(c, -29, -20, 10, 10); pane(c, 29, -20, 10, 10); P(c, 'M-7 2 V-14 Q0 -23 7 -14 V2Z', '#e05a7a', '#8a3a55', 2); D(c, 4, -7, 1.4, '#ffe27a'); [-20, -36, 20, 36].forEach(function (x, i) { D(c, x, 1, 5.5, '#5fb86a'); D(c, x + 2, -2, 1.8, i % 2 ? '#ff9ec4' : '#fff'); }); P(c, 'M0 -74 v-14 l13 4 l-13 5', '#ffcf4a', '#8a5a3a', 2); },
    run4: function (c) { P(c, 'M-46 -10 Q-16 -18 0 -3 Q14 12 46 6 L40 16 Q8 20 -8 7 Q-20 -4 -46 2Z', '#6fcbee'); P(c, 'M-36 -6 q12 -3 20 4 M6 8 q12 6 24 3', null, '#fff', 2.2); P(c, 'M-43 8 Q0 -62 43 0 L43 9 L30 11 Q22 -14 0 -16 Q-22 -14 -30 14 L-43 16Z', lin(c, -30, 14, '#e9e2ee', '#a89cba')); P(c, 'M-42 2 Q0 -58 42 -7', null, '#fffaf5', 6); [[-30, -9, 9], [-16, -20, 8], [0, -25, 9], [16, -22, 8], [30, -13, 9]].forEach(function (s, i) { P(c, 'M' + s[0] + ' ' + s[1] + ' l' + (i - 2) * 1.6 + ' ' + s[2], null, 'rgba(90,75,120,.4)', 2); }); both(function (s) { P(c, 'M' + s * 38 + ' ' + (s < 0 ? 2 : -5) + ' v-18', null, '#6a5a80', 3); D(c, s * 38, s < 0 ? -20 : -27, 5, '#ffe27a'); }); },
    run5: function (c) { ['#ff7f8f', '#ffc04a', '#fff07a', '#8fe08a', '#7fc4ff', '#b99af5'].forEach(function (k, i) { c.strokeStyle = k; c.lineWidth = 5.4; c.beginPath(); c.arc(0, -8, 47 - i * 5, 3.24, 6.18); c.stroke(); }); O(c, 0, 0, 42, 13, '#e9d3a0'); O(c, 0, -1, 37, 10, '#4fb4e0'); P(c, 'M-21 -2 Q-26 -34 -10 -42 Q0 -48 11 -42 Q26 -34 21 -2Z', lin(c, -44, 0, '#c9bdd8', '#8f7fa8')); P(c, 'M-10 -41 Q0 -46 10 -41 L12 1 H-12Z', lin(c, -44, 2, '#e4fbff', '#8fe0fa')); P(c, 'M-5 -40 V-4 M2 -41 V-2 M7 -38 V-8', null, '#fff', 2.4); [-13, -5, 4, 12].forEach(function (x, i) { D(c, x, 0 + (i % 2) * 2, 5.4, '#fff'); }); D(c, -22, -28, 7, '#6cc062'); D(c, 20, -34, 6, '#6cc062'); },
    five: function (c) { O(c, 0, 1, 47, 13, 'rgba(40,40,70,.28)'); R(c, -36, -34, 72, 36, 2, lin(c, -34, 0, '#ffd3e2', '#e79cc0')); for (var i = -3; i <= 3; i++) R(c, i * 11 - 4, -40, 8, 9, 1, '#ffd3e2'); [[-37, 46, 18], [37, 46, 18], [0, 66, 23]].forEach(function (t) { R(c, t[0] - t[2] / 2, -t[1], t[2], t[1] + 2, 2, lin(c, -t[1], 0, '#ffe6ee', '#efaccb')); P(c, 'M' + (t[0] + t[2] * 0.15) + ' ' + -t[1] + ' h' + t[2] * 0.35 + ' v' + (t[1] + 1) + ' h' + -t[2] * 0.35 + 'Z', 'rgba(140,50,120,.13)'); roof(c, t[0], -t[1] + 2, t[2] + 11, 28, '#ffd24a', '#e8930f'); P(c, 'M' + t[0] + ' ' + (-t[1] - 26) + ' v-11 l11 4 l-11 4', '#ff5a7e', '#8a3a6a', 1.8); pane(c, t[0], -t[1] + 11, 7, 10); }); P(c, 'M-9 2 V-16 Q0 -27 9 -16 V2Z', '#8a4a6a'); P(c, 'M-4 2 V-20 M0 2 V-22 M4 2 V-20', null, 'rgba(50,10,40,.4)', 1.4); }
  };
  function made(kind, p, no) { return A.unit('made' + kind + (no === undefined ? '' : no), 124, 150, p, function (c) { c.translate(0, 46); MADE[kind](c); if (no !== undefined && SKY[no].veil) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = SKY[no].veil; c.fillRect(-100, -200, 200, 300); if (no > 2) { c.globalCompositeOperation = 'source-over'; } } }); }
  function ghost(kind, p) { return A.unit('ghost' + kind, 124, 150, p, function (c) { c.translate(0, 46); MADE[kind](c); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,248,228,.86)'; c.fillRect(-100, -200, 200, 300); }); }
  function sails(p) { return A.unit('sails', 90, 90, p, function (c) { for (var i = 0; i < 4; i++) { c.save(); c.rotate(i * 1.5708); P(c, 'M0 0 V-40', null, '#8a5a3a', 3); R(c, 1, -39, 11, 29, 1, '#fff'); P(c, 'M1 -30 h11 M1 -20 h11 M6.500 -39 v29', null, 'rgba(138,90,58,.5)', 1.2); c.restore(); } D(c, 0, 0, 4.5, '#ffcf4a'); }); }
  function goat(p, f) {
    return A.unit('goat' + f, 90, 90, p, function (c) {
      c.translate(0, 18); O(c, 0, 13, 24, 6, 'rgba(40,60,40,.25)'); P(c, 'M-15 0 V13 M-7 2 V13 M7 2 V13 M14 0 V13', null, '#e6dccf', 4.6); P(c, 'M-15 11 v3 M-7 11 v3 M7 11 v3 M14 11 v3', null, '#5a4a62', 5); O(c, -1, -5, 21, 12.5, '#fffaf2'); D(c, -20, -11, 5, '#fffaf2'); D(c, -10, -13, 6, '#fffaf2'); D(c, 0, -15, 6, '#fffaf2');
      c.save(); c.translate(17, f ? -12 : -18); c.rotate(f ? 0.5 : 0); P(c, 'M-4 -9 Q-10 -24 -17 -20 M3 -10 Q2 -26 -6 -26', null, '#b99a72', 4.4); O(c, -9, -3, 7, 3.6, '#e6dccf', 0.4); O(c, 2, 0, 10, 9, '#fffaf2'); O(c, 9, 4, 6.5, 5, '#ffd9cf'); D(c, 3, -2, 2.1, INK); D(c, 11, 3, 1, '#a8655a'); P(c, 'M4 9 Q5 17 1 19 Q-1 13 0 8Z', '#e6dccf'); P(c, 'M13 7 q5 2 8 -1', null, '#5fb86a', 2.6); D(c, 21, 5, 2.6, '#ff9ec4'); c.restore();
    });
  }
  function dragon(p, f) {
    return A.unit('dragon' + f, 130, 90, p, function (c) {
      var y = f ? 12 : -30; P(c, 'M-4 -4 Q-20 ' + y + ' -40 ' + (y - 4) + ' Q-30 ' + (y + 8) + ' -30 ' + (y / 2 + 6) + ' Q-20 ' + (y / 2 + 4) + ' -12 6Z', '#ffb14a', '#e8842e', 2); P(c, 'M-18 4 Q-44 8 -52 -4 Q-60 -14 -50 -18', null, '#5fcf8a', 9); P(c, 'M-56 -16 l3 -11 l8 8Z', '#ffb14a'); O(c, 0, 3, 24, 15, lin(c, -12, 18, '#7fe3a0', '#3fae74')); O(c, 3, 9, 16, 8, '#fff0b8'); P(c, 'M14 -2 Q26 -4 28 -16', null, '#5fcf8a', 13); O(c, 34, -21, 17, 13, lin(c, -34, -8, '#8fedae', '#4cbc80')); O(c, 45, -17, 9, 7, '#a5f0bd'); D(c, 34, -25, 5.6, '#fff'); D(c, 35.5, -24.500, 3.2, INK); D(c, 34.5, -26, 1.2, '#fff'); D(c, 50, -19, 1.4, '#2f8a5c'); P(c, 'M38 -12 q6 3 11 0', null, '#2f8a5c', 2); P(c, 'M24 -32 l-4 -11 l10 6Z M34 -34 l1 -10 l7 9Z', '#ffe27a'); O(c, 28, -15, 4, 2.6, 'rgba(255,130,150,.6)'); P(c, 'M-6 14 v8 M10 15 v8', null, '#3fae74', 6); P(c, 'M4 -8 Q0 ' + y + ' -18 ' + (y - 10) + ' Q-10 ' + (y + 8) + ' -8 ' + (y / 2 + 4) + ' Q-2 ' + (y / 2 + 6) + ' 10 0Z', '#ffd27a', '#e8842e', 2);
    });
  }

  // ---------- dice ----------
  var PIPS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]], TINT = ['#fff', '#ff5a7e', '#ff8a2e', '#2fae66', '#2f8fe0', '#8a4fe0', '#e0559f'];
  function body(c, held) { R(c, -42, -34, 84, 82, 22, 'rgba(50,30,90,.22)'); R(c, -42, -38, 84, 82, 22, held ? '#d9861c' : '#b9add6'); R(c, -42, -44, 84, 80, 21, held ? '#ffcf4a' : '#ffffff'); R(c, -36, -38, 72, 67, 17, lin(c, -38, 30, held ? '#fff6d2' : '#ffffff', held ? '#ffe9a0' : '#ebe5f7')); }
  function die(v, held, size) { return A.unit('die' + v + (held ? 'k' : ''), 100, 104, size, function (c) { body(c, held); PIPS[v].forEach(function (p) { D(c, p[0] * 19, p[1] * 18 - 4, v === 1 ? 12 : 8.4, TINT[v]); D(c, p[0] * 19 - 2.4, p[1] * 18 - 6.5, 2.4, 'rgba(255,255,255,.6)'); }); }); }
  function letter(ch, v, size) { return A.unit('dl' + ch + v, 100, 104, size, function (c) { body(c, false); c.font = '900 62px ' + A.FONT; c.textAlign = 'center'; c.fillStyle = TINT[v]; c.fillText(ch, 0, 18); }); }
  function tag(text, look, size) { size = Math.round(size * 2) / 2; return K.pic('tag' + text + look + size, size * (text.length * 0.56 + 0.8), size * 1.8, function (c) { var w = size * (text.length * 0.56 + 0.8); R(c, 1, 2, w - 2, size * 1.7 - 2, size * 0.8, look === 'gold' ? '#d9861c' : 'rgba(58,45,86,.28)'); R(c, 1, 0.5, w - 2, size * 1.55, size * 0.75, look === 'gold' ? '#ffcf4a' : look === 'dim' ? '#e9e2f2' : '#fff'); c.font = '800 ' + size + 'px ' + A.FONT; c.textAlign = 'center'; c.fillStyle = look === 'dim' ? '#8a80a0' : INK; c.fillText(text, w / 2, size * 1.13, w - size * 0.6); }, 2.5); }

  root.Draw = { SKY: SKY, sky: sky, cloud: cloud, bank: bank, island: island, plot: plot, made: made, ghost: ghost, sails: sails, goat: goat, dragon: dragon, die: die, letter: letter, tag: tag, glow: glow };
})(window);
return window.Draw;
},
bang: function (window) {
/* Little Big Bang: rules with no DOM (node littlebigbang/tests/rules.test.js).
 *
 * Everything falls towards the middle. Two of the same kind that touch become the next kind.
 * Two of the biggest make a black hole, which swallows the whole sky and starts a new, more valuable one
 * with a rule of its own (RULES). The biggest is Stripes in the first sky, Ember in the second, then the Sun.
 * Every planet does something to the others when it is made (power). People move in on Home, build for as
 * long as it is left alone, and send rockets with a comet. Merges fill a meter, which pays for one flick().
 * The game is over when something that has landed stays outside the ring. */
(function (root) {
  'use strict';
  var LIMIT = 4.7, START = 5.45, PULL = 15, GRACE = 3, STEP = 1 / 240, WAIT = 0.42;
  var KINDS = [
    { name: 'Pebble', r: 0.32 }, { name: 'Snowball', r: 0.43 }, { name: 'Moon', r: 0.56 }, { name: 'Rusty', r: 0.7 }, { name: 'Minty', r: 0.86 },
    { name: 'Home', r: 1.03 }, { name: 'Ringo', r: 1.22 }, { name: 'Stripes', r: 1.42 }, { name: 'Ember', r: 1.64 }, { name: 'Sun', r: 1.88 }
  ];
  var SUN = KINDS.length - 1, COMET = -1, DROPS = [0.3, 0.28, 0.2, 0.14, 0.08], COMET_EVERY = 25;
  var HOME = 5, RULES = ['spin', 'ice', 'beat', 'twins'], TURN = 0.3, BEAT = 1.7, TOWN = 4, CITY = 10, ROCKET = 8, SWIRL = 1.3;
  function top(g) { return Math.min(SUN, 6 + g.sky); }
  // The rules of a sky: none in the first, then one at a time, then two at once.
  function rules(sky) { return sky < 2 ? [] : sky < 6 ? [RULES[sky - 2]] : [RULES[(sky - 6) % 4], RULES[(sky - 5) % 4]]; }
  function has(g, rule) { return g.rules.indexOf(rule) >= 0; }

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function radius(kind) { return kind === COMET ? 0.42 : KINDS[kind].r; }
  function newGame(seed) {
    var g = { rand: rng(seed), t: 0, list: [], score: 0, sky: 1, merges: 0, chain: 0, lastMerge: -9, best: 0, ready: 0, over: false, hole: 0, events: [], next: 0, held: 0, drops: 0, id: 0, danger: 0, rules: [], flick: 0, swirl: null, calm: 0, tide: 0, magnet: 0 };
    g.held = draw(g); g.next = draw(g); return g;
  }
  function draw(g) {
    if (g.drops && g.drops % COMET_EVERY === 0) return COMET;
    var x = g.rand(), k = 0;
    while (k < DROPS.length - 1 && x >= DROPS[k]) x -= DROPS[k++];
    return Math.min(k, 1 + Math.floor(g.drops / 3), has(g, 'twins') ? 2 : 9);      // small ones first
  }
  function add(g, kind, x, y, vx, vy) {
    var b = { id: ++g.id, kind: kind, r: radius(kind), x: x, y: y, px: x, py: y, vx: vx || 0, vy: vy || 0, a: 0, age: 0, out: 0, landed: false, gone: false, ice: 0, life: 0, twin: null };
    g.list.push(b); return b;
  }
  // Let go of what you hold, from the direction `angle`.
  function drop(g, angle) {
    if (g.over || g.hole || g.t < g.ready) return null;
    var c = Math.cos(angle), s = Math.sin(angle), b = add(g, g.held, c * START, s * START, -c * 3, -s * 3);
    if (has(g, 'twins')) add(g, g.held, -c * START, -s * START, c * 3, s * 3);
    g.drops++; g.held = g.next; g.next = draw(g); g.ready = g.t + WAIT; live(g);
    return b;
  }
  // Life on Home is counted in drops, not seconds, so waiting gives nothing.
  function live(g) {
    g.list.forEach(function (b) {
      if (b.kind !== HOME || !b.landed) return;
      b.life++;
      if (b.life === TOWN || b.life === CITY) g.events.push({ type: 'build', x: b.x, y: b.y, stage: stage(b) });
      if (b.life >= CITY && (b.life - CITY) % ROCKET === 0) { g.next = COMET; g.events.push({ type: 'rocket', x: b.x, y: b.y }); }
    });
  }
  function stage(b) { return b.life >= CITY ? 3 : b.life >= TOWN ? 2 : 1; }

  // What a planet does when it is made.
  function power(g, n) {
    var e = { type: 'power', kind: n.kind, x: n.x, y: n.y, hits: [] }, near = g.list.filter(function (o) { return o !== n && !o.gone && gap(o, n) < 0.6; });
    function gap(a, b) { return Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)) - a.r - b.r; }
    function smallest(list, max) { return list.filter(function (o) { return o.kind >= 0 && o.kind <= max && o.landed; }).sort(function (a, b) { return a.kind - b.kind || gap(a, n) - gap(b, n); })[0]; }
    function hit(o) { e.hits.push({ x: o.x, y: o.y, kind: o.kind }); }
    function melt(o) { hit(o); o.gone = true; g.score += value(o.kind) * 2 * g.sky; }
    if (n.kind === 1) near.forEach(function (o) { o.ice = 4; hit(o); });                                 // Snowball: neighbours stand still, and are safe
    if (n.kind === 2) g.tide = 0.9;                                                                      // Moon: everything is drawn in
    if (n.kind === 3) near.forEach(function (o) { push(n, o, 3.2); });                                   // Rusty: bumps its neighbours away
    if (n.kind === 4) { var o = smallest(near, 3); if (o) { hit(o); o.kind++; } }                        // Minty: the smallest neighbour grows
    if (n.kind === 6) g.magnet = 2.4;                                                                    // Ringo: two of a kind are drawn together
    if (n.kind === 7) g.swirl = { w: n.id % 2 ? 2.6 : -2.6, t: 0, len: 0.9 };                            // Stripes: a storm stirs the pile
    if (n.kind === 8) { var m = smallest(near, 4) || smallest(g.list, 4); if (m) melt(m); }              // Ember: melts a small one
    if (n.kind === 9) g.list.forEach(function (q) { if (!q.gone && q.landed && (q.kind === 0 || q.kind === 1)) melt(q); });      // Sun: melts all the smallest
    g.events.push(e);
  }
  function push(from, o, v) { var dx = o.x - from.x, dy = o.y - from.y, d = Math.sqrt(dx * dx + dy * dy) || 1; o.vx += dx / d * v; o.vy += dy / d * v; }

  // One go at spinning the whole pile, when the meter is full. w: how hard and which way, -1 to 1.
  function flick(g, w) {
    if (g.flick < 1 || g.over || g.hole) return false;
    g.flick = 0; g.calm = SWIRL + 1.5; g.magnet = SWIRL + 1; w = Math.max(-1, Math.min(1, w)); g.swirl = { w: (w < 0 ? -1 : 1) * (3 + 3 * Math.abs(w)), t: 0, len: SWIRL, big: true };
    g.list.forEach(function (b) { b.ice = 0; b.out = 0; });
    return true;
  }
  function value(kind) { return (kind + 1) * (kind + 2) / 2; }

  function merge(g, a, b) {
    var kind = (a.kind === COMET ? b.kind : a.kind) + 1, x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, i, o;
    if (a.kind === COMET) { x = b.x; y = b.y; } else if (b.kind === COMET) { x = a.x; y = a.y; }
    a.gone = b.gone = true; g.merges++;
    g.chain = g.t - g.lastMerge < 0.9 ? g.chain + 1 : 1; g.lastMerge = g.t;
    if (kind > top(g)) { blackHole(g, x, y); return; }
    var n = add(g, kind, x, y, (a.vx + b.vx) / 2, (a.vy + b.vy) / 2);
    n.r = Math.max(a.r, b.r); n.landed = true; n.a = a.a; g.best = Math.max(g.best, kind);
    var lost = a.life + b.life, pts = (value(kind) * Math.min(g.chain, 8) + lost * 3) * g.sky; g.score += pts;
    if (g.flick < 1) { g.flick = Math.min(1, g.flick + (g.chain > 1 ? 0.035 * Math.min(g.chain, 5) : 0.014)); if (g.flick > 0.999) { g.flick = 1; g.events.push({ type: 'full' }); } }
    for (i = 0; i < g.list.length; i++) {        // a little push outwards, so piles settle
      o = g.list[i]; if (o === n || o.gone) continue;
      var dx = o.x - x, dy = o.y - y, d = Math.sqrt(dx * dx + dy * dy) || 1, reach = n.r + o.r + 0.8;
      if (d < reach) { var p = 2.2 * (1 - d / reach) + 0.4; if (has(g, 'ice')) p *= 1.6; o.vx += dx / d * p; o.vy += dy / d * p; }
    }
    g.events.push({ type: 'merge', kind: kind, x: x, y: y, points: pts, chain: g.chain, lost: lost });
    power(g, n);
  }
  function blackHole(g, x, y) {
    g.hole = 0.0001; g.hx = x; g.hy = y; g.score += 500 * g.sky;
    g.events.push({ type: 'hole', x: x, y: y, points: 500 * g.sky });
  }
  // How hard everything is pulled in just now.
  function pulling(g) {
    var p = PULL;
    if (has(g, 'beat')) p *= 0.4 + 2.7 * Math.exp(-(g.t % BEAT) / BEAT * 5);
    if (g.tide > 0) p *= 2.2;
    if (g.swirl) p *= g.swirl.big ? 1.5 : 1;
    return p;
  }
  function forces(g, dt) {
    var L = g.list, n = L.length, i, j, a, b, d, w = g.swirl;
    g.tide = Math.max(0, g.tide - dt); g.calm = Math.max(0, g.calm - dt); g.magnet = Math.max(0, g.magnet - dt);
    if (w) {          // the outside is dragged along faster than the inside, so the pile is mixed
      var s = 1 - w.t / w.len;
      for (i = 0; i < n; i++) {
        a = L[i]; if (!a.landed) continue;
        d = Math.sqrt(a.x * a.x + a.y * a.y) || 1; var tx = -a.y / d, ty = a.x / d, v = (w.w * d * (0.3 + 0.7 * d / LIMIT) - a.vx * tx - a.vy * ty) * Math.min(1, dt * 9) * s;
        a.vx += tx * v; a.vy += ty * v;
      }
      w.t += dt; if (w.t >= w.len) g.swirl = null;
    }
    for (i = 0; i < n; i++) {
      a = L[i]; a.ice = Math.max(0, a.ice - dt); a.twin = null;
      if (!g.magnet || a.kind < 0 || !a.landed) continue;
      var best = 25;
      for (j = 0; j < n; j++) { b = L[j]; if (b === a || b.kind !== a.kind || !b.landed) continue; d = (b.x - a.x) * (b.x - a.x) + (b.y - a.y) * (b.y - a.y); if (d < best) { best = d; a.twin = b; } }
      if (a.twin) push(a.twin, a, -30 * dt);
    }
  }
  function turnAll(g, w) {
    var c = Math.cos(w), s = Math.sin(w), i, a, x;
    for (i = 0; i < g.list.length; i++) { a = g.list[i]; x = a.x; a.x = x * c - a.y * s; a.y = x * s + a.y * c; x = a.vx; a.vx = x * c - a.vy * s; a.vy = x * s + a.vy * c; a.a += w; }
  }
  function sweep(g) { var k = 0; for (var i = 0; i < g.list.length; i++) if (!g.list[i].gone) g.list[k++] = g.list[i]; g.list.length = k; }

  function step(g, dt) {
    var L = g.list, i, j, a, b, d, dx, dy, n = L.length;
    g.t += dt;
    if (g.over) return;
    if (g.hole) { swallow(g, dt); return; }
    forces(g, dt); var strong = pulling(g), slip = has(g, 'ice');
    for (i = 0; i < n; i++) {
      a = L[i]; a.age += dt; a.px = a.x; a.py = a.y;
      var full = radius(a.kind); if (a.r < full) a.r = Math.min(full, a.r + dt * 3.2);
      d = Math.sqrt(a.x * a.x + a.y * a.y) || 1e-6;
      var pull = strong * Math.min(1, d / 0.7) * dt / d; a.vx -= a.x * pull; a.vy -= a.y * pull;
      a.x += a.vx * dt; a.y += a.vy * dt; a.touch = false;
    }
    for (var pass = 0; pass < 3; pass++) for (i = 0; i < n; i++) {
      a = L[i]; if (a.gone) continue;
      for (j = i + 1; j < n; j++) {
        b = L[j]; if (b.gone) continue;
        dx = b.x - a.x; dy = b.y - a.y; var reach = a.r + b.r, dd = dx * dx + dy * dy;
        if (dd >= (reach + 0.015) * (reach + 0.015)) continue;
        if (a.kind === b.kind ? a.kind !== COMET : a.kind === COMET || b.kind === COMET) { merge(g, a, b); if (g.hole) { sweep(g); return; } if (a.gone) break; continue; }
        a.touch = b.touch = true; if (dd >= reach * reach) continue;
        d = Math.sqrt(dd) || 1e-6; var deep = (reach - d) * 0.6 / d, ma = a.r * a.r * (a.ice ? 8 : 1), mb = b.r * b.r * (b.ice ? 8 : 1), wa = mb / (ma + mb), wb = 1 - wa;
        a.x -= dx * deep * wa; a.y -= dy * deep * wa; b.x += dx * deep * wb; b.y += dy * deep * wb;
      }
    }
    sweep(g); n = L.length; g.danger = 0;
    for (i = 0; i < n; i++) {
      a = L[i]; if (a.age === 0) continue;
      a.vx = (a.x - a.px) / dt; a.vy = (a.y - a.py) / dt;
      var v = Math.sqrt(a.vx * a.vx + a.vy * a.vy), most = a.landed ? g.swirl || slip ? 10 : 7 : 14, k = (v > most ? most / v : 1) * (a.touch ? 1 - (slip ? 0.8 : a.ice ? 20 : 3.2) * dt : 1);
      a.vx *= k; a.vy *= k;
      if (a.touch && !a.landed) { a.landed = true; g.events.push({ type: 'land', x: a.x, y: a.y, kind: a.kind, hard: Math.min(1, v / 10) }); }
      if (!a.landed && a.x * a.x + a.y * a.y < 0.02) a.landed = true;
      d = Math.sqrt(a.x * a.x + a.y * a.y) || 1; a.a += (a.vx * -a.y + a.vy * a.x) / d / a.r * dt * 0.6;
      a.out = a.landed && !g.calm && !a.ice && d + a.r > LIMIT + 0.12 ? a.out + dt : Math.max(0, a.out - dt * 3);
      g.danger = Math.max(g.danger, a.out / GRACE);
      if (a.out > GRACE) { g.over = true; g.events.push({ type: 'over', x: a.x, y: a.y }); return; }
    }
    if (has(g, 'spin')) turnAll(g, TURN * dt);
  }
  function swallow(g, dt) {
    g.hole += dt; g.hx *= 1 - 2 * dt; g.hy *= 1 - 2 * dt;
    for (var i = 0; i < g.list.length; i++) {
      var a = g.list[i], dx = g.hx - a.x, dy = g.hy - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1e-6, p = 5 + g.hole * 26;
      a.vx = (dx / d * p - dy / d * 5) * Math.min(1, g.hole * 2); a.vy = (dy / d * p + dx / d * 5) * Math.min(1, g.hole * 2);
      a.x += a.vx * dt; a.y += a.vy * dt; a.a += dt * 6; a.r = Math.min(a.r, 0.12 + d * 0.55);
      if (d < 0.5) { a.gone = true; var pts = (a.kind < 0 ? 1 : value(a.kind)) * 4 * g.sky; g.score += pts; g.events.push({ type: 'gulp', x: a.x, y: a.y, points: pts }); }
    }
    sweep(g);
    if (g.hole > 2.2 && !g.list.length) { g.hole = 0; g.sky++; g.rules = rules(g.sky); g.swirl = null; g.tide = g.magnet = 0; g.ready = g.t + 0.6; g.events.push({ type: 'bang' }); }
  }
  // Where a drop from `angle` first touches something: the distance from the middle.
  function landing(g, angle, r) {
    var c = Math.cos(angle), s = Math.sin(angle), far = 0;
    for (var i = 0; i < g.list.length; i++) {
      var b = g.list[i], along = b.x * c + b.y * s, side = Math.abs(b.y * c - b.x * s), reach = b.r + r;
      if (side < reach) far = Math.max(far, along + Math.sqrt(reach * reach - side * side));
    }
    return Math.min(START, far);
  }

  var api = { LIMIT: LIMIT, START: START, GRACE: GRACE, STEP: STEP, KINDS: KINDS, SUN: SUN, COMET: COMET, radius: radius, value: value, newGame: newGame, add: add, drop: drop, step: step, landing: landing,
    HOME: HOME, BEAT: BEAT, top: top, rules: rules, has: has, stage: stage, flick: flick };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(window);
/* Little Big Bang: the sky and the things in it. Every planet is drawn once and then copied. */
(function (root) {
  'use strict';
  var R = root.Rules, K = root.PlayKit;
  var SKIES = [['#120c38', '#3b1f78', '#7a3fb0', '#ff7ab8'], ['#04203a', '#0f4f70', '#1d8f94', '#7dffcf'], ['#2c0b2c', '#7a1f4a', '#d2554f', '#ffd27a'], ['#2a0716', '#6e1236', '#d23c62', '#ff9aa8'], ['#0a1445', '#27409a', '#5b7de0', '#c9a6ff']];   // calm, spin, ice, beat, twins
  function rnd(i) { var x = Math.sin(i * 91.17 + 3.1) * 43758.5453; return x - Math.floor(x); }

  function sky(c, w, h, no, cx, cy, u) {
    var C = SKIES[no < 2 ? 0 : 1 + (no - 2) % 4], i, g, far = Math.max(w, h);
    g = c.createRadialGradient(cx, cy, 0, cx, cy, far * 0.75); g.addColorStop(0, C[1]); g.addColorStop(1, C[0]); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (i = 0; i < 9; i++) {         // clouds of dust
      var x = rnd(i + 4) * w, y = rnd(i + 44) * h, r = far * (0.16 + rnd(i + 9) * 0.2);
      g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, C[i % 3 ? 2 : 3]); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.2; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (i = 0; i < w * h / 2600; i++) { c.globalAlpha = 0.25 + rnd(i) * 0.6; K.disc(c, rnd(i + 100) * w, rnd(i + 3100) * h, 0.5 + rnd(i + 7) * rnd(i + 8) * 1.7, i % 7 ? '#fff' : C[3]); }
    c.globalAlpha = 1;
    // the ring everything must stay inside
    g = c.createRadialGradient(cx, cy, 0, cx, cy, R.LIMIT * u); g.addColorStop(0, 'rgba(255,255,255,.17)'); g.addColorStop(0.75, 'rgba(255,255,255,.05)'); g.addColorStop(1, 'rgba(255,255,255,.12)');
    c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R.LIMIT * u, 0, 7); c.fill();
  }

  function face(c, r, mood, dark) {
    var ink = dark || '#2b2140', e = r * 0.3, s = r * 0.115, k;
    for (k = -1; k < 2; k += 2) {
      if (mood === 'glee') { c.strokeStyle = ink; c.lineWidth = r * 0.075; c.lineCap = 'round'; c.beginPath(); c.arc(k * e, r * 0.03, s * 1.05, 3.4, 6.02); c.stroke(); }
      else { K.oval(c, k * e, 0, s, s * 1.25, ink); K.disc(c, k * e - s * 0.3, -s * 0.45, s * 0.42, '#fff'); }
      K.oval(c, k * r * 0.5, r * 0.2, r * 0.12, r * 0.075, 'rgba(255,90,120,.4)');
    }
    if (mood === 'worry') { K.oval(c, 0, r * 0.24, r * 0.07, r * 0.09, ink); return; }
    if (mood === 'glee') { c.fillStyle = ink; c.beginPath(); c.arc(0, r * 0.13, r * 0.17, 0, 3.1416); c.fill(); K.oval(c, 0, r * 0.24, r * 0.09, r * 0.05, '#ff7a8e'); return; }
    c.strokeStyle = ink; c.lineWidth = r * 0.065; c.lineCap = 'round'; c.beginPath(); c.arc(0, r * 0.1, r * 0.13, 0.35, 2.8); c.stroke();
  }
  function ball(c, r, light, mid, dark) {
    var g = c.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05); g.addColorStop(0, light); g.addColorStop(0.55, mid); g.addColorStop(1, dark);
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  }
  function shine(c, r) { c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.ellipse(-r * 0.42, -r * 0.58, r * 0.24, r * 0.12, -0.65, 0, 7); c.fill(); }
  function spot(c, x, y, a, b, col, t) { K.oval(c, x, y, a, b, col, t); }
  function glow(c, r, col, wide) { var g = c.createRadialGradient(0, 0, r * 0.8, 0, 0, r * wide); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,160,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * wide, 0, 7); c.fill(); }

  // Drawn with radius r around 0,0; fits in 3 r x 3 r.
  function body(c, kind, r, mood) {
    var i;
    function inside(f) { c.save(); c.beginPath(); c.arc(0, 0, r, 0, 7); c.clip(); f(); c.restore(); }
    if (kind === R.COMET) {
      glow(c, r, 'rgba(255,230,120,.8)', 1.5); c.fillStyle = '#ffd84a'; c.strokeStyle = '#ff9d2e'; c.lineWidth = r * 0.14; c.lineJoin = 'round'; c.beginPath();
      for (i = 0; i < 10; i++) { var a = i * 0.6283 - 1.5708, q = r * (i % 2 ? 0.62 : 1.08); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.stroke(); c.fill(); face(c, r * 0.95, mood); return;
    }
    if (kind === 0) { ball(c, r, '#d9c3b0', '#a98a78', '#6f5850'); inside(function () { spot(c, -r * 0.55, -r * 0.45, r * 0.22, r * 0.18, 'rgba(80,55,50,.35)'); spot(c, r * 0.6, r * 0.55, r * 0.26, r * 0.2, 'rgba(80,55,50,.35)'); }); }
    if (kind === 1) { ball(c, r, '#fff', '#c6ecff', '#6fb4ea'); inside(function () { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = r * 0.08; for (i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-r, r * (0.2 + i * 0.35)); c.quadraticCurveTo(0, r * (0.55 + i * 0.35), r, r * (0.1 + i * 0.35)); c.stroke(); } }); }
    if (kind === 2) { ball(c, r, '#fffdf0', '#e6dfc4', '#a49b8c'); inside(function () { [[-0.6, -0.5, 0.2], [0.55, -0.62, 0.16], [0.66, 0.5, 0.24], [-0.5, 0.66, 0.17], [0.08, -0.74, 0.1]].forEach(function (d) { spot(c, d[0] * r, d[1] * r, d[2] * r, d[2] * r, 'rgba(120,110,100,.3)'); spot(c, d[0] * r + r * 0.03, d[1] * r + r * 0.04, d[2] * r * 0.8, d[2] * r * 0.8, 'rgba(255,255,245,.35)'); }); }); }
    if (kind === 3) { ball(c, r, '#ffc08a', '#f0703f', '#a93826'); inside(function () { spot(c, 0, -r * 0.98, r * 0.5, r * 0.22, '#fff1e2'); spot(c, -r * 0.7, r * 0.5, r * 0.4, r * 0.16, 'rgba(140,40,30,.35)', 0.3); spot(c, r * 0.6, r * 0.65, r * 0.4, r * 0.13, 'rgba(140,40,30,.35)', -0.4); spot(c, r * 0.75, -r * 0.4, r * 0.25, r * 0.1, 'rgba(140,40,30,.3)', 0.5); }); }
    if (kind === 4) { ball(c, r, '#dcffee', '#58dcae', '#1c8f86'); inside(function () { c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = r * 0.1; c.lineCap = 'round'; [[-0.55, 0.7], [0.5, 0.55], [0.55, -0.6]].forEach(function (d, k) { c.beginPath(); for (i = 0; i < 26; i++) { var t = i * 0.35, q = r * 0.012 * i; c[i ? 'lineTo' : 'moveTo'](d[0] * r + Math.cos(t + k) * q, d[1] * r + Math.sin(t + k) * q); } c.stroke(); }); }); }
    if (kind === 5) { ball(c, r, '#a8ecff', '#3aa7ee', '#2059b8'); inside(function () { c.fillStyle = '#69d06a'; [[-0.72, -0.42, 0.42, 0.26, 0.6], [-0.42, -0.72, 0.3, 0.16, 0], [0.75, 0.35, 0.3, 0.42, 0.3], [0.62, -0.72, 0.26, 0.16, 0.5], [-0.5, 0.8, 0.4, 0.17, 0.2]].forEach(function (d) { spot(c, d[0] * r, d[1] * r, d[2] * r, d[3] * r, '#69d06a', d[4]); }); spot(c, r * 0.5, -r * 0.42, r * 0.34, r * 0.08, 'rgba(255,255,255,.85)'); spot(c, -r * 0.6, r * 0.5, r * 0.3, r * 0.07, 'rgba(255,255,255,.85)'); spot(c, 0, -r, r * 0.36, r * 0.13, '#fff'); }); }
    if (kind === 6) {
      var tilt = -0.35, ring = function (a0, a1) { c.save(); c.rotate(tilt); [[1.36, '#ffe3a8', 0.13], [1.2, '#d99a5c', 0.09]].forEach(function (l) { c.strokeStyle = l[1]; c.lineWidth = r * l[2]; c.beginPath(); c.ellipse(0, 0, r * l[0], r * l[0] * 0.3, 0, a0, a1); c.stroke(); }); c.restore(); };
      ring(3.1416, 6.2832); ball(c, r, '#fff0bd', '#f3bf62', '#b8752f'); inside(function () { c.rotate(tilt); [-0.62, 0.5, 0.8].forEach(function (y) { c.fillStyle = 'rgba(190,110,50,.28)'; c.fillRect(-r, y * r, r * 2, r * 0.14); }); }); face(c, r * 0.92, mood); ring(0.25, 2.9); shine(c, r); return;
    }
    if (kind === 7) { ball(c, r, '#ffe0f0', '#f38bbd', '#9c3f97'); inside(function () { c.rotate(0.2); [[-0.8, 0.16, '#fff'], [-0.5, 0.1, '#b04ea3'], [0.42, 0.16, '#fff'], [0.68, 0.12, '#b04ea3']].forEach(function (b) { c.globalAlpha = 0.38; c.fillStyle = b[2]; c.fillRect(-r, b[0] * r, r * 2, b[1] * r); }); c.globalAlpha = 1; spot(c, r * 0.55, r * 0.5, r * 0.24, r * 0.13, '#e2458c'); spot(c, r * 0.55, r * 0.5, r * 0.15, r * 0.07, '#ffb0cf'); }); }
    if (kind === 8) { glow(c, r, 'rgba(255,90,50,.6)', 1.22); ball(c, r, '#ffc470', '#fb5a35', '#a3162e'); inside(function () { c.strokeStyle = 'rgba(255,210,120,.45)'; c.lineWidth = r * 0.07; c.lineCap = 'round'; for (i = 0; i < 7; i++) { var a = i * 0.9 + 0.3; c.beginPath(); c.arc(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, r * 0.18, a, a + 2.6); c.stroke(); } }); }
    if (kind === 9) {
      glow(c, r, 'rgba(255,210,70,.75)', 1.35); c.fillStyle = '#ffb52e'; c.beginPath();
      for (i = 0; i < 32; i++) { var b = i * 0.19635, p = r * (i % 2 ? 0.98 : 1.14); c[i ? 'lineTo' : 'moveTo'](Math.cos(b) * p, Math.sin(b) * p); } c.fill();
      ball(c, r, '#fffbd0', '#ffdc4a', '#ff9f1c');
    }
    shine(c, r); face(c, r, mood);
  }
  // One picture per kind and mood, sharp enough for the size it has on this screen.
  function pic(kind, u, mood) {
    var r = R.radius(kind) * u;
    return K.pic(kind + mood, r * 3, r * 3, function (c) { c.translate(r * 1.5, r * 1.5); body(c, kind, r, mood); }, Math.min(2, root.devicePixelRatio || 1));
  }
  function put(c, kind, x, y, r, angle, u, mood) {
    var p = pic(kind, u, mood), d = r * 3;
    if (angle) { c.save(); c.translate(x, y); c.rotate(angle); c.drawImage(p, -d / 2, -d / 2, d, d); c.restore(); } else c.drawImage(p, x - d / 2, y - d / 2, d, d);
  }
  function hole(c, x, y, r, t) {
    var p = K.pic('hole', 400, 400, function (g) {
      var i, q; g.translate(200, 200);
      for (i = 0; i < 5; i++) { g.strokeStyle = ['rgba(255,120,60,.55)', 'rgba(255,200,90,.6)', 'rgba(255,240,200,.75)', 'rgba(255,120,200,.5)', 'rgba(140,120,255,.5)'][i]; g.lineWidth = 16 - i * 2; g.lineCap = 'round'; for (q = 0; q < 3; q++) { g.beginPath(); for (var k = 0; k < 40; k++) { var a = k * 0.075 + q * 2.0944 + i * 0.4, d = 92 + k * 2.3 + i * 5; g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } g.stroke(); } }
      K.disc(g, 0, 0, 96, '#fff1c9'); K.disc(g, 0, 0, 88, '#0a0418');
    }, 2);
    c.save(); c.translate(x, y); c.rotate(-t * 3); c.drawImage(p, -r * 2, -r * 2, r * 4, r * 4); c.restore();
  }
  // What people have built on Home: drawn around a planet of radius r, standing on its edge.
  function town(c, stage, x, y, r, angle, u) {
    var full = R.radius(R.HOME) * u, p = K.pic('town' + stage, full * 3.2, full * 3.2, function (g) {
      var i, w = full, n = [0, 7, 9, 11][stage];
      g.translate(w * 1.6, w * 1.6);
      function hut(col, roof, a, b) { g.fillStyle = col; g.fillRect(-a / 2, -b, a, b + w * 0.05); g.fillStyle = roof; g.beginPath(); g.moveTo(-a * 0.68, -b); g.lineTo(0, -b - a * 0.65); g.lineTo(a * 0.68, -b); g.fill(); g.fillStyle = '#ffe27a'; g.fillRect(-a * 0.16, -b * 0.7, a * 0.32, b * 0.42); }
      function person(col) { K.disc(g, 0, -w * 0.17, w * 0.055, '#ffd9b0'); K.oval(g, 0, -w * 0.06, w * 0.055, w * 0.075, col); }
      function tower(col, b) { K.box(g, -w * 0.09, -b, w * 0.18, b + w * 0.05, w * 0.03); g.fillStyle = col; g.fill(); g.fillStyle = '#ffe27a'; for (var k = 0; k < 3; k++) { g.fillRect(-w * 0.055, -b + w * (0.05 + k * 0.09), w * 0.04, w * 0.045); g.fillRect(w * 0.015, -b + w * (0.05 + k * 0.09), w * 0.04, w * 0.045); } }
      for (i = 0; i < n; i++) {
        g.save(); g.rotate(i / n * 6.2832); g.translate(0, -w * 0.97);
        if (stage === 3 && i === 0) { g.translate(0, -w * 0.02); g.fillStyle = '#8b93b8'; g.fillRect(-w * 0.14, -w * 0.02, w * 0.28, w * 0.07); rocketShape(g, w * 0.4); }
        else if (stage === 3 && i % 3) tower(['#8fd0ff', '#ff9ad0', '#c9b4ff'][i % 3], w * (0.28 + rnd(i) * 0.12));
        else if (stage > 1 && i % 2 || stage === 1 && i % 3 === 0) hut(['#fff3dc', '#ffd2c0'][i & 1], ['#ff6b5e', '#ff9d2e', '#7a5cff'][i % 3], w * 0.2, w * 0.14);
        else person(['#ff5a6e', '#ffcf4a', '#7a5cff', '#ff9d2e'][i % 4]);
        g.restore();
      }
    }, Math.min(2, root.devicePixelRatio || 1)), d = r * 3.2;
    c.save(); c.translate(x, y); c.rotate(angle); c.drawImage(p, -d / 2, -d / 2, d, d); c.restore();
  }
  // Standing with its feet at 0,0, h high.
  function rocketShape(g, h) {
    g.fillStyle = '#ff5a6e'; g.beginPath(); g.moveTo(-h * 0.3, 0); g.lineTo(0, -h * 0.4); g.lineTo(h * 0.3, 0); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, -h); g.quadraticCurveTo(h * 0.34, -h * 0.5, h * 0.15, -h * 0.05); g.lineTo(-h * 0.15, -h * 0.05); g.quadraticCurveTo(-h * 0.34, -h * 0.5, 0, -h); g.fill();
    K.disc(g, 0, -h * 0.5, h * 0.1, '#3aa7ee'); g.fillStyle = '#ff5a6e'; g.beginPath(); g.moveTo(0, -h); g.quadraticCurveTo(h * 0.13, -h * 0.88, h * 0.16, -h * 0.76); g.lineTo(-h * 0.16, -h * 0.76); g.quadraticCurveTo(-h * 0.13, -h * 0.88, 0, -h); g.fill();
  }
  function rocket(c, x, y, h, angle) {
    var p = K.pic('rocket', 80, 100, function (g) { g.translate(40, 76); g.fillStyle = '#ffcf4a'; g.beginPath(); g.moveTo(-9, -4); g.lineTo(0, 22); g.lineTo(9, -4); g.fill(); rocketShape(g, 70); }, 2), k = h / 70;
    c.save(); c.translate(x, y); c.rotate(angle); c.drawImage(p, -40 * k, -45 * k, 80 * k, 100 * k); c.restore();
  }
  // The coat of ice around a planet that stands still.
  function ice(c, x, y, r) {
    var p = K.pic('ice', 120, 120, function (g) {
      g.translate(60, 60); g.beginPath(); for (var i = 0; i < 16; i++) { var a = i * 0.3927, q = i % 2 ? 46 : 55; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } g.closePath();
      g.fillStyle = 'rgba(190,235,255,.42)'; g.fill(); g.strokeStyle = '#eafaff'; g.lineWidth = 4; g.lineJoin = 'round'; g.stroke(); g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-28, -10); g.lineTo(-12, -28); g.moveTo(-26, 4); g.lineTo(-18, -4); g.stroke();
    }, 2), d = r * 2.35;
    c.drawImage(p, x - d / 2, y - d / 2, d, d);
  }
  // The flick button: fills up from the bottom, and turns when it is ready.
  function swirl(c, x, y, r, full, t, on) {
    function face(ready) {
      return K.pic(ready ? 'flick1' : 'flick0', 80, 80, function (g) {
        g.translate(40, 40); K.disc(g, 0, 0, 37, ready ? '#ffcf4a' : 'rgba(10,6,40,.55)'); g.strokeStyle = g.fillStyle = ready ? '#3a2466' : 'rgba(255,255,255,.55)'; g.lineWidth = 6; g.lineCap = 'round';
        for (var k = 0; k < 2; k++) { g.beginPath(); g.arc(0, 0, 18, 0.5, 2.7); g.stroke(); g.beginPath(); g.moveTo(-27, 7); g.lineTo(-16.5, -6); g.lineTo(-7, 9); g.fill(); g.rotate(3.1416); }
      }, 2);
    }
    var k = r / 37 * 40;
    if (full >= 1) {
      var beat = 1 + Math.sin(t * 6) * 0.05; k *= beat;
      c.strokeStyle = on ? '#fff' : 'rgba(255,207,74,' + (0.5 + 0.4 * Math.sin(t * 6)) + ')'; c.lineWidth = on ? 5 : 4; c.beginPath(); c.arc(x, y, r * beat + 5, 0, 7); c.stroke();
      c.save(); c.translate(x, y); c.rotate(t * 1.6); c.drawImage(face(true), -k, -k, k * 2, k * 2); c.restore(); return;
    }
    c.drawImage(face(false), x - k, y - k, k * 2, k * 2);
    if (full > 0.01) { c.strokeStyle = '#ffcf4a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, r - 2, -1.5708, -1.5708 + full * 6.2832); c.stroke(); c.lineCap = 'butt'; }
  }
  // All pictures at once, before the round, so none has to be made in the middle of it.
  function ready(u) { for (var k = R.COMET; k <= R.SUN; k++) ['ok', 'glee', 'worry'].forEach(function (m) { pic(k, u, m); }); var c = K.pic('spare', 4, 4, function () { /* only to draw on */ }).getContext('2d'); [1, 2, 3].forEach(function (n) { town(c, n, 0, 0, 1, 0, u); }); rocket(c, 0, 0, 1, 0); ice(c, 0, 0, 1); hole(c, 0, 0, 1, 0); swirl(c, 0, 0, 1, 0, 0); swirl(c, 0, 0, 1, 1, 0); }
  root.Draw = { ready: ready, sky: sky, body: body, put: put, hole: hole, town: town, rocket: rocket, ice: ice, swirl: swirl };
})(window);
return window.Draw;
},
moo: function (window) {
/* Moo Meets Quack: rules with no DOM (node moomeetsquack/tests/rules.test.js).
 *
 * Two animals of the same size make one that is a size bigger: the head comes from the one you
 * move, the body from the one it lands on. Customers want a certain head on a certain body.
 * Every baby you take from a nest is one turn, and every turn the customers get less patient.
 *
 * Every mixed animal has a voice, and the head decides which: tap it on the field and it helps you
 * (speak). After that the same kind of head is hoarse for REST turns. */
(function (root) {
  'use strict';
  var KINDS = ['cow', 'duck', 'pig', 'cat', 'sheep', 'frog', 'elephant', 'bee'];
  var HEAD = { cow: 'Moo', duck: 'Quack', pig: 'Oink', cat: 'Meow', sheep: 'Baa', frog: 'Ribbit', elephant: 'Toot', bee: 'Buzz' };
  var BODY = { cow: 'cow', duck: 'duck', pig: 'pig', cat: 'cat', sheep: 'lamb', frog: 'frog', elephant: 'phant', bee: 'bee' };
  var CELLS = 16, NESTS = 3, ORDERS = 3, TOP = 4, HEARTS = 3, WORTH = { 2: 20, 3: 60, 4: 180 }, NEW = 25, REST = 12, CALM = 2, DOZE = 3;
  // What the voices do, for the toast and the book.
  var VOICE = {
    cow: 'Everybody waits 2 turns longer', duck: 'New babies that somebody wants', pig: 'Digs up a baby for free', cat: 'The crossest customer is happy again',
    sheep: 'Customers doze off for 3 babies', frog: 'Its head and body trade places', elephant: 'Grows one size', bee: 'The next customer pays double'
  };

  function rng(seed) {
    var a = seed >>> 0 || 1;
    return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function name(a) { return HEAD[a.head] + BODY[a.body]; }
  function kinds(g) { return KINDS.slice(0, Math.min(KINDS.length, 3 + Math.floor(g.served / 4))); }

  // book: names of the mixes the player already knows
  function newGame(seed, book) {
    var g = { rand: rng(seed), board: [], nests: [], orders: [], hearts: HEARTS, score: 0, served: 0, turn: 0, id: 0, over: false, book: (book || []).slice(), found: 0, guest: 0, rest: {}, doze: 0, honey: false, voices: 0 }, i;
    for (i = 0; i < CELLS; i++) g.board.push(null);
    for (i = 0; i < ORDERS; i++) g.orders.push(order(g, i));
    for (i = 0; i < NESTS; i++) g.nests.push(baby(g));
    return g;
  }
  function any(g, list) { return list[Math.floor(g.rand() * list.length)]; }
  function order(g, slot) {
    var ks = kinds(g), n = g.served, size = 2, x = g.rand(), head, body, tries = 0;
    if (n >= 14) size = x < 0.2 ? 2 : x < 0.75 ? 3 : 4; else if (n >= 7) size = x < 0.4 ? 2 : x < 0.95 ? 3 : 4; else if (n >= 2) size = x < 0.65 ? 2 : 3;
    do { head = any(g, ks); body = any(g, ks); } while (tries++ < 30 && ((head === body && g.rand() < 0.85) || g.orders.some(function (o) { return o && o.head === head && o.body === body; })));
    var time = Math.round(Math.pow(2, size - 1) * Math.max(1.1, 2.7 - n * 0.055) + Math.max(3, 10 - n * 0.22) + (slot || 0) * (n ? 0 : 3));
    return { id: ++g.id, head: head, body: body, size: size, left: time, time: time, guest: g.guest++ };
  }
  // Babies: more often one that somebody is waiting for and that is not on the field yet.
  function baby(g, sure) {
    var ks = kinds(g), want = [];
    g.orders.forEach(function (o) { if (!o) return; [['head', o.head], ['body', o.body]].forEach(function (w) { if (!has(g, w[0], w[1])) want.push(w[1]); }); });
    var k = want.length && (sure || g.rand() < 0.6) ? any(g, want) : any(g, ks);
    return { id: ++g.id, head: k, body: k, size: 1 };
  }
  function has(g, part, kind) { return g.board.concat(g.nests).some(function (a) { return a && a[part] === kind; }); }

  function fits(a, b) { return !!a && !!b && a !== b && a.size === b.size && a.size < TOP; }
  function mix(a, b) { return { head: a.head, body: b.body, size: a.size + 1 }; }
  function wants(o, a) { return !!o && !!a && o.head === a.head && o.body === a.body && a.size >= o.size; }

  // from: { nest: i } or { cell: i }. to: { cell: i }, { order: i } or { gate: true }.
  // Returns what happened, or null when the move is not allowed.
  function move(g, from, to) {
    if (g.over) return null;
    var a = from.nest !== undefined ? g.nests[from.nest] : g.board[from.cell], out = null, i;
    if (!a) return null;
    if (to.cell !== undefined) {
      var b = g.board[to.cell];
      if (b === a) return null;
      if (!b) { lift(g, from); g.board[to.cell] = a; out = { type: 'put', a: a }; }
      else if (fits(a, b)) {
        var m = mix(a, b), n = { id: ++g.id, head: m.head, body: m.body, size: m.size };
        lift(g, from); g.board[to.cell] = n; out = { type: 'mix', a: n, name: name(n), fresh: false }; known(g, n, out);
      } else if (from.cell !== undefined) { g.board[from.cell] = b; g.board[to.cell] = a; out = { type: 'swap', a: a }; }
      else return null;
    } else if (to.order !== undefined) {
      var o = g.orders[to.order];
      if (!wants(o, a)) return null;
      lift(g, from);
      var pts = (WORTH[o.size] + o.left * 2) * (g.honey ? 2 : 1); g.honey = false; g.score += pts; g.served++;
      out = { type: 'served', a: a, points: pts, order: to.order, guest: o.guest }; g.orders[to.order] = null; g.orders[to.order] = order(g);
    } else if (to.gate) { if (from.cell === undefined) return null; lift(g, from); return { type: 'bye', a: a }; }
    else return null;
    if (from.nest !== undefined) {         // a baby taken: one turn
      g.turn++; out.left = [];
      if (g.doze > 0) { g.doze--; out.dozed = true; }
      else for (i = 0; i < ORDERS; i++) {
        if (out.type === 'served' && i === to.order) continue;
        if (--g.orders[i].left <= 0) { g.hearts--; out.left.push({ order: i, guest: g.orders[i].guest }); g.orders[i] = null; g.orders[i] = order(g); }
      }
      if (g.hearts <= 0) { g.hearts = 0; g.over = true; }
      g.nests[from.nest] = baby(g);
    }
    return out;
  }
  function known(g, a, out) { if (g.book.indexOf(name(a)) < 0) { g.book.push(name(a)); g.found++; g.score += NEW; out.fresh = true; out.points = NEW; } }

  // ---- voices ----
  // Turns until this kind of head can be heard again, 0 when it can.
  function hoarse(g, kind) { return Math.max(0, (g.rest[kind] || 0) - g.turn); }
  // Would it do anything right now?
  function canSpeak(g, cell) {
    var a = g.board[cell];
    if (g.over || !a || a.size < 2 || hoarse(g, a.head)) return false;
    if (a.head === 'cow' || a.head === 'cat') return g.orders.some(function (o) { return o.left < o.time; });
    if (a.head === 'pig') return g.board.indexOf(null) >= 0;
    if (a.head === 'sheep') return !g.doze;
    if (a.head === 'frog') return a.head !== a.body;
    if (a.head === 'elephant') return a.size < TOP;
    if (a.head === 'bee') return !g.honey;
    return true;
  }
  function speak(g, cell) {
    if (!canSpeak(g, cell)) return null;
    var a = g.board[cell], k = a.head, out = { type: 'voice', kind: k, a: a, cell: cell, says: VOICE[k], orders: [] }, i;
    g.rest[k] = g.turn + REST; g.voices++;
    if (k === 'cow') g.orders.forEach(function (o, n) { if (o.left < o.time) { o.left = Math.min(o.time, o.left + CALM); out.orders.push(n); } });
    if (k === 'cat') { var m = 0; g.orders.forEach(function (o, n) { if (o.time > o.left && (g.orders[m].left >= g.orders[m].time || o.left < g.orders[m].left)) m = n; }); g.orders[m].left = g.orders[m].time; out.orders.push(m); }
    if (k === 'duck') { for (i = 0; i < NESTS; i++) g.nests[i] = null; for (i = 0; i < NESTS; i++) g.nests[i] = baby(g, true); }
    if (k === 'pig') { var free = []; g.board.forEach(function (b, n) { if (!b) free.push(n); }); out.to = any(g, free); g.board[out.to] = baby(g, true); }
    if (k === 'sheep') g.doze = DOZE;
    if (k === 'bee') g.honey = true;
    if (k === 'elephant') a.size++;
    if (k === 'frog') { a.head = a.body; a.body = 'frog'; known(g, a, out); }
    return out;
  }
  function lift(g, from) { if (from.nest !== undefined) g.nests[from.nest] = null; else g.board[from.cell] = null; }

  // For somebody's very first round: what the first customer wants is waiting in the nests.
  function easyStart(g) { [g.orders[0].body, g.orders[0].head].forEach(function (k, i) { g.nests[i] = { id: ++g.id, head: k, body: k, size: 1 }; }); }

  var api = { VOICE: VOICE, REST: REST, hoarse: hoarse, canSpeak: canSpeak, speak: speak, easyStart: easyStart, KINDS: KINDS, CELLS: CELLS, NESTS: NESTS, ORDERS: ORDERS, TOP: TOP, HEARTS: HEARTS, name: name, kinds: kinds, newGame: newGame, fits: fits, mix: mix, wants: wants, move: move };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(window);
/* Moo Meets Quack: the animals (any head on any body), the customers and the farm. */
(function (root) {
  'use strict';
  var R = root.Rules, K = root.PlayKit;
  var INK = '#3a2c3f', DOTS = Math.min(2, root.devicePixelRatio || 1);     // pictures no sharper than the screen can show
  var COL = { cow: ['#fffaf2', '#ded3cc'], duck: ['#ffd64a', '#eeb02c'], pig: ['#ffb1c4', '#ee8aa6'], cat: ['#ffad5c', '#e9863a'], sheep: ['#fff6ea', '#dcd0cb'], frog: ['#86d45f', '#5cb04a'], elephant: ['#a9b9dd', '#8597c4'], bee: ['#ffd23f', '#eda92a'] };

  function stroke(c, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(); }
  function curve(c, p, col, w) { c.beginPath(); c.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 4) c.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); stroke(c, col, w); }
  function wool(c, x, y, rx, ry, n, r, col) { K.oval(c, x, y, rx, ry, col); for (var i = 0; i < n; i++) K.disc(c, x + Math.cos(i / n * 6.283) * rx, y + Math.sin(i / n * 6.283) * ry, r, col); }

  // Bodies stand at y = 112 with the neck around (46, 66), in a box of 130 x 120.
  function body(c, k) {
    var A = COL[k][0], B = COL[k][1], i;
    function legs(col, w, foot, list) { (list || [48, 62, 86, 100]).forEach(function (x, n) { var s = n % 2 ? 0 : -3; c.beginPath(); c.moveTo(x, 82); c.lineTo(x, 107 + s); stroke(c, n % 2 ? col : foot[1], w); K.oval(c, x - 1, 109 + s, w * 0.62, 4.5, foot[0]); }); }
    function trunk(rx, ry) { K.oval(c, 74, 74, rx, ry, B); c.save(); c.beginPath(); c.ellipse(74, 74, rx, ry, 0, 0, 7); c.clip(); K.oval(c, 72, 69, rx, ry - 1, A); return function () { c.restore(); }; }
    var done;
    if (k === 'cow') {
      curve(c, [106, 66, 122, 66, 118, 88], B, 4); K.oval(c, 118, 91, 4.5, 7, '#5a4350'); legs(A, 11, ['#5a4350', B]); K.oval(c, 82, 96, 11, 7, '#ffb1c4'); K.disc(c, 78, 102, 2.4, '#ee8aa6'); K.disc(c, 86, 102, 2.4, '#ee8aa6');
      done = trunk(37, 25); K.oval(c, 90, 58, 17, 12, '#5a4350', 0.3); K.oval(c, 62, 82, 12, 8, '#5a4350', -0.4); K.oval(c, 106, 84, 10, 9, '#5a4350'); done();
    } else if (k === 'duck') {
      [66, 82].forEach(function (x, n) { c.beginPath(); c.moveTo(x, 92); c.lineTo(x, 106); stroke(c, '#f0842c', 5); c.fillStyle = '#ff9a3d'; c.beginPath(); c.moveTo(x - 13, 112); c.quadraticCurveTo(x - 6, 103, x + 1, 104); c.lineTo(x + 6, 112); c.fill(); });
      c.fillStyle = B; c.beginPath(); c.moveTo(98, 62); c.quadraticCurveTo(116, 58, 124, 44); c.quadraticCurveTo(128, 70, 106, 86); c.fill();
      done = trunk(37, 26); K.oval(c, 58, 88, 26, 12, '#ffe68a'); done(); c.fillStyle = B; c.beginPath(); c.moveTo(64, 66); c.quadraticCurveTo(84, 56, 106, 70); c.quadraticCurveTo(98, 90, 78, 86); c.quadraticCurveTo(66, 82, 64, 66); c.fill(); curve(c, [80, 80, 92, 82, 100, 73], '#d8952a', 2.5);
    } else if (k === 'pig') {
      curve(c, [108, 66, 120, 56, 118, 66, 112, 74, 122, 72], B, 4); legs(A, 11, ['#b5607c', B]); done = trunk(37, 26); K.oval(c, 88, 60, 13, 6, 'rgba(255,255,255,.35)', 0.2); done();
    } else if (k === 'cat') {
      curve(c, [104, 74, 126, 74, 118, 44], A, 9); curve(c, [119, 52, 120, 47, 118, 43], '#fff', 9); legs(A, 9.5, ['#fff', B]); done = trunk(35, 22); for (i = 0; i < 4; i++) curve(c, [70 + i * 11, 48, 73 + i * 11, 60, 69 + i * 11, 66], '#cf6a27', 4.5); K.oval(c, 60, 92, 26, 9, '#fff1dc'); done();
    } else if (k === 'sheep') {
      legs('#6b5560', 8, ['#4a3a44', '#5a4753']); wool(c, 75, 73, 32, 20, 13, 10, B); wool(c, 74, 70, 31, 18, 13, 9.5, A); [[62, 66], [80, 62], [94, 74], [72, 80]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], 5, 0.4, 3.6); stroke(c, '#dcd0cb', 2.4); }); K.disc(c, 112, 70, 8, A);
    } else if (k === 'frog') {
      K.oval(c, 100, 92, 19, 15, B, 0.4); K.oval(c, 104, 109, 17, 4.5, '#5cb04a'); done = trunk(35, 25); K.oval(c, 58, 90, 28, 15, '#e3f7b8'); [[80, 56, 5], [94, 64, 6], [84, 70, 3.5]].forEach(function (p) { K.disc(c, p[0], p[1], p[2], '#5cb04a'); }); done();
      K.oval(c, 98, 90, 17, 13, A, 0.4); curve(c, [86, 96, 98, 106, 112, 98], B, 2.6); curve(c, [56, 86, 52, 98, 50, 107], A, 8); [44, 50, 56].forEach(function (x) { K.oval(c, x, 109.5, 4.5, 3.2, A); }); [92, 100, 108].forEach(function (x) { K.oval(c, x, 110, 5, 3.2, A); });
    } else if (k === 'elephant') {
      curve(c, [108, 64, 120, 70, 117, 86], B, 4); K.oval(c, 117, 88, 3.5, 5, '#6476a6'); [47, 63, 86, 102].forEach(function (x, n) { var s = n % 2 ? 0 : -2; c.fillStyle = n % 2 ? A : B; K.box(c, x - 8.5, 78, 17, 34 + s, 6); c.fill(); [-4.5, 0.5, 5.5].forEach(function (d) { K.oval(c, x + d, 109.5 + s, 2.2, 2.4, '#fff'); }); }); done = trunk(39, 28); K.oval(c, 88, 58, 15, 6, 'rgba(255,255,255,.28)', 0.2); done();
    } else {
      c.save(); c.globalAlpha = 0.85; K.oval(c, 92, 40, 15, 23, '#dff4ff', 0.5); K.oval(c, 74, 40, 13, 22, '#f2fbff', -0.1); c.restore(); c.beginPath(); c.ellipse(74, 40, 13, 22, -0.1, 0, 7); stroke(c, 'rgba(120,170,210,.6)', 1.8);
      c.fillStyle = INK; c.beginPath(); c.moveTo(106, 66); c.lineTo(125, 76); c.lineTo(106, 84); c.fill(); [56, 72, 88].forEach(function (x) { curve(c, [x, 92, x - 1, 100, x - 5, 109], INK, 4.5); });
      done = trunk(37, 25); c.fillStyle = INK; [[62, 9], [82, 9], [101, 9]].forEach(function (s) { c.fillRect(s[0], 40, s[1], 70); }); K.oval(c, 72, 57, 28, 6, 'rgba(255,255,255,.3)'); done();
    }
  }

  function eyes(c, x, y, gap, mood) {
    [-1, 1].forEach(function (k) {
      if (mood === 'glee') { c.beginPath(); c.arc(x + k * gap, y + 1.5, 4.2, 3.4, 6.02); stroke(c, INK, 2.8); }
      else { K.oval(c, x + k * gap, y, 3.7, 4.5, INK); K.disc(c, x + k * gap - 1.2, y - 1.7, 1.5, '#fff'); }
    });
  }
  function blush(c, x, y, gap) { K.oval(c, x - gap, y, 4.6, 3, 'rgba(255,90,120,.4)'); K.oval(c, x + gap, y, 4.6, 3, 'rgba(255,90,120,.4)'); }
  // Heads sit around (38, 46), about 25 in radius, face to you.
  function head(c, k, mood) {
    var A = COL[k][0], B = COL[k][1], x = 38, y = 46;
    if (k === 'cow') {
      curve(c, [24, 24, 14, 20, 17, 9], '#e8cfa0', 6); curve(c, [52, 24, 62, 20, 59, 9], '#e8cfa0', 6); K.oval(c, 11, 36, 10, 6, B, 0.35); K.oval(c, 65, 36, 10, 6, B, -0.35); K.oval(c, 11, 37, 6, 3.4, '#ffb1c4', 0.35); K.oval(c, 65, 37, 6, 3.4, '#ffb1c4', -0.35);
      K.oval(c, x, y, 23, 25, B); K.oval(c, x, y - 1.5, 23, 24, A); c.save(); c.beginPath(); c.ellipse(x, y - 1.5, 23, 24, 0, 0, 7); c.clip(); K.oval(c, 53, 37, 13, 16, '#5a4350', 0.2); c.restore(); K.oval(c, 47, 42, 6, 6.5, A);
      K.oval(c, x, 60, 20, 12, '#ffc3d1'); K.oval(c, 31, 58, 2.6, 3.4, '#d9728f'); K.oval(c, 45, 58, 2.6, 3.4, '#d9728f'); eyes(c, x, 42, 9, mood); c.beginPath(); c.arc(x, 62, 5, 0.4, 2.7); stroke(c, '#d9728f', 2.2);
    } else if (k === 'duck') {
      curve(c, [38, 24, 34, 14, 42, 11], A, 5); curve(c, [38, 24, 42, 16, 48, 17], A, 4); K.disc(c, x, y + 1.5, 25, B); K.disc(c, x, y - 0.5, 25, A); eyes(c, x, 41, 11, mood); blush(c, x, 50, 18);
      if (mood === 'glee') K.oval(c, x, 60, 10, 7, '#c4502a'); c.fillStyle = '#ff9a3d'; c.beginPath(); c.moveTo(20, 54); c.quadraticCurveTo(38, 42, 56, 54); c.quadraticCurveTo(50, 62, 38, 60); c.quadraticCurveTo(26, 62, 20, 54); c.fill(); curve(c, [22, 55, 38, 61, 54, 55], '#d9701f', 2); K.oval(c, 34, 51, 1.6, 1, '#b85a18'); K.oval(c, 42, 51, 1.6, 1, '#b85a18');
    } else if (k === 'pig') {
      [[-1, 18], [1, 58]].forEach(function (e) { c.fillStyle = B; c.beginPath(); c.moveTo(e[1] - 9, 33); c.quadraticCurveTo(e[1] + e[0] * 7, 6, e[1] + 9, 30); c.fill(); c.fillStyle = '#f07c9b'; c.beginPath(); c.moveTo(e[1] - 5, 31); c.quadraticCurveTo(e[1] + e[0] * 5, 14, e[1] + 5, 29); c.fill(); });
      K.oval(c, x, y + 1.5, 27, 24, B); K.oval(c, x, y - 0.5, 27, 24, A); eyes(c, x, 40, 13, mood); blush(c, x, 51, 20); K.oval(c, x, 54, 12, 9, '#f58ba8'); K.oval(c, x, 53, 11, 8, '#ff9db6'); K.oval(c, 34, 53, 2.4, 3.6, '#b5506f'); K.oval(c, 42, 53, 2.4, 3.6, '#b5506f'); c.beginPath(); c.arc(x, 63, 4, 0.3, 2.8); stroke(c, '#b5506f', 2);
    } else if (k === 'cat') {
      [[-1, 20], [1, 56]].forEach(function (e) { c.fillStyle = A; c.beginPath(); c.moveTo(e[1] - 11, 36); c.lineTo(e[1] + e[0] * 5, 9); c.lineTo(e[1] + 11, 34); c.fill(); stroke(c, A, 4); c.fillStyle = '#ffb1b8'; c.beginPath(); c.moveTo(e[1] - 5, 31); c.lineTo(e[1] + e[0] * 4, 16); c.lineTo(e[1] + 5, 30); c.fill(); });
      K.oval(c, x, y + 1.5, 26, 23.5, B); K.oval(c, x, y - 0.5, 26, 23.5, A); [[38, 24, 38, 30, 38, 33], [30, 26, 31, 30, 32, 33], [46, 26, 45, 30, 44, 33]].forEach(function (p) { curve(c, p, '#cf6a27', 3.4); }); eyes(c, x, 43, 11.5, mood); K.oval(c, 32, 55, 9, 7, '#fff'); K.oval(c, 44, 55, 9, 7, '#fff');
      c.fillStyle = '#f0607c'; c.beginPath(); c.moveTo(34, 49); c.lineTo(42, 49); c.lineTo(38, 53.5); c.fill(); c.beginPath(); c.arc(34, 54, 4, 0.1, 2.4); stroke(c, INK, 1.8); c.beginPath(); c.arc(42, 54, 4, 0.7, 3); stroke(c, INK, 1.8); [[20, 52, 6, 49], [20, 56, 7, 58], [56, 52, 70, 49], [56, 56, 69, 58]].forEach(function (w) { c.beginPath(); c.moveTo(w[0], w[1]); c.lineTo(w[2], w[3]); stroke(c, 'rgba(90,60,60,.6)', 1.5); });
    } else if (k === 'sheep') {
      K.oval(c, 12, 46, 10, 5.5, '#e8c3b0', -0.4); K.oval(c, 64, 46, 10, 5.5, '#e8c3b0', 0.4); K.oval(c, x, 49, 20, 22, '#e8c3b0'); K.oval(c, x, 48, 19.5, 21, '#ffe0cd'); wool(c, x, 28, 17, 8, 10, 8, B); wool(c, x, 26, 17, 7, 10, 7.5, A); eyes(c, x, 47, 9, mood); blush(c, x, 56, 14); K.oval(c, x, 57, 4, 2.6, '#e58d9b'); c.beginPath(); c.moveTo(38, 59); c.lineTo(38, 62); stroke(c, '#c0707f', 1.8); c.beginPath(); c.arc(x, 60, 5, 0.5, 2.64); stroke(c, '#c0707f', 1.8);
    } else if (k === 'frog') {
      K.disc(c, 21, 27, 12, B); K.disc(c, 55, 27, 12, B); K.disc(c, 21, 26, 11.5, A); K.disc(c, 55, 26, 11.5, A); K.oval(c, x, 51, 30, 21, B); K.oval(c, x, 49, 30, 20.5, A); K.disc(c, 21, 26, 8, '#fff'); K.disc(c, 55, 26, 8, '#fff');
      if (mood === 'glee') eyes(c, x, 26, 17, mood); else { K.disc(c, 23, 27, 4.6, INK); K.disc(c, 53, 27, 4.6, INK); K.disc(c, 21.5, 25, 1.6, '#fff'); K.disc(c, 51.5, 25, 1.6, '#fff'); }
      K.oval(c, 34.5, 43, 1.4, 1.8, '#3f8f3a'); K.oval(c, 41.5, 43, 1.4, 1.8, '#3f8f3a'); blush(c, x, 54, 23); c.beginPath(); c.arc(x, 42, 17, 0.45, 2.7); stroke(c, '#33702f', 2.8);
    } else if (k === 'elephant') {
      K.oval(c, 8, 45, 17, 21, B, 0.1); K.oval(c, 68, 45, 17, 21, B, -0.1); K.oval(c, 8, 46, 11, 15, '#e9b6cc', 0.1); K.oval(c, 68, 46, 11, 15, '#e9b6cc', -0.1); K.oval(c, x, 45, 23, 25, B); K.oval(c, x, 43, 23, 24.5, A); c.fillStyle = '#fff'; [[27, -1], [49, 1]].forEach(function (t) { c.beginPath(); c.moveTo(t[0] - 3, 62); c.lineTo(t[0] + 3, 62); c.quadraticCurveTo(t[0] + t[1] * 5, 72, t[0] + t[1] * 5, 75); c.quadraticCurveTo(t[0] - 3, 72, t[0] - 3, 62); c.fill(); });
      curve(c, [38, 52, 38, 72, 34, 80, 30, 88, 22, 83], B, 14); curve(c, [38, 52, 38, 71, 34, 79, 30, 86, 23, 82], A, 11.5); [60, 67, 74].forEach(function (q) { curve(c, [33.5, q, 38, q + 2, 42, q], B, 1.8); }); eyes(c, x, 40, 12, mood); blush(c, x, 50, 16);
    } else {
      curve(c, [30, 26, 24, 14, 16, 12], INK, 3); curve(c, [46, 26, 52, 14, 60, 12], INK, 3); K.disc(c, 16, 12, 4.5, INK); K.disc(c, 60, 12, 4.5, INK); K.disc(c, x, y + 2, 25, B); K.disc(c, x, y, 25, A); K.oval(c, 30, 33, 9, 4, 'rgba(255,255,255,.45)', -0.3);
      if (mood === 'glee') eyes(c, x, 44, 11, mood); else [-1, 1].forEach(function (q) { K.oval(c, x + q * 11, 44, 6, 8, INK); K.oval(c, x + q * 11 - 1.8, 40.5, 2.2, 2.8, '#fff'); }); blush(c, x, 55, 17); c.beginPath(); c.arc(x, 54, 5, 0.3, 2.84); stroke(c, INK, 2.4);
    }
  }
  function draw(c, a, mood) { body(c, a.body); head(c, a.head, mood || 'ok'); }
  function pic(a, mood) { return K.pic(a.head + a.body + (mood || 'ok'), 140, 124, function (c) { c.translate(9, 4); draw(c, a, mood); }, DOTS * 0.85); }
  var SCALE = [0, 0.66, 0.77, 0.88, 1];
  // Feet at (x, y); wide: the width of the biggest size. squash 1 = normal.
  function put(c, a, x, y, wide, squash, mood, shadow) {
    var w = wide * SCALE[a.size], h = w * 124 / 140, s = squash || 1;
    if (shadow !== false) K.oval(c, x + w * 0.02, y - h * 0.03, w * 0.36, w * 0.075, 'rgba(20,70,30,.2)');
    c.drawImage(pic(a, mood), x - w * 0.53 * (2 - s), y - h * 0.96 * s, w * (2 - s), h * s);
  }
  var BADGE = ['', '#8fc7f0', '#6bcf8a', '#ffb52e', '#ef5f7f'];
  function badge(c, x, y, r, n) {
    var p = K.pic('badge' + n, 40, 40, function (g) { K.disc(g, 20, 20, 19, '#fff'); K.disc(g, 20, 20, 16, BADGE[n]); g.fillStyle = '#fff'; g.font = '900 23px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 20, 21.5); }, DOTS * 0.55);
    c.drawImage(p, x - r, y - r, r * 2, r * 2);
  }

  // This one has something to say: tap it.
  function note(c, x, y, r) {
    c.drawImage(K.pic('note', 48, 48, function (g) { K.disc(g, 24, 24, 23, '#fff'); K.disc(g, 24, 24, 19.5, '#a878e0'); K.oval(g, 18, 32, 5.5, 4.2, '#fff', -0.3); K.oval(g, 31, 29, 5.5, 4.2, '#fff', -0.3); g.beginPath(); g.moveTo(22, 32); g.lineTo(22, 15); g.lineTo(35, 12); g.lineTo(35, 29); g.lineJoin = 'round'; stroke(g, '#fff', 3.2); }, DOTS * 0.6), x - r, y - r, r * 2, r * 2);
  }
  // The bee's honey: the next customer pays double.
  function coin(c, x, y, r) {
    c.drawImage(K.pic('double', 48, 48, function (g) { K.disc(g, 24, 24, 23, '#a86410'); K.disc(g, 24, 24, 20, '#ffc63d'); g.fillStyle = '#7a4408'; g.font = '900 22px ui-rounded, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('×2', 24, 25.5); }, DOTS * 0.6), x - r, y - r, r * 2, r * 2);
  }

  // ---------- customers ----------
  var SKIN = ['#ffd9b8', '#d99a6c', '#f3bd90', '#a86e48', '#ffe3cd', '#8a5636'], HAIR = ['#6a3d2a', '#2d2330', '#e0a23c', '#c8553d', '#b9b3c4', '#4a2f22', '#ff7fae'], CLOTH = ['#5b8def', '#ef6f6c', '#49b48a', '#a878e0', '#f2a03d', '#3fb3c8'];
  function guest(no, mood) {
    return K.pic('guest' + no % 42 + mood, 90, 84, function (c) {
      var s = SKIN[no % 6], h = HAIR[no % 7], t = CLOTH[(no * 5 + 1) % 6], kind = no % 5;
      c.fillStyle = t; K.box(c, 16, 62, 58, 40, 20); c.fill(); if (kind === 1 || kind === 3) wool(c, 45, 34, 27, 24, 12, 9, h); else if (kind === 2) { c.fillStyle = h; K.box(c, 17, 16, 56, 54, 24); c.fill(); }
      K.disc(c, 19, 42, 6, s); K.disc(c, 71, 42, 6, s); K.oval(c, 45, 42, 26, 27, s);
      c.save(); c.beginPath(); c.ellipse(45, 42, 26.5, 27.5, 0, 0, 7); c.clip(); c.fillStyle = h; if (kind === 0) { c.fillRect(15, 10, 60, 17); K.oval(c, 30, 26, 16, 8, h, -0.3); } else if (kind === 4) { K.oval(c, 45, 14, 30, 10, h); } else { c.beginPath(); c.moveTo(15, 34); c.quadraticCurveTo(45, 24, 75, 34); c.lineTo(75, 8); c.lineTo(15, 8); c.fill(); } c.restore();
      if (kind === 4) { c.fillStyle = t; K.oval(c, 45, 20, 36, 7, '#e9c46a'); c.fillStyle = '#f4d58a'; K.box(c, 25, 3, 40, 18, 9); c.fill(); c.fillStyle = t; c.fillRect(25, 14, 40, 5); }
      if (no % 4 === 2) { [-1, 1].forEach(function (k) { c.beginPath(); c.arc(45 + k * 10.5, 42, 8, 0, 7); stroke(c, INK, 2); }); c.beginPath(); c.moveTo(43, 42); c.lineTo(47, 42); stroke(c, INK, 2); }
      eyes(c, 45, 42, 10.5, mood === 'glee' ? 'glee' : 'ok'); blush(c, 45, 52, 16); c.beginPath();
      if (mood === 'cross') { c.arc(45, 62, 6, 3.6, 5.8); stroke(c, INK, 2.6); [-1, 1].forEach(function (k) { c.beginPath(); c.moveTo(45 + k * 16, 31); c.lineTo(45 + k * 6, 35); stroke(c, INK, 2.8); }); }
      else if (mood === 'glee') { c.fillStyle = INK; c.arc(45, 53, 7, 0, 3.1416); c.fill(); }
      else { c.arc(45, 52, 6, 0.3, 2.84); stroke(c, INK, 2.6); }
    }, DOTS * 0.9);
  }

  // ---------- the farm ----------
  function rnd(i) { var x = Math.sin(i * 73.31 + 5.7) * 43758.5453; return x - Math.floor(x); }
  function farm(c, w, h, sky, U) {        // sky: where the meadow starts
    var g = c.createLinearGradient(0, 0, 0, sky), i, x, y; g.addColorStop(0, '#58b7e6'); g.addColorStop(1, '#d8f3fb'); c.fillStyle = g; c.fillRect(0, 0, w, sky + 4);
    var sx = w * 0.84, sy = sky * 0.3; K.disc(c, sx, sy, 46 * U, 'rgba(255,240,160,.35)'); K.disc(c, sx, sy, 32 * U, '#ffe56b');
    for (i = 0; i < 3 + w / 260; i++) { x = (i * 0.37 + 0.08) % 1 * w; y = sky * (0.2 + 0.4 * rnd(i + 2)); [[0, 0, 20], [20, 5, 15], [-20, 6, 14], [36, 10, 9]].forEach(function (b) { K.disc(c, x + b[0] * U, y + b[1] * U, b[2] * U, 'rgba(255,255,255,.92)'); }); }
    [['#a5dc86', 44, 210, 0], ['#8bcf6d', 24, 150, 2]].forEach(function (l) { c.fillStyle = l[0]; c.beginPath(); c.moveTo(0, sky + 6); for (x = 0; x <= w + 10; x += 10) c.lineTo(x, sky - (l[1] * (0.6 + 0.4 * Math.sin(x / (l[2] * U) + l[3]))) * U); c.lineTo(w, sky + 6); c.fill(); });
    var bx = w * 0.12, by = sky - 14 * U; c.fillStyle = '#d9483f'; c.fillRect(bx - 24 * U, by - 30 * U, 48 * U, 34 * U); c.fillStyle = '#8b3a36'; c.beginPath(); c.moveTo(bx - 30 * U, by - 28 * U); c.lineTo(bx - 17 * U, by - 48 * U); c.lineTo(bx + 17 * U, by - 48 * U); c.lineTo(bx + 30 * U, by - 28 * U); c.fill(); c.fillStyle = '#fff'; c.fillRect(bx - 9 * U, by - 18 * U, 18 * U, 22 * U); c.fillStyle = '#b8392f'; c.fillRect(bx - 7 * U, by - 16 * U, 14 * U, 20 * U);
    g = c.createLinearGradient(0, sky, 0, h); g.addColorStop(0, '#93d66b'); g.addColorStop(1, '#5fb552'); c.fillStyle = g; c.fillRect(0, sky, w, h - sky);
    for (i = 0; i < w * (h - sky) / 2600; i++) { x = rnd(i + 11) * w; y = sky + 8 + rnd(i + 511) * (h - sky); if (i % 4) curve(c, [x, y, x + 1, y - 5, x + 3, y - 8], i % 2 ? 'rgba(255,255,220,.35)' : 'rgba(40,120,50,.28)', 2); else { var f = ['#fff', '#ffe27a', '#ffb1d0'][i % 3]; for (var k = 0; k < 5; k++) K.disc(c, x + Math.cos(k * 1.257) * 2.6, y + Math.sin(k * 1.257) * 2.6, 2, f); K.disc(c, x, y, 1.7, '#f7a823'); } }
  }
  function nest(c, x, y, w) {
    c.drawImage(K.pic('nest', 100, 60, function (g) { K.oval(g, 50, 40, 46, 17, 'rgba(20,70,30,.2)'); K.oval(g, 50, 34, 45, 18, '#b9803f'); K.oval(g, 50, 30, 38, 12, '#8a5a2b'); for (var i = 0; i < 60; i++) { var a = rnd(i) * 6.28, r = 0.86 + rnd(i + 90) * 0.2, px = 50 + Math.cos(a) * 42 * r, py = 34 + Math.sin(a) * 15 * r; g.beginPath(); g.moveTo(px - 6, py + rnd(i + 5) * 5 - 2); g.lineTo(px + 6, py - rnd(i + 6) * 5 + 2); stroke(g, ['#e8b765', '#d39a4a', '#f3cd84'][i % 3], 2.2); } }, DOTS), x - w / 2, y - w * 0.36, w, w * 0.6);
  }
  function gate(c, x, y, w, open) {
    var s = w / 80;
    c.drawImage(K.pic('gate' + (open ? 1 : 0), 80, 64, function (g) { g.translate(40, 55); drawGate(g, open); }, DOTS), x - 40 * s, y - 55 * s, 80 * s, 64 * s);
  }
  function drawGate(c, open) {
    K.oval(c, 0, 1, 36, 6, 'rgba(20,70,30,.2)'); c.fillStyle = '#a86f3c'; [-32, 26].forEach(function (p) { K.box(c, p, -50, 7, 52, 3); c.fill(); });
    c.fillStyle = open ? '#ffd98a' : '#d99a5a'; [-42, -28, -14].forEach(function (q) { K.box(c, -28, q, 57, 8, 3); c.fill(); }); c.beginPath(); c.moveTo(-24, -8); c.lineTo(25, -38); stroke(c, open ? '#ffd98a' : '#d99a5a', 6);
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(-4, -30); c.lineTo(8, -21); c.lineTo(-4, -12); c.fill();
  }
  root.Draw = { draw: draw, pic: pic, put: put, badge: badge, note: note, coin: coin, guest: guest, farm: farm, nest: nest, gate: gate, SCALE: SCALE };
})(window);
return window.Draw;
},
knock: function (window) {
/* Knock It Off! The rules: two cats at a table, everything must go over the other cat's edge. No page or canvas here.
 * Units: the table is 10 wide and 15 long. Side 0 sits at the bottom (y = 15), side 1 at the top (y = 0). */
(function (root) {
  'use strict';
  var W = 10, H = 15, STEP = 1 / 240, GOAL = 7, FAST = 27, PAW = 0.98;

  // r size, m weight, slow how quickly it stops, bounce, worth points
  var KINDS = {
    mug:    { r: 0.78, m: 1.3, slow: 0.62, bounce: 0.72, worth: 1 },
    yarn:   { r: 0.74, m: 0.7, slow: 0.26, bounce: 0.95, worth: 1 },
    jar:    { r: 0.88, m: 1.6, slow: 0.6,  bounce: 0.6,  worth: 1 },    // a hard hit breaks it into three cookies
    cookie: { r: 0.5,  m: 0.4, slow: 0.42, bounce: 0.8,  worth: 1 },
    fish:   { r: 0.72, m: 0.9, slow: 0.2,  bounce: 0.85, worth: 2 },    // still alive, swims about on its own
    plant:  { r: 0.95, m: 2.4, slow: 0.8,  bounce: 0.5,  worth: 1 },
    balloon: { r: 1,   m: 0.35, slow: 1.5, bounce: 1,    worth: 1 },    // light, stops soon: it takes several swats
    ice:    { r: 0.72, m: 0.9, slow: 0.03, bounce: 0.97, worth: 1 },    // never slows down
    cake:   { r: 1.08, m: 3,   slow: 0.95, bounce: 0.3,  worth: 3 },
    mouse:  { r: 0.66, m: 0.8, slow: 0.4,  bounce: 0.9,  worth: 2 }     // a wind-up toy that drives by itself
  };
  // posts: [x, y, 'jelly'] kicks things away. susan: a turntable [x, y, radius, turns this fast]. fan: a wind across the
  // table that changes sides. gap: the opening at both ends (GAP if nothing is said).
  // most: how many things at once at most (3 if nothing is said).
  // quick: top speed of the paw; eye: seconds between looks; miss: how badly it aims; back: how well it guards
  var LEVELS = [
    { name: 'Biscuit',   cat: 0, table: 0, things: ['mug', 'yarn'], quick: 4.6, eye: 0.56, miss: 3.49, most: 2 },
    { name: 'Mittens',   cat: 1, table: 0, things: ['mug', 'yarn', 'plant'], quick: 5.3, eye: 0.52, miss: 3.36, most: 2 },
    { name: 'Pickle',    cat: 2, table: 1, things: ['yarn', 'jar', 'mug'], quick: 6, eye: 0.49, miss: 3.25, most: 2, tuna: 1 },
    { name: 'Duchess',   cat: 3, table: 2, things: ['mug', 'plant', 'yarn', 'jar'], quick: 6.6, eye: 0.46, miss: 3.14, most: 2, posts: [[3, 7.5], [7, 7.5]] },
    { name: 'Tofu',      cat: 4, table: 3, things: ['fish', 'yarn', 'mug'], quick: 7, eye: 0.43, miss: 3.06, most: 2, tuna: 1, slip: 0.55 },
    { name: 'Marmalade', cat: 5, table: 1, things: ['jar', 'yarn', 'plant', 'fish'], quick: 7.5, eye: 0.41, miss: 2.98, most: 2, scare: 1 },
    { name: 'Sir Paws',  cat: 6, table: 2, things: ['mug', 'jar', 'fish'], quick: 7.9, eye: 0.39, miss: 2.9, tuna: 1, posts: [[5, 7.5]] },
    { name: 'Noodle',    cat: 7, table: 0, things: ['yarn', 'yarn', 'fish', 'jar'], quick: 8.3, eye: 0.38, miss: 2.82, scare: 1, tuna: 1 },
    { name: 'Zelda',     cat: 8, table: 3, things: ['fish', 'mug', 'jar'], quick: 8.7, eye: 0.36, miss: 2.76, slip: 0.45, posts: [[2.4, 7.5], [7.6, 7.5]] },
    { name: 'Boss Cat',  cat: 9, table: 4, things: ['mug', 'yarn', 'jar', 'fish', 'plant'], quick: 9.2, eye: 0.34, miss: 2.66, scare: 1, tuna: 1 },
    // out and about
    { name: 'Peaches', cat: 10, table: 5, things: ['balloon', 'mug', 'yarn'], quick: 9.6, eye: 0.33, miss: 2.6, tip: 'Swat the balloon again and again' },
    { name: 'Captain Whiskers', cat: 11, table: 6, things: ['fish', 'mug', 'jar'], quick: 10, eye: 0.32, miss: 2.52, fan: 6, tuna: 1, tip: 'The wind changes sides' },
    { name: 'Chef Chili', cat: 12, table: 7, things: ['cake', 'mug', 'jar'], quick: 10.4, eye: 0.3, miss: 2.44, tuna: 1, tip: 'Cake is worth 3!' },
    { name: 'Vinyl', cat: 13, table: 8, things: ['mug', 'yarn', 'jar', 'cake'], quick: 11.1, eye: 0.28, miss: 2.33, susan: [5, 7.5, 2.3, 3], tip: 'The table turns!' },
    { name: 'Frost', cat: 14, table: 3, things: ['ice', 'fish', 'yarn'], quick: 11.3, eye: 0.27, miss: 2.28, scare: 1, tip: 'Ice never slows down' },
    // the cat palace
    { name: 'Professor Purr', cat: 15, table: 7, things: ['mouse', 'yarn', 'jar'], quick: 11.9, eye: 0.26, miss: 2.17, posts: [[2.6, 7.5, 'jelly'], [7.4, 7.5, 'jelly']], tip: 'Jelly kicks, mice drive' },
    { name: 'Luna', cat: 16, table: 8, things: ['balloon', 'ice', 'cake'], quick: 13, eye: 0.23, miss: 1.98, gap: [1.1, 8.9], tuna: 1, tip: 'A wide edge to guard' },
    { name: 'Tango', cat: 17, table: 5, things: ['mouse', 'fish', 'plant'], quick: 13.3, eye: 0.22, miss: 1.93, fan: 9, scare: 1, posts: [[5, 7.5, 'jelly']] },
    { name: 'Count Meowt', cat: 18, table: 6, things: ['mouse', 'jar', 'cake', 'ice'], quick: 14.2, eye: 0.2, miss: 1.76, susan: [5, 7.5, 2.6, -3.2], tuna: 1, scare: 1 },
    { name: 'Queen Cleo', cat: 19, table: 9, things: ['cake', 'mouse', 'ice', 'fish', 'jar'], quick: 16.3, eye: 0.16, miss: 1.39, posts: [[2.2, 7.5, 'jelly'], [7.8, 7.5, 'jelly']], susan: [5, 7.5, 1.7, 3], tuna: 1, scare: 1, tip: 'Bow to the Queen. Then win.' }
  ];
  var GAP = [1.9, 8.1];
  var DUO = { name: '', cat: 5, table: 1, things: ['mug', 'yarn', 'jar', 'fish', 'plant'], tuna: 1, scare: 1 };

  function newGame(level, rand) {
    return { level: level, rand: rand || Math.random, t: 0, score: [0, 0], things: [], events: [], id: 0, cuke: null, tuna: null, gap: level.gap || GAP, wind: 0, quiet: 0, over: false, wait: 0.9, serve: 0, nextScare: 14, nextTuna: 9, bag: [],
      paws: [paw(0), paw(1)] };
  }
  function paw(side) { var y = side ? 1.6 : H - 1.6; return { side: side, x: 5, y: y, tx: 5, ty: y, vx: 0, vy: 0, r: PAW, big: 0, scared: 0, hit: 0, quick: 60 }; }

  function add(g, kind, x, y, vx, vy) {
    var k = KINDS[kind], o = { id: ++g.id, kind: kind, x: x, y: y, vx: vx || 0, vy: vy || 0, r: k.r, m: k.m, a: g.rand() * 6.28, va: (g.rand() - 0.5) * 3, stay: 0, free: 0, side: -1, turn: g.rand() * 6.28, fresh: 0.35 };
    g.things.push(o); return o;
  }
  function serve(g) {
    if (!g.bag.length) g.bag = g.level.things.slice().sort(function () { return g.rand() - 0.5; });
    var to = g.serve ? -1 : 1;       // slides towards the one who just lost a point
    add(g, g.bag.pop(), 5 + (g.rand() - 0.5) * 3, H / 2, (g.rand() - 0.5) * 4, to * (1.6 + g.rand()));
    g.events.push({ type: 'serve' }); g.quiet = 0;
  }
  // How many things may be on the table: more as the match goes on, and when nothing has fallen for a while.
  function wanted(g) { var s = g.score[0] + g.score[1]; return Math.min(g.level.most || 3, 1 + (s >= 4 ? 1 : 0) + (g.quiet > 11 ? 1 : 0)); }

  function hitCircle(o, x, y, r, bounce) {      // something that does not move
    var dx = o.x - x, dy = o.y - y, d = Math.sqrt(dx * dx + dy * dy) || 0.001, over = o.r + r - d;
    if (over <= 0) return 0;
    dx /= d; dy /= d; o.x += dx * over; o.y += dy * over;
    var v = o.vx * dx + o.vy * dy;
    if (v < 0) { o.vx -= (1 + bounce) * v * dx; o.vy -= (1 + bounce) * v * dy; return -v; }
    return 0;
  }
  function limit(o) { var v = Math.sqrt(o.vx * o.vx + o.vy * o.vy); if (v > FAST) { o.vx *= FAST / v; o.vy *= FAST / v; } }

  function movePaw(g, p, dt) {
    p.big = Math.max(0, p.big - dt); p.scared = Math.max(0, p.scared - dt); p.hit = Math.max(0, p.hit - dt);
    var want = PAW * (p.big > 0 ? 1.55 : 1); p.r += (want - p.r) * Math.min(1, dt * 12);
    var tx = p.tx, ty = p.ty, quick = p.quick;
    if (p.scared > 0) { tx = 5; ty = p.side ? 0.2 : H - 0.2; quick = 30; }
    tx = Math.max(p.r * 0.7, Math.min(W - p.r * 0.7, tx));
    ty = p.side ? Math.max(0.2, Math.min(H / 2, ty)) : Math.min(H - 0.2, Math.max(H / 2, ty));
    var dx = tx - p.x, dy = ty - p.y, d = Math.sqrt(dx * dx + dy * dy), go = Math.min(d, quick * dt, d * Math.min(1, dt * 45));
    if (d > 1e-5) { dx *= go / d; dy *= go / d; } else dx = dy = 0;
    p.vx += (dx / dt - p.vx) * 0.35; p.vy += (dy / dt - p.vy) * 0.35; p.x += dx; p.y += dy;
  }
  function smack(g, p, o) {
    var dx = o.x - p.x, dy = o.y - p.y, d = Math.sqrt(dx * dx + dy * dy) || 0.001, over = o.r + p.r - d;
    if (over <= 0) return;
    dx /= d; dy /= d; o.x += dx * over; o.y += dy * over;
    var v = (o.vx - p.vx) * dx + (o.vy - p.vy) * dy;
    if (v < 0) {
      var push = -(1 + KINDS[o.kind].bounce * 0.75) * v / (0.75 + o.m * 0.25);
      o.vx += push * dx; o.vy += push * dy; o.va = (g.rand() - 0.5) * Math.min(14, push); limit(o); if (push > 4) o.stay = 0;
      if (push > 1.5) g.events.push({ type: 'hit', x: o.x - dx * o.r, y: o.y - dy * o.r, hard: Math.min(1, push / 24), side: p.side, kind: o.kind });
      if (p.hit < 0.1) p.hit = 0.25;
      if (o.kind === 'jar' && push > 15 && o.fresh <= 0) crack(g, o);
    }
  }
  function crack(g, o) {
    o.gone = true; g.events.push({ type: 'crack', x: o.x, y: o.y });
    var a = Math.atan2(o.vy, o.vx), v = Math.sqrt(o.vx * o.vx + o.vy * o.vy) * 0.75;
    [-0.5, 0, 0.5].forEach(function (k) { add(g, 'cookie', o.x + Math.cos(a + k * 2) * 0.5, o.y + Math.sin(a + k * 2) * 0.5, Math.cos(a + k) * v, Math.sin(a + k) * v); });
  }
  function cukeSpots(c) { var x = Math.cos(c.a), y = Math.sin(c.a); return [[c.x - x * 0.95, c.y - y * 0.95], [c.x, c.y], [c.x + x * 0.95, c.y + y * 0.95]]; }

  function step(g, dt) {
    if (g.over) return;
    g.t += dt; g.quiet += dt; g.wait -= dt;
    var i, j, o, q, p, k;
    if (g.things.length < wanted(g) && g.wait <= 0) { serve(g); g.wait = 0.9; }
    for (i = 0; i < 2; i++) movePaw(g, g.paws[i], dt);
    // tuna: the first paw there grows
    if (g.level.tuna && !g.tuna && g.t > g.nextTuna) { g.tuna = { x: 1.6 + g.rand() * 6.8, y: H / 2, t: 0 }; g.events.push({ type: 'tuna' }); }
    if (g.tuna) {
      g.tuna.t += dt;
      for (i = 0; i < 2 && g.tuna; i++) { p = g.paws[i]; if (Math.hypot(p.x - g.tuna.x, p.y - g.tuna.y) < p.r + 0.35) { p.big = 7; g.events.push({ type: 'big', side: i, x: g.tuna.x, y: g.tuna.y }); g.tuna = null; g.nextTuna = g.t + 15; } }
      if (g.tuna && g.tuna.t > 9) { g.tuna = null; g.nextTuna = g.t + 10; }
    }
    // the cucumber: cats cannot stand it
    if (g.level.scare && !g.cuke && g.t > g.nextScare) { var left = g.rand() < 0.5; g.cuke = { x: left ? -2 : W + 2, y: H / 2 + (g.rand() - 0.5) * 2.4, vx: left ? 1.5 : -1.5, a: g.rand() * 3, t: 0 }; g.events.push({ type: 'cuke' }); }
    if (g.cuke) {
      q = g.cuke; q.t += dt; q.x += q.vx * dt; q.a += dt * 1.5;
      var spots = cukeSpots(q);
      for (i = 0; i < 2; i++) { p = g.paws[i]; for (j = 0; j < 3; j++) if (!p.scared && Math.hypot(p.x - spots[j][0], p.y - spots[j][1]) < p.r * 0.85 + 0.42) { p.scared = 1.3; g.events.push({ type: 'scared', side: i, x: p.x, y: p.y }); } }
      if (q.x < -2.5 || q.x > W + 2.5) { g.cuke = null; g.nextScare = g.t + 13; }
    }
    g.wind = g.level.fan ? g.level.fan * Math.max(-1, Math.min(1, 2.5 * Math.sin(g.t * 0.9))) : 0;
    for (i = 0; i < g.things.length; i++) {
      o = g.things[i]; k = KINDS[o.kind]; o.fresh -= dt; o.free -= dt;
      if (o.gone) continue;
      var slow = Math.exp(-k.slow * (g.level.slip || 1) * dt); o.vx *= slow; o.vy *= slow; o.va *= slow; o.a += o.va * dt;
      if (o.kind === 'fish') { o.turn += (g.rand() - 0.5) * 9 * dt; o.vx += Math.cos(o.turn) * 3.2 * dt; o.vy += Math.sin(o.turn) * 3.2 * dt; }
      if (o.kind === 'mouse') { o.turn += Math.sin(g.t * 1.7 + o.id) * 1.4 * dt; o.vx += Math.cos(o.turn) * 6.5 * dt; o.vy += Math.sin(o.turn) * 6.5 * dt; }
      if (g.wind) o.vx += g.wind / (0.6 + o.m) * dt;
      if (g.level.susan) {                            // carried round by the turntable, and slowly off it
        q = g.level.susan; var rx = o.x - q[0], ry = o.y - q[1];
        if (rx * rx + ry * ry < q[2] * q[2]) { o.vx += (-ry * q[3] - o.vx) * 1.1 * dt + rx * 1.6 * dt; o.vy += (rx * q[3] - o.vy) * 1.1 * dt + ry * 1.6 * dt; o.va += (q[3] - o.va) * dt; }
      }
      // nobody may sit on it: after a while it slides towards your own edge
      var side = o.y > H / 2 ? 0 : 1;
      if (side !== o.side) { o.side = side; o.stay = 0; }
      o.stay += dt;
      if (o.stay > 4) { var pull = Math.min(7, (o.stay - 4) * 2) * dt; o.vy += (side ? -pull : pull); if (o.x < g.gap[0] + o.r) o.vx += pull; if (o.x > g.gap[1] - o.r) o.vx -= pull; }
      o.x += o.vx * dt; o.y += o.vy * dt;
      if (o.x < o.r) { o.x = o.r; if (o.vx < 0) { bump(g, o, -o.vx); o.vx *= -k.bounce; } o.turn = Math.PI - o.turn; }
      if (o.x > W - o.r) { o.x = W - o.r; if (o.vx > 0) { bump(g, o, o.vx); o.vx *= -k.bounce; } o.turn = Math.PI - o.turn; }
      ends(g, o, k);
      if (g.level.posts) g.level.posts.forEach(function (s) { var soft = s[2] === 'jelly', v = hitCircle(o, s[0], s[1], soft ? 0.8 : 0.62, soft ? 1.35 : 0.95); if (soft && v) limit(o); if (v > (soft ? 0.5 : 1.5)) g.events.push({ type: 'post', jelly: soft, x: s[0], y: s[1], hard: Math.min(1, v / 15) }); });
      if (g.cuke) cukeSpots(g.cuke).forEach(function (s) { hitCircle(o, s[0], s[1], 0.45, 0.8); });
      for (j = 0; j < 2; j++) if (!g.paws[j].scared && !(o.free > 0)) smack(g, g.paws[j], o);
      for (j = 0; j < i; j++) if (!g.things[j].gone) knock(g, o, g.things[j]);
      o.x = Math.max(o.r, Math.min(W - o.r, o.x));
      if (o.x < g.gap[0] || o.x > g.gap[1]) o.y = Math.max(o.r, Math.min(H - o.r, o.y));
      // squeezed into a corner by a paw: it slips out under it
      for (j = 0; j < 2; j++) { p = g.paws[j]; if (!(o.free > 0) && !p.scared && Math.hypot(o.x - p.x, o.y - p.y) < (o.r + p.r) * 0.8) { o.free = 0.3; o.vx = o.x < 5 ? 9 : -9; o.vy = (o.y > H / 2 ? -1 : 1) * (1 + g.rand() * 3); } }
      if (o.y > H + 0.15 || o.y < -0.15) fall(g, o);
      if (g.over) break;
    }
    for (i = g.things.length - 1; i >= 0; i--) if (g.things[i].gone) g.things.splice(i, 1);
  }
  function bump(g, o, v) { if (v > 2) g.events.push({ type: 'bump', x: o.x, y: o.y, hard: Math.min(1, v / 20) }); }
  // The ends of the table: a rim in the corners, open in the middle.
  function ends(g, o, k) {
    var low = o.y > H / 2, edge = low ? H : 0, dir = low ? 1 : -1, d = (edge - o.y) * dir;
    if (d >= o.r) return;
    if (o.x > g.gap[0] && o.x < g.gap[1]) {      // through the opening, past the two corners of the rim
      hitCircle(o, g.gap[0], edge, 0.02, k.bounce); hitCircle(o, g.gap[1], edge, 0.02, k.bounce); return;
    }
    o.y = edge - dir * o.r; if (o.vy * dir > 0) { bump(g, o, Math.abs(o.vy)); o.vy *= -k.bounce; o.turn = -o.turn; }
  }
  function knock(g, a, b) {
    var dx = a.x - b.x, dy = a.y - b.y, d = Math.sqrt(dx * dx + dy * dy) || 0.001, over = a.r + b.r - d;
    if (over <= 0) return;
    dx /= d; dy /= d; var all = a.m + b.m;
    a.x += dx * over * b.m / all; a.y += dy * over * b.m / all; b.x -= dx * over * a.m / all; b.y -= dy * over * a.m / all;
    var v = (a.vx - b.vx) * dx + (a.vy - b.vy) * dy;
    if (v >= 0) return;
    var j = -1.8 * v / all; a.vx += j * b.m * dx; a.vy += j * b.m * dy; b.vx -= j * a.m * dx; b.vy -= j * a.m * dy; limit(a); limit(b);
    if (v < -2) g.events.push({ type: 'bump', x: a.x - dx * a.r, y: a.y - dy * a.r, hard: Math.min(1, -v / 20) });
  }
  function fall(g, o) {
    var by = o.y > H / 2 ? 1 : 0, n = KINDS[o.kind].worth;      // over your edge is a point for the other one
    o.gone = true; g.score[by] = Math.min(GOAL, g.score[by] + n); g.serve = by; g.quiet = 0; g.wait = Math.max(g.wait, 0.7);
    g.events.push({ type: 'fall', by: by, kind: o.kind, x: o.x, y: o.y, vx: o.vx, vy: o.vy, n: n });
    if (g.score[by] >= GOAL) { g.over = true; g.winner = by; g.events.push({ type: 'over', by: by }); }
  }

  // ---------- the other cat ----------
  // Looks at the table now and then, picks the most urgent thing, gets behind it and swats it.
  function mind(side, how) { return { side: side, how: how, t: 0, goal: null, off: 0 }; }
  function think(g, m, dt) {
    var p = g.paws[m.side], up = m.side ? 1 : -1, home = m.side ? 0 : H, how = m.how;
    function dist(y) { return (y - home) * up; }         // how far from my own edge
    m.t -= dt;
    if (m.t <= 0) {
      m.t = how.eye * (0.7 + g.rand() * 0.6); m.goal = null; m.off = (g.rand() - 0.5) * how.miss;
      var best = 1e9;
      g.things.forEach(function (o) {
        var d = dist(o.y), v = -o.vy * up, when = v > 0.5 ? d / v : 3 + d * 0.25;
        if (d > H / 2 + 0.4 && v < 1) return;
        if (when < best) { best = when; m.goal = o; }
      });
      if (!m.goal && g.tuna && how.quick > 9) m.goal = g.tuna;
    }
    p.quick = how.quick;
    var o = m.goal;
    if (!o || o.gone) { p.tx = 5 + m.off * 0.6; p.ty = home + up * 2.1; return; }
    if (o === g.tuna) { p.tx = o.x; p.ty = o.y; return; }
    var d = dist(o.y), late = 0.09, ox = o.x + o.vx * late + m.off * 0.32, oy = o.y + o.vy * late;
    if (g.cuke && Math.hypot(g.cuke.x - ox, g.cuke.y - oy) < 2.2 && how.quick > 14) { p.tx = 5; p.ty = home + up * 2; return; }
    if (d > H / 2 + 0.2) { p.tx = 5 + (o.x - 5) * 0.75 + m.off * 0.4; p.ty = home + up * 1.9; return; }
    if (dist(p.y) < d - 0.35 && Math.abs(p.x - ox) < 1.5) { p.tx = ox; p.ty = oy + up * 1.8; p.quick = how.quick * 1.25; }          // behind it: swat
    else { p.tx = ox; p.ty = home + up * Math.max(0.6, Math.min(2.4, d - 1.9)); }
  }

  function stars(g) { return g.winner !== 0 ? 0 : g.score[1] <= 2 ? 3 : g.score[1] <= 4 ? 2 : 1; }
  // Points for a won match: a clean table counts, later cats are worth more, and quick helps a little.
  function points(n, g) { return 100 + n * 20 + (GOAL - g.score[1]) * 20 + Math.max(0, Math.round(60 - g.t) ) ; }

  var api = { W: W, H: H, STEP: STEP, GOAL: GOAL, PAW: PAW, KINDS: KINDS, LEVELS: LEVELS, DUO: DUO, newGame: newGame, step: step, add: add, mind: mind, think: think, cukeSpots: cukeSpots, stars: stars, points: points };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(window);
/* Knock It Off! How it looks: the kitchen and the table (drawn once), cats, paws and all the things. */
(function (root) {
  'use strict';
  var R = root.Rules, K = root.PlayKit;
  var CATS = [
    { fur: '#f2c98f', dark: '#d99b54', light: '#fff1da', eye: '#7cc46b', mark: 'plain' },
    { fur: '#8d95a3', dark: '#646c7b', light: '#ffffff', eye: '#ffd25a', mark: 'tabby' },
    { fur: '#3e3a4a', dark: '#26232f', light: '#5c566c', eye: '#b8ec5a', mark: 'plain' },
    { fur: '#fdf6ec', dark: '#e3d3bf', light: '#ffffff', eye: '#6fb9f2', mark: 'fluff' },
    { fur: '#ffffff', dark: '#e1e4ea', light: '#ffffff', eye: '#6cc7b0', mark: 'patch' },
    { fur: '#f59a45', dark: '#d06a1d', light: '#ffe9cc', eye: '#8fd06a', mark: 'tabby' },
    { fur: '#4a4656', dark: '#2d2a37', light: '#ffffff', eye: '#ffcf4a', mark: 'tux' },
    { fur: '#e8d5bb', dark: '#6b4a3a', light: '#fff6e8', eye: '#5aa9ee', mark: 'siam' },
    { fur: '#b98cc9', dark: '#8a5c9e', light: '#f3e4f8', eye: '#ffe066', mark: 'tabby' },
    { fur: '#6b5a4e', dark: '#42352d', light: '#d8c4ad', eye: '#ff8a4a', mark: 'boss' },
    { fur: '#ffc9a8', dark: '#ee9d76', light: '#fff3e6', eye: '#5fbf9a', mark: 'plain', wear: 'bow' },
    { fur: '#c9793f', dark: '#8f4d22', light: '#ffe6c9', eye: '#8fd06a', mark: 'tabby', wear: 'pirate' },
    { fur: '#e0613f', dark: '#a83a22', light: '#ffe0cc', eye: '#ffd94f', mark: 'tabby', wear: 'chef' },
    { fur: '#54506a', dark: '#35314a', light: '#8f8aa8', eye: '#5fe0d0', mark: 'plain', wear: 'phones' },
    { fur: '#cfe6f5', dark: '#93bcd8', light: '#ffffff', eye: '#4f8fe0', mark: 'fluff', wear: 'scarf' },
    { fur: '#a89a86', dark: '#75685a', light: '#f4ead8', eye: '#8fcf8a', mark: 'tabby', wear: 'glasses' },
    { fur: '#4a4f9a', dark: '#2f3370', light: '#8f94d8', eye: '#ffe27a', mark: 'plain', wear: 'moon' },
    { fur: '#ffffff', dark: '#d9d4cc', light: '#ffffff', eye: '#7cc46b', mark: 'patch', wear: 'rose' },
    { fur: '#8a8496', dark: '#5a5468', light: '#c9c4d4', eye: '#ff6a5c', mark: 'plain', wear: 'count' },
    { fur: '#e9c27a', dark: '#b88a3a', light: '#fff0cc', eye: '#3fc4d0', mark: 'plain', wear: 'crown' }
  ];
  // Hats and such, on top of the face. The head is 60 wide and 48 high around (0, 4).
  var WEAR = {
    bow: function (c) { [-1, 1].forEach(function (k) { K.oval(c, k * 15, -46, 15, 10, '#d9486a', k * 0.35); K.oval(c, k * 14, -47, 8, 4.5, '#ff8aa5', k * 0.35); }); K.disc(c, 0, -46, 7, '#a82f50'); },
    pirate: function (c) {
      c.strokeStyle = '#2b2436'; c.lineWidth = 5; c.beginPath(); c.moveTo(-54, -18); c.lineTo(56, 8); c.stroke(); K.oval(c, 26, -2, 17, 17, '#2b2436');
      c.fillStyle = '#2b2436'; c.beginPath(); c.moveTo(-52, -30); c.quadraticCurveTo(-46, -74, 0, -76); c.quadraticCurveTo(46, -74, 52, -30); c.quadraticCurveTo(0, -50, -52, -30); c.fill(); c.strokeStyle = '#ffcf4a'; c.lineWidth = 4; c.beginPath(); c.moveTo(-50, -31); c.quadraticCurveTo(0, -51, 50, -31); c.stroke();
      c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.moveTo(-11, -66); c.lineTo(11, -54); c.moveTo(11, -66); c.lineTo(-11, -54); c.stroke(); K.disc(c, 0, -62, 6.5, '#fff'); },
    chef: function (c) { [[-20, -62, 14], [20, -62, 14], [0, -68, 16]].forEach(function (b) { K.disc(c, b[0], b[1], b[2], '#d9d4cc'); K.disc(c, b[0], b[1] - 1, b[2] - 2, '#fff'); }); c.fillStyle = '#fff'; c.fillRect(-24, -62, 48, 20); c.fillStyle = '#e2523f'; K.box(c, -27, -46, 54, 9, 4); c.fill(); },
    phones: function (c) { c.strokeStyle = '#ff5c98'; c.lineWidth = 8; c.beginPath(); c.arc(0, 2, 61, 3.5, 5.92); c.stroke(); [-1, 1].forEach(function (k) { K.oval(c, k * 60, 4, 12, 19, '#c23470'); K.oval(c, k * 61, 4, 7, 13, '#ff9cc4'); }); },
    scarf: function (c) { c.fillStyle = '#e2523f'; K.box(c, -46, 42, 92, 17, 8); c.fill(); K.box(c, 16, 46, 17, 21, 5); c.fill(); c.fillStyle = '#fff'; [-34, -14, 6].forEach(function (x) { c.fillRect(x, 42, 8, 17); }); c.strokeStyle = '#fff'; c.lineWidth = 3.5; for (var i = 0; i < 3; i++) { var a = i * 1.047; c.beginPath(); c.moveTo(Math.cos(a) * 10, -32 + Math.sin(a) * 10); c.lineTo(-Math.cos(a) * 10, -32 - Math.sin(a) * 10); c.stroke(); } },
    glasses: function (c) { c.strokeStyle = '#4a2f2a'; c.lineWidth = 4.5; [-26, 26].forEach(function (x) { c.beginPath(); c.arc(x, -2, 20, 0, 7); c.stroke(); }); c.beginPath(); c.moveTo(-6, -4); c.quadraticCurveTo(0, -9, 6, -4); c.stroke(); c.fillStyle = '#2f3a5f'; c.beginPath(); c.moveTo(0, -78); c.lineTo(48, -62); c.lineTo(0, -46); c.lineTo(-48, -62); c.fill(); c.fillRect(-22, -58, 44, 15); c.strokeStyle = '#ffcf4a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -62); c.lineTo(38, -58); c.lineTo(38, -42); c.stroke(); K.disc(c, 38, -40, 4.5, '#ffcf4a'); },
    moon: function (c) { K.disc(c, 0, -31, 11, '#ffe27a'); K.disc(c, 5, -34, 9.5, CATS[16].fur); [[-38, -20, 3], [40, -22, 3.4], [-48, 14, 2.4], [50, 8, 2.4], [-22, -36, 2]].forEach(function (d) { K.disc(c, d[0], d[1], d[2], '#ffe9a8'); }); },
    rose: function (c) { K.disc(c, -42, -44, 14, '#b02040'); K.disc(c, -43, -46, 10, '#e2405a'); K.disc(c, -44, -47, 5, '#ff8a9a'); K.oval(c, -26, -40, 9, 4.5, '#4fa84c', 0.5); K.oval(c, -52, -30, 9, 4.5, '#4fa84c', 2); },
    count: function (c) { c.fillStyle = '#a81f38'; c.beginPath(); c.moveTo(-72, 14); c.lineTo(-42, 64); c.lineTo(42, 64); c.lineTo(72, 14); c.quadraticCurveTo(48, 46, 0, 52); c.quadraticCurveTo(-48, 46, -72, 14); c.fill(); c.fillStyle = '#2b2436'; c.beginPath(); c.moveTo(-44, -26); c.quadraticCurveTo(-30, -50, 0, -46); c.quadraticCurveTo(30, -50, 44, -26); c.quadraticCurveTo(20, -36, 0, -18); c.quadraticCurveTo(-20, -36, -44, -26); c.fill(); c.fillStyle = '#fff'; [-8, 8].forEach(function (x) { c.beginPath(); c.moveTo(x - 4, 29); c.lineTo(x + 4, 29); c.lineTo(x, 40); c.fill(); }); K.disc(c, 0, 56, 6, '#ffcf4a'); },
    crown: function (c) { c.fillStyle = '#ffd23f'; c.strokeStyle = '#c98a12'; c.lineWidth = 3; c.beginPath(); c.moveTo(-30, -40); c.lineTo(-36, -70); c.lineTo(-17, -56); c.lineTo(0, -78); c.lineTo(17, -56); c.lineTo(36, -70); c.lineTo(30, -40); c.quadraticCurveTo(0, -48, -30, -40); c.fill(); c.stroke(); K.disc(c, 0, -54, 6, '#e2405a'); K.disc(c, -19, -50, 4, '#3fc4d0'); K.disc(c, 19, -50, 4, '#3fc4d0'); c.strokeStyle = '#2f3a7a'; c.lineWidth = 4; [-1, 1].forEach(function (k) { c.beginPath(); c.moveTo(k * 40, -4); c.quadraticCurveTo(k * 52, -2, k * 57, -12); c.stroke(); }); }
  };
  function rnd(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function tri(c, a, color) { c.fillStyle = color; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(a[2], a[3], a[4], a[5]); c.lineTo(a[6], a[7]); c.closePath(); c.fill(); }

  // ---------- cats: a face 130 x 120, looking straight at you ----------
  function face(c, n, mood) {
    var L = CATS[n], s, i;
    c.lineJoin = c.lineCap = 'round';
    for (s = -1; s < 2; s += 2) {
      c.save(); c.scale(s, 1);
      tri(c, [18, -38, 38, -66, 50, -60, 58, -10], L.mark === 'siam' ? L.dark : L.fur); c.strokeStyle = L.mark === 'siam' ? L.dark : L.fur; c.lineWidth = 6; c.stroke();
      tri(c, [28, -38, 40, -54, 46, -50, 49, -20], '#f4a6a6');
      if (n === 9) { c.fillStyle = '#7fb3c2'; if (s > 0) { c.beginPath(); c.moveTo(56, -52); c.lineTo(44, -44); c.lineTo(57, -40); c.fill(); } }
      c.restore();
    }
    if (L.mark === 'fluff') for (i = 0; i < 14; i++) { var a = 0.2 + i / 13 * 2.74; K.oval(c, Math.cos(a) * 58, 8 + Math.sin(a) * 42, 13, 9, L.dark, a); }
    K.oval(c, 0, 4, 60, 48, L.fur);
    c.save(); c.beginPath(); c.ellipse(0, 4, 60, 48, 0, 0, 7); c.clip();
    c.strokeStyle = L.dark; c.lineWidth = 8;
    if (L.mark === 'tabby' || L.mark === 'boss') [[0, -50, 0, -24], [-16, -50, -13, -29], [16, -50, 13, -29], [-66, 2, -46, 5], [66, 2, 46, 5], [-64, 19, -46, 18], [64, 19, 46, 18]].forEach(function (l) { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.stroke(); });
    if (L.mark === 'patch') { K.oval(c, -32, -22, 34, 30, '#3f3b48', 0.4); K.oval(c, 46, -34, 24, 20, '#e8954a', 0); }
    if (L.mark === 'siam') K.oval(c, 0, 14, 36, 34, L.dark);
    if (L.mark === 'tux') { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -26); c.lineTo(34, 52); c.lineTo(-34, 52); c.fill(); }
    c.restore();
    if (L.mark !== 'siam') { K.oval(c, -12, 24, 18, 14, L.light); K.oval(c, 12, 24, 18, 14, L.light); }
    K.oval(c, -43, 21, 9, 6, 'rgba(240,110,110,.35)'); K.oval(c, 43, 21, 9, 6, 'rgba(240,110,110,.35)');
    // eyes; the pupils are added live, so they can follow the things on the table
    if (mood === 'glee') { c.strokeStyle = L.mark === 'siam' || n === 2 || n === 6 ? '#fff' : '#33293a'; c.lineWidth = 6; [-26, 26].forEach(function (x) { c.beginPath(); c.arc(x, 4, 11, 3.5, 5.92); c.stroke(); }); }
    else [-26, 26].forEach(function (x) {
      var big = mood === 'shock' ? 1.22 : 1;
      K.oval(c, x, -2, 15.5 * big, 16.5 * big, '#33293a'); K.oval(c, x, -2, 13 * big, 14 * big, mood === 'shock' ? '#fff' : L.eye);
      if (mood === 'cross' || n === 9 && mood === 'ok') { c.fillStyle = n === 9 ? L.dark : L.fur; c.save(); c.translate(x, -13); c.rotate(x < 0 ? 0.32 : -0.32); c.fillRect(-20, -11, 40, 13); c.restore(); }
    });
    // nose, mouth, whiskers
    c.fillStyle = L.mark === 'siam' ? '#2f1f18' : '#e8747c'; c.beginPath(); c.moveTo(-7, 14); c.lineTo(7, 14); c.quadraticCurveTo(5, 21, 0, 22); c.quadraticCurveTo(-5, 21, -7, 14); c.fill();
    c.strokeStyle = L.mark === 'siam' ? '#f0dcc8' : '#5a4650'; c.lineWidth = 3;
    if (mood === 'shock') K.oval(c, 0, 34, 7, 9, '#7a2f3d');
    else if (mood === 'glee') { c.fillStyle = '#7a2f3d'; c.beginPath(); c.moveTo(-13, 26); c.quadraticCurveTo(0, 30, 13, 26); c.quadraticCurveTo(9, 43, 0, 43); c.quadraticCurveTo(-9, 43, -13, 26); c.fill(); K.oval(c, 0, 39, 6, 4, '#f08a92'); }
    else { c.beginPath(); c.moveTo(-12, 27); c.quadraticCurveTo(-6, 33, 0, 23); c.quadraticCurveTo(6, 33, 12, 27); c.stroke(); }
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2;
    [-1, 1].forEach(function (k) { [[-2, 16], [5, 22], [12, 28]].forEach(function (w) { c.beginPath(); c.moveTo(k * 34, w[1]); c.quadraticCurveTo(k * 56, w[1] - 4, k * 74, w[1] + w[0] - 6); c.stroke(); }); });
    if (n === 6) { c.strokeStyle = '#e9b93c'; c.lineWidth = 4; c.beginPath(); c.arc(26, -2, 18, 0, 7); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(40, 10); c.quadraticCurveTo(50, 30, 44, 50); c.stroke(); }
    if (n === 3) { [['-18', '#f07aa5']].forEach(function () { K.oval(c, -48, -46, 13, 8, '#f07aa5', 0.7); K.oval(c, -30, -56, 13, 8, '#f07aa5', -0.2); K.disc(c, -40, -50, 5, '#c94f7e'); }); }
    if (L.wear) WEAR[L.wear](c);
  }
  function cat(c, n, x, y, size, mood, look, turned) {
    var p = K.pic('cat' + n + mood, 164, 150, function (d) { d.translate(82, 82); face(d, n, mood); }, size / 164 * 2.2), k = size / 164;
    c.save(); c.translate(x, y); if (turned) c.rotate(Math.PI);
    c.drawImage(p, -82 * k, -82 * k, 164 * k, 150 * k);
    if (mood !== 'glee') {
      var a = Math.atan2(look[1] - y, look[0] - x) + (turned ? Math.PI : 0), dx = Math.cos(a) * 4 * k, dy = Math.sin(a) * 4 * k, r = mood === 'shock' ? 4.5 : 7.5;
      for (var s = -1; s < 2; s += 2) { if (CATS[n].wear === 'pirate' && s > 0) continue; K.oval(c, s * 26 * k + dx, -2 * k + dy, r * 0.8 * k, r * 1.15 * k, '#1f1826'); K.disc(c, s * 26 * k + dx - 3 * k, -6 * k + dy, 2.4 * k, '#fff'); }
    }
    c.restore();
  }
  // An arm from the edge of the table to the paw. Two lines and a picture, no more.
  function arm(c, n, x0, y0, x, y, r, side) {
    var L = CATS[n], dark = L.mark === 'siam', mx = (x0 + x) / 2 + (x - x0) * 0.12, my = (y0 + y) / 2;
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(40,20,20,.2)'; c.lineWidth = r * 1.35; c.beginPath(); c.moveTo(x0 + r * 0.25, y0 + r * 0.3); c.quadraticCurveTo(mx + r * 0.25, my + r * 0.3, x + r * 0.25, y + r * 0.3); c.stroke();
    c.strokeStyle = L.dark; c.lineWidth = r * 1.4; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x, y); c.stroke();
    c.strokeStyle = dark ? L.dark : L.fur; c.lineWidth = r * 1.18; c.stroke();
    var p = K.pic('paw' + n, 100, 100, function (d) {
      d.translate(50, 50); K.disc(d, 3, 6, 43, 'rgba(40,20,20,.2)');
      var f = dark ? L.dark : (L.mark === 'tux' || L.mark === 'tabby' || L.mark === 'boss') ? L.light : L.fur;
      K.disc(d, 0, 0, 43, dark ? '#4e3428' : L.dark); K.disc(d, 0, 0, 39.5, f);
      d.strokeStyle = dark ? '#4e3428' : L.dark; d.lineWidth = 4; d.lineCap = 'round';
      [-14, 0, 14].forEach(function (q) { d.beginPath(); d.moveTo(q * 1.05, -37 + Math.abs(q) * 0.25); d.lineTo(q, -17); d.stroke(); });
      K.oval(d, -8, -4, 17, 12, 'rgba(255,255,255,.22)', -0.4);
    }, r / 43 * 2.4), k = r / 43;
    c.save(); c.translate(x, y); c.rotate((side ? Math.PI : 0) + Math.max(-0.7, Math.min(0.7, (x - x0) / Math.max(60, Math.abs(y - y0)) * (side ? -1 : 1) * 0.8))); c.drawImage(p, -50 * k, -50 * k, 100 * k, 100 * k); c.restore();
  }

  // ---------- things, seen from above; 100 = the radius times two ----------
  var ART = {
    mug: function (c) {
      c.strokeStyle = '#2b7f9e'; c.lineWidth = 11; c.beginPath(); c.arc(46, 0, 15, -1.7, 1.7); c.stroke();
      K.disc(c, 0, 0, 48, '#2b7f9e'); K.disc(c, -2, -3, 45, '#49b3d4'); K.disc(c, 0, 0, 36, '#e9fbff'); K.disc(c, 0, 1, 32, '#5b3423'); K.disc(c, 0, 3, 29, '#7a4a30');
      c.fillStyle = '#f3dcc0'; c.beginPath(); c.moveTo(0, 18); c.bezierCurveTo(-28, -2, -12, -20, 0, -7); c.bezierCurveTo(12, -20, 28, -2, 0, 18); c.fill();
      K.oval(c, -32, -28, 9, 4, 'rgba(255,255,255,.8)', -0.8);
    },
    yarn: function (c) {
      K.disc(c, 0, 0, 48, '#b3315f'); K.disc(c, -2, -3, 45, '#e4558a'); c.strokeStyle = '#ff9cbf'; c.lineWidth = 4;
      c.save(); c.beginPath(); c.arc(0, 0, 46, 0, 7); c.clip();
      for (var i = -3; i < 4; i++) { c.beginPath(); c.arc(i * 13 - 50, 40, 70, -1.2, 0.2); c.stroke(); }
      c.strokeStyle = '#c23a6c'; for (i = -2; i < 3; i++) { c.beginPath(); c.arc(i * 15 + 46, 52, 74, 3.3, 4.6); c.stroke(); }
      c.restore(); c.strokeStyle = '#e4558a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(36, 28); c.quadraticCurveTo(58, 34, 50, 48); c.stroke();
    },
    jar: function (c) {
      K.disc(c, 0, 0, 49, '#6fa9b8'); K.disc(c, 0, 0, 46, '#d8f3f7');
      [[-18, -14], [16, -18], [-14, 18], [20, 14], [0, 0]].forEach(function (p, i) { K.disc(c, p[0], p[1], 17, '#a9662b'); K.disc(c, p[0] - 1, p[1] - 1, 15, '#d8954f'); K.disc(c, p[0] - 5 + i, p[1] - 4, 3, '#5a3318'); K.disc(c, p[0] + 5, p[1] + 3, 3, '#5a3318'); });
      c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 39, 3.4, 4.6); c.stroke();
      c.strokeStyle = '#e0533d'; c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 47, 0, 7); c.stroke();
    },
    cookie: function (c) {
      K.disc(c, 0, 0, 48, '#a9662b'); K.disc(c, -2, -3, 45, '#dc9a55'); K.disc(c, -4, -6, 36, '#e6ab69');
      [[-20, -16], [14, -22], [24, 10], [-6, 8], [-24, 18], [8, 28]].forEach(function (p) { K.oval(c, p[0], p[1], 8, 7, '#5a3318', p[0]); });
    },
    fish: function (c) {
      c.fillStyle = '#e07a1c'; c.beginPath(); c.moveTo(-24, 0); c.quadraticCurveTo(-52, -30, -56, -22); c.quadraticCurveTo(-46, 0, -56, 22); c.quadraticCurveTo(-52, 30, -24, 0); c.fill();
      K.oval(c, 0, -26, 16, 11, '#e07a1c', 0.5); K.oval(c, 0, 26, 16, 11, '#e07a1c', -0.5);
      K.oval(c, 8, 0, 42, 27, '#e8862a'); K.oval(c, 8, -2, 39, 23, '#ffb648'); K.oval(c, 0, -6, 26, 11, '#ffd98a');
      c.strokeStyle = '#e8862a'; c.lineWidth = 3; [-10, 2].forEach(function (x) { c.beginPath(); c.arc(x - 8, 0, 14, -1, 1); c.stroke(); });
      [-11, 11].forEach(function (y) { K.disc(c, 34, y, 8, '#fff'); K.disc(c, 36, y, 4.5, '#2a2030'); });
      c.strokeStyle = '#b3541a'; c.beginPath(); c.arc(50, 0, 4, 1.6, 4.7); c.stroke();
    },
    plant: function (c) {
      K.disc(c, 0, 0, 49, '#a34a2a'); K.disc(c, -1, -2, 46, '#d9704a'); K.disc(c, 0, 0, 37, '#5b3b2a');
      for (var i = 0; i < 9; i++) { var a = i * 0.7 + 0.2, d = i < 5 ? 25 : 12; if (i < 5) a = i * 1.257; K.oval(c, Math.cos(a) * d, Math.sin(a) * d, 22, 11, i % 2 ? '#3f9a4c' : '#57b85f', a); c.strokeStyle = 'rgba(20,80,40,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * (d + 16), Math.sin(a) * (d + 16)); c.stroke(); }
      K.disc(c, 0, 0, 9, '#ffd94f'); for (i = 0; i < 6; i++) K.disc(c, Math.cos(i * 1.05) * 12, Math.sin(i * 1.05) * 12, 6, '#fff'); K.disc(c, 0, 0, 6, '#ffc72e');
    },
    balloon: function (c) {
      c.strokeStyle = '#8a4a9a'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(34, 34); c.quadraticCurveTo(48, 40, 50, 54); c.stroke(); c.fillStyle = '#7a3fc0'; c.beginPath(); c.moveTo(28, 32); c.lineTo(42, 32); c.lineTo(32, 43); c.fill();
      K.disc(c, 0, 0, 48, '#7a3fc0'); K.disc(c, -2, -3, 45, '#a566ea'); K.disc(c, -8, -9, 34, '#b983f5'); K.oval(c, -20, -22, 13, 8, 'rgba(255,255,255,.75)', -0.7); K.disc(c, -4, -33, 4, 'rgba(255,255,255,.7)');
    },
    ice: function (c) {
      K.box(c, -42, -42, 84, 84, 18); c.fillStyle = '#6fb9dc'; c.fill(); K.box(c, -39, -40, 78, 77, 16); c.fillStyle = '#c4ecfa'; c.fill(); K.box(c, -26, -27, 52, 51, 10); c.fillStyle = '#e6faff'; c.fill();
      c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-30, -12); c.lineTo(-12, -30); c.moveTo(-28, 6); c.lineTo(4, -28); c.stroke(); c.strokeStyle = '#8fd0ea'; c.lineWidth = 3; c.beginPath(); c.moveTo(14, 20); c.lineTo(28, 6); c.moveTo(20, 28); c.lineTo(32, 18); c.stroke();
    },
    cake: function (c) {
      K.disc(c, 0, 0, 49, '#b9c4d2'); K.disc(c, 0, 0, 46, '#f2f6fa'); K.disc(c, 0, 0, 39, '#d9789a'); K.disc(c, -1, -2, 36, '#ffb3cc'); K.disc(c, 0, 0, 25, '#ffd6e3');
      for (var i = 0; i < 8; i++) { var a = i * 0.785; K.disc(c, Math.cos(a) * 30, Math.sin(a) * 30, 7, '#fff'); K.disc(c, Math.cos(a) * 30, Math.sin(a) * 30 - 1, 4, i % 2 ? '#e2405a' : '#8a5ae0'); }
      c.font = '900 34px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#c2305a'; c.fillText('3', 0, 2);
    },
    mouse: function (c) {
      c.strokeStyle = '#e88a9a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-34, 0); c.quadraticCurveTo(-48, -14, -56, 2); c.stroke();
      [-22, 22].forEach(function (y) { c.fillStyle = '#4a4458'; K.box(c, -22, y > 0 ? 22 : -32, 24, 10, 4); c.fill(); }); c.fillStyle = '#6a7388'; c.beginPath(); c.moveTo(50, 0); c.quadraticCurveTo(30, -31, -10, -28); c.quadraticCurveTo(-40, -24, -40, 0); c.quadraticCurveTo(-40, 24, -10, 28); c.quadraticCurveTo(30, 31, 50, 0); c.fill();
      c.fillStyle = '#a3aec4'; c.beginPath(); c.moveTo(46, -1); c.quadraticCurveTo(28, -26, -10, -24); c.quadraticCurveTo(-36, -20, -36, 0); c.quadraticCurveTo(-36, 18, -10, 21); c.quadraticCurveTo(28, 23, 46, -1); c.fill(); [-18, 18].forEach(function (y) { K.disc(c, 12, y, 10, '#6a7388'); K.disc(c, 12, y, 6.5, '#f2a3b0'); }); K.disc(c, 48, 0, 5, '#e2405a'); [-8, 8].forEach(function (y) { K.disc(c, 31, y, 3.6, '#2a2030'); });
      K.disc(c, -14, 0, 5, '#c98a12'); K.oval(c, -14, -10, 6, 8, '#ffcf4a'); K.oval(c, -14, 10, 6, 8, '#ffcf4a'); K.disc(c, -14, -10, 2.6, '#a3aec4'); K.disc(c, -14, 10, 2.6, '#a3aec4');
    }
  };
  function thing(c, kind, x, y, r, a, scale) {
    var p = K.pic(kind, 130, 130, function (d) { d.translate(65, 65); ART[kind](d); }, r / 48 * 2.2), k = r / 48 * (scale || 1);
    if (!scale) { c.fillStyle = 'rgba(40,20,20,.22)'; c.beginPath(); c.arc(x + r * 0.16, y + r * 0.24, r, 0, 6.283); c.fill(); }
    c.save(); c.translate(x, y); c.rotate(a); c.drawImage(p, -65 * k, -65 * k, 130 * k, 130 * k); c.restore();
  }
  function cuke(c, x, y, u, a) {
    var p = K.pic('cuke', 160, 70, function (d) {
      d.translate(80, 32); K.box(d, -72, -14, 146, 38, 19); d.fillStyle = 'rgba(40,20,20,.22)'; d.fill();
      K.box(d, -74, -20, 148, 40, 20); d.fillStyle = '#2f7a35'; d.fill(); K.box(d, -71, -18, 142, 33, 16); d.fillStyle = '#4fa84c'; d.fill();
      d.fillStyle = '#7fcf72'; for (var i = 0; i < 5; i++) { K.box(d, -60 + i * 25, -12, 16, 5, 2.5); d.fill(); } d.fillStyle = '#2f7a35'; for (i = 0; i < 8; i++) K.disc(d, -58 + i * 16, 4 + (i % 2) * 5, 2, '#2f7a35');
      K.box(d, -82, -5, 14, 9, 4); d.fillStyle = '#8a7a3a'; d.fill();
    }, u / 50 * 2.2), k = 2.9 * u / 148;
    c.save(); c.translate(x, y); c.rotate(a); c.drawImage(p, -80 * k, -32 * k, 160 * k, 70 * k); c.restore();
  }
  function tuna(c, x, y, r, time) {
    var p = K.pic('tuna', 110, 110, function (d) {
      d.translate(55, 55); K.disc(d, 4, 7, 46, 'rgba(40,20,20,.22)'); K.disc(d, 0, 0, 47, '#8f9bab'); K.disc(d, 0, 0, 44, '#d6dee8'); K.disc(d, 0, 0, 37, '#a9b4c3'); K.disc(d, 0, 1, 34, '#f0a08c');
      d.strokeStyle = '#d97f6c'; d.lineWidth = 4; [-18, -4, 10, 22].forEach(function (y) { d.beginPath(); d.arc(0, y + 30, 38, -2, -1.1); d.stroke(); });
      K.oval(d, -14, -12, 10, 5, 'rgba(255,255,255,.5)', -0.5);
    }, r / 47 * 2.2), k = r / 47 * (1 + 0.07 * Math.sin(time * 6));
    c.strokeStyle = 'rgba(255,230,120,.8)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r * (1.35 + 0.12 * Math.sin(time * 6)), 0, 6.283); c.stroke();
    c.drawImage(p, x - 55 * k, y - 55 * k, 110 * k, 110 * k);
  }

  // ---------- the room, drawn once ----------
  var ROOMS = [
    { floor: ['#dfeef0', '#79b5bd'], top: '#e0a868', side: '#9a6231', edge: '#f1c58e', kind: 'wood' },
    { floor: ['#f7e2c4', '#e2a878'], top: '#fbf6ee', side: '#b9a48c', edge: '#fff', kind: 'cloth', line: 'rgba(226,72,72,.5)' },
    { floor: ['#efe3f2', '#b594c9'], top: '#7a4632', side: '#4c281b', edge: '#a3664a', kind: 'wood' },
    { floor: ['#c98d5f', '#bd7f52'], top: '#bfe6ec', side: '#6da9b5', edge: '#ecfbff', kind: 'glass' },
    { floor: ['#8c2f3f', '#6f2231'], top: '#2f6b4d', side: '#c99a3a', edge: '#f0cd6d', kind: 'felt' },
    { floor: ['#8fcf6a', '#83c45f'], top: '#fffdf4', side: '#a8895a', edge: '#fff', kind: 'cloth', line: 'rgba(80,170,90,.42)', out: true },
    { floor: ['#4a7fa8', '#44769e'], top: '#b9783f', side: '#6e4320', edge: '#e0ab6a', kind: 'wood' },
    { floor: ['#fff0f3', '#ef9db0'], top: '#ffe08a', side: '#c98a2f', edge: '#fff3cf', kind: 'glass' },
    { floor: ['#2f2b5a', '#272350'], top: '#5a4a9a', side: '#2f2560', edge: '#9a86e0', kind: 'wood' },
    { floor: ['#f6e3b0', '#e6c67a'], top: '#7a2f6a', side: '#c99a3a', edge: '#ffdf7a', kind: 'felt' }
  ];
  function room(c, w, h, n, ox, oy, u, g, posts, susan) {
    var L = ROOMS[n], x, y, i, s = Math.max(46, u * 1.7), W = R.W * u, H = R.H * u, rim = u * 0.34;
    for (y = -1; y * s < h; y++) for (x = -1; x * s < w; x++) { c.fillStyle = L.floor[(x + y) & 1]; c.fillRect(x * s, y * s, s + 1, s + 1); }
    if (L.out) for (i = 0; i < 70; i++) { x = rnd(i + 3) * w; y = rnd(i + 80) * h; if (i % 3) { c.strokeStyle = 'rgba(50,120,50,.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 4, y - 7); c.lineTo(x, y); c.lineTo(x + 4, y - 8); c.stroke(); } else { for (var j = 0; j < 5; j++) K.disc(c, x + Math.cos(j * 1.257) * 5, y + Math.sin(j * 1.257) * 5, 3.4, i % 2 ? '#fff' : '#ffd0e0'); K.disc(c, x, y, 3, '#ffc72e'); } }
    var v = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75); v.addColorStop(0, 'rgba(30,20,40,0)'); v.addColorStop(1, 'rgba(30,20,40,.42)'); c.fillStyle = v; c.fillRect(0, 0, w, h);
    if (ox > u * 4) {          // a wide screen has room for a rug, the food bowls and a ball
      K.oval(c, w / 2, h / 2 + 8, W * 1.32, H * 0.6, 'rgba(30,15,20,.16)'); K.oval(c, w / 2, h / 2, W * 1.3, H * 0.59, L.edge); K.oval(c, w / 2, h / 2, W * 1.24, H * 0.56, L.floor[1]); K.oval(c, w / 2, h / 2, W * 1.14, H * 0.52, L.edge); K.oval(c, w / 2, h / 2, W * 1.1, H * 0.505, L.floor[0]);
      [[ox * 0.42, h * 0.72, '#ee6a5f', '#b57a4a'], [ox * 0.42 + u * 3, h * 0.72 + u * 0.6, '#4fa3dc', '#a8dcf5']].forEach(function (b) { K.disc(c, b[0] + 4, b[1] + 8, u * 1.3, 'rgba(30,15,20,.2)'); K.disc(c, b[0], b[1], u * 1.3, b[2]); K.disc(c, b[0], b[1], u * 1.02, 'rgba(30,15,20,.25)'); K.disc(c, b[0], b[1] + 3, u * 0.95, b[3]); });
      thing(c, 'yarn', w - ox * 0.45, h * 0.24, u * 1.1, 0.4); thing(c, 'plant', w - ox * 0.36, h * 0.78, u * 2, 0.2); thing(c, 'plant', ox * 0.3, h * 0.2, u * 1.7, 1);
    }
    c.fillStyle = 'rgba(30,15,20,.13)'; for (i = 0; i < 4; i++) { K.box(c, ox - 6 - i * 5, oy + 4 - i * 3, W + 24 + i * 10, H + 18 + i * 8, 24 + i * 5); c.fill(); }
    // chairs that peek out on wide screens
    K.box(c, ox - rim, oy - rim + u * 0.3, W + rim * 2, H + rim * 2, u * 0.7); c.fillStyle = L.side; c.fill();
    K.box(c, ox - rim, oy - rim, W + rim * 2, H + rim * 2, u * 0.7); c.fillStyle = L.edge; c.fill();
    c.save(); K.box(c, ox - rim * 0.35, oy - rim * 0.35, W + rim * 0.7, H + rim * 0.7, u * 0.5); c.clip(); c.fillStyle = L.top; c.fillRect(ox - rim, oy - rim, W + rim * 2, H + rim * 2);
    if (L.kind === 'wood') {
      for (i = 0; i < 6; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(80,30,0,.06)'; c.fillRect(ox - rim + i * W / 5.6, oy - rim, W / 5.6, H + rim * 2); c.fillStyle = 'rgba(70,30,10,.28)'; c.fillRect(ox - rim + i * W / 5.6, oy - rim, 1.5, H + rim * 2); }
      c.strokeStyle = 'rgba(90,40,10,.13)'; c.lineWidth = 2;
      for (i = 0; i < 46; i++) { x = ox + rnd(i) * W; y = oy + rnd(i + 60) * H; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (rnd(i + 9) - 0.5) * u, y + u, x + (rnd(i + 19) - 0.5) * u * 0.4, y + u * (1.5 + rnd(i + 5) * 2.5)); c.stroke(); }
    }
    if (L.kind === 'cloth') { c.fillStyle = L.line; for (i = 0; i < 20; i++) { if (i % 2) continue; c.fillRect(ox + i * u - u * 0.5, oy - rim, u, H + rim * 2); c.fillRect(ox - rim, oy + i * u - u * 0.5, W + rim * 2, u); } }
    if (L.kind === 'glass') { c.fillStyle = 'rgba(255,255,255,.35)'; [[-3, 1.6], [0, 0.6], [4, 3], [9, 0.8]].forEach(function (b) { c.beginPath(); c.moveTo(ox + b[0] * u, oy + H + rim); c.lineTo(ox + (b[0] + b[1]) * u, oy + H + rim); c.lineTo(ox + (b[0] + b[1] + 9) * u, oy - rim); c.lineTo(ox + (b[0] + 9) * u, oy - rim); c.fill(); }); }
    if (L.kind === 'felt') { for (i = 0; i < 900; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.07)'; c.fillRect(ox + rnd(i) * W, oy + rnd(i + 999) * H, 3, 3); } }
    // the middle line, and which end is whose
    c.strokeStyle = L.kind === 'cloth' ? 'rgba(120,60,60,.45)' : 'rgba(255,255,255,.5)'; c.lineWidth = Math.max(2, u * 0.08); c.setLineDash([u * 0.35, u * 0.3]); c.lineCap = 'round'; c.beginPath(); c.moveTo(ox + u * 0.4, oy + H / 2); c.lineTo(ox + W - u * 0.4, oy + H / 2); c.stroke(); c.setLineDash([]);
    [[0, 'rgba(47,134,201,'], [1, 'rgba(232,98,47,']].forEach(function (q) { var y0 = q[0] ? oy + H + rim : oy - rim, gr = c.createLinearGradient(0, y0, 0, y0 + (q[0] ? -1 : 1) * u * 2.2); gr.addColorStop(0, q[1] + '.75)'); gr.addColorStop(1, q[1] + '0)'); c.fillStyle = gr; c.fillRect(ox + g[0] * u, q[0] ? y0 - u * 2.2 : y0, (g[1] - g[0]) * u, u * 2.2); });
    c.restore();
    if (susan) { x = ox + susan[0] * u; y = oy + susan[1] * u; K.disc(c, x + u * 0.08, y + u * 0.14, susan[2] * u * 1.03, 'rgba(30,15,20,.3)'); }
    // the rim in the corners
    [[0, 0], [0, 1], [1, 0], [1, 1]].forEach(function (q) {
      var bw = g[0] * u + rim * 0.9, bx = q[0] ? ox + W + rim - bw : ox - rim, by = q[1] ? oy + H - u * 0.06 : oy - rim - u * 0.05, col = q[1] ? ['#a53f16', '#f08a4e'] : ['#1f6296', '#63b2ea'];
      K.box(c, bx, by + u * 0.1, bw, rim + u * 0.12, u * 0.18); c.fillStyle = col[0]; c.fill(); K.box(c, bx, by, bw, rim + u * 0.08, u * 0.18); c.fillStyle = col[1]; c.fill();
      c.fillStyle = 'rgba(255,255,255,.35)'; K.box(c, bx + u * 0.15, by + u * 0.06, bw - u * 0.3, u * 0.09, u * 0.05); c.fill();
    });
    (posts || []).forEach(function (p) {     // salt and pepper, screwed to the table
      if (p[2] === 'jelly') return;           // moves, so it is drawn live
      x = ox + p[0] * u; y = oy + p[1] * u; K.disc(c, x + u * 0.1, y + u * 0.16, u * 0.64, 'rgba(40,20,20,.25)'); K.disc(c, x, y, u * 0.62, '#b03a3a'); K.disc(c, x, y, u * 0.55, '#ee6a5f'); K.disc(c, x, y, u * 0.38, '#fff3e2');
      for (i = 0; i < 6; i++) K.disc(c, x + Math.cos(i * 1.047) * u * 0.2, y + Math.sin(i * 1.047) * u * 0.2, u * 0.05, '#7a4a3a'); K.disc(c, x, y, u * 0.05, '#7a4a3a');
    });
  }
  // The turntable, turning: wood with a painted star.
  function susan(c, x, y, r, a) {
    var p = K.pic('susan', 200, 200, function (d) {
      d.translate(100, 100); K.disc(d, 0, 0, 99, '#8a5528'); K.disc(d, 0, 0, 95, '#e8b878'); d.strokeStyle = 'rgba(120,70,30,.35)'; d.lineWidth = 2.5; [84, 60, 34].forEach(function (q) { d.beginPath(); d.arc(0, 0, q, 0, 7); d.stroke(); });
      for (var i = 0; i < 6; i++) { d.save(); d.rotate(i * 1.0472); d.fillStyle = i % 2 ? '#d9583f' : '#3f8fa8'; d.beginPath(); d.moveTo(0, -76); d.quadraticCurveTo(24, -44, 0, -18); d.quadraticCurveTo(-24, -44, 0, -76); d.fill(); d.restore(); }
      K.disc(d, 0, 0, 13, '#8a5528'); K.disc(d, -1, -2, 10, '#ffcf4a');
    }, r / 100 * 2), k = r / 100;
    c.save(); c.translate(x, y); c.rotate(a); c.drawImage(p, -100 * k, -100 * k, 200 * k, 200 * k); c.restore();
  }
  // A jelly pudding: hop is 1 when something has just bounced off it.
  function jelly(c, x, y, r, hop, time) {
    var p = K.pic('jelly', 110, 110, function (d) {
      d.translate(55, 55); K.disc(d, 3, 6, 48, 'rgba(40,20,20,.22)'); K.disc(d, 0, 0, 49, '#e9eef5'); K.disc(d, 0, 0, 46, '#fff');
      for (var i = 0; i < 10; i++) K.disc(d, Math.cos(i * 0.628) * 31, Math.sin(i * 0.628) * 31, 11, '#2f9f5a'); K.disc(d, 0, 0, 33, '#2f9f5a'); for (i = 0; i < 10; i++) K.disc(d, Math.cos(i * 0.628) * 29, Math.sin(i * 0.628) * 29 - 1, 9, '#5fd98a'); K.disc(d, 0, -1, 30, '#5fd98a'); K.disc(d, 0, -2, 18, '#8ff0ae'); K.oval(d, -14, -16, 9, 5, 'rgba(255,255,255,.85)', -0.7); K.disc(d, 0, 0, 8, '#e2405a'); K.disc(d, -2, -3, 3, '#ff9aa8');
    }, r / 49 * 2.2), s = hop * 0.22 * Math.sin(time * 40), k = r / 49;
    c.save(); c.translate(x, y); c.scale(1 + hop * 0.12 + s, 1 + hop * 0.12 - s); c.drawImage(p, -55 * k, -55 * k, 110 * k, 110 * k); c.restore();
  }
  // The big number on each half of the table.
  function number(c, n, x, y, u, turned) {
    var p = K.pic('n' + n, 120, 120, function (d) { d.font = '900 112px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillStyle = '#fff'; d.fillText(n, 60, 66); d.globalCompositeOperation = 'destination-over'; d.fillStyle = 'rgba(70,30,20,.9)'; d.fillText(n, 60, 71); }, u * 3 / 120 * 2), s = u * 3;
    c.save(); c.translate(x, y); if (turned) c.rotate(Math.PI); c.globalAlpha = 0.42; c.drawImage(p, -s / 2, -s / 2, s, s); c.restore(); c.globalAlpha = 1;
  }
  root.Draw = { CATS: CATS, cat: cat, arm: arm, thing: thing, cuke: cuke, tuna: tuna, room: room, susan: susan, jelly: jelly, number: number };
})(window);
return window.Draw;
},
moose: function (window) {
/* Air Moose: how everything looks. Places are in pixels; game.js turns the hill's metres into them. */
(function (root) {
  'use strict';
  var K = root.PlayKit, D = K.disc, O = K.oval;
  function P(c, d, fill, line, w) { var p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (line) { c.strokeStyle = line; c.lineWidth = w || 2; c.lineCap = c.lineJoin = 'round'; c.stroke(p); } }
  function B(c, x, y, w, h, r, color) { K.box(c, x, y, w, h, r); c.fillStyle = color; c.fill(); }
  function rnd(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function lin(c, y0, y1, list) { var g = c.createLinearGradient(0, y0, 0, y1); list.forEach(function (k, i) { g.addColorStop(i / (list.length - 1), k); }); return g; }
  function put(c, p, x, y, k, rot, flip) { k = k || 1; var w = p.width / 2 * k, h = p.height / 2 * k; c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (flip) c.scale(-1, 1); c.drawImage(p, -w / 2, -h / 2, w, h); c.restore(); }

  var LANDS = [
    { sky: ['#4fb3ee', '#a8def8', '#eafaff'], peak: ['#a9cdea', '#8bb7dd', '#fff'], wood: ['#5f9db5', '#4c889f'], pine: ['#2f7f6a', '#3f9a7c', '#fff'], snow: ['#ffffff', '#dcebfa', '#b9d6f0', '#94bbe0'], sun: '#fff6c4' },
    { sky: ['#ff9f8a', '#ffc9a3', '#fff0cf'], peak: ['#e9a9b4', '#d38ea6', '#fff1e6'], wood: ['#a9708f', '#925d80'], pine: ['#5f5a7f', '#756f98', '#ffeef0'], snow: ['#fffaf4', '#ffe3d8', '#f4c4c4', '#dba3b2'], sun: '#fff3b8' },
    { sky: ['#5fc6c4', '#b2ebe0', '#f2fff6'], peak: ['#9fd6cf', '#7fc0bb', '#fff'], wood: ['#4c9a92', '#3d857f'], pine: ['#25706a', '#358a7e', '#f4fffb'], snow: ['#fcffff', '#d8f2ee', '#aedcd8', '#83bfbe'], sun: '#ffffff' },
    { sky: ['#6f86ad', '#a7b9d3', '#dde6ef'], peak: ['#93a6c4', '#7c91b3', '#eef3f9'], wood: ['#5d7296', '#4d6186'], pine: ['#34496f', '#445c86', '#f2f6fb'], snow: ['#f6f9fd', '#d5dfec', '#afbfd6', '#8a9dbb'], sun: '#eef3f9', falling: true },
    { sky: ['#0e1440', '#24306f', '#4b5aa3'], peak: ['#364584', '#2a3870', '#a9b8e8'], wood: ['#202c60', '#192350'], pine: ['#182a55', '#223a6c', '#b7c8f2'], snow: ['#dfe8ff', '#b3c4f0', '#8499d4', '#5f74b3'], sun: '#fdf4d0', night: true }
  ];
  function sky(c, w, h, land) {
    var L = LANDS[land], i, r = Math.min(w, h) * 0.075, x = w * 0.78, y = h * 0.17;
    c.fillStyle = lin(c, 0, h * 0.8, L.sky); c.fillRect(0, 0, w, h);
    if (L.night) {
      for (i = 0; i < 130; i++) { c.globalAlpha = 0.3 + rnd(i) * 0.7; D(c, rnd(i + 7) * w, rnd(i + 107) * h * 0.7, 0.7 + rnd(i + 9) * 1.3, '#fff'); } c.globalAlpha = 1;
      [['120,255,190', 0.16, 0], ['110,220,255', 0.24, 2], ['200,150,255', 0.1, 4]].forEach(function (a) { for (var q = 0; q < w; q += 5) { var t = h * a[1] + Math.sin(q / 90 + a[2]) * h * 0.045 + Math.sin(q / 37 + a[2] * 2) * h * 0.012, l = h * (0.15 + 0.05 * Math.sin(q / 23 + a[2])), g = c.createLinearGradient(0, t, 0, t + l); g.addColorStop(0, 'rgba(' + a[0] + ',0)'); g.addColorStop(0.75, 'rgba(' + a[0] + ',.3)'); g.addColorStop(1, 'rgba(' + a[0] + ',0)'); c.fillStyle = g; c.fillRect(q, t, 5.5, l); } });
    }
    if (!L.falling) { D(c, x, y, r * 2.2, L.night ? 'rgba(255,250,220,.06)' : 'rgba(255,255,230,.2)'); D(c, x, y, r * 1.5, L.night ? 'rgba(255,250,220,.1)' : 'rgba(255,255,230,.3)'); D(c, x, y, r, L.sun); if (L.night) { D(c, x - r * 0.3, y - r * 0.2, r * 0.2, '#ebdfb4'); D(c, x + r * 0.35, y + r * 0.3, r * 0.14, '#ebdfb4'); } }
  }
  var LONG = 1200;
  // A strip of far mountains (0) or woods (1) that repeats every LONG pixels.
  function strip(land, layer) {
    var L = LANDS[land];
    return K.pic('strip' + land + layer, LONG, 420, function (c) {
      var i, x, y, w;
      if (!layer) [[0, 120], [170, 60], [330, 140], [520, 20], [700, 110], [860, 50], [1030, 130]].forEach(function (m, k) {
        for (var o = -LONG; o <= LONG; o += LONG) { x = m[0] + o; y = m[1]; w = 210 + rnd(k) * 60; P(c, 'M' + (x - w) + ' 420 L' + (x - 30) + ' ' + (y + 40) + ' L' + x + ' ' + y + ' L' + (x + 40) + ' ' + (y + 60) + ' L' + (x + w) + ' 420Z', L.peak[0]); P(c, 'M' + x + ' ' + y + ' L' + (x + 40) + ' ' + (y + 60) + ' L' + (x + w) + ' 420 L' + (x + 30) + ' 420 L' + (x - 14) + ' ' + (y + 120) + ' L' + (x + 12) + ' ' + (y + 70) + 'Z', L.peak[1]); P(c, 'M' + (x - 48) + ' ' + (y + 66) + ' L' + (x - 30) + ' ' + (y + 40) + ' L' + x + ' ' + y + ' L' + (x + 40) + ' ' + (y + 60) + ' L' + (x + 54) + ' ' + (y + 84) + ' L' + (x + 30) + ' ' + (y + 72) + ' L' + (x + 12) + ' ' + (y + 96) + ' L' + (x - 10) + ' ' + (y + 64) + ' L' + (x - 28) + ' ' + (y + 88) + 'Z', L.peak[2]); }
      });
      else { c.fillStyle = L.snow[2]; c.beginPath(); c.moveTo(0, 420); for (x = 0; x <= LONG; x += 10) c.lineTo(x, 180 + Math.sin(x / LONG * 6.2832 * 2) * 46 + Math.sin(x / LONG * 6.2832 * 5) * 16); c.lineTo(LONG, 420); c.fill(); for (i = 0; i < 90; i++) { x = i * LONG / 90 + rnd(i) * 8; y = 186 + Math.sin(x / LONG * 6.2832 * 2) * 46 + Math.sin(x / LONG * 6.2832 * 5) * 16 + rnd(i + 30) * 60; w = 13 + rnd(i + 60) * 10; [0, LONG, -LONG].forEach(function (o) { P(c, 'M' + (x + o - w) + ' ' + y + ' L' + (x + o) + ' ' + (y - w * 3.2) + ' L' + (x + o + w) + ' ' + y + 'Z', L.wood[i % 2]); }); } }
    }, 1);
  }
  function roll(c, p, y, w, h, scroll, k) { var l = LONG * k, o = -(((scroll % l) + l) % l); for (; o < w; o += l) c.drawImage(p, o, y, l + 1, 420 * k); }

  function pine(land, i) {
    var L = LANDS[land];
    return K.pic('pine' + land + i, 90, 140, function (c) {
      c.translate(45, 136); B(c, -5, -20, 10, 20, 2, '#6b4a3c'); var n = 3 + i % 2, k, w, y;
      for (k = 0; k < n; k++) { w = 38 - k * (27 / n); y = -14 - k * (92 / n); P(c, 'M' + -w + ' ' + y + ' Q0 ' + (y + 9) + ' ' + w + ' ' + y + ' L0 ' + (y - 52) + 'Z', L.pine[0]); P(c, 'M' + -w + ' ' + y + ' Q' + -w * 0.4 + ' ' + (y + 6) + ' ' + -w * 0.1 + ' ' + (y + 4) + ' L0 ' + (y - 52) + 'Z', L.pine[1]); P(c, 'M' + (-w * 0.62) + ' ' + (y - 20) + ' L0 ' + (y - 53) + ' L' + w * 0.6 + ' ' + (y - 20) + ' Q' + w * 0.3 + ' ' + (y - 30) + ' ' + w * 0.12 + ' ' + (y - 19) + ' Q' + -w * 0.2 + ' ' + (y - 32) + ' ' + (-w * 0.62) + ' ' + (y - 20) + 'Z', L.pine[2]); }
    });
  }
  function snowman(hit) {
    return K.pic('snowman' + hit, 90, 120, function (c) {
      c.translate(45, 116);
      if (hit) { O(c, 0, -8, 40, 12, '#fff'); D(c, -16, -18, 14, '#fff'); D(c, 14, -15, 12, '#eaf2fb'); P(c, 'M-4 -20 l24 -12', null, '#ff9a2e', 6); c.save(); c.translate(-22, -34); c.rotate(-0.5); B(c, -13, -4, 26, 5, 2, '#33333f'); B(c, -9, -20, 18, 17, 2, '#33333f'); c.restore(); return; }
      P(c, 'M-22 -44 L-42 -62 M-36 -57 l-2 -10 M22 -44 L42 -62 M36 -57 l3 -10', null, '#6b4a3c', 4);
      D(c, 0, -24, 26, '#e2ecf8'); D(c, -3, -26, 23.5, '#fff'); D(c, 0, -60, 20, '#e2ecf8'); D(c, -2, -62, 18, '#fff'); P(c, 'M-17 -46 Q0 -38 17 -46', null, '#e8443c', 8); P(c, 'M9 -42 l6 17', null, '#c93a3a', 7);
      D(c, -7, -65, 2.8, '#33333f'); D(c, 7, -65, 2.8, '#33333f'); P(c, 'M0 -61 L-16 -56 L0 -54Z', '#ff9a2e'); P(c, 'M-6 -51 q6 4 11 -1', null, '#33333f', 2.4); D(c, 0, -30, 2.6, '#33333f'); D(c, 0, -20, 2.6, '#33333f'); B(c, -20, -82, 40, 6, 3, '#33333f'); B(c, -13, -104, 26, 24, 3, '#33333f'); B(c, -13, -88, 26, 6, 0, '#e8443c');
    });
  }
  function cloud(hit) {
    return K.pic('cloud' + hit, 150, 110, function (c) {
      c.translate(75, 48); var a = '#5c6788', b = '#7b88ab'; [[-38, 8, 24], [-16, -10, 28], [16, -12, 30], [42, 6, 24], [0, 14, 30], [24, 16, 24], [-24, 18, 22]].forEach(function (q) { D(c, q[0], q[1], q[2], a); }); [[-36, 4, 19], [-14, -14, 23], [17, -16, 25], [42, 1, 18], [2, 6, 26]].forEach(function (q) { D(c, q[0], q[1], q[2], b); });
      P(c, 'M-22 -8 l13 6 M22 -8 l-13 6', null, '#2b3050', 4.5); D(c, -13, 4, 4.5, '#2b3050'); D(c, 13, 4, 4.5, '#2b3050'); P(c, 'M-8 18 q8 -8 16 0', null, '#2b3050', 4);
      P(c, 'M-4 38 L-16 52 L-6 52 L-13 66 L8 47 L-2 47 L6 38Z', hit ? '#fff' : '#ffd23f'); P(c, 'M34 36 L28 45 L34 45 L30 54 L42 42 L36 42 L40 36Z', '#ffd23f');
    });
  }
  function puff() { return K.pic('puff', 60, 60, function (c) { var g = c.createRadialGradient(30, 30, 0, 30, 30, 29); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.6, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 60, 60); }); }

  // ---------- the birds ----------
  var BIRDS = [['#e8443c', '#ffd0c4', '#b92f2b'], ['#3f8fe0', '#d6ecff', '#2c6cb4'], ['#ffc93d', '#fff2c2', '#e09a1c'], ['#59b96a', '#dcf5d8', '#3b9150'], ['#a06ad0', '#ecdcfb', '#7b48ab']];
  // pose: 0 and 1 the two wing beats, 2 sitting with the scarf in the wind
  function bird(kind, pose) {
    var C = BIRDS[kind % 5];
    return K.pic('bird' + kind % 5 + pose, 80, 70, function (c) {
      c.translate(38, 38); P(c, 'M-16 2 L-34 -7 L-32 7Z', C[2]);
      if (pose === 1) P(c, 'M-10 -4 Q-20 -30 2 -32 Q8 -16 8 -2Z', C[2]);
      if (pose === 2) P(c, 'M-4 17 v7 M5 17 v7', null, '#e08a2c', 3);
      O(c, 0, 0, 20, 18, C[0]); O(c, 3, 7, 13, 10, C[1]); D(c, 10, -5, 7.4, '#fff'); D(c, 11.5, -5, 4.4, '#2b2430'); D(c, 13, -7, 1.6, '#fff'); P(c, 'M17 -3 L30 2 L17 6Z', '#ff9a2e'); P(c, 'M-3 -17 q-4 -8 -10 -8 q3 5 4 10Z', C[2]);
      if (pose === 0) P(c, 'M-10 0 Q-20 20 -2 28 Q8 14 8 2Z', C[2]); if (pose === 2) { P(c, 'M-12 -2 Q-18 12 -4 14 Q6 10 6 -1Z', C[2]); B(c, 3, -12, 18, 9, 4, '#33405a'); B(c, 6, -10.5, 12, 6, 3, '#bfe6f7'); P(c, 'M4 -8 L-16 -11', null, '#33405a', 3); }
    });
  }

  // ---------- the moose on skis, facing right. mood: 'glide', 'tuck', 'fly', 'dizzy', 'cheer' ----------
  function moose(mood) {
    return K.pic('moose' + mood, 230, 230, function (c) {
      c.translate(108, 206); var tuck = mood === 'tuck', fly = mood === 'fly', up = mood === 'cheer', b = '#8a5a3c', d = '#6d432c', l = '#a8734f', y = tuck ? 22 : 0;
      // skis
      P(c, 'M-62 14 L66 14 Q84 14 90 1', null, '#b92f2b', 8); P(c, 'M-62 11 L66 11 Q82 11 88 0', null, '#ff6b5e', 4); P(c, 'M-30 10 h16 M4 10 h16', null, '#ffcf4a', 5);
      // legs
      if (fly) { P(c, 'M-20 -36 Q-34 -16 -24 6 M8 -34 Q-2 -14 10 6', null, d, 17); } else { P(c, 'M-20 ' + (-40 + y) + ' Q-40 -18 -20 4', null, d, 17); P(c, 'M8 ' + (-38 + y) + ' Q-6 -14 14 4', null, b, 17); }
      B(c, -33, -1, 24, 13, 6, '#33405a'); B(c, 2, -1, 24, 13, 6, '#33405a');
      // the poles, held back in a tuck and out in the air
      if (tuck) P(c, 'M26 -34 L-52 -40', null, '#33405a', 4); else if (fly) P(c, 'M-34 -88 L-84 -112', null, '#33405a', 4); else if (up) P(c, 'M44 -120 L60 -176', null, '#33405a', 4); else P(c, 'M34 -56 L18 8', null, '#33405a', 4);
      c.save(); c.translate(0, y); if (tuck) c.rotate(0.28);
      // scarf, body with a knitted jumper, tail
      P(c, 'M-44 -52 q-13 -3 -15 6 q9 5 17 3Z', d);
      P(c, 'M-42 -44 Q-50 -78 -20 -90 Q14 -102 30 -82 Q42 -62 28 -38 Q0 -22 -42 -44Z', '#2f7fc4'); P(c, 'M-42 -44 Q-50 -78 -20 -90 Q-32 -64 -20 -35Z', '#2565a3');
      c.save(); c.clip(new Path2D('M-42 -44 Q-50 -78 -20 -90 Q14 -102 30 -82 Q42 -62 28 -38 Q0 -22 -42 -44Z')); P(c, 'M-50 -62 l9 -8 l9 8 l9 -8 l9 8 l9 -8 l9 8 l9 -8 l9 8 l9 -8 l9 8', null, '#fff', 4); P(c, 'M-50 -50 h100', null, '#ffcf4a', 4); c.restore();
      // arms
      if (tuck) P(c, 'M8 -72 Q22 -54 30 -48', null, '#2565a3', 15); else if (fly) { P(c, 'M0 -78 Q-20 -94 -34 -88', null, '#2565a3', 15); D(c, -37, -88, 9, '#ffcf4a'); } else if (up) { P(c, 'M10 -78 Q34 -92 44 -114', null, '#2565a3', 15); D(c, 45, -119, 9.5, '#ffcf4a'); } else P(c, 'M6 -74 Q24 -64 32 -58', null, '#2565a3', 15);
      if (tuck) D(c, 32, -46, 9, '#ffcf4a'); else if (!fly && !up) D(c, 34, -57, 9, '#ffcf4a');
      // neck, head
      P(c, 'M12 -84 Q20 -108 30 -112 L48 -98 Q40 -78 26 -72Z', b);
      P(c, 'M8 -88 Q22 -72 42 -82', null, '#e8443c', 11); P(c, 'M10 -86 Q-14 -98 -40 -84 Q-22 -80 -14 -74 Q-30 -72 -40 -66 Q-14 -66 12 -78Z', '#e8443c');
      O(c, 40, -116, 23, 20, b); O(c, 60, -104, 21, 17, l); O(c, 62, -96, 17, 9.5, '#c4926c'); P(c, 'M16 -118 Q2 -126 4 -112 Q12 -106 22 -110Z', d); P(c, 'M52 -90 q1 13 -4 17 q-6 -6 -5 -17Z', d);
      D(c, 70, -110, 3.4, '#4a2c1d'); D(c, 58, -112, 2.8, '#4a2c1d');
      if (mood === 'dizzy') P(c, 'M52 -95 q6 -6 12 0 q5 5 10 -1', null, '#4a2c1d', 3); else if (fly || up) P(c, 'M52 -97 Q62 -80 74 -96Z', '#8f3a34'); else P(c, 'M52 -96 Q62 -88 73 -97', null, '#4a2c1d', 3);
      // antlers (the birds sit up here), then the goggles
      var a = 'M34 -130 Q30 -148 14 -152 M22 -149 q-8 -4 -9 -15 M14 -152 q-12 2 -18 -8 M44 -132 Q50 -150 68 -154 M58 -151 q6 -6 6 -16 M68 -154 q13 1 18 -9';
      P(c, a, null, '#c9975a', 9); P(c, a, null, '#e8bf86', 4.5);
      P(c, 'M18 -124 Q36 -132 58 -124', null, '#33333f', 6); B(c, 34, -130, 30, 19, 9, '#ffcf4a'); B(c, 37, -127, 24, 13, 6, mood === 'dizzy' ? '#5a6a90' : '#54c2e8'); P(c, 'M42 -124 l5 0', null, '#fff', 3.5); if (mood === 'dizzy') P(c, 'M45 -124 l8 7 m0 -7 l-8 7', null, '#fff', 2.5);
      c.restore();
    });
  }
  // Where the birds sit on the picture above, from its middle line and ski height.
  var SEATS = [[-6, -170], [12, -174], [66, -176], [88, -172], [30, -160], [48, -160], [2, -192], [76, -196], [20, -190], [56, -190], [36, -184], [38, -206], [18, -212], [60, -212]];

  function lodge(land) {
    var L = LANDS[land];
    return K.pic('lodge' + land, 280, 250, function (c) {
      c.translate(140, 246); var i; B(c, -84, -96, 168, 96, 5, '#a8663c'); for (i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#8f5430' : '#b97548'; c.fillRect(-84, -96 + i * 12, 168, 3); } P(c, 'M-112 -86 L0 -176 L112 -86 L98 -78 L0 -156 L-98 -78Z', '#6b3f28'); P(c, 'M-116 -90 L0 -186 L116 -90 Q96 -96 84 -108 Q60 -118 48 -136 Q20 -150 0 -166 Q-20 -150 -46 -136 Q-60 -116 -86 -108 Q-96 -94 -116 -90Z', '#fff');
      B(c, 42, -178, 20, 44, 2, '#8a93a6'); O(c, 52, -179, 14, 5, '#fff'); B(c, -22, -62, 44, 62, 5, '#5f3a26'); B(c, -16, -56, 32, 56, 4, '#e8443c'); D(c, 9, -28, 3, '#ffcf4a'); [-56, 56].forEach(function (x) { B(c, x - 19, -72, 38, 34, 4, '#fff'); B(c, x - 15, -68, 30, 26, 2, '#ffe28a'); c.fillStyle = '#fff'; c.fillRect(x - 1.5, -68, 3, 26); c.fillRect(x - 15, -56, 30, 3); }); D(c, 0, -116, 15, '#fff'); D(c, 0, -116, 11, '#ffe28a');
      O(c, 0, 0, 130, 10, L.snow[0]);
    });
  }
  root.Draw = { LANDS: LANDS, sky: sky, strip: strip, roll: roll, pine: pine, snowman: snowman, cloud: cloud, puff: puff, bird: bird, moose: moose, SEATS: SEATS, lodge: lodge, put: put, P: P, rnd: rnd, LONG: LONG };
})(window);
return window.Draw;
},
nest: function (window) {
/* Nothing But Nest: the rules, no DOM. Basketball where the ball is a chick and the basket is its nest.
 * The world is 9 wide and 15 high, y points down. A level is a list of nests; one chick at a time is
 * thrown from the seesaw. A miss costs a heart, and a clean one (no rim, "nothing but nest") gives one back. */
(function (root) {
  'use strict';
  var W = 9, H = 15, BALL = 0.38, STEP = 1 / 120, G = 20, RIM = 0.14, HALF = 1.06, FLOOR = 14.1, START_Y = 12.35, LONGEST = 7;
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* A stage (one nest and what is in the way), as it is stored in levels.js:
   * { s: x of the seesaw, n: [x, y, swing, speed], b: [[x1,y1,x2,y2]] branches, m: [[x,y]] mushrooms,
   *   o: [[x,y,swing,speed]] owls that glide from side to side, w: wind } */
  function nestAt(st, t) { var n = st.n; return { x: n[0] + (n[2] ? n[2] * Math.sin(t * n[3]) : 0), y: n[1], vx: n[2] ? n[2] * n[3] * Math.cos(t * n[3]) : 0 }; }
  function owlAt(o, t) { return { x: o[0] + o[2] * Math.sin(t * o[3]), y: o[1] + 0.18 * Math.sin(t * 3), vx: o[2] * o[3] * Math.cos(t * o[3]) }; }

  function ball(st) { return { x: st.s, y: START_Y, vx: 0, vy: 0, t: 0, flying: false, flapped: false, touched: false, inside: false, done: null, ev: [] }; }
  // power 0..1
  function speed(power) { return 9 + 15 * power; }
  function toss(b, angle, power) { var v = speed(power); b.vx = Math.cos(angle) * v; b.vy = Math.sin(angle) * v; b.flying = true; b.t = 0; }
  // One flap for each throw: a tap while the chick is in the air.
  function flap(b) { if (!b.flying || b.flapped || b.done) return false; b.flapped = true; b.vy = Math.min(0, b.vy * 0.25) - 8; b.vx *= 0.8; b.ev.push({ e: 'flap' }); return true; }

  function bounce(b, nx, ny, keep, wallV) {      // n: unit normal towards the chick
    var vx = b.vx - (wallV || 0), dot = vx * nx + b.vy * ny;
    if (dot >= 0) return 0;
    b.vx = (vx - (1 + keep) * dot * nx) * 0.99 + (wallV || 0); b.vy = b.vy - (1 + keep) * dot * ny; return -dot;
  }
  function round(b, x, y, r, keep, v) {
    var dx = b.x - x, dy = b.y - y, d = Math.sqrt(dx * dx + dy * dy), min = r + BALL;
    if (d >= min) return 0;
    if (d < 1e-6) { dy = -1; d = 1; }
    b.x = x + dx / d * min; b.y = y + dy / d * min;
    return bounce(b, dx / d, dy / d, keep, v);
  }
  function line(b, x1, y1, x2, y2, r, keep, v) {
    var dx = x2 - x1, dy = y2 - y1, k = Math.max(0, Math.min(1, ((b.x - x1) * dx + (b.y - y1) * dy) / (dx * dx + dy * dy)));
    return round(b, x1 + dx * k, y1 + dy * k, r, keep, v);
  }

  // One small step. time: the clock of the stage, which moves nests and owls. b.done: 'in' or 'out'.
  function step(st, b, time) {
    if (!b.flying || b.done) return;
    var n = nestAt(st, time), py = b.y, hit, i;
    b.t += STEP; b.vy += G * STEP; b.vx += (st.w || 0) * STEP; b.x += b.vx * STEP; b.y += b.vy * STEP;
    if (b.x < BALL) { b.x = BALL; if (b.vx < 0) { b.ev.push({ e: 'wall', hard: -b.vx }); b.vx = -b.vx * 0.62; b.touched = true; } }
    if (b.x > W - BALL) { b.x = W - BALL; if (b.vx > 0) { b.ev.push({ e: 'wall', hard: b.vx }); b.vx = -b.vx * 0.62; b.touched = true; } }
    // into the nest: over the edge, on the way down
    if (py <= n.y && b.y > n.y && b.vy > 0 && Math.abs(b.x - n.x) < HALF - 0.12) { b.done = 'in'; b.ev.push({ e: 'in', clean: !b.touched }); return; }
    hit = Math.max(round(b, n.x - HALF, n.y, RIM, 0.45, n.vx), round(b, n.x + HALF, n.y, RIM, 0.45, n.vx));
    if (hit > 0.4) { b.touched = true; b.ev.push({ e: 'rim', hard: hit }); }
    hit = Math.max(line(b, n.x - HALF, n.y + 0.1, n.x - 0.5, n.y + 0.85, 0.08, 0.4, n.vx), line(b, n.x + HALF, n.y + 0.1, n.x + 0.5, n.y + 0.85, 0.08, 0.4, n.vx), line(b, n.x - 0.5, n.y + 0.85, n.x + 0.5, n.y + 0.85, 0.08, 0.4, n.vx));
    if (hit > 0.4) { b.touched = true; b.ev.push({ e: 'wood', hard: hit }); }
    for (i = 0; st.b && i < st.b.length; i++) { hit = line(b, st.b[i][0], st.b[i][1], st.b[i][2], st.b[i][3], 0.17, 0.5); if (hit > 0.4) { b.touched = true; b.ev.push({ e: 'wood', hard: hit }); } }
    for (i = 0; st.m && i < st.m.length; i++) if (round(b, st.m[i][0], st.m[i][1], 0.55, 0.9)) { var v = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1, to = Math.max(10.5, v); b.vx *= to / v; b.vy *= to / v; b.touched = true; b.ev.push({ e: 'boing', i: i }); }
    for (i = 0; st.o && i < st.o.length; i++) { var o = owlAt(st.o[i], time); hit = round(b, o.x, o.y, 0.55, 0.6, o.vx); if (hit > 0.2) { b.touched = true; b.ev.push({ e: 'owl', i: i }); } }
    if (b.y > FLOOR - BALL || b.t > LONGEST) { b.done = 'out'; b.ev.push({ e: 'out' }); }
  }
  // A whole throw without a flap; for the bot and the tests.
  function run(st, angle, power, time) { var b = ball(st); toss(b, angle, power); while (!b.done) { step(st, b, time); time += STEP; } return b; }

  // ---------- a round ----------
  function create(stages) { return { stages: stages, at: 0, hearts: 3, clean: 0, row: 0, bestRow: 0, throws: 0, points: 0, over: false, won: false }; }
  function stage(g) { return g.stages[Math.min(g.at, g.stages.length - 1)]; }
  // What a finished throw means. Returns { back: true } when a heart came back.
  function count(g, b) {
    var r = { back: false }; if (g.over) return r;
    g.throws++;
    if (b.done === 'in') {
      g.at++; g.row = b.touched ? 0 : g.row + 1; g.bestRow = Math.max(g.bestRow, g.row); g.points += b.touched ? 100 : 150;
      if (!b.touched) { g.clean++; if (g.hearts < 3) { g.hearts++; r.back = true; } }
      if (g.at >= g.stages.length) { g.over = g.won = true; g.points += g.hearts * 100; }
    } else { g.row = 0; g.hearts--; if (!g.hearts) g.over = true; }
    return r;
  }
  function mirror(st) {
    var f = function (x) { return +(W - x).toFixed(2); }, o = { s: f(st.s), n: [f(st.n[0]), st.n[1], -(st.n[2] || 0), st.n[3] || 0] };
    if (st.b) o.b = st.b.map(function (b) { return [f(b[0]), b[1], f(b[2]), b[3]]; });
    if (st.m) o.m = st.m.map(function (m) { return [f(m[0]), m[1]]; });
    if (st.o) o.o = st.o.map(function (m) { return [f(m[0]), m[1], -m[2], m[3]]; });
    if (st.w) o.w = -st.w;
    return o;
  }
  // The day's round: eight nests from the levels, easy ones first, half of them mirrored.
  function daily(levels, seed) {
    var r = rng(seed), out = [], used = {};
    [[3, 9], [3, 9], [9, 15], [9, 15], [15, 21], [15, 21], [21, 27], [24, 30]].forEach(function (z) {
      var l, s, key; do { l = z[0] + Math.floor(r() * (z[1] - z[0])); s = Math.floor(r() * levels[l].length); key = l + ':' + s; } while (used[key]);
      used[key] = true; out.push(r() < 0.5 ? mirror(levels[l][s]) : levels[l][s]);
    });
    return out;
  }
  var api = { W: W, H: H, BALL: BALL, STEP: STEP, HALF: HALF, RIM: RIM, FLOOR: FLOOR, START_Y: START_Y, rng: rng, nestAt: nestAt, owlAt: owlAt, ball: ball, toss: toss, flap: flap, step: step, run: run, create: create, stage: stage, count: count, mirror: mirror, daily: daily };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(typeof window !== 'undefined' ? window : this);
/* Nothing But Nest: how everything looks. Things that move are ready-made pictures (K.pic); the wood
 * behind them is drawn once per size. s: pixels per world unit. */
(function (root) {
  'use strict';
  var R = root.Rules, K = root.PlayKit, D = K.disc, O = K.oval;
  function P(c, d, fill, line, w) { var p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (line) { c.strokeStyle = line; c.lineWidth = w || 2; c.lineCap = c.lineJoin = 'round'; c.stroke(p); } }
  function rnd(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function lin(c, y0, y1, list) { var g = c.createLinearGradient(0, y0, 0, y1); list.forEach(function (k, i) { g.addColorStop(i / (list.length - 1), k); }); return g; }
  function put(c, p, x, y, k, rot) { k = k || 1; var w = p.width / 2 * k, h = p.height / 2 * k; if (rot) { c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(p, -w / 2, -h / 2, w, h); c.restore(); } else c.drawImage(p, x - w / 2, y - h / 2, w, h); }

  var LANDS = [
    { sky: ['#7fd3f7', '#c9f1f5', '#fdf6d0'], far: ['#a5dcc0', '#7cc7a0'], tree: ['#5fb57c', '#4a9f6c'], leaf: ['#4fae5c', '#6cc566', '#8fd873'], bark: ['#8a5a3a', '#a8734a', '#6d442c'], grass: ['#6cc25a', '#4fa24c'], bits: ['#fff', '#ffd94f', '#ff9ac2'], sun: '#fff6c4' },
    { sky: ['#ffb27d', '#ffd7a0', '#fff1c9'], far: ['#cfe0a0', '#a4cd86'], tree: ['#7fb866', '#66a256'], leaf: ['#4c9e4a', '#6db54f', '#93cc5c'], bark: ['#7d4f38', '#9c684a', '#5f3a2a'], grass: ['#86c653', '#66a847'], bits: ['#ff6b5e', '#fff', '#ffd94f'], sun: '#fff3b8' },
    { sky: ['#5fb8e0', '#9fdcea', '#e6f7e8'], far: ['#b9e2d2', '#8ccdb8'], tree: ['#58ad98', '#439581'], leaf: ['#2f9a80', '#4cb592', '#7fd0a4'], bark: ['#77604f', '#94796a', '#5a4639'], grass: ['#7ccf8a', '#58b276'], bits: ['#fff', '#fff', '#ffe37a'], sun: '#ffffff' },
    { sky: ['#f08a5d', '#f9b978', '#ffe7b0'], far: ['#e9b36c', '#d38f50'], tree: ['#cf7440', '#b85c36'], leaf: ['#d9572f', '#ee8236', '#f8b13f'], bark: ['#6b4232', '#875642', '#4f2f25'], grass: ['#c9a04a', '#a87f3a'], bits: ['#e2542f', '#f8b13f', '#fff1c4'], sun: '#fff0b0' },
    { sky: ['#1b1f55', '#343a86', '#6c5fae'], far: ['#3a3f86', '#2f3472'], tree: ['#2a3a70', '#22305f'], leaf: ['#27547a', '#30688a', '#3f8399'], bark: ['#3e3358', '#54476f', '#2c2442'], grass: ['#2f6b78', '#235463'], bits: ['#bfe8ff', '#fff3a8', '#d9b8ff'], sun: '#fdf4d0', night: true }
  ];

  // ---------- the wood ----------
  function blob(c, x, y, r, cols, seed) {
    var i; for (i = 0; i < 9; i++) D(c, x + Math.cos(i * 0.7) * r * 0.62, y + Math.sin(i * 0.7) * r * 0.5, r * (0.42 + rnd(seed + i) * 0.14), cols[0]);
    for (i = 0; i < 7; i++) D(c, x + (rnd(seed + i + 20) - 0.6) * r * 1.1, y + (rnd(seed + i + 40) - 0.72) * r * 0.8, r * (0.24 + rnd(seed + i + 60) * 0.16), cols[1]);
    if (cols[2]) for (i = 0; i < 8; i++) D(c, x + (rnd(seed + i + 80) - 0.75) * r * 1.1, y + (rnd(seed + i + 90) - 0.95) * r * 0.7, r * (0.07 + rnd(seed + i) * 0.08), cols[2]);
  }
  function backdrop(c, w, h, lay, land) {
    var L = LANDS[land], s = lay.s, floor = lay.y + R.FLOOR * s, i, x, y;
    c.fillStyle = lin(c, 0, floor, L.sky); c.fillRect(0, 0, w, h);
    var sx = w * 0.76, sy = h * 0.2, r = Math.min(w, h) * 0.085;
    if (L.night) {
      for (i = 0; i < 90; i++) { c.globalAlpha = 0.3 + rnd(i) * 0.7; D(c, rnd(i + 7) * w, rnd(i + 107) * h * 0.65, 0.7 + rnd(i + 9) * 1.3, '#fff'); } c.globalAlpha = 1;
      D(c, sx, sy, r * 1.9, 'rgba(255,250,220,.07)'); D(c, sx, sy, r * 1.4, 'rgba(255,250,220,.1)'); D(c, sx, sy, r, L.sun); D(c, sx - r * 0.3, sy - r * 0.2, r * 0.2, '#ebdfb4'); D(c, sx + r * 0.35, sy + r * 0.3, r * 0.14, '#ebdfb4'); D(c, sx + r * 0.2, sy - r * 0.45, r * 0.1, '#ebdfb4');
    } else {
      D(c, sx, sy, r * 2.3, 'rgba(255,255,230,.18)'); D(c, sx, sy, r * 1.6, 'rgba(255,255,230,.28)'); D(c, sx, sy, r, L.sun);
      for (i = 0; i < 4 + w / 300; i++) { x = rnd(i + 31) * w; y = h * (0.1 + rnd(i + 51) * 0.35); var q = 16 + rnd(i) * 20; c.globalAlpha = 0.75; [[-1.1, 0.15, 0.7], [0, -0.2, 1], [1.05, 0.1, 0.75], [0, 0.35, 0.8], [0.6, 0.35, 0.6], [-0.7, 0.38, 0.55]].forEach(function (b) { D(c, x + b[0] * q, y + b[1] * q, b[2] * q, '#fff'); }); c.globalAlpha = 1; }
    }
    // hills far away, then a row of rounder trees
    [[0.34, 0.13, L.far[0]], [0.24, 0.1, L.far[1]]].forEach(function (f, k) { c.fillStyle = f[2]; c.beginPath(); c.moveTo(0, h); for (x = 0; x <= w + 20; x += 20) c.lineTo(x, floor - h * f[0] + Math.sin(x / (130 + k * 50) + k * 2 + land) * h * f[1] * 0.5 + Math.sin(x / 53 + land * 3) * 6); c.lineTo(w + 20, h); c.fill(); });
    for (i = 0; i < w / 34; i++) { x = i * 38 + rnd(i) * 20; r = 24 + rnd(i + 5) * 24; y = floor - 26 - rnd(i + 15) * 50; c.fillStyle = L.tree[1]; c.fillRect(x - 3, y, 6, floor - y); blob(c, x, y, r, [L.tree[1], L.tree[0]], i * 3); }
    // the ground
    c.fillStyle = lin(c, floor - 10, h, [L.grass[0], L.grass[1]]); c.beginPath(); c.moveTo(0, h); for (x = 0; x <= w + 12; x += 12) c.lineTo(x, floor + 3 + Math.sin(x / 60) * 4); c.lineTo(w + 12, h); c.fill();
    c.strokeStyle = L.grass[0]; c.lineWidth = 2.5; c.lineCap = 'round'; for (i = 0; i < w / 5; i++) { x = rnd(i + 3) * w; y = floor + 7 + rnd(i + 2) * 4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rnd(i) - 0.5) * 8, y - 9 - rnd(i + 1) * 7); c.stroke(); }
    // the two big trunks that make the walls
    trunk(c, lay.x, -1, s, w, h, L); trunk(c, lay.x + R.W * s, 1, s, w, h, L);
    for (i = 0; i < w / 14; i++) { x = rnd(i + 210) * w; y = floor + 14 + rnd(i + 310) * Math.max(6, h - floor - 18); for (var k = 0; k < 5; k++) D(c, x + Math.cos(k * 1.257) * 3, y + Math.sin(k * 1.257) * 3, 2.3, L.bits[i % 3]); D(c, x, y, 1.8, i % 3 === 1 ? '#fff' : '#ffc53d'); }
  }
  function trunk(c, x, side, s, w, h, L) {
    var wide = Math.min(2.6 * s, Math.max(side < 0 ? x : w - x, 10) + 30), a = side < 0 ? x - wide : x, i, y;
    c.fillStyle = L.bark[0]; c.fillRect(a, 0, wide, h); c.fillStyle = L.bark[1]; c.fillRect(side < 0 ? x - Math.min(wide, s * 0.55) : x, 0, Math.min(wide, s * 0.55), h); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(side < 0 ? x - 3 : x, 0, 3, h);
    c.strokeStyle = L.bark[2]; c.lineWidth = 2.5; for (i = 0; i < 26; i++) { var q = x + side * (4 + rnd(i + 3) * (wide - 8)); y = rnd(i + 40) * h; c.beginPath(); c.moveTo(q, y); c.quadraticCurveTo(q + 4, y + 14, q, y + 20 + rnd(i) * 40); c.stroke(); }
    for (i = 0; i < 5; i++) { y = h * (0.02 + i * 0.21) + rnd(i + (side > 0 ? 9 : 4)) * 40; blob(c, x + side * (wide * 0.75 + s * 0.2), y, s * (0.7 + rnd(i + 70) * 0.5), L.leaf, i * 7 + (side > 0 ? 50 : 0)); }
    if (wide > s * 1.5) for (i = 0; i < 3; i++) blob(c, x + side * (wide + s * 0.3), h * (0.12 + i * 0.3), s * 1.7, L.leaf, i * 11);
  }

  // ---------- the chicks ----------
  var FLUFF = [['#ffd84a', '#ffe98c', '#f2b72c'], ['#ffa35c', '#ffc48e', '#ea8036'], ['#8fd3ff', '#c2e8ff', '#5fb2ea'], ['#ff9fc0', '#ffc9da', '#ec739d'], ['#f7f1e4', '#ffffff', '#d9cdb6'], ['#b9a2f2', '#d8c9ff', '#9579dc']];
  // mood: 'sit', 'pull' (being stretched back), 'fly', 'joy', 'oops'
  function chick(kind, mood, wing) {
    kind %= FLUFF.length;
    return K.pic('chick' + kind + mood + wing, 120, 120, function (c) {
      var F = FLUFF[kind], i, a; c.translate(60, 62);
      if (mood === 'sit' || mood === 'pull') { P(c, 'M-11 36 v9 m-6 2 l6 -3 l6 3 M11 36 v9 m-6 2 l6 -3 l6 3', null, '#ef8a2c', 4); }
      for (i = 0; i < 22; i++) { a = i * 0.2856; D(c, Math.cos(a) * 34, Math.sin(a) * 34, 6.2, F[0]); }                  // fluffy edge
      D(c, 0, 0, 36.5, F[0]); O(c, 0, 16, 25, 19, F[1]); O(c, -13, -20, 13, 8, F[1], -0.5);
      P(c, 'M-4 -36 q-10 -10 -6 -17 q7 4 8 14 q2 -12 9 -15 q4 8 -4 18Z', F[2]);
      // wings
      var lift = wing === 1 ? -1.15 : wing === 2 ? 0.75 : 0.15;
      [-1, 1].forEach(function (m) { c.save(); c.translate(m * 31, 2); c.scale(m, 1); c.rotate(lift); P(c, 'M-6 -9 Q16 -14 24 0 Q19 2 20 6 Q13 7 12 11 Q2 12 -6 8Z', F[2]); P(c, 'M-5 -6 Q12 -10 18 -1 Q8 4 -5 4Z', F[0]); c.restore(); });
      // face
      if (mood === 'joy') P(c, 'M-21 -5 q7 -9 14 0 M7 -5 q7 -9 14 0', null, '#3a2b2b', 4);
      else if (mood === 'pull') P(c, 'M-20 -11 l10 5 l-10 5 M20 -11 l-10 5 l10 5', null, '#3a2b2b', 4);
      else [-1, 1].forEach(function (m) { D(c, m * 14, -6, 8.6, '#fff'); D(c, m * 14 + (mood === 'oops' ? 0 : 1.2), -6 + (mood === 'oops' ? 2 : -1), mood === 'oops' ? 4.2 : 5.8, '#3a2b2b'); D(c, m * 14 + 2.6, -9, 2.2, '#fff'); });
      O(c, -23, 7, 6, 4, 'rgba(255,90,80,.38)'); O(c, 23, 7, 6, 4, 'rgba(255,90,80,.38)');
      if (mood === 'fly' || mood === 'joy') { P(c, 'M-9 3 Q0 -4 9 3 Q0 7 -9 3Z', '#ff9a2e'); P(c, 'M-7 5 Q0 18 7 5 Q0 8 -7 5Z', '#d8502c'); }
      else if (mood === 'oops') { O(c, 0, 8, 5, 5.5, '#ff9a2e'); O(c, 0, 8, 2.6, 3, '#a8391f'); }
      else P(c, 'M-8 4 Q0 -4 8 4 Q0 14 -8 4Z', '#ff9a2e');
    });
  }

  // ---------- nest, hung in two ropes ----------
  function nest(part, s) {
    var hw = R.HALF * 60, w = 190, h = 130;       // 60 px per unit in this picture
    return K.pic('nest' + part, w, h, function (c) {
      c.translate(w / 2, 30); var i, a, x, y;
      if (part === 'back') { O(c, 0, 0, hw + 7, 13, '#5f3b22'); O(c, 0, 3, hw - 4, 9, '#3b2314'); c.strokeStyle = '#a87443'; c.lineWidth = 3; for (i = 0; i < 26; i++) { a = Math.PI + i / 25 * Math.PI; x = Math.cos(a) * (hw + 3); y = Math.sin(a) * 11; c.beginPath(); c.moveTo(x - 8, y + rnd(i) * 4 - 2); c.lineTo(x + 8, y - rnd(i + 5) * 5 + 2); c.stroke(); } return; }
      P(c, 'M' + (-hw - 8) + ' 0 Q' + (-hw - 2) + ' 34 -36 56 Q0 66 36 56 Q' + (hw + 2) + ' 34 ' + (hw + 8) + ' 0 Q0 24 ' + (-hw - 8) + ' 0Z', '#7d4e2a');
      c.save(); c.clip(new Path2D('M' + (-hw - 8) + ' 0 Q' + (-hw - 2) + ' 34 -36 56 Q0 66 36 56 Q' + (hw + 2) + ' 34 ' + (hw + 8) + ' 0 Q0 24 ' + (-hw - 8) + ' 0Z'));
      for (i = 0; i < 120; i++) { x = (rnd(i) - 0.5) * 150; y = rnd(i + 200) * 66; a = (rnd(i + 90) - 0.5) * 0.9 - x * 0.006; c.strokeStyle = ['#b98048', '#94602f', '#d9a462', '#6b4022'][i % 4]; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - Math.cos(a) * 15, y - Math.sin(a) * 15); c.lineTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15); c.stroke(); }
      c.restore();
      c.lineWidth = 4; for (i = 0; i < 24; i++) { x = -hw - 4 + i / 23 * (hw * 2 + 8); y = Math.sqrt(Math.max(0, 1 - Math.pow(x / (hw + 8), 2))) * 12; c.strokeStyle = i % 3 ? '#c48d52' : '#e6b878'; c.beginPath(); c.moveTo(x - 9, y + (rnd(i) - 0.5) * 6); c.lineTo(x + 9, y + (rnd(i + 3) - 0.5) * 6); c.stroke(); }
      [[-52, 9, -0.6, '#7fd06a'], [58, 6, 0.5, '#7fd06a'], [28, 38, 0.8, '#ff9ac2'], [-26, 34, -0.7, '#8fd3ff']].forEach(function (l) { c.save(); c.translate(l[0], l[1]); c.rotate(l[2]); P(c, 'M0 0 Q7 -8 18 0 Q7 8 0 0Z', l[3]); c.restore(); });
      D(c, -hw, 0, 7, '#8a5a30'); D(c, hw, 0, 7, '#8a5a30'); D(c, -hw - 1.5, -1.5, 3.4, '#e6b878'); D(c, hw - 1.5, -1.5, 3.4, '#e6b878');
    });
  }
  function ropes(c, x, y, s, top, land) {
    var hw = R.HALF * s; c.strokeStyle = LANDS[land].night ? '#8f86b8' : '#c9a36a'; c.lineWidth = Math.max(2, s * 0.06); c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - hw, y); c.lineTo(x - hw * 0.55, top); c.moveTo(x + hw, y); c.lineTo(x + hw * 0.55, top); c.stroke();
  }
  function basket(c, part, x, y, s) { var p = nest(part), k = s / 60; c.drawImage(p, x - 95 * k, y - 30 * k, 190 * k, 130 * k); }

  function branch(c, b, s, land) {
    var L = LANDS[land], x1 = b[0] * s, y1 = b[1] * s, x2 = b[2] * s, y2 = b[3] * s, r = 0.17 * s, i, side = x1 < x2 ? 1 : -1;
    c.lineCap = 'round'; c.strokeStyle = L.bark[2]; c.lineWidth = r * 2; c.beginPath(); c.moveTo(x1 - side * s * 0.3, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = L.bark[1]; c.lineWidth = r * 1.1; c.beginPath(); c.moveTo(x1 - side * s * 0.3, y1 - r * 0.35); c.lineTo(x2, y2 - r * 0.35); c.stroke();
    P(c, 'M' + (x1 - side * 4) + ' ' + (y1 - s * 0.45) + ' Q' + x1 + ' ' + (y1 - r) + ' ' + (x1 + side * s * 0.55) + ' ' + (y1 - r * 0.8) + ' L' + (x1 + side * s * 0.55) + ' ' + (y1 + r * 0.8) + ' Q' + x1 + ' ' + (y1 + r) + ' ' + (x1 - side * 4) + ' ' + (y1 + s * 0.45) + 'Z', L.bark[0]);
    for (i = 0; i < 5; i++) { var k = 0.35 + i * 0.155, x = x1 + (x2 - x1) * k, y = y1 + (y2 - y1) * k, up = i % 2 ? 1 : -1; c.save(); c.translate(x, y + up * r * 0.8); c.rotate(up * 1.1 * side + (side < 0 ? Math.PI : 0)); var q = s / 40; c.scale(q, q); P(c, 'M0 0 Q7 -8 18 0 Q7 8 0 0Z', L.leaf[i % 3]); c.restore(); }
  }
  function apple(c, m, s, top, hit) {
    var x = m[0] * s, y = m[1] * s, p = K.pic('apple', 80, 84, function (g) {
      g.translate(40, 46); P(g, 'M0 -26 C-14 -38 -36 -28 -34 -2 C-33 20 -16 34 0 29 C16 34 33 20 34 -2 C36 -28 14 -38 0 -26Z', '#d9363a'); P(g, 'M-6 -25 C-18 -32 -31 -22 -30 -3 C-29 12 -20 22 -10 23 C-22 6 -20 -14 -6 -25Z', '#f2604f'); O(g, -19, -10, 5, 9, 'rgba(255,255,255,.6)', 0.4);
      P(g, 'M0 -24 q-1 -10 3 -17', null, '#6d442c', 5); P(g, 'M3 -33 q12 -11 24 -3 q-11 11 -24 3Z', '#6cc566');
      D(g, -9, 1, 3.6, '#4a1518'); D(g, 11, 1, 3.6, '#4a1518'); P(g, 'M-4 8 q5 6 10 0', null, '#4a1518', 3);
    }), k = s * 1.1 / 68 * (1 + 0.25 * (hit || 0));
    c.strokeStyle = '#5d8f45'; c.lineWidth = Math.max(2, s * 0.055); c.beginPath(); c.moveTo(x, y - s * 0.6); c.quadraticCurveTo(x + s * 0.12, (y + top) / 2, x, top); c.stroke();
    put(c, p, x, y - s * 0.03, k, Math.sin((hit || 0) * 9) * 0.2);
  }
  function owl(c, x, y, s, t, dir) {
    var up = Math.sin(t * 7) > 0 ? 1 : 0, p = K.pic('owl' + up, 160, 110, function (g) {
      g.translate(80, 56);
      [-1, 1].forEach(function (m) { g.save(); g.scale(m, 1); g.translate(24, -4); g.rotate(up ? -0.45 : 0.3); P(g, 'M-6 -14 Q30 -26 52 0 Q46 2 46 8 Q36 6 33 14 Q22 9 18 17 Q6 14 -6 12Z', '#6d5a8f'); P(g, 'M-6 -9 Q22 -18 38 -2 Q20 4 -6 5Z', '#8f79b5'); g.restore(); });
      O(g, 0, 2, 31, 34, '#8f79b5'); O(g, 0, 14, 20, 20, '#e9dff5'); P(g, 'M-26 -22 L-29 -42 L-10 -31Z M26 -22 L29 -42 L10 -31Z', '#8f79b5');
      [[-8, 10], [0, 12], [8, 10], [-4, 19], [4, 19]].forEach(function (q) { P(g, 'M' + (q[0] - 3) + ' ' + q[1] + ' q3 4 6 0', null, '#a894c9', 2.5); });
      [-1, 1].forEach(function (m) { D(g, m * 12, -10, 13, '#fff'); D(g, m * 12, -10, 10, '#ffc93d'); D(g, m * 12, -10, 5.5, '#2b2440'); D(g, m * 12 + 2, -12.5, 2, '#fff'); }); P(g, 'M-5 -3 L5 -3 L0 7Z', '#ff9a2e');
    });
    put(c, p, x, y, s * 1.12 / 64, dir * 0.12);
  }
  // The slingshot, a forked twig. from: where the chick is (pixels from the fork), or null.
  function sling(c, x, y, s, pull, front) {
    var k = s / 40, a = -13 * k, b = 13 * k, top = 12 * k;
    if (!front) { c.lineCap = 'round'; c.strokeStyle = '#5f3b22'; c.lineWidth = 9 * k; c.beginPath(); c.moveTo(x, y + 74 * k); c.lineTo(x, y + 40 * k); c.moveTo(x + a, y + top); c.quadraticCurveTo(x + a, y + 36 * k, x, y + 42 * k); c.quadraticCurveTo(x + b, y + 36 * k, x + b, y + top); c.stroke(); c.strokeStyle = '#a8734a'; c.lineWidth = 4.5 * k; c.beginPath(); c.moveTo(x - 1.5 * k, y + 74 * k); c.lineTo(x - 1.5 * k, y + 42 * k); c.moveTo(x + a - k, y + top); c.quadraticCurveTo(x + a - k, y + 34 * k, x - 2 * k, y + 40 * k); c.moveTo(x + b - k, y + top); c.quadraticCurveTo(x + b - k, y + 34 * k, x + 2 * k, y + 39 * k); c.stroke(); }
    c.strokeStyle = front ? '#e8505b' : '#b83844'; c.lineWidth = 4.5 * k; c.beginPath(); var px = x + (pull ? pull.x : 0), py = y + top + (pull ? pull.y : 6 * k) + 8 * k;
    c.moveTo(x + (front ? a : b), y + top + 2 * k); c.lineTo(px, py); c.stroke();
    if (front) { D(c, x + a, y + top, 5 * k, '#e8505b'); D(c, x + b, y + top, 5 * k, '#e8505b'); }
  }
  root.Draw = { LANDS: LANDS, backdrop: backdrop, chick: chick, basket: basket, ropes: ropes, branch: branch, apple: apple, owl: owl, sling: sling, put: put, P: P, blob: blob, rnd: rnd };
})(window);
return window.Draw;
},
gnome: function (window) {
/* Gnome Advantage: the rules, no DOM. Free kicks in the garden, past a wall of gnomes and a dog in goal.
 * Metres: x to the right (0 = middle of the goal), y up, z from the kick (0) to the goal line (DEEP).
 * A kick is one curve: where it ends in the goal (x, y) and how much it bends. The dog runs to where the
 * ball SEEMS to be going, so a curl fools it, and between kicks it waits where the last goals went in. */
(function (root) {
  'use strict';
  var DEEP = 18, GOAL = 3.6, BAR = 2.6, BALL = 0.24, STEP = 1 / 120, FLIGHT = 0.95, LOFT = 0.45, BEND = 3, DOG_Z = 17.4;
  var DOG = { react: 0.24, wide: 0.9, mid: 0.7, tall: 1.72 }, PUP = { wide: 0.62, mid: 0.45, tall: 0.85 };
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* A stage, as in levels.js: { b: x of the ball, v: speed of the dog, g: [[kind, x, z, phase]] gnomes,
   *   m: [swing, speed] the wall marches, p: 1 a puppy helps, c: [x, y] the cowbell }
   * Kinds: s small, t tall hat, j jumper, w wide (with a wheelbarrow). */
  var KIND = { s: { w: 0.34, body: 0.72, h: 1.35 }, t: { w: 0.34, body: 0.8, h: 2.25 }, j: { w: 0.34, body: 0.72, h: 1.35 }, w: { w: 0.72, body: 0.8, h: 1.4 } };
  function gnomeAt(st, g, t) {
    var x = g[1], up = 0;
    if (st.m) x += st.m[0] * Math.sin(t * st.m[1]);
    if (g[0] === 'j') up = Math.max(0, Math.sin(t * 2.7 + (g[3] || 0))) * 1.05;
    return { x: x, y: up, z: g[2] };
  }
  function pupAt(st, t) { return 2.1 * Math.sin(t * 1.15); }

  // kick: { x, y, bend }
  function at(st, k, u) { return { x: st.b + (k.x - st.b) * u + k.bend * 4 * u * (1 - u), y: Math.max(BALL, k.y * u + LOFT * 4 * u * (1 - u)), z: DEEP * u }; }
  // Is the ball in this gnome? The hat gets thinner towards the tip.
  function hits(st, g, p, t) {
    var q = gnomeAt(st, g, t), k = KIND[g[0]], y = p.y - q.y, half;
    if (y < -BALL * 0.7 || y > k.h + BALL * 0.5) return false;
    half = y <= k.body ? k.w : k.w * 0.85 * (1 - (y - k.body) / (k.h - k.body));
    return Math.abs(p.x - q.x) < Math.max(0, half) + BALL * 0.75;
  }
  function start(st, k, home) { return { u: 0, k: k, dog: home, p: at(st, k, 0), done: null, ev: [] }; }
  // One step. time: the clock of the stage. s.done: 'goal', 'dog', 'pup', 'gnome', 'post' or 'wide'.
  function step(st, s, time) {
    if (s.done) return;
    var old = s.p.z, k = s.k, u, p, i, to;
    s.u = u = Math.min(1, s.u + STEP / FLIGHT); s.p = p = at(st, k, u);
    for (i = 0; i < st.g.length; i++) if (old < st.g[i][2] && p.z >= st.g[i][2] && hits(st, st.g[i], p, time)) { s.done = 'gnome'; s.who = i; return; }
    if (u * FLIGHT > DOG.react) {      // it follows the way the ball is heading right now
      to = clamp(p.x + ((k.x - st.b) + k.bend * 4 * (1 - 2 * u)) * (1 - u), -GOAL + 0.3, GOAL - 0.3);
      s.dog += clamp(to - s.dog, -st.v * STEP, st.v * STEP);
    }
    if (old < DOG_Z && p.z >= DOG_Z) {
      if (block(p, s.dog, DOG)) { s.done = 'dog'; return; }
      if (st.p && block(p, pupAt(st, time), PUP)) { s.done = 'pup'; return; }
    }
    if (u >= 1) {
      var ax = Math.abs(p.x);
      if (ax < GOAL - BALL * 0.6 && p.y < BAR - BALL * 0.6) { s.done = 'goal'; s.bell = !!st.c && Math.hypot(p.x - st.c[0], p.y - st.c[1]) < 0.62; s.top = p.y > 1.9; }
      else if (ax < GOAL + BALL && p.y < BAR + BALL) s.done = 'post';
      else s.done = 'wide';
    }
  }
  function block(p, x, d) { var a = (p.x - x) / (d.wide + BALL), b = (p.y - d.mid) / d.tall; return a * a + b * b < 1; }
  function run(st, k, home, time) { var s = start(st, k, home); while (!s.done) { step(st, s, time); time += STEP; } return s; }

  // ---------- a round ----------
  function create(stages) { return { stages: stages, at: 0, hearts: 3, home: 0, bells: 0, row: 0, bestRow: 0, bent: 0, saved: 0, kicks: 0, points: 0, over: false, won: false }; }
  function stage(g) { return g.stages[Math.min(g.at, g.stages.length - 1)]; }
  // The dog remembers: it waits part of the way to where the last ball went.
  function learn(home, x) { return clamp(home * 0.35 + clamp(x, -GOAL, GOAL) * 0.42, -1.9, 1.9); }
  function count(g, s) {
    var r = { back: false }; if (g.over) return r;
    g.kicks++; g.home = learn(g.home, s.k.x);
    if (s.done === 'goal') {
      g.at++; g.row++; g.bestRow = Math.max(g.bestRow, g.row); g.points += s.bell ? 150 : 100; if (Math.abs(s.k.bend) > 1.2) g.bent++;
      if (s.bell) { g.bells++; if (g.hearts < 3) { g.hearts++; r.back = true; } }
      if (g.at >= g.stages.length) { g.over = g.won = true; g.points += g.hearts * 100; }
    } else { g.row = 0; if (s.done === 'dog') g.saved++; g.hearts--; if (!g.hearts) g.over = true; }
    return r;
  }
  function mirror(st) {
    var o = { b: -st.b, v: st.v, g: st.g.map(function (g) { return [g[0], -g[1], g[2], g[3] || 0]; }), c: [-st.c[0], st.c[1]] };
    if (st.m) o.m = [-st.m[0], st.m[1]];
    if (st.p) o.p = 1;
    return o;
  }
  // The day's round: eight free kicks from the levels, easy ones first, half of them mirrored.
  function daily(levels, seed) {
    var r = rng(seed), out = [], used = {};
    [[2, 6], [4, 12], [6, 12], [12, 18], [12, 18], [18, 24], [20, 28], [24, 30]].forEach(function (z) {
      var l, s, key; do { l = z[0] + Math.floor(r() * (z[1] - z[0])); s = Math.floor(r() * levels[l].length); key = l + ':' + s; } while (used[key]);
      used[key] = true; out.push(r() < 0.5 ? mirror(levels[l][s]) : levels[l][s]);
    });
    return out;
  }
  var api = { DEEP: DEEP, GOAL: GOAL, BAR: BAR, BALL: BALL, STEP: STEP, FLIGHT: FLIGHT, BEND: BEND, LOFT: LOFT, DOG_Z: DOG_Z, KIND: KIND, rng: rng, clamp: clamp, gnomeAt: gnomeAt, pupAt: pupAt, at: at, start: start, step: step, run: run,
    create: create, stage: stage, learn: learn, count: count, mirror: mirror, daily: daily };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(typeof window !== 'undefined' ? window : this);
/* Gnome Advantage: how everything looks, and where a place in the garden is on the screen.
 * view: { x, y, k } made by game.js; Draw.spot(view, X, Y, Z) gives { x, y, s } (s: pixels per metre there). */
(function (root) {
  'use strict';
  var R = root.Rules, K = root.PlayKit, D = K.disc, O = K.oval;
  function P(c, d, fill, line, w) { var p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (line) { c.strokeStyle = line; c.lineWidth = w || 2; c.lineCap = c.lineJoin = 'round'; c.stroke(p); } }
  function B(c, x, y, w, h, r, color) { K.box(c, x, y, w, h, r); c.fillStyle = color; c.fill(); }
  function rnd(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
  function lin(c, y0, y1, list) { var g = c.createLinearGradient(0, y0, 0, y1); list.forEach(function (k, i) { g.addColorStop(i / (list.length - 1), k); }); return g; }
  function both(f) { f(-1); f(1); }
  // Draws a picture with its foot (bottom middle) at x, y.
  function stand(c, p, x, y, k, rot, sx) { var w = p.width / 2 * k, h = p.height / 2 * k; c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (sx) c.scale(sx, 1); c.drawImage(p, -w / 2, -h, w, h); c.restore(); }

  // ---------- the eye: behind the ball and a bit up ----------
  var BACK = 13.85, NEAR = (R.DEEP + BACK) / BACK;
  function view(w, h) {
    var W = Math.min(w, h * 0.64), goalS = W * 0.83 / (2 * R.GOAL), f = goalS * (R.DEEP + BACK), goalY = h * 0.415, ballY = h * 0.83, up = (ballY - goalY) / (goalS * NEAR - goalS);
    return { w: w, h: h, W: W, cx: w / 2, f: f, up: up, sky: goalY - up * goalS, goalS: goalS, goalY: goalY };
  }
  function spot(v, X, Y, Z) { var s = v.f / (Z + BACK); return { x: v.cx + X * s, y: v.sky + (v.up - Y) * s, s: s }; }
  // The other way for the goal line: a point on the screen to metres.
  function aimAt(v, x, y) { return { x: (x - v.cx) / v.goalS, y: v.up - (y - v.sky) / v.goalS }; }

  var LANDS = [
    { sky: ['#6fcaf4', '#c4eefb'], hedge: ['#3f9a4c', '#4fb058', '#6cc566'], grass: ['#74cc5e', '#66be54'], house: ['#fff1d6', '#e9d3ac', '#d9563f', '#b8432f'], sun: '#fff6c4', bed: ['#ff6b8f', '#ffd94f', '#fff', '#a98be8'] },
    { sky: ['#8fd9e8', '#e2f8ea'], hedge: ['#2f8a62', '#40a074', '#6abf8c'], grass: ['#8bd36a', '#7cc65e'], house: ['#cfe6f7', '#aac9e2', '#5a6f9e', '#465a86'], sun: '#fff', bed: ['#ff9a4f', '#fff', '#ffd94f', '#ff6b5e'] },
    { sky: ['#ffb98a', '#ffe9bd'], hedge: ['#6f9a3c', '#86b048', '#a9c85c'], grass: ['#a5cf5a', '#98c250'], house: ['#ffdcc9', '#eebfa5', '#8f5a9e', '#744684'], sun: '#fff3b8', bed: ['#e8505b', '#ffd94f', '#fff', '#ff9ac2'] },
    { sky: ['#f0885e', '#ffd9a0'], hedge: ['#c2662f', '#d98236', '#efa548'], grass: ['#cdb755', '#c0a94a'], house: ['#f3e2c4', '#d9c29c', '#6b8f5a', '#547346'], sun: '#fff0b0', bed: ['#e2542f', '#f8b13f', '#fff1c4', '#a8433a'] },
    { sky: ['#1a1f52', '#4a4a94'], hedge: ['#1f4a5c', '#28596b', '#35707f'], grass: ['#3a7a72', '#336e68'], house: ['#5a5a94', '#48487c', '#3a3264', '#2c264e'], sun: '#fdf4d0', bed: ['#bfe8ff', '#d9b8ff', '#fff3a8', '#ff9ac2'], night: true }
  ];

  function hedge(c, x0, x1, y, h, col, seed) {
    var i, n = Math.ceil((x1 - x0) / (h * 0.22)); c.fillStyle = col[0]; c.fillRect(x0, y - h * 0.86, x1 - x0, h * 0.86);
    for (i = 0; i <= n; i++) D(c, x0 + i * h * 0.22, y - h * 0.82 + rnd(seed + i) * h * 0.08, h * (0.14 + rnd(seed + i + 9) * 0.06), col[0]);
    for (i = 0; i < n * 6; i++) D(c, x0 + rnd(seed + i + 50) * (x1 - x0), y - rnd(seed + i + 350) * h * 0.92, h * (0.04 + rnd(i) * 0.06), col[1 + i % 2]);
  }
  function house(c, x, y, s, L) {
    c.save(); c.translate(x, y); c.scale(s, s);
    B(c, -62, -92, 124, 92, 4, L.house[0]); B(c, -62, -92, 22, 92, 4, L.house[1]); P(c, 'M-78 -88 L0 -146 L78 -88Z', L.house[2]); P(c, 'M-78 -88 L0 -146 L0 -132 L-60 -88Z', L.house[3]); B(c, 32, -146, 16, 40, 2, L.house[1]); B(c, 29, -150, 22, 8, 2, L.house[3]);
    var glow = L.night ? '#ffe28a' : '#bfe6f7';
    [[-34, -62], [34, -62]].forEach(function (q) { B(c, q[0] - 15, q[1] - 15, 30, 32, 4, '#fff'); B(c, q[0] - 12, q[1] - 12, 24, 26, 2, glow); c.fillStyle = '#fff'; c.fillRect(q[0] - 1.2, q[1] - 12, 2.4, 26); c.fillRect(q[0] - 12, q[1], 24, 2.4); B(c, q[0] - 17, q[1] + 16, 34, 7, 2, L.house[3]); for (var i = 0; i < 5; i++) D(c, q[0] - 13 + i * 6.5, q[1] + 14, 4.2, L.bed[i % 4]); });
    D(c, 0, -112, 9, '#fff'); D(c, 0, -112, 6.5, glow); c.restore();
  }
  function flowers(c, x, y, s, L, i) { var k; c.strokeStyle = L.hedge[0]; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s * 0.34); c.stroke(); for (k = 0; k < 6; k++) D(c, x + Math.cos(k * 1.05) * s * 0.1, y - s * 0.38 + Math.sin(k * 1.05) * s * 0.1, s * 0.075, L.bed[i % 4]); D(c, x, y - s * 0.38, s * 0.065, i % 4 === 1 ? '#c97f2a' : '#ffd23f'); }
  function backdrop(c, v, land) {
    var L = LANDS[land], w = v.w, h = v.h, i, x, y, a, b, back = spot(v, 0, 0, 23), hs = back.s, sunX = v.cx + v.W * 0.33;
    c.fillStyle = lin(c, 0, back.y, L.sky); c.fillRect(0, 0, w, h);
    if (L.night) { for (i = 0; i < 70; i++) { c.globalAlpha = 0.3 + rnd(i) * 0.7; D(c, rnd(i + 7) * w, rnd(i + 107) * back.y, 0.7 + rnd(i + 9) * 1.2, '#fff'); } c.globalAlpha = 1; }
    D(c, sunX, h * 0.115, v.W * 0.12, L.night ? 'rgba(255,250,220,.1)' : 'rgba(255,255,230,.3)'); D(c, sunX, h * 0.115, v.W * 0.075, L.sun);
    if (!L.night) for (i = 0; i < 3 + w / 350; i++) { x = rnd(i + 33) * w; y = h * (0.09 + rnd(i + 53) * 0.12); var q = 11 + rnd(i) * 12; c.globalAlpha = 0.8; [[-1.1, 0.15, 0.7], [0, -0.2, 1], [1.05, 0.1, 0.75], [0, 0.35, 0.8], [0.6, 0.35, 0.6], [-0.7, 0.38, 0.55]].forEach(function (k) { D(c, x + k[0] * q, y + k[1] * q, k[2] * q, '#fff'); }); c.globalAlpha = 1; }
    for (i = 0; i < w / 60 + 1; i++) { x = i * 66 + rnd(i) * 30; y = back.y - hs * 2.4; D(c, x, y - rnd(i + 5) * 26, 34 + rnd(i + 15) * 20, L.hedge[0]); D(c, x - 8, y - 10 - rnd(i + 5) * 26, 20 + rnd(i + 15) * 12, L.hedge[1]); }
    house(c, v.cx - v.W * 0.25, back.y - hs * 1.5, v.W / 330, L); if (w > v.W * 1.7) { house(c, v.cx + v.W * 1.0, back.y - hs * 1.5, v.W / 330, L); house(c, v.cx - v.W * 1.15, back.y - hs * 1.5, v.W / 350, L); }
    hedge(c, 0, w, back.y, hs * 3.1, L.hedge, 5);
    // the lawn, mown in stripes that get wider towards us
    for (i = 23; i > -14; i--) { a = spot(v, 0, 0, i); b = i > -13 ? spot(v, 0, 0, i - 1).y : h; c.fillStyle = L.grass[((i % 4) + 4) % 4 < 2 ? 0 : 1]; if (a.y < h) c.fillRect(0, a.y - 0.5, w, Math.min(h, b) - a.y + 1); }
    c.strokeStyle = 'rgba(255,255,255,.2)'; for (i = 0; i < 150; i++) { a = spot(v, (rnd(i) - 0.5) * 2 * w / v.goalS, 0, 22 - rnd(i + 200) * 32); if (a.y > h) continue; c.lineWidth = a.s * 0.02; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(a.x + a.s * 0.03, a.y - a.s * 0.09); c.stroke(); }
    // chalk: the goal line and the box
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineCap = 'butt'; line(c, v, -9, R.DEEP, 9, R.DEEP, 0.09); line(c, v, -5, R.DEEP, -5, 12.6, 0.09); line(c, v, 5, R.DEEP, 5, 12.6, 0.09); line(c, v, -5, 12.6, 5, 12.6, 0.09);
    // daisies in the grass, and flower beds along both sides, far ones first
    for (i = 0; i < 60; i++) { a = spot(v, (rnd(i + 3) - 0.5) * w / v.goalS * 1.05, 0, 17 - rnd(i + 90) * 26); if (a.y > h || Math.abs(a.x - v.cx) < a.s * 1.9 && a.y > h * 0.75) continue; for (x = 0; x < 5; x++) D(c, a.x + Math.cos(x * 1.257) * a.s * 0.045, a.y + Math.sin(x * 1.257) * a.s * 0.03, a.s * 0.03, i % 4 ? 'rgba(255,255,255,.9)' : L.bed[1]); D(c, a.x, a.y, a.s * 0.026, i % 4 ? '#ffcf4a' : '#fff'); }
    for (i = 0; i < 46; i++) both(function (m) { var z = 21 - i * 0.68, p = spot(v, 0, 0, z), side = Math.max(R.GOAL + 0.75, Math.min(6.4, w / 2 / p.s - 0.12)); if (z < 13 && z > 3 && i % 3) return; p = spot(v, m * (side - rnd(i + (m > 0 ? 7 : 3)) * 0.25), 0, z); if (p.y < h + 80) { O(c, p.x, p.y, p.s * 0.42, p.s * 0.13, 'rgba(30,60,30,.22)'); O(c, p.x + m * p.s * 0.1, p.y - p.s * 0.1, p.s * 0.3, p.s * 0.17, L.hedge[1]); flowers(c, p.x, p.y, p.s * (0.95 + rnd(i) * 0.5), L, i + (m > 0 ? 1 : 0)); flowers(c, p.x + m * p.s * 0.26, p.y + p.s * 0.06, p.s * 0.85, L, i + 2); } });
    if (w > v.W * 1.5) for (i = 0; i < 9; i++) both(function (m) { var p = spot(v, m * (11 + rnd(i + (m > 0 ? 70 : 30)) * 8), 0, 20 - i * 3), r = p.s * (0.9 + rnd(i) * 0.6); O(c, p.x, p.y, r * 1.1, r * 0.3, 'rgba(20,60,30,.2)'); D(c, p.x, p.y - r * 0.8, r, L.hedge[0]); D(c, p.x - r * 0.2, p.y - r, r * 0.7, L.hedge[1]); D(c, p.x - r * 0.35, p.y - r * 1.2, r * 0.35, L.hedge[2]); });
    goal(c, v);
  }
  function line(c, v, x0, z0, x1, z1, wide) { var a = spot(v, x0, 0, z0), b = spot(v, x1, 0, z1); c.lineWidth = wide * (a.s + b.s) / 2; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); }
  function goal(c, v) {
    var a = spot(v, -R.GOAL, 0, R.DEEP), b = spot(v, R.GOAL, R.BAR, R.DEEP), e = spot(v, -R.GOAL + 0.15, 0, R.DEEP + 1.7), f = spot(v, R.GOAL - 0.15, R.BAR - 0.35, R.DEEP + 1.4), i, k;
    c.fillStyle = 'rgba(20,50,40,.2)'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, a.y); c.lineTo(f.x, e.y); c.lineTo(e.x, e.y); c.fill(); c.fillRect(a.x, b.y, b.x - a.x, a.y - b.y);
    c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.beginPath();
    for (i = 0; i <= 24; i++) { k = i / 24; c.moveTo(a.x + (b.x - a.x) * k, b.y); c.lineTo(e.x + (f.x - e.x) * k, f.y); c.lineTo(e.x + (f.x - e.x) * k, e.y); }
    for (i = 0; i <= 9; i++) { k = f.y + (e.y - f.y) * i / 9; c.moveTo(e.x, k); c.lineTo(f.x, k); var q = b.y + (a.y - b.y) * i / 9; c.moveTo(a.x, q); c.lineTo(e.x, k); c.moveTo(b.x, q); c.lineTo(f.x, k); }
    c.stroke();
    var t = Math.max(4, a.s * 0.13); c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = 'rgba(20,40,50,.25)'; c.lineWidth = t; c.beginPath(); c.moveTo(a.x + 3, a.y + 1); c.lineTo(a.x + 3, b.y + 3); c.lineTo(b.x + 3, b.y + 3); c.lineTo(b.x + 3, a.y + 1); c.stroke();
    c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(a.x, b.y); c.lineTo(b.x, b.y); c.lineTo(b.x, a.y); c.stroke(); c.strokeStyle = '#d5dfe8'; c.lineWidth = t * 0.3; c.beginPath(); c.moveTo(a.x + t * 0.3, a.y); c.lineTo(a.x + t * 0.3, b.y + t * 0.3); c.lineTo(b.x - t * 0.3, b.y + t * 0.3); c.stroke();
  }

  // ---------- the gnomes. 100 px per metre in these pictures, foot at the bottom ----------
  var COATS = [['#3f7fd0', '#2f63a8', '#e8443c', '#b92f2b'], ['#e8443c', '#b92f2b', '#3f9a4c', '#2c7538'], ['#4aa85a', '#35824a', '#f0a02e', '#c97a1c'], ['#8f62c4', '#6f479e', '#2f9fb8', '#227a90'], ['#f0a02e', '#c97a1c', '#d8487c', '#a93260']];
  // mood: 0 calm, 1 worried (the ball is coming), 2 hit, 3 glad
  function gnome(kind, who, mood) {
    var C = COATS[who % COATS.length], tall = kind === 't', wide = kind === 'w', hat = tall ? 146 : 62, H = 78 + hat + 14, W = wide ? 190 : 110;
    return K.pic('gn' + kind + who % 5 + mood, W, H, function (c) {
      c.translate(W / 2, H);
      if (!wide) { O(c, -13, -5, 13, 7, '#4a3328'); O(c, 13, -5, 13, 7, '#4a3328'); O(c, -13, -7, 10, 4, '#6b4c3a'); O(c, 13, -7, 10, 4, '#6b4c3a'); }
      P(c, 'M-27 -8 Q-34 -40 -22 -60 L22 -60 Q34 -40 27 -8 Q0 0 -27 -8Z', C[0]); P(c, 'M-27 -8 Q-34 -40 -22 -60 L-10 -60 Q-19 -34 -14 -5Z', C[1]);
      c.fillStyle = '#3b2a24'; c.fillRect(-28, -28, 56, 7); B(c, -7, -31, 14, 13, 3, '#ffcf4a'); B(c, -3.5, -27.5, 7, 6, 1, '#3b2a24');
      // arms: held in front, as in any wall
      if (mood === 3) { both(function (m) { P(c, 'M' + m * 24 + ' -52 Q' + m * 42 + ' -62 ' + m * 40 + ' -80', null, C[1], 13); D(c, m * 40, -84, 7.5, '#f7c9a0'); }); }
      else { both(function (m) { P(c, 'M' + m * 25 + ' -50 Q' + m * 34 + ' -28 ' + m * 8 + ' -18', null, C[1], 12); D(c, m * 5, -17, 7, '#f7c9a0'); }); }
      // face and beard
      D(c, 0, -72, 22, '#f7c9a0'); O(c, -21, -70, 5, 7, '#efb68a'); O(c, 21, -70, 5, 7, '#efb68a');
      P(c, 'M-23 -72 Q-28 -46 -12 -36 Q-6 -27 0 -25 Q6 -27 12 -36 Q28 -46 23 -72 Q12 -60 0 -61 Q-12 -60 -23 -72Z', '#fff'); P(c, 'M-23 -72 Q-28 -46 -12 -36 Q-6 -27 0 -25 Q-12 -42 -13 -62Z', '#e2e6ee');
      P(c, 'M-15 -61 Q-6 -69 0 -62 Q6 -69 15 -61 Q7 -53 0 -58 Q-7 -53 -15 -61Z', '#fff', '#dfe4ec', 1.5);
      if (mood === 2) { both(function (m) { P(c, 'M' + (m * 9 - 4) + ' -80 l8 7 m0 -7 l-8 7', null, '#3a2b2b', 3); }); O(c, 0, -51, 4, 5, '#8f3a34'); }
      else if (mood === 3) { P(c, 'M-14 -75 q5 -7 10 0 M4 -75 q5 -7 10 0', null, '#3a2b2b', 3); P(c, 'M-7 -55 Q0 -45 7 -55Z', '#8f3a34'); }
      else { both(function (m) { D(c, m * 9, -76, mood ? 6 : 5, '#fff'); D(c, m * 9, -76, mood ? 2.3 : 3, '#3a2b2b'); }); if (mood) O(c, 0, -52, 3.5, 4.5, '#8f3a34'); else P(c, 'M-15 -83 q6 -4 11 -1 M15 -83 q-6 -4 -11 -1', null, '#fff', 3.5); }
      D(c, 0, -67, 7.5, '#f0a07c'); D(c, -2, -69, 3, '#ffc4a4'); O(c, -15, -67, 5, 3.5, 'rgba(240,90,80,.35)'); O(c, 15, -67, 5, 3.5, 'rgba(240,90,80,.35)');
      // the hat
      var top = -78 - hat, lean = tall ? 10 : 7;
      P(c, 'M-27 -80 Q-14 ' + (top * 0.62 - 30) + ' ' + lean + ' ' + top + ' Q16 ' + (top * 0.62 - 26) + ' 27 -80 Q0 -92 -27 -80Z', C[2]); P(c, 'M-27 -80 Q-14 ' + (top * 0.62 - 30) + ' ' + lean + ' ' + top + ' Q-4 ' + (top * 0.6 - 20) + ' -11 -86Z', C[3]);
      if (tall) for (var i = 0; i < 4; i++) D(c, 2 + (i % 2 ? 5 : -4) * (1 - i * 0.18), -104 - i * 26, 5.5 - i * 0.9, '#fff');
      P(c, 'M-28 -79 Q0 -93 28 -79', null, C[3], 7);
      if (kind === 'j') { [-13, 13].forEach(function (x) { P(c, 'M' + (x - 9) + ' -3 q9 -6 18 0 q-9 5 -18 0', null, '#b8c2d4', 3); }); D(c, lean, top + 2, 7, '#fff'); D(c, lean - 2, top, 4, '#eef2fa'); }
      if (wide) {        // behind a barrow of flowers
        P(c, 'M-66 -48 L66 -48 L48 -12 L-48 -12Z', '#4f8fc9'); P(c, 'M-66 -48 L-48 -48 L-34 -12 L-48 -12Z', '#3c74aa'); B(c, -70, -53, 140, 8, 4, '#77b0e2');
        for (var k = 0; k < 9; k++) { var x = -56 + k * 14, y = -58 - rnd(k + 3) * 9; D(c, x, y + 6, 10, '#4fae5c'); for (var q = 0; q < 5; q++) D(c, x + Math.cos(q * 1.257) * 5.5, y + Math.sin(q * 1.257) * 5.5, 4.4, ['#ff6b8f', '#ffd94f', '#fff', '#ff9a4f'][k % 4]); D(c, x, y, 3.2, k % 4 === 1 ? '#c97f2a' : '#ffcf4a'); }
        D(c, 0, -10, 11, '#33333f'); D(c, 0, -10, 5, '#b8c2d4');
      }
    });
  }

  // ---------- the dog, 100 px per metre. pose: sit, run0, run1, leap, glad, sad ----------
  function dog(pose, pup) {
    var c1 = pup ? '#f3c78a' : '#fff', c2 = pup ? '#d99a58' : '#8a93a6', c3 = pup ? '#fff1dc' : '#dfe5ee', leap = pose === 'leap';
    return K.pic('dog' + pose + (pup ? 'p' : ''), 200, 190, function (c) {
      c.translate(100, 186); var i, run = pose === 'run0' || pose === 'run1', s = pose === 'run1' ? 1 : -1;
      if (leap) {        // stretched out, facing right; paws first
        c.translate(0, -62); P(c, 'M-52 -8 Q-78 -26 -86 -12', null, c2, 15); P(c, 'M-44 10 L-74 24 M-36 16 L-62 36', null, c3, 16); O(c, -12, 2, 46, 28, c2); O(c, -6, 8, 40, 22, c1); P(c, 'M26 6 L66 -2 M22 16 L62 16', null, c1, 17); glove(c, 72, -4); glove(c, 68, 19); face(c, 22, -20, 0.9); return;
      }
      // tail, body and legs, seen from the front
      P(c, 'M34 -34 Q62 -44 ' + (pose === 'glad' ? '58 -78' : '56 -58'), null, c2, 14);
      O(c, 0, -42, 40, 36, c2); O(c, 0, -36, 32, 32, c1); for (i = 0; i < 7; i++) D(c, -24 + i * 8, -18 + Math.abs(i - 3) * -2, 8, c3);
      both(function (m) { var up = run && m === s ? -10 : 0; B(c, m * 24 - 10, -34 + up, 20, 32, 10, c1); O(c, m * 24, -5 + up, 13, 7, c3); });
      if (pose === 'glad') both(function (m) { P(c, 'M' + m * 32 + ' -56 L' + m * 54 + ' -88', null, c1, 16); glove(c, m * 57, -94); });
      else both(function (m) { var y = run && m !== s ? -58 : -42; P(c, 'M' + m * 34 + ' -58 L' + m * 54 + ' ' + y, null, c1, 16); glove(c, m * 60, y + 1); });
      face(c, 0, pose === 'sad' ? -84 : -92, 1.05);
    });
    function glove(c, x, y) { D(c, x, y, 12.5, '#ffcf4a'); D(c, x - 2, y - 2, 8.5, '#ffe28a'); P(c, 'M' + (x - 5) + ' ' + (y - 9) + ' v7 M' + x + ' ' + (y - 11) + ' v8 M' + (x + 5) + ' ' + (y - 9) + ' v7', null, '#d99a1c', 2); }
    function face(c, x, y, k) {
      c.save(); c.translate(x, y); c.scale(k, k); var i, a;
      both(function (m) { P(c, 'M' + m * 24 + ' -20 Q' + m * 50 + ' -22 ' + m * 46 + ' 14 Q' + m * 34 + ' 18 ' + m * 26 + ' 2Z', c2); });
      for (i = 0; i < 16; i++) { a = i * 0.3927; D(c, Math.cos(a) * 28, Math.sin(a) * 26, 8, i > 8 && !pup ? c2 : c1); } O(c, 0, 0, 32, 29, c1); P(c, 'M-33 -4 Q-30 -36 0 -35 Q-6 -16 -10 -2 Q-22 6 -33 -4Z', c2);
      if (pose === 'glad') P(c, 'M-18 -5 q6 -8 12 0 M6 -5 q6 -8 12 0', null, '#2b2430', 4);
      else if (pose === 'sad') P(c, 'M-18 -8 q6 6 12 0 M6 -8 q6 6 12 0', null, '#2b2430', 4);
      else both(function (m) { D(c, m * 12, -6, 6.2, m < 0 && !pup ? '#fff' : '#2b2430'); D(c, m * 12, -6, 5, '#2b2430'); D(c, m * 12 + 1.7, -8, 1.9, '#fff'); });
      O(c, 0, 12, 15, 11, c3); O(c, 0, 6, 7.5, 5.5, '#2b2430'); O(c, -2, 4.4, 2.4, 1.5, '#7a7488');
      if (pose !== 'sit' && pose !== 'sad') { P(c, 'M-9 14 Q0 20 9 14 Q8 24 0 24 Q-8 24 -9 14Z', '#8f3a34'); P(c, 'M-3 20 Q0 32 6 20Z', '#ff8f9a'); } else P(c, 'M0 11 v4 M-8 15 q4 5 8 0 q4 5 8 0', null, '#2b2430', 2.6);
      P(c, 'M-22 26 Q0 38 22 26', null, pup ? '#3f7fd0' : '#e8443c', 6); D(c, 0, 33, 5, '#ffcf4a'); c.restore();
    }
  }
  function ball(c, x, y, r, spin) {
    D(c, x, y, r * 1.04, '#33405a'); D(c, x, y, r * 0.97, '#fff'); c.save(); c.beginPath(); c.arc(x, y, r * 0.97, 0, 7); c.clip(); D(c, x + r * 0.16, y + r * 0.2, r * 0.98, '#dde4f0'); D(c, x - r * 0.12, y - r * 0.14, r * 0.86, '#fff');
    c.translate(x, y); c.rotate(spin * 0.7); c.fillStyle = '#2b3350';
    for (var i = -1; i < 6; i++) { var a = i * 1.257, d = i < 0 ? 0 : r * 0.92, q = i < 0 ? 0.36 : 0.33, px = Math.cos(a) * d + (i < 0 ? 0 : 0), py = Math.sin(a) * d; c.beginPath(); for (var k = 0; k < 5; k++) c[k ? 'lineTo' : 'moveTo'](px + Math.cos(k * 1.257 + a) * r * q, py + Math.sin(k * 1.257 + a) * r * q); c.fill(); }
    c.restore();
  }
  function bell(c, x, y, s, swing, hang) {
    var p = K.pic('bell', 70, 80, function (g) { g.translate(35, 8); P(g, 'M-9 6 Q0 -9 9 6', null, '#8a5a1c', 5); P(g, 'M-15 6 L15 6 L25 52 Q0 60 -25 52Z', '#f2b52e'); P(g, 'M-15 6 L-5 6 L-10 55 L-25 52Z', '#d08f1a'); P(g, 'M6 14 L12 44', null, '#ffe59a', 5); O(g, 0, 54, 24, 6, '#a86a14'); D(g, 0, 59, 7, '#6b4312'); });
    c.save(); if (hang) { c.strokeStyle = '#f4ead2'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, hang); c.lineTo(x, y - s * 0.26); c.stroke(); } c.translate(x, y - s * 0.3); c.rotate(swing); var k = s * 0.62 / 66; c.drawImage(p, -35 * k, -4 * k, 70 * k, 80 * k); c.restore();
  }
  root.Draw = { LANDS: LANDS, view: view, spot: spot, aimAt: aimAt, backdrop: backdrop, gnome: gnome, dog: dog, ball: ball, bell: bell, stand: stand, P: P };
})(window);
return window.Draw;
},
curling: function (window) {
/* Belly Curling: rules with no DOM (node bellycurling/tests/rules.test.js).
 *
 * The rink is 6 wide (x -3..3) and runs from z = 0, where you push off, to the rings around z = 22.
 * Each side slides four penguins. The side with a penguin nearest the middle gets one point for each
 * of its penguins that lies closer than the best one of the other side. Two rounds, then sudden death. */
(function (root) {
  'use strict';
  var SIDE = 3, HOUSE = 22, RING = 2.4, BACK = 25.9, SHORT = 11, STEP = 1 / 120, ICE = 1.6;
  var V0 = 5.4, V1 = 6.4, TURN = 0.2;

  // r: size, m: weight, ice: how much the ice slows it, curl: bends back towards the middle line
  var KINDS = {
    bo: { name: 'Bo', r: 0.42, m: 1, ice: 1, curl: 0 },
    pip: { name: 'Pip', r: 0.33, m: 0.55, ice: 0.82, curl: 0 },
    berta: { name: 'Berta', r: 0.54, m: 2.3, ice: 1.12, curl: 0 },
    twirl: { name: 'Twirl', r: 0.42, m: 1, ice: 1, curl: 0.42 }
  };
  var TEAM = ['bo', 'pip', 'berta', 'twirl'];

  // things: rock (bounces), snow (slows), hole (gone), fish (extra points for you), drum (kicks you away),
  // slick (polished ice, hardly slows), blow (a wind from below pushes sideways, `push` is how hard and which way),
  // ball (a snowball rolling from side to side; always before the red line, so it never meets a penguin lying still)
  function t(kind, x, z, r) { return { kind: kind, x: x, z: z, r: r || { rock: 0.42, snow: 0.95, hole: 0.6, fish: 0.4, drum: 0.46, slick: 1.05, blow: 1 }[kind] }; }
  function blow(x, z, push, r) { var o = t('blow', x, z, r); o.push = push; return o; }
  function ball(z, far, pace, from) { return { kind: 'ball', x: 0, z: z, r: 0.55, far: far, pace: pace, from: from || 0 }; }
  function where(o, time) { return o.kind === 'ball' ? Math.sin(time * o.pace + o.from) * o.far : o.x; }
  // How long until every ball on the rink is back where it was; 0 without balls. They share one pace.
  function lap(rink) { var b = rink.things.filter(function (o) { return o.kind === 'ball'; })[0]; return b ? Math.PI * 2 / b.pace : 0; }
  // miss: how far off the other team is, smaller is better
  var RINKS = [
    { name: 'Puddle Pond', foe: 'seal', miss: 3.6, things: [t('fish', 0, 9)] },
    { name: 'Seal Bay', foe: 'seal', miss: 2.7, things: [t('fish', -1.4, 12), t('fish', 1.4, 16)] },
    { name: 'Two Rocks', foe: 'puffin', miss: 2.1, things: [t('rock', -1.3, 15), t('rock', 1.3, 15), t('fish', 0, 15)] },
    { name: 'Snowy Lane', foe: 'puffin', miss: 1.6, things: [t('snow', -1.7, 11), t('snow', 1.5, 15.5), t('fish', 1.6, 11), t('fish', -1.6, 16)] },
    { name: 'Thin Ice', foe: 'walrus', miss: 1.45, things: [t('hole', 0, 13), t('fish', -1, 13), t('fish', 1, 13)] },
    { name: 'Walrus Row', foe: 'walrus', miss: 1.3, things: [t('rock', 0, 17), t('snow', -2, 13), t('fish', 2, 12), t('fish', 0, 12)] },
    { name: 'Crosswind', foe: 'puffin', miss: 1.15, wind: 0.16, things: [t('fish', 1.8, 10), t('fish', -1.8, 14)] },
    { name: 'Fishing Holes', foe: 'seal', miss: 1.0, things: [t('hole', -1.6, 12), t('hole', 1.6, 12), t('hole', 0, 16.5), t('fish', 0, 12)] },
    { name: 'Bear Garden', foe: 'bear', miss: 0.85, things: [t('rock', -1.8, 18.6), t('rock', 1.8, 18.6), t('snow', 0, 12), t('fish', -2, 12), t('fish', 2, 12)] },
    { name: 'The Big Freeze', foe: 'bear', miss: 0.65, wind: -0.12, things: [t('hole', -2.1, 14), t('rock', 0.9, 16), t('snow', 1.9, 11), t('fish', -0.6, 13), t('fish', 2.2, 17)] },
    // morning
    { name: 'Drum Corner', foe: 'seal', miss: 1.9, theme: 1, tip: 'Drums kick you away', things: [t('drum', -1.1, 24.9), t('drum', 0, 25.1), t('drum', 1.1, 24.9), t('fish', -1.5, 13), t('fish', 1.5, 13)] },
    { name: 'Slippery Slope', foe: 'fox', miss: 1.6, theme: 1, tip: 'Polished ice: push softly', things: [t('slick', 0, 8, 1.2), t('slick', -0.5, 11.5, 1.2), t('slick', 0.5, 15, 1.2), t('fish', -1.9, 11), t('fish', 1.9, 15)] },
    { name: 'Snowball Alley', foe: 'puffin', miss: 1.35, theme: 1, tip: 'Wait for the snowball', things: [ball(8.5, 2.1, 1.7), t('fish', -1.3, 13), t('fish', 1.3, 16)] },
    { name: 'Blowhole Bay', foe: 'walrus', miss: 1.2, theme: 1, tip: 'The bubbles push sideways', things: [blow(0, 9, 1.5, 1.3), blow(0, 15, -1.5, 1.3), t('fish', -1.8, 12), t('fish', 1.8, 17.5)] },
    { name: 'Fox Hollow', foe: 'fox', miss: 1.05, theme: 1, things: [t('drum', -1.7, 18), t('drum', 1.7, 18), t('hole', -1.7, 12, 0.5), t('hole', 1.7, 12, 0.5), t('fish', 0, 12), t('fish', -2.1, 15), t('fish', 2.1, 15)] },
    // the winter carnival
    { name: 'Drum Roll', foe: 'owl', miss: 1.1, theme: 2, things: [t('drum', -2, 14), t('drum', 0, 15.5), t('drum', 2, 14), t('slick', -1, 10), t('slick', 1, 10), t('fish', -1, 15), t('fish', 1, 15)] },
    { name: 'Glass Lake', foe: 'owl', miss: 0.95, theme: 2, things: [t('slick', 0, 10, 1.5), t('slick', 0, 14.5, 1.5), t('hole', -2.2, 12.5), t('hole', 2.2, 12.5), t('rock', 0, 18.2), t('fish', -1.3, 17.5), t('fish', 1.3, 17.5)] },
    { name: 'Rolling Thunder', foe: 'bear', miss: 0.85, theme: 2, tip: 'Two at a time', things: [ball(6.5, 2, 1.5), ball(9.5, 2, 1.5, 2.6), t('snow', -1.8, 15), t('snow', 1.8, 15), t('fish', 0, 15)] },
    { name: 'Whirlwind Ridge', foe: 'owl', miss: 0.75, theme: 2, wind: 0.14, things: [blow(-1.2, 9, 1.9), blow(1.2, 14, -2.2), t('drum', -1.5, 18.4), t('hole', 1.9, 17.6), t('fish', 0, 12), t('fish', -2, 15)] },
    { name: 'The Royal Rink', foe: 'king', miss: 0.55, theme: 2, tip: 'The King has never lost', things: [ball(8, 2, 1.6), t('slick', -1.5, 13), blow(1.4, 13, -1.6), t('drum', -1.7, 24.4), t('drum', 1.7, 24.4), t('rock', 0, 16.4), t('fish', -1.2, 16.5), t('fish', 1.2, 16.5)] }
  ];

  function newSheet(rink) { return { rink: rink, stones: [], fish: rink.things.filter(function (o) { return o.kind === 'fish'; }).map(function () { return true; }), sweep: 0, steer: 0, t: 0, events: [] }; }

  // power 0..1, angle in radians from straight ahead (right is +)
  function slide(sh, team, kind, angle, power) {
    var k = KINDS[kind], v = V0 + V1 * Math.max(0, Math.min(1, power));
    angle = Math.max(-TURN, Math.min(TURN, angle));
    var s = { team: team, kind: kind, r: k.r, m: k.m, ice: k.ice, x: 0, z: 0, vx: Math.sin(angle) * v, vz: Math.cos(angle) * v, curl: angle ? -Math.sign(angle) * k.curl : 0, live: true, thrown: true, bumped: false, spin: 0 };
    sh.stones.push(s); sh.sweep = sh.steer = 0;
    return s;
  }
  function moving(sh) { return sh.stones.some(function (s) { return s.live && (s.vx || s.vz); }); }

  function step(sh, dt) {
    var st = sh.stones, i, j, s, o, d, dx, dz, v, things = sh.rink.things;
    sh.t += dt;
    for (i = 0; i < st.length; i++) {
      s = st[i];
      if (!s.live || (!s.vx && !s.vz)) continue;
      v = Math.sqrt(s.vx * s.vx + s.vz * s.vz);
      var slow = ICE * s.ice, rub = s.thrown && !s.bumped && s.z > 1.5 ? sh.sweep : 0, fish = 0;
      for (j = 0; j < things.length; j++) {
        o = things[j]; dx = s.x - where(o, sh.t); dz = s.z - o.z; d = Math.sqrt(dx * dx + dz * dz);
        if (o.kind === 'snow' && d < o.r) slow *= 2.1;
        else if (o.kind === 'slick' && d < o.r) slow *= 0.3;
        else if (o.kind === 'blow' && d < o.r) s.vx += o.push * dt;
        else if (o.kind === 'ball' && d < o.r + s.r) {
          var roll = Math.cos(sh.t * o.pace + o.from) * o.far * o.pace, hit = (s.vx - roll) * dx / d + s.vz * dz / d;
          dx /= d; dz /= d; s.x = where(o, sh.t) + dx * (o.r + s.r); s.z = o.z + dz * (o.r + s.r);
          if (hit < 0) { s.vx -= 1.6 * hit * dx; s.vz -= 1.6 * hit * dz; s.bumped = true; sh.events.push({ type: 'bump', x: s.x - dx * s.r, z: s.z - dz * s.r, hard: Math.min(1, -hit / 7), a: s }); }
        }
        else if (o.kind === 'drum' && d < o.r + s.r) {
          dx /= d; dz /= d; s.x = o.x + dx * (o.r + s.r); s.z = o.z + dz * (o.r + s.r);
          var into = s.vx * dx + s.vz * dz;
          if (into < 0) { var kick = -into * 1.95 + 0.9 / Math.sqrt(s.m); s.vx += kick * dx; s.vz += kick * dz; s.bumped = true; sh.events.push({ type: 'bump', drum: o, x: s.x - dx * s.r, z: s.z - dz * s.r, hard: Math.min(1, -into / 6 + 0.2), a: s }); }
        }
        else if (o.kind === 'hole' && d < o.r) { s.live = false; sh.events.push({ type: 'splash', s: s, x: o.x, z: o.z }); }
        else if (o.kind === 'rock' && d < o.r + s.r) {
          dx /= d; dz /= d; s.x = o.x + dx * (o.r + s.r); s.z = o.z + dz * (o.r + s.r);
          var n = s.vx * dx + s.vz * dz;
          if (n < 0) { s.vx -= 1.7 * n * dx; s.vz -= 1.7 * n * dz; s.bumped = true; sh.events.push({ type: 'bump', x: s.x - dx * s.r, z: s.z - dz * s.r, hard: Math.min(1, -n / 7), a: s }); }
        }
        if (o.kind === 'fish') { if (sh.fish[fish] && d < o.r + s.r) { sh.fish[fish] = false; sh.events.push({ type: 'fish', x: o.x, z: o.z, s: s }); } fish++; }
      }
      if (!s.live) continue;
      slow *= 1 - 0.36 * rub;
      var bend = (s.bumped ? 0 : s.curl) + (sh.rink.wind || 0) + rub * sh.steer * 0.85, k = Math.max(0, 1 - slow * dt / v);
      s.vx = s.vx * k + bend * dt; s.vz *= k;
      s.x += s.vx * dt; s.z += s.vz * dt; s.spin += (s.curl * 5 + s.vx) * dt;
      if (Math.abs(s.x) > SIDE - s.r) {                 // the snowbanks are soft
        s.x = Math.sign(s.x) * (SIDE - s.r);
        if (Math.abs(s.vx) > 0.6) sh.events.push({ type: 'bump', x: Math.sign(s.x) * SIDE, z: s.z, hard: Math.min(1, Math.abs(s.vx) / 5), a: s, soft: true });
        s.vx *= -0.45; s.bumped = true;
      }
      if (s.z > BACK) { s.live = false; sh.events.push({ type: 'splash', s: s, x: s.x, z: BACK + 0.4 }); continue; }
      if (s.vx * s.vx + s.vz * s.vz < 0.0036) {
        s.vx = s.vz = 0;
        if (s.z < SHORT) { s.live = false; sh.events.push({ type: 'short', s: s }); }
      }
    }
    for (i = 0; i < st.length; i++) for (j = i + 1; j < st.length; j++) {
      var a = st[i], b = st[j];
      if (!a.live || !b.live || (!a.vx && !a.vz && !b.vx && !b.vz)) continue;
      dx = b.x - a.x; dz = b.z - a.z; d = Math.sqrt(dx * dx + dz * dz);
      var gap = d - a.r - b.r;
      if (gap >= 0 || !d) continue;
      dx /= d; dz /= d; var m = a.m + b.m;
      a.x += dx * gap * b.m / m; a.z += dz * gap * b.m / m; b.x -= dx * gap * a.m / m; b.z -= dz * gap * a.m / m;
      v = (a.vx - b.vx) * dx + (a.vz - b.vz) * dz;
      if (v <= 0) continue;
      var p = 1.82 * v / m;
      a.vx -= p * b.m * dx; a.vz -= p * b.m * dz; b.vx += p * a.m * dx; b.vz += p * a.m * dz;
      a.bumped = b.bumped = true;
      sh.events.push({ type: 'bump', x: a.x + dx * a.r, z: a.z + dz * a.r, hard: Math.min(1, v / 7), a: a, b: b });
    }
  }
  function dist(s) { return Math.sqrt(s.x * s.x + (s.z - HOUSE) * (s.z - HOUSE)); }
  // { team, n, stones } for the round as it lies; team -1 when nobody is on the rings
  function count(sh) {
    var on = sh.stones.filter(function (s) { return s.live && dist(s) < RING + s.r; }).sort(function (a, b) { return dist(a) - dist(b); });
    if (!on.length) return { team: -1, n: 0, stones: [] };
    var got = [];
    for (var i = 0; i < on.length && on[i].team === on[0].team; i++) got.push(on[i]);
    return { team: on[0].team, n: got.length, stones: got };
  }

  // ---------- the other team ----------
  function copy(sh) { return { rink: sh.rink, stones: sh.stones.map(function (s) { return Object.assign({}, s); }), fish: sh.fish.slice(), sweep: 0, steer: 0, t: sh.t, events: [] }; }
  function worth(sh, team) {
    var c = count(sh), v = c.team < 0 ? 0 : (c.team === team ? 1 : -1) * c.n * 10;
    sh.stones.forEach(function (s) { if (s.live) v += (s.team === team ? 1 : -1.1) * Math.max(0, 4 - dist(s)); });
    return v;
  }
  function tryOut(sh, team, kind, angle, power, t) {
    var c = copy(sh), n = 0; c.t = t;
    slide(c, team, kind, angle, power);
    while (moving(c) && n++ < 1500) step(c, STEP * 1.5);
    return worth(c, team);
  }
  function wobble(rand) { return rand() + rand() + rand() - 1.5; }       // about -1.5..1.5, mostly near 0
  // Thinks a little at a time so the picture never stops: call .next() until .done, then .best.
  function thinker(sh, team, kinds, miss, rand) {
    var todo = [], best = null, t0 = sh.t;      // snowballs roll on while it thinks: the plan is for the moment it began
    kinds.slice(0, 2).forEach(function (kind) {
      var mid = needed(kind);
      for (var a = -4; a <= 4; a++) (sh.rink.things.some(function (o) { return o.kind === 'slick'; }) ? [-0.36, -0.24, -0.13, -0.05, 0.03, 0.28] : [-0.05, 0, 0.05, 0.28]).forEach(function (p) { todo.push({ kind: kind, angle: a * 0.026 - (sh.rink.wind || 0) * 0.17 + (KINDS[kind].curl && a ? Math.sign(a) * 0.05 : 0), power: mid + p + (rand() - 0.5) * 0.02 }); });
    });
    return {
      done: false, best: null, t0: t0,
      next: function () {
        var c = todo.pop();
        if (!c) {
          this.done = true;
          this.best = { kind: best.kind, angle: best.angle + wobble(rand) * 0.014 * miss, power: Math.max(0.05, Math.min(1, best.power + wobble(rand) * 0.035 * miss)) };
          return;
        }
        var v = tryOut(sh, team, c.kind, c.angle, c.power, t0) - (c.power > 0.6 ? 0.5 : 0);
        if (!best || v > best.v) { best = c; best.v = v; }
      }
    };
  }
  // The power that stops a penguin in the middle of the rings with no sweeping.
  function needed(kind) { return (Math.sqrt(2 * ICE * KINDS[kind].ice * HOUSE) - V0) / V1; }

  function stars(margin) { return margin >= 4 ? 3 : margin >= 2 ? 2 : margin > 0 ? 1 : 0; }
  function points(margin, fish) { return margin > 0 ? 100 + Math.min(8, margin) * 25 + fish * 10 : 0; }

  var api = { SIDE: SIDE, HOUSE: HOUSE, RING: RING, BACK: BACK, SHORT: SHORT, STEP: STEP, TURN: TURN, KINDS: KINDS, TEAM: TEAM, RINKS: RINKS, newSheet: newSheet, slide: slide, moving: moving, step: step,
    dist: dist, count: count, thinker: thinker, needed: needed, stars: stars, points: points, where: where, lap: lap };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(window);
/* Belly Curling: the rink seen from behind the penguin, and the animals. */
(function (root) {
  'use strict';
  var R = root.Rules, K = root.PlayKit;
  var RED = '#e8434f', BLUE = '#3f7fe8';

  // ---------- camera ----------
  // o: { x, h, z, tilt }; to(x, y, z) gives { x, y, u } with u = size of one unit there.
  function camera(w, h) {
    var U = Math.min(w / 390, h / 760), f = 470 * U, cam = { x: 0, h: 5, z: -5.5, tilt: 0.35, cs: 1, sn: 0, w: w, hgt: h, U: U };
    cam.aim = function () { cam.cs = Math.cos(cam.tilt); cam.sn = Math.sin(cam.tilt); cam.mid = h * 0.5; cam.sky = cam.mid - f * Math.tan(cam.tilt); };
    cam.to = function (x, y, z, out) {
      out = out || {};
      var dz = z - cam.z, dy = y - cam.h, deep = Math.max(0.4, dz * cam.cs - dy * cam.sn), up = dy * cam.cs + dz * cam.sn;
      out.u = f / deep; out.x = w / 2 + (x - cam.x) * out.u; out.y = cam.mid - up * out.u;
      return out;
    };
    cam.aim(); return cam;
  }

  // ---------- animals ----------
  // Lying on the belly, face towards you. 100 x 100, the ice is at y = 84.
  function eyes(c, x, y, gap, r, mood) {
    [-1, 1].forEach(function (k) {
      var ex = x + k * gap;
      if (mood === 'sleep' || mood === 'glee') {
        c.strokeStyle = '#1d2233'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath();
        if (mood === 'sleep') c.arc(ex, y - 1, r, 0.3, 2.84); else c.arc(ex, y + 2, r, 3.44, 5.98);
        c.stroke();
      } else { K.disc(c, ex, y, mood === 'ouch' ? r * 1.35 : r, '#1d2233'); K.disc(c, ex - r * 0.3, y - r * 0.35, r * 0.4, '#fff'); if (mood === 'ouch') { c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.arc(ex, y, r * 1.35, 0, 7); c.stroke(); } }
    });
  }
  function hat(c, x, y, s, color) {
    var dark = color === RED ? '#b92a37' : '#2a5bb8';
    c.fillStyle = color; c.beginPath(); c.moveTo(x - 17 * s, y); c.bezierCurveTo(x - 17 * s, y - 23 * s, x + 17 * s, y - 23 * s, x + 17 * s, y); c.fill();
    c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(x - 7 * s, y - 9 * s, 4 * s, 6 * s, 0.4, 0, 7); c.fill();
    c.fillStyle = dark; K.box(c, x - 19 * s, y - 5 * s, 38 * s, 9 * s, 4.5 * s); c.fill();
    K.disc(c, x, y - 19 * s, 6 * s, '#fff'); K.disc(c, x + 1.5 * s, y - 17.5 * s, 4.5 * s, '#e4e9f5');
  }
  function animal(c, who, color, mood) {
    var P = { bo: ['#2c3350', '#3b4468'], pip: ['#8f9bb8', '#a9b4cd'], berta: ['#232a45', '#333c5e'], twirl: ['#27304e', '#37426a'], puffin: ['#22263a', '#32384f'], seal: ['#8a97b0', '#a5b1c7'], walrus: ['#9a6248', '#b47a5c'], bear: ['#e6e3da', '#fbf9f2'], fox: ['#d9702c', '#f0924a'], owl: ['#d5dbea', '#f7f9ff'], king: ['#1d2a4f', '#2f4274'] }[who];
    var bird = !/seal|walrus|bear|fox/.test(who);
    // feet or tail, behind
    if (bird) { K.oval(c, 34, 33, 8, 6, '#f39a2c', -0.6); K.oval(c, 66, 33, 8, 6, '#f39a2c', 0.6); }
    else if (who === 'fox') { K.oval(c, 50, 26, 13, 20, P[0], 0.5); K.oval(c, 57, 14, 8, 10, '#fff6ea', 0.5); }
    else if (who !== 'bear') { K.oval(c, 38, 30, 11, 5.5, P[0], 0.7); K.oval(c, 62, 30, 11, 5.5, P[0], -0.7); }
    else { K.oval(c, 30, 38, 9, 8, P[0]); K.oval(c, 70, 38, 9, 8, P[0]); }
    // back and flippers
    var flip = mood === 'ouch' ? -0.5 : 0;
    K.oval(c, 14, 66, 15, 7, P[0], 0.45 + flip); K.oval(c, 86, 66, 15, 7, P[0], -0.45 - flip);
    K.oval(c, 50, 52, 33, 26, P[0]); K.oval(c, 47, 46, 24, 15, P[1]);
    // head
    K.oval(c, 50, 61, 27, 24, P[0]);
    if (who === 'twirl') { c.strokeStyle = '#ffd23f'; c.lineWidth = 4; c.lineCap = 'round'; [-1, 1].forEach(function (k) { for (var i = 0; i < 3; i++) { c.beginPath(); c.moveTo(50 + k * 16, 48); c.quadraticCurveTo(50 + k * 28, 43 - i * 2, 50 + k * (33 + i * 2), 53 - i * 9); c.stroke(); } }); }
    if (bird) {
      if (who === 'king') { K.oval(c, 28, 63, 7, 13, '#ffa92e', 0.15); K.oval(c, 72, 63, 7, 13, '#ffa92e', -0.15); }
      if (who === 'owl') { c.fillStyle = '#b9c2d8'; [[30, 40], [40, 34], [60, 34], [70, 40], [24, 52], [76, 52]].forEach(function (d) { K.oval(c, d[0], d[1], 3.4, 2, '#aab4cc'); }); }
      if (who === 'berta') { K.oval(c, 27, 62, 6, 9, '#ffc53d', 0.2); K.oval(c, 73, 62, 6, 9, '#ffc53d', -0.2); }
      K.oval(c, 41, 60, 12.5, 13, '#fff'); K.oval(c, 59, 60, 12.5, 13, '#fff'); K.oval(c, 50, 70, 19, 13, '#fff');
      if (who === 'owl' && (mood === 'ok' || mood === 'ouch')) { K.disc(c, 40, 59, 7.5, '#ffc93d'); K.disc(c, 60, 59, 7.5, '#ffc93d'); }
      eyes(c, 50, 59, 10, who === 'owl' ? 4.6 : 3.8, mood);
      K.oval(c, 32, 68, 5, 3.4, '#ffb3bd'); K.oval(c, 68, 68, 5, 3.4, '#ffb3bd');
      if (who === 'puffin') { c.fillStyle = '#ff8a2a'; c.beginPath(); c.moveTo(39, 62); c.quadraticCurveTo(50, 54, 61, 62); c.quadraticCurveTo(58, 80, 50, 82); c.quadraticCurveTo(42, 80, 39, 62); c.fill(); c.fillStyle = '#4b5a86'; c.beginPath(); c.moveTo(41, 61); c.quadraticCurveTo(50, 55, 59, 61); c.lineTo(57, 66); c.quadraticCurveTo(50, 62, 43, 66); c.fill(); }
      else if (who === 'owl') { if (mood === 'ouch' || mood === 'glee') K.oval(c, 50, 74, 5, 5, '#8a4a3a'); c.fillStyle = '#5a5168'; c.beginPath(); c.moveTo(45, 65); c.quadraticCurveTo(50, 61, 55, 65); c.lineTo(50, 76); c.fill(); }
      else {
        if (mood === 'ouch' || mood === 'glee') K.oval(c, 50, 71, 6.5, 5.5, '#c4562a');
        c.fillStyle = '#ffa22e'; c.beginPath(); c.moveTo(41, 65); c.quadraticCurveTo(50, 59, 59, 65); c.quadraticCurveTo(50, 74, 41, 65); c.fill(); K.oval(c, 48, 64.5, 4, 1.5, '#ffd08a');
      }
    } else {
      if (who === 'bear') { K.disc(c, 27, 44, 8, P[0]); K.disc(c, 73, 44, 8, P[0]); K.disc(c, 27, 45, 4.5, '#e9a9a9'); K.disc(c, 73, 45, 4.5, '#e9a9a9'); K.oval(c, 50, 61, 26, 23, P[1]); }
      else K.oval(c, 47, 54, 19, 13, P[1]);
      if (who === 'fox') { [-1, 1].forEach(function (k) { c.fillStyle = P[0]; c.beginPath(); c.moveTo(50 + k * 10, 44); c.lineTo(50 + k * 29, 22); c.lineTo(50 + k * 27, 54); c.fill(); c.fillStyle = '#4a2a2a'; c.beginPath(); c.moveTo(50 + k * 19, 40); c.lineTo(50 + k * 27, 28); c.lineTo(50 + k * 26, 45); c.fill(); K.oval(c, 50 + k * 17, 68, 12, 10, '#fff6ea', k * -0.4); }); }
      eyes(c, 50, 58, 12, 4.4, mood);
      var muzzle = { seal: '#d9e0ee', walrus: '#dba784', bear: '#fff', fox: '#fff6ea' }[who];
      if (who === 'walrus') { c.fillStyle = '#fff8e8'; [-1, 1].forEach(function (k) { c.beginPath(); c.moveTo(50 + k * 4, 73); c.lineTo(50 + k * 12, 73); c.quadraticCurveTo(50 + k * 10, 86, 50 + k * 6, 91); c.quadraticCurveTo(50 + k * 4, 84, 50 + k * 4, 73); c.fill(); }); }
      K.oval(c, 42, 70, 11, 8, muzzle); K.oval(c, 58, 70, 11, 8, muzzle); K.oval(c, 50, 64, 6, 4.4, '#2b2b3a'); K.oval(c, 48.5, 62.8, 2, 1.2, '#8a8fa5');
      c.fillStyle = 'rgba(60,60,80,.5)'; [[-13, 69], [-9, 72], [-13, 73]].forEach(function (d) { K.disc(c, 50 + d[0], d[1], 1.1, 'rgba(60,60,80,.5)'); K.disc(c, 50 - d[0], d[1], 1.1, 'rgba(60,60,80,.5)'); });
      K.oval(c, 29, 68, 5, 3.2, 'rgba(255,120,130,.4)'); K.oval(c, 71, 68, 5, 3.2, 'rgba(255,120,130,.4)');
    }
    hat(c, 50, 42, who === 'pip' ? 1.08 : 1, color);
    if (who === 'king') { c.fillStyle = '#ffd23f'; c.strokeStyle = '#d18f12'; c.lineWidth = 2; c.lineJoin = 'round'; c.beginPath(); c.moveTo(33, 31); c.lineTo(30, 10); c.lineTo(41, 19); c.lineTo(50, 5); c.lineTo(59, 19); c.lineTo(70, 10); c.lineTo(67, 31); c.closePath(); c.fill(); c.stroke(); [[30, 10], [50, 5], [70, 10]].forEach(function (d) { K.disc(c, d[0], d[1], 3, '#ff6a7a'); }); K.disc(c, 50, 24, 3.4, color); }
    if (mood === 'sleep') { c.fillStyle = '#6d7bb0'; c.font = '900 13px system-ui'; c.fillText('z', 80, 40); c.font = '900 9px system-ui'; c.fillText('z', 90, 31); }
  }
  function sprite(who, team, mood) { return K.pic(who + team + mood, 104, 100, function (c) { c.translate(2, 0); animal(c, who, team ? BLUE : RED, mood); }, 3); }

  function small(who, team, mood) { return K.pic('s' + who + team + mood, 104, 100, function (c) { c.translate(2, 0); animal(c, who, team ? BLUE : RED, mood); }, 0.9); }   // for the crowd

  // ---------- the place ----------
  // sky colours from the top down, haze over the sea, and the ice; 0 northern lights, 1 morning, 2 winter carnival
  var DAY = [
    { sky: ['#1b2a68', '#4a62b8', '#c99ad0', '#ffd2b8'], sea: '#2f5fa8', snow: '#e9f1fc', ice: '#c4e2f8' },
    { sky: ['#5fb2ea', '#a5d8f4', '#ffe9c9', '#ffcfa0'], sea: '#3f94c9', snow: '#fffaf0', ice: '#cdeefa' },
    { sky: ['#3a1758', '#8a2f7f', '#f0687f', '#ffc27a'], sea: '#5a4aa6', snow: '#f6e6f6', ice: '#d9d6fb' }
  ];
  function sky(w, h, U, no) {
    var col = DAY[no].sky;
    return K.pic('sky' + no, w * 1.2, h * 0.62, function (c) {
      var W = w * 1.2, H = h * 0.62, i, x, g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, col[0]); g.addColorStop(0.55, col[1]); g.addColorStop(0.85, col[2]); g.addColorStop(1, col[3]); c.fillStyle = g; c.fillRect(0, 0, W, H);
      if (no !== 1) for (i = 0; i < 90; i++) { var v = Math.sin(i * 91.7) * 9999, q = Math.sin(i * 37.3) * 9999; c.globalAlpha = 0.3 + (v * 7 % 1 + 1) % 1 * 0.7; K.disc(c, (v % 1 + 1) % 1 * W, (q % 1 + 1) % 1 * H * 0.55, 0.7 + i % 3 * 0.4, '#fff'); }
      if (no === 1) {                                 // a low sun and small clouds
        g = c.createRadialGradient(W * 0.62, H * 0.79, 4, W * 0.62, H * 0.79, 170 * U); g.addColorStop(0, 'rgba(255,250,220,1)'); g.addColorStop(0.17, 'rgba(255,246,205,1)'); g.addColorStop(0.2, 'rgba(255,240,190,.5)'); g.addColorStop(1, 'rgba(255,240,190,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
        [[0.24, 0.8, 0.9], [0.42, 0.62, 0.8], [0.82, 0.66, 1], [0.7, 0.4, 0.7]].forEach(function (q) { [[-26, 0, 14], [-8, -8, 19], [14, -4, 16], [30, 2, 11]].forEach(function (b) { K.disc(c, W * q[0] + b[0] * q[2] * U, H * q[1] + b[1] * q[2] * U, b[2] * q[2] * U, 'rgba(255,255,255,.85)'); }); });
      }
      if (no === 2) {                                 // fireworks and balloons
        [[0.42, 0.68, '#ffe37a', 32], [0.56, 0.52, '#a8f4ff', 26], [0.72, 0.7, '#ffd0ea', 36], [0.26, 0.5, '#dcffa8', 24]].forEach(function (q) { for (i = 0; i < 18; i++) for (var k = 1; k < 5; k++) { var an = i * 0.349, d = q[3] * U * k / 4; c.globalAlpha = 0.25 + k * 0.18; K.disc(c, W * q[0] + Math.cos(an) * d, H * q[1] + Math.sin(an) * d + k * k * 0.5 * U, (0.7 + k * 0.35) * U, q[2]); } }); c.globalAlpha = 1;
        [[0.55, 0.8, '#7a4fe0'], [0.88, 0.8, '#3f7fe8'], [0.32, 0.79, '#ffb52e']].forEach(function (q) { var bx = W * q[0], by = H * q[1]; K.oval(c, bx, by, 15 * U, 18 * U, q[2]); K.oval(c, bx, by, 6 * U, 18 * U, 'rgba(255,255,255,.55)'); c.fillStyle = '#7a4a30'; c.fillRect(bx - 4 * U, by + 23 * U, 8 * U, 6 * U); c.strokeStyle = 'rgba(60,30,40,.6)'; c.lineWidth = 1; c.beginPath(); c.moveTo(bx - 9 * U, by + 13 * U); c.lineTo(bx - 4 * U, by + 23 * U); c.moveTo(bx + 9 * U, by + 13 * U); c.lineTo(bx + 4 * U, by + 23 * U); c.stroke(); });
      }
      // northern lights
      if (!no) [['120,255,190', 0.34, 30], ['140,190,255', 0.46, 24], ['230,150,255', 0.26, 20]].forEach(function (a, k) {
        for (x = 0; x < W; x += 3) {
          var y = H * a[1] + Math.sin(x / (70 * U) + k * 2) * 26 * U + Math.sin(x / (29 * U) + k) * 8 * U, t = (95 + Math.sin(x / (24 * U) + k * 3) * 34) * U;
          var n = c.createLinearGradient(0, y - t, 0, y); n.addColorStop(0, 'rgba(' + a[0] + ',0)'); n.addColorStop(0.85, 'rgba(' + a[0] + ',.3)'); n.addColorStop(1, 'rgba(' + a[0] + ',0)');
          c.globalAlpha = 1; c.fillStyle = n; c.fillRect(x, y - t, 3, t);
        }
      });
      // icebergs
      [['#8a9ad8', 62, 0.3], ['#b7c6f0', 38, 1.7]].forEach(function (m) {
        c.fillStyle = m[0]; c.beginPath(); c.moveTo(0, H);
        for (i = 0, x = 0; x < W + 60 * U; i++, x += 34 * U) c.lineTo(x, H - (m[1] * (0.35 + 0.65 * Math.abs(Math.sin(i * 1.9 + m[2])))) * U);
        c.lineTo(W, H); c.fill();
        c.fillStyle = 'rgba(255,255,255,.45)';
        for (i = 0, x = 0; x < W + 60 * U; i++, x += 34 * U) { var t = m[1] * (0.35 + 0.65 * Math.abs(Math.sin(i * 1.9 + m[2]))) * U; if (t > m[1] * 0.7 * U) { c.beginPath(); c.moveTo(x, H - t); c.lineTo(x + 13 * U, H - t * 0.62); c.lineTo(x + 3 * U, H - t * 0.7); c.lineTo(x - 7 * U, H - t * 0.58); c.fill(); } }
      });
    }, Math.min(2, root.devicePixelRatio || 1));
  }
  var a = {}, b = {}, d = {}, e = {};
  function flat(c, cam, x0, z0, x1, z1, color) {
    cam.to(x0, 0, z0, a); cam.to(x1, 0, z0, b); cam.to(x1, 0, z1, d); cam.to(x0, 0, z1, e);
    c.fillStyle = color; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.lineTo(e.x, e.y); c.fill();
  }
  function ring(c, cam, x, z, r, color) {
    c.fillStyle = color; c.beginPath();
    for (var i = 0; i < 40; i++) { cam.to(x + Math.cos(i * 0.15708) * r, 0, z + Math.sin(i * 0.15708) * r, a); c[i ? 'lineTo' : 'moveTo'](a.x, a.y); }
    c.fill();
  }
  var FAR = R.BACK, NEAR = -4.2;
  function rink(c, cam, w, h, time, rinkData) {
    var top = Math.max(0, cam.sky), S = R.SIDE, i, z, no = rinkData.theme || 0, day = DAY[no];
    if (cam.sky > 0) { var s = sky(w, h, cam.U, no), sh = h * 0.62; c.drawImage(s, -w * 0.1 - cam.x * 6, cam.sky - sh + 1, w * 1.2, sh); if (cam.sky - sh > 0) { c.fillStyle = day.sky[0]; c.fillRect(0, 0, w, cam.sky - sh + 2); } }
    c.fillStyle = day.sea; c.fillRect(0, top, w, h - top);                    // the sea behind the rink
    c.fillStyle = 'rgba(255,220,220,.35)'; c.fillRect(0, top, w, 3 * cam.U);
    for (i = 0; i < 9; i++) { cam.to(-11 + i * 2.7 + Math.sin(time * 0.3 + i) * 0.3, 0, FAR + 3.4 + (i * 5) % 7, a); K.oval(c, a.x, a.y, a.u * 0.9, a.u * 0.26, '#dcebfb'); }
    flat(c, cam, -40, NEAR - 3, 40, FAR + 1.4, day.snow);                                        // snow
    flat(c, cam, -40, FAR + 1.4, 40, FAR + 1.75, '#a9c3e6');
    flat(c, cam, -S, NEAR, S, FAR, day.ice);                                         // ice
    for (i = 0; i < 9; i++) flat(c, cam, -S + 0.15 + (i * 37 % 50) / 10, i * 3 - 1, -S + 0.55 + (i * 37 % 50) / 10, i * 3 + 1.2, 'rgba(255,255,255,.32)');
    flat(c, cam, -0.03, NEAR, 0.03, FAR, 'rgba(80,120,190,.35)');
    flat(c, cam, -S, R.SHORT - 0.07, S, R.SHORT + 0.07, '#e8636d');
    ring(c, cam, 0, R.HOUSE, R.RING, '#4f8be8'); ring(c, cam, 0, R.HOUSE, 1.65, '#f6fbff'); ring(c, cam, 0, R.HOUSE, 0.95, '#ee5a63'); ring(c, cam, 0, R.HOUSE, 0.34, '#fff');
    flat(c, cam, -S, R.HOUSE - 0.025, S, R.HOUSE + 0.025, 'rgba(80,120,190,.35)');
    rinkData.things.forEach(function (o) {
      if (o.kind === 'snow') { ring(c, cam, o.x, o.z, o.r, '#fff'); ring(c, cam, o.x + 0.06, o.z - 0.06, o.r * 0.82, '#e6eefb'); ring(c, cam, o.x - 0.05, o.z + 0.1, o.r * 0.6, '#fff'); }
      if (o.kind === 'slick') {                       // like a mirror, with a glint that wanders over it
        ring(c, cam, o.x, o.z, o.r, '#f2fdff'); ring(c, cam, o.x, o.z, o.r * 0.93, '#86d3f2');
        var g = Math.sin(time * 0.8 + o.z) * o.r * 0.4; [[-0.12, 0.62], [0.16, 0.44]].forEach(function (k) { flat(c, cam, o.x + g + k[0] * o.r - 0.05, o.z - o.r * k[1], o.x + g + k[0] * o.r + 0.07, o.z + o.r * k[1], 'rgba(255,255,255,.75)'); });
      }
      if (o.kind === 'blow') {                        // arrows that run the way it pushes
        ring(c, cam, o.x, o.z, o.r, 'rgba(120,90,220,.28)'); ring(c, cam, o.x, o.z, o.r * 0.9, 'rgba(150,215,255,.75)');
        var way = o.push > 0 ? 1 : -1; for (var n = 0; n < 6; n++) {
          var u = ((time * 0.8 + n / 3 + (n > 2 ? 0.17 : 0)) % 1), ax = o.x + way * (u * 1.5 - 0.75) * o.r, az = o.z + (n > 2 ? 0.34 : -0.34) * o.r, q = 0.24;
          cam.to(ax - way * q, 0, az - q, a); cam.to(ax + way * q, 0, az, b); cam.to(ax - way * q, 0, az + q, d); c.globalAlpha = Math.sin(u * 3.14); c.strokeStyle = '#fff'; c.lineWidth = a.u * 0.1; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.stroke();
        }
        c.globalAlpha = 1;
      }
      if (o.kind === 'hole') { ring(c, cam, o.x, o.z, o.r + 0.12, '#f4fbff'); ring(c, cam, o.x, o.z, o.r, '#17407f'); ring(c, cam, o.x, o.z - 0.1, o.r * 0.8, '#245aa5'); }
    });
    // snowbanks along the sides
    [-1, 1].forEach(function (k) {
      cam.to(k * S, 0, NEAR, a); cam.to(k * S, 0, FAR, b); cam.to(k * S, 0.42, FAR, d); cam.to(k * S, 0.42, NEAR, e);
      c.fillStyle = '#a9c6ea'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.lineTo(e.x, e.y); c.fill();
      cam.to(k * (S + 0.7), 0.42, FAR, a); cam.to(k * (S + 0.7), 0.42, NEAR, b);
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(e.x, e.y); c.lineTo(b.x, b.y); c.lineTo(a.x, a.y); c.fill();
      for (z = 0; z < 7; z++) { var from = NEAR + z * 4.4; cam.to(k * S, 0.42, from, a); cam.to(k * S, 0.42, from + 2.2, b); cam.to(k * S, 0.24, from + 2.2, d); cam.to(k * S, 0.24, from, e); if (b.y > a.y) continue; c.fillStyle = z % 2 ? '#e8434f' : '#3f7fe8'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.lineTo(e.x, e.y); c.fill(); }
    });
  }
  function rock(c, x, y, u) {
    var p = K.pic('rock', 100, 100, function (g) {
      K.oval(g, 52, 80, 44, 13, 'rgba(40,70,130,.25)');
      g.fillStyle = '#66769f'; g.beginPath(); g.moveTo(10, 78); g.lineTo(18, 42); g.lineTo(42, 20); g.lineTo(70, 26); g.lineTo(90, 54); g.lineTo(90, 78); g.quadraticCurveTo(50, 92, 10, 78); g.fill();
      g.fillStyle = '#8495bd'; g.beginPath(); g.moveTo(18, 42); g.lineTo(42, 20); g.lineTo(70, 26); g.lineTo(56, 48); g.lineTo(30, 54); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(20, 40); g.lineTo(42, 18); g.lineTo(70, 24); g.lineTo(78, 36); g.quadraticCurveTo(66, 34, 60, 42); g.quadraticCurveTo(50, 34, 42, 44); g.quadraticCurveTo(30, 36, 20, 40); g.fill();
    }, 3), k = u * 1.05; c.drawImage(p, x - k / 2, y - k * 0.8, k, k);
  }
  // A drum: hop is 1 right after it kicked somebody away.
  function drum(c, x, y, u, hop) {
    var p = K.pic('drum', 100, 100, function (g) {
      K.oval(g, 52, 84, 44, 12, 'rgba(40,70,130,.25)'); g.fillStyle = '#d9364a'; g.beginPath(); g.moveTo(10, 36); g.lineTo(12, 78); g.quadraticCurveTo(50, 98, 88, 78); g.lineTo(90, 36); g.fill();
      g.strokeStyle = '#ffd94f'; g.lineWidth = 4; g.lineJoin = 'round'; g.beginPath(); g.moveTo(11, 44); [[24, 82], [37, 52], [50, 88], [63, 52], [76, 82], [89, 44]].forEach(function (q) { g.lineTo(q[0], q[1]); }); g.stroke();
      K.oval(g, 50, 36, 42, 17, '#f2b93a'); K.oval(g, 50, 34, 38, 14, '#fff8ea'); K.oval(g, 50, 35, 15, 5.5, '#ffd9de');
    }, 3), k = u * 1.12, s = 1 + (hop || 0) * 0.22; c.drawImage(p, x - k * s / 2, y - k * (0.8 + (s - 1) * 0.5), k * s, k * (2 - s));
  }
  function ball(c, x, y, u, turn) {
    var p = K.pic('ball', 100, 100, function (g) {
      K.disc(g, 50, 50, 47, '#a9c3e6'); K.disc(g, 49, 48, 44, '#fff'); [[30, 34, 12, 8], [64, 28, 9, 6], [70, 60, 13, 9], [38, 68, 10, 7], [50, 48, 7, 5]].forEach(function (q) { K.oval(g, q[0], q[1], q[2], q[3], '#dce8f8', 0.4); });
      g.strokeStyle = '#8a6a4a'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(60, 74); g.lineTo(72, 84); g.moveTo(24, 48); g.lineTo(14, 42); g.stroke();
    }, 3), k = u * 1.15;
    K.oval(c, x, y, k * 0.5, k * 0.16, 'rgba(40,70,130,.28)'); c.save(); c.translate(x, y - k * 0.42); c.rotate(turn); c.drawImage(p, -k / 2, -k / 2, k, k); c.restore();
  }
  function fish(c, x, y, u, t) {
    var p = K.pic('fish', 100, 60, function (g) {
      g.fillStyle = '#ff9c3a'; g.beginPath(); g.moveTo(66, 30); g.lineTo(96, 8); g.lineTo(90, 30); g.lineTo(96, 52); g.fill();
      K.oval(g, 42, 30, 37, 21, '#ffb347'); K.oval(g, 40, 38, 29, 11, '#ffe0a6'); K.disc(g, 20, 25, 5.5, '#fff'); K.disc(g, 19, 25, 3, '#1d2233');
      g.strokeStyle = '#e8842a'; g.lineWidth = 3; g.beginPath(); g.arc(28, 30, 13, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(44, 30, 13, -0.9, 0.9); g.stroke();
    }, 3), k = u * 0.75, up = u * (0.2 + 0.08 * Math.sin(t * 3 + x));
    K.oval(c, x, y, k * 0.36, k * 0.1, 'rgba(40,70,130,.25)'); c.drawImage(p, x - k / 2, y - up - k * 0.5, k, k * 0.6);
  }
  function broom(c, x, y, u, tilt) {
    var p = K.pic('broom', 60, 130, function (g) { g.strokeStyle = '#c98a4b'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(30, 8); g.lineTo(30, 96); g.stroke(); g.fillStyle = '#e8434f'; K.box(g, 8, 92, 44, 16, 6); g.fill(); g.fillStyle = '#ffe08a'; K.box(g, 6, 104, 48, 20, 4); g.fill(); g.fillStyle = '#d9b04f'; for (var i = 0; i < 6; i++) g.fillRect(11 + i * 7, 108, 2, 15); }, 3);
    c.save(); c.translate(x, y); c.rotate(tilt); c.drawImage(p, -u * 0.42, -u * 1.75, u * 0.84, u * 1.82); c.restore();
  }
  root.Draw = { camera: camera, sprite: sprite, small: small, rink: rink, ring: ring, flat: flat, rock: rock, drum: drum, ball: ball, fish: fish, broom: broom, RED: RED, BLUE: BLUE };
})(window);
return window.Draw;
},
putt: function (window) {
/* The 56 holes: 18, then 20 hard ones, then 9 in autumn and 9 on the moon. Pars are checked by a bot in tests/rules.test.js: change a hole, then run
 * SHOW=1 node puttitthere/tests/rules.test.js to see how many strokes the bot needs. */
(function (root) {
  'use strict';
  var HOLES = [
    ['First Putt', 2, ['#########', '##.....##', '##..O..##', '##.....##', '##.....##', '##.....##', '##.....##', '##.....##', '##.....##', '##.....##', '##..T..##', '##.....##', '#########']],
    ['Round the Bend', 3, ['#########', '#a.....b#', '#.......#', '#..d#...#', '#..###..#', '#..###..#', '#..###..#', '#..###..#', '#..###O.#', '#..######', '#T.######', '#..######', '#########']],
    ['Sandwich', 3, ['#########', '#a.....b#', '#...O...#', '#.......#', '#.:::::.#', '#.:::::.#', '#.......#', '#.......#', '#.:::...#', '#..::...#', '#.......#', '#d..T..c#', '#########']],
    ['Duck Pond', 3, ['#########', '#a..O..b#', '#.......#', '#..~~~..#', '#..~~~..#', '#..~~~~.#', '#...~~~.#', '#.......#', '##.....##', '##.....##', '##..T..##', '##.....##', '#########']],
    ['Pinball', 3, ['#########', '#a..O..b#', '#.......#', '#..o.o..#', '#.......#', '#.o...o.#', '#.......#', '#...o...#', '#.......#', '#.......#', '#.......#', '#d..T..c#', '#########']],
    ['The Old Mill', 3, ['#########', '#a.....b#', '#...O...#', '#.......#', '###...###', '###...###', '#...W...#', '#.......#', '###...###', '#a.....b#', '#.......#', '#d..T..c#', '#########']],
    ['Beach Day', 3, ['#########', '#O..:...#', '#...:...#', '#...~...#', '###~~~..#', '#~~~~~..#', '#~~~~...#', '#~~~...c#', '#~~...c##', '#....c###', '#....####', '#T..c####', '#########']],
    ['Tide Pools', 3, ['#########', '#a.....b#', '#..~O~..#', '#..~.~..#', '#.......#', '#.~...~.#', '#.~~.~~.#', '#.......#', '#...~...#', '#..~~~..#', '#.......#', '#d..T..c#', '#########']],
    ['Slipway', 3, ['#########', '#a..O..b#', '#.......#', '#.vvvvv.#', '#.vvvvv.#', '#.vvvvv.#', '#.......#', '#...o...#', '#.......#', '#.......#', '#.......#', '#d..T..c#', '#########']],
    ['Crab Walk', 3, ['#########', '#a..O..b#', '#.......#', '#...M...#', '#.......#', '##.....##', '#...M...#', '#.......#', '#:.....:#', '#::...::#', '#.......#', '#d..T..c#', '#########']],
    ['Secret Tunnel', 3, ['#########', '#...#..O#', '#.1.#...#', '#...#...#', '#...#...#', '#...#...#', '#...#...#', '#...#...#', '#...#...#', '#...#.1.#', '#...#...#', '#.T.#...#', '#########']],
    ['Lagoon', 3, ['#########', '#O..~~~~#', '#...~~~~#', '#..::~~~#', '#...:..~#', '#~~....~#', '#~~~~...#', '#~~~~~..#', '#~~~....#', '#~~...~~#', '#....~~~#', '#T..~~~~#', '#########']],
    ['Black Ice', 3, ['#########', '#a.....b#', '#...O...#', '#.......#', '#*******#', '#***#***#', '#**###**#', '#***#***#', '#*******#', '#.......#', '#.......#', '#d..T..c#', '#########']],
    ['Snow Drift', 4, ['#########', '#O.....b#', '#.......#', '#>>>>...#', '#######.#', '#a......#', '#...<<<<#', '#.#######', '#......b#', '#>>>>...#', '######..#', '#T.....c#', '#########']],
    ['Twin Mills', 4, ['#########', '#a..O..b#', '#.......#', '#...W...#', '#.......#', '###...###', '#a.....b#', '#...W...#', '#.......#', '###...###', '#.......#', '#d..T..c#', '#########']],
    ['Ice Hockey', 3, ['#########', '###.O.###', '###...###', '#***M***#', '#*******#', '#**o*o**#', '#*******#', '#***M***#', '#*******#', '#*******#', '#.......#', '#d..T..c#', '#########']],
    ['Thin Bridge', 4, ['#########', '#a..O..b#', '#.......#', '#~~~.~~~#', '#~~~.~~~#', '#~~~.~~~#', '#.......#', '#..o.o..#', '#.......#', '#~.~~~.~#', '#~.~~~.~#', '#...T...#', '#########']],
    ['The Last Putt', 4, ['#########', '#O.#...1#', '#..#....#', '#..#.o..#', '#..#....#', '#^^#~~.~#', '#..#...*#', '#..#.W.*#', '#..#...*#', '#1.#~.~~#', '####....#', '#T......#', '#########']],
    // the hard ones
    ['Three Mills', 3, ['#########', '##..O..##', '#.......#', '#..W....#', '#####..##', '#####..##', '#.....W.#', '#.......#', '##..#####', '##..#####', '#..W....#', '##..T..##', '#########']],
    ['Mushroom Wood', 4, ['#########', '#a..O..b#', '#.o...o.#', '#...o...#', '#.o...o.#', '#...o...#', '#~.o.o.~#', '#...o...#', '#.o...o.#', '#.......#', '#...o...#', '#d..T..c#', '#########']],
    ['Waterfalls', 4, ['#########', '#a..O..b#', '#.......#', '#####>>~#', '#####>>~#', '#.......#', '#.......#', '#~<<#####', '#~<<#####', '#.......#', '#.......#', '#d..T..c#', '#########']],
    ['Rush Hour', 4, ['#########', '#a..O..b#', '#.......#', '#...M...#', '#~~~~..~#', '#.......#', '#...M...#', '#~..~~~~#', '#.......#', '#...M...#', '#.......#', '#d..T..c#', '#########']],
    ['Corkscrew', 5, ['#########', '#......b#', '#.#####.#', '#.#a..#.#', '#.#.#.#.#', '#.#.#.#.#', '#.#.#O#.#', '#.#.###.#', '#.#.###.#', '#.#.....#', '#.#######', '#T#######', '#########']],
    ['Needle and Thread', 5, ['#########', '#a.O~~~~#', '#....~~~#', '#~~..~~~#', '#~~....~#', '#~~~~..~#', '#~~~~...#', '#~~~~~..#', '#~~.....#', '#~~..~~~#', '#....~~~#', '#T..~~~~#', '#########']],
    ['Riptide', 3, ['#########', '#a..O..b#', '#...#...#', '#>>~~~<<#', '#>>~~~<<#', '#>>~~~<<#', '#...~...#', '#~.....~#', '#~~~.~~~#', '#~~~.~~~#', '#.......#', '#d..T..c#', '#########']],
    ['Treasure Island', 3, ['#########', '#a.....b#', '#.......#', '#.~~.~~.#', '#.~:::~.#', '#.~:O:~.#', '#.~:::~.#', '#.~~~~~.#', '#.......#', '#..N.N..#', '#.......#', '#d..T..c#', '#########']],
    ['Desert Island', 3, ['#########', '#~~~~~~~#', '#~O::::~#', '#~::~..~#', '#~:~~1.~#', '#~~~~~~~#', '#~~~~~~~#', '#a..1..b#', '#~.....~#', '#...W...#', '#.......#', '#~..T..~#', '#########']],
    ['Undertow', 4, ['#########', '#a..O..b#', '#..###..#', '#~.....~#', '#vv~~~vv#', '#vv~~~vv#', '#vv~~~vv#', '#vv~~~vv#', '#...M...#', '#.......#', '#~.....~#', '#~..T..~#', '#########']],
    ['Lobster Pots', 4, ['#########', '#~.....~#', '#..o.o..#', '#.o.O.o.#', '#..o.o..#', '#~.....~#', '#~~~.~~~#', '#~~~.~~~#', '#a.....b#', '#.o...o.#', '#...o...#', '#~..T..~#', '#########']],
    ['Quicksand', 6, ['#########', '#~~:::O:#', '#~::::::#', '#::::~~~#', '#::~~~~~#', '#:::::~~#', '#~~::::~#', '#~~~~:::#', '#~~~:::.#', '#~~:::~~#', '#~...~~~#', '#~T..~~~#', '#########']],
    ['Harbour Patrol', 5, ['#########', '#a..O..b#', '#.......#', '#~~..~~~#', '#...M...#', '#~~..~~~#', '#.......#', '#~.~~~.~#', '#.M...M.#', '#~~...~~#', '#.......#', '#d..T..c#', '#########']],
    ['High Tide', 5, ['#########', '#~~~~~O.#', '#~~~~...#', '#~~~..~~#', '#~~..~~~#', '#~...~~~#', '#~..~~~~#', '#~....~~#', '#~~~...~#', '#~~~~..~#', '#~~~~..~#', '#~~T...~#', '#########']],
    ['Frozen Pipes', 3, ['#########', '#a.O#**b#', '#...#*#*#', '##*##*#*#', '##*##*#*#', '##d**c#*#', '#######*#', '#a*****c#', '#*#######', '#*#######', '#.....b##', '#d..T..##', '#########']],
    ['Avalanche', 4, ['#########', '#a..O..b#', '#.......#', '#v*v#####', '#**o#####', '#v*v*v*v#', '#~*****~#', '#####o**#', '#####v*v#', '#~.....~#', '#.......#', '#d..T..c#', '#########']],
    ['Snow Plough', 4, ['#########', '#a..O..b#', '#~.....~#', '#***M***#', '#~**~~~~#', '#***M***#', '#*******#', '#***M***#', '#~~~~**~#', '#.......#', '#.......#', '#~..T..~#', '#########']],
    ['Thin Ice', 4, ['#########', '#~..O..~#', '#~.....~#', '#~**~~~~#', '#~***~~~#', '#~~***~~#', '#~~~***~#', '#~~~***~#', '#~~***~~#', '#~***~~~#', '#~...~~~#', '#~.T.~~~#', '#########']],
    ['Cold Shower', 5, ['#########', '#O..#..1#', '#...#...#', '#*v*#~.~#', '#*v*#...#', '#*W*#.o.#', '#*v*#...#', '#***#~.~#', '#.1.#...#', '#~~~#.M.#', '#~~~#...#', '#~~~#.T.#', '#########']],
    ['The Very Last Putt', 5, ['#########', '#O..#~.1#', '#...#...#', '#~.~#...#', '#^.^#~.~#', '#..W#.M.#', '#...#...#', '#...#...#', '#:..#^^^#', '#.1.#.o.#', '#~~~#...#', '#~~~#.T.#', '#########']],
    // autumn
    ['Windy Lane', 3, ['#########', '#O.....b#', '#.......#', '#>>>>...#', '#####...#', '#a......#', '#...<<<<#', '#...#####', '#......b#', '#>>>>...#', '#~~~~...#', '#d.T....#', '#########']],
    ['Leaf Piles', 3, ['#########', '#a..O..b#', '#.......#', '#.::.::.#', '#.::.::.#', '#...M...#', '#::...::#', '#::.o.::#', '#...M...#', '#.::.::.#', '#.::.::.#', '#d..T..c#', '#########']],
    ['Two Doors', 3, ['#########', '#a..O..b#', '#.......#', '#.N###N.#', '#..###..#', '#.~~~~~.#', '#.~~~~~.#', '#..###..#', '#.N###N.#', '#.......#', '#..###..#', '#d..T..c#', '#########']],
    ['Acorn Alley', 4, ['#########', '#######O#', '#a.....c#', '#.#######', '#.o...ob#', '#.......#', '#######.#', '#a.....c#', '#.#######', '#...M..b#', '#.......#', '####T####', '#########']],
    ['The Water Wheel', 4, ['#########', '#a..O..b#', '#.......#', '#~~...~~#', '#~..W..~#', '#~.....~#', '#~~...~~#', '#~~~.~~~#', '#~.....~#', '#...W...#', '#.......#', '#d..T..c#', '#########']],
    ['Rolling Hills', 3, ['#########', '#O.....b#', '#.......#', '#vvv^vvv#', '#vvv^vvv#', '#...#...#', '#.......#', '#^vvvvv^#', '#^vvvvv^#', '#...o...#', '#..M.M..#', '#d....T.#', '#########']],
    ['Rabbit Hole', 4, ['#########', '#O..#..1#', '#...#...#', '#.:.#.~.#', '#...#.~.#', '#...#...#', '#..W#.M.#', '#...#...#', '#.~~#~~.#', '#...#...#', '#1..#...#', '####d.T.#', '#########']],
    ['Conkers', 4, ['#########', '#a..O..b#', '#..~~~..#', '#o.....o#', '#..~~~..#', '#.o~~~o.#', '#.......#', '#o.o.o.o#', '#.......#', '#~.....~#', '#..ooo..#', '#d..T..c#', '#########']],
    ['The Long Way Home', 7, ['#########', '#a.....b#', '#.#####.#', '#.#O....#', '#.#####.#', '#...M...#', '###...###', '#~~~..~~#', '#a.....b#', '#.#####.#', '#...N...#', '#d..T..c#', '#########']],
    // the moon
    ['Moonwalk', 3, ['#########', '#aO.....#', '#**###**#', '#*~***~*#', '#*******#', '#**~~~**#', '#*~***~*#', '#*******#', '#***M***#', '#**###**#', '#.......#', '#.....Tc#', '#########']],
    ['Three Moons', 6, ['#########', '#O.~~~.1#', '#..~~~..#', '#..~~~..#', '#.W~~~M.#', '#..~~~..#', '#...~...#', '#~..~..~#', '#~~.~.~~#', '#1..~...#', '#######.#', '#T.....c#', '#########']],
    ['Asteroid Belt', 3, ['#########', '#a..O..b#', '#.......#', '#..#M#..#', '#o.....o#', '#...M...#', '##.....##', '#...M...#', '#o.....o#', '#..#M#..#', '#.......#', '#d..T..c#', '#########']],
    ['Black Hole', 3, ['#########', '#a.....b#', '#.vvvvv.#', '#.>.O.<.#', '#.>...<.#', '#.~^.^~.#', '#.~~.~~.#', '#.......#', '#~~...~~#', '#..W.M..#', '#.......#', '#d..T..c#', '#########']],
    ['Milky Way', 3, ['#########', '#O..~~~~#', '#...~~~~#', '#~***~~~#', '#~~***~~#', '#~~~**.~#', '#~~~~..~#', '#~~~...~#', '#~~***~~#', '#~***~~~#', '#...~~~~#', '#T..~~~~#', '#########']],
    ['Satellites', 3, ['#########', '#a..O..b#', '#...W...#', '#.......#', '###...###', '#.N...N.#', '#.......#', '#~~.o.~~#', '#.......#', '#...W...#', '#.N...N.#', '#d..T..c#', '#########']],
    ['Gravity Well', 5, ['#########', '#a.....b#', '#.~~~~~.#', '#.~.O.~.#', '#.~.#.~.#', '#.~.^.~.#', '#.vv^vv.#', '#.~~#~~.#', '#.......#', '#~~M..~~#', '#.......#', '#d..T..c#', '#########']],
    ['Dark Side', 4, ['#########', '#1..#~O~#', '#...#...#', '#~.~#*M*#', '#...#***#', '#.W.#***#', '#...#~*~#', '#~.~#***#', '#...#*o*#', '#.M.#***#', '#...#...#', '#.T.#.1.#', '#########']],
    ['One Small Putt', 3, ['#########', '#O.~#1..#', '#..~#...#', '#.^~#.W.#', '#.^~#...#', '#..M#~.~#', '#~..#...#', '#~~*#^.^#', '#~**#...#', '#***#.M.#', '#...#...#', '#.1.#.T.#', '#########']]
  ].map(function (h) { return { name: h[0], par: h[1], cells: h[2].join('') }; });
  if (typeof module !== 'undefined' && module.exports) module.exports = HOLES; else root.HOLES = HOLES;
})(window);
/* Putt It There: mini golf rules with no DOM (node puttitthere/tests/rules.test.js).
 *
 * A hole is a string of 9 x 13 tiles, read row by row. The ball lives in tile units.
 *   . grass   # wall   ~ water   : sand   * ice   ^ v < > slopes   T tee   O hole
 *   a b c d   corner walls, solid in the top left / top right / bottom right / bottom left
 *   o bumper  W windmill  M block sliding sideways  N block sliding up and down  1 a pair of tunnels */
(function (root) {
  'use strict';
  var W = 9, H = 13, BALL = 0.19, CUP = 0.3, VMAX = 13.5, STEP = 1 / 240, MAX_STROKES = 10;
  var TILES = '.#~:*^v<>TOabcdoWMN1';
  var LETTERS = 'abcdefghijklmnopqrst';       // the same tiles, safe in a link
  var LIMIT = { W: 3, M: 4, N: 4, o: 12 };

  var CORNER = { a: [[0, 0], [1, 0], [0, 1]], b: [[0, 0], [1, 0], [1, 1]], c: [[1, 0], [1, 1], [0, 1]], d: [[0, 0], [1, 1], [0, 1]] };
  var SLOPE = { '^': [0, -1], v: [0, 1], '<': [-1, 0], '>': [1, 0] };

  // Why a hole can't be played, or '' when it is fine.
  function problem(cells) {
    if (typeof cells !== 'string' || cells.length !== W * H) return 'size';
    var n = {};
    for (var i = 0; i < cells.length; i++) { if (TILES.indexOf(cells[i]) < 0) return 'tile'; n[cells[i]] = (n[cells[i]] || 0) + 1; }
    if (n.T !== 1) return 'tee';
    if (n.O !== 1) return 'cup';
    if (n['1'] && n['1'] !== 2) return 'tunnel';
    for (var k in LIMIT) if (n[k] > LIMIT[k]) return 'many';
    return '';
  }

  // cells -> everything the ball can meet
  function build(cells) {
    var h = { cells: cells, movers: [], mills: [], bumpers: [], tunnels: [] }, i;
    function at(x, y) { return x < 0 || y < 0 || x >= W || y >= H ? '#' : cells[y * W + x]; }
    h.at = at;
    for (i = 0; i < cells.length; i++) {
      var c = cells[i], x = i % W, y = Math.floor(i / W), a, b;
      if (c === 'T') h.tee = { x: x + 0.5, y: y + 0.5 };
      if (c === 'O') h.cup = { x: x + 0.5, y: y + 0.5 };
      if (c === 'o') h.bumpers.push({ x: x + 0.5, y: y + 0.5, r: 0.36 });
      if (c === '1') h.tunnels.push({ x: x + 0.5, y: y + 0.5 });
      if (c === 'W') h.mills.push({ x: x + 0.5, y: y + 0.5, len: 1.3, spin: 1.35, phase: (x * 3 + y) % 6 });
      if (c === 'M' || c === 'N') {
        var dx = c === 'M' ? 1 : 0, dy = 1 - dx;
        a = b = 0;
        while (a < 3 && free(at(x - dx * (a + 1), y - dy * (a + 1)))) a++;
        while (b < 3 && free(at(x + dx * (b + 1), y + dy * (b + 1)))) b++;
        h.movers.push({ x: x + 0.5, y: y + 0.5, dx: dx, dy: dy, from: -a, span: a + b, rate: a + b ? 2.6 / (a + b) : 0, phase: (x + y * 2) % 6 });
      }
    }
    return h;
  }
  function free(c) { return '.:*^v<>'.indexOf(c) >= 0; }
  function moverAt(m, t) {
    var a = t * m.rate * 1.2 + m.phase, k = m.from + m.span * (1 - Math.cos(a)) / 2, v = m.span * Math.sin(a) / 2 * m.rate * 1.2;
    return { x: m.x + m.dx * k, y: m.y + m.dy * k, vx: m.dx * v, vy: m.dy * v };
  }
  function millAngle(m, t) { return m.phase + t * m.spin; }

  function newBall(h) { return { x: h.tee.x, y: h.tee.y, vx: 0, vy: 0, t: 0, strokes: 0, moving: false, sunk: false, still: 0, shot: 0, home: { x: h.tee.x, y: h.tee.y }, inside: -1, events: [] }; }
  // power 0..1
  function putt(b, angle, power) {
    if (b.moving || b.sunk) return false;
    var v = VMAX * Math.max(0.03, Math.min(1, power));
    b.home = { x: b.x, y: b.y }; b.vx = Math.cos(angle) * v; b.vy = Math.sin(angle) * v;
    b.moving = true; b.strokes++; b.still = 0; b.shot = 0; b.lip = false;
    return true;
  }

  // Push the ball out along (nx, ny) by `deep` and bounce. (wx, wy): speed of the wall.
  function bounce(b, nx, ny, deep, bouncy, wx, wy) {
    b.x += nx * deep; b.y += ny * deep;
    var v = (b.vx - (wx || 0)) * nx + (b.vy - (wy || 0)) * ny;
    if (v >= 0) return;
    b.vx -= (1 + bouncy) * v * nx; b.vy -= (1 + bouncy) * v * ny;
    if (v < -0.8) b.events.push({ type: 'wall', x: b.x - nx * BALL, y: b.y - ny * BALL, hard: Math.min(1, -v / 9) });
  }
  function nearBox(px, py, x0, y0, x1, y1) {
    var qx = Math.max(x0, Math.min(x1, px)), qy = Math.max(y0, Math.min(y1, py)), dx = px - qx, dy = py - qy, d = Math.sqrt(dx * dx + dy * dy);
    if (d > 0) return d < BALL ? { nx: dx / d, ny: dy / d, deep: BALL - d } : null;
    var l = px - x0, r = x1 - px, t = py - y0, u = y1 - py, m = Math.min(l, r, t, u);     // the middle of the ball is inside
    return m === l ? { nx: -1, ny: 0, deep: l + BALL } : m === r ? { nx: 1, ny: 0, deep: r + BALL } : m === t ? { nx: 0, ny: -1, deep: t + BALL } : { nx: 0, ny: 1, deep: u + BALL };
  }
  function nearCorner(px, py, cx, cy, pts) {
    var best = null, inside = true;
    for (var i = 0; i < 3; i++) {
      var p = pts[i], q = pts[(i + 1) % 3], ax = cx + p[0], ay = cy + p[1], ex = q[0] - p[0], ey = q[1] - p[1];
      var k = Math.max(0, Math.min(1, ((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey))), dx = px - ax - ex * k, dy = py - ay - ey * k, d = Math.sqrt(dx * dx + dy * dy);
      if (ex * (py - ay) - ey * (px - ax) < 0) inside = false;
      if (!best || d < best.d) best = { d: d, dx: dx, dy: dy, ex: ex, ey: ey };
    }
    if (inside) { var l = Math.sqrt(best.ex * best.ex + best.ey * best.ey); return { nx: best.ey / l, ny: -best.ex / l, deep: best.d + BALL }; }
    return best.d < BALL && best.d > 0 ? { nx: best.dx / best.d, ny: best.dy / best.d, deep: BALL - best.d } : null;
  }

  function step(h, b, dt) {
    b.t += dt;
    if (!b.moving) return pushed(h, b);
    b.shot += dt;
    var c = h.at(Math.floor(b.x), Math.floor(b.y)), v = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    var stop = c === ':' ? 9 + 1.6 * v : c === '*' ? 0.35 + 0.08 * v : 2.1 + 0.34 * v;
    var sl = SLOPE[c];
    if (sl) { b.vx += sl[0] * 5.5 * dt; b.vy += sl[1] * 5.5 * dt; }
    if (v > 0) { var k = Math.max(0, 1 - stop * dt / v); b.vx *= k; b.vy *= k; }
    // the cup
    var dx = h.cup.x - b.x, dy = h.cup.y - b.y, d = Math.sqrt(dx * dx + dy * dy);
    if (d < CUP) {
      if (v < 6.8) { b.sunk = true; b.moving = false; b.vx = b.vy = 0; b.events.push({ type: 'sunk' }); return; }
      if (!b.lip) { b.lip = true; b.vx *= 0.8; b.vy *= 0.8; b.events.push({ type: 'lip' }); }
    } else if (d < 0.5 && v < 2.5) { b.vx += dx / d * 5 * dt; b.vy += dy / d * 5 * dt; }
    b.x += b.vx * dt; b.y += b.vy * dt;
    walls(h, b); things(h, b); walls(h, b);      // walls last: a sliding block never pushes the ball through one
    if (h.at(Math.floor(b.x), Math.floor(b.y)) === '~') {
      b.events.push({ type: 'splash', x: b.x, y: b.y });
      b.x = b.home.x; b.y = b.home.y; b.vx = b.vy = 0; b.moving = false; b.strokes++; return;
    }
    v = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    if (v > VMAX * 1.1) { b.vx *= VMAX * 1.1 / v; b.vy *= VMAX * 1.1 / v; }
    b.still = v < 0.12 ? b.still + dt : 0;
    if ((v < 0.12 && !sl) || b.still > 0.25 || b.shot > 14) { b.moving = false; b.vx = b.vy = 0; b.events.push({ type: 'rest' }); }
  }
  function walls(h, b) {
    for (var pass = 0; pass < 3; pass++) {
      var best = null, cx = Math.floor(b.x), cy = Math.floor(b.y);
      for (var y = cy - 1; y <= cy + 1; y++) for (var x = cx - 1; x <= cx + 1; x++) {
        var c = h.at(x, y), hit = c === '#' ? nearBox(b.x, b.y, x, y, x + 1, y + 1) : CORNER[c] ? nearCorner(b.x, b.y, x, y, CORNER[c]) : null;
        if (hit && (!best || hit.deep > best.deep)) best = hit;       // deepest first, so the seams between tiles don't trip the ball
      }
      if (!best || best.deep < 1e-6) return;
      bounce(b, best.nx, best.ny, best.deep, 0.78);
    }
  }
  function things(h, b) {
    var i, dx, dy, d, hit;
    for (i = 0; i < h.bumpers.length; i++) {
      var o = h.bumpers[i]; dx = b.x - o.x; dy = b.y - o.y; d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
      if (d < o.r + BALL) {
        bounce(b, dx / d, dy / d, o.r + BALL - d, 0.9);
        var out = b.vx * dx / d + b.vy * dy / d;
        if (out < 5) { b.vx += dx / d * (5 - out); b.vy += dy / d * (5 - out); }
        b.moving = true; b.events.push({ type: 'boing', i: i, x: b.x, y: b.y });
      }
    }
    for (i = 0; i < h.movers.length; i++) {
      var m = moverAt(h.movers[i], b.t);
      hit = nearBox(b.x, b.y, m.x - 0.44, m.y - 0.44, m.x + 0.44, m.y + 0.44);
      if (hit) { shove(b, hit, m.vx, m.vy); }
    }
    for (i = 0; i < h.mills.length; i++) {
      var w = h.mills[i]; dx = b.x - w.x; dy = b.y - w.y; d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
      if (d > w.len + 0.5) continue;
      var a = millAngle(w, b.t), ux = Math.cos(a), uy = Math.sin(a), k = Math.max(-w.len, Math.min(w.len, dx * ux + dy * uy));
      var ex = dx - ux * k, ey = dy - uy * k, e = Math.sqrt(ex * ex + ey * ey) || 1e-6;
      if (e < BALL + 0.09) shove(b, { nx: ex / e, ny: ey / e, deep: BALL + 0.09 - e }, -w.spin * uy * k, w.spin * ux * k);
      if (d < BALL + 0.24) shove(b, { nx: dx / d, ny: dy / d, deep: BALL + 0.24 - d }, 0, 0);
    }
    var near = -1;
    for (i = 0; i < h.tunnels.length; i++) { dx = b.x - h.tunnels[i].x; dy = b.y - h.tunnels[i].y; if (dx * dx + dy * dy < 0.12) near = i; }
    if (near >= 0 && b.inside < 0) {
      var to = h.tunnels[1 - near];
      b.events.push({ type: 'tunnel', x: b.x, y: b.y, tx: to.x, ty: to.y });
      b.x = to.x; b.y = to.y; b.inside = 1 - near;
    } else if (near < 0) b.inside = -1;
  }
  function shove(b, hit, wx, wy) {
    bounce(b, hit.nx, hit.ny, hit.deep, 0.55, wx, wy);
    if (!b.moving) { b.moving = true; b.still = 0; b.shot = 0; }
  }
  // A ball at rest can be pushed by a block or a mill.
  function pushed(h, b) { if (!b.sunk && (h.movers.length || h.mills.length)) { things(h, b); if (b.moving) walls(h, b); } }

  // ---------- links ----------
  // One letter per tile, then how many times it repeats.
  function encode(cells) {
    return cells.replace(/(.)\1*/g, function (run, c) { return LETTERS[TILES.indexOf(c)] + (run.length > 1 ? run.length : ''); });
  }
  function decode(code) {
    code = String(code || '');
    if (code.length > 300 || !/^([a-t]\d{0,3})+$/.test(code)) return null;
    var out = '';
    code.replace(/([a-t])(\d*)/g, function (_, c, n) { if (out.length <= W * H) out += new Array(Math.min(118, Number(n || 1)) + 1).join(TILES[LETTERS.indexOf(c)]); });
    return problem(out) ? null : out;
  }

  // ---------- score ----------
  function stars(par, strokes) { return strokes < par ? 3 : strokes === par ? 2 : 1; }
  function points(par, strokes) { return strokes === 1 ? 150 : Math.max(10, 100 + (par - strokes) * 20); }
  function word(par, strokes) {
    if (strokes === 1) return 'Hole in one!';
    var d = strokes - par;
    return d <= -2 ? 'Eagle!' : d === -1 ? 'Birdie!' : d === 0 ? 'Par' : d === 1 ? 'Bogey' : 'In at last';
  }

  var api = { W: W, H: H, BALL: BALL, CUP: CUP, VMAX: VMAX, STEP: STEP, MAX_STROKES: MAX_STROKES, TILES: TILES, LIMIT: LIMIT, CORNER: CORNER, SLOPE: SLOPE, problem: problem, build: build, free: free,
    moverAt: moverAt, millAngle: millAngle, newBall: newBall, putt: putt, step: step, encode: encode, decode: decode, stars: stars, points: points, word: word };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(window);
/* Putt It There: how a hole looks. The course itself is drawn once per size; only the ball and
 * the moving things are drawn every frame. */
(function (root) {
  'use strict';
  var R = root.Rules, K = root.PlayKit;
  var LOOKS = [
    { out: ['#6fbf5b', '#5fae50'], floor: ['#a9e07c', '#9bd670'], top: '#3f9a4c', topSpot: ['#4fae58', '#368b45', '#58b95f'], side: '#256b39', edge: '#7fd07a', bits: ['#fff', '#ffd94f', '#ff9ac2'], tree: 'round', mover: '#e8673c' },
    { out: ['#f3d796', '#ebca82'], floor: ['#8fdcb0', '#80d2a4'], top: '#e6b872', topSpot: ['#edc583', '#dbaa62', '#f2d097'], side: '#a9743c', edge: '#fbe3b4', bits: ['#fff', '#ff8f7a', '#fff2cf'], tree: 'palm', mover: '#e2543f' },
    { out: ['#dcebf7', '#cfe2f2'], floor: ['#a6dcc6', '#97d1ba'], top: '#f4faff', topSpot: ['#fff', '#e3effa', '#fff'], side: '#8db4d6', edge: '#fff', bits: ['#cfe4f6', '#fff', '#b9d5ee'], tree: 'pine', mover: '#5a7fd0' },
    { out: ['#dfa95c', '#d39a4c'], floor: ['#c9d877', '#bccc68'], top: '#b5522f', topSpot: ['#cc6a35', '#9c4229', '#e08a3c'], side: '#6e2c22', edge: '#f0a355', bits: ['#ffd25e', '#e8623a', '#fff0c4'], tree: 'autumn', mover: '#7a4fb0' },
    { out: ['#2a2558', '#352e6b'], floor: ['#b9b4dc', '#aca6d3'], top: '#5a4c9c', topSpot: ['#6b5cb0', '#4c3f88', '#7d6fc2'], side: '#1f1a48', edge: '#a99bea', bits: ['#fff', '#ffe58a', '#8fe3ff'], tree: 'crater', mover: '#ff7d4d' }
  ];
  function look(n) { return LOOKS[n] || LOOKS[0]; }
  function rnd(i) { var x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }

  // One outline for all tiles of a kind; corners are rounded where nothing is next to them.
  function shape(h, s, kinds, r, corners) {
    var p = new Path2D(), x, y;
    function is(a, b) { var c = h.at(a, b); return kinds.indexOf(c) >= 0 || (corners && !!R.CORNER[c]); }
    for (y = 0; y < R.H; y++) for (x = 0; x < R.W; x++) {
      var c = h.at(x, y);
      if (kinds.indexOf(c) >= 0) {
        var u = is(x, y - 1), d = is(x, y + 1), l = is(x - 1, y), g = is(x + 1, y), e = 0.6;
        var x0 = x * s - (l ? e : 0), y0 = y * s - (u ? e : 0), x1 = (x + 1) * s + (g ? e : 0), y1 = (y + 1) * s + (d ? e : 0);
        var a = u || l ? 0 : r, b = u || g ? 0 : r, m = d || g ? 0 : r, n = d || l ? 0 : r;
        p.moveTo(x0 + a, y0); p.arcTo(x1, y0, x1, y1, b); p.arcTo(x1, y1, x0, y1, m); p.arcTo(x0, y1, x0, y0, n); p.arcTo(x0, y0, x1, y0, a); p.closePath();
      } else if (corners && R.CORNER[c]) {
        R.CORNER[c].forEach(function (q, i) { p[i ? 'lineTo' : 'moveTo']((x + q[0]) * s, (y + q[1]) * s); }); p.closePath();
      }
    }
    return p;
  }

  function course(c, h, s, L) {
    var x, y, i, W = R.W * s, H = R.H * s;
    c.fillStyle = 'rgba(0,0,0,.18)'; K.box(c, s * 0.12, s * 0.22, W, H, s * 0.45); c.fill();
    c.save(); K.box(c, 0, 0, W, H, s * 0.4); c.clip();
    for (y = 0; y < R.H; y++) for (x = 0; x < R.W; x++) { c.fillStyle = L.floor[(x + y) % 2]; c.fillRect(x * s, y * s, s + 1, s + 1); }
    for (i = 0; i < 260; i++) {        // blades of grass
      c.fillStyle = i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(20,90,50,.12)';
      c.fillRect(rnd(i) * W, rnd(i + 500) * H, s * 0.035, s * 0.1);
    }
    // sand
    var p = shape(h, s, ':', s * 0.42);
    c.fillStyle = '#d9b36a'; c.fill(p); c.save(); c.clip(p); c.translate(0, s * 0.09); c.fillStyle = '#f6dd9c'; c.fill(p); c.restore();
    c.save(); c.clip(p); for (i = 0; i < 700; i++) { c.fillStyle = i % 2 ? 'rgba(170,120,50,.35)' : 'rgba(255,255,255,.5)'; c.fillRect(rnd(i + 40) * W, rnd(i + 900) * H, s * 0.045, s * 0.045); } c.restore();
    // water
    p = shape(h, s, '~', s * 0.42);
    c.fillStyle = '#2b83b8'; c.fill(p); c.save(); c.clip(p); c.translate(0, s * 0.13); c.fillStyle = '#49bdea'; c.fill(p); c.translate(0, s * 0.1); c.fillStyle = '#5fcdf3'; c.fill(p); c.restore();
    // ice
    p = shape(h, s, '*', s * 0.35);
    c.fillStyle = '#c3ecfb'; c.fill(p); c.save(); c.clip(p); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineCap = 'round';
    for (i = 0; i < 90; i++) { c.lineWidth = s * (0.03 + rnd(i) * 0.05); var ix = rnd(i + 70) * W, iy = rnd(i + 170) * H, il = s * (0.2 + rnd(i + 270) * 0.5); c.beginPath(); c.moveTo(ix, iy); c.lineTo(ix + il, iy - il); c.stroke(); }
    c.restore();
    // slopes
    for (y = 0; y < R.H; y++) for (x = 0; x < R.W; x++) {
      var v = R.SLOPE[h.at(x, y)];
      if (!v) continue;
      c.save(); c.translate((x + 0.5) * s, (y + 0.5) * s); c.rotate(Math.atan2(v[1], v[0]));
      var g = c.createLinearGradient(-s / 2, 0, s / 2, 0); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(10,70,60,.3)');
      c.fillStyle = g; c.fillRect(-s / 2 - 0.5, -s / 2 - 0.5, s + 1, s + 1);
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = s * 0.09; c.lineCap = c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-s * 0.1, -s * 0.2); c.lineTo(s * 0.12, 0); c.lineTo(-s * 0.1, s * 0.2); c.stroke(); c.restore();
    }
    // tee mat
    var tx = h.tee ? h.tee.x * s : 0, ty = h.tee ? h.tee.y * s : 0;
    if (h.tee) { c.fillStyle = 'rgba(0,60,40,.2)'; K.box(c, tx - s * 0.4, ty - s * 0.4, s * 0.8, s * 0.8, s * 0.16); c.fill(); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = s * 0.05; c.stroke(); }
    if (h.cup) { K.disc(c, h.cup.x * s, h.cup.y * s, s * 0.36, 'rgba(255,255,255,.65)'); K.disc(c, h.cup.x * s, h.cup.y * s, s * 0.3, '#17392b'); c.save(); c.beginPath(); c.arc(h.cup.x * s, h.cup.y * s, s * 0.3, 0, 7); c.clip(); K.disc(c, h.cup.x * s, h.cup.y * s + s * 0.13, s * 0.3, '#2d5b46'); c.restore(); }
    h.tunnels.forEach(function (t) { K.disc(c, t.x * s, t.y * s, s * 0.44, '#a98be8'); K.disc(c, t.x * s, t.y * s, s * 0.35, '#5b3fa3'); K.disc(c, t.x * s, t.y * s + s * 0.05, s * 0.27, '#2a1a5c'); });
    // walls: shadow, side, top
    p = shape(h, s, '#', s * 0.3, true);
    c.save(); c.translate(s * 0.1, s * 0.17); c.fillStyle = 'rgba(10,50,40,.22)'; c.fill(p); c.restore();
    c.fillStyle = L.side; c.fill(p);
    c.save(); c.clip(p); c.translate(0, -s * 0.17); c.fillStyle = L.edge; c.fill(p); c.clip(p); c.save(); c.translate(s * 0.05, s * 0.06); c.fillStyle = L.top; c.fill(p); c.clip(p);
    for (i = 0; i < 900; i++) K.disc(c, rnd(i + 3) * W, rnd(i + 1300) * (H + s * 0.3), s * (0.05 + rnd(i + 77) * 0.1), L.topSpot[i % 3]);
    for (i = 0; i < 46; i++) {
      var fx = rnd(i + 210) * W, fy = rnd(i + 640) * H, col = L.bits[i % 3];
      for (var k = 0; k < 5; k++) K.disc(c, fx + Math.cos(k * 1.257) * s * 0.055, fy + Math.sin(k * 1.257) * s * 0.055, s * 0.045, col);
      K.disc(c, fx, fy, s * 0.035, i % 3 ? '#fff6c8' : '#ffc53d');
    }
    c.restore(); c.restore(); c.restore();
  }

  function tree(c, x, y, r, kind, i) {
    K.oval(c, x + r * 0.25, y + r * 0.35, r * 1.02, r * 0.95, 'rgba(0,40,20,.16)');
    var k, a;
    if (kind === 'crater') {
      if (i % 5 === 2) {       // a small planet with a ring
        K.disc(c, x, y, r * 0.62, '#e8804f'); K.disc(c, x - r * 0.14, y - r * 0.16, r * 0.42, '#ffa66b');
        c.strokeStyle = '#ffe0a8'; c.lineWidth = r * 0.13; c.beginPath(); c.ellipse(x, y, r, r * 0.28, -0.4, -0.35, 3.5); c.stroke(); return;
      }
      K.disc(c, x, y, r * 0.86, '#6d64a8'); K.disc(c, x + r * 0.05, y + r * 0.07, r * 0.7, '#3b3474'); K.disc(c, x + r * 0.1, y + r * 0.14, r * 0.52, '#474088');
    } else if (kind === 'round' || kind === 'autumn') {
      var g = kind === 'autumn' ? [['#c9512c', '#e06d33', '#f39149'], ['#d98a1f', '#eda72e', '#ffc95a'], ['#a83a2c', '#c44f36', '#dd6f4c']][i % 3] : i % 3 === 1 ? ['#3b8f47', '#4ba454', '#66bb63'] : ['#2f8044', '#409a50', '#59b060'];
      for (k = 0; k < 7; k++) K.disc(c, x + Math.cos(k * 0.9) * r * 0.6, y + Math.sin(k * 0.9) * r * 0.6, r * 0.46, g[0]);
      K.disc(c, x - r * 0.06, y - r * 0.08, r * 0.74, g[1]); K.disc(c, x - r * 0.2, y - r * 0.24, r * 0.42, g[2]);
    } else if (kind === 'palm') {
      if (i % 4 === 1) { for (k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#fff6e6' : '#ff7f6b'; c.beginPath(); c.moveTo(x, y); c.arc(x, y, r * 0.85, k * 0.785, (k + 1) * 0.785); c.fill(); } K.disc(c, x, y, r * 0.1, '#fff'); return; }
      for (k = 0; k < 8; k++) { a = k * 0.785 + i; K.oval(c, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, r * 0.55, r * 0.17, k % 2 ? '#4fae66' : '#3c9a5a', a); }
      K.disc(c, x, y, r * 0.16, '#8a5a33');
    } else {
      [[1, '#5d8fa8'], [0.74, '#76a9be'], [0.46, '#a9d0de'], [0.2, '#fff']].forEach(function (l) {
        c.fillStyle = l[1]; c.beginPath();
        for (k = 0; k < 16; k++) { a = k * 0.3927 + i; var q = r * l[0] * (k % 2 ? 0.72 : 1); c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
        c.fill();
      });
    }
  }
  // Everything that stands still, in the size of the window. o: { s, x, y } from the game's layout.
  function backdrop(c, w, h, hole, o, L) {
    c.fillStyle = L.out[0]; c.fillRect(0, 0, w, h);
    var i, n = Math.ceil(w * h / 9000);
    for (i = 0; i < n / 2; i++) K.oval(c, rnd(i + 5) * w, rnd(i + 305) * h, 40 + rnd(i) * 70, 24 + rnd(i + 9) * 36, L.out[1]);
    for (i = 0; i < n * 3; i++) K.disc(c, rnd(i + 21) * w, rnd(i + 821) * h, 1.6 + rnd(i) * 1.6, L.bits[i % 3]);
    var bw = R.W * o.s, bh = R.H * o.s, spots = [];
    for (i = 0; i < n * 2; i++) {
      var r = o.s * (0.65 + rnd(i + 60) * 0.6), x = rnd(i + 400) * w, y = rnd(i + 1400) * h;
      if (x > o.x - r * 1.1 && x < o.x + bw + r * 1.1 && y > o.y - r * 1.1 && y < o.y + bh + r * 1.1) continue;
      if (spots.every(function (q) { return Math.hypot(q.x - x, q.y - y) > (q.r + r) * 0.95; })) spots.push({ x: x, y: y, r: r, i: i });
    }
    spots.sort(function (a, b) { return a.y - b.y; }).forEach(function (q) { tree(c, q.x, q.y, q.r, L.tree, q.i); });
    c.save(); c.translate(o.x, o.y); course(c, hole, o.s, L); c.restore();
  }

  // ---------- things that move ----------
  function ball(c, x, y, r) {
    var p = K.pic('ball', 32, 32, function (g) {
      K.disc(g, 16, 16, 14, '#fff');
      g.save(); g.beginPath(); g.arc(16, 16, 14, 0, 7); g.clip(); K.disc(g, 12, 11, 17, '#e3e8f2'); K.disc(g, 11, 10, 14.5, '#fff'); g.restore();
      [[10, 9], [16, 7], [21, 11], [8, 15], [14, 14], [20, 18], [12, 20], [17, 23], [24, 16]].forEach(function (d) { K.disc(g, d[0], d[1], 1.1, 'rgba(120,135,165,.35)'); });
      g.strokeStyle = 'rgba(40,60,80,.35)'; g.lineWidth = 1; g.beginPath(); g.arc(16, 16, 13.7, 0, 7); g.stroke();
    }, 4);
    var d = r * 32 / 14; c.drawImage(p, x - d / 2, y - d / 2, d, d);
  }
  function mill(c, m, t, s) {
    var x = m.x * s, y = m.y * s, a = R.millAngle(m, t);
    var arm = K.pic('arm' + Math.round(s), s * 3, s * 0.5, function (g) {
      var l = m.len * s; g.translate(s * 1.5, s * 0.25);
      for (var k = -1; k < 2; k += 2) for (var i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#fff' : '#e8473f'; g.fillRect(k > 0 ? i * l / 4 : -(i + 1) * l / 4, -s * 0.1, l / 4 + 0.5, s * 0.2); }
      g.strokeStyle = '#7c2a2a'; g.lineWidth = s * 0.035; K.box(g, -l, -s * 0.1, l * 2, s * 0.2, s * 0.06); g.stroke();
    });
    c.save(); c.translate(x + s * 0.08, y + s * 0.16); c.rotate(a); c.fillStyle = 'rgba(10,50,40,.25)'; c.fillRect(-m.len * s, -s * 0.09, m.len * s * 2, s * 0.18); c.restore();
    c.save(); c.translate(x, y); c.rotate(a); c.drawImage(arm, -s * 1.5, -s * 0.25, s * 3, s * 0.5); c.restore();
    K.disc(c, x, y, s * 0.25, '#7c2a2a'); K.disc(c, x, y - s * 0.03, s * 0.21, '#ffcf4a'); K.disc(c, x - s * 0.05, y - s * 0.09, s * 0.07, '#fff3c4');
  }
  function mover(c, m, t, s, color) {
    var p = R.moverAt(m, t), x = p.x * s, y = p.y * s, k = s * 0.44, ex = Math.max(-1, Math.min(1, p.vx)) * s * 0.06, ey = Math.max(-1, Math.min(1, p.vy)) * s * 0.06;
    c.fillStyle = 'rgba(10,50,40,.24)'; K.box(c, x - k + s * 0.08, y - k + s * 0.14, k * 2, k * 2, s * 0.16); c.fill();
    c.fillStyle = color; K.box(c, x - k, y - k, k * 2, k * 2, s * 0.16); c.fill();
    c.fillStyle = 'rgba(0,0,0,.2)'; K.box(c, x - k, y + k - s * 0.2, k * 2, s * 0.2, [0, 0, s * 0.16, s * 0.16]); c.fill();
    c.fillStyle = 'rgba(255,255,255,.28)'; K.box(c, x - k + s * 0.07, y - k + s * 0.06, k * 2 - s * 0.14, s * 0.1, s * 0.05); c.fill();
    for (var e = -1; e < 2; e += 2) { K.disc(c, x + e * s * 0.16 + ex, y - s * 0.04 + ey, s * 0.13, '#fff'); K.disc(c, x + e * s * 0.16 + ex * 1.9, y - s * 0.04 + ey * 1.9, s * 0.065, '#2f2a3a'); }
  }
  function bumper(c, b, s, hit) {
    var p = K.pic('mush', 64, 64, function (g) {
      K.disc(g, 32, 34, 29, '#9d2b30'); K.disc(g, 32, 31, 28, '#ef4b45'); K.disc(g, 28, 26, 19, '#fa6a5c');
      [[32, 30, 7], [17, 22, 5], [44, 17, 5], [49, 36, 5], [20, 42, 5.5], [36, 49, 4.5]].forEach(function (d) { K.disc(g, d[0], d[1], d[2], '#fff'); });
    }, 3), d = s * 0.8 * (1 + (hit || 0) * 0.35);
    K.oval(c, b.x * s + s * 0.07, b.y * s + s * 0.13, s * 0.4, s * 0.38, 'rgba(10,50,40,.24)');
    c.drawImage(p, b.x * s - d / 2, b.y * s - d / 2, d, d);
  }
  function flag(c, cup, s, t, up) {
    var x = cup.x * s, y = cup.y * s - up * s * 1.4, a = 1 - up;
    if (a <= 0) return;
    c.globalAlpha = a; c.strokeStyle = 'rgba(10,50,40,.22)'; c.lineWidth = s * 0.07; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * 0.55, y - s * 0.35); c.stroke();
    c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - s * 1.25); c.stroke();
    c.fillStyle = '#ff4f5e'; c.beginPath(); c.moveTo(x, y - s * 1.27);
    for (var i = 1; i <= 6; i++) c.lineTo(x + i * s * 0.12, y - s * 1.27 + i * s * 0.035 + Math.sin(t * 5 - i * 0.8) * s * 0.012 * i);
    for (i = 6; i >= 0; i--) c.lineTo(x + i * s * 0.12, y - s * 0.82 - i * s * 0.035 + Math.sin(t * 5 - i * 0.8) * s * 0.012 * i);
    c.fill(); c.globalAlpha = 1;
  }
  function water(c, hole, s, t) {            // slow glints on the water
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = s * 0.06; c.lineCap = 'round';
    for (var i = 0; i < hole.cells.length; i++) if (hole.cells[i] === '~' && (i * 7) % 5 < 2) {
      var x = i % R.W, y = Math.floor(i / R.W), k = Math.sin(t * 1.3 + i * 1.7);
      if (k < 0) continue;
      c.globalAlpha = k; var gx = (x + 0.3 + rnd(i) * 0.3) * s, gy = (y + 0.35 + rnd(i + 4) * 0.4) * s;
      c.beginPath(); c.moveTo(gx - s * 0.13 * k, gy); c.quadraticCurveTo(gx, gy - s * 0.07, gx + s * 0.13 * k, gy); c.stroke();
    }
    c.globalAlpha = 1;
  }
  root.Draw = { look: look, backdrop: backdrop, course: course, ball: ball, mill: mill, mover: mover, bumper: bumper, flag: flag, water: water };
})(window);
return window.Draw;
},
wash: function (window) {
/* Milky Wash: how everything looks. The sky is painted once, everything that floats is a ready-made picture. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, B = A.R, lin = A.lin, both = A.both, INK = '#241a4e';
  function outline(c, d, fill, w) { P(c, d, fill, INK, w || 5); }

  // ---------- the sky: a milky way of foam, with planets that turn out to be laundry things ----------
  function blob(c, x, y, r, rgb, a) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  function bubble(c, x, y, r, a) { c.globalAlpha = a; D(c, x, y, r, 'rgba(190,235,255,.16)'); A.ring(c, x, y, r, 'rgba(225,245,255,.75)', Math.max(1, r * 0.07)); c.strokeStyle = 'rgba(255,170,230,.55)'; c.lineWidth = r * 0.1; c.beginPath(); c.arc(x, y, r * 0.82, 0.3, 1.5); c.stroke(); O(c, x - r * 0.38, y - r * 0.42, r * 0.24, r * 0.13, 'rgba(255,255,255,.9)', -0.7); c.globalAlpha = 1; }
  function sky(c, w, h) {
    var i, m = Math.min(w, h), k; c.fillStyle = lin(c, 0, h, '#1b1450', '#33237a', '#1d4a7c'); c.fillRect(0, 0, w, h);
    var L = Math.hypot(w, h), a = -0.62; function along(t, off) { return [w / 2 + Math.cos(a) * (t - 0.5) * L * 1.1 - Math.sin(a) * off, h / 2 + Math.sin(a) * (t - 0.5) * L * 1.1 + Math.cos(a) * off]; }
    [['255,120,200', 0.34, 0.55], ['120,200,255', 0.4, 0.42], ['190,150,255', 0.4, 0.5], ['255,250,240', 0.16, 0.26]].forEach(function (q, n) { for (i = 0; i < 9; i++) { var p = along((i + 0.5) / 9 + (A.rnd(i + n * 9) - 0.5) * 0.08, (A.rnd(i + n * 31) - 0.5) * m * 0.42); blob(c, p[0], p[1], m * q[2] * (0.6 + A.rnd(i + n * 5) * 0.7), q[0], q[1] * 0.62); } });
    for (i = 0; i < 190 * w * h / 5e5 + 60; i++) { c.globalAlpha = 0.25 + A.rnd(i) * 0.75; D(c, A.rnd(i + 0.3) * w, A.rnd(i + 0.7) * h, 0.5 + A.rnd(i + 0.1) * 1.3, i % 7 ? '#fff' : '#ffd9f2'); } c.globalAlpha = 1;
    for (i = 0; i < 30; i++) { var p = along(A.rnd(i + 3), (A.rnd(i + 60) + A.rnd(i + 90) - 1) * m * 0.34); bubble(c, p[0], p[1], 4 + A.rnd(i + 11) * A.rnd(i + 12) * m * 0.05, 0.2); }
    // a button planet, a yarn planet and a moon of soap
    c.globalAlpha = 0.9; k = m / 100; c.save(); c.translate(w * 0.86, h * 0.24); c.scale(k * 0.9, k * 0.9); D(c, 0, 0, 15, '#e0508f'); D(c, -1, -1, 13.5, '#ff7fb5'); A.ring(c, 0, 0, 9.5, '#e0508f', 1.4); both(function (s) { both(function (t) { D(c, s * 3.2, t * 3.2, 1.7, '#7a2560'); }); }); P(c, 'M-3.2 -3.2 L3.2 3.2 M3.2 -3.2 L-3.2 3.2', null, '#fff3c9', 1); O(c, -6, -8, 4, 2, 'rgba(255,255,255,.5)', -0.6); c.restore();
    c.save(); c.translate(w * 0.12, h * 0.78); c.scale(k, k); D(c, 0, 0, 13, '#2f9fb0'); c.beginPath(); c.arc(0, 0, 13, 0, 7); c.clip(); for (i = -4; i < 5; i++) { P(c, 'M-15 ' + (i * 4 - 5) + ' Q0 ' + (i * 4 + 6) + ' 15 ' + (i * 4 - 5), null, i % 2 ? '#7fe6dc' : '#48c2c4', 1.7); } for (i = 0; i < 4; i++) P(c, 'M' + (-10 + i * 5) + ' -14 Q' + (i * 5 - 1) + ' 0 ' + (-8 + i * 5) + ' 14', null, 'rgba(255,255,255,.35)', 1.2); blob(c, 6, 7, 16, '20,20,80', 0.55); c.restore();
    c.save(); c.translate(w * 0.2, h * 0.13); c.rotate(-0.3); c.scale(k * 0.6, k * 0.6); B(c, -13, -8, 26, 16, 7, '#d9a53a'); B(c, -12.4, -8.4, 25, 14.6, 6.6, '#ffe08a'); B(c, -8, -5, 16, 7, 3.4, '#f0bd55'); [[13, -10, 4], [17, -5, 2.6], [-13, 8, 3.6]].forEach(function (q) { bubble(c, q[0], q[1], q[2], 0.9); }); c.restore(); c.globalAlpha = 1;
    var g = c.createRadialGradient(w / 2, h / 2, m * 0.4, w / 2, h / 2, L * 0.6); g.addColorStop(0, 'rgba(15,8,50,0)'); g.addColorStop(1, 'rgba(15,8,50,.6)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  }

  // ---------- socks: a colour and a pattern each, so nobody has to tell colours apart ----------
  var SOCKS = [['#ff5a6e', '#fff', 'stripes'], ['#ffd23f', '#e0568a', 'dots'], ['#3fb8ff', '#fff', 'stars'], ['#58cf7a', '#1d6b4a', 'zigzag'], ['#b47aff', '#ffe27a', 'hearts'], ['#ff9438', '#5a2f8f', 'checks'], ['#fff', '#ff5a6e', 'plain'], ['#2f4fc0', '#ffd23f', 'moons'], ['#ff9ad1', '#c43f8a', 'diamonds'], ['#4a4460', '#7fe6dc', 'bones']];
  var FOOT = 'M-13 -31 H11 Q14 -31 14 -27 V-2 Q15 4 24 9 Q35 16 31 26 Q28 33 17 32 L-2 29 Q-16 27 -16 13 V-27 Q-16 -31 -13 -31Z';
  function star(c, x, y, r, f) { var d = 'M', i; for (i = 0; i < 10; i++) { var a = i * 0.6283 - 1.5708, q = i % 2 ? r * 0.45 : r; d += (i ? 'L' : '') + (x + Math.cos(a) * q) + ' ' + (y + Math.sin(a) * q); } P(c, d + 'Z', f); }
  function sockArt(c, kind) {
    var q = SOCKS[kind], i, p2 = q[1]; P(c, FOOT, null, '#fff', 11); P(c, FOOT, q[0], INK, 5); c.save(); c.clip(new Path2D(FOOT));
    if (q[2] === 'stripes') for (i = 0; i < 5; i++) P(c, 'M-20 ' + (-17 + i * 11) + ' H38', null, p2, 4.6);
    if (q[2] === 'dots') [[-7, -13], [6, -8], [-5, 2], [6, 10], [-7, 16], [17, 17], [8, 25]].forEach(function (o) { D(c, o[0], o[1], 3.5, p2); });
    if (q[2] === 'stars') [[-1, -11], [-6, 6], [8, 14], [22, 22]].forEach(function (o) { star(c, o[0], o[1], 6.5, p2); });
    if (q[2] === 'zigzag') for (i = 0; i < 4; i++) P(c, 'M-18 ' + (-12 + i * 12) + ' l7 -6 7 6 7 -6 7 6 7 -6 7 6 7 -6', null, p2, 3.6);
    if (q[2] === 'hearts') [[-1, -10], [-6, 6], [7, 13], [21, 20]].forEach(function (o) { P(c, 'M' + o[0] + ' ' + (o[1] + 6) + ' c-11 -7 -5 -14 0 -8 c5 -6 11 1 0 8Z', p2); });
    if (q[2] === 'checks') { for (i = 0; i < 8; i++) for (var n = 0; n < 8; n++) if ((i + n) % 2) { c.fillStyle = p2; c.fillRect(-20 + i * 8, -24 + n * 8, 8, 8); } }
    if (q[2] === 'moons') [[-1, -11], [-6, 7], [9, 15], [23, 22]].forEach(function (o) { D(c, o[0], o[1], 5.5, p2); D(c, o[0] + 2.6, o[1] - 1.6, 4.6, q[0]); });
    if (q[2] === 'diamonds') for (i = 0; i < 4; i++) { P(c, 'M' + (-8 + (i > 1 ? (i - 1) * 13 : 7)) + ' ' + (-20 + i * 13) + ' l7 8 -7 8 -7 -8Z', p2); }
    if (q[2] === 'bones') [[-1, -10], [-3, 7], [14, 18]].forEach(function (o) { P(c, 'M' + (o[0] - 5) + ' ' + (o[1] + 2) + ' l10 -4', null, p2, 3.4); [[-6, 0], [-5, 4], [5, -4], [6, 0]].forEach(function (z) { D(c, o[0] + z[0], o[1] + z[1], 2.3, p2); }); });
    P(c, 'M-18 14 Q-8 18 -4 32 H-20Z M36 10 Q22 14 21 34 H40Z', q[2] === 'plain' ? p2 : 'rgba(255,255,255,.35)'); B(c, -18, -33, 34, 10, 0, q[2] === 'plain' ? p2 : 'rgba(255,255,255,.55)'); c.restore(); P(c, FOOT, null, INK, 4.5);
  }
  function sock(kind, size) { return A.unit('sock' + kind, 80, 80, size, function (c) { c.translate(-6, 0); sockArt(c, kind); }); }
  function halo(ok, size) { return A.unit('halo' + ok, 120, 120, size, function (c) { var g = c.createRadialGradient(0, 0, 20, 0, 0, 58); g.addColorStop(0, ok ? 'rgba(255,226,122,.75)' : 'rgba(255,70,90,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); D(c, 0, 0, 58, g); A.ring(c, 0, 0, 44, ok ? '#ffe27a' : '#ff6a7a', 4); }); }

  // ---------- laundry ----------
  var CLOTH = [['#ff8f7a', '#d95a52', '#ffe0c9'], ['#6fc7ff', '#3a86d0', '#e6f6ff'], ['#9be08a', '#4fa85c', '#f1ffe0'], ['#d6a4ff', '#9660d6', '#fff0ff']];
  function big(look, size) {      // a round bag full of washing, tied with a string
    return A.unit('big' + look, 124, 124, size, function (c) {
      var q = CLOTH[look], i; outline(c, 'M-14 -42 Q-30 -60 -16 -60 Q-4 -50 0 -58 Q6 -50 18 -60 Q30 -58 14 -42Z', q[2]); outline(c, 'M0 -44 C34 -44 54 -18 50 14 C48 42 24 52 0 52 C-24 52 -48 42 -50 14 C-54 -18 -34 -44 0 -44Z', lin(c, -44, 52, q[0], q[0], q[1]));
      c.save(); c.clip(new Path2D('M0 -44 C34 -44 54 -18 50 14 C48 42 24 52 0 52 C-24 52 -48 42 -50 14 C-54 -18 -34 -44 0 -44Z')); for (i = 0; i < 13; i++) D(c, -46 + A.rnd(i + look) * 92, -34 + A.rnd(i + 30) * 84, 5.5, q[2]); O(c, 14, 40, 52, 22, 'rgba(40,10,80,.16)'); c.restore(); P(c, 'M-16 -36 Q-34 -26 -38 -4 M4 -34 Q14 -26 16 -12 M20 -32 Q34 -24 40 -6', null, q[1], 4); P(c, 'M-24 -20 Q-34 -8 -34 8', null, 'rgba(255,255,255,.7)', 5); P(c, 'M-17 -42 Q0 -34 17 -42', null, '#ffe27a', 7); P(c, 'M8 -40 Q22 -34 20 -24', null, '#ffe27a', 4);
      c.save(); c.translate(-20, 48); c.rotate(0.5); c.scale(0.5, 0.5); sockArt(c, look); c.restore();
    });
  }
  function small(look, size) {      // a crumpled heap of clothes
    return A.unit('small' + look, 84, 84, size, function (c) {
      var q = CLOTH[look]; outline(c, 'M-34 -4 Q-40 -24 -20 -28 Q-10 -40 6 -33 Q26 -38 31 -19 Q42 -4 33 12 Q34 32 13 31 Q-2 40 -16 31 Q-37 30 -34 10 Q-40 4 -34 -4Z', lin(c, -36, 36, q[0], q[1])); P(c, 'M-28 -18 Q-6 -8 8 -30 M-32 4 Q-6 0 2 -14 Q12 4 32 -6 M-22 26 Q-4 10 14 28 M6 6 Q18 10 28 22', null, 'rgba(50,15,90,.4)', 4); P(c, 'M-20 -22 Q-10 -20 -4 -28 M10 -24 Q22 -26 26 -16', null, 'rgba(255,255,255,.7)', 4.5); outline(c, 'M-12 2 Q2 -4 10 6 L4 20 Q-8 22 -16 14Z', q[2], 4); D(c, -2, 9, 3, q[1]);
    });
  }
  function white(pic) { return K.pic('w' + pic.width + pic.key, pic.width / 2, pic.height / 2, function (c) { c.drawImage(pic, 0, 0, pic.width / 2, pic.height / 2); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#fff'; c.fillRect(0, 0, pic.width, pic.height); }); }

  // ---------- the ship: a washing machine with a cat behind the glass, pointing up ----------
  function ship(size, sad) {
    return A.unit('ship' + (sad ? 's' : ''), 120, 130, size, function (c) {
      both(function (s) { outline(c, 'M' + s * 26 + ' 2 L' + s * 50 + ' 26 L' + s * 48 + ' 44 L' + s * 26 + ' 34Z', '#ff7a8e'); outline(c, 'M' + (s * 17 - 10) + ' 34 h20 l4 14 h-28Z', '#7a86a8'); }); outline(c, 'M-11 -34 L-8 -58 H8 L11 -34Z', '#ffd23f'); B(c, -11, -62, 22, 9, 4, INK); B(c, -8, -60, 16, 5, 2, '#5ad1ff');
      outline(c, 'M-24 -40 H24 Q34 -40 34 -30 V30 Q34 40 24 40 H-24 Q-34 40 -34 30 V-30 Q-34 -40 -24 -40Z', lin(c, -40, 40, '#fff', '#eef4ff', '#b9c6e6')); P(c, 'M-33 -22 H33', null, '#c4cfe6', 3.5); B(c, -28, -35, 18, 8, 3, '#5ad1ff'); D(c, 14, -31, 4, '#ff5a6e'); D(c, 25, -31, 4, '#ffd23f');
      D(c, 0, 8, 27, INK); D(c, 0, 8, 24, '#cfd9ee'); D(c, 0, 8, 19.5, INK); c.save(); c.beginPath(); c.arc(0, 8, 17.5, 0, 7); c.clip(); c.fillStyle = '#7fd4ff'; c.fillRect(-20, -12, 40, 42); O(c, 0, 28, 24, 9, '#fff');
      both(function (s) { P(c, 'M' + s * 13 + ' 4 L' + s * 13 + ' -10 L' + s * 3 + ' -4Z', '#8a7fb0', INK, 2.4); }); O(c, 0, 9, 14, 12, INK); O(c, 0, 9, 12.4, 10.4, '#a99bd0'); O(c, 0, 14, 7, 5, '#fff'); both(function (s) { if (sad) P(c, 'M' + (s * 5.5 - 2.5) + ' 4 l5 5 m0 -5 l-5 5', null, INK, 2); else { O(c, s * 5.5, 6.5, 2.7, 3.4, INK); D(c, s * 5.5 - 0.8, 5.3, 1, '#fff'); } }); O(c, 0, 12, 2, 1.5, '#ff7a8e'); if (sad) O(c, 0, 17, 2.4, 2, INK); else P(c, 'M-3.4 14.5 q1.7 2.4 3.4 0 q1.7 2.4 3.4 0', null, INK, 1.5); c.restore(); O(c, -8, -1, 5, 3, 'rgba(255,255,255,.75)', -0.7);
    });
  }
  function flame(size, n) { return A.unit('flame' + n, 60, 80, size, function (c) { var l = [30, 22, 36][n]; P(c, 'M-10 -26 H10 Q14 -6 0 ' + l + ' Q-14 -6 -10 -26Z', '#ff9438'); P(c, 'M-6 -26 H6 Q8 -10 0 ' + (l - 16) + ' Q-8 -10 -6 -26Z', '#fff3b0'); }); }
  function shot(size) { return A.unit('shot', 60, 60, size, function (c) { D(c, 0, 0, 24, 'rgba(120,220,255,.55)'); bubble(c, 0, 0, 24, 1); D(c, 0, 0, 12, 'rgba(255,255,255,.7)'); }); }
  function shield(size) { return A.unit('shield', 120, 120, size, function (c) { bubble(c, 0, 0, 55, 0.95); }); }
  function moth(pose, size) {
    return A.unit('moth' + pose, 120, 100, size, function (c) {
      both(function (s) { var up = pose ? 10 : -6; outline(c, 'M' + s * 6 + ' 0 Q' + s * 26 + ' ' + (-44 - up) + ' ' + s * 52 + ' ' + (-28 + up) + ' Q' + s * 56 + ' 4 ' + s * 8 + ' 10Z', '#e8d3ff'); outline(c, 'M' + s * 6 + ' 8 Q' + s * 40 + ' ' + (8 + up * 0.6) + ' ' + s * 34 + ' ' + (32 + up * 0.4) + ' Q' + s * 16 + ' 40 ' + s * 5 + ' 18Z', '#c9a8f0'); D(c, s * 33, -18 + up * 0.5, 7, '#8a5fd0'); D(c, s * 33, -18 + up * 0.5, 3.4, '#ffe27a'); P(c, 'M' + s * 5 + ' -18 Q' + s * 10 + ' -36 ' + s * 20 + ' -36', null, INK, 3.4); });
      outline(c, 'M0 -14 Q13 -10 12 10 Q10 34 0 38 Q-10 34 -12 10 Q-13 -10 0 -14Z', '#fff0c9'); P(c, 'M-10 12 H10 M-9 22 H9', null, '#c79a5a', 3.4); D(c, 0, -12, 15, INK); D(c, 0, -12, 12, '#fff6e4'); both(function (s) { D(c, s * 5.5, -13, 4.4, INK); D(c, s * 5.5 - 1.2, -14.6, 1.5, '#fff'); }); P(c, 'M-4 -5 L-2 -1 L0 -5 L2 -1 L4 -5Z', '#fff', INK, 1.6);
    });
  }
  function iron(size) { return A.unit('iron', 130, 100, size, function (c) { var g = c.createRadialGradient(0, 20, 5, 0, 20, 62); g.addColorStop(0, 'rgba(255,130,60,.8)'); g.addColorStop(1, 'rgba(255,90,40,0)'); D(c, 0, 14, 48, g); outline(c, 'M-48 26 Q-50 -10 -10 -14 H14 Q48 -8 56 26Z', lin(c, -14, 26, '#ff6a7a', '#c43350')); P(c, 'M-40 -4 Q-46 -36 -16 -36 H16 Q34 -34 30 -10', null, INK, 17); P(c, 'M-40 -4 Q-46 -36 -16 -36 H16 Q34 -34 30 -10', null, '#4f4a78', 8); outline(c, 'M-52 26 H60 L56 36 H-48Z', '#ffd9b0'); both(function (s) { D(c, s * 11, 4, 6, '#fff'); D(c, s * 11 + 2, 5, 3.2, INK); }); P(c, 'M-20 -6 L-5 0 M20 -6 L5 0', null, INK, 4); P(c, 'M-7 16 Q0 11 7 16', null, INK, 3); }); }
  function warn(size) { return A.unit('warn', 90, 90, size, function (c) { P(c, 'M0 -34 L38 32 H-38Z', '#ffd23f', INK, 8); P(c, 'M0 -12 V10', null, INK, 8); D(c, 0, 21, 4.6, INK); }); }
  function box(size) { return A.unit('box', 90, 100, size, function (c) { var g = c.createRadialGradient(0, 0, 10, 0, 0, 46); g.addColorStop(0, 'rgba(120,230,255,.8)'); g.addColorStop(1, 'rgba(120,230,255,0)'); D(c, 0, 0, 46, g); outline(c, 'M-24 -30 H24 V34 H-24Z', lin(c, -30, 34, '#ffd23f', '#ff9438')); outline(c, 'M-24 -30 L-14 -40 H34 L24 -30Z', '#fff0b0'); outline(c, 'M24 -30 L34 -40 V24 L24 34Z', '#d9701e'); D(c, 0, 2, 17, '#fff'); [[-6, 0, 6], [5, -3, 7], [2, 8, 5]].forEach(function (q) { D(c, q[0], q[1], q[2], '#5ad1ff'); D(c, q[0] - 1.6, q[1] - 1.8, 1.8, '#fff'); }); }); }
  function peg(size, on) { return A.unit('peg' + (on ? 1 : 0), 30, 50, size, function (c) { outline(c, 'M-7 -18 H7 L5 16 H1 V-2 H-1 V16 H-5Z', on ? '#f0b26a' : '#a997d6', 4); P(c, 'M-6 -4 H6', null, '#cfd6e4', 3); }); }
  function heart(size) { return A.unit('heart', 60, 56, size, function (c) { P(c, 'M0 22 C-36 -4 -20 -30 0 -11 C20 -30 36 -4 0 22Z', '#ff5a6e', '#fff', 4); }); }

  root.Draw = { sky: sky, SOCKS: SOCKS, sock: sock, halo: halo, big: big, small: small, white: white, ship: ship, flame: flame, shot: shot, shield: shield, moth: moth, iron: iron, warn: warn, box: box, peg: peg, heart: heart };
})(window);
return window.Draw;
},
conga: function (window) {
/* Conga-tulations: the rules, no DOM. A conga line walks over a dance floor of W x H tiles and grows with every guest.
 * Points only count once the line has danced out to a taxi; every guest is worth more than the one in front.
 * Everything random comes from the seed, so a daily is the same party for everyone. */
(function (root) {
  'use strict';
  var W = 11, H = 13, STEP = 1 / 60, HEARTS = 3, GRACE = 0.24, DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], KINDS = 6, FLOOR = 4, REFUND = 15, STAR = 11;
  function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function same(a, b) { return a.x === b.x && a.y === b.y; }
  function inside(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }

  function newGame(seed) {
    var g = { r: rng(seed), t: 0, hearts: HEARTS, score: 0, cabs: 0, longest: 0, star: 0, best: 0, trio: 0, line: [{ x: 5, y: 9, px: 5, py: 10 }], dir: 0, queue: [], p: 1, beat: 0, wait: 0, stuck: 0, coming: [],
      guests: [], tables: [], waiters: [], taxi: null, mode: 'dance', since: 0, picked: 0, events: [], over: false };
    while (g.guests.length < FLOOR) guest(g);
    return g;
  }
  function pace(g) { return Math.max(0.118, 0.21 - 0.009 * g.cabs); }      // seconds per tile
  function need(g) { return Math.min(14, 4 + g.cabs); }                    // guests before the next taxi comes
  function count(g) { return g.line.length - 1 + g.coming.length; }

  // What guest number i (1 = first behind the leader) is worth: further back more, double beside a friend of the same kind, a star three times.
  function worth(line, i) { return 10 * i * (i > 1 && line[i].kind === line[i - 1].kind ? 2 : 1) * (line[i].star ? 3 : 1); }
  function pot(g) { var l = g.line.concat(g.coming), n = 0; for (var i = 1; i < l.length; i++) n += worth(l, i); return n; }

  function solid(g, x, y) { return !inside(x, y) || g.tables.some(function (t) { return t.x === x && t.y === y; }); }
  function onLine(g, x, y, skipTail) { for (var i = 0, n = g.line.length - (skipTail ? 1 : 0); i < n; i++) if (g.line[i].x === x && g.line[i].y === y) return true; return false; }
  function door(g, x, y) { return !!g.taxi && x === g.taxi.x && y === g.taxi.y; }
  function blocked(g, x, y) { return !door(g, x, y) && (solid(g, x, y) || onLine(g, x, y, !g.coming.length) || g.waiters.some(function (w) { return w.x === x && w.y === y; })); }

  function free(g, far) {
    for (var k = 0; k < 300; k++) {
      var c = { x: Math.floor(g.r() * W), y: Math.floor(g.r() * H) }, h = g.line[0];
      if (solid(g, c.x, c.y) || onLine(g, c.x, c.y) || Math.abs(c.x - h.x) + Math.abs(c.y - h.y) < (k < 200 ? far : 1)) continue;
      if (g.guests.some(function (o) { return same(o, c); }) || g.waiters.some(function (w) { return w.y === c.y && (k < 200 || w.x === c.x); })) continue;
      return c;
    }
    return null;
  }
  function guest(g) {
    var c = free(g, 3); if (!c) return false;
    var kinds = Math.min(KINDS, 3 + Math.floor(g.cabs / 2));
    c.kind = Math.floor(g.r() * kinds); c.t = 0; c.star = g.picked > 4 && g.picked % 6 === 5 && !g.guests.some(function (o) { return o.star; }); c.twin = !c.star && g.cabs > 0 && g.r() < 0.16;
    g.guests.push(c); return true;
  }
  // Tables stand at least two tiles from the walls and from each other, so there is always a way round.
  function table(g) {
    for (var k = 0; k < 200; k++) {
      var c = { x: 2 + Math.floor(g.r() * (W - 4)), y: 2 + Math.floor(g.r() * (H - 4)), t: 0 }, h = g.line[0];
      if (g.tables.some(function (t) { return Math.max(Math.abs(t.x - c.x), Math.abs(t.y - c.y)) < 2; }) || Math.abs(c.x - h.x) + Math.abs(c.y - h.y) < 4 || onLine(g, c.x, c.y)) continue;
      if (g.guests.some(function (o) { return same(o, c); }) || g.waiters.some(function (w) { return w.y === c.y; })) continue;
      g.tables.push(c); g.events.push({ type: 'table', x: c.x, y: c.y }); return;
    }
  }
  function waiter(g) {
    for (var k = 0; k < 100; k++) {
      var y = 1 + Math.floor(g.r() * (H - 2)), x = g.r() < 0.5 ? 0 : W - 1;
      if (Math.abs(y - g.line[0].y) < 3 || onLine(g, x, y) || g.waiters.some(function (w) { return Math.abs(w.y - y) < 3; }) || g.tables.some(function (t) { return t.y === y; }) || g.guests.some(function (o) { return o.y === y; })) continue;
      g.waiters.push({ x: x, y: y, px: x, py: y, dir: x ? -1 : 1, p: 1 }); g.events.push({ type: 'waiter', x: x, y: y }); return;
    }
  }
  function taxi(g) {
    var h = g.line[0], last = g.taxi, x, up, k = 0;
    do { x = 1 + Math.floor(g.r() * (W - 2)); up = last ? last.y > 0 : g.r() < 0.5; k++; } while (k < 60 && ((Math.abs(x - h.x) < 3 && Math.abs((up ? 0 : H - 1) - h.y) < 4) || g.waiters.some(function (w) { return w.y === (up ? 0 : H - 1); })));
    g.taxi = { x: x, y: up ? -1 : H, t: 0 }; g.events.push({ type: 'taxi', x: x, y: g.taxi.y, moved: !!last });
  }

  // ---------- steering ----------
  function turn(g, d) {
    var last = g.queue.length ? g.queue[g.queue.length - 1] : g.dir;
    if (g.over || d === last) return;
    if ((d + 2) % 4 === last && (g.line.length > 1 || g.queue.length)) return;      // a line can not turn on the spot
    if (g.queue.length > 1) g.queue.pop();
    g.queue.push(d);
  }
  // A turn that is not possible yet stays in mind until it is, as long as the way ahead is free: turning a bit early is fine.
  function pick(g) {
    var h = g.line[0], ahead = blocked(g, h.x + DX[g.dir], h.y + DY[g.dir]);
    while (g.queue.length) {
      var d = g.queue[0];
      if (d === g.dir || (g.line.length > 1 && (d + 2) % 4 === g.dir)) { g.queue.shift(); continue; }
      if (!blocked(g, h.x + DX[d], h.y + DY[d])) { g.queue.shift(); g.dir = d; return true; }
      if (g.queue.length > 1) { g.queue.shift(); continue; }
      break;
    }
    return !ahead;
  }

  function advance(g) {
    var h = g.line[0], x, y, i, tail;
    if (!pick(g)) return false;
    x = h.x + DX[g.dir]; y = h.y + DY[g.dir];
    if (door(g, x, y)) { board(g); return true; }
    tail = g.line[g.line.length - 1]; var tx = tail.x, ty = tail.y;
    for (i = g.line.length - 1; i > 0; i--) { g.line[i].px = g.line[i].x; g.line[i].py = g.line[i].y; g.line[i].x = g.line[i - 1].x; g.line[i].y = g.line[i - 1].y; }
    h.px = h.x; h.py = h.y; h.x = x; h.y = y; g.beat++;
    if (g.coming.length) {
      var o = g.coming.shift(), l = g.line; o.x = o.px = tx; o.y = o.py = ty; o.t = 0; l.push(o);
      var n = l.length - 1, run = 1; while (n - run > 0 && l[n - run].kind === o.kind) run++;
      if (run === 3) g.trio++;
      g.events.push({ type: 'join', x: tx, y: ty, fx: o.fx, fy: o.fy, n: n, run: run, points: worth(l, n), star: o.star, kind: o.kind }); g.longest = Math.max(g.longest, n);
    }
    for (i = 0; i < g.guests.length; i++) if (g.guests[i].x === x && g.guests[i].y === y) {
      var q = g.guests.splice(i, 1)[0]; g.picked++;
      g.coming.push({ kind: q.kind, star: q.star, fx: x, fy: y }); if (q.twin) g.coming.push({ kind: q.kind, star: false, fx: x, fy: y }); if (q.star) g.star++;
      g.events.push({ type: 'pick', x: x, y: y, kind: q.kind, star: q.star, twin: q.twin }); guest(g); break;
    }
    if (!g.taxi && count(g) >= need(g)) taxi(g);
    return true;
  }
  function board(g) { g.mode = 'ride'; g.since = 0; g.rode = 0; g.gain = 0; g.queue = []; g.line = g.line.concat(g.coming.map(function (o) { var t = g.line[g.line.length - 1]; o.x = o.px = t.x; o.y = o.py = t.y; return o; })); g.coming = []; g.full = g.line.map(function (o) { return { kind: o.kind, star: o.star }; }); g.events.push({ type: 'board', n: g.line.length - 1 }); }
  // The line runs out through the door, one guest after the other.
  function ride(g, dt) {
    var gap = Math.max(0.045, 0.11 - g.full.length * 0.002);
    g.since += dt; g.p = Math.min(1, g.since / gap);
    if (g.line.length > 1) {
      if (g.since < gap) return;
      g.since = 0; g.p = 0;
      for (var i = g.line.length - 1; i > 0; i--) { g.line[i].px = g.line[i].x; g.line[i].py = g.line[i].y; g.line[i].x = g.line[i - 1].x; g.line[i].y = g.line[i - 1].y; }
      g.rode++; var pts = worth(g.full, g.rode); g.gain += pts; g.score += pts;
      g.line.splice(1, 1); g.line[0].x = g.taxi.x; g.line[0].y = g.taxi.y; g.events.push({ type: 'seat', n: g.rode, points: pts, star: g.full[g.rode].star, x: g.taxi.x, y: g.taxi.y });
    } else if (g.since > 0.75) {
      var up = g.taxi.y < 0, n = g.rode; g.cabs++; g.best = Math.max(g.best, g.gain);
      if (n >= REFUND && g.hearts < HEARTS) { g.hearts++; g.events.push({ type: 'heart' }); }
      g.events.push({ type: 'leave', x: g.taxi.x, y: g.taxi.y, points: g.gain, n: n });
      g.line = [{ x: g.taxi.x, y: up ? 0 : H - 1, px: g.taxi.x, py: g.taxi.y }]; g.dir = up ? 2 : 0; g.taxi = null; g.mode = 'dance'; g.p = 0; g.wait = 0; g.queue = [];
      if (g.tables.length > 5) g.tables.shift(); table(g);
      if (g.waiters.length < (g.cabs > 8 ? 3 : g.cabs > 4 ? 2 : g.cabs > 1 ? 1 : 0)) waiter(g);
      g.guests = g.guests.filter(function (o) { return !same(o, g.line[0]); }); while (g.guests.length < FLOOR && guest(g)) { /* until enough are waiting */ }
    }
  }
  function crash(g) {
    var h = g.line[0]; g.hearts--;
    g.events.push({ type: 'crash', x: h.x + DX[g.dir] * 0.5, y: h.y + DY[g.dir] * 0.5, lost: pot(g), line: g.line.slice(1).map(function (o) { return { x: o.x, y: o.y, kind: o.kind }; }) });
    if (g.hearts <= 0) { g.over = true; g.events.push({ type: 'over' }); return; }
    g.mode = 'dizzy'; g.since = 0; g.coming = []; g.line = [{ x: h.x, y: h.y, px: h.x, py: h.y }]; g.queue = []; g.taxi = null;
  }
  function up(g) {      // on the feet again, facing the longest free way
    var h = g.line[0], best = -1;
    [0, 1, 2, 3].forEach(function (d) { var n = 0; while (n < 9 && !blocked(g, h.x + DX[d] * (n + 1), h.y + DY[d] * (n + 1))) n++; if (n > best) { best = n; g.dir = d; } });
    g.mode = 'dance'; g.p = 1; g.wait = 0;
  }
  function walkers(g, dt) {
    g.waiters.forEach(function (w) {
      w.p = Math.min(1, w.p + dt / 0.46); if (w.p < 1) return;
      var x = w.x + w.dir, wall = solid(g, x, w.y) || onLine(g, x, w.y) || g.guests.some(function (o) { return o.x === x && o.y === w.y; });
      w.px = w.x; if (wall) w.dir = -w.dir; else w.x = x;
      w.p = 0;
    });
  }
  function step(g, dt) {
    if (g.over) return;
    g.t += dt; g.tables.forEach(function (t) { t.t += dt; }); if (g.taxi) g.taxi.t += dt; g.line.forEach(function (o) { if (o.t !== undefined) o.t += dt; });
    if (g.mode === 'ride') { ride(g, dt); return; }
    walkers(g, dt);
    for (var i = g.guests.length - 1; i >= 0; i--) { var o = g.guests[i]; o.t += dt; if (o.star && o.t > STAR) { g.guests.splice(i, 1); g.picked++; g.events.push({ type: 'gone', x: o.x, y: o.y }); guest(g); } }
    if (g.mode === 'dizzy') { g.since += dt; if (g.since > 1.1) up(g); return; }
    // A taxi that nobody comes to drives round to the other door, but never right in front of the line.
    if (g.taxi && g.taxi.t > 16 && Math.abs(g.line[0].x - g.taxi.x) + Math.abs(g.line[0].y - g.taxi.y) > 5) taxi(g);
    if (g.wait > 0) {      // something is in the way: a moment to turn before it hurts
      if (advance(g)) { g.wait = 0; g.p = 0; return; }
      g.wait -= dt; if (g.wait <= 0) { g.wait = 0; crash(g); }
      return;
    }
    g.p += dt / pace(g);
    if (g.p >= 1) { var left = g.p - 1; if (advance(g)) g.p = g.mode === 'ride' ? 1 : left; else { g.p = 1; g.wait = GRACE; } }
  }

  // ---------- a player for the title and the balance ----------
  function reach(g, x, y) {      // how many tiles can be reached from here
    var seen = {}, q = [[x, y]], n = 0; seen[x + y * W] = 1;
    while (q.length && n < 90) { var c = q.pop(); n++; for (var d = 0; d < 4; d++) { var a = c[0] + DX[d], b = c[1] + DY[d]; if (!inside(a, b) || seen[a + b * W] || blocked(g, a, b)) continue; seen[a + b * W] = 1; q.push([a, b]); } }
    return n;
  }
  function route(g, goal) {      // first direction of the shortest way to a tile for which goal(x, y) holds
    var h = g.line[0], seen = {}, q = [], i, d; seen[h.x + h.y * 99] = 1;
    for (d = 0; d < 4; d++) { var x = h.x + DX[d], y = h.y + DY[d]; if ((g.line.length > 1 && (d + 2) % 4 === g.dir) || blocked(g, x, y)) continue; seen[x + y * 99] = 1; q.push([x, y, d]); }
    for (i = 0; i < q.length; i++) { var c = q[i]; if (goal(c[0], c[1])) return c[2]; if (!inside(c[0], c[1])) continue; for (d = 0; d < 4; d++) { var a = c[0] + DX[d], b = c[1] + DY[d]; if (seen[a + b * 99] || blocked(g, a, b)) continue; seen[a + b * 99] = 1; q.push([a, b, c[2]]); } }
    return -1;
  }
  // sharp: how often it looks up in time (0..1); stop: guests before it looks for the taxi.
  function bot(g, sharp, r, stop) {
    if (g.mode !== 'dance' || g.queue.length || g.saw === g.beat) return;
    if (r() > 0.25 + sharp * 0.75) { g.saw = g.beat; return; }
    g.saw = g.beat;
    var home = g.taxi && count(g) >= stop, tail = g.line[g.line.length - 1].kind, d = -1;
    if (home) d = route(g, function (x, y) { return door(g, x, y); });
    if (d < 0 && sharp > 0.8) d = route(g, function (x, y) { return g.guests.some(function (o) { return o.x === x && o.y === y && (o.star || o.kind === tail); }); });
    if (d < 0) d = route(g, function (x, y) { return g.guests.some(function (o) { return o.x === x && o.y === y; }); });
    var h = g.line[0], room = function (k) { return blocked(g, h.x + DX[k], h.y + DY[k]) ? 0 : door(g, h.x + DX[k], h.y + DY[k]) ? home ? 99 : 0 : reach(g, h.x + DX[k], h.y + DY[k]); };
    if (d < 0 || (sharp > 0.5 && room(d) < Math.min(90, g.line.length + 6))) { var best = -1; [0, 1, 2, 3].forEach(function (k) { if (g.line.length > 1 && (k + 2) % 4 === g.dir) return; var n = room(k); if (n > best) { best = n; d = k; } }); }
    if (d >= 0 && d !== g.dir) turn(g, d);
  }

  root.Rules = { W: W, H: H, STEP: STEP, HEARTS: HEARTS, KINDS: KINDS, REFUND: REFUND, STAR: STAR, DX: DX, DY: DY, rng: rng, newGame: newGame, step: step, turn: turn, pace: pace, need: need, count: count, worth: worth, pot: pot, blocked: blocked, taxi: taxi, table: table, bot: bot };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Rules;
})(typeof window !== 'undefined' ? window : globalThis);
/* Conga-tulations: how everything looks. The ballroom is painted once; every dancer is a ready-made picture. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, R = root.Rules, P = A.P, D = A.D, O = A.O, B = A.R, lin = A.lin, both = A.both, INK = '#2b2140', GOLD = '#f2c14e', GOLD2 = '#b87a1e';
  // head, shirt, its shadow, trousers, fur of the paws
  var KIND = [['🐸', '#ffd23f', '#d99a1c', '#2f8f6f', '#66c556'], ['🦁', '#e8505b', '#b32f45', '#3b3f7a', '#ffc956'], ['🐨', '#ff9ad1', '#d9609f', '#5b4a9a', '#a3b1c4'], ['🐼', '#36c2b4', '#1f8a86', '#7a3b8f', '#3a3445'], ['🐷', '#7a6cf0', '#5446b8', '#274b7a', '#ffa9c1'], ['🦊', '#7fd957', '#4a9c35', '#6b3a2a', '#f58a35']];

  // The pictures of the heads load by themselves; until then a dancer has a plain head, and then everything is drawn again.
  function ready(then) { var left = KIND.length; KIND.forEach(function (k) { var i = root.Animals.img(k[0]); function ok() { if (!--left) then(); } if (i.complete && i.naturalWidth) ok(); else { i.addEventListener('load', ok); i.addEventListener('error', ok); } }); }
  function face(c, name, x, y, size) { var i = root.Animals.img(name); if (i.complete && i.naturalWidth) c.drawImage(i, x - size / 2, y - size * 0.56, size, size * 1.1); else D(c, x, y, size * 0.4, '#e8c9a0'); }

  // pose 0..3: step left, together, step right, kick. Drawn with the feet at 0, 40 in a box of 110 x 150.
  function body(c, k, pose) {
    var lean = pose === 0 ? -1 : pose === 2 ? 1 : 0, kick = pose === 3;
    P(c, 'M-9 14 L' + (-10 - lean * 3) + ' 36', null, k[3], 13);
    if (kick) P(c, 'M9 14 L25 27', null, k[3], 13); else P(c, 'M9 14 L' + (10 - lean * 3) + ' ' + (36 - Math.abs(lean) * 3), null, k[3], 13);
    O(c, -12 - lean * 3, 39, 10, 5.5, INK); if (kick) O(c, 31, 27, 9, 6, INK, -0.5); else O(c, 13 - lean * 3, 39 - Math.abs(lean) * 3, 10, 5.5, INK);
    P(c, 'M-20 20 Q-25 -10 -15 -18 H15 Q25 -10 20 20 Q0 27 -20 20Z', lin(c, -18, 24, k[1], k[1], k[2]));
    P(c, 'M0 -16 V22', null, 'rgba(255,255,255,.55)', 3); [-6, 4, 14].forEach(function (y) { D(c, 0, y, 2.2, '#fff'); });
    P(c, 'M-21 14 Q0 22 21 14', null, 'rgba(255,255,255,.35)', 5);
    both(function (s) {      // ruffled sleeves, paws in the air
      var up = s === lean ? -14 : lean ? 6 : -8;
      P(c, 'M' + s * 17 + ' -8 Q' + s * 31 + ' ' + (-4 + up * 0.4) + ' ' + s * 35 + ' ' + (-8 + up), null, k[4], 9); D(c, s * 36, -9 + up, 7, k[4]);
      P(c, 'M' + s * 13 + ' -15 Q' + s * 30 + ' -18 ' + s * 28 + ' -2 Q' + s * 20 + ' 4 ' + s * 14 + ' 1Z', '#fff'); P(c, 'M' + s * 13 + ' -15 Q' + s * 27 + ' -17 ' + s * 25 + ' -5 Q' + s * 19 + ' 0 ' + s * 14 + ' -2Z', k[1]);
    });
  }
  function dancer(kind, pose, star, u) {
    return A.unit('dancer' + kind + pose + (star ? 's' : ''), 110, 160, u * 1.12, function (c) {
      c.translate(0, 30); var k = KIND[kind], lean = pose === 0 ? -1 : pose === 2 ? 1 : 0; O(c, 0, 41, 30, 7, 'rgba(60,20,40,.24)'); body(c, k, pose);
      c.save(); c.translate(lean * 3, -40); c.rotate(lean * 0.13); face(c, k[0], 0, 0, 68);
      if (star) { P(c, 'M-24 -28 L-28 -54 L-13 -41 L0 -60 L13 -41 L28 -54 L24 -28 Q0 -20 -24 -28Z', lin(c, -60, -24, '#ffe88a', '#f5b52e'), '#a8650f', 3); D(c, 0, -39, 4.5, '#e8505b'); both(function (s) { D(c, s * 15, -34, 3, '#5ad1ff'); }); }
      c.restore();
    });
  }
  // The leader: a toucan in a top hat with two maracas.
  function leader(pose, u, dizzy) {
    return A.unit('leader' + pose + (dizzy ? 'd' : ''), 150, 180, u * 1.2, function (c) {
      c.translate(0, 36); var lean = pose === 0 ? -1 : pose === 2 ? 1 : 0, kick = pose === 3;
      O(c, 0, 41, 31, 7, 'rgba(60,20,40,.28)');
      P(c, 'M-8 20 L' + (-9 - lean * 3) + ' 38', null, '#ff8a2e', 6); P(c, kick ? 'M8 20 L24 30' : 'M8 20 L' + (9 - lean * 3) + ' 38', null, '#ff8a2e', 6); O(c, -12 - lean * 3, 39, 10, 4.5, '#ff8a2e'); if (kick) O(c, 29, 30, 9, 4.5, '#ff8a2e', -0.5); else O(c, 13 - lean * 3, 39, 10, 4.5, '#ff8a2e');
      both(function (s) {
        var up = s === lean ? -20 : lean ? 2 : -10; c.save(); c.translate(s * 20, -4); P(c, 'M0 0 Q' + s * 16 + ' 2 ' + s * 21 + ' ' + (up - 4), null, '#2b2a45', 12);
        P(c, 'M' + s * 21 + ' ' + (up - 2) + ' L' + s * 27 + ' ' + (up - 20), null, '#8a5a34', 4.5); O(c, s * 30, up - 30, 10, 13, '#e8505b', s * 0.3); O(c, s * 30, up - 30, 10, 3.5, '#ffe27a', s * 0.3); O(c, s * 27, up - 36, 3, 4, 'rgba(255,255,255,.6)', s * 0.3); c.restore();
      });
      P(c, 'M-22 24 Q-30 -20 -16 -40 H16 Q30 -20 22 24 Q0 34 -22 24Z', lin(c, -40, 28, '#3c3a5e', '#25233c')); P(c, 'M-13 22 Q-17 -16 0 -26 Q17 -16 13 22 Q0 28 -13 22Z', '#fff6df');
      P(c, 'M0 -12 L-13 -19 V-5Z M0 -12 L13 -19 V-5Z', '#e8505b'); D(c, 0, -12, 3.6, '#b32f45');
      c.save(); c.translate(lean * 3, -44); c.rotate(lean * 0.12);
      D(c, 0, 0, 27, '#2b2a45'); O(c, 0, 8, 20, 17, '#fff6df');
      both(function (s) { D(c, s * 13, -4, 9.5, '#5ad1ff'); if (dizzy) P(c, 'M' + (s * 13 - 5) + ' -9 l10 10 m0 -10 l-10 10', null, INK, 3); else { D(c, s * 13, -4, 6, INK); D(c, s * 13 - 2, -6.5, 2.2, '#fff'); } });
      P(c, 'M-15 4 Q0 -6 15 4 Q22 22 4 31 Q-14 26 -15 4Z', lin(c, 0, 31, '#ffd23f', '#ff8a2e', '#e8505b')); P(c, 'M-14 13 Q2 20 17 12', null, 'rgba(120,40,20,.55)', 2.4); P(c, 'M3 31 Q10 27 14 20 Q10 30 3 31Z', INK);
      O(c, 0, -22, 32, 7, INK); P(c, 'M-20 -24 L-23 -58 Q0 -65 23 -58 L20 -24 Q0 -18 -20 -24Z', lin(c, -62, -20, '#5b3a8f', '#38245f')); P(c, 'M-20.5 -30 Q0 -24 20.5 -30 L21.4 -39 Q0 -33 -21.4 -39Z', GOLD); P(c, 'M14 -34 Q20 -56 32 -58 Q30 -42 18 -32Z', '#ff7a5c'); O(c, -10, -50, 3.6, 8, 'rgba(255,255,255,.25)', 0.1);
      c.restore();
    });
  }
  function waiter(pose, u) {
    return A.unit('waiter' + pose, 130, 160, u * 1.12, function (c) {
      c.translate(0, 30); O(c, 0, 41, 30, 7, 'rgba(60,20,40,.24)'); var q = pose ? 5 : -5;
      P(c, 'M-8 16 L' + (-8 - q) + ' 36 M8 16 L' + (8 - q) + ' 36', null, '#23233a', 12); O(c, -11 - q, 39, 10, 5, '#111'); O(c, 11 - q, 39, 10, 5, '#111');
      P(c, 'M-20 22 Q-24 -10 -15 -18 H15 Q24 -10 20 22 Q0 28 -20 22Z', '#fff'); P(c, 'M-20 22 Q-24 -10 -15 -18 H-7 L0 6 L7 -18 H15 Q24 -10 20 22 Q0 28 -20 22Z', '#2b2b45'); P(c, 'M0 -13 L-9 -18 V-8Z M0 -13 L9 -18 V-8Z', '#e8505b');
      P(c, 'M-17 -6 Q-30 4 -20 14', null, '#2b2b45', 9); P(c, 'M17 -8 Q34 -8 34 -28', null, '#2b2b45', 9); D(c, 34, -31, 6, '#fff');
      face(c, '🐱', 0, -40, 62);
      O(c, 34, -40, 24, 6, '#9fb0c4'); O(c, 34, -42, 24, 6, '#e6eef7'); [[24, '#ffd23f'], [36, '#ff7a8e'], [47, '#7fe0c4']].forEach(function (g) { P(c, 'M' + (g[0] - 5) + ' -60 h10 l-4 9 v6 h4 h-10 h4 v-6Z', g[1], '#fff', 1.6); });
    });
  }
  function table(u) {
    return A.unit('table', 130, 140, u * 0.98, function (c) {
      O(c, 0, 48, 44, 12, 'rgba(60,20,40,.26)'); P(c, 'M-46 0 L-38 44 Q0 60 38 44 L46 0Z', lin(c, 0, 54, '#fff', '#f3dbe0', '#d9b4c4')); P(c, 'M-26 12 L-22 48 M0 14 V52 M26 12 L22 48', null, 'rgba(180,110,140,.35)', 3); O(c, 0, 0, 47, 22, '#fff'); O(c, 0, -1, 40, 17, '#ffe6ea');
      B(c, -22, -36, 10, 30, 5, '#2f8f6f'); B(c, -20, -48, 6, 16, 3, '#2f8f6f'); B(c, -22, -26, 10, 11, 2, '#fff2c9'); P(c, 'M8 -30 h16 l-6 13 v10 h5 h-14 h5 v-10Z', '#ffd98a', '#fff', 2.4);
      O(c, 0, 2, 10, 4, '#c94b62'); both(function (s) { D(c, s * 6, -8, 6, s < 0 ? '#ff7a8e' : '#ffd23f'); }); D(c, 0, -13, 6.5, '#fff'); D(c, 0, -13, 2.4, GOLD);
    });
  }
  // The taxi from the side, driving to the right.
  function taxi(u) {
    return A.unit('taxi', 230, 110, u * 0.98, function (c) {
      O(c, 0, 46, 100, 8, 'rgba(0,0,0,.35)'); P(c, 'M-100 40 Q-108 2 -80 0 L-58 -2 L-38 -34 Q0 -42 40 -34 L62 -4 Q100 0 104 18 V40Z', lin(c, -40, 42, '#ffe27a', '#ffc928', '#e59a12'));
      P(c, 'M-47 -4 L-31 -27 Q-14 -31 -4 -31 V-4Z M6 -31 Q24 -31 34 -27 L49 -4 H6Z', '#bfeaf5'); P(c, 'M-36 -6 L-20 -28 M18 -6 L30 -26', null, 'rgba(255,255,255,.75)', 5);
      for (var i = 0; i < 16; i++) B(c, -96 + i * 12, 14 + (i % 2) * 6, 12, 6, 0, INK); for (i = 0; i < 16; i++) B(c, -96 + i * 12, 14 + (i % 2 ? 0 : 6), 12, 6, 0, '#fff');
      B(c, -24, -53, 48, 17, 6, INK); B(c, -20, -50, 40, 11, 4, '#fff6cf'); c.fillStyle = INK; c.font = '900 11px ' + A.FONT; c.textAlign = 'center'; c.fillText('TAXI', 0, -40.5);
      D(c, 97, 14, 7, '#fffbe0'); D(c, -98, 15, 5, '#e8505b'); both(function (s) { D(c, s * 60, 38, 19, INK); D(c, s * 60, 38, 10, '#cfd6e4'); D(c, s * 60, 38, 4, INK); });
    });
  }
  function heart(on) { return A.unit('heart' + on, 60, 56, 70, function (c) { P(c, 'M0 22 C-36 -4 -20 -30 0 -11 C20 -30 36 -4 0 22Z', on ? '#ff5a6e' : 'rgba(255,255,255,.25)', on ? '#fff' : 'rgba(255,255,255,.4)', 4); }); }
  function cab(size) { return A.unit('cab', 100, 60, size, function (c) { P(c, 'M-44 18 Q-46 0 -32 0 L-22 -18 H16 L30 -1 Q46 0 45 18Z', '#4a2508'); P(c, 'M-18 -2 L-13 -12 H-2 V-2Z M4 -12 H12 L20 -2 H4Z', '#ffcf4a'); both(function (s) { D(c, s * 25, 18, 9, '#4a2508'); D(c, s * 25, 18, 4, '#ffcf4a'); }); }); }

  function spot(size, rgb) { return K.pic('spot' + rgb + Math.round(size), size, size, function (c) { var g = c.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); g.addColorStop(0, 'rgba(' + rgb + ',.62)'); g.addColorStop(0.55, 'rgba(' + rgb + ',.36)'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.fillRect(0, 0, size, size); }, 1); }

  // ---------- the ballroom ----------
  function fan(c, x, y, r, color, w) { for (var i = 1; i <= 4; i++) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.arc(x, y, r * i / 4, Math.PI, 0); c.stroke(); } for (i = 1; i < 6; i++) { var a = Math.PI + i * Math.PI / 6; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); } }
  function palm(c, x, y, k) {
    c.save(); c.translate(x, y); c.scale(k, k); O(c, 0, 4, 40, 9, 'rgba(0,20,30,.35)');
    for (var i = 0; i < 9; i++) { var a = -2.75 + i * 0.295, l = 78 - Math.abs(i - 4) * 5, ex = Math.cos(a) * l, ey = -46 + Math.sin(a) * l; P(c, 'M0 -44 Q' + ex * 0.55 + ' ' + (ey - 26) + ' ' + ex + ' ' + (ey + 14) + ' Q' + ex * 0.45 + ' ' + (ey + 6) + ' 0 -44Z', i % 2 ? '#2f9e6e' : '#1f7d5a'); }
    P(c, 'M-24 -46 H24 L17 2 Q0 9 -17 2Z', lin(c, -46, 4, '#ffd978', '#d08a1a')); B(c, -28, -52, 56, 11, 5, '#ffe7a0'); P(c, 'M-20 -28 H20', null, '#a8650f', 3); c.restore();
  }
  // bx, by: the upper left corner of the floor, u: a tile
  function room(c, w, h, bx, by, u) {
    var W = R.W, H = R.H, x, y, fw = W * u, fh = H * u, i, f = Math.max(46, u * 1.5);
    c.fillStyle = lin(c, 0, h, '#0f5c66', '#0b454f', '#08343f'); c.fillRect(0, 0, w, h);
    for (y = 0; y * f * 0.5 < h + f; y++) for (x = -1; x * f < w + f; x++) fan(c, x * f + (y % 2 ? f / 2 : 0), y * f * 0.5, f / 2 - 2, 'rgba(242,193,78,.17)', 1.4);
    // the street outside, above and below
    [[0, by - u * 0.28, -1], [by + fh + u * 0.28, h, 1]].forEach(function (s) { if (s[1] - s[0] < 4) return; c.fillStyle = '#26304d'; c.fillRect(bx - u * 0.3, s[2] < 0 ? Math.max(0, s[1] - u * 1.7) : s[0], fw + u * 0.6, Math.min(u * 1.7, s[1] - s[0]));
      var sy = s[2] < 0 ? s[1] - u * 0.98 : s[0] + u * 0.98; c.fillStyle = 'rgba(255,231,160,.35)'; for (i = 0; i < 9; i++) c.fillRect(bx + (i * 1.3 + 0.1) * u, sy, u * 0.6, u * 0.07); });
    // walls and the gold frame
    c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 24; B(c, bx - u * 0.36, by - u * 0.36, fw + u * 0.72, fh + u * 0.72, u * 0.34, GOLD2); c.restore();
    B(c, bx - u * 0.32, by - u * 0.32, fw + u * 0.64, fh + u * 0.64, u * 0.3, GOLD); B(c, bx - u * 0.2, by - u * 0.2, fw + u * 0.4, fh + u * 0.4, u * 0.2, '#a8324a'); B(c, bx - u * 0.07, by - u * 0.07, fw + u * 0.14, fh + u * 0.14, u * 0.1, '#ffe7a0');
    c.save(); c.beginPath(); c.rect(bx, by, fw, fh); c.clip();
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      var px = bx + x * u, py = by + y * u, odd = (x + y) % 2, v = A.rnd(x * 7 + y * 31) * 0.07;
      c.fillStyle = odd ? '#ffc9b5' : '#fff0dc'; c.fillRect(px, py, u + 1, u + 1); c.fillStyle = 'rgba(190,90,80,' + v + ')'; c.fillRect(px, py, u + 1, u + 1);
      c.strokeStyle = odd ? 'rgba(255,255,255,.35)' : 'rgba(230,150,120,.22)'; c.lineWidth = 1; c.beginPath(); c.moveTo(px + u * 0.2, py + u * A.rnd(x + y * 9)); c.lineTo(px + u * 0.8, py + u * A.rnd(x * 5 + y)); c.stroke();
    }
    // the star in the middle of the floor
    var mx = bx + fw / 2, my = by + fh / 2, r = u * 3.6;
    c.globalAlpha = 0.5; A.ring(c, mx, my, r, GOLD, u * 0.1); A.ring(c, mx, my, r * 0.86, GOLD, u * 0.05);
    for (i = 0; i < 16; i++) { c.save(); c.translate(mx, my); c.rotate(i * Math.PI / 8); P(c, 'M0 0 L' + r * 0.075 + ' ' + -r * 0.3 + ' L0 ' + -r * (i % 2 ? 0.6 : 0.84) + ' L' + -r * 0.075 + ' ' + -r * 0.3 + 'Z', i % 2 ? '#ff9d84' : '#f2c14e'); c.restore(); }
    D(c, mx, my, r * 0.14, '#fff0dc'); c.globalAlpha = 1;
    var g = c.createRadialGradient(mx, my, u * 2, mx, my, fh * 0.62); g.addColorStop(0, 'rgba(255,250,225,.4)'); g.addColorStop(0.6, 'rgba(255,230,190,0)'); g.addColorStop(1, 'rgba(150,40,70,.24)'); c.fillStyle = g; c.fillRect(bx, by, fw, fh); c.restore();
    // beside the floor on a wide screen
    var side = bx - u * 0.4; if (side > 110) { var k = Math.min(1.7, side / 170); [side * 0.5, w - side * 0.5].forEach(function (q) { palm(c, q, h - 30, k * 1.12); }); }
  }
  // The band beside the floor on a wide screen: who plays, hit = 1 just after a beat.
  var BAND = [['🐻', '#e8505b'], ['🐯', '#36c2b4'], ['🦉', '#ffd23f'], ['🐵', '#7a6cf0']];
  function drummer(i, size) {
    return A.unit('drum' + i, 120, 150, size, function (c) {
      var k = BAND[i % 4]; O(c, 0, 62, 48, 10, 'rgba(0,20,30,.35)'); P(c, 'M-28 40 Q-32 -4 -18 -12 H18 Q32 -4 28 40Z', k[1]); face(c, k[0], 0, -38, 66);
      P(c, 'M-30 12 L-22 58 Q0 66 22 58 L30 12Z', lin(c, 10, 62, '#c9743c', '#8a4526')); P(c, 'M-26 18 L-14 56 L-4 20 L6 58 L16 20 L22 54', null, '#ffe7a0', 2.6); O(c, 0, 12, 31, 11, '#fff3df'); c.strokeStyle = GOLD; c.lineWidth = 4; c.beginPath(); c.ellipse(0, 12, 31, 11, 0, 0, 7); c.stroke();
      both(function (s) { P(c, 'M' + s * 22 + ' -4 Q' + s * 34 + ' 2 ' + s * 15 + ' 10', null, k[1], 11); O(c, s * 13, 10, 8, 6, '#fff'); });
    });
  }

  root.Draw = { spot: spot, KIND: KIND, ready: ready, dancer: dancer, leader: leader, waiter: waiter, table: table, taxi: taxi, heart: heart, cab: cab, room: room, palm: palm, drummer: drummer };
})(window);
return window.Draw;
},
bear: function (window) {
/* Bear Minimum: how everything looks. Tiles, bears and the mole are ready-made pictures. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, B = A.R, lin = A.lin, both = A.both, INK = '#2b1a18';
  // The layers of the ground, from the grass down: light, middle, dark, the tunnel, what lies in the soil
  var LAYERS = [
    ['#d59a5c', '#b9763f', '#8a5230', '#3a2118', 'leaf'], ['#dd7f5f', '#bd5746', '#8a3a36', '#35191b', 'stone'], ['#7fc08c', '#4f9670', '#33694f', '#142c26', 'shroom'],
    ['#7fb6f0', '#4c82c9', '#335a9b', '#13203f', 'crystal'], ['#c08cf0', '#8d5dcb', '#613c99', '#231540', 'gem'], ['#ffb05c', '#e07a36', '#a64e22', '#3c1810', 'bone']
  ];
  function layer(n) { return LAYERS[n % LAYERS.length]; }

  function decor(c, kind, i, L) {
    var x = -24 + A.rnd(i * 3) * 48, y = -18 + A.rnd(i * 5 + 1) * 40, r = A.rnd(i * 7 + 2) * 6;
    c.save(); c.translate(x, y); c.rotate(r);
    if (kind === 'leaf') { P(c, 'M0 -11 Q12 -4 0 13 Q-12 -4 0 -11Z', i % 2 ? '#f0a03c' : '#d9552e'); P(c, 'M0 -8 V13', null, 'rgba(90,40,20,.45)', 2); }
    if (kind === 'stone') { P(c, 'M-12 6 Q-13 -7 -2 -9 Q11 -9 12 2 Q10 9 -2 9Z', '#e8b49c'); O(c, -3, -3, 5, 3, 'rgba(255,255,255,.4)'); }
    if (kind === 'shroom') { c.rotate(-r + 0.2); P(c, 'M-4 0 Q-5 12 -6 15 H6 Q5 12 4 0Z', '#fff2d9'); P(c, 'M-15 2 Q-12 -14 0 -14 Q12 -14 15 2 Q0 6 -15 2Z', '#ff7a6e'); D(c, -5, -6, 2.8, '#fff'); D(c, 6, -4, 2.2, '#fff'); }
    if (kind === 'crystal') { c.rotate(-r + 0.3); P(c, 'M-7 12 L-12 -2 L-6 -14 L0 -2 L0 12Z', '#d2ecff'); P(c, 'M0 12 L0 -2 L7 -10 L12 0 L8 12Z', '#9fd0ff'); }
    if (kind === 'gem') { P(c, 'M0 12 L-12 -3 L-6 -11 H6 L12 -3Z', '#ffb0ee'); P(c, 'M0 12 L-5 -3 L0 -11 L5 -3Z', '#ffe0fa'); }
    if (kind === 'bone') { P(c, 'M-9 0 H9', null, '#fff0d4', 6); both(function (s) { D(c, s * 11, -3.5, 4.4, '#fff0d4'); D(c, s * 11, 3.5, 4.4, '#fff0d4'); }); }
    c.restore();
  }
  // near: can be dug now (bright, with a lit edge); otherwise it lies in the dark.
  function soil(n, i, near, u) {
    return K.pic('soil' + n % 6 + '.' + i + near + Math.round(u), u, u, function (c) {
      var L = layer(n), e = u * 0.035, r = u * 0.2; c.save();
      B(c, e, e + u * 0.05, u - e * 2, u - e * 2 - u * 0.05, r, L[2]); K.box(c, e, e, u - e * 2, u - e * 2 - u * 0.09, r); c.fillStyle = lin(c, 0, u, L[0], L[1]); c.fill(); c.clip();
      c.translate(u / 2, u / 2); c.scale(u / 100, u / 100);
      for (var k = 0; k < 6; k++) O(c, -45 + A.rnd(i * 11 + k) * 90, -42 + A.rnd(i * 13 + k * 3) * 84, 3 + A.rnd(k + i) * 4, 2.6, k % 2 ? 'rgba(255,255,255,.2)' : 'rgba(40,10,10,.16)', A.rnd(k) * 3);
      if (i % 4 === 1) decor(c, L[4], i, L); if (i % 4 === 3) P(c, 'M-50 ' + (-20 + i * 3) + ' Q-10 ' + (-30 + i * 6) + ' 0 0 T50 ' + (10 + i), null, 'rgba(60,20,10,.18)', 5);
      P(c, 'M-34 -40 H20', null, 'rgba(255,255,255,.45)', 6); c.restore();
      if (!near) { K.box(c, e, e, u - e * 2, u - e * 2, r); c.fillStyle = 'rgba(30,14,24,.42)'; c.fill(); }
    });
  }
  var NUM = ['', '#8fe0ff', '#9be88a', '#ffd84d', '#ff9f52', '#ff6f6f', '#ff8ad8', '#d6a2ff', '#fff'];
  function digit(n, u) { return A.word(n, u * 0.56, NUM[n], 'rgba(15,6,10,.75)'); }

  // A bear from the front, drawn in 100 x 100. mood: 'zz' asleep, 'grr' awake and cross
  var FUR = [['#b27748', '#8f5a34', '#f0cfa4'], ['#8a5a44', '#6a4132', '#e8c3a0'], ['#d9a066', '#b87f48', '#fff0d2'], ['#7f7488', '#5f556a', '#e9dcea']];
  function head(c, look, mood) {
    var F = FUR[look % 4]; both(function (s) { D(c, s * 25, -23, 13, F[1]); D(c, s * 25, -22, 7, '#e9a08c'); });
    O(c, 0, 0, 36, 31, lin(c, -30, 32, F[0], F[0], F[1])); O(c, 0, 12, 18, 13, F[2]); O(c, 0, 5, 7.5, 5.4, INK); O(c, -2, 3.4, 2.4, 1.4, 'rgba(255,255,255,.6)');
    both(function (s) { O(c, s * 25, 9, 6, 4, 'rgba(255,110,110,.35)'); });
    if (mood === 'zz') { both(function (s) { P(c, 'M' + (s * 16 - 6) + ' -5 q6 6 12 0', null, INK, 3.4); }); P(c, 'M-5 15 Q0 19 5 15', null, INK, 3); }
    else { both(function (s) { D(c, s * 15, -6, 8, '#fff'); D(c, s * 13.5, -5, 4.2, INK); P(c, 'M' + s * 26 + ' -19 L' + s * 7 + ' -12', null, INK, 5); }); P(c, 'M-13 14 Q0 8 13 14 Q14 29 0 30 Q-14 29 -13 14Z', '#7c1f2c'); P(c, 'M-10 14 l4 6 l4 -7Z M10 14 l-4 6 l-4 -7Z', '#fff'); O(c, 0, 26, 7, 4, '#ff7a8e'); }
  }
  function cap(c, color) { P(c, 'M-26 -17 Q-18 -46 14 -47 Q36 -44 41 -22 Q30 -31 25 -17 Q0 -27 -26 -17Z', color); P(c, 'M-28 -15 Q0 -28 28 -15', null, '#fff', 9); D(c, 41, -19, 7, '#fff'); }
  var CLOTH = [['#ff7a8e', '#ffd0d8'], ['#5aa9f0', '#cfe8ff'], ['#7ac96b', '#e2f7cf'], ['#b98af0', '#ecdcff'], ['#ffb52e', '#fff0c2']];
  function blanketOn(c, i) { var q = CLOTH[i % 5]; c.save(); P(c, 'M-44 16 Q-22 9 0 14 Q22 19 44 13 V48 H-44Z', q[0]); c.beginPath(); c.moveTo(-44, 16); c.quadraticCurveTo(-22, 9, 0, 14); c.quadraticCurveTo(22, 19, 44, 13); c.lineTo(44, 48); c.lineTo(-44, 48); c.closePath(); c.clip(); for (var x = -40; x < 50; x += 20) for (var y = 24; y < 50; y += 14) D(c, x + (y % 28 ? 10 : 0), y, 4, q[1]); c.restore(); P(c, 'M-44 17 Q-22 10 0 15 Q22 20 44 14', null, q[1], 7); }
  function sleeper(i, u) { return A.unit('sleep' + i % 20, 100, 100, u, function (c) { K.box(c, -44, -44, 88, 88, 18); c.save(); c.clip(); c.fillStyle = 'rgba(255,220,160,.16)'; c.fillRect(-50, -50, 100, 100); c.save(); c.translate(0, -2); c.scale(0.94, 0.94); head(c, i, 'zz'); cap(c, CLOTH[i % 5][0]); c.restore(); blanketOn(c, i); c.restore(); }); }
  function angry(i, u) { return A.unit('grr' + i % 4, 120, 120, u * 1.2, function (c) { both(function (s) { O(c, s * 40, 26, 12, 13, FUR[i % 4][0], s * 0.4); P(c, 'M' + s * 34 + ' 16 l' + s * 1 + ' -7 M' + s * 41 + ' 14 l' + s * 2 + ' -7 M' + s * 48 + ' 18 l' + s * 4 + ' -5', null, '#fff', 3.4); }); head(c, i, 'grr'); }); }
  function zed(u) { return A.word('z', u * 0.4, '#fff', 'rgba(40,20,60,.6)'); }

  // The mole with its helmet lamp. pose 0/1: paws
  function mole(pose, u, look) {
    return A.unit('mole' + pose + (look || ''), 120, 130, u * 1.12, function (c) {
      O(c, 0, 48, 34, 7, 'rgba(0,0,0,.3)'); P(c, 'M-30 44 Q-38 -10 -22 -26 Q0 -40 22 -26 Q38 -10 30 44 Q0 54 -30 44Z', lin(c, -34, 50, '#6d6484', '#453d5c')); O(c, 0, 28, 19, 20, '#8f86a8');
      both(function (s) { var q = pose ? s * 6 : -s * 6; O(c, s * 31, 14 + q, 12, 10, '#ffb39c', s * 0.5); for (var i = -1; i < 2; i++) P(c, 'M' + (s * 36 + i * 5) + ' ' + (20 + q - Math.abs(i) * 2) + ' l' + s * 3 + ' 8', null, '#fff4e6', 4); O(c, s * 13, 48, 11, 5.5, '#ffb39c'); });
      both(function (s) { if (look === 'eek') { D(c, s * 11, -9, 7, '#fff'); D(c, s * 11, -9, 3, INK); } else { D(c, s * 11, -8, 4.6, INK); D(c, s * 11 - 1.4, -9.6, 1.6, '#fff'); } O(c, s * 20, 1, 5, 3.4, 'rgba(255,120,140,.45)'); });
      O(c, 0, 2, 10, 7.5, '#ff8f9c'); O(c, -3, -1, 3.4, 2, 'rgba(255,255,255,.75)'); if (look === 'eek') O(c, 0, 16, 5, 6, '#4a2030'); else P(c, 'M-6 12 Q0 18 6 12', null, INK, 3);
      P(c, 'M-26 -20 Q-26 -50 0 -51 Q26 -50 26 -20 Q0 -28 -26 -20Z', lin(c, -50, -18, '#ffe07a', '#f0a52a')); P(c, 'M-30 -18 Q0 -29 30 -18', null, '#cf7d14', 6); D(c, 0, -35, 10, '#8a5a34'); D(c, 0, -35, 7.5, '#fffbe0');
    });
  }
  function gem(u) { return A.unit('honey', 80, 80, u * 0.72, function (c) { P(c, 'M-22 -14 C-36 -2 -34 28 -18 30 H18 C34 28 36 -2 22 -14Z', lin(c, -14, 30, '#ffcf4a', '#e58a1a')); P(c, 'M-26 -4 Q-16 8 -10 -2 Q-3 14 4 0 Q12 10 18 -2 Q23 4 26 -5 L22 -16 H-22Z', '#fff0ae'); B(c, -24, -27, 48, 13, 5, '#9a5f38'); O(c, -19, 10, 3.4, 9, 'rgba(255,255,255,.6)', 0.15); }); }
  function fly(u) { return A.unit('jar', 80, 90, u * 0.78, function (c) { B(c, -22, -22, 44, 54, 13, 'rgba(255,240,150,.35)'); K.box(c, -22, -22, 44, 54, 13); c.strokeStyle = '#fff'; c.lineWidth = 4; c.stroke(); B(c, -20, -34, 40, 13, 5, '#c98d52'); [[-7, 2], [9, -7], [3, 17]].forEach(function (q) { D(c, q[0], q[1], 9, 'rgba(255,240,120,.5)'); D(c, q[0], q[1], 4.6, '#fff59a'); }); }); }
  function heart(size) { return A.unit('heart', 60, 56, size, function (c) { P(c, 'M0 22 C-36 -4 -20 -30 0 -11 C20 -30 36 -4 0 22Z', '#ff5a6e', '#fff', 4); }); }
  function claw(size) { return A.unit('claw', 80, 90, size, function (c) { c.rotate(0.5); P(c, 'M0 -34 V8', null, '#6d4030', 12); P(c, 'M0 -34 V8', null, '#c98d52', 7); P(c, 'M-11 -37 H11', null, '#6d4030', 12); P(c, 'M-11 -37 H11', null, '#e5b26a', 7); P(c, 'M-15 4 H15 V20 Q13 36 0 42 Q-13 36 -15 20Z', '#dfe7f2', '#4d5a70', 4); P(c, 'M0 10 V32', null, '#9fb0c4', 4); }); }
  function quilt(size) { return A.unit('quilt', 90, 80, size, function (c) { c.save(); c.rotate(-0.1); B(c, -34, -22, 68, 50, 9, '#c94b62'); B(c, -34, -26, 68, 50, 9, '#ff7a8e'); for (var i = 0; i < 8; i++) D(c, -25 + (i % 4) * 17, -2 + Math.floor(i / 4) * 15, 4, '#ffe3e8'); B(c, -34, -26, 68, 14, 7, '#fff'); c.restore(); }); }
  function lantern(size) { return A.unit('lantern', 76, 90, size, function (c) { D(c, 0, 4, 34, 'rgba(255,220,110,.35)'); P(c, 'M-12 -30 Q0 -44 12 -30', null, '#fff', 4); P(c, 'M-20 -18 L-10 -30 H10 L20 -18Z', '#5a3a2a', '#fff', 3); B(c, -17, -17, 34, 38, 6, '#ffe98f'); P(c, 'M0 18 Q-15 9 -1 -13 Q15 7 0 18Z', '#ff7a2e'); P(c, 'M0 17 Q-7 11 0 1 Q7 11 0 17Z', '#fff3b0'); B(c, -23, 19, 46, 12, 5, '#5a3a2a'); }); }

  // ---------- above the ground ----------
  function tree(c, x, y, k, a, b, d) { c.save(); c.translate(x, y); c.scale(k, k); P(c, 'M-7 4 Q-4 -30 -7 -60 H7 Q4 -30 9 4Z', '#6b4028'); P(c, 'M0 -30 L18 -52 M0 -40 L-16 -58', null, '#6b4028', 6); [[-24, -66, 23], [24, -66, 23], [0, -88, 32], [0, -62, 24]].forEach(function (q) { D(c, q[0], q[1] + 5, q[2], d); }); [[-24, -70, 21], [24, -70, 21], [0, -92, 30], [0, -66, 22]].forEach(function (q) { D(c, q[0], q[1], q[2], b); }); [[-28, -78, 10], [-9, -104, 13], [20, -78, 9]].forEach(function (q) { O(c, q[0], q[1], q[2], q[2] * 0.7, a, -0.5); }); c.restore(); }
  function hill(c, w, y, high, n, fill, h) { c.fillStyle = fill; c.beginPath(); c.moveTo(0, h); c.lineTo(0, y); for (var i = 0; i < n; i++) c.quadraticCurveTo(w * (i + 0.5) / n, y - high * (0.6 + A.rnd(i + n)), w * (i + 1) / n, y); c.lineTo(w, h); c.fill(); }
  // y: where the grass begins
  function above(c, w, h, y) {
    c.fillStyle = lin(c, 0, y, '#6fb7e8', '#ffd9a0', '#ff9f6b'); c.fillRect(0, 0, w, y + 4); var s = Math.min(w, 700); D(c, w * 0.5 + s * 0.3, y * 0.55, s * 0.13, 'rgba(255,245,200,.4)'); D(c, w * 0.5 + s * 0.3, y * 0.55, s * 0.085, '#fff3c4');
    hill(c, w, y - 34, 60, Math.ceil(w / 260), '#e39a7a', y); hill(c, w, y - 12, 44, Math.ceil(w / 190), '#c9704f', y);
    var n = Math.ceil(w / 74), C = [['#ffd36b', '#f5a03a', '#d07a24'], ['#ff9f6b', '#e8623c', '#b8432c'], ['#ffe27a', '#f0b83a', '#c98d1f'], ['#ff7a5c', '#cf4136', '#9c2c2c']];
    for (var i = 0; i < n; i++) { var q = C[i % 4]; tree(c, (i + 0.5 + (A.rnd(i) - 0.5) * 0.5) * w / n, y + 4, 0.62 + A.rnd(i + 9) * 0.4, q[0], q[1], q[2]); }
  }
  function grass(c, w, y, k) { c.fillStyle = '#7fae4a'; c.fillRect(0, y - 4 * k, w, 15 * k); c.fillStyle = '#5f8f3a'; for (var x = 0; x < w; x += 22 * k) { c.beginPath(); c.arc(x + 11 * k, y + 10 * k, 12 * k, 0, 3.15); c.fill(); } c.fillStyle = '#a3cf62'; c.fillRect(0, y - 4 * k, w, 5 * k); for (x = 4; x < w; x += 31 * k) { P(c, 'M' + x + ' ' + (y - 3 * k) + ' q-2 -8 -6 -11 M' + (x + 5) + ' ' + (y - 3 * k) + ' q1 -9 5 -13', null, '#a3cf62', 3 * k); } }
  // The soil beside the shaft on a wide screen, 2 rows high at a time.
  function wall(c, x, y, w, h, n, seed) { var L = layer(n); c.fillStyle = L[2]; c.fillRect(x, y, w, h + 1); c.fillStyle = 'rgba(20,6,16,.34)'; c.fillRect(x, y, w, h + 1); for (var i = 0; i < w * h / 5200; i++) { var a = x + A.rnd(seed * 9 + i) * w, b = y + A.rnd(seed * 5 + i * 3) * h; O(c, a, b, 5 + A.rnd(i) * 12, 4 + A.rnd(i + 4) * 6, i % 2 ? 'rgba(255,255,255,.06)' : 'rgba(20,0,10,.16)', A.rnd(i + 2) * 3); if (i % 5 === 0) { c.save(); c.globalAlpha = 0.55; c.translate(a, b); decor(c, L[4], i, L); c.restore(); } } }

  // The picture on the title: a cut through the ground with bears asleep in their dens.
  function den(c, x, y, k, i, flip) {
    c.save(); c.translate(x, y); c.scale(k, k); O(c, 0, 4, 92, 60, 'rgba(20,6,10,.35)'); O(c, 0, 0, 90, 58, '#3a2118'); O(c, 0, 8, 84, 48, '#4d2c1f'); var F = FUR[i % 4]; if (flip) c.scale(-1, 1);
    O(c, 0, 46, 74, 10, '#c98d52'); for (var j = 0; j < 12; j++) P(c, 'M' + (-66 + j * 12) + ' 48 l' + (j % 2 ? 9 : -7) + ' -9', null, '#e5b26a', 4);
    P(c, 'M-62 44 Q-70 -16 -14 -22 Q50 -24 62 20 Q68 40 58 46Z', lin(c, -24, 46, F[0], F[1])); c.save(); c.translate(-6, 0); P(c, 'M-56 46 Q-62 -8 -20 -20 Q30 -28 34 46Z', CLOTH[i % 5][0]); for (j = 0; j < 9; j++) D(c, -40 + (j % 3) * 24 + (j > 2 && j < 6 ? 10 : 0), -2 + Math.floor(j / 3) * 17, 4.6, CLOTH[i % 5][1]); P(c, 'M-22 -20 Q30 -28 34 46', null, CLOTH[i % 5][1], 8); c.restore();
    c.translate(48, 20); c.rotate(0.12); c.scale(0.86, 0.86); head(c, i, 'zz'); cap(c, CLOTH[(i + 1) % 5][0]); c.restore();
  }
  function cover(c, w, h) {
    var y = h * 0.36, i, n = 5, k = Math.min(1.25, w / 430, h / 720), cx = w / 2; above(c, w, h, y);
    for (i = 0; i < n; i++) { var L = layer(i), a = y + (h - y) * i / n; c.fillStyle = L[1]; c.fillRect(0, a, w, h); if (i) { c.beginPath(); c.moveTo(0, a); for (var x = 0; x < w; x += 60) c.quadraticCurveTo(x + 30, a + (x / 60 % 2 ? 16 : -16), x + 60, a); c.lineTo(w, a + 40); c.lineTo(0, a + 40); c.fill(); } for (x = 0; x < w / 34; x++) { c.save(); c.translate(A.rnd(x + i * 40) * w, a + 14 + A.rnd(x * 3 + i) * (h - y) / n); O(c, 0, 0, 4 + A.rnd(x) * 7, 3 + A.rnd(x + 2) * 4, x % 2 ? 'rgba(255,255,255,.16)' : 'rgba(30,5,10,.17)'); if (x % 4 === 0) { c.scale(0.9, 0.9); decor(c, L[4], x, L); } c.restore(); } }
    grass(c, w, y, 1.2);
    // the mole's tunnel between the dens
    c.lineCap = c.lineJoin = 'round'; [['rgba(20,6,10,.3)', 50], ['#3a2118', 42]].forEach(function (s) { P(c, 'M' + (cx - 4 * k) + ' ' + y + ' V' + (y + 66 * k) + ' Q' + (cx - 4 * k) + ' ' + (y + 108 * k) + ' ' + (cx - 20 * k) + ' ' + (y + 150 * k) + ' T' + (cx + 8 * k) + ' ' + (y + 250 * k), null, s[0], s[1] * k); });
    den(c, cx - 118 * k, y + 92 * k, k, 0, true); den(c, cx + 118 * k, y + 128 * k, k, 1); den(c, cx - 112 * k, y + 226 * k, k * 0.95, 2, true); den(c, cx + 122 * k, y + 258 * k, k * 0.95, 3);
    if (w > 760) { den(c, cx - 350 * k, y + 170 * k, k, 3); den(c, cx + 355 * k, y + 190 * k, k, 2, true); } if (w > 1150) { den(c, cx - 540 * k, y + 80 * k, k * 0.9, 1); den(c, cx + 545 * k, y + 90 * k, k * 0.9, 0, true); }
    return { x: cx - 4 * k, y: y, k: k, zz: [[cx - 160 * k, y + 60 * k], [cx + 165 * k, y + 96 * k], [cx - 150 * k, y + 196 * k], [cx + 168 * k, y + 226 * k]] };
  }

  root.Draw = { LAYERS: LAYERS, layer: layer, soil: soil, digit: digit, sleeper: sleeper, angry: angry, zed: zed, mole: mole, gem: gem, fly: fly, heart: heart, claw: claw, quilt: quilt, lantern: lantern, above: above, grass: grass, wall: wall, cover: cover, den: den };
})(window);
return window.Draw;
},
crumbs: function (window) {
/* Crumbs After Dark: the rules, no DOM. A mouse runs through a museum café at night, W x H tiles, after crumbs and slices of cake.
 * When all the slices of a room are eaten the way out opens. Guards see along the corridors while the lamps are on. In the
 * dark they only see what their torch shines on, and everything the mouse eats counts double, but the fuse does not last long.
 * Every room comes from the seed and its number, so a daily is the same night for everyone. */
(function (root) {
  'use strict';
  var W = 9, H = 11, STEP = 1 / 60, LIVES = 3, DARK = 7, CHARGE = 15, SHEET = 6.5, TORCH = 3, DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  // speed: tiles a second in room 1; nose: follows the smell of cake, also in the dark
  var GUARDS = [{ id: 'dog', speed: 2.9 }, { id: 'wolf', speed: 3.25 }, { id: 'hound', speed: 2.6, nose: true }];
  function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function at(x, y) { return x + y * W; }
  function inside(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }

  // ---------- the room ----------
  // A thing on show stands on every other tile; some are joined to longer walls. No dead ends, everything can be reached.
  function wallsFrom(r, links) {
    var wall = [], x, y, i; for (i = 0; i < W * H; i++) wall.push(false);
    for (y = 1; y < H; y += 2) for (x = 1; x < W; x += 2) wall[at(x, y)] = true;
    for (var k = 0, done = 0; k < 90 && done < links; k++) {
      var side = r() < 0.5; x = side ? 2 : 1 + 2 * Math.floor(r() * 2); y = side ? 1 + 2 * Math.floor(r() * 5) : 2 + 2 * Math.floor(r() * 4);
      if (side && r() < 0.35) x = 4;
      if (wall[at(x, y)]) continue;
      wall[at(x, y)] = wall[at(W - 1 - x, y)] = true;
      if (fine(wall)) done++; else wall[at(x, y)] = wall[at(W - 1 - x, y)] = false;
    }
    return wall;
  }
  function ways(wall, x, y) { var n = []; for (var d = 0; d < 4; d++) if (inside(x + DX[d], y + DY[d]) && !wall[at(x + DX[d], y + DY[d])]) n.push(d); return n; }
  function fine(wall) {
    var open = 0, x, y; for (y = 0; y < H; y++) for (x = 0; x < W; x++) if (!wall[at(x, y)]) { open++; if (ways(wall, x, y).length < 2) return false; }
    return field(wall, 0, 0).filter(function (v) { return v < 999; }).length === open;
  }
  // How far every tile is from one tile, walking.
  function field(wall, x, y) {
    var f = [], q = [[x, y]], i; for (i = 0; i < W * H; i++) f.push(999); f[at(x, y)] = 0;
    for (i = 0; i < q.length; i++) for (var d = 0; d < 4; d++) { var a = q[i][0] + DX[d], b = q[i][1] + DY[d]; if (!inside(a, b) || wall[at(a, b)] || f[at(a, b)] < 999) continue; f[at(a, b)] = f[at(q[i][0], q[i][1])] + 1; q.push([a, b]); }
    return f;
  }
  function crew(n) { return n === 1 ? [0] : n === 2 ? [0, 1] : n < 5 ? [0, 1, 2] : n < 9 ? [0, 1, 2, 1] : [0, 1, 2, 1, 2]; }

  function newGame(seed) { var g = { seed: seed, t: 0, room: 0, lives: LIVES, score: 0, fuse: 1, dark: false, ate: 0, inDark: 0, booed: 0, swept: 0, spotted: 0, events: [], over: false }; enter(g); return g; }
  function enter(g) {
    var n = ++g.room, r = rng((g.seed ^ Math.imul(n, 0x9E3779B1)) >>> 0), spots = [], i, c;
    g.r = r; g.wall = wallsFrom(r, 5 + Math.floor(r() * 4)); g.up = n % 2 === 1; g.food = []; g.cakes = 0; g.crumbs = 0; g.sheet = null; g.boo = 0; g.chain = 0; g.since = 0; g.exit = false; g.mode = 'ready'; g.pause = 1.1; g.trail = []; g.smell = null;
    g.door = { x: 4, y: g.up ? -1 : H }; g.start = { x: 4, y: g.up ? H - 1 : 0 };
    var far = field(g.wall, g.start.x, g.start.y), want = Math.min(8, 4 + Math.floor((n - 1) / 2));
    for (i = 0; i < W * H; i++) { g.food.push(g.wall[i] ? 0 : 1); if (!g.wall[i] && far[i] > 3) spots.push(i); }
    while (g.cakes < want && spots.length) {
      var best = -1, top = -1; for (i = 0; i < 7; i++) { c = spots[Math.floor(r() * spots.length)]; var near = 99; g.food.forEach(function (f, k) { if (f === 2) near = Math.min(near, Math.abs(k % W - c % W) + Math.abs(Math.floor(k / W) - Math.floor(c / W))); }); if (near > top) { top = near; best = c; } }
      g.food[best] = 2; g.cakes++; spots.splice(spots.indexOf(best), 1);
    }
    if (n > 1) { c = spots[Math.floor(r() * spots.length)]; g.food[c] = 3; }
    g.food[at(g.start.x, g.start.y)] = 0; g.crumbs = g.food.filter(function (f) { return f === 1; }).length; g.all = g.cakes;
    place(g); g.events.push({ type: 'room', n: n });
  }
  function place(g) {
    var y = g.up ? 0 : H - 1, spots = [[4, y], [0, y], [8, y], [0, 5], [8, 5]];
    g.mouse = { x: g.start.x, y: g.start.y, nx: g.start.x, ny: g.start.y, p: 0, dir: g.up ? 0 : 2, go: false }; g.want = -1;
    g.guards = crew(g.room).map(function (k, i) { var s = spots[i]; return { k: k, x: s[0], y: s[1], nx: s[0], ny: s[1], p: 0, dir: g.up ? 2 : 0, state: 'walk', goal: null, look: 0, wait: 0.4 + i * 0.7, faint: 0 }; });
    g.dark = false; g.boo = 0;
  }
  function worth(g) { return (4 + g.room) * (g.dark ? 2 : 1); }      // points for a crumb
  function pace(g) { return 4.5 + Math.min(0.5, g.room * 0.03); }

  // ---------- the mouse ----------
  function turn(g, d) { g.want = d; }
  function lights(g) {
    if (g.over || g.mode !== 'run') return false;
    if (g.dark) { g.dark = false; g.events.push({ type: 'light' }); return true; }
    if (g.fuse < 0.25) { g.events.push({ type: 'nofuse' }); return false; }
    g.dark = true; g.events.push({ type: 'dark' }); return true;
  }
  function open(g, x, y) { return (inside(x, y) && !g.wall[at(x, y)]) || (g.exit && x === g.door.x && y === g.door.y); }
  function run(g, dt) {
    var m = g.mouse, back = (m.dir + 2) % 4;
    if (m.go && g.want === back && m.p < 1) { var x = m.x, y = m.y; m.x = m.nx; m.y = m.ny; m.nx = x; m.ny = y; m.p = 1 - m.p; m.dir = back; g.want = -1; }
    m.p += m.go ? dt * pace(g) : 0;
    if (m.go && m.p < 1) return;
    if (m.go) { m.x = m.nx; m.y = m.ny; m.p -= 1; eat(g); if (g.mode !== 'run') return; }
    if (g.want >= 0 && open(g, m.x + DX[g.want], m.y + DY[g.want])) { m.dir = g.want; g.want = -1; m.go = true; }
    else if (!m.go || !open(g, m.x + DX[m.dir], m.y + DY[m.dir])) { m.go = false; m.p = 0; m.nx = m.x; m.ny = m.y; return; }
    m.nx = m.x + DX[m.dir]; m.ny = m.y + DY[m.dir];
  }
  function eat(g) {
    var m = g.mouse, k = at(m.x, m.y), f, pts; g.trail.push([m.x, m.y]); if (g.trail.length > 9) g.trail.shift();
    if (m.x === g.door.x && m.y === g.door.y) { leave(g); return; }
    f = g.food[k]; if (!f) return;
    g.food[k] = 0;
    if (f === 1) { pts = worth(g); g.crumbs--; g.events.push({ type: 'crumb', x: m.x, y: m.y, points: pts, dark: g.dark }); }
    if (f === 2) { g.cakes--; pts = worth(g) * 10; g.ate++; if (g.dark) g.inDark++; g.fuse = Math.min(1, g.fuse + 0.15); g.events.push({ type: 'cake', x: m.x, y: m.y, points: pts, dark: g.dark, left: g.cakes }); if (!g.cakes) { g.exit = true; g.events.push({ type: 'exit', x: g.door.x, y: g.door.y }); } }
    if (f === 3) { pts = worth(g) * 5; g.boo = SHEET; g.chain = 0; g.events.push({ type: 'sheet', x: m.x, y: m.y, points: pts }); g.guards.forEach(function (o) { o.goal = null; }); }
    g.score += pts;
    if (!g.crumbs && f === 1) { pts = (4 + g.room) * 45; g.score += pts; g.swept++; g.events.push({ type: 'swept', points: pts }); }
  }
  function leave(g) {
    var pts = (4 + g.room) * 15; g.score += pts; g.mode = 'out'; g.pause = 1; g.dark = false; g.boo = 0; g.events.push({ type: 'out', points: pts, n: g.room });
    if (g.room % 4 === 0 && g.lives < LIVES) { g.lives++; g.events.push({ type: 'life' }); }
  }

  // ---------- the guards ----------
  function clear(g, ax, ay, bx, by) {      // nothing in the way along a row or a column
    if (ax !== bx && ay !== by) return false;
    var dx = Math.sign(bx - ax), dy = Math.sign(by - ay); while (ax !== bx || ay !== by) { ax += dx; ay += dy; if (!inside(ax, ay) || g.wall[at(ax, ay)]) return false; } return true;
  }
  function sees(g, o) {
    var m = g.mouse, mx = m.p > 0.5 ? m.nx : m.x, my = m.p > 0.5 ? m.ny : m.y, dx = mx - o.x, dy = my - o.y, far = Math.abs(dx) + Math.abs(dy);
    if (!inside(mx, my) || !clear(g, o.x, o.y, mx, my)) return false;
    var ahead = dx * DX[o.dir] + dy * DY[o.dir];
    return g.dark ? far <= 1 || (ahead > 0 && far <= TORCH) : ahead >= 0 ? far <= 8 : far <= 2;
  }
  function speed(g, o) {
    var v = Math.min(4.7, GUARDS[o.k].speed + g.room * 0.11 + Math.max(0, g.since - 40) * 0.012); if (g.boo > 0) return v * 0.6;
    return o.state === 'chase' ? v * 1.08 : g.dark ? v * 0.62 : v * 0.8;
  }
  function think(g, o, i) {
    var m = g.mouse, seen = g.boo <= 0 && sees(g, o), f, d, best = -1, low = 1e9, ways4 = ways(g.wall, o.x, o.y), back = (o.dir + 2) % 4;
    if (seen) { if (o.state !== 'chase') { g.spotted++; g.events.push({ type: 'spot', i: i, x: o.x, y: o.y }); } o.state = 'chase'; o.goal = [Math.max(0, Math.min(W - 1, m.nx)), Math.max(0, Math.min(H - 1, m.ny))]; }
    else if (o.state === 'chase' && (!o.goal || (o.goal[0] === o.x && o.goal[1] === o.y))) { o.state = 'walk'; o.goal = null; o.wait = 0.9; o.look = 1; g.events.push({ type: 'lost', i: i, x: o.x, y: o.y }); return; }
    if (g.boo > 0) {      // runs from the ghost
      f = field(g.wall, m.x < 0 ? 0 : m.x, Math.max(0, Math.min(H - 1, m.y))); ways4.forEach(function (d) { var v = -f[at(o.x + DX[d], o.y + DY[d])] + (d === back ? 0.5 : 0) + g.r() * 0.6; if (v < low) { low = v; best = d; } }); o.state = 'walk'; o.goal = null; go(o, best); return;
    }
    if (o.state !== 'chase' && GUARDS[o.k].nose && g.trail.length > 4) o.goal = g.trail[Math.max(0, g.trail.length - 8)];
    if (!o.goal || (o.goal[0] === o.x && o.goal[1] === o.y)) {      // somewhere new to look, often near a slice of cake
      var cake = []; g.food.forEach(function (v, k) { if (v === 2) cake.push(k); }); var k = cake.length && g.r() < 0.55 ? cake[Math.floor(g.r() * cake.length)] : -1;
      while (k < 0 || g.wall[k]) k = Math.floor(g.r() * W * H); o.goal = [k % W, Math.floor(k / W)];
    }
    f = field(g.wall, o.goal[0], o.goal[1]);
    ways4.forEach(function (d) { var v = f[at(o.x + DX[d], o.y + DY[d])] + (d === back && o.state !== 'chase' ? 3 : 0); g.guards.forEach(function (q) { if (q !== o && q.nx === o.x + DX[d] && q.ny === o.y + DY[d]) v += 2.5; }); if (v < low) { low = v; best = d; } });
    go(o, best);
  }
  function go(o, d) { if (d < 0) return; o.dir = d; o.nx = o.x + DX[d]; o.ny = o.y + DY[d]; }
  function guards(g, dt) {
    g.guards.forEach(function (o, i) {
      if (o.faint > 0) { o.faint -= dt; return; }
      if (o.wait > 0) { o.wait -= dt; if (o.look && g.boo <= 0) { var turnTo = (o.dir + (o.wait > 0.45 ? 1 : 3)) % 4, was = o.dir; o.dir = turnTo; if (sees(g, o)) { o.wait = 0; } else o.dir = was; } if (o.wait > 0) return; o.look = 0; think(g, o, i); return; }
      if (o.nx === o.x && o.ny === o.y) { think(g, o, i); return; }
      o.p += dt * speed(g, o); if (o.p < 1) return;
      o.p -= 1; o.x = o.nx; o.y = o.ny; think(g, o, i); if (o.nx === o.x && o.ny === o.y) o.p = 0;
    });
  }
  function pos(o) { return { x: o.x + (o.nx - o.x) * o.p, y: o.y + (o.ny - o.y) * o.p }; }
  function meet(g) {
    var m = pos(g.mouse); if (g.mode !== 'run') return;
    for (var i = 0; i < g.guards.length; i++) {
      var o = g.guards[i], q = pos(o); if (o.faint > 0 || Math.abs(q.x - m.x) + Math.abs(q.y - m.y) > 0.62) continue;
      if (g.boo > 0) { g.chain++; g.booed++; var pts = (4 + g.room) * 10 * Math.pow(2, g.chain - 1); g.score += pts; o.faint = 4.5; o.state = 'walk'; o.goal = null; g.events.push({ type: 'boo', x: q.x, y: q.y, points: pts }); continue; }
      g.lives--; g.events.push({ type: 'caught', x: m.x, y: m.y }); g.dark = false; if (g.lives <= 0) { g.over = true; g.mode = 'over'; g.events.push({ type: 'over' }); } else { g.mode = 'caught'; g.pause = 1.3; } return;
    }
  }
  function step(g, dt) {
    if (g.over) return;
    g.t += dt;
    if (g.mode !== 'run') { g.pause -= dt; if (g.pause > 0) return; if (g.mode === 'out') enter(g); else if (g.mode === 'caught') { place(g); g.trail = []; g.fuse = Math.max(g.fuse, 0.6); g.mode = 'ready'; g.pause = 0.8; } else g.mode = 'run'; return; }
    g.since += dt; g.boo = Math.max(0, g.boo - dt);
    if (g.dark) { g.fuse -= dt / DARK; if (g.fuse <= 0) { g.fuse = 0; g.dark = false; g.events.push({ type: 'light', out: true }); } } else g.fuse = Math.min(1, g.fuse + dt / CHARGE);
    run(g, dt); if (g.mode === 'run') guards(g, dt); meet(g);
  }

  // ---------- a player for the balance and the tests ----------
  // care: how well it keeps away from the guards (0..1); night: uses the lamps; all: takes every crumb before it leaves
  function bot(g, r, care, night, all) {
    var m = g.mouse, d, best = -1, low = 1e9; if (g.mode !== 'run' || (m.go && m.p < 0.5) || g.saw === g.trail.length + g.t * 0 + m.nx * 100 + m.ny * 1e4) return;
    g.saw = g.trail.length + m.nx * 100 + m.ny * 1e4; var x = m.go ? m.nx : m.x, y = m.go ? m.ny : m.y; if (!inside(x, y)) return;
    var fear = [], hunted = false; g.guards.forEach(function (o) { if (o.faint > 0) return; if (o.state === 'chase') hunted = true; fear.push(field(g.wall, o.nx, o.ny)); });
    if (night && !g.dark && g.fuse > 0.6 && (hunted || g.cakes) && r() < 0.5) lights(g); if (g.dark && !night) lights(g);
    var goal = [], i; for (i = 0; i < W * H; i++) if (g.food[i] === 2 || (g.food[i] === 3) || ((all || !g.cakes) && all && g.food[i] === 1)) goal.push(i);
    var out = g.exit && !(all && g.crumbs), f = out ? field(g.wall, g.door.x, g.up ? 0 : H - 1) : null;
    if (!f) { f = []; for (i = 0; i < W * H; i++) f.push(999); goal.forEach(function (k) { var q = field(g.wall, k % W, Math.floor(k / W)); for (var j = 0; j < q.length; j++) f[j] = Math.min(f[j], q[j]); }); }
    if (out && x === g.door.x && y === (g.up ? 0 : H - 1)) { turn(g, g.up ? 0 : 2); return; }
    for (d = 0; d < 4; d++) { var a = x + DX[d], b = y + DY[d]; if (!inside(a, b) || g.wall[at(a, b)]) continue; var v = f[at(a, b)] + r() * 0.3; if (g.boo <= 0.8) fear.forEach(function (q) { var k = q[at(a, b)]; if (k < 4 && r() < care) v += (5 - k) * 9; }); if (v < low) { low = v; best = d; } }
    if (best >= 0) turn(g, best);
  }

  root.Rules = { W: W, H: H, STEP: STEP, LIVES: LIVES, DARK: DARK, TORCH: TORCH, SHEET: SHEET, GUARDS: GUARDS, DX: DX, DY: DY, at: at, inside: inside, rng: rng, fine: fine, field: field, ways: ways, newGame: newGame, enter: enter, step: step, turn: turn, lights: lights, sees: sees, pos: pos, worth: worth, bot: bot };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.Rules;
})(typeof window !== 'undefined' ? window : globalThis);
/* Crumbs After Dark: how everything looks. The room is painted once, everybody in it is a ready-made picture. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, R = root.Rules, P = A.P, D = A.D, O = A.O, B = A.R, lin = A.lin, both = A.both, INK = '#241d3a', GOLD = '#f2c14e';
  var HEADS = ['🐶', '🐺', '🐕'], COATS = [['#3f5bb5', '#2c4189'], ['#8a4fb0', '#643585'], ['#2f8f7c', '#1f6659']];
  function ready(then) { var left = HEADS.length; HEADS.forEach(function (k) { var i = root.Animals.img(k); function ok() { if (!--left) then(); } if (i.complete && i.naturalWidth) ok(); else { i.addEventListener('load', ok); i.addEventListener('error', ok); } }); }

  // ---------- who runs about ----------
  // look: '' or 'eek' or 'ghost'; step 0/1
  function mouse(step, u, look) {
    return A.unit('mouse' + step + look, 130, 130, u * 1.28, function (c) {
      var q = step ? 5 : -5; O(c, 0, 50, 30, 7, 'rgba(20,10,40,.3)');
      if (look === 'ghost') {
        P(c, 'M-32 48 Q-36 -44 0 -48 Q36 -44 32 48 Q24 38 16 48 Q8 56 0 47 Q-8 40 -16 48 Q-24 56 -32 48Z', lin(c, -48, 52, '#fff', '#eef2ff', '#c4cef5')); both(function (s) { D(c, s * 26, -40, 15, '#eef2ff'); D(c, s * 26, -40, 8, '#d3dbf8'); O(c, s * 12, -14, 6.5, 9, INK); D(c, s * 12 - 2, -18, 2.4, '#fff'); O(c, s * 21, 0, 5, 3.5, 'rgba(255,130,160,.5)'); P(c, 'M' + s * 28 + ' 10 Q' + s * 44 + ' ' + (4 + q) + ' ' + s * 47 + ' ' + (-6 + q) + ' Q' + s * 44 + ' 24 ' + s * 30 + ' 28Z', '#eef2ff'); }); O(c, 0, 4, 6, 8, INK); return;
      }
      P(c, 'M18 40 Q48 44 46 18 Q45 4 56 2', null, '#f29bb0', 5);
      both(function (s) { O(c, s * 11, 48 - (s * q > 0 ? 3 : 0), 10, 5.5, '#f29bb0'); });
      P(c, 'M-22 44 Q-28 10 -14 2 H14 Q28 10 22 44 Q0 52 -22 44Z', '#fff'); c.save(); c.beginPath(); c.moveTo(-22, 44); c.quadraticCurveTo(-28, 10, -14, 2); c.lineTo(14, 2); c.quadraticCurveTo(28, 10, 22, 44); c.quadraticCurveTo(0, 52, -22, 44); c.clip(); for (var y = 8; y < 52; y += 13) B(c, -30, y, 60, 6, 0, '#e2475f'); c.restore();
      both(function (s) { P(c, 'M' + s * 18 + ' 12 Q' + s * 32 + ' ' + (18 + q * s) + ' ' + s * 30 + ' ' + (28 + q * s), null, '#fff', 9); D(c, s * 30, 30 + q * s, 5.6, '#f7c3b4'); });
      both(function (s) { D(c, s * 29, -36, 20, '#a99bb0'); D(c, s * 29, -35, 13, '#ffb3c6'); });
      O(c, 0, -12, 32, 26, lin(c, -38, 14, '#cfc3d4', '#a99bb0')); O(c, 0, 0, 20, 12, '#f4ecf4');
      P(c, 'M-33 -19 Q-18 -29 0 -21 Q18 -29 33 -19 Q32 -5 16 -6 Q6 -7 0 -13 Q-6 -7 -16 -6 Q-32 -5 -33 -19Z', INK); both(function (s) { var big = look === 'eek' ? 7.5 : 6; D(c, s * 14, -15, big, '#fff'); D(c, s * 13.4, -14.6, look === 'eek' ? 2.8 : 3.6, INK); });
      O(c, 0, -2, 5.5, 4.4, '#ff6f91'); if (look === 'eek') O(c, 0, 8, 5, 5.5, '#7c2342'); else P(c, 'M-6 4 Q0 11 6 4', null, INK, 2.8); both(function (s) { P(c, 'M' + s * 17 + ' 0 L' + s * 38 + ' -4 M' + s * 17 + ' 4 L' + s * 37 + ' 7', null, 'rgba(36,29,58,.5)', 1.8); });
    });
  }
  // A guard. mood: '' walks, 'run' has seen the mouse, 'boo' is scared, 'out' has fainted
  function guard(k, step, u, mood) {
    return A.unit('guard' + k + step + mood, 130, 150, u * 1.34, function (c) {
      var C = COATS[k], q = step ? 5 : -5, i = root.Animals.img(HEADS[k]); if (mood === 'out') { c.translate(0, 14); c.rotate(-1.45); c.translate(-6, 0); }
      else O(c, 0, 58, 34, 8, 'rgba(20,10,40,.32)');
      both(function (s) { P(c, 'M' + s * 10 + ' 36 L' + s * 11 + ' ' + (54 - (s * q > 0 ? 5 : 0)), null, C[1], 14); O(c, s * 13, 57 - (s * q > 0 ? 5 : 0), 11, 6, INK); });
      P(c, 'M-26 44 Q-32 8 -18 -2 H18 Q32 8 26 44 Q0 52 -26 44Z', lin(c, 0, 48, C[0], C[1])); B(c, -27, 30, 54, 8, 2, INK); B(c, -7, 28, 14, 12, 3, GOLD); P(c, 'M0 0 V28', null, 'rgba(255,255,255,.3)', 2); D(c, 6, 10, 2.4, GOLD); D(c, 6, 20, 2.4, GOLD); P(c, 'M-17 8 l4 3 l5 -1 l-2 5 l2 5 l-5 -1 l-4 3 l-1 -5 l-4 -3 l5 -2Z', GOLD);
      both(function (s) { var up = mood === 'boo' ? -26 : mood === 'run' ? -6 + s * q : s * q; P(c, 'M' + s * 21 + ' 8 Q' + s * 37 + ' 12 ' + s * 37 + ' ' + (24 + up), null, C[1], 12); D(c, s * 37, 26 + up, 6.5, '#fff'); });
      if (i.complete && i.naturalWidth) c.drawImage(i, -37, -69, 74, 81.4); else D(c, 0, -28, 30, '#c98d52');
      if (mood === 'boo') both(function (s) { D(c, s * 13, -31, 9, '#fff'); D(c, s * 13, -31, 3, INK); }); if (mood === 'out') both(function (s) { D(c, s * 13, -31, 9, '#fff'); P(c, 'M' + (s * 13 - 5) + ' -36 l10 10 m0 -10 l-10 10', null, INK, 3); }); if (mood === 'run') both(function (s) { P(c, 'M' + s * 26 + ' -46 L' + s * 7 + ' -38', null, INK, 5); });
      P(c, 'M-31 -50 Q-38 -72 0 -75 Q38 -72 31 -50 Q0 -60 -31 -50Z', C[0]); P(c, 'M-31 -50 Q0 -61 31 -50 L29 -43 Q0 -53 -29 -43Z', INK); P(c, 'M-22 -46 Q0 -54 22 -46 Q14 -37 0 -38 Q-14 -37 -22 -46Z', '#120e22'); D(c, 0, -62, 6.5, GOLD); D(c, 0, -62, 3, '#fff3c4');
    });
  }
  function cake(i, u) {
    return A.unit('cake' + i % 4, 100, 100, u * 1.0, function (c) {
      var S = [['#ff9ec4', '#ffe1ec', '#ff6f9f'], ['#8a5236', '#f7dcc0', '#5f3422'], ['#ffe27a', '#fff6d6', '#f0b52e'], ['#8fdcc0', '#eafff6', '#4fb596']][i % 4];
      O(c, 0, 32, 42, 11, 'rgba(20,10,40,.22)'); O(c, 0, 28, 42, 12, '#fff'); O(c, 0, 27, 34, 8, '#dfe7f5');
      P(c, 'M-32 0 L26 -12 L32 24 L-28 26Z', S[1]); P(c, 'M-31 9 L28 0 L29.5 8 L-30 16Z', S[2]); P(c, 'M-33 2 Q-14 -28 24 -30 Q34 -22 28 -8 Q22 -2 16 -7 Q8 4 0 -4 Q-8 8 -15 0 Q-24 10 -33 2Z', S[0]); P(c, 'M-20 -8 Q-4 -22 16 -23', null, 'rgba(255,255,255,.6)', 4);
      D(c, 8, -32, 9, '#e2334f'); D(c, 5, -35, 2.8, '#fff'); P(c, 'M9 -40 Q12 -48 20 -48', null, '#4f9e3f', 3);
    });
  }
  function crumb(i, u) { return A.unit('crumb' + i % 3, 40, 40, u * 1.3, function (c) { P(c, ['M-7 2 Q-6 -7 2 -6 Q9 -4 6 4 Q0 9 -7 2Z', 'M-6 -3 Q0 -9 6 -3 Q8 5 0 6 Q-8 6 -6 -3Z', 'M-5 5 Q-9 -4 0 -6 Q8 -5 7 2 Q3 8 -5 5Z'][i % 3], '#c4793a', '#7d4520', 2.4); D(c, -1, -2, 2, '#f4c78e'); }); }
  function sheet(u) { return A.unit('sheet', 100, 100, u * 0.98, function (c) { O(c, 0, 32, 36, 9, 'rgba(20,10,40,.25)'); P(c, 'M-34 30 Q-30 -4 -10 -10 Q4 -30 20 -8 Q34 0 36 30 Q0 40 -34 30Z', lin(c, -20, 34, '#fff', '#cdd6f7')); P(c, 'M-14 -4 Q-20 14 -16 30 M8 -12 Q12 10 8 32 M22 0 Q28 14 26 28', null, 'rgba(110,125,190,.4)', 3); O(c, -5, 7, 4, 6, INK); O(c, 9, 7, 4, 6, INK); }); }
  function icon(name, size) { return name === 'mouse' ? mouse(0, size, '') : A.unit('bulb', 80, 90, size, function (c) { P(c, 'M-11 18 Q-11 8 -18 0 Q-28 -14 -18 -28 Q0 -44 18 -28 Q28 -14 18 0 Q11 8 11 18Z', name === 'on' ? '#fff6cf' : '#39406e', '#3b2508', 4); B(c, -11, 19, 22, 14, 4, '#8a94a8'); P(c, 'M-11 26 H11', null, '#3b2508', 2.5); P(c, 'M-7 -8 L0 2 L7 -8 M0 2 V16', null, name === 'on' ? '#e59a12' : '#7f8ac0', 3.4); }); }

  // ---------- what stands on show, base at 0, 40 in a box of 100 x 130 ----------
  var SHOW = [
    function (c) { P(c, 'M-14 38 Q-34 12 -14 -12 Q-8 -20 -12 -34 H12 Q8 -20 14 -12 Q34 12 14 38Z', lin(c, -34, 38, '#6fb2f2', '#3a6fc4')); P(c, 'M-24 6 Q-12 -4 0 6 T24 6', null, '#fff', 4); P(c, 'M-22 17 Q-11 8 0 17 T22 17', null, '#ffe27a', 4); B(c, -15, -40, 30, 8, 4, '#8fc8ff'); },
    function (c) { B(c, -16, 24, 32, 14, 3, '#c9cfdd'); P(c, 'M-20 26 Q-22 8 -8 4 H8 Q22 8 20 26Z', '#f0f2f8'); D(c, 0, -14, 19, '#fff'); both(function (s) { D(c, s * 18, -30, 11, '#f0f2f8'); D(c, s * 18, -30, 6, '#d5dae8'); P(c, 'M' + (s * 8 - 4) + ' -15 q4 4 8 0', null, '#a5adc4', 2.6); }); P(c, 'M-6 -5 Q0 0 6 -5', null, '#a5adc4', 2.6); both(function (s) { P(c, 'M' + s * 19 + ' -12 Q' + s * 16 + ' -34 0 -36', null, '#8fd18a', 5); }); },
    function (c) { P(c, 'M-34 8 Q-36 -20 -8 -26 Q18 -30 24 -12 L38 2 Q40 14 26 14 L10 12 L6 20 H-22 Q-34 20 -34 8Z', '#fff3da'); P(c, 'M-16 24 L30 20 Q38 26 28 30 H-14 Q-24 30 -16 24Z', '#f0dcb8'); D(c, -10, -8, 8.5, '#6b5236'); O(c, 16, -6, 5, 3.6, '#6b5236'); for (var i = 0; i < 5; i++) P(c, 'M' + (-2 + i * 7) + ' 13 l3 8 l3 -8Z', '#fff', '#d9bf92', 1.4); B(c, -4, 28, 8, 10, 1, '#8a94a8'); },
    function (c) { O(c, 0, 30, 28, 10, '#a3233f'); O(c, 0, 26, 28, 10, '#d13c55'); P(c, 'M-22 24 L-26 -8 L-11 8 L0 -16 L11 8 L26 -8 L22 24 Q0 32 -22 24Z', lin(c, -14, 26, '#ffe88a', '#f0a52a'), '#a8650f', 2.6); D(c, 0, 14, 5, '#e2334f'); both(function (s) { D(c, s * 13, 14, 3.6, '#5ad1ff'); D(c, s * 26, -9, 3.6, '#fff3c4'); }); D(c, 0, -17, 4, '#fff3c4'); },
    function (c) { P(c, 'M0 38 V26 M-16 38 H16', null, '#8a5a34', 6); P(c, 'M-24 -18 Q-34 20 8 28', null, GOLD, 5); D(c, 0, -4, 25, '#4fa8e8'); P(c, 'M-20 -14 Q-8 -26 2 -20 Q6 -8 -6 -4 Q-14 4 -20 -2Z M4 2 Q16 -6 22 4 Q18 18 8 16Z M8 -20 q8 0 10 6 l-8 2Z', '#7fce6b'); O(c, -9, -14, 6, 3.4, 'rgba(255,255,255,.55)', -0.6); },
    function (c) { P(c, 'M-20 38 Q-26 10 -22 -8 Q-18 -34 0 -36 Q18 -34 22 -8 Q26 10 20 38Z', lin(c, -36, 38, '#dfe7f2', '#8d9bb5')); B(c, -20, -12, 40, 9, 3, INK); P(c, 'M0 -36 V38', null, '#6d7a96', 3); for (var i = 0; i < 3; i++) both(function (s) { P(c, 'M' + s * 6 + ' ' + (6 + i * 8) + ' H' + s * 14, null, '#5a6684', 3); }); P(c, 'M0 -36 Q6 -56 28 -48 Q16 -44 14 -32 Q8 -34 0 -36Z', '#e2475f'); },
    function (c) { P(c, 'M-18 38 L-6 -36 M18 38 L6 -36 M0 0 V38', null, '#8a5a34', 5); B(c, -29, -32, 58, 48, 3, GOLD); B(c, -24, -27, 48, 38, 1, '#fff6df'); D(c, 9, -16, 8, '#ff7a5c'); P(c, 'M-24 11 V-2 Q-12 -14 0 -2 T24 -4 V11Z', '#36a8b4'); P(c, 'M-24 11 V5 Q-8 -4 6 6 T24 4 V11Z', '#6a4fb8'); },
    function (c) { P(c, 'M-17 12 H17 L13 38 H-13Z', '#e07a4c'); B(c, -20, 7, 40, 9, 4, '#f09a68'); for (var i = 0; i < 7; i++) { var a = -2.7 + i * 0.38, x = Math.cos(a) * 34, y = Math.sin(a) * 42 + 4; P(c, 'M0 8 Q' + x * 0.3 + ' ' + y * 0.9 + ' ' + x + ' ' + y + ' Q' + x * 0.7 + ' ' + y * 0.3 + ' 0 8Z', i % 2 ? '#3fae6e' : '#2a8a58'); } },
    function (c) { P(c, 'M-15 38 L-23 -4 Q-22 -38 0 -38 Q22 -38 23 -4 L15 38Z', lin(c, -38, 38, '#ffd978', '#e59a2a')); for (var y = 6; y < 36; y += 9) P(c, 'M' + (-20 + y * 0.16) + ' ' + y + ' H' + (20 - y * 0.16), null, '#3a6fc4', 4); O(c, 0, -14, 13, 14, '#c98d52'); both(function (s) { P(c, 'M' + s * 3 + ' -17 h' + s * 7, null, INK, 3); P(c, 'M' + s * 17 + ' -26 Q' + s * 24 + ' -4 ' + s * 15 + ' 2', null, '#3a6fc4', 5); }); P(c, 'M-4 -6 Q0 -4 4 -6', null, INK, 2.4); },
    function (c) { B(c, -22, -34, 44, 72, 5, '#8a4a2e'); B(c, -18, -30, 36, 34, 4, '#6d3622'); D(c, 0, -13, 14, '#fff6df'); P(c, 'M0 -13 V-22 M0 -13 L7 -9', null, INK, 3); B(c, -14, 9, 28, 25, 3, '#3a1c14'); D(c, 0, 24, 6.5, GOLD); P(c, 'M0 9 V20', null, GOLD, 2.6); P(c, 'M-24 -34 L0 -50 L24 -34Z', '#a85f3c'); }
  ];
  function show(i, u) { return A.unit('show' + i % SHOW.length, 100, 130, u * 0.98, SHOW[i % SHOW.length]); }

  // ---------- the room ----------
  // bx, by: upper left corner of the floor; u: a tile
  function room(c, w, h, bx, by, u, g) {
    var W = R.W, H = R.H, fw = W * u, fh = H * u, x, y, i, n = g.room, side = bx - u * 0.35, T = [['#dff1ea', '#c6e2d8', '#9cc7ba'], ['#fde9cf', '#f5d3a8', '#d9a86c'], ['#e4e2fa', '#cbc7f0', '#a29bd6'], ['#ffe1e6', '#f7c3cd', '#dc93a3']][Math.floor((n - 1) / 2) % 4], WALL = [['#2b3a72', '#1f2a57'], ['#6a2f5c', '#4c1f43'], ['#1f5f63', '#154447'], ['#4a3580', '#33235e']][Math.floor((n - 1) / 2) % 4];
    c.fillStyle = lin(c, 0, h, WALL[0], WALL[1]); c.fillRect(0, 0, w, h);
    for (x = (bx % (u * 0.8)) - u; x < w; x += u * 0.8) { c.fillStyle = 'rgba(255,255,255,.035)'; c.fillRect(x, 0, u * 0.4, h); }
    // on a wide screen: paintings on the walls beside the room
    if (side > 90) { var s = Math.min(150, side * 0.62); [0, 1].forEach(function (q) { [0.2, 0.52, 0.84].forEach(function (f, j) { var X = q ? w - side / 2 : side / 2, Y = h * f; frame(c, X, Y, s, s * 0.9, (j + q * 3 + n) % 6); }); }); }
    c.save(); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 22; B(c, bx - u * 0.3, by - u * 0.95, fw + u * 0.6, fh + u * 1.3, u * 0.22, '#141a36'); c.restore();
    B(c, bx - u * 0.24, by - u * 0.9, fw + u * 0.48, fh + u * 1.18, u * 0.18, GOLD); B(c, bx - u * 0.16, by - u * 0.82, fw + u * 0.32, fh + u * 1.02, u * 0.12, WALL[0]);
    c.fillStyle = lin(c, by - u * 0.82, by, WALL[0], WALL[1]); c.fillRect(bx - u * 0.1, by - u * 0.8, fw + u * 0.2, u * 0.8); c.fillStyle = GOLD; c.fillRect(bx - u * 0.12, by - u * 0.1, fw + u * 0.24, u * 0.07);
    [0.9, 2.4, 6.6, 8.1].forEach(function (q, j) { frame(c, bx + q * u, by - u * 0.45, u * 0.92, u * 0.52, (j + n) % 6); });
    // terrazzo floor with a pale border
    c.fillStyle = T[0]; c.fillRect(bx, by, fw, fh);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { if ((x + y) % 2) { c.fillStyle = T[1]; c.fillRect(bx + x * u, by + y * u, u + 0.6, u + 0.6); } P(c, 'M' + (bx + x * u) + ' ' + (by + y * u - u * 0.1) + ' l' + u * 0.1 + ' ' + u * 0.1 + ' l' + -u * 0.1 + ' ' + u * 0.1 + ' l' + -u * 0.1 + ' ' + -u * 0.1 + 'Z', T[2]); }
    for (i = 0; i < 160; i++) O(c, bx + A.rnd(i) * fw, by + A.rnd(i * 3 + 1) * fh, u * 0.03, u * 0.02, ['rgba(255,120,120,.35)', 'rgba(80,110,190,.3)', 'rgba(255,255,255,.8)'][i % 3], i);
    c.fillStyle = lin(c, by, by + u * 0.5, 'rgba(20,20,60,.3)', 'rgba(20,20,60,0)'); c.fillRect(bx, by, fw, u * 0.5); c.fillStyle = 'rgba(20,20,60,.12)'; c.fillRect(bx, by, u * 0.12, fh); c.fillRect(bx + fw - u * 0.12, by, u * 0.12, fh);
    hole(c, bx + 4.5 * u, g.up ? by : by + fh, u, g.up, false);
  }
  function hole(c, x, y, u, up, open) {
    if (up) { P(c, 'M' + (x - u * 0.4) + ' ' + y + ' V' + (y - u * 0.36) + ' Q' + x + ' ' + (y - u * 0.96) + ' ' + (x + u * 0.4) + ' ' + (y - u * 0.36) + ' V' + y + 'Z', open ? '#fff3b0' : '#0d1024', open ? '#ffcf4a' : GOLD, u * 0.07); }
    else { P(c, 'M' + (x - u * 0.42) + ' ' + y + ' V' + (y + u * 0.2) + ' H' + (x + u * 0.42) + ' V' + y + 'Z', open ? '#fff3b0' : '#0d1024', open ? '#ffcf4a' : GOLD, u * 0.07); }
    if (!open) for (var i = -1; i < 2; i++) P(c, 'M' + (x + i * u * 0.2) + ' ' + (up ? y - u * 0.05 : y + u * 0.05) + ' V' + (up ? y - u * 0.5 : y + u * 0.18), null, '#8d9bb5', u * 0.05);
  }
  function frame(c, x, y, w, h, i) {
    c.save(); c.translate(x, y); B(c, -w / 2, -h / 2 + h * 0.05, w, h, w * 0.05, 'rgba(0,0,0,.35)'); B(c, -w / 2, -h / 2, w, h, w * 0.05, '#c98d2a'); B(c, -w / 2 + w * 0.03, -h / 2 + w * 0.03, w - w * 0.06, h - w * 0.06, w * 0.03, '#ffdf85'); var a = w * 0.09; c.beginPath(); c.rect(-w / 2 + a, -h / 2 + a, w - a * 2, h - a * 2); c.clip(); var k = Math.max(w, h) / 100; c.scale(k, k);
    if (i === 0) { c.fillStyle = '#9fdcf5'; c.fillRect(-60, -60, 120, 120); P(c, 'M-60 60 V10 L-20 -26 L10 8 L28 -10 L60 24 V60Z', '#4c78b8'); P(c, 'M-20 -26 L-33 -13 L-20 -16 L-9 -13Z', '#fff'); D(c, 28, -26, 8, '#ffe27a'); }
    if (i === 1) { c.fillStyle = '#ffd98a'; c.fillRect(-60, -60, 120, 120); O(c, 0, 14, 22, 26, '#e2475f'); D(c, 0, -14, 15, '#ffd2a8'); P(c, 'M-15 -16 Q0 -38 15 -16Z', '#5b3a29'); D(c, -5, -14, 2, INK); D(c, 5, -14, 2, INK); P(c, 'M-4 -7 Q0 -4 4 -7', null, INK, 2); }
    if (i === 2) { c.fillStyle = '#fff6df'; c.fillRect(-60, -60, 120, 120); D(c, -16, -6, 17, '#e2475f'); B(c, 0, -20, 30, 26, 0, '#3a6fc4'); P(c, 'M-34 26 L0 -8 L24 28Z', '#ffcf4a'); P(c, 'M-44 -24 L42 24', null, INK, 3); }
    if (i === 3) { c.fillStyle = '#22306b'; c.fillRect(-60, -60, 120, 120); for (var q = 0; q < 5; q++) { A.ring(c, -30 + q * 16, -14 + (q % 2) * 16, 7, '#ffe27a', 3); D(c, -30 + q * 16, -14 + (q % 2) * 16, 3, '#fff'); } P(c, 'M-60 40 Q-20 10 20 30 T60 24 V60 H-60Z', '#3f8f6b'); }
    if (i === 4) { c.fillStyle = '#d9f0c4'; c.fillRect(-60, -60, 120, 120); P(c, 'M-14 30 H14 L10 8 H-10Z', '#3a6fc4'); [[-14, -8, '#ff7a8e'], [0, -18, '#ffcf4a'], [14, -8, '#c08cff']].forEach(function (f) { P(c, 'M0 8 L' + f[0] + ' ' + f[1], null, '#4f9e3f', 3); D(c, f[0], f[1], 9, f[2]); D(c, f[0], f[1], 3.4, '#fff'); }); }
    if (i === 5) { c.fillStyle = '#ff9d84'; c.fillRect(-60, -60, 120, 120); D(c, 10, -6, 16, '#ffe9a8'); c.fillStyle = '#31508f'; c.fillRect(-60, 12, 120, 60); P(c, 'M-26 12 L-14 -24 L-2 12Z', '#fff'); P(c, 'M-30 12 H4 L-4 22 H-22Z', '#7a3b28'); }
    c.restore();
  }
  // The stands: seen a little from the front, so each has a top and a front side.
  function stands(c, g, bx, by, u) {
    var x, y, w = g.wall, lift = u * 0.24; function is(a, b) { return R.inside(a, b) && w[R.at(a, b)]; }
    for (y = 0; y < R.H; y++) for (x = 0; x < R.W; x++) if (is(x, y)) { var l = is(x - 1, y) ? 0 : 0.1, r = is(x + 1, y) ? 0 : 0.1, b = is(x, y + 1) ? 0 : 0.08; B(c, bx + (x + l) * u, by + (y + 0.12) * u, u * (1 - l - r) + 0.6, u * (0.92 - b) + u * 0.06, (l || r) ? u * 0.12 : 0, 'rgba(30,20,70,.22)'); }
    for (y = 0; y < R.H; y++) for (x = 0; x < R.W; x++) if (is(x, y)) {
      l = is(x - 1, y) ? 0 : 0.08; r = is(x + 1, y) ? 0 : 0.08; var t = is(x, y - 1) ? 0 : 0.06, d = is(x, y + 1), X = bx + (x + l) * u, V = u * (1 - l - r) + 0.6, top = by + (y + t) * u - (t ? lift : lift + 0.6), hi = u * (d ? 1 : 0.9) - t * u + (t ? 0 : 0.6), rr = u * 0.13;
      if (!d) { B(c, X, top + hi - u * 0.2, V, lift + u * 0.2, [0, 0, r ? rr : 0, l ? rr : 0], '#5b3f8c'); B(c, X, top + hi + lift - u * 0.09, V, u * 0.09, [0, 0, r ? rr * 0.6 : 0, l ? rr * 0.6 : 0], '#3f2a69'); }
      B(c, X, top, V, hi, [t && l ? rr : 0, t && r ? rr : 0, !d && r ? rr : 0, !d && l ? rr : 0], '#efeaff'); B(c, X + (l ? u * 0.07 : 0), top + (t ? u * 0.07 : 0), V - (l ? u * 0.07 : 0) - (r ? u * 0.07 : 0), hi - (t ? u * 0.07 : 0) - (d ? 0 : u * 0.07), 0, '#8a6bc4');
    }
  }
  // What stands on a tile: big things on every other tile, a small glass case where two are joined.
  function thing(c, g, x, y, bx, by, u) {
    var X = bx + (x + 0.5) * u, Y = by + (y + 0.5) * u - u * 0.3, i = Math.floor(A.rnd(x * 13 + y * 29 + g.room * 7) * SHOW.length); if (x > 4) i = Math.floor(A.rnd((8 - x) * 13 + y * 29 + g.room * 7 + 3) * SHOW.length);
    if (x % 2 && y % 2) { O(c, X, Y + u * 0.31, u * 0.3, u * 0.08, 'rgba(30,15,70,.3)'); A.put(c, show(i, u), X, Y - u * 0.12, 1); }
    else A.put(c, box(i, u), X, Y + u * 0.06, 1);
  }
  function box(i, u) { return A.unit('box' + i % 4, 80, 70, u * 0.94, function (c) { B(c, -28, 10, 56, 14, 4, '#c98d2a'); B(c, -26, -20, 52, 34, 5, 'rgba(210,240,255,.4)'); i %= 4; if (i === 0) both(function (s) { O(c, s * 9, -5, 8, 10, '#ff8a3c', s * 0.5); O(c, s * 8, 5, 5, 6, '#ffcf4a', s * 0.3); }); if (i === 1) { D(c, 0, -2, 11, '#d9a06a'); P(c, 'M0 -2 m-7 0 a7 7 0 1 1 7 7 a4 4 0 1 1 -2 -7', null, '#8a5230', 3); } if (i === 2) P(c, 'M0 9 L-13 -5 L-7 -13 H7 L13 -5Z', '#8fe3ff', '#fff', 2); if (i === 3) { D(c, -8, 0, 8, GOLD); D(c, 7, 2, 8, '#f7d97a'); D(c, -1, -7, 7, '#ffe9a8'); } P(c, 'M-20 -14 L-8 -14', null, 'rgba(255,255,255,.9)', 3); K.box(c, -26, -20, 52, 34, 5); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2.4; c.stroke(); }); }

  // ---------- the title ----------
  function hall(c, w, h) {
    var i, m = w / 2, fl = h * 0.7; c.fillStyle = lin(c, 0, fl, '#1a2148', '#2b3670', '#3a4688'); c.fillRect(0, 0, w, fl); var n = Math.max(1, Math.round(w / 420)), gap = w / n;
    for (i = 0; i <= n; i++) { var x = i * gap - (n % 2 ? 0 : gap / 2) + (n === 1 ? 0 : 0), ww = Math.min(150, w * 0.32); [x].forEach(function (q) { P(c, 'M' + (q - ww / 2) + ' ' + h * 0.56 + ' V' + h * 0.27 + ' Q' + (q - ww / 2) + ' ' + h * 0.15 + ' ' + q + ' ' + h * 0.13 + ' Q' + (q + ww / 2) + ' ' + h * 0.15 + ' ' + (q + ww / 2) + ' ' + h * 0.27 + ' V' + h * 0.56 + 'Z', lin(c, h * 0.13, h * 0.56, '#5468c4', '#93a5f0'), '#151b3c', 9); if (i === (n > 1 ? 1 : 0)) D(c, q + ww * (n > 1 ? -0.24 : 0.14), h * 0.25, ww * 0.16, '#fff6cf'); for (var s = 0; s < 7; s++) D(c, q - ww * 0.4 + A.rnd(s + i) * ww * 0.8, h * (0.2 + A.rnd(s * 3) * 0.3), 1.6, '#fff'); P(c, 'M' + q + ' ' + h * 0.13 + ' V' + h * 0.56 + ' M' + (q - ww / 2) + ' ' + h * 0.38 + ' H' + (q + ww / 2), null, '#151b3c', 6); }); }
    c.fillStyle = '#151b3c'; c.fillRect(0, fl - 26, w, 26); c.fillStyle = GOLD; c.fillRect(0, fl - 30, w, 5); c.fillStyle = lin(c, fl, h, '#51609f', '#262e5c', '#151b3c'); c.fillRect(0, fl, w, h - fl);
    for (i = -14; i < 15; i++) P(c, 'M' + (m + i * w * 0.07) + ' ' + fl + ' L' + (m + i * w * 0.2) + ' ' + h, null, 'rgba(255,255,255,.07)', 2); for (i = 1; i < 6; i++) P(c, 'M0 ' + (fl + i * i * h * 0.012) + ' H' + w, null, 'rgba(255,255,255,.07)', 2);
  }
  // A big cake on a stand; a slice is missing.
  function grandCake(size) {
    return A.unit('grand', 260, 320, size, function (c) {
      P(c, 'M-86 150 L-74 74 H74 L86 150Z', lin(c, 74, 150, '#e8e2ff', '#a294d4')); B(c, -92, 60, 184, 22, 8, '#fff'); B(c, -98, 142, 196, 18, 6, '#8a7cc0'); B(c, -34, 96, 68, 30, 5, GOLD); P(c, 'M-22 106 H22 M-14 116 H14', null, '#8a5a12', 4);
      O(c, 0, 56, 88, 16, '#dfe7f5'); O(c, 0, 52, 88, 16, '#fff');
      [[72, 6, 48, '#8a5236', '#f7dcc0'], [54, -44, 44, '#ff9ec4', '#ffe1ec'], [35, -88, 40, '#ffe27a', '#fff6d6']].forEach(function (t, n) { B(c, -t[0], t[1], t[0] * 2, t[2], 8, t[4]); B(c, -t[0], t[1] + t[2] * 0.52, t[0] * 2, 8, 0, t[3]); O(c, 0, t[1], t[0], 12, t[3]); for (var i = 0; i < 6; i++) { var x = -t[0] + (i + 0.5) * t[0] / 3; O(c, x, t[1] + 8, t[0] / 6.2, 9 + (i % 2) * 5, t[3]); } for (i = 0; i < 5; i++) D(c, -t[0] * 0.8 + i * t[0] * 0.4, t[1] - 3 + (i % 2) * 3, 4.6, n === 1 ? '#fff' : '#e2475f'); });
      P(c, 'M8 6 L72 0 V52 L34 56Z', '#5f3422'); P(c, 'M8 6 L34 14 V56Z', '#f7dcc0'); P(c, 'M8 25 L34 34 V42 L8 32Z', '#8a5236');
      D(c, 0, -104, 13, '#e2334f'); D(c, -4, -108, 4, '#fff'); P(c, 'M2 -116 Q6 -130 18 -130', null, '#4f9e3f', 4);
    });
  }

  root.Draw = { ready: ready, mouse: mouse, guard: guard, cake: cake, crumb: crumb, sheet: sheet, icon: icon, room: room, hole: hole, stands: stands, thing: thing, hall: hall, grandCake: grandCake, frame: frame };
})(window);
return window.Draw;
},
bank: function (window) {
/* Bank Holiday: the rules, no DOM. Bags fall into the round hold of a plane, W x H places with the two lower corners cut off.
 * A full shelf sends every bag that touches it down the belt, whole. After a number of bags the plane banks: everything slides
 * to one side as far as it goes, falls into the gaps, and shelves that fill up then count three times. y grows downwards.
 * Everything random comes from the seed, so a daily is the same flight for everyone. */
(function (root) {
  'use strict';
  var W = 8, H = 13, STEP = 1 / 60, SHELVES = 5, BANK = 3;      // SHELVES: full shelves per flight
  var LEAN = 0.62, SLIDE = 0.42, BACK = 0.24, CLEAR = 0.4, DROP = 0.24;
  // The places a bag takes when it stands as it was packed: [x, y]. often: how many of them in a load of bags, later: that many more for every second flight, up to three times.
  var KINDS = [
    { name: 'ball', c: [[0, 0]], often: 1 },
    { name: 'cabin', c: [[0, 0], [0, 1]], often: 4 },
    { name: 'board', c: [[0, 0], [0, 1], [0, 2]], often: 3, turn: 1 },
    { name: 'flamingo', c: [[0, 0], [0, 1], [1, 1]], often: 4 },
    { name: 'trunk', c: [[0, 0], [1, 0], [0, 1], [1, 1]], often: 3 },
    { name: 'family', c: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], often: 3 },
    { name: 'giraffe', c: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]], often: 1, later: 1 },
    { name: 'parasol', c: [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]], often: 0, later: 1 }
  ];
  function rng(a) { return function () { a = (a + 0x6D2B79F5) >>> 0; var t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // kind, turned a quarter `rot` times: { w, h, c }
  var SHAPES = KINDS.map(function (k) {
    var c = k.c, out = [];
    for (var r = 0; r < 4; r++) {
      var w = 1 + Math.max.apply(null, c.map(function (q) { return q[0]; })), h = 1 + Math.max.apply(null, c.map(function (q) { return q[1]; }));
      out.push({ w: w, h: h, c: c }); c = c.map(function (h) { return function (q) { return [h - 1 - q[1], q[0]]; }; }(h));
    }
    return out;
  });
  function shape(b) { return SHAPES[b.kind][b.rot]; }
  function hull(x, y) { return x >= 0 && x < W && y < H && !(y === H - 1 && (x === 0 || x === W - 1)); }
  function each(b, f) { shape(b).c.forEach(function (q) { f(b.x + q[0], b.y + q[1]); }); }

  function newGame(seed) {
    var g = { r: rng(seed), t: 0, score: 0, bags: [], load: [], now: null, next: null, n: 0, id: 0, shelves: 0, flight: 0, phase: 'fall', p: 0, wait: 0, down: 0, rest: 0, held: 0, soft: false,
      dir: 1, left: 0, chain: 0, bankPts: 0, banks: 0, bestBank: 0, bestChain: 0, most: 0, inBank: false, leaving: [], events: [], over: false };
    g.dir = g.r() < 0.5 ? -1 : 1; g.left = every(g); g.next = pick(g); spawn(g);
    return g;
  }
  function every(g) { return Math.max(4, 6 - Math.floor(g.flight / 3)); }                    // bags between two banks
  function pace(g) { return Math.max(0.03, 0.72 * Math.pow(0.78, g.flight)); }                // seconds per place down
  function rest(g) { return Math.max(0.12, 0.45 - 0.03 * g.flight); }                             // seconds on the floor before a bag stays
  function pick(g) {
    if (!g.load.length) {
      KINDS.forEach(function (k, i) { for (var n = k.often + (k.later || 0) * Math.min(3, Math.floor(g.flight / 2)); n--;) g.load.push(i); });
      for (var i = g.load.length - 1; i > 0; i--) { var j = Math.floor(g.r() * (i + 1)), t = g.load[i]; g.load[i] = g.load[j]; g.load[j] = t; }
    }
    return { kind: g.load.pop(), look: Math.floor(g.r() * 4) };
  }
  function grid(bags) { var m = []; for (var y = 0; y < H; y++) m.push(new Array(W).fill(0)); bags.forEach(function (b) { each(b, function (x, y) { if (y >= 0 && y < H) m[y][x] = b.id; }); }); return m; }
  function fits(m, b, dx, dy, rot) {
    var s = SHAPES[b.kind][rot === undefined ? b.rot : rot];
    return s.c.every(function (q) { var x = b.x + dx + q[0], y = b.y + dy + q[1]; return hull(x, y) && (y < 0 || !m[y][x]); });
  }
  function spawn(g) {
    var q = g.next, b = { id: ++g.id, kind: q.kind, look: q.look, rot: KINDS[q.kind].turn || 0, x: 0, y: 0, ox: 0, oy: 0 }, s = SHAPES[b.kind][b.rot];
    b.x = Math.floor((W - s.w) / 2); g.next = pick(g); g.phase = 'fall'; g.down = 0; g.rest = 0; g.held = 0; g.soft = false; g.chain = 0; g.inBank = false; g.m = grid(g.bags);
    if (!fits(g.m, b, 0, 0)) { b.y = -1; if (!fits(g.m, b, 0, 0)) { b.y = -s.h; } g.now = b; g.over = true; g.phase = 'over'; g.events.push({ type: 'over' }); return; }
    g.now = b; g.events.push({ type: 'new' });
  }

  // ---------- what the player does ----------
  function on(g) { return g.phase === 'fall' && !g.over && g.now; }
  function touched(g) { if (g.rest > 0 && g.held < 6) { g.rest = 0; g.held++; } }
  function move(g, dx) { if (!on(g) || !fits(g.m, g.now, dx, 0)) return false; g.now.x += dx; touched(g); g.events.push({ type: 'move' }); return true; }
  function turn(g) {
    if (!on(g)) return false;
    var b = g.now, rot = (b.rot + 1) % 4, a = SHAPES[b.kind][b.rot], z = SHAPES[b.kind][rot], cx = Math.floor((a.w - z.w) / 2), cy = Math.floor((a.h - z.h) / 2);
    if (b.rot % 2) { cx = Math.ceil((a.w - z.w) / 2); cy = Math.ceil((a.h - z.h) / 2); }
    var tries = [[0, 0], [-1, 0], [1, 0], [0, -1], [-2, 0], [2, 0], [0, -2]];
    for (var i = 0; i < tries.length; i++) if (fits(g.m, b, cx + tries[i][0], cy + tries[i][1], rot)) { b.x += cx + tries[i][0]; b.y += cy + tries[i][1]; b.rot = rot; touched(g); g.events.push({ type: 'turn' }); return true; }
    return false;
  }
  function floor(g) { var n = 0; if (!g.now) return 0; while (fits(g.m, g.now, 0, n + 1)) n++; return n; }     // how far it can fall
  function drop(g) { if (!on(g)) return; var n = floor(g); g.now.y += n; g.score += n; lock(g, n); }
  function lock(g, fell) {
    var b = g.now; g.now = null; g.bags.push(b); g.n++; g.left--; g.events.push({ type: 'lock', id: b.id, fell: fell || 0 }); resolve(g);
  }

  // ---------- shelves, falling, banking ----------
  function full(bags) {
    var m = grid(bags), rows = [], ids = {};
    m.forEach(function (row, y) { if (row.every(function (id, x) { return id || !hull(x, y); })) { rows.push(y); row.forEach(function (id) { if (id) ids[id] = 1; }); } });
    return { rows: rows, ids: ids };
  }
  // Moves every bag as far as it goes in one direction; b.ox, b.oy: where it came from, seen from where it is now. True if anything moved.
  function slide(bags, dx, dy) {
    var m = grid(bags), any = false, go, i;
    bags.forEach(function (b) { b.ox = b.oy = 0; });
    for (var k = 0; k < Math.max(W, H); k++) {
      go = {}; bags.forEach(function (b) { go[b.id] = 1; });
      for (var again = true; again;) {
        again = false;
        for (i = 0; i < bags.length; i++) { var b = bags[i]; if (!go[b.id]) continue; if (!shape(b).c.every(function (q) { var x = b.x + q[0] + dx, y = b.y + q[1] + dy, o; return hull(x, y) && (y < 0 || !(o = m[y][x]) || go[o]); })) { delete go[b.id]; again = true; } }
      }
      var some = false; bags.forEach(function (b) { if (go[b.id]) { b.x += dx; b.y += dy; b.ox -= dx; b.oy -= dy; some = any = true; } });
      if (!some) break; m = grid(bags);
    }
    return any;
  }
  function worth(cells, rows, chain, bank) { return 10 * cells * rows * chain * (bank ? BANK : 1); }
  function phase(g, name, secs) { g.phase = name; g.p = 0; g.wait = secs; }
  function resolve(g) {
    var f = full(g.bags);
    if (f.rows.length) {
      g.chain++; g.leaving = g.bags.filter(function (b) { return f.ids[b.id]; });
      var cells = g.leaving.reduce(function (n, b) { return n + shape(b).c.length; }, 0), pts = worth(cells, f.rows.length, g.chain, g.inBank);
      g.score += pts; g.shelves += f.rows.length; g.bestChain = Math.max(g.bestChain, g.chain); g.most = Math.max(g.most, pts);
      if (g.inBank) { g.bankPts += pts; g.bestBank = Math.max(g.bestBank, g.bankPts); }
      g.events.push({ type: 'clear', rows: f.rows, points: pts, chain: g.chain, bank: g.inBank, bags: g.leaving.slice() });
      phase(g, 'clear', CLEAR); return;
    }
    if (g.flight < Math.floor(g.shelves / SHELVES)) { g.flight = Math.floor(g.shelves / SHELVES); g.score += 100 * g.flight; g.events.push({ type: 'land', n: g.flight, points: 100 * g.flight }); }
    if (g.left <= 0 && !g.inBank) { g.inBank = true; g.bankPts = 0; g.chain = 0; g.banks++; phase(g, 'lean', LEAN); g.events.push({ type: 'lean', dir: g.dir }); return; }
    if (g.inBank) { g.left = every(g); g.dir = g.r() < 0.5 ? -1 : 1; g.events.push({ type: 'level' }); }
    spawn(g);
  }
  function settle(g) { if (slide(g.bags, 0, 1)) phase(g, 'drop', DROP); else resolve(g); }
  function ended(g) {
    if (g.phase === 'clear') { g.bags = g.bags.filter(function (b) { return g.leaving.indexOf(b) < 0; }); g.leaving = []; settle(g); }
    else if (g.phase === 'drop') { g.bags.forEach(function (b) { b.ox = b.oy = 0; }); g.events.push({ type: 'thud' }); resolve(g); }
    else if (g.phase === 'lean') { var any = slide(g.bags, g.dir, 0); phase(g, 'slide', SLIDE); g.events.push({ type: 'slide', any: any }); }
    else if (g.phase === 'slide') { g.bags.forEach(function (b) { b.ox = b.oy = 0; }); phase(g, 'back', BACK); g.events.push({ type: 'wall' }); }
    else if (g.phase === 'back') settle(g);
  }
  function step(g, dt) {
    if (g.over) return;
    g.t += dt;
    if (g.phase !== 'fall') { g.p += dt / g.wait; if (g.p >= 1) { g.p = 1; ended(g); } return; }
    var gap = g.soft ? Math.min(0.045, pace(g)) : pace(g);
    if (fits(g.m, g.now, 0, 1)) {
      g.rest = 0; g.down += dt;
      while (g.down >= gap && fits(g.m, g.now, 0, 1)) { g.down -= gap; g.now.y++; if (g.soft) g.score++; }
    } else { g.down = 0; g.rest += dt; if (g.rest >= (g.soft ? 0.12 : rest(g))) lock(g, 0); }
  }

  // ---------- a computer player ----------
  function copy(b) { return { id: b.id, kind: b.kind, rot: b.rot, x: b.x, y: b.y }; }
  // How good a hold looks after this: low, few gaps, nearly full shelves.
  function judge(g, bags, bank) {
    var pts = 0, chain = 0;
    function run(dbl) { for (;;) { var f = full(bags); if (!f.rows.length) return; chain++; var n = 0; bags = bags.filter(function (b) { if (f.ids[b.id]) { n += shape(b).c.length; return false; } return true; }); pts += worth(n, f.rows.length, chain, dbl); slide(bags, 0, 1); } }
    run(false); if (bank) { chain = 0; slide(bags, g.dir, 0); slide(bags, 0, 1); run(true); }
    var m = grid(bags), high = 0, gaps = 0, bumps = 0, prev = -1, near = 0;
    for (var x = 0; x < W; x++) { var top = H; for (var y = 0; y < H; y++) if (m[y][x]) { top = y; break; } for (y = top; y < H; y++) if (!m[y][x] && hull(x, y)) gaps++; var hh = H - top; high += hh * hh; if (prev >= 0) bumps += Math.abs(hh - prev); prev = hh; }
    m.forEach(function (row) { var n = row.filter(Boolean).length; near += n * n; });
    return pts * 0.035 - high * 0.1 - gaps * 2.2 - bumps * 0.35 + near * 0.05;
  }
  // sharp 0..1: how often it finds the best place; hands: moves per second
  function bot(g, sharp, hands, r) {
    if (!on(g)) return; r = r || Math.random;
    var b = g.now, o = g.bot || (g.bot = {});
    if (o.id !== b.id) {
      var best = [], m = g.m; o.id = b.id; o.at = g.t + 0.3;
      for (var rot = 0; rot < 4; rot++) for (var x = -1; x < W; x++) { var q = { id: b.id, kind: b.kind, rot: rot, x: x, y: 0 }; if (!fits(m, q, 0, 0)) continue; while (fits(m, q, 0, 1)) q.y++; best.push({ rot: rot, x: x, v: judge(g, g.bags.map(copy).concat(q), g.left === 1) + (1 - sharp) * (r() - 0.5) * 40 }); }
      best.sort(function (a, z) { return z.v - a.v; }); o.to = best[0];
    }
    if (!o.to || g.t < o.at) return; o.at = g.t + 1 / hands;
    if (b.rot !== o.to.rot) { if (!turn(g)) o.to = null; } else if (b.x !== o.to.x) { if (!move(g, b.x < o.to.x ? 1 : -1)) o.to = null; } else drop(g);
  }

  var api = { W: W, H: H, STEP: STEP, SHELVES: SHELVES, KINDS: KINDS, SHAPES: SHAPES, shape: shape, hull: hull, newGame: newGame, every: every, pace: pace, move: move, turn: turn, drop: drop, floor: floor, slide: slide, full: full, grid: grid, fits: fits, step: step, bot: bot, rng: rng };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(window);
/* Bank Holiday: how everything looks. The plane, the sky and every bag are ready-made pictures. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, R = root.Rules, P = A.P, D = A.D, O = A.O, B = A.R, lin = A.lin, both = A.both, INK = '#2a2347';
  // Skies, one per flight: from top to bottom, clouds, stars or not, hills far below
  var SKY = [
    { c: ['#3fa7e8', '#8fd4f7', '#dff4ff'], cloud: '#fff', hill: '#7fc4e8' },
    { c: ['#5b6fd8', '#f5a3b5', '#ffe0b0'], cloud: '#fff0ea', hill: '#c98fc4' },
    { c: ['#2a2f7a', '#7a4f9e', '#f08a7a'], cloud: '#d9a6c9', hill: '#4f3a85', stars: 1 },
    { c: ['#0d1440', '#1f2a68', '#3d4f94'], cloud: '#5a6cae', hill: '#141c4e', stars: 2 },
    { c: ['#2f8f9e', '#8fe0cf', '#fff3c9'], cloud: '#fffdf0', hill: '#62bdb5' }
  ];
  var PORTS = ['Sunny Sands', 'Snowy Peaks', 'Coconut Bay', 'Old Harbour', 'Lemon Island', 'Windmill Town', 'Coral Reef', 'Moonlight City'];

  function sky(c, w, h, n) {
    var s = SKY[n % SKY.length], i, x; c.fillStyle = lin(c, 0, h, s.c[0], s.c[1], s.c[2]); c.fillRect(0, 0, w, h);
    if (s.stars) for (i = 0; i < 90 * s.stars; i++) { c.globalAlpha = 0.3 + A.rnd(i) * 0.7; D(c, A.rnd(i + 300) * w, A.rnd(i + 700) * h * 0.72, 0.7 + A.rnd(i + 90) * 1.3, '#fff'); }
    c.globalAlpha = 1;
    // islands and mountains far below
    [0.55, 0.9].forEach(function (a, k) {      // two rows of soft hills
      c.globalAlpha = a; c.fillStyle = s.hill; c.beginPath(); c.moveTo(0, h);
      for (x = 0; x <= w + 8; x += 8) c.lineTo(x, h * (0.88 + k * 0.05) - h * 0.045 * (Math.sin(x / (90 + k * 40) + n * 2 + k * 3) + Math.sin(x / (47 + k * 20) + n) * 0.5 + 0.6));
      c.lineTo(w + 8, h); c.fill();
    });
    c.globalAlpha = 1; c.fillStyle = lin(c, h * 0.8, h, 'rgba(255,255,255,0)', 'rgba(255,255,255,' + (s.stars ? 0.12 : 0.6) + ')'); c.fillRect(0, h * 0.8, w, h * 0.2);
  }
  function cloud(i, n, size) {
    var s = SKY[n % SKY.length];
    return A.unit('cloud' + i + '-' + n % SKY.length, 220, 110, size, function (c) {
      c.globalAlpha = s.stars > 1 ? 0.55 : 0.94;
      [[0, 8, 46], [-48, 20, 30], [46, 18, 34], [-22 + i * 14, -8, 32], [80, 30, 18], [-80, 32, 16]].forEach(function (q) { D(c, q[0], q[1], q[2], s.cloud); }); B(c, -92, 22, 186, 26, 13, s.cloud);
      c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.22; B(c, -110, 30, 220, 30, 0, s.c[0]);
    });
  }

  // ---------- the bags, each drawn w x h places of 100, middle at 0, 0, standing as it was packed ----------
  var CASE = [['#e8505b', '#b7323f', '#ffd9d0'], ['#2fa8a0', '#1b7a78', '#cdf5ea'], ['#f2a93b', '#c67c17', '#fff0c9'], ['#7a68d8', '#5446ac', '#e2dcff']];
  var HARD = [['#36a3e0', '#1d74b5', '#c9ebff'], ['#ef7a4d', '#c04f28', '#ffe0cc'], ['#59b56a', '#378a49', '#d9f5d6'], ['#e06aa6', '#b03f7d', '#ffd9ec']];
  var LEATHER = [['#a8693c', '#7b4522', '#ffd98a'], ['#8a4a52', '#5f2d38', '#ffc9a0'], ['#4f6f5a', '#33503f', '#ffe3a0'], ['#b5834a', '#85592a', '#fff0c9']];
  function outline(c, d, fill) { P(c, d, fill, INK, 5); }
  function rr(x, y, w, h, r) { return 'M' + (x + r) + ' ' + y + ' H' + (x + w - r) + ' Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + r) + ' V' + (y + h - r) + ' Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w - r) + ' ' + (y + h) + ' H' + (x + r) + ' Q' + x + ' ' + (y + h) + ' ' + x + ' ' + (y + h - r) + ' V' + (y + r) + ' Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Z'; }
  function sticker(c, i, x, y, r) {
    if (i % 4 === 0) { D(c, x, y, r, '#fff'); D(c, x, y, r * 0.8, '#5ad1ff'); D(c, x, y + r * 0.1, r * 0.4, '#ffd23f'); B(c, x - r * 0.62, y + r * 0.3, r * 1.24, r * 0.26, 2, '#2f8f6f'); }
    else if (i % 4 === 1) { c.save(); c.translate(x, y); c.rotate(-0.25); B(c, -r, -r * 0.7, r * 2, r * 1.4, 4, '#fff'); B(c, -r * 0.8, -r * 0.5, r * 1.6, r * 0.5, 2, '#ff7a5c'); B(c, -r * 0.8, r * 0.05, r * 1.1, r * 0.2, 2, '#9fb0c4'); c.restore(); }
    else if (i % 4 === 2) { P(c, 'M' + x + ' ' + (y - r) + ' L' + (x + r) + ' ' + (y + r * 0.8) + ' H' + (x - r) + 'Z', '#ffd23f', '#fff', 4); P(c, 'M' + x + ' ' + (y - r * 0.35) + ' V' + (y + r * 0.25), null, INK, 4); D(c, x, y + r * 0.52, 2.6, INK); }
    else { P(c, 'M' + x + ' ' + (y + r * 0.9) + ' C' + (x - r * 1.7) + ' ' + (y - r * 0.3) + ' ' + (x - r * 0.7) + ' ' + (y - r * 1.2) + ' ' + x + ' ' + (y - r * 0.4) + ' C' + (x + r * 0.7) + ' ' + (y - r * 1.2) + ' ' + (x + r * 1.7) + ' ' + (y - r * 0.3) + ' ' + x + ' ' + (y + r * 0.9) + 'Z', '#ff5a7a', '#fff', 4); }
  }
  var BAG = {
    ball: function (c, k) {
      var col = [['#ff5a6e', '#ffd23f', '#36a3e0'], ['#7a68d8', '#ff9ad1', '#5ad1ff'], ['#2fa8a0', '#ffd23f', '#ff7a5c'], ['#ff8a2e', '#59b56a', '#ffd23f']][k];
      D(c, 0, 0, 45, '#fff'); c.save(); c.beginPath(); c.arc(0, 0, 45, 0, 7); c.clip();
      for (var i = 0; i < 6; i += 2) { var a = i * 1.0472 - 0.5; P(c, 'M-8 -10 Q' + Math.cos(a) * 34 + ' ' + Math.sin(a) * 34 + ' ' + Math.cos(a) * 60 + ' ' + Math.sin(a) * 60 + ' L' + Math.cos(a + 1.05) * 60 + ' ' + Math.sin(a + 1.05) * 60 + ' Q' + Math.cos(a + 0.9) * 30 + ' ' + Math.sin(a + 0.9) * 30 + ' -8 -10Z', col[i / 2]); }
      O(c, 6, 28, 46, 22, 'rgba(40,30,80,.13)'); c.restore(); D(c, -8, -10, 7, '#fff'); O(c, -20, -26, 10, 6, 'rgba(255,255,255,.8)', -0.6); A.ring(c, 0, 0, 45, INK, 5);
    },
    cabin: function (c, k) {      // a cabin bag on wheels
      var q = CASE[k]; both(function (s) { B(c, s * 26 - 9, 82, 18, 14, 5, INK); P(c, 'M' + s * 17 + ' -62 V-92', null, '#cfd6e4', 7); }); P(c, 'M-20 -92 H20', null, INK, 11);
      outline(c, rr(-45, -72, 90, 158, 18), lin(c, -72, 86, q[0], q[0], q[1])); P(c, 'M-22 -56 V70 M0 -56 V70 M22 -56 V70', null, q[1], 5); P(c, 'M-26 -56 V70 M-4 -56 V70 M18 -56 V70', null, 'rgba(255,255,255,.3)', 3);
      B(c, -37, -64, 74, 12, 6, 'rgba(255,255,255,.3)'); sticker(c, k + 1, -10, 6, 20); sticker(c, k + 2, 16, 48, 14);
    },
    board: function (c, k) {      // a surfboard
      var q = [['#ffe9b8', '#ff7a5c', '#2fa8a0'], ['#d9f5ff', '#36a3e0', '#ff9a3e'], ['#ffe0ee', '#e06aa6', '#7a68d8'], ['#e9ffd9', '#59b56a', '#ffb52e']][k], d = 'M0 -145 Q46 -94 45 -8 Q44 88 25 142 Q0 150 -25 142 Q-44 88 -45 -8 Q-46 -94 0 -145Z';
      outline(c, d, lin(c, -140, 140, '#fff', q[0])); c.save(); c.clip(new Path2D(d)); P(c, 'M-50 30 L50 -6 V26 L-50 62Z', q[1]); P(c, 'M-50 74 L50 38 V52 L-50 88Z', q[2]); P(c, 'M0 -145 V150', null, 'rgba(80,50,60,.18)', 4); P(c, 'M-30 -86 Q-36 -30 -34 10', null, 'rgba(255,255,255,.85)', 7); c.restore();
      for (var i = 0; i < 5; i++) { c.save(); c.translate(2, -66); c.rotate(i * 1.2566); O(c, 0, -14, 9, 13, q[1]); c.restore(); } D(c, 2, -66, 7, '#ffd23f'); P(c, d, null, INK, 5);
    },
    flamingo: function (c) {      // a blow-up flamingo: the neck stands in the upper left place
      P(c, 'M88 20 Q104 -4 84 -12 Q74 6 66 14Z', '#ff7fae', INK, 5);
      outline(c, 'M-94 40 Q-96 4 -54 6 H60 Q95 8 95 48 Q95 94 54 94 H-52 Q-94 92 -94 40Z', lin(c, 6, 94, '#ff9cc2', '#f0628f')); O(c, 6, 28, 62, 13, '#c43f70'); O(c, 6, 32, 58, 9, '#7a2350'); P(c, 'M-70 78 Q0 92 72 74', null, 'rgba(255,255,255,.45)', 7);
      P(c, 'M-62 46 C-94 6 -92 -36 -60 -60', null, INK, 39); P(c, 'M-62 46 C-94 6 -92 -36 -60 -60', null, '#ff9cc2', 29); P(c, 'M-60 62 C-90 24 -86 -10 -74 -34', null, 'rgba(255,255,255,.4)', 6);
      D(c, -48, -68, 27, INK); D(c, -48, -68, 22.5, '#ff9cc2'); P(c, 'M-30 -74 Q-4 -74 -10 -46 Q-20 -40 -24 -54Z', '#fff', INK, 4.5); P(c, 'M-15 -62 Q-6 -52 -11 -46 Q-20 -42 -22 -52Z', INK); D(c, -46, -73, 5.5, INK); D(c, -48, -75, 2, '#fff');
    },
    trunk: function (c, k) {      // an old leather trunk
      var q = LEATHER[k]; P(c, 'M-24 -80 Q-24 -97 0 -97 Q24 -97 24 -80', null, INK, 15); P(c, 'M-24 -80 Q-24 -95 0 -95 Q24 -95 24 -80', null, q[1], 8);
      outline(c, rr(-95, -82, 190, 177, 16), lin(c, -82, 95, q[0], q[0], q[1])); P(c, 'M-92 -18 H92', null, q[1], 6); P(c, 'M-92 -13 H92', null, 'rgba(255,255,255,.2)', 3);
      both(function (s) { B(c, s * 52 - 11, -80, 22, 173, 0, q[1]); P(c, 'M' + (s * 52 - 7) + ' -76 V90 M' + (s * 52 + 7) + ' -76 V90', null, 'rgba(255,255,255,.22)', 2); B(c, s * 52 - 15, -32, 30, 28, 5, q[2]); B(c, s * 52 - 7, -25, 14, 14, 2, q[1]); });
      both(function (s) { both(function (t) { P(c, 'M' + s * 92 + ' ' + (6 + t * 52) + ' Q' + s * 66 + ' ' + (6 + t * 54) + ' ' + s * 66 + ' ' + (6 + t * 86) + ' H' + s * 82 + ' Q' + s * 92 + ' ' + (6 + t * 86) + ' ' + s * 92 + ' ' + (6 + t * 76) + 'Z', q[2]); }); });
      sticker(c, k, -4, 34, 25); sticker(c, k + 3, 4, -46, 17); P(c, rr(-95, -82, 190, 177, 16), null, INK, 5);
    },
    family: function (c, k) {      // the big suitcase that is always too heavy
      var q = HARD[k]; P(c, 'M-40 -80 Q-40 -96 -20 -96 H20 Q40 -96 40 -80', null, INK, 15); P(c, 'M-38 -80 Q-38 -94 -20 -94 H20 Q38 -94 38 -80', null, '#cfd6e4', 7); both(function (s) { B(c, s * 100 - 14, 84, 28, 13, 5, INK); });
      outline(c, rr(-145, -80, 290, 168, 30), lin(c, -80, 88, q[0], q[0], q[1])); for (var i = -2; i <= 2; i++) { P(c, 'M' + i * 48 + ' -58 V66', null, q[1], 9); P(c, 'M' + (i * 48 - 6) + ' -58 V66', null, 'rgba(255,255,255,.28)', 4); }
      B(c, -128, -70, 256, 11, 5, 'rgba(255,255,255,.35)'); sticker(c, k + 1, -72, 10, 30); sticker(c, k + 2, 20, -14, 24); sticker(c, k + 3, 84, 30, 26); both(function (s) { B(c, s * 58 - 13, -84, 26, 16, 4, '#ffd98a'); });
    },
    giraffe: function (c) {      // a toy giraffe that would not fit in the suitcase: lies along the bottom, neck up at the left
      var y = '#ffc94a', sp = '#c97a2a'; P(c, 'M126 70 Q146 60 142 34', null, INK, 11); P(c, 'M126 70 Q144 60 141 36', null, y, 5); D(c, 141, 34, 7, sp);
      outline(c, 'M-104 -92 Q-60 -92 -58 -60 L-54 40 Q-50 54 -30 54 H90 Q144 56 144 100 Q144 145 96 145 H-92 Q-145 145 -145 92 L-140 -52 Q-140 -92 -104 -92Z', lin(c, -100, 145, '#ffdc7a', y));
      [[-120, -26, 12], [-84, 4, 13], [-116, 44, 14], [-74, 66, 14], [-104, 100, 17], [-40, 92, 19], [16, 80, 14], [26, 122, 15], [76, 92, 18], [112, 116, 12], [-60, 128, 11]].forEach(function (q) { O(c, q[0], q[1], q[2], q[2] * 0.86, sp, q[1]); });
      both(function (s) { P(c, 'M' + (-92 + s * 13) + ' -116 V-136', null, INK, 11); P(c, 'M' + (-92 + s * 13) + ' -116 V-136', null, y, 5); D(c, -92 + s * 13, -139, 7.5, sp); }); outline(c, 'M-126 -112 Q-124 -128 -96 -128 Q-66 -128 -62 -106 Q-48 -100 -52 -80 Q-56 -64 -80 -66 L-108 -72 Q-128 -80 -126 -112Z', '#ffdc7a'); P(c, 'M-126 -108 Q-148 -118 -145 -96 Q-138 -86 -124 -92Z', y, INK, 4.5);
      D(c, -88, -104, 6.5, INK); D(c, -90, -106.5, 2.3, '#fff'); D(c, -60, -90, 3, sp); P(c, 'M-76 -78 Q-68 -74 -60 -78', null, sp, 4);
      both(function (s) { P(c, 'M' + (44 + s * 34) + ' 142 q-4 -20 6 -30', null, sp, 5); });
    },
    parasol: function (c, k) {      // a beach parasol: wide above, a pole in the middle
      var q = [['#ff5a6e', '#fff6e4'], ['#36a3e0', '#fff6e4'], ['#ffb52e', '#fff6e4'], ['#59b56a', '#fff6e4']][k], d = 'M-145 -62 Q-128 -144 0 -145 Q128 -144 145 -62 Q121 -42 97 -60 Q72 -42 48 -60 Q24 -42 0 -60 Q-24 -42 -48 -60 Q-72 -42 -97 -60 Q-121 -42 -145 -62Z';
      P(c, 'M0 -70 V138', null, INK, 24); P(c, 'M0 -70 V138', null, '#f3dcae', 14); P(c, 'M-4 -40 V130', null, '#fff', 4); outline(c, rr(-32, 62, 64, 82, 14), lin(c, 62, 144, q[0], q[0])); B(c, -24, 74, 48, 10, 4, 'rgba(255,255,255,.4)'); D(c, 0, 112, 12, q[1]);
      P(c, d, q[1]); c.save(); c.clip(new Path2D(d)); P(c, 'M0 -148 Q-60 -110 -97 -40 H-150 V-80 Q-110 -140 0 -148Z M0 -148 Q-28 -110 -48 -40 H0Z M0 -148 Q74 -110 97 -40 H48 Q34 -110 0 -148Z', q[0]); O(c, -50, -122, 44, 10, 'rgba(255,255,255,.4)', -0.3); c.restore(); P(c, d, null, INK, 5);
    }
  };
  function bag(kind, look, u) {
    var k = R.KINDS[kind], s = R.SHAPES[kind][0];
    return A.unit('bag' + kind + '-' + look, s.w * 100 + 12, s.h * 100 + 12, u, function (c) { BAG[k.name](c, look); });
  }
  // Which way a bag lies: middle at x, y in pixels, lift: bigger while it is carried
  function put(c, b, x, y, u, k) { var s = R.SHAPES[b.kind][b.rot]; A.put(c, bag(b.kind, b.look, u), x + s.w * u / 2, y + s.h * u / 2, k === undefined ? 1 : k, b.rot * Math.PI / 2); }

  // ---------- the plane, seen from behind: 0, 0 is the upper left corner of the hold ----------
  var DOME = 2.05, RIM = 0.34;
  function hullPath(u, o, top) {      // o: how far outside the places, in places
    var w = R.W * u, h = R.H * u, r = (1.32 + o) * u, t = -top * u - o * u, tr = (2.1 + o) * u;
    return 'M' + -o * u + ' ' + (t + tr) + ' Q' + -o * u + ' ' + t + ' ' + (tr - o * u) + ' ' + t + ' H' + (w + o * u - tr) + ' Q' + (w + o * u) + ' ' + t + ' ' + (w + o * u) + ' ' + (t + tr) + ' V' + (h + o * u - r) + ' Q' + (w + o * u) + ' ' + (h + o * u) + ' ' + (w + o * u - r) + ' ' + (h + o * u) + ' H' + (r - o * u) + ' Q' + -o * u + ' ' + (h + o * u) + ' ' + -o * u + ' ' + (h + o * u - r) + 'Z';
  }
  function body(u) {
    var m = 1.2 * u, w = R.W * u, h = R.H * u;
    return K.pic('body' + u, w + m * 2, h + DOME * u + m * 2, function (c) {
      c.translate(m, m + DOME * u); var x, y, i;
      c.save(); c.shadowColor = 'rgba(20,20,60,.45)'; c.shadowBlur = u * 0.6; c.shadowOffsetY = u * 0.15; P(c, hullPath(u, RIM, DOME), '#f4f7fb'); c.restore();
      P(c, hullPath(u, RIM, DOME), (function () { var g = c.createLinearGradient(-RIM * u, 0, w + RIM * u, 0); g.addColorStop(0, '#c4cfdf'); g.addColorStop(0.12, '#fff'); g.addColorStop(0.75, '#f4f7fb'); g.addColorStop(1, '#a9b7cd'); return g; })());
      P(c, hullPath(u, RIM * 0.55, DOME), null, '#ff7a5c', u * 0.1);
      P(c, hullPath(u, 0.1, DOME), '#8fa0bd');
      // the hold: soft padding with ribs and rivets
      c.save(); c.clip(new Path2D('M' + -u * 0.05 + ' ' + -u * 0.05 + ' H' + (w + u * 0.05) + ' V' + (h + u * 0.05 - u * 1.3) + ' Q' + (w + u * 0.05) + ' ' + (h + u * 0.05) + ' ' + (w - u * 1.25) + ' ' + (h + u * 0.05) + ' H' + u * 1.25 + ' Q' + -u * 0.05 + ' ' + (h + u * 0.05) + ' ' + -u * 0.05 + ' ' + (h - u * 1.25) + 'Z')); c.fillStyle = lin(c, 0, h, '#38508a', '#2c3c70', '#232c58'); c.fillRect(-u, -u, w + u * 2, h + u * 2);
      for (y = 0; y < R.H; y++) for (x = 0; x < R.W; x++) if (R.hull(x, y)) { B(c, x * u + u * 0.05, y * u + u * 0.05, u * 0.9, u * 0.9, u * 0.17, (x + y) % 2 ? 'rgba(255,255,255,.055)' : 'rgba(255,255,255,.085)'); }
      for (i = 0; i < 4; i++) { B(c, (i * 2 + 1) * u - u * 0.03, -u, u * 0.06, h + u, 0, 'rgba(10,15,45,.16)'); }
      [0, 1].forEach(function (s) { P(c, 'M' + (s ? w + u * 0.05 : -u * 0.05) + ' ' + (h - u) + ' H' + (s ? w - u : u) + ' V' + (h + u * 0.1), '#8fa0bd'); P(c, 'M' + (s ? w - u * 0.12 : u * 0.12) + ' ' + (h - u * 0.9) + ' L' + (s ? w - u * 0.9 : u * 0.9) + ' ' + (h - u * 0.12), null, 'rgba(255,255,255,.35)', u * 0.06); });
      c.restore();
      // the flight deck above the hold
      c.save(); c.clip(new Path2D(hullPath(u, 0.05, DOME - 0.1))); c.fillStyle = lin(c, -DOME * u, 0, '#ffe7b8', '#ffd08a'); c.fillRect(-u, -DOME * u - u, w + 2 * u, (DOME + 1) * u); for (i = 0; i < 18; i++) B(c, i * u * 0.5, -DOME * u - u, u * 0.22, DOME * u + u, 0, 'rgba(255,255,255,.22)'); c.restore();
      B(c, -u * 0.08, -u * 0.13, w + u * 0.16, u * 0.17, u * 0.05, '#6b7a99'); for (i = 0; i < 16; i++) D(c, (i + 0.5) * u * 0.5, -u * 0.045, u * 0.03, '#c9d4e8');
      for (i = 0; i < 12; i++) both(function (s) { D(c, w / 2 + s * (w / 2 + RIM * u * 0.86), (i + 0.4) * u, u * 0.035, '#9aa9c2'); });
    });
  }
  function wing(u, long) {      // the left one, its root at the right edge
    return K.pic('wing' + u + Math.round(long), long + u, u * 5, function (c) {
      var L = long, y = u * 2.2; P(c, 'M' + (L + u) + ' ' + (y - u * 0.55) + ' L' + u * 0.5 + ' ' + (y + u * 0.02) + ' Q' + u * 0.1 + ' ' + (y + u * 0.2) + ' ' + u * 0.5 + ' ' + (y + u * 0.35) + ' L' + (L + u) + ' ' + (y + u * 0.75) + 'Z', lin(c, y - u * 0.5, y + u * 0.7, '#fff', '#dfe7f2', '#93a4c0'));
      P(c, 'M' + (L + u) + ' ' + (y + u * 0.5) + ' L' + u * 0.7 + ' ' + (y + u * 0.27), null, '#ff7a5c', u * 0.12); P(c, 'M' + u * 0.45 + ' ' + (y + u * 0.2) + ' L' + u * 0.2 + ' ' + (y - u * 0.75) + ' L' + u * 0.75 + ' ' + (y - u * 0.02) + 'Z', '#ff7a5c');
      if (L > u * 2.4) { var x = L - u * 1.7, r = u * 0.82, cy = y + u * 0.95; P(c, 'M' + (x - u * 0.25) + ' ' + y + ' L' + (x - u * 0.18) + ' ' + (cy - r * 0.6) + ' H' + (x + u * 0.18) + ' L' + (x + u * 0.25) + ' ' + y + 'Z', '#b9c6da'); D(c, x, cy, r, '#8496b5'); D(c, x, cy, r * 0.9, '#eef3fa'); D(c, x, cy, r * 0.7, '#3a4468'); D(c, x, cy, r * 0.6, '#ff9a3e'); D(c, x, cy, r * 0.42, '#ffe27a'); D(c, x, cy, r * 0.2, '#fff'); }
    });
  }
  // The pilot: a cat with a cap. look: -1, 0, 1 where it looks; fear: big eyes
  function pilot(look, fear, size) {
    return A.unit('pilot' + look + (fear ? 'f' : ''), 150, 150, size, function (c) {
      D(c, 0, 0, 74, '#c98a3a'); D(c, 0, 0, 68, '#8fd4f7'); c.save(); c.beginPath(); c.arc(0, 0, 68, 0, 7); c.clip();
      [[-50, 40, 22], [-20, 52, 26], [40, 44, 24]].forEach(function (q) { D(c, q[0], q[1], q[2], '#fff'); }); P(c, 'M-50 80 Q-46 30 0 30 Q46 30 50 80Z', '#2f3f7a'); P(c, 'M-14 32 L0 54 L14 32Z', '#fff'); P(c, 'M-4 40 h8 l5 30 h-18Z', '#ff5a6e');
      c.translate(look * 5, 4); both(function (s) { P(c, 'M' + s * 36 + ' -4 L' + s * 34 + ' -44 L' + s * 10 + ' -26Z', '#f09a4a'); P(c, 'M' + s * 31 + ' -12 L' + s * 30 + ' -34 L' + s * 16 + ' -22Z', '#ffc9b0'); }); O(c, 0, 4, 41, 34, '#f7a857'); O(c, look * 5, 18, 21, 15, '#fff4e4');
      both(function (s) { var e = fear ? 12 : 9.5; O(c, s * 17 + look * 5, 0, e, e * 1.1, '#fff'); O(c, s * 17 + look * 9, fear ? 0 : 1, fear ? 5 : 6.4, fear ? 5.5 : 7.6, INK); D(c, s * 17 + look * 9 - 2, -2, 2.1, '#fff'); P(c, 'M' + (s * 32 + look * 3) + ' 14 L' + s * 50 + ' 10 M' + (s * 32 + look * 3) + ' 20 L' + s * 49 + ' 23', null, INK, 2); });
      O(c, look * 6, 11, 5, 3.6, '#e2607a'); if (fear) O(c, look * 6, 24, 6, 7.5, '#7a2a3a'); else P(c, 'M' + (look * 6 - 9) + ' 17 q4.5 6 9 0 q4.5 6 9 0', null, INK, 2.6);
      P(c, 'M-34 -22 Q-46 -52 0 -56 Q46 -52 34 -22 Q0 -34 -34 -22Z', '#fff'); P(c, 'M-35 -21 Q0 -34 35 -21 L33 -12 Q0 -24 -33 -12Z', INK); P(c, 'M-30 -14 Q0 -26 30 -14 Q24 -3 0 -5 Q-24 -3 -30 -14Z', '#3b3560'); P(c, 'M-15 -34 L0 -29 L15 -34 M0 -40 V-28', null, '#ffc93f', 5); c.restore();
      A.ring(c, 0, 0, 71, '#ffd98a', 6);
    });
  }
  // The gauge: a little plane that leans the way it is going to bank, and a lamp for each bag left before that.
  function gauge(dir, left, of, size, lit) {
    return A.unit('gauge' + dir + left + '-' + of + (lit ? 'l' : ''), 150, 150, size, function (c) {
      var hot = left <= 1; D(c, 0, 0, 74, '#5a6787'); D(c, 0, 0, 67, INK); c.save(); c.beginPath(); c.arc(0, -4, 48, 0, 7); c.clip(); c.save(); c.translate(0, -4); c.rotate(dir * 0.42); c.fillStyle = hot ? '#ff9a5c' : '#5ac0f2'; c.fillRect(-80, -80, 160, 160); c.fillStyle = hot ? '#c94b3a' : '#a8743c'; c.fillRect(-80, 7, 160, 90); c.fillStyle = '#fff'; c.fillRect(-80, 5, 160, 4);
      P(c, 'M-42 0 H-13 A13 13 0 0 1 13 0 H42 V7 H12 A13 13 0 0 1 -12 7 H-42Z', '#fff', INK, 4); P(c, 'M-3 -12 L0 -29 L3 -12Z', '#fff', INK, 3); c.restore(); c.restore(); A.ring(c, 0, -4, 49, '#8fa0bd', 4);
      for (var i = 0; i < of; i++) { var a = Math.PI * 0.5 + (i - (of - 1) / 2) * 0.34; D(c, Math.cos(a) * 58, -2 + Math.sin(a) * 58, 7, i < left ? hot ? '#ff5a4a' : '#ffd23f' : '#4a4670'); }
      P(c, 'M' + dir * 44 + ' 30 L' + dir * 66 + ' 40 L' + dir * 50 + ' 58Z', lit ? '#fff' : hot ? '#ff5a4a' : '#ffd23f', INK, 4);
    });
  }
  function chevron(dir, u) { return A.unit('chev' + dir, 70, 100, u, function (c) { P(c, 'M' + -dir * 16 + ' -34 L' + dir * 16 + ' 0 L' + -dir * 16 + ' 34', null, '#ffb52e', 17); }); }
  function glass(u) { return A.unit('glass', 170, 170, u, function (c) { D(c, 0, 0, 80, '#c98a3a'); D(c, 0, 0, 74, '#6d4a2c'); D(c, 0, 0, 74, 'rgba(255,240,210,.2)'); A.ring(c, 0, 0, 77, '#ffd98a', 5); }); }

  root.Draw = { SKY: SKY, PORTS: PORTS, sky: sky, cloud: cloud, bag: bag, put: put, body: body, wing: wing, pilot: pilot, gauge: gauge, chevron: chevron, glass: glass, DOME: DOME, RIM: RIM, hullPath: hullPath };
})(window);
return window.Draw;
},
basket: function (window) {
/* All in One Basket: how everything looks. Rows are painted once per kind and look, everything that moves is a ready-made picture. */
(function (root) {
  'use strict';
  var A = root.Art, K = root.PlayKit, P = A.P, D = A.D, O = A.O, B = A.R, lin = A.lin, both = A.both, INK = '#33224a';
  // One look per stretch of road: field and its stripe, flowers and their stems, bushes, soil of the yard, tarmac, edge of the road
  var LOOK = [
    { field: '#c9a9ec', row: '#a67fd9', bloom: ['#7a4fc4', '#9468dc', '#b48cf0'], stem: '#6f9a6a', bush: ['#8a5fd0', '#6a44ad'], soil: '#f3d9a8', soil2: '#e6c48a', road: '#6d6285', line: '#fff0c9', kerb: '#e9dcf5' },
    { field: '#ffd45e', row: '#f0b52e', bloom: ['#ff9a1f', '#ffb52e', '#fff0a8'], stem: '#7f9a3a', bush: ['#e8902a', '#b8651a'], soil: '#ffe9bd', soil2: '#f2cf92', road: '#7a6a72', line: '#fff', kerb: '#fff3cf' },
    { field: '#f29a7a', row: '#dd7a5c', bloom: ['#e0403f', '#ff6a55', '#ffd0a0'], stem: '#8f7a3a', bush: ['#c94b3a', '#98322c'], soil: '#ffdcb8', soil2: '#f0bd8c', road: '#6f5a68', line: '#ffe7b8', kerb: '#ffe0cc' },
    { field: '#e3f0fb', row: '#c9def2', bloom: ['#fff', '#b9d6f2', '#8fbde8'], stem: '#7fa0c0', bush: ['#7fb0cf', '#4f86ad'], soil: '#f5efe4', soil2: '#dccfbb', road: '#5f6d8c', line: '#fff', kerb: '#fff' },
    { field: '#4d58a8', row: '#3f4892', bloom: ['#8fa0ff', '#c9b3ff', '#ffe27a'], stem: '#2f5a7a', bush: ['#33408a', '#232d6b'], soil: '#8f86b8', soil2: '#7a70a5', road: '#2f3260', line: '#ffe27a', kerb: '#6f78c4' }
  ];
  function look(s) { return LOOK[Math.floor(s / 2) % LOOK.length]; }
  function outline(c, d, fill, w) { P(c, d, fill, INK, w || 5); }

  // ---------- rows: a strip `w` wide with place 0 at x = left; n makes each one a little different ----------
  function strip(kind, s, w, left, u, n, first, last) {
    var li = Math.floor(s / 2) % LOOK.length, key = [kind, li, n % 5, first ? 1 : 0, last ? 1 : 0, u, Math.round(w)].join('-');
    return K.pic('row' + key, w, u + 2, function (c) {
      var q = LOOK[li], i, x, r = function (k) { return A.rnd(k + (n % 5) * 71); };
      if (kind === 'road') {
        c.fillStyle = q.road; c.fillRect(0, 0, w, u + 2); for (i = 0; i < w / 26; i++) { c.globalAlpha = 0.1; O(c, r(i) * w, r(i + 50) * u, 5 + r(i + 9) * 16, 2, i % 2 ? '#fff' : '#000'); } c.globalAlpha = 1;
        c.fillStyle = q.kerb; if (last) c.fillRect(0, 0, w, u * 0.07); else for (x = (left % (u * 1.1)) - u * 1.1; x < w; x += u * 1.1) { c.globalAlpha = 0.55; B(c, x, 3, u * 0.55, u * 0.055, 1, q.line); } c.globalAlpha = 1; if (first) { c.fillStyle = q.kerb; c.fillRect(0, u * 0.93, w, u * 0.07 + 2); }
      } else if (kind === 'rail') {
        c.fillStyle = '#a7937f'; c.fillRect(0, 0, w, u + 2); for (i = 0; i < w / 5; i++) O(c, r(i) * w, r(i + 80) * u, 2.2, 1.6, i % 3 ? '#8a7766' : '#c9b8a2');
        for (x = (left % (u * 0.42)) - u; x < w; x += u * 0.42) B(c, x, u * 0.1, u * 0.2, u * 0.8, u * 0.04, '#6b4a35'); [0.24, 0.68].forEach(function (y) { c.fillStyle = INK; c.fillRect(0, u * (y + 0.07), w, u * 0.05); c.fillStyle = '#cfd6e4'; c.fillRect(0, u * y, w, u * 0.08); });
      } else if (kind === 'verge') {
        c.fillStyle = q.field; c.fillRect(0, 0, w, u + 2); c.fillStyle = q.row; c.fillRect(0, u * 0.82, w, u * 0.2 + 2); flowers(c, w, u, q, r, 0.5);
      } else {      // the farmyard and its mat: trodden soil between two fields
        c.fillStyle = q.field; c.fillRect(0, 0, w, u + 2); flowers(c, w, u, q, r, 1.6); var a = left - u * 0.25, z = 9.5 * u; c.fillStyle = q.soil; c.fillRect(a, 0, z, u + 2);
        for (i = 0; i < 16; i++) O(c, a + r(i) * z, r(i + 30) * u, 3 + r(i + 60) * 7, 2, q.soil2); for (i = 0; i < 9; i++) P(c, 'M' + (a + r(i + 11) * z) + ' ' + r(i + 41) * u + ' l' + (r(i) * 14 - 7) + ' ' + (r(i + 5) * 6 - 3), null, '#d9a441', 1.6);
        if (kind === 'mat') { B(c, left, u * 0.1, 9 * u, u * 0.84, u * 0.08, 'rgba(60,30,60,.25)'); for (i = 0; i < 18; i++) { c.fillStyle = i % 2 ? '#fff6e4' : '#ff6a5a'; c.fillRect(left + i * u / 2, u * 0.05, u / 2 + 0.5, u * 0.82); } c.strokeStyle = '#fff6e4'; c.lineWidth = u * 0.06; c.strokeRect(left + u * 0.05, u * 0.09, 8.9 * u, u * 0.74); }
      }
      // outside the nine places it is a little darker, so the way is easy to see
      if (kind !== 'mat' && kind !== 'yard') { c.fillStyle = 'rgba(40,20,70,.2)'; c.fillRect(0, 0, left, u + 2); c.fillRect(left + 9 * u, 0, w, u + 2); }
    });
  }
  function flowers(c, w, u, q, r, much) {
    for (var i = 0, n = w / u * 5 * much; i < n; i++) { var x = r(i + 3) * w, y = (0.2 + 0.75 * r(i + 200)) * u, h = u * (0.16 + 0.12 * r(i + 90)); P(c, 'M' + x + ' ' + y + ' v' + -h, null, q.stem, 1.4); for (var k = 0; k < 3; k++) D(c, x + (k % 2 ? 1 : -1) * u * 0.02, y - h + k * u * 0.055, u * 0.042, q.bloom[(i + k) % 3]); }
  }
  function bush(kind, s, u) {
    var q = look(s); return A.unit('bush' + kind + '-' + LOOK.indexOf(q), 110, 120, u, function (c) {
      O(c, 0, 42, 44, 10, 'rgba(50,20,60,.25)');
      if (kind === 1) { [[-20, 14, 28], [20, 14, 28], [0, -10, 32]].forEach(function (b) { D(c, b[0], b[1] + 6, b[2] + 2.5, INK); }); [[-20, 14, 28], [20, 14, 28], [0, -10, 32]].forEach(function (b) { D(c, b[0], b[1] + 6, b[2] - 1.5, q.bush[1]); D(c, b[0] - 3, b[1], b[2] - 7, q.bush[0]); }); for (var i = 0; i < 12; i++) D(c, -34 + A.rnd(i) * 68, -30 + A.rnd(i + 20) * 60, 4, q.bloom[i % 3]); }
      else if (kind === 2) { outline(c, 'M-42 -18 Q0 -34 42 -18 V34 Q0 46 -42 34Z', lin(c, -30, 40, '#ffe08a', '#f0b84a', '#c98a2a')); P(c, 'M-42 -2 Q0 -14 42 -2 M-42 18 Q0 8 42 18', null, '#a8651a', 4); O(c, 0, -20, 40, 11, '#ffeaa8'); for (i = 0; i < 9; i++) P(c, 'M' + (-34 + i * 8) + ' ' + (-20 + (i % 3) * 3) + ' l5 -5', null, '#d9a441', 2.4); }
      else { both(function (d) { B(c, d * 26 - 6, -26, 12, 66, 3, INK); B(c, d * 26 - 3.5, -23, 7, 60, 2, '#fff6e4'); }); [-8, 14].forEach(function (y) { B(c, -46, y - 2, 92, 15, 4, INK); B(c, -43, y + 1, 86, 9, 3, '#fff6e4'); }); D(c, -10, -16, 9, INK); D(c, -10, -16, 6.5, q.bloom[1]); D(c, 14, -20, 7, INK); D(c, 14, -20, 4.8, q.bloom[0]); }
    });
  }
  function egg(size, gold) { return A.unit('egg' + (gold ? 'g' : ''), 60, 72, size, function (c) { var d = 'M0 -30 C20 -30 25 2 24 10 C22 28 -22 28 -24 10 C-25 2 -20 -30 0 -30Z'; P(c, d, gold ? lin(c, -30, 26, '#fff2a0', '#ffc62e', '#d98a16') : lin(c, -30, 26, '#fff', '#fff6e6', '#e6cfae'), INK, 4.5); O(c, -9, -12, 5, 9, 'rgba(255,255,255,.9)', 0.3); if (gold) P(c, 'M8 -4 l3 7 7 1 -5 5 1 7 -6 -4 -6 4 1 -7 -5 -5 7 -1Z', '#fff8cf'); else [[8, -8], [13, 6], [-4, 12]].forEach(function (q) { D(c, q[0], q[1], 2, '#e0bf94'); }); }); }
  function nest(u) { return A.unit('nest', 100, 60, u, function (c) { O(c, 0, 8, 42, 18, 'rgba(60,30,40,.25)'); O(c, 0, 4, 40, 17, INK); O(c, 0, 4, 36.5, 14, '#c98a3a'); O(c, 0, 0, 26, 8, '#8a5a24'); for (var i = 0; i < 18; i++) { var a = i * 0.35; P(c, 'M' + Math.cos(a) * 30 + ' ' + (4 + Math.sin(a) * 12) + ' l' + (Math.cos(a + 1.2) * 14) + ' ' + Math.sin(a + 1.2) * 6, null, i % 2 ? '#ffd98a' : '#e6b050', 3); } }); }
  function corn(u) { return A.unit('corn', 80, 100, u, function (c) { O(c, 0, 40, 24, 7, 'rgba(60,30,40,.25)'); outline(c, 'M0 -42 Q22 -30 20 4 Q18 34 0 36 Q-18 34 -20 4 Q-22 -30 0 -42Z', '#ffcf3a'); for (var y = 0; y < 7; y++) for (var x = -1; x < 2; x++) D(c, x * 10, -28 + y * 9, 4.3, y % 2 ? '#ffe88a' : '#ffb52e'); outline(c, 'M-2 40 Q-34 30 -28 -8 Q-10 4 -2 40Z', '#66b84a', 4); outline(c, 'M2 40 Q34 30 28 -8 Q10 4 2 40Z', '#4f9e3c', 4); }); }

  // ---------- the hen, seen from behind (dir 0), from the front (2) or from the side (1, 3) ----------
  function hen(dir, pose, u) {      // pose: 0 standing, 1 in the air, 2 landing
    return A.unit('hen' + dir + pose, 130, 130, u * 1.06, function (c) {
      var side = dir === 1 || dir === 3; if (dir === 3) c.scale(-1, 1); if (pose === 2) { c.translate(0, 6); c.scale(1.07, 0.9); } if (pose === 1) { c.translate(0, -4); c.scale(0.96, 1.05); }
      var w = '#fffaf0', sh = '#e8d3c4', red = '#f0453f', or = '#ffa52e';
      both(function (s) { if (side) P(c, 'M' + s * 9 + ' 30 V44 h8', null, or, 5.5); else P(c, 'M' + s * 13 + ' 30 V44 m-7 3 l7 -3 7 3', null, or, 5.5); });
      if (side) {
        outline(c, 'M-26 4 Q-56 -10 -52 -32 Q-40 -30 -30 -18 Q-36 -34 -24 -36 Q-14 -24 -8 -12Z', sh); outline(c, 'M-34 6 Q-30 -20 0 -14 Q6 -44 24 -44 Q44 -42 40 -14 Q44 34 4 38 Q-34 38 -34 6Z', lin(c, -44, 38, w, w, sh));
        outline(c, pose === 1 ? 'M-20 2 Q-46 -14 -44 -30 Q-10 -28 8 4 Q0 16 -20 2Z' : 'M-22 4 Q-2 -6 12 6 Q8 26 -14 24 Q-26 20 -22 4Z', '#fff', 4); outline(c, 'M12 -42 Q8 -58 18 -56 Q20 -66 28 -56 Q38 -60 36 -44Z', red, 4); outline(c, 'M39 -30 L56 -23 L39 -16Z', or, 4); O(c, 38, -9, 5, 8, red); D(c, 29, -28, 5, INK); D(c, 28, -30, 1.7, '#fff'); O(c, 22, -17, 6, 4, 'rgba(255,120,120,.4)');
      } else {
        both(function (s) { outline(c, pose === 1 ? 'M' + s * 26 + ' -4 Q' + s * 62 + ' -34 ' + s * 58 + ' -6 Q' + s * 54 + ' 14 ' + s * 26 + ' 20Z' : 'M' + s * 28 + ' -8 Q' + s * 48 + ' 4 ' + s * 38 + ' 28 Q' + s * 28 + ' 30 ' + s * 24 + ' 20Z', w, 4.5); });
        outline(c, 'M0 -44 Q26 -44 27 -18 Q42 -4 38 16 Q34 38 0 38 Q-34 38 -38 16 Q-42 -4 -27 -18 Q-26 -44 0 -44Z', lin(c, -44, 38, w, w, sh)); outline(c, 'M-15 -41 Q-18 -56 -8 -53 Q0 -66 8 -53 Q18 -56 15 -41 Q0 -47 -15 -41Z', red, 4);
        if (dir === 0) { outline(c, 'M0 30 Q-22 22 -20 0 Q-8 4 0 -4 Q8 4 20 0 Q22 22 0 30Z', sh, 4); P(c, 'M0 26 V4 M-9 20 Q-12 12 -11 6 M9 20 Q12 12 11 6', null, '#cdb4a4', 3); }
        else { both(function (s) { D(c, s * 12, -22, 5, INK); D(c, s * 12 - 1.5, -24, 1.7, '#fff'); O(c, s * 20, -13, 5, 3.4, 'rgba(255,120,120,.45)'); }); outline(c, 'M-8 -17 H8 L0 -5Z', or, 4); O(c, 0, 0, 4.5, 6, red); }
      }
    });
  }
  function basket(u, back) {      // it sits on the hen: the rear half behind the eggs, the front half before them
    return A.unit('basket' + (back ? 'b' : 'f'), 100, 60, u, function (c) {
      if (back) { O(c, 0, -10, 35, 11, INK); O(c, 0, -10, 31, 8, '#8a4f24'); return; }
      outline(c, 'M-36 -10 Q0 8 36 -10 L28 20 Q0 28 -28 20Z', '#d9924a', 4.5); for (var i = -2; i <= 2; i++) P(c, 'M' + i * 13 + ' ' + (0 - Math.abs(i) * 3.4) + ' L' + i * 10 + ' 21', null, '#a8622a', 3); P(c, 'M-32 5 Q0 19 32 5', null, '#ffc98a', 3.4); P(c, 'M-36 -10 Q0 8 36 -10', null, '#f0b26a', 7);
    });
  }
  function fox(pose, u) {
    return A.unit('fox' + pose, 150, 150, u * 1.25, function (c) {
      var or = '#f07b2c', dk = '#b8501a'; O(c, 0, 54, 40, 9, 'rgba(50,20,60,.28)'); outline(c, 'M20 34 Q66 ' + (pose ? 34 : 20) + ' 62 ' + (pose ? -8 : -20) + ' Q40 -6 14 16Z', or); P(c, 'M62 ' + (pose ? -8 : -20) + ' Q50 0 48 10 Q58 16 62 ' + (pose ? 6 : 0) + 'Z', '#fff');
      both(function (s) { var up = (pose ? s : -s) * 5; P(c, 'M' + s * 17 + ' 34 V' + (50 + up), null, INK, 17); P(c, 'M' + s * 17 + ' 34 V' + (49 + up), null, '#5a2b1c', 9); });
      outline(c, 'M-26 10 Q-32 44 0 46 Q32 44 26 10Z', lin(c, 0, 46, or, dk)); O(c, 0, 28, 13, 14, '#ffe9d0');
      both(function (s) { outline(c, 'M' + s * 14 + ' -34 L' + s * 40 + ' -62 L' + s * 42 + ' -16Z', or); P(c, 'M' + s * 24 + ' -34 L' + s * 36 + ' -49 L' + s * 37 + ' -26Z', '#5a2b1c'); }); outline(c, 'M-44 -18 Q-34 -44 0 -42 Q34 -44 44 -18 Q36 0 14 10 L0 22 L-14 10 Q-36 0 -44 -18Z', or); P(c, 'M-40 -13 Q-20 -14 0 6 Q20 -14 40 -13 Q32 0 13 8 L0 19 L-13 8 Q-32 0 -40 -13Z', '#fff3e2');
      both(function (s) { P(c, 'M' + s * 8 + ' -20 L' + s * 28 + ' -28 Q' + s * 28 + ' -14 ' + s * 14 + ' -13Z', '#ffe27a', INK, 3); O(c, s * 17, -19, 3, 5, INK); P(c, 'M' + s * 6 + ' -25 L' + s * 28 + ' -33', null, INK, 5); }); O(c, 0, 14, 6.5, 5, INK); P(c, 'M-12 14 L-8 22 L-4 18 M12 14 L8 22 L4 18', '#fff', INK, 2.4);
    });
  }

  // ---------- traffic, driving to the right, len places long ----------
  var PAINT = [['#ff5a5a', '#c4343f'], ['#36b5a8', '#1f8079'], ['#ffc23a', '#d08a16'], ['#5a9cf0', '#2f68b8']];
  function wheel(c, x, y, r) { D(c, x, y, r, INK); D(c, x, y, r * 0.55, '#dfe5ef'); D(c, x, y, r * 0.2, INK); }
  function driver(c, x, y, k, color, kind) { c.save(); c.translate(x, y); c.scale(k, k); both(function (s) { if (kind) P(c, 'M' + s * 13 + ' -4 L' + s * 13 + ' -20 L' + s * 3 + ' -13Z', color, INK, 3); else { D(c, s * 11, -11, 6.5, INK); D(c, s * 11, -11, 4, color); } }); D(c, 0, 0, 15.5, INK); D(c, 0, 0, 12.5, color); O(c, 3, 5, 7, 5, '#fff3e2'); both(function (s) { D(c, 3 + s * 5, -2, 2.2, INK); }); O(c, 3, 3, 2.4, 1.8, INK); c.restore(); }
  var MADE = {
    moped: function (c, q) { wheel(c, -30, 28, 13); wheel(c, 32, 28, 13); outline(c, 'M-44 20 Q-42 0 -22 2 H2 L8 18 H16 L20 -14 H30 L38 22 H24 L16 26 H-20 L-26 16Z', q[0]); B(c, -49, -24, 30, 25, 4, INK); B(c, -46, -21, 24, 19, 3, '#fff6e4'); D(c, -34, -12, 5, q[0]); P(c, 'M4 -2 L22 -14', null, INK, 9); outline(c, 'M-14 2 Q-14 -22 0 -22 Q12 -20 10 2Z', '#7a6cf0', 4); driver(c, 2, -34, 0.95, '#c9c4d9'); P(c, 'M-12 -38 Q-12 -53 3 -53 Q17 -52 17 -38Z', q[0], INK, 4); P(c, 'M18 -16 H32', null, INK, 5); D(c, 37, -4, 5, '#fff6b0'); },
    car: function (c, q) { outline(c, 'M-80 24 Q-86 -6 -58 -8 Q-44 -42 -10 -42 H14 Q36 -40 46 -10 Q82 -8 80 24 Q78 30 70 30 H-72Z', lin(c, -42, 30, q[0], q[0], q[1])); outline(c, 'M-44 -9 Q-34 -32 -8 -32 V-9Z M2 -32 H12 Q26 -30 34 -9 H2Z', '#cdeffa', 4); c.save(); c.beginPath(); c.rect(3, -32, 30, 22); c.clip(); driver(c, 15, -14, 0.85, '#f7a857', 1); c.restore(); P(c, 'M-72 10 H72', null, 'rgba(255,255,255,.35)', 4); D(c, 74, 4, 6, '#fff6b0'); D(c, -77, 4, 5, '#ff9a8a'); wheel(c, -46, 30, 16); wheel(c, 46, 30, 16); },
    tractor: function (c, q) { outline(c, 'M-6 -4 H60 Q80 -2 80 14 V24 H-6Z', lin(c, -4, 24, q[0], q[1])); B(c, 50, -36, 9, 34, 3, INK); outline(c, 'M-56 -52 H4 L10 14 H-60Z', q[0]); outline(c, 'M-46 -43 H-4 L0 -6 H-46Z', '#cdeffa', 4); driver(c, -22, -16, 1, '#ffa9c1'); B(c, -62, -58, 72, 11, 5, INK); B(c, -58, -55, 64, 6, 3, '#fff'); P(c, 'M18 6 H68 M18 14 H68', null, 'rgba(0,0,0,.25)', 3); D(c, 79, 6, 5, '#fff6b0'); wheel(c, -48, 14, 34); for (var i = 0; i < 8; i++) { c.save(); c.translate(-48, 14); c.rotate(i * 0.785); B(c, -4, -37, 8, 9, 2, INK); c.restore(); } wheel(c, 56, 30, 17); },
    van: function (c, q) { outline(c, 'M-104 30 V-44 Q-104 -56 -92 -56 H44 Q72 -54 82 -14 Q106 -10 106 8 V30Z', lin(c, -56, 30, '#fff6e4', '#fff6e4', '#e0c9b0')); P(c, 'M-102 6 H104 V28 H-102Z', q[0]); outline(c, 'M46 -44 Q62 -40 70 -14 H46Z', '#cdeffa', 4); driver(c, 54, -20, 0.75, '#66c556'); outline(c, 'M-86 -40 H22 V-8 H-86Z', '#5a3a4a', 4); for (var i = 0; i < 6; i++) { P(c, 'M' + (-90 + i * 19.5) + ' -46 h19.5 v12 q-9.7 9 -19.5 0Z', i % 2 ? '#fff' : q[0], INK, 2.5); } [[-62, '#ff9ad1'], [-32, '#fff0a8'], [-2, '#9be8d0']].forEach(function (e) { P(c, 'M' + (e[0] - 8) + ' -18 L' + e[0] + ' -4 L' + (e[0] + 8) + ' -18Z', '#e6a75a'); D(c, e[0], -21, 8.5, e[1]); }); P(c, 'M-50 -58 l9 -14 9 14Z', '#e6a75a', INK, 3); D(c, -41, -74, 9, INK); D(c, -41, -74, 6.5, '#ff9ad1'); D(c, 100, 8, 6, '#fff6b0'); wheel(c, -64, 30, 17); wheel(c, 64, 30, 17); },
    bus: function (c, q) { outline(c, 'M-162 30 V-46 Q-162 -58 -148 -58 H138 Q160 -56 163 -20 V30Z', lin(c, -58, 30, q[0], q[0], q[1])); P(c, 'M-160 -4 H161 V6 H-160Z', '#fff6e4'); for (var i = 0; i < 6; i++) { outline(c, 'M' + (-148 + i * 45) + ' -44 h35 v32 h-35Z', '#cdeffa', 4); c.save(); c.beginPath(); c.rect(-146 + i * 45, -42, 31, 28); c.clip(); driver(c, -131 + i * 45, -18, 0.82, ['#fff', '#a96b40', '#ffa9c1', '#a3b1c4', '#ffb93c', '#66c556'][i], i % 2); c.restore(); } outline(c, 'M126 -44 H138 Q148 -42 151 -10 H126Z', '#cdeffa', 4); D(c, 157, 10, 6, '#fff6b0'); D(c, -156, 14, 5, '#ff9a8a'); wheel(c, -104, 30, 18); wheel(c, 98, 30, 18); },
    racer: function (c, q) { outline(c, 'M-84 20 L-88 -22 H-66 L-58 2 H-20 Q-4 -20 22 -2 L82 12 Q90 26 76 28 H-76Z', lin(c, -22, 28, q[0], q[1])); B(c, -92, -30, 36, 11, 3, INK); B(c, -89, -27, 30, 5, 2, '#fff'); driver(c, 0, -14, 1, '#ffb93c', 1); P(c, 'M-15 -18 Q-14 -34 1 -34 Q17 -33 16 -18Z', '#fff', INK, 4); D(c, 40, 13, 12, '#fff'); c.fillStyle = INK; c.font = '900 17px ' + A.FONT; c.textAlign = 'center'; c.fillText('1', 40, 19); P(c, 'M-56 10 H-14', null, '#fff', 5); wheel(c, -54, 28, 18); wheel(c, 60, 29, 16); }
  };
  function car(name, lk, len, u) { return A.unit('car' + name + lk, len * 100 + 24, 180, u, function (c) { O(c, 0, 45, len * 50, 7, 'rgba(30,10,50,.3)'); MADE[name](c, PAINT[lk]); }); }
  function train(lk, u, part) {      // part 0: the engine, 1: a wagon; four places each, driving to the right
    return A.unit('train' + lk + part, 430, 190, u, function (c) {
      var q = PAINT[(lk + 1) % 4], i; O(c, 0, 45, 200, 7, 'rgba(30,10,50,.3)');
      if (!part) { outline(c, 'M-196 30 V-60 H-86 V-34 H96 Q188 -34 196 30Z', lin(c, -60, 30, q[0], q[0], q[1])); B(c, -206, -74, 130, 16, 6, INK); B(c, -202, -71, 122, 9, 4, '#ffc23a'); outline(c, 'M-176 -48 H-108 V-14 H-176Z', '#cdeffa', 4); driver(c, -140, -22, 1, '#fff', 0); outline(c, 'M66 -36 L58 -72 H104 L94 -36Z', INK); B(c, 60, -80, 42, 12, 4, '#ffc23a'); outline(c, 'M-20 -34 Q0 -60 22 -34Z', '#ffc23a', 4); P(c, 'M-84 -6 H170', null, '#ffc23a', 7); D(c, 182, -6, 10, INK); D(c, 182, -6, 7, '#fff6b0'); outline(c, 'M150 30 L214 44 H150Z', '#ffc23a', 4); }
      else { outline(c, 'M-196 30 V-56 Q-196 -64 -186 -64 H186 Q196 -64 196 -56 V30Z', lin(c, -64, 30, '#fff6e4', '#e6d0b8')); P(c, 'M-194 2 H194 V28 H-194Z', q[0]); for (i = 0; i < 5; i++) { outline(c, 'M' + (-178 + i * 73) + ' -48 h58 v40 h-58Z', '#cdeffa', 4); if (i !== 2) driver(c, -149 + i * 73, -18, 1, ['#f7a857', '#a96b40', '', '#ffa9c1', '#a3b1c4'][i], i % 2); } }
      for (i = 0; i < 4; i++) wheel(c, -140 + i * 92, 32, 17); if (!part) P(c, 'M-140 32 H136', null, '#dfe5ef', 6);
    });
  }
  function signal(lit, u) { return A.unit('signal' + lit, 70, 150, u, function (c) { B(c, -5, -30, 10, 92, 3, INK); outline(c, 'M-26 -64 H26 V-28 H-26Z', '#4a3a5e'); D(c, -12, -46, 9.5, lit === 1 ? '#ff4a3a' : '#7a3a4a'); D(c, 12, -46, 9.5, lit === 2 ? '#ff4a3a' : '#7a3a4a'); P(c, 'M-22 -14 L22 4 M22 -14 L-22 4', null, INK, 13); P(c, 'M-22 -14 L22 4 M22 -14 L-22 4', null, '#fff', 7); }); }
  function stall(u) {      // the farm shop beside the mat
    return A.unit('stall', 250, 260, u, function (c) {
      O(c, 0, 92, 105, 14, 'rgba(50,20,60,.28)'); both(function (s) { B(c, s * 86 - 7, -60, 14, 150, 3, INK); B(c, s * 86 - 4, -58, 8, 146, 2, '#e6b87a'); }); outline(c, 'M-100 24 H100 V90 H-100Z', '#d9924a'); P(c, 'M-98 46 H98 M-98 68 H98', null, '#a8622a', 4); B(c, -108, 14, 216, 16, 5, INK); B(c, -104, 17, 208, 9, 3, '#f0b26a');
      for (var i = 0; i < 8; i++) P(c, 'M' + (-112 + i * 28) + ' -100 h28 v44 q-14 14 -28 0Z', i % 2 ? '#fff6e4' : '#ff6a5a', INK, 4); B(c, -114, -108, 228, 14, 5, INK);
      c.save(); c.translate(0, -14); both(function (s) { D(c, s * 17, -24, 10, INK); D(c, s * 17, -24, 7, '#a96b40'); }); D(c, 0, 0, 29, INK); D(c, 0, 0, 25, '#a96b40'); O(c, 0, 9, 13, 10, '#efc89c'); O(c, 0, 4, 5, 3.6, INK); both(function (s) { D(c, s * 10, -5, 3.6, INK); }); P(c, 'M-26 -13 Q0 -42 26 -13 Q0 -22 -26 -13Z', '#fff', INK, 4); c.restore();
      [-66, -44, 50, 72].forEach(function (x, n) { A.put(c, egg(44), x, 4 - n % 2 * 3, 1); });
    });
  }
  function splat(u) { return A.unit('splat', 110, 80, u, function (c) { P(c, 'M-40 4 Q-46 -22 -18 -20 Q-4 -34 16 -22 Q46 -26 42 0 Q50 22 22 20 Q0 32 -18 20 Q-42 26 -40 4Z', '#fff', 'rgba(60,30,60,.25)', 3); D(c, 2, -2, 14, '#ffb52e'); O(c, -3, -7, 5, 3.4, '#fff3b0'); }); }
  function feather(u) { return A.unit('feather', 60, 60, u, function (c) { P(c, 'M-18 20 Q-20 -10 14 -22 Q22 4 -10 16Z', '#fff', INK, 3); P(c, 'M-20 24 Q-4 6 10 -16', null, '#d9c0b0', 2.6); }); }
  function heart(size) { return A.unit('heart', 60, 56, size, function (c) { P(c, 'M0 22 C-36 -4 -20 -30 0 -11 C20 -30 36 -4 0 22Z', '#ff5a6e', '#fff', 4); }); }

  root.Draw = { LOOK: LOOK, look: look, strip: strip, bush: bush, egg: egg, nest: nest, corn: corn, hen: hen, basket: basket, fox: fox, car: car, train: train, signal: signal, stall: stall, splat: splat, feather: feather, heart: heart };
})(window);
return window.Draw;
},
dust: function (window) {
/* Dust Bunny pictures, all drawn in code. Every thing is painted once inside a circle of radius 1. */
(function (root) {
  'use strict';
  var K = root.ActionKit, INK = '#33284a', T = Math.PI * 2, c = null;
  // short names: every shape gets a fill and a dark edge (e = edge width, 0 = none)
  function edge(e) { if (e === 0) return; c.strokeStyle = INK; c.lineWidth = e || 0.075; c.stroke(); }
  function O(x, y, r, col, ry, a, e) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, ry || r, a || 0, 0, T); c.fill(); edge(e); }
  function B(x, y, w, h, r, col, e) { c.fillStyle = col; K.box(c, x, y, w, h, r); c.fill(); edge(e); }
  function P(col, pts, e) { c.fillStyle = col; c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); edge(e); }
  function L(col, w, pts) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.stroke(); }
  function C(col, w, x, y, r, a, b) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); }
  function shine(x, y, r, a) { O(x, y, r, 'rgba(255,255,255,.45)', r * 0.5, a == null ? -0.7 : a, 0); }
  function eyes(x, y, gap, r) { [-1, 1].forEach(function (k) { O(x + k * gap, y, r, INK, 0, 0, 0); O(x + k * gap - r * 0.3, y - r * 0.35, r * 0.35, '#fff', 0, 0, 0); }); }
  // a car from above, nose to the right
  function auto(col, len, wid, van) {
    [[-0.55, 1], [0.5, 1], [-0.55, -1], [0.5, -1]].forEach(function (w) { B(w[0] * len - 0.16, w[1] * wid - 0.09, 0.32, 0.18, 0.06, '#2a2733', 0); });
    B(-len, -wid, len * 2, wid * 2, 0.2, col);
    if (van) { B(-len * 0.88, -wid * 0.78, len * 1.25, wid * 1.56, 0.08, 'rgba(255,255,255,.55)', 0.04); B(len * 0.5, -wid * 0.78, len * 0.22, wid * 1.56, 0.08, '#bfe6f5', 0.04); }
    else { B(-len * 0.62, -wid * 0.76, len * 1.12, wid * 1.52, 0.16, '#bfe6f5', 0.05); B(-len * 0.4, -wid * 0.72, len * 0.62, wid * 1.44, 0.1, col, 0.04); }
    O(len * 0.93, -wid * 0.65, 0.09, '#fff3b0', 0, 0, 0); O(len * 0.93, wid * 0.65, 0.09, '#fff3b0', 0, 0, 0);
  }
  function roof(col, dark, x, y, w, h) { P(col, [[x - w, y], [x, y - h], [x + w, y]]); P(dark, [[x, y - h], [x + w, y], [x + w * 0.62, y]], 0); P('rgba(0,0,0,0)', [[x - w, y], [x, y - h], [x + w, y]]); }
  function win(x, y, w, h) { B(x - w / 2, y - h / 2, w, h, 0.03, '#ffe9a3', 0.045); L(INK, 0.03, [[x, y - h / 2], [x, y + h / 2]]); }
  function leaf(x, y, r, col) { [[0, 0, 1], [-0.62, 0.3, 0.68], [0.62, 0.32, 0.68], [-0.35, -0.5, 0.66], [0.42, -0.42, 0.66]].forEach(function (b) { O(x + b[0] * r, y + b[1] * r, r * b[2], col, 0, 0, 0.16); }); [[0, 0, 1], [-0.62, 0.3, 0.68], [0.62, 0.32, 0.68], [-0.35, -0.5, 0.66], [0.42, -0.42, 0.66]].forEach(function (b) { O(x + b[0] * r, y + b[1] * r, r * b[2], col, 0, 0, 0); }); O(x - r * 0.35, y - r * 0.45, r * 0.42, 'rgba(255,255,255,.2)', 0, 0, 0); }

  var A = {
    crumb: function () { P('#e3ad62', [[-0.8, 0.1], [-0.4, -0.7], [0.3, -0.8], [0.85, -0.1], [0.5, 0.7], [-0.3, 0.75]], 0.12); O(-0.2, -0.2, 0.17, '#c2863c', 0, 0, 0); O(0.3, 0.2, 0.14, '#c2863c', 0, 0, 0); },
    pea: function () { O(0, 0, 0.85, '#8fce4c', 0, 0, 0.12); shine(-0.3, -0.35, 0.28); },
    bead: function () { O(0, 0, 0.85, '#ff6fa8', 0, 0, 0.12); O(0, 0, 0.27, INK, 0, 0, 0); shine(-0.42, -0.45, 0.2); },
    button: function () { O(0, 0, 0.92, '#4bb7d8', 0, 0, 0.1); O(0, 0, 0.62, '#7bd3ea', 0, 0, 0.05); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (p) { O(p[0] * 0.2, p[1] * 0.2, 0.1, INK, 0, 0, 0); }); },
    die: function () { B(-0.75, -0.75, 1.5, 1.5, 0.28, '#fff', 0.1); [[-1, -1], [1, 1], [0, 0], [1, -1], [-1, 1]].forEach(function (p) { O(p[0] * 0.4, p[1] * 0.4, 0.14, '#e2483d', 0, 0, 0); }); },
    coin: function () { O(0, 0, 0.92, '#f2b430', 0, 0, 0.1); O(0, 0, 0.66, '#ffd766', 0, 0, 0.05); P('#e09a1c', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { var a = i * T / 10 - T / 4, r = i % 2 ? 0.2 : 0.45; return [Math.cos(a) * r, Math.sin(a) * r]; }), 0); shine(-0.45, -0.5, 0.24); },
    ladybird: function () { O(0.6, 0, 0.32, INK, 0, 0, 0); O(-0.08, 0, 0.75, '#e8402f', 0.66, 0, 0.09); L(INK, 0.08, [[-0.8, 0], [0.55, 0]]); [[-0.35, 0.3], [0.2, 0.33], [-0.35, -0.3], [0.2, -0.33]].forEach(function (p) { O(p[0], p[1], 0.13, INK, 0, 0, 0); }); O(0.72, -0.13, 0.07, '#fff', 0, 0, 0); O(0.72, 0.13, 0.07, '#fff', 0, 0, 0); },
    clip: function () { [[INK, 0.24], ['#c8d3e0', 0.12]].forEach(function (s) { c.strokeStyle = s[0]; c.lineWidth = s[1]; c.beginPath(); c.moveTo(-0.3, 0.45); c.lineTo(-0.3, -0.5); c.arc(0, -0.5, 0.3, Math.PI, 0); c.lineTo(0.3, 0.55); c.arc(-0.08, 0.55, 0.38, 0, Math.PI); c.lineTo(-0.46, -0.3); c.stroke(); }); },
    brick: function () { B(-0.95, -0.6, 1.9, 1.2, 0.12, '#e8402f', 0.09); for (var i = 0; i < 6; i++) O(-0.6 + (i % 3) * 0.6, i < 3 ? -0.27 : 0.27, 0.19, '#ff6d58', 0, 0, 0.05); },
    marble: function () { O(0, 0, 0.88, '#7cc4f0', 0, 0, 0.1); P('#2c62b8', [[-0.6, 0.25], [0, -0.35], [0.62, -0.3], [0.1, 0.3]], 0); P('#ffd04a', [[-0.4, 0.5], [0.05, 0.02], [0.55, 0.1], [0.05, 0.6]], 0); shine(-0.35, -0.45, 0.26); },
    key: function () { L(INK, 0.32, [[-0.2, 0], [0.9, 0]]); L(INK, 0.24, [[0.6, 0], [0.6, 0.35]]); L(INK, 0.24, [[0.85, 0], [0.85, 0.35]]); O(-0.5, 0, 0.45, '#f0c040', 0, 0, 0.09); O(-0.55, 0, 0.18, INK, 0, 0, 0); L('#f0c040', 0.17, [[-0.1, 0], [0.88, 0]]); L('#f0c040', 0.11, [[0.6, 0], [0.6, 0.32]]); L('#f0c040', 0.11, [[0.85, 0], [0.85, 0.32]]); },
    candy: function () { P('#ffb3d1', [[-0.45, 0], [-1, -0.42], [-0.92, 0.42]]); P('#ffb3d1', [[0.45, 0], [1, -0.42], [0.92, 0.42]]); O(0, 0, 0.54, '#ff5c98', 0, 0, 0.09); C('#fff', 0.12, 0, 0.1, 0.27, 3.4, 5.9); shine(-0.2, -0.28, 0.13); },
    crayon: function () { B(-0.9, -0.22, 1.35, 0.44, 0.08, '#8a5be0', 0.08); P('#b18cf5', [[0.45, -0.2], [0.95, 0], [0.45, 0.2]], 0.08); B(-0.66, -0.2, 0.8, 0.4, 0.02, '#e4d8ff', 0); L(INK, 0.05, [[-0.55, 0], [0.02, 0]]); },
    toycar: function () { auto('#ffb52e', 0.92, 0.5); }, car: function () { auto('#e5533d', 0.95, 0.46); }, car2: function () { auto('#3f8fd8', 0.95, 0.46); }, car3: function () { auto('#5bb974', 0.95, 0.46); },
    van: function () { auto('#8c6bd6', 0.96, 0.46, 1); },
    bus: function () { B(-1, -0.3, 2, 0.6, 0.1, '#e8402f', 0.05); B(-0.92, -0.23, 1.7, 0.46, 0.05, '#fff', 0.03); for (var i = 0; i < 6; i++) B(-0.85 + i * 0.27, -0.16, 0.18, 0.32, 0.03, '#ffd2c7', 0); B(0.82, -0.24, 0.13, 0.48, 0.03, '#bfe6f5', 0.03); },
    spoon: function () { L(INK, 0.24, [[-0.95, 0], [0.3, 0]]); L('#d5dde8', 0.13, [[-0.94, 0], [0.3, 0]]); O(0.58, 0, 0.4, '#d5dde8', 0.27, 0, 0.07); O(0.6, 0, 0.26, '#aebbcc', 0.16, 0, 0); },
    card: function () { B(-0.62, -0.88, 1.24, 1.76, 0.12, '#fff', 0.08); P('#e8402f', [[0, 0.42], [-0.4, -0.05], [-0.2, -0.32], [0, -0.14], [0.2, -0.32], [0.4, -0.05]], 0); O(-0.42, -0.65, 0.08, '#e8402f', 0, 0, 0); O(0.42, 0.65, 0.08, '#e8402f', 0, 0, 0); },
    mouse: function () { c.strokeStyle = '#d97f8f'; c.lineWidth = 0.09; c.beginPath(); c.moveTo(-0.5, 0); c.quadraticCurveTo(-0.8, -0.35, -1.1, 0.05); c.stroke(); O(-0.05, 0, 0.6, '#a9a3b8', 0.42, 0, 0.08); O(0.3, -0.33, 0.2, '#f2b5c0', 0, 0, 0.07); O(0.3, 0.33, 0.2, '#f2b5c0', 0, 0, 0.07); O(0.6, 0, 0.09, '#e8637a', 0, 0, 0); O(0.42, -0.12, 0.05, INK, 0, 0, 0); O(0.42, 0.12, 0.05, INK, 0, 0, 0); },
    sock: function () { function shape() { c.beginPath(); c.moveTo(-0.32, -0.92); c.lineTo(0.35, -0.92); c.lineTo(0.35, 0.1); c.quadraticCurveTo(0.9, 0.25, 0.85, 0.62); c.quadraticCurveTo(0.75, 0.92, 0.3, 0.86); c.lineTo(-0.1, 0.72); c.quadraticCurveTo(-0.42, 0.5, -0.32, -0.92); c.closePath(); } shape(); c.fillStyle = '#4fc0a8'; c.fill(); c.save(); c.clip(); [-0.55, -0.15, 0.25].forEach(function (y) { B(-1, y, 2, 0.17, 0, '#fff', 0); }); O(0.75, 0.62, 0.35, '#ff8a5c', 0, 0, 0); B(-1, -1, 2, 0.24, 0, '#ff8a5c', 0); c.restore(); shape(); edge(0.08); },
    remote: function () { B(-0.95, -0.34, 1.9, 0.68, 0.16, '#3d3a52', 0.07); O(-0.68, 0, 0.12, '#ff5145', 0, 0, 0); for (var i = 0; i < 8; i++) O(-0.3 + (i % 4) * 0.28, i < 4 ? -0.13 : 0.13, 0.08, '#cfd0e4', 0, 0, 0); },
    mug: function () { C(INK, 0.32, 0.62, 0.05, 0.28, -1.5, 1.6); C('#ff8a5c', 0.17, 0.62, 0.05, 0.28, -1.5, 1.6); B(-0.72, -0.6, 1.3, 1.35, 0.25, '#ff8a5c'); O(-0.07, -0.55, 0.65, '#ffb494', 0.2); O(-0.07, -0.53, 0.5, '#6b3f2a', 0.13, 0, 0); P('#fff', [[-0.07, 0.45], [-0.36, 0.12], [-0.2, -0.06], [-0.07, 0.06], [0.06, -0.06], [0.22, 0.12]], 0); },
    ball: function () { O(0, 0, 0.92, '#fff', 0, 0, 0.08); ['#ff5145', '#ffc531', '#3f9fe0'].forEach(function (col, i) { c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 0.88, i * T / 3, i * T / 3 + T / 6); c.fill(); }); O(0, 0, 0.16, '#fff', 0, 0, 0.05); shine(-0.4, -0.5, 0.22); },
    plate: function () { O(0, 0, 0.95, '#f6f8ff', 0, 0, 0.06); O(0, 0, 0.78, '#7fb7ea', 0, 0, 0); O(0, 0, 0.7, '#f6f8ff', 0, 0, 0); O(0, 0, 0.5, '#e4e9f7', 0, 0, 0.03); },
    book: function () { B(-0.78, -0.95, 1.56, 1.9, 0.08, '#7a4fd0', 0.07); B(-0.78, -0.95, 0.26, 1.9, 0.05, '#5c36ab', 0); B(-0.36, -0.65, 0.98, 0.5, 0.05, '#ffe28a', 0.04); L('#c9b1ff', 0.07, [[-0.3, 0.35], [0.55, 0.35]]); L('#c9b1ff', 0.07, [[-0.3, 0.55], [0.3, 0.55]]); },
    slipper: function () { B(-0.95, -0.45, 1.9, 0.9, 0.45, '#e9a9c4'); B(-0.05, -0.45, 1, 0.9, 0.42, '#ff7bab'); O(0.95, 0, 0.17, '#fff', 0, 0, 0.05); O(0.45, -0.15, 0.07, INK, 0, 0, 0); O(0.45, 0.15, 0.07, INK, 0, 0, 0); },
    teddy: function () { [[-0.55, 0.65], [0.55, 0.65], [-0.62, 0.05], [0.62, 0.05]].forEach(function (p) { O(p[0], p[1], 0.27, '#b9793f'); }); O(0, 0.38, 0.55, '#c98a4d'); O(0, 0.42, 0.33, '#efcf9d', 0, 0, 0); O(-0.4, -0.72, 0.2, '#b9793f'); O(0.4, -0.72, 0.2, '#b9793f'); O(0, -0.38, 0.52, '#c98a4d', 0.46); O(0, -0.24, 0.22, '#efcf9d', 0.17, 0, 0); eyes(0, -0.45, 0.22, 0.08); O(0, -0.3, 0.08, INK, 0.06, 0, 0); },
    plant: function () { [[-0.9, 0], [-0.45, -0.7], [0, -0.95], [0.45, -0.7], [0.9, 0]].forEach(function (p) { c.save(); c.translate(0, 0.2); c.rotate(Math.atan2(p[1] - 0.2, p[0])); O(0.52, 0, 0.5, '#4fae5b', 0.17); L('#357f44', 0.04, [[0.1, 0], [0.9, 0]]); c.restore(); }); P('#e0774a', [[-0.45, 0.2], [0.45, 0.2], [0.32, 0.95], [-0.32, 0.95]]); B(-0.52, 0.1, 1.04, 0.22, 0.05, '#f08e60'); },
    cushion: function () { c.beginPath(); c.moveTo(-0.9, -0.9); c.quadraticCurveTo(0, -0.68, 0.9, -0.9); c.quadraticCurveTo(0.68, 0, 0.9, 0.9); c.quadraticCurveTo(0, 0.68, -0.9, 0.9); c.quadraticCurveTo(-0.68, 0, -0.9, -0.9); c.fillStyle = '#ffc94d'; c.fill(); edge(); [[-0.35, -0.35], [0.35, -0.35], [0, 0], [-0.35, 0.35], [0.35, 0.35]].forEach(function (p) { O(p[0], p[1], 0.13, '#ff8a5c', 0, 0, 0); }); },
    hedgehog: function () { P('#6d5240', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19].map(function (i) { var a = 0.7 + i * (T - 1.4) / 19, r = i % 2 ? 0.95 : 0.7; return [Math.cos(a) * r - 0.1, Math.sin(a) * r * 0.78]; }), 0.06); O(0.52, 0, 0.42, '#e8c79c', 0.32); O(0.93, 0, 0.1, INK, 0, 0, 0); O(0.62, -0.15, 0.06, INK, 0, 0, 0); O(0.62, 0.15, 0.06, INK, 0, 0, 0); },
    guitar: function () { L(INK, 0.23, [[0.1, 0], [0.98, 0]]); L('#7a4a2c', 0.14, [[0.1, 0], [0.96, 0]]); O(-0.5, 0, 0.46, '#e29a45', 0.44); O(0.02, 0, 0.32, '#e29a45', 0.31); B(-0.5, -0.24, 0.5, 0.48, 0.1, '#e29a45', 0); O(-0.16, 0, 0.15, INK, 0, 0, 0); L('#fff', 0.03, [[-0.7, 0], [0.96, 0]]); B(-0.76, -0.16, 0.1, 0.32, 0.02, '#7a4a2c', 0); },
    stool: function () { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (p) { L(INK, 0.24, [[0, 0], [p[0] * 0.72, p[1] * 0.72]]); }); O(0, 0, 0.72, '#d58f52'); O(0, 0, 0.5, '#e8ab6e', 0, 0, 0.04); },
    lamp: function () { L(INK, 0.16, [[0, 0], [0, 0.85]]); L('#c9a05c', 0.08, [[0, 0], [0, 0.85]]); O(0, 0.86, 0.42, '#c9a05c', 0.13); P('#ffe48c', [[-0.35, -0.95], [0.35, -0.95], [0.72, 0.1], [-0.72, 0.1]]); P('#fff3c4', [[-0.12, -0.92], [0.12, -0.92], [0.26, 0.07], [-0.26, 0.07]], 0); },
    armchair: function () { B(-0.85, -0.95, 1.7, 1.3, 0.35, '#3fa39a'); B(-0.98, -0.25, 0.45, 1.1, 0.2, '#55bdb3'); B(0.53, -0.25, 0.45, 1.1, 0.2, '#55bdb3'); B(-0.55, 0, 1.1, 0.72, 0.15, '#7ad6cc'); },
    flower: function () { L('#3f9448', 0.14, [[0, 0.1], [0, 0.95]]); O(0.25, 0.65, 0.26, '#5cbb62', 0.12, -0.6, 0.05); for (var i = 0; i < 6; i++) O(Math.cos(i * T / 6) * 0.42, -0.3 + Math.sin(i * T / 6) * 0.42, 0.28, '#ff86b6', 0, 0, 0.06); O(0, -0.3, 0.27, '#ffd34d', 0, 0, 0.06); },
    gnome: function () { B(-0.5, 0.15, 1, 0.8, 0.25, '#3f7fd0'); O(0, 0, 0.42, '#f6c9a0'); P('#fff', [[-0.45, 0.02], [0.45, 0.02], [0.3, 0.55], [0, 0.78], [-0.3, 0.55]], 0.06); O(0, 0.02, 0.13, '#f0a07a', 0, 0, 0.05); P('#e8402f', [[-0.52, -0.12], [0.08, -1], [0.52, -0.12]]); eyes(0, -0.05, 0.2, 0.06); },
    pot: function () { P('#d2693c', [[-0.62, -0.35], [0.62, -0.35], [0.42, 0.8], [-0.42, 0.8]]); B(-0.75, -0.62, 1.5, 0.36, 0.08, '#e8855a'); O(0, -0.6, 0.55, '#5a3a2a', 0.13, 0, 0.04); leaf(0, -0.75, 0.22, '#69bf5c'); },
    hen: function () { P('#e9ddcb', [[-0.4, -0.25], [-1, -0.42], [-0.85, 0], [-1, 0.42], [-0.4, 0.25]]); O(0, 0, 0.6, '#fffaf0', 0.48); O(-0.08, 0.2, 0.32, '#eadfcd', 0.18, 0.2, 0.04); O(0.55, 0, 0.27, '#fffaf0'); P('#f7a823', [[0.78, -0.12], [1.02, 0], [0.78, 0.12]], 0.05); L('#e8402f', 0.15, [[0.35, 0], [0.62, 0]]); O(0.65, -0.15, 0.05, INK, 0, 0, 0); O(0.65, 0.15, 0.05, INK, 0, 0, 0); },
    can: function () { C(INK, 0.22, -0.55, 0.05, 0.33, 1.4, 5); C('#58b0dd', 0.11, -0.55, 0.05, 0.33, 1.4, 5); P('#58b0dd', [[0.3, 0.3], [0.8, -0.5], [0.98, -0.38], [0.5, 0.6]]); O(0.88, -0.45, 0.2, '#8fd2f2', 0.1, 0.6); B(-0.52, -0.4, 0.95, 1.05, 0.1, '#58b0dd'); O(-0.05, -0.4, 0.47, '#2f6f97', 0.13); },
    bush: function () { leaf(0, 0.05, 0.6, '#57ad53'); [[-0.3, 0.1], [0.3, 0.35], [0.25, -0.35], [-0.45, -0.3]].forEach(function (p) { O(p[0], p[1], 0.1, '#ff6f91', 0, 0, 0.04); }); },
    barrow: function () { L(INK, 0.17, [[-0.95, -0.4], [0.2, 0.25]]); O(0.6, 0.55, 0.33, '#3b3548'); O(0.6, 0.55, 0.13, '#c9cfdb', 0, 0, 0); P('#e8402f', [[-0.7, -0.35], [0.95, -0.4], [0.55, 0.35], [-0.35, 0.35]]); leaf(0.1, -0.5, 0.26, '#b9854d'); L(INK, 0.13, [[-0.35, 0.35], [-0.5, 0.85]]); },
    grill: function () { L(INK, 0.12, [[-0.3, 0.2], [-0.6, 0.95]]); L(INK, 0.12, [[0.3, 0.2], [0.6, 0.95]]); O(0, 0, 0.8, '#454058', 0.6); O(0, -0.12, 0.72, '#f0703a', 0.36); [-0.4, -0.13, 0.14, 0.4].forEach(function (x) { L(INK, 0.05, [[x, -0.42], [x, 0.18]]); }); L('#a5522d', 0.16, [[-0.35, -0.1], [0.05, -0.2]]); L('#a5522d', 0.16, [[0.05, 0.05], [0.42, -0.08]]); },
    kennel: function () { B(-0.7, -0.15, 1.4, 1.05, 0.05, '#e8b06a'); O(0, 0.45, 0.33, INK, 0.42, 0, 0); roof('#d5483c', '#b0362c', 0, -0.08, 0.95, 0.8); P('#fff', [[-0.16, -0.32], [0.16, -0.32], [0.16, -0.22], [-0.16, -0.22]], 0); },
    bike: function () { [-0.58, 0.58].forEach(function (x) { C(INK, 0.09, x, 0.3, 0.38, 0, T); O(x, 0.3, 0.06, INK, 0, 0, 0); }); L('#e8402f', 0.11, [[-0.58, 0.3], [-0.22, -0.25], [0.35, -0.25], [0, 0.3], [-0.58, 0.3]]); L('#e8402f', 0.11, [[-0.22, -0.25], [0, 0.3]]); L('#e8402f', 0.11, [[0.58, 0.3], [0.3, -0.5]]); L(INK, 0.1, [[0.18, -0.52], [0.45, -0.5]]); L(INK, 0.13, [[-0.4, -0.42], [-0.1, -0.42]]); },
    pool: function () { O(0, 0, 0.95, '#ff9d5c', 0.88, 0, 0.06); O(0, 0, 0.82, '#ffe08a', 0.75, 0, 0); O(0, 0, 0.72, '#62c7ee', 0.65, 0, 0.04); C('rgba(255,255,255,.7)', 0.05, -0.2, 0, 0.25, 3.5, 5.8); C('rgba(255,255,255,.7)', 0.05, 0.3, 0.3, 0.2, 3.5, 5.8); O(0.2, -0.2, 0.18, '#ffd23e', 0.15, 0, 0.04); O(0.33, -0.33, 0.11, '#ffd23e', 0, 0, 0.04); },
    tree: function () { B(-0.14, 0.2, 0.28, 0.75, 0.06, '#8a5a35'); leaf(0, -0.2, 0.52, '#3f9a55'); },
    bin: function () { P('#5c8f6a', [[-0.55, -0.4], [0.55, -0.4], [0.42, 0.95], [-0.42, 0.95]]); B(-0.68, -0.65, 1.36, 0.3, 0.12, '#79b088'); B(-0.18, -0.85, 0.36, 0.2, 0.06, '#79b088'); [-0.22, 0, 0.22].forEach(function (x) { L('#3f6b4b', 0.06, [[x, -0.15], [x * 0.85, 0.7]]); }); },
    bench: function () { L(INK, 0.12, [[-0.7, 0.1], [-0.7, 0.7]]); L(INK, 0.12, [[0.7, 0.1], [0.7, 0.7]]); [-0.5, -0.22, 0.12].forEach(function (y) { B(-0.95, y, 1.9, 0.22, 0.05, '#c98246', 0.05); }); },
    hydrant: function () { B(-0.42, -0.45, 0.84, 1.3, 0.12, '#e8402f'); O(0, -0.45, 0.45, '#ff6a55', 0.4); O(0, -0.9, 0.12, '#ffd34d'); O(-0.52, 0, 0.18, '#ffd34d'); O(0.52, 0, 0.18, '#ffd34d'); B(-0.6, 0.75, 1.2, 0.2, 0.05, '#b8291c'); },
    kiosk: function () { B(-0.75, -0.3, 1.5, 1.22, 0.05, '#fff1d0'); B(-0.52, 0, 1.04, 0.4, 0.03, '#58405f', 0.04); O(-0.2, 0.2, 0.12, '#ff9d5c', 0, 0, 0); O(0.15, 0.22, 0.1, '#8fce4c', 0, 0, 0); for (var i = 0; i < 6; i++) P(i % 2 ? '#fff' : '#ff5c6e', [[-0.62 + i * 0.207, -0.8], [-0.413 + i * 0.207, -0.8], [-0.633 + (i + 1) * 0.32 - 0.32 + 0.0, -0.2], [-0.95 + i * 0.317, -0.2]], 0.03); },
    fountain: function () { O(0, 0, 0.95, '#c9c3d6', 0, 0, 0.05); O(0, 0, 0.78, '#6fcaf0', 0, 0, 0.04); O(0, 0, 0.4, '#c9c3d6', 0, 0, 0.05); O(0, 0, 0.27, '#a9e4fb', 0, 0, 0.03); for (var i = 0; i < 8; i++) O(Math.cos(i * T / 8) * 0.56, Math.sin(i * T / 8) * 0.56, 0.07, '#fff', 0, 0, 0); },
    house: function () { B(0.35, -0.92, 0.22, 0.5, 0.02, '#a5523f', 0.05); B(-0.72, -0.12, 1.44, 1.05, 0.03, '#ffe3b8', 0.05); roof('#d95a45', '#b84634', 0, -0.1, 0.95, 0.75); win(-0.4, 0.25, 0.32, 0.34); win(0.42, 0.25, 0.32, 0.34); B(-0.14, 0.4, 0.28, 0.53, 0.04, '#5a86b8', 0.04); },
    house2: function () { B(-0.72, -0.12, 1.44, 1.05, 0.03, '#c5e2f0', 0.05); roof('#5f6fa8', '#4c598c', 0, -0.1, 0.95, 0.75); win(-0.38, 0.25, 0.34, 0.34); win(0.4, 0.25, 0.34, 0.34); B(-0.14, 0.4, 0.28, 0.53, 0.04, '#e8804f', 0.04); },
    shop: function () { B(-0.85, -0.85, 1.7, 1.75, 0.05, '#f6b6a0', 0.05); [-0.5, 0, 0.5].forEach(function (x) { win(x, -0.5, 0.28, 0.34); }); B(-0.7, 0.2, 0.75, 0.5, 0.03, '#bfe6f5', 0.04); B(0.25, 0.2, 0.35, 0.7, 0.03, '#7a4f3a', 0.04); for (var i = 0; i < 8; i++) B(-0.92 + i * 0.23, -0.12, 0.23, 0.28, 0.05, i % 2 ? '#fff' : '#3fa66b', 0.03); },
    mill: function () { P('#fff4dc', [[-0.32, -0.35], [0.32, -0.35], [0.5, 0.95], [-0.5, 0.95]], 0.05); P('#b84634', [[-0.4, -0.32], [0, -0.72], [0.4, -0.32]], 0.05); win(0, 0.25, 0.2, 0.24); B(-0.13, 0.6, 0.26, 0.35, 0.04, '#7a4f3a', 0.04); c.save(); c.translate(0, -0.32); c.rotate(0.5); for (var i = 0; i < 4; i++) { c.rotate(T / 4); B(0.08, 0.02, 0.62, 0.2, 0.02, '#f4d58c', 0.035); L(INK, 0.05, [[0, 0], [0.72, 0]]); } O(0, 0, 0.08, INK, 0, 0, 0); c.restore(); },
    church: function () { B(-0.15, -0.05, 1, 0.98, 0.02, '#fff8ea', 0.05); roof('#7c6a94', '#655479', 0.35, -0.02, 0.62, 0.42); B(-0.72, -0.35, 0.55, 1.28, 0.02, '#fffdf5', 0.05); P('#7c6a94', [[-0.8, -0.33], [-0.445, -0.98], [-0.09, -0.33]], 0.05); O(-0.445, -0.08, 0.14, '#ffe08a', 0, 0, 0.04); win(0.35, 0.35, 0.22, 0.42); B(-0.57, 0.5, 0.25, 0.43, 0.1, '#8a5a35', 0.04); },
    ship: function () { P('#3b6fb0', [[-0.95, -0.28], [0.55, -0.28], [1, 0], [0.55, 0.28], [-0.95, 0.28]], 0.05); P('#e9d3a4', [[-0.86, -0.18], [0.48, -0.18], [0.78, 0], [0.48, 0.18], [-0.86, 0.18]], 0.03); B(-0.62, -0.13, 0.7, 0.26, 0.04, '#fff', 0.03); O(-0.38, 0, 0.08, '#e8402f', 0, 0, 0.03); O(-0.12, 0, 0.08, '#e8402f', 0, 0, 0.03); },
    castle: function () { B(-0.7, -0.15, 1.4, 1.08, 0.02, '#cfc6d8', 0.05); [[-0.75, 0.5], [0.75, 0.5]].forEach(function (p) { B(p[0] - 0.2, -0.5, 0.4, 1.43, 0.02, '#ded7e6', 0.05); P('#4f7ec9', [[p[0] - 0.27, -0.48], [p[0], -0.98], [p[0] + 0.27, -0.48]], 0.05); win(p[0], -0.15, 0.13, 0.22); }); [-0.4, -0.13, 0.14].forEach(function (x) { B(x, -0.32, 0.18, 0.2, 0.01, '#cfc6d8', 0.04); }); B(-0.22, 0.35, 0.44, 0.58, 0.2, '#6b4630', 0.04); },
    hill: function () { c.beginPath(); c.moveTo(-0.98, 0.75); c.quadraticCurveTo(-0.6, -0.85, 0.1, -0.8); c.quadraticCurveTo(0.75, -0.6, 0.98, 0.75); c.closePath(); c.fillStyle = '#7cc05f'; c.fill(); edge(0.04); O(-0.2, -0.2, 0.4, 'rgba(255,255,255,.18)', 0.25, -0.4, 0); [[0.3, 0.1], [-0.5, 0.4], [0.55, 0.5]].forEach(function (p) { leaf(p[0], p[1], 0.12, '#3f9a55'); }); },
    stadium: function () { O(0, 0, 0.98, '#d8d3e2', 0.8, 0, 0.04); O(0, 0, 0.84, '#e2674f', 0.66, 0, 0.02); O(0, 0, 0.7, '#f2efe6', 0.53, 0, 0.02); B(-0.5, -0.32, 1, 0.64, 0.02, '#5cb85f', 0.02); L('#fff', 0.025, [[0, -0.32], [0, 0.32]]); C('#fff', 0.025, 0, 0, 0.12, 0, T); },
    mountain: function () { P('#8d86a8', [[-0.98, 0.85], [-0.4, -0.25], [-0.2, 0], [0.2, -0.95], [0.98, 0.85]], 0.04); P('#766f93', [[0.2, -0.95], [0.98, 0.85], [0.35, 0.85]], 0); P('#fff', [[-0.04, -0.42], [0.2, -0.95], [0.45, -0.4], [0.28, -0.5], [0.18, -0.32], [0.08, -0.5]], 0); }
  };
  // the cleaners, nose to the right
  var H = {
    robot: function () { B(-0.2, -0.97, 0.4, 1.94, 0.12, '#2d2a3a', 0); O(0, 0, 0.92, '#e9edf6', 0, 0, 0.05); O(0, 0, 0.72, '#cdd5e6', 0, 0, 0.03); O(-0.15, 0, 0.27, '#3b3a50', 0, 0, 0.03); O(-0.15, 0, 0.12, '#58e08c', 0, 0, 0); c.strokeStyle = '#2d2a3a'; c.lineWidth = 0.13; c.beginPath(); c.arc(0, 0, 0.88, -0.75, 0.75); c.stroke(); },
    cat: function () { c.strokeStyle = INK; c.lineWidth = 0.27; c.beginPath(); c.moveTo(-0.6, 0); c.quadraticCurveTo(-0.95, -0.1, -0.85, -0.55); c.stroke(); c.strokeStyle = '#f0923d'; c.lineWidth = 0.18; c.stroke(); [[0.35, 0.42], [0.35, -0.42], [-0.45, 0.42], [-0.45, -0.42]].forEach(function (p) { O(p[0], p[1], 0.2, '#fff', 0.13, 0, 0.05); }); O(-0.15, 0, 0.68, '#f0923d', 0.45, 0, 0.05); [-0.5, -0.22, 0.06].forEach(function (x) { L('#c96a1e', 0.09, [[x, -0.38], [x + 0.05, 0.02]]); }); P('#f0923d', [[0.42, -0.4], [0.35, -0.72], [0.72, -0.46]], 0.05); P('#f0923d', [[0.42, 0.4], [0.35, 0.72], [0.72, 0.46]], 0.05); O(0.56, 0, 0.42, '#f0923d', 0.44, 0, 0.05); O(0.8, 0, 0.17, '#fff', 0.22, 0, 0); O(0.93, 0, 0.06, '#ff7b8f', 0, 0, 0); },
    mower: function () { [[-0.6, 0.62], [-0.6, -0.62], [0.55, 0.55], [0.55, -0.55]].forEach(function (p, i) { B(p[0] - (i < 2 ? 0.28 : 0.2), p[1] - 0.14, i < 2 ? 0.56 : 0.4, 0.28, 0.08, '#2d2a3a', 0); }); B(-0.35, -0.85, 0.65, 1.7, 0.12, '#f2b32c', 0.05); B(-0.9, -0.42, 1.8, 0.84, 0.2, '#3fa455', 0.05); B(0.3, -0.33, 0.55, 0.66, 0.15, '#58c26f', 0.04); B(-0.62, -0.27, 0.5, 0.54, 0.12, '#2d2a3a', 0); C('#2d2a3a', 0.07, 0.1, 0, 0.2, 0, T); },
    sweeper: function () { [[-0.6, 0.5], [-0.6, -0.5], [0.45, 0.5], [0.45, -0.5]].forEach(function (p) { B(p[0] - 0.2, p[1] - 0.1, 0.4, 0.2, 0.05, '#2d2a3a', 0); }); [-0.42, 0.42].forEach(function (y) { for (var i = 0; i < 12; i++) L('#4d79b8', 0.05, [[0.72, y], [0.72 + Math.cos(i * T / 12) * 0.3, y + Math.sin(i * T / 12) * 0.3]]); O(0.72, y, 0.13, '#f2b32c', 0, 0, 0.03); }); B(-0.95, -0.48, 1.6, 0.96, 0.12, '#ff9b2f', 0.05); B(-0.85, -0.38, 0.95, 0.76, 0.08, '#fff', 0.03); B(0.25, -0.4, 0.28, 0.8, 0.08, '#bfe6f5', 0.04); [-0.6, -0.35, -0.1].forEach(function (x) { L('#ff9b2f', 0.09, [[x - 0.1, 0.33], [x + 0.1, -0.33]]); }); },
    ufo: function () { O(0, 0, 0.97, '#8f9bd0', 0, 0, 0.04); O(0, 0, 0.78, '#b9c3ea', 0, 0, 0.02); for (var i = 0; i < 10; i++) O(Math.cos(i * T / 10) * 0.87, Math.sin(i * T / 10) * 0.87, 0.07, i % 2 ? '#ffe066' : '#ff6f91', 0, 0, 0.02); O(0, 0, 0.46, '#6ee0c4', 0, 0, 0.04); shine(-0.18, -0.2, 0.14); }
  };
  function face(mode) {     // the cleaner's face sits on top, upright: angry, aiming or scared
    return function () {
      var wide = mode === 'flee' ? 0.17 : 0.14;
      [-1, 1].forEach(function (k) {
        O(k * 0.22, 0, wide, '#fff', wide * 1.15, 0, 0.035); O(k * 0.22 + (mode === 'flee' ? k * 0.02 : -k * 0.03), 0.02, mode === 'flee' ? 0.05 : 0.075, mode === 'aim' ? '#e8291c' : INK, 0, 0, 0);
        if (mode !== 'flee') L(INK, 0.075, [[k * 0.4, -0.23], [k * 0.08, -0.1]]);
      });
      if (mode === 'flee') O(0, 0.32, 0.11, INK, 0.14, 0, 0); else L(INK, 0.06, [[-0.16, 0.34], [0, 0.26], [0.16, 0.34]]);
    };
  }

  var UPRIGHT = {}; 'mug lamp plant teddy flower gnome pot can bush barrow grill kennel bike tree bin bench hydrant kiosk house house2 shop mill church castle hill mountain armchair'.split(' ').forEach(function (k) { UPRIGHT[k] = 1; });
  function use(fn) { return function (ctx) { c = ctx; fn(); }; }
  var BIG = { castle: 1, hill: 1, stadium: 1, mountain: 1, house: 1, shop: 1, church: 1, bus: 1, tree: 1, pool: 1, armchair: 1 };
  function item(kind) { return K.sprite('item-' + kind, 2.4, use(A[kind]), BIG[kind] ? 180 : 110); }
  function hunter(kind) { return K.sprite('hunter-' + kind, 2.4, use(H[kind]), 200); }
  function look(mode) { return K.sprite('face-' + mode, 1.4, use(face(mode)), 160); }
  // the same shape in one dark colour, to lie under a thing as its shadow
  function under(kind) { return K.sprite('under-' + kind, 2.4, function (x) { x.drawImage(item(kind).cv, -1.2, -1.2, 2.4, 2.4); x.globalCompositeOperation = 'source-in'; x.fillStyle = 'rgba(30,12,45,.26)'; x.fillRect(-1.2, -1.2, 2.4, 2.4); }, 50); }
  function shadow() { return K.sprite('shadow', 2.6, function (x) { var g = x.createRadialGradient(0, 0, 0.5, 0, 0, 1.25); g.addColorStop(0, 'rgba(20,10,40,.36)'); g.addColorStop(1, 'rgba(20,10,40,0)'); x.fillStyle = g; x.fillRect(-1.3, -1.3, 2.6, 2.6); }, 50); }

  // the bunny: a ball of fluff, then ears and face on top
  function hairs(x, n, r0, r1, w, cols, seed) {
    x.lineWidth = w; x.lineCap = 'round';
    for (var i = 0; i < n; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0; var a = seed / 4294967296 * T; seed = (seed * 1664525 + 1013904223) >>> 0; var k = seed / 4294967296, r = r0 + (r1 - r0) * k, b = 0.25 + k * 0.4;
      x.strokeStyle = cols[i % cols.length]; x.beginPath(); x.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); x.quadraticCurveTo(Math.cos(a + b * 0.3) * r, Math.sin(a + b * 0.3) * r, Math.cos(a + b) * r * 1.02, Math.sin(a + b) * r * 1.02); x.stroke();
    }
  }
  function fluff() { return K.sprite('fluff', 2.7, function (x) {
    hairs(x, 150, 0.98, 1.17, 0.035, ['#6f6690', '#8d84ad', '#a79fc4'], 7);
    var g = x.createRadialGradient(-0.3, -0.35, 0.1, 0, 0, 1.05); g.addColorStop(0, '#d9d2ec'); g.addColorStop(0.55, '#aaa1c9'); g.addColorStop(1, '#7c739f');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, T); x.fill();
    hairs(x, 210, 0.1, 0.98, 0.022, ['rgba(255,255,255,.4)', 'rgba(90,78,130,.4)', 'rgba(220,212,240,.5)'], 99);
  }, 150); }
  function ears() { return K.sprite('ears', 3.4, function (x) {
    [-1, 1].forEach(function (k) { x.save(); x.translate(k * 0.42, -0.85); x.rotate(k * 0.28);
      x.fillStyle = '#8d84ad'; x.beginPath(); x.ellipse(0, -0.28, 0.24, 0.56, 0, 0, T); x.fill(); x.strokeStyle = '#6f6690'; x.lineWidth = 0.05; x.stroke();
      x.fillStyle = '#f3a9c4'; x.beginPath(); x.ellipse(0, -0.26, 0.11, 0.38, 0, 0, T); x.fill(); x.restore(); });
  }, 110); }
  function bunnyFace(mood) { return K.sprite('bunny-' + mood, 1.7, function (x) { c = x;
    [-1, 1].forEach(function (k) {
      if (mood === 'ouch') { L(INK, 0.075, [[k * 0.42, -0.24], [k * 0.22, -0.12], [k * 0.42, 0]]); }
      else { O(k * 0.31, -0.12, 0.2, '#fff', 0.24, 0, 0.03); O(k * 0.29, -0.09, 0.115, INK, 0.14, 0, 0); O(k * 0.29 - 0.04, -0.15, 0.045, '#fff', 0, 0, 0); }
      O(k * 0.54, 0.16, 0.12, 'rgba(255,120,160,.55)', 0.08, 0, 0);
    });
    if (mood === 'eat') { O(0, 0.32, 0.2, '#7c2742', 0.22, 0, 0.04); O(0, 0.42, 0.13, '#ff7b9c', 0.09, 0, 0); B(-0.09, 0.12, 0.18, 0.13, 0.03, '#fff', 0.025); }
    else if (mood === 'ouch') O(0, 0.32, 0.12, INK, 0.1, 0, 0);
    else { C(INK, 0.045, -0.09, 0.2, 0.09, 0.1, 2.9); C(INK, 0.045, 0.09, 0.2, 0.09, 0.1, 2.9); B(-0.075, 0.28, 0.15, 0.13, 0.03, '#fff', 0.025); O(0, 0.15, 0.06, '#ff7b9c', 0.045, 0, 0); }
  }, 160); }

  // floors: one tile of 512 dots that repeats
  function floor(n) {
    var cv = K.canvas(512, 512), x = cv.getContext('2d'), s = 11, i, j;
    function rnd() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    // things near the edge are drawn on the other side as well, so the tile repeats without a seam
    function all(px, py, r, fn) { for (var a = -1; a < 2; a++) for (var b = -1; b < 2; b++) { var X = px + a * 512, Y = py + b * 512; if (X > -r && X < 512 + r && Y > -r && Y < 512 + r) { x.save(); x.translate(X, Y); fn(); x.restore(); } } }
    function blobs(count, r, cols) { for (var q = 0; q < count; q++) { var bx = rnd() * 512, by = rnd() * 512, br = r * (0.4 + rnd() * 0.6), col = cols[q % cols.length]; all(bx, by, br, function () { x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, br, br * 0.8, 0, 0, T); x.fill(); }); } }
    if (n === 0) {          // dark boards under the sofa
      for (i = 0; i < 4; i++) for (j = 0; j < 2; j++) {
        var off = i % 2 * 128; x.fillStyle = ['#a3694a', '#99603f', '#ad7350', '#9f6646'][(i * 3 + j) % 4];
        [j * 256 + off, j * 256 + off - 512].forEach(function (X) { x.fillRect(X, i * 128, 256, 128); });
      }
      for (i = 0; i < 4; i++) { x.fillStyle = 'rgba(50,20,20,.4)'; x.fillRect(0, i * 128, 512, 4); for (j = 0; j < 2; j++) x.fillRect(j * 256 + i % 2 * 128, i * 128, 4, 128);
        x.strokeStyle = 'rgba(70,30,20,.16)'; x.lineWidth = 3; for (j = 0; j < 4; j++) { x.beginPath(); x.moveTo(0, i * 128 + 25 + j * 26); x.bezierCurveTo(170, i * 128 + 10 + j * 28, 340, i * 128 + 42 + j * 24, 512, i * 128 + 25 + j * 26); x.stroke(); } }
    } else if (n === 1) {   // a woven rug
      x.fillStyle = '#d9785f'; x.fillRect(0, 0, 512, 512);
      for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) { x.save(); x.translate(128 + i * 256, 128 + j * 256); [[118, '#e9a26f'], [88, '#f6cf94'], [58, '#cf6350'], [28, '#f6cf94']].forEach(function (d) { x.fillStyle = d[1]; x.beginPath(); x.moveTo(0, -d[0]); x.lineTo(d[0], 0); x.lineTo(0, d[0]); x.lineTo(-d[0], 0); x.fill(); }); x.restore(); }
      x.fillStyle = 'rgba(90,20,30,.09)'; for (i = 0; i < 64; i++) { x.fillRect(0, i * 8, 512, 3); }
    } else if (n === 2) {   // the lawn
      x.fillStyle = '#7cc25a'; x.fillRect(0, 0, 512, 512); blobs(26, 80, ['#74ba52', '#84ca61', '#6fb44e']);
      for (i = 0; i < 90; i++) { var gx = rnd() * 512, gy = rnd() * 512; all(gx, gy, 20, function () { x.strokeStyle = 'rgba(50,120,50,.55)'; x.lineWidth = 3; x.beginPath(); x.moveTo(-6, -7); x.lineTo(-2, 4); x.moveTo(1, -11); x.lineTo(0, 4); x.moveTo(8, -6); x.lineTo(3, 4); x.stroke(); }); }
      for (i = 0; i < 16; i++) { var fx = rnd() * 512, fy = rnd() * 512; all(fx, fy, 20, function () { x.fillStyle = '#fff'; for (var p = 0; p < 5; p++) { x.beginPath(); x.arc(Math.cos(p * T / 5) * 5, Math.sin(p * T / 5) * 5, 4, 0, T); x.fill(); } x.fillStyle = '#ffd34d'; x.beginPath(); x.arc(0, 0, 3.4, 0, T); x.fill(); }); }
    } else if (n === 3) {   // streets and pavements
      x.fillStyle = '#cfc7bd'; x.fillRect(0, 0, 512, 512);
      x.fillStyle = 'rgba(120,105,110,.25)'; for (i = 0; i < 16; i++) { x.fillRect(i * 32, 0, 2, 512); x.fillRect(0, i * 32, 512, 2); }
      x.fillStyle = '#9ccb74'; K.box(x, 190, 190, 280, 280, 40); x.fill();
      x.fillStyle = '#6c6878'; x.fillRect(0, 26, 512, 108); x.fillRect(26, 0, 108, 512);
      x.fillStyle = '#efe9df'; x.fillRect(0, 20, 26, 6); x.fillRect(134, 20, 378, 6); x.fillRect(0, 134, 26, 6); x.fillRect(134, 134, 378, 6); x.fillRect(20, 134, 6, 378); x.fillRect(134, 134, 6, 378); x.fillRect(20, 0, 6, 20); x.fillRect(134, 0, 6, 20);
      x.fillStyle = '#ffe28a'; for (i = 0; i < 6; i++) { x.fillRect(158 + i * 60, 77, 32, 6); x.fillRect(77, 158 + i * 60, 6, 32); }
    } else {                // fields seen from high up
      x.fillStyle = '#8cc76a'; x.fillRect(0, 0, 512, 512);
      [[12, 12, 220, 150, '#e6cf6b'], [252, 12, 248, 220, '#79b558'], [12, 182, 220, 180, '#a8d67a'], [252, 252, 150, 248, '#d9b95c'], [422, 252, 78, 248, '#6cab52'], [12, 382, 220, 118, '#c5dd7d']].forEach(function (f, k) {
        x.fillStyle = f[4]; K.box(x, f[0], f[1], f[2], f[3], 14); x.fill(); x.save(); x.clip(); x.fillStyle = 'rgba(80,90,30,.13)'; for (i = 0; i < 40; i++) { if (k % 2) x.fillRect(f[0] + i * 14, f[1], 5, f[3]); else x.fillRect(f[0], f[1] + i * 14, f[2], 5); } x.restore();
      });
    }
    return cv;
  }
  root.Art = { item: item, hunter: hunter, look: look, shadow: shadow, under: under, fluff: fluff, ears: ears, face: bunnyFace, floor: floor, upright: UPRIGHT, kinds: Object.keys(A) };
})(window);
return window.Art;
},
fish: function (window) {
/* Fish in a Fish pictures, all drawn in code. A fish is 2 long (nose at x = 1), facing right.
 * Body and tail are two pictures, so the tail can wag without drawing anything new. */
(function (root) {
  'use strict';
  var K = root.ActionKit, INK = '#22304f', T = Math.PI * 2;
  // body colour, belly colour, fins; h = half height; b = where the belly is (x, y, radius)
  var FISH = {
    minnow: { col: '#7fd4e8', low: '#dff7fb', fin: '#3fa9cc', h: 0.42 },
    gold: { col: '#ff9a3d', low: '#ffe0b0', fin: '#f2642c', h: 0.62 },
    stripe: { col: '#ffd84a', low: '#fff5c4', fin: '#ef8f2a', h: 0.68, bands: '#3b4fa0' },
    puff: { col: '#b6d957', low: '#f8fbd8', fin: '#7ba83a', h: 0.72, spots: '#7ba83a' },
    piranha: { col: '#e2566b', low: '#ffc9b8', fin: '#a72f52', h: 0.7, teeth: 1 },
    tuna: { col: '#4e7fd1', low: '#e3ecfb', fin: '#2f559d', h: 0.56, back: '#345fae' },
    angler: { col: '#8a5fb8', low: '#dcc4f0', fin: '#5e3b8c', h: 0.76, teeth: 1, lamp: 1 },
    shark: { col: '#8496ad', low: '#f1f5fa', fin: '#5d6f88', h: 0.54, teeth: 1, shark: 1 },
    me: { col: '#ff7fae', low: '#ffe3ee', fin: '#e0437f', h: 0.72, me: 1 }
  };
  function outline(x, h) {
    x.beginPath(); x.moveTo(1, 0.02);
    x.bezierCurveTo(0.86, -h * 0.95, 0.25, -h * 1.12, -0.1, -h * 0.98); x.bezierCurveTo(-0.45, -h * 0.82, -0.62, -0.18, -0.66, 0);
    x.bezierCurveTo(-0.62, 0.2, -0.45, h * 0.9, -0.05, h); x.bezierCurveTo(0.35, h * 1.08, 0.85, h * 0.85, 1, 0.02); x.closePath();
  }
  function fin(x, col, pts) { x.fillStyle = col; x.beginPath(); x.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 4) x.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]); x.closePath(); x.fill(); x.stroke(); }
  // mood: 'calm' small and harmless, 'mad' can eat you, 'open' mouth open
  function body(kind, mood) { return K.sprite('fish-' + kind + mood, 2.7, function (x) {
    var f = FISH[kind], h = f.h, i; x.strokeStyle = INK; x.lineWidth = 0.065;
    if (f.shark) fin(x, f.fin, [-0.25, -h * 0.85, -0.12, -h * 2.1, -0.3, -h * 2.25, 0.2, -h * 1.6, 0.32, -h * 0.8]);
    else fin(x, f.fin, [-0.45, -h * 0.7, -0.45, -h * 1.75, -0.12, -h * 1.55, 0.3, -h * 1.5, 0.35, -h * 0.85]);
    fin(x, f.fin, [-0.3, h * 0.8, -0.5, h * 1.5, -0.28, h * 1.4, 0, h * 1.4, 0.06, h * 0.9]);
    outline(x, h); var g = x.createLinearGradient(0, -h, 0, h); g.addColorStop(0, f.back || f.col); g.addColorStop(0.42, f.col); g.addColorStop(0.72, f.low); g.addColorStop(1, f.low);
    x.fillStyle = g; x.fill(); x.save(); x.clip();
    if (f.bands) { x.fillStyle = f.bands; [-0.42, 0.42].forEach(function (b) { x.beginPath(); x.ellipse(b, -0.1, 0.09, h * 1.1, 0.15, 0, T); x.fill(); }); }
    if (f.spots) { x.fillStyle = f.spots; [[-0.4, -0.3], [-0.12, -0.5], [0.2, -0.55], [-0.2, -0.22], [0.12, -0.3]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], 0.07, 0, T); x.fill(); }); }
    x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.ellipse(0.1, -h * 0.72, 0.42, 0.07, 0.03, 0, T); x.fill();
    if (f.shark) { x.strokeStyle = f.fin; x.lineWidth = 0.05; for (i = 0; i < 3; i++) { x.beginPath(); x.arc(0.28 - i * 0.1, 0, 0.17, -0.7, 0.7); x.stroke(); } }
    x.restore();
    x.strokeStyle = INK; x.lineWidth = 0.065; outline(x, h); x.stroke();
    // mouth
    var open = mood === 'open' || (mood === 'mad' && f.teeth);
    if (open) {
      x.fillStyle = '#6d1f3e'; x.beginPath(); x.moveTo(1.02, -0.16); x.quadraticCurveTo(0.52, 0.02, 0.6, 0.14); x.quadraticCurveTo(0.72, 0.36, 0.94, 0.3); x.quadraticCurveTo(0.86, 0.08, 1.02, -0.16); x.fill(); x.stroke();
      if (f.teeth) { x.fillStyle = '#fff'; [[0.92, -0.1], [0.8, -0.05], [0.69, 0.01]].forEach(function (p) { x.beginPath(); x.moveTo(p[0] - 0.05, p[1]); x.lineTo(p[0] + 0.05, p[1] - 0.03); x.lineTo(p[0], p[1] + 0.13); x.fill(); }); }
    } else { x.lineWidth = 0.055; x.beginPath(); x.arc(0.84, 0.08, 0.13, 0.7, 2.9); x.stroke(); }
    // eye
    var ey = -h * 0.36, er = f.me ? 0.2 : mood === 'mad' ? 0.14 : 0.16;
    x.lineWidth = 0.045; x.fillStyle = '#fff'; x.beginPath(); x.arc(0.52, ey, er, 0, T); x.fill(); x.stroke();
    x.fillStyle = mood === 'mad' ? '#d3231b' : INK; x.beginPath(); x.arc(0.57, ey + 0.01, er * 0.56, 0, T); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(0.54, ey - er * 0.3, er * 0.22, 0, T); x.fill();
    if (mood === 'mad') { x.lineWidth = 0.09; x.beginPath(); x.moveTo(0.34, ey - 0.23); x.lineTo(0.72, ey - 0.08); x.stroke(); }
    if (f.me) {     // a napkin, ready for dinner, and rosy cheeks
      x.fillStyle = 'rgba(224,40,110,.35)'; x.beginPath(); x.ellipse(0.52, 0.17, 0.11, 0.07, 0, 0, T); x.fill();
      x.strokeStyle = INK; x.lineWidth = 0.05; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0.72, 0.36); x.lineTo(0.3, 0.3); x.lineTo(0.42, 0.86); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = '#e8402f'; [[0.45, 0.42], [0.58, 0.45], [0.45, 0.6]].forEach(function (p) { x.beginPath(); x.arc(p[0], p[1], 0.035, 0, T); x.fill(); });
    }
    if (f.lamp) { x.strokeStyle = f.fin; x.lineWidth = 0.06; x.beginPath(); x.moveTo(0.2, -h); x.quadraticCurveTo(0.6, -h * 1.75, 0.98, -h * 1.05); x.stroke(); x.fillStyle = '#fff6a0'; x.beginPath(); x.arc(0.99, -h * 0.98, 0.12, 0, T); x.fill(); x.strokeStyle = INK; x.lineWidth = 0.04; x.stroke(); }
  }, 120); }
  function tail(kind) { return K.sprite('tail-' + kind, 1.4, function (x) {      // joined at x = 0.4 of its own square
    var f = FISH[kind]; x.strokeStyle = INK; x.lineWidth = 0.065; x.fillStyle = f.fin; x.beginPath(); x.moveTo(0.5, -0.07); x.quadraticCurveTo(0.15, -0.12, -0.18, -0.5); x.quadraticCurveTo(-0.12, 0, -0.18, 0.5); x.quadraticCurveTo(0.15, 0.12, 0.5, 0.07); x.closePath(); x.fill(); x.stroke();
  }, 90); }
  // the belly as seen through the skin, behind what is in it
  function belly() { return K.sprite('belly', 1.1, function (x) { var g = x.createRadialGradient(-0.1, -0.12, 0.05, 0, 0, 0.5); g.addColorStop(0, '#fffdf2'); g.addColorStop(1, '#ffe08a'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 0.47, 0, T); x.fill(); x.strokeStyle = INK; x.lineWidth = 0.05; x.stroke(); }, 120); }
  function glow(n) { return K.sprite('glow' + n, 4, function (x) { var col = ['255,255,255', '255,214,70', '255,120,60', '255,70,160'][Math.min(3, n)], g = x.createRadialGradient(0, 0, 0.5, 0, 0, 1.9); g.addColorStop(0, 'rgba(' + col + ',.75)'); g.addColorStop(1, 'rgba(' + col + ',0)'); x.fillStyle = g; x.fillRect(-2, -2, 4, 4); }, 40); }

  function seeds(s) { return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  var WATER = [['#8fe3c9', '#2f9c93', '#17605f'], ['#7fe3f5', '#2a9ed0', '#15579a'], ['#5fbdf0', '#2467bd', '#122f74'], ['#3a63b5', '#1f2f78', '#0b1038']];
  // the water: drawn at half size and once per place
  function water(n, w, h) {
    var cv = K.canvas(w / 2, h / 2), x = cv.getContext('2d'), W = cv.width, H = cv.height, c = WATER[n], g = x.createLinearGradient(0, 0, 0, H), r = seeds(5 + n);
    g.addColorStop(0, c[0]); g.addColorStop(0.45, c[1]); g.addColorStop(1, c[2]); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (var i = 0; i < 7; i++) {
      var X = W * (i + r() * 0.8) / 6.5, wd = W * (0.04 + r() * 0.08); g = x.createLinearGradient(0, 0, 0, H * 0.8);
      g.addColorStop(0, 'rgba(255,255,235,' + (n === 3 ? 0.1 : 0.2) + ')'); g.addColorStop(1, 'rgba(255,255,235,0)'); x.fillStyle = g;
      x.beginPath(); x.moveTo(X, 0); x.lineTo(X + wd, 0); x.lineTo(X + wd * 2.4 - W * 0.18, H * 0.8); x.lineTo(X - W * 0.22, H * 0.8); x.fill();
    }
    return cv;
  }
  // plants and rocks along the bottom: a strip that repeats sideways. near: 0 far away, 1 close
  function strip(n, near, w) {
    var cv = K.canvas(w, 230), x = cv.getContext('2d'), r = seeds(n * 10 + near + 3), i;
    var dark = [['#2b8a80', '#1c6a66'], ['#2280bb', '#17548f'], ['#1d53a0', '#133a7c'], ['#1b2767', '#101848']][n][near];
    function twice(X, fn) { [X, X - w, X + w].forEach(function (px) { x.save(); x.translate(px, 230); fn(); x.restore(); }); }
    function lump(X, wd, hg) { twice(X, function () { x.beginPath(); x.moveTo(-wd, 2); x.bezierCurveTo(-wd * 0.8, -hg, wd * 0.6, -hg * 1.25, wd, 2); x.fill(); }); }
    x.fillStyle = x.strokeStyle = dark; x.lineCap = 'round'; x.fillRect(0, 222, w, 10);
    for (i = 0; i < 6; i++) lump(r() * w, 60 + r() * 90, 30 + r() * 60);
    var many = near ? 7 : 10;
    for (i = 0; i < many; i++) (function (X, hg, kind, lean) {
      twice(X, function () {
        if (n === 0 || (n === 2 && kind < 0.6) || (n === 3 && kind < 0.3)) { for (var k = -1; k < 2; k++) { x.lineWidth = 11 - Math.abs(k) * 3; x.beginPath(); x.moveTo(k * 9, 0); x.bezierCurveTo(k * 22 + 14, -hg * 0.35, k * 20 - 16, -hg * 0.65, k * 26 + lean, -hg * (1 - Math.abs(k) * 0.25)); x.stroke(); } }
        else if (n === 1) {
          if (kind < 0.5) { x.lineWidth = 13; (function br(l, a, px, py, d) { var qx = px + Math.sin(a) * l, qy = py - Math.cos(a) * l; x.lineWidth = 5 + d * 4; x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke(); if (d) { br(l * 0.72, a - 0.5, qx, qy, d - 1); br(l * 0.72, a + 0.45, qx, qy, d - 1); } })(hg * 0.36, 0, 0, 0, 3); }
          else { x.beginPath(); x.arc(0, -hg * 0.25, hg * 0.33, 0, T); x.fill(); x.fillRect(-9, -hg * 0.2, 18, hg * 0.2); }
        } else { x.beginPath(); x.moveTo(-26, 0); x.lineTo(-12, -hg); x.lineTo(6, -hg * 0.9); x.lineTo(28, 0); x.fill(); }
      });
    })(w * (i + r() * 0.7) / many, (near ? 90 : 120) + r() * 90, r(), (r() - 0.5) * 50);
    return cv;
  }
  function bubble() { return K.sprite('bubble', 2.2, function (x) { x.fillStyle = 'rgba(255,255,255,.16)'; x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 0.12; x.beginPath(); x.arc(0, 0, 0.95, 0, T); x.fill(); x.stroke(); x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.arc(-0.35, -0.38, 0.2, 0, T); x.fill(); }, 24); }
  root.Art = { FISH: FISH, body: body, tail: tail, belly: belly, glow: glow, water: water, strip: strip, bubble: bubble };
})(window);
return window.Art;
},
grumps: function (window) {
/* Beat the Grumps rules, no DOM. One square is 1 long.
 * Grumps come to pull the plug on the party. Musicians along the road cheer them up, but only on
 * the beats they play. The music goes round in 8 beats, and when different instruments reach the
 * same grump on the same beat it is a chord, which works much better than the notes one by one. */
(function (root) {
  'use strict';
  var kit = typeof module !== 'undefined' && module.exports ? require('../../shared/actionkit.js') : root.ActionKit;
  var COLS = 8, ROWS = 10, LIVES = 5, BEATS = 8, REST = 12, DEAF = 0.12;
  var CHORD = [0, 1, 1.8, 2.8, 4, 5, 6];        // how much a note is worth by how many instruments play together
  var BAND = {
    drum: { name: 'Frog', plays: 'drums', cost: 40, beats: [0, 4], range: 1.75, dmg: 7, all: true },
    bells: { name: 'Mouse', plays: 'bells', cost: 35, beats: [0, 2, 4, 6], range: 2.5, dmg: 4.5 },
    trumpet: { name: 'Rooster', plays: 'trumpet', cost: 60, beats: [2, 6], range: 3.3, dmg: 13 },
    bass: { name: 'Bear', plays: 'bass', cost: 70, beats: [1, 4], range: 2.1, dmg: 5, all: true, slow: 1.3 },
    diva: { name: 'Cat', plays: 'song', cost: 90, beats: [3], range: 2.9, dmg: 10, two: true },
    crash: { name: 'Hedgehog', plays: 'cymbals', cost: 80, beats: [7], range: 1.8, dmg: 26, all: true }
  };
  var UP = [1, 1.8, 3];                         // how strong level 1, 2 and 3 are
  // hurt = how many lamps it puts out. need: fewer instruments than this at once hardly reach it (headphones,
  // the critic with a monocle). kids: jump out of the pram. moan: how much worse it makes the mood around it, each beat.
  var FOES = {
    grump: { hp: 24, sp: 0.75, pay: 8, hurt: 1 }, kid: { hp: 14, sp: 1.4, pay: 6, hurt: 1 }, phones: { hp: 34, sp: 0.7, pay: 12, hurt: 1, need: 2 },
    big: { hp: 95, sp: 0.48, pay: 20, hurt: 2 }, boss: { hp: 900, sp: 0.3, pay: 100, hurt: 5 },
    pram: { hp: 50, sp: 0.6, pay: 10, hurt: 2, kids: 3 }, critic: { hp: 42, sp: 0.55, pay: 18, hurt: 1, need: 3 }, moaner: { hp: 60, sp: 0.62, pay: 16, hurt: 1, moan: 0.03 },
    baron: { hp: 1000, sp: 0.28, pay: 120, hurt: 5, need: 2 }
  };
  // hard: times the hp of the grumps. way: the road (way2: a second one, they take turns). block: squares with
  // something in the way. waves: kind*how many@seconds between, several with +. tip: what is new here.
  var LEVELS = [
    { name: 'The garage', bpm: 104, coins: 110, hard: 1.9, band: ['drum', 'bells'], way: [[-0.6, 1.5], [6.5, 1.5], [6.5, 4.5], [1.5, 4.5], [1.5, 7.5], [6.5, 7.5], [6.5, 8.7]], waves: ['grump*5@2', 'grump*8@1.5', 'kid*8@1.1', 'grump*8@1.1+kid*8@0.8'] },
    { name: 'The backyard', bpm: 108, coins: 130, hard: 2.8, band: ['drum', 'bells', 'trumpet'], way: [[4.5, -0.6], [4.5, 2.5], [1.5, 2.5], [1.5, 6.5], [5.5, 6.5], [5.5, 8.7]], waves: ['grump*7@1.5', 'kid*10@0.9', 'big*2@4+grump*6@1', 'grump*10@0.9', 'big*4@3+kid*10@0.7'] },
    { name: 'The street', bpm: 112, coins: 150, hard: 3.6, band: ['drum', 'bells', 'trumpet', 'bass'], way: [[8.6, 1.5], [1.5, 1.5], [1.5, 3.5], [6.5, 3.5], [6.5, 6.5], [2.5, 6.5], [2.5, 8.7]], waves: ['grump*8@1.3', 'kid*14@0.7', 'big*4@2.6', 'grump*10@0.8+kid*10@0.6', 'big*5@2.2+grump*10@0.7'] },
    { name: 'The park', bpm: 100, coins: 170, hard: 3.6, band: ['drum', 'bells', 'trumpet', 'bass'], way: [[1.5, -0.6], [1.5, 7.5], [3.5, 7.5], [3.5, 1.5], [6.5, 1.5], [6.5, 8.7]], waves: ['grump*8@1.2', 'phones*4@2', 'phones*8@1.4', 'big*4@2.4+kid*10@0.7', 'phones*10@1.1+big*3@2.4'] },
    { name: 'The rooftop', bpm: 116, coins: 190, hard: 2.3, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[-0.6, 7.5], [2.5, 7.5], [2.5, 1.5], [5.5, 1.5], [5.5, 5.5], [6.5, 5.5], [6.5, 8.7]], waves: ['kid*12@0.9', 'phones*8@1.2', 'big*6@1.9', 'grump*16@0.6', 'phones*10@0.9+big*5@1.8', 'kid*24@0.4+big*4@2'] },
    { name: 'The harbour', bpm: 120, coins: 200, hard: 3.9, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[2.5, -0.6], [2.5, 1.5], [6.5, 1.5], [6.5, 3.5], [1.5, 3.5], [1.5, 5.5], [6.5, 5.5], [6.5, 7.5], [3.5, 7.5], [3.5, 8.7]], waves: ['grump*14@0.8', 'phones*12@0.9', 'big*8@1.6', 'kid*30@0.35', 'phones*14@0.7+big*6@1.6', 'big*12@1.2'] },
    { name: 'The castle', bpm: 96, coins: 200, hard: 1.8, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[8.6, 3.5], [4.5, 3.5], [4.5, 1.5], [1.5, 1.5], [1.5, 7.5], [5.5, 7.5], [5.5, 8.7]], waves: ['big*4@2.2', 'phones*12@0.8', 'kid*30@0.35', 'big*8@1.5+phones*8@0.9', 'grump*30@0.4', 'phones*18@0.6+big*8@1.4'] },
    { name: 'The big festival', bpm: 124, coins: 220, hard: 4.4, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[6.5, -0.6], [6.5, 2.5], [1.5, 2.5], [1.5, 4.5], [6.5, 4.5], [6.5, 6.5], [1.5, 6.5], [1.5, 8.7]], waves: ['grump*16@0.7', 'phones*14@0.8', 'big*10@1.4', 'kid*36@0.3', 'phones*16@0.6+big*8@1.4', 'kid*16@0.4+boss*1@1+phones*12@0.8'] },
    // --- On tour ---
    { name: 'The school', tip: 'Prams are full of kids!', bpm: 106, coins: 170, hard: 3.4, band: ['drum', 'bells', 'trumpet', 'bass'], way: [[-0.6, 2.5], [2.5, 2.5], [2.5, 0.5], [5.5, 0.5], [5.5, 5.5], [1.5, 5.5], [1.5, 7.5], [4.5, 7.5], [4.5, 8.7]], waves: ['grump*8@1.2', 'pram*3@3', 'kid*16@0.6', 'pram*5@2.2', 'pram*6@1.8+grump*8@0.8'] },
    { name: 'The beach', tip: 'New in the band: cymbals!', bpm: 118, coins: 190, hard: 3.15, band: ['drum', 'bells', 'trumpet', 'crash'], way: [[8.6, 1.5], [5.5, 1.5], [5.5, 3.5], [2.5, 3.5], [2.5, 1.5], [0.5, 1.5], [0.5, 6.5], [6.5, 6.5], [6.5, 8.7]], block: [[4, 1], [1, 3], [3, 5], [6, 4]], waves: ['grump*10@1', 'kid*18@0.5', 'big*5@2.2', 'pram*6@1.8', 'grump*16@0.55+big*4@1.8'] },
    { name: 'The train station', tip: 'Two roads!', bpm: 112, coins: 230, hard: 3.0, band: ['drum', 'bells', 'trumpet', 'bass', 'crash'], way: [[-0.6, 1.5], [2.5, 1.5], [2.5, 4.5], [4.5, 4.5], [4.5, 8.7]], way2: [[8.6, 2.5], [6.5, 2.5], [6.5, 6.5], [4.5, 6.5], [4.5, 8.7]], waves: ['grump*12@0.9', 'kid*20@0.5', 'phones*10@1.1', 'big*8@1.7', 'pram*8@1.5', 'phones*12@0.8+big*6@1.5'] },
    { name: 'The library', tip: 'Critics want 3 at once!', bpm: 90, coins: 220, hard: 3.5, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[3.5, -0.6], [3.5, 1.5], [0.5, 1.5], [0.5, 4.5], [6.5, 4.5], [6.5, 7.5], [2.5, 7.5], [2.5, 8.7]], block: [[5, 1], [6, 1], [3, 6], [4, 6]], waves: ['phones*8@1.3', 'critic*4@2.4', 'grump*16@0.7', 'critic*7@1.8', 'big*6@1.8+phones*8@0.9', 'critic*10@1.3+kid*12@0.6'] },
    { name: 'The ski slope', tip: 'Moaners spoil the mood around them!', bpm: 122, coins: 220, hard: 4.9, band: ['drum', 'bells', 'trumpet', 'bass', 'crash'], way: [[0.5, -0.6], [0.5, 1.5], [6.5, 1.5], [6.5, 3.5], [1.5, 3.5], [1.5, 6.5], [4.5, 6.5], [4.5, 8.7]], block: [[4, 0], [3, 2], [5, 5], [7, 6]], waves: ['kid*20@0.5', 'moaner*2@3+grump*8@0.8', 'big*6@1.8', 'grump*8@0.6+moaner*4@1.5+grump*8@0.6', 'phones*14@0.8', 'big*4@1.4+moaner*4@1.4+big*4@1.4'] },
    { name: 'The desert', tip: 'A short road and not much room', bpm: 98, coins: 260, hard: 1.65, band: ['bells', 'trumpet', 'bass', 'diva', 'crash'], way: [[8.6, 4.5], [5.5, 4.5], [5.5, 1.5], [2.5, 1.5], [2.5, 6.5], [3.5, 6.5], [3.5, 8.7]], block: [[4, 3], [1, 2], [6, 2], [1, 6], [5, 6], [3, 4]], waves: ['big*4@2.4', 'pram*6@1.8', 'critic*6@1.8', 'grump*22@0.5', 'moaner*5@1.6+phones*10@0.8', 'big*10@1.2+kid*16@0.4'] },
    { name: 'The jungle', bpm: 116, coins: 270, hard: 1.9, band: ['drum', 'trumpet', 'bass', 'diva', 'crash'], way: [[1.5, -0.6], [1.5, 3.5], [3.5, 3.5], [3.5, 6.5], [5.5, 6.5], [5.5, 8.7]], way2: [[6.5, -0.6], [6.5, 2.5], [4.5, 2.5], [4.5, 4.5], [6.5, 4.5], [6.5, 6.5], [5.5, 6.5], [5.5, 8.7]], block: [[0, 1], [3, 1], [1, 6], [7, 8]], waves: ['pram*6@1.8', 'kid*30@0.35', 'moaner*6@1.5+grump*10@0.6', 'phones*18@0.6', 'critic*10@1.3', 'pram*12@1', 'big*10@1.1+moaner*6@1.1'] },
    { name: 'The ice palace', tip: 'The Baron is coming. Only chords!', bpm: 124, coins: 250, hard: 5.0, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[-0.6, 0.5], [6.5, 0.5], [6.5, 2.5], [1.5, 2.5], [1.5, 5.5], [3.5, 5.5], [3.5, 4.5], [6.5, 4.5], [6.5, 7.5], [2.5, 7.5], [2.5, 8.7]], block: [[4, 1], [5, 6], [0, 7]], waves: ['phones*14@0.8', 'critic*8@1.5', 'big*10@1.2', 'pram*10@1.2', 'moaner*6@1.2+phones*14@0.6', 'kid*20@0.35+baron*1@1+critic*8@1.4'] },
    // --- World stars ---
    { name: 'The ferry', bpm: 108, coins: 240, hard: 2.0, band: ['drum', 'bells', 'trumpet', 'diva', 'crash'], way: [[2.5, -0.6], [2.5, 2.5], [5.5, 2.5], [5.5, 0.5], [7.5, 0.5], [7.5, 5.5], [0.5, 5.5], [0.5, 7.5], [5.5, 7.5], [5.5, 8.7]], block: [[4, 1], [3, 4], [5, 4]], waves: ['grump*14@0.8', 'pram*8@1.4', 'phones*16@0.7', 'big*8@1.4+moaner*4@1.4', 'critic*10@1.2', 'kid*40@0.25+pram*8@1.1'] },
    { name: 'The market', tip: 'Two roads that cross', bpm: 114, coins: 280, hard: 5.2, band: ['drum', 'bells', 'trumpet', 'bass', 'crash'], way: [[-0.6, 2.5], [6.5, 2.5], [6.5, 5.5], [3.5, 5.5], [3.5, 8.7]], way2: [[4.5, -0.6], [4.5, 4.5], [1.5, 4.5], [1.5, 7.5], [3.5, 7.5], [3.5, 8.7]], block: [[2, 0], [6, 0], [5, 7], [0, 6]], waves: ['kid*30@0.35', 'big*8@1.5', 'phones*20@0.55', 'moaner*8@1.2+pram*6@1.4', 'grump*36@0.35', 'big*14@0.9', 'critic*12@1+pram*8@1'] },
    { name: 'The museum', bpm: 92, coins: 290, hard: 2.75, band: ['bells', 'trumpet', 'bass', 'diva', 'crash'], way: [[8.6, 0.5], [0.5, 0.5], [0.5, 3.5], [4.5, 3.5], [4.5, 5.5], [1.5, 5.5], [1.5, 8.7]], block: [[3, 2], [6, 2], [3, 7], [6, 5], [6, 7]], waves: ['critic*6@1.6', 'big*8@1.4', 'moaner*8@1.2+phones*12@0.7', 'critic*14@1', 'pram*12@1', 'critic*8@1+moaner*4@1+critic*8@1'] },
    { name: 'The fairground', bpm: 128, coins: 290, hard: 1.5, band: ['drum', 'bells', 'trumpet', 'bass', 'diva'], way: [[-0.6, 4.5], [1.5, 4.5], [1.5, 1.5], [3.5, 1.5], [3.5, 6.5], [4.5, 6.5], [4.5, 8.7]], way2: [[8.6, 4.5], [6.5, 4.5], [6.5, 1.5], [4.5, 1.5], [4.5, 8.7]], block: [[2, 3], [5, 3], [2, 7], [6, 7]], waves: ['kid*40@0.28', 'pram*12@1.1', 'phones*24@0.5', 'moaner*8@1+big*8@1.1', 'critic*14@0.9', 'grump*50@0.25', 'big*16@0.8+kid*30@0.25'] },
    { name: 'The volcano', tip: 'Hardly any room here', bpm: 102, coins: 320, hard: 2.95, band: ['drum', 'trumpet', 'bass', 'diva', 'crash'], way: [[4.5, -0.6], [4.5, 1.5], [1.5, 1.5], [1.5, 4.5], [5.5, 4.5], [5.5, 6.5], [2.5, 6.5], [2.5, 8.7]], block: [[0, 2], [2, 0], [3, 3], [3, 5], [6, 3], [6, 6], [0, 6], [6, 1]], waves: ['big*8@1.4', 'phones*22@0.5', 'pram*12@1', 'moaner*10@0.9+grump*16@0.4', 'critic*16@0.8', 'big*18@0.7', 'moaner*6@0.8+critic*10@0.8+pram*8@0.9'] },
    { name: 'The theatre', tip: 'No drummer tonight', bpm: 96, coins: 300, hard: 2.4, band: ['bells', 'trumpet', 'bass', 'diva'], way: [[-0.6, 6.5], [1.5, 6.5], [1.5, 3.5], [0.5, 3.5], [0.5, 0.5], [6.5, 0.5], [6.5, 2.5], [3.5, 2.5], [3.5, 5.5], [6.5, 5.5], [6.5, 8.7]], block: [[2, 1], [5, 4], [4, 7]], waves: ['grump*24@0.5', 'critic*10@1.2', 'moaner*10@0.9+phones*14@0.6', 'pram*14@0.9', 'big*16@0.8', 'critic*20@0.7', 'baron*1@4+moaner*8@1+kid*20@0.35'] },
    { name: 'The moon', bpm: 86, coins: 330, hard: 2.0, band: ['drum', 'bells', 'bass', 'diva', 'crash'], way: [[0.5, -0.6], [0.5, 4.5], [2.5, 4.5], [2.5, 7.5], [4.5, 7.5], [4.5, 8.7]], way2: [[7.5, -0.6], [7.5, 2.5], [3.5, 2.5], [3.5, 5.5], [6.5, 5.5], [6.5, 7.5], [4.5, 7.5], [4.5, 8.7]], block: [[2, 1], [5, 1], [1, 6], [5, 4]], waves: ['phones*24@0.5', 'pram*14@0.9', 'big*16@0.8', 'moaner*12@0.8+critic*8@0.9', 'kid*60@0.18', 'critic*20@0.7', 'big*12@0.7+moaner*8@0.7+big*12@0.7'] },
    { name: 'The world finale', tip: 'Both big bosses. Play like stars!', bpm: 126, coins: 320, hard: 5.3, band: ['drum', 'bells', 'trumpet', 'diva', 'crash'], way: [[1.5, -0.6], [1.5, 1.5], [6.5, 1.5], [6.5, 3.5], [0.5, 3.5], [0.5, 5.5], [5.5, 5.5], [5.5, 7.5], [3.5, 7.5], [3.5, 8.7]], block: [[3, 0], [4, 2], [3, 4], [7, 6]], waves: ['grump*30@0.4', 'pram*14@0.9', 'critic*16@0.8', 'moaner*10@0.8+big*12@0.8', 'phones*40@0.3', 'boss*1@6+kid*30@0.3', 'baron*1@5+critic*10@0.9+pram*8@1'] }
  ];
  function key(x, y) { return x + ',' + y; }
  LEVELS.forEach(function (l) {
    l.paths = [l.way].concat(l.way2 ? [l.way2] : []).map(kit.path); l.path = l.paths[0]; l.road = {}; l.full = {};
    l.longest = Math.max.apply(null, l.paths.map(function (p) { return p.length; }));
    l.paths.forEach(function (path) { for (var s = 0; s < path.length; s += 0.25) { var p = path.at(s); l.road[key(Math.floor(p.x), Math.floor(p.y))] = true; } });
    (l.block || []).forEach(function (b) { l.full[key(b[0], b[1])] = true; });
    var e = l.way[l.way.length - 1]; l.goal = { x: e[0], y: 9.2 };
    [-1, 0, 1].forEach(function (d) { l.road[key(Math.floor(e[0]) + d, 9)] = true; });
  });
  function parse(w) { var out = []; w.split('+').forEach(function (g) { var m = /(\w+)\*(\d+)@([\d.]+)/.exec(g); for (var i = 0; i < Number(m[2]); i++) out.push([m[1], Number(m[3])]); }); return out; }

  function newRun(level) {
    var l = LEVELS[level];
    return { level: level, l: l, coins: l.coins, lives: LIVES, wave: 0, rest: 0, queue: [], gap: 0, band: [], foes: [], t: 0, beat: -1, beatT: 0, beatLen: 30 / l.bpm, bar: 0, score: 0, cheered: 0, bestChord: 0, over: false, won: false, stars: 0, events: [], ids: 0, sent: 0 };
  }
  function at(run, x, y) { return run.band.filter(function (m) { return m.x === x && m.y === y; })[0] || null; }
  function canBuild(run, x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS && !run.l.road[key(x, y)] && !run.l.full[key(x, y)] && !at(run, x, y); }
  function build(run, kind, x, y) {
    var k = BAND[kind]; if (run.l.band.indexOf(kind) < 0 || !canBuild(run, x, y) || run.coins < k.cost) return null;
    run.coins -= k.cost; var m = { id: ++run.ids, kind: kind, x: x, y: y, shift: 0, up: 0, spent: k.cost, hit: 0, played: 0 };
    run.band.push(m); run.events.push({ type: 'build', m: m }); return m;
  }
  function plays(m, beat) { return BAND[m.kind].beats.indexOf((beat - m.shift + BEATS * 2) % BEATS) >= 0; }
  function shift(m, by) { m.shift = (m.shift + by + BEATS) % BEATS; }
  function upCost(m) { return m.up >= 2 ? 0 : Math.round(BAND[m.kind].cost * (m.up ? 1.6 : 0.9)); }
  function upgrade(run, m) { var c = upCost(m); if (!c || run.coins < c) return false; run.coins -= c; m.spent += c; m.up++; run.events.push({ type: 'up', m: m }); return true; }
  function sell(run, m) { run.coins += Math.floor(m.spent * 0.7); run.band.splice(run.band.indexOf(m), 1); }
  function start(run) {
    if (run.over || run.queue.length || run.foes.length || run.wave >= run.l.waves.length) return false;
    run.coins += Math.floor(run.rest); begin(run); return true;
  }
  function begin(run) { run.queue = parse(run.l.waves[run.wave++]); run.rest = 0; run.gap = 0.2; run.events.push({ type: 'wave', wave: run.wave, last: run.wave === run.l.waves.length }); }
  // way: which road, 0 or 1
  function foe(run, kind, s, way) { var h = FOES[kind], f = { id: ++run.ids, kind: kind, s: s || 0, way: way || 0, hp: h.hp * power(run), full: h.hp * power(run), slow: 0, hit: 0, chord: 0, x: 0, y: 0 }; place(run, f); run.foes.push(f); return f; }
  function power(run) { return run.l.hard * (1 + Math.max(0, run.wave - 1) * 0.13); }
  function place(run, f) { var p = run.l.paths[f.way].at(f.s); f.x = p.x; f.y = p.y; f.dx = p.dx; f.dy = p.dy; }
  function far(m, f) { return Math.hypot(m.x + 0.5 - f.x, m.y + 0.5 - f.y); }

  function step(run, dt) {
    if (run.over) return;
    run.t += dt; run.beatT += dt;
    while (run.beatT >= run.beatLen) { run.beatT -= run.beatLen; run.beat = (run.beat + 1) % BEATS; if (!run.beat) run.bar++; note(run); if (run.over) return; }
    if (run.rest > 0 && (run.rest -= dt) <= 0) begin(run);
    if (run.queue.length && (run.gap -= dt) <= 0) { var q = run.queue.shift(); foe(run, q[0], 0, run.sent++ % run.l.paths.length); run.gap = q[1]; }
    for (var i = run.foes.length - 1; i >= 0; i--) {
      var f = run.foes[i], h = FOES[f.kind];
      f.slow = Math.max(0, f.slow - dt); f.hit = Math.max(0, f.hit - dt);
      f.s += h.sp * (f.slow > 0 ? 0.5 : 1) * dt; place(run, f);
      if (f.s >= run.l.paths[f.way].length) {
        run.lives = Math.max(0, run.lives - h.hurt); run.foes.splice(i, 1); run.events.push({ type: 'hurt', hurt: h.hurt });
        if (!run.lives) return end(run, false);
      }
    }
    clear(run);
  }
  function clear(run) {
    if (run.queue.length || run.foes.length || !run.wave || run.rest > 0 || run.over) return;
    if (run.wave >= run.l.waves.length) return end(run, true);
    run.rest = REST; var pay = 25 + run.wave * 5; run.coins += pay; run.events.push({ type: 'cleared', pay: pay });
  }
  // One beat: everybody who plays on it plays, and every grump adds up what reached it.
  function note(run) {
    var hits = [], out = [], who = run.band.filter(function (m) { return plays(m, run.beat); }), one = [];
    function add(m, f) {
      var k = BAND[m.kind], h = hits.filter(function (o) { return o.f === f; })[0]; if (!h) hits.push(h = { f: f, dmg: 0, kinds: [], n: 0 });
      h.dmg += k.dmg * UP[m.up]; if (h.kinds.indexOf(m.kind) < 0) { h.kinds.push(m.kind); h.n += k.two ? 2 : 1; }
      if (k.slow) f.slow = k.slow; m.hit = 1; run.events.push({ type: 'note', m: m, f: f });
    }
    who.forEach(function (m) {
      var k = BAND[m.kind]; m.played = 1; m.hit = 0;
      if (!k.all) { one.push(m); return; }
      run.foes.forEach(function (f) { if (far(m, f) <= k.range) add(m, f); });
    });
    // Those who play for one grump join in where a chord is already building, else for the first in line.
    one.forEach(function (m) {
      var best = null, top = -1;
      run.foes.forEach(function (f) {
        if (f.s < 0.3 || far(m, f) > BAND[m.kind].range) return;
        var h = hits.filter(function (o) { return o.f === f; })[0], v = f.s + run.l.longest - run.l.paths[f.way].length + (h && h.dmg < f.hp * 1.2 && h.kinds.indexOf(m.kind) < 0 ? 100 * h.n : 0) - (h && h.dmg >= f.hp ? 50 : 0);
        if (v > top) { top = v; best = f; }
      });
      if (best) add(m, best);
    });
    hits.forEach(function (h) {
      var f = h.f, dmg = h.dmg * CHORD[Math.min(6, h.n)], need = FOES[f.kind].need || 1, deaf = h.n < need;
      if (deaf) dmg *= DEAF;
      f.hp -= dmg; f.hit = 0.16; f.chord = h.n; if (h.n > 1) run.bestChord = Math.max(run.bestChord, h.n);
      run.events.push({ type: 'hit', f: f, chord: h.n, deaf: deaf && need, strong: dmg });
      if (f.hp > 0) return;
      var pay = FOES[f.kind].pay, pts = pay * 10 * Math.min(4, h.n); run.coins += pay; run.score += pts; run.cheered++;
      run.foes.splice(run.foes.indexOf(f), 1); run.events.push({ type: 'cheered', f: f, chord: h.n, points: pts, pay: pay });
      if (FOES[f.kind].kids) out.push(f);
    });
    out.forEach(function (f) { for (var i = 0; i < FOES[f.kind].kids; i++) foe(run, 'kid', Math.max(0, f.s - i * 0.4), f.way); });
    run.foes.forEach(function (m) {
      var moan = FOES[m.kind].moan; if (!moan) return;
      run.foes.forEach(function (f) { if (f !== m && !FOES[f.kind].moan && f.hp < f.full && Math.hypot(f.x - m.x, f.y - m.y) < 1.7) f.hp = Math.min(f.full, f.hp + f.full * moan * (f.full > 1500 ? 0.2 : 1)); });
    });
    run.events.push({ type: 'beat', beat: run.beat });
    clear(run);
  }
  function end(run, won) {
    run.over = true; run.won = won; if (won) { run.stars = run.lives === LIVES ? 3 : run.lives >= 3 ? 2 : 1; run.score += run.lives * 200; }
    run.events.push({ type: 'over' });
  }

  // A simple player for the title and the tests. tune: does it move everyone to the same beats?
  function bot(run, tune) {
    if (!run.spots) {
      run.spots = [];
      for (var x = 0; x < COLS; x++) for (var y = 0; y < ROWS; y++) if (canBuild(run, x, y)) { var n = 0; run.l.paths.forEach(function (path) { for (var s = 0; s < path.length; s += 0.25) { var p = path.at(s), d = Math.hypot(p.x - x - 0.5, p.y - y - 0.5); if (d < 1.8) n++; } }); run.spots.push({ x: x, y: y, n: n }); }
      run.spots.sort(function (a, b) { return b.n - a.n; });
    }
    var plan = ['drum', 'bells', 'trumpet', 'crash', 'bass', 'diva', 'drum', 'trumpet', 'bells'].filter(function (k) { return run.l.band.indexOf(k) >= 0; }), kind = plan[run.band.length % plan.length], m;
    if (run.band.length >= 5) { var weak = run.band.filter(function (b) { return upCost(b); }).sort(function (a, b) { return a.up - b.up; })[0]; if (weak && run.band.length % 2 && run.coins >= upCost(weak)) { upgrade(run, weak); return; } if (weak && run.band.length % 2) return; }
    // stand close to the ones already there, so that notes can meet
    if (run.coins >= BAND[kind].cost) {
      var first = run.band[0], spot = run.spots.filter(function (q) { return canBuild(run, q.x, q.y); }).sort(function (a, b) { return val(b) - val(a); })[0];
      m = spot && build(run, kind, spot.x, spot.y);
      if (m && tune) shift(m, { drum: 0, bells: 0, trumpet: 2, bass: 0, diva: 1, crash: 5 }[kind]);
      if (m && tune === false) shift(m, { drum: 1, bells: 0, trumpet: 1, bass: 6, diva: 4, crash: 4 }[kind]);
    }
    function val(q) { return q.n - (first ? Math.hypot(q.x - first.x, q.y - first.y) * 2.2 : 0); }
  }
  var api = { COLS: COLS, ROWS: ROWS, LIVES: LIVES, BEATS: BEATS, BAND: BAND, FOES: FOES, LEVELS: LEVELS, CHORD: CHORD, newRun: newRun, step: step, start: start, build: build, canBuild: canBuild, at: at, plays: plays, shift: shift, upCost: upCost, upgrade: upgrade, sell: sell, foe: foe, note: note, parse: parse, bot: bot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(window);
/* Beat the Grumps pictures, all drawn in code. One square is 1; things stand on y = 0.45. */
(function (root) {
  'use strict';
  var K = root.ActionKit, INK = '#241b3d', T = Math.PI * 2, c = null;
  function edge(e) { if (e === 0) return; c.strokeStyle = INK; c.lineWidth = e || 0.035; c.stroke(); }
  function O(x, y, r, col, ry, a, e) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, ry || r, a || 0, 0, T); c.fill(); edge(e); }
  function B(x, y, w, h, r, col, e) { c.fillStyle = col; K.box(c, x, y, w, h, r); c.fill(); edge(e); }
  function P(col, pts, e) { c.fillStyle = col; c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); edge(e); }
  function L(col, w, pts) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.stroke(); }
  function arc(col, w, x, y, r, a, b) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); }
  function use(fn) { return function (ctx) { c = ctx; fn(); }; }
  function eyes(x, y, g, r, on) { [-1, 1].forEach(function (k) { if (on) arc(INK, 0.03, x + k * g, y + 0.02, r, 3.4, 6); else { O(x + k * g, y, r, INK, r * 1.15, 0, 0); O(x + k * g - r * 0.3, y - r * 0.4, r * 0.36, '#fff', 0, 0, 0); } }); }
  function limb(col, w, pts) { L(INK, w + 0.06, pts); L(col, w, pts); }

  var COLOR = { drum: '#5fd16a', bells: '#ffd23e', trumpet: '#ff6a4d', bass: '#58b4ff', diva: '#ff7fd0', crash: '#b99bff' };
  // on = this moment they play: eyes shut, instrument moving
  var WHO = {
    drum: function (on) {
      O(-0.24, 0.36, 0.14, '#4db659', 0.07); O(0.24, 0.36, 0.14, '#4db659', 0.07); O(0, 0.08, 0.29, '#5fd16a', 0.28); O(0, -0.2, 0.31, '#6fdd79', 0.22);
      [-1, 1].forEach(function (k) { O(k * 0.17, -0.38, 0.115, '#6fdd79'); O(k * 0.17, -0.38, 0.075, '#fff', 0, 0, 0.02); }); if (on) [-1, 1].forEach(function (k) { O(k * 0.17, -0.38, 0.08, '#6fdd79', 0, 0, 0); L(INK, 0.03, [[k * 0.17 - 0.06, -0.37], [k * 0.17 + 0.06, -0.37]]); }); else eyes(0, -0.38, 0.17, 0.04);
      c.fillStyle = '#7a1f3a'; c.beginPath(); c.arc(0, -0.18, 0.13, 0.1, Math.PI - 0.1); c.closePath(); if (on) { c.fill(); edge(0.025); } else arc(INK, 0.03, 0, -0.24, 0.16, 0.5, 2.6);
      B(-0.32, 0.12, 0.64, 0.29, 0.05, '#e8402f'); O(0, 0.12, 0.32, '#fff4dc', 0.09); L('#ffd23e', 0.035, [[-0.3, 0.22], [-0.15, 0.38], [0, 0.22], [0.15, 0.38], [0.3, 0.22]]);
      var y = on ? 0.09 : -0.2; limb('#6fdd79', 0.06, [[-0.26, 0], [-0.42, y - 0.02]]); limb('#6fdd79', 0.06, [[0.26, 0], [0.42, y - 0.02]]); L(INK, 0.075, [[-0.44, y - 0.08], [-0.14, y + (on ? 0.02 : -0.14)]]); L(INK, 0.075, [[0.44, y - 0.08], [0.14, y + (on ? 0.02 : -0.14)]]); L('#e9b872', 0.04, [[-0.44, y - 0.08], [-0.14, y + (on ? 0.02 : -0.14)]]); L('#e9b872', 0.04, [[0.44, y - 0.08], [0.14, y + (on ? 0.02 : -0.14)]]);
    },
    bells: function (on) {
      c.strokeStyle = INK; c.lineWidth = 0.085; c.beginPath(); c.moveTo(0.2, 0.3); c.quadraticCurveTo(0.52, 0.32, 0.45, 0); c.stroke(); c.strokeStyle = '#ffb0b8'; c.lineWidth = 0.04; c.stroke();
      O(0, 0.14, 0.24, '#bfb6d6', 0.27); [-1, 1].forEach(function (k) { O(k * 0.24, -0.36, 0.17, '#bfb6d6'); O(k * 0.24, -0.36, 0.1, '#ffb0c4', 0, 0, 0); }); O(0, -0.18, 0.25, '#d2cae6', 0.22); eyes(0, -0.2, 0.1, 0.042, on); O(0, -0.1, 0.035, '#ff6f8f', 0, 0, 0); arc(INK, 0.022, 0, -0.08, 0.05, 0.4, 2.7);
      ['#ff5c6e', '#ffa63e', '#ffe14a', '#5fd16a', '#58b4ff'].forEach(function (col, i) { B(-0.37 + i * 0.15, 0.13 + i * 0.012, 0.135, 0.28 - i * 0.025, 0.03, col, 0.028); });
      var y = on ? 0.13 : -0.06; L(INK, 0.055, [[-0.22, -0.02], [-0.15, y]]); L(INK, 0.055, [[0.22, -0.02], [0.18, on ? -0.08 : 0.1]]); O(-0.15, y + 0.02, 0.05, '#fff', 0, 0, 0.022); O(0.18, on ? -0.06 : 0.12, 0.05, '#fff', 0, 0, 0.022);
    },
    trumpet: function (on) {
      L('#ff9a2e', 0.05, [[-0.1, 0.3], [-0.12, 0.42]]); L('#ff9a2e', 0.05, [[0.1, 0.3], [0.12, 0.42]]); P('#3f8f6f', [[-0.2, 0.05], [-0.52, -0.22], [-0.45, 0], [-0.56, 0.06], [-0.4, 0.15], [-0.45, 0.26], [-0.18, 0.24]]);
      O(0, 0.12, 0.28, '#fff', 0.26); O(-0.08, 0.14, 0.15, '#f3d9c0', 0.12, 0.3, 0.028); O(0.03, -0.22, 0.19, '#fff', 0.2); [[-0.07, -0.43, 0.08], [0.04, -0.47, 0.09], [0.14, -0.41, 0.07]].forEach(function (p) { O(p[0], p[1], p[2], '#e8402f', 0, 0, 0.028); }); O(0.12, -0.05, 0.055, '#e8402f', 0.08, 0, 0.028);
      if (on) arc(INK, 0.03, 0.07, -0.24, 0.04, 3.4, 6); else O(0.07, -0.26, 0.038, INK, 0, 0, 0); P('#ffb52e', [[0.17, -0.27], [0.28, -0.21], [0.17, -0.16]], 0.025);
      c.save(); c.translate(0.26, -0.2); c.rotate(on ? -0.42 : 0.12); L(INK, 0.1, [[0, 0], [0.24, 0]]); L('#ffd23e', 0.055, [[0, 0], [0.24, 0]]); P('#ffd23e', [[0.2, -0.03], [0.4, -0.15], [0.4, 0.15], [0.2, 0.03]]); O(0.4, 0, 0.05, '#e09a1c', 0.15); arc(INK, 0.03, 0.14, 0.05, 0.05, 0, Math.PI); c.restore();
      limb('#fff', 0.07, [[0.1, 0.08], [0.36, on ? -0.24 : -0.12]]);
    },
    bass: function (on) {
      O(-0.02, 0.12, 0.32, '#a8683d', 0.31); O(-0.24, -0.4, 0.09, '#a8683d'); O(0.14, -0.42, 0.09, '#a8683d'); O(-0.05, -0.22, 0.25, '#ba7848', 0.23); O(-0.05, -0.13, 0.115, '#efcf9d', 0.085, 0, 0); B(-0.23, -0.3, 0.16, 0.1, 0.03, INK, 0); B(-0.03, -0.3, 0.16, 0.1, 0.03, INK, 0); L(INK, 0.03, [[-0.1, -0.27], [0, -0.27]]); O(-0.05, -0.17, 0.04, INK, 0.028, 0, 0); arc(INK, 0.022, -0.05, -0.14, 0.05, 0.4, 2.7);
      c.save(); c.translate(0.2, 0.12); c.rotate(on ? 0.2 : 0.1); L(INK, 0.1, [[0, -0.1], [0, -0.62]]); L('#7a3f22', 0.055, [[0, -0.1], [0, -0.62]]); O(0, 0.14, 0.21, '#d9813a', 0.18); O(0, -0.08, 0.15, '#d9813a', 0.13); O(0, 0.03, 0.12, '#d9813a', 0.12, 0, 0); L('#fff4dc', 0.018, [[-0.02, 0.2], [-0.02, -0.6]]); L('#fff4dc', 0.018, [[0.025, 0.2], [0.025, -0.6]]); c.restore();
      limb('#ba7848', 0.09, [[-0.26, 0.02], [0.02, on ? 0.26 : 0.16], [0.18, on ? 0.2 : 0.12]]);
    },
    diva: function (on) {
      c.strokeStyle = INK; c.lineWidth = 0.13; c.beginPath(); c.moveTo(-0.2, 0.32); c.quadraticCurveTo(-0.55, 0.3, -0.44, -0.08); c.stroke(); c.strokeStyle = '#4a4470'; c.lineWidth = 0.075; c.stroke();
      P('#e0409f', [[-0.12, -0.02], [0.12, -0.02], [0.32, 0.42], [-0.32, 0.42]]); [[-0.12, 0.28], [0.05, 0.2], [0.15, 0.34], [-0.02, 0.35]].forEach(function (p) { O(p[0], p[1], 0.024, '#fff', 0, 0, 0); }); P('#4a4470', [[-0.24, -0.28], [-0.22, -0.52], [-0.05, -0.38]]); P('#4a4470', [[0.24, -0.28], [0.22, -0.52], [0.05, -0.38]]); O(0, -0.2, 0.25, '#4a4470', 0.21); O(0, -0.12, 0.13, '#efe9ff', 0.09, 0, 0); eyes(0, -0.23, 0.105, 0.045, on);
      if (on) O(0, -0.08, 0.06, '#7a1f3a', 0.075, 0, 0.022); else arc(INK, 0.022, 0, -0.14, 0.05, 0.4, 2.7); O(0, -0.155, 0.025, '#ff7fae', 0, 0, 0); P('#ffd23e', [[0.14, -0.45], [0.26, -0.5], [0.24, -0.38], [0.33, -0.32], [0.2, -0.32]], 0.022);
      limb('#4a4470', 0.07, [[0.12, 0.08], [0.26, on ? -0.02 : 0.05]]); if (on) limb('#4a4470', 0.07, [[-0.12, 0.06], [-0.38, -0.16]]); L(INK, 0.075, [[0.26, 0.06], [0.2, -0.05]]); O(0.17, -0.07, 0.07, '#c9d0e0', 0, 0, 0.028);
    },
    crash: function (on) {
      var i, a; c.fillStyle = '#7a5236'; c.beginPath(); for (i = 0; i <= 22; i++) { a = 2.5 + i / 22 * 4.42; var d = i % 2 ? 0.34 : 0.47; c.lineTo(Math.cos(a) * d, -0.06 + Math.sin(a) * d * 1.02); } c.closePath(); c.fill(); edge();
      O(-0.13, 0.41, 0.1, '#c98f5f', 0.05); O(0.13, 0.41, 0.1, '#c98f5f', 0.05); O(0, 0.16, 0.25, '#f2d3a6', 0.25); O(0, -0.13, 0.24, '#f7dfb9', 0.2); [-1, 1].forEach(function (k) { O(k * 0.2, -0.3, 0.07, '#c98f5f'); O(k * 0.15, -0.06, 0.045, 'rgba(255,110,120,.5)', 0.03, 0, 0); });
      eyes(0, -0.16, 0.095, 0.04, on); O(0, -0.08, 0.05, INK, 0.04, 0, 0); if (on) O(0, 0.0, 0.05, '#7a1f3a', 0.045, 0, 0.022); else arc(INK, 0.022, 0, -0.05, 0.05, 0.4, 2.7);
      [-1, 1].forEach(function (k) { var x = k * (on ? 0.09 : 0.36), y = on ? 0.17 : 0.1; limb('#f2d3a6', 0.07, [[k * 0.2, 0.08], [x, y]]); O(x, y, on ? 0.06 : 0.09, '#ffd23e', 0.24, k * 0.12); O(x, y, on ? 0.02 : 0.03, '#e09a1c', 0.07, k * 0.12, 0); });
      if (on) [[-0.3, -0.02], [0.3, -0.02], [-0.34, 0.2], [0.34, 0.2]].forEach(function (p) { L('#fff6c9', 0.035, [[p[0] * 0.8, 0.1 + (p[1] - 0.1) * 0.7], [p[0] * 1.35, 0.1 + (p[1] - 0.1) * 1.5]]); });
    }
  };
  function who(kind, on) { return K.sprite('who-' + kind + on, 1.3, use(function () { WHO[kind](on); }), 150); }

  // Grumps: grey and cross; `glad` is the same one in colour with a smile.
  function mood(x, y, s, glad) {
    if (glad) { [-1, 1].forEach(function (k) { arc(INK, 0.035 * s, x + k * 0.13 * s, y + 0.02, 0.06 * s, 3.3, 6.1); O(x + k * 0.22 * s, y + 0.1 * s, 0.05 * s, 'rgba(255,90,130,.5)', 0.03 * s, 0, 0); }); c.fillStyle = '#7a1f3a'; c.beginPath(); c.arc(x, y + 0.08 * s, 0.11 * s, 0, Math.PI); c.closePath(); c.fill(); edge(0.025); }
    else { [-1, 1].forEach(function (k) { O(x + k * 0.12 * s, y, 0.07 * s, '#fff', 0.075 * s, 0, 0.02); O(x + k * 0.11 * s, y + 0.02 * s, 0.035 * s, INK, 0, 0, 0); L(INK, 0.055 * s, [[x + k * 0.23 * s, y - 0.13 * s], [x + k * 0.04 * s, y - 0.055 * s]]); }); arc(INK, 0.035 * s, x, y + 0.23 * s, 0.09 * s, 3.6, 5.8); }
  }
  var GRUMP = {
    grump: function (g) { O(-0.12, 0.42, 0.09, INK, 0.05, 0, 0); O(0.12, 0.42, 0.09, INK, 0.05, 0, 0); c.beginPath(); c.moveTo(-0.29, 0.38); c.bezierCurveTo(-0.38, -0.5, 0.38, -0.5, 0.29, 0.38); c.closePath(); c.fillStyle = g ? '#ff9a4d' : '#8f8a9d'; c.fill(); edge(); O(-0.12, -0.14, 0.06, 'rgba(255,255,255,.3)', 0.035, -0.6, 0); mood(0, 0.02, 1, g); if (g) { L(INK, 0.05, [[-0.27, 0.12], [-0.42, -0.06]]); L(INK, 0.05, [[0.27, 0.12], [0.42, -0.06]]); } else { L(INK, 0.05, [[-0.27, 0.14], [-0.34, 0.27]]); L(INK, 0.05, [[0.27, 0.14], [0.34, 0.27]]); } },
    kid: function (g) { O(-0.09, 0.42, 0.07, INK, 0.045, 0, 0); O(0.09, 0.42, 0.07, INK, 0.045, 0, 0); O(0, 0.16, 0.24, g ? '#ffd84a' : '#a39eb0', 0.25); [-0.1, 0, 0.1].forEach(function (x) { L(INK, 0.04, [[x * 0.6, -0.08], [x * 1.4, -0.24]]); }); mood(0, 0.12, 0.85, g); },
    phones: function (g) { O(-0.12, 0.42, 0.09, INK, 0.05, 0, 0); O(0.12, 0.42, 0.09, INK, 0.05, 0, 0); B(-0.28, -0.22, 0.56, 0.62, 0.2, g ? '#5fd1c4' : '#7f8699'); mood(0, 0.06, 1, g); arc(INK, 0.1, 0, -0.03, 0.31, 3.35, 6.07); arc(g ? '#ff5c98' : '#d3433a', 0.055, 0, -0.03, 0.31, 3.35, 6.07); [-1, 1].forEach(function (k) { B(k * 0.32 - 0.075, -0.1, 0.15, 0.25, 0.06, g ? '#ff5c98' : '#d3433a'); }); },
    big: function (g) { O(-0.18, 0.43, 0.13, INK, 0.06, 0, 0); O(0.18, 0.43, 0.13, INK, 0.06, 0, 0); c.beginPath(); c.moveTo(-0.44, 0.38); c.bezierCurveTo(-0.6, -0.65, 0.6, -0.65, 0.44, 0.38); c.closePath(); c.fillStyle = g ? '#b07cf0' : '#746f85'; c.fill(); edge(0.045); O(0, 0.2, 0.26, g ? '#d9bcff' : '#908b9f', 0.17, 0, 0); mood(0, -0.08, 1.25, g); P('#fff', [[-0.12, 0.14], [-0.07, 0.03], [-0.03, 0.14]], g ? 0 : 0.02); },
    boss: function (g) { O(-0.16, 0.43, 0.13, '#7a4f3a', 0.06); O(0.16, 0.43, 0.13, '#7a4f3a', 0.06); P(g ? '#ff7fae' : '#8c7f94', [[-0.3, -0.12], [0.3, -0.12], [0.42, 0.4], [-0.42, 0.4]]); L('#fff', 0.03, [[0, -0.1], [0, 0.4]]); L(INK, 0.05, [[-0.32, 0.12], [0.32, 0.12]]); O(0, -0.28, 0.27, g ? '#ffcfa6' : '#b9b0b8', 0.25); mood(0, -0.3, 1.05, g); [[-0.2, -0.48], [0, -0.55], [0.2, -0.48]].forEach(function (p) { O(p[0], p[1], 0.1, g ? '#5fd16a' : '#6d6680', 0.075); }); P('#fff', [[-0.12, -0.2], [0, -0.23], [0.12, -0.2], [0.06, -0.15], [-0.06, -0.15]], 0.02); },
    // pushes a pram; the kids look out of it
    pram: function (g) { O(-0.2, 0.42, 0.07, INK, 0.045, 0, 0); O(-0.04, 0.42, 0.07, INK, 0.045, 0, 0); c.beginPath(); c.moveTo(-0.36, 0.38); c.bezierCurveTo(-0.42, -0.5, 0.14, -0.5, 0.1, 0.38); c.closePath(); c.fillStyle = g ? '#6fc7ff' : '#878399'; c.fill(); edge(); mood(-0.13, -0.06, 0.85, g); L(INK, 0.045, [[0, 0.12], [0.12, 0.04]]);
      [0.12, 0.23, 0.34].forEach(function (x, i) { O(x, 0.03 - (i % 2) * 0.05, 0.075, g ? '#ffd84a' : '#a39eb0', 0, 0, 0.025); O(x - 0.02, 0.02 - (i % 2) * 0.05, 0.013, INK, 0, 0, 0); O(x + 0.03, 0.02 - (i % 2) * 0.05, 0.013, INK, 0, 0, 0); });
      c.beginPath(); c.moveTo(0.02, 0.07); c.lineTo(0.46, 0.07); c.quadraticCurveTo(0.44, 0.32, 0.24, 0.32); c.quadraticCurveTo(0.04, 0.32, 0.02, 0.07); c.closePath(); c.fillStyle = g ? '#ff5c98' : '#8c4a63'; c.fill(); edge(); [0.12, 0.36].forEach(function (x) { O(x, 0.39, 0.065, '#fff', 0, 0, 0.03); }); },
    // top hat, monocle and nose in the air
    critic: function (g) { O(-0.1, 0.42, 0.09, INK, 0.05, 0, 0); O(0.1, 0.42, 0.09, INK, 0.05, 0, 0); B(-0.24, -0.24, 0.48, 0.64, 0.2, g ? '#58c48a' : '#6f7489'); P('#fff', [[-0.1, 0.2], [0.1, 0.2], [0, 0.4]], 0.025); P(g ? '#ff5c98' : '#3d3550', [[-0.12, 0.17], [0, 0.22], [0.12, 0.17], [0.12, 0.28], [0, 0.23], [-0.12, 0.28]], 0.022);
      mood(0, -0.04, 0.95, g); arc('#ffd23e', 0.032, 0.12, -0.04, 0.095, 0, T); L('#ffd23e', 0.02, [[0.21, -0.01], [0.23, 0.18]]); B(-0.33, -0.27, 0.66, 0.07, 0.03, '#2b2340', 0.03); B(-0.19, -0.54, 0.38, 0.3, 0.04, '#2b2340', 0.03); B(-0.19, -0.34, 0.38, 0.07, 0, g ? '#ff5c98' : '#a3334a', 0); },
    // a rain cloud on legs: its drops wash the good mood off the others
    moaner: function (g) { O(-0.1, 0.42, 0.08, INK, 0.045, 0, 0); O(0.1, 0.42, 0.08, INK, 0.045, 0, 0); L(INK, 0.05, [[-0.1, 0.25], [-0.1, 0.4]]); L(INK, 0.05, [[0.1, 0.25], [0.1, 0.4]]); var col = g ? '#a9e3ff' : '#5f6b8c', b = [[-0.24, 0.1, 0.17], [0.24, 0.1, 0.17], [-0.13, -0.12, 0.2], [0.14, -0.1, 0.19], [0, 0.1, 0.22]];
      b.forEach(function (p) { O(p[0], p[1], p[2], col); }); b.forEach(function (p) { O(p[0], p[1], p[2] - 0.018, col, 0, 0, 0); }); O(-0.16, -0.2, 0.08, 'rgba(255,255,255,.35)', 0.05, -0.5, 0); mood(0, 0.0, 1, g);
      if (!g) [[-0.35, 0.3], [0.35, 0.3], [-0.25, 0.4], [0.25, 0.4]].forEach(function (p) { P('#8fd0ff', [[p[0], p[1] - 0.09], [p[0] + 0.04, p[1]], [p[0], p[1] + 0.035], [p[0] - 0.04, p[1]]], 0.018); }); else [['#ff6a4d', 0.4], ['#ffd23e', 0.35], ['#5fd16a', 0.3]].forEach(function (q) { arc(q[0], 0.05, 0, -0.16, q[1], 3.7, 5.72); }); },
    baron: function (g) { P(g ? '#ff5c98' : '#57305c', [[-0.24, -0.14], [0.24, -0.14], [0.47, 0.42], [-0.47, 0.42]]); O(-0.14, 0.43, 0.12, INK, 0.05, 0, 0); O(0.14, 0.43, 0.12, INK, 0.05, 0, 0); B(-0.25, -0.12, 0.5, 0.5, 0.15, g ? '#8b7cf0' : '#4b4a63'); [0.05, 0.17, 0.29].forEach(function (y) { O(0, y, 0.03, '#ffd23e', 0, 0, 0.018); });
      [[-0.23, -0.1], [-0.08, -0.05], [0.08, -0.05], [0.23, -0.1]].forEach(function (p) { O(p[0], p[1], 0.095, '#fff', 0.075, 0, 0.025); }); O(0, -0.29, 0.25, g ? '#ffcfa6' : '#b3aebf', 0.23); mood(0, -0.31, 1, g); P('#fff', [[0, -0.21], [-0.24, -0.26], [-0.16, -0.16]], 0.022); P('#fff', [[0, -0.21], [0.24, -0.26], [0.16, -0.16]], 0.022);
      P('#ffd23e', [[-0.22, -0.46], [-0.24, -0.66], [-0.11, -0.56], [0, -0.69], [0.11, -0.56], [0.24, -0.66], [0.22, -0.46]], 0.03); O(0, -0.54, 0.035, '#e8402f', 0, 0, 0.018); }
  };
  var SIZE = { boss: 1.75, baron: 1.8, big: 1.12, kid: 0.85, pram: 1.1 };
  function grump(kind, glad) { return K.sprite('grump-' + kind + glad, 1.4, use(function () { GRUMP[kind](glad); }), SIZE[kind] > 1.5 ? 210 : 140); }
  function shadow() { return K.sprite('shade', 1.2, function (x) { x.fillStyle = 'rgba(15,8,35,.34)'; x.beginPath(); x.ellipse(0, 0, 0.36, 0.12, 0, 0, T); x.fill(); }, 60); }
  function glow(kind) { return K.sprite('glow-' + kind, 2.4, function (x) { var g = x.createRadialGradient(0, 0, 0.1, 0, 0, 1.15), n = parseInt((COLOR[kind] || '#ffffff').slice(1), 16), rgb = (n >> 16) + ',' + (n >> 8 & 255) + ',' + (n & 255); g.addColorStop(0, 'rgba(' + rgb + ',.55)'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = g; x.fillRect(-1.2, -1.2, 2.4, 2.4); }, 50); }
  function sound(kind) { return K.sprite('note-' + kind, 1, use(function () { L(INK, 0.17, [[0.12, 0.2], [0.12, -0.32], [0.34, -0.2]]); O(-0.02, 0.22, 0.19, COLOR[kind], 0.14, -0.35, 0.06); L(COLOR[kind], 0.08, [[0.12, 0.18], [0.12, -0.32], [0.34, -0.2]]); }), 70); }
  // the amplifier with its plug: what the grumps are after
  function amp(lit) { return K.sprite('amp' + lit, 3, use(function () {
    O(0, 0.42, 1.2, 'rgba(15,8,35,.35)', 0.16, 0, 0); [[-1.15, 0.62], [0.53, 0.62]].forEach(function (p) { B(p[0], -0.55, p[1], 0.98, 0.07, '#3d3260', 0.045); O(p[0] + 0.31, -0.28, 0.14, '#17102b', 0, 0, 0.03); O(p[0] + 0.31, 0.12, 0.23, '#17102b', 0, 0, 0.03); O(p[0] + 0.31, 0.12, lit ? 0.12 : 0.09, lit ? '#ff7fd0' : '#6d6190', 0, 0, 0); });
    B(-0.48, -0.26, 0.96, 0.68, 0.08, '#e8402f', 0.045); B(-0.38, -0.02, 0.76, 0.34, 0.04, '#7a1f2a', 0.03); [-0.27, -0.09, 0.09, 0.27].forEach(function (x, i) { O(x, -0.14, 0.05, ['#ffd23e', '#5fd16a', '#58b4ff', '#fff'][i], 0, 0, 0.02); }); P('#ffd23e', [[0.06, 0], [-0.13, 0.18], [-0.01, 0.18], [-0.07, 0.31], [0.13, 0.11], [0, 0.11]], 0.022);
  }), 100); }

  var LOOK = [   // ground, light spots, road edge, road, trees
    ['#3b2f66', '#4b3d80', '#251c47', '#6d5fa8', '#55c07a'], ['#1f4d52', '#2a6464', '#143539', '#c9a56b', '#4fbf76'], ['#2c3358', '#3a4370', '#1b2040', '#7d86ad', '#e07ab0'], ['#24543f', '#30694e', '#16382b', '#d6b878', '#7fd05a'],
    ['#4a2a55', '#5f386b', '#2e1838', '#b57f8f', '#ffb14a'], ['#1c4466', '#25577f', '#112c46', '#b9925f', '#5fd1c4'], ['#4b3b46', '#5f4b57', '#2f242c', '#a7a0b5', '#6fae5f'], ['#5a2350', '#742f66', '#371331', '#e0a24a', '#ff7fd0'],
    // on tour, and the world stars after that; the last word is what stands around there
    ['#2f5548', '#3b6a59', '#1d382f', '#c4a27e', '#ffb14a', 'books'], ['#c99d5e', '#dcb676', '#8f6a3b', '#f6e2b4', '#46b36a', 'palm'], ['#3a4152', '#485166', '#232834', '#9a8f8a', '#e0733d', 'bags'], ['#4a3038', '#5d3e47', '#2e1c22', '#b98d5c', '#6f9f6a', 'books'],
    ['#6f8fc4', '#86a5d6', '#49689b', '#eaf2ff', '#3f8f7a', 'pine'], ['#b5713f', '#c98552', '#7d4826', '#ecc48c', '#5f9f52', 'cactus'], ['#1d4a34', '#28603f', '#113022', '#b08a52', '#3fae55', 'fern'], ['#3f6fa8', '#4f86c2', '#294c7a', '#cfeaff', '#9fdcff', 'ice'],
    ['#1b3a5c', '#234a73', '#10253d', '#a9825a', '#ff8a5c', 'barrel'], ['#5b3a2e', '#70493a', '#3b241c', '#cda678', '#ff7a5c', 'stall'], ['#4a4a66', '#5a5a7a', '#2e2e44', '#d8cdb8', '#c9d0e0', 'vase'], ['#3b2466', '#4c3080', '#24143f', '#e29a5a', '#ff5ca8', 'tent'],
    ['#3a1f24', '#50292c', '#1f1013', '#8a6d6d', '#ff7a2e', 'lava'], ['#5a1a2a', '#722437', '#360e18', '#c98a4a', '#ffd23e', 'mask'], ['#2a2c44', '#363957', '#181a2c', '#8f93ad', '#c5c9de', 'crater'], ['#2a1a5e', '#3a2780', '#180e3a', '#ffcf5a', '#ff7fd0', 'speaker']];
  // What stands around, and on squares where nobody can play. k: the leaf colour of the place, v: 0..1 for variety.
  var PROP = {
    tree: function (k) { B(-0.06, 0.1, 0.12, 0.4, 0.03, '#5a3a45'); [[0, -0.2, 0.36], [-0.25, 0.02, 0.25], [0.25, 0.02, 0.25]].forEach(function (b) { O(b[0], b[1], b[2], k); }); [[0, -0.2, 0.34], [-0.25, 0.02, 0.23], [0.25, 0.02, 0.23]].forEach(function (b) { O(b[0], b[1], b[2], k, 0, 0, 0); }); O(-0.1, -0.32, 0.12, 'rgba(255,255,255,.22)', 0.08, -0.5, 0); },
    books: function (k, v) { ['#e8604c', '#ffd23e', '#58b4ff', '#5fd16a'].forEach(function (col, i) { var w = 0.62 - (i + Math.floor(v * 4)) % 3 * 0.09, x = -w / 2 + (i % 2 ? 0.04 : -0.04), y = 0.3 - i * 0.17; B(x, y, w, 0.17, 0.03, col); B(x + w - 0.1, y + 0.035, 0.08, 0.1, 0.01, '#fff4dc', 0.015); }); O(0.05, -0.3, 0.1, '#e8402f', 0.1); L('#4a7a3a', 0.035, [[0.05, -0.39], [0.1, -0.46]]); },
    palm: function (k) { L(INK, 0.15, [[-0.04, 0.46], [0, 0.1], [0.08, -0.24]]); L('#a8764a', 0.09, [[-0.04, 0.45], [0, 0.1], [0.08, -0.24]]); [-2.9, -2.2, -1.2, -0.4, 0.25, 2.95].forEach(function (a) { O(0.08 + Math.cos(a) * 0.22, -0.27 + Math.sin(a) * 0.17, 0.24, k, 0.085, a); }); O(0.02, -0.2, 0.06, '#7a4a2e', 0, 0, 0.022); O(0.14, -0.19, 0.06, '#7a4a2e', 0, 0, 0.022); },
    bags: function (k) { B(-0.36, 0, 0.44, 0.42, 0.06, '#3f8f9a'); L('#ffd23e', 0.05, [[-0.25, 0.02], [-0.25, 0.4]]); L('#ffd23e', 0.05, [[-0.04, 0.02], [-0.04, 0.4]]); B(0.04, 0.14, 0.32, 0.28, 0.05, k); arc(INK, 0.045, 0.2, 0.13, 0.08, Math.PI, T); B(-0.28, -0.24, 0.34, 0.23, 0.05, '#b5588f'); arc(INK, 0.045, -0.11, -0.25, 0.08, Math.PI, T); },
    pine: function (k) { B(-0.06, 0.28, 0.12, 0.18, 0.02, '#6a4632'); [[0.34, 0.34, 0], [0.28, 0.12, -0.2], [0.2, -0.1, -0.4]].forEach(function (p) { P(k, [[-p[0], p[1]], [0, p[2]], [p[0], p[1]]]); P('#fff', [[-p[0] * 0.5, (p[1] + p[2]) / 2], [0, p[2]], [p[0] * 0.5, (p[1] + p[2]) / 2], [p[0] * 0.2, (p[1] + p[2]) / 2 - 0.03], [0, (p[1] + p[2]) / 2 + 0.05], [-p[0] * 0.2, (p[1] + p[2]) / 2 - 0.03]], 0); }); },
    cactus: function (k) { O(0, 0.44, 0.3, 'rgba(60,25,10,.3)', 0.07, 0, 0); limb(k, 0.12, [[-0.02, 0.12], [-0.28, 0.12], [-0.28, -0.12]]); limb(k, 0.12, [[0.02, 0.02], [0.27, 0.02], [0.27, -0.2]]); limb(k, 0.22, [[0, 0.38], [0, -0.28]]); [[-0.05, -0.2], [0.05, 0], [-0.04, 0.2]].forEach(function (p) { L('rgba(255,255,255,.55)', 0.02, [[p[0], p[1]], [p[0], p[1] + 0.07]]); }); O(0.02, -0.42, 0.075, '#ff6f9f', 0, 0, 0.025); },
    fern: function (k) { [-2.7, -2.15, -1.57, -1, -0.45].forEach(function (a, i) { O(Math.cos(a) * 0.24, 0.28 + Math.sin(a) * 0.34, 0.31, i % 2 ? k : '#2f8f48', 0.1, a); }); [[-0.1, 0.14, '#ff6f5c'], [0.13, 0.05, '#ffd23e']].forEach(function (f) { [0, 1.26, 2.5, 3.77, 5].forEach(function (a) { O(f[0] + Math.cos(a) * 0.07, f[1] + Math.sin(a) * 0.07, 0.05, f[2], 0, 0, 0.018); }); O(f[0], f[1], 0.04, '#fff', 0, 0, 0); }); },
    ice: function (k) { P(k, [[-0.36, 0.4], [-0.3, 0], [-0.17, -0.12], [-0.08, 0.4]]); P('#e6f8ff', [[-0.16, 0.42], [-0.13, -0.28], [0.03, -0.5], [0.17, -0.22], [0.16, 0.42]]); P(k, [[0.12, 0.42], [0.19, 0.04], [0.29, -0.06], [0.37, 0.4]]); L('#fff', 0.045, [[-0.04, -0.28], [-0.05, 0.12]]); },
    barrel: function (k) { O(0, 0.12, 0.3, '#9a5f36', 0.33); L('#4a4458', 0.07, [[-0.28, 0], [0.28, 0]]); L('#4a4458', 0.07, [[-0.28, 0.26], [0.28, 0.26]]); O(0, -0.17, 0.22, '#c98a55', 0.07); O(0.03, -0.27, 0.15, k, 0.09, -0.3); O(-0.02, -0.29, 0.02, INK, 0, 0, 0); P(k, [[0.15, -0.3], [0.29, -0.42], [0.27, -0.22]], 0.028); },
    stall: function (k) { L(INK, 0.06, [[-0.32, 0.4], [-0.32, -0.2]]); L(INK, 0.06, [[0.32, 0.4], [0.32, -0.2]]); B(-0.36, 0.1, 0.72, 0.32, 0.04, '#a8683c'); ['#ff6a4d', '#ffd23e', '#5fd16a', '#ff9a4d'].forEach(function (col, i) { O(-0.24 + i * 0.16, 0.08, 0.085, col, 0, 0, 0.025); }); for (var i = 0; i < 5; i++) P(i % 2 ? '#fff' : k, [[-0.4 + i * 0.16, -0.16], [-0.32 + i * 0.128, -0.42], [-0.192 + i * 0.128, -0.42], [-0.24 + i * 0.16, -0.16]], 0.025); },
    vase: function (k, v) { B(-0.25, 0.2, 0.5, 0.23, 0.03, '#e9e2d2'); B(-0.3, 0.14, 0.6, 0.09, 0.02, '#fff'); var col = v < 0.5 ? '#4f86d9' : '#d9604f'; O(0, -0.1, 0.21, col, 0.24); B(-0.09, -0.42, 0.18, 0.13, 0.03, col); L('#ffe9a3', 0.04, [[-0.18, -0.12], [-0.09, -0.04], [0, -0.12], [0.09, -0.04], [0.18, -0.12]]); },
    tent: function (k) { P('#fff', [[-0.38, 0.42], [-0.34, 0], [0.34, 0], [0.38, 0.42]]); [-0.36, -0.08, 0.2].forEach(function (x) { P(k, [[x, 0.42], [x * 0.9, 0], [x * 0.9 + 0.14, 0], [x + 0.15, 0.42]], 0); }); P(INK, [[-0.09, 0.42], [0, 0.1], [0.09, 0.42]], 0); P(k, [[-0.42, 0.03], [0, -0.38], [0.42, 0.03]]); L(INK, 0.035, [[0, -0.38], [0, -0.52]]); P('#ffd23e', [[0, -0.52], [0.16, -0.47], [0, -0.42]], 0.02); },
    lava: function (k) { P('#4d3a40', [[-0.4, 0.42], [-0.3, 0.02], [-0.12, -0.24], [0.14, -0.26], [0.32, 0.04], [0.4, 0.42]]); P(k, [[-0.12, -0.24], [0.14, -0.26], [0.09, -0.06], [0.14, 0.18], [0.03, 0.06], [-0.05, 0.28], [-0.07, -0.04]], 0.025); O(0.01, -0.25, 0.13, '#ffd23e', 0.045, 0, 0.022); O(-0.14, -0.42, 0.05, k, 0, 0, 0.02); O(0.16, -0.46, 0.035, '#ffd23e', 0, 0, 0.018); },
    mask: function (k) { L(INK, 0.08, [[0, 0.42], [0, 0.1]]); O(0, 0.43, 0.2, '#6d3a2a', 0.05); [[-0.13, -0.16, '#fff4dc', 1], [0.15, -0.04, k, 0]].forEach(function (m) { c.beginPath(); c.moveTo(m[0] - 0.21, m[1] - 0.2); c.quadraticCurveTo(m[0], m[1] - 0.12, m[0] + 0.21, m[1] - 0.2); c.quadraticCurveTo(m[0] + 0.23, m[1] + 0.2, m[0], m[1] + 0.26); c.quadraticCurveTo(m[0] - 0.23, m[1] + 0.2, m[0] - 0.21, m[1] - 0.2); c.fillStyle = m[2]; c.fill(); edge(); [-1, 1].forEach(function (s) { O(m[0] + s * 0.09, m[1] - 0.03, 0.035, INK, 0.05, 0, 0); }); if (m[3]) arc(INK, 0.035, m[0], m[1] + 0.06, 0.09, 0.3, 2.84); else arc(INK, 0.035, m[0], m[1] + 0.19, 0.09, 3.5, 5.9); }); },
    crater: function (k, v) { if (v < 0.55) { O(0, 0.18, 0.4, k, 0.24); O(0, 0.14, 0.29, '#5a5e7a', 0.15); O(0.03, 0.18, 0.2, '#454963', 0.09, 0, 0); return; } O(0, 0.3, 0.36, k, 0.14); L(INK, 0.05, [[0, 0.28], [0, -0.44]]); P('#ff7fd0', [[0, -0.44], [0.32, -0.34], [0, -0.2]]); O(0.1, -0.33, 0.045, '#fff', 0, 0, 0); },
    speaker: function (k) { B(-0.28, -0.44, 0.56, 0.88, 0.07, '#2b2147', 0.045); O(0, -0.23, 0.13, '#6d5fa8', 0, 0, 0.03); O(0, -0.23, 0.05, '#fff', 0, 0, 0); O(0, 0.15, 0.21, '#6d5fa8', 0, 0, 0.03); O(0, 0.15, 0.1, k, 0, 0, 0.025); }
  };
  // The place of a level, painted once for each window size. o: left, top, tile, foot (where the board ends)
  function place(w, h, o, level, dpr) {
    var cv = K.canvas(w * dpr, h * dpr), x = cv.getContext('2d'), s = 11 + level, t = o.tile, R = root.Rules, l = R.LEVELS[level], k = LOOK[level], i, j, g;
    function rnd() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    x.scale(dpr, dpr); x.fillStyle = k[0]; x.fillRect(0, 0, w, h);
    for (i = 0; i < 40; i++) { x.fillStyle = k[1]; x.globalAlpha = 0.4; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, t * (0.5 + rnd() * 1.6), t * (0.2 + rnd() * 0.5), 0, 0, T); x.fill(); } x.globalAlpha = 1;
    // coloured lamps shine on the ground
    ['255,110,190', '90,190,255', '255,200,80', '120,240,150'].forEach(function (col, n) { var X = w * (n % 2 ? 0.86 : 0.12), Y = h * (0.12 + n * 0.25), r = Math.max(w * 0.4, 240); g = x.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, 'rgba(' + col + ',.22)'); g.addColorStop(1, 'rgba(' + col + ',0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); });
    x.save(); x.translate(o.left, o.top); x.scale(t, t); x.lineCap = x.lineJoin = 'round';
    var prop = PROP[k[5] || 'tree'], ways = l.way2 ? [l.way, l.way2] : [l.way];
    function way(col, wd, dy) { ways.forEach(function (w) { one(w, col, wd, dy); }); }
    function one(w, col, wd, dy) { x.strokeStyle = col; x.lineWidth = wd; x.beginPath(); w.forEach(function (p, n) { var q = p.slice(); if (!n) { if (q[0] < 0) q[0] = -20; if (q[0] > 8) q[0] = 28; if (q[1] < 0) q[1] = -4; } if (n) x.lineTo(q[0], q[1] + dy); else x.moveTo(q[0], q[1] + dy); }); x.stroke(); }
    way(k[2], 1.0, 0.05); way(k[3], 0.82, 0); x.globalAlpha = 0.22; way('#fff', 0.72, -0.02); x.globalAlpha = 0.35; way(k[3], 0.66, 0.01); x.globalAlpha = 1;
    for (i = 0; i < 90; i++) { var road = l.paths[i % l.paths.length], p = road.at(rnd() * road.length); x.fillStyle = i % 2 ? 'rgba(20,10,40,.16)' : 'rgba(255,255,255,.2)'; x.beginPath(); x.ellipse(p.x + (rnd() - 0.5) * 0.6, p.y + (rnd() - 0.5) * 0.6, 0.05 + rnd() * 0.06, 0.03 + rnd() * 0.03, 0, 0, T); x.fill(); }
    for (i = 0; i < R.COLS; i++) for (j = 0; j < R.ROWS; j++) if (!l.road[i + ',' + j] && !l.full[i + ',' + j]) { x.fillStyle = 'rgba(255,255,255,.075)'; K.box(x, i + 0.07, j + 0.07, 0.86, 0.86, 0.17); x.fill(); }
    (l.block || []).slice().sort(function (a, b) { return a[1] - b[1]; }).forEach(function (b) { c = x; x.save(); x.translate(b[0] + 0.5, b[1] + 0.48); O(0, 0.42, 0.4, 'rgba(15,8,35,.3)', 0.1, 0, 0); prop(k[4], rnd()); x.restore(); });
    x.restore();
    // trees and lamps beside the board where there is room
    var list = []; for (i = 0; i < w * h / 7000; i++) { var X = rnd() * w, Y = rnd() * h; if (X > o.left - t * 0.6 && X < o.left + t * (R.COLS + 0.6)) continue; if (ways.some(function (w) { var q = w[0], side = q[0] < 0 ? X < o.left : q[0] > 8 ? X > o.left : false; return side && Math.abs(Y + t * 0.3 - (o.top + q[1] * t)) < t * 1.2; })) continue; list.push([X, Y, rnd()]); }
    list.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (q) { c = x; x.save(); x.translate(q[0], q[1]); x.scale(t, t); O(0, 0.5, 0.36, 'rgba(15,8,35,.3)', 0.1, 0, 0); if (q[2] < 0.78) { prop(k[4], q[2] / 0.78); } else { L(INK, 0.09, [[0, 0.5], [0, -0.6]]); L('#6d6190', 0.045, [[0, 0.5], [0, -0.6]]); O(0, -0.7, 0.16, '#ffe9a3'); g = x.createRadialGradient(0, -0.7, 0.1, 0, -0.7, 0.9); g.addColorStop(0, 'rgba(255,230,150,.4)'); g.addColorStop(1, 'rgba(255,230,150,0)'); x.fillStyle = g; x.fillRect(-1, -1.7, 2, 2); } x.restore(); });
    // a string of lights along the top
    for (var a = -1; a < 3; a++) { x.strokeStyle = INK; x.lineWidth = 2.5; x.beginPath(); for (i = 0; i <= 20; i++) { var u = i / 20, sx = (a + u) * w / 2 + w * 0.1, sy = 56 + Math.sin(u * Math.PI) * 16; if (i) x.lineTo(sx, sy); else x.moveTo(sx, sy); } x.stroke(); }
    return cv;
  }
  root.Art = { who: who, grump: grump, SIZE: SIZE, COLOR: COLOR, shadow: shadow, glow: glow, note: sound, amp: amp, place: place };
})(window);
return window.Art;
},
chill: function (window) {
/* Chill Hill rules, no DOM. One square of the hill is 1 long.
 * Hot things walk up the hill to melt the igloo. Snowmen throw snowballs made of themselves,
 * so snow is everything: what you build with, what they throw and what keeps them standing. */
(function (root) {
  'use strict';
  var kit = typeof module !== 'undefined' && module.exports ? require('../../shared/actionkit.js') : root.ActionKit;
  var COLS = 8, ROWS = 11, LIVES = 10, START_SNOW = 80, POUR = 26, TAP = 4, MOVE_COST = 5, SELL = 0.7;   // SELL times Scoop's extra must stay under 1, or selling makes snow out of nothing
  var WAY = kit.path([[1.5, 11.6], [1.5, 8.5], [6.5, 8.5], [6.5, 5.5], [1.5, 5.5], [1.5, 2.5], [5.5, 2.5], [5.5, 0.9]]);
  var KEEP_OUT = ['5,0', '4,0', '6,0', '3,0'];      // the igloo and the penguins

  // cost = the snow it is built from; it can hold up to max. use = snow per throw.
  // many = throws at that many at once, far = picks the strongest it can see, tough = how much of the heat gets through,
  // gift = snow for each wave you clear, feeds = snow per second it shovels over to the snowmen next to it.
  var MEN = {
    thrower: { name: 'Thrower', cost: 20, max: 40, range: 2.5, rate: 0.62, use: 0.8, dmg: 4.6 },
    bucket: { name: 'Big Bertha', cost: 35, max: 60, range: 2.9, rate: 1.7, use: 2.6, dmg: 10, splash: 1.05 },
    breezy: { name: 'Breezy', cost: 30, max: 45, range: 1.9, rate: 0, use: 0.5, slow: 0.45, dmg: 1.6 },
    triplet: { name: 'Triplet', cost: 35, max: 55, range: 2.4, rate: 0.95, use: 0.65, dmg: 3.7, many: 3 },
    longshot: { name: 'Longshot', cost: 40, max: 55, range: 4.4, rate: 2.1, use: 2.6, dmg: 15, far: true },
    wally: { name: 'Wally', cost: 30, max: 100, range: 0, tough: 0.5 },
    cloudia: { name: 'Cloudia', cost: 45, max: 55, range: 0, gift: 10 },
    scoop: { name: 'Scoop', cost: 30, max: 70, range: 1.5, feeds: 3, extra: 1.4 }
  };
  // hp = heat to take away, sp = squares per second, heat = how fast it melts a snowman next to it
  var HOT = {
    candle: { hp: 16, sp: 0.85, heat: 0.7, pay: 5, hurt: 1 },
    chili: { hp: 11, sp: 1.65, heat: 0.6, pay: 4, hurt: 1 },
    toaster: { hp: 42, sp: 0.62, heat: 1, pay: 9, hurt: 1 },
    toast: { hp: 8, sp: 1.9, heat: 0.3, pay: 1, hurt: 1, hops: 1 },
    dryer: { hp: 34, sp: 0.75, heat: 2.2, pay: 9, hurt: 1, reach: 2.4 },
    kettle: { hp: 105, sp: 0.5, heat: 2.4, pay: 18, hurt: 2 },
    dragon: { hp: 420, sp: 0.36, heat: 4, pay: 70, hurt: 5 }
  };
  var WEATHER = { calm: { fall: 2.1 }, sun: { fall: 0.9, melt: 0.2 }, storm: { fall: 4.4, slow: 0.8 } };

  function key(x, y) { return x + ',' + y; }
  var ON_WAY = {};
  for (var s = 0; s < WAY.length; s += 0.25) { var q = WAY.at(s); if (q.y < ROWS) ON_WAY[key(Math.floor(q.x), Math.floor(q.y))] = true; }

  // What comes in wave n (from 1). The first waves teach one thing each, then it mixes and grows.
  function wave(n, rnd) {
    var list = [], add = function (kind, count, gap) { for (var i = 0; i < count; i++) list.push([kind, gap]); };
    if (n % 10 === 0) { add('candle', 6, 0.7); add('dragon', Math.ceil(n / 20), 4); add('chili', n / 2, 0.5); }
    else if (n === 1) add('candle', 6, 1.5);
    else if (n === 2) add('candle', 10, 1.1);
    else if (n === 3) { add('chili', 8, 0.8); add('candle', 5, 1); }
    else if (n === 4) { add('candle', 6, 0.8); add('toaster', 3, 2); }
    else if (n === 6) { add('dryer', 3, 2.4); add('candle', 10, 0.7); }
    else if (n === 8) { add('kettle', 2, 4); add('chili', 12, 0.5); }
    else {
      var kinds = ['candle', 'chili', 'toaster'].concat(n > 6 ? ['dryer'] : [], n > 8 ? ['kettle'] : []), budget = 60 + n * 30;
      while (budget > 0) { var k = kinds[Math.floor(rnd() * kinds.length)], c = Math.max(1, Math.round(Math.min(budget, 90 + n * 5) / (HOT[k].hp + 6))); add(k, c, { candle: 0.75, chili: 0.45, toaster: 1.4, dryer: 1.5, kettle: 2.6 }[k]); budget -= c * (HOT[k].hp + 6); }
    }
    return list;
  }
  function weather(n) { return n < 5 ? 'calm' : n % 5 === 0 ? 'storm' : n % 5 === 2 ? 'sun' : 'calm'; }
  function power(n) { return n < 6 ? 1 : Math.pow(1.105, n - 5); }

  function newRun(opts) {
    opts = opts || {};
    return { snow: START_SNOW, lives: LIVES, wave: 0, score: 0, cooled: 0, t: 0, men: [], foes: [], balls: [], queue: [], gap: 0, calm: 12, sky: 'calm', over: false, events: [], ids: 0, rnd: opts.rnd || Math.random, next: wave(1), pour: null };
  }
  function manAt(run, x, y) { return run.men.filter(function (m) { return m.x === x && m.y === y; })[0] || null; }
  function canBuild(run, x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS && KEEP_OUT.indexOf(key(x, y)) < 0 && !manAt(run, x, y); }
  function build(run, kind, x, y) {
    var k = MEN[kind]; if (!canBuild(run, x, y) || run.snow < k.cost) return null;
    run.snow -= k.cost;
    var m = { id: ++run.ids, kind: kind, x: x, y: y, body: k.cost, wait: 0.3, aim: 1, throwing: 0, road: !!ON_WAY[key(x, y)] };
    run.men.push(m); run.events.push({ type: 'build', man: m }); return m;
  }
  function move(run, m, x, y) {
    if (!canBuild(run, x, y) || run.snow < MOVE_COST) return false;
    run.snow -= MOVE_COST; m.x = x; m.y = y; m.wait = 0.5; m.road = !!ON_WAY[key(x, y)];
    run.events.push({ type: 'build', man: m }); return true;
  }
  // Sells a snowman for most of the snow that is left in it
  function worth(m) { return Math.floor(m.body * SELL); }
  function sell(run, m) {
    var i = run.men.indexOf(m), n = worth(m); if (i < 0) return -1;
    run.men.splice(i, 1); run.snow += n; if (run.pour === m) run.pour = null;
    run.events.push({ type: 'sold', man: m, snow: n }); return n;
  }
  // Packs more snow on a snowman, up to `much`. Also brings back one that is only a hat on the ground.
  function pour(run, m, much) {
    var n = Math.min(much, run.snow, MEN[m.kind].max - m.body); if (n <= 0) return 0;
    run.snow -= n; m.body += n; return n;
  }
  function start(run) {        // the next wave, before its time: the seconds left are paid in snow
    if (run.queue.length || run.foes.length || run.over) return false;
    if (run.wave) run.snow += Math.floor(run.calm);
    begin(run); return true;
  }
  function begin(run) {
    run.wave++; run.calm = 0; run.sky = weather(run.wave); run.queue = run.next; run.next = wave(run.wave + 1, run.rnd); run.gap = 0.4;
    run.events.push({ type: 'wave', wave: run.wave, sky: run.sky, boss: run.wave % 10 === 0 });
  }
  function foe(run, kind, at) {
    var h = HOT[kind], p = power(run.wave), f = { id: ++run.ids, kind: kind, s: at || 0, hp: h.hp * p, full: h.hp * p, slow: 0, hit: 0, stop: null, hop: 0, stuck: 0, x: 0, y: 0, dx: 0, dy: -1 };
    place(f); run.foes.push(f); return f;
  }
  function place(f) { var p = WAY.at(f.s); f.x = p.x; f.y = p.y; f.dx = p.dx; f.dy = p.dy; }
  function strength(m) { return 0.55 + 0.45 * Math.min(1, m.body / MEN[m.kind].cost); }
  function reach(m) { return MEN[m.kind].range * (0.8 + 0.2 * Math.min(1.5, m.body / MEN[m.kind].cost)); }

  function step(run, dt) {
    if (run.over) return;
    var sky = WEATHER[run.sky], i, j, m, k, f, h, d;
    run.t += dt; run.snow += sky.fall * dt;
    if (run.pour) pour(run, run.pour, POUR * dt);
    if (!run.queue.length && !run.foes.length) {
      if (run.wave && !run.calm) {
        run.calm = 9; run.sky = 'calm'; var bonus = 20 + Math.min(60, run.wave * 3); run.snow += bonus + gifts(run); run.score += 50 * run.wave;
        run.events.push({ type: 'cleared', wave: run.wave, snow: bonus });
      }
      if (run.wave && (run.calm -= dt) <= 0) begin(run);
    }
    if (run.queue.length && (run.gap -= dt) <= 0) { var q = run.queue.shift(); foe(run, q[0]); run.gap = q[1]; }

    for (i = 0; i < run.men.length; i++) {
      m = run.men[i]; k = MEN[m.kind]; m.throwing = Math.max(0, m.throwing - dt); m.melting = false;
      if (sky.melt) m.body = Math.max(0, m.body - sky.melt * dt);
      if (m.body <= 0) { m.flat = true; if (!m.gone) { m.gone = true; run.events.push({ type: 'melted', man: m }); } continue; }
      m.gone = false; if (m.body >= 4) m.flat = false; m.wait -= dt;   // flat = melted and not yet big enough to block the road again
      if (k.feeds) { feed(run, m, dt); continue; }
      if (!k.dmg) continue;
      var R2 = reach(m), best = null, seen = [], cx = m.x + 0.5, cy = m.y + 0.5; m.busy = false;
      for (j = 0; j < run.foes.length; j++) {
        f = run.foes[j]; if (f.y > ROWS + 0.2) continue;
        d = Math.hypot(f.x - cx, f.y - cy); if (d > R2) continue;
        if (m.kind === 'breezy') { f.slow = 0.25; f.slowBy = k.slow; m.busy = true; harm(run, f, k.dmg * strength(m) * dt, true); }
        else { seen.push(f); if (!best || (k.far ? f.hp > best.hp : f.s > best.s)) best = f; }
      }
      if (m.kind === 'breezy') { if (m.busy) m.body = Math.max(0, m.body - k.use * dt); }
      else if (best && m.wait <= 0) {
        m.wait = k.rate; m.throwing = 0.22; m.aim = best.x < cx ? -1 : 1;
        var at = k.many ? seen.sort(first).slice(0, k.many) : [best];
        for (j = 0; j < at.length && m.body > 0; j++) toss(run, m, at[j]);
        run.events.push({ type: 'throw', man: m });
      }
    }
    for (i = run.foes.length - 1; i >= 0; i--) {
      f = run.foes[i]; h = HOT[f.kind]; f.slow = Math.max(0, f.slow - dt); f.hit = Math.max(0, f.hit - dt); f.hop = Math.max(0, f.hop - dt);
      if (f.hp <= 0) { cooled(run, f); run.foes.splice(i, 1); continue; }
      // melt the snowmen close by; one that stands on the road stops the walker
      f.stop = null;
      for (j = 0; j < run.men.length; j++) {
        m = run.men[j]; if (m.body <= 0) continue;
        d = Math.hypot(m.x + 0.5 - f.x, m.y + 0.5 - f.y);
        if (m.road && !m.flat && !h.hops && d < 0.85 && ahead(f, m)) f.stop = m;
        else if (d > (h.reach || 1.15)) continue;
        if (m.road && h.hops && d < 0.7) f.hop = 0.25;
        // the longer something has been held up, the hotter it gets, so nobody can be held up for ever
        m.body = Math.max(0, m.body - h.heat * (f.stop === m ? 3 * (1 + f.stuck / 10) : 1) * (MEN[m.kind].tough || 1) * dt); m.melting = true; if (!m.body) m.flat = true;
      }
      if (f.stop) f.stuck += dt;
      else { f.s += h.sp * (f.slow > 0 ? 1 - f.slowBy : 1) * (sky.slow || 1) * dt; place(f); }
      if (f.s >= WAY.length) {
        run.lives = Math.max(0, run.lives - h.hurt); run.foes.splice(i, 1);
        run.events.push({ type: 'hurt', foe: f, hurt: h.hurt });
        if (!run.lives) { run.over = true; run.events.push({ type: 'over' }); return; }
      }
    }
    for (i = run.balls.length - 1; i >= 0; i--) {
      var b = run.balls[i]; b.t += dt; if (b.foe.hp > 0) { b.tx = b.foe.x; b.ty = b.foe.y; }
      var u = Math.min(1, b.t / b.len); b.x = b.sx + (b.tx - b.sx) * u; b.y = b.sy + (b.ty - b.sy) * u;
      if (u < 1) continue;
      run.balls.splice(i, 1); run.events.push({ type: 'splat', x: b.tx, y: b.ty, big: b.big });
      if (b.splash) { for (j = 0; j < run.foes.length; j++) { f = run.foes[j]; if (Math.hypot(f.x - b.tx, f.y - b.ty) < b.splash) harm(run, f, b.dmg); } }
      else harm(run, b.foe, b.dmg);
    }
  }
  function first(a, b) { return b.s - a.s; }
  function toss(run, m, f) {
    var k = MEN[m.kind], cx = m.x + 0.5, cy = m.y + 0.5, use = Math.min(k.use, m.body), d = Math.hypot(f.x - cx, f.y - cy); m.body -= use;
    run.balls.push({ x: cx, y: cy, sx: cx, sy: cy, foe: f, tx: f.x, ty: f.y, t: 0, len: 0.16 + d * 0.09, dmg: k.dmg * strength(m) * use / k.use, splash: k.splash || 0, big: !!k.splash });
  }
  // Cloudia's snow, paid out when a wave is cleared
  function gifts(run) {
    var sum = 0; run.men.forEach(function (m) { var n = MEN[m.kind].gift; if (!n || m.body <= 0) return; n = Math.round(n * strength(m)); sum += n; run.events.push({ type: 'gift', man: m, snow: n }); });
    return sum;
  }
  // Scoop fills up the neediest snowman next to it, from its own body. Well packed snow lasts longer (extra).
  // Never another Scoop: two of them would make snow out of nothing.
  function feed(run, m, dt) {
    var k = MEN[m.kind], to = null, low = 1; m.busy = false;
    run.men.forEach(function (n) {
      var full = n.body / MEN[n.kind].cost; if (MEN[n.kind].feeds || full >= low || Math.hypot(n.x - m.x, n.y - m.y) > k.range) return;
      low = full; to = n;
    });
    if (!to) return;
    var n = Math.min(k.feeds * dt, m.body); m.body -= n; to.body = Math.min(MEN[to.kind].max, to.body + n * k.extra); m.busy = true;
    if (m.wait <= 0) { m.wait = 0.6; m.throwing = 0.22; m.aim = to.x < m.x ? -1 : 1; run.events.push({ type: 'feed', man: m, to: to }); }
  }
  function ahead(f, m) { return (m.x + 0.5 - f.x) * f.dx + (m.y + 0.5 - f.y) * f.dy > 0.1; }
  function harm(run, f, dmg, soft) { f.hp -= dmg; if (!soft) f.hit = 0.12; }
  function cooled(run, f) {
    var h = HOT[f.kind]; run.snow += h.pay; run.cooled++;
    var pts = Math.round(h.hp * (1 + run.wave * 0.1)); run.score += pts;
    run.events.push({ type: 'cooled', foe: f, snow: h.pay, points: pts });
    if (f.kind === 'toaster') { foe(run, 'toast', f.s); foe(run, 'toast', Math.max(0, f.s - 0.5)); }
  }

  // A simple player for the title and the tests: fills up tired snowmen, builds near the road's bends.
  var SPOTS = [[2, 7], [5, 7], [2, 6], [5, 6], [2, 4], [2, 3], [3, 3], [4, 3], [5, 4], [3, 7], [4, 6], [3, 4], [6, 3], [7, 7], [0, 4], [3, 6], [4, 7], [4, 4], [0, 7], [7, 4]];
  var TEAM = ['thrower', 'thrower', 'breezy', 'triplet', 'bucket', 'cloudia', 'longshot', 'breezy', 'scoop', 'bucket'];
  function bot(run, team) {
    var low = run.men.filter(function (m) { return m.body < MEN[m.kind].cost * 0.45; }).sort(function (a, b) { return a.body - b.body; })[0];
    if (low && run.snow > 5) { pour(run, low, 12); return; }
    var n = run.men.length, all = Array.isArray(team) ? team : TEAM, kind = all[n % all.length];
    if (n < SPOTS.length && run.snow > MEN[kind].cost + Math.min(80, n * 9)) build(run, kind, SPOTS[n][0], SPOTS[n][1]);
    if (run.snow > 150) run.men.forEach(function (m) { if (run.snow > 90) pour(run, m, 6); });
  }
  var api = { COLS: COLS, ROWS: ROWS, LIVES: LIVES, MEN: MEN, HOT: HOT, WAY: WAY, ON_WAY: ON_WAY, KEEP_OUT: KEEP_OUT, TAP: TAP, MOVE_COST: MOVE_COST, wave: wave, weather: weather, newRun: newRun, step: step, build: build, move: move, worth: worth, sell: sell, pour: pour, start: start, manAt: manAt, canBuild: canBuild, reach: reach, foe: foe, bot: bot };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Rules = api;
})(window);
/* Chill Hill pictures, all drawn in code. One square of the hill is 1; things stand on y = 0.5. */
(function (root) {
  'use strict';
  var K = root.ActionKit, INK = '#2b3354', T = Math.PI * 2, c = null;
  function edge(e) { if (e === 0) return; c.strokeStyle = INK; c.lineWidth = e || 0.035; c.stroke(); }
  function O(x, y, r, col, ry, a, e) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, r, ry || r, a || 0, 0, T); c.fill(); edge(e); }
  function B(x, y, w, h, r, col, e) { c.fillStyle = col; K.box(c, x, y, w, h, r); c.fill(); edge(e); }
  function P(col, pts, e) { c.fillStyle = col; c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill(); edge(e); }
  function L(col, w, pts) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.stroke(); }
  function arc(col, w, x, y, r, a, b) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); }
  function use(fn) { return function (ctx) { c = ctx; fn(); }; }
  function snowball(x, y, r) { var g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(0.6, '#f0f7ff'); g.addColorStop(1, '#b4cdef'); O(x, y, r, g); }

  // ---------- snowmen: the body shrinks, the head and hat much less ----------
  var BULKY = { bucket: true, wally: true };
  function scarf(col) { c.strokeStyle = INK; c.lineWidth = 0.14; c.beginPath(); c.arc(0, -0.38, 0.23, 0.35, 2.8); c.stroke(); c.strokeStyle = col; c.lineWidth = 0.1; c.stroke(); }
  function buttons() { O(0, 0.08, 0.035, INK, 0, 0, 0); O(0, 0.22, 0.035, INK, 0, 0, 0); }
  function body(kind) { return K.sprite('body-' + kind, 1.7, use(function () {
    var big = BULKY[kind];
    if (!big) { L(INK, 0.075, [[-0.2, 0.02], [-0.52, -0.16]]); L('#8a5a3a', 0.045, [[-0.2, 0.02], [-0.52, -0.16]]); L(INK, 0.075, [[0.2, 0.02], [0.52, -0.16]]); L('#8a5a3a', 0.045, [[0.2, 0.02], [0.52, -0.16]]); }
    snowball(0, 0.2, big ? 0.42 : 0.33); snowball(0, -0.08, big ? 0.31 : 0.24);
    if (kind === 'bucket') { L('#e0503f', 0.11, [[-0.26, -0.24], [0.26, 0.06]]); O(0, 0.12, 0.045, INK, 0, 0, 0); O(0, 0.28, 0.045, INK, 0, 0, 0); }
    else if (kind === 'thrower') { scarf('#e0503f'); B(0.08, -0.2, 0.11, 0.26, 0.03, '#e0503f'); buttons(); }
    else if (kind === 'triplet') { scarf('#8a5fd0'); [[-0.13, 0.17], [0.13, 0.17], [0, 0.02]].forEach(function (p) { snowball(p[0], p[1], 0.1); }); }
    else if (kind === 'longshot') { scarf('#3f9a5c'); L(INK, 0.1, [[-0.23, -0.02], [0.22, 0.24]]); L('#a8703f', 0.065, [[-0.23, -0.02], [0.22, 0.24]]); L('#a8703f', 0.05, [[0.5, -0.12], [0.42, -0.36]]); L('#a8703f', 0.05, [[0.5, -0.12], [0.64, -0.34]]); L('#e0503f', 0.025, [[0.42, -0.36], [0.56, -0.24], [0.64, -0.34]]); }
    else if (kind === 'wally') { B(-0.4, -0.04, 0.8, 0.46, 0.05, '#a9dcf7'); L('#5d9fce', 0.03, [[-0.38, 0.19], [0.38, 0.19]]); [[-0.12, 0], [0.16, 0], [0.02, 1], [-0.26, 1], [0.27, 1]].forEach(function (p) { L('#5d9fce', 0.03, [[p[0], p[1] ? 0.21 : -0.02], [p[0], p[1] ? 0.4 : 0.17]]); }); L('rgba(255,255,255,.9)', 0.04, [[-0.33, 0.1], [-0.24, 0.01]]); }
    else if (kind === 'cloudia') { scarf('#ff8fb5'); L('#5aa9e6', 0.035, [[0, 0.03], [0, 0.29]]); L('#5aa9e6', 0.035, [[-0.11, 0.095], [0.11, 0.225]]); L('#5aa9e6', 0.035, [[0.11, 0.095], [-0.11, 0.225]]); }
    else if (kind === 'scoop') { scarf('#ffb52e'); buttons(); L(INK, 0.085, [[0.5, -0.36], [0.5, 0.2]]); L('#a8703f', 0.05, [[0.5, -0.36], [0.5, 0.2]]); P('#e0503f', [[0.38, 0.14], [0.62, 0.14], [0.6, 0.38], [0.5, 0.45], [0.4, 0.38]]); O(0.5, 0.17, 0.1, '#fff', 0.06, 0, 0.022); }
    else { P('#7fe0e8', [[0, -0.12], [0.09, 0.03], [0, 0.18], [-0.09, 0.03]], 0.025); }
  }), 130); }
  function head(kind, mood) { return K.sprite('head-' + kind + mood, 1.3, use(function () {
    snowball(0, 0, 0.23);
    var w = mood === 'worry';
    [-1, 1].forEach(function (k) { O(k * 0.085, -0.03, w ? 0.04 : 0.033, INK, 0, 0, 0); if (w) L(INK, 0.025, [[k * 0.15, -0.1], [k * 0.06, -0.135]]); else if (kind === 'bucket') L(INK, 0.03, [[k * 0.15, -0.12], [k * 0.04, -0.075]]); });
    P('#ff8c2e', [[-0.03, 0], [0.2, 0.055], [-0.02, 0.075]], 0.022);
    if (kind === 'breezy') O(0, 0.13, 0.06, '#5a7fb0', 0.05, 0, 0.02); else if (w) arc(INK, 0.022, 0, 0.17, 0.05, 3.5, 5.9); else arc(INK, 0.022, 0, 0.09, 0.07, 0.5, 2.6);
    hat(kind);
  }), 150); }
  function hat(kind) {
    if (kind === 'thrower') { c.fillStyle = '#3f7fd0'; c.beginPath(); c.arc(0, -0.09, 0.225, Math.PI, 0); c.closePath(); c.fill(); edge(); B(-0.25, -0.16, 0.5, 0.1, 0.05, '#fff'); O(0, -0.34, 0.075, '#fff'); }
    else if (kind === 'bucket') { P('#9fb0c6', [[-0.24, -0.1], [-0.17, -0.44], [0.17, -0.44], [0.24, -0.1]]); O(0, -0.44, 0.17, '#c9d5e4', 0.04); O(0, -0.1, 0.25, '#c9d5e4', 0.045); arc(INK, 0.03, 0, -0.42, 0.2, 3.3, 6.1); }
    else if (kind === 'triplet') { [[-0.33, -0.2, '#8a5fd0'], [0.33, -0.2, '#8a5fd0'], [0, -0.47, '#ffd34d']].forEach(function (p) { P(p[2], [[-0.2, -0.1], [p[0], p[1]], [0.2, -0.1]]); O(p[0], p[1], 0.05, '#fff', 0, 0, 0.025); }); B(-0.24, -0.16, 0.48, 0.09, 0.045, '#b793f0'); }
    else if (kind === 'longshot') { P('#3f9a5c', [[-0.19, -0.12], [-0.13, -0.36], [0.02, -0.31], [0.14, -0.37], [0.19, -0.12]]); O(0, -0.12, 0.31, '#3f9a5c', 0.055); L('#2b6e40', 0.05, [[-0.17, -0.18], [0.17, -0.18]]); P('#e0503f', [[0.1, -0.18], [0.27, -0.5], [0.2, -0.2]], 0.022); }
    else if (kind === 'wally') { c.fillStyle = '#ffc52e'; c.beginPath(); c.arc(0, -0.1, 0.23, Math.PI, 0); c.closePath(); c.fill(); edge(); B(-0.055, -0.38, 0.11, 0.26, 0.04, '#ffdc78', 0.025); B(-0.3, -0.14, 0.6, 0.075, 0.035, '#ffc52e'); }
    else if (kind === 'cloudia') { var puffs = [[-0.2, -0.22, 0.12], [0.2, -0.22, 0.12], [-0.07, -0.33, 0.14], [0.1, -0.32, 0.12], [0, -0.2, 0.14]]; puffs.forEach(function (p) { O(p[0], p[1], p[2] + 0.03, INK, 0, 0, 0); }); puffs.forEach(function (p) { O(p[0], p[1], p[2], '#8fb8ee', 0, 0, 0); }); O(-0.09, -0.36, 0.07, '#c4dcfa', 0.05, -0.4, 0); }
    else if (kind === 'scoop') { [-1, 1].forEach(function (k) { O(k * 0.23, 0, 0.065, '#8a5a3a', 0.13); }); c.fillStyle = '#e0503f'; c.beginPath(); c.arc(0, -0.13, 0.21, Math.PI, 0); c.closePath(); c.fill(); edge(); B(-0.26, -0.23, 0.52, 0.14, 0.07, '#a8744c'); }
    else { P('#bff3f7', [[-0.21, -0.08], [-0.25, -0.36], [-0.11, -0.22], [0, -0.45], [0.11, -0.22], [0.25, -0.36], [0.21, -0.08]]); O(0, -0.17, 0.045, '#4fc3d6', 0.06, 0, 0.02); }
  }
  // all that is left of a melted one
  function puddle(kind) { return K.sprite('puddle-' + kind, 1.4, use(function () { O(0, 0.34, 0.4, '#a9d4f2', 0.13, 0, 0.025); O(-0.12, 0.31, 0.12, 'rgba(255,255,255,.7)', 0.03, 0, 0); P('#ff8c2e', [[0.2, 0.28], [0.38, 0.34], [0.19, 0.37]], 0.022); O(-0.25, 0.38, 0.03, INK, 0, 0, 0); O(-0.15, 0.4, 0.03, INK, 0, 0, 0); c.save(); c.translate(-0.02, 0.32); c.rotate(0.12); hat(kind); c.restore(); }), 130); }

  // ---------- the hot things, facing us ----------
  function face(x, y, s, mood) {
    [-1, 1].forEach(function (k) { O(x + k * 0.1 * s, y, 0.062 * s, '#fff', 0.07 * s, 0, 0.018); O(x + k * 0.09 * s, y + 0.01, 0.033 * s, INK, 0, 0, 0); L(INK, 0.032 * s, [[x + k * 0.18 * s, y - 0.12 * s], [x + k * 0.05 * s, y - 0.07 * s]]); });
    if (mood === 'grin') { c.fillStyle = '#5b1530'; c.beginPath(); c.arc(x, y + 0.09 * s, 0.09 * s, 0, Math.PI); c.closePath(); c.fill(); edge(0.02); } else L(INK, 0.025 * s, [[x - 0.07 * s, y + 0.14 * s], [x, y + 0.11 * s], [x + 0.07 * s, y + 0.14 * s]]);
  }
  function feet(x, y) { O(-x, y, 0.09, INK, 0.05, 0, 0); O(x, y, 0.09, INK, 0.05, 0, 0); }
  function flame(x, y, s, f) { c.save(); c.translate(x, y); c.scale(s, s); c.rotate(f ? 0.13 : -0.1); [['#ff7a2a', 1], ['#ffd23e', 0.62], ['#fff6c8', 0.3]].forEach(function (q, i) { c.save(); c.scale(q[1], q[1]); c.fillStyle = q[0]; c.beginPath(); c.moveTo(0, -0.34); c.quadraticCurveTo(0.2, -0.1, 0.14, 0.04); c.quadraticCurveTo(0, 0.17, -0.14, 0.04); c.quadraticCurveTo(-0.2, -0.1, 0, -0.34); c.fill(); if (!i) edge(0.035); c.restore(); }); c.restore(); }
  var HOT = {
    candle: function (f) { feet(0.1, 0.42); flame(0, -0.28, 0.85, f); B(-0.17, -0.2, 0.34, 0.6, 0.07, '#ffe9c4'); P('#fff8e8', [[-0.17, -0.12], [-0.17, -0.2], [0.17, -0.2], [0.17, 0.02], [0.1, 0.03], [0.07, -0.1], [-0.06, -0.09], [-0.1, 0.03]], 0.02); face(0, 0.1, 0.85); },
    chili: function (f) { feet(0.09, 0.42); c.fillStyle = '#e5332a'; c.beginPath(); c.moveTo(-0.17, -0.2); c.quadraticCurveTo(0, -0.33, 0.18, -0.18); c.quadraticCurveTo(0.27, 0.16, 0.05, 0.36); c.quadraticCurveTo(-0.08, 0.46, -0.22, 0.35 + f * 0.04); c.quadraticCurveTo(-0.13, 0.12, -0.17, -0.2); c.fill(); edge(); O(0.09, -0.08, 0.04, 'rgba(255,255,255,.6)', 0.09, -0.3, 0); P('#4fa64a', [[-0.18, -0.19], [-0.08, -0.33], [0.1, -0.33], [0.19, -0.17], [0.06, -0.21], [0, -0.13], [-0.07, -0.21]]); L(INK, 0.09, [[0, -0.32], [0.07, -0.44]]); L('#4fa64a', 0.05, [[0, -0.32], [0.07, -0.44]]); face(0.02, 0.05, 0.8, 'grin'); },
    toaster: function (f) { feet(0.2, 0.42); B(-0.2, -0.4 - f * 0.05, 0.17, 0.32, 0.05, '#e8a955'); B(0.04, -0.36 + f * 0.05, 0.17, 0.32, 0.05, '#e8a955'); B(-0.36, -0.2, 0.72, 0.6, 0.15, '#d9e2ee'); B(-0.36, 0.24, 0.72, 0.16, 0.06, '#8fa0b8'); B(-0.25, -0.19, 0.5, 0.06, 0.03, '#ff7a2a', 0.02); B(0.33, -0.05, 0.1, 0.09, 0.02, INK, 0); face(0, 0.02, 1.05); },
    toast: function () { feet(0.1, 0.4); c.fillStyle = '#b9743a'; K.box(c, -0.24, -0.2, 0.48, 0.55, 0.08); c.fill(); edge(); O(-0.13, -0.16, 0.13, '#b9743a', 0.1, 0, 0); O(0.13, -0.16, 0.13, '#b9743a', 0.1, 0, 0); B(-0.18, -0.16, 0.36, 0.45, 0.06, '#f3c77f', 0); B(-0.08, -0.2, 0.16, 0.13, 0.03, '#ffe36b', 0.02); face(0, 0.03, 0.75, 'grin'); },
    dryer: function (f) { feet(0.08, 0.42); B(-0.08, 0.08, 0.17, 0.33, 0.06, '#a03f86'); L(INK, 0.05, [[0, 0.4], [0.2, 0.46], [0.36, 0.4 + f * 0.04]]); P('#e56bb9', [[-0.1, -0.33], [0.42, -0.24], [0.42, 0.06], [-0.1, 0.18]]); B(0.38, -0.27, 0.09, 0.36, 0.03, INK, 0); O(-0.12, -0.08, 0.29, '#e56bb9'); O(-0.12, -0.08, 0.2, '#ff9ed4', 0, 0, 0); face(-0.1, -0.08, 0.95); [-0.2, -0.09, 0.02].forEach(function (y) { L('rgba(255,140,60,.8)', 0.03, [[0.52, y], [0.62 + f * 0.05, y]]); }); },
    kettle: function (f) { feet(0.2, 0.43); arc(INK, 0.1, 0, -0.16, 0.3, 3.4, 6); arc('#6b4630', 0.055, 0, -0.16, 0.3, 3.4, 6); P('#d84a3f', [[0.24, 0.06], [0.52, -0.2], [0.58, -0.12], [0.34, 0.26]]); O(0, 0.12, 0.38, '#d84a3f', 0.31); O(-0.16, 0, 0.1, 'rgba(255,255,255,.4)', 0.06, -0.6, 0); O(0, -0.16, 0.2, '#e96d60', 0.06); O(0, -0.23, 0.05, INK, 0, 0, 0); face(-0.02, 0.1, 1.15); O(0.62, -0.32 - f * 0.05, 0.09, 'rgba(255,255,255,.85)', 0, 0, 0); O(0.7, -0.46 - f * 0.05, 0.06, 'rgba(255,255,255,.65)', 0, 0, 0); },
    dragon: function (f) { feet(0.22, 0.45); P('#7a4fb0', [[-0.25, -0.1], [-0.72, -0.4 + f * 0.12], [-0.66, 0.06], [-0.5, 0], [-0.44, 0.16], [-0.24, 0.18]]); P('#7a4fb0', [[0.25, -0.1], [0.72, -0.4 + f * 0.12], [0.66, 0.06], [0.5, 0], [0.44, 0.16], [0.24, 0.18]]); O(0, 0.15, 0.34, '#5fb562', 0.32); O(0, 0.22, 0.21, '#e4f0a8', 0.22, 0, 0.02); O(0, -0.23, 0.3, '#6fc672', 0.24); P('#ffd34d', [[-0.23, -0.38], [-0.27, -0.58], [-0.1, -0.45]], 0.025); P('#ffd34d', [[0.23, -0.38], [0.27, -0.58], [0.1, -0.45]], 0.025); O(0, -0.12, 0.19, '#9bdc92', 0.11, 0, 0.02); O(-0.06, -0.14, 0.022, INK, 0, 0, 0); O(0.06, -0.14, 0.022, INK, 0, 0, 0); face(0, -0.3, 1.15, ''); flame(0.24, -0.02, 0.5, f); }
  };
  var BIG = { dragon: 1.75, kettle: 1.12, toaster: 1.02, dryer: 1.05 };
  function hot(kind, frame) { return K.sprite('hot-' + kind + frame, 1.7, use(function () { HOT[kind](frame); }), kind === 'dragon' ? 200 : 130); }
  // the same one in ice: shown stronger and stronger as it cools
  function iced(kind) { return K.sprite('iced-' + kind, 1.7, function (x) {
    x.drawImage(hot(kind, 0).cv, -0.85, -0.85, 1.7, 1.7); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(150,215,255,.72)'; x.fillRect(-0.85, -0.85, 1.7, 1.7);
    x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = 0.05; [-0.5, -0.1, 0.3].forEach(function (d) { x.beginPath(); x.moveTo(d, 0.5); x.lineTo(d + 0.5, -0.5); x.stroke(); });
  }, kind === 'dragon' ? 200 : 130); }
  function ball() { return K.sprite('ball', 0.6, use(function () { snowball(0, 0, 0.24); }), 130); }
  function shadow() { return K.sprite('shade', 1.2, function (x) { x.fillStyle = 'rgba(50,80,140,.26)'; x.beginPath(); x.ellipse(0, 0, 0.36, 0.13, 0, 0, T); x.fill(); }, 60); }
  function flake() { return K.sprite('flake', 2.4, function (x) { x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.arc(0, 0, 1, 0, T); x.fill(); x.strokeStyle = 'rgba(120,160,215,.5)'; x.lineWidth = 0.3; x.stroke(); }, 12); }
  function penguin(n) { return K.sprite('penguin' + n, 1.1, use(function () { O(-0.1, 0.42, 0.08, '#ff9a2e', 0.04); O(0.1, 0.42, 0.08, '#ff9a2e', 0.04); O(0, 0.08, 0.25, '#39456e', 0.34); O(0, 0.15, 0.17, '#fff', 0.25, 0, 0); [-1, 1].forEach(function (k) { O(k * 0.25, 0.08, 0.06, '#39456e', 0.18, k * (n ? 1.1 : 0.3)); O(k * 0.08, -0.08, 0.05, '#fff', 0, 0, 0); O(k * 0.075, -0.075, 0.028, INK, 0, 0, 0); }); P('#ff9a2e', [[-0.055, -0.03], [0.055, -0.03], [0, 0.05]], 0.02); }), 130); }
  function igloo() { return K.sprite('igloo', 3.4, use(function () {
    O(0, 0.62, 1.35, 'rgba(50,80,140,.2)', 0.24, 0, 0); c.beginPath(); c.moveTo(-1.18, 0.62); c.bezierCurveTo(-1.25, -1.12, 1.25, -1.12, 1.18, 0.62); c.closePath();
    var g = c.createLinearGradient(-1, -0.8, 1, 0.6); g.addColorStop(0, '#fff'); g.addColorStop(1, '#bcd9f5'); c.fillStyle = g; c.fill(); c.save(); c.clip();
    [-0.36, -0.04, 0.29].forEach(function (y, i) { L('#8db5df', 0.03, [[-1.3, y], [1.3, y]]); for (var x = -1.2 + i % 2 * 0.2; x < 1.3; x += 0.42) L('#8db5df', 0.03, [[x, y], [x, y + 0.33]]); }); c.restore();
    c.beginPath(); c.moveTo(-1.18, 0.62); c.bezierCurveTo(-1.25, -1.12, 1.25, -1.12, 1.18, 0.62); c.closePath(); edge(0.05);
    c.fillStyle = '#e4f1fc'; c.beginPath(); c.arc(0, 0.32, 0.46, Math.PI, 0); c.lineTo(0.46, 0.66); c.lineTo(-0.46, 0.66); c.closePath(); c.fill(); edge(0.045); c.fillStyle = '#39456e'; c.beginPath(); c.arc(0, 0.34, 0.32, Math.PI, 0); c.lineTo(0.32, 0.66); c.lineTo(-0.32, 0.66); c.closePath(); c.fill();
    L(INK, 0.05, [[0.5, -0.55], [0.5, -1.2]]); P('#ff6f91', [[0.52, -1.2], [0.98, -1.04], [0.52, -0.88]], 0.035);
  }), 110); }
  function pine(x, X, Y, s) { c = x; x.save(); x.translate(X, Y); x.scale(s, s); O(0, 0.5, 0.42, 'rgba(50,80,140,.22)', 0.11, 0, 0); B(-0.07, 0.25, 0.14, 0.27, 0.03, '#7a4f3a'); [[0.32, 0.42, -0.12], [0.06, 0.34, -0.4], [-0.2, 0.25, -0.68]].forEach(function (t) { P('#3f8f7f', [[-t[1], t[0]], [0, t[2]], [t[1], t[0]]]); P('#fff', [[-t[1] * 0.5, t[2] + (t[0] - t[2]) * 0.5], [0, t[2]], [t[1] * 0.5, t[2] + (t[0] - t[2]) * 0.5], [t[1] * 0.2, t[2] + (t[0] - t[2]) * 0.4], [-0.02, t[2] + (t[0] - t[2]) * 0.58], [-t[1] * 0.25, t[2] + (t[0] - t[2]) * 0.4]], 0); }); x.restore(); }

  // The whole hill, painted once for each window size. o: left, top, tile
  function hill(w, h, o, dpr) {
    var cv = K.canvas(w * dpr, h * dpr), x = cv.getContext('2d'), s = 5, t = o.tile, R = root.Rules, i, j;
    function rnd() { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }
    x.scale(dpr, dpr); var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#d3e6fb'); g.addColorStop(0.25, '#eef6ff'); g.addColorStop(1, '#dbe9fb'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (i = 0; i < 34; i++) { x.fillStyle = i % 2 ? 'rgba(255,255,255,.65)' : 'rgba(168,198,236,.28)'; x.beginPath(); x.ellipse(rnd() * w, rnd() * h, t * (1 + rnd() * 2.2), t * (0.25 + rnd() * 0.4), 0, 0, T); x.fill(); }
    x.save(); x.translate(o.left, o.top); x.scale(t, t); x.lineCap = x.lineJoin = 'round';
    function way(col, wd, dy) { x.strokeStyle = col; x.lineWidth = wd; x.beginPath(); R.WAY.points.forEach(function (p, k) { var y = k ? p[1] : p[1] + 4; if (k) x.lineTo(p[0], y + dy); else x.moveTo(p[0], y + dy); }); x.stroke(); }
    way('#b7cdea', 1.06, -0.05); way('#fff', 1.02, 0.07); way('#cfa98a', 0.86, 0); way('#dcbb9b', 0.72, 0.02);
    for (i = 0; i < 150; i++) { var p = R.WAY.at(rnd() * R.WAY.length), a = rnd() - 0.5, b = rnd() - 0.5; x.fillStyle = i % 3 ? 'rgba(150,105,80,.4)' : 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(p.x + a * 0.6, p.y + b * 0.6, 0.03 + rnd() * 0.05, 0.025 + rnd() * 0.02, 0, 0, T); x.fill(); }
    // a faint dot in the middle of each place where a snowman can stand
    for (i = 0; i < R.COLS; i++) for (j = 0; j < R.ROWS; j++) if (!R.ON_WAY[i + ',' + j] && R.KEEP_OUT.indexOf(i + ',' + j) < 0) { x.fillStyle = 'rgba(110,150,205,.24)'; x.beginPath(); x.ellipse(i + 0.5, j + 0.72, 0.17, 0.065, 0, 0, T); x.fill(); }
    x.restore();
    // forest beside the hill where there is room for it
    var trees = []; for (i = 0; i < w * h / 5200; i++) { var X = rnd() * w, Y = rnd() * h; if (X > o.left - t * 0.45 && X < o.left + t * (R.COLS + 0.45) && Y > o.top - t * 0.1) continue; if (Y < 62 && X > w / 2 - 330 && X < w / 2 + 330) continue; trees.push([X, Y, t * (0.8 + rnd() * 0.6)]); }
    trees.sort(function (m, n) { return m[1] - n[1]; }).forEach(function (q) { pine(x, q[0], q[1], q[2]); });
    return cv;
  }
  root.Art = { BULKY: BULKY, body: body, head: head, puddle: puddle, hot: hot, iced: iced, BIG: BIG, ball: ball, shadow: shadow, flake: flake, penguin: penguin, igloo: igloo, hill: hill };
})(window);
return window.Art;
},
dermot: function (window) {
/*
 * Find Dermo: game rules, scoring and scene generation.
 * No DOM access here, so Node can load this file for tests.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DermotRules = factory();
})(window, function () {
  'use strict';

  var WORLD = { w: 1600, h: 1000 };

  // Points for a level: start at MAX and lose PER_SECOND every second.
  // Wrong clicks and hints add penalty seconds. Never drops below MIN.
  var SCORE = {
    max: 1000,
    perSecond: 8,
    min: 100,
    wrongClickPenalty: 5,
    hintPenalty: 15
  };

  function levelScore(seconds, penaltySeconds) {
    var t = Math.max(0, (seconds || 0) + (penaltySeconds || 0));
    return Math.max(SCORE.min, Math.round(SCORE.max - SCORE.perSecond * t));
  }

  // Everything won: the best points per place. old: a total for the first `first` places from before places were saved one by one.
  function totalOf(pts, old, first) {
    var a = 0, b = 0;
    LEVELS.forEach(function (l, i) { if (i < first) a += pts[l.id] || 0; else b += pts[l.id] || 0; });
    return Math.max(a, old || 0) + b;
  }

  // Small deterministic RNG (mulberry32) so scenes can be reproduced from a seed.
  function makeRng(seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  function weighted(rng, table) {
    var total = 0, k;
    for (k in table) total += table[k];
    var r = rng() * total;
    for (k in table) { r -= table[k]; if (r <= 0) return k; }
    return k;
  }

  var COLORS = {
    teal: '#17a3a0',
    ginger: '#d0662a',
    mustard: '#e3b22b'
  };

  // Dermo's look: teal bucket hat, bushy ginger beard,
  // round specs, mustard cardigan over a white tee, and a mug of tea.
  var DERMOT_LOOK = {
    skin: '#f2c9a6',
    hair: COLORS.ginger,
    hat: 'bucket',
    hatColor: COLORS.teal,
    beard: true,
    beardColor: COLORS.ginger,
    glasses: 'round',
    topStyle: 'cardigan',
    top: COLORS.mustard,
    top2: '#fbfbf5',
    pants: '#6b4a2f',
    item: 'mug',
    flip: false
  };

  var SKINS = ['#f7d7c0', '#f2c9a6', '#e0ac85', '#c68b5f', '#a06a42', '#7a4b2c', '#5a3622'];
  var HAIRS = ['#2b1d14', '#4a3020', '#7b5434', '#b89a62', '#e6cf8f', '#1a1a1a', '#8a8a8a', '#e8e8e8', COLORS.ginger, '#a33b2a'];
  var TOPS = ['#3b6fd6', '#2e9e57', '#8a4fc6', '#e2702b', '#d94f8a', '#3cb4d8', '#5b5b66', '#1f2b44', '#f2f2f2', '#9ccf4a', '#b0413e', '#e8d9b0', '#6d3f20', COLORS.mustard, COLORS.teal];
  var PANTS = ['#2c3e66', '#1f1f24', '#6b4a2f', '#556b2f', '#8b8b8b', '#c9b48a', '#3a2a4f', '#24506b'];
  var HAT_COLORS = ['#c0392b', '#2c3e66', '#27ae60', '#8e44ad', '#f39c12', '#ecf0f1', '#1f1f24', '#e67e22', '#d35dab', '#6d4c33', COLORS.teal];
  var ITEMS = ['none', 'none', 'none', 'none', 'balloon', 'bag', 'mug', 'icecream', 'phone'];

  // The four tell-tale features. Dermo has all four.
  function dermotFeatures(p) {
    return {
      hat: p.hat === 'bucket' && p.hatColor === COLORS.teal,
      beard: !!p.beard && p.beardColor === COLORS.ginger,
      top: p.topStyle === 'cardigan' && p.top === COLORS.mustard,
      glasses: p.glasses === 'round'
    };
  }
  function featureCount(p) {
    var f = dermotFeatures(p), n = 0;
    for (var k in f) if (f[k]) n++;
    return n;
  }

  // The same four as they look in an old photograph, where every colour is gone.
  function shapeCount(p) { return (p.hat === 'bucket') + !!p.beard + (p.topStyle === 'cardigan') + (p.glasses === 'round'); }

  // Undo features (in random order) until the person has at most maxFeatures.
  function stripFeatures(rng, p, maxFeatures) {
    var fixes = {
      hat: function () { p.hat = pick(rng, ['cap', 'beanie', 'sunhat', 'none']); },
      beard: function () { p.beard = false; },
      top: function () { p.topStyle = 'plain'; },
      glasses: function () { p.glasses = rng() < 0.5 ? 'none' : 'shades'; }
    };
    var keys = ['hat', 'beard', 'top', 'glasses'].sort(function () { return rng() - 0.5; });
    for (var i = 0; i < keys.length && featureCount(p) > maxFeatures; i++) {
      if (dermotFeatures(p)[keys[i]]) fixes[keys[i]]();
    }
  }

  function randomPerson(rng, level) {
    var hat = weighted(rng, level.hats);
    var beard = rng() < 0.18;
    var hair = pick(rng, HAIRS);
    return {
      skin: pick(rng, level.skins || SKINS),
      hair: hair,
      hairStyle: pick(rng, ['short', 'short', 'long', 'bun', 'bald', 'curly']),
      hat: hat,
      hatColor: pick(rng, HAT_COLORS),
      beard: beard,
      beardColor: rng() < 0.7 ? hair : pick(rng, HAIRS),
      glasses: rng() < 0.15 ? 'round' : rng() < 0.2 ? 'shades' : 'none',
      topStyle: weighted(rng, level.tops),
      top: pick(rng, level.topColors || TOPS),
      top2: pick(rng, TOPS),
      pants: pick(rng, PANTS),
      item: pick(rng, ITEMS),
      itemColor: pick(rng, HAT_COLORS),
      flip: rng() < 0.5
    };
  }

  // A crowd that likes his clothes: each of his things turns up as often as level.dress says.
  function dressUp(rng, p, dress) {
    if (rng() < (dress.hat || 0)) { p.hat = 'bucket'; p.hatColor = COLORS.teal; }
    if (rng() < (dress.beard || 0)) { p.beard = true; p.beardColor = p.hair = COLORS.ginger; }
    if (rng() < (dress.top || 0)) { p.topStyle = 'cardigan'; p.top = COLORS.mustard; }
    if (rng() < (dress.glasses || 0)) p.glasses = 'round';
  }

  // Lookalikes share exactly `n` of Dermo's four features.
  function makeDecoy(rng, level, n) {
    var p = randomPerson(rng, level);
    var keys = ['hat', 'beard', 'top', 'glasses'].sort(function () { return rng() - 0.5; });
    var give = keys.slice(0, n);
    give.forEach(function (k) {
      if (k === 'hat') { p.hat = 'bucket'; p.hatColor = COLORS.teal; }
      if (k === 'beard') { p.beard = true; p.beardColor = COLORS.ginger; p.hair = COLORS.ginger; }
      if (k === 'top') { p.topStyle = 'cardigan'; p.top = COLORS.mustard; }
      if (k === 'glasses') { p.glasses = 'round'; }
    });
    keys.slice(n).forEach(function (k) {
      var f = dermotFeatures(p);
      if (level.photo) {      // no colours to go by: the thing that is wrong has the wrong shape
        if (k === 'hat') p.hat = pick(rng, ['cap', 'beanie', 'sunhat', 'none']);
        if (k === 'beard') p.beard = false;
        if (k === 'top') p.topStyle = pick(rng, ['plain', 'twotone']);
        if (k === 'glasses') p.glasses = rng() < 0.5 ? 'none' : 'shades';
        return;
      }
      if (!f[k]) return;
      if (k === 'hat') p.hatColor = '#c0392b';
      if (k === 'beard') p.beard = false;
      if (k === 'top') p.top = '#3b6fd6';
      if (k === 'glasses') p.glasses = 'none';
    });
    p.decoy = true;
    return p;
  }

  // Sizes of props in world units. Props are anchored at their base (x, y).
  // "flat" props lie on the ground and are drawn under everyone.
  var PROP_SIZES = {
    umbrella: { w: 70, h: 78 },
    towel: { w: 46, h: 24, flat: true },
    sandcastle: { w: 40, h: 30 },
    palm: { w: 70, h: 130 },
    stall: { w: 130, h: 96 },
    crates: { w: 40, h: 30 },
    fountain: { w: 150, h: 70 },
    lamp: { w: 16, h: 90 },
    pine: { w: 56, h: 100 },
    snowman: { w: 30, h: 48 },
    rink: { w: 380, h: 170, flat: true },
    cocoa: { w: 90, h: 80 },
    speaker: { w: 56, h: 120 },
    tower: { w: 40, h: 160 },
    foodtruck: { w: 140, h: 80 },
    oak: { w: 90, h: 120 },
    bench: { w: 60, h: 26 },
    blanket: { w: 56, h: 30, flat: true },
    pond: { w: 260, h: 110, flat: true },
    pillar: { w: 28, h: 140 },
    board: { w: 110, h: 120 },
    kiosk: { w: 70, h: 80 },
    enclosure: { w: 210, h: 90 },
    bollard: { w: 16, h: 18 },
    nets: { w: 50, h: 26 },
    puddle: { w: 70, h: 22, flat: true },
    phonebox: { w: 30, h: 80 },
    carousel: { w: 190, h: 150 },
    balloons: { w: 40, h: 110 },
    pool: { w: 470, h: 200, flat: true },
    lounger: { w: 60, h: 26, flat: true },
    slide: { w: 120, h: 150 },
    checkin: { w: 170, h: 74 },
    luggage: { w: 46, h: 34 },
    seats: { w: 110, h: 34 },
    sign: { w: 90, h: 120 },
    skis: { w: 26, h: 52 },
    cabin: { w: 130, h: 104 },
    flag: { w: 22, h: 50 },
    dino: { w: 300, h: 150 },
    statue: { w: 44, h: 110 },
    vase: { w: 30, h: 56 },
    tractor: { w: 130, h: 92 },
    hay: { w: 54, h: 38 },
    pumpkins: { w: 48, h: 26 },
    scarecrow: { w: 50, h: 84 },
    tent: { w: 120, h: 110 },
    barrels: { w: 52, h: 40 },
    banner: { w: 26, h: 110 },
    shields: { w: 80, h: 50 },
    funnel: { w: 90, h: 130 },
    lifeboat: { w: 110, h: 44 },
    ring: { w: 26, h: 40 },
    rack: { w: 110, h: 60 },
    till: { w: 90, h: 50 },
    mannequin: { w: 26, h: 62 },
    crater: { w: 130, h: 50, flat: true },
    rocket: { w: 80, h: 180 },
    rover: { w: 96, h: 56 },
    dome: { w: 170, h: 96 },
    teapot: { w: 130, h: 104 },
    teatable: { w: 80, h: 50 },
    poster: { w: 70, h: 100 },
    tank: { w: 170, h: 100 },
    jelly: { w: 60, h: 130 },
    coral: { w: 60, h: 44 },
    foam: { w: 64, h: 52 },
    arch: { w: 220, h: 140 },
    drinks: { w: 110, h: 50 },
    shelf: { w: 150, h: 110 },
    desk: { w: 100, h: 50 },
    globe: { w: 38, h: 58 },
    greenhouse: { w: 140, h: 92 },
    cabbages: { w: 90, h: 34, flat: true },
    shed: { w: 80, h: 90 },
    barrow: { w: 58, h: 36 },
    booth: { w: 140, h: 74 },
    bar: { w: 150, h: 60 },
    chair: { w: 46, h: 62 },
    pole: { w: 20, h: 92 },
    podium: { w: 132, h: 62 },
    camel: { w: 96, h: 84 },
    cactus: { w: 42, h: 80 },
    oldcar: { w: 130, h: 76 },
    bicycle: { w: 66, h: 44 },
    camera: { w: 42, h: 72 },
    fern: { w: 84, h: 54 },
    jungletree: { w: 96, h: 150 },
    totem: { w: 46, h: 112 },
    pod: { w: 110, h: 92 },
    panel: { w: 150, h: 70 },
    planter: { w: 34, h: 82 },
    house: { w: 62, h: 52 },
    treetop: { w: 30, h: 38 },
    hotair: { w: 110, h: 150 },
    crystal: { w: 52, h: 60 },
    rock: { w: 40, h: 72 },
    minecart: { w: 72, h: 48 },
    chart: { w: 62, h: 112 },
    specs: { w: 120, h: 64 },
    sofa: { w: 104, h: 44 },
    taxi: { w: 110, h: 48 },
    lights: { w: 22, h: 100 },
    igloo: { w: 112, h: 66 },
    sled: { w: 84, h: 40 },
    penguins: { w: 54, h: 34 },
    hatstand: { w: 46, h: 92 },
    bighat: { w: 150, h: 92 },
    hatboxes: { w: 52, h: 48 },
    longtable: { w: 184, h: 52 },
    cake: { w: 52, h: 62 },
    familytree: { w: 100, h: 124 },
    conveyor: { w: 220, h: 62 },
    robotarm: { w: 84, h: 122 },
    boiler: { w: 64, h: 104 }
  };

  var TURN_AT = 24;      // people who float are turned round a point this far above their feet
  // Person sprite footprint relative to their feet (x, y).
  var PERSON_BOX = { left: -9, right: 9, top: -48, bottom: 2 };

  var LEVELS = [
    {
      id: 'beach', icon: '🏖️',
      name: 'Sunny Beach',
      blurb: 'Dermo is on holiday. Somewhere between the umbrellas he is sipping tea in the sun.',
      count: 150,
      decoys: 5,
      decoyFeatures: 2,
      walk: { y0: 230, y1: 985 },
      hats: { none: 5, sunhat: 3, cap: 3, bucket: 1, headband: 1 },
      tops: { plain: 7, twotone: 3, cardigan: 1 },
      props: { umbrella: 12, towel: 22, sandcastle: 6, palm: 4 }
    },
    {
      id: 'market', icon: '🧺',
      name: 'Market Day',
      blurb: 'Saturday market in the old square. Dermo is hunting for the perfect teabag.',
      count: 230,
      decoys: 9,
      decoyFeatures: 2,
      walk: { y0: 120, y1: 985 },
      hats: { none: 6, cap: 3, beanie: 2, bucket: 1, sunhat: 1, headband: 1 },
      tops: { plain: 6, twotone: 3, cardigan: 2 },
      props: { stall: 9, crates: 10, fountain: 1, lamp: 6 }
    },
    {
      id: 'snow', icon: '⛄',
      name: 'Winter Fair',
      blurb: 'Hats everywhere. Dermo refuses to swap his bucket hat for a beanie.',
      count: 300,
      decoys: 14,
      decoyFeatures: 3,
      walk: { y0: 110, y1: 985 },
      hats: { beanie: 8, none: 2, cap: 1, bucket: 2, headband: 1 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { pine: 14, snowman: 6, rink: 1, cocoa: 3 }
    },
    {
      id: 'festival', icon: '🎸',
      name: 'Festival Night',
      blurb: 'The headline act is on. Dermo is somewhere in the crowd with a very full mug.',
      count: 400,
      decoys: 20,
      decoyFeatures: 3,
      walk: { y0: 270, y1: 985 },
      hats: { none: 6, cap: 3, beanie: 2, bucket: 2, sunhat: 1, headband: 2 },
      tops: { plain: 5, twotone: 4, cardigan: 3 },
      props: { speaker: 4, tower: 3, foodtruck: 3 }
    },
    {
      id: 'park', icon: '🌳',
      name: 'Picnic in the Park',
      blurb: 'Sunday in the park. Dermo brought a flask, a blanket and absolutely no sandwiches.',
      count: 430,
      decoys: 22,
      decoyFeatures: 3,
      walk: { y0: 150, y1: 985 },
      hats: { none: 6, sunhat: 3, cap: 3, bucket: 2, headband: 1 },
      tops: { plain: 6, twotone: 3, cardigan: 3 },
      props: { pond: 1, oak: 9, bench: 8, blanket: 14 }
    },
    {
      id: 'station', icon: '🚉',
      name: 'Rush Hour Station',
      blurb: 'The 8:15 is late again. Dermo is calmly waiting with a cup of tea while everyone rushes past.',
      count: 460,
      decoys: 24,
      decoyFeatures: 3,
      walk: { y0: 200, y1: 985 },
      hats: { none: 8, cap: 2, beanie: 2, bucket: 2, headband: 1 },
      tops: { plain: 6, twotone: 3, cardigan: 3 },
      props: { pillar: 8, board: 2, bench: 6, kiosk: 2 }
    },
    {
      id: 'zoo', icon: '🐧',
      name: 'Day at the Zoo',
      blurb: 'Dermo wants to see the penguins. Everyone else wants to see the penguins too.',
      count: 480,
      decoys: 26,
      decoyFeatures: 3,
      walk: { y0: 130, y1: 985 },
      hats: { none: 5, sunhat: 3, cap: 4, bucket: 2, headband: 1 },
      tops: { plain: 6, twotone: 3, cardigan: 3 },
      props: { enclosure: 4, oak: 5, kiosk: 2, balloons: 3 }
    },
    {
      id: 'harbour', icon: '⚓',
      name: 'Harbour Walk',
      blurb: 'Fish and chips by the water. Dermo only came for the tea stand at the end of the pier.',
      count: 500,
      decoys: 28,
      decoyFeatures: 3,
      walk: { y0: 250, y1: 985 },
      hats: { none: 5, cap: 3, beanie: 3, bucket: 3, sunhat: 1 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { nets: 8, bollard: 14, crates: 6, lamp: 6 }
    },
    {
      id: 'rain', icon: '☔',
      name: 'Rainy High Street',
      blurb: 'Bucket hats are suddenly very popular. Dermo was wearing his long before it rained.',
      count: 540,
      decoys: 32,
      decoyFeatures: 3,
      walk: { y0: 140, y1: 985 },
      hats: { bucket: 6, none: 3, beanie: 3, cap: 2 },
      tops: { plain: 5, twotone: 3, cardigan: 4 },
      props: { puddle: 18, phonebox: 4, lamp: 8 }
    },
    {
      id: 'carnival', icon: '🎠',
      name: 'Grand Carnival',
      blurb: 'The biggest crowd of the year. Find Dermo one last time, somewhere near the carousel.',
      count: 600,
      decoys: 38,
      decoyFeatures: 3,
      walk: { y0: 190, y1: 985 },
      hats: { none: 5, cap: 3, beanie: 2, bucket: 3, sunhat: 2, headband: 2 },
      tops: { plain: 5, twotone: 4, cardigan: 4 },
      props: { carousel: 1, balloons: 5, foodtruck: 2, stall: 3 }
    },
    // 26 Dec 2026: twelve more places. rows: people sit in seats; dark: you search with a torch;
    // skins: other skin colours; dress: how often the crowd wears one of his things; crowdFeatures: how many of them at most.
    {
      id: 'pool', icon: '🏊',
      name: 'Splash Pool',
      blurb: 'Everybody in! Dermo does not take his hat off to swim. Or put down his tea.',
      count: 440,
      decoys: 30,
      decoyFeatures: 3,
      walk: { y0: 150, y1: 985 },
      hats: { none: 6, cap: 2, sunhat: 3, bucket: 3, headband: 2 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { pool: 3, lounger: 12, umbrella: 5, slide: 1, palm: 3 }
    },
    {
      id: 'stadium', icon: '🏟️',
      name: 'Cup Final',
      blurb: 'Ninety minutes, extra time and penalties. Dermo is only here for the half-time tea.',
      count: 560,
      decoys: 34,
      decoyFeatures: 3,
      walk: { y0: 330, y1: 985 },
      hats: { none: 5, cap: 5, beanie: 3, bucket: 3 },
      tops: { plain: 4, twotone: 6, cardigan: 3 },
      props: {},
      rows: { x: 27, y: 46, aisles: [300, 800, 1300] }
    },
    {
      id: 'dark', icon: '🔦',
      name: 'Power Cut',
      blurb: 'All the lights went out at the night market. Good thing you brought a torch.',
      count: 260,
      decoys: 16,
      decoyFeatures: 3,
      walk: { y0: 130, y1: 985 },
      hats: { none: 5, cap: 3, beanie: 1, bucket: 3, sunhat: 2, headband: 1 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { stall: 6, lamp: 9, crates: 8 },
      dark: true
    },
    {
      id: 'airport', icon: '✈️',
      name: 'Gate 22',
      blurb: 'The flight is delayed. Dermo has made himself comfortable, but where?',
      count: 500,
      decoys: 36,
      decoyFeatures: 3,
      walk: { y0: 250, y1: 985 },
      hats: { none: 6, cap: 4, beanie: 2, bucket: 3, sunhat: 1 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { checkin: 3, luggage: 16, seats: 9, sign: 3 }
    },
    {
      id: 'ski', icon: '⛷️',
      name: 'Ski Slope',
      blurb: 'Fresh snow, fast skis and one man walking slowly downhill with a full mug.',
      count: 480,
      decoys: 38,
      decoyFeatures: 3,
      walk: { y0: 170, y1: 985 },
      hats: { beanie: 8, none: 2, bucket: 4, headband: 3 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { pine: 16, skis: 14, cabin: 2, flag: 10 }
    },
    {
      id: 'museum', icon: '🦕',
      name: 'Museum Monday',
      blurb: 'Free entry today! Dermo says the dinosaur reminds him of an old friend.',
      count: 500,
      decoys: 40,
      decoyFeatures: 3,
      walk: { y0: 210, y1: 985 },
      hats: { none: 5, cap: 3, beanie: 1, bucket: 3, sunhat: 2, headband: 1 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { dino: 2, statue: 6, vase: 9, bench: 5 }
    },
    {
      id: 'farm', icon: '🎃',
      name: 'Harvest Festival',
      blurb: 'Pumpkins, hay and a very big tractor. Dermo is comparing scarecrows.',
      count: 520,
      decoys: 42,
      decoyFeatures: 3,
      walk: { y0: 160, y1: 985 },
      hats: { none: 4, sunhat: 6, cap: 3, bucket: 4 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { tractor: 2, hay: 12, pumpkins: 14, scarecrow: 5 }
    },
    {
      id: 'castle', icon: '🏰',
      name: 'Castle Fair',
      blurb: 'A thousand years ago, everybody drank ale. Dermo asked if they had any tea.',
      count: 540,
      decoys: 46,
      decoyFeatures: 3,
      walk: { y0: 230, y1: 985 },
      hats: { none: 5, cap: 1, beanie: 3, bucket: 4, headband: 4 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { tent: 6, barrels: 9, banner: 8, shields: 5 }
    },
    {
      id: 'ferry', icon: '⛴️',
      name: 'Ferry to the Islands',
      blurb: 'Two hours on deck, with waves on both sides. The tea is staying in the mug. So far.',
      count: 520,
      decoys: 48,
      decoyFeatures: 3,
      walk: { y0: 210, y1: 850 },
      hats: { none: 5, cap: 3, beanie: 4, bucket: 4, sunhat: 1 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { funnel: 2, lifeboat: 5, bench: 9, ring: 8 }
    },
    {
      id: 'sale', icon: '🧥',
      name: 'The Cardigan Sale',
      blurb: 'Mustard cardigans, half price, today only. This will not make it easier.',
      count: 540,
      decoys: 54,
      decoyFeatures: 3,
      walk: { y0: 200, y1: 985 },
      hats: { none: 5, cap: 3, beanie: 1, bucket: 3, sunhat: 2, headband: 1 },
      tops: { cardigan: 7, plain: 2, twotone: 1 },
      props: { rack: 10, till: 3, mannequin: 7 },
      dress: { top: 0.45 }
    },
    {
      id: 'moon', icon: '🌙',
      name: 'Moon Base',
      blurb: 'The kettle takes for ever up here. The locals are friendly, and rather green.',
      count: 560,
      decoys: 58,
      decoyFeatures: 3,
      walk: { y0: 160, y1: 985 },
      hats: { none: 5, cap: 2, beanie: 2, bucket: 4, headband: 3 },
      tops: { plain: 5, twotone: 3, cardigan: 3 },
      props: { crater: 9, rocket: 2, rover: 3, dome: 3 },
      skins: ['#8fd46a', '#6fc48a', '#a8e07a', '#7ab8e0', '#b39ae6', '#f2c9a6', '#5fae7a']
    },
    {
      id: 'fanclub', icon: '🫖',
      name: 'The Dermo Fan Club',
      blurb: 'They love him so much that they all came dressed as him. Only one is the real one.',
      count: 520,
      decoys: 95,
      decoyFeatures: 3,
      walk: { y0: 190, y1: 985 },
      hats: { bucket: 6, none: 3, cap: 1, beanie: 1 },
      tops: { cardigan: 5, plain: 3, twotone: 2 },
      props: { teapot: 3, teatable: 9, poster: 4, balloons: 5 },
      dress: { hat: 0.35, beard: 0.3, top: 0.3, glasses: 0.3 },
      crowdFeatures: 2
    },
    // Later on 26 Dec 2026: twenty more, harder and with new twists (art in places2.js). waist: up to the waist in balls;
    // move: everybody walks, this fast, and props stand above y = back; fog, snow, lights (spotlights that wander, night: how
    // dark it is between them, lit: what is always lit); photo: no colours; float: people hang every way up; size: small people; torch: a smaller
    // torch; copies: robots with all four of his things but no tea.
    {
      id: 'aquarium', icon: '🐠', name: 'The Aquarium',
      blurb: 'Sharks, jellyfish and a very slow turtle. Dermo is waving at a fish that looks like his uncle.',
      decoyFeatures: 3, count: 500, decoys: 60, walk: { y0: 230, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 5, cap: 4, beanie: 2, bucket: 4, sunhat: 1 },
      props: { tank: 5, jelly: 5, coral: 12, bench: 5 }
    },
    {
      id: 'ballpit', icon: '🔴', name: 'The Ball Pit',
      blurb: 'Grown-ups welcome! Everybody is in up to the waist. The tea stays above the balls.',
      decoyFeatures: 3, count: 540, decoys: 62, walk: { y0: 170, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 6, cap: 4, headband: 3, bucket: 4 },
      props: { slide: 3, foam: 10 }, waist: true
    },
    {
      id: 'marathon', icon: '🏃', name: 'City Marathon',
      blurb: 'The whole crowd is moving, and so is Dermo. He says he is not running, only late for tea.',
      decoyFeatures: 3, count: 420, decoys: 56, walk: { y0: 190, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 5, cap: 5, headband: 5, bucket: 4 },
      props: { arch: 2, drinks: 4, banner: 4 }, back: 330, move: 30
    },
    {
      id: 'library', icon: '📚', name: 'The Quiet Library',
      blurb: 'Shhh! Forty thousand books and one man who slurps.',
      decoyFeatures: 3, count: 520, decoys: 66, walk: { y0: 200, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 7, beanie: 3, cap: 2, bucket: 4 },
      props: { shelf: 11, desk: 7, globe: 6 }, dress: { glasses: 0.35 }
    },
    {
      id: 'fog', icon: '🌫️', name: 'Foggy Allotment',
      blurb: 'The fog rolls in and out between the cabbages. Wait for a gap, or look faster.',
      decoyFeatures: 3, count: 480, decoys: 62, walk: { y0: 170, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 4, cap: 3, beanie: 3, bucket: 5, sunhat: 2 },
      props: { greenhouse: 3, shed: 4, barrow: 8, cabbages: 12 }, fog: 14
    },
    {
      id: 'disco', icon: '🪩', name: 'Disco Night',
      blurb: 'Only the spotlights show who is on the floor. Dermo is doing the teapot.',
      decoyFeatures: 3, count: 460, decoys: 60, walk: { y0: 210, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 5, cap: 3, headband: 4, bucket: 4 },
      props: { booth: 1, bar: 3, speaker: 6 }, lights: 8, night: 0.9, lit: [[660, 100, 150], [800, 100, 150], [940, 100, 150]]
    },
    {
      id: 'beards', icon: '🧔', name: 'Beard of the Year',
      blurb: 'Every ginger beard in the country is here today. Dermo came third in 2009.',
      decoyFeatures: 3, count: 540, decoys: 74, walk: { y0: 200, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 6, cap: 3, beanie: 2, bucket: 4 },
      props: { chair: 10, pole: 9, podium: 2, shields: 3 }, dress: { beard: 0.6 }
    },
    {
      id: 'desert', icon: '🐫', name: 'Desert Caravan',
      blurb: 'Forty degrees in the shade, and there is no shade. Dermo ordered his tea extra hot.',
      decoyFeatures: 3, count: 580, decoys: 78, walk: { y0: 220, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { sunhat: 5, bucket: 6, none: 2, cap: 3, headband: 3 },
      props: { camel: 9, cactus: 12, tent: 4 }
    },
    {
      id: 'photo', icon: '📷', name: 'The Old Photograph',
      blurb: "Found in grandpa's attic, and all the colours are gone. Look at the shapes: hat, beard, specs, cardigan.",
      decoyFeatures: 3, count: 440, decoys: 58, walk: { y0: 190, y1: 985 }, hats: { none: 4, cap: 4, beanie: 2, bucket: 5, sunhat: 3 },
      tops: { plain: 5, twotone: 3, cardigan: 5 },
      props: { oldcar: 4, bicycle: 7, camera: 5, lamp: 7 }, photo: true
    },
    {
      id: 'jungle', icon: '🦜', name: 'Jungle Trail',
      blurb: 'The guide says stay together. Nobody stayed together.',
      decoyFeatures: 3, count: 560, decoys: 82, walk: { y0: 180, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { sunhat: 4, bucket: 7, none: 2, cap: 3, headband: 2 },
      props: { jungletree: 9, totem: 4, fern: 20 }, topColors: ['#3f7a3a', '#6d8f3a', '#8a7a3a', '#c9a13a', '#e3b22b', '#a05a2c', '#4f6b52']
    },
    {
      id: 'orbit', icon: '🛰️', name: 'Zero Gravity',
      blurb: 'No up, no down. The tea floats too, but Dermo has a firm grip on the mug.',
      decoyFeatures: 3, count: 420, decoys: 70, walk: { y0: 170, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 4, cap: 4, beanie: 3, bucket: 5, headband: 2 },
      props: { pod: 5, panel: 5, planter: 7 }, float: true
    },
    {
      id: 'balloon', icon: '🎈', name: 'From the Balloon',
      blurb: 'You are high above the village fair, and everybody is tiny. Zoom in!',
      decoyFeatures: 3, count: 900, decoys: 90, walk: { y0: 150, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 5, cap: 3, sunhat: 3, bucket: 4 },
      props: { hotair: 3, house: 16, treetop: 34 }, size: 0.62
    },
    {
      id: 'cave', icon: '🦇', name: 'Crystal Cave',
      blurb: 'It is dark down here, and this torch is smaller than the last one.',
      decoyFeatures: 3, count: 380, decoys: 56, walk: { y0: 150, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 4, cap: 5, beanie: 2, bucket: 5 },
      props: { crystal: 14, rock: 14, minecart: 5, lamp: 4 }, dark: true, torch: 0.8
    },
    {
      id: 'optician', icon: '👓', name: "Opticians' Ball",
      blurb: 'Everybody here wears round specs. They can all see him. Can you?',
      decoyFeatures: 3, count: 580, decoys: 92, walk: { y0: 200, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 5, cap: 3, beanie: 2, bucket: 5 },
      props: { chart: 8, specs: 5, sofa: 7 }, dress: { glasses: 0.8, beard: 0.25 }, crowdFeatures: 2
    },
    {
      id: 'crossing', icon: '🚦', name: 'Rush Hour Crossing',
      blurb: 'Green light! Everybody walks, in every direction, at the same time.',
      decoyFeatures: 3, count: 480, decoys: 78, walk: { y0: 190, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 5, cap: 4, beanie: 3, bucket: 5, headband: 1 },
      props: { taxi: 5, lights: 6, kiosk: 3 }, back: 320, move: 52
    },
    {
      id: 'pole', icon: '❄️', name: 'Storm at the Pole',
      blurb: 'The snow blows sideways. Dermo has asked the penguins for directions.',
      decoyFeatures: 3, count: 540, decoys: 84, walk: { y0: 190, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { beanie: 6, bucket: 6, none: 1, headband: 2 },
      props: { igloo: 5, sled: 7, penguins: 14, flag: 9 }, snow: true, fog: 9, topColors: ['#ffffff', '#e8f1f8', '#cfe0ee', '#f2f2f2', '#e3b22b', '#d8cfa8', '#9fb8cc']
    },
    {
      id: 'hats', icon: '🎩', name: 'Teal Hat Day',
      blurb: 'A free teal bucket hat for every visitor. Dermo already had one.',
      decoyFeatures: 3, count: 600, decoys: 100, walk: { y0: 200, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { bucket: 6, none: 3, cap: 1 },
      props: { hatstand: 12, bighat: 3, hatboxes: 12 }, dress: { hat: 0.75, top: 0.2 }, crowdFeatures: 2
    },
    {
      id: 'opera', icon: '🎭', name: 'Night at the Opera',
      blurb: 'The lights go down, the lady sings, and somewhere in the stalls somebody is stirring his tea.',
      decoyFeatures: 3, count: 520, decoys: 86, walk: { y0: 330, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 5, cap: 2, bucket: 5, beanie: 1, headband: 1 },
      props: {}, rows: { x: 27, y: 46, aisles: [420, 1180] }, lights: 5, night: 0.9, lit: [[640, 140, 190], [800, 140, 200], [960, 140, 190]]
    },
    {
      id: 'family', icon: '🎂', name: 'Family Reunion',
      blurb: 'Cousins, uncles and a grandpa, all with the family looks. Only one of them is Dermo.',
      decoyFeatures: 3, count: 600, decoys: 125, walk: { y0: 200, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { bucket: 6, none: 3, cap: 2, beanie: 1 },
      props: { longtable: 5, cake: 5, familytree: 3, balloons: 6 }, dress: { hat: 0.45, beard: 0.55, top: 0.4, glasses: 0.45 }, crowdFeatures: 2
    },
    {
      id: 'factory', icon: '🤖', name: 'The Dermo Factory',
      blurb: "Forty robots, exactly like him: hat, beard, specs, cardigan. But robots don't drink tea!",
      decoyFeatures: 3, count: 460, decoys: 90, walk: { y0: 200, y1: 985 },
      tops: { plain: 5, twotone: 3, cardigan: 3 }, hats: { none: 4, cap: 4, beanie: 2, bucket: 5 },
      props: { conveyor: 4, robotarm: 5, boiler: 5, crates: 7 }, copies: 40
    }
  ];

  function rectsOverlap(a, b, pad) {
    pad = pad || 0;
    return a.x0 < b.x1 + pad && a.x1 > b.x0 - pad && a.y0 < b.y1 + pad && a.y1 > b.y0 - pad;
  }
  function propRect(pr) {
    var s = PROP_SIZES[pr.type];
    return { x0: pr.x - s.w / 2, x1: pr.x + s.w / 2, y0: pr.y - s.h, y1: pr.y };
  }
  function personRect(p) {
    var k = p.size || 1;
    return { x0: p.x + PERSON_BOX.left * k, x1: p.x + PERSON_BOX.right * k, y0: p.y + PERSON_BOX.top * k, y1: p.y + PERSON_BOX.bottom * k };
  }

  function placeProps(rng, level) {
    var props = [];
    var order = Object.keys(level.props).sort(function (a, b) {
      return PROP_SIZES[b].w * PROP_SIZES[b].h - PROP_SIZES[a].w * PROP_SIZES[a].h;
    });
    order.forEach(function (type) {
      var size = PROP_SIZES[type];
      for (var n = 0; n < level.props[type]; n++) {
        for (var tries = 0; tries < 200; tries++) {
          var pr = {
            type: type,
            x: size.w / 2 + 10 + rng() * (WORLD.w - size.w - 20),
            y: level.walk.y0 + size.h * 0.7 + rng() * (level.walk.y1 - level.walk.y0 - size.h * 0.7),
            seed: Math.floor(rng() * 1e9)
          };
          if (type === 'speaker' || type === 'tower') {
            // Keep sound gear towards the sides / back of the crowd.
            pr.x = rng() < 0.5 ? 40 + rng() * 260 : WORLD.w - 40 - rng() * 260;
          }
          if (level.back) pr.y = Math.max(level.walk.y0 + 20, size.h) + rng() * (level.back - Math.max(level.walk.y0 + 20, size.h));
          pr.y = Math.min(pr.y, level.walk.y1);
          var r = propRect(pr);
          var clash = props.some(function (o) { return rectsOverlap(r, propRect(o), 12); });
          if (!clash) { props.push(pr); break; }
        }
      }
    });
    return props;
  }

  // Build a full scene for a level. Same seed, same scene.
  function generateScene(levelIndex, seed) {
    var level = LEVELS[levelIndex];
    var rng = makeRng(seed);
    var props = placeProps(rng, level);
    var size = level.size || 1;
    var tall = props.filter(function (pr) { return !PROP_SIZES[pr.type].flat; });

    function blocked(x, y) {
      var r = personRect({ x: x, y: y, size: size });
      return tall.some(function (pr) { return rectsOverlap(r, propRect(pr), 2); });
    }
    // Seats in rows: every seat is used once.
    var seats = [];
    if (level.rows) {
      for (var sy = level.walk.y0 + 50; sy <= level.walk.y1; sy += level.rows.y) for (var sx = 22; sx < WORLD.w - 16; sx += level.rows.x) {
        if (!level.rows.aisles.some(function (a) { return Math.abs(sx - a) < 24; })) seats.push({ x: sx, y: sy });
      }
    }
    function spot() {
      if (level.rows) return seats.length ? seats.splice(Math.floor(rng() * seats.length), 1)[0] : null;
      for (var tries = 0; tries < 400; tries++) {
        var x = 14 + rng() * (WORLD.w - 28);
        var y = level.walk.y0 + 48 + rng() * (level.walk.y1 - level.walk.y0 - 48);
        if (!blocked(x, y)) return { x: x, y: y };
      }
      return null;
    }

    var people = [];
    for (var i = 0; i < level.count; i++) {
      var s = spot();
      if (!s) continue;
      var p = randomPerson(rng, level);
      if (level.dress) dressUp(rng, p, level.dress);
      stripFeatures(rng, p, level.crowdFeatures || 1);
      if (level.photo && shapeCount(p) > 2) { p.beard = false; p.glasses = 'none'; }
      p.x = s.x; p.y = s.y;
      people.push(p);
    }
    for (var d = 0; d < level.decoys; d++) {
      var ds = spot();
      if (!ds) continue;
      var dp = makeDecoy(rng, level, level.decoyFeatures);
      dp.x = ds.x; dp.y = ds.y;
      people.push(dp);
    }

    for (var m = 0; m < (level.copies || 0); m++) {
      var ms = spot();
      if (ms) people.push(Object.assign({}, DERMOT_LOOK, { x: ms.x, y: ms.y, flip: rng() < 0.5, item: 'none', copy: true }));
    }

    // Place Dermo away from the very edges so he is always reachable.
    var dermot = null;
    if (level.rows) {
      var free = seats.filter(function (s) { return s.x > 60 && s.x < WORLD.w - 60 && s.y > level.walk.y0 + 80; }), seat = free[Math.floor(rng() * free.length)];
      dermot = Object.assign({}, DERMOT_LOOK, { x: seat.x, y: seat.y, flip: rng() < 0.5, isDermot: true });
    }
    for (var t = 0; t < 1000 && !dermot; t++) {
      var dx = 60 + rng() * (WORLD.w - 120);
      var top = level.back || level.walk.y0;      // where everybody walks, no prop may ever hide him
      var dy = top + 80 + rng() * (level.walk.y1 - top - 100);
      if (!blocked(dx, dy)) dermot = Object.assign({}, DERMOT_LOOK, { x: dx, y: dy, flip: rng() < 0.5, isDermot: true });
    }

    // Nobody stands directly in front of Dermo's head; his body can be partly hidden.
    people = people.filter(function (p) {
      if (level.float) return !(p.y > dermot.y && Math.hypot(p.x - dermot.x, p.y - dermot.y) < 34);
      var ahead = p.y > dermot.y && p.y - dermot.y < 32 * size;
      return !(ahead && Math.abs(p.x - dermot.x) < (level.copies ? 24 : 15) * size);      // among the robots his mug must show
    });
    people.push(dermot);
    people.forEach(function (p) {
      if (level.size) p.size = size;
      if (level.waist) p.balls = 1 + Math.floor(rng() * 99);
      if (level.float) p.turn = rng() * Math.PI * 2;
      if (level.move) { p.x0 = p.x; p.speed = level.move * (0.6 + rng() * 0.8) * (rng() < 0.5 ? -1 : 1); }
    });
    // Whoever stands in a pool is in the water up to the waist.
    props.forEach(function (pr) {
      if (pr.type !== 'pool') return;
      var r = propRect(pr);
      people.forEach(function (p) { if (Math.pow((p.x - pr.x) / 215, 2) < 1 && p.y > r.y0 + 26 && p.y < r.y1 - 2) p.swim = true; });
    });

    return { level: level, levelIndex: levelIndex, seed: seed, props: props, people: people, dermot: dermot };
  }

  // Where everybody has walked to after t seconds: from side to side, turning round at the edge of the map.
  var EDGE = 30;
  function stroll(scene, t) {
    if (!scene.level.move) return;
    var span = WORLD.w - 2 * EDGE;
    scene.people.forEach(function (p) {
      var from = Math.max(0, Math.min(span, p.x0 - EDGE)), u = ((from + p.speed * t) % (2 * span) + 2 * span) % (2 * span), back = u > span;
      p.x = EDGE + (back ? 2 * span - u : u);
      p.flip = back ? p.speed > 0 : p.speed < 0;
    });
  }

  // Click target around Dermo (hat to feet), a little generous.
  function dermotHitBox(d) {
    var k = d.size || 1, extra = d.speed ? 4 : d.size ? 5 : 0;
    return { x0: d.x - 13 * k - extra, x1: d.x + 13 * k + extra, y0: d.y - 52 * k - extra, y1: d.y + 4 * k + extra };
  }
  function hitTest(scene, wx, wy) {
    var d = scene.dermot, b = dermotHitBox(d);
    if (d.turn) {       // he hangs at an angle: turn the tap back round his middle
      var x = wx - d.x, y = wy - d.y + TURN_AT, c = Math.cos(-d.turn), s = Math.sin(-d.turn);
      wx = d.x + x * c - y * s; wy = d.y - TURN_AT + x * s + y * c;
    }
    return wx >= b.x0 && wx <= b.x1 && wy >= b.y0 && wy <= b.y1;
  }

  // A hint circle that contains Dermo but is not centred on him.
  function hintCircle(scene, rng) {
    rng = rng || Math.random;
    var r = 230;
    var ang = rng() * Math.PI * 2, off = rng() * r * (scene.level.move ? 0.3 : 0.6);      // where people walk he may not leave it at once
    var cx = Math.min(WORLD.w - r * 0.5, Math.max(r * 0.5, scene.dermot.x + Math.cos(ang) * off));
    var cy = Math.min(WORLD.h - r * 0.5, Math.max(r * 0.5, scene.dermot.y - 24 + Math.sin(ang) * off));
    return { x: cx, y: cy, r: r };
  }

  return {
    WORLD: WORLD,
    SCORE: SCORE,
    LEVELS: LEVELS,
    COLORS: COLORS,
    DERMOT_LOOK: DERMOT_LOOK,
    PROP_SIZES: PROP_SIZES,
    PERSON_BOX: PERSON_BOX,
    TURN_AT: TURN_AT,
    shapeCount: shapeCount,
    stroll: stroll,
    levelScore: levelScore,
    totalOf: totalOf,
    makeRng: makeRng,
    featureCount: featureCount,
    dermotFeatures: dermotFeatures,
    generateScene: generateScene,
    hitTest: hitTest,
    dermotHitBox: dermotHitBox,
    hintCircle: hintCircle,
    propRect: propRect,
    personRect: personRect,
    rectsOverlap: rectsOverlap
  };
});
/* Find Dermo: everything is drawn in code, no image files. */
(function (root) {
  'use strict';
  var R = root.DermotRules, P = root.DermotPlaces;

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16);
    var r = Math.max(0, Math.min(255, (n >> 16) + amt));
    var g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
    var b = Math.max(0, Math.min(255, (n & 255) + amt));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }

  // Person drawn with feet at (0,0), about 46 units tall.
  function drawPerson(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.size) ctx.scale(p.size, p.size);
    if (p.turn) { ctx.translate(0, -R.TURN_AT); ctx.rotate(p.turn); ctx.translate(0, R.TURN_AT); }
    if (p.balls) {     // in the ball pit up to the waist
      ctx.beginPath(); ctx.rect(-30, -80, 60, 66); ctx.clip();
    }
    if (p.swim) {      // in the water up to the waist
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(0, -13, 14, 4.5, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.rect(-30, -80, 60, 67); ctx.clip();
    }
    if (p.flip) ctx.scale(-1, 1);

    // shadow
    if (!p.turn) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.ellipse(0, 0, 9, 3, 0, 0, Math.PI * 2); ctx.fill();
    }

    // held item behind (balloon string goes up)
    if (p.item === 'balloon') {
      ctx.strokeStyle = '#555'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.moveTo(8, -17); ctx.lineTo(11, -50); ctx.stroke();
      ctx.fillStyle = p.itemColor;
      ctx.beginPath(); ctx.ellipse(11, -55, 5, 6, 0, 0, Math.PI * 2); ctx.fill();
    }

    // legs + shoes
    ctx.fillStyle = p.pants;
    ctx.fillRect(-5, -15, 4, 14);
    ctx.fillRect(1, -15, 4, 14);
    ctx.fillStyle = '#2a2220';
    ctx.fillRect(-6, -2, 5, 2.5);
    ctx.fillRect(1, -2, 5, 2.5);

    // arms (behind body edges)
    var armCol = p.topStyle === 'cardigan' || p.topStyle === 'twotone' ? p.top : p.top;
    ctx.fillStyle = armCol;
    rr(ctx, -10, -28, 4, 13, 2); ctx.fill();
    rr(ctx, 6, -28, 4, 13, 2); ctx.fill();
    ctx.fillStyle = p.skin;
    ctx.beginPath(); ctx.arc(-8, -14.5, 2, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(8, -14.5, 2, 0, Math.PI * 2); ctx.fill();

    // body
    if (p.topStyle === 'cardigan') {
      ctx.fillStyle = p.top2;
      rr(ctx, -7, -29, 14, 16, 3); ctx.fill();
      ctx.fillStyle = p.top;
      rr(ctx, -7, -29, 5, 16, 2); ctx.fill();
      rr(ctx, 2, -29, 5, 16, 2); ctx.fill();
      ctx.fillStyle = shade(p.top, -60);
      ctx.fillRect(2.6, -25, 1, 1); ctx.fillRect(2.6, -21, 1, 1); ctx.fillRect(2.6, -17, 1, 1);
    } else if (p.topStyle === 'twotone') {
      ctx.fillStyle = p.top;
      rr(ctx, -7, -29, 14, 16, 3); ctx.fill();
      ctx.fillStyle = p.top2;
      ctx.fillRect(-7, -21, 14, 4);
    } else {
      ctx.fillStyle = p.top;
      rr(ctx, -7, -29, 14, 16, 3); ctx.fill();
    }

    // held items in front
    if (p.item === 'mug') {
      ctx.fillStyle = p.isDermot ? '#b23a2e' : p.itemColor;
      ctx.fillRect(8.5, -19, 4, 4.5);
      ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(12.8, -16.8, 1.4, -Math.PI / 2, Math.PI / 2); ctx.stroke();
      if (p.isDermot) {
        ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(10, -20); ctx.quadraticCurveTo(9, -22, 10.5, -23.5); ctx.quadraticCurveTo(12, -25, 10.5, -26.5); ctx.stroke();
      }
    } else if (p.item === 'bag') {
      ctx.fillStyle = p.itemColor;
      rr(ctx, -13, -16, 6, 7, 1.5); ctx.fill();
    } else if (p.item === 'icecream') {
      ctx.fillStyle = '#d9a35b';
      ctx.beginPath(); ctx.moveTo(7, -16); ctx.lineTo(10, -16); ctx.lineTo(8.5, -11); ctx.fill();
      ctx.fillStyle = '#f7b6c9';
      ctx.beginPath(); ctx.arc(8.5, -17, 2, 0, Math.PI * 2); ctx.fill();
    } else if (p.item === 'phone') {
      ctx.fillStyle = '#222';
      ctx.fillRect(7, -19, 3, 5);
    }

    // neck + head
    ctx.fillStyle = p.skin;
    ctx.fillRect(-2, -32, 4, 4);
    ctx.beginPath(); ctx.arc(0, -36, 6.5, 0, Math.PI * 2); ctx.fill();

    // hair (hidden under most hats, still shows at the sides)
    if (p.hairStyle !== 'bald' || p.hat === 'none') {
      ctx.fillStyle = p.hair;
      if (p.hairStyle === 'bald') {
        ctx.fillRect(-6.6, -37, 1.6, 3); ctx.fillRect(5, -37, 1.6, 3);
      } else {
        ctx.beginPath(); ctx.arc(0, -37.5, 6.8, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
        ctx.fillRect(-6.8, -38, 2, 5);
        if (p.hairStyle === 'long') { ctx.fillRect(-7, -38, 3, 11); ctx.fillRect(4, -38, 3, 11); }
        if (p.hairStyle === 'bun') { ctx.beginPath(); ctx.arc(-4, -44, 2.8, 0, Math.PI * 2); ctx.fill(); }
        if (p.hairStyle === 'curly') {
          for (var c = -5; c <= 5; c += 2.5) { ctx.beginPath(); ctx.arc(c, -42.5, 2.3, 0, Math.PI * 2); ctx.fill(); }
        }
      }
    }

    // beard
    if (p.beard) {
      ctx.fillStyle = p.beardColor;
      ctx.beginPath();
      ctx.moveTo(-6.3, -36);
      ctx.quadraticCurveTo(-6, -27.5, 0, -27);
      ctx.quadraticCurveTo(6, -27.5, 6.3, -36);
      ctx.quadraticCurveTo(0, -32, -6.3, -36);
      ctx.fill();
    }

    // eyes + glasses
    ctx.fillStyle = '#222';
    if (p.glasses === 'shades') {
      ctx.fillRect(-5, -38.5, 10, 2.6);
    } else {
      ctx.fillRect(-2.8, -37.6, 1.2, 1.4);
      ctx.fillRect(1.8, -37.6, 1.2, 1.4);
      if (p.glasses === 'round') {
        ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = 0.7;
        ctx.beginPath(); ctx.arc(-2.2, -37, 2.1, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(2.4, -37, 2.1, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-0.1, -37.2); ctx.lineTo(0.3, -37.2); ctx.stroke();
      }
    }
    if (!p.beard) {
      ctx.strokeStyle = 'rgba(80,30,20,0.7)'; ctx.lineWidth = 0.6;
      ctx.beginPath(); ctx.arc(0.3, -33.5, 1.6, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }

    // hats
    var hc = p.hatColor;
    if (p.hat === 'bucket') {
      ctx.fillStyle = hc;
      ctx.beginPath();
      ctx.moveTo(-5.5, -46); ctx.lineTo(5.5, -46); ctx.lineTo(7, -40.5); ctx.lineTo(-7, -40.5); ctx.closePath(); ctx.fill();
      ctx.fillStyle = shade(hc, -25);
      ctx.beginPath(); ctx.ellipse(0, -40.3, 10.5, 2.4, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = p.isDermot ? '#f08a24' : shade(hc, 40);
      ctx.fillRect(-6.2, -42.5, 12.4, 1.4);
    } else if (p.hat === 'cap') {
      ctx.fillStyle = hc;
      ctx.beginPath(); ctx.arc(0, -39.5, 6.8, Math.PI, 0); ctx.fill();
      ctx.fillRect(3, -40.5, 7, 1.8);
    } else if (p.hat === 'beanie') {
      ctx.fillStyle = hc;
      ctx.beginPath(); ctx.arc(0, -39.5, 7, Math.PI, 0); ctx.fill();
      ctx.fillStyle = shade(hc, -30);
      ctx.fillRect(-7, -41, 14, 2.6);
      ctx.fillStyle = shade(hc, 60);
      ctx.beginPath(); ctx.arc(0, -47, 2.2, 0, Math.PI * 2); ctx.fill();
    } else if (p.hat === 'sunhat') {
      ctx.fillStyle = '#e9d39a';
      ctx.beginPath(); ctx.ellipse(0, -40.5, 12.5, 2.6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -41, 5.5, Math.PI, 0); ctx.fill();
      ctx.fillStyle = hc; ctx.fillRect(-5.5, -42.5, 11, 1.5);
    } else if (p.hat === 'headband') {
      ctx.fillStyle = hc; ctx.fillRect(-6.8, -41.5, 13.6, 2);
    }
    ctx.restore();
    if (p.balls) for (var b = 0; b < 4; b++) {
      ctx.fillStyle = ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#9b59b6', '#e67e22'][(p.balls * (b + 3) + b * b) % 6];
      ctx.beginPath(); ctx.arc(p.x - 11 + b * 7.4, p.y - 10 + (b % 2) * 2, 5.6, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(p.x - 12.6 + b * 7.4, p.y - 12 + (b % 2) * 2, 1.5, 0, 7); ctx.fill();
    }
  }

  function drawProp(ctx, pr) {
    var s = R.PROP_SIZES[pr.type], x = pr.x, y = pr.y, w = s.w, h = s.h;
    var rng = R.makeRng(pr.seed);
    var bright = ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#9b59b6', '#e67e22', '#1abc9c'];
    var c1 = bright[Math.floor(rng() * bright.length)], c2 = bright[Math.floor(rng() * bright.length)];
    ctx.save();
    if (P.PROPS[pr.type]) { P.PROPS[pr.type](ctx, x, y, w, h, rng, c1, c2 === c1 ? '#fff3c4' : c2); ctx.restore(); return; }
    switch (pr.type) {
      case 'towel':
        ctx.fillStyle = c1; ctx.fillRect(x - w / 2, y - h, w, h);
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        for (var i = 0; i < 3; i++) ctx.fillRect(x - w / 2 + 6 + i * 14, y - h, 5, h);
        break;
      case 'umbrella':
        ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(x, y, 30, 8, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#ddd'; ctx.fillRect(x - 1.5, y - 62, 3, 62);
        for (var k = 0; k < 6; k++) {
          ctx.fillStyle = k % 2 ? c1 : '#fff7e0';
          ctx.beginPath(); ctx.moveTo(x, y - h);
          var a0 = Math.PI + (k / 6) * Math.PI, a1 = Math.PI + ((k + 1) / 6) * Math.PI;
          ctx.lineTo(x + Math.cos(a0) * w / 2, y - 58 + Math.sin(a0) * -2);
          ctx.lineTo(x + Math.cos(a1) * w / 2, y - 58 + Math.sin(a1) * -2);
          ctx.closePath(); ctx.fill();
        }
        break;
      case 'sandcastle':
        ctx.fillStyle = '#d8b66a';
        ctx.fillRect(x - 18, y - 16, 36, 16);
        ctx.fillRect(x - 18, y - 26, 10, 10); ctx.fillRect(x + 8, y - 26, 10, 10); ctx.fillRect(x - 5, y - 30, 10, 14);
        ctx.fillStyle = c1; ctx.beginPath(); ctx.moveTo(x, y - 30); ctx.lineTo(x, y - 40); ctx.lineTo(x + 7, y - 36); ctx.lineTo(x, y - 34); ctx.fill();
        break;
      case 'palm':
        ctx.strokeStyle = '#8b5a2b'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 14, y - 60, x + 4, y - 110); ctx.stroke();
        ctx.fillStyle = '#2f8f3a';
        for (var f = 0; f < 6; f++) {
          var ang = (f / 6) * Math.PI * 2;
          ctx.beginPath(); ctx.ellipse(x + 4 + Math.cos(ang) * 18, y - 112 + Math.sin(ang) * 8, 22, 6, ang, 0, 7); ctx.fill();
        }
        break;
      case 'stall':
        ctx.fillStyle = '#8b6a4a'; ctx.fillRect(x - w / 2 + 4, y - 70, 5, 70); ctx.fillRect(x + w / 2 - 9, y - 70, 5, 70);
        ctx.fillStyle = '#a0785a'; ctx.fillRect(x - w / 2, y - 34, w, 34);
        // produce on the counter
        for (var q = 0; q < 14; q++) {
          ctx.fillStyle = bright[Math.floor(rng() * bright.length)];
          ctx.beginPath(); ctx.arc(x - w / 2 + 8 + q * 8.5, y - 36, 4, 0, 7); ctx.fill();
        }
        for (var st = 0; st < 8; st++) {
          ctx.fillStyle = st % 2 ? c1 : c2 === c1 ? '#fff3c4' : c2;
          ctx.fillRect(x - w / 2 - 4 + st * (w + 8) / 8, y - h, (w + 8) / 8, 24);
        }
        break;
      case 'crates':
        ctx.fillStyle = '#b48650'; ctx.fillRect(x - 20, y - 18, 20, 18); ctx.fillRect(x, y - 18, 20, 18); ctx.fillRect(x - 10, y - 30, 20, 12);
        ctx.strokeStyle = '#7a5a33'; ctx.lineWidth = 1;
        ctx.strokeRect(x - 20, y - 18, 20, 18); ctx.strokeRect(x, y - 18, 20, 18); ctx.strokeRect(x - 10, y - 30, 20, 12);
        break;
      case 'fountain':
        ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.ellipse(x, y - 18, 75, 22, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#5fb7e5'; ctx.beginPath(); ctx.ellipse(x, y - 22, 64, 16, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#9aa3ad'; ctx.fillRect(x - 6, y - 62, 12, 42);
        ctx.fillStyle = 'rgba(200,235,255,0.8)'; ctx.beginPath(); ctx.ellipse(x, y - 64, 16, 6, 0, 0, 7); ctx.fill();
        break;
      case 'lamp':
        ctx.fillStyle = '#2d2d35'; ctx.fillRect(x - 2, y - 84, 4, 84); ctx.fillRect(x - 6, y - 4, 12, 4);
        ctx.fillStyle = '#ffe08a'; ctx.beginPath(); ctx.arc(x, y - 86, 6, 0, 7); ctx.fill();
        break;
      case 'pine':
        ctx.fillStyle = '#6b4a2f'; ctx.fillRect(x - 4, y - 16, 8, 16);
        for (var tl = 0; tl < 3; tl++) {
          ctx.fillStyle = tl % 2 ? '#2e7d4f' : '#246b42';
          ctx.beginPath(); ctx.moveTo(x, y - h + tl * 22); ctx.lineTo(x - w / 2 + tl * 2, y - 14 - (2 - tl) * 24); ctx.lineTo(x + w / 2 - tl * 2, y - 14 - (2 - tl) * 24); ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x - 8, y - h + 14); ctx.lineTo(x + 8, y - h + 14); ctx.fill();
        break;
      case 'snowman':
        ctx.fillStyle = '#fdfdfd'; ctx.strokeStyle = '#cfd8e3'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(x, y - 12, 12, 0, 7); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(x, y - 32, 9, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f08a24'; ctx.beginPath(); ctx.moveTo(x, y - 33); ctx.lineTo(x + 8, y - 31.5); ctx.lineTo(x, y - 30.5); ctx.fill();
        ctx.fillStyle = '#222'; ctx.fillRect(x - 7, y - 43, 14, 2); ctx.fillRect(x - 5, y - 50, 10, 8);
        break;
      case 'rink':
        ctx.fillStyle = '#cfeaf7'; ctx.beginPath(); ctx.ellipse(x, y - h / 2, w / 2, h / 2, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = '#8fb9d1'; ctx.lineWidth = 4; ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.5;
        for (var sk = 0; sk < 5; sk++) { ctx.beginPath(); ctx.arc(x - 60 + sk * 30, y - h / 2, 30 + sk * 6, 0.2, 1.4); ctx.stroke(); }
        break;
      case 'cocoa':
        ctx.fillStyle = '#7b4a2a'; ctx.fillRect(x - 40, y - 60, 80, 60);
        ctx.fillStyle = '#5a341c'; ctx.beginPath(); ctx.moveTo(x - 46, y - 58); ctx.lineTo(x, y - 80); ctx.lineTo(x + 46, y - 58); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 46, y - 60, 92, 4);
        ctx.fillStyle = '#ffd77a'; ctx.fillRect(x - 30, y - 50, 60, 18);
        ctx.fillStyle = '#5a341c'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('COCOA', x, y - 37);
        break;
      case 'speaker':
        ctx.fillStyle = '#16161c'; ctx.fillRect(x - w / 2, y - h, w, h);
        ctx.fillStyle = '#33333d';
        for (var sp = 0; sp < 3; sp++) { ctx.beginPath(); ctx.arc(x, y - h + 22 + sp * 38, 15, 0, 7); ctx.fill(); }
        break;
      case 'tower':
        ctx.strokeStyle = '#9a9aa8'; ctx.lineWidth = 2;
        ctx.strokeRect(x - 14, y - h, 28, h);
        for (var tw = 0; tw < 8; tw++) { ctx.beginPath(); ctx.moveTo(x - 14, y - h + tw * 20); ctx.lineTo(x + 14, y - h + (tw + 1) * 20); ctx.stroke(); }
        ctx.fillStyle = '#fff6b0'; ctx.beginPath(); ctx.arc(x, y - h - 4, 7, 0, 7); ctx.fill();
        break;
      case 'foodtruck':
        ctx.fillStyle = c1; rr(ctx, x - 70, y - 70, 140, 62, 8); ctx.fill();
        ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x - 50, y - 58, 70, 24);
        ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(x - 44, y - 8, 9, 0, 7); ctx.arc(x + 44, y - 8, 9, 0, 7); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(pick2(rng, ['TACOS', 'CHIPS', 'NOODLES', 'WAFFLES']), x - 15, y - 42);
        break;
      case 'oak':
        ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.beginPath(); ctx.ellipse(x, y, 34, 8, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#7a5532'; ctx.fillRect(x - 6, y - 52, 12, 52);
        ctx.fillStyle = '#3f8f3c';
        [[0, -88, 34], [-24, -72, 24], [24, -72, 24], [-14, -100, 22], [16, -98, 22]].forEach(function (b) {
          ctx.beginPath(); ctx.arc(x + b[0], y + b[1], b[2], 0, 7); ctx.fill();
        });
        ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.arc(x - 8, y - 98, 14, 0, 7); ctx.fill();
        break;
      case 'bench':
        ctx.fillStyle = '#5b3d24'; ctx.fillRect(x - 26, y - 12, 4, 12); ctx.fillRect(x + 22, y - 12, 4, 12);
        ctx.fillStyle = '#a0703f'; ctx.fillRect(x - 30, y - 14, 60, 5); ctx.fillRect(x - 30, y - 26, 60, 5);
        break;
      case 'blanket':
        ctx.fillStyle = c1; ctx.fillRect(x - w / 2, y - h, w, h);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        for (var bl = 0; bl < 4; bl++) { ctx.fillRect(x - w / 2 + bl * 14, y - h, 7, h); ctx.fillRect(x - w / 2, y - h + bl * 8, w, 4); }
        ctx.fillStyle = '#c98b4a'; ctx.fillRect(x + 6, y - 20, 12, 9);
        break;
      case 'pond':
        ctx.fillStyle = '#7fb069'; ctx.beginPath(); ctx.ellipse(x, y - h / 2, w / 2 + 6, h / 2 + 6, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#4fa3c7'; ctx.beginPath(); ctx.ellipse(x, y - h / 2, w / 2, h / 2, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#3c8e3a';
        for (var lp = 0; lp < 6; lp++) { ctx.beginPath(); ctx.ellipse(x - 90 + rng() * 180, y - h / 2 - 30 + rng() * 60, 9, 5, 0, 0, 7); ctx.fill(); }
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(x + 40, y - 50, 8, 5, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#f39c12'; ctx.fillRect(x + 46, y - 52, 4, 2);
        break;
      case 'pillar':
        ctx.fillStyle = '#8d8a84'; ctx.fillRect(x - 14, y - h, 28, h);
        ctx.fillStyle = '#a9a59d'; ctx.fillRect(x - 14, y - h, 8, h);
        ctx.fillStyle = '#6f6c66'; ctx.fillRect(x - 17, y - 8, 34, 8); ctx.fillRect(x - 17, y - h, 34, 8);
        break;
      case 'board':
        ctx.fillStyle = '#2d2d35'; ctx.fillRect(x - 4, y - 70, 8, 70);
        ctx.fillStyle = '#14161f'; rr(ctx, x - w / 2, y - h, w, 56, 4); ctx.fill();
        ctx.fillStyle = '#ffb02e'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'left';
        ['08:15 DELAYED', '08:32 LATE', '08:40 ON TIME', '08:51 BRISTOL'].forEach(function (t, n) { ctx.fillText(t, x - w / 2 + 6, y - h + 13 + n * 12); });
        break;
      case 'kiosk':
        ctx.fillStyle = c1; ctx.fillRect(x - 32, y - 56, 64, 56);
        ctx.fillStyle = '#ffeec2'; ctx.fillRect(x - 24, y - 48, 48, 20);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x - 38, y - 56); ctx.lineTo(x, y - h); ctx.lineTo(x + 38, y - 56); ctx.fill();
        ctx.fillStyle = '#333'; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(pick2(rng, ['TEA', 'SNACKS', 'PAPERS', 'COFFEE']), x, y - 34);
        break;
      case 'enclosure':
        ctx.fillStyle = '#c9b27a'; ctx.fillRect(x - w / 2, y - h, w, h);
        var animal = pick2(rng, ['penguin', 'giraffe', 'elephant']);
        if (animal === 'penguin') {
          ctx.fillStyle = '#6fc0e0'; ctx.fillRect(x - w / 2, y - h, w, h);
          for (var pg = 0; pg < 5; pg++) {
            var px = x - 70 + pg * 34, py = y - 28 - (pg % 2) * 18;
            ctx.fillStyle = '#1c1c22'; ctx.beginPath(); ctx.ellipse(px, py, 7, 12, 0, 0, 7); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(px, py + 2, 4, 8, 0, 0, 7); ctx.fill();
            ctx.fillStyle = '#f39c12'; ctx.fillRect(px - 2, py - 8, 4, 2);
          }
        } else if (animal === 'giraffe') {
          ctx.fillStyle = '#e8b24a'; ctx.fillRect(x - 10, y - 42, 34, 16); ctx.fillRect(x + 16, y - h + 4, 8, 46);
          ctx.fillRect(x - 8, y - 28, 4, 18); ctx.fillRect(x + 18, y - 28, 4, 18);
          ctx.fillStyle = '#9a5b23'; for (var gs = 0; gs < 6; gs++) ctx.fillRect(x - 6 + gs * 5, y - 40 + (gs % 2) * 6, 3, 3);
        } else {
          ctx.fillStyle = '#8c8c96'; ctx.beginPath(); ctx.ellipse(x, y - 38, 30, 20, 0, 0, 7); ctx.fill();
          ctx.beginPath(); ctx.arc(x + 28, y - 46, 13, 0, 7); ctx.fill();
          ctx.fillRect(x - 22, y - 26, 9, 18); ctx.fillRect(x + 12, y - 26, 9, 18); ctx.fillRect(x + 36, y - 44, 5, 24);
        }
        ctx.strokeStyle = '#6b4a2f'; ctx.lineWidth = 3;
        ctx.strokeRect(x - w / 2, y - h, w, h);
        ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - w / 2, y - 12); ctx.lineTo(x + w / 2, y - 12); ctx.stroke();
        for (var fp = x - w / 2; fp <= x + w / 2; fp += 15) { ctx.beginPath(); ctx.moveTo(fp, y); ctx.lineTo(fp, y - 18); ctx.stroke(); }
        break;
      case 'bollard':
        ctx.fillStyle = '#2b2b30'; rr(ctx, x - 7, y - 18, 14, 18, 5); ctx.fill();
        ctx.fillStyle = '#4a4a52'; ctx.fillRect(x - 8, y - 14, 16, 3);
        break;
      case 'nets':
        ctx.fillStyle = '#4b6e8a'; ctx.beginPath(); ctx.ellipse(x, y - 10, 25, 12, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
        for (var nt = -20; nt <= 20; nt += 6) { ctx.beginPath(); ctx.moveTo(x + nt, y - 20); ctx.lineTo(x + nt + 6, y); ctx.stroke(); }
        ctx.fillStyle = '#e8622e'; ctx.beginPath(); ctx.arc(x + 14, y - 18, 6, 0, 7); ctx.fill();
        break;
      case 'puddle':
        ctx.fillStyle = 'rgba(110,140,170,0.55)'; ctx.beginPath(); ctx.ellipse(x, y - h / 2, w / 2, h / 2, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = 'rgba(220,235,255,0.6)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(x - 8, y - h / 2, 8, 3, 0, 0, 7); ctx.stroke();
        break;
      case 'phonebox':
        ctx.fillStyle = '#c62f2f'; ctx.fillRect(x - 15, y - 76, 30, 76);
        ctx.fillStyle = '#a32424'; ctx.fillRect(x - 15, y - 80, 30, 6);
        ctx.fillStyle = '#e6eef5'; for (var pb = 0; pb < 3; pb++) { ctx.fillRect(x - 10, y - 64 + pb * 16, 8, 12); ctx.fillRect(x + 2, y - 64 + pb * 16, 8, 12); }
        break;
      case 'carousel':
        ctx.fillStyle = '#b0413e'; ctx.beginPath(); ctx.ellipse(x, y - 14, 92, 16, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#e8d9b0'; ctx.fillRect(x - 4, y - 120, 8, 106);
        for (var cp = 0; cp < 5; cp++) {
          var cxp = x - 70 + cp * 35;
          ctx.fillStyle = '#d4af37'; ctx.fillRect(cxp - 1, y - 112, 2, 90);
          ctx.fillStyle = ['#fff', '#f2c9a6', '#c9b48a', '#ecf0f1', '#e0ac85'][cp];
          ctx.beginPath(); ctx.ellipse(cxp, y - 46 + (cp % 2) * 10, 13, 7, 0, 0, 7); ctx.fill();
          ctx.fillRect(cxp + 8, y - 60 + (cp % 2) * 10, 5, 12);
        }
        for (var cs = 0; cs < 10; cs++) {
          ctx.fillStyle = cs % 2 ? '#d94f8a' : '#fff3c4';
          ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x - 95 + cs * 19, y - 108); ctx.lineTo(x - 76 + cs * 19, y - 108); ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = '#d4af37'; ctx.fillRect(x - 95, y - 110, 190, 6);
        break;
      case 'balloons':
        ctx.fillStyle = '#ddd'; ctx.fillRect(x - 12, y - 24, 24, 24);
        ctx.strokeStyle = '#999'; ctx.lineWidth = 1;
        for (var bn = 0; bn < 7; bn++) {
          var bx = x - 16 + rng() * 32, by = y - 70 - rng() * 36;
          ctx.beginPath(); ctx.moveTo(x, y - 24); ctx.lineTo(bx, by); ctx.stroke();
          ctx.fillStyle = bright[Math.floor(rng() * bright.length)];
          ctx.beginPath(); ctx.ellipse(bx, by - 7, 7, 9, 0, 0, 7); ctx.fill();
        }
        break;
    }
    ctx.restore();
  }
  function pick2(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }

  // Ground and scenery that sits behind everybody.
  function drawBackground(ctx, scene) {
    var W = R.WORLD.w, H = R.WORLD.h, id = scene.level.id;
    var rng = R.makeRng(scene.seed ^ 0x9e3779b9);
    var i;
    if (P.GROUNDS[id]) P.GROUNDS[id](ctx, rng, W, H);
    else if (id === 'beach') {
      ctx.fillStyle = '#f0d9a0'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#e6c98a';
      for (i = 0; i < 500; i++) ctx.fillRect(rng() * W, rng() * H, 2, 2);
      var g = ctx.createLinearGradient(0, 0, 0, 210);
      g.addColorStop(0, '#2a7fc0'); g.addColorStop(1, '#5cc0e0');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 190);
      for (i = W; i >= 0; i -= 40) ctx.quadraticCurveTo(i - 20, 205 + Math.sin(i) * 6, i - 40, 192);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2;
      for (i = 0; i < 40; i++) { var wx = rng() * W, wy = 20 + rng() * 150; ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 10, wy - 4, wx + 20, wy); ctx.stroke(); }
    } else if (id === 'market') {
      ctx.fillStyle = '#b9b2a5'; ctx.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 14) {
        for (var x = (y / 14) % 2 ? 0 : 12; x < W; x += 24) {
          ctx.fillStyle = rng() < 0.5 ? '#aea697' : '#c4bdb0';
          rr(ctx, x, y, 22, 12, 3); ctx.fill();
        }
      }
      ctx.fillStyle = '#c9a77d'; ctx.fillRect(0, 0, W, 90);
      for (i = 0; i < 16; i++) {
        ctx.fillStyle = ['#d98a6a', '#e7c27a', '#9fb5c9', '#c9d6a3'][i % 4];
        ctx.fillRect(i * 100, 0, 96, 95);
        ctx.fillStyle = '#4a3b2e';
        ctx.fillRect(i * 100 + 18, 20, 18, 26); ctx.fillRect(i * 100 + 60, 20, 18, 26); ctx.fillRect(i * 100 + 38, 58, 20, 37);
      }
    } else if (id === 'snow') {
      ctx.fillStyle = '#eef5fb'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#dbe7f2';
      for (i = 0; i < 80; i++) { ctx.beginPath(); ctx.ellipse(rng() * W, rng() * H, 30 + rng() * 60, 6 + rng() * 10, 0, 0, 7); ctx.fill(); }
      ctx.fillStyle = '#c9dbe9'; ctx.fillRect(0, 0, W, 70);
      ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 80); for (i = 0; i <= W; i += 50) ctx.quadraticCurveTo(i + 25, 100, i + 50, 80); ctx.stroke();
      for (i = 25; i < W; i += 50) { ctx.fillStyle = ['#f1c40f', '#e74c3c', '#2ecc71', '#3498db'][(i / 50 | 0) % 4]; ctx.beginPath(); ctx.arc(i, 90, 4, 0, 7); ctx.fill(); }
    } else if (id === 'festival') {
      var fg = ctx.createLinearGradient(0, 0, 0, H);
      fg.addColorStop(0, '#1b1233'); fg.addColorStop(1, '#3d2a1f');
      ctx.fillStyle = fg; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#4a3a2a';
      for (i = 0; i < 600; i++) ctx.fillRect(rng() * W, 260 + rng() * (H - 260), 2, 2);
      // stage
      ctx.fillStyle = '#26262e'; ctx.fillRect(300, 40, 1000, 190);
      ctx.fillStyle = '#3a3a46'; ctx.fillRect(280, 200, 1040, 40);
      ctx.fillStyle = '#0f0f14'; ctx.fillRect(330, 60, 940, 140);
      ctx.fillStyle = '#ffcc33'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('THE TEABAGS', 800, 120);
      ctx.fillStyle = '#ff6b9a'; ctx.font = 'bold 16px sans-serif'; ctx.fillText('live tonight', 800, 148);
      // band silhouettes
      for (i = 0; i < 4; i++) { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(560 + i * 160, 172, 9, 0, 7); ctx.fill(); ctx.fillRect(552 + i * 160, 180, 16, 22); }
    } else if (id === 'park') {
      ctx.fillStyle = '#8cc66b'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#7fb85f';
      for (i = 0; i < 300; i++) ctx.fillRect(rng() * W, rng() * H, 3, 2);
      ctx.fillStyle = '#e4d3a6';
      ctx.beginPath(); ctx.moveTo(0, 620); ctx.bezierCurveTo(500, 540, 1000, 760, W, 640); ctx.lineTo(W, 700); ctx.bezierCurveTo(1000, 820, 500, 600, 0, 680); ctx.fill();
      ctx.fillStyle = '#3f7d34'; ctx.fillRect(0, 0, W, 130);
      for (i = 0; i < W; i += 46) { ctx.fillStyle = i % 92 ? '#35702c' : '#4a8b3d'; ctx.beginPath(); ctx.arc(i + 20, 128, 34, Math.PI, 0); ctx.fill(); }
    } else if (id === 'station') {
      ctx.fillStyle = '#d6d1c4'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#c3bdae'; ctx.lineWidth = 1;
      for (i = 200; i < H; i += 40) { ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(W, i); ctx.stroke(); }
      for (i = 0; i < W; i += 40) { ctx.beginPath(); ctx.moveTo(i, 200); ctx.lineTo(i, H); ctx.stroke(); }
      ctx.fillStyle = '#4a4440'; ctx.fillRect(0, 0, W, 180);
      ctx.fillStyle = '#7a7068'; ctx.fillRect(0, 150, W, 6); ctx.fillRect(0, 168, W, 6);
      // the late train
      ctx.fillStyle = '#2e6f9e'; rr(ctx, 120, 50, 1360, 100, 18); ctx.fill();
      ctx.fillStyle = '#f1c40f'; ctx.fillRect(120, 120, 1360, 10);
      ctx.fillStyle = '#cfe6f5'; for (i = 160; i < 1460; i += 70) ctx.fillRect(i, 68, 48, 34);
      ctx.fillStyle = '#f5f0e0'; ctx.fillRect(0, 180, W, 20);
      ctx.fillStyle = '#f1c40f'; ctx.fillRect(0, 184, W, 6);
    } else if (id === 'zoo') {
      ctx.fillStyle = '#9fcf74'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#e8d6a8';
      ctx.fillRect(0, 520, W, 120); ctx.fillRect(740, 0, 120, H);
      ctx.fillStyle = '#d9c693'; for (i = 0; i < 400; i++) ctx.fillRect(rng() * W, 520 + rng() * 120, 2, 2);
      ctx.fillStyle = '#5f9e43'; ctx.fillRect(0, 0, W, 110);
      ctx.fillStyle = '#6b4a2f'; ctx.fillRect(700, 20, 200, 70);
      ctx.fillStyle = '#ffe08a'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ZOO', 800, 66);
    } else if (id === 'harbour') {
      var hg = ctx.createLinearGradient(0, 0, 0, 230);
      hg.addColorStop(0, '#1f5f8a'); hg.addColorStop(1, '#3d8fb8');
      ctx.fillStyle = hg; ctx.fillRect(0, 0, W, 230);
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
      for (i = 0; i < 40; i++) { var hx = rng() * W, hy = 10 + rng() * 200; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(hx + 10, hy - 4, hx + 20, hy); ctx.stroke(); }
      // boats bobbing in the harbour
      for (i = 0; i < 6; i++) {
        var bx = 120 + i * 250 + rng() * 60, by = 80 + rng() * 110;
        ctx.fillStyle = ['#c0392b', '#f2f2f2', '#2e9e57', '#e3b22b'][i % 4];
        ctx.beginPath(); ctx.moveTo(bx - 50, by); ctx.lineTo(bx + 50, by); ctx.lineTo(bx + 38, by + 20); ctx.lineTo(bx - 38, by + 20); ctx.fill();
        ctx.fillStyle = '#6b4a2f'; ctx.fillRect(bx - 2, by - 60, 4, 60);
        ctx.fillStyle = '#fdfaf0'; ctx.beginPath(); ctx.moveTo(bx + 2, by - 58); ctx.lineTo(bx + 36, by - 6); ctx.lineTo(bx + 2, by - 6); ctx.fill();
      }
      ctx.fillStyle = '#b48a5a'; ctx.fillRect(0, 230, W, H - 230);
      ctx.strokeStyle = '#9c7449'; ctx.lineWidth = 2;
      for (i = 230; i < H; i += 22) { ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(W, i); ctx.stroke(); }
      ctx.fillStyle = '#6b4a2f'; ctx.fillRect(0, 226, W, 8);
    } else if (id === 'rain') {
      ctx.fillStyle = '#6f7680'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#7b828c';
      for (i = 0; i < 200; i++) ctx.fillRect(rng() * W, 140 + rng() * H, 20 + rng() * 30, 2);
      ctx.fillStyle = '#9b9fa6'; ctx.fillRect(0, 110, W, 30);
      for (i = 0; i < 16; i++) {
        ctx.fillStyle = ['#7a3b3b', '#3b5a7a', '#5a7a3b', '#7a6a3b'][i % 4];
        ctx.fillRect(i * 100, 0, 96, 112);
        ctx.fillStyle = '#ffe8a0'; ctx.fillRect(i * 100 + 10, 40, 76, 44);
        ctx.fillStyle = ['#c0392b', '#2c3e66', '#27ae60', '#f39c12'][(i + 1) % 4];
        for (var aw = 0; aw < 6; aw++) ctx.fillRect(i * 100 + aw * 16, 28, 8, 12);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(['BAKERY', 'BOOKS', 'TEA ROOM', 'SHOES'][i % 4], i * 100 + 48, 20);
      }
    } else if (id === 'carnival') {
      ctx.fillStyle = '#d9c08a'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#ccb27a'; for (i = 0; i < 500; i++) ctx.fillRect(rng() * W, rng() * H, 2, 2);
      // big top tents along the back
      for (i = 0; i < 4; i++) {
        var tx = 200 + i * 400;
        for (var ts = 0; ts < 8; ts++) {
          ctx.fillStyle = ts % 2 ? '#c0392b' : '#fdf3dc';
          ctx.beginPath(); ctx.moveTo(tx, 10); ctx.lineTo(tx - 160 + ts * 40, 170); ctx.lineTo(tx - 120 + ts * 40, 170); ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = '#f1c40f'; ctx.beginPath(); ctx.moveTo(tx, 0); ctx.lineTo(tx + 18, 8); ctx.lineTo(tx, 14); ctx.fill();
      }
      ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 182); for (i = 0; i <= W; i += 60) ctx.quadraticCurveTo(i + 30, 200, i + 60, 182); ctx.stroke();
      for (i = 30; i < W; i += 60) { ctx.fillStyle = ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71'][(i / 60 | 0) % 4]; ctx.beginPath(); ctx.moveTo(i - 7, 186); ctx.lineTo(i + 7, 186); ctx.lineTo(i, 198); ctx.fill(); }
    }
    // flat props sit on the ground under everyone
    scene.props.forEach(function (pr) { if (R.PROP_SIZES[pr.type].flat) drawProp(ctx, pr); });
  }

  function drawOverlay(ctx, scene) {
    if (scene.level.id === 'rain') {
      // light rain, fixed per scene so it doesn't flicker
      var rr2 = R.makeRng(scene.seed ^ 0x1234567);
      ctx.strokeStyle = 'rgba(220,232,250,0.35)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (var d = 0; d < 700; d++) { var rx = rr2() * R.WORLD.w, ry = rr2() * R.WORLD.h; ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 14); }
      ctx.stroke();
      return;
    }
    if (scene.level.id !== 'festival') return;
    var cols = ['rgba(255,80,160,0.10)', 'rgba(80,200,255,0.10)', 'rgba(255,220,80,0.10)'];
    for (var i = 0; i < 6; i++) {
      ctx.fillStyle = cols[i % 3];
      var x0 = 340 + i * 180;
      ctx.beginPath(); ctx.moveTo(x0, 60); ctx.lineTo(x0 - 220 + (i % 2) * 300, 1000); ctx.lineTo(x0 - 40 + (i % 2) * 300, 1000); ctx.closePath(); ctx.fill();
    }
  }

  // Depth-sorted list of everything standing up.
  function buildDrawList(scene) {
    var list = [];
    scene.props.forEach(function (pr) { if (!R.PROP_SIZES[pr.type].flat) list.push({ y: pr.y, prop: pr }); });
    scene.people.forEach(function (p) { list.push({ y: p.y, person: p }); });
    list.sort(function (a, b) { return a.y - b.y; });
    return list;
  }

  // Where everybody walks, the whole crowd is drawn again for every picture. So each of them is drawn once here, on one
  // big sheet, and copied from it. SHEET: how sharp the sheet is; zoomed in further than that, people are drawn as usual.
  var SHEET = 2, CELL_W = 38, CELL_H = 68, ACROSS = 24;
  function sheetOf(scene) {
    var n = scene.people.length, s = document.createElement('canvas'), c = s.getContext('2d');
    s.width = CELL_W * SHEET * ACROSS; s.height = CELL_H * SHEET * Math.ceil(n / ACROSS); c.scale(SHEET, SHEET);
    scene.people.forEach(function (p, i) {
      p.cell = i;
      drawPerson(c, Object.assign({}, p, { x: (i % ACROSS) * CELL_W + CELL_W / 2, y: Math.floor(i / ACROSS) * CELL_H + CELL_H - 4, flip: false }));
    });
    return s;
  }
  function copyPerson(ctx, sheet, p) {
    var sx = (p.cell % ACROSS) * CELL_W * SHEET, sy = Math.floor(p.cell / ACROSS) * CELL_H * SHEET;
    ctx.save(); ctx.translate(p.x, p.y); if (p.flip) ctx.scale(-1, 1);
    ctx.drawImage(sheet, sx, sy, CELL_W * SHEET, CELL_H * SHEET, -CELL_W / 2, 4 - CELL_H, CELL_W, CELL_H); ctx.restore();
  }

  // view (may be left out): the part of the map that shows, { x0, y0, x1, y1, sharp: pixels per unit }
  function drawScene(ctx, scene, list, view) {
    var walking = view && scene.level.move && view.sharp < SHEET * 1.4;
    if (walking && !scene.sheet) scene.sheet = sheetOf(scene);
    for (var i = 0; i < list.length; i++) {
      var p = list[i].person, pr = list[i].prop, at = p || pr;
      if (view && (at.x < view.x0 - 120 || at.x > view.x1 + 120 || at.y < view.y0 - 10 || at.y > view.y1 + 190)) continue;
      if (pr) drawProp(ctx, pr);
      else if (walking) copyPerson(ctx, scene.sheet, p);
      else drawPerson(ctx, p);
    }
    drawOverlay(ctx, scene);
    if (scene.level.photo) {       // every colour turns brown; what is light stays light
      ctx.save(); ctx.globalCompositeOperation = 'color'; ctx.fillStyle = '#a5814e'; ctx.fillRect(0, 0, R.WORLD.w, R.WORLD.h); ctx.restore();
    }
  }

  root.DermotDraw = {
    drawPerson: drawPerson,
    drawProp: drawProp,
    drawBackground: drawBackground,
    buildDrawList: buildDrawList,
    drawScene: drawScene
  };
})(window);
return window.DermotDraw;
}
};
// A window for one game: its ready-made pictures get names of their own.
function own(name) {
  var w = Object.create(null), K = Object.create(root.PlayKit), AK = root.ActionKit && Object.create(root.ActionKit);
  K.pic = function (key, a, b, c, d) { return root.PlayKit.pic(name + '/' + key, a, b, c, d); };
  if (AK) AK.sprite = function (key, a, b, c) { return root.ActionKit.sprite(name + '/' + key, a, b, c); };
  w.document = root.document; w.PlayKit = K; w.ActionKit = AK; w.location = root.location; w.matchMedia = null;
  ['devicePixelRatio', 'innerWidth', 'innerHeight'].forEach(function (k) { Object.defineProperty(w, k, { get: function () { return root[k]; } }); });
  MAKE._art(w); if (name !== 'dust' && name !== 'fish' && name !== 'grumps' && name !== 'chill') { MAKE._animals(w); MAKE._shapes(w); }
  return w;
}
var P = {};
Object.keys(MAKE).forEach(function (name) {
  if (name[0] === '_') return;
  var made = null, w = null;
  Object.defineProperty(P, name, { enumerable: true, get: function () { if (!made) { w = own(name); made = MAKE[name](w); made.rules = w.Rules || w.DermotRules; made.shapes = w.Shapes; } return made; } });
});
root.Packs = P;
})(window);
