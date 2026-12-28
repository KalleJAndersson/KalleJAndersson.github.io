/* 📣 Inviting friends to the arcade (cabin.html): the decorations that only an invitation gives, and what the mailbox says about it.
 *
 * Kalle, 28 Dec 2026: "build it with some nice decoration", a reward for inviting friends that gives no Hall of Fame points. The
 * player sends a link to the arcade. When somebody new came with it and has finished a round on three different days, both get
 * something for the cabin. The mailbox counts (vp worker/invites.js), because sharing alone gives nothing.
 *
 * shared/room.js needs this file first, as it needs shared/presents.js: THINGS go among its own things and stand on both floors.
 * A NEW DECORATION: a line in ITEMS and its drawing in THINGS. No DOM here. */
(function (root) {
  'use strict';
  function r(x, y, w, h, fill, rx, more) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (rx ? ' rx="' + rx + '"' : '') + ' fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  function o(x, y, a, b, fill, more) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + fill + '"' + (more ? ' ' + more : '') + '/>'; }
  function p(d, fill, stroke, w, more) { return '<path d="' + d + '" fill="' + (fill || 'none') + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" stroke-linejoin="round"' : '') + (more ? ' ' + more : '') + '/>'; }
  function g(at, s) { return '<g transform="' + at + '">' + s + '</g>'; }
  function each(list, f) { return list.map(f).join(''); }
  function shade(w, h, a) { return o(w / 2, h - 6, a, 8, 'rgba(20,10,40,.28)'); }
  function heart(x, y, s, fill) { return p('M0 9C-14-1-9-11-3-9-1-8 0-6 0-5 0-6 1-8 3-9 9-11 14-1 0 9z', fill, null, 0, 'transform="translate(' + x + ' ' + y + ') scale(' + s + ')"'); }
  // A little friend, its foot at x, y. arm: -1 or 1 waves on that side.
  function pal(x, y, s, c, arm) {
    return g('translate(' + x + ' ' + y + ') scale(' + s + ')', (arm ? p('M' + arm * 17 + '-16Q' + arm * 30 + '-22 ' + arm * 29 + '-38', null, c, 8) : '') + p('M-21 0Q-24-42 0-42T21 0z', c) + o(-7, -24, 3.4, 4.4, '#2b2038') + o(7, -24, 3.4, 4.4, '#2b2038') + o(-8, -26, 1.2, 1.4, '#fff') + o(6, -26, 1.2, 1.4, '#fff') + p('M-5-15q5 6 10 0', null, '#2b2038', 2.500) + o(-14, -17, 3.5, 2.5, '#ff8fb1', 'opacity=".8"') + o(14, -17, 3.5, 2.5, '#ff8fb1', 'opacity=".8"'));
  }
  // A lantern with a heart, hanging from x, y on a string of length n.
  function lantern(x, y, n, c) {
    return p('M' + x + ' ' + y + 'v' + n, null, '#6b3a1f', 2) + g('translate(' + x + ' ' + (y + n + 14) + ')', '<g class="glow">' + o(0, 0, 21, 21, '#ffe27a', 'opacity=".35"') + o(0, 0, 13, 14, c) + o(0, 0, 9, 11, '#fff3b8') + '</g>' + r(-6, -16, 12, 5, '#8a5230', 2) + r(-6, 12, 12, 4, '#8a5230', 2) + heart(0, 0, .6, '#e2405a'));
  }

  // [width, height, drawing], the bottom is on the floor, as in shared/room.js
  var THINGS = {
    friendtree: [230, 270, shade(230, 270, 70) +
      p('M100 226Q108 180 98 140L70 104M112 226Q106 170 122 128L160 96M106 150Q110 110 112 80', null, '#8a5230', 15) + p('M108 222Q113 180 107 146', null, '#a9683f', 5) +
      each([[62, 88, 48, 38, '#e86f9c'], [170, 86, 48, 38, '#e86f9c'], [116, 100, 52, 32, '#e86f9c'], [84, 50, 48, 38, '#ff94b8'], [148, 48, 46, 36, '#ff94b8'], [116, 34, 42, 30, '#ffb3cd'], [48, 76, 26, 18, '#ffb3cd'], [180, 70, 24, 17, '#ffb3cd'], [114, 72, 32, 20, '#ffb3cd']], function (a) { return o(a[0], a[1], a[2], a[3], a[4]); }) +
      each([[40, 62], [72, 32], [104, 18], [140, 30], [176, 46], [92, 64], [136, 74], [64, 100], [160, 104], [196, 92], [28, 92]], function (a, i) { return each([0, 72, 144, 216, 288], function (t) { return o(a[0], a[1] - 4, 2.6, 3.6, '#fff', 'transform="rotate(' + t + ' ' + a[0] + ' ' + a[1] + ')"'); }) + o(a[0], a[1], 1.8, 1.8, '#ffd23f'); }) +
      lantern(34, 116, 14, '#ff8a2a') + lantern(70, 122, 34, '#5cc8e8') + lantern(196, 116, 16, '#8be06a') +
      p('M136 118V202M182 118V202', null, '#c98d14', 3) + pal(150, 203, .62, '#8be06a') + pal(170, 203, .62, '#ffb52e') + r(130, 201, 58, 8, '#a9683f', 3) +
      p('M66 214H150L140 262H76z', '#3b72e0') + r(60, 208, 96, 14, '#5a8df0', 6) + p('M82 226l4 30M134 226l-4 30', null, '#2f5fc2', 3) + heart(108, 242, 1.2, '#fff')],
    photobooth: [200, 250, shade(200, 250, 92) + r(14, 40, 172, 204, '#c8344a', 10) + r(14, 40, 172, 12, '#e2576b', 6) + r(14, 228, 172, 16, '#8f1f36', 6) + r(26, 72, 100, 150, '#2b1450', 6) +
      o(76, 130, 46, 50, '#5a3aa8') + pal(56, 196, 1.02, '#5cc8e8', -1) + pal(94, 200, 1.12, '#ffb52e') + r(26, 194, 100, 28, '#7a4426') + r(26, 190, 100, 9, '#a9683f', 3) +
      p('M26 72H64Q62 130 44 180 36 190 26 190z', '#ffd23f') + p('M36 72Q38 130 30 188M50 72Q50 130 38 184', null, '#e0a51c', 4) + p('M112 72H126V222H114Q122 140 112 72z', '#ffd23f') + p('M119 74Q122 150 120 220', null, '#e0a51c', 4) + r(20, 66, 112, 10, '#ffe68a', 5) +
      r(138, 72, 38, 44, '#2b2358', 6) + o(157, 94, 13, 13, '#8fd3f0') + o(157, 94, 7, 7, '#1b1140') + o(153, 90, 3, 3, '#fff') + o(168, 79, 3, 3, '#ff5a5a', 'class="glow"') +
      r(142, 126, 30, 92, '#fff', 3) + each([[130, '#8fd3f0', '#8be06a', '#ffb52e'], [159, '#ffd0e0', '#5cc8e8', '#ffb52e'], [188, '#fff0a8', '#c78bff', '#5cc8e8']], function (a) { return r(146, a[0], 22, 25, a[1], 2) + pal(152.500, a[0] + 25, .3, a[2]) + pal(162, a[0] + 25, .3, a[3]); }) +
      r(30, 6, 140, 40, '#ffd23f', 12) + r(36, 12, 128, 28, '#2b2358', 8) + heart(100, 27, 1.15, '#ff5ab0') + r(58, 19, 22, 15, '#fff', 3) + o(69, 26.500, 5, 5, '#2b2358') + r(64, 16, 9, 4, '#fff', 1) + r(120, 19, 22, 15, '#fff', 3) + o(131, 26.500, 5, 5, '#2b2358') + r(126, 16, 9, 4, '#fff', 1) + each([0, 1, 2, 3, 4, 5, 6], function (i) { return o(43 + i * 19, 9, 3.6, 3.6, '#fff6d0', 'class="glow"') + o(43 + i * 19, 43, 3.6, 3.6, '#fff6d0', 'class="glow"'); })],
    balloonride: [220, 300, shade(220, 300, 48) +
      p('M110 6C44 6 14 52 18 98 22 142 70 172 88 196H132C150 172 198 142 202 98 206 52 176 6 110 6z', '#e2405a') + p('M110 6C76 8 54 50 56 98 58 142 86 172 96 196H124C134 172 162 142 164 98 166 50 144 8 110 6z', '#ffd23f') + p('M110 6C96 10 88 50 88 98 88 142 100 172 104 196H116C120 172 132 142 132 98 132 50 124 10 110 6z', '#2fa8a0') +
      p('M19 88Q40 108 56 94 72 110 88 96 110 112 132 96 148 110 164 94 182 108 202 88V104Q182 124 164 110 148 126 132 112 110 128 88 112 72 126 56 110 40 124 19 104z', '#fff3e0') + each([[37, 109], [72, 111], [110, 113], [148, 111], [183, 109]], function (a) { return heart(a[0], a[1], .62, '#ff5a8f'); }) + p('M46 40Q58 22 78 16', null, '#fff', 7, 'opacity=".5"') +
      r(86, 192, 48, 8, '#8a5230', 4) + p('M88 200L72 246M132 200L148 246M101 200L96 246M119 200L124 246', null, '#8a5230', 3) + p('M110 200Q100 212 110 220 120 212 110 200z', '#ff8a2a', null, 0, 'class="flame"') +
      pal(94, 246, .82, '#c78bff', -1) + pal(127, 247, .88, '#8be06a', 1) + p('M66 244H154L146 292H74z', '#c98345') + p('M70 256H150M71 268H149M73 280H147M88 248l4 44M110 248v44M132 248l-4 44', null, '#a5632f', 3) + r(62, 240, 96, 11, '#7a4426', 5) +
      each([[66, '#e2405a'], [154, '#2fa8a0']], function (a) { return p('M' + a[0] + ' 250v8', null, '#5a3418', 3) + p('M' + (a[0] - 8) + ' 260h16l3 20h-22z', a[1]); })],
    welcomebasket: [190, 180, shade(190, 180, 72) + p('M34 100Q36 14 95 14T156 100', null, '#8a5230', 11) + p('M34 100Q36 14 95 14T156 100', null, '#c98345', 5, 'stroke-dasharray="7 11"') +
      g('rotate(24 140 70)', r(126, 34, 25, 80, '#e0a25c', 12) + p('M130 52l16-6M130 66l16-6M130 80l16-6', null, '#b87238', 4)) +
      each([[56, 62, '#ff8fb8'], [80, 46, '#fff'], [104, 58, '#c9a6f5']], function (a) { return p('M' + a[0] + ' ' + a[1] + 'Q' + (a[0] + 6) + ' 86 88 112', null, '#4e9c34', 4) + each([0, 60, 120, 180, 240, 300], function (t) { return o(a[0], a[1] - 11, 6, 9, a[2], 'transform="rotate(' + t + ' ' + a[0] + ' ' + a[1] + ')"'); }) + o(a[0], a[1], 6, 6, '#ffd23f'); }) + p('M74 92q-18-2-22-16 18 0 22 16z', '#6cbf4b') +
      o(58, 98, 18, 18, '#e2405a') + p('M58 82q2-8 8-9', null, '#6b3a1f', 3) + o(52, 91, 4, 5, '#ff9db0') + o(92, 100, 17, 17, '#ff9a2e') + o(86, 94, 4, 4, '#ffc77a') + each([[120, 96], [132, 98], [125, 86], [138, 88]], function (a) { return o(a[0], a[1], 8, 8, '#7a53c4') + o(a[0] - 2, a[1] - 3, 2, 2, '#c9b1f5'); }) +
      p('M20 104H170L154 172H36z', '#c98345') + p('M25 122H166M29 138H162M33 154H158M52 108l6 62M74 108l3 62M95 108v62M116 108l-3 62M138 108l-6 62', null, '#a5632f', 4) + r(14, 98, 162, 14, '#8a5230', 7) + p('M22 105h146', null, '#c98345', 4, 'stroke-dasharray="8 10"') +
      p('M95 122Q64 98 58 118 56 138 95 122zM95 122Q126 98 132 118 134 138 95 122z', '#ff5a8f') + p('M90 126L76 156l12-4 4 10 5-36zM100 126l14 30-12-4-4 10-5-36z', '#e2407a') + o(95, 122, 9, 8, '#ffa3c2')]
  };
  // For shared/room.js: [slot, id, name, what is needed, how many].
  var ITEMS = [
    ['thing', 'friendtree', 'Friendship tree', 'invited', 1], ['thing', 'photobooth', 'Photo booth', 'invited', 3], ['thing', 'balloonride', 'Friendship balloon', 'invited', 5],
    ['thing', 'welcomebasket', 'Welcome basket', 'welcomed', 1]
  ];
  var PRIZES = ITEMS.filter(function (i) { return i[3] === 'invited'; }).map(function (i) { return { id: i[1], name: i[2], n: i[4] }; }), GIFT = { id: 'welcomebasket', name: 'Welcome basket' };

  // One decoration on its own.
  function draw(id) { var t = THINGS[id]; return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -8 ' + t[0] + ' ' + (t[1] + 8) + '" aria-hidden="true">' + t[2] + '</svg>'; }
  // What the mailbox answered, made whole. An older mailbox answers nothing: null. done: friends who count.
  function clean(j) {
    if (!j || !/^[0-9A-Z]{8}$/.test(j.code || '') || !Array.isArray(j.friends)) return null;
    var need = j.need > 0 ? Math.floor(j.need) : 3, most = j.most > 0 ? Math.floor(j.most) : 5, days = function (n) { return Math.max(0, Math.min(need, Math.floor(n) || 0)); };
    var friends = j.friends.filter(function (f) { return f && f.name; }).map(function (f) { return { name: String(f.name), days: days(f.days) }; });
    return { code: j.code, need: need, most: most, friends: friends, done: Math.min(most, friends.filter(function (f) { return f.days >= need; }).length), from: j.from ? { name: String(j.from.name || ''), days: days(j.from.days) } : null };
  }
  // The facts that open them in the cabin.
  function facts(i) { return { invited: i.done, welcomed: i.from && i.from.days >= i.need ? 1 : 0 }; }
  function link(i) { return 'https://peasant-s-bargain.github.io/arcade/#friend=' + i.code; }

  var api = { THINGS: THINGS, ITEMS: ITEMS, PRIZES: PRIZES, GIFT: GIFT, draw: draw, clean: clean, facts: facts, link: link };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Invites = api;
})(typeof self !== 'undefined' ? self : this);
